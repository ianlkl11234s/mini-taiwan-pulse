// 挪威 Layer Host（2026-12-01 第 0、1、3–7 波）。比照 hosts/unitedStatesHosts.tsx：一個 key 一個 Host，全部重用 usePhDataLayer。

import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { NO_SPEC_BY_KEY } from "./noDataLayers";
import type { NoDataKey } from "./keys";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";

/** 規格驅動層（規格見 data/noDataLayers.ts），預設透明度取 spec.opacity。 */
function makeNoDataHost(key: NoDataKey): LayerHostComponent {
  const spec = NO_SPEC_BY_KEY[key];
  const hookId = `useNo${key.slice(2)}Layer`;
  const NoDataHost: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId);
    const p = useKeyOverlayParams(key);
    usePhDataLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`]);
    return null;
  };
  return NoDataHost;
}

export const NoAdminBoundariesHost = makeNoDataHost("noAdminBoundaries");
export const NoPopulationHost = makeNoDataHost("noPopulation");
export const NoMajorRoadsHost = makeNoDataHost("noMajorRoads");
export const NoRailwaysHost = makeNoDataHost("noRailways");
export const NoTransitStopsHost = makeNoDataHost("noTransitStops");
export const NoAirportsHost = makeNoDataHost("noAirports");
export const NoHydropowerHost = makeNoDataHost("noHydropower");
export const NoPowerGridHost = makeNoDataHost("noPowerGrid");
export const NoWindPowerHost = makeNoDataHost("noWindPower");
export const NoPetroleumHost = makeNoDataHost("noPetroleum");
export const NoFuelChargingHost = makeNoDataHost("noFuelCharging");
export const NoSchoolsHost = makeNoDataHost("noSchools");
export const NoHealthFacilitiesHost = makeNoDataHost("noHealthFacilities");
export const NoProtectedAreasHost = makeNoDataHost("noProtectedAreas");
export const NoGlaciersHost = makeNoDataHost("noGlaciers");
export const NoLandslideEventsHost = makeNoDataHost("noLandslideEvents");
export const NoMountainHutsHost = makeNoDataHost("noMountainHuts");
export const NoContaminatedSitesHost = makeNoDataHost("noContaminatedSites");
export const NoQuickClayHost = makeNoDataHost("noQuickClay");
export const NoHydroStationsHost = makeNoDataHost("noHydroStations");
export const NoDamsHost = makeNoDataHost("noDams");
export const NoWastewaterPlantsHost = makeNoDataHost("noWastewaterPlants");
export const NoAquacultureHost = makeNoDataHost("noAquaculture");
export const NoKindergartensHost = makeNoDataHost("noKindergartens");
export const NoSheltersHost = makeNoDataHost("noShelters");
export const NoPortsHost = makeNoDataHost("noPorts");
export const NoFairwaysHost = makeNoDataHost("noFairways");
export const NoNavLightsHost = makeNoDataHost("noNavLights");
export const NoOffshoreWindAreasHost = makeNoDataHost("noOffshoreWindAreas");
export const NoMaritimeBoundariesHost = makeNoDataHost("noMaritimeBoundaries");
export const NoWaterQualityStationsHost = makeNoDataHost("noWaterQualityStations");
export const NoIndustrialSitesHost = makeNoDataHost("noIndustrialSites");
export const NoFloodProtectionHost = makeNoDataHost("noFloodProtection");
export const NoOutdoorAreasHost = makeNoDataHost("noOutdoorAreas");
export const NoSalmonFjordsHost = makeNoDataHost("noSalmonFjords");
export const NoIncomeMedianHost = makeNoDataHost("noIncomeMedian");
export const NoHousingPriceHost = makeNoDataHost("noHousingPrice");
export const NoHousingStartsHost = makeNoDataHost("noHousingStarts");
export const NoCentralityHost = makeNoDataHost("noCentrality");
