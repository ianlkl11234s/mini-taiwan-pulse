import type { ViewportRect } from "./viewportFit";

export type FramingCheck = {
  /** 0–1 (2 decimals): projected bbox of everything drawn ∩ safe rect ÷ safe rect. null = no analysis result on the map. */
  safeCoverage: number | null;
  /** Results drawn as outline only (lost the fill slot). */
  outlineOnlyResultIds: string[];
  /** Rows currently shown in the analysis legend. */
  legendCount: number;
  /**
   * 0–1 (2 decimals): of the labelled top N (`_label_rank` ≤ labelTopN, proportional results) the share whose label Mapbox actually
   * drew (not culled by collision) and that is on the map and not under a panel. null = no labelled ranking on the map. Lets the
   * Agent see "the top 15 are all stacked into one blob" without a screenshot.
   */
  topLabelsPlaced?: number | null;
  /**
   * 0–1 (2 decimals): share of the ranked points (the labelled top N; all drawn points, sampled to 1,500, when the result has no
   * labelled ranking) that sit under a panel / card / legend. Off-screen points are not counted here (see safeCoverage).
   * null = nothing drawn.
   */
  occludedShare?: number | null;
};

export type ProjectFn = (lngLat: [number, number]) => { x: number; y: number };
export type LngLatBounds = readonly [number, number, number, number];

/** Merged [west, south, east, north] of lng/lat positions; null when none are finite. */
export function boundsOfPositions(positions: Iterable<readonly number[]>): [number, number, number, number] | null {
  let w = Infinity; let s = Infinity; let e = -Infinity; let n = -Infinity;
  for (const p of positions) {
    const lng = p[0]; const lat = p[1];
    if (typeof lng !== "number" || typeof lat !== "number" || !Number.isFinite(lng) || !Number.isFinite(lat)) continue;
    w = Math.min(w, lng); e = Math.max(e, lng); s = Math.min(s, lat); n = Math.max(n, lat);
  }
  return w === Infinity ? null : [w, s, e, n];
}

/**
 * Share of the safe rectangle covered by the screen-space bbox of the drawn results.
 * Corners and edge midpoints are projected (curved globe edges); a point not on screen (non-finite) counts as
 * outside. A degenerate (point-like) box is widened to 1 px so a lone point inside the safe area is not "off screen".
 * Returns null when there is no bbox or the safe rect is empty.
 */
export function safeCoverageOf(project: ProjectFn, safe: ViewportRect, bounds: LngLatBounds | null): number | null {
  if (!bounds) return null;
  const safeArea = (safe.right - safe.left) * (safe.bottom - safe.top);
  if (!(safeArea > 0)) return null;
  const [w, s, e, n] = bounds;
  const mx = (w + e) / 2; const my = (s + n) / 2;
  const samples: [number, number][] = [[w, s], [mx, s], [e, s], [w, my], [e, my], [w, n], [mx, n], [e, n]];
  let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
  try {
    for (const lngLat of samples) {
      const p = project(lngLat);
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return 0;
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    }
  } catch { return 0; }
  if (maxX - minX < 1) { const c = (minX + maxX) / 2; minX = c - 0.5; maxX = c + 0.5; }
  if (maxY - minY < 1) { const c = (minY + maxY) / 2; minY = c - 0.5; maxY = c + 0.5; }
  const ix = Math.min(maxX, safe.right) - Math.max(minX, safe.left);
  const iy = Math.min(maxY, safe.bottom) - Math.max(minY, safe.top);
  if (ix <= 0 || iy <= 0) return 0;
  // 在畫面內的結果至少回 0.01，0 只代表完全不在畫面上（單點結果四捨五入後不會變成 0）
  return Math.max(0.01, Math.round(Math.min(1, (ix * iy) / safeArea) * 100) / 100);
}

export function buildFramingCheck(input: { project: ProjectFn; safe: ViewportRect; bounds: LngLatBounds | null; outlineOnlyResultIds: readonly string[]; legendCount: number; rank?: FramingRank }): FramingCheck {
  return {
    safeCoverage: safeCoverageOf(input.project, input.safe, input.bounds),
    outlineOnlyResultIds: [...input.outlineOnlyResultIds],
    legendCount: input.legendCount,
    ...(input.rank ? { topLabelsPlaced: topLabelsPlacedOf(input.project, input.rank), occludedShare: occludedShareOf(input.project, input.rank) } : {}),
  };
}

export type LngLat = readonly [number, number];
export type FramingRank = {
  /** Size of the labelled top N; 0 / absent when the result has no labelled ranking. */
  topN: number;
  /** Every ranked point (rank ≤ topN) and the labels Mapbox currently renders (their `_label_rank`s). */
  ranked: readonly { rank: number; lngLat: LngLat }[];
  placedRanks: Iterable<number>;
  /** Fallback when there is no ranking: all drawn positions (sampled by the caller). */
  allPositions: readonly LngLat[];
  /** Panels / cards / legend rects in map-local px (ViewportContext.overlays). */
  overlays: readonly ViewportRect[];
  viewport: ViewportRect;
};

const round2 = (value: number) => Math.round(value * 100) / 100;

function screenOf(project: ProjectFn, lngLat: LngLat): { x: number; y: number } | null {
  try {
    const p = project([lngLat[0], lngLat[1]]);
    return Number.isFinite(p.x) && Number.isFinite(p.y) ? p : null;
  } catch { return null; }
}
const onMap = (p: { x: number; y: number }, v: ViewportRect) => p.x >= v.left && p.x <= v.right && p.y >= v.top && p.y <= v.bottom;
const underPanel = (p: { x: number; y: number }, overlays: readonly ViewportRect[]) => overlays.some(o => p.x >= o.left && p.x <= o.right && p.y >= o.top && p.y <= o.bottom);

/**
 * Share of the eligible ranks whose label is placed AND whose point is on the map and not under a panel.
 * The denominator is the number of distinct ranks (≤ topN) actually present, not `topN` itself: a result with
 * fewer ranked points than `labelTopN` has no labels that could be missing. Null when none are eligible.
 */
export function topLabelsPlacedOf(project: ProjectFn, rank: FramingRank): number | null {
  if (!(rank.topN > 0)) return null;
  const eligible = new Set(rank.ranked.filter(item => item.rank <= rank.topN).map(item => item.rank));
  if (!eligible.size) return null;
  const placed = new Set(rank.placedRanks);
  const seen = new Set<number>();
  for (const item of rank.ranked) {
    if (item.rank > rank.topN || !placed.has(item.rank)) continue;
    const p = screenOf(project, item.lngLat);
    if (p && onMap(p, rank.viewport) && !underPanel(p, rank.overlays)) seen.add(item.rank);
  }
  return round2(seen.size / eligible.size);
}

/** Share of the ranked (else all drawn) points that are on the map but under a panel / card / legend. */
export function occludedShareOf(project: ProjectFn, rank: FramingRank): number | null {
  const points: LngLat[] = rank.topN > 0 && rank.ranked.length ? rank.ranked.filter(item => item.rank <= rank.topN).map(item => item.lngLat) : [...rank.allPositions];
  if (!points.length) return null;
  let hidden = 0;
  for (const lngLat of points) {
    const p = screenOf(project, lngLat);
    if (p && onMap(p, rank.viewport) && underPanel(p, rank.overlays)) hidden += 1;
  }
  return round2(hidden / points.length);
}
