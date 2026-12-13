// 挪威 Layer Host（2026-12-01 第 0、1、3–7 波）。比照 hosts/unitedStatesHosts.tsx：一個 key 一個 Host，全部重用 usePhDataLayer。

import { phHeatmapId, phPartCatFilter, phSourceSpec, usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { gbHeatmapBuild, useGbPmtilesLayers } from "../../hooks/intlPmtilesLayers";
import { paramDefault } from "../../data/layerParamsSpec";
import { densePointsFromZoom, heatmapMaxzoom } from "../../map/mapStyleScale";
import { useHeatmapStyleSignature } from "../../state/layerPalette";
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

/** 水環境測站熱區權重：共用 hook 的強度每拉近一級加倍，z7 起逐級壓低，奧斯陸等密集區才不會整片飽和；z6 以下不變。 */
const WATER_HEAT_WEIGHT = ["interpolate", ["linear"], ["zoom"], 6, 1, 7, 0.6, 8, 0.3, 9, 0.18, 10, 0.12];
const WATER_SPEC = NO_SPEC_BY_KEY.noWaterQualityStations;
const WATER_POINTS_FROM = densePointsFromZoom(WATER_SPEC.count, WATER_SPEC.parts[0]!.minzoom);
/** 點位交給共用 hook（不帶 heat），熱區在下面自己掛，才能帶隨縮放的權重。 */
const WATER_POINT_SPEC = { ...WATER_SPEC, heat: undefined, parts: WATER_SPEC.parts.map((part) => ({ ...part, minzoom: WATER_POINTS_FROM })) };
export const NoWaterQualityStationsHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useNoWaterQualityStationsLayer");
  const p = useKeyOverlayParams("noWaterQualityStations");
  const visible = deps.layerVisibility.noWaterQualityStations;
  const def = Number(paramDefault("noWaterQualityStations", "noWaterQualityStationsOpacity") ?? 0.85);
  const opacity = p.noWaterQualityStationsOpacity ?? def;
  const mask = p.noWaterQualityStationsCategoryMask;
  const heatStyle = useHeatmapStyleSignature(["noWaterQualityStations"]);
  useGbPmtilesLayers(deps.mapRef, phSourceSpec(WATER_SPEC), visible, () => [gbHeatmapBuild({
    id: phHeatmapId(WATER_SPEC), key: WATER_SPEC.key, sourceId: WATER_SPEC.sourceId, sourceLayer: WATER_SPEC.parts[0]!.sourceLayer,
    maxzoom: heatmapMaxzoom(WATER_POINTS_FROM), filter: phPartCatFilter(WATER_SPEC, WATER_SPEC.parts[0]!, mask),
    isDark: deps.isDarkTheme, opacityScale: Math.max(0, Math.min(1, opacity)) / def, intensity: WATER_SPEC.heat!.intensity, weight: WATER_HEAT_WEIGHT,
  })], [opacity, deps.isDarkTheme, mask, heatStyle]);
  usePhDataLayer(deps.mapRef, WATER_POINT_SPEC, visible, opacity, p.noWaterQualityStationsScale ?? 1, deps.isDarkTheme, mask);
  return null;
};

export const NoIndustrialSitesHost = makeNoDataHost("noIndustrialSites");
export const NoFloodProtectionHost = makeNoDataHost("noFloodProtection");
export const NoOutdoorAreasHost = makeNoDataHost("noOutdoorAreas");
export const NoSalmonFjordsHost = makeNoDataHost("noSalmonFjords");
export const NoIncomeMedianHost = makeNoDataHost("noIncomeMedian");
export const NoHousingPriceHost = makeNoDataHost("noHousingPrice");
export const NoHousingStartsHost = makeNoDataHost("noHousingStarts");
export const NoCentralityHost = makeNoDataHost("noCentrality");
