// 馬爾他國家包：sourceInfo.ts（2026-12-12；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { MtDataKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { MT_SOURCE_INFO } from "./mtDataLayers";

export const MT_PACK_SOURCE_INFO = {
  ...MT_SOURCE_INFO,
  // <codemod:append MT_PACK_SOURCE_INFO>
} satisfies Partial<Record<MtDataKey, LayerSourceInfo>>;
