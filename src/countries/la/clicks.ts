// 寮國國家包：clicks.ts。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { GisLayerEntry } from "../../map/gisClickRegistry";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("LA", n)。 */
export const LA_PACK_CLICK_SLOTS: Readonly<Record<number, readonly GisLayerEntry[]>> = {
  1: [
  // 點、線在前，郡級面、行政界最後
  { layers: ["la-villages-circle"], type: "laVillages" },
  { layers: ["la-airports-circle"], type: "laAirports" },
  { layers: ["la-stations-bus-circle", "la-stations-ferry-circle", "la-stations-rail-circle"], type: "laStations" },
  { layers: ["la-bridges-circle", "la-bridges-line"], type: "laBridgesTunnels" },
  { layers: ["la-fuel-circle"], type: "laFuel" },
  { layers: ["la-power-substations-circle", "la-power-generators-circle", "la-power-charging-circle", "la-power-plants-circle", "la-power-lines-line"], type: "laPowerOsm" },
  { layers: ["la-power-plants-gppd-circle"], type: "laPowerPlants" },
  { layers: ["la-earthquakes-circle"], type: "laEarthquakes" },
  { layers: ["la-health-circle"], type: "laHealth" },
  { layers: ["la-covid-circle"], type: "laCovid" },
  { layers: ["la-culture-circle"], type: "laCulture" },
  { layers: ["la-schools-circle"], type: "laSchools" },
  { layers: ["la-finance-circle"], type: "laFinance" },
  { layers: ["la-religion-circle"], type: "laReligion" },
  { layers: ["la-post-telecom-circle"], type: "laPostTelecom" },
  { layers: ["la-nature-spots-circle"], type: "laNatureSpots" },
  { layers: ["la-stay-eat-circle"], type: "laStayEat" },
  { layers: ["la-sez-circle"], type: "laSez" },
  { layers: ["la-markets-circle"], type: "laMarkets" },
  { layers: ["la-emissions-circle"], type: "laEmissions" },
  { layers: ["la-weather-circle"], type: "laWeather" },
  { layers: ["la-roads-line"], type: "laRoads" },
  { layers: ["la-railways-line"], type: "laRailways" },
  { layers: ["la-transmission-line", "la-transmission-planned-line"], type: "laTransmission" },
  { layers: ["la-tracks-line"], type: "laTracks" },
  { layers: ["la-dams-circle", "la-dams-reservoir-line", "la-dams-reservoir-fill"], type: "laDams" },
  { layers: ["la-waterways-line", "la-waterways-water-fill"], type: "laWaterways" },
  { layers: ["la-mining-line", "la-mining-fill"], type: "laMining" },
  { layers: ["la-buildings-hex-fill", "la-buildings-fill"], type: "laBuildings" },
  { layers: ["la-village-census-fill"], type: "laVillageCensus" },
  { layers: ["la-ethno-lao-tai-fill", "la-ethno-mon-khmer-fill", "la-ethno-hmong-mien-fill", "la-ethno-tibeto-fill"], type: "laEthnolinguistic" },
  { layers: ["la-livestock-fill"], type: "laLivestock" },
  { layers: ["la-protected-areas-line", "la-protected-areas-fill"], type: "laProtectedAreas" },
  { layers: ["la-species-grid-fill"], type: "laSpeciesGrid" },
  { layers: ["la-forest-line", "la-forest-fill"], type: "laForest" },
  { layers: ["la-population-fill"], type: "laPopulation" },
  { layers: ["la-ethnic-greg-fill"], type: "laEthnicGreg" },
  { layers: ["la-poverty-fill"], type: "laPoverty" },
  { layers: ["la-soil-ph-fill"], type: "laSoil" },
  { layers: ["la-flood-fill"], type: "laFlood" },
  { layers: ["la-admin-district-line", "la-admin-province-line", "la-admin-country-line", "la-admin-province-fill", "la-admin-district-fill"], type: "laAdminBoundaries" },
  ],
  // <codemod:append LA_PACK_CLICK_SLOTS>
};
