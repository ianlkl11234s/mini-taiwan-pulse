import { categoricalColor, categoricalNeutral } from "../map/mapStyleScale";
import { zonedDateKey } from "../lib/zonedTime";

/**
 * 道路挖掘施工（roadExcavation）共用型別、色票、時間過濾與篩選語意（loader／hook／圖例／popup／spec 單一出處）。
 *
 * 資料契約：gis-platform RPC `get_road_excavation_day(p_date, p_bbox)`，回傳 jsonb FeatureCollection（見 roadExcavationLoader）。
 * 時間語意：RPC 以「日」回傳與該日有重疊的所有期間版本；前端用 t0／t1（毫秒）過濾時間點。
 */

// ── 管線類別（pipe_group）──────────────────────────────────────────

export const PIPE_GROUP_IDS = ["power", "water", "telecom", "gas_oil", "sewer_drain", "road", "other", "unknown"] as const;
export type PipeGroupId = (typeof PIPE_GROUP_IDS)[number];

/** 規格檔（中文原文＝控件 label，英日文走 params.json）與 Agent 讀的是這張表 */
export const PIPE_GROUP_LABEL: Record<PipeGroupId, string> = {
  power: "電力",
  water: "自來水",
  telecom: "電信",
  gas_oil: "瓦斯與油管",
  sewer_drain: "污水與排水",
  road: "道路與附屬設施",
  other: "其他工程",
  unknown: "未提供",
};

/** 圖例／popup 的 i18n key（字面值，localeParity 靠字面值判斷 key 有人用） */
export const PIPE_GROUP_KEY = {
  power: "legend.roadExcavation.pipe.power",
  water: "legend.roadExcavation.pipe.water",
  telecom: "legend.roadExcavation.pipe.telecom",
  gas_oil: "legend.roadExcavation.pipe.gasOil",
  sewer_drain: "legend.roadExcavation.pipe.sewerDrain",
  road: "legend.roadExcavation.pipe.road",
  other: "legend.roadExcavation.pipe.other",
  unknown: "legend.roadExcavation.pipe.unknown",
} as const;

/**
 * 類別色取自 C-5 共用類別色盤 MAP_CATEGORICAL（不另挑色）。索引＝色盤順序（前面的色彼此最遠）；
 * 「其他工程」用第 7 色（索引 7），「未提供」用中性灰，兩者不共用。
 */
export const PIPE_GROUP_PALETTE_INDEX: Record<Exclude<PipeGroupId, "unknown">, number> = {
  water: 0,
  gas_oil: 1,
  power: 3,
  telecom: 4,
  sewer_drain: 5,
  road: 6,
  other: 7,
};

export function isPipeGroupId(v: unknown): v is PipeGroupId {
  return typeof v === "string" && (PIPE_GROUP_IDS as readonly string[]).includes(v);
}

export function pipeGroupColor(group: string, isDark: boolean): string {
  const idx = (PIPE_GROUP_PALETTE_INDEX as Record<string, number | undefined>)[group];
  return idx === undefined ? categoricalNeutral(isDark) : categoricalColor(idx, isDark);
}

/** Mapbox `match` 表達式：pipe_group → 色（缺值／未知值 → 中性灰） */
export function pipeGroupColorExpr(isDark: boolean): unknown[] {
  const expr: unknown[] = ["match", ["get", "pipe_group"]];
  for (const g of PIPE_GROUP_IDS) {
    if (g === "unknown") continue;
    expr.push(g, pipeGroupColor(g, isDark));
  }
  expr.push(categoricalNeutral(isDark));
  return expr;
}

// ── 施工狀態（status）──────────────────────────────────────────────

export const STATUS_IDS = ["working", "permitted", "upcoming"] as const;
export type ExcavationStatus = (typeof STATUS_IDS)[number];
export const STATUS_LABEL: Record<ExcavationStatus, string> = {
  working: "今日施工中",
  permitted: "核准期間內",
  upcoming: "尚未開工",
};
export const STATUS_KEY = {
  working: "legend.roadExcavation.status.working",
  permitted: "legend.roadExcavation.status.permitted",
  upcoming: "legend.roadExcavation.status.upcoming",
} as const;
/** 預設只顯示今日施工中＋核准期間內（尚未開工預設不顯示） */
export const STATUS_DEFAULT_IDS: readonly ExcavationStatus[] = ["working", "permitted"];

export function isExcavationStatus(v: unknown): v is ExcavationStatus {
  return typeof v === "string" && (STATUS_IDS as readonly string[]).includes(v);
}

// ── 縣市（county）─────────────────────────────────────────────────

/**
 * 縣市篩選選項。規格檔的 multiSelect 選項是靜態資料，沒有「只列目前資料有的縣市」的機制，
 * 所以列出全部 22 縣市（來源涵蓋市區道路 5 市與全縣市省道）；全選時不加篩選，來源出現清單外的縣市名也不會被濾掉。
 * 使用「臺」字寫法，與來源 county 欄一致。
 */
export const COUNTY_IDS = [
  "臺北市", "新北市", "桃園市", "臺中市", "臺南市", "高雄市",
  "基隆市", "新竹市", "嘉義市",
  "新竹縣", "苗栗縣", "彰化縣", "南投縣", "雲林縣", "嘉義縣", "屏東縣",
  "宜蘭縣", "花蓮縣", "臺東縣", "澎湖縣", "金門縣", "連江縣",
] as const;

// ── 來源機關（src）────────────────────────────────────────────────

export const SRC_IDS = ["thb", "tpe", "ntpc", "txg", "pthg", "khh"] as const;
export type ExcavationSrc = (typeof SRC_IDS)[number];
export const SRC_ORG_ZH: Record<ExcavationSrc, string> = {
  thb: "交通部公路局",
  tpe: "臺北市政府工務局",
  ntpc: "新北市政府工務局",
  txg: "臺中市政府建設局",
  pthg: "屏東縣政府工務處",
  khh: "高雄市政府工務局",
};
export const SRC_ORG_KEY = {
  thb: "popup.roadExcavation.src.thb",
  tpe: "popup.roadExcavation.src.tpe",
  ntpc: "popup.roadExcavation.src.ntpc",
  txg: "popup.roadExcavation.src.txg",
  pthg: "popup.roadExcavation.src.pthg",
  khh: "popup.roadExcavation.src.khh",
} as const;
export function isExcavationSrc(v: unknown): v is ExcavationSrc {
  return typeof v === "string" && (SRC_IDS as readonly string[]).includes(v);
}

// ── 回看範圍（今天往前 6 天，共 7 天）────────────────────────────

export const ROAD_EXCAVATION_LOOKBACK_DAYS = 7;

/** 可回看的最早日期（含）；dateKey 與 `now` 都是台北日曆日 */
export function roadExcavationEarliestDate(nowMs: number): string {
  return zonedDateKey(nowMs - (ROAD_EXCAVATION_LOOKBACK_DAYS - 1) * 86_400_000);
}

/** dateKey（YYYY-MM-DD，台北）是否超出可回看範圍；未來日期不算超範圍（來源不會有資料，但不是回看限制） */
export function isRoadExcavationOutOfRange(dateKey: string, nowMs: number): boolean {
  return dateKey < roadExcavationEarliestDate(nowMs);
}

// ── 時間過濾（t0／t1 是毫秒；timeStore 是 unix 秒）────────────────

/** timeStore 的 unix 秒 → 毫秒（四捨五入到整數毫秒，避免浮點誤差讓 t0／t1 邊界差 1 筆） */
const toMs = (nowSec: number): number => Math.round(nowSec * 1000);

export interface ExcavationTimes {
  t0: number;
  /** null＝到現在仍在 */
  t1: number | null;
}

/** 顯示條件：t0 <= now 且（t1 為 null 或 now <= t1）。`nowSec` 是 timeStore 的 unix 秒 */
export function isActiveAt(times: ExcavationTimes, nowSec: number): boolean {
  if (!Number.isFinite(nowSec) || !Number.isFinite(times.t0)) return false;
  const nowMs = toMs(nowSec);
  if (times.t0 > nowMs) return false;
  return times.t1 == null || nowMs <= times.t1;
}

/**
 * 可見集合只在「某個 t0 被越過」或「某個 t1 被越過」時改變。
 * 預先排序一次，tick 只算兩個二分搜尋索引（不掃全部 feature、不重建 source）。
 */
export interface TimeBreakpoints {
  /** 升冪 t0（毫秒） */
  starts: number[];
  /** 升冪、非 null 的 t1（毫秒） */
  ends: number[];
}

export function buildTimeBreakpoints(rows: readonly ExcavationTimes[]): TimeBreakpoints {
  const starts: number[] = [];
  const ends: number[] = [];
  for (const r of rows) {
    if (Number.isFinite(r.t0)) starts.push(r.t0);
    if (r.t1 != null && Number.isFinite(r.t1)) ends.push(r.t1);
  }
  starts.sort((a, b) => a - b);
  ends.sort((a, b) => a - b);
  return { starts, ends };
}

/** 升冪陣列裡「<= x」的個數 */
function countLE(sorted: readonly number[], x: number): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (sorted[mid]! <= x) lo = mid + 1; else hi = mid;
  }
  return lo;
}

/**
 * 時間點的可見集合簽章。簽章不變＝可見集合不變，不必重設 filter。
 * 起點：t0 <= now 的個數；終點：t1 < now 的個數（t1 含邊界，now == t1 仍可見）。
 */
export function activeSetKey(bp: TimeBreakpoints, nowSec: number): string {
  if (!Number.isFinite(nowSec)) return "invalid";
  const nowMs = toMs(nowSec);
  const started = countLE(bp.starts, nowMs);
  // t1 含邊界：now == t1 仍可見，所以只算 t1 < now（整數毫秒 → <= now - 1）
  const ended = countLE(bp.ends, nowMs - 1);
  return `${started}:${ended}`;
}

/** 時間點 Mapbox filter：t0 <= now 且（沒有 t1 或 now <= t1）。t1 為 null 的 feature 不帶 t1 屬性 */
export function timeFilterExpr(nowSec: number): unknown[] {
  const nowMs = toMs(nowSec);
  return [
    "all",
    ["<=", ["get", "t0"], nowMs],
    ["any", ["!", ["has", "t1"]], [">=", ["get", "t1"], nowMs]],
  ];
}

// ── 篩選（狀態／管線／縣市）──────────────────────────────────────

/** null＝不篩（全選）；[]＝全關（什麼都不畫） */
export interface ExcavationFilterState {
  statuses: readonly string[] | null;
  pipes: readonly string[] | null;
  counties: readonly string[] | null;
}

export const NO_FILTER: ExcavationFilterState = { statuses: null, pipes: null, counties: null };

/** 由 multiSelect 勾選結果組 filter state：全選＝null（不加條件，來源出現清單外的值也不會被濾掉） */
export function selectionOrNull(selected: readonly string[], all: readonly string[]): readonly string[] | null {
  return selected.length >= all.length ? null : selected;
}

function inClause(property: string, values: readonly string[]): unknown[] {
  if (values.length === 0) return ["==", ["get", property], "__none__"];
  return ["in", ["get", property], ["literal", [...values]]];
}

/** 篩選條件（不含時間）；回傳 null＝沒有任何條件 */
export function attributeFilterExpr(state: ExcavationFilterState): unknown[] | null {
  const clauses: unknown[] = [];
  if (state.statuses) clauses.push(inClause("status", state.statuses));
  if (state.pipes) clauses.push(inClause("pipe_group", state.pipes));
  if (state.counties) clauses.push(inClause("county", state.counties));
  return clauses.length === 0 ? null : ["all", ...clauses];
}

/** 同一套語意的純函式版（測試與圖例計數用；與 Mapbox 表達式規則一致） */
export function matchesFilters(props: { status?: unknown; pipe_group?: unknown; county?: unknown }, state: ExcavationFilterState): boolean {
  const pass = (v: unknown, sel: readonly string[] | null) => sel == null || (typeof v === "string" && sel.includes(v));
  return pass(props.status, state.statuses) && pass(props.pipe_group, state.pipes) && pass(props.county, state.counties);
}

// ── popup／圖例用的小函式（純函式，好測）──────────────────────────

function nonEmpty(v: unknown): string {
  if (v == null) return "";
  const s = String(v).trim();
  return s;
}

/** 標題：地點（location），沒有就用路線＋樁號（road＋mileage）；都沒有回空字串（由呼叫端放「道路挖掘施工」） */
export function excavationTitle(props: Record<string, unknown>): string {
  const location = nonEmpty(props.location);
  if (location) return location;
  return [nonEmpty(props.road), nonEmpty(props.mileage)].filter(Boolean).join(" ");
}

/** 核准期間：起訖都缺不顯示（回 null）；缺一邊用「—」，不補 0 */
export function approvedRange(props: Record<string, unknown>): string | null {
  const a = nonEmpty(props.approved_start);
  const b = nonEmpty(props.approved_end);
  if (!a && !b) return null;
  return `${a || "—"} ～ ${b || "—"}`;
}

/** 長寬／面積：只組有值的欄位，單位 m／m²；全缺回 null。area_text（來源原文）有值時優先當面積 */
export function sizeParts(props: Record<string, unknown>): { length?: number; width?: number; area?: number; areaText?: string } | null {
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : undefined);
  const out: { length?: number; width?: number; area?: number; areaText?: string } = {};
  const l = num(props.length_m);
  const w = num(props.width_m);
  const a = num(props.area_m2);
  const t = nonEmpty(props.area_text);
  if (l !== undefined) out.length = l;
  if (w !== undefined) out.width = w;
  if (a !== undefined) out.area = a;
  if (t) out.areaText = t;
  return Object.keys(out).length === 0 ? null : out;
}

/** 資料時間（t0 毫秒）→ 台北時間 YYYY-MM-DD HH:mm；非有限數回 null */
export function formatTaipeiMinute(ms: unknown): string | null {
  const n = typeof ms === "number" ? ms : Number(ms);
  if (!Number.isFinite(n)) return null;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(n));
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${g("year")}-${g("month")}-${g("day")} ${g("hour")}:${g("minute")}`;
}
