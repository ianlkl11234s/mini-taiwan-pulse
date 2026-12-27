// 寮國圖例（2026-12-26 第 0–7 波）：全部重用 PhSpecLegend。SSOT：laDataLayers.ts。
import { LA_SPEC_BY_KEY } from "./laDataLayers";
import type { LaDataKey } from "./keys";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";

export function LaDataLegend({ layerKey }: { layerKey: LaDataKey }) {
  return <PhSpecLegend spec={LA_SPEC_BY_KEY[layerKey]} />;
}
