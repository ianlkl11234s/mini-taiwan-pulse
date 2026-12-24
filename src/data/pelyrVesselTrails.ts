/**
 * 日本周邊船舶航跡：RPC 的「每輪一列陣列」→ 每船航跡 → ShipScene 吃的 `Ship[]`（純函式，gis-platform mig 598）。
 * GPS 異常過濾、船種分桶、插值與拖尾都沿用台灣船舶的共用件，這裡只處理本層特有的三件事：
 *   1. 訊號中斷：兩筆間隔超過 PELYR_GAP_SEC 就拆成兩段，不畫直線硬連。
 *   2. 停在最後船位：斷訊或還沒有新資料時，船停在最後回報位置最多 PELYR_HOLD_SEC，不外推。
 *   3. 增量：今天的新輪次接在尾巴，只重算有變的船。
 */
import type { Ship, TrailPoint } from "../types";
import { filterGpsAnomalies } from "./shipTrails";

/**
 * 收集器每 10 分鐘一輪；35 分鐘＝容許漏兩輪再加幾分鐘的回報時間誤差。
 * 再久就不連：15 節的船 35 分鐘走約 16 公里，更長的直線在瀨戶內海或東京灣很容易穿過陸地。
 */
export const PELYR_GAP_SEC = 35 * 60;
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
  segments: Ship[];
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
}

export function createPelyrDay(date: string): PelyrDay {
  return { date, tracks: new Map(), profiles: new Map(), cursor: null, latestTs: null, truncated: false, ships: [] };
}

const isNumArray = (v: unknown): v is (number | null)[] => Array.isArray(v);

/** 一艘船的船位 → 依訊號中斷拆段。每段的 holdUntil 不會超過下一段開頭，同一艘船不會同時出現兩個點。 */
export function buildPelyrSegments(mmsi: string, vesselType: number, raw: TrailPoint[]): Ship[] {
  const path = filterGpsAnomalies(raw, { maxSpeedKnots: PELYR_MAX_SPEED_KNOTS, lngScaleByLatitude: true });
  const out: Ship[] = [];
  let start = 0;
  for (let i = 1; i <= path.length; i++) {
    const next = path[i];
    const last = path[i - 1]!;
    if (next && next[3] - last[3] <= PELYR_GAP_SEC) continue;
    const hold = last[3] + PELYR_HOLD_SEC;
    out.push({
      mmsi, vessel_type: vesselType, path: path.slice(start, i),
      holdUntil: next ? Math.min(hold, next[3] - 0.001) : hold,
    });
    start = i;
  }
  return out;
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
      if (!t) day.tracks.set(mmsi, (t = { ts: [], lat: [], lng: [], sog: [], cog: [], segments: [] }));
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
    t.segments = buildPelyrSegments(
      mmsi,
      day.profiles.get(mmsi)?.ship_type ?? 0,
      t.ts.map((ts, i): TrailPoint => [t.lat[i]!, t.lng[i]!, 0, ts]),
    );
  }
  if (changed) day.ships = [...day.tracks.values()].flatMap((t) => t.segments); // 換新 reference，ShipScene 才會重算
  return previousEnd;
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
