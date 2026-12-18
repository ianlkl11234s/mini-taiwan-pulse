import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const vite = readFileSync("vite.config.ts", "utf8");
const html = readFileSync("card.html", "utf8");

describe("卡片頁部署契約（vite／entry；Worker 標頭見 deploy/cloudflare/worker.test.mjs）", () => {
  it("vite：card.html 是 build entry；dev 把 /card/<slug> 導到 card.html", () => {
    expect(vite).toMatch(/card: resolve\(process\.cwd\(\), "card\.html"\)/);
    expect(vite).toContain("serveCardPage()");
  });

  it("card.html：noindex，載入獨立 entry", () => {
    expect(html).toContain('<meta name="robots" content="noindex" />');
    expect(html).toContain('src="/src/card/main.tsx"');
  });

  // 卡片 entry 不 import 主站 supabase client 或 mapbox-gl（含動態 import）：改由 ESLint 檢查（eslint.config.js 的 src/card 區塊）
});
