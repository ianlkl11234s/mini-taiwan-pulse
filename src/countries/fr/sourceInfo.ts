// 法國國家包：sourceInfo.ts（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { FrLayerKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { FR_SOURCE_INFO } from "./frDataLayers";

export const FR_PACK_SOURCE_INFO = {
  anfrWirelessSites: { org: "Agence nationale des fréquences (ANFR)", license: "Licence Ouverte / Open Licence 2.0", url: "https://data.anfr.fr/d4c/api/records/2.0/search/", from: "catalog" },
  ...FR_SOURCE_INFO,
  // <codemod:append FR_PACK_SOURCE_INFO>
} satisfies Partial<Record<FrLayerKey, LayerSourceInfo>>;
