// 馬爾他圖層 popup（2026-12-12 第 0–8 波）。規格 SSOT 在 mtDataLayers.ts；全部重用 makePhPanel。
// 來源與授權由 panel 自掛 SourceFooter（FOOTER_SELF_MANAGED）。空值列由 Row 自動隱藏，不寫 0。
import type { FC } from "react";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { MT_DATA_SPECS } from "./mtDataLayers";
import type { MtDataKey } from "./keys";

type P = { props: Record<string, unknown> };

export const MT_DATA_PANELS = Object.fromEntries(MT_DATA_SPECS.map((s) => [s.key, makePhPanel(s)])) as Record<MtDataKey, FC<P>>;
