import { supabase } from "../lib/supabase";
import { withLoading } from "../lib/loadingRegistry";
import { shipTypeBucket } from "./shipTrails";

/**
 * 日本周邊即時船舶（pelyrVessels，站主限定）。
 * 授權 Pelyr Data Licence 2.0：畫面要署名；不得以檔案或公開介面提供船位，所以只走 owner-only RPC
 * 讀取：航跡 get_pelyr_vessel_trails／get_pelyr_vessel_dates（mig 598）、最新船位 get_pelyr_vessels_live
 * （mig 597，航跡函式還沒部署時的退路）。不進 MCP／分析倉庫／embed。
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

function rpcError(fn: string, error: { message: string; code?: string }, status: number): Error {
  return Object.assign(new Error(`${fn}: ${error.message}`), { code: String(error.code ?? ""), status });
}

/** 單日航跡（台灣時區）；since＝只取這一輪之後的新資料 */
export async function fetchPelyrTrails(date: string, since: string | null): Promise<unknown> {
  const { data, error, status } = await withLoading(
    `pelyr:trails:${date}`,
    `日本周邊船舶航跡 ${date}`,
    supabase.rpc("get_pelyr_vessel_trails", { p_date: date, p_since: since }),
  );
  if (error) throw rpcError("get_pelyr_vessel_trails", error, status);
  return data;
}

/** 有航跡的日期（YYYY-MM-DD，由舊到新） */
export async function fetchPelyrDates(): Promise<string[]> {
  const { data, error, status } = await withLoading("pelyr:dates", "日本周邊船舶日期", supabase.rpc("get_pelyr_vessel_dates"));
  if (error) throw rpcError("get_pelyr_vessel_dates", error, status);
  return (Array.isArray(data) ? (data as { date?: unknown }[]) : [])
    .flatMap((d) => (typeof d.date === "string" ? [d.date] : [])).sort();
}

export async function fetchPelyrVessels(): Promise<unknown> {
  const { data, error, status } = await withLoading(
    "pelyr:live",
    "日本周邊即時船舶",
    supabase.rpc("get_pelyr_vessels_live", { p_since_minutes: SINCE_MINUTES }),
  );
  if (error) throw rpcError("get_pelyr_vessels_live", error, status);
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

export interface PelyrSnapshot {
  /** points＝只有最新船位（航跡未部署）；today／history＝時間軸選的那一天 */
  mode: "points" | "today" | "history";
  date: string | null;
  /** history＝當天有航跡的船數；其餘＝最近 60 分鐘有回報的船數 */
  total: number;
  truncated: boolean;
  latestObservedAt: string | null;
  /** 有航跡的日期，由舊到新 */
  availableDates: readonly string[];
}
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
