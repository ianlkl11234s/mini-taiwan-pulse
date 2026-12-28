// 美國國家包：panels.tsx（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { UsPopupType } from "./popupTypes";
import type { FC } from "react";
import type { PanelProps } from "../../components/featureInfo/registry";
import { US_DATA_PANELS, UsAdminBoundariesPanel, UsCountyBusinessPanel, UsCountyHousingPanel, UsCountyLivestockPanel, UsCountyRiskPanel, UsCountySocioeconomicPanel, UsLegislativePanel, UsNibrsCountyPanel, UsPopulationPanel, UsPresident2024Panel } from "./usPanels";

export const US_PACK_PANELS = {
  usAdminBoundaries: UsAdminBoundariesPanel,
  usPopulation: UsPopulationPanel,
  usCountySocioeconomic: UsCountySocioeconomicPanel,
  usCountyHousing: UsCountyHousingPanel,
  usCountyRisk: UsCountyRiskPanel,
  usCountyBusiness: UsCountyBusinessPanel,
  usCountyLivestock: UsCountyLivestockPanel,
  usNibrsCounty: UsNibrsCountyPanel,
  usPresident2024: UsPresident2024Panel,
  usLegislativeDistricts: UsLegislativePanel,
  ...US_DATA_PANELS,
  // <codemod:append US_PACK_PANELS>
} satisfies Partial<Record<UsPopupType, FC<PanelProps>>>;
