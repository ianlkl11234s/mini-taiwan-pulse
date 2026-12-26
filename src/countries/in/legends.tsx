// 印度國家包：legends.tsx。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LegendEntry } from "../../components/LegendPanel";
import { IN_DATA_KEYS, IN_RASTER_KEYS } from "./keys";
import { InRasterLegend } from "./inRaster";
import { InDataLegend } from "./inLegends";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("IN", n)。 */
export const IN_PACK_LEGEND_SLOTS: Readonly<Record<number, readonly LegendEntry[]>> = {
  1: [
  ...IN_DATA_KEYS.map((key) => ({ id: key, render: () => <InDataLegend layerKey={key} /> })),
  ...IN_RASTER_KEYS.map((key) => ({ id: key, render: () => <InRasterLegend layerKey={key} /> })),
  ],
  // <codemod:append IN_PACK_LEGEND_SLOTS>
};
