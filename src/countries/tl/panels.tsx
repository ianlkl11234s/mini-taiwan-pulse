// 東帝汶國家包：panels.tsx（2026-12-18；比照馬爾他國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { TlPopupType } from "./popupTypes";
import type { FC } from "react";
import type { PanelProps } from "../../components/featureInfo/registry";
import { TL_DATA_PANELS } from "./tlPanels";

export const TL_PACK_PANELS = {
  ...TL_DATA_PANELS,
  // <codemod:append TL_PACK_PANELS>
} satisfies Partial<Record<TlPopupType, FC<PanelProps>>>;
