// 美國國家包：legends.tsx（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { LegendEntry } from "../../components/LegendPanel";
import { US_DATA_KEYS } from "./keys";
import { UsAdminBoundariesLegend, UsCountyBusinessLegend, UsCountyHousingLegend, UsCountyLivestockLegend, UsCountyRiskLegend, UsCountySocioeconomicLegend, UsDataLegend, UsLegislativeLegend, UsNibrsCountyLegend, UsPopulationLegend, UsPresident2024Legend } from "./usLegends";

/** 插槽序號 → 條目；序號對應中央陣列裡的 countrySlot("US", n)。 */
export const US_PACK_LEGEND_SLOTS: Readonly<Record<number, readonly LegendEntry[]>> = {
  1: [
  { id: "usAdminBoundaries", render: () => <UsAdminBoundariesLegend /> },
  { id: "usPopulation", render: () => <UsPopulationLegend /> },
  { id: "usCountySocioeconomic", render: () => <UsCountySocioeconomicLegend /> },
  { id: "usCountyHousing", render: () => <UsCountyHousingLegend /> },
  { id: "usCountyRisk", render: () => <UsCountyRiskLegend /> },
  { id: "usCountyBusiness", render: () => <UsCountyBusinessLegend /> },
  { id: "usCountyLivestock", render: () => <UsCountyLivestockLegend /> },
  { id: "usNibrsCounty", render: () => <UsNibrsCountyLegend /> },
  { id: "usPresident2024", render: () => <UsPresident2024Legend /> },
  { id: "usLegislativeDistricts", render: () => <UsLegislativeLegend /> },
  ...US_DATA_KEYS.map((key) => ({ id: key, render: () => <UsDataLegend layerKey={key} /> })),
  ],
  // <codemod:append US_PACK_LEGEND_SLOTS>
};
