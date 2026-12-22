import { useCallback, useEffect, useRef } from "react";
import type { CircleLayer, GeoJSONSource, Map as MapboxMap, MapMouseEvent } from "mapbox-gl";
import {
  fetchGlobalEventCandidateLinksWindow,
  fetchGlobalEventsCurrent,
  fetchGlobalEventsWindow,
  fetchGlobalEventCandidatesWindow,
  selectGlobalSituationEntries,
  selectGlobalEventPlacesAt,
  type GlobalEventPoint,
  type GlobalEventTransitionKind,
  type GlobalEventCandidate,
  type GlobalEventCandidateLink,
  type GlobalEventRecord,
} from "../data/globalEventsLoader";
import {
  GLOBAL_EVENT_CATEGORY_COLOR_EXPR, GLOBAL_EVENT_STORY_COLOR,
} from "../data/globalEventsTypes";
import {
  buildGlobalEventStories, globalEventStoryLabelPlacement, globalEventStoryRadius,
  globalEventStoryRingImage, globalEventStoryShortTitle, packGlobalEventStoryCircles, reservedRadiusForPoints,
  visibleGlobalEventStories, type GlobalEventStoryIndex,
} from "../data/globalEventStories";
import { globalEventStoriesStore } from "../state/globalEventStoriesStore";
import { keepLoadingUntilMapIdle } from "../lib/loadingRegistry";
import { timeStore } from "../state/timeStore";
import type { TimeMode } from "../types";
import { useMapReadyTick } from "./useMapReadyTick";
import { hookLineLayout, hookLineOpacity, hookLinePaint, hookLineWidth } from "../map/lineFillSpec";
import { GLOBAL_EVENT_ICON_RADIUS, GLOBAL_EVENT_LABEL_MIN_ZOOM, filterGlobalEvents, firstPointFeatureByEvent, globalEventShortLabel, globalEventRelations, layoutGlobalEventPoints, recentGlobalEventWindow, selectGlobalEventsOverview, type GlobalEventsView } from "../data/globalEventsPresentation";
import { globalEventsViewStore } from "../state/globalEventsViewStore";
import { fetchGlobalEventMonth, globalEventMonthRange, globalEventMonthToRecords } from "../data/globalEventMonths";
import { startThrottledRaf } from "../utils/throttledRaf";
import { badgeLabelLayout, labelHaloPaint, poiLabelLayout } from "../map/mapStyleScale";

const SOURCE_ID = "global-events-current";
export const GLOBAL_EVENTS_LAYER_ID = "global-events-current-circle";
export const GLOBAL_EVENTS_PULSE_LAYER_ID = "global-events-current-pulse";
export const GLOBAL_EVENTS_RELATIONS_LAYER_ID = "global-events-relations-line";
export const GLOBAL_EVENTS_CLUSTER_LAYER_ID = "global-events-clusters-circle";
/** 「同一故事」圈（語意連結的連通分量，gis-platform 580）；成員點收進圈裡。 */
export const GLOBAL_EVENTS_STORY_LAYER_ID = "global-events-story-circle";
const STORY_CENTER_LAYER_ID = "global-events-story-center";
const RELATIONS_SOURCE_ID = "global-events-relations";
const STORY_SOURCE_ID = "global-events-stories";
const CONNECTORS_SOURCE_ID = "global-events-connectors";
const CLUSTERS_SOURCE_ID = "global-events-clusters";
const CONNECTORS_LAYER_ID = "global-events-connectors-line";
const CLUSTER_LABEL_LAYER_ID = "global-events-clusters-label";
const POINT_IMAGE_ID = "global-events-point-sdf";
const STORY_CENTER_SCALE = 4.5 / GLOBAL_EVENT_ICON_RADIUS;

const EMPTY: GeoJSON.FeatureCollection<GeoJSON.Point> = {
  type: "FeatureCollection",
  features: [],
};
const PULSE_DURATION_MS = 1_800;

function parseTimestampSeconds(value: string | null): number | null {
  if (!value) return null;
  const timestamp = Date.parse(value) / 1000;
  return Number.isFinite(timestamp) ? timestamp : null;
}

export function globalEventTransitions(
  visibleEvents: readonly GlobalEventPoint[],
  previousTime: number | null,
  nextTime: number,
  previouslyVisible: ReadonlySet<string> = new Set(),
): Map<string, GlobalEventTransitionKind> {
  const transitions = new Map<string, GlobalEventTransitionKind>();
  if (previousTime === null || !Number.isFinite(nextTime) || nextTime <= previousTime) return transitions;
  for (const event of visibleEvents) {
    if (transitions.has(event.eventId)) continue;
    const displayFrom = parseTimestampSeconds(event.displayFrom);
    if (displayFrom === null || displayFrom <= previousTime || displayFrom > nextTime) continue;
    transitions.set(event.eventId, event.candidateId
      ? previouslyVisible.has(event.eventId) ? "version_update" : "new_event"
      : event.publicationNo === 1 ? "new_event" : "version_update");
  }
  return transitions;
}

export function globalEventWindowBounds(
  dateKeys: readonly string[],
): { start: string; end: string } | null {
  const keys = [...new Set(dateKeys)].filter((key) => /^\d{4}-\d{2}-\d{2}$/.test(key)).sort();
  const first = keys[0];
  const last = keys[keys.length - 1];
  if (!first || !last) return null;
  const start = new Date(`${first}T00:00:00+08:00`);
  const lastStart = new Date(`${last}T00:00:00+08:00`);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(lastStart.getTime())) return null;
  return {
    start: start.toISOString(),
    end: new Date(lastStart.getTime() + 86_400_000).toISOString(),
  };
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined"
    && typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Small signed-distance circle: synchronous, no image fetch or canvas/WebGL dependency. */
export function globalEventPointImage(): { width: number; height: number; data: Uint8Array } {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const distance = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / 2;
    const offset = (y * size + x) * 4;
    data[offset] = data[offset + 1] = data[offset + 2] = 255;
    data[offset + 3] = Math.round(255 * Math.max(0, Math.min(1, 0.75 + (GLOBAL_EVENT_ICON_RADIUS - distance) / 4)));
  }
  return { width: size, height: size, data };
}

function ensurePointImage(map: MapboxMap): void {
  if (!map.hasImage(POINT_IMAGE_ID)) map.addImage(POINT_IMAGE_ID, globalEventPointImage(), { sdf: true, pixelRatio: 2 });
}

function storyImageId(radius: number, dark: boolean, selected: boolean): string {
  return `global-events-story-ring-${dark ? "d" : "l"}-${radius}${selected ? "-sel" : ""}`;
}

/** 每個用到的半徑各一張圈圖（描邊寬度固定，不能用一張圖縮放）。 */
function ensureStoryImages(map: MapboxMap, radii: Iterable<number>, dark: boolean): void {
  for (const radius of radii) {
    const plain = storyImageId(radius, dark, false);
    if (!map.hasImage(plain)) map.addImage(plain, globalEventStoryRingImage(radius, dark ? GLOBAL_EVENT_STORY_COLOR.dark : GLOBAL_EVENT_STORY_COLOR.light, 2, 0.18), { pixelRatio: 2 });
    const selected = storyImageId(radius, dark, true);
    if (!map.hasImage(selected)) map.addImage(selected, globalEventStoryRingImage(radius, dark ? GLOBAL_EVENT_STORY_COLOR.selectedDark : GLOBAL_EVENT_STORY_COLOR.selectedLight, 3.5, 0.24), { pixelRatio: 2 });
  }
}

function ensureLayers(map: MapboxMap, isDarkTheme: boolean): void {
  ensurePointImage(map);
  for (const id of [RELATIONS_SOURCE_ID, STORY_SOURCE_ID, CONNECTORS_SOURCE_ID, CLUSTERS_SOURCE_ID]) {
    if (!map.getSource(id)) map.addSource(id, { type: "geojson", data: EMPTY });
  }
  if (!map.getLayer(GLOBAL_EVENTS_RELATIONS_LAYER_ID)) map.addLayer({
    id: GLOBAL_EVENTS_RELATIONS_LAYER_ID, type: "line", source: RELATIONS_SOURCE_ID,
    layout: hookLineLayout("globalEvents", GLOBAL_EVENTS_RELATIONS_LAYER_ID),
    paint: hookLinePaint("globalEvents", GLOBAL_EVENTS_RELATIONS_LAYER_ID, { "line-color": "#94a3b8", "line-width": 1, "line-opacity": 0.22 }, { "line-color": "#94a3b8", "line-width": 1, "line-opacity": 0.22 }),
  });
  if (!map.getLayer(CONNECTORS_LAYER_ID)) map.addLayer({
    // Keep legacy IDs, but render only the actual shared location, never an offset line endpoint.
    id: CONNECTORS_LAYER_ID, type: "circle", source: CONNECTORS_SOURCE_ID,
    paint: { "circle-color": "#94a3b8", "circle-radius": 2, "circle-opacity": 0.5 },
  });
  // 故事圈在點的下面：圈內（非成員）的點仍點得到；數字圈在點上面，所以也蓋在圈上。
  if (!map.getLayer(GLOBAL_EVENTS_STORY_LAYER_ID)) map.addLayer({
    id: GLOBAL_EVENTS_STORY_LAYER_ID, type: "symbol", source: STORY_SOURCE_ID,
    layout: {
      "icon-image": ["get", "story_image"],
      "icon-offset": ["get", "icon_offset"],
      "icon-allow-overlap": true, "icon-ignore-placement": true, "icon-padding": 0,
      "icon-pitch-alignment": "viewport", "icon-rotation-alignment": "viewport",
      // 20 則以上的故事全球縮放就出標籤，其餘 z3 起；文字互撞自動隱藏，圈永遠保留。
      "text-field": ["step", ["zoom"], ["case", [">=", ["get", "story_size"], 20], ["get", "story_label"], ""], 3, ["get", "story_label"]],
      "text-optional": true,
      ...poiLabelLayout(),
      "text-max-width": 12,
      "text-anchor": ["get", "text_anchor"],
      "text-offset": ["get", "text_offset"],
      "text-font": ["DIN Pro Medium", "Arial Unicode MS Regular"],
      "symbol-sort-key": ["-", 0, ["get", "story_size"]],
    },
    paint: { "text-color": isDarkTheme ? "#fde68a" : "#78350f", ...labelHaloPaint(isDarkTheme) },
  });
  if (!map.getLayer(STORY_CENTER_LAYER_ID)) map.addLayer({
    // 圈中心一顆分類色小點（故事裡最多的分類）：成員收起來時仍看得出是哪類事件；展開後不畫。
    id: STORY_CENTER_LAYER_ID, type: "symbol", source: STORY_SOURCE_ID,
    filter: ["!", ["get", "expanded"]],
    layout: {
      "icon-image": POINT_IMAGE_ID, "icon-size": STORY_CENTER_SCALE,
      "icon-offset": ["get", "center_offset"],
      "icon-allow-overlap": true, "icon-ignore-placement": true,
      "icon-pitch-alignment": "viewport", "icon-rotation-alignment": "viewport",
    },
    paint: { "icon-color": GLOBAL_EVENT_CATEGORY_COLOR_EXPR, "icon-halo-color": "#0f172a", "icon-halo-width": 1 },
  });
  if (!map.getSource(SOURCE_ID)) {
    map.addSource(SOURCE_ID, { type: "geojson", data: EMPTY });
  }
  if (!map.getLayer(GLOBAL_EVENTS_LAYER_ID)) {
    map.addLayer({
      id: GLOBAL_EVENTS_LAYER_ID,
      type: "symbol",
      source: SOURCE_ID,
      layout: {
        "icon-image": POINT_IMAGE_ID,
        "icon-size": ["get", "icon_scale"],
        "icon-offset": ["get", "icon_offset"],
        "icon-pitch-alignment": "viewport",
        "icon-rotation-alignment": "viewport",
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
        "icon-padding": 0,
        // 短標題：全球縮放不顯示，放大到區域尺度才出現；文字互相碰撞時自動隱藏，點永遠保留。
        "text-field": ["step", ["zoom"], "", GLOBAL_EVENT_LABEL_MIN_ZOOM, ["get", "label_short"]],
        "text-optional": true,
        ...poiLabelLayout(),
        "text-max-width": 9,
        "text-anchor": "top",
        "text-offset": [0, 1.1],
        "text-font": ["DIN Pro Medium", "Arial Unicode MS Regular"],
      },
      paint: {
        "text-color": isDarkTheme ? "#e2e8f0" : "#1e293b",
        ...labelHaloPaint(isDarkTheme),
        "icon-color": GLOBAL_EVENT_CATEGORY_COLOR_EXPR,
        "icon-opacity": 0.9,
        "icon-halo-color": ["case", ["==", ["get", "research_status"], "ai_assessed"], "#e2e8f0", "#0f172a"],
        "icon-halo-width": 1.5,
      },
    });
  }
  if (!map.getLayer(GLOBAL_EVENTS_PULSE_LAYER_ID)) {
    map.addLayer({
      id: GLOBAL_EVENTS_PULSE_LAYER_ID,
      type: "circle",
      source: SOURCE_ID,
      filter: ["in", ["get", "transition_kind"], ["literal", ["new_event", "version_update"]]],
      paint: {
        "circle-radius": 8,
        "circle-color": "transparent",
        "circle-stroke-color": [
          "match", ["get", "transition_kind"],
          "new_event", "#facc15",
          "version_update", "#38bdf8",
          "transparent",
        ],
        "circle-stroke-width": 2.5,
        "circle-stroke-opacity": 0,
        // 動畫由 RAF 逐幀改寫：本層所有可過渡 paint 屬性都關掉 GL transition。任一 setPaintProperty 會替
        // 整層每個屬性重建 transition，隱藏層不再 recalculate → 未設 0 的屬性會卡住 hasTransitions() 持續 render
        "circle-radius-transition": { duration: 0, delay: 0 },
        "circle-stroke-opacity-transition": { duration: 0, delay: 0 },
        "circle-color-transition": { duration: 0, delay: 0 },
        "circle-stroke-color-transition": { duration: 0, delay: 0 },
        "circle-stroke-width-transition": { duration: 0, delay: 0 },
      },
    } as CircleLayer);
  }
  if (!map.getLayer(GLOBAL_EVENTS_CLUSTER_LAYER_ID)) map.addLayer({
    id: GLOBAL_EVENTS_CLUSTER_LAYER_ID, type: "circle", source: CLUSTERS_SOURCE_ID,
    paint: { "circle-radius": 15, "circle-color": "#334155", "circle-stroke-color": "#cbd5e1", "circle-stroke-width": 1.5 },
  });
  if (!map.getLayer(CLUSTER_LABEL_LAYER_ID)) map.addLayer({
    id: CLUSTER_LABEL_LAYER_ID, type: "symbol", source: CLUSTERS_SOURCE_ID,
    layout: {
      "text-field": ["to-string", ["get", "point_count"]],
      ...badgeLabelLayout(),
      "text-font": ["DIN Pro Bold", "Arial Unicode MS Bold"],
    },
    paint: { "text-color": "#f8fafc", ...labelHaloPaint(isDarkTheme) },
  });
}

function setLayerVisibility(map: MapboxMap, visible: boolean): void {
  const value = visible ? "visible" : "none";
  for (const id of [GLOBAL_EVENTS_LAYER_ID, GLOBAL_EVENTS_PULSE_LAYER_ID, GLOBAL_EVENTS_RELATIONS_LAYER_ID,
    GLOBAL_EVENTS_STORY_LAYER_ID, STORY_CENTER_LAYER_ID, CONNECTORS_LAYER_ID, GLOBAL_EVENTS_CLUSTER_LAYER_ID, CLUSTER_LABEL_LAYER_ID]) {
    if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", value);
  }
}

function visibleSignature(events: readonly GlobalEventPoint[]): string {
  return events
    .map((event) => `${event.eventId}/${event.versionId}/${event.displayPlaceId ?? event.eventPlaceId}`)
    .sort()
    .join("|");
}

export function useGlobalEventsLayer(
  mapRef: React.RefObject<MapboxMap | null>,
  visible: boolean,
  opacity = 0.9,
  timeMode: TimeMode = "live",
  view: GlobalEventsView = "timeline",
  showRelations = true,
  selectedEventId: string | null = null,
  includeAI = true,
  days = 7,
  category = "all",
  minSeverity = 0,
  taiwanOnly = false,
  isDarkTheme = true,
  showNoise = false,
  storiesOnly = false,
  /** 每月回看（view="monthly"）的月份 YYYY-MM（台北時間）。其他時間範圍不用 */
  month = "",
) {
  const mapTick = useMapReadyTick(mapRef, visible);
  const allEventsRef = useRef<GlobalEventRecord[]>([]);
  const candidatesRef = useRef<GlobalEventCandidate[]>([]);
  const candidateAbortRef = useRef<AbortController | null>(null);
  const previousTimeRef = useRef<number | null>(null);
  const signatureRef = useRef("");
  const listSignatureRef = useRef("");
  const requestRef = useRef(0);
  const stopPulseLoopRef = useRef<(() => void) | null>(null);
  const opacityRef = useRef(opacity);
  const themeRef = useRef(isDarkTheme);
  const relationsRef = useRef(showRelations);
  relationsRef.current = showRelations;
  const selectedRef = useRef(selectedEventId);
  selectedRef.current = selectedEventId;
  const displayedRowsRef = useRef<GlobalEventPoint[]>([]);
  /** 「同一故事」：連結（null＝RPC 不存在或失敗）、目前畫面的故事索引、展開中的故事。 */
  const linksRef = useRef<GlobalEventCandidateLink[] | null>(null);
  /** 每接受一次新的連結回應就 +1：故事快取以它為準（條數相同、內容不同也要重算）。 */
  const linksGenerationRef = useRef(0);
  const storyIndexRef = useRef<GlobalEventStoryIndex>({ stories: new Map(), storyOf: new Map() });
  const storyCacheRef = useRef<{ key: string; index: GlobalEventStoryIndex } | null>(null);
  const expandedStoriesRef = useRef(new Set<string>());
  /** 圈避讓用的整數縮放；縮放跨過整數時重排（低縮放的 2 則故事門檻也在這時切換）。 */
  const layoutZoomRef = useRef<number | null>(null);
  const expandedGroupsRef = useRef(new Set<string>());
  /** 精簡 RPC 在伺服器端藏掉的雜訊候選數（走舊 RPC 時為 0，雜訊在前端過濾並自己計數）。 */
  const serverNoiseRef = useRef(0);
  const fedFeaturesRef = useRef<Map<string, { properties: Record<string, unknown>; coords: [number, number] }>>(new Map());
  opacityRef.current = opacity;
  themeRef.current = isDarkTheme;

  const applyPaint = useCallback((map: MapboxMap) => {
    const safeOpacity = Math.max(0, Math.min(1, opacityRef.current));
    const selected = selectedRef.current ?? "";
    // 點選故事圈或故事成員後：同一故事的成員加亮，其餘變淡；沒選或不屬於故事時一律原樣。
    const index = storyIndexRef.current;
    const selectedStory = selected ? index.stories.get(selected) ?? index.stories.get(index.storyOf.get(selected) ?? "") : undefined;
    const related = selectedStory ? selectedStory.memberIds.filter((id) => id !== selected) : [];
    const isRelated = ["in", ["get", "event_id"], ["literal", related]];
    if (map.getLayer(GLOBAL_EVENTS_LAYER_ID)) {
      const labelHalo = labelHaloPaint(themeRef.current);
      map.setPaintProperty(GLOBAL_EVENTS_LAYER_ID, "text-color", themeRef.current ? "#e2e8f0" : "#1e293b");
      map.setPaintProperty(GLOBAL_EVENTS_LAYER_ID, "text-halo-color", labelHalo["text-halo-color"]);
      map.setPaintProperty(GLOBAL_EVENTS_LAYER_ID, "text-opacity", selected && related.length
        ? ["case", ["any", ["==", ["get", "event_id"], selected], isRelated], safeOpacity, safeOpacity * 0.3] : safeOpacity);
      map.setPaintProperty(GLOBAL_EVENTS_LAYER_ID, "icon-opacity", selected && related.length
        ? ["case", ["any", ["==", ["get", "event_id"], selected], isRelated], safeOpacity, safeOpacity * 0.3] : safeOpacity);
      map.setPaintProperty(GLOBAL_EVENTS_LAYER_ID, "icon-halo-width", ["case", ["==", ["get", "event_id"], selected], 3, isRelated, 2.5, 1.5]);
      map.setPaintProperty(GLOBAL_EVENTS_LAYER_ID, "icon-halo-color", ["case", ["==", ["get", "event_id"], selected], "#facc15",
        isRelated, "#fbbf24", ["==", ["get", "research_status"], "ai_assessed"], "#e2e8f0", "#0f172a"]);
    }
    if (map.getLayer(GLOBAL_EVENTS_STORY_LAYER_ID)) {
      const dark = themeRef.current;
      map.setLayoutProperty(GLOBAL_EVENTS_STORY_LAYER_ID, "icon-image", selectedStory
        ? ["case", ["==", ["get", "story_id"], selectedStory.storyId], ["get", "story_image_sel"], ["get", "story_image"]] : ["get", "story_image"]);
      map.setPaintProperty(GLOBAL_EVENTS_STORY_LAYER_ID, "icon-opacity", safeOpacity);
      map.setPaintProperty(GLOBAL_EVENTS_STORY_LAYER_ID, "text-opacity", safeOpacity);
      map.setPaintProperty(GLOBAL_EVENTS_STORY_LAYER_ID, "text-color", dark ? "#fde68a" : "#78350f");
      map.setPaintProperty(GLOBAL_EVENTS_STORY_LAYER_ID, "text-halo-color", labelHaloPaint(dark)["text-halo-color"]);
    }
    if (map.getLayer(STORY_CENTER_LAYER_ID)) map.setPaintProperty(STORY_CENTER_LAYER_ID, "icon-opacity", safeOpacity);
    if (map.getLayer(GLOBAL_EVENTS_RELATIONS_LAYER_ID)) {
      map.setLayoutProperty(GLOBAL_EVENTS_RELATIONS_LAYER_ID, "visibility", relationsRef.current ? "visible" : "none");
      map.setPaintProperty(GLOBAL_EVENTS_RELATIONS_LAYER_ID, "line-opacity", hookLineOpacity("globalEvents", GLOBAL_EVENTS_RELATIONS_LAYER_ID, ["case", ["==", ["get", "event_id"], selected], safeOpacity * 0.9, safeOpacity * 0.22], ["case", ["==", ["get", "event_id"], ""], 0.9, 0.22]));
      map.setPaintProperty(GLOBAL_EVENTS_RELATIONS_LAYER_ID, "line-width", hookLineWidth("globalEvents", GLOBAL_EVENTS_RELATIONS_LAYER_ID, ["case", ["==", ["get", "event_id"], selected], 2.5, 1], ["case", ["==", ["get", "event_id"], ""], 2.5, 1]));
    }
    if (map.getLayer(CONNECTORS_LAYER_ID)) map.setPaintProperty(CONNECTORS_LAYER_ID, "circle-opacity", safeOpacity * 0.5);
    if (map.getLayer(GLOBAL_EVENTS_CLUSTER_LAYER_ID)) {
      map.setPaintProperty(GLOBAL_EVENTS_CLUSTER_LAYER_ID, "circle-opacity", safeOpacity);
      map.setPaintProperty(GLOBAL_EVENTS_CLUSTER_LAYER_ID, "circle-stroke-opacity", safeOpacity);
    }
    if (map.getLayer(CLUSTER_LABEL_LAYER_ID)) {
      map.setPaintProperty(CLUSTER_LABEL_LAYER_ID, "text-opacity", safeOpacity);
      const halo = labelHaloPaint(themeRef.current);
      map.setPaintProperty(CLUSTER_LABEL_LAYER_ID, "text-halo-color", halo["text-halo-color"]);
      map.setPaintProperty(CLUSTER_LABEL_LAYER_ID, "text-halo-width", halo["text-halo-width"]);
    }
  }, []);

  const stopPulse = useCallback((map?: MapboxMap) => {
    stopPulseLoopRef.current?.();
    stopPulseLoopRef.current = null;
    if (map?.getLayer(GLOBAL_EVENTS_PULSE_LAYER_ID)) {
      map.setPaintProperty(GLOBAL_EVENTS_PULSE_LAYER_ID, "circle-stroke-opacity", 0);
    }
  }, []);

  const startPulse = useCallback((map: MapboxMap, transitions: ReadonlyMap<string, GlobalEventTransitionKind>) => {
    stopPulse(map);
    if (transitions.size === 0 || prefersReducedMotion()) return;
    const startedAt = performance.now();
    // 節流 ~20fps（RIPPLE_FRAME_MS）；相位以時間計算，速度不受節流影響
    stopPulseLoopRef.current = startThrottledRaf((now) => {
      if (!map.getLayer(GLOBAL_EVENTS_PULSE_LAYER_ID)) {
        stopPulseLoopRef.current = null;
        return false;
      }
      // RAF timestamps mark the frame start and can precede performance.now() sampled
      // later in that same frame. Clamp both ends before deriving Mapbox paint values.
      const phase = Math.max(0, Math.min(1, (now - startedAt) / PULSE_DURATION_MS));
      map.setPaintProperty(GLOBAL_EVENTS_PULSE_LAYER_ID, "circle-radius", 8 + phase * 22);
      map.setPaintProperty(
        GLOBAL_EVENTS_PULSE_LAYER_ID,
        "circle-stroke-opacity",
        Math.sin(Math.PI * phase) * Math.max(0, Math.min(1, opacityRef.current)),
      );
      if (phase >= 1) {
        stopPulseLoopRef.current = null;
        map.setPaintProperty(GLOBAL_EVENTS_PULSE_LAYER_ID, "circle-stroke-opacity", 0);
        return false;
      }
    });
  }, [stopPulse]);

  useEffect(() => {
    if (!visible) return;
    const map = mapRef.current;
    if (!map) return;
    let cancelled = false;
    let unsubscribeWindow = () => {};
    let unsubscribeTime = () => {};
    let windowDebounceTimer: ReturnType<typeof setTimeout> | undefined;
    let pendingTransitionFrom: number | null = null;
    // 記錄最近一次成功送出的 window key，判斷刷新（同一個 window 再打一次）
    // 是否要清空既有 rows／entries。effect 重掛（view/includeAI/timeMode 切換）
    // 會拿到全新的 closure，等同重置為 null，自然視為「新 window」。
    let lastWindowKey: string | null = null;
    ensureLayers(map, themeRef.current);
    setLayerVisibility(map, true);
    applyPaint(map);
    previousTimeRef.current = timeStore.getTime();

    const feed = (events: readonly GlobalEventPoint[], transitions = new Map<string, GlobalEventTransitionKind>()) => {
      displayedRowsRef.current = [...events];
      // 「同一故事」：只用目前畫面上的（已篩選）事件與兩端都在的連結；同一批事件與連結只算一次。
      const links = linksRef.current;
      const storyKey = `${links ? linksGenerationRef.current : "none"}|${events.map((event) => `${event.eventId}@${event.versionId}`).join("|")}`;
      if (storyCacheRef.current?.key !== storyKey) {
        storyCacheRef.current = { key: storyKey, index: links ? buildGlobalEventStories(events, links) : { stories: new Map(), storyOf: new Map() } };
      }
      const index = storyCacheRef.current.index;
      storyIndexRef.current = index;
      for (const storyId of [...expandedStoriesRef.current]) if (!index.stories.has(storyId)) expandedStoriesRef.current.delete(storyId);
      const zoom = map.getZoom();
      const shown = visibleGlobalEventStories(index, zoom);
      const shownIds = new Set(shown.map((story) => story.storyId));
      // 收進圈裡的成員：畫出來的故事、且沒展開。低縮放沒畫的 2 則故事，成員維持一般點。
      const isCollapsed = (eventId: string) => {
        const storyId = index.storyOf.get(eventId);
        return !!storyId && shownIds.has(storyId) && !expandedStoriesRef.current.has(storyId);
      };
      // 「只看同一故事」：沒歸到畫出來的故事的零散點都藏起來（連結取不到時不藏，其他事件照常顯示）。
      const inShownStory = (eventId: string) => shownIds.has(index.storyOf.get(eventId) ?? "");
      const pointEvents = events.filter((event) => !isCollapsed(event.eventId) && (!storiesOnly || !links || inShownStory(event.eventId)));
      const layout = layoutGlobalEventPoints(pointEvents, expandedGroupsRef.current);
      const collection = layout.points;
      for (const feature of collection.features) {
        if (!feature.properties) continue;
        const eventId = String(feature.properties.event_id);
        feature.properties.transition_kind = transitions.get(eventId) ?? null;
        feature.properties.story_id = index.storyOf.get(eventId) ?? "";
        feature.properties.label_short = globalEventShortLabel(String(feature.properties.title_zh_tw ?? ""));
      }
      // 圈的避讓：代表地點上原本還畫著的點／數字圈先保留位置；以整數縮放計算，跨整數縮放時重排（見 onZoom）。
      const pointsAt = new Map<string, number>();
      for (const event of pointEvents) {
        const key = event.coordinates.map((value) => value.toFixed(6)).join(",");
        pointsAt.set(key, (pointsAt.get(key) ?? 0) + 1);
      }
      const reservedAt = new Map([...pointsAt].map(([key, count]) => [key, reservedRadiusForPoints(count)] as const));
      layoutZoomRef.current = Math.floor(zoom);
      const offsets = packGlobalEventStoryCircles(shown, layoutZoomRef.current, reservedAt);
      const dark = themeRef.current;
      ensureStoryImages(map, new Set(shown.map((story) => globalEventStoryRadius(story.size))), dark);
      const storyFeatures: GeoJSON.Feature<GeoJSON.Point>[] = shown.map((story) => {
        const radius = globalEventStoryRadius(story.size);
        const [ox, oy] = offsets.get(story.storyId) ?? [0, 0];
        return { type: "Feature", geometry: { type: "Point", coordinates: story.anchor.coordinates }, properties: {
          // event_id＝storyId：點圈後 featureInfo 的 event_id 讓 applyPaint 知道選了哪個故事
          event_id: story.storyId, story_id: story.storyId, story_size: story.size, category: story.category,
          title_zh_tw: story.title, expanded: expandedStoriesRef.current.has(story.storyId),
          story_image: storyImageId(radius, dark, false), story_image_sel: storyImageId(radius, dark, true),
          icon_offset: [ox, oy], center_offset: [ox / STORY_CENTER_SCALE, oy / STORY_CENTER_SCALE],
          story_label: `${globalEventStoryShortTitle(story.title)} · ${story.size}`,
          ...globalEventStoryLabelPlacement(ox, oy, radius),
        } };
      });
      globalEventStoriesStore.set({ stories: index.stories, expanded: new Set(expandedStoriesRef.current) });
      fedFeaturesRef.current = firstPointFeatureByEvent(collection.features as GeoJSON.Feature<GeoJSON.Geometry, Record<string, unknown>>[]);
      const source = map.getSource(SOURCE_ID) as GeoJSONSource | undefined;
      source?.setData(collection);
      (map.getSource(CONNECTORS_SOURCE_ID) as GeoJSONSource | undefined)?.setData(layout.anchors);
      (map.getSource(CLUSTERS_SOURCE_ID) as GeoJSONSource | undefined)?.setData(layout.clusters);
      (map.getSource(RELATIONS_SOURCE_ID) as GeoJSONSource | undefined)?.setData(globalEventRelations(pointEvents));
      (map.getSource(STORY_SOURCE_ID) as GeoJSONSource | undefined)?.setData({ type: "FeatureCollection", features: storyFeatures });
      applyPaint(map);
      startPulse(map, transitions);
    };

    const renderAt = (timelineSeconds: number) => {
      const previousTime = previousTimeRef.current;
      const monthly = view === "monthly" ? globalEventMonthRange(month) : null;
      // 每月回看：只有月檔的 AI 初判候選，視窗＝整個月（asOf 取月底），不跟時間軸、不看「過去 N 天」
      const published = view === "monthly" ? [] : view === "recent7d" ? selectGlobalEventsOverview(allEventsRef.current) : timeMode === "live"
        ? allEventsRef.current
        : selectGlobalEventPlacesAt(allEventsRef.current, timelineSeconds);
      const asOf = monthly ? monthly.endSec : view === "recent7d" || timeMode === "live" ? Date.now() / 1000 : timelineSeconds;
      const windowDays = monthly ? monthly.days : days;
      const entries = selectGlobalSituationEntries(
        filterGlobalEvents(published, asOf, windowDays, category, minSeverity, taiwanOnly),
        filterGlobalEvents(includeAI || view === "monthly" ? candidatesRef.current : [], asOf, windowDays, category, minSeverity, taiwanOnly), asOf);
      const located = entries.filter((entry): entry is GlobalEventPoint => entry.coordinates !== null && !entry.mapSuppressed);
      // 站主 11-23（D4）：地圖預設不畫 AI 判為雜訊的報導；INTEL 列表不受影響（它讀自己的 feed store）。
      const events = showNoise ? located : located.filter((entry) => entry.decision !== "drop_noise");
      const noiseHidden = new Set(located.filter((entry) => entry.decision === "drop_noise").map((entry) => entry.eventId)).size + serverNoiseRef.current;
      if (showNoise ? globalEventsViewStore.getSnapshot().noiseHidden !== 0 : globalEventsViewStore.getSnapshot().noiseHidden !== noiseHidden) {
        globalEventsViewStore.set({ ...globalEventsViewStore.getSnapshot(), noiseHidden: showNoise ? 0 : noiseHidden });
      }
      const listSignature = entries.map((entry) => `${entry.eventId}/${entry.versionId}/${entry.eventPlaceId}/${entry.mapSuppressed ?? false}`).sort().join("|");
      if (listSignature !== listSignatureRef.current) {
        listSignatureRef.current = listSignature;
        globalEventsViewStore.set({ ...globalEventsViewStore.getSnapshot(), entries });
      }
      const transitions = view === "timeline" && timeMode === "replay"
        ? globalEventTransitions(events, previousTime, timelineSeconds, new Set(displayedRowsRef.current.map((row) => row.eventId)))
        : new Map<string, GlobalEventTransitionKind>();
      const signature = visibleSignature(events);
      previousTimeRef.current = timelineSeconds;
      if (previousTime !== null && timelineSeconds <= previousTime) stopPulse(map);
      if (signature === signatureRef.current && transitions.size === 0) return;
      signatureRef.current = signature;
      feed(events, transitions);
    };

    const acceptRows = (
      events: GlobalEventRecord[],
      loadingKey: string,
      transitionFromTime = timeStore.getTime(),
    ) => {
      if (cancelled) return;
      allEventsRef.current = events;
      signatureRef.current = "";
      listSignatureRef.current = "";
      previousTimeRef.current = transitionFromTime;
      renderAt(timeStore.getTime());
      keepLoadingUntilMapIdle(map, `global-events:render:${loadingKey}`, "全球重要事件 渲染中", SOURCE_ID);
    };

    const loadSituation = (bounds: { start: string; end: string }, current: boolean, transitionFromTime = timeStore.getTime()) => {
      candidateAbortRef.current?.abort();
      const candidateAbort = new AbortController();
      candidateAbortRef.current = candidateAbort;
      const request = ++requestRef.current;
      // recent7d 的 window 定義上「永遠是同一個情境」（每 5 分鐘的 rolling 7 天，
      // bounds 字面值一定跟著 Date.now() 往前移，不能用來判斷是否為同一個 window）；
      // current／timeline 用實際 bounds 字面值比對，跨日 scrub 到不同日才算換 window。
      const windowKey = current ? "current" : view === "recent7d" ? "recent7d" : `${bounds.start}/${bounds.end}`;
      const isRefresh = windowKey === lastWindowKey;
      lastWindowKey = windowKey;
      if (!isRefresh) {
        // 真的換到不同 window（跨日 scrub／view·includeAI 切換連帶重掛整個 effect）：
        // 舊資料已經不代表這個 window，清空並顯示 loading。
        allEventsRef.current = [];
        candidatesRef.current = [];
        linksRef.current = null;
        linksGenerationRef.current += 1;
        expandedStoriesRef.current.clear();
        globalEventStoriesStore.set({ status: includeAI ? "loading" : "idle" });
        signatureRef.current = "";
        listSignatureRef.current = "";
        feed([]);
        globalEventsViewStore.set({ entries: [], status: "loading", message: null, noiseHidden: 0,
          windowLabel: view === "recent7d" || current ? `最近 ${days} 天` : `跟隨時間軸・過去 ${days} 天` });
      } else {
        // 同一個 window 的背景刷新（例如 recent7d 每 5 分鐘 interval）：保留舊
        // rows／entries 繼續顯示，只標記 loading，等新結果整批回來再換。
        globalEventsViewStore.set({ ...globalEventsViewStore.getSnapshot(), status: "loading" });
      }
      Promise.allSettled([
        current ? fetchGlobalEventsCurrent() : fetchGlobalEventsWindow(bounds.start, bounds.end),
        includeAI ? fetchGlobalEventCandidatesWindow(bounds.start, bounds.end, candidateAbort.signal, {
          includeNoise: showNoise,
          // 7 天約 3,400 件分 7 頁：每頁回來就更新圖例狀態列，讓使用者看得到進度。
          onProgress: ({ loadedCandidates, totalCandidates }) => {
            if (cancelled || request !== requestRef.current || totalCandidates <= loadedCandidates) return;
            globalEventsViewStore.set({ ...globalEventsViewStore.getSnapshot(), status: "loading",
              message: `AI 初判載入中 ${loadedCandidates.toLocaleString()}/${totalCandidates.toLocaleString()} 件…` });
          },
        }) : Promise.resolve({ rows: [], totalCandidates: 0, partial: false, continuation: null, noiseCandidates: null }),
        // 「同一故事」語意連結（580）與候選平行讀；只有 AI 初判才有連結。
        includeAI ? fetchGlobalEventCandidateLinksWindow(bounds.start, bounds.end, candidateAbort.signal) : Promise.resolve(null),
      ]).then(([published, candidates, storyLinks]) => {
        if (cancelled || request !== requestRef.current) return;
        // 連結 RPC 不存在（null）或讀取失敗：不畫圈、圖例說明暫時無法取得，地圖其他部分照常。
        // 同一視窗的背景刷新失敗時保留上一批連結。
        if (storyLinks.status === "fulfilled") {
          linksRef.current = storyLinks.value?.links ?? null;
          linksGenerationRef.current += 1;
          globalEventStoriesStore.set({ status: !includeAI ? "idle" : linksRef.current ? "ready" : "unavailable" });
        } else if (!linksRef.current) {
          globalEventStoriesStore.set({ status: "unavailable" });
        }
        const errors = [published, candidates].filter((result) => result.status === "rejected");
        const status = errors.length === 2 ? "error" : errors.length ? "partial" : "ready";
        const message = errors.length ? `${published.status === "rejected" ? "研究事件" : "AI 初判"}資料載入失敗，並非零件。`
          : candidates.status === "fulfilled" && candidates.value.partial
            ? `AI 初判已載入 ${candidates.value.continuation?.loadedCandidates ?? 0}/${candidates.value.totalCandidates} 件；超過頁面預算，尚可自 ${candidates.value.continuation?.afterCandidateId ?? ""} 繼續。`
          : published.status === "fulfilled" && new Set(published.value.map((row) => row.eventId)).size >= 100
            ? "研究事件已達單次100件上限；AI初判仍完整分頁載入。" : null;
        if (published.status !== "fulfilled") {
          // 正式事件 RPC 本身失敗：保留舊 allEventsRef／candidatesRef／entries，
          // 只更新錯誤訊息；不再用空陣列覆寫掉上一次成功載入的好資料。
          globalEventsViewStore.set({ ...globalEventsViewStore.getSnapshot(), status, message });
          return;
        }
        // 候選（AI 初判）獨立失敗時保留舊 candidatesRef，不用空陣列覆蓋。
        candidatesRef.current = candidates.status === "fulfilled" ? candidates.value.rows : candidatesRef.current;
        if (candidates.status === "fulfilled") serverNoiseRef.current = showNoise ? 0 : candidates.value.noiseCandidates ?? 0;
        globalEventsViewStore.set({ ...globalEventsViewStore.getSnapshot(), status, message });
        acceptRows(published.value, `${bounds.start}/${bounds.end}`, transitionFromTime);
      });
    };

    const loadCurrent = () => loadSituation(recentGlobalEventWindow(Date.now(), days), true);

    const loadWindow = (dateKeys: readonly string[], transitionFromTime?: number) => {
      const bounds = view === "recent7d" ? recentGlobalEventWindow(Date.now(), days) : globalEventWindowBounds(dateKeys);
      // 跨日 scrub 會換 RPC window。保留換窗前的 cursor，等新 rows 回來後仍可
      // 判斷是否向前跨過 display_from；不可在 fetch 完成時重設成新 cursor。
      const resolvedFrom = transitionFromTime ?? previousTimeRef.current ?? timeStore.getTime();
      if (!bounds) return;
      loadSituation(view === "timeline" ? { ...bounds, start: new Date(Date.parse(bounds.start) - days * 86_400_000).toISOString() } : bounds, false, resolvedFrom);
    };

    // 跨日 scrub 常常連續觸發多次 window 變化（拖曳游標經過好幾天），trailing debounce
    // 250ms 只在停下來後打一次 RPC。cursor 必須在「這串變化的第一次」就鎖住
    //（此時 previousTimeRef 還是換窗前的值）：期間 200ms 的 renderAt 節流訂閱會把
    // previousTimeRef 推進到新時間，等 debounce 到期才讀就會拿到錯的 cursor，
    // 跨日 pulse（new_event/version_update）判斷會失準。
    const debouncedLoadWindow = (dateKeys: readonly string[]) => {
      if (pendingTransitionFrom === null) pendingTransitionFrom = previousTimeRef.current ?? timeStore.getTime();
      if (windowDebounceTimer !== undefined) clearTimeout(windowDebounceTimer);
      windowDebounceTimer = setTimeout(() => {
        const transitionFromTime = pendingTransitionFrom!;
        pendingTransitionFrom = null;
        windowDebounceTimer = undefined;
        loadWindow(dateKeys, transitionFromTime);
      }, 250);
    };

    const onStyleLoad = () => {
      ensureLayers(map, themeRef.current);
      setLayerVisibility(map, true);
      feed(displayedRowsRef.current);
      applyPaint(map);
    };
    map.on("style.load", onStyleLoad);
    const onImageMissing = (event: { id: string }) => {
      if (event.id === POINT_IMAGE_ID) ensurePointImage(map);
    };
    map.on("styleimagemissing", onImageMissing);
    const onClick = (event: MapMouseEvent) => {
      if (!map.getLayer(GLOBAL_EVENTS_CLUSTER_LAYER_ID)) return;
      const hit = map.queryRenderedFeatures(event.point, { layers: [GLOBAL_EVENTS_CLUSTER_LAYER_ID] })[0];
      if (!hit?.properties?.group_key) return;
      const groupKey = String(hit.properties.group_key);
      if (expandedGroupsRef.current.has(groupKey)) expandedGroupsRef.current.delete(groupKey);
      else expandedGroupsRef.current.add(groupKey);
      feed(displayedRowsRef.current);
    };
    map.on("click", onClick);
    globalEventsViewStore.setSelectHandler((entry) => {
      // 收在故事圈裡的成員：先展開該故事，成員點才畫得出來（popup 才換得過去）。
      const storyId = storyIndexRef.current.storyOf.get(entry.eventId);
      if (storyId) expandedStoriesRef.current.add(storyId);
      // 與 popup／選取標記（featureLookup）同一個地點：取 fed 的第一個 feature
      const coordinates = fedFeaturesRef.current.get(entry.eventId)?.coords
        ?? displayedRowsRef.current.find((row) => row.eventId === entry.eventId)?.coordinates;
      if (!coordinates) return;
      expandedGroupsRef.current.add(coordinates.map((value) => value.toFixed(6)).join(","));
      map.easeTo({ center: coordinates, duration: prefersReducedMotion() ? 0 : 500 });
      feed(displayedRowsRef.current);
    });
    globalEventsViewStore.setFeatureLookup((eventId) => fedFeaturesRef.current.get(eventId) ?? null);
    globalEventStoriesStore.setToggleHandler((storyId, expand) => {
      if (expand) expandedStoriesRef.current.add(storyId); else expandedStoriesRef.current.delete(storyId);
      feed(displayedRowsRef.current);
    });
    // 縮放跨過整數時重排圈的避讓（也切換低縮放「只畫 3 則以上」的門檻）。
    const onZoom = () => {
      if (Math.floor(map.getZoom()) !== layoutZoomRef.current) feed(displayedRowsRef.current);
    };
    map.on("zoomend", onZoom);

    // 每月回看（GNEWS-6）：讀 static-rpc 月檔一次，不輪詢、不跟時間軸。
    // 月檔 404＝該月尚無資料（訊息照實寫，不把空地圖當 0 筆）；其他失敗顯示錯誤並保留空圖。
    const loadMonth = () => {
      const request = ++requestRef.current;
      allEventsRef.current = [];
      candidatesRef.current = [];
      linksRef.current = null;
      linksGenerationRef.current += 1;
      expandedStoriesRef.current.clear();
      globalEventStoriesStore.set({ status: "unavailable" });
      signatureRef.current = "";
      listSignatureRef.current = "";
      feed([]);
      const windowLabel = `每月回看・${month}`;
      if (!globalEventMonthRange(month)) {
        globalEventsViewStore.set({ entries: [], status: "error", message: `月份格式不正確：${month}`, windowLabel, noiseHidden: 0 });
        return;
      }
      globalEventsViewStore.set({ entries: [], status: "loading", message: null, windowLabel, noiseHidden: 0 });
      fetchGlobalEventMonth(month).then((result) => {
        if (cancelled || request !== requestRef.current) return;
        if (result.status === "missing") {
          globalEventsViewStore.set({ entries: [], status: "unavailable", message: "該月尚無資料", windowLabel, noiseHidden: 0 });
          return;
        }
        candidatesRef.current = globalEventMonthToRecords(result.month);
        serverNoiseRef.current = result.month.noiseExcluded;
        const notes = [result.month.partial ? "本月尚未結束，資料持續更新" : null,
          result.month.noLocation > 0 ? `另有 ${result.month.noLocation} 則沒有可畫的地點` : null].filter(Boolean).join("；");
        globalEventsViewStore.set({ entries: [], status: "ready", message: notes || null, windowLabel, noiseHidden: 0 });
        acceptRows([], `month/${month}`);
      }).catch((error: unknown) => {
        if (cancelled || request !== requestRef.current) return;
        globalEventsViewStore.set({ entries: [], status: "error", message: `每月回看載入失敗：${error instanceof Error ? error.message : "未知錯誤"}`, windowLabel, noiseHidden: 0 });
      });
    };

    let refreshTimer: ReturnType<typeof setInterval> | undefined;
    if (view === "monthly") {
      loadMonth();
    } else if (view === "recent7d") {
      loadWindow([]);
      refreshTimer = setInterval(() => loadWindow([]), 5 * 60_000);
    } else if (timeMode === "live") {
      loadCurrent();
      refreshTimer = setInterval(loadCurrent, 5 * 60_000);
    } else {
      loadWindow(timeStore.getWindowDateKeys());
      unsubscribeWindow = timeStore.subscribeWindowDateKeys(debouncedLoadWindow);
      unsubscribeTime = timeStore.subscribeThrottled(200, renderAt);
    }

    return () => {
      cancelled = true;
      candidateAbortRef.current?.abort();
      requestRef.current += 1;
      unsubscribeWindow();
      unsubscribeTime();
      if (windowDebounceTimer !== undefined) clearTimeout(windowDebounceTimer);
      map.off("style.load", onStyleLoad);
      map.off("styleimagemissing", onImageMissing);
      map.off("click", onClick);
      clearInterval(refreshTimer);
      globalEventsViewStore.setSelectHandler(null);
      globalEventsViewStore.setFeatureLookup(null);
      globalEventStoriesStore.setToggleHandler(null);
      globalEventStoriesStore.reset();
      map.off("zoomend", onZoom);
      // 圖層關閉／unmount：清空共用 store，避免 IntelPanel 之後重新開啟時
      // 先閃一下上一輪的殘留 entries／status。
      globalEventsViewStore.set({ entries: [], status: "idle", message: null, windowLabel: "最近七天", noiseHidden: 0 });
      stopPulse(map);
      setLayerVisibility(map, false);
    };
  }, [mapRef, mapTick, startPulse, stopPulse, timeMode, view, visible, applyPaint, includeAI, days, category, minSeverity, taiwanOnly, showNoise, storiesOnly, month]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (visible) applyPaint(map);
  }, [mapRef, mapTick, opacity, visible, showRelations, selectedEventId, view, timeMode, isDarkTheme, applyPaint]);
}
