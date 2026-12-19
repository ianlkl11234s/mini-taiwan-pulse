/**
 * 統計的人讀標籤（圖層面板統一 C 段從 `StatisticsDetails.tsx` 搬出）：地理層級、期別、維度名與維度值、
 * 篩選摘要，以及**參考邊界代碼 → 中文來源描述**（spec §6.3 不印內部識別碼）。
 * 連動選單 provider（`state/statisticsLinkedSelect.ts`）、說明・來源、圖例共用同一份。
 */
import type { StatisticsLevel, StatisticsRelease } from './regionalStatisticsLoader';
import { environmentDimensionLabel, environmentDimensionValueLabel } from './environmentStatisticsRecipes';
import { atlasDimensionLabel, atlasDimensionValueLabel, atlasPartialPeriod } from './atlasStatisticsRecipes';
import { displayRocYear, enumLabel } from '../i18n/dataText';
import type { I18nContext } from '../i18n/layerText';
import type { MessageKey } from '../i18n/keys';

/** 介面短句（`statisticsSelect.json`）：沒傳 i18n 或中文＝原中文範本；外文查不到也回中文範本。 */
function ui(i18n: I18nContext | undefined, key: MessageKey, zh: string, vars: Record<string, string> = {}): string {
  const template = !i18n || i18n.active === 'zh-TW' ? zh : i18n.lookup(key) ?? zh;
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => vars[name] ?? whole);
}

export const LEVEL_LABELS: Record<StatisticsLevel, string> = {county:'縣市',township:'鄉鎮市區',village:'村里',statistical_min:'最小統計區',statistical_l1:'第一級統計區',statistical_l2:'第二級統計區',prosecutor_district:'地檢署轄區',gb_lad:'地方行政區',kr_sido:'道級',kr_sigungu:'市郡區',ca_pr:'省／地區',ca_cd:'普查區',ie_la:'地方政府',ie_ed:'選舉分區'};

/** 地理層級的人讀名稱；不傳 i18n＝中文 */
export function statisticsLevelLabel(level: StatisticsLevel, i18n?: I18nContext): string {
  return i18n ? enumLabel('statLevel', level, LEVEL_LABELS[level], i18n) : LEVEL_LABELS[level];
}

export function statisticsPeriodLabel(release: Pick<StatisticsRelease, 'period_start' | 'period_end'> & { release_id?: unknown }, i18n?: I18nContext): string {
  const start = release.period_start, end = release.period_end;
  // 治安等 atlas 部分期別（非全年）明標「部分期別」，不與全年混看（依 release_id 辨識）。
  const partial = atlasPartialPeriod(release);
  if (partial) return ui(i18n, 'statisticsSelect.partialPeriod', '{year} 年 {from}–{to} 月（部分期別）', partial);
  if (start.endsWith('-01-01') && end === `${start.slice(0,4)}-12-31`) return ui(i18n, 'statisticsSelect.periodYear', '{year} 年', { year: start.slice(0,4) });
  // 時點快照（例：戶籍人口月底統計標準日）只顯示一個日期，不寫成「X — X」。
  if (start === end) return ui(i18n, 'statisticsSelect.pointInTime', '{date}（時點）', { date: start });
  return `${start} — ${end}`;
}

/**
 * health.availability（資料可用狀態）與 coverage_status（涵蓋狀態）的顯示文字：只顯示白話，不顯示英文代碼。
 * 已知代碼來源：gis-platform migration 410 的 availability CHECK（CURRENT／STALE／PARTIAL／ERROR／DENIED）、
 * 缺紀錄時 get_stat_health 補 UNKNOWN；coverage 取 bundle provenance.coverage 的 status（目前只有 COMPLETE／PARTIAL）。
 * CURRENT 只代表這份資料可用：上游歷史期別多半也標 CURRENT，不可譯成「最新期別」。
 * 未知代碼一律顯示「狀態未知」，不冒充完整或最新；新增代碼要同步補這裡與 enum.statAvailability／enum.statCoverage 三語（測試會擋）。
 */
export const STATISTICS_AVAILABILITY_CODES = ['CURRENT', 'STALE', 'PARTIAL', 'DENIED', 'ERROR', 'UNKNOWN'] as const;
export const STATISTICS_COVERAGE_CODES = ['COMPLETE', 'PARTIAL', 'UNKNOWN'] as const;
type AvailabilityCode = typeof STATISTICS_AVAILABILITY_CODES[number];
const AVAILABILITY_LABELS: Record<AvailabilityCode, string> = {
  CURRENT: '資料可用',
  STALE: '歷史期別（已有較新期別，數值本身不受影響）',
  PARTIAL: '部分資料（缺值或未分配項目不補 0，詳見來源說明）',
  DENIED: '來源未開放存取',
  ERROR: '資料讀取失敗',
  UNKNOWN: '狀態未知',
};
export function statisticsAvailabilityLabel(value: string, i18n?: I18nContext): string {
  const code: AvailabilityCode = (STATISTICS_AVAILABILITY_CODES as readonly string[]).includes(value) ? value as AvailabilityCode : 'UNKNOWN';
  const zh = AVAILABILITY_LABELS[code];
  return i18n ? enumLabel('statAvailability', code, zh, i18n) : zh;
}
/** 涵蓋狀態：COMPLETE＝完整；PARTIAL＝部分{層級}有資料（層級依圖層是縣市、鄉鎮或村里，沒傳層級就用「地區」）；其他一律「狀態未知」。 */
export function statisticsCoverageStatusText(value: string | undefined, i18n?: I18nContext, area?: string, areasAllCovered = false): string {
  if (value === 'COMPLETE') return i18n ? enumLabel('statCoverage', 'COMPLETE', '完整', i18n) : '完整';
  if (value === 'PARTIAL') {
    // 涵蓋筆數＝應有筆數但狀態仍是 PARTIAL（例：署所屬機關不歸縣市）：地區齊全，缺的是項目，不能寫成「部分地區有資料」。
    if (areasAllCovered) return ui(i18n, 'statistics.coverage.partialItems', '地區齊全，部分項目未納入', {});
    if (area) return ui(i18n, 'statistics.coverage.partialArea', '部分{area}有資料', { area: i18n?.active === 'en' ? area.toLowerCase() : area });
    return i18n ? enumLabel('statCoverage', 'PARTIAL', '部分地區有資料', i18n) : '部分地區有資料';
  }
  return i18n ? enumLabel('statCoverage', 'UNKNOWN', '狀態未知', i18n) : '狀態未知';
}

const DIMENSION_LABELS: Record<string, string> = {
  crop: '作物', season: '期作', year: '年度', animal: '畜種', animal_kind: '畜種', survey_years_roc: '調查年度', area_unit: '面積單位',
  agency_fund: '基金',
  sector: '用電別',
  quarter: '季度',
  budget: '預算',
  budget_type: '預算類型',
  value_basis: '數值基準',
  law_article: '法條',
  geographic_coverage: '地理涵蓋',
  control_zone_class: '管制區類別',
  bus_metric: '統計項目',
  system_id: '系統',
  source_field: '來源欄位',
  accident_class: '事故類別',
  airport_iata: '機場 IATA',
  airport_icao: '機場 ICAO',
  health: '資料新鮮度',
  coverage: '覆蓋狀態',
  refresh: '更新方式',
  geographic_semantics: '地理語意',
  education_stage: '學段',
  source_schema: '來源 schema',
  academic_year_roc: '學年度',
  previous_academic_year_roc: '前一學年度',
  sex: '性別',
  institution_type: '機構類型',
  institution_classification: '機構分類',
  bed_measure: '床位口徑',
  capacity_field: '原始床位欄位',
  registration_scope: '登錄範圍',
  denominator: '分母',
  denominator_roc_year: '分母年度',
  employee_scope: '受僱範圍',
  income_measure: '所得指標',
  industry: '行業',
  period: '期別',
  survey: '調查',
};
const DIMENSION_VALUE_LABELS: Record<string, Record<string, string>> = {
  sector: { residential: '住宅' },
  budget_type: { civil_aviation_fund: '民航基金', public_budget: '公務預算', special_budget: '特別預算' },
  value_basis: { year_to_date_cumulative: '年度累計快照' },
  geographic_coverage: { taipei_only: '僅臺北市', taichung_only: '僅臺中市', taipei_township_only: '僅臺北市 12 區', national_county: '全國縣市', county_location: '縣市所在地' },
  bus_metric: { operating_route_length_km: '期末營業里程', approved_route_count: '核定路線數', urban_bus_operator_count: '市區客運業家數', operating_vehicle_count: '期末營業車輛', accessible_vehicle_count: '期末無障礙車輛', electric_vehicle_count: '期末電動車輛', operating_trip_count: '營業行車次數', operating_vehicle_km: '營業行車里程' },
  system_id: { tmrt: '臺中捷運' },
  geographic_semantics: { station_location: '車站所在地', facility_location_activity: '設施所在地活動' },
  health: { CURRENT: 'CURRENT', STALE: 'STALE' }, coverage: { PARTIAL: 'PARTIAL' }, refresh: { manual: '人工更新' },
  education_stage: { preschool: '幼兒園', elementary: '國民小學', junior_high: '國民中學', senior_high: '高級中等學校' },
  source_schema: { legacy_104_110: '104–110 legacy', current_111_114: '111–114 current', v1_104_114: '104–114 v1' },
  sex: { total: '總計', male: '男', female: '女' },
  institution_type: { general_nursing_home: '一般護理之家' },
  institution_classification: { general_nursing_home: '一般護理之家', postpartum_nursing_home: '產後護理之家' },
  bed_measure: { installed_capacity: '設置／開放容量' },
  registration_scope: { long_term_care_2_0_excludes_c_sites: '長照 2.0（不含 C 據點）' },
  denominator: { year_end_population: '年底人口', filing_household: '申報戶' },
  employee_scope: { national_full_time: '本國籍全時受僱員工' },
  income_measure: { comprehensive_income_median: '綜合所得中位數' },
  industry: { agriculture: '農林漁牧業', industry: '工業', manufacturing: '製造業（工業子集）', services: '服務業' },
  period: { H1: '上半年' },
  survey: { manpower: '人力資源調查' },
};

export function statisticsDimensionLabel(key: string, i18n?: I18nContext): string {
  const zh = key === 'roc_year' ? '年度' : key === 'month' ? '月份'
    : DIMENSION_LABELS[key] ?? environmentDimensionLabel(key) ?? atlasDimensionLabel(key) ?? key;
  return i18n ? enumLabel('statDim', key, zh, i18n) : zh;
}

const BICYCLE_SOURCE_FIELD_LABELS: Record<string, string> = { COLUMN1: '市區租借站數', COLUMN3: '市區年租借次數', COLUMN5: '河濱租借站數', COLUMN6: '河濱自行車數', COLUMN7: '河濱年租借次數' };
const BUS_SOURCE_FIELD_LABELS: Record<string, string> = { COLUMN1: '期末營業里程', COLUMN2: '核定路線數', COLUMN3: '市區客運業家數', COLUMN4: '期末營業車輛', COLUMN5: '期末無障礙車輛', COLUMN6: '期末電動車輛', COLUMN7: '營業行車次數', COLUMN8: '營業行車里程' };

export function statisticsDimensionValueLabel(key: string, value: string, datasetId?: string, i18n?: I18nContext): string {
  if (key === 'roc_year' || key === 'academic_year_roc' || key === 'previous_academic_year_roc' || key === 'denominator_roc_year') {
    return ui(i18n, 'statisticsSelect.rocYear', '民國 {year} 年', { year: i18n ? displayRocYear(value, i18n) : value });
  }
  if (key === 'month') return ui(i18n, 'statisticsSelect.month', '{month} 月', { month: value });
  const zh = dimensionValueZh(key, value, datasetId);
  if (!i18n) return zh;
  // 來源欄位代碼（COLUMN1…）依資料集對到不同中文，所以以中文為代碼；其餘以「維度.值」為代碼。
  return enumLabel('statDimValue', key === 'source_field' ? `${key}.${zh}` : `${key}.${value}`, zh, i18n);
}

function dimensionValueZh(key: string, value: string, datasetId?: string): string {
  if (key === 'source_field') {
    const labels = datasetId === 'segis_bus_operation_county_315fh_1d3' ? BUS_SOURCE_FIELD_LABELS
      : datasetId === 'segis_taipei_bicycle_usage_township_110' ? BICYCLE_SOURCE_FIELD_LABELS
      : BICYCLE_SOURCE_FIELD_LABELS;
    return labels[value] ?? value;
  }
  // atlas 家族的維度值以 dataset 為範圍（例如 sex=all＝全部、site=lung＝肺、支氣管及氣管），優先於通用表。
  const atlas = datasetId ? atlasDimensionValueLabel(datasetId, key, value) : undefined;
  if (atlas) return atlas;
  return DIMENSION_VALUE_LABELS[key]?.[value] ?? environmentDimensionValueLabel(key, value) ?? value;
}

/** Compact, human-readable selection text for the collapsed filter disclosure. */
export function statisticsDimensionSummary(dimensions: Record<string, unknown> | undefined, release?: Pick<StatisticsRelease, 'period_start' | 'period_end'> | null, datasetId?: string, i18n?: I18nContext): string {
  if (!dimensions && !release) return '';
  const colon = ui(i18n, 'statisticsSelect.colon', '：');
  const period = ui(i18n, 'statisticsSelect.period', '期間');
  const parts: string[] = [];
  const year = typeof dimensions?.roc_year === 'string' ? dimensions.roc_year : '';
  const month = typeof dimensions?.month === 'string' ? dimensions.month : '';
  const quarter = typeof dimensions?.quarter === 'string' ? dimensions.quarter : '';
  const monthText = month ? statisticsDimensionValueLabel('month', month, datasetId, i18n) : '';
  if (year) parts.push(`${period}${colon}${statisticsDimensionValueLabel('roc_year', year, datasetId, i18n)}${quarter ? `${ui(i18n, 'statisticsSelect.partSep', '・')}${quarter}` : month ? `${ui(i18n, 'statisticsSelect.partSep', '・')}${monthText}` : ''}`);
  else if (month) parts.push(`${period}${colon}${monthText}`);
  else if (release) parts.push(`${period}${colon}${statisticsPeriodLabel(release, i18n)}`);
  for (const [key, value] of Object.entries(dimensions ?? {})) {
    if (typeof value !== 'string' || !value || key === 'roc_year' || key === 'month' || key === 'quarter' || key === 'agency_fund' || key === 'industry_name') continue;
    parts.push(`${statisticsDimensionLabel(key, i18n)}${colon}${statisticsDimensionValueLabel(key, value, datasetId, i18n)}`);
  }
  if (typeof dimensions?.agency_fund === 'string' && dimensions.agency_fund) parts.push(`${statisticsDimensionLabel('agency_fund', i18n)}${colon}${dimensions.agency_fund}`);
  return parts.join(ui(i18n, 'statisticsSelect.listSep', '；'));
}

// ── 參考邊界代碼 → 中文 ─────────────────────────────────────────────

/**
 * 資料集欄位（`boundary_version`、說明文字）保留原代碼；只有顯示時換成中文。
 * 代碼格式：`<層級>_<機關>_<民國年月日>`（例 `COUNTY_MOI_1140318` ＝ 內政部 114 年 3 月 18 日版縣市界）。
 */
const BOUNDARY_VERSION_LABELS: Record<string, string> = {
  COUNTY_MOI_1140318: '內政部縣市界（114 年 3 月 18 日版）',
  TOWN_MOI_1140318: '內政部鄉鎮市區界（114 年 3 月 18 日版）',
  VILLAGE_NLSC_1150119: '國土測繪中心村里界（115 年 1 月 19 日版）',
  VILLAGE_NLSC_1150817: '內政部村里界（115 年 8 月 17 日版）',
  VILLAGE_SEGIS_112: 'SEGIS 112 年村里界（綜所稅原生界線）',
  TOWNSHIP_REFERENCE_MOI_11501: '內政部鄉鎮市區統計參考界（115 年 1 月版）',
  township_reference_20260626_v1: '鄉鎮市區參考界（2026-06-26 第 1 版）',
  township_boundary_20260626_identity_only: '鄉鎮市區代碼對照（2026-06-26，只核對代碼）',
  county_identity_only: '縣市代碼對照（只核對代碼）',
  ONS_LAD_202405: '英國國家統計局地方行政區界（2024 年 5 月版）',
  ONS_LAD_202605: '英國國家統計局地方行政區界（2026 年 5 月版）',
  KR_SIDO_ADMDONGKOR_20261001: '南韓道級行政區界（2026-10-01 版）',
  KR_SGG_ADMDONGKOR_20261001: '南韓市郡區行政區界（2026-10-01 版）',
  CA_PR_CBF2021: '加拿大省／地區界（2021 年普查）',
  CA_CD_CBF2021: '加拿大普查區界（2021 年普查）',
  IE_LA_TAILTE2026: '愛爾蘭地方政府界（Tailte Éireann 2026）',
  IE_ED_CSO2022: '愛爾蘭選舉分區界（2022 年普查）',
  PROSECUTOR_DISTRICT_TOWN_MOI_1140318_v1: '地檢署轄區界（以內政部 114 年 3 月 18 日版鄉鎮市區界依 115 年司法轄區合併；非縣市）',
};
const BOUNDARY_CODE = /\b(?:ONS_LAD_202405|ONS_LAD_202605|KR_SIDO_ADMDONGKOR_20261001|KR_SGG_ADMDONGKOR_20261001|CA_PR_CBF2021|CA_CD_CBF2021|IE_LA_TAILTE2026|IE_ED_CSO2022|COUNTY_MOI_1140318|TOWN_MOI_1140318|VILLAGE_NLSC_1150119|VILLAGE_NLSC_1150817|VILLAGE_SEGIS_112|TOWNSHIP_REFERENCE_MOI_11501|township_reference_20260626_v1|township_boundary_20260626_identity_only|county_identity_only|PROSECUTOR_DISTRICT_TOWN_MOI_1140318_v1)\b/g;

/** 類別型統計（最高黨等）的單位：值是類別碼，不是可加總的數量。 */
export const STATISTICS_CATEGORY_CODE_UNIT = '類別碼';

/** 單一邊界版本代碼的中文描述；查無對照時不印代碼。 */
export function boundaryVersionLabel(code: unknown, i18n?: I18nContext): string {
  if (typeof code !== 'string' || !code) return ui(i18n, 'statisticsSelect.boundaryNotProvided', '未提供');
  const zh = BOUNDARY_VERSION_LABELS[code];
  if (!zh) return ui(i18n, 'statisticsSelect.boundaryUnnamed', '未命名的參考邊界版本');
  return i18n ? enumLabel('statBoundary', code, zh, i18n) : zh;
}

/**
 * 統計「位置口徑」（配方的 location_semantics）：中文原句是 key，查 `enum.statLocationBasis.<原句>`；
 * 查不到退回中文原文（參考界代碼照 humanizeStatisticsText 換成可讀名稱）。
 */
export function statisticsLocationBasis(zh: string, i18n: I18nContext): string {
  return enumLabel('statLocationBasis', zh, humanizeStatisticsText(zh), i18n);
}

/**
 * 統計圖例備註（配方 legend 的 notes、zero_note、類別名）：同位置口徑，中文原句是 key，查 `enum.statLegendNote.<原句>`；
 * 查不到退回中文原文（欄位名、檔名、邊界代碼照 humanizeStatisticsText 換成白話）。
 */
export function statisticsLegendNote(zh: string, i18n: I18nContext): string {
  return enumLabel('statLegendNote', zh, humanizeStatisticsText(zh), i18n);
}

/**
 * 統計「資料限制」（配方的 disclosure）：同位置口徑，中文原句是 key，查 `enum.statDisclosure.<原句>`；
 * 查不到退回中文原文（參考界代碼換成可讀名稱）。
 */
export function statisticsDisclosure(zh: string, i18n: I18nContext): string {
  const stripBold = (text: string) => text.replace(/\*\*/g, '');
  if (i18n.active !== 'zh-TW' && i18n.lookup(`enum.statDisclosure.${zh}` as never) == null) warnMissingDisclosure(zh, i18n.active);
  return stripBold(enumLabel('statDisclosure', zh, humanizeStatisticsText(zh), i18n));
}

const warnedDisclosures = new Set<string>();
/** 外文介面缺「資料限制」譯文時退回中文；只在開發模式警告一次，正式站保持安靜。 */
function warnMissingDisclosure(zh: string, locale: string): void {
  if (!import.meta.env.DEV || warnedDisclosures.has(zh)) return;
  warnedDisclosures.add(zh);
  console.warn(`[i18n] enum.statDisclosure 缺 ${locale} 譯文，退回中文：${zh.slice(0, 40)}…`);
}

/**
 * 統計說明（配方 disclosure，正本隨 analytics release 產生）裡夾帶的欄位名、檔名與英文工程句，
 * 顯示前換成白話。原句仍是 en／ja 譯文的 key，所以只在顯示時換，不改配方（spec §6.3）。
 */
const PLAIN_REPLACEMENTS: readonly (readonly [RegExp, string])[] = [
  [/\s*display geometry is (.+?) local reference; source has no native geometry id\./g, "（地圖以$1為參考邊界，來源本身沒有圖形）"],
  [/幼兒園 legacy\/current schema 分開選擇，不跨 schema 計算年增減/g, "幼兒園新舊兩種統計表分開選擇，不跨表計算年增減"],
  [/`\*` 為 suppressed；`-` 為 not_reported/g, "「*」為來源隱匿、「-」為未回報"],
  [/為 not_applicable/g, "不計算（不適用）"],
  [/值為 null/g, "不給值"],
  [/(即|為|標) missing/g, "$1缺值"],
  [/reference boundary 在 EPSG:3826 的平面面積/g, "參考邊界的平面面積"],
  [/（household_registration_population population_total）/g, ""],
  [/取自 household_registration_population（ODRP014）/g, "取自內政部戶籍人口統計"],
  [/取自 household_registration_population/g, "取自內政部戶籍人口統計"],
  [/category 為(.+?)、subCategory 為/g, "分類為$1、子分類為"],
  [/SHP／KML／GeoJSON／WMS 等圖資格式/g, "各種圖資格式"],
  [/，https?:\/\/[^）\s]+）/g, "）"],
  [/[，、]\s*[\w-]+\.csv(?=[，）])/g, ""],
  [/取 Average-prices-(\d{4})-(\d{2})\.csv/g, "取 $1-$2 平均房價表"],
  [/ONS 的 (Price Index of Private Rents, UK: monthly price statistics)/g, "ONS 的「$1」"],
  [/（SHP、KML、GeoJSON 等）/g, "（如 SHP、KML 等）"],
  [/選舉資料庫 votedata\.zip/g, "選舉資料庫正式檔"],
  [/^school_location_township$/, "學校所在鄉鎮市區"],
  [/表 (T\d+)_(\d+)/g, "表 $1.$2"],
  [/與 (T\d+)_(\d+)/g, "與 $1.$2"],
];

/** 說明文字裡夾帶的邊界代碼換成中文描述，欄位名與檔名換成白話（其餘文字不動）。 */
export function humanizeStatisticsText(text: string, i18n?: I18nContext): string;
export function humanizeStatisticsText(text: string | undefined, i18n?: I18nContext): string | undefined;
export function humanizeStatisticsText(text: string | undefined, i18n?: I18nContext): string | undefined {
  const humanized = text?.replace(BOUNDARY_CODE, (code) => BOUNDARY_VERSION_LABELS[code] ? boundaryVersionLabel(code, i18n) : code);
  return humanized === undefined ? undefined : PLAIN_REPLACEMENTS.reduce((acc, [re, to]) => acc.replace(re, to), humanized);
}
