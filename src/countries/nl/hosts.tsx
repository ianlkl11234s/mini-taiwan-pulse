// 荷蘭國家包：hosts.tsx（2026-12-01；比照愛沙尼亞國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LayerHookEntry } from "../../layers/layerHookRegistry";
import { NlOffshoreWindHost, NlShellfishHabitatsHost, NlRegionalDikesHost, NlWaterStationsHost, NlBrabantFaultsHost, NlNavMarksHost, NlLighthousesHost, NlFerryRoutesHost, NlAdminBoundariesHost, NlBathingSitesHost, NlCemeteriesHost, NlCoastlineHost, NlCyclingNetworkHost, NlEarthquakesHost, NlEvChargingHost, NlFireStationsHost, NlFisheriesMeasuresHost, NlFuelStationsHost, NlGroundwaterWellsHost, NlHospitalsHost, NlIndustrialFacilitiesHost, NlMainRoadsHost, NlMonumentsHost, NlMuseumsHost, NlNationalParksHost, NlNatura2000Host, NlOilGasHost, NlPoliceStationsHost, NlPopulationHost, NlPortsAirportsHost, NlPostAtmHost, NlPowerGridHost, NlPowerPlantsHost, NlPrimaryDikesHost, NlPumpingStationsHost, NlRailwaysHost, NlRamsarWetlandsHost, NlRoadStructuresHost, NlSafetyRegionsHost, NlShellfishPlotsHost, NlTrafficAccidentsHost, NlTransitStopsHost, NlWastewaterPlantsHost, NlWaterBoardsHost, NlWaterwaysHost, NlWindTurbinesHost } from "./netherlandsHosts";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("NL", n)。 */
export const NL_PACK_HOST_SLOTS: Readonly<Record<number, readonly LayerHookEntry[]>> = {
  1: [
  // 荷蘭（2026-12-01 第 0–13 波，38 層規格驅動）
  { id: "useNlAdminBoundariesLayer", keys: ["nlAdminBoundaries"], Host: NlAdminBoundariesHost },
  { id: "useNlPopulationLayer", keys: ["nlPopulation"], Host: NlPopulationHost },
  { id: "useNlTransitStopsLayer", keys: ["nlTransitStops"], Host: NlTransitStopsHost },
  { id: "useNlPortsAirportsLayer", keys: ["nlPortsAirports"], Host: NlPortsAirportsHost },
  { id: "useNlMainRoadsLayer", keys: ["nlMainRoads"], Host: NlMainRoadsHost },
  { id: "useNlRailwaysLayer", keys: ["nlRailways"], Host: NlRailwaysHost },
  { id: "useNlTrafficAccidentsLayer", keys: ["nlTrafficAccidents"], Host: NlTrafficAccidentsHost },
  { id: "useNlRoadStructuresLayer", keys: ["nlRoadStructures"], Host: NlRoadStructuresHost },
  { id: "useNlCyclingNetworkLayer", keys: ["nlCyclingNetwork"], Host: NlCyclingNetworkHost },
  { id: "useNlWaterwaysLayer", keys: ["nlWaterways"], Host: NlWaterwaysHost },
  { id: "useNlPowerPlantsLayer", keys: ["nlPowerPlants"], Host: NlPowerPlantsHost },
  { id: "useNlPowerGridLayer", keys: ["nlPowerGrid"], Host: NlPowerGridHost },
  { id: "useNlWindTurbinesLayer", keys: ["nlWindTurbines"], Host: NlWindTurbinesHost },
  { id: "useNlEvChargingLayer", keys: ["nlEvCharging"], Host: NlEvChargingHost },
  { id: "useNlFuelStationsLayer", keys: ["nlFuelStations"], Host: NlFuelStationsHost },
  { id: "useNlOilGasLayer", keys: ["nlOilGas"], Host: NlOilGasHost },
  { id: "useNlWaterBoardsLayer", keys: ["nlWaterBoards"], Host: NlWaterBoardsHost },
  { id: "useNlPrimaryDikesLayer", keys: ["nlPrimaryDikes"], Host: NlPrimaryDikesHost },
  { id: "useNlPumpingStationsLayer", keys: ["nlPumpingStations"], Host: NlPumpingStationsHost },
  { id: "useNlWastewaterPlantsLayer", keys: ["nlWastewaterPlants"], Host: NlWastewaterPlantsHost },
  { id: "useNlGroundwaterWellsLayer", keys: ["nlGroundwaterWells"], Host: NlGroundwaterWellsHost },
  { id: "useNlEarthquakesLayer", keys: ["nlEarthquakes"], Host: NlEarthquakesHost },
  { id: "useNlHospitalsLayer", keys: ["nlHospitals"], Host: NlHospitalsHost },
  { id: "useNlFireStationsLayer", keys: ["nlFireStations"], Host: NlFireStationsHost },
  { id: "useNlPoliceStationsLayer", keys: ["nlPoliceStations"], Host: NlPoliceStationsHost },
  { id: "useNlSafetyRegionsLayer", keys: ["nlSafetyRegions"], Host: NlSafetyRegionsHost },
  { id: "useNlNatura2000Layer", keys: ["nlNatura2000"], Host: NlNatura2000Host },
  { id: "useNlNationalParksLayer", keys: ["nlNationalParks"], Host: NlNationalParksHost },
  { id: "useNlRamsarWetlandsLayer", keys: ["nlRamsarWetlands"], Host: NlRamsarWetlandsHost },
  { id: "useNlBathingSitesLayer", keys: ["nlBathingSites"], Host: NlBathingSitesHost },
  { id: "useNlFisheriesMeasuresLayer", keys: ["nlFisheriesMeasures"], Host: NlFisheriesMeasuresHost },
  { id: "useNlShellfishPlotsLayer", keys: ["nlShellfishPlots"], Host: NlShellfishPlotsHost },
  { id: "useNlCoastlineLayer", keys: ["nlCoastline"], Host: NlCoastlineHost },
  { id: "useNlMuseumsLayer", keys: ["nlMuseums"], Host: NlMuseumsHost },
  { id: "useNlMonumentsLayer", keys: ["nlMonuments"], Host: NlMonumentsHost },
  { id: "useNlCemeteriesLayer", keys: ["nlCemeteries"], Host: NlCemeteriesHost },
  { id: "useNlPostAtmLayer", keys: ["nlPostAtm"], Host: NlPostAtmHost },
  { id: "useNlIndustrialFacilitiesLayer", keys: ["nlIndustrialFacilities"], Host: NlIndustrialFacilitiesHost },
  { id: "useNlOffshoreWindLayer", keys: ["nlOffshoreWind"], Host: NlOffshoreWindHost },
  { id: "useNlShellfishHabitatsLayer", keys: ["nlShellfishHabitats"], Host: NlShellfishHabitatsHost },
  { id: "useNlRegionalDikesLayer", keys: ["nlRegionalDikes"], Host: NlRegionalDikesHost },
  { id: "useNlWaterStationsLayer", keys: ["nlWaterStations"], Host: NlWaterStationsHost },
  { id: "useNlBrabantFaultsLayer", keys: ["nlBrabantFaults"], Host: NlBrabantFaultsHost },
  { id: "useNlNavMarksLayer", keys: ["nlNavMarks"], Host: NlNavMarksHost },
  { id: "useNlLighthousesLayer", keys: ["nlLighthouses"], Host: NlLighthousesHost },
  { id: "useNlFerryRoutesLayer", keys: ["nlFerryRoutes"], Host: NlFerryRoutesHost },
  ],
  // <codemod:append NL_PACK_HOST_SLOTS>
};
