// 印度國家包：clicks.ts。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { GisLayerEntry } from "../../map/gisClickRegistry";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("IN", n)。 */
export const IN_PACK_CLICK_SLOTS: Readonly<Record<number, readonly GisLayerEntry[]>> = {
  1: [
  // 點、線在前，人口面、行政界最後
  { layers: ["in-places-circle"], type: "inPlaces" },
  { layers: ["in-earthquakes-circle"], type: "inEarthquakes" },
  { layers: ["in-dams-circle"], type: "inDams" },
  { layers: ["in-toll-plazas-circle"], type: "inTollPlazas" },
  { layers: ["in-traffic-signals-circle"], type: "inTrafficSignals" },
  { layers: ["in-parking-circle"], type: "inParking" },
  { layers: ["in-road-facilities-circle"], type: "inRoadFacilities" },
  { layers: ["in-water-facilities-circle"], type: "inWaterFacilities" },
  { layers: ["in-groundwater-circle"], type: "inGroundwater" },
  { layers: ["in-stations-circle"], type: "inStations" },
  { layers: ["in-urban-rail-stations-circle", "in-urban-rail-entrances-circle"], type: "inUrbanRail" },
  { layers: ["in-airports-circle", "in-airports-heliport-circle"], type: "inAirports" },
  { layers: ["in-power-plants-circle"], type: "inPowerPlants" },
  { layers: ["in-oil-gas-facilities-circle", "in-oil-gas-pipelines-line"], type: "inOilGas" },
  { layers: ["in-power-grid-substations-circle", "in-power-grid-lines-line"], type: "inPowerGrid" },
  { layers: ["in-fuel-stations-circle"], type: "inFuelStations" },
  { layers: ["in-bus-stops-circle"], type: "inBusStops" },
  { layers: ["in-bridges-line"], type: "inBridges" },
  { layers: ["in-tunnels-line"], type: "inTunnels" },
  { layers: ["in-rivers-line"], type: "inRivers" },
  { layers: ["in-railways-line"], type: "inRailways" },
  { layers: ["in-major-roads-line"], type: "inMajorRoads" },
  { layers: ["in-industrial-circle", "in-industrial-centroids-circle", "in-industrial-fill"], type: "inIndustrial" },
  { layers: ["in-bridges-r5-fill", "in-bridges-r4-fill"], type: "inBridges" },
  { layers: ["in-built-r6-fill", "in-built-r5-fill"], type: "inBuiltSurface" },
  { layers: ["in-population-r6-fill", "in-population-r5-fill"], type: "inPopulation" },
  { layers: ["in-population-district-fill"], type: "inPopulationDistrict" },
  { layers: ["in-poverty-fill"], type: "inPoverty" },
  { layers: ["in-constituencies-line", "in-constituencies-fill"], type: "inConstituencies" },
  { layers: ["in-subdistricts-line", "in-subdistricts-fill"], type: "inSubdistricts" },
  { layers: ["in-watersheds-line", "in-watersheds-fill"], type: "inWatersheds" },
  { layers: ["in-maritime-12nm-line", "in-maritime-200nm-line", "in-maritime-12nm-fill", "in-maritime-200nm-fill"], type: "inMaritime" },
  { layers: ["in-admin-district-line", "in-admin-state-line", "in-admin-country-line", "in-admin-district-fill", "in-admin-state-fill"], type: "inAdminBoundaries" },
  ],
  // <codemod:append IN_PACK_CLICK_SLOTS>
};
