// 馬來西亞圖例（2026-12-18 第 0–12 波）：全部重用 PhSpecLegend。SSOT：myDataLayers.ts。
import { MY_SPEC_BY_KEY } from "./myDataLayers";
import type { MyDataKey } from "./keys";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";

export function MyDataLegend({ layerKey }: { layerKey: MyDataKey }) {
  return <PhSpecLegend spec={MY_SPEC_BY_KEY[layerKey]} />;
}
