// 奧地利國家包：legends.tsx（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LegendEntry } from "../../components/LegendPanel";
import { AT_DATA_KEYS } from "./keys";
import { AtDataLegend } from "./atLegends";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("AT", n)。 */
export const AT_PACK_LEGEND_SLOTS: Readonly<Record<number, readonly LegendEntry[]>> = {
  1: [
  // 奧地利（2026-12-05 第 1–5 波規格驅動）
  ...AT_DATA_KEYS.map((key) => ({ id: key, render: () => <AtDataLegend layerKey={key} /> })),
  ],
  // <codemod:append AT_PACK_LEGEND_SLOTS>
};
