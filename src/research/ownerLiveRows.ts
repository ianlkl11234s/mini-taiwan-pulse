import { supabase } from "../lib/supabase";
import { withLoading } from "../lib/loadingRegistry";
import { registerOwnerGateReset } from "../lib/ownerGateRevoke";
import { isMissingRpc } from "../data/liveIncidentsLoader";

/**
 * ADR-0028 B 軌：MCP 透過「站主已登入、已允許 Agent 連線」的這個分頁，分段取回站主限定即時圖層
 * （即時 119 fire119Live、警廣即時路況 pbsRoadEventsLive）。
 *
 * - 身分：只用本分頁的 supabase client（站主 session）；後端 enforce_layer_access 照舊判斷，非站主回 42501。
 *   分頁端先看 lockedKeys（非站主／未登入時這兩層一定在內），命中就回 OWNER_ONLY、不呼叫 RPC；**不降級成 anon**。
 * - 一次讀取只呼叫 RPC 一次：第一段（offset 0、沒帶 snapshotId）抓一次存成短命快照，之後各段帶 snapshotId 從快照切，
 *   避免 RPC（VOLATILE、每次寫 access_audit_log）被逐段重打、列在段與段之間移位。
 * - 欄位只從白名單挑（與 gis-platform research-gateway OWNER_LIVE_LAYERS 相同）；不給 location_text、units、hospital、
 *   目的地座標、status_history（C1 §4.3.6：逐筆地點與救護車代號不外送）。
 * - 每段的列是純量陣列，100 列一個 block，整段控制在約 200 KiB（低於 relay 256 KiB；每容器 ≤100 項照舊）。
 * - 撤權（登出）、重新連線、逾時（2 分鐘）時清掉快照。
 *
 * 協定（gateway `read_owner_live`）：
 *   請求 { layer, sinceMinutes 60–360, fields[], offset, snapshotId? }
 *   回應 { layer, sinceMinutes, snapshotId, fields, offset, nextOffset|null, total, truncated, generatedAt, blocks }
 */

export const OWNER_LIVE_LAYERS = {
  fire119Live: {
    rpc: "get_fire119_live",
    label: "即時 119 案件（Agent 讀取）",
    maxRows: 5000,
    fields: ["incident_key", "county", "category", "status", "received_at", "updated_at", "last_seen_at", "geom_precision", "town_code", "road_key", "lon", "lat"],
  },
  pbsRoadEventsLive: {
    rpc: "get_pbs_road_events_live",
    label: "警廣即時路況（Agent 讀取）",
    maxRows: 3000,
    fields: ["uid", "category", "status", "roadtype", "area", "direction", "happened_at", "first_seen_at", "last_seen_at", "comment", "lon", "lat"],
  },
} as const;
export type OwnerLiveLayer = keyof typeof OWNER_LIVE_LAYERS;
type Cell = string | number | boolean | null;

export const OWNER_LIVE_SNAPSHOT_TTL_MS = 120_000;
const MAX_SNAPSHOTS = 2;
const BLOCK_ROWS = 100;
/** 每段列資料的位元組預算（低於 relay 256 KiB，留給外層欄位與 JSON 包裝） */
export const OWNER_LIVE_PAGE_BUDGET_BYTES = 200 * 1024;
const MAX_CELL_LENGTH = 1000;
/** 警廣 comment 是文字描述，截短避免單段被少數長文塞滿 */
const MAX_COMMENT_LENGTH = 300;

type Snapshot = { id: string; layer: OwnerLiveLayer; sinceMinutes: number; createdAt: number; generatedAt: string | null; truncated: boolean; records: Record<string, Cell>[] };
const snapshots = new Map<string, Snapshot>();

/** 每次清空快取就加一；進行中的 RPC 回來時以此判斷「等待期間是否撤權／斷線」，避免把站主資料寫回快取。 */
let snapshotGeneration = 0;
export function clearOwnerLiveSnapshots(): void { snapshotGeneration += 1; snapshots.clear(); }
// 撤權：這兩層新上鎖（登出、tier 變更）時立刻丟掉已取回的站主資料
registerOwnerGateReset(Object.keys(OWNER_LIVE_LAYERS), () => clearOwnerLiveSnapshots());

export type OwnerLiveRpc = (rpc: string, sinceMinutes: number, label: string, layer: OwnerLiveLayer) => Promise<{ data: unknown; error: { code?: string; message?: string } | null; status?: number }>;

const defaultRpc: OwnerLiveRpc = async (rpc, sinceMinutes, label, layer) => {
  const { data, error, status } = await withLoading(`agent:owner-live:${layer}`, label, supabase.rpc(rpc, { p_since_minutes: sinceMinutes }));
  return { data, error: error ? { code: String(error.code ?? ""), message: error.message } : null, status };
};

function fail(code: string): never { throw new Error(code); }

function text(value: unknown, max = MAX_CELL_LENGTH): string | null {
  if (typeof value !== "string") return value === null || value === undefined ? null : typeof value === "number" && Number.isFinite(value) ? String(value) : null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}
function coord(geometry: unknown): [number, number] | null {
  const g = geometry as { type?: unknown; coordinates?: unknown } | null;
  if (!g || g.type !== "Point" || !Array.isArray(g.coordinates)) return null;
  const [x, y] = g.coordinates as unknown[];
  if (typeof x !== "number" || typeof y !== "number" || !Number.isFinite(x) || !Number.isFinite(y) || (x === 0 && y === 0)) return null;
  return [Math.round(x * 1e6) / 1e6, Math.round(y * 1e6) / 1e6];
}

/** RPC 的 FeatureCollection → 白名單欄位的扁平紀錄（純函式，測試用）。無座標保留 lon/lat=null，不丟列、不補 0。 */
export function projectOwnerLiveFeatures(layer: OwnerLiveLayer, raw: unknown): { records: Record<string, Cell>[]; truncated: boolean; generatedAt: string | null } {
  const obj = (raw ?? {}) as { features?: unknown; meta?: Record<string, unknown> };
  const features = Array.isArray(obj.features) ? obj.features as { geometry?: unknown; properties?: Record<string, unknown> }[] : [];
  const records: Record<string, Cell>[] = [];
  for (const feature of features) {
    const p = feature?.properties ?? {};
    if (layer === "fire119Live") {
      const key = text(p.incident_key);
      if (!key) continue;
      const precision = text(p.geom_precision);
      // 與網站 normalizeFire119 相同：只有 exact／fuzzy／road 的點才算位置（road 是路段中點，不是事發地）
      const point = precision === "exact" || precision === "fuzzy" || precision === "road" ? coord(feature.geometry) : null;
      records.push({
        incident_key: key, county: text(p.county), category: text(p.category), status: text(p.status),
        received_at: text(p.received_at), updated_at: text(p.updated_at), last_seen_at: text(p.last_seen_at),
        geom_precision: point ? precision : precision === "district" ? "district" : "none",
        town_code: text(p.town_code), road_key: text(p.road_key), lon: point?.[0] ?? null, lat: point?.[1] ?? null,
      });
    } else {
      const uid = text(p.uid);
      if (!uid) continue;
      const point = coord(feature.geometry);
      records.push({
        uid, category: text(p.category), status: text(p.status), roadtype: text(p.roadtype), area: text(p.area), direction: text(p.direction),
        happened_at: text(p.happened_at), first_seen_at: text(p.first_seen_at), last_seen_at: text(p.last_seen_at),
        comment: text(p.comment, MAX_COMMENT_LENGTH), lon: point?.[0] ?? null, lat: point?.[1] ?? null,
      });
    }
  }
  const meta = obj.meta ?? {};
  return { records, truncated: meta.truncated === true, generatedAt: typeof meta.generated_at === "string" ? meta.generated_at : null };
}

function newSnapshotId(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return `olv-${[...bytes].map(b => b.toString(16).padStart(2, "0")).join("")}`;
}

function parseArgs(args: Record<string, unknown>): { layer: OwnerLiveLayer; sinceMinutes: number; fields: string[]; offset: number; snapshotId: string | null } {
  const layer = args.layer;
  if (typeof layer !== "string" || !Object.prototype.hasOwnProperty.call(OWNER_LIVE_LAYERS, layer)) fail("OWNER_LIVE_INPUT");
  const config = OWNER_LIVE_LAYERS[layer as OwnerLiveLayer];
  const { sinceMinutes, fields, offset, snapshotId } = args;
  if (!Number.isSafeInteger(sinceMinutes) || (sinceMinutes as number) < 60 || (sinceMinutes as number) > 360) fail("OWNER_LIVE_INPUT");
  if (!Array.isArray(fields) || fields.length < 1 || new Set(fields).size !== fields.length || fields.some(field => !(config.fields as readonly string[]).includes(field as string))) fail("OWNER_LIVE_INPUT");
  if (!Number.isSafeInteger(offset) || (offset as number) < 0 || (offset as number) >= config.maxRows) fail("OWNER_LIVE_INPUT");
  if (snapshotId !== undefined && (typeof snapshotId !== "string" || !/^olv-[a-f0-9]{16}$/.test(snapshotId))) fail("OWNER_LIVE_INPUT");
  if ((offset as number) > 0 && snapshotId === undefined) fail("OWNER_LIVE_INPUT");
  return { layer: layer as OwnerLiveLayer, sinceMinutes: sinceMinutes as number, fields: fields as string[], offset: offset as number, snapshotId: (snapshotId as string | undefined) ?? null };
}

function prune(now: number): void {
  for (const [id, snap] of snapshots) if (now - snap.createdAt >= OWNER_LIVE_SNAPSHOT_TTL_MS) snapshots.delete(id);
  while (snapshots.size > MAX_SNAPSHOTS) snapshots.delete(snapshots.keys().next().value as string);
}

const encoder = new TextEncoder();

/**
 * 回應一段 read_owner_live。`locked()` 讀 App 當下的 lockedKeys（非站主／未登入時含這兩層）；RPC 前後各查一次。
 * 錯誤碼只用大寫字母與底線（QueryResponder 會把其他字元的訊息改成 QUERY_FAILED）。
 */
export async function readOwnerLiveRows(args: Record<string, unknown>, context: { locked: () => ReadonlySet<string>; rpc?: OwnerLiveRpc; now?: () => number }): Promise<Record<string, unknown>> {
  const request = parseArgs(args);
  if (context.locked().has(request.layer)) fail("OWNER_ONLY");
  const now = context.now ?? Date.now;
  prune(now());
  let snapshot: Snapshot;
  if (request.snapshotId !== null) {
    const found = snapshots.get(request.snapshotId);
    if (!found || found.layer !== request.layer || found.sinceMinutes !== request.sinceMinutes) fail("OWNER_LIVE_SNAPSHOT_EXPIRED");
    snapshot = found;
  } else {
    const config = OWNER_LIVE_LAYERS[request.layer];
    const generation = snapshotGeneration;
    const { data, error, status } = await (context.rpc ?? defaultRpc)(config.rpc, request.sinceMinutes, config.label, request.layer);
    if (error) {
      if (error.code === "42501" || status === 401 || status === 403) fail("OWNER_ONLY");
      if (isMissingRpc({ ...error, status })) fail("OWNER_LIVE_RPC_MISSING");
      fail("OWNER_LIVE_UPSTREAM");
    }
    // RPC 回來之前站主可能已登出：以呼叫完當下的鎖定狀態為準
    if (context.locked().has(request.layer) || generation !== snapshotGeneration) fail("OWNER_ONLY");
    const projected = projectOwnerLiveFeatures(request.layer, data);
    snapshot = { id: newSnapshotId(), layer: request.layer, sinceMinutes: request.sinceMinutes, createdAt: now(), ...projected };
    snapshots.set(snapshot.id, snapshot);
    prune(now());
  }
  const total = snapshot.records.length;
  if (request.offset > 0 && request.offset >= total) fail("OWNER_LIVE_INPUT");
  const blocks: Cell[][][] = [];
  let bytes = 0;
  let index = request.offset;
  while (index < total) {
    const record = snapshot.records[index]!;
    const row = request.fields.map(field => record[field] ?? null);
    const size = encoder.encode(JSON.stringify(row)).byteLength + 1;
    if (index > request.offset && bytes + size > OWNER_LIVE_PAGE_BUDGET_BYTES) break;
    bytes += size;
    const last = blocks[blocks.length - 1];
    if (!last || last.length >= BLOCK_ROWS) blocks.push([row]); else last.push(row);
    index += 1;
  }
  return {
    layer: request.layer, sinceMinutes: request.sinceMinutes, snapshotId: snapshot.id, fields: [...request.fields],
    offset: request.offset, nextOffset: index < total ? index : null, total, truncated: snapshot.truncated, generatedAt: snapshot.generatedAt, blocks,
  };
}
