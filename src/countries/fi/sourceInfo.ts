// 芬蘭國家包：sourceInfo.ts（2026-12-05；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { FiDataKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { FI_SOURCE_INFO } from "./fiDataLayers";

export const FI_PACK_SOURCE_INFO = {
  ...FI_SOURCE_INFO,
  // <codemod:append FI_PACK_SOURCE_INFO>
} satisfies Partial<Record<FiDataKey, LayerSourceInfo>>;
