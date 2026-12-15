// 荷蘭 Layer Host（2026-12-01 第 0–13 波）。比照 countries/ee/estoniaHosts.tsx：一個 key 一個 Host，全部重用 usePhDataLayer。

import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { NL_SPEC_BY_KEY } from "./nlDataLayers";
import type { NlDataKey } from "./keys";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";

/** 規格驅動層（規格見 countries/nl/nlDataLayers.ts），預設透明度取 spec.opacity。 */
function makeNlDataHost(key: NlDataKey): LayerHostComponent {
  const spec = NL_SPEC_BY_KEY[key];
  const hookId = `useNl${key.slice(2)}Layer`;
  const NlDataHost: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId);
    const p = useKeyOverlayParams(key);
    usePhDataLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`]);
    return null;
  };
  return NlDataHost;
}

export const NlAdminBoundariesHost = makeNlDataHost("nlAdminBoundaries");
export const NlPopulationHost = makeNlDataHost("nlPopulation");
export const NlTransitStopsHost = makeNlDataHost("nlTransitStops");
export const NlPortsAirportsHost = makeNlDataHost("nlPortsAirports");
export const NlMainRoadsHost = makeNlDataHost("nlMainRoads");
export const NlRailwaysHost = makeNlDataHost("nlRailways");
export const NlTrafficAccidentsHost = makeNlDataHost("nlTrafficAccidents");
export const NlRoadStructuresHost = makeNlDataHost("nlRoadStructures");
export const NlCyclingNetworkHost = makeNlDataHost("nlCyclingNetwork");
export const NlWaterwaysHost = makeNlDataHost("nlWaterways");
export const NlPowerPlantsHost = makeNlDataHost("nlPowerPlants");
export const NlPowerGridHost = makeNlDataHost("nlPowerGrid");
export const NlWindTurbinesHost = makeNlDataHost("nlWindTurbines");
export const NlEvChargingHost = makeNlDataHost("nlEvCharging");
export const NlFuelStationsHost = makeNlDataHost("nlFuelStations");
export const NlOilGasHost = makeNlDataHost("nlOilGas");
export const NlWaterBoardsHost = makeNlDataHost("nlWaterBoards");
export const NlPrimaryDikesHost = makeNlDataHost("nlPrimaryDikes");
export const NlPumpingStationsHost = makeNlDataHost("nlPumpingStations");
export const NlWastewaterPlantsHost = makeNlDataHost("nlWastewaterPlants");
export const NlGroundwaterWellsHost = makeNlDataHost("nlGroundwaterWells");
export const NlEarthquakesHost = makeNlDataHost("nlEarthquakes");
export const NlHospitalsHost = makeNlDataHost("nlHospitals");
export const NlFireStationsHost = makeNlDataHost("nlFireStations");
export const NlPoliceStationsHost = makeNlDataHost("nlPoliceStations");
export const NlSafetyRegionsHost = makeNlDataHost("nlSafetyRegions");
export const NlNatura2000Host = makeNlDataHost("nlNatura2000");
export const NlNationalParksHost = makeNlDataHost("nlNationalParks");
export const NlRamsarWetlandsHost = makeNlDataHost("nlRamsarWetlands");
export const NlBathingSitesHost = makeNlDataHost("nlBathingSites");
export const NlFisheriesMeasuresHost = makeNlDataHost("nlFisheriesMeasures");
export const NlShellfishPlotsHost = makeNlDataHost("nlShellfishPlots");
export const NlCoastlineHost = makeNlDataHost("nlCoastline");
export const NlMuseumsHost = makeNlDataHost("nlMuseums");
export const NlMonumentsHost = makeNlDataHost("nlMonuments");
export const NlCemeteriesHost = makeNlDataHost("nlCemeteries");
export const NlPostAtmHost = makeNlDataHost("nlPostAtm");
export const NlIndustrialFacilitiesHost = makeNlDataHost("nlIndustrialFacilities");

// 補洞（2026-12-15）
export const NlOffshoreWindHost = makeNlDataHost("nlOffshoreWind");
export const NlShellfishHabitatsHost = makeNlDataHost("nlShellfishHabitats");
export const NlRegionalDikesHost = makeNlDataHost("nlRegionalDikes");
export const NlWaterStationsHost = makeNlDataHost("nlWaterStations");
export const NlBrabantFaultsHost = makeNlDataHost("nlBrabantFaults");
export const NlNavMarksHost = makeNlDataHost("nlNavMarks");
export const NlLighthousesHost = makeNlDataHost("nlLighthouses");
export const NlFerryRoutesHost = makeNlDataHost("nlFerryRoutes");
