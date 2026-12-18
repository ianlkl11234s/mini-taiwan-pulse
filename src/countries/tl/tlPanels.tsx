// 東帝汶圖層 popup（2026-12-18 第 0–8 波）。規格 SSOT 在 tlDataLayers.ts；全部重用 makePhPanel。
// 來源與授權由 panel 自掛 SourceFooter（FOOTER_SELF_MANAGED）。空值列由 Row 自動隱藏，不寫 0。
import type { FC } from "react";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { TL_DATA_SPECS } from "./tlDataLayers";
import type { TlDataKey } from "./keys";

type P = { props: Record<string, unknown> };

export const TL_DATA_PANELS = Object.fromEntries(TL_DATA_SPECS.map((s) => [s.key, makePhPanel(s)])) as Record<TlDataKey, FC<P>>;
