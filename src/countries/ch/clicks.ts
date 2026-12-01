// 瑞士國家包：clicks.ts（2026-12-01；比照愛沙尼亞國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { GisLayerEntry } from "../../map/gisClickRegistry";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("CH", n)。 */
export const CH_PACK_CLICK_SLOTS: Readonly<Record<number, readonly GisLayerEntry[]>> = {
  1: [
  // 瑞士（2026-12-01，39 層）：點、線在前，面最後（行政界最後）
  { layers: ["ch-transit-stops-circle"], type: "chTransitStops" },
  { layers: ["ch-railways-line", "ch-railways-nodes-circle"], type: "chRailways" },
  { layers: ["ch-main-roads-haupt-line", "ch-main-roads-national-line"], type: "chMainRoads" },
  { layers: ["ch-airports-circle"], type: "chAirports" },
  { layers: ["ch-power-plants-hydro-circle", "ch-power-plants-circle"], type: "chPowerPlants" },
  { layers: ["ch-power-grid-line", "ch-power-grid-cable-line", "ch-power-grid-stations-circle"], type: "chPowerGrid" },
  { layers: ["ch-renewables-circle"], type: "chRenewables" },
  { layers: ["ch-gas-pipelines-line"], type: "chGasPipelines" },
  { layers: ["ch-thermal-networks-circle"], type: "chThermalNetworks" },
  { layers: ["ch-fuel-pt-circle", "ch-fuel-circle"], type: "chFuelStations" },
  { layers: ["ch-earthquakes-circle"], type: "chEarthquakes" },
  { layers: ["ch-avalanche-accidents-circle"], type: "chAvalancheAccidents" },
  { layers: ["ch-imis-stations-circle"], type: "chImisStations" },
  { layers: ["ch-nuclear-plants-circle"], type: "chNuclear" },
  { layers: ["ch-rivers-line", "ch-rivers-underground-line"], type: "chRivers" },
  { layers: ["ch-hydro-stations-circle"], type: "chHydroStations" },
  { layers: ["ch-dams-circle"], type: "chDams" },
  { layers: ["ch-water-pt-circle", "ch-water-poly-circle"], type: "chWaterFacilities" },
  { layers: ["ch-wastewater-circle"], type: "chWastewaterPlants" },
  { layers: ["ch-incinerators-circle"], type: "chIncinerators" },
  { layers: ["ch-contaminated-sites-circle"], type: "chContaminatedSites" },
  { layers: ["ch-weather-stations-circle"], type: "chWeatherStations" },
  { layers: ["ch-air-quality-stations-circle"], type: "chAirQualityStations" },
  { layers: ["ch-bathing-water-circle"], type: "chBathingWater" },
  { layers: ["ch-amphibian-migration-circle"], type: "chAmphibianSites" },
  { layers: ["ch-population-fill"], type: "chPopulation" },
  { layers: ["ch-seismic-zones-fill", "ch-seismic-ground-fill"], type: "chSeismicZones" },
  { layers: ["ch-hazard-indication-fill"], type: "chHazardIndication" },
  { layers: ["ch-glaciers-fill"], type: "chGlaciers" },
  { layers: ["ch-nuclear-zones-fill"], type: "chNuclear" },
  { layers: ["ch-major-accident-fill"], type: "chMajorAccident" },
  { layers: ["ch-lakes-fill"], type: "chRivers" },
  { layers: ["ch-gw-s3-fill", "ch-gw-s2-fill", "ch-gw-s1-fill", "ch-gw-areal-fill"], type: "chGroundwaterProtection" },
  { layers: ["ch-contaminated-sites-fill"], type: "chContaminatedSites" },
  { layers: ["ch-parks-fill"], type: "chParks" },
  { layers: ["ch-hunting-ban-fill", "ch-bird-reserves-fill"], type: "chWildlifeReserves" },
  { layers: ["ch-floodplains-fill"], type: "chFloodplains" },
  { layers: ["ch-fens-fill", "ch-raised-bogs-fill"], type: "chMoors" },
  { layers: ["ch-amphibian-breeding-fill"], type: "chAmphibianSites" },
  { layers: ["ch-dry-meadows-fill"], type: "chDryMeadows" },
  { layers: ["ch-bln-fill"], type: "chLandscapesBln" },
  { layers: ["ch-ramsar-fill"], type: "chRamsar" },
  { layers: ["ch-admin-kanton-fill", "ch-admin-gemeinde-fill"], type: "chAdminBoundaries" },
  ],
  // <codemod:append CH_PACK_CLICK_SLOTS>
};
