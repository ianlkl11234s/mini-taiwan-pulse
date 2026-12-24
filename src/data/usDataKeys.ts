/** 美國規格驅動資料層 key（SSOT：types／registry／測試共用，不放其他相依）。行政邊界、人口另有專用 hook，不在此表。 */
export const US_DATA_KEYS = [
  // 第 1 波（2026-11-25）：交通、能源
  "usStations", "usRailLines", "usHighways", "usTransportHubs", "usPowerPlants", "usPowerGrid", "usRenewables", "usOilGas", "usStateWells", "usFuelStations",
  // 2026-12-15 補洞
  "usNavAids", "usOceanStations", "usFerryRoutes", "usAmtrakRoutes", "usAirspace",
  // 第 2 波（2026-12-22）
  "usSchools", "usCampuses", "usSchoolDistricts", "usChildcare", "usLongTermCare", "usHospitals", "usHealthCenters", "usHivCare", "usShelters",
  "usPolice", "usCourtsPrisons", "usBorderCrossings", "usPlaceNames", "usUrbanAreas", "usTopoIndex", "usTribalAreas", "usFireStations", "usSnapRetailers",
  // 第 3、4 波（2026-12-22 資料）
  "usBikeshare", "usUasFacilityMap", "usPrimarySecondaryRoads", "usGradeCrossings", "usFatalCrashes", "usBridges", "usFaults", "usTornadoTracks", "usWildfirePerimeters",
  "usWastewater", "usMonitoringStations", "usDams", "usSportsFacilities", "usParks", "usCemeteries", "usBeachStations",
  // 第 5 波（2026-12-22 資料）
  "usLandfills", "usWeatherStations", "usAirQualityStations", "usSuperfundSites", "usNationalForests", "usRoadlessAreas", "usForestRecreationSites", "usForestRoads", "usProtectedAreas", "usCriticalHabitat", "usSpeciesObservations",
  // 第 6～8 波（2026-12-22～24 資料）
  "usOpportunityZones", "usQualifiedTracts", "usHistoricPlaces", "usScenicByways", "usCultureVenues", "usAttractions", "usLodging", "usEnergyStarHotels", "usRestaurants", "usCafesBars", "usPublicServices", "usFinancialPoints", "usAntennaStructures", "usPlacesOfWorship", "usFuneralServices", "usMicroplastics", "usPollutionIncidents", "usCoastalSurveySites", "usMarineProtected", "usCoastalZone", "usArtificialReefs", "usTriManufacturing", "usSlaughterhouses", "usAnimalServices",
] as const;
export type UsDataKey = (typeof US_DATA_KEYS)[number];
