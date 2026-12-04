// 法國國家包：params.ts（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { FrLayerKey } from "./keys";
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { opacitySlider, scaleSlider } from "../../data/layerParamsSpec";
import { densePointOpacity } from "../../map/mapStyleScale";

export const FR_PACK_PARAMS = {
  anfrWirelessSites: [opacitySlider("anfrWirelessSitesOpacity", densePointOpacity(8_000)), scaleSlider("anfrWirelessSitesScale", 1)],
  // <codemod:append FR_PACK_PARAMS>
} satisfies Partial<Record<FrLayerKey, LayerParamSpec[]>>;
