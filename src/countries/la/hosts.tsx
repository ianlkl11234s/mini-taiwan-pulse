// 寮國國家包：hosts.tsx。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LayerHookEntry } from "../../layers/layerHookRegistry";
import { LaAdminBoundariesHost, LaBuildingsHost, LaVillagesHost, LaPopulationHost, LaVillageCensusHost, LaEthnicGregHost, LaEthnolinguisticHost, LaPovertyHost, LaAirportsHost, LaRoadsHost, LaStationsHost, LaBridgesTunnelsHost, LaRailwaysHost, LaFuelHost, LaPowerOsmHost, LaPowerPlantsHost, LaTransmissionHost, LaProtectedAreasHost, LaSpeciesGridHost, LaForestHost, LaTracksHost, LaSoilHost, LaLivestockHost, LaDamsHost, LaWaterwaysHost, LaEarthquakesHost, LaFloodHost, LaHealthHost, LaCovidHost, LaCultureHost, LaSchoolsHost, LaFinanceHost, LaReligionHost, LaPostTelecomHost, LaNatureSpotsHost, LaStayEatHost, LaMiningHost, LaSezHost, LaMarketsHost, LaEmissionsHost, LaWeatherHost } from "./laosHosts";
import { LaTerrainHost } from "./laRaster";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("LA", n)。 */
export const LA_PACK_HOST_SLOTS: Readonly<Record<number, readonly LayerHookEntry[]>> = {
  1: [
  { id: "useLaAdminBoundariesLayer", keys: ["laAdminBoundaries"], Host: LaAdminBoundariesHost },
  { id: "useLaBuildingsLayer", keys: ["laBuildings"], Host: LaBuildingsHost },
  { id: "useLaVillagesLayer", keys: ["laVillages"], Host: LaVillagesHost },
  { id: "useLaPopulationLayer", keys: ["laPopulation"], Host: LaPopulationHost },
  { id: "useLaVillageCensusLayer", keys: ["laVillageCensus"], Host: LaVillageCensusHost },
  { id: "useLaEthnicGregLayer", keys: ["laEthnicGreg"], Host: LaEthnicGregHost },
  { id: "useLaEthnolinguisticLayer", keys: ["laEthnolinguistic"], Host: LaEthnolinguisticHost },
  { id: "useLaPovertyLayer", keys: ["laPoverty"], Host: LaPovertyHost },
  { id: "useLaAirportsLayer", keys: ["laAirports"], Host: LaAirportsHost },
  { id: "useLaRoadsLayer", keys: ["laRoads"], Host: LaRoadsHost },
  { id: "useLaStationsLayer", keys: ["laStations"], Host: LaStationsHost },
  { id: "useLaBridgesTunnelsLayer", keys: ["laBridgesTunnels"], Host: LaBridgesTunnelsHost },
  { id: "useLaRailwaysLayer", keys: ["laRailways"], Host: LaRailwaysHost },
  { id: "useLaFuelLayer", keys: ["laFuel"], Host: LaFuelHost },
  { id: "useLaPowerOsmLayer", keys: ["laPowerOsm"], Host: LaPowerOsmHost },
  { id: "useLaPowerPlantsLayer", keys: ["laPowerPlants"], Host: LaPowerPlantsHost },
  { id: "useLaTransmissionLayer", keys: ["laTransmission"], Host: LaTransmissionHost },
  { id: "useLaProtectedAreasLayer", keys: ["laProtectedAreas"], Host: LaProtectedAreasHost },
  { id: "useLaSpeciesGridLayer", keys: ["laSpeciesGrid"], Host: LaSpeciesGridHost },
  { id: "useLaForestLayer", keys: ["laForest"], Host: LaForestHost },
  { id: "useLaTracksLayer", keys: ["laTracks"], Host: LaTracksHost },
  { id: "useLaSoilLayer", keys: ["laSoil"], Host: LaSoilHost },
  { id: "useLaLivestockLayer", keys: ["laLivestock"], Host: LaLivestockHost },
  { id: "useLaDamsLayer", keys: ["laDams"], Host: LaDamsHost },
  { id: "useLaWaterwaysLayer", keys: ["laWaterways"], Host: LaWaterwaysHost },
  { id: "useLaEarthquakesLayer", keys: ["laEarthquakes"], Host: LaEarthquakesHost },
  { id: "useLaFloodLayer", keys: ["laFlood"], Host: LaFloodHost },
  { id: "useLaHealthLayer", keys: ["laHealth"], Host: LaHealthHost },
  { id: "useLaCovidLayer", keys: ["laCovid"], Host: LaCovidHost },
  { id: "useLaCultureLayer", keys: ["laCulture"], Host: LaCultureHost },
  { id: "useLaSchoolsLayer", keys: ["laSchools"], Host: LaSchoolsHost },
  { id: "useLaFinanceLayer", keys: ["laFinance"], Host: LaFinanceHost },
  { id: "useLaReligionLayer", keys: ["laReligion"], Host: LaReligionHost },
  { id: "useLaPostTelecomLayer", keys: ["laPostTelecom"], Host: LaPostTelecomHost },
  { id: "useLaNatureSpotsLayer", keys: ["laNatureSpots"], Host: LaNatureSpotsHost },
  { id: "useLaStayEatLayer", keys: ["laStayEat"], Host: LaStayEatHost },
  { id: "useLaMiningLayer", keys: ["laMining"], Host: LaMiningHost },
  { id: "useLaSezLayer", keys: ["laSez"], Host: LaSezHost },
  { id: "useLaMarketsLayer", keys: ["laMarkets"], Host: LaMarketsHost },
  { id: "useLaEmissionsLayer", keys: ["laEmissions"], Host: LaEmissionsHost },
  { id: "useLaWeatherLayer", keys: ["laWeather"], Host: LaWeatherHost },
  { id: "useLaTerrainLayer", keys: ["laTerrain"], Host: LaTerrainHost },
  ],
  // <codemod:append LA_PACK_HOST_SLOTS>
};
