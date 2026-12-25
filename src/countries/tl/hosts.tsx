// 東帝汶國家包：hosts.tsx（2026-12-18；比照馬爾他國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LayerHookEntry } from "../../layers/layerHookRegistry";
import { TlAdminBoundariesHost, TlAirportsOurairportsHost, TlAnpOilGasFieldsHost, TlBanksAtmHost, TlBridgesTunnelsHost, TlBuildingsHost, TlCemeteriesHost, TlCensusSocioeconomicHost, TlCulturalVenuesHost, TlEarthquakesHost, TlFerryRoutesHost, TlFloodExposureHost, TlFuelStationsHost, TlGar15ExposureHost, TlGmwMangrovesHost, TlHazardEventsHost, TlHealthFacilitiesHost, TlHeigitAccessHost, TlHeritageSitesHost, TlIatiAidLocationsHost, TlLandCoverHost, TlMarineEezHost, TlMpiPovertyHost, TlNatureAttractionsHost, TlNdviPostHost, TlOilGasFacilitiesHost, TlParkingHost, TlPlacesHost, TlPopulationHost, TlPopulationSucoHost, TlPortsAirportsHost, TlPostalServicesHost, TlPowerGenerationHost, TlPowerGridHost, TlProtectedAreasHost, TlPublicWorksProjectsHost, TlRoadsHost, TlSchoolGroundsHost, TlSchoolsHost, TlSpeciesOccurrencesHost, TlSportsVenuesHost, TlStayEatHost, TlTrailsTracksHost, TlUrbanTreesHost, TlWaterFacilitiesOsmHost, TlWaterNetworkHost, TlWfpMarketsHost, TlWorshipPlacesHost } from "./timorLesteHosts";
import { makeSeaGridSelectHost, makeSeaRasterHost } from "../../hooks/seaGridHosts";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("TL", n)。 */
export const TL_PACK_HOST_SLOTS: Readonly<Record<number, readonly LayerHookEntry[]>> = {
  1: [
  { id: "useTlLstModis2024Layer", keys: ["tlLstModis2024"], Host: makeSeaGridSelectHost("tlLstModis2024") },
  { id: "useTlTerrainHillshadeLayer", keys: ["tlTerrainHillshade"], Host: makeSeaRasterHost("tlTerrainHillshade") },
  { id: "useTlTerrainReliefLayer", keys: ["tlTerrainRelief"], Host: makeSeaRasterHost("tlTerrainRelief") },
  // 東帝汶（2026-12-18 第 0–8 波，規格驅動）
  { id: "useTlAdminBoundariesLayer", keys: ["tlAdminBoundaries"], Host: TlAdminBoundariesHost },
  { id: "useTlPopulationLayer", keys: ["tlPopulation"], Host: TlPopulationHost },
  { id: "useTlPopulationSucoLayer", keys: ["tlPopulationSuco"], Host: TlPopulationSucoHost },
  { id: "useTlPlacesLayer", keys: ["tlPlaces"], Host: TlPlacesHost },
  { id: "useTlBuildingsLayer", keys: ["tlBuildings"], Host: TlBuildingsHost },
  { id: "useTlLandCoverLayer", keys: ["tlLandCover"], Host: TlLandCoverHost },
  { id: "useTlCensusSocioeconomicLayer", keys: ["tlCensusSocioeconomic"], Host: TlCensusSocioeconomicHost },
  { id: "useTlMpiPovertyLayer", keys: ["tlMpiPoverty"], Host: TlMpiPovertyHost },
  { id: "useTlWfpMarketsLayer", keys: ["tlWfpMarkets"], Host: TlWfpMarketsHost },
  { id: "useTlSchoolsLayer", keys: ["tlSchools"], Host: TlSchoolsHost },
  { id: "useTlSchoolGroundsLayer", keys: ["tlSchoolGrounds"], Host: TlSchoolGroundsHost },
  { id: "useTlSpeciesOccurrencesLayer", keys: ["tlSpeciesOccurrences"], Host: TlSpeciesOccurrencesHost },
  { id: "useTlGmwMangrovesLayer", keys: ["tlGmwMangroves"], Host: TlGmwMangrovesHost },
  { id: "useTlProtectedAreasLayer", keys: ["tlProtectedAreas"], Host: TlProtectedAreasHost },
  { id: "useTlCemeteriesLayer", keys: ["tlCemeteries"], Host: TlCemeteriesHost },
  { id: "useTlCulturalVenuesLayer", keys: ["tlCulturalVenues"], Host: TlCulturalVenuesHost },
  { id: "useTlHeritageSitesLayer", keys: ["tlHeritageSites"], Host: TlHeritageSitesHost },
  { id: "useTlWorshipPlacesLayer", keys: ["tlWorshipPlaces"], Host: TlWorshipPlacesHost },
  { id: "useTlAnpOilGasFieldsLayer", keys: ["tlAnpOilGasFields"], Host: TlAnpOilGasFieldsHost },
  { id: "useTlFuelStationsLayer", keys: ["tlFuelStations"], Host: TlFuelStationsHost },
  { id: "useTlOilGasFacilitiesLayer", keys: ["tlOilGasFacilities"], Host: TlOilGasFacilitiesHost },
  { id: "useTlPowerGenerationLayer", keys: ["tlPowerGeneration"], Host: TlPowerGenerationHost },
  { id: "useTlPowerGridLayer", keys: ["tlPowerGrid"], Host: TlPowerGridHost },
  { id: "useTlNdviPostLayer", keys: ["tlNdviPost"], Host: TlNdviPostHost },
  { id: "useTlUrbanTreesLayer", keys: ["tlUrbanTrees"], Host: TlUrbanTreesHost },
  { id: "useTlEarthquakesLayer", keys: ["tlEarthquakes"], Host: TlEarthquakesHost },
  { id: "useTlFloodExposureLayer", keys: ["tlFloodExposure"], Host: TlFloodExposureHost },
  { id: "useTlGar15ExposureLayer", keys: ["tlGar15Exposure"], Host: TlGar15ExposureHost },
  { id: "useTlHazardEventsLayer", keys: ["tlHazardEvents"], Host: TlHazardEventsHost },
  { id: "useTlHealthFacilitiesLayer", keys: ["tlHealthFacilities"], Host: TlHealthFacilitiesHost },
  { id: "useTlHeigitAccessLayer", keys: ["tlHeigitAccess"], Host: TlHeigitAccessHost },
  { id: "useTlIatiAidLocationsLayer", keys: ["tlIatiAidLocations"], Host: TlIatiAidLocationsHost },
  { id: "useTlPublicWorksProjectsLayer", keys: ["tlPublicWorksProjects"], Host: TlPublicWorksProjectsHost },
  { id: "useTlMarineEezLayer", keys: ["tlMarineEez"], Host: TlMarineEezHost },
  { id: "useTlSportsVenuesLayer", keys: ["tlSportsVenues"], Host: TlSportsVenuesHost },
  { id: "useTlBanksAtmLayer", keys: ["tlBanksAtm"], Host: TlBanksAtmHost },
  { id: "useTlPostalServicesLayer", keys: ["tlPostalServices"], Host: TlPostalServicesHost },
  { id: "useTlNatureAttractionsLayer", keys: ["tlNatureAttractions"], Host: TlNatureAttractionsHost },
  { id: "useTlStayEatLayer", keys: ["tlStayEat"], Host: TlStayEatHost },
  { id: "useTlRoadsLayer", keys: ["tlRoads"], Host: TlRoadsHost },
  { id: "useTlTrailsTracksLayer", keys: ["tlTrailsTracks"], Host: TlTrailsTracksHost },
  { id: "useTlBridgesTunnelsLayer", keys: ["tlBridgesTunnels"], Host: TlBridgesTunnelsHost },
  { id: "useTlFerryRoutesLayer", keys: ["tlFerryRoutes"], Host: TlFerryRoutesHost },
  { id: "useTlParkingLayer", keys: ["tlParking"], Host: TlParkingHost },
  { id: "useTlPortsAirportsLayer", keys: ["tlPortsAirports"], Host: TlPortsAirportsHost },
  { id: "useTlAirportsOurairportsLayer", keys: ["tlAirportsOurairports"], Host: TlAirportsOurairportsHost },
  { id: "useTlWaterNetworkLayer", keys: ["tlWaterNetwork"], Host: TlWaterNetworkHost },
  { id: "useTlWaterFacilitiesOsmLayer", keys: ["tlWaterFacilitiesOsm"], Host: TlWaterFacilitiesOsmHost },
  ],
  // <codemod:append TL_PACK_HOST_SLOTS>
};
