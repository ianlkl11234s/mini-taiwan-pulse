// 馬爾他國家包：legends.tsx（2026-12-12；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LegendEntry } from "../../components/LegendPanel";
import { MT_DATA_KEYS } from "./keys";
import { MtDataLegend } from "./mtLegends";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("MT", n)。 */
export const MT_PACK_LEGEND_SLOTS: Readonly<Record<number, readonly LegendEntry[]>> = {
  1: [
  // 馬爾他（2026-12-12 第 0–8 波規格驅動）
  ...MT_DATA_KEYS.map((key) => ({ id: key, render: () => <MtDataLegend layerKey={key} /> })),
  ],
  // <codemod:append MT_PACK_LEGEND_SLOTS>
};
