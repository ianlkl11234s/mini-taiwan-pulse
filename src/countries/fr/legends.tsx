// 法國國家包：legends.tsx（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LegendEntry } from "../../components/LegendPanel";
import { AnfrWirelessSitesLegend } from "../../components/legend/energyTelecomLegends";
import { FR_DATA_KEYS } from "./keys";
import { FrDataLegend } from "./frLegends";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("FR", n)。 */
export const FR_PACK_LEGEND_SLOTS: Readonly<Record<number, readonly LegendEntry[]>> = {
  1: [
  { id: "anfrWirelessSites", render: () => <AnfrWirelessSitesLegend /> },
  // 法國第 0–6 波（2026-12-05 規格驅動）
  ...FR_DATA_KEYS.map((key) => ({ id: key, render: () => <FrDataLegend layerKey={key} /> })),
  ],
  // <codemod:append FR_PACK_LEGEND_SLOTS>
};
