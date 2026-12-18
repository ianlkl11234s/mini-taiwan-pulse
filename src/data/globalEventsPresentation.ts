import { globalEventsToGeoJSON, type GlobalEventPoint, type GlobalEventRecord } from "./globalEventsLoader";
import { GLOBAL_EVENT_SEVERITIES } from "./globalEventsTypes";

export type GlobalEventsView = "recent7d" | "timeline" | "monthly";
export const GLOBAL_EVENT_ICON_RADIUS = 8;

/**
 * Rolling selected days, never the timeline's forward-looking seven-day window.
 * Floors to the minute so repeated calls that land in the same minute (periodic
 * refresh callers comparing bounds to detect a genuinely new window) produce an
 * identical, comparable key instead of always missing on raw millisecond `Date.now()`.
 */
export function recentGlobalEventWindow(nowMs = Date.now(), days = 7): { start: string; end: string } {
  const alignedNow = Math.floor(nowMs / 60_000) * 60_000;
  return { start: new Date(alignedNow - days * 86_400_000).toISOString(), end: new Date(alignedNow).toISOString() };
}

/** One latest version per event within the requested overview, not a fabricated end-time. */
export function selectGlobalEventsOverview<T extends GlobalEventRecord>(rows: readonly T[]): T[] {
  const winners = new Map<string, T>();
  for (const row of rows) {
    const old = winners.get(row.eventId);
    if (!old || (row.publicationNo ?? 0) > (old.publicationNo ?? 0)
      || ((row.publicationNo ?? 0) === (old.publicationNo ?? 0)
        && (Date.parse(row.displayFrom ?? "") || 0) > (Date.parse(old.displayFrom ?? "") || 0))) {
      winners.set(row.eventId, row);
    }
  }
  return dedupeGlobalEventPlaces(rows.filter((row) => {
    const winner = winners.get(row.eventId);
    return winner?.versionId === row.versionId
      && winner.lifecycleState !== "retracted" && winner.lifecycleState !== "superseded";
  }));
}

export function dedupeGlobalEventPlaces<T extends GlobalEventRecord>(rows: readonly T[]): T[] {
  const seen = new Set<string>();
  return rows.filter((row) => {
    // Qwen explicitly linked these candidates to the same batch-scoped event. Source-derived
    // place IDs may differ while the real point/semantics are identical; only the display dedupes.
    const placeIdentity = row.aiGroupId && row.coordinates !== null
      ? `${coordinateKey(row.coordinates)}/${row.locationKind}/${row.countryCodeScheme ?? ""}:${row.countryCode ?? ""}`
      : row.placeKey ?? row.displayPlaceId ?? row.eventPlaceId;
    const key = `${row.eventId}/${placeIdentity}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function coordinateKey(coordinates: readonly number[]): string {
  return coordinates.map((value) => value.toFixed(6)).join(",");
}

/** Camera-independent layout. Native symbol offsets move pixels, never geographic anchors. */
export function layoutGlobalEventPoints(
  rows: readonly GlobalEventPoint[],
  expandedGroups: ReadonlySet<string> = new Set(),
): {
  points: GeoJSON.FeatureCollection<GeoJSON.Point>;
  anchors: GeoJSON.FeatureCollection<GeoJSON.Point>;
  clusters: GeoJSON.FeatureCollection<GeoJSON.Point>;
} {
  const groups = new Map<string, GlobalEventPoint[]>();
  for (const row of dedupeGlobalEventPlaces(rows)) {
    const key = coordinateKey(row.coordinates);
    const group = groups.get(key) ?? [];
    group.push(row);
    groups.set(key, group);
  }
  const points: GeoJSON.FeatureCollection<GeoJSON.Point> = { type: "FeatureCollection", features: [] };
  const anchors: GeoJSON.FeatureCollection<GeoJSON.Point> = { type: "FeatureCollection", features: [] };
  const clusters: GeoJSON.FeatureCollection<GeoJSON.Point> = { type: "FeatureCollection", features: [] };
  for (const [groupKey, group] of groups) {
    group.sort((a, b) => a.eventId.localeCompare(b.eventId));
    if (group.length > 6) {
      clusters.features.push({ type: "Feature", geometry: { type: "Point", coordinates: group[0]!.coordinates },
        properties: { group_key: groupKey, point_count: group.length, expanded: expandedGroups.has(groupKey) } });
      if (!expandedGroups.has(groupKey)) continue;
    }
    if (group.length > 1) anchors.features.push({ type: "Feature", geometry: { type: "Point", coordinates: group[0]!.coordinates },
      properties: { group_key: groupKey, display_only: true } });
    for (const [index, row] of group.entries()) {
      const feature = globalEventsToGeoJSON([row]).features[0]!;
      const iconScale = (GLOBAL_EVENT_SEVERITIES.find((item) => item.value === row.severity)?.radius ?? 4.5) / GLOBAL_EVENT_ICON_RADIUS;
      let offsetX = 0;
      let offsetY = 0;
      if (group.length > 1) {
        const ring = Math.floor(index / 12);
        const count = Math.min(12, group.length - ring * 12);
        const angle = (index % 12) * 2 * Math.PI / count - Math.PI / 2;
        const radius = group.length === 2 ? 13 : Math.max(22, Math.min(12, group.length) * 4) + ring * 30;
        offsetX = Math.cos(angle) * radius;
        offsetY = Math.sin(angle) * radius;
      }
      feature.properties = { ...feature.properties, original_lng: row.coordinates[0], original_lat: row.coordinates[1],
        display_offset: group.length > 1, colocated_count: group.length,
        display_offset_x: offsetX, display_offset_y: offsetY, icon_scale: iconScale,
        // Mapbox multiplies icon-offset by icon-size; normalize so severity never changes spacing.
        icon_offset: [offsetX / iconScale, offsetY / iconScale] };
      points.features.push(feature);
    }
  }
  return { points, anchors, clusters };
}

/** Static quadratic association arc. Unwrapped longitude takes the short dateline crossing. */
export function globalEventAssociationArc(from: [number, number], to: [number, number]): number[][] {
  const toLng = to[0] + 360 * Math.round((from[0] - to[0]) / 360);
  const dx = toLng - from[0];
  const dy = to[1] - from[1];
  const bend = 0.18;
  const control = [(from[0] + toLng) / 2 - dy * bend, Math.max(-80, Math.min(80, (from[1] + to[1]) / 2 + dx * bend))];
  return Array.from({ length: 33 }, (_, i) => {
    const t = i / 32;
    return [(1 - t) ** 2 * from[0] + 2 * (1 - t) * t * control[0]! + t ** 2 * toLng,
      (1 - t) ** 2 * from[1] + 2 * (1 - t) * t * control[1]! + t ** 2 * to[1]];
  });
}

/** Minimum spanning association tree: connected but no invented origin/direction or all-pairs hairball. */
export function globalEventRelations(rows: readonly GlobalEventPoint[]): GeoJSON.FeatureCollection<GeoJSON.LineString> {
  const countryIdentity = (row: GlobalEventPoint): string | null => {
    if (row.countryCode) return `${row.countryCodeScheme ?? "published"}:${row.countryCode}`;
    // Published representative points already carry verified country-level semantics even
    // when legacy event_places omitted country_code. Use the named country, never infer ISO.
    return row.locationKind === "country_center" && row.placeName?.trim()
      ? `country-name:${row.placeName.normalize("NFKC").trim()}` : null;
  };
  const events = new Map<string, GlobalEventPoint[]>();
  for (const row of dedupeGlobalEventPlaces(rows)) {
    const country = countryIdentity(row);
    if (!country) continue;
    const places = events.get(row.eventId) ?? [];
    if (!places.some((p) => countryIdentity(p) === country)) places.push(row);
    events.set(row.eventId, places);
  }
  const features: GeoJSON.Feature<GeoJSON.LineString>[] = [];
  for (const [eventId, unsorted] of events) {
    const places = [...unsorted].sort((a, b) => countryIdentity(a)!.localeCompare(countryIdentity(b)!));
    if (places.length < 2) continue;
    const connected = [places.shift()!];
    while (places.length) {
      let best = { distance: Infinity, from: connected[0]!, index: 0 };
      for (const from of connected) for (const [index, to] of places.entries()) {
        const deltaLng = to.coordinates[0] - from.coordinates[0];
        const dx = deltaLng - 360 * Math.round(deltaLng / 360);
        const distance = dx ** 2 + (to.coordinates[1] - from.coordinates[1]) ** 2;
        if (distance < best.distance) best = { distance, from, index };
      }
      const to = places.splice(best.index, 1)[0]!;
      if (best.distance > 0) features.push({ type: "Feature", geometry: { type: "LineString", coordinates: globalEventAssociationArc(best.from.coordinates, to.coordinates) },
        properties: { ...globalEventsToGeoJSON([to]).features[0]!.properties, event_id: eventId, relation_kind: "association" } });
      connected.push(to);
    }
  }
  return { type: "FeatureCollection", features };
}

/** 地圖短標題從這個縮放開始出現（全球縮放不顯示）。 */
export const GLOBAL_EVENT_LABEL_MIN_ZOOM = 4;

/** 地圖短標題：中文標題取前 14 字，超過加「…」。 */
export function globalEventShortLabel(title: string): string {
  const chars = [...title.trim()];
  return chars.length > 14 ? `${chars.slice(0, 14).join("")}…` : chars.join("");
}

/** Age uses source observation for candidates and event validFrom for published
 * records. Availability is a separate upper bound; reassessment never renews age.
 * Missing dates and severity remain unknown, never silently become zero. */
export function filterGlobalEvents<T extends GlobalEventRecord>(
  rows: readonly T[], asOfSeconds: number, days: number, category = "all", minSeverity = 0, taiwanOnly = false,
): T[] {
  const end = asOfSeconds * 1000;
  const start = end - days * 86_400_000;
  return rows.filter((row) => {
    const timestamp = Date.parse(row.validFrom ?? (row.candidateId ? "" : row.publishedAt ?? row.displayFrom ?? ""));
    const available = Date.parse(row.displayFrom ?? row.availableAt ?? row.publishedAt ?? "");
    return Number.isFinite(timestamp) && timestamp >= start && timestamp <= end
      && Number.isFinite(available) && available <= end
      && (category === "all" || row.category === category)
      // Structured assessment only: prose and missing values cannot establish a relationship.
      && (!taiwanOnly || row.taiwanRelationship === "direct" || row.taiwanRelationship === "indirect")
      && (minSeverity === 0 || (row.severity !== null && row.severity >= minSeverity));
  });
}

/** 圖例狀態列的件數與最新收到時間。
 * 「未定位」只指沒有座標（coordinates === null）；生命週期已撤回／取代而藏起的事件（mapSuppressed）
 * 有座標，不算缺資料，兩邊都不計。藏起來的雜訊只從地圖件數扣掉（與 hook 的 noiseHidden 同口徑：有座標且未藏起者）。 */
export function summarizeGlobalEventCounts(
  entries: readonly GlobalEventRecord[], noiseHidden: number,
): { mapped: number; unlocated: number; latest: number } {
  const mapped = new Set<string>();
  const unlocated = new Set<string>();
  let latest = -Infinity;
  for (const entry of entries) {
    if (!entry.coordinates) unlocated.add(entry.eventId);
    else if (!entry.mapSuppressed && !(noiseHidden > 0 && entry.decision === "drop_noise")) mapped.add(entry.eventId);
    const available = Date.parse(entry.availableAt ?? entry.publishedAt ?? "");
    if (Number.isFinite(available) && available > latest) latest = available;
  }
  for (const id of mapped) unlocated.delete(id);
  return { mapped: mapped.size, unlocated: unlocated.size, latest };
}

/** 事件有多個地點時，導覽（飛過去、展開群組）與 popup／選取標記必須解析到同一個地點：
 * 一律取第一個 Point feature，不讓後面的覆蓋。 */
export function firstPointFeatureByEvent<P extends { event_id?: unknown }>(
  features: readonly GeoJSON.Feature<GeoJSON.Geometry, P | null>[],
): Map<string, { properties: P; coords: [number, number] }> {
  const out = new Map<string, { properties: P; coords: [number, number] }>();
  for (const feature of features) {
    if (!feature.properties || feature.geometry.type !== "Point") continue;
    const eventId = String(feature.properties.event_id);
    if (!out.has(eventId)) out.set(eventId, { properties: feature.properties, coords: feature.geometry.coordinates as [number, number] });
  }
  return out;
}
