// 澳門 Layer Host：一個 key 一個 Host，重用 usePhDataLayer；圖磚全部走站主限定 owner-data（useOwnerPmtilesAccess）。
// 未登入／非站主／sidecar 尚未收錄 → 不掛任何 source（不退回公開 ./world/）。撤權時移除 layer 與 source。
import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { resetOwnerPmtilesAccessProbes, useOwnerPmtilesSource, useOwnerRevokeCleanup } from "../../hooks/useOwnerPmtilesAccess";
import { registerOwnerGateReset } from "../../lib/ownerGateRevoke";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";
import type { OwnerDataAssetName } from "../../data/ownerDataAssets";
import { MO_RECLAMATION_YEARS, MO_SPEC_BY_KEY, moAsset } from "./moDataLayers";
import { MO_ALL_LAYER_KEYS, type MoDataKey } from "./keys";

registerOwnerGateReset(MO_ALL_LAYER_KEYS, resetOwnerPmtilesAccessProbes);

/** 填海年份：只畫所選年份的 `land_by_year`；沒有 `year` 的子圖層（新城填海區）不受影響。 */
const yearFilter = (year: number) => ["any", ["!", ["has", "year"]], ["==", ["get", "year"], year]];

/** 規格驅動層（規格見 moDataLayers.ts），預設透明度取 spec.opacity。 */
function makeMoDataHost(key: MoDataKey): LayerHostComponent {
  const spec = MO_SPEC_BY_KEY[key];
  const hookId = `useMo${key.slice(2)}Layer`;
  const asset = moAsset(spec.file) as OwnerDataAssetName;
  const layerIds = spec.parts.flatMap((part) => (part.lowZoomHalo ? [part.id, `${part.id}-halo`] : [part.id]));
  const sourceIds = [spec.sourceId];
  const MoDataHost: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId);
    const p = useKeyOverlayParams(key);
    const active = deps.layerVisibility[key];
    const priv = useOwnerPmtilesSource(asset, active);
    const extra = key === "moReclamation" ? yearFilter(MO_RECLAMATION_YEARS[p.moReclamationYearIdx ?? MO_RECLAMATION_YEARS.length - 1] ?? 2023) : null;
    usePhDataLayer(deps.mapRef, spec, active && !!priv, p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`], extra, undefined, priv);
    useOwnerRevokeCleanup(deps.mapRef, !!priv, layerIds, sourceIds);
    return null;
  };
  return MoDataHost;
}

export const MoAdminBoundariesHost = makeMoDataHost("moAdminBoundaries");
export const MoBuildingsHost = makeMoDataHost("moBuildings");
export const MoGazetteerHost = makeMoDataHost("moGazetteer");
export const MoPopulationHost = makeMoDataHost("moPopulation");
export const MoParishExpenseHost = makeMoDataHost("moParishExpense");
export const MoRoadsHost = makeMoDataHost("moRoads");
export const MoLrtHost = makeMoDataHost("moLrt");
export const MoTransportHubsHost = makeMoDataHost("moTransportHubs");
export const MoCarparksHost = makeMoDataHost("moCarparks");
export const MoTaxiStandsHost = makeMoDataHost("moTaxiStands");
export const MoVehicleOverpassHost = makeMoDataHost("moVehicleOverpass");
export const MoPedestrianOverpassHost = makeMoDataHost("moPedestrianOverpass");
export const MoPowerPlantsHost = makeMoDataHost("moPowerPlants");
export const MoSubstationsHost = makeMoDataHost("moSubstations");
export const MoFuelStationsHost = makeMoDataHost("moFuelStations");
export const MoLandUseHost = makeMoDataHost("moLandUse");
export const MoPlanningConditionsHost = makeMoDataHost("moPlanningConditions");
export const MoReclamationHost = makeMoDataHost("moReclamation");
export const MoIndustrialHost = makeMoDataHost("moIndustrial");
export const MoPostalServicesHost = makeMoDataHost("moPostalServices");
export const MoToiletsHost = makeMoDataHost("moToilets");
export const MoFinanceHost = makeMoDataHost("moFinance");
export const MoWaterSewageHost = makeMoDataHost("moWaterSewage");
export const MoWaterLevelStationsHost = makeMoDataHost("moWaterLevelStations");
export const MoStormSurgeZonesHost = makeMoDataHost("moStormSurgeZones");
export const MoSheltersHost = makeMoDataHost("moShelters");
export const MoSlopesHost = makeMoDataHost("moSlopes");
export const MoEarthquakesHost = makeMoDataHost("moEarthquakes");
export const MoFloodWorksHost = makeMoDataHost("moFloodWorks");
export const MoPoliceHost = makeMoDataHost("moPolice");
export const MoFireStationsHost = makeMoDataHost("moFireStations");
export const MoJusticeHost = makeMoDataHost("moJustice");
export const MoCustomsImmigrationHost = makeMoDataHost("moCustomsImmigration");
export const MoHealthHost = makeMoDataHost("moHealth");
export const MoElderlyServicesHost = makeMoDataHost("moElderlyServices");
export const MoChildcareHost = makeMoDataHost("moChildcare");
export const MoSocialServicesHost = makeMoDataHost("moSocialServices");
export const MoSchoolsHost = makeMoDataHost("moSchools");
export const MoPublicHousingHost = makeMoDataHost("moPublicHousing");
export const MoMarketsHost = makeMoDataHost("moMarkets");
export const MoWeatherStationsHost = makeMoDataHost("moWeatherStations");
export const MoNoiseStationsHost = makeMoDataHost("moNoiseStations");
export const MoRecyclingHost = makeMoDataHost("moRecycling");
export const MoWasteFacilitiesHost = makeMoDataHost("moWasteFacilities");
export const MoEcoHotelsHost = makeMoDataHost("moEcoHotels");
export const MoSpeciesGridHost = makeMoDataHost("moSpeciesGrid");
export const MoTreeCoverHost = makeMoDataHost("moTreeCover");
export const MoWetlandsHost = makeMoDataHost("moWetlands");
export const MoSoilHost = makeMoDataHost("moSoil");
export const MoSportsHost = makeMoDataHost("moSports");
export const MoParksHost = makeMoDataHost("moParks");
export const MoTrailsHost = makeMoDataHost("moTrails");
export const MoTrailPavilionsHost = makeMoDataHost("moTrailPavilions");
export const MoCultureFacilitiesHost = makeMoDataHost("moCultureFacilities");
export const MoHeritageHost = makeMoDataHost("moHeritage");
export const MoWorldHeritageHost = makeMoDataHost("moWorldHeritage");
export const MoCemeteriesHost = makeMoDataHost("moCemeteries");
export const MoStayEatHost = makeMoDataHost("moStayEat");
export const MoShopsHost = makeMoDataHost("moShops");
export const MoWalkingTourHost = makeMoDataHost("moWalkingTour");
export const MoCasinosHost = makeMoDataHost("moCasinos");
export const MoReligionHost = makeMoDataHost("moReligion");
