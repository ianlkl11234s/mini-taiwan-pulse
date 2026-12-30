import { supabase } from "./supabase";

/** 走 Worker 共用快取的 RPC（deploy/cloudflare/src/live-rpc.js 的白名單，兩邊要一起改） */
export type CachedRpcName =
  | "get_ship_dates" | "get_ship_trails"
  | "get_flight_dates" | "get_flight_trails"
  | "get_bus_trails" | "get_bus_intercity_trails";

type Params = Record<string, string | string[] | null>;
type RpcResult = { data: unknown; error: { message: string } | null };

const ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY ?? import.meta.env.SUPABASE_ANON_KEY;
const TIMEOUT_MS = 60_000;

/**
 * 整天軌跡這類「所有人同一份、30 分鐘才更新」的大型 RPC：先問網站自己的快取，避免每位訪客各查一次資料庫。
 * 沒有快取層（本機開發、預覽站）才退回直接查；快取層明確回報資料庫失敗時不退回，免得在資料庫已經撐不住時再加壓。
 */
export async function cachedRpc(name: CachedRpcName, params: Params = {}, viaCache = import.meta.env.PROD): Promise<RpcResult> {
  if (viaCache && ANON_KEY) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== null) query.set(key, Array.isArray(value) ? `{${value.join(",")}}` : value);
    }
    const search = query.toString();
    const response = await fetch(`/api/live-rpc/${name}${search ? `?${search}` : ""}`, {
      headers: { apikey: ANON_KEY },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }).catch((error: unknown) => {
      if (error instanceof DOMException) return error;
      return null;
    });
    if (response instanceof DOMException) return { data: null, error: { message: response.message } };
    if (response?.headers.get("x-pulse-src") === "live-rpc") {
      if (response.ok) {
        try {
          return { data: await response.json(), error: null };
        } catch (error) {
          return { data: null, error: { message: String(error) } };
        }
      }
      if (response.status >= 500) return { data: null, error: { message: `live-rpc ${response.status}` } };
    }
  }
  return supabase.rpc(name, params);
}
