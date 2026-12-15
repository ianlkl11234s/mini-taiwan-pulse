// 愛沙尼亞 Layer Host（2026-12-01 第 0、1、3–9 波）。比照 hosts/unitedStatesHosts.tsx：一個 key 一個 Host，全部重用 usePhDataLayer。

import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { EE_SPEC_BY_KEY } from "./eeDataLayers";
import type { EeDataKey } from "./keys";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";

/** 規格驅動層（規格見 countries/ee/eeDataLayers.ts），預設透明度取 spec.opacity。 */
function makeEeDataHost(key: EeDataKey): LayerHostComponent {
  const spec = EE_SPEC_BY_KEY[key];
  const hookId = `useEe${key.slice(2)}Layer`;
  const EeDataHost: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId);
    const p = useKeyOverlayParams(key);
    usePhDataLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`]);
    return null;
  };
  return EeDataHost;
}

export const EeAdminBoundariesHost = makeEeDataHost("eeAdminBoundaries");
export const EeBuildingsHost = makeEeDataHost("eeBuildings");
export const EeCadastreHost = makeEeDataHost("eeCadastre");
export const EePopulationHost = makeEeDataHost("eePopulation");
export const EeMainRoadsHost = makeEeDataHost("eeMainRoads");
export const EeRailwaysHost = makeEeDataHost("eeRailways");
export const EeRailBalticaHost = makeEeDataHost("eeRailBaltica");
export const EeBusStopsHost = makeEeDataHost("eeBusStops");
export const EeBridgesHost = makeEeDataHost("eeBridges");
export const EeParkingHost = makeEeDataHost("eeParking");
export const EePortsAirportsHost = makeEeDataHost("eePortsAirports");
export const EeTrafficAccidentsHost = makeEeDataHost("eeTrafficAccidents");
export const EeSchoolsHost = makeEeDataHost("eeSchools");
export const EeHospitalsHost = makeEeDataHost("eeHospitals");
export const EeSocialCareHost = makeEeDataHost("eeSocialCare");
export const EePowerLinesHost = makeEeDataHost("eePowerLines");
export const EeFuelStationsHost = makeEeDataHost("eeFuelStations");
export const EeWindTurbinesHost = makeEeDataHost("eeWindTurbines");
export const EeOffshoreWindHost = makeEeDataHost("eeOffshoreWind");
export const EeDamsHost = makeEeDataHost("eeDams");
export const EeWaterIntakesHost = makeEeDataHost("eeWaterIntakes");
export const EeWastewaterPlantsHost = makeEeDataHost("eeWastewaterPlants");
export const EeFloodZonesHost = makeEeDataHost("eeFloodZones");
export const EeSheltersHost = makeEeDataHost("eeShelters");
export const EeSpringsKarstHost = makeEeDataHost("eeSpringsKarst");
export const EeGroundwaterProtectionHost = makeEeDataHost("eeGroundwaterProtection");
export const EeWasteFacilitiesHost = makeEeDataHost("eeWasteFacilities");
export const EeContaminatedSitesHost = makeEeDataHost("eeContaminatedSites");
export const EeRescueStationsHost = makeEeDataHost("eeRescueStations");
export const EePoliceBorderHost = makeEeDataHost("eePoliceBorder");
export const EeSportsHost = makeEeDataHost("eeSports");
export const EeBathingSitesHost = makeEeDataHost("eeBathingSites");
export const EeHikingTrailsHost = makeEeDataHost("eeHikingTrails");
export const EeRmkVisitorHost = makeEeDataHost("eeRmkVisitor");
export const EeAccommodationHost = makeEeDataHost("eeAccommodation");
export const EeCultureHost = makeEeDataHost("eeCulture");
export const EeMonumentsHost = makeEeDataHost("eeMonuments");
export const EeChurchesCemeteriesHost = makeEeDataHost("eeChurchesCemeteries");
export const EePostAtmHost = makeEeDataHost("eePostAtm");
export const EeProtectedAreasHost = makeEeDataHost("eeProtectedAreas");
export const EeKeyHabitatsHost = makeEeDataHost("eeKeyHabitats");
export const EeMiresHost = makeEeDataHost("eeMires");

// 補洞（2026-12-15）
export const EeFireWaterPointsHost = makeEeDataHost("eeFireWaterPoints");
export const EeMonitoringStationsHost = makeEeDataHost("eeMonitoringStations");
export const EeNatura2000Host = makeEeDataHost("eeNatura2000");
export const EeNavMarksHost = makeEeDataHost("eeNavMarks");
export const EeFerriesTimetableHost = makeEeDataHost("eeFerriesTimetable");
export const EeFerriesOsmHost = makeEeDataHost("eeFerriesOsm");
