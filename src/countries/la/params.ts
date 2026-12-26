// 寮國國家包：params.ts。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LaLayerKey } from "./keys";
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { categoryMultiSelect, opacitySlider, scaleSlider } from "../../data/layerParamsSpec";
import { densePointOpacity } from "../../map/mapStyleScale";
import { LA_DATA_SPECS, LA_DEFAULT_CATS, laCatOptions } from "./laDataLayers";
import { LA_RASTER_SPECS } from "./laRaster";

export const LA_PACK_PARAMS = {
  // 規格驅動：類別多選＋透明度＋（有點）大小
  ...Object.fromEntries(LA_DATA_SPECS.map((spec) => {
    const hasPoint = spec.parts.some((p) => p.geom === "point");
    const pointOnly = spec.parts.every((p) => p.geom === "point");
    const defaults = LA_DEFAULT_CATS[spec.key];
    return [spec.key, [
      categoryMultiSelect(spec.key, laCatOptions(spec), defaults ? JSON.stringify(defaults) : undefined),
      opacitySlider(`${spec.key}Opacity`, spec.opacity ?? (pointOnly ? densePointOpacity(spec.count) : 0.85)),
      ...(hasPoint ? [scaleSlider(`${spec.key}Scale`, 1)] : []),
    ]];
  })),
  // raster 只有透明度
  ...Object.fromEntries(LA_RASTER_SPECS.map((spec) => [spec.key, [opacitySlider(`${spec.key}Opacity`, spec.opacity)]])),
  // <codemod:append LA_PACK_PARAMS>
} satisfies Partial<Record<LaLayerKey, LayerParamSpec[]>>;
