// 美國國家包：headerLabels.ts（B1 P5a；由 scripts/layers/move-country-pack.ts 從中央登記簿搬來，之後就在這裡維護）。
// ⚠️ 只能經 src/countries/packs.ts 的 ensureCountryPack 動態載入，不可從國家目錄以外靜態 import（lint 擋）。
import type { UsPopupType } from "./popupTypes";
import { type UsDataKey } from "./keys";
import { US_DATA_SPECS } from "./usDataLayers";

const US_HEADER_LABELS = Object.fromEntries(US_DATA_SPECS.map((s) => [s.key, `${s.title.fallback.zh} ${s.title.fallback.en}`])) as Record<UsDataKey, string>;


export const US_PACK_HEADER_LABELS = {
  usAdminBoundaries: "行政邊界 Administrative Boundaries",
  usPopulation: "人口密度 Population Density",
  usCountySocioeconomic: "郡社經指標 County Socioeconomics",
  usCountyHousing: "郡住宅指標 County Housing",
  usCountyRisk: "郡災害風險與宣告 County Hazard Risk",
  usCountyBusiness: "郡事業單位 County Businesses",
  usCountyLivestock: "郡畜牧 County Livestock",
  usNibrsCounty: "各郡犯罪通報 County Crime Reporting",
  usPresident2024: "2024 總統選舉 2024 Presidential Election",
  usLegislativeDistricts: "國會與州議會選區 Legislative Districts",
  ...US_HEADER_LABELS,
  // <codemod:append US_PACK_HEADER_LABELS>
} satisfies Record<UsPopupType, string>;
