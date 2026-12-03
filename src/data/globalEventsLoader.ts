import { supabase, supabaseConfigured } from "../lib/supabase";
import { withLoading } from "../lib/loadingRegistry";
import { cachedByKey, cachedOnce } from "../lib/loaderCache";

export type GlobalEventLifecycle = "published" | "archived" | "superseded" | "retracted";
export type GlobalEventLocationKind = "event_point" | "city_center" | "country_center";
export type GlobalEventTransitionKind = "new_event" | "version_update";
export interface GlobalCandidateAssessment {
  candidateId: string; title: string; decision: string | null; taiwanRelationship: string | null;
  taiwanImpact: string | null; reason: string | null;
}

/**
 * 「AI 未判讀」：候選永遠不會再有 AI 判讀（契約：data-collectors docs/GLOBAL_EVENTS_AI_UNASSESSED.md）。
 * 優先看 RPC 的 assessment_note（gis-platform migration 566 後才有）；沒有這欄時逐字比對 collector 的固定理由句，
 * 外加 2026-11-24 13:09 寫入的舊句（候選表不可 UPDATE，前端辨識即可）。
 */
export type GlobalEventAiUnassessed = "provider_rejected" | "model_failed";
export const AI_UNASSESSED_REASON_TEXTS: Readonly<Record<string, GlobalEventAiUnassessed>> = {
  "AI 未判讀：這則新聞沒有通過 AI 服務的自動內容審查，所以沒有 AI 判讀，之後也不會再判；不代表不重要。": "provider_rejected",
  "AI 未判讀：多次嘗試都沒有取得有效的 AI 判讀，之後不會再判；不代表不重要。": "model_failed",
  "AI 供應商內容審查拒絕判讀（Alibaba data_inspection_failed）；本筆未經 AI 判讀，不代表不相關或不重要。": "provider_rejected",
};

export function globalEventAiUnassessed(row: { assessment_note?: unknown; assessment_status?: unknown; reason_zh_tw?: unknown }): GlobalEventAiUnassessed | null {
  if (row.assessment_note === "provider_rejected" || row.assessment_note === "model_failed") return row.assessment_note;
  if (row.assessment_status !== "pending" || typeof row.reason_zh_tw !== "string") return null;
  return AI_UNASSESSED_REASON_TEXTS[row.reason_zh_tw.trim()] ?? null;
}

/** GDELT 已解析的人物／組織（collector 保留前 5 名）。上游 migration 套用前 RPC 不回這欄，前端欄位存在才用。 */
export interface GlobalEventEntity { kind: "person" | "org"; name: string }

export interface GlobalEventPoint {
  eventId: string;
  versionId: string;
  versionNo: number | null;
  publicationNo: number | null;
  lifecycleState: GlobalEventLifecycle | null;
  eventPlaceId: string;
  titleZhTw: string;
  summaryZhTw: string | null;
  category: string | null;
  severity: number | null;
  confidence: number | null;
  validFrom: string | null;
  publishedAt: string | null;
  explicitValidTo: string | null;
  displayFrom: string | null;
  displayTo: string | null;
  placeKey: string | null;
  placeName: string | null;
  countryCode: string | null;
  admin1: string | null;
  admin2: string | null;
  precision: string | null;
  locationSource: string | null;
  displayPlaceId: string | null;
  locationKind: GlobalEventLocationKind | null;
  isProxy: boolean;
  representativePrecision: string | null;
  proxyForEventPlaceId: string | null;
  locationLineage: string | null;
  coordinates: [number, number];
  candidateId?: string;
  researchStatus?: string;
  assessmentStatus?: string;
  decision?: string | null;
  taiwanRelationship?: string | null;
  taiwanImpactZhTw?: string | null;
  reasonZhTw?: string | null;
  sourceUrls?: string[];
  canonicalEventId?: string | null;
  linkedPublishedAt?: string | null;
  availableAt?: string | null;
  sourceHeadline?: string | null;
  canonicalLatestLifecycle?: GlobalEventLifecycle | null;
  linkedEffectiveAt?: string | null;
  mapSuppressed?: boolean;
  sourceKind?: string | null;
  countryCodeScheme?: string | null;
  aiGroupId?: string | null;
  candidateIds?: string[];
  candidateAssessments?: GlobalCandidateAssessment[];
  entities?: GlobalEventEntity[];
  /** 非 null = AI 未判讀（不會再判），顯示成獨立狀態而不是「待 AI 判斷」 */
  aiUnassessed?: GlobalEventAiUnassessed | null;
}

export interface GlobalEventRecord extends Omit<GlobalEventPoint, "coordinates"> {
  coordinates: [number, number] | null;
}
export type GlobalEventCandidate = GlobalEventRecord;
export type GlobalSituationEntry = GlobalEventRecord;

type JsonObject = Record<string, unknown>;

function nullableString(value: unknown): string | null {
  return value === null || value === undefined || value === "" ? null : String(value);
}

function safeHttpUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password; } catch { return false; }
}

function nullableFiniteNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function nullableInteger(value: unknown): number | null {
  const number = nullableFiniteNumber(value);
  return number !== null && Number.isInteger(number) ? number : null;
}

function lifecycle(value: unknown): GlobalEventLifecycle | null {
  return value === "published" || value === "archived" || value === "superseded" || value === "retracted"
    ? value
    : null;
}

function locationKind(value: unknown): GlobalEventLocationKind | null {
  return value === "event_point" || value === "city_center" || value === "country_center"
    ? value
    : null;
}

function pointCoordinates(value: unknown): [number, number] | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const geometry = value as JsonObject;
  if (geometry.type !== "Point" || !Array.isArray(geometry.coordinates)) return null;
  if (geometry.coordinates.length < 2) return null;
  const lng = geometry.coordinates[0];
  const lat = geometry.coordinates[1];
  if (typeof lng !== "number" || typeof lat !== "number" || !Number.isFinite(lng) || !Number.isFinite(lat)) return null;
  if (lng < -180 || lng > 180 || lat < -90 || lat > 90) return null;
  return [lng, lat];
}

function parseEntities(value: unknown): GlobalEventEntity[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const entities = value.flatMap((item): GlobalEventEntity[] => {
    if (!item || typeof item !== "object") return [];
    const { kind, name } = item as JsonObject;
    return (kind === "person" || kind === "org") && typeof name === "string" && name.trim() ? [{ kind, name: name.trim().slice(0, 120) }] : [];
  });
  return entities.slice(0, 5);
}

function parseGlobalEventFields(row: JsonObject): Omit<GlobalEventPoint, "coordinates"> {
  return {
    eventId: String(row.event_id ?? ""),
    versionId: String(row.version_id ?? ""),
    versionNo: nullableInteger(row.version_no),
    publicationNo: nullableInteger(row.publication_no),
    lifecycleState: lifecycle(row.lifecycle_state),
    eventPlaceId: String(row.event_place_id ?? ""),
    titleZhTw: String(row.title_zh_tw ?? "未命名事件"),
    summaryZhTw: nullableString(row.summary_zh_tw),
    category: nullableString(row.category),
    severity: nullableFiniteNumber(row.severity),
    confidence: nullableFiniteNumber(row.confidence),
    taiwanRelationship: nullableString(row.taiwan_relationship),
    validFrom: nullableString(row.valid_from),
    publishedAt: nullableString(row.published_at),
    explicitValidTo: nullableString(row.explicit_valid_to),
    displayFrom: nullableString(row.display_from),
    displayTo: nullableString(row.display_to),
    placeKey: nullableString(row.place_key),
    placeName: nullableString(row.name),
    countryCode: nullableString(row.country_code),
    admin1: nullableString(row.admin1),
    admin2: nullableString(row.admin2),
    precision: nullableString(row.precision),
    locationSource: nullableString(row.location_source),
    displayPlaceId: nullableString(row.display_place_id),
    locationKind: locationKind(row.location_kind),
    isProxy: row.is_proxy === true,
    representativePrecision: nullableString(row.representative_precision),
    proxyForEventPlaceId: nullableString(row.proxy_for_event_place_id),
    locationLineage: nullableString(row.location_lineage),
  };
}

export function parseGlobalEventPoint(row: JsonObject): GlobalEventPoint | null {
  if (row.location_kind === "unknown") return null;
  const coordinates = pointCoordinates(row.geometry);
  return coordinates ? { ...parseGlobalEventFields(row), coordinates } : null;
}

/** List-safe formal record: unknown geometry is not a reason to discard the event. */
export function parseGlobalEventRecord(row: JsonObject): GlobalEventRecord {
  return { ...parseGlobalEventFields(row), coordinates: row.location_kind === "unknown" ? null : pointCoordinates(row.geometry) };
}

export function parseGlobalEventCandidate(row: JsonObject): GlobalEventCandidate {
  const id = String(row.candidate_id ?? "");
  const availableAt = nullableString(row.available_at);
  return {
    ...parseGlobalEventFields({ ...row, event_id: `candidate:${id}`, version_id: row.observation_sha256,
      event_place_id: `${id}/${row.place_key ?? "unlocated"}`, title_zh_tw: row.title_zh_tw ?? row.source_headline,
      valid_from: row.observed_at, published_at: null, display_from: row.display_from ?? availableAt, lifecycle_state: null,
      location_source: row.evidence_url, is_proxy: row.location_kind === "country_center" || row.location_kind === "city_center",
    }),
    coordinates: row.location_kind === "unknown" ? null : pointCoordinates(row.geometry), candidateId: id,
    researchStatus: String(row.research_status ?? "ai_assessed"),
    assessmentStatus: String(row.assessment_status ?? "pending"),
    decision: nullableString(row.decision), taiwanRelationship: nullableString(row.taiwan_relationship),
    taiwanImpactZhTw: nullableString(row.taiwan_impact_zh_tw), reasonZhTw: nullableString(row.reason_zh_tw),
    sourceUrls: Array.isArray(row.source_urls) ? [...new Set(row.source_urls.filter(safeHttpUrl))] : [],
    canonicalEventId: nullableString(row.canonical_event_id), linkedPublishedAt: nullableString(row.linked_published_at),
    availableAt, sourceHeadline: nullableString(row.source_headline),
    canonicalLatestLifecycle: lifecycle(row.canonical_latest_lifecycle), linkedEffectiveAt: nullableString(row.linked_effective_at),
    sourceKind: nullableString(row.source_kind), countryCodeScheme: nullableString(row.country_code_scheme),
    aiGroupId: typeof row.ai_group_id === "string" && /^aigroup_[a-f0-9]{24}$/.test(row.ai_group_id) ? row.ai_group_id : null,
    ...(Array.isArray(row.entities) ? { entities: parseEntities(row.entities) } : {}),
    aiUnassessed: globalEventAiUnassessed(row),
  };
}

export interface GlobalEventCandidateWindow {
  rows: GlobalEventCandidate[]; totalCandidates: number; partial: boolean;
  continuation: { afterCandidateId: string; loadedPages: number; loadedRows: number; loadedCandidates: number } | null;
  /** 地圖用精簡 RPC（567）在伺服器端藏掉的雜訊候選數；走舊 RPC 時為 null（雜訊照舊在前端過濾）。 */
  noiseCandidates?: number | null;
}
export interface GlobalEventCandidateWindowOptions {
  includeNoise?: boolean;
  onProgress?: (progress: { loadedCandidates: number; totalCandidates: number }) => void;
}
const CANDIDATE_PAGE_SIZE = 200;
const CANDIDATE_PAGE_BUDGET = 5;
// The RPC limits candidates per page; each candidate expands to one row per observation × place,
// so pages legitimately carry more rows than candidates. Budgets and guards count candidates.
const CANDIDATE_BUDGET = CANDIDATE_PAGE_SIZE * CANDIDATE_PAGE_BUDGET;
// 地圖用精簡 RPC（gis-platform 567）：每頁 500 件約 0.1 秒、0.75 MB；7 天不含雜訊約 3,400 件＝7 頁。
// 31 天視窗也要能載完，預算放到 40 頁（2 萬件）。
const MAP_PAGE_SIZE = 500;
const MAP_PAGE_BUDGET = 40;
const MAP_RPC = "get_global_event_candidates_map_window";
/** 567 還沒套用時，PostgREST 回「找不到函式」：這次瀏覽改走舊 RPC，不再重試。 */
let mapRpcUnavailable = false;
/** 測試用：重設探測結果（unavailable=true 模擬 567 未套用，直接走舊 RPC）。 */
export function resetGlobalEventMapRpcProbe(unavailable = false): void { mapRpcUnavailable = unavailable; }
function isMissingFunction(error: { code?: string; message?: string } | null): boolean {
  return !!error && error.code === "PGRST202";
}
function abortIfNeeded(signal?: AbortSignal): void {
  if (signal?.aborted) throw signal.reason ?? new DOMException("The operation was aborted.", "AbortError");
}

/** 把 567 的「每版本一物件＋places 陣列」攤回舊 RPC 的每地點一列，沿用 parseGlobalEventCandidate。 */
export function expandGlobalEventMapRow(version: JsonObject): JsonObject[] {
  const { places, version_id: versionId, ...rest } = version;
  const base: JsonObject = { ...rest, observation_sha256: versionId, display_from: rest.available_at,
    research_status: rest.research_status ?? "ai_assessed" };
  const list = Array.isArray(places) ? places.filter((place): place is JsonObject => !!place && typeof place === "object" && !Array.isArray(place)) : [];
  if (!list.length) return [{ ...base, place_key: "unknown", location_kind: "unknown", geometry: null }];
  return list.map((place) => ({
    ...base, place_key: place.k ?? "unknown", name: place.n ?? null, country_code: place.cc ?? null,
    country_code_scheme: place.s ?? null, location_kind: place.lk ?? "unknown", source_kind: place.sk ?? null,
    evidence_url: place.u ?? null,
    geometry: Array.isArray(place.xy) && place.xy.length === 2 ? { type: "Point", coordinates: place.xy } : null,
  }));
}

async function fetchMapWindow(windowStart: string, windowEnd: string, cacheKey: string, options: GlobalEventCandidateWindowOptions, signal?: AbortSignal): Promise<GlobalEventCandidateWindow | null> {
  const rows: GlobalEventCandidate[] = [];
  let after: string | null = null;
  let totalCandidates = 0;
  let noiseCandidates = 0;
  let loadedPages = 0;
  let loadedCandidates = 0;
  for (;;) {
    abortIfNeeded(signal);
    const query = supabase.rpc(MAP_RPC, { p_window_start: windowStart, p_window_end: windowEnd, p_limit_candidates: MAP_PAGE_SIZE,
      p_after_candidate_id: after, p_include_noise: options.includeNoise === true });
    const { data, error } = await withLoading(`global-events:candidates-map:${cacheKey}:${after ?? "first"}`, "全球情勢 AI 初判", signal ? query.abortSignal(signal) : query);
    if (error && loadedPages === 0 && isMissingFunction(error)) { mapRpcUnavailable = true; return null; }
    if (error) throw new Error(`Supabase ${MAP_RPC}: ${error.message}`);
    if (!data || typeof data !== "object" || Array.isArray(data) || (data as JsonObject).format !== "map-v1" || !Array.isArray((data as JsonObject).rows)) {
      throw new Error("Global Events map candidate envelope is invalid");
    }
    const envelope = data as JsonObject;
    const page = envelope.rows as JsonObject[];
    const pageCandidates = new Set(page.map((row) => String(row.candidate_id ?? ""))).size;
    if (pageCandidates > MAP_PAGE_SIZE) throw new Error("Global Events candidate page exceeds configured candidate limit");
    rows.push(...page.flatMap(expandGlobalEventMapRow).map(parseGlobalEventCandidate));
    loadedPages += 1;
    loadedCandidates += pageCandidates;
    totalCandidates = Math.max(totalCandidates, Number(envelope.total_candidates ?? 0));
    noiseCandidates = Math.max(noiseCandidates, Number(envelope.noise_candidates ?? 0));
    options.onProgress?.({ loadedCandidates, totalCandidates });
    if (envelope.has_more !== true) return { rows, totalCandidates, partial: false, continuation: null, noiseCandidates };
    const next = nullableString(envelope.next_after_candidate_id);
    if (!next || (after !== null && next <= after)) throw new Error("Global Events candidate pagination did not advance");
    abortIfNeeded(signal);
    if (loadedPages >= MAP_PAGE_BUDGET) return { rows, totalCandidates, partial: true, noiseCandidates,
      continuation: { afterCandidateId: next, loadedPages, loadedRows: rows.length, loadedCandidates } };
    after = next;
  }
}

async function fetchGlobalEventCandidatesWindowUncached(cacheKey: string, signal?: AbortSignal, options: GlobalEventCandidateWindowOptions = {}): Promise<GlobalEventCandidateWindow> {
  if (!supabaseConfigured) throw new Error("Global Events Supabase is not configured");
  const [windowStart, requestedEnd] = cacheKey.split("|");
  const windowEnd = new Date(Math.min(Date.parse(requestedEnd ?? ""), Date.now())).toISOString();
  if (!windowStart || Date.parse(windowStart) >= Date.parse(windowEnd)) return { rows: [], totalCandidates: 0, partial: false, continuation: null };
  if (!mapRpcUnavailable) {
    const lean = await fetchMapWindow(windowStart, windowEnd, cacheKey, options, signal);
    if (lean) return lean;
  }
  // 退回現行行為（567 未套用）：舊 RPC、每頁 200 件、5 頁預算；雜訊照舊在前端過濾。
  const rows: GlobalEventCandidate[] = [];
  let after: string | null = null;
  let totalCandidates = 0;
  let loadedPages = 0;
  let loadedCandidates = 0;
  for (;;) {
    abortIfNeeded(signal);
    const query = supabase.rpc("get_global_event_candidates_window", { p_window_start: windowStart, p_window_end: windowEnd, p_limit_candidates: CANDIDATE_PAGE_SIZE, p_after_candidate_id: after });
    const { data, error } = await withLoading(`global-events:candidates:${cacheKey}:${after ?? "first"}`, "全球情勢 AI 初判", signal ? query.abortSignal(signal) : query);
    if (error) throw new Error(`Supabase get_global_event_candidates_window: ${error.message}`);
    if (!data || typeof data !== "object" || Array.isArray(data) || !Array.isArray((data as JsonObject).rows)) {
      throw new Error("Global Events candidate window envelope is invalid");
    }
    const envelope = data as JsonObject;
    const page = envelope.rows as JsonObject[];
    const pageCandidates = new Set(page.map((row) => String(row.candidate_id ?? ""))).size;
    if (pageCandidates > CANDIDATE_PAGE_SIZE) throw new Error("Global Events candidate page exceeds configured candidate limit");
    rows.push(...page.map(parseGlobalEventCandidate));
    loadedPages += 1;
    loadedCandidates += pageCandidates;
    totalCandidates = Math.max(totalCandidates, Number(envelope.total_candidates ?? 0));
    options.onProgress?.({ loadedCandidates, totalCandidates });
    if (envelope.has_more !== true) return { rows, totalCandidates, partial: false, continuation: null, noiseCandidates: null };
    const next = nullableString(envelope.next_after_candidate_id);
    if (!next || (after !== null && next <= after)) throw new Error("Global Events candidate pagination did not advance");
    abortIfNeeded(signal);
    if (loadedPages >= CANDIDATE_PAGE_BUDGET || loadedCandidates >= CANDIDATE_BUDGET) return { rows, totalCandidates, partial: true, noiseCandidates: null, continuation: { afterCandidateId: next, loadedPages, loadedRows: rows.length, loadedCandidates } };
    after = next;
  }
}
const candidateWindowCached = cachedByKey((key: string) => {
  const [start, end, noise] = key.split("|");
  return fetchGlobalEventCandidatesWindowUncached(`${start}|${end}`, undefined, { includeNoise: noise === "1" });
}, 5 * 60_000, 8);
export function fetchGlobalEventCandidatesWindow(start: string, end: string, signal?: AbortSignal, options: GlobalEventCandidateWindowOptions = {}): Promise<GlobalEventCandidateWindow> {
  const key = `${start}|${end}`;
  return signal ? fetchGlobalEventCandidatesWindowUncached(key, signal, options) : candidateWindowCached(`${key}|${options.includeNoise ? 1 : 0}`);
}
/** 語意連結一條：[candidate_id a, candidate_id b, cosine]（a<b，無向）。 */
export type GlobalEventCandidateLink = readonly [string, string, number];
export interface GlobalEventCandidateLinksWindow {
  /** null＝連結 RPC 不存在（gis-platform 580 未套用）：不畫「同一故事」，其餘照常。 */
  links: GlobalEventCandidateLink[] | null;
  totalLinks: number;
  pages: number;
}
const LINKS_RPC = "get_global_event_candidate_links_window";
const LINKS_PAGE_SIZE = 20_000;
/** 31 天約 4 萬條（2 頁）；預算放寬到 10 頁，超過就停（寧可少邊，不無限分頁）。 */
const LINKS_PAGE_BUDGET = 10;
const LINKS_MAX_WINDOW_MS = 31 * 86_400_000;
const CANDIDATE_ID = /^cand_[a-f0-9]{24}$/;

/**
 * 「同一故事」語意連結（gis-platform 580，links-v1）：依 (a,b) 分頁讀完整個視窗。
 * 與候選 RPC 平行呼叫；前端只用兩端都已載入的邊。視窗超過 31 天（RPC 上限）時取結束前 31 天。
 */
async function fetchGlobalEventCandidateLinksUncached(cacheKey: string, signal?: AbortSignal): Promise<GlobalEventCandidateLinksWindow> {
  if (!supabaseConfigured) throw new Error("Global Events Supabase is not configured");
  const [requestedStart, requestedEnd] = cacheKey.split("|");
  const windowEnd = new Date(Math.min(Date.parse(requestedEnd ?? ""), Date.now()));
  const windowStart = new Date(Math.max(Date.parse(requestedStart ?? ""), windowEnd.getTime() - LINKS_MAX_WINDOW_MS));
  if (!Number.isFinite(windowStart.getTime()) || !Number.isFinite(windowEnd.getTime()) || windowStart >= windowEnd) {
    return { links: [], totalLinks: 0, pages: 0 };
  }
  const links: GlobalEventCandidateLink[] = [];
  let after: { a: string; b: string } | null = null;
  let totalLinks = 0;
  for (let pages = 0; ;) {
    abortIfNeeded(signal);
    const query = supabase.rpc(LINKS_RPC, { p_window_start: windowStart.toISOString(), p_window_end: windowEnd.toISOString(),
      p_limit_links: LINKS_PAGE_SIZE, p_after_a: after?.a ?? null, p_after_b: after?.b ?? null });
    const { data, error } = await withLoading(`global-events:links:${cacheKey}:${pages}`, "全球情勢 同一故事", signal ? query.abortSignal(signal) : query);
    if (error && pages === 0 && isMissingFunction(error)) return { links: null, totalLinks: 0, pages: 0 };
    if (error) throw new Error(`Supabase ${LINKS_RPC}: ${error.message}`);
    if (!data || typeof data !== "object" || Array.isArray(data) || (data as JsonObject).format !== "links-v1" || !Array.isArray((data as JsonObject).rows)) {
      throw new Error("Global Events links envelope is invalid");
    }
    const envelope = data as JsonObject;
    for (const row of envelope.rows as unknown[]) {
      if (!Array.isArray(row) || row.length < 3) continue;
      const [a, b, cosine] = row as unknown[];
      if (typeof a === "string" && typeof b === "string" && CANDIDATE_ID.test(a) && CANDIDATE_ID.test(b) && a !== b
        && typeof cosine === "number" && Number.isFinite(cosine)) links.push([a, b, cosine]);
    }
    pages += 1;
    totalLinks = Math.max(totalLinks, Number(envelope.total_links ?? 0));
    if (envelope.has_more !== true) return { links, totalLinks, pages };
    const next = envelope.next_after as JsonObject | null | undefined;
    const nextA = typeof next?.a === "string" ? next.a : null;
    const nextB = typeof next?.b === "string" ? next.b : null;
    if (!nextA || !nextB || (after && `${nextA}\t${nextB}` <= `${after.a}\t${after.b}`)) throw new Error("Global Events links pagination did not advance");
    if (pages >= LINKS_PAGE_BUDGET) throw new Error(`Global Events links exceed ${LINKS_PAGE_BUDGET} pages`);
    after = { a: nextA, b: nextB };
  }
}
const linksWindowCached = cachedByKey((key: string) => fetchGlobalEventCandidateLinksUncached(key), 5 * 60_000, 8);
export function fetchGlobalEventCandidateLinksWindow(start: string, end: string, signal?: AbortSignal): Promise<GlobalEventCandidateLinksWindow> {
  const key = `${start}|${end}`;
  return signal ? fetchGlobalEventCandidateLinksUncached(key, signal) : linksWindowCached(key);
}

export function selectGlobalSituationEntries(
  published: readonly GlobalEventRecord[], candidates: readonly GlobalEventCandidate[], asOfSeconds: number,
): GlobalSituationEntry[] {
  const publishedIds = new Set(published.map((row) => row.eventId));
  const eligible = candidates.filter((row) => {
    const available = Date.parse(row.displayFrom ?? row.availableAt ?? "");
    const end = row.displayTo === null ? null : Date.parse(row.displayTo);
    if (!Number.isFinite(available) || available > asOfSeconds * 1000 || (end !== null && (!Number.isFinite(end) || end <= asOfSeconds * 1000))) return false;
    return !(row.canonicalEventId && publishedIds.has(row.canonicalEventId));
  });
  const latest = new Map<string, GlobalEventCandidate>();
  for (const row of eligible) {
    const current = latest.get(row.eventId);
    if (!current || Date.parse(row.displayFrom ?? "") > Date.parse(current.displayFrom ?? "")) latest.set(row.eventId, row);
  }
  const activeCandidates = eligible.filter((row) => latest.get(row.eventId)?.versionId === row.versionId).map((row) => {
    const terminal = row.canonicalLatestLifecycle === "retracted" || row.canonicalLatestLifecycle === "superseded";
    const effective = Date.parse(row.linkedEffectiveAt ?? "");
    return terminal && Number.isFinite(effective) && effective <= asOfSeconds * 1000 ? { ...row, mapSuppressed: true } : row;
  });
  const groups = new Map<string, GlobalEventCandidate[]>();
  for (const row of activeCandidates) {
    const key = row.aiGroupId ? `candidate-group:${row.aiGroupId}` : row.eventId;
    const group = groups.get(key) ?? [];
    group.push(row); groups.set(key, group);
  }
  const grouped: GlobalEventCandidate[] = [];
  for (const [eventId, group] of groups) {
    if (!group[0]?.aiGroupId) { grouped.push(...group); continue; }
    const observations = [...new Map(group.map((row) => [row.candidateId!, row])).values()].sort((a, b) => a.candidateId!.localeCompare(b.candidateId!));
    const representative = observations[0]!;
    const versionId = observations.map((row) => row.versionId).join("+");
    const candidateIds = observations.map((row) => row.candidateId!);
    const sourceUrls = [...new Set(observations.flatMap((row) => row.sourceUrls ?? []))];
    const candidateAssessments = observations.map((row) => ({ candidateId: row.candidateId!, title: row.titleZhTw,
      decision: row.decision ?? null, taiwanRelationship: row.taiwanRelationship ?? null,
      taiwanImpact: row.taiwanImpactZhTw ?? null, reason: row.reasonZhTw ?? null }));
    for (const row of group) grouped.push({ ...row, eventId, versionId, titleZhTw: representative.titleZhTw,
      summaryZhTw: representative.summaryZhTw, candidateIds, sourceUrls, candidateAssessments });
  }
  return [...published, ...grouped];
}

async function fetchGlobalEventsCurrentUncached(): Promise<GlobalEventRecord[]> {
  if (!supabaseConfigured) throw new Error("Global Events Supabase is not configured");
  const { data, error } = await withLoading(
    "global-events:current",
    "全球重要事件",
    supabase.rpc("get_global_event_places_current", {
      p_category: null,
      p_before_published_at: null,
      p_limit: 100,
    }),
  );
  if (error) throw new Error(`Supabase get_global_event_places_current: ${error.message}`);
  return ((data ?? []) as JsonObject[]).map(parseGlobalEventRecord);
}

export const fetchGlobalEventsCurrent = cachedOnce(fetchGlobalEventsCurrentUncached, 5 * 60_000);

async function fetchGlobalEventsWindowUncached(cacheKey: string): Promise<GlobalEventRecord[]> {
  if (!supabaseConfigured) throw new Error("Global Events Supabase is not configured");
  const [windowStart, windowEnd] = cacheKey.split("|");
  if (!windowStart || !windowEnd) throw new Error("Global Events window key is invalid");
  const { data, error } = await withLoading(
    `global-events:window:${cacheKey}`,
    "全球重要事件歷史",
    supabase.rpc("get_global_event_places_window", {
      p_window_start: windowStart,
      p_window_end: windowEnd,
      p_category: null,
      p_limit_events: 100,
    }),
  );
  if (error) throw new Error(`Supabase get_global_event_places_window: ${error.message}`);
  return ((data ?? []) as JsonObject[]).map(parseGlobalEventRecord);
}

const fetchGlobalEventsWindowCached = cachedByKey(fetchGlobalEventsWindowUncached, 10 * 60_000, 8);

export function fetchGlobalEventsWindow(
  windowStart: string,
  windowEnd: string,
): Promise<GlobalEventRecord[]> {
  return fetchGlobalEventsWindowCached(`${windowStart}|${windowEnd}`);
}

function timestampMs(value: string | null): number | null {
  if (!value) return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : null;
}

function compareVersions(a: GlobalEventRecord, b: GlobalEventRecord): number {
  return (a.publicationNo ?? -1) - (b.publicationNo ?? -1)
    || (a.versionNo ?? -1) - (b.versionNo ?? -1)
    || (timestampMs(a.publishedAt) ?? -Infinity) - (timestampMs(b.publishedAt) ?? -Infinity)
    || a.versionId.localeCompare(b.versionId);
}

/**
 * 從 RPC 回傳的 immutable versions 選出時間軸時刻可見的版本。
 * 區間一律是 half-open [displayFrom, displayTo)；NULL displayTo 保持開放，
 * 不推測事件結束時間。每個 event 只取最高 publication_no 的 active version，
 * 但保留該版本的全部 place rows，讓跨國事件同時出現在多個國家。
 */
export function selectGlobalEventPlacesAt<T extends GlobalEventRecord>(
  events: readonly T[],
  timelineSeconds: number,
): T[] {
  if (!Number.isFinite(timelineSeconds)) return [];
  const timelineMs = timelineSeconds * 1000;
  const active = events.filter((event) => {
    const from = timestampMs(event.displayFrom);
    const to = timestampMs(event.displayTo);
    if (from === null || (event.displayTo !== null && to === null)) return false;
    return from <= timelineMs && (to === null || timelineMs < to);
  });

  const winnerByEvent = new Map<string, T>();
  for (const event of active) {
    const current = winnerByEvent.get(event.eventId);
    if (!current || compareVersions(event, current) > 0) winnerByEvent.set(event.eventId, event);
  }

  const winnerVersionByEvent = new Map<string, string>();
  for (const [eventId, event] of winnerByEvent) {
    if (event.lifecycleState === "published" || event.lifecycleState === "archived") {
      winnerVersionByEvent.set(eventId, event.versionId);
    }
  }
  return active.filter((event) => winnerVersionByEvent.get(event.eventId) === event.versionId);
}

export function globalEventsToGeoJSON(
  events: readonly GlobalEventPoint[],
  transitions: ReadonlyMap<string, GlobalEventTransitionKind> = new Map(),
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: "FeatureCollection",
    features: events.map((event) => ({
      type: "Feature",
      id: event.displayPlaceId ?? event.eventPlaceId,
      geometry: { type: "Point", coordinates: event.coordinates },
      properties: {
        event_id: event.eventId,
        version_id: event.versionId,
        version_no: event.versionNo,
        publication_no: event.publicationNo,
        lifecycle_state: event.lifecycleState,
        event_place_id: event.eventPlaceId,
        title_zh_tw: event.titleZhTw,
        summary_zh_tw: event.summaryZhTw,
        category: event.category,
        severity: event.severity,
        confidence: event.confidence,
        valid_from: event.validFrom,
        published_at: event.publishedAt,
        explicit_valid_to: event.explicitValidTo,
        display_from: event.displayFrom,
        display_to: event.displayTo,
        place_key: event.placeKey,
        place_name: event.placeName,
        country_code: event.countryCode,
        admin1: event.admin1,
        admin2: event.admin2,
        precision: event.precision,
        location_source: event.locationSource,
        display_place_id: event.displayPlaceId,
        location_kind: event.locationKind,
        is_proxy: event.isProxy,
        representative_precision: event.representativePrecision,
        proxy_for_event_place_id: event.proxyForEventPlaceId,
        location_lineage: event.locationLineage,
        research_status: event.candidateId ? "ai_assessed" : "published",
        assessment_status: event.assessmentStatus ?? null,
        decision: event.decision ?? null,
        taiwan_relationship: event.taiwanRelationship ?? null,
        taiwan_impact_zh_tw: event.taiwanImpactZhTw ?? null,
        reason_zh_tw: event.reasonZhTw ?? null,
        ai_unassessed: event.aiUnassessed ?? null,
        source_urls: JSON.stringify(event.sourceUrls ?? []),
        source_headline: event.sourceHeadline ?? null,
        source_kind: event.sourceKind ?? null,
        country_code_scheme: event.countryCodeScheme ?? null,
        candidate_ids: JSON.stringify(event.candidateIds ?? []),
        candidate_assessments: JSON.stringify(event.candidateAssessments ?? []),
        transition_kind: transitions.get(event.eventId) ?? null,
      },
    })),
  };
}
