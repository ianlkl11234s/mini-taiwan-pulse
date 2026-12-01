// 挪威國家包：hosts.tsx（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LayerHookEntry } from "../../layers/layerHookRegistry";
import { NoAdminBoundariesHost, NoAirportsHost, NoAquacultureHost, NoContaminatedSitesHost, NoDamsHost, NoFuelChargingHost, NoGlaciersHost, NoHealthFacilitiesHost, NoHydropowerHost, NoHydroStationsHost, NoKindergartensHost, NoLandslideEventsHost, NoMajorRoadsHost, NoMountainHutsHost, NoPetroleumHost, NoPopulationHost, NoPowerGridHost, NoProtectedAreasHost, NoQuickClayHost, NoRailwaysHost, NoSchoolsHost, NoSheltersHost, NoTransitStopsHost, NoWastewaterPlantsHost, NoWindPowerHost } from "./norwayHosts";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("NO", n)。 */
export const NO_PACK_HOST_SLOTS: Readonly<Record<number, readonly LayerHookEntry[]>> = {
  1: [
  // 挪威（2026-12-01 第 0、1、3–7 波，25 層規格驅動）
  { id: "useNoAdminBoundariesLayer", keys: ["noAdminBoundaries"], Host: NoAdminBoundariesHost },
  { id: "useNoPopulationLayer", keys: ["noPopulation"], Host: NoPopulationHost },
  { id: "useNoMajorRoadsLayer", keys: ["noMajorRoads"], Host: NoMajorRoadsHost },
  { id: "useNoRailwaysLayer", keys: ["noRailways"], Host: NoRailwaysHost },
  { id: "useNoTransitStopsLayer", keys: ["noTransitStops"], Host: NoTransitStopsHost },
  { id: "useNoAirportsLayer", keys: ["noAirports"], Host: NoAirportsHost },
  { id: "useNoHydropowerLayer", keys: ["noHydropower"], Host: NoHydropowerHost },
  { id: "useNoPowerGridLayer", keys: ["noPowerGrid"], Host: NoPowerGridHost },
  { id: "useNoWindPowerLayer", keys: ["noWindPower"], Host: NoWindPowerHost },
  { id: "useNoPetroleumLayer", keys: ["noPetroleum"], Host: NoPetroleumHost },
  { id: "useNoFuelChargingLayer", keys: ["noFuelCharging"], Host: NoFuelChargingHost },
  { id: "useNoSchoolsLayer", keys: ["noSchools"], Host: NoSchoolsHost },
  { id: "useNoHealthFacilitiesLayer", keys: ["noHealthFacilities"], Host: NoHealthFacilitiesHost },
  { id: "useNoProtectedAreasLayer", keys: ["noProtectedAreas"], Host: NoProtectedAreasHost },
  { id: "useNoGlaciersLayer", keys: ["noGlaciers"], Host: NoGlaciersHost },
  { id: "useNoLandslideEventsLayer", keys: ["noLandslideEvents"], Host: NoLandslideEventsHost },
  { id: "useNoMountainHutsLayer", keys: ["noMountainHuts"], Host: NoMountainHutsHost },
  { id: "useNoContaminatedSitesLayer", keys: ["noContaminatedSites"], Host: NoContaminatedSitesHost },
  { id: "useNoQuickClayLayer", keys: ["noQuickClay"], Host: NoQuickClayHost },
  { id: "useNoHydroStationsLayer", keys: ["noHydroStations"], Host: NoHydroStationsHost },
  { id: "useNoDamsLayer", keys: ["noDams"], Host: NoDamsHost },
  { id: "useNoWastewaterPlantsLayer", keys: ["noWastewaterPlants"], Host: NoWastewaterPlantsHost },
  { id: "useNoAquacultureLayer", keys: ["noAquaculture"], Host: NoAquacultureHost },
  { id: "useNoKindergartensLayer", keys: ["noKindergartens"], Host: NoKindergartensHost },
  { id: "useNoSheltersLayer", keys: ["noShelters"], Host: NoSheltersHost },
  ],
  // <codemod:append NO_PACK_HOST_SLOTS>
};
