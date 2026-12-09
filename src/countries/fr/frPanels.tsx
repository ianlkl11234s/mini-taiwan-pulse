// 法國圖層 popup（2026-12-05 第 0–6 波）。規格 SSOT 在 frDataLayers.ts；全部重用 makePhPanel。
// 來源與授權由 panel 自掛 SourceFooter（FOOTER_SELF_MANAGED）。空值列由 Row 自動隱藏，不寫 0。
import type { FC } from "react";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { FR_DATA_SPECS } from "./frDataLayers";
import type { FrDataKey } from "./keys";

type P = { props: Record<string, unknown> };

export const FR_DATA_PANELS = Object.fromEntries(FR_DATA_SPECS.map((s) => [s.key, makePhPanel(s)])) as Record<FrDataKey, FC<P>>;
