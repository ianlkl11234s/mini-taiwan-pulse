// 法國國家包：hosts.tsx（2026-12-05；比照盧森堡國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LayerHookEntry } from "../../layers/layerHookRegistry";
import { FrAdminBoundariesHost, FrPopulationHost, FrSncfStationsHost, FrRailwaysHost, FrAirportsHost, FrPortsHost, FrMainRoadsHost, FrRoadAccidentsHost, FrPowerPlantsHost, FrPowerGridHost, FrWindTurbinesHost, FrEvChargingHost, FrFuelStationsHost, FrGasPipelinesHost, FrNuclearSitesHost, FrEarthquakesHost, FrLandslidesHost, FrClayShrinkSwellHost, FrHydroStationsHost, FrWaterQualityStationsHost, FrCoastalStructuresHost, FrParksHost, FrNatureReservesHost, FrNatura2000Host, FrRamsarHost, FrBiotopeProtectionHost, FrSchoolsHost, FrHealthFacilitiesHost, FrDefibrillatorsHost, FrFireStationsHost, FrPoliceHost, FrJusticeHost, FrMuseumsHost, FrCemeteriesHost, FrTrafficCountsHost, FrLibrariesHost, FrCultureVenuesHost, FrHeritageHost, FrHigherEdHost, FrSocialCareHost, FrGroundwaterStationsHost, FrWaterIntakesHost, FrSeismicZonesHost, FrPowerCapacityHost } from "./franceHosts";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("FR", n)。 */
export const FR_PACK_HOST_SLOTS: Readonly<Record<number, readonly LayerHookEntry[]>> = {
  1: [
  // 法國（2026-12-05 第 0–6 波，規格驅動）
  { id: "useFrAdminBoundariesLayer", keys: ["frAdminBoundaries"], Host: FrAdminBoundariesHost },
  { id: "useFrPopulationLayer", keys: ["frPopulation"], Host: FrPopulationHost },
  { id: "useFrSncfStationsLayer", keys: ["frSncfStations"], Host: FrSncfStationsHost },
  { id: "useFrRailwaysLayer", keys: ["frRailways"], Host: FrRailwaysHost },
  { id: "useFrAirportsLayer", keys: ["frAirports"], Host: FrAirportsHost },
  { id: "useFrPortsLayer", keys: ["frPorts"], Host: FrPortsHost },
  { id: "useFrMainRoadsLayer", keys: ["frMainRoads"], Host: FrMainRoadsHost },
  { id: "useFrRoadAccidentsLayer", keys: ["frRoadAccidents"], Host: FrRoadAccidentsHost },
  { id: "useFrPowerPlantsLayer", keys: ["frPowerPlants"], Host: FrPowerPlantsHost },
  { id: "useFrPowerGridLayer", keys: ["frPowerGrid"], Host: FrPowerGridHost },
  { id: "useFrWindTurbinesLayer", keys: ["frWindTurbines"], Host: FrWindTurbinesHost },
  { id: "useFrEvChargingLayer", keys: ["frEvCharging"], Host: FrEvChargingHost },
  { id: "useFrFuelStationsLayer", keys: ["frFuelStations"], Host: FrFuelStationsHost },
  { id: "useFrGasPipelinesLayer", keys: ["frGasPipelines"], Host: FrGasPipelinesHost },
  { id: "useFrNuclearSitesLayer", keys: ["frNuclearSites"], Host: FrNuclearSitesHost },
  { id: "useFrEarthquakesLayer", keys: ["frEarthquakes"], Host: FrEarthquakesHost },
  { id: "useFrLandslidesLayer", keys: ["frLandslides"], Host: FrLandslidesHost },
  { id: "useFrClayShrinkSwellLayer", keys: ["frClayShrinkSwell"], Host: FrClayShrinkSwellHost },
  { id: "useFrHydroStationsLayer", keys: ["frHydroStations"], Host: FrHydroStationsHost },
  { id: "useFrWaterQualityStationsLayer", keys: ["frWaterQualityStations"], Host: FrWaterQualityStationsHost },
  { id: "useFrCoastalStructuresLayer", keys: ["frCoastalStructures"], Host: FrCoastalStructuresHost },
  { id: "useFrParksLayer", keys: ["frParks"], Host: FrParksHost },
  { id: "useFrNatureReservesLayer", keys: ["frNatureReserves"], Host: FrNatureReservesHost },
  { id: "useFrNatura2000Layer", keys: ["frNatura2000"], Host: FrNatura2000Host },
  { id: "useFrRamsarLayer", keys: ["frRamsar"], Host: FrRamsarHost },
  { id: "useFrBiotopeProtectionLayer", keys: ["frBiotopeProtection"], Host: FrBiotopeProtectionHost },
  { id: "useFrSchoolsLayer", keys: ["frSchools"], Host: FrSchoolsHost },
  { id: "useFrHealthFacilitiesLayer", keys: ["frHealthFacilities"], Host: FrHealthFacilitiesHost },
  { id: "useFrDefibrillatorsLayer", keys: ["frDefibrillators"], Host: FrDefibrillatorsHost },
  { id: "useFrFireStationsLayer", keys: ["frFireStations"], Host: FrFireStationsHost },
  { id: "useFrPoliceLayer", keys: ["frPolice"], Host: FrPoliceHost },
  { id: "useFrJusticeLayer", keys: ["frJustice"], Host: FrJusticeHost },
  { id: "useFrMuseumsLayer", keys: ["frMuseums"], Host: FrMuseumsHost },
  { id: "useFrCemeteriesLayer", keys: ["frCemeteries"], Host: FrCemeteriesHost },
  // 補洞（2026-12-16）
  { id: "useFrTrafficCountsLayer", keys: ["frTrafficCounts"], Host: FrTrafficCountsHost },
  { id: "useFrLibrariesLayer", keys: ["frLibraries"], Host: FrLibrariesHost },
  { id: "useFrCultureVenuesLayer", keys: ["frCultureVenues"], Host: FrCultureVenuesHost },
  { id: "useFrHeritageLayer", keys: ["frHeritage"], Host: FrHeritageHost },
  { id: "useFrHigherEdLayer", keys: ["frHigherEd"], Host: FrHigherEdHost },
  { id: "useFrSocialCareLayer", keys: ["frSocialCare"], Host: FrSocialCareHost },
  { id: "useFrGroundwaterStationsLayer", keys: ["frGroundwaterStations"], Host: FrGroundwaterStationsHost },
  { id: "useFrWaterIntakesLayer", keys: ["frWaterIntakes"], Host: FrWaterIntakesHost },
  { id: "useFrSeismicZonesLayer", keys: ["frSeismicZones"], Host: FrSeismicZonesHost },
  { id: "useFrPowerCapacityLayer", keys: ["frPowerCapacity"], Host: FrPowerCapacityHost },
  ],
  // <codemod:append FR_PACK_HOST_SLOTS>
};
