/**
 * 兩地並排的右圖（比較模式 `places`）：只有底圖，鄉鎮六角格由 children 掛上去。
 * 開才建、關就銷毀；左右各看各的位置，只同步比例尺（`compareSync.syncScale`，可關）。
 */
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import mapboxgl from "mapbox-gl";
import { resolvedCjkFont } from "../styles/designTokens";
import { localeStore, useLocale } from "../state/localeStore";
import { compareStore } from "../state/compareStore";
import { isDebugMode } from "../lib/debugFlag";
import { loadingRegistry } from "../lib/loadingRegistry";
import { basemapLabelLanguage, bindBasemapLanguage } from "./basemapLanguage";
import { applyPureBlackTheme, ensureTerrainIfTilted, setBasemapLabelsVisible } from "./MapView";
import { alignScale, syncScale, type ScaleSyncableMap } from "./compareSync";
import { compareRightMap } from "./compareRightMap";

const MAP_LOADING_ID = "compare-right:map";

export function PlaceCompareMapView({ mainMap, left, styleUrl, pureBlack, isDarkTheme, showBasemapLabels, fittingRef, children }: {
  mainMap: mapboxgl.Map;
  /** 右圖左緣（px）；寬度到視窗右緣 */
  left: number;
  styleUrl: string; pureBlack: boolean; isDarkTheme: boolean; showBasemapLabels: boolean;
  /** 兩張圖正在各自飛到鄉鎮：這段期間不互相拉縮放 */
  fittingRef: RefObject<boolean>;
  children: (mapRef: RefObject<mapboxgl.Map | null>) => ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const [ready, setReady] = useState(false);
  const { t } = useLocale();
  const hiddenLabelsRef = useRef(new Set<string>());
  const live = useRef({ pureBlack, showBasemapLabels, label: t("compare.rightMapLoading") });
  live.current = { pureBlack, showBasemapLabels, label: t("compare.rightMapLoading") };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    loadingRegistry.start(MAP_LOADING_ID, live.current.label);
    let loading = true;
    const endLoading = () => { if (loading) { loading = false; loadingRegistry.end(MAP_LOADING_ID); } };
    const map = new mapboxgl.Map({
      container, style: styleUrl, center: mainMap.getCenter(), zoom: mainMap.getZoom(), antialias: true,
      localIdeographFontFamily: resolvedCjkFont(),
      attributionControl: false, // 版權由主地圖的版權列統一顯示（同一個底圖）
      language: basemapLabelLanguage(localeStore.getSnapshot().locale),
    });
    const unbindLanguage = bindBasemapLanguage(map, localeStore);
    map.on("style.load", () => {
      map.style?.setTransition({ duration: 0, delay: 0 });
      if (live.current.pureBlack) applyPureBlackTheme(map);
      hiddenLabelsRef.current.clear();
      setBasemapLabelsVisible(map, live.current.showBasemapLabels, hiddenLabelsRef.current);
      ensureTerrainIfTilted(map);
    });
    map.on("pitch", () => ensureTerrainIfTilted(map));
    const a = mainMap as unknown as ScaleSyncableMap, b = map as unknown as ScaleSyncableMap;
    const offScale = syncScale(a, b, () => compareStore.getSnapshot().scaleLocked && !fittingRef.current);
    let wasLocked = compareStore.getSnapshot().scaleLocked;
    const offLock = compareStore.subscribe(() => {
      const locked = compareStore.getSnapshot().scaleLocked;
      if (locked && !wasLocked && !fittingRef.current) alignScale(a, b);
      wasLocked = locked;
    });
    map.on("load", () => {
      mapRef.current = map;
      compareRightMap.set(map);
      if (isDebugMode()) (window as unknown as { __compareMap?: mapboxgl.Map | null }).__compareMap = map;
      endLoading();
      setReady(true);
    });
    map.on("error", endLoading);
    return () => {
      endLoading();
      offLock();
      offScale();
      unbindLanguage();
      compareRightMap.set(null);
      if ((window as unknown as { __compareMap?: mapboxgl.Map | null }).__compareMap === map) (window as unknown as { __compareMap?: mapboxgl.Map | null }).__compareMap = null;
      mapRef.current = null;
      setReady(false);
      // 子層圖層的 cleanup 在本 cleanup 之後才跑：延後銷毀
      queueMicrotask(() => map.remove());
    };
    // 只在掛載時建一次：styleUrl／主題另由下方 effect 套用
  }, [mainMap]);

  // 容器寬度跟著版面變
  useEffect(() => { mapRef.current?.resize(); }, [left, ready]);

  // 換底圖／Pure Black（同主地圖）
  const appliedRef = useRef({ styleUrl, pureBlack });
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const applied = appliedRef.current;
    if (applied.styleUrl === styleUrl && applied.pureBlack === pureBlack) return;
    appliedRef.current = { styleUrl, pureBlack };
    if (applied.styleUrl === styleUrl && pureBlack) applyPureBlackTheme(map);
    else map.setStyle(styleUrl, { diff: false } as never);
  }, [styleUrl, pureBlack, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (map && ready) setBasemapLabelsVisible(map, showBasemapLabels, hiddenLabelsRef.current);
  }, [showBasemapLabels, ready]);

  return (
    <div
      ref={containerRef}
      className={`pulse-map pulse-compare-map ${isDarkTheme ? "pulse-map--dark" : "pulse-map--light"}`}
      style={{ position: "absolute", top: 0, bottom: 0, left, right: 0, zIndex: 0 }}
    >
      {ready && children(mapRef)}
    </div>
  );
}
