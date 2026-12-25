// 印度 Layer Host（第 0–7 波）。比照 countries/tl/timorLesteHosts.tsx：一個 key 一個 Host，全部重用 usePhDataLayer。

import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { IN_SPEC_BY_KEY } from "./inDataLayers";
import type { InDataKey } from "./keys";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";

/** 規格驅動層（規格見 countries/in/inDataLayers.ts），預設透明度取 spec.opacity。 */
function makeInDataHost(key: InDataKey): LayerHostComponent {
  const spec = IN_SPEC_BY_KEY[key];
  const hookId = `useIn${key.slice(2)}Layer`;
  const InDataHost: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId);
    const p = useKeyOverlayParams(key);
    usePhDataLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`]);
    return null;
  };
  return InDataHost;
}

export const InAdminBoundariesHost = makeInDataHost("inAdminBoundaries");
export const InPopulationHost = makeInDataHost("inPopulation");
export const InPopulationDistrictHost = makeInDataHost("inPopulationDistrict");
export const InStationsHost = makeInDataHost("inStations");
export const InRailwaysHost = makeInDataHost("inRailways");
export const InUrbanRailHost = makeInDataHost("inUrbanRail");
export const InBusStopsHost = makeInDataHost("inBusStops");
export const InMajorRoadsHost = makeInDataHost("inMajorRoads");
export const InAirportsHost = makeInDataHost("inAirports");
export const InPowerPlantsHost = makeInDataHost("inPowerPlants");
export const InPowerGridHost = makeInDataHost("inPowerGrid");
export const InFuelStationsHost = makeInDataHost("inFuelStations");
export const InOilGasHost = makeInDataHost("inOilGas");
export const InPlacesHost = makeInDataHost("inPlaces");
export const InSubdistrictsHost = makeInDataHost("inSubdistricts");
export const InBuiltSurfaceHost = makeInDataHost("inBuiltSurface");
export const InPovertyHost = makeInDataHost("inPoverty");
export const InConstituenciesHost = makeInDataHost("inConstituencies");
export const InBridgesHost = makeInDataHost("inBridges");
export const InTunnelsHost = makeInDataHost("inTunnels");
export const InTrafficSignalsHost = makeInDataHost("inTrafficSignals");
export const InParkingHost = makeInDataHost("inParking");
export const InRoadFacilitiesHost = makeInDataHost("inRoadFacilities");
export const InTollPlazasHost = makeInDataHost("inTollPlazas");
export const InIndustrialHost = makeInDataHost("inIndustrial");
export const InMaritimeHost = makeInDataHost("inMaritime");
export const InGroundwaterHost = makeInDataHost("inGroundwater");
export const InRiversHost = makeInDataHost("inRivers");
export const InWatershedsHost = makeInDataHost("inWatersheds");
export const InWaterFacilitiesHost = makeInDataHost("inWaterFacilities");
export const InDamsHost = makeInDataHost("inDams");
export const InEarthquakesHost = makeInDataHost("inEarthquakes");
export const InDroughtHost = makeInDataHost("inDrought");
export const InWasteDropoffHost = makeInDataHost("inWasteDropoff");
export const InWasteFacilitiesHost = makeInDataHost("inWasteFacilities");
export const InWeatherStationsHost = makeInDataHost("inWeatherStations");
export const InSewageHost = makeInDataHost("inSewage");
export const InPollutionHost = makeInDataHost("inPollution");
export const InSeaLevelHost = makeInDataHost("inSeaLevel");
export const InNuclearHost = makeInDataHost("inNuclear");
export const InFireStationsHost = makeInDataHost("inFireStations");
export const InPoliceHost = makeInDataHost("inPolice");
export const InJusticeHost = makeInDataHost("inJustice");
export const InCrimeHost = makeInDataHost("inCrime");
export const InRoadAccidentsHost = makeInDataHost("inRoadAccidents");
export const InBorderControlHost = makeInDataHost("inBorderControl");
export const InCoalMinesHost = makeInDataHost("inCoalMines");
export const InForestPointsHost = makeInDataHost("inForestPoints");
export const InTrailsHost = makeInDataHost("inTrails");
export const InProtectedAreasHost = makeInDataHost("inProtectedAreas");
export const InWetlandsHost = makeInDataHost("inWetlands");
export const InSpeciesRecordsHost = makeInDataHost("inSpeciesRecords");
