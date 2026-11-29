import { fetchOwnerJson } from "../lib/ownerData";
import { electionCampKey, electionEventSpan } from "./electionEventsTypes";

/**
 * 2026 選舉活動 owner-only 載入器（見 docs/features/owner-gated-layers）。
 *
 * 2026-11-29 起讀 owner-data 私人檔 election-events-2026（投票日後最終版，原 RPC get_election_events_2026() 的輸出）：
 *   { type: "FeatureCollection", meta: { total, mapped, loaded_at }, features: [Point…] }
 * 非 owner 前端 toggle 已擋（不會呼叫本檔）；401／403 由 hook 的 isAccessDenied 靜默。
 *
 * properties 原樣保留（含 location_precision、point_role、settlement_name（mig 515，只有聚落代表點有值、其餘 null））。
 * 載入時衍生三個屬性給 paint／filter 用：
 *   camp_key（陣營分組）、start_ts／end_ts（unix 秒；見 electionEventSpan）。
 * 起訖算不出來（缺 event_date）的活動不上圖。
 */

export interface ElectionEventsMeta {
  total: number | null;
  mapped: number | null;
  loadedAt: string | null;
}

export interface ElectionEventsData {
  fc: GeoJSON.FeatureCollection;
  meta: ElectionEventsMeta;
}

function num(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
}

/** 私人檔原始內容 → 上圖用資料（純函式，測試用） */
export function normalizeElectionEvents(raw: unknown): ElectionEventsData {
  const obj = (raw ?? {}) as { features?: unknown; meta?: Record<string, unknown> };
  const rawFeatures = Array.isArray(obj.features) ? (obj.features as GeoJSON.Feature[]) : [];
  const features: GeoJSON.Feature[] = [];
  for (const f of rawFeatures) {
    if (!f || f.geometry?.type !== "Point") continue;
    const props = { ...(f.properties ?? {}) } as Record<string, unknown>;
    const span = electionEventSpan(props);
    if (!span) continue;
    props.camp_key = electionCampKey(props.camp);
    props.start_ts = span.start;
    props.end_ts = span.end;
    features.push({ type: "Feature", geometry: f.geometry, properties: props });
  }
  const meta = obj.meta ?? {};
  return {
    fc: { type: "FeatureCollection", features },
    meta: {
      total: num(meta.total),
      mapped: num(meta.mapped),
      loadedAt: typeof meta.loaded_at === "string" ? meta.loaded_at : null,
    },
  };
}

export async function fetchElectionEvents(): Promise<ElectionEventsData> {
  const raw = await fetchOwnerJson<unknown>("election-events-2026", "election:events2026", "2026 選舉活動");
  return normalizeElectionEvents(raw);
}

// ── 圖例用的 meta（載入後才有值；useSyncExternalStore 訂閱）──
let metaSnapshot: ElectionEventsMeta | null = null;
const metaListeners = new Set<() => void>();

export function setElectionEventsMeta(meta: ElectionEventsMeta | null): void {
  metaSnapshot = meta;
  for (const cb of metaListeners) cb();
}

export const electionEventsMetaStore = {
  subscribe(cb: () => void): () => void {
    metaListeners.add(cb);
    return () => { metaListeners.delete(cb); };
  },
  getSnapshot(): ElectionEventsMeta | null {
    return metaSnapshot;
  },
};
