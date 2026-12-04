// 奧地利圖例（2026-12-05 第 1–5 波）：全部重用 PhSpecLegend。SSOT：atDataLayers.ts。
import { AT_SPEC_BY_KEY } from "./atDataLayers";
import type { AtDataKey } from "./keys";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";

export function AtDataLegend({ layerKey }: { layerKey: AtDataKey }) {
  return <PhSpecLegend spec={AT_SPEC_BY_KEY[layerKey]} />;
}
