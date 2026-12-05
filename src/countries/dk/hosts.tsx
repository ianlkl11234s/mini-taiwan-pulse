// 丹麥國家包：hosts.tsx（2026-12-05；比照芬蘭國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LayerHookEntry } from "../../layers/layerHookRegistry";
import { DkAccommodationOsmHost, DkAdminBoundariesHost, DkAfforestationHost, DkAirportsHost, DkAnimalCareOsmHost, DkBathingWatersHost, DkBnboHost, DkCareHomesOsmHost, DkChildcareOsmHost, DkCoastalZoneHost, DkCultureOsmHost, DkCycleRoutesOsmHost, DkEarthquakesHost, DkFinancePostOsmHost, DkFireStationsOsmHost, DkFuelStationsOsmHost, DkHealthFacilitiesHost, DkHeatPlanHost, DkHeritageHost, DkIndustrialZonesHost, DkJusticeOsmHost, DkLevelCrossingsHost, DkMarinePlanHost, DkMaritimeZonesHost, DkNatura2000Host, DkOilGasHost, DkParksOsmHost, DkPoliceOsmHost, DkPopulationHost, DkPortsHost, DkPowerPlantsJrcHost, DkProtectedAreasHost, DkRailStationsOsmHost, DkRailStructuresHost, DkRailwaysHost, DkRecyclingOsmHost, DkRiversHost, DkRoadsHost, DkSchoolsHost, DkSportsOsmHost, DkSubstationsHost, DkWasteFacilitiesOsmHost, DkWastewaterPlantsHost, DkWaterSupplyAreasHost, DkWindChargingOsmHost, DkWorshipOsmHost, DkZoningHost } from "./denmarkHosts";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("DK", n)。 */
export const DK_PACK_HOST_SLOTS: Readonly<Record<number, readonly LayerHookEntry[]>> = {
  1: [
  // 丹麥（2026-12-05 第 0–11 波，規格驅動）
  { id: "useDkAdminBoundariesLayer", keys: ["dkAdminBoundaries"], Host: DkAdminBoundariesHost },
  { id: "useDkPopulationLayer", keys: ["dkPopulation"], Host: DkPopulationHost },
  { id: "useDkRoadsLayer", keys: ["dkRoads"], Host: DkRoadsHost },
  { id: "useDkRailwaysLayer", keys: ["dkRailways"], Host: DkRailwaysHost },
  { id: "useDkRailStationsOsmLayer", keys: ["dkRailStationsOsm"], Host: DkRailStationsOsmHost },
  { id: "useDkAirportsLayer", keys: ["dkAirports"], Host: DkAirportsHost },
  { id: "useDkPortsLayer", keys: ["dkPorts"], Host: DkPortsHost },
  { id: "useDkLevelCrossingsLayer", keys: ["dkLevelCrossings"], Host: DkLevelCrossingsHost },
  { id: "useDkRailStructuresLayer", keys: ["dkRailStructures"], Host: DkRailStructuresHost },
  { id: "useDkSchoolsLayer", keys: ["dkSchools"], Host: DkSchoolsHost },
  { id: "useDkHealthFacilitiesLayer", keys: ["dkHealthFacilities"], Host: DkHealthFacilitiesHost },
  { id: "useDkSubstationsLayer", keys: ["dkSubstations"], Host: DkSubstationsHost },
  { id: "useDkPowerPlantsJrcLayer", keys: ["dkPowerPlantsJrc"], Host: DkPowerPlantsJrcHost },
  { id: "useDkOilGasLayer", keys: ["dkOilGas"], Host: DkOilGasHost },
  { id: "useDkHeatPlanLayer", keys: ["dkHeatPlan"], Host: DkHeatPlanHost },
  { id: "useDkZoningLayer", keys: ["dkZoning"], Host: DkZoningHost },
  { id: "useDkIndustrialZonesLayer", keys: ["dkIndustrialZones"], Host: DkIndustrialZonesHost },
  { id: "useDkWastewaterPlantsLayer", keys: ["dkWastewaterPlants"], Host: DkWastewaterPlantsHost },
  { id: "useDkRiversLayer", keys: ["dkRivers"], Host: DkRiversHost },
  { id: "useDkBnboLayer", keys: ["dkBnbo"], Host: DkBnboHost },
  { id: "useDkWaterSupplyAreasLayer", keys: ["dkWaterSupplyAreas"], Host: DkWaterSupplyAreasHost },
  { id: "useDkBathingWatersLayer", keys: ["dkBathingWaters"], Host: DkBathingWatersHost },
  { id: "useDkProtectedAreasLayer", keys: ["dkProtectedAreas"], Host: DkProtectedAreasHost },
  { id: "useDkNatura2000Layer", keys: ["dkNatura2000"], Host: DkNatura2000Host },
  { id: "useDkAfforestationLayer", keys: ["dkAfforestation"], Host: DkAfforestationHost },
  { id: "useDkMarinePlanLayer", keys: ["dkMarinePlan"], Host: DkMarinePlanHost },
  { id: "useDkMaritimeZonesLayer", keys: ["dkMaritimeZones"], Host: DkMaritimeZonesHost },
  { id: "useDkCoastalZoneLayer", keys: ["dkCoastalZone"], Host: DkCoastalZoneHost },
  { id: "useDkEarthquakesLayer", keys: ["dkEarthquakes"], Host: DkEarthquakesHost },
  { id: "useDkHeritageLayer", keys: ["dkHeritage"], Host: DkHeritageHost },
  { id: "useDkCycleRoutesOsmLayer", keys: ["dkCycleRoutesOsm"], Host: DkCycleRoutesOsmHost },
  { id: "useDkWindChargingOsmLayer", keys: ["dkWindChargingOsm"], Host: DkWindChargingOsmHost },
  { id: "useDkFuelStationsOsmLayer", keys: ["dkFuelStationsOsm"], Host: DkFuelStationsOsmHost },
  { id: "useDkChildcareOsmLayer", keys: ["dkChildcareOsm"], Host: DkChildcareOsmHost },
  { id: "useDkCareHomesOsmLayer", keys: ["dkCareHomesOsm"], Host: DkCareHomesOsmHost },
  { id: "useDkFireStationsOsmLayer", keys: ["dkFireStationsOsm"], Host: DkFireStationsOsmHost },
  { id: "useDkPoliceOsmLayer", keys: ["dkPoliceOsm"], Host: DkPoliceOsmHost },
  { id: "useDkJusticeOsmLayer", keys: ["dkJusticeOsm"], Host: DkJusticeOsmHost },
  { id: "useDkParksOsmLayer", keys: ["dkParksOsm"], Host: DkParksOsmHost },
  { id: "useDkSportsOsmLayer", keys: ["dkSportsOsm"], Host: DkSportsOsmHost },
  { id: "useDkAccommodationOsmLayer", keys: ["dkAccommodationOsm"], Host: DkAccommodationOsmHost },
  { id: "useDkWorshipOsmLayer", keys: ["dkWorshipOsm"], Host: DkWorshipOsmHost },
  { id: "useDkCultureOsmLayer", keys: ["dkCultureOsm"], Host: DkCultureOsmHost },
  { id: "useDkFinancePostOsmLayer", keys: ["dkFinancePostOsm"], Host: DkFinancePostOsmHost },
  { id: "useDkAnimalCareOsmLayer", keys: ["dkAnimalCareOsm"], Host: DkAnimalCareOsmHost },
  { id: "useDkRecyclingOsmLayer", keys: ["dkRecyclingOsm"], Host: DkRecyclingOsmHost },
  { id: "useDkWasteFacilitiesOsmLayer", keys: ["dkWasteFacilitiesOsm"], Host: DkWasteFacilitiesOsmHost },
  ],
  // <codemod:append DK_PACK_HOST_SLOTS>
};
