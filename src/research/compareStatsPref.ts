/**
 * AI 打開「統計圖層放兩側」的拉桿比較時，會把統計顯示偏好強制改成 overlap（同時開兩個統計面）。
 * 這裡記下原本的偏好，比較關掉時（AI 的 `compare: null` 或使用者手動關）還原；
 * 比較期間使用者自己改過偏好（現在不是我們設的 overlap）就尊重手動、不還原。
 */
import { compareStore } from "../state/compareStore";
import { layerVisibilityStore } from "../state/layerVisibilityStore";
import { statisticsDisplayModeStore, type StatisticsDisplayMode } from "../state/statisticsDisplayModeStore";

const FORCED: StatisticsDisplayMode = "overlap";
let saved: StatisticsDisplayMode | null = null;

/** 比較需要同時開兩個統計面：偏好不是 overlap 就改成 overlap，並記下原值（重複呼叫只記第一次） */
export function forceStatsOverlapForCompare(): void {
  const current = statisticsDisplayModeStore.getSnapshot().mode;
  if (current === FORCED) return;
  if (saved === null) saved = current;
  statisticsDisplayModeStore.setMode(FORCED, layerVisibilityStore.getAll());
}

/** 比較被關掉時呼叫；沒記過、或使用者已手動改過偏好就什麼都不做 */
export function restoreStatsModeAfterCompare(): void {
  const original = saved;
  saved = null;
  if (original === null || statisticsDisplayModeStore.getSnapshot().mode !== FORCED) return;
  layerVisibilityStore.setAll(statisticsDisplayModeStore.setMode(original, layerVisibilityStore.getAll()));
}

/** 訂閱 compareStore：比較從開變關就還原。回傳取消訂閱。 */
export function watchCompareForStatsRestore(): () => void {
  let wasEnabled = compareStore.getSnapshot().enabled;
  return compareStore.subscribe(() => {
    const enabled = compareStore.getSnapshot().enabled;
    if (wasEnabled && !enabled) restoreStatsModeAfterCompare();
    wasEnabled = enabled;
  });
}

/** 測試用 */
export function resetCompareStatsPref(): void { saved = null; }
