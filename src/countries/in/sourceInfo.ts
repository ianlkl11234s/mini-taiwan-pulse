// 印度國家包：sourceInfo.ts。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { InDataKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { IN_SOURCE_INFO } from "./inDataLayers";

export const IN_PACK_SOURCE_INFO = {
  ...IN_SOURCE_INFO,
  // <codemod:append IN_PACK_SOURCE_INFO>
} satisfies Partial<Record<InDataKey, LayerSourceInfo>>;
