// 台灣統計：交通違規舉發（縣市；總件數、超速、危險駕車新舊定義、2025 違規類別，件數／每千輛／占比）（2026-12-19）。
// 交付 JSON 由 scripts/statistics/build_roadmap_batch2_statistics_recipes.py --family twTraffic（先跑 stage_tw_traffic_enforcement_handoff.py）
// 從 analytics 的 release bundle 產生；首屏只帶去掉 `delivery` 收據的派生目錄。
import catalogJson from "./twTrafficStatisticsRecipes.catalog.json";
import type { AtlasRecipeDocument } from "./atlasStatisticsTypes";

export const TW_TRAFFIC_ENABLED_STATISTICS_KEYS = [
  "statsTrafficTotalCountCounty", "statsTrafficTotalPer1000County", "statsTrafficSpeedingNewCountCounty", "statsTrafficSpeedingNewPer1000County", "statsTrafficSpeedingLegacyCountCounty", "statsTrafficDangerousNewCountCounty", "statsTrafficDangerousNewPer1000County", "statsTrafficDangerousLegacyCountCounty", "statsTrafficCatParkingCountCounty", "statsTrafficCatParkingShareCounty", "statsTrafficCatSpeedingCountCounty", "statsTrafficCatSpeedingShareCounty", "statsTrafficCatDangerousCountCounty", "statsTrafficCatDangerousShareCounty", "statsTrafficCatRedLightCountCounty", "statsTrafficCatRedLightShareCounty", "statsTrafficCatPedestrianCountCounty", "statsTrafficCatPedestrianShareCounty", "statsTrafficCatHelmetCountCounty", "statsTrafficCatHelmetShareCounty", "statsTrafficCatDrunkDrugCountCounty", "statsTrafficCatDrunkDrugShareCounty", "statsTrafficCatLicensePlateCountCounty", "statsTrafficCatLicensePlateShareCounty", "statsTrafficCatRoadRulesCountCounty", "statsTrafficCatRoadRulesShareCounty", "statsTrafficCatSeatbeltPhoneCountCounty", "statsTrafficCatSeatbeltPhoneShareCounty", "statsTrafficCatOtherCountCounty", "statsTrafficCatOtherShareCounty",
] as const;
export type TwTrafficStatisticsLayerKey = typeof TW_TRAFFIC_ENABLED_STATISTICS_KEYS[number];

export const TW_TRAFFIC_STATISTICS_DOCUMENT = catalogJson as unknown as AtlasRecipeDocument;
