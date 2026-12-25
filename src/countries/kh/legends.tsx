// 柬埔寨國家包：legends.tsx（2026-12-18；比照馬爾他國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import { SEA_GRID_BY_KEY } from "../../data/seaGridSpecs";
import { SeaGridSelectLegend } from "../../components/legend/seaGridLegends";
import type { LegendEntry } from "../../components/LegendPanel";
import { KH_DATA_KEYS, KH_RASTER_KEYS } from "./keys";
import { KhDataLegend } from "./khLegends";
import { KhRasterLegend } from "./khRaster";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("KH", n)。 */
export const KH_PACK_LEGEND_SLOTS: Readonly<Record<number, readonly LegendEntry[]>> = {
  1: [
  // 柬埔寨（2026-12-18 第 0–7 波規格驅動＋raster 2 層）
  ...KH_DATA_KEYS.map((key) => ({ id: key, render: () => SEA_GRID_BY_KEY[key]?.select ? <SeaGridSelectLegend layerKey={key} /> : <KhDataLegend layerKey={key} /> })),
  ...KH_RASTER_KEYS.map((key) => ({ id: key, render: () => <KhRasterLegend layerKey={key} /> })),
  ],
  // <codemod:append KH_PACK_LEGEND_SLOTS>
};
