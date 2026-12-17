// 汶萊 Layer Host（2026-12-18 第 0–10 波）。比照 countries/dk/denmarkHosts.tsx：一個 key 一個 Host，全部重用 usePhDataLayer。

import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { BN_SPEC_BY_KEY } from "./bnDataLayers";
import type { BnDataKey } from "./keys";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";

/** 規格驅動層（規格見 countries/mt/bnDataLayers.ts），預設透明度取 spec.opacity。 */
function makeBnDataHost(key: BnDataKey): LayerHostComponent {
  const spec = BN_SPEC_BY_KEY[key];
  const hookId = `useBn${key.slice(2)}Layer`;
  const BnDataHost: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId);
    const p = useKeyOverlayParams(key);
    usePhDataLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`]);
    return null;
  };
  return BnDataHost;
}

export const BnAdminBoundariesHost = makeBnDataHost("bnAdminBoundaries");
export const BnPopulationHost = makeBnDataHost("bnPopulation");
export const BnCadastreHost = makeBnDataHost("bnCadastre");
export const BnContoursHost = makeBnDataHost("bnContours");
export const BnDistplanHost = makeBnDataHost("bnDistplan");
export const BnLandCoverHost = makeBnDataHost("bnLandCover");
export const BnBuildingsHost = makeBnDataHost("bnBuildings");
export const BnHouseAddressHost = makeBnDataHost("bnHouseAddress");
export const BnRoadsHost = makeBnDataHost("bnRoads");
export const BnTracksOsmHost = makeBnDataHost("bnTracksOsm");
export const BnBusStopsHost = makeBnDataHost("bnBusStops");
export const BnAirportsHost = makeBnDataHost("bnAirports");
export const BnBridgesHost = makeBnDataHost("bnBridges");
export const BnRoadFacilitiesHost = makeBnDataHost("bnRoadFacilities");
export const BnHubsOsmHost = makeBnDataHost("bnHubsOsm");
export const BnParkingOsmHost = makeBnDataHost("bnParkingOsm");
export const BnWaterwayTransportOsmHost = makeBnDataHost("bnWaterwayTransportOsm");
export const BnRoadAccidentsHost = makeBnDataHost("bnRoadAccidents");
export const BnSchoolsHost = makeBnDataHost("bnSchools");
export const BnSchoolBuildingsHost = makeBnDataHost("bnSchoolBuildings");
export const BnHealthFacilitiesHost = makeBnDataHost("bnHealthFacilities");
export const BnReligiousSitesHost = makeBnDataHost("bnReligiousSites");
export const BnHeritageOsmHost = makeBnDataHost("bnHeritageOsm");
export const BnMuseumsOsmHost = makeBnDataHost("bnMuseumsOsm");
export const BnStayEatOsmHost = makeBnDataHost("bnStayEatOsm");
export const BnTourismOsmHost = makeBnDataHost("bnTourismOsm");
export const BnSportsOsmHost = makeBnDataHost("bnSportsOsm");
export const BnCemeteriesOsmHost = makeBnDataHost("bnCemeteriesOsm");
export const BnFuelOsmHost = makeBnDataHost("bnFuelOsm");
export const BnOffshoreOilHost = makeBnDataHost("bnOffshoreOil");
export const BnPowerGridHost = makeBnDataHost("bnPowerGrid");
export const BnPowerOsmHost = makeBnDataHost("bnPowerOsm");
export const BnPowerPlantsHost = makeBnDataHost("bnPowerPlants");
export const BnSolarOsmHost = makeBnDataHost("bnSolarOsm");
export const BnEmissionSourcesHost = makeBnDataHost("bnEmissionSources");
export const BnBanksOsmHost = makeBnDataHost("bnBanksOsm");
export const BnEarthquakesHost = makeBnDataHost("bnEarthquakes");
export const BnGeologyHost = makeBnDataHost("bnGeology");
export const BnSoilBoringsHost = makeBnDataHost("bnSoilBorings");
export const BnWaterVillageFiresHost = makeBnDataHost("bnWaterVillageFires");
export const BnFireStationsHost = makeBnDataHost("bnFireStations");
export const BnPoliceStationsHost = makeBnDataHost("bnPoliceStations");
export const BnCivicBuildingsHost = makeBnDataHost("bnCivicBuildings");
export const BnAquacultureHost = makeBnDataHost("bnAquaculture");
export const BnSoilPropertiesHost = makeBnDataHost("bnSoilProperties");
export const BnCoralReefsHost = makeBnDataHost("bnCoralReefs");
export const BnMarineProtectedHost = makeBnDataHost("bnMarineProtected");
export const BnGbifOccurrencesHost = makeBnDataHost("bnGbifOccurrences");
export const BnTreesOsmHost = makeBnDataHost("bnTreesOsm");
export const BnRecyclingOsmHost = makeBnDataHost("bnRecyclingOsm");
export const BnWasteOsmHost = makeBnDataHost("bnWasteOsm");
export const BnDrainageStructuresHost = makeBnDataHost("bnDrainageStructures");
export const BnHydroHost = makeBnDataHost("bnHydro");
export const BnSewerFacilitiesHost = makeBnDataHost("bnSewerFacilities");
export const BnWaterReservoirsHost = makeBnDataHost("bnWaterReservoirs");
