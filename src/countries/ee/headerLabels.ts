// 愛沙尼亞國家包：headerLabels.ts（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { EePopupType } from "./popupTypes";
import { type EeDataKey } from "./keys";
import { EE_DATA_SPECS } from "./eeDataLayers";

const EE_HEADER_LABELS = Object.fromEntries(EE_DATA_SPECS.map((s) => [s.key, `${s.title.fallback.zh} ${s.title.fallback.en}`])) as Record<EeDataKey, string>;


export const EE_PACK_HEADER_LABELS = {
  ...EE_HEADER_LABELS,
  // <codemod:append EE_PACK_HEADER_LABELS>
} satisfies Record<EePopupType, string>;
