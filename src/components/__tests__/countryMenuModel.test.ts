import { describe, expect, it } from "vitest";
import { COUNTRIES } from "../../constants/countries";
import { REGION_ORDER, countVisibleLayers, filterCountries, groupByRegion, matchesCountry, placeCountryPopover } from "../sidebar/countryMenuModel";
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
      { code: "A", region: "north_america" as const },
      { code: "B", region: "east_asia" as const },
      { code: "C", region: "north_america" as const },
      { code: "D", region: "east_asia" as const },
    ];
    expect(groupByRegion(list).map((g) => [g.region, g.countries.map((c) => c.code)])).toEqual([
      ["east_asia", ["B", "D"]],
      ["north_america", ["A", "C"]],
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

describe("彈出層位置（不被面板裁切、不超出視窗底部）", () => {
  const row = (top: number, bottom: number) => ({ left: 65, right: 351, top, bottom });
  it("下方空間夠：往下長，高度上限 520，左右內縮 12 對齊整列", () => {
    const p = placeCountryPopover(row(128, 166), 900);
    expect(p).toEqual({ left: 77, width: 262, top: 172, maxHeight: 520 });
  });
  it("視窗矮：高度不超出視窗底部（與面板高度無關）", () => {
    const p = placeCountryPopover(row(128, 166), 600);
    expect(p.top).toBe(172);
    expect(172 + p.maxHeight).toBeLessThanOrEqual(600);
  });
  it("手機底部面板（下方只剩一點、上方寬裕）：往上長，只給 bottom", () => {
    const p = placeCountryPopover(row(598, 636), 844);
    expect(p.top).toBeUndefined();
    expect(p.bottom).toBe(844 - 598 + 6);
    expect(p.maxHeight).toBe(520);
  });
  it("上下都窄：取較寬裕那邊，高度有下限", () => {
    expect(placeCountryPopover(row(60, 100), 250).maxHeight).toBe(160);
  });
  it("固定列（地球總覽入口）算進高度：上限與下限都加上，翻轉門檻也加上", () => {
    expect(placeCountryPopover(row(128, 166), 900, { fixedRows: 36 }).maxHeight).toBe(556);
    expect(placeCountryPopover(row(60, 100), 250, { fixedRows: 36 }).maxHeight).toBe(196);
    // 下方剩 310（> 300 不翻），但加上 36 的固定列後不夠 → 往上長
    const viewport = 438 + 6 + 12 + 310;
    expect(placeCountryPopover(row(400, 438), viewport).top).toBe(444);
    expect(placeCountryPopover(row(400, 438), viewport, { fixedRows: 36 }).top).toBeUndefined();
  });
});
