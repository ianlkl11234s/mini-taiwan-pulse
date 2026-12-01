import { describe, expect, it } from "vitest";
import { COUNTRIES } from "../../constants/countries";
import { REGION_ORDER, countVisibleLayers, filterCountries, groupByRegion, matchesCountry } from "../sidebar/countryMenuModel";
import { countryLayerKeys } from "../sidebar/layerPanels";
import { GATED_LAYERS } from "../sidebar/layerCatalog";

describe("countVisibleLayers", () => {
  const gated = new Set(["g1", "g2"]);
  it("非站主不計站主限定圖層、重複 key 只算一次", () => {
    expect(countVisibleLayers(["a", "b", "g1", "a"], gated, false)).toBe(2);
  });
  it("站主全算", () => {
    expect(countVisibleLayers(["a", "b", "g1", "g2"], gated, true)).toBe(4);
  });
  it("沒有圖層＝0", () => {
    expect(countVisibleLayers([], gated, false)).toBe(0);
  });
  it("真實資料：站主看到的不少於非站主，台灣有圖層", () => {
    for (const { code } of COUNTRIES) {
      const keys = countryLayerKeys(code);
      expect(countVisibleLayers(keys, GATED_LAYERS, true)).toBeGreaterThanOrEqual(countVisibleLayers(keys, GATED_LAYERS, false));
    }
    expect(countVisibleLayers(countryLayerKeys("TW"), GATED_LAYERS, false)).toBeGreaterThan(0);
  });
});

describe("搜尋比對", () => {
  const jp = COUNTRIES.find((c) => c.code === "JP")!;
  it("目前語系國名、英文名、當地名、國碼都能比對，不分大小寫", () => {
    expect(matchesCountry(jp, "日本", "日")).toBe(true);
    expect(matchesCountry(jp, "Japan", "JAPA")).toBe(true);
    expect(matchesCountry(jp, "日本", "jp")).toBe(true);
    expect(matchesCountry({ code: "TW", name: { zh: "台灣", en: "Taiwan", local: "臺灣" } }, "台灣", "臺")).toBe(true);
    expect(matchesCountry(jp, "日本", "zz")).toBe(false);
  });
  it("空查詢＝全部；查無＝空陣列", () => {
    expect(filterCountries(COUNTRIES, "  ", (c) => c.name.zh)).toHaveLength(COUNTRIES.length);
    expect(filterCountries(COUNTRIES, "zz", (c) => c.name.zh)).toEqual([]);
  });
  it("搜尋結果維持原順序", () => {
    const codes = filterCountries(COUNTRIES, "an", (c) => c.name.en).map((c) => c.code);
    expect(codes.length).toBeGreaterThan(1);
    expect(codes).toEqual(COUNTRIES.map((c) => c.code).filter((code) => codes.includes(code)));
  });
});

describe("依洲分組", () => {
  it("組順序固定、空組不畫、組內維持原順序", () => {
    const list = [
      { code: "A", region: "americas" as const },
      { code: "B", region: "asia_pacific" as const },
      { code: "C", region: "americas" as const },
      { code: "D", region: "asia_pacific" as const },
    ];
    expect(groupByRegion(list).map((g) => [g.region, g.countries.map((c) => c.code)])).toEqual([
      ["asia_pacific", ["B", "D"]],
      ["americas", ["A", "C"]],
    ]);
  });
  it("真實國家清單：每國都在某一組、組順序符合 REGION_ORDER、台灣在第一組第一個", () => {
    const groups = groupByRegion(COUNTRIES);
    expect(groups.flatMap((g) => g.countries)).toHaveLength(COUNTRIES.length);
    const order = groups.map((g) => REGION_ORDER.indexOf(g.region));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(groups[0]?.countries[0]?.code).toBe("TW");
  });
});
