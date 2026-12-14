// 挪威國家包：clicks.ts（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { GisLayerEntry } from "../../map/gisClickRegistry";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("NO", n)。 */
export const NO_PACK_CLICK_SLOTS: Readonly<Record<number, readonly GisLayerEntry[]>> = {
  1: [
  // 挪威（2026-12-01，25 層）：點、線在前，面（小面→人口→行政界）最後
  { layers: ["no-major-roads-line"], type: "noMajorRoads" },
  { layers: ["no-railways-stations-circle", "no-railways-line"], type: "noRailways" },
  { layers: ["no-transit-hubs-circle", "no-transit-stops-circle"], type: "noTransitStops" },
  { layers: ["no-airports-circle"], type: "noAirports" },
  { layers: ["no-hydropower-plants-circle"], type: "noHydropower" },
  { layers: ["no-power-grid-substations-circle", "no-power-grid-lines-line"], type: "noPowerGrid" },
  { layers: ["no-wind-turbines-circle", "no-wind-parks-circle"], type: "noWindPower" },
  { layers: ["no-petroleum-facilities-circle", "no-petroleum-pipelines-line"], type: "noPetroleum" },
  { layers: ["no-fuel-circle", "no-charging-circle"], type: "noFuelCharging" },
  { layers: ["no-schools-circle"], type: "noSchools" },
  { layers: ["no-health-circle"], type: "noHealthFacilities" },
  { layers: ["no-ramsar-line"], type: "noProtectedAreas" },
  { layers: ["no-landslide-events-circle"], type: "noLandslideEvents" },
  { layers: ["no-mountain-huts-circle"], type: "noMountainHuts" },
  { layers: ["no-contaminated-sites-circle"], type: "noContaminatedSites" },
  { layers: ["no-hydro-stations-circle"], type: "noHydroStations" },
  { layers: ["no-dams-circle"], type: "noDams" },
  { layers: ["no-wastewater-circle"], type: "noWastewaterPlants" },
  { layers: ["no-aquaculture-sites-circle", "no-aquaculture-areas-line"], type: "noAquaculture" },
  { layers: ["no-kindergartens-circle"], type: "noKindergartens" },
  { layers: ["no-shelters-circle"], type: "noShelters" },
  // 補洞（2026-12-12）：點、線
  { layers: ["no-ports-isps-circle", "no-ports-fishing-circle", "no-ports-refuge-circle"], type: "noPorts" },
  { layers: ["no-nav-lights-circle"], type: "noNavLights" },
  { layers: ["no-industrial-sites-circle"], type: "noIndustrialSites" },
  { layers: ["no-water-quality-stations-circle"], type: "noWaterQualityStations" },
  { layers: ["no-flood-protection-line"], type: "noFloodProtection" },
  { layers: ["no-fairways-line"], type: "noFairways" },
  { layers: ["no-maritime-boundaries-line"], type: "noMaritimeBoundaries" },
  { layers: ["no-salmon-ranching-fill"], type: "noSalmonFjords" },
  { layers: ["no-outdoor-areas-fill"], type: "noOutdoorAreas" },
  { layers: ["no-quick-clay-fill"], type: "noQuickClay" },
  { layers: ["no-glaciers-fill"], type: "noGlaciers" },
  { layers: ["no-wind-areas-fill"], type: "noWindPower" },
  { layers: ["no-hydropower-reservoirs-fill"], type: "noHydropower" },
  { layers: ["no-protected-fill"], type: "noProtectedAreas" },
  { layers: ["no-petroleum-fields-fill"], type: "noPetroleum" },
  { layers: ["no-salmon-fjords-fill"], type: "noSalmonFjords" },
  { layers: ["no-offshore-wind-areas-fill"], type: "noOffshoreWindAreas" },
  { layers: ["no-population-fill"], type: "noPopulation" },
  { layers: ["no-income-median-fill"], type: "noIncomeMedian" },
  { layers: ["no-housing-price-fill"], type: "noHousingPrice" },
  { layers: ["no-housing-starts-fill"], type: "noHousingStarts" },
  { layers: ["no-centrality-fill"], type: "noCentrality" },
  { layers: ["no-admin-kommune-fill", "no-admin-fylke-fill"], type: "noAdminBoundaries" },
  ],
  // <codemod:append NO_PACK_CLICK_SLOTS>
};
