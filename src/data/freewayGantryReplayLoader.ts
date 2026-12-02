/**
 * 國道車速回放（FWY-1）讀取端：index.json → 路網 GeoJSON（一次）→ 選到那天的 meta＋bin.gz。
 *
 * - 位置：`https://data.itsmigu.com/freeway-gantry/v1/`；開發時 `VITE_FREEWAY_GANTRY_BASE` 覆寫（只在 DEV 生效）。
 * - 前端只從 index.json 出發，不自己拼檔名；路徑一律相對 index.json，拒絕離開根目錄。
 * - bin.gz 由 DecompressionStream 解壓（上傳時不可加 Content-Encoding: gzip，見契約 §1），解壓後長度要等於 bytes_raw。
 * - 所有抓取掛 loadingRegistry；只載入選到的那一天，最近 4 天留在記憶體。
 */
import { withLoading } from "../lib/loadingRegistry";
import {
  DEFAULT_FREEWAY_GANTRY_ROOT, FREEWAY_GANTRY_DAY_SCHEMA, FREEWAY_GANTRY_INDEX_SCHEMA, SPEED_MISSING, VOLUME_MISSING,
  type FreewayGantryArraySpec, type FreewayGantryDay, type FreewayGantryDayMeta, type FreewayGantryIndex,
} from "./freewayGantryReplayTypes";

const FETCH_TIMEOUT_MS = 20_000;
const INDEX_TTL_MS = 5 * 60_000;
const DAY_CACHE_MAX = 4;

export function freewayGantryRoot(env: { DEV?: boolean; VITE_FREEWAY_GANTRY_BASE?: string } = import.meta.env): string {
  const configured = env.DEV ? env.VITE_FREEWAY_GANTRY_BASE?.trim() : "";
  const root = configured || DEFAULT_FREEWAY_GANTRY_ROOT;
  return root.endsWith("/") ? root : `${root}/`;
}

/** `<root>` + 相對路徑；拒絕絕對路徑、`..`、換 origin */
export function freewayGantryFileUrl(root: string, path: string): string {
  if (!path || path.startsWith("/") || path.includes("\\") || path.split("/").some((p) => p === ".." || p === ".")) {
    throw new Error(`國道車速資料路徑不合法：${path}`);
  }
  const base = new URL(root);
  const resolved = new URL(path, base);
  if (resolved.origin !== base.origin || !resolved.pathname.startsWith(base.pathname)) throw new Error(`國道車速資料路徑不可離開根目錄：${path}`);
  return resolved.href;
}

async function fetchResponse(url: string, noCache = false): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...(noCache ? { cache: "no-cache" as const } : {}), signal: controller.signal });
    if (!res.ok) throw new Error(`國道車速資料回應 ${res.status}：${url}`);
    // body 讀完才算完成，計時器包到讀完為止
    const buf = await res.arrayBuffer();
    return new Response(buf, { status: res.status, headers: res.headers });
  } catch (err) {
    if (controller.signal.aborted) throw new Error(`國道車速資料載入逾時：${url}`);
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

let indexCache: { root: string; at: number; p: Promise<FreewayGantryIndex> } | null = null;

export function fetchFreewayGantryIndex(root: string = freewayGantryRoot()): Promise<FreewayGantryIndex> {
  if (indexCache && indexCache.root === root && Date.now() - indexCache.at < INDEX_TTL_MS) return indexCache.p;
  const p = withLoading("freewayGantry:index", "載入國道車速日期清單", (async () => {
    const idx = await (await fetchResponse(freewayGantryFileUrl(root, "index.json"), true)).json() as FreewayGantryIndex;
    if (idx?.schema !== FREEWAY_GANTRY_INDEX_SCHEMA || !Array.isArray(idx.days) || !idx.network?.pairs?.path) {
      throw new Error("國道車速 index.json 格式不符");
    }
    return idx;
  })());
  indexCache = { root, at: Date.now(), p };
  p.catch(() => { if (indexCache?.p === p) indexCache = null; });
  return p;
}

const networkCache = new Map<string, Promise<GeoJSON.FeatureCollection>>();

/** 路網檔（檔名帶雜湊，內容不變）：門架對線形或門架點 */
export function fetchFreewayGantryNetwork(path: string, root: string = freewayGantryRoot()): Promise<GeoJSON.FeatureCollection> {
  const url = freewayGantryFileUrl(root, path);
  const hit = networkCache.get(url);
  if (hit) return hit;
  const p = withLoading(`freewayGantry:network:${path}`, "載入國道門架路網", (async () => {
    const fc = await (await fetchResponse(url)).json() as GeoJSON.FeatureCollection;
    if (fc?.type !== "FeatureCollection" || !Array.isArray(fc.features)) throw new Error("國道門架路網格式不符");
    return fc;
  })());
  networkCache.set(url, p);
  p.catch(() => networkCache.delete(url));
  return p;
}

function checkArray(spec: FreewayGantryArraySpec | undefined, bytes: number, name: string, elemBytes: number): FreewayGantryArraySpec {
  if (!spec || !Array.isArray(spec.shape) || spec.shape.length !== 3) throw new Error(`國道車速 ${name} 欄位缺漏`);
  const n = spec.shape[0] * spec.shape[1] * spec.shape[2];
  if (spec.length !== n || spec.offset % elemBytes !== 0 || spec.offset + n * elemBytes > bytes) throw new Error(`國道車速 ${name} 位置不符`);
  return spec;
}

/** 純函式：meta＋解壓後位元組 → 一天的資料（測試直接呼叫） */
export function decodeFreewayGantryDay(meta: FreewayGantryDayMeta, buf: ArrayBuffer): FreewayGantryDay {
  if (meta.schema !== FREEWAY_GANTRY_DAY_SCHEMA) throw new Error("國道車速當日 meta 格式不符");
  if (buf.byteLength !== meta.bin.bytes_raw) throw new Error("國道車速資料長度不符");
  const A = meta.arrays;
  const sp = checkArray(A.m05a_speed, buf.byteLength, "m05a_speed", 1);
  const pv = checkArray(A.m05a_volume, buf.byteLength, "m05a_volume", 2);
  const gv = checkArray(A.m03a_volume, buf.byteLength, "m03a_volume", 2);
  const vehicles = meta.vehicles.map((v) => v.code);
  const [P, V, T] = sp.shape;
  if (P !== meta.pairs.length || V !== vehicles.length || T !== meta.slots || gv.shape[0] !== meta.gantries.length) {
    throw new Error("國道車速陣列形狀與清單不符");
  }
  const speed = new Uint8Array(buf, sp.offset, sp.length);
  // 最後一個「任一門架對有車速」的時段（今天的包只到抓取當下）
  let lastSlotWithData = -1;
  for (let p = 0; p < P; p++) {
    for (let v = 0; v < V; v++) {
      const base = (p * V + v) * T;
      for (let s = T - 1; s > lastSlotWithData; s--) {
        if (speed[base + s] !== SPEED_MISSING) { lastSlotWithData = s; break; }
      }
    }
  }
  const pairVolume = new Uint16Array(buf, pv.offset, pv.length);
  const slotHasData = new Uint8Array(T);
  for (let i = 0; i < pairVolume.length; i++) {
    if (pairVolume[i] !== VOLUME_MISSING) slotHasData[i % T] = 1;
  }
  return {
    date: meta.date,
    provisional: !!meta.provisional,
    slots: T,
    vehicles,
    pairs: meta.pairs,
    gantries: meta.gantries,
    pairIndex: new Map(meta.pairs.map((id, i) => [id, i] as const)),
    gantryIndex: new Map(meta.gantries.map((id, i) => [id, i] as const)),
    speed,
    pairVolume,
    gantryVolume: new Uint16Array(buf, gv.offset, gv.length),
    lastSlotWithData,
    slotHasData,
  };
}

const dayCache = new Map<string, Promise<FreewayGantryDay>>();

/** 載入某一天（index 沒有這天回 null）。最近 4 天留在記憶體。 */
export function fetchFreewayGantryDay(index: FreewayGantryIndex, date: string, root: string = freewayGantryRoot()): Promise<FreewayGantryDay> | null {
  const entry = index.days.find((d) => d.date === date);
  if (!entry) return null;
  const key = `${root}|${entry.meta}`;
  const hit = dayCache.get(key);
  if (hit) {
    dayCache.delete(key);
    dayCache.set(key, hit);
    return hit;
  }
  const p = withLoading(`freewayGantry:day:${date}`, `載入國道車速 ${date}`, (async () => {
    const meta = await (await fetchResponse(freewayGantryFileUrl(root, entry.meta))).json() as FreewayGantryDayMeta;
    const res = await fetchResponse(freewayGantryFileUrl(root, entry.bin));
    if (!res.body) throw new Error("國道車速資料是空的");
    const buf = await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    return decodeFreewayGantryDay(meta, buf);
  })());
  dayCache.set(key, p);
  p.catch(() => dayCache.delete(key));
  while (dayCache.size > DAY_CACHE_MAX) dayCache.delete(dayCache.keys().next().value!);
  return p;
}
