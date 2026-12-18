// 新加坡國家包：sourceInfo.ts（2026-12-18；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { SgDataKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { SG_SOURCE_INFO } from "./sgDataLayers";

export const SG_PACK_SOURCE_INFO = {
  ...SG_SOURCE_INFO,
  // <codemod:append SG_PACK_SOURCE_INFO>
} satisfies Partial<Record<SgDataKey, LayerSourceInfo>>;
