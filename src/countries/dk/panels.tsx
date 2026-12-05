// 丹麥國家包：panels.tsx（2026-12-05；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { DkPopupType } from "./popupTypes";
import type { FC } from "react";
import type { PanelProps } from "../../components/featureInfo/registry";
import { DK_DATA_PANELS } from "./dkPanels";

export const DK_PACK_PANELS = {
  ...DK_DATA_PANELS,
  // <codemod:append DK_PACK_PANELS>
} satisfies Partial<Record<DkPopupType, FC<PanelProps>>>;
