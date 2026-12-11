// 馬爾他 Layer Host（2026-12-12 第 0–8 波）。比照 countries/dk/denmarkHosts.tsx：一個 key 一個 Host，全部重用 usePhDataLayer。

import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { MT_SPEC_BY_KEY } from "./mtDataLayers";
import type { MtDataKey } from "./keys";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";

/** 規格驅動層（規格見 countries/mt/mtDataLayers.ts），預設透明度取 spec.opacity。 */
function makeMtDataHost(key: MtDataKey): LayerHostComponent {
  const spec = MT_SPEC_BY_KEY[key];
  const hookId = `useMt${key.slice(2)}Layer`;
  const MtDataHost: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId);
    const p = useKeyOverlayParams(key);
    usePhDataLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`]);
    return null;
  };
  return MtDataHost;
}

export const MtAdminBoundariesHost = makeMtDataHost("mtAdminBoundaries");
export const MtPopulationHost = makeMtDataHost("mtPopulation");
export const MtPlacenamesHost = makeMtDataHost("mtPlacenames");
export const MtRoadsOsmHost = makeMtDataHost("mtRoadsOsm");
export const MtTransitStopsOsmHost = makeMtDataHost("mtTransitStopsOsm");
export const MtAirportsHost = makeMtDataHost("mtAirports");
export const MtFerryOsmHost = makeMtDataHost("mtFerryOsm");
export const MtHubsOsmHost = makeMtDataHost("mtHubsOsm");
export const MtPortsEmodnetHost = makeMtDataHost("mtPortsEmodnet");
export const MtSchoolsHost = makeMtDataHost("mtSchools");
export const MtHospitalsOsmHost = makeMtDataHost("mtHospitalsOsm");
export const MtPharmaciesHost = makeMtDataHost("mtPharmacies");
export const MtCareOsmHost = makeMtDataHost("mtCareOsm");
export const MtEmergencyOsmHost = makeMtDataHost("mtEmergencyOsm");
export const MtCpdSitesHost = makeMtDataHost("mtCpdSites");
export const MtEnemaltaGridHost = makeMtDataHost("mtEnemaltaGrid");
export const MtPowerOsmHost = makeMtDataHost("mtPowerOsm");
export const MtSolarOsmHost = makeMtDataHost("mtSolarOsm");
export const MtFuelOilOsmHost = makeMtDataHost("mtFuelOilOsm");
export const MtComahSitesHost = makeMtDataHost("mtComahSites");
export const MtEnvMonitoringHost = makeMtDataHost("mtEnvMonitoring");
export const MtRadiationPointsHost = makeMtDataHost("mtRadiationPoints");
export const MtFloodHazardHost = makeMtDataHost("mtFloodHazard");
export const MtBurntAreasHost = makeMtDataHost("mtBurntAreas");
export const MtEarthquakesHost = makeMtDataHost("mtEarthquakes");
export const MtGeologyHost = makeMtDataHost("mtGeology");
export const MtQuarriesHost = makeMtDataHost("mtQuarries");
export const MtFisheriesHost = makeMtDataHost("mtFisheries");
export const MtAquacultureHost = makeMtDataHost("mtAquaculture");
export const MtBunkeringAreasHost = makeMtDataHost("mtBunkeringAreas");
export const MtHarbourApproachHost = makeMtDataHost("mtHarbourApproach");
export const MtSeamarksOsmHost = makeMtDataHost("mtSeamarksOsm");
export const MtWreckZonesHost = makeMtDataHost("mtWreckZones");
export const MtSwimDiveZonesHost = makeMtDataHost("mtSwimDiveZones");
export const MtBathingSitesHost = makeMtDataHost("mtBathingSites");
export const MtMarineMonitoringHost = makeMtDataHost("mtMarineMonitoring");
export const MtMarinePlatformsHost = makeMtDataHost("mtMarinePlatforms");
export const MtMeditsMaerlHost = makeMtDataHost("mtMeditsMaerl");
export const MtSeabedHabitatsHost = makeMtDataHost("mtSeabedHabitats");
export const MtMsfdFacilitiesHost = makeMtDataHost("mtMsfdFacilities");
export const MtOffshoreOilHost = makeMtDataHost("mtOffshoreOil");
export const MtProtectedAreasHost = makeMtDataHost("mtProtectedAreas");
export const MtTreeProtectedHost = makeMtDataHost("mtTreeProtected");
export const MtHabitatsArt17Host = makeMtDataHost("mtHabitatsArt17");
export const MtNaturaBiotopesHost = makeMtDataHost("mtNaturaBiotopes");
export const MtLandscapeSpedHost = makeMtDataHost("mtLandscapeSped");
export const MtInvasiveSpeciesHost = makeMtDataHost("mtInvasiveSpecies");
export const MtLandCoverHost = makeMtDataHost("mtLandCover");
export const MtBuildingsOsmHost = makeMtDataHost("mtBuildingsOsm");
export const MtWaterOsmHost = makeMtDataHost("mtWaterOsm");
export const MtGroundwaterMonitoringHost = makeMtDataHost("mtGroundwaterMonitoring");
export const MtWaterFacilitiesHost = makeMtDataHost("mtWaterFacilities");
export const MtWasteOsmHost = makeMtDataHost("mtWasteOsm");
