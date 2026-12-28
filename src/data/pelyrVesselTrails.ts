/**
 * 日本周邊船舶航跡：RPC 的「每輪一列陣列」→ 每船航跡 → ShipScene 吃的 `Ship[]`（純函式，gis-platform mig 598）。
 * GPS 異常過濾、船種分桶、插值與拖尾都沿用台灣船舶的共用件，這裡只處理本層特有的兩件事：
 *   1. 等下一輪：10 分鐘才有新船位，仍在回報的船先停在最後位置（最多 PELYR_HOLD_SEC），不外推。
 *   2. 增量：今天的新輪次接在尾巴，只重算有變的船。
 * 兩筆之間直線插值；直線會穿過陸地的那段改沿海面走，找不到合理海路就切開不顯示（applyPelyrRoutes）。
 */
import type { Ship, TrailPoint } from "../types";
import { filterGpsAnomalies } from "./shipTrails";

/** 與「最近 60 分鐘有回報」的點圖層同一口徑 */
export const PELYR_HOLD_SEC = 60 * 60;
/** 日本有 45 節左右的水翼船航線，沿用台灣的 40 節會把整段濾掉 */
export const PELYR_MAX_SPEED_KNOTS = 60;

export interface PelyrProfile {
  ship_name: string | null;
  ship_type: number | null;
  imo: string | null;
  call_sign: string | null;
  destination: string | null;
  length_m: number | null;
  source_id: string | null;
}

/** 一艘船的原始船位（時間遞增；各陣列等長） */
interface Track {
  ts: number[];
  lat: number[];
  lng: number[];
  sog: (number | null)[];
  cog: (number | null)[];
  ship: Ship | null;
  /** 繞行後的航段；null＝直線沒穿過陸地，直接用 ship */
  pieces: Ship[] | null;
}

export interface PelyrDay {
  date: string;
  tracks: Map<string, Track>;
  profiles: Map<string, PelyrProfile>;
  /** 增量游標：已收到的最新一輪 collected_at（ISO） */
  cursor: string | null;
  /** 最新一筆船位時間（unix 秒）；沒有資料為 null */
  latestTs: number | null;
  truncated: boolean;
  ships: Ship[];
  /** 航跡有變、還沒檢查是否穿過陸地的船 */
  unrouted: Set<string>;
}

export function createPelyrDay(date: string): PelyrDay {
  return { date, tracks: new Map(), profiles: new Map(), cursor: null, latestTs: null, truncated: false, ships: [], unrouted: new Set() };
}

const isNumArray = (v: unknown): v is (number | null)[] => Array.isArray(v);

/** 一艘船的原始船位 → 航跡（只濾掉座標亂跳） */
export function pelyrPath(raw: TrailPoint[]): TrailPoint[] {
  return filterGpsAnomalies(raw, { maxSpeedKnots: PELYR_MAX_SPEED_KNOTS, lngScaleByLatitude: true });
}

/**
 * 把一次 RPC 回應併進當日資料（整日或增量都走這裡）。
 * 回傳「這次有新船位、而且原本已有船位」的船：mmsi → 併入前的最後船位時間，供畫面從原位置接著走。
 */
export function mergePelyrTrails(day: PelyrDay, raw: unknown): Map<string, number> {
  const obj = (raw ?? {}) as { meta?: Record<string, unknown>; rounds?: unknown; vessels?: unknown };
  const dirty = new Set<string>();
  const previousEnd = new Map<string, number>();

  for (const v of Array.isArray(obj.vessels) ? (obj.vessels as unknown[][]) : []) {
    const mmsi = String(v[0]);
    const p = {
      ship_name: v[1] ?? null, ship_type: v[2] ?? null, imo: v[3] ?? null, call_sign: v[4] ?? null,
      destination: v[5] ?? null, length_m: v[6] ?? null, source_id: v[7] ?? null,
    } as PelyrProfile;
    if ((day.profiles.get(mmsi)?.ship_type ?? null) !== p.ship_type) dirty.add(mmsi);
    day.profiles.set(mmsi, p);
  }

  for (const r of Array.isArray(obj.rounds) ? (obj.rounds as unknown[][]) : []) {
    const [collected, ids, lat, lng, age, sog, cog] = r;
    if (typeof collected !== "number" || !isNumArray(ids) || !isNumArray(lat) || !isNumArray(lng) || !isNumArray(age)) continue;
    for (let i = 0; i < ids.length; i++) {
      const la = lat[i], ln = lng[i], a = age[i];
      if (la == null || ln == null || a == null) continue;
      const mmsi = String(ids[i]);
      const ts = collected - a;
      let t = day.tracks.get(mmsi);
      if (!t) day.tracks.set(mmsi, (t = { ts: [], lat: [], lng: [], sog: [], cog: [], ship: null, pieces: null }));
      const end = t.ts[t.ts.length - 1];
      if (end !== undefined && ts <= end) continue; // 重複或倒退的船位
      if (end !== undefined && !previousEnd.has(mmsi)) previousEnd.set(mmsi, end);
      t.ts.push(ts);
      t.lat.push(la / 1e5);
      t.lng.push(ln / 1e5);
      const s = isNumArray(sog) ? sog[i] : null;
      t.sog.push(s == null ? null : s / 10);
      t.cog.push((isNumArray(cog) ? cog[i] : null) ?? null);
      dirty.add(mmsi);
      if (day.latestTs === null || ts > day.latestTs) day.latestTs = ts;
    }
  }

  const latest = obj.meta?.latest_collected_at;
  if (typeof latest === "string") day.cursor = latest;
  if (obj.meta?.truncated === true) day.truncated = true;

  let changed = false;
  for (const mmsi of dirty) {
    const t = day.tracks.get(mmsi);
    if (!t) continue;
    changed = true;
    const path = pelyrPath(t.ts.map((ts, i): TrailPoint => [t.lat[i]!, t.lng[i]!, 0, ts]));
    t.ship = { mmsi, vessel_type: day.profiles.get(mmsi)?.ship_type ?? 0, path };
    t.pieces = null;
    day.unrouted.add(mmsi);
  }
  if (changed) rebuildShips(day);
  return previousEnd;
}

/** 換新 reference，ShipScene 才會重算 */
function rebuildShips(day: PelyrDay): void {
  const activeSince = (day.latestTs ?? 0) - PELYR_HOLD_SEC;
  day.ships = [...day.tracks.values()].flatMap(({ ship, pieces }) => {
    if (!ship) return [];
    const list = pieces ?? [ship];
    const tail = list[list.length - 1]!;
    const last = tail.path[tail.path.length - 1]![3];
    tail.holdUntil = last >= activeSince ? last + PELYR_HOLD_SEC : undefined;
    return list;
  });
}

/** 取出還沒檢查的船（取走就清空） */
export function takeUnrouted(day: PelyrDay): [string, TrailPoint[]][] {
  const out = [...day.unrouted].flatMap((mmsi): [string, TrailPoint[]][] => {
    const path = day.tracks.get(mmsi)?.ship?.path;
    return path && path.length > 1 ? [[mmsi, path]] : [];
  });
  day.unrouted.clear();
  return out;
}

/** 路線沒算成（中途停止或失敗）時放回待檢查，下次輪詢再算；快取裡的航跡不會永遠停在直線 */
export function restoreUnrouted(day: PelyrDay, taken: readonly [string, TrailPoint[]][]): void {
  for (const [mmsi] of taken) day.unrouted.add(mmsi);
}

/** 套用繞行結果。同一艘船被切開時會有多個同 mmsi 的航段，時間不重疊。 */
export function applyPelyrRoutes(day: PelyrDay, routed: ReadonlyMap<string, TrailPoint[][]>): void {
  for (const [mmsi, pieces] of routed) {
    const t = day.tracks.get(mmsi);
    if (t?.ship) t.pieces = pieces.map((path) => ({ mmsi, vessel_type: t.ship!.vessel_type, path }));
  }
  if (routed.size) rebuildShips(day);
}

/** 某時刻往前 PELYR_HOLD_SEC 內有回報的船數（圖例用） */
export function countReportedShips(day: PelyrDay, time: number): number {
  let n = 0;
  for (const t of day.tracks.values()) {
    const i = lastIndexAt(t.ts, time);
    if (i >= 0 && time - t.ts[i]! <= PELYR_HOLD_SEC) n++;
  }
  return n;
}

/** 最後一個 ts <= time 的索引；沒有為 -1 */
function lastIndexAt(ts: readonly number[], time: number): number {
  let lo = 0, hi = ts.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (ts[mid]! <= time) lo = mid + 1;
    else hi = mid;
  }
  return lo - 1;
}

/** 資訊卡內容：欄位與點圖層（get_pelyr_vessels_live）相同；船速、航向與時間取該時刻之前最近一次實際回報。 */
export function pelyrVesselInfo(day: PelyrDay, mmsi: string, time: number): Record<string, unknown> | null {
  const t = day.tracks.get(mmsi);
  if (!t) return null;
  const i = lastIndexAt(t.ts, time);
  if (i < 0) return null;
  return {
    mmsi,
    ...(day.profiles.get(mmsi) ?? {}),
    speed_knots: t.sog[i],
    course_deg: t.cog[i],
    observed_at: new Date(t.ts[i]! * 1000).toISOString(),
  };
}
