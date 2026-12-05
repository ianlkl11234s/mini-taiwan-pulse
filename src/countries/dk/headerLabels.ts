// 丹麥國家包：headerLabels.ts（2026-12-05；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { DkPopupType } from "./popupTypes";
import { type DkDataKey } from "./keys";
import { DK_DATA_SPECS } from "./dkDataLayers";

const DK_HEADER_LABELS = Object.fromEntries(DK_DATA_SPECS.map((s) => [s.key, `${s.title.fallback.zh} ${s.title.fallback.en}`])) as Record<DkDataKey, string>;


export const DK_PACK_HEADER_LABELS = {
  ...DK_HEADER_LABELS,
  // <codemod:append DK_PACK_HEADER_LABELS>
} satisfies Record<DkPopupType, string>;
