// 東帝汶圖例（2026-12-18 第 0–8 波）：全部重用 PhSpecLegend。SSOT：tlDataLayers.ts。
import { TL_SPEC_BY_KEY } from "./tlDataLayers";
import type { TlDataKey } from "./keys";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";

export function TlDataLegend({ layerKey }: { layerKey: TlDataKey }) {
  return <PhSpecLegend spec={TL_SPEC_BY_KEY[layerKey]} />;
}
