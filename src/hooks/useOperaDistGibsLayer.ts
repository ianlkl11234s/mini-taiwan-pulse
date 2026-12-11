/**
 * useOperaDistGibsLayer — NASA OPERA DIST 植被擾動（GIBS XYZ raster，瀏覽器直連上游；站主限定實驗）。
 *
 * - annual：年度總表，日期由年份選單決定（YYYY-01-01），不訂閱時間。
 * - alert：逐日警報，日期＝時間軸台北日期；只在日期變了才 setTiles（clock.subscribeDate），時間不進 deps（development-rules §8）。
 *   超出範圍、缺日、還沒發布 → 隱藏＋狀態 uncovered（圖例寫「這天沒有資料」），不打會 404 的請求。
 * - 去背：raster-color 把「無擾動」深灰變透明、其餘照官方色（operaDistRasterColor）；nearest＋宣告 512px 避免交界混色。
 * - 插在第一個 symbol 圖層下方，底圖標籤疊在上面。
 */

import { useEffect, useRef } from "react";
import type { ExpressionSpecification, Map as MapboxMap, RasterLayerSpecification, RasterTileSource } from "mapbox-gl";
import {
  OPERA_DIST_ALERT_STATUS_KEY, OPERA_DIST_COLOR_MIX, OPERA_DIST_COLOR_RANGE, OPERA_DIST_GIBS_ATTRIBUTION, OPERA_DIST_GIBS_MAX_ZOOM, OPERA_DIST_GIBS_TILE_SIZE,
  operaDistAlertAvailability, operaDistAnnualYear, operaDistGibsTileUrl, operaDistRasterColor, type OperaDistGibsKind,
} from "../data/operaDistTypes";
import { setJmaImageryStatus } from "../data/jmaImageryLoader";
import { useSideClock } from "../state/sideClock";
import { keepLoadingUntilMapIdle } from "../lib/loadingRegistry";
import { zonedDateKey, DEFAULT_TIME_ZONE } from "../lib/zonedTime";
import { registerOwnerGateReset } from "../lib/ownerGateRevoke";
import { useMapReadyTick } from "./useMapReadyTick";

const IDS: Record<OperaDistGibsKind, { source: string; layer: string; loading: string }> = {
  annual: { source: "opera-dist-annual-src", layer: "opera-dist-annual-layer", loading: "年度植被擾動 載入中" },
  alert: { source: "opera-dist-alert-src", layer: "opera-dist-alert-layer", loading: "每日植被擾動警報 載入中" },
};
export const OPERA_DIST_ANNUAL_LAYER_ID = IDS.annual.layer;
export const OPERA_DIST_ALERT_LAYER_ID = IDS.alert.layer;

const RASTER_COLOR = operaDistRasterColor() as ExpressionSpecification;

interface Options {
  mapRef: React.RefObject<MapboxMap | null>;
  kind: OperaDistGibsKind;
  visible: boolean;
  opacity: number;
  /** annual 的年份選單索引（alert 不用） */
  yearIdx?: number;
}

function firstSymbolLayerId(map: MapboxMap): string | undefined {
  try { return map.getStyle()?.layers?.find((layer) => layer.type === "symbol")?.id; } catch { return undefined; }
}

export function useOperaDistGibsLayer({ mapRef, kind, visible, opacity, yearIdx }: Options) {
  const clock = useSideClock();
  const mapTick = useMapReadyTick(mapRef);
  const currentUrlRef = useRef<string | null>(null);
  const mapInstRef = useRef<MapboxMap | null>(null);
  const opacityRef = useRef(opacity);
  opacityRef.current = opacity;
  const ids = IDS[kind];

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    mapInstRef.current = map;

    const hide = () => {
      if (map.getLayer(ids.layer)) map.setLayoutProperty(ids.layer, "visibility", "none");
    };

    const run = (dateKey: string) => {
      if (!visible) {
        hide();
        if (kind === "alert") setJmaImageryStatus(OPERA_DIST_ALERT_STATUS_KEY, { state: "idle", validTimeIso: null });
        return;
      }
      let date: string;
      if (kind === "annual") {
        date = `${operaDistAnnualYear(yearIdx)}-01-01`;
      } else {
        date = dateKey;
        const availability = operaDistAlertAvailability(date, zonedDateKey(Date.now(), DEFAULT_TIME_ZONE));
        if (availability !== "ok") {
          hide();
          setJmaImageryStatus(OPERA_DIST_ALERT_STATUS_KEY, { state: "uncovered", validTimeIso: date, reason: availability });
          return;
        }
      }
      const url = operaDistGibsTileUrl(kind, date);
      const src = map.getSource(ids.source) as RasterTileSource | undefined;
      if (!src) {
        map.addSource(ids.source, {
          type: "raster", tiles: [url], tileSize: OPERA_DIST_GIBS_TILE_SIZE, minzoom: 0, maxzoom: OPERA_DIST_GIBS_MAX_ZOOM,
          attribution: OPERA_DIST_GIBS_ATTRIBUTION,
        });
        currentUrlRef.current = url;
        keepLoadingUntilMapIdle(map, `${ids.source}:render`, ids.loading, ids.source, 8000);
      } else if (currentUrlRef.current !== url) {
        src.setTiles([url]);
        currentUrlRef.current = url;
        keepLoadingUntilMapIdle(map, `${ids.source}:render`, ids.loading, ids.source, 8000);
      }
      if (!map.getLayer(ids.layer)) {
        map.addLayer({
          id: ids.layer, type: "raster", source: ids.source,
          paint: {
            "raster-opacity": opacityRef.current,
            // 類別色調色盤：nearest，不可內插（交界會混出別類的值）
            "raster-resampling": "nearest",
            "raster-fade-duration": 0,
            "raster-color": RASTER_COLOR,
            "raster-color-mix": [...OPERA_DIST_COLOR_MIX],
            "raster-color-range": [...OPERA_DIST_COLOR_RANGE],
          },
        } as RasterLayerSpecification, firstSymbolLayerId(map));
      }
      map.setLayoutProperty(ids.layer, "visibility", "visible");
      if (kind === "alert") setJmaImageryStatus(OPERA_DIST_ALERT_STATUS_KEY, { state: "shown", validTimeIso: date });
    };

    let disposed = false;
    let retryPending = false;
    const retry = () => { retryPending = false; if (!disposed) safeRun(clock.getDateKey()); };
    const safeRun = (dateKey: string) => {
      try { run(dateKey); } catch {
        if (!disposed && !retryPending) { retryPending = true; map.once("idle", retry); }
      }
    };
    const onStyleLoad = () => { currentUrlRef.current = null; safeRun(clock.getDateKey()); };

    safeRun(clock.getDateKey());
    const unsubDate = visible && kind === "alert" ? clock.subscribeDate(safeRun) : null;
    map.on("style.load", onStyleLoad);
    return () => {
      disposed = true;
      unsubDate?.();
      map.off("style.load", onStyleLoad);
      if (retryPending) map.off("idle", retry);
    };
  }, [mapRef, kind, ids, visible, yearIdx, mapTick, clock]);

  useEffect(() => {
    const map = mapRef.current;
    if (!visible || !map) return;
    try { if (map.getLayer(ids.layer)) map.setPaintProperty(ids.layer, "raster-opacity", opacity); } catch { /* style 轉換中 */ }
  }, [mapRef, ids, opacity, visible, mapTick]);

  // 撤權（登出／失去權限）：host 常駐不卸載，unmount cleanup 不會跑；source 與已快取的影像必須在這裡移除。
  // 重新授權後 run() 發現沒有 source 會重建（currentUrlRef 已歸零）。
  useEffect(() => registerOwnerGateReset([kind === "annual" ? "operaDistAnnual" : "operaDistAlert"], () => {
    const map = mapRef.current;
    try {
      if (map?.getLayer(ids.layer)) map.removeLayer(ids.layer);
      if (map?.getSource(ids.source)) map.removeSource(ids.source);
    } catch { /* map 可能已銷毀 */ }
    currentUrlRef.current = null;
    if (kind === "alert") setJmaImageryStatus(OPERA_DIST_ALERT_STATUS_KEY, { state: "idle", validTimeIso: null });
  }), [mapRef, ids, kind, mapTick]);

  useEffect(() => () => {
    const map = mapInstRef.current;
    try {
      if (map?.getLayer(ids.layer)) map.removeLayer(ids.layer);
      if (map?.getSource(ids.source)) map.removeSource(ids.source);
    } catch { /* map 可能已銷毀 */ }
    currentUrlRef.current = null;
    if (kind === "alert") setJmaImageryStatus(OPERA_DIST_ALERT_STATUS_KEY, { state: "idle", validTimeIso: null });
  }, [ids, kind]);
}
