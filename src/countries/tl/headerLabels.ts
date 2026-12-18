// 東帝汶國家包：headerLabels.ts（2026-12-18；比照馬爾他國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { TlPopupType } from "./popupTypes";
import { type TlDataKey } from "./keys";
import { TL_DATA_SPECS } from "./tlDataLayers";

const TL_HEADER_LABELS = Object.fromEntries(TL_DATA_SPECS.map((s) => [s.key, `${s.title.fallback.zh} ${s.title.fallback.en}`])) as Record<TlDataKey, string>;


export const TL_PACK_HEADER_LABELS = {
  ...TL_HEADER_LABELS,
  // <codemod:append TL_PACK_HEADER_LABELS>
} satisfies Record<TlPopupType, string>;
