// 盧森堡圖例（2026-12-01 第 0–13 波）：全部重用 PhSpecLegend。SSOT：luDataLayers.ts。
import { LU_SPEC_BY_KEY } from "./luDataLayers";
import type { LuDataKey } from "./keys";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";

export function LuDataLegend({ layerKey }: { layerKey: LuDataKey }) {
  return <PhSpecLegend spec={LU_SPEC_BY_KEY[layerKey]} />;
}
