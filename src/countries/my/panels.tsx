// 馬來西亞國家包：panels.tsx（2026-12-18；比照馬爾他國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { MyPopupType } from "./popupTypes";
import type { FC } from "react";
import type { PanelProps } from "../../components/featureInfo/registry";
import { MY_DATA_PANELS } from "./myPanels";

export const MY_PACK_PANELS = {
  ...MY_DATA_PANELS,
  // <codemod:append MY_PACK_PANELS>
} satisfies Partial<Record<MyPopupType, FC<PanelProps>>>;
