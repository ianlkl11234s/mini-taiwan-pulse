// 盧森堡國家包：sourceInfo.ts（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LuDataKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { LU_SOURCE_INFO } from "./luDataLayers";

export const LU_PACK_SOURCE_INFO = {
  ...LU_SOURCE_INFO,
  // <codemod:append LU_PACK_SOURCE_INFO>
} satisfies Partial<Record<LuDataKey, LayerSourceInfo>>;
