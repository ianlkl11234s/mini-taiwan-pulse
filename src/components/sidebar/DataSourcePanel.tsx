/**
 * DataSourcePanel — 左側 rail「資料來源」面板（D1：列內展開）
 *
 * 取代舊 DataSourceBrowser（右下浮動 ⓘ → 右側抽屜）+ DataSourceModal（置中彈窗）。
 * 資料載入邏輯（dataCatalogLoader / useDataCatalogForLayer / UPSTREAM_REGISTRY /
 * searchLayers / statisticsDataSources / lockedKeys 鎖頭）全部保留，只換外殼與互動：
 * 面板嵌在 IconRailSidebar 的浮動面板區，點列在列下方展開上游資料卡（同時只展開一筆）。
 *
 * 規格依據：docs/features/ui-consistency-audit-20260927/ui-controls-sheet.html §4 D1。
 */
import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import { humanizeStatisticsText } from "../../data/statisticsLabels";
import { Search, Lock, ChevronDown, ChevronRight } from "lucide-react";
import { PanelHeader } from "./PanelHeader";
import { useLocale, type LocaleSnapshot } from "../../state/localeStore";
import { enumLabel } from "../../i18n/dataText";
import { catalogAgency, catalogLicense, licenseDisplay, statisticsLicense, statisticsPublisher } from "../../i18n/agencyText";
import { localizeSectionTitle } from "../../i18n/layerText";
import { statisticsTitle, statisticsUnit, statisticsFrequency } from "../../i18n/statisticsText";
import { LayerNameLine, ListRow } from "./LayerRow";
import { AddressSourcesList } from "./AddressAttribution";
import { SubGroupLabel } from "./ThemeBanner";
import { LAYER_ICONS } from "./layerIcons";
import { railPalette, RailThemeContext } from "./railTheme";
import { THEMES, LAYER_COLORS, layerDisplayName, themeKey, themeName, type ThemeRef } from "./layerCatalog";
import { UPSTREAM_REGISTRY, resolveUpstreamDatasets, type DerivationType, type UpstreamStatus } from "../../data/upstreamRegistry";
import type { MessageKey } from "../../i18n/keys";
import { getLayerNotes, getLayerSourceInfo, resolveSourceText } from "../../data/layerSourceInfo";
import commercialUseByLayer from "../../data/layerCommercialUse.generated.json";
import { useDataCatalogForLayer } from "../../hooks/useDataCatalog";
import { searchLayers } from "../../lib/layerSearch";
import { getStatisticsDataSourceDefinition, isDataSourceBrowserVisible, statisticsIndicatorLabel, statisticsSourceLevelLabel, type StatisticsDataSourceDefinition } from "../../data/statisticsDataSources";
import { isStatisticsRenderLayer, statisticsReleaseFallback, statisticsRenderRecipe } from "../../data/regionalStatisticsRecipes";
import { loadRegionalStatisticsValues, type StatisticsSource } from "../../data/regionalStatisticsLoader";
import { COLORS, BORDER, CONTROL, LIGHT, FONT_CJK, FONT_DATA, FONT_SIZE, RADIUS } from "../../styles/designTokens";
import type { LayerVisibility } from "../../types";
import { useAllCountryPacks } from "../../countries/packs";

/** 派生類型顯示名（§6.3：不印內部代碼） */
const DERIVATION_LABEL_KEYS: Readonly<Record<DerivationType, MessageKey>> = {
  isochrone: "dataSources.derivation.isochrone",
  coverage: "dataSources.derivation.coverage",
  inverse: "dataSources.derivation.inverse",
  aggregate: "dataSources.derivation.aggregate",
  ratio: "dataSources.derivation.ratio",
  intersect: "dataSources.derivation.intersect",
  temporal_diff: "dataSources.derivation.temporal_diff",
  custom: "dataSources.derivation.custom",
};

/** 可否商用（正本：pulse-data 登記簿 source.commercial_use）；來源沒寫授權的圖層不在表內，不顯示。 */
const COMMERCIAL_USE_KEYS: Readonly<Record<string, MessageKey>> = {
  allowed: "dataSources.commercialUse.allowed",
  non_commercial: "dataSources.commercialUse.non_commercial",
  mixed: "dataSources.commercialUse.mixed",
};

function comparisonInputUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : undefined;
  } catch { return undefined; }
}

// ── Palette（暗／淡；token 取自 designTokens.ts，與 ui-controls-sheet.html §4 .t-dark／.t-light 同值）──

interface DsPalette {
  text: string; textDefault: string; muted: string; dim: string;
  border: string; borderMid: string;
  controlBg: string; controlBgHover: string; controlBorder: string;
  accent: string; accentFaint: string;
  statusLive: string; statusWarn: string; statusDerived: string;
  link: string;
}

const DARK_DS: DsPalette = {
  text: COLORS.textStrong, textDefault: COLORS.textDefault, muted: COLORS.textMuted, dim: COLORS.textDim,
  border: BORDER.panel, borderMid: BORDER.mid,
  controlBg: CONTROL.bg, controlBgHover: CONTROL.bgHover, controlBorder: CONTROL.border,
  accent: COLORS.accent, accentFaint: COLORS.accentFaint,
  statusLive: COLORS.statusLive, statusWarn: COLORS.statusWarn, statusDerived: COLORS.statusDerived,
  link: COLORS.link,
};

const LIGHT_DS: DsPalette = {
  text: LIGHT.textStrong, textDefault: LIGHT.textDefault, muted: LIGHT.textMuted, dim: LIGHT.textDim,
  border: LIGHT.border, borderMid: LIGHT.borderMid,
  controlBg: LIGHT.controlBg, controlBgHover: LIGHT.controlBgHover, controlBorder: LIGHT.controlBorder,
  accent: LIGHT.accent, accentFaint: LIGHT.accentFaint,
  statusLive: LIGHT.statusLive, statusWarn: LIGHT.statusWarn, statusDerived: COLORS.statusDerived,
  link: LIGHT.link,
};

type StatusFilter = "all" | UpstreamStatus;

const STATUS_ICON: Record<UpstreamStatus, string> = { verified: "✓", pulse_only: "⚙", catalog_missing: "?" };
const STATUS_TITLE_KEY = { verified: "dataSources.status.verified", pulse_only: "dataSources.status.pulseOnly", catalog_missing: "dataSources.status.catalogMissing" } as const;
/** 中文正本（enumLabel 的 zh 對照；中文介面直接用它） */
const LIFECYCLE_LABEL: Record<string, string> = {
  realtime: "即時（分鐘級）", daily: "每日", weekly: "每週", monthly: "每月",
  quarterly: "每季", yearly: "每年", static: "一次性 / 靜態", semi_annual: "每半年",
  planned: "規劃中", deprecated: "已停用",
};

const CONFIDENCE_LABEL: Record<string, string> = { HIGH: "高", MED: "中", LOW: "低" };

function statusOf(key: string): UpstreamStatus {
  return UPSTREAM_REGISTRY[key as keyof LayerVisibility]?.status ?? "catalog_missing";
}

type Fact = { k: string; v: ReactNode; mono?: boolean };
/** 過濾掉不成立的事實列，統一 facts 陣列型別（否則各分支的字面量型別互不相容）。 */
function facts(...items: (Fact | null)[]): Fact[] {
  return items.filter((f): f is Fact => f !== null);
}

function statusColor(p: DsPalette, status: UpstreamStatus): string {
  return status === "verified" ? p.statusLive : status === "pulse_only" ? p.statusDerived : p.statusWarn;
}

// ── 統計來源卡的顯示層翻譯（資料檔的中文 label／contract 是正本，中文介面直接用）──

const SOURCE_LABEL_KEY = {
  presentation: "dataSources.label.presentation",
  comparison: "dataSources.label.comparison",
  rawSnapshot: "dataSources.label.rawSnapshot",
  labor: "dataSources.label.labor",
  envDerived: "dataSources.label.envDerived",
  envRaw: "dataSources.label.envRaw",
  addictionPoints: "dataSources.label.addictionPoints",
  addictionDerived: "dataSources.label.addictionDerived",
  addictionRaw: "dataSources.label.addictionRaw",
  landslide: "dataSources.label.landslide",
  atlasDerived: "dataSources.label.atlasDerived",
  atlasDerivedAggregate: "dataSources.label.atlasDerivedAggregate",
  atlasRaw: "dataSources.label.atlasRaw",
  demoDerived: "dataSources.label.demoDerived",
  demoRaw: "dataSources.label.demoRaw",
  registered: "dataSources.label.registered",
} as const;
const COUNT_CONTRACT_KEY = {
  comparison: "dataSources.contract.comparison",
  landslide: "dataSources.contract.landslide",
  agri: "dataSources.contract.agri",
  demographics: "dataSources.contract.demographics",
} as const;
const SOURCE_KIND_KEY = { derived: "dataSources.kind.derived", presentation: "dataSources.kind.presentation", source: "dataSources.kind.source" } as const;

type SourceText = { metric: string; label: string; contract: string; period: string; unit: string; level: string };

function periodText(zh: string, i18n: LocaleSnapshot): string {
  if (i18n.active === "zh-TW") return zh;
  const count = zh.match(/^(\d+) 個既有公開期別$/);
  if (count) return i18n.t("dataSources.periodCount", { count: Number(count[1]) });
  if (zh === "未標示期別") return i18n.t("dataSources.periodNone");
  const range = zh.match(/^(\S+) 至 (\S+)$/);
  if (range) return i18n.t("dataSources.range", { start: range[1]!, end: range[2]! });
  return statisticsFrequency(zh, i18n);
}

export function localizeSource(def: StatisticsDataSourceDefinition, layerKey: string, i18n: LocaleSnapshot): SourceText {
  const { t, active } = i18n;
  const zh: SourceText = { metric: def.metricLabel, label: def.label, contract: def.contract, period: def.period, unit: def.unit, level: statisticsSourceLevelLabel(def.level) };
  if (active === "zh-TW") return zh;
  const spec = def.i18n;
  const params = spec?.params ?? {};
  const count = Number(params.count ?? 0);
  const rawTitle = () => statisticsTitle(String(params.rawKey), String(params.rawLabel), i18n);
  let label = def.label;
  let contract = def.contract;
  if (spec) {
    // 第 1 個冒號後是中文／英文並列的主題名（「財稅與消費統計 Fiscal & Consumption Statistics」）
    const theme = typeof params.theme === "string" ? (i18n.lookup(`theme.${params.theme}` as never) ?? params.theme.replace(/^\S+\s+/, "")) : "";
    label = t(SOURCE_LABEL_KEY[spec.label as keyof typeof SOURCE_LABEL_KEY] ?? SOURCE_LABEL_KEY.rawSnapshot, { theme });
    switch (spec.contract) {
      case "presentation": contract = t("dataSources.contract.presentation", { stage: enumLabel("dataSourceStage", String(params.stage), String(params.stage), i18n) }); break;
      case "comparison": case "landslide": case "agri": case "demographics":
        contract = t(COUNT_CONTRACT_KEY[spec.contract], { count }); break;
      case "social": contract = t("dataSources.contract.social", { count, family: params.family ?? t("dataSources.unspecified") }); break;
      case "labor": contract = t("dataSources.contract.labor"); break;
      case "laborDerived": contract = `${t("dataSources.contract.labor")} ${t("dataSources.contract.laborDerived")}`; break;
      case "environment":
        contract = t("dataSources.contract.environment", {
          periods: Number(params.periods), selectors: Number(params.selectors),
          dimension: params.dimensions != null ? t("dataSources.contract.environmentDimension", { count: Number(params.dimensions) }) : "",
          tail: params.rawLabel != null ? t("dataSources.contract.environmentNumerator", { label: rawTitle() }) : t("dataSources.contract.environmentKeep"),
        });
        break;
      case "addiction":
        contract = t("dataSources.contract.addiction", {
          count,
          tail: params.tail === "numerator" ? t("dataSources.contract.addictionNumerator", { label: rawTitle() })
            : params.tail === "points" ? t("dataSources.contract.addictionPoints") : t("dataSources.contract.addictionKeep"),
        });
        break;
      case "atlas":
        contract = t("dataSources.contract.atlas", {
          count,
          dimension: params.dimensionList != null ? t("dataSources.contract.atlasDimension", { list: String(params.dimensionList) }) : "",
          status: params.statusText != null ? `${params.statusText}${t("dataSources.sentenceEnd")}` : "",
        }).trim();
        break;
      case "registered": contract = t("dataSources.contract.registered"); break;
    }
  }
  return {
    metric: statisticsTitle(layerKey, def.metricLabel, i18n),
    label, contract,
    period: periodText(def.period, i18n),
    unit: statisticsUnit(def.unit, i18n),
    level: statisticsSourceLevelLabel(def.level, i18n),
  };
}

// ── Fact row（B 版：標籤 10px muted 寬 44、值 strong）──

function FactRow({ p, k, children, mono }: { p: DsPalette; k: string; children: ReactNode; mono?: boolean }) {
  const { active } = useLocale();
  return (
    <div style={{ display: "flex", gap: 8, padding: "3px 0", fontSize: 10.5, lineHeight: 1.3, borderBottom: `1px solid ${p.border}` }}>
      <span style={{ width: active === "zh-TW" ? 44 : 76, flexShrink: 0, fontSize: FONT_SIZE.sm, color: p.muted, fontFamily: FONT_CJK }}>{k}</span>
      <span style={{ color: p.text, wordBreak: "break-all", fontFamily: mono ? FONT_DATA : FONT_CJK, fontSize: mono ? FONT_SIZE.sm : FONT_SIZE.base }}>{children}</span>
    </div>
  );
}

function c2Style(p: DsPalette, primary: boolean, disabled?: boolean): React.CSSProperties {
  return {
    display: "inline-flex", alignItems: "center", gap: 5, height: 22, padding: "0 9px",
    borderRadius: RADIUS.md, border: `1px solid ${primary ? p.accent : p.controlBorder}`,
    background: primary ? p.accentFaint : p.controlBg,
    color: primary ? p.accent : p.text,
    fontFamily: FONT_CJK, fontSize: FONT_SIZE.sm, fontWeight: primary ? 600 : 500,
    cursor: disabled ? "default" : "pointer",
    opacity: disabled ? CONTROL.disabledOpacity : 1,
    whiteSpace: "nowrap",
  };
}

// ── 上游資料卡（列內展開）──

/** `tooltip`：資料集代號、目錄檔路徑這類內部識別碼不顯示在畫面上，只放標題 tooltip（spec §6.3）。 */
interface SourceBlock { title: string | null; desc?: string | null; facts: { k: string; v: ReactNode; mono?: boolean }[]; tooltip?: string | null }

/** 資料來源暗／淡色票；圖層展開區的「說明・來源」也用這一份。 */
export const dataSourcePalette = (isDarkTheme: boolean): DsPalette => (isDarkTheme ? DARK_DS : LIGHT_DS);

/**
 * 上游資料卡。資料來源面板列內展開，也嵌在圖層展開區最後一行「說明・來源」裡
 * （layer-panel-unify P1；那裡圖層已開著，`hideActivate` 藏掉「開啟圖層」鈕）。
 */
export function DataSourceCard({
  p, layerKey, locked, onActivateLayer, hideActivate = false,
}: { p: DsPalette; layerKey: keyof LayerVisibility; locked: boolean; onActivateLayer?: (key: keyof LayerVisibility) => void; hideActivate?: boolean }) {
  const i18n = useLocale();
  const { t } = i18n;
  const { data: entries, loading, error } = useDataCatalogForLayer(layerKey);
  const ref = UPSTREAM_REGISTRY[layerKey];
  const status: UpstreamStatus = ref?.status ?? "catalog_missing";
  const statisticsSource = getStatisticsDataSourceDefinition(layerKey);
  const upstreamIds = useMemo(() => resolveUpstreamDatasets(layerKey), [layerKey]);

  // 統計圖層的「已發布來源紀錄」（release 期間＋derivation 公式／上游 input_sources）。
  // 與舊 DataSourceModal 的 ArtifactSourceCard 同一條資料路徑，只換外殼。
  const [artifactSource, setArtifactSource] = useState<StatisticsSource | null>(null);
  const [artifactRelease, setArtifactRelease] = useState<{ period_start: string; period_end: string } | null>(null);
  const [artifactLoading, setArtifactLoading] = useState(false);
  const [artifactError, setArtifactError] = useState<string | null>(null);

  useEffect(() => {
    if (!isStatisticsRenderLayer(layerKey)) {
      setArtifactSource(null); setArtifactRelease(null); setArtifactError(null);
      return;
    }
    const recipe = statisticsRenderRecipe(layerKey);
    const releaseFallback = statisticsReleaseFallback(layerKey);
    const controller = new AbortController();
    setArtifactSource(null); setArtifactRelease(null); setArtifactError(null); setArtifactLoading(true);
    loadRegionalStatisticsValues({
      layerKey,
      datasetId: recipe.dataset_id,
      indicatorId: recipe.indicator_id,
      level: recipe.level,
      releaseId: "releaseId" in recipe ? recipe.releaseId : undefined,
      dimensions: recipe.dimensions,
      label: recipe.label,
      allowReleaseFallback: Boolean(releaseFallback),
      releaseFallback,
    }, controller.signal)
      .then((result) => { if (!controller.signal.aborted) { setArtifactSource(result.sources); setArtifactRelease(result.values.release); } })
      .catch((e) => { if (!controller.signal.aborted) setArtifactError(e instanceof Error ? e.message : String(e)); })
      .finally(() => { if (!controller.signal.aborted) setArtifactLoading(false); });
    return () => controller.abort();
  }, [layerKey]);

  const statisticsBlock: SourceBlock | null = useMemo(() => {
    if (!statisticsSource) return null;
    const text = localizeSource(statisticsSource, layerKey, i18n);
    const kindLabel = t(SOURCE_KIND_KEY[statisticsSource.kind]);
    const unspecified = t("dataSources.unspecified");
    const derivation = artifactSource?.derivation as Record<string, unknown> | undefined;
    const inputs = Array.isArray(derivation?.input_sources)
      ? derivation.input_sources.filter((v): v is Record<string, unknown> => Boolean(v && typeof v === "object" && !Array.isArray(v)))
      : [];
    // 原始統計（無 derivation）的已發布來源紀錄：機關／授權／來源頁，沿用舊 DataSourceModal 的 SourceRecord。
    const recordUrl = artifactSource && !derivation ? comparisonInputUrl(artifactSource.source_landing_url ?? artifactSource.source_url) : undefined;
    const recordPublisher = artifactSource && !derivation && typeof artifactSource.publisher === "string" ? artifactSource.publisher : null;
    const recordLicense = artifactSource && !derivation && typeof artifactSource.license === "string" ? artifactSource.license : null;
    return {
      title: `${kindLabel} · ${text.label}`,
      desc: humanizeStatisticsText([text.metric, text.contract, statisticsSource.disclosure].filter(Boolean).join(" — ")),
      facts: facts(
        // 橋接已接上 ≠ 原始來源逐一驗證：保留舊版免責，避免綠色「已接上」被讀成來源層級的驗證
        status === "verified" ? { k: t("dataSources.fact.note"), v: t("dataSources.bridgeNote") } : null,
        statisticsSource.provider ? { k: t("dataSources.fact.provider"), v: statisticsPublisher(statisticsSource.provider, i18n) } : null,
        { k: t("dataSources.fact.frequency"), v: text.period },
        statisticsSource.license ? { k: t("dataSources.fact.license"), v: statisticsLicense(statisticsSource.license, i18n) } : null,
        { k: t("dataSources.fact.unit"), v: `${text.unit} · ${text.level}` },
        statisticsSource.sourceUrl ? { k: t("dataSources.fact.api"), v: <a href={statisticsSource.sourceUrl} target="_blank" rel="noreferrer" style={{ color: p.link, wordBreak: "break-all" }}>{statisticsSource.sourceUrl}</a> } : null,
        artifactLoading ? { k: t("dataSources.fact.source"), v: t("dataSources.readingSource") } : null,
        artifactError ? { k: t("dataSources.fact.source"), v: t("dataSources.sourceNotLoaded", { error: artifactError }) } : null,
        artifactRelease ? { k: t("dataSources.fact.period"), v: t("dataSources.range", { start: artifactRelease.period_start, end: artifactRelease.period_end }), mono: true } : null,
        derivation && typeof derivation.formula === "string" ? { k: t("dataSources.fact.formula"), v: derivation.formula.replace(/\bnumerator\b/g, t("dataSources.numerator")).replace(/\bdenominator\b/g, t("dataSources.denominator")) } : null,
        derivation && (typeof derivation.numerator_indicator === "string" || typeof derivation.denominator_indicator === "string")
          ? { k: t("dataSources.fact.ratio"), v: t("dataSources.ratioText", { numerator: statisticsIndicatorLabel(derivation.numerator_indicator, statisticsSource.level, i18n, unspecified), denominator: statisticsIndicatorLabel(derivation.denominator_indicator, statisticsSource.level, i18n, unspecified) }) }
          : null,
        recordPublisher ? { k: t("dataSources.fact.publisher"), v: statisticsPublisher(recordPublisher, i18n) } : null,
        recordLicense ? { k: t("dataSources.fact.publishLicense"), v: statisticsLicense(recordLicense, i18n) } : null,
        recordUrl ? { k: t("dataSources.fact.publishSource"), v: <a href={recordUrl} target="_blank" rel="noreferrer" style={{ color: p.link, wordBreak: "break-all" }}>{recordUrl}</a> } : null,
        inputs.length ? {
          k: t("dataSources.fact.upstream"), v: (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {inputs.map((input, idx) => {
                const url = comparisonInputUrl(input.source_landing_url);
                return (
                  <div key={`${String(input.dataset_id ?? input.source_dataset_id ?? idx)}-${idx}`} style={{ paddingTop: idx ? 4 : 0, borderTop: idx ? `1px solid ${p.border}` : undefined }}>
                    <div title={String(input.dataset_id ?? input.source_dataset_id ?? "")}>{input.publisher == null ? t("dataSources.unspecifiedPublisher") : statisticsPublisher(String(input.publisher), i18n)}</div>
                    <div style={{ color: p.muted, marginTop: 2 }}>
                      {t("dataSources.upstreamPeriod", {
                        period: typeof input.period_start === "string" && typeof input.period_end === "string" ? t("dataSources.range", { start: input.period_start, end: input.period_end }) : String(input.period ?? input.period_label ?? unspecified),
                        license: input.license == null ? unspecified : statisticsLicense(String(input.license), i18n),
                      })}
                    </div>
                    {url && <a href={url} target="_blank" rel="noreferrer" style={{ color: p.link, wordBreak: "break-all" }}>{url}</a>}
                  </div>
                );
              })}
            </div>
          ),
        } : null,
      ),
      tooltip: statisticsSource.datasetIds.join(", ") || null,
    };
  }, [statisticsSource, artifactSource, artifactRelease, artifactLoading, artifactError, status, p, layerKey, i18n]);

  const baseBlocks: SourceBlock[] = useMemo(() => {
    const lineageBlock: SourceBlock = {
      title: t("dataSources.block.lineage"),
      // 只顯示給讀者看的白話說明；技術版 processing 留給搜尋、MCP 與稽核，不回退顯示
      desc: ref?.processingText ? resolveSourceText(ref.processingText, i18n) : null,
      facts: facts(
        { k: t("dataSources.fact.type"), v: t(DERIVATION_LABEL_KEYS[ref?.derivationType ?? "custom"]) },
        ref?.derivedFromLayers?.length ? { k: t("dataSources.fact.derivedFrom"), v: ref.derivedFromLayers.map((key) => layerDisplayName(key as keyof LayerVisibility)).join("、") } : null,
      ),
      tooltip: upstreamIds.join("、") || null,
    };
    if (entries.length > 0) {
      // 圖層來源表已列機關／授權（目錄缺欄）時，目錄卡只留標題與摘要，事實列不再重複；
      // 摘要裡已在圖層備註出現的句子不重複；目錄更新日與來源表資料時點相同時不重複。
      const table = statisticsSource ? null : getLayerSourceInfo(layerKey);
      const tableShowsSource = Boolean(table) && !entries.some((e) => e.providerAgency && e.license);
      const noteTexts = getLayerNotes(layerKey).map((v) => resolveSourceText(v, i18n));
      const tableAsOf = table?.asOf ? resolveSourceText(table.asOf, i18n) : "";
      const dedupeSummary = (summary: string | null) => {
        if (!summary) return null;
        const kept = (summary.match(/[^。；;]+[。；;]?/g) ?? []).filter((part) => {
          const core = part.replace(/[。；;\s]+$/, "").trim();
          return core && !noteTexts.some((note) => note.includes(core));
        });
        return kept.join("").trim() || null;
      };
      const entryBlocks: SourceBlock[] = entries.map((e) => ({
        title: e.title ?? t("dataSources.block.upstreamDataset"),
        desc: dedupeSummary(e.summary),
        facts: tableShowsSource ? [] : facts(
          e.providerAgency ? { k: t("dataSources.fact.provider"), v: catalogAgency(e.providerAgency, i18n) } : null,
          e.lifecycle ? { k: t("dataSources.fact.frequency"), v: `${enumLabel("dataSourceLifecycle", e.lifecycle, LIFECYCLE_LABEL[e.lifecycle] ?? e.lifecycle, i18n)}${e.updateFrequency ? ` · ${e.updateFrequency}` : ""}` } : null,
          e.license ? { k: t("dataSources.fact.license"), v: catalogLicense(e.license, i18n) } : null,
          e.lastUpdated && e.lastUpdated !== tableAsOf ? { k: t("dataSources.fact.updated"), v: e.lastUpdated, mono: true } : null,
          e.sourceUrl ? { k: t("dataSources.fact.api"), v: <a href={e.sourceUrl} target="_blank" rel="noreferrer" style={{ color: p.link, wordBreak: "break-all" }}>{e.sourceUrl}</a> } : null,
        ),
        tooltip: [e.datasetId, e.catalogMdPath].filter(Boolean).join(" · ") || null,
      }));
      // 派生圖層即使 catalog 有條目，也要保留派生脈絡（舊 modal 兩者並列）。
      return status === "pulse_only" && (ref?.derivedFromLayers || ref?.derivedFromDatasets) ? [lineageBlock, ...entryBlocks] : entryBlocks;
    }
    if (status === "verified") {
      // 卡片標題不印資料集代號（spec §6.3）；代號改放「資料集」事實列，與統計來源卡同一寫法。
      return ref.datasets.map((d) => ({ title: t("dataSources.block.matchedDataset"), desc: t("dataSources.confidence", { value: enumLabel("dataSourceConfidence", d.confidence, CONFIDENCE_LABEL[d.confidence] ?? d.confidence, i18n) }), facts: facts(), tooltip: d.datasetId }));
    }
    if (status === "pulse_only") return [lineageBlock];
    if (statisticsSource) return [];
    return [{ title: null, desc: t("dataSources.noCatalogEntry"), facts: facts() }];
  }, [entries, status, ref, upstreamIds, statisticsSource, layerKey, p, i18n]);

  // 圖層來源表（src/data/layerSourceInfo.ts）：資料目錄沒有機關＋授權（沒條目、缺欄、載入中或載入失敗）時補用；
  // 固定備註（notes）一律顯示。
  const tableInfo = statisticsSource ? null : getLayerSourceInfo(layerKey);
  const catalogComplete = entries.some((e) => e.providerAgency && e.license);
  const tableBlock: SourceBlock | null = useMemo(() => {
    const text = (v: Parameters<typeof resolveSourceText>[0]) => resolveSourceText(v, i18n);
    const notes = [...new Set(getLayerNotes(layerKey).map(text).filter(Boolean))];
    const showSource = Boolean(tableInfo) && !catalogComplete;
    const credits = (tableInfo?.attribution ?? []).map(text).filter(Boolean);
    const asOf = tableInfo?.asOf ? text(tableInfo.asOf) : "";
    const restrictions = [...new Set((tableInfo?.restrictions ?? []).map((r) => text(r.text)).filter(Boolean))];
    // 目錄條目有機關＋授權卻沒有連結時，補上來源表的原始連結（獨立於機關／授權欄）
    const tableLink = tableInfo ? tableInfo.url || tableInfo.attributionUrl : undefined;
    const supplementLink = !showSource && tableLink && entries.length > 0 && !entries.some((e) => e.sourceUrl) ? tableLink : null;
    const extra = [
      asOf ? { k: t("dataSources.fact.asOf"), v: asOf, mono: true } : null,
      ...restrictions.map((restriction) => ({ k: t("dataSources.fact.restriction"), v: restriction })),
      ...credits.map((credit) => ({ k: t("dataSources.fact.attribution"), v: credit })),
    ];
    if (!showSource && notes.length === 0 && credits.length === 0 && restrictions.length === 0 && !asOf && !supplementLink) return null;
    if (!tableInfo || !showSource) {
      return {
        title: null,
        desc: notes.length ? notes.join(" ") : null,
        facts: facts(
          ...extra,
          supplementLink ? { k: t("dataSources.fact.api"), v: <a href={supplementLink} target="_blank" rel="noreferrer" style={{ color: p.link, wordBreak: "break-all" }}>{supplementLink}</a> } : null,
        ),
      };
    }
    const org = text(tableInfo.org);
    const license = tableInfo.license == null ? "" : text(tableInfo.license);
    const localize = tableInfo.from === "catalog";
    const link = tableInfo.url || tableInfo.attributionUrl;
    return {
      title: t("dataSources.block.layerSource"),
      desc: notes.length ? notes.join(" ") : null,
      facts: facts(
        org ? { k: t("dataSources.fact.provider"), v: localize ? catalogAgency(org, i18n) : org } : null,
        { k: t("dataSources.fact.license"), v: license ? (localize ? catalogLicense(license, i18n) : licenseDisplay(license, i18n)) : t("dataSources.licenseUnstated") },
        ...extra,
        link ? { k: t("dataSources.fact.api"), v: <a href={link} target="_blank" rel="noreferrer" style={{ color: p.link, wordBreak: "break-all" }}>{link}</a> } : null,
      ),
    };
  }, [layerKey, tableInfo, catalogComplete, entries, p, i18n]);

  const commercialUseKey = COMMERCIAL_USE_KEYS[(commercialUseByLayer as Record<string, string>)[layerKey] ?? ""];

  const blocks: SourceBlock[] = [
    ...(statisticsBlock ? [statisticsBlock] : []),
    ...(tableBlock ? [tableBlock] : []),
    // 來源表已補上機關／授權時，「尚無 catalog 條目」這行不再顯示
    ...baseBlocks.filter((b) => !(tableBlock?.title && b.title == null && b.facts.length === 0 && b.desc === t("dataSources.noCatalogEntry"))),
  ];

  // 統計來源描述的是同一批上游資料集，不另加 1；只有沒有其他上游紀錄時才以其 datasetIds 計數。
  const upstreamCount = (entries.length > 0 ? entries.length
    : status === "verified" ? ref.datasets.length
    : status === "pulse_only" ? Math.max(upstreamIds.length, 1)
    : 0) || (statisticsSource?.datasetIds.length ?? 0);

  return (
    <div style={{ margin: "2px 4px 6px 14px", padding: "6px 0 6px 10px", borderLeft: `1px solid ${p.borderMid}`, display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6, fontSize: FONT_SIZE.base, fontFamily: FONT_CJK }}>
        <span style={{ fontWeight: 700, color: statusColor(p, status) }}>{STATUS_ICON[status]} {t(STATUS_TITLE_KEY[status])}</span>
        {upstreamCount > 0 && <span style={{ color: p.dim, fontSize: FONT_SIZE.sm }}>· {t("dataSources.upstreamCount", { count: upstreamCount })}</span>}
      </div>
      {loading && <div style={{ color: p.dim, fontSize: FONT_SIZE.sm, fontFamily: FONT_CJK }}>{t("dataSources.loading")}</div>}
      {error && <div style={{ color: p.statusWarn, fontSize: FONT_SIZE.sm, fontFamily: FONT_CJK }}>{t("dataSources.catalogError", { error: String(error) })}</div>}
      {blocks.map((block, i) => (
        <div key={`${block.title ?? "x"}-${i}`} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          {block.title && <div title={block.tooltip ?? undefined} style={{ fontSize: FONT_SIZE.md, fontWeight: 700, color: p.text, fontFamily: FONT_CJK }}>{block.title}</div>}
          {block.desc && <div style={{ fontSize: 10.5, color: p.muted, lineHeight: 1.5, fontFamily: FONT_CJK }}>{block.desc}</div>}
          {block.facts.map((f) => <FactRow key={f.k} p={p} k={f.k} mono={f.mono}>{f.v}</FactRow>)}
        </div>
      ))}
      {commercialUseKey && <FactRow p={p} k={t("dataSources.fact.commercialUse")}>{t(commercialUseKey)}</FactRow>}
      {!hideActivate && <div style={{ display: "flex", gap: 6, marginTop: 2 }}>
        <button
          type="button"
          disabled={locked}
          onClick={() => { if (!locked) onActivateLayer?.(layerKey); }}
          title={locked ? t("dataSources.lockedTitle") : t("dataSources.activate")}
          style={c2Style(p, true, locked)}
        >
          {locked && <Lock size={11} />}{t("dataSources.activate")}
        </button>
      </div>}
    </div>
  );
}

// ── 主題 / 群組標題 ──

function ThemeHeader({ p, theme }: { p: DsPalette; theme: ThemeRef }) {
  const i18n = useLocale();
  const { title } = theme;
  const { zh, sub } = themeName(theme);
  const foreign = i18n.active !== "zh-TW";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 10px 0", fontSize: FONT_SIZE.base, fontWeight: 600, color: p.text, fontFamily: FONT_CJK }}>
      <span>{foreign ? localizeSectionTitle(title, i18n) : zh}</span>
      {!foreign && sub && <span style={{ fontFamily: FONT_CJK, fontSize: FONT_SIZE.xs, color: p.dim, letterSpacing: 0.8 }}>{sub}</span>}
    </div>
  );
}

// ── 圖層列（layer-panel-unify P8：共用 ListRow；沒有開關，狀態圖示放在開關那一格）──

function Row({
  p, layerKeyLabel, layerKey, locked, expanded, onToggle,
}: { p: DsPalette; layerKeyLabel: string; layerKey: keyof LayerVisibility; locked: boolean; expanded: boolean; onToggle: () => void }) {
  const color = LAYER_COLORS[layerKey] ?? p.dim;
  const status = statusOf(layerKey);
  const { t } = useLocale();
  const Icon = LAYER_ICONS[layerKey];
  return (
    <ListRow
      ariaLabel={layerKeyLabel}
      label={<LayerNameLine name={layerDisplayName(layerKey, layerKeyLabel)} layerKey={layerKey} />}
      icon={Icon ? <Icon size={14} color={color} style={{ flexShrink: 0 }} /> : null}
      expandable
      expanded={expanded}
      onClick={onToggle}
      trailing={<>
        {locked && <Lock size={11} color={p.dim} style={{ flexShrink: 0, marginRight: 4 }} aria-label={t("dataSources.restricted")} />}
        <span title={t(STATUS_TITLE_KEY[status])} aria-label={t(STATUS_TITLE_KEY[status])} style={{ width: 16, paddingRight: 12, textAlign: "center", fontSize: FONT_SIZE.sm, fontWeight: 700, color: statusColor(p, status) }}>{STATUS_ICON[status]}</span>
      </>}
    />
  );
}

/** 圖層展開區「說明・來源」用：不帶啟用鈕的上游資料卡（LayerInfoLine 以 lazy 載入，避免整個面板進開站）。 */
export function LayerInfoSourceCard({ layerKey, isDarkTheme }: { layerKey: string; isDarkTheme: boolean }) {
  return <DataSourceCard p={dataSourcePalette(isDarkTheme)} layerKey={layerKey as keyof LayerVisibility} locked={false} hideActivate />;
}

// ── 主面板 ──

/** 各狀態圖層數（只算資料來源瀏覽會列出的圖層）；國家包載入後 UPSTREAM_REGISTRY 會增加，需重算。 */
export function computeStatusTotals(): Record<StatusFilter, number> {
  let v = 0, po = 0, cm = 0;
  for (const key of Object.keys(UPSTREAM_REGISTRY)) {
    if (!isDataSourceBrowserVisible(key)) continue;
    const s = statusOf(key);
    if (s === "verified") v++; else if (s === "pulse_only") po++; else cm++;
  }
  return { all: v + po + cm, verified: v, pulse_only: po, catalog_missing: cm };
}


interface DataSourcePanelProps {
  isDarkTheme?: boolean;
  onClose: () => void;
  lockedKeys?: ReadonlySet<keyof LayerVisibility>;
  onActivateLayer?: (key: keyof LayerVisibility) => void;
}

export function DataSourcePanel({ isDarkTheme = true, onClose, lockedKeys, onActivateLayer }: DataSourcePanelProps) {
  const p = isDarkTheme ? DARK_DS : LIGHT_DS;
  const rail = railPalette(isDarkTheme);
  const i18n = useLocale();
  const { t } = i18n;
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [expandedKey, setExpandedKey] = useState<keyof LayerVisibility | null>(null);
  const [addressSourcesOpen, setAddressSourcesOpen] = useState(false);

  const toggleExpand = (key: keyof LayerVisibility) => setExpandedKey((cur) => (cur === key ? null : key));

  // 資料來源總覽列全部國家的圖層（B1 P5a）：開面板就載入全部國家包，載完（packVersion 變）重新計數與重排
  const packVersion = useAllCountryPacks(true);
  const totals = useMemo(() => computeStatusTotals(), [packVersion]);

  const q = search.trim().toLowerCase();
  const matchesFilter = (key: string) => statusFilter === "all" || statusOf(key) === statusFilter;

  const themedLayers = useMemo(() => {
    const out: { theme: ThemeRef; groups: { title: string; layers: { key: keyof LayerVisibility; label: string }[] }[] }[] = [];
    for (const theme of THEMES) {
      const groups: { title: string; layers: { key: keyof LayerVisibility; label: string }[] }[] = [];
      for (const g of theme.groups) {
        const layers = g.layers
          .filter((l) => isDataSourceBrowserVisible(l.key))
          .filter((l) => matchesFilter(l.key))
          .filter((l) => !q || l.label.toLowerCase().includes(q) || l.key.toLowerCase().includes(q))
          .map((l) => ({ key: l.key, label: l.label }));
        if (layers.length > 0) groups.push({ title: g.title, layers });
      }
      if (groups.length > 0) out.push({ theme, groups });
    }
    return out;
  }, [q, statusFilter, packVersion]);

  const searchResults = useMemo(
    () => (q ? searchLayers(search, { excludeLocked: false }).filter((r) => isDataSourceBrowserVisible(r.key) && matchesFilter(r.key)) : []),
    [q, search, statusFilter, packVersion],
  );
  const visibleSearchResults = searchResults.slice(0, 50);

  const segments: { id: StatusFilter; label: string; title: string }[] = [
    { id: "all", label: t("dataSources.filterAll"), title: t("dataSources.filterAllTitle") },
    { id: "verified", label: STATUS_ICON.verified, title: t(STATUS_TITLE_KEY.verified) },
    { id: "pulse_only", label: STATUS_ICON.pulse_only, title: t(STATUS_TITLE_KEY.pulse_only) },
    { id: "catalog_missing", label: STATUS_ICON.catalog_missing, title: t(STATUS_TITLE_KEY.catalog_missing) },
  ];

  return (
    <RailThemeContext.Provider value={rail}>
      <PanelHeader title={t("rail.datasource")} eyebrow={t("dataSources.eyebrow")} onClose={onClose} borderColor={p.border} mutedColor={p.dim} textColor={p.text} />

      {/* 搜尋框：高 26、--control-* */}
      <div style={{ padding: "8px 12px 6px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, height: 26, padding: "0 8px", borderRadius: RADIUS.md, border: `1px solid ${p.controlBorder}`, background: p.controlBg }}>
          <Search size={12} color={p.dim} style={{ flexShrink: 0 }} />
          <input
            type="text"
            aria-label={t("dataSources.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("dataSources.searchPlaceholder")}
            style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: p.text, fontSize: FONT_SIZE.base, fontFamily: FONT_CJK }}
          />
        </div>
      </div>

      {/* 可點篩選分段 */}
      <div style={{ padding: "0 12px 6px" }}>
        <div style={{ display: "flex", height: 24, borderRadius: RADIUS.md, border: `1px solid ${p.controlBorder}`, background: p.controlBg, padding: 2, gap: 2 }}>
          {segments.map((seg) => {
            const on = statusFilter === seg.id;
            return (
              <button
                key={seg.id}
                type="button"
                onClick={() => setStatusFilter(seg.id)}
                title={seg.title}
                style={{
                  flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 4,
                  border: "none", borderRadius: RADIUS.sm, cursor: "pointer",
                  background: on ? p.accentFaint : "transparent",
                  color: on ? p.accent : (seg.id === "all" ? p.muted : statusColor(p, seg.id as UpstreamStatus)),
                  fontFamily: FONT_CJK, fontSize: FONT_SIZE.sm, fontWeight: on ? 600 : 500,
                }}
              >
                <span>{seg.label}</span>
                <span style={{ fontFamily: FONT_DATA, fontSize: FONT_SIZE.xs, opacity: 0.85 }}>{totals[seg.id]}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="layer-sidebar-scroll" style={{ flex: 1, overflowY: "auto", padding: "0 0 8px" }}>
        {q ? (
          searchResults.length === 0 ? (
            <div style={{ padding: 12, color: p.dim, fontSize: FONT_SIZE.base, fontFamily: FONT_CJK }}>{t("dataSources.empty")}</div>
          ) : (
            <>
              <div aria-live="polite" style={{ padding: "4px 12px", color: p.dim, fontSize: FONT_SIZE.xs, fontFamily: FONT_CJK }}>
                {searchResults.length > visibleSearchResults.length
                  ? t("dataSources.foundCapped", { count: searchResults.length, shown: visibleSearchResults.length })
                  : t("dataSources.found", { count: searchResults.length })}
              </div>
              {visibleSearchResults.map((r) => (
                <Fragment key={r.key}>
                  <Row p={p} layerKeyLabel={r.label} layerKey={r.key} locked={!!lockedKeys?.has(r.key)} expanded={expandedKey === r.key} onToggle={() => toggleExpand(r.key)} />
                  {expandedKey === r.key && <DataSourceCard p={p} layerKey={r.key} locked={!!lockedKeys?.has(r.key)} onActivateLayer={onActivateLayer} />}
                </Fragment>
              ))}
            </>
          )
        ) : (
          themedLayers.map((th) => (
            <div key={themeKey(th.theme)}>
              <ThemeHeader p={p} theme={th.theme} />
              {th.groups.map((g) => (
                <div key={g.title}>
                  <SubGroupLabel>{localizeSectionTitle(g.title, i18n)}</SubGroupLabel>
                  {g.layers.map((l) => (
                    <Fragment key={l.key}>
                      <Row p={p} layerKeyLabel={l.label} layerKey={l.key} locked={!!lockedKeys?.has(l.key)} expanded={expandedKey === l.key} onToggle={() => toggleExpand(l.key)} />
                      {expandedKey === l.key && <DataSourceCard p={p} layerKey={l.key} locked={!!lockedKeys?.has(l.key)} onActivateLayer={onActivateLayer} />}
                    </Fragment>
                  ))}
                </div>
              ))}
            </div>
          ))
        )}
        {!q && (
          <div>
            <SubGroupLabel>{t("addressSearch.attribution.panelTitle")}</SubGroupLabel>
            <button
              type="button"
              aria-expanded={addressSourcesOpen}
              onClick={() => setAddressSourcesOpen((v) => !v)}
              style={{ display: "flex", alignItems: "center", gap: 4, width: "100%", padding: "4px 12px", border: "none", background: "transparent", cursor: "pointer", textAlign: "left", color: p.textDefault, fontSize: FONT_SIZE.sm, fontFamily: FONT_CJK }}
            >
              {addressSourcesOpen ? <ChevronDown size={12} aria-hidden="true" /> : <ChevronRight size={12} aria-hidden="true" />}
              {t("addressSearch.attribution.panelToggle")}
            </button>
            {addressSourcesOpen && <AddressSourcesList />}
          </div>
        )}
      </div>
    </RailThemeContext.Provider>
  );
}
