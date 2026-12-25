// 印度 Layer Host（第 0–1 波）。比照 countries/tl/timorLesteHosts.tsx：一個 key 一個 Host，全部重用 usePhDataLayer。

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
