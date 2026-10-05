export function daysInclusive(start: string, end: string): string[] {
  const result: string[] = [];
  for (let day = start; day <= end; day = addDays(day, 1)) result.push(day);
  return result;
}

export function addDays(date: string, amount: number): string {
  const parts = date.split("-").map(Number);
  const [year, month, day] = parts;
  if (parts.length !== 3 || year === undefined || month === undefined || day === undefined) throw new Error(`INVALID_DATE_ONLY:${date}`);
  const next = new Date(year, month - 1, day + amount);
  return [next.getFullYear(), String(next.getMonth() + 1).padStart(2, "0"), String(next.getDate()).padStart(2, "0")].join("-");
}

/** date-only lexical comparison avoids inventing a UTC timestamp for source records. */
export function isVisibleOn(visibleFrom: string, cursor: string): boolean {
  return visibleFrom <= cursor;
}

export function nextCursor(cursor: string, end: string): string {
  return cursor >= end ? end : addDays(cursor, 1);
}

export function shouldKeepPlaying(cursor: string, end: string): boolean {
  return cursor < end;
}
