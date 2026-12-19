// 台灣統計：其他能源（台電購入再生能源、同意備案核准、天然氣供氣與普及、加油站銷量、桶裝瓦斯均價、路燈用電；27 個選項）（2026-12-19）。
// 交付 JSON 由 scripts/statistics/build_roadmap_batch2_statistics_recipes.py --family twEnergy1（先跑 stage_tw_energy_handoff.py）
// 從 analytics 的 release bundle 產生；首屏只帶去掉 `delivery` 收據的派生目錄。
import catalogJson from "./twEnergyStatisticsRecipes.catalog.json";
import type { AtlasRecipeDocument } from "./atlasStatisticsTypes";

export const TW_ENERGY_ENABLED_STATISTICS_KEYS = [
  "statsTpRenewableSolarKwh", "statsTpRenewableWindKwh", "statsTpRenewableSolarKw",
  "statsTpRenewableWindKw", "statsWindApprovedKw", "statsRenewableApprovedCumBiomassKw",
  "statsRenewableApprovedCumWasteKw", "statsRenewableApprovedCumSmallHydroKw", "statsRenewableApprovedCumGeothermalKw",
  "statsSolarApprovedCases", "statsSolarApprovedKw", "statsGasTownshipCustomers",
  "statsGasTownshipShare", "statsGasCountyHouseholds", "statsGasCountyScope",
  "statsFuelStationGasolineSales", "statsFuelStationDieselSales", "statsFuelStationGasolinePerStation",
  "statsFuelStationDieselPerStation", "statsLpg20kgPrice", "statsStreetlightFlatKwh",
  "statsStreetlightMeteredKwh", "statsStreetlightLedKwh", "statsStreetlightFlatPer1000",
  "statsStreetlightMeteredPer1000", "statsStreetlightLedPer1000", "statsStreetlightLedShare",
] as const;
export type TwEnergyStatisticsLayerKey = typeof TW_ENERGY_ENABLED_STATISTICS_KEYS[number];

export const TW_ENERGY_STATISTICS_DOCUMENT = catalogJson as unknown as AtlasRecipeDocument;
