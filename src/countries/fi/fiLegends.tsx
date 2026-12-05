// 芬蘭圖例（2026-12-05 第 0–8 波）：全部重用 PhSpecLegend。SSOT：fiDataLayers.ts。
import { FI_SPEC_BY_KEY } from "./fiDataLayers";
import type { FiDataKey } from "./keys";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";

export function FiDataLegend({ layerKey }: { layerKey: FiDataKey }) {
  return <PhSpecLegend spec={FI_SPEC_BY_KEY[layerKey]} />;
}
