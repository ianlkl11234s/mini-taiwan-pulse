// 澳門國家包：headerLabels.ts。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { MoPopupType } from "./popupTypes";
import { MO_DATA_SPECS } from "./moDataLayers";

export const MO_PACK_HEADER_LABELS = {
  ...(Object.fromEntries(MO_DATA_SPECS.map((s) => [s.key, `${s.title.fallback.zh} ${s.title.fallback.en}`])) as Record<MoPopupType, string>),
  // <codemod:append MO_PACK_HEADER_LABELS>
} satisfies Record<MoPopupType, string>;
