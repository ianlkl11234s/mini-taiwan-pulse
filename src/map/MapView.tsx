import { attachRegionalStatistics } from "./regionalStatisticsMap";
import { isDebugMode } from "../lib/debugFlag";
import { activeRightCountry, compareStore, layersSuspended, leftMapVisibility, shownOnLeft } from "../state/compareStore";
import { compareCircleReference, compareDotUnit } from "../state/compareStatistics";
import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import type { CameraPreset, Flight, RenderMode, LayerVisibility, OverlayConfig } from "../types";
import { subscribeListFill } from "../countries/slots";
import { layerVisibilityStore } from "../state/layerVisibilityStore";
import { useOverlayParams } from "../layers/layerParamsAccess";
import { useHeatmapStackFactor } from "../state/layerPalette";
import { updateStaticTrails, setStaticTrailsOpacity, setStaticTrailsVisible } from "./staticTrails";
import { OVERLAY_REGISTRY } from "./overlayRegistry";
import { addLateOverlays, addAllOverlays, settleDeferredIndexOnlyOverlays, updateAllOverlayThemes, setOverlayVisible, hydrateOverlayIfNeeded, refreshFallbackHydratedOverlay, resetOverlayHydration, isOverlayVisible, isJpHeightManagedOverlay, swapPmtilesSourceIfMigrated } from "./overlayManager";
import { onLayerAssetIndexFailed, onLayerAssetIndexReady, resolveAssetUrl } from "../data/layerAssetIndex";
import { createJpHeightLifecycle } from "./jpHeightLifecycle";
import { registerPmtilesSourceTypeOnce } from "./pmtilesSourceType";
import { ensureFireIsochroneLayer, updateFireIsochroneLayer } from "./fireIsochroneLayerFactory";
import { ensureMedicalIsochroneLayers, updateMedicalIsochroneLayers } from "./medicalIsochroneLayerFactory";

/** 從 overlayParams 取等時圈 factory 參數（opacity + 縣市 idx）。 */
function fireIsochroneParamsOf(p: Record<string, number>) {
  return { opacity: p.fireIsochroneOpacity ?? 0.5, countyIdx: p.fireIsochroneCountyIdx ?? 0 };
}
import { ensureH3Layers } from "./h3LayerFactory";
import { ensurePopCountLayers, ensureIndicatorsLayers } from "./demographicsLayerFactory";
import { ensureYoubikeLayers } from "./youbikeLayerFactory";
import {
  ensureAgricultureLayers, updateAgricultureLayer,
  ensureAgriSoilLayers, updateAgriSoilLayer,
  ensureAgriSoilFertilityLayers, updateAgriSoilFertilityLayer,
  ensureAgriLeisureFarmZonesLayers, updateAgriLeisureFarmZonesLayer,
  ensureAgriRuralRegenLayers, updateAgriRuralRegenLayer,
  ensureAgriCropSuitabilityLayers, updateAgriCropSuitabilityLayer,
  ensureAgriPOILayers, updateAgriPOILayer,
} from "./agricultureLayerFactory";
import { SOIL_FERTILITY_METRIC_OPTIONS, type SoilFertilityMetric } from "../data/agriSoilFertilityMetrics";
import { resolvedCjkFont } from "../styles/designTokens";
import { AttributionHostControl, BasemapAttributionControl } from "./attribution/mapAttribution";
import { AttributionBar } from "../components/AttributionBar";
import { localeStore } from "../state/localeStore";
import { basemapLabelLanguage, bindBasemapLanguage } from "./basemapLanguage";
import { clearOverlaySourcesForKeys, registerOwnerGateReset } from "../lib/ownerGateRevoke";

function agricultureParamsFrom(params: Record<string, number>) {
  return {
    opacity: params.agricultureOpacity ?? 1,
    outlineWidth: params.agricultureOutlineWidth ?? 1,
    showOutline: (params.agricultureShowOutline ?? 1) > 0,
    z: params.agricultureZ ?? 0,
  };
}
function agriPolyOpacityParam(params: Record<string, number>, key: string) {
  return { opacity: params[key] ?? 1 };
}
function agriSoilFertilityParamsFrom(params: Record<string, number>) {
  const idx = params.agriSoilFertilityMetricIdx ?? 0;
  const metric = (SOIL_FERTILITY_METRIC_OPTIONS[idx]?.value ?? "health") as SoilFertilityMetric;
  return {
    opacity: params.agriSoilFertilityOpacity ?? 1,
    metric,
  };
}
function agriCropSuitabilityParamsFrom(params: Record<string, number>) {
  return {
    opacity: params.agriCropSuitabilityOpacity ?? 1,
    cropLayerId: params.agriCropSuitabilityCropId ?? 0,
  };
}
function agriPOIParamsFrom(params: Record<string, number>) {
  return {
    opacity: params.agriPOIOpacity ?? 1,
    scale: params.agriPOIScale ?? 1,
    catMask: params.agriPOICatMask,
  };
}

function ensureAllAgricultureLayers(map: mapboxgl.Map, isDarkTheme: boolean): void {
  ensureAgricultureLayers(map);
  ensureAgriSoilLayers(map);
  ensureAgriSoilFertilityLayers(map);
  ensureAgriLeisureFarmZonesLayers(map);
  ensureAgriRuralRegenLayers(map);
  ensureAgriCropSuitabilityLayers(map);
  ensureAgriPOILayers(map, isDarkTheme);
}

function updateAllAgricultureLayers(
  map: mapboxgl.Map,
  vis: LayerVisibility,
  params: Record<string, number>,
  isDarkTheme: boolean,
): void {
  updateAgricultureLayer(map, vis.agriculture, agricultureParamsFrom(params), { params, isDark: isDarkTheme });
  updateAgriSoilLayer(map, vis.agriSoil, agriPolyOpacityParam(params, "agriSoilOpacity"), { params, isDark: isDarkTheme });
  updateAgriSoilFertilityLayer(map, vis.agriSoilFertility, agriSoilFertilityParamsFrom(params));
  updateAgriLeisureFarmZonesLayer(map, vis.agriLeisureFarmZones, agriPolyOpacityParam(params, "agriLeisureFarmZonesOpacity"), { params, isDark: isDarkTheme });
  updateAgriRuralRegenLayer(map, vis.agriRuralRegen, agriPolyOpacityParam(params, "agriRuralRegenOpacity"), { params, isDark: isDarkTheme });
  updateAgriCropSuitabilityLayer(map, vis.agriCropSuitability, agriCropSuitabilityParamsFrom(params), { params, isDark: isDarkTheme });
  updateAgriPOILayer(map, vis.agriPOI, agriPOIParamsFrom(params), isDarkTheme);
}

interface MapViewProps {
  preset: CameraPreset;
  styleUrl: string;
  /** 套用「Pure Black」自訂配色：背景純黑、面/路/字壓暗 */
  pureBlack?: boolean;
  flights: Flight[];
  renderMode: RenderMode;
  isDarkTheme?: boolean;
  showTrails?: boolean;
  /** 是否顯示 Mapbox 底圖自身的地名文字；不影響任何業務資料圖層。 */
  showBasemapLabels?: boolean;
  /**
   * ⚠️ AR-21：`layerVisibility` 已不是 prop —— 改直接讀 `layerVisibilityStore`。
   * overlay 的顯示/隱藏是純命令式的地圖操作，不需要先經過一次 React re-render。
   */
  /**
   * ⚠️ AR-22 P4：**主站不傳** —— 改自己訂閱 `layerParamsStore`。
   * overlayManager 要對 OVERLAY_REGISTRY 每一層求值 paint/filter/visibility，
   * 外加農業與等時圈 factory，母體本來就是全集，故訂整包（`useOverlayParams`）。
   * 這樣拖 slider 時只有 MapView 重繪，App 完全不動。
   *
   * `/embed` 仍要傳：embed 的參數是 mount 時從網址凍結的，完全不進 store。
   */
  overlayParams?: Record<string, number>;
  onMapReady?: (map: mapboxgl.Map) => void;
}

/**
 * 3D 模式下，根據 zoom 計算 2D 軌跡應有的透明度
 */
const ZOOM_FADE_IN = 3;
const ZOOM_FADE_OUT = 5;

function calc2dTrailOpacity(zoom: number, isDark: boolean) {
  const t = Math.max(0, Math.min(1, (zoom - ZOOM_FADE_IN) / (ZOOM_FADE_OUT - ZOOM_FADE_IN)));
  const fade = 1 - t;
  return {
    line: (isDark ? 0.25 : 0.5) * fade,
    glow: (isDark ? 0.08 : 0.15) * fade,
  };
}

export function setupTerrain(map: mapboxgl.Map) {
  if (!map.getSource("mapbox-dem")) {
    map.addSource("mapbox-dem", {
      type: "raster-dem",
      url: "mapbox://mapbox.mapbox-terrain-dem-v1",
      tileSize: 512,
      maxzoom: 14,
    });
  }
  map.setTerrain({ source: "mapbox-dem", exaggeration: 1.5 });
}

/**
 * 地形只在傾斜視角（pitch > 0）時才掛：正俯視看不出高程，卻要多抓 DEM 圖磚，
 * 而且地圖要等 DEM 回來才算 idle，會拖慢開站畫面收起。傾斜後掛上就不再拿掉，
 * 避免來回切換造成地面跳動；切底圖（style.load）會清掉 terrain，由這裡重新判斷。
 */
export function ensureTerrainIfTilted(map: mapboxgl.Map) {
  if (map.getPitch() <= 0 || map.getTerrain()) return;
  try {
    setupTerrain(map);
  } catch {
    // 切底圖途中 style 還沒就緒時 addSource 會丟錯；style.load 會再判斷一次
  }
}

/** 把 Mapbox 內建底圖（dark-v11 等）整套配色壓到「純黑」：
 *  - background / fill / fill-extrusion → 黑或近黑
 *  - line（道路、行政邊界）→ 極暗灰，只剩骨架
 *  - symbol（地名）→ 暗灰 + 黑色 halo
 *  注：只動 Mapbox 原生底圖層；自家 overlay（id 含 "-overlay" 等）不受影響。
 */
export function applyPureBlackTheme(map: mapboxgl.Map): void {
  const style = map.getStyle();
  if (!style?.layers) return;
  for (const layer of style.layers) {
    // 只處理 Mapbox composite source 的原生底圖層
    if ((layer as { source?: string }).source !== "composite" && layer.type !== "background") continue;
    const id = layer.id;
    try {
      if (layer.type === "background") {
        map.setPaintProperty(id, "background-color", "#000000");
      } else if (layer.type === "fill") {
        // 水域（海/湖/河川面）→ #262626；其餘陸地全黑
        const isWater = /water/i.test(id);
        const fillColor = isWater ? "#262626" : "#000000";
        map.setPaintProperty(id, "fill-color", fillColor);
        map.setPaintProperty(id, "fill-outline-color", fillColor);
      } else if (layer.type === "fill-extrusion") {
        map.setPaintProperty(id, "fill-extrusion-color", "#0a0a0a");
      } else if (layer.type === "line") {
        // waterway（河川線）跟海同色，其餘路網/邊界維持極暗灰
        const lineColor = /waterway/i.test(id) ? "#262626" : "#1a1a1a";
        map.setPaintProperty(id, "line-color", lineColor);
      } else if (layer.type === "symbol") {
        map.setPaintProperty(id, "text-color", "#4a4a4a");
        map.setPaintProperty(id, "text-halo-color", "#000000");
        map.setPaintProperty(id, "text-halo-width", 1);
      }
    } catch {
      // 某些 layer 沒有對應 paint property，吞掉
    }
  }
}

/**
 * 僅控制 Mapbox composite 底圖中原本可見的文字 symbol。
 *
 * 不以 layer id 猜測，避免誤傷自家 overlay；也不碰 style 原本設為 none 的 layer，
 * 因此開回標籤時不會改寫各底圖既有的顯示決策。
 */
export function setBasemapLabelsVisible(
  map: mapboxgl.Map,
  visible: boolean,
  hiddenLayerIds: Set<string>,
): void {
  if (visible) {
    for (const id of hiddenLayerIds) {
      if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", "visible");
    }
    hiddenLayerIds.clear();
    return;
  }

  for (const layer of map.getStyle().layers ?? []) {
    const source = (layer as { source?: string }).source;
    const layout = (layer as { layout?: Record<string, unknown> }).layout;
    if (
      layer.type !== "symbol"
      || source !== "composite"
      || layout?.visibility === "none"
      || layout?.["text-field"] === undefined
    ) continue;
    map.setLayoutProperty(layer.id, "visibility", "none");
    hiddenLayerIds.add(layer.id);
  }
}

export function MapView({ preset, styleUrl, pureBlack = false, flights, renderMode, isDarkTheme = true, showTrails = true, showBasemapLabels = true, overlayParams: overlayParamsProp, onMapReady }: MapViewProps) {
  // AR-22 P4：主站走 store 訂閱、embed 走 prop（同 LegendPanel 的 AR-21 模式）。
  // hook 無條件呼叫；embed 情境下這份訂閱是惰性的（embed 從不寫 store）。
  const storeOverlayParams = useOverlayParams();
  const overlayParams = overlayParamsProp ?? storeOverlayParams;
  // R7 Q6 B：熱區疊放倍率來自可見性（不經 overlayParams），變動時要重套 paint。
  // 色盤選單是字串參數、也不進 overlayParams，但改值會換掉 storeOverlayParams 的 identity，同一個 effect 會重跑。
  const heatmapStack = useHeatmapStackFactor();

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const readyRef = useRef(false);

  const onMapReadyRef = useRef(onMapReady);
  const presetRef = useRef(preset);
  const renderModeRef = useRef(renderMode);
  const flightsRef = useRef(flights);
  const isDarkThemeRef = useRef(isDarkTheme);
  const pureBlackRef = useRef(pureBlack);
  const showTrailsRef = useRef(showTrails);
  const showBasemapLabelsRef = useRef(showBasemapLabels);
  const hiddenBasemapLabelLayerIdsRef = useRef(new Set<string>());
  const overlayParamsRef = useRef(overlayParams);
  const jpHeightLifecycleRef = useRef<ReturnType<typeof createJpHeightLifecycle> | null>(null);
  /**
   * 已跑過 style.load 的 addAllOverlays 的地圖（國家包晚到的 overlay 補建用）。不能用 mapRef：
   * mapRef 要等 "load" 才設，國家包若在 style.load 與 load 之間填進 registry，兩邊都會漏掉。
   */
  const overlayMapRef = useRef<mapboxgl.Map | null>(null);

  // 撤權（登出／失去站主權限，review F088）：registry GeoJSON overlay 中被撤權的 source 資料清空。
  // source／layer 殼保留（addAllOverlays 建立、feed 靠 getSource 找它；layer 由 visible=false 隱藏）。
  useEffect(() => registerOwnerGateReset(
    OVERLAY_REGISTRY.map((config) => config.id as string),
    (revoked) => {
      const map = mapRef.current;
      if (map) clearOverlaySourcesForKeys(map, OVERLAY_REGISTRY, revoked);
    },
  ), []);
  // B1 P5b：國家包晚到的 overlay —— 撤權清除也要涵蓋；style 已建好就照 registry 順序補進圖上
  // （style 還沒好或正在換底圖：下一次 style.load 的 addAllOverlays 會讀到已插入的 registry）
  useEffect(() => {
    const offs: Array<() => void> = [];
    offs.push(subscribeListFill<OverlayConfig>("overlays", (added) => {
      offs.push(registerOwnerGateReset(added.map((config) => config.id as string), (revoked) => {
        const map = mapRef.current;
        if (map) clearOverlaySourcesForKeys(map, added, revoked);
      }));
      const map = overlayMapRef.current;
      if (!map) return;
      const vis = leftMapVisibility(layerVisibilityStore.getAll());
      try {
        addLateOverlays(map, OVERLAY_REGISTRY, added, isDarkThemeRef.current, vis, overlayParamsRef.current, { deferJpHeightSources: true });
        jpHeightLifecycleRef.current?.refresh(OVERLAY_REGISTRY, vis, isDarkThemeRef.current, overlayParamsRef.current);
      } catch (error) {
        console.warn("[overlay] 國家包 overlay 補建失敗（換底圖途中會由 style.load 補上）", error);
      }
    }));
    return () => { for (const off of offs) off(); };
  }, []);
  // 右下資料來源列（attribution-compact）：map 建好後才有 host 節點，用 state 觸發 portal 渲染
  const [attribution, setAttribution] = useState<{ map: mapboxgl.Map; host: HTMLElement } | null>(null);

  onMapReadyRef.current = onMapReady;
  presetRef.current = preset;
  renderModeRef.current = renderMode;
  flightsRef.current = flights;
  isDarkThemeRef.current = isDarkTheme;
  pureBlackRef.current = pureBlack;
  showTrailsRef.current = showTrails;
  showBasemapLabelsRef.current = showBasemapLabels;
  overlayParamsRef.current = overlayParams;

  useEffect(() => {
    if (!containerRef.current) return;

    mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN;

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: styleUrl,
      center: presetRef.current.center,
      zoom: presetRef.current.zoom,
      pitch: presetRef.current.pitch,
      bearing: presetRef.current.bearing,
      antialias: true,
      // T-1：中文字用系統字（與 UI 同 stack），不向伺服器要 glyph
      localIdeographFontFamily: resolvedCjkFont(),
      // 版權列改自行加入：內建控制項只顯示底圖版權，圖層來源收進 AttributionBar（見 mapAttribution.ts）
      attributionControl: false,
      // 底圖地名跟著介面語系（zh-Hant／en／ja）；之後切語系走 bindBasemapLanguage（只重抓 tile，不重載 style）
      language: basemapLabelLanguage(localeStore.getSnapshot().locale),
    });
    const unbindBasemapLanguage = bindBasemapLanguage(map, localeStore);
    // 順序有意義：host 先加、版權列後加 → 版權列在最右，host 浮在它左側同一行。
    // compact: false：窄螢幕也不收成 ⓘ，© Mapbox © OpenStreetMap／Improve this map 常駐可見。
    const attributionHost = new AttributionHostControl("pulse-attrib-host");
    map.addControl(attributionHost, "bottom-right");
    map.addControl(new BasemapAttributionControl({ compact: false }), "bottom-right");
    setAttribution({ map, host: attributionHost.element });
    const jpHeightLifecycle = createJpHeightLifecycle(map);
    jpHeightLifecycleRef.current = jpHeightLifecycle;

    map.on("pitch", () => ensureTerrainIfTilted(map));

    // 靜態圖層資產索引（ADR-0024 §4）：style.load 時索引可能還沒載完，已遷移的 PMTiles 會先以
    // fallback 舊路徑建 source；索引 ready 後就地換成 CDN。每次 style.load 只保留最新一次註冊。
    let offLayerAssetIndexReady: (() => void) | null = null;
    let offLayerAssetIndexFailed: (() => void) | null = null;

    // 唯一的 style.load handler：每次底圖切換都會觸發，重建所有圖層
    map.on("style.load", () => {
      // 全域防線：style 根層 transition 歸零（預設 300ms）。本專案的「平滑過渡」是資料插值，
      // 不靠 GL 淡入；預設 transition 會讓每次 setPaintProperty／關閉圖層後多 render 一段時間，
      // 甚至在圖層中途隱藏時卡住 hasTransitions()。明寫 `*-transition` 的圖層不受影響。
      // Mapbox GL v3 沒有公開的 Map.setTransition，只能用 Style.setTransition（d.ts 有型別、非底線私有）；
      // 每次 style.load（切底圖）都會換新 Style，所以要在這裡重設。
      map.style?.setTransition({ duration: 0, delay: 0 });
      jpHeightLifecycle.resume();
      // Pure Black 配色：在加 overlay 前先壓 Mapbox 原生底圖層
      if (pureBlackRef.current) applyPureBlackTheme(map);
      // style 切換後，僅重設我們曾隱藏的底圖文字標籤記錄。
      hiddenBasemapLabelLayerIdsRef.current.clear();
      setBasemapLabelsVisible(map, showBasemapLabelsRef.current, hiddenBasemapLabelLayerIdsRef.current);
      ensureTerrainIfTilted(map);

      // PMTiles SourceType 須在任何 pmtiles source addSource 前註冊（水利層走 overlayRegistry）
      registerPmtilesSourceTypeOnce();

      // 底圖切換 → 所有 overlay source 被 Mapbox 重建為空 FC。先清 hydrate 記錄，
      // 否則 hydratedSources 殘留會讓下方 re-hydrate 被跳過 → 靜態 GeoJSON 圖層切底圖後變空白。
      resetOverlayHydration(map);

      // AR-21：visibility 讀 store（原本讀 layerVisibilityRef.current，語意相同 ——
      // 都是「此刻的最新值」，只是家從 prop 搬到了 store）
      const vis = leftMapVisibility(layerVisibilityStore.getAll());

      // 批量新增所有 overlays + 設定初始可見性
      addAllOverlays(
        map,
        OVERLAY_REGISTRY,
        isDarkThemeRef.current,
        vis,
        overlayParamsRef.current,
        { deferJpHeightSources: true },
      );
      jpHeightLifecycle.refresh(OVERLAY_REGISTRY, vis, isDarkThemeRef.current, overlayParamsRef.current);
      overlayMapRef.current = map;

      // 索引已 ready 時 addAllOverlays 本身就拿到 CDN，下面的 swap 是 no-op
      offLayerAssetIndexReady?.();
      // 只靠索引的 PMTiles 圖層（asset:<id>）：索引就緒補建、失敗或缺條目就標失敗（不畫空圖，SPEC §4.2）
      const settleIndexOnly = () => {
        const visNow = leftMapVisibility(layerVisibilityStore.getAll());
        settleDeferredIndexOnlyOverlays(map, (config) => isOverlayVisible(config, visNow, overlayParamsRef.current));
      };
      offLayerAssetIndexFailed?.();
      offLayerAssetIndexFailed = onLayerAssetIndexFailed(settleIndexOnly);
      offLayerAssetIndexReady = onLayerAssetIndexReady(() => {
        const visNow = leftMapVisibility(layerVisibilityStore.getAll());
        settleIndexOnly();
        for (const config of OVERLAY_REGISTRY) {
          // 哪些圖層換源由索引決定（條目的 legacy_url 對得上 sourceUrl 就換；SPEC §3.5），不再看編譯進去的遷移清單。
          if (resolveAssetUrl(config.sourceUrl).source !== "cdn") continue;
          // 靜態 GeoJSON：索引就緒前已用部署時版本 hydrate 的，改抓 CDN（不是 pmtiles／dynamic）
          if (!config.pmtiles) {
            if (!config.dynamicData) {
              refreshFallbackHydratedOverlay(map, config, isOverlayVisible(config, visNow, overlayParamsRef.current));
            }
            continue;
          }
          try {
            swapPmtilesSourceIfMigrated(map, config, overlayParamsRef.current);
          } catch (error) {
            // style 切換途中：下一次 style.load 的 addAllOverlays 已會直接拿到 CDN
            console.warn(`[overlay] ${config.sourceId} 換成 CDN source 失敗：`, error);
          }
        }
      });

      // 重建後：把目前可見的靜態 GeoJSON 圖層重新 fetch + setData（切底圖不再消失）
      for (const config of OVERLAY_REGISTRY) {
        if (isOverlayVisible(config, vis, overlayParamsRef.current)) {
          void hydrateOverlayIfNeeded(map, config);
        }
      }

      // 永遠保留 Mapbox 原生靜態軌跡
      const is3d = renderModeRef.current === "3d";
      updateStaticTrails(map, flightsRef.current, isDarkThemeRef.current, is3d);
      if (is3d) {
        const { line, glow } = calc2dTrailOpacity(map.getZoom(), isDarkThemeRef.current);
        setStaticTrailsOpacity(map, line, glow, isDarkThemeRef.current);
      }

      // Live Status 模式：隱藏 2D 軌跡
      if (!showTrailsRef.current || !vis.flights) {
        setStaticTrailsVisible(map, false);
      }

      // 樣式切換後重建 H3 layers（source + layer 會被清除）
      ensureH3Layers(map);
      ensurePopCountLayers(map);
      ensureIndicatorsLayers(map);
      ensureYoubikeLayers(map);
      ensureAllAgricultureLayers(map, isDarkThemeRef.current);
      updateAllAgricultureLayers(map, vis, overlayParamsRef.current, isDarkThemeRef.current);
      // 等時圈 PMTiles 層（須排在 agriculture 之後 → 共用 PMTiles SourceType 已註冊）
      ensureFireIsochroneLayer(map);
      updateFireIsochroneLayer(map, vis.fireIsochrone, fireIsochroneParamsOf(overlayParamsRef.current));
      // 醫療等時圈 + 醫療沙漠（PMTiles fill，共用 SourceType）
      ensureMedicalIsochroneLayers(map);
      updateMedicalIsochroneLayers(map, vis, overlayParamsRef.current);

      // 初次載入後，每次樣式切換都重建 flight layer
      if (readyRef.current) {
        onMapReadyRef.current?.(map);
      }
    });

    map.on("load", () => {
      mapRef.current = map;
      readyRef.current = true;
      // debug handle：dev 一律暴露；production 明確帶 ?debug 才暴露
      // （給 E2E / 線上排障直接操作相機、查 source/layer 狀態用）
      if (isDebugMode()) {
        (window as unknown as { __map?: mapboxgl.Map }).__map = map;
        // 週巡檢 A6 用：這個版本在首載後應常駐的 sourceId。
        // 巡檢腳本拿它跟 `map.getStyle().sources` 對帳，就能精確指出
        // 「哪幾個 overlay 的 source 在執行期沒建起來」。
        //
        // ⚠️ 為什麼要從 app 掛出來，而不是巡檢腳本自己 import registry：
        // overlayRegistry 會連帶 import supabase client（用 `import.meta.env`），
        // 在 Node 下跑不起來；靜態 grep 又會漏掉 factory 產生的
        // （`scale.sourceId`、`EDU_SCHOOLS_SOURCE` 那些）。
        // 從執行期的 registry 直接算才是唯一不會漏、也不會鏽掉的來源。
        // JP height 的三個 registry entry 只是 paint/source template；runtime
        // 會依 viewport 產生帶 region suffix 的 source，不會建立 template id。
        // 把 template 排除，避免將預期的 lifecycle 行為誤報成正式站故障。
        // OVERLAY_REGISTRY 本來就在 bundle 裡，這行不增加傳輸量。
        (window as unknown as { __overlaySourceIds?: string[] }).__overlaySourceIds = [
          ...new Set(OVERLAY_REGISTRY.filter((c) => !isJpHeightManagedOverlay(c)).map((c) => c.sourceId)),
        ];
      }
      ensureH3Layers(map);
      ensurePopCountLayers(map);
      ensureIndicatorsLayers(map);
      ensureYoubikeLayers(map);
      ensureAllAgricultureLayers(map, isDarkThemeRef.current);
      // AR-21：同 style.load —— visibility 讀 store 的最新值
      const vis = leftMapVisibility(layerVisibilityStore.getAll());
      updateAllAgricultureLayers(map, vis, overlayParamsRef.current, isDarkThemeRef.current);
      ensureFireIsochroneLayer(map);
      updateFireIsochroneLayer(map, vis.fireIsochrone, fireIsochroneParamsOf(overlayParamsRef.current));
      ensureMedicalIsochroneLayers(map);
      updateMedicalIsochroneLayers(map, vis, overlayParamsRef.current);
      // 補發 load 之前用戶已切的 toggle / slider：
      // mapRef 在 load 才設定，而 production 首載 load 事件可能晚達 ~30s，
      // 期間 visibility / params effect 全部 no-op（mapRef null）。
      // 這裡用 store 的最新值重放一次，避免「toggle 開了但圖層沒出現」。
      for (const config of OVERLAY_REGISTRY) {
        const v = isOverlayVisible(config, vis, overlayParamsRef.current);
        if (v) void hydrateOverlayIfNeeded(map, config);
        setOverlayVisible(map, config, v, isDarkThemeRef.current, overlayParamsRef.current);
      }
      updateAllOverlayThemes(map, OVERLAY_REGISTRY, isDarkThemeRef.current, overlayParamsRef.current, vis);
      jpHeightLifecycle.refresh(OVERLAY_REGISTRY, vis, isDarkThemeRef.current, overlayParamsRef.current);
      onMapReadyRef.current?.(map);
    });

    // 比較模式（DESIGN §3）：主地圖＝左側。側別＝只在右側的統計層左圖不畫（資料照樣留著給右圖與圖例）；
    // 比例圓參考值、點密度的「一點＝N」左右期別不同時與右圖共用。比較關閉時兩者都等於原本行為。
    const detachStatistics = attachRegionalStatistics(map, () => isDarkThemeRef.current, {
      isShown: (key) => shownOnLeft(key, layerVisibilityStore.getVisibility(key)),
      subscribe: (callback) => compareStore.subscribe(callback),
      circleReference: compareCircleReference,
      dotUnit: compareDotUnit,
    });
    return () => {
      offLayerAssetIndexReady?.();
      offLayerAssetIndexFailed?.();
      setAttribution(null);
      unbindBasemapLanguage();
      detachStatistics();
      jpHeightLifecycle.dispose();
      if (jpHeightLifecycleRef.current === jpHeightLifecycle) jpHeightLifecycleRef.current = null;
      map.remove();
      mapRef.current = null;
      overlayMapRef.current = null;
      readyRef.current = false;
    };
  }, []);

  // 切換底圖樣式
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    jpHeightLifecycleRef.current?.suspend();
    map.setStyle(styleUrl);
  }, [styleUrl]);

  // Pure Black 切換：同 styleUrl（都是 dark-v11）下，靠 paint override 切換
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    if (pureBlack) {
      applyPureBlackTheme(map);
    } else {
      // 關掉 → 重灌目前的 styleUrl 還原原色。
      // ⚠️ 此處 styleUrl 與當前底圖相同（black/dark 共用 dark-v11），預設 setStyle 會走 diff
      //    增量更新 → 移除自訂 overlay 但「不觸發 style.load」→ 圖層全消失回不來。
      //    用 { diff: false } 強制完整 reload，確保 style.load 重建所有 overlay。
      jpHeightLifecycleRef.current?.suspend();
      map.setStyle(styleUrl, { diff: false } as any);
    }
  }, [pureBlack]);

  // 地名標籤設定不觸發 setStyle；切換底圖時由上方 style.load 以同一設定重新套用。
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    setBasemapLabelsVisible(map, showBasemapLabels, hiddenBasemapLabelLayerIdsRef.current);
  }, [showBasemapLabels]);

  // 切換機場時平滑飛行
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    map.flyTo({
      center: preset.center,
      zoom: preset.zoom,
      pitch: preset.pitch,
      bearing: preset.bearing,
      duration: 2000,
    });
  }, [preset]);

  // 2D/3D 渲染模式切換
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current || !map.isStyleLoaded()) return;
    const is3d = renderMode === "3d";
    updateStaticTrails(map, flights, isDarkTheme, is3d);
    if (is3d) {
      const { line, glow } = calc2dTrailOpacity(map.getZoom(), isDarkTheme);
      setStaticTrailsOpacity(map, line, glow, isDarkThemeRef.current);
    }
  }, [renderMode, flights, isDarkTheme]);

  // 3D 模式：zoom 驅動 2D 軌跡 crossfade
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    if (renderMode !== "3d") return;
    const onZoom = () => {
      if (!map.isStyleLoaded()) return;
      const { line, glow } = calc2dTrailOpacity(map.getZoom(), isDarkThemeRef.current);
      setStaticTrailsOpacity(map, line, glow, isDarkThemeRef.current);
    };
    map.on("zoom", onZoom);
    return () => { map.off("zoom", onZoom); };
  }, [renderMode]);

  // showTrails 切換
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    setStaticTrailsVisible(map, showTrails && leftMapVisibility(layerVisibilityStore.getAll()).flights);
  }, [showTrails]);

  // Overlay 主題 + params 即時更新（一個 useEffect 取代原本 5+ 個）
  // ⚠️ guard 不可加 map.isStyleLoaded()：任何 tile 還在載入它就回 false
  //（production 首載 / busy 期間長期 false），會把更新靜默丟棄且不重試。
  // setPaintProperty / setLayoutProperty 對已存在的 layer 任何時刻都安全；
  // style 切換中 layer 不存在時各 update 函式自帶 getLayer no-op。
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    const vis = leftMapVisibility(layerVisibilityStore.getAll());
    updateAllOverlayThemes(map, OVERLAY_REGISTRY, isDarkTheme, overlayParams, vis);
    jpHeightLifecycleRef.current?.refresh(OVERLAY_REGISTRY, vis, isDarkTheme, overlayParams);
    // OVERLAY_REGISTRY 之外的專屬圖層：params 變動也要 re-apply
    updateAllAgricultureLayers(map, vis, overlayParams, isDarkTheme);
    // 等時圈：透明度 / 縣市下拉變動 → 更新
    updateFireIsochroneLayer(map, vis.fireIsochrone, fireIsochroneParamsOf(overlayParams));
    // 醫療等時圈 + 醫療沙漠
    updateMedicalIsochroneLayers(map, vis, overlayParams);
    // ⚠️ AR-21：這裡原本還掛著 7 個 agriculture 的 visibility key 當 deps。
    //    visibility 改由下方 store 訂閱驅動後那些 dep 是多餘的 —— 訂閱路徑
    //    (applyOverlayVisibility) 會呼叫同樣這三個 update 函式，故 agriculture
    //    的開/關依舊會即時反映；此處只保留主題 / params 這兩個觸發源。
  }, [isDarkTheme, overlayParams, heatmapStack]);

  // Overlay 可見性（一個 useEffect 取代原本 7 個）
  // AR-21：visibility 不再是 prop，改訂閱 layerVisibilityStore —— toggle 直接跑
  // 這段命令式更新，不必先等 MapView re-render（也讓 MapView 之後可被 memo）。
  // guard 不加 isStyleLoaded()，理由同上 — busy 期間 toggle 會被丟棄
  useEffect(() => {
    const applyOverlayVisibility = () => {
      const map = mapRef.current;
      if (!map || !readyRef.current) return;
      const vis = leftMapVisibility(layerVisibilityStore.getAll());
      setStaticTrailsVisible(map, showTrailsRef.current && vis.flights);
      for (const config of OVERLAY_REGISTRY) {
        const v = isOverlayVisible(config, vis, overlayParamsRef.current);
        if (v) void hydrateOverlayIfNeeded(map, config);
        setOverlayVisible(map, config, v, isDarkThemeRef.current, overlayParamsRef.current);
      }
      jpHeightLifecycleRef.current?.refresh(OVERLAY_REGISTRY, vis, isDarkThemeRef.current, overlayParamsRef.current);
      // OVERLAY_REGISTRY 之外的專屬圖層
      updateAllAgricultureLayers(map, vis, overlayParamsRef.current, isDarkThemeRef.current);
      // 等時圈開/關層
      updateFireIsochroneLayer(map, vis.fireIsochrone, fireIsochroneParamsOf(overlayParamsRef.current));
      // 醫療等時圈 + 醫療沙漠開/關
      updateMedicalIsochroneLayers(map, vis, overlayParamsRef.current);
    };
    // mount / scaleIdx 變動時跑一次（等同原本 effect 的 mount + dep 觸發），
    // 之後任何 visibility 變動由 store 訂閱驅動。
    applyOverlayVisibility();
    // 兩國並排開關／換右國：右國 overlay 在主地圖要關掉或還原（leftMapVisibility）
    // 只在「並排中的右國」變了才重跑（右圖鏡頭等其他比較狀態每次 moveend 都會變）
    const maskKey = () => (layersSuspended() ? "places" : activeRightCountry());
    let lastRight = maskKey();
    const offCompare = compareStore.subscribe(() => {
      const right = maskKey();
      if (right === lastRight) return;
      lastRight = right;
      applyOverlayVisibility();
    });
    const offVisibility = layerVisibilityStore.subscribe(applyOverlayVisibility);
    return () => { offCompare(); offVisibility(); };
    // ⚠️ deps 除了 visibility（已改訂閱）還要收 propertyValueGridScaleIdx：
    //    總市值網格的三個尺度共用同一個 layer key，切尺度是 param 變動而非 toggle 變動，
    //    不收這個 dep 會「選了 450m 但畫面還是 150m」（見 overlayManager.isOverlayVisible）。
  }, [
    overlayParams.propertyValueGridScaleIdx,
    overlayParams.companyGridScaleIdx,
    overlayParams.jpAccommodationDensityScaleIdx,
  ]);

  return (
    <>
      <div
        ref={containerRef}
        className={`pulse-map ${isDarkTheme ? "pulse-map--dark" : "pulse-map--light"}`}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      />
      <AttributionBar map={attribution?.map ?? null} host={attribution?.host ?? null} isDark={isDarkTheme} />
    </>
  );
}
