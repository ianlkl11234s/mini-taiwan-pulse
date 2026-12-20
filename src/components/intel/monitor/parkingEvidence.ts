import { useCallback, useMemo } from "react";
import {
  fetchParkingDates,
  fetchParkingLotsDay,
  fetchParkingSegmentsFC,
  parkingSlotIndexAt,
  rateFromChar,
  type ParkingDateInfo,
  type ParkingDayData,
} from "../../../data/parkingLoader";
import { useMonitorResource } from "../../../hooks/useMonitorResource";
import { cachedOnce } from "../../../lib/loaderCache";
import type { EvidenceRow } from "./topicEvidence";

const DAY = 86_400_000;
const EMPTY_DATES: ParkingDateInfo[] = [];
const EMPTY_DAY: ParkingDayData = {
  date: "",
  fc: { type: "FeatureCollection", features: [] },
  timelines: [],
  lastPopulatedSlot: 0,
};
const EMPTY_CURRENT: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };
const loadDates = cachedOnce(fetchParkingDates, 10 * 60_000);
type ParkingProperties = {
  car_park_uid?: string;
  city?: string;
  total_spaces?: number | null;
  availability_rate?: number | null;
};
type CapacitySample = { rate: number; spaces: number };

const taipeiDay = (ms: number) => new Date(ms + 8 * 60 * 60_000).toISOString().slice(0, 10);
const time = (ms: number) => new Date(ms + 8 * 60 * 60_000).toISOString().slice(11, 16);
const percent = (value: number) => Math.round(value * 100);

function daySamples(data: ParkingDayData, slot: number) {
  const samples = new Map<string, CapacitySample>();
  data.fc.features.forEach((feature, index) => {
    const properties = (feature.properties ?? {}) as ParkingProperties;
    const id = properties.car_park_uid;
    const spaces = properties.total_spaces;
    const rate = rateFromChar(data.timelines[index]?.[slot]);
    if (id && Number.isFinite(spaces) && spaces! > 0 && rate !== null)
      samples.set(id, { rate, spaces: spaces! });
  });
  return samples;
}

/** 同一場、同一 15 分鐘槽；容量不同或缺空位率者不比較。 */
export function parkingDayEvidence(
  current: ParkingDayData,
  previous: ParkingDayData,
  now: number,
): EvidenceRow | null {
  const slot = Math.min(
    parkingSlotIndexAt(now / 1000),
    current.lastPopulatedSlot,
    previous.lastPopulatedSlot,
  );
  if (parkingSlotIndexAt(now / 1000) - slot > 2) return null;
  const currentSamples = daySamples(current, slot);
  const previousSamples = daySamples(previous, slot);
  let spaces = 0;
  let currentAvailable = 0;
  let previousAvailable = 0;
  let places = 0;
  for (const [id, currentSample] of currentSamples) {
    const previousSample = previousSamples.get(id);
    if (!previousSample || previousSample.spaces !== currentSample.spaces) continue;
    spaces += currentSample.spaces;
    currentAvailable += currentSample.rate * currentSample.spaces;
    previousAvailable += previousSample.rate * previousSample.spaces;
    places++;
  }
  if (!places || !spaces) return null;
  const currentRate = currentAvailable / spaces;
  const previousRate = previousAvailable / spaces;
  const delta = Math.round((currentRate - previousRate) * 100);
  return {
    label: "路外停車空位",
    value: `約 ${percent(currentRate)}%`,
    flag: currentRate < previousRate && previousRate - currentRate >= 0.15,
    detail: `${current.date.slice(5)} ${time(Date.parse(`${current.date}T00:00:00+08:00`) + slot * 15 * 60_000)} ${percent(currentRate)}%，較 ${previous.date.slice(5)} 同時段${delta > 0 ? "多" : delta < 0 ? "少" : "持平"}${delta ? ` ${Math.abs(delta)} 個百分點` : ""}（同場 ${places} 場、穩定容量 ${spaces.toLocaleString("zh-TW")} 格；空位率依十級估算）`,
  };
}

function latestCityEvidence(current: GeoJSON.FeatureCollection): EvidenceRow | null {
  const cities = new Map<string, { spaces: number; available: number; places: number }>();
  for (const feature of current.features) {
    const properties = (feature.properties ?? {}) as ParkingProperties;
    const city = properties.city,
      spaces = properties.total_spaces,
      rate = properties.availability_rate;
    if (!city || !Number.isFinite(spaces) || spaces! <= 0 || !Number.isFinite(rate) || rate! < 0 || rate! > 1)
      continue;
    const value = cities.get(city) ?? { spaces: 0, available: 0, places: 0 };
    value.spaces += spaces!;
    value.available += rate! * spaces!;
    value.places++;
    cities.set(city, value);
  }
  const rows = [...cities]
    .map(([city, value]) => ({ ...value, city, rate: value.available / value.spaces }))
    .sort((a, b) => b.rate - a.rate);
  const high = rows[0],
    low = rows[rows.length - 1];
  if (!high || !low) return null;
  return {
    label: "路邊停車現況",
    value: `${percent(high.rate)}%`,
    detail: `目前快照（缺觀測時間）· ${high.city} ${high.places} 段、${high.spaces.toLocaleString("zh-TW")} 格；最低為 ${low.city} ${percent(low.rate)}%（僅有回報空位率城市，非跨期比較）`,
  };
}

/** 停車資料僅在有可用日與同一週前日都存在時，才做同場跨期比較。 */
export function useParkingEvidence(open: boolean, now: number): EvidenceRow[] {
  const today = taipeiDay(now),
    lastWeek = taipeiDay(now - 7 * DAY);
  const datesQuery = useMonitorResource({
    open,
    queryKey: "parking-evidence:dates",
    intervalMs: 10 * 60_000,
    emptyData: EMPTY_DATES,
    load: loadDates,
  });
  const available = datesQuery.data;
  const hasToday = available.some((row) => row.day === today && row.entities > 0);
  const hasLastWeek = available.some((row) => row.day === lastWeek && row.entities > 0);
  const loadToday = useCallback(() => fetchParkingLotsDay(today), [today]);
  const loadLastWeek = useCallback(() => fetchParkingLotsDay(lastWeek), [lastWeek]);
  const todayQuery = useMonitorResource({
    open: open && hasToday && hasLastWeek,
    queryKey: `parking-evidence:lots:${today}`,
    intervalMs: 10 * 60_000,
    emptyData: EMPTY_DAY,
    load: loadToday,
  });
  const lastWeekQuery = useMonitorResource({
    open: open && hasToday && hasLastWeek,
    queryKey: `parking-evidence:lots:${lastWeek}`,
    intervalMs: 10 * 60_000,
    emptyData: EMPTY_DAY,
    load: loadLastWeek,
  });
  const comparison = useMemo(
    () =>
      datesQuery.status === "ready" && todayQuery.status === "ready" && lastWeekQuery.status === "ready"
        ? parkingDayEvidence(todayQuery.data, lastWeekQuery.data, now)
        : null,
    [datesQuery.status, todayQuery.status, todayQuery.data, lastWeekQuery.status, lastWeekQuery.data, now],
  );
  const needsLatest =
    datesQuery.status === "ready" &&
    (!hasToday ||
      !hasLastWeek ||
      (todayQuery.status === "ready" && lastWeekQuery.status === "ready" && !comparison));
  const currentQuery = useMonitorResource({
    open: open && needsLatest,
    queryKey: "parking-evidence:segments-current",
    intervalMs: 5 * 60_000,
    emptyData: EMPTY_CURRENT,
    load: fetchParkingSegmentsFC,
  });
  return useMemo(() => {
    if (!open) return [];
    if (comparison) return [comparison];
    const gap: EvidenceRow = {
      label: "停車跨期",
      value: "—",
      detail:
        datesQuery.status === "ready"
          ? `需 ${today} 與 ${lastWeek} 的路外日資料；目前可用 ${available.length} 日，無法做同場同時段比較`
          : "停車可用日資料尚未取得",
    };
    const latest = currentQuery.status === "ready" ? latestCityEvidence(currentQuery.data) : null;
    return latest ? [gap, latest] : [gap];
  }, [
    open,
    comparison,
    datesQuery.status,
    today,
    lastWeek,
    available.length,
    currentQuery.status,
    currentQuery.data,
  ]);
}
