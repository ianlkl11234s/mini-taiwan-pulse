// 美國屬地 Layer Host（2026-11-25 波多黎各、關島第 0–1 波）。比照 hosts/indonesiaHosts.tsx：一個 key 一個 Host；規格驅動層重用 usePhDataLayer。

import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { useGuAdminLayers, useGuPopulationLayers, usePrAdminLayers, usePrPopulationLayers } from "../../hooks/useUstLayers";
import { UST_SPEC_BY_KEY, ustFileGroups } from "../../data/ustDataLayers";
import { UST_METRIC_KEYS, type UstDataKey, type UstMetricKey } from "../../data/ustDataKeys";
import { UST_METRIC_BY_KEY } from "../../data/ustMetricLayers";
import { useUstMetricLayer } from "../../hooks/useUstMetricLayers";
import { bumpHostRender, type LayerHostComponent } from "../layerHostDeps";
import { useKeyOverlayParams } from "../layerParamsAccess";

/** 波多黎各行政邊界：屬地、78 市、901 區。 */
export const PrAdminHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("usePrAdminLayers");
  const p = useKeyOverlayParams("prAdminBoundaries");
  usePrAdminLayers(deps.mapRef, deps.layerVisibility.prAdminBoundaries, p.prAdminBoundariesOpacity ?? 0.85, p.prAdminBoundariesLevelIdx, deps.isDarkTheme);
  return null;
};

/** 關島行政邊界：島界、19 村。 */
export const GuAdminHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useGuAdminLayers");
  const p = useKeyOverlayParams("guAdminBoundaries");
  useGuAdminLayers(deps.mapRef, deps.layerVisibility.guAdminBoundaries, p.guAdminBoundariesOpacity ?? 0.85, p.guAdminBoundariesLevelIdx, deps.isDarkTheme);
  return null;
};

/** 波多黎各人口密度（ACS 2020–2024）：市、區兩層級。 */
export const PrPopulationHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("usePrPopulationLayers");
  const p = useKeyOverlayParams("prPopulation");
  usePrPopulationLayers(deps.mapRef, deps.layerVisibility.prPopulation, p.prPopulationOpacity ?? 0.7, p.prPopulationLevelIdx, deps.isDarkTheme);
  return null;
};

/** 關島人口密度（2020 普查）：村、區塊群兩層級。 */
export const GuPopulationHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useGuPopulationLayers");
  const p = useKeyOverlayParams("guPopulation");
  useGuPopulationLayers(deps.mapRef, deps.layerVisibility.guPopulation, p.guPopulationOpacity ?? 0.7, p.guPopulationLevelIdx, deps.isDarkTheme);
  return null;
};

/** 規格驅動 8×2 層（規格見 data/ustDataLayers.ts）。 */
function makeUstDataHost(key: UstDataKey): LayerHostComponent {
  const spec = UST_SPEC_BY_KEY[key];
  // 合併多支 PMTiles 的層每支各畫一次；份數在模組載入時固定，hook 順序不變
  const groups = ustFileGroups(spec);
  const hookId = `use${key[0]!.toUpperCase()}${key.slice(1)}Layer`;
  const UstDataHost: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId);
    const p = useKeyOverlayParams(key);
    for (const group of groups) usePhDataLayer(deps.mapRef, group, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`]);
    return null;
  };
  return UstDataHost;
}

export const UST_DATA_HOSTS = {
  prTransitStops: makeUstDataHost("prTransitStops"), prTransportHubs: makeUstDataHost("prTransportHubs"), prMajorRoads: makeUstDataHost("prMajorRoads"),
  prPowerPlants: makeUstDataHost("prPowerPlants"), prPowerGrid: makeUstDataHost("prPowerGrid"), prRenewables: makeUstDataHost("prRenewables"),
  prFuelStations: makeUstDataHost("prFuelStations"), prPetroleum: makeUstDataHost("prPetroleum"),
  guTransitStops: makeUstDataHost("guTransitStops"), guTransportHubs: makeUstDataHost("guTransportHubs"), guMajorRoads: makeUstDataHost("guMajorRoads"),
  guPowerPlants: makeUstDataHost("guPowerPlants"), guPowerGrid: makeUstDataHost("guPowerGrid"), guRenewables: makeUstDataHost("guRenewables"),
  guFuelStations: makeUstDataHost("guFuelStations"), guPetroleum: makeUstDataHost("guPetroleum"),
  prContours: makeUstDataHost("prContours"), prBuildings: makeUstDataHost("prBuildings"), prPlaceNames: makeUstDataHost("prPlaceNames"),
  prUrbanAreas: makeUstDataHost("prUrbanAreas"), prTopoIndex: makeUstDataHost("prTopoIndex"), prLegislativeDistricts: makeUstDataHost("prLegislativeDistricts"),
  prSchools: makeUstDataHost("prSchools"), prMedical: makeUstDataHost("prMedical"), prCareFacilities: makeUstDataHost("prCareFacilities"),
  prFireEms: makeUstDataHost("prFireEms"), prShelters: makeUstDataHost("prShelters"), prPoliceJustice: makeUstDataHost("prPoliceJustice"),
  prTsunamiWarning: makeUstDataHost("prTsunamiWarning"), prUasFacilityMap: makeUstDataHost("prUasFacilityMap"), prAllRoads: makeUstDataHost("prAllRoads"),
  prBridges: makeUstDataHost("prBridges"), prRoadFacilities: makeUstDataHost("prRoadFacilities"), prTrafficVolume: makeUstDataHost("prTrafficVolume"),
  prFatalCrashes: makeUstDataHost("prFatalCrashes"), prEarthquakes: makeUstDataHost("prEarthquakes"), prStormEvents: makeUstDataHost("prStormEvents"),
  prHurricaneTracks: makeUstDataHost("prHurricaneTracks"), prWildfirePerimeters: makeUstDataHost("prWildfirePerimeters"), prMarineProtected: makeUstDataHost("prMarineProtected"),
  guContours: makeUstDataHost("guContours"), guBuildings: makeUstDataHost("guBuildings"), guPlaceNames: makeUstDataHost("guPlaceNames"),
  guUrbanAreas: makeUstDataHost("guUrbanAreas"), guTopoIndex: makeUstDataHost("guTopoIndex"), guLegislativeDistricts: makeUstDataHost("guLegislativeDistricts"),
  guSchools: makeUstDataHost("guSchools"), guMedical: makeUstDataHost("guMedical"), guCareFacilities: makeUstDataHost("guCareFacilities"),
  guFireEms: makeUstDataHost("guFireEms"), guPoliceJustice: makeUstDataHost("guPoliceJustice"), guFederalAgencies: makeUstDataHost("guFederalAgencies"),
  guTsunamiWarning: makeUstDataHost("guTsunamiWarning"), guUasFacilityMap: makeUstDataHost("guUasFacilityMap"), guAllRoads: makeUstDataHost("guAllRoads"),
  guBridges: makeUstDataHost("guBridges"), guRoadFacilities: makeUstDataHost("guRoadFacilities"), guEarthquakes: makeUstDataHost("guEarthquakes"),
  prWastewater: makeUstDataHost("prWastewater"), prMonitoringStations: makeUstDataHost("prMonitoringStations"), prWatersheds: makeUstDataHost("prWatersheds"), prWaterServiceAreas: makeUstDataHost("prWaterServiceAreas"),
  prDams: makeUstDataHost("prDams"), prBeachStations: makeUstDataHost("prBeachStations"), prDroughtMonitor: makeUstDataHost("prDroughtMonitor"), prWeatherStations: makeUstDataHost("prWeatherStations"),
  prAirQualityStations: makeUstDataHost("prAirQualityStations"), prSuperfundSites: makeUstDataHost("prSuperfundSites"), prLandfills: makeUstDataHost("prLandfills"), prRecyclingPoints: makeUstDataHost("prRecyclingPoints"),
  prSportsFacilities: makeUstDataHost("prSportsFacilities"), prParks: makeUstDataHost("prParks"), prCemeteries: makeUstDataHost("prCemeteries"), prFuneralServices: makeUstDataHost("prFuneralServices"),
  prNationalForests: makeUstDataHost("prNationalForests"), prForestRecreationSites: makeUstDataHost("prForestRecreationSites"), prRoadlessAreas: makeUstDataHost("prRoadlessAreas"), prProtectedAreas: makeUstDataHost("prProtectedAreas"),
  prCriticalHabitat: makeUstDataHost("prCriticalHabitat"), prWetlands: makeUstDataHost("prWetlands"), prSpeciesObservations: makeUstDataHost("prSpeciesObservations"), prPolicyZones: makeUstDataHost("prPolicyZones"),
  prCultureVenues: makeUstDataHost("prCultureVenues"), prHistoricPlaces: makeUstDataHost("prHistoricPlaces"), prAttractions: makeUstDataHost("prAttractions"), prLodging: makeUstDataHost("prLodging"),
  prFoodPlaces: makeUstDataHost("prFoodPlaces"), prPlacesOfWorship: makeUstDataHost("prPlacesOfWorship"), prFinancialPoints: makeUstDataHost("prFinancialPoints"), prPublicServices: makeUstDataHost("prPublicServices"),
  prBroadcastAntennas: makeUstDataHost("prBroadcastAntennas"), prPollutionIncidents: makeUstDataHost("prPollutionIncidents"), prMicroplastics: makeUstDataHost("prMicroplastics"), prCoastalSurveySites: makeUstDataHost("prCoastalSurveySites"),
  prMarineStations: makeUstDataHost("prMarineStations"), prTriManufacturing: makeUstDataHost("prTriManufacturing"), prAgriPoints: makeUstDataHost("prAgriPoints"), prAnimalServices: makeUstDataHost("prAnimalServices"),
  guWastewater: makeUstDataHost("guWastewater"), guMonitoringStations: makeUstDataHost("guMonitoringStations"), guWaterQualityStations: makeUstDataHost("guWaterQualityStations"), guWatersheds: makeUstDataHost("guWatersheds"),
  guWaterServiceAreas: makeUstDataHost("guWaterServiceAreas"), guDams: makeUstDataHost("guDams"), guShoreProtection: makeUstDataHost("guShoreProtection"), guBeachStations: makeUstDataHost("guBeachStations"),
  guWeatherStations: makeUstDataHost("guWeatherStations"), guAirportNoise: makeUstDataHost("guAirportNoise"), guSuperfundSites: makeUstDataHost("guSuperfundSites"), guLandfills: makeUstDataHost("guLandfills"),
  guSportsFacilities: makeUstDataHost("guSportsFacilities"), guParks: makeUstDataHost("guParks"), guCemeteries: makeUstDataHost("guCemeteries"), guFuneralServices: makeUstDataHost("guFuneralServices"),
  guForestInventoryAreas: makeUstDataHost("guForestInventoryAreas"), guProtectedAreas: makeUstDataHost("guProtectedAreas"), guCriticalHabitat: makeUstDataHost("guCriticalHabitat"), guWetlands: makeUstDataHost("guWetlands"),
  guSpeciesObservations: makeUstDataHost("guSpeciesObservations"), guPolicyZones: makeUstDataHost("guPolicyZones"), guZoning: makeUstDataHost("guZoning"), guMilitaryAreas: makeUstDataHost("guMilitaryAreas"),
  guCultureVenues: makeUstDataHost("guCultureVenues"), guHistoricPlaces: makeUstDataHost("guHistoricPlaces"), guAttractions: makeUstDataHost("guAttractions"), guLodging: makeUstDataHost("guLodging"),
  guFoodPlaces: makeUstDataHost("guFoodPlaces"), guPlacesOfWorship: makeUstDataHost("guPlacesOfWorship"), guFinancialPoints: makeUstDataHost("guFinancialPoints"), guPublicServices: makeUstDataHost("guPublicServices"),
  guBroadcastAntennas: makeUstDataHost("guBroadcastAntennas"), guPollutionIncidents: makeUstDataHost("guPollutionIncidents"), guCoastalSurveySites: makeUstDataHost("guCoastalSurveySites"), guMarineStations: makeUstDataHost("guMarineStations"),
  guTriManufacturing: makeUstDataHost("guTriManufacturing"), guSoilTypes: makeUstDataHost("guSoilTypes"), guAnimalServices: makeUstDataHost("guAnimalServices"), guMarineProtected: makeUstDataHost("guMarineProtected"),
  guWildfirePerimeters: makeUstDataHost("guWildfirePerimeters"), guChamorroLandTrust: makeUstDataHost("guChamorroLandTrust"), guLandUseApplications: makeUstDataHost("guLandUseApplications"),
  guLiquefaction: makeUstDataHost("guLiquefaction"), guLandslide: makeUstDataHost("guLandslide"),
} satisfies Record<UstDataKey, LayerHostComponent>;

/** 第 2–3 波分級面（規格見 data/ustMetricLayers.ts）。 */
function makeUstMetricHost(key: UstMetricKey): LayerHostComponent {
  const spec = UST_METRIC_BY_KEY[key];
  const hookId = `use${key[0]!.toUpperCase()}${key.slice(1)}Layer`;
  const UstMetricHost: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId);
    const p = useKeyOverlayParams(key);
    useUstMetricLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? 0.7, p[`${key}MetricIdx`], deps.isDarkTheme);
    return null;
  };
  return UstMetricHost;
}

export const UST_METRIC_HOSTS = Object.fromEntries(UST_METRIC_KEYS.map((key) => [key, makeUstMetricHost(key)])) as Record<UstMetricKey, LayerHostComponent>;
