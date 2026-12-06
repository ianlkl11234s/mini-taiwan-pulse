// 丹麥國家包：legends.tsx（2026-12-05；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LegendEntry } from "../../components/LegendPanel";
import { DK_DATA_KEYS } from "./keys";
import { DkDataLegend } from "./dkLegends";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("DK", n)。 */
export const DK_PACK_LEGEND_SLOTS: Readonly<Record<number, readonly LegendEntry[]>> = {
  1: [
  // 丹麥（2026-12-05 第 0–11 波規格驅動）
  ...DK_DATA_KEYS.map((key) => ({ id: key, render: () => <DkDataLegend layerKey={key} /> })),
  ],
  // <codemod:append DK_PACK_LEGEND_SLOTS>
};
