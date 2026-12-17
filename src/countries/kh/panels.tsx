// 柬埔寨國家包：panels.tsx（2026-12-18；比照奧地利國家包）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { KhPopupType } from "./popupTypes";
import type { FC } from "react";
import type { PanelProps } from "../../components/featureInfo/registry";
import { KH_DATA_PANELS } from "./khPanels";

export const KH_PACK_PANELS = {
  ...KH_DATA_PANELS,
  // <codemod:append KH_PACK_PANELS>
} satisfies Partial<Record<KhPopupType, FC<PanelProps>>>;
