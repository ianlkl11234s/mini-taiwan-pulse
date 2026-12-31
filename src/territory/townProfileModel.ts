/**
 * 鄉鎮檔案（town_profiles_20261230）：資料契約、延遲載入，以及把數字組成句子與列的純函式。
 * 分兩種檔抓：全台索引（題目定義、各鄉鎮名稱與數值）＋目前鄉鎮所屬縣市的切片（完整紀錄）；切檔在 scripts/preprocess/split-town-profiles.mjs。
 * 檔案只有數字、代碼、旗標（null＝未涵蓋、0＝真的 0）；顯示文字全由三語 i18n 模板加數字組成，不寫死在元件。
 * 只寫事實，不加評價。契約正本：taipei-gis-analytics …/tw_h3_grid_20261215/FRONTEND_HANDOFF.md §7.4。
 */
import { withLoading } from "../lib/loadingRegistry";
import type { LocaleSnapshot } from "../state/localeStore";
import type { StaticMessageKey } from "../i18n/keys";
import type { GradeState, TerritoryLang } from "./territoryAttributes";
import { CHILD_JUMP, SECTION_DEFS, type BlockId, type SectionId, type TableId } from "./townProfileSections";
import { trComplaint, trCrop, trIndustry, trMissing, trNote, type Aspects2Text } from "./townProfileGlossary";

/** 鄉鎮檔案與六角格各有自己的版本標籤（第 2 批只換了鄉鎮檔案；格子在 territoryAttributes 仍是 20261215） */
/** 換版只改這一行；要寫成字面網址，audit_asset_lock.py 才列舉得到、漏登記時會紅。切片的版本由它取出 */
export const TOWN_PROFILES_URL = "./geo/h3_territory/town_profiles_20261230_index.json";
const TOWN_PROFILES_TAG = /_(\d{8})_index\.json$/.exec(TOWN_PROFILES_URL)![1]!;
const countyOf = (code: string) => code.slice(0, 5);
/** 日期要放在檔名結尾：worker.js 的 CC_RULES 只認檔名裡的日期，才會給一年快取 */
export const townSliceUrl = (code: string): string => `./geo/h3_territory/town_profiles_${countyOf(code)}_${TOWN_PROFILES_TAG}.json`;

/** ind 的值：[value, rank, rank_total, position, rank_type, type_total, tie] */
export type IndTuple = [number, number, number, number, number | null, number | null, number];
export interface IndicatorDef {
  zh: string; en: string; ja: string; unit: string; decimals: number;
  /** +1 越大越好、-1 越小越好、0 中性 */
  direction: number; aux: boolean;
}
/** 第 4、6 批資料端提供的名稱三語（土類、工廠產業、族名、姓氏、黨名） */
type Pair3 = Record<string, { en: string; ja: string }>;
export interface Aspects4Names { soil?: Pair3; factory?: Pair3 }
export interface Aspects6Names { tribe?: Pair3; surname?: Pair3; party?: Record<string, { zh: string; en: string; ja: string }> }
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
/** 索引裡的值：[數值, 有沒有名次]；要名次、位置、同類型排名一律讀完整紀錄（TownProfile 也符合這個形狀） */
type BriefInd = readonly [value: number, rank: number | true | null, ...rest: unknown[]];
/** 跨鄉鎮用得到的部分：選單、相似鄉鎮、中位數、一般範圍、地圖範圍 */
export interface TownBrief extends Pick<TownProfile, "co" | "tw" | "en" | "ty" | "sim" | "bbox"> { ind: Record<string, BriefInd | null> }
export interface TownProfilesFile {
  _schema: { fault_names?: Record<string, { en: string; ja: string } | string>; n_towns: number; scores_order: string[]; indicators: Record<string, IndicatorDef>; aspects?: Record<string, AspectDef>; aspects2_text?: Aspects2Text; aspects4_names?: Aspects4Names; aspects6_names?: Aspects6Names; aspects7_names?: { deity?: Record<string, { zh: string; en: string; ja: string }> }; industry_div: Record<string, string> };
  towns: Record<string, TownProfile>;
}

/** 索引（已還原成 TownBrief） */
export interface TownIndex { _schema: TownProfilesFile["_schema"]; towns: Record<string, TownBrief> }
/** 索引檔：val 依 _schema.indicators 的順序；[數值]＝有值但不排名、null＝未涵蓋 */
export interface TownIndexFile { _schema: TownProfilesFile["_schema"]; towns: Record<string, Omit<TownBrief, "ind"> & { val: (number | [number] | null)[] }> }
export function unpackIndex({ _schema, towns }: TownIndexFile): TownIndex {
  const keys = Object.keys(_schema.indicators);
  const unpack = (v: number | [number] | null | undefined): BriefInd | null => (v === null || v === undefined ? null : typeof v === "number" ? [v, true] : [v[0], null]);
  return { _schema, towns: Object.fromEntries(Object.entries(towns).map(([code, { val, ...t }]) => [code, { ...t, ind: Object.fromEntries(keys.map((k, i) => [k, unpack(val[i])])) }])) };
}

export type TownProfilesState = { status: "loading" } | { status: "ready"; data: TownIndex } | { status: "error" };

let promise: Promise<TownIndex> | null = null;
let profilesState: TownProfilesState = { status: "loading" };
const profilesListeners = new Set<() => void>();
function setProfilesState(next: TownProfilesState) {
  profilesState = next;
  for (const l of [...profilesListeners]) l();
}
/** 面板與地圖共用同一份載入狀態：任一邊重試，兩邊一起更新（useSyncExternalStore 用） */
export function subscribeTownProfiles(listener: () => void): () => void {
  profilesListeners.add(listener);
  return () => { profilesListeners.delete(listener); };
}
export function getTownProfilesState(): TownProfilesState { return profilesState; }

/** 第一次開鄉鎮檔案才抓；註冊 loadingRegistry，失敗可重試（下次呼叫重抓）；狀態廣播給所有訂閱者 */
export function loadTownProfiles(label: string): Promise<TownIndex> {
  if (!promise) {
    if (profilesState.status !== "loading") setProfilesState({ status: "loading" });
    const p: Promise<TownIndex> = withLoading("territory-town-profiles", label, fetch(TOWN_PROFILES_URL).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<TownIndexFile>;
    }).then((data) => {
      if (!data?._schema?.indicators || !data.towns) throw new Error("town_profiles 契約不符");
      return unpackIndex(data);
    })).then((data) => { setProfilesState({ status: "ready", data }); return data; },
      (err) => { promise = null; setProfilesState({ status: "error" }); throw err; });
    promise = p;
  }
  return promise;
}
/** 失敗後重試：清掉狀態重抓，所有訂閱者（面板＋地圖）同步回到載入中 */
export function retryTownProfiles(label: string): void {
  if (profilesState.status === "ready") return;
  loadTownProfiles(label).catch(() => { /* 狀態已進 error，由訂閱者顯示 */ });
}

// 縣市切片：每個縣市各有自己的狀態，畫面依目前代碼取用，所以晚到的回應不會蓋到別的鄉鎮
export type TownSliceState = { status: "loading" } | { status: "ready"; towns: Record<string, TownProfile> } | { status: "error" };
const SLICE_LOADING: TownSliceState = { status: "loading" };
const SLICE_ERROR: TownSliceState = { status: "error" };
/** 切片到了卻沒有這個代碼（檔案版本混用、代碼不存在）：只算這個代碼失敗，不連累同縣市其他鄉鎮 */
const lacks = (s: TownSliceState | undefined, code: string): boolean => s?.status === "ready" && !s.towns[code];
const slices = new Map<string, TownSliceState>();
function setSlice(county: string, next: TownSliceState) {
  slices.set(county, next);
  for (const l of [...profilesListeners]) l();
}
/** 還沒要過的縣市也是 loading（畫面寫載入中，不寫未涵蓋）；和索引共用 subscribeTownProfiles */
export function getTownSlice(code: string): TownSliceState {
  const s = slices.get(countyOf(code)) ?? SLICE_LOADING;
  return lacks(s, code) ? SLICE_ERROR : s;
}
/** 可重複呼叫：載入中或已載入不再抓；失敗後再呼叫＝重試，只重抓這一片 */
export function loadTownSlice(code: string, label: string): void {
  const county = countyOf(code), now = slices.get(county);
  if (now && now.status !== "error" && !lacks(now, code)) return;
  setSlice(county, SLICE_LOADING);
  withLoading(`territory-town-slice-${county}`, label, fetch(townSliceUrl(code)).then((res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json() as Promise<{ towns: Record<string, TownProfile> }>;
  }).then((data) => {
    if (!data?.towns) throw new Error(`鄉鎮檔案切片 ${county} 契約不符`);
    return data.towns;
  })).then((towns) => setSlice(county, { status: "ready", towns }), () => setSlice(county, SLICE_ERROR));
}
/** 測試用：回到初始狀態 */
export function resetTownProfilesForTest(): void { promise = null; profilesListeners.clear(); profilesState = { status: "loading" }; slices.clear(); }

// ── 區段與列 ──────────────────────────────────────────────────────
// 章節設定表在 townProfileSections.ts（資料驅動）；這裡只依表組出每段的列與句子
export { SECTION_DEFS, MAIN_MAX } from "./townProfileSections";
export type { SectionId, SectionDef, BlockId, TableId } from "./townProfileSections";

type T = LocaleSnapshot["t"];
type Fmt = (n: number, o?: Intl.NumberFormatOptions) => string;

export interface ProfileCtx {
  t: T; fmt: Fmt; lang: TerritoryLang;
  schema: TownProfilesFile["_schema"];
  /** 行業大類代碼 → 介面語系名稱（英日文取 attributes 的 biz_div_*） */
  bizName: (code: string) => string;
  /** 縣市中文名 → 介面語系（英文用 placeName；中日文原樣） */
  countyName: (zh: string, code: string) => string;
  towns: Record<string, TownBrief>;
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
  big_slide: "ms", flood_years: "ms", dist_elem: "fn", dist_police: "fn", dist_fire: "fn", dist_ic: "fn", factory: "ms", reg_pop: "ms", bed: "ms", bed_nb: "ms", cvs: "ms", tour_lodging_count: "ms", st_shelter_indoor_per100: "ms", er: "fn",
};
const RANK_KEYS: Record<RankWord, { hi: StaticMessageKey; lo: StaticMessageKey; hiTie: StaticMessageKey; loTie: StaticMessageKey }> = {
  hl: { hi: "territory.profile.rank.hlHi", lo: "territory.profile.rank.hlLo", hiTie: "territory.profile.rank.hlHiTie", loTie: "territory.profile.rank.hlLoTie" },
  ms: { hi: "territory.profile.rank.msHi", lo: "territory.profile.rank.msLo", hiTie: "territory.profile.rank.msHiTie", loTie: "territory.profile.rank.msLoTie" },
  fn: { hi: "territory.profile.rank.fnHi", lo: "territory.profile.rank.fnLo", hiTie: "territory.profile.rank.fnHiTie", loTie: "territory.profile.rank.fnLoTie" },
};
export const ordinalEn = (n: number): string => {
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
 * 育兒條件清單裡沒有橫條的題（town_details.child_pos＝[位置, 由高到低名次, 有值數]）的名次文字，用同一個 rankLabel。
 * child_pos 沒帶並列數：同名次的鄉鎮就是並列（全縣市數字的題數縣市）。位置是資料端的並列中點百分位，和既有橫條相同。
 */
export function childRankText(ctx: Pick<ProfileCtx, "t" | "lang">, towns: Record<string, { child_pos?: Record<string, [number, number, number] | null> | null }>, code: string, id: string): string | null {
  const p = towns[code]?.child_pos?.[id];
  if (!p) return null;
  const same = Object.keys(towns).filter((c) => towns[c]!.child_pos?.[id]?.[1] === p[1]);
  const tie = id === "nanny_ratio_cty" ? new Set(same.map((c) => c.slice(0, 5))).size : same.length;
  // 值本身只用來分 0／非 0；清單只對非 0 的值顯示位置
  return rankLabel({ ...ctx, schema: { indicators: {} } as ProfileCtx["schema"] }, id, [1, p[1], p[2], p[0], null, null, tie]).text;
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

export interface ListItem { name: string; sub: string | null }
export interface ProfileRow {
  /** 主面板比較文字與交通中位數，沿用原始排名母體。 */
  comparison?: string;
  median?: string;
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
  /** 清單型題目（代表景點、博物館、親子館）：畫面列名稱，不顯示筆數 */
  list?: ListItem[];
  /** 數字下方固定顯示的一行（不收進說明） */
  sub?: string;
  /** 固定顯示的一句白話（兩地相同；並排收進說明） */
  caption?: string;
  /** 沒有數字但本身是事實（沒有天然氣管線）：兩地都沒有數字時並排仍要列出 */
  keep?: boolean;
  /** 畫橫條（排名的指標才有；中性數字與組成類不畫） */
  bar: boolean;
  /** 滑過名稱的說明（公式） */
  hint: string | null;
  /** 這一列下方要接年序列小圖（出生率、死亡率）；圖要等圖表資料載入 */
  spark?: "birth_rate" | "death_rate" | "closure_days";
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
  if (id === "soil_ph") return soilPhRow(town, ctx);
  if (ctx.schema.aspects?.[id.split("#")[0]!]) {
    const r = buildAspectRow(id, town, ctx, short);
    return r.value !== null && (id === "birth_rate" || id === "death_rate" || id === "closure_days") ? { ...r, spark: id, sparkLast: town.asp?.[id]?.v ?? undefined } : r;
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

/** 土壤酸鹼值：在 soil_top.x.ph（與土類獨立；<16 格不給）；沒有值整列不出現 */
function soilPhRow(town: TownProfile, ctx: ProfileCtx): ProfileRow {
  const def = ctx.schema.aspects?.soil_top;
  const asp = town.asp?.soil_top;
  const ph = num((asp?.x as Record<string, unknown> | undefined)?.ph);
  return {
    id: "soil_ph", name: ctx.t("territory.profile.name.soil_ph"), value: ph === null ? null : fixed(ctx.fmt, ph, 1), unit: "", tight: false, position: null, rank: null, rankTitle: null,
    year: def?.year ? yearLabel(ctx.t, def.year) : null, missing: null, notes: ph === null ? [] : [ctx.t("territory.profile.asp.phNote")], bar: false, hint: null,
  };
}

// ── 20261215 新欄位（town.asp）：每個數字標年份、缺值寫原因、類別與中性數字不排名 ──
/** 資料年份字串（「2020-11（109 年人口及住宅普查）」「2021–2025」「2026-11-28（…）」）→ 介面語系的短年份；括號後的說明另寫 */
export function yearLabel(t: T, raw: string): string {
  // 「2021–2025 合計」：合計是說明，不是年份
  if (/\s合計$/.test(raw)) return t("territory.profile.year.total", { y: yearLabel(t, raw.replace(/\s合計$/, "")) });
  const head = raw.split(/[（(÷]/)[0]!.trim();
  if (head === "混合年份" || head === "多年份合併") return t("territory.profile.year.mixed");
  if (head.includes(" 對 ")) { const [a, b] = head.split(" 對 "); return t("territory.profile.year.vs", { a: yearLabel(t, a!), b: yearLabel(t, b!) }); }
  const mr = /^(\d{4}-\d{2})～(\d{4}-\d{2})$/.exec(head);
  if (mr) return t("territory.profile.year.ymRange", { a: yearLabel(t, mr[1]!), b: yearLabel(t, mr[2]!) });
  let e = /^名額 (\d{4}-\d{2})；人口 (\d{4}-\d{2})$/.exec(raw.trim());
  if (e) return t("territory.profile.cl.year.placesPop", { a: yearLabel(t, e[1]!), b: yearLabel(t, e[2]!) });
  e = /^(\d{4}-\d{2}-\d{2}) 取得$/.exec(head);
  if (e) return t("territory.profile.cl.year.fetched", { d: yearLabel(t, e[1]!) });
  e = /^(\d{4})／(\d{4}) 圖資$/.exec(head);
  if (e) return t("territory.profile.cl.year.maps", { a: e[1]!, b: e[2]! });
  e = /^(\d{4}) 年版$/.exec(head);
  if (e) return t("territory.profile.cl.year.edition", { y: e[1]! });
  e = /^(\d{4})–(\d{4}) 年 (\d+)–(\d+) 月$/.exec(head);
  if (e) return t("territory.profile.cl.year.months", { a: e[1]!, b: e[2]!, m: e[3]!, n: e[4]! });
  e = /^公告至 (\d{4})-(\d{2})$/.exec(head);
  if (e) return t("territory.profile.cl.year.until", { y: t("territory.profile.year.ym", { y: e[1]!, m: Number(e[2]) }) });
  e = /^公告 (\d{4})–(\d{4})$/.exec(head);
  if (e) return t("territory.profile.cl.year.announced", { a: e[1]!, b: e[2]! });
  if (head === "現況") return t("territory.profile.year.current");
  if (head === "歷史土壤調查") return t("territory.profile.year.soilHist");
  let q = /^(\d{4})(?:-(\d{2}))? 名冊$/.exec(head);
  if (q) return t("territory.profile.year.roster", { y: q[2] ? t("territory.profile.year.ym", { y: q[1]!, m: Number(q[2]) }) : q[1]! });
  q = /^(\d{4}) 第 (\d) 季$/.exec(head);
  if (q) return t("territory.profile.year.quarter", { y: q[1]!, q: q[2]! });
  q = /^(\d{2,3}) 學年$/.exec(head);
  if (q) return t("territory.profile.year.school", { y: q[1]! });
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
const KIND_KEYS = { public: "territory.profile.cl.kind.public", nonprofit: "territory.profile.cl.kind.nonprofit", quasi: "territory.profile.cl.kind.quasi", private: "territory.profile.cl.kind.private" } as const;
const BLOCK_TITLE_KEYS = {
  climate: ["territory.profile.cl.block.climate", "territory.profile.cl.block.climateNote"],
  poptrend: ["territory.profile.cl.block.poptrend", "territory.profile.cl.block.poptrendNote"],
  kwhtrend: ["territory.profile.cl.block.kwhtrend", "territory.profile.cl.block.kwhtrendNote"],
} as const;
const ASP_NOTE_KEYS: Record<string, StaticMessageKey> = {
  birth_rate: "territory.profile.asp.note.birth_rate", death_rate: "territory.profile.asp.note.death_rate", home_death: "territory.profile.asp.note.home_death",
  income_spread: "territory.profile.asp.note.income_spread", work_pop: "territory.profile.asp.note.work_pop",
  pm25: "territory.profile.asp.note.pm25",
  kids_0_1: "territory.profile.w8.note.kids_0_1", kids_0_2: "territory.profile.w8.note.registered", kids_3_5: "territory.profile.w8.note.registered",
  elem_students: "territory.profile.w8.note.elem_students", elem_schools: "territory.profile.w8.note.elem_schools", gas_pct: "territory.profile.w8.note.gas_pct", elem_chg: "territory.profile.w8.note.elem_chg", nanny_ratio_cty: "territory.profile.w8.note.nanny_ratio_cty",
  elem_class_size: "territory.profile.w8.note.elem_class_size", remote_schools: "territory.profile.w8.note.remote_schools", cram_density: "territory.profile.w8.note.cram_density",
  family_center: "territory.profile.w8.note.family_center", museum: "territory.profile.w8.note.museum", landmark: "territory.profile.w8.note.landmark",
  attr_n: "territory.profile.w8.note.register", herit_n: "territory.profile.w8.note.register", trail_km: "territory.profile.w8.note.trail_km", camping_n: "territory.profile.w8.note.camping_n",
  net_mobile: "territory.profile.w8.note.net", net_fixed: "territory.profile.w8.note.net", water_pct: "territory.profile.w8.note.water_pct",
  pharmacy_10k: "territory.profile.w8.note.pharmacy_10k", atm_10k: "territory.profile.w8.note.atm_10k", ev_n: "territory.profile.w8.note.register",
  temp_year: "territory.profile.cl.note.temp_year", rain_days: "territory.profile.cl.note.rain_days", heavy_rain_days: "territory.profile.cl.note.heavy_rain_days", cold10_days: "territory.profile.cl.note.cold10_days", hot35_station_days: "territory.profile.cl.note.hot35_station_days", hot30_station_days: "territory.profile.cl.note.hot30_station_days", rain_year: "territory.profile.cl.note.rain_year", closure_days: "territory.profile.cl.note.closure_days", seismic_sds: "territory.profile.cl.note.seismic_sds", lst_summer: "territory.profile.cl.note.lst_summer", lsls_zone: "territory.profile.cl.note.lsls_zone", isolated: "territory.profile.cl.note.isolated", hydrant_km2: "territory.profile.cl.note.hydrant_km2", fault_zone_pct: "territory.profile.cl.note.fault_zone_pct", lssz_pct: "territory.profile.cl.note.lssz_pct",
  daycare_n: "territory.profile.cl.note.daycare_n", daycare_cap: "territory.profile.cl.note.daycare_cap", daycare_cap_100u2: "territory.profile.cl.note.daycare_cap_100u2", daycare_public_pct: "territory.profile.cl.note.daycare_public_pct", kg_n: "territory.profile.cl.note.kg_n", kg_cap: "territory.profile.cl.note.kg_cap", kg_cap_100: "territory.profile.cl.note.kg_cap_100", kg_pubnp_pct: "territory.profile.cl.note.kg_pubnp_pct", kg_quasi_pct: "territory.profile.cl.note.kg_quasi_pct", co_setup_2025: "territory.profile.cl.note.company", co_exit_2025: "territory.profile.cl.note.company", co_net_2025: "territory.profile.cl.note.company", co_net_13y: "territory.profile.cl.note.company", liq_high_pct: "territory.profile.cl.note.liq_high_pct", fault_dist_km: "territory.profile.cl.note.fault_dist_km",
};
/** 長單位改成短字（72 px 的數字欄放不下「per 10,000 residents」；每萬人寫進名稱） */
const ASP_UNIT_KEYS: Record<string, StaticMessageKey> = {
  fire: "territory.profile.unit.case", fire_resp: "territory.profile.unit.min", acc_casualty: "territory.profile.unit.person", complaint_rate: "territory.profile.unit.case",
  rooms_100: "territory.profile.unit.room", chicken_pp: "territory.profile.unit.chickenPp", big_slide: "territory.profile.unit.site", flood_years: "territory.profile.unit.year", green_m2: "territory.profile.unit.m2pp",
  doctors: "territory.profile.unit.person", clinic_peds: "territory.profile.unit.store", clinic_obgyn: "territory.profile.unit.store",
  bed_acute: "territory.profile.unit.bed", bed_chronic: "territory.profile.unit.bed", bed_psych: "territory.profile.unit.bed",
  finance_branch: "territory.profile.unit.store", factory: "territory.profile.unit.store", livestock_water: "territory.profile.unit.store",
  cram_density: "territory.profile.unit.store", pharmacy_10k: "territory.profile.unit.store", atm_10k: "territory.profile.unit.site",
  soilgw: "territory.profile.unit.site", debris_streams: "territory.profile.unit.stream", penalty: "territory.profile.unit.case", pm25: "territory.profile.unit.tonYear",
  daycare_cap: "territory.profile.cl.unit.places", kg_cap: "territory.profile.cl.unit.places", daycare_cap_100u2: "territory.profile.cl.unit.places", kg_cap_100: "territory.profile.cl.unit.places",
};
const ASP_NAME_KEYS: Record<string, StaticMessageKey> = { kwh_hh: "territory.profile.name.kwh_hh", gfr: "territory.profile.name.gfr", kids_0_1: "territory.profile.w8.name.kids_0_1", seismic_sds: "territory.profile.cl.name.seismic_sds", lsls_zone: "territory.profile.cl.name.lsls_zone", fault_dist_km: "territory.profile.cl.name.fault_dist_km" };
/** 排名名次（第 2、3 名）的作物與陳情類型：id 寫成 base#n */
const NTH_NAME_KEYS: Record<string, StaticMessageKey> = { crop_top: "territory.profile.name.cropN", complaint_top: "territory.profile.name.complaintN" };

/** 大數量：中日文 ≥1 萬寫「1,222 萬隻」，英文 ≥100 萬寫「12.2 million」；其餘照寫整數 */
function bigCount(v: number, unit: string, ctx: Pick<ProfileCtx, "t" | "fmt" | "lang">): { value: string; unit: string } {
  const { fmt, lang } = ctx;
  if (lang === "en") return v >= 1e6 ? { value: `${fixed(fmt, v / 1e6, 1)} million`, unit } : { value: fmt(v, { maximumFractionDigits: 0 }), unit };
  if (v >= 1e4) return { value: fixed(fmt, v / 1e4, v < 1e6 ? 1 : 0), unit: `${lang === "ja" ? "万" : "萬"}${unit}` };
  return { value: fmt(v, { maximumFractionDigits: 0 }), unit };
}

// ── 清單型：代表景點、博物館、親子館（只列名稱，不比數量）──
const LIST_BASES: ReadonlySet<string> = new Set(["family_center", "museum", "landmark"]);
const GRADE_KEYS: Record<string, StaticMessageKey> = {
  國定古蹟: "territory.profile.w8.grade.monument", 國定考古遺址: "territory.profile.w8.grade.archaeology",
  重要文化景觀: "territory.profile.w8.grade.landscape", 重要聚落建築群: "territory.profile.w8.grade.settlement",
};
function listItems(base: string, x: Record<string, unknown>, ctx: ProfileCtx): ListItem[] {
  if (base !== "landmark") return (Array.isArray(x.names) ? (x.names as string[]) : []).map((name) => ({ name, sub: null }));
  const { t, lang } = ctx;
  type Mark = { name: string; basis: string; visitors?: number; year?: number; grade?: string; cross?: boolean };
  return (Array.isArray(x.list) ? (x.list as Mark[]) : []).map((m) => {
    const parts: string[] = [];
    if (m.basis === "visitors" && typeof m.visitors === "number") {
      const n = bigCount(m.visitors, "", ctx);
      parts.push(t("territory.profile.w8.visitors", { y: String(m.year ?? ""), n: n.value + (lang !== "en" && n.unit ? ` ${n.unit}` : "") }));
    } else if (m.grade) parts.push(GRADE_KEYS[m.grade] ? t(GRADE_KEYS[m.grade]!) : m.grade);
    if (m.cross) parts.push(t("territory.profile.w8.cross"));
    // 名稱本身帶分級字首（「國定古蹟麥寮拱範宮」）時去掉，分級寫在下一行
    const name = m.grade && m.name.startsWith(m.grade) ? m.name.slice(m.grade.length) : m.name;
    return { name, sub: parts.length ? parts.join(lang === "en" ? " · " : "・") : null };
  });
}

/** 資料端的斷層名清單有 "nan" 與空字串（缺名）：不顯示 */
const faultNames = (v: unknown): string[] => (Array.isArray(v) ? (v as string[]).filter((n) => n && n !== "nan") : []);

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
  // 房價走勢的年份是兩段期間（很長）：放進說明行，不擠在名稱旁
  const yearFull = def.year ? yearLabel(t, def.year) : null;
  // 保母比、代表景點的年份字串含中文說明：年份寫在說明行與清單項目
  const year = base === "price_yoy" || base === "nanny_ratio_cty" || base === "landmark" ? null : yearFull;
  const hint = pick("formula") ?? null;
  // 長單位（每千名女性、度／戶／月）改寫進名稱或縮短，免得擠在 72 px 的數字欄
  const unitRaw = base === "gfr" ? "" : base === "kwh_hh" ? t("territory.profile.unit.kwh") : base === "birth_rate" || base === "death_rate" ? "‰" : ASP_UNIT_KEYS[base] ? t(ASP_UNIT_KEYS[base]!) : (pick("unit") ?? "");
  const x = (asp?.x ?? {}) as Record<string, unknown>;
  const none = (): ProfileRow => ({ id, name, value: null, unit: "", tight: false, position: null, rank: null, rankTitle: null, year, missing: asp?.m ? trMissing(asp.m, lang, ctx.schema.aspects2_text) : null, notes: /^territory\.profile\.(w8|cl)\./.test(ASP_NOTE_KEYS[base] ?? "") ? [t(ASP_NOTE_KEYS[base]!)] : [], bar: false, hint });
  if (!asp) return none();
  const notes: string[] = [];
  // 全縣市數字的註記固定顯示，不收進說明
  const asNote = asp.n && n === 1 ? trNote(asp.n, lang, ctx.schema.aspects2_text) : null;
  if (asNote && base !== "nanny_ratio_cty") notes.push(asNote);

  if (LIST_BASES.has(base)) {
    const list = listItems(base, x, ctx);
    if (!list.length) return none();
    if (ASP_NOTE_KEYS[base]) notes.push(t(ASP_NOTE_KEYS[base]!));
    return { id, name, value: list.map((i) => i.name).join(lang === "en" ? "; " : "、"), list, unit: "", tight: false, position: null, rank: null, rankTitle: null, year, missing: null, notes, bar: false, hint };
  }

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
  if (v === null || v === undefined) {
    const r = none();
    if ((base === "net_mobile" || base === "net_fixed") && typeof x.tests === "number") {
      r.sub = t("territory.profile.w8.tests", { n: fmt(x.tests, { maximumFractionDigits: 0 }) });
    }
    if (base === "gas_pct" && x.no_pipeline === true) r.keep = true;
    if (base === "liq_high_pct") r.missing = t("territory.profile.cl.uncoveredWhy", { why: r.missing ?? "" });
    return r;
  }
  if (base === "debris_red" && typeof x.streams === "number" && typeof x.last === "number") notes.push(t("territory.profile.asp.debrisRed", { streams: x.streams, last: x.last }));
  if (base === "turnout26") notes.unshift(t("territory.profile.asp.turnoutCaveat"));
  if (ASP_NOTE_KEYS[base]) notes.push(t(ASP_NOTE_KEYS[base]!));
  let value = indText(fmt, base, v, def.decimals);
  let unit = unitRaw;
  const f0b = (q: number) => fmt(q, { maximumFractionDigits: 0 });
  const f1b = (q: number) => fixed(fmt, q, 1);
  const xn = (k: string): number | null => num(x[k]);
  const nm = (tbl: Pair3 | undefined, zh: string): string => (lang === "zh-TW" ? zh : (lang === "en" ? tbl?.[zh]?.en : tbl?.[zh]?.ja) ?? zh);
  if (base === "soil_top" && typeof x.name === "string") { value = `${nm(ctx.schema.aspects4_names?.soil, x.name)} ${fmt(v, { maximumFractionDigits: 0 })}%`; unit = ""; }
  else if (base === "surname" && typeof x.name === "string") { value = `${nm(ctx.schema.aspects6_names?.surname, x.name)} ${indText(fmt, base, v, def.decimals)}%`; unit = ""; }
  else if (base.startsWith("livestock_") && base !== "livestock_water" || base === "pig_registry") ({ value, unit } = bigCount(v, unit, ctx));
  else if ((base === "soilgw" || base === "clinic_peds" || base === "clinic_obgyn") && v === 0) { value = t("territory.profile.asp.none"); unit = ""; }
  // 第 7 批：0 的寫法、帶號的變化、神系名稱
  if ((base === "big_slide" || base === "flood_years" || base === "green_m2" || base === "eco_core") && v === 0) { value = t("territory.profile.asp.none"); unit = ""; }
  else if (base === "price_yoy" || base === "price5y" || base === "elem_chg") value = `${v > 0 ? "+" : v < 0 ? "−" : ""}${fixed(fmt, Math.abs(v), 1)}`;
  else if (base === "deity_top" && typeof x.top === "string") { const dn = ctx.schema.aspects7_names?.deity?.[x.top]; value = `${dn ? (lang === "en" ? dn.en : lang === "ja" ? dn.ja : dn.zh) : x.top} ${f1b(v)}%`; unit = ""; }
  // 補充事實（只寫數字與名稱，不評價）
  const nz = (key: StaticMessageKey, q: Record<string, string | number>) => { notes.push(t(key, q)); };
  if ((base === "night_vs_reg" || base === "weekend_ratio" || base === "day_night") && xn("y20") !== null && xn("y23") !== null) nz("territory.profile.asp.telecomHist", { a: f1b(xn("y20")!), b: f1b(xn("y23")!) });
  if (base === "night_vs_reg") notes.push(t("territory.profile.asp.telecomNight"));
  if (base === "asset_income" && xn("mean") !== null) nz("territory.profile.asp.assetMean", { v: f1b(xn("mean")!) });
  if (base === "fire" && xn("n") !== null) nz("territory.profile.asp.fireN", { n: f0b(xn("n")!) });
  if (base === "fire_resp" && xn("n") !== null) nz("territory.profile.asp.fireRespN", { n: f0b(xn("n")!) });
  if (base === "acc_casualty" && xn("cas") !== null) nz("territory.profile.asp.casN", { n: f0b(xn("cas")!) });
  if (base === "ped_share" && xn("ped") !== null && xn("all") !== null) nz("territory.profile.asp.pedN", { ped: f0b(xn("ped")!), all: f0b(xn("all")!) });
  if (base === "kg_public" && xn("pub") !== null && xn("n") !== null) nz("territory.profile.asp.kgN", { pub: f0b(xn("pub")!), n: f0b(xn("n")!) });
  if (base === "biz_new3" && xn("open") !== null) nz("territory.profile.asp.bizOpen", { n: f0b(xn("open")!) });
  if (base === "rooms_100" && xn("rooms") !== null && xn("hotels") !== null) nz("territory.profile.asp.roomsN", { rooms: f0b(xn("rooms")!), hotels: f0b(xn("hotels")!) });
  if (base === "rice_share" && xn("ha") !== null) nz("territory.profile.asp.riceHa", { n: f0b(xn("ha")!) });
  if (base === "chicken_pp" && xn("heads") !== null) nz("territory.profile.asp.chickenHeads", { n: f0b(xn("heads")!) });
  if (base === "big_slide" && xn("ha") !== null && v > 0) nz("territory.profile.asp.slideHa", { n: f0b(xn("ha")!) });
  if (base === "flood_years" && xn("pts") !== null) nz("territory.profile.asp.floodPts", { n: f0b(xn("pts")!) });
  if (base === "complaint_rate" && xn("n") !== null) nz("territory.profile.asp.complaintN", { n: f0b(xn("n")!) });
  if (base === "deity_top" && xn("n") !== null && xn("known") !== null && xn("all") !== null) nz("territory.profile.asp.deityN", { n: f0b(xn("n")!), known: f0b(xn("known")!), all: f0b(xn("all")!) });
  if (base === "deity_top" && x.tie === true) notes.push(t("territory.profile.asp.deityTie"));
  if (base === "price_yoy" && yearFull) notes.unshift(yearFull);
  if (base === "price_yoy" && xn("med") !== null) nz("territory.profile.asp.priceMed", { v: f1b(xn("med")!) });
  if (base === "price_yoy" && xn("n") !== null && xn("prev") !== null) nz("territory.profile.asp.priceN", { n: f0b(xn("n")!), prev: f0b(xn("prev")!) });
  if (base === "river_rpi" && xn("sta") !== null) nz("territory.profile.asp.rpiSta", { sta: f0b(xn("sta")!), used: f0b(xn("used") ?? 0), max: fixed(fmt, xn("max") ?? 0, 2) });
  const f0 = (n: number) => fmt(n, { maximumFractionDigits: 0 });
  if (base === "indigenous" && typeof x.top === "string" && typeof x.top_n === "number") notes.push(t("territory.profile.asp.indigenousTop", { name: nm(ctx.schema.aspects6_names?.tribe, x.top), n: f0(x.top_n), pct: f0(num(x.top_pct) ?? 0) }));
  if (base === "indigenous" && typeof x.pop === "number") notes.push(t("territory.profile.asp.indigenousPop", { n: f0(x.pop) }));
  if (base === "factory" && typeof x.top === "string") notes.push(t("territory.profile.asp.factoryTop", { name: nm(ctx.schema.aspects4_names?.factory, x.top), n: f0(num(x.top_n) ?? 0), pct: f0(num(x.top_share) ?? 0) }));
  if (base === "pm25") {
    const srcs = (["point", "line", "area"] as const).flatMap((k) => (typeof x[k] === "number" ? [[k, x[k] as number] as const] : []));
    const top = srcs.reduce<readonly [string, number] | null>((a, b) => (a === null || b[1] > a[1] ? b : a), null);
    if (top && top[1] > 0) notes.push(t("territory.profile.asp.pm25Source", { name: t(PM_SRC_KEYS[top[0]]!), pct: f0(top[1]) }));
  }
  if (base === "debris_streams" && typeof x.high === "number") notes.push(t("territory.profile.asp.debrisHigh", { n: x.high }));
  if (base === "finance_branch" && x.underserved === 1) notes.push(t("territory.profile.asp.financeUnderserved"));
  // 第 8 批：固定顯示的一行與說明裡的分子分母
  let line: string | undefined;
  if (base === "elem_schools" && xn("small50") !== null && v > 0) line = xn("small50")! > 0 ? t("territory.profile.w8.small50", { n: f0b(xn("small50")!) }) : t("territory.profile.w8.small50None");
  if (base === "camping_n" && xn("legal") !== null && v > 0) line = t("territory.profile.w8.campLegal", { n: f0b(xn("legal")!) });
  if ((base === "net_mobile" || base === "net_fixed") && xn("tests") !== null) line = t("territory.profile.w8.tests", { n: f0b(xn("tests")!) });
  if (base === "nanny_ratio_cty") {
    if (asNote) line = asNote;
    if (xn("nanny") !== null && xn("kids") !== null) nz("territory.profile.w8.nannyN", { nanny: f0b(xn("nanny")!), kids: f0b(xn("kids")!) });
  }
  if (base === "remote_schools" && v > 0 && xn("a") !== null && xn("b") !== null && xn("c") !== null) nz("territory.profile.w8.remoteN", { a: f0b(xn("a")!), b: f0b(xn("b")!), c: f0b(xn("c")!) });
  if (base === "pharmacy_10k" && xn("n") !== null) nz("territory.profile.w8.pharmacyN", { n: f0b(xn("n")!) });
  if (base === "atm_10k" && xn("n") !== null) nz("territory.profile.w8.atmN", { n: f0b(xn("n")!) });
  const faultName = (n: string): string => { const e = ctx.schema.fault_names?.[n]; return lang === "en" && e && typeof e !== "string" ? e.en : n; };
  // 第 8 批甲：氣候與災害補充
  let caption: string | undefined;
  const heightNote = asp.n === "人口聚居位置高度差超過 500 公尺";
  if ((base === "temp_year" || base === "rain_year") && heightNote && xn("elev_min") !== null && xn("elev_max") !== null) line = t("territory.profile.cl.elev", { a: f0b(xn("elev_min")!), b: f0b(xn("elev_max")!) });
  if (base === "lst_summer") { caption = t("territory.profile.cl.notAir"); line = asNote ?? undefined; }
  if (base === "closure_days" && xn("school") !== null) line = t("territory.profile.cl.school", { n: f0b(xn("school")!) });
  if (base === "seismic_sds") {
    caption = t("territory.profile.cl.seismicPlain");
    const faults = faultNames(x.faults).map(faultName);
    line = [asNote, faults.length ? t("territory.profile.cl.faults", { names: faults.join(lang === "en" ? ", " : "、") }) : null].filter(Boolean).join("\n") || undefined;
  }
  if (base === "lsls_zone" && xn("households") !== null && v > 0) line = t("territory.profile.cl.protected", { n: f0b(xn("households")!) });
  if (base === "isolated" && xn("households") !== null && xn("population") !== null && v > 0) line = t("territory.profile.cl.isolated", { h: f0b(xn("households")!), p: f0b(xn("population")!) });
  if (base === "fault_zone_pct" && faultNames(x.faults).length) line = t("territory.profile.cl.faultZone", { names: faultNames(x.faults).map(faultName).join(lang === "en" ? ", " : "、") });
  if (base === "hydrant_km2" && xn("n") !== null) nz("territory.profile.cl.hydrantN", { n: f0b(xn("n")!) });
  // 第 8 批丙：托育、幼兒園名額、液化、斷層距離
  if (base === "daycare_cap" || base === "daycare_cap_100u2") caption = t("territory.profile.cl.daycarePlaces");
  if (base === "kg_cap") caption = t("territory.profile.cl.kgPlaces");
  if (base === "kg_cap_100") caption = t("territory.profile.cl.kgPer100");
  if ((base === "daycare_n" && v === 0) || (base === "daycare_cap_100u2" && v === 0 && town.asp?.daycare_n?.v === 0)) line = t("territory.profile.cl.daycareNone");
  if ((base === "daycare_n" || base === "daycare_cap" || base === "kg_n" || base === "kg_cap") && v > 0) {
    const parts = (["public", "nonprofit", "quasi", "private"] as const).flatMap((k) => (xn(k) === null ? [] : [t(KIND_KEYS[k], { n: f0b(xn(k)!) })]));
    if (parts.length) notes.push(parts.join(lang === "en" ? ", " : "、"));
  }
  if (base === "liq_high_pct" && xn("cover") !== null) line = [t("territory.profile.cl.liqCover", { n: f1b(xn("cover")!) }), asNote].filter(Boolean).join("\n");
  if (base === "fault_dist_km" && typeof x.fault === "string") line = t("territory.profile.cl.nearest", { name: faultName(x.fault), type: x.type === "第一類" ? t("territory.profile.cl.faultType1") : x.type === "第二類" ? t("territory.profile.cl.faultType2") : String(x.type ?? "") });
  // 高溫日數是最近測站的實測值：站名與距離固定顯示，海拔差收進說明
  if ((base === "hot35_station_days" || base === "hot30_station_days") && typeof x.station === "string") {
    line = t("territory.profile.cl.station", { name: lang !== "zh-TW" || /[站場所]$/.test(x.station) ? x.station : `${x.station}站`, km: f1b(xn("km") ?? 0) });
    const dz = xn("dz");
    if (dz !== null) notes.push(t(dz > 0 ? "territory.profile.cl.stationHigher" : dz < 0 ? "territory.profile.cl.stationLower" : "territory.profile.cl.stationLevel", { n: f0b(Math.abs(dz)) }));
  }
  // 固定顯示過的註記不再收進說明
  if (asNote && (base === "seismic_sds" || base === "lst_summer" || base === "liq_high_pct" || (heightNote && line))) { const i = notes.indexOf(asNote); if (i >= 0) notes.splice(i, 1); }
  const extra = { ...(line && { sub: line }), ...(caption && { caption }) };
  const tight = unit === "%" || unit === "‰";
  // 低溫日數的誤差比鄉鎮間差距大：只寫約數，不排名、不給位置
  if (base === "cold10_days") return { id, name, value: t("territory.profile.cl.about", { n: f0b(v) }), unit, tight, position: null, rank: null, rankTitle: null, year, missing: null, notes, bar: false, hint, ...extra };
  if (ind && ind[0] !== null && (ind[1] !== null || ind[0] === 0)) {
    const r = rankLabel(ctx, base, ind);
    return { id, name, value, unit, tight, position: v === 0 ? 0 : Math.max(0, Math.min(1, ind[3])), rank: r.text, rankTitle: r.title, year, missing: null, notes, bar: true, hint, ...extra };
  }
  return { id, name, value, unit, tight, position: null, rank: null, rankTitle: null, year, missing: null, notes, bar: false, hint, ...extra };
}
/** 數字加單位的一段字（%緊貼；其他隔一空格）；未涵蓋回 null */
export const rowValueText = (r: ProfileRow): string | null => (r.value === null ? null : r.unit ? (r.tight ? `${r.value}${r.unit}` : `${r.value} ${r.unit}`) : r.value);

// ── 句子 ──────────────────────────────────────────────────────────
/** 戶籍人口（含單位）：中日文 ≥1 萬寫「7.7 萬人」，其餘「7,858 人」（日文不留空格）；英文只回數字（單位在句子裡） */
export function popText(n: number, ctx: Pick<ProfileCtx, "t" | "fmt" | "lang">): string {
  if (ctx.lang !== "en" && n >= 10000) return ctx.t("territory.profile.unit.popWan", { n: fixed(ctx.fmt, n / 10000, 1) });
  return ctx.t("territory.profile.unit.popPlain", { n: ctx.fmt(n, { maximumFractionDigits: 0 }) });
}

const val = (town: Pick<TownBrief, "ind">, id: string): number | null => {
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

/** 每個地方的簡介使用戶籍人口、七年變化、兩個跨面向事實。只引用已核對的明細值，不推論因果。 */
export function profileParagraph(town: TownProfile, ctx: ProfileCtx, code: string, picks: ProfileRow[]): string {
  const { t, fmt, lang } = ctx;
  const pop = val(town, "reg_pop"), growth = val(town, "growth");
  if (pop === null) return leadSentence(town, ctx, code);
  const name = lang === "en" ? town.en : town.tw;
  const change = growth === null ? "" : t("territory.profile.lead.sep") + (Math.abs(growth) < 0.05
    ? t("territory.profile.lead.growthFlat")
    : t(growth < 0 ? "territory.profile.lead.growthDown" : "territory.profile.lead.growthUp", { pct: fixed(fmt, Math.abs(growth), 1) }));
  const opening = t("territory.profile.story.start", { name, pop: popText(pop, ctx), change });
  const facts = picks.filter((r) => r.id !== "reg_pop" && r.id !== "growth" && r.value !== null && r.rank)
    .slice(0, 2).map((r) => t("territory.profile.story.fact", {
      label: r.name, value: rowValueText(r)!, rank: r.rank!, year: r.year ? r.year + " " : "",
    }));
  return [opening, ...facts].join(lang === "en" ? " " : "");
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
export interface BlockModel { id: BlockId; title: string; year: string | null; caption: string | null; hint: string | null; /** 圖下的註記（逐年房價：成交筆數偏少、2026 未滿年） */ footnotes?: string[] }
/** 小表的一列：名稱、值、一行補充（鄉鎮內幾處、和全國差、場數）、方向名次；缺值寫原因 */
export interface TableRow { id: string; name: string; value: string | null; aux: string | null; rank: string | null; rankTitle: string | null; missing: string | null; notes: string[]; /** 距離表的列：同一題的完整列（名次文字、位置） */ row: ProfileRow | null; /** 該列自己的年份：只在表頭沒有共同年份（各列年份不同）時才有，列內顯示 */ year?: string | null }
export interface TableModel { id: TableId; title: string; year: string | null; rows: TableRow[]; notes: string[] }
export interface SectionModel { id: SectionId; heading: string; intro: string | null; rows: ProfileRow[]; more: ProfileRow[]; blocks: BlockModel[]; moreBlocks: BlockModel[]; tables: TableModel[]; moreTables: TableModel[]; notes: string[] }

const BLOCK_ASPECT: Record<BlockId, string> = { company: "co_setup_2025", climate: "temp_year", poptrend: "temp_year", kwhtrend: "temp_year", students: "elem_students", pyramid: "pyramid", marital: "marital", edu: "edu", industry: "industry", income: "income_spread", pres: "pres24", hp: "price5y" };
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const pct1 = (fmt: Fmt, v: number) => fixed(fmt, v, 1);
const PM_SRC_KEYS: Record<string, StaticMessageKey> = { point: "territory.profile.asp.src.point", line: "territory.profile.asp.src.line", area: "territory.profile.asp.src.area" };
const SPECIES_KEYS: Record<string, StaticMessageKey> = {
  livestock_chicken: "territory.profile.table.sp.livestock_chicken", livestock_duck: "territory.profile.table.sp.livestock_duck", livestock_goose: "territory.profile.table.sp.livestock_goose",
  livestock_cattle: "territory.profile.table.sp.livestock_cattle", livestock_goat: "territory.profile.table.sp.livestock_goat",
};
export const DIST_IDS = ["er", "dist_elem", "dist_police", "dist_fire", "dist_ic"] as const;
export const LIVESTOCK_IDS = ["livestock_chicken", "livestock_duck", "livestock_goose", "livestock_cattle", "livestock_goat"] as const;
/** 各黨固定的排列順序（不是名次）；2026 縣市長多一列無黨籍與其他 */
const PARTY_ROWS: Record<"pres24" | "party24" | "mayor26", readonly string[]> = {
  pres24: ["dpp", "kmt", "tpp"], party24: ["dpp", "kmt", "tpp", "npp"], mayor26: ["dpp", "kmt", "tpp", "ind", "other"],
};
export const partyName = (ctx: Pick<ProfileCtx, "schema" | "lang">, code: string): string => {
  const p = ctx.schema.aspects6_names?.party?.[code];
  return p ? (ctx.lang === "en" ? p.en : ctx.lang === "ja" ? p.ja : p.zh) : code;
};

/** 小表：資料全在鄉鎮檔案。沒有任何可列的列就回 null（整張表不出現） */
export function buildTable(id: TableId, town: TownProfile, ctx: ProfileCtx): TableModel | null {
  const { t, fmt, lang } = ctx;
  const aspects = ctx.schema.aspects ?? {};
  const f0 = (n: number) => fmt(n, { maximumFractionDigits: 0 });
  if (id === "dist") {
    const rows: TableRow[] = DIST_IDS.map((k) => {
      const r = buildRow(k, town, ctx);
      const n = num((town.asp?.[k]?.x as Record<string, unknown> | undefined)?.n);
      const aux = r.value === null || n === null ? null : n === 0 ? t("territory.profile.table.distNone") : t("territory.profile.table.distCount", { n: f0(n) });
      return { id: k, name: r.name, value: rowValueText(r), aux, rank: r.rank, rankTitle: r.rankTitle, missing: r.missing, notes: town.asp?.[k]?.n ? [trNote(town.asp[k]!.n!, lang, ctx.schema.aspects2_text)] : [], row: r };
    });
    if (!rows.some((r) => r.value !== null)) return null; // 一個距離都沒有就整張不出現
    // 年份：各列（有年份者）都同一年才放表頭；不同年就各列自己寫，不合併成一個誤導的年份
    const ys = new Set(rows.filter((r) => r.value !== null && r.row?.year).map((r) => r.row!.year!));
    const shared = ys.size === 1 ? [...ys][0]! : null;
    if (shared === null) for (const r of rows) if (r.value !== null) r.year = r.row?.year ?? null;
    return { id, title: t("territory.profile.table.dist"), year: shared, rows, notes: [t("territory.profile.table.distNote")] };
  }
  if (id === "livestock") {
    const rows: TableRow[] = [];
    // 來源表沒有這個鄉鎮的數字（「-」）的種類：不列成數字，合併成一行寫原因（不當成 0）
    const omitted: string[] = [];
    let srcMissing: string | null = null;
    for (const k of [...LIVESTOCK_IDS, "pig_registry"] as const) {
      const r = buildRow(k, town, ctx);
      const farms = num((town.asp?.[k]?.x as Record<string, unknown> | undefined)?.farms);
      const masked = r.value === null && !!town.asp?.[k]?.m && town.asp[k]!.m!.startsWith("不足");
      if (r.value === null && !masked) { if (r.missing && k !== "pig_registry") { omitted.push(t(SPECIES_KEYS[k]!)); srcMissing = r.missing; } continue; }
      rows.push({ id: k, name: r.name, value: rowValueText(r), aux: farms === null || r.value === null ? null : t("territory.profile.table.farms", { n: f0(farms) }), rank: null, rankTitle: null, missing: r.missing, notes: k === "pig_registry" ? r.notes : [], row: null });
    }
    if (omitted.length && srcMissing) rows.splice(rows.findIndex((r) => r.id === "pig_registry") < 0 ? rows.length : rows.findIndex((r) => r.id === "pig_registry"), 0, { id: "livestock_none", name: omitted.join(t("territory.profile.table.sep")), value: null, aux: null, rank: null, rankTitle: null, missing: srcMissing, notes: [], row: null });
    const first = aspects.livestock_chicken;
    return rows.length ? { id, title: t("territory.profile.table.livestock"), year: first?.year ? yearLabel(t, first.year) : null, rows, notes: [t("territory.profile.table.livestockNote")] } : null;
  }
  // 各黨得票率（只寫黨名與得票率）
  const asp = town.asp?.[id];
  const def = aspects[id];
  if (!asp || !def || asp.v === null || asp.v === undefined) return null;
  const x = (asp.x ?? {}) as Record<string, unknown>;
  const gap = (x.gap ?? {}) as Record<string, unknown>;
  const why = (x.m ?? {}) as Record<string, string>;
  const rows: TableRow[] = PARTY_ROWS[id as "pres24" | "party24" | "mayor26"].map((p) => {
    const v = num(x[p]);
    const g = num(gap[p]);
    const sign = g === null ? "" : g > 0 ? "+" : g < 0 ? "−" : "±";
    return {
      id: p, name: partyName(ctx, p), value: v === null ? null : `${fixed(fmt, v, 1)}%`,
      aux: g === null ? null : t("territory.profile.table.gap", { d: `${sign}${fixed(fmt, Math.abs(g), 1)}` }),
      rank: null, rankTitle: null, missing: v === null ? (why[p] ? trMissing(why[p]!, lang, ctx.schema.aspects2_text) : null) : null, notes: [], row: null,
    };
  });
  return { id, title: lang === "en" ? def.en : lang === "ja" ? def.ja : def.zh, year: def.year ? yearLabel(t, def.year) : null, rows, notes: asp.n ? [trNote(asp.n, lang, ctx.schema.aspects2_text)] : [] };
}

/** 圖表區塊：沒有主值（人數太少、沒有就業者）就不出現，缺值原因由同一題的列或其他說明交代，不畫成 0 */
export function buildBlock(id: BlockId, town: TownProfile, ctx: ProfileCtx): BlockModel | null {
  const { t, fmt, lang } = ctx;
  const key = BLOCK_ASPECT[id];
  const def = ctx.schema.aspects?.[key];
  const asp = town.asp?.[key];
  // 逐年房價折線：五年變化可能是 null（成交不足、新竹市嘉義市），折線仍可畫其他年份，所以不看 price5y 的值
  if (id === "hp") return def ? { id, title: t("territory.profile.block.hp"), year: null, caption: null, hint: null, footnotes: [t("territory.profile.block.hpNote1"), t("territory.profile.block.hpNote2")] } : null;
  // 學生數折線：沒有國小的鄉鎮仍可能有國中，所以不看小學生數的值
  if (id === "students") return def ? { id, title: t("territory.profile.block.students"), year: null, caption: null, hint: null, footnotes: [t("territory.profile.block.studentsNote")] } : null;
  // 第 8 批甲的序列（town_details 的 climate／trend）和 batch 10 的題目一起出，用 temp_year 判斷資料版本
  if (id === "climate" || id === "poptrend" || id === "kwhtrend") {
    if (!def) return null;
    return { id, title: t(BLOCK_TITLE_KEYS[id][0]), year: id === "climate" && def.year ? yearLabel(t, def.year) : null, caption: null, hint: null, footnotes: [t(BLOCK_TITLE_KEYS[id][1])] };
  }
  if (id === "company") {
    const net = num(town.asp?.co_net_13y?.v);
    if (!def || !asp || net === null) return null;
    const sign = net > 0 ? "+" : net < 0 ? "−" : "";
    return { id, title: t("territory.profile.cl.block.company"), year: t("territory.profile.year.range", { a: "2013", b: "2025" }), hint: null,
      caption: `${t("territory.profile.cl.companyNet", { n: sign + fmt(Math.abs(net), { maximumFractionDigits: 0 }) })}\n${t("territory.profile.cl.companyCaveat")}` };
  }
  if (!def || !asp || asp.v === null || asp.v === undefined) return null;
  const x = (asp.x ?? {}) as Record<string, unknown>;
  const pick = (k: "zh" | "formula") => (lang === "en" ? def[k === "zh" ? "en" : "formula_en"] : lang === "ja" ? def[k === "zh" ? "ja" : "formula_ja"] : def[k]) as string | undefined;
  const year = id === "income" || id === "pres" ? null : def.year ? yearLabel(t, def.year) : null;
  let title = pick("zh") ?? id;
  let caption: string | null = null;
  if (id === "pyramid") {
    const a = num(x.p0_14), b = num(x.p15_64);
    if (a !== null && b !== null) caption = t("territory.profile.block.pyramidShares", { a: pct1(fmt, a), b: pct1(fmt, b), c: pct1(fmt, asp.v) });
  } else if (id === "industry") {
    const name = typeof x.name === "string" ? trIndustry(x.name, lang) : null;
    const emp = num(x.emp);
    if (name) caption = t("territory.profile.block.industryCaption", { name, pct: pct1(fmt, asp.v), n: emp === null ? "" : fmt(emp, { maximumFractionDigits: 0 }) });
  } else if (id === "pres") {
    title = t("territory.profile.block.pres");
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
    case "climate":
      return town.asp?.temp_year ? t("territory.profile.cl.intro") : null;
    case "flow": case "kids": case "culture": case "agri": case "pollution": case "ethnic": case "politics":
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

/** 一段裡所有「題」的列（主畫面、展開、距離表裡的完整列）；測試與前三後三之外的彙整用 */
export const rowsOf = (s: SectionModel): ProfileRow[] => [...s.rows, ...s.more, ...[...s.tables, ...s.moreTables].flatMap((t) => t.rows.flatMap((r) => (r.row ? [r.row] : [])))];
export function buildSections(town: TownProfile, ctx: ProfileCtx): SectionModel[] {
  const { t } = ctx;
  const out: SectionModel[] = [];
  for (const def of SECTION_DEFS) {
    const { id } = def;
    const rows = def.main.map((k) => buildRow(k, town, ctx));
    const more = def.more.map((k) => buildRow(k, town, ctx)).filter((r) => r.value !== null || (r.missing !== null && !r.id.includes("#"))); // 展開的項目沒值就不列；但有缺值原因的題（在家過世）要列出原因
    const mk = (ids: readonly BlockId[] | undefined) => (ids ?? []).flatMap((b) => { const m = buildBlock(b, town, ctx); return m ? [m] : []; });
    const blocks = mk(def.blocks?.main), moreBlocks = mk(def.blocks?.more);
    const mt = (ids: readonly TableId[] | undefined) => (ids ?? []).flatMap((b) => { const m = buildTable(b, town, ctx); return m ? [m] : []; });
    const tables = mt(def.tables?.main), moreTables = mt(def.tables?.more);
    const intro = sectionIntro(id, town, ctx);
    // 孩子段重列自別段的題不算「本段有資料」
    if (!sectionHasData(def.introIsData, intro, [...rows, ...more].filter((r) => !(id === "kids" && CHILD_JUMP[r.id]))) && blocks.length + moreBlocks.length + tables.length + moreTables.length === 0) continue;
    const notes: string[] = [];
    if (id === "care") notes.push(t("territory.profile.care.note"));
    if (id === "transport") { notes.push(t("territory.profile.transit.note")); if (town.low_reg === 1) notes.push(t("territory.stateTransitLowRegistry")); }
    if (id === "work") notes.push(t("territory.profile.work.note"));
    if (id === "hazard") notes.push(t("territory.profile.hazard.note"));
    if (id === "politics" && tables.length > 0) notes.push(t("territory.profile.politics.note"));
    out.push({ id, heading: t(def.titleKey), intro, rows, more, blocks, moreBlocks, tables, moreTables, notes });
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
const cellOf = (town: TownBrief, id: string, ctx: ProfileCtx): string | null => {
  const v = val(town, id);
  if (v === null) return null;
  const d = ctx.schema.indicators[id]?.decimals ?? 1;
  return fixed(ctx.fmt, v, d) + (ctx.schema.indicators[id]?.unit === "%" ? "%" : "");
};
/** 比較表的一列（本鄉鎮或相似鄉鎮）：每格 null＝未涵蓋 */
export function similarRow(town: TownBrief, code: string, ctx: ProfileCtx): SimilarModel {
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
export function townTitle(town: Pick<TownBrief, "co" | "tw" | "en">, code: string, ctx: Pick<ProfileCtx, "lang" | "countyName">): string {
  const county = ctx.countyName(town.co, code.slice(0, 5));
  return ctx.lang === "en" ? `${town.en}, ${county}` : `${town.co} ${town.tw}`;
}

/** 由鄉鎮代碼找檔案；找不到（代碼不在 368 個內，例：金門以外的新代碼）回 null */
export const profileOf = <T>(file: { towns: Record<string, T> }, code: string | null | undefined): T | null => (code ? file.towns[code] ?? null : null);

// 交通五題的中位數以鄉鎮為單位，不按人口加權。資料物件換版後自動失效。
const transitMedians = new WeakMap<ProfileCtx["towns"], Map<string, number>>();
function transitMedian(ctx: ProfileCtx, id: string, total: number) {
  let cache = transitMedians.get(ctx.towns);
  if (!cache) { cache = new Map(); transitMedians.set(ctx.towns, cache); }
  if (cache.has(id)) return cache.get(id);
  const values = Object.values(ctx.towns).flatMap((town) => {
    const x = town.ind[id];
    return x && x[1] != null && Number.isFinite(x[0]) ? [x[0]] : [];
  }).sort((a, b) => a - b);
  if (!values.length || values.length !== total) return undefined;
  const mid = (total - 1) / 2;
  const median = (values[Math.floor(mid)]! + values[Math.ceil(mid)]!) / 2;
  cache.set(id, median);
  return median;
}

/** 明細呈現用。保留排名原文與完整名稱，避免短標題或顯示精度改變排名。 */
export function detailSections(town: TownProfile, ctx: ProfileCtx): SectionModel[] {
  const { t, fmt } = ctx;
  const sections = buildSections(town, ctx);
  for (const s of sections) {
    for (const r of [...s.rows, ...s.more]) {
      const ind = town.ind[r.id];
      if (r.id === "bus" || r.id === "stop") {
        r.notes = [r.name, ...r.notes];
        r.name = r.id === "bus" ? t("territory.profile.detailView.bus") : t("territory.profile.detailView.stop");
        if (ind && r.value !== null) r.value = indText(fmt, r.id, ind[0], 1);
      }
      if (!ind || r.value === null || !r.bar || !r.rank || ind[0] === 0 || ind[1] == null || ind[3] == null) {
        r.position = null;
        continue;
      }
      const ends = rankFromEnds(ind, ctx.schema.indicators[r.id]?.direction ?? 0);
      const above = ind[3] >= 0.5;
      const n = (above ? ends.low : ends.high) - 1;
      const phrase = above ? t("territory.profile.detailView.above", { n }) : t("territory.profile.detailView.below", { n });
      r.comparison = ind[6] > 1 ? `${phrase} · ${t("territory.profile.detailView.tie")}` : phrase;
      if (s.id === "transport") {
        const median = transitMedian(ctx, r.id, ind[2]);
        if (median !== undefined) r.median = fixed(fmt, median, 1) + (r.tight ? "" : " ") + r.unit;
      }
    }
    if (s.id === "transport") {
      const bus = s.rows.find((r) => r.id === "bus")?.value;
      const stop = s.rows.find((r) => r.id === "stop")?.value;
      if (bus && stop) s.intro = t("territory.profile.detailView.transit", { bus, stop });
    }
  }
  return sections;
}
