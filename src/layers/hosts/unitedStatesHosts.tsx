// 美國 Layer Host（2026-11-25 第 0–1 波）。比照 hosts/indonesiaHosts.tsx：一個 key 一個 Host；規格驅動層重用 usePhDataLayer。

import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { useUsAdminLayers, useUsCountyMetricLayer, useUsLegislativeLayers, useUsPopulationLayers } from "../../hooks/useUsLayers";
import { US_SPEC_BY_KEY } from "../../data/usDataLayers";
import type { UsDataKey } from "../../data/usDataKeys";
import { bumpHostRender, type LayerHostComponent } from "../layerHostDeps";
import { useKeyOverlayParams } from "../layerParamsAccess";

/** 行政邊界：州、郡兩層級（同一個 PMTiles，select 切換）。 */
export const UsAdminHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useUsAdminLayers");
  const p = useKeyOverlayParams("usAdminBoundaries");
  useUsAdminLayers(deps.mapRef, deps.layerVisibility.usAdminBoundaries, p.usAdminBoundariesOpacity ?? 0.85, p.usAdminBoundariesLevelIdx, deps.isDarkTheme);
  return null;
};

/** 人口（ACS 2020–2024）：州、郡、普查區三層級人口密度。 */
export const UsPopulationHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useUsPopulationLayers");
  const p = useKeyOverlayParams("usPopulation");
  useUsPopulationLayers(deps.mapRef, deps.layerVisibility.usPopulation, p.usPopulationOpacity ?? 0.7, p.usPopulationLevelIdx, deps.isDarkTheme);
  return null;
};

/** 規格驅動層（規格見 data/usDataLayers.ts），預設透明度取 spec.opacity。 */
function makeUsDataHost(key: UsDataKey): LayerHostComponent {
  const spec = US_SPEC_BY_KEY[key];
  const hookId = `useUs${key.slice(2)}Layer`;
  const UsDataHost: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId);
    const p = useKeyOverlayParams(key);
    usePhDataLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`]);
    return null;
  };
  return UsDataHost;
}

export const UsStationsHost = makeUsDataHost("usStations");
export const UsRailLinesHost = makeUsDataHost("usRailLines");
export const UsHighwaysHost = makeUsDataHost("usHighways");
export const UsTransportHubsHost = makeUsDataHost("usTransportHubs");
export const UsPowerPlantsHost = makeUsDataHost("usPowerPlants");
export const UsPowerGridHost = makeUsDataHost("usPowerGrid");
export const UsRenewablesHost = makeUsDataHost("usRenewables");
export const UsOilGasHost = makeUsDataHost("usOilGas");
export const UsStateWellsHost = makeUsDataHost("usStateWells");
export const UsFuelStationsHost = makeUsDataHost("usFuelStations");
export const UsNavAidsHost = makeUsDataHost("usNavAids");
export const UsOceanStationsHost = makeUsDataHost("usOceanStations");
export const UsFerryRoutesHost = makeUsDataHost("usFerryRoutes");
export const UsAmtrakRoutesHost = makeUsDataHost("usAmtrakRoutes");
export const UsAirspaceHost = makeUsDataHost("usAirspace");

/** 郡指標（社經、住宅）：單選指標切換的分級面。 */
function makeUsCountyHost(key: "usCountySocioeconomic" | "usCountyHousing" | "usNibrsCounty" | "usPresident2024" | "usCountyRisk" | "usCountyBusiness" | "usCountyLivestock"): LayerHostComponent {
  const UsCountyHost: LayerHostComponent = ({ deps }) => {
    bumpHostRender(`useUs${key.slice(2)}Layer`);
    const p = useKeyOverlayParams(key);
    useUsCountyMetricLayer(deps.mapRef, key, deps.layerVisibility[key], p[`${key}Opacity`] ?? 0.7, p[`${key}MetricIdx`], deps.isDarkTheme);
    return null;
  };
  return UsCountyHost;
}
export const UsCountySocioeconomicHost = makeUsCountyHost("usCountySocioeconomic");
export const UsCountyHousingHost = makeUsCountyHost("usCountyHousing");
export const UsNibrsCountyHost = makeUsCountyHost("usNibrsCounty");
export const UsPresident2024Host = makeUsCountyHost("usPresident2024");
export const UsSnapRetailersHost = makeUsDataHost("usSnapRetailers");

export const UsLegislativeDistrictsHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useUsLegislativeLayers");
  const p = useKeyOverlayParams("usLegislativeDistricts");
  useUsLegislativeLayers(deps.mapRef, deps.layerVisibility.usLegislativeDistricts, p.usLegislativeDistrictsOpacity ?? 0.85, p.usLegislativeDistrictsLevelIdx, deps.isDarkTheme);
  return null;
};

export const UsSchoolsHost = makeUsDataHost("usSchools");
export const UsCampusesHost = makeUsDataHost("usCampuses");
export const UsSchoolDistrictsHost = makeUsDataHost("usSchoolDistricts");
export const UsChildcareHost = makeUsDataHost("usChildcare");
export const UsLongTermCareHost = makeUsDataHost("usLongTermCare");
export const UsHospitalsHost = makeUsDataHost("usHospitals");
export const UsHealthCentersHost = makeUsDataHost("usHealthCenters");
export const UsHivCareHost = makeUsDataHost("usHivCare");
export const UsSheltersHost = makeUsDataHost("usShelters");
export const UsPoliceHost = makeUsDataHost("usPolice");
export const UsCourtsPrisonsHost = makeUsDataHost("usCourtsPrisons");
export const UsBorderCrossingsHost = makeUsDataHost("usBorderCrossings");
export const UsPlaceNamesHost = makeUsDataHost("usPlaceNames");
export const UsUrbanAreasHost = makeUsDataHost("usUrbanAreas");
export const UsTopoIndexHost = makeUsDataHost("usTopoIndex");
export const UsTribalAreasHost = makeUsDataHost("usTribalAreas");
export const UsFireStationsHost = makeUsDataHost("usFireStations");

// 第 3、4 波（2026-12-24）
export const UsBikeshareHost = makeUsDataHost("usBikeshare");
export const UsUasFacilityMapHost = makeUsDataHost("usUasFacilityMap");
export const UsPrimarySecondaryRoadsHost = makeUsDataHost("usPrimarySecondaryRoads");
export const UsGradeCrossingsHost = makeUsDataHost("usGradeCrossings");
export const UsFatalCrashesHost = makeUsDataHost("usFatalCrashes");
export const UsBridgesHost = makeUsDataHost("usBridges");
export const UsFaultsHost = makeUsDataHost("usFaults");
export const UsTornadoTracksHost = makeUsDataHost("usTornadoTracks");
export const UsWildfirePerimetersHost = makeUsDataHost("usWildfirePerimeters");
export const UsWastewaterHost = makeUsDataHost("usWastewater");
export const UsMonitoringStationsHost = makeUsDataHost("usMonitoringStations");
export const UsDamsHost = makeUsDataHost("usDams");
export const UsSportsFacilitiesHost = makeUsDataHost("usSportsFacilities");
export const UsParksHost = makeUsDataHost("usParks");
export const UsCemeteriesHost = makeUsDataHost("usCemeteries");
export const UsBeachStationsHost = makeUsDataHost("usBeachStations");
// 第 5 波（2026-12-24）
export const UsLandfillsHost = makeUsDataHost("usLandfills");
export const UsWeatherStationsHost = makeUsDataHost("usWeatherStations");
export const UsAirQualityStationsHost = makeUsDataHost("usAirQualityStations");
export const UsSuperfundSitesHost = makeUsDataHost("usSuperfundSites");
export const UsNationalForestsHost = makeUsDataHost("usNationalForests");
export const UsRoadlessAreasHost = makeUsDataHost("usRoadlessAreas");
export const UsForestRecreationSitesHost = makeUsDataHost("usForestRecreationSites");
export const UsForestRoadsHost = makeUsDataHost("usForestRoads");
export const UsProtectedAreasHost = makeUsDataHost("usProtectedAreas");
export const UsCriticalHabitatHost = makeUsDataHost("usCriticalHabitat");
export const UsSpeciesObservationsHost = makeUsDataHost("usSpeciesObservations");
// 第 6～8 波（2026-12-24）
export const UsOpportunityZonesHost = makeUsDataHost("usOpportunityZones");
export const UsQualifiedTractsHost = makeUsDataHost("usQualifiedTracts");
export const UsHistoricPlacesHost = makeUsDataHost("usHistoricPlaces");
export const UsScenicBywaysHost = makeUsDataHost("usScenicByways");
export const UsCultureVenuesHost = makeUsDataHost("usCultureVenues");
export const UsAttractionsHost = makeUsDataHost("usAttractions");
export const UsLodgingHost = makeUsDataHost("usLodging");
export const UsEnergyStarHotelsHost = makeUsDataHost("usEnergyStarHotels");
export const UsRestaurantsHost = makeUsDataHost("usRestaurants");
export const UsCafesBarsHost = makeUsDataHost("usCafesBars");
export const UsPublicServicesHost = makeUsDataHost("usPublicServices");
export const UsFinancialPointsHost = makeUsDataHost("usFinancialPoints");
export const UsAntennaStructuresHost = makeUsDataHost("usAntennaStructures");
export const UsPlacesOfWorshipHost = makeUsDataHost("usPlacesOfWorship");
export const UsFuneralServicesHost = makeUsDataHost("usFuneralServices");
export const UsMicroplasticsHost = makeUsDataHost("usMicroplastics");
export const UsPollutionIncidentsHost = makeUsDataHost("usPollutionIncidents");
export const UsCoastalSurveySitesHost = makeUsDataHost("usCoastalSurveySites");
export const UsMarineProtectedHost = makeUsDataHost("usMarineProtected");
export const UsCoastalZoneHost = makeUsDataHost("usCoastalZone");
export const UsArtificialReefsHost = makeUsDataHost("usArtificialReefs");
export const UsTriManufacturingHost = makeUsDataHost("usTriManufacturing");
export const UsSlaughterhousesHost = makeUsDataHost("usSlaughterhouses");
export const UsAnimalServicesHost = makeUsDataHost("usAnimalServices");
export const UsCountyBusinessHost = makeUsCountyHost("usCountyBusiness");
export const UsCountyLivestockHost = makeUsCountyHost("usCountyLivestock");
export const UsCountyRiskHost = makeUsCountyHost("usCountyRisk");
