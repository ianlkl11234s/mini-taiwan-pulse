// 盧森堡國家包：hosts.tsx（2026-12-01；比照愛沙尼亞國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LayerHookEntry } from "../../layers/layerHookRegistry";
import { LuAdminBoundariesHost, LuAirportsHost, LuBathingWaterHost, LuBuildingsHost, LuBusinessZonesHost, LuCemeteriesHost, LuDrinkingFountainsHost, LuDrinkingWaterHost, LuEarthquakesHost, LuEcoConnectivityHost, LuEvChargingHost, LuFireStationsHost, LuFloodZonesHost, LuFuelStationsHost, LuGasPipelinesHost, LuHikingTrailsHost, LuIndustrialIedHost, LuMinesHost, LuMobileBaseStationsHost, LuNatura2000Host, LuParkRideHost, LuPopulationHost, LuPostalPointsHost, LuPowerGridHost, LuPowerPlantsHost, LuPublicForestsHost, LuRadonHost, LuRailwaysHost, LuRamsarHost, LuRemarkableTreesHost, LuRenewablesHost, LuRiverBarriersHost, LuRoadAccidentsHost, LuSpeedCamerasHost, LuTourismHost, LuTransitStopsHost, LuUasZonesHost, LuVineyardsHost, LuWasteFacilitiesHost, LuWastewaterPlantsHost, LuWaterLevelStationsHost, LuWaterProtectionHost, LuWatershedsHost, LuWeatherStationsHost, LuWindRestrictionsHost, LuZoningHost } from "./luxembourgHosts";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("LU", n)。 */
export const LU_PACK_HOST_SLOTS: Readonly<Record<number, readonly LayerHookEntry[]>> = {
  1: [
  // 盧森堡（2026-12-01 第 0–13 波，46 層規格驅動）
  { id: "useLuAdminBoundariesLayer", keys: ["luAdminBoundaries"], Host: LuAdminBoundariesHost },
  { id: "useLuPopulationLayer", keys: ["luPopulation"], Host: LuPopulationHost },
  { id: "useLuBuildingsLayer", keys: ["luBuildings"], Host: LuBuildingsHost },
  { id: "useLuZoningLayer", keys: ["luZoning"], Host: LuZoningHost },
  { id: "useLuBusinessZonesLayer", keys: ["luBusinessZones"], Host: LuBusinessZonesHost },
  { id: "useLuTransitStopsLayer", keys: ["luTransitStops"], Host: LuTransitStopsHost },
  { id: "useLuRailwaysLayer", keys: ["luRailways"], Host: LuRailwaysHost },
  { id: "useLuAirportsLayer", keys: ["luAirports"], Host: LuAirportsHost },
  { id: "useLuParkRideLayer", keys: ["luParkRide"], Host: LuParkRideHost },
  { id: "useLuUasZonesLayer", keys: ["luUasZones"], Host: LuUasZonesHost },
  { id: "useLuRoadAccidentsLayer", keys: ["luRoadAccidents"], Host: LuRoadAccidentsHost },
  { id: "useLuSpeedCamerasLayer", keys: ["luSpeedCameras"], Host: LuSpeedCamerasHost },
  { id: "useLuPowerPlantsLayer", keys: ["luPowerPlants"], Host: LuPowerPlantsHost },
  { id: "useLuPowerGridLayer", keys: ["luPowerGrid"], Host: LuPowerGridHost },
  { id: "useLuRenewablesLayer", keys: ["luRenewables"], Host: LuRenewablesHost },
  { id: "useLuWindRestrictionsLayer", keys: ["luWindRestrictions"], Host: LuWindRestrictionsHost },
  { id: "useLuGasPipelinesLayer", keys: ["luGasPipelines"], Host: LuGasPipelinesHost },
  { id: "useLuFuelStationsLayer", keys: ["luFuelStations"], Host: LuFuelStationsHost },
  { id: "useLuEvChargingLayer", keys: ["luEvCharging"], Host: LuEvChargingHost },
  { id: "useLuFireStationsLayer", keys: ["luFireStations"], Host: LuFireStationsHost },
  { id: "useLuBathingWaterLayer", keys: ["luBathingWater"], Host: LuBathingWaterHost },
  { id: "useLuWastewaterPlantsLayer", keys: ["luWastewaterPlants"], Host: LuWastewaterPlantsHost },
  { id: "useLuWaterLevelStationsLayer", keys: ["luWaterLevelStations"], Host: LuWaterLevelStationsHost },
  { id: "useLuWatershedsLayer", keys: ["luWatersheds"], Host: LuWatershedsHost },
  { id: "useLuDrinkingWaterLayer", keys: ["luDrinkingWater"], Host: LuDrinkingWaterHost },
  { id: "useLuRiverBarriersLayer", keys: ["luRiverBarriers"], Host: LuRiverBarriersHost },
  { id: "useLuWaterProtectionLayer", keys: ["luWaterProtection"], Host: LuWaterProtectionHost },
  { id: "useLuFloodZonesLayer", keys: ["luFloodZones"], Host: LuFloodZonesHost },
  { id: "useLuEarthquakesLayer", keys: ["luEarthquakes"], Host: LuEarthquakesHost },
  { id: "useLuMinesLayer", keys: ["luMines"], Host: LuMinesHost },
  { id: "useLuRadonLayer", keys: ["luRadon"], Host: LuRadonHost },
  { id: "useLuWasteFacilitiesLayer", keys: ["luWasteFacilities"], Host: LuWasteFacilitiesHost },
  { id: "useLuWeatherStationsLayer", keys: ["luWeatherStations"], Host: LuWeatherStationsHost },
  { id: "useLuIndustrialIedLayer", keys: ["luIndustrialIed"], Host: LuIndustrialIedHost },
  { id: "useLuVineyardsLayer", keys: ["luVineyards"], Host: LuVineyardsHost },
  { id: "useLuPublicForestsLayer", keys: ["luPublicForests"], Host: LuPublicForestsHost },
  { id: "useLuNatura2000Layer", keys: ["luNatura2000"], Host: LuNatura2000Host },
  { id: "useLuRamsarLayer", keys: ["luRamsar"], Host: LuRamsarHost },
  { id: "useLuEcoConnectivityLayer", keys: ["luEcoConnectivity"], Host: LuEcoConnectivityHost },
  { id: "useLuRemarkableTreesLayer", keys: ["luRemarkableTrees"], Host: LuRemarkableTreesHost },
  { id: "useLuHikingTrailsLayer", keys: ["luHikingTrails"], Host: LuHikingTrailsHost },
  { id: "useLuTourismLayer", keys: ["luTourism"], Host: LuTourismHost },
  { id: "useLuCemeteriesLayer", keys: ["luCemeteries"], Host: LuCemeteriesHost },
  { id: "useLuPostalPointsLayer", keys: ["luPostalPoints"], Host: LuPostalPointsHost },
  { id: "useLuMobileBaseStationsLayer", keys: ["luMobileBaseStations"], Host: LuMobileBaseStationsHost },
  { id: "useLuDrinkingFountainsLayer", keys: ["luDrinkingFountains"], Host: LuDrinkingFountainsHost },
  ],
  // <codemod:append LU_PACK_HOST_SLOTS>
};
