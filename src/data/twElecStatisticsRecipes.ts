// 台灣統計：用電（縣市部門月、機關占比、營業／電力／契約容量／電動車鄉鎮縣市年、村里非營業用電）（2026-12-18）。
// 交付 JSON 由 scripts/statistics/build_roadmap_batch2_statistics_recipes.py --family twElec（先跑 stage_tw_elec_edu_handoff.py）
// 從 analytics 的 release bundle 產生；首屏只帶去掉 `delivery` 收據的派生目錄。
import catalogJson from "./twElecStatisticsRecipes.catalog.json";
import type { AtlasRecipeDocument } from "./atlasStatisticsTypes";

export const TW_ELEC_ENABLED_STATISTICS_KEYS = [
  "statsElecServicesKwhCounty", "statsElecIndustryKwhCounty", "statsElecAgriKwhCounty", "statsElecSectorShareCounty", "statsElecGovShareCounty", "statsCommercialKwhTownship", "statsCommercialKwhCounty", "statsPowerUseKwhTownship", "statsPowerUseKwhCounty", "statsContractCapacityTownship", "statsContractCapacityCounty", "statsEvTariffKwhTownship", "statsEvTariffKwhCounty", "statsElecVillageNonbusinessKwh",
] as const;
export type TwElecStatisticsLayerKey = typeof TW_ELEC_ENABLED_STATISTICS_KEYS[number];

export const TW_ELEC_STATISTICS_DOCUMENT = catalogJson as unknown as AtlasRecipeDocument;
