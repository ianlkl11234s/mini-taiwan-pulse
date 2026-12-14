// 瑞士 Layer Host（2026-12-01 第 0–5、11 波）。比照 countries/ee/estoniaHosts.tsx：一個 key 一個 Host，全部重用 usePhDataLayer。

import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { CH_SPEC_BY_KEY } from "./chDataLayers";
import type { ChDataKey } from "./keys";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";

/** 規格驅動層（規格見 countries/ch/chDataLayers.ts），預設透明度取 spec.opacity。 */
function makeChDataHost(key: ChDataKey): LayerHostComponent {
  const spec = CH_SPEC_BY_KEY[key];
  const hookId = `useCh${key.slice(2)}Layer`;
  const ChDataHost: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId);
    const p = useKeyOverlayParams(key);
    usePhDataLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`]);
    return null;
  };
  return ChDataHost;
}

export const ChAdminBoundariesHost = makeChDataHost("chAdminBoundaries");
export const ChPopulationHost = makeChDataHost("chPopulation");
export const ChTransitStopsHost = makeChDataHost("chTransitStops");
export const ChRailwaysHost = makeChDataHost("chRailways");
export const ChMainRoadsHost = makeChDataHost("chMainRoads");
export const ChAirportsHost = makeChDataHost("chAirports");
export const ChPowerPlantsHost = makeChDataHost("chPowerPlants");
export const ChPowerGridHost = makeChDataHost("chPowerGrid");
export const ChRenewablesHost = makeChDataHost("chRenewables");
export const ChGasPipelinesHost = makeChDataHost("chGasPipelines");
export const ChThermalNetworksHost = makeChDataHost("chThermalNetworks");
export const ChFuelStationsHost = makeChDataHost("chFuelStations");
export const ChEarthquakesHost = makeChDataHost("chEarthquakes");
export const ChSeismicZonesHost = makeChDataHost("chSeismicZones");
export const ChHazardIndicationHost = makeChDataHost("chHazardIndication");
export const ChAvalancheAccidentsHost = makeChDataHost("chAvalancheAccidents");
export const ChImisStationsHost = makeChDataHost("chImisStations");
export const ChGlaciersHost = makeChDataHost("chGlaciers");
export const ChNuclearHost = makeChDataHost("chNuclear");
export const ChMajorAccidentHost = makeChDataHost("chMajorAccident");
export const ChRiversHost = makeChDataHost("chRivers");
export const ChHydroStationsHost = makeChDataHost("chHydroStations");
export const ChDamsHost = makeChDataHost("chDams");
export const ChGroundwaterProtectionHost = makeChDataHost("chGroundwaterProtection");
export const ChWaterFacilitiesHost = makeChDataHost("chWaterFacilities");
export const ChWastewaterPlantsHost = makeChDataHost("chWastewaterPlants");
export const ChIncineratorsHost = makeChDataHost("chIncinerators");
export const ChContaminatedSitesHost = makeChDataHost("chContaminatedSites");
export const ChWeatherStationsHost = makeChDataHost("chWeatherStations");
export const ChAirQualityStationsHost = makeChDataHost("chAirQualityStations");
export const ChBathingWaterHost = makeChDataHost("chBathingWater");
export const ChParksHost = makeChDataHost("chParks");
export const ChWildlifeReservesHost = makeChDataHost("chWildlifeReserves");
export const ChFloodplainsHost = makeChDataHost("chFloodplains");
export const ChMoorsHost = makeChDataHost("chMoors");
export const ChAmphibianSitesHost = makeChDataHost("chAmphibianSites");
export const ChDryMeadowsHost = makeChDataHost("chDryMeadows");
export const ChLandscapesBlnHost = makeChDataHost("chLandscapesBln");
export const ChRamsarHost = makeChDataHost("chRamsar");
// 補洞（2026-12-14）
export const ChRhineWaterwayHost = makeChDataHost("chRhineWaterway");
export const ChShippingLinesHost = makeChDataHost("chShippingLines");
export const ChHarboursOsmHost = makeChDataHost("chHarboursOsm");
export const ChNavMarksOsmHost = makeChDataHost("chNavMarksOsm");
export const ChSharedMobilityHost = makeChDataHost("chSharedMobility");
export const ChCycleRoutesHost = makeChDataHost("chCycleRoutes");
export const ChHikingRoutesHost = makeChDataHost("chHikingRoutes");
export const ChDroneZonesHost = makeChDataHost("chDroneZones");
export const ChLeisureFacilitiesHost = makeChDataHost("chLeisureFacilities");
export const ChNaturalSightsHost = makeChDataHost("chNaturalSights");
export const ChUnescoNatureHost = makeChDataHost("chUnescoNature");
export const ChThermalWatersHost = makeChDataHost("chThermalWaters");
export const ChHistoricEarthquakesHost = makeChDataHost("chHistoricEarthquakes");
export const ChNaturalEventsHost = makeChDataHost("chNaturalEvents");
export const ChDeepGeothermalHost = makeChDataHost("chDeepGeothermal");
export const ChWindPotentialHost = makeChDataHost("chWindPotential");
export const ChGaugingStationsHost = makeChDataHost("chGaugingStations");
export const ChGroundwaterStationsHost = makeChDataHost("chGroundwaterStations");
export const ChGroundwaterBodiesHost = makeChDataHost("chGroundwaterBodies");
export const ChContaminatedTransportHost = makeChDataHost("chContaminatedTransport");
export const ChContaminatedMilitaryHost = makeChDataHost("chContaminatedMilitary");
export const ChWildlifeRestZonesHost = makeChDataHost("chWildlifeRestZones");
export const ChProNaturaHost = makeChDataHost("chProNatura");
export const ChWildlifeNetworkHost = makeChDataHost("chWildlifeNetwork");
export const ChAmphibianRoadsHost = makeChDataHost("chAmphibianRoads");
