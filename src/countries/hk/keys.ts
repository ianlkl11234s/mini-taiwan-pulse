/** 香港規格驅動資料層 key（SSOT：types／registry／測試共用，不放其他相依）。全部站主限定、私人 PMTiles，走規格引擎。 */
export const HK_DATA_KEYS = [
  "hkAdminBoundaries", "hkBuildings", "hkLots", "hkGazetteer", "hkVillages",
  "hkOzpPlanningAreas", "hkDcConstituencies", "hkHarbourLimit", "hkContours", "hkPublicOpenSpace",
  "hkPopulation", "hkEstablishments", "hkBuildingAge", "hkHosTransactions2024", "hkHousingProgramme",
  "hkLandSales", "hkPresaleConsents", "hkPublicHousing", "hkRvdValuation", "hkIndustrialLand",
  "hkRoads", "hkTransitStops", "hkTramFerry", "hkPedestrianFacilities", "hkRoadStructures",
  "hkBorderControl", "hkAirports", "hkCargoWorkingAreas", "hkMeteredParking", "hkTrafficFacilities",
  "hkJunctionBlacksites", "hkPowerPlants", "hkPowerGridOsm", "hkFuelStations", "hkOilStorage",
  "hkBankBranches", "hkPostOffices", "hkFehdFacilities", "hkMarkets", "hkBurialGrounds",
  "hkFuneralFacilities", "hkTemples", "hkDrainage", "hkWaterSupply", "hkSeawallsOsm",
  "hkFloodProneAreas", "hkTyphoonTracks", "hkLandslides", "hkSlopes", "hkFireCalls",
  "hkFireStations", "hkGeology", "hkHillsideWorks", "hkTemporaryShelters", "hkPolice",
  "hkCorrectional", "hkAed", "hkDrugTreatment", "hkHealthFacilities", "hkCareServices",
  "hkElderlyResidential", "hkSocialServiceCentres", "hkSchools", "hkKindergartens", "hkSchoolPremises",
  "hkSchoolNets", "hkAircraftNoise", "hkRaingauges", "hkRecyclingPoints", "hkSewageFacilities",
  "hkShorelineCleanliness", "hkWasteFacilities", "hkBeachWater", "hkArtificialReefs", "hkFishCultureZones",
  "hkNavigation", "hkTideStations", "hkRedTide", "hkCountryParks", "hkPriorityConservation",
  "hkSpeciesGrid", "hkWetlands", "hkWoodland", "hkTrees", "hkFarmland",
  "hkFarms", "hkLivestockFarms", "hkAnimalServices", "hkParks", "hkSportsVenues",
  "hkHikingTrails", "hkTrailFacilities", "hkCultureFacilities", "hkHeritage", "hkCampsites",
  "hkCountryParkAttractions", "hkHotels", "hkDttCoverage",
] as const;
export type HkDataKey = (typeof HK_DATA_KEYS)[number];

/** raster 層（無 popup）。 */
export const HK_RASTER_KEYS = ["hkTerrain"] as const;
export type HkRasterKey = (typeof HK_RASTER_KEYS)[number];

/** 全部香港圖層 key（全部站主限定；gis-platform `public.gated_layers` 與 pulse-data `_display_only.yaml` 要同一份）。 */
export const HK_ALL_LAYER_KEYS = [...HK_DATA_KEYS, ...HK_RASTER_KEYS] as const;
export type HkLayerKey = (typeof HK_ALL_LAYER_KEYS)[number];
