// 愛沙尼亞圖例（2026-12-01 第 0、1、3–9 波）：42 層全部重用 PhSpecLegend。SSOT：data/eeDataLayers.ts。
import { EE_SPEC_BY_KEY } from "./eeDataLayers";
import type { EeDataKey } from "./keys";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";

export function EeDataLegend({ layerKey }: { layerKey: EeDataKey }) {
  return <PhSpecLegend spec={EE_SPEC_BY_KEY[layerKey]} />;
}
