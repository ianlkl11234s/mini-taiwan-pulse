import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const vite = readFileSync("vite.config.ts", "utf8");
const html = readFileSync("privacy.html", "utf8");
describe("隱私頁部署契約（vite／entry；Worker 標頭見 deploy/cloudflare/worker.test.mjs）", () => {
  it("vite：privacy.html 是 build entry；dev 把 /privacy 導到 privacy.html", () => {
    expect(vite).toMatch(/privacy: resolve\(process\.cwd\(\), "privacy\.html"\)/);
    expect(vite).toContain("/privacy.html");
  });

  it("privacy.html：可收錄（無 noindex），載入獨立 entry", () => {
    expect(html).not.toContain("noindex");
    expect(html).toContain('src="/src/privacy/main.tsx"');
  });

  // 隱私頁 entry 不 import supabase、mapbox-gl 或 localeStore（含動態 import）：改由 ESLint 檢查（eslint.config.js 的 src/privacy 區塊）
});
