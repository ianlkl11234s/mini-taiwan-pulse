// 馬爾他國家包：panels.tsx（2026-12-12；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { MtPopupType } from "./popupTypes";
import type { FC } from "react";
import type { PanelProps } from "../../components/featureInfo/registry";
import { MT_DATA_PANELS } from "./mtPanels";

export const MT_PACK_PANELS = {
  ...MT_DATA_PANELS,
  // <codemod:append MT_PACK_PANELS>
} satisfies Partial<Record<MtPopupType, FC<PanelProps>>>;
