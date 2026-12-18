import { withLoading } from "../lib/loadingRegistry";
import { boundedAccess, DEFAULT_VALUE_SEMANTICS, type DatasetDescriptor, type DatasetField, type SourceReceipt } from "./dataContracts";
import type { QueryAdapter } from "./queryExecutor";

const SOURCE_URL = "/police_justice/tw_section_speed_segments/tw_section_speed_segments_20261218.geojson";
const SNAPSHOT_SHA256 = "94c6a54b0b74dd704a7f01dd0ec18f5a9b6fa22b7bc5d5bc6ef1856e008f2ff6";
/** 檔內全部 95 筆：77 條線（LineString）＋ 18 筆只有設備位置（Point 14、MultiPoint 4）。本資料集只收線。 */
const EXPECTED_FEATURES = 95;
const EXPECTED_LINES = 77;
const EXPECTED_BYTES = 265_035;
const MAX_BYTES = 512 * 1024;
const TIMEOUT_MS = 15_000;

const text = (name: string, nullable = false, nullMeaning: string | null = null, unit: string | null = null): DatasetField => ({ name, type: "string", nullable, nullMeaning, unit });
const fields: readonly DatasetField[] = [
  text("segment_id"), text("entity_id"), text("facility_subtype"), text("city"), text("county"), text("district", true, "來源未寫行政區"),
  text("location"), text("enforcement_item", true, "來源未寫執法項目"), text("direction", true, "來源未寫行向"),
  { name: "limit_kph", type: "number", nullable: true, nullMeaning: "來源未明寫速限（不是 0，也不是不限速）", unit: "kph" },
  text("geometry_kind"), text("geometry_basis"), { name: "trace_length_ratio", type: "number", nullable: true, nullMeaning: "未做長度核對", unit: null },
  text("coord_source"), text("version_note", true, "來源未標清單期別"), text("fetched_at"), text("route_ref", true, "不是省道里程描線"),
  { name: "geometry", type: "json", nullable: false, nullMeaning: null, unit: null },
];

export const twSectionSpeedSegmentsDescriptor: DatasetDescriptor = {
  schemaVersion: "pulse-dataset/0.1", datasetId: "tw-section-speed-segments-20261218", label: "區間測速推算路段（15 縣市，2026-12-18 版）",
  description: "各縣市警察局公布的區間測速路段，依省道里程牌、道路或來源起訖座標推算的 77 條參考線。線是推算結果，不是官方公布線形；不保證目前啟用、執法、限速或道路通行狀態。另有 18 筆只給設備位置（點）的記錄不在本資料集，也不可當路段、不可計算長度。",
  layerRefs: ["speedZoneSegment"], kind: "line", recordGrain: "feature", primaryKey: ["segment_id"], fields,
  geometry: { type: "LineString", crs: "EPSG:4326", role: "proxy", precision: "依省道里程牌（公路局 7040）內插、OSM 道路描線或來源起訖座標推算；geometry_basis 記錄依據與長度核對（trace_length_ratio）。桃園、花蓮沒有來源座標，只靠長度核對。不可判定精確相交或距離。", spatialAnalysisEligible: false },
  timeFields: [], coverage: "檔內 95 筆中的 77 條線，涵蓋新北（重畫自既有 25 條）與其他 14 縣市；18 筆只給設備位置的點（point_only 14、endpoints_only 4）依本契約只允許單一幾何型別而排除，在地圖上稱「設備位置」，不計入路段數或長度。桃園為 2024 下半年清單（位置為路段起點內插），花蓮為 114 年度清單；查無相交僅表示此快照未收錄。",
  license: "政府資料開放授權條款第 1 版（OGDL-Taiwan-1.0）；雲林與宜蘭縣平台授權未逐檔確認", valueSemantics: {
    ...DEFAULT_VALUE_SEMANTICS,
    missing: "快照未列入路段不表示沒有測速、沒有執法或道路不存在。",
    null: "limit_kph 為 null 代表來源未明寫速限，不是 0 或不限速；district、direction 空值同理。",
    stale: "fetched_at=2026-12-18 是此固定 artifact 的抓取日，不是每段啟用、執法或限速生效日，也不保證目前狀態。",
  },
  versions: [{ versionId: `processed-sha256:${SNAPSHOT_SHA256}`, observedAt: null, availableAt: "2026-12-18", checksumSha256: SNAPSHOT_SHA256, mutable: false }],
  source: { publisher: "各縣市政府警察局（data.gov.tw 與縣市平台）", reference: "https://data.gov.tw/dataset/171463", lineage: `analytics tw_section_speed_segments 20261218 processed GeoJSON sha256:${SNAPSHOT_SHA256}（95 筆）-> byte-identical Mini public asset；本資料集只讀其中 77 條 LineString` },
  access: boundedAccess({ mode: "public", method: "static_asset", fields: fields.map(field => field.name), filters: ["segment_id", "entity_id", "city", "county", "district", "location", "enforcement_item", "geometry_kind", "coord_source", "limit_kph", "version_note"], supportsBbox: true, maxRowsPerQuery: 77, maxScanRows: EXPECTED_FEATURES, maxResponseBytes: 512 * 1024, maxSourceBytes: MAX_BYTES, timeoutMs: TIMEOUT_MS }),
  supportedOperations: ["query_records", "aggregate"], adapterId: "tw-section-speed-segment-lines-v1",
};

export type TwSectionSpeedSegmentFetch = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
type Snapshot = { rows: readonly Record<string, unknown>[]; bytes: number; pointRows: number };
let cachedSnapshot: Snapshot | null = null;

function fail(code: string): never { throw new Error(code); }
function string(value: unknown): value is string { return typeof value === "string" && value.length > 0 && value.length <= 4_000; }
function position(value: unknown): value is readonly [number, number] {
  return Array.isArray(value) && value.length === 2 && value.every(part => typeof part === "number" && Number.isFinite(part))
    && Math.abs(value[0] as number) <= 180 && Math.abs(value[1] as number) <= 90;
}
async function sha256(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes as BufferSource);
  return [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, "0")).join("");
}

export function validateTwSectionSpeedSegmentsSnapshot(value: unknown): Snapshot & { pointRows: number } {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail("TW_SECTION_SPEED_SEGMENTS_COLLECTION_INVALID");
  const collection = value as { type?: unknown; features?: unknown };
  if (collection.type !== "FeatureCollection" || !Array.isArray(collection.features) || collection.features.length !== EXPECTED_FEATURES) fail("TW_SECTION_SPEED_SEGMENTS_COLLECTION_INVALID");
  const ids = new Set<string>();
  const rows: Record<string, unknown>[] = [];
  let pointRows = 0;
  for (const feature of collection.features) {
    if (!feature || typeof feature !== "object" || Array.isArray(feature)) fail("TW_SECTION_SPEED_SEGMENTS_FEATURE_INVALID");
    const item = feature as { type?: unknown; properties?: unknown; geometry?: unknown };
    if (item.type !== "Feature" || !item.properties || typeof item.properties !== "object" || Array.isArray(item.properties) || !item.geometry || typeof item.geometry !== "object" || Array.isArray(item.geometry)) fail("TW_SECTION_SPEED_SEGMENTS_FEATURE_INVALID");
    const p = item.properties as Record<string, unknown>; const geometry = item.geometry as { type?: unknown; coordinates?: unknown };
    if (!string(p.segment_id) || ids.has(p.segment_id) || p.facility_subtype !== "speed_zone_segment" || !string(p.location)) fail("TW_SECTION_SPEED_SEGMENTS_FEATURE_INVALID");
    ids.add(p.segment_id);
    if (geometry.type === "Point" || geometry.type === "MultiPoint") {
      // 設備位置：不是路段，不進資料列、不算長度；只計數。形狀欄必須明寫 point。
      if (p.shape !== "point") fail("TW_SECTION_SPEED_SEGMENTS_FEATURE_INVALID");
      pointRows += 1; continue;
    }
    if (geometry.type !== "LineString" || p.shape !== "line" || !Array.isArray(geometry.coordinates) || geometry.coordinates.length < 2 || !geometry.coordinates.every(position)
      || !string(p.geometry_kind) || !(p.limit_kph === null || Number.isFinite(p.limit_kph))) fail("TW_SECTION_SPEED_SEGMENTS_FEATURE_INVALID");
    const row: Record<string, unknown> = { geometry: { type: "LineString", coordinates: geometry.coordinates } };
    for (const field of fields) if (field.name !== "geometry") row[field.name] = p[field.name] ?? null;
    rows.push(row);
  }
  if (rows.length !== EXPECTED_LINES || pointRows !== EXPECTED_FEATURES - EXPECTED_LINES) fail("TW_SECTION_SPEED_SEGMENTS_COLLECTION_INVALID");
  return { rows, bytes: 0, pointRows };
}

async function loadSnapshot(fetcher: TwSectionSpeedSegmentFetch, signal?: AbortSignal): Promise<{ snapshot: Snapshot; cacheHit: boolean }> {
  if (cachedSnapshot) return { snapshot: cachedSnapshot, cacheHit: true };
  const controller = new AbortController(); const forwardAbort = () => controller.abort(signal?.reason);
  signal?.addEventListener("abort", forwardAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetcher(SOURCE_URL, { signal: controller.signal, credentials: "same-origin", redirect: "error" });
    if (response.status === 404 || response.headers.get("content-type")?.includes("text/html")) fail("TW_SECTION_SPEED_SEGMENTS_SOURCE_MISSING");
    if (!response.ok) fail("TW_SECTION_SPEED_SEGMENTS_SOURCE_UNAVAILABLE");
    const declared = Number(response.headers.get("content-length"));
    if (Number.isFinite(declared) && declared > MAX_BYTES) fail("TW_SECTION_SPEED_SEGMENTS_SOURCE_TOO_LARGE");
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength !== EXPECTED_BYTES || bytes.byteLength > MAX_BYTES || await sha256(bytes) !== SNAPSHOT_SHA256) fail("TW_SECTION_SPEED_SEGMENTS_SNAPSHOT_SHA_MISMATCH");
    const parsed = validateTwSectionSpeedSegmentsSnapshot(JSON.parse(new TextDecoder().decode(bytes)));
    const snapshot = { ...parsed, bytes: bytes.byteLength }; cachedSnapshot = snapshot;
    return { snapshot, cacheHit: false };
  } catch (error) {
    if (signal?.aborted) throw signal.reason instanceof Error ? signal.reason : new DOMException("aborted", "AbortError");
    if (controller.signal.aborted) fail("TW_SECTION_SPEED_SEGMENTS_REQUEST_TIMEOUT");
    throw error;
  } finally { clearTimeout(timer); signal?.removeEventListener("abort", forwardAbort); }
}

export function clearTwSectionSpeedSegmentsSnapshotCache(): void { cachedSnapshot = null; }

export function createTwSectionSpeedSegmentsAdapter(fetcher: TwSectionSpeedSegmentFetch = fetch): QueryAdapter {
  return { descriptor: twSectionSpeedSegmentsDescriptor, allowedParameters: {}, read: (_parameters, signal) => withLoading("research:tw-section-speed-segments", "載入區間測速推算路段", (async () => {
    const { snapshot, cacheHit } = await loadSnapshot(fetcher, signal);
    const source: SourceReceipt = { sourceId: "data.gov.tw:171463", version: `processed-sha256:${SNAPSHOT_SHA256}`, acquiredAt: new Date().toISOString(), checksumSha256: SNAPSHOT_SHA256, reference: SOURCE_URL };
    return { rows: snapshot.rows, sourceRefs: [source], coverage: twSectionSpeedSegmentsDescriptor.coverage, freshness: "stale", exclusions: { point_equipment_rows: snapshot.pointRows }, rowsScanned: snapshot.rows.length, bytesScanned: snapshot.bytes, downloadedBytes: cacheHit ? 0 : snapshot.bytes, requests: cacheHit ? 0 : 1, cacheHit, expiresAt: null };
  })()) };
}

export const twSectionSpeedSegmentsAdapter = createTwSectionSpeedSegmentsAdapter();
