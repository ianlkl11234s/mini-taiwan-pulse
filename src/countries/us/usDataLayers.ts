/**
 * 美國第 0–1 波（2026-11-25）圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。
 * - 行政邊界（C001）：Census CB 2025 州 51（50 州＋DC）／郡 3,144；人口（C023）：ACS 2020–2024 5 年估計，州／郡／普查區三層級；專用 hook `useUsLayers.ts`。
 * - 其餘 9 層重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`）。
 * 涵蓋 50 州＋DC；波多黎各、關島等屬地不在本國範圍（另有屬地國別）。
 * 資料、處理、授權原句見 taipei-gis-analytics `docs/topic-research/us_opendata/waves/` 與各 `_manifest.json`。
 * 授權空白來源照常上線、圖例寫「授權未明示」；HIFLD 存檔標「HIFLD 存檔 2025-08」（使用者 2026-11-21）。
 */
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhNote, PhPart, PhSizeBands } from "../../data/intlLayerShared";
import type { UsDataKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";

export type { L3 } from "../../data/intlLayerShared";
export { pickL3, phText } from "../../data/intlLayerShared";

export interface UsLayerSpec extends PhLayerSpec<UsDataKey> {
  /** 類別多選的預設選取（類別 id）；省略＝全選 */
  defaultCats?: readonly string[];
  /** 這層放進「說明・來源」備註的固定說明 */
  sourceNotes?: readonly L3[];
}

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const propGetter = (prop: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", prop], ""]], js: (p) => str(p[prop]) });
const constGetter = (v: string): PhCatGetter => ({ expr: ["literal", v], js: () => v });
const cat = (id: string, values: readonly string[], color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat =>
  ({ id, values, color, label: l3(zh, en, ja), ...extra });
const point = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom, cat: c, ...extra });

export const US_FETCHED_AT = "2026-11-25";
export const US_LICENSE_PD = l3("美國聯邦政府作品（公有領域）", "U.S. Government Work (public domain)", "米国連邦政府著作物（パブリックドメイン）");
export const US_HIFLD_NOTE = l3("HIFLD 存檔 2025-08：HIFLD Open 已於 2025-08 下架，此為 SeerAI 存檔（CC BY 4.0），之後不會更新", "HIFLD archive 2025-08: HIFLD Open was retired in 2025-08; this is the SeerAI archive (CC BY 4.0) and will not be updated", "HIFLD アーカイブ 2025-08：HIFLD Open は 2025-08 に終了。SeerAI のアーカイブ（CC BY 4.0）で今後更新されない");
export const US_SCOPE_NOTE = l3("範圍：50 州＋華盛頓特區；波多黎各、關島等屬地不含", "Scope: 50 states + DC; territories (Puerto Rico, Guam, etc.) excluded", "範囲：50 州＋DC。プエルトリコ・グアム等の属領は含まない");
/** 未涵蓋＝灰（不畫成 0）。 */
export const US_NOT_COVERED_COLOR = "#6b7280";
export const US_ADMIN_COLOR = "#9ca3af";

const COUNTY_FIELDS: readonly PhField[] = [
  { prop: "county_name", label: l3("郡", "County", "郡") },
  { prop: "state_abbr", label: l3("州", "State", "州") },
];
const NEAREST: PhNote = { text: l3("點落在郡界外（岸邊、離島），郡取最近者", "Point lies outside county polygons (shore, islands); nearest used", "点が郡境の外（海岸・離島）にあり、最寄りを採用"), when: (p) => str(p.admin_method) === "nearest" };
const OFFSHORE: PhNote = { text: l3("聯邦外海（OCS），不屬任何郡", "Federal offshore (OCS), not in any county", "連邦沖合（OCS）、どの郡にも属さない"), when: (p) => str(p.admin_method) === "offshore" };

// ═════════════════════════ 行政邊界 ═════════════════════════

/** 層級＝PMTiles tile layer 名（select encode 順序）；srcMinzoom／srcMaxzoom＝檔內該層實際縮放範圍。 */
export const US_ADMIN_LEVELS = [
  { value: "state", label: "州（State，51）", srcMinzoom: 2, srcMaxzoom: 10 },
  { value: "county", label: "郡（County，3,144）", srcMinzoom: 4, srcMaxzoom: 12 },
] as const;
export type UsAdminLevel = (typeof US_ADMIN_LEVELS)[number]["value"];
export const US_ADMIN_LEVEL_LABELS: Record<string, L3> = {
  state: l3("州", "State", "州"),
  county: l3("郡", "County", "郡"),
  tract: l3("普查區（Census tract）", "Census tract", "国勢調査区（Census tract）"),
};
export const US_ADMIN_NOTES: readonly L3[] = [
  l3("州 51（50 州＋DC）、郡 3,144（含郡級單位；康乃狄克州為 9 個規劃區）；一次只顯示一個層級", "51 states (50 + DC), 3,144 counties and equivalents (Connecticut uses 9 planning regions); one level at a time", "州 51（50 州＋DC）・郡 3,144（郡相当を含む。コネチカット州は計画区域 9）。一度に 1 階層のみ"),
  l3("Census Cartographic Boundary 2025（1:500,000 簡化），海岸線為製圖簡化版", "Census Cartographic Boundary 2025 (1:500,000 generalized); coastlines are generalized", "Census Cartographic Boundary 2025（1:500,000 簡略化）。海岸線は簡略化"),
  US_SCOPE_NOTE,
];

// ═════════════════════════ 人口 ═════════════════════════

export const US_POP_KEY = "usPopulation";
export const US_POP_LEVELS = [
  { value: "state", label: "州（51）", srcMinzoom: 2, srcMaxzoom: 9 },
  { value: "county", label: "郡（3,144）", srcMinzoom: 3, srcMaxzoom: 11 },
  { value: "tract", label: "普查區（84,119，z7 起）", srcMinzoom: 7, srcMaxzoom: 12 },
] as const;
export type UsPopLevel = (typeof US_POP_LEVELS)[number]["value"];
/** 人口密度（人／km² 陸地面積）6 級斷點：各層級取美國實際分布 P10／25／50／75／90（2 位有效數字，analytics manifest）。 */
export const US_DENSITY_BREAKS_BY_LEVEL = {
  state: [6.7, 20, 42, 88, 250],
  county: [1.5, 6.2, 17, 46, 170],
  tract: [18, 130, 860, 2100, 4300],
} as const;
export const US_DENSITY_LABELS_BY_LEVEL = {
  state: ["<6.7", "6.7–20", "20–42", "42–88", "88–250", "≥250"],
  county: ["<1.5", "1.5–6.2", "6.2–17", "17–46", "46–170", "≥170"],
  tract: ["<18", "18–130", "130–860", "860–2,100", "2,100–4,300", "≥4,300"],
} as const;
export const US_POPULATION_NOTES: readonly L3[] = [
  l3("ACS 2020–2024 5 年估計（B01003 總人口）是抽樣估計，不是 2020 普查；密度＝人口 ÷ 陸地面積", "ACS 2020–2024 5-year estimates (B01003 total population) are survey estimates, not the 2020 census; density = population ÷ land area", "ACS 2020–2024 5 年推計（B01003 総人口）は標本推計で 2020 年国勢調査ではない。密度＝人口 ÷ 陸地面積"),
  l3("級距依美國分布（州、郡、普查區各自取百分位），與其他國家不可直接比色", "Classes follow the U.S. distribution (percentiles per level); colors cannot be compared with other countries", "区分は米国内の分布（階層ごとの百分位）。他国と色を直接比較しないこと"),
  l3("灰色＝未涵蓋（無 ACS 值或全水域普查區），不是 0；普查區放大後顯示", "Grey = not covered (no ACS value or all-water tract), not zero; tracts when zoomed in", "灰色＝未収録（ACS 値なし・全水域の区）で 0 ではない。国勢調査区は拡大時に表示"),
  US_SCOPE_NOTE,
];

// ═════════════════════════ 分類 ═════════════════════════

const CAPACITY_BANDS: PhSizeBands = {
  prop: "capacity_mw", title: l3("裝置容量（MW）", "Capacity (MW)", "設備容量（MW）"),
  bands: [{ min: 0, radius: 1.5, label: "<50" }, { min: 50, radius: 3, label: "50–300" }, { min: 300, radius: 5.5, label: "300–1,500" }, { min: 1500, radius: 8.5, label: "≥1,500" }],
};
const FUEL_LABELS: Record<string, L3> = {
  gas: l3("天然氣", "Natural gas", "天然ガス"), coal: l3("燃煤", "Coal", "石炭"), nuclear: l3("核能", "Nuclear", "原子力"), oil: l3("石油", "Petroleum", "石油"),
  hydro: l3("水力（含抽蓄）", "Hydro (incl. pumped storage)", "水力（揚水含む）"), wind: l3("風力", "Wind", "風力"), solar: l3("太陽能", "Solar", "太陽光"),
  storage: l3("電池儲能", "Battery storage", "蓄電池"), geothermal: l3("地熱", "Geothermal", "地熱"), biomass: l3("生質能、廢棄物", "Biomass, waste", "バイオマス・廃棄物"), other: l3("其他", "Other", "その他"),
};
const PLANT_CATS: readonly PhCat[] = [
  cat("gas", ["gas"], "#f59e0b", "天然氣（1,986）", "Natural gas (1,986)", "天然ガス（1,986）"),
  cat("coal", ["coal"], "#a8a29e", "燃煤（195）", "Coal (195)", "石炭（195）"),
  cat("nuclear", ["nuclear"], "#c084fc", "核能（56）", "Nuclear (56)", "原子力（56）"),
  cat("oil", ["oil"], "#f59e0b", "石油（861）", "Petroleum (861)", "石油（861）"),
  cat("hydro", ["hydro"], "#38bdf8", "水力（1,426）", "Hydro (1,426)", "水力（1,426）"),
  cat("wind", ["wind"], "#2dd4bf", "風力（1,356）", "Wind (1,356)", "風力（1,356）"),
  cat("solar", ["solar"], "#facc15", "太陽能（7,223）", "Solar (7,223)", "太陽光（7,223）"),
  cat("storage", ["storage"], "#f472b6", "電池儲能（524）", "Battery storage (524)", "蓄電池（524）"),
  cat("geothermal", ["geothermal"], "#fb7185", "地熱（66）", "Geothermal (66)", "地熱（66）"),
  cat("biomass", ["biomass"], "#84cc16", "生質能、廢棄物（585）", "Biomass, waste (585)", "バイオマス・廃棄物（585）"),
];

const VOLT_CATS: readonly PhCat[] = [
  cat("735plus", ["735plus"], "#be123c", "735 kV 以上", "735 kV and above", "735 kV 以上"),
  cat("500", ["500"], "#ef4444", "500 kV", "500 kV", "500 kV"),
  cat("345", ["345"], "#f97316", "345 kV", "345 kV", "345 kV"),
  cat("220_287", ["220_287"], "#facc15", "220–287 kV", "220–287 kV", "220–287 kV"),
  cat("100_161", ["100_161"], "#38bdf8", "100–161 kV", "100–161 kV", "100–161 kV"),
  cat("lt100", ["lt100"], "#64748b", "100 kV 以下（放大後顯示）", "Below 100 kV (when zoomed in)", "100 kV 未満（拡大時に表示）"),
  cat("dc", ["dc"], "#a78bfa", "直流（HVDC）", "Direct current (HVDC)", "直流（HVDC）"),
  cat("unknown", ["unknown"], "#94a3b8", "電壓未知（放大後顯示）", "Voltage unknown (when zoomed in)", "電圧不明（拡大時に表示）"),
];
const VOLT_WIDTH: Record<string, readonly [number, number]> = {
  "735plus": [2, 3.2], "500": [1.8, 3], "345": [1.4, 2.4], "220_287": [1.1, 2], "100_161": [0.7, 1.4], lt100: [0.5, 1.1], dc: [1.4, 2.4], unknown: [0.5, 1.1],
};

const OG_FAC_CATS: readonly PhCat[] = [
  cat("refinery", ["refinery"], "#ef4444", "煉油廠（132）", "Petroleum refinery (132)", "製油所（132）", { parts: ["us-oil-gas-facilities-circle"], radius: 5 }),
  cat("gas_processing", ["gas_processing"], "#f59e0b", "天然氣處理廠（478）", "Natural gas processing plant (478)", "天然ガス処理プラント（478）", { parts: ["us-oil-gas-facilities-circle"], radius: 3.5 }),
  cat("lng", ["lng"], "#22d3ee", "LNG 進出口站（8）", "LNG import / export terminal (8)", "LNG 輸出入基地（8）", { parts: ["us-oil-gas-facilities-circle"], radius: 6 }),
  cat("platform", ["platform"], "#e879f9", "外海鑽井平台（1,303）", "Offshore platform (1,303)", "海洋プラットフォーム（1,303）", { parts: ["us-oil-gas-facilities-circle"], radius: 3 }),
  cat("well", ["well"], "#94a3b8", "外海油氣井（56,495，放大後顯示）", "Offshore well (56,495, shown when zoomed in)", "海洋油ガス井（56,495、拡大時に表示）", { parts: ["us-oil-gas-wells-circle"] }),
  cat("ng_interstate", ["ng_interstate"], "#fb923c", "天然氣州際管線", "Interstate natural gas pipeline", "天然ガス州際パイプライン", { parts: ["us-oil-gas-pipelines-line"] }),
  cat("ng_intrastate", ["ng_intrastate", "ng_other"], "#fdba74", "天然氣州內管線", "Intrastate natural gas pipeline", "天然ガス州内パイプライン", { parts: ["us-oil-gas-pipelines-line"] }),
  cat("hgl", ["hgl"], "#a3e635", "液態烴（HGL）管線", "Hydrocarbon gas liquids pipeline", "炭化水素ガス液（HGL）パイプライン", { parts: ["us-oil-gas-pipelines-line"] }),
  cat("ocs", ["ocs"], "#c084fc", "外海油氣管線（OCS）", "Offshore oil & gas pipeline (OCS)", "海洋油ガスパイプライン（OCS）", { parts: ["us-oil-gas-pipelines-line"] }),
];
const OG_KIND_MAP: Record<string, L3> = {
  refinery: l3("煉油廠", "Petroleum refinery", "製油所"), gas_processing: l3("天然氣處理廠", "Natural gas processing plant", "天然ガス処理プラント"),
  lng: l3("LNG 進出口站", "LNG terminal", "LNG 基地"), platform: l3("外海鑽井平台", "Offshore platform", "海洋プラットフォーム"), well: l3("外海油氣井", "Offshore well", "海洋油ガス井"),
  ng_interstate: l3("天然氣州際管線", "Interstate gas pipeline", "天然ガス州際パイプライン"), ng_intrastate: l3("天然氣州內管線", "Intrastate gas pipeline", "天然ガス州内パイプライン"),
  ng_other: l3("天然氣管線（類別未標）", "Gas pipeline (type not stated)", "天然ガスパイプライン（種別不明）"), hgl: l3("液態烴管線", "HGL pipeline", "HGL パイプライン"), ocs: l3("外海油氣管線", "Offshore pipeline", "海洋パイプライン"),
};
const ORIGIN_MAP: Record<string, L3> = {
  hifld: l3("HIFLD 存檔 2025-08（原始 EIA）", "HIFLD archive 2025-08 (original EIA)", "HIFLD アーカイブ 2025-08（元 EIA）"),
  boem: l3("BOEM／BSEE（現行）", "BOEM / BSEE (current)", "BOEM／BSEE（現行）"),
};

/** 機場：商業客運（FAR 139）→ 港口 → 直升機場 → 其他航空 → 公用／私用機場。 */
const hubGetter: PhCatGetter = {
  expr: ["case", ["==", ["get", "hub"], "commercial"], "commercial", ["==", ["get", "kind"], "port"], "port", ["==", ["get", "kind"], "heliport"], "heliport",
    ["==", ["get", "kind"], "other"], "other_av", ["==", ["get", "use"], "public"], "public_airport", "private_airport"],
  js: (p) => str(p.hub) === "commercial" ? "commercial" : str(p.kind) === "port" ? "port" : str(p.kind) === "heliport" ? "heliport"
    : str(p.kind) === "other" ? "other_av" : str(p.use) === "public" ? "public_airport" : "private_airport",
};
const HUB_CATS: readonly PhCat[] = [
  cat("commercial", ["commercial"], "#f472b6", "商業客運機場（FAR 139，505）", "Commercial service airport (FAR 139, 505)", "商業旅客空港（FAR 139、505）", { radius: 5.5 }),
  cat("port", ["port"], "#38bdf8", "主要港口（USACE 前 150 大，145）", "Principal port (USACE top 150, 145)", "主要港湾（USACE 上位 150、145）", { radius: 5 }),
  cat("public_airport", ["public_airport"], "#fbbf24", "其他公用機場", "Other public-use airport", "その他公共用空港", { radius: 3 }),
  cat("private_airport", ["private_airport"], "#a8a29e", "私用機場、跑道（預設不開）", "Private-use airport / airstrip (off by default)", "私用空港・滑走路（既定で非表示）", { radius: 2.2 }),
  cat("heliport", ["heliport"], "#a78bfa", "直升機場（5,663，預設不開）", "Heliport (5,663, off by default)", "ヘリポート（5,663、既定で非表示）", { radius: 2.2 }),
  cat("other_av", ["other_av"], "#94a3b8", "滑翔、熱氣球、超輕航空場（711，預設不開）", "Glider, balloon, ultralight field (711, off by default)", "グライダー・気球・超軽量機場（711、既定で非表示）", { radius: 2.2 }),
];
const HUB_KIND_MAP: Record<string, L3> = { airport: l3("機場", "Airport", "空港"), heliport: l3("直升機場", "Heliport", "ヘリポート"), other: l3("其他航空場", "Other airfield", "その他の飛行場"), port: l3("港口", "Port", "港湾") };

const STATION_CATS: readonly PhCat[] = [
  cat("amtrak", ["amtrak"], "#ef4444", "Amtrak 城際鐵路站（1,022）", "Amtrak station (1,022)", "Amtrak 駅（1,022）", { radius: 4.5 }),
  cat("subway", ["subway"], "#f472b6", "地鐵、捷運站", "Subway / metro", "地下鉄・メトロ", { radius: 3.2 }),
  cat("rail", ["rail"], "#fb923c", "通勤鐵路站", "Commuter rail", "通勤鉄道", { radius: 3.2 }),
  cat("light_rail", ["light_rail"], "#a78bfa", "輕軌、路面電車、纜車", "Light rail / streetcar / cable car", "ライトレール・路面電車・ケーブルカー", { radius: 2.8 }),
  cat("ferry", ["ferry"], "#38bdf8", "渡輪碼頭", "Ferry", "フェリー", { radius: 3.2 }),
  cat("bus", ["bus"], "#f59e0b", "公車站（555,233，放大後顯示）", "Bus stop (555,233, shown when zoomed in)", "バス停（555,233、拡大時に表示）", { radius: 1.8 }),
  cat("other", ["other"], "#94a3b8", "未標運具的站（放大後顯示）", "Mode not stated (when zoomed in)", "モード不明（拡大時に表示）", { radius: 1.8 }),
];
const STATION_MODE_MAP = Object.fromEntries(STATION_CATS.map((c) => [c.id, l3(c.label.zh.replace(/（.*）$/, ""), c.label.en.replace(/ \(.*\)$/, ""), c.label.ja.replace(/（.*）$/, ""))]));

const RAIL_CATS: readonly PhCat[] = [
  cat("main", ["main"], "#a78bfa", "幹線（放大後顯示）", "Main line (when zoomed in)", "幹線（拡大時に表示）"),
  cat("transit", ["transit"], "#f472b6", "都市軌道（放大後顯示）", "Transit (when zoomed in)", "都市鉄道（拡大時に表示）"),
  cat("branch", ["branch"], "#818cf8", "支線、工業線、調車場（放大後顯示）", "Spur, industrial, yard (when zoomed in)", "支線・工業線・操車場（拡大時に表示）"),
  cat("other", ["other"], "#94a3b8", "其他（放大後顯示）", "Other (when zoomed in)", "その他（拡大時に表示）"),
  cat("inactive", ["inactive"], "#57534e", "停駛、廢線、鐵道步道（預設不開）", "Out of service, abandoned, rail-trail (off by default)", "休止・廃線・レールトレイル（既定で非表示）"),
];
const RAIL_WIDTH: Record<string, readonly [number, number]> = { main: [1, 2], transit: [0.8, 1.6], branch: [0.6, 1.2], other: [0.6, 1.2], inactive: [0.5, 1] };
const NET_MAP: Record<string, L3> = {
  main: l3("幹線", "Main line", "幹線"), transit: l3("都市軌道", "Transit", "都市鉄道"), spur: l3("支線", "Spur", "支線"), industrial: l3("工業線", "Industrial", "工業線"),
  yard: l3("調車場", "Yard", "操車場"), other: l3("其他", "Other", "その他"), out_of_service: l3("停駛", "Out of service", "休止"), abandoned: l3("廢線", "Abandoned", "廃線"), rail_trail: l3("鐵道步道", "Rail-trail", "レールトレイル"),
};
const railGetter: PhCatGetter = {
  expr: ["match", ["to-string", ["coalesce", ["get", "net"], ""]], ["spur", "industrial", "yard"], "branch", ["out_of_service", "abandoned", "rail_trail"], "inactive", ["main"], "main", ["transit"], "transit", "other"],
  js: (p) => { const v = str(p.net); return ["spur", "industrial", "yard"].includes(v) ? "branch" : ["out_of_service", "abandoned", "rail_trail"].includes(v) ? "inactive" : v === "main" || v === "transit" ? v : "other"; },
};

const ROAD_CATS: readonly PhCat[] = [
  cat("interstate", ["interstate"], "#ef4444", "州際公路（放大後顯示）", "Interstate (when zoomed in)", "州間高速道路（拡大時に表示）"),
  cat("freeway", ["freeway"], "#f97316", "其他高速、快速道路（放大後顯示）", "Other freeway / expressway (when zoomed in)", "その他の高速・自動車専用道路（拡大時に表示）"),
  cat("principal_arterial", ["principal_arterial"], "#facc15", "主要幹道（放大後顯示）", "Principal arterial (when zoomed in)", "主要幹線道路（拡大時に表示）"),
  cat("other", ["other"], "#94a3b8", "其他 NHS 路段（放大後顯示）", "Other NHS segment (when zoomed in)", "その他の NHS 区間（拡大時に表示）"),
];
const ROAD_WIDTH: Record<string, readonly [number, number]> = { interstate: [1.2, 2.6], freeway: [1, 2], principal_arterial: [0.6, 1.4], other: [0.5, 1.1] };
const ROAD_CLASS_MAP = Object.fromEntries(ROAD_CATS.map((c) => [c.id, l3(c.label.zh.replace(/（.*）$/, ""), c.label.en.replace(/ \(.*\)$/, ""), c.label.ja.replace(/（.*）$/, ""))]));
const SIGN_TYPE_MAP: Record<string, L3> = {
  interstate: l3("州際公路", "Interstate", "州間高速道路"), us_route: l3("美國國道（US Route）", "U.S. Route", "US ルート"), state_route: l3("州道", "State route", "州道"),
  county: l3("郡道", "County road", "郡道"), township: l3("鎮道", "Township road", "タウンシップ道"), municipal: l3("市道", "Municipal road", "市道"),
};

const WELL_STATUS_CATS: readonly PhCat[] = [
  cat("active", ["active"], "#22c55e", "使用中（生產、注入、完井）", "Active (producing, injection, completed)", "稼働（生産・圧入・完成）"),
  cat("inactive", ["inactive"], "#facc15", "停用（關井、暫時棄置）", "Inactive (shut-in, temporarily abandoned)", "休止（閉井・一時放棄）"),
  cat("permitted", ["permitted"], "#38bdf8", "已核准、鑽井中", "Permitted / drilling", "許可済み・掘削中"),
  cat("plugged", ["plugged"], "#64748b", "封井、棄置、乾井", "Plugged / abandoned / dry hole", "閉塞・放棄・空井戸"),
  cat("not_drilled", ["not_drilled"], "#475569", "未鑽（許可過期、撤回）", "Not drilled (permit expired / withdrawn)", "未掘削（許可失効・取消）"),
];

const BRAND_CATS: readonly PhCat[] = [
  cat("shell", ["shell"], "#facc15", "Shell", "Shell", "Shell"),
  cat("exxon", ["exxon"], "#ef4444", "ExxonMobil（Exxon、Mobil）", "ExxonMobil (Exxon, Mobil)", "ExxonMobil（Exxon・Mobil）"),
  cat("chevron", ["chevron"], "#38bdf8", "Chevron、Texaco", "Chevron, Texaco", "Chevron・Texaco"),
  cat("bp", ["bp"], "#22c55e", "BP、Amoco", "BP, Amoco", "BP・Amoco"),
  cat("marathon", ["marathon"], "#f97316", "Marathon、Speedway、ARCO", "Marathon, Speedway, ARCO", "Marathon・Speedway・ARCO"),
  cat("sunoco_family", ["sunoco_family"], "#c084fc", "Sunoco、Citgo、Valero、Phillips 66 系", "Sunoco, Citgo, Valero, Phillips 66 family", "Sunoco・Citgo・Valero・Phillips 66 系"),
  cat("chain", ["chain"], "#2dd4bf", "便利商店、量販、卡車休息站系", "Convenience / warehouse / truck-stop chains", "コンビニ・量販・トラックストップ系"),
];

// ═════════════════════════ 規格 ═════════════════════════

/** 2026-12-15 補洞資料（航標、海象站、渡輪、Amtrak、空域）的擷取日。 */
export const US_FILL_FETCHED_AT = "2026-12-15";
const NOT_IN_COUNTY: PhNote = { text: l3("不在任何郡內（離岸超過 5 km 的水域），州與郡欄空白", "Not inside any county (water more than 5 km offshore); state and county left blank", "どの郡にも属さない（沖合 5 km 超の水域）。州・郡は空欄"), when: (p) => str(p.admin_method) === "offshore" };
const YES_NO_MAP: Record<string, L3> = { yes: l3("有", "Yes", "あり"), no: l3("無", "No", "なし") };
const NAV_KIND_MAP: Record<string, L3> = {
  light: l3("燈塔與固定燈", "Lighthouse / fixed light", "灯台・固定灯"), lighted_buoy: l3("燈浮標", "Lighted buoy", "灯浮標"), buoy: l3("浮標", "Buoy", "浮標"),
  daybeacon: l3("無燈標誌", "Daybeacon", "無灯標識"), other: l3("其他（風機、雷達標、AIS 等）", "Other (wind turbine, racon, AIS, etc.)", "その他（風車・レーダービーコン・AIS 等）"),
};
const AIRSPACE_KIND_MAP: Record<string, L3> = {
  class_b: l3("B 級管制空域", "Class B airspace", "B 級管制空域"), class_c: l3("C 級管制空域", "Class C airspace", "C 級管制空域"), class_d: l3("D 級管制空域", "Class D airspace", "D 級管制空域"),
  restricted: l3("限制區（R）", "Restricted area (R)", "制限空域（R）"), prohibited: l3("禁航區（P）", "Prohibited area (P)", "飛行禁止空域（P）"), moa: l3("軍事作業區（MOA）", "Military operations area (MOA)", "軍事作戦空域（MOA）"),
  warning: l3("警告區（W）", "Warning area (W)", "警戒空域（W）"), other: l3("警戒區（A）或危險區（D）", "Alert (A) or danger (D) area", "警戒区域（A）または危険区域（D）"),
};
const OCEAN_KIND_MAP: Record<string, L3> = {
  tide: l3("潮位站", "Tide station", "潮位観測所"), lake: l3("五大湖水位站", "Great Lakes water-level station", "五大湖水位観測所"), buoy: l3("浮標站", "Buoy station", "ブイ観測所"), fixed: l3("岸基、固定觀測站", "Coastal / fixed station", "沿岸・固定観測所"),
  platform: l3("油氣平台上的站", "Platform station", "プラットフォーム観測所"), dart: l3("海嘯監測浮標", "Tsunami buoy (DART)", "津波観測ブイ（DART）"), other: l3("其他", "Other", "その他"),
};

const loading = (zh: string, en: string, ja: string) => l3(zh, en, ja);
const US_BASE_SPECS: readonly UsLayerSpec[] = [
  {
    key: "usPowerPlants", file: "us_power_plants.pmtiles", sourceId: "us-power-plants", srcMinzoom: 3, srcMaxzoom: 10, color: "#F2622E", count: 14_325,
    parts: [point("us-power-plants-circle", "plants", 3, propGetter("fuel"), { size: CAPACITY_BANDS })],
    cats: PLANT_CATS, otherColor: "#94a3b8", otherLabel: l3("其他（47）", "Other (47)", "その他（47）"),
    sizeLegend: [CAPACITY_BANDS],
    title: { props: ["name"], fallback: l3("電廠", "Power plant", "発電所") },
    fields: [
      { prop: "fuel", label: l3("主要能源（最大容量）", "Primary fuel (largest capacity)", "主燃料（最大容量）"), map: FUEL_LABELS },
      { prop: "fuels_mix", label: l3("全部能源", "All fuels", "全燃料"), kind: "code" },
      { prop: "capacity_mw", label: l3("裝置容量（運轉中機組）", "Capacity (operable units)", "設備容量（運転中ユニット）"), kind: "num", unit: "MW", digits: 1 },
      { prop: "n_generators", label: l3("機組數", "Generators", "ユニット数"), kind: "num" },
      { prop: "technology", label: l3("技術", "Technology", "技術") },
      { prop: "first_year", label: l3("最早商轉年", "First operating year", "最初の運転開始年"), kind: "year" },
      { prop: "utility_name", label: l3("事業者", "Utility", "事業者") },
      { prop: "sector", label: l3("部門", "Sector", "部門") },
      { prop: "balancing_authority", label: l3("調度區（BA）", "Balancing authority", "需給調整区域（BA）"), kind: "code" },
      ...COUNTY_FIELDS,
    ],
    legendNotes: [
      l3("EIA-860 2025 年版運轉中電廠 14,325 座（≥1 MW）；顏色＝容量最大的能源", "EIA-860 2025 operable plants, 14,325 (≥1 MW); colour = fuel with the largest capacity", "EIA-860 2025 年版の運転中発電所 14,325（≥1 MW）。色＝容量最大の燃料"),
      l3("容量級距：圓圈大小", "Capacity bands shown as circle size", "容量区分は円の大きさ"),
    ],
    popupNotes: [NEAREST], sourceOrg: "U.S. Energy Information Administration, Form EIA-860 (2025)", sourceUrl: "https://www.eia.gov/electricity/data/eia860/",
    license: US_LICENSE_PD, fetchedAt: US_FETCHED_AT, loading: loading("美國電廠載入中", "Loading U.S. power plants", "米国の発電所を読み込み中"),
  },
  {
    key: "usPowerGrid", file: "us_power_grid.pmtiles", sourceId: "us-power-grid", srcMinzoom: 3, srcMaxzoom: 12, color: "#62D9AD", count: 167_925,
    parts: [
      { id: "us-power-lines-line", sourceLayer: "lines", geom: "line", minzoom: 3, cat: propGetter("volt_class"), lineWidth: VOLT_WIDTH },
      point("us-power-substations-circle", "substations", 7, propGetter("volt_class"), { small: true }),
    ],
    cats: VOLT_CATS,
    title: { props: ["name", "owner"], fallback: l3("輸電線／變電所", "Transmission line / substation", "送電線／変電所") },
    fields: [
      { prop: "voltage_kv", label: l3("電壓", "Voltage", "電圧"), kind: "num", unit: "kV" },
      { prop: "line_type", label: l3("型式", "Type", "型式") },
      { prop: "status", label: l3("狀態", "Status", "状態") },
      { prop: "sub_1", label: l3("起點變電所", "From substation", "起点変電所") },
      { prop: "sub_2", label: l3("終點變電所", "To substation", "終点変電所") },
      { prop: "inferred", label: l3("推定路徑", "Inferred", "推定"), kind: "code" },
      { prop: "operator", label: l3("營運者（變電所）", "Operator (substation)", "運営者（変電所）") },
      { prop: "sub_kind", label: l3("變電所類型（OSM）", "Substation type (OSM)", "変電所種別（OSM）"), kind: "code" },
      { prop: "source_date", label: l3("來源日期", "Source date", "出典日"), kind: "code" },
      ...COUNTY_FIELDS,
    ],
    legendNotes: [
      l3("HIFLD 輸電線 94,339 段（約 69 kV 以上）；拉遠只畫 220 kV 以上與直流", "94,339 HIFLD transmission segments (about 69 kV and above); only ≥220 kV and DC when zoomed out", "HIFLD 送電線 94,339 区間（約 69 kV 以上）。縮小時は 220 kV 以上と直流のみ"),
      l3("變電所 73,586 處（放大後顯示）：官方無全國名冊，取自 Overture／OpenStreetMap（ODbL，非官方）；電壓取 OSM 標籤最高值，缺值歸「電壓未知」", "73,586 substations (when zoomed in): no official national register, taken from Overture／OpenStreetMap (ODbL, unofficial); voltage is the highest OSM tag value, missing → unknown", "変電所 73,586 か所（拡大時に表示）：公式の全国名簿がないため Overture／OpenStreetMap（ODbL、非公式）から。電圧は OSM タグの最大値、欠損は「電圧不明」"),
      US_HIFLD_NOTE,
    ],
    popupNotes: [NEAREST], sourceOrg: "HIFLD Electric Power Transmission Lines (archive by SeerAI, CC BY 4.0)", sourceUrl: "https://source.coop/seerai/hifld",
    license: "輸電線 CC BY 4.0（HIFLD 存檔）；變電所 ODbL（© OpenStreetMap contributors，經 Overture）", fetchedAt: US_FETCHED_AT, sourceNotes: [US_HIFLD_NOTE],
    loading: loading("美國輸電網載入中", "Loading U.S. transmission lines", "米国の送電網を読み込み中"),
  },
  {
    key: "usRenewables", file: "us_renewables.pmtiles", sourceId: "us-renewables", srcMinzoom: 3, srcMaxzoom: 13, color: "#F2E085", count: 84_260, heat: { intensity: 3 },
    parts: [
      { id: "us-solar-fill", sourceLayer: "solar", geom: "fill", minzoom: 8, cat: constGetter("solar"), fillOpacity: 0.6 },
      point("us-solar-circle", "solar_points", 3, constGetter("solar")),
      point("us-wind-turbines-circle", "turbines", 4, constGetter("wind"), { small: true }),
    ],
    cats: [
      cat("solar", ["solar"], "#facc15", "大型太陽能場（USPVDB，6,611；放大後畫範圍）", "Utility-scale solar (USPVDB, 6,611; footprints when zoomed in)", "大規模太陽光（USPVDB、6,611。拡大すると範囲）", { radius: 3.5 }),
      cat("wind", ["wind"], "#38bdf8", "風機（USWTDB，77,649；放大後顯示）", "Wind turbine (USWTDB, 77,649; shown when zoomed in)", "風車（USWTDB、77,649。拡大時に表示）", { parts: ["us-wind-turbines-circle"] }),
    ],
    title: { props: ["name", "project"], fallback: l3("再生能源", "Renewables", "再生可能エネルギー") },
    fields: [
      { prop: "energy", label: l3("能源", "Energy", "エネルギー"), map: { solar: l3("太陽能", "Solar", "太陽光"), wind: l3("風力", "Wind", "風力") } },
      { prop: "capacity_mw_ac", label: l3("裝置容量（AC）", "Capacity (AC)", "設備容量（AC）"), kind: "num", unit: "MW", digits: 1 },
      { prop: "turbine_mw", label: l3("單機容量", "Turbine capacity", "単機容量"), kind: "num", unit: "MW", digits: 2 },
      { prop: "project_mw", label: l3("風場容量", "Project capacity", "ウィンドファーム容量"), kind: "num", unit: "MW", digits: 1 },
      { prop: "project_turbines", label: l3("風場機組數", "Turbines in project", "ウィンドファームの基数"), kind: "num" },
      { prop: "hub_height_m", label: l3("輪轂高度", "Hub height", "ハブ高"), kind: "num", unit: "m", digits: 1 },
      { prop: "rotor_diameter_m", label: l3("葉輪直徑", "Rotor diameter", "ロータ直径"), kind: "num", unit: "m", digits: 1 },
      { prop: "manufacturer", label: l3("製造商", "Manufacturer", "メーカー") },
      { prop: "model", label: l3("型號", "Model", "型式"), kind: "code" },
      { prop: "tech", label: l3("技術", "Technology", "技術") },
      { prop: "axis", label: l3("追日方式", "Tracking", "追尾方式") },
      { prop: "agrivoltaic", label: l3("農電共生", "Agrivoltaic", "営農型") },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      { prop: "year", label: l3("商轉年", "Operating year", "運転開始年"), kind: "year" },
      ...COUNTY_FIELDS,
    ],
    legendNotes: [
      l3("USGS／LBNL 風機資料庫 v9.1、大型太陽能資料庫 v4.0（≥1 MW 地面型）；屋頂型太陽能不含", "USGS / LBNL Wind Turbine Database v9.1 and Large-Scale Solar PV Database v4.0 (≥1 MW ground-mounted); rooftop solar excluded", "USGS／LBNL 風車データベース v9.1・大規模太陽光 DB v4.0（≥1 MW 地上設置）。屋根置きは含まない"),
    ],
    popupNotes: [NEAREST], sourceOrg: "USGS／LBNL／ACP U.S. Wind Turbine Database v9.1；USGS／LBNL U.S. Large-Scale Solar PV Database v4.0", sourceUrl: "https://energy.usgs.gov/uswtdb/",
    license: US_LICENSE_PD, fetchedAt: US_FETCHED_AT, loading: loading("美國再生能源載入中", "Loading U.S. renewables", "米国の再生可能エネルギーを読み込み中"),
  },
  {
    key: "usOilGas", file: "us_oil_gas.pmtiles", sourceId: "us-oil-gas", srcMinzoom: 3, srcMaxzoom: 11, color: "#f97316", count: 107_582,
    parts: [
      { id: "us-oil-gas-pipelines-line", sourceLayer: "pipelines", geom: "line", minzoom: 3, cat: propGetter("kind"), lineWidth: { ng_interstate: [0.9, 1.8], ng_intrastate: [0.6, 1.2], hgl: [0.9, 1.8], ocs: [0.5, 1.1] } },
      point("us-oil-gas-wells-circle", "wells", 6, constGetter("well"), { small: true }),
      point("us-oil-gas-facilities-circle", "facilities", 3, propGetter("kind")),
    ],
    cats: OG_FAC_CATS,
    title: { props: ["name", "well_name"], fallback: l3("油氣設施", "Oil & gas facility", "石油・ガス施設"), fallbackBy: { prop: "kind", map: OG_KIND_MAP } },
    fields: [
      { prop: "kind", label: l3("類別", "Type", "種別"), map: OG_KIND_MAP },
      { prop: "company", label: l3("公司、營運者", "Company / operator", "会社・事業者") },
      { prop: "capacity", label: l3("處理量", "Capacity", "処理能力"), kind: "num", digits: 1 },
      { prop: "capacity_unit", label: l3("處理量單位", "Capacity unit", "処理能力の単位"), map: { Mbpd: l3("千桶／日", "thousand bbl/day", "千バレル／日"), MMcfd: l3("百萬立方英尺／日", "million cu ft/day", "百万立方フィート／日") } },
      { prop: "functions", label: l3("功能", "Functions", "機能") },
      { prop: "status", label: l3("狀態", "Status", "状態") },
      { prop: "well_type", label: l3("井別", "Well type", "井戸種別") },
      { prop: "api", label: l3("API 井號", "API number", "API 番号"), kind: "code" },
      { prop: "spud_date", label: l3("開鑽日", "Spud date", "掘削開始日"), kind: "code" },
      { prop: "install_date", label: l3("安裝日", "Install date", "設置日"), kind: "code" },
      { prop: "depth_ft", label: l3("井深", "Depth", "深度"), kind: "num", unit: "ft" },
      { prop: "segment_num", label: l3("管段編號", "Segment no.", "区間番号"), kind: "code" },
      { prop: "origin", label: l3("資料來源", "Source", "出典"), map: ORIGIN_MAP },
      ...COUNTY_FIELDS,
    ],
    legendNotes: [
      l3("陸上設施與管線為 HIFLD 存檔（原始 EIA，停在 2025-08）；外海平台、井、管線為 BOEM／BSEE 現行資料", "Onshore facilities and pipelines are the HIFLD archive (original EIA, frozen 2025-08); offshore platforms, wells and pipelines are current BOEM / BSEE data", "陸上施設・パイプラインは HIFLD アーカイブ（元 EIA、2025-08 停止）。海洋プラットフォーム・井戸・パイプラインは BOEM／BSEE の現行データ"),
      l3("陸域油氣井屬各州職權，另見「州油氣井」圖層；原油管線不在 HIFLD 存檔內", "Onshore wells are under state jurisdiction — see the \"State oil & gas wells\" layer; crude oil pipelines are not in the HIFLD archive", "陸上の油ガス井は州の所管（「州別油ガス井」レイヤー参照）。原油パイプラインは HIFLD アーカイブにない"),
    ],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: "HIFLD archive by SeerAI (CC BY 4.0; original EIA); BOEM／BSEE via MarineCadastre.gov", sourceUrl: "https://source.coop/seerai/hifld",
    license: l3("逐列：HIFLD 存檔 CC BY 4.0／BOEM 聯邦作品", "Per record: HIFLD archive CC BY 4.0 / BOEM U.S. Government Work", "レコード別：HIFLD アーカイブ CC BY 4.0／BOEM 連邦著作物"), fetchedAt: US_FETCHED_AT, sourceNotes: [US_HIFLD_NOTE],
    loading: loading("美國油氣設施載入中", "Loading U.S. oil & gas", "米国の石油・ガス施設を読み込み中"),
  },
  {
    key: "usTransportHubs", file: "us_transport_hubs.pmtiles", sourceId: "us-transport-hubs", srcMinzoom: 3, srcMaxzoom: 10, color: "#38bdf8", count: 19_092,
    parts: [point("us-hubs-circle", "hubs", 3, hubGetter)],
    cats: HUB_CATS, defaultCats: ["commercial", "port", "public_airport"],
    title: { props: ["name"], fallback: l3("交通樞紐", "Transport hub", "交通拠点"), fallbackBy: { prop: "kind", map: HUB_KIND_MAP } },
    fields: [
      { prop: "kind", label: l3("類別", "Type", "種別"), map: HUB_KIND_MAP },
      { prop: "faa_id", label: l3("FAA 代碼", "FAA ID", "FAA コード"), kind: "code" },
      { prop: "icao_id", label: l3("ICAO 代碼", "ICAO ID", "ICAO コード"), kind: "code" },
      { prop: "use", label: l3("用途", "Use", "用途"), map: { public: l3("公用", "Public use", "公共用"), private: l3("私用", "Private use", "私用") } },
      { prop: "ownership", label: l3("所有權", "Ownership", "所有"), map: { public: l3("公有", "Public", "公有"), private: l3("私有", "Private", "私有"), air_force: l3("空軍", "Air Force", "空軍"), navy: l3("海軍", "Navy", "海軍"), army: l3("陸軍", "Army", "陸軍"), coast_guard: l3("海岸防衛隊", "Coast Guard", "沿岸警備隊") } },
      { prop: "far139", label: l3("FAR 139 認證", "FAR 139 certificate", "FAR 139 認証"), kind: "code" },
      { prop: "city", label: l3("城市", "City", "都市") },
      { prop: "elev_ft", label: l3("標高", "Elevation", "標高"), kind: "num", unit: "ft" },
      { prop: "usace_rank", label: l3("USACE 貨運排名", "USACE tonnage rank", "USACE 貨物量順位"), kind: "num" },
      { prop: "tons_total", label: l3("貨運量（短噸）", "Total tonnage (short tons)", "貨物量（ショートトン）"), kind: "num" },
      { prop: "tons_foreign", label: l3("國際貨運量", "Foreign tonnage", "外国貨物量"), kind: "num" },
      ...COUNTY_FIELDS,
    ],
    legendNotes: [
      l3("FAA 營運中航空設施 18,947（私用占多數，預設只開商業客運、公用機場與港口）＋USACE 主要港口 145", "18,947 operating FAA aviation facilities (mostly private; default shows commercial, public airports and ports) + 145 USACE principal ports", "FAA 運用中の航空施設 18,947（大半が私用。既定は商業・公共用空港と港湾）＋USACE 主要港湾 145"),
    ],
    popupNotes: [NEAREST], sourceOrg: "FAA NASR via BTS NTAD (Aviation Facilities); U.S. Army Corps of Engineers (Principal Ports)", sourceUrl: "https://geodata.bts.gov/",
    license: US_LICENSE_PD, fetchedAt: US_FETCHED_AT, loading: loading("美國機場與港口載入中", "Loading U.S. airports and ports", "米国の空港・港湾を読み込み中"),
  },
  {
    key: "usStations", file: "us_stations.pmtiles", sourceId: "us-stations", srcMinzoom: 5, srcMaxzoom: 11, color: "#f59e0b", count: 582_087,
    parts: [point("us-stations-circle", "stops", 5, propGetter("mode"))],
    cats: STATION_CATS,
    title: { props: ["name"], fallback: l3("大眾運輸站", "Transit stop", "公共交通の停留所") },
    fields: [
      { prop: "mode", label: l3("運具", "Mode", "モード"), map: STATION_MODE_MAP },
      { prop: "mode_text", label: l3("運具（原文）", "Mode (source)", "モード（原文）"), kind: "code" },
      { prop: "stop_code", label: l3("站碼", "Stop code", "停留所コード"), kind: "code" },
      { prop: "station", label: l3("車站（含多個月台）", "Station (parent)", "駅（親）"), map: { station: l3("是", "Yes", "はい") } },
      { prop: "wheelchair", label: l3("輪椅可上下", "Wheelchair boarding", "車いす乗降"), map: { yes: l3("可", "Yes", "可"), no: l3("不可", "No", "不可") } },
      { prop: "ntd_id", label: l3("業者（NTD ID）", "Agency (NTD ID)", "事業者（NTD ID）"), kind: "code" },
      { prop: "city", label: l3("城市", "City", "都市") },
      { prop: "download_date", label: l3("GTFS 下載日", "GTFS download date", "GTFS 取得日"), kind: "code" },
      ...COUNTY_FIELDS,
    ],
    legendNotes: [
      l3("BTS National Transit Map（各業者 GTFS 彙整）＋Amtrak 車站；公車站 55 萬處放大後顯示", "BTS National Transit Map (agency GTFS) + Amtrak stations; 555,000 bus stops appear when zoomed in", "BTS National Transit Map（事業者 GTFS 集約）＋Amtrak 駅。バス停 55 万件は拡大時に表示"),
      l3("未上傳 GTFS 的業者沒有資料（未涵蓋，不是沒有站）", "Agencies that did not submit GTFS have no data (not covered, not absent)", "GTFS 未提出の事業者はデータなし（未収録で、停留所がないわけではない）"),
    ],
    popupNotes: [NEAREST], sourceOrg: "BTS National Transit Map Stops (CC BY 3.0 US; transit agency GTFS); BTS NTAD Amtrak Stations", sourceUrl: "https://geodata.bts.gov/",
    license: l3("逐列：NTM CC BY 3.0 US／Amtrak 公有領域", "Per record: NTM CC BY 3.0 US / Amtrak public domain", "レコード別：NTM CC BY 3.0 US／Amtrak パブリックドメイン"), fetchedAt: US_FETCHED_AT,
    loading: loading("美國大眾運輸站載入中", "Loading U.S. transit stops", "米国の公共交通停留所を読み込み中"),
  },
  {
    key: "usRailLines", file: "us_rail_lines.pmtiles", sourceId: "us-rail-lines", srcMinzoom: 3, srcMaxzoom: 12, color: "#a78bfa", count: 235_645,
    parts: [{ id: "us-rail-lines-line", sourceLayer: "rail", geom: "line", minzoom: 3, cat: railGetter, lineWidth: RAIL_WIDTH }],
    cats: RAIL_CATS, defaultCats: ["main", "transit", "branch", "other"],
    title: { props: ["owner"], fallback: l3("鐵路", "Railway", "鉄道") },
    fields: [
      { prop: "net", label: l3("路網分類", "Network", "路線区分"), map: NET_MAP },
      { prop: "owner", label: l3("所有鐵路公司", "Owner", "所有鉄道会社"), kind: "code" },
      { prop: "trackage_rights", label: l3("通行權公司", "Trackage rights", "線路使用権"), kind: "code" },
      { prop: "passenger", label: l3("客運", "Passenger", "旅客"), kind: "code" },
      { prop: "tracks", label: l3("股道數", "Tracks", "線路数"), kind: "num" },
      { prop: "stracnet", label: l3("國防鐵路網（STRACNET）", "STRACNET", "国防鉄道網（STRACNET）"), kind: "code" },
      { prop: "yard", label: l3("調車場", "Yard", "操車場") },
      { prop: "miles", label: l3("段長", "Segment length", "区間長"), kind: "num", unit: "mi", digits: 2 },
      ...COUNTY_FIELDS,
    ],
    legendNotes: [l3("FRA 北美鐵路網 235,645 段；拉遠只畫幹線", "FRA North American Rail Network, 235,645 segments; main lines only when zoomed out", "FRA 北米鉄道網 235,645 区間。縮小時は幹線のみ")],
    popupNotes: [], sourceOrg: "FRA North American Rail Network Lines (via BTS NTAD)", sourceUrl: "https://geodata.bts.gov/datasets/usdot::north-american-rail-network-lines",
    license: US_LICENSE_PD, fetchedAt: US_FETCHED_AT, loading: loading("美國鐵路網載入中", "Loading U.S. rail network", "米国の鉄道網を読み込み中"),
  },
  {
    key: "usHighways", file: "us_highways.pmtiles", sourceId: "us-highways", srcMinzoom: 3, srcMaxzoom: 12, color: "#ef4444", count: 482_407,
    parts: [{ id: "us-highways-line", sourceLayer: "roads", geom: "line", minzoom: 3, cat: propGetter("road_class"), lineWidth: ROAD_WIDTH }],
    cats: ROAD_CATS,
    title: { props: ["sign", "name"], fallback: l3("國家公路系統", "National Highway System", "国家道路網") },
    fields: [
      { prop: "name", label: l3("路名", "Name", "道路名"), unlessSameAs: "sign" },
      { prop: "road_class", label: l3("功能分類", "Functional class", "機能分類"), map: ROAD_CLASS_MAP },
      { prop: "sign_type", label: l3("路線系統", "Route system", "路線系統"), map: SIGN_TYPE_MAP },
      { prop: "lanes", label: l3("直行車道數", "Through lanes", "直進車線数"), kind: "num" },
      { prop: "speed_limit_mph", label: l3("速限", "Speed limit", "制限速度"), kind: "num", unit: "mph" },
      { prop: "aadt", label: l3("年平均日交通量（AADT）", "AADT", "年平均日交通量（AADT）"), kind: "num" },
      { prop: "aadt_truck", label: l3("貨車 AADT", "Truck AADT", "トラック AADT"), kind: "num" },
      { prop: "data_year", label: l3("交通量年份", "Data year", "交通量の年"), kind: "year" },
      { prop: "miles", label: l3("段長", "Segment length", "区間長"), kind: "num", unit: "mi", digits: 2 },
      ...COUNTY_FIELDS,
    ],
    legendNotes: [l3("FHWA 國家公路系統（NHS，2025-08 版）；拉遠只畫州際公路；交通量為各州回報年份，非同一年", "FHWA National Highway System (2025-08); only Interstates when zoomed out; traffic counts are from each state's reporting year", "FHWA 国家道路網（NHS、2025-08 版）。縮小時は州間高速のみ。交通量は州ごとの報告年")],
    popupNotes: [], sourceOrg: "FHWA National Highway System (via BTS NTAD)", sourceUrl: "https://geodata.bts.gov/datasets/usdot::national-highway-system",
    license: US_LICENSE_PD, fetchedAt: US_FETCHED_AT, loading: loading("美國國家公路系統載入中", "Loading U.S. National Highway System", "米国の国家道路網を読み込み中"),
  },
  {
    key: "usStateWells", file: "us_state_wells.pmtiles", sourceId: "us-state-wells", srcMinzoom: 6, srcMaxzoom: 12, color: "#f59e0b", count: 2_216_726,
    parts: [point("us-state-wells-circle", "wells", 6, propGetter("status_class"), { small: true })],
    cats: WELL_STATUS_CATS, otherColor: "#94a3b8", otherLabel: l3("其他、狀態不明", "Other / unknown status", "その他・状態不明"),
    defaultCats: ["active", "inactive", "permitted"],
    title: { props: ["operator"], fallback: l3("油氣井", "Oil / gas well", "石油・ガス井") },
    fields: [
      { prop: "src_state", label: l3("資料來源州", "Source state", "出典州"), kind: "code" },
      { prop: "status_text", label: l3("狀態（州原文）", "Status (state wording)", "状態（州の原文）") },
      { prop: "well_type", label: l3("井別（州原文）", "Well type (state wording)", "井戸種別（州の原文）") },
      { prop: "api", label: l3("API 井號／許可號", "API / permit number", "API 番号・許可番号"), kind: "code" },
      { prop: "date", label: l3("日期（開鑽或完井，依州）", "Date (spud or completion, by state)", "日付（掘削開始または完成、州による）"), kind: "code" },
      ...COUNTY_FIELDS,
    ],
    legendNotes: [
      l3("州子層：AK、AR、CA、FL、ID、IL、KS、KY、MO、MT、NV、OH、OK、PA、UT、VA、WA、WY 共 18 州；其他州未涵蓋（不是沒有井）", "State sub-layers: AK, AR, CA, FL, ID, IL, KS, KY, MO, MT, NV, OH, OK, PA, UT, VA, WA, WY (18 states); other states not covered (not \"no wells\")", "州サブレイヤー：AK, AR, CA, FL, ID, IL, KS, KY, MO, MT, NV, OH, OK, PA, UT, VA, WA, WY (18 states)。その他の州は未収録（井戸がないわけではない）"),
      l3("每州各自來源與日期；狀態依各州原文以關鍵字歸類，原文在彈窗；預設只開使用中、停用、已核准", "Each state has its own source and date; status is grouped from each state's wording (original in popup); by default only active, inactive and permitted are shown", "州ごとに出典・日付が異なる。状態は州の原文からキーワードで分類（原文はポップアップ）。既定は稼働・休止・許可のみ表示"),
      l3("伊利諾、堪薩斯的狀態是州的井分類（含歷史分類），不一定是現況；奧克拉荷馬有 15,098 口沒有座標未收；奧克拉荷馬 Osage 郡由聯邦（BIA）管理，州資料幾乎沒有（未涵蓋，不是沒有井）；奧克拉荷馬只翻譯能對證的狀態代碼，其餘（如 NE、EX）歸「其他」", "Illinois and Kansas statuses are the state's well classification (partly historical), not necessarily current; 15,098 Oklahoma wells have no coordinates and are omitted; Osage County, OK is federally (BIA) regulated and largely absent from state data (not covered, not zero); unverified Oklahoma status codes (e.g. NE, EX) fall under Other", "イリノイ・カンザスの状態は州の井戸分類（履歴を含む）で現況とは限らない。オクラホマの座標なし 15,098 本は未収録。オクラホマ州オーセージ郡は連邦（BIA）管轄で州データにほぼ無い（未収録、0 ではない）。確認できないオクラホマの状態コード（NE、EX など）は「その他」"),
      l3("授權未明示（各州服務未載明）；不收井名與地主名", "License not stated by the state services; well and landowner names are omitted", "ライセンス未明示（州のサービスに記載なし）。井戸名・地主名は収録しない"),
    ],
    popupNotes: [NEAREST], sourceOrg: "State oil and gas regulators (AOGCC, AOGC, CalGEM, FDEP, IDL, ISGS, KGS, KY EEC, MGS, MBOGC, NDOM, ODNR, OCC, PA DEP, UT DOGM, VA DGO, WA DNR, WOGCC)", sourceUrl: "https://github.com/ianlkl11234s/taipei-gis-analytics/blob/master/docs/topic-research/united_states_opendata/states/state_matrix.csv",
    license: l3("授權未明示（各州）", "License not stated (per state)", "ライセンス未明示（州ごと）"), fetchedAt: US_FETCHED_AT,
    loading: loading("美國州油氣井載入中", "Loading U.S. state oil & gas wells", "米国の州別油ガス井を読み込み中"),
  },
  // ═════════ 2026-12-15 補洞：航標、海象站、渡輪航線、Amtrak 路線 ═════════
  {
    key: "usNavAids", file: "us_aton.pmtiles", sourceId: "us-aton", srcMinzoom: 3, srcMaxzoom: 11, color: "#f59e0b", count: 49_463, fetchedAt: US_FILL_FETCHED_AT,
    parts: [
      point("us-aton-major-lights-circle", "major_lights", 3, propGetter("kind")),
      point("us-aton-lights-circle", "lights", 6, propGetter("kind")),
      point("us-aton-lighted-buoys-circle", "lighted_buoys", 7, propGetter("kind"), { small: true }),
      point("us-aton-buoys-circle", "buoys", 8, propGetter("kind"), { small: true }),
      point("us-aton-marks-circle", "marks", 9, propGetter("kind"), { small: true }),
    ],
    cats: [
      cat("light", ["light"], "#f59e0b", "燈塔與固定燈（14,635；拉遠只畫燈程 ≥ 10 海浬的 407 處）", "Lighthouses and fixed lights (14,635; zoomed out shows only the 407 with range ≥ 10 nmi)", "灯台・固定灯（14,635。縮小時は光達距離 10 海里以上の 407 か所のみ）", { radius: 3.5 }),
      cat("lighted_buoy", ["lighted_buoy"], "#fb7185", "燈浮標（6,990；放大後顯示）", "Lighted buoys (6,990; shown when zoomed in)", "灯浮標（6,990。拡大時に表示）", { radius: 2.6 }),
      cat("buoy", ["buoy"], "#2dd4bf", "浮標（10,757；放大後顯示）", "Buoys (10,757; shown when zoomed in)", "浮標（10,757。拡大時に表示）", { radius: 2.4 }),
      cat("daybeacon", ["daybeacon"], "#a78bfa", "無燈標誌（15,967；放大後顯示）", "Daybeacons (15,967; shown when zoomed in)", "無灯標識（15,967。拡大時に表示）", { radius: 2.2 }),
      cat("other", ["other"], "#94a3b8", "其他（風機、雷達標、AIS、橋梁標誌等，1,114；放大後顯示）", "Other (wind turbines, racons, AIS, bridge marks, etc.; 1,114; shown when zoomed in)", "その他（風車・レーダービーコン・AIS・橋梁標識等、1,114。拡大時に表示）", { radius: 2.2 }),
    ],
    title: { props: ["name"], fallback: l3("航標", "Aid to navigation", "航路標識"), fallbackBy: { prop: "kind", map: NAV_KIND_MAP } },
    fields: [
      { prop: "kind", label: l3("類別", "Type", "種別"), map: NAV_KIND_MAP },
      { prop: "chr", label: l3("燈質", "Light characteristic", "灯質"), kind: "code" },
      { prop: "height_ft", label: l3("燈高", "Height", "灯高"), kind: "num", unit: "ft" },
      { prop: "range_nm", label: l3("燈程", "Range", "光達距離"), kind: "num", unit: l3("海浬", "nmi", "海里") },
      { prop: "structure", label: l3("結構", "Structure", "構造") },
      { prop: "ll_no", label: l3("Light List 編號", "Light List number", "Light List 番号"), kind: "code" },
      ...COUNTY_FIELDS,
    ],
    legendNotes: [
      l3("美國海岸防衛隊航標 49,463 處（NOAA MarineCadastre 發布，檔案 2025-11-25；來源 51,443 筆，去掉重複、屬地與境外後）；不可用於航行，以官方 Light List 與海圖為準", "49,463 U.S. Coast Guard aids to navigation (published by NOAA MarineCadastre, file of 2025-11-25; from 51,443 source rows after removing duplicates, territories and foreign points); not for navigation — use the official Light List and charts", "米国沿岸警備隊の航路標識 49,463 か所（NOAA MarineCadastre 公開、2025-11-25 版。元 51,443 件から重複・属領・外国を除いた数）。航行には使用不可。公式 Light List と海図を参照"),
      l3("資料只涵蓋 31 州（海岸、五大湖、部分內河）；其餘 20 州沒有紀錄（未涵蓋，不代表沒有航標）；備註欄不收", "Only 31 states have records (coasts, Great Lakes, some inland waterways); the other 20 have none in this file (not covered); remarks are omitted", "データがあるのは 31 州（沿岸・五大湖・一部内陸水路）。残り 20 州は記録なし（未収録）。備考欄は収録しない"),
      l3("屬地（波多黎各、關島等）另有國別面板；名稱結尾 (C) 的加拿大航標 303、境外點（含巴哈馬、加拿大水域）275、同名同座標同屬性的重複列 698 已排除", "Territories (Puerto Rico, Guam, etc.) have their own country panels; excluded: 303 Canadian aids marked (C), 275 foreign points (incl. Bahamas and Canadian waters) and 698 duplicate rows with the same name, position and attributes", "属領（プエルトリコ・グアム等）は別の国パネル。除外：名称末尾 (C) のカナダの標識 303、外国の点 275（バハマ・カナダ水域を含む）、同名・同位置・同属性の重複 698"),
    ],
    popupNotes: [NEAREST, NOT_IN_COUNTY], sourceOrg: "U.S. Coast Guard Aids to Navigation via NOAA MarineCadastre.gov", sourceUrl: "https://marinecadastre.gov/downloads/data/mc/AtoN.zip",
    license: US_LICENSE_PD, loading: loading("美國航標載入中", "Loading U.S. aids to navigation", "米国の航路標識を読み込み中"),
  },
  {
    key: "usOceanStations", file: "us_ocean_stations.pmtiles", sourceId: "us-ocean-stations", srcMinzoom: 3, srcMaxzoom: 10, color: "#60a5fa", count: 1_092, fetchedAt: US_FILL_FETCHED_AT,
    parts: [point("us-ocean-stations-circle", "stations", 3, propGetter("kind"))],
    cats: [
      cat("tide", ["tide"], "#60a5fa", "潮位站（NOAA CO-OPS，225）", "Tide stations (NOAA CO-OPS, 225)", "潮位観測所（NOAA CO-OPS、225）", { radius: 4 }),
      cat("lake", ["lake"], "#38e8c8", "五大湖水位站（NOAA CO-OPS，50）", "Great Lakes water-level stations (NOAA CO-OPS, 50)", "五大湖水位観測所（NOAA CO-OPS、50）", { radius: 4 }),
      cat("buoy", ["buoy"], "#e879f9", "浮標站（285）", "Buoy stations (285)", "ブイ観測所（285）", { radius: 4 }),
      cat("fixed", ["fixed"], "#a3e635", "岸基、固定觀測站（469）", "Coastal / fixed stations (469)", "沿岸・固定観測所（469）", { radius: 3 }),
      cat("platform", ["platform"], "#fb923c", "油氣平台上的站（31）", "Stations on oil & gas platforms (31)", "石油・ガスプラットフォーム上の観測所（31）", { radius: 3.5 }),
      cat("dart", ["dart"], "#f87171", "海嘯監測浮標（DART，12）", "Tsunami buoys (DART, 12)", "津波観測ブイ（DART、12）", { radius: 4.5 }),
      cat("other", ["other"], "#94a3b8", "其他（20）", "Other (20)", "その他（20）", { radius: 3 }),
    ],
    title: { props: ["name"], fallback: l3("海象站", "Ocean station", "海象観測所"), fallbackBy: { prop: "kind", map: OCEAN_KIND_MAP } },
    fields: [
      { prop: "kind", label: l3("類別", "Type", "種別"), map: OCEAN_KIND_MAP },
      { prop: "station_id", label: l3("站號", "Station ID", "観測所番号"), kind: "code" },
      { prop: "network", label: l3("觀測網或計畫", "Network / program", "観測網・プログラム"), kind: "code" },
      { prop: "owner", label: l3("營運單位", "Operator", "運営機関") },
      { prop: "ndbc_met", label: l3("氣象觀測", "Meteorological data", "気象観測"), map: YES_NO_MAP },
      { prop: "ndbc_currents", label: l3("海流觀測", "Currents data", "海流観測"), map: YES_NO_MAP },
      { prop: "ndbc_wq", label: l3("水質觀測", "Water-quality data", "水質観測"), map: YES_NO_MAP },
      ...COUNTY_FIELDS,
    ],
    legendNotes: [
      l3("只有站點目錄，不含即時值：潮位站與五大湖水位站取自 NOAA CO-OPS 水位站清單 302 站（1,092 站中 275 站來自此清單），浮標與固定站取自 NDBC 現役站清單 1,357 站", "Station directory only, no live values: 302 NOAA CO-OPS water-level stations (tide and Great Lakes) and 1,357 NDBC active stations in the source lists", "観測所の目録のみで、リアルタイム値はない。NOAA CO-OPS 水位観測所 302（潮位と五大湖）、NDBC 稼働観測所 1,357 が元の一覧"),
      l3("NDBC 清單包含 IOOS 區域協會、國家公園、大學等夥伴營運的站，不全是 NOAA 自有；只收離 50 州海岸 350 km 內者（屬地、加拿大、墨西哥、赤道與遠洋站不收）", "The NDBC list includes stations run by partners (IOOS associations, national parks, universities), not only NOAA; only stations within 350 km of the 50 states' coasts are shown (territories, Canada, Mexico, equatorial and open-ocean stations excluded)", "NDBC の一覧には IOOS 地域協会・国立公園・大学などパートナー運営の観測所も含まれる。50 州の海岸から 350 km 以内のみ表示（属領・カナダ・メキシコ・赤道・遠洋は除外）"),
      l3("NDBC 轉載的 CO-OPS 站與水位站 500 m 內者已去重（216 站）", "NDBC entries re-listing a CO-OPS station within 500 m of a water-level station are de-duplicated (216)", "水位観測所から 500 m 以内にある NDBC 転載の CO-OPS 観測所は重複除去（216）"),
    ],
    popupNotes: [NEAREST, NOT_IN_COUNTY], sourceOrg: "NOAA CO-OPS Metadata API; NOAA National Data Buoy Center active stations", sourceUrl: "https://api.tidesandcurrents.noaa.gov/mdapi/prod/",
    license: US_LICENSE_PD, loading: loading("美國潮位站與浮標站載入中", "Loading U.S. tide and buoy stations", "米国の潮位・ブイ観測所を読み込み中"),
  },
  {
    key: "usFerryRoutes", file: "us_ferry_routes.pmtiles", sourceId: "us-ferry-routes", srcMinzoom: 3, srcMaxzoom: 12, color: "#f97316", count: 534, fetchedAt: US_FILL_FETCHED_AT,
    parts: [{ id: "us-ferry-routes-line", sourceLayer: "routes", geom: "line", minzoom: 3, cat: propGetter("vehicle_class"), lineWidth: { vehicle: [1.4, 2.6], passenger: [1.4, 2.6], unknown: [1.4, 2.6] }, lowZoomLine: { zoom: 3, width: 3.6, opacity: 1 } }],
    cats: [
      cat("vehicle", ["vehicle"], "#f97316", "載車航線（汽車渡輪，197）", "Vehicle ferry routes (197)", "車両航送の航路（197）"),
      cat("passenger", ["passenger"], "#22d3ee", "僅載客航線（169）", "Passenger-only routes (169)", "旅客のみの航路（169）"),
      cat("unknown", ["unknown"], "#94a3b8", "載車數未回報（168）", "Vehicle count not reported (168)", "車両数が未報告（168）"),
    ],
    title: { props: ["name"], fallback: l3("渡輪航線", "Ferry route", "フェリー航路") },
    fields: [
      { prop: "operator", label: l3("營運者", "Operator", "運航事業者") },
      { prop: "vehicle_class", label: l3("載運", "Carries", "輸送対象"), map: { vehicle: l3("載車（含載客）", "Vehicles (and passengers)", "車両（旅客含む）"), passenger: l3("僅載客", "Passengers only", "旅客のみ"), unknown: l3("載車數未回報", "Vehicle count not reported", "車両数が未報告") } },
      { prop: "passengers", label: l3("年載客（2019，去回程合計）", "Passengers per year (2019, both directions combined)", "年間旅客数（2019）"), kind: "num" },
      { prop: "vehicles", label: l3("年載車（2019，去回程合計）", "Vehicles per year (2019, both directions combined)", "年間車両数（2019）"), kind: "num" },
      { prop: "avg_daily_pax", label: l3("日均載客（去回程合計）", "Average daily passengers (both directions combined)", "日平均旅客数"), kind: "num" },
      { prop: "trips_year", label: l3("年航次（去回程合計）", "Trips per year (both directions combined)", "年間運航回数"), kind: "num" },
      { prop: "trip_min", label: l3("平均航行時間", "Average trip time", "平均所要時間"), kind: "num", unit: l3("分鐘", "min", "分") },
      { prop: "length_mi", label: l3("航段長度", "Segment length", "区間長"), kind: "num", unit: "mi", digits: 1 },
      { prop: "season", label: l3("營運季節（月/日）", "Operating season (month/day)", "運航期間（月/日）"), kind: "code" },
    ],
    legendNotes: [
      l3("BTS 全國渡輪營運者普查（NCFO）：資料到 2020-12-31，載客與載車為 2019 年數字；只含有回覆的營運者，之後停航或新增的航線不在內", "BTS National Census of Ferry Operators (NCFO): data through 2020-12-31, passenger and vehicle counts are for 2019; responding operators only — routes stopped or added since are not included", "BTS 全国フェリー事業者センサス（NCFO）：2020-12-31 までのデータ、旅客・車両数は 2019 年。回答した事業者のみで、その後の休止・新設は含まない"),
      l3("534 條航線：來源 936 筆去程與回程各一筆，同營運者、同兩端、同載運類別者合併（401 條由 2 筆以上合成），年載客、年載車、日均載客、年航次為去回程合計；約 3 成沒有回報載客量（留空，不是 0）；屬地航段（波多黎各、美屬維京、美屬薩摩亞）不含", "534 routes: the source lists 936 records, one per direction; records with the same operator, the same two ends and the same vehicle class are merged (401 routes combine 2+ records), and passengers, vehicles, daily passengers and trips are both directions combined; about 30% did not report passengers (left blank, not 0); territory segments (Puerto Rico, U.S. Virgin Islands, American Samoa) excluded", "534 航路：出典の 936 件は往路・復路が別々の記録で、同一事業者・同一両端・同一の輸送種別を合併（401 航路が 2 件以上の合成）。旅客数・車両数・日平均旅客数・運航回数は往復の合計。約 3 割は旅客数が未報告（空欄で 0 ではない）。属領の区間（プエルトリコ・米領バージン諸島・米領サモア）は除外"),
      l3("線只是起訖點間的示意航跡，不是實際航道", "Lines are schematic tracks between terminals, not actual shipping lanes", "線は発着地間の概略の航跡で、実際の航路ではない"),
    ],
    popupNotes: [], sourceOrg: "U.S. DOT Bureau of Transportation Statistics, NTAD Ferry Routes (NCFO)", sourceUrl: "https://geodata.bts.gov/datasets/usdot::ferry-routes",
    license: US_LICENSE_PD, loading: loading("美國渡輪航線載入中", "Loading U.S. ferry routes", "米国のフェリー航路を読み込み中"),
  },
  {
    key: "usAmtrakRoutes", file: "us_amtrak_routes.pmtiles", sourceId: "us-amtrak-routes", srcMinzoom: 3, srcMaxzoom: 12, color: "#3b82f6", count: 49, fetchedAt: US_FILL_FETCHED_AT,
    parts: [{ id: "us-amtrak-routes-line", sourceLayer: "routes", geom: "line", minzoom: 3, cat: constGetter("amtrak"), lineWidth: { amtrak: [1.8, 3.4] } }],
    cats: [cat("amtrak", ["amtrak"], "#3b82f6", "Amtrak 客運路線（49 條）", "Amtrak passenger routes (49)", "Amtrak 旅客路線（49 路線）")],
    title: { props: ["name"], fallback: l3("Amtrak 路線", "Amtrak route", "Amtrak 路線") },
    fields: [{ prop: "url", label: l3("Amtrak 路線頁", "Amtrak route page", "Amtrak 路線ページ"), kind: "code" }],
    legendNotes: [
      l3("BTS／FRA 的 Amtrak 49 條路線，每條一個單線幾何（共用軌道的路線互相重疊）；畫在「鐵路網」之上", "49 Amtrak routes from BTS / FRA, one line per route (routes sharing track overlap); drawn above the rail network", "BTS／FRA の Amtrak 49 路線。1 路線 1 本の線（線路共用区間は重なる）。「鉄道網」の上に描画"),
      l3("座標簡化至約 20 m；來源 2026-05-12 更新；車站在「大眾運輸站」層", "Geometry simplified to about 20 m; source updated 2026-05-12; stations are in the \"Transit Stops\" layer", "座標は約 20 m に簡略化。出典は 2026-05-12 更新。駅は「公共交通停留所」レイヤー"),
    ],
    popupNotes: [], sourceOrg: "U.S. DOT Bureau of Transportation Statistics, NTAD Amtrak Routes (source: FRA North American Rail Network)", sourceUrl: "https://geodata.bts.gov/datasets/usdot::amtrak-routes",
    license: US_LICENSE_PD, loading: loading("美國 Amtrak 路線載入中", "Loading U.S. Amtrak routes", "米国の Amtrak 路線を読み込み中"),
  },
  {
    key: "usAirspace", file: "us_airspace.pmtiles", sourceId: "us-airspace", srcMinzoom: 3, srcMaxzoom: 11, color: "#3b82f6", count: 2_783, fetchedAt: US_FILL_FETCHED_AT,
    parts: [
      { id: "us-airspace-fill", sourceLayer: "areas", geom: "fill", minzoom: 3, cat: propGetter("kind"), fillOpacity: 0.28, lowZoomHalo: { maxzoom: 7, width: [3, 1.5], blur: [2, 1], opacity: 0.8 } },
      { id: "us-airspace-line", sourceLayer: "areas", geom: "line", minzoom: 5, cat: propGetter("kind"),
        lineWidth: { class_b: [1, 2], class_c: [1, 2], class_d: [1, 2], restricted: [1, 2], prohibited: [1.4, 2.4], moa: [0.8, 1.6], warning: [0.8, 1.6], other: [0.8, 1.6] } },
    ],
    cats: [
      cat("class_b", ["class_b"], "#3b82f6", "B 級管制空域（大型機場，369）", "Class B airspace (large airports, 369)", "B 級管制空域（大型空港、369）"),
      cat("class_c", ["class_c"], "#d946ef", "C 級管制空域（中型機場，333）", "Class C airspace (medium airports, 333)", "C 級管制空域（中規模空港、333）"),
      cat("class_d", ["class_d"], "#14b8a6", "D 級管制空域（有塔台機場，568）", "Class D airspace (towered airports, 568)", "D 級管制空域（管制塔のある空港、568）"),
      cat("restricted", ["restricted"], "#ef4444", "限制區 R（549）", "Restricted areas R (549)", "制限空域 R（549）"),
      cat("prohibited", ["prohibited"], "#fb7185", "禁航區 P（13）", "Prohibited areas P (13)", "飛行禁止空域 P（13）"),
      cat("moa", ["moa"], "#a3e635", "軍事作業區 MOA（711）", "Military operations areas MOA (711)", "軍事作戦空域 MOA（711）"),
      cat("warning", ["warning"], "#f59e0b", "警告區 W（201）", "Warning areas W (201)", "警戒空域 W（201）"),
      cat("other", ["other"], "#94a3b8", "警戒 A、危險 D 區（39）", "Alert A and danger D areas (39)", "警戒区域 A・危険区域 D（39）"),
    ],
    title: { props: ["name"], fallback: l3("空域", "Airspace", "空域") },
    fields: [
      { prop: "kind", label: l3("類別", "Type", "種別"), map: AIRSPACE_KIND_MAP },
      { prop: "ident", label: l3("機場識別碼", "Airport identifier", "空港識別子"), kind: "code" },
      { prop: "lower", label: l3("下限高度", "Lower limit", "下限高度"), kind: "code" },
      { prop: "upper", label: l3("上限高度", "Upper limit", "上限高度"), kind: "code" },
      { prop: "hours", label: l3("使用時段", "Hours", "使用時間") },
      { prop: "city", label: l3("所在城市", "City", "都市") },
      { prop: "agency", label: l3("管制機關", "Controlling agency", "管制機関") },
    ],
    legendNotes: [
      l3("僅供檢視，不可用於飛行：飛航請以 FAA 官方航圖與 NOTAM 為準。資料為 FAA AIS 2026-12-15 擷取的版本，FAA 每 56 天換版", "For viewing only, not for flight use: use official FAA charts and NOTAMs. Data is the FAA AIS version fetched on 2026-12-15; FAA re-issues it every 56 days", "閲覧専用で、飛行には使用不可。飛行には FAA 公式の航空図と NOTAM を使用すること。FAA AIS の 2026-12-15 取得版で、FAA は 56 日ごとに更新"),
      l3("只收 B／C／D 級管制空域（1,270）與特殊用途空域（禁航、限制、軍事作業、警告、警戒、危險，1,513）；E 級（約 4,300 面，機場周邊與航路底層）、A 級與模式 C 環不收；來源本身不含附起訖日期的臨時空域", "Only Class B / C / D controlled airspace (1,270) and special-use airspace (prohibited, restricted, MOA, warning, alert, danger; 1,513); Class E (about 4,300 areas, airport surfaces and airway floors), Class A and Mode C rings are excluded; the sources contain no temporary airspace with start/end dates", "B/C/D 級管制空域（1,270）と特別使用空域（禁止・制限・MOA・警戒・注意・危険、1,513）のみ。E 級（約 4,300 面。空港周辺と航空路の下層）、A 級、モード C 環は含まない。出典に開始・終了日付つきの臨時空域はない"),
      l3("高度為 MSL（平均海平面）；FL＝飛航高度層，SFC＝地面，UNL＝來源標示無上限；使用時段是 FAA 原文，「NOTAM」表示臨時公告", "Altitudes are MSL; FL = flight level, SFC = surface, UNL = unlimited as coded in the source; hours are FAA's original text, \"NOTAM\" means notified ad hoc", "高度は MSL。FL＝飛行高度、SFC＝地表、UNL＝出典で上限なし。使用時間は FAA の原文で、「NOTAM」は臨時通知"),
      l3("屬地與加拿大、墨西哥、巴哈馬等外國空域已排除（B／C／D 級只收 FAA 的 CLASS 型，排除 191 筆外國或屬地的 CTR／TMA 型，含加拿大管理、位於緬因州的 Houlton 管制區，另有 12 個外國或屬地機場）；跨國境的警告區與軍事作業區保留；多個空域可上下疊合，圖上只畫平面範圍", "Territory and foreign (Canadian, Mexican, Bahamian, etc.) airspace excluded (Class B/C/D only takes the FAA CLASS type; 191 foreign or territory CTR/TMA-type records are dropped, including the Canadian-managed Houlton control zone in Maine, plus 12 foreign or territory airports); warning areas and military operations areas across the border are kept; airspaces can stack vertically and only the footprint is drawn", "属領および外国（カナダ・メキシコ・バハマ等）の空域は除外（B/C/D 級は FAA の CLASS 型のみ。外国または属領の CTR/TMA 型 191 件、カナダ管理のメイン州 Houlton 管制区を含む、ほか外国・属領の空港 12 件を除く）。国境をまたぐ警戒空域と軍事作戦空域は残す。空域は上下に重なり得るが、地図には平面範囲のみ描く"),
      l3("FAA 服務未標示授權（美國聯邦政府作品）", "The FAA service states no licence (U.S. federal government work)", "FAA サービスにライセンス表示なし（米国連邦政府著作物）"),
    ],
    popupNotes: [], sourceOrg: "U.S. Federal Aviation Administration, Aeronautical Information Services (Class Airspace, Special Use Airspace)", sourceUrl: "https://adds-faa.opendata.arcgis.com/",
    license: l3("授權未明示（美國聯邦政府作品）", "No licence stated (U.S. federal government work)", "ライセンス表示なし（米国連邦政府著作物）"), loading: loading("美國空域載入中", "Loading U.S. airspace", "米国の空域を読み込み中"),
  },
  {
    key: "usFuelStations", file: "us_fuel_stations.pmtiles", sourceId: "us-fuel-stations", srcMinzoom: 6, srcMaxzoom: 12, color: "#F2622E", count: 170_712,
    parts: [point("us-fuel-stations-circle", "stations", 6, propGetter("brand_group"), { small: true })],
    cats: BRAND_CATS, otherColor: "#94a3b8", otherLabel: l3("其他品牌、未標品牌", "Other / unbranded", "その他・ブランド不明"),
    title: { props: ["name", "brand"], fallback: l3("加油站", "Gas station", "ガソリンスタンド") },
    fields: [
      { prop: "brand", label: l3("品牌", "Brand", "ブランド") },
      { prop: "category", label: l3("類別", "Category", "種別"), map: { gas_station: l3("加油站", "Gas station", "ガソリンスタンド"), fueling_station: l3("加油站", "Fueling station", "給油所"), truck_gas_station: l3("卡車加油站", "Truck stop", "トラック給油所") } },
      { prop: "locality", label: l3("城市", "City", "都市") },
      { prop: "confidence", label: l3("Overture 信心值", "Overture confidence", "Overture 信頼度"), kind: "num", digits: 2 },
      ...COUNTY_FIELDS,
    ],
    legendNotes: [l3("Overture Places（Meta、Microsoft 等彙整，非官方）；放大後顯示", "Overture Places (aggregated from Meta, Microsoft, etc.; unofficial); shown when zoomed in", "Overture Places（Meta・Microsoft 等の集約、非公式）。拡大時に表示")],
    popupNotes: [NEAREST], sourceOrg: "Overture Maps Foundation Places (release 2026-11-18.0)", sourceUrl: "https://overturemaps.org/",
    license: "CDLA-Permissive-2.0", fetchedAt: US_FETCHED_AT, loading: loading("美國加油站載入中", "Loading U.S. gas stations", "米国のガソリンスタンドを読み込み中"),
  },
];
// ═════════════════════════ 第 2 波（2026-12-22）：教育、照顧、醫療、安全、地名、土地、郡指標 ═════════════════════════

export const US_WAVE2_FETCHED_AT = "2026-12-22";

/** 資料值是中文類別名：popup 與其他語系用「資料值 → 三語」對照。 */
const vmap = (rows: readonly (readonly [string, string, string, string?])[]): Record<string, L3> =>
  Object.fromEntries(rows.map(([v, en, ja, zh]) => [v, l3(zh ?? v, en, ja)]));
const YES_NO = vmap([["是", "Yes", "はい"], ["否", "No", "いいえ"]]);
const HAS_NOT = vmap([["有", "Yes", "あり"], ["無", "No", "なし"]]);
const CITY: PhField = { prop: "city", label: l3("城市", "City", "都市") };
const MERGED: PhField = { prop: "n_records", label: l3("紀錄", "Records", "レコード"), kind: "merged" };
const num = (prop: string, zh: string, en: string, ja: string, unit?: L3, digits?: number): PhField =>
  ({ prop, label: l3(zh, en, ja), kind: "num", showMissing: true, ...(unit ? { unit } : {}), ...(digits ? { digits } : {}) });
const txt = (prop: string, zh: string, en: string, ja: string, map?: Record<string, L3>): PhField =>
  ({ prop, label: l3(zh, en, ja), showMissing: true, ...(map ? { map } : {}) });
const PEOPLE = l3("人", "people", "人");
/** 密集點層：全國視角縮小、變淡、去描邊，z9 起回到一般大小。 */
const DENSE: Partial<PhPart> = { small: true, lowZoomPoint: { zoom: [5, 9], radius: 0.45, opacity: 0.8, stroke: 0 } };
const MEDIUM_DENSE: Partial<PhPart> = { small: true, lowZoomPoint: { zoom: [4, 8], radius: 0.65, opacity: 0.9, stroke: 0.2 } };
const MERGE_NOTE = l3("同一地點、同名的多筆來源紀錄併成一點", "Multiple source records with the same name at the same place are merged into one point", "同じ場所・同じ名称の複数レコードは 1 点に統合");

const SCHOOL_MAP = vmap([
  ["公立幼兒", "Public early childhood", "公立（幼児）"], ["公立國小", "Public elementary", "公立小学校"], ["公立國中", "Public middle", "公立中学校"], ["公立高中", "Public high", "公立高校"],
  ["公立中學", "Public secondary", "公立中等学校"], ["公立其他／跨學段", "Public other / combined grades", "公立その他・一貫"], ["公立（學段未回報）", "Public (level not reported)", "公立（学校段階未報告）"],
  ["公立成人教育", "Public adult education", "公立成人教育"], ["私立中小學", "Private K–12", "私立小中高"], ["大專（四年制）", "College (4-year)", "大学（4 年制）"],
  ["大專（二年制）", "College (2-year)", "短期大学（2 年制）"], ["大專（二年以下）", "College (under 2 years)", "専門課程（2 年未満）"],
]);
const CONTROL_MAP = vmap([["公立", "Public", "公立"], ["私立非營利", "Private non-profit", "私立非営利"], ["私立營利", "Private for-profit", "私立営利"], ["未標示", "Not stated", "未記載"]]);
const LOCALE_MAP = vmap([["都市", "City", "都市部"], ["郊區", "Suburb", "郊外"], ["城鎮", "Town", "町"], ["鄉村", "Rural", "農村部"]]);

const DISTRICT_CATS: readonly PhCat[] = [
  cat("unified", ["統一學區"], "#38bdf8", "統一學區（10,856）", "Unified (10,856)", "統合学区（10,856）"),
  cat("elementary", ["小學學區"], "#facc15", "小學學區（1,971，預設不開）", "Elementary (1,971, off by default)", "初等学区（1,971、既定で非表示）"),
  cat("secondary", ["中學學區"], "#f472b6", "中學學區（478，預設不開）", "Secondary (478, off by default)", "中等学区（478、既定で非表示）"),
];

const CHILDCARE_CATS: readonly PhCat[] = [
  cat("center", ["托育中心"], "#fbbf24", "托育中心（87,266）", "Child care center (87,266)", "保育所（87,266）"),
  cat("school", ["校內附設"], "#38bdf8", "校內附設（20,184）", "School-based (20,184)", "学校併設（20,184）"),
  cat("religious", ["宗教機構附設"], "#c084fc", "宗教機構附設（7,456）", "Run by a religious organisation (7,456)", "宗教団体併設（7,456）"),
  cat("headstart", ["Head Start"], "#4ade80", "啟蒙方案 Head Start（7,252）", "Head Start (7,252)", "ヘッドスタート（7,252）"),
];
const CARE_CATS: readonly PhCat[] = [
  cat("assisted", ["協助生活／安養"], "#2dd4bf", "協助生活／安養（21,345）", "Assisted living (21,345)", "生活支援付き住宅（21,345）"),
  cat("nursing_cms", ["護理之家（CMS 認證）"], "#a78bfa", "護理之家，聯邦醫療保險認證（14,671）", "Nursing home, Medicare-certified (14,671)", "ナーシングホーム（連邦認証、14,671）"),
  cat("nursing_other", ["護理之家（僅 HIFLD 存檔）"], "#f472b6", "護理之家，僅見於 2025-08 存檔（6,465）", "Nursing home, archive 2025-08 only (6,465)", "ナーシングホーム（2025-08 アーカイブのみ、6,465）"),
  cat("unspecified", ["照護機構（類型未標）"], "#94a3b8", "照護機構，類型未標（119）", "Care facility, type not stated (119)", "介護施設（種別未記載、119）"),
];
const HOSPITAL_CATS: readonly PhCat[] = [
  cat("general", ["一般急性醫院"], "#fb7185", "一般急性醫院（4,036）", "General acute care (4,036)", "一般急性期病院（4,036）", { radius: 4.5 }),
  cat("critical", ["偏鄉重點醫院"], "#fbbf24", "偏鄉重點醫院（1,251）", "Critical access (1,251)", "へき地重点病院（1,251）"),
  cat("psychiatric", ["精神科醫院"], "#a78bfa", "精神科醫院（881）", "Psychiatric (881)", "精神科病院（881）"),
  cat("rehab_long", ["復健醫院", "長期照護醫院", "慢性病醫院"], "#2dd4bf", "復健、長期照護、慢性病醫院（811）", "Rehabilitation, long-term, chronic (811)", "リハビリ・長期療養・慢性期（811）"),
  cat("special", ["專科醫院", "兒童醫院", "婦女醫院"], "#38bdf8", "專科、兒童、婦女醫院（382）", "Specialty, children's, women's (382)", "専門・小児・女性病院（382）"),
  cat("military", ["軍方／退伍軍人醫院"], "#4ade80", "軍方、退伍軍人醫院（292）", "Military / veterans (292)", "軍・退役軍人病院（292）"),
  cat("unclassified", ["未分類（僅 USGS）", "未分類"], "#94a3b8", "未分類（700）", "Unclassified (700)", "未分類（700）"),
];
const HOSPITAL_MAP = vmap([
  ["一般急性醫院", "General acute care", "一般急性期病院"], ["偏鄉重點醫院", "Critical access", "へき地重点病院"], ["精神科醫院", "Psychiatric", "精神科病院"],
  ["復健醫院", "Rehabilitation", "リハビリ病院"], ["長期照護醫院", "Long-term care", "長期療養病院"], ["慢性病醫院", "Chronic disease", "慢性期病院"],
  ["專科醫院", "Specialty", "専門病院"], ["兒童醫院", "Children's", "小児病院"], ["婦女醫院", "Women's", "女性病院"], ["軍方／退伍軍人醫院", "Military / veterans", "軍・退役軍人病院"],
  ["未分類（僅 USGS）", "Unclassified", "未分類", "未分類"], ["未分類", "Unclassified", "未分類"],
]);
const HEALTH_CENTER_CATS: readonly PhCat[] = [
  cat("permanent", ["常設據點"], "#4ade80", "常設據點（13,680）", "Permanent site (13,680)", "常設拠点（13,680）"),
  cat("seasonal", ["季節性據點"], "#fbbf24", "季節性據點（2,542）", "Seasonal site (2,542)", "季節拠点（2,542）"),
  cat("mobile", ["行動據點"], "#c084fc", "行動據點（1,363，座標為登記位置）", "Mobile site (1,363, registered location)", "移動拠点（1,363、登録上の位置）"),
];
const HIV_CATS: readonly PhCat[] = [
  cat("community_org", ["社區組織"], "#2dd4bf", "社區組織（652）", "Community organisation (652)", "地域団体（652）"),
  cat("health_dept", ["衛生局"], "#38bdf8", "衛生局（299）", "Health department (299)", "保健局（299）"),
  cat("hospital", ["醫院／大學門診"], "#a78bfa", "醫院、大學門診（318）", "Hospital / university clinic (318)", "病院・大学の外来（318）"),
  cat("health_center", ["社區健康中心"], "#4ade80", "社區健康中心（251）", "Community health center (251)", "コミュニティ保健センター（251）"),
  cat("behavioral", ["物質使用治療中心", "社區心理衛生中心"], "#fbbf24", "物質使用治療、心理衛生中心（74）", "Substance use / mental health center (74)", "物質使用治療・精神保健センター（74）"),
  cat("other_provider", ["其他機構", "私人診所", "退伍軍人醫療機構"], "#94a3b8", "其他機構、診所（543）", "Other organisations and clinics (543)", "その他の機関・診療所（543）"),
];
const HIV_MAP = vmap([
  ["社區組織", "Community organisation", "地域団体"], ["衛生局", "Health department", "保健局"], ["醫院／大學門診", "Hospital / university clinic", "病院・大学の外来"],
  ["社區健康中心", "Community health center", "コミュニティ保健センター"], ["物質使用治療中心", "Substance use treatment center", "物質使用治療センター"],
  ["社區心理衛生中心", "Community mental health center", "地域精神保健センター"], ["其他機構", "Other organisation", "その他の機関"], ["私人診所", "Private practice", "個人診療所"],
  ["退伍軍人醫療機構", "Veterans facility", "退役軍人医療機関"],
]);
const SHELTER_CATS: readonly PhCat[] = [
  cat("before", ["災前撤離"], "#38bdf8", "災前撤離（28,800）", "Pre-disaster evacuation (28,800)", "災害前の避難（28,800）"),
  cat("both", ["撤離與收容"], "#2dd4bf", "撤離與收容（28,414）", "Evacuation and sheltering (28,414)", "避難と収容（28,414）"),
  cat("after", ["災後收容"], "#a78bfa", "災後收容（9,258）", "Post-disaster sheltering (9,258)", "災害後の収容（9,258）"),
  cat("unstated", ["未標示"], "#94a3b8", "用途未標示（1,626）", "Use not stated (1,626)", "用途未記載（1,626）"),
];
const POLICE_CATS: readonly PhCat[] = [
  cat("local", ["地方警察局"], "#60a5fa", "地方警察局（15,332）", "Local police (15,332)", "自治体警察（15,332）"),
  cat("sheriff", ["郡警長辦公室"], "#fbbf24", "郡警長辦公室（3,835）", "County sheriff (3,835)", "郡保安官事務所（3,835）"),
  cat("state", ["州警察機關"], "#f472b6", "州警察機關（1,895）", "State police (1,895)", "州警察（1,895）"),
  cat("special", ["特區警察"], "#4ade80", "特區警察，例校園、機場（1,952）", "Special jurisdiction, e.g. campus, airport (1,952)", "特別管轄（大学・空港など、1,952）"),
  cat("constable", ["治安官／法警"], "#c084fc", "治安官、法警（269）", "Constable / marshal (269)", "コンスタブル・執行官（269）"),
  cat("unclassified", ["警察局（僅 USGS，未分類）"], "#94a3b8", "警察機關，未分類（2,620）", "Police, unclassified (2,620)", "警察（未分類、2,620）"),
];
const COURT_CATS: readonly PhCat[] = [
  cat("prison", ["監獄／矯正機構"], "#fb923c", "監獄、矯正機構點位（1,852）", "Prison / correctional facility (1,852)", "刑務所・矯正施設（1,852）", { parts: ["us-prisons-circle"] }),
  cat("courthouse", ["法院"], "#38bdf8", "法院（3,654）", "Courthouse (3,654)", "裁判所（3,654）", { parts: ["us-courthouses-circle"] }),
  cat("area_county", ["郡級"], "#c084fc", "監所範圍：郡級（3,534，放大後看得到面）", "Facility grounds: county (3,534, visible when zoomed in)", "施設敷地：郡（3,534、拡大時に表示）", { parts: ["us-prison-areas-fill", "us-prison-areas-line"] }),
  cat("area_state", ["州級"], "#f472b6", "監所範圍：州級（1,752）", "Facility grounds: state (1,752)", "施設敷地：州（1,752）", { parts: ["us-prison-areas-fill", "us-prison-areas-line"] }),
  cat("area_federal", ["聯邦"], "#4ade80", "監所範圍：聯邦（253）", "Facility grounds: federal (253)", "施設敷地：連邦（253）", { parts: ["us-prison-areas-fill", "us-prison-areas-line"] }),
  cat("area_other", ["地方", "跨轄區", "未標示"], "#94a3b8", "監所範圍：地方、跨轄區、未標示（394）", "Facility grounds: local, multi-jurisdiction, not stated (394)", "施設敷地：地方・広域・未記載（394）", { parts: ["us-prison-areas-fill", "us-prison-areas-line"] }),
];
const BORDER_CATS: readonly PhCat[] = [
  cat("canada", ["美加邊境"], "#38bdf8", "美加邊境（82）", "U.S.–Canada border (82)", "米加国境（82）"),
  cat("mexico", ["美墨邊境"], "#fbbf24", "美墨邊境（28）", "U.S.–Mexico border (28)", "米墨国境（28）"),
];
const CAR_BANDS: PhSizeBands = {
  prop: "cars", title: l3("近 12 個月入境小客車（輛）", "Passenger vehicles entering, last 12 months", "直近 12 か月の入国乗用車（台）"),
  bands: [{ min: 0, radius: 3.5, label: l3("<5 萬", "<50k", "5 万未満") }, { min: 50_000, radius: 5.5, label: l3("5–50 萬", "50k–500k", "5～50 万") }, { min: 500_000, radius: 8, label: l3("50–200 萬", "500k–2M", "50～200 万") }, { min: 2_000_000, radius: 11, label: l3("≥200 萬", "≥2M", "200 万以上") }],
};
const PLACE_CATS: readonly PhCat[] = [
  cat("settlement", ["聚落"], "#d97706", "聚落（182,180）", "Populated places (182,180)", "集落（182,180）", { radius: 2.8 }),
  cat("admin", ["行政與特定區"], "#f472b6", "行政與特定區（80,453，預設不開）", "Civil and special areas (80,453, off by default)", "行政・特定区域（80,453、既定で非表示）"),
  cat("water", ["水系"], "#38bdf8", "水系（465,059，預設不開）", "Water features (465,059, off by default)", "水系（465,059、既定で非表示）"),
  cat("terrain", ["地形"], "#a3e635", "地形（227,723，預設不開）", "Landforms (227,723, off by default)", "地形（227,723、既定で非表示）"),
  cat("other_place", ["其他"], "#94a3b8", "其他（3,832，預設不開）", "Other (3,832, off by default)", "その他（3,832、既定で非表示）"),
];
const PLACE_MAP = vmap([["聚落", "Populated place", "集落"], ["行政與特定區", "Civil or special area", "行政・特定区域"], ["水系", "Water feature", "水系"], ["地形", "Landform", "地形"], ["其他", "Other", "その他"]]);
const URBAN_CATS: readonly PhCat[] = [
  cat("u_small", ["<5 萬"], "#fde68a", "人口 5 萬以下（2,113）", "Under 50,000 (2,113)", "人口 5 万未満（2,113）"),
  cat("u_mid", ["5–20 萬"], "#fbbf24", "5–20 萬（304）", "50,000–200,000 (304)", "5–20 万（304）"),
  cat("u_large", ["20–100 萬"], "#f97316", "20–100 萬（150）", "200,000–1 million (150)", "20–100 万（150）"),
  cat("u_metro", ["≥100 萬"], "#dc2626", "100 萬以上（44）", "1 million or more (44)", "100 万以上（44）"),
  cat("u_unstated", [""], "#94a3b8", "人口未提供（1）", "Population not provided (1)", "人口の記載なし（1）"),
];
const TOPO_CATS: readonly PhCat[] = [
  cat("t24", ["1:24,000 前後", "大比例（1:1 萬–1:3 萬）"], "#38bdf8", "約 1:24,000 與更大比例（56,700，放大後顯示）", "About 1:24,000 and larger (56,700, when zoomed in)", "約 1:24,000 以上（56,700、拡大時に表示）"),
  cat("t48", ["1:48,000"], "#4ade80", "1:48,000（839，放大後顯示）", "1:48,000 (839, when zoomed in)", "1:48,000（839、拡大時に表示）"),
  cat("t62", ["1:62,500 前後"], "#a78bfa", "約 1:62,500（9,604，放大後顯示）", "About 1:62,500 (9,604, when zoomed in)", "約 1:62,500（9,604、拡大時に表示）"),
  cat("t100", ["1:100,000 前後"], "#f472b6", "約 1:100,000（1,797）", "About 1:100,000 (1,797)", "約 1:100,000（1,797）"),
  cat("t125", ["1:125,000"], "#fbbf24", "1:125,000（970）", "1:125,000 (970)", "1:125,000（970）"),
  cat("t250", ["1:250,000", "其他"], "#fb7185", "1:250,000 與其他小比例（831）", "1:250,000 and other small scales (831)", "1:250,000 とその他の小縮尺（831）"),
];
const TOPO_SMALL: unknown[] = [">=", ["to-number", ["get", "scale"], 0], 89_000];
const TOPO_LARGE: unknown[] = ["<", ["to-number", ["get", "scale"], 0], 89_000];
const TRIBAL_CATS: readonly PhCat[] = [
  cat("reservation", ["保留地與信託地"], "#f97316", "保留地與信託地（332）", "Reservations and trust land (332)", "居留地・信託地（332）"),
  cat("alaska", ["阿拉斯加原住民村落統計區"], "#38bdf8", "阿拉斯加原住民村落統計區（221）", "Alaska Native village statistical areas (221)", "アラスカ先住民村の統計区域（221）"),
  cat("hawaii", ["夏威夷原住民住宅地"], "#4ade80", "夏威夷原住民住宅地（74）", "Hawaiian home lands (74)", "ハワイ先住民の居住地（74）"),
  cat("state_tribal", ["州認定部落統計區"], "#a78bfa", "州認定部落統計區（35）", "State-designated tribal statistical areas (35)", "州認定部族の統計区域（35）"),
  cat("oklahoma", ["奧克拉荷馬部落統計區"], "#facc15", "奧克拉荷馬部落統計區（29）", "Oklahoma tribal statistical areas (29)", "オクラホマ部族統計区域（29）"),
  cat("designated", ["部落指定統計區"], "#f472b6", "部落指定統計區（13）", "Tribal designated statistical areas (13)", "部族指定統計区域（13）"),
];
const TRIBAL_MAP = Object.fromEntries(TRIBAL_CATS.map((c) => [c.values[0]!, l3(c.values[0]!, c.label.en.replace(/ \(.*\)$/, ""), c.label.ja.replace(/（.*）$/, ""))]));

const prisonArea = (id: string, geom: "fill" | "line"): PhPart => ({ id, sourceLayer: "prison_areas", geom, minzoom: 6, cat: propGetter("level"), ...(geom === "fill" ? { fillOpacity: 0.45 } : {}) });
const HIFLD_SRC = "HIFLD (SeerAI archive on Source Cooperative)";

export const US_WAVE2_SPECS: readonly UsLayerSpec[] = [
  {
    key: "usSchools", file: "us_schools.pmtiles", sourceId: "us-schools", srcMinzoom: 3, srcMaxzoom: 12, color: "#facc15", count: 128_248, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [point("us-schools-circle", "schools", 3, propGetter("school_type"), DENSE)],
    cats: [
      cat("pub_elem", ["公立國小", "公立幼兒"], "#facc15", "公立國小與幼兒（53,875）", "Public elementary and early childhood (53,875)", "公立小学校・幼児（53,875）"),
      cat("pub_mid", ["公立國中"], "#4ade80", "公立國中（16,144）", "Public middle (16,144)", "公立中学校（16,144）"),
      cat("pub_high", ["公立高中"], "#38bdf8", "公立高中（23,598）", "Public high (23,598)", "公立高校（23,598）"),
      cat("pub_other", ["公立中學", "公立其他／跨學段", "公立（學段未回報）", "公立成人教育"], "#94a3b8", "公立其他、跨學段、未回報（6,694）", "Public other, combined or not reported (6,694)", "公立その他・一貫・未報告（6,694）"),
      cat("private_k12", ["私立中小學"], "#f472b6", "私立中小學（22,148）", "Private K–12 (22,148)", "私立小中高（22,148）"),
      cat("college", ["大專（四年制）", "大專（二年制）", "大專（二年以下）"], "#c084fc", "大專院校（5,789）", "Colleges and universities (5,789)", "大学・短大・専門（5,789）"),
    ],
    title: { props: ["name"], fallback: l3("學校", "School", "学校") },
    fields: [
      txt("school_type", "類別", "Type", "種別", SCHOOL_MAP), CITY,
      txt("grades", "年級範圍", "Grades", "学年"), num("enrollment", "學生數", "Enrollment", "児童生徒数", PEOPLE),
      txt("charter", "特許學校", "Charter school", "チャータースクール", YES_NO), { prop: "control", label: l3("大專設立別", "College control", "大学の設置者"), map: CONTROL_MAP },
      { prop: "locale", label: l3("所在環境", "Setting", "立地"), map: LOCALE_MAP }, MERGED, ...COUNTY_FIELDS,
    ],
    legendNotes: [
      l3("公立學校為 2024-25 學年、私立 2023-24、大專 2024；學生數只有公立學校有，沒回報顯示「無資料」", "Public schools 2024-25, private 2023-24, colleges 2024; enrollment is published for public schools only and shown as \"No data\" otherwise", "公立は 2024-25 年度、私立は 2023-24、大学は 2024。児童生徒数は公立のみで、未報告は「データなし」"),
      MERGE_NOTE, US_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: "U.S. National Center for Education Statistics (EDGE, Common Core of Data, Private School Survey, IPEDS)", sourceUrl: "https://nces.ed.gov/programs/edge/",
    license: US_LICENSE_PD, loading: loading("美國學校載入中", "Loading U.S. schools", "米国の学校を読み込み中"),
  },
  {
    key: "usCampuses", file: "us_campuses.pmtiles", sourceId: "us-campuses", srcMinzoom: 3, srcMaxzoom: 13, color: "#c084fc", count: 5_796, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [
      { id: "us-campuses-fill", sourceLayer: "campuses", geom: "fill", minzoom: 3, cat: propGetter("control"), fillOpacity: 0.55, lowZoomHalo: { maxzoom: 10, width: [3, 3], blur: [1.5, 1], opacity: 0.9 } },
      { id: "us-campuses-line", sourceLayer: "campuses", geom: "line", minzoom: 10, cat: propGetter("control") },
    ],
    cats: [
      cat("public", ["公立"], "#38bdf8", "公立（3,198）", "Public (3,198)", "公立（3,198）"),
      cat("nonprofit", ["私立非營利"], "#c084fc", "私立非營利（1,620）", "Private non-profit (1,620)", "私立非営利（1,620）"),
      cat("forprofit", ["私立營利"], "#fbbf24", "私立營利（976）", "Private for-profit (976)", "私立営利（976）"),
      cat("unstated", ["未標示"], "#94a3b8", "未標示（2）", "Not stated (2)", "未記載（2）"),
    ],
    title: { props: ["name"], fallback: l3("大專校地", "College campus", "大学キャンパス") },
    fields: [CITY, txt("control", "設立別", "Control", "設置者", CONTROL_MAP), num("enrollment", "註冊人數", "Enrollment", "在籍者数", PEOPLE), ...COUNTY_FIELDS],
    legendNotes: [l3("只有大專校地，不含中小學校地；小面積在全國視角只畫位置光點，放大看得到範圍", "College campuses only (no K–12 grounds); at national zoom small areas appear as a soft marker, zoom in for the outline", "大学キャンパスのみ（小中高は含まない）。全国表示では位置の光点、拡大で範囲を表示"), US_HIFLD_NOTE, US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: HIFLD_SRC, sourceUrl: "https://source.coop/seerai/hifld", license: "CC BY 4.0", loading: loading("美國大專校地載入中", "Loading U.S. college campuses", "米国の大学キャンパスを読み込み中"),
  },
  {
    key: "usSchoolDistricts", file: "us_school_districts.pmtiles", sourceId: "us-school-districts", srcMinzoom: 3, srcMaxzoom: 11, color: "#38bdf8", count: 13_305, fetchedAt: US_WAVE2_FETCHED_AT, opacity: 0.85,
    defaultCats: ["unified"],
    parts: [
      { id: "us-school-districts-fill", sourceLayer: "districts", geom: "fill", minzoom: 3, cat: propGetter("district_type"), fillOpacity: 0.12 },
      { id: "us-school-districts-line", sourceLayer: "districts", geom: "line", minzoom: 3, cat: propGetter("district_type"),
        lineWidth: { "統一學區": [0.9, 1.4], "小學學區": [0.9, 1.4], "中學學區": [1.2, 1.8] }, lowZoomLine: { zoom: 4, width: 0.3, opacity: 0.55 } },
    ],
    cats: DISTRICT_CATS,
    title: { props: ["name"], fallback: l3("學區", "School district", "学区") },
    fields: [
      txt("district_type", "類型", "Type", "種別", vmap([["統一學區", "Unified", "統合学区"], ["小學學區", "Elementary", "初等学区"], ["中學學區", "Secondary", "中等学区"]])),
      txt("grades", "年級範圍", "Grades", "学年"), { prop: "geoid", label: l3("學區代碼", "District code", "学区コード"), kind: "code" },
    ],
    legendNotes: [
      l3("小學與中學學區只存在於分開設學區的州，其他州由統一學區涵蓋，不是缺資料；三類會上下重疊", "Elementary and secondary districts exist only in states that split them; elsewhere unified districts cover the area (not missing data). The three types overlap", "初等・中等学区は分けて設置する州のみ。他の州は統合学区がカバー（欠損ではない）。3 種は重なる"),
      l3("2025 年人口普查局簡化版界線（1:50 萬）", "2025 Census Bureau generalized boundaries (1:500,000)", "2025 年国勢調査局の簡略化境界（1:500,000）"), US_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: "U.S. Census Bureau, Cartographic Boundary Files 2025 (school districts)", sourceUrl: "https://www.census.gov/geographies/mapping-files/time-series/geo/cartographic-boundary.html",
    license: US_LICENSE_PD, loading: loading("美國學區載入中", "Loading U.S. school districts", "米国の学区を読み込み中"),
  },
  {
    key: "usChildcare", file: "us_childcare.pmtiles", sourceId: "us-childcare", srcMinzoom: 3, srcMaxzoom: 12, color: "#fbbf24", count: 122_158, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [point("us-childcare-circle", "childcare", 3, propGetter("care_type"), DENSE)],
    cats: CHILDCARE_CATS,
    title: { props: ["name"], fallback: l3("托育中心", "Child care center", "保育施設") },
    fields: [
      txt("care_type", "類型", "Type", "種別", vmap([["托育中心", "Child care center", "保育所"], ["校內附設", "School-based", "学校併設"], ["宗教機構附設", "Run by a religious organisation", "宗教団体併設"], ["Head Start", "Head Start", "ヘッドスタート", "啟蒙方案 Head Start"]])),
      CITY, num("capacity", "核定容量", "Licensed capacity", "認可定員", PEOPLE), { prop: "source_year", label: l3("州資料年份", "State data year", "州データの年"), kind: "year", showMissing: true }, MERGED, ...COUNTY_FIELDS,
    ],
    legendNotes: [
      l3("只列機構，不含家庭式托育；各州資料年份 2010–2022 不一", "Facilities only; home-based care is not included. State data years range from 2010 to 2022", "施設のみで家庭的保育は含まない。州ごとのデータ年は 2010–2022"),
      US_HIFLD_NOTE, MERGE_NOTE, US_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: HIFLD_SRC, sourceUrl: "https://source.coop/seerai/hifld", license: "CC BY 4.0", loading: loading("美國托育中心載入中", "Loading U.S. child care centers", "米国の保育施設を読み込み中"),
  },
  {
    key: "usLongTermCare", file: "us_long_term_care.pmtiles", sourceId: "us-long-term-care", srcMinzoom: 3, srcMaxzoom: 12, color: "#2dd4bf", count: 42_600, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [point("us-long-term-care-circle", "facilities", 3, propGetter("care_type"), MEDIUM_DENSE)],
    cats: CARE_CATS,
    title: { props: ["name"], fallback: l3("長照住宿機構", "Residential care facility", "入所型介護施設") },
    fields: [
      txt("care_type", "類型", "Type", "種別", vmap([["協助生活／安養", "Assisted living", "生活支援付き住宅"], ["護理之家（CMS 認證）", "Nursing home (Medicare-certified)", "ナーシングホーム（連邦認証）", "護理之家（聯邦認證）"], ["護理之家（僅 HIFLD 存檔）", "Nursing home (archive only)", "ナーシングホーム（アーカイブのみ）", "護理之家（僅見於存檔）"], ["照護機構（類型未標）", "Care facility (type not stated)", "介護施設（種別未記載）"]])),
      CITY, num("beds", "床數", "Beds", "病床数"), num("overall_rating", "聯邦總評星等（1–5）", "Federal overall rating (1–5)", "連邦総合評価（1–5）"), MERGED, ...COUNTY_FIELDS,
    ],
    legendNotes: [
      l3("聯邦認證護理之家為 2026-11 名單；星等只有認證機構才有", "Medicare-certified nursing homes are the 2026-11 list; ratings exist only for certified homes", "連邦認証施設は 2026-11 の名簿。星評価は認証施設のみ"),
      l3("8 床以下的協助生活住所（多為私人住宅）不出點位", "Assisted-living homes with 8 beds or fewer (mostly private residences) are not mapped", "8 床以下の生活支援住宅（多くは個人宅）は表示しない"),
      US_HIFLD_NOTE, MERGE_NOTE, US_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: "U.S. Centers for Medicare & Medicaid Services; HIFLD (SeerAI archive)", sourceUrl: "https://data.cms.gov/provider-data/topics/nursing-homes",
    license: l3("聯邦資料公有領域；存檔部分 CC BY 4.0", "Federal data: public domain; archive records: CC BY 4.0", "連邦データはパブリックドメイン、アーカイブ分は CC BY 4.0"), loading: loading("美國長照住宿機構載入中", "Loading U.S. residential care facilities", "米国の介護施設を読み込み中"),
  },
  {
    key: "usHospitals", file: "us_hospitals.pmtiles", sourceId: "us-hospitals", srcMinzoom: 3, srcMaxzoom: 12, color: "#fb7185", count: 8_353, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [point("us-hospitals-circle", "hospitals", 3, propGetter("hospital_type"))],
    cats: HOSPITAL_CATS,
    title: { props: ["name"], fallback: l3("醫院", "Hospital", "病院") },
    fields: [
      txt("hospital_type", "類型", "Type", "種別", HOSPITAL_MAP), CITY, num("beds", "床數", "Beds", "病床数"),
      txt("trauma", "創傷中心分級（原文）", "Trauma center level", "外傷センターレベル"), txt("emergency", "急診服務", "Emergency services", "救急対応", HAS_NOT),
      num("cms_rating", "聯邦總評星等（1–5）", "Federal overall rating (1–5)", "連邦総合評価（1–5）"), MERGED, ...COUNTY_FIELDS,
    ],
    legendNotes: [
      l3("2025-08 存檔與地質調查局名冊整合；急診與星等取自聯邦醫療保險名單，沒對上的顯示「無資料」", "Merged from the 2025-08 archive and the USGS directory; emergency services and ratings come from the Medicare list, unmatched ones show \"No data\"", "2025-08 アーカイブと USGS 名簿を統合。救急と評価は連邦名簿由来で、照合できない施設は「データなし」"),
      l3("兩個來源的醫院定義不同，可能有少量重複或併錯", "The two sources define hospitals differently; a few duplicates or wrong merges may remain", "2 つの出典は定義が異なり、重複や誤統合が少数残る可能性がある"),
      US_HIFLD_NOTE, US_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: "HIFLD (SeerAI archive); U.S. Geological Survey National Structures; CMS Hospital General Information", sourceUrl: "https://data.cms.gov/provider-data/dataset/xubh-q36u",
    license: l3("聯邦資料公有領域；存檔部分 CC BY 4.0", "Federal data: public domain; archive records: CC BY 4.0", "連邦データはパブリックドメイン、アーカイブ分は CC BY 4.0"), loading: loading("美國醫院載入中", "Loading U.S. hospitals", "米国の病院を読み込み中"),
  },
  {
    key: "usHealthCenters", file: "us_health_centers.pmtiles", sourceId: "us-health-centers", srcMinzoom: 3, srcMaxzoom: 12, color: "#4ade80", count: 17_585, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [point("us-health-centers-circle", "sites", 3, propGetter("site_type"), MEDIUM_DENSE)],
    cats: HEALTH_CENTER_CATS,
    title: { props: ["name"], fallback: l3("社區健康中心據點", "Community health center site", "コミュニティ保健センター拠点") },
    fields: [
      txt("organization", "所屬健康中心", "Health center organisation", "運営組織"), CITY,
      txt("site_type", "據點類型", "Site type", "拠点種別", vmap([["常設據點", "Permanent", "常設"], ["季節性據點", "Seasonal", "季節"], ["行動據點", "Mobile", "移動"]])),
      txt("setting", "設置場所", "Setting", "設置場所", vmap([["獨立院所", "Free-standing", "独立施設"], ["校園附設", "School-based", "学校内"], ["醫院附設", "Hospital-based", "病院内"], ["其他／未知", "Other / unknown", "その他・不明"]])),
      MERGED, ...COUNTY_FIELDS,
    ],
    legendNotes: [l3("聯邦資助的社區健康中心服務據點（含同等資格據點）", "Service sites of federally funded community health centers (and look-alikes)", "連邦助成を受けるコミュニティ保健センター（同等施設を含む）の拠点"), MERGE_NOTE, US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "U.S. Health Resources and Services Administration (HRSA)", sourceUrl: "https://data.hrsa.gov/", license: US_LICENSE_PD, loading: loading("美國社區健康中心載入中", "Loading U.S. community health centers", "米国の保健センターを読み込み中"),
  },
  {
    key: "usHivCare", file: "us_hiv_care.pmtiles", sourceId: "us-hiv-care", srcMinzoom: 3, srcMaxzoom: 12, color: "#2dd4bf", count: 2_137, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [point("us-hiv-care-circle", "providers", 3, propGetter("provider_type"))],
    cats: HIV_CATS,
    title: { props: ["name"], fallback: l3("愛滋照護機構", "HIV care provider", "HIV 診療支援機関") },
    fields: [
      txt("provider_type", "機構類型", "Provider type", "機関種別", HIV_MAP), CITY,
      txt("part_a", "都會區補助（Part A）", "Part A (metro areas)", "Part A（都市圏）", YES_NO), txt("part_b", "州補助（Part B）", "Part B (states)", "Part B（州）", YES_NO),
      txt("part_c", "早期介入（Part C）", "Part C (early intervention)", "Part C（早期介入）", YES_NO), txt("part_d", "婦幼與青少年（Part D）", "Part D (women, infants, youth)", "Part D（母子・若者）", YES_NO),
      { prop: "data_year", label: l3("通報年度", "Reporting year", "報告年度"), kind: "year", showMissing: true }, MERGED, ...COUNTY_FIELDS,
    ],
    legendNotes: [l3("接受聯邦愛滋照護補助（Ryan White）的機構名冊，2023 通報年度；只列組織，不含個人", "Organisations funded by the federal Ryan White HIV/AIDS Program, 2023 reporting year; organisations only, no individuals", "連邦の HIV 診療支援事業（Ryan White）の助成機関、2023 年報告分。組織のみで個人は含まない"), MERGE_NOTE, US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "U.S. Health Resources and Services Administration, Ryan White HIV/AIDS Program", sourceUrl: "https://data.hrsa.gov/", license: US_LICENSE_PD, loading: loading("美國愛滋照護機構載入中", "Loading U.S. HIV care providers", "米国の HIV 診療支援機関を読み込み中"),
  },
  {
    key: "usShelters", file: "us_shelters.pmtiles", sourceId: "us-shelters", srcMinzoom: 3, srcMaxzoom: 12, color: "#38bdf8", count: 68_098, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [point("us-shelters-circle", "shelters", 3, propGetter("usage"), DENSE)],
    cats: SHELTER_CATS,
    title: { props: ["name"], fallback: l3("避難收容場所", "Shelter", "避難所") },
    fields: [
      txt("usage", "登錄用途", "Registered use", "登録用途", vmap([["災前撤離", "Pre-disaster evacuation", "災害前の避難"], ["撤離與收容", "Evacuation and sheltering", "避難と収容"], ["災後收容", "Post-disaster sheltering", "災害後の収容"], ["未標示", "Not stated", "未記載"]])),
      CITY, num("evac_capacity", "撤離容量", "Evacuation capacity", "避難収容人数", PEOPLE), num("post_capacity", "收容容量", "Shelter capacity", "滞在収容人数", PEOPLE),
      txt("wheelchair", "無障礙", "Wheelchair accessible", "車椅子対応", HAS_NOT), txt("generator", "備用發電機", "Backup generator", "非常用発電機", HAS_NOT), MERGED, ...COUNTY_FIELDS,
    ],
    legendNotes: [
      l3("這是事先登錄的場所名冊，不代表目前開放；遇到災害請以當地政府公告為準", "A pre-registered directory of facilities; it does not mean a site is open now. In an emergency follow local official announcements", "事前登録の施設名簿であり、現在開設中を意味しない。災害時は自治体の公式発表に従うこと"),
      l3("自願登錄名冊，各州涵蓋程度不一；容量 0 視為未填", "Voluntary registry with uneven state coverage; a capacity of 0 is treated as not filled in", "任意登録で州ごとの網羅性に差がある。収容人数 0 は未記入扱い"),
      US_HIFLD_NOTE, US_SCOPE_NOTE,
    ],
    popupNotes: [{ text: l3("名冊資料，不代表目前開放", "Directory entry; does not mean it is open now", "名簿情報であり、現在開設中を意味しない") , when: () => true }],
    sourceOrg: "HIFLD (SeerAI archive), National Shelter System", sourceUrl: "https://source.coop/seerai/hifld", license: "CC BY 4.0", loading: loading("美國避難收容場所載入中", "Loading U.S. shelters", "米国の避難所を読み込み中"),
  },
  {
    key: "usPolice", file: "us_police.pmtiles", sourceId: "us-police", srcMinzoom: 3, srcMaxzoom: 12, color: "#60a5fa", count: 25_903, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [point("us-police-circle", "police", 3, propGetter("agency_type"), MEDIUM_DENSE)],
    cats: POLICE_CATS,
    title: { props: ["name"], fallback: l3("警察機關", "Police agency", "警察機関") },
    fields: [
      txt("agency_type", "機關類型", "Agency type", "機関種別", vmap([["地方警察局", "Local police", "自治体警察"], ["郡警長辦公室", "County sheriff", "郡保安官"], ["州警察機關", "State police", "州警察"], ["特區警察", "Special jurisdiction", "特別管轄"], ["治安官／法警", "Constable / marshal", "コンスタブル・執行官"], ["警察局（僅 USGS，未分類）", "Police (unclassified)", "警察（未分類）", "警察機關（未分類）"]])),
      CITY, num("sworn_officers", "全職警員數（約 2018 年）", "Full-time sworn officers (c. 2018)", "常勤警察官数（2018 年頃）", PEOPLE), MERGED, ...COUNTY_FIELDS,
    ],
    legendNotes: [l3("2025-08 存檔與地質調查局名冊整合；警員數是約 2018 年的舊值，可能有少量重複據點", "Merged from the 2025-08 archive and the USGS directory; officer counts date from about 2018 and a few duplicate sites may remain", "2025-08 アーカイブと USGS 名簿を統合。警察官数は 2018 年頃の値で、重複が少数残る可能性がある"), US_HIFLD_NOTE, US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "HIFLD (SeerAI archive); U.S. Geological Survey National Structures", sourceUrl: "https://source.coop/seerai/hifld",
    license: l3("聯邦資料公有領域；存檔部分 CC BY 4.0", "Federal data: public domain; archive records: CC BY 4.0", "連邦データはパブリックドメイン、アーカイブ分は CC BY 4.0"), loading: loading("美國警察機關載入中", "Loading U.S. police agencies", "米国の警察機関を読み込み中"),
  },
  {
    key: "usCourtsPrisons", file: "us_courts_prisons.pmtiles", sourceId: "us-courts-prisons", srcMinzoom: 3, srcMaxzoom: 12, color: "#fb923c", count: 11_439, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [
      prisonArea("us-prison-areas-fill", "fill"), prisonArea("us-prison-areas-line", "line"),
      point("us-prisons-circle", "prisons", 3, propGetter("facility"), MEDIUM_DENSE),
      point("us-courthouses-circle", "courthouses", 3, propGetter("facility"), MEDIUM_DENSE),
    ],
    cats: COURT_CATS,
    title: { props: ["name"], fallback: l3("監所與法院", "Prison or courthouse", "刑務所・裁判所") },
    fields: [
      { prop: "facility", label: l3("類別", "Type", "種別"), map: vmap([["監獄／矯正機構", "Prison / correctional facility", "刑務所・矯正施設"], ["法院", "Courthouse", "裁判所"]]) }, CITY,
      { prop: "level", label: l3("管轄層級", "Jurisdiction level", "管轄"), map: vmap([["郡級", "County", "郡"], ["州級", "State", "州"], ["聯邦", "Federal", "連邦"], ["地方", "Local", "地方"], ["跨轄區", "Multi-jurisdiction", "広域"], ["未標示", "Not stated", "未記載"]]) },
      { prop: "security", label: l3("戒護等級", "Security level", "警備レベル"), map: vmap([["少年矯正", "Juvenile", "少年矯正"], ["高度戒護", "Maximum", "重警備"], ["低度戒護", "Minimum", "軽警備"], ["中度戒護", "Medium", "中警備"], ["嚴密戒護", "Close", "厳重警備"]]) },
      { prop: "capacity", label: l3("核定容量", "Rated capacity", "定員"), kind: "num", unit: PEOPLE }, MERGED, ...COUNTY_FIELDS,
    ],
    legendNotes: [
      l3("點位（監獄、法院）取自地質調查局；面狀範圍取自 2025-08 存檔，含大量郡級拘留所，定義與點位不同", "Points (prisons, courthouses) come from USGS; areas come from the 2025-08 archive, include many county jails and are defined differently from the points", "点（刑務所・裁判所）は USGS、面は 2025-08 アーカイブで郡拘置所を多く含み、定義が異なる"),
      l3("面狀範圍放大後顯示", "Facility grounds appear when zoomed in", "敷地の面は拡大時に表示"), US_HIFLD_NOTE, US_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: "U.S. Geological Survey National Structures; HIFLD Prison Boundaries (SeerAI archive)", sourceUrl: "https://source.coop/seerai/hifld",
    license: l3("聯邦資料公有領域；存檔部分 CC BY 4.0", "Federal data: public domain; archive records: CC BY 4.0", "連邦データはパブリックドメイン、アーカイブ分は CC BY 4.0"), loading: loading("美國監所與法院載入中", "Loading U.S. prisons and courthouses", "米国の刑務所・裁判所を読み込み中"),
  },
  {
    key: "usBorderCrossings", file: "us_border_crossings.pmtiles", sourceId: "us-border-crossings", srcMinzoom: 3, srcMaxzoom: 12, color: "#38bdf8", count: 110, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [point("us-border-crossings-circle", "ports", 3, propGetter("border"), { size: CAR_BANDS })],
    cats: BORDER_CATS, sizeLegend: [CAR_BANDS],
    title: { props: ["name"], fallback: l3("邊境口岸", "Border crossing", "国境検問所") },
    fields: [
      txt("border", "邊境", "Border", "国境", vmap([["美加邊境", "U.S.–Canada", "米加"], ["美墨邊境", "U.S.–Mexico", "米墨"]])), { prop: "period", label: l3("統計期間", "Period", "集計期間"), kind: "code" },
      num("months_reported", "有資料月數", "Months with data", "データのある月数"), num("cars", "小客車", "Passenger vehicles", "乗用車"), num("car_passengers", "小客車乘客", "Vehicle passengers", "乗用車の同乗者"),
      num("trucks", "貨車", "Trucks", "トラック"), num("buses", "巴士", "Buses", "バス"), num("pedestrians", "行人", "Pedestrians", "歩行者"), num("trains", "列車", "Trains", "列車"), ...COUNTY_FIELDS,
    ],
    legendNotes: [l3("只有陸路口岸的入境量（不含出境、空港與海港），近 12 個月 2025-11 至 2026-10；某運具沒有資料顯示「無資料」，不是 0", "Inbound counts at land crossings only (no outbound, airports or seaports), 12 months 2025-11 to 2026-10; modes without data show \"No data\", not 0", "陸路の入国のみ（出国・空港・港は含まない）、2025-11～2026-10 の 12 か月。データのない手段は 0 ではなく「データなし」"), US_SCOPE_NOTE],
    popupNotes: [{ text: l3("座標改用美國環保署設施登記的位置（原資料放在鄰近口岸）", "Coordinates taken from the EPA facility registry (the source placed it at a neighbouring crossing)", "座標は EPA の施設登録を使用（原データは隣の検問所の位置）"), when: (p) => str(p.coord_source).startsWith("EPA") }],
    sourceOrg: "U.S. DOT Bureau of Transportation Statistics, Border Crossing Entry Data", sourceUrl: "https://data.bts.gov/Research-and-Statistics/Border-Crossing-Entry-Data/keg4-3bc2", license: US_LICENSE_PD, loading: loading("美國邊境口岸載入中", "Loading U.S. border crossings", "米国の国境検問所を読み込み中"),
  },
  {
    key: "usPlaceNames", file: "us_place_names.pmtiles", sourceId: "us-place-names", srcMinzoom: 3, srcMaxzoom: 11, color: "#d97706", count: 959_247, fetchedAt: US_WAVE2_FETCHED_AT,
    defaultCats: ["settlement"],
    parts: [point("us-place-names-circle", "place_names", 3, propGetter("category"), { small: true, lowZoomPoint: { zoom: [5, 9], radius: 0.7, opacity: 1, stroke: 0 } })],
    cats: PLACE_CATS,
    title: { props: ["name"], fallback: l3("地名", "Place name", "地名") },
    fields: [
      txt("category", "大類", "Group", "大分類", PLACE_MAP), { prop: "feature_class", label: l3("官方地物類別（原文）", "Official feature class", "公式の地物分類") }, ...COUNTY_FIELDS,
    ],
    legendNotes: [l3("美國官方地名檔（2026-12-08 版），預設只開聚落；全國視角顯示的是抽樣後的點，放大看得到全部", "Official U.S. geographic names (2026-12-08); only populated places are on by default. Wide views show a thinned sample, zoom in for all points", "米国公式地名（2026-12-08 版）。既定は集落のみ。広域では間引き表示で、拡大すると全点を表示"), US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "U.S. Geological Survey, Geographic Names Information System (Domestic Names)", sourceUrl: "https://www.usgs.gov/tools/geographic-names-information-system-gnis", license: US_LICENSE_PD, loading: loading("美國地名載入中", "Loading U.S. place names", "米国の地名を読み込み中"),
  },
  {
    key: "usUrbanAreas", file: "us_urban_areas.pmtiles", sourceId: "us-urban-areas", srcMinzoom: 3, srcMaxzoom: 10, color: "#f97316", count: 2_612, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [
      { id: "us-urban-areas-fill", sourceLayer: "urban_areas", geom: "fill", minzoom: 3, cat: propGetter("size_class"), fillOpacity: 0.7, lowZoomHalo: { maxzoom: 6, width: [2, 1], blur: [1.5, 0.5], opacity: 0.8 } },
    ],
    cats: URBAN_CATS,
    title: { props: ["name"], fallback: l3("都市區", "Urban area", "都市地域") },
    fields: [
      num("population", "人口", "Population", "人口", PEOPLE), num("pop_density_km2", "人口密度（人／km² 陸地）", "Density (people/km² land)", "人口密度（人／km² 陸地）"),
      num("land_km2", "陸地面積", "Land area", "陸地面積", l3("km²", "km²", "km²")), { prop: "data_year", label: l3("人口年度", "Population years", "人口の年"), kind: "code", showMissing: true },
    ],
    legendNotes: [l3("2020 年人口普查定義的都市化範圍（不是行政市界）；顏色依人口分級，人口為 2020–2024 抽樣估計", "Urbanized areas as defined by the 2020 census (not city limits); colors by population, estimated from 2020–2024 surveys", "2020 年国勢調査の都市化区域（市域ではない）。色は人口区分（2020–2024 推計）"), US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "U.S. Census Bureau, 2020 Urban Areas; ACS 2020–2024 (B01003)", sourceUrl: "https://www.census.gov/programs-surveys/geography/guidance/geo-areas/urban-rural.html", license: US_LICENSE_PD, loading: loading("美國都市區載入中", "Loading U.S. urban areas", "米国の都市地域を読み込み中"),
  },
  {
    key: "usTopoIndex", file: "us_historical_topo_index.pmtiles", sourceId: "us-topo-index", srcMinzoom: 4, srcMaxzoom: 10, color: "#a78bfa", count: 70_741, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [
      { id: "us-topo-small-line", sourceLayer: "topo_index", geom: "line", minzoom: 4, cat: propGetter("scale_group"), filter: TOPO_SMALL, lineWidth: { "1:100,000 前後": [0.8, 1.4], "1:125,000": [0.8, 1.4], "1:250,000": [1, 1.8], "其他": [1, 1.8] } },
      { id: "us-topo-large-line", sourceLayer: "topo_index", geom: "line", minzoom: 8, cat: propGetter("scale_group"), filter: TOPO_LARGE, lineWidth: { "1:24,000 前後": [0.7, 1.2], "大比例（1:1 萬–1:3 萬）": [0.7, 1.2], "1:48,000": [0.8, 1.4], "1:62,500 前後": [0.8, 1.4] } },
      { id: "us-topo-small-fill", sourceLayer: "topo_index", geom: "fill", minzoom: 4, cat: propGetter("scale_group"), filter: TOPO_SMALL, fillOpacity: 0 },
      { id: "us-topo-large-fill", sourceLayer: "topo_index", geom: "fill", minzoom: 8, cat: propGetter("scale_group"), filter: TOPO_LARGE, fillOpacity: 0 },
    ],
    cats: TOPO_CATS,
    title: { props: ["name"], fallback: l3("歷史地形圖幅", "Historical topo sheet", "旧版地形図") },
    fields: [
      { prop: "scale", label: l3("比例尺 1:", "Scale 1:", "縮尺 1:"), kind: "num" }, num("editions", "掃描版本數", "Scanned editions", "スキャン版の数"),
      { prop: "year_min", label: l3("圖上最早年份", "Earliest year", "最も古い年"), kind: "year", showMissing: true }, { prop: "year_max", label: l3("圖上最晚年份", "Latest year", "最も新しい年"), kind: "year", showMissing: true },
      { prop: "url_latest", label: l3("最新版（PDF）", "Latest (PDF)", "最新版（PDF）"), kind: "link" }, { prop: "url_oldest", label: l3("最舊版（PDF）", "Oldest (PDF)", "最古版（PDF）"), kind: "link" },
      ...COUNTY_FIELDS,
    ],
    legendNotes: [
      l3("只是掃描圖的索引（框線＝圖幅範圍），地圖上不顯示舊圖影像；點框可開啟官方下載", "Index of scanned maps only (boxes show sheet extents); old map images are not displayed. Click a box for the official download", "スキャン図の索引のみ（枠＝図幅範囲）。旧図の画像は表示しない。枠をクリックすると公式ダウンロード"),
      l3("遠看只畫小比例尺圖幅；大比例尺（約 1:62,500 以上）放大後顯示。圖幅重疊時資訊卡只顯示最上面一幅", "Wide views show small-scale sheets only; larger-scale sheets (about 1:62,500 and up) appear when zoomed in. Where sheets overlap the card shows the top one", "広域では小縮尺のみ、大縮尺（約 1:62,500 以上）は拡大時に表示。重なる場合は一番上の図幅を表示"),
      US_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: "U.S. Geological Survey, Historical Topographic Map Collection (1879–2006)", sourceUrl: "https://www.usgs.gov/programs/national-geospatial-program/historical-topographic-maps-preserving-past", license: US_LICENSE_PD, loading: loading("美國歷史地形圖索引載入中", "Loading U.S. historical topo map index", "米国の旧版地形図索引を読み込み中"),
  },
  {
    key: "usTribalAreas", file: "us_tribal_areas.pmtiles", sourceId: "us-tribal-areas", srcMinzoom: 3, srcMaxzoom: 10, color: "#f97316", count: 704, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [
      { id: "us-tribal-areas-fill", sourceLayer: "tribal_areas", geom: "fill", minzoom: 3, cat: propGetter("category"), fillOpacity: 0.4, lowZoomHalo: { maxzoom: 6, width: [2.5, 1], blur: [1.5, 0.5], opacity: 0.7 } },
      { id: "us-tribal-areas-line", sourceLayer: "tribal_areas", geom: "line", minzoom: 5, cat: propGetter("category") },
    ],
    cats: TRIBAL_CATS,
    title: { props: ["full_name", "name"], fallback: l3("原住民族地區", "Tribal area", "先住民地域") },
    fields: [txt("category", "類別", "Category", "区分", TRIBAL_MAP), { prop: "land_km2", label: l3("陸地面積", "Land area", "陸地面積"), kind: "area" }, ...COUNTY_FIELDS],
    legendNotes: [
      l3("人口普查的統計邊界，不等於法定信託土地；部分類別是統計區，範圍大、彼此可重疊", "Census statistical boundaries, not legal trust land; some categories are statistical areas that are large and may overlap", "国勢調査の統計境界で、法的な信託地とは異なる。一部は広い統計区域で互いに重なる"),
      l3("郡與州取代表點所在位置，跨郡、跨州的地區只列一個", "County and state are taken from a representative point; areas spanning several list only one", "郡と州は代表点の位置。複数にまたがる地域も 1 つのみ表示"), US_SCOPE_NOTE,
    ],
    popupNotes: [{ text: l3("統計邊界，不等於法定信託地", "Statistical boundary, not legal trust land", "統計上の境界で、法的な信託地ではない"), when: () => true }],
    sourceOrg: "U.S. Census Bureau, Cartographic Boundary Files 2025 (American Indian, Alaska Native and Native Hawaiian areas)", sourceUrl: "https://www.census.gov/geographies/mapping-files/time-series/geo/cartographic-boundary.html", license: US_LICENSE_PD, loading: loading("美國原住民族地區載入中", "Loading U.S. tribal areas", "米国の先住民地域を読み込み中"),
  },
  {
    key: "usFireStations", file: "us_fire_ems_stations.pmtiles", sourceId: "us-fire-stations", srcMinzoom: 3, srcMaxzoom: 12, color: "#f87171", count: 51_864, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [point("us-fire-stations-circle", "fire_ems", 3, constGetter("station"), MEDIUM_DENSE)],
    cats: [cat("station", ["station"], "#f87171", "消防站與 EMS 站（51,864）", "Fire and EMS stations (51,864)", "消防署・救急拠点（51,864）")],
    title: { props: ["name"], fallback: l3("消防站／EMS 站", "Fire / EMS station", "消防署・救急拠点") },
    fields: [CITY, ...COUNTY_FIELDS],
    legendNotes: [l3("來源沒有區分消防站或緊急醫療站，合併呈現", "The source does not separate fire stations from emergency medical stations", "出典は消防署と救急拠点を区別していないためまとめて表示"), US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "U.S. Geological Survey, National Structures Dataset (Fire Stations / EMS)", sourceUrl: "https://www.usgs.gov/national-geospatial-program/national-map", license: US_LICENSE_PD, loading: loading("美國消防站載入中", "Loading U.S. fire and EMS stations", "米国の消防署を読み込み中"),
  },
  {
    key: "usSnapRetailers", file: "us_snap_retailers.pmtiles", sourceId: "us-snap-retailers", srcMinzoom: 3, srcMaxzoom: 12, color: "#38bdf8", count: 246_140, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [point("us-snap-retailers-circle", "retailers", 3, propGetter("store_type"), DENSE)],
    cats: [
      cat("convenience", ["便利商店"], "#38bdf8", "便利商店（106,562）", "Convenience stores (106,562)", "コンビニ（106,562）"),
      cat("grocery", ["雜貨店"], "#4ade80", "雜貨店（20,893）", "Grocery stores (20,893)", "食料品店（20,893）"),
      cat("bigbox", ["量販超市"], "#c084fc", "量販超市（20,765）", "Big-box stores (20,765)", "大型量販店（20,765）"),
      cat("supermarket", ["超市"], "#facc15", "超市（19,645）", "Supermarkets (19,645)", "スーパー（19,645）"),
      cat("restaurant", ["可用 SNAP 的餐廳"], "#f472b6", "可用食物券的餐廳（8,700）", "Restaurants accepting SNAP (8,700)", "SNAP が使える飲食店（8,700）"),
      cat("farm", ["農夫市集／農戶直售"], "#a3e635", "農夫市集、農戶直售（7,011）", "Farmers' markets and farm stands (7,011)", "ファーマーズマーケット・直売（7,011）"),
      cat("specialty", ["專門食品店"], "#2dd4bf", "專門食品店（5,314）", "Specialty food stores (5,314)", "専門食品店（5,314）"),
      cat("other", ["其他"], "#94a3b8", "其他（57,250）", "Other (57,250)", "その他（57,250）"),
    ],
    title: { props: ["name"], fallback: l3("食物券可用店家", "SNAP retailer", "SNAP 利用可能店") },
    fields: [txt("store_type", "店型", "Store type", "業態", vmap([["便利商店", "Convenience stores", "コンビニ", "便利商店"], ["雜貨店", "Grocery stores", "食料品店", "雜貨店"], ["量販超市", "Big-box stores", "大型量販店", "量販超市"], ["超市", "Supermarkets", "スーパー", "超市"], ["可用 SNAP 的餐廳", "Restaurants accepting SNAP", "SNAP が使える飲食店", "可用食物券的餐廳"], ["農夫市集／農戶直售", "Farmers' markets and farm stands", "ファーマーズマーケット・直売", "農夫市集、農戶直售"], ["專門食品店", "Specialty food stores", "専門食品店", "專門食品店"], ["其他", "Other", "その他", "其他"]])), CITY, MERGED, ...COUNTY_FIELDS],
    legendNotes: [
      l3("可使用食物券（SNAP）消費的零售店，不是社福據點", "Retailers that accept SNAP food benefits; these are not welfare offices", "食料支援（SNAP）で買い物できる小売店。福祉窓口ではありません"),
      l3("授權未明示：來源沒有寫使用條款", "Licence not stated: the source publishes no terms of use", "ライセンス未明示：提供元に利用条件の記載なし"),
      US_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: "USDA Food and Nutrition Service, SNAP Retailer Locator", sourceUrl: "https://www.fns.usda.gov/snap/retailer-locator",
    license: l3("授權未明示", "Licence not stated", "ライセンス未明示"), loading: loading("美國食物券可用店家載入中", "Loading U.S. SNAP retailers", "米国の SNAP 利用可能店を読み込み中"),
  },
];

// ───────────── 郡指標（單選切換的分級面）與議會選區（單選層級） ─────────────

export interface UsCountyMetric {
  value: string;
  /** PMTiles 屬性；缺值＝灰「無資料」 */
  prop: string;
  label: L3;
  /** 圖例上的單位、分母與年度 */
  caption: L3;
  /** 序列分級斷點；categorical 時省略 */
  breaks?: readonly number[];
  /** 固定色階（雙向色盤，不隨底圖翻轉）；數量＝breaks.length + 1 */
  colors?: readonly string[];
  /** 只有 `prop` 等於 `value` 的郡才上色，其餘畫成無資料 */
  gate?: { prop: string; value: string };
  /** 圖例「無資料」列文字；省略＝「無資料（不是 0）」，null＝不列 */
  noData?: L3 | null;
  /** breaks.length + 1 個級距文字 */
  bandLabels?: readonly (string | L3)[];
  palette?: "YlGnBu" | "YlOrBr" | "BuPu" | "viridis" | "PuOr";
  categories?: readonly { value: string; color: string; label: L3 }[];
}
export const US_SOCIO_KEY = "usCountySocioeconomic";
export const US_HOUSING_KEY = "usCountyHousing";
export const US_SOCIO_METRICS: readonly UsCountyMetric[] = [
  { value: "rural", prop: "rucc_group", label: l3("城鄉分類", "Urban–rural class", "都市・農村区分"), caption: l3("農業部城鄉連續分類（2023），依所在都會區關係分三類", "USDA Rural-Urban Continuum Codes (2023), grouped into three classes", "農務省の都市・農村区分（2023）を 3 分類"),
    categories: [
      { value: "都會郡", color: "#f59e0b", label: l3("都會郡（1,186）", "Metropolitan (1,186)", "都市圏の郡（1,186）") },
      { value: "非都會郡（鄰近都會）", color: "#38bdf8", label: l3("非都會郡，鄰近都會（1,046）", "Non-metro, adjacent to metro (1,046)", "非都市圏・都市圏隣接（1,046）") },
      { value: "非都會郡（不鄰近都會）", color: "#4ade80", label: l3("非都會郡，不鄰近都會（912）", "Non-metro, not adjacent (912)", "非都市圏・非隣接（912）") },
    ] },
  { value: "income", prop: "median_household_income", label: l3("家戶所得中位數", "Median household income", "世帯所得の中央値"), caption: l3("美元／年，每戶中位數（2020–2024 抽樣估計）", "USD per year, median household (ACS 2020–2024)", "米ドル／年、世帯中央値（2020–2024 推計）"), palette: "YlGnBu",
    breaks: [50_000, 57_000, 66_000, 76_000, 90_000], bandLabels: ["<5 萬", "5–5.7 萬", "5.7–6.6 萬", "6.6–7.6 萬", "7.6–9 萬", "≥9 萬"] },
  { value: "poverty", prop: "poverty_rate_pct", label: l3("貧窮率", "Poverty rate", "貧困率"), caption: l3("%＝貧窮線以下人數 ÷ 可判定貧窮狀態的人口（2020–2024 抽樣估計）", "% = people below the poverty line ÷ population for whom poverty status is determined (ACS 2020–2024)", "%＝貧困線未満 ÷ 貧困判定対象人口（2020–2024 推計）"), palette: "YlOrBr",
    breaks: [8, 10, 13, 17, 22], bandLabels: ["<8%", "8–10%", "10–13%", "13–17%", "17–22%", "≥22%"] },
  { value: "svi", prop: "svi_overall", label: l3("社會脆弱度", "Social vulnerability", "社会的脆弱性"), caption: l3("在全美郡中的百分位 0–1，越高越脆弱（疾病管制中心 2022 版）", "Percentile among all U.S. counties, 0–1, higher = more vulnerable (CDC 2022)", "全米の郡内百分位 0–1、高いほど脆弱（CDC 2022）"), palette: "BuPu",
    breaks: [0.2, 0.4, 0.6, 0.8], bandLabels: ["<0.2", "0.2–0.4", "0.4–0.6", "0.6–0.8", "≥0.8"] },
];
export const US_HOUSING_METRICS: readonly UsCountyMetric[] = [
  { value: "rent", prop: "median_gross_rent", label: l3("租金中位數", "Median gross rent", "家賃の中央値"), caption: l3("美元／月，含水電的總租金中位數（2020–2024 抽樣估計）", "USD per month, median gross rent including utilities (ACS 2020–2024)", "米ドル／月、光熱費込み家賃の中央値（2020–2024 推計）"), palette: "YlGnBu",
    breaks: [680, 770, 880, 1070, 1400], bandLabels: ["<680", "680–770", "770–880", "880–1,070", "1,070–1,400", "≥1,400"] },
  { value: "fmr", prop: "fmr_2br", label: l3("兩房公平市場租金", "Fair market rent (2-bedroom)", "公正市場家賃（2 寝室）"), caption: l3("美元／月，住房部 2027 年度兩房標準；一郡多區時依人口加權", "USD per month, HUD FY2027 two-bedroom; population-weighted where a county has several areas", "米ドル／月、HUD 2027 年度の 2 寝室基準。複数区域は人口加重"), palette: "BuPu",
    breaks: [900, 1000, 1100, 1330, 1700], bandLabels: ["<900", "900–1,000", "1,000–1,100", "1,100–1,330", "1,330–1,700", "≥1,700"] },
  { value: "value", prop: "median_home_value", label: l3("自有住宅價值中位數", "Median home value", "持ち家価値の中央値"), caption: l3("美元，屋主自評中位數（2020–2024 抽樣估計）", "USD, median owner-estimated value (ACS 2020–2024)", "米ドル、所有者の自己評価の中央値（2020–2024 推計）"), palette: "YlOrBr",
    breaks: [110_000, 140_000, 185_000, 270_000, 390_000], bandLabels: ["<11 萬", "11–14 萬", "14–18.5 萬", "18.5–27 萬", "27–39 萬", "≥39 萬"] },
  { value: "hpi", prop: "hpi_annual_change_pct", label: l3("房價指數年增率", "House price index, annual change", "住宅価格指数の前年比"), caption: l3("%，2025 年相較 2024 年（聯邦住房金融署，實驗性指數；532 郡無資料）", "%, 2025 vs 2024 (FHFA experimental index; 532 counties have no data)", "%、2025 年の対前年比（FHFA の実験的指数。532 郡はデータなし）"), palette: "PuOr",
    breaks: [-3, 0, 3, 6, 10], bandLabels: ["<−3%", "−3–0%", "0–3%", "3–6%", "6–10%", "≥10%"] },
  { value: "total", prop: "owner_home_value_total", label: l3("自有住宅自評總值", "Total owner-estimated home value", "持ち家の自己評価総額"), caption: l3("美元合計，只含自有住宅屋主自評（不含出租、空屋、商用；2020–2024）", "USD total, owner-occupied homes only as estimated by owners (no rentals, vacant or commercial; 2020–2024)", "米ドル合計。持ち家の自己評価のみ（賃貸・空き家・商業用は除く、2020–2024）"), palette: "viridis",
    breaks: [260e6, 650e6, 1.9e9, 6e9, 22e9], bandLabels: ["<2.6 億", "2.6–6.5 億", "6.5–19 億", "19–60 億", "60–220 億", "≥220 億"] },
  { value: "permits", prop: "permit_units_total", label: l3("建照戶數", "Building permit units", "建築許可戸数"), caption: l3("戶，2025 年核發新建住宅建照（含推估；不是預售交易）；120 郡無資料", "Housing units in new-construction permits, 2025 (includes estimates; not pre-sales); 120 counties have no data", "戸、2025 年の新築住宅許可（推計含む。予約販売ではない）。120 郡はデータなし"), palette: "BuPu",
    breaks: [1, 10, 60, 260, 1100], bandLabels: ["0", "1–9", "10–59", "60–259", "260–1,099", "≥1,100"] },
];
export const US_LEGIS_KEY = "usLegislativeDistricts";
export const US_LEGIS_LEVELS = [
  { value: "congress", color: "#f472b6", option: l3("聯邦眾議院（436）", "U.S. House (436)", "連邦下院（436）"), title: l3("聯邦眾議院（第 120 屆，2027-01 起，436）", "U.S. House (120th Congress, from 2027-01, 436)", "連邦下院（第 120 議会、2027-01～、436）") },
  { value: "state_upper", color: "#38bdf8", option: l3("州參議院（1,942）", "State senate (1,942)", "州上院（1,942）"), title: l3("州參議院（上院，1,942）", "State senate (upper chamber, 1,942)", "州上院（1,942）") },
  { value: "state_lower", color: "#a3e635", option: l3("州眾議院（4,833）", "State house (4,833)", "州下院（4,833）"), title: l3("州眾議院（下院，4,833）", "State house (lower chamber, 4,833)", "州下院（4,833）") },
] as const;
export const US_NIBRS_KEY = "usNibrsCounty";
export const US_PRESIDENT_KEY = "usPresident2024";
const NIBRS_GATE = { prop: "report_status", value: "有全年通報機關" };
/** 第一個是預設：通報狀態（不預設件數或比率）。 */
export const US_NIBRS_METRICS: readonly UsCountyMetric[] = [
  { value: "status", prop: "report_status", label: l3("通報狀態", "Reporting coverage", "通報カバレッジ"), caption: l3("2024 年各郡警察機關有沒有向全國犯罪通報系統完整通報", "Whether each county's police agencies reported to the national incident system in 2024", "2024 年に郡の警察機関が全米の事件報告制度へ通年で報告したか"), noData: null,
    categories: [
      { value: "有全年通報機關", color: "#38bdf8", label: l3("有全年通報機關（2,599 郡）", "Has full-year reporting agencies (2,599)", "通年報告機関あり（2,599）") },
      { value: "通報不完整（不算比率）", color: "#fbbf24", label: l3("通報不完整（363 郡）", "Incomplete reporting (363)", "報告が不完全（363）") },
      { value: "無 NIBRS 通報機關", color: "#a78bfa", label: l3("沒有通報機關（177 郡）", "No reporting agency (177)", "報告機関なし（177）") },
      { value: "紐約市警局以全市通報，無法分郡（本郡數字不含市警）", color: "#f472b6", label: l3("紐約市：市警件數無法分郡（5 郡）", "New York City: police department totals cannot be split by county (5)", "ニューヨーク市：市警分は郡に分けられない（5）") },
    ] },
  { value: "person", prop: "person", label: l3("侵害人身件數", "Crimes against persons", "対人犯罪の件数"), caption: l3("2024 年通報件數（起）；只畫有機關全年通報的郡", "Offenses reported in 2024; only counties with full-year reporting agencies", "2024 年の通報件数。通年報告機関のある郡のみ"), palette: "YlGnBu", gate: NIBRS_GATE, noData: l3("無資料／涵蓋不足（不是 0）", "No data or insufficient coverage (not zero)", "データなし・カバー不足（0 ではない）"),
    breaks: [50, 150, 400, 1_100, 5_000], bandLabels: ["<50", "50–150", "150–400", "400–1,100", "1,100–5,000", "≥5,000"] },
  { value: "property", prop: "property", label: l3("財產犯罪件數", "Crimes against property", "財産犯罪の件数"), caption: l3("2024 年通報件數（起）；只畫有機關全年通報的郡", "Offenses reported in 2024; only counties with full-year reporting agencies", "2024 年の通報件数。通年報告機関のある郡のみ"), palette: "YlGnBu", gate: NIBRS_GATE, noData: l3("無資料／涵蓋不足（不是 0）", "No data or insufficient coverage (not zero)", "データなし・カバー不足（0 ではない）"),
    breaks: [100, 300, 700, 2_300, 13_000], bandLabels: ["<100", "100–300", "300–700", "700–2,300", "2,300–13,000", "≥13,000"] },
  { value: "society", prop: "society", label: l3("妨害社會件數", "Crimes against society", "社会に対する犯罪の件数"), caption: l3("2024 年通報件數（起）；只畫有機關全年通報的郡", "Offenses reported in 2024; only counties with full-year reporting agencies", "2024 年の通報件数。通年報告機関のある郡のみ"), palette: "YlGnBu", gate: NIBRS_GATE, noData: l3("無資料／涵蓋不足（不是 0）", "No data or insufficient coverage (not zero)", "データなし・カバー不足（0 ではない）"),
    breaks: [50, 130, 300, 750, 3_000], bandLabels: ["<50", "50–130", "130–300", "300–750", "750–3,000", "≥3,000"] },
  { value: "person_rate", prop: "person_per_1000", label: l3("侵害人身比率", "Person crime rate", "対人犯罪の発生率"), caption: l3("2024 年件數／千人；分母＝全年通報機關的轄區人口，未滿 5,000 人不算", "2024 offenses per 1,000 people served by full-year agencies; not computed under 5,000", "通年報告機関の管轄人口 1,000 人あたり（2024 年）。5,000 人未満は算出しない"), palette: "BuPu", gate: NIBRS_GATE, noData: l3("無資料／涵蓋不足（不是 0）", "No data or insufficient coverage (not zero)", "データなし・カバー不足（0 ではない）"),
    breaks: [5, 8, 10, 14, 22], bandLabels: ["<5", "5–8", "8–10", "10–14", "14–22", "≥22"] },
  { value: "property_rate", prop: "property_per_1000", label: l3("財產犯罪比率", "Property crime rate", "財産犯罪の発生率"), caption: l3("2024 年件數／千人；分母＝全年通報機關的轄區人口，未滿 5,000 人不算", "2024 offenses per 1,000 people served by full-year agencies; not computed under 5,000", "通年報告機関の管轄人口 1,000 人あたり（2024 年）。5,000 人未満は算出しない"), palette: "BuPu", gate: NIBRS_GATE, noData: l3("無資料／涵蓋不足（不是 0）", "No data or insufficient coverage (not zero)", "データなし・カバー不足（0 ではない）"),
    breaks: [10, 14, 20, 28, 45], bandLabels: ["<10", "10–14", "14–20", "20–28", "28–45", "≥45"] },
  { value: "society_rate", prop: "society_per_1000", label: l3("妨害社會比率", "Society crime rate", "社会犯罪の発生率"), caption: l3("2024 年件數／千人；分母＝全年通報機關的轄區人口，未滿 5,000 人不算", "2024 offenses per 1,000 people served by full-year agencies; not computed under 5,000", "通年報告機関の管轄人口 1,000 人あたり（2024 年）。5,000 人未満は算出しない"), palette: "BuPu", gate: NIBRS_GATE, noData: l3("無資料／涵蓋不足（不是 0）", "No data or insufficient coverage (not zero)", "データなし・カバー不足（0 ではない）"),
    breaks: [3, 5, 8, 11, 18], bandLabels: ["<3", "3–5", "5–8", "8–11", "11–18", "≥18"] },
];
export const US_PRESIDENT_METRICS: readonly UsCountyMetric[] = [
  { value: "margin", prop: "margin_pct_rep_minus_dem", label: l3("得票差距", "Vote margin", "得票率の差"), caption: l3("Trump 得票率減 Harris 得票率（百分點）", "Trump share minus Harris share (percentage points)", "Trump の得票率 − Harris の得票率（ポイント）"),
    breaks: [-40, -20, -10, 0, 10, 20, 40], colors: ["#2166ac", "#4393c3", "#92c5de", "#d1e5f0", "#fddbc7", "#f4a582", "#d6604d", "#b2182b"], noData: null,
    bandLabels: [l3("民主黨多 40 個百分點以上", "Democrat ahead by 40+ points", "民主党が 40 ポイント以上リード"), l3("民主黨多 20–40", "Democrat ahead 20–40", "民主党 20～40 リード"), l3("民主黨多 10–20", "Democrat ahead 10–20", "民主党 10～20 リード"), l3("民主黨多 0–10", "Democrat ahead 0–10", "民主党 0～10 リード"), l3("共和黨多 0–10", "Republican ahead 0–10", "共和党 0～10 リード"), l3("共和黨多 10–20", "Republican ahead 10–20", "共和党 10～20 リード"), l3("共和黨多 20–40", "Republican ahead 20–40", "共和党 20～40 リード"), l3("共和黨多 40 個百分點以上", "Republican ahead by 40+ points", "共和党が 40 ポイント以上リード")] },
];
export const US_NIBRS_WARNING: L3 = l3("不是所有機關都通報；紐約市警局 569,333 件無法分郡，另約 15 萬件未指定郡也不上圖；不可當治安排名", "Not every agency reports; 569,333 NYPD offenses cannot be split by county and about 150,000 more have no county, so they are not mapped; do not use as a safety ranking", "全機関が報告しているわけではない。ニューヨーク市警の 569,333 件は郡に分けられず、ほか約 15 万件は郡の指定がなく地図にない。治安の順位づけには使えません");
export const US_NIBRS_NOTES: readonly L3[] = [
  US_NIBRS_WARNING,
  l3("依警察機關所在郡歸屬，不是案件發生地", "Assigned to the county of the police agency, not where the offense happened", "事件の発生地ではなく警察機関の所在郡に集計"),
  US_SCOPE_NOTE,
];
export const US_PRESIDENT_NODATA: readonly L3[] = [
  l3("IN、LA、ME、NJ 共 193 郡：郡加總與官方州總數差超過 0.5%", "IN, LA, ME, NJ (193 counties): county sums differ from official state totals by more than 0.5%", "IN・LA・ME・NJ の 193 郡：郡の合計が州の公式値と 0.5% 超ずれる"),
  l3("阿拉斯加 30 區：沒有郡級結果", "Alaska (30): no county-level results", "アラスカ（30）：郡単位の結果なし"),
  l3("密蘇里 4 郡：堪薩斯市票數跨郡、無法分攤", "Missouri (4): Kansas City votes span counties", "ミズーリ（4）：カンザスシティの票が郡をまたぐ"),
  l3("夏威夷 Kalawao：併在 Maui 開票", "Hawaii's Kalawao: counted with Maui", "ハワイの Kalawao：Maui に合算"),
];
export const US_PRESIDENT_PARTIAL: L3 = l3("虛線框 90 郡：部分票所未公開，數字略低", "Dashed outline (90 counties): some precincts withheld, figures slightly low", "破線の 90 郡：一部投票所が非公開のため数値はやや少ない");
export const US_PRESIDENT_NOTES: readonly L3[] = [
  l3("授權未明示：整理自麻省理工選舉資料實驗室的投票所資料，並與聯邦選舉委員會州總數核對", "Licence not stated: compiled from MIT Election Data and Science Lab precinct files, checked against Federal Election Commission state totals", "ライセンス未明示：MIT Election Data and Science Lab の投票所データを集計し、FEC の州合計と照合"),
  US_SCOPE_NOTE,
];
export type UsLegisLevel = (typeof US_LEGIS_LEVELS)[number]["value"];
export const US_LEGIS_NOTES: readonly L3[] = [
  l3("國會選區是「第 120 屆（2027-01 起）界線」，部分重劃州與現任第 119 屆不同", "Congressional lines are those of the 120th Congress (from 2027-01); some redistricted states differ from the current 119th", "下院区割りは第 120 議会（2027-01～）のもの。区割り変更州では現在の第 119 議会と異なる"),
  l3("一次只顯示一種；內布拉斯加的單院議會列在州參議院；華府只有眾議院代表席，沒有州議會選區", "One chamber at a time; Nebraska's single chamber is listed under state senate; DC has only a House delegate seat", "一度に 1 種類のみ表示。ネブラスカ州の一院制は州上院に含む。DC は下院代表のみ"),
  l3("2026 年版界線，已裁掉水域並簡化（約 20 公尺）", "2026 boundary files, water clipped and simplified (about 20 m)", "2026 年版。水域を切り抜き簡略化（約 20 m）"),
  US_SCOPE_NOTE,
];
export const US_SOCIO_NOTES: readonly L3[] = [
  l3("郡級統計，一次只看一個指標；灰色＝無資料，不是 0；級距取美國各郡分布", "County statistics, one indicator at a time; grey = no data, not zero; classes follow the U.S. county distribution", "郡単位の統計で 1 指標ずつ表示。灰色はデータなし（0 ではない）。区分は米国の郡の分布による"),
  US_SCOPE_NOTE,
];
export const US_HOUSING_NOTES: readonly L3[] = [
  l3("郡級統計，一次只看一個指標；灰色＝無資料，不是 0；級距取美國各郡分布", "County statistics, one indicator at a time; grey = no data, not zero; classes follow the U.S. county distribution", "郡単位の統計で 1 指標ずつ表示。灰色はデータなし（0 ではない）。区分は米国の郡の分布による"),
  US_SCOPE_NOTE,
];

// ═════════════════════════ 第 3、4 波（2026-12-24 接線；資料 2026-12-22） ═════════════════════════

export const US_WAVE34_FETCHED_AT = "2026-12-22";

const STATE_ONLY: PhField = { prop: "state_abbr", label: l3("州", "State", "州") };
const code = (prop: string, zh: string, en: string, ja: string): PhField => ({ prop, label: l3(zh, en, ja), kind: "code" });
const year = (prop: string, zh: string, en: string, ja: string): PhField => ({ prop, label: l3(zh, en, ja), kind: "year", showMissing: true });
const UNSTATED_LICENSE = l3("授權未明示", "Licence not stated", "ライセンス未明示");

const BIKE_TYPE_MAP = vmap([["classic", "Classic", "クラシック型", "一般型"], ["lightweight", "Lightweight", "軽量型", "輕量型"]]);
const UAS_CATS: readonly PhCat[] = [
  cat("c0", ["0"], "#ef4444", "0 英尺：需另行申請（1,733）", "0 ft: separate authorisation required (1,733)", "0 ft：別途申請が必要（1,733）"),
  cat("c100", ["50", "100"], "#f97316", "50–100 英尺（1,110）", "50–100 ft (1,110)", "50–100 ft（1,110）"),
  cat("c200", ["150", "200"], "#facc15", "150–200 英尺（1,086）", "150–200 ft (1,086)", "150–200 ft（1,086）"),
  cat("c300", ["250", "300"], "#4ade80", "250–300 英尺（627）", "250–300 ft (627)", "250–300 ft（627）"),
  cat("c400", ["350", "400"], "#38bdf8", "350–400 英尺（936）", "350–400 ft (936)", "350–400 ft（936）"),
];
const LAANC_MAP = vmap([["可用 LAANC 申請", "Available through LAANC", "LAANC で申請可"], ["不支援 LAANC", "LAANC not supported", "LAANC 非対応"]]);
const PSR_CATS: readonly PhCat[] = [
  cat("primary", ["主要道路（州際等）"], "#f472b6", "主要道路，州際公路等（17,438）", "Primary roads, mostly Interstates (17,438)", "主要道路（州間高速道路など、17,438）"),
  cat("secondary", ["次要道路（國道、州道、郡道）"], "#fbbf24", "次要道路，國道、州道、郡道（245,544）", "Secondary roads: US, state and county routes (245,544)", "二次道路（国道・州道・郡道、245,544）"),
];
const PSR_CAT_MAP = vmap([["主要道路（州際等）", "Primary road", "主要道路"], ["次要道路（國道、州道、郡道）", "Secondary road", "二次道路"]]);
const ROUTE_TYPE_MAP = vmap([["一般命名道路", "Named road", "名称のある一般道"], ["州道", "State route", "州道"], ["美國國道", "U.S. route", "US ルート"], ["州際", "Interstate", "州間高速道路"], ["郡道", "County road", "郡道"], ["其他", "Other", "その他"], ["未分類", "Unclassified", "未分類"]]);
const CROSSING_CATS: readonly PhCat[] = [
  cat("at_grade", ["平面"], "#fbbf24", "平面交叉（202,325）", "At grade (202,325)", "平面交差（202,325）"),
  cat("rail_under", ["鐵路下穿"], "#38bdf8", "立體：鐵路在下方通過（21,286）", "Grade-separated, railroad under (21,286)", "立体：鉄道が下を通る（21,286）"),
  cat("rail_over", ["鐵路上跨"], "#c084fc", "立體：鐵路在上方通過（18,176）", "Grade-separated, railroad over (18,176)", "立体：鉄道が上を通る（18,176）"),
];
const POSITION_MAP = vmap([["平面", "At grade", "平面交差"], ["鐵路下穿", "Railroad passes under", "鉄道が下を通る"], ["鐵路上跨", "Railroad passes over", "鉄道が上を通る"]]);
const CROSSING_TYPE_MAP = vmap([["公共", "Public", "公道"], ["私設", "Private", "私道"], ["不明", "Unknown", "不明"]]);
const PURPOSE_MAP = vmap([["道路", "Highway", "道路"], ["人行", "Pedestrian pathway", "歩行者路"], ["車站行人", "Station pedestrian", "駅構内の歩行者路"]]);
const CRASH_CATS: readonly PhCat[] = [
  cat("ped", ["ped"], "#f472b6", "涉及行人（8,729）", "Involving pedestrians (8,729)", "歩行者が関係（8,729）"),
  cat("no_ped", ["no_ped"], "#fb923c", "未涉及行人（28,911）", "No pedestrians involved (28,911)", "歩行者の関係なし（28,911）"),
];
const crashGetter: PhCatGetter = {
  expr: ["case", [">", ["to-number", ["get", "pedestrians_involved"], 0], 0], "ped", "no_ped"],
  js: (p) => Number(p.pedestrians_involved) > 0 ? "ped" : "no_ped",
};
const ROAD_FUNC_MAP = vmap([
  ["Interstate", "Interstate", "州間高速道路", "州際公路"], ["Other Freeways and Expressways", "Other freeway / expressway", "その他の高速道路", "其他高速、快速道路"],
  ["Other Principal Arterial", "Other principal arterial", "その他の主要幹線", "其他主要幹道"], ["Minor Arterial", "Minor arterial", "補助幹線", "次要幹道"],
  ["Major Collector", "Major collector", "主要集散道路", "主要集散道路"], ["Minor Collector", "Minor collector", "補助集散道路", "次要集散道路"], ["Local", "Local road", "地区道路", "地方道路"],
  ["Trafficway Not in State Inventory", "Not in state road inventory", "州の道路台帳外", "州道路清冊以外"], ["Not Reported", "Not reported", "未報告", "未回報"], ["Unknown", "Unknown", "不明", "不明"],
]);
const RURAL_MAP = vmap([["都市", "Urban", "都市部"], ["鄉村", "Rural", "地方部"], ["不明", "Unknown", "不明"]]);
const BRIDGE_CATS: readonly PhCat[] = [
  cat("poor", ["不良"], "#ef4444", "不良（41,321）", "Poor (41,321)", "不良（41,321）"),
  cat("fair", ["尚可"], "#fbbf24", "尚可（307,844）", "Fair (307,844)", "普通（307,844）"),
  cat("good", ["良好"], "#4ade80", "良好（272,162）", "Good (272,162)", "良好（272,162）"),
];
const BRIDGE_COND_MAP = vmap([["不良", "Poor", "不良"], ["尚可", "Fair", "普通"], ["良好", "Good", "良好"]]);
const BRIDGE_OPEN_MAP = vmap([["開放", "Open", "通行可"], ["限重", "Weight restricted", "重量制限"], ["封閉", "Closed", "通行止め"], ["其他限制", "Other restriction", "その他の制限"], ["臨時支撐後開放", "Open with temporary shoring", "仮支保で供用"], ["建議限重（未立牌）", "Weight limit recommended (not posted)", "重量制限を推奨（未掲示）"], ["臨時便橋", "Temporary structure", "仮橋"], ["新建未開放", "New, not yet open", "新設・未供用"], ["未填", "Not filled in", "未記入"]]);
const FAULT_CATS: readonly PhCat[] = [
  cat("historic", ["歷史時期"], "#ef4444", "歷史時期有活動（14,260 段）", "Historic (14,260 segments)", "歴史時代に活動（14,260 区間）"),
  cat("latest", ["最晚第四紀（<1.5 萬年）"], "#f97316", "1.5 萬年內（38,893 段）", "Within 15,000 years (38,893)", "1.5 万年以内（38,893）"),
  cat("late", ["晚第四紀（<13 萬年）"], "#facc15", "13 萬年內（18,913 段）", "Within 130,000 years (18,913)", "13 万年以内（18,913）"),
  cat("mid_late", ["中晚第四紀（<75 萬年）"], "#4ade80", "75 萬年內（6,155 段）", "Within 750,000 years (6,155)", "75 万年以内（6,155）"),
  cat("quaternary", ["第四紀未分（<160 萬年）"], "#38bdf8", "160 萬年內，未細分（30,125 段）", "Within 1.6 million years, undivided (30,125)", "160 万年以内・細分なし（30,125）"),
  cat("other_age", ["其他或未定（含 class B）"], "#94a3b8", "其他或未定（4,463 段）", "Other or undetermined (4,463)", "その他・未定（4,463）"),
];
const FAULT_AGE_MAP = vmap([["歷史時期", "Historic", "歴史時代"], ["最晚第四紀（<1.5 萬年）", "Within 15,000 years", "1.5 万年以内"], ["晚第四紀（<13 萬年）", "Within 130,000 years", "13 万年以内"], ["中晚第四紀（<75 萬年）", "Within 750,000 years", "75 万年以内"], ["第四紀未分（<160 萬年）", "Within 1.6 million years", "160 万年以内"], ["其他或未定（含 class B）", "Other or undetermined", "その他・未定"]]);
const SLIP_RATE_MAP = vmap([
  ["Less than 0.2 mm/yr", "Less than 0.2 mm/yr", "0.2 mm/年未満", "每年 0.2 公釐以下"], ["Between 0.2 and 1.0 mm/yr", "0.2–1.0 mm/yr", "0.2–1.0 mm/年", "每年 0.2–1.0 公釐"],
  ["Between 1.0 and 5.0 mm/yr", "1.0–5.0 mm/yr", "1.0–5.0 mm/年", "每年 1.0–5.0 公釐"], ["Greater than 5.0 mm/yr", "Greater than 5.0 mm/yr", "5.0 mm/年超", "每年 5.0 公釐以上"],
  ["0.2 +/- 0.1 mm/yr", "0.2 ± 0.1 mm/yr", "0.2 ± 0.1 mm/年", "每年 0.2 ± 0.1 公釐"], ["Unspecified", "Unspecified", "未指定", "未指定"], ["Insufficient data", "Insufficient data", "データ不足", "資料不足"],
]);
const SLIP_SENSE_MAP = vmap([
  ["Normal", "Normal", "正断層", "正斷層"], ["Reverse", "Reverse", "逆断層", "逆斷層"], ["Thrust", "Thrust", "衝上断層", "逆衝斷層"], ["Right lateral", "Right lateral", "右横ずれ", "右移"], ["Left lateral", "Left lateral", "左横ずれ", "左移"], ["Strike slip", "Strike slip", "横ずれ", "走向滑移"],
  ["Anticline", "Anticline", "背斜", "背斜"], ["Syncline", "Syncline", "向斜", "向斜"], ["Monocline", "Monocline", "単斜", "單斜"], ["Homocline", "Homocline", "同斜", "同斜"], ["Unspecified", "Unspecified", "未指定", "未指定"], ["No data", "No data", "データなし", "無資料"],
  ["Left lateral; Normal", "Left lateral; normal", "左横ずれ・正断層", "左移、正斷層"], ["Unspecified; Normal", "Unspecified; normal", "未指定・正断層", "未指定、正斷層"], ["Reverse; Left lateral", "Reverse; left lateral", "逆断層・左横ずれ", "逆斷層、左移"], ["Thrust; Strike slip", "Thrust; strike slip", "衝上・横ずれ", "逆衝、走向滑移"],
]);
const CERTAINTY_MAP = vmap([["Well Constrained", "Well constrained", "確度が高い", "位置明確"], ["Moderately Constrained", "Moderately constrained", "確度は中程度", "位置大致明確"], ["Inferred", "Inferred", "推定", "位置為推定"]]);
const TORNADO_CATS: readonly PhCat[] = [
  cat("violent", ["劇烈（4–5）"], "#f472b6", "劇烈，F／EF 4–5（656）", "Violent, F/EF 4–5 (656)", "猛烈、F／EF 4–5（656）"),
  cat("strong", ["強（2–3）"], "#ef4444", "強，F／EF 2–3（12,748）", "Strong, F/EF 2–3 (12,748)", "強い、F／EF 2–3（12,748）"),
  cat("weak", ["弱（0–1）"], "#38bdf8", "弱，F／EF 0–1（58,474）", "Weak, F/EF 0–1 (58,474)", "弱い、F／EF 0–1（58,474）"),
  cat("unknown", ["強度不明"], "#94a3b8", "強度不明（1,546）", "Intensity unknown (1,546)", "強度不明（1,546）"),
];
const SCALE_MAP = vmap([["強度不明", "Unknown", "不明"]]);
const FIRE_CATS: readonly PhCat[] = [
  cat("human", ["人為"], "#f97316", "野火：人為（19,960）", "Wildfire, human-caused (19,960)", "山火事：人為（19,960）"),
  cat("natural", ["自然"], "#facc15", "野火：自然（8,043）", "Wildfire, natural (8,043)", "山火事：自然（8,043）"),
  cat("undetermined", ["不明", "未填", ""], "#94a3b8", "野火：原因不明或未填（5,225）", "Wildfire, cause unknown or blank (5,225)", "山火事：原因不明・未記入（5,225）"),
  cat("prescribed", ["rx"], "#a78bfa", "計畫燒除（1,375）", "Prescribed burn (1,375)", "計画的な火入れ（1,375）"),
];
const fireGetter: PhCatGetter = {
  expr: ["case", ["==", ["get", "fire_type"], "計畫燒除"], "rx", ["to-string", ["coalesce", ["get", "cause"], ""]]],
  js: (p) => str(p.fire_type) === "計畫燒除" ? "rx" : str(p.cause),
};
const CAUSE_MAP = vmap([["人為", "Human", "人為"], ["自然", "Natural", "自然"], ["不明", "Unknown", "不明"], ["未填", "Not filled in", "未記入"]]);
const FIRE_TYPE_MAP = vmap([["野火", "Wildfire", "山火事"], ["計畫燒除", "Prescribed burn", "計画的な火入れ"]]);
const WASTE_CATS: readonly PhCat[] = [
  cat("wwtp_major", ["大型"], "#38bdf8", "污水處理廠：大型（4,391）", "Treatment plant, major (4,391)", "下水処理施設：大規模（4,391）", { parts: ["us-wastewater-wwtp-circle"], radius: 4 }),
  cat("wwtp_minor", ["小型"], "#4ade80", "污水處理廠：小型（11,462）", "Treatment plant, minor (11,462)", "下水処理施設：小規模（11,462）", { parts: ["us-wastewater-wwtp-circle"], radius: 2.8 }),
  cat("cso", ["cso"], "#f472b6", "合流制溢流排放口許可設施（684）", "Combined sewer overflow permit (684)", "合流式下水道の越流許可施設（684）", { parts: ["us-wastewater-cso-circle"], radius: 4 }),
];
const WASTE_KIND_MAP = vmap([["污水處理廠", "Wastewater treatment plant", "下水処理施設"], ["合流制溢流排放口許可設施", "Combined sewer overflow permit", "合流式下水道の越流許可施設"]]);
const PERMIT_STATUS_MAP = vmap([["有效", "Effective", "有効"], ["到期後行政展延", "Expired, administratively continued", "期限後の行政上の継続"], ["已過期", "Expired", "期限切れ"]]);
const SIZE_MAP = vmap([["大型", "Major", "大規模"], ["小型", "Minor", "小規模"]]);
const PERMIT_TYPE_MAP = vmap([["NPDES 個別許可", "Individual NPDES permit", "NPDES 個別許可"], ["一般許可涵蓋", "Covered by a general permit", "一般許可の対象"], ["州自訂許可", "State-specific permit", "州独自の許可"]]);
const VIOLATION_MAP = vmap([
  ["Effluent - Monthly Average Limit", "Effluent: monthly average limit", "放流水：月平均の基準超過", "放流水：超過月平均限值"], ["Effluent - Non-monthly Average Limit", "Effluent: non-monthly limit", "放流水：月平均以外の基準超過", "放流水：超過其他限值"],
  ["Failure to Report DMR - Not Received", "Monitoring report not received", "排出監視報告の未提出", "未收到排放監測報告"], ["Compliance/Permit Schedule - Violations", "Permit schedule violation", "許可の履行期限違反", "未依許可時程履行"], ["Compliance/Permit Schedule - Reporting", "Permit schedule reporting violation", "履行期限の報告違反", "許可時程未依規定回報"],
]);
const WATER_SITE_CATS: readonly PhCat[] = [
  cat("river", ["河川"], "#38bdf8", "河川（11,490）", "River / stream (11,490)", "河川（11,490）"),
  cat("groundwater", ["地下水井", "地下（非井）"], "#a78bfa", "地下水（3,076）", "Groundwater (3,076)", "地下水（3,076）"),
  cat("weather", ["氣象（雨量等）"], "#facc15", "雨量等氣象站（899）", "Atmospheric, rain gauges etc. (899)", "雨量などの気象観測（899）"),
  cat("lake", ["湖泊水庫"], "#2dd4bf", "湖泊、水庫（830）", "Lake / reservoir (830)", "湖沼・貯水池（830）"),
  cat("other_site", ["河口", "設施", "湧泉", "濕地", "其他", "海洋"], "#94a3b8", "河口、湧泉、濕地、設施等（392）", "Estuary, spring, wetland, facility and other (392)", "河口・湧水・湿地・施設など（392）"),
];
const WATER_SITE_MAP = vmap([["河川", "River / stream", "河川"], ["地下水井", "Groundwater well", "観測井"], ["地下（非井）", "Subsurface (not a well)", "地下（井戸以外）"], ["氣象（雨量等）", "Atmospheric (rain etc.)", "気象（雨量など）"], ["湖泊水庫", "Lake / reservoir", "湖沼・貯水池"], ["河口", "Estuary", "河口"], ["設施", "Facility", "施設"], ["湧泉", "Spring", "湧水"], ["濕地", "Wetland", "湿地"], ["其他", "Other", "その他"], ["海洋", "Ocean", "海洋"]]);
const DAM_CATS: readonly PhCat[] = [
  cat("high", ["高"], "#ef4444", "潰壩後果：高（16,919）", "Hazard potential: high (16,919)", "決壊時の影響：大（16,919）", { radius: 3.8 }),
  cat("significant", ["中"], "#fbbf24", "潰壩後果：中（11,324）", "Hazard potential: significant (11,324)", "決壊時の影響：中（11,324）", { radius: 3.2 }),
  cat("low", ["低"], "#38bdf8", "潰壩後果：低（60,182）", "Hazard potential: low (60,182)", "決壊時の影響：小（60,182）"),
  cat("undetermined", ["未定"], "#94a3b8", "未定（4,047）", "Undetermined (4,047)", "未定（4,047）"),
];
const HAZARD_MAP = vmap([["高", "High", "大"], ["中", "Significant", "中"], ["低", "Low", "小"], ["未定", "Undetermined", "未定"]]);
const DAM_COND_MAP = vmap([["良好", "Satisfactory", "良好"], ["尚可", "Fair", "普通"], ["不良", "Poor", "不良"], ["不合格", "Unsatisfactory", "不適格"], ["未評", "Not rated", "未評価"], ["未填", "Not filled in", "未記入"], ["未公開", "Not publicly released", "非公開"]]);
const DAM_PURPOSE_MAP = vmap([
  ["Recreation", "Recreation", "レクリエーション", "遊憩"], ["Flood Risk Reduction", "Flood risk reduction", "治水", "防洪"], ["Fire Protection, Stock, Or Small Fish Pond", "Fire protection, stock or small fish pond", "防火・家畜用・小規模養魚", "消防、牲畜用水或小型魚塭"], ["Irrigation", "Irrigation", "かんがい", "灌溉"], ["Water Supply", "Water supply", "水道用水", "供水"],
  ["Fish and Wildlife Pond", "Fish and wildlife pond", "魚類・野生生物用の池", "魚類與野生動物水塘"], ["Hydroelectric", "Hydroelectric", "水力発電", "水力發電"], ["Tailings", "Tailings", "鉱滓堆積", "尾礦"], ["Grade Stabilization", "Grade stabilization", "河床安定", "穩定河床坡度"], ["Debris Control", "Debris control", "土砂・流木の捕捉", "攔阻土石"], ["Navigation", "Navigation", "舟運", "航運"], ["Other", "Other", "その他", "其他"], ["未填", "Not filled in", "未記入"],
]);
const DAM_TYPE_MAP = vmap([
  ["Earth", "Earth", "アースダム", "土壩"], ["Concrete", "Concrete", "コンクリート", "混凝土壩"], ["Gravity", "Gravity", "重力式", "重力壩"], ["Rockfill", "Rockfill", "ロックフィル", "堆石壩"], ["Masonry", "Masonry", "石積み（練積）", "砌石壩"], ["Stone", "Stone", "石造", "石壩"], ["Buttress", "Buttress", "バットレス", "扶壁壩"], ["Timber Crib", "Timber crib", "木枠", "木籠壩"], ["Arch", "Arch", "アーチ", "拱壩"], ["Multi-Arch", "Multi-arch", "マルチアーチ", "多拱壩"], ["Roller-Compacted Concrete", "Roller-compacted concrete", "RCD／RCC", "滾壓混凝土壩"], ["Other", "Other", "その他", "其他"], ["未填", "Not filled in", "未記入"],
]);
const OWNER_MAP = vmap([["私人", "Private", "民間"], ["地方政府", "Local government", "地方自治体"], ["州", "State", "州"], ["聯邦", "Federal", "連邦"], ["公用事業", "Public utility", "公益事業者"], ["未填", "Not filled in", "未記入"]]);
const NRCS_MAP = vmap([["NRCS 協建", "Built with NRCS assistance", "NRCS の支援で建設"], ["非 NRCS 或未填", "Not NRCS, or not filled in", "NRCS 以外または未記入"]]);
const NRCS_PROGRAM_MAP = vmap([["PL-566 集水區保護與防洪法", "PL-566 Watershed Protection and Flood Prevention Act", "PL-566 流域保護・洪水防止法"], ["PL-534 1944 防洪法", "PL-534 Flood Control Act of 1944", "PL-534 1944 年洪水調節法"], ["PL-156 示範集水區計畫", "PL-156 pilot watershed program", "PL-156 モデル流域事業"], ["PL-703 資源保育與發展", "PL-703 Resource Conservation and Development", "PL-703 資源保全開発"]]);
const SPORT_GROUPS = [
  { id: "gym", values: ["健身房"], color: "#f472b6", label: l3("健身房（118,573）", "Gyms (118,573)", "フィットネスジム（118,573）") },
  { id: "golf", values: ["高爾夫球場", "飛盤高爾夫"], color: "#4ade80", label: l3("高爾夫、飛盤高爾夫（20,254）", "Golf and disc golf (20,254)", "ゴルフ・ディスクゴルフ（20,254）") },
  { id: "court", values: ["棒壘球場", "足球場", "網球場", "籃球場", "排球場", "匹克球場"], color: "#fbbf24", label: l3("球場（21,648）", "Ball fields and courts (21,648)", "球技場・コート（21,648）") },
  { id: "pool", values: ["游泳池"], color: "#38bdf8", label: l3("游泳池（15,341）", "Swimming pools (15,341)", "プール（15,341）") },
  { id: "venue", values: ["體育場館", "綜合運動園區"], color: "#c084fc", label: l3("體育場館、運動園區（14,335）", "Stadiums, arenas and complexes (14,335)", "競技場・総合運動施設（14,335）") },
  { id: "outdoor", values: ["滑板場", "射擊場", "賽道", "滑雪場", "溜冰場", "馬術場", "攀岩館"], color: "#fb923c", label: l3("滑板、射擊、賽道、滑雪、溜冰、馬術、攀岩（30,068）", "Skate, shooting, race track, ski, rink, riding, climbing (30,068)", "スケートボード・射撃・走路・スキー・リンク・馬術・クライミング（30,068）") },
  { id: "other_sport", values: ["其他運動健身場所", "保齡球館", "打擊練習場"], color: "#94a3b8", label: l3("保齡球、打擊練習與其他（32,095）", "Bowling, batting cages and other (32,095)", "ボウリング・打撃練習場ほか（32,095）") },
] as const;
const SPORT_CATS: readonly PhCat[] = SPORT_GROUPS.map((g) => ({ id: g.id, values: g.values, color: g.color, label: g.label }));
const VENUE_MAP = vmap([
  ["健身房", "Gym", "フィットネスジム"], ["其他運動健身場所", "Other sports or fitness venue", "その他の運動施設"], ["高爾夫球場", "Golf course", "ゴルフ場"], ["游泳池", "Swimming pool", "プール"], ["體育場館", "Stadium / arena", "競技場・アリーナ"],
  ["棒壘球場", "Baseball / softball field", "野球・ソフトボール場"], ["滑板場", "Skate park", "スケートパーク"], ["射擊場", "Shooting range", "射撃場"], ["保齡球館", "Bowling alley", "ボウリング場"], ["賽道", "Race track", "レース場"],
  ["足球場", "Soccer field", "サッカー場"], ["網球場", "Tennis court", "テニスコート"], ["飛盤高爾夫", "Disc golf", "ディスクゴルフ"], ["打擊練習場", "Batting cage", "バッティング場"], ["滑雪場", "Ski area", "スキー場"],
  ["溜冰場", "Skating rink", "スケートリンク"], ["馬術場", "Equestrian facility", "馬術施設"], ["籃球場", "Basketball court", "バスケットコート"], ["綜合運動園區", "Sports complex", "総合運動施設"], ["排球場", "Volleyball court", "バレーボールコート"], ["攀岩館", "Climbing gym", "クライミングジム"], ["匹克球場", "Pickleball court", "ピックルボールコート"],
]);
const PARK_CATS: readonly PhCat[] = [
  cat("national", ["國家公園"], "#f472b6", "國家公園（82 面）", "National parks (82 polygons)", "国立公園（82 面）"),
  cat("state_park", ["州立公園"], "#2dd4bf", "州立公園（6,473）", "State parks (6,473)", "州立公園（6,473）"),
  cat("state_rec", ["州立遊憩區"], "#38bdf8", "州立遊憩區（4,628）", "State recreation areas (4,628)", "州立レクリエーション地域（4,628）"),
  cat("local_park", ["地方公園"], "#4ade80", "地方公園（118,385）", "Local parks (118,385)", "地方の公園（118,385）"),
  cat("local_rec", ["地方遊憩區"], "#a3e635", "地方遊憩區（19,901）", "Local recreation areas (19,901)", "地方のレクリエーション地域（19,901）"),
];
const PARK_TYPE_MAP = vmap([["國家公園", "National park", "国立公園"], ["州立公園", "State park", "州立公園"], ["州立遊憩區", "State recreation area", "州立レクリエーション地域"], ["地方公園", "Local park", "地方の公園"], ["地方遊憩區", "Local recreation area", "地方のレクリエーション地域"]]);
const ACCESS_MAP = vmap([["開放", "Open", "公開"], ["限制進入", "Restricted", "立入制限"], ["不開放", "Closed", "非公開"], ["未知", "Unknown", "不明"]]);
const MANAGER_MAP = vmap([
  ["CITY", "City", "市", "市政府"], ["CNTY", "County", "郡", "郡政府"], ["UNK", "Unknown", "不明", "未知"], ["UNKL", "Unspecified local agency", "地方機関（詳細不明）", "地方機關（未細分）"], ["REG", "Regional agency", "広域機関", "區域機關"],
  ["SPR", "State parks agency", "州の公園機関", "州公園機關"], ["SDNR", "State natural resources department", "州の天然資源局", "州自然資源部門"], ["PVT", "Private", "民間", "私人"], ["SFW", "State fish and wildlife agency", "州の魚類・野生生物局", "州魚類與野生動物機關"], ["OTHS", "Other state agency", "その他の州機関", "其他州機關"],
  ["NGO", "Non-governmental organisation", "非政府組織", "民間團體"], ["JNT", "Joint management", "共同管理", "共同管理"], ["SDOL", "State land department", "州の土地局", "州土地部門"], ["SDC", "State conservation department", "州の保全局", "州保育部門"], ["RWD", "Regional water district", "広域水道区", "區域水利單位"],
  ["NPS", "National Park Service", "国立公園局", "國家公園管理局"], ["USACE", "U.S. Army Corps of Engineers", "米陸軍工兵隊", "陸軍工兵團"], ["OTHF", "Other federal agency", "その他の連邦機関", "其他聯邦機關"], ["TVA", "Tennessee Valley Authority", "テネシー川流域開発公社", "田納西河谷管理局"], ["SLB", "State land board", "州有地委員会", "州土地委員會"],
  ["USBR", "Bureau of Reclamation", "開拓局", "墾務局"], ["TRIB", "Tribal government", "部族政府", "部落政府"], ["FWS", "Fish and Wildlife Service", "魚類野生生物局", "魚類及野生動物管理局"], ["USFS", "Forest Service", "森林局", "林務署"],
]);
const polygon = (id: string, sourceLayer: string, c: PhCatGetter, extra: Partial<PhPart>): PhPart => ({ id, sourceLayer, geom: "fill", minzoom: 3, cat: c, ...extra });
const line = (id: string, sourceLayer: string, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom: 3, cat: c, ...extra });

/** 墓區面很小：此縮放以下畫代表點 */
const CEMETERY_AREA_ZOOM = 11;

export const US_WAVE34_SPECS: readonly UsLayerSpec[] = [
  {
    key: "usBikeshare", file: "us_bikeshare.pmtiles", sourceId: "us-bikeshare", srcMinzoom: 3, srcMaxzoom: 13, color: "#4ade80", count: 9_487, fetchedAt: US_WAVE34_FETCHED_AT,
    parts: [point("us-bikeshare-circle", "bikeshare", 3, constGetter("station"))],
    cats: [cat("station", ["station"], "#4ade80", "共享單車站（9,487）", "Bike share stations (9,487)", "シェアサイクルポート（9,487）")],
    title: { props: ["name"], fallback: l3("共享單車站", "Bike share station", "シェアサイクルポート") },
    fields: [txt("system", "系統", "System", "システム"), txt("station_type", "車站型式", "Station type", "ポート種別", BIKE_TYPE_MAP), code("as_of", "資料月份（年月）", "Data month (YYYYMM)", "データ年月"), CITY, ...COUNTY_FIELDS],
    legendNotes: [l3("只有固定站點的位置（2025 年仍營運），不含可借車數", "Station locations only (still operating in 2025); no live bike availability", "ポートの位置のみ（2025 年時点で稼働）。貸出可能台数は含まない"), US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "Bureau of Transportation Statistics, NTAD Bikeshare (compiled 2025)", sourceUrl: "https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/NTAD_Bikeshare/FeatureServer/0", license: US_LICENSE_PD, loading: loading("美國共享單車站載入中", "Loading U.S. bike share stations", "米国のシェアサイクルポートを読み込み中"),
  },
  {
    key: "usUasFacilityMap", file: "us_uas_facility_map.pmtiles", sourceId: "us-uas-facility-map", srcMinzoom: 3, srcMaxzoom: 12, color: "#facc15", count: 5_492, fetchedAt: US_WAVE34_FETCHED_AT, opacity: 0.85,
    parts: [
      polygon("us-uas-ceiling-fill", "uas_ceiling", propGetter("ceiling_ft_agl"), { fillOpacity: 0.4, lowZoomHalo: { maxzoom: 7, width: [2.5, 1], blur: [1.5, 0.5], opacity: 0.8 } }),
      { id: "us-uas-ceiling-line", sourceLayer: "uas_ceiling", geom: "line", minzoom: 7, cat: propGetter("ceiling_ft_agl") },
    ],
    cats: UAS_CATS,
    title: { props: ["airport"], fallback: l3("無人機高度上限格網", "UAS facility map area", "ドローン高度上限区画") },
    fields: [
      num("ceiling_ft_agl", "高度上限（離地）", "Ceiling (above ground)", "高度上限（対地）", l3("英尺", "ft", "ft")),
      txt("laanc", "線上授權（LAANC）", "LAANC authorisation", "LAANC 申請", LAANC_MAP),
      code("airport_icao", "機場代碼", "Airport code", "空港コード"), code("map_effective", "格網生效日（月/日/年）", "Map effective date (M/D/Y)", "区画の発効日（月/日/年）"), ...COUNTY_FIELDS,
    ],
    legendNotes: [
      l3("不可用於飛行決策：這是公開快照，請以 FAA 現行版本為準", "Not for flight decisions: this is a public snapshot; check the current FAA version", "飛行の判断には使えません。公開スナップショットのため FAA の現行版を確認してください"),
      l3("只涵蓋管制空域機場周邊；沒畫到的地方不代表可自由飛行。授權未明示", "Covers controlled-airspace airport surroundings only; blank areas are not automatically free to fly. Licence not stated", "管制空域の空港周辺のみ。空白は自由に飛行できるという意味ではない。ライセンス未明示"), US_SCOPE_NOTE,
    ],
    popupNotes: [
      { text: l3("0＝需另行向 FAA 申請，不是缺資料", "0 = separate FAA authorisation required (not missing data)", "0＝FAA への別途申請が必要（欠損ではない）"), when: (p) => str(p.ceiling_ft_agl) === "0" },
      { text: l3("不可用於飛行決策", "Not for flight decisions", "飛行の判断には使用不可"), when: () => true },
    ],
    sourceOrg: "Federal Aviation Administration, UAS Facility Maps", sourceUrl: "https://udds-faa.opendata.arcgis.com/", license: UNSTATED_LICENSE, loading: loading("美國無人機高度上限載入中", "Loading U.S. UAS facility maps", "米国のドローン高度上限を読み込み中"),
  },
  {
    key: "usPrimarySecondaryRoads", file: "us_primary_secondary_roads.pmtiles", sourceId: "us-primary-secondary-roads", srcMinzoom: 3, srcMaxzoom: 11, color: "#fbbf24", count: 262_982, fetchedAt: US_WAVE34_FETCHED_AT,
    parts: [line("us-primary-secondary-roads-line", "roads", propGetter("category"), { lineWidth: { "主要道路（州際等）": [1.6, 3], "次要道路（國道、州道、郡道）": [0.8, 1.8] }, lowZoomLine: { zoom: 4, width: 0.35, opacity: 0.55 } })],
    cats: PSR_CATS,
    title: { props: ["name"], fallback: l3("道路", "Road", "道路") },
    fields: [txt("category", "等級", "Class", "等級", PSR_CAT_MAP), txt("route_type", "路線類型", "Route type", "路線種別", ROUTE_TYPE_MAP), STATE_ONLY],
    legendNotes: [
      l3("人口普查局 TIGER/Line 2026 的主要與次要道路，不含地方道路，沒有車道數與速限", "Census TIGER/Line 2026 primary and secondary roads; no local roads, lane counts or speed limits", "国勢調査局 TIGER/Line 2026 の主要・二次道路。生活道路、車線数、制限速度は含まない"),
      l3("和「國家公路系統」層口徑不同：那一層是聯邦指定的公路系統，這一層按道路等級收，州際與國道會重疊", "Different scope from the National Highway System layer, which is the federally designated network; this one is by road class. Interstates and US routes overlap", "「国道網」レイヤーとは基準が異なる（あちらは連邦指定の道路網、こちらは道路等級）。州間道路と国道は重複する"), US_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: "U.S. Census Bureau, TIGER/Line 2026 Primary and Secondary Roads", sourceUrl: "https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.html", license: US_LICENSE_PD, loading: loading("美國主次幹道載入中", "Loading U.S. primary and secondary roads", "米国の主要道路を読み込み中"),
  },
  {
    key: "usGradeCrossings", file: "us_grade_crossings.pmtiles", sourceId: "us-grade-crossings", srcMinzoom: 3, srcMaxzoom: 12, color: "#fbbf24", count: 241_787, fetchedAt: US_WAVE34_FETCHED_AT,
    parts: [point("us-grade-crossings-circle", "grade_crossings", 3, propGetter("position"), DENSE)],
    cats: CROSSING_CATS,
    title: { props: ["name"], fallback: l3("鐵路交叉", "Rail crossing", "鉄道交差部") },
    fields: [
      num("day_trains", "日間列車數", "Daytime trains", "昼間の列車本数"), num("night_trains", "夜間列車數", "Night trains", "夜間の列車本数"),
      num("aadt", "道路日交通量", "Road traffic per day", "道路の日交通量"), year("aadt_year", "交通量年份", "Traffic count year", "交通量の調査年"),
      txt("position", "立體型式", "Grade", "交差形式", POSITION_MAP), txt("crossing_type", "公私別", "Public or private", "公道・私道", CROSSING_TYPE_MAP), txt("purpose", "用途", "Purpose", "用途", PURPOSE_MAP),
      code("crossing_id", "清冊編號", "Inventory number", "台帳番号"), ...COUNTY_FIELDS,
    ],
    legendNotes: [l3("鐵路公司與各州填報的清冊，更新時間不一，數值為填報值", "Inventory reported by railroads and states; update dates vary and figures are as reported", "鉄道会社と州の申告台帳。更新時期はまちまちで数値は申告値"), US_SCOPE_NOTE],
    popupNotes: [{ text: l3("超過 30 萬的日交通量為清冊原值，可能有誤", "Daily traffic above 300,000 is the reported value and may be wrong", "30 万超の交通量は申告値のままで誤りの可能性あり"), when: (p) => Number(p.aadt) > 300_000 }],
    sourceOrg: "Federal Railroad Administration, Grade Crossing Inventory (BTS NTAD)", sourceUrl: "https://railroads.dot.gov/safety-data/crossing-and-inventory-data", license: US_LICENSE_PD, loading: loading("美國鐵路平交道載入中", "Loading U.S. rail crossings", "米国の踏切を読み込み中"),
  },
  {
    key: "usFatalCrashes", file: "us_fatal_crashes.pmtiles", sourceId: "us-fatal-crashes", srcMinzoom: 3, srcMaxzoom: 13, color: "#fb923c", count: 37_640, fetchedAt: US_WAVE34_FETCHED_AT,
    parts: [point("us-fatal-crashes-circle", "fatal_crashes", 3, crashGetter, MEDIUM_DENSE)],
    cats: CRASH_CATS,
    title: { props: ["road"], fallback: l3("死亡事故", "Fatal crash", "死亡事故") },
    fields: [
      num("fatalities", "死亡人數", "Fatalities", "死者数", PEOPLE), num("pedestrians_involved", "涉及行人", "Pedestrians involved", "関係した歩行者", PEOPLE), num("vehicles", "涉及車輛", "Vehicles involved", "関係車両数"),
      year("year", "年份", "Year", "年"), num("month", "月份", "Month", "月"),
      txt("road_class", "道路功能分類", "Road class", "道路の機能分類", ROAD_FUNC_MAP), txt("rural_urban", "城鄉", "Rural or urban", "都市・地方", RURAL_MAP), ...COUNTY_FIELDS,
    ],
    legendNotes: [l3("只有 2023 年造成死亡的事故（NHTSA 定版），不是全部交通事故；座標不明的 129 件未列", "Only 2023 crashes with a death (NHTSA final file), not all crashes; 129 crashes without coordinates are omitted", "2023 年の死亡事故のみ（NHTSA 確定版）で全事故ではない。座標不明の 129 件は除外"), US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "NHTSA Fatality Analysis Reporting System 2023 Final (BTS NTAD)", sourceUrl: "https://www.nhtsa.gov/research-data/fatality-analysis-reporting-system-fars", license: US_LICENSE_PD, loading: loading("美國死亡事故載入中", "Loading U.S. fatal crashes", "米国の死亡事故を読み込み中"),
  },
  {
    key: "usBridges", file: "us_bridges.pmtiles", sourceId: "us-bridges", srcMinzoom: 3, srcMaxzoom: 11, color: "#4ade80", count: 621_327, fetchedAt: US_WAVE34_FETCHED_AT,
    parts: [point("us-bridges-circle", "bridges", 3, propGetter("condition"), DENSE)],
    cats: BRIDGE_CATS,
    title: { props: ["facility", "features"], fallback: l3("橋梁", "Bridge", "橋") },
    fields: [
      num("daily_traffic", "日交通量", "Daily traffic", "日交通量"), num("length_m", "長度", "Length", "橋長", l3("公尺", "m", "m"), 1), year("year_built", "建造年", "Year built", "建設年"), num("min_condition", "最低結構評等（0–9）", "Lowest rating (0–9)", "最低の評価（0–9）"),
      txt("condition", "橋況", "Condition", "健全度", BRIDGE_COND_MAP), txt("open_status", "通行狀態", "Open status", "供用状態", BRIDGE_OPEN_MAP), { prop: "features", label: l3("跨越", "Crosses", "交差対象") },
      code("bridge_id", "橋梁編號", "Bridge number", "橋梁番号"), ...COUNTY_FIELDS,
    ],
    legendNotes: [
      l3("跨距逾 6 公尺的公路橋與涵洞（清冊截至 2025-06）；橋況是定期檢查結果，不是即時安全狀態", "Highway bridges and culverts over 6 m (inventory as of 2025-06). Condition comes from periodic inspections, not a live safety status", "支間 6 m 超の道路橋とカルバート（2025-06 時点の台帳）。健全度は定期点検の結果で現在の安全状態ではない"),
      l3("遠看時只畫部分橋梁，放大後增加", "Wide views show a sample of bridges; more appear as you zoom in", "広域では一部のみ表示し、拡大すると増える"), US_SCOPE_NOTE,
    ],
    popupNotes: [{ text: l3("日交通量疑似不合理（清冊原值）", "Daily traffic looks implausible (value as recorded)", "日交通量は不自然な可能性あり（台帳の原値）"), when: (p) => str(p.traffic_flag) !== "" }],
    sourceOrg: "Federal Highway Administration, National Bridge Inventory (BTS NTAD, as of 2025-06)", sourceUrl: "https://www.fhwa.dot.gov/bridge/nbi.cfm", license: US_LICENSE_PD, loading: loading("美國橋梁載入中", "Loading U.S. bridges", "米国の橋梁を読み込み中"),
  },
  {
    key: "usFaults", file: "us_faults.pmtiles", sourceId: "us-faults", srcMinzoom: 3, srcMaxzoom: 11, color: "#f97316", count: 112_809, fetchedAt: US_WAVE34_FETCHED_AT,
    parts: [line("us-faults-line", "faults", propGetter("age_group"), { lowZoomLine: { zoom: 4, width: 0.6, opacity: 0.8 } })],
    cats: FAULT_CATS,
    title: { props: ["name"], fallback: l3("斷層", "Fault", "断層") },
    fields: [
      txt("slip_rate", "滑移速率", "Slip rate", "すべり速度", SLIP_RATE_MAP), txt("age_group", "最近活動時代", "Most recent activity", "最新活動時期", FAULT_AGE_MAP), txt("slip_sense", "錯動方式", "Sense of movement", "ずれの向き", SLIP_SENSE_MAP),
      txt("location_certainty", "線位確定度", "Location certainty", "位置の確度", CERTAINTY_MAP), code("fault_class", "USGS 分級", "USGS class", "USGS 区分"), { prop: "section", label: l3("分段", "Section", "区間") }, STATE_ONLY,
      { prop: "url", label: l3("USGS 報告", "USGS report", "USGS 報告"), kind: "link" },
    ],
    legendNotes: [
      l3("只涵蓋 16 州：AK、AZ、CA、CO、HI、ID、KS、MT、NM、NV、OK、OR、TX、UT、WA、WY", "Covers 16 states only: AK, AZ, CA, CO, HI, ID, KS, MT, NM, NV, OK, OR, TX, UT, WA, WY", "収録は 16 州のみ：AK・AZ・CA・CO・HI・ID・KS・MT・NM・NV・OK・OR・TX・UT・WA・WY"),
      l3("其他州與華府是「未涵蓋」，不代表沒有斷層或沒有地震風險", "Other states and DC are not covered; this does not mean they have no faults or earthquake risk", "その他の州と DC は未収録。断層や地震リスクがないという意味ではない"),
      l3("USGS 第四紀斷層資料庫（圖資 2020-10），線形經簡化，不可量測", "USGS Quaternary Fault and Fold Database (GIS files 2020-10); simplified, not for measurement", "USGS 第四紀断層データベース（2020-10）。簡略化しており計測には使えない"),
    ],
    popupNotes: [], sourceOrg: "U.S. Geological Survey, Quaternary Fault and Fold Database (GIS 2020-10)", sourceUrl: "https://www.usgs.gov/programs/earthquake-hazards/faults", license: US_LICENSE_PD, loading: loading("美國斷層載入中", "Loading U.S. faults", "米国の断層を読み込み中"),
  },
  {
    key: "usTornadoTracks", file: "us_tornado_tracks.pmtiles", sourceId: "us-tornado-tracks", srcMinzoom: 3, srcMaxzoom: 11, color: "#38bdf8", count: 73_424, fetchedAt: US_WAVE34_FETCHED_AT,
    parts: [line("us-tornado-tracks-line", "tornado_tracks", propGetter("mag_group"), { lineWidth: { "劇烈（4–5）": [2, 3.2], "強（2–3）": [1.3, 2.2], "弱（0–1）": [0.8, 1.5], "強度不明": [0.8, 1.5] }, lowZoomLine: { zoom: 4, width: 0.5, opacity: 0.55 } })],
    cats: TORNADO_CATS,
    title: { props: [], fallback: l3("龍捲風路徑", "Tornado track", "竜巻の経路") },
    fields: [
      txt("scale", "強度", "Rating", "強さ", SCALE_MAP), num("fatalities", "死亡", "Fatalities", "死者", PEOPLE), num("injuries", "受傷", "Injuries", "負傷者", PEOPLE),
      num("length_km", "路徑長", "Path length", "経路長", l3("公里", "km", "km"), 2), num("width_m", "路徑寬", "Path width", "経路幅", l3("公尺", "m", "m")), code("date", "日期", "Date", "日付"), STATE_ONLY,
    ],
    legendNotes: [
      l3("1950–2025 年；線是起點到終點的直線，不是實際受災範圍。只含龍捲風", "1950–2025. Lines connect start and end points, not the damaged area. Tornadoes only", "1950–2025 年。線は始点と終点を結んだもので被害範囲ではない。竜巻のみ"),
      l3("早年通報較少，不可直接比較年代多寡", "Early decades are under-reported; do not compare counts across eras", "初期の年代は報告が少なく、年代間の件数比較はできない"), US_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: "NOAA Storm Prediction Center, SVRGIS 1950–2025", sourceUrl: "https://www.spc.noaa.gov/gis/svrgis/", license: US_LICENSE_PD, loading: loading("美國龍捲風路徑載入中", "Loading U.S. tornado tracks", "米国の竜巻経路を読み込み中"),
  },
  {
    key: "usWildfirePerimeters", file: "us_wildfire_perimeters.pmtiles", sourceId: "us-wildfire-perimeters", srcMinzoom: 3, srcMaxzoom: 11, color: "#f97316", count: 34_603, fetchedAt: US_WAVE34_FETCHED_AT, opacity: 0.85,
    parts: [polygon("us-wildfire-fill", "wildfire", fireGetter, { fillOpacity: 0.55, lowZoomHalo: { maxzoom: 8, width: [2.5, 1.5], blur: [1.5, 0.5], opacity: 0.9 } })],
    cats: FIRE_CATS,
    title: { props: ["name"], fallback: l3("野火周界", "Fire perimeter", "火災の範囲") },
    fields: [
      num("acres", "面積", "Area", "面積", l3("英畝", "acres", "エーカー"), 2), year("year", "起火年", "Year", "発生年"), code("discovery_date", "發現日期", "Discovery date", "発見日"),
      txt("fire_type", "類型", "Type", "種別", FIRE_TYPE_MAP), txt("cause", "原因", "Cause", "原因", CAUSE_MAP), STATE_ONLY,
    ],
    legendNotes: [
      l3("只收 2020–2025 年的周界，不是完整火災史，也不含 2026 年與進行中的火災", "Perimeters for 2020–2025 only: not a full fire history, and no 2026 or active fires", "2020–2025 年の範囲のみ。完全な火災史ではなく、2026 年と進行中の火災は含まない"),
      l3("周界經簡化（約 20 公尺），不可量測", "Simplified boundaries (about 20 m); not for measurement", "境界は簡略化（約 20 m）。計測には使えない"), US_SCOPE_NOTE,
    ],
    popupNotes: [
      { text: l3("面積小於 0.01 英畝", "Area under 0.01 acres", "面積は 0.01 エーカー未満"), when: (p) => str(p.acres) !== "" && Number(p.acres) < 0.01 },
      { text: l3("同一事件編號有多筆周界", "Several perimeters share this incident number", "同じ事案番号に複数の範囲あり"), when: (p) => str(p.id_note) !== "" },
    ],
    sourceOrg: "National Interagency Fire Center, WFIGS Interagency Fire Perimeters", sourceUrl: "https://data-nifc.opendata.arcgis.com/", license: l3("NIFC 責任聲明（未列使用限制）", "NIFC disclaimer (no use restriction listed)", "NIFC の免責事項（利用制限の記載なし）"), loading: loading("美國野火周界載入中", "Loading U.S. wildfire perimeters", "米国の山火事の範囲を読み込み中"),
  },
  {
    key: "usWastewater", file: "us_wastewater.pmtiles", sourceId: "us-wastewater", srcMinzoom: 3, srcMaxzoom: 12, color: "#38bdf8", count: 16_537, fetchedAt: US_WAVE34_FETCHED_AT,
    parts: [
      point("us-wastewater-wwtp-circle", "wwtp", 3, propGetter("size_class"), MEDIUM_DENSE),
      point("us-wastewater-cso-circle", "cso", 3, constGetter("cso")),
    ],
    cats: WASTE_CATS,
    title: { props: ["name"], fallback: l3("污水許可設施", "Wastewater permit facility", "下水の許可施設") },
    fields: [
      txt("kind", "類型", "Type", "種別", WASTE_KIND_MAP), txt("permit_status", "許可狀態", "Permit status", "許可の状態", PERMIT_STATUS_MAP), txt("size_class", "規模", "Size", "規模", SIZE_MAP), txt("permit_type", "許可類型", "Permit type", "許可の種類", PERMIT_TYPE_MAP),
      { prop: "current_violation", label: l3("目前重大違規", "Current significant violation", "現在の重大な違反"), map: VIOLATION_MAP }, { prop: "receiving_water", label: l3("放流水體", "Receiving water", "放流先") }, CITY, ...COUNTY_FIELDS,
    ],
    legendNotes: [
      l3("這是排放許可名冊，不是水質量測，也不是即時狀態；已終止的許可未列", "A discharge permit register, not water quality measurements or live status; terminated permits are omitted", "排水許可の名簿で、水質の測定値や現在の状況ではない。終了した許可は含まない"),
      l3("一般許可涵蓋的項目可能是管線工程等非處理廠", "Entries under general permits may be pipeline works rather than treatment plants", "一般許可の対象には管路工事など処理施設以外も含まれ得る"), US_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: "U.S. EPA Facility Registry Service / ECHO", sourceUrl: "https://echo.epa.gov/", license: US_LICENSE_PD, loading: loading("美國污水許可設施載入中", "Loading U.S. wastewater permit facilities", "米国の下水許可施設を読み込み中"),
  },
  {
    key: "usMonitoringStations", file: "us_monitoring_stations.pmtiles", sourceId: "us-monitoring-stations", srcMinzoom: 3, srcMaxzoom: 12, color: "#38bdf8", count: 16_687, fetchedAt: US_WAVE34_FETCHED_AT,
    parts: [point("us-monitoring-stations-circle", "monitoring_stations", 3, propGetter("site_type"), MEDIUM_DENSE)],
    cats: WATER_SITE_CATS,
    title: { props: ["name"], fallback: l3("水文監測站", "Monitoring station", "水文観測所") },
    fields: [
      num("drainage_km2", "集水面積", "Drainage area", "流域面積", l3("km²", "km²", "km²"), 2), txt("site_type", "站型", "Site type", "観測対象", WATER_SITE_MAP),
      code("site_id", "站號", "Site number", "観測所番号"), code("huc", "流域代碼（HUC）", "Watershed code (HUC)", "流域コード（HUC）"), ...COUNTY_FIELDS,
    ],
    legendNotes: [l3("只有站位，不含水位、流量或水質數值；只收近期有即時連續資料的現役站", "Station locations only, with no level, flow or quality readings; active stations with recent continuous data", "観測所の位置のみで水位・流量・水質の値は含まない。直近に連続データがある稼働中の観測所のみ"), US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "U.S. Geological Survey, National Water Information System", sourceUrl: "https://waterdata.usgs.gov/", license: US_LICENSE_PD, loading: loading("美國水文監測站載入中", "Loading U.S. monitoring stations", "米国の水文観測所を読み込み中"),
  },
  {
    key: "usDams", file: "us_dams.pmtiles", sourceId: "us-dams", srcMinzoom: 3, srcMaxzoom: 12, color: "#38bdf8", count: 92_472, fetchedAt: US_WAVE34_FETCHED_AT,
    parts: [point("us-dams-circle", "dams", 3, propGetter("hazard"), DENSE)],
    cats: DAM_CATS,
    title: { props: ["name"], fallback: l3("水壩", "Dam", "ダム") },
    fields: [
      num("height_m", "壩高", "Height", "堤高", l3("公尺", "m", "m"), 1), num("storage_1000m3", "庫容", "Storage", "貯水容量", l3("千立方公尺", "thousand m³", "千 m³"), 1), year("year_completed", "完工年", "Year completed", "完成年"),
      txt("hazard", "潰壩後果分級", "Hazard potential", "決壊時の影響度", HAZARD_MAP), txt("condition", "壩況評估", "Condition assessment", "状態評価", DAM_COND_MAP), txt("primary_purpose", "主要用途", "Primary purpose", "主な目的", DAM_PURPOSE_MAP), txt("dam_type", "壩型", "Dam type", "形式", DAM_TYPE_MAP), txt("owner_type", "擁有者類別", "Owner type", "所有者区分", OWNER_MAP),
      txt("nrcs_assisted", "農業部水保協建", "USDA NRCS assistance", "農務省 NRCS の支援", NRCS_MAP), { prop: "nrcs_program", label: l3("協建依據", "Programme", "根拠制度"), map: NRCS_PROGRAM_MAP }, { prop: "river", label: l3("河川", "River", "河川") }, code("dam_id", "清冊編號", "Inventory number", "台帳番号"), ...COUNTY_FIELDS,
    ],
    legendNotes: [l3("潰壩後果分級是「萬一潰壩的影響」，不是潰壩機率，也不代表目前壩況", "Hazard potential is the consequence if a dam failed, not the likelihood of failure or its current condition", "影響度は決壊した場合の被害の大きさで、決壊の確率や現在の状態ではない"), US_SCOPE_NOTE],
    popupNotes: [{ text: l3("庫容超過全美最大水庫，可能含天然湖泊調節量（清冊原值）", "Storage exceeds the largest U.S. reservoir and may include a natural lake (value as recorded)", "貯水容量が全米最大の貯水池を超える。天然湖の調節分を含む可能性（台帳の原値）"), when: (p) => str(p.storage_flag) !== "" }],
    sourceOrg: "U.S. Army Corps of Engineers, National Inventory of Dams", sourceUrl: "https://nid.sec.usace.army.mil/", license: US_LICENSE_PD, loading: loading("美國水壩載入中", "Loading U.S. dams", "米国のダムを読み込み中"),
  },
  {
    key: "usSportsFacilities", file: "us_sports_facilities.pmtiles", sourceId: "us-sports-facilities", srcMinzoom: 3, srcMaxzoom: 12, color: "#f472b6", count: 252_314, fetchedAt: US_WAVE34_FETCHED_AT,
    parts: [point("us-sports-facilities-circle", "sports_facilities", 3, propGetter("venue_type"), DENSE)],
    cats: SPORT_CATS,
    title: { props: ["name"], fallback: l3("運動設施", "Sports facility", "スポーツ施設") },
    fields: [
      num("confidence", "存在可信度（0–1）", "Existence confidence (0–1)", "存在の信頼度（0–1）", undefined, 2), txt("venue_type", "類型", "Type", "種別", VENUE_MAP),
      { prop: "source", label: l3("來源", "Source", "出典") }, { prop: "license", label: l3("授權", "Licence", "ライセンス") }, ...COUNTY_FIELDS,
    ],
    legendNotes: [l3("商業與群眾來源彙整（含私人健身房，約占一半），不是官方場館名冊，有漏收與分類錯誤", "Compiled from commercial and community sources (about half are private gyms); not an official register, with gaps and misclassifications", "民間・コミュニティ情報の集約（約半数は民間ジム）。公式名簿ではなく、漏れや分類の誤りがある"), US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "Overture Maps Foundation and contributors (places, 2026-12-16)", sourceUrl: "https://docs.overturemaps.org/guides/places/", license: l3("逐筆授權：CDLA-Permissive-2.0、Apache-2.0、CC0-1.0", "Per record: CDLA-Permissive-2.0, Apache-2.0, CC0-1.0", "レコードごと：CDLA-Permissive-2.0、Apache-2.0、CC0-1.0"), loading: loading("美國運動設施載入中", "Loading U.S. sports facilities", "米国のスポーツ施設を読み込み中"),
  },
  {
    key: "usParks", file: "us_parks.pmtiles", sourceId: "us-parks", srcMinzoom: 3, srcMaxzoom: 12, color: "#4ade80", count: 149_469, fetchedAt: US_WAVE34_FETCHED_AT, opacity: 0.85,
    parts: [polygon("us-parks-fill", "parks", propGetter("park_type"), { fillOpacity: 0.45, lowZoomHalo: { maxzoom: 8, width: [1.5, 1], blur: [1, 0.5], opacity: 0.7 } })],
    cats: PARK_CATS,
    title: { props: ["name"], fallback: l3("公園", "Park", "公園") },
    fields: [num("area_ha", "面積", "Area", "面積", l3("公頃", "ha", "ha"), 2), txt("park_type", "類型", "Type", "種別", PARK_TYPE_MAP), txt("access", "公眾進入", "Public access", "一般の立ち入り", ACCESS_MAP), txt("manager", "管理單位", "Manager", "管理者", MANAGER_MAP), STATE_ONLY],
    legendNotes: [
      l3("地方公園依各地上報收錄，沒畫到不代表沒有公園；同一公園可能分成多塊，面與面會重疊", "Local parks depend on what each area reports, so blank does not mean no park. One park may be several overlapping polygons", "地方の公園は各地の報告次第で、空白でも公園がないとは限らない。1 つの公園が複数の面に分かれ、重なることもある"),
      l3("USGS PAD-US 4.1，界線經簡化（約 10 公尺）", "USGS PAD-US 4.1; boundaries simplified (about 10 m)", "USGS PAD-US 4.1。境界は簡略化（約 10 m）"), US_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: "U.S. Geological Survey, Protected Areas Database of the United States (PAD-US) 4.1", sourceUrl: "https://www.usgs.gov/programs/gap-analysis-project/science/pad-us-data-overview", license: US_LICENSE_PD, loading: loading("美國公園載入中", "Loading U.S. parks", "米国の公園を読み込み中"),
  },
  {
    key: "usCemeteries", file: "us_cemeteries.pmtiles", sourceId: "us-cemeteries", srcMinzoom: 3, srcMaxzoom: 12, color: "#c084fc", count: 65_755, fetchedAt: US_WAVE34_FETCHED_AT, opacity: 0.85,
    parts: [
      point("us-cemeteries-circle", "cemetery_points", 3, constGetter("cemetery"), { maxzoom: CEMETERY_AREA_ZOOM, small: true, lowZoomPoint: { zoom: [5, 9], radius: 0.5, opacity: 0.7, stroke: 0 } }),
      polygon("us-cemeteries-fill", "cemeteries", constGetter("cemetery"), { fillOpacity: 0.6, minzoom: CEMETERY_AREA_ZOOM }),
    ],
    cats: [cat("cemetery", ["cemetery"], "#c084fc", "墓區範圍（65,755 面）", "Cemetery areas (65,755)", "墓地の範囲（65,755 面）")],
    title: { props: ["name"], fallback: l3("墓區", "Cemetery", "墓地") },
    fields: [num("area_ha", "面積", "Area", "面積", l3("公頃", "ha", "ha"), 3), STATE_ONLY],
    legendNotes: [l3("多數墓區沒有名稱；依人口普查局地標資料收錄，不保證完整。拉遠時以代表點顯示，拉近才顯示範圍", "Most cemeteries have no name; coverage follows Census landmark records and is not complete. Zoomed out, each site shows as a representative point; areas appear when zoomed in", "多くの墓地は名称がない。国勢調査局の地物データによるため網羅的ではない。縮小時は代表点、拡大すると範囲を表示"), US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "U.S. Census Bureau, TIGER/Line 2025 Area Landmarks (K2582)", sourceUrl: "https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.html", license: US_LICENSE_PD, loading: loading("美國墓區載入中", "Loading U.S. cemeteries", "米国の墓地を読み込み中"),
  },
  {
    key: "usBeachStations", file: "us_beach_stations.pmtiles", sourceId: "us-beach-stations", srcMinzoom: 3, srcMaxzoom: 13, color: "#2dd4bf", count: 6_843, fetchedAt: US_WAVE34_FETCHED_AT,
    parts: [point("us-beach-stations-circle", "beach_stations", 3, constGetter("station"), MEDIUM_DENSE)],
    cats: [cat("station", ["station"], "#2dd4bf", "海灘水質監測站（6,843）", "Beach monitoring stations (6,843)", "海水浴場の水質監視地点（6,843）")],
    title: { props: ["name"], fallback: l3("海灘水質監測站", "Beach monitoring station", "海水浴場の水質監視地点") },
    fields: [{ prop: "agency", label: l3("監測單位", "Agency", "実施機関") }, code("station_id", "站號", "Station number", "地点番号"), ...COUNTY_FIELDS],
    legendNotes: [l3("是水質取樣站的位置，不是開放游泳的海灘清單，也沒有水質結果或關閉公告", "Water sampling locations, not a list of open swimming beaches; no results or closure notices", "水質の採水地点の位置で、遊泳できる海水浴場の一覧ではない。測定結果や閉鎖情報はない"), l3("範圍：有監測的 27 州", "Scope: the 27 states with monitoring stations", "範囲：監視地点のある 27 州")],
    popupNotes: [], sourceOrg: "U.S. EPA BEACH Program", sourceUrl: "https://www.epa.gov/beaches", license: "EPA Data License", loading: loading("美國海灘監測站載入中", "Loading U.S. beach monitoring stations", "米国の海水浴場監視地点を読み込み中"),
  },
];

// ═════════════════════════ 郡災害風險與宣告（郡指標） ═════════════════════════

export const US_COUNTY_RISK_KEY = "usCountyRisk";
export const US_RISK_RATING_MAP = vmap([["Very High", "Very high", "非常に高い", "非常高"], ["Relatively High", "Relatively high", "やや高い", "偏高"], ["Relatively Moderate", "Relatively moderate", "中程度", "中等"], ["Relatively Low", "Relatively low", "やや低い", "偏低"], ["Very Low", "Very low", "非常に低い", "非常低"]]);
export const US_HAZARD_NAME_MAP = vmap([
  ["內陸淹水", "Inland flooding", "内水・河川洪水"], ["寒潮", "Cold wave", "寒波"], ["颶風", "Hurricane", "ハリケーン"], ["乾旱", "Drought", "干ばつ"], ["地震", "Earthquake", "地震"], ["冰雹", "Hail", "ひょう"], ["龍捲風", "Tornado", "竜巻"], ["野火", "Wildfire", "山火事"],
  ["雪崩", "Avalanche", "雪崩"], ["熱浪", "Heat wave", "熱波"], ["海嘯", "Tsunami", "津波"], ["冰暴", "Ice storm", "着氷性の嵐"], ["強風", "Strong wind", "強風"], ["海岸淹水", "Coastal flooding", "沿岸洪水"], ["山崩", "Landslide", "地すべり"], ["雷擊", "Lightning", "落雷"],
]);
const NO_DECL = l3("無資料（郡碼對不上，不是 0）", "No data (county codes do not match; not zero)", "データなし（郡コードが一致せず。0 ではない）");
export const US_RISK_METRICS: readonly UsCountyMetric[] = [
  { value: "rating", prop: "risk_rating", label: l3("災害風險等級（模型值）", "Hazard risk rating (modelled)", "災害リスク区分（モデル値）"), caption: l3("FEMA 全國風險指數（2025-12 版）的模型推估，不是實際損失紀錄", "Modelled estimate from the FEMA National Risk Index (December 2025), not recorded losses", "FEMA National Risk Index（2025-12 版）のモデル推計で、実際の被害記録ではない"), noData: null,
    categories: [
      { value: "Very High", color: "#ef4444", label: l3("非常高（17 郡）", "Very high (17)", "非常に高い（17）") },
      { value: "Relatively High", color: "#f97316", label: l3("偏高（162）", "Relatively high (162)", "やや高い（162）") },
      { value: "Relatively Moderate", color: "#facc15", label: l3("中等（420）", "Relatively moderate (420)", "中程度（420）") },
      { value: "Relatively Low", color: "#38bdf8", label: l3("偏低（1,200）", "Relatively low (1,200)", "やや低い（1,200）") },
      { value: "Very Low", color: "#818cf8", label: l3("非常低（1,345）", "Very low (1,345)", "非常に低い（1,345）") },
    ] },
  { value: "declarations", prop: "decl_total", label: l3("重大災害與緊急宣告次數", "Disaster declarations", "災害宣言の回数"), caption: l3("1953 年起指定到該郡的宣告件數（不含傳染病與全州宣告）", "Declarations naming the county since 1953 (excluding pandemic and statewide declarations)", "1953 年以降に郡が指定された宣言件数（感染症と州全域の宣言を除く）"), palette: "YlOrBr", noData: NO_DECL,
    breaks: [8, 13, 18, 23, 30], bandLabels: ["0–7", "8–12", "13–17", "18–22", "23–29", "≥30"] },
  { value: "loss", prop: "expected_annual_loss_usd", label: l3("推估年均損失（模型值）", "Expected annual loss (modelled)", "年間期待損失（モデル値）"), caption: l3("美元／年，FEMA 模型推估，不是實際損失；受郡的人口與資產規模影響", "USD per year, FEMA modelled estimate (not actual losses); scales with county population and assets", "米ドル／年。FEMA のモデル推計で実損害ではない。郡の人口・資産規模に左右される"), palette: "BuPu",
    breaks: [4e6, 8e6, 15e6, 32e6, 90e6], bandLabels: [l3("<400 萬", "<$4M", "400 万ドル未満"), l3("400–800 萬", "$4–8M", "400–800 万"), l3("800–1,500 萬", "$8–15M", "800–1,500 万"), l3("1,500–3,200 萬", "$15–32M", "1,500–3,200 万"), l3("3,200–9,000 萬", "$32–90M", "3,200–9,000 万"), l3("≥9,000 萬", "≥$90M", "9,000 万以上")] },
];
export const US_RISK_NOTES: readonly L3[] = [
  l3("風險指數與年均損失是模型值；宣告次數是歷史紀錄", "The risk rating and annual loss are modelled; declaration counts are historical records", "リスク区分と年間損失はモデル値、宣言回数は過去の記録"),
  l3("11 個郡（康乃狄克 9、阿拉斯加 2）的宣告欄是缺資料，不是 0", "Declaration data is missing (not zero) for 11 counties: 9 in Connecticut, 2 in Alaska", "11 郡（コネチカット 9、アラスカ 2）は宣言データが欠損（0 ではない）"),
  US_SCOPE_NOTE,
];

// ═════════════════════════ 第 7 波郡指標（事業單位、畜牧） ═════════════════════════

export const US_BUSINESS_KEY = "usCountyBusiness";
export const US_LIVESTOCK_KEY = "usCountyLivestock";
const BUSINESS_NODATA = l3("無資料或未公布（不是 0）", "No data or not published (not zero)", "データなし／非公表（0 ではない）");
export const US_BUSINESS_METRICS: readonly UsCountyMetric[] = [
  { value: "establishments", prop: "establishments", label: l3("事業單位數", "Business establishments", "事業所数"), caption: l3("2023 年有受僱員工的事業單位（處）", "Establishments with paid employees, 2023", "2023 年の雇用者のいる事業所（か所）"), palette: "YlGnBu", noData: BUSINESS_NODATA,
    breaks: [200, 400, 800, 2_000, 10_000], bandLabels: ["<200", "200–399", "400–799", "800–1,999", "2,000–9,999", "≥10,000"] },
  { value: "employment", prop: "employment", label: l3("受僱人數", "Employees", "従業者数"), caption: l3("人，2023 年（加雜訊的估計值）", "People, 2023 (noise-infused estimates)", "人、2023 年（ノイズ付加済みの推計）"), palette: "YlGnBu", noData: BUSINESS_NODATA,
    breaks: [2_000, 5_000, 10_000, 30_000, 150_000], bandLabels: [l3("<2,000", "<2,000", "2,000 未満"), "2,000–4,999", "5,000–9,999", "10,000–29,999", "30,000–149,999", "≥150,000"] },
  { value: "payroll", prop: "payroll_kusd", label: l3("全年薪資總額", "Annual payroll", "年間給与総額"), caption: l3("美元，2023 年（加雜訊的估計值）", "US dollars, 2023 (noise-infused estimates)", "米ドル、2023 年（ノイズ付加済みの推計）"), palette: "BuPu", noData: BUSINESS_NODATA,
    breaks: [80_000, 200_000, 500_000, 1_500_000, 10_000_000], bandLabels: [l3("<8,000 萬", "<$80M", "8,000 万ドル未満"), l3("8,000 萬–2 億", "$80–200M", "8,000 万–2 億"), l3("2–5 億", "$200–500M", "2–5 億"), l3("5–15 億", "$0.5–1.5B", "5–15 億"), l3("15–100 億", "$1.5–10B", "15–100 億"), l3("≥100 億", "≥$10B", "100 億以上")] },
  { value: "mfg", prop: "mfg_establishments", label: l3("製造業事業單位數", "Manufacturing establishments", "製造業の事業所数"), caption: l3("2023 年製造業有受僱員工的事業單位（處）", "Manufacturing establishments with paid employees, 2023", "2023 年の製造業事業所（か所）"), palette: "YlOrBr", noData: BUSINESS_NODATA,
    breaks: [10, 20, 40, 100, 400], bandLabels: ["<10", "10–19", "20–39", "40–99", "100–399", "≥400"] },
  { value: "mfg_employment", prop: "mfg_employment", label: l3("製造業受僱人數", "Manufacturing employees", "製造業の従業者数"), caption: l3("人，2023 年（加雜訊的估計值）", "People, 2023 (noise-infused estimates)", "人、2023 年（ノイズ付加済みの推計）"), palette: "YlOrBr", noData: BUSINESS_NODATA,
    breaks: [200, 800, 2_000, 5_000, 15_000], bandLabels: ["<200", "200–799", "800–1,999", "2,000–4,999", "5,000–14,999", "≥15,000"] },
];
export const US_BUSINESS_NOTES: readonly L3[] = [
  l3("只含有受僱員工的事業單位，不含自營無員工者、多數政府機關與農場", "Only establishments with paid employees; excludes the self-employed with no staff, most government and farms", "雇用者のいる事業所のみ。無雇用の自営業、大半の政府機関、農場は含まない"),
  l3("來源不公布的郡留空，不是 0", "Counties the source does not publish are left blank, not zero", "情報源が公表しない郡は空欄で、0 ではない"),
  US_SCOPE_NOTE,
];
const LIVESTOCK_NODATA = l3("未公布或無資料（不是 0）", "Withheld or no data (not zero)", "非公表またはデータなし（0 ではない）");
const headBands = (b: readonly number[]) => [`<${b[0]!.toLocaleString("en-US")}`, ...b.slice(0, -1).map((v, i) => `${v.toLocaleString("en-US")}–${(b[i + 1]! - 1).toLocaleString("en-US")}`), `≥${b[b.length - 1]!.toLocaleString("en-US")}`];
const herd = (value: string, prop: string, label: L3, caption: L3, breaks: readonly number[]): UsCountyMetric =>
  ({ value, prop, label, caption, palette: "YlOrBr", noData: LIVESTOCK_NODATA, breaks, bandLabels: headBands(breaks) });
const STOCK_CAPTION = l3("頭（隻），2022 年底在養數量", "Head on hand at the end of 2022", "頭・羽、2022 年末の飼養数");
export const US_LIVESTOCK_METRICS: readonly UsCountyMetric[] = [
  herd("cattle", "cattle", l3("牛", "Cattle", "牛"), STOCK_CAPTION, [4_000, 10_000, 20_000, 40_000, 90_000]),
  herd("hogs", "hogs", l3("豬", "Hogs", "豚"), STOCK_CAPTION, [60, 200, 1_000, 15_000, 150_000]),
  herd("layers", "layers", l3("蛋雞", "Laying hens", "採卵鶏"), STOCK_CAPTION, [500, 1_000, 2_500, 6_500, 250_000]),
  herd("broilers", "broilers_sold", l3("肉雞（全年出售）", "Broilers sold", "ブロイラー（年間出荷）"), l3("隻，2022 全年出售量，不可和在養數量相比", "Birds sold during 2022; not comparable with inventories", "羽、2022 年の年間出荷数。飼養数とは比較できない"), [300, 1_000, 10_000, 1_000_000, 30_000_000]),
  herd("sheep", "sheep", l3("羊（綿羊）", "Sheep", "羊"), STOCK_CAPTION, [200, 500, 900, 1_700, 5_000]),
];
export const US_LIVESTOCK_NOTES: readonly L3[] = [
  l3("2022 年農業普查的郡合計，不是牧場位置", "County totals from the 2022 Census of Agriculture, not farm locations", "2022 年農業センサスの郡合計で、牧場の位置ではない"),
  l3("保密值（未公布）與沒有資料一律留空，不是 0；康乃狄克整州空白", "Withheld values and missing data are left blank, not zero; all of Connecticut is blank", "秘匿値と欠損は空欄で 0 ではない。コネチカット州は全域が空欄"),
  US_SCOPE_NOTE,
];

// ═════════════════════════ 第 5 波（環境、自然保護、林業） ═════════════════════════

const STATE_OR_NONE: PhField = { ...STATE_ONLY, showMissing: true };
const optYear = (prop: string, zh: string, en: string, ja: string): PhField => ({ prop, label: l3(zh, en, ja), kind: "year" });
const SHORT_TONS = l3("短噸", "short tons", "ショートトン");
const HA = l3("公頃", "ha", "ha");
const METRE = l3("公尺", "m", "m");
const CC_BY = l3("CC BY 4.0", "CC BY 4.0", "CC BY 4.0");
const EPA_LICENSE = l3("EPA 資料使用授權（data.gov 標 CC0 1.0）", "EPA data licence (listed as CC0 1.0 on data.gov)", "EPA データ利用許諾（data.gov では CC0 1.0）");

const LANDFILL_CATS: readonly PhCat[] = [
  cat("open", ["營運中"], "#f97316", "營運中（1,236）", "Operating (1,236)", "稼働中（1,236）"),
  cat("closed", ["已關閉"], "#94a3b8", "已關閉（1,041）", "Closed (1,041)", "閉鎖済み（1,041）"),
  cat("unknown", ["未知"], "#a78bfa", "狀態未知（10）", "Status unknown (10)", "状態不明（10）"),
];
const LANDFILL_STATUS_MAP = vmap([["營運中", "Operating", "稼働中"], ["已關閉", "Closed", "閉鎖済み"], ["未知", "Unknown", "不明"]]);
const OWNERSHIP_MAP = vmap([["公有", "Public", "公有"], ["民營", "Private", "民営"], ["未填", "Not filled in", "未記入"]]);
const GAS_MAP = vmap([["有", "Yes", "あり"], ["無", "No", "なし"], ["未填", "Not filled in", "未記入"]]);

const WEATHER_CATS: readonly PhCat[] = [
  cat("cocorahs", ["CoCoRaHS 志願雨量站"], "#38bdf8", "志願雨量站 CoCoRaHS（21,879）", "CoCoRaHS volunteer rain gauges (21,879)", "CoCoRaHS ボランティア雨量観測（21,879）"),
  cat("coop", ["合作觀測員站（COOP）"], "#4ade80", "合作觀測員站 COOP（5,360）", "Cooperative observer stations, COOP (5,360)", "協力観測員の観測所 COOP（5,360）"),
  cat("wban", ["機場等正式氣象站（WBAN）"], "#facc15", "機場等正式氣象站（1,456）", "Airport and other official stations (1,456)", "空港などの公式観測所（1,456）"),
  cat("snotel", ["山區積雪站（SNOTEL）"], "#c084fc", "山區積雪站 SNOTEL（826）", "SNOTEL mountain snow stations (826)", "山岳積雪観測所 SNOTEL（826）"),
];
const NETWORK_MAP = vmap([["CoCoRaHS 志願雨量站", "CoCoRaHS volunteer rain gauge", "CoCoRaHS ボランティア雨量観測"], ["合作觀測員站（COOP）", "Cooperative observer (COOP)", "協力観測員（COOP）"], ["機場等正式氣象站（WBAN）", "Airport or other official station (WBAN)", "空港などの公式観測所（WBAN）"], ["山區積雪站（SNOTEL）", "Mountain snow station (SNOTEL)", "山岳積雪観測所（SNOTEL）"]]);
const OBSERVES_MAP = vmap([["只有降水或降雪", "Precipitation or snow only", "降水・降雪のみ"], ["氣溫與降水", "Temperature and precipitation", "気温と降水"], ["只有氣溫", "Temperature only", "気温のみ"], ["其他要素", "Other elements", "その他の要素"]]);

const AQ_CATS: readonly PhCat[] = [
  cat("both", ["PM2.5 與臭氧"], "#c084fc", "PM2.5 與臭氧（637）", "PM2.5 and ozone (637)", "PM2.5 とオゾン（637）"),
  cat("pm", ["PM2.5（無臭氧）"], "#fb923c", "PM2.5，無臭氧（662）", "PM2.5 without ozone (662)", "PM2.5（オゾンなし）（662）"),
  cat("o3", ["臭氧（無 PM2.5）"], "#38bdf8", "臭氧，無 PM2.5（567）", "Ozone without PM2.5 (567)", "オゾン（PM2.5 なし）（567）"),
  cat("other", ["其他項目"], "#94a3b8", "其他項目（380）", "Other pollutants (380)", "その他の項目（380）"),
];
const AQ_CAT_MAP = vmap([["PM2.5 與臭氧", "PM2.5 and ozone", "PM2.5 とオゾン"], ["PM2.5（無臭氧）", "PM2.5 without ozone", "PM2.5（オゾンなし）"], ["臭氧（無 PM2.5）", "Ozone without PM2.5", "オゾン（PM2.5 なし）"], ["其他項目", "Other pollutants", "その他の項目"]]);
// 監測項目是固定順序的組合字串（analytics w05 build 的 ORDER），譯名由單項組出來
const AQ_PARAM_ROWS = [["PM2.5", "PM2.5", "PM2.5"], ["PM10", "PM10", "PM10"], ["臭氧", "ozone", "オゾン"], ["二氧化氮", "nitrogen dioxide", "二酸化窒素"], ["二氧化硫", "sulphur dioxide", "二酸化硫黄"], ["一氧化碳", "carbon monoxide", "一酸化炭素"], ["鉛", "lead", "鉛"], ["其他污染物成分", "other pollutant species", "その他の汚染成分"]] as const;
const AQ_PARAMS_MAP = vmap(Array.from({ length: 2 ** AQ_PARAM_ROWS.length - 1 }, (_, i) => {
  const rows = AQ_PARAM_ROWS.filter((_row, bit) => ((i + 1) >> bit) & 1);
  return [rows.map((r) => r[0]).join("、"), rows.map((r) => r[1]).join(", "), rows.map((r) => r[2]).join("、")] as const;
}));
const SETTING_MAP = vmap([["鄉村", "Rural", "地方部"], ["郊區", "Suburban", "郊外"], ["都市", "Urban", "都市部"], ["未填", "Not filled in", "未記入"]]);

const NPL_CATS: readonly PhCat[] = [
  cat("final", ["列管中"], "#ef4444", "列管中（1,315）", "On the list (1,315)", "指定中（1,315）"),
  cat("proposed", ["提議列入"], "#facc15", "提議列入（36）", "Proposed (36)", "指定提案中（36）"),
  cat("deleted", ["已除名"], "#4ade80", "已除名（454）", "Deleted from the list (454)", "指定解除（454）"),
];
const NPL_MAP = vmap([["列管中", "On the list", "指定中"], ["提議列入", "Proposed", "指定提案中"], ["已除名", "Deleted", "指定解除"]]);
const BOUNDARY_MAP = vmap([["有", "Yes", "あり"], ["無（僅代表點）", "No (representative point only)", "なし（代表点のみ）"]]);
const FEDERAL_MAP = vmap([["是", "Yes", "はい"], ["否", "No", "いいえ"], ["未填", "Not filled in", "未記入"]]);
const NPL_NO_BOUNDARY = ["==", ["get", "has_boundary"], "無（僅代表點）"];

const FOREST_UNIT_CATS: readonly PhCat[] = [
  cat("forest", ["國有林"], "#22c55e", "國有林（105）", "National forests (105)", "国有林（105）"),
  cat("grassland", ["國家草原"], "#eab308", "國家草原（1）", "National grassland (1)", "国立草原（1）"),
  cat("other_unit", ["其他林務署單位"], "#14b8a6", "其他林務署單位（5）", "Other Forest Service units (5)", "その他の森林局管轄区（5）"),
];
const FOREST_UNIT_MAP = vmap([["國有林", "National forest", "国有林"], ["國家草原", "National grassland", "国立草原"], ["其他林務署單位", "Other Forest Service unit", "その他の森林局管轄区"]]);

const REC_ROWS = [
  ["camp", "露營地", "#22c55e", "15,570", "Campgrounds", "キャンプ場"],
  ["trailhead", "步道口", "#f97316", "7,363", "Trailheads", "登山口"],
  ["picnic", "野餐與日間活動", "#facc15", "2,350", "Picnic and day use", "ピクニック・日帰り利用"],
  ["boat", "船艇、釣魚與戲水", "#38bdf8", "2,029", "Boating, fishing and swimming", "ボート・釣り・水遊び"],
  ["view", "觀景與解說", "#c084fc", "1,488", "Viewpoints and interpretation", "展望・解説"],
  ["lookout", "瞭望台與小屋", "#f472b6", "817", "Lookouts and cabins", "展望塔・山小屋"],
  ["other_rec", "其他活動與住宿", "#94a3b8", "724", "Other activities and lodging", "その他の活動・宿泊"],
  ["snow", "雪地活動", "#e2e8f0", "447", "Snow activities", "雪上活動"],
  ["visitor", "遊客中心與服務站", "#ef4444", "299", "Visitor centres and offices", "ビジターセンター・案内所"],
] as const;
const REC_CATS: readonly PhCat[] = REC_ROWS.map(([id, v, color, n, en, ja]) => cat(id, [v], color, `${v}（${n}）`, `${en} (${n})`, `${ja}（${n}）`));
const REC_MAP = vmap(REC_ROWS.map(([, v, , , en, ja]) => [v, en, ja] as const));
const FEE_MAP = vmap([["免費", "Free", "無料"], ["收費", "Fee", "有料"], ["未填", "Not filled in", "未記入"]]);

const FS_ROAD_CATS: readonly PhCat[] = [
  cat("high_clearance", ["高底盤車輛"], "#f97316", "只適合高底盤車（139,748）", "High-clearance vehicles only (139,748)", "車高の高い車両向け（139,748）"),
  cat("passenger", ["一般小客車可通行", "一般小客車（舒適度中）", "一般小客車（舒適度高）"], "#38bdf8", "一般小客車可通行（31,050）", "Passable by passenger cars (31,050)", "普通乗用車で通行可（31,050）"),
];
const MAINT_MAP = vmap([["高底盤車輛", "High-clearance vehicles", "車高の高い車両向け"], ["一般小客車可通行", "Passenger cars", "普通乗用車可"], ["一般小客車（舒適度中）", "Passenger cars, moderate comfort", "普通乗用車可（快適度 中）"], ["一般小客車（舒適度高）", "Passenger cars, high comfort", "普通乗用車可（快適度 高）"]]);
const SURFACE_MAP = vmap([
  ["NATIVE MATERIAL", "Native material", "現地土", "原地土石"], ["CRUSHED AGGREGATE OR GRAVEL", "Crushed aggregate or gravel", "砕石・砂利", "碎石或礫石"], ["IMPROVED NATIVE MATERIAL", "Improved native material", "改良した現地土", "改良原地土石"],
  ["ASPHALT", "Asphalt", "アスファルト", "瀝青"], ["BITUMINOUS SURFACE TREATMENT", "Bituminous surface treatment", "瀝青表面処理", "瀝青表面處理"], ["PAVED", "Paved", "舗装", "鋪面"], ["PORTLAND CEMENT CONCRETE", "Concrete", "コンクリート", "水泥混凝土"], ["COMPACTED SOIL", "Compacted soil", "締固め土", "夯實土"], ["FROZEN SOIL", "Frozen soil", "凍土", "凍土"],
]);
const ROAD_WIDTHS: Readonly<Record<string, readonly [number, number]>> = { "高底盤車輛": [0.8, 1.6], "一般小客車可通行": [1.2, 2.4], "一般小客車（舒適度中）": [1.2, 2.4], "一般小客車（舒適度高）": [1.2, 2.4] };

const ROADLESS_CATS: readonly PhCat[] = [
  cat("r2001", ["2001 全國無道路規則"], "#10b981", "2001 全國規則（2,294）", "2001 national rule (2,294)", "2001 年の全国規則（2,294）"),
  cat("colorado", ["2012 科羅拉多州規則"], "#60a5fa", "2012 科羅拉多州規則（369）", "2012 Colorado rule (369)", "2012 年コロラド州規則（369）"),
  cat("idaho", ["2008 愛達荷州規則"], "#fbbf24", "2008 愛達荷州規則（275）", "2008 Idaho rule (275)", "2008 年アイダホ州規則（275）"),
];
const ROADLESS_MAP = vmap([["2001 全國無道路規則", "2001 national roadless rule", "2001 年の全国規則"], ["2012 科羅拉多州規則", "2012 Colorado rule", "2012 年コロラド州規則"], ["2008 愛達荷州規則", "2008 Idaho rule", "2008 年アイダホ州規則"]]);

const PA_ROWS = [
  ["easement", "保育地役權", "#a3e635", "66,893", "Conservation easements", "保全地役権"],
  ["local", "地方與民間保育地", "#2dd4bf", "27,147", "Local and private conservation land", "地方・民間の保全地"],
  ["state", "州立保育區與公園", "#38bdf8", "17,691", "State conservation areas and parks", "州の保護区・公園"],
  ["other_fed", "其他聯邦與特別指定區", "#94a3b8", "5,503", "Other federal and special designations", "その他の連邦指定・特別指定区"],
  ["wilderness", "荒野區與荒野研究區", "#f97316", "1,780", "Wilderness and wilderness study areas", "原生自然地域と調査地域"],
  ["refuge", "國家野生動物保護區", "#facc15", "1,248", "National wildlife refuges", "国立野生生物保護区"],
  ["marine", "海洋保護區", "#6366f1", "928", "Marine protected areas", "海洋保護区"],
  ["research", "研究自然區與環境關注區", "#c084fc", "700", "Research natural and environmental concern areas", "研究自然地域・環境重点地域"],
  ["nps", "國家公園系統與國家紀念區", "#f472b6", "209", "National Park System and national monuments", "国立公園システム・国定記念物"],
] as const;
const PA_CATS: readonly PhCat[] = PA_ROWS.map(([id, v, color, n, en, ja]) => cat(id, [v], color, `${v}（${n}）`, `${en} (${n})`, `${ja}（${n}）`));
const PA_MAP = vmap(PA_ROWS.map(([, v, , , en, ja]) => [v, en, ja] as const));
const PA_DESIGNATION_MAP = vmap([
  ["保育地役權", "Conservation easement", "保全地役権"], ["民間保育地", "Private conservation land", "民間の保全地"], ["州立保育區", "State conservation area", "州の保護区"], ["地方保育區", "Local conservation area", "地方の保護区"], ["其他指定", "Other designation", "その他の指定"], ["遊憩區", "Recreation area", "レクリエーション地域"],
  ["國家野生動物保護區", "National wildlife refuge", "国立野生生物保護区"], ["州立公園", "State park", "州立公園"], ["荒野區", "Wilderness area", "原生自然地域"], ["海洋保護區", "Marine protected area", "海洋保護区"], ["荒野研究區", "Wilderness study area", "原生自然調査地域"], ["研究自然區", "Research natural area", "研究自然地域"],
  ["野生及景觀河川", "Wild and scenic river", "原生景観河川"], ["地方公園", "Local park", "地方の公園"], ["國家保育區", "National conservation area", "国立保全地域"], ["其他州指定區", "Other state designation", "その他の州指定区"], ["國家紀念區", "National monument", "国定記念物"], ["國家公園系統", "National Park System unit", "国立公園システム"],
  ["州立荒野區", "State wilderness", "州の原生自然地域"], ["研究與教育用地", "Research and education land", "研究・教育用地"], ["歷史或文化保護區", "Historic or cultural area", "歴史・文化保護区"], ["其他聯邦指定區", "Other federal designation", "その他の連邦指定区"], ["特別指定區", "Special designation", "特別指定区"], ["重要環境關注區", "Area of critical environmental concern", "重要環境懸念地域"],
]);
const GAP_MAP = vmap([["GAP 1（嚴格保護）", "GAP 1 (strict protection)", "GAP 1（厳格な保護）"], ["GAP 2（保護，容許部分管理利用）", "GAP 2 (protected, some management use)", "GAP 2（保護、一部の管理利用可）"]]);
const PA_ACCESS_MAP = vmap([["不開放", "Closed to the public", "立入不可"], ["開放", "Open", "立入可"], ["未知", "Unknown", "不明"], ["限制進入", "Restricted", "立入制限"]]);

const CH_CATS: readonly PhCat[] = [
  cat("endangered", ["瀕危"], "#ef4444", "瀕危（660）", "Endangered (660)", "絶滅危惧（660）"),
  cat("threatened", ["受威脅"], "#fbbf24", "受威脅（187）", "Threatened (187)", "準絶滅危惧（187）"),
  cat("proposed_listing", ["提議列瀕危", "提議列受威脅"], "#c084fc", "提議列名（26）", "Proposed for listing (26)", "指定提案中（26）"),
];
const LISTING_MAP = vmap([["瀕危", "Endangered", "絶滅危惧（endangered）"], ["受威脅", "Threatened", "準絶滅危惧（threatened）"], ["提議列瀕危", "Proposed endangered", "絶滅危惧の指定提案"], ["提議列受威脅", "Proposed threatened", "準絶滅危惧の指定提案"]]);
const CH_STATUS_MAP = vmap([["最終指定", "Final designation", "最終指定"], ["提議指定", "Proposed designation", "指定提案"]]);

const OBS_CATS: readonly PhCat[] = [
  cat("o1", ["1,000–9,999 筆"], "#3b528b", "1,000–9,999 筆（305 郡）", "1,000–9,999 records (305 counties)", "1,000～9,999 件（305 郡）"),
  cat("o2", ["1 萬–10 萬筆"], "#21918c", "1 萬–10 萬筆（1,456 郡）", "10,000–100,000 records (1,456 counties)", "1 万～10 万件（1,456 郡）"),
  cat("o3", ["10 萬–50 萬筆"], "#5ec962", "10 萬–50 萬筆（887 郡）", "100,000–500,000 records (887 counties)", "10 万～50 万件（887 郡）"),
  cat("o4", ["50 萬–100 萬筆"], "#b5de2b", "50 萬–100 萬筆（234 郡）", "500,000–1 million records (234 counties)", "50 万～100 万件（234 郡）"),
  cat("o5", ["100 萬筆以上"], "#fde725", "100 萬筆以上（250 郡）", "Over 1 million records (250 counties)", "100 万件以上（250 郡）"),
  cat("o0", [""], US_NOT_COVERED_COLOR, "無資料（12 郡）", "No data (12 counties)", "データなし（12 郡）"),
];

export const US_WAVE5_SPECS: readonly UsLayerSpec[] = [
  {
    key: "usLandfills", file: "us_landfills.pmtiles", sourceId: "us-landfills", srcMinzoom: 3, srcMaxzoom: 12, color: "#f97316", count: 2_287, fetchedAt: US_WAVE34_FETCHED_AT,
    parts: [point("us-landfills-circle", "landfills", 3, propGetter("status"))],
    cats: LANDFILL_CATS,
    title: { props: ["name"], fallback: l3("掩埋場", "Landfill", "埋立処分場") },
    fields: [
      txt("status", "狀態", "Status", "状態", LANDFILL_STATUS_MAP), year("year_opened", "啟用年", "Year opened", "開設年"),
      optYear("closed_year", "已關閉年", "Year closed", "閉鎖した年"), optYear("expected_closure_year", "預計關閉年（預估）", "Expected closure (estimate)", "閉鎖予定年（見込み）"),
      num("waste_in_place_t", "已掩埋量", "Waste in place", "埋立量", SHORT_TONS), year("waste_year", "掩埋量資料年", "Waste figure year", "埋立量の年"),
      txt("ownership", "公有或民營", "Ownership", "所有区分", OWNERSHIP_MAP), txt("gas_collection", "沼氣收集", "Gas collection", "ガス回収", GAS_MAP), ...COUNTY_FIELDS,
    ],
    legendNotes: [l3("2024 年 9 月版。以沼氣利用為目的的清冊，不保證涵蓋所有掩埋場；沒有座標的場不在圖上", "September 2024 release. A register built for landfill-gas projects, not guaranteed to be complete; sites without coordinates are not shown", "2024 年 9 月版。埋立ガス利用を目的とした名簿で網羅性は保証されない。座標のない処分場は表示しない"), US_SCOPE_NOTE],
    popupNotes: [
      { text: l3("關閉年：無資料", "Year closed: no data", "閉鎖した年：データなし"), when: (p) => str(p.status) === "已關閉" && str(p.closed_year) === "" },
      { text: l3("預計關閉年：無資料", "Expected closure year: no data", "閉鎖予定年：データなし"), when: (p) => str(p.status) === "營運中" && str(p.expected_closure_year) === "" },
      NEAREST,
    ],
    sourceOrg: "U.S. EPA Landfill Methane Outreach Program", sourceUrl: "https://www.epa.gov/lmop/landfill-technical-data", license: US_LICENSE_PD, loading: loading("美國掩埋場載入中", "Loading U.S. landfills", "米国の埋立処分場を読み込み中"),
  },
  {
    key: "usWeatherStations", file: "us_weather_stations.pmtiles", sourceId: "us-weather-stations", srcMinzoom: 3, srcMaxzoom: 12, color: "#38bdf8", count: 29_521, fetchedAt: US_WAVE34_FETCHED_AT,
    parts: [point("us-weather-stations-circle", "weather_stations", 3, propGetter("network"), MEDIUM_DENSE)],
    cats: WEATHER_CATS,
    title: { props: ["name"], fallback: l3("氣象站", "Weather station", "気象観測所") },
    fields: [txt("network", "觀測網", "Network", "観測網", NETWORK_MAP), txt("observes", "觀測要素", "Observes", "観測要素", OBSERVES_MAP), year("first_year", "資料起始年", "Records since", "記録開始年"), num("elevation_m", "海拔", "Elevation", "標高", METRE, 1), code("station_id", "站號", "Station number", "地点番号"), ...COUNTY_FIELDS],
    legendNotes: [l3("只有現役站位，沒有即時或歷史量測值；多數是只量雨雪的志願站", "Locations of active stations only, with no live or past readings; most are volunteer gauges measuring rain and snow", "現役観測所の位置のみで、現在値も過去の観測値も含まない。多くは雨や雪だけを測るボランティア観測"), US_SCOPE_NOTE],
    popupNotes: [NEAREST], sourceOrg: "NOAA National Centers for Environmental Information, GHCN-Daily", sourceUrl: "https://www.ncei.noaa.gov/pub/data/ghcn/daily/", license: US_LICENSE_PD, loading: loading("美國氣象站載入中", "Loading U.S. weather stations", "米国の気象観測所を読み込み中"),
  },
  {
    key: "usAirQualityStations", file: "us_air_quality_stations.pmtiles", sourceId: "us-air-quality-stations", srcMinzoom: 3, srcMaxzoom: 12, color: "#c084fc", count: 2_246, fetchedAt: US_WAVE34_FETCHED_AT,
    parts: [point("us-air-quality-stations-circle", "air_quality_stations", 3, propGetter("category"))],
    cats: AQ_CATS,
    title: { props: ["name"], fallback: l3("空氣品質監測站", "Air quality monitor", "大気質観測局") },
    fields: [txt("category", "主要項目", "Main pollutants", "主な項目", AQ_CAT_MAP), { prop: "parameters", label: l3("監測項目", "Parameters", "測定項目"), showMissing: true, map: AQ_PARAMS_MAP }, txt("setting", "環境", "Setting", "立地", SETTING_MAP), code("site_id", "站號", "Site number", "地点番号"), CITY, ...COUNTY_FIELDS],
    legendNotes: [l3("只有現役站位與監測項目，不是即時濃度；資料擷取於 2026-06-26", "Active monitor locations and what they measure, not live concentrations; extracted 26 June 2026", "現役観測局の位置と測定項目のみで、濃度の現在値ではない。データ抽出日は 2026-06-26"), US_SCOPE_NOTE],
    popupNotes: [NEAREST], sourceOrg: "U.S. EPA Air Quality System", sourceUrl: "https://aqs.epa.gov/aqsweb/airdata/download_files.html", license: US_LICENSE_PD, loading: loading("美國空品監測站載入中", "Loading U.S. air quality monitors", "米国の大気質観測局を読み込み中"),
  },
  {
    key: "usSuperfundSites", file: "us_superfund_sites.pmtiles", sourceId: "us-superfund-sites", srcMinzoom: 3, srcMaxzoom: 12, color: "#ef4444", count: 1_805, fetchedAt: US_WAVE34_FETCHED_AT,
    parts: [
      point("us-superfund-points-circle", "superfund_points", 3, propGetter("status"), { maxzoom: 9 }),
      polygon("us-superfund-fill", "superfund_sites", propGetter("status"), { minzoom: 9, fillOpacity: 0.5 }),
      point("us-superfund-noboundary-circle", "superfund_sites", 9, propGetter("status"), { filter: NPL_NO_BOUNDARY }),
    ],
    cats: NPL_CATS,
    title: { props: ["name"], fallback: l3("污染場址", "Superfund site", "汚染サイト") },
    fields: [txt("status", "列管狀態", "List status", "指定状況", NPL_MAP), { prop: "area_ha", label: l3("邊界面積", "Boundary area", "境界の面積"), kind: "num", digits: 2, unit: HA }, txt("federal_facility", "聯邦設施", "Federal facility", "連邦施設", FEDERAL_MAP), txt("has_boundary", "場址邊界", "Site boundary", "敷地境界", BOUNDARY_MAP), { prop: "city", label: CITY.label }, ...COUNTY_FIELDS, { prop: "url", label: l3("EPA 場址頁", "EPA site page", "EPA のサイトページ"), kind: "link" }],
    legendNotes: [l3("超級基金國家優先清單（NPL）。邊界是 EPA 繪製的場址範圍，不代表實際污染範圍或產權界線；拉遠時以代表點顯示", "Superfund National Priorities List. Boundaries are EPA-drawn site extents, not the contaminated area or property lines; zoomed out, sites show as representative points", "スーパーファンド全国優先リスト（NPL）。境界は EPA が描いたサイト範囲で、汚染範囲や所有界ではない。縮小時は代表点で表示"), US_SCOPE_NOTE],
    popupNotes: [NEAREST], sourceOrg: "U.S. EPA, Superfund National Priorities List", sourceUrl: "https://www.epa.gov/superfund/superfund-national-priorities-list-npl", license: EPA_LICENSE, loading: loading("美國污染場址載入中", "Loading U.S. Superfund sites", "米国の汚染サイトを読み込み中"),
  },
  {
    key: "usNationalForests", file: "us_national_forests.pmtiles", sourceId: "us-national-forests", srcMinzoom: 3, srcMaxzoom: 10, color: "#22c55e", count: 111, fetchedAt: US_WAVE34_FETCHED_AT, opacity: 0.85,
    parts: [polygon("us-national-forests-fill", "national_forests", propGetter("unit_type"), { fillOpacity: 0.4 })],
    cats: FOREST_UNIT_CATS,
    title: { props: ["name"], fallback: l3("國有林", "National forest", "国有林") },
    fields: [txt("unit_type", "類型", "Type", "種別", FOREST_UNIT_MAP), { prop: "area_km2", label: l3("邊界內面積", "Area within boundary", "境界内の面積"), kind: "area" }, code("region", "林務署分區", "Forest Service region", "森林局の管区"), STATE_ONLY],
    legendNotes: [l3("行政邊界，界內含私有與其他機關土地，不等於國有林實際持有地", "Administrative boundaries that include private and other agencies' land; not the land the Forest Service actually owns", "行政上の境界で、民有地や他機関の土地も含む。森林局の実際の所有地とは一致しない"), US_SCOPE_NOTE],
    popupNotes: [{ text: l3("跨州的單位只標一個代表州", "Units spanning states list one representative state", "複数の州にまたがる区域は代表する 1 州のみ表示") }], sourceOrg: "USDA Forest Service", sourceUrl: "https://apps.fs.usda.gov/arcx/rest/services/EDW/EDW_ForestSystemBoundaries_01/MapServer/0", license: CC_BY, loading: loading("美國國有林邊界載入中", "Loading U.S. national forest boundaries", "米国の国有林の境界を読み込み中"),
  },
  {
    key: "usForestRecreationSites", file: "us_forest_recreation_sites.pmtiles", sourceId: "us-forest-recreation-sites", srcMinzoom: 3, srcMaxzoom: 12, color: "#22c55e", count: 31_087, fetchedAt: US_WAVE34_FETCHED_AT,
    parts: [point("us-forest-recreation-sites-circle", "forest_recreation_sites", 3, propGetter("category"), MEDIUM_DENSE)],
    cats: REC_CATS,
    title: { props: ["name"], fallback: l3("國有林遊憩點", "Forest recreation site", "国有林のレクリエーション地点") },
    fields: [txt("category", "類型", "Type", "種別", REC_MAP), txt("fee", "收費", "Fee", "利用料", FEE_MAP), num("capacity", "容量（單位未說明）", "Capacity (unit not stated)", "収容数（単位の記載なし）"), ...COUNTY_FIELDS],
    legendNotes: [l3("不含私人休閒小屋與污水傾倒站；開放狀態隨季節變動，本層不顯示", "Private recreation residences and dump stations are omitted; seasonal opening status is not shown", "私有の別荘と汚水投棄施設は除く。季節ごとの開放状況は表示しない"), US_SCOPE_NOTE],
    popupNotes: [NEAREST], sourceOrg: "USDA Forest Service", sourceUrl: "https://apps.fs.usda.gov/arcx/rest/services/EDW/EDW_RecInfraRecreationSites_02/MapServer/0", license: CC_BY, loading: loading("美國國有林遊憩點載入中", "Loading U.S. forest recreation sites", "米国の国有林レクリエーション地点を読み込み中"),
  },
  {
    key: "usForestRoads", file: "us_forest_roads.pmtiles", sourceId: "us-forest-roads", srcMinzoom: 3, srcMaxzoom: 12, color: "#f97316", count: 170_798, fetchedAt: US_WAVE34_FETCHED_AT,
    parts: [line("us-forest-roads-line", "forest_roads", propGetter("maint_level"), { lineWidth: ROAD_WIDTHS, lowZoomLine: { zoom: 4, width: 0.8, opacity: 0.8 } })],
    cats: FS_ROAD_CATS,
    title: { props: ["name"], fallback: l3("林道", "Forest road", "林道") },
    fields: [txt("maint_level", "養護等級", "Maintenance level", "維持管理の水準", MAINT_MAP), txt("surface", "路面", "Surface", "路面", SURFACE_MAP), num("length_km", "段長", "Segment length", "区間の長さ", l3("公里", "km", "km"), 2), code("road_id", "道路編號", "Road number", "路線番号"), ...COUNTY_FIELDS],
    legendNotes: [l3("約 82% 只適合高底盤車輛；能否通行依當地公告。只含林務署現存道路；拉遠時只顯示部分路段", "About 82% suit high-clearance vehicles only; check local notices for access. Existing Forest Service roads only; wide views show a sample of segments", "約 82% は車高の高い車両向け。通行可否は現地の告知で確認。森林局の現存道路のみで、広域では一部の区間だけを表示"), US_SCOPE_NOTE],
    popupNotes: [NEAREST], sourceOrg: "USDA Forest Service", sourceUrl: "https://apps.fs.usda.gov/arcx/rest/services/EDW/EDW_RoadBasic_01/MapServer/0", license: CC_BY, loading: loading("美國林道載入中", "Loading U.S. forest roads", "米国の林道を読み込み中"),
  },
  {
    key: "usRoadlessAreas", file: "us_roadless_areas.pmtiles", sourceId: "us-roadless-areas", srcMinzoom: 3, srcMaxzoom: 11, color: "#10b981", count: 2_938, fetchedAt: US_WAVE34_FETCHED_AT, opacity: 0.85,
    parts: [polygon("us-roadless-areas-fill", "roadless_areas", propGetter("rule"), { fillOpacity: 0.5, lowZoomHalo: { maxzoom: 7, width: [2, 1], blur: [1.5, 0.5], opacity: 0.8 } })],
    cats: ROADLESS_CATS,
    title: { props: ["name"], fallback: l3("無道路區", "Roadless area", "道路のない区域") },
    fields: [txt("rule", "適用規則", "Applicable rule", "適用される規則", ROADLESS_MAP), { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" }, { prop: "forest", label: l3("所屬國有林", "Forest", "国有林") }, ...COUNTY_FIELDS],
    legendNotes: [l3("限制築路與伐木的行政分區，不代表現地完全沒有道路；面可能重疊，面積不可相加", "Administrative areas restricting road building and logging, not proof that no road exists; polygons may overlap, so do not add areas", "道路建設と伐採を制限する行政上の区域で、現地に道路が全くないという意味ではない。面が重なることがあり、面積は合算できない"), US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "USDA Forest Service", sourceUrl: "https://apps.fs.usda.gov/arcx/rest/services/EDW/EDW_InventoriedRoadlessAreas2001IdCo_01/MapServer/0", license: CC_BY, loading: loading("美國無道路區載入中", "Loading U.S. roadless areas", "米国の道路のない区域を読み込み中"),
  },
  {
    key: "usProtectedAreas", file: "us_protected_areas.pmtiles", sourceId: "us-protected-areas", srcMinzoom: 3, srcMaxzoom: 11, color: "#2dd4bf", count: 122_099, fetchedAt: US_WAVE34_FETCHED_AT, opacity: 0.85,
    parts: [polygon("us-protected-areas-fill", "protected_areas", propGetter("category"), { fillOpacity: 0.4 })],
    cats: PA_CATS,
    title: { props: ["name"], fallback: l3("自然保護區", "Protected area", "自然保護区") },
    fields: [txt("category", "分類", "Category", "分類", PA_MAP), txt("designation", "指定類型", "Designation", "指定の種類", PA_DESIGNATION_MAP), txt("gap", "保護等級", "Protection status", "保護の水準", GAP_MAP), num("area_ha", "面積", "Area", "面積", HA, 2), txt("access", "公眾進入", "Public access", "立ち入り", PA_ACCESS_MAP), code("manager", "管理單位代碼", "Manager code", "管理者コード"), STATE_ONLY],
    legendNotes: [l3("只收嚴格保護與保護兩級（GAP 1–2）。面互相重疊（同一塊地常有多重指定），面積不可相加；與「公園與遊憩區」部分重複", "GAP status 1–2 only. Polygons overlap (land often has several designations), so areas must not be added up; partly duplicates Parks & Recreation Areas", "GAP 1～2 のみ。面は互いに重なる（同じ土地に複数の指定がある）ため面積は合算できない。「公園・レクリエーション地域」と一部重複"), US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "U.S. Geological Survey, PAD-US 4.1", sourceUrl: "https://www.usgs.gov/programs/gap-analysis-project/science/pad-us-data-overview", license: US_LICENSE_PD, loading: loading("美國自然保護區載入中", "Loading U.S. protected areas", "米国の自然保護区を読み込み中"),
  },
  {
    key: "usCriticalHabitat", file: "us_critical_habitat.pmtiles", sourceId: "us-critical-habitat", srcMinzoom: 3, srcMaxzoom: 11, color: "#ef4444", count: 873, fetchedAt: US_WAVE34_FETCHED_AT, opacity: 0.85,
    parts: [polygon("us-critical-habitat-fill", "critical_habitat", propGetter("listing"), { fillOpacity: 0.4, lowZoomHalo: { maxzoom: 7, width: [2.5, 1.5], blur: [1.5, 0.5], opacity: 0.8 } })],
    cats: CH_CATS,
    title: { props: ["species"], fallback: l3("關鍵棲地", "Critical habitat", "重要生息地") },
    fields: [{ prop: "species_scientific", label: l3("學名", "Scientific name", "学名"), showMissing: true }, txt("listing", "物種列名狀態", "Species listing", "種の指定区分", LISTING_MAP), txt("designation", "棲地指定", "Habitat designation", "生息地の指定", CH_STATUS_MAP), { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" }, code("published_date", "公告日期", "Published", "公示日"), { prop: "federal_register", label: l3("聯邦公報", "Federal Register", "連邦官報"), kind: "code" }, { prop: "county_name", label: l3("郡", "County", "郡") }, STATE_OR_NONE],
    legendNotes: [l3("只含面狀棲地；面彼此重疊，面積不可相加。法律效力以聯邦公報為準", "Area habitats only; polygons overlap, so areas must not be added up. The Federal Register is authoritative", "面の生息地のみ。面は重なるため面積は合算できない。法的効力は連邦官報による"), l3("範圍含波多黎各、關島等屬地；52 筆沒有州別（多數在屬地）", "Includes Puerto Rico, Guam and other territories; 52 have no state (mostly in territories)", "プエルトリコ・グアム等の属領を含む。52 件は州の情報がない（多くは属領）")],
    popupNotes: [], sourceOrg: "U.S. Fish and Wildlife Service", sourceUrl: "https://ecos.fws.gov/ecp/report/table/critical-habitat.html", license: l3("聯邦作品（服務未寫使用條款）", "Federal work (the service states no terms)", "連邦政府の著作物（利用条件の記載なし）"), loading: loading("美國關鍵棲地載入中", "Loading U.S. critical habitat", "米国の重要生息地を読み込み中"),
  },
  {
    key: "usSpeciesObservations", file: "us_species_observations.pmtiles", sourceId: "us-species-observations", srcMinzoom: 3, srcMaxzoom: 9, color: "#5ec962", count: 3_144, fetchedAt: US_WAVE34_FETCHED_AT, opacity: 0.8,
    parts: [
      polygon("us-species-observations-fill", "species_observations", propGetter("count_class"), {}),
    ],
    cats: OBS_CATS,
    title: { props: ["county_name"], fallback: l3("郡物種觀測筆數", "County species records", "郡の生物観察件数") },
    fields: [num("observations", "觀測筆數", "Records", "観察件数"), num("per_km2", "每平方公里筆數", "Records per km²", "1 km² あたりの件数", undefined, 1), STATE_ONLY],
    legendNotes: [l3("反映觀測多寡（人多、路近、熱門賞鳥點就多），不是物種豐富度；郡面積差很大，空白郡是無資料", "Reflects observation effort (more people, easy access, popular birding spots), not species richness; county sizes vary greatly and blank counties have no data", "観察の多さを示すもので（人が多い、行きやすい、人気の探鳥地ほど多い）、種の豊かさではない。郡の面積は大きく異なり、空白の郡はデータなし"), US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "GBIF.org (CC0 / CC BY 4.0 datasets)", sourceUrl: "https://www.gbif.org/", license: l3("CC0 1.0／CC BY 4.0", "CC0 1.0 / CC BY 4.0", "CC0 1.0／CC BY 4.0"), loading: loading("美國物種觀測筆數載入中", "Loading U.S. species record counts", "米国の生物観察件数を読み込み中"),
  },
];

// ═════════════════════════ 第 6 波（政策分區、觀光、餐飲、宗教、金融、通訊） ═════════════════════════

const US_W67_PLACE_SOURCE = "Overture Maps Foundation, places (2026-12-16.0)";
const US_W67_PLACE_URL = "https://docs.overturemaps.org/guides/places/";
const OVERTURE_LICENSE = l3("逐筆授權（CDLA-Permissive-2.0、Apache-2.0、CC0-1.0）", "Per record (CDLA-Permissive-2.0, Apache-2.0, CC0-1.0)", "レコードごと（CDLA-Permissive-2.0、Apache-2.0、CC0-1.0）");
const OVERTURE_NOTE = l3("Overture 彙整的店家與地點資料，不是官方名冊；有漏收與分類錯誤，不含即時營業狀態", "Business and place data compiled by Overture, not an official register; entries are missing or misclassified, and opening status is not live", "Overture がまとめた店舗・地点データで公的な名簿ではない。漏れや分類の誤りがあり、営業状況はリアルタイムではない");
const PLACE_TAIL: readonly PhField[] = [{ prop: "source", label: l3("原始來源", "Original sources", "元データ"), list: true }, { prop: "license", label: l3("授權", "Licence", "ライセンス"), list: true, map: vmap([["美國聯邦政府作品", "U.S. government work", "米国政府の著作物"]]) }];
const rowsCats = (rows: readonly (readonly [string, string, string, string, string, string])[]): readonly PhCat[] =>
  rows.map(([id, v, color, n, en, ja]) => cat(id, [v], color, n ? `${v}（${n}）` : v, n ? `${en} (${n})` : en, n ? `${ja}（${n}）` : ja));
const rowsMap = (rows: readonly (readonly [string, string, string, string, string, string])[]) => vmap(rows.map(([, v, , , en, ja]) => [v, en, ja] as const));

const HISTORIC_ROWS = [
  ["building", "建築物", "#f59e0b", "63,348", "Buildings", "建造物（建物）"],
  ["structure", "構造物", "#38bdf8", "4,906", "Structures", "構造物"],
  ["district", "歷史街區", "#c084fc", "3,021", "Historic districts", "歴史地区"],
  ["site", "遺址地點", "#4ade80", "1,445", "Sites", "遺跡・史跡"],
  ["object", "物件", "#f472b6", "462", "Objects", "記念物"],
] as const;
const CIVIC_ROWS = [
  ["post", "郵局", "#38bdf8", "30,834", "Post offices", "郵便局"],
  ["hall", "市鎮政府", "#f59e0b", "20,460", "City and town halls", "市町村役場"],
  ["library", "公共圖書館", "#4ade80", "16,742", "Public libraries", "公共図書館"],
  ["fed_lease", "聯邦建物（租用）", "#94a3b8", "5,970", "Federal buildings (leased)", "連邦施設（賃借）"],
  ["court", "法院", "#f472b6", "3,653", "Courthouses", "裁判所"],
  ["fed_own", "聯邦建物（自有）", "#c084fc", "1,523", "Federal buildings (owned)", "連邦施設（所有）"],
] as const;
const BYWAY_CATS: readonly PhCat[] = [
  cat("nsb", ["NSB"], "#22d3ee", "國家風景道（170）", "National Scenic Byways (170)", "ナショナル・シーニック・バイウェイ（170）"),
  cat("aar", ["AAR"], "#f59e0b", "全美公路（57）", "All-American Roads (57)", "オール・アメリカン・ロード（57）"),
];
const BYWAY_MAP = vmap([["NSB", "National Scenic Byway", "ナショナル・シーニック・バイウェイ", "國家風景道"], ["AAR", "All-American Road", "オール・アメリカン・ロード", "全美公路"]]);
const CULTURE_ROWS = [
  ["museum", "博物館", "#f59e0b", "31,342", "Museums", "博物館"],
  ["gallery", "藝廊", "#c084fc", "41,815", "Galleries", "ギャラリー"],
  ["center", "文化中心", "#f472b6", "2,608", "Cultural centres", "文化センター"],
  ["theatre", "劇院與劇團", "#ef4444", "8,902", "Theatres and companies", "劇場・劇団"],
  ["hall", "表演藝術中心與禮堂", "#38bdf8", "2,531", "Performing arts centres and auditoriums", "舞台芸術センター・公会堂"],
  ["outdoor", "戶外劇場", "#a3e635", "904", "Outdoor theatres", "野外劇場"],
  ["concert", "音樂廳與交響樂團", "#2dd4bf", "763", "Concert halls and orchestras", "コンサートホール・楽団"],
  ["live", "現場音樂與舞廳", "#818cf8", "602", "Live music and ballrooms", "ライブ会場・舞踏場"],
  ["dinner", "晚餐劇場", "#a16207", "168", "Dinner theatres", "ディナーシアター"],
] as const;
const ATTRACTION_ROWS = [
  ["camp", "露營地", "#22c55e", "10,193", "Campgrounds", "キャンプ場"],
  ["water", "水上樂園", "#38bdf8", "2,029", "Water parks", "ウォーターパーク"],
  ["zoo", "動物園", "#f59e0b", "1,898", "Zoos", "動物園"],
  ["garden", "植物園", "#a3e635", "1,673", "Botanical gardens", "植物園"],
  ["aquarium", "水族館", "#2dd4bf", "756", "Aquariums", "水族館"],
  ["trampoline", "彈跳床與室內遊樂場", "#c084fc", "547", "Trampoline and indoor play", "トランポリン・室内遊び場"],
  ["theme", "主題樂園與大型遊樂設施", "#ef4444", "533", "Theme parks and big rides", "テーマパーク・大型遊具"],
  ["arcade", "遊藝場與家庭娛樂中心", "#f472b6", "410", "Arcades and family fun centres", "ゲームセンター・家族娯楽施設"],
  ["haunted", "鬼屋", "#818cf8", "178", "Haunted houses", "お化け屋敷"],
  ["laser", "雷射槍、漆彈與卡丁車", "#a16207", "125", "Laser tag, paintball and karts", "レーザー銃・ペイント弾・カート"],
  ["minigolf", "迷你高爾夫", "#fde047", "62", "Mini golf", "ミニゴルフ"],
  ["escape", "密室逃脫", "#94a3b8", "60", "Escape rooms", "脱出ゲーム"],
] as const;
const BY_NAME_NOTE = l3("細分類依店名判讀，認不出類型的沒有收，不是完整名冊", "Sub-types are read from the venue name; places whose type cannot be told are left out, so this is not a complete list", "細分類は名称から判断。種類が分からない施設は未収録で、完全な一覧ではない");

const LODGING_ROWS = [
  ["hotel", "飯店", "#38bdf8", "89,043", "Hotels", "ホテル"],
  ["motel", "汽車旅館", "#f97316", "20,098", "Motels", "モーテル"],
  ["bnb", "民宿", "#f472b6", "15,237", "Bed and breakfasts", "B&B・民宿"],
  ["resort", "度假村", "#facc15", "8,138", "Resorts", "リゾート"],
  ["inn", "旅店", "#4ade80", "2,066", "Inns", "旅館（イン）"],
  ["hostel", "青年旅館", "#c084fc", "875", "Hostels", "ホステル"],
  ["other_lodging", "其他住宿", "#94a3b8", "32,404", "Other lodging", "その他の宿泊"],
] as const;
const FOOD_ROWS = [
  ["restaurant", "餐廳", "#f97316", "409,107", "Restaurants", "レストラン"],
  ["fast_food", "速食與簡餐", "#facc15", "210,195", "Fast food and casual", "ファストフード・軽食"],
] as const;
const CAFE_ROWS = [
  ["coffee", "咖啡與飲料", "#d97706", "85,882", "Coffee and drinks", "カフェ・ドリンク"],
  ["bar", "酒吧與酒廠", "#c084fc", "81,488", "Bars and breweries", "バー・醸造所"],
  ["bakery", "烘焙甜點", "#f472b6", "57,132", "Bakeries and desserts", "ベーカリー・スイーツ"],
  ["other_food", "其他餐飲", "#94a3b8", "22,434", "Other food", "その他の飲食"],
] as const;
const WORSHIP_ROWS = [
  ["christian", "基督宗教", "#38bdf8", "376,558", "Christian", "キリスト教"],
  ["jewish", "猶太會堂", "#facc15", "3,433", "Synagogues", "シナゴーグ"],
  ["muslim", "清真寺", "#4ade80", "2,479", "Mosques", "モスク"],
  ["buddhist", "佛教", "#f97316", "1,910", "Buddhist", "仏教"],
  ["hindu", "印度教", "#f472b6", "1,129", "Hindu", "ヒンドゥー教"],
  ["sikh", "錫克教", "#c084fc", "293", "Sikh", "シク教"],
  ["other_faith", "其他或未分類", "#94a3b8", "443", "Other or unclassified", "その他・未分類"],
] as const;
const FUNERAL_ROWS = [
  ["funeral", "殯儀服務", "#a78bfa", "27,974", "Funeral services", "葬祭業"],
  ["cremation", "火化服務", "#f97316", "954", "Cremation services", "火葬業"],
] as const;
const MONEY_ROWS = [
  ["branch", "銀行分行", "#38bdf8", "72,948", "Bank branches", "銀行支店"],
  ["credit_union", "信用合作社", "#4ade80", "31,409", "Credit unions", "信用組合"],
  ["atm", "ATM", "#facc15", "76,167", "ATMs", "ATM"],
  ["crypto", "加密貨幣 ATM", "#f472b6", "60,282", "Crypto ATMs", "暗号資産 ATM"],
] as const;
const ZONE_OZ: readonly PhCat[] = [cat("oz", ["oz"], "#22d3ee", "機會區（7,820）", "Opportunity Zones (7,820)", "オポチュニティ・ゾーン（7,820）")];
const ZONE_QCT: readonly PhCat[] = [cat("qct", ["qct"], "#f472b6", "加碼普查區 QCT（14,315）", "Qualified Census Tracts (14,315)", "適格国勢調査区 QCT（14,315）")];
const TRACT_FIELDS: readonly PhField[] = [code("tract_geoid", "普查區代碼", "Census tract code", "国勢調査区コード"), ...COUNTY_FIELDS];
const ZONE_OVERLAP = l3("同一普查區可同時是機會區與加碼普查區，兩層面積不可相加", "A tract can be both an Opportunity Zone and a Qualified Census Tract; do not add the two areas", "同じ調査区が両方に該当することがあり、2 層の面積は合算できない");

export const US_WAVE6_SPECS: readonly UsLayerSpec[] = [
  {
    key: "usOpportunityZones", file: "us_policy_zones.pmtiles", sourceId: "us-opportunity-zones", srcMinzoom: 3, srcMaxzoom: 11, color: "#22d3ee", count: 7_820, fetchedAt: "2026-12-22", opacity: 0.85,
    parts: [polygon("us-opportunity-zones-fill", "opportunity_zones", constGetter("oz"), { fillOpacity: 0.5, lowZoomHalo: { maxzoom: 7, width: [2, 1], blur: [1.5, 0.5], opacity: 0.8 } })],
    cats: ZONE_OZ, title: { props: [], fallback: l3("機會區", "Opportunity Zone", "オポチュニティ・ゾーン") },
    fields: [{ prop: "rural", label: l3("鄉村機會區", "Rural zone", "農村指定"), map: vmap([["Y", "Yes", "はい", "是"], ["N", "No", "いいえ", "否"]]), showMissing: true }, ...TRACT_FIELDS],
    legendNotes: [l3("聯邦投資稅賦優惠指定區，使用 2010 年普查區界", "Federal tax-incentive investment areas, on 2010 census tract boundaries", "連邦の投資税制優遇の指定区域。2010 年の調査区境界"), ZONE_OVERLAP, US_SCOPE_NOTE],
    popupNotes: [NEAREST], sourceOrg: "U.S. Department of Housing and Urban Development", sourceUrl: "https://hudgis-hud.opendata.arcgis.com/", license: US_LICENSE_PD, loading: loading("美國機會區載入中", "Loading U.S. Opportunity Zones", "米国のオポチュニティ・ゾーンを読み込み中"),
  },
  {
    key: "usQualifiedTracts", file: "us_policy_zones.pmtiles", sourceId: "us-qualified-tracts", srcMinzoom: 3, srcMaxzoom: 11, color: "#f472b6", count: 14_315, fetchedAt: "2026-12-22", opacity: 0.85,
    parts: [polygon("us-qualified-tracts-fill", "qualified_census_tracts", constGetter("qct"), { fillOpacity: 0.5, lowZoomHalo: { maxzoom: 7, width: [2, 1], blur: [1.5, 0.5], opacity: 0.8 } })],
    cats: ZONE_QCT, title: { props: [], fallback: l3("低收入住宅加碼普查區", "Qualified Census Tract", "適格国勢調査区") },
    fields: TRACT_FIELDS,
    legendNotes: [l3("低收入住宅稅額抵減可加碼的普查區（2026 年度）", "Tracts eligible for a larger low-income housing tax credit (2026)", "低所得者向け住宅税額控除が上乗せされる調査区（2026 年度）"), ZONE_OVERLAP, US_SCOPE_NOTE],
    popupNotes: [NEAREST], sourceOrg: "U.S. Department of Housing and Urban Development", sourceUrl: "https://hudgis-hud.opendata.arcgis.com/", license: US_LICENSE_PD, loading: loading("美國加碼普查區載入中", "Loading Qualified Census Tracts", "適格国勢調査区を読み込み中"),
  },
  {
    key: "usHistoricPlaces", file: "us_historic_places.pmtiles", sourceId: "us-historic-places", srcMinzoom: 3, srcMaxzoom: 12, color: "#f59e0b", count: 73_182, fetchedAt: "2026-12-24",
    parts: [point("us-historic-places-circle", "historic_places", 3, propGetter("category"), MEDIUM_DENSE)],
    cats: rowsCats(HISTORIC_ROWS), title: { props: ["name"], fallback: l3("登錄史蹟", "Historic place", "登録史跡") },
    fields: [txt("category", "類型", "Type", "種別", rowsMap(HISTORIC_ROWS)), year("listed_year", "列入年", "Year listed", "登録年"), txt("is_landmark", "國家歷史地標", "National Historic Landmark", "国定歴史建造物", YES_NO), code("ref_id", "登錄編號", "Reference number", "登録番号"), ...COUNTY_FIELDS],
    legendNotes: [l3("國家史蹟名冊登錄點，多為示意位置，不代表範圍或入口；登錄不代表可參觀。同一案可能有多點", "National Register listings; points are mostly indicative, not boundaries or entrances. Listing does not mean public access, and one listing can have several points", "国家歴史登録財の地点。多くは目安の位置で範囲や入口ではない。登録は公開を意味せず、1 件に複数の点があることもある"), US_SCOPE_NOTE],
    popupNotes: [NEAREST], sourceOrg: "National Park Service, National Register of Historic Places", sourceUrl: "https://mapservices.nps.gov/arcgis/rest/services/cultural_resources/nrhp_locations/MapServer", license: US_LICENSE_PD, loading: loading("美國史蹟名冊載入中", "Loading U.S. historic places", "米国の登録史跡を読み込み中"),
  },
  {
    key: "usScenicByways", file: "us_scenic_byways.pmtiles", sourceId: "us-scenic-byways", srcMinzoom: 3, srcMaxzoom: 11, color: "#22d3ee", count: 227, fetchedAt: "2026-12-22",
    parts: [line("us-scenic-byways-line", "scenic_byways", propGetter("designation"), { lineWidth: { NSB: [1.4, 3], AAR: [1.8, 3.6] } })],
    cats: BYWAY_CATS, title: { props: ["name"], fallback: l3("國家風景道", "Scenic byway", "風景街道") },
    fields: [txt("designation", "指定類型", "Designation", "指定の種類", BYWAY_MAP), num("length_km", "長度", "Length", "延長", l3("公里", "km", "km"), 1), STATE_ONLY],
    legendNotes: [l3("只含聯邦指定的風景道，不含州級；州欄是代表點所在州。部分路線含渡輪航段", "Federally designated byways only; the state shown is that of a representative point. Some routes include ferry segments", "連邦指定の路線のみ。州は代表点の所在州。フェリー区間を含む路線がある"), US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "Federal Highway Administration", sourceUrl: "https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/FHWA_ScenicByways_08042026_gdb/FeatureServer/0", license: US_LICENSE_PD, loading: loading("美國風景道載入中", "Loading U.S. scenic byways", "米国の風景街道を読み込み中"),
  },
  {
    key: "usCultureVenues", file: "us_culture_venues.pmtiles", sourceId: "us-culture-venues", srcMinzoom: 3, srcMaxzoom: 12, color: "#f59e0b", count: 89_635, fetchedAt: "2026-12-24",
    parts: [point("us-culture-venues-circle", "culture_venues", 3, propGetter("category"), DENSE)],
    cats: rowsCats(CULTURE_ROWS), title: { props: ["name"], fallback: l3("文化場館", "Cultural venue", "文化施設") },
    fields: [txt("category", "類型", "Type", "種別", rowsMap(CULTURE_ROWS)), num("confidence", "來源可信度", "Source confidence", "情報の信頼度", undefined, 2), ...COUNTY_FIELDS, ...PLACE_TAIL],
    legendNotes: [BY_NAME_NOTE, l3("交響樂團多為樂團登記地點，不一定是音樂廳；晚餐劇場含巡迴演出公司；只有位置，不含節目", "Orchestra points are often the organisation's address rather than a hall; dinner theatres include touring companies; locations only, no programmes", "交響楽団は団体の登録所在地が多く、ホールとは限らない。ディナーシアターは巡回公演会社を含む。位置のみで公演情報はない"), US_SCOPE_NOTE],
    popupNotes: [NEAREST], sourceOrg: US_W67_PLACE_SOURCE, sourceUrl: US_W67_PLACE_URL, license: OVERTURE_LICENSE, loading: loading("美國文化場館載入中", "Loading U.S. cultural venues", "米国の文化施設を読み込み中"),
  },
  {
    key: "usAttractions", file: "us_attractions.pmtiles", sourceId: "us-attractions", srcMinzoom: 3, srcMaxzoom: 12, color: "#22c55e", count: 18_464, fetchedAt: "2026-12-24",
    parts: [point("us-attractions-circle", "attractions", 3, propGetter("category"), MEDIUM_DENSE)],
    cats: rowsCats(ATTRACTION_ROWS), title: { props: ["name"], fallback: l3("遊憩景點", "Attraction", "行楽施設") },
    fields: [txt("category", "類型", "Type", "種別", rowsMap(ATTRACTION_ROWS)), ...COUNTY_FIELDS, ...PLACE_TAIL],
    legendNotes: [BY_NAME_NOTE, l3("露營地含聯邦地形圖登錄點，其餘是商業地點資料", "Campgrounds include federal map records; the rest is commercial place data", "キャンプ場は連邦の地図記録を含む。その他は事業所の地点データ"), US_SCOPE_NOTE],
    popupNotes: [NEAREST], sourceOrg: "Overture Maps Foundation, places; USGS", sourceUrl: US_W67_PLACE_URL, license: OVERTURE_LICENSE, loading: loading("美國遊憩景點載入中", "Loading U.S. attractions", "米国の行楽施設を読み込み中"),
  },
  {
    key: "usLodging", file: "us_lodging.pmtiles", sourceId: "us-lodging", srcMinzoom: 3, srcMaxzoom: 12, color: "#38bdf8", count: 167_861, fetchedAt: "2026-12-24",
    parts: [point("us-lodging-circle", "lodging", 3, propGetter("category"), DENSE)],
    cats: rowsCats(LODGING_ROWS), title: { props: ["name"], fallback: l3("住宿", "Lodging", "宿泊施設") },
    fields: [txt("category", "類型", "Type", "種別", rowsMap(LODGING_ROWS)), num("confidence", "來源可信度", "Source confidence", "情報の信頼度", undefined, 2), ...COUNTY_FIELDS, ...PLACE_TAIL],
    legendNotes: [OVERTURE_NOTE, l3("不代表合法登記旅宿；不含露營地、整棟出租民宅與滑雪場", "Not proof of a licensed business; campgrounds, whole-home rentals and ski areas are excluded", "合法な宿泊施設とは限らない。キャンプ場、一棟貸し、スキー場は含まない"), US_SCOPE_NOTE],
    popupNotes: [NEAREST], sourceOrg: US_W67_PLACE_SOURCE, sourceUrl: US_W67_PLACE_URL, license: OVERTURE_LICENSE, loading: loading("美國住宿點位載入中", "Loading U.S. lodging", "米国の宿泊施設を読み込み中"),
  },
  {
    key: "usEnergyStarHotels", file: "us_energy_star_hotels.pmtiles", sourceId: "us-energy-star-hotels", srcMinzoom: 3, srcMaxzoom: 12, color: "#4ade80", count: 615, fetchedAt: "2026-12-22",
    parts: [point("us-energy-star-hotels-circle", "energy_star_hotels", 3, constGetter("es"))],
    cats: [cat("es", ["es"], "#4ade80", "能源認證旅館（615）", "ENERGY STAR hotels (615)", "ENERGY STAR 認証ホテル（615）")], title: { props: ["name"], fallback: l3("能源認證旅館", "ENERGY STAR hotel", "省エネ認証ホテル") },
    fields: [year("last_certified_year", "最近認證年", "Last certified", "直近の認証年"), num("years_certified", "認證年數", "Years certified", "認証年数"), txt("geocode_quality", "定位比對", "Geocode match", "位置の一致", vmap([["完全相符", "Exact", "完全一致"], ["近似相符", "Approximate", "近似一致"]])), ...COUNTY_FIELDS],
    legendNotes: [l3("能源效率認證，不是環保標章；含歷年認證，未必現在仍有效。位置由地址推算", "An energy-efficiency certification, not an eco-label; past certifications are included and may have lapsed. Locations are geocoded from addresses", "省エネ性能の認証で環境ラベルではない。過去の認証を含み、現在も有効とは限らない。位置は住所から推定"), US_SCOPE_NOTE],
    popupNotes: [NEAREST], sourceOrg: "U.S. EPA ENERGY STAR; U.S. Census Geocoder", sourceUrl: "https://www.energystar.gov/buildings/certified_buildings_and_plants", license: US_LICENSE_PD, loading: loading("美國能源認證旅館載入中", "Loading ENERGY STAR hotels", "省エネ認証ホテルを読み込み中"),
  },
  {
    key: "usRestaurants", file: "us_restaurants.pmtiles", sourceId: "us-restaurants", srcMinzoom: 3, srcMaxzoom: 12, color: "#f97316", count: 619_302, fetchedAt: "2026-12-23",
    parts: [point("us-fast-food-circle", "fast_food", 3, propGetter("category"), DENSE), point("us-restaurants-circle", "restaurants", 3, propGetter("category"), DENSE)],
    cats: rowsCats(FOOD_ROWS), title: { props: ["name"], fallback: l3("餐飲店", "Restaurant", "飲食店") },
    fields: [txt("category", "類型", "Type", "種別", rowsMap(FOOD_ROWS)), STATE_ONLY, ...PLACE_TAIL],
    legendNotes: [OVERTURE_NOTE, l3("只收可信度 0.95 以上，實際店家多很多，不可拿來比較密度或完整度", "Only records with confidence 0.95 or higher; there are many more businesses, so do not use it to compare density or completeness", "信頼度 0.95 以上のみで実際の店舗はずっと多い。密度や網羅性の比較には使えない"), US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: US_W67_PLACE_SOURCE, sourceUrl: US_W67_PLACE_URL, license: OVERTURE_LICENSE, loading: loading("美國餐廳點位載入中", "Loading U.S. restaurants", "米国のレストランを読み込み中"),
  },
  {
    key: "usCafesBars", file: "us_cafes_bars.pmtiles", sourceId: "us-cafes-bars", srcMinzoom: 3, srcMaxzoom: 12, color: "#d97706", count: 246_936, fetchedAt: "2026-12-23",
    parts: [point("us-bakery-others-circle", "bakery_others", 3, propGetter("category"), DENSE), point("us-cafes-bars-circle", "cafes_bars", 3, propGetter("category"), DENSE)],
    cats: rowsCats(CAFE_ROWS), title: { props: ["name"], fallback: l3("餐飲店", "Cafe or bar", "飲食店") },
    fields: [txt("category", "類型", "Type", "種別", rowsMap(CAFE_ROWS)), STATE_ONLY, ...PLACE_TAIL],
    legendNotes: [OVERTURE_NOTE, l3("只收可信度 0.95 以上，實際店家多很多，不可拿來比較密度或完整度", "Only records with confidence 0.95 or higher; there are many more businesses, so do not use it to compare density or completeness", "信頼度 0.95 以上のみで実際の店舗はずっと多い。密度や網羅性の比較には使えない"), US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: US_W67_PLACE_SOURCE, sourceUrl: US_W67_PLACE_URL, license: OVERTURE_LICENSE, loading: loading("美國咖啡酒吧點位載入中", "Loading U.S. cafes and bars", "米国のカフェ・バーを読み込み中"),
  },
  {
    key: "usPublicServices", file: "us_public_services.pmtiles", sourceId: "us-public-services", srcMinzoom: 3, srcMaxzoom: 12, color: "#38bdf8", count: 79_182, fetchedAt: "2026-12-24",
    parts: [point("us-public-services-circle", "public_services", 3, propGetter("category"), MEDIUM_DENSE)],
    cats: rowsCats(CIVIC_ROWS), title: { props: ["name"], fallback: l3("公共服務據點", "Public service site", "公共サービス拠点") },
    fields: [txt("category", "類型", "Type", "種別", rowsMap(CIVIC_ROWS)), txt("also_federal_building", "同時列於聯邦建物清冊", "Also a federal building", "連邦施設台帳にも掲載", YES_NO), ...COUNTY_FIELDS, { prop: "source", label: l3("原始來源", "Original source", "元データ") }],
    legendNotes: [l3("多個來源併成，不是完整名冊；聯邦建物含租用大樓中的單位，可能與郵局、法院重複", "Combined from several sources, not a complete register; leased federal space may duplicate post offices and courthouses", "複数の情報源の統合で網羅的な名簿ではない。賃借の連邦施設は郵便局や裁判所と重複することがある"), US_SCOPE_NOTE],
    popupNotes: [NEAREST], sourceOrg: "U.S. Geological Survey National Structures; IMLS Public Libraries Survey FY2023; U.S. General Services Administration", sourceUrl: "https://carto.nationalmap.gov/arcgis/rest/services/structures/MapServer", license: US_LICENSE_PD, loading: loading("美國公共服務據點載入中", "Loading U.S. public service sites", "米国の公共サービス拠点を読み込み中"),
  },
  {
    key: "usFinancialPoints", file: "us_financial_points.pmtiles", sourceId: "us-financial-points", srcMinzoom: 3, srcMaxzoom: 12, color: "#38bdf8", count: 240_806, fetchedAt: "2026-12-24",
    parts: [point("us-financial-points-circle", "financial_points", 3, propGetter("category"), DENSE)],
    cats: rowsCats(MONEY_ROWS), title: { props: ["name"], fallback: l3("金融據點", "Financial service point", "金融拠点") },
    fields: [txt("category", "類型", "Type", "種別", rowsMap(MONEY_ROWS)), ...COUNTY_FIELDS, ...PLACE_TAIL],
    legendNotes: [l3("銀行分行取聯邦存款保險公司（FDIC）名冊；信用合作社與 ATM 取 Overture，不完整、不是官方名冊", "Bank branches come from the FDIC list; credit unions and ATMs come from Overture and are incomplete, not an official register", "銀行支店は FDIC の名簿、信用組合と ATM は Overture によるもので不完全、公的な名簿ではない"), l3("加密貨幣 ATM 依名稱分出，多為店內兌幣機，不是銀行提款機；不含券商與保險", "Crypto ATMs are identified by name; most are in-store exchange kiosks, not bank cash machines. Brokers and insurers are excluded", "暗号資産 ATM は名称で判別。多くは店内の交換機で銀行 ATM ではない。証券・保険は含まない"), US_SCOPE_NOTE],
    popupNotes: [NEAREST], sourceOrg: "Federal Deposit Insurance Corporation; " + US_W67_PLACE_SOURCE, sourceUrl: US_W67_PLACE_URL, license: l3("逐筆授權（FDIC 為美國聯邦政府作品）", "Per record (FDIC data is a U.S. government work)", "レコードごと（FDIC は米国政府の著作物）"), loading: loading("美國金融據點載入中", "Loading U.S. financial points", "米国の金融拠点を読み込み中"),
  },
  {
    key: "usAntennaStructures", file: "us_antenna_structures.pmtiles", sourceId: "us-antenna-structures", srcMinzoom: 3, srcMaxzoom: 12, color: "#c084fc", count: 141_254, fetchedAt: "2026-12-22",
    parts: [point("us-antenna-structures-circle", "antenna_structures", 3, constGetter("antenna"), DENSE)],
    cats: [cat("antenna", ["antenna"], "#c084fc", "FCC 登記天線結構（141,254）", "FCC-registered antenna structures (141,254)", "FCC 登録のアンテナ構造物（141,254）")], title: { props: [], fallback: l3("天線結構", "Antenna structure", "アンテナ構造物") },
    fields: [num("height_m", "高度", "Height", "高さ", METRE, 1), year("built_year", "建造年", "Year built", "建設年"), code("structure_type", "結構類型代碼", "Structure type code", "構造種別コード"), ...COUNTY_FIELDS],
    legendNotes: [l3("需向航空主管機關通報的高塔登記（行動通訊、廣播、微波等），不是廣播電台名單，也不含矮天線", "Towers that require aviation notification (mobile, broadcast, microwave and more); not a list of radio stations, and short antennas are excluded", "航空当局への届出が必要な鉄塔の登録（携帯、放送、マイクロ波など）。放送局の名簿ではなく、低いアンテナは含まない"), US_SCOPE_NOTE],
    popupNotes: [NEAREST], sourceOrg: "Federal Communications Commission, Antenna Structure Registration", sourceUrl: "https://data.fcc.gov/download/pub/uls/complete/r_tower.zip", license: US_LICENSE_PD, loading: loading("美國天線結構載入中", "Loading U.S. antenna structures", "米国のアンテナ構造物を読み込み中"),
  },
  {
    key: "usPlacesOfWorship", file: "us_places_of_worship.pmtiles", sourceId: "us-places-of-worship", srcMinzoom: 3, srcMaxzoom: 12, color: "#38bdf8", count: 386_245, fetchedAt: "2026-12-24",
    parts: [point("us-places-of-worship-circle", "places_of_worship", 3, propGetter("category"), DENSE)],
    cats: rowsCats(WORSHIP_ROWS), title: { props: ["name"], fallback: l3("禮拜場所", "Place of worship", "礼拝施設") },
    fields: [txt("category", "宗教（來源分類）", "Religion (source category)", "宗教（情報源の分類）", rowsMap(WORSHIP_ROWS)), ...COUNTY_FIELDS, ...PLACE_TAIL],
    legendNotes: [OVERTURE_NOTE, l3("只收可信度 0.8 以上的禮拜場所；宗派由來源分類推定，不含宗教團體辦公室與宗教學校", "Places of worship with confidence 0.8 or higher; religion is inferred from the source category, and religious offices and schools are excluded", "信頼度 0.8 以上の礼拝施設。宗教は情報源の分類からの推定で、団体事務所や宗教学校は含まない"), US_SCOPE_NOTE],
    popupNotes: [NEAREST], sourceOrg: US_W67_PLACE_SOURCE, sourceUrl: US_W67_PLACE_URL, license: OVERTURE_LICENSE, loading: loading("美國禮拜場所載入中", "Loading U.S. places of worship", "米国の礼拝施設を読み込み中"),
  },
  {
    key: "usFuneralServices", file: "us_funeral_services.pmtiles", sourceId: "us-funeral-services", srcMinzoom: 3, srcMaxzoom: 12, color: "#a78bfa", count: 28_928, fetchedAt: "2026-12-24",
    parts: [point("us-funeral-services-circle", "funeral_services", 3, propGetter("category"), MEDIUM_DENSE)],
    cats: rowsCats(FUNERAL_ROWS), title: { props: ["name"], fallback: l3("殯葬業者", "Funeral business", "葬祭業者") },
    fields: [txt("category", "類型", "Type", "種別", rowsMap(FUNERAL_ROWS)), num("confidence", "來源可信度", "Source confidence", "情報の信頼度", undefined, 2), ...COUNTY_FIELDS, ...PLACE_TAIL],
    legendNotes: [OVERTURE_NOTE, l3("墓園不在本層（見「墓區」圖層）", "Cemeteries are not in this layer (see Cemeteries)", "墓地はこのレイヤーに含まない（「墓地」レイヤーを参照）"), US_SCOPE_NOTE],
    popupNotes: [NEAREST], sourceOrg: US_W67_PLACE_SOURCE, sourceUrl: US_W67_PLACE_URL, license: OVERTURE_LICENSE, loading: loading("美國殯葬業者載入中", "Loading U.S. funeral businesses", "米国の葬祭業者を読み込み中"),
  },
];

// ═════════════════════════ 第 7、8 波（海域、事業、畜牧、動物服務） ═════════════════════════

const PLASTIC_ROWS = [
  ["water", "Ocean water", "#38bdf8", "2,889", "Ocean water", "海水"],
  ["sediment", "Ocean sediment", "#a78bfa", "92", "Ocean sediment", "海底堆積物"],
  ["beach", "Beach", "#facc15", "29", "Beach sand", "海岸の砂"],
  ["nurdle", "Nurdle Patrol", "#f97316", "9,036", "Nurdle Patrol (citizen science)", "Nurdle Patrol（市民科学）"],
] as const;
const PLASTIC_CATS: readonly PhCat[] = [
  cat("water", ["Ocean water"], "#38bdf8", "海水（2,889）", "Ocean water (2,889)", "海水（2,889）"),
  cat("sediment", ["Ocean sediment"], "#a78bfa", "海底沉積物（92）", "Ocean sediment (92)", "海底堆積物（92）"),
  cat("beach", ["Beach"], "#facc15", "海灘沙（29）", "Beach sand (29)", "海岸の砂（29）"),
  cat("nurdle", ["Nurdle Patrol"], "#f97316", "公民科學撿拾塑膠粒（9,036）", "Citizen-science pellet counts (9,036)", "市民科学のペレット調査（9,036）"),
];
const PLASTIC_MEDIUM = vmap(PLASTIC_ROWS.map(([, v, , , , ja]) => [v, v === "Beach" ? "Beach sand" : v === "Nurdle Patrol" ? "Nurdle Patrol (citizen science)" : v, ja, v === "Ocean water" ? "海水" : v === "Ocean sediment" ? "海底沉積物" : v === "Beach" ? "海灘沙" : "公民科學撿拾"] as const));
const PLASTIC_UNIT = vmap([["pieces/m3", "pieces per m³", "個／m³", "顆／立方公尺"], ["pieces/10 mins", "pieces per 10 minutes", "個／10 分間", "顆／撿拾 10 分鐘"], ["pieces kg-1 d.w.", "pieces per kg dry weight", "個／乾燥重量 kg", "顆／公斤乾重"]]);
const PLASTIC_CLASS = vmap([["Very High", "Very high", "非常に高い", "非常高"], ["High", "High", "高い", "高"], ["Medium", "Medium", "中", "中"], ["Low", "Low", "低い", "低"], ["Very Low", "Very low", "非常に低い", "非常低"]]);
const THREAT_ROWS = [
  ["oil", "油", "#f97316", "2,793", "Oil", "油"],
  ["chemical", "化學品", "#c084fc", "327", "Chemicals", "化学物質"],
  ["other_threat", "其他", "#38bdf8", "298", "Other", "その他"],
  ["unclassified", "未分類", "#94a3b8", "1,237", "Unclassified", "未分類"],
] as const;
const SURVEY_ROWS = [
  ["estuary", "河口與沿岸海灣", "#2dd4bf", "799", "Estuaries and coastal bays", "河口・沿岸の湾"],
  ["lakes", "五大湖近岸", "#38bdf8", "348", "Great Lakes nearshore", "五大湖の沿岸"],
] as const;
const MPA_ROWS = [
  ["multi", "全區多元利用", "#38bdf8", "606", "Multiple use throughout", "全域で多目的利用"],
  ["zoned", "分區多元利用", "#a78bfa", "60", "Zoned multiple use", "区分して多目的利用"],
  ["zoned_notake", "分區含禁採區", "#facc15", "24", "Zoned with no-take areas", "一部に採捕禁止区"],
  ["notake", "禁採", "#f97316", "141", "No take", "採捕禁止"],
  ["noimpact", "禁止干擾", "#f472b6", "7", "No impact", "かく乱禁止"],
  ["noaccess", "禁止進入", "#ef4444", "48", "No access", "立入禁止"],
] as const;
const FISHING_MAP = vmap([
  ["Commercial and Recreational Fishing Restricted", "Commercial and recreational fishing restricted", "商業・遊漁とも制限", "商業與休閒漁撈皆受限"],
  ["No Site Restrictions", "No site restrictions", "区域独自の制限なし", "沒有額外限制"],
  ["Commercial and Recreational Fishing Prohibited", "Commercial and recreational fishing prohibited", "商業・遊漁とも禁止", "商業與休閒漁撈皆禁止"],
  ["Commercial Fishing Prohibited and Recreational Fishing Restricted", "Commercial prohibited, recreational restricted", "商業は禁止、遊漁は制限", "商業禁止、休閒受限"],
  ["Restrictions Unknown", "Unknown", "不明", "未知"],
  ["Recreational Fishing Restricted", "Recreational fishing restricted", "遊漁を制限", "休閒漁撈受限"],
  ["Commercial Fishing Prohibited", "Commercial fishing prohibited", "商業漁業を禁止", "商業漁撈禁止"],
  ["Commercial Fishing Restricted", "Commercial fishing restricted", "商業漁業を制限", "商業漁撈受限"],
  ["Recreational Fishing Prohibited", "Recreational fishing prohibited", "遊漁を禁止", "休閒漁撈禁止"],
  ["Commercial Fishing Restricted and Recreational Fishing Prohibited", "Commercial restricted, recreational prohibited", "商業は制限、遊漁は禁止", "商業受限、休閒禁止"],
]);
const GOV_MAP = vmap([["聯邦", "Federal", "連邦"], ["州", "State", "州"], ["合作管理", "Partnership", "共同管理"], ["地方", "Local", "地方"]]);
const TRI_GROUPS = [
  ["chem", ["化學"], "#c084fc", "化學（3,401）", "Chemicals (3,401)", "化学（3,401）"],
  ["metal", ["初級金屬", "金屬製品"], "#38bdf8", "金屬（4,267）", "Metals (4,267)", "金属（4,267）"],
  ["mineral", ["非金屬礦物"], "#a8a29e", "非金屬礦物（2,643）", "Non-metallic minerals (2,643)", "窯業・土石（2,643）"],
  ["food", ["食品", "飲料菸草"], "#4ade80", "食品飲料菸草（1,762）", "Food, beverage and tobacco (1,762)", "食品・飲料・たばこ（1,762）"],
  ["machine", ["機械", "運輸設備", "電機設備", "電腦電子"], "#facc15", "機械、運輸與電子（3,349）", "Machinery, transport and electronics (3,349)", "機械・輸送・電子（3,349）"],
  ["rubber", ["塑橡膠"], "#f472b6", "塑橡膠（1,270）", "Plastics and rubber (1,270)", "プラスチック・ゴム（1,270）"],
  ["petro", ["石油煤製品"], "#f97316", "石油煤製品（799）", "Petroleum and coal products (799)", "石油・石炭製品（799）"],
  ["other_mfg", ["木製品", "紙", "其他製造", "家具", "印刷", "紡織", "紡織製品", "皮革"], "#94a3b8", "其他製造（1,638）", "Other manufacturing (1,638)", "その他の製造業（1,638）"],
] as const;
const TRI_SECTOR_MAP = vmap([
  ["化學", "Chemicals", "化学"], ["金屬製品", "Fabricated metals", "金属製品"], ["非金屬礦物", "Non-metallic minerals", "窯業・土石"], ["食品", "Food", "食品"], ["初級金屬", "Primary metals", "一次金属"], ["運輸設備", "Transport equipment", "輸送機器"], ["塑橡膠", "Plastics and rubber", "プラスチック・ゴム"], ["機械", "Machinery", "機械"], ["石油煤製品", "Petroleum and coal products", "石油・石炭製品"], ["木製品", "Wood products", "木製品"],
  ["電腦電子", "Computers and electronics", "電子機器"], ["電機設備", "Electrical equipment", "電気機器"], ["紙", "Paper", "紙"], ["其他製造", "Other manufacturing", "その他の製造"], ["家具", "Furniture", "家具"], ["飲料菸草", "Beverage and tobacco", "飲料・たばこ"], ["印刷", "Printing", "印刷"], ["紡織", "Textile mills", "繊維"], ["紡織製品", "Textile products", "繊維製品"], ["皮革", "Leather", "皮革"],
]);
const ANIMAL_ROWS = [
  ["vet", "獸醫與動物醫院", "#38bdf8", "47,308", "Veterinarians and animal hospitals", "獣医・動物病院"],
  ["shelter", "動物收容與救援", "#f97316", "9,801", "Animal shelters and rescues", "保護施設・救護団体"],
] as const;
const LBS = l3("磅", "lb", "ポンド");

export const US_WAVE78_SPECS: readonly UsLayerSpec[] = [
  {
    key: "usMicroplastics", file: "us_marine_environment.pmtiles", sourceId: "us-microplastics", srcMinzoom: 3, srcMaxzoom: 11, color: "#38bdf8", count: 12_046, fetchedAt: "2026-12-24",
    parts: [point("us-microplastics-circle", "microplastics", 3, propGetter("medium"), MEDIUM_DENSE)],
    cats: PLASTIC_CATS, title: { props: [], fallback: l3("微塑膠調查樣本", "Microplastics sample", "マイクロプラスチック調査試料") },
    fields: [txt("medium", "採樣介質", "Sample medium", "採取対象", PLASTIC_MEDIUM), year("sample_year", "採樣年", "Sample year", "採取年"), num("value", "測值", "Measured value", "測定値", undefined, 4), txt("unit", "單位", "Unit", "単位", PLASTIC_UNIT), txt("concentration_class", "來源濃度分級", "Source concentration class", "情報源の濃度区分", PLASTIC_CLASS), { prop: "sampling_method", label: l3("採樣方法", "Sampling method", "採取方法") }, { prop: "organization", label: l3("調查單位", "Organisation", "調査機関") }, STATE_ONLY],
    legendNotes: [l3("歷年調查的樣本點（1972 起），不代表現況；不同單位的測值不可比較", "Historical samples since 1972, not current conditions; values in different units cannot be compared", "1972 年以降の調査試料で現状ではない。単位の異なる値は比較できない"), US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "NOAA National Centers for Environmental Information, Marine Microplastics", sourceUrl: "https://www.ncei.noaa.gov/products/microplastics", license: l3("CC0 1.0", "CC0 1.0", "CC0 1.0"), loading: loading("美國微塑膠樣本載入中", "Loading microplastics samples", "マイクロプラスチック調査を読み込み中"),
  },
  {
    key: "usPollutionIncidents", file: "us_marine_environment.pmtiles", sourceId: "us-pollution-incidents", srcMinzoom: 3, srcMaxzoom: 11, color: "#f97316", count: 4_655, fetchedAt: "2026-12-24",
    parts: [point("us-pollution-incidents-circle", "pollution_incidents", 3, propGetter("threat"), MEDIUM_DENSE)],
    cats: rowsCats(THREAT_ROWS), title: { props: ["name"], fallback: l3("污染事件", "Pollution incident", "汚染事故") },
    fields: [txt("threat", "威脅類別", "Threat type", "脅威の種類", rowsMap(THREAT_ROWS)), year("open_year", "事件年", "Year", "発生年"), num("max_release_gallons", "最大可能洩漏量（估計）", "Maximum potential release (estimate)", "想定最大流出量（推定）", l3("加侖", "gallons", "ガロン")), STATE_ONLY],
    legendNotes: [l3("位置是來源登記的概略座標", "Positions are the approximate coordinates recorded by the source", "位置は出典に登録されたおおよその座標"), l3("只含 NOAA 介入過的事件（1957 起），不是全部污染事件；含河川與內陸案件。事件名稱為來源英文原文", "Only incidents NOAA responded to (since 1957), not all pollution; river and inland cases are included. Names are as given by the source", "NOAA が対応した事故のみ（1957 年以降）で全ての汚染事故ではない。河川・内陸の案件も含む。名称は情報源の英語表記"), US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "NOAA Office of Response and Restoration, IncidentNews", sourceUrl: "https://incidentnews.noaa.gov/", license: US_LICENSE_PD, loading: loading("美國海洋污染事件載入中", "Loading pollution incidents", "汚染事故を読み込み中"),
  },
  {
    key: "usCoastalSurveySites", file: "us_coastal_survey_sites.pmtiles", sourceId: "us-coastal-survey-sites", srcMinzoom: 3, srcMaxzoom: 12, color: "#2dd4bf", count: 1_147, fetchedAt: "2026-12-24",
    parts: [point("us-coastal-survey-sites-circle", "coastal_survey_sites", 3, propGetter("site_type"))],
    cats: rowsCats(SURVEY_ROWS), title: { props: ["waterbody"], fallback: l3("生態調查點位", "Ecological survey site", "生態調査地点") },
    fields: [txt("site_type", "水域類型", "Water type", "水域の種類", rowsMap(SURVEY_ROWS)), code("visit_date", "調查日期", "Visit date", "調査日"), num("station_depth_m", "站位水深", "Station depth", "地点の水深", METRE, 1), STATE_ONLY],
    legendNotes: [l3("2020–2022 年抽樣調查的站位，不是固定監測站，也不含調查結果數值", "Sites sampled in the 2020–2022 survey, not permanent monitoring stations; no results are included", "2020～2022 年の抽出調査の地点で常設の観測所ではなく、調査結果の値は含まない"), US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "U.S. EPA National Coastal Condition Assessment 2020", sourceUrl: "https://www.epa.gov/national-aquatic-resource-surveys/data-national-aquatic-resource-surveys", license: US_LICENSE_PD, loading: loading("美國沿海調查點位載入中", "Loading coastal survey sites", "沿岸調査地点を読み込み中"),
  },
  {
    key: "usCoastalZone", file: "us_marine_protected.pmtiles", sourceId: "us-coastal-zone", srcMinzoom: 3, srcMaxzoom: 10, color: "#14b8a6", count: 29, fetchedAt: "2026-12-24", opacity: 0.8,
    parts: [polygon("us-coastal-zone-fill", "coastal_zone", constGetter("cz"), { fillOpacity: 0.35 })],
    cats: [cat("cz", ["cz"], "#14b8a6", "海岸管理區（29 州）", "Coastal zone (29 states)", "沿岸域管理区域（29 州）")], title: { props: [], fallback: l3("海岸管理區", "Coastal zone", "沿岸域管理区域") },
    fields: [STATE_ONLY],
    legendNotes: [l3("各州依海岸管理法界定的範圍（每州合併為一筆，州界外水域歸最近的州）；非官方示意界線，不可作法律依據", "Each state's coastal management area (one record per state; waters beyond state lines go to the nearest state). An unofficial indicative boundary with no legal force", "各州が沿岸域管理法に基づき定めた範囲（州ごとに 1 件、州境の外の水域は最寄りの州に含む）。非公式な目安で、法的根拠にはならない"), US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "NOAA Office for Coastal Management", sourceUrl: "https://coast.noaa.gov/arcgis/rest/services/Hosted", license: US_LICENSE_PD, loading: loading("美國海岸管理區載入中", "Loading coastal zones", "沿岸域管理区域を読み込み中"),
  },
  {
    key: "usMarineProtected", file: "us_marine_protected.pmtiles", sourceId: "us-marine-protected", srcMinzoom: 3, srcMaxzoom: 11, color: "#38bdf8", count: 886, fetchedAt: "2026-12-24", opacity: 0.85,
    parts: [polygon("us-marine-protected-fill", "marine_protected_areas", propGetter("protection_level"), { fillOpacity: 0.4, lowZoomHalo: { maxzoom: 7, width: [2, 1], blur: [1.5, 0.5], opacity: 0.8 } })],
    cats: rowsCats(MPA_ROWS), title: { props: ["name"], fallback: l3("海洋保護區", "Marine protected area", "海洋保護区") },
    fields: [txt("protection_level", "保護程度", "Level of protection", "保護の程度", rowsMap(MPA_ROWS)), txt("fishing_restriction", "漁撈限制", "Fishing restrictions", "漁業の制限", FISHING_MAP), txt("gov_level", "管理層級", "Managed by", "管理主体", GOV_MAP), year("established_year", "設立年", "Established", "設立年"), { prop: "area_km2", label: l3("總面積", "Total area", "総面積"), kind: "area" }, { prop: "marine_area_km2", label: l3("海域面積", "Marine area", "海域面積"), kind: "area" }, STATE_ONLY],
    legendNotes: [l3("面互相重疊，面積不可相加；保護區不等於禁漁（看漁撈限制）；與「自然保護區」部分重疊", "Areas overlap, so do not add them up; protected does not mean no fishing (check the restriction). Partly duplicates Protected Areas", "面は重なるため面積は合算できない。保護区は禁漁とは限らない（漁業の制限を確認）。「自然保護区」と一部重複"), US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "NOAA National Marine Protected Areas Center, MPA Inventory", sourceUrl: "https://marineprotectedareas.noaa.gov/dataanalysis/mpainventory/", license: US_LICENSE_PD, loading: loading("美國海洋保護區載入中", "Loading marine protected areas", "海洋保護区を読み込み中"),
  },
  {
    key: "usArtificialReefs", file: "us_marine_protected.pmtiles", sourceId: "us-artificial-reefs", srcMinzoom: 3, srcMaxzoom: 12, color: "#fb7185", count: 30_391, fetchedAt: "2026-12-24",
    parts: [point("us-artificial-reefs-circle", "artificial_reefs", 3, constGetter("reef"), MEDIUM_DENSE)],
    cats: [cat("reef", ["reef"], "#fb7185", "人工魚礁（30,391）", "Artificial reefs (30,391)", "人工魚礁（30,391）")], title: { props: ["name"], fallback: l3("人工魚礁", "Artificial reef", "人工魚礁") },
    fields: [{ prop: "composition", label: l3("材質（來源原文）", "Material (source text)", "材質（原文）"), showMissing: true }, num("depth_ft", "水深", "Depth", "水深", l3("英尺", "ft", "フィート")), STATE_ONLY],
    legendNotes: [l3("由各州資料彙整，位置不可供航行使用", "Compiled from state data; not for navigation", "各州のデータの集約。航海には使用できない"), US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "NOAA Office for Coastal Management, artificial reefs", sourceUrl: "https://coast.noaa.gov/arcgis/rest/services/Hosted", license: US_LICENSE_PD, loading: loading("美國人工魚礁載入中", "Loading artificial reefs", "人工魚礁を読み込み中"),
  },
  {
    key: "usTriManufacturing", file: "us_tri_manufacturing.pmtiles", sourceId: "us-tri-manufacturing", srcMinzoom: 3, srcMaxzoom: 12, color: "#c084fc", count: 19_129, fetchedAt: "2026-12-24",
    parts: [point("us-tri-manufacturing-circle", "tri_manufacturing", 3, propGetter("sector"), MEDIUM_DENSE)],
    cats: TRI_GROUPS.map(([id, values, color, zh, en, ja]) => cat(id, values, color, zh, en, ja)), title: { props: ["name"], fallback: l3("製造業列管設施", "TRI manufacturing facility", "届出対象の製造施設") },
    fields: [txt("sector", "產業", "Industry", "業種", TRI_SECTOR_MAP), num("total_release_lbs", "申報排放量（估計）", "Reported releases (estimate)", "届出排出量（推定）", LBS), num("chemicals_reported", "申報化學物質數", "Chemicals reported", "届出物質数"), ...COUNTY_FIELDS],
    legendNotes: [l3("2024 年毒性物質排放申報；只含達門檻的製造業設施，不是工廠名冊。排放量是業者估計值，量大不等於危害大", "2024 Toxics Release Inventory: only facilities above the reporting thresholds, not a factory register. Releases are self-estimates; more weight does not mean more harm", "2024 年の有害物質排出届出。基準を超える施設のみで工場名簿ではない。排出量は事業者の推定で、量が多いほど有害とは限らない"), US_SCOPE_NOTE],
    popupNotes: [NEAREST], sourceOrg: "U.S. EPA Toxics Release Inventory 2024", sourceUrl: "https://www.epa.gov/toxics-release-inventory-tri-program/tri-basic-data-files-calendar-years-1987-present", license: US_LICENSE_PD, loading: loading("美國製造業列管設施載入中", "Loading TRI facilities", "排出届出施設を読み込み中"),
  },
  {
    key: "usSlaughterhouses", file: "us_slaughter_establishments.pmtiles", sourceId: "us-slaughterhouses", srcMinzoom: 3, srcMaxzoom: 12, color: "#fb7185", count: 1_109, fetchedAt: "2026-12-24",
    parts: [point("us-slaughterhouses-circle", "slaughter_establishments", 3, constGetter("sl"))],
    cats: [cat("sl", ["sl"], "#fb7185", "聯邦檢驗屠宰場（1,109）", "Federally inspected slaughter plants (1,109)", "連邦検査のと畜場（1,109）")], title: { props: ["name"], fallback: l3("屠宰場", "Slaughter plant", "と畜場") },
    fields: [{ prop: "activities", label: l3("作業項目（來源原文）", "Activities (source text)", "業務内容（原文）"), showMissing: true }, txt("geocode_quality", "定位比對", "Geocode match", "位置の一致", vmap([["完全相符", "Exact", "完全一致"], ["近似相符", "Approximate", "近似一致"]])), ...COUNTY_FIELDS],
    legendNotes: [l3("只含聯邦檢驗且作業含屠宰的廠，不含州檢驗廠；名冊為 2026-08 存檔。位置由地址推算，約兩成定位失敗未上圖", "Federally inspected plants that slaughter; state-inspected plants are excluded. List archived August 2026; about one in five addresses could not be located and is not shown", "連邦検査を受けと畜を行う施設のみで州検査の施設は含まない。名簿は 2026 年 8 月の保存版。約 2 割は住所から位置を特定できず非表示"), US_SCOPE_NOTE],
    popupNotes: [NEAREST], sourceOrg: "USDA Food Safety and Inspection Service; U.S. Census Geocoder", sourceUrl: "https://www.fsis.usda.gov/inspection/establishments/meat-poultry-and-egg-product-inspection-directory", license: US_LICENSE_PD, loading: loading("美國屠宰場載入中", "Loading slaughter plants", "と畜場を読み込み中"),
  },
  {
    key: "usAnimalServices", file: "us_animal_services.pmtiles", sourceId: "us-animal-services", srcMinzoom: 3, srcMaxzoom: 12, color: "#38bdf8", count: 57_109, fetchedAt: "2026-12-24",
    parts: [point("us-animal-services-circle", "animal_services", 3, propGetter("category"), MEDIUM_DENSE)],
    cats: rowsCats(ANIMAL_ROWS), title: { props: ["name"], fallback: l3("動物服務據點", "Animal service", "動物関連施設") },
    fields: [txt("category", "類型", "Type", "種別", rowsMap(ANIMAL_ROWS)), num("confidence", "來源可信度", "Source confidence", "情報の信頼度", undefined, 2), ...COUNTY_FIELDS, ...PLACE_TAIL],
    legendNotes: [OVERTURE_NOTE, l3("收容救援類約一成仍非收容單位，很多沒有對外開放的場所（位置可能是通訊地址）；不含寵物店、美容、寄宿", "About one in ten shelter or rescue entries is not a shelter, and many have no public premises (the point may be a mailing address). Pet shops, grooming and boarding are excluded", "保護施設の区分の約 1 割は実際には保護施設ではなく、公開施設のない団体も多い（位置は連絡先住所の場合あり）。ペット店、美容、預かりは含まない"), US_SCOPE_NOTE],
    popupNotes: [NEAREST], sourceOrg: US_W67_PLACE_SOURCE, sourceUrl: US_W67_PLACE_URL, license: OVERTURE_LICENSE, loading: loading("美國動物服務據點載入中", "Loading animal services", "動物関連施設を読み込み中"),
  },
];

export const US_DATA_SPECS: readonly UsLayerSpec[] = [...US_BASE_SPECS, ...US_WAVE2_SPECS, ...US_WAVE34_SPECS, ...US_WAVE5_SPECS, ...US_WAVE6_SPECS, ...US_WAVE78_SPECS];
export const US_SPEC_BY_KEY: Readonly<Record<UsDataKey, UsLayerSpec>> = Object.fromEntries(US_DATA_SPECS.map((s) => [s.key, s])) as Record<UsDataKey, UsLayerSpec>;

// ═════════════════════════ 圖層來源表（「說明・來源」） ═════════════════════════

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
const srcRow = (org: string | L3, license: string | L3, url: string, notes?: readonly L3[], asOf: string = US_FETCHED_AT): LayerSourceInfo => ({
  org: st(org), license: st(license), url, asOf, ...(notes?.length ? { notes: notes.map((n) => st(n) as never) } : {}), from: "popup",
});
/** 美國各層來源表；layerSourceInfo.data.ts 展開進總表。 */
export const US_SOURCE_INFO: Record<string, LayerSourceInfo> = {
  usAdminBoundaries: srcRow("U.S. Census Bureau, Cartographic Boundary Files 2025 (1:500,000)", US_LICENSE_PD, "https://www.census.gov/geographies/mapping-files/time-series/geo/cartographic-boundary.html", [...US_ADMIN_NOTES]),
  usPopulation: srcRow("U.S. Census Bureau, American Community Survey 2020–2024 5-year estimates (B01003); Cartographic Boundary Files 2025／2024", US_LICENSE_PD, "https://www.census.gov/programs-surveys/acs/data/summary-file.html", [...US_POPULATION_NOTES]),
  [US_SOCIO_KEY]: srcRow("U.S. Census Bureau, ACS 2020–2024; USDA Economic Research Service, Rural-Urban Continuum Codes 2023; CDC/ATSDR Social Vulnerability Index 2022", US_LICENSE_PD, "https://www.ers.usda.gov/data-products/rural-urban-continuum-codes", [...US_SOCIO_NOTES], US_WAVE2_FETCHED_AT),
  [US_HOUSING_KEY]: srcRow("U.S. Census Bureau (ACS 2020–2024, Building Permits Survey 2025); HUD Fair Market Rents FY2027; FHFA House Price Index", US_LICENSE_PD, "https://www.huduser.gov/portal/datasets/fmr.html", [...US_HOUSING_NOTES], US_WAVE2_FETCHED_AT),
  [US_LEGIS_KEY]: srcRow("U.S. Census Bureau, TIGER/Line 2026 (congressional and state legislative districts)", US_LICENSE_PD, "https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.html", [...US_LEGIS_NOTES], US_WAVE2_FETCHED_AT),
  [US_NIBRS_KEY]: srcRow("FBI Crime Data Explorer, NIBRS 2024 state incident files", US_LICENSE_PD, "https://cde.ucr.cjis.gov/", [...US_NIBRS_NOTES], US_WAVE2_FETCHED_AT),
  [US_COUNTY_RISK_KEY]: srcRow("FEMA National Risk Index v1.20 (2025-12); OpenFEMA Disaster Declarations Summaries v2", l3("FEMA 公開資料（條款頁未能讀取）", "FEMA public data (terms page could not be read)", "FEMA 公開データ（規約ページは未確認）"), "https://hazards.fema.gov/nri/", [...US_RISK_NOTES], US_WAVE34_FETCHED_AT),
  [US_BUSINESS_KEY]: srcRow("U.S. Census Bureau, County Business Patterns 2023", US_LICENSE_PD, "https://www.census.gov/programs-surveys/cbp.html", [...US_BUSINESS_NOTES], "2026-12-24"),
  [US_LIVESTOCK_KEY]: srcRow("USDA National Agricultural Statistics Service, 2022 Census of Agriculture", US_LICENSE_PD, "https://www.nass.usda.gov/datasets/qs.census2022.txt.gz", [...US_LIVESTOCK_NOTES], "2026-12-24"),
  [US_PRESIDENT_KEY]: srcRow("MIT Election Data and Science Lab, 2024-elections-official; Federal Election Commission", l3("授權未明示", "Licence not stated", "ライセンス未明示"), "https://github.com/MEDSL/2024-elections-official", [...US_PRESIDENT_NOTES], US_WAVE2_FETCHED_AT),
  ...Object.fromEntries(US_DATA_SPECS.map((sp) => [sp.key, srcRow(sp.sourceOrg, sp.license, sp.sourceUrl, sp.sourceNotes, sp.fetchedAt)])),
};
