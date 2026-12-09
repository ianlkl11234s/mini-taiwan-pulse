// 奧地利圖層 popup（2026-12-05 第 1–5 波）。規格 SSOT 在 atDataLayers.ts；全部重用 makePhPanel。
// 來源與授權由 panel 自掛 SourceFooter（FOOTER_SELF_MANAGED）。空值列由 Row 自動隱藏，不寫 0。
import type { FC } from "react";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { AT_DATA_SPECS } from "./atDataLayers";
import type { AtDataKey } from "./keys";

type P = { props: Record<string, unknown> };

export const AT_DATA_PANELS = Object.fromEntries(AT_DATA_SPECS.map((s) => [s.key, makePhPanel(s)])) as Record<AtDataKey, FC<P>>;
