/**
 * 固定格子大小（欄位包＋WebGL）的上色：規則與自動模式的 fillColorExpr／fillOpacityExpr 一致，只是改在 JS 逐格算。
 *   - 強度型：讀等級欄（`<分數欄>_grade`），不從分數切。欄位包的分數是四捨五入的整數，89.6 會變 90、跨到 S；
 *     自動模式的等級欄由上游用 0.1 精度切，兩邊用同一欄才一致。等級 none＝「沒有」（實心灰）。
 *   - 組成型：產業 19 類→8 組色、資源三者取最大；產業「沒有」＝公司數有值但沒有大類／特產。
 *   - 原始量：該級分界（breaksByRes[res]）step；f32 值與分界比較前分界先 fround，落在分界上的格子不差一階。
 * 輸出每格 RGBA：RGB＝填色；A＝255 有值或「沒有」（透明度跟滑桿）、0 未涵蓋（淡灰底＋斜線）、
 * PLAIN_ALPHA（128）＝沒有上色屬性或這一級不提供（只有淡灰底，不畫斜線冒充未涵蓋，同自動模式）。
 */
import {
  GRADES, RESOURCE_COMPOSITION_KEY, RESOURCE_PARTS, colorsForBreaks, dominantResource, gradeFieldFor, gridBase, natureOf, noneFill,
  INDUSTRY_SPEC_KEY, INDUSTRY_TOP_KEY, TRANSIT_LEVEL_KEY, TRANSIT_UNKNOWN,
  type ColorScale, type Grade, type TerritoryAttribute, type TerritoryRes,
} from "./territoryAttributes";
import { cellValue, type DecodedColumn } from "./territoryColpack";

const INDUSTRY_COUNT_KEY = "company_count";
/** 未上色灰底（不加斜線）的 A 值 */
export const PLAIN_ALPHA = 128;

/** 這個屬性上色要讀哪些欄（全部要在該級欄位包裡，否則該級不提供） */
export function columnsFor(attr: TerritoryAttribute): string[] {
  if (attr.key === RESOURCE_COMPOSITION_KEY) return [...RESOURCE_PARTS];
  if (natureOf(attr) === "strength") return [attr.key, gradeFieldFor(attr.key)];
  if (attr.key === INDUSTRY_TOP_KEY || attr.key === INDUSTRY_SPEC_KEY) return [attr.key, INDUSTRY_COUNT_KEY];
  return [attr.key];
}

export const hexToRgb = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
};

/** 等級字母 → scale.colors 索引（colors 由 D 到 S） */
const gradeIndex = (g: string): number => {
  const i = GRADES.indexOf(g as Grade);
  return i < 0 ? -1 : GRADES.length - 1 - i;
};

/** 單格狀態與顏色（測試與逐格上色共用） */
export type CellPaint = { state: "value" | "none"; color: string } | { state: "uncovered" };

export function paintCell(
  attr: TerritoryAttribute, scale: ColorScale, isDark: boolean, res: TerritoryRes,
  get: (key: string) => number | string | null,
): CellPaint {
  const none = noneFill(isDark);
  if (attr.key === RESOURCE_COMPOSITION_KEY) {
    const props: Record<string, unknown> = {};
    for (const k of RESOURCE_PARTS) props[k] = get(k);
    const dom = dominantResource(props);
    if (dom === null) return { state: "uncovered" };
    if (scale.type !== "categories") return { state: "uncovered" };
    const hit = scale.entries.find((e) => e.value === dom);
    return hit ? { state: "value", color: hit.color } : dom === "none" ? { state: "none", color: none } : { state: "value", color: scale.otherColor };
  }
  const v = get(attr.key);
  if (scale.type === "grades") {
    const g = get(gradeFieldFor(attr.key));
    if (v !== null) {
      const gi = typeof g === "string" ? gradeIndex(g) : -1;
      if (gi >= 0) return { state: "value", color: scale.colors[gi]! };
      // 有分數但等級欄缺（不該發生）：退回用分數切
      let i = 0;
      for (const b of scale.breaks) if (Number(v) >= b) i++;
      return { state: "value", color: colorsForBreaks(scale.colors, scale.breaks.length)[i]! };
    }
    return g === "none" ? { state: "none", color: none } : { state: "uncovered" };
  }
  if (scale.type === "categories") {
    if (attr.key === TRANSIT_LEVEL_KEY && v === TRANSIT_UNKNOWN) return { state: "uncovered" };
    if (v !== null) {
      const hit = scale.entries.find((e) => e.value === String(v));
      return { state: "value", color: hit ? hit.color : scale.otherColor };
    }
    if ((attr.key === INDUSTRY_TOP_KEY || attr.key === INDUSTRY_SPEC_KEY) && get(INDUSTRY_COUNT_KEY) !== null) return { state: "none", color: none };
    return { state: "uncovered" };
  }
  if (v === null) return { state: "uncovered" };
  const breaks = scale.breaksByRes[res];
  if (!breaks) return { state: "value", color: gridBase(isDark).fill }; // 該級沒 stats：整層灰（同自動模式）
  const cs = colorsForBreaks(scale.colors, breaks.length);
  let i = 0;
  for (const b of breaks) if (Number(v) >= Math.fround(b)) i++;
  return { state: "value", color: cs[i]! };
}

/**
 * 逐格上色：cols 要含 columnsFor(attr) 的每一欄；回傳 n×4 的 RGBA（A：255 有值／沒有、0 未涵蓋）。
 * paint 為 null（沒選屬性、或這一級不提供）＝全部淡灰底、不加斜線，同自動模式 attr null。
 */
export function cellColors(
  paint: { attr: TerritoryAttribute; scale: ColorScale } | null, isDark: boolean, res: TerritoryRes,
  cols: Record<string, DecodedColumn>, n: number,
): Uint8Array {
  const out = new Uint8Array(n * 4);
  const rgbCache = new Map<string, [number, number, number]>();
  const rgb = (hex: string) => { let c = rgbCache.get(hex); if (!c) { c = hexToRgb(hex); rgbCache.set(hex, c); } return c; };
  const base = rgb(gridBase(isDark).fill);
  if (!paint) {
    for (let j = 0; j < n; j++) { out[j * 4] = base[0]; out[j * 4 + 1] = base[1]; out[j * 4 + 2] = base[2]; out[j * 4 + 3] = PLAIN_ALPHA; }
    return out;
  }
  const { attr, scale } = paint;
  let i = 0;
  const get = (key: string) => { const c = cols[key]; return c ? cellValue(c, i) : null; };
  for (; i < n; i++) {
    const p = paintCell(attr, scale, isDark, res, get);
    const c = p.state === "uncovered" ? base : rgb(p.color);
    out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2]; out[i * 4 + 3] = p.state === "uncovered" ? 0 : 255;
  }
  return out;
}
