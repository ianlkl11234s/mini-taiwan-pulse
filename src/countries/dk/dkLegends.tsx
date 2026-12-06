// 丹麥圖例（2026-12-05 第 0–11 波）：全部重用 PhSpecLegend。SSOT：dkDataLayers.ts。
import { DK_SPEC_BY_KEY } from "./dkDataLayers";
import type { DkDataKey } from "./keys";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";

export function DkDataLegend({ layerKey }: { layerKey: DkDataKey }) {
  return <PhSpecLegend spec={DK_SPEC_BY_KEY[layerKey]} />;
}
