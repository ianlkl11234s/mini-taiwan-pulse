// 馬爾他圖例（2026-12-12 第 0–8 波）：全部重用 PhSpecLegend。SSOT：mtDataLayers.ts。
import { MT_SPEC_BY_KEY } from "./mtDataLayers";
import type { MtDataKey } from "./keys";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";

export function MtDataLegend({ layerKey }: { layerKey: MtDataKey }) {
  return <PhSpecLegend spec={MT_SPEC_BY_KEY[layerKey]} />;
}
