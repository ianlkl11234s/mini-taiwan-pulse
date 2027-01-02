import { LazyMainMapConnection } from "./research/LazyMainMapConnection";
import { StatisticsSmallMultiplesHost } from "./components/statistics/StatisticsSmallMultiples";
import { createRequestToken } from "./lib/requestToken";
import { globalEventsViewStore } from "./state/globalEventsViewStore";
import { useAnalysisLegend } from "./research/analysisLegendStore";
import type { AnalysisResultPanelProperties } from "./research/researchResultPopup";
import { recordSelectionClick, selectionRingAccent, SELECTION_RING_ACCENT_VAR } from "./map/selectionRing";
import { createTimelineControl, type ShipDateAvailability, type TimelineActions, type TimelineSnapshot } from "./research/timelineControl";
import { useAllenCoralPrivateAccess } from "./hooks/useAllenCoralPrivateAccess";
import { OWNER_PMTILES_ACCESS_DENIED_EVENT } from "./hooks/useOwnerPmtilesAccess";
import { CN_ACCESS_DENIED_EVENT, CN_ALL_LAYER_KEYS } from "./countries/cn/keys";
import { MO_ALL_LAYER_KEYS } from "./countries/mo/keys";
import { HK_ALL_LAYER_KEYS } from "./countries/hk/keys";
import { bootPacksReady, packCountriesForKeys } from "./countries/bootPacks";
import { ensureCountryPacks, isCountryPackReady, subscribeCountryPacks, useCountryPackVersion } from "./countries/packs";
import { layerCountryOf } from "./data/layerLookup";
import { JP_WATER_ACCESS_DENIED_EVENT, useJpWaterPrivateAccess } from "./hooks/useJpWaterPrivateAccess";
import { isJpWaterPrivateLayer, JP_WATER_PRIVATE_LAYER_KEYS } from "./data/jpWaterTypes";
import { useSoilLiquefactionPrivateAccess } from "./hooks/useSoilLiquefactionPrivateAccess";
import { useBssBridgePrivateAccess } from "./hooks/useBssBridgePrivateAccess";
import { useBridgeResiliencePrivateAccess } from "./hooks/useBridgeResiliencePrivateAccess";
import { useBusCrowdingSimPrivateAccess } from "./hooks/useBusCrowdingSimPrivateAccess";
import { BUS_CROWDING_SIM_ACCESS_DENIED_EVENT, BUS_CROWDING_SIM_PRIVATE_LAYER_KEYS, isBusCrowdingSimPrivateLayer } from "./data/busCrowdingSimTypes";
import { BRIDGE_RESILIENCE_ACCESS_DENIED_EVENT, BRIDGE_RESILIENCE_PRIVATE_LAYER_KEYS, BRIDGE_RESILIENCE_SELECTION_CLEAR_EVENT, isBridgeResiliencePrivateLayer } from "./data/bridgeResilienceTypes";
import { BSS_BRIDGE_ACCESS_DENIED_EVENT, BSS_BRIDGE_PRIVATE_LAYER_KEYS, BSS_BRIDGE_SELECTION_CLEAR_EVENT, isBssBridgePrivateLayer } from "./data/bssBridgeTypes";
import { isSoilLiquefactionPrivateLayer, SOIL_LIQUEFACTION_ACCESS_DENIED_EVENT, SOIL_LIQUEFACTION_PRIVATE_LAYER_KEYS, SOIL_LIQUEFACTION_SELECTION_CLEAR_EVENT } from "./data/soilLiquefactionTypes";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { COLORS, CONTROL, FONT_CJK, FONT_DATA, LAYOUT, LIGHT, RADIUS, FONT_SIZE, SPACING, SURFACE, Z_INDEX } from "./styles/designTokens";
import type { Map as MapboxMap } from "mapbox-gl";
import type { ViewMode, RenderMode, DisplayMode, Flight, ExpandableLayerKey, LayerVisibility, AppMode, FeatureInfo } from "./types";
import type { StationPillarData } from "./three/StationPillarScene";
import { MapView } from "./map/MapView";
import { isFeatureInfoOfLayers, lockedVisibleKeys, newlyLockedKeys, runOwnerGateResets } from "./lib/ownerGateRevoke";
import { LAYER_MANIFEST } from "./data/layerManifest";
import { createMapInstanceEvents } from "./map/mapInstanceEvents";
import { useAirspaceData } from "./hooks/useAirspaceData";
import { useShipData } from "./hooks/useShipData";
import { useRailData } from "./hooks/useRailData";
import { historicalPeriodSnapshot, restoreTimelineSnapshot, useTimeline, useUiTime, type TimelineModeSnapshot } from "./hooks/useTimeline";
import { timeStore } from "./state/timeStore";
import { useIsMobile } from "./hooks/useIsMobile";
// AR-22 P4：`useLayerParamsRuntime` 已整支退役。參數的消費端各自 per-key 訂閱
// （圖層在 LayerHost、面板在自己內部、Three.js 走 layerParamRefs 模組級鏡像）。
import { layerParamsStore } from "./state/layerParamsStore";
import { layerParamRefs } from "./state/layerParamRefs";
import { useRailEngine } from "./hooks/useRailEngine";
import { useBusLayer } from "./hooks/useBusLayer";
import { useWasteLayer } from "./hooks/useWasteLayer";
import { useWasteScheduleLayer } from "./hooks/useWasteScheduleLayer";
import { TRIP_BREAK_S as WASTE_SCHEDULE_TRIP_BREAK_S } from "./three/wasteScheduleConstants";
import { useWasteFacilityLayer } from "./hooks/useWasteFacilityLayer";
import { useWasteDisposalPointLayer } from "./hooks/useWasteDisposalPointLayer";
import {
  setupWasteMapboxLayers,
  rebuildWasteMapboxLayers,
  syncWasteMapboxData,
  syncWasteMapboxVisibility,
  syncWasteMapboxParams,
  syncWasteMapboxTheme,
  WASTE_MAPBOX_KEYS,
} from "./map/wasteMapboxLayers";
import { useBusIntercityLayer } from "./hooks/useBusIntercityLayer";
import { useTouristShuttleLayer } from "./hooks/useTouristShuttleLayer";
import { useLayerVisibility } from "./hooks/useLayerVisibility";
import { layerVisibilityStore } from "./state/layerVisibilityStore";
import { isStatisticsChoropleth, type StatisticsChoroplethKey } from "./data/statisticsLayerRegistry";
import { shouldClearFeatureInfoForLayerClick, type LayerClickIntent } from "./lib/statisticsPopupSelection";
import { resolveStatisticsModeForUrl, statisticsDisplayModeStore } from "./state/statisticsDisplayModeStore";
import { applyPresentationUrlEntries, presentationUrlEntries } from "./state/statisticsPresentationStore";
import { AnalyticsPrompt } from "./components/AnalyticsChoice";
import { StartCard } from "./components/StartCard";
import { readStartCardDismissed, saveStartCardDismissed, startQuestionNeedsLive, type StartLayer } from "./lib/startCard";
import { trackMapEvent } from "./lib/googleAnalytics";
import { sessionTracker } from "./lib/sessionTracker";
import { useDataRegistry } from "./hooks/useDataRegistry";
import { useThreeJsLayers } from "./hooks/useThreeJsLayers";
import { useMapInteraction } from "./hooks/useMapInteraction";
// ⚠️ AR-22 P1：67 支 layer hook 的呼叫已搬進 `src/layers/`（Host 元件 + 有序 registry）。
//    它們的 import 隨之遷出本檔 —— 要找某層掛在哪，查 layerHookRegistry.ts 的 id。
import { useReservoirContextLayer } from "./hooks/useReservoirContextLayer";
import type { ReservoirScene } from "./three/ReservoirScene";
import type { ReservoirStatus } from "./data/reservoirStatusLoader";
import { todayTaiwan } from "./lib/supabase";
// Energy MVP：dashboard 資料源留在 App（dataRef 餵 LayerHost 的 region bars）
import { usePowerDashboard } from "./hooks/usePowerDashboard";
import { AqiProductSwitcher } from "./components/AqiProductSwitcher";
import { JmaKosaPanel } from "./components/JmaKosaPanel";
import type { AqiProduct } from "./types";
import { useH3Data } from "./hooks/useH3Data";
import { useTemperatureData } from "./hooks/useTemperatureData";
import { useDemographicsH3, useDemographicsYearlyH3 } from "./hooks/useDemographicsH3";
import { useH3Socioeconomic } from "./hooks/useH3Socioeconomic";
import { useH3SpatialEconomy } from "./hooks/useH3SpatialEconomy";
import { useYoubikeH3 } from "./hooks/useYoubikeH3";
import { getH3Resolution } from "./map/h3LayerFactory";
import { DEFAULT_CAMERA, getPresetById } from "./map/cameraPresets";
import { DEFAULT_COUNTRY, countryDef, type CountryCode } from "./constants/countries";
import { countryForMapCenter } from "./lib/localClock";
import { countryCameraMemory, countryStore, resolveInitialCountry, useCountry, useOwnerOnlyCountryGuard, usePinnedCountries, useVisibleCountries, type CountryFlyMode } from "./state/countryStore";
import { countryForLayerKeys, createLatestRequestGate, requestLayerExploration } from "./research/explorationNavigation";
// filterByTimeWindow removed — airspace shows all flights, isFlightActive handles visibility
import { LocationJump } from "./components/AirportSelector";
import { LazyDataSourcePanel } from "./components/sidebar/LazyDataSourcePanel";
import { LayerSidebar } from "./components/LayerSidebar";
import { IconRailSidebar } from "./components/IconRailSidebar";
import { showPlaceSearchResult } from "./map/placeSearchMarker";
import { createPlaceMarkerSlot } from "./map/placeMarkerSlot";
import { clearOwnerAddressCache } from "./data/addressOwnerLoader";
import type { PlaceSearchHit } from "./lib/placeSearch";
import { IntelPanel } from "./components/intel/IntelPanel";
import { MonitorPanel } from "./components/intel/monitor/MonitorPanel";
import { MONITOR_SPLIT_CAMERA, MONITOR_SPLIT_DOCK, type MonitorMode } from "./components/intel/monitor/monitorSplitLayout";
import { SatelliteConsole } from "./components/satelliteConsole/SatelliteConsole";
import { EarthquakeReplayPanel } from "./components/EarthquakeReplayPanel";
import { FreewayCmsCorridorPanel } from "./components/FreewayCmsCorridorPanel";
import { freewayCmsCorridorStore, freewayCmsSnapshot, readyFreewayCmsDay, useFreewayCmsCorridor } from "./data/freewayCmsReplayStore";
import { earthquakeReplayClock } from "./state/earthquakeReplayClock";
import { leftPanelsToClose, type LeftPanelState } from "./state/leftPanelMutex";
import { satelliteConsoleStore, useSatelliteConsole } from "./state/satelliteConsoleStore";
import { useSatelliteManeuvers } from "./hooks/useSatelliteManeuvers";
import { LiveTimelineControls } from "./components/TimelineControls";
import { HistoricalTimeline, type HistoricalGranularity } from "./components/HistoricalTimeline";
import { RANGE_START, RANGE_END, DAY, reLabel, snapQuarterStart, tsToDate, type ReGran } from "./lib/realEstateTime";
import { ModeToggle } from "./components/ModeToggle";
import { LongTermTimelineGate } from "./components/longTermBar/LongTermTimelineGate";
import { StyleSelector, getStyleUrl, MAP_STYLES } from "./components/StyleSelector";
import { BasemapMenu } from "./components/toolbar/BasemapMenu";
import { CaptureExitHint } from "./components/toolbar/CaptureExitHint";
import { ToolbarButton } from "./components/toolbar/ToolbarButton";
import { getToolbarPalette } from "./components/toolbar/toolbarTheme";
import { MobileMoreMenu } from "./components/toolbar/MobileMoreMenu";
import { LanguageMenu } from "./components/toolbar/LanguageMenu";
import { useLocale, localeStore } from "./state/localeStore";
import { parseUrlState, buildUrl, cleanUrl, usesSingleMapSelection, type UrlState } from "./lib/urlState";
import { setTimelineJumpHandler } from "./state/timelineJumpBridge";
import { ShareModal } from "./components/ShareModal";
import { MobileBottomSheet } from "./components/MobileBottomSheet";
import { InfoModal } from "./components/InfoModal";
import { UserAvatar } from "./components/auth/UserAvatar";
import { AdminPanel } from "./components/admin/AdminPanel";
import { useMemberGate, signInWithGoogle } from "./lib/auth";
import { GATED_LAYERS, RELEASE_HOLD_LAYERS } from "./components/sidebar/layerCatalog";
import { useLayerGates, loadLayerGates, isLayerLocked } from "./lib/layerGates";
import { FeatureInfoPanel } from "./components/FeatureInfoPanel";
import { TerritoryCard } from "./territory/TerritoryCard";
import { TerritoryPanel } from "./territory/TerritoryPanel";
import { TownProfileMap, TownProfilePanel, useTownProfilePreload } from "./territory/LazyTownProfile";
import { railPalette, RailThemeContext } from "./components/sidebar/railTheme";
import { territoryStore, useTerritory } from "./territory/territoryStore";
import { useTerritoryGridLayer } from "./territory/useTerritoryGridLayer";
import { HEADER_LABELS } from "./components/featureInfo/registry";
import { ChatPanel } from "./components/chat/ChatPanel";
import { runChatTurn, testKey } from "./chat/lazyAgent";
import type { MapBridge } from "./chat/types";
import { BookOpen, Bot, Box, Camera, CircleHelp, Columns2, Hexagon, MessageSquare, Share2, UserRound } from "lucide-react";
import { CompareMapView } from "./map/CompareMapView";
import { CompareDivider } from "./components/compare/CompareDivider";
import { CountryCompareChrome } from "./components/compare/CountryCompareChrome";
import { CompareMenu } from "./components/toolbar/CompareMenu";
import { CountryCompareMapView } from "./map/CountryCompareMapView";
import { rightSideBlocker } from "./map/compareCountrySides";
import { compareHydrateFromUrl, compareStore, drawnVisibility, countriesTipSeen, isCompareSupported, markCountriesTipSeen, pickRightCountry, useCompareSelector, type CompareMode } from "./state/compareStore";
import { restoreMobileCompare } from "./utils/mobileCompareRestore";
import { abStash, countryAbStore, normalizeAb, switchAb, useCountryAb } from "./state/countryAbStore";
import { CountryAbSwitch } from "./components/compare/CountryAbSwitch";
import { compareSelectionsForUrl, restoreSelectionsAfterLoad, singleSelectionsForUrl } from "./state/compareStatistics";
import { layerParamsForUrl, resolveUrlLayerParams } from "./lib/urlLayerParams";
import { statisticsDefaultOpacity } from "./data/statisticsVisuals";
import { regionalStatisticsStore } from "./state/regionalStatisticsStore";
import { STATISTICS_RENDER_KEYS, isStatisticsRenderLayer } from "./data/regionalStatisticsRecipes";
const PlaceCompare = lazy(() => import("./territory/PlaceCompare"));
const LegendPanel = lazy(() => import("./components/LegendPanel").then(({ LegendPanel }) => ({ default: LegendPanel })));
import { LoadingStatus } from "./components/LoadingStatus";
import { CountryViewportHint } from "./components/CountryViewportHint";
import { useViewportCountry } from "./hooks/useViewportCountry";
import { GlobeOverview } from "./components/GlobeOverview";
import type { HighlightCamera } from "./constants/countryHighlights";
import { useLayerVisibilityHint } from "./hooks/useLayerVisibilityHint";
import { LoadingScreen } from "./components/LoadingScreen";
import { BOOT_TIMING, setBootAttr, type BootPhase } from "./components/boot/bootSequence";
import { TransientNotice, showTransientNotice } from "./components/TransientNotice";
import { NewVersionNotice } from "./components/NewVersionNotice";
import { MapNavControls } from "./components/MapNavControls";
import { MapScaleBar } from "./components/MapScaleBar";
import { CameraHud, createCameraHudStore } from "./components/CameraHud";
import { MapContextMenu } from "./components/MapContextMenu";
import { useMeasureFloatPlacement } from "./components/measureFloatPlacement";
import { MeasureToolbar } from "./components/MeasureToolbar";
import { createMeasureController } from "./map/measureController";
import { formatMeasureArea, formatMeasureDistance } from "./map/measureMath";
import { MemberPanel } from "./components/member/MemberPanel";
import { memberLibraryStore, useMemberLibrary } from "./state/memberLibraryStore";
import { getLayerSearchLabels } from "./lib/layerSearch";
import { captureSceneParams, resolveSceneRestore } from "./lib/memberSceneAdapter";
import { restoreLinkedSelects } from "./state/linkedSelect";
import { validateScene, type MemberSceneSnapshot, type MemberPlaceGeometry } from "./lib/memberSchema";
import type { SavedPlace } from "./data/memberLibraryLoader";
import { LayerHosts } from "./layers/LayerHost";
import { requestThreeRepaint } from "./state/threeRepaintSignal";
import { bumpHostRender, type AppLayerHostDeps } from "./layers/layerHostDeps";
import { coralSafeFeatureInfo, isAllenCoralPrivateFeature } from "./lib/coralPrivateUi";

/** 手機標頭 M1 的 30×30 圖示按鈕（圓角 6） */
const mobileIconButtonStyle = { width: 30, height: 30, borderRadius: RADIUS.lg } as const;

// setStyle 進行中時 getStyle() 會 throw "Style is not done loading"
// → 換底圖期間的 re-render 不能再裸呼 map.getStyle()
function styleReady(map: MapboxMap | null): map is MapboxMap {
  if (!map) return false;
  try {
    return !!map.getStyle();
  } catch {
    return false;
  }
}

export function BasemapLabelToggle({
  isDarkTheme,
  visible,
  onToggle,
  title,
  showPointerCursor = true,
}: {
  isDarkTheme: boolean;
  visible: boolean;
  onToggle: () => void;
  title?: string;
  showPointerCursor?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={visible}
      title={title}
      onClick={onToggle}
      style={{
        background: isDarkTheme ? "rgba(0,0,0,0.6)" : "rgba(255,255,255,0.85)",
        color: isDarkTheme ? "#fff" : "#333",
        border: `1px solid ${isDarkTheme ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.12)"}`,
        borderRadius: RADIUS.md,
        padding: "4px 8px",
        fontSize: FONT_SIZE.md,
        fontFamily: FONT_CJK,
        cursor: showPointerCursor ? "pointer" : undefined,
      }}
    >
      地名：{visible ? "開" : "關"}
    </button>
  );
}

/** 左上日期時間文字：自己 4Hz 訂閱時間，App 本體不隨時間 tick 重渲（PF-6） */
function UiDateTimeText() {
  const currentTime = useUiTime();
  return (
    <>
      {new Date(currentTime * 1000).toLocaleString("zh-TW", {
        timeZone: "Asia/Taipei",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })}
    </>
  );
}

export default function App() {
  // dev-only render 計數（`window.__layerRenderCounts`）——
  // 第 4 階段（App 端解除全店訂閱）要證明「拖一個 slider 只有那一個 Host 重跑」。
  // 現況 App 與所有 Host 是同步跳動的，那就是要被打破的基準線。
  bumpHostRender("App");

  // EM-03 深連結：mount 時解析一次即凍結。**刻意用 ref 不用 state** ——
  // URL 只是「初始畫面」，之後使用者的操作才是真實狀態；若讓它進 deps
  // 會在每次操作後把鏡頭拉回網址指定的位置。
  const urlStateRef = useRef<UrlState>(parseUrlState(window.location.search));
  // 國家主體：mount 時依網址決定一次（c= → 相機中心所屬國 → 台灣）；之後只由使用者切換。
  const countryInitRef = useRef(false);
  if (!countryInitRef.current) {
    countryInitRef.current = true;
    const { country: urlCountry, camera: urlCamera, layers: urlLayers } = urlStateRef.current;
    countryStore.set(resolveInitialCountry(urlCountry, urlCamera, countryForLayerKeys(urlLayers ?? [])));
  }
  const country = useCountry();
  // 國家選單選國家（含再選同一國）時飛到該國；場景快照、Agent 切國家不飛。
  // 網址只帶 c= 不帶相機時，初始視角改用該國相機（見下方 preset，VPB-5）
  // 點釘選 chip（mode="remembered"）飛該國上次的鏡頭，沒記錄才用預設；選單選國家一律飛預設（G1-a）
  const handleCountryFly = useCallback((code: CountryCode, mode: CountryFlyMode = "default") => {
    const { center, zoom, pitch, bearing } = mode === "remembered" ? countryCameraMemory.resolve(code) : countryDef(code).camera;
    mapRef.current?.flyTo({ center, zoom, pitch, bearing, speed: 1.0 });
  }, []);
  /** 並排左側 chip 換國家：同圖層面板選國家（切 countryStore）＋飛到該國上次的鏡頭 */
  const handleLeftCountry = useCallback((code: CountryCode, mode: CountryFlyMode = "remembered") => {
    if (countryStore.getSnapshot() !== code) trackMapEvent("country_change", code);
    countryStore.set(code);
    handleCountryFly(code, mode);
  }, [handleCountryFly]);

  // layer visibility 必須早於動態資料 hook 宣告：供 boot lazy gating（圖層關 → 不抓資料）
  const { layerVisibility, layerVisibilityRef, setLayerVisibility, toggleVisibility } = useLayerVisibility();
  const statisticsDisplayMode = useSyncExternalStore(
    statisticsDisplayModeStore.subscribe,
    statisticsDisplayModeStore.getSnapshot,
    statisticsDisplayModeStore.getSnapshot,
  ).mode;

  // owner-only 私人圖層閘門（見 docs/features/owner-gated-layers）：
  // tier 載入完成前 isOwner=false（顯示鎖）。非 owner 點鎖層 → 未登入導 Google 登入 / 已登入顯示提示。
  const { user: memberUser, tier: memberTier, isOwner, loading: memberAuthLoading } = useMemberGate();
  // 站主限定國家（中國，2026-11-13）：非站主不列在國家選單；網址或鏡頭落在中國時退回台灣
  useOwnerOnlyCountryGuard(isOwner, memberAuthLoading);
  // Agent 面板：開發版全開；正式站只給站主（gateway 另有 email 白名單與研究登入）。
  const agentEnabled = import.meta.env.DEV || isOwner;
  const [memberOpen, setMemberOpen] = useState(false);
  // 手機版資料來源瀏覽器（桌機在 IconRailSidebar 內；手機沒有 rail，從底部面板進入）
  const [mobileDataSourceOpen, setMobileDataSourceOpen] = useState(false);
  const memberLibrary = useMemberLibrary();
  const privateViewRef = useRef(false);
  const [memberPlaceGeometry, setMemberPlaceGeometry] = useState<MemberPlaceGeometry | null>(null);
  const previousMemberIdRef = useRef<string | null>(memberUser?.id ?? null);
  const restoringMemberSceneRef = useRef(false);
  /** 場景還原完成（含連動選單）時把略過項目交回會員面板 */
  const pendingSceneDoneRef = useRef<((skipped: string[]) => void) | null>(null);
  const sceneRequestRef = useRef(createRequestToken());
  const [pendingMemberScene, setPendingMemberScene] = useState<MemberSceneSnapshot | null>(null);
  const favoriteKeys = useMemo(() => new Set(memberLibrary.userId === (memberUser?.id ?? null) ? memberLibrary.favorites : []), [memberLibrary.favorites, memberLibrary.userId, memberUser?.id]);
  const countryPackVersion = useCountryPackVersion();
  const memberLabels = useMemo(() => getLayerSearchLabels() as Record<string, string>, [countryPackVersion]);
  const knownMemberKeys = useMemo(() => new Set(Object.keys(memberLabels)), [memberLabels]);
  useEffect(() => { memberLibraryStore.setUser(memberUser?.id ?? null); }, [memberUser?.id]);
  useEffect(() => {
    const refresh = () => { if (memberLibraryStore.getSnapshot().userId) void memberLibraryStore.refresh(); };
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    return () => { window.removeEventListener("focus", refresh); window.removeEventListener("online", refresh); };
  }, []);
  const handleToggleFavorite = useCallback((key: string) => {
    if (memberAuthLoading) { showTransientNotice("會員狀態載入中，請稍候。"); return; }
    void memberLibraryStore.toggleFavorite(key).then(() => {
      const message = memberLibraryStore.getSnapshot().message;
      if (message) showTransientNotice(message);
    });
  }, [memberAuthLoading]);
  const memberUserRef = useRef(memberUser);
  memberUserRef.current = memberUser;
  const [gatedNotice, setGatedNotice] = useState<string | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  useEffect(() => {
    if (!isOwner) setAdminOpen(false);
  }, [isOwner]);
  useEffect(() => {
    if (!gatedNotice) return;
    const t = setTimeout(() => setGatedNotice(null), 2600);
    return () => clearTimeout(t);
  }, [gatedNotice]);

  // 動態 gating（Phase 2）：啟動拉一次公開 get_layer_gates()（fail-safe：失敗維持靜態 GATED_LAYERS）。
  useEffect(() => { void loadLayerGates(); }, []);
  const layerGates = useLayerGates();
  const allenCoralAccess = useAllenCoralPrivateAccess();
  const jpWaterPrivateAccess = useJpWaterPrivateAccess();
  const soilLiquefactionPrivateAccess = useSoilLiquefactionPrivateAccess();
  const bssBridgePrivateAccess = useBssBridgePrivateAccess();
  const bridgeResiliencePrivateAccess = useBridgeResiliencePrivateAccess();
  const busCrowdingSimPrivateAccess = useBusCrowdingSimPrivateAccess();
  // 對「目前使用者」上鎖的 keys（tier + 動態清單解析）。owner → 空集合。
  const lockedKeys = useMemo(() => {
    const s = new Set<keyof LayerVisibility>();
    const candidates = new Set<keyof LayerVisibility>([
      ...GATED_LAYERS,
      ...((layerGates ? [...layerGates.keys()] : []) as (keyof LayerVisibility)[]),
    ]);
    for (const key of candidates) {
      if (isLayerLocked(key, memberTier, layerGates)) s.add(key);
    }
    for (const key of RELEASE_HOLD_LAYERS) s.add(key);
    if (!allenCoralAccess.allowed) s.add("allenCoralAtlas");
    if (!jpWaterPrivateAccess.allowed) for (const key of JP_WATER_PRIVATE_LAYER_KEYS) s.add(key);
    if (!soilLiquefactionPrivateAccess.allowed) for (const key of SOIL_LIQUEFACTION_PRIVATE_LAYER_KEYS) s.add(key);
    if (!bssBridgePrivateAccess.allowed) for (const key of BSS_BRIDGE_PRIVATE_LAYER_KEYS) s.add(key);
    if (!bridgeResiliencePrivateAccess.allowed) for (const key of BRIDGE_RESILIENCE_PRIVATE_LAYER_KEYS) s.add(key);
    if (!busCrowdingSimPrivateAccess.allowed) for (const key of BUS_CROWDING_SIM_PRIVATE_LAYER_KEYS) s.add(key);
    return s;
  }, [memberTier, layerGates, allenCoralAccess.allowed, jpWaterPrivateAccess.allowed, soilLiquefactionPrivateAccess.allowed, bssBridgePrivateAccess.allowed, bridgeResiliencePrivateAccess.allowed, busCrowdingSimPrivateAccess.allowed]);
  const lockedKeysRef = useRef(lockedKeys);
  lockedKeysRef.current = lockedKeys;

  const {
    flights: allFlights,
    timeRange,
    loading,
    dayLoading: flightsDayLoading,
    loadDay: loadFlightDay,
    prefetch: prefetchFlight,
  } = useAirspaceData(layerVisibility.flights);

  const { ships, timeRange: shipTimeRange, loading: shipsLoading, dayLoading: shipsDayLoading, availableDates: shipAvailableDates, loadDay: loadShipDay, prefetch: prefetchShip } = useShipData(layerVisibility.ships);

  // 地點選擇（用於攝影機定位，不影響資料過濾）
  const [selectedAirport, setSelectedAirport] = useState("");

  // ── Data Source Registry ──
  const dataRegistry = useDataRegistry();
  // 燈塔座標（lazy：toggle 開啟才抓）
  const [lighthousePositions, setLighthousePositions] = useState<[number, number][]>([]);
  const lighthouseFetchedRef = useRef(false);
  useEffect(() => {
    if (!layerVisibility.lighthouses || lighthouseFetchedRef.current) return;
    lighthouseFetchedRef.current = true;
    fetch("./geo/lighthouse.geojson")
      .then((r) => r.json())
      .then((geojson: GeoJSON.FeatureCollection<GeoJSON.Point>) => {
        const positions = geojson.features.map((f) => f.geometry.coordinates.slice(0, 2) as [number, number]);
        setLighthousePositions(positions);
      })
      .catch((err) => {
        lighthouseFetchedRef.current = false;
        console.warn("Lighthouse data not available:", err);
      });
  }, [layerVisibility.lighthouses]);

  // 車站光柱資料 — 三體系各自獨立
  const [thsrPillarData, setThsrPillarData] = useState<StationPillarData[]>([]);
  const [traPillarData, setTraPillarData] = useState<StationPillarData[]>([]);
  const [metroPillarData, setMetroPillarData] = useState<StationPillarData[]>([]);
  // 機場 / 碼頭光柱資料（從 polygon GeoJSON 算質心）
  const [airportPillarData, setAirportPillarData] = useState<StationPillarData[]>([]);
  const [portPillarData, setPortPillarData] = useState<StationPillarData[]>([]);

  // 資料載入後向 Registry 註冊時間資訊
  useEffect(() => {
    if (timeRange.start > 0) {
      dataRegistry.register({
        id: "flights",
        timeType: "track",
        timeRanges: [timeRange],
        supportsLive: false,
      });
    }
  }, [timeRange, dataRegistry.register]);

  useEffect(() => {
    if (shipTimeRange.start > 0) {
      dataRegistry.register({
        id: "ships",
        timeType: "track",
        timeRanges: [shipTimeRange],
        supportsLive: false,
      });
    }
  }, [shipTimeRange, dataRegistry.register]);

  // ── 鐵道：活躍日期驅動時刻表切換（Supabase daily_schedules） ──
  const [railActiveDate, setRailActiveDate] = useState<string | undefined>();
  const { railData, loading: railLoading, scheduleLoading: railScheduleLoading, } = useRailData(railActiveDate, layerVisibility.rail);

  useEffect(() => {
    if (railData) {
      dataRegistry.register({
        id: "rail",
        timeType: "cyclic",
        timeRanges: [{ start: -Infinity, end: Infinity }],
        supportsLive: true,
      });
    }
  }, [railData, dataRegistry.register]);

  // 3D 溫度波與 2D 溫度網格共用同一份資料（任一層開啟就抓）
  const temperatureEnabled = layerVisibility.temperatureWave || layerVisibility.temperatureGrid;
  const { temperatureData, temperatureLoading, temperatureTimeRange } = useTemperatureData(temperatureEnabled);

  useEffect(() => {
    if (temperatureTimeRange.start > 0) {
      dataRegistry.register({
        id: "temperatureWave",
        timeType: "snapshot",
        timeRanges: [temperatureTimeRange],
        supportsLive: false,
        refreshInterval: 3600,
      });
    }
  }, [temperatureTimeRange, dataRegistry.register]);

  // 預計算光柱資料（靜態 JSON，不依賴 railData；lazy：任一車站 toggle 開才抓）
  const stationPillarFetchedRef = useRef(false);
  const needStationPillars = layerVisibility.stationsTHSR || layerVisibility.stationsTRA || layerVisibility.stationsMetro;
  useEffect(() => {
    if (!needStationPillars || stationPillarFetchedRef.current) return;
    stationPillarFetchedRef.current = true;
    fetch("./station_pillars.json")
      .then((r) => r.json())
      .then((data: Record<string, { lng: number; lat: number; height: number }[]>) => {
        const toArr = (entries: { lng: number; lat: number; height: number }[]): StationPillarData[] =>
          entries.map((e) => ({ position: [e.lng, e.lat], height: e.height }));
        setThsrPillarData(toArr(data.thsr ?? []));
        setTraPillarData(toArr(data.tra ?? []));
        setMetroPillarData(toArr(data.metro ?? []));
      })
      .catch((err) => {
        stationPillarFetchedRef.current = false;
        console.warn("Station pillar data:", err);
      });
  }, [needStationPillars]);

  // 機場光柱 — 從 airports.geojson 算質心，高度依起降量排序（lazy：airports toggle 開才抓）
  const airportPillarFetchedRef = useRef(false);
  useEffect(() => {
    if (!layerVisibility.airports || airportPillarFetchedRef.current) return;
    airportPillarFetchedRef.current = true;
    const AIRPORT_HEIGHTS: Record<string, number> = {
      RCTP: 1.0, RCSS: 0.85, RCKH: 0.7, RCMQ: 0.55,
      RCBS: 0.45, RCNN: 0.35, RCFN: 0.3, RCKU: 0.25,
      RCLY: 0.2, RCGI: 0.2, RCMT: 0.2, RCFG: 0.2,
    };
    fetch("./geo/airports.geojson")
      .then((r) => r.json())
      .then((geojson: GeoJSON.FeatureCollection) => {
        const data: StationPillarData[] = geojson.features.map((f) => {
          const geom = f.geometry as GeoJSON.Polygon | GeoJSON.MultiPolygon;
          const ring = geom.type === "MultiPolygon"
            ? geom.coordinates[0]![0]!
            : geom.coordinates[0]!;
          const lng = ring.reduce((s, c) => s + c[0]!, 0) / ring.length;
          const lat = ring.reduce((s, c) => s + c[1]!, 0) / ring.length;
          const icao = (f.properties?.icao as string) ?? "";
          return { position: [lng, lat], height: AIRPORT_HEIGHTS[icao] ?? 0.2 };
        });
        setAirportPillarData(data);
      })
      .catch((err) => {
        airportPillarFetchedRef.current = false;
        console.warn("Airport pillar data:", err);
      });
  }, [layerVisibility.airports]);

  // 碼頭光柱 — 從 port_polygons.geojson 算質心（lazy：ports toggle 開才抓）
  const portPillarFetchedRef = useRef(false);
  useEffect(() => {
    if (!layerVisibility.ports || portPillarFetchedRef.current) return;
    portPillarFetchedRef.current = true;
    fetch("./geo/port_polygons.geojson")
      .then((r) => r.json())
      .then((geojson: GeoJSON.FeatureCollection) => {
        const data: StationPillarData[] = geojson.features.map((f) => {
          const geom = f.geometry as GeoJSON.Polygon | GeoJSON.MultiPolygon;
          const coords = geom.type === "MultiPolygon"
            ? geom.coordinates[0]![0]!
            : geom.coordinates[0]!;
          const lng = coords.reduce((s, c) => s + c[0]!, 0) / coords.length;
          const lat = coords.reduce((s, c) => s + c[1]!, 0) / coords.length;
          return { position: [lng, lat], height: 1, category: String(f.properties?.port_class ?? "") };
        });
        setPortPillarData(data);
      })
      .catch((err) => {
        portPillarFetchedRef.current = false;
        console.warn("Port pillar data:", err);
      });
  }, [layerVisibility.ports]);

  const { isMobile, isLandscape } = useIsMobile();

  // 圖層可見性變化時踢 Mapbox 一次，確保從 idle 喚醒渲染循環
  useEffect(() => {
    mapRef.current?.triggerRepaint();
  }, [layerVisibility]);

  const [viewMode, setViewMode] = useState<ViewMode>("all-taiwan");
  const [expandedLayer, setExpandedLayer] = useState<ExpandableLayerKey | null>(null);
  // EM-19：底圖樣式吃網址的 style=（未知 id 由 getStyleUrl 自行 fallback 到預設）
  const [mapStyleId, setMapStyleId] = useState(() => urlStateRef.current.style ?? "dark");
  const [showBasemapLabels, setShowBasemapLabels] = useState(true);
  const [renderMode, setRenderMode] = useState<RenderMode>("3d");
  const [displayMode, setDisplayMode] = useState<DisplayMode>("status");
  const [captureMode, setCaptureMode] = useState(false);
  // 手機 bottom sheet 是否展開（展開時隱藏左下比例尺，§5.43）
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  // 右鍵「分享這個位置」（§5.44）：覆寫分享網址的 query；工具列分享為 null（用目前網址）
  const [shareSearch, setShareSearch] = useState<string | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const i18n = useLocale();
  const { t, locale } = i18n;
  // 比較模式（docs/features/compare-mode/DESIGN.md）：桌機才有入口；手機（Q3 (b)）退回單地圖
  // 只訂開關：拖把手（split 每幀變）不重繪 App
  const compareEnabled = useCompareSelector((state) => state.enabled);
  const compareActive = compareEnabled && !isMobile;
  // 兩國並排（G2-1）：右側國家要先定好才建右圖；手機不支援（站主決定 4，G2-2 另做）
  const compareMode = useCompareSelector((state) => state.mode);
  const compareRightCountry = useCompareSelector((state) => state.rightCountry);
  const countriesCompareActive = compareActive && compareMode === "countries" && compareRightCountry !== null;
  // 兩地並排：左右各一個鄉鎮；面板與兩張圖都由 PlaceCompare 自己畫
  const placesCompareActive = compareActive && compareMode === "places";
  // 兩地並排各自縮放時，主地圖的比例尺只代表左圖，不畫
  const compareScaleLocked = useCompareSelector((state) => state.scaleLocked);
  const visibleCountryCodes = useVisibleCountries().map((c) => c.code);
  const pinnedCountryCodes = usePinnedCountries();
  const pickRightCountryRef = useRef<(current: CountryCode | null) => CountryCode | null>(() => null);
  pickRightCountryRef.current = (current) => pickRightCountry(countryStore.getSnapshot(), pinnedCountryCodes, visibleCountryCodes, current);
  // 並排中右側國家不合法（左側換成同一國、身分降級看不到、還沒選）→ 換成下一個釘選外國
  useEffect(() => {
    if (!compareEnabled || compareMode !== "countries") return;
    const next = pickRightCountryRef.current(compareRightCountry);
    if (next !== compareRightCountry) compareStore.setRightCountry(next);
  }, [compareEnabled, compareMode, compareRightCountry, country, visibleCountryCodes.join(","), pinnedCountryCodes]);
  // B1 P5a 國家包：目前國家（國家選單、釘選、地圖視野提示都經 countryStore）與並排右國的包先載入；
  // 另外任何開著的圖層（Agent、會員場景、批次開啟、記住的開關）所屬國家包沒載入就補載 —— 單一安全網
  useEffect(() => {
    void ensureCountryPacks(countriesCompareActive && compareRightCountry ? [country, compareRightCountry] : [country]).catch(() => undefined);
  }, [country, compareRightCountry, countriesCompareActive]);
  useEffect(() => {
    const need = packCountriesForKeys(Object.keys(layerVisibility).filter((key) => layerVisibility[key as keyof LayerVisibility]))
      .filter((cc) => !isCountryPackReady(cc));
    if (need.length) void ensureCountryPacks(need).catch(() => undefined);
  }, [layerVisibility]);
  // 右圖換國家或關掉：右圖點出來的資訊面板跟著關（那筆資料的地圖已經不在）
  useEffect(() => {
    setFeatureInfo((info) => (info?.properties?.compare_side === "right" ? null : info));
  }, [compareRightCountry, countriesCompareActive]);
  /** 工具列比較入口選了模式（並排先補齊右側國家再開） */
  const handleOpenCompare = useCallback((mode: CompareMode) => {
    if (mode === "countries") compareStore.setRightCountry(pickRightCountryRef.current(compareStore.getSnapshot().rightCountry));
    if (mode === "places") {
      const { leftPlace, rightPlace } = compareStore.getSnapshot();
      const { profileCode } = territoryStore.getSnapshot();
      const left = profileCode ?? leftPlace;
      compareStore.openPlaces(left, rightPlace);
      return;
    }
    compareStore.open(mode);
  }, []);
  /**
   * 手機退回單地圖時寄放的比較狀態（VIZ-26）：網址照樣寫回 cmp*，只是不渲染右側；
   * 回到桌機寬度時還原成比較畫面。store 在手機維持關閉，右側相關的讀取端不必各自判斷手機。
   */
  const mobileCompareRef = useRef<UrlState["compare"]>(undefined);
  // 手機兩國 A／B 切換（G2-2）：一次一張地圖，A、B 之間切換；網址仍寫成 cmp=2（寄放的比較狀態）
  const countryAb = useCountryAb();
  const countryAbOpenRef = useRef<(preferredB: CountryCode | null) => boolean>(() => false);
  countryAbOpenRef.current = (preferredB) => countryAbStore.open(countryStore.getSnapshot(), pinnedCountryCodes, visibleCountryCodes, preferredB);
  // A／B 保持合法（從國家選單換了國家、身分降級）＋寄放狀態跟著目前顯示的國家（網址／回桌機用）
  useEffect(() => {
    if (!isMobile || !countryAb) return;
    const next = normalizeAb(countryAb, country, pinnedCountryCodes, visibleCountryCodes);
    if (next !== countryAb) { countryAbStore.set(next); return; }
    mobileCompareRef.current = abStash(countryAb, country, mobileCompareRef.current);
  }, [isMobile, countryAb, country, visibleCountryCodes.join(","), pinnedCountryCodes]);
  // 開／關 A／B 也要寫網址（地圖靜止時沒有 moveend 觸發同步，cmp=2 會晚寫或殘留）。排在上面的寄放 effect 之後
  useEffect(() => { if (isMobile) syncUrlRef.current(); }, [isMobile, countryAb]);
  /** 手機標頭 ⋯ 的「兩國切換」：開／關 */
  const handleToggleCountryAb = useCallback(() => {
    if (countryAbStore.getSnapshot()) {
      countryAbStore.close();
      if (mobileCompareRef.current?.mode === "countries") mobileCompareRef.current = undefined;
    } else countryAbOpenRef.current(null);
  }, []);
  /** 點另一國：記下離開那一國的鏡頭，飛到目標國上次的鏡頭（沒記錄＝預設） */
  const handleCountryAbSwitch = useCallback((target: CountryCode) => {
    const ab = countryAbStore.getSnapshot();
    const map = mapRef.current;
    if (!ab) return;
    const c = map?.getCenter();
    // 飛行途中（上一次切換還沒到）的鏡頭不記：那只是半路上的一點，不是使用者停下來的位置
    const { country: next, camera } = switchAb(ab, countryStore.getSnapshot(), map && c && !map.isMoving()
      ? { center: [c.lng, c.lat], zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() }
      : null, target);
    countryStore.set(next);
    map?.flyTo({ center: camera.center, zoom: camera.zoom, pitch: camera.pitch, bearing: camera.bearing, speed: 1.0 });
  }, []);
  useEffect(() => {
    if (isMobile && compareStore.getSnapshot().enabled) {
      const stash = compareStateFromStoreRef.current();
      mobileCompareRef.current = stash;
      compareStore.setEnabled(false);
      // 兩國並排縮到手機＝進入 A／B 切換（A＝目前國家、B＝原本的右國；G2-2）
      if (stash?.mode === "countries") countryAbOpenRef.current(stash.rightCountry ?? null);
      return;
    }
    if (!isMobile) countryAbStore.close();
    const stashedRaw = mobileCompareRef.current;
    if (isMobile || !stashedRaw) return;
    mobileCompareRef.current = undefined;
    // 左側期別以手機單地圖目前的選擇為準（不蓋掉使用者在手機上的改動）；此時單地圖選擇還沒被比較模式接管
    const stashed = restoreMobileCompare(stashedRaw, singleSelectionsForUrl((key) => !lockedKeysRef.current.has(key as keyof LayerVisibility)));
    compareStore.hydrate(compareHydrateFromUrl(stashed));
    if (stashed.leftSelection || stashed.rightSelection) void restoreSelectionsAfterLoad(stashed.leftSelection, stashed.rightSelection);
  }, [isMobile]);
  const [chatOpen, setChatOpen] = useState(false);
  /** Agent 活動卡（右上）是否在畫面上：出現時隱藏視野提示（§5.42） */
  const [agentActivityVisible, setAgentActivityVisible] = useState(false);
  // 常駐於 App 根層：viewport/capture UI 切換只隱藏面板，不能卸載配對連線。
  const [agentOpen, setAgentOpen] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(56); // rail only by default
  const handleSidebarWidthChange = useCallback((w: number) => setSidebarWidth(w), []);

  // 從 Registry 計算整體資料範圍（供日期導航參考）
  const dataTimeRange = useMemo(() => {
    const enabledIds: string[] = [];
    if (layerVisibility.flights) enabledIds.push("flights");
    if (layerVisibility.ships) enabledIds.push("ships");
    if (layerVisibility.newsEvents) enabledIds.push("newsEvents");
    // registry id 沿用 "temperatureWave"（= 溫度資料源）；2D 網格共用同一份，任一層開啟都要納入 timeline
    if (layerVisibility.temperatureWave || layerVisibility.temperatureGrid) enabledIds.push("temperatureWave");
    const range = dataRegistry.getTimelineRange(enabledIds);
    // fallback: 如果 registry 還沒資料，用航班的 timeRange
    if (range.start === 0 && range.end === 0) return timeRange;
    return range;
  }, [dataRegistry.sources, layerVisibility.flights, layerVisibility.ships, layerVisibility.newsEvents, layerVisibility.temperatureWave, layerVisibility.temperatureGrid, timeRange]);

  const timeline = useTimeline({
    dataStartTime: dataTimeRange.start,
    dataEndTime: dataTimeRange.end,
  });

  // The research bridge reads this ref on demand. It never writes timeStore;
  // useTimeline remains the sole timeStore writer through these actions.
  const researchTimelineRef = useRef<(TimelineSnapshot & TimelineActions) | null>(null);
  const researchHistoricalModeRef = useRef(false);
  researchTimelineRef.current = {
    // App 不訂閱 4Hz 時間（PF-6）；bridge 讀取時直接取 timeStore
    get currentTime() { return timeStore.getTime(); },
    mode: timeline.timeMode,
    playing: timeline.playing,
    speed: timeline.speed,
    windowStart: timeline.windowStart,
    windowEnd: timeline.windowEnd,
    setTimeMode: timeline.setTimeMode,
    jumpToTime: timeline.jumpToTime,
    play: timeline.play,
    pause: timeline.pause,
    setSpeed: timeline.setSpeed,
  };
  // 圖例等元件的「跳到資料時段」（state/timelineJumpBridge）：寫入仍走 useTimeline.jumpToTime
  useEffect(() => {
    setTimelineJumpHandler(timeline.jumpToTime);
    return () => setTimelineJumpHandler(null);
  }, [timeline.jumpToTime]);
  const researchShipDatesRef = useRef<ShipDateAvailability>({ state: "not_loaded", dates: [] });
  researchShipDatesRef.current = {
    state: !layerVisibility.ships
      ? "not_loaded"
      : shipsLoading
        ? "loading"
        : shipAvailableDates.length > 0
          ? "available"
          // useShipData does not expose a successful empty-date response; retain unknown.
          : "unknown",
    dates: shipAvailableDates.map(date => date.date),
  };
  const researchTimeline = useMemo(() => createTimelineControl({
    getTimeline: () => {
      const current = researchTimelineRef.current;
      if (!current) throw new Error("TIMELINE_NOT_READY");
      return current;
    },
    getShipDates: () => researchShipDatesRef.current,
    getCurrentTime: () => timeStore.getTime(),
    isHistoricalModeActive: () => researchHistoricalModeRef.current,
  }), []);

  // ── 活躍日追蹤：訂閱 timeStore 日期粒度（不走 React re-render） ──
  // 注意：handler 內 loadShipDay / loadFlightDay 看似 mount 就 fire，
  // 但下游 useShipData / useAirspaceData 用 enabled + apiAvailable.current 守門，
  // layer 關著時 silent no-op（不抓資料）；保留訂閱是為了切日時已開啟的 layer 能立即跟上。
  useEffect(() => {
    const handler = (dayStr: string) => {
      if (!dayStr) return;
      const date = new Date(dayStr + "T00:00:00+08:00");
      loadShipDay(date);
      loadFlightDay(date);
      setRailActiveDate(dayStr);
    };
    handler(timeStore.getDateKey()); // 初始化
    return timeStore.subscribeDate(handler);
  }, [loadShipDay, loadFlightDay, setRailActiveDate]);

  // ── 多日模式預載：切換 rangeDays 或 selectedDate 時，背景預載所有天數 ──
  useEffect(() => {
    if (timeline.rangeDays <= 1) return;
    for (let i = 0; i < timeline.rangeDays; i++) {
      const d = new Date(timeline.selectedDate);
      d.setDate(d.getDate() + i);
      prefetchShip(d);
      prefetchFlight(d);
    }
  }, [timeline.selectedDate, timeline.rangeDays, prefetchShip, prefetchFlight]);

  // ── Custom Hooks ──


  const isDarkTheme = !["light", "streets"].includes(mapStyleId);
  const toolbarPalette = getToolbarPalette(isDarkTheme);
  const toolbarDivider = <span style={{ width: 1, height: 16, background: toolbarPalette.controlBorder, flexShrink: 0 }} />;
  const showTrails = displayMode === "trails";

  // Refs for Three.js render loops
  const mapRef = useRef<MapboxMap | null>(null);
  const getMonitorMap = useCallback(() => mapRef.current, []);
  const flightsRef = useRef<Flight[]>([]);
  const shipsRef = useRef(ships);
  const timeRef = useRef(timeStore.getTime());
  const renderModeRef = useRef(renderMode);
  const isDarkThemeRef = useRef(isDarkTheme);
  const showTrailsRef = useRef(showTrails);
  const railDataRef = useRef(railData);
  const lighthousePositionsRef = useRef(lighthousePositions);
  const thsrPillarDataRef = useRef(thsrPillarData);
  const traPillarDataRef = useRef(traPillarData);
  const metroPillarDataRef = useRef(metroPillarData);
  const airportPillarDataRef = useRef(airportPillarData);
  const portPillarDataRef = useRef(portPillarData);
  const reservoirSceneRef = useRef<ReservoirScene | null>(null);
  const reservoirStatusesRef = useRef<ReservoirStatus[]>([]);
  const temperatureDataRef = useRef(temperatureData);
  const playingRef = useRef(timeline.playing);

  // 空域快照：直接顯示全部（isFlightActive 負責時間過濾）
  const displayedFlights = allFlights;

  flightsRef.current = displayedFlights;
  shipsRef.current = ships;
  // timeRef 不走 React 4Hz 節流；直接訂閱 timeStore 維持 60Hz（見下方 useEffect）
  renderModeRef.current = renderMode;
  isDarkThemeRef.current = isDarkTheme;
  showTrailsRef.current = showTrails;
  railDataRef.current = railData;
  lighthousePositionsRef.current = lighthousePositions;
  thsrPillarDataRef.current = thsrPillarData;
  traPillarDataRef.current = traPillarData;
  metroPillarDataRef.current = metroPillarData;
  airportPillarDataRef.current = airportPillarData;
  portPillarDataRef.current = portPillarData;
  temperatureDataRef.current = temperatureData;
  playingRef.current = timeline.playing;

  // 上面這些 ref 餵 3D 圖層；值換了就叫醒重畫一次（PF-9：明確 deps，取代
  // useThreeJsLayers 以前「無 deps effect 每次 App render 比對 ref」的隱性依賴）
  useEffect(() => {
    requestThreeRepaint();
  }, [
    displayedFlights, ships, renderMode, isDarkTheme, showTrails, railData, lighthousePositions,
    thsrPillarData, traPillarData, metroPillarData, airportPillarData, portPillarData,
    temperatureData, timeline.playing,
  ]);

  // 60Hz 同步 timeRef 給各 RAF 動畫迴圈使用（不經 React re-render）
  useEffect(() => {
    // 訂閱後立刻補讀：useTimeline 的 mount effect 可能已先 setTime，之後的訂閱不會收到舊事件
    timeRef.current = timeStore.getTime();
    return timeStore.subscribe((t) => { timeRef.current = t; });
  }, []);

  const { activeTrainsRef } = useRailEngine(railData, layerVisibility.rail);
  const { activeBusesRef, loadDay: loadBusTrailDay } = useBusLayer(layerVisibility.busLive, timeline.timeMode);
  const { activeBusesRef: activeBusesIntercityRef, loadDay: loadBusIntercityTrailDay } =
    useBusIntercityLayer(layerVisibility.busIntercityLive, timeline.timeMode);
  const { activeBusesRef: activeBusesTouristShuttleRef, loadDay: loadTouristShuttleTrailDay } =
    useTouristShuttleLayer(layerVisibility.touristShuttleLive, timeline.timeMode);

  // ── 垃圾車（高雄主城，60s polling 軌跡 + 後端去噪/stop snapping）+ 音符特效 ──
  const { trailsRef: wasteTrailsRef, count: wasteCount, loadDay: loadWasteTrailDay } =
    useWasteLayer(layerVisibility.wasteTruck, timeline.timeMode, ["高雄市", "臺南市"]);

  // ── 垃圾車表定（22 城時刻表動畫，獨立於 GPS 圖層；day-of-week 驅動）──
  // cities（8 區分組 toggle）由 hook 自己從 store 讀
  const { routesRef: wasteScheduleRoutesRef } =
    useWasteScheduleLayer(layerVisibility.wasteSchedule);

  // ── 垃圾處理設施 / 投放點（靜態，第一個 sub-toggle 開時 lazy fetch） ──
  const wasteFacilityVis =
    layerVisibility.wfIncinerator || layerVisibility.wfLandfill || layerVisibility.wfLandfillCoastal
    || layerVisibility.wfTransfer || layerVisibility.wfMedical || layerVisibility.wfMonitoring
    || layerVisibility.wfRecycling || layerVisibility.wfScrapYard || layerVisibility.wfOther;
  const wasteDisposalVis =
    layerVisibility.wdClothes || layerVisibility.wdMixed
    || layerVisibility.wdRecyclingContainer || layerVisibility.wdBattery;
  const { byType: wasteFacilityByType } = useWasteFacilityLayer(wasteFacilityVis);
  const { byType: wasteDisposalByType } = useWasteDisposalPointLayer(wasteDisposalVis);
  const wasteFacilityByTypeRef = useRef(wasteFacilityByType);
  wasteFacilityByTypeRef.current = wasteFacilityByType;
  const wasteDisposalByTypeRef = useRef(wasteDisposalByType);
  wasteDisposalByTypeRef.current = wasteDisposalByType;
  useEffect(() => { requestThreeRepaint(); }, [wasteFacilityByType]);

  // 公車 replay: 跨日載入歷史軌跡（訂閱日期粒度，避免 currentTime cascade）
  useEffect(() => {
    if (!layerVisibility.busLive || timeline.timeMode !== "replay") return;
    const handler = (dayStr: string) => {
      if (dayStr) loadBusTrailDay(dayStr);
    };
    handler(timeStore.getDateKey());
    return timeStore.subscribeDate(handler);
  }, [timeline.timeMode, layerVisibility.busLive, loadBusTrailDay]);

  // 公路客運 replay: 同步
  useEffect(() => {
    if (!layerVisibility.busIntercityLive || timeline.timeMode !== "replay") return;
    const handler = (dayStr: string) => {
      if (dayStr) loadBusIntercityTrailDay(dayStr);
    };
    handler(timeStore.getDateKey());
    return timeStore.subscribeDate(handler);
  }, [timeline.timeMode, layerVisibility.busIntercityLive, loadBusIntercityTrailDay]);

  // 台灣好行 replay: 同步
  useEffect(() => {
    if (!layerVisibility.touristShuttleLive || timeline.timeMode !== "replay") return;
    const handler = (dayStr: string) => {
      if (dayStr) loadTouristShuttleTrailDay(dayStr);
    };
    handler(timeStore.getDateKey());
    return timeStore.subscribeDate(handler);
  }, [timeline.timeMode, layerVisibility.touristShuttleLive, loadTouristShuttleTrailDay]);

  // 垃圾車 replay: 載入 timeline 當天整日軌跡；live 則維持近 60 分鐘 polling
  useEffect(() => {
    if (!layerVisibility.wasteTruck || timeline.timeMode !== "replay") return;
    const handler = (dayStr: string) => {
      if (dayStr) loadWasteTrailDay(dayStr);
    };
    handler(timeStore.getDateKey());
    return timeStore.subscribeDate(handler);
  }, [timeline.timeMode, layerVisibility.wasteTruck, loadWasteTrailDay]);

  const { h3DataMap, loadResolution } = useH3Data();
  const { demographicsDataMap, loadDemographicsResolution } = useDemographicsH3();
  const { getCells: getYearlyCells, loadYear: loadDemoYear } = useDemographicsYearlyH3();

  // ── Intel Panel（即時情報，IconRail 開關） ──
  const [intelOpen, setIntelOpen] = useState(false);
  // 外部面板開啟時 +1，IconRailSidebar 收起 Layers/Locations
  const [railCloseEpoch, setRailCloseEpoch] = useState(0);
  // ── Monitor Mode（戰情看板，底部上拉） ──
  const [monitorOpen, setMonitorOpen] = useState(false);
  // Monitor 呈現模式：split（右半邊，2026-08-20 起為預設）/ dock（底部浮層）/ wall（近全屏）
  const [monitorMode, setMonitorMode] = useState<MonitorMode>("split");
  const splitActive = !isMobile && monitorOpen && monitorMode === "split";
  /**
   * 進入 split 時把鏡頭帶到「台灣整島落在左半可視區」的預設視角，並套用視野讓位。
   *
   * 兩件事**必須在同一個動畫裡**：分成 `easeTo({padding})` ＋ `flyTo({center})`
   * 兩個 effect 的話，後發的 flyTo 會立刻取消前一個 easeTo，padding 過渡半路夭折。
   *
   * deps 只有 splitActive → 之後手動平移縮放不會被拉回；退出 split 不還原視角，
   * 只把 padding 歸零（視野讓位是 dock 造成的，dock 收起來就該還原）。
   */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const right = splitActive ? MONITOR_SPLIT_DOCK.mapPaddingRight : 0;
    const padding = { left: 0, top: 0, bottom: 0, right };
    if (splitActive && MONITOR_SPLIT_CAMERA.autoFrame) {
      map.flyTo({
        center: MONITOR_SPLIT_CAMERA.center,
        zoom: MONITOR_SPLIT_CAMERA.zoom,
        pitch: MONITOR_SPLIT_CAMERA.pitch,
        bearing: MONITOR_SPLIT_CAMERA.bearing,
        duration: MONITOR_SPLIT_CAMERA.durationMs,
        padding,
      });
      return;
    }
    // 沒有要飛（autoFrame 關掉、或正在退出 split）→ 只處理 padding，且沒變就別動
    if (right === 0 && !map.getPadding().right) return;
    map.easeTo({ padding, duration: 400 });
  }, [splitActive]);
  const satConsole = useSatelliteConsole();
  const satManeuvers = useSatelliteManeuvers(satConsole.open);
  const maneuverNorads = useMemo(() => {
    const s = new Set<number>();
    for (const m of satManeuvers.rows) s.add(m.norad_id);
    return s;
  }, [satManeuvers]);
  // 打開 Console 時：飛去台灣俯瞰 + 自動打開 Taiwan 圖層（其餘 CN 群維持使用者既有設定）
  const satConsoleOpen = satConsole.open;
  useEffect(() => {
    if (!satConsoleOpen) return;
    const map = mapRef.current;
    if (map) map.flyTo({ center: [121.5, 24.5], zoom: 4.5, pitch: 0, bearing: 0, speed: 1.0 });
    // 自動開 Taiwan toggle（Console 開啟 = 想看 TW 衛星）
    setLayerVisibility((prev) => (prev.satellitesTaiwan ? prev : { ...prev, satellitesTaiwan: true }));
  }, [satConsoleOpen]);

  // ── App 大模式：即時 vs 歷史長時序 ──
  const [appMode, setAppMode] = useState<AppMode>("realtime");
  researchHistoricalModeRef.current = appMode === "historical";
  const [historicalYear, setHistoricalYear] = useState<number>(113); // 民國年
  const [historicalMonth, setHistoricalMonth] = useState<number>(1); // 1~12（月/日粒度時用）
  const [historicalDay, setHistoricalDay] = useState<number>(1);     // 1~31（日粒度時用）
  const [historicalPlaying, setHistoricalPlaying] = useState<boolean>(false);
  const [historicalSpeed, setHistoricalSpeed] = useState<number>(1); // 倍速
  const [historicalGranularity, setHistoricalGranularity] = useState<HistoricalGranularity>("year");
  // 房地產時間軸：季/月/週 粒度 + 連續日期游標 ts（grid 按季、point 月/週漸入漸出）
  const [reGran, setReGran] = useState<ReGran>("quarter");
  const [reCursorTs, setReCursorTs] = useState<number>(RANGE_END);
  // 房地產任一 layer 開啟（決定歷史時間軸是否顯示 RE 季/月/週 控制）
  const realEstateActive =
    layerVisibility.realEstateRentalGrid || layerVisibility.realEstateRentalPoint ||
    layerVisibility.realEstateSaleGrid || layerVisibility.realEstateSalePoint ||
    layerVisibility.realEstatePresaleGrid || layerVisibility.realEstatePresalePoint;
  // 民國年。114/115（2025/2026）是為共機活動區加的 —— 人口 104~113、
  // 火災 111~113 在那兩年沒有資料，但「該年該圖層沒東西」本來就是常態
  //（例如火災在 104~110 也是空的），不需要為此拆成 per-layer 年份清單。
  const HISTORICAL_YEARS = useMemo(
    () => [104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115],
    [],
  );
  // 火災資料覆蓋範圍（民國 111~113）— 月/日推進的上限
  const FIRE_MAX_YEAR = 113;
  // 共機活動區與 Global Events 都有 115 年（2026）資料。開著任一時，
  // 月/日推進要能走到 115；只有火災時仍維持原本的 113 上限。
  const monthDayMaxYear = layerVisibility.plaActivity || layerVisibility.globalEvents
    ? 115
    : FIRE_MAX_YEAR;

  // 歷史模式自動播放：依粒度推進年/月/日，到頂暫停
  // （房地產的播放交給 useRealEstateTimeline 的 RAF 引擎，這裡略過）
  useEffect(() => {
    if (appMode !== "historical" || !historicalPlaying || realEstateActive) return;
    const interval = Math.max(200, 2000 / historicalSpeed);
    const yearMax = HISTORICAL_YEARS[HISTORICAL_YEARS.length - 1] ?? 113;

    const id = window.setInterval(() => {
      if (historicalGranularity === "year") {
        setHistoricalYear((y) => {
          if (y >= yearMax) {
            setHistoricalPlaying(false);
            return y;
          }
          return y + 1;
        });
      } else if (historicalGranularity === "month") {
        setHistoricalMonth((m) => {
          if (m < 12) return m + 1;
          // roll over to next year, month 1
          let stop = false;
          setHistoricalYear((y) => {
            if (y >= monthDayMaxYear) {
              stop = true;
              return y;
            }
            return y + 1;
          });
          if (stop) {
            setHistoricalPlaying(false);
            return m;
          }
          return 1;
        });
      } else {
        // day
        setHistoricalDay((d) => {
          // 用 AD Date 算下一天，自動處理大小月與閏年
          const ad = new Date(historicalYear + 1911, historicalMonth - 1, d + 1);
          const ny = ad.getFullYear() - 1911;
          const nm = ad.getMonth() + 1;
          const nd = ad.getDate();
          if (ny > monthDayMaxYear) {
            setHistoricalPlaying(false);
            return d;
          }
          if (ny !== historicalYear) setHistoricalYear(ny);
          if (nm !== historicalMonth) setHistoricalMonth(nm);
          return nd;
        });
      }
    }, interval);
    return () => window.clearInterval(id);
  }, [appMode, historicalPlaying, historicalSpeed, historicalGranularity, historicalYear, historicalMonth, HISTORICAL_YEARS, monthDayMaxYear, realEstateActive]);

  // 切到 historical mode 時，記住既有 layerVisibility 並切到「歷史專屬」可見集合；
  // 切回 realtime 時還原。避免使用者在歷史模式看到大量無法解讀的即時圖層。
  const layerVisBeforeHistoricalRef = useRef<LayerVisibility | null>(null);
  useEffect(() => {
    if (restoringMemberSceneRef.current) { layerVisBeforeHistoricalRef.current = null; return; }
    if (appMode === "historical") {
      if (layerVisBeforeHistoricalRef.current === null) {
        layerVisBeforeHistoricalRef.current = layerVisibilityRef.current;
      }
      // 全部關掉、預設打開人口。共機活動區例外 —— 它本來就是逐日回顧型資料，
      // 在歷史模式完全可解讀，關掉反而是把使用者剛開的圖層吃掉
      const current = layerVisibilityRef.current;
      const allOff = { ...current };
      for (const k of Object.keys(allOff) as (keyof LayerVisibility)[]) {
        allOff[k] = false;
      }
      setLayerVisibility(statisticsDisplayModeStore.admitVisibility({
        ...allOff,
        popCount: true,
        plaActivity: current.plaActivity,
        globalEvents: current.globalEvents,
      }));
    } else {
      const snapshot = layerVisBeforeHistoricalRef.current;
      if (snapshot) {
        const sanitized = { ...snapshot };
        for (const key of lockedKeysRef.current) {
          if (sanitized[key]) sanitized[key] = false;
        }
        setLayerVisibility(statisticsDisplayModeStore.admitVisibility(sanitized));
        layerVisBeforeHistoricalRef.current = null;
      }
    }
    // setLayerVisibility / layerVisibilityRef 都是 stable
  }, [appMode]);

  // 歷史模式（globalEvents 開啟時）會透過 timeline.jumpToTime 把共用 timeStore 撥到
  // 歷史期間（見下方 globalEventsHistoricalSnapshot effect）。切回 realtime 時若不還原，
  // 所有訂閱 timeStore／subscribeWindowDateKeys／subscribeDate 的即時圖層與 IntelPanel
  // 新聞都會停在歷史日期。比照上面的 layerVisBeforeHistoricalRef：進入歷史模式時快照，
  // 離開時還原（live 直接切回 live；replay 用 jumpToTime 精確還原原本的 cursor）。
  const timelineBeforeHistoricalRef = useRef<TimelineModeSnapshot | null>(null);
  useEffect(() => {
    if (restoringMemberSceneRef.current) { timelineBeforeHistoricalRef.current = null; return; }
    if (appMode === "historical") {
      if (timelineBeforeHistoricalRef.current === null) {
        timelineBeforeHistoricalRef.current = { timeMode: timeline.timeMode, currentTime: timeStore.getTime() };
      }
    } else {
      const snapshot = timelineBeforeHistoricalRef.current;
      if (snapshot) {
        restoreTimelineSnapshot(snapshot, { setTimeMode: timeline.setTimeMode, jumpToTime: timeline.jumpToTime });
        timelineBeforeHistoricalRef.current = null;
      }
    }
    // 只依 appMode 觸發（比照上方 layerVisBeforeHistoricalRef）；timeline.setTimeMode /
    // timeline.jumpToTime 在效果實際執行當下讀取，不需要也不應該讓 rangeDays 等次要依賴
    // 觸發額外重跑。
  }, [appMode]);

  // 房地產時間軸 / 「點」CustomLayer 的 hook 已搬進 LayerHost
  //（useRealEstateTimeline / useRealEstatePointsLayer，見 layerHookRegistry）
  const stopHistorical = useCallback(() => setHistoricalPlaying(false), []);

  const { socioDataMap, loadSocioResolution } = useH3Socioeconomic();
  const { spatialDataMap, loadSpatialResolution } = useH3SpatialEconomy();

  // H3 resolution state (driven by zoom) — 必須在 useYoubikeH3 之前宣告
  const [h3Resolution, setH3Resolution] = useState(7);
  const [demoResolution, setDemoResolution] = useState(7);

  const { getCellsForTime: getYoubikeCellsForTime } = useYoubikeH3(layerVisibility.youbikeFullness);

  // 立體圖層與地圖點擊看的是「地圖實際該畫的」：兩地並排期間其他圖層全部停畫
  const drawnVisibilityRef = useMemo(() => ({ get current() { return drawnVisibility(layerVisibilityRef.current); } }), [layerVisibilityRef]);
  const {
    flightSceneRef, shipSceneRef, railSceneRef, busSceneRef,
    busIntercitySceneRef,
    touristShuttleSceneRef,
    wasteTruckSceneRef,
    wasteScheduleSceneRef,
    wasteFacilityLayerRef,
    addFlightLayer,
    addAllLayers,
  } = useThreeJsLayers({
    timeRef, flightsRef, renderModeRef, isDarkThemeRef, showTrailsRef,
    shipsRef, activeTrainsRef, activeBusesRef, activeBusesIntercityRef, activeBusesTouristShuttleRef, wasteTrailsRef,
    wasteScheduleRoutesRef,
    wasteFacilityByTypeRef, railDataRef,
    lighthousePositionsRef, thsrPillarDataRef, traPillarDataRef, metroPillarDataRef,
    airportPillarDataRef, portPillarDataRef, temperatureDataRef,
    playingRef, layerVisibilityRef: drawnVisibilityRef,
  });

  const { tooltipInfo, setTooltipInfo, trainTooltipInfo, busTooltipInfo, wasteScheduleTooltipInfo, realEstateTooltipInfo, featureInfo, setFeatureInfo, bindEvents, invalidateFeatureRequest, featureRequest, unclaimedClickRef, globeCountryPeekRef } =
    useMapInteraction(mapRef, flightSceneRef, flightsRef, timeRef, railSceneRef, busSceneRef, shipSceneRef, drawnVisibilityRef, reservoirSceneRef, wasteScheduleSceneRef, touristShuttleSceneRef, busIntercitySceneRef, wasteTruckSceneRef);

  useEffect(() => {
    if (placesCompareActive) setFeatureInfo(null); // 原本點開的資訊卡屬於已停畫的圖層
    requestThreeRepaint();
  }, [placesCompareActive, setFeatureInfo]);

  // Allen auth changes first remove the private source in its host. This derived state also
  // hides a previously selected Allen feature in the same render, before its cleanup effect
  // runs, so neither popup nor selected-feature halo can linger after logout.
  const coralUiFeatureInfo = coralSafeFeatureInfo(
    featureInfo,
    allenCoralAccess.allowed,
    layerVisibility.allenCoralAtlas,
  );
  const jpWaterUiFeatureInfo = coralUiFeatureInfo && isJpWaterPrivateLayer(coralUiFeatureInfo.layerType)
    && (!jpWaterPrivateAccess.allowed || !layerVisibility[coralUiFeatureInfo.layerType])
    ? null
    : coralUiFeatureInfo;
  const soilUiFeatureInfo = jpWaterUiFeatureInfo && isSoilLiquefactionPrivateLayer(jpWaterUiFeatureInfo.layerType)
    && (!soilLiquefactionPrivateAccess.allowed || !layerVisibility[jpWaterUiFeatureInfo.layerType])
    ? null
    : jpWaterUiFeatureInfo;
  const bssUiFeatureInfo = soilUiFeatureInfo && isBssBridgePrivateLayer(soilUiFeatureInfo.layerType)
    && (!bssBridgePrivateAccess.allowed || !layerVisibility[soilUiFeatureInfo.layerType])
    ? null
    : soilUiFeatureInfo;
  const bridgeUiFeatureInfo = bssUiFeatureInfo && isBridgeResiliencePrivateLayer(bssUiFeatureInfo.layerType)
    && (!bridgeResiliencePrivateAccess.allowed || !layerVisibility[bssUiFeatureInfo.layerType])
    ? null
    : bssUiFeatureInfo;
  const privateUiFeatureInfo = bridgeUiFeatureInfo && isBusCrowdingSimPrivateLayer(bridgeUiFeatureInfo.layerType)
    && (!busCrowdingSimPrivateAccess.allowed || !layerVisibility.busCrowdingSim)
    ? null
    : bridgeUiFeatureInfo;
  useEffect(() => {
    const onAllenAccessDenied = () => {
      setLayerVisibility((prev) => prev.allenCoralAtlas ? { ...prev, allenCoralAtlas: false } : prev);
      if (isAllenCoralPrivateFeature(featureInfo)) setFeatureInfo(null);
      showTransientNotice("Allen 私人資料存取失敗，已清除圖層；這不是沒有珊瑚或沒有製圖 coverage。");
    };
    const clearAllenSelection = () => setFeatureInfo(current => isAllenCoralPrivateFeature(current) ? null : current);
    window.addEventListener("allen-coral-access-denied", onAllenAccessDenied);
    window.addEventListener("allen-coral-selection-clear", clearAllenSelection);
    return () => {
      window.removeEventListener("allen-coral-access-denied", onAllenAccessDenied);
      window.removeEventListener("allen-coral-selection-clear", clearAllenSelection);
    };
  }, [featureInfo, setFeatureInfo, setLayerVisibility]);
  useEffect(() => {
    if (!allenCoralAccess.allowed && layerVisibility.allenCoralAtlas) {
      setLayerVisibility((prev) => ({ ...prev, allenCoralAtlas: false }));
    }
    if (featureInfo && coralUiFeatureInfo === null && isAllenCoralPrivateFeature(featureInfo)) {
      setFeatureInfo(null);
    }
  }, [allenCoralAccess.allowed, layerVisibility.allenCoralAtlas, featureInfo, coralUiFeatureInfo, setFeatureInfo, setLayerVisibility]);
  useEffect(() => {
    const clearPrivateWater = () => {
      setLayerVisibility((current) => {
        let changed = false;
        const next = { ...current };
        for (const key of JP_WATER_PRIVATE_LAYER_KEYS) {
          if (next[key]) { next[key] = false; changed = true; }
        }
        return changed ? next : current;
      });
      setFeatureInfo((current) => current && isJpWaterPrivateLayer(current.layerType) ? null : current);
    };
    const onAccessDenied = () => {
      clearPrivateWater();
      showTransientNotice("日本水資源私人存取失敗，已清除圖層與選取結果。");
    };
    const clearPrivateWaterSelection = () => setFeatureInfo((current) => current && isJpWaterPrivateLayer(current.layerType) ? null : current);
    window.addEventListener(JP_WATER_ACCESS_DENIED_EVENT, onAccessDenied);
    window.addEventListener("jp-water-selection-clear", clearPrivateWaterSelection);
    return () => {
      window.removeEventListener(JP_WATER_ACCESS_DENIED_EVENT, onAccessDenied);
      window.removeEventListener("jp-water-selection-clear", clearPrivateWaterSelection);
    };
  }, [setFeatureInfo, setLayerVisibility]);
  useEffect(() => {
    if (jpWaterPrivateAccess.allowed) return;
    setLayerVisibility((current) => {
      let changed = false;
      const next = { ...current };
      for (const key of JP_WATER_PRIVATE_LAYER_KEYS) {
        if (next[key]) { next[key] = false; changed = true; }
      }
      return changed ? next : current;
    });
    if (featureInfo && isJpWaterPrivateLayer(featureInfo.layerType)) setFeatureInfo(null);
  }, [featureInfo, jpWaterPrivateAccess.allowed, setFeatureInfo, setLayerVisibility]);
  useEffect(() => {
    const clearPrivateSoil = () => {
      setLayerVisibility((current) => {
        let changed = false;
        const next = { ...current };
        for (const key of SOIL_LIQUEFACTION_PRIVATE_LAYER_KEYS) {
          if (next[key]) { next[key] = false; changed = true; }
        }
        return changed ? next : current;
      });
      setFeatureInfo((current) => current && isSoilLiquefactionPrivateLayer(current.layerType) ? null : current);
    };
    const onAccessDenied = () => {
      clearPrivateSoil();
      showTransientNotice("土壤液化私人存取失敗，已清除圖層與選取結果；這不代表該處沒有液化潛勢資料。");
    };
    const clearPrivateSoilSelection = () => setFeatureInfo((current) => current && isSoilLiquefactionPrivateLayer(current.layerType) ? null : current);
    window.addEventListener(SOIL_LIQUEFACTION_ACCESS_DENIED_EVENT, onAccessDenied);
    window.addEventListener(SOIL_LIQUEFACTION_SELECTION_CLEAR_EVENT, clearPrivateSoilSelection);
    return () => {
      window.removeEventListener(SOIL_LIQUEFACTION_ACCESS_DENIED_EVENT, onAccessDenied);
      window.removeEventListener(SOIL_LIQUEFACTION_SELECTION_CLEAR_EVENT, clearPrivateSoilSelection);
    };
  }, [setFeatureInfo, setLayerVisibility]);
  useEffect(() => {
    if (soilLiquefactionPrivateAccess.allowed) return;
    setLayerVisibility((current) => {
      let changed = false;
      const next = { ...current };
      for (const key of SOIL_LIQUEFACTION_PRIVATE_LAYER_KEYS) {
        if (next[key]) { next[key] = false; changed = true; }
      }
      return changed ? next : current;
    });
    if (featureInfo && isSoilLiquefactionPrivateLayer(featureInfo.layerType)) setFeatureInfo(null);
  }, [featureInfo, soilLiquefactionPrivateAccess.allowed, setFeatureInfo, setLayerVisibility]);
  useEffect(() => {
    const clearPrivateBss = () => {
      setLayerVisibility((current) => {
        let changed = false;
        const next = { ...current };
        for (const key of BSS_BRIDGE_PRIVATE_LAYER_KEYS) {
          if (next[key]) { next[key] = false; changed = true; }
        }
        return changed ? next : current;
      });
      setFeatureInfo((current) => current && isBssBridgePrivateLayer(current.layerType) ? null : current);
    };
    const onAccessDenied = () => {
      clearPrivateBss();
      showTransientNotice("橋梁研究私人存取失敗，已清除圖層與選取結果；這不代表該處沒有橋梁。");
    };
    const clearPrivateBssSelection = () => setFeatureInfo((current) => current && isBssBridgePrivateLayer(current.layerType) ? null : current);
    window.addEventListener(BSS_BRIDGE_ACCESS_DENIED_EVENT, onAccessDenied);
    window.addEventListener(BSS_BRIDGE_SELECTION_CLEAR_EVENT, clearPrivateBssSelection);
    return () => {
      window.removeEventListener(BSS_BRIDGE_ACCESS_DENIED_EVENT, onAccessDenied);
      window.removeEventListener(BSS_BRIDGE_SELECTION_CLEAR_EVENT, clearPrivateBssSelection);
    };
  }, [setFeatureInfo, setLayerVisibility]);
  useEffect(() => {
    if (bssBridgePrivateAccess.allowed) return;
    setLayerVisibility((current) => {
      let changed = false;
      const next = { ...current };
      for (const key of BSS_BRIDGE_PRIVATE_LAYER_KEYS) {
        if (next[key]) { next[key] = false; changed = true; }
      }
      return changed ? next : current;
    });
    if (featureInfo && isBssBridgePrivateLayer(featureInfo.layerType)) setFeatureInfo(null);
  }, [featureInfo, bssBridgePrivateAccess.allowed, setFeatureInfo, setLayerVisibility]);
  useEffect(() => {
    const clearPrivateBridgeResilience = () => {
      setLayerVisibility((current) => {
        let changed = false;
        const next = { ...current };
        for (const key of BRIDGE_RESILIENCE_PRIVATE_LAYER_KEYS) {
          if (next[key]) { next[key] = false; changed = true; }
        }
        return changed ? next : current;
      });
      setFeatureInfo((current) => current && isBridgeResiliencePrivateLayer(current.layerType) ? null : current);
    };
    const onAccessDenied = () => {
      clearPrivateBridgeResilience();
      showTransientNotice("橋梁韌性私人存取失敗，已清除圖層與選取結果；這不代表該處沒有橋梁。");
    };
    const clearSelection = () => setFeatureInfo((current) => current && isBridgeResiliencePrivateLayer(current.layerType) ? null : current);
    window.addEventListener(BRIDGE_RESILIENCE_ACCESS_DENIED_EVENT, onAccessDenied);
    window.addEventListener(BRIDGE_RESILIENCE_SELECTION_CLEAR_EVENT, clearSelection);
    return () => {
      window.removeEventListener(BRIDGE_RESILIENCE_ACCESS_DENIED_EVENT, onAccessDenied);
      window.removeEventListener(BRIDGE_RESILIENCE_SELECTION_CLEAR_EVENT, clearSelection);
    };
  }, [setFeatureInfo, setLayerVisibility]);
  useEffect(() => {
    if (bridgeResiliencePrivateAccess.allowed) return;
    setLayerVisibility((current) => {
      let changed = false;
      const next = { ...current };
      for (const key of BRIDGE_RESILIENCE_PRIVATE_LAYER_KEYS) {
        if (next[key]) { next[key] = false; changed = true; }
      }
      return changed ? next : current;
    });
    if (featureInfo && isBridgeResiliencePrivateLayer(featureInfo.layerType)) setFeatureInfo(null);
  }, [featureInfo, bridgeResiliencePrivateAccess.allowed, setFeatureInfo, setLayerVisibility]);

  useEffect(() => {
    const onAccessDenied = () => {
      setLayerVisibility((current) => current.busCrowdingSim ? { ...current, busCrowdingSim: false } : current);
      setFeatureInfo((current) => current && isBusCrowdingSimPrivateLayer(current.layerType) ? null : current);
      showTransientNotice("公車擁擠模擬為站主限定私人資料，存取失敗，已關閉圖層；這不代表路段沒有擁擠。");
    };
    window.addEventListener(BUS_CROWDING_SIM_ACCESS_DENIED_EVENT, onAccessDenied);
    return () => window.removeEventListener(BUS_CROWDING_SIM_ACCESS_DENIED_EVENT, onAccessDenied);
  }, [setFeatureInfo, setLayerVisibility]);
  useEffect(() => {
    if (busCrowdingSimPrivateAccess.allowed) return;
    setLayerVisibility((current) => current.busCrowdingSim ? { ...current, busCrowdingSim: false } : current);
    if (featureInfo && isBusCrowdingSimPrivateLayer(featureInfo.layerType)) setFeatureInfo(null);
  }, [featureInfo, busCrowdingSimPrivateAccess.allowed, setFeatureInfo, setLayerVisibility]);

  // 中國 24 層與站主限定 PMTiles（krSeoulZoning／vnWdpca／澳門）：Range／探測被拒 → 關層並清選取（G3；review 2026-11-18 F015）。
  useEffect(() => {
    const closeKeys = (keys: readonly (keyof LayerVisibility)[]) => {
      const keySet = new Set<string>(keys);
      setLayerVisibility((current) => {
        let changed = false;
        const next = { ...current };
        for (const key of keys) {
          if (next[key]) { next[key] = false; changed = true; }
        }
        return changed ? next : current;
      });
      setFeatureInfo((current) => current && keySet.has(current.layerType) ? null : current);
    };
    const onCnDenied = () => {
      closeKeys(CN_ALL_LAYER_KEYS as readonly (keyof LayerVisibility)[]);
      showTransientNotice("中國圖層為站主限定私人資料，存取失敗，已關閉圖層與選取結果。");
    };
    const onOwnerDenied = () => {
      closeKeys(["krSeoulZoning", "vnWdpca", ...MO_ALL_LAYER_KEYS, ...HK_ALL_LAYER_KEYS] as readonly (keyof LayerVisibility)[]);
      showTransientNotice("站主限定私人圖層存取失敗，已關閉圖層與選取結果。");
    };
    window.addEventListener(CN_ACCESS_DENIED_EVENT, onCnDenied);
    window.addEventListener(OWNER_PMTILES_ACCESS_DENIED_EVENT, onOwnerDenied);
    return () => {
      window.removeEventListener(CN_ACCESS_DENIED_EVENT, onCnDenied);
      window.removeEventListener(OWNER_PMTILES_ACCESS_DENIED_EVENT, onOwnerDenied);
    };
  }, [setFeatureInfo, setLayerVisibility]);

  // 授權 HOLD 是全體使用者的 release gate，不能因 owner 或儲存的 scene/URL 繞過。
  useEffect(() => {
    setLayerVisibility((current) => {
      let changed = false;
      const next = { ...current };
      for (const key of RELEASE_HOLD_LAYERS) {
        if (next[key]) { next[key] = false; changed = true; }
      }
      return changed ? next : current;
    });
    if (featureInfo && RELEASE_HOLD_LAYERS.has(featureInfo.layerType as keyof LayerVisibility)) setFeatureInfo(null);
  }, [featureInfo, setFeatureInfo, setLayerVisibility]);

  // 與 Agent 協作的分析結果點擊 → 共用右下停靠 FeatureInfoPanel。
  // 刻意不帶 coords：coords 會經 MainMapConnection 的 selection 回報成「使用者選取」給 Agent。
  // 選取圈改由 useSelectionRing 以最後一次地圖點擊位置補上。null 只關分析結果面板，不動其他圖層的。
  // G1：分析結果圖例住在「圖例」面板，沒有任何圖層開著時也要讓面板出現。
  const hasAnalysisLegend = useAnalysisLegend().entries.length > 0;
  const handleAnalysisResultFeature = useCallback((properties: AnalysisResultPanelProperties | null) => {
    if (properties) {
      // 同一次點擊裡 useMapInteraction 可能已啟動 raster／GFW 非同步 probe；分析結果接手面板後作廢它們。
      invalidateFeatureRequest();
      setFeatureInfo({ layerType: "analysisResult", properties });
    } else setFeatureInfo((current) => current?.layerType === "analysisResult" ? null : current);
  }, [setFeatureInfo, invalidateFeatureRequest]);
  // 比較右圖的選取／清除：先作廢主地圖仍在路上的 raster／GFW 非同步 probe，免得晚回來蓋掉右圖剛選的 popup
  const handleRightFeatureInfo = useCallback((info: FeatureInfo | null) => {
    invalidateFeatureRequest();
    setFeatureInfo(info);
  }, [setFeatureInfo, invalidateFeatureRequest]);
  // 全球事件 popup 的「可能相關報導」清單點一則 → popup 換成那一則（只有清單用，INTEL 選取不經過這裡）。
  useEffect(() => {
    globalEventsViewStore.setPopupOpener(({ properties, coords }) => {
      invalidateFeatureRequest();
      setFeatureInfo({ layerType: "globalEvent", properties, coords });
    });
    return () => globalEventsViewStore.setPopupOpener(null);
  }, [setFeatureInfo, invalidateFeatureRequest]);

  // ── 水庫 context 動態疊層 + panel 資料 ──
  // 點水庫（waterDam / waterReservoirPoly）且 feature 帶 compare_id → 打 get_reservoir_context
  const activeReservoirId: number | null = (() => {
    if (!featureInfo) return null;
    if (featureInfo.layerType !== "waterDam" && featureInfo.layerType !== "waterReservoirPoly") return null;
    const id = featureInfo.properties.compare_id;
    return typeof id === "number" && id > 0 ? id : null;
  })();
  const reservoirContext = useReservoirContextLayer(mapRef, activeReservoirId);
  // 領土格原型（proto/h3-territory）：面板開著才鋪格子；左側面板寫 territoryStore，這裡只接地圖
  useTerritoryGridLayer(mapRef, mapStyleId, isDarkTheme);
  // 領土卡與停靠 popup 互斥：後開的關掉前一個。同一次點擊兩邊都開（點到格子上方的點位）時保留 popup：點位是更具體的目標
  const { selected: territorySelected, open: territoryOpen, activeKey: territoryActiveKey, profileCode: territoryProfileCode } = useTerritory();
  useTownProfilePreload();
  const exclusivePrevRef = useRef<{ fi: unknown; ts: unknown }>({ fi: null, ts: null });
  useEffect(() => {
    const prev = exclusivePrevRef.current;
    const fiOpened = featureInfo && featureInfo !== prev.fi;
    const tsOpened = territorySelected && territorySelected !== prev.ts;
    exclusivePrevRef.current = { fi: featureInfo, ts: territorySelected };
    if (fiOpened && territorySelected) {
      territoryStore.select(null);
    } else if (tsOpened && featureInfo) {
      setFeatureInfo(null);
    }
  }, [featureInfo, territorySelected, setFeatureInfo]);

  // 點選光暈 + 水庫水位計 + 水資源 12 層的 hook 已搬進 LayerHost
  //（useSelectedFeatureHalo / useReservoirStatusLayer / useRainGauge… 見 layerHookRegistry）

  // News 三軸 filter 已無 App 端消費者：圖層在 LayerHost、兩個情報面板
  // 各自 per-key 訂閱同一個 store slot（見 hooks/useNewsFilter.ts）。

  // ── Energy MVP（Phase C/D/E）──
  // dashboard 共用：HUD + region bars 不同時 toggle 也只拉一次。
  // ⚠️ 留在 App：`dataRef` 是餵給 LayerHost 的 usePowerRegionBarsLayer 的跨 hook 依賴
  //（見 HOOKS_IN_APP_LEDGER），經 hostDeps 傳下去。
  const energyDashboardActive =
    layerVisibility.powerStatusHud || layerVisibility.powerRegionDemand;
  const { dataRef: powerDashboardRef } =
    usePowerDashboard(energyDashboardActive);

  // 能源 20 層 / 化石燃料 / 畜牧 / 電力光暈 / 航空管制 / 無人機 / 環境污染、
  // HAZARD、地震、全球氣候、世界、災防告警的 hook 全部搬進 LayerHost（見 layerHookRegistry）。
  // 雲林 POC 覆蓋分析 5 layer 改 PMTiles — 由 overlayRegistry pmtiles 設定自動處理

  // ── 地震回放（scoped 播放器，時鐘在 earthquakeReplayClock，不掛 timeStore）──
  //    state 留在 App（EarthquakeReplayPanel 綁它），圖層本體在 LayerHost
  const [eqReplaySelectedId, setEqReplaySelectedId] = useState<string | null>(null);
  const [eqReplayPlaying, setEqReplayPlaying] = useState(false);
  const stopEqReplay = useCallback(() => setEqReplayPlaying(false), []);

  // ── 共機活動區（航跡示意圖向量化；依日期回放 + 30/60/90/120 天疊加）──
  //
  // 歷史模式走 HistoricalTimeline 的 年/月/日；這個 state 本身不寫 timeStore，
  // 所以共機活動區要自己把日期算成視窗結束日交給圖層；同時停掉圖層自己的回放，
  // 避免兩個 clock 互相打架（歷史時間軸的 ▶ 推進日期 = 疊加視窗往前滑，本身就是一種回放）。
  // ⚠️ 這只適用共機活動區：globalEvents 開啟時（見下方 globalEventsHistoricalSnapshot
  // effect）仍會透過 timeline.jumpToTime 把年/月/日換算成 snapshot 寫進共用 timeStore，
  // 因此上方 timelineBeforeHistoricalRef 才需要在進出歷史模式時快照／還原。
  const plaHistoricalDate = useMemo(() => {
    if (appMode !== "historical") return null;
    const y = historicalYear + 1911;
    const today = todayTaiwan();
    const clamp = (d: string) => (d > today ? today : d);
    const pad = (n: number) => String(n).padStart(2, "0");
    if (historicalGranularity === "day") {
      return clamp(`${y}-${pad(historicalMonth)}-${pad(historicalDay)}`);
    }
    // 年/月粒度取該區間最後一天（未來日期夾到今天），視窗才涵蓋整段
    const end =
      historicalGranularity === "month"
        ? new Date(y, historicalMonth, 0)
        : new Date(y, 11, 31);
    return clamp(
      `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}`,
    );
  }, [appMode, historicalYear, historicalMonth, historicalDay, historicalGranularity]);

  // Global Events 沿用共用 timeStore。HistoricalTimeline 本身只管理年/月/日，
  // 因此僅在該圖層開啟時，把所選期間結束前的 snapshot 同步給 useTimeline；
  // 火災仍直接使用既有 historical state，不改其語意。
  const globalEventsHistoricalSnapshot = useMemo(() => {
    if (appMode !== "historical" || !layerVisibility.globalEvents) return null;
    return historicalPeriodSnapshot(
      historicalYear,
      historicalMonth,
      historicalDay,
      historicalGranularity,
    );
  }, [
    appMode,
    layerVisibility.globalEvents,
    historicalYear,
    historicalMonth,
    historicalDay,
    historicalGranularity,
  ]);
  useEffect(() => {
    if (!globalEventsHistoricalSnapshot) return;
    timeline.jumpToTime(globalEventsHistoricalSnapshot.cursorTime);
  }, [globalEventsHistoricalSnapshot, timeline.jumpToTime]);

  // 共機活動區 / 衛星 / 路況 / 火災 / 清潔隊 / 地形 raster / 坡度坡向 /
  // 氣象空品影像 / 壅塞 / 殯葬密度 / 溫度網格的 hook 全部搬進 LayerHost
  //（見 layerHookRegistry；hostDeps 帶入 plaHistoricalDate 等跨切面依賴）

  // ── 空氣品質色階 raster 的 product 切換（AqiProductSwitcher 綁它，state 留在 App）──
  const [aqiProduct, setAqiProduct] = useState<AqiProduct>("AQI");

  // 地圖首次渲染完成（idle 或 4s 保底）— 需在下方 waste lazy setup effect 之前宣告
  const [mapPrepared, setMapPrepared] = useState(false);
  // 時間軸「當地時間」小字用：地圖中心所在國家，只在 moveend 重算（同值 setState 不重渲）。
  // 跨時區國家（CA）先用國家預設時區，依位置選時區是多時區時間軸第 4 步。
  const [centerCountry, setCenterCountry] = useState<CountryCode | undefined>(undefined);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapPrepared) return;
    const update = () => {
      const c = map.getCenter();
      setCenterCountry(countryForMapCenter(c.lng, c.lat));
    };
    update();
    map.on("moveend", update);
    return () => { map.off("moveend", update); };
  }, [mapPrepared]);
  // 時間軸當地時間小字：單地圖＝地圖中心所在國；兩國並排＝左右兩國。當地同時刻（G2-4）時右側鐘點對齊左側國家
  // （和 state/sideClock.ts 的右側時鐘同一個換算；時間由 TimelineControls 自己算，App 不訂時間）
  const compareTimeAlign = useCompareSelector((state) => state.timeAlign);
  const localClocks = useMemo(() => {
    if (countriesCompareActive && compareRightCountry) {
      return compareTimeAlign === "local"
        ? [{ country }, { country: compareRightCountry, alignedFrom: country }]
        : [{ country: centerCountry ?? country }, { country: compareRightCountry }];
    }
    return centerCountry ? [{ country: centerCountry }] : [];
  }, [countriesCompareActive, compareRightCountry, compareTimeAlign, centerCountry, country]);

  // 選取圈（useSelectionRing）的主題色走地圖容器上的 CSS 變數，Marker DOM 直接繼承。
  useEffect(() => {
    mapRef.current?.getContainer().style.setProperty(SELECTION_RING_ACCENT_VAR, selectionRingAccent(isDarkTheme));
  }, [isDarkTheme, mapPrepared]);

  // ── 垃圾設施 / 投放點 Mapbox circle（8 個量級大子類型） ──
  // Lazy setup：任一 wf* toggle 開 + map 已 ready 才建 8 sources + 16 layers
  const wasteMapboxSetupRef = useRef(false);
  const anyWasteMapboxOn = WASTE_MAPBOX_KEYS.some((k) => layerVisibility[k]);
  useEffect(() => {
    if (!anyWasteMapboxOn || wasteMapboxSetupRef.current) return;
    const map = mapRef.current;
    if (!styleReady(map)) return;
    setupWasteMapboxLayers(map, {
      isDark: isDarkTheme,
      onFeatureClick: setFeatureInfo,
    });
    wasteMapboxSetupRef.current = true;
    // setup 完立刻把目前 byType / visibility / params 同步進去
    syncWasteMapboxData(map, wasteFacilityByTypeRef.current ?? new Map(), wasteDisposalByType);
    syncWasteMapboxVisibility(map, layerVisibilityRef.current);
    syncWasteMapboxParams(map, layerParamRefs.wasteSubParams.current);
  }, [anyWasteMapboxOn, mapPrepared, isDarkTheme, wasteDisposalByType]);
  useEffect(() => {
    const map = mapRef.current;
    if (!styleReady(map) || !wasteMapboxSetupRef.current) return;
    syncWasteMapboxData(map, wasteFacilityByType, wasteDisposalByType);
  }, [wasteFacilityByType, wasteDisposalByType]);
  // G005：換底圖（dark/light）會清掉自訂 layer，setup 旗標卻仍為 true → style.load 後重建
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const onStyleLoad = () => {
      if (!wasteMapboxSetupRef.current) return;
      rebuildWasteMapboxLayers(
        map,
        { isDark: isDarkThemeRef.current, onFeatureClick: setFeatureInfo },
        {
          facilityByType: wasteFacilityByTypeRef.current ?? new Map(),
          disposalByType: wasteDisposalByTypeRef.current,
          visibility: layerVisibilityRef.current,
          params: layerParamRefs.wasteSubParams.current,
        },
      );
    };
    map.on("style.load", onStyleLoad);
    return () => { map.off("style.load", onStyleLoad); };
  }, [mapPrepared]);
  useEffect(() => {
    const map = mapRef.current;
    if (!styleReady(map) || !wasteMapboxSetupRef.current) return;
    syncWasteMapboxVisibility(map, layerVisibility);
  }, [layerVisibility]);
  // ⚠️ 參數同步走**命令式 store 訂閱**，不經 React：13 個子層的 size/opacity/altitude
  //    只餵 Mapbox paint，沒有任何 React 狀態依賴它。掛成 useEffect + deps 的話，
  //    App 就得訂閱參數 → 拖任一 slider 整棵樹 reconcile（P4 要拆掉的正是這個）。
  //    `layerParamRefs` 的模組級訂閱者先註冊（import 時），所以這裡讀到的必定是新值。
  useEffect(() => {
    const apply = () => {
      const map = mapRef.current;
      if (!styleReady(map) || !wasteMapboxSetupRef.current) return;
      syncWasteMapboxParams(map, layerParamRefs.wasteSubParams.current);
    };
    apply();
    return layerParamsStore.subscribe(apply);
  }, []);
  useEffect(() => {
    const map = mapRef.current;
    if (!styleReady(map) || !wasteMapboxSetupRef.current) return;
    syncWasteMapboxTheme(map, isDarkTheme);
  }, [isDarkTheme]);

  // ── Derived values ──

  const preset = useMemo(() => {
    // EM-03：網址帶相機時作為「初始視角」。selectedAirport 一旦被選（地點選單／chat 跳點）
    // 就交還既有邏輯，因此使用者操作永遠優先於網址。
    const urlCam = urlStateRef.current.camera;
    if (urlCam && !selectedAirport) {
      return {
        ...DEFAULT_CAMERA,
        id: "url", name: "URL", category: "city" as const,
        center: urlCam.center, zoom: urlCam.zoom,
        pitch: urlCam.pitch, bearing: urlCam.bearing,
      };
    }
    // 分享網址只帶 c=<國碼>、不帶相機時，初始視角用該國預設相機（VPB-5：c=ie 原本停在臺北）
    const urlCountry = urlStateRef.current.country;
    if (urlCountry && urlCountry !== DEFAULT_COUNTRY && !selectedAirport) {
      const { center, zoom, pitch, bearing } = countryDef(urlCountry).camera;
      return { ...DEFAULT_CAMERA, id: "url", name: "URL", category: "city" as const, center, zoom, pitch, bearing };
    }
    return getPresetById(selectedAirport) ?? DEFAULT_CAMERA;
  }, [selectedAirport]);

  const styleUrl = useMemo(() => getStyleUrl(mapStyleId), [mapStyleId]);

  // ── Map ready handler ──

  // 地圖首次渲染完成（idle 或 4s 保底）才允許 LoadingScreen 收掉，
  // 避免「資料 RPC 完成但場景還沒畫出來」的空窗 — state 宣告已上移至 waste lazy setup 前

  const [mapInstanceEvents] = useState(createMapInstanceEvents);
  const [cameraHud] = useState(createCameraHudStore);
  // 量測工具（§5.44）：獨立 store，加點不重繪 App
  const [measure] = useState(createMeasureController);
  useEffect(() => () => {
    mapInstanceEvents.dispose();
    cameraHud.dispose();
    measure.dispose();
  }, [mapInstanceEvents, cameraHud, measure]);

  const handleMapReady = (map: MapboxMap) => {
    mapRef.current = map;
    cameraHud.bind(map);
    measure.bind(map);
    addAllLayers(map);

    const updateCamera = () => {
      const c = map.getCenter();
      const z = +map.getZoom().toFixed(1);
      const lat = +c.lat.toFixed(4);
      const lng = +c.lng.toFixed(4);
      const p = +map.getPitch().toFixed(0);
      if (!privateViewRef.current) sessionTracker.logMapView(z, lat, lng, p);
    };

    // H3 zoom-based resolution switching
    const onZoomH3 = () => {
      const res = getH3Resolution(map.getZoom());
      setH3Resolution(res);
      setDemoResolution(Math.min(res, 8)); // cap at 8 for demographics
    };
    // H3 res 預載已移除 — 各 h3* subscriber（L1086 / L1105 / L1119 / L1126）會在 visibility 開啟時自行 loadResolution

    bindEvents(map);

    // 垃圾設施 / 投放點 Mapbox circle setup 已移至獨立 effect（lazy：任一 wf* toggle 開才 setup）

    // 3D 垃圾處理設施 click pick（5 sub-scene 任一命中 → popup）
    mapInstanceEvents.ready(map, {
      onStart: () => {
        sessionTracker.init("mini-taiwan-pulse");
        sessionTracker.logWithSnapshot("session_start", { appMode }, layerVisibilityRef.current);
      },
      onPrepared: () => setMapPrepared(true),
      onMove: updateCamera,
      onZoomEnd: onZoomH3,
      onClick: (e) => {
        // 選取圈的單一點擊記錄點（沒有 coords 的面板，例如 Agent 分析結果，靠它定位）
        recordSelectionClick([e.lngLat.lng, e.lngLat.lat]);
        const layer = wasteFacilityLayerRef.current;
        if (!layer) return;
        // 只在任一 facility 3D toggle 開時嘗試 pick（避免命中隱形物件）
        const v = layerVisibilityRef.current;
        if (!(v.wfIncinerator || v.wfLandfill || v.wfLandfillCoastal || v.wfTransfer || v.wfMedical || v.wfMonitoring)) return;
        const canvas = map.getCanvas();
        const hit = layer.pickFacility(
          e.point.x, e.point.y,
          canvas.clientWidth, canvas.clientHeight,
        );
        if (!hit) return;
        const r = hit.row;
        setFeatureInfo({
          layerType: "wasteFacility",
          properties: {
            kind: "facility",
            id: r.id,
            facility_name: r.facility_name,
            facility_type: r.facility_type,
            city: r.city,
            operator: r.operator,
            address: r.address,
            capacity_tpd: r.capacity_tpd,
            status: r.status,
            start_year: r.start_year,
            source_url: r.source_url,
            is_coastal: r.is_coastal,
            distance_to_sea_m: r.distance_to_sea_m,
          },
        });
      },
    });
  };

  // ── Effects ──

  // 航班資料或模式變更時重建 layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    addFlightLayer(map);
  }, [selectedAirport, viewMode]);

  // 軌道靜態線（2D Mapbox）已搬進 LayerHost 的 RailTracksHost

  // Three.js 圖層可見性由各 custom layer 內部 getIsVisible 控制
  // layers 常駐，不做 remove/re-add（避免 WebGL dispose/reinit 問題）

  // H3: load resolution when it changes
  useEffect(() => {
    if (layerVisibility.h3Population) {
      loadResolution(h3Resolution);
    }
  }, [h3Resolution, layerVisibility.h3Population, loadResolution]);

  // H3 網格上圖已搬進 LayerHost 的 H3PopulationHost

  // Demographics: load resolution when it changes
  useEffect(() => {
    if (layerVisibility.popCount || layerVisibility.indicators) {
      loadDemographicsResolution(demoResolution);
    }
  }, [demoResolution, layerVisibility.popCount, layerVisibility.indicators, loadDemographicsResolution]);

  // Historical mode: 預載當前選定年份的人口 cells
  useEffect(() => {
    if (appMode !== "historical") return;
    if (!layerVisibility.popCount && !layerVisibility.indicators) return;
    loadDemoYear(historicalYear, demoResolution);
  }, [appMode, historicalYear, demoResolution, layerVisibility.popCount, layerVisibility.indicators, loadDemoYear]);

  // Socioeconomic: load resolution when visible
  useEffect(() => {
    if (layerVisibility.socioeconomic) {
      loadSocioResolution(demoResolution);
    }
  }, [demoResolution, layerVisibility.socioeconomic, loadSocioResolution]);

  // Spatial Economy: load resolution when visible
  useEffect(() => {
    if (layerVisibility.spatialEconomy) {
      loadSpatialResolution(demoResolution);
    }
  }, [demoResolution, layerVisibility.spatialEconomy, loadSpatialResolution]);

  // 人口 / 指標 / 社經 / 空間經濟 四張網格的上圖 effect 已搬進 LayerHost
  //（PopCountHost / IndicatorsHost / SocioeconomicHost / SpatialEconomyHost）

  // YouBike 網格上圖與分鐘粒度時間訂閱都在 LayerHost 的 YoubikeHost（PF-6：不再經 App state）

  // ESC 退出拍攝模式
  useEffect(() => {
    if (!captureMode) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCaptureMode(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [captureMode]);

  // 預載進度：只顯示「預設開啟」的動態源（boot lazy 後通常只剩地圖場景）
  const loadingSteps = [
    ...(layerVisibility.flights ? [{ label: "空域 Airspace", done: !loading, count: allFlights.length }] : []),
    ...(layerVisibility.ships ? [{ label: "船舶 Ships", done: !shipsLoading, count: ships.length }] : []),
    ...(layerVisibility.rail ? [{ label: "鐵道 Rail", done: !railLoading, count: railData ? railData.systems.length : 0 }] : []),
    ...(temperatureEnabled ? [{ label: "溫度場 Temperature", done: !temperatureLoading }] : []),
    { label: "地圖場景 Map", done: mapPrepared },
  ];
  const allReady = loadingSteps.every((s) => s.done);

  // 開站畫面（design-system §5.33）：allReady → 「✓ 完成」停一下 → 遮罩淡出＋主畫面元件彈入 → 結束。
  // 30 秒 timeout：避免任一資料源掛掉導致永遠卡在 loading（直接跳到淡出）。
  const [bootPhase, setBootPhase] = useState<BootPhase>("loading");
  const [loadingTimedOut, setLoadingTimedOut] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLoadingTimedOut(true), 30_000);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (bootPhase === "loading" && loadingTimedOut) { setBootPhase("leaving"); return; }
    if (bootPhase === "loading" && allReady) { setBootPhase("done"); return; }
    if (bootPhase === "done") {
      const t = setTimeout(() => setBootPhase("leaving"), BOOT_TIMING.doneHoldMs);
      return () => clearTimeout(t);
    }
    if (bootPhase === "leaving") {
      setBootAttr("enter");
      const t = setTimeout(() => setBootPhase("gone"), BOOT_TIMING.fadeMs);
      return () => clearTimeout(t);
    }
    if (bootPhase === "gone") {
      const t = setTimeout(() => setBootAttr(null), BOOT_TIMING.enterMs);
      return () => clearTimeout(t);
    }
  }, [bootPhase, allReady, loadingTimedOut]);

  // 全部資料載入完成後自動播放（使用者按過暫停就不再自動重啟）
  useEffect(() => {
    if (allReady && timeRange.start > 0) {
      timeline.autoPlay();
    }
  }, [allReady, timeRange.start]);

  const handleMemberToggle = useCallback(() => {
    if (memberOpen) { setMemberOpen(false); return; }
    setMemberOpen(true);
    setIntelOpen(false); setMonitorOpen(false);
    satelliteConsoleStore.setOpen(false); setChatOpen(false);
    setRailCloseEpoch((value) => value + 1);
  }, [memberOpen]);

  // Z1 左側浮動面板互斥：Agent／會員／即時情報／衛星 已由 closeExternalPanels 與上方 handler 互關；
  // 地震回放是圖層旗標、開啟路徑很多，所以在這裡補上「剛打開一個 → 關掉其他」。只看由關變開，不會連鎖觸發。
  const earthquakeReplayOpen = layerVisibility.earthquakeReplay;
  // 國道看板沿線走廊（FWY-5）：從 popup 的「沿線看板」打開，圖層關掉時一併收起
  const cmsCorridor = useFreewayCmsCorridor();
  const cmsCorridorOpen = cmsCorridor.open && layerVisibility.freewayCmsReplay;
  const leftPanelsPrevRef = useRef<LeftPanelState>({ agent: false, earthquakeReplay: false, intel: false, satellite: false, member: false, cmsCorridor: false });
  useEffect(() => {
    const next: LeftPanelState = { agent: agentOpen, earthquakeReplay: earthquakeReplayOpen, intel: intelOpen, satellite: satConsoleOpen, member: memberOpen, cmsCorridor: cmsCorridorOpen };
    const toClose = leftPanelsToClose(leftPanelsPrevRef.current, next);
    // B1：地震回放從 Layers 清單打開時，比照即時情報／衛星收起左側 rail 面板，避免兩者重疊（沿線走廊同）
    const earthquakeJustOpened = (next.earthquakeReplay && !leftPanelsPrevRef.current.earthquakeReplay) || (next.cmsCorridor && !leftPanelsPrevRef.current.cmsCorridor);
    leftPanelsPrevRef.current = next;
    if (earthquakeJustOpened) setRailCloseEpoch((value) => value + 1);
    for (const key of toClose) {
      if (key === "agent") setAgentOpen(false);
      else if (key === "earthquakeReplay") setLayerVisibility((prev) => ({ ...prev, earthquakeReplay: false }));
      else if (key === "intel") setIntelOpen(false);
      else if (key === "satellite") satelliteConsoleStore.setOpen(false);
      else if (key === "cmsCorridor") freewayCmsCorridorStore.close();
      else setMemberOpen(false);
    }
  }, [agentOpen, earthquakeReplayOpen, intelOpen, satConsoleOpen, memberOpen, cmsCorridorOpen, setLayerVisibility]);

  // 沿線走廊點清單項目：飛到那塊看板並開它的 popup（選取圈跟 coords）
  const cmsPickSeq = cmsCorridor.pick?.seq ?? 0;
  useEffect(() => {
    const pick = freewayCmsCorridorStore.get().pick;
    if (!pick) return;
    const day = readyFreewayCmsDay(freewayCmsSnapshot());
    const i = day?.boardIndex.get(pick.id);
    if (!day || i === undefined) return;
    const b = day.file.boards[i]!;
    invalidateFeatureRequest();
    setFeatureInfo({ layerType: "freewayCmsReplay", properties: { id: b.id, road: b.road, dir: b.dir, mile: b.mile }, coords: [b.lon, b.lat] });
    const map = mapRef.current;
    map?.flyTo({ center: [b.lon, b.lat], zoom: Math.max(map.getZoom(), 12.5), speed: 1.4 });
  }, [cmsPickSeq, invalidateFeatureRequest, setFeatureInfo]);

  const markPrivateView = useCallback(() => {
    privateViewRef.current = true;
    window.history.replaceState(null, "", cleanUrl(window.location.pathname, localeStore.getSnapshot().locale));
  }, []);
  const captureMemberScene = (): MemberSceneSnapshot => {
    const map = mapRef.current;
    if (!map || !mapPrepared) throw new Error("地圖尚未就緒，請稍候再保存。");
    const center = map.getCenter();
    const layers = Object.entries(layerVisibilityRef.current).filter(([key, on]) => on && knownMemberKeys.has(key)).map(([key]) => key);
    const snapshot: MemberSceneSnapshot = {
      version: 1, camera: { lng: ((center.lng + 180) % 360 + 360) % 360 - 180, lat: center.lat, zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() },
      basemap: mapStyleId, layers, params: captureSceneParams(layers, layerParamsStore.getAll()),
      time: { mode: appMode, playback: timeline.timeMode, cursorISO: new Date(timeStore.getTime() * 1000).toISOString(), windowDays: timeline.rangeDays,
        ...(appMode === "historical" ? { historical: { year: historicalYear + 1911, month: historicalMonth, day: historicalDay, granularity: historicalGranularity } } : {}),
      },
    };
    const result = validateScene(snapshot);
    if (!result.ok) throw new Error(result.errors.join("；"));
    return result.value;
  };
  /**
   * 回傳的 Promise 在連動選單（統計期別、細項）也還原完才 resolve：那些值要等圖層開啟、選項載入後
   * 才能驗證（`restoreLinkedSelects`），不合法或逾時的列一併列進「略過項目」。
   */
  const restoreMemberScene = async (snapshot: MemberSceneSnapshot): Promise<string[]> => {
    const validated = validateScene(snapshot);
    if (!validated.ok) throw new Error(validated.errors.join("；"));
    if (!mapRef.current || !mapPrepared) throw new Error("地圖尚未就緒。");
    // B1 P5a：場景裡國家包圖層的參數規格要等包載入，否則還原時會被當成未知參數略過
    // 載入期間若登出／換帳號，或有更新的還原請求，這次結果作廢（不可把舊帳號的場景套回來）
    const requestToken = sceneRequestRef.current.begin();
    await ensureCountryPacks(packCountriesForKeys(validated.value.layers));
    if (!sceneRequestRef.current.isCurrent(requestToken)) return [];
    const resolved = resolveSceneRestore(validated.value, knownMemberKeys, lockedKeysRef.current, MAP_STYLES.map((style) => style.id));
    markPrivateView(); setMemberPlaceGeometry(null); restoringMemberSceneRef.current = true;
    pendingSceneDoneRef.current?.(resolved.skipped);
    const done = new Promise<string[]>((resolve) => { pendingSceneDoneRef.current = resolve; });
    setPendingMemberScene(validated.value); setAppMode(validated.value.time.mode);
    setHistoricalPlaying(false);
    return done;
  };
  useEffect(() => {
    if (!pendingMemberScene || appMode !== pendingMemberScene.time.mode) return;
    const scene = pendingMemberScene;
    const resolved = resolveSceneRestore(scene, knownMemberKeys, lockedKeysRef.current, MAP_STYLES.map((style) => style.id));
    for (const [key, values] of Object.entries(resolved.params)) for (const [name, value] of Object.entries(values)) layerParamsStore.setParamDirect(key, name, value);
    setLayerVisibility((previous) => { const next = { ...previous }; for (const key of Object.keys(next) as (keyof LayerVisibility)[]) next[key] = resolved.layers.includes(key); return next; });
    setMapStyleId(resolved.basemap);
    const historical = scene.time.historical;
    if (historical) { setHistoricalYear(historical.year - 1911); setHistoricalMonth(historical.month); setHistoricalDay(historical.day); setHistoricalGranularity(historical.granularity); }
    timeline.setRangeDays(scene.time.windowDays); timeline.pause();
    if (scene.time.mode === "realtime" && scene.time.playback === "live") timeline.setTimeMode("live");
    else timeline.jumpToTime(Date.parse(scene.time.cursorISO) / 1000);
    mapRef.current?.jumpTo({ center: [scene.camera.lng, scene.camera.lat], zoom: scene.camera.zoom, pitch: scene.camera.pitch, bearing: scene.camera.bearing });
    setFeatureInfo(null); setExpandedLayer(null);
    restoringMemberSceneRef.current = false; setPendingMemberScene(null);
    const done = pendingSceneDoneRef.current; pendingSceneDoneRef.current = null;
    void restoreLinkedSelects(resolved.linked).then((linkedSkipped) => done?.([...resolved.skipped, ...linkedSkipped]));
  }, [pendingMemberScene, appMode, knownMemberKeys, setLayerVisibility, setFeatureInfo, timeline]);

  const captureMemberPlace = (kind: "center" | "selection" | "bounds"): MemberPlaceGeometry => {
    const map = mapRef.current;
    if (!map || !mapPrepared) throw new Error("地圖尚未就緒。");
    if (kind === "selection") {
      if (!featureInfo?.coords) throw new Error("請先在地圖點選一個位置。這會保存點選座標，不代表原始資料的精確位置。");
      return { type: "Point", coordinates: [...featureInfo.coords] };
    }
    if (kind === "bounds") {
      const bounds = map.getBounds();
      if (!bounds || bounds.getWest() < -180 || bounds.getEast() > 180) throw new Error("此視野跨越換日線，請縮小或改存單點。");
      const west = bounds.getWest(), east = bounds.getEast(), south = bounds.getSouth(), north = bounds.getNorth();
      return { type: "Polygon", coordinates: [[[west, south], [east, south], [east, north], [west, north], [west, south]]] };
    }
    const center = map.getCenter();
    return { type: "Point", coordinates: [((center.lng + 180) % 360 + 360) % 360 - 180, center.lat] };
  };
  const restoreMemberPlace = (place: SavedPlace) => {
    const map = mapRef.current;
    if (!map || !mapPrepared) throw new Error("地圖尚未就緒。");
    markPrivateView(); setMemberPlaceGeometry(place.geometry);
    if (place.geometry.type === "Point") map.flyTo({ center: place.geometry.coordinates, zoom: Math.max(map.getZoom(), 13) });
    else {
      const coordinates = place.geometry.coordinates.flat();
      map.fitBounds([[Math.min(...coordinates.map((p) => p[0])), Math.min(...coordinates.map((p) => p[1]))], [Math.max(...coordinates.map((p) => p[0])), Math.max(...coordinates.map((p) => p[1]))]], { padding: 70 });
    }
  };

  useEffect(() => {
    const userId = memberUser?.id ?? null;
    if (previousMemberIdRef.current !== userId) {
      sceneRequestRef.current.invalidate();
      setMemberPlaceGeometry(null); setPendingMemberScene(null); restoringMemberSceneRef.current = false;
      pendingSceneDoneRef.current?.([]); pendingSceneDoneRef.current = null;
      if (privateViewRef.current) {
        mapRef.current?.jumpTo({ center: [121.5318, 25.0464], zoom: 12.5, pitch: 0, bearing: 0 });
        window.history.replaceState(null, "", cleanUrl(window.location.pathname, localeStore.getSnapshot().locale));
      }
      // Keep private URL/telemetry suppression until an explicit Share action.
      previousMemberIdRef.current = userId;
    }
  }, [memberUser?.id]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapPrepared || !memberPlaceGeometry) return;
    const sourceId = "member-selected-place";
    const ids = ["member-place-fill", "member-place-outline", "member-place-point"];
    const draw = () => {
      if (!map.isStyleLoaded()) return;
      if (!map.getSource(sourceId)) map.addSource(sourceId, { type: "geojson", data: { type: "Feature", properties: {}, geometry: memberPlaceGeometry } });
      if (!map.getLayer(ids[0]!)) map.addLayer({ id: ids[0]!, type: "fill", source: sourceId, filter: ["==", "$type", "Polygon"], paint: { "fill-color": "#65b6c7", "fill-opacity": 0.15 } });
      if (!map.getLayer(ids[1]!)) map.addLayer({ id: ids[1]!, type: "line", source: sourceId, filter: ["==", "$type", "Polygon"], paint: { "line-color": "#65b6c7", "line-width": 2 } });
      if (!map.getLayer(ids[2]!)) map.addLayer({ id: ids[2]!, type: "circle", source: sourceId, filter: ["==", "$type", "Point"], paint: { "circle-color": "#65b6c7", "circle-radius": 8, "circle-stroke-color": "#fff", "circle-stroke-width": 2 } });
    };
    draw(); map.on("style.load", draw); map.on("idle", draw);
    return () => {
      map.off("style.load", draw); map.off("idle", draw);
      if (!styleReady(map)) return;
      for (const id of [...ids].reverse()) if (map.getLayer(id)) map.removeLayer(id);
      if (map.getSource(sourceId)) map.removeSource(sourceId);
    };
  }, [memberPlaceGeometry, mapPrepared]);

  // ── Sidebar props 穩定化（讓 IconRailSidebar / LayersPanel 能用 React.memo） ──

  const sidebarCounts = useMemo(() => ({
    // 航班／船舶／列車／公車／客運計數走 liveCountStore（側欄 row 自己 per-key 訂閱，PF-6；
    // 航班、船舶於圖層關閉時歸零，PF-11／PF-13）
    wasteTrucks: wasteCount,
  }), [wasteCount]);

  // owner-only 圖層：非 owner 的開啟意圖一律攔截（回 true = 呼叫端直接 return no-op）。
  // 未登入 → 導 Google 登入；已登入非 owner → 顯示「私人圖層」提示。
  const handleGatedIntercept = useCallback((layer: keyof LayerVisibility): boolean => {
    // lockedKeys 已內含 tier 判定（owner / 授權 tier → 不在集合）
    if (!lockedKeysRef.current.has(layer)) return false;
    if (RELEASE_HOLD_LAYERS.has(layer)) {
      setGatedNotice("圖層授權或再散布條件尚未驗證，目前暫停啟用");
      return true;
    }
    if (!memberUserRef.current) {
      void signInWithGoogle().catch((err) => console.error("[owner-gate] signIn failed", err));
    } else {
      setGatedNotice("私人圖層，僅擁有者可檢視");
    }
    return true;
  }, []);

  const trackLayerOpen = useCallback((key: keyof LayerVisibility) => {
    if (!privateViewRef.current && !layerVisibilityRef.current[key] && layerVisibilityStore.getAll()[key]
      && !GATED_LAYERS.has(key) && !RELEASE_HOLD_LAYERS.has(key) && !layerGates?.has(key)) {
      trackMapEvent("layer_open", key);
    }
  }, [layerGates, layerVisibilityRef]);

  const handleLayerClick = useCallback((layer: keyof LayerVisibility, intent?: LayerClickIntent) => {
    if (handleGatedIntercept(layer)) return;
    const isVisible = layerVisibilityRef.current[layer];
    if (shouldClearFeatureInfoForLayerClick(layer, intent, isVisible)) setFeatureInfo(null);
    if (!isVisible) {
      if (isStatisticsChoropleth(layer)) setLayerVisibility((prev) => statisticsDisplayModeStore.enable(layer, prev));
      else setLayerVisibility((prev) => ({ ...prev, [layer]: true }));
      setExpandedLayer(layer as ExpandableLayerKey);
      trackLayerOpen(layer);
      sessionTracker.logWithSnapshot("layer_toggle", { layer, on: true }, layerVisibilityRef.current);
    } else {
      setExpandedLayer((prevExpanded) =>
        prevExpanded === layer ? null : (layer as ExpandableLayerKey),
      );
    }
    // 點 layer 時自動關掉即時情報 / 衛星情報 panel（與點 location 一致）
    setIntelOpen(false);
    satelliteConsoleStore.setOpen(false);
  }, [layerVisibilityRef, setLayerVisibility, handleGatedIntercept, setFeatureInfo, trackLayerOpen]);

  const handleToggleVisibility = useCallback((layer: keyof LayerVisibility) => {
    // 已開啟的圖層允許關閉；只攔截「開啟」意圖（gated 且非 owner 恆為關閉態，故等同全攔）
    if (!layerVisibilityRef.current[layer] && handleGatedIntercept(layer)) return;
    const wasVisible = layerVisibilityRef.current[layer];
    if (shouldClearFeatureInfoForLayerClick(layer, undefined, wasVisible)) setFeatureInfo(null);
    if (isStatisticsChoropleth(layer)) setLayerVisibility((prev) => statisticsDisplayModeStore.setVisible(layer, !wasVisible, prev));
    else toggleVisibility(layer);
    if (!wasVisible) trackLayerOpen(layer);
    sessionTracker.logWithSnapshot("layer_toggle", { layer, on: !wasVisible }, layerVisibilityRef.current);
    setIntelOpen(false);
    satelliteConsoleStore.setOpen(false);
  }, [toggleVisibility, layerVisibilityRef, handleGatedIntercept, setFeatureInfo, trackLayerOpen]);

  const handleDisplayModeChange = useCallback((mode: DisplayMode) => {
    setDisplayMode(mode);
    setTooltipInfo(null);
  }, [setTooltipInfo]);

  const handleAllOff = useCallback(() => {
    sessionTracker.logWithSnapshot("all_off", {}, layerVisibilityRef.current);
    // 與逐一關閉同一條路徑（統計面經 statisticsDisplayModeStore 關閉），結果一致
    setLayerVisibility((prev) => statisticsDisplayModeStore.allOff(prev));
    // FeatureInfo 自帶 selected-feature halo；全部關閉時不可留下孤立光暈／popup。
    setFeatureInfo(null);
    setExpandedLayer(null);
  }, [setLayerVisibility, layerVisibilityRef, setFeatureInfo]);

  const handleBulkSetVisibility = useCallback(
    (keys: (keyof LayerVisibility)[], value: boolean) => {
      // 開啟時（value=true）過濾掉對此使用者上鎖的 key（Theme 全開 / chat bridge 亦走此路徑）
      const effectiveKeys = value
        ? keys.filter((k) => !lockedKeysRef.current.has(k))
        : keys;
      const statisticsKeys = effectiveKeys.filter(isStatisticsChoropleth);
      const ordinaryKeys = effectiveKeys.filter((key) => !isStatisticsChoropleth(key));
      if (value && statisticsKeys.some((key) => shouldClearFeatureInfoForLayerClick(key, undefined, layerVisibilityRef.current[key]))) {
        setFeatureInfo(null);
      }
      if (!value) {
        // 批次關閉（國家「全部關閉」等）：被關圖層的 popup／選取圈與展開面板一併清掉
        const closing = new Set<string>(effectiveKeys as string[]);
        setFeatureInfo((current) => (current && closing.has(current.layerType as string) ? null : current));
        setExpandedLayer((current) => (current && closing.has(current) ? null : current));
      }
      setLayerVisibility((prev) => {
        let next = statisticsKeys.length > 0
          ? statisticsDisplayModeStore.setBulk(statisticsKeys as StatisticsChoroplethKey[], value, prev)
          : prev;
        if (ordinaryKeys.length === 0) return next;
        next = { ...next };
        for (const key of ordinaryKeys) next[key] = value;
        return next;
      });
      if (value) new Set(effectiveKeys).forEach(trackLayerOpen);
      sessionTracker.logWithSnapshot(
        "layer_toggle",
        { bulk: true, keys: effectiveKeys, on: value },
        layerVisibilityRef.current,
      );
    },
    [setLayerVisibility, layerVisibilityRef, setFeatureInfo, setExpandedLayer, trackLayerOpen],
  );
  // 地球總覽國家卡（§5.47）：「切換到 X」同國家選單選國家（切主體＋飛預設鏡頭）；「打開」再確保國家包、開圖層、圖層面板跳到該國
  const handleGlobeSwitchCountry = useCallback((code: CountryCode) => {
    if (countryStore.getSnapshot() !== code) trackMapEvent("country_change", code);
    countryStore.set(code);
    handleCountryFly(code, "default");
  }, [handleCountryFly]);
  // 代表圖層帶 camera（國家預設鏡頭看不到的層）時飛到那裡，否則同「切換到 X」
  const globeOpenGate = useRef(createLatestRequestGate()).current;
  const handleGlobeOpenLayer = useCallback((code: CountryCode, key: keyof LayerVisibility, camera?: HighlightCamera) => {
    const isLatest = globeOpenGate();
    if (camera) {
      if (countryStore.getSnapshot() !== code) trackMapEvent("country_change", code);
      countryStore.set(code);
      mapRef.current?.flyTo({ center: [camera.center[0], camera.center[1]], zoom: camera.zoom, pitch: 0, bearing: 0, speed: 1.0 });
    } else {
      handleGlobeSwitchCountry(code);
    }
    void ensureCountryPacks([code]).catch(() => undefined).then(() => {
      // 等國家包時使用者已改選別的國家（或又點了別的代表圖層）：舊請求不開圖層、不把側欄切回舊國家
      if (!isLatest() || countryStore.getSnapshot() !== code) return;
      handleBulkSetVisibility([key], true);
      requestLayerExploration([key]);
    });
  }, [globeOpenGate, handleGlobeSwitchCountry, handleBulkSetVisibility]);

  // 首頁起點卡（§5.48）：第一次來、還沒開任何圖層時顯示；關掉、選了問題或自己開過圖層後不再出現
  const [startCardDismissed, setStartCardDismissed] = useState(readStartCardDismissed);
  const dismissStartCard = useCallback(() => { setStartCardDismissed(true); saveStartCardDismissed(); }, []);
  const anyLayerVisible = Object.values(layerVisibility).some(Boolean);
  useEffect(() => { if (anyLayerVisible && !startCardDismissed) dismissStartCard(); }, [anyLayerVisible, startCardDismissed, dismissStartCard]);
  const handleStartPick = useCallback((layer: StartLayer) => {
    dismissStartCard();
    handleCountryFly("TW");
    // 問「現在」的題目：時間軸切回即時，否則停在回放的訪客看到的是舊資料
    if (startQuestionNeedsLive(layer)) timeline.setTimeMode("live");
    handleBulkSetVisibility([layer], true);
    if (!isMobile) requestLayerExploration([layer]);
  }, [dismissStartCard, handleCountryFly, handleBulkSetVisibility, isMobile, timeline.setTimeMode]);

  // 撤權（登出／失去站主權限／後台改鎖，review F088）：lockedKeys 是唯一訊號（lib/ownerGateRevoke）。
  // 已上鎖仍開著的圖層一律關掉（popup、展開面板一併清；URL／場景由 visibility 派生）；
  // 這次新上鎖的 key 交給各模組註冊的清除（module cache、hook 暫存、Mapbox source 資料）。
  const prevLockedKeysRef = useRef(lockedKeys);
  useEffect(() => {
    const toClose = lockedVisibleKeys(layerVisibilityRef.current, lockedKeys);
    if (toClose.length > 0) handleBulkSetVisibility(toClose, false);
    const revoked = newlyLockedKeys(prevLockedKeysRef.current, lockedKeys);
    prevLockedKeysRef.current = lockedKeys;
    const closedKeys = new Set([...toClose, ...revoked]);
    setFeatureInfo((current) => (current && isFeatureInfoOfLayers(current.layerType, closedKeys, (key) => LAYER_MANIFEST[key]?.popup) ? null : current));
    runOwnerGateResets(revoked);
  }, [lockedKeys, handleBulkSetVisibility, layerVisibilityRef, setFeatureInfo]);

  const { seek: timelineSeek, setSelectedDate: timelineSetSelectedDate, setSpeed: timelineSetSpeed, play: timelinePlay } = timeline;
  const handleLocationJump = useCallback((id: string) => {
    const p = getPresetById(id);
    if (p && mapRef.current) {
      if (p.category === "airport") setSelectedAirport(p.id);
      mapRef.current.flyTo({
        center: p.center,
        zoom: p.zoom,
        pitch: p.pitch,
        bearing: p.bearing,
        duration: 2000,
      });
      if (p.time != null) timelineSeek(p.time);
      if (p.speed != null) timelineSetSpeed(p.speed);
      if (p.autoPlay) timelinePlay();
      if (p.layers) {
        const allowedLayers: Partial<LayerVisibility> = {};
        for (const [k, v] of Object.entries(p.layers) as [keyof LayerVisibility, boolean][]) {
          if (!v || !lockedKeysRef.current.has(k)) allowedLayers[k] = v;
        }
        setLayerVisibility((prev) => statisticsDisplayModeStore.admitVisibility({ ...prev, ...allowedLayers }));
      }
    }
  }, [timelineSeek, timelineSetSpeed, timelinePlay, setLayerVisibility]);

  // 側欄地點搜尋：飛過去＋暫時標記；null＝移除標記（再搜尋或關閉 Locations 面板）
  const placeMarkerSlot = useMemo(
    () => createPlaceMarkerSlot((place) => (mapRef.current ? showPlaceSearchResult(mapRef.current, place, isDarkThemeRef.current) : null)),
    [],
  );
  const handlePlacePick = useCallback((place: PlaceSearchHit | null) => placeMarkerSlot.set(place), [placeMarkerSlot]);
  // 站主版私人地址：撤權（登出、失去站主權限）時清掉快取與已選的私人標記。
  // 放在常駐的 App：搜尋面板選完就卸載，hook 內的 effect 已不在了（review L1）。
  useEffect(() => {
    if (isOwner) return;
    clearOwnerAddressCache();
    placeMarkerSlot.revokePrivate();
  }, [isOwner, placeMarkerSlot]);

  // EM-03 深連結：套用網址指定的圖層與日期。**只跑一次**（deps 空陣列）——
  // 相機走 preset 那條路，這裡只處理 setter 型的狀態。
  // 走 handleBulkSetVisibility 而非直接 setLayerVisibility，是為了沿用其 gated 攔截與 session 記錄。
  const urlStateAppliedRef = useRef(false);
  useEffect(() => {
    if (urlStateAppliedRef.current) return;
    urlStateAppliedRef.current = true;
    // B1 P5a：網址圖層屬於國家包的，要等包載入（開站時 bootPacks 已平行發出）才套參數、開圖層；
    // 載入失敗的國家先不開、參數先留著，之後重試成功（國家選單、釘選…）再補套，不靜默丟掉
    void bootPacksReady.then(() => {
      const urlLayers = urlStateRef.current.layers ?? [];
      const waiting = new Set(packCountriesForKeys(urlLayers).filter((cc) => !isCountryPackReady(cc)));
      const isWaiting = (key: string) => { const cc = layerCountryOf(key); return Boolean(cc && waiting.has(cc)); };
      applyUrlState(urlLayers.filter((key) => !isWaiting(key)));
      if (!waiting.size) return;
      let pending = urlLayers.filter(isWaiting);
      const off = subscribeCountryPacks(() => {
        const ready = pending.filter((key) => isCountryPackReady(layerCountryOf(key)!));
        if (!ready.length) return;
        pending = pending.filter((key) => !ready.includes(key));
        if (!pending.length) off();
        const allowed = ready.filter((key) => !lockedKeysRef.current.has(key));
        layerParamsStore.setManyDirect(resolveUrlLayerParams(urlStateRef.current.params, allowed, layerParamsStore.getAll()));
        handleBulkSetVisibility(ready, true);
      });
    });
    function applyUrlState(readyLayers: (keyof LayerVisibility)[]) {
    const { date, hour, statisticsMode: urlStatisticsMode, presentation, compare: urlCompare, params: urlParams, selection: urlSelection } = urlStateRef.current;
    const layers = readyLayers.length ? readyLayers : undefined;
    // 呈現方式（pm=）先套，圖層開啟時第一次畫就是比例圓
    applyPresentationUrlEntries(presentation);
    // 圖層參數（p.*，D8-1）：只套網址裡有開、目前沒上鎖的圖層（parseLayers 已濾掉站主限定與 HOLD；
    // 動態上鎖的再由 lockedKeys 擋），在開圖層前寫入，第一次畫就是分享者的設定
    const allowedParamKeys = (layers ?? []).filter((key) => !lockedKeysRef.current.has(key));
    const allowedKeySet = new Set<string>(allowedParamKeys);
    /** 期別／細項同一道門：只還原網址裡有開、目前沒上鎖的圖層（否則 ensure 會替沒開的層抓資料） */
    const allowedSelection = (selection: Record<string, Record<string, string>> | undefined) => {
      const kept = selection && Object.fromEntries(Object.entries(selection).filter(([key]) => allowedKeySet.has(key)));
      return kept && Object.keys(kept).length ? kept : undefined;
    };
    layerParamsStore.setManyDirect(resolveUrlLayerParams(urlParams, allowedParamKeys, layerParamsStore.getAll()));
    // 比較模式（cmp=）：桌機還原開關、把手、側別；手機不提供，退回單地圖並提示（Q3 (b)），
    // 比較參數寄放起來照樣寫回網址（VIZ-26），轉給桌機開仍是比較畫面
    if (urlCompare) {
      if (isMobile) {
        mobileCompareRef.current = urlCompare;
        // 兩國並排的網址在手機＝A／B 切換（A＝目前國家，B＝cmpc）；拉桿仍退回單地圖並提示
        if (urlCompare.mode === "countries") countryAbOpenRef.current(urlCompare.rightCountry ?? null);
        else {        // 語系包是 lazy 載入：開頁當下 t 還停在預設語系，等目標語系載完（active＝locale）再翻，否則英日文介面會看到中文
        const notify = () => showTransientNotice(localeStore.getSnapshot().t("compare.mobileFallback"));
        const snap = localeStore.getSnapshot();
        if (snap.active === snap.locale) notify();
        else {
          const off = localeStore.subscribe(() => {
            const next = localeStore.getSnapshot();
            if (next.active === next.locale) { off(); notify(); }
          });
        }
        }
      } else compareStore.hydrate(compareHydrateFromUrl(urlCompare));
    }
    // URL 明示模式優先於 localStorage；舊連結若列出統計面卻沒有 sm，安全地以單一
    // 模式收斂（layers 原始順序的最後一個統計面保留），避免舊多色階重疊難以閱讀。
    const hydratedStatisticsMode = resolveStatisticsModeForUrl(urlStatisticsMode, layers?.some(isStatisticsChoropleth) ?? false);
    if (hydratedStatisticsMode) {
      setLayerVisibility((prev) => statisticsDisplayModeStore.setMode(hydratedStatisticsMode, prev));
    }
    if (layers?.length) handleBulkSetVisibility(layers, true);
    // 左右期別與細項等選項載入後逐列驗證再套用（不存在的值保留目前選擇）
    const compareLeft = allowedSelection(urlCompare?.leftSelection);
    const compareRight = allowedSelection(urlCompare?.rightSelection);
    if (urlCompare && !isMobile && (compareLeft || compareRight)) {
      void restoreSelectionsAfterLoad(compareLeft, compareRight).then((skipped) => {
        if (skipped.length) console.warn("[compare] 分享網址的期別／細項略過：", skipped);
      });
    } else {
      // 單地圖（含手機退回單地圖：左側期別就是單地圖的期別）
      // 兩國並排：期別／細項寫在單地圖的 sel（統計資料只由左圖擁有）
      const allowed = usesSingleMapSelection(urlCompare) ? allowedSelection(urlSelection) : compareLeft;
      if (allowed) {
        void restoreSelectionsAfterLoad(allowed).then((skipped) => {
          if (skipped.length) console.warn("[share] 分享網址的期別／細項略過：", skipped);
        });
      }
    }
    if (date) {
      // 先切換 timeline 的日期視窗，再寫 hh:00。若直接呼叫舊視窗的 seek，
      // deep link 會被今天的 window clamp 回去，網址日期看似有效但資料層永遠空白。
      const selected = new Date(`${date}T00:00:00+08:00`);
      const hh = String(hour ?? 0).padStart(2, "0");
      const ts = Date.parse(`${date}T${hh}:00:00+08:00`);
      if (Number.isFinite(selected.getTime()) && Number.isFinite(ts)) {
        timelineSetSelectedDate(selected);
        timeStore.setTime(Math.floor(ts / 1000));
      }
    }
    }
  }, [handleBulkSetVisibility, timelineSetSelectedDate]);

  // ── EM-19 網址雙向同步（分享用）────────────────────────────────────────
  //
  // 三個必守的點（見 docs/features/embeddable-map/dynamic-layers-plan.md 討論）：
  // 1. **replaceState 不是 pushState** —— pushState 會讓拖曳地圖塞爆上一頁歷史，
  //    使用者要按上千次才能離開。
  // 2. **綁 moveend 不綁 move** —— move 是每幀觸發（60fps），瀏覽器對 history API
  //    有頻率保護（Safari 特別嚴），會直接拋錯或忽略。
  // 3. **不寫進任何 React state** —— 只改網址列，不觸發 re-render，故成本趨近於零、
  //    不產生任何網路請求（Mapbox map load 只在 Map 初始化時計費，與此無關）。
  /** 分享網址可帶出的圖層：站主限定、HOLD、動態上鎖（public.gated_layers）的參數與期別一律不寫 */
  const shareableKey = (key: string) => !GATED_LAYERS.has(key as keyof LayerVisibility)
    && !RELEASE_HOLD_LAYERS.has(key as keyof LayerVisibility)
    && !layerGates?.has(key)
    && !lockedKeysRef.current.has(key as keyof LayerVisibility);
  /**
   * 分享網址的比較狀態（只記非預設；比較關閉＝不寫）。手機退回單地圖時寫回寄放的狀態：
   * 側別只留仍開著的圖層，左側期別取單地圖目前的值（使用者可能在手機上改過）。
   */
  const compareUrlState = (): UrlState["compare"] => {
    if (!isMobile) return compareStateFromStore();
    const stashed = mobileCompareRef.current;
    if (!stashed) return undefined;
    // 並排的參數與圖層開關無關，原樣寫回（VIZ-26）
    if (stashed.mode === "countries" || stashed.mode === "places") return stashed;
    const visible = (key: string) => Boolean(layerVisibilityRef.current[key as keyof LayerVisibility]);
    const left = stashed.left?.filter(visible);
    const right = stashed.right?.filter(visible);
    const leftSelection = singleSelectionsForUrl(shareableKey);
    const rightSelection = stashed.rightSelection && Object.fromEntries(Object.entries(stashed.rightSelection).filter(([key]) => visible(key)));
    return {
      ...(stashed.split !== undefined ? { split: stashed.split } : {}),
      ...(left?.length ? { left } : {}),
      ...(right?.length ? { right } : {}),
      ...(leftSelection ? { leftSelection } : {}),
      ...(rightSelection && Object.keys(rightSelection).length ? { rightSelection } : {}),
    };
  };
  const compareStateFromStore = (): UrlState["compare"] => {
    const snapshot = compareStore.getSnapshot();
    if (!snapshot.enabled) return undefined;
    if (snapshot.mode === "countries") {
      return {
        mode: "countries",
        ...(snapshot.rightCountry ? { rightCountry: snapshot.rightCountry } : {}),
        ...(snapshot.rightCamera ? { rightCamera: snapshot.rightCamera } : {}),
        ...(snapshot.scaleLocked ? {} : { scaleLocked: false as const }),
        ...(snapshot.timeAlign === "local" ? { timeAlign: "local" as const } : {}),
      };
    }
    if (snapshot.mode === "places") {
      return {
        mode: "places",
        ...(snapshot.leftPlace ? { leftPlace: snapshot.leftPlace } : {}),
        ...(snapshot.rightPlace ? { rightPlace: snapshot.rightPlace } : {}),
        ...(snapshot.scaleLocked ? {} : { scaleLocked: false as const }),
      };
    }
    const sides = Object.entries(snapshot.sides);
    const visible = (key: string) => Boolean(layerVisibilityRef.current[key as keyof LayerVisibility]);
    const left = sides.filter(([key, side]) => side === "left" && visible(key)).map(([key]) => key);
    const right = sides.filter(([key, side]) => side === "right" && visible(key)).map(([key]) => key);
    const selections = compareSelectionsForUrl();
    return {
      split: snapshot.split,
      ...(left.length ? { left } : {}),
      ...(right.length ? { right } : {}),
      ...(selections.left ? { leftSelection: selections.left } : {}),
      ...(selections.right ? { rightSelection: selections.right } : {}),
    };
  };
  const compareStateFromStoreRef = useRef(compareStateFromStore);
  compareStateFromStoreRef.current = compareStateFromStore;
  const syncUrlRef = useRef<() => void>(() => {});
  syncUrlRef.current = () => {
    if (privateViewRef.current) return;
    const map = mapRef.current;
    if (!map) return;
    const c = map.getCenter();
    const keys = (Object.entries(layerVisibilityRef.current) as [keyof LayerVisibility, boolean][])
      .filter(([, on]) => on)
      .map(([k]) => k);
    // 只有「使用者刻意看過去某一天」才把日期寫進網址。
    // ⚠️ 不能用 timeMode 判斷 —— TimeMode 只有 "replay" | "live" 且**預設就是 replay**，
    //    拿它當條件會讓每條分享連結都被凍上今天的日期，明天別人打開就變成看昨天。
    //    改為直接比對「時間軸所在日期 vs 今天（台北時區）」，不同才寫。
    const tpeParts = (ms: number) => {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", hour12: false,
      }).formatToParts(new Date(ms));
      const get = (t: string) => parts.find((x) => x.type === t)?.value ?? "";
      return { date: `${get("year")}-${get("month")}-${get("day")}`, hour: Number(get("hour")) };
    };
    const cur = tpeParts(timeStore.getTime() * 1000);
    const today = tpeParts(Date.now()).date;
    const isPastDay = cur.date !== today;
    const date = isPastDay ? cur.date : undefined;
    const hour = isPastDay && Number.isFinite(cur.hour) ? cur.hour % 24 : undefined;
    const compare = compareUrlState();
    // 圖層參數（p.*）：只寫開著、可公開圖層與預設不同的值；統計透明度的預設隨底圖（暗 0.75／淡 0.55）
    const params = layerParamsForUrl(keys.filter(shareableKey), layerParamsStore.getAll(), (key, spec) =>
      isStatisticsRenderLayer(key) && spec.name === `${key}Opacity` ? statisticsDefaultOpacity(isDarkTheme) : undefined);
    const next = buildUrl(
      {
        camera: {
          center: [c.lng, c.lat],
          zoom: map.getZoom(),
          pitch: map.getPitch(),
          bearing: map.getBearing(),
        },
        layers: keys,
        statisticsMode: statisticsDisplayMode,
        presentation: presentationUrlEntries((key) => Boolean(layerVisibilityRef.current[key as keyof LayerVisibility])),
        compare,
        params,
        // 拉桿比較的左側期別已在 cmpdl，不重複寫；兩國並排沒有 cmpdl，期別／細項走單地圖的 sel
        selection: usesSingleMapSelection(compare) ? singleSelectionsForUrl(shareableKey) : undefined,
        style: mapStyleId,
        date,
        hour,
        lang: localeStore.getSnapshot().locale,
        country: countryStore.getSnapshot(),
      },
      window.location.pathname,
    );
    if (next !== window.location.pathname + window.location.search) {
      window.history.replaceState(null, "", next);
    }
  };

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapPrepared) return;
    const onMoveEnd = () => {
      syncUrlRef.current();
      // 各國記住自己上次的鏡頭（G1-a）：鏡頭中心在目前國家內才記，拖到別國不污染
      const c = map.getCenter();
      countryCameraMemory.record(countryStore.getSnapshot(), {
        center: [c.lng, c.lat], zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing(),
      });
    };
    map.on("moveend", onMoveEnd);
    syncUrlRef.current();   // 圖層/底圖變動時也立即反映（本 effect 的 deps）
    // 停 250ms 才寫網址：拖把手、拖滑桿每幀都變，逐幀 replaceState 會撞到 Safari 的次數上限
    let timer: ReturnType<typeof setTimeout> | undefined;
    const scheduleSync = () => { clearTimeout(timer); timer = setTimeout(() => syncUrlRef.current(), 250); };
    // 圖層參數（p.*）與呈現方式（pm=）在 layerParamsStore：拖滑桿、切換、或被「同時一層比例圓」自動改回時也要更新網址
    const offParams = layerParamsStore.subscribe(scheduleSync);
    // 比較模式：開關、把手、側別，以及比較中統計層的左右期別／細項（只在比較開著時訂）。
    const offCompare = compareStore.subscribe(scheduleSync);
    // 單地圖也要訂開著的統計層（sel=）；右側 `::R` 只在比較開著時訂
    const offStatistics = STATISTICS_RENDER_KEYS.flatMap((key) => [
      ...(compareEnabled || layerVisibility[key as keyof LayerVisibility] ? [regionalStatisticsStore.subscribe(key, scheduleSync)] : []),
      ...(compareEnabled ? [regionalStatisticsStore.subscribe(`${key}::R`, scheduleSync)] : []),
    ]);
    return () => { map.off("moveend", onMoveEnd); offParams(); offCompare(); offStatistics.forEach((off) => off()); clearTimeout(timer); };
  }, [mapPrepared, layerVisibility, mapStyleId, statisticsDisplayMode, locale, country, compareEnabled]);

  // 量測（§5.44）：主題、觸控（不顯示游標提示）、標籤文案；拍攝模式暫停加點（量測線保留）
  useEffect(() => {
    measure.configure({
      dark: isDarkTheme,
      touch: isMobile,
      labels: {
        hint: i18n.t("measure.hint"),
        perimeter: i18n.t("measure.perimeter"),
        formatDistance: (m) => formatMeasureDistance(m, i18n.formatNumber),
        formatArea: (m2) => formatMeasureArea(m2, i18n.formatNumber, i18n.t("measure.hectare")),
      },
    });
  }, [measure, isDarkTheme, isMobile, i18n]);
  useEffect(() => { measure.setSuspended(captureMode); }, [measure, captureMode]);
  const handleShareLocation = useCallback((lng: number, lat: number) => {
    privateViewRef.current = false;
    syncUrlRef.current();
    const q = new URLSearchParams(window.location.search);
    q.set("v", "1");
    q.set("lng", String(+lng.toFixed(5)));
    q.set("lat", String(+lat.toFixed(5)));
    if (!q.has("z") && mapRef.current) q.set("z", mapRef.current.getZoom().toFixed(2));
    setShareSearch(`?${q.toString()}`);
    setShareOpen(true);
  }, []);

  // 右下導航控制柱（§5.43）：只在桌機一般模式；停靠欄（popup／圖例）的 right 由此再加 42
  const navColumnVisible = !captureMode && !isMobile;
  const navColumnRight = splitActive
    ? `calc(${MONITOR_SPLIT_DOCK.widthPct * 100}% + ${MONITOR_SPLIT_DOCK.right + 12}px)`
    : "16px";
  // 右上浮動元件共用的 right：Monitor split 時讓到 dock 左邊（LoadingStatus §5.30、視野提示 §5.42）
  const topRightOffset = splitActive
    ? `calc(${MONITOR_SPLIT_DOCK.widthPct * 100}% + ${MONITOR_SPLIT_DOCK.right + 12}px)`
    : isMobile ? "10px" : "16px";
  // 桌機品牌列（§5.1）換行時右上浮動元件跟著往下讓：量右上工具列底邊超出品牌欄底邊多少，寫進
  // <html> 的 --top-bar-shift（單行時是 0，各元件位置與原本相同）；--top-bar-bottom 是整列底邊，給浮動量測條（§5.44）用。
  // 用 offsetTop／offsetHeight（開場動畫的 transform 不影響），列卸載（手機、拍攝模式）時移除變數。
  const topBarObserverRef = useRef<ResizeObserver | null>(null);
  const topBarRef = useCallback((row: HTMLDivElement | null) => {
    topBarObserverRef.current?.disconnect();
    topBarObserverRef.current = null;
    const root = document.documentElement;
    const title = row?.querySelector<HTMLElement>('[data-boot-part="title"]');
    const toolbar = row?.querySelector<HTMLElement>('[data-boot-part="toolbar"]');
    if (!row || !title || !toolbar || typeof ResizeObserver === "undefined") {
      root.style.removeProperty("--top-bar-shift");
      root.style.removeProperty("--top-bar-bottom");
      return;
    }
    const write = () => {
      const shift = Math.max(0, Math.round(toolbar.offsetTop + toolbar.offsetHeight - (title.offsetTop + title.offsetHeight)));
      root.style.setProperty("--top-bar-shift", `${shift}px`);
      root.style.setProperty("--top-bar-bottom", `${row.offsetTop + row.offsetHeight}px`);
    };
    const observer = new ResizeObserver(write);
    observer.observe(row);
    observer.observe(toolbar);
    observer.observe(title);
    topBarObserverRef.current = observer;
    write();
  }, []);
  // 桌機浮動量測條（§5.44）的擺放：量測中才啟用，直接改 DOM 位置
  const measureFloatRef = useRef<HTMLDivElement | null>(null);
  const measureSlotRef = useRef<HTMLDivElement | null>(null);
  const measuring = useSyncExternalStore(measure.subscribe, () => measure.getSnapshot().active, () => measure.getSnapshot().active);
  useMeasureFloatPlacement(measureFloatRef, measureSlotRef, measuring && !isMobile && !captureMode);
  // 私人畫面判斷（地球總覽用，ref 在判斷當下讀；穩定參照，不讓子元件重綁）
  const isPrivateViewForOverlays = useCallback(() => privateViewRef.current, []);
  // 視野提示（§5.42）：手機、拍攝模式、AI 對話框或 Agent 活動卡開著時停用；私人畫面判斷時讀 ref
  const viewportHint = useViewportCountry({
    map: mapPrepared ? mapRef.current : null,
    enabled: !isMobile && !captureMode && !chatOpen && !agentActivityVisible,
    isPrivateView: () => privateViewRef.current,
    lockedKeys,
  });
  // 同一張卡的第二段（§5.42.1）：開著的圖層要放大或前往資料範圍才看得到；停用條件同上
  // 古地圖開著且底圖地名還開著：同一張卡的第三段，提醒現代地名可關（按鈕與底圖選單「顯示地名」同一個開關）
  const [historicalLabelTipDismissed, setHistoricalLabelTipDismissed] = useState(false);
  // 歷史底圖五個不透明圖層任一開著就提醒（界線路網是透明疊加層，不蓋住現代底圖，不算）
  const historicalBaseOn = (["historicalMapSinica", "historicalMapPostwar", "historicalImagery", "historicalLandUse", "historicalThematic"] as const)
    .some((k) => layerVisibility[k] && !lockedKeys.has(k));
  useEffect(() => { if (!historicalBaseOn) setHistoricalLabelTipDismissed(false); }, [historicalBaseOn]);
  const historicalLabelTip = historicalBaseOn && showBasemapLabels && !historicalLabelTipDismissed
    && !isMobile && !captureMode && !chatOpen && !agentActivityVisible
    ? {
      onHide: () => { setShowBasemapLabels(false); setHistoricalLabelTipDismissed(true); },
      onDismiss: () => setHistoricalLabelTipDismissed(true),
    }
    : null;
  // 比較模式剛開：同一張卡的第四段（§5.42）說明把手與「顯示在」，並列出幾個開著的圖層只在左側；每次開比較顯示一次。
  // 兩國並排的說明看過（按「知道了」）就記在這個瀏覽器，重整或再開都不再出現
  const [compareTipDismissed, setCompareTipDismissed] = useState(false);
  const [countriesTipSeenState, setCountriesTipSeenState] = useState(countriesTipSeen);
  useEffect(() => { if (!compareActive) setCompareTipDismissed(false); }, [compareActive]);
  const compareTip = compareActive && !placesCompareActive && !compareTipDismissed && !(countriesCompareActive && countriesTipSeenState) && !captureMode && !chatOpen && !agentActivityVisible
    ? {
      unsupported: (Object.entries(layerVisibility) as [string, boolean][]).filter(([key, on]) => on && !lockedKeys.has(key as keyof LayerVisibility)
        && (countriesCompareActive ? rightSideBlocker(key, compareRightCountry) !== null : !isCompareSupported(key))).length,
      countries: countriesCompareActive,
      onDismiss: () => {
        setCompareTipDismissed(true);
        if (countriesCompareActive) { markCountriesTipSeen(); setCountriesTipSeenState(true); }
      },
    }
    : null;
  const layerHint = useLayerVisibilityHint({
    map: mapPrepared ? mapRef.current : null,
    enabled: !isMobile && !captureMode && !chatOpen && !agentActivityVisible,
    isPrivateView: () => privateViewRef.current,
    layerVisibility,
    lockedKeys,
  });

  // BYOK 對話 agent 的地圖操作橋接：把既有 handler 注入白名單 tool（無新增地圖邏輯）。
  const chatBridge = useMemo<MapBridge>(() => ({
    bulkSetVisibility: (keys, visible) =>
      handleBulkSetVisibility(keys as (keyof LayerVisibility)[], visible),
    allOff: handleAllOff,
    flyTo: (lng, lat, zoom) =>
      mapRef.current?.flyTo({ center: [lng, lat], zoom: zoom ?? 11, speed: 1.2 }),
    jumpToPlace: (presetId) => {
      if (!getPresetById(presetId)) return false;
      handleLocationJump(presetId);
      return true;
    },
    highlightPoint: (lng, lat, layerType, properties) => {
      // 已知 layerType → 走該圖層專屬 popup；未知（含 chat 標記）→ 通用 chatHighlight
      const known = typeof layerType === "string" && layerType in HEADER_LABELS;
      const lt = known ? (layerType as FeatureInfo["layerType"]) : "chatHighlight";
      const props = known ? (properties ?? {}) : { ...(properties ?? {}), lng, lat };
      setFeatureInfo({ layerType: lt, properties: props, coords: [lng, lat] });
    },
    getVisibleLayerKeys: () =>
      // chat tool 寫入後同一個 call stack 就會讀回；不能用 render-lagged ref，否則
      // tool 結果會把已被 single-mode 替換的統計面報成仍可見。
      Object.entries(layerVisibilityStore.getAll())
        .filter(([, v]) => v)
        .map(([k]) => k),
    getCurrentTimeISO: () => new Date(timeStore.getTime() * 1000).toISOString(),
    getCamera: () => {
      const map = mapRef.current;
      if (!map) {
        return { lng: DEFAULT_CAMERA.center[0], lat: DEFAULT_CAMERA.center[1], zoom: DEFAULT_CAMERA.zoom };
      }
      const c = map.getCenter();
      return { lng: c.lng, lat: c.lat, zoom: map.getZoom() };
    },
  }), [handleBulkSetVisibility, handleAllOff, handleLocationJump, setFeatureInfo, layerVisibilityRef]);

  // ── Render ──

  // LoadingScreen 改為 overlay（fixed, zIndex 9999）蓋在主 UI 上，
  // 讓 Mapbox + Three.js 場景在 loading 期間於底下平行初始化；
  // 舊版 early return 會讓地圖等 loading 收掉才開始載，造成進場後動態點空窗。
  //
  // 一次性：只在初次 mount 顯示，bootPhase 到 gone 後絕不重開。
  // 之後使用者 toggle 動態圖層的 loading 由 loadingRegistry 的小型 indicator 處理，
  // 不再用 full-screen splash 蓋整個畫面（會打斷已經在用地圖的使用者）。
  const showLoadingScreen = bootPhase !== "gone";

  // ── LayerHost 的跨切面依賴（AR-22 P1）────────────────────────────
  // 圖層自己的參數**不在這裡** —— 每個 Host 用 `useLayerParams(key)` 自己訂閱。
  // ⚠️ 刻意不 useMemo：LayerHosts 是 React.memo 並對本物件逐欄位 shallow compare
  //    （PF-6），欄位身分沒變就跳過 104 個 Host；因此新增欄位時務必給穩定身分
  //    （useCallback / useMemo / ref），不要傳 inline 函式或每次新建的物件。
  // ⚠️ layerVisibility 不在這裡（PF-8）：各 Host 經 HostSlot 只訂閱自己讀到的 key，
  //    開關一層不會讓 LayerHosts 整批重跑。
  const hostDeps: AppLayerHostDeps = {
    mapRef,
    mapPrepared,
    isDarkTheme,
    mapStyleId,
    timeMode: timeline.timeMode,

    appMode,
    historicalYear,
    historicalMonth,
    historicalDay,
    historicalGranularity,
    historicalPlaying,
    historicalSpeed,
    plaHistoricalDate,

    realEstateActive,
    reGran,
    reCursorTs,
    onReCursorChange: setReCursorTs,
    onHistoricalStop: stopHistorical,

    featureInfo: privateUiFeatureInfo,
    activeReservoirId,
    aqiProduct,
    eqReplaySelectedId,
    eqReplayPlaying,
    onEqReplayEnd: stopEqReplay,
    satConsoleOpen: satConsole.open,
    satShowAllOrbits: satConsole.showAllOrbits,
    maneuverNorads,

    temperatureData,
    reservoirSceneRef,
    reservoirStatusesRef,
    powerDashboardRef,

    railData,
    h3DataMap,
    h3Resolution,
    demographicsDataMap,
    demoResolution,
    getYearlyCells,
    socioDataMap,
    spatialDataMap,
    getYoubikeCellsForTime,
  };

  return (
    <div style={{ position: "relative", width: "100vw", height: "100vh" }}>
      {!showLoadingScreen && <AnalyticsPrompt locale={i18n.locale} />}
      {showLoadingScreen && <LoadingScreen phase={bootPhase as Exclude<BootPhase, "gone">} isDarkTheme={isDarkTheme} />}
      {!showLoadingScreen && !startCardDismissed && !anyLayerVisible && country === "TW" && !urlStateRef.current.layers?.length
        && !captureMode && !chatOpen && !agentActivityVisible && !showInfo && !isPrivateViewForOverlays() && !(isMobile && mobileSheetExpanded) && (
        <StartCard onPick={handleStartPick} onClose={dismissStartCard} isDarkTheme={isDarkTheme} isMobile={isMobile} />
      )}
      <TransientNotice />
      <NewVersionNotice busy={showLoadingScreen || captureMode || chatOpen || agentActivityVisible || timeline.playing || eqReplayPlaying || historicalPlaying} measure={measure} isDarkTheme={isDarkTheme} isMobile={isMobile} />
      {/* owner-only 私人圖層：已登入非 owner 點鎖層時的提示（未登入則直接導 Google 登入，不走這裡） */}
      {gatedNotice && (
        <div
          style={{
            position: "fixed",
            bottom: 28,
            left: "50%",
            transform: "translateX(-50%)",
            // 特例：與 TransientNotice 同值 3000，必須高於「資料更新中」遮罩（1000），不用 Z_INDEX.toast（見 design-system/spec.md 層級章節）
            zIndex: 3000,
            padding: "9px 16px",
            background: "rgba(0,0,0,0.82)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
            border: "1px solid rgba(255,255,255,0.14)",
            borderRadius: 10,
            color: "#E5E7EB",
            fontSize: 13,
            fontFamily: FONT_CJK,
            whiteSpace: "nowrap",
            pointerEvents: "none",
            boxShadow: "0 6px 24px rgba(0,0,0,0.35)",
          }}
        >
          {gatedNotice}
        </div>
      )}
      {/* Day-loading overlay — 半透明遮罩 */}
      {(shipsDayLoading || flightsDayLoading || railScheduleLoading) && (
        <div style={{
          position: "absolute", inset: 0, zIndex: 1000,
          background: "rgba(0,0,0,0.5)", backdropFilter: "blur(2px)",
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          pointerEvents: "none",
        }}>
          <div style={{
            background: "rgba(0,0,0,0.8)", borderRadius: 12, padding: "24px 36px",
            color: "#fff", textAlign: "center", fontFamily: FONT_DATA,
          }}>
            <div style={{
              width: 32, height: 32, margin: "0 auto 12px",
              border: "3px solid rgba(255,255,255,0.15)",
              borderTop: "3px solid #64aaff",
              borderRadius: RADIUS.full,
              animation: "day-loading-spin 0.8s linear infinite",
            }} />
            <style>{`@keyframes day-loading-spin { to { transform: rotate(360deg); } }`}</style>
            <div style={{ fontSize: FONT_SIZE.lg, fontWeight: 600, marginBottom: 6 }}>
              資料更新中
            </div>
            <div style={{ fontSize: FONT_SIZE.md, opacity: 0.7 }}>
              {[
                shipsDayLoading && "船舶",
                flightsDayLoading && "航班",
                railScheduleLoading && "鐵道時刻表",
              ].filter(Boolean).join("、") + "資料載入中…"}
            </div>
          </div>
        </div>
      )}
      {/* AR-21：layerVisibility 不再經由 prop —— MapView 直接訂閱 layerVisibilityStore */}
      <MapView
        preset={preset}
        styleUrl={styleUrl}
        pureBlack={mapStyleId === "black"}
        flights={displayedFlights}
        renderMode={renderMode}
        isDarkTheme={isDarkTheme}
        showTrails={showTrails}
        showBasemapLabels={showBasemapLabels}
        onMapReady={handleMapReady}
      />
      {/* 比較模式右圖（開才建、關就銷毀）＋把手；主地圖＝左側，Agent 只操作主地圖（右圖靠鏡頭同步跟著動） */}
      {countriesCompareActive && mapPrepared && mapRef.current && (
        <>
          {/* 兩國並排右圖：換右側國家＝以 key 整張重建（舊國圖層不殘留） */}
          <CountryCompareMapView
            key={compareRightCountry}
            mainMap={mapRef.current}
            rightCountry={compareRightCountry}
            styleUrl={styleUrl}
            pureBlack={mapStyleId === "black"}
            isDarkTheme={isDarkTheme}
            showBasemapLabels={showBasemapLabels}
            featureInfo={featureInfo}
            onFeatureInfo={handleRightFeatureInfo}
            selectionRequest={featureRequest}
            hostDeps={hostDeps}
          />
          <CountryCompareChrome
            isDarkTheme={isDarkTheme}
            captureMode={captureMode}
            mainMap={mapRef.current}
            leftCountry={country}
            rightCountry={compareRightCountry}
            onLeftCountry={handleLeftCountry}
          />
        </>
      )}
      {placesCompareActive && mapPrepared && mapRef.current && (
        <Suspense fallback={null}>
          <PlaceCompare mainMap={mapRef.current} mapRef={mapRef} styleId={mapStyleId} styleUrl={styleUrl} pureBlack={mapStyleId === "black"} isDark={isDarkTheme} showBasemapLabels={showBasemapLabels} captureMode={captureMode} />
        </Suspense>
      )}
      {compareActive && compareMode === "slider" && mapPrepared && mapRef.current && (
        <>
          <CompareMapView
            mainMap={mapRef.current}
            styleUrl={styleUrl}
            pureBlack={mapStyleId === "black"}
            isDarkTheme={isDarkTheme}
            showBasemapLabels={showBasemapLabels}
            featureInfo={featureInfo}
            onFeatureInfo={setFeatureInfo}
          />
          <CompareDivider isDarkTheme={isDarkTheme} captureMode={captureMode} />
        </>
      )}
      {/* 統計「多年份並排」視窗：App 層掛載（AI 助手開窗時圖層面板可能是收起的）；portal 到 body */}
      <StatisticsSmallMultiplesHost isDark={isDarkTheme} />
      {agentEnabled && <LazyMainMapConnection
        bridge={chatBridge}
        map={mapPrepared ? mapRef.current : null}
        labels={memberLabels}
        locked={lockedKeysRef.current}
        selection={featureInfo?.coords ?? null}
        timeline={researchTimeline}
        isDarkTheme={isDarkTheme}
        open={agentOpen && !captureMode}
        onOpenChange={setAgentOpen}
        showToggle={false}
        uiHidden={captureMode}
        onAnalysisResultFeature={handleAnalysisResultFeature}
        onActivityVisibleChange={setAgentActivityVisible}
        analysisResultSelected={featureInfo?.layerType === "analysisResult"}
      />}

      {/* ── 拍攝模式 vignette + 標題 ── */}
      {captureMode && (
        <>
          <div
            style={{
              position: "absolute",
              inset: 0,
              zIndex: Z_INDEX.floatingPanel,
              pointerEvents: "none",
              background:
                "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.35) 80%, rgba(0,0,0,0.6) 100%)",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: isMobile ? 16 : 32,
              left: isMobile ? 16 : 32,
              zIndex: Z_INDEX.toolbar,
              pointerEvents: "none",
            }}
          >
            <div
              style={{
                fontSize: isMobile ? 20 : 28,
                fontFamily: FONT_DATA,
                fontWeight: 700,
                color: "#fff",
                letterSpacing: isMobile ? 2 : 4,
                textShadow: "0 2px 12px rgba(0,0,0,0.6)",
              }}
            >
              Mini Taiwan Pulse
            </div>
            <div
              style={{
                fontSize: FONT_SIZE.xl,
                fontFamily: FONT_CJK,
                fontWeight: 600,
                color: COLORS.textDefault,
                letterSpacing: 2,
                marginTop: 6,
                textShadow: "0 1px 8px rgba(0,0,0,0.5)",
              }}
            >
              Taiwan Transport Visualization
            </div>
            <div
              style={{
                fontSize: FONT_SIZE.lg,
                fontFamily: FONT_CJK,
                color: COLORS.textDim,
                letterSpacing: 1,
                marginTop: 4,
                textShadow: "0 1px 6px rgba(0,0,0,0.5)",
              }}
            >
              <UiDateTimeText />
            </div>
            <CameraHud
              store={cameraHud}
              style={{
                fontSize: FONT_SIZE.lg,
                fontFamily: FONT_DATA,
                fontVariantNumeric: "tabular-nums",
                color: COLORS.textDim,
                letterSpacing: 1,
                marginTop: 4,
                textShadow: "0 1px 6px rgba(0,0,0,0.5)",
              }}
            />
          </div>
          {isMobile ? (
            <button
              onClick={() => setCaptureMode(false)}
              style={{
                position: "absolute",
                top: 16,
                right: 16,
                zIndex: Z_INDEX.toolbar,
                width: 48,
                height: 48,
                borderRadius: 24,
                background: "rgba(0,0,0,0.4)",
                border: "1px solid rgba(255,255,255,0.2)",
                color: "#fff",
                fontSize: FONT_SIZE.xxl,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backdropFilter: "blur(8px)",
              }}
            >
              ✕
            </button>
          ) : (
            <CaptureExitHint onExit={() => setCaptureMode(false)} />
          )}
        </>
      )}

      {/* 桌機 rail 與手機更多選單共用一個 Monitor，跨斷點保留日期及選取。 */}
      {!captureMode && (
        <MonitorPanel
          privateDataScope={isOwner && !memberAuthLoading ? memberUser?.id ?? null : null}
          open={monitorOpen}
          onClose={() => setMonitorOpen(false)}
          mode={monitorMode}
          onModeChange={setMonitorMode}
          isDarkTheme={isDarkTheme}
          getMap={getMonitorMap}
          onSelectLocation={(lon, lat, bounds) => {
            const map = mapRef.current;
            if (!map) return;
            const width = map.getContainer().clientWidth;
            const reserve = splitActive && width >= 820 ? Math.round(width * MONITOR_SPLIT_DOCK.widthPct) : 0;
            if (bounds) {
              map.fitBounds(bounds, {
                padding: { left: isMobile ? 28 : 72, right: reserve + 28, top: 106, bottom: 110 },
                maxZoom: 16, retainPadding: false,
              });
            } else {
              map.flyTo({ center: [lon, lat], zoom: 11, speed: 1.2, offset: [-reserve / 2, 0] });
            }
          }}
        />
      )}

      {/* ── 一般模式 UI ── */}
      {!captureMode && !isMobile && (
        <>
          {/* Row 1: 品牌（左）+ 工具列（右）— 同一列，垂直置中對齊；實際底邊由 topBarRef 量給右上浮動元件 */}
          <div
            ref={topBarRef}
            style={{
              position: "absolute",
              top: 16,
              left: sidebarWidth + 16,
              right: 16,
              // toolbar（25）：高於浮動面板層（Agent 活動卡、rail、右下 popup），工具列展開的帳號選單／底圖面板才不會被蓋住
              zIndex: Z_INDEX.toolbar,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10,
              flexWrap: "wrap",
              transition: "left 0.2s ease",
            }}
          >
            <div data-boot-part="title" style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, height: 26 }}>
                <h1
                  style={{
                    margin: 0,
                    fontSize: 20,
                    color: isDarkTheme ? "#fff" : "#333",
                    fontFamily: FONT_DATA,
                    fontWeight: 700,
                    letterSpacing: 2,
                  }}
                >
                  Mini Taiwan Pulse
                </h1>

                {loading && (
                  <span style={{ color: isDarkTheme ? COLORS.textMuted : "rgba(0,0,0,0.45)", fontSize: FONT_SIZE.lg }}>
                    Loading...
                  </span>
                )}
              </div>
              {/* 座標 HUD：緊貼品牌名下方，同一欄——toolbar 窄寬度換行時只會落在整欄下方，不會疊到 HUD。
                  第二行游標座標（§5.18／§5.44）absolute 疊在下方，不撐高本列（否則右側工具列會跟著上下跳） */}
              <CameraHud
                store={cameraHud}
                style={{
                  position: "relative",
                  color: isDarkTheme ? COLORS.textDim : "rgba(0,0,0,0.45)",
                  fontSize: FONT_SIZE.sm,
                  fontFamily: FONT_DATA,
                  fontVariantNumeric: "tabular-nums",
                  letterSpacing: 0.5,
                }}
                cursor={{
                  position: "absolute",
                  left: 0,
                  top: "100%",
                  whiteSpace: "nowrap",
                  color: isDarkTheme ? COLORS.accent : LIGHT.accent,
                }}
              />
            </div>

            <div
              data-boot-part="toolbar"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
                padding: 3,
                borderRadius: 7,
                background: toolbarPalette.surfaceBg,
                border: `1px solid ${toolbarPalette.borderPanel}`,
                boxShadow: toolbarPalette.shadow,
                flexWrap: "wrap",
                justifyContent: "flex-end",
                // 窄寬度時整條 Row 1 換行：toolbar 掉到第二行時，若沒有 marginLeft: auto，
                // space-between 對「單一子項」的那一行會把它推去 flex-start。auto margin
                // 讓它即使獨佔一行也維持靠右；HUD 已併入左側品牌欄，換行後 toolbar 落在
                // 整欄下方，兩者不會再互相重疊。
                marginLeft: "auto",
              }}
            >
              <ModeToggle
                appMode={appMode}
                isDarkTheme={isDarkTheme}
                onAppModeChange={(mode: AppMode) => {
                  sessionTracker.log("mode_switch", { from: appMode, to: mode });
                  setAppMode(mode);
                }}
              />
              {toolbarDivider}
              <BasemapMenu
                selected={mapStyleId}
                onChange={setMapStyleId}
                isDarkTheme={isDarkTheme}
                showLabels={showBasemapLabels}
                onToggleLabels={() => setShowBasemapLabels((visible) => !visible)}
              />
              {toolbarDivider}
              <CompareMenu isDarkTheme={isDarkTheme} onOpenMode={handleOpenCompare} />
              <ToolbarButton
                palette={toolbarPalette}
                icon
                title={t("toolbar.share")}
                onClick={() => { privateViewRef.current = false; syncUrlRef.current(); setShareSearch(null); setShareOpen(true); }}
              >
                <Share2 size={13} />
              </ToolbarButton>
              <ToolbarButton
                palette={toolbarPalette}
                icon
                title={t("toolbar.help")}
                onClick={() => setShowInfo(true)}
              >
                <CircleHelp size={13} />
              </ToolbarButton>
              <ToolbarButton
                palette={toolbarPalette}
                primary={chatOpen}
                title={t("toolbar.ai")}
                onClick={() => setChatOpen((v) => !v)}
              >
                <MessageSquare size={13} />
                AI
              </ToolbarButton>
              <ToolbarButton
                palette={toolbarPalette}
                primary
                title={t("toolbar.captureTitle")}
                onClick={() => setCaptureMode(true)}
              >
                <Camera size={13} />
                {t("toolbar.capture")}
              </ToolbarButton>
              {toolbarDivider}
              <LanguageMenu isDarkTheme={isDarkTheme} />
              <UserAvatar isOwner={isOwner} onOpenAdmin={() => setAdminOpen(true)} isDarkTheme={isDarkTheme} />
            </div>
          </div>

          {/* Energy MVP: 供電燈號 HUD 已搬 monitor 面板（v1.5 TODO），
              hooks/類型保留供整合時複用，地圖上不渲染卡片 */}

          {/* 浮動量測條（§5.44 C1）：品牌列下方、地圖上方，不參與品牌列排版；沒有量測時不渲染。
              容器＝地圖可用區（左＝側欄右緣、右＝右上元件共用 right，split 時已扣 dock），量測條的實際位置由
              useMeasureFloatPlacement 依右上卡片（提示卡、popup、AI 對話框、珊瑚警示…）的實際外框算：
              放得下就置中，放不下就排到卡片下方維持單行，連全寬都放不下才折行 */}
          <div
            ref={measureFloatRef}
            className="measure-float"
            style={{
              top: `calc(var(--top-bar-bottom, 55px) + ${SPACING.sm}px)`,
              left: sidebarWidth + 16,
              right: topRightOffset,
            }}
          >
            <div ref={measureSlotRef} className="measure-float__slot">
              <MeasureToolbar controller={measure} isDarkTheme={isDarkTheme} variant="desktop" />
            </div>
          </div>

          {/* Icon Rail + Sliding Panel Sidebar */}
          <div style={{ position: "absolute", top: 0, left: 0, bottom: 0, zIndex: Z_INDEX.floatingPanel, pointerEvents: "none" }}>
            <IconRailSidebar
              isDarkTheme={isDarkTheme}
              visibility={layerVisibility}
              onMemberToggle={handleMemberToggle}
              memberActive={memberOpen}
              favoriteKeys={favoriteKeys}
              onToggleFavorite={handleToggleFavorite}
              agentAvailable={agentEnabled}
              agentActive={agentOpen}
              onAgentToggle={() => setAgentOpen(value => !value)}
              lockedKeys={lockedKeys}
              expandedLayer={expandedLayer}
              viewMode={viewMode}
              displayMode={displayMode}
              counts={sidebarCounts}
              onLayerClick={handleLayerClick}
              onToggleVisibility={handleToggleVisibility}
              onViewModeChange={setViewMode}
              onDisplayModeChange={handleDisplayModeChange}
              onAllOff={handleAllOff}
              onBulkSetVisibility={handleBulkSetVisibility}

              currentLocationId={selectedAirport}
              onLocationJump={handleLocationJump}
              onPlacePick={handlePlacePick}
              onWidthChange={handleSidebarWidthChange}
              dataRegistry={dataRegistry}
              selectedDate={timeline.selectedDate}
              onDateSelect={timeline.setSelectedDate}
              onIntelToggle={() => {
                if (!intelOpen) {
                  setMemberOpen(false);
                  // 開啟 Intel → 同時關 Satellite + 收 rail Layers/Locations panel
                  satelliteConsoleStore.setOpen(false);
                  setRailCloseEpoch((e) => e + 1);
                }
                setIntelOpen((v) => !v);
              }}
              intelActive={intelOpen}
              onSatelliteToggle={() => {
                if (!satConsole.open) {
                  setMemberOpen(false);
                  // 開啟 Satellite → 同時關 Intel + 收 rail Layers/Locations panel
                  setIntelOpen(false);
                  setRailCloseEpoch((e) => e + 1);
                }
                satelliteConsoleStore.toggleOpen();
              }}
              satelliteActive={satConsole.open}
              externalCloseEpoch={railCloseEpoch}
              startClosed={earthquakeReplayOpen || intelOpen || satConsole.open || memberOpen || agentOpen}
              onMonitorSplitToggle={() => {
                if (monitorOpen && monitorMode === "split") {
                  setMonitorOpen(false);
                } else {
                  // 開啟 split Monitor → 同上方 Monitor 按鈕的開啟衛生：關 Intel / Satellite
                  setMemberOpen(false);
                  setIntelOpen(false);
                  satelliteConsoleStore.setOpen(false);
                  setMonitorOpen(true);
                  setMonitorMode("split");
                }
              }}
              monitorSplitActive={monitorOpen && monitorMode === "split"}
              compactLayers={monitorOpen && monitorMode === "split"}
              onCountryFly={handleCountryFly}
            />
          </div>

          {/* 衛星情報 Satellite Console */}
          <SatelliteConsole
            maneuvers={satManeuvers}
            open={satConsole.open}
            onClose={() => satelliteConsoleStore.setOpen(false)}
            layerVisibility={layerVisibility}
            setLayerVisibility={(next) => setLayerVisibility({ ...layerVisibility, ...next })}
            onFlyTo={(lon, lat) => mapRef.current?.flyTo({ center: [lon, lat], zoom: 3.5, speed: 1.4, pitch: 0 })}
            isDarkTheme={isDarkTheme}
          />

          {/* 🌋 地震回放 Earthquake Replay（事件清單 + 播放控制） */}
          <EarthquakeReplayPanel
            open={layerVisibility.earthquakeReplay}
            onClose={() => setLayerVisibility((prev) => ({ ...prev, earthquakeReplay: false }))}
            selectedId={eqReplaySelectedId}
            onSelect={(ev) => {
              setEqReplaySelectedId(ev.event_id);
              setEqReplayPlaying(true);
              earthquakeReplayClock.reset();
            }}
            playing={eqReplayPlaying}
            onTogglePlay={() => setEqReplayPlaying((p) => !p)}
            onReplay={() => {
              earthquakeReplayClock.reset();
              setEqReplayPlaying(true);
            }}
          />

          {/* 國道看板沿線走廊（FWY-5） */}
          <FreewayCmsCorridorPanel
            visible={layerVisibility.freewayCmsReplay}
            selectedId={featureInfo?.layerType === "freewayCmsReplay" && typeof featureInfo.properties?.id === "string" ? featureInfo.properties.id : null}
            isDarkTheme={isDarkTheme}
          />

          {/* 即時情報 Intel Panel */}
          <IntelPanel
            open={intelOpen}
            onClose={() => setIntelOpen(false)}
            isDarkTheme={isDarkTheme}
            onSelectLocation={(lon, lat, zoom) => {
              mapRef.current?.flyTo({ center: [lon, lat], zoom: zoom ?? 12, speed: 1.2 });
            }}
          />

          {/* 時間軸：依 mode 切換 realtime / historical；即時模式下長期時間條與即時時間軸一次只顯示一條（STANDARD.md §2） */}
          {appMode === "realtime" ? (
            <LongTermTimelineGate isDark={isDarkTheme} leftOffset={sidebarWidth + 16} rightReserve={splitActive ? `calc(${navColumnRight} + 296px)` : undefined}>
            <LiveTimelineControls
              localClocks={localClocks}
              playing={timeline.playing}
              speed={timeline.speed}
              timeMode={timeline.timeMode}
              selectedDate={timeline.selectedDate}
              rangeDays={timeline.rangeDays}
              windowStart={timeline.windowStart}
              windowEnd={timeline.windowEnd}
              isDarkTheme={isDarkTheme}
              leftOffset={sidebarWidth + 16}
              onToggle={timeline.toggle}
              onSpeedChange={timeline.setSpeed}
              onSeekByProgress={timeline.seekByProgress}
              onJumpToTime={timeline.jumpToTime}
              onTimeModeChange={timeline.setTimeMode}
              onDateChange={timeline.setSelectedDate}
              onShiftDate={timeline.shiftDate}
              onRangeDaysChange={timeline.setRangeDays}
            />
            </LongTermTimelineGate>
          ) : (
            <HistoricalTimeline
              year={historicalYear}
              month={historicalMonth}
              day={historicalDay}
              availableYears={HISTORICAL_YEARS}
              playing={historicalPlaying}
              speed={historicalSpeed}
              granularity={historicalGranularity}
              isDarkTheme={isDarkTheme}
              leftOffset={sidebarWidth + 16}
              onTogglePlay={() => setHistoricalPlaying((v) => !v)}
              onSpeedChange={setHistoricalSpeed}
              onYearChange={setHistoricalYear}
              onMonthChange={setHistoricalMonth}
              onDayChange={setHistoricalDay}
              onGranularityChange={setHistoricalGranularity}
              plaActive={layerVisibility.plaActivity}
              globalEventsActive={layerVisibility.globalEvents}
              reActive={realEstateActive}
              reGran={reGran}
              onReGranChange={(g) => { setReGran(g); if (g === "quarter") setReCursorTs((t) => snapQuarterStart(t)); }}
              reCursorTs={reCursorTs}
              reCursorMin={RANGE_START}
              reCursorMax={RANGE_END}
              reCursorStep={DAY}
              reCursorLabel={reLabel(reGran, reCursorTs)}
              onReCursorChange={(ts) => setReCursorTs(reGran === "quarter" ? snapQuarterStart(ts) : ts)}
            />
          )}

        </>
      )}

      {/* ── 手機版 UI ── */}
      {!captureMode && isMobile && (
        <>
          {/* Compact Header（M1）：品牌＋座標｜AI、拍攝模式、⋯ 更多、帳號；其餘收進「⋯」 */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 44,
              zIndex: Z_INDEX.toolbar,
              display: "flex",
              alignItems: "center",
              gap: 4,
              padding: "0 8px",
              paddingTop: "env(safe-area-inset-top, 0px)",
              background: isDarkTheme ? SURFACE.strong : LIGHT.surfaceStrong,
              borderBottom: `1px solid ${toolbarPalette.borderPanel}`,
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", minWidth: 0, flex: 1, marginRight: 4 }}>
              <span style={{ color: toolbarPalette.textStrong, fontSize: FONT_SIZE.lg, fontFamily: FONT_DATA, fontWeight: 700, letterSpacing: 1.5, lineHeight: 1.2 }}>
                MTP
              </span>
              <CameraHud
                store={cameraHud}
                style={{
                  color: toolbarPalette.textDim,
                  fontSize: FONT_SIZE.xs,
                  fontFamily: FONT_DATA,
                  fontVariantNumeric: "tabular-nums",
                  letterSpacing: 0.5,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              />
            </div>

            <ToolbarButton
              palette={toolbarPalette}
              icon
              primary={chatOpen}
              title={t("toolbar.aiShort")}
              onClick={() => { if (!chatOpen) setMemberOpen(false); setChatOpen(!chatOpen); }}
              style={mobileIconButtonStyle}
            >
              <MessageSquare size={16} />
            </ToolbarButton>
            <ToolbarButton
              palette={toolbarPalette}
              icon
              primary
              title={t("toolbar.captureTitleMobile")}
              onClick={() => setCaptureMode(true)}
              style={mobileIconButtonStyle}
            >
              <Camera size={16} />
            </ToolbarButton>
            <MobileMoreMenu
              palette={toolbarPalette}
              isDarkTheme={isDarkTheme}
              buttonStyle={mobileIconButtonStyle}
              items={[
                {
                  key: "monitor", label: t("rail.monitor"), icon: <Columns2 size={15} />, active: monitorOpen,
                  onSelect: () => {
                    if (monitorOpen) { setMonitorOpen(false); return; }
                    setAgentOpen(false);
                    setMemberOpen(false);
                    setIntelOpen(false);
                    satelliteConsoleStore.setOpen(false);
                    setMonitorMode("split");
                    setMonitorOpen(true);
                  },
                },
                { key: "info", label: t("toolbar.help"), icon: <CircleHelp size={15} />, onSelect: () => setShowInfo(true) },
                {
                  key: "share",
                  label: t("toolbar.share"),
                  icon: <Share2 size={15} />,
                  onSelect: () => { privateViewRef.current = false; syncUrlRef.current(); setShareSearch(null); setShareOpen(true); },
                },
                {
                  key: "render",
                  label: t("toolbar.render3d2d"),
                  icon: <Box size={15} />,
                  onSelect: () => setRenderMode((m) => (m === "3d" ? "2d" : "3d")),
                  trailing: <span style={{ fontFamily: FONT_DATA, fontSize: FONT_SIZE.sm, color: toolbarPalette.textDim }}>{renderMode === "3d" ? "3D" : "2D"}</span>,
                },
                { key: "compare", label: t(countryAb ? "compare.mobileAbClose" : "compare.mobileAb"), icon: <Columns2 size={15} />, active: countryAb !== null, onSelect: handleToggleCountryAb },
                ...(agentEnabled
                  ? [{ key: "agent", label: t("toolbar.agent"), icon: <Bot size={15} />, active: agentOpen, onSelect: () => setAgentOpen((value) => !value) }]
                  : []),
                { key: "member", label: t("toolbar.member"), icon: <UserRound size={15} />, active: memberOpen, onSelect: handleMemberToggle },
                // Pulse 筆記（/blog）：帶目前底圖明暗，讓文章頁同色
                { key: "blog", label: t("rail.blog"), icon: <BookOpen size={15} />, onSelect: () => window.location.assign(`/blog/?theme=${isDarkTheme ? "dark" : "light"}`) },
              ]}
            />
            <UserAvatar compact isOwner={isOwner} onOpenAdmin={() => setAdminOpen(true)} isDarkTheme={isDarkTheme} />
          </div>

          {/* Timeline — 時間軸屬地圖控制列，刻意維持 mapOverlay（10），在浮動面板之下 */}
          <div
            style={{
              position: "absolute",
              top: 44,
              left: 0,
              right: 0,
              zIndex: Z_INDEX.mapOverlay,
              padding: "8px 12px",
              background: isDarkTheme ? "rgba(0,0,0,0.4)" : LIGHT.surfaceStrong,
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
            }}
          >
            {appMode === "realtime" ? (
              <LiveTimelineControls
                localClocks={localClocks}
                playing={timeline.playing}
                speed={timeline.speed}
                timeMode={timeline.timeMode}
                selectedDate={timeline.selectedDate}
                rangeDays={timeline.rangeDays}
                windowStart={timeline.windowStart}
                windowEnd={timeline.windowEnd}
                isDarkTheme={isDarkTheme}
                isMobile={true}
                onToggle={timeline.toggle}
                onSpeedChange={timeline.setSpeed}
                onSeekByProgress={timeline.seekByProgress}
                onJumpToTime={timeline.jumpToTime}
                onTimeModeChange={timeline.setTimeMode}
                onDateChange={timeline.setSelectedDate}
                onShiftDate={timeline.shiftDate}
                onRangeDaysChange={timeline.setRangeDays}
              />
            ) : (
              <HistoricalTimeline
                year={historicalYear}
                month={historicalMonth}
                day={historicalDay}
                availableYears={HISTORICAL_YEARS}
                playing={historicalPlaying}
                speed={historicalSpeed}
                granularity={historicalGranularity}
                isDarkTheme={isDarkTheme}
                isMobile={true}
                onTogglePlay={() => setHistoricalPlaying((v) => !v)}
                onSpeedChange={setHistoricalSpeed}
                onYearChange={setHistoricalYear}
                onMonthChange={setHistoricalMonth}
                onDayChange={setHistoricalDay}
                onGranularityChange={setHistoricalGranularity}
                plaActive={layerVisibility.plaActivity}
                globalEventsActive={layerVisibility.globalEvents}
              />
            )}
            {/* 手機導航（§5.43）：時間軸列下方 12px、靠右，指北針＋定位＋尺規（§5.44）；跟著時間軸列實際高度走 */}
            <MapNavControls
              map={mapPrepared ? mapRef.current : null}
              isDarkTheme={isDarkTheme}
              variant="mobile"
              measure={measure}
              style={{ position: "absolute", top: "calc(100% + 12px)", right: 12 }}
            />
            {/* 手機量測工具列（§5.44）：時間軸列下方 12px、左 12，右側讓過導航鈕（12＋30＋12） */}
            <div style={{ position: "absolute", top: "calc(100% + 12px)", left: 12, right: 54, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
              <MeasureToolbar controller={measure} isDarkTheme={isDarkTheme} variant="mobile" />
            </div>
            {/* 兩國 A／B 切換（§5.45.1 手機；G2-2）：時間軸列下方 12px、靠左，跟著時間軸列實際高度走；量測工具列出現時往下讓一列 */}
            {countryAb && (
              <CountryAbSwitch isDarkTheme={isDarkTheme} ab={countryAb} current={country} onSwitch={handleCountryAbSwitch} top={measuring ? "calc(100% + 64px)" : "calc(100% + 12px)"} />
            )}
          </div>

          {/* Bottom Sheet */}
          <MobileBottomSheet
            isLandscape={isLandscape}
            isDarkTheme={isDarkTheme}
            forceCollapsed={agentOpen || monitorOpen}
            onExpandedChange={(expanded) => { setMobileSheetExpanded(expanded); if (expanded) setAgentOpen(false); }}
          >
            {(level) => (
              <>
                {/* 手機領土格（桌機在 rail）：底部面板裡切換成領土格面板；面板半開時上方地圖仍可點格子 */}
                {(level === "half" || level === "full") && territoryOpen && (
                  <RailThemeContext.Provider value={railPalette(isDarkTheme)}>
                    <div data-testid="mobile-territory-panel" style={{ marginTop: 12, display: "flex", flexDirection: "column", maxHeight: "60vh", minHeight: 0 }}>
                      {/* 鄉鎮檔案開著：地方輪廓面板收起（保留狀態，關檔案後原樣回來），檔案直接在最上面 */}
                      <div style={territoryProfileCode ? { height: 0, overflow: "hidden", visibility: "hidden" } : { display: "contents" }}>
                        <TerritoryPanel isDark={isDarkTheme} onClose={() => territoryStore.setOpen(false)} />
                      </div>
                      {territoryProfileCode && <TownProfilePanel isDark={isDarkTheme} variant="sheet" />}
                    </div>
                  </RailThemeContext.Provider>
                )}
                {(level === "half" || level === "full") && !territoryOpen && (
                  <button
                    type="button"
                    onClick={() => territoryStore.setOpen(true)}
                    style={{
                      marginTop: 12, display: "inline-flex", alignItems: "center", gap: SPACING.sm, padding: "6px 12px", borderRadius: RADIUS.md, cursor: "pointer",
                      fontFamily: FONT_CJK, fontSize: FONT_SIZE.base,
                      background: isDarkTheme ? CONTROL.bg : LIGHT.fillStrong,
                      color: isDarkTheme ? COLORS.textDefault : LIGHT.textDefault,
                      border: `1px solid ${isDarkTheme ? CONTROL.border : LIGHT.border}`,
                    }}
                  >
                    <Hexagon size={14} aria-hidden />
                    {i18n.t("territory.rail")}
                  </button>
                )}
                {(level === "half" || level === "full") && !territoryOpen && (
                  <div style={{ marginTop: 12 }}>
                    <LayerSidebar
                      visibility={layerVisibility}
                      onMemberToggle={handleMemberToggle}
                      memberActive={memberOpen}
                      favoriteKeys={favoriteKeys}
                      onToggleFavorite={handleToggleFavorite}
                      lockedKeys={lockedKeys}
                      expandedLayer={expandedLayer}
                      viewMode={viewMode}
                      displayMode={displayMode}
                      isDarkTheme={isDarkTheme}
                      isMobile={true}
                      counts={{
                        wasteTrucks: wasteCount,
                      }}
                      onLayerClick={handleLayerClick}
                      onToggleVisibility={handleToggleVisibility}
                      onViewModeChange={setViewMode}
                      onDisplayModeChange={(mode) => { setDisplayMode(mode); setTooltipInfo(null); }}
                      onBulkSetVisibility={handleBulkSetVisibility}
                      onAllOff={handleAllOff}
                      onCountryFly={handleCountryFly}
                    />
                  </div>
                )}

                {level === "full" && (
                  <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ color: isDarkTheme ? COLORS.textMuted : LIGHT.textMuted, fontSize: FONT_SIZE.base, fontFamily: FONT_DATA }}>Style</span>
                      <StyleSelector
                        selected={mapStyleId}
                        isDarkTheme={isDarkTheme}
                        onChange={setMapStyleId}
                      />
                      <BasemapLabelToggle
                        isDarkTheme={isDarkTheme}
                        visible={showBasemapLabels}
                        onToggle={() => setShowBasemapLabels((visible) => !visible)}
                        showPointerCursor={false}
                      />
                    </div>
                    <LocationJump
                      isDarkTheme={isDarkTheme}
                      currentId={selectedAirport}
                      onJump={(id) => {
                        const p = getPresetById(id);
                        if (p && mapRef.current) {
                          if (p.category === "airport") setSelectedAirport(p.id);
                          mapRef.current.flyTo({
                            center: p.center,
                            zoom: p.zoom,
                            pitch: p.pitch,
                            bearing: p.bearing,
                            duration: 2000,
                          });
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setMobileDataSourceOpen(true)}
                      style={{
                        alignSelf: "flex-start", padding: "6px 12px", borderRadius: RADIUS.md, cursor: "pointer",
                        fontFamily: FONT_CJK, fontSize: FONT_SIZE.base,
                        background: isDarkTheme ? "rgba(255,255,255,0.06)" : LIGHT.fillStrong,
                        color: isDarkTheme ? COLORS.textDefault : LIGHT.textDefault,
                        border: `1px solid ${isDarkTheme ? "rgba(255,255,255,0.12)" : LIGHT.border}`,
                      }}
                    >
                      資料來源與授權
                    </button>
                  </div>
                )}
              </>
            )}
          </MobileBottomSheet>
          {/* 手機比例尺（§5.43）：左下、sheet 上方；sheet 展開時隱藏。
              窄螢幕 sheet 上方已有版權列（20）與墊高的 Mapbox logo（約 23＋6），比例尺再往上放到 logo 之上 8px，
              不可壓到 Mapbox wordmark／版權列（§5.38 法遵） */}
          {!mobileSheetExpanded && (
            <MapScaleBar
              map={mapPrepared ? mapRef.current : null}
              isDarkTheme={isDarkTheme}
              variant="mobile"
              style={{ position: "absolute", left: 10, bottom: "calc(var(--mobile-sheet-inset, 36px) + 57px)", zIndex: Z_INDEX.mapOverlay }}
            />
          )}
          {mobileDataSourceOpen && (
            <div
              role="dialog"
              aria-label="資料來源"
              style={{
                position: "fixed", inset: 0, top: 44, zIndex: Z_INDEX.modal, overflowY: "auto",
                background: isDarkTheme ? SURFACE.solid : LIGHT.surfaceSolid,
              }}
            >
              <LazyDataSourcePanel
                isDarkTheme={isDarkTheme}
                lockedKeys={lockedKeys}
                onActivateLayer={(key) => { handleBulkSetVisibility([key], true); setMobileDataSourceOpen(false); }}
                onClose={() => setMobileDataSourceOpen(false)}
              />
            </div>
          )}

          {/* 衛星百科卡：手機沒有主控台面板（open 固定 false，不提供入口），
              但地圖衛星 popup 的「查看衛星百科」要能開卡（VP-2：原本按了沒反應） */}
          <SatelliteConsole
            maneuvers={satManeuvers}
            open={false}
            onClose={() => satelliteConsoleStore.setOpen(false)}
            layerVisibility={layerVisibility}
            setLayerVisibility={(next) => setLayerVisibility({ ...layerVisibility, ...next })}
            isDarkTheme={isDarkTheme}
          />
        </>
      )}

      {/* ── 飛機 Tooltip ── */}
      {tooltipInfo && (
        <div
          style={{
            position: "absolute",
            left: tooltipInfo.x + 12,
            top: tooltipInfo.y - 10,
            zIndex: Z_INDEX.popover,
            background: "rgba(10,10,20,0.9)",
            backdropFilter: "blur(12px)",
            border: "1px solid rgba(100,170,255,0.4)",
            borderRadius: RADIUS.xl,
            padding: "10px 14px",
            pointerEvents: "none",
            fontFamily: FONT_DATA,
            minWidth: 160,
          }}
        >
          <div style={{ fontSize: FONT_SIZE.lg, fontWeight: 700, color: "#fff", letterSpacing: 1 }}>
            {tooltipInfo.flight.callsign}
          </div>
          <div style={{ fontSize: FONT_SIZE.base, color: COLORS.textDefault, marginTop: 4 }}>
            {tooltipInfo.flight.origin_iata} → {tooltipInfo.flight.dest_iata}
          </div>
          <div style={{ fontSize: FONT_SIZE.base, color: COLORS.textMuted, marginTop: 2 }}>
            {tooltipInfo.flight.aircraft_type}
            {tooltipInfo.altitude != null && ` · ${tooltipInfo.altitude}m`}
          </div>
          <div style={{ fontSize: FONT_SIZE.sm, color: "rgba(100,170,255,0.6)", marginTop: 4 }}>
            double-click to track
          </div>
        </div>
      )}

      {/* ── 列車 Tooltip ── */}
      {trainTooltipInfo && (
        <div
          style={{
            position: "absolute",
            left: trainTooltipInfo.x + 12,
            top: trainTooltipInfo.y - 10,
            zIndex: Z_INDEX.popover,
            background: "rgba(10,10,20,0.9)",
            backdropFilter: "blur(12px)",
            border: `1px solid ${trainTooltipInfo.train.color}66`,
            borderRadius: RADIUS.xl,
            padding: "10px 14px",
            pointerEvents: "none",
            fontFamily: FONT_DATA,
            minWidth: 180,
          }}
        >
          <div style={{ fontSize: FONT_SIZE.lg, fontWeight: 700, color: trainTooltipInfo.train.color, letterSpacing: 1 }}>
            {trainTooltipInfo.train.trainId}
          </div>
          <div style={{ fontSize: FONT_SIZE.base, color: COLORS.textDefault, marginTop: 4 }}>
            {trainTooltipInfo.train.systemId.toUpperCase()} · {trainTooltipInfo.train.trackId}
          </div>
          <div style={{ fontSize: FONT_SIZE.base, color: COLORS.textMuted, marginTop: 2 }}>
            {trainTooltipInfo.train.status === "running" ? "行駛中" : "停靠中"}
            {trainTooltipInfo.train.trainTypeCode && ` · ${trainTooltipInfo.train.trainTypeCode}`}
          </div>
          <div style={{ fontSize: FONT_SIZE.sm, color: COLORS.textDim, marginTop: 2 }}>
            {trainTooltipInfo.train.position[0].toFixed(4)}, {trainTooltipInfo.train.position[1].toFixed(4)}
          </div>
        </div>
      )}

      {/* ── 公車 Tooltip ── */}
      {busTooltipInfo && (
        <div
          style={{
            position: "absolute",
            left: busTooltipInfo.x + 12,
            top: busTooltipInfo.y - 10,
            zIndex: Z_INDEX.popover,
            background: "rgba(10,10,20,0.9)",
            backdropFilter: "blur(12px)",
            border: `1px solid ${busTooltipInfo.bus.color}66`,
            borderRadius: RADIUS.xl,
            padding: "10px 14px",
            pointerEvents: "none",
            fontFamily: FONT_DATA,
            minWidth: 180,
          }}
        >
          <div style={{ fontSize: FONT_SIZE.lg, fontWeight: 700, color: busTooltipInfo.bus.color, letterSpacing: 1 }}>
            {busTooltipInfo.bus.routeName}
          </div>
          <div style={{ fontSize: FONT_SIZE.base, color: COLORS.textDefault, marginTop: 4 }}>
            {busTooltipInfo.bus.plateNumb} · {busTooltipInfo.bus.city}
          </div>
          <div style={{ fontSize: FONT_SIZE.base, color: COLORS.textMuted, marginTop: 2 }}>
            {busTooltipInfo.bus.status === "running" ? "行駛中" : "停靠中"}
            {busTooltipInfo.bus.speed > 0 && ` · ${busTooltipInfo.bus.speed.toFixed(0)} km/h`}
          </div>
          <div style={{ fontSize: FONT_SIZE.sm, color: COLORS.textDim, marginTop: 2 }}>
            {busTooltipInfo.bus.position[1].toFixed(4)}, {busTooltipInfo.bus.position[0].toFixed(4)}
          </div>
        </div>
      )}

      {/* ── 房地產 hover Tooltip ── */}
      {realEstateTooltipInfo && (() => {
        const { x, y, kind, properties: p } = realEstateTooltipInfo;
        const typeStr = String(p.type ?? "");
        const typeLabel = typeStr === "rental" ? "租賃" : typeStr === "sale" ? "買賣" : typeStr === "presale" ? "預售" : typeStr;
        const accent = typeStr === "rental" ? "#38bdf8" : typeStr === "sale" ? "#16a34a" : "#9333ea";
        const num = (v: unknown) => (v == null || v === "" ? "—" : Number(v).toLocaleString());
        const periodStr = String(p.period ?? "");
        const periodLabel = periodStr === "ALL" ? "全期" : periodStr;
        return (
          <div
            style={{
              position: "absolute",
              left: x + 12,
              top: y - 10,
              zIndex: Z_INDEX.popover,
              background: "rgba(10,10,20,0.9)",
              backdropFilter: "blur(12px)",
              border: `1px solid ${accent}66`,
              borderRadius: RADIUS.xl,
              padding: "10px 14px",
              pointerEvents: "none",
              fontFamily: FONT_DATA,
              minWidth: 200,
            }}
          >
            {kind === "grid" ? (
              <>
                <div style={{ fontSize: FONT_SIZE.lg, fontWeight: 700, color: accent, letterSpacing: 1 }}>
                  {typeLabel} · {periodLabel}
                </div>
                <div style={{ fontSize: FONT_SIZE.sm, color: COLORS.textDim, marginTop: 2 }}>
                  格 {String(p.grid_id ?? "—")} · {num(p.n_tx)} 筆
                </div>
                <div style={{ fontSize: FONT_SIZE.base, color: COLORS.textDefault, marginTop: 4 }}>
                  單價中位 {num(p.price_per_sqm_median)} 元/m²
                </div>
                <div style={{ fontSize: FONT_SIZE.base, color: COLORS.textMuted, marginTop: 2 }}>
                  總價中位 {num(p.price_median)} 元
                </div>
              </>
            ) : (
              <>
                {/* W2：欄位裁到 buffer 內真實存在的三項。原本這裡還有行政區 /
                    地址 / 總價 / 坪數，但 `real_estate_points_buffer.bin` 改成
                    interleaved Float32 [lng, lat, tradeTsRel, price, packed] 後
                    那四欄就不在檔案裡了 —— 顯示它們只會永遠印「—」。 */}
                <div style={{ fontSize: FONT_SIZE.lg, fontWeight: 700, color: accent, letterSpacing: 1 }}>
                  {typeLabel}
                </div>
                <div style={{ fontSize: FONT_SIZE.base, color: COLORS.textDefault, marginTop: 4 }}>
                  單價 {num(p.price_per_sqm)} 元/m²
                </div>
                {p.trade_ts != null && Number(p.trade_ts) > 0 && (
                  <div style={{ fontSize: FONT_SIZE.sm, color: COLORS.textDim, marginTop: 2 }}>
                    交易日 {tsToDate(Number(p.trade_ts))}
                  </div>
                )}
              </>
            )}
          </div>
        );
      })()}

      {/* ── 垃圾車表定 Tooltip (debug) ── */}
      {wasteScheduleTooltipInfo && (() => {
        const { frame, x, y } = wasteScheduleTooltipInfo;
        const fmt = (sec: number) => {
          const h = Math.floor(sec / 3600);
          const m = Math.floor((sec % 3600) / 60);
          const s = Math.floor(sec % 60);
          return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;
        };
        const fmtGap = (sec: number) => {
          if (sec < 60) return `${Math.round(sec)}s`;
          if (sec < 3600) return `${Math.floor(sec/60)}m ${Math.round(sec%60)}s`;
          return `${Math.floor(sec/3600)}h ${Math.floor((sec%3600)/60)}m`;
        };
        const stateColor =
          frame.state === "moving" ? "#a78bfa" :
          frame.state === "waiting" ? "#fbbf24" :
          "#94a3b8";
        const isTripBreak = frame.gapToNextSec > WASTE_SCHEDULE_TRIP_BREAK_S && frame.state === "moving";
        return (
          <div
            style={{
              position: "absolute",
              left: x + 12,
              top: y - 10,
              zIndex: Z_INDEX.popover,
              background: "rgba(10,10,20,0.92)",
              backdropFilter: "blur(12px)",
              border: "1px solid #a78bfa66",
              borderRadius: RADIUS.xl,
              padding: "10px 14px",
              pointerEvents: "none",
              fontFamily: FONT_DATA,
              minWidth: 280,
              maxWidth: 360,
            }}
          >
            <div style={{ fontSize: FONT_SIZE.lg, fontWeight: 700, color: "#a78bfa", letterSpacing: 1 }}>
              {frame.route.city} · {frame.route.routeName ?? frame.route.routeId}
            </div>
            <div style={{ fontSize: FONT_SIZE.sm, color: COLORS.textDim, marginTop: 2 }}>
              route_id: {frame.route.routeId} · {frame.totalStops} stops · {frame.route.vehicleType}
            </div>

            {frame.route.scheduleInferred && (
              <div style={{ marginTop: 6, fontSize: FONT_SIZE.sm, color: "#fbbf24", fontWeight: 600 }}>
                ⚠ 此路線無精確時刻，時間為推算（直線距離×1.4 ÷ 15km/h + 每站停 3 min）
              </div>
            )}

            <div style={{ marginTop: 8, fontSize: FONT_SIZE.base, display: "flex", gap: 6, alignItems: "center" }}>
              <span style={{ color: stateColor, fontWeight: 700 }}>
                {frame.state === "moving" ? "● 移動中" :
                 frame.state === "waiting" ? "● 停留中" :
                 frame.state === "before-route" ? "○ 路線未開始" : "○ 路線已結束"}
              </span>
              <span style={{ color: COLORS.textMuted }}>now {fmt(frame.nowSec)}</span>
            </div>

            {isTripBreak && (
              <div style={{ marginTop: 6, fontSize: FONT_SIZE.base, color: "#ef4444", fontWeight: 700 }}>
                ⚠ 班次切換 gap={fmtGap(frame.gapToNextSec)}（&gt; {Math.round(WASTE_SCHEDULE_TRIP_BREAK_S / 60)}min 應 invisible）
              </div>
            )}

            <div style={{ marginTop: 8, paddingTop: 6, borderTop: "1px dashed rgba(255,255,255,0.15)", fontSize: FONT_SIZE.base, color: COLORS.textStrong }}>
              <div style={{ color: COLORS.textMuted, fontSize: FONT_SIZE.sm, marginBottom: 2 }}>
                ↓ 上一站 (#{frame.prevStop.stopSeq}/{frame.totalStops})
              </div>
              <div>{frame.prevStop.stopName ?? "(no name)"}</div>
              <div style={{ fontSize: FONT_SIZE.sm, color: COLORS.textMuted, marginTop: 2 }}>
                arrival {fmt(frame.prevStop.arrivalSec)} · departure {fmt(frame.prevStop.departureSec)}
                {frame.prevStop.departureSec > frame.prevStop.arrivalSec &&
                  ` · 停 ${fmtGap(frame.prevStop.departureSec - frame.prevStop.arrivalSec)}`}
              </div>
            </div>

            {frame.nextStop && (
              <div style={{ marginTop: 6, fontSize: FONT_SIZE.base, color: COLORS.textStrong }}>
                <div style={{ color: COLORS.textMuted, fontSize: FONT_SIZE.sm, marginBottom: 2 }}>
                  ↓ 下一站 (#{frame.nextStop.stopSeq}/{frame.totalStops})
                </div>
                <div>{frame.nextStop.stopName ?? "(no name)"}</div>
                <div style={{ fontSize: FONT_SIZE.sm, color: COLORS.textMuted, marginTop: 2 }}>
                  arrival {fmt(frame.nextStop.arrivalSec)}
                  {" · gap "}
                  <span style={{ color: isTripBreak ? "#ef4444" : COLORS.textMuted }}>
                    {fmtGap(frame.gapToNextSec)}
                  </span>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* ── Bottom-right stack: Feature Info + AQI controls + Legend ──
          split 模式要整組讓到 dock 左邊：這疊是 zIndex 30、Monitor 面板是 40，
          不讓位的話點地圖跳出來的事件 popup 與 LEGEND 會整個被蓋掉。
          用 % 而不是算好的 px —— dock 寬度本身就是視窗寬的 widthPct，跟著縮放才對得準。
          top 封頂在工具列下方：popup＋圖例太高時改由兩者各自內捲，不再往上頂出工具列。 */}
      <div
        style={{
          position: "absolute",
          // 桌機品牌列換行時跟著往下讓（--top-bar-shift，單行為 0）
          top: isMobile ? 52 : `calc(${LAYOUT.rightDockTop}px + var(--top-bar-shift, 0px))`,
          // 與左下時間軸共用底邊偏移（LAYOUT.mapBottomInset），兩者底邊對齊
          // 手機英日文版權列折成兩行時，依實際高度（--attrib-bar-h）＋手機 sheet 高度往上讓；一行時仍是 mapBottomInset
          bottom: `max(${LAYOUT.mapBottomInset}px, calc(var(--mobile-sheet-inset, 0px) + var(--attrib-bar-h, 0px) + ${SPACING.sm}px))`,
          // 桌機有導航控制柱（§5.43）時整欄再往左讓 42（控制柱 30 ＋ 間距 12）
          right: navColumnVisible ? `calc(${navColumnRight} + 42px)` : navColumnRight,
          zIndex: Z_INDEX.floatingPanel,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          justifyContent: "flex-end",
          gap: 8,
          pointerEvents: "none",
        }}
      >
        {/* 領土卡（原型）：與停靠 popup 同欄、排在它上方。矮視窗時卡片先縮（自己內捲），圖例（flexShrink 8）保住，否則圖例會被擠到 0 高 */}
        <div style={{ pointerEvents: "auto", display: "flex", flexDirection: "column", flexShrink: 50, minHeight: 0, maxHeight: "100%" }}>
          {!placesCompareActive && <TerritoryCard isDark={isDarkTheme} />}
          {/* 鄉鎮檔案：開著時輪廓卡讓位，大面板停靠在同一欄（手機改放底部面板） */}
          {territoryOpen && territoryProfileCode && !isMobile && !placesCompareActive && (
            <TownProfilePanel isDark={isDarkTheme} variant="desktop" />
          )}
        </div>
        {territoryOpen && territoryProfileCode && !placesCompareActive && (
          <TownProfileMap mapRef={mapRef} styleId={mapStyleId} isDark={isDarkTheme} isMobile={isMobile} />
        )}
        {privateUiFeatureInfo && (
          // popup 優先保留自身高度，圖例吃剩下的空間（圖例 flexShrink 較大，先縮）；
          // AQI 切換器、黃砂面板是 flexShrink:0 的固定高度兄弟，同時開啟時 popup 可縮（minHeight:0）並自行捲動，
          // 不再用固定扣 36px 的 maxHeight（合計高度超出 dock 會往上蓋住工具列）
          // data-measure-avoid：浮動量測條依此避開 popup 的實際寬度（CCTV 460）
          <div data-measure-avoid="" style={{ pointerEvents: "auto", display: "flex", flexDirection: "column", flexShrink: 1, minHeight: 0, maxHeight: "100%", overflowY: "auto" }}>
            <FeatureInfoPanel
              feature={privateUiFeatureInfo}
              onClose={() => setFeatureInfo(null)}
              reservoirContext={reservoirContext}
              isDarkTheme={isDarkTheme}
            />
          </div>
        )}
        {/* AQI 色階圖例已收編進 LegendPanel 的 LEGEND_REGISTRY（AqiLegend），
            這裡只留產品切換器這個「控制項」。
            微型感測器則走 MicroSensorLegend（三模式各自色階）。 */}
        {layerVisibility.aqiImagery && (
          <div style={{ pointerEvents: "auto", flexShrink: 0 }}>
            <AqiProductSwitcher
              current={aqiProduct}
              onChange={setAqiProduct}
              isDark={isDarkTheme}
            />
          </div>
        )}
        {/* 黃砂予測：上游是燒好底圖的 PNG，做成圖片面板（非地圖疊加），圖層開啟時才掛 */}
        {layerVisibility.jmaKosa && (
          <div style={{ pointerEvents: "auto", flexShrink: 0 }}>
            <JmaKosaPanel isDark={isDarkTheme} />
          </div>
        )}
        {/* 領土卡開著時圖例最多占停靠欄 40%（超出在圖例內捲），卡片才不會被長圖例擠扁、雷達留得住；
            40% 以內圖例不跟卡片一起縮（flexShrink 0，TERR-4：原本兩者同縮，圖例最後一行被切），由卡片細項內捲吸收 */}
        <div style={{ pointerEvents: "auto", display: "flex", flexDirection: "column", minHeight: 0, flexShrink: territoryOpen && territorySelected ? 0 : 8, maxHeight: territoryOpen && territorySelected ? "40%" : undefined }}>
          {/* AR-21：不再傳 visibility —— LegendPanel 自己訂閱 layerVisibilityStore，
              App 因無關狀態重繪時 memo 可整個跳過本面板 */}
          {!placesCompareActive && (Object.values(layerVisibility).some(Boolean) || hasAnalysisLegend || (territoryOpen && territoryActiveKey !== null)) && (
            <Suspense fallback={<span role="status">圖例載入中…</span>}>
              {/* LG-9：停靠 popup 開著時圖例轉精簡（只留標題與色票） */}
              <LegendPanel isDarkTheme={isDarkTheme} compact={!!privateUiFeatureInfo} />
            </Suspense>
          )}
        </div>
        {/* 比例尺（§5.43）：停靠欄最底一列，寬度跟欄寬（最小 224）；與上方間距 12（欄 gap 8 ＋ 4）；z<5 不渲染、不留空位 */}
        {/* 兩國並排時改由分隔線兩側各一條（CountryCompareChrome），這裡不畫，免得看不出量的是哪一張 */}
        {navColumnVisible && !countriesCompareActive && !(placesCompareActive && !compareScaleLocked) && (
          <MapScaleBar
            map={mapPrepared ? mapRef.current : null}
            isDarkTheme={isDarkTheme}
            variant="desktop"
            style={{ alignSelf: "stretch", minWidth: 224, flexShrink: 0, marginTop: 4 }}
          />
        )}
      </div>

      {/* 地圖導航控制柱（§5.43 N-1）：右下、與時間軸同基線；Monitor split 時同停靠欄一起讓到 dock 左邊 */}
      {navColumnVisible && (
        <MapNavControls
          map={mapPrepared ? mapRef.current : null}
          isDarkTheme={isDarkTheme}
          variant="desktop"
          measure={measure}
          style={{ position: "absolute", right: navColumnRight, bottom: LAYOUT.mapBottomInset, zIndex: Z_INDEX.mapOverlay }}
        />
      )}

      {/* ── 全域載入狀態條（§5.30）：工具列正下方；拍攝模式只隱藏、不卸載（保留進行中任務） ── */}
        <LoadingStatus
          hidden={captureMode}
          isDarkTheme={isDarkTheme}
          top={isMobile ? 52 : "calc(60px + var(--top-bar-shift, 0px))"}
          playing={timeline.playing || eqReplayPlaying || historicalPlaying}
          rightOffset={topRightOffset}
        />
      {/* ── 地球總覽（§5.47）：縮放 < 3 停穩後國土依圖層數上色＋國碼標籤；拍攝模式、並排比較（含手機兩國切換）、私人畫面不出現 ── */}
      <GlobeOverview
        map={mapPrepared ? mapRef.current : null}
        enabled={!captureMode && !compareEnabled && !countryAb}
        isPrivateView={isPrivateViewForOverlays}
        isDarkTheme={isDarkTheme}
        isMobile={isMobile}
        current={country}
        featureInfoOpen={featureInfo !== null}
        hideCard={isMobile && mobileSheetExpanded}
        unclaimedClickRef={unclaimedClickRef}
        globeCountryPeekRef={globeCountryPeekRef}
        rightOffset={topRightOffset}
        onSwitchCountry={handleGlobeSwitchCountry}
        onOpenLayer={handleGlobeOpenLayer}
      />
      {/* ── 視野提示（§5.42）：視野停在他國時提示切換國家主體（不自動切換）＋開著卻看不到的圖層（§5.42.1）；手機不做 ── */}
      {(viewportHint.target || layerHint.rows.length > 0 || historicalLabelTip || compareTip) && (
        <CountryViewportHint
          target={viewportHint.target}
          current={country}
          onSwitch={viewportHint.switchTo}
          onKeep={viewportHint.keep}
          layers={{ rows: layerHint.rows, more: layerHint.more, total: layerHint.total, onZoomIn: layerHint.zoomIn, onGoTo: layerHint.goTo, onDismiss: layerHint.dismiss }}
          labelsTip={historicalLabelTip}
          compareTip={compareTip}
          isDarkTheme={isDarkTheme}
          rightOffset={topRightOffset}
        />
      )}

      {/* ── BYOK 對話浮層（桌機右側 / 手機底部上拉，自帶 mobile 版型）── */}
      <ChatPanel
        isDarkTheme={isDarkTheme}
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        bridge={chatBridge}
        runChatTurn={runChatTurn}
        onTestKey={testKey}
        compact={featureInfo !== null}
      />

      <MemberPanel key={memberUser?.id ?? "guest"} isOwner={isOwner} open={memberOpen} onClose={() => setMemberOpen(false)} isDarkTheme={isDarkTheme} isMobile={isMobile}
        userId={memberUser?.id ?? null} displayName={String(memberUser?.user_metadata?.full_name ?? memberUser?.user_metadata?.name ?? "")}
        authLoading={memberAuthLoading} labels={memberLabels} visibleKeys={Object.entries(layerVisibility).filter(([, on]) => on).map(([key]) => key)} lockedKeys={lockedKeys}
        onToggleLayer={(key) => { if (knownMemberKeys.has(key)) handleToggleVisibility(key as keyof LayerVisibility); }}
        captureScene={captureMemberScene} restoreScene={restoreMemberScene} capturePlace={captureMemberPlace} restorePlace={restoreMemberPlace} />

      {/* ── 置中視窗（Z_INDEX.modal）──
          ChatPanel、手機 MemberPanel 與置中視窗同為 modal 層，同層前後靠 DOM 順序：
          對話浮層 → 會員面板 → 說明／分享視窗（最後渲染＝最上層）。不要把這幾個往上搬。 */}
      {/* 地圖右鍵選單（§5.44 B1，Z_INDEX.popover）：拍攝模式不開 */}
      <MapContextMenu
        map={mapPrepared ? mapRef.current : null}
        measure={measure}
        isDarkTheme={isDarkTheme}
        enabled={!captureMode}
        onShareLocation={handleShareLocation}
      />
      <InfoModal open={showInfo} onClose={() => setShowInfo(false)} isMobile={isMobile} isDarkTheme={isDarkTheme} />
      <ShareModal open={shareOpen} onClose={() => setShareOpen(false)} isDarkTheme={isDarkTheme} search={shareSearch} />
      {isOwner && <AdminPanel open={adminOpen} onClose={() => setAdminOpen(false)} selfId={memberUser?.id ?? null} />}

      {/*
        ── 圖層掛載（AR-22 P1）────────────────────────────────────
        67 支 layer hook 由 layerHookRegistry 的有序陣列驅動，不再手寫在上方。
        ⚠️ **放在最後是刻意的**：effect 是 children 先於 parent，掛在末尾時
        觸發順序（其他子元件 → LayerHosts → App 自己）與搬移前差異最小。
        理由詳見 src/layers/LayerHost.tsx 檔頭。
      */}
      <LayerHosts deps={hostDeps} />
    </div>
  );
}
