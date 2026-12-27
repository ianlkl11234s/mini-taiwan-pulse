// 寮國國家包：legends.tsx。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LegendEntry } from "../../components/LegendPanel";
import { LA_DATA_KEYS, LA_RASTER_KEYS } from "./keys";
import { LaRasterLegend } from "./laRaster";
import { LaDataLegend } from "./laLegends";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("LA", n)。 */
export const LA_PACK_LEGEND_SLOTS: Readonly<Record<number, readonly LegendEntry[]>> = {
  1: [
  ...LA_DATA_KEYS.map((key) => ({ id: key, render: () => <LaDataLegend layerKey={key} /> })),
  ...LA_RASTER_KEYS.map((key) => ({ id: key, render: () => <LaRasterLegend layerKey={key} /> })),
  ],
  // <codemod:append LA_PACK_LEGEND_SLOTS>
};
