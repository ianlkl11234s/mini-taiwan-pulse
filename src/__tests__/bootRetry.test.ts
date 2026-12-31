import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

const html = readFileSync("index.html", "utf8");
const code = /<script>([\s\S]*?pulse\.bootRetry[\s\S]*?)<\/script>/.exec(html)![1]!;
const ORIGIN = "https://example.test";

/** 執行 index.html 的啟動檢查，模擬一支 script 載入失敗，回傳是否排了重新整理。 */
function reloadsWhenFailed(src: string, type = "module"): boolean {
  let onError: (e: unknown) => void = () => {};
  const store = new Map<string, string>();
  const setTimeoutSpy = vi.fn();
  new Function("addEventListener", "location", "sessionStorage", "document", "setTimeout", code)(
    (_: string, fn: typeof onError) => { onError = fn; },
    { origin: ORIGIN, reload: () => {} },
    { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) },
    { createElement: () => ({ setAttribute: () => {}, style: {} }), body: { appendChild: () => {} } },
    setTimeoutSpy,
  );
  onError({ target: { tagName: "SCRIPT", type, src } });
  return setTimeoutSpy.mock.calls.length > 0;
}

describe("啟動檔載入失敗的自動重新整理", () => {
  it("自己網站的啟動檔失敗時重新整理", () => {
    expect(reloadsWhenFailed(`${ORIGIN}/assets/main-abc.js`)).toBe(true);
  });
  it("第三方 module（Cloudflare 流量統計、瀏覽器擴充功能）被擋時不動作", () => {
    expect(reloadsWhenFailed("https://static.cloudflareinsights.com/beacon.min.js/v1")).toBe(false);
    expect(reloadsWhenFailed("chrome-extension://abc/content.js")).toBe(false);
  });
});
