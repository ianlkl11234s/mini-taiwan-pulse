// 芬蘭國家包：panels.tsx（2026-12-05；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { FiPopupType } from "./popupTypes";
import type { FC } from "react";
import type { PanelProps } from "../../components/featureInfo/registry";
import { FI_DATA_PANELS } from "./fiPanels";

export const FI_PACK_PANELS = {
  ...FI_DATA_PANELS,
  // <codemod:append FI_PACK_PANELS>
} satisfies Partial<Record<FiPopupType, FC<PanelProps>>>;
