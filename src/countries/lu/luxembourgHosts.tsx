// 盧森堡 Layer Host（2026-12-01 第 0–13 波）。比照 countries/ee/estoniaHosts.tsx：一個 key 一個 Host，全部重用 usePhDataLayer。

import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { LU_SPEC_BY_KEY } from "./luDataLayers";
import type { LuDataKey } from "./keys";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";

/** 規格驅動層（規格見 countries/lu/luDataLayers.ts），預設透明度取 spec.opacity。 */
function makeLuDataHost(key: LuDataKey): LayerHostComponent {
  const spec = LU_SPEC_BY_KEY[key];
  const hookId = `useLu${key.slice(2)}Layer`;
  const LuDataHost: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId);
    const p = useKeyOverlayParams(key);
    usePhDataLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`]);
    return null;
  };
  return LuDataHost;
}

export const LuAdminBoundariesHost = makeLuDataHost("luAdminBoundaries");
export const LuPopulationHost = makeLuDataHost("luPopulation");
export const LuBuildingsHost = makeLuDataHost("luBuildings");
export const LuZoningHost = makeLuDataHost("luZoning");
export const LuBusinessZonesHost = makeLuDataHost("luBusinessZones");
export const LuTransitStopsHost = makeLuDataHost("luTransitStops");
export const LuRailwaysHost = makeLuDataHost("luRailways");
export const LuAirportsHost = makeLuDataHost("luAirports");
export const LuParkRideHost = makeLuDataHost("luParkRide");
export const LuUasZonesHost = makeLuDataHost("luUasZones");
export const LuRoadAccidentsHost = makeLuDataHost("luRoadAccidents");
export const LuSpeedCamerasHost = makeLuDataHost("luSpeedCameras");
export const LuPowerPlantsHost = makeLuDataHost("luPowerPlants");
export const LuPowerGridHost = makeLuDataHost("luPowerGrid");
export const LuRenewablesHost = makeLuDataHost("luRenewables");
export const LuWindRestrictionsHost = makeLuDataHost("luWindRestrictions");
export const LuGasPipelinesHost = makeLuDataHost("luGasPipelines");
export const LuFuelStationsHost = makeLuDataHost("luFuelStations");
export const LuEvChargingHost = makeLuDataHost("luEvCharging");
export const LuFireStationsHost = makeLuDataHost("luFireStations");
export const LuBathingWaterHost = makeLuDataHost("luBathingWater");
export const LuWastewaterPlantsHost = makeLuDataHost("luWastewaterPlants");
export const LuWaterLevelStationsHost = makeLuDataHost("luWaterLevelStations");
export const LuWatershedsHost = makeLuDataHost("luWatersheds");
export const LuDrinkingWaterHost = makeLuDataHost("luDrinkingWater");
export const LuRiverBarriersHost = makeLuDataHost("luRiverBarriers");
export const LuWaterProtectionHost = makeLuDataHost("luWaterProtection");
export const LuFloodZonesHost = makeLuDataHost("luFloodZones");
export const LuEarthquakesHost = makeLuDataHost("luEarthquakes");
export const LuMinesHost = makeLuDataHost("luMines");
export const LuRadonHost = makeLuDataHost("luRadon");
export const LuWasteFacilitiesHost = makeLuDataHost("luWasteFacilities");
export const LuWeatherStationsHost = makeLuDataHost("luWeatherStations");
export const LuIndustrialIedHost = makeLuDataHost("luIndustrialIed");
export const LuVineyardsHost = makeLuDataHost("luVineyards");
export const LuPublicForestsHost = makeLuDataHost("luPublicForests");
export const LuNatura2000Host = makeLuDataHost("luNatura2000");
export const LuRamsarHost = makeLuDataHost("luRamsar");
export const LuEcoConnectivityHost = makeLuDataHost("luEcoConnectivity");
export const LuRemarkableTreesHost = makeLuDataHost("luRemarkableTrees");
export const LuHikingTrailsHost = makeLuDataHost("luHikingTrails");
export const LuTourismHost = makeLuDataHost("luTourism");
export const LuCemeteriesHost = makeLuDataHost("luCemeteries");
export const LuPostalPointsHost = makeLuDataHost("luPostalPoints");
export const LuMobileBaseStationsHost = makeLuDataHost("luMobileBaseStations");
export const LuDrinkingFountainsHost = makeLuDataHost("luDrinkingFountains");

// 補洞（2026-12-15）
export const LuTransitRoutesHost = makeLuDataHost("luTransitRoutes");
export const LuCycleNetworkHost = makeLuDataHost("luCycleNetwork");
export const LuRoadClassesHost = makeLuDataHost("luRoadClasses");
export const LuPlanningAreasHost = makeLuDataHost("luPlanningAreas");
export const LuHazardSitesHost = makeLuDataHost("luHazardSites");
export const LuMediumCombustionHost = makeLuDataHost("luMediumCombustion");
export const LuBiowasteHost = makeLuDataHost("luBiowaste");
export const LuParcelLockersHost = makeLuDataHost("luParcelLockers");
export const LuCityFacilitiesHost = makeLuDataHost("luCityFacilities");
export const LuOsmAmenitiesHost = makeLuDataHost("luOsmAmenities");
export const LuSportsLeisureHost = makeLuDataHost("luSportsLeisure");
export const LuRestaurantsHost = makeLuDataHost("luRestaurants");
export const LuRadioMeasureHost = makeLuDataHost("luRadioMeasure");
export const LuRescuePointsHost = makeLuDataHost("luRescuePoints");
export const LuFloodHazardHost = makeLuDataHost("luFloodHazard");
export const LuPowerMastsHost = makeLuDataHost("luPowerMasts");
export const LuOsmPowerHost = makeLuDataHost("luOsmPower");
export const LuGasZonesHost = makeLuDataHost("luGasZones");
export const LuWaterQualityHost = makeLuDataHost("luWaterQuality");
export const LuGroundwaterPointsHost = makeLuDataHost("luGroundwaterPoints");
export const LuRiversHost = makeLuDataHost("luRivers");
export const LuForestDistrictsHost = makeLuDataHost("luForestDistricts");
export const LuBiosphereHost = makeLuDataHost("luBiosphere");
export const LuSettlementCoresHost = makeLuDataHost("luSettlementCores");
