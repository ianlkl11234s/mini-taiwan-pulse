// 新加坡國家包：legends.tsx（2026-12-18；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import { SeaRasterLegend } from "../../components/legend/seaGridLegends";
import type { LegendEntry } from "../../components/LegendPanel";
import { SG_DATA_KEYS, SG_RASTER_KEYS } from "./keys";
import { SgDataLegend } from "./sgLegends";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("SG", n)。 */
export const SG_PACK_LEGEND_SLOTS: Readonly<Record<number, readonly LegendEntry[]>> = {
  1: [
  // 新加坡（2026-12-18 第 0–10 波規格驅動）
  ...SG_DATA_KEYS.map((key) => ({ id: key, render: () => <SgDataLegend layerKey={key} /> })),
  ...SG_RASTER_KEYS.map((key) => ({ id: key, render: () => <SeaRasterLegend layerKey={key} /> })),
  ],
  // <codemod:append SG_PACK_LEGEND_SLOTS>
};
