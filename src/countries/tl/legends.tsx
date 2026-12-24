// 東帝汶國家包：legends.tsx（2026-12-18；比照馬爾他國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import { SEA_GRID_BY_KEY } from "../../data/seaGridSpecs";
import { SeaGridSelectLegend } from "../../components/legend/seaGridLegends";
import { SeaRasterLegend } from "../../components/legend/seaGridLegends";
import type { LegendEntry } from "../../components/LegendPanel";
import { TL_DATA_KEYS, TL_RASTER_KEYS } from "./keys";
import { TlDataLegend } from "./tlLegends";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("TL", n)。 */
export const TL_PACK_LEGEND_SLOTS: Readonly<Record<number, readonly LegendEntry[]>> = {
  1: [
  // 東帝汶（2026-12-18 第 0–8 波規格驅動）
  ...TL_DATA_KEYS.map((key) => ({ id: key, render: () => SEA_GRID_BY_KEY[key]?.select ? <SeaGridSelectLegend layerKey={key} /> : <TlDataLegend layerKey={key} /> })),
  ...TL_RASTER_KEYS.map((key) => ({ id: key, render: () => <SeaRasterLegend layerKey={key} /> })),
  ],
  // <codemod:append TL_PACK_LEGEND_SLOTS>
};
