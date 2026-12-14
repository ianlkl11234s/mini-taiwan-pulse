/** 挪威規格驅動資料層 key（SSOT：types／registry／測試共用，不放其他相依）。2026-12-01 第 0、1、3–7 波，全部走規格引擎。 */
export const NO_DATA_KEYS = [
  // 第 0 波：行政邊界；第 1 波：人口、交通、能源、學校、醫療
  "noAdminBoundaries", "noPopulation", "noMajorRoads", "noRailways", "noTransitStops", "noAirports",
  "noHydropower", "noPowerGrid", "noWindPower", "noPetroleum", "noFuelCharging", "noSchools", "noHealthFacilities",
  // 第 3–7 波：保育、災害、水資源、環境、海洋、教育、防災
  "noProtectedAreas", "noGlaciers", "noLandslideEvents", "noMountainHuts", "noContaminatedSites", "noQuickClay",
  "noHydroStations", "noDams", "noWastewaterPlants", "noAquaculture", "noKindergartens", "noShelters",
  // 補洞（2026-12-12）：同概念的次要來源
  "noPorts", "noFairways", "noNavLights", "noOffshoreWindAreas", "noMaritimeBoundaries", "noWaterQualityStations", "noIndustrialSites",
  "noFloodProtection", "noOutdoorAreas", "noSalmonFjords", "noIncomeMedian", "noHousingPrice", "noHousingStarts", "noCentrality",
] as const;
export type NoDataKey = (typeof NO_DATA_KEYS)[number];
