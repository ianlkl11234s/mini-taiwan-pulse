// 印度國家包：params.ts（比照東帝汶國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { InDataKey } from "./keys";
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { categoryMultiSelect, opacitySlider, scaleSlider } from "../../data/layerParamsSpec";
import { densePointOpacity } from "../../map/mapStyleScale";
import { IN_DATA_SPECS, inCatOptions } from "./inDataLayers";

export const IN_PACK_PARAMS = {
  // 規格驅動：類別多選＋透明度＋（有點）大小
  ...Object.fromEntries(IN_DATA_SPECS.map((spec) => {
    const hasPoint = spec.parts.some((p) => p.geom === "point");
    const pointOnly = spec.parts.every((p) => p.geom === "point");
    return [spec.key, [
      categoryMultiSelect(spec.key, inCatOptions(spec)),
      opacitySlider(`${spec.key}Opacity`, spec.opacity ?? (pointOnly ? densePointOpacity(spec.count) : 0.85)),
      ...(hasPoint ? [scaleSlider(`${spec.key}Scale`, 1)] : []),
    ]];
  })),
  // <codemod:append IN_PACK_PARAMS>
} satisfies Partial<Record<InDataKey, LayerParamSpec[]>>;
