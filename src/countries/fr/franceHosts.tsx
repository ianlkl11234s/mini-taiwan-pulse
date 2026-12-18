// 法國 Layer Host（2026-12-05 第 0–6 波）。比照 countries/lu/luxembourgHosts.tsx：一個 key 一個 Host，全部重用 usePhDataLayer。

import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { FR_SPEC_BY_KEY } from "./frDataLayers";
import type { FrDataKey } from "./keys";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";

/** 規格驅動層（規格見 countries/fr/frDataLayers.ts），預設透明度取 spec.opacity。 */
function makeFrDataHost(key: FrDataKey): LayerHostComponent {
  const spec = FR_SPEC_BY_KEY[key];
  const hookId = `useFr${key.slice(2)}Layer`;
  const FrDataHost: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId);
    const p = useKeyOverlayParams(key);
    usePhDataLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`]);
    return null;
  };
  return FrDataHost;
}

export const FrAdminBoundariesHost = makeFrDataHost("frAdminBoundaries");
export const FrPopulationHost = makeFrDataHost("frPopulation");
export const FrSncfStationsHost = makeFrDataHost("frSncfStations");
export const FrRailwaysHost = makeFrDataHost("frRailways");
export const FrAirportsHost = makeFrDataHost("frAirports");
export const FrPortsHost = makeFrDataHost("frPorts");
export const FrMainRoadsHost = makeFrDataHost("frMainRoads");
export const FrRoadAccidentsHost = makeFrDataHost("frRoadAccidents");
export const FrPowerPlantsHost = makeFrDataHost("frPowerPlants");
export const FrPowerGridHost = makeFrDataHost("frPowerGrid");
export const FrWindTurbinesHost = makeFrDataHost("frWindTurbines");
export const FrEvChargingHost = makeFrDataHost("frEvCharging");
export const FrFuelStationsHost = makeFrDataHost("frFuelStations");
export const FrGasPipelinesHost = makeFrDataHost("frGasPipelines");
export const FrNuclearSitesHost = makeFrDataHost("frNuclearSites");
export const FrEarthquakesHost = makeFrDataHost("frEarthquakes");
export const FrLandslidesHost = makeFrDataHost("frLandslides");
export const FrClayShrinkSwellHost = makeFrDataHost("frClayShrinkSwell");
export const FrHydroStationsHost = makeFrDataHost("frHydroStations");
export const FrWaterQualityStationsHost = makeFrDataHost("frWaterQualityStations");
export const FrCoastalStructuresHost = makeFrDataHost("frCoastalStructures");
export const FrParksHost = makeFrDataHost("frParks");
export const FrNatureReservesHost = makeFrDataHost("frNatureReserves");
export const FrNatura2000Host = makeFrDataHost("frNatura2000");
export const FrRamsarHost = makeFrDataHost("frRamsar");
export const FrBiotopeProtectionHost = makeFrDataHost("frBiotopeProtection");
export const FrSchoolsHost = makeFrDataHost("frSchools");
export const FrHealthFacilitiesHost = makeFrDataHost("frHealthFacilities");
export const FrDefibrillatorsHost = makeFrDataHost("frDefibrillators");
export const FrFireStationsHost = makeFrDataHost("frFireStations");
export const FrPoliceHost = makeFrDataHost("frPolice");
export const FrJusticeHost = makeFrDataHost("frJustice");
export const FrMuseumsHost = makeFrDataHost("frMuseums");
export const FrCemeteriesHost = makeFrDataHost("frCemeteries");
// 補洞（2026-12-16）
export const FrTrafficCountsHost = makeFrDataHost("frTrafficCounts");
export const FrLibrariesHost = makeFrDataHost("frLibraries");
export const FrCultureVenuesHost = makeFrDataHost("frCultureVenues");
export const FrHeritageHost = makeFrDataHost("frHeritage");
export const FrHigherEdHost = makeFrDataHost("frHigherEd");
export const FrSocialCareHost = makeFrDataHost("frSocialCare");
export const FrGroundwaterStationsHost = makeFrDataHost("frGroundwaterStations");
export const FrWaterIntakesHost = makeFrDataHost("frWaterIntakes");
export const FrSeismicZonesHost = makeFrDataHost("frSeismicZones");
export const FrPowerCapacityHost = makeFrDataHost("frPowerCapacity");
