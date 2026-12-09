// 芬蘭圖層 popup（2026-12-05 第 0–8 波）。規格 SSOT 在 fiDataLayers.ts；全部重用 makePhPanel。
// 來源與授權由 panel 自掛 SourceFooter（FOOTER_SELF_MANAGED）。空值列由 Row 自動隱藏，不寫 0。
import type { FC } from "react";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { FI_DATA_SPECS } from "./fiDataLayers";
import type { FiDataKey } from "./keys";

type P = { props: Record<string, unknown> };

export const FI_DATA_PANELS = Object.fromEntries(FI_DATA_SPECS.map((s) => [s.key, makePhPanel(s)])) as Record<FiDataKey, FC<P>>;
