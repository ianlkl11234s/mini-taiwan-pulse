// 荷蘭國家包：legends.tsx（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LegendEntry } from "../../components/LegendPanel";
import { NL_DATA_KEYS } from "./keys";
import { NlDataLegend } from "./nlLegends";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("NL", n)。 */
export const NL_PACK_LEGEND_SLOTS: Readonly<Record<number, readonly LegendEntry[]>> = {
  1: [
  // 荷蘭（2026-12-01 第 0–13 波規格驅動）
  ...NL_DATA_KEYS.map((key) => ({ id: key, render: () => <NlDataLegend layerKey={key} /> })),
  ],
  // <codemod:append NL_PACK_LEGEND_SLOTS>
};
