// 寮國 Layer Host（第 0–7 波）。比照 countries/in/indiaHosts.tsx：一個 key 一個 Host，全部重用 usePhDataLayer。

import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { LA_SPEC_BY_KEY } from "./laDataLayers";
import type { LaDataKey } from "./keys";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";

/** 規格驅動層（規格見 countries/in/laDataLayers.ts），預設透明度取 spec.opacity。 */
function makeLaDataHost(key: LaDataKey): LayerHostComponent {
  const spec = LA_SPEC_BY_KEY[key];
  const hookId = `useLa${key.slice(2)}Layer`;
  const LaDataHost: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId);
    const p = useKeyOverlayParams(key);
    usePhDataLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`]);
    return null;
  };
  return LaDataHost;
}

export const LaAdminBoundariesHost = makeLaDataHost("laAdminBoundaries");
export const LaBuildingsHost = makeLaDataHost("laBuildings");
export const LaVillagesHost = makeLaDataHost("laVillages");
export const LaPopulationHost = makeLaDataHost("laPopulation");
export const LaVillageCensusHost = makeLaDataHost("laVillageCensus");
export const LaEthnicGregHost = makeLaDataHost("laEthnicGreg");
export const LaEthnolinguisticHost = makeLaDataHost("laEthnolinguistic");
export const LaPovertyHost = makeLaDataHost("laPoverty");
export const LaAirportsHost = makeLaDataHost("laAirports");
export const LaRoadsHost = makeLaDataHost("laRoads");
export const LaStationsHost = makeLaDataHost("laStations");
export const LaBridgesTunnelsHost = makeLaDataHost("laBridgesTunnels");
export const LaRailwaysHost = makeLaDataHost("laRailways");
export const LaFuelHost = makeLaDataHost("laFuel");
export const LaPowerOsmHost = makeLaDataHost("laPowerOsm");
export const LaPowerPlantsHost = makeLaDataHost("laPowerPlants");
export const LaTransmissionHost = makeLaDataHost("laTransmission");
export const LaProtectedAreasHost = makeLaDataHost("laProtectedAreas");
export const LaSpeciesGridHost = makeLaDataHost("laSpeciesGrid");
export const LaForestHost = makeLaDataHost("laForest");
export const LaTracksHost = makeLaDataHost("laTracks");
export const LaSoilHost = makeLaDataHost("laSoil");
export const LaLivestockHost = makeLaDataHost("laLivestock");
export const LaDamsHost = makeLaDataHost("laDams");
export const LaWaterwaysHost = makeLaDataHost("laWaterways");
export const LaEarthquakesHost = makeLaDataHost("laEarthquakes");
export const LaFloodHost = makeLaDataHost("laFlood");
export const LaHealthHost = makeLaDataHost("laHealth");
export const LaCovidHost = makeLaDataHost("laCovid");
export const LaCultureHost = makeLaDataHost("laCulture");
export const LaSchoolsHost = makeLaDataHost("laSchools");
export const LaFinanceHost = makeLaDataHost("laFinance");
export const LaReligionHost = makeLaDataHost("laReligion");
export const LaPostTelecomHost = makeLaDataHost("laPostTelecom");
export const LaNatureSpotsHost = makeLaDataHost("laNatureSpots");
export const LaStayEatHost = makeLaDataHost("laStayEat");
export const LaMiningHost = makeLaDataHost("laMining");
export const LaSezHost = makeLaDataHost("laSez");
export const LaMarketsHost = makeLaDataHost("laMarkets");
export const LaEmissionsHost = makeLaDataHost("laEmissions");
export const LaWeatherHost = makeLaDataHost("laWeather");
