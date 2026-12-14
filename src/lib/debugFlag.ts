/**
 * Debug 開關判定（單一來源）：
 * - 本機開發（import.meta.env.DEV）一律開啟
 * - 正式站僅在網址 query string 明確帶 `debug` 參數鍵時開啟（例如 `?debug`、`?debug=1`），
 *   避免 `location.search.includes("debug")` 被任意參數值子字串誤觸發。
 */
export function isDebugMode(
  search: string = typeof window !== "undefined" ? window.location.search : "",
  isDev: boolean = Boolean(import.meta.env.DEV),
): boolean {
  if (isDev) return true;
  if (!search) return false;
  try {
    return new URLSearchParams(search).has("debug");
  } catch {
    return false;
  }
}
