// 愛沙尼亞國家包：legends.tsx（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LegendEntry } from "../../components/LegendPanel";
import { EE_DATA_KEYS } from "./keys";
import { EeDataLegend } from "./eeLegends";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("EE", n)。 */
export const EE_PACK_LEGEND_SLOTS: Readonly<Record<number, readonly LegendEntry[]>> = {
  1: [
  // 愛沙尼亞（2026-12-01 第 0、1、3–9 波，42 層規格驅動）
  ...EE_DATA_KEYS.map((key) => ({ id: key, render: () => <EeDataLegend layerKey={key} /> })),
  ],
  // <codemod:append EE_PACK_LEGEND_SLOTS>
};
