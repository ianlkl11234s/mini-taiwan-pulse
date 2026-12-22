/**
 * Intel Panel — Supabase loader（來源健康 + 升溫排行）
 *
 * 對應 migration 167 (get_source_health) + 166 (get_news_trending)
 */
import { supabase, supabaseConfigured } from "../lib/supabase";
import { withLoading } from "../lib/loadingRegistry";
import { cachedOnce, cachedByKey, keyedThunkCache } from "../lib/loaderCache";
import { isAccessDenied } from "../lib/layerGates";

// TTL：對齊 60s polling interval，讓 IntelPanel + MonitorPanel 同 tick 共享一次 fetch、減輕連線池。
const TTL_FAST = 55_000;   // 即時值（pressure / market / alertSummary）— 約每次輪詢實打一次
const TTL_SLOW = 115_000;  // 慢變（source health / trending / signals timeline / yt live）— 約每兩次輪詢才實打一次
const TTL_DAILY = 60 * 60_000;  // 每日一次（pla activity）
const TTL_WEEKLY = 5 * 60_000;  // 5 分鐘（health weekly / alert series 24h）

/**
 * Runtime-safe 陣列收斂。
 * `(x ?? []) as T[]` 只在 x 是 null/undefined 時擋得住 —— RPC 若回傳非陣列的
 * truthy 值（例如空物件 `{}`），型別斷言完全蓋不住，下游 `[...x]` / `x.map()`
 * 會直接對不可疊代物件炸掉（曾讓 PressureDrawer 清空整個 React root）。
 * 所有 loader 一律經這支收斂，非陣列一律降級成 `[]`。
 */
function asArray<T>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}

// ── Source health ────────────────────────────────────────────────

export type SourceStatus = "ok" | "lagging" | "degraded" | "unknown";

export interface SourceHealthRow {
  feed_url: string;
  source: string;
  county_hint: string | null;
  status: SourceStatus;
  lag_sec: number | null;
  consecutive_fail: number;
  last_error: string | null;
  last_success_at: string | null;
}

export interface SourceHealthSummary {
  total: number;
  ok: number;
  lagging: number;
  degraded: number;
  unknown: number;
  rows: SourceHealthRow[];
}

function summarize(rows: SourceHealthRow[]): SourceHealthSummary {
  const acc = { total: rows.length, ok: 0, lagging: 0, degraded: 0, unknown: 0 };
  for (const r of rows) acc[r.status] += 1;
  return { ...acc, rows };
}

async function _fetchSourceHealthRaw(): Promise<SourceHealthSummary> {
  if (!supabaseConfigured) throw new Error("Supabase 未設定");
  const { data, error } = await withLoading(
    "intel:source-health",
    "新聞來源健康",
    supabase.rpc("get_source_health"),
  );
  if (error) {
    console.warn("[Intel] get_source_health failed:", error.message);
    throw error;
  }
  return summarize(asArray<SourceHealthRow>(data));
}
export const fetchSourceHealth = cachedOnce(_fetchSourceHealthRaw, TTL_SLOW);

// ── Trending（升溫）─────────────────────────────────────────────

export interface TrendingRow {
  county: string;
  category: string;
  cnt: number;
  baseline_avg: number;
  surge_ratio: number | null;
}

async function _fetchNewsTrendingRaw(
  windowHours: number,
  limit: number,
): Promise<TrendingRow[]> {
  if (!supabaseConfigured) throw new Error("Supabase 未設定");
  const { data, error } = await withLoading(
    "intel:trending",
    "新聞升溫排行",
    supabase.rpc("get_news_trending", {
      p_window_hours: windowHours,
      p_limit: limit,
    }),
  );
  if (error) {
    console.warn("[Intel] get_news_trending failed:", error.message);
    throw error;
  }
  return asArray<TrendingRow>(data);
}
const _trendingCache = keyedThunkCache<TrendingRow[]>(TTL_SLOW);
export function fetchNewsTrending(windowHours = 1, limit = 30): Promise<TrendingRow[]> {
  return _trendingCache(`${windowHours}|${limit}`, () =>
    _fetchNewsTrendingRaw(windowHours, limit),
  );
}

/** 把 trending rows 攤平成 Set<"county|category"> 給卡片快速判 🔥 */
export function trendingKeys(rows: TrendingRow[], threshold = 2): Set<string> {
  const s = new Set<string>();
  for (const r of rows) {
    if (r.surge_ratio != null && r.surge_ratio >= threshold) {
      s.add(`${r.county}|${r.category}`);
    }
  }
  return s;
}

// ── Monitor Phase 2 ──────────────────────────────────────────────

/** 壓力指數單一訊號子分數（RPC per_signal 物件的一個 key，0-100）；權重不在前端複製 */
export interface PressureSignal {
  id: string;
  label: string;
  score: number; // 0-100
}

/** 壓力指數 0-100 + 10 signal 子分數（get_pressure_index_now()） */
export interface PressureIndexNow {
  composite: number;     // 0-100 加權後
  level: string | null;  // RPC 回 normal / attention / alert / emergency（前端等級色由分數決定，不讀此欄）
  vs_baseline: number | null;   // 與「平常同時段」差；null＝缺值
  vs_1h_ago: number | null;     // 與 1h 前差；null＝缺值
  per_signal: PressureSignal[];
  asof: string | null;   // ISO；來源是 RPC 的 updated_at（資料本身時間）
}

/** per_signal 物件的 key → 中文標籤（順序即顯示順序） */
export const PRESSURE_SIGNAL_LABELS: ReadonlyArray<readonly [string, string]> = [
  ["power", "供電"], ["road", "道路"], ["er", "急診"], ["earthquake", "地震"], ["alert", "警報"],
  ["rain", "降雨"], ["pumb", "抽水站"], ["aqi", "空品"], ["freeway", "國道"], ["flight", "航班"],
];

/** 解析 per_signal 物件；缺 key／非數值的訊號略過（不補 0） */
export function parsePressureSignals(raw: unknown): PressureSignal[] {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
  const obj = raw as Record<string, unknown>;
  const out: PressureSignal[] = [];
  for (const [id, label] of PRESSURE_SIGNAL_LABELS) {
    const score = requiredFiniteNumber(obj[id]);
    if (score !== null) out.push({ id, label, score });
  }
  return out;
}

export interface IntelLoadResult<T> {
  status: "ready" | "error" | "denied";
  data: T;
  lastSuccessAt: number | null;
  message?: string | null;
}

const EMPTY_PRESSURE: PressureIndexNow = {
  composite: 0, level: null, vs_baseline: null, vs_1h_ago: null, per_signal: [], asof: null,
};

function requiredFiniteNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string" || !value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

async function _fetchPressureIndexRaw(): Promise<IntelLoadResult<PressureIndexNow>> {
  if (!supabaseConfigured) return { status: "error", data: EMPTY_PRESSURE, lastSuccessAt: null, message: "Supabase 未設定" };
  const { data, error } = await withLoading(
    "intel:pressure-index",
    "壓力指數",
    supabase.rpc("get_pressure_index_now"),
  );
  if (error) {
    console.warn("[Intel] get_pressure_index_now failed:", error.message);
    return {
      status: isAccessDenied(error) ? "denied" : "error",
      data: EMPTY_PRESSURE,
      lastSuccessAt: null,
      message: error.message,
    };
  }
  // RPC 可能回 single row 或 array，做防呆攤平
  const row = Array.isArray(data) ? data[0] : data;
  const composite = requiredFiniteNumber(row?.composite);
  if (!row || row.updated_at == null || composite === null) {
    return { status: "error", data: EMPTY_PRESSURE, lastSuccessAt: null, message: "壓力指數尚無有效觀測值" };
  }
  return {
    status: "ready",
    lastSuccessAt: Date.now(),
    data: {
      composite,
      level: row.level ?? null,
      vs_baseline: requiredFiniteNumber(row.vs_baseline),
      vs_1h_ago: requiredFiniteNumber(row.vs_1h_ago),
      per_signal: parsePressureSignals(row.per_signal),
      asof: row.updated_at ?? null,
    },
  };
}
export const fetchPressureIndex = cachedOnce(_fetchPressureIndexRaw, TTL_FAST);

/** 多軌 signal 時間序列（給 TimelineDock Phase 2 multi-track） */
export interface SignalsTimelinePoint {
  signal: string;
  hour: string;     // ISO hour bucket
  score: number;    // 0-100
  level: string | null;
}

async function _fetchSignalsTimelineRaw(
  hours: number,
  signals: string[] | undefined,
): Promise<SignalsTimelinePoint[]> {
  if (!supabaseConfigured) throw new Error("Supabase 未設定");
  const { data, error } = await withLoading(
    "intel:signals-timeline",
    "信號時間軸",
    supabase.rpc("get_signals_timeline", {
      p_hours: hours,
      p_signals: signals ?? null,
    }),
  );
  if (error) throw error;
  // Migration 312 uses signal_type/hour_bucket/value. Keep the UI contract stable.
  return asArray<Record<string, unknown>>(data).flatMap(row => {
    const signal = row.signal_type ?? row.signal;
    const hour = row.hour_bucket ?? row.hour;
    const score = requiredFiniteNumber(row.value ?? row.score);
    if (typeof signal !== "string" || typeof hour !== "string" || !Number.isFinite(Date.parse(hour))
      || score == null || score < 0 || score > 100) return [];
    return [{signal, hour, score, level: typeof row.level === "string" ? row.level : null}];
  });
}
const _signalsCache = keyedThunkCache<SignalsTimelinePoint[]>(TTL_SLOW);
export function fetchSignalsTimeline(
  hours = 24,
  signals?: string[],
): Promise<SignalsTimelinePoint[]> {
  const key = `${hours}|${signals ? signals.slice().sort().join(",") : "*"}`;
  return _signalsCache(key, () => _fetchSignalsTimelineRaw(hours, signals));
}

/** TWSE 加權指數 — realtime.market_index_current（取最新一列） */
export interface MarketIndex {
  index: number;
  prev_close: number;
  /** open／high／low：null＝RPC 缺值（不補 0） */
  open: number | null;
  high: number | null;
  low: number | null;
  change: number;
  change_pct: number | null;
  turnover: string | null;  // 顯示用成交量「1365.1 萬張」（migration 325 起；上游欄位實為成交股數）
  time: string | null;      // "13:33"
  status: string | null;    // 盤中 / 收盤 / 休市
}

const EMPTY_MARKET: MarketIndex = {
  index: 0, prev_close: 0, open: 0, high: 0, low: 0,
  change: 0, change_pct: null, turnover: null, time: null, status: null,
};

async function _fetchMarketIndexRaw(): Promise<IntelLoadResult<MarketIndex>> {
  if (!supabaseConfigured) return { status: "error", data: EMPTY_MARKET, lastSuccessAt: null, message: "Supabase 未設定" };
  // realtime.* 不能直接打，走 public RPC wrapper（後端已上線 get_market_index_now）
  const { data, error } = await withLoading(
    "intel:market-index",
    "加權指數",
    supabase.rpc("get_market_index_now"),
  );
  if (error) {
    console.warn("[Intel] get_market_index_now failed:", error.message);
    return {
      status: isAccessDenied(error) ? "denied" : "error",
      data: EMPTY_MARKET,
      lastSuccessAt: null,
      message: error.message,
    };
  }
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return { status: "ready", data: EMPTY_MARKET, lastSuccessAt: Date.now() };
  const index = Number(row.index ?? row.idx ?? 0);
  const prev = Number(row.prev_close ?? row.y ?? 0);
  const change = Number(row.change ?? (index - prev).toFixed(2));
  // 缺值保留 null（migration 425 起 RPC 沒有前收盤價時回 NULL，不再回 0）
  const pct = row.change_pct != null ? Number(row.change_pct) : prev ? +((change / prev) * 100).toFixed(2) : null;
  return {
    status: "ready",
    lastSuccessAt: Date.now(),
    data: {
      index,
      prev_close: prev,
      open: requiredFiniteNumber(row.open),
      high: requiredFiniteNumber(row.high),
      low: requiredFiniteNumber(row.low),
      change,
      change_pct: pct,
      turnover: row.turnover ?? null,
      time: row.time ?? null,
      status: row.status ?? null,
    },
  };
}
export const fetchMarketIndex = cachedOnce(_fetchMarketIndexRaw, TTL_FAST);

/** 加權指數近 30 交易日日線 — public.get_market_index_daily（migration 325） */
export interface MarketIndexDailyPoint {
  trade_date: string;   // "2026-07-31"；週末/休市日無列，畫圖用日曆時間軸：不補點、長假斷線（spec §5.35 走勢圖）
  open: number;
  high: number;
  low: number;
  close: number;
  prev_close: number;
  change: number;
  change_pct: number;
  volume_lots: number;  // 張
}

async function _fetchMarketIndexHistoryRaw(): Promise<MarketIndexDailyPoint[]> {
  if (!supabaseConfigured) throw new Error("Supabase 未設定");
  const { data, error } = await withLoading(
    "intel:market-history",
    "加權指數 30 日",
    supabase.rpc("get_market_index_daily", { p_days: 30 }),
  );
  if (error) {
    console.warn("[Intel] get_market_index_daily failed:", error.message);
    throw error;
  }
  return asArray<MarketIndexDailyPoint>(data);
}
// 日線一天只長一筆（盤中最後一點為當日即時值），10 min TTL 比照 power 24h 慢輪詢
export const fetchMarketIndexHistory = cachedOnce(_fetchMarketIndexHistoryRaw, 10 * 60_000);

/** 共機動態 — realtime.pla_activity_daily（最新一日） */
export interface PlaAdizZone {
  key: "north" | "central" | "southwest" | "east";
  label: string;
  active: boolean;
}

export interface PlaActivity {
  sorties: number;
  crossed_median: number;
  plan_vessels: number;
  official_ships: number;
  adiz: PlaAdizZone[];
  as_of: string | null;   // "今日 06:00"
  source: string;
  title: string;
}

const PLA_FALLBACK_LABELS: Record<PlaAdizZone["key"], string> = {
  north: "北", central: "中", southwest: "西南", east: "東",
};
const EMPTY_PLA: PlaActivity = {
  sorties: 0, crossed_median: 0, plan_vessels: 0, official_ships: 0,
  adiz: (["north", "central", "southwest", "east"] as const).map((k) => ({
    key: k, label: PLA_FALLBACK_LABELS[k], active: false,
  })),
  as_of: null,
  source: "中華民國國防部 @MoNDefense · 每日 06:00 (UTC+8) 截止",
  title: "中共解放軍臺海周邊海、空域動態",
};

async function _fetchPlaActivityRaw(): Promise<PlaActivity> {
  if (!supabaseConfigured) return EMPTY_PLA;
  const { data, error } = await withLoading(
    "intel:pla-activity",
    "共機動態",
    supabase.rpc("get_pla_activity_latest"),
  );
  if (error) {
    console.warn("[Intel] get_pla_activity_latest failed:", error.message);
    return EMPTY_PLA;
  }
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return EMPTY_PLA;
  return {
    sorties: Number(row.sorties ?? 0),
    crossed_median: Number(row.crossed_median ?? 0),
    plan_vessels: Number(row.plan_vessels ?? 0),
    official_ships: Number(row.official_ships ?? 0),
    adiz: (["north", "central", "southwest", "east"] as const).map((k) => ({
      key: k,
      label: PLA_FALLBACK_LABELS[k],
      active: Boolean(row[`adiz_${k}`] ?? false),
    })),
    as_of: row.as_of ?? "今日 06:00",
    source: row.source ?? EMPTY_PLA.source,
    title: row.title ?? EMPTY_PLA.title,
  };
}
export const fetchPlaActivity = cachedOnce(_fetchPlaActivityRaw, TTL_DAILY);

/** 共機近 N 日趨勢 — public.get_pla_activity_range（migration 326）
 *  ⚠ sorties/crossed 可能為 null（該日通報解析失敗），與「0 架次」語意不同，
 *  畫圖務必當斷點處理，勿 ?? 0。 */
export interface PlaActivityDayPoint {
  report_date: string;
  sorties: number | null;
  crossed_median: number | null;
  plan_vessels: number | null;
  official_ships: number | null;
  chart_url: string | null;
}

async function _fetchPlaActivityHistoryRaw(): Promise<PlaActivityDayPoint[]> {
  if (!supabaseConfigured) return [];
  const { data, error } = await withLoading(
    "intel:pla-history",
    "共機 30 日",
    supabase.rpc("get_pla_activity_range", { p_days: 30 }),
  );
  if (error) {
    console.warn("[Intel] get_pla_activity_range failed:", error.message);
    return [];
  }
  const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
  return asArray<Record<string, unknown>>(data).map((r) => ({
    report_date: String(r.report_date),
    sorties: num(r.sorties),
    crossed_median: num(r.crossed_median),
    plan_vessels: num(r.plan_vessels),
    official_ships: num(r.official_ships),
    chart_url: (r.chart_url as string | null) ?? null,
  }));
}
export const fetchPlaActivityHistory = cachedOnce(_fetchPlaActivityHistoryRaw, TTL_DAILY);

/** CDC 公衛週報 — realtime.public_health_weekly（最新 ISO 週的 2 個指標：類流感、腸病毒） */
export interface CdcDisease {
  id: "flu" | "entero";
  label: string;
  en: string;
  value: string;
  unit: string;
  /** null 點＝該週缺值（不補 0） */
  spark: (number | null)[];
  /** null＝缺值（DB 端目前 ELSE 0，見 migration 312:2847，前端已 null-safe） */
  yoy: number | null;
  note: string;
  color: string;
  /** 該疾病自己的最新 ISO 週次（各疾病最新週可能不同）；沒有時沿用整批 week */
  week?: number;
}

export interface PublicHealthWeek {
  week: number;            // ISO 週
  diseases: CdcDisease[];
}

const EMPTY_HEALTH: PublicHealthWeek = { week: 0, diseases: [] };

const HEALTH_DEFAULTS: Record<CdcDisease["id"], { label: string; en: string; unit: string; color: string }> = {
  flu:    { label: "類流感", en: "ILI",         unit: "門急診/週", color: "#22c55e" },
  entero: { label: "腸病毒", en: "ENTEROVIRUS", unit: "急診人次",  color: "#eab308" },
};

/**
 * RPC 的 `id` 是 DB 的 `disease_code`（`influenza` / `dengue` / `enterovirus`），
 * 與前端這邊的短 id 不同名。
 *
 * ⚠️ 2026-08-21 修的 bug：少了這張對照表，下面的 `if (!def) continue` 會把
 * 類流感與腸病毒兩張卡**默默丟掉**，畫面上只剩登革熱一張（RPC 其實一直回 3 筆）。
 * 2026-12 起前端不再顯示登革熱（疾管署撤掉來源，PH-2）：RPC 若仍回 dengue 列，這裡查不到定義就丟棄。
 * 只對照不改前端 id —— `CdcDisease["id"]` 是元件的 React key 與色盤鍵，改名要動到別處。
 */
const HEALTH_ID_ALIAS: Record<string, CdcDisease["id"]> = {
  influenza:   "flu",
  enterovirus: "entero",
};

/**
 * YouTube live video resolver — Monitor Mode LiveWall 用
 * 對應 gis-platform migration 209，collector 每 5 min 把 14 家新聞台
 * 當前直播 video_id 解析寫進 realtime.yt_live_current。
 *
 * 為何要這支：YouTube `embed/live_stream?channel=UCxxx` 在很多頻道解析不到
 * primary live event（跳「無法播放這部影片」）。改用 `embed/<video_id>` 才可靠。
 */
export interface YtLiveVideo {
  handle: string;        // '@TVBSNEWS01'
  channel_id: string | null;  // UCxxx
  video_id: string | null;    // 11-char current live videoId
  title: string | null;
  is_live: boolean;
  view_count: number | null;
  last_error: string | null;
  observed_at: string | null;
  updated_at: string;
}

async function _fetchLiveVideosRaw(onlyLive: boolean): Promise<YtLiveVideo[]> {
  if (!supabaseConfigured) throw new Error("Supabase 未設定");
  const { data, error } = await withLoading(
    "intel:yt-live-videos",
    "YouTube 直播解析",
    supabase.rpc("get_yt_live_videos", { p_only_live: onlyLive }),
  );
  if (error) {
    console.warn("[Intel] get_yt_live_videos failed:", error.message);
    throw error;
  }
  return asArray<YtLiveVideo>(data);
}
const _liveVideosCache = keyedThunkCache<YtLiveVideo[]>(TTL_SLOW);
export function fetchLiveVideos(onlyLive = false): Promise<YtLiveVideo[]> {
  return _liveVideosCache(onlyLive ? "live" : "all", () => _fetchLiveVideosRaw(onlyLive));
}

async function _fetchPublicHealthWeeklyRaw(): Promise<PublicHealthWeek> {
  if (!supabaseConfigured) throw new Error("Supabase 未設定");
  const { data, error } = await withLoading(
    "intel:public-health",
    "CDC 公衛週報",
    supabase.rpc("get_public_health_weekly"),
  );
  if (error) {
    console.warn("[Intel] get_public_health_weekly failed:", error.message);
    throw error;
  }
  const rows = Array.isArray(data) ? data : data ? [data] : [];
  if (rows.length === 0) return EMPTY_HEALTH;
  const rowWeek = (r: { week?: unknown }) => { const w = Number(r?.week ?? 0); return Number.isFinite(w) ? w : 0; };
  // 整批 week＝各疾病中最新的一週（不再取第一列，避免第一列剛好是落後的疾病）
  // ISO 週次跨年不能直接比大小（W52 與隔年 W1）：換成週四時間再取最新者
  const week = latestIsoWeek(rows.map(rowWeek));
  const diseases: CdcDisease[] = [];
  for (const r of rows) {
    const raw = String(r.id ?? "");
    const id = HEALTH_ID_ALIAS[raw] ?? (raw as CdcDisease["id"]);
    const def = HEALTH_DEFAULTS[id];
    if (!def) continue;
    diseases.push({
      id,
      label: r.label ?? def.label,
      en: r.en ?? def.en,
      value: String(r.value ?? "—"),
      unit: r.unit ?? def.unit,
      spark: Array.isArray(r.spark) ? r.spark.map((v: unknown) => requiredFiniteNumber(v)) : [],
      yoy: requiredFiniteNumber(r.yoy),
      note: r.note ?? "",
      color: r.color ?? def.color,
      week: rowWeek(r) || week,
    });
  }
  return { week, diseases };
}
/**
 * RPC 只回 ISO 週次、不回年份：取「該週週四（台灣 00:00）不晚於現在 +7 天」的最近一年推算資料日期。
 * 週次 ≤0 或超出範圍回 null。（無法偵測落後超過一年的資料。）
 */
export function isoWeekThursdayMs(week: number, nowMs: number = Date.now()): number | null {
  if (!Number.isInteger(week) || week < 1 || week > 53) return null;
  const nowYear = new Date(nowMs + 8 * 3600_000).getUTCFullYear();
  for (let year = nowYear; year >= nowYear - 2; year--) {
    // ISO 週 1 含 1/4：先找該年 1/4 所在週的週四，再加 (week-1) 週
    const jan4 = Date.UTC(year, 0, 4);
    const dow = new Date(jan4).getUTCDay() || 7; // 週一=1…週日=7
    const week1Thu = jan4 + (4 - dow) * 86_400_000;
    const thu = week1Thu + (week - 1) * 7 * 86_400_000;
    // 週 53 在沒有第 53 週的年份會溢到隔年 → 跳過
    if (week === 53 && new Date(thu).getUTCFullYear() !== year) continue;
    const ms = thu - 8 * 3600_000; // 台灣 00:00 的 epoch
    if (ms <= nowMs + 7 * 86_400_000) return ms;
  }
  return null;
}

/** 在一批 ISO 週次中選出時間上最新的一週（跨年 W1 晚於 W52）；全部無效回 0。 */
export function latestIsoWeek(weeks: number[], nowMs: number = Date.now()): number {
  let best = 0;
  let bestMs = -Infinity;
  for (const w of weeks) {
    const ms = isoWeekThursdayMs(w, nowMs);
    if (ms !== null && ms > bestMs) { best = w; bestMs = ms; }
  }
  return best;
}

export const fetchPublicHealthWeekly = cachedOnce(_fetchPublicHealthWeeklyRaw, TTL_WEEKLY);

/* ────────────────────────────────────────────────────────────
 * 共機擾台戰情板（migration 332/333）
 *
 * ⚠️ 三個一定要照做的語意，違反了畫面就會說謊：
 *  1. `sorties` / `level` 為 null = 該日通報解析失敗，與「0 架次」完全不同
 *     （近 120 天有 18 天是真的 0）。圖上必須畫斷點，不可補 0。
 *  2. 百分位是**相對**的 —— 連續平靜的 120 天會讓中等日子排到高分位。
 *     顯示分級時必須同時給絕對數字與該級距門檻（summary 提供）。
 *  3. 機型的 `sortiesExact` 與 `sortiesShared` **不可相加**。混合項次
 *     「(3 sorties of fighter / UAV)」是兩種合計，拆不開。主指標用 `days`。
 * ──────────────────────────────────────────────────────────── */

/** 1 平靜 / 2 一般 / 3 偏高 / 4 高 / 5 顯著 */
export type PlaLevel = 1 | 2 | 3 | 4 | 5;

export const PLA_LEVEL_LABELS: Record<PlaLevel, string> = {
  1: "平靜", 2: "一般", 3: "偏高", 4: "高", 5: "顯著",
};
export const PLA_LEVEL_COLORS: Record<PlaLevel, string> = {
  1: "#34d399", 2: "#94a3b8", 3: "#fbbf24", 4: "#fb923c", 5: "#ef4444",
};

export interface PlaSeverityDay {
  reportDate: string;
  periodEnd: string | null;
  sorties: number | null;
  crossedMedian: number | null;
  planVessels: number | null;
  officialShips: number | null;
  adiz: { north: boolean; central: boolean; southwest: boolean; east: boolean };
  pctSorties: number | null;
  pctCrossed: number | null;
  /** 兩軸皆 ≥ p90 → 分級再升一級 */
  resonance: boolean;
  /** null = 該日解析失敗 */
  level: PlaLevel | null;
  chartUrl: string | null;
}

/** 統計值 null＝RPC 缺值（不補 0）；舊版畫面用 `toStrictPlaSummary`／`toStrictPlaKind` 還原成補 0 */
export interface PlaPercentiles { p50: number | null; p75: number | null; p90: number | null; p97: number | null; max: number | null }
export interface PlaSituationSummary {
  windowDays: number;
  dateFrom: string;
  dateTo: string;
  daysTotal: number | null;
  daysZero: number | null;
  daysUnknown: number | null;
  daysCrossed: number | null;
  sorties: PlaPercentiles;
  crossed: PlaPercentiles;
  zones: { north: number | null; central: number | null; southwest: number | null; east: number | null };
}

type Strict<T> = { [K in keyof T]: T[K] extends number | null ? number : T[K] };
export type PlaSituationSummaryStrict = Omit<PlaSituationSummary, "sorties" | "crossed" | "zones" | "daysTotal" | "daysZero" | "daysUnknown" | "daysCrossed"> & {
  daysTotal: number; daysZero: number; daysUnknown: number; daysCrossed: number;
  sorties: Strict<PlaPercentiles>; crossed: Strict<PlaPercentiles>; zones: Strict<PlaSituationSummary["zones"]>;
};
const z0 = (v: number | null) => v ?? 0;
const strictPct = (p: PlaPercentiles): Strict<PlaPercentiles> => ({ p50: z0(p.p50), p75: z0(p.p75), p90: z0(p.p90), p97: z0(p.p97), max: z0(p.max) });
export function toStrictPlaSummary(r: PlaSituationSummary): PlaSituationSummaryStrict {
  return {
    ...r,
    daysTotal: z0(r.daysTotal), daysZero: z0(r.daysZero), daysUnknown: z0(r.daysUnknown), daysCrossed: z0(r.daysCrossed),
    sorties: strictPct(r.sorties), crossed: strictPct(r.crossed),
    zones: { north: z0(r.zones.north), central: z0(r.zones.central), southwest: z0(r.zones.southwest), east: z0(r.zones.east) },
  };
}

export interface PlaKindStat {
  kind: string;
  /** 出現天數 —— 唯一精確的彙總指標；null＝缺值 */
  days: number | null;
  /** 單一機型項次的架次總和（精確） */
  sortiesExact: number | null;
  /** 混合項次架次（與其他機型共享，**不可**與 exact 相加） */
  sortiesShared: number | null;
  itemsTotal: number | null;
  itemsSingle: number | null;
}
export type PlaKindStatStrict = { kind: string; days: number; sortiesExact: number; sortiesShared: number; itemsTotal: number; itemsSingle: number };
export function toStrictPlaKind(k: PlaKindStat): PlaKindStatStrict {
  return {
    kind: k.kind, days: z0(k.days), sortiesExact: z0(k.sortiesExact), sortiesShared: z0(k.sortiesShared),
    itemsTotal: z0(k.itemsTotal), itemsSingle: z0(k.itemsSingle),
  };
}

export const PLA_KIND_LABELS: Record<string, string> = {
  fighter: "戰機", bomber: "轟炸機", support: "輔戰機",
  uav: "無人機", helicopter: "直升機", balloon: "空飄氣球",
};

const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

async function _fetchPlaSeverityDaily(windowDays: number): Promise<PlaSeverityDay[]> {
  if (!supabaseConfigured) throw new Error("Supabase 未設定");
  const { data, error } = await withLoading(
    `pla:severity:${windowDays}`,
    "共機嚴重度",
    supabase.rpc("get_pla_severity_daily", { p_window: windowDays }),
  );
  if (error) {
    console.warn("[Intel] get_pla_severity_daily failed:", error.message);
    throw error;
  }
  return asArray<Record<string, unknown>>(data).map((r) => ({
    reportDate: String(r.report_date),
    periodEnd: (r.period_end as string | null) ?? null,
    sorties: num(r.sorties),
    crossedMedian: num(r.crossed_median),
    planVessels: num(r.plan_vessels),
    officialShips: num(r.official_ships),
    adiz: {
      north: Boolean(r.adiz_north), central: Boolean(r.adiz_central),
      southwest: Boolean(r.adiz_southwest), east: Boolean(r.adiz_east),
    },
    pctSorties: num(r.pct_sorties),
    pctCrossed: num(r.pct_crossed),
    resonance: Boolean(r.resonance),
    level: (num(r.level) as PlaLevel | null) ?? null,
    chartUrl: (r.chart_url as string | null) ?? null,
  }));
}

const severityCache = cachedByKey(
  (k: string) => _fetchPlaSeverityDaily(Number(k)),
  TTL_DAILY,
);
export function fetchPlaSeverityDaily(windowDays = 120): Promise<PlaSeverityDay[]> {
  return severityCache(String(windowDays));
}

async function _fetchPlaSituationSummary(windowDays: number): Promise<PlaSituationSummary | null> {
  if (!supabaseConfigured) throw new Error("Supabase 未設定");
  const { data, error } = await withLoading(
    `pla:summary:${windowDays}`,
    "共機視窗統計",
    supabase.rpc("get_pla_situation_summary", { p_window: windowDays }),
  );
  if (error) {
    console.warn("[Intel] get_pla_situation_summary failed:", error.message);
    throw error;
  }
  const r = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | undefined;
  if (!r) return null;
  const n = (k: string) => num(r[k]);
  return {
    windowDays: n("window_days") ?? windowDays, // 缺值用呼叫時的視窗參數（不是補 0）
    dateFrom: String(r.date_from), dateTo: String(r.date_to),
    daysTotal: n("days_total"), daysZero: n("days_zero"),
    daysUnknown: n("days_unknown"), daysCrossed: n("days_crossed"),
    sorties: { p50: n("sorties_p50"), p75: n("sorties_p75"), p90: n("sorties_p90"), p97: n("sorties_p97"), max: n("sorties_max") },
    crossed: { p50: n("crossed_p50"), p75: n("crossed_p75"), p90: n("crossed_p90"), p97: n("crossed_p97"), max: n("crossed_max") },
    zones: { north: n("zone_north"), central: n("zone_central"), southwest: n("zone_southwest"), east: n("zone_east") },
  };
}

const summaryCache = cachedByKey(
  (k: string) => _fetchPlaSituationSummary(Number(k)),
  TTL_DAILY,
);
export function fetchPlaSituationSummary(windowDays = 120): Promise<PlaSituationSummary | null> {
  return summaryCache(String(windowDays));
}

async function _fetchPlaKindSummary(windowDays: number): Promise<PlaKindStat[]> {
  if (!supabaseConfigured) throw new Error("Supabase 未設定");
  const { data, error } = await withLoading(
    `pla:kinds:${windowDays}`,
    "共機機型",
    supabase.rpc("get_pla_kind_summary", { p_window: windowDays }),
  );
  if (error) {
    console.warn("[Intel] get_pla_kind_summary failed:", error.message);
    throw error;
  }
  return asArray<Record<string, unknown>>(data).map((r) => ({
    kind: String(r.kind),
    days: num(r.days),
    sortiesExact: num(r.sorties_exact),
    sortiesShared: num(r.sorties_shared),
    itemsTotal: num(r.items_total),
    itemsSingle: num(r.items_single),
  }));
}

const kindCache = cachedByKey((k: string) => _fetchPlaKindSummary(Number(k)), TTL_DAILY);
export function fetchPlaKindSummary(windowDays = 120): Promise<PlaKindStat[]> {
  return kindCache(String(windowDays));
}

/* ──────────────────────────────────────────────────────────
 * 食品價格監測（migration 334/336）
 *
 * 四個指數：VPI 菜 / FPI 魚 / MPI 豬雞肉（⚠️ 不含牛，台灣無牛肉交易行情）/ EPI 蛋
 *
 * ⚠️ 兩件呼叫端必須知道的事：
 *  1. **異常有方向性**：light='red' 且 dev>0 是價格異常偏高（民生壓力），
 *     dev<0 是異常偏低（供給過剩／產地崩盤）。兩者都是紅燈但意義相反，不可混用同一顏色。
 *  2. `low_coverage` 是「當日資料未齊」不是低點 —— 畫圖要跳過，不可當 0 或當正常值。
 * ────────────────────────────────────────────────────────── */

export type FoodIndicator = "VPI" | "FPI" | "MPI" | "EPI";
export type FoodLight = "green" | "amber" | "red" | "low_coverage";

export interface FoodPriceDay {
  tradeDate: string;
  indicator: FoodIndicator;
  /** null＝該日缺值（不補 0） */
  indexVal: number | null;
  indexSa: number | null;
  z: number | null;
  devPct: number | null;
  light: FoodLight;
}

export interface FoodPriceSummary {
  indicator: FoodIndicator;
  latestDate: string;
  latestVal: number | null;
  latestLight: FoodLight;
  latestDev: number | null;
  latestZ: number | null;
  yoyPct: number | null;
  minVal: number | null;
  maxVal: number | null;
  highAlertDays: number | null;
  lowAlertDays: number | null;
  warnDays: number | null;
  spanFrom: string;
  spanTo: string;
  nDays: number | null;
}

export const FOOD_LABELS: Record<FoodIndicator, string> = {
  VPI: "菜價", FPI: "魚價", MPI: "豬雞肉價", EPI: "蛋價",
};

/** 各指數主色 —— 取自品類本身（葉綠／冰藍／肉褐／蛋黃），非隨機配色 */
export const FOOD_COLORS: Record<FoodIndicator, string> = {
  VPI: "#5fbf6d", FPI: "#4aa3c7", MPI: "#cc7a6d", EPI: "#d9a845",
};

/** 涵蓋範圍註腳（避免畫面上只有代碼、看不出來源是什麼） */
export const FOOD_SCOPE: Record<FoodIndicator, string> = {
  VPI: "19 市場 · 307 品項",
  FPI: "22 魚市場 · 507 魚種",
  MPI: "毛豬拍賣 + 白肉雞",
  EPI: "雞蛋 + 鴨蛋產地價",
};

/** 異常方向色 —— 偏高＝民生壓力，偏低＝供給過剩，兩者必須可區分 */
export const FOOD_ALERT_HIGH = "#ef4444";
export const FOOD_ALERT_LOW = "#38bdf8";

const FOOD_ORDER: FoodIndicator[] = ["VPI", "FPI", "MPI", "EPI"];
const isFoodIndicator = (v: unknown): v is FoodIndicator =>
  typeof v === "string" && (FOOD_ORDER as string[]).includes(v);

async function _fetchFoodPriceDaily(days: number): Promise<FoodPriceDay[]> {
  if (!supabaseConfigured) throw new Error("Supabase 未設定");
  const { data, error } = await withLoading(
    `food:daily:${days}`,
    "食品價格指數",
    supabase.rpc("get_food_price_daily", { p_days: days }),
  );
  if (error) {
    console.warn("[Intel] get_food_price_daily failed:", error.message);
    throw error;
  }
  return asArray<Record<string, unknown>>(data)
    .filter((r) => isFoodIndicator(r.indicator))
    .map((r) => ({
      tradeDate: String(r.trade_date),
      indicator: r.indicator as FoodIndicator,
      indexVal: num(r.index_val),
      indexSa: num(r.index_sa),
      z: num(r.z_score),
      devPct: num(r.dev_pct),
      light: (String(r.light ?? "green") as FoodLight),
    }));
}

async function _fetchFoodPriceSummary(days: number): Promise<FoodPriceSummary[]> {
  if (!supabaseConfigured) throw new Error("Supabase 未設定");
  const { data, error } = await withLoading(
    `food:summary:${days}`,
    "食品價格摘要",
    supabase.rpc("get_food_price_summary", { p_days: days }),
  );
  if (error) {
    console.warn("[Intel] get_food_price_summary failed:", error.message);
    throw error;
  }
  return asArray<Record<string, unknown>>(data)
    .filter((r) => isFoodIndicator(r.indicator))
    .map((r) => ({
      indicator: r.indicator as FoodIndicator,
      latestDate: String(r.latest_date),
      latestVal: num(r.latest_val),
      latestLight: String(r.latest_light ?? "green") as FoodLight,
      latestDev: num(r.latest_dev),
      latestZ: num(r.latest_z),
      yoyPct: num(r.yoy_pct),
      minVal: num(r.min_val),
      maxVal: num(r.max_val),
      highAlertDays: num(r.high_alert_days),
      lowAlertDays: num(r.low_alert_days),
      warnDays: num(r.warn_days),
      spanFrom: String(r.span_from),
      spanTo: String(r.span_to),
      nDays: num(r.n_days),
    }))
    .sort((a, b) => FOOD_ORDER.indexOf(a.indicator) - FOOD_ORDER.indexOf(b.indicator));
}

const foodDailyCache = cachedByKey((k: string) => _fetchFoodPriceDaily(Number(k)), TTL_DAILY);
export function fetchFoodPriceDaily(days = 180): Promise<FoodPriceDay[]> {
  return foodDailyCache(String(days));
}

const foodSummaryCache = cachedByKey((k: string) => _fetchFoodPriceSummary(Number(k)), TTL_DAILY);
export function fetchFoodPriceSummary(days = 180): Promise<FoodPriceSummary[]> {
  return foodSummaryCache(String(days));
}

// ── Vessel Zone Watch（特殊船舶接近領海／鄰接區）─────────────────

/**
 * 中國公務船距 24 浬鄰接區外界線的每日分帶統計。
 *
 * 對應 gis-platform migration 366（`live.vessel_zone_daily` 預聚合表 + 薄 RPC）。
 * 設計 SSOT：`docs/features/vessel-watch/zone-watch-design.md`
 *
 * ⚠️ **`ships` 是「每日」distinct 艘數，絕對不可跨日 SUM** ——
 * 同一艘船跨多日會被重複計數。實證（臺灣本島・中國海警・approach_6）：
 * 逐日加總 45 艘，實際不重複只有 13 艘，虛胖 3.5 倍。
 * 只能逐日使用或取 MAX；要全期不重複艘數必須另查 `live.vessel_watch_positions`，
 * 日聚合表結構上回推不出來。
 *
 * ⚠️ RPC 的 `p_regions` 預設**只有臺灣本島**。釣魚台貢獻約當本島四成
 * （中國海警常態巡航 778 筆／17 艘、科研船單艘駐留 848 筆），
 * 混進主標題會把「逼近台灣」的訊號淹掉 —— 要看那邊得由呼叫端明確指定。
 */
export type VesselZoneName = "territorial" | "contiguous" | "approach_6" | "approach_12";

export interface VesselZoneDay {
  /** YYYY-MM-DD（Asia/Taipei 日界） */
  day: string;
  vesselClass: string;
  zone: VesselZoneName;
  zoneRegion: string;
  /** 該日該組合的不重複艘數。⚠️ 不可跨日加總，見上方說明 */
  ships: number | null;
  positions: number | null;
  /** 帶符號：負 = 已在 24 浬線內。取當日該組合最小值（最深／最近） */
  minDistNm: number | null;
}

async function _fetchVesselZoneDaily(windowDays: number): Promise<VesselZoneDay[]> {
  if (!supabaseConfigured) throw new Error("Supabase 未設定");
  const { data, error } = await withLoading(
    `vesselZone:daily:${windowDays}`,
    "特殊船舶接近帶",
    supabase.rpc("get_vessel_zone_daily", { p_days: windowDays }),
  );
  if (error) {
    console.warn("[Intel] get_vessel_zone_daily failed:", error.message);
    throw error;
  }
  return asArray<Record<string, unknown>>(data).map((r) => ({
    day: String(r.day),
    vesselClass: String(r.vessel_class),
    zone: String(r.zone) as VesselZoneName,
    zoneRegion: String(r.zone_region),
    ships: num(r.ships),
    positions: num(r.positions),
    minDistNm: num(r.min_dist_nm),
  }));
}

const vesselZoneCache = cachedByKey(
  (k: string) => _fetchVesselZoneDaily(Number(k)),
  TTL_DAILY,
);

export function fetchVesselZoneDaily(windowDays = 120): Promise<VesselZoneDay[]> {
  return vesselZoneCache(String(windowDays));
}

// ── 台鐵誤點（migration 369）────────────────────────────────────

/**
 * 台鐵每日誤點彙總。
 *
 * 對應 gis-platform migration 369（`analytics.tra_delay_summary_daily` 預聚合表 + 薄 RPC）。
 * 來源是 TDX TrainLiveBoard 每 2 分鐘快照 × 每日全量班表。
 *
 * ⚠️ 兩個必須誠實呈現的口徑問題：
 *  1. **分母有兩個**：班表班次（scheduledTrains）與實際被觀測到的班次（observedTrains），
 *     覆蓋率約 85%（live board 不是每班都回報）。用不同分母算準點率可差到 15pp，
 *     所以畫面要標覆蓋率，不能只給一個「準點率」數字。
 *  2. **誤點有兩種口徑**：delayedOver5 是「今天曾經誤點 5 分以上」、
 *     delayedP90Over5 是「今天多數時間誤點 5 分以上」。前者對上游尖刺敏感
 *     （實測 TDX 偶有 6→95→7 分的假尖峰），後者穩健但低估短時間誤點。
 */
export interface TraDelayDay {
  serviceDate: string;
  scheduledTrains: number | null;
  /** 計數欄位 null＝缺值（不補 0）；舊版畫面用 `toStrictTraDay` 還原成補 0 */
  observedTrains: number | null;
  coveragePct: number | null;
  delayedOver0: number | null;
  delayedOver5: number | null;
  delayedOver10: number | null;
  delayedOver15: number | null;
  delayedOver30: number | null;
  delayedP90Over5: number | null;
  /**
   * 口徑 C（到站誤點近似）—— 分母是 nearDestTrains，不是 observedTrains。
   * 只計「最後觀測落在終點前 3 站內」的班次，最接近一般人講的「這班車誤點了」。
   * nearDestTrains = 0 代表當天沒有班表可對照（班表缺漏 6 天 + 班表開始前 3 天），
   * 此組指標無意義，畫圖必須斷開不可補值連過去。
   */
  nearDestTrains: number | null;
  nearDestOver0: number | null;
  nearDestOver5: number | null;
  nearDestOver15: number | null;
  nearDestAvgDelay: number | null;
  /** 準點率 %：分母為 observedTrains、閾值 5 分（口徑 A：途中曾誤點） */
  ontimeRatePct: number | null;
  avgDelayMin: number | null;
  p90DelayMin: number | null;
  maxDelayMin: number | null;
  byTrainType: Record<string, TraDelayTypeStat> | null;
}

const TRA_COUNT_KEYS = [
  "observedTrains", "delayedOver0", "delayedOver5", "delayedOver10", "delayedOver15", "delayedOver30",
  "delayedP90Over5", "nearDestTrains", "nearDestOver0", "nearDestOver5", "nearDestOver15",
] as const;
type TraCountKey = (typeof TRA_COUNT_KEYS)[number];
/** 計數欄位已補 0 的版本（只給舊版畫面沿用原本輸出；v2 請用 TraDelayDay 的 null） */
export type TraDelayDayStrict = Omit<TraDelayDay, TraCountKey> & Record<TraCountKey, number>;
export function toStrictTraDay(d: TraDelayDay): TraDelayDayStrict {
  const out = { ...d } as Record<string, unknown>;
  for (const k of TRA_COUNT_KEYS) out[k] = d[k] ?? 0;
  return out as unknown as TraDelayDayStrict;
}

export interface TraDelayTypeStat {
  trains: number;
  delayed_5: number;
  avg_delay: number;
  max_delay: number;
}

export interface TraDelayTrain {
  serviceDate: string;
  trainNo: string;
  trainType: string;
  originStation: string | null;
  destinationStation: string | null;
  scheduledDeparture: string | null;
  maxDelayMin: number | null;
  p90DelayMin: number | null;
  lastDelayMin: number | null;
  /** 最後觀測是否落在終點前 3 站內；null = 落在通過站無法判斷 */
  nearDestination: boolean | null;
  obsCount: number;
}

async function _fetchTraDelaySummary(days: number): Promise<TraDelayDay[]> {
  if (!supabaseConfigured) throw new Error("Supabase 未設定");
  const { data, error } = await withLoading(
    `tra-delay:summary:${days}`,
    "台鐵誤點彙總",
    supabase.rpc("get_tra_delay_summary", { p_days: days }),
  );
  if (error) {
    console.warn("[Intel] get_tra_delay_summary failed:", error.message);
    throw error;
  }
  return asArray<Record<string, unknown>>(data).map((r) => ({
    serviceDate: String(r.service_date),
    scheduledTrains: num(r.scheduled_trains),
    observedTrains: num(r.observed_trains),
    coveragePct: num(r.coverage_pct),
    delayedOver0: num(r.delayed_over_0),
    delayedOver5: num(r.delayed_over_5),
    delayedOver10: num(r.delayed_over_10),
    delayedOver15: num(r.delayed_over_15),
    delayedOver30: num(r.delayed_over_30),
    nearDestTrains: num(r.near_dest_trains),
    nearDestOver0: num(r.near_dest_over_0),
    nearDestOver5: num(r.near_dest_over_5),
    nearDestOver15: num(r.near_dest_over_15),
    nearDestAvgDelay: num(r.near_dest_avg_delay),
    delayedP90Over5: num(r.delayed_p90_over_5),
    ontimeRatePct: num(r.ontime_rate_pct),
    avgDelayMin: num(r.avg_delay_min),
    p90DelayMin: num(r.p90_delay_min),
    maxDelayMin: num(r.max_delay_min),
    byTrainType: (r.by_train_type as Record<string, TraDelayTypeStat> | null) ?? null,
  }));
}

const traDelaySummaryCache = cachedByKey((k: string) => _fetchTraDelaySummary(Number(k)), TTL_DAILY);
export function fetchTraDelaySummary(days = 60): Promise<TraDelayDay[]> {
  return traDelaySummaryCache(String(days));
}

async function _fetchTraDelayTrains(key: string): Promise<TraDelayTrain[]> {
  if (!supabaseConfigured) throw new Error("Supabase 未設定");
  const [day, minDelay, limit] = key.split("|");
  const { data, error } = await withLoading(
    `tra-delay:trains:${key}`,
    "台鐵誤點車次",
    supabase.rpc("get_tra_delay_trains", {
      p_day: day || null,
      p_min_delay: Number(minDelay),
      p_limit: Number(limit),
    }),
  );
  if (error) {
    console.warn("[Intel] get_tra_delay_trains failed:", error.message);
    throw error;
  }
  return asArray<Record<string, unknown>>(data).map((r) => ({
    serviceDate: String(r.service_date),
    trainNo: String(r.train_no),
    trainType: String(r.train_type ?? ""),
    originStation: r.origin_station ? String(r.origin_station) : null,
    destinationStation: r.destination_station ? String(r.destination_station) : null,
    scheduledDeparture: r.scheduled_departure ? String(r.scheduled_departure) : null,
    maxDelayMin: num(r.max_delay_min),
    p90DelayMin: num(r.p90_delay_min),
    lastDelayMin: num(r.last_delay_min),
    nearDestination: r.near_destination === null || r.near_destination === undefined
      ? null
      : Boolean(r.near_destination),
    obsCount: Number(r.obs_count ?? 0),
  }));
}

const traDelayTrainsCache = cachedByKey(_fetchTraDelayTrains, TTL_DAILY);
/** @param day YYYY-MM-DD；空字串 = 昨日（RPC 預設） */
export function fetchTraDelayTrains(day = "", minDelay = 5, limit = 20): Promise<TraDelayTrain[]> {
  return traDelayTrainsCache(`${day}|${minDelay}|${limit}`);
}
