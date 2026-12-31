// 香港國家包：params.ts。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { HkLayerKey } from "./keys";
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { categoryMultiSelect, opacitySlider, scaleSlider } from "../../data/layerParamsSpec";
import { densePointOpacity } from "../../map/mapStyleScale";
import { HK_DATA_SPECS, HK_DEFAULT_CATS, hkCatOptions } from "./hkDataLayers";
import { HK_RASTER_SPECS } from "./hkRaster";

export const HK_PACK_PARAMS = {
  // 規格驅動：類別多選＋透明度＋（有點）大小
  ...Object.fromEntries(HK_DATA_SPECS.map((spec) => {
    const hasPoint = spec.parts.some((p) => p.geom === "point");
    const pointOnly = spec.parts.every((p) => p.geom === "point");
    const defaults = HK_DEFAULT_CATS[spec.key];
    return [spec.key, [
      categoryMultiSelect(spec.key, hkCatOptions(spec), defaults ? JSON.stringify(defaults) : undefined),
      opacitySlider(`${spec.key}Opacity`, spec.opacity ?? (pointOnly ? densePointOpacity(spec.count) : 0.85)),
      ...(hasPoint ? [scaleSlider(`${spec.key}Scale`, 1)] : []),
    ]];
  })),
  // raster 只有透明度
  ...Object.fromEntries(HK_RASTER_SPECS.map((spec) => [spec.key, [opacitySlider(`${spec.key}Opacity`, spec.opacity)]])),
  // <codemod:append HK_PACK_PARAMS>
} satisfies Partial<Record<HkLayerKey, LayerParamSpec[]>>;
