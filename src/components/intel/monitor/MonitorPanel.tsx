import {
  useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState,
  type ReactNode,
} from "react";
import { useWallClock } from "../../../hooks/useWallClock";
import { IntelIcon, ICON } from "../IntelIcon";
import { FONT_CJK, FONT_DATA, MICON, smoothPressure } from "../intelTokens";
import { ELEVATION, RADIUS, FONT_SIZE, LIGHT } from "../../../styles/designTokens";
import { type IntelCardEvent } from "../IntelCard";
import { type TimeRange } from "../IntelFilters";
import { fetchPressureIndex, fetchMarketIndex, trendingKeys as buildTrendingKeys,
  type PressureIndexNow, type MarketIndex } from "../../../data/intelLoaders";
import type { AlertBounds } from "./monitorHistory";
import { isBriefTopic, topicOf, topics, WATER_TOPIC, WatchContext, type Topic, type WatchValues } from "./monitorTopics";
import { WaterPanel } from "./WaterPanel";
import { PlainBoard } from "./PlainBoard";
import type { PlainInputs } from "./usePlainItems";
import { TopicBrief, SideNav, SideDetail, SideReplay, SourceDetails, useSourceSamples } from "./MonitorSide";
import { AlertEvidence, DailyNotes, EventReplay, PowerEvidence, alertRows } from "./ObservationDesk";
import { useMonitorResource } from "../../../hooks/useMonitorResource";
import { fetchActiveAlertsOrThrow, type ActiveAlert } from "../../../data/alertsLoader";
import { useMonitorDashboardData } from "../../../hooks/useMonitorDashboardData";
import { MonitorDataStatus } from "./MonitorDataStatus";

import {
  fetchNewsEventDates, fetchNewsEventsDayClusters, isNewsEventSourceStale,
  latestNewsEventDay, type NewsFilter,
} from "../../../data/newsEventsLoader";
import {
  fetchAlertSummary,
  tallySummary, indexSeries, EMPTY_TALLY, emptySeries, nullSeries,
} from "../../../data/alertsLoader";
import { useIntelPollingQuery } from "../../../hooks/useIntelPollingQuery";
import type { NewsCategory } from "../../../data/newsEventTypes";
import { timeStore } from "../../../state/timeStore";
import { TimelineDock } from "./TimelineDock";
import { NewsFeedPanel } from "./NewsFeedPanel";
import { AlertBoard } from "../alerts/AlertBoard";
import { SituationOverview } from "./SituationOverview";
import { TwseTicker } from "./PressureRing";
import { SituationCards } from "./SituationCards";
import { LiveWall } from "./LiveWall";
import { HazardWatchStrip } from "./HazardWatchStrip";
import { PowerCard } from "./PowerCard";
import { HotspotsWidget } from "./HotspotsWidget";
import { HourlyHistogramWidget } from "./HourlyHistogramWidget";
import { TriageWidget } from "./TriageWidget";
import { PrisonCard } from "./PrisonCard";
import { AirportPaxCard } from "./AirportPaxCard";
import { ERCard } from "./ERCard";
import { PlaBoard } from "./PlaBoard";
import { VesselZoneCard } from "./VesselZoneCard";
import { FoodPriceBoard } from "./FoodPriceBoard";
import { TraDelayBoard } from "./TraDelayBoard";
import { TelecomStatusCard } from "./TelecomStatusCard";
import { IsrSatellitePassCard } from "./IsrSatellitePassCard";
import {
  TyphoonCard, EarthquakeCard, RadiationCard, LightningCard,
} from "./HazardCards";
import {
  MONITOR_VISIBLE_LAYOUT,
  MONITOR_GRID_ROW_HEIGHT, MONITOR_GRID_GAP, MONITOR_CONTENT_ZOOM,
  type MonitorWidgetId, type MonitorGridItem,
} from "./monitorLayout";
import { buildMonitorTree, nodeWidth, type MonitorNode } from "./monitorPacking";
import {
  MONITOR_SPLIT_DOCK, MONITOR_SPLIT_VISIBLE_LAYOUT, type MonitorMode,
} from "./monitorSplitLayout";
import { useNewsFilter } from "../../../hooks/useNewsFilter";
import {
  MonitorStyleContext, loadMonitorStyle, saveMonitorStyle, type MonitorStyle,
} from "./monitorStyle";
import { MonitorCardFrame } from "./MonitorCardFrame";
import { useMonitorFreshness } from "./monitorFreshness";
import { maxSourceSuccessMs, newsFreshnessInput } from "./newsFreshness";
import { MonitorNote } from "./MonitorMetric";
import { MONITOR_CARD_META, monitorCardTitle } from "./monitorCardMeta";
import { useLocale, localeStore } from "../../../state/localeStore";
import type { MessageKey } from "../../../i18n/keys";
import { MF } from "./monitorFont";
import { IntelThemeProvider, getIntelPalette } from "../intelTheme";

const EMPTY_PRESSURE: PressureIndexNow = {
  composite: 0, level: null, vs_baseline: null, vs_1h_ago: null, per_signal: [], asof: null,
};
const EMPTY_MARKET: MarketIndex = {
  index: 0, prev_close: 0, open: 0, high: 0, low: 0, change: 0, change_pct: null,
  turnover: null, time: null, status: null,
};
const EMPTY_CLUSTERS: Cluster[] = [];
/** P5 淡色面板（S1／W1）：淡灰 gray-100，白卡疊在上面才分得出層次；全屏用不透明 */
const MON_LIGHT_PANEL = "rgba(243,244,246,0.95)";
const MON_LIGHT_PANEL_SOLID = "#f3f4f6";
const EMPTY_ALERT_SUMMARY: [] = [];

const RANGE_SEC: Record<TimeRange, number> = { "1h": 3600, "6h": 21600, "24h": 86400 };

// ── 窄螢幕堆疊模式 ──
/** grid 容器實寬 < 此值 → 切換單欄堆疊（量容器寬，非 window 寬） */
const STACK_BREAKPOINT_PX = 1100;
/** 非 fit 的 cell 高度 px：h 個 row + (h-1) 個 gap（沿用原本固定列高的視覺尺寸），
 *  避免 height:auto 讓內部 flex:1 區塊（例如 TimelineDock 密度圖）塌陷 */
function stackCellHeightPx(h: number): number {
  return h * MONITOR_GRID_ROW_HEIGHT + (h - 1) * MONITOR_GRID_GAP;
}
/** 堆疊模式渲染順序：依 (y, x) 排序，視覺閱讀順序與 grid 版一致 */
const MONITOR_STACK_ORDER: MonitorGridItem[] = [...MONITOR_VISIBLE_LAYOUT].sort(
  (a, b) => a.y - b.y || a.x - b.x,
);
/** 座標 → 欄/列樹。佈局是模組常數，拆一次就好 */
const monitorTree: MonitorNode = buildMonitorTree(MONITOR_VISIBLE_LAYOUT);

// ── split 模式（右半邊 dock）的窄版佈局來源 ──
/** split 堆疊模式渲染順序：依 (y, x) 排序，與 MONITOR_STACK_ORDER 同邏輯 */
const MONITOR_STACK_ORDER_SPLIT: MonitorGridItem[] = [...MONITOR_SPLIT_VISIBLE_LAYOUT].sort(
  (a, b) => a.y - b.y || a.x - b.x,
);
/** split 座標 → 欄/列樹 */
const monitorTreeSplit: MonitorNode = buildMonitorTree(MONITOR_SPLIT_VISIBLE_LAYOUT);

// ── v2 卡片殼的高度補償 ──
// v2 每格多一條標題列，且字級改 S13（最小 13px），固定高的格子（非 fit:content）內容
// 會被裁掉。依 1920 實測加高並順移其下格子，維持左右兩欄同止：
// split：左 新聞 14＋信號分級 6＝右 時間軸 6＋警訊 8＋熱區 6＝20（信號分級在 1496 寬圖例會換行，多給一列）
// dock ：左 新聞 15＝中 警訊 9＋熱區 6＝右 時間軸 10＋信號分級 5
const V2_ADJUST_SPLIT: Partial<Record<MonitorWidgetId, Partial<MonitorGridItem>>> = {
  alertBoard: { h: 8 }, hotZones: { y: 14, h: 6 }, triage: { y: 14, h: 6 },
};
const V2_ADJUST_DOCK: Partial<Record<MonitorWidgetId, Partial<MonitorGridItem>>> = {
  newsFeed: { h: 15 }, alertBoard: { h: 9 }, hotZones: { y: 9, h: 6 }, timeline: { h: 10 }, triage: { y: 10, h: 5 },
};
const adjustLayout = (
  layout: MonitorGridItem[], adj: Partial<Record<MonitorWidgetId, Partial<MonitorGridItem>>>,
): MonitorGridItem[] => layout.map((it) => ({ ...it, ...adj[it.i] }));
const V2_LAYOUT = adjustLayout(MONITOR_VISIBLE_LAYOUT, V2_ADJUST_DOCK);
const V2_LAYOUT_SPLIT = adjustLayout(MONITOR_SPLIT_VISIBLE_LAYOUT, V2_ADJUST_SPLIT);
const byYX = (a: MonitorGridItem, b: MonitorGridItem) => a.y - b.y || a.x - b.x;
const V2_STACK_ORDER = [...V2_LAYOUT].sort(byYX);
const V2_STACK_ORDER_SPLIT = [...V2_LAYOUT_SPLIT].sort(byYX);
const v2Tree: MonitorNode = buildMonitorTree(V2_LAYOUT);
const v2TreeSplit: MonitorNode = buildMonitorTree(V2_LAYOUT_SPLIT);

/** v2 標頭的中文模式名（舊版維持 Dock／Split／Wall） */
const MODE_LABEL_V2: Record<MonitorMode, MessageKey> = { dock: "monitor.panel.modeDock", split: "monitor.panel.modeSplit", wall: "monitor.panel.modeWall" };
const STYLE_OPTIONS: { key: MonitorStyle; label: MessageKey; hint: MessageKey }[] = [
  { key: "v2", label: "monitor.panel.styleNew", hint: "monitor.panel.styleNewHint" },
  { key: "legacy", label: "monitor.panel.styleOld", hint: "monitor.panel.styleOldHint" },
];

/** header 的三段模式切換選項 */
const MODE_OPTIONS: { key: MonitorMode; label: string; icon: string[] }[] = [
  { key: "dock", label: "Dock", icon: MICON.minimize! },
  { key: "split", label: "Split", icon: MICON.grid! },
  { key: "wall", label: "Wall", icon: MICON.maximize! },
];

/**
 * 欄/列樹 → DOM。
 * - `cols` 用 grid：`repeat(w, 1fr)` + `span` 保住原本 12 欄的欄寬算式（x/w 不變），
 *   `alignItems:start` 讓各欄各自長高、不互相拉平。
 * - `rows` 用 flex 直向堆疊：上面的 widget 長高，下面的順勢下移。
 * - `fit: "content"` 的 widget 高度 auto（不留白、不格內捲）；其餘吃 h 當固定高。
 */
function renderMonitorNode(
  node: MonitorNode, widgets: Record<MonitorWidgetId, ReactNode>, key?: string,
  /**
   * 上層是「等高模式」的橫向 flex 容器（見 cols 分支的 allLeaf）。
   *
   * ⚠️ 2026-08-20 修：那層是 flex **row**（為了讓 height:auto 的卡片靠 align-self:stretch
   * 撐滿被拉平的格高）。橫向 flex 的主軸是寬度，本 cell 沒有 flex-grow 就會退化成
   * shrink-to-fit —— 實測 1920 寬的 split：格子 413px、卡片只長到內容寬
   * （在監 261 / 機場 296 / 公衛 267），右邊各留一大塊空白。
   * 加 `flex:1 1 0%` 才會撐滿欄寬（taiex 之所以「看起來正常」只是它內容本來就超過 413）。
   */
  fillWidth = false,
): ReactNode {
  if (node.t === "widget") {
    const fit = node.item.fit === "content";
    return (
      <div
        key={node.item.i}
        className="mtp-scroll mtp-monitor-cell"
        data-widget={node.item.i}
        style={{
          minWidth: 0, minHeight: 0,
          height: fit ? "auto" : stackCellHeightPx(node.item.h),
          display: "flex", flexDirection: "column",
          flex: fillWidth ? "1 1 0%" : undefined,
          overflow: fit ? "visible" : "auto",
        }}
      >
        {widgets[node.item.i]}
      </div>
    );
  }
  if (node.t === "cols") {
    // 子項**全是單一 widget** → 拉平等高：並排的資訊卡（災害四卡、TAIEX|公衛、
    // 在監|機場）底部對齊才好掃視，各自長高會參差 20~30px。
    // 只要有一個子項是 rows（= 巢狀的「欄」），就維持 start —— 那是左右兩大欄的
    // 情境，兩欄長度天差地遠（下半左欄 ~2000px、右欄 ~1500px），拉平會讓短的那欄
    // 底下拖一大片空白。
    const allLeaf = node.children.every((c) => c.t === "widget");
    return (
      <div
        key={key}
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${node.w}, minmax(0, 1fr))`,
          gap: MONITOR_GRID_GAP,
          alignItems: allLeaf ? "stretch" : "start",
          minWidth: 0,
        }}
      >
        {node.children.map((c, k) => (
          <div
            key={k}
            style={{
              gridColumn: `span ${nodeWidth(c)}`,
              minWidth: 0,
              // 等高模式下這層要是 flex，裡面的 widget cell（height:auto）才會
              // 靠 align-self:stretch 撐滿被拉高的格子，否則卡片背景仍只有內容高
              display: allLeaf ? "flex" : undefined,
            }}
          >
            {renderMonitorNode(c, widgets, `c${k}`, allLeaf)}
          </div>
        ))}
      </div>
    );
  }
  if (node.t === "rows") {
    return (
      <div
        key={key}
        style={{ display: "flex", flexDirection: "column", gap: MONITOR_GRID_GAP, minWidth: 0 }}
      >
        {node.children.map((c, k) => renderMonitorNode(c, widgets, `r${k}`))}
      </div>
    );
  }
  // 互卡區塊：照原本固定列高網格畫
  return (
    <div
      key={key}
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${node.w}, minmax(0, 1fr))`,
        gridAutoRows: `${MONITOR_GRID_ROW_HEIGHT}px`,
        gap: MONITOR_GRID_GAP, alignContent: "start", minWidth: 0,
      }}
    >
      {node.items.map((item) => (
        <div
          key={item.i}
          className="mtp-scroll mtp-monitor-cell"
          data-widget={item.i}
          style={{
            gridColumn: `${item.x - node.x0 + 1} / span ${item.w}`,
            gridRow: `${item.y - node.y0 + 1} / span ${item.h}`,
            minWidth: 0, minHeight: 0,
            display: "flex", flexDirection: "column", overflow: "auto",
          }}
        >
          {widgets[item.i]}
        </div>
      ))}
    </div>
  );
}

/** 新聞格的新鮮度：送標題列；showReason 時在卡片內顯示原因（停更說明） */
function NewsFreshness({ widgetId, input, showReason }: { widgetId: MonitorWidgetId; input: ReturnType<typeof newsFreshnessInput>; showReason: boolean }) {
  const fresh = useMonitorFreshness(widgetId, { time: input.time, dataMs: input.dataMs, reason: input.reason });
  if (!showReason || !fresh.reason) return null;
  return <MonitorNote tone={fresh.state === "stopped" ? "err" : "warn"}>{fresh.reason}</MonitorNote>;
}

/** Taipei 00:00 of a YYYY-MM-DD string → unix seconds */
function dayKeyToStartTs(key: string): number {
  if (!key || key.length < 10) return Math.floor(Date.now() / 1000) - 8 * 3600;
  // "2026-06-13" → "2026-06-13T00:00:00+08:00"
  const ms = Date.parse(`${key}T00:00:00+08:00`);
  return Math.floor(ms / 1000);
}

interface Cluster {
  county: string | null;
  location_name: string | null;
  lon: number | null;
  lat: number | null;
  events: IntelCardEvent[];
  /** 新聞管線彙整時間（epoch 毫秒）；RPC 尚未回傳時為 null */
  aggregatedAt: number | null;
}

const EMPTY_ACTIVE: ActiveAlert[] = [];

interface Props {
  /** Existing owner policy, resolved by App; null never exposes protected card data. */
  privateDataScope?: string | null;
  open: boolean;
  onClose: () => void;
  /**
   * 與 layer 共享的 filter（同步雙向）。**主站不傳** —— AR-22 P4 起本元件自己
   * per-key 訂閱 `newsEvents` 的參數 slot（`useNewsFilter`），與圖層讀寫同一份值。
   * 保留 prop 是給測試 / 未來的受控情境；有 prop 就以 prop 為準。
   */
  filter?: NewsFilter;
  onFilterChange?: (next: NewsFilter) => void;
  onSelectLocation?: (lon: number, lat: number, bounds?: AlertBounds) => void;
  /** 把異常地點標在地圖上用；沒給就不標 */
  getMap?: () => mapboxgl.Map | null;
  externalSelectedId?: number | null;
  /** 呈現模式。主站傳入受控；不傳則用內部 state（預設 "dock"，維持舊行為） */
  mode?: MonitorMode;
  onModeChange?: (next: MonitorMode) => void;
  /** 底圖主題（spec §5.35 H2）：新版跟著切暗／淡；舊版一律暗。不傳＝暗 */
  isDarkTheme?: boolean;
}

export function MonitorPanel({
  open, onClose, privateDataScope = null, filter: filterProp, onFilterChange: onFilterChangeProp,
  onSelectLocation, getMap, externalSelectedId,
  mode: modeProp, onModeChange: onModeChangeProp, isDarkTheme = true,
}: Props) {
  // AR-22 P4：主站不傳 filter/onFilterChange，改自己 per-key 訂閱同一個 store slot
  const { filter: storeFilter, setFilter: storeSetFilter } = useNewsFilter();
  const filter = filterProp ?? storeFilter;
  const onFilterChange = onFilterChangeProp ?? storeSetFilter;

  // ── playback state（與 Phase 1 IntelPanel 各自獨立）──
  // `now` 走 wallClock 5s tick：原本 1Hz setState 會讓整棵子樹（IntelCard / TimelineDock /
  // IndicatorPanel / LiveWall…）每秒 reconcile。5s 對 live cutoff、相對時間顯示無感差。
  // 真的需要每秒跳動的元素（TimelineDock 指針）在自己內部訂 1Hz wallClock。
  const i18n = useLocale();
  const now = Math.floor(useWallClock(5_000) / 1000);
  const [isLive, setIsLive] = useState(true);
  const [playbackTs, setPlaybackTs] = useState(now);
  const [playing, setPlaying] = useState(false);
  const [timeRange, setTimeRange] = useState<TimeRange>("24h");
  const [cats, setCats] = useState<NewsCategory[]>([]);
  const [county, setCounty] = useState("全部");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const [dayKey, setDayKey] = useState(() => timeStore.getDateKey());

  // ── 面板尺寸 + 呈現模式 ──
  const [height, setHeight] = useState(0.62);
  // 卡片樣式版本（spec §5.35）：新版統一卡片殼；舊版保留給使用者切回對照
  const [monitorStyle, setMonitorStyleState] = useState<MonitorStyle>(loadMonitorStyle);
  const setMonitorStyle = (s: MonitorStyle) => {
    setMonitorStyleState(s);
    saveMonitorStyle(s);
  };
  const v2 = monitorStyle === "v2";
  // P5：新版跟底圖主題；舊版一律暗（舊版樣式值不改）。暗色 palette 與 COLORS 同值
  const light = v2 && !isDarkTheme;
  const themePalette = useMemo(() => {
    const palette = getIntelPalette(!light);
    // 次要標示也需要在深色圖卡或半透明底圖上可讀。
    return v2 ? { ...palette, textDim: palette.textMuted, textFaint: palette.textMuted } : palette;
  }, [v2, light]);
  const [modeState, setModeState] = useState<MonitorMode>("dock");
  const mode = modeProp ?? modeState;
  const setMode = onModeChangeProp ?? setModeState;

  // ── 全部資料 ──
  const dashboard = useMonitorDashboardData(open, privateDataScope);
  const [analysis, setAnalysis] = useState<MonitorWidgetId | null>(null);
  const [topic, setTopic] = useState<Topic | null>(null);
  const [waterOpen, setWaterOpen] = useState(false);
  /** 有異常的圖表卡：類別頁排最前，總覽只放這些 */
  const [flagged, setFlagged] = useState<MonitorWidgetId[]>([]);
  const [watch, setWatch] = useState<WatchValues>({});
  const [mapOnly, setMapOnly] = useState(false);
  const [noticeId, setNoticeId] = useState("");
  const showAnalysis = v2 && i18n.active === "zh-TW";
  const activeAlerts = useMonitorResource({
    open: open && showAnalysis, foregroundOnly: true, queryKey: "monitor:active-alerts", intervalMs: 60_000,
    emptyData: EMPTY_ACTIVE, load: fetchActiveAlertsOrThrow,
  });
  useEffect(() => {
    if (!open || !showAnalysis) { setAnalysis(null); setTopic(null); setMapOnly(false); }
    if (!open || !showAnalysis || activeAlerts.status === "denied") setNoticeId("");
  }, [open, showAnalysis, activeAlerts.status]);
  const samples = useSourceSamples(open && showAnalysis, dashboard.sourceHealth);
  const sourceHealth = dashboard.sourceHealth.data;
  const trending = dashboard.trending.data;
  const alertSeriesRows = dashboard.alertSeries.data;
  const [smoothed, setSmoothed] = useState<number>(0);
  const fKey = `${filter.minRelevance}|${filter.eventsOnly ? 1 : 0}|${filter.minSeverity}`;
  const newsFilter = useMemo(() => ({ ...filter }), [fKey]);
  const loadClusters = useCallback(async () => {
    const rows = await fetchNewsEventsDayClusters(dayKey, newsFilter);
    if (rows.length === 0) {
      const latestDay = latestNewsEventDay(await fetchNewsEventDates());
      if (isNewsEventSourceStale(dayKey, latestDay)) {
        return {
          status: "error" as const,
          data: EMPTY_CLUSTERS,
          lastSuccessAt: null,
          message: latestDay
            ? localeStore.getSnapshot().t("monitor.panel.newsStaleSince", { day: latestDay })
            : localeStore.getSnapshot().t("monitor.panel.newsStaleNone"),
        };
      }
    }
    const data: Cluster[] = rows.map((r) => ({
      county: r.county,
      location_name: r.location_name,
      lon: r.lon,
      lat: r.lat,
      aggregatedAt: r.aggregated_at ? Date.parse(r.aggregated_at) : null,
      events: (r.events ?? []).map<IntelCardEvent>((e, idx, arr) => ({
        ...e, county: r.county ?? undefined, location_name: r.location_name ?? undefined,
        related_count: Math.max(0, arr.length - 1 - idx),
      })),
    }));
    return { status: "ready" as const, data, lastSuccessAt: Date.now() };
  }, [dayKey, newsFilter]);
  const clustersQuery = useIntelPollingQuery({
    enabled: open, foregroundOnly: true, queryKey: `${dayKey}|${fKey}`, intervalMs: 60_000,
    emptyData: EMPTY_CLUSTERS, load: loadClusters,
  });
  const clusters = clustersQuery.data;

  const pressureQuery = useIntelPollingQuery({
    enabled: open, foregroundOnly: true, queryKey: "pressure", intervalMs: 60_000,
    emptyData: EMPTY_PRESSURE, load: fetchPressureIndex,
  });
  const marketQuery = useIntelPollingQuery({
    enabled: open, foregroundOnly: true, queryKey: "market", intervalMs: 60_000,
    emptyData: EMPTY_MARKET, load: fetchMarketIndex,
  });
  const alertSummaryQuery = useIntelPollingQuery({
    enabled: open, foregroundOnly: true, queryKey: "alert-summary", intervalMs: 60_000,
    emptyData: EMPTY_ALERT_SUMMARY, load: fetchAlertSummary,
  });
  const pressure = pressureQuery.data;

  useEffect(() => {
    if (pressureQuery.status !== "ready") return;
    setSmoothed((prev) => smoothPressure(prev || null, pressureQuery.data.composite));
  }, [pressureQuery.status, pressureQuery.data]);

  // ── 訂閱 timeStore 日期變化（rule 6）；guarded polling 依 dayKey 重抓 clusters ──
  useEffect(() => {
    if (!open) return;
    const handler = (key: string) => {
      if (!key) return;
      setDayKey(key);
    };
    handler(timeStore.getDateKey());
    const unsub = timeStore.subscribeDate(handler);
    return unsub;
  }, [open, fKey]);

  // playback animation
  // 原本 setInterval(70ms) ≈14Hz setState 把整棵子樹拖著 reconcile。
  // 改 rAF + ref 累積 + 200ms commit throttle：演進是 frame-rate independent
  // 的，UI commit 降到 5Hz（人眼無感差，列表更穩）。
  const spanRef = useRef(RANGE_SEC[timeRange]);
  spanRef.current = RANGE_SEC[timeRange];
  const playbackRef = useRef(playbackTs);
  playbackRef.current = playbackTs;
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    let lastCommit = last;
    const PLAYBACK_SECONDS = 6.3; // 原本 70ms × 90 ticks ≈ 走完整 span
    const tick = (t: number) => {
      const dt = (t - last) / 1000;
      last = t;
      const advance = (spanRef.current / PLAYBACK_SECONDS) * dt;
      const nowNow = Math.floor(Date.now() / 1000);
      const next = playbackRef.current + advance;
      if (next >= nowNow) {
        playbackRef.current = nowNow;
        setPlaybackTs(nowNow);
        setPlaying(false);
        setIsLive(true);
        return;
      }
      playbackRef.current = next;
      if (t - lastCommit >= 200) {
        setPlaybackTs(Math.floor(next));
        lastCommit = t;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  // external selection
  useEffect(() => {
    if (externalSelectedId == null) return;
    setSelectedId(externalSelectedId);
    setExpandedId(externalSelectedId);
  }, [externalSelectedId]);

  const effectivePlayback = isLive ? now : playbackTs;
  const dayStartTs = useMemo(() => dayKeyToStartTs(dayKey), [dayKey]);

  // flat events (filtered)
  const flatEvents = useMemo<IntelCardEvent[]>(() => {
    const out: IntelCardEvent[] = [];
    const windowStart = isLive ? dayStartTs : now - RANGE_SEC[timeRange];
    for (const c of clusters) {
      for (const e of c.events) {
        if (e.published_ts < windowStart) continue;
        if (e.published_ts > effectivePlayback) continue;
        if (cats.length > 0 && !cats.includes((e.category ?? "other") as NewsCategory)) continue;
        if (county !== "全部" && (c.county ?? "") !== county) continue;
        out.push(e);
      }
    }
    out.sort((a, b) => b.published_ts - a.published_ts);
    return out;
  }, [clusters, cats, county, effectivePlayback, timeRange, isLive, dayStartTs]);

  // 全天版本（給 TimelineDock + IndicatorPanel histogram 用，不受 timeRange 窗影響）
  const allEventsToday = useMemo<IntelCardEvent[]>(() => {
    const out: IntelCardEvent[] = [];
    for (const c of clusters) {
      for (const e of c.events) {
        if (cats.length > 0 && !cats.includes((e.category ?? "other") as NewsCategory)) continue;
        if (county !== "全部" && (c.county ?? "") !== county) continue;
        out.push(e);
      }
    }
    out.sort((a, b) => b.published_ts - a.published_ts);
    return out;
  }, [clusters, cats, county]);

  const countyByEventId = useMemo(() => {
    const m = new Map<number, string>();
    for (const c of clusters) for (const e of c.events) m.set(e.id, c.county ?? "");
    return m;
  }, [clusters]);

  const locByEventId = useMemo(() => {
    const m = new Map<number, { lon: number; lat: number }>();
    for (const c of clusters) {
      if (c.lon == null || c.lat == null) continue;
      for (const e of c.events) m.set(e.id, { lon: c.lon, lat: c.lat });
    }
    return m;
  }, [clusters]);

  const alertTally = useMemo(
    () => (alertSummaryQuery.status === "ready" ? tallySummary(alertSummaryQuery.data) : EMPTY_TALLY),
    [alertSummaryQuery],
  );
  const alertSeries = useMemo(
    // 新版：查詢失敗＝缺值（不畫成 24 格 0）；舊版維持原畫面
    () => (alertSeriesRows.length ? indexSeries(alertSeriesRows)
      : v2 && dashboard.alertSeries.status === "error" ? nullSeries() : emptySeries()),
    [alertSeriesRows, v2, dashboard.alertSeries.status],
  );

  const trendingKeySet = useMemo(() => buildTrendingKeys(trending), [trending]);
  const isTrendingFor = (e: IntelCardEvent) => {
    const c = countyByEventId.get(e.id);
    if (!c) return false;
    return trendingKeySet.has(`${c}|${e.category ?? "other"}`);
  };

  // resize drag
  const draggingRef = useRef(false);
  useEffect(() => {
    if (!open || mode !== "dock") return;
    const move = (e: MouseEvent) => {
      if (!draggingRef.current) return;
      const f = (window.innerHeight - e.clientY) / window.innerHeight;
      setHeight(Math.max(0.3, Math.min(0.92, f)));
    };
    const up = () => {
      draggingRef.current = false;
      document.body.style.cursor = "";
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
    };
  }, [open, mode]);

  // grid 容器實寬（非 window 寬——面板 inset 依 mode 而異：wall/split 都不同於 dock）→
  // 窄於斷點時切堆疊模式（斷點本身也依 mode 選，見下方 stackBreakpointPx）。
  // 做法比照 TimeseriesSparkline 的 useLayoutEffect + ResizeObserver 模式。
  const gridRef = useRef<HTMLDivElement>(null);
  const [gridWidth, setGridWidth] = useState(0);
  useLayoutEffect(() => {
    // `open` 入 deps：MonitorPanel 在 App.tsx 是常駐掛載（!open 只是 return null），
    // 容器 DOM 節點要等 open 變 true 才存在，[] deps 會讓 observer 永遠接不到它。
    const el = gridRef.current;
    if (!el) return;
    const measure = (width: number) => {
      if (width === 0) return; // 元素隱藏時維持原值
      setGridWidth(Math.round(width));
    };
    measure(el.clientWidth);
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) measure(entry.contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [open]);
  const stackBreakpointPx = mode === "split" ? MONITOR_SPLIT_DOCK.stackBreakpointPx : STACK_BREAKPOINT_PX;
  const isStacked = gridWidth > 0 && gridWidth < stackBreakpointPx;

  if (!open) return null;

  const onScrub = (ts: number) => {
    setPlaybackTs(ts);
    setIsLive(ts >= now);
    setPlaying(false);
  };
  const goLive = () => {
    setIsLive(true);
    setPlaying(false);
    setPlaybackTs(now);
  };
  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (isLive || playbackTs >= now) setPlaybackTs(now - RANGE_SEC[timeRange]);
    setIsLive(false);
    setPlaying(true);
  };
  const side = showAnalysis && mode === "split";
  const locate = onSelectLocation ? (lon:number, lat:number, bounds?:AlertBounds) => {
    onSelectLocation(lon,lat,bounds);
    if (side && window.innerWidth < 820) setMapOnly(true);
  } : undefined;
  const onSelectCard = (id: number) => {
    setSelectedId(id);
    const loc = locByEventId.get(id);
    if (loc && locate) locate(loc.lon, loc.lat);
  };
  const onToggleExpand = (id: number) => setExpandedId((p) => (p === id ? null : id));
  const toggleCat = (k: NewsCategory) =>
    setCats((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]));

  const onPickHotspot = (cty: string) => {
    setCounty(cty);
    const ev = allEventsToday.find(
      (e) => countyByEventId.get(e.id) === cty && e.published_ts <= effectivePlayback,
    );
    if (ev) {
      setSelectedId(ev.id);
      setExpandedId(ev.id);
      const loc = locByEventId.get(ev.id);
      if (loc && locate) locate(loc.lon, loc.lat);
    }
  };

  const severeCount = allEventsToday.filter((e) => (e.severity ?? 0) >= 3).length;

  // 新聞三格（時間軸、熱區、信號分級）的資料時間＝已上圖的最新一則發布時間。
  // 取未經縣市／類別篩選的整份資料，否則切到冷門縣市時間會倒退、看起來像停更。
  let latestNewsTs: number | null = null;
  for (const c of clusters) for (const e of c.events) {
    if (latestNewsTs === null || e.published_ts > latestNewsTs) latestNewsTs = e.published_ts;
  }
  // 時間＝新聞管線彙整時間（每 30 分跑一次，凌晨沒有新新聞也會前進）。
  // 但彙整照跑不代表收集器活著：最新一則已超過 12 小時就改用發布時間判斷，讓停更顯示出來。
  let newsAggregatedMs: number | null = null;
  for (const c of clusters) {
    if (c.aggregatedAt != null && Number.isFinite(c.aggregatedAt)
      && (newsAggregatedMs === null || c.aggregatedAt > newsAggregatedMs)) newsAggregatedMs = c.aggregatedAt;
  }
  const latestNewsMs = latestNewsTs != null ? latestNewsTs * 1000 : null;
  // 收集器是否活著看未篩選的來源健康；clusters 是依日期＋篩選的結果，歷史日期或篩選後很舊都不代表停更
  const newsFresh = newsFreshnessInput({
    dayKey, nowMs: now * 1000, latestNewsMs, aggregatedMs: newsAggregatedMs,
    healthMs: maxSourceSuccessMs(sourceHealth?.rows),
  });
  const newsTime = (id: MonitorWidgetId, showReason = false) => (
    <NewsFreshness widgetId={id} input={newsFresh} showReason={showReason} />
  );

  // widget id → 節點。座標由 monitorLayout.ts（排版沙盒定稿）決定，這裡只負責接線。
  const newsDerived = (id: MonitorWidgetId, children: ReactNode) => <>
    {newsTime(id)}
    <MonitorDataStatus label={i18n.t("monitor.data.news")} query={clustersQuery} />
    {clustersQuery.lastSuccessAt !== null ? children : null}
  </>;

  const widgets: Record<MonitorWidgetId, ReactNode> = {
    // 警訊整合不送資料時間：警報 RPC 只回計數、不帶警報時間（瀏覽器收到的時間不是資料時間）
    newsFeed: (
      <>{newsTime("newsFeed", true)}<MonitorDataStatus label={i18n.t("monitor.data.trending")} query={dashboard.trending} /><NewsFeedPanel
        events={flatEvents}
        cats={cats}
        onToggleCat={toggleCat}
        onResetCats={() => setCats([])}
        timeRange={timeRange}
        onTimeRange={(r) => {
          setTimeRange(r);
          goLive();
        }}
        county={county}
        onCounty={setCounty}
        filter={filter}
        onFilterChange={onFilterChange}
        selectedId={selectedId}
        expandedId={expandedId}
        onSelectCard={onSelectCard}
        onToggleExpand={onToggleExpand}
        isTrendingFor={isTrendingFor}
        nowTs={now}
        status={clustersQuery.status}
        lastSuccessAt={clustersQuery.lastSuccessAt}
        message={clustersQuery.message}
      /></>
    ),
    alertBoard: (
      <><MonitorDataStatus label={i18n.t("monitor.data.alertSeries")} query={dashboard.alertSeries} /><AlertBoard
        tally={alertTally}
        status={alertSummaryQuery.status}
        lastSuccessAt={alertSummaryQuery.lastSuccessAt}
        series={alertSeries}
        accent={themePalette.accent}
        nowTs={now}
      /></>
    ),
    internetHealth: <TelecomStatusCard open={open} nowTs={now} />,
    histogram: newsDerived("histogram", <HourlyHistogramWidget events={allEventsToday} />),
    timeline: newsDerived("timeline",
      <TimelineDock
        events={allEventsToday}
        dayStartTs={dayStartTs}
        nowTs={now}
        playbackTs={effectivePlayback}
        isLive={isLive}
        playing={playing}
        onScrub={onScrub}
        onLive={goLive}
        onTogglePlay={togglePlay}
        alertSeries={alertSeries}
      />
    ),
    triage: newsDerived("triage", <TriageWidget events={allEventsToday} />),
    hotZones: newsDerived("hotZones",
      <HotspotsWidget
        events={allEventsToday}
        trending={trending}
        countyByEventId={countyByEventId}
        onPickHotspot={onPickHotspot}
      />
    ),
    situationOverview: (
      <><MonitorDataStatus label={i18n.t("monitor.data.sourceHealth")} query={dashboard.sourceHealth} /><SituationOverview
        pressure={pressure}
        smoothedScore={smoothed}
        status={pressureQuery.status}
        lastSuccessAt={pressureQuery.lastSuccessAt}
        sourceHealth={sourceHealth}
        sourceHealthAvailable={dashboard.sourceHealth.lastSuccessAt !== null}
        totalEvents={clustersQuery.lastSuccessAt !== null ? allEventsToday.length : null}
        severeCount={clustersQuery.lastSuccessAt !== null ? severeCount : null}
      /></>
    ),
    taiex: <TwseTicker data={marketQuery.data} status={marketQuery.status} lastSuccessAt={marketQuery.lastSuccessAt} open={open} />,
    liveWall: <LiveWall />,
    situationCards: <><MonitorDataStatus label={i18n.t("monitor.data.health")} query={dashboard.health} /><SituationCards health={dashboard.health.data} /></>,
    plaBoard: <PlaBoard open={open} />,
    vesselZone: <VesselZoneCard open={open} />,
    foodPriceBoard: <FoodPriceBoard open={open} />,
    traDelay: <TraDelayBoard open={open} />,
    isrSatellitePasses: <IsrSatellitePassCard open={open} />,
    hazardStrip: <HazardWatchStrip />,
    powerCard: <>
      <MonitorDataStatus label={i18n.t("monitor.data.powerSummary")} query={dashboard.powerDashboard} />
      <MonitorDataStatus label={i18n.t("monitor.data.powerUnits")} query={dashboard.powerDay} />
      <MonitorDataStatus label={i18n.t("monitor.data.powerTrend")} query={dashboard.powerTrend} />
      <PowerCard dashboard={dashboard.powerDashboard.data} day={dashboard.powerDay.data} dayStatus={dashboard.powerDay.status === "unknown" ? "loading" : dashboard.powerDay.status} trend={dashboard.powerTrend.data} />
    </>,
    erCongestion: <ERCard open={open} />,
    prison: <><MonitorDataStatus label={i18n.t("monitor.data.prison")} query={dashboard.prison} /><PrisonCard latest={dashboard.prison.data[0] ?? null} series={dashboard.prison.data} /></>,
    airportPax: <AirportPaxCard open={open} />,
    // 災害監看四卡：各自向 src/data 的 summary loader 輪詢（30/15/5/5 min），
    // nowTs 吃 MonitorPanel 的 5s wallClock 讓相對時間跟著跳
    typhoon: <TyphoonCard open={open} nowTs={now} />,
    earthquake: <EarthquakeCard open={open} nowTs={now} />,
    radiation: <RadiationCard open={open} nowTs={now} />,
    lightning: <LightningCard open={open} nowTs={now} />,
  };

  const activeCard = showAnalysis && open ? analysis : null;
  const focusCard = (id: MonitorWidgetId) => {
    setAnalysis(id);
    if (side) {
      requestAnimationFrame(() => gridRef.current?.parentElement?.querySelector<HTMLButtonElement>(".ms-detail button")?.focus({ preventScroll:true }));
      return;
    }
    requestAnimationFrame(() => {
      const cell = gridRef.current?.querySelector<HTMLElement>(`.mtp-monitor-cell[data-widget="${id}"]`);
      if (!cell) return;
      cell.scrollTop = 0;
      cell.scrollIntoView({ block: "nearest" });
      cell.querySelector<HTMLButtonElement>(".ma-actions button")?.focus({ preventScroll: true });
    });
  };
  const switchTopic = (next: Topic | null, water = false) => {
    setWaterOpen(water);
    setAnalysis(null);
    setTopic(next);
    setNoticeId("");
    setPlaying(false);
    gridRef.current?.scrollTo({ top: 0 });
  };
  const order: readonly MonitorWidgetId[] | null = !side ? null
    : topic ? [...new Set([...flagged.filter((id) => topicOf(id) === topic), ...topics[topic]])]
      : [...new Set<MonitorWidgetId>(["situationOverview", ...flagged])];
  const jump = (id: MonitorWidgetId) => {
    if (order && !order.includes(id)) setTopic(topicOf(id));
    setAnalysis(null);
    requestAnimationFrame(() => {
      const cell = gridRef.current?.querySelector<HTMLElement>(`.mtp-monitor-cell[data-widget="${id}"]`);
      if (!cell) return;
      cell.scrollIntoView({ block: "start" });
      cell.tabIndex = -1;
      cell.focus({ preventScroll: true });
    });
  };
  const back = () => {
    setAnalysis(null);
    requestAnimationFrame(() => gridRef.current?.parentElement?.querySelector<HTMLButtonElement>(".ms-nav nav button[aria-pressed=true]")?.focus({ preventScroll: true }));
  };
  const actions: Partial<Record<MonitorWidgetId, string>> = {
    alertBoard: i18n.t("monitor.observation.alerts"), timeline: i18n.t("monitor.observation.timeline"), triage: i18n.t("monitor.observation.daily"), powerCard: i18n.t("monitor.observation.history"),
  };
  const detail = activeCard === "alertBoard" ? <AlertEvidence alerts={activeAlerts} now={now * 1000} id={noticeId}
    news={side ? clustersQuery.status === "ready" ? flatEvents : null : undefined}
    onNews={id => { jump("newsFeed"); onSelectCard(id); setExpandedId(id); }} />
    : activeCard === "timeline" ? side ? <SideReplay now={now * 1000} locate={locate} /> : <EventReplay />
    : activeCard === "situationOverview" ? <SourceDetails samples={samples} sources={dashboard.sourceHealth} alerts={activeAlerts} power={dashboard.powerDashboard} now={now * 1000} />
    : activeCard === "triage" ? <DailyNotes alerts={activeAlerts} now={now * 1000} expanded={side} onSelect={id => {
      setNoticeId(id);
      focusCard("alertBoard");
    }} />
    : activeCard === "powerCard" ? <PowerEvidence power={dashboard.powerDashboard} trend={dashboard.powerTrend} now={now * 1000} />
    : null;
  const currentRows = alertRows(activeAlerts, now * 1000);
  const priority = currentRows[0];
  const alertsExpired = activeAlerts.lastSuccessAt == null || now * 1000 - activeAlerts.lastSuccessAt > 180000;
  const plainInputs: PlainInputs = {
    power: dashboard.powerDashboard, pressure: pressureQuery, watch,
    alertsWait: activeAlerts.status === "unknown",
    newsWait: clustersQuery.status === "unknown" || dashboard.trending.status === "unknown" || dashboard.sourceHealth.status === "unknown",
    topic: {
      day: dayKey, filter: newsFilter, county, cats, news: clustersQuery.status === "ready" ? allEventsToday : null,
      alerts: activeAlerts.status === "ready" && !alertsExpired ? currentRows : null,
      trending: dashboard.trending.status === "ready" ? trending : null,
      health: dashboard.sourceHealth.status === "ready" ? sourceHealth : null,
    },
  };
  const power = dashboard.powerDashboard;
  const load = power.data?.status;
  const powerAge = now * 1000 - Date.parse(load?.observed_at ?? "");
  // 每格都包同一個卡片殼（樹結構固定，切換新舊版不會 remount 內容、不丟狀態）；
  // v2 畫框＋標題列，舊版 bare（display: contents）
  const cells = Object.fromEntries(
    (Object.keys(widgets) as MonitorWidgetId[]).map((id) => [
      id,
      <MonitorCardFrame key={id} widgetId={id} title={monitorCardTitle(id, i18n)} en={i18n.active === "en" ? "" : MONITOR_CARD_META[id].en} bare={!v2}
        action={showAnalysis && actions[id] && <span className="ma-actions">
          <button type="button" aria-pressed={activeCard === id} onClick={() => {
            if (activeCard === id) setAnalysis(null);
            else { setNoticeId(""); focusCard(id); }
          }}>{activeCard === id ? i18n.t("monitor.observation.back") : actions[id]}</button>
        </span>}
        detail={!side && activeCard === id ? detail : null}>
        {widgets[id]}
        {showAnalysis && !side && id === "triage" && <div className="ma-brief">
          <span>{i18n.t("monitor.observation.priority")}{"　"}{activeAlerts.status === "ready"
            ? alertsExpired ? i18n.t("monitor.observation.expired") : priority ? <strong>{priority.county} · {priority.term}</strong> : i18n.t("monitor.observation.none")
            : activeAlerts.status === "unknown" ? i18n.t("monitor.status.loading") : activeAlerts.status === "denied" ? i18n.t("monitor.status.denied") : i18n.t("monitor.status.error")}</span>
          <span>{i18n.t("monitor.observation.load")}{"　"}{power.status !== "ready" ? power.status === "unknown" ? i18n.t("monitor.status.loading") : power.status === "denied" ? i18n.t("monitor.status.denied") : i18n.t("monitor.status.error")
            : load?.curr_load_mw == null ? i18n.t("monitor.observation.unavailable") : <b>{load.curr_load_mw.toLocaleString("en-US")} MW{powerAge >= 0 && powerAge <= 1200000 ? "" : " · " + i18n.t("monitor.observation.stale")}</b>}</span>
        </div>}
      </MonitorCardFrame>,
    ]),
  ) as Record<MonitorWidgetId, ReactNode>;

  const isWall = mode === "wall";
  const isSplit = mode === "split";

  return (
    <MonitorStyleContext.Provider value={monitorStyle}>
    <IntelThemeProvider palette={themePalette}>
    <WatchContext.Provider value={side ? setWatch : null}>
    {side && mapOnly && <button className="ms-restore" onClick={() => setMapOnly(false)}>{i18n.t("monitor.observation.restore")}</button>}
    <div
      className={`mtp-mon${v2 ? " mtp-mon--v2" : ""}${light ? " mtp-mon--light" : ""}${side ? " mtp-monitor-side" : ""}`}
      data-split={isSplit || undefined}
      data-mode={mode}
      inert={side && mapOnly}
      onKeyDown={e => {
        if (side && activeCard && e.key === "Escape") { e.stopPropagation(); back(); }
      }}
      style={{
        position: "fixed",
        ...(side && mapOnly ? { opacity: 0, visibility: "hidden", pointerEvents: "none" } : {}),
        left: isSplit ? `${(1 - MONITOR_SPLIT_DOCK.widthPct) * 100}%` : (isWall ? 0 : 64),
        right: isSplit ? MONITOR_SPLIT_DOCK.right : 14,
        bottom: isSplit ? MONITOR_SPLIT_DOCK.bottom : (isWall ? 0 : 14),
        // split 的上緣跟著桌機品牌列換行往下讓（--top-bar-shift，App 寫在 <html>；單行為 0）
        top: isSplit ? `calc(${MONITOR_SPLIT_DOCK.top}px + var(--top-bar-shift, 0px))` : (isWall ? 0 : "auto"),
        height: isSplit ? "auto" : (isWall ? "auto" : `${height * 100}vh`),
        // W1：淡色 95% 淡灰（S1 白卡疊在上面）、全屏不透明
        background: light ? (isWall ? MON_LIGHT_PANEL_SOLID : MON_LIGHT_PANEL) : isWall ? "rgba(6,7,11,0.97)" : "rgba(8,9,13,0.86)",
        backdropFilter: "blur(18px)",
        WebkitBackdropFilter: "blur(18px)",
        borderTop: isWall ? "none" : `1px solid ${light ? themePalette.borderMid : themePalette.borderMid}`,
        border: isWall ? "none" : `1px solid ${light ? themePalette.panelBorder : themePalette.panelBorder}`,
        borderRadius: isWall ? 0 : RADIUS.xl,
        zIndex: 40,
        display: "flex", flexDirection: "column",
        overflow: "hidden",
        boxShadow: isWall ? "none" : ELEVATION.dock,
        animation: isSplit
          ? "monitorSlideIn .32s cubic-bezier(0.22,1,0.36,1)"
          : "monitorRise .32s cubic-bezier(0.22,1,0.36,1)",
      }}
    >
      {/* drag handle + header */}
      <div className="ms-head"
        style={{
          flexShrink: 0, position: "relative",
          display: "flex", alignItems: "center", gap: 10,
          // v2：窄面板（1440 以下的 split）時整排換行，切換鈕與「退出」不會被裁掉
          flexWrap: v2 ? "wrap" : undefined, rowGap: v2 ? 6 : undefined,
          padding: v2 ? "10px 14px" : "8px 14px",
          borderBottom: `1px solid ${themePalette.panelBorder}`,
          cursor: mode === "dock" ? "ns-resize" : "default",
        }}
        onMouseDown={(e) => {
          if (mode === "dock") {
            draggingRef.current = true;
            document.body.style.cursor = "ns-resize";
            e.preventDefault();
          }
        }}
      >
        {mode === "dock" && (
          <span
            style={{
              position: "absolute", left: "50%", top: 5,
              transform: "translateX(-50%)",
              width: 44, height: 4, borderRadius: RADIUS.md,
              background: themePalette.borderStrong,
            }}
          />
        )}
        <div
          style={{
            display: "flex", alignItems: "center", gap: 8,
            marginTop: isWall ? 0 : 4,
          }}
        >
          <IntelIcon d={MICON.grid!} size={15} color={themePalette.accent} />
          <span style={{ fontFamily: FONT_CJK, fontSize: v2 ? MF.title : FONT_SIZE.lg, fontWeight: 700, color: v2 ? themePalette.textStrong : "#fff" }}>
            {i18n.t("monitor.panel.title")}
          </span>
          {v2 ? (
            <span
              style={{
                padding: "1px 6px", borderRadius: RADIUS.md,
                border: `1px solid ${themePalette.statusWarn}`,
                fontFamily: FONT_CJK, fontSize: MF.label, color: themePalette.statusWarn, whiteSpace: "nowrap",
              }}
              title={i18n.t("monitor.panel.betaHint")}
            >
              {i18n.t("monitor.panel.beta")}
            </span>
          ) : <>
          <span
            style={{
              fontFamily: FONT_DATA, fontSize: FONT_SIZE.xs, letterSpacing: "2.5px", color: themePalette.textDim,
            }}
          >
            MONITOR
          </span>
          <span
            style={{
              padding: "1px 7px", borderRadius: RADIUS.md,
              background: themePalette.statusWarnSoft,
              border: `1px solid ${themePalette.statusWarnBorder}`,
              fontFamily: FONT_DATA, fontSize: FONT_SIZE.xs, fontWeight: 700, letterSpacing: "1px",
              color: themePalette.statusWarn,
              animation: "presBreathe 3s ease-in-out infinite",
            }}
            title={i18n.t("monitor.panel.betaHint")}
          >
            BETA
          </span>
          </>}
        </div>
        {/* ⚠️ 這行必須是 header 裡唯一可壓縮的東西：flex row 沒有 wrap，其餘項目
            （標題群、三顆模式鈕、退出）都是 nowrap 且 min-width:auto，誰都縮不了。
            split 模式面板只有視窗的 46%，1440 螢幕下固定內容就超過面板寬，
            少了這裡的 minWidth:0 + ellipsis，最右邊的「退出」會被面板的
            overflow:hidden 裁掉且點不到（1440 實測超出 30px）。 */}
        <span className="ms-count"
          style={{
            fontFamily: FONT_DATA, fontSize: v2 ? MF.label : FONT_SIZE.sm, color: themePalette.textFaint,
            marginTop: isWall ? 0 : 4, whiteSpace: "nowrap",
            minWidth: 0, overflow: "hidden", textOverflow: "ellipsis",
          }}
        >
          {clustersQuery.status !== "ready" ? null : v2 ? i18n.t("monitor.panel.todayNews", { count: allEventsToday.length }) : i18n.t("monitor.panel.todayNewsLegacy", { count: allEventsToday.length })}
        </span>
        {showAnalysis && !side && isStacked &&
          <button className="ma-shortcut" onMouseDown={e => e.stopPropagation()} onClick={() => focusCard("timeline")}>{i18n.t("monitor.observation.replay")}</button>}
        <div className="ms-space" style={{ flex: 1 }} />
        <div
          role="group"
          aria-label={i18n.t("monitor.panel.styleGroup")}
          style={{
            display: "inline-flex", flexShrink: 0, padding: 2, gap: 2,
            borderRadius: RADIUS.md, border: `1px solid ${themePalette.controlBorder}`, marginTop: isWall ? 0 : 4,
          }}
        >
          {STYLE_OPTIONS.map(({ key, label, hint }) => {
            const active = monitorStyle === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                title={i18n.t(hint)}
                onClick={(e) => { e.stopPropagation(); setMonitorStyle(key); }}
                onMouseDown={(e) => e.stopPropagation()}
                style={{
                  padding: "3px 8px", borderRadius: 3, border: "none", cursor: "pointer",
                  fontFamily: FONT_CJK, fontSize: v2 ? MF.label : FONT_SIZE.sm, whiteSpace: "nowrap",
                  background: active ? themePalette.accentFaint : "transparent",
                  color: active ? themePalette.accent : themePalette.textMuted,
                }}
              >
                {i18n.t(label)}
              </button>
            );
          })}
        </div>
        <div className="ms-modes" style={{ display: "flex", alignItems: "center", gap: 6, marginTop: isWall ? 0 : 4 }}>
          {MODE_OPTIONS.map(({ key, label, icon }) => {
            const active = mode === key;
            return (
              <button
                key={key}
                onClick={(e) => {
                  e.stopPropagation();
                  setAnalysis(null);
                  setTopic(null);
                  setMode(key);
                }}
                onMouseDown={(e) => e.stopPropagation()}
                style={{
                  display: "inline-flex", alignItems: "center", gap: 6,
                  padding: "5px 11px", borderRadius: RADIUS.lg, cursor: "pointer",
                  fontFamily: FONT_CJK, fontSize: v2 ? MF.label : FONT_SIZE.base,
                  whiteSpace: "nowrap",
                  background: active ? themePalette.accentFaint : themePalette.isDark ? "rgba(255,255,255,0.05)" : LIGHT.controlBg,
                  border: active ? `1px solid ${themePalette.accentSoft}` : `1px solid ${themePalette.borderMid}`,
                  color: active ? themePalette.accent : themePalette.textDefault,
                }}
              >
                <IntelIcon
                  d={icon}
                  size={13}
                  color={active ? themePalette.accent : "currentColor"}
                />
                {v2 ? i18n.t(MODE_LABEL_V2[key]) : label}
              </button>
            );
          })}
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            padding: "5px 11px", borderRadius: RADIUS.lg, cursor: "pointer",
            marginTop: isWall ? 0 : 4,
            fontFamily: FONT_CJK, fontSize: v2 ? MF.label : FONT_SIZE.base, whiteSpace: "nowrap",
            background: themePalette.isDark ? "rgba(255,255,255,0.05)" : LIGHT.controlBg,
            border: `1px solid ${themePalette.borderMid}`,
            color: themePalette.textDefault,
          }}
        >
          <IntelIcon d={ICON.x} size={12} /> {i18n.t("monitor.panel.exit")}
        </button>
      </div>

      {side && <SideNav topic={topic} switchTopic={switchTopic} jump={jump} showMap={() => setMapOnly(true)} />}
      {side && activeCard && <SideDetail key={activeCard} id={activeCard} back={back}>{detail}</SideDetail>}
      {/* header 以下：單一可捲動容器。寬 >= STACK_BREAKPOINT_PX 走 monitorPacking 拆出的
         欄/列樹（x/w 與前後順序照 monitorLayout.ts，高度視 fit 決定），
         窄於此改單欄堆疊（依 y,x 排序，見 MONITOR_STACK_ORDER） */}
      <div
        ref={gridRef}
        inert={side && !!activeCard}
        className="mtp-scroll"
        style={{
          flex: 1, minHeight: 0, overflowY: "auto",
          padding: side ? "10px" : "14px 16px 18px",
          ...(side && activeCard ? { position: "absolute", inset: 0, visibility: "hidden", opacity: 0, pointerEvents: "none" } : {}),
        }}
      >
      {/* 內容縮放層：字級／間距／圖表等比放大（見 MONITOR_CONTENT_ZOOM）。
          刻意包在 gridRef 內層 —— gridRef 要維持實體 px 才量得準 isStacked，
          而 zoom 會讓子層的邏輯座標系縮小（實寬 835 → 邏輯 726），
          欄寬算式與 gap 全部沿用原值，不必為了放大字另調一套座標。 */}
      {side && isBriefTopic(topic) && <PlainBoard key={topic + String(waterOpen)} topic={topic} inputs={plainInputs} now={now*1000}
        locate={locate} getMap={getMap} jump={jump} open={switchTopic} onOrder={setFlagged} detailOpen={waterOpen}
        detail={() => topic === WATER_TOPIC || !topic
          ? <WaterPanel now={now*1000} locate={locate} alerts={plainInputs.topic.alerts} />
          : <TopicBrief openWater={() => switchTopic(WATER_TOPIC, true)} topic={topic} pressure={pressureQuery} watch={watch} now={now*1000}
              inputs={plainInputs.topic} news={{ day: dayKey, count: allEventsToday.length, severe: severeCount, status: clustersQuery.status }}
              jump={jump} go={focusCard} />} />}
      <div className={side ? "ms-grid" : undefined} data-topic={side ? topic : undefined}
        style={{
          // 新版用監看專用字級（S13，monitorFont.ts），不再整體放大；舊版維持 1.15
          zoom: v2 ? 1 : MONITOR_CONTENT_ZOOM,
          display: side ? "grid" : "flex", flexDirection: "column", gap: MONITOR_GRID_GAP,
        }}
      >
        {side || isStacked
          ? (v2
              ? (order ? [...V2_STACK_ORDER_SPLIT].sort((a,b) => order.indexOf(a.i) - order.indexOf(b.i))
                : isSplit ? V2_STACK_ORDER_SPLIT : V2_STACK_ORDER)
              : (isSplit ? MONITOR_STACK_ORDER_SPLIT : MONITOR_STACK_ORDER)).map((item) => (
              <div
                key={item.i}
                className="mtp-scroll mtp-monitor-cell"
                data-widget={item.i}
                style={{
                  width: "100%",
                  // fit 的 widget 高度跟內容；其餘吃 h 當固定高
                  height: side ? undefined : item.fit === "content" || (v2 && (item.i === "triage" || item.i === "hotZones"))
                    ? "auto" : stackCellHeightPx(item.h),
                  flexShrink: 0, // flex column 子元素不設會被壓縮塞進容器高度而非溢出捲動
                  minWidth: 0, minHeight: 0,
                  display: order && !order.includes(item.i) ? "none" : "flex", flexDirection: "column",
                  overflow: item.fit === "content" ? "visible" : "auto",
                }}
              >
                {cells[item.i]}
              </div>
            ))
          : renderMonitorNode(v2 ? (isSplit ? v2TreeSplit : v2Tree) : (isSplit ? monitorTreeSplit : monitorTree), cells)}
      </div>
      </div>

      <style>{`
        /* 每格只有一個 widget 根節點。grow 撐滿 cell（內容仍靠上、不變形）、
           不 shrink：內容比格子高時由 cell 自己捲動，不裁切也不壓到下一列。
           （LiveWall 是 2×2 16:9 磚，實高隨欄寬變動，固定 row span 無法通吃） */
        .mtp-monitor-cell > * { flex: 1 0 auto; min-height: 0; }
        @keyframes monitorRise {
          from { transform: translateY(18px); opacity: 0; }
          to   { transform: translateY(0); opacity: 1; }
        }
        @keyframes monitorSlideIn {
          from { transform: translateX(18px); opacity: 0; }
          to   { transform: none; opacity: 1; }
        }
        @keyframes drawerOpen {
          from { opacity: 0; transform: translateY(-8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes presBreathe {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.62; }
        }
        @keyframes presPulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.45; }
        }
        @keyframes alertBreathe { 0%,100%{opacity:1} 50%{opacity:0.62} }
        @keyframes alertPulse   { 0%,100%{opacity:1} 50%{opacity:0.45} }
        @keyframes alertEdge {
          0%,100% { box-shadow: 0 0 0 0 rgba(239,68,68,0); }
          50%     { box-shadow: 0 0 16px 0 rgba(239,68,68,0.42); }
        }
        @media (prefers-reduced-motion: reduce) {
          [style*="presBreathe"], [style*="presPulse"],
          [style*="alertBreathe"], [style*="alertPulse"], [style*="alertEdge"] {
            animation: none !important;
          }
        }
      `}</style>
    </div>
    </WatchContext.Provider>
    </IntelThemeProvider>
    </MonitorStyleContext.Provider>
  );
}
