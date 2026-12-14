import { useEffect, useRef } from "react";
import type { Map as MapboxMap } from "mapbox-gl";
import { registerOwnerGateReset } from "../lib/ownerGateRevoke";
import { useMapReadyTick } from "./useMapReadyTick";
import {
  SUBSTATION_EHV_GLOW_LAYER_ID,
  substationEhvGlowModule,
  mountLazyCustomLayer,
} from "../map/lazyThreeLayers";
import {
  fetchOsmSubstations,
  type OsmSubstation,
} from "../data/energyLoader";

export function useSubstationEhvGlowLayer(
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
  const rowsRef = useRef<OsmSubstation[] | null>(null);

  // 撤權：host 常駐不卸載，hook 內暫存的私人資料必須清掉（否則重新授權後 `ref.current` 非空會沿用舊資料、不重抓）
  useEffect(() => registerOwnerGateReset(["substationEhvGlow"], () => {
    rowsRef.current = null;
    mapRef.current?.triggerRepaint();
  }), [mapRef, mapTick]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const tryMount = () => {
      if (map.getLayer(SUBSTATION_EHV_GLOW_LAYER_ID)) return;
      try {
        // C1b：three 模組第一次可見才載入；錨點佔住原位置
        mountLazyCustomLayer(map, SUBSTATION_EHV_GLOW_LAYER_ID, substationEhvGlowModule, (m) => m.createSubstationEhvGlowLayer({
          getIsVisible: () => visibleRef.current,
          getOpacity: () => opacityRef.current,
          getSizeMul: () => sizeMulRef.current,
          getSubstations: () => rowsRef.current,
        }), () => visibleRef.current);
      } catch (e) {
        console.log("[SubstationEhvGlow] addLayer 失敗 → idle 後重試", e);
        map.once("idle", tryMount);
      }
    };
    tryMount();
    map.on("style.load", tryMount);
    return () => {
      map.off("style.load", tryMount);
    };
  }, [mapRef, visible, mapTick]);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    fetchOsmSubstations()
      .then((rows) => {
        if (cancelled) return;
        rowsRef.current = rows;
        mapRef.current?.triggerRepaint();
      })
      .catch((err) => console.warn("[SubstationEhvGlow] fetch failed:", err));
    return () => {
      cancelled = true;
    };
  }, [visible, mapRef, mapTick]);
}
