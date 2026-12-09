/**
 * 長期時間條「可展開成當天」的共用資料形狀（STANDARD.md §5）。
 * 各圖層把自己的 index 轉成這個形狀交給時間條；時間條不認得各層的檔案格式。
 */

/** 一天的狀態：`data` 有檔（定稿）、`provisional` 有檔（初步數字）、`missing` 範圍內沒有檔 */
export type IntradayDayState = "data" | "provisional" | "missing";

export interface IntradayDayInfo {
  state: IntradayDayState;
  /** 每日數值（長條高度）；上游沒給＝null，畫斜線，不畫成 0 */
  value: number | null;
  /** 當天缺幾格（> 10% 加淡斜線、> 50% 不畫數值） */
  slotsMissing: number;
}

export interface IntradayDays {
  status: "loading" | "ready" | "error";
  /** 以西元日期比對（不靠陣列位置） */
  byDate: ReadonlyMap<string, IntradayDayInfo>;
  /** 有檔的最新一天；沒選過日期時預設選這天 */
  latestDate: string | null;
  /** index 讀到了，但選定那天的 meta／binary 下載失敗（時間條要顯示重試；status 仍是 ready） */
  dayError?: boolean;
}

export interface IntradayDetail {
  date: string;
  /** 各格有沒有資料（1＝有） */
  slotHasData: Uint8Array;
  /** 最後一個有資料的格子；全天沒有為 -1 */
  lastSlot: number;
  /** 各格的數值（展開成當天的曲線）；NaN＝該格沒資料；還算不出來（例如路網未載入）為 null */
  series: Float64Array | null;
}

/** 缺格比例門檻（STANDARD.md §5 缺值畫法） */
export const INTRADAY_PARTIAL_HATCH = 0.1;
export const INTRADAY_PARTIAL_HIDE = 0.5;

/** 每日長條怎麼畫：純函式，方便測試 */
export type IntradayBarDraw = "bar" | "barPartial" | "hatch" | "noValue" | "future";

export function intradayBarDraw(info: IntradayDayInfo | undefined, date: string, latestDate: string | null, slotsPerDay: number): IntradayBarDraw {
  if (!info) return latestDate && date > latestDate ? "future" : "hatch";
  if (info.state === "missing") return "hatch";
  const ratio = slotsPerDay > 0 ? info.slotsMissing / slotsPerDay : 0;
  if (ratio > INTRADAY_PARTIAL_HIDE) return "hatch";
  if (info.value == null) return "noValue";
  return ratio > INTRADAY_PARTIAL_HATCH ? "barPartial" : "bar";
}

/** 能不能點開：有檔就能（數值缺不影響），依檔案存在判斷 */
export function intradayDayClickable(info: IntradayDayInfo | undefined): boolean {
  return !!info && info.state !== "missing";
}

/**
 * 「今天」的尾端缺格才是還沒發生的時間（畫空白）；已完成的歷史日缺格要當缺資料畫。
 * 必須用實際日期（Asia/Taipei 今天）判斷，不能用「index 最新一天」：最新一天可能是昨天或更早。
 */
export function intradayIsToday(date: string | null, todayKey: string, detail: IntradayDetail | null, slotsPerDay: number): boolean {
  return !!date && date === todayKey && !!detail && detail.lastSlot < slotsPerDay - 1;
}

/** 播放終點：選定那天的明細還沒到（null）就不能播，否則會用整天 287 當終點播進缺資料／未來；全天沒資料用整天 */
export function intradayPlayLastSlot(detail: IntradayDetail | null, slotsPerDay: number): number | null {
  if (!detail) return null;
  return detail.lastSlot >= 0 ? detail.lastSlot : slotsPerDay - 1;
}
