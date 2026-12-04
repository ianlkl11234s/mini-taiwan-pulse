// 法國國家包：headerLabels.ts（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { FrPopupType } from "./popupTypes";

export const FR_PACK_HEADER_LABELS = {
  anfrWirelessSite: "法國 ANFR 5G 3500 無線站點",
  // <codemod:append FR_PACK_HEADER_LABELS>
} satisfies Record<FrPopupType, string>;
