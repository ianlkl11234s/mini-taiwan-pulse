// 領土格缺口補資料統計（2026-12-01）：國土利用現況調查（公園綠地廣場面積／每人面積、一級用地面積）、
// 健保第五、六類身分的身心障礙者（人數、每千人）、NCC 行動通信基地臺執照數，共 6 層，皆為鄉鎮市區層級。
// 交付 JSON 由 scripts/statistics/build_roadmap_batch2_statistics_recipes.py --family twGapfill 從 analytics
// docs/handoff/tw-gapfill-statistics-recipes.json 與 release bundle 產生；首屏只帶去掉 `delivery` 收據的派生目錄。
import catalogJson from "./twGapfillStatisticsRecipes.catalog.json";
import type { AtlasRecipeDocument } from "./atlasStatisticsTypes";

export const TW_GAPFILL_ENABLED_STATISTICS_KEYS = [
  "statsParkGreenspaceAreaTownship", "statsParkGreenspacePerResidentTownship", "statsLandUseClassAreaTownship",
  "statsNhiDisabledInsuredTownship", "statsNhiDisabledInsuredPer1000Township",
  "statsMobileBaseStationLicencesTownship",
] as const;
export type TwGapfillStatisticsLayerKey = typeof TW_GAPFILL_ENABLED_STATISTICS_KEYS[number];

export const TW_GAPFILL_STATISTICS_DOCUMENT = catalogJson as unknown as AtlasRecipeDocument;
