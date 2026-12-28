// 美國國家包：params.ts（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { UsLayerKey } from "./keys";
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { l3Option } from "../../data/intlLayerShared";
import { categoryMultiSelect, heatmapPalette, opacitySlider, scaleSlider, serializeMultiSelectValues } from "../../data/layerParamsSpec";
import { ustCatOptions } from "../../data/ustDataLayers";
import { densePointOpacity } from "../../map/mapStyleScale";
import { US_ADMIN_LEVELS, US_BUSINESS_METRICS, US_DATA_SPECS, US_HOUSING_METRICS, US_LEGIS_LEVELS, US_LIVESTOCK_METRICS, US_NIBRS_METRICS, US_POP_LEVELS, US_RISK_METRICS, US_SOCIO_METRICS } from "./usDataLayers";

export const US_PACK_PARAMS = {
  // 美國第 0–1 波（2026-11-25）：行政邊界州／郡、人口州／郡／普查區；預設 state（國家全覽 z3 有圖磚）
  usAdminBoundaries: [
    opacitySlider("usAdminBoundariesOpacity", 0.85),
    {
      kind: "select", category: "data", name: "usAdminBoundariesLevel", label: "行政層級", default: "state",
      options: US_ADMIN_LEVELS.map((x) => ({ label: x.label, value: x.value })),
      out: "usAdminBoundariesLevelIdx", encode: US_ADMIN_LEVELS.map((x) => x.value),
    },
  ],
  usPopulation: [
    {
      kind: "select", category: "data", name: "usPopulationLevel", label: "行政層級", default: "state",
      options: US_POP_LEVELS.map((x) => ({ label: x.label, value: x.value })),
      out: "usPopulationLevelIdx", encode: US_POP_LEVELS.map((x) => x.value),
    },
    opacitySlider("usPopulationOpacity", 0.7),
  ],
  usCountySocioeconomic: [
    {
      kind: "select", category: "data", name: "usCountySocioeconomicMetric", label: "指標", default: "rural",
      options: US_SOCIO_METRICS.map((m) => l3Option(m.value, m.label)),
      out: "usCountySocioeconomicMetricIdx", encode: US_SOCIO_METRICS.map((m) => m.value),
    },
    opacitySlider("usCountySocioeconomicOpacity", 0.7),
  ],
  usCountyRisk: [
    {
      kind: "select", category: "data", name: "usCountyRiskMetric", label: "指標", default: "rating",
      options: US_RISK_METRICS.map((m) => l3Option(m.value, m.label)),
      out: "usCountyRiskMetricIdx", encode: US_RISK_METRICS.map((m) => m.value),
    },
    opacitySlider("usCountyRiskOpacity", 0.7),
  ],
  usCountyBusiness: [
    {
      kind: "select", category: "data", name: "usCountyBusinessMetric", label: "指標", default: "establishments",
      options: US_BUSINESS_METRICS.map((m) => l3Option(m.value, m.label)),
      out: "usCountyBusinessMetricIdx", encode: US_BUSINESS_METRICS.map((m) => m.value),
    },
    opacitySlider("usCountyBusinessOpacity", 0.7),
  ],
  usCountyLivestock: [
    {
      kind: "select", category: "data", name: "usCountyLivestockMetric", label: "指標", default: "cattle",
      options: US_LIVESTOCK_METRICS.map((m) => l3Option(m.value, m.label)),
      out: "usCountyLivestockMetricIdx", encode: US_LIVESTOCK_METRICS.map((m) => m.value),
    },
    opacitySlider("usCountyLivestockOpacity", 0.7),
  ],
  usNibrsCounty: [
    {
      kind: "select", category: "data", name: "usNibrsCountyMetric", label: "指標", default: "status",
      options: US_NIBRS_METRICS.map((m) => l3Option(m.value, m.label)),
      out: "usNibrsCountyMetricIdx", encode: US_NIBRS_METRICS.map((m) => m.value),
    },
    opacitySlider("usNibrsCountyOpacity", 0.7),
  ],
  usPresident2024: [opacitySlider("usPresident2024Opacity", 0.75)],
  usCountyHousing: [
    {
      kind: "select", category: "data", name: "usCountyHousingMetric", label: "指標", default: "rent",
      options: US_HOUSING_METRICS.map((m) => l3Option(m.value, m.label)),
      out: "usCountyHousingMetricIdx", encode: US_HOUSING_METRICS.map((m) => m.value),
    },
    opacitySlider("usCountyHousingOpacity", 0.7),
  ],
  usLegislativeDistricts: [
    {
      kind: "select", category: "data", name: "usLegislativeDistrictsLevel", label: "議會層級", default: "congress",
      options: US_LEGIS_LEVELS.map((x) => l3Option(x.value, x.option)),
      out: "usLegislativeDistrictsLevelIdx", encode: US_LEGIS_LEVELS.map((x) => x.value),
    },
    opacitySlider("usLegislativeDistrictsOpacity", 0.85),
  ],
  // 美國規格驅動層：類別多選（順序＝規格 cats＋「其他」＝bitmask；defaultCats 者預設部分勾選）；≥1 萬點加熱區顏色
  ...Object.fromEntries(US_DATA_SPECS.map((spec) => {
    const hasPoint = spec.parts.some((p) => p.geom === "point");
    const pointOnly = spec.parts.every((p) => p.geom === "point");
    return [spec.key, [
      categoryMultiSelect(spec.key, ustCatOptions(spec), spec.defaultCats ? serializeMultiSelectValues([...spec.defaultCats]) : undefined),
      ...(spec.heat ? [heatmapPalette(spec.key)] : []),
      opacitySlider(`${spec.key}Opacity`, spec.opacity ?? (pointOnly ? densePointOpacity(spec.count) : 0.85)),
      ...(hasPoint ? [scaleSlider(`${spec.key}Scale`, 1)] : []),
    ]];
  })),
  // <codemod:append US_PACK_PARAMS>
} satisfies Partial<Record<UsLayerKey, LayerParamSpec[]>>;
