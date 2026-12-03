// 荷蘭國家包：headerLabels.ts（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { NlPopupType } from "./popupTypes";
import { type NlDataKey } from "./keys";
import { NL_DATA_SPECS } from "./nlDataLayers";

const NL_HEADER_LABELS = Object.fromEntries(NL_DATA_SPECS.map((s) => [s.key, `${s.title.fallback.zh} ${s.title.fallback.en}`])) as Record<NlDataKey, string>;


export const NL_PACK_HEADER_LABELS = {
  ...NL_HEADER_LABELS,
  // <codemod:append NL_PACK_HEADER_LABELS>
} satisfies Record<NlPopupType, string>;
