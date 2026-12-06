// 芬蘭國家包：legends.tsx（2026-12-05；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LegendEntry } from "../../components/LegendPanel";
import { FI_DATA_KEYS } from "./keys";
import { FiDataLegend } from "./fiLegends";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("FI", n)。 */
export const FI_PACK_LEGEND_SLOTS: Readonly<Record<number, readonly LegendEntry[]>> = {
  1: [
  // 芬蘭（2026-12-05 第 0–8 波規格驅動）
  ...FI_DATA_KEYS.map((key) => ({ id: key, render: () => <FiDataLegend layerKey={key} /> })),
  ],
  // <codemod:append FI_PACK_LEGEND_SLOTS>
};
