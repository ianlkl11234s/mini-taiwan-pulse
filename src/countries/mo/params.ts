// 澳門國家包：params.ts。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { MoLayerKey } from "./keys";
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { categoryMultiSelect, opacitySlider, scaleSlider } from "../../data/layerParamsSpec";
import { densePointOpacity } from "../../map/mapStyleScale";
import { MO_DATA_SPECS, MO_DEFAULT_CATS, MO_RECLAMATION_YEARS, moCatOptions } from "./moDataLayers";
import { MO_RASTER_SPECS } from "./moRaster";

/** 填海年份：state 存索引（`moReclamationYearIdx`），一次只畫一年。 */
const reclamationYear = {
  kind: "select" as const, category: "data" as const, name: "moReclamationYearIdx", label: "年份",
  default: String(MO_RECLAMATION_YEARS.length - 1), out: "moReclamationYearIdx",
  options: MO_RECLAMATION_YEARS.map((y, i) => ({ value: String(i), label: String(y) })),
  encode: MO_RECLAMATION_YEARS.map((_, i) => String(i)),
};

export const MO_PACK_PARAMS = {
  // 規格驅動：類別多選＋透明度＋（有點）大小
  ...Object.fromEntries(MO_DATA_SPECS.map((spec) => {
    const hasPoint = spec.parts.some((p) => p.geom === "point");
    const pointOnly = spec.parts.every((p) => p.geom === "point");
    const defaults = MO_DEFAULT_CATS[spec.key];
    return [spec.key, [
      ...(spec.key === "moReclamation" ? [reclamationYear] : []),
      categoryMultiSelect(spec.key, moCatOptions(spec), defaults ? JSON.stringify(defaults) : undefined),
      opacitySlider(`${spec.key}Opacity`, spec.opacity ?? (pointOnly ? densePointOpacity(spec.count) : 0.85)),
      ...(hasPoint ? [scaleSlider(`${spec.key}Scale`, 1)] : []),
    ]];
  })),
  // raster 只有透明度
  ...Object.fromEntries(MO_RASTER_SPECS.map((spec) => [spec.key, [opacitySlider(`${spec.key}Opacity`, spec.opacity)]])),
  // <codemod:append MO_PACK_PARAMS>
} satisfies Partial<Record<MoLayerKey, LayerParamSpec[]>>;
