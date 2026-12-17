/**
 * 3D 圖層（Three.js 光柱）吃圖例的「類別」篩選（RV-F039、RV-F045）。
 *
 * 2D 點層靠 Mapbox filter（`categoryFilterExpr`）；Three.js 沒有 filter，
 * 所以在這裡用同一份規格表（`CATEGORY_FILTERS`）與同一個 bitmask 算「這一列留不留」，
 * 兩邊的判斷必須一致：全選＝不篩（連缺值也留）、全關＝全部不畫、
 * 不在選項內的值歸「其他」（規格有 `other` 才算一個選項）。
 *
 * 讀 mask 一律從 store 現值取（render loop 每幀讀，不進 React deps，也與 currentTime 無關）。
 */
import { allMultiSelectBitmask } from "./multiSelectMapbox";
import { CATEGORY_FILTERS, categoryDefs, categoryMaskKey, categoryParamOptions, type CategoryFilterDef } from "./categoryFilters";
import { layerParamsStore } from "../state/layerParamsStore";
import { encodeKeyOverlay } from "../layers/layerParamsAccess";

function valuesOf(value: string | readonly string[]): readonly string[] {
  return typeof value === "string" ? [value] : value;
}

/** 單一值在 mask 下是否保留；規則逐項對齊 `categoryFilterExpr` */
export function categoryMaskAllows(def: CategoryFilterDef, mask: number | undefined, value: unknown): boolean {
  const ids = categoryParamOptions(def).map((o) => o.value);
  const all = allMultiSelectBitmask(ids);
  const m = mask === undefined || !Number.isFinite(mask) ? all : Math.trunc(mask) & all;
  if (m === all) return true;
  if (m === 0) return false;
  const s = String(value ?? "");
  const idx = def.options.findIndex((o) => valuesOf(o.value).includes(s));
  if (idx >= 0) return (m & (1 << idx)) !== 0;
  return def.other !== undefined && (m & (1 << def.options.length)) !== 0;
}

function firstDef(layerKey: string): CategoryFilterDef | null {
  const entry = CATEGORY_FILTERS[layerKey];
  return entry ? (categoryDefs(entry)[0] ?? null) : null;
}

/** 目前 store 裡該圖層第一組類別篩選的 bitmask（沒有規格回 undefined＝不篩） */
export function layerCategoryMask(layerKey: string): number | undefined {
  const def = firstDef(layerKey);
  if (!def) return undefined;
  return encodeKeyOverlay(layerKey, layerParamsStore.getParams(layerKey))[categoryMaskKey(layerKey, def)];
}

/**
 * 依圖層的類別規格與 mask 過濾資料列。全選時回傳**同一個陣列**（呼叫端用 identity 判斷要不要重建）。
 */
export function filterRowsByCategory<T>(layerKey: string, rows: readonly T[], getValue: (row: T) => unknown, mask: number | undefined): readonly T[] {
  const def = firstDef(layerKey);
  if (!def) return rows;
  const all = allMultiSelectBitmask(categoryParamOptions(def).map((o) => o.value));
  if (mask === undefined || !Number.isFinite(mask) || (Math.trunc(mask) & all) === all) return rows;
  return rows.filter((r) => categoryMaskAllows(def, mask, getValue(r)));
}

/**
 * 帶快取的過濾：同一份 rows＋同一個 mask 回同一個陣列（beam 圖層以陣列 identity 判斷資料是否換過）。
 */
export function createCategoryFilterMemo<T>(layerKey: string, getValue: (row: T) => unknown) {
  let lastRows: readonly T[] | null = null;
  let lastMask: number | undefined;
  let lastOut: readonly T[] = [];
  return (rows: readonly T[], mask: number | undefined): readonly T[] => {
    if (rows === lastRows && mask === lastMask) return lastOut;
    lastRows = rows;
    lastMask = mask;
    lastOut = filterRowsByCategory(layerKey, rows, getValue, mask);
    return lastOut;
  };
}
