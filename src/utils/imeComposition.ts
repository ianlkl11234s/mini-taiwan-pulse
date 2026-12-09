/**
 * IME（注音／拼音／日文輸入法）選字階段的按鍵（方向鍵、Enter）是在操作候選字，不是頁面的導覽或確認。
 * isComposing 涵蓋大多數瀏覽器，keyCode 229 補 Safari／舊版判斷（同 ChatPanel）。
 */
export function isImeComposing(event: { nativeEvent?: { isComposing?: boolean }; isComposing?: boolean; keyCode?: number }): boolean {
  return event.nativeEvent?.isComposing === true || event.isComposing === true || event.keyCode === 229;
}
