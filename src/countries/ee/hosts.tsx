// 愛沙尼亞國家包：hosts.tsx（2026-12-01；比照挪威國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LayerHookEntry } from "../../layers/layerHookRegistry";
import { EeAccommodationHost, EeAdminBoundariesHost, EeBathingSitesHost, EeBridgesHost, EeBuildingsHost, EeBusStopsHost, EeCadastreHost, EeChurchesCemeteriesHost, EeContaminatedSitesHost, EeCultureHost, EeDamsHost, EeFloodZonesHost, EeFuelStationsHost, EeGroundwaterProtectionHost, EeHikingTrailsHost, EeHospitalsHost, EeKeyHabitatsHost, EeMainRoadsHost, EeMiresHost, EeMonumentsHost, EeOffshoreWindHost, EeParkingHost, EePoliceBorderHost, EePopulationHost, EePortsAirportsHost, EePostAtmHost, EePowerLinesHost, EeProtectedAreasHost, EeRailBalticaHost, EeRailwaysHost, EeRescueStationsHost, EeRmkVisitorHost, EeSchoolsHost, EeSheltersHost, EeSocialCareHost, EeSportsHost, EeSpringsKarstHost, EeTrafficAccidentsHost, EeWasteFacilitiesHost, EeWastewaterPlantsHost, EeWaterIntakesHost, EeWindTurbinesHost } from "./estoniaHosts";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("EE", n)。 */
export const EE_PACK_HOST_SLOTS: Readonly<Record<number, readonly LayerHookEntry[]>> = {
  1: [
  // 愛沙尼亞（2026-12-01 第 0、1、3–9 波，42 層規格驅動）
  { id: "useEeAdminBoundariesLayer", keys: ["eeAdminBoundaries"], Host: EeAdminBoundariesHost },
  { id: "useEeBuildingsLayer", keys: ["eeBuildings"], Host: EeBuildingsHost },
  { id: "useEeCadastreLayer", keys: ["eeCadastre"], Host: EeCadastreHost },
  { id: "useEePopulationLayer", keys: ["eePopulation"], Host: EePopulationHost },
  { id: "useEeMainRoadsLayer", keys: ["eeMainRoads"], Host: EeMainRoadsHost },
  { id: "useEeRailwaysLayer", keys: ["eeRailways"], Host: EeRailwaysHost },
  { id: "useEeRailBalticaLayer", keys: ["eeRailBaltica"], Host: EeRailBalticaHost },
  { id: "useEeBusStopsLayer", keys: ["eeBusStops"], Host: EeBusStopsHost },
  { id: "useEeBridgesLayer", keys: ["eeBridges"], Host: EeBridgesHost },
  { id: "useEeParkingLayer", keys: ["eeParking"], Host: EeParkingHost },
  { id: "useEePortsAirportsLayer", keys: ["eePortsAirports"], Host: EePortsAirportsHost },
  { id: "useEeTrafficAccidentsLayer", keys: ["eeTrafficAccidents"], Host: EeTrafficAccidentsHost },
  { id: "useEeSchoolsLayer", keys: ["eeSchools"], Host: EeSchoolsHost },
  { id: "useEeHospitalsLayer", keys: ["eeHospitals"], Host: EeHospitalsHost },
  { id: "useEeSocialCareLayer", keys: ["eeSocialCare"], Host: EeSocialCareHost },
  { id: "useEePowerLinesLayer", keys: ["eePowerLines"], Host: EePowerLinesHost },
  { id: "useEeFuelStationsLayer", keys: ["eeFuelStations"], Host: EeFuelStationsHost },
  { id: "useEeWindTurbinesLayer", keys: ["eeWindTurbines"], Host: EeWindTurbinesHost },
  { id: "useEeOffshoreWindLayer", keys: ["eeOffshoreWind"], Host: EeOffshoreWindHost },
  { id: "useEeDamsLayer", keys: ["eeDams"], Host: EeDamsHost },
  { id: "useEeWaterIntakesLayer", keys: ["eeWaterIntakes"], Host: EeWaterIntakesHost },
  { id: "useEeWastewaterPlantsLayer", keys: ["eeWastewaterPlants"], Host: EeWastewaterPlantsHost },
  { id: "useEeFloodZonesLayer", keys: ["eeFloodZones"], Host: EeFloodZonesHost },
  { id: "useEeSheltersLayer", keys: ["eeShelters"], Host: EeSheltersHost },
  { id: "useEeSpringsKarstLayer", keys: ["eeSpringsKarst"], Host: EeSpringsKarstHost },
  { id: "useEeGroundwaterProtectionLayer", keys: ["eeGroundwaterProtection"], Host: EeGroundwaterProtectionHost },
  { id: "useEeWasteFacilitiesLayer", keys: ["eeWasteFacilities"], Host: EeWasteFacilitiesHost },
  { id: "useEeContaminatedSitesLayer", keys: ["eeContaminatedSites"], Host: EeContaminatedSitesHost },
  { id: "useEeRescueStationsLayer", keys: ["eeRescueStations"], Host: EeRescueStationsHost },
  { id: "useEePoliceBorderLayer", keys: ["eePoliceBorder"], Host: EePoliceBorderHost },
  { id: "useEeSportsLayer", keys: ["eeSports"], Host: EeSportsHost },
  { id: "useEeBathingSitesLayer", keys: ["eeBathingSites"], Host: EeBathingSitesHost },
  { id: "useEeHikingTrailsLayer", keys: ["eeHikingTrails"], Host: EeHikingTrailsHost },
  { id: "useEeRmkVisitorLayer", keys: ["eeRmkVisitor"], Host: EeRmkVisitorHost },
  { id: "useEeAccommodationLayer", keys: ["eeAccommodation"], Host: EeAccommodationHost },
  { id: "useEeCultureLayer", keys: ["eeCulture"], Host: EeCultureHost },
  { id: "useEeMonumentsLayer", keys: ["eeMonuments"], Host: EeMonumentsHost },
  { id: "useEeChurchesCemeteriesLayer", keys: ["eeChurchesCemeteries"], Host: EeChurchesCemeteriesHost },
  { id: "useEePostAtmLayer", keys: ["eePostAtm"], Host: EePostAtmHost },
  { id: "useEeProtectedAreasLayer", keys: ["eeProtectedAreas"], Host: EeProtectedAreasHost },
  { id: "useEeKeyHabitatsLayer", keys: ["eeKeyHabitats"], Host: EeKeyHabitatsHost },
  { id: "useEeMiresLayer", keys: ["eeMires"], Host: EeMiresHost },
  ],
  // <codemod:append EE_PACK_HOST_SLOTS>
};
