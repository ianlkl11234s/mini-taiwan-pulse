// 南韓滑雪場（Skimap.org，站主限定）規格與參數（不含 React；params.ts 只能 import 這支）。
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { categoryMultiSelect, opacitySlider, scaleSlider } from "../../data/layerParamsSpec";
import { skiCatOptions } from "../../data/skiLayerShared";
import { skimapOwnerSpec } from "../../data/skimapOwnerShared";

export const KR_SKIMAP_KEY = "krSkiAreasSkimap" as const;
/** 筆數：analytics data/processed/recreation/kr/ski_areas_skimap_owner/_manifest.json */
export const KR_SKIMAP_SPEC = skimapOwnerSpec("KR", KR_SKIMAP_KEY, 5);
export const KR_SKIMAP_PARAMS: Record<typeof KR_SKIMAP_KEY, LayerParamSpec[]> = {
  [KR_SKIMAP_KEY]: [categoryMultiSelect(KR_SKIMAP_KEY, skiCatOptions(KR_SKIMAP_SPEC)), opacitySlider(`${KR_SKIMAP_KEY}Opacity`, KR_SKIMAP_SPEC.opacity ?? 0.9), scaleSlider(`${KR_SKIMAP_KEY}Scale`, 1)],
};
