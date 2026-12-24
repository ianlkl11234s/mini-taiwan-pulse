import { supabase } from "../lib/supabase";
import { withLoading } from "../lib/loadingRegistry";
import { shipTypeBucket } from "./shipTrails";

/**
 * 日本周邊即時船舶（pelyrVessels，站主限定）。
 * 授權 Pelyr Data Licence 2.0：畫面要署名；不得以檔案或公開介面提供船位，所以只走 owner-only RPC
 * get_pelyr_vessels_live（gis-platform mig 597），不進 MCP／分析倉庫／embed。
 */
export const PELYR_ATTRIBUTION = "AIS data from Pelyr (pelyr.com), Pelyr Data Licence 2.0";
/** 同一份回應裡的第二個來源（source_id 10116），Pelyr 條款要求逐來源署名 */
export const PUBLIC_AIS_ATTRIBUTION = "AIS data from Public AIS (publicais.org)";
/** 收集器每 10 分鐘一輪，前端每 2 分鐘看一次有沒有新的 */
export const PELYR_POLL_MS = 2 * 60_000;
/** 只顯示最近 60 分鐘有回報的船（RPC 上限） */
const SINCE_MINUTES = 60;

export interface PelyrVessels {
  fc: GeoJSON.FeatureCollection;
  truncated: boolean;
  /** 資料庫裡最新一筆船位時間；不受 60 分鐘限制，用來分辨「沒有船」與「來源停了」 */
  latestObservedAt: string | null;
}

export async function fetchPelyrVessels(): Promise<unknown> {
  const { data, error, status } = await withLoading(
    "pelyr:live",
    "日本周邊即時船舶",
    supabase.rpc("get_pelyr_vessels_live", { p_since_minutes: SINCE_MINUTES }),
  );
  if (error) throw Object.assign(new Error(`get_pelyr_vessels_live: ${error.message}`), { code: String(error.code ?? ""), status });
  return data;
}

/** RPC 回應 → 上圖資料（純函式）。缺值保留 null，不補 0。 */
export function normalizePelyr(raw: unknown): PelyrVessels {
  const obj = (raw ?? {}) as { features?: unknown; meta?: Record<string, unknown> };
  const feats = Array.isArray(obj.features) ? (obj.features as GeoJSON.Feature[]) : [];
  const features = feats
    .filter((f) => f?.geometry?.type === "Point" && typeof f.properties?.mmsi === "string")
    .map((f) => ({ ...f, properties: { ...f.properties, bucket: shipTypeBucket(Number(f.properties?.ship_type ?? 0)) } }));
  const latest = obj.meta?.latest_observed_at;
  return {
    fc: { type: "FeatureCollection", features },
    truncated: obj.meta?.truncated === true,
    latestObservedAt: typeof latest === "string" ? latest : null,
  };
}

export interface PelyrSnapshot { total: number; truncated: boolean; latestObservedAt: string | null }
let snapshot: PelyrSnapshot | null = null;
const listeners = new Set<() => void>();
export function setPelyrSnapshot(next: PelyrSnapshot | null): void {
  snapshot = next;
  for (const cb of listeners) cb();
}
export const pelyrSnapshotStore = {
  subscribe(cb: () => void): () => void {
    listeners.add(cb);
    return () => { listeners.delete(cb); };
  },
  getSnapshot: (): PelyrSnapshot | null => snapshot,
};
