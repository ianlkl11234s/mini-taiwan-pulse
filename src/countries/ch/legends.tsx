// 瑞士國家包：legends.tsx（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LegendEntry } from "../../components/LegendPanel";
import { CH_DATA_KEYS } from "./keys";
import { ChDataLegend } from "./chLegends";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("CH", n)。 */
export const CH_PACK_LEGEND_SLOTS: Readonly<Record<number, readonly LegendEntry[]>> = {
  1: [
  // 瑞士（2026-12-01 第 0–5、11 波規格驅動）
  ...CH_DATA_KEYS.map((key) => ({ id: key, render: () => <ChDataLegend layerKey={key} /> })),
  ],
  // <codemod:append CH_PACK_LEGEND_SLOTS>
};
