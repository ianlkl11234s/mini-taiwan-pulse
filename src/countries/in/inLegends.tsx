// 印度圖例（2026-12-26 第 0–8 波）：全部重用 PhSpecLegend。SSOT：inDataLayers.ts。
import { IN_SPEC_BY_KEY } from "./inDataLayers";
import type { InDataKey } from "./keys";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";

export function InDataLegend({ layerKey }: { layerKey: InDataKey }) {
  return <PhSpecLegend spec={IN_SPEC_BY_KEY[layerKey]} />;
}
