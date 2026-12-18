// 新加坡圖例（2026-12-18 第 0–10 波）：全部重用 PhSpecLegend。SSOT：sgDataLayers.ts。
import { SG_SPEC_BY_KEY } from "./sgDataLayers";
import type { SgDataKey } from "./keys";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";

export function SgDataLegend({ layerKey }: { layerKey: SgDataKey }) {
  return <PhSpecLegend spec={SG_SPEC_BY_KEY[layerKey]} />;
}
