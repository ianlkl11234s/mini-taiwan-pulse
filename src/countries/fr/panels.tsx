// 法國國家包：panels.tsx（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { FrPopupType } from "./popupTypes";
import type { FC } from "react";
import type { PanelProps } from "../../components/featureInfo/registry";
import { AnfrWirelessSitePanel } from "../../components/featureInfo/infraPanels";
import { FR_DATA_PANELS } from "./frPanels";

export const FR_PACK_PANELS = {
  anfrWirelessSite: AnfrWirelessSitePanel,
  ...FR_DATA_PANELS,
  // <codemod:append FR_PACK_PANELS>
} satisfies Partial<Record<FrPopupType, FC<PanelProps>>>;
