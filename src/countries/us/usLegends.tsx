// 美國圖例（2026-11-25 第 0–1 波）：行政邊界、人口密度、規格驅動 9 層（重用菲律賓 PhSpecLegend）。SSOT：data/usDataLayers.ts。
// 來源、授權、資料日期在圖層「說明・來源」，圖例只留色階、單位、縮放與涵蓋範圍提示。
import { LegendNote, LegendRow, LegendTitle, SwatchLine, SwatchSquare, useLegendTheme } from "../../components/legend/legendKit";
import { LAYER_MANIFEST, type LayerName } from "../../data/layerManifest";
import { localizeLayerName } from "../../i18n/layerText";
import { useLocale } from "../../state/localeStore";
import { BOUNDARY_GRAY, LINE_WIDTH } from "../../map/mapStyleScale";
import { US_ADMIN_NOTES, US_DENSITY_LABELS_BY_LEVEL, US_NOT_COVERED_COLOR, US_POPULATION_NOTES, US_SPEC_BY_KEY, US_HOUSING_METRICS, US_BUSINESS_METRICS, US_BUSINESS_NOTES, US_LIVESTOCK_METRICS, US_LIVESTOCK_NOTES, US_HOUSING_NOTES, US_NIBRS_METRICS, US_NIBRS_NOTES, US_PRESIDENT_METRICS, US_PRESIDENT_NODATA, US_PRESIDENT_NOTES, US_PRESIDENT_PARTIAL, US_LEGIS_LEVELS, US_LEGIS_NOTES, US_SOCIO_METRICS, US_SOCIO_NOTES, US_RISK_METRICS, US_RISK_NOTES, pickL3, type UsCountyMetric } from "./usDataLayers";
import type { UsDataKey } from "./keys";
import { usDensityColors, usMetricColors } from "./useUsLayers";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";

function useLayerTitle(key: string): string {
  const i18n = useLocale();
  const name = (LAYER_MANIFEST as Record<string, { name?: LayerName }>)[key]?.name;
  return name ? localizeLayerName(key, name, i18n).primary : key;
}

export function UsAdminBoundariesLegend() {
  const { locale } = useLocale();
  const title = useLayerTitle("usAdminBoundaries");
  const t = useLegendTheme();
  const color = BOUNDARY_GRAY[t.isDark ? "dark" : "light"];
  return <div>
    <LegendTitle zh={title} />
    <LegendRow swatch={<SwatchLine color={color} width={LINE_WIDTH.standard[1]} />}>{pickL3({ zh: "州界（51）", en: "State boundary (51)", ja: "州境（51）" }, locale)}</LegendRow>
    <LegendRow swatch={<SwatchLine color={color} width={LINE_WIDTH.standard[1] * 0.7} />}>{pickL3({ zh: "郡界（3,144，放大後顯示）", en: "County boundary (3,144, shown when zoomed in)", ja: "郡境（3,144、拡大時に表示）" }, locale)}</LegendRow>
    {US_ADMIN_NOTES.map((n, i) => <LegendNote key={i}>{pickL3(n, locale)}</LegendNote>)}
  </div>;
}

const LEVEL_TITLES = {
  state: { zh: "州層級（51）", en: "State level (51)", ja: "州レベル（51）" },
  county: { zh: "郡層級（3,144）", en: "County level (3,144)", ja: "郡レベル（3,144）" },
  tract: { zh: "普查區層級（84,119，放大後顯示）", en: "Census tract level (84,119, shown when zoomed in)", ja: "国勢調査区レベル（84,119、拡大時に表示）" },
} as const;

export function UsPopulationLegend() {
  const { locale } = useLocale();
  const title = useLayerTitle("usPopulation");
  const t = useLegendTheme();
  const colors = usDensityColors(t.isDark);
  return <div>
    <LegendTitle zh={title} />
    <LegendNote>{pickL3({ zh: "人口密度（人／km² 陸地，ACS 2020–2024）", en: "Population density (people/km² of land, ACS 2020–2024)", ja: "人口密度（人／km² 陸地、ACS 2020–2024）" }, locale)}</LegendNote>
    {(["state", "county", "tract"] as const).map((lv) => <div key={lv}>
      <LegendNote>{pickL3(LEVEL_TITLES[lv], locale)}</LegendNote>
      {US_DENSITY_LABELS_BY_LEVEL[lv].map((label, i) => <LegendRow key={label} swatch={<SwatchSquare color={colors[i]!} />}>{label}</LegendRow>)}
    </div>)}
    <LegendRow swatch={<SwatchSquare color={US_NOT_COVERED_COLOR} />}>{pickL3({ zh: "未涵蓋（不是 0）", en: "Not covered (not zero)", ja: "未収録（0 ではない）" }, locale)}</LegendRow>
    {US_POPULATION_NOTES.map((n, i) => <LegendNote key={i}>{pickL3(n, locale)}</LegendNote>)}
  </div>;
}

/** 規格驅動 9 層。 */
export function UsDataLegend({ layerKey }: { layerKey: UsDataKey }) {
  return <PhSpecLegend spec={US_SPEC_BY_KEY[layerKey]} />;
}

function CountyMetricLegend({ layerKey, metrics, notes }: { layerKey: "usCountySocioeconomic" | "usCountyHousing" | "usNibrsCounty" | "usPresident2024" | "usCountyRisk" | "usCountyBusiness" | "usCountyLivestock"; metrics: readonly UsCountyMetric[]; notes: typeof US_SOCIO_NOTES }) {
  const { locale } = useLocale();
  const title = useLayerTitle(layerKey);
  const t = useLegendTheme();
  const p = useKeyOverlayParams(layerKey);
  const metric = metrics[p[`${layerKey}MetricIdx`] ?? 0] ?? metrics[0]!;
  const colors = usMetricColors(metric, t.isDark);
  const rows = metric.categories ? metric.categories.map((c) => c.label) : metric.bandLabels!;
  return <div>
    <LegendTitle zh={`${title}｜${pickL3(metric.label, locale)}`} />
    <LegendNote>{pickL3(metric.caption, locale)}</LegendNote>
    {rows.map((label, i) => <LegendRow key={i} swatch={<SwatchSquare color={colors[i]!} />}>{typeof label === "string" ? label : pickL3(label, locale)}</LegendRow>)}
    {metric.noData === null ? null : <LegendRow swatch={<SwatchSquare color={US_NOT_COVERED_COLOR} />}>{pickL3(metric.noData ?? { zh: "無資料（不是 0）", en: "No data (not zero)", ja: "データなし（0 ではない）" }, locale)}</LegendRow>}
    {layerKey === "usPresident2024" ? <>
      {US_PRESIDENT_NODATA.map((n, i) => <LegendRow key={`nodata-${i}`} swatch={<SwatchSquare color={US_NOT_COVERED_COLOR} />}>{pickL3(n, locale)}</LegendRow>)}
      <LegendNote>{pickL3(US_PRESIDENT_PARTIAL, locale)}</LegendNote>
    </> : null}
    {notes.map((n, i) => <LegendNote key={i}>{pickL3(n, locale)}</LegendNote>)}
  </div>;
}

export function UsCountySocioeconomicLegend() {
  return <CountyMetricLegend layerKey="usCountySocioeconomic" metrics={US_SOCIO_METRICS} notes={US_SOCIO_NOTES} />;
}
export function UsCountyHousingLegend() {
  return <CountyMetricLegend layerKey="usCountyHousing" metrics={US_HOUSING_METRICS} notes={US_HOUSING_NOTES} />;
}

export function UsCountyRiskLegend() {
  return <CountyMetricLegend layerKey="usCountyRisk" metrics={US_RISK_METRICS} notes={US_RISK_NOTES} />;
}

export function UsNibrsCountyLegend() {
  return <CountyMetricLegend layerKey="usNibrsCounty" metrics={US_NIBRS_METRICS} notes={US_NIBRS_NOTES} />;
}
export function UsPresident2024Legend() {
  return <CountyMetricLegend layerKey="usPresident2024" metrics={US_PRESIDENT_METRICS} notes={US_PRESIDENT_NOTES} />;
}

export function UsLegislativeLegend() {
  const { locale } = useLocale();
  const title = useLayerTitle("usLegislativeDistricts");
  const p = useKeyOverlayParams("usLegislativeDistricts");
  const level = US_LEGIS_LEVELS[p.usLegislativeDistrictsLevelIdx ?? 0] ?? US_LEGIS_LEVELS[0];
  return <div>
    <LegendTitle zh={title} />
    <LegendRow swatch={<SwatchLine color={level.color} width={LINE_WIDTH.standard[1]} />}>{pickL3(level.title, locale)}</LegendRow>
    {US_LEGIS_NOTES.map((n, i) => <LegendNote key={i}>{pickL3(n, locale)}</LegendNote>)}
  </div>;
}

export function UsCountyBusinessLegend() {
  return <CountyMetricLegend layerKey="usCountyBusiness" metrics={US_BUSINESS_METRICS} notes={US_BUSINESS_NOTES} />;
}

export function UsCountyLivestockLegend() {
  return <CountyMetricLegend layerKey="usCountyLivestock" metrics={US_LIVESTOCK_METRICS} notes={US_LIVESTOCK_NOTES} />;
}
