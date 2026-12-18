/**
 * 讀者看得到的圖層說明不可夾帶技術字眼（2026-12-17 站主拍板全站白話）。
 *
 * - 「說明・來源」頂端的說明（manifest `description`，經 humanizeStatisticsText 換掉邊界代碼後的樣子）
 * - 派生分析區塊（`upstream.processingText`；pulse_only 層有技術版 processing 的就必須有白話版）
 *
 * 技術版 `upstream.processing` 不受限：搜尋、MCP、capability-audit 讀它。
 * 不在圖層清單的 orphan（section === null）讀者看不到，不檢查。
 * 判準見 `src/data/plainTextGuard.ts`；統計說明的欄位名與檔名在 humanizeStatisticsText 顯示前換掉。
 */
import { describe, expect, it } from "vitest";
import { LAYER_MANIFEST } from "../layerManifest";
import { loadAllPacks } from "../../countries/packs";
import { UPSTREAM_REGISTRY } from "../upstreamRegistry";
import { resolveSourceText } from "../layerSourceInfo";
import { humanizeStatisticsText } from "../statisticsLabels";
import { technicalTerms } from "../plainTextGuard";

await loadAllPacks();

const zh = { active: "zh-TW" as const, lookup: () => null };
const visible = Object.entries(LAYER_MANIFEST as Record<string, { section: unknown; description?: string }>)
  .filter(([, e]) => e.section !== null);

function check(problems: Map<string, string[]>) {
  expect([...problems].map(([key, hits]) => `${key}：${hits.join("、")}`), "讀者看得到的說明含技術字眼").toEqual([]);
}

describe("讀者看得到的圖層說明是白話", () => {
  it("description 不含技術字眼", () => {
    const problems = new Map<string, string[]>();
    for (const [key, e] of visible) {
      const hits = technicalTerms(humanizeStatisticsText(e.description ?? ""));
      if (hits.length) problems.set(key, hits);
    }
    check(problems);
  });

  it("派生分析區塊顯示的 processingText 必填且不含技術字眼", () => {
    const problems = new Map<string, string[]>();
    for (const [key] of visible) {
      const ref = UPSTREAM_REGISTRY[key as keyof typeof UPSTREAM_REGISTRY];
      if (ref?.status !== "pulse_only") continue;
      if (!ref.processingText) {
        if (ref.processing) problems.set(key, ["有技術版 processing 但缺白話 processingText"]);
        continue;
      }
      const hits = technicalTerms(resolveSourceText(ref.processingText, zh));
      if (hits.length) problems.set(key, hits);
    }
    check(problems);
  });
});

describe("technicalTerms 判準", () => {
  it.each([
    "NTAD National Transit Map Stops（bbox）→ mode 依 GTFS stop_type；PMTiles stops z7–14",
    "依 port_class 分級上色",
    "見 forestReserveTypes.ts",
    "OSM railway=station／halt",
    "與 facPrimary 互補",
  ])("擋下「%s」", (text) => expect(technicalTerms(text)).not.toEqual([]));
  it.each([
    "全國件數 2024 年 77 → 2025 年 124，原因未查明",
    "台西→臺西已正規化",
    "Allen Coral Atlas 快照；© Allen Coral Atlas Partnership and Arizona State University，僅限非商業研究。",
    "OpenStreetMap 校地面 49,456 個（放大後顯示）",
    "架空電力線（330、110、35 kV）",
  ])("放行「%s」", (text) => expect(technicalTerms(text)).toEqual([]));
  it.each([
    ["en", "Shown from z8"],
    ["en", "Polygons from zoom 10; heat map below"],
    ["en", "OSM amenity=hospital"],
    ["en", "Mode from the GTFS route_type"],
    ["en", "Reuses the pollution_penalties PMTiles"],
    ["ja", "z8 以上で表示"],
    ["ja", "ズーム 11 未満では中点を表示"],
    ["ja", "OSM の man_made=lighthouse"],
    ["zh", "醫院縮放 5 級起"],
  ] as const)("%s 擋下「%s」", (lang, text) => expect(technicalTerms(text, lang)).not.toEqual([]));
  it.each([
    ["en", "Shown when zoomed in; a heat map when zoomed out"],
    ["en", "Green = dense canopy, blue = water; Low → High"],
    ["en", "Point is the centre of the site, shown with a 500 m buffer"],
    ["en", "Mapped by OpenStreetMap contributors, completeness not officially verified"],
    ["ja", "拡大すると表示（OpenStreetMap、完全性は未検証）"],
    ["ja", "出典：Statistics Netherlands (CBS) Kerncijfers wijken en buurten 2024"],
  ] as const)("%s 放行「%s」", (lang, text) => expect(technicalTerms(text, lang)).toEqual([]));
});
