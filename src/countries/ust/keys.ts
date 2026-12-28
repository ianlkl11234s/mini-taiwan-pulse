/** 美國屬地（波多黎各 PR、關島 GU）規格驅動資料層 key（SSOT：types／registry／測試共用，不放其他相依）。行政邊界、人口另有專用 hook，不在此表。 */
export const UST_DATA_KEYS = [
  // 波多黎各第 1 波（2026-11-25）：交通、能源
  "prTransitStops", "prTransportHubs", "prMajorRoads", "prPowerPlants", "prPowerGrid", "prRenewables", "prFuelStations", "prPetroleum",
  // 關島第 1 波（2026-11-25）
  "guTransitStops", "guTransportHubs", "guMajorRoads", "guPowerPlants", "guPowerGrid", "guRenewables", "guFuelStations", "guPetroleum",
  // 第 2–3 波（2026-12-24）
  "prContours", "prBuildings", "prPlaceNames", "prUrbanAreas", "prTopoIndex", "prLegislativeDistricts", "prSchools", "prMedical", "prCareFacilities", "prFireEms", "prShelters", "prPoliceJustice", "prTsunamiWarning", "prUasFacilityMap", "prAllRoads", "prBridges", "prRoadFacilities", "prTrafficVolume", "prFatalCrashes", "prEarthquakes", "prStormEvents", "prHurricaneTracks", "prWildfirePerimeters", "prMarineProtected",
  "guContours", "guBuildings", "guPlaceNames", "guUrbanAreas", "guTopoIndex", "guLegislativeDistricts", "guSchools", "guMedical", "guCareFacilities", "guFireEms", "guPoliceJustice", "guFederalAgencies", "guTsunamiWarning", "guUasFacilityMap", "guAllRoads", "guBridges", "guRoadFacilities", "guEarthquakes", "guWildfirePerimeters", "guChamorroLandTrust", "guLandUseApplications", "guLiquefaction", "guLandslide",
  // 第 4–8 波（2026-12-24）
  "prWastewater", "prMonitoringStations", "prWatersheds", "prWaterServiceAreas", "prDams", "prBeachStations", "prDroughtMonitor", "prWeatherStations", "prAirQualityStations", "prSuperfundSites", "prLandfills", "prRecyclingPoints", "prSportsFacilities", "prParks", "prCemeteries", "prFuneralServices", "prNationalForests", "prForestRecreationSites", "prRoadlessAreas", "prProtectedAreas", "prCriticalHabitat", "prWetlands", "prSpeciesObservations", "prPolicyZones", "prCultureVenues", "prHistoricPlaces", "prAttractions", "prLodging", "prFoodPlaces", "prPlacesOfWorship", "prFinancialPoints", "prPublicServices", "prBroadcastAntennas", "prPollutionIncidents", "prMicroplastics", "prCoastalSurveySites", "prMarineStations", "prTriManufacturing", "prAgriPoints", "prAnimalServices",
  "guWastewater", "guMonitoringStations", "guWaterQualityStations", "guWatersheds", "guWaterServiceAreas", "guDams", "guShoreProtection", "guBeachStations", "guWeatherStations", "guAirportNoise", "guSuperfundSites", "guLandfills", "guSportsFacilities", "guParks", "guCemeteries", "guFuneralServices", "guForestInventoryAreas", "guProtectedAreas", "guCriticalHabitat", "guWetlands", "guSpeciesObservations", "guPolicyZones", "guZoning", "guMilitaryAreas", "guCultureVenues", "guHistoricPlaces", "guAttractions", "guLodging", "guFoodPlaces", "guPlacesOfWorship", "guFinancialPoints", "guPublicServices", "guBroadcastAntennas", "guPollutionIncidents", "guCoastalSurveySites", "guMarineStations", "guTriManufacturing", "guSoilTypes", "guAnimalServices", "guMarineProtected",
] as const;
export type UstDataKey = (typeof UST_DATA_KEYS)[number];

/** 第 2–3 波分級面（專用引擎，規格見 ustMetricLayers.ts）。 */
export const UST_METRIC_KEYS = [
  "prSocioeconomic", "prGovernor2024", "prCrimeStats", "prLandslideSusceptibility", "prRiskIndex", "prFemaHistory", "prCountyBusiness",
  "guSocioeconomic", "guAssessedValue", "guRiskIndex",
] as const;
export type UstMetricKey = (typeof UST_METRIC_KEYS)[number];

/** 行政邊界、人口（專用 hook）。 */
export const UST_AREA_KEYS = ["prAdminBoundaries", "prPopulation", "guAdminBoundaries", "guPopulation"] as const;
export type UstAreaKey = (typeof UST_AREA_KEYS)[number];
