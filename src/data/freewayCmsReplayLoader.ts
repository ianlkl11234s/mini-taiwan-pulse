/**
 * 國道看板文字回放（FWY-5）讀取端：index.json → 選到那天的日檔（純 JSON）。
 *
 * - 位置：`https://data.itsmigu.com/freeway-cms/v1/`；開發時 `VITE_FREEWAY_CMS_BASE` 覆寫（只在 DEV 生效）。
 * - 前端只從 index.json 出發，不自己拼檔名；路徑一律相對 index.json，拒絕離開根目錄。
 * - 所有抓取掛 loadingRegistry；只載入選到的那一天，最近 4 天留在記憶體。
 */
import { withLoading } from "../lib/loadingRegistry";
import {
  DEFAULT_FREEWAY_CMS_ROOT, FREEWAY_CMS_INDEX_SCHEMA, decodeFreewayCmsDay,
  type FreewayCmsDay, type FreewayCmsDayFile, type FreewayCmsIndex,
} from "./freewayCmsReplayTypes";

const FETCH_TIMEOUT_MS = 20_000;
const INDEX_TTL_MS = 5 * 60_000;
const DAY_CACHE_MAX = 4;

export function freewayCmsRoot(env: { DEV?: boolean; VITE_FREEWAY_CMS_BASE?: string } = import.meta.env): string {
  const configured = env.DEV ? env.VITE_FREEWAY_CMS_BASE?.trim() : "";
  const root = configured || DEFAULT_FREEWAY_CMS_ROOT;
  return root.endsWith("/") ? root : `${root}/`;
}

/** `<root>` + 相對路徑；拒絕絕對路徑、`..`、換 origin */
export function freewayCmsFileUrl(root: string, path: string): string {
  if (!path || path.startsWith("/") || path.includes("\\") || path.split("/").some((p) => p === ".." || p === ".")) {
    throw new Error(`國道看板資料路徑不合法：${path}`);
  }
  const base = new URL(root);
  const resolved = new URL(path, base);
  if (resolved.origin !== base.origin || !resolved.pathname.startsWith(base.pathname)) throw new Error(`國道看板資料路徑不可離開根目錄：${path}`);
  return resolved.href;
}

async function fetchJson<T>(url: string, noCache = false): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...(noCache ? { cache: "no-cache" as const } : {}), signal: controller.signal });
    if (!res.ok) throw new Error(`國道看板資料回應 ${res.status}：${url}`);
    return await res.json() as T;
  } catch (err) {
    if (controller.signal.aborted) throw new Error(`國道看板資料載入逾時：${url}`);
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

let indexCache: { root: string; at: number; p: Promise<FreewayCmsIndex> } | null = null;

export function fetchFreewayCmsIndex(root: string = freewayCmsRoot()): Promise<FreewayCmsIndex> {
  if (indexCache && indexCache.root === root && Date.now() - indexCache.at < INDEX_TTL_MS) return indexCache.p;
  const p = withLoading("freewayCms:index", "載入國道看板日期清單", (async () => {
    const idx = await fetchJson<FreewayCmsIndex>(freewayCmsFileUrl(root, "index.json"), true);
    if (idx?.schema !== FREEWAY_CMS_INDEX_SCHEMA || !Array.isArray(idx.days)) throw new Error("國道看板 index.json 格式不符");
    return idx;
  })());
  indexCache = { root, at: Date.now(), p };
  p.catch(() => { if (indexCache?.p === p) indexCache = null; });
  return p;
}

const dayCache = new Map<string, Promise<FreewayCmsDay>>();

/** 載入某一天（index 沒有這天回 null）。最近 4 天留在記憶體。 */
export function fetchFreewayCmsDay(index: FreewayCmsIndex, date: string, root: string = freewayCmsRoot()): Promise<FreewayCmsDay> | null {
  const entry = index.days.find((d) => d.date === date);
  if (!entry) return null;
  const key = `${root}|${entry.file}`;
  const hit = dayCache.get(key);
  if (hit) {
    dayCache.delete(key);
    dayCache.set(key, hit);
    return hit;
  }
  const p = withLoading(`freewayCms:day:${date}`, `載入國道看板 ${date}`, (async () => {
    const file = await fetchJson<FreewayCmsDayFile>(freewayCmsFileUrl(root, entry.file));
    return decodeFreewayCmsDay(file);
  })());
  dayCache.set(key, p);
  p.catch(() => dayCache.delete(key));
  while (dayCache.size > DAY_CACHE_MAX) dayCache.delete(dayCache.keys().next().value!);
  return p;
}
