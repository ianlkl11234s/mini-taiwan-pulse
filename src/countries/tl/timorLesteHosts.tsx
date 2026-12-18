// 東帝汶 Layer Host（2026-12-18 第 0–8 波）。比照 countries/mt/maltaHosts.tsx：一個 key 一個 Host，全部重用 usePhDataLayer。

import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { TL_SPEC_BY_KEY } from "./tlDataLayers";
import type { TlDataKey } from "./keys";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";

/** 規格驅動層（規格見 countries/tl/tlDataLayers.ts），預設透明度取 spec.opacity。 */
function makeTlDataHost(key: TlDataKey): LayerHostComponent {
  const spec = TL_SPEC_BY_KEY[key];
  const hookId = `useTl${key.slice(2)}Layer`;
  const TlDataHost: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId);
    const p = useKeyOverlayParams(key);
    usePhDataLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`]);
    return null;
  };
  return TlDataHost;
}

export const TlAdminBoundariesHost = makeTlDataHost("tlAdminBoundaries");
export const TlPopulationHost = makeTlDataHost("tlPopulation");
export const TlPopulationSucoHost = makeTlDataHost("tlPopulationSuco");
export const TlPlacesHost = makeTlDataHost("tlPlaces");
export const TlBuildingsHost = makeTlDataHost("tlBuildings");
export const TlLandCoverHost = makeTlDataHost("tlLandCover");
export const TlCensusSocioeconomicHost = makeTlDataHost("tlCensusSocioeconomic");
export const TlMpiPovertyHost = makeTlDataHost("tlMpiPoverty");
export const TlWfpMarketsHost = makeTlDataHost("tlWfpMarkets");
export const TlSchoolsHost = makeTlDataHost("tlSchools");
export const TlSchoolGroundsHost = makeTlDataHost("tlSchoolGrounds");
export const TlSpeciesOccurrencesHost = makeTlDataHost("tlSpeciesOccurrences");
export const TlGmwMangrovesHost = makeTlDataHost("tlGmwMangroves");
export const TlProtectedAreasHost = makeTlDataHost("tlProtectedAreas");
export const TlCemeteriesHost = makeTlDataHost("tlCemeteries");
export const TlCulturalVenuesHost = makeTlDataHost("tlCulturalVenues");
export const TlHeritageSitesHost = makeTlDataHost("tlHeritageSites");
export const TlWorshipPlacesHost = makeTlDataHost("tlWorshipPlaces");
export const TlAnpOilGasFieldsHost = makeTlDataHost("tlAnpOilGasFields");
export const TlFuelStationsHost = makeTlDataHost("tlFuelStations");
export const TlOilGasFacilitiesHost = makeTlDataHost("tlOilGasFacilities");
export const TlPowerGenerationHost = makeTlDataHost("tlPowerGeneration");
export const TlPowerGridHost = makeTlDataHost("tlPowerGrid");
export const TlNdviPostHost = makeTlDataHost("tlNdviPost");
export const TlUrbanTreesHost = makeTlDataHost("tlUrbanTrees");
export const TlEarthquakesHost = makeTlDataHost("tlEarthquakes");
export const TlFloodExposureHost = makeTlDataHost("tlFloodExposure");
export const TlGar15ExposureHost = makeTlDataHost("tlGar15Exposure");
export const TlHazardEventsHost = makeTlDataHost("tlHazardEvents");
export const TlHealthFacilitiesHost = makeTlDataHost("tlHealthFacilities");
export const TlHeigitAccessHost = makeTlDataHost("tlHeigitAccess");
export const TlIatiAidLocationsHost = makeTlDataHost("tlIatiAidLocations");
export const TlPublicWorksProjectsHost = makeTlDataHost("tlPublicWorksProjects");
export const TlMarineEezHost = makeTlDataHost("tlMarineEez");
export const TlSportsVenuesHost = makeTlDataHost("tlSportsVenues");
export const TlBanksAtmHost = makeTlDataHost("tlBanksAtm");
export const TlPostalServicesHost = makeTlDataHost("tlPostalServices");
export const TlNatureAttractionsHost = makeTlDataHost("tlNatureAttractions");
export const TlStayEatHost = makeTlDataHost("tlStayEat");
export const TlRoadsHost = makeTlDataHost("tlRoads");
export const TlTrailsTracksHost = makeTlDataHost("tlTrailsTracks");
export const TlBridgesTunnelsHost = makeTlDataHost("tlBridgesTunnels");
export const TlFerryRoutesHost = makeTlDataHost("tlFerryRoutes");
export const TlParkingHost = makeTlDataHost("tlParking");
export const TlPortsAirportsHost = makeTlDataHost("tlPortsAirports");
export const TlAirportsOurairportsHost = makeTlDataHost("tlAirportsOurairports");
export const TlWaterNetworkHost = makeTlDataHost("tlWaterNetwork");
export const TlWaterFacilitiesOsmHost = makeTlDataHost("tlWaterFacilitiesOsm");
