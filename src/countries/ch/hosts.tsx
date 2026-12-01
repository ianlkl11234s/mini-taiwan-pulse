// 瑞士國家包：hosts.tsx（2026-12-01；比照愛沙尼亞國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LayerHookEntry } from "../../layers/layerHookRegistry";
import { ChAdminBoundariesHost, ChAirQualityStationsHost, ChAirportsHost, ChAmphibianSitesHost, ChAvalancheAccidentsHost, ChBathingWaterHost, ChContaminatedSitesHost, ChDamsHost, ChDryMeadowsHost, ChEarthquakesHost, ChFloodplainsHost, ChFuelStationsHost, ChGasPipelinesHost, ChGlaciersHost, ChGroundwaterProtectionHost, ChHazardIndicationHost, ChHydroStationsHost, ChImisStationsHost, ChIncineratorsHost, ChLandscapesBlnHost, ChMainRoadsHost, ChMajorAccidentHost, ChMoorsHost, ChNuclearHost, ChParksHost, ChPopulationHost, ChPowerGridHost, ChPowerPlantsHost, ChRailwaysHost, ChRamsarHost, ChRenewablesHost, ChRiversHost, ChSeismicZonesHost, ChThermalNetworksHost, ChTransitStopsHost, ChWastewaterPlantsHost, ChWaterFacilitiesHost, ChWeatherStationsHost, ChWildlifeReservesHost } from "./switzerlandHosts";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("CH", n)。 */
export const CH_PACK_HOST_SLOTS: Readonly<Record<number, readonly LayerHookEntry[]>> = {
  1: [
  // 瑞士（2026-12-01 第 0–5、11 波，39 層規格驅動）
  { id: "useChAdminBoundariesLayer", keys: ["chAdminBoundaries"], Host: ChAdminBoundariesHost },
  { id: "useChPopulationLayer", keys: ["chPopulation"], Host: ChPopulationHost },
  { id: "useChTransitStopsLayer", keys: ["chTransitStops"], Host: ChTransitStopsHost },
  { id: "useChRailwaysLayer", keys: ["chRailways"], Host: ChRailwaysHost },
  { id: "useChMainRoadsLayer", keys: ["chMainRoads"], Host: ChMainRoadsHost },
  { id: "useChAirportsLayer", keys: ["chAirports"], Host: ChAirportsHost },
  { id: "useChPowerPlantsLayer", keys: ["chPowerPlants"], Host: ChPowerPlantsHost },
  { id: "useChPowerGridLayer", keys: ["chPowerGrid"], Host: ChPowerGridHost },
  { id: "useChRenewablesLayer", keys: ["chRenewables"], Host: ChRenewablesHost },
  { id: "useChGasPipelinesLayer", keys: ["chGasPipelines"], Host: ChGasPipelinesHost },
  { id: "useChThermalNetworksLayer", keys: ["chThermalNetworks"], Host: ChThermalNetworksHost },
  { id: "useChFuelStationsLayer", keys: ["chFuelStations"], Host: ChFuelStationsHost },
  { id: "useChEarthquakesLayer", keys: ["chEarthquakes"], Host: ChEarthquakesHost },
  { id: "useChSeismicZonesLayer", keys: ["chSeismicZones"], Host: ChSeismicZonesHost },
  { id: "useChHazardIndicationLayer", keys: ["chHazardIndication"], Host: ChHazardIndicationHost },
  { id: "useChAvalancheAccidentsLayer", keys: ["chAvalancheAccidents"], Host: ChAvalancheAccidentsHost },
  { id: "useChImisStationsLayer", keys: ["chImisStations"], Host: ChImisStationsHost },
  { id: "useChGlaciersLayer", keys: ["chGlaciers"], Host: ChGlaciersHost },
  { id: "useChNuclearLayer", keys: ["chNuclear"], Host: ChNuclearHost },
  { id: "useChMajorAccidentLayer", keys: ["chMajorAccident"], Host: ChMajorAccidentHost },
  { id: "useChRiversLayer", keys: ["chRivers"], Host: ChRiversHost },
  { id: "useChHydroStationsLayer", keys: ["chHydroStations"], Host: ChHydroStationsHost },
  { id: "useChDamsLayer", keys: ["chDams"], Host: ChDamsHost },
  { id: "useChGroundwaterProtectionLayer", keys: ["chGroundwaterProtection"], Host: ChGroundwaterProtectionHost },
  { id: "useChWaterFacilitiesLayer", keys: ["chWaterFacilities"], Host: ChWaterFacilitiesHost },
  { id: "useChWastewaterPlantsLayer", keys: ["chWastewaterPlants"], Host: ChWastewaterPlantsHost },
  { id: "useChIncineratorsLayer", keys: ["chIncinerators"], Host: ChIncineratorsHost },
  { id: "useChContaminatedSitesLayer", keys: ["chContaminatedSites"], Host: ChContaminatedSitesHost },
  { id: "useChWeatherStationsLayer", keys: ["chWeatherStations"], Host: ChWeatherStationsHost },
  { id: "useChAirQualityStationsLayer", keys: ["chAirQualityStations"], Host: ChAirQualityStationsHost },
  { id: "useChBathingWaterLayer", keys: ["chBathingWater"], Host: ChBathingWaterHost },
  { id: "useChParksLayer", keys: ["chParks"], Host: ChParksHost },
  { id: "useChWildlifeReservesLayer", keys: ["chWildlifeReserves"], Host: ChWildlifeReservesHost },
  { id: "useChFloodplainsLayer", keys: ["chFloodplains"], Host: ChFloodplainsHost },
  { id: "useChMoorsLayer", keys: ["chMoors"], Host: ChMoorsHost },
  { id: "useChAmphibianSitesLayer", keys: ["chAmphibianSites"], Host: ChAmphibianSitesHost },
  { id: "useChDryMeadowsLayer", keys: ["chDryMeadows"], Host: ChDryMeadowsHost },
  { id: "useChLandscapesBlnLayer", keys: ["chLandscapesBln"], Host: ChLandscapesBlnHost },
  { id: "useChRamsarLayer", keys: ["chRamsar"], Host: ChRamsarHost },
  ],
  // <codemod:append CH_PACK_HOST_SLOTS>
};
