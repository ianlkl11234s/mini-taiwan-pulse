/** 一天最多叫幾次 Claude。早晚固定重寫另外計，不會被白天反覆出現的異常用掉。 */
export const DAILY_CALLS = { hourly: 8, forced: 2 };
export interface Usage { day: string; calls: number; forced?: number }

/** 今天已用次數；換日歸零。舊的狀態檔沒有 forced，當 0。 */
export function usage(before: Usage, day: string): Required<Usage> {
  return before.day === day ? { day, calls: before.calls, forced: before.forced ?? 0 } : { day, calls: 0, forced: 0 };
}
/** 這次可以叫就回傳加一之後的用量，到上限回傳 null。 */
export function spend(used: Required<Usage>, force: boolean): Required<Usage> | null {
  const next = force ? { ...used, forced: used.forced + 1 } : { ...used, calls: used.calls + 1 };
  return next[force ? "forced" : "calls"] > DAILY_CALLS[force ? "forced" : "hourly"] ? null : next;
}
