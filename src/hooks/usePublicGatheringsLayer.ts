import { useEffect, useRef, useState } from "react";
import type { Map as MapboxMap } from "mapbox-gl";
import { useMapReadyTick } from "./useMapReadyTick";
import { feedDynamicSource } from "../map/dynamicSourceFeed";
import { wallClock } from "../state/timeStore";
import { localeStore } from "../state/localeStore";
import { showTransientNotice } from "../components/TransientNotice";
import {
  PUBLIC_GATHERINGS_POLL_MS,
  PUBLIC_GATHERINGS_STALE_MS,
  fetchPublicGatherings,
  setGatheringsSummary,
  type GatheringPlace,
  type GatheringsData,
} from "../data/publicGatheringsLoader";
import {
  gatheringMainCategory,
  gatheringPredicate,
  isGatheringStopped,
  type GatheringEvent,
  type GatheringFilter,
} from "../data/publicGatheringTypes";
import { taipeiToday } from "../data/sportsEventTypes";

/**
 * 集會與活動（R2 每日快照）。
 *
 * - 開著時抓一次並每 60 分鐘重抓；不接時間軸（是「接下來」的活動清單）。
 * - 依篩選逐地點重算場數 n；沒有符合場次的地點不上圖。取消／延期保留在清單，但不計入 n 與主要類別。
 * - 「今天」跨日與資料是否過期每 10 分鐘用牆鐘重算。
 * - 讀不到：沒有舊資料 → 圖例寫無法判斷並跳提示；有舊資料 → 沿用並標示更新失敗。
 */

export const PUBLIC_GATHERINGS_SOURCE_ID = "public-gatherings";

let cache: GatheringsData | null = null;

export interface GatheringsDisplay {
  fc: GeoJSON.FeatureCollection;
  places: number;
  events: number;
  stopped: number;
  maxN: number;
  eventsByPlace: Map<string, GatheringEvent[]>;
  mainCategories: Set<string>;
}

/** 依篩選重算各地點（純函式，測試用）；活動依開始日排序 */
export function buildGatheringsDisplay(places: readonly GatheringPlace[], filter: GatheringFilter, today: string): GatheringsDisplay {
  const keep = gatheringPredicate(filter, today);
  const features: GeoJSON.Feature[] = [];
  const eventsByPlace = new Map<string, GatheringEvent[]>();
  const mainCategories = new Set<string>();
  let activePlaces = 0;
  let events = 0;
  let stopped = 0;
  let maxN = 0;
  for (const p of places) {
    const list = p.events.filter(keep).sort((a, b) => (a.start ?? "").localeCompare(b.start ?? ""));
    if (list.length === 0) continue;
    const n = list.filter((e) => !isGatheringStopped(e)).length;
    stopped += list.length - n;
    events += n;
    if (n > 0) activePlaces += 1;
    maxN = Math.max(maxN, n);
    const main = gatheringMainCategory(list);
    mainCategories.add(main);
    eventsByPlace.set(p.id, list);
    features.push({
      type: "Feature",
      geometry: { type: "Point", coordinates: p.coordinates },
      properties: { id: p.id, place: p.place, county: p.county, town: p.town, n, main, events: JSON.stringify(list) },
    });
  }
  return { fc: { type: "FeatureCollection", features }, places: activePlaces, events, stopped, maxN, eventsByPlace, mainCategories };
}

export function usePublicGatheringsLayer(mapRef: React.RefObject<MapboxMap | null>, visible: boolean, filter: GatheringFilter) {
  const [data, setData] = useState<GatheringsData | null>(cache);
  const [failed, setFailed] = useState(false);
  const [nowTick, setNowTick] = useState(0);
  const mapTick = useMapReadyTick(mapRef, visible);
  const { categoryMask, period, trafficOnly } = filter;
  const notifiedRef = useRef(false);

  useEffect(() => {
    if (!visible) { notifiedRef.current = false; return; }
    let cancelled = false;
    const load = () => {
      fetchPublicGatherings()
        .then((d) => {
          if (cancelled) return;
          cache = d;
          setData(d);
          setFailed(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          console.warn("[PublicGatherings] load failed:", err);
          setFailed(true);
          if (cache || notifiedRef.current) return;
          notifiedRef.current = true;
          void localeStore.need(["legend.publicGathering"]).then(() => {
            if (!cancelled) showTransientNotice(localeStore.getSnapshot().t("legend.publicGathering.loadFailed"));
          });
        });
    };
    load();
    const id = window.setInterval(load, PUBLIC_GATHERINGS_POLL_MS);
    return () => { cancelled = true; window.clearInterval(id); };
  }, [visible]);

  useEffect(() => (visible ? wallClock.subscribeWallClock(10 * 60_000, () => setNowTick((n) => n + 1)) : undefined), [visible]);

  useEffect(() => {
    if (!visible) return;
    if (!data) {
      setGatheringsSummary(failed ? { state: "error" } : null);
      return;
    }
    const map = mapRef.current;
    if (!map) return;
    const feed = feedDynamicSource(map, PUBLIC_GATHERINGS_SOURCE_ID);
    const now = wallClock.getWallNow();
    const next = buildGatheringsDisplay(data.places, { categoryMask, period, trafficOnly }, taipeiToday(new Date(now)));
    feed.set(next.fc);
    const age = data.meta.generatedAt ? now - Date.parse(data.meta.generatedAt) : NaN;
    setGatheringsSummary({
      state: "ok",
      meta: data.meta,
      // 沒有資料時間也當過期，不假裝是新的
      stale: !(age <= PUBLIC_GATHERINGS_STALE_MS),
      refreshFailed: failed,
      places: next.places,
      events: next.events,
      stopped: next.stopped,
      maxN: next.maxN,
      eventsByPlace: next.eventsByPlace,
      mainCategories: next.mainCategories,
    });
    return () => { feed.dispose(); };
  }, [mapRef, mapTick, visible, data, failed, nowTick, categoryMask, period, trafficOnly]);
}
