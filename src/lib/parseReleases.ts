export interface ReleaseSummary {
  version: string;
  date: string;
  summary: string;
}

/**
 * 從 CHANGELOG.md 的「版本總覽」表取最近幾版（表格最新在上）。
 * 打包時由 vite.config.ts 執行，結果注入 `__RECENT_RELEASES__`，網站的「更新紀錄」頁因此不用另外維護。
 */
export function parseReleases(changelog: string, limit = 20): ReleaseSummary[] {
  return [...changelog.matchAll(/^\| v(\d+\.\d+\.\d+) \| (\d{4}-\d{2}-\d{2}) \| (.+?) \|\s*$/gm)]
    .slice(0, limit)
    .map((m) => ({ version: m[1]!, date: m[2]!, summary: m[3]! }));
}
