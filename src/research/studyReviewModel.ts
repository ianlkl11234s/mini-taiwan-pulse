import type { PresentableResult } from "./researchAnalysisSession";
import type { ResultCollection } from "./bridgeClient";
import { boundsOfPositions } from "./framingCheck";

export type StudyCell = { n: number; total: number; pct: number | null };
export type StudyArea = { name: string; index: number; cells: [StudyCell, StudyCell]; gap: number | null };
export type StudySlice = { id: string; year: number; radius: number; snapshot: string; areas: StudyArea[] };
export type StudyView = { year: number; radius: number; area: string };

function cell(n: unknown, total: unknown): StudyCell | null {
  if (typeof n !== "number" || typeof total !== "number" || !Number.isSafeInteger(n) || !Number.isSafeInteger(total) || n < 0 || total < n) return null;
  return { n, total, pct: total ? n * 100 / total : null };
}

// A result is a complete, immutable county slice. Never combine arbitrary warehouse rows.
export function readStudySlice(result: PresentableResult): StudySlice | null {
  const head = result.rows[0];
  if (!head || head.study_kind !== "school-nearby-v1" || !/^wh-\d+$/.test(result.resultId) ||
      !["MultiPolygon", "Polygon"].includes(result.geometry.type) || result.rows.length !== 22) return null;
  const { study_year: year, study_radius: radius, study_snapshot: snapshot } = head;
  if ((year !== 2025 && year !== 2026) || typeof radius !== "number" || ![100, 300, 500].includes(radius) ||
      typeof snapshot !== "string" || !/^\d{8}T\d{6}Z$/.test(snapshot)) return null;
  const seen = new Set<string>();
  const areas: StudyArea[] = [];
  for (const [index, row] of result.rows.entries()) {
    const a = cell(row.n7, row.d7), b = cell(row.n8, row.d8);
    if (!a || !b || typeof row.name !== "string" || !row.name || row.name.length > 16 || seen.has(row.name) ||
        row.study_kind !== head.study_kind || row.study_year !== year || row.study_radius !== radius ||
        row.study_snapshot !== snapshot || row._wh_dataset !== `npa_accident_incidents_${year}`) return null;
    const gap = a.pct === null || b.pct === null ? null : a.pct - b.pct;
    if (gap === null ? row._style_value !== null : typeof row._style_value !== "number" ||
        !Number.isFinite(row._style_value) || Math.abs(row._style_value - gap) > 0.0001) return null;
    seen.add(row.name);
    areas.push({ name: row.name, index, cells: [a, b], gap });
  }
  return { id: result.resultId, year, radius, snapshot, areas };
}

export function studySlices(results: readonly PresentableResult[]): StudySlice[] {
  const slices = results.map(readStudySlice).filter((s): s is StudySlice => !!s);
  const first = slices[0];
  if (!first || new Set(slices.map(s => s.year + "/" + s.radius)).size !== slices.length) return [];
  for (const s of slices) {
    if (s.snapshot !== first.snapshot) return [];
    for (const area of s.areas) {
      if (!first.areas.some(a => a.name === area.name)) return [];
      for (const other of slices.filter(x => x.year === s.year && x.radius > s.radius)) {
        const match = other.areas.find(a => a.name === area.name);
        if (!match || area.cells.some((c, i) => c.total !== match.cells[i]?.total || c.n > match.cells[i]!.n)) return [];
      }
    }
  }
  return slices;
}

export function switchStudy(collection: ResultCollection, slices: StudySlice[], id: string): ResultCollection {
  const target = collection.items.find(item => item.resultId === id);
  if (!target || !slices.some(s => s.id === id)) return collection;
  return { items: collection.items.map(item => slices.some(s => s.id === item.resultId) ? { ...item, visible: item.resultId === id } : item),
    groups: collection.groups.map(group => group.groupId === target.groupId ? { ...group, visible: true } : group) };
}

export function rowBounds(row: Record<string, unknown>) {
  const geometry = row.geometry as { coordinates?: unknown } | undefined;
  const positions: number[][] = [];
  const walk = (v: unknown, depth: number) => {
    if (!Array.isArray(v) || depth > 4) return;
    if (typeof v[0] === "number" && typeof v[1] === "number") positions.push([v[0], v[1]]);
    else for (const part of v) walk(part, depth + 1);
  };
  walk(geometry?.coordinates, 0);
  return boundsOfPositions(positions);
}
