// 香港國家包：headerLabels.ts。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { HkPopupType } from "./popupTypes";
import { HK_DATA_SPECS } from "./hkDataLayers";

export const HK_PACK_HEADER_LABELS = {
  ...(Object.fromEntries(HK_DATA_SPECS.map((s) => [s.key, `${s.title.fallback.zh} ${s.title.fallback.en}`])) as Record<HkPopupType, string>),
  // <codemod:append HK_PACK_HEADER_LABELS>
} satisfies Record<HkPopupType, string>;
