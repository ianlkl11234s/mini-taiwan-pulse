/**
 * 放流水圖層的新鮮度（pulse-board #402）：未來時間的讀數與停更縣市，純函式。
 * 2027-01-02 來源把雲林一處的時間寫成 2027-12-31，取最大值會讓圖例顯示未來日期、蓋掉停更。
 * 只看得出「沒有新資料」，看不出原因，文字不可斷言。
 */

/** 比現在晚超過這麼多就視為來源時間有誤；與收集器 water_effluent_monitoring 的門檻相同 */
const FUTURE_TOLERANCE_MS = 10 * 60_000;

export function isFutureTime(iso: unknown, nowMs: number): boolean {
  return typeof iso === "string" && Date.parse(iso) > nowMs + FUTURE_TOLERANCE_MS;
}

export interface EffluentFreshness {
  /** 每一處都逾時的縣市與最後觀測時間，最久沒更新的在前 */
  paused: { county: string; lastIso: string }[];
  /** 有資料的縣市全部停更 */
  allPaused: boolean;
  /** 觀測時間在未來的處數（不列入最新時間與縣市判斷） */
  futureCount: number;
  /** 讀取成功但 0 處 */
  empty: boolean;
}

export function summarizeEffluentFreshness(rows: readonly Record<string, unknown>[], nowMs: number): EffluentFreshness {
  const counties = new Map<string, { lastIso: string; live: boolean }>();
  let futureCount = 0;
  for (const row of rows) {
    const { county, observed_at: iso } = row;
    if (isFutureTime(iso, nowMs)) { futureCount += 1; continue; }
    if (typeof county !== "string" || typeof iso !== "string") continue;
    const c = counties.get(county) ?? { lastIso: iso, live: false };
    if (Date.parse(iso) > Date.parse(c.lastIso)) c.lastIso = iso;
    if (row.is_stale !== true) c.live = true;
    counties.set(county, c);
  }
  const paused = [...counties].filter(([, c]) => !c.live)
    .map(([county, c]) => ({ county, lastIso: c.lastIso }))
    .sort((a, b) => Date.parse(a.lastIso) - Date.parse(b.lastIso));
  return { paused, allPaused: paused.length > 0 && paused.length === counties.size, futureCount, empty: rows.length === 0 };
}
