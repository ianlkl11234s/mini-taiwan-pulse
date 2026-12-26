// 寮國國家包：headerLabels.ts（2026-12-26；比照印度國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LaPopupType } from "./popupTypes";
import { type LaDataKey } from "./keys";
import { LA_DATA_SPECS } from "./laDataLayers";

const LA_HEADER_LABELS = Object.fromEntries(LA_DATA_SPECS.map((s) => [s.key, `${s.title.fallback.zh} ${s.title.fallback.en}`])) as Record<LaDataKey, string>;


export const LA_PACK_HEADER_LABELS = {
  ...LA_HEADER_LABELS,
  // <codemod:append LA_PACK_HEADER_LABELS>
} satisfies Record<LaPopupType, string>;
