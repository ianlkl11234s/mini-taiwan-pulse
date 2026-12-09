// 日本 OSM 森林分布的規格與參數（不含 React；params.ts 只能 import 這支，測試會 mock react）。
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { categoryMultiSelect, opacitySlider } from "../../data/layerParamsSpec";
import { osmForestSpec } from "../../data/osmForestShared";
import { skiCatOptions } from "../../data/skiLayerShared";

export const JP_FOREST_KEY = "jpForestOsm" as const;
/** 筆數：analytics data/processed/forestry/jp/jp_forest_osm/_manifest.json */
export const JP_FOREST_SPEC = osmForestSpec("JP", JP_FOREST_KEY, 340059);
export const JP_FOREST_PARAMS: Record<typeof JP_FOREST_KEY, LayerParamSpec[]> = {
  [JP_FOREST_KEY]: [categoryMultiSelect(JP_FOREST_KEY, skiCatOptions(JP_FOREST_SPEC)), opacitySlider(`${JP_FOREST_KEY}Opacity`, JP_FOREST_SPEC.opacity ?? 0.8)],
};
