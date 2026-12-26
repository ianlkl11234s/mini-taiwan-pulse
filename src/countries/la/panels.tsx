// 寮國國家包：panels.tsx（2026-12-26；比照印度國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LaPopupType } from "./popupTypes";
import type { FC } from "react";
import type { PanelProps } from "../../components/featureInfo/registry";
import { LA_DATA_PANELS } from "./laPanels";

export const LA_PACK_PANELS = {
  ...LA_DATA_PANELS,
  // <codemod:append LA_PACK_PANELS>
} satisfies Partial<Record<LaPopupType, FC<PanelProps>>>;
