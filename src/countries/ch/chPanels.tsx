// 瑞士圖層 popup（2026-12-01 第 0–5、11 波）。規格 SSOT 在 chDataLayers.ts；全部重用 makePhPanel。
// 來源與授權由 panel 自掛 SourceFooter（FOOTER_SELF_MANAGED）。空值列由 Row 自動隱藏，不寫 0。
import type { FC } from "react";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { CH_DATA_SPECS } from "./chDataLayers";
import type { ChDataKey } from "./keys";

type P = { props: Record<string, unknown> };

export const CH_DATA_PANELS = Object.fromEntries(CH_DATA_SPECS.map((s) => [s.key, makePhPanel(s)])) as Record<ChDataKey, FC<P>>;
