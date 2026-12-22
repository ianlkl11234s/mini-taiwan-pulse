import { withLoading } from "../lib/loadingRegistry";
import type { SportsActivity } from "./sportsEventTypes";

/**
 * 運動賽事場館載入器（公開靜態檔，lock 資產、R2 site/ 供應；手動更新的快照，換資料換檔名不覆寫）。
 *
 * 檔案形狀：{ type: "FeatureCollection", meta: { snapshot_date, venues, activities, unlocated_activities, source }, features: [Point…] }
 * 每個 feature 是一個場館：venue_id、name、county、kind（venue／approximate）、coord_suspect（選填）、activities[]。
 */
export const SPORTS_EVENT_VENUES_URL = "./sports/sports_event_venues_20261222.geojson";

export interface SportsVenue {
  venueId: string;
  name: string;
  county: string;
  /** 只定位到鄉鎮等粗略位置（不是場館座標） */
  approximate: boolean;
  coordSuspect: boolean;
  coordinates: [number, number];
  activities: SportsActivity[];
}

export interface SportsEventsMeta {
  snapshotDate: string | null;
  /** 無法定位、未上圖的活動數（快照當天） */
  unlocated: number | null;
}

export interface SportsEventsData {
  venues: SportsVenue[];
  meta: SportsEventsMeta;
}

const str = (v: unknown): string | null => (typeof v === "string" && v.trim() !== "" ? v : null);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** 原始檔 → 場館清單（純函式，測試用）；缺座標或缺 venue_id 的列不收 */
export function normalizeSportsEvents(raw: unknown): SportsEventsData {
  const obj = (raw ?? {}) as { features?: unknown; meta?: Record<string, unknown> };
  const features = Array.isArray(obj.features) ? (obj.features as GeoJSON.Feature[]) : [];
  const venues: SportsVenue[] = [];
  for (const f of features) {
    if (!f || f.geometry?.type !== "Point") continue;
    const [lng, lat] = f.geometry.coordinates;
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;
    const p = (f.properties ?? {}) as Record<string, unknown>;
    const venueId = str(p.venue_id);
    if (!venueId) continue;
    const acts = Array.isArray(p.activities) ? (p.activities as Record<string, unknown>[]) : [];
    venues.push({
      venueId,
      name: str(p.name) ?? "",
      county: str(p.county) ?? "",
      approximate: p.kind === "approximate",
      coordSuspect: p.coord_suspect === true,
      coordinates: [lng!, lat!],
      activities: acts.filter((a) => a && typeof a === "object" && str(a.activity_id)).map((a) => ({
        activity_id: String(a.activity_id),
        title: str(a.title),
        start_date: str(a.start_date),
        end_date: str(a.end_date),
        category: str(a.category),
        subtype: str(a.subtype),
        status: str(a.status),
        distances_km: Array.isArray(a.distances_km) ? (a.distances_km as unknown[]).map(num).filter((x): x is number => x !== null) : null,
        url: str(a.url),
        organizer: str(a.organizer),
      })),
    });
  }
  const meta = obj.meta ?? {};
  return { venues, meta: { snapshotDate: str(meta.snapshot_date), unlocated: num(meta.unlocated_activities) } };
}

export async function fetchSportsEvents(): Promise<SportsEventsData> {
  const raw = await withLoading(
    "sports:eventVenues",
    "運動賽事場館",
    fetch(SPORTS_EVENT_VENUES_URL).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<unknown>;
    }),
  );
  return normalizeSportsEvents(raw);
}

// ── 圖例／popup 用的 meta 與目前篩選結果的合計（載入後才有值；useSyncExternalStore 訂閱）──
export interface SportsEventsSummary {
  meta: SportsEventsMeta;
  /** 目前篩選下有場次的場館數與活動數 */
  venues: number;
  activities: number;
  /** 目前篩選下單館最多場數（圖例大小級距用） */
  maxN: number;
  /** 目前篩選下各館的活動清單（venue_id → 活動）；popup 依此即時更新，篩掉的館不在內 */
  actsByVenue: ReadonlyMap<string, readonly SportsActivity[]>;
  /** 目前篩選下出現的主要類別（染色模式「依主要類別」的圖例用） */
  mainCategories: ReadonlySet<string>;
}
let summarySnapshot: SportsEventsSummary | null = null;
const listeners = new Set<() => void>();

export function setSportsEventsSummary(s: SportsEventsSummary | null): void {
  summarySnapshot = s;
  for (const l of listeners) l();
}
export function subscribeSportsEventsSummary(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}
export function getSportsEventsSummary(): SportsEventsSummary | null {
  return summarySnapshot;
}
