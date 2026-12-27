// 澳門國家包：panels.tsx。全部重用 makePhPanel；規格 SSOT 在 moDataLayers.ts。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { FC } from "react";
import type { PanelProps } from "../../components/featureInfo/registry";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { MO_DATA_SPECS } from "./moDataLayers";
import type { MoPopupType } from "./popupTypes";

export const MO_PACK_PANELS = {
  ...(Object.fromEntries(MO_DATA_SPECS.map((s) => [s.key, makePhPanel(s)])) as Record<MoPopupType, FC<PanelProps>>),
  // <codemod:append MO_PACK_PANELS>
} satisfies Partial<Record<MoPopupType, FC<PanelProps>>>;
