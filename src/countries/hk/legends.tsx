// 香港國家包：legends.tsx。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LegendEntry } from "../../components/LegendPanel";
import { HK_DATA_KEYS, HK_RASTER_KEYS, type HkDataKey } from "./keys";
import { HK_SPEC_BY_KEY } from "./hkDataLayers";
import { HkRasterLegend } from "./hkRaster";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";

function HkDataLegend({ layerKey }: { layerKey: HkDataKey }) {
  return <PhSpecLegend spec={HK_SPEC_BY_KEY[layerKey]} />;
}

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("HK", n)。 */
export const HK_PACK_LEGEND_SLOTS: Readonly<Record<number, readonly LegendEntry[]>> = {
  1: [
  ...HK_DATA_KEYS.map((key) => ({ id: key, render: () => <HkDataLegend layerKey={key} /> })),
  ...HK_RASTER_KEYS.map((key) => ({ id: key, render: () => <HkRasterLegend layerKey={key} /> })),
  ],
  // <codemod:append HK_PACK_LEGEND_SLOTS>
};
