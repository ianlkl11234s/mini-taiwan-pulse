import { fetchPelyrDates, fetchPelyrTrails, setPelyrSnapshot, type PelyrSnapshot } from "../data/pelyrVesselsLoader";
import { applyPelyrRoutes, countReportedShips, createPelyrDay, mergePelyrTrails, pelyrVesselInfo, restoreUnrouted, takeUnrouted, type PelyrDay } from "../data/pelyrVesselTrails";
import { routeOverSea, stopSeaRoute } from "../data/pelyrSeaRouteClient";
import { isMissingRpc } from "../data/liveIncidentsLoader";
import { isAccessDenied } from "../lib/layerGates";
import { DEFAULT_TIME_ZONE, zonedDateKey, zonedMidnightMs } from "../lib/zonedTime";
import { pelyrTrails } from "../state/pelyrTrails";
import { requestThreeRepaint } from "../state/threeRepaintSignal";
import { timeStore } from "../state/timeStore";

/** 日本周邊船舶航跡的載入：跟著時間軸的日期載整日，還沒結束的日子定期只補新輪次。 */

/** 一天約 20 萬個船位，只留最近看過的幾天 */
const CACHE_DAYS = 3;
/** RPC 的一天＝當天前 3 小時到隔天 03:00（觀測時間可偏差 ±3 小時）；過了這個時間資料就不會再變 */
const DAY_CLOSED_MS = 27 * 3600_000;

const cache = new Map<string, { day: PelyrDay; fetchedAt: number }>();
let availableDates: string[] = [];
let generation = 0;

/** 撤權時清掉所有已載入的船位（並讓還在路上的回應失效） */
export function clearPelyrTrails(): void {
  generation += 1;
  cache.clear();
  availableDates = [];
  stopSeaRoute();
  pelyrTrails.ships = [];
  pelyrTrails.catchUp = null;
  pelyrTrails.getInfo = null;
  pelyrTrails.scene?.clearData(); // 圖層隱藏時不會重畫，場景裡的私有船位要主動清
  requestThreeRepaint();
}

function show(day: PelyrDay, catchUpFrom?: ReadonlyMap<string, number>): void {
  pelyrTrails.ships = day.ships;
  pelyrTrails.getInfo = (mmsi, time) => pelyrVesselInfo(day, mmsi, time);
  pelyrTrails.catchUp = catchUpFrom?.size ? { from: catchUpFrom, startedAt: performance.now() } : null;
  const isToday = day.date === zonedDateKey(Date.now(), DEFAULT_TIME_ZONE);
  setPelyrSnapshot({
    mode: isToday ? "today" : "history",
    date: day.date,
    total: isToday ? countReportedShips(day, Date.now() / 1000) : day.tracks.size,
    truncated: day.truncated,
    latestObservedAt: day.latestTs === null ? null : new Date(day.latestTs * 1000).toISOString(),
    availableDates,
  } satisfies PelyrSnapshot);
  requestThreeRepaint();
}

export interface PelyrTrailsCallbacks {
  /** 航跡函式可用（第一次成功載入） */
  onReady: () => void;
  /** 航跡函式還沒部署 → 呼叫端改用點圖層；本控制器停止輪詢，下次開圖層再試 */
  onMissing: () => void;
}

export function startPelyrTrails(cb: PelyrTrailsCallbacks, pollMs: number): () => void {
  const gen = generation;
  const inflight = new Set<string>();
  let stopped = false;
  let datesRequested = false;
  let current = timeStore.getDateKey();
  const alive = () => !stopped && gen === generation;

  const loadDates = async () => {
    if (datesRequested) return;
    datesRequested = true;
    try {
      const dates = await fetchPelyrDates();
      if (!alive()) return;
      availableDates = dates;
      const hit = cache.get(current);
      if (hit && hit.day.ships.length === 0) show(hit.day); // 圖例要能說出「哪幾天有資料」
    } catch (err) {
      if (alive() && !isAccessDenied(err)) console.warn("[PelyrVessels] load dates failed:", err);
    }
  };

  const refresh = async (date: string) => {
    const hit = cache.get(date);
    const closed = hit && hit.fetchedAt >= zonedMidnightMs(date, DEFAULT_TIME_ZONE) + DAY_CLOSED_MS;
    if (closed || inflight.has(date)) return;
    inflight.add(date);
    try {
      const fetchedAt = Date.now();
      const raw = await fetchPelyrTrails(date, hit?.day.cursor ?? null);
      if (!alive()) return;
      const day = hit?.day ?? createPelyrDay(date);
      const previousEnd = mergePelyrTrails(day, raw);
      // 先算好海上路線再顯示，畫面上不會閃過穿越陸地的航跡
      // day 是共用快取，游標與待算清單已更新；沒算成就放回去，下次輪詢（即使沒有新輪次）會再算
      const taken = takeUnrouted(day);
      let routed: Awaited<ReturnType<typeof routeOverSea>>;
      try {
        routed = await routeOverSea(taken);
      } catch (err) {
        restoreUnrouted(day, taken);
        throw err;
      }
      if (!routed || !alive()) restoreUnrouted(day, taken);
      if (!alive()) return;
      if (routed) applyPelyrRoutes(day, routed);
      cache.delete(date);
      cache.set(date, { day, fetchedAt });
      for (const key of cache.keys()) {
        if (cache.size <= CACHE_DAYS) break;
        if (key !== current) cache.delete(key);
      }
      cb.onReady();
      if (date === current) show(day, hit ? previousEnd : undefined);
      void loadDates();
    } catch (err) {
      if (!alive() || isAccessDenied(err)) return;
      if (isMissingRpc(err)) { stop(); cb.onMissing(); return; }
      console.warn(`[PelyrVessels] load trails ${date} failed:`, err);
      if (!hit && date === current) show(createPelyrDay(date)); // 不留著別天的船數與時間；下次輪詢會重試
    } finally {
      inflight.delete(date);
    }
  };

  const select = (date: string) => {
    current = date;
    const hit = cache.get(date);
    if (hit) show(hit.day);
    void refresh(date);
  };

  const unsubscribe = timeStore.subscribeDate(select);
  const timer = window.setInterval(() => { void refresh(current); }, pollMs);
  function stop(): void {
    stopped = true;
    unsubscribe();
    window.clearInterval(timer);
  }
  select(current);
  return stop;
}
