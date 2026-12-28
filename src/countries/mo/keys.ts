/** 澳門規格驅動資料層 key（SSOT：types／registry／測試共用，不放其他相依）。全部站主限定、私人 PMTiles，走規格引擎。 */
export const MO_DATA_KEYS = [
  "moAdminBoundaries", "moBuildings", "moGazetteer", "moPopulation", "moParishExpense",
  "moRoads", "moLrt", "moTransportHubs", "moCarparks", "moTaxiStands",
  "moVehicleOverpass", "moPedestrianOverpass", "moPowerPlants", "moSubstations", "moFuelStations",
  "moLandUse", "moPlanningConditions", "moReclamation", "moIndustrial", "moPostalServices",
  "moToilets", "moFinance", "moWaterSewage", "moWaterLevelStations", "moStormSurgeZones",
  "moShelters", "moSlopes", "moEarthquakes", "moFloodWorks", "moPolice",
  "moFireStations", "moJustice", "moCustomsImmigration", "moHealth", "moElderlyServices",
  "moChildcare", "moSocialServices", "moSchools", "moPublicHousing", "moMarkets",
  "moWeatherStations", "moNoiseStations", "moRecycling", "moWasteFacilities", "moEcoHotels",
  "moSpeciesGrid", "moTreeCover", "moWetlands", "moSoil", "moSports",
  "moParks", "moTrails", "moTrailPavilions", "moCultureFacilities", "moHeritage",
  "moWorldHeritage", "moCemeteries", "moStayEat", "moShops", "moWalkingTour",
  "moCasinos", "moReligion",
] as const;
export type MoDataKey = (typeof MO_DATA_KEYS)[number];

/** raster 層（無 popup）。 */
export const MO_RASTER_KEYS = ["moTerrain"] as const;
export type MoRasterKey = (typeof MO_RASTER_KEYS)[number];

/** 全部 63 個澳門圖層 key（全部站主限定；gis-platform `public.gated_layers` 與 pulse-data `_display_only.yaml` 要同一份）。 */
export const MO_ALL_LAYER_KEYS = [...MO_DATA_KEYS, ...MO_RASTER_KEYS] as const;
export type MoLayerKey = (typeof MO_ALL_LAYER_KEYS)[number];
