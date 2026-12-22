import { withLoading } from "../lib/loadingRegistry";
import { IMAGERY_CDN_BASE } from "./imageryManifestLoader";
import { safeHttpUrl, type GatheringEvent } from "./publicGatheringTypes";

/**
 * 集會與活動載入器：R2 固定檔名、每天更新一次，不經 Supabase（ADR-0026 §5）。
 * 檔案形狀：{ type: "FeatureCollection", meta: { generated_at, unlocated, sources }, features: [Point { place, county, town, events[] }] }
 */
export const PUBLIC_GATHERINGS_URL = `${IMAGERY_CDN_BASE}/live/tw/public_gatherings/layer.geojson`;
/** 開著時的重抓間隔（上游一天一次） */
export const PUBLIC_GATHERINGS_POLL_MS = 60 * 60_000;
/** generated_at 超過這個時間就標示過期 */
export const PUBLIC_GATHERINGS_STALE_MS = 48 * 3600_000;

export interface GatheringPlace {
  id: string;
  place: string | null;
  county: string | null;
  town: string | null;
  coordinates: [number, number];
  events: GatheringEvent[];
}

export interface GatheringsMeta {
  generatedAt: string | null;
  /** 沒有明確地點、未上圖的場數（60 天、全部類別） */
  unlocated: number | null;
  /** 有來源這次沒讀到 */
  incomplete: boolean;
}

export interface GatheringsData {
  places: GatheringPlace[];
  meta: GatheringsMeta;
}

const str = (v: unknown): string | null => (typeof v === "string" && v.trim() !== "" ? v : null);

function normalizeEvent(raw: unknown): GatheringEvent | null {
  if (!raw || typeof raw !== "object") return null;
  const e = raw as Record<string, unknown>;
  const sources = Array.isArray(e.sources) ? (e.sources as Record<string, unknown>[]) : [];
  return {
    id: str(e.id) ?? "",
    name: str(e.name),
    category: str(e.category),
    start: str(e.start),
    end: str(e.end),
    status: str(e.status),
    crowd: e.crowd === true,
    organizer: str(e.organizer),
    sources: sources.filter((s) => s && str(s.name)).map((s) => ({ name: str(s.name)!, url: safeHttpUrl(s.url) })),
  };
}

/** 原始檔 → 地點清單（純函式，測試用）。形狀不對丟錯（不可當成「沒有活動」） */
export function normalizeGatherings(raw: unknown): GatheringsData {
  const obj = (raw ?? {}) as { type?: unknown; features?: unknown; meta?: Record<string, unknown> };
  if (obj.type !== "FeatureCollection" || !Array.isArray(obj.features)) throw new Error("public_gatherings: not a FeatureCollection");
  const places: GatheringPlace[] = [];
  for (const f of obj.features as GeoJSON.Feature[]) {
    if (!f || f.geometry?.type !== "Point") continue;
    const [lng, lat] = f.geometry.coordinates;
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;
    const p = (f.properties ?? {}) as Record<string, unknown>;
    const events = (Array.isArray(p.events) ? p.events : []).map(normalizeEvent).filter((e): e is GatheringEvent => e !== null);
    if (events.length === 0) continue;
    const place = str(p.place);
    places.push({ id: `${lng},${lat},${place ?? ""}`, place, county: str(p.county), town: str(p.town), coordinates: [lng!, lat!], events });
  }
  const meta = obj.meta ?? {};
  const sources = (meta.sources ?? {}) as Record<string, { ok?: unknown }>;
  return {
    places,
    meta: {
      generatedAt: str(meta.generated_at),
      unlocated: typeof meta.unlocated === "number" && Number.isFinite(meta.unlocated) ? meta.unlocated : null,
      incomplete: Object.values(sources).some((s) => s?.ok === false),
    },
  };
}

export async function fetchPublicGatherings(): Promise<GatheringsData> {
  return withLoading(
    "publicGatherings:layer",
    "集會與活動",
    (async () => {
      const res = await fetch(PUBLIC_GATHERINGS_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return normalizeGatherings(await res.json());
    })(),
  );
}

// ── 圖例／popup 用的目前篩選結果（hook 寫；useSyncExternalStore 訂閱）──
export type GatheringsSummary =
  /** 讀不到且沒有上一次的資料：不知道有沒有活動 */
  | { state: "error" }
  | {
      state: "ok";
      meta: GatheringsMeta;
      stale: boolean;
      /** 最近一次重抓失敗，畫面是上一次讀到的資料 */
      refreshFailed: boolean;
      /** 有「未取消／延期」場次的地點數與場數 */
      places: number;
      events: number;
      /** 取消或延期的場數（另列） */
      stopped: number;
      maxN: number;
      eventsByPlace: ReadonlyMap<string, readonly GatheringEvent[]>;
      mainCategories: ReadonlySet<string>;
    };

let summarySnapshot: GatheringsSummary | null = null;
const listeners = new Set<() => void>();

export function setGatheringsSummary(s: GatheringsSummary | null): void {
  summarySnapshot = s;
  for (const l of listeners) l();
}
export function subscribeGatheringsSummary(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}
export function getGatheringsSummary(): GatheringsSummary | null {
  return summarySnapshot;
}
