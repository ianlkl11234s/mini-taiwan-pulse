// 美國屬地（波多黎各、關島）共用：參數規格。pr／gu 兩個國家包各取自己前綴的 key（makeUstPack）。
// ⚠️ 只能經 src/countries/packs.ts 動態載入。
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { categoryMultiSelect, heatmapPalette, opacitySlider, scaleSlider, serializeMultiSelectValues } from "../../data/layerParamsSpec";
import { specCatOptions } from "../../data/intlLayerShared";
import { densePointOpacity } from "../../map/mapStyleScale";
import { UST_ADMIN_DEFAULT, UST_ADMIN_LEVELS, UST_DATA_SPECS, UST_POP_LEVELS } from "./ustDataLayers";
import { UST_METRIC_SPECS, ustMetricOptions } from "./ustMetricLayers";

export const UST_PARAMS: Record<string, LayerParamSpec[]> = {
  // 美國屬地（2026-11-25 波多黎各、關島第 0–1 波）：選項順序＝ UST_ADMIN_LEVELS／UST_POP_LEVELS；行政邊界預設 PR 市、GU 村，人口預設第一層
  ...Object.fromEntries((["pr", "gu"] as const).flatMap((cc) => [
    [`${cc}AdminBoundaries`, [
      opacitySlider(`${cc}AdminBoundariesOpacity`, 0.85),
      {
        kind: "select" as const, category: "data" as const, name: `${cc}AdminBoundariesLevel`, label: "行政層級", default: UST_ADMIN_DEFAULT[cc],
        options: UST_ADMIN_LEVELS[cc].map((x) => ({ label: x.label, value: x.value })),
        out: `${cc}AdminBoundariesLevelIdx`, encode: UST_ADMIN_LEVELS[cc].map((x) => x.value),
      },
    ]],
    [`${cc}Population`, [
      {
        kind: "select" as const, category: "data" as const, name: `${cc}PopulationLevel`, label: "行政層級", default: UST_POP_LEVELS[cc][0]!.value,
        options: UST_POP_LEVELS[cc].map((x) => ({ label: x.label, value: x.value })),
        out: `${cc}PopulationLevelIdx`, encode: UST_POP_LEVELS[cc].map((x) => x.value),
      },
      opacitySlider(`${cc}PopulationOpacity`, 0.7),
    ]],
  ])),
  // 美國屬地分級面（第 2–3 波）：指標下拉（順序＝ metrics）＋透明度
  ...Object.fromEntries(UST_METRIC_SPECS.map((spec) => [spec.key, [
    ...(spec.metrics.length > 1 ? [{
      kind: "select" as const, category: "data" as const, name: `${spec.key}Metric`, label: "指標", default: spec.metrics[0]!.value,
      options: ustMetricOptions(spec), out: `${spec.key}MetricIdx`, encode: spec.metrics.map((m) => m.value),
    }] : []),
    opacitySlider(`${spec.key}Opacity`, 0.7),
  ]])),
  // 美國屬地規格驅動層：類別多選（順序＝規格 cats＋「其他」＝bitmask）
  ...Object.fromEntries(UST_DATA_SPECS.map((spec) => {
    const hasPoint = spec.parts.some((p) => p.geom === "point");
    const pointOnly = spec.parts.every((p) => p.geom === "point");
    return [spec.key, [
      categoryMultiSelect(spec.key, specCatOptions(spec), spec.defaultCats ? serializeMultiSelectValues([...spec.defaultCats]) : undefined),
      ...(spec.heat ? [heatmapPalette(spec.key)] : []),
      opacitySlider(`${spec.key}Opacity`, spec.opacity ?? (pointOnly ? densePointOpacity(spec.count) : 0.85)),
      ...(hasPoint ? [scaleSlider(`${spec.key}Scale`, 1)] : []),
    ]];
  })),
};
