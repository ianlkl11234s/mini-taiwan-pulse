// 挪威圖例（2026-12-01 第 0、1、3–7 波）：25 層全部重用 PhSpecLegend。SSOT：data/noDataLayers.ts。
import { NO_SPEC_BY_KEY } from "../../data/noDataLayers";
import type { NoDataKey } from "../../data/noDataKeys";
import { PhSpecLegend } from "./intlSpecLegend";

export function NoDataLegend({ layerKey }: { layerKey: NoDataKey }) {
  return <PhSpecLegend spec={NO_SPEC_BY_KEY[layerKey]} />;
}
