// 荷蘭圖例（2026-12-01 第 0–13 波）：全部重用 PhSpecLegend。SSOT：nlDataLayers.ts。
import { NL_SPEC_BY_KEY } from "./nlDataLayers";
import type { NlDataKey } from "./keys";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";

export function NlDataLegend({ layerKey }: { layerKey: NlDataKey }) {
  return <PhSpecLegend spec={NL_SPEC_BY_KEY[layerKey]} />;
}
