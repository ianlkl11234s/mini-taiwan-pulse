// 柬埔寨圖例（2026-12-18 第 0–7 波）：全部重用 PhSpecLegend。SSOT：khDataLayers.ts。
import { KH_SPEC_BY_KEY } from "./khDataLayers";
import type { KhDataKey } from "./keys";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";

export function KhDataLegend({ layerKey }: { layerKey: KhDataKey }) {
  return <PhSpecLegend spec={KH_SPEC_BY_KEY[layerKey]} />;
}
