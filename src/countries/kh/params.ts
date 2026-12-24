// 柬埔寨國家包：params.ts（2026-12-18；比照馬爾他國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { KhLayerKey } from "./keys";
import { KH_GRID_SPECS } from "../../data/seaGridSpecs";
import { seaGridParams } from "../../data/seaGridPack";
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { categoryMultiSelect, heatmapPalette, opacitySlider, scaleSlider, serializeMultiSelectValues } from "../../data/layerParamsSpec";
import { densePointOpacity } from "../../map/mapStyleScale";
import { KH_DATA_SPECS, khCatOptions } from "./khDataLayers";
import { KH_RASTER_SPECS } from "./khRaster";

export const KH_PACK_PARAMS = {
  // 柬埔寨（2026-12-18）：資料層全部規格驅動：類別多選＋透明度＋（有點）大小；raster 只有透明度
  ...Object.fromEntries(KH_DATA_SPECS.map((spec) => {
    const hasPoint = spec.parts.some((p) => p.geom === "point");
    const pointOnly = spec.parts.every((p) => p.geom === "point");
    return [spec.key, [
      categoryMultiSelect(spec.key, khCatOptions(spec), spec.defaultCats ? serializeMultiSelectValues([...spec.defaultCats]) : undefined),
      ...(spec.heat ? [heatmapPalette(spec.key)] : []),
      opacitySlider(`${spec.key}Opacity`, spec.opacity ?? (pointOnly ? densePointOpacity(spec.count) : 0.85)),
      ...(hasPoint ? [scaleSlider(`${spec.key}Scale`, 1)] : []),
    ]];
  })),
  ...Object.fromEntries(KH_RASTER_SPECS.map((spec) => [spec.key, [opacitySlider(`${spec.key}Opacity`, spec.opacity)]])),
  ...seaGridParams(KH_GRID_SPECS),
  // <codemod:append KH_PACK_PARAMS>
} satisfies Partial<Record<KhLayerKey, LayerParamSpec[]>>;
