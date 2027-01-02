/**
 * 領土格屬性性質（強度型／組成型／原始量）、大類、三種等級狀態與組成型上色的契約測試。
 * attributes.json 在 gitignored 的 public/ 底下，這裡用 20261215 版的 key／kind／group 清單當 fixture（資料換版時一起更新）。
 */
import { describe, expect, it } from "vitest";
import {
  ATTR_NATURE, attrShortName, buildColorScale, displayUnit, isScoreKey, SCORE_KEYS, INDUSTRY_GROUPS, industryGroupOf, formatAttrValue, industryViewAttr, isFraction, dominantResource, fillColorExpr, gradeStateOf, groupItems, groupsWithData, isListed, natureOf, noneExpr, noneFill,
  normaliseCategories, presentExpr, RESOURCE_COMPOSITION_KEY, uncoveredFilter, withCompositionAttrs, gridBase,
  availableAtRes, isTownValue, stateScoreField, townValueTag, unavailableReason,
  type AttrKind, type TerritoryAttribute,
} from "../territoryAttributes";
import { categoricalColor, categoricalNeutral } from "../../map/mapStyleScale";
import { paintCell } from "../territoryFixedPaint";

const INDUSTRY_CODES = "ABCDEFGHIJKLMNOPQRS".split("");

// [key, kind, group]（attributes_20261230.json 全部 174 個屬性，依檔案順序；由檔案產生，資料換版時重產）
const KEYS_20261215: [string, AttrKind, string][] = [
  ["station_count", "count", "交通"], ["rail_len_m", "length", "交通"], ["forest_ratio", "ratio", "資源"], ["farm_ratio", "ratio", "資源"],
  ["lake_ratio", "ratio", "資源"], ["company_count", "count", "產業"], ["biz_div_A", "count", "產業"], ["biz_div_B", "count", "產業"],
  ["biz_div_C", "count", "產業"], ["biz_div_D", "count", "產業"], ["biz_div_E", "count", "產業"], ["biz_div_F", "count", "產業"], ["biz_div_G", "count", "產業"],
  ["biz_div_H", "count", "產業"], ["biz_div_I", "count", "產業"], ["biz_div_J", "count", "產業"], ["biz_div_K", "count", "產業"], ["biz_div_L", "count", "產業"],
  ["biz_div_M", "count", "產業"], ["biz_div_N", "count", "產業"], ["biz_div_O", "count", "產業"], ["biz_div_P", "count", "產業"], ["biz_div_Q", "count", "產業"],
  ["biz_div_R", "count", "產業"], ["biz_div_S", "count", "產業"], ["biz_top_div", "category", "產業"], ["spec_div", "category", "產業"],
  ["spec_lq", "ratio", "產業"], ["spec_n", "count", "產業"], ["sale_unit_price_median", "median", "地價"], ["sale_count", "count", "地價"],
  ["school_count", "count", "生活機能"], ["medical_count", "count", "生活機能"], ["cvs_count", "count", "生活機能"], ["fire_dist_m", "distance", "應變"],
  ["police_dist_m", "distance", "應變"], ["ghsl_pop_2020", "count", "人口"], ["elev_mean_m", "mean", "地形"], ["slope_mean_deg", "mean", "地形"],
  ["vil_pop_density", "village_value", "人口"], ["vil_elderly_ratio", "village_value", "人口"], ["aed_dist_m", "distance", "應變"],
  ["er_hospital_dist_m", "distance", "應變"], ["conv_access", "weighted_sum", "生活機能"], ["prosper_access", "weighted_sum", "產業"],
  ["score_response", "score", "應變"], ["score_wealth", "score", "地價"], ["sale_median_src_res", "category", "地價"], ["score_convenience", "score", "生活機能"],
  ["score_prosperity", "score", "產業"], ["tour_attraction_count", "count", "觀光文化"], ["tour_heritage_count", "count", "觀光文化"],
  ["tour_lodging_count", "count", "觀光文化"], ["tour_camp_count", "count", "觀光文化"], ["temple_count", "count", "觀光文化"], ["church_count", "count", "觀光文化"],
  ["tour_access", "weighted_sum", "觀光文化"], ["score_tourism", "score", "觀光文化"], ["landslide_hist_ratio", "ratio", "災害"],
  ["landslide_114_ratio", "ratio", "災害"], ["landslide_growing", "flag", "災害"], ["debris_flow_ratio", "ratio", "災害"], ["flood650_ratio", "ratio", "災害"],
  ["flood350_ratio", "ratio", "災害"], ["score_stability", "score", "災害"], ["accident_count", "count", "交通"], ["accident_per_km2", "density", "交通"],
  ["fin_count", "count", "生活機能"], ["fin_access", "weighted_sum", "生活機能"], ["edu_count", "count", "生活機能"], ["edu_access", "weighted_sum", "生活機能"],
  ["fish_ratio", "ratio", "資源"], ["protected_ratio", "ratio", "資源"], ["factory_count", "count", "產業"], ["factory_access", "weighted_sum", "產業"],
  ["score_response_cty", "score", "應變"], ["score_wealth_cty", "score", "地價"], ["score_convenience_cty", "score", "生活機能"],
  ["score_prosperity_cty", "score", "產業"], ["score_tourism_cty", "score", "觀光文化"], ["score_stability_cty", "score", "災害"],
  ["score_response_typ", "score", "應變"], ["score_wealth_typ", "score", "地價"], ["score_convenience_typ", "score", "生活機能"],
  ["score_prosperity_typ", "score", "產業"], ["score_tourism_typ", "score", "觀光文化"], ["score_stability_typ", "score", "災害"],
  ["unit_type", "category", "人口"], ["unit_type_src", "category", "人口"], ["score_response_grade", "category", "應變"],
  ["score_wealth_grade", "category", "地價"], ["score_convenience_grade", "category", "生活機能"], ["score_prosperity_grade", "category", "產業"],
  ["score_tourism_grade", "category", "觀光文化"], ["score_stability_grade", "category", "災害"], ["score_response_cty_grade", "category", "應變"],
  ["score_wealth_cty_grade", "category", "地價"], ["score_convenience_cty_grade", "category", "生活機能"], ["score_prosperity_cty_grade", "category", "產業"],
  ["score_tourism_cty_grade", "category", "觀光文化"], ["score_stability_cty_grade", "category", "災害"], ["score_response_typ_grade", "category", "應變"],
  ["score_wealth_typ_grade", "category", "地價"], ["score_convenience_typ_grade", "category", "生活機能"], ["score_prosperity_typ_grade", "category", "產業"],
  ["score_tourism_typ_grade", "category", "觀光文化"], ["score_stability_typ_grade", "category", "災害"], ["reg_pop", "count", "人口"],
  ["st_pop_growth", "town_value", "狀態"], ["st_natural_inc_permille", "town_value", "狀態"], ["st_social_inc_permille", "town_value", "狀態"],
  ["st_aging_index", "town_value", "狀態"], ["st_pir_std", "town_value", "狀態"], ["st_rent_income_ratio", "town_value", "狀態"],
  ["st_income_median_kntd", "town_value", "狀態"], ["st_pir_price_src", "category", "狀態"], ["st_rent_src", "category", "狀態"],
  ["st_jobs_ratio", "town_value", "狀態"], ["st_prod_per_worker", "town_value", "狀態"], ["st_persons_engaged", "town_value", "狀態"],
  ["st_shelter_indoor_per100", "town_value", "狀態"], ["st_shelter_outdoor_per100", "town_value", "狀態"],
  ["st_shelter_unlabeled_share", "town_value", "狀態"], ["st_shelter_n", "town_value", "狀態"], ["st_power_ratio", "town_value", "狀態"],
  ["st_power_net", "town_value", "狀態"], ["st_power_gen", "town_value", "狀態"], ["st_power_cons", "town_value", "狀態"],
  ["st_power_loc_uncertain", "flag", "狀態"], ["st_power_ratio_src", "category", "狀態"], ["st_pop_growth_score", "score", "狀態"],
  ["st_pop_growth_score_cty", "score", "狀態"], ["st_pop_growth_score_typ", "score", "狀態"], ["st_pir_std_score", "score", "狀態"],
  ["st_pir_std_score_cty", "score", "狀態"], ["st_pir_std_score_typ", "score", "狀態"], ["st_shelter_indoor_per100_score", "score", "狀態"],
  ["st_shelter_indoor_per100_score_cty", "score", "狀態"], ["st_shelter_indoor_per100_score_typ", "score", "狀態"],
  ["st_pop_growth_score_grade", "category", "狀態"], ["st_pop_growth_score_cty_grade", "category", "狀態"],
  ["st_pop_growth_score_typ_grade", "category", "狀態"], ["st_pir_std_score_grade", "category", "狀態"], ["st_pir_std_score_cty_grade", "category", "狀態"],
  ["st_pir_std_score_typ_grade", "category", "狀態"], ["st_shelter_indoor_per100_score_grade", "category", "狀態"],
  ["st_shelter_indoor_per100_score_cty_grade", "category", "狀態"], ["st_shelter_indoor_per100_score_typ_grade", "category", "狀態"],
  ["st_care_beds_per100", "town_value", "狀態"], ["st_care_beds_nbr_per100", "town_value", "狀態"], ["st_care_beds", "town_value", "狀態"],
  ["st_transit_share", "town_value", "狀態"], ["st_transit_any_share", "town_value", "狀態"], ["st_transit_low_registry", "flag", "狀態"],
  ["st_transit_share_score", "score", "狀態"], ["st_transit_share_score_cty", "score", "狀態"], ["st_transit_share_score_typ", "score", "狀態"],
  ["st_transit_share_score_grade", "category", "狀態"], ["st_transit_share_score_cty_grade", "category", "狀態"],
  ["st_transit_share_score_typ_grade", "category", "狀態"], ["transit_level", "category", "交通"], ["commute_out", "town_value", "交通"],
  ["unused_housing", "town_value", "地價"], ["gfr", "town_value", "人口"], ["solo_hh", "town_value", "人口"], ["kwh_hh", "town_value", "資源"],
  ["crop_top", "category", "產業"], ["crop_top_share", "town_value", "產業"], ["debris_red", "town_value", "災害"], ["night_vs_reg", "town_value", "人口"],
  ["weekend_ratio", "town_value", "觀光文化"], ["smr", "town_value", "人口"], ["complaint_top", "category", "狀態"], ["complaint_top_share", "town_value", "狀態"],
];
const LIST: TerritoryAttribute[] = KEYS_20261215.map(([key, kind, group]) => ({ key, kind, group, label: key, tag: group }));
const names = { resource: "土地組成", forest: "森林", farm: "農地", lake: "水域" };

describe("屬性性質：每個列在面板上的屬性都明確登記", () => {
  it("20261215 版的每個列出屬性都在 ATTR_NATURE（不靠預設規則猜），ATTR_NATURE 也沒有檔案裡不存在的 key", () => {
    const listed = LIST.filter(isListed).map((a) => a.key);
    expect(listed.filter((k) => !(k in ATTR_NATURE))).toEqual([]);
    expect(Object.keys(ATTR_NATURE).filter((k) => !listed.includes(k))).toEqual([]);
    expect(listed).not.toContain("score_response_cty");
    expect(listed).not.toContain("score_wealth_typ_grade");
    expect(listed).not.toContain("sale_median_src_res");
    expect(listed).not.toContain("unit_type_src");
  });
  it("強度型是六個分數標籤；組成型是產業大類、森林農地水域、單位類型；旗標只有崩塌擴大；其餘原始量", () => {
    const by = (n: string) => LIST.filter(isListed).filter((a) => natureOf(a) === n).map((a) => a.key).sort();
    expect(by("strength")).toEqual(["score_convenience", "score_prosperity", "score_response", "score_stability", "score_tourism", "score_wealth"]);
    expect(by("flag")).toEqual(["landslide_growing", "st_power_loc_uncertain", "st_transit_low_registry"]);
    for (const k of ["tour_attraction_count", "tour_heritage_count", "tour_lodging_count", "tour_camp_count", "temple_count", "church_count", "tour_access",
      "landslide_hist_ratio", "landslide_114_ratio", "debris_flow_ratio", "flood650_ratio", "flood350_ratio", "fish_ratio", "protected_ratio",
      "accident_count", "accident_per_km2", "fin_count", "fin_access", "edu_count", "edu_access", "factory_count", "factory_access"]) expect(by("raw")).toContain(k);
    expect(by("composition")).toEqual([
      ...("ABCDEFGHIJKLMNOPQRS".split("").map((c) => `biz_div_${c}`)), "biz_top_div", "farm_ratio", "forest_ratio", "lake_ratio", "spec_div", "unit_type",
    ].sort());
    expect(by("raw")).toContain("elev_mean_m");
    expect(by("raw")).toContain("conv_access");
    expect(by("raw")).toContain("vil_elderly_ratio");
    expect(by("raw")).toContain("spec_lq");
    expect(by("raw")).toContain("spec_n");
    expect(natureOf({ key: RESOURCE_COMPOSITION_KEY, kind: "category" })).toBe("composition");
    expect(natureOf({ key: "score_wealth_typ", kind: "score" })).toBe("strength");
  });
});

describe("大類", () => {
  it("11 個大類都有屬性（依檔案 groups 順序，狀態在最後）", () => {
    const order = ["地形", "資源", "人口", "產業", "地價", "生活機能", "交通", "應變", "災害", "觀光文化", "狀態"];
    expect(groupsWithData(LIST, order)).toEqual(order);
  });
  it("災害：安穩度在前，其餘依檔案順序（旗標跟著崩塌比）", () => {
    expect(groupItems(LIST, "災害").main.map((a) => a.key)).toEqual([
      "score_stability", "landslide_hist_ratio", "landslide_114_ratio", "landslide_growing", "debris_flow_ratio", "flood650_ratio", "flood350_ratio", "debris_red",
    ]);
    expect(groupItems(LIST, "觀光文化").main[0]!.key).toBe("score_tourism");
  });
  it("細項清單：強度型在前、組成代表項其次、原始量最後；組成細項掛在代表項底下", () => {
    const list = withCompositionAttrs(LIST, names);
    const ind = groupItems(list, "產業");
    // 特產（spec_div）是產業組成的另一種看法，不另列
    expect(ind.main.map((a) => a.key)).toEqual(["score_prosperity", "biz_top_div", "company_count", "spec_lq", "spec_n", "prosper_access", "factory_count", "factory_access", "crop_top", "crop_top_share"]);
    expect(ind.parts.get("biz_top_div")).toHaveLength(19);
    const res = groupItems(list, "資源");
    expect(res.main.map((a) => a.key)).toEqual([RESOURCE_COMPOSITION_KEY, "fish_ratio", "protected_ratio", "kwh_hh"]);
    expect(res.parts.get(RESOURCE_COMPOSITION_KEY)?.map((a) => a.key)).toEqual(["forest_ratio", "farm_ratio", "lake_ratio"]);
    expect(groupItems(list, "人口").main.map((a) => a.key)).toEqual(["unit_type", "ghsl_pop_2020", "vil_pop_density", "vil_elderly_ratio", "reg_pop", "gfr", "solo_hh", "night_vs_reg", "smr"]);
  });
});

describe("等級三種狀態：S–D／沒有／未涵蓋", () => {
  it("有分數＝等級（以等級欄為準）；分數缺席且等級欄 none＝沒有；兩者都缺＝未涵蓋（不當 D 或 0）", () => {
    expect(gradeStateOf({ score_convenience: 80.9, score_convenience_grade: "A" }, "score_convenience")).toEqual({ state: "grade", grade: "A", score: 80.9 });
    expect(gradeStateOf({ score_convenience: 14.99 }, "score_convenience")).toEqual({ state: "grade", grade: "D", score: 14.99 });
    expect(gradeStateOf({ score_prosperity_grade: "none" }, "score_prosperity")).toEqual({ state: "none" });
    expect(gradeStateOf({}, "score_wealth")).toEqual({ state: "uncovered" });
    // 阿里山鄉（鄉鎮）：財力未涵蓋；同類型應變 43.6 → B
    const alishan = { score_response_typ: 43.6, score_response_typ_grade: "B" };
    expect(gradeStateOf(alishan, "score_wealth_typ").state).toBe("uncovered");
    expect(gradeStateOf(alishan, "score_response_typ")).toMatchObject({ grade: "B" });
  });
  it("地圖：分數的「沒有」看等級欄 none、畫實心灰；未涵蓋斜線排除「沒有」", () => {
    const a: TerritoryAttribute = { key: "score_convenience_typ", label: "便利度", tag: "標籤", kind: "score" };
    expect(noneExpr(a)).toEqual(["==", ["get", "score_convenience_typ_grade"], "none"]);
    expect(uncoveredFilter(a)).toEqual(["all", ["!", ["has", "score_convenience_typ"]], ["!", ["==", ["get", "score_convenience_typ_grade"], "none"]]]);
    const expr = fillColorExpr(a, buildColorScale(a, true), true, "town") as unknown as unknown[];
    expect(expr[0]).toBe("case");
    expect(expr[1]).toEqual(presentExpr(a));
    expect(expr[4]).toBe(noneFill(true));
    expect(expr[5]).toBe(gridBase(true).fill);
  });
  it("產業組成的「沒有」＝公司數有值但沒有最大大類", () => {
    const a: TerritoryAttribute = { key: "biz_top_div", label: "最大產業大類", tag: "產業", kind: "category" };
    expect(noneExpr(a)).toEqual(["all", ["!", ["has", "biz_top_div"]], ["has", "company_count"]]);
  });
});

describe("資源組成（森林、農地、水域取最大）", () => {
  it("三者取最大；皆 0＝none；森林欄缺席＝未涵蓋（三比例可能重疊，合計可超過 1）", () => {
    expect(dominantResource({ forest_ratio: 0.6, farm_ratio: 0.7, lake_ratio: 0 })).toBe("farm_ratio");
    expect(dominantResource({ forest_ratio: 0.9, farm_ratio: 0.9, lake_ratio: 0.1 })).toBe("forest_ratio");
    expect(dominantResource({ forest_ratio: 0, farm_ratio: 0, lake_ratio: 0.2 })).toBe("lake_ratio");
    expect(dominantResource({ forest_ratio: 0, farm_ratio: 0, lake_ratio: 0 })).toBe("none");
    expect(dominantResource({})).toBeNull();
  });
  it("虛擬屬性沿用森林面積比的級別與涵蓋，插在森林面積比前面", () => {
    const list = withCompositionAttrs([{ key: "forest_ratio", label: "森林", tag: "土地", group: "資源", kind: "ratio", levels: ["9", "town"], coverage: "DEM 範圍" }], names);
    expect(list[0]).toMatchObject({ key: RESOURCE_COMPOSITION_KEY, label: "土地組成", group: "資源", levels: ["9", "town"], coverage: "DEM 範圍" });
  });
});

describe("類別色的排序依級別", () => {
  it("鄉鎮用 town 計數、格子模式加總各 res", () => {
    const cats = [{ value: "A", label: "A：甲", count: { "9": 1, "8": 1, town: 50 } }, { value: "B", label: "乙", count: { "9": 100, town: 2 } }];
    expect(normaliseCategories(cats, "town").map((c) => c.value)).toEqual(["A", "B"]);
    expect(normaliseCategories(cats, "grid").map((c) => c.value)).toEqual(["B", "A"]);
    expect(normaliseCategories(cats, "town")[0]!.label).toBe("甲");
  });
});

describe("產業組成兩種看法：特產（預設）／最多的一類", () => {
  it("選中產業組成時，特產看法改用 spec_div 上色；其他屬性、或沒有 spec_div 的舊資料維持原欄", () => {
    expect(industryViewAttr(LIST, "biz_top_div", "spec")).toBe("spec_div");
    expect(industryViewAttr(LIST, "biz_top_div", "top")).toBe("biz_top_div");
    expect(industryViewAttr(LIST, "company_count", "spec")).toBe("company_count");
    expect(industryViewAttr(LIST.filter((a) => a.key !== "spec_div"), "biz_top_div", "spec")).toBe("biz_top_div");
    expect(industryViewAttr(LIST, null, "spec")).toBeNull();
  });
  it("沒有特產（spec_div null）且公司數有值＝「沒有」實心灰，不畫成某一類；公司數也缺＝未涵蓋", () => {
    const a: TerritoryAttribute = { key: "spec_div", label: "特產", tag: "產業", kind: "category" };
    expect(noneExpr(a)).toEqual(["all", ["!", ["has", "spec_div"]], ["has", "company_count"]]);
    expect(uncoveredFilter(a)).toEqual(["all", ["!", ["has", "spec_div"]], ["!", ["all", ["!", ["has", "spec_div"]], ["has", "company_count"]]]]);
  });
  it("兩種看法同一套組色：19 大類併成 8 組，同一大類兩張圖同色，沒有「其他」", () => {
    const cats = (rows: [string, number][]) => rows.map(([value, town]) => ({ value, label: `${value}：類${value}`, count: { town } }));
    const list = withCompositionAttrs([
      { key: "forest_ratio", label: "森林", tag: "土地", group: "資源", kind: "ratio" },
      { key: "biz_top_div", label: "最大", tag: "產業", group: "產業", kind: "category", categories: cats([["G", 300], ["C", 50], ["D", 0]]) },
      { key: "spec_div", label: "特產", tag: "產業", group: "產業", kind: "category", categories: cats([["G", 10], ["J", 60], ["D", 40]]) },
    ], names);
    for (const isDark of [true, false]) {
      const top = buildColorScale(list.find((a) => a.key === "biz_top_div")!, isDark, "town");
      const spec = buildColorScale(list.find((a) => a.key === "spec_div")!, isDark, "town");
      if (top.type !== "categories" || spec.type !== "categories") throw new Error("categories expected");
      // 19 類全部有顏色（計數 0 或資料沒列的類別也有），兩種看法完全一致
      expect(top.entries.map((e) => e.value).sort()).toEqual(INDUSTRY_CODES);
      expect(top.entries.map((e) => [e.value, e.color])).toEqual(spec.entries.map((e) => [e.value, e.color]));
      // 圖例列 8 組，依規範類別色順序；同組同色、不同組不同色
      expect(top.groups?.map((g) => g.id)).toEqual(INDUSTRY_GROUPS.map((g) => g.id));
      expect(top.groups?.map((g) => g.color)).toEqual(INDUSTRY_GROUPS.map((_, i) => categoricalColor(i, isDark)));
      const colorOf = (code: string) => top.entries.find((e) => e.value === code)!.color;
      expect(colorOf("J")).toBe(colorOf("N"));
      expect(colorOf("A")).not.toBe(colorOf("C"));
      // 組色不用灰：灰只給「沒有」（noneFill）與斜線「未涵蓋」
      for (const e of top.entries) expect([categoricalNeutral(isDark), noneFill(isDark)]).not.toContain(e.color);
      expect(spec.entries.find((e) => e.value === "J")!.label).toBe("類J");
    }
  });
  it("地圖 match 對 19 類都給組色，對不到才落到 fallback", () => {
    const a: TerritoryAttribute = { key: "spec_div", label: "特產", tag: "產業", kind: "category", categories: [] };
    const scale = buildColorScale(a, true, "town");
    const flat = JSON.stringify(fillColorExpr(a, scale, true, "town"));
    for (const code of INDUSTRY_CODES) expect(flat).toContain(`"${code}"`);
  });
});

describe("產業 8 組對照（站主 2026-11-29）", () => {
  it("19 個大類 A–S 每一類恰好屬於一組，共 8 組", () => {
    const all = INDUSTRY_GROUPS.flatMap((g) => [...g.codes]);
    expect(INDUSTRY_GROUPS).toHaveLength(8);
    expect([...all].sort()).toEqual(INDUSTRY_CODES);
    expect(new Set(all).size).toBe(19);
    for (const c of INDUSTRY_CODES) expect(industryGroupOf(c)).not.toBeNull();
    expect(industryGroupOf("Z")).toBeNull();
  });
  it("分組內容照站主拍板", () => {
    expect(Object.fromEntries(INDUSTRY_GROUPS.map((g) => [g.id, [...g.codes]]))).toEqual({
      primary: ["A", "B"], manufacturing: ["C"], utilities: ["D", "E"], construction: ["F", "L"],
      commerce: ["G", "H"], leisure: ["I", "R"], knowledge: ["J", "K", "M", "N"], public: ["O", "P", "Q", "S"],
    });
  });
});

describe("特產倍數（spec_lq）不是 0–1 占比", () => {
  it("unit 倍的 ratio：不換成百分比、依分位數切而不是 0–1 等距", () => {
    const lq: TerritoryAttribute = { key: "spec_lq", label: "特產的區位商數", tag: "產業", kind: "ratio", unit: "倍（對全台）",
      stats: { town: { min: 1.01, max: 30, p20: 1.5, p40: 2, p60: 3, p80: 5 } } };
    expect(isFraction(lq)).toBe(false);
    expect(formatAttrValue(lq, 2.56, (n, o) => n.toFixed(o?.maximumFractionDigits ?? 0))).toBe("2.56 倍");
    const s = buildColorScale(lq, true, "town");
    if (s.type !== "steps") throw new Error("steps expected");
    expect(s.breaksByRes.town).toEqual([1.5, 2, 3, 5]);
    expect(isFraction({ ...lq, unit: "" })).toBe(true);
  });
});

describe("20261130 新 kind：flag、density", () => {
  const fmt = (n: number, o?: Intl.NumberFormatOptions) => n.toFixed(o?.maximumFractionDigits ?? 0);
  it("flag：兩色類別（1、0），null 維持未涵蓋；原始值顯示是／否", () => {
    const a: TerritoryAttribute = { key: "landslide_growing", label: "近十年崩塌面積擴大", tag: "災害", group: "災害", kind: "flag", categories: null };
    const s = buildColorScale(a, true);
    if (s.type !== "categories") throw new Error("categories expected");
    expect(s.entries.map((e) => e.value)).toEqual(["1", "0"]);
    expect(s.entries[0]!.color).not.toBe(s.entries[1]!.color);
    expect(noneExpr(a)).toBeNull();
    expect(uncoveredFilter(a)).toEqual(["!", ["has", "landslide_growing"]]);
    expect(formatAttrValue(a, 1, fmt, { yes: "是", no: "否" })).toBe("是");
    expect(formatAttrValue(a, 0, fmt, { yes: "是", no: "否" })).toBe("否");
    expect(formatAttrValue(a, null, fmt, { yes: "是", no: "否" })).toBeNull();
  });
  it("density：分位數分界取整數（0.84→1、3.3→3）；零值極多時零值一階＋整數對數分級", () => {
    const a: TerritoryAttribute = { key: "accident_per_km2", label: "事故密度", tag: "交通", group: "交通", kind: "density", unit: "件/km²",
      stats: { town: { min: 0, p20: 0.84, p40: 3.326, p60: 11.462, p80: 31.182, max: 737.88 }, "9": { min: 0, p20: 0, p40: 0, p60: 0, p80: 0, p95: 32.06, max: 16264.73 } } };
    const s = buildColorScale(a, true, "town");
    if (s.type !== "steps") throw new Error("steps expected");
    expect(s.breaksByRes.town).toEqual([1, 3, 11, 31]);
    expect(s.zeroSplitRes).toContain(9);
    expect(s.breaksByRes[9]!.every((b) => b === 1 || Number.isInteger(b))).toBe(true);
  });
  it("原始量的面積比（崩塌、淹水）用 stats 分界，不用 0–100% 等距；組成細項（森林）維持等距", () => {
    const hazard: TerritoryAttribute = { key: "landslide_hist_ratio", label: "崩塌比", tag: "災害", group: "災害", kind: "ratio", unit: "0–1",
      stats: { town: { min: 0, p20: 0, p40: 0, p60: 0.00008, p80: 0.00214, p95: 0.0288, max: 0.124 } } };
    const s = buildColorScale(hazard, true, "town");
    if (s.type !== "steps") throw new Error("steps expected");
    expect(s.breaksByRes.town!.every((b) => b < 0.124)).toBe(true);
    expect(s.breaksByRes.town).not.toEqual([0.2, 0.4, 0.6, 0.8]);
    const forest = buildColorScale({ key: "forest_ratio", label: "森林", tag: "資源", kind: "ratio", unit: "0–1" }, true);
    if (forest.type !== "steps") throw new Error("steps expected");
    expect(forest.breaksByRes.town).toEqual([0.2, 0.4, 0.6, 0.8]);
  });
});

describe("TERR-3：英日文介面的屬性名與單位", () => {
  const fmt = (n: number, o?: Intl.NumberFormatOptions) => n.toFixed(o?.maximumFractionDigits ?? 0);
  it("名稱讀 name_en／name_ja，短名拿掉村里值尾巴與產業「firms／の会社数」", () => {
    const v: TerritoryAttribute = { key: "vil_pop_density", label: "村里人口密度（村里值）", tag: "人口", kind: "village_value", unit: "人/km²",
      name_en: "Village population density (village value)", name_ja: "里の人口密度（里単位の値）", unit_en: "people/km²", unit_ja: "人/km²" };
    expect(attrShortName(v)).toBe("村里人口密度");
    expect(attrShortName(v, "en")).toBe("Village population density");
    expect(attrShortName(v, "ja")).toBe("里の人口密度");
    expect(displayUnit(v, "en")).toBe("people/km²");
    const c: TerritoryAttribute = { key: "biz_div_C", label: "製造業家數", tag: "產業", kind: "count", name_en: "Manufacturing firms", name_ja: "製造業の会社数" };
    expect([attrShortName(c), attrShortName(c, "en"), attrShortName(c, "ja")]).toEqual(["製造業", "Manufacturing", "製造業"]);
    // 不是產業 19 類的「…firms」不拿掉
    expect(attrShortName({ key: "company_count", label: "公司登記家數", tag: "產業", kind: "count", name_en: "Registered firms" }, "en")).toBe("Registered firms");
  });
  it("單位：英文括號換算說明拿掉；公尺≥1000 換公里（英文 km），判斷用原始 unit；倍數仍不是百分比", () => {
    const price: TerritoryAttribute = { key: "sale_unit_price_median", label: "房價", tag: "地價", kind: "median", unit: "元/㎡（×3.3058＝元/坪）",
      unit_en: "TWD/m² (×3.3058 = TWD/ping)", unit_ja: "台湾ドル/㎡（×3.3058＝台湾ドル/坪）" };
    expect(displayUnit(price)).toBe("元/㎡");
    expect(displayUnit(price, "en")).toBe("TWD/m²");
    expect(displayUnit(price, "ja")).toBe("台湾ドル/㎡");
    const d: TerritoryAttribute = { key: "fire_dist_m", label: "消防距離", tag: "應變", kind: "distance", unit: "m", unit_en: "m", unit_ja: "m" };
    expect(formatAttrValue(d, 1500, fmt)).toBe("1.5 公里");
    expect(formatAttrValue(d, 1500, fmt, { lang: "en" })).toBe("1.5 km");
    expect(formatAttrValue(d, 320, fmt, { lang: "en" })).toBe("320 m");
    const lq: TerritoryAttribute = { key: "spec_lq", label: "特產的區位商數", tag: "產業", kind: "ratio", unit: "倍（對全台）", unit_en: "× national average" };
    expect(isFraction(lq)).toBe(false);
    expect(formatAttrValue(lq, 2.5, fmt, { lang: "en" })).toBe("2.50 × national average");
  });
});

describe("六個分數標籤", () => {
  it("雷達軸順序：相鄰語意相近（應變→便利→繁榮→財力→觀光→安穩）", () => {
    expect([...SCORE_KEYS]).toEqual(["score_response", "score_convenience", "score_prosperity", "score_wealth", "score_tourism", "score_stability"]);
    for (const k of SCORE_KEYS) expect(isScoreKey(k)).toBe(true);
    expect(isScoreKey("score_stability_cty")).toBe(true);
  });
  it("土地安穩度沒有「沒有」等級：分數缺席＝未涵蓋（澎湖金門連江、蘭嶼綠島小琉球）", () => {
    expect(gradeStateOf({}, "score_stability")).toEqual({ state: "uncovered" });
    expect(gradeStateOf({ score_stability: 16.7, score_stability_grade: "C" }, "score_stability")).toEqual({ state: "grade", grade: "C", score: 16.7 });
  });
});

describe("20261201 狀態大類：鄉鎮值、固定級距、方向相反的等級", () => {
  const fmt = (n: number, o?: Intl.NumberFormatOptions) => n.toFixed(o?.maximumFractionDigits ?? 0);
  const LV = ["9", "8", "7", "town", "village"];
  const st = (key: string, extra: Partial<TerritoryAttribute>): TerritoryAttribute =>
    ({ key, label: key, tag: "狀態", group: "狀態", kind: "town_value", value_level: "town", levels: LV, ...extra });
  const pop = st("st_pop_growth", { unit: "比例（0.05＝+5%）", unit_en: "share (0.05 = +5%)", format: "percent", scale: "diverging", center: 0, higher_is: "better",
    breaks: [-0.1, -0.06, -0.03, 0.03, 0.06, 0.1], graded: true, score_keys: ["st_pop_growth_score", "st_pop_growth_score_cty", "st_pop_growth_score_typ"] });
  const pir = st("st_pir_std", { unit: "年", unit_en: "years", format: "number", scale: "sequential", higher_is: "worse", breaks: [6, 9, 12, 15, 20, 30], graded: true,
    score_keys: ["st_pir_std_score", "st_pir_std_score_cty", "st_pir_std_score_typ"] });
  const jobs = st("st_jobs_ratio", { unit: "倍", unit_en: "×", format: "number", scale: "diverging", center: 1, higher_is: "neutral", breaks: [0.35, 0.7, 1.0, 1.5], graded: false });
  const shelter = st("st_shelter_indoor_per100", { unit: "人／百人", format: "number", scale: "sequential", higher_is: "better", breaks: [2, 5, 10, 20, 40], graded: true,
    score_keys: ["st_shelter_indoor_per100_score", "st_shelter_indoor_per100_score_cty", "st_shelter_indoor_per100_score_typ"] });
  const power = st("st_power_ratio", { unit: "倍", unit_en: "×", format: "number", scale: "diverging", center: 1, higher_is: "neutral", breaks: [0.01, 0.1, 0.5, 1.0, 2.0, 10.0], graded: false });
  const mains = [pop, pir, jobs, shelter, power];

  it("面板：七個主屬性依檔案順序（20261215 起後面接兩個公害陳情屬性）；輔助數字掛在主屬性底下；分數、等級、來源層級不列", () => {
    const g = groupItems(LIST, "狀態");
    expect(g.main.map((a) => a.key)).toEqual(["st_pop_growth", "st_pir_std", "st_jobs_ratio", "st_shelter_indoor_per100", "st_power_ratio", "st_care_beds_per100", "st_transit_share", "complaint_top", "complaint_top_share"]);
    expect(g.parts.get("st_care_beds_per100")?.map((a) => a.key)).toEqual(["st_care_beds_nbr_per100", "st_care_beds"]);
    expect(g.parts.get("st_transit_share")?.map((a) => a.key)).toEqual(["st_transit_any_share", "st_transit_low_registry"]);
    expect(g.parts.get("st_pop_growth")?.map((a) => a.key)).toEqual(["st_natural_inc_permille", "st_social_inc_permille", "st_aging_index"]);
    expect(g.parts.get("st_power_ratio")?.map((a) => a.key)).toEqual(["st_power_net", "st_power_gen", "st_power_cons", "st_power_loc_uncertain"]);
    const listed = LIST.filter(isListed).map((a) => a.key);
    for (const k of ["st_pop_growth_score", "st_pir_std_score_cty", "st_pir_std_score_grade", "st_pir_price_src", "st_rent_src", "st_power_ratio_src"]) expect(listed).not.toContain(k);
    // 不上雷達：六軸不變、狀態分數不是標籤分數
    expect(SCORE_KEYS).toHaveLength(6);
    expect(isScoreKey("st_pop_growth_score")).toBe(false);
  });

  it("鄉鎮值小標看 value_level 不看 kind；格子、村里標「鄉鎮值」、鄉鎮卡不標；電力在新竹市、嘉義市各區三種卡都標「全市的值」", () => {
    expect(isTownValue({ value_level: "town" })).toBe(true);
    expect(isTownValue({})).toBe(false);
    // 分數欄 kind＝score，但也是鄉鎮值
    expect(townValueTag({ key: "st_pop_growth_score", value_level: "town" }, "grid", {})).toBe("town");
    expect(townValueTag(pop, "grid", {})).toBe("town");
    expect(townValueTag(pop, "village", {})).toBe("town");
    expect(townValueTag(pop, "town", {})).toBeNull();
    const city = { st_power_ratio_src: "city" };
    expect(townValueTag(power, "town", city)).toBe("city");
    expect(townValueTag(power, "grid", city)).toBe("city");
    expect(townValueTag({ key: "st_power_net", value_level: "town" }, "village", city)).toBe("city");
    expect(townValueTag(pop, "grid", city)).toBe("town");
    expect(townValueTag({ key: "vil_pop_density" }, "grid", {})).toBeNull();
  });

  it("res9／8／7＋鄉鎮＋村里才有；res6／5 同 vil_* 提示放大", () => {
    expect(availableAtRes(pop, 9)).toBe(true);
    expect(availableAtRes(pop, "village")).toBe(true);
    expect(availableAtRes(pop, 6)).toBe(false);
    expect(unavailableReason(pop, 5)).toBe("zoomIn");
  });

  it("固定級距：色數剛好 breaks+1（地圖表達式、固定格子、圖例共用），各級同一組切點、不用分位數", () => {
    for (const a of mains) for (const isDark of [true, false]) {
      const s = buildColorScale(a, isDark, "town");
      if (s.type !== "steps") throw new Error("steps expected");
      expect(s.fixed).toBeDefined();
      expect(s.colors).toHaveLength(a.breaks!.length + 1);
      expect(new Set(s.colors).size).toBe(s.colors.length);
      for (const lv of [9, 8, 7, "town", "village"] as const) expect(s.breaksByRes[lv]).toEqual(a.breaks);
      expect(s.breaksByRes[6]).toBeUndefined();
      // step 表達式每一階都有色（不會取到 undefined）
      const expr = JSON.stringify(fillColorExpr(a, s, isDark, "town"));
      expect(expr).not.toContain("null");
      // 固定格子逐格上色：落在切點上歸上一級
      expect(paintCell(a, s, isDark, 9, (k) => (k === a.key ? a.breaks![0]! : null))).toEqual({ state: "value", color: s.colors[1] });
      expect(paintCell(a, s, isDark, 9, () => null)).toEqual({ state: "uncovered" });
    }
  });

  it("雙向：依中心拆兩半；人口增減 −3%～+3% 那一級跨過 0；工作量 3｜2 級、發電÷用電 4｜3 級", () => {
    const p = buildColorScale(pop, true, "town");
    const j = buildColorScale(jobs, true, "town");
    const w = buildColorScale(power, false, "town");
    if (p.type !== "steps" || j.type !== "steps" || w.type !== "steps") throw new Error("steps expected");
    expect(p.fixed).toEqual({ diverging: true, center: 0 });
    expect(pir && buildColorScale(pir, true, "town")).toMatchObject({ fixed: { diverging: false } });
    // 兩端是 PuOr 最深的棕與紫；工作量與人口增減同一組端點色
    expect(j.colors[0]).toBe(p.colors[0]);
    expect(j.colors[4]).toBe(p.colors[6]);
    // 中心兩側最淺：工作量 0.7–1 與 1–1.5 是兩側最淺色，不是同一色
    expect(j.colors[2]).not.toBe(j.colors[3]);
    expect(w.colors).toHaveLength(7);
  });

  it("等級：只有 graded 的有分數欄（全台／縣市內／同類型）；30 坪房子年數少＝S（布袋 S、臺北信義 D）", () => {
    expect(stateScoreField(pir, "nation")).toBe("st_pir_std_score");
    expect(stateScoreField(pir, "county")).toBe("st_pir_std_score_cty");
    expect(stateScoreField(shelter, "type")).toBe("st_shelter_indoor_per100_score_typ");
    expect(stateScoreField(jobs, "nation")).toBeNull();
    expect(stateScoreField(power, "county")).toBeNull();
    expect(gradeStateOf({ st_pir_std: 4.18, st_pir_std_score: 100, st_pir_std_score_grade: "S" }, "st_pir_std_score")).toMatchObject({ grade: "S" });
    expect(gradeStateOf({ st_pir_std: 38.61, st_pir_std_score: 0, st_pir_std_score_grade: "D" }, "st_pir_std_score")).toMatchObject({ grade: "D" });
    // 主值 null＝分數 null：未涵蓋，不是 D
    expect(gradeStateOf({}, "st_shelter_indoor_per100_score")).toEqual({ state: "uncovered" });
  });

  it("數字格式：增減帶正負號百分比、年與每百人 1 位小數、倍數 <1 百分比 ≥1 N 倍、電量億度／萬度；null 不顯示 0", () => {
    expect(formatAttrValue(pop, -0.0983, fmt)).toBe("-9.8%");
    expect(formatAttrValue(pop, 0.0309, fmt)).toBe("+3.1%");
    expect(formatAttrValue(pir, 38.61, fmt)).toBe("38.6 年");
    expect(formatAttrValue(pir, 4.18, fmt, { lang: "en" })).toBe("4.2 years");
    expect(formatAttrValue(shelter, 1.23, fmt)).toBe("1.2 人／百人");
    expect(formatAttrValue(shelter, 1.23, fmt, { lang: "en" })).toBe("1.2 people");
    expect(formatAttrValue(shelter, 1.23, fmt, { lang: "ja" })).toBe("1.2 人");
    const share = st("complaint_top_share", { unit: "%", unit_en: "%", unit_ja: "%", format: "number" });
    for (const lang of ["zh-TW", "en", "ja"] as const) expect(formatAttrValue(share, 30.5, fmt, { lang })).toBe("30.5%");
    expect(formatAttrValue(power, 28.6755, fmt)).toBe("29 倍");
    expect(formatAttrValue(jobs, 1.563, fmt)).toBe("1.6 倍");
    expect(formatAttrValue(jobs, 1.563, fmt, { lang: "en" })).toBe("1.6×");
    expect(formatAttrValue(jobs, 0.467, fmt)).toBe("47%");
    expect(formatAttrValue(power, 0, fmt)).toBe("0%");
    const net = st("st_power_net", { unit: "萬度" });
    expect(formatAttrValue(net, 3502187.1, fmt)).toBe("+350 億度");
    expect(formatAttrValue(net, -990.1, fmt)).toBe("-990 萬度");
    expect(formatAttrValue(net, -154687.5, fmt, { lang: "en" })).toBe("-1547 GWh");
    expect(formatAttrValue(st("st_power_gen", { unit: "萬度" }), 50000, fmt, { lang: "ja" })).toBe("5.0 億kWh");
    expect(formatAttrValue(st("st_natural_inc_permille", { unit: "‰" }), 3.21, fmt)).toBe("+3.2‰");
    for (const a of mains) expect(formatAttrValue(a, null, fmt)).toBeNull();
    // 英文金額不寫成「1234 10,000 TWD」
    expect(formatAttrValue(st("st_prod_per_worker", { unit: "萬元", unit_en: "10,000 TWD" }), 1234, fmt, { lang: "en" })).toBe("NT$12M");
    expect(formatAttrValue(st("st_prod_per_worker", { unit: "萬元", unit_ja: "万台湾ドル" }), 1234, fmt, { lang: "ja" })).toBe("1234 万台湾ドル");
    expect(formatAttrValue(st("st_income_median_kntd", { unit: "千元", unit_en: "thousand TWD" }), 623, fmt, { lang: "en" })).toBe("NT$623k");
    // 百分比不再掛「比例／share」單位
    expect(displayUnit(pop, "en")).toBe("");
    expect(displayUnit(pop)).toBe("");
  });
});

describe("20261214：老人照顧量能、公共運輸服務、transit_level", () => {
  const fmt = (n: number, o?: Intl.NumberFormatOptions) => n.toFixed(o?.maximumFractionDigits ?? 0);
  const LV = ["9", "8", "7", "town", "village"];
  const st = (key: string, extra: Partial<TerritoryAttribute>): TerritoryAttribute =>
    ({ key, label: key, tag: "狀態", group: "狀態", kind: "town_value", value_level: "town", levels: LV, ...extra });
  const care = st("st_care_beds_per100", { unit: "床／百位 65 歲以上老人", format: "number", scale: "sequential", higher_is: "neutral", breaks: [0.01, 1, 2, 3, 5, 8], graded: false });
  const transit = st("st_transit_share", { unit: "0–1", format: "percent", scale: "sequential", higher_is: "better", breaks: [0.2, 0.4, 0.6, 0.8, 0.95], graded: true,
    score_keys: ["st_transit_share_score", "st_transit_share_score_cty", "st_transit_share_score_typ"] });
  const level: TerritoryAttribute = { key: "transit_level", label: "transit", tag: "交通", group: "交通", kind: "category", levels: ["9", "8"],
    categories: [{ value: "none", label: "x", count: { "9": 3, "8": 3 } }, { value: "lo", label: "x", count: { "9": 2, "8": 2 } }, { value: "hi", label: "x", count: { "9": 1, "8": 1 } }, { value: "unk", label: "x", count: { "9": 1, "8": 1 } }] };

  it("照顧床位：0 床自成最低一級，無等級、不評好壞；null＝未涵蓋不是 0", () => {
    expect(stateScoreField(care, "nation")).toBeNull();
    const s = buildColorScale(care, true, "town");
    if (s.type !== "steps") throw new Error("steps expected");
    expect(s.colors).toHaveLength(7);
    expect(paintCell(care, s, true, 9, (k) => (k === care.key ? 0 : null))).toEqual({ state: "value", color: s.colors[0] });
    expect(paintCell(care, s, true, 9, (k) => (k === care.key ? 0.5 : null))).toEqual({ state: "value", color: s.colors[1] });
    expect(paintCell(care, s, true, 9, () => null)).toEqual({ state: "uncovered" });
    expect(formatAttrValue(care, 6.04, fmt, { lang: "zh-TW" })).toBe("6.0 床");
  });

  it("公共運輸服務：比例顯示 ×100 加 %，有三種範圍的分數；0＝真的 0、null＝未涵蓋", () => {
    expect(formatAttrValue(transit, 0.5324, fmt)).toBe("53.2%");
    expect(formatAttrValue(transit, 0, fmt)).toBe("0.0%");
    expect(stateScoreField(transit, "county")).toBe("st_transit_share_score_cty");
    const s = buildColorScale(transit, false, "town");
    if (s.type !== "steps") throw new Error("steps expected");
    expect(paintCell(transit, s, false, 8, (k) => (k === transit.key ? 0 : null))).toEqual({ state: "value", color: s.colors[0] });
    expect(paintCell(transit, s, false, 8, () => null)).toEqual({ state: "uncovered" });
  });

  it("transit_level：固定順序 hi／lo／none，none 實心灰；unk 當未涵蓋（斜線），不是 none", () => {
    const s = buildColorScale(level, true, 9 as never);
    if (s.type !== "categories") throw new Error("categories expected");
    expect(s.entries.map((e) => e.value)).toEqual(["hi", "lo", "none"]);
    expect(s.entries[2]!.color).toBe(noneFill(true));
    const get = (v: string | null) => (k: string) => (k === "transit_level" ? v : null);
    expect(paintCell(level, s, true, 9, get("hi"))).toEqual({ state: "value", color: s.entries[0]!.color });
    expect(paintCell(level, s, true, 9, get("none"))).toEqual({ state: "value", color: noneFill(true) });
    expect(paintCell(level, s, true, 9, get("unk"))).toEqual({ state: "uncovered" });
    expect(paintCell(level, s, true, 9, get(null))).toEqual({ state: "uncovered" });
    // 地圖：unk 不算有值，落到斜線層
    expect(JSON.stringify(presentExpr(level))).toContain('"unk"');
    expect(JSON.stringify(uncoveredFilter(level))).toContain('"unk"');
    expect(availableAtRes(level, 9)).toBe(true);
    expect(availableAtRes(level, 7)).toBe(false);
  });
});
