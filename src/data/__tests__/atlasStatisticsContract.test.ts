import { beforeAll, describe, expect, it } from "vitest";
import { ensureStatisticsRecipeDetails } from "../statisticsRecipeDetails";
import {
  ATLAS_ENABLED_STATISTICS_KEYS, ATLAS_ENABLED_STATISTICS_RECIPES, ATLAS_STATISTICS_TOGGLE_GROUPS,
  atlasBinaryLegendRows, atlasDefaultDimensions, atlasReleaseOptions, atlasRenderScale, atlasScaleNote, getAtlasRecipe, resolveAtlasRelease, atlasRecipeReleaseOptions,
} from "../atlasStatisticsRecipes";
import { STATISTICS_RECIPES, statisticsRenderRecipe } from "../regionalStatisticsRecipes";
import { statisticsDimensionValueLabel } from "../statisticsLabels";
import { statisticsLinkedSelects } from "../statisticsParamsSpec";
import { getStatisticsDataSourceDefinition } from "../statisticsDataSources";
import { LAYER_MANIFEST } from "../layerManifest";
import type { StatisticsRelease } from "../regionalStatisticsLoader";

// 臺北市局處統計與死因統計的 exact selector 按需載入（statisticsRecipeDetails）；其他 atlas 家族在目錄內。
beforeAll(() => ensureStatisticsRecipeDetails(["taipeiAgency", "mortality"]));

/** 交付白名單轉成「已公開 release」：每個 release_id 一筆（含所有維度組合）。 */
function publishedReleases(key: string): StatisticsRelease[] {
  const recipe = getAtlasRecipe(key)!;
  const seen = new Map<string, StatisticsRelease>();
  for (const option of atlasRecipeReleaseOptions(recipe)) {
    seen.set(option.release_id, {
      release_id: option.release_id, dataset_id: recipe.dataset_id, indicator_id: recipe.indicator_id,
      period_start: option.period_start, period_end: option.period_end, boundary_version: recipe.boundary_version, levels: [recipe.level],
    } as StatisticsRelease);
  }
  return [...seen.values()];
}

describe("atlas 批次統計契約", () => {
  it("522 個 recipe（atlas 66＋治安 36＋臺北市局處 11＋死因 6＋街頭藝人 2＋國有資產 23＋金融據點 11＋金融延伸 10＋英國 22＋南韓 53＋加拿大 24＋愛爾蘭 29＋選舉 66＋開放資料完整度 5＋台灣延伸 B2 9＋台灣延伸 B1 4＋台灣延伸 B4 23＋台灣延伸 B5 4＋村里鄉鎮公司與實價 10＋領土格缺口補資料 6＋用電 14＋教育程度 8＋交通違規舉發 30＋學校與升學 3＋終身學習 6＋其他能源 27＋電信人口 14）、23,871 個 exact selector，key 不重複且都有 manifest 與資料來源卡", () => {
    expect(ATLAS_ENABLED_STATISTICS_KEYS).toHaveLength(522);
    expect(new Set(ATLAS_ENABLED_STATISTICS_KEYS).size).toBe(522);
    expect(ATLAS_ENABLED_STATISTICS_RECIPES.reduce((sum, recipe) => sum + atlasRecipeReleaseOptions(recipe).length, 0)).toBe(23871);
    for (const key of ATLAS_ENABLED_STATISTICS_KEYS) {
      expect(LAYER_MANIFEST[key].legend, key).toBe(key);
      expect(getStatisticsDataSourceDefinition(key)?.datasetIds, key).toEqual([getAtlasRecipe(key)!.dataset_id]);
    }
  });

  it("loader 第一個選項＝最新期別＋layer-plan 預設維度", () => {
    const defaults: Record<string, Record<string, string>> = {
      statsHealthCancerIncidenceAsr: { sex: "all", site: "all_sites" },
      statsHealthImmunizationCompletion: { vaccine: "mmr_1" },
      statsHealthMentalOutpatientPer1000: { disease: "all_mental" },
      statsHealthHospitalAlos: { bed_type: "general_total" },
      statsHealthLowBirthWeightRate: { sex: "all" },
      statsEinvoiceAvgTicket: { industry: "便利商店" },
    };
    for (const recipe of ATLAS_ENABLED_STATISTICS_RECIPES) {
      const first = atlasReleaseOptions(recipe.layer_key, publishedReleases(recipe.layer_key))[0]!;
      const latest = atlasRecipeReleaseOptions(recipe).reduce((max, option) => option.period_end > max ? option.period_end : max, "");
      expect(atlasRecipeReleaseOptions(recipe).find((option) => option.release_id === first.releaseId)!.period_end, recipe.layer_key).toBe(latest);
      // 臺北市局處：option dims 另帶 CDN selector 身分的 roc_year／month（與 industry_code 成對的 industry_name），不是使用者維度。
      const declared = new Set(recipe.dimensions.map((dimension) => dimension.key));
      const extra = Object.keys(first.dimensions).filter((key) => !declared.has(key));
      expect(extra.every((key) => recipe.family === "taipeiAgency" && ["roc_year", "month", "industry_name"].includes(key)), recipe.layer_key).toBe(true);
      expect(Object.fromEntries(Object.entries(first.dimensions).filter(([key]) => declared.has(key))), recipe.layer_key).toEqual(atlasDefaultDimensions(recipe));
      expect(STATISTICS_RECIPES[recipe.layer_key as keyof typeof STATISTICS_RECIPES].dimensions).toEqual(atlasDefaultDimensions(recipe));
      if (defaults[recipe.layer_key]) expect(atlasDefaultDimensions(recipe)).toEqual(defaults[recipe.layer_key]);
    }
  });

  it("拒絕不完整維度與猜測的 release", () => {
    const key = "statsHealthCancerIncidenceAsr";
    const option = atlasRecipeReleaseOptions(getAtlasRecipe(key)!)[0]!;
    const release = { release_id: option.release_id, period_start: option.period_start, period_end: option.period_end };
    expect(resolveAtlasRelease(key, release, option.dimensions)).toEqual({ releaseId: option.release_id, dimensions: option.dimensions });
    expect(resolveAtlasRelease(key, release, { sex: option.dimensions.sex })).toBeNull();
    expect(resolveAtlasRelease(key, { ...release, release_id: "guess" }, option.dimensions)).toBeNull();
  });

  it("連動選單：期別在前，接著 recipe 宣告的維度", () => {
    expect(statisticsLinkedSelects("statsHealthCancerIncidenceAsr").filter((spec) => spec.provider === "statistics").map((spec) => spec.field)).toEqual(["release", "dim:sex", "dim:site"]);
    expect(statisticsLinkedSelects("statsFiscalLocalRevenue").filter((spec) => spec.provider === "statistics").map((spec) => spec.field)).toEqual(["release"]);
    expect(statisticsDimensionValueLabel("site", "lung", "cancer_incidence_county")).toBe("肺、支氣管及氣管");
    expect(statisticsDimensionValueLabel("sex", "all", "cancer_incidence_county")).toBe("全部");
    expect(statisticsDimensionValueLabel("vaccine", "mmr_1", "immunization_coverage_county")).toBe("麻疹腮腺炎德國麻疹混合疫苗第一劑");
  });

  it("二元旗標層（金融服務欠缺鄉鎮）只列兩級，其他層不受影響", () => {
    const flag = getAtlasRecipe("statsFinanceUnderserved")!;
    expect(flag.legend.method).toBe("binary");
    expect(flag.legend.breaks).toEqual([1]);
    expect(flag.legend.binary_labels).toEqual(["不在名單", "列入名單"]);
    expect(flag.legend.notes!.some((note) => note.includes("2 以上"))).toBe(false);
    const render = statisticsRenderRecipe("statsFinanceUnderserved");
    expect(render.breaks).toEqual([1]);
    expect(render.colors).toHaveLength(2);
    expect(render.colors[0]).not.toBe(render.colors[1]);
    expect(atlasBinaryLegendRows(flag, render.colors)).toEqual([
      { color: render.colors[0], label: "不在名單" },
      { color: render.colors[1], label: "列入名單" },
    ]);
    const binaryKeys = ATLAS_ENABLED_STATISTICS_RECIPES.filter((recipe) => recipe.legend.method === "binary").map((recipe) => recipe.layer_key);
    expect(binaryKeys).toEqual(["statsFinanceUnderserved"]);
    const counts = getAtlasRecipe("statsFinanceUnderservedInstitutions")!;
    expect(atlasBinaryLegendRows(counts, statisticsRenderRecipe("statsFinanceUnderservedInstitutions").colors)).toBeNull();
    for (const recipe of ATLAS_ENABLED_STATISTICS_RECIPES.filter((candidate) => candidate.legend.method === "binary")) {
      expect(recipe.legend.breaks, recipe.layer_key).toEqual([1]);
      expect(recipe.legend.binary_labels, recipe.layer_key).toHaveLength(2);
      expect(recipe.legend.by_dimension, recipe.layer_key).toBeNull();
    }
  });

  it("每個會出現的非數值狀態都有圖例文字；門檻嚴格遞增且不是 [0]", () => {
    for (const recipe of ATLAS_ENABLED_STATISTICS_RECIPES) {
      const scales = [recipe.legend.breaks, ...Object.values(recipe.legend.by_dimension ?? {}).map((scale) => scale.breaks)];
      for (const breaks of scales) {
        expect(breaks, recipe.layer_key).not.toEqual([0]);
        // 兩級（只有 1 個門檻）限來源只有少數縣市有值的稀疏選項：陸域風力同意備案（最新期 5 縣市有值；不留空級）
        expect(breaks.length, recipe.layer_key).toBeGreaterThanOrEqual(recipe.legend.method === "binary" || recipe.layer_key === "statsWindApprovedKw" ? 1 : 2);
        expect([...breaks].sort((a, b) => a - b), recipe.layer_key).toEqual(breaks);
        expect(new Set(breaks).size, recipe.layer_key).toBe(breaks.length);
      }
    }
    expect(getAtlasRecipe("statsDebrisFlowAlertStreamsCounty")!.status_labels.not_applicable).toContain("無土石流潛勢溪流");
    expect(getAtlasRecipe("statsCetaceanStrandedCounty")!.status_labels.not_applicable).toContain("非臨海縣市");
    expect(getAtlasRecipe("statsIndigenousReservedLandArea")!.status_labels.not_applicable).toContain("無原住民保留地");
    expect(getAtlasRecipe("statsHealthHospitalAlos")!.status_labels.not_applicable).toContain("無此類病床");
    expect(getAtlasRecipe("statsEinvoiceAvgTicket")!.status_labels.suppressed).toContain("少於 5 家");
  });

  it("社會脆弱度：綜合與暴露量越高越深，三個能力構面反轉；子指標依正負號", () => {
    const direction = (key: string) => getAtlasRecipe(key)!.legend.direction;
    expect(direction("statsSocialVulnerabilityCompositeCounty")).toBe("ascending");
    expect(direction("statsSocialVulnerabilityExposureCounty")).toBe("ascending");
    for (const key of ["statsSocialVulnerabilityMitigationCounty", "statsSocialVulnerabilityResponseCounty", "statsSocialVulnerabilityRecoveryCounty"]) {
      expect(direction(key)).toBe("descending");
      expect(atlasScaleNote(key)).toContain("能力較弱");
      const recipe = statisticsRenderRecipe(key as keyof typeof STATISTICS_RECIPES);
      // 反轉：最低一級（值最小）是最深色
      const ascending = statisticsRenderRecipe("statsSocialVulnerabilityCompositeCounty").colors;
      expect(recipe.colors[0]).toBe(ascending[ascending.length - 1]);
    }
    const sub = "statsSocialVulnerabilitySubindicatorCounty";
    expect(atlasRenderScale(sub, { sub_indicator: "si05" })?.direction).toBe("ascending");
    expect(atlasRenderScale(sub, { sub_indicator: "si11" })?.direction).toBe("descending");
  });

  it("量級不同的維度組合各用一組固定門檻（map 與圖例同一來源）", () => {
    const key = "statsHealthCancerIncidenceAsr";
    expect(statisticsRenderRecipe(key).breaks).toEqual([250, 300, 350, 400]);
    const thyroid = statisticsRenderRecipe(key, undefined, { sex: "all", site: "thyroid" });
    expect(thyroid.breaks).toEqual(atlasRenderScale(key, { sex: "all", site: "thyroid" })!.breaks);
    expect(Math.max(...thyroid.breaks)).toBeLessThan(50);
  });

  it("原始數在群組第一個（群組列只在第一個成員渲染）", () => {
    const group = (key: string) => ATLAS_STATISTICS_TOGGLE_GROUPS.find((candidate) => candidate.key === key)!.options.map((option) => option.key);
    expect(group("atlas:health:tbNewCases")[0]).toBe("statsHealthTbNewCases");
    expect(group("atlas:sports:sportsBudget")).toEqual(["statsSportsBudgetTotal", "statsSportsBudgetPerCapita"]);
    expect(group("atlas:marine:seaTurtleStranded")[0]).toBe("statsSeaTurtleStrandedCounty");
  });
});
