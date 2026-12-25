import type { TrailPoint } from "../types";
import { crossesLand, distKm, seaRoute, type LatLng, type SeaGrid } from "../lib/seaRoute";

/** 繞行時允許的最高船速；超過就當作其中一個船位有誤或路線不對，那段不顯示 */
const MAX_ROUTE_KNOTS = 40;
/** 兩筆離得很近卻找不到海路，多半是在河道裡，維持直線 */
const RIVER_KM = 5;

/** 路線快取：同一段（同樣兩個船位）只算一次 */
export type RouteCache = Map<string, LatLng[] | null>;
const CACHE_MAX = 20_000;

/**
 * 一艘船的航跡 → 不穿過陸地的航段。
 * - 直線沒穿過陸地：原樣。
 * - 穿過陸地：補上沿海面走的中間點，時間按距離分配。
 * - 找不到合理的海路：從這裡切開，兩個船位之間不顯示。
 * 沒有任何改動時回 null。
 */
export function routePath(grid: SeaGrid, path: readonly TrailPoint[], cache: RouteCache): TrailPoint[][] | null {
  const pieces: TrailPoint[][] = [];
  let cur: TrailPoint[] = path.length ? [path[0]!] : [];
  let changed = false;
  for (let i = 1; i < path.length; i++) {
    const p = path[i - 1]!, q = path[i]!;
    const a: LatLng = [p[0], p[1]], b: LatLng = [q[0], q[1]];
    if (crossesLand(grid, a, b)) {
      const key = `${a}|${b}|${q[3] - p[3]}`;
      let line = cache.get(key);
      if (line === undefined) {
        line = seaRoute(grid, a, b, ((q[3] - p[3]) / 3600) * MAX_ROUTE_KNOTS * 1.852);
        if (cache.size >= CACHE_MAX) cache.clear();
        cache.set(key, line);
      }
      if (line) {
        changed = true;
        let total = 0;
        const at = line.map((pt, k) => (total += k ? distKm(line[k - 1]!, pt) : 0));
        for (let k = 1; k < line.length - 1; k++) {
          cur.push([line[k]![0], line[k]![1], 0, p[3] + (q[3] - p[3]) * (at[k]! / total)]);
        }
      } else if (distKm(a, b) > RIVER_KM) {
        changed = true;
        pieces.push(cur);
        cur = [];
      }
    }
    cur.push(q);
  }
  pieces.push(cur);
  return changed ? pieces : null;
}
