// 台灣統計：教育程度（戶籍；縣市、鄉鎮、村里大專以上占比與不識字率、性別差、年齡層）（2026-12-18）。
// 交付 JSON 由 scripts/statistics/build_roadmap_batch2_statistics_recipes.py --family twEdu（先跑 stage_tw_elec_edu_handoff.py）
// 從 analytics 的 release bundle 產生；首屏只帶去掉 `delivery` 收據的派生目錄。
import catalogJson from "./twEduStatisticsRecipes.catalog.json";
import type { AtlasRecipeDocument } from "./atlasStatisticsTypes";

export const TW_EDU_ENABLED_STATISTICS_KEYS = [
  "statsDemographicsCountyTertiaryShare", "statsDemographicsTownshipTertiaryShare", "statsDemographicsVillageTertiaryShare", "statsDemographicsCountyIlliteracyRate", "statsDemographicsTownshipIlliteracyRate", "statsDemographicsVillageIlliteracyRate", "statsDemographicsCountyTertiaryGenderGap", "statsDemographicsCountyTertiaryShareByAge",
] as const;
export type TwEduStatisticsLayerKey = typeof TW_EDU_ENABLED_STATISTICS_KEYS[number];

export const TW_EDU_STATISTICS_DOCUMENT = catalogJson as unknown as AtlasRecipeDocument;
