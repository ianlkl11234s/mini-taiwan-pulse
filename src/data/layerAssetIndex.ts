/**
 * 統一發布線讀取端 v2（設計正本 pulse-data docs/release-line/SPEC.md §3、§4；ADR-0029）。
 *
 * 讀取端契約（與 pulse-data 發布端一字不差）：
 *   `<base>current.json`（根指標，每次重新驗證）
 *     → `{ schema_version, generated_at, shards: { "<country>": { path, sha256, bytes, entries } }, previous_root, event }`
 *   `<base><shards.tw.path>`（分片，immutable，驗 bytes／sha256）
 *     → `{ schema_version, shard, generated_at, entries: { "<asset_id>": LayerAssetEntry } }`
 *   資產絕對 URL = `<base>` + entry.path（路徑含 sha，可長快取）
 *
 * key 是成品 id（asset_id）。兩種查法：
 *   - `resolveAsset(assetId)` / `asset:<id>` 形式的 sourceUrl：只靠索引的新圖層，失敗＝error，不退回部署檔。
 *   - `resolveAssetUrl(url)`：舊呼叫點；以條目的 `legacy_url` 反查。已遷移（expected.json）的圖層索引讀不到時
 *     退回部署時版本並警告。
 * 哪些圖層由索引供應，由索引的 `legacy_url` 決定（發布到索引就生效，不必再發網站版本）；
 * 編譯進去的 MIGRATED_ASSET_KEYS 只用來判斷「索引讀不到時要不要顯示警告」。
 *
 * 啟動時（main.tsx）載入一次；`resolveAssetUrl()` 是同步查表，所以 PMTiles 的 addSource 可以維持同步。
 *
 * ⚠️ `/embed` 不在試點內：embed 是獨立 entry（embed.html），不會呼叫 `loadLayerAssetIndex()`，
 * 遷移清單內的 key 一律走 fallback＝同源部署時版本，與遷移前行為完全相同。
 */
import { withLoading } from "../lib/loadingRegistry";
import { cachedOnce } from "../lib/loaderCache";
import expectedJson from "./layerAssetIndex.expected.json";

export const LAYER_ASSET_SCHEMA = "pulse-datasets-index-v1";
export const DEFAULT_LAYER_ASSET_BASE = "https://data.itsmigu.com/datasets/v1/";
export const LAYER_ASSET_FETCH_TIMEOUT_MS = 8_000;
/** GeoJSON 在這個大小以內才於前端驗 bytes 與 sha256（SPEC §4.1）。 */
export const GEOJSON_VERIFY_MAX_BYTES = 5 * 1024 * 1024;
export const LAYER_ASSET_INDEX_TASK_ID = "layer-asset-index";
export const LAYER_ASSET_INDEX_LABEL = "圖層資料索引";
export const DEFAULT_COUNTRY_SHARD = "tw";
/** 只靠索引供應的圖層，manifest `sourceUrl` 寫成 `asset:<asset_id>`。 */
export const INDEX_ONLY_URL_PREFIX = "asset:";

/** SPEC §4.2 的三種使用者可見訊息。 */
export const ASSET_MESSAGE = {
  indexFailed: "資料索引載入失敗，請重新整理",
  entryMissing: "索引缺少此圖層",
  verifyFailed: "資料檔驗證失敗",
  deployFallback: "部署時版本（資料索引未載入）",
} as const;

export interface LayerAssetChange {
  rows_before?: number | null;
  rows_after?: number | null;
  /** 首版沒有上一版可比 → null（資訊卡不顯示新增／刪除／修改） */
  added?: number | null;
  removed?: number | null;
  /** 實質修改筆數（發布端已排除無意義的欄位抖動） */
  modified?: number | null;
  /** 正本表裡沒有座標、所以沒畫在地圖上的筆數（0／缺＝全部有座標） */
  rows_no_geometry?: number | null;
}

export interface LayerAssetRelease {
  seq: number;
  released_at: string | null;
  data_as_of?: string | null;
  change?: LayerAssetChange | null;
  approval?: string | null;
  rolled_back_from?: number | null;
}

export interface LayerAssetPrevious {
  seq: number;
  path: string;
  sha256: string;
  bytes: number;
  rows?: number | null;
  released_at?: string;
  data_as_of?: string | null;
  change?: LayerAssetChange | null;
}

export interface LayerAssetEntry {
  /** 條目 key（成品 id）；讀入時由 key 補上 */
  asset_id: string;
  dataset_id?: string;
  kind: "geojson" | "pmtiles";
  /** 相對 `<base>`，例：`assets/<asset_id>/<sha>.geojson` */
  path: string;
  sha256: string;
  bytes: number;
  rows?: number | null;
  content_type?: string;
  pmtiles?: { source_layer?: string; minzoom?: number; maxzoom?: number } | null;
  /** 使用這份成品的網站圖層 key（LayerVisibility key） */
  layers?: string[];
  /** 舊相對網址（已遷移圖層的 manifest sourceUrl） */
  legacy_url?: string | null;
  release?: LayerAssetRelease | null;
  previous?: LayerAssetPrevious | null;
  source?: { label?: string; url?: string } | null;
}

export interface LayerAssetShard {
  schema_version: typeof LAYER_ASSET_SCHEMA;
  shard: string;
  generated_at: string;
  entries: Record<string, LayerAssetEntry>;
}

export interface LayerAssetIndex {
  schema_version: typeof LAYER_ASSET_SCHEMA;
  generated_at: string;
  /** 已載入的國家分片 */
  shards: Record<string, LayerAssetShard>;
  /** 所有已載入分片的條目（asset_id → entry） */
  entries: Record<string, LayerAssetEntry>;
}

interface ShardRef { path: string; sha256: string; bytes: number; entries?: number }

interface LayerAssetRoot {
  schema_version: string;
  generated_at: string;
  shards: Record<string, ShardRef>;
  external?: Record<string, unknown>;
  previous_root?: string | null;
  event?: unknown;
}

export type AssetErrorCode = "index" | "missing" | "verify" | "pending";

export type ResolvedAsset =
  | { url: string; source: "cdn"; entry: LayerAssetEntry }
  | { url: string; source: "fallback"; reason: string }
  | { url: string; source: "legacy" }
  /** 只靠索引的圖層拿不到成品：不可畫空圖。url 為空字串。pending＝索引還在載入。 */
  | { url: ""; source: "error"; code: AssetErrorCode; reason: string; message: string };

/** 已遷移（應由索引供應）的舊相對 URL。只列 key，不含版本；索引讀不到時用來決定要不要警告。 */
export const MIGRATED_ASSET_KEYS: ReadonlySet<string> = new Set(expectedJson.keys);

export function isIndexOnlyUrl(url: string): boolean {
  return url.startsWith(INDEX_ONLY_URL_PREFIX);
}

export function indexOnlyAssetId(url: string): string {
  return url.slice(INDEX_ONLY_URL_PREFIX.length);
}

export function layerAssetBase(): string {
  const configured = import.meta.env.VITE_LAYER_ASSET_BASE?.trim();
  const base = configured || DEFAULT_LAYER_ASSET_BASE;
  return base.endsWith("/") ? base : `${base}/`;
}

/** `<base>` + 相對 path；拒絕離開 base 的路徑（絕對路徑、`..`、換 origin）。 */
export function layerAssetUrl(base: string, path: string): string {
  if (!path || path.startsWith("/") || path.includes("\\")) throw new Error("圖層資料索引 path 不合法");
  const root = new URL(base);
  const resolved = new URL(path, root);
  if (resolved.origin !== root.origin || !resolved.pathname.startsWith(root.pathname) || resolved.username || resolved.password) {
    throw new Error("圖層資料索引 path 不可離開版本根目錄");
  }
  return resolved.href;
}

export async function sha256Hex(bytes: ArrayBuffer): Promise<string> {
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))]
    .map((value) => value.toString(16).padStart(2, "0")).join("");
}

const SHA256_RE = /^[0-9a-f]{64}$/;

/** 伺服器有回應但狀態不對（404 等）：重試也不會好，直接失敗。 */
class LayerAssetHttpError extends Error {}

/** 斷線、逾時或 5xx 時再抓一次；索引只在開站時載入，一次沒抓到整站就退回舊路徑。 */
async function fetchBytes(url: string, noCache: boolean): Promise<ArrayBuffer> {
  try {
    return await fetchBytesOnce(url, noCache);
  } catch (error) {
    if (error instanceof LayerAssetHttpError) throw error;
    return await fetchBytesOnce(url, noCache);
  }
}

async function fetchBytesOnce(url: string, noCache: boolean): Promise<ArrayBuffer> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), LAYER_ASSET_FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, { ...(noCache ? { cache: "no-cache" as const } : {}), signal: controller.signal });
    if (!response.ok) {
      const message = `圖層資料索引回應 ${response.status}`;
      throw response.status < 500 ? new LayerAssetHttpError(message) : new Error(message);
    }
    return await response.arrayBuffer();
  } catch (error) {
    if (controller.signal.aborted) throw new Error("圖層資料索引載入逾時");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function parseJson(bytes: ArrayBuffer): unknown {
  try { return JSON.parse(new TextDecoder().decode(bytes)); }
  catch { throw new Error("圖層資料索引 JSON 格式不符"); }
}

function isEntry(value: unknown): value is LayerAssetEntry {
  const e = value as LayerAssetEntry | null;
  return !!e && typeof e === "object"
    && (e.kind === "geojson" || e.kind === "pmtiles")
    && typeof e.path === "string" && typeof e.sha256 === "string" && SHA256_RE.test(e.sha256)
    && Number.isInteger(e.bytes) && e.bytes > 0
    && (e.layers === undefined || (Array.isArray(e.layers) && e.layers.every((k) => typeof k === "string")))
    && (e.legacy_url == null || typeof e.legacy_url === "string");
}

function parseRoot(value: unknown): LayerAssetRoot {
  const root = value as LayerAssetRoot | null;
  if (!root || root.schema_version !== LAYER_ASSET_SCHEMA || !root.shards || typeof root.shards !== "object") {
    throw new Error("圖層資料索引指標 schema_version 不符");
  }
  return root;
}

/** 抓根指標（不經快取：每次重新驗證）。 */
export async function fetchLayerAssetRoot(base: string = layerAssetBase()): Promise<LayerAssetRoot> {
  return parseRoot(parseJson(await fetchBytes(`${base}current.json`, true)));
}

/** 抓單一國家分片：依根指標驗 bytes／sha256／schema／越界 path。 */
export async function fetchLayerAssetShard(base: string, root: LayerAssetRoot, country: string): Promise<LayerAssetShard> {
  const ref = root.shards[country];
  if (!ref || typeof ref.path !== "string") throw new Error(`圖層資料索引缺少分片：${country}`);
  if (typeof ref.sha256 !== "string" || !SHA256_RE.test(ref.sha256)) throw new Error("圖層資料索引分片 sha256 不合法");
  const bytes = await fetchBytes(layerAssetUrl(base, ref.path), false);
  if (Number.isInteger(ref.bytes) && ref.bytes > 0 && bytes.byteLength !== ref.bytes) throw new Error("圖層資料索引分片大小不符");
  if (await sha256Hex(bytes) !== ref.sha256) throw new Error("圖層資料索引分片 SHA-256 不符");
  const shard = parseJson(bytes) as LayerAssetShard;
  if (shard?.schema_version !== LAYER_ASSET_SCHEMA || !shard.entries || typeof shard.entries !== "object") {
    throw new Error("圖層資料索引分片 schema_version 不符");
  }
  if (shard.shard !== country) throw new Error(`圖層資料索引分片名稱不符：${country}`);
  for (const [key, entry] of Object.entries(shard.entries)) {
    // 不認得的成品種類（例如日後新增的格式、沒有網站圖層的資料）→ 略過該條目，不拖累整份索引
    const kind = (entry as { kind?: unknown } | null)?.kind;
    if (entry && typeof entry === "object" && typeof kind === "string" && kind !== "geojson" && kind !== "pmtiles") {
      console.warn(`[layer-asset-index] 略過不認得的成品種類 ${kind}：${key}`);
      delete shard.entries[key];
      continue;
    }
    if (!isEntry(entry)) throw new Error(`圖層資料索引條目不合法：${key}`);
    layerAssetUrl(base, entry.path); // 越界 path 整份拒收
    if (entry.previous?.path) layerAssetUrl(base, entry.previous.path);
    entry.asset_id = key;
  }
  return shard;
}

/** 把分片併成一份索引；asset_id、legacy_url 在分片之間不可重複（發布端測試也檢查）。 */
export function mergeShards(shards: Record<string, LayerAssetShard>, generatedAt: string): LayerAssetIndex {
  const entries: Record<string, LayerAssetEntry> = {};
  const legacy = new Set<string>();
  for (const shard of Object.values(shards)) {
    for (const [id, entry] of Object.entries(shard.entries)) {
      if (entries[id]) throw new Error(`圖層資料索引成品 id 重複：${id}`);
      if (entry.legacy_url) {
        if (legacy.has(entry.legacy_url)) throw new Error(`圖層資料索引 legacy_url 重複：${entry.legacy_url}`);
        legacy.add(entry.legacy_url);
      }
      entries[id] = entry;
    }
  }
  return { schema_version: LAYER_ASSET_SCHEMA, generated_at: generatedAt, shards, entries };
}

/** 抓根指標 → 抓各國分片（預設只有 tw）→ 驗證並合併。不經快取，給 loader 與測試用。 */
export async function fetchLayerAssetIndex(
  base: string = layerAssetBase(),
  countries: readonly string[] = [DEFAULT_COUNTRY_SHARD],
): Promise<LayerAssetIndex> {
  const root = await fetchLayerAssetRoot(base);
  const loaded = await Promise.all(countries.map(async (c) => [c, await fetchLayerAssetShard(base, root, c)] as const));
  return mergeShards(Object.fromEntries(loaded), root.generated_at);
}

type IndexState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; base: string; root: LayerAssetRoot; index: LayerAssetIndex; legacy: Map<string, LayerAssetEntry> }
  | { status: "failed"; error: string };

let state: IndexState = { status: "idle" };
const readyListeners = new Set<() => void>();
const failedListeners = new Set<() => void>();
const storeListeners = new Set<() => void>();
let storeVersion = 0;

function bumpStore() {
  storeVersion += 1;
  for (const l of [...storeListeners]) l();
}

/** React 用（useSyncExternalStore）：索引狀態或各圖層狀態變動時通知。 */
export function subscribeLayerAssetStore(cb: () => void): () => void {
  storeListeners.add(cb);
  return () => { storeListeners.delete(cb); };
}
export function getLayerAssetStoreVersion(): number {
  return storeVersion;
}

function legacyMapOf(index: LayerAssetIndex): Map<string, LayerAssetEntry> {
  const map = new Map<string, LayerAssetEntry>();
  for (const entry of Object.values(index.entries)) if (entry.legacy_url) map.set(entry.legacy_url, entry);
  return map;
}

export function isLayerAssetIndexReady(): boolean {
  return state.status === "ready";
}

/**
 * 索引載入成功時通知（PMTiles 用來把開站時以 fallback 建立的 source 換成 CDN）。
 * 已 ready 時於下一個 microtask 呼叫。回傳取消函式；載入失敗則永遠不會呼叫。
 */
export function onLayerAssetIndexReady(cb: () => void): () => void {
  let active = true;
  const fire = () => { if (active) cb(); };
  if (state.status === "ready") {
    queueMicrotask(fire);
  } else {
    readyListeners.add(fire);
  }
  return () => {
    active = false;
    readyListeners.delete(fire);
  };
}

/**
 * 索引載入失敗時通知（只靠索引的 PMTiles 圖層要在這時標失敗，不能一直等下去變空圖）。
 * 已失敗時於下一個 microtask 呼叫。回傳取消函式。
 */
export function onLayerAssetIndexFailed(cb: () => void): () => void {
  let active = true;
  const fire = () => { if (active) cb(); };
  if (state.status === "failed") queueMicrotask(fire);
  else failedListeners.add(fire);
  return () => {
    active = false;
    failedListeners.delete(fire);
  };
}

const loadOnce = cachedOnce<LayerAssetIndex>(() => {
  const base = layerAssetBase();
  state = { status: "loading" };
  bumpStore();
  const p = withLoading(LAYER_ASSET_INDEX_TASK_ID, LAYER_ASSET_INDEX_LABEL, (async () => {
    const root = await fetchLayerAssetRoot(base);
    const shard = await fetchLayerAssetShard(base, root, DEFAULT_COUNTRY_SHARD);
    return { root, index: mergeShards({ [DEFAULT_COUNTRY_SHARD]: shard }, root.generated_at) };
  })());
  return p.then(
    ({ root, index }) => {
      state = { status: "ready", base, root, index, legacy: legacyMapOf(index) };
      bumpStore();
      const listeners = [...readyListeners];
      readyListeners.clear();
      for (const l of listeners) {
        try { l(); } catch (error) { console.warn("[layer-asset-index] ready listener 失敗：", error); }
      }
      return index;
    },
    (error: unknown) => {
      state = { status: "failed", error: error instanceof Error ? error.message : String(error) };
      bumpStore();
      console.warn("[layer-asset-index] 載入失敗，遷移清單內的圖層改用部署時版本：", error);
      const failed = [...failedListeners];
      failedListeners.clear();
      for (const l of failed) {
        try { l(); } catch (e) { console.warn("[layer-asset-index] failed listener 失敗：", e); }
      }
      throw error;
    },
  );
}, Number.POSITIVE_INFINITY);

/**
 * 啟動時呼叫一次（失敗也 resolve，不讓開站流程 reject）。失敗以 loadingRegistry「fail」結束，
 * 右上載入狀態條會顯示「載入失敗 · 圖層資料索引」。
 */
export async function loadLayerAssetIndex(): Promise<void> {
  try { await loadOnce(); } catch { /* 狀態已記在 state，resolver 走 fallback／error */ }
}

/**
 * 其他國家的分片：索引 ready 後才可呼叫；已載入的不重抓；根指標沒有這個國家（還沒發布）→ no-op。
 * 分片本身載入失敗時拋出，不影響已載入的資料。
 */
export async function loadLayerAssetShard(country: string): Promise<void> {
  await loadLayerAssetIndex();
  if (state.status !== "ready" || state.index.shards[country] || !state.root.shards[country]) return;
  const shard = await fetchLayerAssetShard(state.base, state.root, country);
  const index = mergeShards({ ...state.index.shards, [country]: shard }, state.index.generated_at);
  state = { ...state, index, legacy: legacyMapOf(index) };
  bumpStore();
}

/** 測試用：清掉索引狀態與快取。 */
export function resetLayerAssetIndex(): void {
  loadOnce.invalidate();
  readyListeners.clear();
  failedListeners.clear();
  state = { status: "idle" };
  layerStatus.clear();
  bumpStore();
}

function indexOnlyError(code: AssetErrorCode, reason: string, message: string): ResolvedAsset {
  return { url: "", source: "error", code, reason, message };
}

/** 成品 id → 解析結果。只靠索引的圖層用；沒有部署檔可退，所以失敗一律是 error。 */
export function resolveAsset(assetId: string): ResolvedAsset {
  if (state.status === "ready") {
    const entry = state.index.entries[assetId];
    if (entry) return { url: layerAssetUrl(state.base, entry.path), source: "cdn", entry };
    return indexOnlyError("missing", `索引缺少成品：${assetId}`, ASSET_MESSAGE.entryMissing);
  }
  if (state.status === "failed") return indexOnlyError("index", `索引載入失敗：${state.error}`, ASSET_MESSAGE.indexFailed);
  return indexOnlyError("pending", "索引尚未載入", ASSET_MESSAGE.indexFailed);
}

export function resolveAssetUrl(url: string): ResolvedAsset {
  if (isIndexOnlyUrl(url)) return resolveAsset(indexOnlyAssetId(url));
  if (state.status === "ready") {
    const entry = state.legacy.get(url);
    if (entry) return { url: layerAssetUrl(state.base, entry.path), source: "cdn", entry };
  }
  if (!MIGRATED_ASSET_KEYS.has(url)) return { url, source: "legacy" };
  const reason = state.status === "ready" ? "索引缺少此條目"
    : state.status === "failed" ? `索引載入失敗：${state.error}`
    : "索引尚未載入";
  return { url, source: "fallback", reason };
}

/** 既有呼叫點的薄包裝：只要 URL 字串。 */
export function resolveAssetUrlString(url: string): string {
  return resolveAssetUrl(url).url;
}

/** 資料檔驗證失敗（bytes／sha256 不符）：訊息直接給使用者看。 */
export class AssetVerifyError extends Error {
  constructor(detail: string) {
    super(`${ASSET_MESSAGE.verifyFailed}（${detail}）`);
    this.name = "AssetVerifyError";
  }
}

/**
 * 依 resolver 結果下載 GeoJSON；走 CDN 且 ≤ 5 MB 時驗 bytes 與 sha256。
 * 失敗一律 throw，由呼叫端以 loadingRegistry 失敗結束。
 */
export async function fetchResolvedGeojson(resolved: ResolvedAsset): Promise<GeoJSON.FeatureCollection> {
  if (resolved.source === "error") throw new Error(resolved.message);
  const res = await fetch(resolved.url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if (resolved.source !== "cdn" || resolved.entry.bytes > GEOJSON_VERIFY_MAX_BYTES) {
    return (await res.json()) as GeoJSON.FeatureCollection;
  }
  const bytes = await res.arrayBuffer();
  if (bytes.byteLength !== resolved.entry.bytes) throw new AssetVerifyError("大小與索引不符");
  if (await sha256Hex(bytes) !== resolved.entry.sha256) throw new AssetVerifyError("SHA-256 與索引不符");
  return JSON.parse(new TextDecoder().decode(bytes)) as GeoJSON.FeatureCollection;
}

// ─── 圖層層級狀態（資訊卡、載入狀態用）─────────────────────────────────────

/** overlayManager 回報某圖層目前吃的是哪種來源；資訊卡據此顯示「部署時版本」或錯誤，不必知道 overlay 細節。 */
export type LayerAssetStatus =
  | { kind: "fallback"; message: string }
  | { kind: "error"; code: AssetErrorCode; message: string };

const layerStatus = new Map<string, LayerAssetStatus>();

export function reportLayerAssetStatus(layerKey: string, status: LayerAssetStatus | null): void {
  const prev = layerStatus.get(layerKey);
  if (!status) {
    if (!prev) return;
    layerStatus.delete(layerKey);
  } else {
    if (prev?.kind === status.kind && prev.message === status.message) return;
    layerStatus.set(layerKey, status);
  }
  bumpStore();
}

export function getLayerAssetStatus(layerKey: string): LayerAssetStatus | null {
  return layerStatus.get(layerKey) ?? null;
}

/** 某圖層（LayerVisibility key）在索引裡的主要成品；沒有 → null（資訊卡不顯示版本區）。 */
export function getLayerAssetEntry(layerKey: string): LayerAssetEntry | null {
  if (state.status !== "ready") return null;
  const hits = Object.values(state.index.entries).filter((e) => e.layers?.includes(layerKey));
  if (hits.length === 0) return null;
  // 主要成品的 id 等於 dataset_id（沒有 `__` 後綴）
  return hits.find((e) => !e.asset_id.includes("__")) ?? hits[0]!;
}
