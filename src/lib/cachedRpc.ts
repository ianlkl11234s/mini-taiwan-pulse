import { supabase } from "./supabase";

/** 走 Worker 共用快取的 RPC（deploy/cloudflare/src/live-rpc.js 的白名單，兩邊要一起改） */
export type CachedRpcName =
  | "get_ship_dates" | "get_ship_trails" | "get_ais_signals_day"
  | "get_flight_dates" | "get_flight_trails"
  | "get_bus_trails" | "get_bus_intercity_trails" | "get_tourist_shuttle_trails"
  | "get_road_events_day" | "get_road_congestion_day" | "get_freeway_congestion_day"
  | "get_parking_lots_day" | "get_parking_segments_day" | "get_youbike_h3_snapshots"
  | "get_uswg_day" | "get_uswg_latest" | "get_road_excavation_day" | "get_waste_trails"
  | "get_rain_gauge_day" | "get_rain_gauge_latest" | "get_river_water_level_latest" | "get_groundwater_latest"
  | "get_alert_series_24h" | "get_internet_health_timeseries";
/** 不是 RPC、由 Worker 轉成固定資料表查詢的項目 */
type CachedTableName = "rail_schedule" | "rail_dates";

type Params = Record<string, string | number | boolean | string[] | null>;
type RpcResult = { data: unknown; error: { message: string } | null };

const ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY ?? import.meta.env.SUPABASE_ANON_KEY;
const TIMEOUT_MS = 60_000;

/** 問網站自己的快取；回 null＝沒有快取層（本機開發、預覽站）或它不收這組參數，由呼叫端直接查 */
export async function fetchShared(name: CachedRpcName | CachedTableName, params: Params = {}, viaCache = import.meta.env.PROD): Promise<RpcResult | null> {
  if (!viaCache || !ANON_KEY) return null;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== null) query.set(key, Array.isArray(value) ? `{${value.join(",")}}` : String(value));
  }
  const search = query.toString();
  let response: Response;
  try {
    response = await fetch(`/api/live-rpc/${name}${search ? `?${search}` : ""}`, {
      headers: { apikey: ANON_KEY },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    return error instanceof DOMException ? { data: null, error: { message: error.message } } : null;
  }
  if (response.headers.get("x-pulse-src") !== "live-rpc") return null;
  if (response.status >= 500) return { data: null, error: { message: `live-rpc ${response.status}` } };
  if (!response.ok) return null;
  try {
    return { data: await response.json(), error: null };
  } catch (error) {
    return { data: null, error: { message: String(error) } };
  }
}

/**
 * 「所有人看到同一份」的查詢：先問網站自己的快取，避免每位訪客各查一次資料庫。
 * 沒有快取層才退回直接查；快取層明確回報資料庫失敗時不退回，免得在資料庫已經撐不住時再加壓。
 */
export async function cachedRpc(name: CachedRpcName, params: Params = {}, viaCache = import.meta.env.PROD): Promise<RpcResult> {
  return (await fetchShared(name, params, viaCache)) ?? supabase.rpc(name, params);
}
