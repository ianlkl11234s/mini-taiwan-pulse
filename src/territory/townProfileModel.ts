/**
 * 鄉鎮檔案（town_profiles_20261216.json）：資料契約、延遲載入，以及把數字組成句子與列的純函式。
 * 檔案只有數字、代碼、旗標（null＝未涵蓋、0＝真的 0）；顯示文字全由三語 i18n 模板加數字組成，不寫死在元件。
 * 只寫事實，不加評價。契約正本：taipei-gis-analytics …/tw_h3_grid_20261215/FRONTEND_HANDOFF.md §7.4。
 */
import { withLoading } from "../lib/loadingRegistry";
import type { LocaleSnapshot } from "../state/localeStore";
import type { StaticMessageKey } from "../i18n/keys";
import type { GradeState, TerritoryLang } from "./territoryAttributes";
import { SECTION_DEFS, type BlockId, type SectionId } from "./townProfileSections";
import { trComplaint, trCrop, trIndustry, trMissing, trNote, type Aspects2Text } from "./townProfileGlossary";

/** 鄉鎮檔案與六角格各有自己的版本標籤（第 2 批只換了鄉鎮檔案；格子在 territoryAttributes 仍是 20261215） */
export const TOWN_PROFILES_URL = "./geo/h3_territory/town_profiles_20261216.json";

/** ind 的值：[value, rank, rank_total, position, rank_type, type_total, tie] */
export type IndTuple = [number, number, number, number, number | null, number | null, number];
export interface IndicatorDef {
  zh: string; en: string; ja: string; unit: string; decimals: number;
  /** +1 越大越好、-1 越小越好、0 中性 */
  direction: number; aux: boolean;
}
/** 20261215 新欄位：v 主值、x 輔助物件（依題不同）、m 缺值原因、n 註記 */
export interface AspTuple { v: number | null; x?: Record<string, unknown>; m?: string; n?: string }
export interface AspectDef {
  zh: string; en: string; ja: string; unit: string; unit_en?: string; unit_ja?: string; decimals: number; kind: "number" | "category";
  year?: string; formula?: string; formula_en?: string; formula_ja?: string; ranked: boolean;
}
export interface TownProfile {
  co: string; tw: string; en: string;
  ty: "urban" | "town" | "rural" | "mountain" | null;
  sc: [number | null, string | null][];
  ind: Record<string, IndTuple | null>;
  asp?: Record<string, AspTuple>;
  nat: number | null; soc: number | null; occ: number | null;
  pir_src: "town" | "county" | null;
  low_reg: number; comp: number | null;
  div: [string, number][]; spec: [string, number, number] | null;
  sim: string[]; stn: number | null; elev: number | null; attr: number | null; herit: number | null;
  hi: string[]; lo: string[]; bbox: [number, number, number, number];
}
export interface TownProfilesFile {
  _schema: { n_towns: number; scores_order: string[]; indicators: Record<string, IndicatorDef>; aspects?: Record<string, AspectDef>; aspects2_text?: Aspects2Text; industry_div: Record<string, string> };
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
// 章節設定表在 townProfileSections.ts（資料驅動）；這裡只依表組出每段的列與句子
export { SECTION_DEFS, MAIN_MAX } from "./townProfileSections";
export type { SectionId, SectionDef, BlockId } from "./townProfileSections";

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

// ── 名次與數字文字 ─────────────────────────────────────────────────
type RankWord = "hl" | "ms" | "fn";
/** 名次用詞：家數、人數、容量、床位＝多／少；距離＝遠／近；其餘＝高／低 */
const RANK_WORD: Record<string, RankWord> = {
  reg_pop: "ms", bed: "ms", bed_nb: "ms", cvs: "ms", tour_lodging_count: "ms", st_shelter_indoor_per100: "ms", er: "fn",
};
const RANK_KEYS: Record<RankWord, { hi: StaticMessageKey; lo: StaticMessageKey; hiTie: StaticMessageKey; loTie: StaticMessageKey }> = {
  hl: { hi: "territory.profile.rank.hlHi", lo: "territory.profile.rank.hlLo", hiTie: "territory.profile.rank.hlHiTie", loTie: "territory.profile.rank.hlLoTie" },
  ms: { hi: "territory.profile.rank.msHi", lo: "territory.profile.rank.msLo", hiTie: "territory.profile.rank.msHiTie", loTie: "territory.profile.rank.msLoTie" },
  fn: { hi: "territory.profile.rank.fnHi", lo: "territory.profile.rank.fnLo", hiTie: "territory.profile.rank.fnHiTie", loTie: "territory.profile.rank.fnLoTie" },
};
const ordinalEn = (n: number): string => {
  const m = n % 100;
  if (m >= 11 && m <= 13) return `${n}th`;
  return `${n}${({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th"}`;
};

/**
 * 從高端、低端數的名次（含並列時取該組最前面一名）。
 * 檔案的 rank：direction=-1 的指標從低端數起，其餘從高端數起；另一端 = total − rank − tie + 2。
 */
export function rankFromEnds(ind: IndTuple, direction: number): { high: number; low: number } {
  const [, rank, total, , , , tie] = ind;
  const other = total - rank - tie + 2;
  return direction === -1 ? { high: other, low: rank } : { high: rank, low: other };
}

/**
 * 列上的名次文字：寫出方向（第 N 高／低、多／少、遠／近），文字與橫條一致——值在中位數以上寫高、以下寫低。
 * 值剛好是 0 不寫名次：改寫同值的鄉鎮數（土石流、淹水寫沒有範圍）；只有自己一個 0 就不寫。
 */
export function rankLabel(ctx: Pick<ProfileCtx, "t" | "lang" | "schema">, id: string, ind: IndTuple): { text: string | null; title: string | null } {
  const { t } = ctx;
  const [value, , total, position, , , tie] = ind;
  const title = tie > 1 ? t("territory.profile.rank.of", { total, tie }) : t("territory.profile.rank.ofSingle", { total });
  if (value === 0) {
    if (id === "debris") return { text: t("territory.profile.rank.zeroDebris"), title };
    if (id === "flood") return { text: t("territory.profile.rank.zeroFlood"), title };
    return tie > 1 ? { text: t("territory.profile.rank.zeroSame", { n: tie }), title } : { text: null, title: null };
  }
  const ends = rankFromEnds(ind, ctx.schema.indicators[id]?.direction ?? 0);
  const up = position >= 0.5;
  const n = up ? ends.high : ends.low;
  const keys = RANK_KEYS[RANK_WORD[id] ?? "hl"];
  const r = ctx.lang === "en" ? ordinalEn(n) : String(n);
  return { text: t(up ? (tie > 1 ? keys.hiTie : keys.hi) : (tie > 1 ? keys.loTie : keys.lo), { r }), title };
}

/**
 * 數字文字（列與句子共用，小數位只在這裡決定）：值剛好 0 寫「0」；不是 0 但四捨五入後顯示成 0 的寫「<最小值」
 * （人口變化的極小正負值寫「±<0.1」）。
 */
export function indText(fmt: Fmt, id: string, v: number, decimals: number): string {
  if (v === 0) return fmt(0, { maximumFractionDigits: 0 });
  if (Math.round(Math.abs(v) * 10 ** decimals) === 0) {
    const min = fixed(fmt, 10 ** -decimals, decimals);
    return id === "growth" ? `±<${min}` : `<${min}`;
  }
  return fixed(fmt, v, decimals);
}
const indOf = (ctx: ProfileCtx, id: string, v: number) => indText(ctx.fmt, id, v, ctx.schema.indicators[id]?.decimals ?? 1);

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
  /** 資料年份（新欄位才有；null＝不標） */
  year: string | null;
  /** 缺值原因（資料的 m；沒有就由畫面寫「未涵蓋」） */
  missing: string | null;
  /** 列下方的小字（資料的 n 註記與補充事實） */
  notes: string[];
  /** 畫橫條（排名的指標才有；中性數字與組成類不畫） */
  bar: boolean;
  /** 滑過名稱的說明（公式） */
  hint: string | null;
  /** 這一列下方要接年序列小圖（出生率、死亡率）；圖要等圖表資料載入 */
  spark?: "birth_rate" | "death_rate";
  /** 年序列最後一年的值＝這一列的主值（圖表檔存兩位小數，進位會和主值差 0.1；圖上最後一點改用主值，兩處同數字） */
  sparkLast?: number;
}
/** 英文金額：資料單位是萬元（／坪），英文介面寫 NT$400k／NT$1.2M，不寫「×NT$10k」 */
export function enMoney(t: T, fmt: Fmt, v: number, perPing: boolean): string {
  const k = v * 10;
  const base = k >= 1000 ? `NT$${fixed(fmt, k / 1000, 1)}M` : `NT$${fmt(Math.round(k), { maximumFractionDigits: 0 })}k`;
  return perPing ? base + t("territory.profile.unit.perPing") : base;
}
const NO_EXTRA = { year: null, missing: null, notes: [] as string[], bar: true, hint: null };
export function buildRow(id: string, town: TownProfile, ctx: ProfileCtx, short = false): ProfileRow {
  if (ctx.schema.aspects?.[id.split("#")[0]!]) {
    const r = buildAspectRow(id, town, ctx, short);
    return r.value !== null && (id === "birth_rate" || id === "death_rate") ? { ...r, spark: id, sparkLast: town.asp?.[id]?.v ?? undefined } : r;
  }
  const def = ctx.schema.indicators[id];
  const name = (short || id === "growth" ? shortName(ctx.t, id) : null)
    ?? (id === "debris" ? ctx.t("territory.profile.name.debris") : null)
    ?? (def ? def[ctx.lang === "zh-TW" ? "zh" : ctx.lang] : id);
  const ind = town.ind[id] ?? null;
  if (!def || !ind || ind[0] === null || ind[0] === undefined) return { id, name, value: null, unit: "", tight: false, position: null, rank: null, rankTitle: null, ...NO_EXTRA };
  const r = rankLabel(ctx, id, ind);
  const money = ctx.lang === "en" && (def.unit === "萬元" || def.unit === "萬／坪");
  const value = money ? enMoney(ctx.t, ctx.fmt, ind[0], def.unit === "萬／坪") : indText(ctx.fmt, id, ind[0], def.decimals);
  return { id, name, value, unit: money ? "" : unitText(ctx.t, def.unit), tight: def.unit === "%", position: ind[0] === 0 ? 0 : Math.max(0, Math.min(1, ind[3])), rank: r.text, rankTitle: r.title, ...NO_EXTRA };
}

// ── 20261215 新欄位（town.asp）：每個數字標年份、缺值寫原因、類別與中性數字不排名 ──
/** 資料年份字串（「2020-11（109 年人口及住宅普查）」「2021–2025」「2026-11-28（…）」）→ 介面語系的短年份；括號後的說明另寫 */
export function yearLabel(t: T, raw: string): string {
  // 「2021–2025 合計」：合計是說明，不是年份
  if (/\s合計$/.test(raw)) return t("territory.profile.year.total", { y: yearLabel(t, raw.replace(/\s合計$/, "")) });
  const head = raw.split(/[（(÷]/)[0]!.trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(head);
  if (m) return t("territory.profile.year.ymd", { y: m[1]!, m: Number(m[2]), d: Number(m[3]) });
  m = /^(\d{4})-(\d{2})$/.exec(head);
  if (m) return t("territory.profile.year.ym", { y: m[1]!, m: Number(m[2]) });
  m = /^(\d{4})–(\d{4})$/.exec(head);
  if (m) return t("territory.profile.year.range", { a: m[1]!, b: m[2]! });
  m = /^(\d{4})$/.exec(head);
  return m ? t("territory.profile.year.y", { y: m[1]! }) : head;
}
/** 第 2 批的說明小字（讀者最容易誤解的地方；分母、小鄉鎮跳動、不能當成善終） */
const ASP_NOTE_KEYS: Record<string, StaticMessageKey> = {
  birth_rate: "territory.profile.asp.note.birth_rate", death_rate: "territory.profile.asp.note.death_rate", home_death: "territory.profile.asp.note.home_death",
  income_spread: "territory.profile.asp.note.income_spread", work_pop: "territory.profile.asp.note.work_pop",
};
const ASP_NAME_KEYS: Record<string, StaticMessageKey> = { kwh_hh: "territory.profile.name.kwh_hh", gfr: "territory.profile.name.gfr" };
/** 排名名次（第 2、3 名）的作物與陳情類型：id 寫成 base#n */
const NTH_NAME_KEYS: Record<string, StaticMessageKey> = { crop_top: "territory.profile.name.cropN", complaint_top: "territory.profile.name.complaintN" };

function buildAspectRow(id: string, town: TownProfile, ctx: ProfileCtx, short: boolean): ProfileRow {
  const { t, fmt, lang } = ctx;
  const [base, nth] = id.split("#") as [string, string | undefined];
  const n = nth ? Number(nth) : 1;
  const def = ctx.schema.aspects![base]!;
  const pick = (k: "zh" | "unit" | "formula") => (lang === "en" ? def[`${k === "zh" ? "en" : k === "unit" ? "unit_en" : "formula_en"}`] : lang === "ja" ? def[`${k === "zh" ? "ja" : k === "unit" ? "unit_ja" : "formula_ja"}`] : def[k === "zh" ? "zh" : k]) as string | undefined;
  const name = n > 1 && NTH_NAME_KEYS[base]
    ? t(NTH_NAME_KEYS[base]!, { n })
    : (short ? shortName(t, base) : null) ?? (ASP_NAME_KEYS[base] ? t(ASP_NAME_KEYS[base]!) : null) ?? pick("zh") ?? id;
  const asp = town.asp?.[base];
  const year = def.year ? yearLabel(t, def.year) : null;
  const hint = pick("formula") ?? null;
  // 長單位（每千名女性、度／戶／月）改寫進名稱或縮短，免得擠在 72 px 的數字欄
  const unitRaw = base === "gfr" ? "" : base === "kwh_hh" ? t("territory.profile.unit.kwh") : base === "birth_rate" || base === "death_rate" ? "‰" : (pick("unit") ?? "");
  const x = (asp?.x ?? {}) as Record<string, unknown>;
  const none = (): ProfileRow => ({ id, name, value: null, unit: "", tight: false, position: null, rank: null, rankTitle: null, year, missing: asp?.m ? trMissing(asp.m, lang, ctx.schema.aspects2_text) : null, notes: [], bar: false, hint });
  if (!asp) return none();
  const notes: string[] = [];
  if (asp.n && n === 1) notes.push(trNote(asp.n, lang, ctx.schema.aspects2_text));

  if (def.kind === "category") {
    let value: string | null = null;
    if (base === "crop_top") {
      if (asp.v !== null && asp.v !== undefined) {
        if (n === 1 && typeof x.name === "string") value = `${trCrop(x.name, lang)} ${fmt(typeof x.share === "number" ? x.share : asp.v, { maximumFractionDigits: 0 })}%`;
        else if (n === 2 && typeof x.top2 === "string") value = trCrop(x.top2, lang);
        else if (n === 3 && typeof x.top3 === "string") value = trCrop(x.top3, lang);
      }
    } else if (base === "complaint_top") {
      const top3 = Array.isArray(x.top3) ? (x.top3 as [string, number][]) : [];
      if (asp.v !== null && asp.v !== undefined) {
        const e = n === 1 ? (typeof x.type === "string" ? ([x.type, asp.v] as [string, number]) : null) : top3[n - 1];
        if (e) value = `${trComplaint(e[0], lang)} ${fmt(e[1], { maximumFractionDigits: 0 })}%`;
      }
      if (value !== null && n === 1 && typeof x.total === "number") notes.push(t("territory.profile.asp.complaintTotal", { n: fmt(x.total, { maximumFractionDigits: 0 }) }));
    }
    if (value === null) return none();
    return { id, name, value, unit: "", tight: false, position: null, rank: null, rankTitle: null, year, missing: null, notes, bar: false, hint };
  }

  // 數字：有排名的 key 讀 ind（同舊格式），其餘讀 asp.v
  const ind = town.ind[base] ?? null;
  const v = ind && ind[0] !== null && ind[0] !== undefined ? ind[0] : asp.v;
  if (v === null || v === undefined) return none();
  if (base === "debris_red" && typeof x.streams === "number" && typeof x.last === "number") notes.push(t("territory.profile.asp.debrisRed", { streams: x.streams, last: x.last }));
  if (base === "turnout26") notes.unshift(t("territory.profile.asp.turnoutCaveat"));
  if (ASP_NOTE_KEYS[base]) notes.push(t(ASP_NOTE_KEYS[base]!));
  const value = indText(fmt, base, v, def.decimals);
  const unit = unitRaw;
  const tight = unit === "%" || unit === "‰";
  if (ind && ind[0] !== null) {
    const r = rankLabel(ctx, base, ind);
    return { id, name, value, unit, tight, position: v === 0 ? 0 : Math.max(0, Math.min(1, ind[3])), rank: r.text, rankTitle: r.title, year, missing: null, notes, bar: true, hint };
  }
  return { id, name, value, unit, tight, position: null, rank: null, rankTitle: null, year, missing: null, notes, bar: false, hint };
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
  const { t, fmt } = ctx;
  const county = ctx.countyName(town.co, code.slice(0, 5));
  const typeName = town.ty ? t(`territory.unitType.${town.ty}` as StaticMessageKey) : null;
  const base = typeName ? t("territory.profile.lead.typed", { county, type: typeName }) : t("territory.profile.lead.untyped", { county });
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
  // 英文：「Rural township in X: 7,858 registered residents, down 8.2% since 2018, …」；中日文接在基底後
  const sep = t("territory.profile.lead.sep");
  const body = clauses.length ? t("territory.profile.lead.open") + clauses.join(sep) : "";
  return base + body + t("territory.profile.lead.end");
}

/** 名次最前面的一件事實（旅宿、房價、避難容量三選一）：值 >0、排在前 30%、沒有大量並列才寫；沒有就不寫 */
function extremeFact(town: TownProfile, ctx: ProfileCtx): string | null {
  const { t, fmt } = ctx;
  const cands: { id: string; text: (ind: IndTuple) => string }[] = [
    { id: "tour_lodging_count", text: (i) => t("territory.profile.lead.lodging", { n: indOf(ctx, "tour_lodging_count", i[0]), rank: rankInline(t, i) }) },
    { id: "price", text: (i) => t("territory.profile.lead.price", { n: ctx.lang === "en" ? enMoney(t, fmt, i[0], false) : indOf(ctx, "price", i[0]), rank: rankInline(t, i) }) },
    { id: "st_shelter_indoor_per100", text: (i) => t("territory.profile.lead.shelter", { n: indOf(ctx, "st_shelter_indoor_per100", i[0]), rank: rankInline(t, i) }) },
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

/** rows＝主畫面；more＝收合的列（展開才看） */
/** 圖表區塊的標題、年份與一句話（只用鄉鎮檔案本身就有的數字；圖要等圖表資料）；沒有主值的題整塊不出現 */
export interface BlockModel { id: BlockId; title: string; year: string | null; caption: string | null; hint: string | null }
export interface SectionModel { id: SectionId; heading: string; intro: string | null; rows: ProfileRow[]; more: ProfileRow[]; blocks: BlockModel[]; moreBlocks: BlockModel[]; notes: string[] }

const BLOCK_ASPECT: Record<BlockId, string> = { pyramid: "pyramid", marital: "marital", edu: "edu", industry: "industry", income: "income_spread" };
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const pct1 = (fmt: Fmt, v: number) => fixed(fmt, v, 1);
/** 圖表區塊：沒有主值（人數太少、沒有就業者）就不出現，缺值原因由同一題的列或其他說明交代，不畫成 0 */
export function buildBlock(id: BlockId, town: TownProfile, ctx: ProfileCtx): BlockModel | null {
  const { t, fmt, lang } = ctx;
  const key = BLOCK_ASPECT[id];
  const def = ctx.schema.aspects?.[key];
  const asp = town.asp?.[key];
  if (!def || !asp || asp.v === null || asp.v === undefined) return null;
  const x = (asp.x ?? {}) as Record<string, unknown>;
  const pick = (k: "zh" | "formula") => (lang === "en" ? def[k === "zh" ? "en" : "formula_en"] : lang === "ja" ? def[k === "zh" ? "ja" : "formula_ja"] : def[k]) as string | undefined;
  const year = id === "income" ? null : def.year ? yearLabel(t, def.year) : null;
  let title = pick("zh") ?? id;
  let caption: string | null = null;
  if (id === "pyramid") {
    const a = num(x.p0_14), b = num(x.p15_64);
    if (a !== null && b !== null) caption = t("territory.profile.block.pyramidShares", { a: pct1(fmt, a), b: pct1(fmt, b), c: pct1(fmt, asp.v) });
  } else if (id === "industry") {
    const name = typeof x.name === "string" ? trIndustry(x.name, lang) : null;
    const emp = num(x.emp);
    if (name) caption = t("territory.profile.block.industryCaption", { name, pct: pct1(fmt, asp.v), n: emp === null ? "" : fmt(emp, { maximumFractionDigits: 0 }) });
  } else if (id === "income") {
    title = t("territory.profile.block.income");
    const med = num(x.median), trend = num(x.trend_pct);
    if (med !== null) {
      const money = lang === "en" ? enMoney(t, fmt, med, false) : `${fixed(fmt, med, 1)} ${t("territory.profile.unit.wan")}`;
      const [a, b] = lang === "zh-TW" ? [108, 112] : [2019, 2023];
      caption = trend === null ? t("territory.profile.block.incomeNow", { b, m: money })
        : t("territory.profile.block.incomeCaption", { a, b, m: money, p: `${trend > 0 ? "+" : trend < 0 ? "−" : "±"}${pct1(fmt, Math.abs(trend))}%` });
    }
  }
  return { id, title, year, caption, hint: pick("formula") ?? null };
}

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
      if (bed === null && nb !== null) return cap(t("territory.profile.care.unknownBeds") + t("territory.profile.care.unknownNbr", { nb: indOf(ctx, "bed_nb", nb) }), lang) + end;
      if (bed === null) return t("territory.profile.care.na") + end;
      if (bed === 0) return cap(t("territory.profile.care.none") + (nb !== null ? t("territory.profile.care.noneNbr", { nb: indOf(ctx, "bed_nb", nb) }) : ""), lang) + end;
      let s = t("territory.profile.care.some", { bed: indOf(ctx, "bed", bed) }) + (nb !== null ? t("territory.profile.care.withNbr", { nb: indOf(ctx, "bed_nb", nb) }) : "");
      if (town.occ !== null && town.occ !== undefined) s += t("territory.profile.care.occ", { occ: fmt(town.occ, { maximumFractionDigits: 0 }) });
      return cap(s, lang) + end;
    }
    case "transport": {
      const bus = val(town, "bus");
      const stop = val(town, "stop");
      if (bus === null) {
        if (stop === null) return t("territory.profile.transit.na") + end;
        return t("territory.profile.transit.noSched") + t("territory.profile.transit.noSchedStop", { n: indOf(ctx, "stop", stop) }) + end;
      }
      const rest = stop !== null ? Math.round(stop) - Math.round(bus) : 0;
      return cap(t("territory.profile.transit.main", { bus: indOf(ctx, "bus", bus) })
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
      return cap(t("territory.profile.housing.pir", { n: indOf(ctx, "st_pir_std", pir) }) + (town.pir_src === "county" ? t("territory.profile.housing.countyPrice") : ""), lang) + end;
    }
    case "flow": case "agri": case "pollution": case "ethnic": case "politics":
      return null; // 尚未接資料
    case "hazard": {
      const f = val(town, "forest");
      const fl = val(town, "flood");
      const pf = (v: number) => indOf(ctx, "forest", v);
      const pl = (v: number) => indOf(ctx, "flood", v);
      if (f !== null && fl !== null) return t("territory.profile.hazard.both", { f: pf(f), fl: pl(fl) }) + end;
      if (f !== null) return t("territory.profile.hazard.forestOnly", { f: pf(f) }) + end;
      if (fl !== null) return t("territory.profile.hazard.floodOnly", { fl: pl(fl) }) + end;
      return t("territory.profile.hazard.na") + end;
    }
  }
}

/** 一段有沒有資料可顯示：任一列有值；或開頭一句本身就是資料（introIsData）。沒有就整段不顯示 */
const sectionHasData = (introIsData: boolean | undefined, intro: string | null, rows: ProfileRow[]): boolean =>
  rows.some((r) => r.value !== null) || (!!introIsData && intro !== null);

export function buildSections(town: TownProfile, ctx: ProfileCtx): SectionModel[] {
  const { t } = ctx;
  const out: SectionModel[] = [];
  for (const def of SECTION_DEFS) {
    const { id } = def;
    const rows = def.main.map((k) => buildRow(k, town, ctx));
    const more = def.more.map((k) => buildRow(k, town, ctx)).filter((r) => r.value !== null || (r.missing !== null && !r.id.includes("#"))); // 展開的項目沒值就不列；但有缺值原因的題（在家過世）要列出原因
    const mk = (ids: readonly BlockId[] | undefined) => (ids ?? []).flatMap((b) => { const m = buildBlock(b, town, ctx); return m ? [m] : []; });
    const blocks = mk(def.blocks?.main), moreBlocks = mk(def.blocks?.more);
    const intro = sectionIntro(id, town, ctx);
    if (!sectionHasData(def.introIsData, intro, [...rows, ...more]) && blocks.length + moreBlocks.length === 0) continue;
    const notes: string[] = [];
    if (id === "care") notes.push(t("territory.profile.care.note"));
    if (id === "transport") { notes.push(t("territory.profile.transit.note")); if (town.low_reg === 1) notes.push(t("territory.stateTransitLowRegistry")); }
    if (id === "work") notes.push(t("territory.profile.work.note"));
    if (id === "hazard") notes.push(t("territory.profile.hazard.note"));
    out.push({ id, heading: t(def.titleKey), intro, rows, more, blocks, moreBlocks, notes });
  }
  return out;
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
