/**
 * 寮國第 0–7 波向量圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`）。
 * 分母 148 郡（COD-AB 2019 版）。陸界照 COD-AB 原樣，不代表任何立場；內陸國，不做海域與主張線。
 * 資料、處理、授權見 taipei-gis-analytics `pipelines/base_map/la` 與各 `_manifest.json`；筆數照 2026-12-26 的 manifest。
 * 類別色取共用類別色盤 C-5，中性灰＝其他、未知。缺值顯示「無資料」，不畫成 0；沒有資料的郡是「未涵蓋」。
 * 不 import mapStyleScale：本檔經 layerManifest 進 vite.config 的載入鏈。
 */
import { l3Option, PH_CAT_OTHER_ID } from "../../data/intlLayerShared";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhPart } from "../../data/intlLayerShared";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import type { LaDataKey } from "./keys";

export type LaLayerSpec = PhLayerSpec<LaDataKey>;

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
const loading = (zh: string, en: string, ja: string) => l3(`寮國${zh}載入中`, `Loading Laos ${en}`, `ラオスの${ja}を読み込み中`);
/** 密集點：拉遠縮小、去描邊。 */
const dots = (radius: number): Partial<PhPart> => ({ small: true, lowZoomPoint: { zoom: [6, 11], radius, opacity: 0.95, stroke: 0 } });

const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";
/** 序列色（暗底越亮越多）。 */
const SEQ5 = ["#3b0f70", "#8c2981", "#de4968", "#fe9f6d", "#fcfdbf"] as const;

export const LA_FETCHED_AT = "2026-12-26";

const ODBL = l3("© OpenStreetMap contributors，ODbL 1.0（相同方式分享）", "© OpenStreetMap contributors, ODbL 1.0 (share-alike)", "© OpenStreetMap contributors、ODbL 1.0（継承）");
const CCBY4 = l3("CC BY 4.0（須標出處）", "CC BY 4.0 (attribution required)", "CC BY 4.0（出典表示必須）");
const CCBYIGO = l3("CC BY-IGO（須標出處）", "CC BY-IGO (attribution required)", "CC BY-IGO（出典表示必須）");
const CCBYSA = l3("CC BY-SA 4.0（相同方式分享）", "CC BY-SA 4.0 (share-alike)", "CC BY-SA 4.0（継承）");
const PD = l3("公有領域", "Public domain", "パブリックドメイン");
const UNSTATED = l3("授權未明示", "Licence not stated", "ライセンスの明示なし");

const OSM_ORG = l3("© OpenStreetMap contributors（Geofabrik 寮國圖資，2026-12-25 快照）", "© OpenStreetMap contributors (Geofabrik Laos extract, 2026-12-25)", "© OpenStreetMap contributors（Geofabrik ラオス抽出、2026-12-25 時点）");
const OSM_URL = "https://download.geofabrik.de/asia/laos.html";
const OSM_NOTE = l3("資料取自 OpenStreetMap，用來補官方缺口；沒有畫出來不代表沒有設施", "Data from OpenStreetMap, used to fill gaps in official sources; a missing feature does not mean there is no facility", "データは OpenStreetMap 由来で、公式データの不足を補うもの。描かれていないことは施設がないことを意味しない");
const OSM = { sourceOrg: OSM_ORG, sourceUrl: OSM_URL, license: ODBL };
const ODC_ORG = "Open Development Laos (Open Development Mekong)";
const CDE_ORG = "Lao Statistics Bureau／CDE University of Bern (Lao DECIDE info)";
const CDE_URL = "https://gis.cde.unibe.ch/gis/rest/services/Decide";

const NUM = (prop: string, zh: string, en: string, ja: string, o: Partial<PhField> = {}): PhField => ({ prop, label: l3(zh, en, ja), kind: "num", showMissing: true, ...o });
const TXT = (prop: string, zh: string, en: string, ja: string, o: Partial<PhField> = {}): PhField => ({ prop, label: l3(zh, en, ja), ...o });
const PCT = (prop: string, zh: string, en: string, ja: string): PhField => NUM(prop, zh, en, ja, { digits: 1, unit: "%" });
const PLACE: readonly PhField[] = [TXT("dt_name", "郡（2019 版）", "District (2019)", "郡（2019 年版）"), TXT("pv_name", "省", "Province", "県（クウェーン）")];
const YMD: Partial<PhField> = { format: (v) => v.replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3") };
const NAME_EN: PhField = TXT("name_en", "英文名", "Name in English", "英語名", { unlessSameAs: "name" });
/** 值對照三語；沒列到的值顯示「其他」，不直接露出來源代碼。 */
const mapped = (prop: string, zh: string, en: string, ja: string, m: Readonly<Record<string, L3>>): PhField => ({
  prop, label: l3(zh, en, ja), showMissing: true,
  format: (v, locale) => {
    const t = m[v] ?? l3("其他", "Other", "その他");
    return locale === "en" ? t.en : locale === "ja" ? t.ja : t.zh;
  },
});
/** 路面標籤對照；沒列到的少數值照原文顯示。 */
const SURFACE_NAMES: Readonly<Record<string, L3>> = {
  unpaved: l3("未鋪面", "Unpaved", "未舗装"), paved: l3("有鋪面", "Paved", "舗装"), asphalt: l3("瀝青", "Asphalt", "アスファルト"),
  concrete: l3("混凝土", "Concrete", "コンクリート"), dirt: l3("泥土", "Dirt", "土"), earth: l3("泥土", "Earth", "土"), ground: l3("原始地面", "Ground", "地面"),
  gravel: l3("碎石", "Gravel", "砂利"), fine_gravel: l3("細碎石", "Fine gravel", "細かい砂利"), compacted: l3("夯實土石", "Compacted", "締め固め"),
  sand: l3("沙", "Sand", "砂"), "dirt/sand": l3("泥土與沙", "Dirt and sand", "土と砂"), wood: l3("木板", "Wood", "木"), metal: l3("金屬", "Metal", "金属"),
  paving_stones: l3("鋪石", "Paving stones", "敷石"), grass: l3("草地", "Grass", "草"), mud: l3("泥濘", "Mud", "泥"),
};
const SURFACE: PhField = TXT("surface", "路面", "Surface", "路面", {
  format: (v, locale) => {
    const t = SURFACE_NAMES[v];
    return !t ? v : locale === "en" ? t.en : locale === "ja" ? t.ja : t.zh;
  },
});
type Row = readonly [value: string, zh: string, en: string, ja: string];
const rowMap = (rows: readonly Row[]) => Object.fromEntries(rows.map(([v, zh, en, ja]) => [v, l3(zh, en, ja)]));

const D = (key: LaDataKey, ds: string, o: Omit<LaLayerSpec, "key" | "file" | "sourceId" | "fetchedAt">): LaLayerSpec => ({
  key, file: `la_${ds}.pmtiles`, sourceId: `la-${ds.replace(/_/g, "-")}`, fetchedAt: LA_FETCHED_AT, ...o,
});

/** 序列分級面的類別（b0…b4＋無資料）。 */
const bandCats = (labels: readonly (readonly [string, string, string])[], colors: readonly string[] = SEQ5): readonly PhCat[] => [
  ...labels.map(([zh, en, ja], i) => idc(`b${i}`, colors[i]!, zh, en, ja)),
  idc("nodata", GREY, "無資料", "No data", "データなし"),
];
const BAND_IDS = ["b0", "b1", "b2", "b3", "b4"] as const;
const ranges = (a: string, b: string, c: string, d: string, e: string) => [a, b, c, d, e].map((t) => [t, t, t] as const);

// ═════════════════════════ 類別定義 ═════════════════════════

const ADMIN_CATS: readonly PhCat[] = [
  idc("country", "#e2e8f0", "國界", "National boundary", "国境", { parts: ["la-admin-country-line"] }),
  idc("province", "#cbd5e1", "省界（18）", "Province boundary (18)", "県境（18）", { parts: ["la-admin-province-line", "la-admin-province-fill"] }),
  idc("district", "#64748b", "郡界（148，2019 版）", "District boundary (148, 2019)", "郡境（148、2019 年版）", { parts: ["la-admin-district-line", "la-admin-district-fill"] }),
];
const BUILDING_CATS: readonly PhCat[] = [
  ...bandCats(ranges("1–4", "5–19", "20–99", "100–499", "≥500")),
  idc("building", ORANGE, "建物輪廓（放大後顯示）", "Building footprint (when zoomed in)", "建物の外形（拡大すると表示）", { parts: ["la-buildings-fill"] }),
];
const CENSUS_CATS = bandCats(ranges("<50%", "50–74%", "75–89%", "90–97%", "≥98%"));
const POP_CATS = bandCats(ranges("<20", "20–29", "30–49", "50–299", "≥300"));
const POVERTY_CATS = bandCats(ranges("<15%", "15–24%", "25–34%", "35–44%", "≥45%"), [SEQ5[0], SEQ5[1], SEQ5[2], SEQ5[3], SEQ5[4]]);
const FLOOD_CATS = bandCats(ranges("<500", "500–1,499", "1,500–3,999", "4,000–7,999", "≥8,000"), ["#0c2c84", "#225ea8", "#1d91c0", "#41b6c4", "#c7e9b4"]);
const SPECIES_CATS = bandCats(ranges("1–4", "5–19", "20–99", "100–999", "≥1,000"));
const LIVESTOCK_CATS = bandCats(ranges("<25", "25–79", "80–199", "200–499", "≥500"));
const COVID_CATS: readonly PhCat[] = [
  idc("b0", GREY, "0 例", "0 cases", "0 件", { radius: 4 }),
  idc("b1", "#fde047", "1–9 例", "1–9 cases", "1–9 件", { radius: 5 }),
  idc("b2", AMBER, "10–99 例", "10–99 cases", "10–99 件", { radius: 8 }),
  idc("b3", ORANGE, "100–499 例", "100–499 cases", "100–499 件", { radius: 12 }),
  idc("b4", MAGENTA, "500 例以上", "500 cases and above", "500 件以上", { radius: 16 }),
  idc("nodata", "#475569", "無資料", "No data", "データなし", { radius: 4 }),
];
const AIRPORT_CATS: readonly PhCat[] = [
  cat("large", ["large_airport"], ORANGE, "大型機場", "Large airport", "大型空港", { radius: 8 }),
  cat("medium", ["medium_airport"], AMBER, "中型機場", "Medium airport", "中型空港", { radius: 6 }),
  cat("small", ["small_airport"], CYAN, "小型機場／跑道", "Small airport or airstrip", "小型空港・滑走路", { radius: 3.5 }),
  cat("balloon", ["balloonport"], VIOLET, "熱氣球起降場", "Balloon launch site", "熱気球の離着陸場", { radius: 3.5 }),
];
const ROAD_CATS: readonly PhCat[] = [
  cat("motorway", ["motorway", "motorway_link"], ORANGE, "高速公路", "Motorway", "高速道路"),
  cat("trunk", ["trunk", "trunk_link"], AMBER, "國道級幹道", "Trunk road", "幹線国道"),
  cat("primary", ["primary", "primary_link"], "#fde047", "主要道路", "Primary road", "主要道路"),
  cat("secondary", ["secondary", "secondary_link"], CYAN, "次要道路", "Secondary road", "準主要道路"),
  cat("tertiary", ["tertiary", "tertiary_link"], TEAL, "地方幹道", "Tertiary road", "地方幹線道路"),
];
const STATION_CATS: readonly PhCat[] = [
  cat("rail", ["station"], BLUE, "鐵路車站", "Railway station", "鉄道駅", { radius: 6 }),
  cat("bus_station", ["amenity=bus_station"], ORANGE, "客運總站", "Bus station", "バスターミナル", { radius: 4.5 }),
  cat("ferry", ["ferry"], TEAL, "渡輪碼頭", "Ferry terminal", "フェリー乗り場", { radius: 3.5 }),
  cat("bus_stop", ["highway=bus_stop"], CYAN, "公車站牌", "Bus stop", "バス停", { radius: 2.5 }),
];
const BRIDGE_CATS: readonly PhCat[] = [
  idc("bridge", CYAN, "橋梁", "Bridge", "橋梁"),
  idc("tunnel", ORANGE, "隧道", "Tunnel", "トンネル"),
];
const RAIL_CATS: readonly PhCat[] = [
  idc("rail", BLUE, "鐵路", "Railway", "鉄道"),
  idc("abandoned", GREY, "廢棄鐵路", "Abandoned railway", "廃線"),
];
const POWER_CATS: readonly PhCat[] = [
  cat("l500", ["500000"], MAGENTA, "500 kV 線路", "500 kV line", "500 kV 送電線", { parts: ["la-power-lines-line"] }),
  cat("l230", ["230000", "220000"], ORANGE, "220–230 kV 線路", "220–230 kV line", "220–230 kV 送電線", { parts: ["la-power-lines-line"] }),
  cat("l115", ["115000", "110000"], AMBER, "110–115 kV 線路", "110–115 kV line", "110–115 kV 送電線", { parts: ["la-power-lines-line"] }),
  cat("lother", ["22000", ""], GREY, "22 kV 或電壓未標示線路", "22 kV or untagged line", "22 kV・電圧記載なしの線", { parts: ["la-power-lines-line"] }),
  idc("substation", VIOLET, "變電所", "Substation", "変電所", { radius: 3, parts: ["la-power-substations-circle"] }),
  cat("hydro", ["hydro"], BLUE, "水力電廠", "Hydro plant", "水力発電所", { radius: 5.5, parts: ["la-power-plants-circle"] }),
  cat("solar", ["solar"], "#fde047", "太陽能電廠", "Solar plant", "太陽光発電所", { radius: 5.5, parts: ["la-power-plants-circle"] }),
  cat("coal", ["coal"], "#e2e8f0", "燃煤電廠", "Coal plant", "石炭火力発電所", { radius: 7, parts: ["la-power-plants-circle"] }),
  cat("wind", ["wind"], CYAN, "風力機組", "Wind turbine", "風力発電機", { radius: 2.5, parts: ["la-power-generators-circle"] }),
  idc("charging", GREEN, "充電站", "Charging station", "充電スタンド", { radius: 3.5, parts: ["la-power-charging-circle"] }),
];
const GPPD_CATS: readonly PhCat[] = [
  cat("hydro", ["Hydro"], BLUE, "水力", "Hydro", "水力"),
  cat("coal", ["Coal"], AMBER, "燃煤", "Coal", "石炭"),
];
const GRID_CATS: readonly PhCat[] = [
  cat("existing", ["Existing"], AMBER, "既有線路", "Existing line", "既設線"),
  cat("planned", ["Planned"], VIOLET, "規劃中線路（2005 年當時，虛線）", "Planned line (as of 2005, dashed)", "計画線（2005 年時点、破線）"),
];
const PROTECTED_CATS: readonly PhCat[] = [
  cat("npa", ["National Protected Area"], GREEN, "國家保護區", "National Protected Area", "国立保護区"),
  cat("protection", ["National Protection Forest"], CYAN, "國家保安林", "National Protection Forest", "国家保全林"),
  cat("production", ["National Production Forest"], AMBER, "國家生產林", "National Production Forest", "国家生産林"),
];
const FOREST_CATS: readonly PhCat[] = [
  idc("conservation", GREEN, "保育林", "Conservation forest", "保護林"),
  idc("protection", CYAN, "保安林", "Protection forest", "保全林"),
  idc("production", AMBER, "生產林", "Production forest", "生産林"),
];
const TRACK_CATS: readonly PhCat[] = [
  idc("track", AMBER, "農路、林道", "Farm or forest track", "農道・林道"),
  idc("path", TEAL, "步道、小徑", "Path or trail", "歩道・小道"),
];
const SOIL_CATS: readonly PhCat[] = [
  idc("2", "#fc8d59", "pH 4.5–5.0", "pH 4.5–5.0", "pH 4.5–5.0"),
  idc("3", "#fdcc8a", "pH 5.0–5.5", "pH 5.0–5.5", "pH 5.0–5.5"),
  idc("4", "#ffffbf", "pH 5.5–6.0", "pH 5.5–6.0", "pH 5.5–6.0"),
  idc("5", "#a6d96a", "pH 6.0–6.5", "pH 6.0–6.5", "pH 6.0–6.5"),
  idc("99", "#bdbdbd", "無模型值（都市、水域等）", "No model value (urban, water)", "モデル値なし（市街地・水域など）"),
];
const DAM_CATS: readonly PhCat[] = [
  idc("dam", ORANGE, "水壩", "Dam", "ダム", { radius: 5, parts: ["la-dams-circle"] }),
  idc("reservoir", BLUE, "水庫水面", "Reservoir", "貯水池", { parts: ["la-dams-reservoir-fill", "la-dams-reservoir-line"] }),
];
const WATER_CATS: readonly PhCat[] = [
  idc("river", BLUE, "河流", "River", "河川", { parts: ["la-waterways-line"] }),
  idc("canal", AMBER, "渠道（放大後顯示）", "Canal (when zoomed in)", "水路（拡大すると表示）", { parts: ["la-waterways-line"] }),
  idc("stream", CYAN, "溪流（放大後顯示）", "Stream (when zoomed in)", "小川（拡大すると表示）", { parts: ["la-waterways-line"] }),
  idc("water", "#1d4ed8", "湖泊、水庫、池塘等水面", "Lakes, reservoirs, ponds and other water", "湖・貯水池・池などの水面", { parts: ["la-waterways-water-fill"] }),
];
const QUAKE_CATS: readonly PhCat[] = [
  idc("b0", "#fde047", "規模 4.0–4.4", "M 4.0–4.4", "M4.0–4.4", { radius: 4 }),
  idc("b1", AMBER, "規模 4.5–4.9", "M 4.5–4.9", "M4.5–4.9", { radius: 6 }),
  idc("b2", ORANGE, "規模 5.0–5.9", "M 5.0–5.9", "M5.0–5.9", { radius: 9 }),
  idc("b3", MAGENTA, "規模 6.0 以上", "M 6.0 and above", "M6.0 以上", { radius: 13 }),
];
const HEALTH_ROWS: readonly Row[] = [
  ["amenity=hospital", "醫院", "Hospital", "病院"], ["healthcare=hospital", "醫院", "Hospital", "病院"],
  ["amenity=clinic", "診所", "Clinic", "診療所"], ["amenity=doctors", "診所", "Clinic", "診療所"], ["healthcare=doctor", "診所", "Clinic", "診療所"],
  ["amenity=pharmacy", "藥局", "Pharmacy", "薬局"], ["amenity=dentist", "牙醫", "Dentist", "歯科"],
];
const HEALTH_CATS: readonly PhCat[] = [
  cat("hospital", ["amenity=hospital", "healthcare=hospital"], ORANGE, "醫院", "Hospital", "病院"),
  cat("clinic", ["amenity=clinic", "amenity=doctors", "healthcare=doctor"], AMBER, "診所", "Clinic", "診療所"),
  cat("pharmacy", ["amenity=pharmacy"], GREEN, "藥局", "Pharmacy", "薬局"),
  cat("dentist", ["amenity=dentist"], CYAN, "牙醫", "Dentist", "歯科"),
];
const CULTURE_ROWS: readonly Row[] = [
  ["tourism=museum", "博物館", "Museum", "博物館"], ["tourism=gallery", "藝廊", "Gallery", "ギャラリー"], ["amenity=library", "圖書館", "Library", "図書館"],
  ["amenity=community_centre", "社區中心", "Community centre", "コミュニティセンター"], ["amenity=theatre", "劇院", "Theatre", "劇場"], ["amenity=cinema", "電影院", "Cinema", "映画館"], ["amenity=arts_centre", "藝文中心", "Arts centre", "アートセンター"],
];
const CULTURE_CATS: readonly PhCat[] = [
  cat("museum", ["tourism=museum", "tourism=gallery"], AMBER, "博物館、藝廊", "Museum or gallery", "博物館・ギャラリー"),
  cat("library", ["amenity=library"], BLUE, "圖書館", "Library", "図書館"),
  cat("community", ["amenity=community_centre"], GREEN, "社區中心", "Community centre", "コミュニティセンター"),
  cat("performing", ["amenity=theatre", "amenity=cinema", "amenity=arts_centre"], MAGENTA, "劇院、電影院、藝文中心", "Theatre, cinema or arts centre", "劇場・映画館・アートセンター"),
];
const SCHOOL_CATS: readonly PhCat[] = [
  cat("pre", ["Pre-primary"], AMBER, "學前", "Pre-primary", "就学前"),
  cat("primary", ["Primary"], BLUE, "小學", "Primary", "小学校"),
  cat("secondary", ["Secondary"], MAGENTA, "中學", "Secondary", "中学・高校"),
  cat("unknown", [""], GREY, "級別未標示", "Level not stated", "区分の記載なし"),
];
const FINANCE_ROWS: readonly Row[] = [
  ["amenity=bank", "銀行", "Bank", "銀行"], ["amenity=atm", "ATM", "ATM", "ATM"],
  ["amenity=bureau_de_change", "換匯所", "Currency exchange", "両替所"], ["amenity=money_transfer", "匯款服務", "Money transfer", "送金サービス"],
];
const FINANCE_CATS: readonly PhCat[] = [
  cat("bank", ["amenity=bank"], BLUE, "銀行", "Bank", "銀行"),
  cat("atm", ["amenity=atm"], GREEN, "ATM", "ATM", "ATM"),
  cat("exchange", ["amenity=bureau_de_change", "amenity=money_transfer"], AMBER, "換匯與匯款", "Exchange and transfer", "両替・送金"),
];
const RELIGION_CATS: readonly PhCat[] = [
  cat("buddhist", ["buddhist"], AMBER, "佛教", "Buddhist", "仏教"),
  cat("christian", ["christian"], BLUE, "基督宗教", "Christian", "キリスト教"),
  cat("other", ["taoist", "muslim", "chinese_folk", "hindu"], MAGENTA, "其他宗教", "Other religions", "その他の宗教"),
  cat("unknown", [""], GREY, "宗教未標示", "Religion not tagged", "宗教の記載なし"),
];
const NATURE_ROWS: readonly Row[] = [
  ["tourism=viewpoint", "觀景點", "Viewpoint", "展望地"], ["waterway=waterfall", "瀑布", "Waterfall", "滝"], ["natural=waterfalls", "瀑布", "Waterfall", "滝"],
  ["natural=cave_entrance", "洞穴入口", "Cave entrance", "洞窟の入口"], ["tourism=attraction", "景點", "Attraction", "観光名所"],
  ["natural=beach", "河灘", "Beach", "浜"], ["natural=hot_spring", "溫泉", "Hot spring", "温泉"],
];
const NATURE_CATS: readonly PhCat[] = [
  cat("waterfall", ["waterway=waterfall", "natural=waterfalls"], CYAN, "瀑布", "Waterfall", "滝"),
  cat("cave", ["natural=cave_entrance"], VIOLET, "洞穴入口", "Cave entrance", "洞窟の入口"),
  cat("viewpoint", ["tourism=viewpoint"], AMBER, "觀景點", "Viewpoint", "展望地"),
  cat("attraction", ["tourism=attraction"], MAGENTA, "景點", "Attraction", "観光名所"),
  cat("other", ["natural=beach", "natural=hot_spring", "natural=water", "natural=spring", "natural=peak", "natural=bare_rock"], TEAL, "河灘、溫泉等", "Beach, hot spring and others", "浜・温泉など"),
];
const STAY_ROWS: readonly Row[] = [
  ["amenity=restaurant", "餐廳", "Restaurant", "レストラン"], ["amenity=cafe", "咖啡店", "Café", "カフェ"], ["amenity=fast_food", "速食店", "Fast food", "ファストフード"], ["amenity=bar", "酒吧", "Bar", "バー"],
  ["tourism=hotel", "旅館", "Hotel", "ホテル"], ["tourism=motel", "汽車旅館", "Motel", "モーテル"], ["tourism=guest_house", "民宿", "Guest house", "ゲストハウス"], ["tourism=hostel", "青年旅舍", "Hostel", "ホステル"], ["tourism=apartment", "公寓式住宿", "Apartment", "アパートメント"],
];
const STAY_CATS: readonly PhCat[] = [
  cat("restaurant", ["amenity=restaurant", "amenity=fast_food"], ORANGE, "餐廳、速食", "Restaurant or fast food", "飲食店"),
  cat("cafe", ["amenity=cafe", "amenity=bar"], AMBER, "咖啡店、酒吧", "Café or bar", "カフェ・バー"),
  cat("hotel", ["tourism=hotel", "tourism=motel"], BLUE, "旅館", "Hotel or motel", "ホテル"),
  cat("guest", ["tourism=guest_house", "tourism=hostel", "tourism=apartment"], CYAN, "民宿、青年旅舍", "Guest house or hostel", "ゲストハウス・ホステル"),
];
const EMISSION_ROWS: readonly Row[] = [
  ["manufacturing", "製造業", "Manufacturing", "製造業"], ["transportation", "運輸（機場）", "Transport (airports)", "運輸（空港）"],
  ["mineral-extraction", "礦業", "Mining", "鉱業"], ["power", "發電", "Power", "発電"],
];
const EMISSION_CATS: readonly PhCat[] = [
  idc("manufacturing", ORANGE, "製造業", "Manufacturing", "製造業"),
  idc("transportation", CYAN, "運輸（機場）", "Transport (airports)", "運輸（空港）"),
  idc("mineral-extraction", AMBER, "礦業", "Mining", "鉱業"),
  idc("power", MAGENTA, "發電", "Power", "発電"),
];
const ETHNIC_CATS: readonly PhCat[] = [
  cat("lao", ["Lao"], BLUE, "Lao（寮）", "Lao", "ラオ（Lao）"),
  cat("thai", ["Thai (incl. Thai Nea, Thai Pho)"], CYAN, "Thai（泰系）", "Thai", "タイ系（Thai）"),
  cat("lu", ["Lu"], TEAL, "Lu（傣仂）", "Lu", "ルー（Lu）"),
  cat("khmu", ["Khmu"], AMBER, "Khmu（克木）", "Khmu", "クム（Khmu）"),
  cat("miao", ["Miao"], MAGENTA, "Miao（苗）", "Miao", "ミャオ（Miao）"),
  cat("yao", ["Yao"], VIOLET, "Yao（瑤）", "Yao", "ヤオ（Yao）"),
];
const ETHNO_CATS: readonly PhCat[] = [
  idc("lao_tai", BLUE, "寮－泰語族", "Lao-Tai", "ラオ・タイ系"),
  idc("mon_khmer", AMBER, "孟－高棉語族", "Mon-Khmer", "モン・クメール系"),
  idc("hmong_mien", MAGENTA, "苗－瑤語族", "Hmong-Mien", "ミャオ・ヤオ系"),
  idc("tibeto_chine", GREEN, "漢藏語族", "Sino-Tibetan", "シナ・チベット系"),
];
const WEATHER_CATS: readonly PhCat[] = [
  idc("recent", CYAN, "2025 年仍有回報", "Reporting in 2025", "2025 年も報告あり"),
  idc("old", GREY, "已停用或久未回報", "Closed or long silent", "廃止・長期間報告なし"),
];
const WEATHER_GETTER: PhCatGetter = {
  expr: ["case", [">=", ["to-string", ["coalesce", ["get", "end"], ""]], "20250101"], "recent", "old"],
  js: (p) => (str(p.end) >= "20250101" ? "recent" : "old"),
};
const single = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): readonly PhCat[] => [idc(id, color, zh, en, ja, extra)];

/** OSM 點位層。 */
const osmPoints = (key: LaDataKey, ds: string, layer: string, count: number, color: string, getter: PhCatGetter, cats: readonly PhCat[], title: L3, note: L3, ld: L3, extra: Partial<PhPart> = {}, fields: readonly PhField[] = []) =>
  D(key, ds, {
    srcMinzoom: 4, srcMaxzoom: 14, color, count,
    parts: [point(`la-${ds.replace(/_osm$/, "").replace(/_/g, "-")}-circle`, layer, 2, getter, extra)],
    cats, title: { props: ["name", "name_en"], fallback: title },
    fields: [NAME_EN, ...fields, ...PLACE], legendNotes: [note, OSM_NOTE], popupNotes: [], ...OSM, loading: ld,
  });

/** 郡／村分級面。 */
const DISTRICT_COUNT = 148;

export const LA_DATA_SPECS: readonly LaLayerSpec[] = [
  // ───────── 底圖 ─────────
  D("laAdminBoundaries", "admin_boundaries", {
    srcMinzoom: 2, srcMaxzoom: 13, color: "#cbd5e1", count: 167,
    parts: [
      line("la-admin-district-line", "district", 4, constGetter("district"), { lineWidth: { district: [0.6, 1.2] } }),
      line("la-admin-province-line", "province", 2, constGetter("province"), { lineWidth: { province: [1.4, 2] } }),
      line("la-admin-country-line", "country", 2, constGetter("country"), { lineWidth: { country: [2, 2.8] } }),
      // 透明面只當點選範圍
      fill("la-admin-province-fill", "province", 2, constGetter("province"), { fillOpacity: 0 }),
      fill("la-admin-district-fill", "district", 4, constGetter("district"), { fillOpacity: 0 }),
    ],
    cats: ADMIN_CATS,
    title: { props: ["dt_name", "pv_name", "country_en"], fallback: l3("行政區", "Administrative area", "行政区域") },
    fields: [
      TXT("dt_name_lo", "郡（寮文）", "District (Lao)", "郡（ラオ語）"), TXT("pv_name_lo", "省（寮文）", "Province (Lao)", "県（ラオ語）"),
      TXT("pv_name", "省", "Province", "県（クウェーン）"), { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      NUM("dt_count", "郡數", "Districts", "郡の数", { showMissing: false }),
    ],
    legendNotes: [l3("郡界是 2019 版（148 郡），官方現行數目未取得", "District boundaries are the 2019 edition (148); the current official number has not been obtained", "郡境は 2019 年版（148 郡）。現行の公式な数は未入手"), l3("界線照來源原樣，不代表任何立場", "Boundaries are shown as in the source and imply no position", "境界は出典のまま表示し、いかなる立場も示さない")],
    popupNotes: [], sourceOrg: "OCHA／Lao PDR COD-AB (NGD 2019, HDX)", sourceUrl: "https://data.humdata.org/dataset/cod-ab-lao", license: CCBYIGO, opacity: 0.9,
    loading: loading("行政區界", "administrative boundaries", "行政区界"),
  }),
  D("laBuildings", "buildings_osm", {
    srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 476_718,
    parts: [
      fill("la-buildings-hex-fill", "density_hex", 2, bandGetter("buildings", [5, 20, 100, 500], BAND_IDS), { maxzoom: 12.5 }),
      fill("la-buildings-fill", "buildings", 11.5, constGetter("building")),
    ],
    cats: BUILDING_CATS, legendTitleNote: l3("每格建物數", "buildings per cell", "マスあたりの建物数"),
    title: { props: [], fallback: l3("建物", "Buildings", "建物") },
    fields: [NUM("buildings", "格內建物數", "Buildings in cell", "マス内の建物数", { showMissing: false }), ...PLACE],
    legendNotes: [l3("拉遠是六角格內的建物數，放大後畫建物輪廓（共 476,718 棟）", "Zoomed out this shows building counts per hexagon; footprints appear when zoomed in (476,718 buildings)", "広域は六角マスごとの建物数、拡大すると建物の外形（476,718 棟）"), l3("描繪進度各地不同，空白不代表沒有建物", "Mapping completeness varies; blank areas do not mean there are no buildings", "整備状況は地域差があり、空白は建物がないことを意味しない")],
    popupNotes: [], ...OSM, opacity: 0.75, loading: loading("建物", "buildings", "建物"),
  }),
  D("laVillages", "villages_odm", {
    srcMinzoom: 4, srcMaxzoom: 14, color: "#e2e8f0", count: 8_464,
    parts: [point("la-villages-circle", "villages", 2, constGetter("village"), dots(0.55))],
    cats: single("village", "#e2e8f0", "村落", "Village", "村", { radius: 3 }),
    title: { props: ["name"], fallback: l3("村落", "Village", "村") },
    fields: PLACE,
    legendNotes: [l3("村中心點共 8,464 處，沒有城鄉分類；來源年份未標", "8,464 village points with no urban/rural class; the source year is not stated", "村の中心点 8,464 件。都市・農村の区分はなく、出典の年次は不明"), l3("授權未明示", "Licence not stated", "ライセンスの明示なし")],
    popupNotes: [], sourceOrg: ODC_ORG, sourceUrl: "https://data.opendevelopmentmekong.net/", license: UNSTATED, opacity: 0.9, loading: loading("村落", "villages", "村"),
  }),
  // ───────── 人口社經 ─────────
  D("laPopulation", "population", {
    srcMinzoom: 4, srcMaxzoom: 12, color: "#de4968", count: DISTRICT_COUNT,
    parts: [fill("la-population-fill", "population", 2, bandGetter("density_per_km2", [20, 30, 50, 300], BAND_IDS))],
    cats: POP_CATS, legendTitleNote: l3("人／km²", "people per km²", "人/km²"),
    title: { props: ["dt_name"], fallback: l3("郡人口", "District population", "郡の人口") },
    fields: [
      NUM("population", "人口（推估）", "Population (estimate)", "人口（推計）"), NUM("density_per_km2", "人口密度", "Density", "人口密度", { digits: 1, unit: l3("人／km²", "people/km²", "人／km²") }),
      PCT("pct_0_14", "0–14 歲比例", "Aged 0–14", "0–14 歳の割合"), PCT("pct_65plus", "65 歲以上比例", "Aged 65+", "65 歳以上の割合"),
      NUM("pop_female", "女性", "Female", "女性"), NUM("pop_male", "男性", "Male", "男性"), { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" }, ...PLACE,
    ],
    legendNotes: [l3("2024 年推估值，不是普查；郡界 2019 版（148 郡）", "2024 estimates, not a census; 2019 district boundaries (148)", "2024 年の推計値で国勢調査ではない。郡境は 2019 年版（148 郡）")],
    popupNotes: [], sourceOrg: "UNFPA／Lao Statistics Bureau (COD-PS 2024)", sourceUrl: "https://data.humdata.org/dataset/cod-ps-lao", license: CCBYIGO, loading: loading("郡人口", "district population", "郡の人口"),
  }),
  D("laVillageCensus", "village_census_2015", {
    srcMinzoom: 4, srcMaxzoom: 13, color: "#de4968", count: 8_485,
    parts: [fill("la-village-census-fill", "census", 2, bandGetter("electricity_hh_pct", [50, 75, 90, 98], BAND_IDS))],
    cats: CENSUS_CATS, legendTitleNote: l3("有電可用的家戶比例", "households with electricity", "電気のある世帯の割合"),
    title: { props: ["name"], fallback: l3("村普查", "Village census", "村の国勢調査") },
    fields: [
      TXT("name_lo", "寮文名", "Name in Lao", "ラオ語名"), NUM("population", "人口（2015）", "Population (2015)", "人口（2015）"),
      PCT("electricity_hh_pct", "有電家戶", "Households with electricity", "電気のある世帯"), PCT("literacy_15_24_pct", "15–24 歲識字率", "Literacy, ages 15–24", "15–24 歳の識字率"),
      PCT("improved_water_excl_mountain_pct", "改良飲水（不含山泉）", "Improved water (excl. mountain springs)", "改良水源（湧水を除く）"), ...PLACE,
    ],
    legendNotes: [
      l3("2015 年普查；村界是另一個版本，不要和其他村級資料相加", "2015 census; its village boundaries differ from other village datasets, so do not add them up", "2015 年国勢調査。村界の版が他の村データと異なるため合算できない"),
      l3("飲水指標不含山泉水源：山區村常為 0%，不代表沒有乾淨水", "The water figure excludes mountain spring sources: 0% in hill villages does not mean there is no clean water", "水の指標は山の湧水を含まない。山間の村で 0% でも清潔な水がないとは限らない"),
      l3("沒有畫出的地方是未涵蓋；授權未明示", "Blank areas are not covered; licence not stated", "描かれていない所は対象外。ライセンスの明示なし"),
    ],
    popupNotes: [], sourceOrg: CDE_ORG, sourceUrl: CDE_URL, license: UNSTATED, opacity: 0.8, loading: loading("村普查", "village census", "村の国勢調査"),
  }),
  D("laEthnicGreg", "ethnic_greg", {
    srcMinzoom: 4, srcMaxzoom: 14, color: MAGENTA, count: 124,
    parts: [fill("la-ethnic-greg-fill", "ethnic", 2, raw("group"))],
    cats: ETHNIC_CATS, otherColor: GREY, otherLabel: l3("其他族群", "Other groups", "その他の民族"),
    title: { props: ["group"], fallback: l3("族群分布", "Ethnic distribution", "民族分布") },
    fields: [TXT("group", "族群（來源名稱）", "Group (source name)", "民族（出典の表記）"), ...PLACE],
    legendNotes: [l3("依 1960 年代民族地圖集數化的概略分布，不是現況", "A rough distribution digitised from a 1960s ethnographic atlas, not the current situation", "1960 年代の民族地図帳を数値化した概略で、現状ではない"), l3("鄰國部分已裁掉；同一地方可能住著多個族群", "Parts outside Laos are clipped; several groups may live in the same place", "国外部分は切り取っている。同じ場所に複数の民族が住むことがある")],
    popupNotes: [], sourceOrg: `GREG／${ODC_ORG}`, sourceUrl: "https://data.opendevelopmentmekong.net/dataset/e04b5dae-c5c9-49a0-b9f9-75591fe01ed6", license: CCBY4, opacity: 0.7, loading: loading("族群分布", "ethnic distribution", "民族分布"),
  }),
  D("laEthnolinguistic", "ethnolinguistic_areas", {
    srcMinzoom: 4, srcMaxzoom: 12, color: BLUE, count: 18_309,
    parts: [
      fill("la-ethno-lao-tai-fill", "lao_tai", 2, constGetter("lao_tai"), { fillOpacity: 0.6 }),
      fill("la-ethno-mon-khmer-fill", "mon_khmer", 2, constGetter("mon_khmer"), { fillOpacity: 0.6 }),
      fill("la-ethno-hmong-mien-fill", "hmong_mien", 2, constGetter("hmong_mien"), { fillOpacity: 0.6 }),
      fill("la-ethno-tibeto-fill", "tibeto_chine", 2, constGetter("tibeto_chine"), { fillOpacity: 0.6 }),
    ],
    cats: ETHNO_CATS,
    title: { props: ["vcne"], fallback: l3("族語居住區", "Ethnolinguistic area", "言語系統別の居住域") },
    fields: [
      TXT("vcnl", "村（寮文）", "Village (Lao)", "村（ラオ語）"), NUM("eth_popula", "該語族人口（2005）", "Population of this family (2005)", "この語系の人口（2005）"),
      TXT("dcne", "郡（來源名稱）", "District (source name)", "郡（出典の表記）"), TXT("pcne", "省（來源名稱）", "Province (source name)", "県（出典の表記）"),
    ],
    legendNotes: [
      l3("以 2005 年普查的村為單位，四個語族分開上色，同一村可能重疊", "Village areas from the 2005 census, coloured by four language families; one village may overlap several", "2005 年国勢調査の村単位。4 語系で色分けし、同じ村で重なることがある"),
      l3("原樣呈現，邊緣略超出國界", "Shown unmodified; edges extend slightly beyond the national boundary", "原データのまま表示。縁は国境をわずかに超える"),
    ],
    popupNotes: [], sourceOrg: ODC_ORG, sourceUrl: "https://data.opendevelopmentmekong.net/dataset/7dea0ab0-f746-4ec1-9ada-cbeb7947265a",
    license: l3("CC BY-ND 4.0（不可改作）", "CC BY-ND 4.0 (no derivatives)", "CC BY-ND 4.0（改変禁止）"), opacity: 0.8, loading: loading("族語居住區", "ethnolinguistic areas", "言語系統別の居住域"),
  }),
  D("laPoverty", "poverty_district", {
    srcMinzoom: 4, srcMaxzoom: 14, color: "#de4968", count: DISTRICT_COUNT,
    parts: [fill("la-poverty-fill", "poverty", 2, bandGetter("poverty_headcount_pct", [15, 25, 35, 45], BAND_IDS))],
    cats: POVERTY_CATS, legendTitleNote: l3("貧窮人口比率", "share of people who are poor", "貧困人口の割合"),
    title: { props: ["dt_name"], fallback: l3("郡貧窮指標", "District poverty", "郡の貧困指標") },
    fields: [
      PCT("poverty_headcount_pct", "貧窮人口比率", "Poor population", "貧困人口の割合"), PCT("poverty_gap", "貧窮缺口", "Poverty gap", "貧困ギャップ"), PCT("poverty_severity", "貧窮嚴重度", "Poverty severity", "貧困の深刻度"),
      NUM("population_2015", "人口（2015）", "Population (2015)", "人口（2015）"), PCT("urban_pct", "都市人口比例", "Urban share", "都市人口の割合"),
      PCT("electricity_pct", "有電比例", "With electricity", "電気の普及率"), PCT("improved_water_pct", "改良飲水比例", "Improved water", "改良水源の割合"),
      PCT("improved_sanitation_pct", "改良衛生設施比例", "Improved sanitation", "改良衛生施設の割合"), PCT("phone_pct", "有電話比例", "With a phone", "電話の普及率"), ...PLACE,
    ],
    legendNotes: [l3("2015 年舊值，不是現況；郡界為 2019 版", "2015 values, not current; 2019 district boundaries", "2015 年の古い値で現状ではない。郡境は 2019 年版")],
    popupNotes: [], sourceOrg: `Lao Statistics Bureau 2015／${ODC_ORG}`, sourceUrl: "https://data.opendevelopmentmekong.net/dataset/0073f53b-4852-4463-ba8d-32bdef6f5476", license: CCBY4, loading: loading("貧窮指標", "poverty indicators", "貧困指標"),
  }),
  // ───────── 交通 ─────────
  D("laAirports", "airports", {
    srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 24,
    parts: [point("la-airports-circle", "airports", 2, raw("type"))],
    cats: AIRPORT_CATS,
    title: { props: ["name"], fallback: l3("機場", "Airport", "空港") },
    fields: [
      TXT("iata", "IATA 代碼", "IATA code", "IATA コード", { kind: "code", showMissing: true }), TXT("icao", "ICAO 代碼", "ICAO code", "ICAO コード", { kind: "code" }),
      NUM("elevation_ft", "海拔", "Elevation", "標高", { unit: l3("英尺", "ft", "フィート") }),
      mapped("scheduled", "定期航班", "Scheduled flights", "定期便", { yes: l3("有", "Yes", "あり"), no: l3("無", "No", "なし") }), ...PLACE,
    ],
    legendNotes: [l3("共 24 處，已關閉的不列", "24 sites; closed ones are not listed", "24 か所。閉鎖されたものは含まない")],
    popupNotes: [], sourceOrg: "OurAirports", sourceUrl: "https://ourairports.com/countries/LA/", license: PD, loading: loading("機場", "airports", "空港"),
  }),
  D("laRoads", "roads_osm", {
    srcMinzoom: 4, srcMaxzoom: 13, color: AMBER, count: 69_133,
    parts: [line("la-roads-line", "roads", 2, raw("highway"), {
      lineWidth: { motorway: [2.2, 3.4], motorway_link: [1.4, 2.4], trunk: [1.8, 3], trunk_link: [1.2, 2], primary: [1.5, 2.6], primary_link: [1, 1.8], secondary: [1.2, 2.2], secondary_link: [0.9, 1.6], tertiary: [0.9, 1.8], tertiary_link: [0.8, 1.4], residential: [0.6, 1], unclassified: [0.6, 1.2], living_street: [0.6, 1] },
      lowZoomLine: { zoom: 6, width: 1, opacity: 1 },
    })],
    cats: ROAD_CATS, otherColor: "#64748b", otherLabel: l3("一般道路與巷道（放大後顯示）", "Local roads and lanes (when zoomed in)", "一般道路・路地（拡大すると表示）"),
    title: { props: ["name", "name_en", "ref"], fallback: l3("道路", "Road", "道路") },
    fields: [
      mapped("highway", "道路等級", "Road class", "道路区分", rowMap([
        ["motorway", "高速公路", "Motorway", "高速道路"], ["motorway_link", "高速公路匝道", "Motorway link", "高速道路の連絡路"], ["trunk", "國道級幹道", "Trunk road", "幹線国道"], ["trunk_link", "幹道匝道", "Trunk link", "幹線の連絡路"],
        ["primary", "主要道路", "Primary road", "主要道路"], ["primary_link", "主要道路匝道", "Primary link", "主要道路の連絡路"], ["secondary", "次要道路", "Secondary road", "準主要道路"], ["secondary_link", "次要道路匝道", "Secondary link", "準主要道路の連絡路"],
        ["tertiary", "地方幹道", "Tertiary road", "地方幹線道路"], ["tertiary_link", "地方幹道匝道", "Tertiary link", "地方幹線の連絡路"], ["unclassified", "一般道路", "Minor road", "一般道路"], ["residential", "住宅區道路", "Residential street", "住宅地の道路"], ["living_street", "生活巷道", "Living street", "生活道路"],
      ])),
      TXT("ref", "路線編號", "Route number", "路線番号", { kind: "code" }), NAME_EN, SURFACE, ...PLACE,
    ],
    legendNotes: [l3("拉遠只有主要幹道，越放大路越細；不含步道與農路", "Zoomed out only main roads; finer roads appear as you zoom in; tracks and paths are excluded", "広域では幹線のみで、拡大すると細い道が現れる。小道・農道は含まない"), OSM_NOTE],
    popupNotes: [], ...OSM, opacity: 0.9, loading: loading("路網", "roads", "道路網"),
  }),
  D("laStations", "stations_osm", {
    srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 637,
    parts: [
      point("la-stations-bus-circle", "bus_stops", 2, raw("kind")),
      point("la-stations-ferry-circle", "ferry_terminals", 2, constGetter("ferry")),
      point("la-stations-rail-circle", "rail_stations", 2, raw("railway")),
    ],
    cats: STATION_CATS,
    title: { props: ["name", "name_en"], fallback: l3("場站", "Station or terminal", "駅・ターミナル") },
    fields: [NAME_EN, ...PLACE],
    legendNotes: [l3("鐵路車站 21、客運總站與公車站 389、渡輪碼頭 227", "21 railway stations, 389 bus stations and stops, 227 ferry terminals", "鉄道駅 21、バスターミナル・バス停 389、フェリー乗り場 227"), OSM_NOTE],
    popupNotes: [], ...OSM, opacity: 0.95, loading: loading("場站", "stations", "駅・ターミナル"),
  }),
  D("laBridgesTunnels", "bridges_tunnels_osm", {
    srcMinzoom: 4, srcMaxzoom: 14, color: CYAN, count: 4_593,
    parts: [
      point("la-bridges-circle", "long_points", 2, raw("type"), { maxzoom: 9.5, small: true }),
      line("la-bridges-line", "segments", 8.5, raw("type"), { lineWidth: { bridge: [2, 4], tunnel: [2, 4] } }),
    ],
    cats: BRIDGE_CATS,
    title: { props: ["name"], fallback: l3("橋梁／隧道路段", "Bridge or tunnel segment", "橋梁・トンネル区間") },
    fields: [
      mapped("type", "類型", "Type", "種別", { bridge: l3("橋梁", "Bridge", "橋梁"), tunnel: l3("隧道", "Tunnel", "トンネル") }),
      NUM("length_m", "路段長度（本站量測）", "Segment length (measured here)", "区間の長さ（本サイト計測）", { unit: "m" }), ...PLACE,
    ],
    legendNotes: [l3("拉遠只畫長橋（100 公尺以上）與長隧道（200 公尺以上）的中點，放大後畫路段", "Zoomed out: midpoints of bridges of 100 m or more and tunnels of 200 m or more; segments appear when zoomed in", "広域では 100 m 以上の橋と 200 m 以上のトンネルの中点を表示。拡大すると区間を表示"), l3("逐段計算，一座橋可能分成多段", "Counted by segment; one bridge may be split into several", "区間単位のため、1 つの橋が複数に分かれることがある"), OSM_NOTE],
    popupNotes: [], ...OSM, opacity: 0.95, loading: loading("橋梁與隧道", "bridges and tunnels", "橋梁・トンネル"),
  }),
  D("laRailways", "railways_osm", {
    srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 752,
    parts: [line("la-railways-line", "railways", 2, raw("railway"), { lineWidth: { rail: [2.2, 3.4], abandoned: [1.2, 2] } })],
    cats: RAIL_CATS,
    title: { props: ["name", "name_en"], fallback: l3("鐵路", "Railway", "鉄道") },
    fields: [NAME_EN, mapped("railway", "狀態", "Status", "状態", { rail: l3("鐵路", "Railway", "鉄道"), abandoned: l3("廢棄", "Abandoned", "廃線") }), ...PLACE],
    legendNotes: [l3("廢棄鐵路預設不顯示，可在類別中打開", "Abandoned lines are hidden by default; turn them on under categories", "廃線は初期状態で非表示、分類でオンにできる"), l3("含 2021 年通車的寮中鐵路與泰寮鐵路段", "Includes the Laos–China Railway opened in 2021 and the Thai–Lao rail section", "2021 年開業の中国ラオス鉄道とタイ・ラオス区間を含む"), OSM_NOTE],
    popupNotes: [], ...OSM, opacity: 0.95, loading: loading("鐵路", "railways", "鉄道"),
  }),
  // ───────── 能源 ─────────
  osmPoints("laFuel", "fuel_osm", "fuel", 1_505, AMBER, constGetter("fuel"), single("fuel", AMBER, "加油站", "Fuel station", "ガソリンスタンド", { radius: 4 }),
    l3("加油站", "Fuel station", "ガソリンスタンド"), l3("共 1,505 座，不是官方名冊", "1,505 stations; not an official register", "1,505 か所。公式の名簿ではない"), loading("加油站", "fuel stations", "ガソリンスタンド"), dots(0.7), [TXT("brand", "品牌", "Brand", "ブランド", { showMissing: true })]),
  D("laPowerOsm", "power_osm", {
    srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 785,
    parts: [
      line("la-power-lines-line", "lines", 2, raw("voltage"), { lineWidth: { "500000": [1.8, 3], "230000": [1.5, 2.6], "220000": [1.5, 2.6], "115000": [1.2, 2.2], "110000": [1.2, 2.2], "22000": [0.8, 1.6], "": [0.8, 1.6] } }),
      point("la-power-substations-circle", "substations", 2, constGetter("substation")),
      point("la-power-generators-circle", "generators", 2, raw("energy")),
      point("la-power-charging-circle", "charging", 2, constGetter("charging")),
      point("la-power-plants-circle", "plants", 2, raw("plant_source")),
    ],
    cats: POWER_CATS, otherColor: "#64748b", otherLabel: l3("其他電壓或類型", "Other voltage or type", "その他の電圧・種別"),
    title: { props: ["name_en", "name"], fallback: l3("電力設施", "Power facility", "電力施設") },
    fields: [
      TXT("name", "名稱（原文）", "Name (original)", "名称（原文）", { unlessSameAs: "name_en" }), TXT("voltage", "電壓", "Voltage", "電圧", { format: (v) => `${v.split(";").map((x) => (Number(x) ? Number(x) / 1000 : x)).join(" / ")} kV` }),
      TXT("output", "裝置容量（來源標籤）", "Capacity (source tag)", "設備容量（出典のタグ）"), ...PLACE,
    ],
    legendNotes: [l3("電廠 65、機組 17、充電站 13、變電所 157、線路 533 段", "65 plants, 17 turbines, 13 charging stations, 157 substations, 533 line segments", "発電所 65、発電機 17、充電 13、変電所 157、送電線 533 区間"), l3("不要和「電廠（2021 舊版）」及「輸電網（2005）」相加", "Do not add these to the 2021 power plant list or the 2005 grid", "2021 年版の発電所一覧や 2005 年の送電網と合算しない"), OSM_NOTE],
    popupNotes: [], ...OSM, opacity: 0.95, loading: loading("電力設施", "power facilities", "電力施設"),
  }),
  D("laPowerPlants", "power_plants_gppd", {
    srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 20,
    parts: [point("la-power-plants-gppd-circle", "plants", 2, raw("fuel"), {
      size: { prop: "capacity_mw", title: l3("裝置容量 MW", "Capacity (MW)", "設備容量 MW"), bands: [{ min: 0, radius: 4, label: "<50" }, { min: 50, radius: 6.5, label: "50–199" }, { min: 200, radius: 9, label: "200–999" }, { min: 1000, radius: 13, label: "≥1,000" }] },
    })],
    cats: GPPD_CATS,
    title: { props: ["name"], fallback: l3("電廠", "Power plant", "発電所") },
    fields: [
      NUM("capacity_mw", "裝置容量", "Capacity", "設備容量", { digits: 1, unit: "MW" }), TXT("commissioning_year", "商轉年", "Commissioned", "運転開始年", { kind: "year", showMissing: true }),
      TXT("owner_source", "原始出處", "Original source", "原典"),
      mapped("location_status", "位置", "Location", "位置", {
        corrected: l3("已修正（來源原檔標錯）", "Corrected (wrong in the source file)", "修正済み（出典の誤り）"), matched: l3("來源位置，附近有相符設施", "Source location, consistent with nearby facilities", "出典の位置（付近の施設と整合）"),
        unchecked: l3("來源位置，未能核對", "Source location, not verified", "出典の位置（未確認）"),
      }), ...PLACE,
    ],
    legendNotes: [l3("2021 年停止更新的舊版，只有 20 座，缺近年新電廠", "An old dataset no longer updated after 2021: 20 plants only, recent ones are missing", "2021 年で更新停止の古い版。20 基のみで近年の発電所は欠けている"),
      l3("來源有 6 座位置標錯，已改用 OpenStreetMap 與水壩資料的位置；另 4 座小電廠未能核對", "Six plants were misplaced in the source and moved using OpenStreetMap and dam data; four small plants could not be verified", "出典で位置が誤っていた 6 基は OpenStreetMap とダムデータで修正。小規模 4 基は未確認")],
    popupNotes: [], sourceOrg: "World Resources Institute, Global Power Plant Database v1.3；© OpenStreetMap contributors（ODbL）；Global Dam Watch v1.0", sourceUrl: "https://datasets.wri.org/dataset/globalpowerplantdatabase", license: CCBY4, opacity: 0.95, loading: loading("電廠", "power plants", "発電所"),
  }),
  D("laTransmission", "transmission_wb", {
    srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 427,
    parts: [
      line("la-transmission-line", "grid", 2, raw("status"), { filter: ["!=", ["get", "status"], "Planned"], lineWidth: { Existing: [1.2, 2.4] } }),
      line("la-transmission-planned-line", "grid", 2, raw("status"), { filter: ["==", ["get", "status"], "Planned"], dashed: true, lineWidth: { Planned: [1.2, 2.4] } }),
    ],
    cats: GRID_CATS, dashLabel: null,
    title: { props: [], fallback: l3("輸電線（2005）", "Power line (2005)", "送電線（2005）") },
    fields: [mapped("status", "狀態", "Status", "状態", { Existing: l3("既有", "Existing", "既設"), Planned: l3("規劃中（當時）", "Planned (at the time)", "計画（当時）") }), NUM("voltage_kv", "電壓", "Voltage", "電圧", { unit: "kV" }), ...PLACE],
    legendNotes: [l3("2005 年的示意圖，不是現況，缺近年新線", "A schematic from 2005, not current; newer lines are missing", "2005 年の概略図で現状ではなく、近年の新線は欠けている")],
    popupNotes: [], sourceOrg: "World Bank Group, Laos Electricity Transmission Network (energydata.info)", sourceUrl: "https://energydata.info/dataset/laos-electricity-transmission-network-2005", license: CCBY4, opacity: 0.9, loading: loading("輸電網", "transmission grid", "送電網"),
  }),
  // ───────── 保育、森林、農業 ─────────
  D("laProtectedAreas", "protected_areas", {
    srcMinzoom: 4, srcMaxzoom: 14, color: GREEN, count: 122,
    parts: [
      fill("la-protected-areas-fill", "protected_areas", 2, raw("type"), { fillOpacity: 0.5 }),
      line("la-protected-areas-line", "protected_areas", 2, raw("type")),
    ],
    cats: PROTECTED_CATS,
    title: { props: ["name"], fallback: l3("保護區", "Protected area", "保護区") },
    fields: [
      mapped("type", "類別", "Category", "区分", rowMap([["National Protected Area", "國家保護區", "National Protected Area", "国立保護区"], ["National Protection Forest", "國家保安林", "National Protection Forest", "国家保全林"], ["National Production Forest", "國家生產林", "National Production Forest", "国家生産林"]])),
      TXT("designation", "指定名稱（來源欄位）", "Designation (source field)", "指定名称（出典の欄）"), TXT("iucn_category", "IUCN 分類", "IUCN category", "IUCN カテゴリー", { kind: "code" }), ...PLACE,
    ],
    legendNotes: [
      l3("非商用：原始 WDPA 條款禁止商業使用", "Non-commercial: the original WDPA terms prohibit commercial use", "非商用：原データ WDPA の条件で商業利用不可"),
      l3("預設只顯示國家保護區 22 面；保安林 56、生產林 44 可另外打開", "By default only the 22 National Protected Areas; 56 protection and 44 production forests can be switched on", "初期状態は国立保護区 22 面のみ。保全林 56・生産林 44 は切り替えで表示"),
      l3("與「森林分區」大量重疊，面積不可相加；2020 年版", "Overlaps heavily with the forest categories layer, so areas must not be added up; 2020 edition", "「森林区分」と大きく重なるため面積は合算できない。2020 年版"),
    ],
    popupNotes: [], sourceOrg: `WCS Lao Programme／WDPA (${ODC_ORG})`, sourceUrl: "https://data.opendevelopmentmekong.net/", license: l3("CC BY-SA 4.0；原始 WDPA 條款禁商用", "CC BY-SA 4.0; original WDPA terms prohibit commercial use", "CC BY-SA 4.0、原データ WDPA は商業利用不可"), opacity: 0.8, loading: loading("保護區", "protected areas", "保護区"),
  }),
  D("laSpeciesGrid", "species_grid_gbif", {
    srcMinzoom: 4, srcMaxzoom: 14, color: "#de4968", count: 3_334,
    parts: [fill("la-species-grid-fill", "grid", 2, bandGetter("records", [5, 20, 100, 1000], BAND_IDS))],
    cats: SPECIES_CATS, legendTitleNote: l3("每格紀錄筆數", "records per cell", "マスあたりの記録数"),
    title: { props: [], fallback: l3("物種紀錄格", "Species record cell", "生物記録マス") },
    fields: [NUM("records", "紀錄筆數", "Records", "記録数"), ...PLACE],
    legendNotes: [l3("筆數反映調查熱度，不是物種多寡", "Counts reflect how much an area has been surveyed, not how many species live there", "件数は調査の多さを反映し、種の豊富さではない"), l3("沒有格子代表沒有紀錄，不是 0；只含可商用授權的紀錄", "No cell means no records, not zero; only records under commercially usable licences", "マスがない所は記録なしで 0 ではない。商用利用可の記録のみ")],
    popupNotes: [], sourceOrg: "GBIF.org", sourceUrl: "https://www.gbif.org/country/LA", license: l3("CC0 1.0／CC BY 4.0", "CC0 1.0 / CC BY 4.0", "CC0 1.0／CC BY 4.0"), opacity: 0.75, loading: loading("物種紀錄", "species records", "生物記録"),
  }),
  D("laForest", "forest_category", {
    srcMinzoom: 4, srcMaxzoom: 14, color: GREEN, count: 124,
    parts: [
      fill("la-forest-fill", "forest", 2, raw("category"), { fillOpacity: 0.55 }),
      line("la-forest-line", "forest", 2, raw("category")),
    ],
    cats: FOREST_CATS,
    title: { props: ["name", "name_lo"], fallback: l3("森林分區", "Forest category area", "森林区分") },
    fields: [
      mapped("category", "類別", "Category", "区分", rowMap([["conservation", "保育林", "Conservation forest", "保護林"], ["protection", "保安林", "Protection forest", "保全林"], ["production", "生產林", "Production forest", "生産林"]])),
      TXT("name_lo", "寮文名", "Name in Lao", "ラオ語名"), ...PLACE,
    ],
    legendNotes: [l3("2016 年舊版；授權未明示", "2016 edition; licence not stated", "2016 年の旧版。ライセンスの明示なし"), l3("類別由來源代碼對照推定，不是官方代碼表", "Category names are inferred from source codes, not an official code list", "区分名は出典のコードから推定したもので公式のコード表ではない"), l3("與「保護區」大量重疊，面積不可相加", "Overlaps heavily with the protected areas layer, so areas must not be added up", "「保護区」と大きく重なるため面積は合算できない")],
    popupNotes: [], sourceOrg: ODC_ORG, sourceUrl: "https://data.opendevelopmentmekong.net/en/dataset/0dd6decd-17cb-407f-8032-ce25dd921034", license: UNSTATED, opacity: 0.8, loading: loading("森林分區", "forest categories", "森林区分"),
  }),
  D("laTracks", "tracks_osm", {
    srcMinzoom: 8, srcMaxzoom: 13, color: AMBER, count: 75_658,
    parts: [line("la-tracks-line", "tracks", 8, raw("highway"), { lineWidth: { track: [0.9, 1.6], path: [0.7, 1.4] } })],
    cats: TRACK_CATS,
    title: { props: ["name", "name_en"], fallback: l3("農路／步道", "Track or path", "農道・小道") },
    fields: [mapped("highway", "類型", "Type", "種別", { track: l3("農路、林道", "Farm or forest track", "農道・林道"), path: l3("步道、小徑", "Path or trail", "歩道・小道") }), NAME_EN, SURFACE, ...PLACE],
    legendNotes: [l3("放大後才顯示，全國視角空白是正常的", "Appears only when zoomed in; a blank national view is expected", "拡大すると表示。全国表示が空白なのは正常"), l3("分不出農地或林地用路，只是代理", "Farm and forest use cannot be told apart; this is only a proxy", "農用と林業用は区別できず、目安にすぎない"), OSM_NOTE],
    popupNotes: [], ...OSM, opacity: 0.9, loading: loading("農路與步道", "tracks and paths", "農道・小道"),
  }),
  D("laSoil", "soil_ph", {
    srcMinzoom: 3, srcMaxzoom: 11, color: "#fdcc8a", count: 1_220,
    parts: [fill("la-soil-ph-fill", "soil_ph", 2, raw("class_code"))],
    cats: SOIL_CATS, legendTitleNote: l3("表土 0–5 公分酸鹼值", "topsoil pH, 0–5 cm", "表土 0–5 cm の pH"),
    title: { props: ["label"], fallback: l3("土壤酸鹼值", "Soil pH", "土壌の pH") },
    fields: [TXT("ph_min", "下限（含）", "Lower bound (incl.)", "下限（含む）"), TXT("ph_max", "上限（不含）", "Upper bound (excl.)", "上限（含まない）")],
    legendNotes: [l3("全球模型推估，不是實測；解析度約 1.1 公里", "Estimated by a global model, not measured; about 1.1 km resolution", "全球モデルの推計値で実測ではない。解像度約 1.1 km"), l3("灰色是模型沒有值（多為都市與水域），不是 0", "Grey means the model has no value (mostly towns and water), not zero", "灰色はモデル値がない所（主に市街地・水域）で 0 ではない")],
    popupNotes: [], sourceOrg: "SoilGrids 2.0 (ISRIC – World Soil Information)", sourceUrl: "https://files.isric.org/soilgrids/latest/data/phh2o/", license: CCBY4, opacity: 0.6, loading: loading("土壤酸鹼值", "soil pH", "土壌の pH"),
  }),
  D("laLivestock", "livestock_2011", {
    srcMinzoom: 4, srcMaxzoom: 13, color: "#de4968", count: 8_632,
    parts: [fill("la-livestock-fill", "livestock", 2, bandGetter("cattle", [25, 80, 200, 500], BAND_IDS))],
    cats: LIVESTOCK_CATS, legendTitleNote: l3("每村牛隻數", "cattle per village", "村あたりの牛の頭数"),
    title: { props: ["name"], fallback: l3("村牲畜", "Village livestock", "村の家畜") },
    fields: [
      NUM("cattle", "牛", "Cattle", "牛", { unit: l3("頭", "head", "頭") }), NUM("buffaloes", "水牛", "Buffaloes", "水牛", { unit: l3("頭", "head", "頭") }),
      NUM("pigs", "豬", "Pigs", "豚", { unit: l3("頭", "head", "頭") }), NUM("goats", "山羊", "Goats", "ヤギ", { unit: l3("頭", "head", "頭") }), ...PLACE,
    ],
    legendNotes: [l3("2011 年農業普查舊值；地圖上色用牛隻數", "Old values from the 2011 agricultural census; colour shows cattle", "2011 年農業センサスの古い値。色は牛の頭数"), l3("沒有畫出的地方是未涵蓋；授權未明示", "Blank areas are not covered; licence not stated", "描かれていない所は対象外。ライセンスの明示なし")],
    popupNotes: [], sourceOrg: CDE_ORG, sourceUrl: CDE_URL, license: UNSTATED, opacity: 0.8, loading: loading("牲畜普查", "livestock census", "家畜センサス"),
  }),
  // ───────── 水、災害、健康 ─────────
  D("laDams", "dams_gdw", {
    srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 44,
    parts: [
      fill("la-dams-reservoir-fill", "reservoirs", 2, constGetter("reservoir"), { fillOpacity: 0.6 }),
      line("la-dams-reservoir-line", "reservoirs", 2, constGetter("reservoir")),
      point("la-dams-circle", "dams", 2, constGetter("dam")),
    ],
    cats: DAM_CATS,
    title: { props: ["name"], fallback: l3("水壩與水庫", "Dam or reservoir", "ダム・貯水池") },
    fields: [
      TXT("river", "河川", "River", "河川", { showMissing: true }), TXT("year", "完工年", "Year", "完成年", { kind: "year", showMissing: true }),
      NUM("height_m", "壩高", "Dam height", "堤高", { unit: "m" }), NUM("capacity_mcm", "庫容", "Capacity", "貯水容量", { digits: 1, unit: l3("百萬 m³", "million m³", "百万 m³") }),
      NUM("area_km2", "水面面積", "Water area", "湛水面積", { digits: 1, unit: "km²" }), ...PLACE,
    ],
    legendNotes: [l3("全球彙編資料，44 座壩、33 座水庫；近年新建的可能缺漏", "A global compilation: 44 dams and 33 reservoirs; recent ones may be missing", "全球の集約データでダム 44、貯水池 33。近年のものは欠ける可能性がある")],
    popupNotes: [], sourceOrg: "Global Dam Watch GDW v1.0 (Lehner et al. 2024)", sourceUrl: "https://www.globaldamwatch.org/", license: CCBY4, opacity: 0.95, loading: loading("水壩與水庫", "dams and reservoirs", "ダム・貯水池"),
  }),
  D("laWaterways", "waterways_osm", {
    srcMinzoom: 4, srcMaxzoom: 12, color: BLUE, count: 20_763,
    parts: [
      fill("la-waterways-water-fill", "water_bodies", 2, constGetter("water")),
      line("la-waterways-line", "waterways", 2, raw("waterway"), { lineWidth: { river: [1.4, 2.4], canal: [1, 1.8], stream: [0.6, 1.2] }, lowZoomLine: { zoom: 6, width: 0.9, opacity: 0.95 } }),
    ],
    cats: WATER_CATS,
    title: { props: ["name", "name_en"], fallback: l3("水系", "Waterway", "水系") },
    fields: [
      NAME_EN, mapped("waterway", "類型", "Type", "種別", { river: l3("河流", "River", "河川"), canal: l3("渠道", "Canal", "水路"), stream: l3("溪流", "Stream", "小川") }),
      TXT("water", "水面類型（來源標籤）", "Water type (source tag)", "水面の種類（出典のタグ）"), ...PLACE,
    ],
    legendNotes: [l3("拉遠只有河流，渠道與溪流放大後顯示", "Zoomed out only rivers; canals and streams appear when zoomed in", "広域では河川のみ。水路・小川は拡大すると表示"), l3("界河（含湄公河）只畫寮國這一側", "Border rivers, including the Mekong, show only the Lao side", "国境の河川（メコン川を含む）はラオス側のみ表示"), OSM_NOTE],
    popupNotes: [], ...OSM, opacity: 0.85, loading: loading("水系", "waterways", "水系"),
  }),
  D("laEarthquakes", "earthquakes_usgs", {
    srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 53,
    parts: [point("la-earthquakes-circle", "quakes", 2, bandGetter("mag", [4.5, 5, 6], ["b0", "b1", "b2", "b3"]))],
    cats: QUAKE_CATS,
    title: { props: ["place"], fallback: l3("地震", "Earthquake", "地震") },
    fields: [NUM("mag", "規模", "Magnitude", "マグニチュード", { digits: 1 }), NUM("depth_km", "深度", "Depth", "深さ", { digits: 1, unit: "km" }), TXT("time", "時間（UTC）", "Time (UTC)", "時刻（UTC）", { format: (v) => v.replace("T", " ").slice(0, 16) }), ...PLACE],
    legendNotes: [l3("只含震央在寮國境內、規模 4 以上、2000 年起的 53 起", "Only the 53 events since 2000 with magnitude 4 or above and epicentres inside Laos", "2000 年以降、M4 以上で震央がラオス国内の 53 件のみ"), l3("鄰國的地震沒有列入，也沒有斷層圖", "Earthquakes in neighbouring countries are not included, and there is no fault map", "隣国の地震は含まず、断層図はない")],
    popupNotes: [], sourceOrg: "U.S. Geological Survey", sourceUrl: "https://earthquake.usgs.gov/earthquakes/search/", license: PD, opacity: 0.85, loading: loading("地震", "earthquakes", "地震"),
  }),
  D("laFlood", "flood_exposure_heigit", {
    srcMinzoom: 4, srcMaxzoom: 14, color: "#1d91c0", count: DISTRICT_COUNT,
    parts: [fill("la-flood-fill", "flood", 2, bandGetter("rp100_pop_u15", [500, 1500, 4000, 8000], BAND_IDS))],
    cats: FLOOD_CATS, legendTitleNote: l3("百年洪水下暴露的 15 歲以下人數", "under-15s exposed to a 1-in-100-year flood", "100 年確率の洪水にさらされる 15 歳未満の人数"),
    title: { props: ["dt_name"], fallback: l3("郡淹水暴露", "District flood exposure", "郡の洪水曝露") },
    fields: [
      NUM("rp100_pop_u15", "百年洪水：15 歲以下", "1-in-100: under 15", "100 年確率：15 歳未満"), NUM("rp100_children_u5", "百年洪水：5 歲以下", "1-in-100: under 5", "100 年確率：5 歳未満"),
      NUM("rp100_elderly", "百年洪水：高齡者", "1-in-100: older people", "100 年確率：高齢者"), NUM("rp100_female_pop", "百年洪水：女性", "1-in-100: women", "100 年確率：女性"),
      NUM("rp100_hospitals_count", "百年洪水：醫院", "1-in-100: hospitals", "100 年確率：病院"), NUM("rp100_education_count", "百年洪水：學校", "1-in-100: schools", "100 年確率：学校"),
      NUM("rp100_primary_healthcare_count", "百年洪水：基層診所", "1-in-100: primary care", "100 年確率：診療所"),
      NUM("rp10_pop_u15", "十年洪水：15 歲以下", "1-in-10: under 15", "10 年確率：15 歳未満"), NUM("rp10_hospitals_count", "十年洪水：醫院", "1-in-10: hospitals", "10 年確率：病院"),
      NUM("rp10_education_count", "十年洪水：學校", "1-in-10: schools", "10 年確率：学校"), ...PLACE,
    ],
    legendNotes: [l3("這是郡級代理指標，不是淹水範圍，也不是實際災情", "A district-level proxy, not a flood extent map and not observed damage", "郡単位の代理指標で、浸水範囲図でも実際の被害でもない"), l3("模型估計水深 30 公分以上的暴露量；來源沒有總人口", "Modelled exposure to water 30 cm or deeper; the source gives no total population", "水深 30 cm 以上の曝露をモデルで推計。総人口は出典にない")],
    popupNotes: [], sourceOrg: "HeiGIT, Laos Risk Assessment Indicators (HDX)", sourceUrl: "https://data.humdata.org/organization/heidelberg-institute-for-geoinformation-technology", license: CCBYSA, loading: loading("淹水暴露", "flood exposure", "洪水曝露"),
  }),
  osmPoints("laHealth", "health_osm", "health", 1_202, ORANGE, raw("kind"), HEALTH_CATS, l3("醫療據點", "Health facility", "医療施設"),
    l3("不是衛生部官方名冊", "Not the Health Ministry register", "保健省の公式名簿ではない"), loading("醫療院所", "health facilities", "医療施設"), dots(0.75), [mapped("kind", "類型", "Type", "種別", rowMap(HEALTH_ROWS))]),
  D("laCovid", "covid_2021", {
    srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 18,
    parts: [point("la-covid-circle", "cases", 2, bandGetter("cases", [1, 10, 100, 500], BAND_IDS))],
    cats: COVID_CATS,
    title: { props: ["province"], fallback: l3("COVID-19 病例", "COVID-19 cases", "COVID-19 感染者") },
    fields: [NUM("cases", "累計病例", "Cumulative cases", "累計感染者"), TXT("as_of", "統計日期", "As of", "集計日")],
    legendNotes: [l3("2021-06-25 的歷史快照，不是現況", "A historical snapshot of 2021-06-25, not the current situation", "2021-06-25 時点の過去の記録で現状ではない"), l3("18 個省各一個代表點，位置不是發生地", "One representative point for each of 18 provinces, not where cases occurred", "18 県の代表点で、発生地点ではない")],
    popupNotes: [], sourceOrg: `Lao PDR Ministry of Health／${ODC_ORG}`, sourceUrl: "https://data.opendevelopmentmekong.net/dataset/3b3340d2-712d-42a3-b1f4-f28fdade2268", license: CCBYSA, opacity: 0.85, loading: loading("COVID-19 病例", "COVID-19 cases", "COVID-19 感染者"),
  }),
  // ───────── 文化、教育、金融、宗教、公共服務、觀光 ─────────
  osmPoints("laCulture", "culture_osm", "culture", 158, AMBER, raw("kind"), CULTURE_CATS, l3("文化場館", "Cultural venue", "文化施設"),
    l3("共 158 處，涵蓋稀疏", "158 venues; coverage is thin", "158 か所。網羅性は低い"), loading("文化場館", "cultural venues", "文化施設"), {}, [mapped("kind", "類型", "Type", "種別", rowMap(CULTURE_ROWS))]),
  D("laSchools", "schools_2014", {
    srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 13_505,
    parts: [point("la-schools-circle", "schools", 2, raw("level"), dots(0.55))],
    cats: SCHOOL_CATS,
    title: { props: ["name"], fallback: l3("學校", "School", "学校") },
    fields: [
      NUM("students", "學生（2014）", "Students (2014)", "児童生徒（2014）"), NUM("students_female", "其中女生", "of which female", "うち女子"),
      NUM("teachers", "教師（2014）", "Teachers (2014)", "教員（2014）"), NUM("teachers_female", "其中女性", "of which female", "うち女性"), NUM("classes", "班級數", "Classes", "学級数"),
      TXT("school_code", "學校代碼", "School code", "学校コード", { kind: "code" }), ...PLACE,
    ],
    legendNotes: [l3("2014 年舊資料，共 13,505 校", "Old data from 2014, 13,505 schools", "2014 年の古いデータで 13,505 校"), l3("授權未明示", "Licence not stated", "ライセンスの明示なし")],
    popupNotes: [], sourceOrg: `Ministry of Education and Sports (Lao PDR)／${ODC_ORG}`, sourceUrl: "https://data.opendevelopmentmekong.net/", license: UNSTATED, opacity: 0.9, loading: loading("學校", "schools", "学校"),
  }),
  osmPoints("laFinance", "finance_osm", "finance", 1_016, BLUE, raw("kind"), FINANCE_CATS, l3("金融據點", "Financial service", "金融拠点"),
    l3("不是央行分行名冊", "Not the central bank's branch list", "中央銀行の支店名簿ではない"), loading("金融據點", "financial services", "金融拠点"), dots(0.75), [mapped("kind", "類型", "Type", "種別", rowMap(FINANCE_ROWS)), TXT("brand", "品牌", "Brand", "ブランド")]),
  osmPoints("laReligion", "religion_osm", "worship", 1_005, AMBER, raw("religion"), RELIGION_CATS, l3("宗教場所", "Place of worship", "宗教施設"),
    l3("共 1,005 處，寺院遠不只這些", "1,005 places; there are far more temples than this", "1,005 か所。実際の寺院はこれより大幅に多い"), loading("宗教場所", "places of worship", "宗教施設"), dots(0.75)),
  D("laPostTelecom", "post_telecom_villages", {
    srcMinzoom: 4, srcMaxzoom: 14, color: CYAN, count: 1_268,
    parts: [point("la-post-telecom-circle", "villages", 2, constGetter("village"), dots(0.75))],
    cats: single("village", CYAN, "有郵局或電信所的村", "Village with a post or telecom office", "郵便局・通信局のある村", { radius: 3.5 }),
    title: { props: ["name"], fallback: l3("村落", "Village", "村") },
    fields: PLACE,
    legendNotes: [l3("點是村的位置，不是郵局位置", "Points mark villages, not the post offices themselves", "点は村の位置で、郵便局の位置ではない"), l3("普查旗標，年份未標（約 2011）；授權未明示", "A census flag with no stated year (about 2011); licence not stated", "センサスの項目で年次不明（2011 年頃）。ライセンスの明示なし")],
    popupNotes: [], sourceOrg: CDE_ORG, sourceUrl: CDE_URL, license: UNSTATED, opacity: 0.95, loading: loading("郵電服務村", "post and telecom villages", "郵便・通信のある村"),
  }),
  osmPoints("laNatureSpots", "nature_spots_osm", "spots", 1_157, CYAN, raw("kind"), NATURE_CATS, l3("自然景點", "Nature spot", "自然の見どころ"),
    l3("瀑布、洞穴、觀景點等共 1,157 處", "1,157 waterfalls, caves, viewpoints and more", "滝・洞窟・展望地など 1,157 か所"), loading("自然景點", "nature spots", "自然の見どころ"), dots(0.75), [mapped("kind", "類型", "Type", "種別", rowMap(NATURE_ROWS))]),
  osmPoints("laStayEat", "stay_eat_osm", "stay_eat", 7_277, ORANGE, raw("kind"), STAY_CATS, l3("住宿或餐飲", "Lodging or food", "宿泊・飲食"),
    l3("住宿與餐飲共 7,277 家，不是官方名冊", "7,277 places to stay or eat; not an official register", "宿泊・飲食 7,277 件。公式の名簿ではない"), loading("餐飲住宿", "food and lodging", "飲食・宿泊"), dots(0.55), [mapped("kind", "類型", "Type", "種別", rowMap(STAY_ROWS))]),
  // ───────── 產業、市場、環境、氣象 ─────────
  D("laMining", "mining_areas_maus", {
    srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 56,
    parts: [
      fill("la-mining-fill", "mines", 2, constGetter("mine"), { fillOpacity: 0.7, lowZoomHalo: { maxzoom: 10 } }),
      line("la-mining-line", "mines", 2, constGetter("mine")),
    ],
    cats: single("mine", AMBER, "礦場地表範圍", "Mining area", "鉱山の地表範囲"),
    title: { props: [], fallback: l3("礦場範圍", "Mining area", "鉱山区域") },
    fields: [{ prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" }, ...PLACE],
    legendNotes: [l3("衛星影像判讀的地表範圍，不是礦權或執照", "Surface extent read from satellite imagery, not a concession or licence", "衛星画像で判読した地表範囲で、鉱業権や許可ではない"), l3("影像約 2019 年，共 56 處", "Imagery from about 2019, 56 areas", "2019 年頃の画像、56 か所")],
    popupNotes: [], sourceOrg: "Maus et al. (2022), Global-scale mining polygons v2 (PANGAEA)", sourceUrl: "https://doi.pangaea.de/10.1594/PANGAEA.942325", license: CCBYSA, opacity: 0.9, loading: loading("礦場範圍", "mining areas", "鉱山区域"),
  }),
  D("laSez", "sez_odm", {
    srcMinzoom: 4, srcMaxzoom: 14, color: MAGENTA, count: 12,
    parts: [point("la-sez-circle", "sez", 2, constGetter("sez"))],
    cats: single("sez", MAGENTA, "經濟特區", "Special economic zone", "経済特区", { radius: 7 }),
    title: { props: ["name"], fallback: l3("經濟特區", "Special economic zone", "経済特区") },
    fields: [
      TXT("established_year", "設立年", "Established", "設立年", { kind: "year", showMissing: true }), NUM("concession_years", "特許年限", "Concession", "コンセッション期間", { unit: l3("年", "years", "年") }),
      NUM("size_ha", "面積（來源值）", "Size (source value)", "面積（出典の値）", { digits: 1, unit: l3("公頃", "ha", "ha") }), ...PLACE,
    ],
    legendNotes: [l3("12 處代表點，不是特區邊界", "12 representative points, not zone boundaries", "12 か所の代表点で区域の境界ではない"), l3("2021 年版，之後新設的未列", "2021 edition; newer zones are not listed", "2021 年版で以後の新設は含まない")],
    popupNotes: [], sourceOrg: ODC_ORG, sourceUrl: "https://data.opendevelopmentmekong.net/", license: CCBYSA, opacity: 0.95, loading: loading("經濟特區", "special economic zones", "経済特区"),
  }),
  D("laMarkets", "markets_wfp", {
    srcMinzoom: 4, srcMaxzoom: 14, color: GREEN, count: 78,
    parts: [point("la-markets-circle", "markets", 2, constGetter("market"))],
    cats: single("market", GREEN, "糧價監測市場", "Price monitoring market", "価格監視市場", { radius: 5 }),
    title: { props: ["name"], fallback: l3("市場", "Market", "市場") },
    fields: PLACE,
    legendNotes: [l3("只有糧價監測的 78 個市場，不是全國市場名冊", "Only the 78 markets monitored for food prices, not a national market register", "食料価格を監視する 78 市場のみで、全国の市場名簿ではない")],
    popupNotes: [], sourceOrg: "World Food Programme (HDX)", sourceUrl: "https://data.humdata.org/dataset/wfp-food-prices-for-lao-people-s-democratic-republic", license: CCBYIGO, opacity: 0.95, loading: loading("監測市場", "monitored markets", "監視市場"),
  }),
  D("laEmissions", "emission_sources_climate_trace", {
    srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 45,
    parts: [point("la-emissions-circle", "emissions", 2, raw("sector"), {
      size: { prop: "pm25_t", title: l3("PM2.5 噸／年", "PM2.5 (t per year)", "PM2.5（t/年）"), bands: [{ min: 0, radius: 4, label: "<10" }, { min: 10, radius: 6.5, label: "10–99" }, { min: 100, radius: 9, label: "100–499" }, { min: 500, radius: 13, label: "≥500" }] },
      largeOnTop: { fillOpacity: 0.55 },
    })],
    cats: EMISSION_CATS,
    title: { props: ["name"], fallback: l3("排放源", "Emission source", "排出源") },
    fields: [
      mapped("sector", "部門", "Sector", "部門", rowMap(EMISSION_ROWS)), TXT("pm25_t", "PM2.5 排放（推估）", "PM2.5 emissions (estimate)", "PM2.5 排出量（推計）", { showMissing: true, format: (v, locale) => `${Number(v) < 0.1 ? "< 0.1" : Number(v).toFixed(1)} ${locale === "en" ? "t/year" : locale === "ja" ? "t/年" : "噸／年"}` }),
      TXT("year", "年度", "Year", "年", { kind: "year" }), ...PLACE,
    ],
    legendNotes: [l3("衛星與模型推估，不是實測；2025 年度", "Estimated from satellites and models, not measured; year 2025", "衛星とモデルによる推計で実測ではない。2025 年"), l3("位置為約略", "Locations are approximate", "位置はおおよそ")],
    popupNotes: [], sourceOrg: "Climate TRACE (HDX)", sourceUrl: "https://climatetrace.org/", license: CCBY4, opacity: 0.95, loading: loading("排放源", "emission sources", "排出源"),
  }),
  D("laWeather", "weather_stations_isd", {
    srcMinzoom: 4, srcMaxzoom: 14, color: CYAN, count: 52,
    parts: [point("la-weather-circle", "isd", 2, WEATHER_GETTER)],
    cats: WEATHER_CATS,
    title: { props: ["name"], fallback: l3("氣象站", "Weather station", "気象観測所") },
    fields: [
      TXT("usaf", "站號", "Station number", "地点番号", { kind: "code" }), TXT("icao", "ICAO 代碼", "ICAO code", "ICAO コード", { kind: "code" }),
      TXT("begin", "起始日", "First record", "開始日", YMD), TXT("end", "最後回報日", "Last record", "最終報告日", YMD),
      NUM("elevation_m", "海拔", "Elevation", "標高", { digits: 0, unit: "m", showMissing: false }), ...PLACE,
    ],
    legendNotes: [l3("52 個站的位置表（含已停用），沒有觀測值", "A list of 52 station locations, including closed ones; no observations", "52 地点の位置一覧（廃止を含む）。観測値はない")],
    popupNotes: [], sourceOrg: "NOAA NCEI Integrated Surface Database", sourceUrl: "https://www.ncei.noaa.gov/products/land-based-station/integrated-surface-database", license: PD, opacity: 0.95, loading: loading("氣象站", "weather stations", "気象観測所"),
  }),
];

/** 預設只開部分類別的圖層（其餘在面板切換）。 */
export const LA_DEFAULT_CATS: Partial<Record<LaDataKey, readonly string[]>> = {
  laProtectedAreas: ["npa"],
  laRailways: ["rail"],
};

/** 類別多選選項（zh 標籤；layerParamsSpec 用）。 */
export const laCatOptions = (spec: PhLayerSpec<string>): { value: string; label: string }[] =>
  [...spec.cats.map((c) => l3Option(c.id, c.label)), ...(spec.otherLabel ? [l3Option(PH_CAT_OTHER_ID, spec.otherLabel)] : [])];
export const LA_SPEC_BY_KEY: Readonly<Record<LaDataKey, LaLayerSpec>> = Object.fromEntries(LA_DATA_SPECS.map((s) => [s.key, s])) as Record<LaDataKey, LaLayerSpec>;

// ═════════════════════════ 圖層來源表（「說明・來源」） ═════════════════════════

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
export const LA_SOURCE_INFO: Record<string, LayerSourceInfo> = Object.fromEntries(LA_DATA_SPECS.map((sp) => [sp.key, {
  org: st(sp.sourceOrg), license: st(sp.license), url: sp.sourceUrl, asOf: sp.fetchedAt, from: "popup",
}]));
