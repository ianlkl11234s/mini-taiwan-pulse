// 汶萊國家包：legends.tsx（2026-12-18；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import { SEA_GRID_BY_KEY } from "../../data/seaGridSpecs";
import { SeaGridSelectLegend } from "../../components/legend/seaGridLegends";
import { SeaRasterLegend } from "../../components/legend/seaGridLegends";
import type { LegendEntry } from "../../components/LegendPanel";
import { BN_DATA_KEYS, BN_RASTER_KEYS } from "./keys";
import { BnDataLegend } from "./bnLegends";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("BN", n)。 */
export const BN_PACK_LEGEND_SLOTS: Readonly<Record<number, readonly LegendEntry[]>> = {
  1: [
  // 汶萊（2026-12-18 第 0–10 波規格驅動）
  ...BN_DATA_KEYS.map((key) => ({ id: key, render: () => SEA_GRID_BY_KEY[key]?.select ? <SeaGridSelectLegend layerKey={key} /> : <BnDataLegend layerKey={key} /> })),
  ...BN_RASTER_KEYS.map((key) => ({ id: key, render: () => <SeaRasterLegend layerKey={key} /> })),
  ],
  // <codemod:append BN_PACK_LEGEND_SLOTS>
};
