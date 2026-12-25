/**
 * 印度第 0–1 波 13 層圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`），比照東帝汶國家包。
 * 範圍：依印度實際管轄（36 邦與中央直轄區、734 縣；2021 年版縣界），不畫主張線。
 * 資料、處理、授權見 taipei-gis-analytics `pipelines/base_map/in` 與各 `_manifest.json`；筆數照 2026-12-26 的 manifest 與 processed GeoJSON。
 * 類別色取共用類別色盤 C-5，中性灰＝其他、未知。缺值顯示「無資料」，不畫成 0。
 * 不 import mapStyleScale：本檔經 layerManifest 進 vite.config 的載入鏈。
 */
import { CAPACITY_RADIUS_BANDS, l3Option, PH_CAT_OTHER_ID } from "../../data/intlLayerShared";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhPart } from "../../data/intlLayerShared";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import type { InDataKey } from "./keys";
import { IN_STATE_NAMES } from "./stateNames";

export type InLayerSpec = PhLayerSpec<InDataKey>;

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const constGetter = (v: string): PhCatGetter => ({ expr: ["literal", v], js: () => v });
const raw = (prop: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", prop], ""]], js: (p) => str(p[prop]) });
/** 數值分級（`breaks` 遞增；非數值＝nodata，不當 0）。 */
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
const idc = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat => cat(id, [id], color, zh, en, ja, extra);
const point = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom, cat: c, ...extra });
const line = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`印度${zh}載入中`, `Loading India ${en}`, `インドの${ja}を読み込み中`);

const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";
/** 序列色（暗底越亮越密）。 */
const POP_COLORS = ["#3b0f70", "#7b2382", "#b73779", "#e75264", "#f9895f", "#feca8d"] as const;

export const IN_FETCHED_AT = "2026-12-26";

const ODBL = l3("© OpenStreetMap contributors，ODbL 1.0（相同方式分享）", "© OpenStreetMap contributors, ODbL 1.0 (share-alike)", "© OpenStreetMap contributors、ODbL 1.0（継承）");
const CCBY4 = l3("CC BY 4.0（須標出處）", "CC BY 4.0 (attribution required)", "CC BY 4.0（出典表示必須）");
const PD = l3("公有領域", "Public domain", "パブリックドメイン");
const ADMIN_LIC = l3("邦界與國界 CC BY-IGO 3.0；縣界 ODbL 1.0", "State and national boundaries CC BY-IGO 3.0; district boundaries ODbL 1.0", "州境・国境は CC BY-IGO 3.0、県境は ODbL 1.0");

const OSM_ORG = l3("© OpenStreetMap contributors（Geofabrik 印度圖資，2026-12-24 快照）", "© OpenStreetMap contributors (Geofabrik India extract, 2026-12-24)", "© OpenStreetMap contributors（Geofabrik インド抽出、2026-12-24 時点）");
const OSM_URL = "https://download.geofabrik.de/asia/india.html";
const OSM_NOTE = l3("資料取自 OpenStreetMap，用來補官方缺口；沒有點不代表沒有設施", "Data from OpenStreetMap, used to fill gaps in official sources; a missing point does not mean there is no facility", "データは OpenStreetMap 由来で、公式データの不足を補うもの。点がないことは施設がないことを意味しない");
const OSM_LINE_NOTE = l3("資料取自 OpenStreetMap，用來補官方缺口；沒有畫出來不代表沒有設施", "Data from OpenStreetMap, used to fill gaps in official sources; a missing feature does not mean there is no facility", "データは OpenStreetMap 由来で、公式データの不足を補うもの。描かれていないことは施設がないことを意味しない");

const NUM = (prop: string, zh: string, en: string, ja: string, o: Partial<PhField> = {}): PhField => ({ prop, label: l3(zh, en, ja), kind: "num", showMissing: true, ...o });
const TXT = (prop: string, zh: string, en: string, ja: string, o: Partial<PhField> = {}): PhField => ({ prop, label: l3(zh, en, ja), ...o });
const STATE: PhField = TXT("state_code", "邦／直轄區", "State / UT", "州・連邦直轄領", { map: IN_STATE_NAMES });
const DISTRICT: PhField = TXT("district_name", "縣（2021 年版）", "District (2021)", "県（2021 年版）");
const PLACE: readonly PhField[] = [DISTRICT, STATE];
const OP: PhField = TXT("operator", "營運者", "Operator", "運営者", { showMissing: true });
const OSM_ID: PhField = TXT("osm_id", "來源編號", "Source ID", "ソース ID", { kind: "code" });
/** 值對照三語；沒列到的值顯示「其他」，不直接露出來源代碼。 */
const mapped = (prop: string, zh: string, en: string, ja: string, m: Readonly<Record<string, L3>>): PhField => ({
  prop, label: l3(zh, en, ja), showMissing: true,
  format: (v, locale) => {
    const t = m[v] ?? l3("其他", "Other", "その他");
    return locale === "en" ? t.en : locale === "ja" ? t.ja : t.zh;
  },
});

const D = (key: InDataKey, ds: string, slug: string, o: Omit<InLayerSpec, "key" | "file" | "sourceId" | "fetchedAt">): InLayerSpec => ({
  key, file: `in_${ds}.pmtiles`, sourceId: `in-${slug}`, fetchedAt: IN_FETCHED_AT, ...o,
});

// ═════════════════════════ 類別定義 ═════════════════════════

const ADMIN_CATS: readonly PhCat[] = [
  idc("country", "#e2e8f0", "國界", "National boundary", "国境", { parts: ["in-admin-country-line"] }),
  idc("state", "#cbd5e1", "邦與中央直轄區界（36）", "State and union territory boundary (36)", "州・連邦直轄領境界（36）", { parts: ["in-admin-state-line", "in-admin-state-fill"] }),
  idc("district", "#64748b", "縣界（734，放大後顯示）", "District boundary (734, when zoomed in)", "県境（734、拡大すると表示）", { parts: ["in-admin-district-line", "in-admin-district-fill"] }),
];

const HEX_BREAKS = [50, 200, 400, 800, 2000] as const;
const DISTRICT_BREAKS = [150, 300, 500, 1000, 2000] as const;
const POP_IDS = ["p0", "p1", "p2", "p3", "p4", "p5"] as const;
const popCats = (labels: readonly string[]): readonly PhCat[] =>
  labels.map((label, i) => idc(POP_IDS[i]!, POP_COLORS[i]!, label, label.replace("人／km²", "/km²"), label));
const HEX_CATS = popCats(["<50 人／km²", "50–199", "200–399", "400–799", "800–1,999", "≥2,000"]);
const DISTRICT_CATS = popCats(["<150 人／km²", "150–299", "300–499", "500–999", "1,000–1,999", "≥2,000"]);

const STATION_CATS: readonly PhCat[] = [
  idc("station", BLUE, "車站", "Station", "駅"),
  idc("halt", CYAN, "招呼站", "Halt", "停留所（簡易駅）"),
];
const RAIL_CATS: readonly PhCat[] = [
  idc("rail", BLUE, "鐵路", "Railway", "鉄道"),
  idc("narrow_gauge", MAGENTA, "窄軌鐵路", "Narrow-gauge railway", "狭軌鉄道"),
];
const URBAN_CATS: readonly PhCat[] = [
  idc("station", VIOLET, "捷運／輕軌車站", "Metro / light rail station", "地下鉄・LRT 駅", { parts: ["in-urban-rail-stations-circle"], radius: 5 }),
  idc("entrance", GREY, "地鐵出入口（放大後顯示）", "Metro entrance (when zoomed in)", "地下鉄出入口（拡大すると表示）", { parts: ["in-urban-rail-entrances-circle"], radius: 3 }),
];
const BUS_CATS: readonly PhCat[] = [
  idc("bus_station", ORANGE, "公車總站／轉運站", "Bus station", "バスターミナル"),
  idc("bus_stop", CYAN, "公車站牌", "Bus stop", "バス停"),
];
const ROAD_CATS: readonly PhCat[] = [
  idc("motorway", ORANGE, "高速公路", "Motorway", "高速道路"),
  idc("trunk", AMBER, "國道級幹道", "Trunk road", "幹線国道"),
];
const AIRPORT_PARTS = ["in-airports-circle"] as const;
const AIRPORT_CATS: readonly PhCat[] = [
  cat("large", ["large_airport"], ORANGE, "大型機場", "Large airport", "大型空港", { radius: 8, parts: AIRPORT_PARTS }),
  cat("medium", ["medium_airport"], AMBER, "中型機場", "Medium airport", "中型空港", { radius: 5.5, parts: AIRPORT_PARTS }),
  cat("small", ["small_airport"], CYAN, "小型機場／跑道", "Small airport or airstrip", "小型空港・滑走路", { radius: 3, parts: AIRPORT_PARTS }),
  cat("seaplane", ["seaplane_base"], TEAL, "水上飛機起降點", "Seaplane base", "水上機基地", { radius: 4, parts: AIRPORT_PARTS }),
  cat("heliport", ["heliport"], VIOLET, "直升機坪（空心圈）", "Heliport (hollow)", "ヘリポート（中空）", { radius: 2.5, parts: ["in-airports-heliport-circle"] }),
];
const PLANT_CATS: readonly PhCat[] = [
  idc("solar", AMBER, "太陽能（再生能源）", "Solar (renewable)", "太陽光（再生可能）"),
  idc("wind", CYAN, "風力（再生能源）", "Wind (renewable)", "風力（再生可能）"),
  idc("hydro", BLUE, "水力（再生能源）", "Hydro (renewable)", "水力（再生可能）"),
  idc("biomass", GREEN, "生質能（再生能源）", "Biomass (renewable)", "バイオマス（再生可能）"),
  idc("coal", GREY, "燃煤", "Coal", "石炭"),
  idc("gas", ORANGE, "天然氣", "Gas", "天然ガス"),
  idc("oil", MAGENTA, "燃油", "Oil", "石油"),
  idc("nuclear", VIOLET, "核能", "Nuclear", "原子力"),
];
const VOLT_CATS: readonly PhCat[] = [
  idc("765kv", MAGENTA, "765 kV 以上", "765 kV and above", "765 kV 以上"),
  idc("400kv", ORANGE, "400 kV 級", "400 kV class", "400 kV 級"),
  idc("220kv", AMBER, "220 kV 級", "220 kV class", "220 kV 級"),
  idc("110_132kv", CYAN, "110–132 kV", "110–132 kV", "110–132 kV"),
  idc("under_110kv", GREEN, "未滿 110 kV", "Below 110 kV", "110 kV 未満"),
  idc("unknown", GREY, "電壓未標示", "Voltage not tagged", "電圧の記載なし"),
];
const FUEL_CATS: readonly PhCat[] = [
  idc("indian_oil", ORANGE, "Indian Oil", "Indian Oil", "Indian Oil"),
  idc("hindustan", BLUE, "Hindustan Petroleum", "Hindustan Petroleum", "Hindustan Petroleum"),
  idc("bharat", AMBER, "Bharat Petroleum", "Bharat Petroleum", "Bharat Petroleum"),
  idc("nayara", TEAL, "Nayara（原 Essar）", "Nayara (formerly Essar)", "Nayara（旧 Essar）"),
  idc("reliance_jio_bp", GREEN, "Reliance／Jio-bp", "Reliance / Jio-bp", "Reliance／Jio-bp"),
  idc("shell", MAGENTA, "Shell", "Shell", "Shell"),
  idc("other", VIOLET, "其他品牌", "Other brand", "その他のブランド"),
  idc("unknown", GREY, "品牌未標示", "Brand not tagged", "ブランド記載なし"),
];
const PIPE_PARTS = ["in-oil-gas-pipelines-line"] as const;
const FAC_PARTS = ["in-oil-gas-facilities-circle"] as const;
const OIL_CATS: readonly PhCat[] = [
  cat("pipe_gas", ["gas"], ORANGE, "天然氣管線", "Gas pipeline", "ガスパイプライン", { parts: PIPE_PARTS }),
  cat("pipe_oil", ["oil"], AMBER, "油管線", "Oil pipeline", "石油パイプライン", { parts: PIPE_PARTS }),
  cat("refinery", ["refinery"], MAGENTA, "煉油廠用地", "Refinery site", "製油所用地", { radius: 6, parts: FAC_PARTS }),
  cat("tank", ["storage_tank"], CYAN, "油氣儲槽", "Storage tank", "貯蔵タンク", { radius: 3, parts: FAC_PARTS }),
  cat("well", ["well"], GREEN, "油氣井", "Oil or gas well", "油井・ガス井", { radius: 4, parts: FAC_PARTS }),
  cat("site", ["oil_gas_site"], VIOLET, "油氣工業用地", "Oil and gas site", "石油・ガス施設用地", { radius: 4, parts: FAC_PARTS }),
];

const CONTENT: Readonly<Record<string, L3>> = {
  fuel: l3("燃料", "Fuel", "燃料"), oil: l3("油", "Oil", "石油"), gas: l3("天然氣", "Gas", "天然ガス"), LPG: l3("液化石油氣", "LPG", "LPG"),
  petroleum: l3("石油", "Petroleum", "石油"), petrol: l3("汽油", "Petrol", "ガソリン"), indian_oil: l3("油品", "Oil products", "石油製品"),
};
const POP_NOTE = l3("推估值，不是普查（Kontur 2026-12-01 版）", "Estimates, not a census (Kontur, 2026-12-01 release)", "推計値であり国勢調査ではない（Kontur 2026-12-01 版）");
const DISTRICT_NOTE = l3("縣界為 2021 年版 734 個，不是現行約 790 縣；依印度實際管轄繪製，不代表任何立場", "District boundaries are the 2021 set of 734, not the current 790 or so; drawn by actual Indian administration and implies no position", "県境は 2021 年版の 734 で、現行の約 790 県ではない。インドの実効支配に基づいて描き、いかなる立場も示さない");
const KONTUR = { sourceOrg: l3("Kontur Population（HDX；輸入資料含 © OpenStreetMap contributors）", "Kontur Population (HDX; inputs include © OpenStreetMap contributors)", "Kontur Population（HDX、入力データに © OpenStreetMap contributors を含む）"), sourceUrl: "https://data.humdata.org/dataset/kontur-population-india", license: CCBY4 };
const OSM = { sourceOrg: OSM_ORG, sourceUrl: OSM_URL, license: ODBL };

export const IN_DATA_SPECS: readonly InLayerSpec[] = [
  // ───────── 底圖 ─────────
  D("inAdminBoundaries", "admin_boundaries", "admin-boundaries", {
    srcMinzoom: 2, srcMaxzoom: 11, color: "#cbd5e1", count: 771,
    parts: [
      line("in-admin-district-line", "district", 4.5, constGetter("district"), { lineWidth: { district: [0.4, 1] } }),
      line("in-admin-state-line", "state", 2, constGetter("state"), { lineWidth: { state: [1, 1.8] }, lowZoomLine: { zoom: 4, width: 0.8, opacity: 0.9 } }),
      line("in-admin-country-line", "country", 2, constGetter("country"), { lineWidth: { country: [1.8, 2.8] }, lowZoomLine: { zoom: 4, width: 1.4, opacity: 1 } }),
      // 透明面只當點選範圍
      fill("in-admin-state-fill", "state", 2, constGetter("state"), { fillOpacity: 0 }),
      fill("in-admin-district-fill", "district", 5, constGetter("district"), { fillOpacity: 0 }),
    ],
    cats: ADMIN_CATS, dashLabel: null,
    title: { props: ["district_name", "state_name_zh", "country_name_zh"], fallback: l3("行政區", "Administrative area", "行政区域") },
    fields: [
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      NUM("district_count", "轄縣數（2021 年版）", "Districts (2021)", "県の数（2021 年版）", { showMissing: false }),
      STATE,
      TXT("state_name", "邦英文名", "State name", "州の英語名"),
      TXT("control_note", "管轄註記", "Administration note", "管轄の注記"),
    ],
    legendNotes: [
      l3("依印度實際管轄繪製，不代表任何立場", "Drawn by actual Indian administration and implies no position", "インドの実効支配に基づいて描き、いかなる立場も示さない"),
      l3("縣界為 2021 年版 734 個，不是現行約 790 縣", "District boundaries are the 2021 set of 734, not the current 790 or so", "県境は 2021 年版の 734 で、現行の約 790 県ではない"),
      l3("邦界與縣界來源不同，邊線不完全重合", "State and district boundaries come from different sources and do not line up exactly", "州境と県境は出典が異なるため、線が完全には重ならない"),
      l3("錫亞琴由印度實際控制，併入拉達克", "Siachen is under actual Indian control and is included in Ladakh", "シアチェンはインドが実効支配しているため、ラダックに含めている"),
    ],
    popupNotes: [], sourceOrg: l3("邦界：Survey of India，經 FAO／OCHA（HDX COD-AB）；縣界：geoBoundaries 2021", "States: Survey of India via FAO/OCHA (HDX COD-AB); districts: geoBoundaries 2021", "州境：Survey of India（FAO／OCHA の HDX COD-AB 経由）、県境：geoBoundaries 2021"),
    sourceUrl: "https://data.humdata.org/dataset/cod-ab-ind", license: ADMIN_LIC, opacity: 0.85, loading: loading("行政邊界", "boundaries", "行政境界"),
  }),
  // ───────── 人口社經 ─────────
  D("inPopulation", "population", "population", {
    srcMinzoom: 2, srcMaxzoom: 9, color: "#e75264", count: 83_006,
    parts: [
      fill("in-population-r5-fill", "hex_r5", 2, bandGetter("density_per_km2", HEX_BREAKS, POP_IDS), { maxzoom: 6 }),
      fill("in-population-r6-fill", "hex_r6", 6, bandGetter("density_per_km2", HEX_BREAKS, POP_IDS)),
    ],
    cats: HEX_CATS, legendTitleNote: l3("人口密度（人／km²，六角格）", "Population density (people per km², hexagons)", "人口密度（km² あたり、六角格子）"),
    title: { props: [], fallback: l3("人口六角格", "Population hexagon", "人口メッシュ（六角形）") },
    fields: [
      NUM("population", "人口（推估）", "Population (estimate)", "人口（推計）"),
      NUM("density_per_km2", "人口密度", "Density", "人口密度", { digits: 1, unit: l3("人／km²", "people/km²", "人／km²") }),
      ...PLACE,
    ],
    legendNotes: [POP_NOTE, l3("拉遠時每格約 250 km²，放大後約 36 km²；沒有人的格子不畫", "Each cell is about 250 km² when zoomed out and about 36 km² when zoomed in; cells with no people are not drawn", "引いた表示では 1 マス約 250 km²、拡大すると約 36 km²。無人のマスは描かない")],
    popupNotes: [], ...KONTUR, opacity: 0.7, loading: loading("人口分布", "population", "人口分布"),
  }),
  D("inPopulationDistrict", "population_district", "population-district", {
    srcMinzoom: 3, srcMaxzoom: 11, color: "#e75264", count: 734,
    parts: [fill("in-population-district-fill", "district", 3, bandGetter("density_per_km2", DISTRICT_BREAKS, POP_IDS))],
    cats: DISTRICT_CATS, legendTitleNote: l3("人口密度（人／km²，縣）", "Population density (people per km², districts)", "人口密度（km² あたり、県）"),
    title: { props: ["district_name"], fallback: l3("縣人口", "District population", "県の人口") },
    fields: [
      NUM("population", "人口（推估）", "Population (estimate)", "人口（推計）"),
      NUM("density_per_km2", "人口密度", "Density", "人口密度", { digits: 1, unit: l3("人／km²", "people/km²", "人／km²") }),
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      STATE,
    ],
    legendNotes: [POP_NOTE, DISTRICT_NOTE],
    popupNotes: [], ...KONTUR, opacity: 0.7, loading: loading("縣人口", "district population", "県別人口"),
  }),
  // ───────── 交通 ─────────
  D("inStations", "stations", "stations", {
    srcMinzoom: 2, srcMaxzoom: 12, color: BLUE, count: 9_481,
    parts: [point("in-stations-circle", "stations", 2, raw("kind"), { small: true, lowZoomPoint: { zoom: [4, 8], radius: 0.5, opacity: 0.85, stroke: 0 } })],
    cats: STATION_CATS,
    title: { props: ["name"], fallback: l3("鐵路車站", "Railway station", "鉄道駅") },
    fields: [
      TXT("station_code", "車站代碼", "Station code", "駅コード", { kind: "code", showMissing: true }),
      mapped("kind", "類型", "Type", "種別", { station: l3("車站", "Station", "駅"), halt: l3("招呼站", "Halt", "停留所（簡易駅）") }),
      TXT("name_local", "當地名稱", "Local name", "現地名", { unlessSameAs: "name" }),
      ...PLACE, OSM_ID,
    ],
    legendNotes: [l3("鐵路車站 8,237 座、招呼站 1,244 座；規劃中的車站不列", "8,237 stations and 1,244 halts; planned stations are not included", "駅 8,237、停留所 1,244。計画中の駅は含まない"), OSM_NOTE],
    popupNotes: [], ...OSM, loading: loading("鐵路車站", "railway stations", "鉄道駅"),
  }),
  D("inRailways", "railways", "railways", {
    srcMinzoom: 3, srcMaxzoom: 12, color: BLUE, count: 57_504,
    parts: [line("in-railways-line", "rail", 3, raw("kind"), { lineWidth: { rail: [1, 2], narrow_gauge: [1, 2] }, lowZoomLine: { zoom: 4, width: 0.6, opacity: 0.85 } })],
    cats: RAIL_CATS,
    title: { props: ["name"], fallback: l3("鐵路", "Railway", "鉄道") },
    fields: [
      { prop: "gauge", label: l3("軌距", "Gauge", "軌間"), showMissing: true, format: (v) => (/^\d{3,4}(;\d{3,4})*$/.test(v) ? `${v.split(";").join("／")} mm` : "") },
      mapped("electrified", "電氣化", "Electrification", "電化", {
        contact_line: l3("架空電車線", "Overhead line", "架線"), rail: l3("第三軌供電", "Third rail", "第三軌条"), yes: l3("已電氣化", "Electrified", "電化"),
        no: l3("未電氣化", "Not electrified", "非電化"), construction: l3("電氣化施工中", "Electrification under construction", "電化工事中"),
      }),
      mapped("usage", "用途", "Usage", "用途", {
        main: l3("幹線", "Main line", "本線"), branch: l3("支線", "Branch line", "支線"), industrial: l3("工業專用", "Industrial", "専用線"), tourism: l3("觀光", "Tourism", "観光"),
        siding: l3("側線", "Siding", "側線"), freight: l3("貨運", "Freight", "貨物"), military: l3("軍用", "Military", "軍用"), yard: l3("調車場", "Yard", "操車場"), crossover: l3("渡線", "Crossover", "渡り線"),
      }),
      STATE, OSM_ID,
    ],
    legendNotes: [l3("鐵路線 57,504 段；站場側線、調車線不含", "57,504 railway segments; yard and service tracks are excluded", "鉄道 57,504 区間。構内側線などは含まない"), OSM_LINE_NOTE],
    popupNotes: [], ...OSM, opacity: 0.9, loading: loading("鐵路路線", "railways", "鉄道路線"),
  }),
  D("inUrbanRail", "urban_rail", "urban-rail", {
    srcMinzoom: 2, srcMaxzoom: 12, color: VIOLET, count: 2_365,
    parts: [
      point("in-urban-rail-entrances-circle", "entrances", 10, raw("kind")),
      point("in-urban-rail-stations-circle", "stations", 2, raw("kind"), { lowZoomPoint: { zoom: [4, 9], radius: 0.7, opacity: 1, stroke: 0.3 } }),
    ],
    cats: URBAN_CATS,
    title: { props: ["name"], fallback: l3("捷運車站或出入口", "Metro station or entrance", "地下鉄の駅・出入口") },
    fields: [
      TXT("network", "路網", "Network", "路線網"),
      TXT("exit_ref", "出口編號", "Exit number", "出口番号"),
      TXT("name_local", "當地名稱", "Local name", "現地名", { unlessSameAs: "name" }),
      ...PLACE, OSM_ID,
    ],
    legendNotes: [l3("車站 1,095 座、出入口 1,270 處；出入口只有部分城市有畫", "1,095 stations and 1,270 entrances; entrances are mapped in some cities only", "駅 1,095、出入口 1,270。出入口は一部の都市のみ登録"), OSM_NOTE],
    popupNotes: [], ...OSM, opacity: 0.95, loading: loading("捷運車站", "metro stations", "地下鉄駅"),
  }),
  D("inBusStops", "bus_stops", "bus-stops", {
    srcMinzoom: 2, srcMaxzoom: 12, color: CYAN, count: 44_632,
    parts: [point("in-bus-stops-circle", "bus", 2, raw("kind"), { small: true, lowZoomPoint: { zoom: [5, 10], radius: 0.4, radiusByCat: { bus_station: 0.55 }, opacity: 0.8, stroke: 0 } })],
    cats: BUS_CATS,
    title: { props: ["name"], fallback: l3("公車站", "Bus stop", "バス停") },
    fields: [mapped("kind", "類型", "Type", "種別", { bus_station: l3("公車總站／轉運站", "Bus station", "バスターミナル"), bus_stop: l3("公車站牌", "Bus stop", "バス停") }), ...PLACE, OSM_ID],
    legendNotes: [l3("公車站牌 38,859 處、總站與轉運站 5,773 處；涵蓋很不完整，不是全國公車站清冊", "38,859 bus stops and 5,773 bus stations; coverage is very incomplete and this is not a national register", "バス停 38,859、ターミナル 5,773。網羅性は低く、全国のバス停台帳ではない"), OSM_NOTE],
    popupNotes: [], ...OSM, loading: loading("公車站", "bus stops", "バス停"),
  }),
  D("inMajorRoads", "major_roads", "major-roads", {
    srcMinzoom: 3, srcMaxzoom: 12, color: AMBER, count: 192_441,
    parts: [line("in-major-roads-line", "roads", 3, raw("kind"), { lineWidth: { motorway: [1.4, 3], trunk: [0.8, 2] }, lowZoomLine: { zoom: 4, width: 0.6, opacity: 0.8 } })],
    cats: ROAD_CATS,
    title: { props: ["name", "ref"], fallback: l3("高速公路或國道", "Motorway or trunk road", "高速道路・幹線国道") },
    fields: [
      TXT("ref", "路線編號", "Route number", "路線番号", { showMissing: true }),
      NUM("lanes", "車道數", "Lanes", "車線数"),
      mapped("kind", "等級", "Class", "区分", { motorway: l3("高速公路", "Motorway", "高速道路"), trunk: l3("國道級幹道", "Trunk road", "幹線国道") }),
      TXT("is_link", "匝道", "Ramp", "ランプ", { map: { true: l3("是", "Yes", "はい"), false: l3("否", "No", "いいえ") } }),
      STATE, OSM_ID,
    ],
    legendNotes: [l3("只收高速公路與國道級幹道（含匝道），共 192,441 段，不是全部道路", "Only motorways and trunk roads (including ramps), 192,441 segments; not the full road network", "高速道路と幹線国道（ランプ含む）のみ 192,441 区間。全道路ではない"), OSM_LINE_NOTE],
    popupNotes: [], ...OSM, opacity: 0.9, loading: loading("高速公路與國道", "major roads", "主要道路"),
  }),
  D("inAirports", "airports", "airports", {
    srcMinzoom: 2, srcMaxzoom: 12, color: ORANGE, count: 629,
    parts: [
      point("in-airports-heliport-circle", "airports", 2, raw("kind"), { filter: ["==", ["get", "kind"], "heliport"], hollow: { label: l3("直升機坪", "Heliport", "ヘリポート") } }),
      point("in-airports-circle", "airports", 2, raw("kind"), { filter: ["!=", ["get", "kind"], "heliport"] }),
    ],
    cats: AIRPORT_CATS,
    title: { props: ["name"], fallback: l3("機場", "Airport", "空港") },
    fields: [
      TXT("iata", "IATA 代碼", "IATA code", "IATA コード", { kind: "code", showMissing: true }),
      TXT("icao", "ICAO 代碼", "ICAO code", "ICAO コード", { kind: "code", showMissing: true }),
      NUM("elevation_ft", "標高", "Elevation", "標高", { unit: "ft" }),
      mapped("kind", "類型", "Type", "種別", {
        large_airport: l3("大型機場", "Large airport", "大型空港"), medium_airport: l3("中型機場", "Medium airport", "中型空港"), small_airport: l3("小型機場／跑道", "Small airport or airstrip", "小型空港・滑走路"),
        heliport: l3("直升機坪", "Heliport", "ヘリポート"), seaplane_base: l3("水上飛機起降點", "Seaplane base", "水上機基地"),
      }),
      TXT("scheduled_service", "定期航班", "Scheduled service", "定期便", { map: { true: l3("有", "Yes", "あり"), false: l3("無", "No", "なし") } }),
      TXT("municipality", "所在地", "Locality", "所在地"),
      ...PLACE,
    ],
    legendNotes: [l3("大型 43、中型 98、小型 178、直升機坪 309、水上飛機起降點 1；已排除標記關閉者。社群整理資料，不是印度機場管理局名冊", "43 large, 98 medium, 178 small, 309 heliports and 1 seaplane base; closed ones excluded. Community-compiled data, not the Airports Authority of India register", "大型 43・中型 98・小型 178・ヘリポート 309・水上機基地 1。閉鎖分は除外。有志による整理データで、インド空港公団の台帳ではない")],
    popupNotes: [], sourceOrg: "OurAirports（ourairports.com）", sourceUrl: "https://ourairports.com/data/", license: PD, opacity: 0.95, loading: loading("機場", "airports", "空港"),
  }),
  // ───────── 能源 ─────────
  D("inPowerPlants", "power_plants", "power-plants", {
    srcMinzoom: 2, srcMaxzoom: 12, color: AMBER, count: 1_589,
    parts: [point("in-power-plants-circle", "plants", 2, raw("kind"), {
      size: { prop: "capacity_mw", title: l3("裝置容量（MW）", "Capacity (MW)", "設備容量（MW）"), bands: CAPACITY_RADIUS_BANDS },
      lowZoomPoint: { zoom: [4, 7], radius: 0.7, opacity: 0.9, stroke: 0.5 },
    })],
    cats: PLANT_CATS,
    sizeLegend: [{ prop: "capacity_mw", title: l3("裝置容量（MW）", "Capacity (MW)", "設備容量（MW）"), bands: CAPACITY_RADIUS_BANDS }],
    title: { props: ["name"], fallback: l3("電廠", "Power plant", "発電所") },
    fields: [
      NUM("capacity_mw", "裝置容量", "Capacity", "設備容量", { digits: 1, unit: "MW" }),
      { prop: "commissioning_year", label: l3("啟用年份", "Commissioned", "運転開始年"), kind: "year", showMissing: true },
      mapped("kind", "燃料", "Fuel", "燃料", Object.fromEntries(PLANT_CATS.map((c) => [c.id, c.label]))),
      TXT("owner", "業主", "Owner", "所有者", { showMissing: true }),
      ...PLACE,
    ],
    legendNotes: [l3("資料停在 2021 年，之後新建的電廠不在內", "Data stops at 2021; plants built later are not included", "データは 2021 年まで。以降に建設された発電所は含まない"), l3("1 MW 以上併網電廠 1,589 座；太陽能、風力、水力、生質能屬再生能源", "1,589 grid-connected plants of 1 MW or more; solar, wind, hydro and biomass are renewables", "1 MW 以上の系統接続発電所 1,589。太陽光・風力・水力・バイオマスは再生可能エネルギー")],
    popupNotes: [], sourceOrg: "Global Power Plant Database v1.3.0（World Resources Institute）", sourceUrl: "https://datasets.wri.org/dataset/globalpowerplantdatabase", license: CCBY4, opacity: 0.9, loading: loading("電廠", "power plants", "発電所"),
  }),
  D("inPowerGrid", "power_grid", "power-grid", {
    srcMinzoom: 2, srcMaxzoom: 12, color: ORANGE, count: 62_792,
    parts: [
      line("in-power-grid-lines-line", "lines", 3, raw("kind"), {
        lineWidth: { "765kv": [1.6, 3], "400kv": [1.2, 2.4], "220kv": [0.9, 2], "110_132kv": [0.7, 1.6], under_110kv: [0.6, 1.3], unknown: [0.6, 1.3] },
        lowZoomLine: { zoom: 4, width: 0.5, opacity: 0.75 },
      }),
      point("in-power-grid-substations-circle", "substations", 6, raw("kind"), { small: true, lowZoomPoint: { zoom: [6, 10], radius: 0.6, opacity: 0.8, stroke: 0 } }),
    ],
    cats: VOLT_CATS,
    title: { props: ["name"], fallback: l3("輸電線或變電所", "Power line or substation", "送電線・変電所") },
    fields: [
      NUM("voltage_kv", "電壓", "Voltage", "電圧", { digits: 2, unit: "kV" }),
      TXT("line_type", "線路型式", "Line type", "線路の形式", { map: { line: l3("架空線", "Overhead line", "架空線"), cable: l3("電纜", "Cable", "ケーブル") } }),
      OP, ...PLACE, OSM_ID,
    ],
    legendNotes: [l3("輸電線 45,613 段；變電所 17,179 處（圓點，放大後顯示）。鐵塔與電桿不含", "45,613 line segments and 17,179 substations (dots, shown when zoomed in). Towers and poles are not included", "送電線 45,613 区間、変電所 17,179（点、拡大すると表示）。鉄塔・電柱は含まない"), OSM_LINE_NOTE],
    popupNotes: [], ...OSM, opacity: 0.9, loading: loading("電網", "power grid", "送電網"),
  }),
  D("inFuelStations", "fuel_stations", "fuel-stations", {
    srcMinzoom: 2, srcMaxzoom: 12, color: ORANGE, count: 19_632,
    parts: [point("in-fuel-stations-circle", "stations", 2, raw("kind"), { small: true, lowZoomPoint: { zoom: [5, 10], radius: 0.45, opacity: 0.8, stroke: 0 } })],
    cats: FUEL_CATS,
    title: { props: ["name"], fallback: l3("加油站", "Fuel station", "ガソリンスタンド") },
    fields: [
      mapped("kind", "品牌", "Brand", "ブランド", Object.fromEntries(FUEL_CATS.map((c) => [c.id, c.label]))),
      TXT("brand_raw", "招牌原文", "Brand as tagged", "登録上の表記"),
      ...PLACE, OSM_ID,
    ],
    legendNotes: [l3("加油站 19,632 處，其中 7,326 處沒有標示品牌", "19,632 fuel stations, of which 7,326 have no brand tag", "ガソリンスタンド 19,632、うち 7,326 はブランドの記載なし"), OSM_NOTE],
    popupNotes: [], ...OSM, loading: loading("加油站", "fuel stations", "ガソリンスタンド"),
  }),
  D("inOilGas", "oil_gas", "oil-gas", {
    srcMinzoom: 2, srcMaxzoom: 12, color: ORANGE, count: 619,
    parts: [
      line("in-oil-gas-pipelines-line", "pipelines", 3, raw("content"), { lineWidth: { gas: [1.4, 2.6], oil: [1.4, 2.6] } }),
      point("in-oil-gas-facilities-circle", "facilities", 2, raw("kind"), { lowZoomPoint: { zoom: [4, 8], radius: 0.8, opacity: 0.9, stroke: 0.3 } }),
    ],
    cats: OIL_CATS,
    title: { props: ["name"], fallback: l3("油氣管線或設施", "Oil or gas asset", "石油・ガス施設") },
    fields: [
      mapped("kind", "類型", "Type", "種別", {
        pipeline: l3("油氣管線", "Pipeline", "パイプライン"), storage_tank: l3("油氣儲槽", "Storage tank", "貯蔵タンク"), well: l3("油氣井", "Well", "坑井"),
        refinery: l3("煉油廠用地", "Refinery site", "製油所用地"), oil_gas_site: l3("油氣工業用地", "Oil and gas site", "石油・ガス施設用地"),
      }),
      mapped("content", "內容物", "Contents", "内容物", CONTENT),
      OP, STATE, OSM_ID,
    ],
    legendNotes: [l3("資料稀疏：管線 124 段、設施 495 處，遠少於實際數量", "Sparse data: 124 pipeline segments and 495 facilities, far fewer than actually exist", "データはまばら：パイプライン 124 区間、施設 495 で、実際より大幅に少ない"), OSM_LINE_NOTE],
    popupNotes: [], ...OSM, opacity: 0.95, loading: loading("油氣設施", "oil and gas", "石油・ガス施設"),
  }),
];

/** 類別多選選項（zh 標籤；layerParamsSpec 用）。 */
export const inCatOptions = (spec: PhLayerSpec<string>): { value: string; label: string }[] =>
  [...spec.cats.map((c) => l3Option(c.id, c.label)), ...(spec.otherLabel ? [l3Option(PH_CAT_OTHER_ID, spec.otherLabel)] : [])];
export const IN_SPEC_BY_KEY: Readonly<Record<InDataKey, InLayerSpec>> = Object.fromEntries(IN_DATA_SPECS.map((s) => [s.key, s])) as Record<InDataKey, InLayerSpec>;

// ═════════════════════════ 圖層來源表（「說明・來源」） ═════════════════════════

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
export const IN_SOURCE_INFO: Record<string, LayerSourceInfo> = Object.fromEntries(IN_DATA_SPECS.map((sp) => [sp.key, {
  org: st(sp.sourceOrg), license: st(sp.license), url: sp.sourceUrl, asOf: sp.fetchedAt, from: "popup",
}]));
