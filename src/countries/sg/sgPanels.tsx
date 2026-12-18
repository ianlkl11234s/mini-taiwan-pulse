// 新加坡圖層 popup（2026-12-18 第 0–10 波）。規格 SSOT 在 sgDataLayers.ts；全部重用 makePhPanel。
// 來源與授權由 panel 自掛 SourceFooter（FOOTER_SELF_MANAGED）。空值列由 Row 自動隱藏，不寫 0。
import type { FC } from "react";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { SG_DATA_SPECS } from "./sgDataLayers";
import type { SgDataKey } from "./keys";

type P = { props: Record<string, unknown> };

export const SG_DATA_PANELS = Object.fromEntries(SG_DATA_SPECS.map((s) => [s.key, makePhPanel(s)])) as Record<SgDataKey, FC<P>>;
