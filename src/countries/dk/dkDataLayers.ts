/**
 * 丹麥第 0–11 波（2026-12-05）圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。全部重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`）。
 * 範圍：丹麥本土 5 個 region、98 個 kommune（2026 區劃）＋Christiansø（不屬任何 kommune 的國有島，算第 99 單位）；含 Bornholm。**格陵蘭、法羅群島不含**。
 * 市鎮歸屬以 INSPIRE 行政區面（DAGI）空間判定（`ko_method`＝within／nearest／outside；outside＝海上設施，不歸 kommune）。
 * 授權：官方（SDFE／Miljøportal CC0／GEUS、Energinet CC BY 4.0 等）與 OSM（ODbL）來源分開成層；「授權未明示」者照公開資料使用並標註。
 * 免登入原則（§6 甲）：Datafordeler／Dataforsyningen、Rejseplanen 需帳號或 key，本輪不申請，改用 INSPIRE Atom 下載與 OSM 替代（圖例標「替代」）。
 * 全國縮放：點層 minzoom 一律 ≤4；>1.5 萬點以 tippecanoe 等比抽稀＋小點，不用熱區（法奧芬檢討）。
 * 資料、處理、授權原句見 taipei-gis-analytics `docs/topic-research/denmark_opendata/waves/PLAN.md` 與各 `_manifest.json`。
 * 類別色取共用類別色盤 C-5（`MAP_CATEGORICAL`），中性灰＝其他、未知。地名照來源語言（丹麥語），欄位與類別標籤放中英日。
 */
import { PH_CAT_OTHER_ID } from "../../data/intlLayerShared";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhNote, PhPart } from "../../data/intlLayerShared";
import type { DkDataKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { DK_FILL_SPECS } from "./dkFillSpecs";

export type { L3 } from "../../data/intlLayerShared";
export { pickL3, phText } from "../../data/intlLayerShared";

export interface DkLayerSpec extends PhLayerSpec<DkDataKey> {
  /** 類別多選的預設選取（類別 id）；省略＝全選 */
  defaultCats?: readonly string[];
  /** 這層放進「說明・來源」備註的固定說明 */
  sourceNotes?: readonly L3[];
}

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const constGetter = (v: string): PhCatGetter => ({ expr: ["literal", v], js: () => v });
/** 依來源值對照到類別 id（未列者＝`fallback`）。 */
const mapGetter = (prop: string, m: Readonly<Record<string, string>>, fallback = "other"): PhCatGetter => ({
  expr: ["match", ["to-string", ["coalesce", ["get", prop], ""]], ...Object.entries(m).flat(), fallback],
  js: (p) => m[str(p[prop])] ?? fallback,
});
/** 數值分級（`breaks` 遞增；非數值＝nodata）。 */
const bandGetter = (prop: string, breaks: readonly number[], ids: readonly string[]): PhCatGetter => {
  const v = ["to-number", ["get", prop]];
  const expr: unknown[] = ["case", ["!=", ["typeof", ["get", prop]], "number"], "nodata"];
  breaks.forEach((b, i) => expr.push(["<", v, b], ids[i]!));
  expr.push(ids[breaks.length]!);
  return {
    expr: expr as PhCatGetter["expr"],
    js: (p) => {
      const x = p[prop];
      if (typeof x !== "number" || !Number.isFinite(x)) return "nodata";
      const i = breaks.findIndex((b) => x < b);
      return ids[i < 0 ? breaks.length : i]!;
    },
  };
};
const cat = (id: string, values: readonly string[], color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat =>
  ({ id, values, color, label: l3(zh, en, ja), ...extra });
/** 類別 id＝值（mapGetter／constGetter 輸出 id 時用）。 */
const idc = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat => cat(id, [id], color, zh, en, ja, extra);
const point = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom, cat: c, ...extra });
const line = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`丹麥${zh}載入中`, `Loading Denmark ${en}`, `デンマークの${ja}を読み込み中`);
const one = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): readonly PhCat[] => [idc(id, color, zh, en, ja, extra)];

/**
 * C-5 類別色盤（`MAP_CATEGORICAL.dark`，暗底版；順序＝挑選順序）與中性灰。
 * 不 import mapStyleScale：本檔經 layerManifest 進 vite.config 的載入鏈（同奧地利、盧森堡規格檔寫法）。
 */
const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";


export const DK_FETCHED_AT = "2026-12-05";
export const DK_SCOPE_NOTE = l3(
  "範圍：丹麥本土 5 個 region、98 個 kommune（含 Bornholm）與 Christiansø；格陵蘭、法羅群島不含",
  "Scope: metropolitan Denmark — 5 regions, 98 municipalities (incl. Bornholm) and Christiansø; Greenland and the Faroe Islands are not included",
  "範囲：デンマーク本土 5 地域・98 自治体（ボーンホルム含む）とクリスチャンソー。グリーンランド・フェロー諸島は対象外",
);
export const DK_NOT_COVERED_COLOR = "#6b7280";

const CCBY4 = l3("CC BY 4.0（可商用，須標出處）", "CC BY 4.0 (commercial use allowed, attribution required)", "CC BY 4.0（商用可・出典表示必須）");
const CC0 = l3("CC0（公眾領域，可商用）", "CC0 (public domain, commercial use allowed)", "CC0（パブリックドメイン、商用可）");
const ODBL = l3("© OpenStreetMap contributors，ODbL 1.0（相同方式分享）", "© OpenStreetMap contributors, ODbL 1.0 (share-alike)", "© OpenStreetMap contributors、ODbL 1.0（継承）");
const UNSTATED = l3("授權未明示（照公開資料使用，商用未確認）", "Licence not stated (used as published; commercial use unconfirmed)", "利用許諾の明示なし（公開データとして利用、商用は未確認）");
const SDFE_LIC = CCBY4; // INSPIRE Atom feed 明載 CC BY 4.0

const SDFE = "Klimadatastyrelsen（SDFE）— INSPIRE";
const SDFE_URL = "https://ftp.sdfe.dk/";
const DST = "Danmarks Statistik — StatBank FOLK1A";
const MILJO = "Danmarks Miljøportal";
const MILJO_URL = "https://arealinformation.miljoeportal.dk/";
const PDK = "Plandata.dk（Plan- og Landdistriktsstyrelsen）";
const PDK_URL = "https://www.plandata.dk/";
const GEUS = "GEUS（De Nationale Geologiske Undersøgelser for Danmark og Grønland）";
const GEUS_URL = "https://data.geus.dk/";
const BANE = "Banedanmark Open Data";
const BANE_URL = "https://www.bane.dk/";
const OSM = "OpenStreetMap contributors（Geofabrik denmark 2026-12-04）";
const OSM_URL = "https://download.geofabrik.de/europe/denmark.html";

const OSM_NOTE = l3("OSM 快照（2026-12-04）：丹麥本土（不含格陵蘭、法羅）陸界 500 m 內，ODbL 與官方來源分開成層；官方名冊需帳號，以 OSM 補缺", "OSM snapshot (2026-12-04), metropolitan Denmark (excluding Greenland and the Faroes) within 500 m of land; kept separate from official sources because of ODbL; fills gaps where official registers need an account", "OSM スナップショット（2026-12-04）：デンマーク本土（グリーンランド・フェロー除く）陸地 500 m 以内。ODbL のため公式データと別レイヤ。公式名簿はアカウントが必要なため OSM で補完");
const OSM_ALT = l3("替代資料：官方來源需申請帳號或 key（本輪不申請），以 OSM 暫代；OSM 只收到有人標註的地點，沒有點不代表沒有設施", "Substitute data: the official source needs an account or key (not applied for this round), so OSM is used; OSM only holds mapped places, and a missing point does not mean no facility", "代替データ：公式ソースはアカウント・キーが必要（今回は申請せず）なので OSM で代用。OSM は登録済みの地点のみで、点がなくても施設がないとは限らない");

const KO_FIELDS: readonly PhField[] = [
  { prop: "ko_name", label: l3("市鎮（kommune）", "Municipality (kommune)", "自治体（kommune）") },
  { prop: "rg_name", label: l3("區（region）", "Region", "地域（region）"), unlessSameAs: "ko_name" },
];
const NEAREST: PhNote = { text: l3("位置落在市鎮界外（海岸、港區），市鎮取最近者", "Feature lies outside municipality polygons (coast or harbour); nearest used", "自治体境界の外（海岸・港湾）にあり、最寄りの自治体を採用"), when: (p) => str(p.ko_method) === "nearest" };
const OFFSHORE: PhNote = { text: l3("海上設施，不歸屬任何市鎮", "Offshore feature, not assigned to a municipality", "海上の施設で、自治体には属さない"), when: (p) => str(p.ko_method) === "outside" };
const OP: PhField = { prop: "operator", label: l3("營運者", "Operator", "運営者") };
const ORIG = (prop: string): PhField => ({ prop, label: l3("類型（原文）", "Type (original)", "種別（原文）") });
const KOMMUNE_SRC: PhField = { prop: "kommune", label: l3("填報市鎮（原文）", "Reporting municipality (original)", "報告自治体（原文）"), unlessSameAs: "ko_name" };

// ═════════════════════════ 行政邊界與人口 ═════════════════════════

const ADMIN_CATS: readonly PhCat[] = [
  idc("country", "#cbd5e1", "國界（z2–8）", "National boundary (z2–8)", "国境（z2–8）", { parts: ["dk-admin-country-line"] }),
  idc("region", "#94a3b8", "區界（region 5，z3–10）", "Region boundary (5, z3–10)", "地域境界（5、z3–10）", { parts: ["dk-admin-region-line"] }),
  idc("kommune", "#64748b", "市鎮界（kommune 98＋Christiansø，z4 起）", "Municipality boundary (98 + Christiansø, from z4)", "自治体境界（98＋クリスチャンソー、z4 以上）", { parts: ["dk-admin-kommune-line", "dk-admin-kommune-fill"] }),
];
export const DK_DENSITY_BREAKS = [50, 100, 200, 500, 2000] as const;
/** 序列色（暗底越亮越密）。 */
const POP_COLORS = ["#3b0f70", "#7b2382", "#b73779", "#e75264", "#f9895f", "#feca8d"] as const;
const POP_CATS: readonly PhCat[] = [
  idc("p0", POP_COLORS[0], "<50 人／km²", "<50 /km²", "<50 人／km²"),
  idc("p1", POP_COLORS[1], "50–99", "50–99", "50–99"),
  idc("p2", POP_COLORS[2], "100–199", "100–199", "100–199"),
  idc("p3", POP_COLORS[3], "200–499", "200–499", "200–499"),
  idc("p4", POP_COLORS[4], "500–1,999", "500–1,999", "500–1,999"),
  idc("p5", POP_COLORS[5], "≥2,000", "≥2,000", "≥2,000"),
  idc("nodata", DK_NOT_COVERED_COLOR, "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）"),
];
const BANDS6 = ["p0", "p1", "p2", "p3", "p4", "p5"] as const;
const PCT = (prop: string, zh: string, en: string, ja: string): PhField => ({ prop, label: l3(zh, en, ja), kind: "num", digits: 1, unit: "%" });

// ═════════════════════════ 交通 ═════════════════════════

const ROAD_CATS: readonly PhCat[] = [
  idc("mainRoad", ORANGE, "主幹道（mainRoad，高速公路等）", "Main road (motorways etc.)", "幹線（mainRoad、高速道路など）"),
  idc("firstClass", AMBER, "一級道路（firstClass）", "First-class road", "1 級道路（firstClass）"),
  idc("secondClass", CYAN, "二級道路（secondClass）", "Second-class road", "2 級道路（secondClass）"),
  idc("thirdClass", GREY, "三級道路（thirdClass）", "Third-class road", "3 級道路（thirdClass）"),
];
const RAIL_CATS: readonly PhCat[] = [
  idc("track", BLUE, "鐵路線", "Railway line", "鉄道線", { parts: ["dk-railways-tracks-line"] }),
  idc("stop", ORANGE, "車站節點（INSPIRE，無站名）", "Station node (INSPIRE, unnamed)", "駅ノード（INSPIRE、駅名なし）", { parts: ["dk-railways-stations-circle"] }),
];
const STATION_CATS: readonly PhCat[] = [
  idc("rail", ORANGE, "火車站（railway=station）", "Railway station", "鉄道駅", { radius: 5 }),
  idc("halt", AMBER, "停靠站（halt）", "Halt", "停留所（halt）"),
  idc("subway", MAGENTA, "地鐵站（Metro）", "Metro station", "地下鉄駅（Metro）"),
  idc("light_rail", CYAN, "輕軌站", "Light rail station", "ライトレール駅"),
];
const AIRPORT_CATS: readonly PhCat[] = [
  idc("aerodrome", CYAN, "機場範圍（代表點）", "Aerodrome (representative point)", "空港（代表点）", { parts: ["dk-airports-aerodromes-circle"], radius: 6 }),
  idc("runway", GREY, "跑道（z8 起）", "Runway (from z8)", "滑走路（z8 以上）", { parts: ["dk-airports-runways-fill"] }),
];
const LEVEL_CROSSING_CATS: readonly PhCat[] = [
  idc("half", AMBER, "半柵欄（1/2 bom）", "Half barrier", "半遮断機（1/2 bom）"),
  idc("full", ORANGE, "全柵欄、長柵欄", "Full or long barrier", "全遮断機・長遮断機"),
  idc("signal", CYAN, "僅號誌（Adv）", "Warning signals only", "警報機のみ（Adv）"),
];

// ═════════════════════════ 能源 ═════════════════════════

const JRC_MAP: Readonly<Record<string, string>> = { "Fossil Hard coal": "coal", "Fossil Gas": "gas", "Fossil Oil": "oil", Waste: "waste" };
const JRC_CATS: readonly PhCat[] = [
  idc("coal", GREY, "燃煤", "Hard coal", "石炭", { radius: 6 }),
  idc("gas", ORANGE, "天然氣", "Natural gas", "天然ガス", { radius: 6 }),
  idc("oil", AMBER, "燃油", "Oil", "石油"),
  idc("waste", GREEN, "廢棄物", "Waste", "廃棄物"),
];
const WIND_PARTS = ["dk-wind-charging-osm-wind-circle"];
const CHARGE_PARTS = ["dk-wind-charging-osm-charging-circle"];

// ═════════════════════════ 海洋 ═════════════════════════

const HAVPLAN_MAP: Readonly<Record<string, string>> = {
  G: "general", N: "nature", S: "shipping", R: "resources", Ao: "aqua", Ah: "aqua", Ak: "aqua", Ev: "energy", Ei: "energy", Ek: "energy", Ec: "energy",
  Eo: "energy", Er: "energy", Ii: "infra", Ir: "infra", Ik: "infra", Ib: "infra", L: "infra", Mk: "nature",
};
const HAVPLAN_CATS: readonly PhCat[] = [
  idc("general", GREY, "一般使用區（G）", "General use zone (G)", "一般利用ゾーン（G）"),
  idc("nature", GREEN, "自然保護、海底考古（N、Mk）", "Nature protection, marine archaeology (N, Mk)", "自然保護・海底考古（N、Mk）"),
  idc("shipping", BLUE, "航道（S）", "Shipping corridors (S)", "航路（S）"),
  idc("resources", AMBER, "砂石開採（R）", "Raw-material extraction (R)", "砂利採取（R）"),
  idc("aqua", TEAL, "養殖（Ao、Ah、Ak）", "Aquaculture (Ao, Ah, Ak)", "養殖（Ao、Ah、Ak）"),
  idc("energy", ORANGE, "能源：再生能源、能源島、電纜、CO₂ 封存、油氣（E*）", "Energy: renewables, energy islands, cables, CO₂ storage, oil and gas (E*)", "エネルギー：再エネ・エネルギー島・ケーブル・CO₂ 貯留・石油ガス（E*）"),
  idc("infra", MAGENTA, "航空淨空、橋隧連絡、填海島（I*、L）", "Aviation, fixed links, reclaimed islands (I*, L)", "航空制限・橋梁トンネル連絡・埋立島（I*、L）"),
];
const MARITIME_CATS: readonly PhCat[] = [
  cat("internal", ["internalwaters"], CYAN, "內水", "Internal waters", "内水"),
  cat("territorial", ["territorialsea"], BLUE, "領海", "Territorial sea", "領海"),
  cat("contiguous", ["contiguouszone"], VIOLET, "鄰接區", "Contiguous zone", "接続水域"),
  cat("eez", ["exclusiveeconomiczone"], TEAL, "專屬經濟區", "Exclusive economic zone", "排他的経済水域"),
  cat("shelf", ["continentalshelf"], GREY, "大陸棚", "Continental shelf", "大陸棚"),
];

// ═════════════════════════ 規格 ═════════════════════════

/** 單一類別的點層（官方名冊或 OSM）共用寫法。 */
const CONST_POINT = (key: DkDataKey, slug: string, layer: string, color: string, count: number, label: L3, extra: Omit<DkLayerSpec, "key" | "file" | "sourceId" | "srcMinzoom" | "srcMaxzoom" | "color" | "count" | "parts" | "cats">): DkLayerSpec => ({
  key, file: `dk_${slug.replace(/-/g, "_")}.pmtiles`, sourceId: `dk-${slug}`, srcMinzoom: 4, srcMaxzoom: 14, color, count,
  parts: [point(`dk-${slug}-circle`, layer, 4, constGetter("all"))],
  cats: [idc("all", color, label.zh, label.en, label.ja)],
  ...extra,
});

export const DK_DATA_SPECS: readonly DkLayerSpec[] = [
  // ───────── 底圖 ─────────
  {
    key: "dkAdminBoundaries", file: "dk_admin_boundaries.pmtiles", sourceId: "dk-admin-boundaries", srcMinzoom: 2, srcMaxzoom: 12, color: "#9ca3af", count: 104,
    parts: [
      line("dk-admin-kommune-line", "kommune", 4, constGetter("kommune"), { lineWidth: { kommune: [0.4, 0.9] } }),
      line("dk-admin-region-line", "region", 3, constGetter("region"), { lineWidth: { region: [1.2, 2] } }),
      line("dk-admin-country-line", "country", 2, constGetter("country"), { lineWidth: { country: [1.6, 2.6] } }),
      // 透明面只當點選範圍
      fill("dk-admin-kommune-fill", "kommune", 4, constGetter("kommune"), { fillOpacity: 0 }),
    ],
    cats: ADMIN_CATS, dashLabel: null,
    title: { props: ["ko_name", "rg_name"], fallback: l3("行政區", "Administrative area", "行政区域") },
    fields: [
      { prop: "ko_code", label: l3("市鎮代碼", "Municipality code", "自治体コード"), kind: "code" },
      { prop: "rg_name", label: l3("區（region）", "Region", "地域（region）"), unlessSameAs: "ko_name" },
      { prop: "population", label: l3("人口（2026 Q4）", "Population (2026 Q4)", "人口（2026 年第 4 四半期）"), kind: "num" },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      { prop: "density_per_km2", label: l3("人口密度", "Density", "人口密度"), kind: "num", digits: 1, unit: l3("人／km²", "people/km²", "人／km²") },
    ],
    legendNotes: [
      l3("INSPIRE 行政區（DAGI 衍生）：5 個 region、98 個 kommune＋Christiansø（國家直轄的小島，不屬任何 kommune）；人口為 Danmarks Statistik 2026 Q4", "INSPIRE administrative units (from DAGI): 5 regions, 98 municipalities plus Christiansø (a state-administered islet outside any municipality); population from Statistics Denmark, 2026 Q4", "INSPIRE 行政区域（DAGI 由来）：5 地域・98 自治体＋クリスチャンソー（国直轄の小島、どの自治体にも属さない）。人口はデンマーク統計局 2026 年第 4 四半期"),
      l3("國家選單的判國框 20 個：德國 Flensburg、瑞典 Malmö、Helsingborg 不會被當成丹麥；國界上極窄的地帶可能不會自動切到丹麥", "Country picker uses 20 boxes: Flensburg (Germany), Malmö and Helsingborg (Sweden) are not treated as Denmark; very thin border strips may not switch automatically", "国の自動判定は 20 枠：フレンスブルク（ドイツ）・マルメ・ヘルシンボリ（スウェーデン）はデンマーク扱いにならない。国境沿いのごく細い帯は自動で切り替わらないことがある"),
      DK_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: `${SDFE} AdministrativeUnits；${DST}`, sourceUrl: SDFE_URL,
    license: SDFE_LIC, fetchedAt: DK_FETCHED_AT, opacity: 0.85, loading: loading("行政邊界", "boundaries", "行政境界"),
  },
  {
    key: "dkPopulation", file: "dk_admin_boundaries.pmtiles", sourceId: "dk-population", srcMinzoom: 2, srcMaxzoom: 12, color: "#f59e0b", count: 99,
    parts: [fill("dk-population-kommune-fill", "kommune", 4, bandGetter("density_per_km2", DK_DENSITY_BREAKS, BANDS6))],
    cats: POP_CATS, legendTitleNote: l3("人口密度（人／km²，市鎮）", "Population density (people per km², municipalities)", "人口密度（km² あたり、自治体）"),
    title: { props: ["ko_name"], fallback: l3("人口密度", "Population density", "人口密度") },
    fields: [
      { prop: "density_per_km2", label: l3("人口密度", "Density", "人口密度"), kind: "num", digits: 1, unit: l3("人／km²", "people/km²", "人／km²") },
      { prop: "population", label: l3("人口（2026 Q4）", "Population (2026 Q4)", "人口（2026 年第 4 四半期）"), kind: "num" },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      PCT("pct_under15", "未滿 15 歲", "Under 15", "15 歳未満"),
      PCT("pct_over65", "65 歲以上", "65 and over", "65 歳以上"),
      { prop: "rg_name", label: l3("區（region）", "Region", "地域（region）"), unlessSameAs: "ko_name" },
    ],
    legendNotes: [
      l3("Danmarks Statistik FOLK1A 2026 Q4 人口÷市鎮面積（陸地，EPSG:25832 計算）：99 單位合計 6,044,001 人，等於全國總數", "Statistics Denmark FOLK1A, 2026 Q4 population ÷ municipal area (land, computed in EPSG:25832): 99 units total 6,044,001, equal to the national total", "デンマーク統計局 FOLK1A 2026 年第 4 四半期の人口÷自治体面積（陸地、EPSG:25832 で計算）：99 単位の合計 6,044,001 人で全国総数と一致"),
    ],
    popupNotes: [], sourceOrg: DST, sourceUrl: "https://www.statbank.dk/FOLK1A",
    license: CCBY4, fetchedAt: DK_FETCHED_AT, opacity: 0.7, loading: loading("人口密度", "population density", "人口密度"),
  },
  // ───────── 交通 ─────────
  {
    key: "dkRoads", file: "dk_roads.pmtiles", sourceId: "dk-roads", srcMinzoom: 4, srcMaxzoom: 12, color: "#ef4614", count: 194_998,
    parts: [line("dk-roads-line", "roads", 4, mapGetter("road_class", { mainRoad: "mainRoad", firstClass: "firstClass", secondClass: "secondClass", thirdClass: "thirdClass" }), { lineWidth: { mainRoad: [1, 2.2], firstClass: [0.8, 1.8], secondClass: [0.6, 1.3], thirdClass: [0.4, 1], other: [0.4, 1] } })],
    cats: ROAD_CATS,
    title: { props: ["road_class"], fallback: l3("道路", "Road", "道路") },
    fields: [{ prop: "road_class", label: l3("功能等級（INSPIRE）", "Functional class (INSPIRE)", "機能等級（INSPIRE）"), kind: "code" }, ...KO_FIELDS],
    legendNotes: [l3("INSPIRE 道路網（GeoDanmark 衍生）功能等級前四級 194,998 段（全國約 249 萬段的 8%）；四級以下地方道路不輸出，INSPIRE 未填路名", "INSPIRE road network (from GeoDanmark), top four functional classes: 194,998 segments (about 8% of 2.49 million); local roads below class 3 are not included, and INSPIRE carries no road names", "INSPIRE 道路網（GeoDanmark 由来）の機能等級上位 4 級 194,998 区間（全国約 249 万区間の 8%）。それ以下の地方道路は含まない。INSPIRE に路線名なし")],
    popupNotes: [NEAREST], sourceOrg: `${SDFE} TN-RO`, sourceUrl: SDFE_URL,
    license: SDFE_LIC, fetchedAt: DK_FETCHED_AT, loading: loading("主要道路", "main roads", "主要道路"),
  },
  {
    key: "dkRailways", file: "dk_railways.pmtiles", sourceId: "dk-railways", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 14_609,
    parts: [
      line("dk-railways-tracks-line", "tracks", 4, constGetter("track"), { lineWidth: { track: [0.8, 1.8] } }),
      point("dk-railways-stations-circle", "stations", 4, constGetter("stop"), { small: true }),
    ],
    cats: RAIL_CATS,
    title: { props: ["form"], fallback: l3("鐵路", "Railway", "鉄道") },
    fields: [...KO_FIELDS],
    legendNotes: [l3("INSPIRE 鐵路網：線段 13,990、車站節點 619（INSPIRE 未填站名，站名看「火車站（OSM 替代）」層）；線段不分客貨、S-tog、地鐵", "INSPIRE railway network: 13,990 links and 619 station nodes (no station names in INSPIRE; see the OSM stations layer for names); links do not distinguish passenger, freight, S-tog or metro", "INSPIRE 鉄道網：線 13,990・駅ノード 619（INSPIRE に駅名なし、駅名は OSM 駅レイヤ参照）。旅客・貨物・S-tog・地下鉄の区別なし")],
    popupNotes: [NEAREST], sourceOrg: `${SDFE} TN-RA`, sourceUrl: SDFE_URL,
    license: SDFE_LIC, fetchedAt: DK_FETCHED_AT, loading: loading("鐵路", "railways", "鉄道"),
  },
  {
    key: "dkRailStationsOsm", file: "dk_rail_stations_osm.pmtiles", sourceId: "dk-rail-stations-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 625,
    parts: [point("dk-rail-stations-osm-circle", "stations", 4, {
      expr: ["case", ["==", ["get", "station"], "subway"], "subway", ["==", ["get", "station"], "light_rail"], "light_rail", ["==", ["get", "railway"], "halt"], "halt", "rail"],
      js: (p) => (str(p.station) === "subway" ? "subway" : str(p.station) === "light_rail" ? "light_rail" : str(p.railway) === "halt" ? "halt" : "rail"),
    })],
    cats: STATION_CATS,
    title: { props: ["name"], fallback: l3("車站", "Station", "駅") },
    fields: [OP, { prop: "network", label: l3("路網", "Network", "路線網") }, ...KO_FIELDS],
    legendNotes: [l3("OSM railway=station／halt 625 處（含哥本哈根地鐵、Aarhus／Odense 輕軌）", "OSM railway=station/halt: 625 (incl. Copenhagen Metro and Aarhus/Odense light rail)", "OSM railway=station／halt 625（コペンハーゲン地下鉄、オーフス・オーデンセのライトレール含む）"), OSM_ALT, OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: DK_FETCHED_AT, loading: loading("火車站", "stations", "駅"),
  },
  {
    key: "dkAirports", file: "dk_airports.pmtiles", sourceId: "dk-airports", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 123,
    parts: [
      fill("dk-airports-runways-fill", "runways", 8, constGetter("runway")),
      point("dk-airports-aerodromes-circle", "aerodromes", 4, constGetter("aerodrome")),
    ],
    cats: AIRPORT_CATS,
    title: { props: ["ko_name"], fallback: l3("機場", "Aerodrome", "空港") },
    fields: [{ prop: "area_m2", label: l3("機場範圍面積", "Aerodrome area", "空港の面積"), kind: "num", unit: "m²" }, ...KO_FIELDS],
    legendNotes: [l3("INSPIRE 航空網：機場範圍 53 處（取代表點）、跑道 70 面；INSPIRE 未填機場名稱，popup 以所在市鎮代稱", "INSPIRE air transport network: 53 aerodrome areas (shown as points) and 70 runways; INSPIRE carries no aerodrome names, so the popup shows the municipality", "INSPIRE 航空網：空港範囲 53（代表点）・滑走路 70。INSPIRE に空港名がないため所在自治体で表示")],
    popupNotes: [], sourceOrg: `${SDFE} TN-A`, sourceUrl: SDFE_URL,
    license: SDFE_LIC, fetchedAt: DK_FETCHED_AT, loading: loading("機場", "aerodromes", "空港"),
  },
  CONST_POINT("dkPorts", "ports", "ports", "#00b6a6", 76, l3("港口（統計代表點）", "Port (statistical point)", "港湾（統計代表点）"), {
    title: { props: ["name"], fallback: l3("港口", "Port", "港湾") },
    fields: [{ prop: "port_id", label: l3("UN/LOCODE", "UN/LOCODE", "UN/LOCODE"), kind: "code" }, ...KO_FIELDS],
    legendNotes: [l3("EMODnet 港口位置（源自 Eurostat 港口名單）：丹麥本土 76 港；點位為統計用代表點，可能離碼頭數百公尺", "EMODnet port locations (from the Eurostat port list): 76 ports in metropolitan Denmark; points are statistical representatives and may be a few hundred metres off the quay", "EMODnet 港湾位置（Eurostat 港湾リスト由来）：本土 76 港。統計用の代表点で、岸壁から数百 m ずれることがある")],
    popupNotes: [NEAREST], sourceOrg: "EMODnet Human Activities — portlocations", sourceUrl: "https://emodnet.ec.europa.eu/en/human-activities",
    license: UNSTATED, fetchedAt: DK_FETCHED_AT, loading: loading("港口", "ports", "港湾"),
  }),
  {
    key: "dkLevelCrossings", file: "dk_level_crossings.pmtiles", sourceId: "dk-level-crossings", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 854,
    parts: [point("dk-level-crossings-circle", "crossings", 4, mapGetter("category", { "1/2 bom": "half", "1/1 bom": "full", Langbom: "full", Adv: "signal" }), { small: true })],
    cats: LEVEL_CROSSING_CATS, otherColor: GREY, otherLabel: l3("其他防護方式", "Other protection", "その他の防護方式"),
    title: { props: ["line_name"], fallback: l3("平交道", "Level crossing", "踏切") },
    fields: [{ prop: "crossing_no", label: l3("平交道編號", "Crossing no.", "踏切番号"), kind: "code" }, ORIG("category"), { prop: "type", label: l3("號誌設備", "Signalling equipment", "信号設備") }, ...KO_FIELDS],
    legendNotes: [l3("Banedanmark 有防護平交道 854 處（半柵欄 490、全柵欄 146、長柵欄 135、僅號誌 45 等）；無防護平交道不在本名冊", "Banedanmark protected level crossings: 854 (half barrier 490, full 146, long barrier 135, signals only 45 and others); unprotected crossings are not in this register", "Banedanmark の防護付き踏切 854（半遮断 490・全遮断 146・長遮断 135・警報機のみ 45 など）。防護なし踏切は名簿にない")],
    popupNotes: [], sourceOrg: BANE, sourceUrl: BANE_URL,
    license: UNSTATED, fetchedAt: DK_FETCHED_AT, loading: loading("平交道", "level crossings", "踏切"),
  },
  CONST_POINT("dkRailStructures", "rail-structures", "structures", "#978fff", 2476, l3("鐵路橋梁、隧道（代表點）", "Railway bridge or tunnel (point)", "鉄道橋・トンネル（代表点）"), {
    title: { props: ["name", "line_name"], fallback: l3("鐵路構造物", "Railway structure", "鉄道構造物") },
    fields: [{ prop: "line_name", label: l3("路段", "Line section", "区間") }, { prop: "bridge_no", label: l3("構造物編號", "Structure no.", "構造物番号"), kind: "code" }, { prop: "length_m", label: l3("長度", "Length", "長さ"), unit: "m" }, { prop: "kind", label: l3("構造物類型代碼", "Structure type code", "構造物種別コード"), kind: "code" }, ...KO_FIELDS],
    legendNotes: [l3("Banedanmark 橋梁與隧道 2,476 處（含跨越鐵路的公路橋、涵洞）；類型代碼對照表未公開，只列原碼", "Banedanmark bridges and tunnels: 2,476 (incl. road bridges over the railway and culverts); the type code list is not published, so raw codes are shown", "Banedanmark の橋梁・トンネル 2,476（鉄道をまたぐ道路橋・カルバート含む）。種別コード表は非公開のため原コードを表示")],
    popupNotes: [NEAREST], sourceOrg: BANE, sourceUrl: BANE_URL,
    license: UNSTATED, fetchedAt: DK_FETCHED_AT, loading: loading("鐵路橋隧", "railway structures", "鉄道橋・トンネル"),
  }),
  // ───────── 教育、醫療 ─────────
  {
    key: "dkSchools", file: "dk_schools.pmtiles", sourceId: "dk-schools", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 3542,
    parts: [point("dk-schools-circle", "schools", 4, mapGetter("levels", { "1": "primary", "2": "lower_sec", "3": "upper_sec" }))],
    cats: [
      idc("primary", AMBER, "初等（ISCED 1，folkeskole 低年級）", "Primary (ISCED 1)", "初等（ISCED 1）"),
      idc("lower_sec", ORANGE, "前期中等（ISCED 2）", "Lower secondary (ISCED 2)", "前期中等（ISCED 2）"),
      idc("upper_sec", MAGENTA, "後期中等以上（ISCED 3+，gymnasium 等）", "Upper secondary and above (ISCED 3+)", "後期中等以上（ISCED 3+）", { radius: 5 }),
    ],
    otherColor: GREY, otherLabel: l3("層級未填", "Level not recorded", "段階未記入"),
    title: { props: ["name"], fallback: l3("學校", "School", "学校") },
    fields: [{ prop: "public", label: l3("公私立", "Public or private", "公立・私立"), map: { PUBLIC: l3("公立", "Public", "公立"), PRIVATE: l3("私立（含 friskole）", "Private (incl. friskole)", "私立（friskole 含む）") } }, { prop: "city", label: l3("郵政城市", "Postal town", "郵便上の市町") }, ...KO_FIELDS],
    legendNotes: [l3("Eurostat GISCO 教育機構 2023（源自丹麥官方名冊）：3,542 所（初等 2,638、前期中等 570、後期中等以上 241；公立 2,673、私立 869）；電話、地址不輸出", "Eurostat GISCO education 2023 (from the Danish official register): 3,542 institutions (primary 2,638, lower secondary 570, upper secondary and above 241; public 2,673, private 869); phone and address not published", "Eurostat GISCO 教育機関 2023（デンマーク公式名簿由来）：3,542（初等 2,638・前期中等 570・後期中等以上 241。公立 2,673・私立 869）。電話・住所は出力しない")],
    popupNotes: [NEAREST], sourceOrg: "Eurostat GISCO — education 2023（v2026-10）", sourceUrl: "https://ec.europa.eu/eurostat/web/gisco/geodata/basic-services",
    license: l3("© EuroGeographics／GISCO（出處標註後可再利用）", "© EuroGeographics/GISCO (reuse with attribution)", "© EuroGeographics／GISCO（出典表示で再利用可）"), fetchedAt: DK_FETCHED_AT, loading: loading("學校", "schools", "学校"),
  },
  CONST_POINT("dkHealthFacilities", "health-facilities", "hospitals", "#ef4614", 61, l3("醫院", "Hospital", "病院"), {
    title: { props: ["name"], fallback: l3("醫院", "Hospital", "病院") },
    fields: [{ prop: "city", label: l3("郵政城市", "Postal town", "郵便上の市町") }, ...KO_FIELDS],
    legendNotes: [l3("Eurostat GISCO 醫療機構 2020：丹麥醫院 61 所（只有醫院，無診所、藥局；床數、急診欄全空不輸出）", "Eurostat GISCO healthcare 2020: 61 hospitals in Denmark (hospitals only, no clinics or pharmacies; bed and emergency fields are empty and not published)", "Eurostat GISCO 医療機関 2020：デンマークの病院 61（病院のみ、診療所・薬局なし。病床・救急欄は空のため出力しない）")],
    popupNotes: [NEAREST], sourceOrg: "Eurostat GISCO — healthcare 2020（v2026-10）", sourceUrl: "https://ec.europa.eu/eurostat/web/gisco/geodata/basic-services",
    license: l3("© EuroGeographics／GISCO（出處標註後可再利用）", "© EuroGeographics/GISCO (reuse with attribution)", "© EuroGeographics／GISCO（出典表示で再利用可）"), fetchedAt: DK_FETCHED_AT, loading: loading("醫院", "hospitals", "病院"),
  }),
  // ───────── 能源 ─────────
  {
    key: "dkSubstations", file: "dk_substations.pmtiles", sourceId: "dk-substations", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 298,
    parts: [point("dk-substations-circle", "stations", 4, mapGetter("voltage_kv", { "150": "150", "132": "132" }))],
    cats: [idc("150", MAGENTA, "150 kV（日德蘭、菲英）", "150 kV (Jutland, Funen)", "150 kV（ユトランド・フュン）"), idc("132", VIOLET, "132 kV（西蘭、Bornholm）", "132 kV (Zealand, Bornholm)", "132 kV（シェラン・ボーンホルム）")],
    title: { props: ["name"], fallback: l3("變電站", "Substation", "変電所") },
    fields: [
      { prop: "code", label: l3("站碼", "Station code", "変電所コード"), kind: "code" },
      { prop: "cap_production_mw", label: l3("可併網發電容量", "Available production capacity", "接続可能な発電容量"), kind: "num", digits: 0, unit: "MW" },
      { prop: "grid_precondition", label: l3("前提", "Grid assumption", "前提"), map: { existing_grid: l3("現有電網", "Existing grid", "既存系統"), reinforced_grid: l3("電網補強後", "After reinforcement", "系統増強後") } },
      ...KO_FIELDS,
    ],
    legendNotes: [l3("Energinet 可併網容量圖最新一期：298 列（160 個 150 kV、138 個 132 kV；同站可能有「現有」與「補強後」兩列）", "Energinet grid capacity map, latest edition: 298 rows (160 at 150 kV, 138 at 132 kV; a station may appear twice, for the existing and reinforced grid)", "Energinet 接続可能容量マップ最新版：298 行（150 kV 160・132 kV 138。同じ変電所が「既存」「増強後」の 2 行になることがある）")],
    popupNotes: [], sourceOrg: "Energinet — Energi Data Service（GridCapacityMapTSO）", sourceUrl: "https://www.energidataservice.dk/",
    license: CCBY4, fetchedAt: DK_FETCHED_AT, loading: loading("變電站", "substations", "変電所"),
  },
  {
    key: "dkPowerPlantsJrc", file: "dk_power_plants_jrc.pmtiles", sourceId: "dk-power-plants-jrc", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 16,
    parts: [point("dk-power-plants-jrc-circle", "units", 4, mapGetter("fuel", JRC_MAP))],
    cats: JRC_CATS,
    title: { props: ["name", "unit"], fallback: l3("發電機組", "Generating unit", "発電ユニット") },
    fields: [
      { prop: "unit", label: l3("機組", "Unit", "ユニット") },
      { prop: "capacity_mw", label: l3("裝置容量", "Capacity", "設備容量"), kind: "num", digits: 0, unit: "MW" },
      { prop: "year_commissioned", label: l3("商轉年", "Commissioned", "運転開始年"), kind: "code" },
      { prop: "status", label: l3("狀態（2019）", "Status (2019)", "状態（2019）"), map: { COMMISSIONED: l3("運轉中", "Operating", "運転中"), DECOMMISSIONED: l3("已除役", "Decommissioned", "廃止") } },
      ...KO_FIELDS,
    ],
    legendNotes: [l3("JRC 歐洲電廠開放資料庫 2019：丹麥大型火力機組 16 個（燃煤 10、天然氣 3、燃油 2、廢棄物 1）；風機、太陽能與小型熱電廠不在此庫，風機看 OSM 層", "JRC Open Power Plants Database 2019: 16 large thermal units in Denmark (coal 10, gas 3, oil 2, waste 1); wind, solar and small CHP plants are not included — see the OSM wind layer", "JRC 欧州発電所オープン DB 2019：デンマークの大型火力 16 ユニット（石炭 10・ガス 3・石油 2・廃棄物 1）。風力・太陽光・小型熱電併給は含まず、風力は OSM レイヤ参照")],
    popupNotes: [], sourceOrg: "European Commission JRC — JRC-PPDB-OPEN v1.0", sourceUrl: "https://data.jrc.ec.europa.eu/dataset/9810feeb-f062-49cd-8e76-8d8cfd488a05",
    license: CCBY4, fetchedAt: DK_FETCHED_AT, loading: loading("大型電廠", "power plants", "発電所"),
  },
  {
    key: "dkOilGas", file: "dk_oil_gas.pmtiles", sourceId: "dk-oil-gas", srcMinzoom: 4, srcMaxzoom: 12, color: "#ffa41b", count: 94,
    parts: [
      fill("dk-oil-gas-fields-fill", "fields", 4, constGetter("field")),
      line("dk-oil-gas-pipelines-line", "pipelines", 4, mapGetter("content", { Gas: "gas", Oil: "oil", "Multi-phase": "multi" }), { lineWidth: { gas: [1, 2], oil: [1, 2], multi: [0.8, 1.6], other: [0.8, 1.6] } }),
    ],
    cats: [
      idc("field", AMBER, "油氣田範圍", "Oil or gas field", "油ガス田", { parts: ["dk-oil-gas-fields-fill"] }),
      idc("gas", ORANGE, "輸氣管", "Gas pipeline", "ガスパイプライン", { parts: ["dk-oil-gas-pipelines-line"] }),
      idc("oil", MAGENTA, "輸油管", "Oil pipeline", "石油パイプライン", { parts: ["dk-oil-gas-pipelines-line"] }),
      idc("multi", CYAN, "多相流管線", "Multi-phase pipeline", "多相流パイプライン", { parts: ["dk-oil-gas-pipelines-line"] }),
    ],
    title: { props: ["name", "field_part"], fallback: l3("油氣設施", "Oil and gas", "石油ガス") },
    fields: [{ prop: "field_part", label: l3("油氣田區塊", "Field part", "油ガス田区画") }, { prop: "content", label: l3("輸送物", "Content", "輸送物") }],
    legendNotes: [l3("GEUS：北海丹麥區油氣田 38 面、海底管線 56 條（簡化線）；陸上天然氣輸配網沒有開放幾何，未涵蓋", "GEUS: 38 oil and gas fields and 56 subsea pipelines (simplified) in the Danish North Sea; the onshore gas grid has no open geometry and is not covered", "GEUS：北海デンマーク区域の油ガス田 38 面・海底パイプライン 56（簡略線）。陸上ガス網はオープンな形状がなく未収録")],
    popupNotes: [OFFSHORE], sourceOrg: GEUS, sourceUrl: GEUS_URL,
    license: CCBY4, fetchedAt: DK_FETCHED_AT, opacity: 0.6, loading: loading("油氣田與管線", "oil and gas", "石油ガス"),
  },
  {
    key: "dkHeatPlan", file: "dk_heat_plan.pmtiles", sourceId: "dk-heat-plan", srcMinzoom: 4, srcMaxzoom: 13, color: "#ef4614", count: 1350,
    parts: [fill("dk-heat-plan-fill", "areas", 4, mapGetter("heat_type", { Fjernvarme: "district", "Individuel varmeforsyning": "individual" }))],
    cats: [idc("district", ORANGE, "區域供熱（fjernvarme）", "District heating (fjernvarme)", "地域熱供給（fjernvarme）"), idc("individual", CYAN, "個別供熱（熱泵等）", "Individual heating (heat pumps etc.)", "個別暖房（ヒートポンプ等）")],
    title: { props: ["area_name"], fallback: l3("供熱規劃區", "Heat planning area", "熱供給計画区域") },
    fields: [{ prop: "plan", label: l3("規劃名稱", "Plan", "計画名") }, { prop: "conv_year", label: l3("轉換起始年（0＝未填）", "Conversion start year (0 = not set)", "転換開始年（0＝未記入）"), kind: "code" }, KOMMUNE_SRC, ...KO_FIELDS],
    legendNotes: [l3("Plandata.dk 已通過的供熱規劃區 1,350 面（區域供熱 635、個別供熱 715），只有 83 個市鎮填報；沒有面的地方是未填報，不是沒有供熱", "Plandata.dk adopted heat planning areas: 1,350 polygons (district heating 635, individual 715) reported by 83 municipalities; blank areas were not reported, not unheated", "Plandata.dk の採択済み熱供給計画区域 1,350（地域熱供給 635・個別 715）、報告は 83 自治体のみ。面がない所は未報告で、熱供給がないわけではない")],
    popupNotes: [], sourceOrg: `${PDK} — varmeplansområde`, sourceUrl: PDK_URL,
    license: UNSTATED, fetchedAt: DK_FETCHED_AT, opacity: 0.55, loading: loading("供熱規劃", "heat planning", "熱供給計画"),
  },
  // ───────── 都市與土地 ─────────
  {
    key: "dkZoning", file: "dk_zoning.pmtiles", sourceId: "dk-zoning", srcMinzoom: 4, srcMaxzoom: 13, color: "#ffa41b", count: 6295,
    parts: [
      fill("dk-zoning-fill", "zones", 4, mapGetter("zonestatus", { Byzone: "byzone", "Sommerhusområde": "summer" }), { lowZoomHalo: { maxzoom: 8 }, fillOpacity: 0.4 }),
      line("dk-zoning-line", "zones", 9, mapGetter("zonestatus", { Byzone: "byzone", "Sommerhusområde": "summer" }), { lineWidth: { byzone: [0.6, 1.4], summer: [0.6, 1.4] } }),
    ],
    cats: [idc("byzone", AMBER, "城市區（Byzone）", "Urban zone (Byzone)", "都市区域（Byzone）"), idc("summer", TEAL, "避暑別墅區（Sommerhusområde）", "Summer-house area", "サマーハウス地区")],
    title: { props: ["kommune"], fallback: l3("土地分區", "Planning zone", "土地区分") },
    fields: [{ prop: "zonestatus", label: l3("分區（原文）", "Zone (original)", "区分（原文）") }, ...KO_FIELDS],
    legendNotes: [l3("Plandata.dk 分區圖：城市區 5,347 面、避暑別墅區 948 面；沒有面的地方是鄉村區（Landzone），開發受限", "Plandata.dk zone map: 5,347 urban-zone and 948 summer-house polygons; everywhere else is rural zone (Landzone), where development is restricted", "Plandata.dk 区分図：都市区域 5,347・サマーハウス地区 948。それ以外は農村区域（Landzone）で開発が制限される")],
    popupNotes: [], sourceOrg: `${PDK} — zonekort`, sourceUrl: PDK_URL,
    license: UNSTATED, fetchedAt: DK_FETCHED_AT, opacity: 0.6, loading: loading("土地分區", "planning zones", "土地区分"),
  },
  {
    key: "dkIndustrialZones", file: "dk_industrial_zones.pmtiles", sourceId: "dk-industrial-zones", srcMinzoom: 4, srcMaxzoom: 13, color: "#d749c7", count: 685,
    parts: [fill("dk-industrial-zones-fill", "zones", 4, constGetter("zone"), { lowZoomHalo: { maxzoom: 9 } })],
    cats: one("zone", MAGENTA, "生產業用地（已通過）", "Production business area (adopted)", "生産業用地（採択済み）"),
    title: { props: ["ko_name"], fallback: l3("生產業用地", "Production business area", "生産業用地") },
    fields: [...KO_FIELDS],
    legendNotes: [l3("Plandata.dk 市鎮計畫指定的生產業用地（重工業、物流等，需與住宅保持距離）685 面，65 個市鎮有填報", "Plandata.dk production business areas designated in municipal plans (heavy industry, logistics etc., kept away from housing): 685 polygons from 65 municipalities", "Plandata.dk 自治体計画で指定された生産業用地（重工業・物流など、住宅と距離を置く）685 面、65 自治体が報告")],
    popupNotes: [NEAREST], sourceOrg: `${PDK} — produktionserhvervsområde`, sourceUrl: PDK_URL,
    license: UNSTATED, fetchedAt: DK_FETCHED_AT, opacity: 0.6, loading: loading("生產業用地", "industrial areas", "生産業用地"),
  },
  // ───────── 水資源 ─────────
  {
    key: "dkWastewaterPlants", file: "dk_wastewater_plants.pmtiles", sourceId: "dk-wastewater-plants", srcMinzoom: 4, srcMaxzoom: 14, color: "#00b6a6", count: 1699,
    parts: [point("dk-wastewater-plants-circle", "plants", 4, bandGetter("capacity_pe", [30, 2000, 30000], ["xs", "s", "m", "l"]), { small: true })],
    cats: [
      idc("l", ORANGE, "≥30,000 人當量", "≥30,000 PE", "3 万人当量以上", { radius: 6 }),
      idc("m", AMBER, "2,000–29,999 人當量", "2,000–29,999 PE", "2,000–29,999 人当量"),
      idc("s", TEAL, "30–1,999 人當量", "30–1,999 PE", "30–1,999 人当量"),
      idc("xs", GREY, "<30 人當量（小型設施）", "<30 PE (small units)", "30 人当量未満（小規模）"),
      idc("nodata", DK_NOT_COVERED_COLOR, "容量未填", "Capacity not recorded", "容量未記入"),
    ],
    title: { props: ["name"], fallback: l3("污水處理設施", "Wastewater plant", "下水処理施設") },
    fields: [{ prop: "capacity_pe", label: l3("設計容量", "Design capacity", "設計容量"), kind: "num", digits: 0, unit: l3("人當量", "PE", "人当量") }, { prop: "treatment", label: l3("處理方式代碼", "Treatment code", "処理方式コード"), kind: "code" }, { prop: "discharge_type", label: l3("設施類型（原文）", "Facility type (original)", "施設種別（原文）") }, { prop: "authority", label: l3("主管機關", "Authority", "所管") }, ...KO_FIELDS],
    legendNotes: [l3("Miljøportal PULS 現役污水處理與排放設施 1,699 處（含大量小型設施與溢流口）；依設計人當量分級，所有者欄（可能是私人）不輸出", "Miljøportal PULS active wastewater treatment and discharge facilities: 1,699 (many small units and overflows); classed by design population equivalent; the owner field (possibly private persons) is not published", "Miljøportal PULS の稼働中の下水処理・排水施設 1,699（小規模施設・越流口を多く含む）。設計人当量で区分、所有者欄（個人の可能性）は出力しない")],
    popupNotes: [NEAREST], sourceOrg: `${MILJO} — PULS Renseanlæg`, sourceUrl: MILJO_URL,
    license: CC0, fetchedAt: DK_FETCHED_AT, loading: loading("污水處理設施", "wastewater plants", "下水処理施設"),
  },
  {
    key: "dkRivers", file: "dk_rivers.pmtiles", sourceId: "dk-rivers", srcMinzoom: 4, srcMaxzoom: 12, color: "#2d82ff", count: 82_148,
    parts: [line("dk-rivers-line", "rivers", 4, constGetter("river"), { lineWidth: { river: [0.5, 1.2] } })],
    cats: one("river", BLUE, "§3 受保護河川、溪流", "Protected watercourse (§3)", "§3 保護河川・水路"),
    title: { props: ["ko_name"], fallback: l3("受保護河川", "Protected watercourse", "保護河川") },
    fields: [...KO_FIELDS],
    legendNotes: [l3("Miljøportal 自然保護法 §3 指定保護的河川與溪流 82,148 段；不是完整水系，來源無河名", "Miljøportal watercourses protected under §3 of the Nature Protection Act: 82,148 segments; not the full network, and the source has no river names", "Miljøportal 自然保護法 §3 で保護された河川・水路 82,148 区間。全水系ではなく、河川名なし")],
    popupNotes: [], sourceOrg: `${MILJO} — beskyttede vandløb`, sourceUrl: MILJO_URL,
    license: CC0, fetchedAt: DK_FETCHED_AT, loading: loading("受保護河川", "protected watercourses", "保護河川"),
  },
  {
    key: "dkBnbo", file: "dk_bnbo.pmtiles", sourceId: "dk-bnbo", srcMinzoom: 4, srcMaxzoom: 13, color: "#00daff", count: 5413,
    parts: [fill("dk-bnbo-fill", "areas", 4, mapGetter("status", { "Indsats gennemført": "done", "Ingen erhvervsmæssig anvendelse af pesticider": "none_needed", "Gennemgået, indsats ikke nødvendig": "none_needed", "Gennemgået, indsats nødvendig": "needed", "Ikke gennemgået (default værdi)": "pending" }), { lowZoomHalo: { maxzoom: 9 } })],
    cats: [
      idc("done", GREEN, "保護措施已完成", "Protection measures completed", "保護措置完了"),
      idc("none_needed", TEAL, "審查後不需措施、無農藥使用", "Reviewed, no measures needed / no commercial pesticide use", "審査済み・措置不要／農薬使用なし"),
      idc("needed", ORANGE, "審查後需要措施", "Reviewed, measures needed", "審査済み・措置必要"),
      idc("pending", AMBER, "尚未審查", "Not yet reviewed", "未審査"),
    ],
    otherColor: GREY, otherLabel: l3("其他（已廢止的自願協議等）", "Other (withdrawn voluntary agreements etc.)", "その他（廃止された自主協定など）"),
    title: { props: ["ko_name"], fallback: l3("水井近距保護區", "Wellhead protection area", "井戸近接保護区域") },
    fields: [ORIG("status"), ...KO_FIELDS],
    legendNotes: [l3("Miljøportal 水井近距保護區（BNBO）5,413 面與農藥風險處理進度；座標精度約 10 m（來源 WFS 只給 4 位小數）", "Miljøportal wellhead protection areas (BNBO): 5,413 polygons with pesticide-risk action status; positional precision about 10 m (the source WFS returns 4 decimals)", "Miljøportal 井戸近接保護区域（BNBO）5,413 面と農薬リスク対策の進捗。位置精度は約 10 m（WFS が小数 4 桁）")],
    popupNotes: [], sourceOrg: `${MILJO} — status BNBO`, sourceUrl: MILJO_URL,
    license: UNSTATED, fetchedAt: DK_FETCHED_AT, opacity: 0.6, loading: loading("水井保護區", "wellhead protection", "井戸保護区域"),
  },
  {
    key: "dkWaterSupplyAreas", file: "dk_water_supply_areas.pmtiles", sourceId: "dk-water-supply-areas", srcMinzoom: 4, srcMaxzoom: 13, color: "#2d82ff", count: 7413,
    parts: [fill("dk-water-supply-areas-fill", "areas", 4, mapGetter("status", { aktiv: "active", inaktiv: "inactive" }))],
    cats: [idc("active", BLUE, "現役供水區", "Active supply area", "稼働中の給水区域"), idc("inactive", GREY, "停用供水區", "Inactive supply area", "停止した給水区域")],
    defaultCats: ["active"],
    title: { props: ["name"], fallback: l3("供水區", "Water supply area", "給水区域") },
    fields: [{ prop: "company_type", label: l3("水廠類型代碼（Jupiter）", "Waterworks type code (Jupiter)", "水道事業種別コード（Jupiter）"), kind: "code" }, { prop: "start_year", label: l3("起始年", "Start year", "開始年"), kind: "code" }, KOMMUNE_SRC, ...KO_FIELDS],
    legendNotes: [l3("GEUS Jupiter 供水區 7,413 面（現役 3,469、停用 3,944，預設只顯示現役）；類型代碼只列原碼", "GEUS Jupiter water supply areas: 7,413 polygons (active 3,469, inactive 3,944; only active shown by default); type codes are shown raw", "GEUS Jupiter 給水区域 7,413 面（稼働 3,469・停止 3,944、既定は稼働のみ）。種別コードは原コード表示")],
    popupNotes: [NEAREST], sourceOrg: `${GEUS} — Jupiter vandforsyningsområder`, sourceUrl: GEUS_URL,
    license: CCBY4, fetchedAt: DK_FETCHED_AT, opacity: 0.5, loading: loading("供水區", "water supply areas", "給水区域"),
  },
  {
    key: "dkBathingWaters", file: "dk_bathing_waters.pmtiles", sourceId: "dk-bathing-waters", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 1039,
    parts: [point("dk-bathing-waters-circle", "sites", 4, mapGetter("classification", { "Udmærket badevandskvalitet": "excellent", "God badevandskvalitet": "good", "Tilfredsstillende badevandskvalitet": "sufficient", "Ringe badevandskvalitet": "poor" }, "unclassified"))],
    cats: [
      idc("excellent", BLUE, "優良（Udmærket）", "Excellent", "優良"),
      idc("good", CYAN, "良好（God）", "Good", "良好"),
      idc("sufficient", AMBER, "合格（Tilfredsstillende）", "Sufficient", "適合"),
      idc("poor", ORANGE, "不良（Ringe）", "Poor", "不良", { radius: 6 }),
      idc("unclassified", GREY, "尚無分級", "Not classified", "未分類"),
    ],
    title: { props: ["name"], fallback: l3("浴場", "Bathing water", "水浴場") },
    fields: [{ prop: "water_type", label: l3("水域", "Water type", "水域"), map: { Marin: l3("海水", "Sea", "海水"), Ferskvand: l3("淡水", "Fresh water", "淡水") } }, { prop: "blue_flag", label: l3("藍旗", "Blue Flag", "ブルーフラッグ"), map: { yes: l3("是", "Yes", "はい") } }, { prop: "latest_sample", label: l3("最近採樣", "Latest sample", "最新採水") }, ...KO_FIELDS],
    legendNotes: [l3("Miljøportal 歐盟浴場 1,039 處（海水 916、淡水 123；優良 960、良好 52、不良 2）；已關閉的不列", "Miljøportal EU bathing waters: 1,039 (sea 916, fresh 123; excellent 960, good 52, poor 2); closed sites excluded", "Miljøportal EU 水浴場 1,039（海水 916・淡水 123。優良 960・良好 52・不良 2）。閉鎖済みは除く")],
    popupNotes: [NEAREST], sourceOrg: `${MILJO} — PULS Badevand`, sourceUrl: MILJO_URL,
    license: CC0, fetchedAt: DK_FETCHED_AT, loading: loading("浴場", "bathing waters", "水浴場"),
  },
  // ───────── 自然保育 ─────────
  {
    key: "dkProtectedAreas", file: "dk_protected_areas.pmtiles", sourceId: "dk-protected-areas", srcMinzoom: 4, srcMaxzoom: 13, color: "#0c9743", count: 4261,
    parts: [
      fill("dk-protected-areas-fredede-fill", "fredede", 4, mapGetter("kind", { Arealfredning: "area", Kirkefredning: "church" }), { lowZoomHalo: { maxzoom: 9 } }),
      fill("dk-protected-areas-reserves-fill", "reserves", 4, constGetter("reserve")),
    ],
    cats: [
      idc("area", GREEN, "保護地（Arealfredning）", "Protected area (Arealfredning)", "保護地（Arealfredning）", { parts: ["dk-protected-areas-fredede-fill"] }),
      idc("church", VIOLET, "教堂周邊保護（Kirkefredning）", "Church surroundings protection", "教会周辺の保護", { parts: ["dk-protected-areas-fredede-fill"] }),
      idc("reserve", TEAL, "自然與野生動物保留區", "Nature and wildlife reserve", "自然・野生生物保護区", { parts: ["dk-protected-areas-reserves-fill"] }),
    ],
    title: { props: ["name"], fallback: l3("保護地", "Protected area", "保護地") },
    fields: [ORIG("kind"), { prop: "reg_nr", label: l3("登記號", "Register no.", "登録番号"), kind: "code" }, ...KO_FIELDS],
    legendNotes: [l3("Miljøportal 依自然保護法保護的土地 4,167 面（Arealfredning 2,393、教堂周邊 1,774）與自然、野生動物保留區 94 處", "Miljøportal land protected under the Nature Protection Act: 4,167 polygons (area protection 2,393, church surroundings 1,774), plus 94 nature and wildlife reserves", "Miljøportal 自然保護法による保護地 4,167 面（面的保護 2,393・教会周辺 1,774）と自然・野生生物保護区 94")],
    popupNotes: [], sourceOrg: `${MILJO} — fredede områder、natur- og vildtreservater`, sourceUrl: MILJO_URL,
    license: CC0, fetchedAt: DK_FETCHED_AT, opacity: 0.55, loading: loading("保護地", "protected areas", "保護地"),
  },
  {
    key: "dkNatura2000", file: "dk_natura2000.pmtiles", sourceId: "dk-natura2000", srcMinzoom: 4, srcMaxzoom: 12, color: "#0c9743", count: 422,
    parts: [
      fill("dk-natura2000-sac-fill", "sac", 4, constGetter("sac")),
      fill("dk-natura2000-spa-fill", "spa", 4, constGetter("spa")),
      fill("dk-natura2000-ramsar-fill", "ramsar", 4, constGetter("ramsar")),
    ],
    cats: [
      idc("sac", GREEN, "棲地保護區（SAC，269）", "Habitat site (SAC, 269)", "生息地保護区（SAC、269）", { parts: ["dk-natura2000-sac-fill"] }),
      idc("spa", AMBER, "鳥類保護區（SPA，125）", "Bird protection area (SPA, 125)", "鳥類保護区（SPA、125）", { parts: ["dk-natura2000-spa-fill"] }),
      idc("ramsar", CYAN, "Ramsar 濕地（28）", "Ramsar wetland (28)", "ラムサール湿地（28）", { parts: ["dk-natura2000-ramsar-fill"] }),
    ],
    title: { props: ["name"], fallback: l3("Natura 2000", "Natura 2000", "Natura 2000") },
    fields: [{ prop: "site_id", label: l3("區域代碼", "Site code", "サイトコード"), kind: "code" }, ...KO_FIELDS],
    legendNotes: [l3("Miljøportal：Natura 2000 棲地保護區 269、鳥類保護區 125、Ramsar 濕地 28，三類常重疊；含海域部分", "Miljøportal: Natura 2000 habitat sites 269, bird protection areas 125, Ramsar wetlands 28; the three often overlap and include marine parts", "Miljøportal：Natura 2000 生息地 269・鳥類 125・ラムサール 28。3 種はよく重なり、海域を含む")],
    popupNotes: [], sourceOrg: `${MILJO} — habitat-、fuglebeskyttelses-、Ramsarområder`, sourceUrl: MILJO_URL,
    license: CC0, fetchedAt: DK_FETCHED_AT, opacity: 0.45, loading: loading("Natura 2000", "Natura 2000", "Natura 2000"),
  },
  {
    key: "dkAfforestation", file: "dk_afforestation.pmtiles", sourceId: "dk-afforestation", srcMinzoom: 4, srcMaxzoom: 13, color: "#0c9743", count: 8094,
    parts: [fill("dk-afforestation-fill", "areas", 4, constGetter("area"), { lowZoomHalo: { maxzoom: 8 } })],
    cats: one("area", GREEN, "造林希望區（skovrejsning ønsket）", "Afforestation area", "植林希望区域"),
    title: { props: ["ko_name"], fallback: l3("造林區", "Afforestation area", "植林区域") },
    fields: [{ prop: "plan", label: l3("市鎮計畫", "Municipal plan", "自治体計画") }, KOMMUNE_SRC, ...KO_FIELDS],
    legendNotes: [l3("Plandata.dk 市鎮計畫指定的造林區 8,094 面（92 個市鎮填報）；是規劃意向，不是已造林", "Plandata.dk afforestation areas designated in municipal plans: 8,094 polygons (92 municipalities); planning intent, not existing forest", "Plandata.dk 自治体計画の植林区域 8,094 面（92 自治体）。計画上の意向で、既存の森林ではない")],
    popupNotes: [], sourceOrg: `${PDK} — skovrejsningsområde`, sourceUrl: PDK_URL,
    license: UNSTATED, fetchedAt: DK_FETCHED_AT, opacity: 0.55, loading: loading("造林區", "afforestation areas", "植林区域"),
  },
  // ───────── 海洋 ─────────
  {
    key: "dkMarinePlan", file: "dk_marine_plan.pmtiles", sourceId: "dk-marine-plan", srcMinzoom: 4, srcMaxzoom: 12, color: "#2d82ff", count: 1_008,
    parts: [fill("dk-marine-plan-fill", "zones", 4, mapGetter("zone_type", HAVPLAN_MAP, "general"))],
    cats: HAVPLAN_CATS,
    title: { props: ["zone_title", "zone"], fallback: l3("海洋規劃分區", "Marine plan zone", "海洋計画区域") },
    fields: [{ prop: "zone", label: l3("分區代碼", "Zone code", "区域コード"), kind: "code" }, { prop: "zone_title", label: l3("分區（官方英文）", "Zone (official English)", "区域（公式英語）") }],
    legendNotes: [l3("Danmarks Havplan 2024：1,008 個分區，依用途分 7 類；海域層不以陸地裁切", "Danish Maritime Spatial Plan 2024: 1,008 zones in 7 use groups; marine layer is not clipped to land", "デンマーク海洋空間計画 2024：1,008 区域、用途 7 区分。海域レイヤは陸地で切らない")],
    popupNotes: [OFFSHORE], sourceOrg: "Søfartsstyrelsen — Danmarks Havplan", sourceUrl: "https://havplan.dk/",
    license: CCBY4, fetchedAt: DK_FETCHED_AT, opacity: 0.45, loading: loading("海洋空間規劃", "marine spatial plan", "海洋空間計画"),
  },
  {
    key: "dkMaritimeZones", file: "dk_maritime_zones.pmtiles", sourceId: "dk-maritime-zones", srcMinzoom: 3, srcMaxzoom: 10, color: "#2d82ff", count: 31,
    parts: [fill("dk-maritime-zones-fill", "zones", 3, mapGetter("zonetype", { internalwaters: "internal", territorialsea: "territorial", contiguouszone: "contiguous", exclusiveeconomiczone: "eez", continentalshelf: "shelf" }))],
    cats: MARITIME_CATS.map((c) => ({ ...c, values: [c.id] })),
    title: { props: ["zonetype"], fallback: l3("海域", "Maritime zone", "海域") },
    fields: [{ prop: "zonetype", label: l3("海域類型", "Zone type", "海域種別"), kind: "code" }],
    legendNotes: [l3("INSPIRE 海域單元（2020 版）：丹麥本土周邊內水、領海、鄰接區、專屬經濟區與大陸棚 31 面；格陵蘭、法羅不含", "INSPIRE maritime units (2020): internal waters, territorial sea, contiguous zone, EEZ and continental shelf around metropolitan Denmark, 31 polygons; Greenland and the Faroes excluded", "INSPIRE 海域単位（2020 年版）：本土周辺の内水・領海・接続水域・EEZ・大陸棚 31 面。グリーンランド・フェロー除く")],
    popupNotes: [OFFSHORE], sourceOrg: `${SDFE} MaritimeUnits`, sourceUrl: SDFE_URL,
    license: SDFE_LIC, fetchedAt: DK_FETCHED_AT, opacity: 0.35, loading: loading("海域界線", "maritime zones", "海域境界"),
  },
  {
    key: "dkCoastalZone", file: "dk_coastal_zone.pmtiles", sourceId: "dk-coastal-zone", srcMinzoom: 4, srcMaxzoom: 12, color: "#00daff", count: 1533,
    parts: [fill("dk-coastal-zone-fill", "zone", 4, constGetter("zone"))],
    cats: one("zone", CYAN, "海岸近接帶（約 3 km）", "Coastal proximity zone (about 3 km)", "海岸近接帯（約 3 km）"),
    title: { props: ["name", "ko_name"], fallback: l3("海岸近接帶", "Coastal zone", "海岸近接帯") },
    fields: [{ prop: "region", label: l3("區（來源）", "Region (source)", "地域（出典）") }, ...KO_FIELDS],
    legendNotes: [l3("Plandata.dk 規劃法海岸近接帶 1,533 面：離海岸約 3 km 內（城市區除外），新開發需有特別理由", "Plandata.dk coastal proximity zone under the Planning Act: 1,533 polygons within about 3 km of the coast (urban zones excluded), where new development needs special justification", "Plandata.dk 計画法の海岸近接帯 1,533 面：海岸から約 3 km（都市区域除く）、新規開発には特別な理由が必要")],
    popupNotes: [], sourceOrg: `${PDK} — kystnærhedszone`, sourceUrl: PDK_URL,
    license: UNSTATED, fetchedAt: DK_FETCHED_AT, opacity: 0.4, loading: loading("海岸近接帶", "coastal zone", "海岸近接帯"),
  },
  // ───────── 災害、文化 ─────────
  {
    key: "dkEarthquakes", file: "dk_earthquakes.pmtiles", sourceId: "dk-earthquakes", srcMinzoom: 4, srcMaxzoom: 12, color: "#ef4614", count: 560,
    parts: [point("dk-earthquakes-circle", "quakes", 4, bandGetter("mag", [1, 2, 3], ["m0", "m1", "m2", "m3"]))],
    cats: [
      idc("m3", ORANGE, "規模 ≥3", "Magnitude ≥3", "M3 以上", { radius: 7 }),
      idc("m2", AMBER, "2–2.9", "2–2.9", "2–2.9", { radius: 5 }),
      idc("m1", CYAN, "1–1.9", "1–1.9", "1–1.9"),
      idc("m0", GREY, "<1", "<1", "<1"),
      idc("nodata", DK_NOT_COVERED_COLOR, "規模未填", "Magnitude not recorded", "規模未記入"),
    ],
    title: { props: ["time"], fallback: l3("地震", "Earthquake", "地震") },
    fields: [{ prop: "mag", label: l3("規模", "Magnitude", "規模"), kind: "num", digits: 1 }, { prop: "depth_km", label: l3("深度", "Depth", "深さ"), kind: "num", digits: 1, unit: "km" }, { prop: "event_type", label: l3("判定", "Event type", "判定"), map: { "Confirmed earthquake": l3("確認地震", "Confirmed", "確認済み"), "Presumed earthquake": l3("推定地震", "Presumed", "推定") } }, ...KO_FIELDS],
    legendNotes: [l3("GEUS 地震目錄 560 筆（震央在丹麥陸地或丹麥海域內；確認與推定地震；鄰國陸地與海域的事件不顯示）；丹麥地震多半很小", "GEUS earthquake catalogue: 560 events with epicentres on Danish land or in Danish waters (confirmed and presumed; events in neighbouring countries and their waters are not shown); Danish earthquakes are mostly very small", "GEUS 地震カタログ 560 件（震央がデンマーク陸域・海域内のもの、確認・推定含む。近隣国の陸域・海域は表示しない）。デンマークの地震は大半がごく小さい")],
    popupNotes: [NEAREST, OFFSHORE], sourceOrg: GEUS, sourceUrl: GEUS_URL,
    license: CCBY4, fetchedAt: DK_FETCHED_AT, loading: loading("地震", "earthquakes", "地震"),
  },
  {
    key: "dkHeritage", file: "dk_heritage.pmtiles", sourceId: "dk-heritage", srcMinzoom: 4, srcMaxzoom: 14, color: "#978fff", count: 35169,
    parts: [point("dk-heritage-circle", "sites", 4, mapGetter("period", { Stenalder: "prehistoric", Bronzealder: "prehistoric", Jernalder: "prehistoric", Oldtid: "prehistoric", Vikingetid: "viking", Middelalder: "medieval", "Historisk Tid": "historic", "Nyere tid": "historic", "Efterreformatorisk tid": "historic" }, "undated"), { small: true })],
    cats: [
      idc("prehistoric", VIOLET, "史前（石器、青銅、鐵器時代）", "Prehistoric (Stone, Bronze, Iron Age)", "先史（石器・青銅器・鉄器時代）"),
      idc("viking", ORANGE, "維京時代", "Viking Age", "ヴァイキング時代", { radius: 5 }),
      idc("medieval", AMBER, "中世紀", "Middle Ages", "中世"),
      idc("historic", CYAN, "近世以後", "Modern era", "近世以降"),
      idc("undated", GREY, "年代不明", "Undated", "年代不明"),
    ],
    title: { props: ["type"], fallback: l3("古蹟", "Monument", "遺跡") },
    fields: [ORIG("type"), { prop: "period", label: l3("年代（原文）", "Period (original)", "年代（原文）") }, { prop: "frednr", label: l3("保護編號", "Protection no.", "保護番号"), kind: "code" }, { prop: "url", label: l3("Fund og Fortidsminder 頁面", "Register page", "登録ページ") }, ...KO_FIELDS],
    legendNotes: [l3("Fund og Fortidsminder 受保護古蹟點 35,169 處（墳丘、立石、岩刻等；史前占 8 成）；拉遠只顯示部分點", "Fund og Fortidsminder protected monuments: 35,169 points (burial mounds, standing stones, rock carvings…; 80% prehistoric); thinned when zoomed out", "Fund og Fortidsminder 保護遺跡 35,169（墳丘・立石・岩刻など、先史が 8 割）。縮小時は間引き")],
    popupNotes: [NEAREST], sourceOrg: "Slots- og Kulturstyrelsen — Fund og Fortidsminder", sourceUrl: "https://www.kulturarv.dk/fundogfortidsminder/",
    license: CCBY4, fetchedAt: DK_FETCHED_AT, loading: loading("古蹟", "monuments", "遺跡"),
  },
  // ───────── OpenStreetMap（ODbL，與官方來源分開成層） ─────────
  {
    key: "dkCycleRoutesOsm", file: "dk_cycle_routes_osm.pmtiles", sourceId: "dk-cycle-routes-osm", srcMinzoom: 4, srcMaxzoom: 12, color: "#0c9743", count: 900,
    parts: [line("dk-cycle-routes-osm-line", "routes", 4, mapGetter("network", { ncn: "ncn", icn: "ncn", rcn: "rcn", lcn: "lcn" }), { lineWidth: { ncn: [1, 2], rcn: [0.8, 1.6], lcn: [0.5, 1.1], other: [0.5, 1] } })],
    cats: [
      idc("ncn", GREEN, "國家、國際路線（ncn／icn）", "National or international route", "国・国際ルート"),
      idc("rcn", TEAL, "區域路線（rcn）", "Regional route", "地域ルート"),
      idc("lcn", CYAN, "地方路線（lcn）", "Local route", "地方ルート"),
    ],
    otherColor: GREY, otherLabel: l3("層級未標", "Network not tagged", "階層未記入"),
    title: { props: ["name", "ref"], fallback: l3("自行車路線", "Cycle route", "自転車ルート") },
    fields: [{ prop: "ref", label: l3("路線編號", "Route no.", "路線番号"), kind: "code" }, { prop: "network", label: l3("層級", "Network", "階層"), kind: "code" }],
    legendNotes: [l3("OSM route=bicycle 自行車路線 900 段（國家、區域、地方路線）；官方超級自行車道只有 Aarhus 開放", "OSM route=bicycle cycle routes: 900 segments (national, regional, local); the official cycle superhighways are open only for Aarhus", "OSM route=bicycle の自転車ルート 900 区間（国・地域・地方）。公式スーパーサイクルハイウェイはオーフスのみ公開"), OSM_NOTE],
    popupNotes: [], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: DK_FETCHED_AT, loading: loading("自行車路線", "cycle routes", "自転車ルート"),
  },
  {
    key: "dkWindChargingOsm", file: "dk_wind_charging_osm.pmtiles", sourceId: "dk-wind-charging-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 9_819,
    parts: [
      point("dk-wind-charging-osm-charging-circle", "charging", 4, constGetter("charging"), { small: true }),
      point("dk-wind-charging-osm-wind-circle", "wind", 4, mapGetter("offshore", { yes: "offshore" }, "onshore")),
    ],
    cats: [
      idc("onshore", CYAN, "陸上風機", "Onshore wind turbine", "陸上風車", { parts: WIND_PARTS }),
      idc("offshore", BLUE, "離岸風機", "Offshore wind turbine", "洋上風車", { parts: WIND_PARTS }),
      idc("charging", AMBER, "電動車充電站", "EV charging station", "EV 充電スタンド", { parts: CHARGE_PARTS }),
    ],
    title: { props: ["name", "operator"], fallback: l3("風機或充電站", "Wind turbine or charger", "風車・充電器") },
    fields: [OP, { prop: "output", label: l3("額定功率（OSM 原文）", "Rated output (OSM)", "定格出力（OSM）") }, { prop: "capacity", label: l3("充電車位", "Charging bays", "充電台数") }, ...KO_FIELDS],
    legendNotes: [l3("OSM 風機與充電站 9,819 處；離岸風機以丹麥海域面判定、不套陸地容差；官方風機清冊（ens.dk）連線被擋，HOLD", "OSM wind turbines and chargers: 9,819; offshore turbines kept using Danish maritime polygons, without the land tolerance; the official turbine register (ens.dk) blocks automated access and is on HOLD", "OSM の風車と充電器 9,819。洋上風車はデンマーク海域面で判定し陸地許容幅は使わない。公式風車台帳（ens.dk）は接続拒否のため HOLD"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: DK_FETCHED_AT, loading: loading("風機與充電站", "wind turbines and chargers", "風車と充電器"),
  },
  CONST_POINT("dkFuelStationsOsm", "fuel-stations-osm", "stations", "#ffa41b", 2_147, l3("加油站", "Fuel station", "ガソリンスタンド"), {
    title: { props: ["name", "brand"], fallback: l3("加油站", "Fuel station", "ガソリンスタンド") },
    fields: [{ prop: "brand", label: l3("品牌", "Brand", "ブランド") }, OP, ...KO_FIELDS],
    legendNotes: [l3("OSM 加油站 2,147 處", "OSM fuel stations: 2,147", "OSM ガソリンスタンド 2,147"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: DK_FETCHED_AT, loading: loading("加油站", "fuel stations", "ガソリンスタンド"),
  }),
  {
    key: "dkChildcareOsm", file: "dk_childcare_osm.pmtiles", sourceId: "dk-childcare-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 2_336,
    parts: [point("dk-childcare-osm-circle", "childcare", 4, mapGetter("amenity", { kindergarten: "kindergarten", childcare: "childcare" }), { small: true })],
    cats: [idc("kindergarten", MAGENTA, "幼兒園（børnehave）", "Kindergarten (børnehave)", "幼稚園（børnehave）"), idc("childcare", VIOLET, "托育（vuggestue 等）", "Childcare (vuggestue etc.)", "保育（vuggestue など）")],
    title: { props: ["name"], fallback: l3("幼兒園", "Kindergarten", "幼稚園") },
    fields: [OP, ...KO_FIELDS],
    legendNotes: [l3("OSM 幼兒園與托育 2,336 處", "OSM kindergartens and childcare: 2,336", "OSM 幼稚園・保育 2,336"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: DK_FETCHED_AT, loading: loading("幼兒園", "kindergartens", "幼稚園"),
  },
  {
    key: "dkCareHomesOsm", file: "dk_care_homes_osm.pmtiles", sourceId: "dk-care-homes-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#978fff", count: 2_695,
    parts: [point("dk-care-homes-osm-circle", "care", 4, mapGetter("amenity", { nursing_home: "nursing" }, "social"))],
    cats: [idc("nursing", ORANGE, "護理之家（plejehjem）", "Nursing home (plejehjem)", "介護施設（plejehjem）"), idc("social", VIOLET, "其他社福機構", "Other social facility", "その他の社会福祉施設")],
    title: { props: ["name"], fallback: l3("照護機構", "Care facility", "介護施設") },
    fields: [{ prop: "social_facility", label: l3("社福類型（OSM）", "Social facility type (OSM)", "福祉施設種別（OSM）") }, OP, ...KO_FIELDS],
    legendNotes: [l3("OSM 護理之家與社福機構 2,695 處", "OSM nursing homes and social facilities: 2,695", "OSM 介護・福祉施設 2,695"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: DK_FETCHED_AT, loading: loading("照護機構", "care homes", "介護施設"),
  },
  CONST_POINT("dkFireStationsOsm", "fire-stations-osm", "stations", "#ef4614", 256, l3("消防站", "Fire station", "消防署"), {
    title: { props: ["name"], fallback: l3("消防站", "Fire station", "消防署") }, fields: [OP, ...KO_FIELDS],
    legendNotes: [l3("OSM 消防站 256 處（含志願消防站）", "OSM fire stations: 256 (incl. volunteer stations)", "OSM 消防署 256（消防団含む）"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: DK_FETCHED_AT, loading: loading("消防站", "fire stations", "消防署"),
  }),
  CONST_POINT("dkPoliceOsm", "police-osm", "stations", "#2d82ff", 152, l3("警察局", "Police station", "警察署"), {
    title: { props: ["name"], fallback: l3("警察局", "Police station", "警察署") }, fields: [OP, ...KO_FIELDS],
    legendNotes: [l3("OSM 警察局 152 處", "OSM police stations: 152", "OSM 警察署 152"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: DK_FETCHED_AT, loading: loading("警察局", "police stations", "警察署"),
  }),
  {
    key: "dkJusticeOsm", file: "dk_justice_osm.pmtiles", sourceId: "dk-justice-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#978fff", count: 106,
    parts: [point("dk-justice-osm-circle", "justice", 4, mapGetter("amenity", { courthouse: "court", prison: "prison" }))],
    cats: [idc("court", VIOLET, "法院", "Courthouse", "裁判所"), idc("prison", ORANGE, "監獄", "Prison", "刑務所")],
    title: { props: ["name"], fallback: l3("法院或監獄", "Court or prison", "裁判所・刑務所") }, fields: [OP, ...KO_FIELDS],
    legendNotes: [l3("OSM 法院與監獄 106 處", "OSM courthouses and prisons: 106", "OSM 裁判所・刑務所 106"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: DK_FETCHED_AT, loading: loading("法院與監獄", "courts and prisons", "裁判所・刑務所"),
  },
  {
    key: "dkParksOsm", file: "dk_parks_osm.pmtiles", sourceId: "dk-parks-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 15_668,
    parts: [
      fill("dk-parks-osm-parks-fill", "parks", 4, constGetter("park"), { lowZoomHalo: { maxzoom: 9 } }),
      point("dk-parks-osm-playgrounds-circle", "playgrounds", 4, constGetter("playground"), { small: true }),
    ],
    cats: [idc("park", GREEN, "公園", "Park", "公園", { parts: ["dk-parks-osm-parks-fill"] }), idc("playground", AMBER, "遊戲場", "Playground", "遊び場", { parts: ["dk-parks-osm-playgrounds-circle"] })],
    title: { props: ["name"], fallback: l3("公園", "Park", "公園") }, fields: [...KO_FIELDS],
    legendNotes: [l3("OSM 公園面與遊戲場 15,668 處；拉遠時小公園以光暈標位置", "OSM parks and playgrounds: 15,668; small parks are marked with a halo when zoomed out", "OSM 公園と遊び場 15,668。縮小時は小さな公園を光の輪で表示"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: DK_FETCHED_AT, opacity: 0.6, loading: loading("公園", "parks", "公園"),
  },
  {
    key: "dkSportsOsm", file: "dk_sports_osm.pmtiles", sourceId: "dk-sports-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 2_895,
    parts: [point("dk-sports-osm-circle", "sports", 4, mapGetter("leisure", { sports_centre: "centre", stadium: "stadium" }), { small: true })],
    cats: [idc("centre", AMBER, "運動中心", "Sports centre", "スポーツセンター"), idc("stadium", ORANGE, "體育場", "Stadium", "スタジアム", { radius: 5 })],
    title: { props: ["name"], fallback: l3("運動場館", "Sports facility", "スポーツ施設") }, fields: [{ prop: "sport", label: l3("運動項目（OSM）", "Sport (OSM)", "競技（OSM）") }, ...KO_FIELDS],
    legendNotes: [l3("OSM 運動中心與體育場 2,895 處", "OSM sports centres and stadiums: 2,895", "OSM スポーツセンター・スタジアム 2,895"), OSM_ALT, OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: DK_FETCHED_AT, loading: loading("運動場館", "sports facilities", "スポーツ施設"),
  },
  {
    key: "dkAccommodationOsm", file: "dk_accommodation_osm.pmtiles", sourceId: "dk-accommodation-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 5_837,
    parts: [point("dk-accommodation-osm-circle", "lodging", 4, mapGetter("tourism", { hotel: "hotel", motel: "hotel", hostel: "hostel", guest_house: "hostel", apartment: "hostel", chalet: "chalet", camp_site: "camp", caravan_site: "camp" }), { small: true })],
    cats: [
      idc("hotel", ORANGE, "旅館、汽車旅館", "Hotel, motel", "ホテル・モーテル", { radius: 5 }),
      idc("hostel", AMBER, "青旅、民宿、公寓", "Hostel, guest house, apartment", "ホステル・民宿・アパート"),
      idc("chalet", MAGENTA, "度假小屋", "Chalet", "貸別荘"),
      idc("camp", GREEN, "露營、露營車營地", "Camp or caravan site", "キャンプ場・オートキャンプ場"),
    ],
    title: { props: ["name"], fallback: l3("住宿", "Accommodation", "宿泊施設") }, fields: [ORIG("tourism"), OP, ...KO_FIELDS],
    legendNotes: [l3("OSM 旅宿與露營 5,837 處", "OSM accommodation and camping: 5,837", "OSM 宿泊・キャンプ 5,837"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: DK_FETCHED_AT, loading: loading("旅宿", "accommodation", "宿泊施設"),
  },
  {
    key: "dkWorshipOsm", file: "dk_worship_osm.pmtiles", sourceId: "dk-worship-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#978fff", count: 2_910,
    parts: [point("dk-worship-osm-circle", "worship", 4, mapGetter("religion", { christian: "christian", muslim: "muslim" }), { small: true })],
    cats: [idc("christian", VIOLET, "基督教（多為國教會路德派）", "Christian (mostly the Lutheran state church)", "キリスト教（主に国教会ルター派）"), idc("muslim", TEAL, "伊斯蘭教", "Muslim", "イスラム教")],
    otherColor: GREY, otherLabel: l3("其他宗教、未標", "Other or not tagged", "その他・未記入"),
    title: { props: ["name"], fallback: l3("宗教場所", "Place of worship", "宗教施設") }, fields: [{ prop: "denomination", label: l3("教派（OSM）", "Denomination (OSM)", "宗派（OSM）") }, ...KO_FIELDS],
    legendNotes: [l3("OSM 宗教場所 2,910 處", "OSM places of worship: 2,910", "OSM 宗教施設 2,910"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: DK_FETCHED_AT, loading: loading("宗教場所", "places of worship", "宗教施設"),
  },
  {
    key: "dkCultureOsm", file: "dk_culture_osm.pmtiles", sourceId: "dk-culture-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 1_726,
    parts: [point("dk-culture-osm-circle", "culture", 4, {
      expr: ["case", ["==", ["get", "tourism"], "museum"], "museum", ["==", ["get", "amenity"], "library"], "library", "stage"],
      js: (p) => (str(p.tourism) === "museum" ? "museum" : str(p.amenity) === "library" ? "library" : "stage"),
    })],
    cats: [idc("library", VIOLET, "圖書館", "Library", "図書館"), idc("museum", AMBER, "博物館", "Museum", "博物館"), idc("stage", MAGENTA, "劇場、藝文中心", "Theatre, arts centre", "劇場・アートセンター")],
    title: { props: ["name"], fallback: l3("文化設施", "Cultural venue", "文化施設") }, fields: [...KO_FIELDS],
    legendNotes: [l3("OSM 圖書館、博物館、劇場與藝文中心 1,726 處", "OSM libraries, museums, theatres and arts centres: 1,726", "OSM 図書館・博物館・劇場・アートセンター 1,726"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: DK_FETCHED_AT, loading: loading("文化設施", "cultural venues", "文化施設"),
  },
  {
    key: "dkFinancePostOsm", file: "dk_finance_post_osm.pmtiles", sourceId: "dk-finance-post-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#00b6a6", count: 687,
    parts: [point("dk-finance-post-osm-banks-circle", "banks", 4, constGetter("bank")), point("dk-finance-post-osm-post-circle", "post", 4, constGetter("post"))],
    cats: [idc("bank", TEAL, "銀行", "Bank", "銀行", { parts: ["dk-finance-post-osm-banks-circle"] }), idc("post", ORANGE, "郵局", "Post office", "郵便局", { parts: ["dk-finance-post-osm-post-circle"] })],
    title: { props: ["name", "operator"], fallback: l3("銀行或郵局", "Bank or post office", "銀行・郵便局") }, fields: [OP, ...KO_FIELDS],
    legendNotes: [l3("OSM 銀行與郵局 687 處（PostNord 多為超市內的代辦點）", "OSM banks and post offices: 687 (PostNord outlets are mostly inside supermarkets)", "OSM 銀行・郵便局 687（PostNord は主にスーパー内の取次店）"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: DK_FETCHED_AT, loading: loading("銀行與郵局", "banks and post offices", "銀行・郵便局"),
  },
  {
    key: "dkAnimalCareOsm", file: "dk_animal_care_osm.pmtiles", sourceId: "dk-animal-care-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#00b6a6", count: 204,
    parts: [point("dk-animal-care-osm-circle", "animal", 4, mapGetter("amenity", { veterinary: "vet", animal_shelter: "shelter" }))],
    cats: [idc("vet", TEAL, "獸醫院", "Veterinary clinic", "動物病院"), idc("shelter", AMBER, "動物收容所", "Animal shelter", "動物保護施設")],
    title: { props: ["name"], fallback: l3("動物照護", "Animal care", "動物ケア") }, fields: [...KO_FIELDS],
    legendNotes: [l3("OSM 獸醫與動物收容所 204 處", "OSM vets and animal shelters: 204", "OSM 動物病院・保護施設 204"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: DK_FETCHED_AT, loading: loading("獸醫與收容所", "animal care", "動物ケア"),
  },
  {
    key: "dkRecyclingOsm", file: "dk_recycling_osm.pmtiles", sourceId: "dk-recycling-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 4_166,
    parts: [point("dk-recycling-osm-circle", "recycling", 4, mapGetter("recycling_type", { centre: "centre", container: "container" }), { small: true })],
    cats: [idc("centre", ORANGE, "回收中心（genbrugsplads）", "Recycling centre (genbrugsplads)", "リサイクルセンター", { radius: 5 }), idc("container", GREEN, "回收箱", "Recycling container", "回収ボックス")],
    otherColor: GREY, otherLabel: l3("類型未標", "Type not tagged", "種別未記入"),
    title: { props: ["name"], fallback: l3("回收點", "Recycling point", "回収拠点") }, fields: [OP, ...KO_FIELDS],
    legendNotes: [l3("OSM 資源回收點 4,166 處", "OSM recycling points: 4,166", "OSM 回収拠点 4,166"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: DK_FETCHED_AT, loading: loading("回收點", "recycling points", "回収拠点"),
  },
  {
    key: "dkWasteFacilitiesOsm", file: "dk_waste_facilities_osm.pmtiles", sourceId: "dk-waste-facilities-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#94a3b8", count: 60,
    parts: [fill("dk-waste-facilities-osm-landfill-fill", "landfill", 4, constGetter("landfill"), { lowZoomHalo: { maxzoom: 9 } }), point("dk-waste-facilities-osm-transfer-circle", "transfer", 4, constGetter("transfer"))],
    cats: [idc("transfer", AMBER, "轉運站", "Transfer station", "中継施設", { parts: ["dk-waste-facilities-osm-transfer-circle"] }), idc("landfill", GREY, "掩埋場", "Landfill", "埋立地", { parts: ["dk-waste-facilities-osm-landfill-fill"] })],
    title: { props: ["name", "operator"], fallback: l3("廢棄物設施", "Waste facility", "廃棄物施設") }, fields: [OP, ...KO_FIELDS],
    legendNotes: [l3("OSM 廢棄物轉運站與掩埋場 60 處", "OSM waste transfer stations and landfills: 60", "OSM 中継施設・埋立地 60"), OSM_NOTE],
    popupNotes: [NEAREST], sourceOrg: OSM, sourceUrl: OSM_URL, license: ODBL, fetchedAt: DK_FETCHED_AT, opacity: 0.6, loading: loading("廢棄物設施", "waste facilities", "廃棄物施設"),
  },
  ...DK_FILL_SPECS, // 補洞 8 層（2026-12-16）
];
/** 類別多選選項（zh 標籤；layerParamsSpec 用）。 */
export const dkCatOptions = (spec: PhLayerSpec<string>): { value: string; label: string }[] =>
  [...spec.cats.map((c) => ({ value: c.id, label: c.label.zh })), ...(spec.otherLabel ? [{ value: PH_CAT_OTHER_ID, label: spec.otherLabel.zh }] : [])];
export const DK_SPEC_BY_KEY: Readonly<Record<DkDataKey, DkLayerSpec>> = Object.fromEntries(DK_DATA_SPECS.map((s) => [s.key, s])) as Record<DkDataKey, DkLayerSpec>;

// ═════════════════════════ 圖層來源表（「說明・來源」） ═════════════════════════

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
/** 丹麥各層來源表；sourceInfo.ts 展開進國家包。 */
export const DK_SOURCE_INFO: Record<string, LayerSourceInfo> = Object.fromEntries(DK_DATA_SPECS.map((sp) => [sp.key, {
  org: st(sp.sourceOrg), license: st(sp.license), url: sp.sourceUrl, asOf: sp.fetchedAt,
  ...(sp.sourceNotes?.length ? { notes: sp.sourceNotes.map((n) => st(n) as never) } : {}), from: "popup",
} satisfies LayerSourceInfo]));
