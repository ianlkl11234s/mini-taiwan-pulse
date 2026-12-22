import { useCallback, useRef, useSyncExternalStore, type CSSProperties } from 'react';
import { getAgriRecipe, AGRI_EXISTING_LAYER_REFERENCES } from '../../data/agriStatisticsRecipes';
import { getSocialRecipe } from '../../data/socialStatisticsRecipes';
import { getLaborRecipe, getLaborStatisticsPresentationMetric, laborLocationSemantics } from '../../data/laborStatisticsRecipes';
import { environmentLegendRows, getEnvironmentRecipe } from '../../data/environmentStatisticsRecipes';
import { PROSECUTOR_DISTRICT_LEGEND_NOTE, addictionStatusLegendRows, getAddictionRecipe } from '../../data/addictionStatisticsRecipes';
import { getLandslideRecipe } from '../../data/landslideStatisticsRecipes';
import { STATISTICS_CATEGORY_NOT_APPLICABLE_COLOR } from '../../data/statisticsFillColor';
import { atlasBinaryLegendRows, atlasCategoryLegendRows, atlasDimensionNote, atlasLazyFamily, atlasScaleNote, atlasStatusLegendRows, getAtlasRecipe } from '../../data/atlasStatisticsRecipes';
import { demographicsIndicatorNoteParts, demographicsIndicatorNoteText, demographicsYtdParts, demographicsPeriodLabel, demographicsSource, getDemographicsRecipe } from '../../data/demographicsStatisticsRecipes';
import { getComparisonRecipe } from '../../data/comparisonStatisticsRecipes';
import { getEducationPresentationView } from '../../data/statisticsPresentationViews';
import { layerVisibilityStore } from '../../state/layerVisibilityStore';
import { LAYER_MANIFEST, type LayerManifestEntry } from '../../data/layerManifest';
import type { LayerVisibility } from '../../types';
import { regionalStatisticsStore } from '../../state/regionalStatisticsStore';
import { STATISTICS_RECIPES, STATISTICS_RENDER_KEYS, statisticsBaseKey, statisticsRenderRecipe, type StatisticsLayerKey, type StatisticsRenderKey } from '../../data/regionalStatisticsRecipes';
import type { StatisticsLevel, StatisticsRecipe } from '../../data/regionalStatisticsLoader';
import { statisticsColorStops } from '../../data/statisticsColorScale';
import { FONT_SIZE, FONT_CJK, SPACING } from '../../styles/designTokens';
import { LegendFillOpacityCtx, LegendNestedCircles, LegendNotesDisclosure, LegendRow, LegendTitle, SwatchDot, SwatchHatch, SwatchSquare, useLegendTheme } from '../legend/legendKit';
import { PROPORTIONAL_CIRCLE, proportionalCircleRadius, proportionalLegendValues, statisticsCircleData } from '../../map/statisticsCircles';
import { statisticsCircleHollow, statisticsPresentationMode } from '../../state/statisticsPresentationStore';
import { statisticsFillOpacity } from '../../data/statisticsVisuals';
import { useLayerParams } from '../../state/layerParamsStore';
import { compareCircleReference, compareDotUnit, statisticsRightStoreKey } from '../../state/compareStatistics';
import { dataDotUnit, dotTotal } from '../../map/statisticsDots';
import { CompareStatisticsLegend, type StatisticsLegendPart } from '../compare/CompareStatisticsLegend';
import { useStatisticsRecipeDetails } from '../../hooks/useStatisticsRecipeDetails';
import { STATISTICS_CATEGORY_CODE_UNIT, boundaryVersionLabel, humanizeStatisticsText, statisticsDimensionLabel, statisticsDimensionSummary, statisticsDimensionValueLabel, statisticsDisclosure, statisticsLocationBasis, statisticsPeriodLabel, statisticsAvailabilityLabel, statisticsCoverageStatusText, statisticsLegendNote } from '../../data/statisticsLabels';
import { TIME_DIMENSION_KEYS } from '../../data/statisticsSmallMultiples';
import { unparseableStatisticsReleaseCount } from '../../data/statisticsSelection';
import { localeStore, useLocale, type LocaleSnapshot } from '../../state/localeStore';
import type { MessageKey } from '../../i18n/keys';
import { statisticsFrequency, statisticsTitle, statisticsUnit } from '../../i18n/statisticsText';
import { statisticsLicense, statisticsPublisher } from '../../i18n/agencyText';

/** 出典行（機關、授權、data.gov.tw 代號）不進圖例：在圖層「說明・來源」（spec §5.32／§5.22） */
/** 「STALE（歷史期別：…）」去掉英文狀態碼；short 只留冒號前的短語（預設圖例用） */
export function availabilityPlain(label: string, short = false): string {
  return short ? label.split(/[（(]/)[0]!.trim() : label;
}
export const SOURCE_NOTE = /^\u51fa\u5178[\uff1a:]/;
const LIVESTOCK_TOWNSHIP_STATISTICS_DATASET = 'livestock_township_statistics';

/** Health coverage denominators use the recipe's actual geographic level. */
const LEVEL_KEYS: Record<StatisticsLevel, MessageKey> = {
  county: 'statistics.level.county', township: 'statistics.level.township', village: 'statistics.level.village',
  statistical_min: 'statistics.level.statistical_min', statistical_l1: 'statistics.level.statistical_l1',
  statistical_l2: 'statistics.level.statistical_l2', prosecutor_district: 'statistics.level.prosecutor_district',
  gb_lad: 'statistics.level.gb_lad', kr_sido: 'statistics.level.kr_sido', kr_sigungu: 'statistics.level.kr_sigungu',
  ca_pr: 'statistics.level.ca_pr', ca_cd: 'statistics.level.ca_cd',
  ie_la: 'statistics.level.ie_la', ie_ed: 'statistics.level.ie_ed',
};
/** 地理層級名稱（不傳 i18n＝目前語系快照；中文介面即原中文） */
export function statisticsLevelLabel(level: StatisticsLevel, i18n: LocaleSnapshot = localeStore.getSnapshot()): string {
  return i18n.t(LEVEL_KEYS[level]);
}
export function statisticsCoverageAreaLabel(recipe: Pick<StatisticsRecipe, 'level'> & { datasetId?: string; dataset_id?: string }, i18n: LocaleSnapshot = localeStore.getSnapshot()): string {
  if ((recipe.datasetId ?? recipe.dataset_id) === LIVESTOCK_TOWNSHIP_STATISTICS_DATASET) return i18n.t('statistics.area.livestockTownshipRows');
  return statisticsLevelLabel(recipe.level, i18n);
}
export function statisticsCoverageStatusLabel(isAgri: boolean, i18n: LocaleSnapshot = localeStore.getSnapshot()): string {
  return isAgri ? i18n.t('statistics.coverageStatusAgri') : i18n.t('statistics.coverageStatus');
}
export function statisticsSelectedTupleAreaLabel(recipe: Pick<StatisticsRecipe, 'level'> & { datasetId?: string; dataset_id?: string }, i18n: LocaleSnapshot = localeStore.getSnapshot()): string {
  return i18n.t((recipe.datasetId ?? recipe.dataset_id) === LIVESTOCK_TOWNSHIP_STATISTICS_DATASET ? 'statistics.tuple.livestockTownship' : 'statistics.tuple.region');
}
/** 發布的涵蓋狀態不是 COMPLETE 就是不完整：分子＝分母不代表底層資料完整（上游 PARTIAL 會被保留，例 22 縣市都有觀測值但仍是 PARTIAL） */
export function statisticsCoverageIncomplete(health: { coverage_status?: string | null } | null | undefined): boolean {
  return Boolean(health?.coverage_status) && health!.coverage_status !== 'COMPLETE';
}
/** 覆蓋狀態整行（圖例與說明框共用） */
function coverageLine(health: NonNullable<ReturnType<typeof useStatisticsSnapshot>['health']>, isAgri: boolean, recipe: Pick<StatisticsRecipe, 'level'> & { unit: string }, i18n: LocaleSnapshot): string {
  // 類別型（最高黨等，單位＝類別碼）把類別碼加總成「未分配」沒有意義，不顯示該段（VPB-4：英文出現 "unallocated 0 category code"）
  const categorical = String(health.currency ?? recipe.unit) === STATISTICS_CATEGORY_CODE_UNIT;
  return i18n.t(categorical ? 'statistics.coverageLineCategorical' : 'statistics.coverageLine', {
    label: statisticsCoverageStatusLabel(isAgri, i18n), status: statisticsCoverageStatusText(health.coverage_status, i18n, statisticsCoverageAreaLabel(recipe, i18n), health.coverage_numerator != null && health.coverage_numerator === health.coverage_denominator),
    numerator: String(health.coverage_numerator ?? '—'), denominator: String(health.coverage_denominator ?? '—'),
    area: statisticsCoverageAreaLabel(recipe, i18n),
    unallocated: statisticsValueLabel(health.unallocated_total, statisticsUnit(String(health.currency ?? recipe.unit), i18n), i18n),
  });
}
export function useStatisticsSnapshot(key: string) {
  return useSyncExternalStore(cb => regionalStatisticsStore.subscribe(key, cb), () => regionalStatisticsStore.getSnapshot(key), () => regionalStatisticsStore.getSnapshot(key));
}
/** 圖例計算會讀「別層」或右側 key::R 的資料：訂閱這些 store key，任一份載入／更新就重畫 */
function useStatisticsStoresTick(keys: readonly string[]) {
  const version = useRef(0);
  const joined = keys.join('|');
  const subscribe = useCallback((callback: () => void) => {
    const offs = joined.split('|').filter(Boolean).map(key => regionalStatisticsStore.subscribe(key, () => { version.current += 1; callback(); }));
    return () => offs.forEach(off => off());
  }, [joined]);
  return useSyncExternalStore(subscribe, () => version.current);
}
function publicLink(value: unknown): string | undefined {
  if (typeof value !== 'string') return;
  try { const url = new URL(value); if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) return value; } catch { /* no link */ }
}
export function statisticsValueLabel(value: unknown, unit: string, i18n: LocaleSnapshot = localeStore.getSnapshot()): string {
  return typeof value === 'number' && Number.isFinite(value) ? `${value.toLocaleString()}${unit ? ` ${unit}` : ''}` : i18n.t('statistics.notProvided');
}

/** Mirrors the Mapbox `step` expression: one numeric colour per interval. */
type StatisticsDisplayFormat = { locale?: string; maximumFractionDigits?: number };

function statisticsLegendThreshold(value: number, format?: StatisticsDisplayFormat): string {
  if (!format?.maximumFractionDigits && format?.maximumFractionDigits !== 0) return String(value);
  const rounded = Number(value.toFixed(format.maximumFractionDigits));
  const display = new Intl.NumberFormat(format.locale, { maximumFractionDigits: format.maximumFractionDigits }).format(value);
  return rounded === value ? display : `≈${display}`;
}

export function statisticsLegendRows(recipe: Pick<typeof STATISTICS_RECIPES[StatisticsLayerKey], 'breaks' | 'colors'>, format?: StatisticsDisplayFormat, i18n: LocaleSnapshot = localeStore.getSnapshot()) {
  const { t } = i18n;
  const stops = statisticsColorStops(recipe.breaks, recipe.colors);
  if (stops.length === 0) return [{ color: recipe.colors[0]!, label: t('statistics.legend.allValues') }];
  return [{ color: recipe.colors[0]!, label: t('statistics.legend.below', { value: statisticsLegendThreshold(stops[0]!.value, format) }) }].concat(stops.map((stop, index) => ({
    color: stop.color,
    label: index === stops.length - 1 ? t('statistics.legend.atOrAbove', { value: statisticsLegendThreshold(stop.value, format) }) : t('statistics.legend.range', { from: statisticsLegendThreshold(stop.value, format), to: statisticsLegendThreshold(stops[index + 1]!.value, format) }),
  })));
}
/**
 * 統計的「說明・來源」內容（圖層面板統一 C 段）：期別、指標、細項已改由共用連動選單
 * （`state/statisticsLinkedSelect.ts` → `ParamControlList`）渲染；這裡只剩位置口徑、資料限制、
 * 來源與處理紀錄、相關圖層。放在展開區最後的「說明・來源」裡（`LayerInfoLine`）。
 * 參考邊界一律顯示中文來源描述（`boundaryVersionLabel`），原代碼留在資料集欄位。
 */
export function StatisticsDetails({ layerKey, textColor }: { layerKey: StatisticsRenderKey; textColor: string }) {
  const i18n = useLocale();
  const { t } = i18n;
  const state = useStatisticsSnapshot(layerKey);
  const source = state.source;
  const freshness = source?.freshness as { last_checked_at?: string; outcome?: string } | undefined;
  const activeBaseKey = statisticsBaseKey(layerKey, state.selection?.indicatorId);
  const recipeDetailsFamily = getAgriRecipe(activeBaseKey) ? 'agri' : getSocialRecipe(activeBaseKey) || getEducationPresentationView(layerKey) ? 'social'
    : atlasLazyFamily(activeBaseKey);
  const selectorsReady = useStatisticsRecipeDetails(recipeDetailsFamily);
  const unparseableCount = selectorsReady ? unparseableStatisticsReleaseCount(layerKey, state.releases, state.selection?.indicatorId) : 0;
  const selected = state.selection?.releaseId ?? state.release?.release_id ?? '';
  const selectedRelease = state.releases.find(release => release.release_id === selected) ?? state.release;
  const recipe = statisticsRenderRecipe(layerKey, state.selection?.indicatorId);
  const view = getEducationPresentationView(layerKey);
  const agri = getAgriRecipe(activeBaseKey);
  const social = getSocialRecipe(activeBaseKey);
  const labor = getLaborRecipe(activeBaseKey);
  const environment = getEnvironmentRecipe(activeBaseKey);
  const demographics = getDemographicsRecipe(activeBaseKey);
  const addiction = getAddictionRecipe(activeBaseKey);
  const landslide = getLandslideRecipe(activeBaseKey);
  const atlas = getAtlasRecipe(activeBaseKey);
  const atlasNote = atlas ? atlasDimensionNote(activeBaseKey, state.selection?.dimensions) : undefined;
  const demographicsNote = demographics ? demographicsIndicatorNoteText(demographicsIndicatorNoteParts(demographics), demographicsYtdParts(demographics), i18n) : undefined;
  const selectedLaborMetric = getLaborStatisticsPresentationMetric(layerKey, state.selection?.indicatorId);
  const selectionSummary = statisticsDimensionSummary(state.selection?.dimensions, selectedRelease, recipe.dataset_id, i18n);
    const factStyle: CSSProperties = { margin: 0, minWidth: 0, lineHeight: 1.45 };
  return <div className="statistics-details" style={{ display: 'flex', flexDirection: 'column', gap: SPACING.sm, minWidth: 0, maxWidth: '100%', fontFamily: FONT_CJK, fontSize: FONT_SIZE.sm, color: textColor, lineHeight: 1.45 }}>
    <style>{`.statistics-details summary:focus-visible{outline:2px solid currentColor;outline-offset:2px}`}</style>
    {agri && import.meta.env.DEV && import.meta.env.VITE_AGRI_STATISTICS_PREVIEW === 'true' && <p style={factStyle}>{t('statistics.details.previewAgri')}</p>}
    {labor && import.meta.env.DEV && import.meta.env.VITE_LABOR_STATISTICS_PREVIEW === 'true' && <p style={factStyle}>{t('statistics.details.previewLabor')}</p>}
    {demographics && import.meta.env.DEV && import.meta.env.VITE_DEMOGRAPHICS_STATISTICS_PREVIEW === 'true' && <p style={factStyle}>{t('statistics.details.previewDemographics')}</p>}
    {view && import.meta.env.DEV && <a href="/statistics-accessibility-review.html" target="_blank" rel="noreferrer">{t('statistics.details.accessibilityLink')}</a>}
    {selectionSummary && <p style={factStyle}><strong>{t('statistics.details.selection')}</strong>{selectionSummary}</p>}
    {labor && <p style={factStyle}><strong>{t('statistics.details.locationBasis')}</strong>{statisticsLocationBasis(laborLocationSemantics(labor), i18n)}</p>}
    {environment && <p style={factStyle}><strong>{t('statistics.details.locationBasis')}</strong>{statisticsLocationBasis(environment.location_semantics, i18n)}</p>}
    {environment && <p style={factStyle}><strong>{t('statistics.details.dataLimits')}</strong>{statisticsDisclosure(environment.disclosure, i18n)}</p>}
    {demographics && <p style={factStyle}><strong>{t('statistics.details.locationBasis')}</strong>{statisticsLocationBasis(demographics.location_semantics, i18n)}</p>}
    {addiction && <p style={factStyle}><strong>{t('statistics.details.locationBasis')}</strong>{statisticsLocationBasis(addiction.location_semantics, i18n)}</p>}
    {addiction && <p style={factStyle}><strong>{t('statistics.details.dataLimits')}</strong>{statisticsDisclosure(addiction.disclosure, i18n)}</p>}
    {landslide && <p style={factStyle}><strong>{t('statistics.details.locationBasis')}</strong>{statisticsLocationBasis(landslide.location_semantics, i18n)}</p>}
    {landslide && <p style={factStyle}><strong>{t('statistics.details.dataLimits')}</strong>{statisticsDisclosure(landslide.disclosure, i18n)}</p>}
    {atlas && <p style={factStyle}><strong>{t('statistics.details.locationBasis')}</strong>{statisticsLocationBasis(atlas.location_semantics, i18n)}</p>}
    {atlasNote && <p style={factStyle}><strong>{t('statistics.details.subIndicatorDirection')}</strong>{atlasNote}</p>}
    {atlas && <p style={factStyle}><strong>{t('statistics.details.dataLimits')}</strong>{statisticsDisclosure(atlas.disclosure, i18n)}</p>}
    {demographics && <p style={factStyle}><strong>{t('statistics.details.dataLimits')}</strong>{statisticsDisclosure(demographics.disclosure, i18n)}{demographicsNote ? ` ${demographicsNote}` : ''}</p>}
    <details><summary>{t('statistics.details.sourceLog')}</summary>
      <div style={{ display: 'grid', gap: 5, paddingTop: 6, overflowWrap: 'anywhere' }}>
        {agri && <span>{(agri.disclosure ? statisticsDisclosure(agri.disclosure, i18n) : humanizeStatisticsText(agri.boundary_semantics))}</span>}
        {agri?.source_statistical_boundary_version && <span>{t('statistics.details.statRefBoundary', { stat: boundaryVersionLabel(agri.source_statistical_boundary_version, i18n), actual: boundaryVersionLabel(agri.boundary_version, i18n) })}</span>}
        {social?.disclosure && <span>{statisticsDisclosure(social.disclosure, i18n)}</span>}
        {social && <span>{t('statistics.details.refBoundary', { boundary: boundaryVersionLabel(social.boundary_version, i18n), semantics: humanizeStatisticsText(social.boundary_semantics) ?? t('statistics.details.refBoundaryDefault') })}</span>}
        {labor && <span>{t('statistics.details.displayBoundary', { boundary: boundaryVersionLabel(labor.boundary_version, i18n), semantics: humanizeStatisticsText(labor.boundary_semantics) ?? '' })}</span>}
        {environment && <span>{t('statistics.details.sourceDatasetBoundary', { title: environment.source_title ?? t('statistics.notProvided'), publisher: statisticsPublisher(environment.publisher, i18n), boundary: boundaryVersionLabel(environment.boundary_version, i18n) })}</span>}
        {environment?.derived && <span>{t('statistics.details.derivedEnvironment')}</span>}
        {addiction && <span>{t('statistics.details.sourceDatasetLicense', { title: addiction.source_title, publisher: statisticsPublisher(addiction.publisher, i18n), license: statisticsLicense(addiction.license, i18n), boundary: boundaryVersionLabel(addiction.boundary_version, i18n) })}</span>}
        {addiction?.derived && <span>{t(addictionDerivedKey(addiction))}</span>}
        {landslide && <span>{t('statistics.details.sourceDatasetLicense', { title: landslide.source_title, publisher: statisticsPublisher(landslide.publisher, i18n), license: statisticsLicense(landslide.license, i18n), boundary: boundaryVersionLabel(landslide.boundary_version, i18n) })}</span>}
        {atlas && <span>{t('statistics.details.sourceDatasetLicense', { title: atlas.source_title, publisher: statisticsPublisher(atlas.publisher, i18n), license: statisticsLicense(atlas.license, i18n), boundary: boundaryVersionLabel(atlas.boundary_version, i18n) })}</span>}
        {atlas?.derived && <span>{t('statistics.details.derivedAddiction')}</span>}
        {demographics && <span>{t('statistics.details.sourceDemographics', { provider: statisticsPublisher(demographicsSource(demographics).provider, i18n), license: statisticsLicense(demographicsSource(demographics).license, i18n), boundary: boundaryVersionLabel(demographics.boundary_version, i18n), semantics: humanizeStatisticsText(demographics.boundary_semantics) ?? '' })}</span>}
        {labor?.layer_key === 'statsLaborCountyEmploymentByIndustry' && <span>{t('statistics.details.laborIndustryNote')}</span>}
        {selectedLaborMetric?.formula && <span>{t('statistics.details.derivationFormula', { formula: selectedLaborMetric.formula })}</span>}
        <span>{t('statistics.details.levelUnit', { level: statisticsLevelLabel(recipe.level, i18n), unit: statisticsUnit(recipe.unit, i18n) })}</span>
        {'freshness' in recipe && <span>{t('statistics.details.freshness', { value: String(recipe.freshness), frequency: statisticsFrequency(recipe.frequency, i18n) })}</span>}
        {state.health?.availability && <span>{t('statistics.legend.availability', { value: statisticsAvailabilityLabel(state.health.availability, i18n) })}</span>}
        {state.health?.reason && <span>{t('statistics.details.reason', { reason: state.health.reason })}</span>}
        {state.data && <span>{t('statistics.details.loaded', { observed: state.data.features.filter(f => f.properties?.status === 'observed').length, total: state.data.features.length, area: statisticsSelectedTupleAreaLabel(recipe, i18n) })}</span>}
        {view && getComparisonRecipe(activeBaseKey)?.indicator_id.endsWith('_per_10000_residents') && <span>{t('statistics.details.perCapitaNote')}</span>}
        {'interpretationNote' in recipe && <span>{String(recipe.interpretationNote)}</span>}
        {agri && state.data && <span>{t('statistics.details.countsAgri', { missing: state.data.features.filter(f => f.properties?.status === 'missing' && f.properties?.source_status !== 'not_reported').length, suppressed: state.data.features.filter(f => f.properties?.status === 'suppressed').length, notReported: state.data.features.filter(f => f.properties?.source_status === 'not_reported').length })}</span>}
        {environment && state.data && <span>{t('statistics.details.countsEnvironment', { zero: state.data.features.filter(f => f.properties?.status === 'observed' && f.properties?.value === 0).length, missing: state.data.features.filter(f => f.properties?.status !== 'observed').length })}</span>}
        {addiction && state.data && <span>{t('statistics.details.countsAddiction', { zero: state.data.features.filter(f => f.properties?.status === 'observed' && f.properties?.value === 0).length, notApplicable: state.data.features.filter(f => f.properties?.status === 'not_applicable').length, missing: state.data.features.filter(f => f.properties?.status === 'missing').length, suppressed: state.data.features.filter(f => f.properties?.status === 'suppressed').length })}</span>}
        {atlas && state.data && <span>{t('statistics.details.countsAtlas', { zero: state.data.features.filter(f => f.properties?.status === 'observed' && f.properties?.value === 0).length, notApplicable: state.data.features.filter(f => f.properties?.status === 'not_applicable').length, missing: state.data.features.filter(f => f.properties?.status === 'missing').length, suppressed: state.data.features.filter(f => f.properties?.status === 'suppressed').length })}</span>}
        {landslide && state.data && <span>{t('statistics.details.countsLandslide', { zero: state.data.features.filter(f => f.properties?.status === 'observed' && f.properties?.value === 0).length, missing: state.data.features.filter(f => f.properties?.status !== 'observed').length })}</span>}
        {demographics && state.data && <span>{t('statistics.details.countsDemographics', { zero: state.data.features.filter(f => f.properties?.status === 'observed' && f.properties?.value === 0).length, missing: state.data.features.filter(f => f.properties?.status !== 'observed').length })}</span>}
        {labor && state.data && <span>{t('statistics.details.countsLabor', { zero: state.data.features.filter(f => f.properties?.status === 'observed' && f.properties?.value === 0).length, notCovered: state.data.features.filter(f => f.properties?.missing_reason === 'source_not_covered').length, mismatch: state.data.features.filter(f => f.properties?.missing_reason === 'source_join_or_time_mismatch').length })}</span>}
        {unparseableCount > 0 && <span role="alert">{t('statistics.details.unparseable', { count: unparseableCount })}</span>}
        {state.health?.coverage_status && <span>{coverageLine(state.health, Boolean(agri), recipe, i18n)}</span>}
      </div>
      {source ? <div style={{ display: 'grid', gap: 5, paddingTop: 6, overflowWrap: 'anywhere' }}>
        <span>{t('statistics.details.publisher', { value: source.publisher == null ? t('statistics.notProvided') : statisticsPublisher(String(source.publisher), i18n) })}</span>
        <span>{t('statistics.details.publishedAt', { value: source.published_at ? String(source.published_at) : t('statistics.details.noPublishedAt') })}</span>
        <span>{t('statistics.details.retrievedAt', { value: String(source.retrieved_at ?? t('statistics.notProvided')) })}</span>
        <span>{t('statistics.details.period', { start: String(source.period_start ?? ''), end: String(source.period_end ?? '') })}</span>
        <span>{t('statistics.details.updateFrequency', { value: statisticsFrequency(recipe.frequency, i18n) })}</span>
        <span>{t('statistics.details.lastChecked', { value: freshness?.last_checked_at ?? t('statistics.details.notChecked'), note: freshness?.outcome === 'failed' ? t('statistics.details.checkFailed') : freshness?.outcome === 'unchanged' ? t('statistics.details.checkUnchanged') : '' })}</span>
        <span>{t('statistics.details.license', { value: source.license == null ? t('statistics.notProvided') : statisticsLicense(String(source.license), i18n) })}</span>
        <span>{t('statistics.details.processing', { value: humanizeStatisticsText(String((source.processing_summary as { processing_description?: string } | undefined)?.processing_description ?? source.method_version ?? t('statistics.notProvided'))) })}</span>
        <span>{t('statistics.details.rawSha', { value: String(source.raw_sha256 ?? t('statistics.notProvided')) })}</span>
        <span>{t('statistics.details.boundary', { value: boundaryVersionLabel(source.boundary_version, i18n) })}</span>
        <span>{t('statistics.details.boundaryNote')}</span>
        {publicLink(source.source_landing_url) && <a style={{ color: textColor, textDecoration: 'underline' }} href={String(source.source_landing_url)} target="_blank" rel="noreferrer">{t('statistics.details.landing')}</a>}
        {publicLink(source.source_download_url) && <a style={{ color: textColor, textDecoration: 'underline' }} href={String(source.source_download_url)} target="_blank" rel="noreferrer">{t('statistics.details.download')}</a>}
      </div> : <span>{t('statistics.details.loadForSource')}</span>}
    </details>
    {agri && AGRI_EXISTING_LAYER_REFERENCES.some(ref => ref.group === agri.group) && <details><summary>{t('statistics.details.crossTopicIndex')}</summary><div style={{ display: 'grid', gap: 4 }}>{AGRI_EXISTING_LAYER_REFERENCES.filter(ref => ref.group === agri.group).map(ref => <button key={ref.layer_key} type="button" onClick={() => layerVisibilityStore.toggle(ref.layer_key as keyof LayerVisibility)}>{t('statistics.details.indexEntry', { group: ref.group, subgroup: ref.subgroup, name: manifestLayerName(ref.layer_key, i18n) })}</button>)}</div></details>}
    {agri && <details><summary>{t('statistics.details.relatedLayers')}</summary><div style={{ display: 'grid', gap: 4 }}>{agri.related_layer_keys.filter(key => key in LAYER_MANIFEST).map(key => <button key={key} type="button" onClick={() => layerVisibilityStore.toggle(key as keyof LayerVisibility)}>{manifestLayerName(key, i18n)}</button>)}</div></details>}
    {social && social.related_layer_keys.length > 0 && <details><summary>{t('statistics.details.relatedLayers')}</summary><div style={{ display: 'grid', gap: 4 }}>{social.related_layer_keys.filter(key => key in LAYER_MANIFEST).map(key => <button key={key} type="button" onClick={() => layerVisibilityStore.toggle(key as keyof LayerVisibility)}>{manifestLayerName(key, i18n)}</button>)}</div></details>}
  </div>;
}
/** manifest label 是識別字不翻；畫面上優先借 layers.json 的圖層譯名 */
function manifestLayerName(key: string, i18n: LocaleSnapshot): string {
  const label = (LAYER_MANIFEST[key as keyof LayerVisibility] as LayerManifestEntry).label ?? key;
  return i18n.active === 'zh-TW' ? label : i18n.lookup(`layer.${key}`) ?? label;
}
/** 統計圖例入口：比較模式時由 `CompareStatisticsLegend` 決定畫一份或左右兩份（spec §5.32）；平常＝`StatisticsLegendView` */
export function StatisticsLegend({ layerKey }: { layerKey: StatisticsRenderKey }) {
  return <CompareStatisticsLegend layerKey={layerKey} View={StatisticsLegendView}><StatisticsLegendView layerKey={layerKey} /></CompareStatisticsLegend>;
}
/**
 * 比較模式合成圖例（`compare/CompareStatisticsLegend.tsx`，spec §5.32）用的零件：`storeKey` 讀右側那份（`key::R`）；
 * `part` 只畫其中一塊——`title`（指標名＋單位＋色階說明）、`period`（一行期別＋細項摘要）、`rows`（色票或比例圓）、
 * `notes`（狀態列、出典與註記）。沒給 `part`＝一般的完整圖例（非比較模式照舊）。
 */
export function StatisticsLegendView({ layerKey, storeKey = layerKey, part }: { layerKey: StatisticsRenderKey; storeKey?: string; part?: StatisticsLegendPart }) {
  const i18n = useLocale();
  const { t: tr } = i18n;
  const state = useStatisticsSnapshot(storeKey);
  const baseKey = statisticsBaseKey(layerKey, state.selection?.indicatorId);
  const t = useLegendTheme();
  // 同地圖（regionalStatisticsMap）：色階依底圖換暗底版，色票畫「滑桿值（＝實際填色透明度）× 底圖陸地色」合成色（LG-14）。
  const recipe = statisticsRenderRecipe(layerKey, state.selection?.indicatorId, state.selection?.dimensions, { isDark: t.isDark });
  const sliderOpacity = useLayerParams(layerKey)[`${layerKey}Opacity`];
  const fillOpacity = statisticsFillOpacity(typeof sliderOpacity === 'number' ? sliderOpacity : undefined, t.isDark);
  const agri = getAgriRecipe(baseKey);
  const social = getSocialRecipe(baseKey);
  const labor = getLaborRecipe(baseKey);
  const environment = getEnvironmentRecipe(baseKey);
  const demographics = getDemographicsRecipe(baseKey);
  const addiction = getAddictionRecipe(baseKey);
  const landslide = getLandslideRecipe(baseKey);
  const atlas = getAtlasRecipe(baseKey);
  const atlasScaleRaw = atlas ? atlasScaleNote(baseKey, state.selection?.dimensions) : undefined;
  const atlasScale = atlasScaleRaw ? statisticsLegendNote(atlasScaleRaw, i18n) : undefined;
  // 二元圖例（自來水不合格：有／無；金融服務欠缺鄉鎮：名單內／外）不是連續色階，不顯示「淺 → 深」通用說明。
  const atlasBinaryRows = atlas ? atlasBinaryLegendRows(atlas, recipe.colors)?.map(row => ({ ...row, label: statisticsLegendNote(row.label, i18n) })) ?? null : null;
  // 類別型（最高黨）：每類一列、用類別名（不顯示門檻區間與「淺 → 深」）。
  const atlasCategoryLegend = atlas ? atlasCategoryLegendRows(atlas)?.map(row => ({ color: row.color, label: statisticsLegendNote(row.label, i18n) })) ?? null : null;
  const binaryRows = (environment ? environmentLegendRows(environment, recipe.colors)?.map(row => ({ ...row, label: statisticsLegendNote(row.label, i18n) })) : null) ?? atlasBinaryRows ?? atlasCategoryLegend;
  // 呈現方式＝比例圓：色階列換成三圓套疊；點密度：換成「一點＝N」（圖例只負責顯示，切換在圖層控制區）；缺值斜線等狀態列照舊
  const presentation = statisticsPresentationMode(layerKey);
  const circle = presentation === 'circle';
  const dots = presentation === 'dots';
  /** 比例圓或點密度：不用固定色階門檻 */
  const sized = circle || dots;
  // 比較模式的期別行用「期間＋細項」摘要（期別可能在 roc_year 細項裡，只看 release 會左右一樣）
  const period = state.release ? (demographics ? demographicsPeriodLabel(baseKey, state.release, i18n) : undefined) ?? statisticsPeriodLabel(state.release, i18n) : tr('statistics.legend.notLoaded');
  // 非時間的細項（設立別、性別…）：選了哪一項要寫在圖例上，否則「私立」與「全部」的圖長得一樣、讀者看不出差別
  const seriesDimensionText = Object.entries(state.selection?.dimensions ?? {})
    .filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1] !== '' && !TIME_DIMENSION_KEYS.has(entry[0]) && entry[0] !== 'month' && entry[0] !== 'quarter')
    .map(([key, value]) => `${statisticsDimensionLabel(key, i18n)}${tr('statisticsSelect.colon')}${statisticsDimensionValueLabel(key, value, recipe.dataset_id, i18n)}`).join(tr('statisticsSelect.listSep'));
  const title = <LegendTitle zh={statisticsTitle(baseKey, recipe.label, i18n, 'valueTransform' in recipe && Boolean(recipe.valueTransform))} style={{ marginBottom: 0 }} />;
  const scaleNote = binaryRows || sized ? null : atlasScale ?? tr(recipe.breaks.some(value => value < 0) ? 'statistics.legend.diverging' : 'statistics.legend.sequential');
  const loadState = <>{state.loading && <span>{tr('statistics.legend.loading')}</span>}{state.error && <span role="alert" title={i18n.active === 'zh-TW' ? undefined : state.error}>{i18n.active === 'zh-TW' ? state.error : tr('statistics.loadFailed')}</span>}</>;
  const rows = dots ? <StatisticsDotLegend layerKey={layerKey} data={state.data} unit={statisticsUnit(recipe.unit, i18n)} color={recipe.colors[recipe.colors.length - 1]!} />
    : circle ? <StatisticsCircleLegend layerKey={layerKey} data={state.data} level={recipe.level} unit={statisticsUnit(recipe.unit, i18n)} color={recipe.colors[recipe.colors.length - 1]!} isDark={t.isDark} />
    : (binaryRows || statisticsLegendRows(recipe, social?.format ?? labor?.format ?? environment?.format ?? demographics?.format ?? addiction?.format ?? landslide?.format ?? atlas?.format, i18n)).map((row, index, all) => { const own = index === all.length - 1 ? atlas?.legend.last_class_label : index === 0 ? atlas?.legend.first_class_label : null; return own ? { ...row, label: statisticsLegendNote(own, i18n) } : row; }).map(({ color, label }) => <LegendRow key={`${color}:${label}`} swatch={<SwatchSquare color={color} />}>{label}</LegendRow>);
  // 比較合成圖例：右側載入中／失敗要單獨顯示（共用色階時只畫左側 rows，右側狀態不能被吞掉）
  if (part === 'status') return state.loading || state.error ? <div style={{ fontSize: FONT_SIZE.sm, color: t.textDefault, display: 'grid', gap: 4 }}>{loadState}</div> : null;
  if (part === 'period') return <span>{(state.release ? statisticsDimensionSummary(state.selection?.dimensions, state.release, recipe.dataset_id, i18n) : '') || period}</span>;
  if (part === 'title' || part === 'rows') {
    return <LegendFillOpacityCtx.Provider value={fillOpacity}><div style={{ fontSize: FONT_SIZE.sm, color: t.textDefault, display: 'grid', gap: 4 }}>
      {part === 'title' ? <>{title}<span>{statisticsUnit(recipe.unit, i18n)}{scaleNote ? ` · ${scaleNote}` : ''}</span></> : <>{loadState}{rows}</>}
    </div></LegendFillOpacityCtx.Provider>;
  }
  // LG-12：文字色走圖例主題（淡色底圖不再是暗色主題的淺字）；F-3 A：缺值細斜線、遮蔽交叉斜線，同地圖
  // spec §5.32：預設只留標題、期別、單位、色階、實際出現的缺值色票與不完整涵蓋；口徑、門檻、缺值原因收進「說明 ›」，出典／授權在「說明・來源」
  const features = state.data?.features ?? [];
  const present = (kind: string) => features.some(feature => feature.properties?.status === kind);
  const shortLabel = (text: string) => text.split(/[（(]/)[0]!.trim() || text;
  const atlasStatus = atlas ? atlasStatusLegendRows(atlas).filter(({ kind }) => part === 'notes' || present(kind)).map(row => ({ ...row, full: statisticsLegendNote(row.label, i18n) })) : [];
  const availability = state.health?.availability;
  const health = state.health;
  const coverageIncomplete = statisticsCoverageIncomplete(health);
  // 分子＝分母但狀態仍非 COMPLETE：不能顯示「22 / 22」像是完整，改說「地區齊全，部分項目未納入」，細節在說明裡
  const coverageShort = coverageIncomplete && health!.coverage_numerator != null && health!.coverage_denominator != null && health!.coverage_numerator !== health!.coverage_denominator
    ? tr('statistics.legend.coverageShort', { numerator: health!.coverage_numerator.toLocaleString(i18n.active), denominator: health!.coverage_denominator.toLocaleString(i18n.active), area: statisticsCoverageAreaLabel(recipe, i18n) })
    : coverageIncomplete ? (health!.coverage_numerator != null && health!.coverage_numerator === health!.coverage_denominator
      ? statisticsCoverageStatusText(health!.coverage_status, i18n, statisticsCoverageAreaLabel(recipe, i18n), true)
      : tr('statistics.legend.coveragePartial')) : null;
  const fullSwatchRows = <>
    {addiction && addictionStatusLegendRows(addiction).map(({ kind, hatch, label }) => <LegendRow key={kind} swatch={<SwatchHatch kind={hatch} />}>{statisticsLegendNote(label, i18n)}</LegendRow>)}
    {landslide?.status_labels.missing && <LegendRow swatch={<SwatchHatch kind="missing" />}>{tr('statistics.legend.hatchLabel', { label: statisticsLegendNote(landslide.status_labels.missing, i18n) })}</LegendRow>}
    {atlasStatus.map(({ kind, hatch, solid, full }) => <LegendRow key={kind} swatch={solid ? <SwatchSquare color={STATISTICS_CATEGORY_NOT_APPLICABLE_COLOR} /> : <SwatchHatch kind={hatch} />}>{part === 'notes' ? full : shortLabel(full)}</LegendRow>)}
    {!addiction && !landslide && !atlas && <LegendRow swatch={<SwatchHatch kind="missing" />}>{tr(dots && (social || labor || environment || demographics) ? 'statistics.legend.hatchDots' : circle && (social || labor || environment || demographics) ? 'statistics.legend.hatchCircle' : social || labor || environment || demographics ? 'statistics.legend.hatchSocial' : 'statistics.legend.hatchDefault')}</LegendRow>}
    {(agri || social) && <LegendRow swatch={<SwatchHatch kind="suppressed" />}>{tr('statistics.legend.crossHatch')}</LegendRow>}
  </>;
  // 預設只列「這一期真的有」的缺值，用短標籤；完整說法（fullSwatchRows）留在「說明 ›」
  const hasMissing = features.some(({ properties }) => properties?.status && !['observed', 'suppressed'].includes(String(properties.status)));
  const shortSwatchRows = atlas ? fullSwatchRows : <>
    {hasMissing && <LegendRow swatch={<SwatchHatch kind="missing" />}>{tr('statistics.legend.missingShort')}</LegendRow>}
    {present('suppressed') && <LegendRow swatch={<SwatchHatch kind="suppressed" />}>{tr('statistics.legend.suppressedShort')}</LegendRow>}
  </>;
  const notesBody = <>
    {'freshness' in recipe && <span>{tr('statistics.legend.freshness', { value: String(recipe.freshness), frequency: statisticsFrequency(recipe.frequency, i18n) })}</span>}
    {/* 比較模式的合成圖例標題已有「淺 → 深」，notes 不重複 */}
    {!sized && part !== 'notes' && scaleNote && <span>{scaleNote}</span>}
    {addiction?.level === 'prosecutor_district' && <span>{statisticsLegendNote(PROSECUTOR_DISTRICT_LEGEND_NOTE, i18n)}</span>}
    {addiction?.legend.zero_note && <span>{statisticsLegendNote(addiction.legend.zero_note, i18n)}</span>}
    {landslide?.legend.zero_note && <span>{statisticsLegendNote(landslide.legend.zero_note, i18n)}</span>}
    {landslide?.legend.display_note && <span>{statisticsLegendNote(landslide.legend.display_note, i18n)}</span>}
    {atlas?.legend.zero_note && <span>{statisticsLegendNote(atlas.legend.zero_note, i18n)}</span>}
    {atlas?.legend.display_note && <span>{statisticsLegendNote(atlas.legend.display_note, i18n)}</span>}
    {atlas?.legend.notes?.filter(note => !SOURCE_NOTE.test(note)).map((note) => <span key={note}>{statisticsLegendNote(note, i18n)}</span>)}
    {part !== 'notes' && atlasStatus.filter(({ full }) => shortLabel(full) !== full).map(({ kind, full }) => <span key={kind}>{full}</span>)}
    {agri && <span>{tr('statistics.legend.notReported', { label: statisticsLegendNote(agri.legend.not_reported_label, i18n) })}</span>}
    {labor && <><span>{tr('statistics.legend.locationBasis', { value: statisticsLocationBasis(laborLocationSemantics(labor), i18n) })}</span><span>{tr('statistics.legend.boundaryDisclosed', { boundary: boundaryVersionLabel(labor.boundary_version, i18n) })}</span></>}
    {/* 比例圓不用固定色階門檻：改說明最大圓的參考值會隨期別變（人口類照舊帶來源） */}
    {circle && <span>{demographics ? tr('statistics.legend.circleReferenceSource', { provider: demographicsSource(demographics).provider }) : tr('statistics.legend.circleReference')}</span>}
    {dots && <span>{demographics ? tr('statistics.legend.dotReferenceSource', { provider: demographicsSource(demographics).provider }) : tr('statistics.legend.dotReference')}</span>}
    {sized && (addiction ?? atlas) && <span>{tr('statistics.legend.locationBasis', { value: statisticsLocationBasis((addiction ?? atlas)!.location_semantics, i18n) })}</span>}
    {!sized && demographics && <span>{tr('statistics.legend.fixedDemographics', { provider: statisticsPublisher(demographicsSource(demographics).provider, i18n) })}</span>}
    {!sized && addiction && <span>{tr('statistics.legend.fixedAddiction', { value: statisticsLocationBasis(addiction.location_semantics, i18n) })}</span>}
    {!sized && landslide && <span>{tr('statistics.legend.fixedLandslide')}</span>}
    {!sized && atlas && <span>{tr('statistics.legend.fixedAtlas', { dims: atlas.dimensions.length && atlas.legend.by_dimension ? tr('statistics.legend.perDimensionThresholds') : '', value: statisticsLocationBasis(atlas.location_semantics, i18n) })}</span>}
  </>;
  if (part === 'notes') {
    return <LegendFillOpacityCtx.Provider value={fillOpacity}><div style={{ fontSize: FONT_SIZE.sm, color: t.textDefault, display: 'grid', gap: 4 }}>
      {availability && <span>{tr('statistics.legend.availability', { value: availabilityPlain(statisticsAvailabilityLabel(availability, i18n)) })}</span>}
      {health?.coverage_status && <span>{coverageLine(health, Boolean(agri), recipe, i18n)}</span>}
      {fullSwatchRows}
      {notesBody}
    </div></LegendFillOpacityCtx.Provider>;
  }
  return <LegendFillOpacityCtx.Provider value={fillOpacity}><div style={{ fontSize: FONT_SIZE.sm, color: t.textDefault, display: 'grid', gap: 4 }}>
    {title}
    <span>{period} · {statisticsUnit(recipe.unit, i18n)}</span>
    {seriesDimensionText && <span>{seriesDimensionText}</span>}
    {availability === 'STALE' && <span>{tr('statistics.legend.availability', { value: availabilityPlain(statisticsAvailabilityLabel(availability, i18n), true) })}</span>}
    {coverageShort && <span>{coverageShort}</span>}
    {loadState}
    {rows}
    {shortSwatchRows}
    <LegendNotesDisclosure resetKey={`${layerKey}|${state.selection?.indicatorId ?? ''}`}>{coverageIncomplete && health && <span>{coverageLine(health, Boolean(agri), recipe, i18n)}</span>}{!atlas && fullSwatchRows}{notesBody}</LegendNotesDisclosure>
  </div></LegendFillOpacityCtx.Provider>;
}

/** 數字拆成「數值」與「量級」（萬、K…）：數值用等寬字、量級與單位用 CJK 字型（LG-10） */
function compactParts(value: number, locale: string): { value: string; compact: string } {
  const parts = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).formatToParts(value);
  return {
    value: parts.filter(part => ['integer', 'group', 'decimal', 'fraction', 'minusSign'].includes(part.type)).map(part => part.value).join(''),
    compact: parts.filter(part => part.type === 'compact').map(part => part.value).join(''),
  };
}

/** LG-5 比例圓圖例：三個套疊圓（與地圖同一個半徑公式與參考值）＋「圓面積代表數量」 */
function StatisticsCircleLegend({ layerKey, data, level, unit, color, isDark }: { layerKey: StatisticsRenderKey; data: GeoJSON.FeatureCollection | null | undefined; level: string; unit: string; color: string; isDark: boolean }) {
  const i18n = useLocale();
  // 參考值讀右側 key::R、空心／實心讀其他統計層的資料與模式：都要訂閱
  useStatisticsStoresTick([...STATISTICS_RENDER_KEYS.filter(other => other !== layerKey), statisticsRightStoreKey(layerKey)]);
  if (!data) return null;
  const own = statisticsCircleData(data).reference;
  // 比較中左右期別不同：與兩張地圖共用較大的參考值（同一個圓大小在左右代表同一數量）
  const reference = compareCircleReference(layerKey, own) ?? own;
  if (!reference) return <span>{i18n.t('statistics.legend.circleNoPositive')}</span>;
  const hollow = statisticsCircleHollow(layerKey);
  const items = proportionalLegendValues(reference).map((value) => {
    const { value: number, compact } = compactParts(value, i18n.active);
    const suffix = `${compact}${compact && i18n.active !== 'en' ? '' : ' '}${unit}`.trim();
    return { r: proportionalCircleRadius(value, reference, level), value: number, suffix };
  });
  return <>
    <LegendNestedCircles items={items} {...(hollow ? { ring: PROPORTIONAL_CIRCLE.ring.color[isDark ? 'dark' : 'light'] } : { fill: color })} />
    <span>{i18n.t('statistics.legend.circleArea')}</span>
  </>;
}

/** 點密度圖例：一個點樣本＋「一點＝N 單位」＋位置隨機、餘數規則（N 與地圖同一支、比較時共用較大者） */
function StatisticsDotLegend({ layerKey, data, unit, color }: { layerKey: StatisticsRenderKey; data: GeoJSON.FeatureCollection | null | undefined; unit: string; color: string }) {
  const i18n = useLocale();
  useStatisticsStoresTick([statisticsRightStoreKey(layerKey)]);
  if (!data) return null;
  if (!(dotTotal(data) > 0)) return <span>{i18n.t('statistics.legend.dotNoPositive')}</span>;
  const own = dataDotUnit(data);
  const value = compareDotUnit(layerKey, own) ?? own;
  return <>
    <LegendRow swatch={<SwatchDot color={color} />}>{i18n.t('statistics.legend.dotUnit', { value: new Intl.NumberFormat(i18n.active).format(value), unit })}</LegendRow>
    <span>{i18n.t('statistics.legend.dotRandom')}</span>
    <span>{i18n.t('statistics.legend.dotRemainder')}</span>
  </>;
}

/** 成癮衍生指標的說明 key（服務據點另有說明） */
function addictionDerivedKey(recipe: { dataset_id: string }) {
  return recipe.dataset_id === 'addiction_service_points' ? 'statistics.details.derivedAddictionPoints' as const : 'statistics.details.derivedAddiction' as const;
}
