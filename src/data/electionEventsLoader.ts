import { withLoading } from "../lib/loadingRegistry";
import { electionCampKey, electionEventSpan } from "./electionEventsTypes";

/**
 * 2026 選舉活動載入器（公開，2026-11-30 站主決定開放）。
 *
 * 讀公開靜態檔 ELECTION_EVENTS_URL（投票日後最終版，2026-12-05 補查更新，共 1,782 場；lock 資產，R2 site/ 供應）：
 *   { type: "FeatureCollection", meta: { total, mapped, loaded_at }, features: [Point…] }
 * 形狀同原 RPC get_election_events_2026() 的輸出，但公開檔拿掉前端用不到的 source_count 與內部收錄時間 first_seen_at。
 * 資料不會再變（每日更新已於投票日後結束），所以不走 Supabase（ADR-0026）。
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

/** 公開靜態檔（deploy/public-assets.lock.json 登記；換資料要換檔名，不覆寫） */
export const ELECTION_EVENTS_URL = "./geo/election_events_2026_20261205.geojson";

export async function fetchElectionEvents(): Promise<ElectionEventsData> {
  const raw = await withLoading(
    "election:events2026",
    "2026 選舉活動",
    fetch(ELECTION_EVENTS_URL).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<unknown>;
    }),
  );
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
