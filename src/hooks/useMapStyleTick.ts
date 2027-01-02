import { useEffect, useState } from "react";
import type { Map as MapboxMap } from "mapbox-gl";
import { reapplyOnStyleLoad } from "../lib/styleLoadReapply";
import { useMapReadyTick } from "./useMapReadyTick";

/**
 * useMapReadyTick 再加上「換底圖」：地圖就緒時 +1，之後每次 style.load 也 +1（pulse-board #413）。
 *
 * 換底圖（setStyle）會清掉所有自建 source／layer。建層寫在 effect 裡的 hook，把這個 tick 放進 deps，
 * 換完底圖 effect 就會重跑、把圖層建回來；不必每支自己掛 style.load。用法與 useMapReadyTick 相同。
 *
 * 「資料沒變就不重畫」的 ref 要在新建 source 時清掉，否則重建出來的 source 是空的。
 */
export function useMapStyleTick(mapRef: React.RefObject<MapboxMap | null>, enabled = true): number {
  const readyTick = useMapReadyTick(mapRef, enabled);
  const [styleTick, setStyleTick] = useState(0);

  useEffect(() => {
    const map = mapRef.current;
    if (!enabled || !map) return;
    return reapplyOnStyleLoad(map, () => setStyleTick((tick) => tick + 1));
  }, [mapRef, enabled, readyTick]);

  return readyTick + styleTick;
}
