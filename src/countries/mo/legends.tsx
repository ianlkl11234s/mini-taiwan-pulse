// 澳門國家包：legends.tsx。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LegendEntry } from "../../components/LegendPanel";
import { MO_DATA_KEYS, MO_RASTER_KEYS, type MoDataKey } from "./keys";
import { MO_SPEC_BY_KEY } from "./moDataLayers";
import { MoRasterLegend } from "./moRaster";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";

function MoDataLegend({ layerKey }: { layerKey: MoDataKey }) {
  return <PhSpecLegend spec={MO_SPEC_BY_KEY[layerKey]} />;
}

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("MO", n)。 */
export const MO_PACK_LEGEND_SLOTS: Readonly<Record<number, readonly LegendEntry[]>> = {
  1: [
  ...MO_DATA_KEYS.map((key) => ({ id: key, render: () => <MoDataLegend layerKey={key} /> })),
  ...MO_RASTER_KEYS.map((key) => ({ id: key, render: () => <MoRasterLegend layerKey={key} /> })),
  ],
  // <codemod:append MO_PACK_LEGEND_SLOTS>
};
