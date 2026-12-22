import type { ExpressionSpecification, Map as MapboxMap } from "mapbox-gl";
import { TAOYUAN_WATER_COLORS, fetchTaoyuanWaterDay, taoyuanWaterFC, type TaoyuanWaterStation } from "../data/taoyuanWaterLoader";
import { paramDefault } from "../data/layerParamsSpec";
import { pointRadius, pointStrokePaint } from "../map/mapStyleScale";
import { useTimelineSliceLayer, type TimelineSliceLayerConfig } from "./factories/timelineSliceLayer";

/** 桃園市自建水位站：顏色＝水位相對市府警戒值；跟時間軸走，當天每 5 分鐘重抓 */
export const SOURCE_ID = "taoyuan-water";
const LAYER_CIRCLE = "taoyuan-water-circle";
const OPACITY_DEFAULT = Number(paramDefault("taoyuanWaterLevel", "taoyuanWaterLevelOpacity"));

const colors = TAOYUAN_WATER_COLORS;
const COLOR = ["match", ["get", "status"], "red", colors.red, "yellow", colors.yellow, "normal", colors.normal, "unset", colors.unset, colors.stale] as unknown as ExpressionSpecification;
/** 警戒的站疊在上面 */
const SORT = ["match", ["get", "status"], "red", 4, "yellow", 3, "normal", 2, "unset", 1, 0] as unknown as ExpressionSpecification;

const paint = (isDark: boolean, scale: number, opacity: number) => ({
  "circle-radius": pointRadius("M", scale),
  "circle-color": COLOR,
  "circle-opacity": opacity,
  ...pointStrokePaint(isDark, opacity / OPACITY_DEFAULT),
});

export const TAOYUAN_WATER_CONFIG: TimelineSliceLayerConfig<TaoyuanWaterStation[]> = {
  sourceId: SOURCE_ID,
  layerIds: [LAYER_CIRCLE],
  consoleTag: "[TaoyuanWater]",
  loadingId: "taoyuan-water-render",
  loadingLabel: "桃園水位站 渲染中",
  refreshMs: 5 * 60_000,
  loadDay: fetchTaoyuanWaterDay,
  emptyData: () => [],
  buildFC: taoyuanWaterFC,
  ensureLayers(map: MapboxMap, isDark, scale, opacity) {
    if (!map.getSource(SOURCE_ID)) map.addSource(SOURCE_ID, { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    if (!map.getLayer(LAYER_CIRCLE)) map.addLayer({ id: LAYER_CIRCLE, type: "circle", source: SOURCE_ID, layout: { "circle-sort-key": SORT }, paint: paint(isDark, scale, opacity) });
  },
  updatePaint(map, isDark, scale, opacity) {
    if (!map.getLayer(LAYER_CIRCLE)) return;
    for (const [k, v] of Object.entries(paint(isDark, scale, opacity))) map.setPaintProperty(LAYER_CIRCLE, k as "circle-radius", v as never);
  },
  describeData: (d) => `${d.length} stations`,
};

export function useTaoyuanWaterLayer(mapRef: React.RefObject<MapboxMap | null>, visible: boolean, isDark: boolean, scale: number, opacity: number) {
  useTimelineSliceLayer(TAOYUAN_WATER_CONFIG, mapRef, visible, isDark, scale, opacity);
}
