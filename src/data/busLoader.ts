/**
 * 公車資料載入 — 靜態路線 + Supabase 即時位置
 */

import type { BusRouteData, BusRouteGeometry, BusPosition, BusDateInfo, BusTrail, TrailPoint } from "../types";
import { BusCity, BUS_CITY_CONFIG, BUS_INTERCITY_ROUTES_JSON } from "../types";
import { supabase, supabaseConfigured } from "../lib/supabase";
import { cachedRpc } from "../lib/cachedRpc";
import { withLoading } from "../lib/loadingRegistry";
import { dedupRpc } from "../lib/rpcDebounce";

/** 路線 JSON 原始形狀：v2 檔移除可推導的 cumDist（舊檔仍含，直接沿用） */
export type RawBusRouteGeometry = Omit<BusRouteGeometry, "cumDist" | "totalDist"> & {
  cumDist?: number[];
  totalDist?: number;
};

/**
 * 累積距離（degree 空間二維歐氏距離逐段累加，首元素 0）。
 * 公式須與 scripts/preprocess/preprocess-bus-routes.py compute_cum_dist 完全一致；
 * 原檔另做 round(v, 6)，此處不 round（差 ≤ 5e-7 度 ≈ 5.5 cm）。
 */
export function computeCumDist(coords: readonly (readonly [number, number])[]): number[] {
  const n = coords.length;
  const cum = new Array<number>(n);
  if (n === 0) return cum;
  cum[0] = 0;
  let acc = 0;
  for (let i = 1; i < n; i++) {
    const a = coords[i - 1]!, b = coords[i]!;
    const dx = b[0] - a[0], dy = b[1] - a[1];
    acc += Math.sqrt(dx * dx + dy * dy);
    cum[i] = acc;
  }
  return cum;
}

/** 缺 cumDist 時就地補算（totalDist 取重算末值，確保 progress ≤ 1）；已有則原樣沿用 */
export function normalizeBusRoute(val: RawBusRouteGeometry): BusRouteGeometry {
  if (val.cumDist && val.totalDist !== undefined) return val as BusRouteGeometry;
  const cumDist = computeCumDist(val.coords);
  const route = val as BusRouteGeometry;
  route.cumDist = cumDist;
  route.totalDist = cumDist.length > 0 ? cumDist[cumDist.length - 1]! : 0;
  return route;
}

/** 把整份路線 JSON 轉成 BusRouteData（補算 cumDist + 建 routeUid 索引），回傳補算耗時 */
export function buildBusRouteData(raw: Record<string, RawBusRouteGeometry>): { data: BusRouteData; normalizeMs: number } {
  const routes = new Map<string, BusRouteGeometry>();
  const routeIndex = new Map<string, string[]>();
  const t0 = performance.now();
  for (const [key, val] of Object.entries(raw)) {
    const route = normalizeBusRoute(val);
    routes.set(key, route);
    const uid = route.routeUid;
    if (!routeIndex.has(uid)) routeIndex.set(uid, []);
    routeIndex.get(uid)!.push(key);
  }
  return { data: { routes, routeIndex }, normalizeMs: performance.now() - t0 };
}

// Per-city route cache
const cityRouteCache = new Map<BusCity, BusRouteData>();
const cityRouteFetching = new Map<BusCity, Promise<BusRouteData>>();

// 公車即時位置：只有初次載入顯示 loading，背景 30s tick 靜默（避免 loading UI 每次閃）
const busCurrentLoadedOnce = new Set<string>();

/** 載入指定城市的靜態路線幾何（lazy，有 per-city 快取） */
export async function loadBusRoutesForCity(city: BusCity): Promise<BusRouteData> {
  if (cityRouteCache.has(city)) return cityRouteCache.get(city)!;

  // 正在 fetching 中，複用同一個 promise
  if (cityRouteFetching.has(city)) return cityRouteFetching.get(city)!;

  const promise = withLoading(
    `bus-routes-${city}`,
    `公車路線 ${city}`,
    fetch(BUS_CITY_CONFIG[city].jsonFile).then((r) => {
      if (!r.ok) throw new Error(`Bus routes ${city}: ${r.status}`);
      return r.json() as Promise<Record<string, RawBusRouteGeometry>>;
    }),
  ).then((raw) => {
    const { data: result, normalizeMs } = buildBusRouteData(raw);
    console.log(`[Bus] Loaded ${result.routes.size} route shapes for ${city} (cumDist ${normalizeMs.toFixed(1)}ms)`);
    cityRouteCache.set(city, result);
    cityRouteFetching.delete(city);
    return result;
  }).catch((err) => {
    console.warn(`[Bus] Failed to load routes for ${city}:`, err);
    cityRouteFetching.delete(city);
    const empty: BusRouteData = { routes: new Map(), routeIndex: new Map() };
    return empty;
  });

  cityRouteFetching.set(city, promise);
  return promise;
}

/** 向後兼容 wrapper（呼叫 loadBusRoutesForCity("Taipei")） */
export async function loadBusRoutes(): Promise<BusRouteData> {
  return loadBusRoutesForCity("Taipei");
}

/** 從 Supabase 拉取即時公車位置（25s 內重複呼叫直接複用） */
export async function fetchBusCurrent(cities: BusCity[]): Promise<BusPosition[]> {
  if (!supabaseConfigured) return [];
  if (cities.length === 0) return [];

  const dedupKey = `get_bus_current:${[...cities].sort().join(",")}`;
  const firstLoad = !busCurrentLoadedOnce.has(dedupKey);

  return dedupRpc(dedupKey, async () => {
    const rpc = supabase.rpc("get_bus_current", { cities });
    const { data, error } = await (firstLoad
      ? withLoading(dedupKey, `公車即時 ${cities.join("/")}`, rpc)
      : rpc);
    busCurrentLoadedOnce.add(dedupKey);
    if (error) {
      console.warn("[Bus] RPC error:", error.message);
      return [];
    }
    if (!data) return [];

    return (data as any[]).map((row) => ({
      plateNumb: row.plate_numb,
      routeUid: row.route_uid,
      routeName: row.route_name,
      direction: row.direction,
      city: row.city,
      lat: row.bus_lat,
      lng: row.bus_lng,
      speed: row.speed ?? 0,
      collectedAt: new Date(row.collected_at).getTime() / 1000,
    }));
  }, 25_000);
}

// ── Replay (歷史回放) ──

/** 解析 trail string → TrailPoint[]（與 shipLoader 同格式） */
function parseTrail(trail: string): TrailPoint[] {
  const segments = trail.split(";");
  const result: TrailPoint[] = new Array(segments.length);
  for (let i = 0; i < segments.length; i++) {
    const parts = segments[i]!.split(",");
    result[i] = [+parts[0]!, +parts[1]!, 0, +parts[2]!];
  }
  return result;
}

/** 取得可用日期清單 */
export async function fetchBusDates(): Promise<BusDateInfo[]> {
  if (!supabaseConfigured) return [];
  const { data, error } = await withLoading(
    "bus:dates",
    "公車日期",
    supabase.rpc("get_bus_dates"),
  );
  if (error) {
    console.warn("[Bus] get_bus_dates error:", error.message);
    return [];
  }
  if (!data) return [];
  return (data as any[]).map((d) => ({
    day: d.day,
    records: Number(d.records),
    buses: Number(d.buses),
  }));
}

/** 單一城市 fetch，內部使用 */
async function fetchBusTrailsForCity(date: string, city: BusCity): Promise<BusTrail[]> {
  const { data, error } = await cachedRpc("get_bus_trails", {
    target_date: date,
    cities: [city],
  });
  if (error) {
    console.warn(`[Bus] get_bus_trails error (${city}):`, error.message);
    return [];
  }
  if (!data) return [];

  return (data as any[]).map((row) => ({
    plateNumb: row.plate_numb,
    routeUid: row.route_uid ?? null,
    routeName: row.route_name ?? null,
    direction: row.direction ?? 0,
    city: row.city ?? null,
    path: parseTrail(row.trail),
  }));
}

/**
 * 載入指定日期的公車歷史軌跡
 * 分 city 平行 fetch 後合併，避免單次 response 超過 Supabase ~4MB 限制
 */
export async function fetchBusTrails(date: string, cities: BusCity[]): Promise<BusTrail[]> {
  if (!supabaseConfigured) return [];
  if (cities.length === 0) return [];

  const results = await withLoading(
    `bus-trails:${date}`,
    `公車軌跡 ${date}`,
    Promise.all(cities.map((city) => fetchBusTrailsForCity(date, city))),
  );

  const merged = results.flat();
  console.log(`[Bus] Trails for ${date}: ${merged.length} buses (${cities.join("+")})`);
  return merged;
}

// ============================================================
// 公路客運 (InterCity) ─ 全國單一資料源，無 city 切換
// ============================================================

let intercityRouteCache: BusRouteData | null = null;
let intercityRouteFetching: Promise<BusRouteData> | null = null;

/** 載入公路客運靜態路線幾何（全國單一檔，lazy） */
export async function loadBusIntercityRoutes(): Promise<BusRouteData> {
  if (intercityRouteCache) return intercityRouteCache;
  if (intercityRouteFetching) return intercityRouteFetching;

  intercityRouteFetching = withLoading(
    "bus-routes-intercity",
    "公路客運路線",
    fetch(BUS_INTERCITY_ROUTES_JSON).then((r) => {
      if (!r.ok) throw new Error(`Bus intercity routes: ${r.status}`);
      return r.json() as Promise<Record<string, RawBusRouteGeometry>>;
    }),
  ).then((raw) => {
    const { data: result, normalizeMs } = buildBusRouteData(raw);
    console.log(`[BusIntercity] Loaded ${result.routes.size} route shapes (cumDist ${normalizeMs.toFixed(1)}ms)`);
    intercityRouteCache = result;
    intercityRouteFetching = null;
    return result;
  }).catch((err) => {
    console.warn("[BusIntercity] Failed to load routes:", err);
    intercityRouteFetching = null;
    const empty: BusRouteData = { routes: new Map(), routeIndex: new Map() };
    return empty;
  });

  return intercityRouteFetching;
}

/** 拉取公路客運即時位置（25s 內重複呼叫直接複用） */
export async function fetchBusIntercityCurrent(): Promise<BusPosition[]> {
  if (!supabaseConfigured) return [];

  const firstLoad = !busCurrentLoadedOnce.has("get_bus_intercity_current");

  return dedupRpc("get_bus_intercity_current", async () => {
    // 無 city 過濾：sub_authorities=NULL 取全部
    const rpc = supabase.rpc("get_bus_intercity_current", { sub_authorities: null });
    const { data, error } = await (firstLoad
      ? withLoading("get_bus_intercity_current", "公路客運即時", rpc)
      : rpc);
    busCurrentLoadedOnce.add("get_bus_intercity_current");
    if (error) {
      console.warn("[BusIntercity] RPC error:", error.message);
      return [];
    }
    if (!data) return [];

    return (data as any[]).map((row) => ({
      plateNumb: row.plate_numb,
      routeUid: row.route_uid,
      routeName: row.route_name,
      direction: row.direction,
      city: row.city,
      lat: row.bus_lat,
      lng: row.bus_lng,
      speed: row.speed ?? 0,
      collectedAt: new Date(row.collected_at).getTime() / 1000,
    }));
  }, 25_000);
}

/** 取得公路客運可用日期清單 */
export async function fetchBusIntercityDates(): Promise<BusDateInfo[]> {
  if (!supabaseConfigured) return [];
  const { data, error } = await withLoading(
    "bus-intercity:dates",
    "公路客運日期",
    supabase.rpc("get_bus_intercity_dates"),
  );
  if (error) {
    console.warn("[BusIntercity] get_bus_intercity_dates error:", error.message);
    return [];
  }
  if (!data) return [];
  return (data as any[]).map((d) => ({
    day: d.day,
    records: Number(d.records),
    buses: Number(d.buses),
  }));
}

/** 載入公路客運指定日期歷史軌跡（全國單一 RPC 呼叫） */
export async function fetchBusIntercityTrails(date: string): Promise<BusTrail[]> {
  if (!supabaseConfigured) return [];

  const result = await withLoading(
    `bus-intercity-trails:${date}`,
    `公路客運軌跡 ${date}`,
    cachedRpc("get_bus_intercity_trails", {
      target_date: date,
      sub_authorities: null,
    }),
  );

  if (result.error) {
    console.warn("[BusIntercity] get_bus_intercity_trails error:", result.error.message);
    return [];
  }
  if (!result.data) return [];

  const trails: BusTrail[] = (result.data as any[]).map((row) => ({
    plateNumb: row.plate_numb,
    routeUid: row.route_uid ?? null,
    routeName: row.route_name ?? null,
    direction: row.direction ?? 0,
    city: row.city ?? null,
    path: parseTrail(row.trail),
  }));

  console.log(`[BusIntercity] Trails for ${date}: ${trails.length} buses`);
  return trails;
}
