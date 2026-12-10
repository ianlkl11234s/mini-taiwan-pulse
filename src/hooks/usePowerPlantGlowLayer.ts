import { useEffect, useRef } from "react";
import type { Map as MapboxMap } from "mapbox-gl";
import { registerOwnerGateReset } from "../lib/ownerGateRevoke";
import { useMapReadyTick } from "./useMapReadyTick";
import {
  POWER_PLANT_GLOW_LAYER_ID,
  powerPlantGlowModule,
  mountLazyCustomLayer,
} from "../map/lazyThreeLayers";
import {
  fetchFacPrimary,
  type FacilityPoint,
} from "../data/energyLoader";

/**
 * 發電廠 Bloom 測試 layer — 純視覺實驗，共用 fetchFacPrimary SSOT 資料。
 *
 * 只讀「運轉中」（status == null）電廠，不隨 timeline 變（跟主要圖層一致）。
 * pulse 在 shader 內走 uTime，React 這邊只要餵資料 + toggle。
 *
 * ⚠️ Style toggle race：走 try/catch + idle retry（見 pitfall
 * .claude/pitfalls/2026-04-22-mapbox-load-once-fired.md）
 */
export function usePowerPlantGlowLayer(
  mapRef: React.RefObject<MapboxMap | null>,
  visible: boolean,
  opacity: number,
  sizeMul: number,
) {
  /** map 就緒通知：mapRef 是 ref，.current 變動不觸發 re-render（見 useMapReadyTick） */
  const mapTick = useMapReadyTick(mapRef, visible);

  const visibleRef = useRef(visible);
  visibleRef.current = visible;
  const opacityRef = useRef(opacity);
  opacityRef.current = opacity;
  const sizeMulRef = useRef(sizeMul);
  sizeMulRef.current = sizeMul;
  const plantsRef = useRef<FacilityPoint[] | null>(null);

  // 撤權：host 常駐不卸載，hook 內暫存的私人資料必須清掉（否則重新授權後 `ref.current` 非空會沿用舊資料、不重抓）
  useEffect(() => registerOwnerGateReset(["powerPlantGlow"], () => {
    plantsRef.current = null;
    mapRef.current?.triggerRepaint();
  }), [mapRef, mapTick]);

  // Mount custom layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const tryMount = () => {
      if (map.getLayer(POWER_PLANT_GLOW_LAYER_ID)) return;
      try {
        // C1b：three 模組第一次可見才載入；錨點佔住原位置
        mountLazyCustomLayer(map, POWER_PLANT_GLOW_LAYER_ID, powerPlantGlowModule, (m) => m.createPowerPlantGlowLayer({
          getIsVisible: () => visibleRef.current,
          getOpacity: () => opacityRef.current,
          getSizeMul: () => sizeMulRef.current,
          getPlants: () => plantsRef.current,
        }), () => visibleRef.current);
      } catch (e) {
        console.log("[PowerPlantGlow] addLayer 失敗 → idle 後重試", e);
        map.once("idle", tryMount);
      }
    };

    tryMount();
    map.on("style.load", tryMount);
    return () => {
      map.off("style.load", tryMount);
    };
  }, [mapRef, visible, mapTick]);

  // Fetch plants once when toggled on (5 min cache in loader)
  useEffect(() => {
    if (!visible) return;
    let cancelled = false;

    fetchFacPrimary()
      .then((rows) => {
        if (cancelled) return;
        plantsRef.current = rows;
        mapRef.current?.triggerRepaint();
        console.log(`[PowerPlantGlow] fetched ${rows.length} plants`);
      })
      .catch((err) => console.warn("[PowerPlantGlow] fetch failed:", err));

    // fetchFacPrimary 自帶 cache（60 min），不用手動 poll
    return () => {
      cancelled = true;
    };
  }, [visible, mapRef, mapTick]);
}
