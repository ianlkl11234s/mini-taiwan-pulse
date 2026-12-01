// 愛沙尼亞圖層 popup（2026-12-01 第 0、1、3–9 波）。規格 SSOT 在 data/eeDataLayers.ts；42 層全部重用 makePhPanel。
// 來源與授權由 panel 自掛 SourceFooter（FOOTER_SELF_MANAGED）。空值列由 Row 自動隱藏，不寫 0。
import type { FC } from "react";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { EE_DATA_SPECS } from "./eeDataLayers";
import type { EeDataKey } from "./keys";

type P = { props: Record<string, unknown> };

export const EE_DATA_PANELS = Object.fromEntries(EE_DATA_SPECS.map((s) => [s.key, makePhPanel(s)])) as Record<EeDataKey, FC<P>>;
