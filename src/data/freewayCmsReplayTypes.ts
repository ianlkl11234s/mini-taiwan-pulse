/**
 * 國道看板文字回放（FWY-5）：型別、常數、配色、純函式的單一出處（地圖 paint、圖例、popup、沿線走廊共用）。
 *
 * 資料契約正本：主 agent 定稿 v1（2026-12-03），schema `pulse-freeway-cms-index-v1`／`pulse-freeway-cms-day-v1`；
 * 來源：交通部高速公路局「交通資料庫」motc20 CMS（每 10 分鐘抽一個快照，144 格）。
 * 站主 2026-12-03 決定：看板點依「當下顯示的訊息類別」上色（甲）、點了才看文字（擬真 LED＋前後一小時換過的文字）、
 * 試做沿線看板走廊（丙）；先不進分析倉庫（DISPLAY_ONLY）。
 */

export const FREEWAY_CMS_REPLAY_KEY = "freewayCmsReplay" as const;

/** R2 公開網址（index.json＋不可變日檔）。開發時 `VITE_FREEWAY_CMS_BASE` 覆寫（只在 DEV 生效）。 */
export const DEFAULT_FREEWAY_CMS_ROOT = "https://data.itsmigu.com/freeway-cms/v1/";

export const FREEWAY_CMS_INDEX_SCHEMA = "pulse-freeway-cms-index-v1";
export const FREEWAY_CMS_DAY_SCHEMA = "pulse-freeway-cms-day-v1";
export const FREEWAY_CMS_SLOT_MINUTES = 10;
export const FREEWAY_CMS_SLOTS_PER_DAY = 144;

// ── 類別與配色（資料語意色，design-system §3.16）────────────────────────

/**
 * 一格的狀態。數字是寫進 feature-state `k` 的代碼：
 * 7／1／6＝高公局原始 Message/Type；0＝其他類別碼（含 Type 缺）；負數對應日檔 grid 的四種缺值，分開畫、不合併、不當成某一類。
 */
export const CMS_KIND = {
  event: 7,
  travelTime: 1,
  notice: 6,
  other: 0,
  /** grid -4：Status=0 但沒有訊息或文字全空白 */
  blank: -4,
  /** grid -3：看板 Status≠0（故障／通訊異常） */
  abnormal: -3,
  /** grid -2：有快照，但檔內沒有這塊看板 */
  absent: -2,
  /** grid -1：這一格沒有快照 */
  noSnapshot: -1,
} as const;
export type CmsKindName = keyof typeof CMS_KIND;
export type CmsKindCode = (typeof CMS_KIND)[CmsKindName];

/** 圖例與 popup 的順序 */
export const CMS_KIND_ORDER: readonly CmsKindName[] = ["event", "travelTime", "notice", "other", "blank", "abnormal", "absent", "noSnapshot"];

/**
 * 類別色。路況與施工＝警示橘（同 STATUS 警示色系，最醒目）；行車時間＝綠（高公局看板行車時間本身就是綠字）；
 * 宣導與提醒＝淡藍（占六成，點較小、較淡，看得見但不搶）；其他類別碼＝淡紫。
 * 缺值四種：空白＝實心灰；故障＝淺灰空心；快照裡沒有這塊＝深灰空心；沒有快照＝最暗空心。
 */
export const CMS_KIND_COLORS: Record<CmsKindName, string> = {
  event: "#ff9800",
  travelTime: "#22c55e",
  notice: "#93c5fd",
  other: "#c4b5fd",
  blank: "#6b7280",
  abnormal: "#a1a1aa",
  absent: "#52525b",
  noSnapshot: "#3f3f46",
};
/** 空心（只畫外框）的狀態 */
export const CMS_HOLLOW_KINDS: ReadonlySet<CmsKindName> = new Set(["abnormal", "absent", "noSnapshot"]);
/** 地圖點外框（實心點用，深色底圖上分出相鄰的點） */
export const CMS_DOT_STROKE = "#0a0a14";
/** 圖層色（側欄色點、時間條長條） */
export const FREEWAY_CMS_COLOR = CMS_KIND_COLORS.event;

/** 擬真 LED 看板：底、外框與點陣遮罩（看板是實物示意，淡色底圖也維持深色） */
export const CMS_LED = {
  bg: "#06060a",
  frame: "#24262c",
  /** 點陣感：每格一個圓孔，孔外壓暗 */
  dotMask: "radial-gradient(circle, rgba(6,6,10,0) 55%, rgba(6,6,10,0.3) 90%)",
} as const;

export function cmsKindName(code: number): CmsKindName {
  switch (code) {
    case 7: return "event";
    case 1: return "travelTime";
    case 6: return "notice";
    case -4: return "blank";
    case -3: return "abnormal";
    case -2: return "absent";
    case -1: return "noSnapshot";
    default: return "other";
  }
}

// ── 資料檔 schema ─────────────────────────────────────────────

export interface FreewayCmsIndexDay {
  date: string;
  file: string;
  boards: number;
  slots_present: number;
  slots_missing: number;
  /** 當天 Type=7 的「看板×格」數 × 10/60（看板·小時）；時間條長條高度，前端不自己算 */
  event_board_hours?: number | null;
  provisional: boolean;
}

export interface FreewayCmsIndex {
  schema: string;
  generated_at: string;
  slot_minutes: number;
  slots_per_day: number;
  time_zone: string;
  source: string;
  type_codes: Record<string, string>;
  type_codes_note?: string;
  days: FreewayCmsIndexDay[];
}

export interface FreewayCmsBoard {
  id: string;
  lon: number;
  lat: number;
  road: string;
  road_id?: string;
  road_class?: string;
  /** N／S／E／W；"0"＝方向未標 */
  dir: string;
  mile: string;
  mile_km: number | null;
  sec_start?: string;
  sec_end?: string;
  authority?: string;
  link_id?: string;
  location_type?: string;
}

/** [原文（保留原始空白）, Type 原字串或 null, Priority 原字串或 null] */
export type FreewayCmsText = [string, string | null, string | null];

export interface FreewayCmsDayFile {
  schema: string;
  date: string;
  slot_minutes: number;
  slots: number;
  /** 每格實際來源檔 HHMM；null＝該格沒有快照 */
  slot_src: (string | null)[];
  static_update_time?: string;
  boards: FreewayCmsBoard[];
  excluded?: { id: string; reason: string }[];
  texts: FreewayCmsText[];
  /** 與 boards 同序；>=0 texts 索引，負數見 CMS_KIND */
  grid: number[][];
  /** 只列 Status≠"0" 的格：board 索引 → 格 → 原始 Status */
  status: Record<string, Record<string, string>>;
  slot_counts: Record<string, number[]>;
  multi_message_cells?: number;
}

/** 前端解好的一天 */
export interface FreewayCmsDay {
  file: FreewayCmsDayFile;
  date: string;
  slots: number;
  boardIndex: ReadonlyMap<string, number>;
  /** 各格有沒有快照（1＝有） */
  slotHasData: Uint8Array;
  /** 最後一個有快照的格子；全天沒有為 -1 */
  lastSlotWithData: number;
}

/** 純函式：日檔 → 前端一天（測試直接呼叫） */
export function decodeFreewayCmsDay(file: FreewayCmsDayFile): FreewayCmsDay {
  if (file?.schema !== FREEWAY_CMS_DAY_SCHEMA) throw new Error("國道看板日檔格式不符");
  if (!Array.isArray(file.boards) || !Array.isArray(file.grid) || file.grid.length !== file.boards.length) throw new Error("國道看板日檔看板數與格子數不符");
  if (!Array.isArray(file.slot_src) || file.slot_src.length !== file.slots) throw new Error("國道看板日檔時段數不符");
  const slotHasData = new Uint8Array(file.slots);
  let last = -1;
  file.slot_src.forEach((src, i) => { if (src != null) { slotHasData[i] = 1; last = i; } });
  return {
    file, date: file.date, slots: file.slots,
    boardIndex: new Map(file.boards.map((b, i) => [b.id, i] as const)),
    slotHasData, lastSlotWithData: last,
  };
}

/** 一塊看板在某一格的狀態 */
export interface CmsCell {
  kind: CmsKindName;
  code: CmsKindCode;
  /** 有文字時的原文（保留空白） */
  text: string | null;
  /** 原始 Type 字串（有文字時） */
  type: string | null;
  /** 看板故障時的原始 Status */
  status: string | null;
  /** grid 原值（>=0 為 texts 索引） */
  raw: number;
}

export function cmsCell(day: FreewayCmsDay, board: number, slot: number): CmsCell {
  const raw = day.file.grid[board]?.[slot] ?? CMS_KIND.noSnapshot;
  if (raw >= 0) {
    const t = day.file.texts[raw];
    const type = t?.[1] ?? null;
    const kind: CmsKindName = type === "7" ? "event" : type === "1" ? "travelTime" : type === "6" ? "notice" : "other";
    return { kind, code: CMS_KIND[kind], text: t?.[0] ?? null, type, status: null, raw };
  }
  const kind = cmsKindName(raw);
  const status = raw === CMS_KIND.abnormal ? day.file.status[String(board)]?.[String(slot)] ?? null : null;
  return { kind, code: CMS_KIND[kind], text: null, type: null, status, raw };
}

// ── LED 折行 ──────────────────────────────────────────────

/** 每行半形寬度：20 個半形＝10 個中文字（站主 2026-12-03；7 天 97.8 萬格統計，≤2 行占 100%） */
export const CMS_LED_COLUMNS = 20;

/** 全形字（中日韓、全形符號、全形空白）佔 2 個半形寬；半形片假名（U+FF61–FFDC）除外 */
export function cmsCharWidth(ch: string): 1 | 2 {
  const c = ch.codePointAt(0) ?? 0;
  if (c >= 0xff61 && c <= 0xffdc) return 1;
  return c >= 0x1100 ? 2 : 1;
}

/** 不能放在行首：標點與緊接數字後的單位字 */
const NO_LINE_START = new Set(Array.from("，、。！？；：,.;:!?)）」』分時日年月號K"));
/** 不能放在行尾 */
const NO_LINE_END = new Set(Array.from("(（「『"));
/** 在這些標點之後斷行是第二優先 */
const PUNCT_BREAK_AFTER = new Set(Array.from("，、。！？；)）"));
/**
 * 不從中間斷的常用詞：取自 2026-11-26～12-02 七天 10,579 種看板文字，統計舊規則最常從中間斷開的 2～4 字詞後人工篩選。
 * 長詞放前面（同位置先比對長的）。
 */
export const CMS_LED_WORDS = [
  "交流道", "轉接道", "服務區", "休息站", "外路肩", "內路肩", "散落物", "方向燈", "故障車",
  "壅塞", "施工", "封閉", "車道", "駕駛", "出口", "入口", "路肩", "車距", "安全", "注意", "系統",
  "超車", "行駛", "小心", "請勿", "事故", "故障", "改道", "外線", "內線", "中線", "外側", "內側",
  "平面", "高架", "匝道", "減速", "慢行", "變換", "北向", "南向", "東向", "西向",
] as const;
/** 這些字前面是好斷點（下一句的開頭）：請小心、勿超速、至土城、往高科、經台1 */
const GOOD_BREAK_BEFORE = new Set(Array.from("請勿至往經"));
const isSpace = (ch: string) => ch === " " || ch === "\u3000" || ch === "\t";
const isAsciiWord = (ch: string) => { const c = ch.codePointAt(0) ?? 0; return c > 0x20 && c < 0x7f; };

/** 斷點：本行結束在 end、下一行從 next 開始（空白段斷行時中間的空白不印）；cost 0 最長的空白段、0.5 其他空白段、1 標點後、1.5 請／勿／至／往／經之前、2 一般、5 常用詞中間 */
interface CmsBreak { end: number; next: number; cost: number }

function cmsBreaks(chars: string[]): CmsBreak[] {
  const n = chars.length;
  // 括號內（半形或全形、6 字內）不拆，例：(國3)、(台76)
  const inParen = new Array<boolean>(n).fill(false);
  for (let i = 0; i < n; i++) {
    if (chars[i] !== "(" && chars[i] !== "（") continue;
    for (let j = i + 1; j < n && j <= i + 7; j++) {
      if (chars[j] === ")" || chars[j] === "）") { for (let k = i + 1; k <= j; k++) inParen[k] = true; break; }
    }
  }
  // 詞內部的斷點位置（b 落在詞的第 1 個字之後、最後 1 個字之前）
  const inWord = new Array<boolean>(n + 1).fill(false);
  const joined = chars.join("");
  if (joined.length === n) { // 全是 BMP 字元時字串索引＝字元索引
    for (const w of CMS_LED_WORDS) {
      for (let at = joined.indexOf(w); at >= 0; at = joined.indexOf(w, at + 1)) for (let b = at + 1; b < at + w.length; b++) inWord[b] = true;
    }
  }
  const out: CmsBreak[] = [];
  const runs: { end: number; next: number; len: number }[] = [];
  let i = 0;
  while (i < n) {
    if (isSpace(chars[i]!)) {
      let j = i;
      while (j < n && isSpace(chars[j]!)) j++;
      const run = chars.slice(i, j);
      if (i > 0 && j < n && (run.length >= 2 || run.includes("\u3000"))) runs.push({ end: i, next: j, len: run.reduce((a, c) => a + cmsCharWidth(c), 0) });
      i = j;
      continue;
    }
    i++;
  }
  // 有好幾段空白時，最長那段最像刻意分隔
  const longest = Math.max(0, ...runs.map((r) => r.len));
  for (const r of runs) out.push({ end: r.end, next: r.next, cost: r.len === longest ? 0 : 0.5 });
  for (let b = 1; b < n; b++) {
    const prev = chars[b - 1]!, cur = chars[b]!;
    // 空白段的兩側由上面的空白段斷點處理；單一空白只在它後面斷（下一行不以空白開頭）
    if (isSpace(cur)) continue;
    if (isSpace(prev) && runs.some((x) => b >= x.end && b <= x.next)) continue;
    if (inParen[b]) continue;
    if (isAsciiWord(prev) && isAsciiWord(cur)) continue;
    if (NO_LINE_START.has(cur) || NO_LINE_END.has(prev)) continue;
    if (cur === "公" && chars[b + 1] === "里" && /[0-9K]/.test(prev)) continue;
    if (cur === "里" && prev === "公") continue;
    // 標點後 1 ＜ 好的句首字前 1.5 ＜ 一般 2 ＜ 詞中間 5（行數與寬度仍放不下時才用）
    const cost = PUNCT_BREAK_AFTER.has(prev) ? 1 : inWord[b] ? 5 : GOOD_BREAK_BEFORE.has(cur) ? 1.5 : 2;
    out.push({ end: b, next: b, cost });
  }
  return out.sort((a, b) => a.end - b.end || a.cost - b.cost);
}

const widthOf = (chars: string[], from: number, to: number) => {
  let w = 0;
  // 行尾空白不佔寬（看板上看不到）
  let end = to;
  while (end > from && isSpace(chars[end - 1]!)) end--;
  for (let i = from; i < end; i++) w += cmsCharWidth(chars[i]!);
  return w;
};

/** 舊的逐字貪婪切：找不到合法斷點時的退路（例：一整串超過一行的英數） */
function greedyLines(chars: string[], columns: number): string[] {
  const out: string[] = [];
  let cur = "", w = 0;
  for (const ch of chars) {
    const k = cmsCharWidth(ch);
    if (w + k > columns && cur) { out.push(cur); cur = ""; w = 0; }
    cur += ch; w += k;
  }
  if (cur) out.push(cur);
  return out;
}

/**
 * LED 折行（站主 2026-12-03）：總寬 ≤20 半形一行；超過就用最少行數，並讓各行寬度平均。
 * 斷點優先：原文空白段（≥2 半形空白或全形空白，空白不印）→ 標點後 → 一般字間；
 * 英數串＋緊接的單位字、6 字內的括號不拆，行首不放標點或單位字。行內其他空白原樣保留。全空白回 []。
 */
export function cmsLedLines(text: string, columns = CMS_LED_COLUMNS): string[] {
  // 只有空白的行不印（原文常以一長串全形空白開頭來靠右，拆開後那一行只剩空白）
  return layoutLedLines(text, columns).filter((l) => !Array.from(l).every(isSpace));
}

function layoutLedLines(text: string, columns: number): string[] {
  const chars = Array.from(text.replace(/\r?\n/g, " "));
  if (chars.every(isSpace)) return [];
  const n = chars.length;
  const total = widthOf(chars, 0, n);
  if (total <= columns) return [chars.join("").replace(/\s+$/, "")];

  const breaks = cmsBreaks(chars);
  const maxLines = Math.min(6, breaks.length + 1);
  for (let lines = Math.max(2, Math.ceil(total / columns)); lines <= maxLines; lines++) {
    const target = total / lines;
    // dp：從 start 起還要排 left 行的最小成本（先比斷點等級總和，再比與平均寬的差）
    const memo = new Map<string, { cost: number; dev: number; path: CmsBreak[] } | null>();
    const solve = (start: number, left: number): { cost: number; dev: number; path: CmsBreak[] } | null => {
      const key = `${start}|${left}`;
      if (memo.has(key)) return memo.get(key)!;
      let best: { cost: number; dev: number; path: CmsBreak[] } | null = null;
      if (left === 1) {
        const w = widthOf(chars, start, n);
        best = w <= columns ? { cost: 0, dev: (w - target) ** 2, path: [] } : null;
      } else {
        for (const b of breaks) {
          if (b.end <= start) continue;
          const w = widthOf(chars, start, b.end);
          if (w > columns) break;
          const rest = solve(b.next, left - 1);
          if (!rest) continue;
          const cand = { cost: rest.cost + b.cost, dev: rest.dev + (w - target) ** 2, path: [b, ...rest.path] };
          if (!best || cand.cost < best.cost || (cand.cost === best.cost && cand.dev < best.dev)) best = cand;
        }
      }
      memo.set(key, best);
      return best;
    };
    const sol = solve(0, lines);
    if (!sol) continue;
    const out: string[] = [];
    let s0 = 0;
    for (const b of sol.path) { out.push(chars.slice(s0, b.end).join("")); s0 = b.next; }
    out.push(chars.slice(s0).join("").replace(/\s+$/, ""));
    return out;
  }
  return greedyLines(chars, columns);
}

// ── 前後一小時換過的文字 ─────────────────────────────────────

export interface CmsHistoryEntry {
  /** 這段的第一格 */
  slot: number;
  cell: CmsCell;
  /** 是否包含目前這一格 */
  current: boolean;
}

/** 目前格前後 `span` 格（預設 6 格＝各一小時）內，內容換過的時間點；連續相同的格合成一段 */
export function cmsHistory(day: FreewayCmsDay, board: number, slot: number, span = 6): CmsHistoryEntry[] {
  const lo = Math.max(0, slot - span);
  const hi = Math.min(day.slots - 1, slot + span);
  const out: CmsHistoryEntry[] = [];
  let prevRaw: number | null = null;
  for (let s = lo; s <= hi; s++) {
    const cell = cmsCell(day, board, s);
    if (cell.raw !== prevRaw) out.push({ slot: s, cell, current: false });
    prevRaw = cell.raw;
  }
  for (let i = out.length - 1; i >= 0; i--) {
    if (out[i]!.slot <= slot) { out[i]!.current = true; break; }
  }
  return out;
}

// ── 沿線走廊 ──────────────────────────────────────────────

export interface CmsCorridorGroup {
  /** `${road}|${dir}` */
  id: string;
  road: string;
  dir: string;
  /** 依行車順序的看板索引 */
  boards: number[];
  /** 方向是 "0" 等未標：依里程遞增排，介面標「方向未標」 */
  dirUnknown: boolean;
}

export const cmsCorridorId = (road: string, dir: string) => `${road}|${dir}`;

/**
 * 依 road＋dir 分組（「國1高架」與「國道1號」分開，非國道也各自成組）；
 * S／E 里程遞增、N／W 遞減，其他方向遞增並標方向未標。里程缺的排在最後（不當 0）。
 * 組的順序：看板多的在前。
 */
export function cmsCorridorGroups(boards: readonly FreewayCmsBoard[]): CmsCorridorGroup[] {
  const map = new Map<string, CmsCorridorGroup>();
  boards.forEach((b, i) => {
    const id = cmsCorridorId(b.road, b.dir);
    let g = map.get(id);
    if (!g) { g = { id, road: b.road, dir: b.dir, boards: [], dirUnknown: !["N", "S", "E", "W"].includes(b.dir) }; map.set(id, g); }
    g.boards.push(i);
  });
  for (const g of map.values()) {
    const desc = g.dir === "N" || g.dir === "W";
    g.boards.sort((x, y) => {
      const a = boards[x]!.mile_km, b = boards[y]!.mile_km;
      if (a == null || b == null) return a == null ? (b == null ? 0 : 1) : -1;
      return desc ? b - a : a - b;
    });
  }
  return [...map.values()].sort((a, b) => b.boards.length - a.boards.length || a.id.localeCompare(b.id));
}

/**
 * 展開成當天的曲線：每格顯示「路況與施工」的看板數（`slot_counts["7"]`）；沒有快照的格為 NaN（不畫成 0）。
 * 與每日數值同口徑：Σ 格值 × 10/60 ＝ `event_board_hours`。
 */
export function cmsEventSeries(day: FreewayCmsDay): Float64Array {
  const counts = day.file.slot_counts["7"] ?? [];
  const out = new Float64Array(day.slots);
  for (let s = 0; s < day.slots; s++) out[s] = day.slotHasData[s] && typeof counts[s] === "number" ? counts[s]! : NaN;
  return out;
}
