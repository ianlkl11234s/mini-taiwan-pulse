// 法國國家包：clicks.ts（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { GisLayerEntry } from "../../map/gisClickRegistry";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("FR", n)。 */
export const FR_PACK_CLICK_SLOTS: Readonly<Record<number, readonly GisLayerEntry[]>> = {
  1: [
  { layers: ["anfr-wireless-sites-circle", "anfr-wireless-sites-glow"], type: "anfrWirelessSite" },
  ],
  // <codemod:append FR_PACK_CLICK_SLOTS>
};
