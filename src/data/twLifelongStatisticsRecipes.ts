// 台灣統計：終身學習（社區大學修課人次［縣市；全年／春季班×人次／每千人］、補習班家數與密度［鄉鎮］）（2026-12-19）。
// 交付 JSON 由 scripts/statistics/build_roadmap_batch2_statistics_recipes.py --family twLifelong1（先跑 stage_tw_schools_lifelong_handoff.py）
// 從 analytics 的 release bundle 產生；首屏只帶去掉 `delivery` 收據的派生目錄。
import catalogJson from "./twLifelongStatisticsRecipes.catalog.json";
import type { AtlasRecipeDocument } from "./atlasStatisticsTypes";

export const TW_LIFELONG_ENABLED_STATISTICS_KEYS = [
  "statsCommunityCollegeEnrolAnnualTotalCounty", "statsCommunityCollegeEnrolAnnualPer1000County", "statsCommunityCollegeEnrolSpringTotalCounty", "statsCommunityCollegeEnrolSpringPer1000County", "statsCramSchoolCountTownship", "statsCramSchoolPer1000Township",
] as const;
export type TwLifelongStatisticsLayerKey = typeof TW_LIFELONG_ENABLED_STATISTICS_KEYS[number];

export const TW_LIFELONG_STATISTICS_DOCUMENT = catalogJson as unknown as AtlasRecipeDocument;
