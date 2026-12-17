// 汶萊圖層 popup（2026-12-18 第 0–10 波）。規格 SSOT 在 bnDataLayers.ts；全部重用 makePhPanel。
// 來源與授權由 panel 自掛 SourceFooter（FOOTER_SELF_MANAGED）。空值列由 Row 自動隱藏，不寫 0。
import type { FC } from "react";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { BN_DATA_SPECS } from "./bnDataLayers";
import type { BnDataKey } from "./keys";

type P = { props: Record<string, unknown> };

export const BN_DATA_PANELS = Object.fromEntries(BN_DATA_SPECS.map((s) => [s.key, makePhPanel(s)])) as Record<BnDataKey, FC<P>>;
