import type { Map as MapboxMap } from "mapbox-gl";
import type { Map as MaplibreMap } from "maplibre-gl";
import type { OverlayConfig, LayerVisibility } from "../types";
import {
  diffPaint,
  snapshotPaint,
  paintSnapshotEquals,
  type SerializedPaint,
} from "./overlayPaintDiff";
import { PMTILES_SOURCE_TYPE } from "./pmtilesConstants";
import { loadingRegistry } from "../lib/loadingRegistry";
import { LAYER_LABELS } from "../components/sidebar/layerCatalog";
import { resolvePropertyValueScale } from "../data/propertyValueTypes";
import { resolveCompanyGridScale } from "../data/businessRegistryTypes";
import { resolveJpAccommodationDensityScale } from "../data/jpTourismTypes";
import {
  resolveAssetUrl, fetchResolvedGeojson, loadLayerAssetIndex, isLayerAssetIndexReady, isIndexOnlyUrl,
  reportLayerAssetStatus, ASSET_MESSAGE, type AssetErrorCode, type ResolvedAsset,
} from "../data/layerAssetIndex";
import { polygonFeaturesToInteriorPoints } from "./interiorPoint";
import { hatchImageData, hatchImageId } from "./mapStyleScale";

/**
 * EM-05：本模組同時服務兩個地圖引擎 —— 主站 mapbox-gl、`/embed` MapLibre。
 *
 * 只用到兩者共有的 `addSource` / `addLayer` / `setLayoutProperty` / `setPaintProperty`
 * 等 API，執行期行為完全相同；差異僅在 TypeScript 型別，以及 PMTiles 的 source 規格
 * （Mapbox 走 mapbox-pmtiles 的自訂 source type，MapLibre 走 `pmtiles://` protocol）——
 * 後者由 `OverlayEngineOptions.pmtilesSource` 注入，見 `src/embed/maplibrePmtiles.ts`。
 */
/*
 * 刻意用「結構介面」而非 `MapboxMap | MaplibreMap` union：兩者的 getSource/addLayer
 * 泛型簽名互不相容（filter/layer spec 型別分家），union 會讓每個呼叫點都 TS2349。
 * 這裡只宣告本模組實際用到的 8 個方法，兩個引擎的 Map 都結構相容 —— 參數型別放寬到
 * any 是這層 adapter 的代價，真正的型別安全由 overlayRegistry 的 OverlayConfig 把關。
 */
export interface OverlayMap {
  getSource(id: string): any;
  addSource(id: string, source: any): void;
  removeSource(id: string): void;
  getLayer(id: string): any;
  addLayer(layer: any, before?: string): void;
  removeLayer(id: string): void;
  getLayoutProperty(id: string, name: string): any;
  setLayoutProperty(id: string, name: string, value: any): void;
  setPaintProperty(id: string, name: string, value: any): void;
  getFilter?(id: string): any;
  /** 晚到的 overlay 要找插入位置（addLateOverlays）；兩個引擎都有 */
  getStyle?(): { layers?: Array<{ id: string }> } | undefined;
  /** fill-pattern 的缺值斜線圖（`map-hatch-*`）要先註冊；兩個引擎的 Map 都有這兩個方法。 */
  hasImage?(id: string): boolean;
  addImage?(id: string, image: { width: number; height: number; data: Uint8Array }): void;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

// 兩個引擎的 Map 必須都滿足上面的結構 —— 任一方改了簽名，這兩行會在編譯期就紅。
const _mapboxSatisfies: (m: MapboxMap) => OverlayMap = (m) => m;
const _maplibreSatisfies: (m: MaplibreMap) => OverlayMap = (m) => m;
void _mapboxSatisfies; void _maplibreSatisfies;

/** 引擎差異注入點。不傳則為主站（mapbox-gl）行為。 */
export interface OverlayEngineOptions {
  /** 產生 PMTiles source 規格；預設為 mapbox-pmtiles 的自訂 source type */
  pmtilesSource?: (config: OverlayConfig) => Record<string, unknown>;
  /** 主站 JP pilot 的 source/layer 由 jpHeightLifecycle 依 viewport 管理。 */
  deferJpHeightSources?: boolean;
  /** 圖層插在這個 layer 之前（晚到的國家包 overlay 用；不給＝疊在最上面） */
  beforeId?: string;
}

/** 依參數換檔的 PMTiles（`sourceUrlByParam`）此刻該用的 url；沒設定就是 `sourceUrl`。 */
export function effectiveSourceUrl(config: OverlayConfig, params?: Record<string, number>): string {
  const byParam = config.sourceUrlByParam;
  if (!byParam) return config.sourceUrl;
  const idx = params?.[byParam.param];
  return (idx != null && Number.isInteger(idx) ? byParam.urls[idx] : undefined) ?? config.sourceUrl;
}

function defaultPmtilesSource(config: OverlayConfig, params?: Record<string, number>): Record<string, unknown> {
  // 呼叫端（MapView）須先 registerPmtilesSourceTypeOnce()
  // attribution：這個欄位在此**不會**被 mapbox-pmtiles 的 PmTilesSource 讀到——
  // 它繼承的 mapbox-gl-js VectorTileSource 建構子只 pick ['url','scheme','tileSize',
  // 'promoteId']，attribution 要等 TileJSON 的 load() 才會 Object.assign 進來，
  // 而 PmTilesSource 覆寫了 load()（改讀 PMTiles header/metadata），不會走到那條路。
  // 留著這個欄位純粹讓呼叫端讀得到 config.attribution 的值；真正生效的設定
  // 在 addSource 之後由 applyPmtilesAttribution() 手動補 `source.attribution =`（見該處註解）。
  // 靜態圖層資產索引（ADR-0024 §4）：已遷移且索引已載入 → CDN 不可變路徑；索引還沒載完或失敗
  // → 部署時版本（fallback）。addSource 刻意維持同步、不等索引：延後會牽動 addAllOverlays 之後
  // 的可見性／主題／圖層順序時序。索引在開站時就開始抓（約兩次小請求），通常早於 style.load。
  const resolved = resolveAssetUrl(effectiveSourceUrl(config, params));
  if (resolved.source === "fallback") {
    console.warn(`[overlay] ${config.sourceId} 使用部署時版本：${resolved.reason}`);
    reportLayerAssetStatus(config.id as string, { kind: "fallback", message: ASSET_MESSAGE.deployFallback });
  } else {
    reportLayerAssetStatus(config.id as string, null);
  }
  return {
    type: PMTILES_SOURCE_TYPE,
    url: resolved.url,
    minzoom: config.pmtiles?.minzoom,
    maxzoom: config.pmtiles?.maxzoom,
    // 圖層第一次顯示才讀檔頭（見 CappedPmTilesSource）
    deferHeader: true,
  };
}

/**
 * 每個 map 上由 addOverlay 建立的 PMTiles source 當時用的 URL（sourceId → url）。
 * swapPmtilesSourceIfMigrated 據此判斷 source 是不是還停在 fallback 舊路徑。
 */
const pmtilesSourceUrlByMap = new WeakMap<OverlayMap, Map<string, string>>();

function pmtilesSourceUrlsOf(map: OverlayMap): Map<string, string> {
  let urls = pmtilesSourceUrlByMap.get(map);
  if (!urls) {
    urls = new Map();
    pmtilesSourceUrlByMap.set(map, urls);
  }
  return urls;
}

/**
 * PmTilesSource 的 attribution 走 source spec 傳不進去（見 defaultPmtilesSource
 * 註解），只能拿到 addSource 建出來的 instance 直接補 property。
 * PmTilesSource.load() 非同步抓完 header/metadata 後會 `extend(this, tileJSON)`
 * 再 fire 一次 sourceDataType:"metadata" 事件（AttributionControl 靠這個事件
 * 重算顯示），若 PMTiles 檔本身 metadata 沒有 attribution 鍵，這裡設的值不會被
 * 蓋掉；用 "data" listener 保底重新賦值，避免時序或未來套件版本差異讓標示消失。
 */
function applyPmtilesAttribution(map: OverlayMap, config: OverlayConfig): void {
  if (!config.attribution) return;
  const src = map.getSource(config.sourceId) as any;
  if (src) {
    src.attribution = config.attribution;
    src.on?.("data", () => {
      if (src.attribution !== config.attribution) src.attribution = config.attribution;
    });
  }
}

/** swap 需要讀 style 的 layer 清單（mapbox-gl／maplibre 的 Map 都有）。 */
export interface OverlayStyleMap extends OverlayMap {
  getStyle(): { layers?: Array<{ id: string; source?: unknown }> } | undefined;
}

/**
 * 靜態圖層資產索引（ADR-0024 §4）在 style.load 之後才載完時，把已遷移 PMTiles 的 source
 * 從 fallback 舊路徑換成 CDN。不改 style.load 的同步時序：
 * 依 style 中的順序取出該 source 的所有 layer spec（visibility／paint／filter 都在 spec 內），
 * 各自記下 beforeId（style 中其後第一個非同 source 的 layer），removeLayer → removeSource →
 * 以 defaultPmtilesSource 重新 addSource 並補 attribution → 依原順序 addLayer(spec, beforeId)。
 *
 * 非 PMTiles、不是由 addOverlay 預設路徑建立、resolver 不是 cdn、或 URL 已相同 → no-op。
 * @returns 是否真的換了
 */
export function swapPmtilesSourceIfMigrated(
  map: OverlayStyleMap,
  config: OverlayConfig,
  params?: Record<string, number>,
): boolean {
  if (!config.pmtiles) return false;
  const urls = pmtilesSourceUrlsOf(map);
  const currentUrl = urls.get(config.sourceId);
  if (currentUrl === undefined || !map.getSource(config.sourceId)) return false;
  const resolved = resolveAssetUrl(effectiveSourceUrl(config, params));
  if (resolved.source !== "cdn" || resolved.url === currentUrl) return false;
  replacePmtilesSource(map, config, params);
  return true;
}

/**
 * `sourceUrlByParam` 的參數變了 → 把 source 換成該參數對應的檔（同 swap 的換法）。
 * 只處理由 addOverlay 預設路徑建立的 source（embed 注入的不在追蹤表內）。
 * @returns 是否真的換了
 */
function swapPmtilesSourceForParams(map: OverlayMap, config: OverlayConfig, params?: Record<string, number>): boolean {
  if (!config.pmtiles || !config.sourceUrlByParam) return false;
  const currentUrl = pmtilesSourceUrlsOf(map).get(config.sourceId);
  if (currentUrl === undefined || !map.getSource(config.sourceId)) return false;
  if (typeof (map as Partial<OverlayStyleMap>).getStyle !== "function") return false;
  if (resolveAssetUrl(effectiveSourceUrl(config, params)).url === currentUrl) return false;
  replacePmtilesSource(map as OverlayStyleMap, config, params);
  return true;
}

/**
 * 依 style 中的順序取出該 source 的所有 layer spec（visibility／paint／filter 都在 spec 內），
 * 各自記下 beforeId，removeLayer → removeSource → 重新 addSource 並補 attribution →
 * 依原順序 addLayer(spec, beforeId)。
 */
function replacePmtilesSource(map: OverlayStyleMap, config: OverlayConfig, params?: Record<string, number>): void {
  const urls = pmtilesSourceUrlsOf(map);
  const styleLayers = map.getStyle()?.layers ?? [];
  const specs: Array<{ spec: Record<string, unknown>; beforeId: string | undefined }> = [];
  for (let i = 0; i < styleLayers.length; i++) {
    const layer = styleLayers[i]!;
    if (layer.source !== config.sourceId) continue;
    const next = styleLayers.slice(i + 1).find((l) => l.source !== config.sourceId);
    specs.push({ spec: layer as Record<string, unknown>, beforeId: next?.id });
  }
  for (const { spec } of [...specs].reverse()) map.removeLayer(spec.id as string);
  map.removeSource(config.sourceId);
  const source = defaultPmtilesSource(config, params);
  map.addSource(config.sourceId, source as any);
  urls.set(config.sourceId, source.url as string);
  applyPmtilesAttribution(map, config);
  for (const { spec, beforeId } of specs) map.addLayer(spec, beforeId);
}

function layerId(config: OverlayConfig, suffix: string) {
  return `${config.sourceId}-${suffix}`;
}

/**
 * These local JP pilot assets have an explicit viewport lifecycle in
 * jpHeightLifecycle.  Keeping them out of the unconditional registry mount is
 * what prevents an off-screen Tokyo PMTiles source from surviving style loads.
 */
export const JP_HEIGHT_MANAGED_SOURCE_IDS = new Set([
  "jp-building-height",
  "jp-building-height-grid",
  "jp-canopy-height",
]);

export function isJpHeightManagedOverlay(config: OverlayConfig): boolean {
  return JP_HEIGHT_MANAGED_SOURCE_IDS.has(config.sourceId)
    || /^jp-(?:building-height|building-height-grid|canopy-height)--[A-Za-z0-9-]+$/.test(config.sourceId);
}

/**
 * Layer-level opacity 的共通乘數。個別 paint 保留自己的資料／深淺色 alpha，
 * 使用者明確登記的 `opacityParam` 乘在最外層，沒有登記時維持原 paint。
 */
export function applyLayerOpacity(
  config: OverlayConfig,
  paint: Record<string, unknown>,
  params?: Record<string, number>,
): Record<string, unknown> {
  if (!config.opacityParam) return paint;
  const opacity = params?.[config.opacityParam];
  if (opacity === undefined) return paint;

  const out = { ...paint };
  for (const [key, value] of Object.entries(out)) {
    if (!key.endsWith("-opacity") || value === undefined) continue;
    out[key] = typeof value === "number" ? value * opacity : ["*", value, opacity];
  }
  return out;
}

/**
 * 該 config 當下該不該可見 = 圖層 toggle 開啟 **且**（多尺度圖層）目前選的尺度就是它。
 *
 * `propertyValueGrid`、`companyCapitalGrid` 與 `jpAccommodationDensity` 都是「一個 layer key ↔ 多個
 * source」的圖層；尺度是**手動選擇**、不隨 zoom 自動切換。
 * 用 `layout.visibility` 而非 opacity 0 隱藏未選中的尺度 —— opacity 0 的 layer
 * 仍會下載圖磚（三尺度合計 110MB），visibility:none 才會讓 Mapbox 完全跳過該 source。
 *
 * ⚠️ 呼叫端若在 params 變動時也要重算可見性，記得把 scaleIdx 放進 effect deps
 *    （可見性 effect 預設只吃 layerVisibility）。
 */
export function isOverlayVisible(
  config: OverlayConfig,
  visibility: LayerVisibility,
  params?: Record<string, number>,
): boolean {
  if (!visibility[config.id]) return false;
  if (config.id === "propertyValueGrid") {
    return config.sourceId === resolvePropertyValueScale(params?.propertyValueGridScaleIdx ?? 0).sourceId;
  }
  if (config.id === "companyCapitalGrid") {
    return config.sourceId === resolveCompanyGridScale(params?.companyGridScaleIdx ?? 0).sourceId;
  }
  if (config.id === "jpAccommodationDensity") {
    return config.sourceId === resolveJpAccommodationDensityScale(
      params?.jpAccommodationDensityScaleIdx ?? 0,
    ).sourceId;
  }
  return true;
}

/**
 * 解出 spec.filter 的當下值：函式形式（buildingsGba 高度門檻篩選首用）要餵目前 params 求值，
 * 純陣列形式直接回傳。filter 不像 paint 有 setFilter 式 diff API 可用 → 只能靠
 * rebuildOnParamChange 整層 remove/addLayer 帶新值重建（見 updateOverlayTheme）。
 */
function resolveFilter(
  spec: OverlayConfig["layers"][number],
  params?: Record<string, number>,
): unknown[] | undefined {
  return typeof spec.filter === "function" ? spec.filter(params) : spec.filter;
}

// 每個 map instance 一份「上次套用的 paint 快照」（layer id → serialized paint）。
// style 切換時 layer 會被清掉重建，addOverlay 會重設對應快照，所以不會殘留髒值。
const paintCacheByMap = new WeakMap<OverlayMap, Map<string, SerializedPaint>>();
/**
 * 隱藏中、主題／參數已過期的 overlay（2026-10-01 效能）：updateAllOverlayThemes 不再逐一替
 * 隱藏圖層計算並暫存 paint（全關時一次換主題約 280ms 全花在這裡），只記成過期；
 * setOverlayVisible 打開時再用當下主題與參數補套一次。
 */
const staleThemeByMap = new WeakMap<OverlayMap, Set<OverlayConfig>>();
function staleThemeOf(map: OverlayMap): Set<OverlayConfig> {
  let set = staleThemeByMap.get(map);
  if (!set) {
    set = new Set();
    staleThemeByMap.set(map, set);
  }
  return set;
}
const rebuildParamCacheByMap = new WeakMap<OverlayMap, Map<string, string>>();

function rebuildParamCacheOf(map: OverlayMap): Map<string, string> {
  let cache = rebuildParamCacheByMap.get(map);
  if (!cache) {
    cache = new Map();
    rebuildParamCacheByMap.set(map, cache);
  }
  return cache;
}

function rebuildParamSignature(config: OverlayConfig, params?: Record<string, number>): string | null {
  if (!config.rebuildOnParamKeys?.length) return null;
  return JSON.stringify(config.rebuildOnParamKeys.map((key) => params?.[key] ?? null));
}

function paintCacheOf(map: OverlayMap): Map<string, SerializedPaint> {
  let cache = paintCacheByMap.get(map);
  if (!cache) {
    cache = new Map();
    paintCacheByMap.set(map, cache);
  }
  return cache;
}

/**
 * GeoJSON source 效能參數。
 * - tolerance：Douglas-Peucker 簡化容差（tile px）。預設 0.375 幾乎不簡化；
 *   1.2px 誤差在任何 zoom 下肉眼不可見，但 line/polygon 頂點數可降數倍。
 * - buffer：tile 邊緣緩衝（px）。預設 128 對純 line/fill 過大；64 已足夠
 *   line join 連續。有 circle/symbol 的 source 維持 128，避免大半徑點在
 *   tile 邊緣被裁切。
 */
export function geojsonSourceOptions(config: OverlayConfig): {
  tolerance: number;
  buffer: number;
} {
  const hasPointLayers = config.layers.some((s) => s.type === "circle");
  return {
    tolerance: 1.2,
    buffer: hasPointLayers ? 128 : 64,
  };
}

/**
 * 缺值斜線（F-3）：paint 用了 `fill-pattern: map-hatch-*` 時，先把暗／淺兩種底圖的圖都備好
 * （換底圖 style 會清空 image，addOverlay 每次重建都會再走到這裡；已有就略過）。
 */
function ensureHatchImages(map: OverlayMap, paint: Record<string, unknown>): void {
  const pattern = paint["fill-pattern"];
  if (typeof pattern !== "string" || !pattern.startsWith("map-hatch-") || !map.hasImage || !map.addImage) return;
  for (const dark of [true, false]) {
    for (const kind of ["missing", "suppressed"] as const) {
      const id = hatchImageId(kind, dark);
      if (!map.hasImage(id)) map.addImage(id, hatchImageData(kind, dark));
    }
  }
}

/** 新增單一 overlay（source + 所有 layers） */
export function addOverlay(
  map: OverlayMap,
  config: OverlayConfig,
  isDark: boolean,
  params?: Record<string, number>,
  opts?: OverlayEngineOptions,
) {
  if (!map.getSource(config.sourceId)) {
    if (config.pmtiles) {
      // 只靠索引的 PMTiles 圖層（asset:<id>）：沒有部署檔可退。索引還沒載完 → 先不建，
      // 就緒後由 MapView 補建；索引失敗／缺條目 → 標失敗、不建（不畫空圖）。
      if (!opts?.pmtilesSource && isIndexOnlyUrl(effectiveSourceUrl(config, params))) {
        const r = resolveAssetUrl(effectiveSourceUrl(config, params));
        if (r.source === "error") {
          if (r.code === "pending") deferIndexOnlyOverlay(map, config, isDark, params, opts);
          else failIndexOnlyOverlay(config, r.message, r.reason, r.code);
          return;
        }
      }
      // PMTiles 向量切片。預設走 mapbox-pmtiles 自訂 source type（呼叫端 MapView 須先
      // registerPmtilesSourceTypeOnce()）；/embed 注入 pmtiles:// protocol 版本。
      const source = opts?.pmtilesSource ? opts.pmtilesSource({ ...config, sourceUrl: effectiveSourceUrl(config, params) }) : defaultPmtilesSource(config, params);
      map.addSource(config.sourceId, source as any);
      // 只追蹤預設（主站 mapbox-pmtiles）路徑；embed 注入的 source 不參與索引 swap
      if (!opts?.pmtilesSource) pmtilesSourceUrlsOf(map).set(config.sourceId, source.url as string);
      else pmtilesSourceUrlsOf(map).delete(config.sourceId);
      applyPmtilesAttribution(map, config);
    } else {
      // 全部用空 FC 起手，避免 mount 時 Mapbox 自動 fetch sourceUrl。
      // 靜態 GeoJSON 改由 hydrateOverlayIfNeeded（toggle on 觸發）setData。
      // dynamicData：由對應 loader/hook 按日 setData 餵入。
      // attribution：帶上後由右下 AttributionBar 收集顯示（src/map/attribution/）。
      map.addSource(config.sourceId, {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] } as GeoJSON.FeatureCollection,
        // ⚠️ 只在有值時才帶這個鍵，不可寫成 `attribution: config.attribution`：
        // Mapbox 的 style 驗證對 `attribution: undefined` 會直接判 fail
        // （`sources.<id>.attribution: string expected, undefined found`），
        // **整個 source 不會被建立**，接著該 overlay 的每一層都會噴
        // `layers.<id>: source "<id>" not found`。
        // 實測（2026-08-22，`map.addSource` 探針）：帶 undefined → NOT added；
        // 不帶這個鍵 → added。registry 裡絕大多數 overlay 都沒有 attribution。
        ...(config.attribution ? { attribution: config.attribution } : {}),
        ...geojsonSourceOptions(config),
      });
    }
  }

  const cache = paintCacheOf(map);
  for (const spec of config.layers) {
    const id = layerId(config, spec.suffix);
    if (map.getLayer(id)) continue;

    const paint = applyLayerOpacity(config, spec.paint(isDark, params), params);
    ensureHatchImages(map, paint);
    const filter = resolveFilter(spec, params);
    map.addLayer({
      id,
      type: spec.type as "line",  // TS union trick
      source: config.sourceId,
      // raster PMTiles 無 sourceLayer（raster layer 不允許 source-layer 屬性）
      ...(config.pmtiles?.sourceLayer ? { "source-layer": config.pmtiles.sourceLayer } : {}),
      ...(spec.layout
          ? { layout: typeof spec.layout === "function" ? spec.layout(isDark, params) : spec.layout }
          : {}),
      ...(spec.minzoom != null ? { minzoom: spec.minzoom } : {}),
      ...(spec.maxzoom != null ? { maxzoom: spec.maxzoom } : {}),
      ...(filter ? { filter } : config.filter ? { filter: config.filter } : {}),
      paint: paint as Record<string, unknown>,
    } as mapboxgl.AnyLayer, opts?.beforeId);
    // __filter 併入快照僅供 rebuild 變更偵測比對用，不會送進 mapbox（見下方 updateOverlayTheme）
    cache.set(id, snapshotPaint({ ...paint, ...(filter ? { __filter: filter } : {}) }));
    // style reload 後 layer 是全新的 → 舊 layer 隱藏期間延後的 paint 作廢
    dropPendingPaint(map, id);
  }
  const rebuildSignature = rebuildParamSignature(config, params);
  if (rebuildSignature !== null) rebuildParamCacheOf(map).set(config.sourceId, rebuildSignature);
  // 剛建好的 layer 已是當下主題與參數
  staleThemeByMap.get(map)?.delete(config);
}

/** 更新單一 overlay 主題（深淺色 + params）— diff 式，只動真正改變的 paint key */
export function updateOverlayTheme(
  map: OverlayMap,
  config: OverlayConfig,
  isDark: boolean,
  params?: Record<string, number>,
  overlayVisible = true,
) {
  if (!map.getSource(config.sourceId)) return;
  // 依參數換檔（只在可見時走到這裡，隱藏中切參數不會抓新檔）
  swapPmtilesSourceForParams(map, config, params);

  const cache = paintCacheOf(map);

  // 需要 rebuild 的 layers（如 station points 的 circle-radius）
  if (config.rebuildOnParamChange) {
    const rebuildSignature = rebuildParamSignature(config, params);
    const rebuildParamCache = rebuildSignature === null ? null : rebuildParamCacheOf(map);
    const previousRebuildSignature = rebuildParamCache?.get(config.sourceId);
    if (rebuildSignature !== null) rebuildParamCache!.set(config.sourceId, rebuildSignature);
    // 先比對 paint 是否真的變了；沒變就完全不 rebuild（避免 slider 拖動時整層重建）
    let needRebuild = false;
    const nextSnapshots = new Map<string, SerializedPaint>();
    for (const spec of config.layers) {
      if (!config.rebuildOnParamChange.includes(spec.suffix)) continue;
      const id = layerId(config, spec.suffix);
      // 把 paint + (callback) layout + (函式) filter 一起 snapshot；三者任一變化都需 trigger rebuild
      // （filter 併入 __filter 合成 key 僅供比對，不是真的 mapbox paint property）
      const paintObj = applyLayerOpacity(config, spec.paint(isDark, params), params);
      const layoutObj = typeof spec.layout === "function" ? spec.layout(isDark, params) : (spec.layout ?? {});
      const filterObj = resolveFilter(spec, params);
      const snapshot = snapshotPaint({ ...paintObj, ...layoutObj, ...(filterObj ? { __filter: filterObj } : {}) });
      nextSnapshots.set(id, snapshot);
      if (!map.getLayer(id) || (rebuildSignature === null && !paintSnapshotEquals(cache.get(id), snapshot))) {
        needRebuild = true;
      }
    }
    if (rebuildSignature !== null && (previousRebuildSignature === undefined || previousRebuildSignature !== rebuildSignature)) {
      needRebuild = true;
    }

    if (needRebuild) {
      // 記住目前 visibility 狀態
      let wasHidden = false;
      // 靜態 filter 的子圖層可能被 hook 覆寫（例：newsEvents 時間軸 published_ts <= 現在）；重建要沿用目前生效的 filter，
      // 否則暫停中改透明度會讓尚未發生的事件冒出來。函式 filter 由參數決定，照新參數重算。
      const liveFilters = new Map<string, unknown>();
      for (const suffix of config.rebuildOnParamChange) {
        const id = layerId(config, suffix);
        const spec = config.layers.find((l) => l.suffix === suffix);
        if (spec && typeof spec.filter !== "function" && map.getLayer(id)) {
          const live = map.getFilter?.(id);
          if (live != null) liveFilters.set(id, live);
        }
      }
      for (const suffix of config.rebuildOnParamChange) {
        const id = layerId(config, suffix);
        if (map.getLayer(id)) {
          if (map.getLayoutProperty(id, "visibility") === "none") wasHidden = true;
          map.removeLayer(id);
          dropPendingPaint(map, id);
        }
      }
      for (const spec of config.layers) {
        if (!config.rebuildOnParamChange.includes(spec.suffix)) continue;
        const id = layerId(config, spec.suffix);
        if (map.getLayer(id)) continue;
        const paint = applyLayerOpacity(config, spec.paint(isDark, params), params);
        const layoutObj = typeof spec.layout === "function" ? spec.layout(isDark, params) : spec.layout;
        const filter = liveFilters.get(id) ?? resolveFilter(spec, params);
        map.addLayer({
          id,
          type: spec.type as "line",
          source: config.sourceId,
          ...(config.pmtiles?.sourceLayer ? { "source-layer": config.pmtiles.sourceLayer } : {}),
          ...(layoutObj ? { layout: layoutObj } : {}),
          ...(spec.minzoom != null ? { minzoom: spec.minzoom } : {}),
          ...(spec.maxzoom != null ? { maxzoom: spec.maxzoom } : {}),
          ...(filter ? { filter } : config.filter ? { filter: config.filter } : {}),
          paint: paint as Record<string, unknown>,
        } as mapboxgl.AnyLayer);
        cache.set(id, nextSnapshots.get(id) ?? snapshotPaint(paint));
      }
      // 還原 visibility 狀態。layout 是函式的子圖層（點／面切換、模式切換）自己算可見性，
      // 重建出來的就是新樣式該有的值；「重建前是隱藏」不能沿用，否則切樣式後新樣式的圖層會被關掉。
      if (wasHidden) {
        for (const suffix of config.rebuildOnParamChange) {
          const id = layerId(config, suffix);
          const layoutIsFn = typeof config.layers.find((l) => l.suffix === suffix)?.layout === "function";
          if (!layoutIsFn && map.getLayer(id)) map.setLayoutProperty(id, "visibility", "none");
        }
      }
    }

    // 非 rebuild layers 仍走 diff 式 setPaintProperty
    for (const spec of config.layers) {
      if (config.rebuildOnParamChange.includes(spec.suffix) && (rebuildSignature === null || needRebuild)) continue;
      applyPaintDiff(map, cache, layerId(config, spec.suffix), applyLayerOpacity(config, spec.paint(isDark, params), params));
      if (typeof spec.layout === "function") {
        const layout = spec.layout(isDark, params);
        applyLayoutDiff(map, layerId(config, spec.suffix), overlayVisible ? layout : { ...layout, visibility: "none" });
      }
    }
    return;
  }

  // 一般 layers: diff 式 setPaintProperty + callback layout 也 diff 更新
  for (const spec of config.layers) {
    applyPaintDiff(map, cache, layerId(config, spec.suffix), applyLayerOpacity(config, spec.paint(isDark, params), params));
    if (typeof spec.layout === "function") {
      const layout = spec.layout(isDark, params);
      applyLayoutDiff(map, layerId(config, spec.suffix), overlayVisible ? layout : { ...layout, visibility: "none" });
    }
  }
}

const layoutCacheByMap = new WeakMap<OverlayMap, Map<string, Record<string, string>>>();
function layoutCacheOf(map: OverlayMap): Map<string, Record<string, string>> {
  let cache = layoutCacheByMap.get(map);
  if (!cache) {
    cache = new Map();
    layoutCacheByMap.set(map, cache);
  }
  return cache;
}

/** Release snapshots when a viewport-managed source is removed. */
export function releaseOverlaySnapshots(map: OverlayMap, config: OverlayConfig) {
  for (const spec of config.layers) {
    const id = layerId(config, spec.suffix);
    paintCacheByMap.get(map)?.delete(id);
    layoutCacheByMap.get(map)?.delete(id);
    dropPendingPaint(map, id);
  }
  rebuildParamCacheByMap.get(map)?.delete(config.sourceId);
  staleThemeByMap.get(map)?.delete(config);
}

function applyLayoutDiff(
  map: OverlayMap,
  id: string,
  layout: Record<string, unknown>,
) {
  if (!map.getLayer(id)) return;
  const cache = layoutCacheOf(map);
  const prev = cache.get(id) ?? {};
  const next: Record<string, string> = {};
  for (const [k, v] of Object.entries(layout)) {
    const s = JSON.stringify(v) ?? "__undefined__";
    next[k] = s;
    if (prev[k] !== s) {
      try {
        map.setLayoutProperty(id, k as any, v as any);
      } catch (e) {
        console.warn(`[overlayManager] setLayoutProperty ${id}/${k} failed`, e);
      }
    }
  }
  cache.set(id, next);
  if (layout.visibility !== "none") flushPendingPaint(map, id);
}

function applyPaintDiff(
  map: OverlayMap,
  cache: Map<string, SerializedPaint>,
  id: string,
  paint: Record<string, unknown>,
) {
  if (!map.getLayer(id)) return;
  const { changed, serialized } = diffPaint(cache.get(id), paint);
  // 無快照（理論上 addOverlay 都會建立）→ 保守全套用
  for (const [key, value] of changed) {
    setPaintPropertyGuarded(map, id, key, value);
  }
  cache.set(id, serialized);
}

/** 隱藏 layer 被延後的 paint：layerId → { prop → value }；layer 變回可見時補套。 */
const pendingPaintByMap = new WeakMap<object, Map<string, Map<string, unknown>>>();

/**
 * setPaintProperty，但 `visibility: none` 的 layer 延後到變回可見才真的寫入。
 *
 * 背景（A0）：Mapbox 對 layer 改任一 paint 值，會替該 layer **所有** transitionable
 * paint 建 transition prior（預設 300ms）；prior 只在 layer recalculate 時才清掉，而
 * 隱藏 layer 不 recalculate → prior 永遠留著、`style.hasTransitions()` 恆 true →
 * 全關＋暫停時地圖仍無限重畫。只把該屬性的 `-transition` 設 0 擋不住（其他屬性一樣
 * 會拿到 prior），所以隱藏時乾脆不寫，交給 `flushPendingPaint` 在顯示時補上。
 * 可見 layer 直接寫入，並清掉同屬性的待補值（避免之後被舊值蓋回）。
 */
export function setPaintPropertyGuarded(
  map: Pick<OverlayMap, "getLayoutProperty" | "setPaintProperty">,
  id: string,
  name: string,
  value: unknown,
): void {
  let pendingById = pendingPaintByMap.get(map);
  if (map.getLayoutProperty(id, "visibility") === "none") {
    if (!pendingById) {
      pendingById = new Map();
      pendingPaintByMap.set(map, pendingById);
    }
    let pending = pendingById.get(id);
    if (!pending) {
      pending = new Map();
      pendingById.set(id, pending);
    }
    pending.set(name, value);
    return;
  }
  pendingById?.get(id)?.delete(name);
  map.setPaintProperty(id, name, value);
}

/** layer 已設為可見後呼叫：補套隱藏期間延後的 paint。 */
export function flushPendingPaint(
  map: Pick<OverlayMap, "getLayer" | "getLayoutProperty" | "setPaintProperty">,
  id: string,
): void {
  const pendingById = pendingPaintByMap.get(map);
  const pending = pendingById?.get(id);
  if (!pending) return;
  if (!map.getLayer(id) || map.getLayoutProperty(id, "visibility") === "none") return;
  pendingById!.delete(id);
  for (const [name, value] of pending) map.setPaintProperty(id, name, value);
}

/** layer 被移除／重建（paint 隨 addLayer 重給）時丟掉待補值。 */
function dropPendingPaint(map: object, id: string): void {
  pendingPaintByMap.get(map)?.delete(id);
}

// ── Static GeoJSON lazy hydration ──
// 每張地圖各自紀錄哪些 sourceId 已經 hydrate（fetch + setData）過，避免重抓。
// key 用 sourceId（不是 config.id），自然處理「多個 overlay 共用同一 sourceUrl」。
// 以地圖實例分開（G2-1b）：兩國並排的右圖和主地圖各有一份 source，同一個 sourceId 要能各自 hydrate；
// 一張圖 remove 後它的紀錄隨 WeakMap 回收，不影響另一張。
interface HydrationState {
  hydrated: Set<string>;
  /** 以「部署時版本（fallback）」hydrate 的 sourceId：資產索引 ready 後要改抓 CDN 版本（見 refreshFallbackHydratedOverlay） */
  fallback: Set<string>;
  /** 每個 sourceId 的 hydrate 世代：舊請求（例如 fallback）較晚回來時不可覆寫新請求的資料 */
  generation: Map<string, number>;
}
let hydrationByMap = new WeakMap<object, HydrationState>();
function hydrationOf(map: object): HydrationState {
  let state = hydrationByMap.get(map);
  if (!state) {
    state = { hydrated: new Set(), fallback: new Set(), generation: new Map() };
    hydrationByMap.set(map, state);
  }
  return state;
}
/** 第二張地圖（兩國並排右圖）的載入任務 id 後綴，免得兩張圖同一個 source 的載入狀態互相蓋掉；主地圖不設 */
const taskSuffixByMap = new WeakMap<object, string>();
export function setOverlayTaskSuffix(map: object, suffix: string): void {
  taskSuffixByMap.set(map, suffix);
}
function hydrateTaskId(map: object, sourceId: string): string {
  return `overlay-hydrate:${sourceId}${taskSuffixByMap.get(map) ?? ""}`;
}

function ringCentroid(ring: GeoJSON.Position[]): [number, number] | null {
  if (ring.length < 3) return null;
  let area2 = 0;
  let xSum = 0;
  let ySum = 0;
  for (let i = 0; i < ring.length; i += 1) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    const ax = Number(a[0]);
    const ay = Number(a[1]);
    const bx = Number(b[0]);
    const by = Number(b[1]);
    if (![ax, ay, bx, by].every(Number.isFinite)) continue;
    const cross = ax * by - bx * ay;
    area2 += cross;
    xSum += (ax + bx) * cross;
    ySum += (ay + by) * cross;
  }
  if (Math.abs(area2) > 1e-12) return [xSum / (3 * area2), ySum / (3 * area2)];

  const valid = ring
    .map((position) => [Number(position[0]), Number(position[1])] as const)
    .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  if (valid.length === 0) return null;
  return [
    valid.reduce((sum, [x]) => sum + x, 0) / valid.length,
    valid.reduce((sum, [, y]) => sum + y, 0) / valid.length,
  ];
}

function ringArea2(ring: GeoJSON.Position[]): number {
  let area2 = 0;
  for (let i = 0; i < ring.length; i += 1) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    area2 += Number(a[0]) * Number(b[1]) - Number(b[0]) * Number(a[1]);
  }
  return Number.isFinite(area2) ? Math.abs(area2) : 0;
}

/**
 * Polygon / MultiPolygon 的主外環面心。MultiPolygon 取面積最大的部件，
 * 避免機場離島或碎面把點位拉到幾何之間的空白區。
 */
function polygonCentroid(geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon): [number, number] | null {
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  const largest = polygons
    .map((polygon) => ({ ring: polygon[0] ?? [], area: ringArea2(polygon[0] ?? []) }))
    .sort((a, b) => b.area - a.area)[0];
  return largest ? ringCentroid(largest.ring) : null;
}

/** 保留 feature id / properties，只轉換可驗證的面幾何；其他類型不猜測也不補零。 */
export function polygonFeaturesToCentroids(data: GeoJSON.FeatureCollection): GeoJSON.FeatureCollection<GeoJSON.Point> {
  const features: GeoJSON.Feature<GeoJSON.Point>[] = [];
  for (const feature of data.features) {
    const geometry = feature.geometry;
    if (!geometry || (geometry.type !== "Polygon" && geometry.type !== "MultiPolygon")) continue;
    const coordinates = polygonCentroid(geometry);
    if (!coordinates) continue;
    features.push({
      type: "Feature",
      ...(feature.id !== undefined ? { id: feature.id } : {}),
      geometry: { type: "Point", coordinates },
      properties: feature.properties,
    });
  }
  return { type: "FeatureCollection", features };
}

/**
 * 版本化資產（R2 `layers/v1`）與部署時版本互為備援（VPB-11）：
 * - 主來源是 CDN → 失敗改抓部署時版本
 * - 主來源是部署時版本 → 失敗時若索引已就緒，改抓 CDN
 * 每次 hydrate 兩邊各最多試一次，不會互相無限重試。
 */
function alternateAsset(config: OverlayConfig, resolved: ResolvedAsset): ResolvedAsset | null {
  // 只靠索引的圖層沒有部署檔可退（SPEC §4.2）
  if (isIndexOnlyUrl(config.sourceUrl)) return null;
  if (resolved.source === "cdn") return { url: config.sourceUrl, source: "fallback", reason: "CDN 版本載入失敗" };
  if (resolved.source === "fallback") {
    const now = resolveAssetUrl(config.sourceUrl);
    return now.source === "cdn" ? now : null;
  }
  return null;
}

interface DeferredIndexOnly { config: OverlayConfig; isDark: boolean; params?: Record<string, number>; opts?: OverlayEngineOptions }
const deferredIndexOnlyByMap = new WeakMap<object, Map<string, DeferredIndexOnly>>();

/** 索引還沒載完時先記下只靠索引的 PMTiles 圖層（含晚到的國家包 overlay）；索引就緒或失敗時由 settleDeferredIndexOnlyOverlays 收尾。 */
function deferIndexOnlyOverlay(map: OverlayMap, config: OverlayConfig, isDark: boolean, params?: Record<string, number>, opts?: OverlayEngineOptions): void {
  let m = deferredIndexOnlyByMap.get(map);
  if (!m) { m = new Map(); deferredIndexOnlyByMap.set(map, m); }
  m.set(config.sourceId, { config, isDark, params, opts });
}

/**
 * 索引就緒或失敗後呼叫（MapView／CountryCompareMapView 掛在 onLayerAssetIndexReady／Failed）：
 * 條目在 → 補建 source 與 layer 並套可見性；索引失敗或缺條目 → 標失敗（不畫空圖）。
 * 回傳處理了幾個圖層。
 */
export function settleDeferredIndexOnlyOverlays(map: OverlayMap, isVisible: (config: OverlayConfig) => boolean): number {
  const m = deferredIndexOnlyByMap.get(map);
  if (!m || m.size === 0) return 0;
  let n = 0;
  for (const [sourceId, d] of [...m]) {
    const r = resolveAssetUrl(effectiveSourceUrl(d.config, d.params));
    if (r.source === "error" && r.code === "pending") continue;
    m.delete(sourceId);
    n += 1;
    if (r.source === "error") {
      failIndexOnlyOverlay(d.config, r.message, r.reason, r.code);
      continue;
    }
    addOverlay(map, d.config, d.isDark, d.params, d.opts);
    setOverlayVisible(map, d.config, isVisible(d.config), d.isDark, d.params);
  }
  return n;
}

/** 只靠索引的圖層讀取失敗：不畫空圖，載入狀態條與資訊卡顯示原因。 */
function failIndexOnlyOverlay(config: OverlayConfig, message: string, reason: string, code: AssetErrorCode = "index"): void {
  console.warn(`[overlay] ${config.sourceId} 資料索引來源失敗：${reason}`);
  reportLayerAssetStatus(config.id as string, { kind: "error", code, message });
  const taskId = `overlay-asset:${config.sourceId}`;
  loadingRegistry.start(taskId, `${LAYER_LABELS[config.id] ?? config.sourceId}（${message}）`);
  loadingRegistry.end(taskId, true);
}

/** 回傳實際成功的來源（used）：主來源失敗改抓備援時 used 是備援，呼叫端據此標示資訊卡與 fallback 記錄。 */
async function fetchOverlayGeojson(config: OverlayConfig, resolved: ResolvedAsset): Promise<{ data: GeoJSON.FeatureCollection; used: ResolvedAsset }> {
  try {
    return { data: await fetchResolvedGeojson(resolved), used: resolved };
  } catch (primaryError) {
    const alternate = alternateAsset(config, resolved);
    if (!alternate) throw primaryError;
    console.warn(`[overlay] ${config.sourceId} ${resolved.source === "cdn" ? "CDN 版本" : "部署時版本"}載入失敗，改抓${alternate.source === "cdn" ? " CDN 版本" : "部署時版本"}：`, primaryError);
    return { data: await fetchResolvedGeojson(alternate), used: alternate };
  }
}

/**
 * 若 config 是靜態 GeoJSON 且尚未 hydrate → fetch sourceUrl + setData。
 * dynamicData / pmtiles 配置直接 no-op（pmtiles 由 Mapbox 自動 lazy load tile，
 * dynamicData 由各自 loader 負責）。
 *
 * 設計：
 * - 主來源失敗先改抓另一邊（fetchOverlayGeojson）；兩邊都失敗才清掉 set 讓下次 toggle 可重試，
 *   並以 loadingRegistry 失敗結束（右上顯示載入失敗）
 * - 部署時版本失敗仍保留 fallback 標記：索引就緒時 refreshFallbackHydratedOverlay 會改抓 CDN
 * - URL 經 layerAssetIndex resolver：已遷移圖層走 CDN 並驗 sha256（≤5 MB）
 * - 先標記 hydrated 防同一 toggle 內重複觸發 race
 */
export async function hydrateOverlayIfNeeded(
  map: OverlayMap,
  config: OverlayConfig,
): Promise<void> {
  if (config.pmtiles || config.dynamicData) return;
  const state = hydrationOf(map);
  if (state.hydrated.has(config.sourceId)) return;
  state.hydrated.add(config.sourceId);
  const generation = (state.generation.get(config.sourceId) ?? 0) + 1;
  state.generation.set(config.sourceId, generation);
  const taskId = hydrateTaskId(map, config.sourceId);
  // 只靠索引的圖層：沒有部署檔，先等索引載完再決定來源
  const indexOnly = isIndexOnlyUrl(config.sourceUrl);
  if (indexOnly) await loadLayerAssetIndex();
  if (state.generation.get(config.sourceId) !== generation) return;
  const resolved = resolveAssetUrl(config.sourceUrl);
  if (resolved.source === "error") {
    // 不畫空圖；清掉 hydrated 讓使用者重新開關或重新整理後可重試
    state.hydrated.delete(config.sourceId);
    failIndexOnlyOverlay(config, resolved.message, resolved.reason, resolved.code);
    return;
  }
  // 索引還沒載完就先用舊網址的圖層（legacy）也記成 fallback：索引就緒後若條目 legacy_url 對得上就改抓 CDN
  if (resolved.source === "fallback" || (resolved.source === "legacy" && !isLayerAssetIndexReady())) state.fallback.add(config.sourceId);
  else state.fallback.delete(config.sourceId);
  reportLayerAssetStatus(
    config.id as string,
    resolved.source === "fallback" ? { kind: "fallback", message: ASSET_MESSAGE.deployFallback } : null,
  );
  const baseLabel = LAYER_LABELS[config.id] ?? config.sourceId;
  // 已遷移的圖層拿不到索引時，沿用右上載入狀態條提示正在顯示部署時版本
  const labelFor = (source: ResolvedAsset["source"]) => (source === "fallback" ? `${baseLabel}（顯示部署時版本）` : baseLabel);
  if (resolved.source === "fallback") {
    console.warn(`[overlay] ${config.sourceId} 使用部署時版本：${resolved.reason}`);
  }
  loadingRegistry.start(taskId, labelFor(resolved.source));
  let failed = false;
  // 結束時的說明依實際結果：部署版沒抓到（失敗或改用 CDN）就不可再寫「顯示部署時版本」
  let finalLabel = baseLabel;
  try {
    const { data: raw, used } = await fetchOverlayGeojson(config, resolved);
    finalLabel = labelFor(used.source);
    const json = config.geojsonTransform === "centroid"
      ? polygonFeaturesToCentroids(raw)
      : config.geojsonTransform === "interior"
        ? polygonFeaturesToInteriorPoints(raw)
        : raw;
    // 已有較新的 hydrate（例如索引 ready 後改抓 CDN）→ 這份舊結果丟棄
    if (state.generation.get(config.sourceId) !== generation) return;
    // 資訊卡與 fallback 記錄以「實際成功的來源」為準：CDN 失敗／驗證失敗改用部署版時，
    // 不可再顯示索引版本與筆數（CR #1450）。fallback 記錄同步，索引再就緒時才會重試 CDN。
    if (used.source !== resolved.source) {
      if (used.source === "fallback") state.fallback.add(config.sourceId);
      else if (used.source === "cdn") state.fallback.delete(config.sourceId);
      reportLayerAssetStatus(
        config.id as string,
        used.source === "fallback" ? { kind: "fallback", message: ASSET_MESSAGE.deployFallback } : null,
      );
    }
    const src = map.getSource(config.sourceId);
    if (src && "setData" in src) {
      (src as any).setData(json);
    }
  } catch (e) {
    failed = true;
    if (indexOnly) {
      // 只靠索引的圖層讀取（含 sha／bytes 驗證）失敗：資訊卡不顯示筆數，改顯示原因
      const message = e instanceof Error ? e.message : ASSET_MESSAGE.verifyFailed;
      reportLayerAssetStatus(config.id as string, { kind: "error", code: "verify", message });
    }
    // fallback 標記不清：索引稍後就緒時仍要改抓 CDN（否則部署版失敗後圖層永遠空白）
    if (state.generation.get(config.sourceId) === generation) state.hydrated.delete(config.sourceId);
    console.warn(`[overlay] hydrate ${config.sourceId} failed:`, e);
  } finally {
    // 以失敗結束 → 右上載入狀態條顯示「載入失敗 · 圖層名」，不再靜默空圖
    loadingRegistry.end(taskId, failed, failed ? baseLabel : finalLabel);
  }
}

/** 底圖切換（style.load）後 overlay source 會被 Mapbox 重建為空 FC → 清 hydrate 記錄，
 *  讓可見的靜態 GeoJSON 圖層可重新 fetch + setData（否則切底圖後圖層變空白）。
 *  給 map 只清那張圖（另一張圖的 source 沒被重建）；不給清全部（測試用）。 */
export function resetOverlayHydration(map?: object): void {
  if (!map) {
    hydrationByMap = new WeakMap();
    return;
  }
  const state = hydrationByMap.get(map);
  state?.hydrated.clear();
  state?.fallback.clear();
}

/**
 * 資產索引就緒後呼叫：先前以部署時版本（fallback）hydrate 的靜態 GeoJSON 改抓 CDN 版本。
 * visible＝false 時只清 hydrate 記錄（下次開啟才抓新版，不為隱藏圖層下載）。
 * 回傳是否有觸發重抓／清除。
 */
export function refreshFallbackHydratedOverlay(map: OverlayMap, config: OverlayConfig, visible: boolean): boolean {
  const state = hydrationOf(map);
  if (!state.fallback.has(config.sourceId)) return false;
  state.fallback.delete(config.sourceId);
  // 索引沒有這個網址的條目（仍是舊網址）→ 不必重抓
  if (resolveAssetUrl(config.sourceUrl).source === "legacy") return false;
  state.hydrated.delete(config.sourceId);
  if (visible) void hydrateOverlayIfNeeded(map, config);
  return true;
}

/** 設定單一 overlay 可見性 */
export function setOverlayVisible(
  map: OverlayMap,
  config: OverlayConfig,
  visible: boolean,
  isDark = false,
  params?: Record<string, number>,
) {
  // 隱藏期間跳過的主題／參數更新，打開前補套（呼叫端一律傳入當下主題與參數）
  if (visible && staleThemeByMap.get(map)?.delete(config)) {
    updateOverlayTheme(map, config, isDark, params, true);
  }
  for (const spec of config.layers) {
    const id = layerId(config, spec.suffix);
    if (map.getLayer(id)) {
      const resolvedLayout = typeof spec.layout === "function"
        ? spec.layout(isDark, params)
        : spec.layout;
      const modeAllows = resolvedLayout?.visibility !== "none";
      const v = visible && modeAllows ? "visible" : "none";
      map.setLayoutProperty(id, "visibility", v);
      if (v === "visible") flushPendingPaint(map, id);
    }
  }
}

/**
 * 執行 fn 期間，Mapbox 驗證新圖層時不必每次把整份樣式序列化一遍。
 * `map.addLayer`／`addSource` 每次都先 `style.serialize()` 再驗證；開站一次加上千層就是平方級（實測主執行緒連續卡 5–8 秒）。
 * 驗證照做、壞規格照樣只少那一層：單層驗證只讀樣式的頂層欄位與該層的 source，兩者照給，只省掉其他圖層。
 * fn 必須同步；結束一定還原。期間 `map.getStyle().layers` 是空的：`addImage` 會同步觸發 `styledata`，監聽者不可在當下讀圖層清單。
 * 沒有這些內部方法的引擎（MapLibre、升版後改名）直接執行。
 */
export function withLightStyleValidation(map: OverlayMap, fn: () => void): void {
  const style = (map as { style?: any }).style;
  if (typeof style?.serialize !== "function" || typeof style.getOwnSource !== "function" || !style.stylesheet) return fn();
  const sources = new Proxy({}, { get: (_, id) => (typeof id === "string" ? style.getOwnSource(id)?.serialize() : undefined) });
  const light = { ...style.stylesheet, sources, layers: [] };
  const original = style.serialize;
  style.serialize = () => light;
  // 指回原方法，不用 delete：刪屬性會讓 V8 把整個 style 物件切到慢速模式，之後每次讀寫都變慢
  try { fn(); } finally { style.serialize = original; }
}

/** 批量新增所有 overlays + 設定初始可見性 */
export function addAllOverlays(
  map: OverlayMap,
  registry: OverlayConfig[],
  isDark: boolean,
  visibility: LayerVisibility,
  params?: Record<string, number>,
  opts?: OverlayEngineOptions,
) {
  withLightStyleValidation(map, () => {
    for (const config of registry) {
      if (opts?.deferJpHeightSources && isJpHeightManagedOverlay(config)) continue;
      addOverlay(map, config, isDark, params, opts);
      if (!isOverlayVisible(config, visibility, params)) {
        setOverlayVisible(map, config, false, isDark, params);
      }
    }
  });
}

/**
 * 晚到的 overlay（國家包載入後才插進 registry，B1 P5b）：style 已經建好，逐筆補建 source／layer，
 * 插在 registry 裡前一個已在圖上的 overlay 之後，疊放順序等同一開始就載入。已在圖上的略過（可重複呼叫）。
 */
export function addLateOverlays(
  map: OverlayMap,
  registry: readonly OverlayConfig[],
  added: readonly OverlayConfig[],
  isDark: boolean,
  visibility: LayerVisibility,
  params?: Record<string, number>,
  opts?: OverlayEngineOptions,
) {
  const addedSet = new Set(added);
  for (const config of registry) {
    if (!addedSet.has(config)) continue;
    if (opts?.deferJpHeightSources && isJpHeightManagedOverlay(config)) continue;
    if (config.layers.every((spec) => map.getLayer(layerId(config, spec.suffix)))) continue;
    addOverlay(map, config, isDark, params, { ...opts, beforeId: lateOverlayBeforeId(map, registry, config) });
    const visible = isOverlayVisible(config, visibility, params);
    if (visible) void hydrateOverlayIfNeeded(map, config);
    else setOverlayVisible(map, config, false, isDark, params);
  }
}

/** registry 前一個已在圖上的 overlay 最後一層的下一層；前面都沒有就用後面第一個已在圖上的 overlay 的第一層。 */
export function lateOverlayBeforeId(map: OverlayMap, registry: readonly OverlayConfig[], config: OverlayConfig): string | undefined {
  const order = (map.getStyle?.()?.layers ?? []).map((layer) => layer.id);
  const pos = new Map(order.map((id, i) => [id, i]));
  const placed = (c: OverlayConfig) => c.layers.map((spec) => pos.get(layerId(c, spec.suffix))).filter((i): i is number => i !== undefined);
  const at = registry.indexOf(config);
  for (let j = at - 1; j >= 0; j--) {
    const idx = placed(registry[j]!);
    if (idx.length) return order[Math.max(...idx) + 1];
  }
  for (let j = at + 1; j < registry.length; j++) {
    const idx = placed(registry[j]!);
    if (idx.length) return order[Math.min(...idx)];
  }
  return undefined;
}

/** 批量更新所有 overlay 主題 */
export function updateAllOverlayThemes(
  map: OverlayMap,
  registry: OverlayConfig[],
  isDark: boolean,
  params?: Record<string, number>,
  visibility?: LayerVisibility,
) {
  for (const config of registry) {
    const visible = visibility ? isOverlayVisible(config, visibility, params) : true;
    if (!visible) {
      // 不替隱藏圖層計算／暫存 paint；打開時由 setOverlayVisible 補套
      staleThemeOf(map).add(config);
      continue;
    }
    updateOverlayTheme(map, config, isDark, params, true);
  }
}
