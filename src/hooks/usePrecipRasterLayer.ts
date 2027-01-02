import { useEffect, useRef } from "react";
import type { Map as MapboxMap } from "mapbox-gl";
import { fetchPrecipLastFrameIso, fetchPrecipRasterFrames, type PrecipRasterFrame } from "../data/precipRasterLoader";
import { createCwaImageryLayer, type CwaImageryLayerHandle } from "../map/cwaImageryLayer";
import { timeStore } from "../state/timeStore";
import { PRECIP_RASTER_ERROR, resolvePrecipRasterStatus, PRECIP_RASTER_START_DATE, setPrecipRasterStatus } from "../data/precipRasterStatus";
import { reapplyOnStyleLoad } from "../lib/styleLoadReapply";
import { useMapReadyTick } from "./useMapReadyTick";

/**
 * 累積雨量柵格 — Mapbox image source + raster layer
 *
 * Timeline 聯動（migration 160 起）：
 *  - 依 timeline 日期載入該日全部 frames
 *  - subscribeThrottled 依 currentTime 選「不晚於當前時間的最近一張」
 *  - 完全沒有更早的 frame 才隱藏。不設「過舊」門檻 — IoW 來源各產品
 *    更新頻率不規律（1h 產品約每小時、24h 產品約一天一張），設門檻會
 *    把 24h 產品永遠隱藏
 *  - subscribeDate 切日重載；今天每 60 分鐘 refresh 補新 frame
 *  - 資料狀態（觀測時間／起始日前／空窗／逾時）寫進 precipRasterStatus，
 *    由圖例顯示（FB-067、COL-PRECIP-1）
 */

const SOURCE_ID = "precip-raster";
const LAYER_ID = "precip-raster-layer";
const REFRESH_MS = 60 * 60 * 1000;

function todayKey(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Taipei" });
}

/** timeline 日期 → 載入時間窗。
 *  前推 48h margin：IoW 24h 產品約一天才一張，margin 太窄會讓當日前半天
 *  找不到「不晚於當前時間」的 frame（payload 很小，多抓幾張無妨） */
function windowForDate(dateKey: string): { sinceIso: string; untilIso: string } {
  if (dateKey === todayKey()) {
    return {
      sinceIso: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
      untilIso: new Date(Date.now() + 3600 * 1000).toISOString(),
    };
  }
  const start = new Date(`${dateKey}T00:00:00+08:00`).getTime();
  return {
    sinceIso: new Date(start - 48 * 3600 * 1000).toISOString(),
    untilIso: new Date(start + 24 * 3600 * 1000).toISOString(),
  };
}

export function usePrecipRasterLayer(
  mapRef: React.RefObject<MapboxMap | null>,
  visible: boolean,
  cumulativeHours: 1 | 3 | 6 | 24,
  opacity: number,
) {
  /** map 就緒通知：mapRef 是 ref，.current 變動不觸發 re-render（見 useMapReadyTick） */
  const mapTick = useMapReadyTick(mapRef, visible);

  const handleRef = useRef<CwaImageryLayerHandle | null>(null);
  const framesRef = useRef<PrecipRasterFrame[]>([]);
  const currentIsoRef = useRef<string | null>(null);
  const opacityRef = useRef(opacity);
  opacityRef.current = opacity;

  // opacity 即時生效，不重抓資料
  useEffect(() => {
    handleRef.current?.setOpacity(opacity);
  }, [opacity]);

  useEffect(() => {
    if (!visible) {
      handleRef.current?.setVisible(false);
      currentIsoRef.current = null;
      setPrecipRasterStatus({ kind: "idle", observedAtIso: null, staleHours: null });
      return;
    }
    const map = mapRef.current;
    if (!map) return;
    // 關著的時候換過底圖：圖層已被清掉，舊 handle 不能再用
    if (!map.getLayer(LAYER_ID)) {
      handleRef.current = null;
      currentIsoRef.current = null;
    }

    let cancelled = false;
    let loadSeq = 0;
    let stylePollPending = false;
    // 最近一次載入失敗後為 true：pick（5 秒節流／style 輪詢）不可把 error 蓋成 empty／ok，直到某次載入成功
    let loadFailed = false;
    // 時間窗內沒有影格時才查：最後收到的影格時間，給圖例說明停更
    let lastFrameIso: string | null = null;
    let refreshTimer: ReturnType<typeof setInterval> | null = null;

    const revokeFrames = (frames: PrecipRasterFrame[]) => {
      for (const f of frames) URL.revokeObjectURL(f.url);
    };

    const draw = (frame: PrecipRasterFrame) => {
      if (!handleRef.current) {
        handleRef.current = createCwaImageryLayer(map, {
          sourceId: SOURCE_ID,
          layerId: LAYER_ID,
          bbox: {
            lonMin: frame.ulLng,
            lonMax: frame.brLng,
            latMin: frame.brLat,
            latMax: frame.ulLat,
          },
          initialUrl: frame.url,
          opacity: opacityRef.current,
          resampling: "nearest",
        });
      } else if (currentIsoRef.current !== frame.observedAtIso) {
        handleRef.current.setUrl(frame.url);
      }
      handleRef.current.setOpacity(opacityRef.current);
      handleRef.current.setVisible(true);
      currentIsoRef.current = frame.observedAtIso;
    };

    /** 依 currentTime 選 frame；過舊或沒有 → 隱藏 */
    const pick = (tSec: number) => {
      if (cancelled) return;
      if (!map.isStyleLoaded()) {
        if (!stylePollPending) {
          stylePollPending = true;
          setTimeout(() => {
            stylePollPending = false;
            pick(timeStore.getTime());
          }, 300);
        }
        return;
      }
      const tMs = tSec * 1000;
      let chosen: PrecipRasterFrame | null = null;
      for (const f of framesRef.current) {
        if (!loadFailed && f.observedAtMs <= tMs) chosen = f;
        else break;
      }
      if (chosen) {
        draw(chosen);
      } else {
        handleRef.current?.setVisible(false);
        currentIsoRef.current = null;
      }
      // 把「畫了哪張／為什麼沒畫」交給圖例（空窗不可畫成 0 或留舊圖）
      const frames = framesRef.current;
      setPrecipRasterStatus(resolvePrecipRasterStatus(loadFailed, {
        cumulativeHours,
        dateKey: timeStore.getDateKey(),
        todayKey: todayKey(),
        nowMs: Date.now(),
        frameCount: frames.length,
        latestFrameMs: frames.length > 0 ? frames[frames.length - 1]!.observedAtMs : null,
        chosenFrameMs: chosen?.observedAtMs ?? null,
        chosenFrameIso: chosen?.observedAtIso ?? null,
        lastFrameIso,
      }));
    };

    const load = async (dateKey: string) => {
      const seq = ++loadSeq;
      if (dateKey < PRECIP_RASTER_START_DATE) {
        // collector 還沒開始收：不打 API，清掉舊影格並明講原因
        revokeFrames(framesRef.current);
        framesRef.current = [];
        loadFailed = false;
        pick(timeStore.getTime());
        return;
      }
      const { sinceIso, untilIso } = windowForDate(dateKey);
      try {
        const frames = await fetchPrecipRasterFrames(cumulativeHours, sinceIso, untilIso);
        if (cancelled || seq !== loadSeq) {
          revokeFrames(frames);
          return;
        }
        const last = frames.length === 0 ? await fetchPrecipLastFrameIso(cumulativeHours) : null;
        if (cancelled || seq !== loadSeq) return;
        lastFrameIso = last;
        revokeFrames(framesRef.current);
        framesRef.current = frames;
        loadFailed = false;
        console.log(`[PrecipRaster] ${cumulativeHours}h @ ${dateKey}: ${frames.length} frames`);
        pick(timeStore.getTime());
      } catch (err) {
        console.warn("[PrecipRaster] fetch failed:", err);
        if (!cancelled && seq === loadSeq) {
          loadFailed = true;
          handleRef.current?.setVisible(false);
          currentIsoRef.current = null;
          setPrecipRasterStatus(PRECIP_RASTER_ERROR);
        }
      }
    };

    setPrecipRasterStatus({ kind: "loading", observedAtIso: null, staleHours: null });
    load(timeStore.getDateKey());
    const unsubDate = timeStore.subscribeDate((dk) => void load(dk));
    // frame 粒度 1h，60x 播放下 1 模擬小時 = 1 分鐘真實時間，5s 節流足夠
    const unsubTime = timeStore.subscribeThrottled(5000, pick);
    refreshTimer = setInterval(() => {
      // 即時模式：collector 每小時寫入，停在今天時定時補新 frame
      const dk = timeStore.getDateKey();
      if (dk === todayKey()) void load(dk);
    }, REFRESH_MS);

    // 換底圖會清掉自建 source／layer：丟掉舊 handle，用已載入的影格重建（不重抓）
    const offStyleLoad = reapplyOnStyleLoad(map, () => {
      handleRef.current = null;
      currentIsoRef.current = null;
      pick(timeStore.getTime());
    });

    return () => {
      cancelled = true;
      offStyleLoad();
      unsubDate();
      unsubTime();
      if (refreshTimer) clearInterval(refreshTimer);
      handleRef.current?.setVisible(false);
    };
  }, [mapRef, visible, cumulativeHours, mapTick]);

  // cleanup object URLs on full unmount
  useEffect(() => () => {
    for (const f of framesRef.current) URL.revokeObjectURL(f.url);
    framesRef.current = [];
  }, []);
}
