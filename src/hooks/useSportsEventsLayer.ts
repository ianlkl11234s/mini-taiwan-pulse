import { useEffect, useState } from "react";
import type { Map as MapboxMap } from "mapbox-gl";
import { useMapReadyTick } from "./useMapReadyTick";
import { feedDynamicSource } from "../map/dynamicSourceFeed";
import {
  fetchSportsEvents,
  setSportsEventsSummary,
  type SportsEventsData,
  type SportsVenue,
} from "../data/sportsEventsLoader";
import { sportsActivityPredicate, sportsMainCategory, taipeiToday, type SportsActivity, type SportsEventFilter } from "../data/sportsEventTypes";

/**
 * 運動賽事場館點（公開靜態檔）。
 *
 * - 一個 session 只抓一次（module-level cache；檔案是手動更新的快照）。
 * - 依使用者篩選（類別、狀態、期間、月份）逐館重算場數 n，0 場的館不上圖；樣式（半徑依 n、大概位置空心）在 overlayRegistry。
 * - popup 要列「目前篩選下」的活動：篩過的活動清單以 JSON 字串放進 properties.acts（Mapbox 會把巢狀陣列轉字串），panel 端解析。
 * - 期間以「今天」（台北日）判斷，不接時間軸：資料是賽事行事曆，不是時序資料。
 */

export const SPORTS_EVENTS_SOURCE_ID = "sports-event-venues";

let cache: SportsEventsData | null = null;
let inflight: Promise<SportsEventsData> | null = null;

function loadOnce(): Promise<SportsEventsData> {
  if (cache) return Promise.resolve(cache);
  if (inflight) return inflight;
  const p = fetchSportsEvents()
    .then((d) => {
      cache = d;
      inflight = null;
      return d;
    })
    .catch((err: unknown) => {
      if (inflight === p) inflight = null;
      throw err;
    });
  inflight = p;
  return p;
}

export interface SportsVenueDisplay {
  fc: GeoJSON.FeatureCollection;
  venues: number;
  activities: number;
  maxN: number;
  actsByVenue: Map<string, SportsActivity[]>;
  /** 目前篩選下出現的主要類別（圖例只列有的） */
  mainCategories: Set<string>;
}

/** 依篩選重算各館場數（純函式，測試用）；活動依開始日排序 */
export function buildSportsVenueDisplay(venues: readonly SportsVenue[], filter: SportsEventFilter, today: string): SportsVenueDisplay {
  const keep = sportsActivityPredicate(filter, today);
  const features: GeoJSON.Feature[] = [];
  let activities = 0;
  let maxN = 0;
  const actsByVenue = new Map<string, SportsActivity[]>();
  const mainCategories = new Set<string>();
  for (const v of venues) {
    const acts = v.activities.filter(keep).sort((a, b) => (a.start_date ?? "").localeCompare(b.start_date ?? ""));
    if (acts.length === 0) continue;
    activities += acts.length;
    actsByVenue.set(v.venueId, acts);
    maxN = Math.max(maxN, acts.length);
    const main = sportsMainCategory(acts);
    mainCategories.add(main);
    features.push({
      type: "Feature",
      geometry: { type: "Point", coordinates: v.coordinates },
      properties: {
        venue_id: v.venueId,
        name: v.name,
        county: v.county,
        kind: v.approximate ? "approximate" : "venue",
        coord_suspect: v.coordSuspect ? 1 : 0,
        n: acts.length,
        main,
        acts: JSON.stringify(acts),
      },
    });
  }
  return { fc: { type: "FeatureCollection", features }, venues: features.length, activities, maxN, actsByVenue, mainCategories };
}

export function useSportsEventsLayer(
  mapRef: React.RefObject<MapboxMap | null>,
  visible: boolean,
  filter: SportsEventFilter,
) {
  const [data, setData] = useState<SportsEventsData | null>(cache);
  const mapTick = useMapReadyTick(mapRef, visible);
  const { categoryMask, statusMask, monthMask, period } = filter;

  useEffect(() => {
    if (!visible || data) return;
    let cancelled = false;
    loadOnce()
      .then((d) => { if (!cancelled) setData(d); })
      .catch((err: unknown) => {
        if (!cancelled) console.warn("[SportsEvents] load failed:", err);
      });
    return () => { cancelled = true; };
  }, [visible, data]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !visible || !data) return;
    const feed = feedDynamicSource(map, SPORTS_EVENTS_SOURCE_ID);
    const next = buildSportsVenueDisplay(data.venues, { categoryMask, statusMask, monthMask, period }, taipeiToday());
    feed.set(next.fc);
    setSportsEventsSummary({ meta: data.meta, venues: next.venues, activities: next.activities, maxN: next.maxN, actsByVenue: next.actsByVenue, mainCategories: next.mainCategories });
    return () => { feed.dispose(); };
  }, [mapRef, mapTick, visible, data, categoryMask, statusMask, monthMask, period]);
}
