// 盧森堡圖層 popup（2026-12-01 第 0–13 波）。規格 SSOT 在 luDataLayers.ts；全部重用 makePhPanel。
// 來源與授權由 panel 自掛 SourceFooter（FOOTER_SELF_MANAGED）。空值列由 Row 自動隱藏，不寫 0。
import type { FC } from "react";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { LU_DATA_SPECS } from "./luDataLayers";
import type { LuDataKey } from "./keys";

type P = { props: Record<string, unknown> };

export const LU_DATA_PANELS = Object.fromEntries(LU_DATA_SPECS.map((s) => [s.key, makePhPanel(s)])) as Record<LuDataKey, FC<P>>;
