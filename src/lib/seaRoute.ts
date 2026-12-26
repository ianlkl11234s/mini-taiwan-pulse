/**
 * 海面繞行（純函式，可在 Worker 跑）：兩個船位的直線穿過陸地時，改沿可航行海面走、優先走船多的水道。
 * 格網由 analytics pipelines/world/jp_sea_routing 產生：N03 海岸線＋世界銀行船舶密度，0.005 度一格。
 * 繞行段是推算的，不是實際航跡。
 */
export interface SeaGrid {
  w: number;
  h: number;
  west: number;
  north: number;
  res: number;
  /** 每格 2 bit：0 陸地、1 很少船、2 有船、3 主要航道 */
  packed: Uint8Array;
}

export type LatLng = [lat: number, lng: number];

/** 每格距離的倍率：讓路線寧可多走一點也走主要航道 */
const COST = [Infinity, 2.2, 1.4, 1] as const;
/** 起訖點落在陸地格（碼頭、河口、格網誤差）時，往外找海面的最大格數（約 3 公里） */
const SNAP_CELLS = 6;
/** 直線上連續陸地不到這個長度就當作碼頭或格網誤差，不繞（公里） */
const MIN_LAND_KM = 1.2;
/** 搜尋上限；超過就當作找不到路 */
const MAX_VISITED = 600_000;

/** 檔案格式：4 bytes 標頭長度（LE）＋JSON 標頭＋每 byte 4 格 */
export function parseSeaGrid(buf: ArrayBuffer): SeaGrid {
  const n = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Omit<SeaGrid, "packed">;
  const packed = new Uint8Array(buf, 4 + n);
  if (packed.length !== (head.w * head.h) / 4) throw new Error("sea grid: 檔案長度不符");
  return { ...head, packed };
}

function level(g: SeaGrid, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= g.w || y >= g.h) return 1; // 格網外當作一般海面，不判斷
  const i = y * g.w + x;
  return (g.packed[i >> 2]! >> ((i & 3) * 2)) & 3;
}

const cellX = (g: SeaGrid, lng: number) => Math.floor((lng - g.west) / g.res);
const cellY = (g: SeaGrid, lat: number) => Math.floor((g.north - lat) / g.res);
const center = (g: SeaGrid, x: number, y: number): LatLng => [g.north - (y + 0.5) * g.res, g.west + (x + 0.5) * g.res];

export function distKm(a: LatLng, b: LatLng): number {
  const kx = 111.32 * Math.cos(((a[0] + b[0]) / 2) * (Math.PI / 180));
  return Math.hypot((a[0] - b[0]) * 111.0, (a[1] - b[1]) * kx);
}

/** 直線上最長的一段連續陸地（公里） */
function longestLandKm(g: SeaGrid, a: LatLng, b: LatLng): number {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) / (g.res * 0.4)));
  const stepKm = distKm(a, b) / steps;
  let run = 0, best = 0;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const land = level(g, cellX(g, a[1] + (b[1] - a[1]) * t), cellY(g, a[0] + (b[0] - a[0]) * t)) === 0;
    run = land ? run + stepKm : 0;
    if (run > best) best = run;
  }
  return best;
}

export function crossesLand(g: SeaGrid, a: LatLng, b: LatLng): boolean {
  return longestLandKm(g, a, b) >= MIN_LAND_KM;
}

function snap(g: SeaGrid, p: LatLng): [number, number] | null {
  const x0 = cellX(g, p[1]), y0 = cellY(g, p[0]);
  let best: [number, number] | null = null, bestD = Infinity;
  for (let dy = -SNAP_CELLS; dy <= SNAP_CELLS; dy++) {
    for (let dx = -SNAP_CELLS; dx <= SNAP_CELLS; dx++) {
      const d = dx * dx + dy * dy;
      const x = x0 + dx, y = y0 + dy;
      if (d < bestD && x >= 0 && y >= 0 && x < g.w && y < g.h && level(g, x, y) > 0) { best = [x, y]; bestD = d; }
    }
  }
  return best;
}

/** 以 f 值排序的最小堆 */
class Heap {
  private k: number[] = [];
  private v: number[] = [];
  get size() { return this.k.length; }
  push(key: number, val: number) {
    const { k, v } = this;
    let i = k.length;
    k.push(key); v.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p]! <= key) break;
      k[i] = k[p]!; v[i] = v[p]!; i = p;
    }
    k[i] = key; v[i] = val;
  }
  pop(): number {
    const { k, v } = this;
    const top = v[0]!, key = k.pop()!, val = v.pop()!, n = k.length;
    if (n) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && k[c + 1]! < k[c]!) c++;
        if (k[c]! >= key) break;
        k[i] = k[c]!; v[i] = v[c]!; i = c;
      }
      k[i] = key; v[i] = val;
    }
    return top;
  }
}

/**
 * 兩點間的海上路線（含起訖點）。maxKm＝這段時間內船最多走得到的距離，超過就不找。
 * 找不到或太遠回 null。
 */
export function seaRoute(g: SeaGrid, a: LatLng, b: LatLng, maxKm: number): LatLng[] | null {
  if (distKm(a, b) > maxKm) return null;
  // 加權（偏好航道）選出的路線實際可能超過 maxKm，而較短的低密度水道其實走得到：退回只比距離再找一次
  return search(g, a, b, maxKm, true) ?? search(g, a, b, maxKm, false);
}

function search(g: SeaGrid, a: LatLng, b: LatLng, maxKm: number, weighted: boolean): LatLng[] | null {
  const s = snap(g, a), e = snap(g, b);
  if (!s || !e) return null;
  const { w } = g;
  const start = s[1] * w + s[0], goal = e[1] * w + e[0];
  const kmY = g.res * 111.0, kmX = g.res * 111.32 * Math.cos(((a[0] + b[0]) / 2) * (Math.PI / 180));
  const diag = Math.hypot(kmX, kmY);
  const cost = new Map<number, number>([[start, 0]]);
  const from = new Map<number, number>();
  const done = new Set<number>();
  const h = (x: number, y: number) => Math.hypot((x - e[0]) * kmX, (y - e[1]) * kmY);
  // h 是直線距離（倍率最小為 1），加權與純距離都可採納；加權時剪枝上限放寬為最大倍率
  const mult = (lv: number) => (weighted ? COST[lv]! : 1);
  const limit = weighted ? maxKm * COST[1] : maxKm;
  const heap = new Heap();
  heap.push(h(s[0], s[1]), start);
  while (heap.size) {
    const cur = heap.pop();
    if (cur === goal) break;
    if (done.has(cur)) continue;
    done.add(cur);
    if (done.size > MAX_VISITED) return null;
    const cx = cur % w, cy = (cur - cx) / w, base = cost.get(cur)!;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const x = cx + dx, y = cy + dy;
        if ((!dx && !dy) || x < 0 || y < 0 || x >= w || y >= g.h) continue;
        const lv = level(g, x, y);
        if (lv === 0) continue;
        // 不從兩塊陸地的夾角斜穿
        if (dx && dy && level(g, x, cy) === 0 && level(g, cx, y) === 0) continue;
        const next = y * w + x;
        const c = base + (dx && dy ? diag : dx ? kmX : kmY) * mult(lv);
        if (c < (cost.get(next) ?? Infinity) && c + h(x, y) <= limit) {
          cost.set(next, c);
          from.set(next, cur);
          heap.push(c + h(x, y), next);
        }
      }
    }
  }
  if (!cost.has(goal)) return null;
  const cells: number[] = [];
  for (let c: number | undefined = goal; c !== undefined; c = from.get(c)) cells.push(c);
  const line = cells.reverse().map((c) => center(g, c % w, Math.floor(c / w)));
  line[0] = a;
  if (line.length > 1) line[line.length - 1] = b; else line.push(b);
  const out = simplify(g, line);
  let km = 0;
  for (let i = 1; i < out.length; i++) km += distKm(out[i - 1]!, out[i]!);
  return km <= maxKm ? out : null;
}

/** 去掉格子鋸齒（Douglas–Peucker，容許約 1 格），但簡化後的線不可以切過陸地 */
function simplify(g: SeaGrid, pts: LatLng[]): LatLng[] {
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  const tol = g.res * 111 * 1.2;
  while (stack.length) {
    const [i, j] = stack.pop()!;
    if (j - i < 2) continue;
    const p = pts[i]!, q = pts[j]!, kx = 111.32 * Math.cos(p[0] * (Math.PI / 180));
    const ux = (q[1] - p[1]) * kx, uy = (q[0] - p[0]) * 111, len = Math.hypot(ux, uy);
    let far = i + 1, max = -1;
    for (let k = i + 1; k < j; k++) {
      const vx = (pts[k]![1] - p[1]) * kx, vy = (pts[k]![0] - p[0]) * 111;
      const d = len ? Math.abs(ux * vy - uy * vx) / len : Math.hypot(vx, vy);
      if (d > max) { max = d; far = k; }
    }
    if (max > tol || longestLandKm(g, p, q) > 0.3) {
      keep[far] = 1;
      stack.push([i, far], [far, j]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}
