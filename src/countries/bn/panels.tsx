// 汶萊國家包：panels.tsx（2026-12-18；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { BnPopupType } from "./popupTypes";
import type { FC } from "react";
import type { PanelProps } from "../../components/featureInfo/registry";
import { BN_DATA_PANELS } from "./bnPanels";

export const BN_PACK_PANELS = {
  ...BN_DATA_PANELS,
  // <codemod:append BN_PACK_PANELS>
} satisfies Partial<Record<BnPopupType, FC<PanelProps>>>;
