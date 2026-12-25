// 印度國家包：panels.tsx（2026-12-26；比照東帝汶國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { InPopupType } from "./popupTypes";
import type { FC } from "react";
import type { PanelProps } from "../../components/featureInfo/registry";
import { IN_DATA_PANELS } from "./inPanels";

export const IN_PACK_PANELS = {
  ...IN_DATA_PANELS,
  // <codemod:append IN_PACK_PANELS>
} satisfies Partial<Record<InPopupType, FC<PanelProps>>>;
