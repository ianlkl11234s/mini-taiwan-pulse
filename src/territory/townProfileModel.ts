/**
 * 鄉鎮檔案（town_profiles_20261214.json）：資料契約、延遲載入，以及把數字組成句子與列的純函式。
 * 檔案只有數字、代碼、旗標（null＝未涵蓋、0＝真的 0）；顯示文字全由三語 i18n 模板加數字組成，不寫死在元件。
 * 只寫事實，不加評價。契約正本：taipei-gis-analytics …/tw_h3_grid_20261214/FRONTEND_HANDOFF.md §7.4。
 */
import { withLoading } from "../lib/loadingRegistry";
import type { LocaleSnapshot } from "../state/localeStore";
import type { StaticMessageKey } from "../i18n/keys";
import type { GradeState, TerritoryLang } from "./territoryAttributes";

export const TOWN_PROFILES_URL = "./geo/h3_territory/town_profiles_20261214.json";

/** ind 的值：[value, rank, rank_total, position, rank_type, type_total, tie] */
export type IndTuple = [number, number, number, number, number | null, number | null, number];
export interface IndicatorDef {
  zh: string; en: string; ja: string; unit: string; decimals: number;
  /** +1 越大越好、-1 越小越好、0 中性 */
  direction: number; aux: boolean;
}
export interface TownProfile {
  co: string; tw: string; en: string;
  ty: "urban" | "town" | "rural" | "mountain" | null;
  sc: [number | null, string | null][];
  ind: Record<string, IndTuple | null>;
  nat: number | null; soc: number | null; occ: number | null;
  pir_src: "town" | "county" | null;
  low_reg: number; comp: number | null;
  div: [string, number][]; spec: [string, number, number] | null;
  sim: string[]; stn: number | null; elev: number | null; attr: number | null; herit: number | null;
  hi: string[]; lo: string[]; bbox: [number, number, number, number];
}
export interface TownProfilesFile {
  _schema: { n_towns: number; scores_order: string[]; indicators: Record<string, IndicatorDef>; industry_div: Record<string, string> };
  towns: Record<string, TownProfile>;
}

let promise: Promise<TownProfilesFile> | null = null;
/** 第一次開鄉鎮檔案才抓；註冊 loadingRegistry，失敗可重試（下次呼叫重抓） */
export function loadTownProfiles(label: string): Promise<TownProfilesFile> {
  if (!promise) {
    promise = withLoading("territory-town-profiles", label, fetch(TOWN_PROFILES_URL).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<TownProfilesFile>;
    }).then((data) => {
      if (!data?._schema?.indicators || !data.towns) throw new Error("town_profiles 契約不符");
      return data;
    })).catch((err) => { promise = null; throw err; });
  }
  return promise;
}

// ── 區段與列 ──────────────────────────────────────────────────────
export type SectionId = "population" | "care" | "transport" | "work" | "housing" | "hazard";
/** 六段與每段列出的指標（輔助指標 bed_nb、stop、flood、debris 也列，但不進前三／後三） */
export const SECTIONS: readonly { id: SectionId; ids: readonly string[] }[] = [
  { id: "population", ids: ["reg_pop", "growth", "old"] },
  { id: "care", ids: ["bed", "bed_nb", "er", "cvs"] },
  { id: "transport", ids: ["bus", "stop", "accident_per_km2"] },
  { id: "work", ids: ["st_jobs_ratio", "st_prod_per_worker", "tour_lodging_count"] },
  { id: "housing", ids: ["st_pir_std", "inc", "price"] },
  { id: "hazard", ids: ["forest", "flood", "debris", "st_shelter_indoor_per100"] },
];

type T = LocaleSnapshot["t"];
type Fmt = (n: number, o?: Intl.NumberFormatOptions) => string;

export interface ProfileCtx {
  t: T; fmt: Fmt; lang: TerritoryLang;
  schema: TownProfilesFile["_schema"];
  /** 行業大類代碼 → 介面語系名稱（英日文取 attributes 的 biz_div_*） */
  bizName: (code: string) => string;
  /** 縣市中文名 → 介面語系（英文用 placeName；中日文原樣） */
  countyName: (zh: string, code: string) => string;
  towns: TownProfilesFile["towns"];
}

const fixed = (fmt: Fmt, v: number, d: number) => fmt(v, { minimumFractionDigits: d, maximumFractionDigits: d });
/** 英文句首大寫（其他語系原樣） */
const cap = (s: string, lang: TerritoryLang) => (lang === "en" && s ? s[0]!.toUpperCase() + s.slice(1) : s);

/** 單位（資料的中文單位碼）→ 介面語系；沒有對應就原樣 */
const UNIT_KEYS: Record<string, StaticMessageKey> = {
  人: "territory.profile.unit.person", "%": "territory.profile.unit.pct", 床: "territory.profile.unit.bed", 家: "territory.profile.unit.store",
  萬元: "territory.profile.unit.wan", km: "territory.profile.unit.km", 年: "territory.profile.unit.year", 件: "territory.profile.unit.case",
  倍: "territory.profile.unit.ratio", "萬／坪": "territory.profile.unit.wanPing",
};
export const unitText = (t: T, unit: string): string => (UNIT_KEYS[unit] ? t(UNIT_KEYS[unit]!) : unit);

/** 名次文字：tie>1 寫「並列第 r 名」，共幾個同值放在說明（大量並列的 0 不寫成倒數） */
export function rankLabel(t: T, ind: IndTuple): { text: string; title: string } {
  const [, rank, total, , , , tie] = ind;
  if (tie > 1) return { text: t("territory.profile.rank.rowTie", { r: rank }), title: t("territory.profile.rank.of", { total, tie }) };
  return { text: t("territory.profile.rank.row", { r: rank }), title: t("territory.profile.rank.ofSingle", { total }) };
}
/** 句子裡的名次（「第 11」「並列第 11」） */
const rankInline = (t: T, ind: IndTuple) => t(ind[6] > 1 ? "territory.profile.rank.nthTie" : "territory.profile.rank.nth", { r: ind[1] });

/** 前三／後三與相似鄉鎮表頭用的短名（長名如「住在班次夠多站牌 600 公尺內的人口比例」會把數字擠掉） */
const SHORT_KEYS: Record<string, StaticMessageKey> = {
  reg_pop: "territory.profile.short.reg_pop", growth: "territory.profile.short.growth", old: "territory.profile.short.old",
  bed: "territory.profile.short.bed", bed_nb: "territory.profile.short.bed_nb", cvs: "territory.profile.short.cvs", er: "territory.profile.short.er",
  bus: "territory.profile.short.bus", stop: "territory.profile.short.stop", accident_per_km2: "territory.profile.short.accident_per_km2",
  st_jobs_ratio: "territory.profile.short.st_jobs_ratio", st_prod_per_worker: "territory.profile.short.st_prod_per_worker",
  tour_lodging_count: "territory.profile.short.tour_lodging_count", st_pir_std: "territory.profile.short.st_pir_std", inc: "territory.profile.short.inc",
  price: "territory.profile.short.price", forest: "territory.profile.short.forest", flood: "territory.profile.short.flood",
  debris: "territory.profile.short.debris", st_shelter_indoor_per100: "territory.profile.short.st_shelter_indoor_per100",
};
export const shortName = (t: T, id: string): string | null => (SHORT_KEYS[id] ? t(SHORT_KEYS[id]!) : null);

export interface ProfileRow {
  id: string; name: string;
  /** null＝未涵蓋（不畫位置、不排名） */
  value: string | null; unit: string;
  /** 單位緊貼數字（%）；其餘單位與數字隔一小空格 */
  tight: boolean;
  position: number | null; rank: string | null; rankTitle: string | null;
}
/** 英文金額：資料單位是萬元（／坪），英文介面寫 NT$400k／NT$1.2M，不寫「×NT$10k」 */
export function enMoney(t: T, fmt: Fmt, v: number, perPing: boolean): string {
  const k = v * 10;
  const base = k >= 1000 ? `NT$${fixed(fmt, k / 1000, 1)}M` : `NT$${fmt(Math.round(k), { maximumFractionDigits: 0 })}k`;
  return perPing ? base + t("territory.profile.unit.perPing") : base;
}
export function buildRow(id: string, town: TownProfile, ctx: ProfileCtx, short = false): ProfileRow {
  const def = ctx.schema.indicators[id];
  const name = (short || id === "growth" ? shortName(ctx.t, id) : null) ?? (def ? def[ctx.lang === "zh-TW" ? "zh" : ctx.lang] : id);
  const ind = town.ind[id] ?? null;
  if (!def || !ind || ind[0] === null || ind[0] === undefined) return { id, name, value: null, unit: "", tight: false, position: null, rank: null, rankTitle: null };
  const r = rankLabel(ctx.t, ind);
  const money = ctx.lang === "en" && (def.unit === "萬元" || def.unit === "萬／坪");
  const value = money ? enMoney(ctx.t, ctx.fmt, ind[0], def.unit === "萬／坪") : fixed(ctx.fmt, ind[0], def.decimals);
  return { id, name, value, unit: money ? "" : unitText(ctx.t, def.unit), tight: def.unit === "%", position: Math.max(0, Math.min(1, ind[3])), rank: r.text, rankTitle: r.title };
}
/** 數字加單位的一段字（%緊貼；其他隔一空格）；未涵蓋回 null */
export const rowValueText = (r: ProfileRow): string | null => (r.value === null ? null : r.unit ? (r.tight ? `${r.value}${r.unit}` : `${r.value} ${r.unit}`) : r.value);

// ── 句子 ──────────────────────────────────────────────────────────
/** 戶籍人口（含單位）：中日文 ≥1 萬寫「7.7 萬人」，其餘「7,858 人」（日文不留空格）；英文只回數字（單位在句子裡） */
export function popText(n: number, ctx: Pick<ProfileCtx, "t" | "fmt" | "lang">): string {
  if (ctx.lang !== "en" && n >= 10000) return ctx.t("territory.profile.unit.popWan", { n: fixed(ctx.fmt, n / 10000, 1) });
  return ctx.t("territory.profile.unit.popPlain", { n: ctx.fmt(n, { maximumFractionDigits: 0 }) });
}

const val = (town: TownProfile, id: string): number | null => {
  const v = town.ind[id]?.[0];
  return v === undefined || v === null ? null : v;
};

/** 開頭一句定位句：縣市＋類型＋人口＋七年變化＋一項全台名次最突出的事實；缺的子句直接省略，句子仍通順 */
export function leadSentence(town: TownProfile, ctx: ProfileCtx, code: string): string {
  const { t, fmt, lang } = ctx;
  const county = ctx.countyName(town.co, code.slice(0, 5));
  const typeName = town.ty ? t(`territory.unitType.${town.ty}` as StaticMessageKey) : null;
  const base = typeName ? t("territory.profile.lead.typed", { county, type: lang === "en" ? typeName.toLowerCase() : typeName }) : t("territory.profile.lead.untyped", { county });
  const clauses: string[] = [];
  const pop = val(town, "reg_pop");
  if (pop !== null) clauses.push(t("territory.profile.lead.pop", { pop: popText(pop, ctx) }));
  const g = val(town, "growth");
  if (g !== null) {
    const pct = fixed(fmt, Math.abs(g), 1);
    clauses.push(Math.abs(g) < 0.05 ? t("territory.profile.lead.growthFlat") : t(g < 0 ? "territory.profile.lead.growthDown" : "territory.profile.lead.growthUp", { pct }));
  }
  const ex = extremeFact(town, ctx);
  if (ex) clauses.push(ex);
  // 英文：「A rural township in X: 7,858 registered residents, down 8.2% since 2018, …」；中日文接在基底後
  const sep = t("territory.profile.lead.sep");
  const body = clauses.length ? t("territory.profile.lead.open") + clauses.join(sep) : "";
  return base + body + t("territory.profile.lead.end");
}

/** 名次最前面的一件事實（旅宿、房價、避難容量三選一）：值 >0、排在前 30%、沒有大量並列才寫；沒有就不寫 */
function extremeFact(town: TownProfile, ctx: ProfileCtx): string | null {
  const { t, fmt } = ctx;
  const cands: { id: string; text: (ind: IndTuple) => string }[] = [
    { id: "tour_lodging_count", text: (i) => t("territory.profile.lead.lodging", { n: fmt(i[0], { maximumFractionDigits: 0 }), rank: rankInline(t, i) }) },
    { id: "price", text: (i) => t("territory.profile.lead.price", { n: ctx.lang === "en" ? fmt(Math.round(i[0] * 10), { maximumFractionDigits: 0 }) : fixed(fmt, i[0], 1), rank: rankInline(t, i) }) },
    { id: "st_shelter_indoor_per100", text: (i) => t("territory.profile.lead.shelter", { n: fmt(i[0], { maximumFractionDigits: 0 }), rank: rankInline(t, i) }) },
  ];
  let best: { rel: number; text: string } | null = null;
  for (const c of cands) {
    const i = town.ind[c.id];
    if (!i || !(i[0] > 0) || i[2] < 2 || i[6] > 3) continue;
    const rel = (i[1] - 1) / (i[2] - 1);
    if (rel <= 0.3 && (!best || rel < best.rel)) best = { rel, text: c.text(i) };
  }
  return best?.text ?? null;
}

export interface SectionModel { id: SectionId; heading: string; intro: string | null; rows: ProfileRow[]; notes: string[] }

/** 各段開頭一句；每一句在缺值時都要通順（沒有資料就寫「未涵蓋」或整句省略） */
export function sectionIntro(id: SectionId, town: TownProfile, ctx: ProfileCtx): string | null {
  const { t, fmt, lang } = ctx;
  const end = t("territory.profile.lead.end");
  const f1 = (v: number) => fixed(fmt, v, 1);
  switch (id) {
    case "population": {
      const parts: string[] = [];
      const pm = (v: number | null, up: StaticMessageKey, down: StaticMessageKey, flat: StaticMessageKey) => {
        if (v === null) return;
        parts.push(Math.abs(v) < 0.05 ? t(flat) : t(v < 0 ? down : up, { n: f1(Math.abs(v)) }));
      };
      pm(town.nat, "territory.profile.pop.natUp", "territory.profile.pop.natDown", "territory.profile.pop.natFlat");
      pm(town.soc, "territory.profile.pop.socUp", "territory.profile.pop.socDown", "territory.profile.pop.socFlat");
      return parts.length ? cap(parts.join(t("territory.profile.pop.sep")), lang) + end : null;
    }
    case "care": {
      const bed = val(town, "bed");
      const nb = val(town, "bed_nb");
      // 有機構但床位數不明（萬榮鄉）：鄰近值是低估
      if (bed === null && nb !== null) return cap(t("territory.profile.care.unknownBeds") + t("territory.profile.care.unknownNbr", { nb: f1(nb) }), lang) + end;
      if (bed === null) return t("territory.profile.care.na") + end;
      if (bed === 0) return cap(t("territory.profile.care.none") + (nb !== null ? t("territory.profile.care.noneNbr", { nb: f1(nb) }) : ""), lang) + end;
      let s = t("territory.profile.care.some", { bed: f1(bed) }) + (nb !== null ? t("territory.profile.care.withNbr", { nb: f1(nb) }) : "");
      if (town.occ !== null && town.occ !== undefined) s += t("territory.profile.care.occ", { occ: fmt(town.occ, { maximumFractionDigits: 0 }) });
      return cap(s, lang) + end;
    }
    case "transport": {
      const bus = val(town, "bus");
      const stop = val(town, "stop");
      if (bus === null) {
        if (stop === null) return t("territory.profile.transit.na") + end;
        return t("territory.profile.transit.noSched") + t("territory.profile.transit.noSchedStop", { n: fmt(Math.round(stop), { maximumFractionDigits: 0 }) }) + end;
      }
      const rest = stop !== null ? Math.round(stop) - Math.round(bus) : 0;
      return cap(t("territory.profile.transit.main", { bus: fmt(Math.round(bus), { maximumFractionDigits: 0 }) })
        + (rest > 0 ? t("territory.profile.transit.stopOnly", { n: fmt(rest, { maximumFractionDigits: 0 }) }) : ""), lang) + end;
    }
    case "work": {
      const n = town.comp;
      if (n === null || n === undefined) return null;
      if (n === 0) return t("territory.profile.work.none") + end;
      const top = town.div[0];
      let s = top && n > 0
        ? t("territory.profile.work.comp", { n: fmt(n, { maximumFractionDigits: 0 }), name: ctx.bizName(top[0]), pct: fmt(Math.round((top[1] / n) * 100), { maximumFractionDigits: 0 }) })
        : t("territory.profile.work.compOnly", { n: fmt(n, { maximumFractionDigits: 0 }) });
      // 特產家數 <10 不寫（家數太少，倍數不穩）
      if (town.spec && town.spec[2] >= 10) s += t("territory.profile.work.spec", { name: ctx.bizName(town.spec[0]), lq: f1(town.spec[1]), n: fmt(town.spec[2], { maximumFractionDigits: 0 }) });
      return s + end;
    }
    case "housing": {
      const pir = val(town, "st_pir_std");
      if (pir === null) return t("territory.profile.housing.na") + end;
      // 房價用全縣值：只在成交太少借縣市時加註（pir_src＝county）
      return cap(t("territory.profile.housing.pir", { n: f1(pir) }) + (town.pir_src === "county" ? t("territory.profile.housing.countyPrice") : ""), lang) + end;
    }
    case "hazard": {
      const f = val(town, "forest");
      const fl = val(town, "flood");
      const p = (v: number) => fixed(fmt, v, v >= 10 ? 0 : 1);
      if (f !== null && fl !== null) return t("territory.profile.hazard.both", { f: p(f), fl: p(fl) }) + end;
      if (f !== null) return t("territory.profile.hazard.forestOnly", { f: p(f) }) + end;
      if (fl !== null) return t("territory.profile.hazard.floodOnly", { fl: p(fl) }) + end;
      return t("territory.profile.hazard.na") + end;
    }
  }
}

const SECTION_HEADING: Record<SectionId, StaticMessageKey> = {
  population: "territory.profile.sec.population", care: "territory.profile.sec.care", transport: "territory.profile.sec.transport",
  work: "territory.profile.sec.work", housing: "territory.profile.sec.housing", hazard: "territory.profile.sec.hazard",
};

export function buildSections(town: TownProfile, ctx: ProfileCtx): SectionModel[] {
  const { t } = ctx;
  return SECTIONS.map(({ id, ids }) => {
    const notes: string[] = [];
    if (id === "care") notes.push(t("territory.profile.care.note"));
    if (id === "transport") { notes.push(t("territory.profile.transit.note")); if (town.low_reg === 1) notes.push(t("territory.stateTransitLowRegistry")); }
    if (id === "work") notes.push(t("territory.profile.work.note"));
    return { id, heading: t(SECTION_HEADING[id]), intro: sectionIntro(id, town, ctx), rows: ids.map((k) => buildRow(k, town, ctx)), notes };
  });
}

/** 前三／後三：檔案已依規則算好（hi／lo 只含有值、可排名的指標）；防呆：丟掉不存在或沒有值的 id */
export function hiLoRows(ids: readonly string[], town: TownProfile, ctx: ProfileCtx): ProfileRow[] {
  return ids.map((id) => buildRow(id, town, ctx, true)).filter((r) => r.value !== null).slice(0, 3);
}

// ── 雷達軸 ────────────────────────────────────────────────────────
/** sc 的一格 → 雷達／徽章用狀態：有分數＝等級；沒有分數但等級 none＝沒有（原始值 0）；兩者都 null＝未涵蓋 */
export function scoreState([score, grade]: [number | null, string | null]): GradeState {
  if (score !== null && score !== undefined && Number.isFinite(score) && grade && grade !== "none") return { state: "grade", grade: grade as "S" | "A" | "B" | "C" | "D", score };
  return grade === "none" ? { state: "none" } : { state: "uncovered" };
}

// ── 相似鄉鎮 ──────────────────────────────────────────────────────
export interface SimilarModel { code: string; name: string; pop: string | null; old: string | null; bed: string | null; bus: string | null; pir: string | null }
const cellOf = (town: TownProfile, id: string, ctx: ProfileCtx): string | null => {
  const v = val(town, id);
  if (v === null) return null;
  const d = ctx.schema.indicators[id]?.decimals ?? 1;
  return fixed(ctx.fmt, v, d) + (ctx.schema.indicators[id]?.unit === "%" ? "%" : "");
};
/** 比較表的一列（本鄉鎮或相似鄉鎮）：每格 null＝未涵蓋 */
export function similarRow(town: TownProfile, code: string, ctx: ProfileCtx): SimilarModel {
  const pop = val(town, "reg_pop");
  return { code, name: townTitle(town, code, ctx), pop: pop === null ? null : popText(pop, ctx), old: cellOf(town, "old", ctx), bed: cellOf(town, "bed", ctx), bus: cellOf(town, "bus", ctx), pir: cellOf(town, "st_pir_std", ctx) };
}
export function similarTowns(town: TownProfile, ctx: ProfileCtx): SimilarModel[] {
  const out: SimilarModel[] = [];
  for (const code of town.sim) {
    const s = ctx.towns[code];
    if (s) out.push(similarRow(s, code, ctx));
  }
  return out;
}

/** 標題：中文「縣市 鄉鎮」；英文「Township, County」（鄉鎮取檔案的 en）；日文沿用中文漢字名 */
export function townTitle(town: TownProfile, code: string, ctx: Pick<ProfileCtx, "lang" | "countyName">): string {
  const county = ctx.countyName(town.co, code.slice(0, 5));
  return ctx.lang === "en" ? `${town.en}, ${county}` : `${town.co} ${town.tw}`;
}

/** 由鄉鎮代碼找檔案；找不到（代碼不在 368 個內，例：金門以外的新代碼）回 null */
export const profileOf = (file: TownProfilesFile, code: string | null | undefined): TownProfile | null => (code ? file.towns[code] ?? null : null);
