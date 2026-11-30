/**
 * 領土格欄位包（H3COL1）解析、Range 區間、null／類別解碼，與固定格子大小的上色、幾何契約。
 * 用程式組一份迷你欄位包（格式同 taipei-gis-analytics 07_column_pack.py），不讀 public/ 的大檔。
 */
import { describe, expect, it } from "vitest";
import { cellValue, COLPACK_MAGIC, decodeColumn, findCell, parseColpackHeader, rangeHeader, type ColpackHeader } from "../territoryColpack";
import { cellColors, columnsFor, hexToRgb, paintCell, PLAIN_ALPHA } from "../territoryFixedPaint";
import { buildCellGeometry, expandCellColors } from "../territoryGeom";
import { buildColorScale, gridBase, noneFill, type TerritoryAttribute } from "../territoryAttributes";
import type { DecodedColumn } from "../territoryColpack";

const align8 = (n: number) => Math.ceil(n / 8) * 8;

/** 組一份欄位包：ids（u64）＋一個 u8 分數欄＋一個 u8 類別欄＋一個 f32 欄 */
function buildPack(ids: bigint[], score: number[], cat: number[], f32: number[]): ArrayBuffer {
  const n = ids.length;
  const header: Omit<ColpackHeader, "ids" | "columns"> & { ids?: unknown; columns?: unknown } = { version: 1, tag: "t", res: 9, n };
  // 先估 header 長度，再排區塊（header 長度會影響資料起點）
  let dataStart = 0;
  let json = "";
  for (let pass = 0; pass < 3; pass++) {
    let off = dataStart;
    const idsB = { offset: off, length: n * 8, dtype: "u64" }; off = align8(off + n * 8);
    const sB = { offset: off, length: n, dtype: "u8", null: 255 }; off = align8(off + n);
    const cB = { offset: off, length: n, dtype: "u8", null: 255, categories: ["A", "B", "C"] }; off = align8(off + n);
    const fB = { offset: off, length: n * 4, dtype: "f32", null: "nan" };
    json = JSON.stringify({ ...header, ids: idsB, columns: { score_x: sB, cat_x: cB, val_x: fB } });
    dataStart = align8(12 + new TextEncoder().encode(json).length);
  }
  const h = JSON.parse(json) as ColpackHeader;
  const total = h.columns.val_x!.offset + n * 4;
  const buf = new ArrayBuffer(total);
  const u8 = new Uint8Array(buf);
  for (let i = 0; i < 8; i++) u8[i] = COLPACK_MAGIC.charCodeAt(i);
  const jb = new TextEncoder().encode(json);
  new DataView(buf).setUint32(8, jb.length, true);
  u8.set(jb, 12);
  new BigUint64Array(buf, h.ids.offset, n).set(ids);
  u8.set(score, h.columns.score_x!.offset);
  u8.set(cat, h.columns.cat_x!.offset);
  new Float32Array(buf, h.columns.val_x!.offset, n).set(f32);
  return buf;
}

const IDS = [0x891234n, 0x8912a0n, 0x8913ffn];
const PACK = buildPack(IDS, [0, 255, 87], [2, 255, 0], [0, NaN, 1.5]);

describe("檔頭解析", () => {
  it("magic＋header_len＋JSON；區塊 offset 從檔頭算且對齊 8", () => {
    const r = parseColpackHeader(PACK);
    if (!("header" in r)) throw new Error("header expected");
    expect(r.header.n).toBe(3);
    expect(r.header.ids.offset % 8).toBe(0);
    for (const c of Object.values(r.header.columns)) expect(c.offset % 8).toBe(0);
  });
  it("只抓到一部分：回報還需要多少 bytes（呼叫端再抓一次）", () => {
    expect(parseColpackHeader(PACK.slice(0, 8))).toEqual({ needBytes: 12 });
    const len = new DataView(PACK).getUint32(8, true);
    expect(parseColpackHeader(PACK.slice(0, 20))).toEqual({ needBytes: 12 + len });
  });
  it("不是 H3COL1 就拒絕", () => {
    const bad = PACK.slice(0);
    new Uint8Array(bad)[0] = 0x58;
    expect(() => parseColpackHeader(bad)).toThrow();
  });
});

describe("Range 區間", () => {
  it("含頭含尾：bytes=offset-(offset+length-1)", () => {
    expect(rangeHeader({ offset: 5464, length: 3145360 })).toBe("bytes=5464-3150823");
  });
  it("照 header 切出來的段落就是那一欄的值", () => {
    const r = parseColpackHeader(PACK);
    if (!("header" in r)) throw new Error();
    const c = r.header.columns.val_x!;
    const m = /bytes=(\d+)-(\d+)/.exec(rangeHeader(c))!;
    const seg = PACK.slice(Number(m[1]), Number(m[2]) + 1);
    const col = decodeColumn(c, seg, 3);
    expect([0, 1, 2].map((i) => cellValue(col, i))).toEqual([0, null, 1.5]);
  });
});

describe("null 與類別解碼", () => {
  const r = parseColpackHeader(PACK);
  if (!("header" in r)) throw new Error();
  const H = r.header;
  const seg = (k: string) => PACK.slice(H.columns[k]!.offset, H.columns[k]!.offset + H.columns[k]!.length);
  it("u8 分數：255＝null、0 是真的 0", () => {
    const col = decodeColumn(H.columns.score_x!, seg("score_x"), 3);
    expect([0, 1, 2].map((i) => cellValue(col, i))).toEqual([0, null, 87]);
  });
  it("u8 類別：索引對 categories，255＝null", () => {
    const col = decodeColumn(H.columns.cat_x!, seg("cat_x"), 3);
    expect([0, 1, 2].map((i) => cellValue(col, i))).toEqual(["C", null, "A"]);
  });
  it("f32：NaN＝null，0 保留", () => {
    const col = decodeColumn(H.columns.val_x!, seg("val_x"), 3);
    expect(cellValue(col, 0)).toBe(0);
    expect(cellValue(col, 1)).toBeNull();
  });
  it("ids 二分搜尋：latLngToCell 的十六進位字串找得到；沒有的回 -1", () => {
    const ids = new BigUint64Array(PACK, H.ids.offset, 3);
    expect(findCell(ids, "8912a0")).toBe(1);
    expect(findCell(ids, "8913ff")).toBe(2);
    expect(findCell(ids, "891235")).toBe(-1);
    expect(findCell(ids, "not-hex")).toBe(-1);
  });
});

// ── 上色：和自動模式同一套規則 ──
const num = (values: number[]): DecodedColumn => ({ kind: "num", values: new Float32Array(values) });
const cat = (vals: (string | null)[], categories: string[]): DecodedColumn => ({ kind: "cat", codes: new Uint8Array(vals.map((v) => (v === null ? 255 : categories.indexOf(v)))), categories });

describe("固定格子大小的上色", () => {
  it("強度型讀等級欄，不從四捨五入後的分數切（89.6→90 不可畫成 S）；none＝沒有；兩者皆缺＝未涵蓋", () => {
    const attr: TerritoryAttribute = { key: "score_convenience", label: "便利度", tag: "生活機能", kind: "score" };
    expect(columnsFor(attr)).toEqual(["score_convenience", "score_convenience_grade"]);
    const scale = buildColorScale(attr, true);
    if (scale.type !== "grades") throw new Error();
    const cols = { score_convenience: num([90, NaN, NaN, 10]), score_convenience_grade: cat(["A", "none", null, "D"], ["S", "A", "B", "C", "D", "none"]) };
    const rgba = cellColors({ attr, scale }, true, 9, cols, 4);
    const rgbAt = (i: number) => [rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]];
    expect(rgbAt(0)).toEqual(hexToRgb(scale.colors[3]!)); // A（colors 由 D 到 S）
    expect(rgbAt(1)).toEqual(hexToRgb(noneFill(true)));
    expect(rgba[1 * 4 + 3]).toBe(255);
    expect(rgbAt(2)).toEqual(hexToRgb(gridBase(true).fill));
    expect(rgba[2 * 4 + 3]).toBe(0);
    expect(rgbAt(3)).toEqual(hexToRgb(scale.colors[0]!));
  });
  it("產業：19 類→組色；沒有特產但公司數有值＝沒有；公司數也缺＝未涵蓋", () => {
    const attr: TerritoryAttribute = { key: "spec_div", label: "特產", tag: "產業", kind: "category", categories: [] };
    const scale = buildColorScale(attr, true);
    if (scale.type !== "categories") throw new Error();
    const get = (m: Record<string, number | string | null>) => (k: string) => m[k] ?? null;
    const j = paintCell(attr, scale, true, 9, get({ spec_div: "J", company_count: 30 }));
    expect(j).toEqual({ state: "value", color: scale.entries.find((e) => e.value === "J")!.color });
    expect(paintCell(attr, scale, true, 9, get({ spec_div: null, company_count: 0 }))).toEqual({ state: "none", color: noneFill(true) });
    expect(paintCell(attr, scale, true, 9, get({}))).toEqual({ state: "uncovered" });
  });
  it("原始量：依該級分界 step；值剛好等於分界算上一階", () => {
    const attr: TerritoryAttribute = { key: "school_count", label: "學校", tag: "生活機能", kind: "count", stats: { "9": { min: 0, max: 10, p20: 1, p40: 2, p60: 3, p80: 5 } as never } };
    const scale = buildColorScale(attr, true);
    if (scale.type !== "steps") throw new Error();
    const breaks = scale.breaksByRes[9]!;
    const below = paintCell(attr, scale, true, 9, (k) => (k === "school_count" ? breaks[0]! - 0.01 : null));
    const at = paintCell(attr, scale, true, 9, (k) => (k === "school_count" ? Math.fround(breaks[0]!) : null));
    expect(below.state).toBe("value");
    expect(at.state === "value" && below.state === "value" && at.color !== below.color).toBe(true);
  });
  it("沒有上色屬性（或這一級不提供）：全部淡灰底、不加斜線（A＝PLAIN_ALPHA，不是未涵蓋的 0）", () => {
    const rgba = cellColors(null, false, 9, {}, 2);
    expect(Array.from(rgba)).toEqual([...hexToRgb(gridBase(false).fill), PLAIN_ALPHA, ...hexToRgb(gridBase(false).fill), PLAIN_ALPHA]);
  });
});

describe("幾何", () => {
  it("每格中心＋邊界點、扇形三角形；顏色依 vertStart 展開到每頂點", () => {
    const hex = (cx: number) => Array.from({ length: 6 }, (_, k) => [23.7 + Math.sin(k) * 0.01, cx + Math.cos(k) * 0.01]);
    const geo = buildCellGeometry(new BigUint64Array([1n, 2n]), [0.5, 0.5], (id) => hex(id === 1n ? 120.9 : 121));
    expect(Array.from(geo.vertStart)).toEqual([0, 7, 14]);
    expect(geo.idx.length).toBe(2 * 6 * 3);
    expect(geo.edge[0]).toBe(255);
    expect(geo.edge[1]).toBe(0);
    const colors = expandCellColors(new Uint8Array([1, 2, 3, 255, 4, 5, 6, 0]), geo.vertStart);
    expect(Array.from(colors.slice(0, 4))).toEqual([1, 2, 3, 255]);
    expect(Array.from(colors.slice(13 * 4, 14 * 4))).toEqual([4, 5, 6, 0]);
  });
});
