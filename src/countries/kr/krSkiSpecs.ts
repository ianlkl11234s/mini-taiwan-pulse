// 南韓滑雪圖層的規格與參數（不含 React；params.ts 只能 import 這支，測試會 mock react）。
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { categoryMultiSelect, opacitySlider, scaleSlider } from "../../data/layerParamsSpec";
import { skiCatOptions, skiSpecs } from "../../data/skiLayerShared";
import type { KrSkiKey } from "./keys";

/** 筆數（analytics data/processed/recreation/kr/ski_*_osm/_manifest.json）。 */
const COUNTS = { areas: 18, runs: 204, lifts: 149 };

export const KR_SKI_SPECS = skiSpecs<KrSkiKey>("KR", { areas: "krSkiAreas", runs: "krSkiRuns", lifts: "krSkiLifts" }, COUNTS);

export const KR_SKI_PARAMS = Object.fromEntries(KR_SKI_SPECS.map((spec) => [spec.key, [
  categoryMultiSelect(spec.key, skiCatOptions(spec)),
  opacitySlider(`${spec.key}Opacity`, spec.opacity ?? 0.85),
  ...(spec.parts.some((p) => p.geom === "point") ? [scaleSlider(`${spec.key}Scale`, 1)] : []),
]])) as Record<KrSkiKey, LayerParamSpec[]>;
