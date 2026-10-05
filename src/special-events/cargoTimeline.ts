import type { CargoSegment } from "./cargoData";

function civilDay(date: string): number {
  const [year = 0, month = 0, day = 0] = date.split("-").map(Number);
  return Date.UTC(year, month - 1, day) / 86400000;
}

/** UTC is only used for civil-day arithmetic, never as a claimed event timestamp. */
export function datePosition(date: string, start: string, end: string): number {
  const span = civilDay(end) - civilDay(start);
  return span > 0 ? Math.max(0, Math.min(100, 100 * (civilDay(date) - civilDay(start)) / span)) : 0;
}

export function segmentLayout(segment: CargoSegment, start: string, end: string): { left: number; width: number } | null {
  if (!segment.displayStart || !segment.displayEnd || segment.displayEnd < start || segment.displayStart > end) return null;
  const left = datePosition(segment.displayStart, start, end);
  return { left, width: Math.max(0.35, datePosition(segment.displayEnd, start, end) - left) };
}

export function cursorMeaning(segment: CargoSegment, cursor: string): string {
  if (!segment.displayStart || !segment.displayEnd) return "此階段未公開日期，無法判定游標當日狀態。";
  if (segment.timing === "window") return "斜線覆蓋可安排此階段的時間窗口，不表示每天都在運輸；當日位置未知。";
  if (segment.timing === "approximate") return "長度依約略時長推算，不是實測抵達日期或航跡。";
  if (segment.timing === "report") return "菱形是來源發布日，不能當成啟運或抵達日。";
  if (cursor >= segment.displayStart && cursor <= segment.displayEnd) return "游標落在賽事日期內；設備支援仍按來源的計畫語意呈現。";
  return "這是賽程錨點；游標移過日期不會自動把設備計畫改為已完成。";
}
