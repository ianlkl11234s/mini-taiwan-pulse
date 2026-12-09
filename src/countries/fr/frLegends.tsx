// 法國圖例（2026-12-05 第 0–6 波）：全部重用 PhSpecLegend。SSOT：frDataLayers.ts。
import { FR_SPEC_BY_KEY } from "./frDataLayers";
import type { FrDataKey } from "./keys";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";

export function FrDataLegend({ layerKey }: { layerKey: FrDataKey }) {
  return <PhSpecLegend spec={FR_SPEC_BY_KEY[layerKey]} />;
}
