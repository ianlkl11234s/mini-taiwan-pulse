// 東帝汶國家包：params.ts（2026-12-18；比照馬爾他國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { TlLayerKey } from "./keys";
import { TL_GRID_SPECS, TL_RASTER_SPECS } from "../../data/seaGridSpecs";
import { seaGridParams, seaRasterParams } from "../../data/seaGridPack";
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { categoryMultiSelect, heatmapPalette, opacitySlider, scaleSlider, serializeMultiSelectValues } from "../../data/layerParamsSpec";
import { densePointOpacity } from "../../map/mapStyleScale";
import { TL_DATA_SPECS, tlCatOptions } from "./tlDataLayers";

export const TL_PACK_PARAMS = {
  // 東帝汶（2026-12-18）：全部規格驅動，同奧地利：類別多選＋透明度＋（有點）大小
  ...Object.fromEntries(TL_DATA_SPECS.map((spec) => {
    const hasPoint = spec.parts.some((p) => p.geom === "point");
    const pointOnly = spec.parts.every((p) => p.geom === "point");
    return [spec.key, [
      categoryMultiSelect(spec.key, tlCatOptions(spec), spec.defaultCats ? serializeMultiSelectValues([...spec.defaultCats]) : undefined),
      ...(spec.heat ? [heatmapPalette(spec.key)] : []),
      opacitySlider(`${spec.key}Opacity`, spec.opacity ?? (pointOnly ? densePointOpacity(spec.count) : 0.85)),
      ...(hasPoint ? [scaleSlider(`${spec.key}Scale`, 1)] : []),
    ]];
  })),
  ...seaGridParams(TL_GRID_SPECS),
  ...seaRasterParams(TL_RASTER_SPECS),
  // <codemod:append TL_PACK_PARAMS>
} satisfies Partial<Record<TlLayerKey, LayerParamSpec[]>>;
