/**
 * 美國第 0–1 波（2026-11-25）圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。
 * - 行政邊界（C001）：Census CB 2025 州 51（50 州＋DC）／郡 3,144；人口（C023）：ACS 2020–2024 5 年估計，州／郡／普查區三層級；專用 hook `useUsLayers.ts`。
 * - 其餘 9 層重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`）。
 * 涵蓋 50 州＋DC；波多黎各、關島等屬地不在本國範圍（另有屬地國別）。
 * 資料、處理、授權原句見 taipei-gis-analytics `docs/topic-research/us_opendata/waves/` 與各 `_manifest.json`。
 * 授權空白來源照常上線、圖例寫「授權未明示」；HIFLD 存檔標「HIFLD 存檔 2025-08」（使用者 2026-11-21）。
 */
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhNote, PhPart, PhSizeBands } from "./intlLayerShared";
import type { UsDataKey } from "./usDataKeys";
import type { LayerSourceInfo } from "./layerSourceInfo";

export type { L3 } from "./intlLayerShared";
export { pickL3, phText } from "./intlLayerShared";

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
const Z4_NOTE = l3("全國全覽時請再放大一點才看得到點", "Zoom in slightly from the whole-country view to see the points", "全国表示からもう少し拡大すると点が表示される");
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
    key: "usSchools", file: "us_schools.pmtiles", sourceId: "us-schools", srcMinzoom: 4, srcMaxzoom: 12, color: "#facc15", count: 128_248, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [point("us-schools-circle", "schools", 4, propGetter("school_type"), DENSE)],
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
      Z4_NOTE, MERGE_NOTE, US_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: "U.S. National Center for Education Statistics (EDGE, Common Core of Data, Private School Survey, IPEDS)", sourceUrl: "https://nces.ed.gov/programs/edge/",
    license: US_LICENSE_PD, loading: loading("美國學校載入中", "Loading U.S. schools", "米国の学校を読み込み中"),
  },
  {
    key: "usCampuses", file: "us_campuses.pmtiles", sourceId: "us-campuses", srcMinzoom: 4, srcMaxzoom: 13, color: "#c084fc", count: 5_796, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [
      { id: "us-campuses-fill", sourceLayer: "campuses", geom: "fill", minzoom: 4, cat: propGetter("control"), fillOpacity: 0.55, lowZoomHalo: { maxzoom: 10, width: [3, 3], blur: [1.5, 1], opacity: 0.9 } },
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
    key: "usChildcare", file: "us_childcare.pmtiles", sourceId: "us-childcare", srcMinzoom: 4, srcMaxzoom: 12, color: "#fbbf24", count: 122_158, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [point("us-childcare-circle", "childcare", 4, propGetter("care_type"), DENSE)],
    cats: CHILDCARE_CATS,
    title: { props: ["name"], fallback: l3("托育中心", "Child care center", "保育施設") },
    fields: [
      txt("care_type", "類型", "Type", "種別", vmap([["托育中心", "Child care center", "保育所"], ["校內附設", "School-based", "学校併設"], ["宗教機構附設", "Run by a religious organisation", "宗教団体併設"], ["Head Start", "Head Start", "ヘッドスタート", "啟蒙方案 Head Start"]])),
      CITY, num("capacity", "核定容量", "Licensed capacity", "認可定員", PEOPLE), { prop: "source_year", label: l3("州資料年份", "State data year", "州データの年"), kind: "year", showMissing: true }, MERGED, ...COUNTY_FIELDS,
    ],
    legendNotes: [
      l3("只列機構，不含家庭式托育；各州資料年份 2010–2022 不一", "Facilities only; home-based care is not included. State data years range from 2010 to 2022", "施設のみで家庭的保育は含まない。州ごとのデータ年は 2010–2022"),
      US_HIFLD_NOTE, Z4_NOTE, MERGE_NOTE, US_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: HIFLD_SRC, sourceUrl: "https://source.coop/seerai/hifld", license: "CC BY 4.0", loading: loading("美國托育中心載入中", "Loading U.S. child care centers", "米国の保育施設を読み込み中"),
  },
  {
    key: "usLongTermCare", file: "us_long_term_care.pmtiles", sourceId: "us-long-term-care", srcMinzoom: 4, srcMaxzoom: 12, color: "#2dd4bf", count: 42_600, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [point("us-long-term-care-circle", "facilities", 4, propGetter("care_type"), MEDIUM_DENSE)],
    cats: CARE_CATS,
    title: { props: ["name"], fallback: l3("長照住宿機構", "Residential care facility", "入所型介護施設") },
    fields: [
      txt("care_type", "類型", "Type", "種別", vmap([["協助生活／安養", "Assisted living", "生活支援付き住宅"], ["護理之家（CMS 認證）", "Nursing home (Medicare-certified)", "ナーシングホーム（連邦認証）", "護理之家（聯邦認證）"], ["護理之家（僅 HIFLD 存檔）", "Nursing home (archive only)", "ナーシングホーム（アーカイブのみ）", "護理之家（僅見於存檔）"], ["照護機構（類型未標）", "Care facility (type not stated)", "介護施設（種別未記載）"]])),
      CITY, num("beds", "床數", "Beds", "病床数"), num("overall_rating", "聯邦總評星等（1–5）", "Federal overall rating (1–5)", "連邦総合評価（1–5）"), MERGED, ...COUNTY_FIELDS,
    ],
    legendNotes: [
      l3("聯邦認證護理之家為 2026-11 名單；星等只有認證機構才有", "Medicare-certified nursing homes are the 2026-11 list; ratings exist only for certified homes", "連邦認証施設は 2026-11 の名簿。星評価は認証施設のみ"),
      l3("8 床以下的協助生活住所（多為私人住宅）不出點位", "Assisted-living homes with 8 beds or fewer (mostly private residences) are not mapped", "8 床以下の生活支援住宅（多くは個人宅）は表示しない"),
      US_HIFLD_NOTE, Z4_NOTE, MERGE_NOTE, US_SCOPE_NOTE,
    ],
    popupNotes: [], sourceOrg: "U.S. Centers for Medicare & Medicaid Services; HIFLD (SeerAI archive)", sourceUrl: "https://data.cms.gov/provider-data/topics/nursing-homes",
    license: l3("聯邦資料公有領域；存檔部分 CC BY 4.0", "Federal data: public domain; archive records: CC BY 4.0", "連邦データはパブリックドメイン、アーカイブ分は CC BY 4.0"), loading: loading("美國長照住宿機構載入中", "Loading U.S. residential care facilities", "米国の介護施設を読み込み中"),
  },
  {
    key: "usHospitals", file: "us_hospitals.pmtiles", sourceId: "us-hospitals", srcMinzoom: 4, srcMaxzoom: 12, color: "#fb7185", count: 8_353, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [point("us-hospitals-circle", "hospitals", 4, propGetter("hospital_type"))],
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
    key: "usHealthCenters", file: "us_health_centers.pmtiles", sourceId: "us-health-centers", srcMinzoom: 4, srcMaxzoom: 12, color: "#4ade80", count: 17_585, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [point("us-health-centers-circle", "sites", 4, propGetter("site_type"), MEDIUM_DENSE)],
    cats: HEALTH_CENTER_CATS,
    title: { props: ["name"], fallback: l3("社區健康中心據點", "Community health center site", "コミュニティ保健センター拠点") },
    fields: [
      txt("organization", "所屬健康中心", "Health center organisation", "運営組織"), CITY,
      txt("site_type", "據點類型", "Site type", "拠点種別", vmap([["常設據點", "Permanent", "常設"], ["季節性據點", "Seasonal", "季節"], ["行動據點", "Mobile", "移動"]])),
      txt("setting", "設置場所", "Setting", "設置場所", vmap([["獨立院所", "Free-standing", "独立施設"], ["校園附設", "School-based", "学校内"], ["醫院附設", "Hospital-based", "病院内"], ["其他／未知", "Other / unknown", "その他・不明"]])),
      MERGED, ...COUNTY_FIELDS,
    ],
    legendNotes: [l3("聯邦資助的社區健康中心服務據點（含同等資格據點）", "Service sites of federally funded community health centers (and look-alikes)", "連邦助成を受けるコミュニティ保健センター（同等施設を含む）の拠点"), Z4_NOTE, MERGE_NOTE, US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "U.S. Health Resources and Services Administration (HRSA)", sourceUrl: "https://data.hrsa.gov/", license: US_LICENSE_PD, loading: loading("美國社區健康中心載入中", "Loading U.S. community health centers", "米国の保健センターを読み込み中"),
  },
  {
    key: "usHivCare", file: "us_hiv_care.pmtiles", sourceId: "us-hiv-care", srcMinzoom: 4, srcMaxzoom: 12, color: "#2dd4bf", count: 2_137, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [point("us-hiv-care-circle", "providers", 4, propGetter("provider_type"))],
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
    key: "usShelters", file: "us_shelters.pmtiles", sourceId: "us-shelters", srcMinzoom: 4, srcMaxzoom: 12, color: "#38bdf8", count: 68_098, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [point("us-shelters-circle", "shelters", 4, propGetter("usage"), DENSE)],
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
      US_HIFLD_NOTE, Z4_NOTE, US_SCOPE_NOTE,
    ],
    popupNotes: [{ text: l3("名冊資料，不代表目前開放", "Directory entry; does not mean it is open now", "名簿情報であり、現在開設中を意味しない") , when: () => true }],
    sourceOrg: "HIFLD (SeerAI archive), National Shelter System", sourceUrl: "https://source.coop/seerai/hifld", license: "CC BY 4.0", loading: loading("美國避難收容場所載入中", "Loading U.S. shelters", "米国の避難所を読み込み中"),
  },
  {
    key: "usPolice", file: "us_police.pmtiles", sourceId: "us-police", srcMinzoom: 4, srcMaxzoom: 12, color: "#60a5fa", count: 25_903, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [point("us-police-circle", "police", 4, propGetter("agency_type"), MEDIUM_DENSE)],
    cats: POLICE_CATS,
    title: { props: ["name"], fallback: l3("警察機關", "Police agency", "警察機関") },
    fields: [
      txt("agency_type", "機關類型", "Agency type", "機関種別", vmap([["地方警察局", "Local police", "自治体警察"], ["郡警長辦公室", "County sheriff", "郡保安官"], ["州警察機關", "State police", "州警察"], ["特區警察", "Special jurisdiction", "特別管轄"], ["治安官／法警", "Constable / marshal", "コンスタブル・執行官"], ["警察局（僅 USGS，未分類）", "Police (unclassified)", "警察（未分類）", "警察機關（未分類）"]])),
      CITY, num("sworn_officers", "全職警員數（約 2018 年）", "Full-time sworn officers (c. 2018)", "常勤警察官数（2018 年頃）", PEOPLE), MERGED, ...COUNTY_FIELDS,
    ],
    legendNotes: [l3("2025-08 存檔與地質調查局名冊整合；警員數是約 2018 年的舊值，可能有少量重複據點", "Merged from the 2025-08 archive and the USGS directory; officer counts date from about 2018 and a few duplicate sites may remain", "2025-08 アーカイブと USGS 名簿を統合。警察官数は 2018 年頃の値で、重複が少数残る可能性がある"), US_HIFLD_NOTE, Z4_NOTE, US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "HIFLD (SeerAI archive); U.S. Geological Survey National Structures", sourceUrl: "https://source.coop/seerai/hifld",
    license: l3("聯邦資料公有領域；存檔部分 CC BY 4.0", "Federal data: public domain; archive records: CC BY 4.0", "連邦データはパブリックドメイン、アーカイブ分は CC BY 4.0"), loading: loading("美國警察機關載入中", "Loading U.S. police agencies", "米国の警察機関を読み込み中"),
  },
  {
    key: "usCourtsPrisons", file: "us_courts_prisons.pmtiles", sourceId: "us-courts-prisons", srcMinzoom: 4, srcMaxzoom: 13, color: "#fb923c", count: 11_439, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [
      prisonArea("us-prison-areas-fill", "fill"), prisonArea("us-prison-areas-line", "line"),
      point("us-prisons-circle", "prisons", 4, propGetter("facility"), MEDIUM_DENSE),
      point("us-courthouses-circle", "courthouses", 4, propGetter("facility"), MEDIUM_DENSE),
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
    key: "usPlaceNames", file: "us_place_names.pmtiles", sourceId: "us-place-names", srcMinzoom: 4, srcMaxzoom: 11, color: "#d97706", count: 959_247, fetchedAt: US_WAVE2_FETCHED_AT,
    defaultCats: ["settlement"],
    parts: [point("us-place-names-circle", "place_names", 4, propGetter("category"), { small: true, lowZoomPoint: { zoom: [5, 9], radius: 0.7, opacity: 1, stroke: 0 } })],
    cats: PLACE_CATS,
    title: { props: ["name"], fallback: l3("地名", "Place name", "地名") },
    fields: [
      txt("category", "大類", "Group", "大分類", PLACE_MAP), { prop: "feature_class", label: l3("官方地物類別（原文）", "Official feature class", "公式の地物分類") }, ...COUNTY_FIELDS,
    ],
    legendNotes: [l3("美國官方地名檔（2026-12-08 版），預設只開聚落；全國視角顯示的是抽樣後的點，放大看得到全部", "Official U.S. geographic names (2026-12-08); only populated places are on by default. Wide views show a thinned sample, zoom in for all points", "米国公式地名（2026-12-08 版）。既定は集落のみ。広域では間引き表示で、拡大すると全点を表示"), Z4_NOTE, US_SCOPE_NOTE],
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
    key: "usFireStations", file: "us_fire_ems_stations.pmtiles", sourceId: "us-fire-stations", srcMinzoom: 4, srcMaxzoom: 12, color: "#f87171", count: 51_864, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [point("us-fire-stations-circle", "fire_ems", 4, constGetter("station"), MEDIUM_DENSE)],
    cats: [cat("station", ["station"], "#f87171", "消防站與 EMS 站（51,864）", "Fire and EMS stations (51,864)", "消防署・救急拠点（51,864）")],
    title: { props: ["name"], fallback: l3("消防站／EMS 站", "Fire / EMS station", "消防署・救急拠点") },
    fields: [CITY, ...COUNTY_FIELDS],
    legendNotes: [l3("來源沒有區分消防站或緊急醫療站，合併呈現", "The source does not separate fire stations from emergency medical stations", "出典は消防署と救急拠点を区別していないためまとめて表示"), Z4_NOTE, US_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "U.S. Geological Survey, National Structures Dataset (Fire Stations / EMS)", sourceUrl: "https://www.usgs.gov/national-geospatial-program/national-map", license: US_LICENSE_PD, loading: loading("美國消防站載入中", "Loading U.S. fire and EMS stations", "米国の消防署を読み込み中"),
  },
  {
    key: "usSnapRetailers", file: "us_snap_retailers.pmtiles", sourceId: "us-snap-retailers", srcMinzoom: 4, srcMaxzoom: 12, color: "#38bdf8", count: 246_140, fetchedAt: US_WAVE2_FETCHED_AT,
    parts: [point("us-snap-retailers-circle", "retailers", 4, propGetter("store_type"), DENSE)],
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
    fields: [txt("store_type", "店型", "Store type", "業態", vmap([["便利商店", "便利商店", "Convenience stores", "コンビニ"], ["雜貨店", "雜貨店", "Grocery stores", "食料品店"], ["量販超市", "量販超市", "Big-box stores", "大型量販店"], ["超市", "超市", "Supermarkets", "スーパー"], ["可用 SNAP 的餐廳", "可用食物券的餐廳", "Restaurants accepting SNAP", "SNAP が使える飲食店"], ["農夫市集／農戶直售", "農夫市集、農戶直售", "Farmers' markets and farm stands", "ファーマーズマーケット・直売"], ["專門食品店", "專門食品店", "Specialty food stores", "専門食品店"], ["其他", "其他", "Other", "その他"]])), CITY, MERGED, ...COUNTY_FIELDS],
    legendNotes: [
      l3("可使用食物券（SNAP）消費的零售店，不是社福據點", "Retailers that accept SNAP food benefits; these are not welfare offices", "食料支援（SNAP）で買い物できる小売店。福祉窓口ではありません"),
      l3("授權未明示：來源沒有寫使用條款", "Licence not stated: the source publishes no terms of use", "ライセンス未明示：提供元に利用条件の記載なし"),
      Z4_NOTE, US_SCOPE_NOTE,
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

export const US_DATA_SPECS: readonly UsLayerSpec[] = [...US_BASE_SPECS, ...US_WAVE2_SPECS];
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
  [US_PRESIDENT_KEY]: srcRow("MIT Election Data and Science Lab, 2024-elections-official; Federal Election Commission", l3("授權未明示", "Licence not stated", "ライセンス未明示"), "https://github.com/MEDSL/2024-elections-official", [...US_PRESIDENT_NOTES], US_WAVE2_FETCHED_AT),
  ...Object.fromEntries(US_DATA_SPECS.map((sp) => [sp.key, srcRow(sp.sourceOrg, sp.license, sp.sourceUrl, sp.sourceNotes, sp.fetchedAt)])),
};
