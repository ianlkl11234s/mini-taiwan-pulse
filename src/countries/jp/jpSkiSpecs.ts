// 日本滑雪圖層的規格與參數（不含 React；params.ts 只能 import 這支，測試會 mock react）。
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { categoryMultiSelect, opacitySlider, scaleSlider } from "../../data/layerParamsSpec";
import { skiCatOptions, skiSpecs } from "../../data/skiLayerShared";
import type { JpSkiKey } from "./keys";

/** 筆數（analytics data/processed/recreation/jp/ski_*_osm/_manifest.json）。 */
const COUNTS = { areas: 504, runs: 4737, lifts: 2445 };

export const JP_SKI_SPECS = skiSpecs<JpSkiKey>("JP", { areas: "jpSkiAreas", runs: "jpSkiRuns", lifts: "jpSkiLifts" }, COUNTS);

export const JP_SKI_PARAMS = Object.fromEntries(JP_SKI_SPECS.map((spec) => [spec.key, [
  categoryMultiSelect(spec.key, skiCatOptions(spec)),
  opacitySlider(`${spec.key}Opacity`, spec.opacity ?? 0.85),
  ...(spec.parts.some((p) => p.geom === "point") ? [scaleSlider(`${spec.key}Scale`, 1)] : []),
]])) as Record<JpSkiKey, LayerParamSpec[]>;
