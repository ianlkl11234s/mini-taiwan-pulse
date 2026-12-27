/** 寮國規格驅動資料層 key（SSOT：types／registry／測試共用，不放其他相依）。第 0–7 波，全部走規格引擎。 */
export const LA_DATA_KEYS = [
  "laAdminBoundaries", "laBuildings", "laVillages",
  "laPopulation", "laVillageCensus", "laEthnicGreg", "laEthnolinguistic", "laPoverty",
  "laAirports", "laRoads", "laStations", "laBridgesTunnels", "laRailways",
  "laFuel", "laPowerOsm", "laPowerPlants", "laTransmission",
  "laProtectedAreas", "laSpeciesGrid", "laForest", "laTracks", "laSoil", "laLivestock",
  "laDams", "laWaterways", "laEarthquakes", "laFlood", "laHealth", "laCovid",
  "laCulture", "laSchools", "laFinance", "laReligion", "laPostTelecom", "laNatureSpots", "laStayEat",
  "laMining", "laSez", "laMarkets", "laEmissions", "laWeather",
] as const;
export type LaDataKey = (typeof LA_DATA_KEYS)[number];

/** raster 層（無 popup）。 */
export const LA_RASTER_KEYS = ["laTerrain"] as const;
export type LaRasterKey = (typeof LA_RASTER_KEYS)[number];

export type LaLayerKey = LaDataKey | LaRasterKey;
