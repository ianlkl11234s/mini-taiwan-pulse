// 南韓 OSM 森林分布的規格與參數（不含 React；params.ts 只能 import 這支，測試會 mock react）。
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { categoryMultiSelect, opacitySlider } from "../../data/layerParamsSpec";
import { osmForestSpec } from "../../data/osmForestShared";
import { skiCatOptions } from "../../data/skiLayerShared";

export const KR_FOREST_KEY = "krForestOsm" as const;
/** 筆數：analytics data/processed/forestry/kr/kr_forest_osm/_manifest.json */
export const KR_FOREST_SPEC = osmForestSpec("KR", KR_FOREST_KEY, 51755);
export const KR_FOREST_PARAMS: Record<typeof KR_FOREST_KEY, LayerParamSpec[]> = {
  [KR_FOREST_KEY]: [categoryMultiSelect(KR_FOREST_KEY, skiCatOptions(KR_FOREST_SPEC)), opacitySlider(`${KR_FOREST_KEY}Opacity`, KR_FOREST_SPEC.opacity ?? 0.8)],
};
