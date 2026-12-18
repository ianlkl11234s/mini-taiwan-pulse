// 汶萊圖例（2026-12-18 第 0–10 波）：全部重用 PhSpecLegend。SSOT：bnDataLayers.ts。
import { BN_SPEC_BY_KEY } from "./bnDataLayers";
import type { BnDataKey } from "./keys";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";

export function BnDataLegend({ layerKey }: { layerKey: BnDataKey }) {
  return <PhSpecLegend spec={BN_SPEC_BY_KEY[layerKey]} />;
}
