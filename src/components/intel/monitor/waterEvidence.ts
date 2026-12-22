import type { RainGaugeLatestRow } from "../../../data/rainGaugeLoader";
import type { FloodSensorRow } from "../../../data/floodSensorLoader";
import type { RoadEvent } from "../../../data/roadEventsLoader";
import type { ReservoirDayRow, ReservoirStatus } from "../../../data/reservoirStatusLoader";
import type { RiverLevelDayRow } from "../../../data/riverLevelLoader";
import { recentRoads, blocked } from "./topicEvidence";

type XY = { lat: number; lng: number };
export type River = Omit<RiverLevelDayRow, "bucket_at">;
export type Drought = {
  region_name: string;
  alert_label: string | null;
  alert_level?: string | null;
  published_date: string | null;
  fetched_at: string;
};
export type BasinGeo = GeoJSON.FeatureCollection<
  GeoJSON.MultiPolygon | GeoJSON.Polygon,
  { basin_no: string; basin_name: string }
>;
type Edge = [number, number, number, number];
const validPoint = (p: Partial<XY>) =>
  Number.isFinite(p.lat) &&
  Number.isFinite(p.lng) &&
  p.lat! > 18 &&
  p.lat! < 28 &&
  p.lng! > 115 &&
  p.lng! < 125;
// Group edges into latitude bands once. Even-odd crossings include island polygons and exclude holes.
export function basinIndex(fc: BasinGeo) {
  const band = (lat: number) => Math.floor(lat * 50);
  const polygons = fc.features.flatMap((f) => {
    const { basin_no: id, basin_name: name } = f.properties;
    if (!id || !name || !f.geometry) return [];
    return (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates).map(
      (rings) => {
        let west = Infinity,
          east = -Infinity;
        const buckets = new Map<number, Edge[]>();
        for (const ring of rings)
          for (let i = 1; i < ring.length; i++) {
            const a = ring[i - 1]!,
              b = ring[i]!,
              x = a[0]!,
              y = a[1]!,
              u = b[0]!,
              v = b[1]!;
            if (![x, y, u, v].every(Number.isFinite) || y === v) continue;
            west = Math.min(west, x, u);
            east = Math.max(east, x, u);
            const edge: Edge = [x, y, u, v];
            for (let k = band(Math.min(y, v)); k <= band(Math.max(y, v)); k++) {
              if (!buckets.has(k)) buckets.set(k, []);
              buckets.get(k)!.push(edge);
            }
          }
        return { id, name, west, east, buckets };
      },
    );
  });
  const cache = new Map<string, { id: string; name: string } | null>();
  return ({ lat, lng }: XY) => {
    if (!validPoint({ lat, lng })) return null;
    const key = lat + "," + lng;
    if (cache.has(key)) return cache.get(key)!;
    let found = null;
    for (const p of polygons) {
      if (lng < p.west || lng > p.east) continue;
      let inside = false;
      for (const [x, y, u, v] of p.buckets.get(band(lat)) ?? []) {
        if (y > lat !== v > lat && lng < x + ((u - x) * (lat - y)) / (v - y)) inside = !inside;
      }
      if (inside) {
        if (found && found.id !== p.id) {
          found = null;
          break;
        }
        found = { id: p.id, name: p.name };
      }
    }
    if (cache.size < 10000) cache.set(key, found);
    return found;
  };
}
const hour = 3600000;
const fresh = (ts: string | null, now: number, hours: number) => {
  const t = Date.parse(ts ?? "");
  return t <= now && now - t <= hours * hour;
};
const validRatio = (n: number | null | undefined) => n != null && Number.isFinite(n) && n >= 0;
/** storageChange 找 snapshot_at − 168h ± 1h 的同庫讀值；回傳這些目標落在哪幾個臺灣日（去重、有上限） */
export function weekHistoryDates(current: ReservoirStatus[], now: number) {
  const days = new Set<string>();
  for (const r of current) {
    if (!fresh(r.snapshot_at, now, 24) || !validRatio(r.storage_ratio_pct)) continue;
    const target = Date.parse(r.snapshot_at!) - 168 * hour;
    for (const t of [target - hour, target, target + hour])
      days.add(new Date(t + 8 * hour).toISOString().slice(0, 10));
  }
  return [...days].sort().slice(0, 4);
}
/** 水情燈號為事件驅動：公告未變就不重寫，fetched_at 會停在舊日期。不因擷取時間舊而丟棄，只保留時間供標示 */
export function currentNotices(rows: Drought[], now: number) {
  const shown = rows.filter((r) => {
    const t = Date.parse(r.fetched_at);
    return Number.isFinite(t) && t <= now;
  });
  const newest = shown.reduce((m, r) => Math.max(m, Date.parse(r.fetched_at)), -Infinity);
  return { shown, newest: shown.length ? newest : null, aged: shown.length > 0 && now - newest > 48 * hour };
}
export function storageChange(current: ReservoirStatus[], week: ReservoirDayRow[], now: number) {
  return current
    .filter(
      (r) =>
        fresh(r.snapshot_at, now, 24) &&
        r.storage_ratio_pct != null &&
        Number.isFinite(r.storage_ratio_pct) &&
        r.storage_ratio_pct >= 0,
    )
    .map((r) => {
      const target = Date.parse(r.snapshot_at!) - 168 * hour;
      const match = week
        .filter(
          (w) =>
            w.reservoir_id === r.reservoir_id &&
            w.storage_ratio_pct != null &&
            Number.isFinite(w.storage_ratio_pct) &&
            w.storage_ratio_pct >= 0 &&
            Math.abs(Date.parse(w.snapshot_at) - target) <= hour,
        )
        .sort(
          (a, b) =>
            Math.abs(Date.parse(a.snapshot_at) - target) - Math.abs(Date.parse(b.snapshot_at) - target),
        )[0];
      return {
        ...r,
        ratio: r.storage_ratio_pct!,
        previous: match?.storage_ratio_pct ?? null,
        delta: match ? Math.round((r.storage_ratio_pct! - match.storage_ratio_pct!) * 10) / 10 : null,
      };
    })
    .sort((a, b) => a.ratio - b.ratio);
}
export function riverChanges(latest: River[], past: RiverLevelDayRow[], now: number) {
  const stations = new Map<string, RiverLevelDayRow[]>();
  for (const r of past) {
    if (r.check_result === 0 || !Number.isFinite(r.water_level_m)) continue;
    if (!stations.has(r.station_id)) stations.set(r.station_id, []);
    stations.get(r.station_id)!.push(r);
  }
  return latest
    .filter((r) => r.check_result !== 0 && Number.isFinite(r.water_level_m) && fresh(r.observed_at, now, 0.5))
    .map((r) => {
      const t = Date.parse(r.observed_at);
      const rows = stations.get(r.station_id) ?? [];
      const target = t - 3 * hour;
      const prior = rows
        .filter((p) => Math.abs(Date.parse(p.observed_at) - target) <= hour * 0.55)
        .sort(
          (a, b) =>
            Math.abs(Date.parse(a.observed_at) - target) - Math.abs(Date.parse(b.observed_at) - target),
        )[0];
      return {
        ...r,
        prior: prior?.observed_at,
        delta: prior ? Math.round((r.water_level_m! - prior.water_level_m!) * 100) : null,
      };
    })
    .sort((a, b) => (b.delta ?? -Infinity) - (a.delta ?? -Infinity));
}
export interface Basin {
  id: string;
  name: string;
  rain: (RainGaugeLatestRow & XY)[];
  water: (FloodSensorRow & { cm: number })[];
  rivers: ReturnType<typeof riverChanges>;
  reservoirs: ReturnType<typeof storageChange>;
  closures: (XY & { event: RoadEvent })[];
}
const distance = (a: XY, b: XY) =>
  Math.hypot((a.lat - b.lat) * 111, (a.lng - b.lng) * 111 * Math.cos((a.lat * Math.PI) / 180));
export function groupWater(
  find: ReturnType<typeof basinIndex>,
  rain: RainGaugeLatestRow[],
  water: FloodSensorRow[],
  roads: RoadEvent[],
  rivers: Basin["rivers"],
  reservoirs: Basin["reservoirs"],
  now: number,
) {
  const groups = new Map<string, Basin>();
  const counts = { outside: 0, total: 0 };
  const get = (p: XY) => {
    counts.total++;
    const match = find(p);
    if (!match) {
      counts.outside++;
      return;
    }
    if (!groups.has(match.id))
      groups.set(match.id, { ...match, rain: [], water: [], rivers: [], reservoirs: [], closures: [] });
    return groups.get(match.id)!;
  };
  for (const r of rain)
    if (
      fresh(r.observed_at, now, 0.5) &&
      r.precipitation_1hr != null &&
      Number.isFinite(r.precipitation_1hr) &&
      r.precipitation_1hr >= 0 &&
      r.lat != null &&
      r.lng != null
    ) {
      const p = { ...r, lat: r.lat, lng: r.lng };
      get(p)?.rain.push(p);
    }
  for (const s of water)
    if (
      fresh(s.observed_at, now, 0.5) &&
      s.value != null &&
      Number.isFinite(s.value) &&
      s.value >= 0 &&
      (s.si_unit === "cm" || s.si_unit === "m")
    )
      get(s)?.water.push({ ...s, cm: s.value * (s.si_unit === "m" ? 100 : 1) });
  for (const r of rivers) get(r)?.rivers.push(r);
  for (const r of reservoirs) get(r)?.reservoirs.push(r);
  for (const event of recentRoads(roads, now)) {
    if (event.geometry?.type !== "Point" || !blocked(event)) continue;
    const [lng, lat] = event.geometry.coordinates;
    const p = { lng: lng!, lat: lat!, event };
    get(p)?.closures.push(p);
  }
  const list = [...groups.values()].map((b) => {
    b.rain.sort((a, c) => c.precipitation_1hr! - a.precipitation_1hr!);
    b.water.sort((a, c) => c.cm - a.cm);
    const pairs = b.water
      .filter((s) => s.cm > 0)
      .flatMap((s) => {
        const g = b.rain.find(
          (r) =>
            r.precipitation_1hr! > 0 &&
            distance(s, r) <= 3 &&
            Math.abs(Date.parse(r.observed_at) - Date.parse(s.observed_at)) <= 1200000,
        );
        if (!g) return [];
        const road = b.closures.find(
          (p) => distance(s, p) <= 1 && p.event.start_ts * 1000 <= Date.parse(s.observed_at),
        );
        return [{ g, s, road }];
      });
    const pair = pairs.find((p) => p.road) ?? pairs[0];
    const rainTop = pair?.g ?? b.rain[0],
      waterTop = pair?.s ?? b.water[0];
    const rise = b.rivers[0]?.delta;
    const count = [
      b.rain.length,
      b.water.length,
      b.rivers.length,
      b.reservoirs.length,
      b.closures.length,
    ].filter(Boolean).length;
    return { ...b, rainTop, waterTop, rise, pair, count };
  });
  list.sort(
    (a, b) =>
      Number(!!b.pair?.road) - Number(!!a.pair?.road) ||
      Number(!!b.pair) - Number(!!a.pair) ||
      b.count - a.count ||
      (b.rise ?? -Infinity) - (a.rise ?? -Infinity) ||
      a.name.localeCompare(b.name, "zh-TW"),
  );
  return { list, ...counts };
}
