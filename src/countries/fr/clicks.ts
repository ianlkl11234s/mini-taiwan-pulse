// 法國國家包：clicks.ts（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { GisLayerEntry } from "../../map/gisClickRegistry";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("FR", n)。 */
export const FR_PACK_CLICK_SLOTS: Readonly<Record<number, readonly GisLayerEntry[]>> = {
  1: [
  { layers: ["anfr-wireless-sites-circle", "anfr-wireless-sites-glow"], type: "anfrWirelessSite" },
  // 法國第 0–6 波（2026-12-05）：點、線在前，面最後（行政界最後）
  { layers: ["fr-sncf-stations-circle"], type: "frSncfStations" },
  { layers: ["fr-railways-line"], type: "frRailways" },
  { layers: ["fr-airports-circle"], type: "frAirports" },
  { layers: ["fr-ports-ports-circle", "fr-ports-lighthouses-circle"], type: "frPorts" },
  { layers: ["fr-main-roads-line"], type: "frMainRoads" },
  { layers: ["fr-road-accidents-circle"], type: "frRoadAccidents" },
  { layers: ["fr-power-plants-circle"], type: "frPowerPlants" },
  { layers: ["fr-power-grid-lines-line", "fr-power-grid-substations-circle"], type: "frPowerGrid" },
  { layers: ["fr-wind-turbines-circle"], type: "frWindTurbines" },
  { layers: ["fr-ev-charging-circle"], type: "frEvCharging" },
  { layers: ["fr-fuel-stations-circle"], type: "frFuelStations" },
  { layers: ["fr-gas-pipelines-natran-line", "fr-gas-pipelines-bdtopo-line"], type: "frGasPipelines" },
  { layers: ["fr-nuclear-sites-circle"], type: "frNuclearSites" },
  { layers: ["fr-earthquakes-circle"], type: "frEarthquakes" },
  { layers: ["fr-landslides-circle"], type: "frLandslides" },
  { layers: ["fr-hydro-stations-circle"], type: "frHydroStations" },
  { layers: ["fr-water-quality-stations-circle"], type: "frWaterQualityStations" },
  { layers: ["fr-coastal-structures-line"], type: "frCoastalStructures" },
  { layers: ["fr-schools-circle"], type: "frSchools" },
  { layers: ["fr-health-facilities-circle"], type: "frHealthFacilities" },
  { layers: ["fr-defibrillators-circle"], type: "frDefibrillators" },
  { layers: ["fr-fire-stations-circle"], type: "frFireStations" },
  { layers: ["fr-police-circle"], type: "frPolice" },
  { layers: ["fr-justice-circle"], type: "frJustice" },
  { layers: ["fr-museums-circle"], type: "frMuseums" },
  { layers: ["fr-cemeteries-circle"], type: "frCemeteries" },
  { layers: ["fr-population-departement-fill", "fr-population-commune-fill"], type: "frPopulation" },
  { layers: ["fr-clay-shrink-swell-fill"], type: "frClayShrinkSwell" },
  { layers: ["fr-parks-national-fill", "fr-parks-regional-fill"], type: "frParks" },
  { layers: ["fr-nature-reserves-national-fill", "fr-nature-reserves-regional-fill"], type: "frNatureReserves" },
  { layers: ["fr-natura2000-habitats-fill", "fr-natura2000-birds-fill"], type: "frNatura2000" },
  { layers: ["fr-ramsar-fill"], type: "frRamsar" },
  { layers: ["fr-biotope-protection-fill"], type: "frBiotopeProtection" },
  { layers: ["fr-admin-departement-fill", "fr-admin-commune-fill"], type: "frAdminBoundaries" },
  ],
  // <codemod:append FR_PACK_CLICK_SLOTS>
};
