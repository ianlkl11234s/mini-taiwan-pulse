// 美國屬地分級面（第 2–3 波，2026-12-24）：一支 PMTiles、一個指標上色；缺值畫灰「無資料」。
import type { AnyLayer } from "mapbox-gl";
import { UST_NOT_COVERED_COLOR } from "./ustDataLayers";
import type { UstMetric, UstMetricSpec } from "./ustMetricLayers";
import { hookFillPaint, hookLineLayout, hookLinePaint } from "../../map/lineFillSpec";
import { MAP_SEAM } from "../../map/mapStyleScale";
import { paletteRamp, resampleRamp } from "../../map/palettes";
import { paramDefault } from "../../data/layerParamsSpec";
import { useGbPmtilesLayers, type LayerBuild } from "../../hooks/intlPmtilesLayers";
import { NONE, setPaint, type Expr, type MapRef } from "../../hooks/intlPhSpecLayers";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** 指標色階（圖例與地圖共用）。 */
export function ustMetricColors(metric: UstMetric, isDark: boolean): string[] {
  if (metric.categories) return metric.categories.map((c) => c.color);
  return resampleRamp(paletteRamp(metric.palette!, isDark)!, metric.breaks!.length + 1);
}

export function ustMetricColorExpr(metric: UstMetric, isDark: boolean): Expr {
  if (metric.categories) return ["match", ["to-string", ["get", metric.prop]], ...metric.categories.flatMap((c) => [c.value, c.color]), UST_NOT_COVERED_COLOR];
  const colors = ustMetricColors(metric, isDark);
  const value: Expr = metric.ratioOf
    ? ["/", ["*", ["to-number", ["get", metric.prop]], 100], ["to-number", ["get", metric.ratioOf]]]
    : ["to-number", ["get", metric.prop]];
  const step: unknown[] = ["step", value, colors[0]];
  metric.breaks!.forEach((b, i) => step.push(b, colors[i + 1]));
  const missing: Expr = metric.ratioOf
    ? ["any", ["!", ["has", metric.prop]], ["!", ["has", metric.ratioOf]], ["==", ["to-number", ["get", metric.ratioOf]], 0]]
    : ["!", ["has", metric.prop]];
  return ["case", missing, UST_NOT_COVERED_COLOR, step];
}

export function useUstMetricLayer(mapRef: MapRef, spec: UstMetricSpec, visible: boolean, opacity: number, metricIdx: number | undefined, isDark: boolean) {
  const metric = spec.metrics[metricIdx ?? 0] ?? spec.metrics[0]!;
  const def = Number(paramDefault(spec.key, `${spec.key}Opacity`) ?? 0.7);
  const seam = MAP_SEAM[isDark ? "dark" : "light"];
  const source = { id: spec.sourceId, file: spec.file, minzoom: spec.srcMinzoom, maxzoom: 14, attribution: typeof spec.sourceOrg === "string" ? spec.sourceOrg : spec.sourceOrg.zh, loading: spec.loading.zh };
  useGbPmtilesLayers(mapRef, source, visible, () => spec.layers.flatMap((ids): LayerBuild[] => {
    const filter = ids.sourceLayer === metric.sourceLayer ? null : NONE;
    const fillPaint = () => hookFillPaint(spec.key, ids.fill, { "fill-color": ustMetricColorExpr(metric, isDark), "fill-opacity": clamp01(opacity) },
      { "fill-color": ustMetricColorExpr(metric, isDark), "fill-opacity": def }, isDark);
    const linePaint = () => hookLinePaint(spec.key, ids.line, { "line-color": seam, "line-width": 0.5, "line-opacity": clamp01(opacity) },
      { "line-color": seam, "line-width": 0.5, "line-opacity": def }, isDark);
    const base = { source: source.id, "source-layer": ids.sourceLayer, ...(filter ? { filter } : {}) };
    return [
      {
        id: ids.fill,
        layer: () => ({ id: ids.fill, type: "fill", ...base, layout: { visibility: "none" }, paint: fillPaint() } as unknown as AnyLayer),
        update: (map) => { map.setFilter(ids.fill, filter as never); setPaint(map, ids.fill, fillPaint()); },
      },
      {
        id: ids.line,
        layer: () => ({ id: ids.line, type: "line", ...base, layout: { visibility: "none", ...hookLineLayout(spec.key, ids.line) }, paint: linePaint() } as unknown as AnyLayer),
        update: (map) => { map.setFilter(ids.line, filter as never); setPaint(map, ids.line, linePaint()); },
      },
    ];
  }), [spec.key, opacity, isDark, metric.value]);
}
