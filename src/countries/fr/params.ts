// 法國國家包：params.ts（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { FrLayerKey } from "./keys";
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { categoryMultiSelect, heatmapPalette, opacitySlider, scaleSlider, serializeMultiSelectValues } from "../../data/layerParamsSpec";
import { densePointOpacity } from "../../map/mapStyleScale";
import { FR_DATA_SPECS, frCatOptions } from "./frDataLayers";

export const FR_PACK_PARAMS = {
  anfrWirelessSites: [opacitySlider("anfrWirelessSitesOpacity", densePointOpacity(8_000)), scaleSlider("anfrWirelessSitesScale", 1)],
  // 法國第 0–6 波（2026-12-05）：全部規格驅動，同盧森堡：類別多選＋（熱區）顏色＋透明度＋（有點）大小
  ...Object.fromEntries(FR_DATA_SPECS.map((spec) => {
    const hasPoint = spec.parts.some((p) => p.geom === "point");
    const pointOnly = spec.parts.every((p) => p.geom === "point");
    return [spec.key, [
      categoryMultiSelect(spec.key, frCatOptions(spec), spec.defaultCats ? serializeMultiSelectValues([...spec.defaultCats]) : undefined),
      ...(spec.heat ? [heatmapPalette(spec.key)] : []),
      opacitySlider(`${spec.key}Opacity`, spec.opacity ?? (pointOnly ? densePointOpacity(spec.count) : 0.85)),
      ...(hasPoint ? [scaleSlider(`${spec.key}Scale`, 1)] : []),
    ]];
  })),
  // <codemod:append FR_PACK_PARAMS>
} satisfies Partial<Record<FrLayerKey, LayerParamSpec[]>>;
