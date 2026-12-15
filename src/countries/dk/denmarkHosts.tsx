// 丹麥 Layer Host（2026-12-05 第 0–11 波）。比照 countries/fi/finlandHosts.tsx：一個 key 一個 Host，全部重用 usePhDataLayer。

import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { DK_SPEC_BY_KEY } from "./dkDataLayers";
import type { DkDataKey } from "./keys";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";

/** 規格驅動層（規格見 countries/dk/dkDataLayers.ts），預設透明度取 spec.opacity。 */
function makeDkDataHost(key: DkDataKey): LayerHostComponent {
  const spec = DK_SPEC_BY_KEY[key];
  const hookId = `useDk${key.slice(2)}Layer`;
  const DkDataHost: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId);
    const p = useKeyOverlayParams(key);
    usePhDataLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`]);
    return null;
  };
  return DkDataHost;
}

export const DkAdminBoundariesHost = makeDkDataHost("dkAdminBoundaries");
export const DkPopulationHost = makeDkDataHost("dkPopulation");
export const DkRoadsHost = makeDkDataHost("dkRoads");
export const DkRailwaysHost = makeDkDataHost("dkRailways");
export const DkRailStationsOsmHost = makeDkDataHost("dkRailStationsOsm");
export const DkAirportsHost = makeDkDataHost("dkAirports");
export const DkPortsHost = makeDkDataHost("dkPorts");
export const DkLevelCrossingsHost = makeDkDataHost("dkLevelCrossings");
export const DkRailStructuresHost = makeDkDataHost("dkRailStructures");
export const DkSchoolsHost = makeDkDataHost("dkSchools");
export const DkHealthFacilitiesHost = makeDkDataHost("dkHealthFacilities");
export const DkSubstationsHost = makeDkDataHost("dkSubstations");
export const DkPowerPlantsJrcHost = makeDkDataHost("dkPowerPlantsJrc");
export const DkOilGasHost = makeDkDataHost("dkOilGas");
export const DkHeatPlanHost = makeDkDataHost("dkHeatPlan");
export const DkZoningHost = makeDkDataHost("dkZoning");
export const DkIndustrialZonesHost = makeDkDataHost("dkIndustrialZones");
export const DkWastewaterPlantsHost = makeDkDataHost("dkWastewaterPlants");
export const DkRiversHost = makeDkDataHost("dkRivers");
export const DkBnboHost = makeDkDataHost("dkBnbo");
export const DkWaterSupplyAreasHost = makeDkDataHost("dkWaterSupplyAreas");
export const DkBathingWatersHost = makeDkDataHost("dkBathingWaters");
export const DkProtectedAreasHost = makeDkDataHost("dkProtectedAreas");
export const DkNatura2000Host = makeDkDataHost("dkNatura2000");
export const DkAfforestationHost = makeDkDataHost("dkAfforestation");
export const DkMarinePlanHost = makeDkDataHost("dkMarinePlan");
export const DkMaritimeZonesHost = makeDkDataHost("dkMaritimeZones");
export const DkCoastalZoneHost = makeDkDataHost("dkCoastalZone");
export const DkEarthquakesHost = makeDkDataHost("dkEarthquakes");
export const DkHeritageHost = makeDkDataHost("dkHeritage");
export const DkCycleRoutesOsmHost = makeDkDataHost("dkCycleRoutesOsm");
export const DkWindChargingOsmHost = makeDkDataHost("dkWindChargingOsm");
export const DkFuelStationsOsmHost = makeDkDataHost("dkFuelStationsOsm");
export const DkChildcareOsmHost = makeDkDataHost("dkChildcareOsm");
export const DkCareHomesOsmHost = makeDkDataHost("dkCareHomesOsm");
export const DkFireStationsOsmHost = makeDkDataHost("dkFireStationsOsm");
export const DkPoliceOsmHost = makeDkDataHost("dkPoliceOsm");
export const DkJusticeOsmHost = makeDkDataHost("dkJusticeOsm");
export const DkParksOsmHost = makeDkDataHost("dkParksOsm");
export const DkSportsOsmHost = makeDkDataHost("dkSportsOsm");
export const DkAccommodationOsmHost = makeDkDataHost("dkAccommodationOsm");
export const DkWorshipOsmHost = makeDkDataHost("dkWorshipOsm");
export const DkCultureOsmHost = makeDkDataHost("dkCultureOsm");
export const DkFinancePostOsmHost = makeDkDataHost("dkFinancePostOsm");
export const DkAnimalCareOsmHost = makeDkDataHost("dkAnimalCareOsm");
export const DkRecyclingOsmHost = makeDkDataHost("dkRecyclingOsm");
export const DkWasteFacilitiesOsmHost = makeDkDataHost("dkWasteFacilitiesOsm");

// 補洞（2026-12-16）
export const DkLighthousesHost = makeDkDataHost("dkLighthouses");
export const DkWindFarmsHost = makeDkDataHost("dkWindFarms");
export const DkDsoSubstationsHost = makeDkDataHost("dkDsoSubstations");
export const DkWaterWellsHost = makeDkDataHost("dkWaterWells");
export const DkRiverBasinsHost = makeDkDataHost("dkRiverBasins");
export const DkAfforestationSubsidyHost = makeDkDataHost("dkAfforestationSubsidy");
export const DkOsmPowerHost = makeDkDataHost("dkOsmPower");
export const DkOsmWaterWorksHost = makeDkDataHost("dkOsmWaterWorks");
