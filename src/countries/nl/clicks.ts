// 荷蘭國家包：clicks.ts（2026-12-01；比照愛沙尼亞國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { GisLayerEntry } from "../../map/gisClickRegistry";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("NL", n)。 */
export const NL_PACK_CLICK_SLOTS: Readonly<Record<number, readonly GisLayerEntry[]>> = {
  1: [
  // 荷蘭（2026-12-01，38 層）：點、線在前，面最後（轄區→水利會→人口→行政界）
  { layers: ["nl-admin-wijk-line", "nl-admin-gemeente-line", "nl-admin-provincie-line", "nl-admin-country-line"], type: "nlAdminBoundaries" },
  { layers: ["nl-transit-stops-circle"], type: "nlTransitStops" },
  { layers: ["nl-main-roads-prov-line", "nl-main-roads-rijk-line"], type: "nlMainRoads" },
  { layers: ["nl-railways-line", "nl-railways-stations-circle"], type: "nlRailways" },
  { layers: ["nl-traffic-accidents-circle"], type: "nlTrafficAccidents" },
  { layers: ["nl-cycling-network-line"], type: "nlCyclingNetwork" },
  { layers: ["nl-waterways-line"], type: "nlWaterways" },
  { layers: ["nl-power-plants-circle", "nl-power-plants-pt-circle"], type: "nlPowerPlants" },
  { layers: ["nl-power-grid-line", "nl-power-grid-cable-line", "nl-power-substations-circle", "nl-power-substations-pt-circle"], type: "nlPowerGrid" },
  { layers: ["nl-wind-turbines-circle"], type: "nlWindTurbines" },
  { layers: ["nl-ev-charging-circle"], type: "nlEvCharging" },
  { layers: ["nl-fuel-circle", "nl-fuel-pt-circle"], type: "nlFuelStations" },
  { layers: ["nl-oil-gas-circle"], type: "nlOilGas" },
  { layers: ["nl-water-boards-line"], type: "nlWaterBoards" },
  { layers: ["nl-primary-dikes-line"], type: "nlPrimaryDikes" },
  { layers: ["nl-pumping-stations-circle"], type: "nlPumpingStations" },
  { layers: ["nl-wastewater-circle"], type: "nlWastewaterPlants" },
  { layers: ["nl-groundwater-wells-circle"], type: "nlGroundwaterWells" },
  { layers: ["nl-earthquakes-circle"], type: "nlEarthquakes" },
  { layers: ["nl-hospitals-circle"], type: "nlHospitals" },
  { layers: ["nl-fire-circle", "nl-fire-pt-circle"], type: "nlFireStations" },
  { layers: ["nl-police-circle", "nl-police-pt-circle"], type: "nlPoliceStations" },
  { layers: ["nl-safety-regions-line", "nl-arrondissement-line"], type: "nlSafetyRegions" },
  { layers: ["nl-bathing-circle"], type: "nlBathingSites" },
  { layers: ["nl-fisheries-line"], type: "nlFisheriesMeasures" },
  { layers: ["nl-coastline-line"], type: "nlCoastline" },
  { layers: ["nl-museums-circle"], type: "nlMuseums" },
  { layers: ["nl-monuments-circle"], type: "nlMonuments" },
  { layers: ["nl-cemeteries-circle"], type: "nlCemeteries" },
  { layers: ["nl-post-circle", "nl-atm-circle", "nl-bank-circle"], type: "nlPostAtm" },
  { layers: ["nl-industrial-circle"], type: "nlIndustrialFacilities" },
  { layers: ["nl-airports-fill", "nl-ports-fill"], type: "nlPortsAirports" },
  { layers: ["nl-road-structures-fill"], type: "nlRoadStructures" },
  { layers: ["nl-natura2000-fill"], type: "nlNatura2000" },
  { layers: ["nl-national-parks-fill"], type: "nlNationalParks" },
  { layers: ["nl-ramsar-fill"], type: "nlRamsarWetlands" },
  { layers: ["nl-fisheries-fill"], type: "nlFisheriesMeasures" },
  { layers: ["nl-shellfish-fill"], type: "nlShellfishPlots" },
  { layers: ["nl-safety-regions-fill"], type: "nlSafetyRegions" },
  { layers: ["nl-water-boards-fill"], type: "nlWaterBoards" },
  { layers: ["nl-population-fill"], type: "nlPopulation" },
  { layers: ["nl-admin-provincie-fill", "nl-admin-gemeente-fill", "nl-admin-wijk-fill"], type: "nlAdminBoundaries" },
  ],
  // <codemod:append NL_PACK_CLICK_SLOTS>
};
