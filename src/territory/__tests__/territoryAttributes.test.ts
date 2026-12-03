import { describe, expect, it } from "vitest";
import {
  availableAtRes, borrowedFromRes, buildColorScale, coverageText, fillColorExpr, fillOpacityExpr, gridBase, isNeighbourFilled, levelNote, quantileBreaks,
  resolveActiveAttr, scoreFieldFor, unavailableReason, villageTooFar, zeroSplitBreaks, zoomHint, zoomToRes, ZERO_SPLIT_EPS, type TerritoryAttribute,
} from "../territoryAttributes";

const attr = (over: Partial<TerritoryAttribute>): TerritoryAttribute => ({ key: "k", label: "屬性", tag: "交通", kind: "count", ...over });

describe("領土格色階斷點", () => {
  it("分位數：用 p20/p40/p60/p80，只留 min < b < max", () => {
    expect(quantileBreaks({ min: 0, max: 100, p20: 0, p40: 10, p60: 30, p80: 100 })).toEqual([10, 30]);
    expect(quantileBreaks({ min: 1, max: 50, p20: 2, p40: 5, p60: 9, p80: 20 })).toEqual([2, 5, 9, 20]);
  });

  it("零值多的個數：0 單獨一階、非零依幾何級數（1→max）分級", () => {
    const stats = { min: 0, max: 81, p20: 0, p40: 0, p60: 0, p80: 0 };
    expect(zeroSplitBreaks(stats, "count")).toEqual([1, 3, 9, 27]);
    const scale = buildColorScale(attr({ kind: "count", stats: { "9": stats } }), true);
    expect(scale.type).toBe("steps");
    if (scale.type !== "steps") return;
    expect(scale.breaksByRes[9]).toEqual([1, 3, 9, 27]);
    expect(scale.zeroSplitRes).toEqual([9]);
  });

  it("零值多的連續值：第一個斷點是 >0（eps），其餘 max/1000→max 幾何級數", () => {
    const b = zeroSplitBreaks({ min: 0, max: 1000, p20: 0, p40: 0, p60: 0, p80: 0 }, "length");
    expect(b?.[0]).toBe(ZERO_SPLIT_EPS);
    expect(b?.slice(1)).toEqual([5.6, 32, 180]);
  });

  it("分位數切得出級距時不走零值分級", () => {
    expect(zeroSplitBreaks({ min: 0, max: 10, p20: 0, p40: 1, p60: 3, p80: 6 }, "count")).toBeNull();
  });

  it("組成細項的比例 0–1 用等距五階；分數（強度型）依 grades 切 S–D（15／40／70／90），不用 20 分一級", () => {
    const r = buildColorScale(attr({ key: "forest_ratio", kind: "ratio" }), true);
    const s = buildColorScale(attr({ key: "score_response", kind: "score" }), true);
    if (r.type !== "steps" || s.type !== "grades") throw new Error("steps/grades expected");
    expect(r.breaksByRes[9]).toEqual([0.2, 0.4, 0.6, 0.8]);
    expect(s.breaks).toEqual([15, 40, 70, 90]);
    const custom = buildColorScale(attr({ key: "score_wealth", kind: "score", grades: { column: "score_wealth_grade", thresholds: { S: 95, A: 75, B: 50, C: 20, D: 0 } } }), true);
    if (custom.type !== "grades") throw new Error("grades expected");
    expect(custom.breaks).toEqual([20, 50, 75, 95]);
  });

  it("原始量分界取兩位有效數字（好讀）", () => {
    expect(quantileBreaks({ min: 0, max: 5000, p20: 123.4, p40: 456.7, p60: 1234.5, p80: 2345.6 })).toEqual([120, 460, 1200, 2300]);
  });
});

describe("缺值不上色", () => {
  it("格子沒有該欄位 → 灰底顏色與灰底透明度，不當成 0", () => {
    for (const isDark of [true, false]) {
      const a = attr({ key: "forest_ratio", kind: "ratio" });
      const expr = fillColorExpr(a, buildColorScale(a, isDark), isDark) as unknown as unknown[];
      expect(expr[0]).toBe("case");
      expect(expr[1]).toEqual(["has", "forest_ratio"]);
      expect(expr[3]).toBe(gridBase(isDark).fill);
      const op = fillOpacityExpr(a, 0.7, isDark) as unknown as unknown[];
      expect(op).toEqual(["case", ["has", "forest_ratio"], 0.7, gridBase(isDark).fillOpacity]);
    }
  });

  it("三個解析度都沒有 stats → 整層灰", () => {
    const a = attr({ kind: "count", stats: {} });
    expect(fillColorExpr(a, buildColorScale(a, true), true)).toBe(gridBase(true).fill);
  });
});

describe("全台／縣市內排名切換", () => {
  const list = [
    attr({ key: "score_wealth", label: "財力分數", tag: "標籤", kind: "score" }),
    attr({ key: "score_wealth_cty", label: "財力分數（縣市內）", tag: "標籤", kind: "score" }),
    attr({ key: "farm_ratio", label: "農地面積比", tag: "土地", kind: "ratio" }),
  ];

  it("分數欄名：縣市內加 _cty、同類型加 _typ，一般屬性不變；繁榮度同樣適用", () => {
    expect(scoreFieldFor("score_wealth", "nation")).toBe("score_wealth");
    expect(scoreFieldFor("score_wealth", "county")).toBe("score_wealth_cty");
    expect(scoreFieldFor("score_prosperity", "type")).toBe("score_prosperity_typ");
    expect(scoreFieldFor("score_response_cty", "type")).toBe("score_response_typ");
    expect(scoreFieldFor("farm_ratio", "county")).toBe("farm_ratio");
  });

  it("縣市內：上色欄換成 _cty，標題加後綴；一般屬性不受影響", () => {
    expect(resolveActiveAttr(list, "score_wealth", "nation", "（縣市內）", "財力")).toMatchObject({ key: "score_wealth", label: "財力" });
    expect(resolveActiveAttr(list, "score_wealth", "county", "（縣市內）", "財力")).toMatchObject({ key: "score_wealth_cty", label: "財力（縣市內）" });
    expect(resolveActiveAttr(list, "farm_ratio", "county", "（縣市內）")).toMatchObject({ key: "farm_ratio", label: "農地面積比" });
    expect(resolveActiveAttr(list, null, "county", "（縣市內）")).toBeNull();
  });
});

describe("房價取自周邊（sale_median_src_res）", () => {
  it("來源解析度比本格小（往上借）時，財力與房價中位數加小標，並回傳借自哪一級", () => {
    const filled = { res: 9, sale_median_src_res: 8, score_wealth: 50, score_wealth_cty: 40, sale_unit_price_median: 30 };
    expect(isNeighbourFilled(filled, "score_wealth")).toBe(true);
    expect(isNeighbourFilled(filled, "score_wealth_cty")).toBe(true);
    expect(isNeighbourFilled(filled, "sale_unit_price_median")).toBe(true);
    expect(isNeighbourFilled(filled, "sale_count")).toBe(false);
    expect(borrowedFromRes({ res: 9, sale_median_src_res: 7, score_wealth: 1 }, "score_wealth")).toBe(7);
    expect(borrowedFromRes({ res: 8, sale_median_src_res: 7, score_wealth: 1 }, "score_wealth")).toBe(7);
    expect(isNeighbourFilled({ res: 9, sale_median_src_res: 9, score_wealth: 1 }, "score_wealth")).toBe(false);
    expect(isNeighbourFilled({ res: 8, sale_median_src_res: 8, score_wealth: 1 }, "score_wealth")).toBe(false);
    expect(isNeighbourFilled({ res: 9, score_wealth: 1 }, "score_wealth")).toBe(false);
    // 鄉鎮／村里沒有 res 也沒有借值欄
    expect(isNeighbourFilled({ level: "town", score_wealth: 1 }, "score_wealth")).toBe(false);
    // 值本身缺席（未涵蓋）不標借值
    expect(isNeighbourFilled({ res: 9, sale_median_src_res: 8 }, "score_wealth")).toBe(false);
  });
});

describe("涵蓋範圍白話", () => {
  const allExcept = (list: string) => `全台（不含${list}）`;
  it("全台不寫、縣市過半改寫成不含、少數縣市列出", () => {
    expect(coverageText(attr({ coverage: "全台" }), allExcept)).toBeNull();
    expect(coverageText(attr({ coverage: ["臺北市", "新北市"] }), allExcept)).toBe("臺北市、新北市");
    const most = ["臺北市", "新北市", "桃園市", "臺中市", "臺南市", "高雄市", "基隆市", "新竹市", "嘉義市", "新竹縣", "苗栗縣", "彰化縣", "南投縣", "雲林縣", "嘉義縣", "屏東縣", "宜蘭縣", "花蓮縣", "臺東縣", "澎湖縣"];
    expect(coverageText(attr({ coverage: most }), allExcept)).toBe("全台（不含金門縣、連江縣）");
  });
});

describe("縮放對應解析度（res5 z4–7、res6 z8、res7 z9–10、res8 z11、res9 z12）", () => {
  it("以 round(zoom) 分配", () => {
    expect([4, 6.4, 7.4].map(zoomToRes)).toEqual([5, 5, 5]);
    expect([7.6, 8, 8.4].map(zoomToRes)).toEqual([6, 6, 6]);
    expect([8.6, 9, 10.4].map(zoomToRes)).toEqual([7, 7, 7]);
    expect([10.6, 11, 11.4].map(zoomToRes)).toEqual([8, 8, 8]);
    expect([11.6, 12, 15].map(zoomToRes)).toEqual([9, 9, 9]);
  });
  it("村里界 z6 起才有", () => {
    expect(villageTooFar(5.4)).toBe(true);
    expect(villageTooFar(5.5)).toBe(false);
  });
});

describe("屬性可用級別（levels 優先、退回 min_res）", () => {
  it("有 levels 以它為準，接受 town／village", () => {
    const a = attr({ kind: "count", levels: ["9", "8", "7", "town"], min_res: 5 });
    expect(availableAtRes(a, 9)).toBe(true);
    expect(availableAtRes(a, 6)).toBe(false);
    expect(availableAtRes(a, "town")).toBe(true);
    expect(availableAtRes(a, "village")).toBe(false);
  });
  it("沒有 levels 時退回 min_res（更細的級不可用）", () => {
    const a = attr({ kind: "count", min_res: 8 });
    expect(availableAtRes(a, 8)).toBe(true);
    expect(availableAtRes(a, 9)).toBe(false);
  });
  it("不可用原因：格子太大→放大、太細→縮小、行政區或沒有格子級→此級不提供", () => {
    const a = attr({ levels: ["9", "8", "7"] });
    expect(unavailableReason(a, 5)).toBe("zoomIn");
    expect(unavailableReason(a, 6)).toBe("zoomIn");
    expect(unavailableReason(attr({ levels: ["6", "5"] }), 9)).toBe("zoomOut");
    expect(unavailableReason(a, "town")).toBe("notAtLevel");
    expect(unavailableReason(attr({ levels: ["town", "village"] }), 8)).toBe("notAtLevel");
  });
  it("沒資料提示：有鄉鎮級（狀態、村里值）時帶「或切到鄉鎮檢視」，固定大小同理；沒有鄉鎮級維持原句", () => {
    const state = attr({ kind: "town_value", levels: ["9", "8", "7", "town", "village"], min_res: 7 });
    expect(zoomHint(state, 6, false)).toBe("zoomInOrTown");
    expect(zoomHint(state, 5, false)).toBe("zoomInOrTown");
    expect(zoomHint(state, 6, true)).toBe("fixedOrTown");
    const gridOnly = attr({ levels: ["9", "8", "7"] });
    expect(zoomHint(gridOnly, 6, false)).toBe("zoomIn");
    expect(zoomHint(gridOnly, 6, true)).toBe("fixed");
    expect(zoomHint(attr({ levels: ["6", "5"] }), 9, false)).toBe("zoomOut");
    expect(zoomHint(attr({ levels: ["town", "village"] }), 8, false)).toBe("notAtLevel");
  });
  it("level_notes 對應級別優先，否則退回 note", () => {
    const a = attr({ note: "通用", level_notes: { town: "鄉鎮版" } });
    expect(levelNote(a, "town")).toBe("鄉鎮版");
    expect(levelNote(a, 9)).toBe("通用");
  });
});

describe("鄉鎮／村里的色階", () => {
  it("斷點來自 stats[town]／stats[village]；fill 不用格子 res 分段", () => {
    const a = attr({ kind: "count", stats: { town: { min: 0, max: 100, p20: 5, p40: 10, p60: 20, p80: 50 }, "9": { min: 0, max: 9, p20: 1, p40: 2, p60: 3, p80: 4 } } });
    const scale = buildColorScale(a, true);
    if (scale.type !== "steps") throw new Error("steps expected");
    expect(scale.breaksByRes.town).toEqual([5, 10, 20, 50]);
    expect(scale.breaksByRes.village).toBeUndefined();
    const expr = fillColorExpr(a, scale, true, "town") as unknown as unknown[];
    expect(expr[0]).toBe("case");
    expect(JSON.stringify(expr)).not.toContain('"res"');
    expect(fillColorExpr(a, scale, true, "village")).toBe(gridBase(true).fill);
  });
  it("res5／res6 的斷點也建出來", () => {
    const a = attr({ kind: "count", stats: { "5": { min: 1, max: 90, p20: 3, p40: 5, p60: 9, p80: 30 } } });
    const scale = buildColorScale(a, true);
    if (scale.type !== "steps") throw new Error("steps expected");
    expect(scale.breaksByRes[5]).toEqual([3, 5, 9, 30]);
  });
});
