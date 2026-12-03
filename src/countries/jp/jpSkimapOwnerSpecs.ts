// 日本滑雪場（Skimap.org，站主限定）規格與參數（不含 React；params.ts 只能 import 這支）。
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { categoryMultiSelect, opacitySlider, scaleSlider } from "../../data/layerParamsSpec";
import { skiCatOptions } from "../../data/skiLayerShared";
import { skimapOwnerSpec } from "../../data/skimapOwnerShared";

export const JP_SKIMAP_KEY = "jpSkiAreasSkimap" as const;
/** 筆數：analytics data/processed/recreation/jp/ski_areas_skimap_owner/_manifest.json */
export const JP_SKIMAP_SPEC = skimapOwnerSpec("JP", JP_SKIMAP_KEY, 248);
export const JP_SKIMAP_PARAMS: Record<typeof JP_SKIMAP_KEY, LayerParamSpec[]> = {
  [JP_SKIMAP_KEY]: [categoryMultiSelect(JP_SKIMAP_KEY, skiCatOptions(JP_SKIMAP_SPEC)), opacitySlider(`${JP_SKIMAP_KEY}Opacity`, JP_SKIMAP_SPEC.opacity ?? 0.9), scaleSlider(`${JP_SKIMAP_KEY}Scale`, 1)],
};
