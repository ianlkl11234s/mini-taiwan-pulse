// 芬蘭國家包：headerLabels.ts（2026-12-05；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { FiPopupType } from "./popupTypes";
import { type FiDataKey } from "./keys";
import { FI_DATA_SPECS } from "./fiDataLayers";

const FI_HEADER_LABELS = Object.fromEntries(FI_DATA_SPECS.map((s) => [s.key, `${s.title.fallback.zh} ${s.title.fallback.en}`])) as Record<FiDataKey, string>;


export const FI_PACK_HEADER_LABELS = {
  ...FI_HEADER_LABELS,
  // <codemod:append FI_PACK_HEADER_LABELS>
} satisfies Record<FiPopupType, string>;
