// 汶萊國家包：headerLabels.ts（2026-12-18；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { BnPopupType } from "./popupTypes";
import { type BnDataKey } from "./keys";
import { BN_DATA_SPECS } from "./bnDataLayers";

const BN_HEADER_LABELS = Object.fromEntries(BN_DATA_SPECS.map((s) => [s.key, `${s.title.fallback.zh} ${s.title.fallback.en}`])) as Record<BnDataKey, string>;


export const BN_PACK_HEADER_LABELS = {
  ...BN_HEADER_LABELS,
  // <codemod:append BN_PACK_HEADER_LABELS>
} satisfies Record<BnPopupType, string>;
