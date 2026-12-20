import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const shareModal = readFileSync("src/components/ShareModal.tsx", "utf8");
const unifiedSearch = readFileSync("src/components/sidebar/UnifiedSearchResults.tsx", "utf8");

it("只在分享連結已成功寫入剪貼簿後記錄分享", () => {
  expect(shareModal).toContain('import { trackMapEvent } from "../lib/googleAnalytics"');
  const copied = shareModal.indexOf("await navigator.clipboard.writeText(value);");
  const tracked = shareModal.indexOf('trackMapEvent("share_map");');
  const feedback = shareModal.indexOf("setCopied(true);");
  expect(tracked).toBeGreaterThan(copied);
  expect(tracked).toBeLessThan(feedback);
});

it("地圖搜尋只在使用者選取結果時記錄，且不傳送查詢字詞", () => {
  expect(unifiedSearch).toContain('import { trackMapEvent } from "../../lib/googleAnalytics"');
  expect(unifiedSearch.match(/trackMapEvent\("search_use"\)/g)).toHaveLength(3);
  expect(unifiedSearch).not.toMatch(/trackMapEvent\("search_use"\s*,/);
});
