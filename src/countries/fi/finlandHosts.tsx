// 芬蘭 Layer Host（2026-12-05 第 0–8 波）。比照 countries/at/austriaHosts.tsx：一個 key 一個 Host，全部重用 usePhDataLayer。

import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { FI_SPEC_BY_KEY } from "./fiDataLayers";
import type { FiDataKey } from "./keys";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";

/** 規格驅動層（規格見 countries/fi/fiDataLayers.ts），預設透明度取 spec.opacity。 */
function makeFiDataHost(key: FiDataKey): LayerHostComponent {
  const spec = FI_SPEC_BY_KEY[key];
  const hookId = `useFi${key.slice(2)}Layer`;
  const FiDataHost: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId);
    const p = useKeyOverlayParams(key);
    usePhDataLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`]);
    return null;
  };
  return FiDataHost;
}

export const FiAdminBoundariesHost = makeFiDataHost("fiAdminBoundaries");
export const FiPopulationHost = makeFiDataHost("fiPopulation");
export const FiPopulationGridHost = makeFiDataHost("fiPopulationGrid");
export const FiPostalAreasHost = makeFiDataHost("fiPostalAreas");
export const FiUrbanAreasHost = makeFiDataHost("fiUrbanAreas");
export const FiUrbanRuralClassHost = makeFiDataHost("fiUrbanRuralClass");
export const FiRoadsHost = makeFiDataHost("fiRoads");
export const FiRailwaysHost = makeFiDataHost("fiRailways");
export const FiBridgesTunnelsHost = makeFiDataHost("fiBridgesTunnels");
export const FiAirportsHost = makeFiDataHost("fiAirports");
export const FiSchoolsHost = makeFiDataHost("fiSchools");
export const FiHealthFacilitiesHost = makeFiDataHost("fiHealthFacilities");
export const FiPowerPlantsJrcHost = makeFiDataHost("fiPowerPlantsJrc");
export const FiPowerGridOsmHost = makeFiDataHost("fiPowerGridOsm");
export const FiWindChargingOsmHost = makeFiDataHost("fiWindChargingOsm");
export const FiFuelStationsOsmHost = makeFiDataHost("fiFuelStationsOsm");
export const FiPipelinesOsmHost = makeFiDataHost("fiPipelinesOsm");
export const FiIndustrialOsmHost = makeFiDataHost("fiIndustrialOsm");
export const FiRecyclingOsmHost = makeFiDataHost("fiRecyclingOsm");
export const FiWaterworksOsmHost = makeFiDataHost("fiWaterworksOsm");
export const FiChildcareOsmHost = makeFiDataHost("fiChildcareOsm");
export const FiCareHomesOsmHost = makeFiDataHost("fiCareHomesOsm");
export const FiFireStationsOsmHost = makeFiDataHost("fiFireStationsOsm");
export const FiPoliceOsmHost = makeFiDataHost("fiPoliceOsm");
export const FiJusticeOsmHost = makeFiDataHost("fiJusticeOsm");
export const FiParksOsmHost = makeFiDataHost("fiParksOsm");
export const FiAccommodationOsmHost = makeFiDataHost("fiAccommodationOsm");
export const FiWorshipOsmHost = makeFiDataHost("fiWorshipOsm");
export const FiFinancePostOsmHost = makeFiDataHost("fiFinancePostOsm");
export const FiTelecomTowersOsmHost = makeFiDataHost("fiTelecomTowersOsm");
export const FiAnimalCareOsmHost = makeFiDataHost("fiAnimalCareOsm");
export const FiSportsSitesHost = makeFiDataHost("fiSportsSites");
export const FiProtectedAreasHost = makeFiDataHost("fiProtectedAreas");
export const FiProtectedAreasOsmHost = makeFiDataHost("fiProtectedAreasOsm");
export const FiPostglacialLandslidesHost = makeFiDataHost("fiPostglacialLandslides");
export const FiOffshoreWindHost = makeFiDataHost("fiOffshoreWind");
export const FiWastewaterPlantsHost = makeFiDataHost("fiWastewaterPlants");
export const FiWaterMonitoringHost = makeFiDataHost("fiWaterMonitoring");
export const FiHydroStationsHost = makeFiDataHost("fiHydroStations");
export const FiRiverNetworkHost = makeFiDataHost("fiRiverNetwork");
export const FiEarthquakesHost = makeFiDataHost("fiEarthquakes");
export const FiBathingWatersHost = makeFiDataHost("fiBathingWaters");
export const FiMaritimeZonesHost = makeFiDataHost("fiMaritimeZones");
export const FiMarineStationsHost = makeFiDataHost("fiMarineStations");
export const FiWeatherStationsHost = makeFiDataHost("fiWeatherStations");
export const FiAggregateDepositsHost = makeFiDataHost("fiAggregateDeposits");
export const FiHeritageHost = makeFiDataHost("fiHeritage");
export const FiLibrariesHost = makeFiDataHost("fiLibraries");
export const FiPortsHost = makeFiDataHost("fiPorts");
export const FiFairwaysHost = makeFiDataHost("fiFairways");
export const FiNavLightsHost = makeFiDataHost("fiNavLights");
export const FiNavMarksHost = makeFiDataHost("fiNavMarks");
export const FiQuaysHost = makeFiDataHost("fiQuays");
export const FiFerriesOsmHost = makeFiDataHost("fiFerriesOsm");
export const FiWaterRestrictionsHost = makeFiDataHost("fiWaterRestrictions");
export const FiMaritimeTrafficHost = makeFiDataHost("fiMaritimeTraffic");
export const FiBusStopsHost = makeFiDataHost("fiBusStops");
export const FiTrafficSignalsHost = makeFiDataHost("fiTrafficSignals");
export const FiOutdoorRoutesHost = makeFiDataHost("fiOutdoorRoutes");
export const FiPostglacialFaultsHost = makeFiDataHost("fiPostglacialFaults");
export const FiGroundwaterAreasHost = makeFiDataHost("fiGroundwaterAreas");
export const FiMedicalOsmHost = makeFiDataHost("fiMedicalOsm");
export const FiPowerPlantsOsmHost = makeFiDataHost("fiPowerPlantsOsm");
export const FiDamsOsmHost = makeFiDataHost("fiDamsOsm");
export const FiUnemploymentHost = makeFiDataHost("fiUnemployment");
export const FiHousingPriceHost = makeFiDataHost("fiHousingPrice");
export const FiNetMigrationHost = makeFiDataHost("fiNetMigration");
export const FiVacantDwellingsHost = makeFiDataHost("fiVacantDwellings");
