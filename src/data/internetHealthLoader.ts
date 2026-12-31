/**
 * 台灣電信與網路狀態 loader。
 *
 * Current 與 history 只走 public.get_internet_health_status / get_internet_health_timeseries RPC；
 * 前端不直打各 provider，也不把 ASN 或 country status 轉成地圖 geometry。
 *
 * 保守語意：
 * - effective_status 是 UI 狀態真相，reported_status 只留作溯源。
 * - stale / unavailable / 缺列都只能是 unknown，不能安靜變成 normal 或 0。
 * - normal 只接受 fresh detector composite 且 metadata 明示 normal quorum；
 *   provider 明細缺席／受限或 NCDR 無通報都不能單獨證明網路正常。
 */
import { cachedRpc } from "../lib/cachedRpc";
import { supabase, supabaseConfigured } from "../lib/supabase";
import { withLoading } from "../lib/loadingRegistry";
import { cachedOnce, keyedThunkCache } from "../lib/loaderCache";

export type InternetHealthStatus = "normal" | "watch" | "degraded" | "outage" | "unknown";
export type InternetHealthConfidence = "low" | "medium" | "high" | "unknown";
export type InternetHealthSourceKey = "cloudflare" | "ioda" | "ripe_atlas" | "ripe_ris" | "ncdr";
export type InternetHealthSourceAvailability = "fresh" | "stale" | "missing" | "restricted";
export type InternetHealthRowType = "detector" | "evidence" | "official" | "unknown";
export type InternetHealthAssessmentPhase = "assessed" | "baseline_building" | "insufficient_data";
export type InternetHealthMeasurementFreshness = "fresh" | "stale" | "unavailable";
export type InternetHealthMeasurementState = "available" | "baseline_building" | "partial" | "unavailable" | "missing";
export type InternetHealthMeasurementQualityState = "ready" | "baseline_building" | "partial" | "unavailable";
export type InternetHealthMeasurementSignal =
  | "probe_connectivity_ratio_ipv4" | "probe_connectivity_ratio_ipv6"
  | "ping_success_ratio_ipv4" | "ping_success_ratio_ipv6"
  | "median_rtt_ms_ipv4" | "median_rtt_ms_ipv6"
  | "reachable_asn_ratio_ipv4" | "reachable_asn_ratio_ipv6"
  | "prefix_visibility_ratio_ipv4" | "prefix_visibility_ratio_ipv6"
  | "withdrawn_prefix_ratio_ipv4" | "withdrawn_prefix_ratio_ipv6"
  | "origin_change_count_ipv4" | "origin_change_count_ipv6";

export type InternetHealthTimelineRange = "24h" | "7d" | "30d";
export type InternetHealthTimelineSource = "ripe_atlas" | "ripe_ris";
export type InternetHealthTimelineMetric =
  | "probe_connectivity_ratio"
  | "ping_success_ratio"
  | "median_rtt_ms"
  | "reachable_asn_ratio"
  | "prefix_visibility_ratio"
  | "withdrawn_prefix_ratio"
  | "origin_change_count";
export type InternetHealthTimelinePointState = "ready" | "partial" | "unavailable" | "empty";

export interface InternetHealthTimelineRequest {
  range: InternetHealthTimelineRange;
  source: InternetHealthTimelineSource;
  metric: InternetHealthTimelineMetric;
  /** ISO timestamp. Omitted requests are anchored to the latest five-minute boundary. */
  to?: string;
}

export interface InternetHealthTimelinePoint {
  at: number;
  value: number | null;
  state: InternetHealthTimelinePointState;
  sampleCount: number | null;
  /**
   * 該桶自己的預期探針數（RPC `metadata.expected_probe_count`，只有 ripe_atlas 的列有）。
   * 只在 5 分鐘原值桶出現；7D／30D 多桶加權拿不到逐桶值，省略。缺值時呼叫端退回寫死值。
   */
  expectedProbeCount?: number;
}

export interface InternetHealthTimelineSeries {
  addressFamily: 4 | 6;
  signal: InternetHealthMeasurementSignal;
  points: InternetHealthTimelinePoint[];
  coverage: number;
  readyBuckets: number;
  totalBuckets: number;
}

export interface InternetHealthTimelineSummary {
  range: InternetHealthTimelineRange;
  source: InternetHealthTimelineSource;
  metric: InternetHealthTimelineMetric;
  unit: InternetHealthMeasurement["unit"];
  from: number;
  to: number;
  bucketSeconds: number;
  ipv4: InternetHealthTimelineSeries;
  ipv6: InternetHealthTimelineSeries;
  coverage: number;
  /** Latest provider timestamp; never falls back to observed_at. */
  latestAt: number | null;
  truncated: boolean;
  partial: boolean;
  empty: boolean;
}

export interface InternetHealthTimelineChunk {
  from: string;
  to: string;
}

export interface InternetHealthTimelineChunkResult {
  rows: unknown;
  /** Set by the transport when the RPC returns its hard 5,000-row limit. */
  hitLimit?: boolean;
}

export interface InternetHealthMeasurement {
  source_key: "ripe_atlas" | "ripe_ris";
  dependency_group: "ripe_ncc";
  signal: InternetHealthMeasurementSignal;
  address_family: 4 | 6;
  value: number | null;
  unit: "ratio" | "milliseconds" | "count";
  sample_count: number | null;
  confidence: InternetHealthConfidence;
  confidence_score: number | null;
  observed_at: string | null;
  source_updated_at: string | null;
  age_seconds: number | null;
  freshness: InternetHealthMeasurementFreshness;
  state: InternetHealthMeasurementState;
  quality_state: InternetHealthMeasurementQualityState | null;
}

export interface InternetHealthEvidence {
  row_type: InternetHealthRowType;
  source_observation_id: string | null;
  entity_type: string;
  entity_id: string;
  entity_name: string | null;
  source: string;
  source_key: InternetHealthSourceKey | "other";
  evidence_family: string | null;
  signal: string | null;
  reported_status: string | null;
  status: InternetHealthStatus;
  incident_kind: string | null;
  value: number | null;
  unit: string | null;
  baseline_value: number | null;
  change_ratio: number | null;
  confidence: InternetHealthConfidence;
  confidence_score: number | null;
  sample_count: number | null;
  observed_at: string | null;
  source_updated_at: string | null;
  collected_at: string | null;
  age_seconds: number | null;
  is_stale: boolean;
  active_incident_id: string | null;
  incident_status: string | null;
  metadata: Record<string, unknown>;
}

export interface InternetHealthSourceSummary {
  key: InternetHealthSourceKey;
  label: string;
  status: InternetHealthStatus;
  fresh: boolean;
  availability: InternetHealthSourceAvailability;
  detector_fresh: boolean;
  detector_stale: boolean;
  observed_at: string | null;
  source_updated_at: string | null;
  age_seconds: number | null;
  signal: string | null;
  value: number | null;
  unit: string | null;
  change_ratio: number | null;
  confidence: InternetHealthConfidence;
  confidence_score: number | null;
  sample_count: number | null;
  evidence_count: number;
  dependency_group: "ripe_ncc" | null;
}

export interface InternetHealthIncident {
  id: string;
  kind: string | null;
  status: string | null;
  entity_type: string;
  entity_id: string;
  entity_name: string | null;
  severity: InternetHealthStatus;
  confidence: InternetHealthConfidence;
  observed_at: string | null;
  source: string;
}

export interface InternetHealthSummary {
  overall_status: InternetHealthStatus;
  confidence: InternetHealthConfidence;
  confidence_score: number | null;
  summary: string;
  assessment_phase: InternetHealthAssessmentPhase;
  last_updated_at: string | null;
  fresh_source_count: number;
  public_source_total: number;
  source_total: number;
  normal_quorum_met: boolean | null;
  fresh_evidence_families: string[];
  stale_evidence_families: string[];
  restricted_evidence_families: string[];
  sources: InternetHealthSourceSummary[];
  incidents: InternetHealthIncident[];
  measurements: InternetHealthMeasurement[];
  evidence: InternetHealthEvidence[];
}

const SOURCE_LABELS: Record<InternetHealthSourceKey, string> = {
  cloudflare: "Cloudflare Radar",
  ioda: "IODA",
  ripe_atlas: "RIPE Atlas",
  ripe_ris: "RIPE RIS Live",
  ncdr: "NCDR",
};

const SOURCE_KEYS: readonly InternetHealthSourceKey[] = [
  "cloudflare", "ioda", "ripe_atlas", "ripe_ris", "ncdr",
];

/**
 * IODA remains internal-only. RIPE rows may be returned by the public RPC only
 * after the platform allowlist approves their exact signal; this loader repeats
 * that allowlist so a policy regression cannot expose arbitrary provider data.
 */
const RESTRICTED_SOURCE_KEYS = new Set<InternetHealthSourceKey>([
  "ioda",
]);

const RIPE_SIGNAL_UNITS: Record<InternetHealthMeasurementSignal, InternetHealthMeasurement["unit"]> = {
  probe_connectivity_ratio_ipv4: "ratio",
  probe_connectivity_ratio_ipv6: "ratio",
  ping_success_ratio_ipv4: "ratio",
  ping_success_ratio_ipv6: "ratio",
  median_rtt_ms_ipv4: "milliseconds",
  median_rtt_ms_ipv6: "milliseconds",
  reachable_asn_ratio_ipv4: "ratio",
  reachable_asn_ratio_ipv6: "ratio",
  prefix_visibility_ratio_ipv4: "ratio",
  prefix_visibility_ratio_ipv6: "ratio",
  withdrawn_prefix_ratio_ipv4: "ratio",
  withdrawn_prefix_ratio_ipv6: "ratio",
  origin_change_count_ipv4: "count",
  origin_change_count_ipv6: "count",
};

const RIPE_ATLAS_SIGNALS = new Set<InternetHealthMeasurementSignal>([
  "probe_connectivity_ratio_ipv4", "probe_connectivity_ratio_ipv6",
  "ping_success_ratio_ipv4", "ping_success_ratio_ipv6",
  "median_rtt_ms_ipv4", "median_rtt_ms_ipv6",
  "reachable_asn_ratio_ipv4", "reachable_asn_ratio_ipv6",
]);

const RIPE_RIS_SIGNALS = new Set<InternetHealthMeasurementSignal>([
  "prefix_visibility_ratio_ipv4", "prefix_visibility_ratio_ipv6",
  "withdrawn_prefix_ratio_ipv4", "withdrawn_prefix_ratio_ipv6",
  "origin_change_count_ipv4", "origin_change_count_ipv6",
]);

const TIMELINE_RANGE_SECONDS: Record<InternetHealthTimelineRange, number> = {
  "24h": 24 * 60 * 60,
  "7d": 7 * 24 * 60 * 60,
  "30d": 30 * 24 * 60 * 60,
};

const TIMELINE_BUCKET_SECONDS: Record<InternetHealthTimelineRange, number> = {
  "24h": 5 * 60,
  "7d": 30 * 60,
  "30d": 2 * 60 * 60,
};

const TIMELINE_METRICS: Record<InternetHealthTimelineMetric, {
  source: InternetHealthTimelineSource;
  unit: InternetHealthMeasurement["unit"];
  aggregation: "weighted_average" | "median" | "sum" | "latest";
}> = {
  probe_connectivity_ratio: { source: "ripe_atlas", unit: "ratio", aggregation: "weighted_average" },
  ping_success_ratio: { source: "ripe_atlas", unit: "ratio", aggregation: "weighted_average" },
  median_rtt_ms: { source: "ripe_atlas", unit: "milliseconds", aggregation: "median" },
  reachable_asn_ratio: { source: "ripe_atlas", unit: "ratio", aggregation: "weighted_average" },
  prefix_visibility_ratio: { source: "ripe_ris", unit: "ratio", aggregation: "latest" },
  withdrawn_prefix_ratio: { source: "ripe_ris", unit: "ratio", aggregation: "weighted_average" },
  origin_change_count: { source: "ripe_ris", unit: "count", aggregation: "sum" },
};

const TIMELINE_RPC_SOURCES: Record<InternetHealthTimelineSource, "ripe_atlas" | "ripe_ris_live"> = {
  ripe_atlas: "ripe_atlas",
  ripe_ris: "ripe_ris_live",
};

const TIMELINE_RPC_LIMIT = 5000;
const TIMELINE_CACHE_TTL_MS = 4 * 60_000;
const TIMELINE_DEFAULT_ANCHOR_MS = 5 * 60_000;
const TIMELINE_SOURCE_BUCKET_SECONDS = 5 * 60;
const TIMELINE_30D_CHUNK_SECONDS = 6 * 24 * 60 * 60;

const SOURCE_FAMILIES: Record<InternetHealthSourceKey, readonly string[]> = {
  cloudflare: ["cloudflare", "cloudflare_radar"],
  ioda: ["ioda"],
  ripe_atlas: ["ripe_atlas"],
  ripe_ris: ["ripe_ris", "ripe_ris_live"],
  ncdr: ["ncdr", "official"],
};

const STATUS_RANK: Record<InternetHealthStatus, number> = {
  unknown: 0,
  normal: 1,
  watch: 2,
  degraded: 3,
  outage: 4,
};

const CONFIDENCE_RANK: Record<InternetHealthConfidence, number> = {
  unknown: 0,
  low: 1,
  medium: 2,
  high: 3,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const out = value.trim();
  return out || null;
}

function num(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const out = Number(value);
    return Number.isFinite(out) ? out : null;
  }
  return null;
}

function timestamp(value: unknown): string | null {
  const out = text(value);
  if (!out || !Number.isFinite(Date.parse(out))) return null;
  return out;
}

function stringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map(text).filter((item): item is string => item !== null))];
}

export function normalizeInternetHealthStatus(value: unknown): InternetHealthStatus {
  const raw = text(value)?.toLowerCase().replace(/[\s-]+/g, "_") ?? "";
  if (["normal", "ok", "healthy", "clear"].includes(raw)) return "normal";
  if (["watch", "warning", "anomaly", "suspected"].includes(raw)) return "watch";
  if ([
    "degraded", "partial_outage", "single_asn_outage", "multi_asn_partial_outage",
    "international_path_degradation", "selective_service_blocking",
  ].includes(raw)) return "degraded";
  if (["outage", "down", "major_outage", "national_outage"].includes(raw)) return "outage";
  return "unknown";
}

function normalizeConfidence(value: unknown): InternetHealthConfidence {
  const numeric = num(value);
  if (numeric !== null && numeric >= 0 && numeric <= 1) {
    if (numeric >= 0.8) return "high";
    if (numeric >= 0.5) return "medium";
    return "low";
  }
  const raw = text(value)?.toLowerCase() ?? "";
  if (raw === "low" || raw === "medium" || raw === "high") return raw;
  return "unknown";
}

function confidenceScore(value: unknown): number | null {
  const numeric = num(value);
  return numeric !== null && numeric >= 0 && numeric <= 1 ? numeric : null;
}

function sourceKeyOf(value: unknown): InternetHealthSourceKey | "other" {
  const raw = text(value)?.toLowerCase() ?? "";
  if (raw.includes("cloudflare") || raw.includes("radar")) return "cloudflare";
  if (raw.includes("ioda")) return "ioda";
  if (raw.includes("ripe_atlas") || raw.includes("ripe atlas")) return "ripe_atlas";
  if (raw.includes("ripe_ris") || raw.includes("ris_live") || raw.includes("ris live")) return "ripe_ris";
  if (raw.includes("ncdr")) return "ncdr";
  return "other";
}

function rowTypeOf(value: unknown, evidenceFamily: string | null): InternetHealthRowType {
  const raw = text(value)?.toLowerCase() ?? "";
  if (raw === "status") return evidenceFamily === "composite" ? "detector" : "evidence";
  if (raw === "official_evidence") return "official";
  // 防禦性相容早期前端 fixture，不是 production RPC 的 canonical 值。
  if (raw === "detector" || raw === "evidence" || raw === "official") return raw;
  return "unknown";
}

function normalizeMeasurementQualityState(value: unknown): InternetHealthMeasurementQualityState | null {
  const state = text(value)?.toLowerCase();
  if (state === "stream_gap" || state === "empty") return "unavailable";
  return state === "ready" || state === "baseline_building" || state === "partial" || state === "unavailable"
    ? state
    : null;
}

function safeMetadata(
  raw: Record<string, unknown>,
  rowType: InternetHealthRowType,
  sourceKey: InternetHealthSourceKey | "other",
): Record<string, unknown> {
  const metadata = isRecord(raw.metadata) ? raw.metadata : {};
  if (sourceKey === "ripe_atlas" || sourceKey === "ripe_ris") {
    const rawMeasurementState = metadata.measurement_state ?? metadata.quality_state;
    const measurementState = normalizeMeasurementQualityState(rawMeasurementState);
    if (measurementState) return { measurement_state: measurementState };
    // A present but unknown quality state is not equivalent to no state: fail closed.
    return rawMeasurementState == null ? {} : { measurement_state: "unavailable" };
  }
  if (rowType !== "detector") return {};
  const out: Record<string, unknown> = {};
  if (typeof metadata.normal_quorum_met === "boolean") out.normal_quorum_met = metadata.normal_quorum_met;
  for (const key of [
    "fresh_evidence_families", "stale_evidence_families", "restricted_evidence_families",
    "dependency_groups", "decision_reasons",
  ] as const) {
    const values = stringArray(metadata[key]);
    if (values.length) out[key] = values;
  }
  const detectorVersion = text(metadata.detector_version);
  const evidenceClassCount = num(metadata.evidence_class_count);
  if (detectorVersion !== null) out.detector_version = detectorVersion;
  if (evidenceClassCount !== null) out.evidence_class_count = evidenceClassCount;
  if (typeof metadata.coverage_gate_met === "boolean") out.coverage_gate_met = metadata.coverage_gate_met;
  return out;
}

/** 單列 parser；欄位缺失時保守保留 null，不補 0。 */
export function parseInternetHealthEvidence(raw: unknown): InternetHealthEvidence | null {
  if (!isRecord(raw)) return null;
  const entityType = text(raw.entity_type);
  const entityId = text(raw.entity_id);
  const source = text(raw.source);
  if (!entityType || !entityId || !source) return null;

  // RPC contract 明確要求 is_stale。缺欄也視為 stale，避免舊 RPC 靜默顯示正常。
  const isStale = raw.is_stale !== false;
  const effective = normalizeInternetHealthStatus(raw.effective_status);
  const status = isStale ? "unknown" : effective;
  const evidenceFamily = text(raw.evidence_family);
  const rowType = rowTypeOf(raw.row_type, evidenceFamily);
  const sourceKey = sourceKeyOf(source);

  return {
    row_type: rowType,
    source_observation_id: text(raw.source_observation_id),
    entity_type: entityType,
    entity_id: entityId,
    entity_name: text(raw.entity_name),
    source,
    source_key: sourceKey,
    evidence_family: evidenceFamily,
    signal: text(raw.signal),
    reported_status: text(raw.reported_status),
    status,
    incident_kind: text(raw.incident_kind),
    value: num(raw.value),
    unit: text(raw.unit),
    baseline_value: num(raw.baseline_value),
    change_ratio: num(raw.change_ratio),
    confidence: normalizeConfidence(raw.confidence),
    confidence_score: confidenceScore(raw.confidence),
    sample_count: num(raw.sample_count),
    observed_at: timestamp(raw.observed_at),
    source_updated_at: timestamp(raw.source_updated_at),
    collected_at: timestamp(raw.collected_at),
    age_seconds: num(raw.age_seconds),
    is_stale: isStale,
    active_incident_id: text(raw.active_incident_id),
    incident_status: text(raw.incident_status),
    metadata: safeMetadata(raw, rowType, sourceKey),
  };
}

function latestTimestamp(rows: InternetHealthEvidence[]): string | null {
  let latest: string | null = null;
  let latestMs = -Infinity;
  for (const row of rows) {
    const candidate = row.source_updated_at ?? row.observed_at ?? row.collected_at;
    if (!candidate) continue;
    const ms = Date.parse(candidate);
    if (ms > latestMs) {
      latestMs = ms;
      latest = candidate;
    }
  }
  return latest;
}

function worstStatus(rows: InternetHealthEvidence[]): InternetHealthStatus {
  let out: InternetHealthStatus = "unknown";
  for (const row of rows) {
    if (STATUS_RANK[row.status] > STATUS_RANK[out]) out = row.status;
  }
  return out;
}

function conservativeConfidence(rows: InternetHealthEvidence[]): InternetHealthConfidence {
  const known = rows.map((row) => row.confidence).filter((c) => c !== "unknown");
  if (!known.length) return "unknown";
  return known.reduce((a, b) => CONFIDENCE_RANK[a] <= CONFIDENCE_RANK[b] ? a : b);
}

function conservativeConfidenceScore(rows: InternetHealthEvidence[]): number | null {
  const known = rows
    .map((row) => row.confidence_score)
    .filter((score): score is number => score !== null);
  return known.length ? Math.min(...known) : null;
}

interface DetectorMetadataSummary {
  normalQuorumMet: boolean | null;
  freshFamilies: string[];
  staleFamilies: string[];
  restrictedFamilies: string[];
}

function detectorMetadata(rows: InternetHealthEvidence[]): DetectorMetadataSummary {
  const sorted = [...rows].sort((a, b) => {
    const ta = Date.parse(a.source_updated_at ?? a.observed_at ?? "") || 0;
    const tb = Date.parse(b.source_updated_at ?? b.observed_at ?? "") || 0;
    return tb - ta;
  });
  const latest = sorted[0];
  if (!latest) {
    return { normalQuorumMet: null, freshFamilies: [], staleFamilies: [], restrictedFamilies: [] };
  }
  return {
    normalQuorumMet: typeof latest.metadata.normal_quorum_met === "boolean"
      ? latest.metadata.normal_quorum_met
      : null,
    freshFamilies: stringArray(latest.metadata.fresh_evidence_families),
    staleFamilies: stringArray(latest.metadata.stale_evidence_families),
    restrictedFamilies: stringArray(latest.metadata.restricted_evidence_families),
  };
}

function familyListed(key: InternetHealthSourceKey, families: string[]): boolean {
  return SOURCE_FAMILIES[key].some((family) => families.includes(family));
}

function sourceSummary(
  key: InternetHealthSourceKey,
  rows: InternetHealthEvidence[],
  metadata: DetectorMetadataSummary,
): InternetHealthSourceSummary {
  const sourceRows = rows.filter((row) => row.source_key === key);
  // Freshness is transport recency, not a judgment. Fresh RIPE rows commonly
  // have effective_status=unknown while a baseline is still being built.
  const freshRows = sourceRows.filter((row) => !row.is_stale);
  const restricted = RESTRICTED_SOURCE_KEYS.has(key)
    || (sourceRows.length === 0 && familyListed(key, metadata.restrictedFamilies));
  const status = restricted ? "unknown" : worstStatus(freshRows);
  const candidates = freshRows.filter((row) => row.status === status);
  const notable = [...(candidates.length ? candidates : sourceRows)].sort((a, b) => {
    const ta = Date.parse(a.source_updated_at ?? a.observed_at ?? "") || 0;
    const tb = Date.parse(b.source_updated_at ?? b.observed_at ?? "") || 0;
    return tb - ta;
  })[0] ?? null;
  const availability: InternetHealthSourceAvailability = restricted
    ? "restricted"
    : freshRows.length > 0
      ? "fresh"
      : sourceRows.length > 0
        ? "stale"
        : "missing";
  return {
    key,
    label: SOURCE_LABELS[key],
    status,
    fresh: !restricted && freshRows.length > 0,
    availability,
    detector_fresh: familyListed(key, metadata.freshFamilies),
    detector_stale: familyListed(key, metadata.staleFamilies),
    observed_at: restricted ? null : (notable?.observed_at ?? null),
    source_updated_at: restricted ? null : (notable?.source_updated_at ?? null),
    age_seconds: restricted ? null : (notable?.age_seconds ?? null),
    signal: restricted ? null : (notable?.signal ?? null),
    value: restricted ? null : (notable?.value ?? null),
    unit: restricted ? null : (notable?.unit ?? null),
    change_ratio: restricted ? null : (notable?.change_ratio ?? null),
    confidence: restricted ? "unknown" : conservativeConfidence(candidates),
    confidence_score: restricted ? null : conservativeConfidenceScore(candidates),
    sample_count: restricted ? null : (notable?.sample_count ?? null),
    evidence_count: sourceRows.length,
    dependency_group: key === "ripe_atlas" || key === "ripe_ris" ? "ripe_ncc" : null,
  };
}

function ripeSignal(row: InternetHealthEvidence): InternetHealthMeasurementSignal | null {
  const signal = row.signal as InternetHealthMeasurementSignal | null;
  if (!signal) return null;
  if (row.source_key === "ripe_atlas" && RIPE_ATLAS_SIGNALS.has(signal)) return signal;
  if (row.source_key === "ripe_ris" && RIPE_RIS_SIGNALS.has(signal)) return signal;
  return null;
}

function validSampleCount(value: number | null): number | null {
  return value !== null && Number.isInteger(value) && value >= 0 ? value : null;
}

function validMeasurementValue(
  value: number | null,
  unit: InternetHealthMeasurement["unit"],
): number | null {
  if (value === null) return null;
  if (unit === "ratio") return value >= 0 && value <= 1 ? value : null;
  if (unit === "milliseconds") return value >= 0 ? value : null;
  return Number.isInteger(value) && value >= 0 ? value : null;
}

function toRipeMeasurement(row: InternetHealthEvidence): InternetHealthMeasurement | null {
  const signal = ripeSignal(row);
  if (!signal || (row.source_key !== "ripe_atlas" && row.source_key !== "ripe_ris")) return null;
  const isVisibility = signal.startsWith("prefix_visibility_ratio_");
  const unit = RIPE_SIGNAL_UNITS[signal];
  const qualityState = normalizeMeasurementQualityState(row.metadata.measurement_state);
  const sampleCount = validSampleCount(row.sample_count);
  const validatedValue = validMeasurementValue(row.value, unit);
  const hasUsableWindow = row.source_updated_at !== null && sampleCount !== null && sampleCount > 0;
  let value: number | null = validatedValue;
  let state: InternetHealthMeasurementState;
  if (isVisibility && (qualityState !== "ready" || !hasUsableWindow || validatedValue === null)) {
    value = null;
    state = "baseline_building";
  } else if (qualityState === "partial") {
    // A partial window may retain a clearly labelled value, but is never CURRENT.
    state = "partial";
  } else if (qualityState === "baseline_building") {
    value = null;
    state = "baseline_building";
  } else if (qualityState === "unavailable" || !hasUsableWindow) {
    value = null;
    state = "unavailable";
  } else if (validatedValue === null) {
    state = "missing";
  } else {
    state = "available";
  }
  const freshness: InternetHealthMeasurementFreshness = row.is_stale
    ? "stale"
    : state !== "available"
      ? "unavailable"
      : "fresh";
  return {
    source_key: row.source_key,
    dependency_group: "ripe_ncc",
    signal,
    address_family: signal.endsWith("_ipv6") ? 6 : 4,
    value,
    unit,
    sample_count: sampleCount,
    confidence: row.confidence,
    confidence_score: row.confidence_score,
    observed_at: row.observed_at,
    source_updated_at: row.source_updated_at,
    age_seconds: row.age_seconds,
    freshness,
    state,
    quality_state: qualityState,
  };
}

function safeRipeEvidence(row: InternetHealthEvidence): InternetHealthEvidence | null {
  const measurement = toRipeMeasurement(row);
  if (!measurement) return null;
  return {
    ...row,
    source_observation_id: null,
    signal: measurement.signal,
    value: measurement.value,
    unit: measurement.unit,
    sample_count: measurement.sample_count,
    source_updated_at: measurement.source_updated_at,
    is_stale: measurement.freshness !== "fresh",
    baseline_value: null,
    change_ratio: null,
    active_incident_id: null,
    incident_status: null,
    incident_kind: null,
    metadata: measurement.quality_state ? { measurement_state: measurement.quality_state } : {},
  };
}

/**
 * Defense in depth for the browser model. The production RPC already applies
 * a migration-owned allowlist, but an upstream policy regression must not put
 * restricted provider rows (or an unknown future provider) into page memory.
 */
function isPublicEvidence(row: InternetHealthEvidence): boolean {
  // Provider identity wins over a forged/misclassified row_type.
  if (row.source_key === "ioda" || row.source_key === "ripe_atlas" || row.source_key === "ripe_ris") return false;
  if (row.row_type === "detector") return row.evidence_family === "composite";
  if (row.row_type === "official") return row.source_key === "ncdr";
  return row.source_key === "cloudflare" || row.source_key === "ncdr";
}

function activeIncidents(rows: InternetHealthEvidence[]): InternetHealthIncident[] {
  const byId = new Map<string, InternetHealthIncident>();
  for (const row of rows) {
    const id = row.active_incident_id
      ?? (row.row_type === "official" && row.status !== "normal" && row.status !== "unknown"
        ? row.source_observation_id && `official:${row.source_observation_id}`
        : null);
    const incidentStatus = row.incident_status?.toLowerCase() ?? null;
    if (!id || incidentStatus === "closed" || incidentStatus === "resolved") continue;
    const candidate: InternetHealthIncident = {
      id,
      kind: row.incident_kind,
      status: row.incident_status,
      entity_type: row.entity_type,
      entity_id: row.entity_id,
      entity_name: row.entity_name,
      severity: row.status,
      confidence: row.confidence,
      observed_at: row.observed_at,
      source: row.source,
    };
    const current = byId.get(id);
    if (!current || STATUS_RANK[candidate.severity] > STATUS_RANK[current.severity]) byId.set(id, candidate);
  }
  return [...byId.values()].sort((a, b) => STATUS_RANK[b.severity] - STATUS_RANK[a.severity]);
}

function summaryText(status: InternetHealthStatus, phase: InternetHealthAssessmentPhase): string {
  if (status === "normal") return "多來源未見明顯網路異常";
  if (status === "watch") return "部分訊號需要持續觀察";
  if (status === "degraded") return "偵測到局部或服務品質下降";
  if (status === "outage") return "偵測到網路中斷訊號";
  if (phase === "baseline_building") return "量測持續收集中，判定基準建立中";
  return "核心來源不足，暫時無法判斷";
}

/** 將 RPC evidence rows 彙整成 Monitor 卡片模型。 */
export function aggregateInternetHealthRows(rawRows: unknown): InternetHealthSummary {
  const parsedEvidence = Array.isArray(rawRows)
    ? rawRows.map(parseInternetHealthEvidence).filter((row): row is InternetHealthEvidence => row !== null)
    : [];
  const measurements = parsedEvidence
    .map(toRipeMeasurement)
    .filter((measurement): measurement is InternetHealthMeasurement => measurement !== null);
  const safeRipeRows = parsedEvidence
    .map(safeRipeEvidence)
    .filter((row): row is InternetHealthEvidence => row !== null);
  const evidence = parsedEvidence.filter(isPublicEvidence);
  const publicRows = [...evidence, ...safeRipeRows];
  const freshEvidence = evidence.filter((row) => !row.is_stale && row.status !== "unknown");
  const freshDetectors = freshEvidence.filter((row) => row.row_type === "detector");
  const freshOfficial = freshEvidence.filter((row) => row.row_type === "official");
  const detectorMeta = detectorMetadata(freshDetectors);
  const sources = SOURCE_KEYS.map((key) => sourceSummary(key, publicRows, detectorMeta));
  // Provider evidence 是 detector 的輸入，不可蓋過 composite；NCDR active official evidence
  // 則保留為獨立正向中斷證據。
  const primaryRows = freshDetectors.length ? [...freshDetectors, ...freshOfficial] : freshEvidence;
  let overall = worstStatus(primaryRows);

  // normal 只接受 fresh composite 明示 quorum。IODA／RIPE provider 明細受限，
  // 因此不能再靠公開 provider rows 重算 normal；metadata 缺欄一律 unknown。
  if (overall === "normal") {
    const hasQuorumDetector = freshDetectors.some((row) => (
      row.status === "normal" && row.metadata.normal_quorum_met === true
    ));
    if (!hasQuorumDetector) {
      overall = "unknown";
    }
  }
  if (!primaryRows.length) overall = "unknown";

  const assessmentPhase: InternetHealthAssessmentPhase = overall !== "unknown"
    ? "assessed"
    : measurements.some((measurement) => (
        measurement.freshness === "fresh"
        || measurement.state === "baseline_building"
        || measurement.state === "partial"
      ))
      ? "baseline_building"
      : "insufficient_data";

  const contributing = primaryRows.filter((row) => row.status === overall);
  return {
    overall_status: overall,
    confidence: conservativeConfidence(contributing),
    confidence_score: conservativeConfidenceScore(contributing),
    summary: summaryText(overall, assessmentPhase),
    assessment_phase: assessmentPhase,
    last_updated_at: latestTimestamp([
      ...evidence,
      ...safeRipeRows.filter((row) => row.source_updated_at !== null),
    ]),
    fresh_source_count: sources.filter((source) => source.fresh).length,
    public_source_total: sources.filter((source) => source.availability !== "restricted").length,
    source_total: sources.length,
    normal_quorum_met: detectorMeta.normalQuorumMet,
    fresh_evidence_families: detectorMeta.freshFamilies,
    stale_evidence_families: detectorMeta.staleFamilies,
    restricted_evidence_families: detectorMeta.restrictedFamilies,
    sources,
    incidents: activeIncidents(evidence),
    measurements,
    evidence,
  };
}

interface NormalizedTimelineRequest extends InternetHealthTimelineRequest {
  to: string;
  fromMs: number;
  toMs: number;
  bucketSeconds: number;
  unit: InternetHealthMeasurement["unit"];
}

interface ParsedTimelineRow {
  signal: InternetHealthMeasurementSignal;
  addressFamily: 4 | 6;
  observedAt: number;
  sourceUpdatedAt: number | null;
  value: number | null;
  sampleCount: number | null;
  /** metadata.expected_probe_count（正整數；缺值或非法為 null） */
  expectedProbeCount: number | null;
  state: InternetHealthMeasurementQualityState;
}

function normalizeTimelineRequest(request: InternetHealthTimelineRequest): NormalizedTimelineRequest {
  const metric = TIMELINE_METRICS[request.metric];
  if (!metric || metric.source !== request.source) {
    throw new Error(`Invalid internet health timeline source/metric: ${request.source}/${request.metric}`);
  }
  const parsedTo = request.to === undefined
    ? Math.floor(Date.now() / TIMELINE_DEFAULT_ANCHOR_MS) * TIMELINE_DEFAULT_ANCHOR_MS
    : Date.parse(request.to);
  if (!Number.isFinite(parsedTo)) throw new Error("Invalid internet health timeline to timestamp");
  const toMs = Math.floor(parsedTo / 1000) * 1000;
  const fromMs = toMs - TIMELINE_RANGE_SECONDS[request.range] * 1000;
  return {
    ...request,
    to: new Date(toMs).toISOString(),
    fromMs,
    toMs,
    bucketSeconds: TIMELINE_BUCKET_SECONDS[request.range],
    unit: metric.unit,
  };
}

/** Build continuous half-open RPC windows. Only 30d needs chunking for the 5,000-row cap. */
export function planInternetHealthTimelineChunks(
  request: InternetHealthTimelineRequest,
): InternetHealthTimelineChunk[] {
  const normalized = normalizeTimelineRequest(request);
  const chunkSeconds = request.range === "30d"
    ? TIMELINE_30D_CHUNK_SECONDS
    : TIMELINE_RANGE_SECONDS[request.range];
  const chunks: InternetHealthTimelineChunk[] = [];
  for (let fromMs = normalized.fromMs; fromMs < normalized.toMs;) {
    const toMs = Math.min(fromMs + chunkSeconds * 1000, normalized.toMs);
    chunks.push({ from: new Date(fromMs).toISOString(), to: new Date(toMs).toISOString() });
    fromMs = toMs;
  }
  return chunks;
}

function expectedTimelineSignals(
  metric: InternetHealthTimelineMetric,
): readonly [InternetHealthMeasurementSignal, InternetHealthMeasurementSignal] {
  return [`${metric}_ipv4`, `${metric}_ipv6`] as readonly [
    InternetHealthMeasurementSignal,
    InternetHealthMeasurementSignal,
  ];
}

function parseTimelineRow(
  raw: unknown,
  request: NormalizedTimelineRequest,
): ParsedTimelineRow | null {
  if (!isRecord(raw)) return null;
  const rpcSource = TIMELINE_RPC_SOURCES[request.source];
  const expectedFamily = request.source === "ripe_atlas" ? "ripe_atlas" : "ripe_ris";
  if (
    raw.entity_type !== "country"
    || raw.entity_id !== "TW"
    || raw.source !== rpcSource
    || raw.evidence_family !== expectedFamily
  ) return null;

  const [ipv4Signal, ipv6Signal] = expectedTimelineSignals(request.metric);
  const signal = raw.signal;
  if (signal !== ipv4Signal && signal !== ipv6Signal) return null;
  const safeSignal = signal as InternetHealthMeasurementSignal;
  const addressFamily: 4 | 6 = signal === ipv4Signal ? 4 : 6;
  const metadata = isRecord(raw.metadata) ? raw.metadata : {};
  if (metadata.address_family !== addressFamily) return null;
  const rawState = metadata.measurement_state;
  const state = normalizeMeasurementQualityState(rawState) ?? "unavailable";

  const observedAtText = timestamp(raw.observed_at);
  if (observedAtText === null) return null;
  const observedAt = Date.parse(observedAtText) / 1000;
  if (observedAt < request.fromMs / 1000 || observedAt >= request.toMs / 1000) return null;
  const sourceUpdatedText = timestamp(raw.source_updated_at);
  const sourceUpdatedAt = sourceUpdatedText === null ? null : Date.parse(sourceUpdatedText) / 1000;
  const sampleCount = typeof raw.sample_count === "number"
    && Number.isInteger(raw.sample_count)
    && raw.sample_count >= 0
    ? raw.sample_count
    : null;
  const expectedProbeCount = typeof metadata.expected_probe_count === "number"
    && Number.isInteger(metadata.expected_probe_count)
    && metadata.expected_probe_count > 0
    ? metadata.expected_probe_count
    : null;
  const rawValue = typeof raw.value === "number" && Number.isFinite(raw.value) ? raw.value : null;
  const value = validMeasurementValue(rawValue, request.unit);
  const qualityFlags = isRecord(raw.quality_flags) ? raw.quality_flags : null;
  const qualityFailure = qualityFlags === null || [
    "missing_value", "stream_gap", "state_uninitialized",
  ].some((key) => qualityFlags[key] !== undefined && qualityFlags[key] !== false);
  const ready = state === "ready"
    && sourceUpdatedAt !== null
    && sampleCount !== null
    && sampleCount > 0
    && value !== null
    && !qualityFailure;
  return {
    signal: safeSignal,
    addressFamily,
    observedAt,
    sourceUpdatedAt,
    value: ready ? value : null,
    sampleCount,
    expectedProbeCount,
    state: ready
      ? "ready"
      : state === "partial" || qualityFailure
        ? "partial"
        : state === "baseline_building" ? "baseline_building" : "unavailable",
  };
}

function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[middle] ?? null;
  const left = sorted[middle - 1];
  const right = sorted[middle];
  return left === undefined || right === undefined ? null : (left + right) / 2;
}

function aggregateTimelineValue(
  rows: ParsedTimelineRow[],
  metric: InternetHealthTimelineMetric,
): number | null {
  const ready = rows.filter((row) => row.state === "ready" && row.value !== null);
  if (!ready.length) return null;
  const aggregation = TIMELINE_METRICS[metric].aggregation;
  if (aggregation === "weighted_average") {
    const weight = ready.reduce((sum, row) => sum + (row.sampleCount ?? 0), 0);
    return weight > 0
      ? ready.reduce((sum, row) => sum + row.value! * (row.sampleCount ?? 0), 0) / weight
      : null;
  }
  if (aggregation === "median") return median(ready.map((row) => row.value!));
  if (aggregation === "sum") return ready.reduce((sum, row) => sum + row.value!, 0);
  return [...ready].sort((a, b) => b.observedAt - a.observedAt)[0]?.value ?? null;
}

function buildTimelineSeries(
  rows: ParsedTimelineRow[],
  request: NormalizedTimelineRequest,
  addressFamily: 4 | 6,
): InternetHealthTimelineSeries {
  const totalBuckets = TIMELINE_RANGE_SECONDS[request.range] / request.bucketSeconds;
  const expectedSubslotsPerBucket = request.bucketSeconds / TIMELINE_SOURCE_BUCKET_SECONDS;
  const expectedSubslots = totalBuckets * expectedSubslotsPerBucket;
  const buckets = new Map<number, ParsedTimelineRow[]>();
  for (const row of rows) {
    if (row.addressFamily !== addressFamily) continue;
    const index = Math.floor((row.observedAt - request.fromMs / 1000) / request.bucketSeconds);
    if (index < 0 || index >= totalBuckets) continue;
    const bucket = buckets.get(index) ?? [];
    bucket.push(row);
    buckets.set(index, bucket);
  }

  const points: InternetHealthTimelinePoint[] = [];
  let readyBuckets = 0;
  let readySubslots = 0;
  for (let index = 0; index < totalBuckets; index++) {
    const bucketRows = buckets.get(index) ?? [];
    const readyRows = bucketRows.filter((row) => row.state === "ready" && row.value !== null);
    readySubslots += Math.min(readyRows.length, expectedSubslotsPerBucket);
    const value = aggregateTimelineValue(bucketRows, request.metric);
    const hasNonReady = bucketRows.some((row) => row.state !== "ready");
    const complete = readyRows.length === expectedSubslotsPerBucket && !hasNonReady;
    const state: InternetHealthTimelinePointState = bucketRows.length === 0
      ? "empty"
      : complete
        ? "ready"
        : readyRows.length > 0
          ? "partial"
        : bucketRows.some((row) => row.state === "partial") ? "partial" : "unavailable";
    if (state === "ready") readyBuckets++;
    const sampleCount = readyRows.length > 0
      ? readyRows.reduce((sum, row) => sum + (row.sampleCount ?? 0), 0)
      : null;
    // 預期探針數只帶 5 分鐘原值桶（一桶一列）；多桶加權拿不到逐桶值，維持不帶
    const expectedProbeCount = expectedSubslotsPerBucket === 1 ? bucketRows[0]?.expectedProbeCount ?? null : null;
    points.push({
      at: request.fromMs / 1000 + index * request.bucketSeconds,
      value,
      state,
      sampleCount,
      ...(expectedProbeCount !== null ? { expectedProbeCount } : {}),
    });
  }
  return {
    addressFamily,
    signal: expectedTimelineSignals(request.metric)[addressFamily === 4 ? 0 : 1],
    points,
    // Coverage counts the underlying expected five-minute observations, not merely
    // aggregate buckets containing at least one value.
    coverage: expectedSubslots > 0 ? readySubslots / expectedSubslots : 0,
    readyBuckets,
    totalBuckets,
  };
}

/**
 * Parse, de-duplicate and aggregate RPC chunks without retaining raw rows or metadata.
 * This helper is exported so the security and cap behavior stay directly testable.
 */
export function aggregateInternetHealthTimelineRows(
  rawChunks: readonly InternetHealthTimelineChunkResult[],
  request: InternetHealthTimelineRequest,
): InternetHealthTimelineSummary {
  const normalized = normalizeTimelineRequest(request);
  const truncated = rawChunks.some((chunk) => (
    chunk.hitLimit === true || (Array.isArray(chunk.rows) && chunk.rows.length >= TIMELINE_RPC_LIMIT)
  ));
  const deduped = new Map<string, ParsedTimelineRow>();
  for (const chunk of rawChunks) {
    if (!Array.isArray(chunk.rows)) continue;
    for (const raw of chunk.rows) {
      const parsed = parseTimelineRow(raw, normalized);
      if (!parsed) continue;
      const key = `${parsed.signal}|${parsed.observedAt}`;
      if (!deduped.has(key)) deduped.set(key, parsed);
    }
  }
  const rows = [...deduped.values()].sort((a, b) => a.observedAt - b.observedAt);
  const ipv4 = buildTimelineSeries(rows, normalized, 4);
  const ipv6 = buildTimelineSeries(rows, normalized, 6);
  const totalBuckets = ipv4.totalBuckets + ipv6.totalBuckets;
  const readyBuckets = ipv4.readyBuckets + ipv6.readyBuckets;
  const coverage = totalBuckets > 0 ? readyBuckets / totalBuckets : 0;
  const latestAt = rows.reduce<number | null>((latest, row) => (
    row.sourceUpdatedAt !== null && (latest === null || row.sourceUpdatedAt > latest)
      ? row.sourceUpdatedAt
      : latest
  ), null);
  const empty = rows.length === 0;
  return {
    range: normalized.range,
    source: normalized.source,
    metric: normalized.metric,
    unit: normalized.unit,
    from: normalized.fromMs / 1000,
    to: normalized.toMs / 1000,
    bucketSeconds: normalized.bucketSeconds,
    ipv4,
    ipv6,
    coverage,
    latestAt,
    truncated,
    partial: truncated || (!empty && coverage < 1),
    empty,
  };
}

async function fetchInternetHealthTimelineUncached(
  request: InternetHealthTimelineRequest,
): Promise<InternetHealthTimelineSummary> {
  if (!supabaseConfigured) throw new Error("Supabase not configured");
  const chunks = planInternetHealthTimelineChunks(request);
  const rpcSource = TIMELINE_RPC_SOURCES[request.source];
  const signals = [...expectedTimelineSignals(request.metric)];
  const settled = await withLoading(
    `internet-health:timeline:${request.range}:${request.source}:${request.metric}`,
    `網路量測歷史 ${request.range}`,
    Promise.allSettled(chunks.map(async (chunk): Promise<InternetHealthTimelineChunkResult> => {
      const { data, error } = await cachedRpc("get_internet_health_timeseries", {
        p_entity_type: "country",
        p_entity_id: "TW",
        p_from: chunk.from,
        p_to: chunk.to,
        p_sources: [rpcSource],
        p_signals: signals,
        p_limit: TIMELINE_RPC_LIMIT,
      });
      if (error) throw new Error(`get_internet_health_timeseries: ${error.message}`);
      return {
        rows: data,
        hitLimit: Array.isArray(data) && data.length >= TIMELINE_RPC_LIMIT,
      };
    })),
  );
  const rejected = settled.find((result): result is PromiseRejectedResult => result.status === "rejected");
  if (rejected) throw rejected.reason;
  const results = settled.map((result) => (result as PromiseFulfilledResult<InternetHealthTimelineChunkResult>).value);
  return aggregateInternetHealthTimelineRows(results, request);
}

const internetHealthTimelineCache = keyedThunkCache<InternetHealthTimelineSummary>(
  TIMELINE_CACHE_TTL_MS,
  18,
);

export function fetchInternetHealthTimeline(
  request: InternetHealthTimelineRequest,
): Promise<InternetHealthTimelineSummary> {
  const normalized = normalizeTimelineRequest(request);
  const stableRequest: InternetHealthTimelineRequest = {
    range: normalized.range,
    source: normalized.source,
    metric: normalized.metric,
    to: normalized.to,
  };
  const key = `${stableRequest.range}|${stableRequest.source}|${stableRequest.metric}|${stableRequest.to}`;
  return internetHealthTimelineCache(key, () => fetchInternetHealthTimelineUncached(stableRequest));
}

export function invalidateInternetHealthTimelineCache(): void {
  internetHealthTimelineCache.invalidate();
}

async function fetchInternetHealthStatusUncached(): Promise<InternetHealthSummary> {
  if (!supabaseConfigured) throw new Error("Supabase not configured");
  const { data, error } = await withLoading(
    "internet-health:status",
    "電信與網路狀態",
    supabase.rpc("get_internet_health_status", {
      p_entity_type: "country",
      p_entity_ids: ["TW"],
      p_include_evidence: true,
      p_limit: 500,
    }),
  );
  if (error) throw new Error(`get_internet_health_status: ${error.message}`);
  return aggregateInternetHealthRows(data);
}

export const fetchInternetHealthStatus = cachedOnce(fetchInternetHealthStatusUncached, 4 * 60_000);
export function invalidateInternetHealthStatus(): void {
  fetchInternetHealthStatus.invalidate();
}
