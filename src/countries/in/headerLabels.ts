// 印度國家包：headerLabels.ts（2026-12-26；比照東帝汶國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { InPopupType } from "./popupTypes";
import { type InDataKey } from "./keys";
import { IN_DATA_SPECS } from "./inDataLayers";

const IN_HEADER_LABELS = Object.fromEntries(IN_DATA_SPECS.map((s) => [s.key, `${s.title.fallback.zh} ${s.title.fallback.en}`])) as Record<InDataKey, string>;


export const IN_PACK_HEADER_LABELS = {
  ...IN_HEADER_LABELS,
  // <codemod:append IN_PACK_HEADER_LABELS>
} satisfies Record<InPopupType, string>;
