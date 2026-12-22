import { StudyLog, StudyReview } from "./StudyReview";
import { resolvePendingFocus, type PendingFocus } from "./pendingFocus";
import { rowBounds, studySlices, switchStudy, type StudySlice } from "./studyReviewModel";
import { ListRow } from "../components/sidebar/LayerRow";
import { isMobileViewport } from "../hooks/useIsMobile";
import { SubGroupLabel } from "../components/sidebar/ThemeBanner";
import { railPalette, RailThemeContext } from "../components/sidebar/railTheme";
import { Slider } from "../components/controls/Slider";
import { PanelHeader } from "../components/sidebar/PanelHeader";
import { researchEvidence, analysisErrorMessage, type ResearchEvidence } from "./researchEvidence";
import { ResearchEvidencePanel } from "./ResearchEvidencePanel";
import { describeLayerStatistics, searchLayerRecords, summarizeLayer, type LayerRecordSearchInput, type LayerSummaryInput } from "./layerStatistics";
import { listLayerCapabilities } from "./layerCapabilities";
import { framingFitsViewport, refineViewportCamera, resolveViewportCamera, resolveViewportContext } from "./viewportFit";
import type { TimelineAdapter } from "./timelineControl";
import { collapseSidePanelForAgent, explorationLayerKeys, requestLayerExploration, syncCountryForExploration } from "./explorationNavigation";
import { createPortal } from "react-dom";
import { ResearchActivity } from "./ResearchActivityCard";
import { activityForOperation, appendActivity, type Activity } from "./researchActivity";
import { cancelResearchMotion, moveResearchCamera } from "./researchMotion";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import type { Map as MapboxMap, MapMouseEvent } from "mapbox-gl";
import type { MapBridge } from "../chat/types";
import { layerVisibilityStore } from "../state/layerVisibilityStore";
import { layerParamsStore } from "../state/layerParamsStore";
import { countryStore } from "../state/countryStore";
import { compareStore, isCompareSupported, isCountriesCompare, shownOnLeft, shownOnRight } from "../state/compareStore";
import { compareRightMap } from "../map/compareRightMap";
import type { CountryCode } from "../constants/countries";
import { forceStatsOverlapForCompare, watchCompareForStatsRestore } from "./compareStatsPref";
import { compareContext, planRightScene, sliderSides, type RightMapReading, type RightScene } from "./compareBridge";
import { ResearchConnection } from "./ResearchConnection";
import { StudyController } from "./StudyController";
import { visibleResultIds, type BridgeConnectionContext, type ResultCollection, type Scene, type StudyState, type BrowserQuery } from "./bridgeClient";
import { applyMainMapLayers, captureLayerOverrides, planMainMapLayers, reconcileClosedLayers } from "./mainMapLayers";
import { QueryResponder, type QueryHandler } from "./QueryResponder";
import { clearOwnerLiveSnapshots, readOwnerLiveRows } from "./ownerLiveRows";
import { loadingRegistry } from "../lib/loadingRegistry";
import { describeLayers } from "./layerExploration";
import { describeLayer, discoverLayers, findPlaces } from "./discovery";
import { applyLayerControl, describeLayerControls, SMALL_MULTIPLES_CONTROL, validateLayerControl } from "./layerControls";
import { statisticsSmallMultiplesStore } from "../state/statisticsSmallMultiplesStore";
import { statisticsDisplayModeStore } from "../state/statisticsDisplayModeStore";
import { isStatisticsChoropleth } from "../data/statisticsLayerRegistry";
import { resolveOfflineLocation } from "./addressLookup";
import { describeDataset, ensureDataset, ensureStatisticsResearchDatasets, searchDatasets } from "./researchDatasets";
import { describeDatasetLayerStatistics, summarizeDatasetLayer } from "./datasetLayerStatistics";
import { RESULT_COLLECTION_LIMITS, ResearchAnalysisSession, presentationMetrics, type AnalysisQueryOperation } from "./researchAnalysisSession";
import { boundsOfPositions, buildFramingCheck, type FramingRank } from "./framingCheck";
import type { QueryRecordsInput } from "./queryExecutor";
import { isStyleReady, waitForLayoutFrame, waitForMapStyle, waitForSceneRender, waitForValue } from "./sceneReadiness";
import { analysisFeatureTarget, analysisResultHoverLayerIds, analysisResultInteractiveLayerIds, analysisResultSlotIndex, analysisResultStackKind, analysisSelectionOf, clearAnalysisHover, describeAnalysisResults, setAnalysisHover, setAnalysisResultPeriod, setAnalysisSelection, type AnalysisSelection, FEATURE_ID_PROPERTY, installAnalysisResults, placedProportionalLabelRanks, readAnalysisResultPresentation, removeAnalysisResults, setAnalysisOpacity, warehouseDatasetsSourceLabel, type AnalysisResultOpacity, type AnalysisResultPresentation } from "./analysisResultOverlay";
import { ValhallaNetworkProvider } from "./networkProvider";
import { researchResultDatasetLabel, researchResultPanelProperties, researchResultPopupOverlaps, researchResultPopupTitle, UNNAMED_DATASET_LABEL, type AnalysisResultPanelProperties, type AnalysisResultPanelTrend } from "./researchResultPopup";
import { analysisHoverLabel, createAnalysisHoverTip, supportsAnalysisHover } from "./analysisResultHover";
import { nextAnalysisActivations, planAnalysisStack } from "./analysisResultStack";
import { analysisLegendEntries, getAnalysisLegendSnapshot, publishAnalysisLegend, type AnalysisLegendPlayback } from "./analysisLegendStore";
import {
  clearAnalysisPlayback, getAnalysisPlaybackState, getAnalysisPlaybackVersion, scrubAnalysisPlayback,
  subscribeAnalysisPlayback, syncAnalysisPlaybackRegistry, toggleAnalysisPlayback,
} from "./analysisPlaybackStore";
import type { PresentableResult } from "./researchAnalysisSession";
import { WarehouseCompareTableView } from "./WarehouseCompareTable";
import { RankBars } from "./charts/RankBars";
import { TrendLine } from "./charts/TrendLine";
import { seriesTrendLineData, shortTaipeiDateLabel, warehouseSeriesTrendLineData } from "./analysisResultCharts";
import { isTimedChoropleth, warehouseChoroplethPeriodFact } from "./warehouseResultStyle";
import { vizThemeForBasemap } from "./vizSpec";
import "./mainMapConnection.css";
import { localeStore, useLocale, type LocaleSnapshot } from "../state/localeStore";
import { AnalysisCardDraftSection } from "./AnalysisCardDraftSection";
import { summarizeVisibleLayers, SUMMARY_LOADED_WAIT_MS as SUMMARY_WAIT_CAP, summarizeWhenLoaded, viewportBounds, type VisibleSummaryMap } from "./visibleSummary";
import { restoreWarehouseResults } from "./warehouseResultRestore";
import { parseAnalysisCardDraft, type AnalysisCardDraft } from "./analysisCardDraft";
import { sceneFailureFor, sceneFailureFromError, type SceneFailure } from "./sceneFailure";
import { loadAllPacks } from "../countries/packs";

const FRAMING_SAMPLE = 1500;

/** 事件發生當下取目前語系翻譯（非 React 回呼用）。只用在畫面狀態文字；送給 Agent 的內容不經過這裡。 */
const tr: LocaleSnapshot["t"] = (key, vars) => localeStore.getSnapshot().t(key, vars);
// 英日文：研究面板的字在操作當下一次讀取（活動紀錄、證據、分析結果圖例），配對元件載入時就把這幾個翻譯檔先抓好（B1 P6）。
// need() 登記的檔之後切語系也會先載完才換，所以上面「切語系重裝一次」只看 active 就夠。
void localeStore.need(["research", "researchResult", "analysisCard", "popup", "popup.analysisResult"]);
type Props = { timeline?: TimelineAdapter; bridge: MapBridge; map: MapboxMap | null; labels: Record<string, string>; locked: ReadonlySet<string>; selection?: [number, number] | null; embedded?: boolean; isDarkTheme?: boolean; open?: boolean; onOpenChange?: (open: boolean) => void; showToggle?: boolean; uiHidden?: boolean;
  /** Opens (properties) or closes (null) the App-level docked FeatureInfoPanel for a clicked analysis result. Null must only close an analysis-result panel, never another layer's. */
  onAnalysisResultFeature?: (properties: AnalysisResultPanelProperties | null) => void;
  /** Reports whether the top-right activity card is on screen (App hides the viewport country hint, design-system §5.42). */
  onActivityVisibleChange?: (visible: boolean) => void;
  /** True while the docked FeatureInfoPanel shows an analysis result (App: featureInfo.layerType === "analysisResult").
   *  Drives I2 selection dimming and the G2 compact legend; kept apart from `selection` coords, which are reported to the Agent. */
  analysisResultSelected?: boolean };
const ANALYSIS_OPERATIONS = new Set<AnalysisQueryOperation>(["compare_neighborhoods", "create_analysis_scope", "spatial_query", "aggregate_by_area", "aggregate_records", "join_records", "calculate_metric", "read_series", "compare_series", "compare_regions", "get_data_quality", "get_record_evidence", "get_analysis_result", "get_result_bounds", "list_results", "remove_result"]);
/** P3: commands and map_context arriving before App marks the map prepared wait this long (headless first load takes several seconds). */
const MAP_PREPARE_WAIT_MS = 20_000;
const MAP_CONTEXT_WAIT_MS = 10_000;
/** map_context total (map-ready wait + data_not_loaded re-poll) stays under ~12 s: the MCP side gives up on a query shortly after, so the re-poll only gets what the map wait left over (max 6 s). */
const MAP_CONTEXT_TOTAL_BUDGET_MS = 12_000;
/** G2-3: opening side-by-side builds the right map (a new Mapbox load); a right-side command waits this long for it. */
const RIGHT_MAP_WAIT_MS = 12_000;
export const EXPLORATION_OPERATIONS = new Set<BrowserQuery["operation"]>(["read_owner_live", "describe_layer_statistics", "summarize_layer", "list_layer_capabilities", "search_layer_records", "search_layers", "describe_layer", "layer_details", "layer_controls", "map_context", "find_places", "geocode_address", "route_distance", "walking_isochrone", "time_context", "search_datasets", "describe_dataset", "query_records", "plan_data_access", "materialize_data", "import_warehouse_result", "analysis_card_draft", ...ANALYSIS_OPERATIONS]);

/** 顯示用的活動卡文案（不送回 Agent）：依介面語系翻譯。 */
export function completedActivityForOperation(operation: string, data: Record<string, unknown>, i18n: LocaleSnapshot = localeStore.getSnapshot()): Activity {
  const { t } = i18n;
  const totalMatched = typeof data.totalMatched === "number" ? data.totalMatched : null;
  const returned = typeof data.returned === "number" ? data.returned : null;
  if (operation === "search_layers") {
    if (totalMatched === 0) return { phase: "complete", title: t("research.done.layersEmptyTitle"), detail: t("research.done.emptyDetail") };
    return { phase: "complete", title: t("research.done.layersFoundTitle"), detail: totalMatched === null ? t("research.done.returnedToAgent") : t("research.done.layersFoundDetail", { total: totalMatched, returned: returned ?? totalMatched }) };
  }
  if (operation === "search_datasets") {
    if (totalMatched === 0) return { phase: "complete", title: t("research.done.datasetsEmptyTitle"), detail: t("research.done.emptyDetail") };
    return { phase: "complete", title: t("research.done.datasetsFoundTitle"), detail: totalMatched === null ? t("research.done.returnedToAgent") : t("research.done.datasetsFoundDetail", { total: totalMatched, returned: returned ?? totalMatched }) };
  }
  if (operation === "query_records") {
    return { phase: "complete", title: t("research.done.recordsTitle"), detail: totalMatched === null ? t("research.done.returnedToAgent") : t("research.done.recordsDetail", { total: totalMatched, returned: returned ?? totalMatched }) };
  }
  if (operation === "analysis_card_draft") return { phase: "complete", title: t("research.done.cardDraftTitle"), detail: t("research.done.cardDraftDetail") };
  if (operation === "layer_details" || operation === "describe_layer") return { phase: "complete", title: t("research.done.layerReadyTitle"), detail: t("research.done.returnedToAgent") };
  if (operation === "summarize_layer" && totalMatched !== null) return { phase: "complete", title: t("research.done.stepDoneTitle"), detail: t("research.done.summarizeDetail", { total: totalMatched }) };
  return { phase: "complete", title: t("research.done.stepDoneTitle"), detail: totalMatched === null ? t("research.done.returnedToAgent") : t("research.done.stepDoneDetail", { total: totalMatched }) };
}

/**
 * 4b「做成卡片」：瀏覽器沒有主動呼叫 Agent 的通道（bridge 只有 MCP 發起的 query），且閘門在 MCP 端算，
 * 所以按鈕只說明怎麼請 Agent 產草稿；草稿送達後由「卡片草稿」區塊預覽與發布。
 */
export function makeCardHint(label: string, i18n: LocaleSnapshot = localeStore.getSnapshot()): string {
  return i18n.t("research.done.cardHint", { label });
}

/**
 * 右上「最新動作」活動卡是否顯示：只看是否有活動（配對後才會有；斷線時清空）與拍攝模式。
 * 刻意不看左側「與 Agent 協作」面板開關——面板被左側互斥（§5.26）收起時，執行步驟仍要看得到。
 */
export function activityCardVisible(activity: Activity | null, uiHidden: boolean | undefined): boolean {
  return activity !== null && !uiHidden;
}

type StyleRestoreMap = {
  once(event: "idle", listener: () => void): unknown;
  off(event: "idle", listener: () => void): unknown;
  isStyleLoaded(): boolean;
};

/** One style-cycle fallback: it restores only a result overlay that remains absent after Mapbox settles. */
export function scheduleAnalysisResultStyleRestore(
  map: StyleRestoreMap,
  redraw: () => void,
  isReady: () => boolean,
): () => void {
  let active = true;
  const afterIdle = () => {
    if (!active || !map.isStyleLoaded() || isReady()) return;
    redraw();
  };
  map.once("idle", afterIdle);
  return () => { active = false; map.off("idle", afterIdle); };
}

/** Paired adapter: map exploration plus bounded, session-local analysis over authorized dataset results. */
export function MainMapConnection(props: Props) {
  // Agent 配對後的工具（找圖層、描述圖層、分析）要看得到全部國家的圖層（B1 P5a）
  useEffect(() => { void loadAllPacks().catch(() => undefined); }, []);
  useEffect(() => watchCompareForStatsRestore(), []);
  const i18n = useLocale();
  const { t } = i18n;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = props.open ?? uncontrolledOpen;
  const setOpen = useCallback((next: boolean | ((current: boolean) => boolean)) => {
    const resolved = typeof next === "function" ? next(open) : next;
    if (props.open === undefined) setUncontrolledOpen(resolved);
    props.onOpenChange?.(resolved);
  }, [open, props.onOpenChange, props.open]);
  const [evidence, setEvidence] = useState<ResearchEvidence[]>([]);
  const [activityHistory, setActivityHistory] = useState<Activity[]>([]);
  const activity = activityHistory[0] ?? null;
  const setActivity = useCallback((next: Activity | null | ((current: Activity | null) => Activity | null)) => {
    setActivityHistory(history => appendActivity(history, typeof next === "function" ? next(history[0] ?? null) : next));
  }, []);
  const [following, setFollowing] = useState(true);
  const followingRef = useRef(true);
  const [analysisOpacity, setAnalysisOpacityValue] = useState<AnalysisResultOpacity>({ defaultOpacity: 0.85, byResult: {} });
  const analysisOpacityRef = useRef(analysisOpacity); analysisOpacityRef.current = analysisOpacity;
  const [presentedAnalysis, setPresentedAnalysis] = useState<AnalysisResultPresentation[]>([]);
  const presentedAnalysisRef = useRef<AnalysisResultPresentation[]>([]);
  /** T2 A2: the raw (row-carrying) results behind the currently presented slots — cached at install
   *  time (render()/redraw()) so hover/click lookups (period-specific value/trend) never re-call
   *  presentable() per mousemove/click. */
  const [reviewSlices, setReviewSlices] = useState<StudySlice[]>([]);
  const [reviewArea, setReviewArea] = useState<string | null>(null);
  const [reviewSession, setReviewSession] = useState("");
  const [focusedRow, setFocusedRow] = useState<AnalysisSelection | null>(null);
  const availableResultRowsRef = useRef<PresentableResult[]>([]);
  /** I2: rows behind the open docked panel; re-applied after every install (feature-state is per source). */
  const analysisSelectionRef = useRef<AnalysisSelection[]>([]);
  /** Rebuilds the open docked popup payload (playback sync); null when no timed-choropleth popup is open. */
  const openPanelRef = useRef<{ rebuild: () => AnalysisResultPanelProperties } | null>(null);
  const pendingFocusRef = useRef<PendingFocus | null>(null);
  const requestedStudyRef = useRef<string | null>(null);
  const keepSelectionOnPanelCloseRef = useRef(false);
  /** S1: when each result last became visible (LRU for the 3-result cap) and which area results lost the fill slot. */
  const analysisActivationsRef = useRef<Map<string, number>>(new Map());
  const analysisOutlineOnlyRef = useRef<string[]>([]);
  const installedOutlineKeyRef = useRef("");
  /** Last collection as the server holds it. An Agent-side cap is not pushed back (a manual push
   *  mid-command would cancel that command's report), so the server keeps re-sending the uncapped
   *  collection; activations must diff against that, or the hidden slot rotates on every command. */
  const requestedResultsRef = useRef<ResultCollection | null>(null);
  /** G2-3: results drawn on the side-by-side right map (its own slots; legend lists them after the left ones). */
  const rightPresentedRef = useRef<AnalysisResultPresentation[]>([]);
  const [rightPresented, setRightPresented] = useState<AnalysisResultPresentation[]>([]);
  /** The right-map collection currently installed (scene.right.results as last applied). */
  const rightCollectionRef = useRef<ResultCollection | null>(null);
  /** Reactive twin of rightCollectionRef: the expiry watchdog must also cover results shown only on the right. */
  const [rightCollection, setRightCollection] = useState<ResultCollection | null>(null);
  /** Installs (or clears) the right map's results; validation follows the left side (every declared id must be presentable). */
  const installRightResults = (map: MapboxMap | null, collection: ResultCollection | null): AnalysisResultPresentation[] => {
    const session = analysis.current;
    const all = collection && session ? session.mapPresentable(collection.items.map(item => item.resultId)) : [];
    const visibleIds = new Set(visibleResultIds(collection));
    const shown = all.filter(result => visibleIds.has(result.resultId));
    let installed: AnalysisResultPresentation[] = [];
    if (map && isStyleReady(map)) {
      if (shown.length) installed = installAnalysisResults(map, shown, analysisOpacityRef.current, vizThemeForBasemap(latest.current.isDarkTheme));
      else removeAnalysisResults(map);
    }
    rightPresentedRef.current = installed; rightCollectionRef.current = collection; setRightCollection(collection); setRightPresented(installed);
    return installed;
  };
  /** Pins every result either map shows, so neither side's results are evicted by later analysis. */
  const pinResults = (left: ResultCollection | null | undefined, right: ResultCollection | null | undefined) => {
    const session = analysis.current;
    if (!session) return;
    const leftIds = left?.items.map(item => item.resultId) ?? [];
    // Left keeps the original contract (its ids must exist); right ids are added while room and still stored.
    const rightIds = (right?.items ?? []).map(item => item.resultId).filter(resultId => !leftIds.includes(resultId) && session.hasResult(resultId));
    session.setActiveResultCollection([...leftIds, ...rightIds].slice(0, Math.max(leftIds.length, RESULT_COLLECTION_LIMITS.maxLogicalResults)));
  };
  /** Current right map, only while side-by-side is really on (desktop); mobile A/B has no right map. */
  const liveRightMap = (): MapboxMap | null => {
    const map = compareRightMap.get();
    return map && isCountriesCompare(compareStore.getSnapshot()) ? map : null;
  };
  /** The scene's right sub-scene as the page now shows it (only once the gateway has carried a `right` key). */
  const captureRight = (): RightScene | null => {
    const map = liveRightMap();
    const country = compareStore.getSnapshot().rightCountry;
    if (!map || !country) return null;
    const center = map.getCenter();
    const stored = previous.current?.right;
    return {
      country,
      camera: { center: [((center.lng + 180) % 360 + 360) % 360 - 180, Math.max(-85, Math.min(85, center.lat))], zoom: Math.max(0, Math.min(18, map.getZoom())) },
      results: stored && stored.country === country ? stored.results ?? null : null,
    };
  };
  /** map_context.framingCheck: lets the Agent notice "too far out / outline only / duplicate legend" without a screenshot. */
  const readFramingCheck = (map: MapboxMap) => {
    const presentedIds = new Set(presentedAnalysisRef.current.map(result => result.resultId));
    const positions: [number, number][] = [];
    for (const result of availableResultRowsRef.current) {
      if (!presentedIds.has(result.resultId)) continue;
      // Loop instead of push(...spread): a result near the 400k-vertex cap overflows the call stack (review F024).
      try { for (const position of presentationMetrics(result.rows, result.geometry.type as Parameters<typeof presentationMetrics>[1]).positions as [number, number][]) positions.push(position); } catch { /* unsupported geometry: skip */ }
    }
    const context = resolveViewportContext(map);
    return buildFramingCheck({
      project: lngLat => map.project(lngLat),
      safe: context.safe,
      bounds: presentedIds.size ? boundsOfPositions(positions) : null,
      outlineOnlyResultIds: analysisOutlineOnlyRef.current,
      legendCount: getAnalysisLegendSnapshot().entries.length,
      ...(presentedIds.size ? { rank: readFramingRank(map, context, presentedIds, positions) } : {}),
    });
  };
  /** Labelled top N of the first proportional result (rows carry `_label_rank`) plus the labels Mapbox really drew. */
  const readFramingRank = (map: MapboxMap, context: ReturnType<typeof resolveViewportContext>, presentedIds: ReadonlySet<string>, positions: readonly [number, number][]): FramingRank => {
    const base = { overlays: context.overlays, viewport: context.viewport };
    const sampled: [number, number][] = positions.length > FRAMING_SAMPLE ? positions.filter((_, index) => index % Math.ceil(positions.length / FRAMING_SAMPLE) === 0) : [...positions];
    const styled = presentedAnalysisRef.current.find(result => result.resultStyle?.kind === "proportional");
    const style = styled?.resultStyle;
    const source = styled ? availableResultRowsRef.current.find(result => result.resultId === styled.resultId && presentedIds.has(result.resultId)) : undefined;
    if (!style || style.kind !== "proportional" || !source || !(style.labelTopN > 0)) return { topN: 0, ranked: [], placedRanks: [], allPositions: sampled, ...base };
    const ranked: { rank: number; lngLat: [number, number] }[] = [];
    for (const row of source.rows) {
      const rank = row[style.labelRankProperty];
      const coordinates = (row.geometry as { type?: string; coordinates?: unknown } | undefined)?.coordinates;
      if (typeof rank === "number" && rank <= style.labelTopN && Array.isArray(coordinates) && typeof coordinates[0] === "number" && typeof coordinates[1] === "number") ranked.push({ rank, lngLat: [coordinates[0], coordinates[1]] });
    }
    // 只查選中結果自己的標籤圖層（圖層序號＝它在已安裝結果中的位置，見 installAnalysisResults）
    const placedRanks = placedProportionalLabelRanks(map, presentedAnalysisRef.current.indexOf(styled!), style.labelRankProperty);
    return { topN: style.labelTopN, ranked, placedRanks, allPositions: sampled, ...base };
  };
  const planAnalysisResults = useCallback((previousResults: ResultCollection | null, results: ResultCollection | null | undefined, presentable: readonly PresentableResult[]): ResultCollection | null => {
    analysisActivationsRef.current = nextAnalysisActivations(previousResults, results, analysisActivationsRef.current);
    const kinds = new globalThis.Map(presentable.map(result => [result.resultId, analysisResultStackKind(result)]));
    const plan = planAnalysisStack(results, analysisActivationsRef.current, resultId => kinds.get(resultId) ?? "other");
    analysisOutlineOnlyRef.current = plan.outlineOnly;
    return plan.collection;
  }, []);
  const applyAnalysisSelection = useCallback(() => {
    const map = latest.current.map;
    if (map) setAnalysisSelection(map, presentedAnalysisRef.current, analysisSelectionRef.current, analysisOpacityRef.current);
  }, []);
  /** T2 A2: reconciles the playback registry with whichever installed results are actually timed
   *  choropleths, after every install (render()'s Agent-driven path and redraw()'s style.load path
   *  both call this — see analysisPlaybackStore.ts syncAnalysisPlaybackRegistry). */
  const syncPlaybackForResults = useCallback((installed: readonly AnalysisResultPresentation[]) => {
    const active = new globalThis.Map<string, number>();
    for (const result of installed) {
      const style = result.resultStyle;
      if (style && style.kind === "choropleth" && isTimedChoropleth(style)) active.set(result.resultId, style.periods.length);
    }
    syncAnalysisPlaybackRegistry(active);
  }, []);
  const [availableAnalysis, setAvailableAnalysis] = useState<AnalysisResultPresentation[]>([]);
  // W1: 本次分析圖層 defaults to its first 5 items + a "展開全部" toggle (spec docs/features/viz-library/DECISIONS.md §6).
  const [resultsExpanded, setResultsExpanded] = useState(false);
  /** 分析結果列預設展開；這裡只記使用者手動收起的 */
  const [collapsedResults, setCollapsedResults] = useState<ReadonlySet<string>>(() => new Set());
  /** 4b: the one pending analysis-card draft relayed by pulse_publish_card (a newer draft replaces it). */
  const [cardDraft, setCardDraft] = useState<AnalysisCardDraft | null>(null);
  /** 4b 「做成卡片」: which result's hint is showing (no browser→Agent channel, so the button only explains). */
  const [cardHintFor, setCardHintFor] = useState<string | null>(null);
  const [resultCollection, setResultCollection] = useState<ResultCollection | null>(null);
  const resultCollectionRef = useRef<ResultCollection | null>(null);
  // null＝尚未有訊息，畫面顯示預設引導語（隨介面語系），其餘訊息在產生當下依語系翻譯
  const [message, setMessage] = useState<string | null>(null);
  const latest = useRef(props); latest.current = props;
  const activityVisible = activityCardVisible(activity, props.uiHidden);
  useEffect(() => { latest.current.onActivityVisibleChange?.(activityVisible); }, [activityVisible]);
  useEffect(() => () => latest.current.onActivityVisibleChange?.(false), []);
  // describeDataset throws for ids outside the frontend descriptors (e.g. warehouse lineage ids); fall back to the manifest label.
  const describedLabelOrManifest = (id: string): string | undefined => {
    try { return describeDataset(id, latest.current.locked).label ?? latest.current.labels[id]; }
    catch { return latest.current.labels[id]; }
  };
  const controller = useRef<StudyController | null>(null);
  const responder = useRef<QueryResponder | null>(null);
  /** P2: stable handler for ResearchConnection's long poll; delegates to the current connection's responder. */
  const [queryHandler] = useState<QueryHandler>(() => ({
    handle: request => responder.current?.handle(request),
    inFlightRequestId: () => responder.current?.inFlightRequestId() ?? null,
  }));
  const analysis = useRef<ResearchAnalysisSession | null>(null);
  const networkProvider = useRef<ValhallaNetworkProvider | null>(null);
  const locationLookup = useRef<AbortController | null>(null);
  const connectionEpoch = useRef(0);
  /** Gateway channel for P1 result bytes; render() needs it to restore results after a reload. */
  const connectionRef = useRef<BridgeConnectionContext | null>(null);
  /** Warehouse base ids whose upload is gone for this connection; not re-queried on every render. */
  const expiredWarehouseIds = useRef<Set<string>>(new Set());
  const applying = useRef(false);
  const previous = useRef<Scene | null>(null);
  const generation = useRef(0);
  /** D4: why the last scene command did not reach "ready" (map_context.sceneFailure), so the Agent gets a concrete reason instead of a bare SCENE_ERROR. */
  const sceneFailureRef = useRef<SceneFailure | null>(null);
  /** True once the AI has collapsed the left flyout during this connection (reset by connect). */
  const sidePanelCollapsedRef = useRef(false);
  const capture = useCallback((): Scene => {
    // Result switches must preserve the rendered camera, including Agent fitBounds
    // movements that have not propagated into the application's bridge snapshot.
    const map = latest.current.map;
    const center = map?.getCenter();
    const camera = center && map ? { lng: center.lng, lat: center.lat, zoom: map.getZoom() } : latest.current.bridge.getCamera();
    return { camera: { center: [((camera.lng + 180) % 360 + 360) % 360 - 180, Math.max(-85, Math.min(85, camera.lat))], zoom: Math.max(0, Math.min(18, camera.zoom)) }, resultMode: "empty", layers: captureLayerOverrides(previous.current?.layers, latest.current.bridge.getVisibleLayerKeys()), layerControl: null, framing: null, timeline: null, results: previous.current?.results ?? null,
      // An older gateway rejects unknown scene keys, so `right` is only sent back once it came from the gateway.
      ...(previous.current && "right" in previous.current ? { right: captureRight() } : {}) };
  }, []);
  const clearAnalysisPresentation = useCallback((syncScene: boolean) => {
    ++generation.current;
    availableResultRowsRef.current = [];
    setReviewSlices([]); setReviewArea(null); setFocusedRow(null);
    latest.current.onAnalysisResultFeature?.(null);
    if (latest.current.map) removeAnalysisResults(latest.current.map);
    const rightMap = compareRightMap.get();
    if (rightMap && isStyleReady(rightMap)) removeAnalysisResults(rightMap);
    rightPresentedRef.current = []; rightCollectionRef.current = null; setRightCollection(null); setRightPresented([]);
    clearAnalysisPlayback();
    presentedAnalysisRef.current = []; setPresentedAnalysis([]); setAvailableAnalysis([]); setAnalysisOpacityValue({ defaultOpacity: 0.85, byResult: {} });
    resultCollectionRef.current = null; setResultCollection(null);
    requestedResultsRef.current = null; analysisActivationsRef.current = new globalThis.Map(); analysisOutlineOnlyRef.current = []; installedOutlineKeyRef.current = "";
    analysis.current?.setActiveResultCollection([]);
    if (syncScene && controller.current) {
      const captured = capture();
      const scene = { ...captured, results: null, ...(captured.right ? { right: { ...captured.right, results: null } } : {}) };
      previous.current = scene; controller.current.manual(scene);
    }
  }, [capture]);
  const updateResultCollection = useCallback((update: (collection: ResultCollection) => ResultCollection) => {
    const current = resultCollectionRef.current;
    if (!current || !controller.current) return;
    // Re-enabling a hidden result makes it the newest; the S1 cap then hides the least recent one.
    let presentable: PresentableResult[] = [];
    try { presentable = analysis.current?.mapPresentable(current.items.map(item => item.resultId)) ?? []; } catch { presentable = []; }
    // The user toggle diffs against what is on screen (capped) and is pushed, so the server follows.
    const results = planAnalysisResults(current, update(current), presentable) ?? current;
    requestedResultsRef.current = results;
    resultCollectionRef.current = results; setResultCollection(results);
    const scene = { ...capture(), results };
    previous.current = scene;
    controller.current.manual(scene);
  }, [capture, planAnalysisResults]);
  const render = useCallback(async (requestedScene: Scene, revision: number, patch?: Partial<Scene>): Promise<"ready" | "error"> => {
    let scene = requestedScene;
    const run = ++generation.current;
    // P3: the tab attaches at load, so a command or the first snapshot can arrive before App
    // marks the map prepared; wait for it (bounded) instead of failing at once.
    const map = await waitForValue(() => latest.current.map, () => run === generation.current, MAP_PREPARE_WAIT_MS);
    if (!map) { if (run !== generation.current) return "error"; throw new Error("MAP_NOT_READY"); }
    const { bridge, labels, locked } = latest.current;
    if (!await waitForMapStyle(map, () => run === generation.current && latest.current.map === map)) {
      if (run !== generation.current) return "error";
      throw new Error("MAP_NOT_READY");
    }
    if (scene.resultMode !== "empty" || scene.nearby != null || scene.focus != null) throw new Error("MAP_EXPLORATION_ONLY");
    // Pairing must never reset the user's camera or visible layers.
    if (revision === 0) {
      if (scene.results != null) throw new Error("RESULT_NOT_FOUND_OR_EXPIRED");
      previous.current = scene; return "ready";
    }
    if ((scene.results || patch?.right?.results) && !analysis.current) throw new Error("ANALYSIS_SESSION_UNAVAILABLE");
    // P1: a reloaded tab keeps the scene's warehouse ids but not their rows. Re-import them from
    // the gateway before validation; the 1 s expiry watchdog only starts after setResultCollection.
    let expiredResults = 0;
    const connection = connectionRef.current;
    if (scene.results && connection) {
      const session = analysis.current!;
      const restore = await restoreWarehouseResults(scene.results, {
        has: resultId => session.hasResult(resultId),
        meta: baseIds => connection.client.resultsMeta(connection.studyId, connection.tabId, baseIds),
        importResult: args => session.importWarehouseResult(args, id => connection.client.fetchResult(connection.studyId, connection.tabId, id)),
        expired: expiredWarehouseIds.current,
      });
      if (run !== generation.current || analysis.current !== session) return "error";
      // Legacy split ids may be remapped (review F018) even when nothing was dropped.
      if (restore.collection !== scene.results) scene = { ...scene, results: restore.collection };
      if (restore.dropped.length) expiredResults = restore.dropped.length;
    }
    // G2-3: right-map results from this command go through the same re-import (a reloaded tab).
    if (patch?.right?.results && connection) {
      const session = analysis.current!;
      const restore = await restoreWarehouseResults(patch.right.results, {
        has: resultId => session.hasResult(resultId),
        meta: baseIds => connection.client.resultsMeta(connection.studyId, connection.tabId, baseIds),
        importResult: args => session.importWarehouseResult(args, id => connection.client.fetchResult(connection.studyId, connection.tabId, id)),
        expired: expiredWarehouseIds.current,
      });
      if (run !== generation.current || analysis.current !== session) return "error";
      if (restore.collection !== patch.right.results) { const right = { ...patch.right, results: restore.collection }; scene = { ...scene, right }; patch = { ...patch, right }; }
      if (restore.dropped.length) expiredResults += restore.dropped.length;
    }
    // Validate every declared ID, including hidden collection entries, before
    // acknowledging the scene. Hidden must not become a way to retain an
    // expired or unauthorized result beyond the normal session boundary.
    const allAnalysisResults = scene.results ? analysis.current!.mapPresentable(scene.results.items.map(item => item.resultId)) : [];
    // S1 (O1): cap at 3 visible results / one heatmap by switching the least recently shown ones
    // off (not removed; the list toggle brings them back). The capped collection is what readback
    // reports, so the Agent sees which results were auto-hidden.
    const cappedResults = planAnalysisResults(requestedResultsRef.current, scene.results, allAnalysisResults);
    requestedResultsRef.current = scene.results ?? null;
    if (cappedResults !== (scene.results ?? null)) scene = { ...scene, results: cappedResults };
    const outlineKey = analysisOutlineOnlyRef.current.join("\n");
    const visibleAnalysisIds = new Set(visibleResultIds(scene.results));
    const analysisResults = allAnalysisResults.filter(result => visibleAnalysisIds.has(result.resultId));
    // Read fresh at render time (not captured in this callback's closure) so a basemap switch that
    // just landed is honoured immediately, not one render behind.
    const theme = vizThemeForBasemap(latest.current.isDarkTheme);
    const availableResults = describeAnalysisResults(allAnalysisResults, theme);
    const framingChanged = !!scene.framing && (!!patch?.framing || JSON.stringify(scene.framing) !== JSON.stringify(previous.current?.framing ?? null));
    const cameraChanged = framingChanged || !!patch?.camera || JSON.stringify(scene.camera) !== JSON.stringify(previous.current?.camera);
    // Unknown/locked keys are dropped from the applied scene; only this command's own keys fail it.
    const layerPlan = planMainMapLayers(scene.layers, patch?.layers, new Set(Object.keys(labels)), locked);
    if (layerPlan.ignored.length) scene = { ...scene, layers: layerPlan.usable };
    // A layerControl inherited from the stored scene that no longer validates (e.g. it was the
    // failing part of an earlier command) is skipped instead of failing every later command.
    if (!patch?.layerControl && scene.layerControl && JSON.stringify(scene.layerControl) !== JSON.stringify(previous.current?.layerControl ?? null)) {
      // B2: the small-multiples window is only opened by a command that carries it, never replayed from the stored scene on reload.
      if (scene.layerControl.controlId === SMALL_MULTIPLES_CONTROL) scene = { ...scene, layerControl: previous.current?.layerControl };
      else try { validateLayerControl(scene.layerControl, locked); } catch { scene = { ...scene, layerControl: previous.current?.layerControl }; }
    }
    // A command re-sending the same small-multiples control (e.g. reopening after the user closed it) still applies;
    // every other control keeps the old rule (apply only when it differs from the previous scene).
    const controlChanged = !!scene.layerControl && ((patch?.layerControl?.controlId === SMALL_MULTIPLES_CONTROL) || JSON.stringify(scene.layerControl) !== JSON.stringify(previous.current?.layerControl ?? null));
    const compareChange = patch?.compare;
    let movement: Promise<boolean> = Promise.resolve(true);
    let rightMap: MapboxMap | null = null;
    let rightMovement: Promise<boolean> = Promise.resolve(true);
    setActivity({ phase: "presenting", title: tr("research.msg.syncingTitle") });
    applying.current = true;
    try {
      // First map-moving command of this connection: free the left flyout's width BEFORE any framing
      // is measured (viewportFit counts that flyout as an occluder). Once per connection.
      if (!sidePanelCollapsedRef.current && followingRef.current && (patch?.camera || patch?.framing || patch?.results || patch?.right?.results)) {
        sidePanelCollapsedRef.current = true;
        await collapseSidePanelForAgent(waitForLayoutFrame);
        if (run !== generation.current) return "error";
      }
      if (controlChanged) validateLayerControl(scene.layerControl!, locked);
      // B1: check the slider's side layers before anything changes (only historical maps and statistics layers have sides).
      if (compareChange?.mode === "slider" && [...(compareChange.left ?? []), ...(compareChange.right ?? [])].some(key => !(key in labels) || locked.has(key) || !isCompareSupported(key))) throw new Error("COMPARE_SIDE_UNSUPPORTED_LAYER");
      // 手機版不掛並排地圖與拉桿（App.tsx：compareActive = compareEnabled && !isMobile）；store 設成功也不代表使用者看得到，直接拒絕。
      if (compareChange?.mode === "slider" && isMobileViewport()) throw new Error("COMPARE_UNAVAILABLE_ON_MOBILE");
      if (compareChange?.mode === "countries" && !isCountriesCompare(compareStore.getSnapshot()) && !patch?.right?.country) throw new Error("COMPARE_NOT_ACTIVE");
      // A slider with a statistics layer on each side needs two statistics layers on at once: the default
      // "single" display mode would switch the first one off, so switch to "overlap" (same as the panel option).
      // Count every statistics layer that will be on (already-open ones too), not only the ones given a side.
      if (compareChange?.mode === "slider" && (compareChange.left?.length || compareChange.right?.length) && Object.entries({ ...layerVisibilityStore.getAll(), ...(scene.layers ?? {}) }).filter(([key, on]) => on === true && isStatisticsChoropleth(key)).length >= 2 && statisticsDisplayModeStore.getSnapshot().mode !== "overlap") {
        forceStatsOverlapForCompare(); // 記下原偏好，比較關掉時還原
      }
      // Only an explicit `pulse_set_layers`-style command (this render's own patch carrying
      // `layers`) may pop the Layers rail open. Presenting analysis results (patch.results,
      // patch.framing/camera) or a resync/report replay (no patch at all) must never surface it.
      const newlyEnabled = explorationLayerKeys(scene.layers, previous.current?.layers, patch?.layers);
      applyMainMapLayers(scene.layers ?? {}, new Set(Object.keys(labels)), locked, bridge);
      // 面板已被 AI 收起就不再彈開，但他國圖層仍要把國家主體同步過去（國家篩選、map_context.country）
      if (newlyEnabled.length) { if (sidePanelCollapsedRef.current) syncCountryForExploration(newlyEnabled); else requestLayerExploration(newlyEnabled); }
      if (controlChanged) await applyLayerControl(scene.layerControl!, locked);
      if (scene.timeline && patch?.timeline) {
        if (!latest.current.timeline) throw new Error("TIMELINE_UNAVAILABLE");
        await latest.current.timeline.apply(scene.timeline);
      }
      const previousResultIds = presentedAnalysisRef.current.map(result => result.resultId);
      const nextResultIds = analysisResults.map(result => result.resultId);
      if (JSON.stringify(previousResultIds) !== JSON.stringify(nextResultIds)) {
        latest.current.onAnalysisResultFeature?.(null);
        analysisSelectionRef.current = []; setFocusedRow(null);
      }
      // Camera-only commands keep the same immutable result rows. Calling
      // GeoJSONSource#setData for those commands needlessly reloads sources.
      const presentationChanged = JSON.stringify(previousResultIds) !== JSON.stringify(nextResultIds) || outlineKey !== installedOutlineKeyRef.current;
      if (presentationChanged) installedOutlineKeyRef.current = outlineKey;
      const installed = analysisResults.length
        ? presentationChanged ? installAnalysisResults(map, analysisResults, analysisOpacityRef.current, theme, { outlineOnly: analysisOutlineOnlyRef.current }) : presentedAnalysisRef.current
        : (removeAnalysisResults(map), []);
      presentedAnalysisRef.current = installed; setPresentedAnalysis(installed);
      availableResultRowsRef.current = allAnalysisResults;
      setReviewSlices(studySlices(allAnalysisResults));
      syncPlaybackForResults(installed);
      setAvailableAnalysis(availableResults);
      resultCollectionRef.current = scene.results ?? null; setResultCollection(scene.results ?? null);
      pinResults(scene.results, rightCollectionRef.current);
      // G2-3: the side-by-side right map (only when this command's patch carries `right`).
      const rightPlan = planRightScene(patch?.right, previous.current?.right, liveRightMap() ? compareStore.getSnapshot().rightCountry : null);
      if (rightPlan.kind === "close") {
        if (compareStore.getSnapshot().enabled) compareStore.setEnabled(false);
        // 關比較會還原統計顯示偏好（single 只留一層）；場景的期望開關要跟著收斂，否則讀回會誤報衝突
        const reconciled = reconcileClosedLayers(scene.layers, bridge.getVisibleLayerKeys());
        if (reconciled !== scene.layers) scene = { ...scene, layers: reconciled };
        installRightResults(null, null);
        pinResults(scene.results, null);
      } else if (rightPlan.kind === "apply") {
        const before = compareRightMap.get();
        const prior = compareStore.getSnapshot();
        const wanted = rightPlan.openCountry;
        if (wanted) { compareStore.setRightCountry(wanted as CountryCode); compareStore.open("countries"); }
        else if (!liveRightMap()) throw new Error("COMPARE_NOT_ACTIVE");
        // Opening builds a new right map (a full Mapbox load). The App may refuse the country (same as the
        // left one, not visible to this identity) by replacing it, and mobile has no right map at all.
        const refused = () => !!wanted && (!compareStore.getSnapshot().enabled || compareStore.getSnapshot().rightCountry !== wanted);
        rightMap = await waitForValue(() => {
          const map = liveRightMap();
          return map && isStyleReady(map) && (!wanted || map !== before) && !refused() ? map : null;
        }, () => run === generation.current && !refused(), RIGHT_MAP_WAIT_MS);
        if (run !== generation.current) return "error";
        if (!rightMap) {
          const code = refused() ? "COMPARE_COUNTRY_UNAVAILABLE" : "COMPARE_RIGHT_MAP_UNAVAILABLE";
          // Do not leave a half-opened side-by-side behind (e.g. on mobile, where there is no right map).
          if (wanted) {
            if (!prior.enabled) compareStore.setEnabled(false);
            else if (prior.mode !== "countries") compareStore.open(prior.mode);
            else if (prior.rightCountry) compareStore.setRightCountry(prior.rightCountry);
          }
          throw new Error(code);
        }
        if (rightPlan.results !== undefined || wanted) {
          installRightResults(rightMap, rightPlan.results ?? null);
          pinResults(scene.results, rightCollectionRef.current);
        }
        // Following paused: the request is not applied, so it must not read as a successful move (same as the left side).
        if (rightPlan.move && !followingRef.current) rightMovement = Promise.resolve(false);
        else if (rightPlan.move) {
          await waitForLayoutFrame();
          if (run !== generation.current) return "error";
          rightMovement = moveResearchCamera(rightMap, "framing" in rightPlan.move ? resolveViewportCamera(rightMap, rightPlan.move.framing) : rightPlan.move.camera);
        }
      }
      // B1: comparison mode (only when this command's patch carries `compare`; see compareBridge.ts).
      if (compareChange === null) {
        if (compareStore.getSnapshot().enabled) compareStore.setEnabled(false);
        installRightResults(null, null);
        pinResults(scene.results, null);
      } else if (compareChange?.mode === "slider") {
        const wasCountries = isCountriesCompare(compareStore.getSnapshot());
        compareStore.open("slider");
        if (compareChange.split !== undefined) compareStore.setSplit(compareChange.split);
        if (compareChange.left || compareChange.right) compareStore.setSides(sliderSides(compareChange));
        if (wasCountries) { installRightResults(null, null); pinResults(scene.results, null); }
        const after = compareStore.getSnapshot();
        if (!after.enabled || after.mode !== "slider") throw new Error("COMPARE_READBACK_MISMATCH");
      } else if (compareChange?.mode === "countries") {
        if (!isCountriesCompare(compareStore.getSnapshot())) throw new Error("COMPARE_NOT_ACTIVE");
        if (compareChange.scaleLocked !== undefined) compareStore.setScaleLocked(compareChange.scaleLocked);
        if (compareChange.timeAlign) compareStore.setTimeAlign(compareChange.timeAlign);
      }
      if (cameraChanged && followingRef.current) {
        // Measure after panel selection and activity card have committed to layout.
        await waitForLayoutFrame();
        if (run !== generation.current || !followingRef.current) return "error";
        movement = moveResearchCamera(map, framingChanged && scene.framing ? resolveViewportCamera(map, scene.framing) : scene.camera);
      }
      else if (cameraChanged) movement = Promise.resolve(false);
      previous.current = scene;
    } finally { applying.current = false; }
    let cameraMoved = await movement;
    const rightMoved = await rightMovement;
    // Correct against Mapbox's actual projection after layout settles. Keep this
    // bounded and never resume a camera move the user interrupted.
    for (let attempt = 0; attempt < 2 && framingChanged && scene.framing; attempt++) {
      await waitForLayoutFrame();
      if (run !== generation.current || !followingRef.current) break;
      const correction = refineViewportCamera(map, scene.framing);
      if (!correction) break;
      cameraMoved = await moveResearchCamera(map, correction);
    }
    // Require a real rendered frame and strict live bounds readback.
    const rendered = waitForSceneRender(map, revision, 5_000, () =>
      framingChanged && scene.framing ? framingFitsViewport(map, scene.framing) : cameraMoved,
    );
    const renderReady = await rendered.promise;
    const cameraReady = renderReady === "ready";
    if (run !== generation.current) return "error";
    if (patch?.timeline) {
      const observed = latest.current.timeline?.getContext();
      const requested = patch.timeline;
      if (!observed || observed.mode !== requested.mode || (requested.speed !== undefined && observed.speed !== requested.speed) || (requested.playing !== undefined && observed.playing !== requested.playing) || (requested.mode === "replay" && observed.playing === false && (typeof observed.currentTime !== "number" || Math.abs(observed.currentTime - requested.time) > 1))) throw new Error("TIMELINE_READBACK_MISMATCH");
    }
    const visible = new Set(bridge.getVisibleLayerKeys());
    let resultReadback = readAnalysisResultPresentation(map, presentedAnalysisRef.current, resultCollectionRef.current);
    const readRight = () => rightMap ? readAnalysisResultPresentation(rightMap, rightPresentedRef.current, rightCollectionRef.current).ready : true;
    let rightReady = readRight();
    const resultDeadline = Date.now() + 5_000;
    while ((!resultReadback.ready || !rightReady) && run === generation.current && Date.now() < resultDeadline) {
      await new Promise(resolve => setTimeout(resolve, 50));
      resultReadback = readAnalysisResultPresentation(map, presentedAnalysisRef.current, resultCollectionRef.current);
      rightReady = readRight();
    }
    const layerMismatch = Object.entries(scene.layers ?? {}).filter(([key, on]) => visible.has(key) !== on).map(([key]) => key);
    const matches = cameraReady && renderReady === "ready" && resultReadback.ready && rightMoved && rightReady && layerPlan.rejected.length === 0 && layerMismatch.length === 0;
    sceneFailureRef.current = matches ? null : sceneFailureFor(revision, {
      followPaused: !followingRef.current, cameraReady, resultsReady: resultReadback.ready, rightReady: rightMoved && rightReady,
      rejectedLayers: layerPlan.rejected, mismatchedLayers: layerMismatch,
    });
    const resultMessage = resultReadback.featureCount > 0 ? tr("research.msg.highlighted", { count: resultReadback.featureCount }) : patch?.results === null ? tr("research.msg.resultsCleared") : null;
    setMessage(matches ? `r${revision} ${resultMessage ?? tr("research.msg.synced")}` : layerPlan.rejected.length ? tr("research.msg.skippedLayers", { layers: layerPlan.rejected.join(tr("researchResult.sep.comma")) }) : tr("research.msg.conflict"));
    setActivity({ phase: matches ? "ready" : "error", title: matches ? resultMessage ? tr("research.msg.presentedTitle") : tr("research.msg.mapUpdatedTitle") : !cameraReady && !followingRef.current ? tr("research.msg.keptViewTitle") : tr("research.msg.notFinishedTitle"), detail: matches && resultMessage ? resultMessage : !cameraReady && !followingRef.current ? tr("research.msg.followPausedDetail") : undefined });
    if (expiredResults) {
      setMessage(tr("research.msg.expiredMessage"));
      setActivity({ phase: "complete", title: tr("research.msg.expiredTitle"), detail: tr("research.msg.expiredDetail", { count: expiredResults }) });
    }
    return matches ? "ready" : "error";
  }, []);
  /** D4: render() plus the reason a thrown render error ends up in map_context.sceneFailure. */
  const renderReportingFailure = useCallback(async (requestedScene: Scene, revision: number, patch?: Partial<Scene>): Promise<"ready" | "error"> => {
    try { return await render(requestedScene, revision, patch); }
    catch (error) { sceneFailureRef.current = sceneFailureFromError(revision, error); throw error; }
  }, [render]);
  const connect = useCallback((context: BridgeConnectionContext | null) => {
    setEvidence([]);
    setReviewSession(context?.studyId ?? "");
    connectionRef.current = context; expiredWarehouseIds.current = new Set(); clearOwnerLiveSnapshots();
    controller.current?.stop(); responder.current?.stop(); analysis.current?.clear(); clearAnalysisPresentation(false); analysis.current = context ? new ResearchAnalysisSession(() => latest.current.locked) : null; networkProvider.current = context ? new ValhallaNetworkProvider({ requester: (operation, args) => context.client.networkProvider(context.studyId, context.tabId, operation, args) }) : null; locationLookup.current?.abort("SESSION_REVOKED"); locationLookup.current = null; ++generation.current; ++connectionEpoch.current; previous.current = null; sidePanelCollapsedRef.current = false; setActivity(null);
    if (latest.current.map) cancelResearchMotion(latest.current.map);
    controller.current = context ? new StudyController(context, renderReportingFailure, () => { setMessage(tr("research.msg.actionFailedMessage")); setActivity({ phase: "error", title: tr("research.msg.actionFailedTitle"), detail: tr("research.msg.actionFailedDetail") }); }) : null;
    responder.current = context ? new QueryResponder(context, async (request: BrowserQuery) => {
      const epoch = connectionEpoch.current;
      if (!EXPLORATION_OPERATIONS.has(request.operation)) throw new Error("MAP_EXPLORATION_OPERATION_UNSUPPORTED");
      // PF-7: statistics-recipe datasets register after their lazily imported details load (loadingRegistry task).
      await ensureStatisticsResearchDatasets();
      // B1 P5a：圖層查詢要涵蓋全部國家包（掛上時已開始載，這裡等它完成；失敗就照已載入的回答）
      await loadAllPacks().catch(() => undefined);
      const current = latest.current;
      const visible = current.bridge.getVisibleLayerKeys();
      const discoveryContext = { locked: current.locked, visible: new Set(visible) };
      let result: Record<string, unknown>;
      switch (request.operation) {
        case "describe_layer_statistics":
        case "summarize_layer": {
          const layerKey = String(request.args.layerKey ?? "");
          if (current.locked.has(layerKey === "policeStations" ? "policeStation" : layerKey)) throw new Error("LAYER_LOCKED");
          try {
            result = request.operation === "describe_layer_statistics" ? await describeLayerStatistics({ layerKey }) : await summarizeLayer(request.args as unknown as LayerSummaryInput);
          } catch (error) {
            if (!(error instanceof Error) || error.message !== "LAYER_STATISTICS_UNSUPPORTED") throw error;
            result = request.operation === "describe_layer_statistics"
              ? await describeDatasetLayerStatistics(layerKey, current.locked)
              : await summarizeDatasetLayer(request.args as unknown as LayerSummaryInput, current.locked);
          }
          break;
        }
        // ADR-0028 B 軌：站主限定即時圖層由本分頁以站主 session 代取（非站主回 OWNER_ONLY，不降級 anon）
        case "read_owner_live": result = await readOwnerLiveRows(request.args, { locked: () => latest.current.locked }); break;
        case "list_layer_capabilities": result = listLayerCapabilities(request.args, current.locked); break;
        case "search_layer_records": {
          const layerKey = String(request.args.layerKey ?? "");
          if (current.locked.has(layerKey === "policeStations" ? "policeStation" : layerKey)) throw new Error("LAYER_LOCKED");
          result = await searchLayerRecords(request.args as unknown as LayerRecordSearchInput);
          break;
        }
        case "time_context":
          if (!current.timeline) throw new Error("TIMELINE_UNAVAILABLE");
          result = current.timeline.getContext(); break;
        case "map_context": {
          // Same P3 window as render(): a query right after load or reload waits for the map (bounded, under the 25 s query deadline).
          const contextStarted = Date.now();
          const liveMap = await waitForValue(() => latest.current.map && isStyleReady(latest.current.map) ? latest.current.map : null, () => epoch === connectionEpoch.current, MAP_CONTEXT_WAIT_MS);
          if (!liveMap) throw new Error("MAP_NOT_READY");
          const live = latest.current;
          const liveVisible = live.bridge.getVisibleLayerKeys();
          // Custom-drawn layers report data_not_loaded until their fetch lands; re-poll (250 ms, <= 6 s, within the total budget) so one read can return real numbers.
          const summaryBudget = Math.max(0, Math.min(SUMMARY_WAIT_CAP, MAP_CONTEXT_TOTAL_BUDGET_MS - (Date.now() - contextStarted)));
          const labelFor = (key: string) => live.labels[key] ?? key;
          // 兩國並排：最上層＝左圖（右國圖層畫在右圖，不列進左圖摘要）；右圖另算一份放進 compare.right（G2-3）
          const rightMap = liveRightMap();
          const rightReadable = rightMap && isStyleReady(rightMap) ? rightMap : null;
          const rightKeys = rightReadable ? liveVisible.filter(key => shownOnRight(key, true)) : [];
          const [visibleSummary, rightSummary] = await Promise.all([
            summarizeWhenLoaded(
              () => summarizeVisibleLayers(liveMap as unknown as VisibleSummaryMap, liveVisible.filter(key => shownOnLeft(key, true)), { labelFor }),
              summaryBudget, undefined, () => epoch === connectionEpoch.current,
            ),
            rightReadable ? summarizeWhenLoaded(
              () => summarizeVisibleLayers(rightReadable as unknown as VisibleSummaryMap, rightKeys, { labelFor }),
              summaryBudget, undefined, () => epoch === connectionEpoch.current,
            ) : Promise.resolve(null),
          ]);
          let rightReading: RightMapReading | null = null;
          if (rightReadable && rightSummary) {
            const center = rightReadable.getCenter();
            rightReading = {
              camera: { center: [center.lng, center.lat], zoom: rightReadable.getZoom() },
              bounds: viewportBounds(rightReadable as unknown as VisibleSummaryMap),
              visibleLayerKeys: rightKeys.slice(0, 100),
              visibleSummary: rightSummary,
              resultPresentation: readAnalysisResultPresentation(rightReadable, rightPresentedRef.current, rightCollectionRef.current),
            };
          }
          const compare = compareContext(compareStore.getSnapshot(), rightReading);
          // tilesSettled=false: sources/tiles still loading (or an animated layer keeps reloading); camera/layers below are still authoritative.
          // country: the panel's current country subject ("TW"/"JP"/"FR"), not derived from the camera centre.
          result = { observedAt: new Date().toISOString(), country: countryStore.getSnapshot(), tilesSettled: liveMap.isStyleLoaded(), camera: live.bridge.getCamera(), viewport: resolveViewportContext(liveMap), time: live.timeline?.getContext() ?? null, following: followingRef.current, selection: live.selection ?? null, selectionSource: live.selection ? "feature" : null, visibleLayerKeys: liveVisible.slice(0, 100), totalVisible: liveVisible.length, truncated: liveVisible.length > 100, loading: loadingRegistry.snapshot().slice(0, 20).map(task => task.label), totalLoading: loadingRegistry.snapshot().length, loadingTruncated: loadingRegistry.snapshot().length > 20, dataReadiness: "not_inferred_from_visibility", resultPresentation: readAnalysisResultPresentation(liveMap, presentedAnalysisRef.current, resultCollectionRef.current),
            framingCheck: readFramingCheck(liveMap),
            // D4: the last scene command's failure reason (null once a later command succeeded).
            sceneFailure: sceneFailureRef.current,
            // AG-1: rendered-viewport digest; counts drawn features only (SPEC-prod-connect §2.7).
            bounds: viewportBounds(liveMap as unknown as VisibleSummaryMap), visibleSummary,
            // G2-3：並排時右圖的鏡頭、範圍、摘要與結果；不在並排也回 mode，讓 MCP 知道這個網頁支援 side 指令
            compare,
            // B2: statistics small multiples (多年份並排); always present on pages that take compare/small-multiples commands.
            smallMultiples: (() => { const key = statisticsSmallMultiplesStore.get(); return key ? { layerKey: key, layerLabel: labelFor(key), years: [...(statisticsSmallMultiplesStore.getYears() ?? [])] } : null; })() };
          break;
        }
        case "search_layers": result = discoverLayers(String(request.args.query ?? ""), Number(request.args.offset ?? 0), Number(request.args.limit ?? 20), discoveryContext); break;
        case "search_datasets": result = searchDatasets(String(request.args.query ?? ""), Number(request.args.offset ?? 0), Number(request.args.limit ?? 20), current.locked); break;
        case "describe_dataset": {
          const datasetId = String(request.args.datasetId ?? "");
          await ensureDataset(datasetId, current.locked);
          result = describeDataset(datasetId, current.locked) as unknown as Record<string, unknown>;
          break;
        }
        case "query_records": {
          const input = request.args as unknown as QueryRecordsInput;
          if (!analysis.current) throw new Error("ANALYSIS_SESSION_UNAVAILABLE");
          result = await analysis.current.queryRecords(input);
          break;
        }
        case "plan_data_access": {
          if (!analysis.current) throw new Error("ANALYSIS_SESSION_UNAVAILABLE");
          result = await analysis.current.planDataAccess(request.args as unknown as Parameters<ResearchAnalysisSession["planDataAccess"]>[0]);
          break;
        }
        case "materialize_data": {
          if (!analysis.current) throw new Error("ANALYSIS_SESSION_UNAVAILABLE");
          result = await analysis.current.materializeData(request.args.planId);
          break;
        }
        case "import_warehouse_result": {
          if (!analysis.current) throw new Error("ANALYSIS_SESSION_UNAVAILABLE");
          result = await analysis.current.importWarehouseResult(request.args, id => context.client.fetchResult(context.studyId, context.tabId, id));
          break;
        }
        case "analysis_card_draft": {
          // Draft only: the browser shows a preview; publishing needs the user's own click (拍板 8).
          const parsed = parseAnalysisCardDraft(request.args);
          if (!parsed.ok) throw new Error(parsed.error);
          setCardDraft(parsed.draft);
          result = { accepted: true, draftId: parsed.draft.draftId };
          break;
        }
        case "describe_layer": {
          const layer = describeLayer(String(request.args.layerKey ?? ""), discoveryContext);
          if (!layer) throw new Error("LAYER_NOT_FOUND");
          result = layer as unknown as Record<string, unknown>;
          break;
        }
        case "layer_details": result = await describeLayers(request.args.layerKeys as string[], discoveryContext); break;
        case "layer_controls": result = describeLayerControls(String(request.args.layerKey ?? ""), current.locked); break;
        case "geocode_address": {
          const lookup = new AbortController();
          locationLookup.current = lookup;
          try { result = { ...await resolveOfflineLocation(String(request.args.query ?? ""), lookup.signal) }; }
          finally { if (locationLookup.current === lookup) locationLookup.current = null; }
          break;
        }
        case "route_distance": {
          if (!networkProvider.current) throw new Error("NETWORK_PROVIDER_UNAVAILABLE");
          result = await networkProvider.current.routeDistance(request.args) as unknown as Record<string, unknown>;
          break;
        }
        case "walking_isochrone": {
          if (!networkProvider.current) throw new Error("NETWORK_PROVIDER_UNAVAILABLE");
          const outcome = await networkProvider.current.walkingIsochrone(request.args);
          // 撤銷／換 session 期間回來的舊結果不得寫進新的 analysis session。
          if (epoch !== connectionEpoch.current) throw new Error("SESSION_REVOKED");
          if (outcome.status === "READY" && "contours" in outcome) {
            if (!analysis.current) throw new Error("ANALYSIS_SESSION_UNAVAILABLE");
            result = analysis.current.storeWalkingIsochrone(outcome);
          } else result = outcome as unknown as Record<string, unknown>;
          break;
        }
        case "find_places": result = findPlaces(String(request.args.query ?? ""), Number(request.args.limit ?? 10)); break;
        default: {
          if (!analysis.current || !ANALYSIS_OPERATIONS.has(request.operation as AnalysisQueryOperation)) throw new Error("MAP_EXPLORATION_OPERATION_UNSUPPORTED");
          result = request.operation === "spatial_query" && ["line_buffer", "surface_intersection", "measure_geometry"].includes(String(request.args.predicate))
            ? await analysis.current.executeGeometry(request.args)
            : analysis.current.execute(request.operation as AnalysisQueryOperation, request.args);
        }
      }
      if (epoch !== connectionEpoch.current) throw new Error("SESSION_REVOKED");
      if (result && ["query_records", "spatial_query", "aggregate_by_area", "compare_regions", "create_analysis_scope", "route_distance", "walking_isochrone"].includes(request.operation)) {
        const evidenceItem = researchEvidence(request.operation, request.args, result);
        setEvidence(items => [evidenceItem, ...items].slice(0, 6));
        result = { ...result, researchScope: { operation: evidenceItem.operation, scope: evidenceItem.scope, sources: evidenceItem.sources } };
      }
      return result!;
    }, () => { setMessage(tr("research.msg.readFailedMessage")); setActivity({ phase: "error", title: tr("research.msg.readFailedTitle"), detail: tr("research.msg.readFailedDetail") }); }, event => {
      const next = activityForOperation(event.request.operation, event.request.args);
      if (!EXPLORATION_OPERATIONS.has(event.request.operation) || !next) return;
      if (event.phase === "started") { setActivity(next); return; }
      if (!event.result?.ok) { setActivity({ phase: "error", title: tr("research.msg.stepFailedTitle"), detail: analysisErrorMessage(event.result && !event.result.ok ? event.result.error : "UNKNOWN") }); return; }
      setActivity(completedActivityForOperation(event.request.operation, event.result.data));
    }, health => {
      const messages = {
        retrying: { phase: "complete" as const, title: tr("research.msg.retryingTitle"), detail: tr("research.msg.retryingDetail") },
        offline: { phase: "error" as const, title: tr("research.msg.offlineTitle"), detail: tr("research.msg.offlineDetail") },
        recovered: { phase: "ready" as const, title: tr("research.msg.recoveredTitle"), detail: tr("research.msg.recoveredDetail") },
        paused: { phase: "complete" as const, title: tr("research.msg.pausedTitle"), detail: tr("research.msg.pausedHealthDetail") },
        auth: { phase: "error" as const, title: tr("research.msg.authTitle"), detail: tr("research.msg.authDetail") },
        cancelled: { phase: "complete" as const, title: tr("research.msg.cancelledTitle"), detail: tr("research.msg.cancelledDetail") },
      };
      setMessage(health.state === "recovered" ? tr("research.msg.recoveredMessage") : tr("research.msg.withCode", { title: messages[health.state].title, code: health.code }));
      setActivity(messages[health.state]);
    }) : null;
  }, [clearAnalysisPresentation, renderReportingFailure]);
  const disconnect = useCallback(() => { setEvidence([]); setCardDraft(null); connect(null); }, [connect]);
  const receive = useCallback((state: StudyState) => { if (state.paused) setActivity({ phase: "complete", title: tr("research.msg.pausedTitle"), detail: tr("research.msg.pausedDetail") }); controller.current?.receive(state); }, []);
  const changeFollowing = (value: boolean) => {
    followingRef.current = value; setFollowing(value);
    if (!value && latest.current.map) {
      ++generation.current; cancelResearchMotion(latest.current.map);
      const scene = capture(); previous.current = scene; controller.current?.manual(scene);
    }
  };
  useEffect(() => {
    const manual = () => {
      if (applying.current) return;
      ++generation.current;
      if (!controller.current) return;
      const scene = capture(); previous.current = scene;
      controller.current.manual(scene);
    };
    const unsubscribe = layerVisibilityStore.subscribe(manual);
    const unsubscribeParams = layerParamsStore.subscribe(manual);
    const map = props.map;
    const started = (event: { originalEvent?: unknown }) => {
      if (!event.originalEvent || !controller.current) return;
      // A gesture interrupts only the movement currently in flight. Keep the
      // user's follow preference so the next explicit Agent command can move
      // the map again without requiring another checkbox click.
      ++generation.current;
      controller.current?.beginManual();
      if (map) cancelResearchMotion(map);
      setActivity({ phase: "complete", title: tr("research.msg.viewKeptTitle"), detail: followingRef.current ? tr("research.msg.viewKeptFollowing") : tr("research.msg.viewKeptNotFollowing") });
    };
    const moved = (event: { originalEvent?: unknown }) => { if (event.originalEvent) manual(); };
    map?.on("movestart", started); map?.on("moveend", moved);
    return () => { unsubscribe(); unsubscribeParams(); map?.off("movestart", started); map?.off("moveend", moved); if (map) cancelResearchMotion(map); };
  }, [props.map]);
  // G2-3: right-map lifecycle. The right map is rebuilt when its country changes and destroyed when
  // side-by-side closes; its results are re-installed on a basemap switch (style.load wipes them) and
  // kept only while the right country stays the same. A user-side change is reported back as a manual
  // scene (only once the gateway carries `right`; never in the middle of an Agent command).
  useEffect(() => {
    let attached: MapboxMap | null = null;
    const reinstall = () => {
      const map = attached;
      if (!map || !isStyleReady(map)) return;
      try { installRightResults(map, rightCollectionRef.current); } catch { installRightResults(map, null); }
    };
    const sync = () => {
      const map = liveRightMap();
      if (map === attached) return;
      attached?.off("style.load", reinstall);
      attached = map;
      const stored = previous.current?.right;
      const keep = map && stored?.results && stored.country === compareStore.getSnapshot().rightCountry ? stored.results : null;
      rightCollectionRef.current = keep; setRightCollection(keep);
      rightPresentedRef.current = []; setRightPresented([]);
      if (map) { map.on("style.load", reinstall); if (keep) reinstall(); }
      if (applying.current || !controller.current || !previous.current || !("right" in previous.current)) return;
      ++generation.current;
      const scene = capture(); previous.current = scene; controller.current.manual(scene);
    };
    sync();
    const offMap = compareRightMap.subscribe(sync);
    const offStore = compareStore.subscribe(sync);
    return () => { offMap(); offStore(); attached?.off("style.load", reinstall); };
  }, [capture]);
  // P3: a scene whose render gave up before the map was prepared is rendered again once it is.
  useEffect(() => { if (props.map) controller.current?.represent(); }, [props.map]);
  useEffect(() => {
    const map = props.map;
    if (!map) return;
    // I1 hover: mouse-only (touch gets neither tip nor hover outline); imperative so a mousemove
    // never re-renders this panel. Install/redraw already drops the feature-state highlight.
    const hoverTip = supportsAnalysisHover() ? createAnalysisHoverTip(map.getContainer()) : null;
    const endHover = () => { hoverTip?.hide(); clearAnalysisHover(map); };
    // T2 A2: hover resolves a rendered feature's row from the session store by resultId + _fid,
    // never from the Mapbox-queried feature's own properties — a GeoJSON source's array-valued
    // properties are not reliably read back through queryRenderedFeatures, unlike the scalar
    // properties hover/click already rely on (see analysisResultOverlay.ts propertiesFor).
    const hover = (event: MapMouseEvent) => {
      if (!hoverTip) return;
      const layers = analysisResultHoverLayerIds(map, presentedAnalysisRef.current.length);
      const feature = layers.length ? map.queryRenderedFeatures(event.point, { layers }).find(candidate => analysisFeatureTarget(candidate)) : undefined;
      const target = feature ? analysisFeatureTarget(feature) : null;
      if (!feature || !target) { endHover(); return; }
      setAnalysisHover(map, target);
      const slotIndex = analysisResultSlotIndex(target.source);
      const presented = slotIndex !== null ? presentedAnalysisRef.current[slotIndex] : undefined;
      const style = presented?.resultStyle;
      const row = presented && style && style.kind === "choropleth" && isTimedChoropleth(style)
        ? availableResultRowsRef.current.find(result => result.resultId === presented.resultId)?.rows[target.id] as Record<string, unknown> | undefined
        : undefined;
      if (presented && style && style.kind === "choropleth" && isTimedChoropleth(style) && row) {
        const playback = getAnalysisPlaybackState(presented.resultId);
        const fact = warehouseChoroplethPeriodFact(style, row, playback?.index ?? style.periods.length - 1);
        hoverTip.show(event.point, { name: researchResultPopupTitle(feature.properties ?? {}), value: `${fact.period}：${fact.value}` }, latest.current.isDarkTheme === false);
        return;
      }
      hoverTip.show(event.point, analysisHoverLabel(feature.properties ?? {}), latest.current.isDarkTheme === false);
    };
    const redraw = () => {
      endHover();
      if (!isStyleReady(map)) return;
      const resultIds = visibleResultIds(previous.current?.results);
      const allResultIds = previous.current?.results?.items.map(item => item.resultId) ?? [];
      // Series-kind analysis results (read_series/compare_series, geometry "none") are analysis-only
      // cards, never map layers — and presentable() throws RESULT_NOT_MAP_ELIGIBLE for the *whole*
      // batch if even one id lacks map-eligible geometry. Keep them out of this batch so one such
      // result never blanks every spatial result; they get their own TrendLine card below instead
      // (spec P3=W3, docs/features/viz-library/DECISIONS.md §6).
      const mapResultIds = analysis.current ? allResultIds.filter(resultId => analysis.current!.mapEligible(resultId)) : [];
      if (mapResultIds.length && analysis.current && mapResultIds.every(resultId => analysis.current!.hasResult(resultId))) {
        // Read fresh via the ref (not a dep of this effect) so a style/basemap switch — which is
        // exactly what triggers "style.load" below — recolours with the *new* theme, not a stale one.
        const theme = vizThemeForBasemap(latest.current.isDarkTheme);
        const visibleIds = new Set(resultIds);
        const available = analysis.current.presentable(mapResultIds);
        const installed = installAnalysisResults(map, available.filter(result => visibleIds.has(result.resultId)), analysisOpacityRef.current, theme, { outlineOnly: analysisOutlineOnlyRef.current });
        presentedAnalysisRef.current = installed; setPresentedAnalysis(installed);
        availableResultRowsRef.current = available;
        setReviewSlices(studySlices(available));
        syncPlaybackForResults(installed);
        applyAnalysisSelection();
        setAvailableAnalysis(describeAnalysisResults(available, theme));
      } else {
        removeAnalysisResults(map);
        presentedAnalysisRef.current = []; setPresentedAnalysis([]);
        availableResultRowsRef.current = []; setReviewSlices([]);
        syncPlaybackForResults([]);
        setAvailableAnalysis([]);
      }
    };
    // P3=W3: a clicked feature's own recent-periods trend (only for a timed choropleth; every other
    // result's popup shows no trend). Resolves the row the same way `hover` does — by resultId+_fid
    // from the session store, not from the queried feature's own properties.
    const trendFor = (resultId: string, properties: Record<string, unknown>): AnalysisResultPanelTrend | null => {
      const fid = properties[FEATURE_ID_PROPERTY];
      if (typeof fid !== "number") return null;
      const style = presentedAnalysisRef.current.find(result => result.resultId === resultId)?.resultStyle;
      if (!style || style.kind !== "choropleth" || !isTimedChoropleth(style)) return null;
      const row = availableResultRowsRef.current.find(result => result.resultId === resultId)?.rows[fid] as Record<string, unknown> | undefined;
      const series = row?.[style.seriesProperty];
      if (!Array.isArray(series)) return null;
      const playback = getAnalysisPlaybackState(resultId);
      const points = style.periods.map((period, index) => {
        const value = series[index];
        return { label: shortTaipeiDateLabel(period), value: typeof value === "number" && Number.isFinite(value) ? value : null };
      });
      return { points, caption: tr("research.panel.trendCaption", { count: style.periods.length }), markerIndex: playback?.index ?? style.periods.length - 1 };
    };
    // The docked popup's value comes from the feature's latest-period styleFactValue; for a timed
    // choropleth re-derive it from the row at the *current* playback period so it matches the map.
    const timedStyleFor = (properties: Record<string, unknown>) => {
      const resultId = properties.resultId;
      const style = typeof resultId === "string" ? presentedAnalysisRef.current.find(result => result.resultId === resultId)?.resultStyle : undefined;
      return style && style.kind === "choropleth" && isTimedChoropleth(style) ? { resultId: resultId as string, style } : null;
    };
    const periodSyncedFeature = <T extends { properties?: Record<string, unknown> | null }>(feature: T): T => {
      const properties = feature.properties ?? {};
      const timed = timedStyleFor(properties);
      const fid = properties[FEATURE_ID_PROPERTY];
      if (!timed || typeof fid !== "number") return feature;
      const row = availableResultRowsRef.current.find(result => result.resultId === timed.resultId)?.rows[fid] as Record<string, unknown> | undefined;
      if (!row) return feature;
      const fact = warehouseChoroplethPeriodFact(timed.style, row, getAnalysisPlaybackState(timed.resultId)?.index ?? timed.style.periods.length - 1);
      return { ...feature, properties: { ...properties, styleFactLabel: fact.label, styleFactValue: fact.value } };
    };
    const click = (event: MapMouseEvent) => {
      const layers = analysisResultInteractiveLayerIds(map, presentedAnalysisRef.current.length);
      const overlaps = researchResultPopupOverlaps(layers.length ? map.queryRenderedFeatures(event.point, { layers }) : []);
      // No hit: the App's own map click handler owns clearing or replacing the docked panel.
      if (!overlaps.features.length) return;
      analysisSelectionRef.current = overlaps.features.map(feature => analysisSelectionOf(feature)).filter((selection): selection is AnalysisSelection => selection !== null);
      const hit = analysisSelectionRef.current[0];
      setFocusedRow(hit ?? null);
      if (hit) {
        const row = availableResultRowsRef.current.find(r => r.resultId === hit.resultId)?.rows[hit.fid];
        if (row?.study_kind === "school-nearby-v1" && typeof row.name === "string") setReviewArea(row.name);
      }
      applyAnalysisSelection();
      // Registered after useMapInteraction's click listener (map is only passed once prepared),
      // so within one batched click this panel wins over its synchronous "blank click" clear.
      const build = () => researchResultPanelProperties(
        { ...overlaps, features: overlaps.features.map(periodSyncedFeature) },
        resultId => presentedAnalysisRef.current.find(result => result.resultId === resultId),
        datasetId => {
          try { return describeDataset(datasetId, latest.current.locked).label; }
          catch (error) {
            // warehouse:<id> 不在前端 descriptor：以匯入 lineage 的上游資料集名稱代替。
            const sources = presentedAnalysisRef.current.find(result => result.datasetId === datasetId)?.sourceDatasets;
            const label = warehouseDatasetsSourceLabel(sources, id => describedLabelOrManifest(id));
            if (label) return label;
            throw error;
          }
        },
        trendFor,
      );
      // 開著的 popup 要跟著播放／拖曳更新（markerIndex 與目前期別的值）；只有含 timed choropleth 的 popup 需要。
      openPanelRef.current = overlaps.features.some(feature => timedStyleFor(feature.properties ?? {})) ? { rebuild: build } : null;
      latest.current.onAnalysisResultFeature?.(build());
    };
    let cancelStyleRestore: (() => void) | null = null;
    const redrawAfterStyleLoad = () => {
      redraw();
      // MapView rebuilds its own overlays in the same style cycle. Check again
      // once that work has settled, but only reinstall if the transient result
      // layers really did not survive; do not issue a new analysis query.
      cancelStyleRestore?.();
      cancelStyleRestore = scheduleAnalysisResultStyleRestore(map, redraw, () => {
        const presentation = readAnalysisResultPresentation(map, presentedAnalysisRef.current, resultCollectionRef.current);
        return presentation.sourcesReady && presentation.layersReady;
      });
    };
    redrawRef.current = redraw;
    redraw(); map.on("style.load", redrawAfterStyleLoad); map.on("click", click);
    if (hoverTip) { map.on("mousemove", hover); map.on("mouseout", endHover); map.on("movestart", endHover); }
    return () => {
      cancelStyleRestore?.(); map.off("style.load", redrawAfterStyleLoad); map.off("click", click);
      if (hoverTip) { map.off("mousemove", hover); map.off("mouseout", endHover); map.off("movestart", endHover); endHover(); hoverTip.destroy(); }
      redrawRef.current = null;
      openPanelRef.current = null;
      latest.current.onAnalysisResultFeature?.(null); removeAnalysisResults(map);
      clearAnalysisPlayback();
    };
  }, [props.map]);
  // T2 A2: subscribes to the playback store so a tick/scrub (analysisPlaybackStore.ts) re-renders
  // this panel — both to re-paint the map (the effect below) and to republish the legend's playback
  // bar (index/playing) live.
  // F142: 圖例與 styleFact 在 installAnalysisResults 時才依當下語系翻譯；切語系後重裝一次，不等下次結果。
  const redrawRef = useRef<(() => void) | null>(null);
  const localeSeen = useRef(i18n.active);
  useEffect(() => {
    if (localeSeen.current === i18n.active) return;
    localeSeen.current = i18n.active;
    redrawRef.current?.();
  }, [i18n.active]);
  const playbackVersion = useSyncExternalStore(subscribeAnalysisPlayback, getAnalysisPlaybackVersion, getAnalysisPlaybackVersion);
  // F118: keep an open timed-choropleth popup in step with the playback (tick/scrub).
  useEffect(() => {
    if (props.analysisResultSelected && openPanelRef.current) latest.current.onAnalysisResultFeature?.(openPanelRef.current.rebuild());
  }, [playbackVersion, props.analysisResultSelected]);
  // T2 A2: re-paints every installed timed choropleth to its own stored period on every tick/scrub,
  // and again whenever a fresh install (Agent command, basemap switch) lands — so a scrubbed period
  // survives `style.load`'s source/layer rebuild (spec: "切換底圖...後保留目前期別").
  useEffect(() => {
    const map = props.map;
    if (!map) return;
    const theme = vizThemeForBasemap(props.isDarkTheme);
    const outlineOnly = new Set(analysisOutlineOnlyRef.current);
    for (const result of presentedAnalysis) {
      const style = result.resultStyle;
      if (!style || style.kind !== "choropleth" || !isTimedChoropleth(style)) continue;
      const state = getAnalysisPlaybackState(result.resultId);
      const periodIndex = state?.index ?? style.periods.length - 1;
      setAnalysisResultPeriod(map, presentedAnalysis, result.resultId, periodIndex, theme, outlineOnly.has(result.resultId));
    }
    // playbackVersion is read only inside the loop (via getAnalysisPlaybackState); it is the actual
    // trigger for a tick/scrub, so it must stay a dep even though it is not referenced by name above.
  }, [playbackVersion, presentedAnalysis, props.map, props.isDarkTheme]);
  // T2 A2: one entry's own play/pause/scrub bundle for the legend bar (AnalysisLegendSection),
  // resolved fresh from the store at publish time — see analysisLegendEntries' playbackFor param.
  const analysisPlaybackFor = useCallback((resultId: string): AnalysisLegendPlayback | undefined => {
    const style = presentedAnalysisRef.current.find(result => result.resultId === resultId)?.resultStyle;
    if (!style || style.kind !== "choropleth" || !isTimedChoropleth(style)) return undefined;
    const length = style.periods.length;
    const state = getAnalysisPlaybackState(resultId) ?? { index: Math.max(0, length - 1), playing: false };
    return {
      periods: style.periods, periodUnit: style.periodUnit, index: state.index, playing: state.playing,
      onToggle: () => toggleAnalysisPlayback(resultId, length),
      onScrub: (index: number) => scrubAnalysisPlayback(resultId, index, length),
    };
  }, []);
  // G1/G2: the analysis legend lives in the 「圖例」 panel (top group); compact while the docked panel is open.
  useEffect(() => {
    publishAnalysisLegend({
      // Source line = the dataset descriptor's name (not the result title, which is often the same text).
      // G2-3: results on the side-by-side right map follow the left ones (same legend panel).
      entries: analysisLegendEntries([...presentedAnalysis, ...rightPresented], (datasetId, _displayLabel, sourceDatasets) => {
        const label = researchResultDatasetLabel(datasetId, null, id => describeDataset(id, latest.current.locked).label);
        if (label !== UNNAMED_DATASET_LABEL) return label;
        // warehouse:<id> 不在前端 descriptor：改用匯入 lineage 的上游資料集，解析不出名稱的不顯示。
        return warehouseDatasetsSourceLabel(sourceDatasets, id => describedLabelOrManifest(id)) ?? null;
      }, analysisPlaybackFor, availableAnalysis),
      compact: !!props.analysisResultSelected,
    });
    // playbackVersion: republishes on every tick/scrub so the bar's index/playing stay live.
  }, [presentedAnalysis, rightPresented, availableAnalysis, props.analysisResultSelected, playbackVersion, analysisPlaybackFor]);
  useEffect(() => () => publishAnalysisLegend({ entries: [], compact: false }), []);
  // I2: closing the docked panel, or selecting another layer's feature, restores every result.
  useEffect(() => {
    if (props.analysisResultSelected) return;
    if (keepSelectionOnPanelCloseRef.current) { keepSelectionOnPanelCloseRef.current = false; return; }
    if (!analysisSelectionRef.current.length) return;
    analysisSelectionRef.current = []; setFocusedRow(null);
    applyAnalysisSelection();
  }, [props.analysisResultSelected, applyAnalysisSelection]);
  useEffect(() => {
    const resultIds = [...(resultCollection?.items ?? []), ...(rightCollection?.items ?? [])].map(item => item.resultId);
    if (!resultIds.length) return;
    const timer = window.setInterval(() => {
      if (!analysis.current || resultIds.some(resultId => !analysis.current!.hasAccessibleResult(resultId))) {
        clearAnalysisPresentation(true);
        setMessage(tr("research.msg.expiredOverlay"));
        setActivity({ phase: "complete", title: tr("research.msg.expiredClearedTitle"), detail: tr("research.msg.expiredClearedDetail") });
      }
    }, 1_000);
    return () => window.clearInterval(timer);
  }, [clearAnalysisPresentation, resultCollection, rightCollection, setActivity]);
  useEffect(() => () => { controller.current?.stop(); responder.current?.stop(); locationLookup.current?.abort("SESSION_REVOKED"); locationLookup.current = null; latest.current.onAnalysisResultFeature?.(null); if (latest.current.map) removeAnalysisResults(latest.current.map); ++generation.current; ++connectionEpoch.current; }, []);
  const visibleStudy = reviewSlices.filter(s => presentedAnalysis.some(r => r.resultId === s.id));
  const study = visibleStudy.length === 1 ? visibleStudy[0] : null;
  const focusRow = async (resultId: string, index: number) => {
    const map = props.map;
    const row = availableResultRowsRef.current.find(r => r.resultId === resultId)?.rows[index];
    if (!map || !row || !analysis.current?.hasAccessibleResult(resultId)) return;
    const bounds = rowBounds(row);
    if (!bounds) return;
    if (row.study_kind === "school-nearby-v1" && typeof row.name === "string") setReviewArea(row.name);
    const selection = { resultId, fid: index };
    // 地圖點選開啟的停靠面板仍是舊縣市的值：換焦點時關掉它與其播放回呼，避免顯示過期內容。
    openPanelRef.current = null;
    keepSelectionOnPanelCloseRef.current = !!props.analysisResultSelected;
    if (props.analysisResultSelected) latest.current.onAnalysisResultFeature?.(null);
    setFocusedRow(selection);
    if (presentedAnalysisRef.current.some(r => r.resultId === resultId)) {
      analysisSelectionRef.current = [selection];
      applyAnalysisSelection();
    }
    try {
      const [west,south,east,north] = bounds;
      if (west === east || south === north) map.flyTo({ center: [west,south], zoom: Math.min(16, Math.max(13, map.getZoom())) });
      else {
        const framing = { bounds, padding: 42, maxZoom: 16 };
        const moved = await moveResearchCamera(map, resolveViewportCamera(map, framing));
        if (!moved || !analysisSelectionRef.current.includes(selection) || latest.current.map !== map) return;
        const correction = refineViewportCamera(map, framing);
        if (correction) await moveResearchCamera(map, correction);
      }
    } catch { setMessage(tr("research.review.unavailable")); }
  };
  const focusStudy = (id: string, index: number) => {
    if (presentedAnalysisRef.current.some(r => r.resultId === id)) { pendingFocusRef.current = null; void focusRow(id, index); }
    else pendingFocusRef.current = { resultId: id, index };
  };
  const switchStudyTo = (id: string) => {
    requestedStudyRef.current = id;
    if (pendingFocusRef.current && pendingFocusRef.current.resultId !== id) pendingFocusRef.current = null;
    updateResultCollection(collection => switchStudy(collection, reviewSlices, id));
  };
  useEffect(() => {
    const action = resolvePendingFocus(pendingFocusRef.current, presentedAnalysis.map(r => r.resultId), requestedStudyRef.current);
    if (action === "drop") pendingFocusRef.current = null;
    if (action !== "apply") return;
    const pending = pendingFocusRef.current!; pendingFocusRef.current = null;
    void focusRow(pending.resultId, pending.index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presentedAnalysis]);
  const panelOpen = props.embedded || open;
  const showToggle = props.showToggle ?? !props.embedded;
  return <div hidden={props.uiHidden} className={`main-map-agent${props.embedded ? " main-map-agent--embedded" : ""}${showToggle ? "" : " main-map-agent--persistent"}${props.isDarkTheme === false ? " main-map-agent--light" : ""}`}>
    {props.map && createPortal(<div className={`research-activity-position${props.isDarkTheme === false ? " research-activity-position--light" : ""}`} style={activityCardVisible(activity, props.uiHidden) ? undefined : { display: "none" }}><ResearchActivity activity={activity} history={activityHistory.slice(1)} compactWhenIdle={!!resultCollection?.items.length || !!rightCollection?.items.length} /></div>, props.map.getContainer())}
    {showToggle && <button className="main-map-agent-toggle" onClick={() => setOpen(value => !value)} aria-expanded={open}>{t("research.panel.toggle")}</button>}
    <div className="main-map-agent-panel" data-viewport-occluder="research-agent" hidden={!panelOpen}>
      {!props.embedded && <PanelHeader className="main-map-agent-heading" eyebrow={t("research.panel.eyebrow")} title={t("research.panel.title")} onClose={() => setOpen(false)} borderColor="var(--agent-border)" mutedColor="var(--agent-muted)" textColor="var(--agent-text)" />}
      <details className="agent-connection-wrap" open={!study}>
      <summary hidden={!study}>{t("research.conn.title")}</summary>
      <ResearchConnection surface="map" queryHandler={queryHandler} onConnection={connect} onDisconnect={disconnect} onState={receive} onReady={() => { followingRef.current = true; setFollowing(true); requestLayerExploration(); setOpen(false); setActivity({ phase: "ready", title: tr("research.msg.readyTitle"), detail: tr("research.msg.readyDetail") }); }} />
      </details>
      <div className="agent-panel-body">
      <StudyLog history={activityHistory} />
      {study && reviewSession && <StudyReview key={reviewSession + study.snapshot} studyId={reviewSession}
        current={study} slices={reviewSlices} area={reviewArea}
        onSwitch={switchStudyTo}
        onFocus={(id, area) => focusStudy(id, area.index)} />}
      <label className="agent-follow-setting">
        <input type="checkbox" checked={following} onChange={event => changeFollowing(event.target.checked)} />
        <span>{t("research.panel.follow")}<small>{t("research.panel.followHint")}</small></span>
      </label>
      <p className="agent-session-status" role="status">{(message ?? t("research.msg.initial")).replace(/^r\d+\s+/, "")}</p>
      {cardDraft && <AnalysisCardDraftSection key={cardDraft.draftId} draft={cardDraft} onDiscard={() => setCardDraft(null)} />}
      {resultCollection && <section className="agent-analysis-results" aria-label={t("research.panel.resultsAria")}>
        <h3>{t("research.panel.resultsTitle")} <span className="agent-section-count">{resultCollection.items.length}</span></h3>
        <p>{t("research.panel.resultsSummary", { count: presentedAnalysis.reduce((sum, result) => sum + result.featureCount, 0) })}</p>
        {/* 群組與結果列走共用圖層列（layer-panel-unify P8）：黑白列開關，取代原生 checkbox */}
        <RailThemeContext.Provider value={railPalette(props.isDarkTheme !== false)}>
        {resultCollection.groups.length > 0 && <div className="agent-analysis-groups" role="group" aria-label={t("research.panel.groups")}>
          <SubGroupLabel>{t("research.panel.groups")}</SubGroupLabel>
          {resultCollection.groups.map(group => <ListRow key={group.groupId} ariaLabel={group.label} label={group.label}
            toggle={{ on: group.visible, label: t("research.panel.showGroup", { label: group.label }), onChange: () => updateResultCollection(collection => ({ ...collection, groups: collection.groups.map(candidate => candidate.groupId === group.groupId ? { ...candidate, visible: !group.visible } : candidate) })) }} />)}
        </div>}
        <ul>{resultCollection.items.map((item, index) => {
          if (!resultsExpanded && index >= 5) return null;
          const series = analysis.current?.seriesResult(item.resultId) ?? null;
          const group = item.groupId ? resultCollection.groups.find(candidate => candidate.groupId === item.groupId) : null;
          // 結果本體（趨勢線、比較表、排名條）預設展開，不藏進 chevron
          const expanded = !collapsedResults.has(item.resultId);
          const toggleExpanded = () => setCollapsedResults(current => { const next = new Set(current); if (next.has(item.resultId)) next.delete(item.resultId); else next.add(item.resultId); return next; });
          if (series) {
            // T1=L1: a warehouse-imported series style (pulse_wh_present kind "series") carries its
            // own periods/values/baseline directly; a session-local read_series/compare_series result
            // has no resultStyle and instead shapes its rows as period_start/value/baseline_value.
            const warehouseStyle = series.resultStyle?.kind === "series" ? series.resultStyle : null;
            const trend = warehouseStyle ? warehouseSeriesTrendLineData(warehouseStyle) : seriesTrendLineData(series.rows, typeof series.units.value === "string" ? series.units.value : null);
            const latestText = "latestText" in trend ? trend.latestText : null;
            const title = warehouseStyle?.title ?? series.displayLabel;
            const unit = warehouseStyle ? warehouseStyle.unit : (typeof series.units.value === "string" ? series.units.value : null);
            const periodCount = warehouseStyle ? warehouseStyle.periods.length : series.rows.length;
            return <li key={item.resultId} className="agent-analysis-result-item">
              <ListRow ariaLabel={title} label={title} expandable expanded={expanded} onClick={toggleExpanded}
                sub={<>
                  {t("research.panel.periods", { count: periodCount })}{group ? ` · ${group.label}` : ""}
                  {latestText !== null ? ` · ${t("research.panel.latestPeriod", { label: trend.points[trend.points.length - 1]?.label ?? "", value: String(latestText) })}` : ""}
                  {warehouseStyle?.baselineLabel ? ` · ${t("research.panel.baseline", { label: warehouseStyle.baselineLabel })}` : ""}
                </>} />
              {expanded && <div className="agent-analysis-row-label agent-analysis-row-body">
                <TrendLine points={trend.points} baseline={trend.baseline} valueKind={trend.valueKind} unit={unit} />
              </div>}
            </li>;
          }
          const result = availableAnalysis.find(candidate => candidate.resultId === item.resultId);
          const rendered = presentedAnalysis.find(candidate => candidate.resultId === item.resultId);
          const label = result?.displayLabel ?? t("research.panel.resultDefault");
          return <li key={item.resultId} className="agent-analysis-result-item">
            <ListRow ariaLabel={label} label={label} expandable expanded={expanded} onClick={toggleExpanded}
              icon={<span className={`agent-analysis-swatch agent-analysis-swatch--${(rendered?.geometryType ?? result?.geometryType ?? "none").toLowerCase()}`} style={{ "--analysis-result-color": rendered?.color ?? result?.color ?? "#6b7280" } as CSSProperties} aria-hidden="true" />}
              accent={rendered?.color ?? result?.color}
              active={item.visible}
              sub={<>{rendered ? `${t("research.panel.records", { count: rendered.featureCount })} · ${rendered.geometryType}` : t("research.panel.notShown")}{group ? ` · ${group.label}` : ""}</>}
              toggle={{ on: item.visible, label: t("research.panel.show", { label }), onChange: () => updateResultCollection(collection => ({ ...collection, items: collection.items.map(candidate => candidate.resultId === item.resultId ? { ...candidate, visible: !item.visible } : candidate) })) }} />
            {expanded && <div className="agent-analysis-row-label agent-analysis-row-body">
                <label className="agent-analysis-opacity">{t("research.panel.opacity")}
                  <Slider ariaLabel={t("research.panel.opacityAria", { label })} min={0.15} max={1} step={0.05} value={analysisOpacity.byResult[item.resultId] ?? analysisOpacity.defaultOpacity} onChange={value => { setAnalysisOpacityValue(current => ({ ...current, byResult: { ...current.byResult, [item.resultId]: value } })); if (props.map) setAnalysisOpacity(props.map, presentedAnalysis, item.resultId, value); }} />
                </label>
                {rendered?.compareTable && <WarehouseCompareTableView table={rendered.compareTable} theme={vizThemeForBasemap(props.isDarkTheme)} onSelectColumn={column => {
                  if (!props.map) return;
                  let point: Record<string, unknown> | undefined;
                  try { point = analysis.current?.presentable([item.resultId])[0]?.rows.find(row => row._compare_index === column.index); } catch { point = undefined; }
                  const geometry = point?.geometry as { type?: string; coordinates?: [number, number] } | undefined;
                  if (geometry?.type === "Point" && Array.isArray(geometry.coordinates)) props.map.flyTo({ center: geometry.coordinates, zoom: Math.max(props.map.getZoom(), 14) });
                }} />}
                {rendered?.rankBars && <RankBars selectedId={focusedRow?.resultId === item.resultId ? String(focusedRow.fid) : undefined}
                  onSelect={id => focusRow(item.resultId, Number(id))} items={rendered.rankBars.items} theme={vizThemeForBasemap(props.isDarkTheme)} valueKind={rendered.rankBars.valueKind} unit={rendered.rankBars.unit} title={rendered.rankBars.title} />}
                {/^wh-\d+/.test(item.resultId) && <>
                  <button type="button" className="agent-analysis-make-card" aria-expanded={cardHintFor === item.resultId} onClick={() => setCardHintFor(current => current === item.resultId ? null : item.resultId)}>{t("research.panel.makeCard")}</button>
                  {cardHintFor === item.resultId && <small className="agent-analysis-make-card-hint" role="status">{makeCardHint(result?.displayLabel ?? t("research.done.thisResult"), i18n)}</small>}
                </>}
                <span className="agent-analysis-order" aria-label={t("research.panel.orderAria", { label })}>
                  <button aria-label={t("research.panel.moveUp")} disabled={index === 0} onClick={() => updateResultCollection(collection => ({ ...collection, items: collection.items.map((candidate, candidateIndex, items) => candidateIndex === index - 1 ? items[index]! : candidateIndex === index ? items[index - 1]! : candidate) }))}>↑</button>
                  <button aria-label={t("research.panel.moveDown")} disabled={index === resultCollection.items.length - 1} onClick={() => updateResultCollection(collection => ({ ...collection, items: collection.items.map((candidate, candidateIndex, items) => candidateIndex === index ? items[index + 1]! : candidateIndex === index + 1 ? items[index]! : candidate) }))}>↓</button>
                </span>
            </div>}
          </li>;
        })}</ul>
        </RailThemeContext.Provider>
        {resultCollection.items.length > 5 && <button type="button" className="agent-analysis-expand" onClick={() => setResultsExpanded(value => !value)}>
          {resultsExpanded ? t("research.panel.collapse") : t("research.panel.expandAll", { count: resultCollection.items.length })}
        </button>}
        <button className="agent-clear-results" onClick={() => clearAnalysisPresentation(true)}>{t("research.panel.clear")}</button>
      </section>}
      {!resultCollection && <section className="agent-empty-results"><h3>{t("research.panel.resultsTitle")}</h3><p>{t("research.panel.emptyHint1")}<br />{t("research.panel.emptyHint2")}</p></section>}
      {evidence.length > 0 && <details className="agent-evidence-disclosure"><summary>{t("research.panel.evidence")} <span>{evidence.length}</span></summary><ResearchEvidencePanel evidence={evidence} /></details>}
      </div>
    </div>
  </div>;
}
