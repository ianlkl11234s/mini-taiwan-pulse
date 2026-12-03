// 瑞士圖例（2026-12-01 第 0–5、11 波）：全部重用 PhSpecLegend。SSOT：chDataLayers.ts。
import { CH_SPEC_BY_KEY } from "./chDataLayers";
import type { ChDataKey } from "./keys";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";

export function ChDataLegend({ layerKey }: { layerKey: ChDataKey }) {
  return <PhSpecLegend spec={CH_SPEC_BY_KEY[layerKey]} />;
}
