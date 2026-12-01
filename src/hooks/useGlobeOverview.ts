/**
 * 地球總覽（spec §5.47，第一階段）的接線：何時出現、第一次出現時載入國土形狀、掛圖層與國碼標籤、換底圖重掛。
 *
 * 出現規則：地圖停穩 600ms（同 §5.42 的 `createViewportSettleWatcher`）後縮放 < 3.0 才出現；縮放一過 3.0 立刻收起。
 * 不出現：`enabled=false`（拍攝模式、並排比較）、私人畫面（判斷當下讀 ref）、Agent 移動鏡頭的那一段。
 * 狀態留在本 hook（由 `GlobeOverview` 元件呼叫），縮放不會讓 App 重繪。
 */
import { useEffect, useMemo, useRef, useState } from "react";
import mapboxgl, { type Map as MapboxMap } from "mapbox-gl";
import { useViewerIsOwner, useVisibleCountries } from "../state/countryStore";
import { countryLayerCounts } from "../components/sidebar/countryLayerCounts";
import { GLOBE_OVERVIEW_MAX_ZOOM, GLOBE_OVERVIEW_SETTLE_MS, globeCountries, globeOverviewVisible, isOnNearSide, type GlobeCountry } from "../map/globeOverviewModel";
import { applyGlobePaint, ensureGlobeLayers, globeLayersPresent, keepGlobeLayersBelowData, removeGlobeLayers, type GlobeShapes } from "../map/globeOverviewLayers";
import { createViewportSettleWatcher } from "./useViewportCountry";
import { isResearchMotionActive, prefersReducedMotion } from "../research/researchMotion";
import { withLoading } from "../lib/loadingRegistry";

/** 標籤與說明列淡入淡出的時間（與 globeOverview.css 的 transition 同值）。 */
export const GLOBE_LABEL_FADE_MS = 200;

/** 中小國標籤和錨點的水平間距（px） */
const LABEL_SIDE_GAP = 8;

let shapesPromise: Promise<GlobeShapes> | null = null;
/** 國土形狀第一次要出現時才載入（約 140KB gzip），之後共用。 */
function loadGlobeShapes(): Promise<GlobeShapes> {
  shapesPromise ??= withLoading(
    "globe-overview:shapes",
    "地球總覽國界載入中",
    import("../map/globeCountryShapes.generated.json").then((mod) => {
      const { features } = (mod.default ?? mod) as unknown as GlobeShapes;
      return { type: "FeatureCollection", features } as GlobeShapes;
    }),
  ).catch((error: unknown) => {
    shapesPromise = null; // 下次再試
    throw error;
  });
  return shapesPromise;
}

/** 標籤 DOM：外層給 Marker 定位（Mapbox 會寫 opacity／pointer-events，地球背面自動隱藏），淡入淡出做在內層。 */
function labelElement(country: GlobeCountry): { root: HTMLDivElement; inner: HTMLSpanElement } {
  const root = document.createElement("div");
  root.className = "globe-ov-marker";
  const inner = document.createElement("span");
  inner.className = "globe-ov-label";
  const code = document.createElement("b");
  code.textContent = country.code;
  const count = document.createElement("span");
  count.textContent = String(country.count);
  inner.append(code, count);
  root.append(inner);
  return { root, inner };
}

export function useGlobeOverview({
  map,
  enabled,
  isPrivateView,
  isDark,
}: {
  map: MapboxMap | null;
  /** false＝拍攝模式或並排比較中：不出現 */
  enabled: boolean;
  isPrivateView: () => boolean;
  isDark: boolean;
}): { shown: boolean; countries: GlobeCountry[] } {
  const isOwner = useViewerIsOwner();
  const visible = useVisibleCountries();
  const countries = useMemo(
    () => globeCountries(visible, isOwner, countryLayerCounts(visible.map((c) => c.code), isOwner)),
    [visible, isOwner],
  );
  const [shown, setShown] = useState(false);
  const [shapes, setShapes] = useState<GlobeShapes | null>(null);
  const isPrivateViewRef = useRef(isPrivateView);
  isPrivateViewRef.current = isPrivateView;

  // 何時出現
  useEffect(() => {
    if (!map || !enabled) {
      setShown(false);
      return;
    }
    const settle = (_center: [number, number], zoom: number) => setShown(globeOverviewVisible(zoom, isPrivateViewRef.current()));
    const dispose = createViewportSettleWatcher({
      map,
      settleMs: GLOBE_OVERVIEW_SETTLE_MS,
      isAgentMotion: () => isResearchMotionActive(map),
      onSettle: settle,
      onSkip: () => setShown(false),
    });
    const onZoom = () => { if (map.getZoom() >= GLOBE_OVERVIEW_MAX_ZOOM) setShown(false); };
    const onStart = () => { if (isResearchMotionActive(map)) setShown(false); };
    map.on("zoom", onZoom);
    map.on("movestart", onStart);
    if (!map.isMoving()) settle([0, 0], map.getZoom());
    return () => {
      dispose();
      map.off("zoom", onZoom);
      map.off("movestart", onStart);
    };
  }, [map, enabled]);

  // 第一次出現才載入形狀
  useEffect(() => {
    if (!shown || shapes) return;
    let cancelled = false;
    loadGlobeShapes().then((data) => { if (!cancelled) setShapes(data); }, () => { /* 失敗已記在 loadingRegistry */ });
    return () => { cancelled = true; };
  }, [shown, shapes]);

  // 地圖圖層：掛上後一直留著（隱藏＝不透明度 0、maxzoom 3 以上不畫），換底圖重掛
  const paintRef = useRef({ countries, isDark, shown, reducedMotion: false });
  paintRef.current = { countries, isDark, shown, reducedMotion: prefersReducedMotion() };
  useEffect(() => {
    if (!map || !shapes) return;
    const ensure = () => { try { ensureGlobeLayers(map, shapes, paintRef.current); } catch { /* 樣式重載中：下一次 idle 再掛 */ } };
    // 形狀載完那一刻樣式可能還沒好（isStyleLoaded 為 false，style.load 早就發過）：idle 時補掛，掛好後就不再動
    const ensureIfMissing = () => { if (!globeLayersPresent(map)) ensure(); };
    let orderTimer: ReturnType<typeof setTimeout> | undefined;
    const onStyleData = () => {
      if (!paintRef.current.shown) return;
      if (orderTimer) clearTimeout(orderTimer);
      orderTimer = setTimeout(() => { try { keepGlobeLayersBelowData(map); } catch { /* 樣式重載中 */ } }, 250);
    };
    ensure();
    map.on("style.load", ensure);
    map.on("idle", ensureIfMissing);
    map.on("styledata", onStyleData);
    return () => {
      if (orderTimer) clearTimeout(orderTimer);
      map.off("style.load", ensure);
      map.off("idle", ensureIfMissing);
      map.off("styledata", onStyleData);
      removeGlobeLayers(map);
    };
  }, [map, shapes]);

  useEffect(() => {
    if (!map || !shapes) return;
    try {
      applyGlobePaint(map, paintRef.current);
      if (shown) keepGlobeLayersBelowData(map);
    } catch { /* 樣式重載中：style.load 會重掛 */ }
  }, [map, shapes, countries, isDark, shown]);

  // 國碼標籤（Marker）：只在總覽出現時存在；地球背面由 Mapbox 自動隱藏
  useEffect(() => {
    if (!map || !shapes || !shown) return;
    const reduced = prefersReducedMotion();
    const created = countries.map((country) => {
      const { root, inner } = labelElement(country);
      if (!isDark) inner.classList.add("is-light");
      if (reduced) inner.classList.add("is-visible");
      const marker = new mapboxgl.Marker({ element: root, ...(country.labelSide ? { anchor: "left" as const, offset: [LABEL_SIDE_GAP, 0] as [number, number] } : { anchor: "center" as const }) }).setLngLat(country.center).addTo(map);
      return { marker, inner };
    });
    // 地球背面的標籤藏起來（class 不走 transition，轉地球時立刻藏）
    // 只在地球投影時判斷（衛星底圖是平面投影，沒有背面）
    const updateSides = () => {
      const c = map.getCenter();
      let globe = true;
      try { globe = map.getProjection().name === "globe"; } catch { /* 樣式重載中：當作地球 */ }
      created.forEach(({ inner }, i) => inner.classList.toggle("is-far-side", globe && !isOnNearSide([c.lng, c.lat], countries[i]!.center)));
    };
    updateSides();
    map.on("move", updateSides);
    map.on("style.load", updateSides);
    // 下一幀才加 class，CSS transition 才會淡入
    const frame = reduced ? 0 : requestAnimationFrame(() => created.forEach(({ inner }) => inner.classList.add("is-visible")));
    return () => {
      if (frame) cancelAnimationFrame(frame);
      map.off("move", updateSides);
      map.off("style.load", updateSides);
      // 淡出後才拿掉（減少動態時立刻拿掉）
      created.forEach(({ inner }) => inner.classList.remove("is-visible"));
      const remove = () => created.forEach(({ marker }) => marker.remove());
      if (reduced) remove();
      else setTimeout(remove, GLOBE_LABEL_FADE_MS);
    };
  }, [map, shapes, shown, countries, isDark]);

  return { shown: shown && shapes !== null, countries };
}
