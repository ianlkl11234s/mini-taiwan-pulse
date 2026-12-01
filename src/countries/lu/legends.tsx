// 盧森堡國家包：legends.tsx（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LegendEntry } from "../../components/LegendPanel";
import { LU_DATA_KEYS } from "./keys";
import { LuDataLegend } from "./luLegends";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("LU", n)。 */
export const LU_PACK_LEGEND_SLOTS: Readonly<Record<number, readonly LegendEntry[]>> = {
  1: [
  // 盧森堡（2026-12-01 第 0–13 波規格驅動）
  ...LU_DATA_KEYS.map((key) => ({ id: key, render: () => <LuDataLegend layerKey={key} /> })),
  ],
  // <codemod:append LU_PACK_LEGEND_SLOTS>
};
