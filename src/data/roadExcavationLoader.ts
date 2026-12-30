import { cachedRpc } from "../lib/cachedRpc";
import { supabase } from "../lib/supabase";
import { withLoading } from "../lib/loadingRegistry";
import {
  buildTimeBreakpoints,
  isRoadExcavationOutOfRange,
  type TimeBreakpoints,
} from "./roadExcavationTypes";

/**
 * 道路挖掘施工 loader（許可型：核准期間、管線種類、申請單位、施工範圍面）。
 * - RPC：`get_road_excavation_day(p_date, p_bbox, p_with_geom)`（gis-platform mig 586），回傳 jsonb FeatureCollection；兩段式：
 *   1. 日資料 `p_with_geom:false`（全台約 5,800 筆代表點，properties 完整，冷快取 <300ms）→ 時間軸／篩選／圖例／代表點
 *   2. 面線 `p_with_geom:true`＋畫面 bbox（外擴 25%），放大到面線縮放才抓，以 date＋bbox 快取（最多 4 筆）
 * - 以「日」為單位回傳與該日有重疊的所有期間版本；同一天內拖時間軸零查詢，跨日才打 RPC（日期變才打）
 * - 與 roadEvents（TDX 通報型：事故／施工／壅塞）不同，本層是許可型，涵蓋市區道路
 */

export interface ExcavationSourceHealth {
  fetch_unit: string;
  src: string;
  state: string;
  rows: number | null;
  interval_min: number | null;
  last_ok_at: string | null;
  last_attempt_at: string | null;
  source_last_modified: string | null;
  healthy: boolean;
}

export interface ExcavationMeta {
  date: string;
  out_of_range: boolean;
  generated_at: string | null;
  limit: number | null;
  returned: number | null;
  truncated: boolean;
  /** RPC 回的是施工範圍面線（true）或代表點（false）；舊版 RPC 沒有此欄 → null */
  with_geom: boolean | null;
  sources: ExcavationSourceHealth[];
}

export interface ExcavationDay {
  date: string;
  /** GeoJSON features：id／src／status／pipe_group／t0／t1（毫秒）等，原樣保留 RPC 屬性 */
  features: GeoJSON.Feature[];
  meta: ExcavationMeta;
  /** 載入時算好一次的時間斷點，tick 只做二分搜尋 */
  breakpoints: TimeBreakpoints;
}

const num = (v: unknown): number | null => {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

function parseMeta(raw: unknown, date: string): ExcavationMeta {
  const m = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const sources = Array.isArray(m.sources) ? m.sources : [];
  return {
    date: typeof m.date === "string" ? m.date : date,
    out_of_range: m.out_of_range === true,
    generated_at: typeof m.generated_at === "string" ? m.generated_at : null,
    limit: num(m.limit),
    returned: num(m.returned),
    truncated: m.truncated === true,
    with_geom: typeof m.with_geom === "boolean" ? m.with_geom : null,
    sources: sources.map((s) => {
      const r = (s ?? {}) as Record<string, unknown>;
      return {
        fetch_unit: String(r.fetch_unit ?? ""),
        src: String(r.src ?? ""),
        state: String(r.state ?? ""),
        rows: num(r.rows),
        interval_min: num(r.interval_min),
        last_ok_at: typeof r.last_ok_at === "string" ? r.last_ok_at : null,
        last_attempt_at: typeof r.last_attempt_at === "string" ? r.last_attempt_at : null,
        source_last_modified: typeof r.source_last_modified === "string" ? r.source_last_modified : null,
        healthy: r.healthy !== false,
      };
    }),
  };
}

/**
 * 把 RPC 回應整理成可上圖的一天資料。
 * - 沒有幾何的 feature 丟掉；t0 不是有限數的丟掉（沒有開始時間無法判斷何時存在，不補 0）
 * - t1 為 null 的 feature **不帶 t1 屬性**（Mapbox filter 用 `has` 判斷「到現在仍在」）
 */
export function parseExcavationDay(date: string, payload: unknown): ExcavationDay {
  const p = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  const meta = parseMeta(p.meta, date);
  const features: GeoJSON.Feature[] = [];
  const times: { t0: number; t1: number | null }[] = [];
  if (!meta.out_of_range && Array.isArray(p.features)) {
    for (const f of p.features as GeoJSON.Feature[]) {
      if (!f || !f.geometry || typeof f.geometry !== "object") continue;
      const props = { ...((f.properties ?? {}) as Record<string, unknown>) };
      const t0 = num(props.t0);
      if (t0 == null) continue;
      const t1 = num(props.t1);
      props.t0 = t0;
      if (t1 == null) delete props.t1; else props.t1 = t1;
      times.push({ t0, t1 });
      features.push({ type: "Feature", geometry: f.geometry, properties: props });
    }
  }
  return { date, features, meta, breakpoints: buildTimeBreakpoints(times) };
}

async function fetchDayUncached(date: string): Promise<ExcavationDay> {
  const { data, error } = await withLoading(
    `road-excavation:${date}`,
    `道路挖掘施工 ${date}`,
    cachedRpc("get_road_excavation_day", { p_date: date, p_bbox: null, p_with_geom: false }),
  );
  if (error) throw new Error(`get_road_excavation_day(${date}): ${error.message}`);
  return parseExcavationDay(date, data);
}

// ── LRU 7 天（跨日才打 RPC；今天的資料會被收集器持續更新，快取 10 分鐘後重抓）──

export const ROAD_EXCAVATION_CACHE_MAX = 7;
export const ROAD_EXCAVATION_CACHE_TTL_MS = 10 * 60_000;

interface CacheEntry {
  day: ExcavationDay;
  fetchedAt: number;
}

const cache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<ExcavationDay>>();

/** 測試用：清空快取 */
export function resetRoadExcavationCache(): void {
  cache.clear();
  inflight.clear();
  geomCache.clear();
  geomInflight.clear();
}

/** 測試用：目前快取的日期（由舊到新使用） */
export function roadExcavationCachedDates(): string[] {
  return [...cache.keys()];
}

/**
 * 取指定日期的資料。
 * - 超出回看範圍（今天往前 6 天）：不打 RPC，回 out_of_range 的空資料
 * - 命中 LRU 且在 TTL 內：不打 RPC
 * - 同日期併發請求共用同一個 Promise
 */
export function fetchRoadExcavationDay(date: string, now: () => number = Date.now): Promise<ExcavationDay> {
  if (isRoadExcavationOutOfRange(date, now())) {
    return Promise.resolve(parseExcavationDay(date, { meta: { date, out_of_range: true, sources: [] }, features: [] }));
  }
  const hit = cache.get(date);
  if (hit && now() - hit.fetchedAt < ROAD_EXCAVATION_CACHE_TTL_MS) {
    // 取用後移到最新（LRU）
    cache.delete(date);
    cache.set(date, hit);
    return Promise.resolve(hit.day);
  }
  const pending = inflight.get(date);
  if (pending) return pending;
  const p = fetchDayUncached(date)
    .then((day) => {
      cache.delete(date);
      cache.set(date, { day, fetchedAt: now() });
      while (cache.size > ROAD_EXCAVATION_CACHE_MAX) {
        const oldest = cache.keys().next().value;
        if (oldest === undefined) break;
        cache.delete(oldest);
      }
      return day;
    })
    .finally(() => { inflight.delete(date); });
  inflight.set(date, p);
  return p;
}

// ── 面線（放大後依畫面 bbox 另抓；日資料只有代表點）──────────────────

/** [minLon, minLat, maxLon, maxLat] */
export type Bbox = [number, number, number, number];

export const ROAD_EXCAVATION_GEOM_CACHE_MAX = 4;
/** 畫面 bbox 四邊各外擴的比例（小幅平移不必重抓） */
export const ROAD_EXCAVATION_GEOM_PAD = 0.25;

export interface ExcavationGeomEntry {
  date: string;
  /** 實際送出的（已外擴）bbox */
  bbox: Bbox;
  day: ExcavationDay;
  fetchedAt: number;
}

const geomCache = new Map<string, ExcavationGeomEntry>();
const geomInflight = new Map<string, Promise<ExcavationGeomEntry>>();

const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

export function expandBbox(b: Bbox, pad = ROAD_EXCAVATION_GEOM_PAD): Bbox {
  const dx = (b[2] - b[0]) * pad;
  const dy = (b[3] - b[1]) * pad;
  return [
    r4(Math.max(-180, b[0] - dx)),
    r4(Math.max(-90, b[1] - dy)),
    r4(Math.min(180, b[2] + dx)),
    r4(Math.min(90, b[3] + dy)),
  ];
}

export function bboxContains(outer: Bbox, inner: Bbox): boolean {
  return outer[0] <= inner[0] && outer[1] <= inner[1] && outer[2] >= inner[2] && outer[3] >= inner[3];
}

export const geomKey = (date: string, bbox: Bbox) => `${date}|${bbox.join(",")}`;

/** 測試用：目前快取的面線 key（由舊到新使用） */
export function roadExcavationCachedGeomKeys(): string[] {
  return [...geomCache.keys()];
}

/**
 * 取畫面範圍內的施工範圍面線（`p_with_geom:true`＋bbox）。
 * - 同日期已有（未過 TTL）且涵蓋目前畫面的快取 → 不打 RPC
 * - 否則以畫面外擴 25% 的 bbox 打 RPC；同 key 併發共用一個 Promise；最多保留 4 筆（LRU）
 * - 超出回看範圍回空資料。回應是否仍適用（日期切換）由呼叫端比對 entry.date 丟棄。
 */
export function fetchRoadExcavationGeom(date: string, view: Bbox, now: () => number = Date.now): Promise<ExcavationGeomEntry> {
  if (isRoadExcavationOutOfRange(date, now())) {
    return Promise.resolve({
      date,
      bbox: view,
      day: parseExcavationDay(date, { meta: { date, out_of_range: true, sources: [] }, features: [] }),
      fetchedAt: now(),
    });
  }
  for (const [k, e] of geomCache) {
    if (e.date === date && now() - e.fetchedAt < ROAD_EXCAVATION_CACHE_TTL_MS && bboxContains(e.bbox, view)) {
      geomCache.delete(k);
      geomCache.set(k, e);
      return Promise.resolve(e);
    }
  }
  const bbox = expandBbox(view);
  const key = geomKey(date, bbox);
  const pending = geomInflight.get(key);
  if (pending) return pending;
  const p = withLoading(
    `road-excavation-geom:${date}`,
    `道路挖掘施工 ${date} 施工範圍`,
    supabase.rpc("get_road_excavation_day", { p_date: date, p_bbox: bbox, p_with_geom: true }),
  )
    .then(({ data, error }) => {
      if (error) throw new Error(`get_road_excavation_day(${date}, bbox, geom): ${error.message}`);
      const entry: ExcavationGeomEntry = { date, bbox, day: parseExcavationDay(date, data), fetchedAt: now() };
      geomCache.delete(key);
      geomCache.set(key, entry);
      while (geomCache.size > ROAD_EXCAVATION_GEOM_CACHE_MAX) {
        const oldest = geomCache.keys().next().value;
        if (oldest === undefined) break;
        geomCache.delete(oldest);
      }
      return entry;
    })
    .finally(() => { geomInflight.delete(key); });
  geomInflight.set(key, p);
  return p;
}

// ── 圖例用的 meta 摘要（hook 寫、圖例讀）──────────────────────────

export interface ExcavationMetaState {
  /** 目前顯示的日期 */
  date: string;
  outOfRange: boolean;
  /** 載入失敗（顯示錯誤提示，不畫） */
  error: boolean;
  meta: ExcavationMeta | null;
}

let metaState: ExcavationMetaState | null = null;
const listeners = new Set<() => void>();

export function setRoadExcavationMeta(s: ExcavationMetaState | null): void {
  metaState = s;
  for (const cb of listeners) cb();
}

export const roadExcavationMetaStore = {
  subscribe(cb: () => void): () => void {
    listeners.add(cb);
    return () => { listeners.delete(cb); };
  },
  get(): ExcavationMetaState | null {
    return metaState;
  },
};

// ── 來源健康（圖例）────────────────────────────────────────────────

/** ISO 時間字串 → 台北 HH:mm；解析不了回 null */
export function taipeiHHmm(iso: string | null): string | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return null;
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Taipei", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(t));
}

/** ISO 時間字串 → 台北 MM/DD；解析不了回 null */
export function taipeiMonthDay(iso: string | null): string | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return null;
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei", month: "2-digit", day: "2-digit" }).formatToParts(new Date(t));
  const g = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${g("month")}/${g("day")}`;
}

export interface StaleUnit {
  /** 單位名（縣市；公路局的縣市單位寫成縣市名） */
  unit: string;
  src: string;
  /** 最後成功時間（台北 HH:mm）；沒有成功過回 null */
  hhmm: string | null;
}

/**
 * 不健康（healthy=false）的非公路局單位，以及公路局的不健康單位（縣市）。
 * fetch_unit 形如 `thb:基隆市`；其餘來源 fetch_unit 即 src 代號，單位名由呼叫端依 src 翻譯。
 */
export function staleUnits(meta: ExcavationMeta | null): StaleUnit[] {
  if (!meta) return [];
  return meta.sources
    .filter((s) => !s.healthy)
    .map((s) => ({
      unit: s.fetch_unit.includes(":") ? s.fetch_unit.split(":").slice(1).join(":") : s.fetch_unit,
      src: s.src,
      hhmm: taipeiHHmm(s.last_ok_at),
    }));
}

/** 公路局資料更新日：取所有公路局單位 source_last_modified 的最新者（台北 MM/DD）；沒有回 null */
export function thbUpdatedMonthDay(meta: ExcavationMeta | null): string | null {
  if (!meta) return null;
  let best = -Infinity;
  let bestIso: string | null = null;
  for (const s of meta.sources) {
    if (s.src !== "thb" || !s.source_last_modified) continue;
    const t = Date.parse(s.source_last_modified);
    if (Number.isFinite(t) && t > best) { best = t; bestIso = s.source_last_modified; }
  }
  return taipeiMonthDay(bestIso);
}

/** 各來源最後成功時間（每個 src 取最新的 last_ok_at，台北 HH:mm） */
export function lastOkBySrc(meta: ExcavationMeta | null): Record<string, string> {
  const out: Record<string, number> = {};
  if (!meta) return {};
  for (const s of meta.sources) {
    const t = s.last_ok_at ? Date.parse(s.last_ok_at) : NaN;
    if (Number.isFinite(t) && (out[s.src] === undefined || t > out[s.src]!)) out[s.src] = t;
  }
  const res: Record<string, string> = {};
  for (const [src, t] of Object.entries(out)) res[src] = taipeiHHmm(new Date(t).toISOString())!;
  return res;
}
