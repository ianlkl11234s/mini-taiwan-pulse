// 奧地利 Layer Host（2026-12-05 第 1–5 波）。比照 countries/lu/luxembourgHosts.tsx：一個 key 一個 Host，全部重用 usePhDataLayer。

import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { AT_SPEC_BY_KEY } from "./atDataLayers";
import type { AtDataKey } from "./keys";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";

/** 規格驅動層（規格見 countries/at/atDataLayers.ts），預設透明度取 spec.opacity。 */
function makeAtDataHost(key: AtDataKey): LayerHostComponent {
  const spec = AT_SPEC_BY_KEY[key];
  const hookId = `useAt${key.slice(2)}Layer`;
  const AtDataHost: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId);
    const p = useKeyOverlayParams(key);
    usePhDataLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`]);
    return null;
  };
  return AtDataHost;
}

export const AtAdminBoundariesHost = makeAtDataHost("atAdminBoundaries");
export const AtPopulationHost = makeAtDataHost("atPopulation");
export const AtFunctionalDistrictsHost = makeAtDataHost("atFunctionalDistricts");
export const AtPlacesHost = makeAtDataHost("atPlaces");
export const AtWienTransitStopsHost = makeAtDataHost("atWienTransitStops");
export const AtTransitStopsOsmHost = makeAtDataHost("atTransitStopsOsm");
export const AtRailwaysHost = makeAtDataHost("atRailways");
export const AtTransportHubsHost = makeAtDataHost("atTransportHubs");
export const AtMotorwaysHost = makeAtDataHost("atMotorways");
export const AtParkingHost = makeAtDataHost("atParking");
export const AtWienParkingChargingHost = makeAtDataHost("atWienParkingCharging");
export const AtFuelStationsHost = makeAtDataHost("atFuelStations");
export const AtPowerPlantsHost = makeAtDataHost("atPowerPlants");
export const AtPowerPlantsJrcHost = makeAtDataHost("atPowerPlantsJrc");
export const AtWindTurbinesHost = makeAtDataHost("atWindTurbines");
export const AtNoeWindPermitsHost = makeAtDataHost("atNoeWindPermits");
export const AtPowerGridOsmHost = makeAtDataHost("atPowerGridOsm");
export const AtPipelinesOsmHost = makeAtDataHost("atPipelinesOsm");
export const AtIndustrialSitesHost = makeAtDataHost("atIndustrialSites");
export const AtBathingWatersHost = makeAtDataHost("atBathingWaters");
export const AtHydroStationsHost = makeAtDataHost("atHydroStations");
export const AtWaterQualityStationsHost = makeAtDataHost("atWaterQualityStations");
export const AtWastewaterPlantsHost = makeAtDataHost("atWastewaterPlants");
export const AtRiverBarriersHost = makeAtDataHost("atRiverBarriers");
export const AtWaterProtectionHost = makeAtDataHost("atWaterProtection");
export const AtRiverNetworkHost = makeAtDataHost("atRiverNetwork");
export const AtWaterworksOsmHost = makeAtDataHost("atWaterworksOsm");
export const AtMassMovementsHost = makeAtDataHost("atMassMovements");
export const AtWlvEventsHost = makeAtDataHost("atWlvEvents");
export const AtWienSirensHost = makeAtDataHost("atWienSirens");
export const AtMountainHutsHost = makeAtDataHost("atMountainHuts");
export const AtAerialwaysHost = makeAtDataHost("atAerialways");
export const AtTransmittersHost = makeAtDataHost("atTransmitters");
export const AtWeatherStationsHost = makeAtDataHost("atWeatherStations");
export const AtProtectedAreasHost = makeAtDataHost("atProtectedAreas");
export const AtRamsarHost = makeAtDataHost("atRamsar");
export const AtBannwaldHost = makeAtDataHost("atBannwald");
export const AtNaturalMonumentsHost = makeAtDataHost("atNaturalMonuments");
export const AtSchoolsHost = makeAtDataHost("atSchools");
export const AtWienKindergartensHost = makeAtDataHost("atWienKindergartens");
export const AtHealthFacilitiesHost = makeAtDataHost("atHealthFacilities");
export const AtFireStationsHost = makeAtDataHost("atFireStations");
export const AtPoliceHost = makeAtDataHost("atPolice");
export const AtReligiousSitesHost = makeAtDataHost("atReligiousSites");
export const AtCastlesHeritageHost = makeAtDataHost("atCastlesHeritage");
export const AtWienCultureHost = makeAtDataHost("atWienCulture");
export const AtSportsLeisureHost = makeAtDataHost("atSportsLeisure");
export const AtCemeteriesHost = makeAtDataHost("atCemeteries");
export const AtWienPublicAmenitiesHost = makeAtDataHost("atWienPublicAmenities");
export const AtWienWasteHost = makeAtDataHost("atWienWaste");

// 補洞（2026-12-16）
export const AtWlvCatchmentsHost = makeAtDataHost("atWlvCatchments");
export const AtMoorInventoryHost = makeAtDataHost("atMoorInventory");
export const AtSchutzwaldHintHost = makeAtDataHost("atSchutzwaldHint");
export const AtCultureStateHost = makeAtDataHost("atCultureState");
export const AtGeodeticPointsHost = makeAtDataHost("atGeodeticPoints");
