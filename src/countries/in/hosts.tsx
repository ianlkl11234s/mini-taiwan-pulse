// 印度國家包：hosts.tsx。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LayerHookEntry } from "../../layers/layerHookRegistry";
import { InAdminBoundariesHost, InPopulationHost, InPopulationDistrictHost, InStationsHost, InRailwaysHost, InUrbanRailHost, InBusStopsHost, InMajorRoadsHost, InAirportsHost, InPowerPlantsHost, InPowerGridHost, InFuelStationsHost, InOilGasHost } from "./indiaHosts";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("IN", n)。 */
export const IN_PACK_HOST_SLOTS: Readonly<Record<number, readonly LayerHookEntry[]>> = {
  1: [
  { id: "useInAdminBoundariesLayer", keys: ["inAdminBoundaries"], Host: InAdminBoundariesHost },
  { id: "useInPopulationLayer", keys: ["inPopulation"], Host: InPopulationHost },
  { id: "useInPopulationDistrictLayer", keys: ["inPopulationDistrict"], Host: InPopulationDistrictHost },
  { id: "useInStationsLayer", keys: ["inStations"], Host: InStationsHost },
  { id: "useInRailwaysLayer", keys: ["inRailways"], Host: InRailwaysHost },
  { id: "useInUrbanRailLayer", keys: ["inUrbanRail"], Host: InUrbanRailHost },
  { id: "useInBusStopsLayer", keys: ["inBusStops"], Host: InBusStopsHost },
  { id: "useInMajorRoadsLayer", keys: ["inMajorRoads"], Host: InMajorRoadsHost },
  { id: "useInAirportsLayer", keys: ["inAirports"], Host: InAirportsHost },
  { id: "useInPowerPlantsLayer", keys: ["inPowerPlants"], Host: InPowerPlantsHost },
  { id: "useInPowerGridLayer", keys: ["inPowerGrid"], Host: InPowerGridHost },
  { id: "useInFuelStationsLayer", keys: ["inFuelStations"], Host: InFuelStationsHost },
  { id: "useInOilGasLayer", keys: ["inOilGas"], Host: InOilGasHost },
  ],
  // <codemod:append IN_PACK_HOST_SLOTS>
};
