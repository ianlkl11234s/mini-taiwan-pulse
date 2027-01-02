import { Row, SourceFooter } from './shared';
import { useLocale } from '../../state/localeStore';
import { enumLabel } from '../../i18n/dataText';
import { placeName, placeNameList } from '../../i18n/placeText';
import { statisticsLicense, statisticsPublisher } from '../../i18n/agencyText';
import { statisticsTitle, statisticsUnit } from '../../i18n/statisticsText';
import type { LocaleSnapshot } from "../../state/localeStore";
import { boundaryVersionLabel, humanizeStatisticsText, statisticsAvailabilityLabel, statisticsCoverageStatusText, statisticsDisclosure, statisticsLevelLabel, statisticsLocationBasis, statisticsPeriodLabel, statisticsLegendNote } from '../../data/statisticsLabels';
import type { StatisticsLevel } from '../../data/regionalStatisticsLoader';
import { demographicsIndicatorNoteText, demographicsYtdText, type DemographicsYtdParts } from '../../data/demographicsStatisticsRecipes';
import { atlasCategoryLabel } from '../../data/atlasStatisticsRecipes';
import { useCompareState } from '../../state/compareStore';

const INPUT_LABELS: Record<string, string> = {
  official_complete_county_sum: '22縣市同類合計', numerator: '分子', denominator: '分母', numerator_hectares: '同類面積（公頃）',
  denominator_hectares: '行政面積（公頃）', admin_area_km2: '行政面積（平方公里）',
  local_category_ha: '當地同類面積（公頃）', local_admin_ha: '當地行政面積（公頃）',
  national_category_ha: '全臺同類面積（公頃）', national_admin_ha: '全臺行政面積（公頃）',
  denominator_population: '分母人口', population: '分母人口', heads: '在養頭／隻數', farms: '飼養場數',
  source_participation_rate_pct: '來源勞動力參與率（%）',
};
/** 台灣才有的字樣依國家切換：英國統計（geometry 帶 nation）的全國同類合計不是「22縣市」。 */
const NATIONAL_INPUT_LABELS: Record<string, readonly [string, string]> = {
  official_complete_county_sum: ['official_complete_national_sum', '全國同類合計'],
};
const GB_NATION_KEYS = {
  England: 'popup.baseMap.gbNationEngland',
  Scotland: 'popup.baseMap.gbNationScotland',
  Wales: 'popup.baseMap.gbNationWales',
  'Northern Ireland': 'popup.baseMap.gbNationNorthernIreland',
} as const;
/** 處理版本代碼（例 `crime-stats-annual-v1`）只給人看版次；完整代碼放 title */
function methodVersionText(code: string, t: LocaleSnapshot["t"]): string {
  const version = /-v(\d+)(?:-|$)/.exec(code)?.[1];
  return version ? t('popup.regionalStatistics.methodVersionN', { version }) : code;
}

function inputValue(value: unknown, i18n: LocaleSnapshot): string {
  const { t, formatNumber } = i18n;
  if (typeof value === 'number') return formatNumber(value, {maximumFractionDigits: 4});
  if (value && typeof value === 'object') {
    const row = value as Record<string, unknown>;
    if (row.status === 'observed' && typeof row.value === 'number') return inputValue(row.value, i18n);
    if (row.status) return t('popup.regionalStatistics.notComputable', { value: String(row.source_token || row.status) });
  }
  return String(value ?? t('popup.common.noData'));
}


/** 資料限制：人口統計 loader 另附原句（disclosure_base）與指標說明分段，外文逐段查譯文；其餘家族整句查譯文 */
function disclosureText(props: Record<string, unknown>, i18n: LocaleSnapshot): string {
  if (typeof props.disclosure_base !== 'string') return statisticsDisclosure(String(props.disclosure), i18n);
  let ytd = props.period_ytd;
  if (typeof ytd === 'string') { try { ytd = JSON.parse(ytd); } catch { ytd = undefined; } }
  const parts = typeof props.disclosure_note_parts === 'string' && props.disclosure_note_parts ? props.disclosure_note_parts.split('\n') : [];
  const note = demographicsIndicatorNoteText(parts, ytd && typeof ytd === 'object' ? ytd as DemographicsYtdParts : undefined, i18n);
  return [statisticsDisclosure(props.disclosure_base, i18n), note].filter(Boolean).join(' ');
}

/** 期別：人口統計 loader 附結構化期別（period_ytd／period_start／period_end）讓外文依語系組句；其餘照 period_label */
function periodText(props: Record<string, unknown>, i18n: LocaleSnapshot): string {
  let ytd = props.period_ytd;
  if (typeof ytd === 'string') { try { ytd = JSON.parse(ytd); } catch { ytd = undefined; } }
  if (ytd && typeof ytd === 'object') return demographicsYtdText(ytd as DemographicsYtdParts, i18n);
  if (typeof props.period_start === 'string' && typeof props.period_end === 'string') return statisticsPeriodLabel({ release_id: props.release_id, period_start: props.period_start, period_end: props.period_end }, i18n);
  return String(props.period_label ?? props.release_id ?? '—');
}

export function RegionalStatisticsPanel({ props }: { props: Record<string, unknown> }) {
  const i18n = useLocale();
  const { t } = i18n;
  // 比較模式：標出點的是哪一側（右圖點擊會帶 compare_side: "right"；DESIGN §4）
  const compare = useCompareState();
  const compareSide = compare.enabled ? t(props.compare_side === 'right' ? 'compare.popupRight' : 'compare.popupLeft') : undefined;
  // 非勞動力率（loader 以 complement_100 換算）：公式與說明在 loader 寫中文，外文由這裡翻
  const complement = props.value_transform === 'complement_100';
  let format = props.format;
  if (typeof format === 'string') { try { format = JSON.parse(format); } catch { format = undefined; } }
  let inputs = props.inputs;
  if (typeof inputs === 'string') { try { inputs = JSON.parse(inputs); } catch { inputs = undefined; } }
  const numericFormat = format as { locale?: string; maximumFractionDigits?: number } | undefined;
  const observed = props.status === 'observed' && typeof props.value === 'number';
  // 類別型圖層（最高黨）：值是類別碼，popup 顯示類別名而不是數字。
  const categoryLabel = observed && typeof props.layer_key === 'string' ? atlasCategoryLabel(props.layer_key, props.value) : undefined;
  // 地檢署轄區（area_code PD_xxx）不是行政區：名稱用地檢署全銜，另列涵蓋縣市，避免被讀成縣市。
  const prosecutorDistrict = typeof props.area_code === 'string' && props.area_code.startsWith('PD_');
  // 英國統計：非數值狀態用 recipe 標籤（not_applicable＝未涵蓋、missing＝無資料），不顯示內部狀態碼。
  const gbNation = typeof props.nation === 'string' && props.nation in GB_NATION_KEYS ? props.nation as keyof typeof GB_NATION_KEYS : undefined;
  const inputLabel = (key: string) => {
    const national = gbNation ? NATIONAL_INPUT_LABELS[key] : undefined;
    return national ? enumLabel('regionalStatisticsInput', national[0], national[1], i18n) : enumLabel('regionalStatisticsInput', key, INPUT_LABELS[key]!, i18n);
  };
  const missingLabel = typeof props.status_label === 'string' ? statisticsLegendNote(props.status_label, i18n)
    : props.status === 'suppressed' ? t('popup.regionalStatistics.suppressed')
    : props.source_status === 'not_reported' ? t('popup.regionalStatistics.notReported')
      : t('popup.regionalStatistics.missingData', { status: String(props.status ?? 'missing') });
  return <>
    {compareSide && <Row label={t('compare.popupSide')} value={compareSide} />}
    <Row label={prosecutorDistrict ? t('popup.regionalStatistics.prosecutorDistrict') : t('popup.field.region')} value={prosecutorDistrict || props.area_name == null ? String(props.area_name ?? props.area_code ?? '—') : placeName(String(props.area_name), i18n, props.area_code as string | number | null | undefined)} />
    {prosecutorDistrict && <Row label={t('popup.regionalStatistics.coveredCounties')} value={`${props.counties == null ? '—' : placeNameList(String(props.counties), i18n)}${typeof props.township_count === 'number' ? t('popup.regionalStatistics.townshipCount', { count: props.township_count }) : ''}`} />}
    {prosecutorDistrict && <Row field="caution" value={t('popup.regionalStatistics.prosecutorCaution')} />}
    {gbNation && <Row label={t('popup.baseMap.gbNation')} value={t(GB_NATION_KEYS[gbNation])} />}
    {/* 南韓統計（geometry 帶 sido_name）：市郡區名常重複（如「중구」），補所屬道級；道級帶英文名。 */}
    {typeof props.sido_name === 'string' && props.sido_code !== props.area_code && <Row label={t('popup.baseMap.krSido')} value={props.sido_name} />}
    {typeof props.area_name_en === 'string' && typeof props.sido_name === 'string' && <Row label={t('popup.baseMap.krNameEnglish')} value={props.area_name_en} />}
    <Row label={t('popup.regionalStatistics.indicator')} value={props.indicator_name == null ? '—' : typeof (props.title_layer_key ?? props.layer_key) === 'string' ? statisticsTitle(String(props.title_layer_key ?? props.layer_key), String(props.indicator_name), i18n, props.title_is_presentation === true) : String(props.indicator_name)} />
    <Row label={t('popup.regionalStatistics.value')} value={categoryLabel !== undefined ? statisticsLegendNote(categoryLabel, i18n) : observed ? `${Number(props.value).toLocaleString(numericFormat?.locale, { maximumFractionDigits: numericFormat?.maximumFractionDigits ?? 3 })} ${props.unit == null ? '' : statisticsUnit(String(props.unit), i18n)}` : props.status === 'not_applicable' && typeof props.status_label === 'string' ? missingLabel : t('popup.regionalStatistics.notZero', { label: missingLabel })} />
    {props.source_status != null && <Row label={t('popup.regionalStatistics.sourceStatus')} value={String(props.source_status)} />}
    {props.source_token != null && <Row label={t('popup.regionalStatistics.sourceToken')} value={String(props.source_token)} />}
    {props.missing_reason != null && <Row label={t('popup.regionalStatistics.missingReason')} value={String(props.missing_reason)} />}
    <Row label={t('popup.regionalStatistics.period')} value={periodText(props, i18n)} />
    {props.location_semantics != null && <Row label={t('popup.regionalStatistics.locationBasis')} value={statisticsLocationBasis(String(props.location_semantics), i18n)} />}
    {props.disclosure != null && <Row field="dataLimits" value={disclosureText(props, i18n)} />}
    {props.comparison_formula != null && <Row label={t('popup.regionalStatistics.formula')} value={complement ? t('popup.regionalStatistics.complementFormula') : String(props.comparison_formula)} />}
    {inputs != null && typeof inputs === 'object' && Object.entries(inputs).filter(([key]) => key in INPUT_LABELS).map(([key, value]) => <Row key={key} label={inputLabel(key)} value={inputValue(value, i18n)} />)}
    {props.interpretation != null && <Row label={t('popup.regionalStatistics.interpretation')} value={complement ? t('popup.regionalStatistics.complementInterpretation') : String(props.interpretation)} />}
    {props.time_caveat != null && <Row label={t('popup.regionalStatistics.timeBasis')} value={String(props.time_caveat)} />}
    <Row label={t('popup.regionalStatistics.refBoundary')} value={props.boundary_version == null ? '—' : boundaryVersionLabel(props.boundary_version, i18n)} />
    {props.boundary_semantics != null && <Row label={t('popup.regionalStatistics.boundaryRole')} value={humanizeStatisticsText(String(props.boundary_semantics))} />}
    {props.source_statistical_boundary_version != null && <Row label={t('popup.regionalStatistics.statRefVersion')} value={boundaryVersionLabel(props.source_statistical_boundary_version, i18n)} />}
    {props.availability != null && <Row label={t('popup.regionalStatistics.availability')} value={statisticsAvailabilityLabel(String(props.availability), i18n)} />}
    {props.coverage_status != null && <Row label={t('popup.regionalStatistics.coverageStatus')} value={statisticsCoverageStatusText(String(props.coverage_status), i18n, typeof props.area_level === 'string' ? statisticsLevelLabel(props.area_level as StatisticsLevel, i18n) : undefined, props.coverage_numerator != null && props.coverage_numerator === props.coverage_denominator)} />}
    {props.coverage_numerator != null && props.coverage_denominator != null && <Row label={t('popup.regionalStatistics.coverageCount')} value={`${String(props.coverage_numerator)}／${String(props.coverage_denominator)}`} />}
    {props.method_version != null && <Row label={t('popup.regionalStatistics.methodVersion')} value={methodVersionText(String(props.method_version), t)} title={String(props.method_version)} />}
    {typeof props.attribution === 'string' && <Row label={t('popup.regionalStatistics.attribution')} value={props.attribution} />}
    {/* 來源卡：feature 帶 R2 來源紀錄的 publisher／license／source_url，機關與授權依語系翻（查不到退回原文）；
        FeatureInfoPanel 把 regionalStatistic 列為 FOOTER_SELF_MANAGED，不再疊中央「來源資訊待補」。 */}
    <SourceFooter props={{
      source_org: props.publisher == null ? '' : statisticsPublisher(String(props.publisher), i18n),
      source_url: typeof props.source_url === 'string' ? props.source_url : '',
      attribution_href: typeof props.attribution_href === 'string' ? props.attribution_href : undefined,
      license: typeof props.license === 'string' ? statisticsLicense(props.license, i18n) : '',
    }} />
  </>;
}
