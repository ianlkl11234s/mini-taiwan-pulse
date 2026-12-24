/**
 * 兩地並排（比較模式 `places`）的純函式：兩個鄉鎮逐項對照，與「差最多」的挑選。
 * 數字、單位、名次、年份、缺值原因一律用鄉鎮檔案的 buildRow／buildTable，不另算一套；null＝未涵蓋，不當成 0。
 */
import { MAX_TIE } from "./townProfileHighlights";
import { DIST_IDS, LIVESTOCK_IDS, buildRow, buildTable, indText, rowValueText, sectionIntro, type ProfileCtx, type ProfileRow, type TableId, type TownBrief, type TownProfile } from "./townProfileModel";
import { NO_PICK_IDS, SECTION_DEFS, type SectionDef, type SectionId } from "./townProfileSections";

/** 地圖、選單、地名牌只要索引就能畫；逐項對照要完整紀錄（PlaceSide） */
export interface Place { code: string; name: string; town: TownBrief }
export interface PlaceSide extends Place { town: TownProfile }
export interface CompareCell { text: string | null; rank: string | null; rankTitle: string | null; missing: string | null; list?: ProfileRow["list"]; sub?: string }
export interface CompareRow { id: string; name: string; year: string | null; hint: string | null; a: CompareCell; b: CompareCell; notes: string[] }
export interface CompareTable { id: TableId; title: string; year: string | null; rows: CompareRow[]; notes: string[] }
export interface CompareSection { id: SectionId; heading: string; rows: CompareRow[]; more: CompareRow[]; moreLead?: SectionDef["moreLead"]; moreGroup?: SectionDef["moreGroup"]; tables: CompareTable[] }
export interface CompareDiff { section: CompareSection; row: CompareRow }

const EXCLUDED: ReadonlySet<SectionId> = new Set(["ethnic", "politics", "kids", "culture", "climate"]);
const PRICE_IDS: ReadonlySet<string> = new Set(["price", "st_pir_std"]);
const TRANSIT_IDS: ReadonlySet<string> = new Set(["bus", "stop"]);
export const DIFF_MAX = 5;
/** 實際差距至少要有全台一般範圍（第 10～90 百分位）的這個比例；只有名次差大、數值幾乎一樣的不列 */
export const DIFF_MIN_SPREAD = 0.25;

const cellOf = (r: ProfileRow): CompareCell => ({ text: rowValueText(r), rank: r.rank, rankTitle: r.rankTitle, missing: r.missing, ...(r.list && { list: r.list }), ...(r.sub && { sub: r.sub }) });

/** 兩邊共同的說明只寫一次；只屬於其中一邊的前面標鄉鎮名 */
function mergeNotes(a: PlaceSide, b: PlaceSide, na: string[], nb: string[]): string[] {
  const shared = na.filter((n) => nb.includes(n));
  const own = (side: PlaceSide, notes: string[]) => notes.filter((n) => !shared.includes(n)).map((n) => `${side.name}：${n}`);
  return [...shared, ...own(a, na), ...own(b, nb)];
}

/** 會影響比較的資料限制（房價借用全縣、公車站牌登錄偏少），單一檔案寫在段落裡，這裡跟著該列 */
function caveats(id: string, town: TownProfile, ctx: ProfileCtx): string[] {
  if (PRICE_IDS.has(id) && town.pir_src === "county") return [ctx.t("compare.placesCountyPrice")];
  if (TRANSIT_IDS.has(id) && town.low_reg === 1) return [ctx.t("territory.stateTransitLowRegistry")];
  // 境內床數不明（非 0）時，含鄰近的床數會少算：單一檔案寫在段落開頭，這裡跟著該列
  if (id === "bed_nb" && !town.ind.bed && town.ind.bed_nb) return [sectionIntro("care", town, ctx) ?? ""].filter(Boolean);
  return [];
}

function compareRow(id: string, a: PlaceSide, b: PlaceSide, ctx: ProfileCtx): CompareRow | null {
  const ra = buildRow(id, a.town, ctx), rb = buildRow(id, b.town, ctx);
  if (ra.value === null && rb.value === null && !ra.keep && !rb.keep) return null;
  // 公車、站牌：顯示一位小數並換短名（同鄉鎮檔案明細）
  if (TRANSIT_IDS.has(id)) {
    for (const [r, side] of [[ra, a], [rb, b]] as const) {
      const v = side.town.ind[id]?.[0];
      if (r.value !== null && typeof v === "number") r.value = indText(ctx.fmt, id, v, 1);
    }
  }
  // 有增有減的題目並排時寫出 +，才不會一邊有負號、一邊看不出方向
  if (id === "growth") for (const [r, side] of [[ra, a], [rb, b]] as const) { if (r.value !== null && !/^[±<]/.test(r.value) && (side.town.ind.growth?.[0] ?? 0) > 0) r.value = `+${r.value}`; }
  const short = TRANSIT_IDS.has(id) ? ctx.t(id === "bus" ? "territory.profile.detailView.bus" : "territory.profile.detailView.stop") : null;
  const notesOf = (r: ProfileRow, side: PlaceSide) => [...(short ? [r.name] : []), ...(r.value === null ? [] : [...(r.caption ? [r.caption] : []), ...r.notes]), ...caveats(id, side.town, ctx)];
  return { id, name: short ?? ra.name, year: ra.year ?? rb.year, hint: ra.hint, a: cellOf(ra), b: cellOf(rb), notes: mergeNotes(a, b, notesOf(ra, a), notesOf(rb, b)) };
}

function compareTable(id: TableId, a: PlaceSide, b: PlaceSide, ctx: ProfileCtx): CompareTable | null {
  const ta = buildTable(id, a.town, ctx), tb = buildTable(id, b.town, ctx);
  const head = ta ?? tb;
  if (!head) return null;
  let rows: CompareRow[];
  if (id === "dist" || id === "livestock") {
    rows = (id === "dist" ? DIST_IDS : [...LIVESTOCK_IDS, "pig_registry"]).flatMap((k) => compareRow(k, a, b, ctx) ?? []);
  } else {
    const cell = (t: typeof ta, k: string): CompareCell => {
      const r = t?.rows.find((x) => x.id === k);
      return { text: r?.value ?? null, rank: r?.aux ?? null, rankTitle: null, missing: r?.missing ?? null };
    };
    rows = head.rows.map((r) => ({ id: r.id, name: r.name, year: null, hint: null, a: cell(ta, r.id), b: cell(tb, r.id), notes: [] }))
      .filter((r) => r.a.text !== null || r.b.text !== null);
  }
  return rows.length ? { id, title: head.title, year: head.year, rows, notes: mergeNotes(a, b, ta?.notes ?? head.notes, tb?.notes ?? head.notes) } : null;
}

export function compareSections(a: PlaceSide, b: PlaceSide, ctx: ProfileCtx): CompareSection[] {
  const rows = (ids: readonly string[]) => ids.flatMap((id) => compareRow(id, a, b, ctx) ?? []);
  return SECTION_DEFS.map((def) => ({
    id: def.id, heading: ctx.t(def.titleKey), rows: rows(def.main), more: rows(def.more), moreGroup: def.moreGroup, moreLead: def.moreLead,
    tables: [...(def.tables?.main ?? []), ...(def.tables?.more ?? [])].flatMap((id) => compareTable(id, a, b, ctx) ?? []),
  })).filter((s) => s.rows.length + s.more.length + s.tables.length > 0);
}

/** 每題的全台一般範圍（第 10～90 百分位差）；資料換版後自動失效 */
const spreads = new WeakMap<ProfileCtx["towns"], Map<string, number>>();
function spreadOf(id: string, towns: ProfileCtx["towns"]): number {
  let cache = spreads.get(towns);
  if (!cache) { cache = new Map(); spreads.set(towns, cache); }
  const hit = cache.get(id);
  if (hit !== undefined) return hit;
  const vs = Object.values(towns).flatMap((t) => { const v = t.ind[id]?.[0]; return typeof v === "number" && Number.isFinite(v) ? [v] : []; }).sort((x, y) => x - y);
  const q = (p: number) => vs[Math.floor(p * (vs.length - 1))] ?? 0;
  const spread = q(0.9) - q(0.1);
  cache.set(id, spread);
  return spread;
}

/** 名次差距（全台相對位置 0–1）；不能公平比較的回 null */
export function diffScore(id: string, a: TownProfile, b: TownProfile, towns: ProfileCtx["towns"]): number | null {
  const x = a.ind[id], y = b.ind[id];
  for (const [ind, town] of [[x, a], [y, b]] as const) {
    if (!ind || !ind[0] || !Number.isFinite(ind[0]) || !Number.isFinite(ind[3]) || ind[3] === null || ind[6] > MAX_TIE) return null;
    if (PRICE_IDS.has(id) && town.pir_src !== "town") return null;
    if (TRANSIT_IDS.has(id) && town.low_reg) return null;
  }
  const spread = spreadOf(id, towns);
  if (!(spread > 0) || Math.abs(x![0] - y![0]) < spread * DIFF_MIN_SPREAD) return null;
  return Math.abs(x![3] - y![3]);
}

/** 差最多的項目：每一類最多一項、最多 5 項；族群與政治不挑 */
export function topDiffs(sections: CompareSection[], a: PlaceSide, b: PlaceSide, ctx: ProfileCtx): CompareDiff[] {
  return sections.filter((s) => !EXCLUDED.has(s.id)).flatMap((section) => {
    const best = section.rows.flatMap((row) => { const score = NO_PICK_IDS.has(row.id) ? null : diffScore(row.id, a.town, b.town, ctx.towns); return score === null ? [] : [{ row, score }]; })
      .sort((p, q) => q.score - p.score || p.row.id.localeCompare(q.row.id))[0];
    return best ? [{ section, ...best }] : [];
  }).sort((p, q) => q.score - p.score || p.row.id.localeCompare(q.row.id)).slice(0, DIFF_MAX).map(({ section, row }) => ({ section, row }));
}

/** 選鄉鎮的清單：依代碼排序（同縣市相鄰）；搜尋比對中英文名與縣市，「台」「臺」視為同字 */
export interface PlaceOption { code: string; name: string; county: string; search: string }
const norm = (s: string) => s.toLowerCase().replace(/台/g, "臺").replace(/\s+/g, "");
export function placeOptions(ctx: ProfileCtx): PlaceOption[] {
  return Object.entries(ctx.towns).sort(([p], [q]) => p.localeCompare(q)).map(([code, town]) => {
    const county = ctx.countyName(town.co, code.slice(0, 5));
    return { code, name: ctx.lang === "en" ? town.en : town.tw, county, search: norm(`${town.co}${town.tw} ${town.en} ${county}`) };
  });
}
export const filterPlaces = (options: readonly PlaceOption[], query: string): PlaceOption[] => {
  const q = norm(query);
  return q ? options.filter((o) => o.search.includes(q)) : [...options];
};
