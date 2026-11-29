/**
 * 領土格「欄位包」（H3COL1）：固定格子大小時，不從 PMTiles 拿格子，改用 HTTP Range 只抓 ids 與目前上色的欄位。
 * 格式正本：taipei-gis-analytics pipelines/analysis/tw_h3_grid/README.md「欄位包」一節（07_column_pack.py）。
 *   - little-endian；8 bytes `H3COL1\0\0`＋uint32 header_len＋UTF-8 JSON header；offset 從檔頭算、區塊起點對齊 8。
 *   - ids：n 個由小到大的 uint64 H3；各欄值依此順序。
 *   - u8：分數四捨五入（null＝255）或類別索引（categories，null＝255）；f32：其他數值（null＝NaN）。0 是真的 0。
 * 本檔的解析與解碼是純函式（測試鎖住）；載入函式包 loadingRegistry（專案規則：不可靜默載入）。
 */
import { withLoading } from "../lib/loadingRegistry";
import type { TerritoryRes } from "./territoryAttributes";

export const COLPACK_MAGIC = "H3COL1\0\0";
/** 第一個 Range：header 實測 < 6 KB，抓 16 KB 一次拿到 */
export const COLPACK_HEAD_BYTES = 16384;
const PREFIX_BYTES = 12;

export const colpackUrl = (res: TerritoryRes) => `./geo/h3_territory/tw_h3_cols_r${res}_20261128b.bin`;

export interface ColpackBlock { offset: number; length: number }
export interface ColpackColumn extends ColpackBlock {
  dtype: "u8" | "u16" | "f32";
  null: number | "nan";
  categories?: string[];
}
export interface ColpackHeader {
  version: number; tag: string; res: number; n: number;
  ids: ColpackBlock & { dtype: "u64" };
  columns: Record<string, ColpackColumn>;
}

/** 解析檔頭（buf 至少要涵蓋 12＋header_len bytes；不夠回 needBytes 讓呼叫端再抓） */
export function parseColpackHeader(buf: ArrayBuffer): { header: ColpackHeader } | { needBytes: number } {
  if (buf.byteLength < PREFIX_BYTES) return { needBytes: PREFIX_BYTES };
  const magic = String.fromCharCode(...new Uint8Array(buf, 0, 8));
  if (magic !== COLPACK_MAGIC) throw new Error("欄位包檔頭不是 H3COL1");
  const headerLen = new DataView(buf).getUint32(8, true);
  if (buf.byteLength < PREFIX_BYTES + headerLen) return { needBytes: PREFIX_BYTES + headerLen };
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, PREFIX_BYTES, headerLen))) as ColpackHeader;
  if (header.version !== 1) throw new Error(`欄位包版本 ${header.version} 不支援`);
  return { header };
}

/** HTTP Range 標頭值（含頭含尾） */
export const rangeHeader = (b: ColpackBlock) => `bytes=${b.offset}-${b.offset + b.length - 1}`;

/** 解碼後的一欄：num＝數值（null 為 NaN）；cat＝類別字串（null 為 null） */
export type DecodedColumn = { kind: "num"; values: Float32Array } | { kind: "cat"; codes: Uint8Array; categories: string[] };

/** 依欄位描述把 Range 抓回的位元組解成值；n 是格數（檢查長度） */
export function decodeColumn(col: ColpackColumn, bytes: ArrayBuffer, n: number): DecodedColumn {
  if (col.dtype === "u8") {
    const u8 = new Uint8Array(bytes, 0, n);
    if (u8.length !== n) throw new Error("欄位長度不符");
    if (col.categories) return { kind: "cat", codes: u8, categories: col.categories };
    const nullV = typeof col.null === "number" ? col.null : 255;
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) out[i] = u8[i] === nullV ? NaN : u8[i]!;
    return { kind: "num", values: out };
  }
  if (col.dtype === "u16") {
    const u16 = new Uint16Array(bytes, 0, n);
    const nullV = typeof col.null === "number" ? col.null : 65535;
    if (col.categories) {
      const codes = new Uint8Array(n);
      for (let i = 0; i < n; i++) codes[i] = u16[i] === nullV ? 255 : u16[i]!;
      return { kind: "cat", codes, categories: col.categories };
    }
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) out[i] = u16[i] === nullV ? NaN : u16[i]!;
    return { kind: "num", values: out };
  }
  // f32：little-endian 機器可直接看；byteLength 檢查擋截斷
  if (bytes.byteLength < n * 4) throw new Error("欄位長度不符");
  return { kind: "num", values: new Float32Array(bytes, 0, n) };
}

/** 讀第 i 格的值（給上色）：數值欄 NaN＝null；類別欄回字串或 null */
export function cellValue(col: DecodedColumn, i: number): number | string | null {
  if (col.kind === "num") { const v = col.values[i]!; return Number.isNaN(v) ? null : v; }
  const c = col.codes[i]!;
  return c === 255 || c >= col.categories.length ? null : col.categories[c]!;
}

/** H3 字串（latLngToCell 回傳）→ 在排序好的 ids 裡二分搜尋；找不到回 -1 */
export function findCell(ids: BigUint64Array, h3: string): number {
  let target: bigint;
  try { target = BigInt(`0x${h3}`); } catch { return -1; }
  let lo = 0, hi = ids.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    const v = ids[mid]!;
    if (v === target) return mid;
    if (v < target) lo = mid + 1; else hi = mid - 1;
  }
  return -1;
}

// ── 載入（HTTP Range＋快取）────────────────────────────────────────

async function fetchRange(url: string, range: string): Promise<ArrayBuffer> {
  const res = await fetch(url, { headers: { Range: range } });
  if (res.status !== 206 && res.status !== 200) throw new Error(`HTTP ${res.status}`);
  const buf = await res.arrayBuffer();
  // 伺服器不支援 Range 回 200 整檔：照 offset 切出需要的段（正式站 R2 支援 206；這是保底）
  if (res.status === 200) {
    const m = /bytes=(\d+)-(\d+)/.exec(range);
    if (m) return buf.slice(Number(m[1]), Number(m[2]) + 1);
  }
  return buf;
}

const headerCache = new Map<TerritoryRes, Promise<ColpackHeader>>();
const idsCache = new Map<TerritoryRes, Promise<BigUint64Array>>();
/** 欄位只留最近幾個（res9 f32 一欄 1.57 MB） */
const COLUMN_CACHE_MAX = 12;
const columnCache = new Map<string, Promise<DecodedColumn>>();

/** 量測（回報用）：最近一次各段花費毫秒 */
export const colpackTimings: Record<string, number> = {};

const keepFailures = <T>(cache: Map<unknown, Promise<T>>, key: unknown, p: Promise<T>) => {
  cache.set(key, p);
  p.catch(() => cache.delete(key));
  return p;
};

export function loadColpackHeader(res: TerritoryRes, label: string): Promise<ColpackHeader> {
  const hit = headerCache.get(res);
  if (hit) return hit;
  const p = withLoading(`territory-colpack-header-r${res}`, label, (async () => {
    const url = colpackUrl(res);
    const head = await fetchRange(url, `bytes=0-${COLPACK_HEAD_BYTES - 1}`);
    let parsed = parseColpackHeader(head);
    if ("needBytes" in parsed) parsed = parseColpackHeader(await fetchRange(url, `bytes=0-${parsed.needBytes - 1}`));
    if ("needBytes" in parsed) throw new Error("欄位包檔頭不完整");
    return parsed.header;
  })());
  return keepFailures(headerCache, res, p);
}

export function loadColpackIds(res: TerritoryRes, header: ColpackHeader, label: string): Promise<BigUint64Array> {
  const hit = idsCache.get(res);
  if (hit) return hit;
  const p = withLoading(`territory-colpack-ids-r${res}`, label, (async () => {
    const t0 = performance.now();
    const buf = await fetchRange(colpackUrl(res), rangeHeader(header.ids));
    colpackTimings.idsMs = performance.now() - t0;
    if (buf.byteLength < header.n * 8) throw new Error("ids 長度不符");
    return new BigUint64Array(buf, 0, header.n);
  })());
  return keepFailures(idsCache, res, p);
}

export function loadColpackColumn(res: TerritoryRes, header: ColpackHeader, key: string, label: string): Promise<DecodedColumn> {
  const col = header.columns[key];
  if (!col) return Promise.reject(new Error(`欄位包 r${res} 沒有 ${key}`));
  const cacheKey = `${res}:${key}`;
  const hit = columnCache.get(cacheKey);
  if (hit) { columnCache.delete(cacheKey); columnCache.set(cacheKey, hit); return hit; }
  const p = withLoading(`territory-colpack-col-r${res}-${key}`, label, (async () => {
    const t0 = performance.now();
    const buf = await fetchRange(colpackUrl(res), rangeHeader(col));
    colpackTimings.columnMs = performance.now() - t0;
    return decodeColumn(col, buf, header.n);
  })());
  keepFailures(columnCache, cacheKey, p);
  while (columnCache.size > COLUMN_CACHE_MAX) columnCache.delete(columnCache.keys().next().value!);
  return p;
}
