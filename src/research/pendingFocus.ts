/** 還原研究設定時，目標切片尚未安裝，先記下要聚焦的列，待該切片呈現後再套用。 */
export type PendingFocus = { resultId: string; index: number };

/** "apply"：目標切片已呈現；"wait"：尚未呈現，保留；"drop"：使用者已切到別的切片。 */
export function resolvePendingFocus(
  pending: PendingFocus | null, presentedIds: readonly string[], requestedId: string | null,
): "apply" | "wait" | "drop" | "none" {
  if (!pending) return "none";
  if (presentedIds.includes(pending.resultId)) return "apply";
  if (requestedId !== null && requestedId !== pending.resultId) return "drop";
  return "wait";
}
