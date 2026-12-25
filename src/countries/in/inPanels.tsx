// 印度圖層 popup（2026-12-26 第 0–8 波）。規格 SSOT 在 inDataLayers.ts；全部重用 makePhPanel。
// 來源與授權由 panel 自掛 SourceFooter（FOOTER_SELF_MANAGED）。空值列由 Row 自動隱藏，不寫 0。
import type { FC } from "react";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { IN_DATA_SPECS } from "./inDataLayers";
import type { InDataKey } from "./keys";

type P = { props: Record<string, unknown> };

export const IN_DATA_PANELS = Object.fromEntries(IN_DATA_SPECS.map((s) => [s.key, makePhPanel(s)])) as Record<InDataKey, FC<P>>;
