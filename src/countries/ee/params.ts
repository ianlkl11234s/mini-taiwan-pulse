// 愛沙尼亞國家包：params.ts（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { EeDataKey } from "./keys";
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { categoryMultiSelect, heatmapPalette, opacitySlider, scaleSlider, serializeMultiSelectValues } from "../../data/layerParamsSpec";
import { densePointOpacity } from "../../map/mapStyleScale";
import { EE_DATA_SPECS, eeCatOptions } from "./eeDataLayers";

export const EE_PACK_PARAMS = {
  // 愛沙尼亞 25 層（2026-12-01）：全部規格驅動，同美國：類別多選＋（≥1 萬點）熱區顏色＋透明度＋（有點）大小
  ...Object.fromEntries(EE_DATA_SPECS.map((spec) => {
    const hasPoint = spec.parts.some((p) => p.geom === "point");
    const pointOnly = spec.parts.every((p) => p.geom === "point");
    return [spec.key, [
      categoryMultiSelect(spec.key, eeCatOptions(spec), spec.defaultCats ? serializeMultiSelectValues([...spec.defaultCats]) : undefined),
      ...(spec.heat ? [heatmapPalette(spec.key)] : []),
      opacitySlider(`${spec.key}Opacity`, spec.opacity ?? (pointOnly ? densePointOpacity(spec.count) : 0.85)),
      ...(hasPoint ? [scaleSlider(`${spec.key}Scale`, 1)] : []),
    ]];
  })),
  // <codemod:append EE_PACK_PARAMS>
} satisfies Partial<Record<EeDataKey, LayerParamSpec[]>>;
