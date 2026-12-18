// 馬來西亞國家包：sourceInfo.ts（2026-12-18；比照馬爾他國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { MyDataKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { MY_SOURCE_INFO } from "./myDataLayers";

export const MY_PACK_SOURCE_INFO = {
  ...MY_SOURCE_INFO,
  // <codemod:append MY_PACK_SOURCE_INFO>
} satisfies Partial<Record<MyDataKey, LayerSourceInfo>>;
