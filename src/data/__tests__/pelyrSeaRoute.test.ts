import { describe, expect, it } from "vitest";
import type { TrailPoint } from "../../types";
import { crossesLand, distKm, parseSeaGrid, seaRoute, type LatLng, type SeaGrid } from "../../lib/seaRoute";
import { routePath } from "../pelyrSeaRoute";
import { applyPelyrRoutes, createPelyrDay, mergePelyrTrails, takeUnrouted } from "../pelyrVesselTrails";

/** 合成格網 200×200（0.005 度，35–36N、139–140E）：中央有一道直立的陸地，只有南端留水道 */
function grid(land: (x: number, y: number) => boolean): SeaGrid {
  const w = 200, h = 200, packed = new Uint8Array((w * h) / 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!land(x, y)) packed[i >> 2]! |= 2 << ((i & 3) * 2);
  }
  return { w, h, west: 139, north: 36, res: 0.005, packed };
}
const wall = grid((x, y) => x >= 90 && x < 110 && y < 150);
const closed = grid((x) => x >= 90 && x < 110);
const A: LatLng = [35.5, 139.3], B: LatLng = [35.5, 139.7];
const pt = (p: LatLng, ts: number): TrailPoint => [p[0], p[1], 0, ts];
const noLand = (g: SeaGrid, path: readonly TrailPoint[]) =>
  path.every((p, i) => i === 0 || !crossesLand(g, [path[i - 1]![0], path[i - 1]![1]], [p[0], p[1]]));

describe("海面繞行", () => {
  it("直線穿過陸地時走水道，起訖點與時間不變、時間遞增、不再穿過陸地", () => {
    const out = routePath(wall, [pt(A, 0), pt(B, 7200)], new Map())!;
    expect(out).toHaveLength(1);
    const p = out[0]!;
    expect(p[0]).toEqual(pt(A, 0));
    expect(p[p.length - 1]).toEqual(pt(B, 7200));
    expect(p.length).toBeGreaterThan(2);
    expect(p.every((q, i) => i === 0 || q[3] > p[i - 1]![3])).toBe(true);
    expect(noLand(wall, p)).toBe(true);
    expect(Math.min(...p.map((q) => q[0]))).toBeLessThan(35.25); // 從南端水道過
  });
  it("沒穿過陸地回 null，不改原航跡", () => {
    expect(routePath(wall, [pt(A, 0), pt([35.6, 139.35], 600)], new Map())).toBeNull();
  });
  it("時間內不可能繞過去、或沒有海路：切成兩段，中間不顯示", () => {
    for (const [g, sec] of [[wall, 1200], [closed, 36_000]] as const) {
      const out = routePath(g, [pt(A, 0), pt(B, sec), pt([35.51, 139.71], sec + 600)], new Map())!;
      expect(out.map((x) => x.length)).toEqual([1, 2]);
    }
  });
  it("碼頭格網誤差（落在陸地邊緣）仍找得到路；很薄的陸地不算", () => {
    expect(seaRoute(wall, [35.5, 139.452], B, 200)).not.toBeNull();
    expect(crossesLand(grid((x) => x === 100), A, B)).toBe(false);
  });
  it("加權路線超過可走距離時，改找較短的低密度水道，不直接放棄", () => {
    // 中央陸地牆（x 60–140）：北側 rows 95–104 有一條很少船的短水道（level 1），南端 rows ≥150 是主要航道（level 3）但繞遠
    const w = 200, h = 200, packed = new Uint8Array((w * h) / 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const inWall = x >= 60 && x < 140;
      const lv = inWall && y < 150 ? (y >= 95 && y < 105 ? 1 : 0) : 3;
      const i = y * w + x;
      packed[i >> 2]! |= lv << ((i & 3) * 2);
    }
    const g: SeaGrid = { w, h, west: 139, north: 36, res: 0.005, packed };
    const a: LatLng = [35.4975, 139.1025], b: LatLng = [35.4975, 139.9025];
    const km = (l: LatLng[]) => l.reduce((n, p, i) => (i ? n + distKm(l[i - 1]!, p) : 0), 0);
    expect(km(seaRoute(g, a, b, 200)!)).toBeGreaterThan(85); // 不限距離時，加權會選繞遠的航道
    const out = seaRoute(g, a, b, 85)!;
    expect(out).not.toBeNull();
    expect(km(out)).toBeLessThanOrEqual(85);
    expect(out.every((p, i) => i === 0 || !crossesLand(g, out[i - 1]!, p))).toBe(true);
  });
  it("格網檔解析：長度不符會報錯", () => {
    const head = new TextEncoder().encode(JSON.stringify({ w: 4, h: 2, west: 139, north: 36, res: 0.005 }));
    const buf = new Uint8Array(4 + head.length + 2);
    new DataView(buf.buffer).setUint32(0, head.length, true);
    buf.set(head, 4);
    expect(parseSeaGrid(buf.buffer).packed).toHaveLength(2);
    expect(() => parseSeaGrid(buf.slice(0, -1).buffer)).toThrow();
  });
  it("套回當日資料：被切開的船有兩段、只有最後一段會停留，新船位進來後重新檢查", () => {
    const t0 = 1_798_000_000, day = createPelyrDay("2026-12-24");
    const round = (ts: number, p: LatLng) => [ts, [799999001], [Math.round(p[0] * 1e5)], [Math.round(p[1] * 1e5)], [0], [null], [null]];
    mergePelyrTrails(day, { rounds: [round(t0, A), round(t0 + 3600, B)] });
    const todo = takeUnrouted(day);
    expect(todo).toHaveLength(1);
    expect(takeUnrouted(day)).toHaveLength(0);
    applyPelyrRoutes(day, new Map([[todo[0]![0], routePath(closed, todo[0]![1], new Map())!]]));
    expect(day.ships.map((s) => [s.mmsi, s.path.length, s.holdUntil !== undefined])).toEqual([["799999001", 1, false], ["799999001", 1, true]]);
    mergePelyrTrails(day, { rounds: [round(t0 + 4200, [35.51, 139.71])] });
    expect(takeUnrouted(day)).toHaveLength(1);
    expect(distKm(A, B)).toBeCloseTo(36.2, 0);
  });
});
