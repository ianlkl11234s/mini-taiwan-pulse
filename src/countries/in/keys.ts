/** 印度規格驅動資料層 key（SSOT：types／registry／測試共用，不放其他相依）。第 0–4 波，全部走規格引擎。 */
export const IN_DATA_KEYS = [
  "inAdminBoundaries",
  "inPopulation",
  "inPopulationDistrict",
  "inStations",
  "inRailways",
  "inUrbanRail",
  "inBusStops",
  "inMajorRoads",
  "inAirports",
  "inPowerPlants",
  "inPowerGrid",
  "inFuelStations",
  "inOilGas",
  "inPlaces",
  "inSubdistricts",
  "inBuiltSurface",
  "inPoverty",
  "inConstituencies",
  "inBridges",
  "inTunnels",
  "inTrafficSignals",
  "inParking",
  "inRoadFacilities",
  "inTollPlazas",
  "inIndustrial",
  "inMaritime",
  "inGroundwater",
  "inRivers",
  "inWatersheds",
  "inWaterFacilities",
  "inDams",
  "inEarthquakes",
] as const;
export type InDataKey = (typeof IN_DATA_KEYS)[number];

/** 印度 raster 2 層（PNG PMTiles，無 feature 屬性與 popup）：地形（山體陰影＋色別標高）、崩塌敏感度。 */
export const IN_RASTER_KEYS = ["inTerrain", "inLandslide"] as const;
export type InRasterKey = (typeof IN_RASTER_KEYS)[number];

export type InLayerKey = InDataKey | InRasterKey;
