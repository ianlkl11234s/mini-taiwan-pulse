// 馬爾他國家包：headerLabels.ts（2026-12-12；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { MtPopupType } from "./popupTypes";
import { type MtDataKey } from "./keys";
import { MT_DATA_SPECS } from "./mtDataLayers";

const MT_HEADER_LABELS = Object.fromEntries(MT_DATA_SPECS.map((s) => [s.key, `${s.title.fallback.zh} ${s.title.fallback.en}`])) as Record<MtDataKey, string>;


export const MT_PACK_HEADER_LABELS = {
  ...MT_HEADER_LABELS,
  // <codemod:append MT_PACK_HEADER_LABELS>
} satisfies Record<MtPopupType, string>;
