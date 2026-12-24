// 新加坡國家包：params.ts（2026-12-18；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { SgLayerKey } from "./keys";
import { SG_RASTER_SPECS } from "../../data/seaGridSpecs";
import { seaRasterParams } from "../../data/seaGridPack";
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { categoryMultiSelect, heatmapPalette, opacitySlider, scaleSlider, serializeMultiSelectValues } from "../../data/layerParamsSpec";
import { densePointOpacity } from "../../map/mapStyleScale";
import { SG_DATA_SPECS, sgCatOptions } from "./sgDataLayers";

export const SG_PACK_PARAMS = {
  // 新加坡（2026-12-18）：全部規格驅動，同奧地利：類別多選＋透明度＋（有點）大小
  ...Object.fromEntries(SG_DATA_SPECS.map((spec) => {
    const hasPoint = spec.parts.some((p) => p.geom === "point");
    const pointOnly = spec.parts.every((p) => p.geom === "point");
    return [spec.key, [
      categoryMultiSelect(spec.key, sgCatOptions(spec), spec.defaultCats ? serializeMultiSelectValues([...spec.defaultCats]) : undefined),
      ...(spec.heat ? [heatmapPalette(spec.key)] : []),
      opacitySlider(`${spec.key}Opacity`, spec.opacity ?? (pointOnly ? densePointOpacity(spec.count) : 0.85)),
      ...(hasPoint ? [scaleSlider(`${spec.key}Scale`, 1)] : []),
    ]];
  })),
  ...seaRasterParams(SG_RASTER_SPECS),
  // <codemod:append SG_PACK_PARAMS>
} satisfies Partial<Record<SgLayerKey, LayerParamSpec[]>>;
