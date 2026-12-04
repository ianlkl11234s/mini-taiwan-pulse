// 日本滑雪圖層的規格與參數（不含 React；params.ts 只能 import 這支，測試會 mock react）。
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { categoryMultiSelect, opacitySlider, scaleSlider } from "../../data/layerParamsSpec";
import { skiCatOptions, skiSpecs } from "../../data/skiLayerShared";
import type { JpSkiKey } from "./keys";

/** 筆數（analytics data/processed/recreation/jp/ski_*_osm/_manifest.json）。 */
/** 「依現在雪況上色」開關（overlayParams 以 0／1 讀）。 */
export const JP_SKI_SNOW_TOGGLE = "jpSkiAreasSnowColor";

const COUNTS = { areas: 504, runs: 4737, lifts: 2445 };

export const JP_SKI_SPECS = skiSpecs<JpSkiKey>("JP", { areas: "jpSkiAreas", runs: "jpSkiRuns", lifts: "jpSkiLifts" }, COUNTS);

export const JP_SKI_PARAMS = Object.fromEntries(JP_SKI_SPECS.map((spec) => [spec.key, [
  categoryMultiSelect(spec.key, skiCatOptions(spec)),
  // 日本雪場獨有：依執行期雪況 JSON 的網格級距上色（collector 未部署時顯示灰色「無資料」，圖層照常）
  ...(spec.key === "jpSkiAreas" ? [{ kind: "toggle", category: "color", name: JP_SKI_SNOW_TOGGLE, label: "依現在雪況上色", default: false } as LayerParamSpec] : []),
  opacitySlider(`${spec.key}Opacity`, spec.opacity ?? 0.85),
  ...(spec.parts.some((p) => p.geom === "point") ? [scaleSlider(`${spec.key}Scale`, 1)] : []),
]])) as Record<JpSkiKey, LayerParamSpec[]>;
