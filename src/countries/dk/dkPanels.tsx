// 丹麥圖層 popup（2026-12-05 第 0–11 波）。規格 SSOT 在 dkDataLayers.ts；全部重用 makePhPanel。
// 來源與授權由 panel 自掛 SourceFooter（FOOTER_SELF_MANAGED）。空值列由 Row 自動隱藏，不寫 0。
import type { FC } from "react";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { DK_DATA_SPECS } from "./dkDataLayers";
import type { DkDataKey } from "./keys";

type P = { props: Record<string, unknown> };

export const DK_DATA_PANELS = Object.fromEntries(DK_DATA_SPECS.map((s) => [s.key, makePhPanel(s)])) as Record<DkDataKey, FC<P>>;
