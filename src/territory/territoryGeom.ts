/**
 * 領土格固定格子大小的幾何（純函式，Worker 與測試共用）。
 * 每格＝中心 1 點＋邊界 k 點，扇形 k 個三角形；edge：中心 255、邊界 0（片段著色器據此畫格縫）。
 */
export const mercX = (lng: number) => (lng + 180) / 360;
export const mercY = (lat: number) => (1 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / Math.PI) / 2;

/** 台灣中心（頂點偏移的原點） */
export const TERRITORY_GEOM_REF: [number, number] = [mercX(120.9), mercY(23.7)];

export interface CellGeometry {
  /** 每頂點 (x, y) 相對 ref 的 mercator 偏移 */
  pos: Float32Array;
  /** 每頂點：中心 255、邊界 0 */
  edge: Uint8Array;
  idx: Uint32Array;
  /** 第 i 格的頂點從 vertStart[i] 到 vertStart[i+1]（長度 n+1） */
  vertStart: Uint32Array;
}
export interface GeomRequest { token: number; ids: BigUint64Array; ref: [number, number] }
export interface GeomResult extends CellGeometry { token: number; ms: number }

/** boundary(id)：回傳 [lat, lng] 頂點陣列（h3-js cellToBoundary） */
export function buildCellGeometry(ids: BigUint64Array, ref: [number, number], boundary: (id: bigint) => number[][]): CellGeometry {
  const n = ids.length;
  const rings: number[][][] = new Array(n);
  let nv = 0, ni = 0;
  for (let i = 0; i < n; i++) {
    const r = boundary(ids[i]!);
    rings[i] = r;
    nv += r.length + 1; ni += r.length * 3;
  }
  const pos = new Float32Array(nv * 2), edge = new Uint8Array(nv), idx = new Uint32Array(ni), vertStart = new Uint32Array(n + 1);
  const [rx, ry] = ref;
  let v = 0, k = 0;
  for (let i = 0; i < n; i++) {
    const r = rings[i]!;
    vertStart[i] = v;
    let cx = 0, cy = 0;
    const base = v;
    v++; // 中心點最後填
    for (const p of r) {
      const x = mercX(p[1]!) - rx, y = mercY(p[0]!) - ry;
      pos[v * 2] = x; pos[v * 2 + 1] = y; cx += x; cy += y; v++;
    }
    pos[base * 2] = cx / r.length; pos[base * 2 + 1] = cy / r.length; edge[base] = 255;
    for (let q = 0; q < r.length; q++) { idx[k++] = base; idx[k++] = base + 1 + q; idx[k++] = base + 1 + ((q + 1) % r.length); }
  }
  vertStart[n] = v;
  return { pos, edge, idx, vertStart };
}

/** 每格 RGBA（n×4）展開成每頂點 RGBA（給 GPU） */
export function expandCellColors(cellRgba: Uint8Array, vertStart: Uint32Array): Uint8Array {
  const nv = vertStart[vertStart.length - 1]!;
  const out = new Uint8Array(nv * 4);
  const n = vertStart.length - 1;
  const src = new Uint32Array(cellRgba.buffer, cellRgba.byteOffset, n);
  const dst = new Uint32Array(out.buffer);
  for (let i = 0; i < n; i++) {
    const c = src[i]!;
    for (let v = vertStart[i]!, end = vertStart[i + 1]!; v < end; v++) dst[v] = c;
  }
  return out;
}
