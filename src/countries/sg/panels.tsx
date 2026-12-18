// 新加坡國家包：panels.tsx（2026-12-18；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { SgPopupType } from "./popupTypes";
import type { FC } from "react";
import type { PanelProps } from "../../components/featureInfo/registry";
import { SG_DATA_PANELS } from "./sgPanels";

export const SG_PACK_PANELS = {
  ...SG_DATA_PANELS,
  // <codemod:append SG_PACK_PANELS>
} satisfies Partial<Record<SgPopupType, FC<PanelProps>>>;
