/**
 * 澳門向量圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`）。
 * **全部站主限定**：圖磚是私人 PMTiles（owner-data，檔名見 `moAsset`），不進 public/ 與公開 CDN。
 * 分母 7 堂區；路氹填海區（DSSCU 底圖）另列，不併入堂區。官方圖資原為澳門 1920 坐標，上游已轉 WGS 84。
 * 資料、處理、授權見 taipei-gis-analytics `docs/topic-research/macau_opendata` 與各 `_manifest.json`；筆數照 2026-12-27 的 manifest。
 * 缺值顯示「無資料」，不畫成 0；沒有資料＝未涵蓋。
 * 不 import mapStyleScale：本檔經 layerManifest 進 vite.config 的載入鏈。
 */
import { l3Option, PH_CAT_OTHER_ID } from "../../data/intlLayerShared";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhPart } from "../../data/intlLayerShared";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import type { MoDataKey } from "./keys";

export type MoLayerSpec = PhLayerSpec<MoDataKey>;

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
const point = (id: string, sourceLayer: string, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom: 8, cat: c, ...extra });
const line = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`澳門${zh}載入中`, `Loading Macau ${en}`, `マカオの${ja}を読み込み中`);
/** 澳門範圍小：拉遠時點縮小、去描邊，免得糊成一團。 */
const dots = (radius: number): Partial<PhPart> => ({ small: true, lowZoomPoint: { zoom: [11, 14], radius, opacity: 0.95, stroke: 0.4 } });

const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";
/** 序列色（暗底越亮越多）。 */
const SEQ5 = ["#3b0f70", "#8c2981", "#de4968", "#fe9f6d", "#fcfdbf"] as const;

export const MO_FETCHED_AT = "2026-12-27";

const UNSTATED = l3("授權未明示", "Licence not stated", "ライセンスの明示なし");
const ODBL = l3("© OpenStreetMap contributors，ODbL 1.0（相同方式分享）", "© OpenStreetMap contributors, ODbL 1.0 (share-alike)", "© OpenStreetMap contributors、ODbL 1.0（継承）");
const MIXED = l3("官方部分授權未明示；OpenStreetMap 部分 ODbL 1.0", "Official parts: licence not stated; OpenStreetMap parts: ODbL 1.0", "公式データはライセンスの明示なし、OpenStreetMap 由来は ODbL 1.0");
const CCBY4 = l3("CC BY 4.0（須標出處）", "CC BY 4.0 (attribution required)", "CC BY 4.0（出典表示必須）");
const OFFICIAL_ORG = l3("澳門特別行政區政府公開地圖服務（webmap.gis.gov.mo）", "Macao SAR Government map services (webmap.gis.gov.mo)", "マカオ特別行政区政府の地図サービス（webmap.gis.gov.mo）");
const OSM_ORG = l3("© OpenStreetMap contributors（Geofabrik 澳門圖資，2026-12-27）", "© OpenStreetMap contributors (Geofabrik Macau extract, 2026-12-27)", "© OpenStreetMap contributors（Geofabrik マカオ抽出、2026-12-27）");
const arc = (path: string) => `https://webmap.gis.gov.mo/arcgis/rest/services/${path}`;
const poi = (n: number) => arc(`WebMap/MacauMap_T_POI/MapServer/${n}`);
const OFFICIAL = (url: string) => ({ sourceOrg: OFFICIAL_ORG, sourceUrl: url, license: UNSTATED });
const WORLDCOVER = { sourceOrg: "ESA WorldCover 10 m 2021 v200", sourceUrl: "https://esa-worldcover.org/en/data-access", license: CCBY4 };

const OFFICIAL_NOTE = l3("官方現行圖資，服務未載版本日期；授權未明示", "Current official map data; the service gives no version date and states no licence", "公式の現行データ。版の日付もライセンスも明示されていない");
const OSM_NOTE = l3("OSM 補缺：取自 OpenStreetMap，沒有畫出來不代表沒有設施", "OSM gap fill: from OpenStreetMap; a missing feature does not mean there is no facility", "OSM 補完：OpenStreetMap 由来。描かれていないことは施設がないことを意味しない");
const SATELLITE_NOTE = l3("2021 年衛星影像分類（10 m），不是實地調查", "Classified from 2021 satellite imagery (10 m), not a field survey", "2021 年の衛星画像分類（10 m）で現地調査ではない");

const TXT = (prop: string, zh: string, en: string, ja: string, o: Partial<PhField> = {}): PhField => ({ prop, label: l3(zh, en, ja), ...o });
const NUM = (prop: string, zh: string, en: string, ja: string, o: Partial<PhField> = {}): PhField => ({ prop, label: l3(zh, en, ja), kind: "num", showMissing: true, ...o });
/** 值對照三語；沒列到的值顯示「其他」。 */
const mapped = (prop: string, zh: string, en: string, ja: string, m: Readonly<Record<string, L3>>): PhField => ({
  prop, label: l3(zh, en, ja), showMissing: true,
  format: (v, locale) => {
    const t = m[v] ?? l3("其他", "Other", "その他");
    return locale === "en" ? t.en : locale === "ja" ? t.ja : t.zh;
  },
});
type Row = readonly [value: string, zh: string, en: string, ja: string];
const rowMap = (rows: readonly Row[]) => Object.fromEntries(rows.map(([v, zh, en, ja]) => [v, l3(zh, en, ja)]));
/** 類別列同時產生圖例類別與 popup 對照（values＝來源值）。 */
type CatRow = readonly [id: string, values: readonly string[], color: string, zh: string, en: string, ja: string];
const catsOf = (rows: readonly CatRow[]) => rows.map(([id, values, color, zh, en, ja]) => cat(id, values, color, zh, en, ja));
const kindField = (rows: readonly CatRow[], prop = "kind"): PhField =>
  mapped(prop, "類型", "Type", "種別", Object.fromEntries(rows.flatMap(([, values, , zh, en, ja]) => values.map((v) => [v, l3(zh, en, ja)]))));

const NAME_PT = TXT("name_pt", "葡文名", "Portuguese name", "ポルトガル語名", { unlessSameAs: "name" });
const NAME_EN = TXT("name_en", "英文名", "English name", "英語名", { unlessSameAs: "name_pt" });
const ADDRESS = TXT("address", "地址（官方原文）", "Address (as published)", "住所（公式表記）");
/** 堂區名：英文版用葡文正式名（資料裡只有中文與葡文）。 */
const PARISH_NAMES: Readonly<Record<string, L3>> = {
  "花地瑪堂區": l3("花地瑪堂區", "Nossa Senhora de Fátima", "花地瑪堂区"),
  "花王堂區": l3("花王堂區", "Santo António", "花王堂区"),
  "望德堂區": l3("望德堂區", "São Lázaro", "望徳堂区"),
  "大堂區": l3("大堂區", "Sé", "大堂区（Sé）"),
  "風順堂區": l3("風順堂區", "São Lourenço", "風順堂区"),
  "嘉模堂區": l3("嘉模堂區", "Nossa Senhora do Carmo", "嘉模堂区"),
  "聖方濟各堂區": l3("聖方濟各堂區", "São Francisco Xavier", "聖方済各堂区"),
};
const PARISH = TXT("fr_name", "堂區", "Parish", "堂区（フレゲジア）", { map: PARISH_NAMES });
const ZONE_ALL = mapped("zone", "統計範圍", "Area class", "集計区分", rowMap([
  ["parish", "堂區內", "Inside a parish", "堂区内"],
  ["cotai", "路氹填海區（不併入堂區）", "Cotai reclaimed area (not part of a parish)", "コタイ埋立地（堂区に含めない）"],
  ["parish_near", "堂區邊界附近", "Near a parish boundary", "堂区境界の付近"],
  ["other_land", "堂區以外陸地", "Land outside the parishes", "堂区外の陸地"],
  ["new_reclamation", "新填海區", "New reclamation", "新規埋立地"],
  ["official_unnamed", "官方未命名範圍", "Unnamed official area", "名称のない公式区域"],
  ["sea", "水域", "Water", "水域"],
  ["in_zhuhai", "位於珠海橫琴", "Located in Hengqin, Zhuhai", "珠海市横琴に所在"],
]));
/** 「堂區內」每筆都一樣、沒有資訊量，只在其他範圍才顯示。 */
const ZONE: PhField = { ...ZONE_ALL, showMissing: false, format: (v, locale) => (v === "parish" ? "" : ZONE_ALL.format!(v, locale)) };
/** 點位共用欄位。 */
const POI_FIELDS: readonly PhField[] = [NAME_PT, NAME_EN, ADDRESS, PARISH, ZONE];
const PLACE: readonly PhField[] = [PARISH, ZONE];

const moSlug = (key: string) => key.replace(/([A-Z])/g, "_$1").toLowerCase().replace(/^mo_/, "");
const SLUG_OVERRIDE: Partial<Record<MoDataKey, string>> = { moPopulation: "population_2021", moSubstations: "substations_osm" };

const D = (key: MoDataKey, o: Omit<MoLayerSpec, "key" | "file" | "sourceId" | "fetchedAt" | "srcMinzoom" | "srcMaxzoom"> & { srcMinzoom?: number }): MoLayerSpec => {
  const slug = SLUG_OVERRIDE[key] ?? moSlug(key);
  return { key, file: `mo_${slug}.pmtiles`, sourceId: `mo-${slug.replace(/_/g, "-")}`, fetchedAt: MO_FETCHED_AT, srcMinzoom: 4, srcMaxzoom: 15, ...o };
};
/** owner-data 資產名（`/api/private-research/owner-data/<asset>`）。 */
export const moAsset = (file: string): string => file.replace(/\.pmtiles$/, "").replace(/_/g, "-");

/** 單一類別的點圖層。 */
const points = (
  key: MoDataKey, id: string, count: number, color: string, label: L3, ld: L3, src: { sourceOrg: string | L3; sourceUrl: string; license: string | L3 },
  o: { fields?: readonly PhField[]; notes?: readonly L3[]; part?: Partial<PhPart> } = {},
): MoLayerSpec => D(key, {
  color, count,
  parts: [point(id, "points", constGetter("item"), { ...dots(0.7), ...o.part })],
  cats: [cat("item", ["item"], color, label.zh, label.en, label.ja)],
  title: { props: ["name"], fallback: label },
  fields: o.fields ?? POI_FIELDS,
  legendNotes: o.notes ?? [OFFICIAL_NOTE], popupNotes: [], opacity: 0.95, loading: ld, ...src,
});
/** 依 `kind` 分類的點圖層。 */
const kindPoints = (
  key: MoDataKey, id: string, count: number, rows: readonly CatRow[], label: L3, ld: L3, src: { sourceOrg: string | L3; sourceUrl: string; license: string | L3 },
  o: { fields?: readonly PhField[]; notes?: readonly L3[]; part?: Partial<PhPart>; other?: L3 } = {},
): MoLayerSpec => D(key, {
  color: rows[0]![2], count,
  parts: [point(id, "points", raw("kind"), { ...dots(0.7), ...o.part })],
  cats: catsOf(rows), ...(o.other ? { otherLabel: o.other, otherColor: GREY } : {}),
  title: { props: ["name"], fallback: label },
  fields: [kindField(rows), ...(o.fields ?? POI_FIELDS)],
  legendNotes: o.notes ?? [OFFICIAL_NOTE], popupNotes: [], opacity: 0.95, loading: ld, ...src,
});

const BANDS = ["b0", "b1", "b2", "b3", "b4"] as const;
const bandCats = (labels: readonly string[], colors: readonly string[] = SEQ5): PhCat[] => [
  ...labels.map((t, i) => idc(`b${i}`, colors[i]!, t, t, t)),
  idc("nodata", GREY, "無資料", "No data", "データなし"),
];

// ═════════════════════════ 類別定義 ═════════════════════════

const LAND_USE_ROWS: readonly CatRow[] = [
  ["H", ["H", "H2"], AMBER, "居住區", "Residential", "住居区域"],
  ["C", ["C", "C1"], ORANGE, "商業區", "Commercial", "商業区域"],
  ["TD", ["TD"], MAGENTA, "旅遊娛樂區", "Tourism and entertainment", "観光娯楽区域"],
  ["I", ["I"], VIOLET, "工業區", "Industrial", "工業区域"],
  ["EU", ["EU", "EU1", "EU2", "EU3", "EU4", "EU5", "EU6", "EU7", "EU8"], BLUE, "公用設施區", "Public facilities", "公共施設区域"],
  ["IF", ["IF", "IF1", "IF2"], CYAN, "公用基礎設施區", "Public infrastructure", "公共インフラ区域"],
  ["VE", ["VE", "VE1"], GREEN, "綠地或公共開放空間區", "Green or public open space", "緑地・公共オープンスペース"],
  ["CE", ["CE"], TEAL, "生態保護區", "Ecological protection", "生態保護区域"],
];
const HEALTH_ROWS: readonly CatRow[] = [
  ["hospital", ["醫院"], ORANGE, "醫院", "Hospital", "病院"],
  ["centre", ["衛生中心"], MAGENTA, "衛生中心", "Health centre", "衛生センター"],
  ["private", ["私人醫療機構"], BLUE, "私人醫療機構", "Private clinic", "民間医療機関"],
  ["pharmacy", ["西藥房"], TEAL, "西藥房", "Pharmacy", "薬局"],
  ["chinese", ["中藥房"], AMBER, "中藥房", "Chinese medicine shop", "漢方薬局"],
];
const SOCIAL_ROWS: readonly CatRow[] = [
  ["rehab", ["康復服務", "康復日間中心", "康復綜合服務中心"], BLUE, "康復服務", "Rehabilitation", "リハビリ"],
  ["youth", ["青年設施", "兒童及青少年服務", "青少年及家庭綜合服務中心"], AMBER, "兒童、青少年服務", "Children and youth", "児童・青少年"],
  ["family", ["家庭及社區綜合服務中心", "家庭及社區服務"], TEAL, "家庭及社區服務", "Family and community", "家庭・地域支援"],
  ["community", ["社區中心", "社區專項服務"], GREEN, "社區中心及專項服務", "Community centres and projects", "コミュニティセンター"],
  ["addiction", ["防治藥物依賴服務", "賭博失調防治服務", "賭博失調防治服務以及家庭服務"], VIOLET, "藥物依賴、賭博失調防治", "Drug and gambling disorder services", "薬物・ギャンブル依存対策"],
  ["shelter", ["社會重返服務", "緊急服務", "庇護及臨時收容中心"], MAGENTA, "重返社會、緊急及庇護", "Reintegration, emergency and shelter", "社会復帰・緊急・保護"],
];
const HUB_ROWS: readonly CatRow[] = [
  ["land", ["陸路口岸"], ORANGE, "陸路口岸", "Land border post", "陸路の出入境所"],
  ["sea", ["海路口岸／碼頭"], CYAN, "海路口岸／碼頭", "Ferry terminal", "フェリーターミナル"],
  ["air", ["機場／直升機場"], VIOLET, "機場／直升機場", "Airport or heliport", "空港・ヘリポート"],
];
const TAXI_ROWS: readonly CatRow[] = [
  ["stand", ["的士站"], AMBER, "的士站（計程車招呼站）", "Taxi stand", "タクシー乗り場"],
  ["drop", ["的士落客區"], CYAN, "的士落客區", "Taxi drop-off", "タクシー降車場"],
  ["both", ["的士上落客區"], MAGENTA, "的士上落客區", "Taxi pick-up and drop-off", "タクシー乗降場"],
];
const LRT_ROWS: readonly CatRow[] = [
  ["taipa", ["氹仔線"], CYAN, "氹仔線", "Taipa line", "タイパ線"],
  ["barra", ["媽閣段"], AMBER, "媽閣段", "Barra section", "媽閣区間"],
  ["spv", ["石排灣線"], GREEN, "石排灣線", "Seac Pai Van line", "石排湾線"],
  ["hengqin", ["橫琴線"], MAGENTA, "橫琴線", "Hengqin line", "横琴線"],
];
const POSTAL_ROWS: readonly CatRow[] = [
  ["post", ["郵政局"], ORANGE, "郵政局", "Post office", "郵便局"],
  ["box", ["郵筒"], GREEN, "郵筒", "Post box", "郵便ポスト"],
  ["gov", ["政府服務中心"], VIOLET, "政府服務中心", "Government service centre", "行政サービスセンター"],
  ["store", ["便利店"], BLUE, "便利店", "Convenience store", "コンビニ"],
  ["community", ["社區中心"], TEAL, "社區中心", "Community centre", "コミュニティセンター"],
];
const FINANCE_ROWS: readonly CatRow[] = [
  ["bank", ["銀行"], BLUE, "銀行", "Bank", "銀行"],
  ["exchange", ["找換店"], AMBER, "找換店（外幣兌換）", "Money changer", "両替店"],
];
const CUSTOMS_ROWS: readonly CatRow[] = [
  ["customs", ["海關"], BLUE, "海關", "Customs", "税関"],
  ["immigration", ["出入境"], CYAN, "出入境", "Immigration", "出入境管理"],
  ["ccac", ["廉政公署"], VIOLET, "廉政公署", "Commission Against Corruption", "汚職対策委員会"],
];
const SCHOOL_ROWS: readonly CatRow[] = [
  ["basic", ["中小幼及特教學校"], BLUE, "中小幼及特教學校", "Kindergarten to secondary and special schools", "幼小中高・特別支援学校"],
  ["higher", ["高等院校"], MAGENTA, "高等院校", "Higher education", "高等教育機関"],
];
const HOUSING_ROWS: readonly CatRow[] = [
  ["social", ["社會房屋"], ORANGE, "社會房屋", "Social housing", "社会住宅"],
  ["economic", ["經濟房屋"], CYAN, "經濟房屋", "Economic (subsidised-sale) housing", "経済住宅（分譲型公営）"],
];
const TOILET_ROWS: readonly CatRow[] = [
  ["public", ["公廁"], TEAL, "公廁", "Public toilet", "公衆トイレ"],
  ["gov", ["政府設施內（服務／活動中心等）"], VIOLET, "政府設施內", "Inside a government facility", "公共施設内"],
];
const SEWAGE_ROWS: readonly CatRow[] = [
  ["plant", ["污水處理廠"], TEAL, "污水處理廠", "Sewage treatment plant", "下水処理場"],
  ["quality", ["水質監測站"], CYAN, "水質監測站", "Water quality station", "水質観測所"],
];
const LEVEL_ROWS: readonly CatRow[] = [
  ["level", ["水位站"], BLUE, "水位站", "Water level station", "水位観測所"],
  ["quality", ["水質監測站"], CYAN, "水質監測站", "Water quality station", "水質観測所"],
];
const RECYCLE_ROWS: readonly CatRow[] = [
  ["recycle", ["資源回收點"], GREEN, "資源回收點", "Recycling point", "資源回収拠点"],
  ["refuse", ["垃圾房"], AMBER, "垃圾房", "Refuse room", "ごみ集積所"],
];
const HOTEL_ROWS: readonly CatRow[] = [
  ["gold", ["金獎"], AMBER, "金獎", "Gold", "金賞"],
  ["silver", ["銀獎"], "#cbd5e1", "銀獎", "Silver", "銀賞"],
  ["bronze", ["銅獎"], ORANGE, "銅獎", "Bronze", "銅賞"],
  ["inn", ["環保旅館獎"], TEAL, "環保旅館獎", "Green inn award", "環境配慮旅館賞"],
  ["merit", ["優良獎"], BLUE, "優良獎", "Merit", "優良賞"],
  ["cert", ["基礎證書"], GREY, "基礎證書", "Basic certificate", "基礎認定"],
];
const SPORT_ROWS: readonly CatRow[] = [
  ["venue", ["體育設施"], GREEN, "體育設施", "Sports facility", "スポーツ施設"],
  ["pool", ["游泳池"], CYAN, "游泳池", "Swimming pool", "プール"],
];
const CULTURE_ROWS: readonly CatRow[] = [
  ["museum", ["博物館"], AMBER, "博物館", "Museum", "博物館"],
  ["library", ["圖書館"], BLUE, "圖書館", "Library", "図書館"],
  ["venue", ["展演場地"], MAGENTA, "展演場地", "Exhibition or performance venue", "展示・公演施設"],
  ["creative", ["文創空間"], TEAL, "文創空間", "Creative space", "文化創意拠点"],
];
const HERITAGE_ROWS: readonly CatRow[] = [
  ["monument", ["紀念物"], ORANGE, "紀念物", "Monument", "記念物"],
  ["building", ["具建築藝術價值的樓宇"], AMBER, "具建築藝術價值的樓宇", "Building of architectural interest", "建築的価値のある建物"],
  ["ensemble", ["建築群"], MAGENTA, "建築群", "Ensemble", "建造物群"],
  ["site", ["場所"], GREEN, "場所", "Site", "場所"],
  ["bufferzone", ["緩衝區"], GREY, "緩衝區（文物逐項）", "Buffer zone (per property)", "緩衝地帯（物件ごと）"],
];
const STAY_ROWS: readonly CatRow[] = [
  ["hotel", ["酒店"], VIOLET, "酒店（飯店）", "Hotel", "ホテル"],
  ["inn", ["經濟型住宿"], CYAN, "經濟型住宿", "Budget lodging", "エコノミー宿泊施設"],
  ["food", ["餐飲"], ORANGE, "餐飲", "Restaurant", "飲食店"],
];
const SHOP_ROWS: readonly CatRow[] = [
  ["distinct", ["特色小店"], AMBER, "特色小店（特色老店）", "Distinctive shop", "特色ある老舗"],
  ["creative", ["文創據點"], TEAL, "文創據點", "Creative shop", "文化創意ショップ"],
];
const RELIGION_ROWS: readonly CatRow[] = [
  ["temple", ["廟宇"], AMBER, "廟宇", "Temple", "寺廟"],
  ["church", ["教堂"], VIOLET, "教堂", "Church", "教会"],
];
const CEMETERY_ROWS: readonly CatRow[] = [
  ["christian", ["christian"], VIOLET, "基督宗教墓園", "Christian cemetery", "キリスト教墓地"],
  ["muslim", ["muslim"], GREEN, "伊斯蘭墓園", "Muslim cemetery", "イスラム墓地"],
  ["zoroastrian", ["zoroastrian"], AMBER, "祆教（瑣羅亞斯德教）墓園", "Zoroastrian cemetery", "ゾロアスター教墓地"],
];
const ROAD_CATS: readonly PhCat[] = [
  cat("major", ["trunk", "primary", "primary_link", "secondary", "secondary_link"], ORANGE, "主要道路", "Major roads", "幹線道路", { parts: ["mo-roads-osm-line"] }),
  cat("local", ["tertiary", "tertiary_link", "unclassified", "residential", "living_street", "service", "busway", "road"], BLUE, "一般道路", "Local roads", "一般道路", { parts: ["mo-roads-osm-line"] }),
  cat("walk", ["footway", "pedestrian", "steps", "path", "corridor", "cycleway", "track", "bridleway", "ladder", "elevator", "rest_area"], TEAL, "步行與單車", "Walking and cycling", "歩行者・自転車道", { parts: ["mo-roads-osm-line"] }),
  cat("planned", ["proposed", "construction"], VIOLET, "規劃中與施工中", "Proposed and under construction", "計画中・工事中", { parts: ["mo-roads-osm-planned-line"] }),
  cat("official", ["official"], GREY, "官方道路中心線（與上列重複，不可相加）", "Official centrelines (same network; do not add up)", "公式の道路中心線（同じ道路網。合算不可）", { parts: ["mo-roads-official-line"] }),
];
const PLANNED_FILTER = ["in", ["get", "kind"], ["literal", ["proposed", "construction"]]];

// ═════════════════════════ 圖層 ═════════════════════════

export const MO_DATA_SPECS: readonly MoLayerSpec[] = [
  // ───────── 底圖、人口 ─────────
  D("moAdminBoundaries", {
    color: "#cbd5e1", count: 9,
    parts: [
      fill("mo-admin-parish-fill", "parish", 4, constGetter("parish"), { fillOpacity: 0.12 }),
      line("mo-admin-parish-line", "parish", 4, constGetter("parish")),
      fill("mo-admin-other-fill", "other_area", 4, constGetter("other"), { fillOpacity: 0.2 }),
      line("mo-admin-other-line", "other_area", 4, constGetter("other"), { dashed: true }),
    ],
    cats: [
      cat("parish", ["parish"], "#cbd5e1", "堂區界（7）", "Parish boundaries (7)", "堂区の境界（7）", { parts: ["mo-admin-parish-line", "mo-admin-parish-fill"] }),
      cat("other", ["other"], AMBER, "路氹填海區等堂區以外範圍", "Cotai reclaimed area and other non-parish land", "コタイ埋立地など堂区外", { parts: ["mo-admin-other-line", "mo-admin-other-fill"] }),
    ],
    dashLabel: null,
    title: { props: ["name", "fr_name"], fallback: l3("行政範圍", "Administrative area", "行政区域") },
    fields: [TXT("fr_name_pt", "葡文名", "Portuguese name", "ポルトガル語名"), ZONE],
    legendNotes: [l3("分母 7 堂區；另列路氹填海區（DSSCU 底圖），不併入堂區", "7 parishes form the denominator; the Cotai reclaimed area (DSSCU base map) is listed separately", "分母は 7 堂区。コタイ埋立地（DSSCU 地図）は別掲で堂区に含めない"), OFFICIAL_NOTE],
    popupNotes: [], opacity: 0.9, loading: loading("行政區界", "boundaries", "行政境界"), ...OFFICIAL(arc("ThematicMap/Freg/MapServer/0")),
  }),
  D("moBuildings", {
    color: GREY, count: 10_969, srcMinzoom: 9,
    parts: [fill("mo-buildings-fill", "building", 9, constGetter("building"), { fillOpacity: 0.65 })],
    cats: [cat("building", ["building"], GREY, "建物輪廓", "Building footprint", "建物の外形")],
    title: { props: ["name"], fallback: l3("建物", "Building", "建物") },
    fields: [NAME_PT, NAME_EN, ...PLACE],
    legendNotes: [l3("官方建物面 10,969 棟", "10,969 official building polygons", "公式の建物ポリゴン 10,969 件"), OFFICIAL_NOTE],
    popupNotes: [], opacity: 0.85, loading: loading("建物", "buildings", "建物"), ...OFFICIAL(arc("WebMap/Macau_P_new/MapServer/2")),
  }),
  D("moGazetteer", {
    color: AMBER, count: 1_410,
    parts: [
      point("mo-gazetteer-street-circle", "street", constGetter("street"), { ...dots(0.4), minzoom: 13 }),
      point("mo-gazetteer-place-circle", "place", constGetter("place"), dots(0.8)),
    ],
    cats: [
      cat("place", ["place"], AMBER, "地名（OSM 補缺，73）", "Place names (OSM gap fill, 73)", "地名（OSM 補完、73）", { parts: ["mo-gazetteer-place-circle"], radius: 5 }),
      cat("street", ["street"], GREY, "街道名（官方，放大顯示）", "Street names (official, when zoomed in)", "街路名（公式、拡大時）", { parts: ["mo-gazetteer-street-circle"], radius: 2.5 }),
    ],
    title: { props: ["name"], fallback: l3("地名", "Place name", "地名") },
    fields: [NAME_PT, NAME_EN, ...PLACE],
    legendNotes: [l3("街道名的點是代表位置，不是整條街", "A street point is a representative location, not the whole street", "街路の点は代表位置で、通り全体ではない"), OSM_NOTE],
    popupNotes: [], opacity: 0.95, loading: loading("地名", "place names", "地名"), sourceOrg: OFFICIAL_ORG, sourceUrl: arc("WebMap/Macau_P_new/MapServer/4"), license: MIXED,
  }),
  D("moPopulation", {
    color: SEQ5[2], count: 5_690,
    parts: [
      fill("mo-population-parish-fill", "parish", 4, bandGetter("population", [20_000, 40_000, 80_000, 150_000], BANDS), { maxzoom: 13, fillOpacity: 0.65 }),
      fill("mo-population-block-fill", "block", 13, bandGetter("population", [1, 50, 150, 500], BANDS), { fillOpacity: 0.75, filter: ["!=", ["get", "population"], 0] }),
    ],
    cats: [
      idc("b0", SEQ5[0], "堂區 <2 萬", "Parish <20k", "堂区 2 万未満"),
      idc("b1", SEQ5[1], "堂區 2–4 萬／街區 1–49", "Parish 20–40k / block 1–49", "堂区 2–4 万／街区 1–49"),
      idc("b2", SEQ5[2], "堂區 4–8 萬／街區 50–149", "Parish 40–80k / block 50–149", "堂区 4–8 万／街区 50–149"),
      idc("b3", SEQ5[3], "堂區 8–15 萬／街區 150–499", "Parish 80–150k / block 150–499", "堂区 8–15 万／街区 150–499"),
      idc("b4", SEQ5[4], "堂區 ≥15 萬／街區 ≥500", "Parish ≥150k / block ≥500", "堂区 15 万以上／街区 500 以上"),
      idc("nodata", GREY, "無資料", "No data", "データなし"),
    ],
    title: { props: ["name", "fr_name"], fallback: l3("2021 普查人口", "2021 census population", "2021 年センサス人口") },
    fields: [NUM("population", "人口（2021）", "Population (2021)", "人口（2021）"), ...PLACE],
    legendNotes: [l3("人口是由街區的 total 欄推定（加總與 2021 普查總人口相符）", "Population is inferred from the block layer's “total” field (the sum matches the 2021 census total)", "人口は街区の total 欄からの推定（合計は 2021 年センサス総人口と一致）"), l3("人口 0 的街區（含南灣湖等水面）不畫", "Blocks with zero population (including water such as Nam Van Lake) are not drawn", "人口 0 の街区（南湾湖などの水面を含む）は描かない"), l3("拉遠看堂區，放大看街區；路氹填海區另列", "Parishes when zoomed out, blocks when zoomed in; Cotai is listed separately", "縮小時は堂区、拡大時は街区。コタイは別掲")],
    popupNotes: [], opacity: 0.85, loading: loading("人口", "population", "人口"), ...OFFICIAL(arc("ThematicMap/C2021_Buidling/MapServer/0")),
  }),
  D("moParishExpense", {
    color: SEQ5[2], count: 7,
    parts: [fill("mo-parish-expense-fill", "parish", 4, bandGetter("monthly_household_expense_mop", [25_000, 33_000, 36_000, 42_000], BANDS), { fillOpacity: 0.65 }), line("mo-parish-expense-line", "parish", 4, constGetter("edge"))],
    cats: [...bandCats(["<25,000", "25,000–32,999", "33,000–35,999", "36,000–41,999", "≥42,000"]).map((c) => ({ ...c, parts: ["mo-parish-expense-fill"] })), cat("edge", ["edge"], "#e2e8f0", "堂區界", "Parish boundary", "堂区の境界", { parts: ["mo-parish-expense-line"] })],
    title: { props: ["name"], fallback: l3("堂區住戶開支", "Parish household expenditure", "堂区の世帯支出") },
    fields: [NUM("monthly_household_expense_mop", "每月住戶開支", "Monthly household expenditure", "世帯の月間支出", { unit: "MOP" })],
    legendNotes: [l3("單位澳門元／月；來源未載統計期", "Macanese patacas per month; the source gives no reference period", "単位はマカオ・パタカ／月。出典に対象期間の記載なし"), l3("分母 7 堂區，路氹填海區無資料", "7 parishes; no figure for the Cotai reclaimed area", "7 堂区が対象。コタイ埋立地はデータなし")],
    popupNotes: [], opacity: 0.85, loading: loading("住戶開支", "household expenditure", "世帯支出"), ...OFFICIAL(arc("ThematicMap/Freg_stats/MapServer/0")),
  }),
  // ───────── 交通 ─────────
  D("moRoads", {
    color: BLUE, count: 15_093,
    parts: [
      line("mo-roads-official-line", "official_centerline", 9, constGetter("official")),
      line("mo-roads-osm-line", "osm_highway", 9, raw("kind"), { filter: ["!", PLANNED_FILTER], lineWidth: { trunk: [1.6, 4], primary: [1.6, 4], primary_link: [1, 2.5], secondary: [1.3, 3.2], secondary_link: [0.8, 2], tertiary: [1, 2.6], residential: [0.7, 2], service: [0.5, 1.4], footway: [0.4, 1.1], steps: [0.4, 1.1] } }),
      line("mo-roads-osm-planned-line", "osm_highway", 9, raw("kind"), { filter: PLANNED_FILTER, dashed: true }),
    ],
    cats: ROAD_CATS, dashLabel: null,
    otherLabel: l3("其他道路", "Other ways", "その他の道"), otherColor: GREY,
    title: { props: ["name"], fallback: l3("道路", "Road", "道路") },
    fields: [NAME_PT, mapped("source", "來源", "Source", "出典", rowMap([["official", "官方中心線", "Official centreline", "公式中心線"], ["osm", "OSM 補缺", "OSM gap fill", "OSM 補完"]])), ...PLACE],
    legendNotes: [l3("分類道路取自 OpenStreetMap（OSM 補缺：道路等級）；官方中心線預設關閉", "Road classes come from OpenStreetMap (gap fill); official centrelines are off by default", "道路の等級は OpenStreetMap（補完）。公式中心線は初期状態で非表示"), OFFICIAL_NOTE],
    popupNotes: [], opacity: 0.9, loading: loading("道路", "roads", "道路"), sourceOrg: OFFICIAL_ORG, sourceUrl: arc("WebMap/Macau_P_new/MapServer/4"), license: MIXED,
  }),
  D("moLrt", {
    color: CYAN, count: 29,
    parts: [line("mo-lrt-line", "line", 4, constGetter("track"), { lineWidth: { track: [2.5, 4] } }), point("mo-lrt-station-circle", "station", raw("kind"), {})],
    cats: [cat("track", ["track"], "#e2e8f0", "輕軌路線", "LRT track", "LRT の線路", { parts: ["mo-lrt-line"] }), ...catsOf(LRT_ROWS).map((c) => ({ ...c, parts: ["mo-lrt-station-circle"], radius: 6 }))],
    title: { props: ["name"], fallback: l3("澳門輕軌", "Macau Light Rapid Transit", "マカオ LRT") },
    fields: [{ ...kindField(LRT_ROWS), showMissing: false }, NAME_PT, NAME_EN, TXT("station_code", "站碼", "Station code", "駅番号", { kind: "code" }), ...PLACE],
    legendNotes: [l3("橫琴線的橫琴站位於珠海", "The Hengqin line terminus is located in Zhuhai", "横琴線の横琴駅は珠海市にある"), OFFICIAL_NOTE],
    popupNotes: [], opacity: 0.95, loading: loading("輕軌", "LRT", "LRT"), ...OFFICIAL(arc("ThematicMap/LRT_Routing_20241204/MapServer/1")),
  }),
  kindPoints("moTransportHubs", "mo-transport-hubs-circle", 11, HUB_ROWS, l3("口岸與碼頭", "Border post or terminal", "出入境所・ターミナル"), loading("口岸與碼頭", "transport hubs", "交通拠点"), OFFICIAL(poi(44)), { part: { small: false }, notes: [l3("含橫琴口岸澳門口岸區", "Includes the Macao port area of Hengqin Port", "横琴口岸のマカオ側区域を含む"), OFFICIAL_NOTE] }),
  D("moCarparks", {
    color: BLUE, count: 96,
    parts: [
      fill("mo-carparks-area-fill", "underground_area", 4, raw("kind"), { fillOpacity: 0.5 }),
      point("mo-carparks-circle", "points", constGetter("item"), dots(0.7)),
    ],
    cats: [
      cat("item", ["item"], BLUE, "停車場", "Car park", "駐車場", { parts: ["mo-carparks-circle"] }),
      cat("area_parking", ["停車場"], TEAL, "地下停車場範圍", "Underground car park area", "地下駐車場の区域", { parts: ["mo-carparks-area-fill"] }),
      cat("area_bus", ["地下客運總站"], VIOLET, "地下客運總站範圍", "Underground bus terminus area", "地下バスターミナルの区域", { parts: ["mo-carparks-area-fill"] }),
    ],
    title: { props: ["name"], fallback: l3("停車場", "Car park", "駐車場") },
    fields: [mapped("kind", "類型", "Type", "種別", rowMap([["停車場", "地下停車場", "Underground car park", "地下駐車場"], ["地下客運總站", "地下客運總站", "Underground bus terminus", "地下バスターミナル"]])), ...POI_FIELDS].map((f) => (f.prop === "kind" ? { ...f, showMissing: false } : f)),
    legendNotes: [l3("面為官方圖資的地下停車場與地下客運總站範圍", "Polygons are underground car park and bus terminus areas from official maps", "ポリゴンは公式地図の地下駐車場・地下バスターミナルの区域"), l3("面與點可能是同一座，不可相加", "An area and a point may be the same facility; do not add them up", "面と点は同じ施設の場合があり、合算できない"), OFFICIAL_NOTE],
    popupNotes: [], opacity: 0.95, loading: loading("停車場", "car parks", "駐車場"), ...OFFICIAL(poi(8)),
  }),
  kindPoints("moTaxiStands", "mo-taxi-stands-circle", 83, TAXI_ROWS, l3("的士站點", "Taxi point", "タクシー乗降場"), loading("的士站", "taxi stands", "タクシー乗り場"), OFFICIAL(poi(43)), { notes: [l3("含橫琴口岸澳門口岸區", "Includes the Macao port area of Hengqin Port", "横琴口岸のマカオ側区域を含む"), OFFICIAL_NOTE] }),
  D("moVehicleOverpass", {
    color: ORANGE, count: 106,
    parts: [fill("mo-vehicle-overpass-fill", "structure", 4, constGetter("structure"), { fillOpacity: 0.8, lowZoomHalo: { maxzoom: 13 } })],
    cats: [cat("structure", ["structure"], ORANGE, "行車天橋與跨線結構", "Vehicle flyovers and structures", "車道の高架・跨線構造")],
    title: { props: ["name"], fallback: l3("行車天橋", "Vehicle flyover", "車道高架橋") },
    fields: [TXT("bridge_id", "結構編號", "Structure ID", "構造物番号", { kind: "code" }), ...PLACE],
    legendNotes: [OFFICIAL_NOTE], popupNotes: [], opacity: 0.9, loading: loading("行車天橋", "vehicle flyovers", "車道高架橋"), ...OFFICIAL(arc("ThematicMap/OverCrossing/MapServer/1")),
  }),
  D("moPedestrianOverpass", {
    color: TEAL, count: 207,
    parts: [
      fill("mo-pedestrian-overpass-fill", "overpass", 4, constGetter("overpass"), { fillOpacity: 0.85, lowZoomHalo: { maxzoom: 14 } }),
    ],
    cats: [cat("overpass", ["overpass"], TEAL, "行人天橋", "Footbridges", "歩道橋", { parts: ["mo-pedestrian-overpass-fill"] })],
    title: { props: ["name"], fallback: l3("行人天橋", "Footbridge", "歩道橋") },
    fields: [NAME_PT, ...PLACE],
    legendNotes: [OFFICIAL_NOTE], popupNotes: [], opacity: 0.9, loading: loading("行人天橋", "footbridges", "歩道橋"), ...OFFICIAL(arc("ThematicMap/OverCrossing/MapServer/0")),
  }),
  // ───────── 能源 ─────────
  D("moPowerPlants", {
    color: AMBER, count: 3,
    parts: [point("mo-power-plants-circle", "points", raw("fuel"), {})],
    cats: [cat("gas", ["Gas"], AMBER, "燃氣", "Gas", "ガス", { radius: 8 }), cat("oil", ["Oil"], ORANGE, "燃油", "Oil", "石油", { radius: 8 })],
    title: { props: ["name"], fallback: l3("發電廠", "Power plant", "発電所") },
    fields: [
      mapped("fuel", "燃料", "Fuel", "燃料", rowMap([["Gas", "燃氣", "Gas", "ガス"], ["Oil", "燃油", "Oil", "石油"]])), NUM("capacity_mw", "裝置容量（2021 舊版）", "Capacity (2021 edition)", "設備容量（2021 年版）", { unit: "MW", digits: 0 }),
      TXT("commissioning_year", "商轉年", "Commissioned", "運転開始", { kind: "year" }),
      mapped("location_status", "座標狀態", "Location status", "座標の状態", rowMap([["inferred_from_osm_site", "推定（依 OpenStreetMap 澳電用地範圍）", "Estimated from the CEM site in OpenStreetMap", "推定（OpenStreetMap の CEM 用地から）"], ["replaced_by_osm", "改用 OSM 位置", "Replaced with OSM position", "OSM の位置に置換"], ["unverified_2decimal", "原座標僅兩位小數", "Original position given to 2 decimals only", "元の座標は小数 2 桁のみ"]])),
      ...PLACE,
    ],
    legendNotes: [l3("澳門發電廠位置為推定；路環 A、B 兩廠同一廠區、點重疊；2021 年版資料，是否仍運轉未核對", "Plant positions in Macau are estimates; Coloane A and B share one site and their points overlap; 2021 edition, current operation not verified", "マカオの発電所の位置は推定。コロアネ A・B は同一敷地で点が重なる。2021 年版で、現在の稼働は未確認")],
    popupNotes: [], opacity: 0.95, loading: loading("發電廠", "power plants", "発電所"),
    sourceOrg: "WRI Global Power Plant Database v1.3", sourceUrl: "https://github.com/wri/global-power-plant-database", license: l3("CC BY 4.0（屬性）；校正座標 ODbL 1.0", "CC BY 4.0 (attributes); corrected positions ODbL 1.0", "属性は CC BY 4.0、補正座標は ODbL 1.0"),
  }),
  points("moSubstations", "mo-substations-circle", 72, VIOLET, l3("變電站（OSM 補缺・僅變電站）", "Substation (OSM gap fill, substations only)", "変電所（OSM 補完・変電所のみ）"), loading("變電站", "substations", "変電所"), { sourceOrg: OSM_ORG, sourceUrl: "https://download.geofabrik.de/asia/china/macau.html", license: ODBL }, { part: { hollow: { label: l3("OSM 補缺", "OSM gap fill", "OSM 補完") } }, fields: [NAME_PT, NAME_EN, ...PLACE], notes: [l3("OSM 補缺・僅變電站；不含輸電線與電廠", "OSM gap fill, substations only; no power lines or plants", "OSM 補完・変電所のみ。送電線と発電所は含まない"), OSM_NOTE] }),
  points("moFuelStations", "mo-fuel-stations-circle", 22, ORANGE, l3("加油站", "Fuel station", "ガソリンスタンド"), loading("加油站", "fuel stations", "ガソリンスタンド"), OFFICIAL(poi(18)), { part: { small: false } }),
  // ───────── 土地利用 ─────────
  D("moLandUse", {
    color: AMBER, count: 204,
    parts: [
      fill("mo-land-use-master-fill", "master_plan", 4, raw("kind"), { fillOpacity: 0.55 }),
      line("mo-land-use-detailed-line", "detailed_plan", 13, raw("kind")),
      fill("mo-land-use-detailed-fill", "detailed_plan", 13, raw("kind"), { fillOpacity: 0 }),
    ],
    cats: catsOf(LAND_USE_ROWS),
    title: { props: ["name", "lot"], fallback: l3("規劃用途", "Planned land use", "計画用途") },
    fields: [kindField(LAND_USE_ROWS), TXT("lot", "地段", "Lot", "区画番号"), TXT("plan_area", "詳細規劃區", "Detailed plan area", "詳細計画区域"), ...PLACE],
    legendNotes: [l3("規劃用途，不是現況", "Planned use, not current use", "計画上の用途で現状ではない"), l3("詳細規劃目前只有東區-2（放大顯示輪廓），其他區＝尚未涵蓋", "Detailed plans exist only for East District 2 (outlines when zoomed in); elsewhere not covered", "詳細計画は東区-2 のみ（拡大時に輪郭表示）。他の地区は未収録"), OFFICIAL_NOTE],
    popupNotes: [], opacity: 0.85, loading: loading("規劃用途", "land-use plan", "土地利用計画"), ...OFFICIAL(arc("Cadastre_Project/Plano_Director_v2/MapServer/2")),
  }),
  D("moPlanningConditions", {
    color: VIOLET, count: 2_040, srcMinzoom: 9,
    parts: [
      line("mo-planning-conditions-line", "parcel", 11, constGetter("parcel"), { lineWidth: { parcel: [0.6, 1.4] } }),
      fill("mo-planning-conditions-fill", "parcel", 11, constGetter("parcel"), { fillOpacity: 0.15 }),
    ],
    cats: [cat("parcel", ["parcel"], VIOLET, "已有規劃條件圖的地塊", "Parcels with a planning condition plan", "都市計画条件図のある区画")],
    title: { props: [], fallback: l3("規劃條件圖地塊", "Planning condition parcel", "計画条件図の区画") },
    fields: [TXT("date", "圖則日期", "Plan date", "図面の日付"), ...PLACE],
    legendNotes: [l3("地塊範圍 2,040 筆，不含條件內容", "2,040 parcel outlines; the conditions themselves are not included", "区画の輪郭 2,040 件。条件の内容は含まない"), OFFICIAL_NOTE],
    popupNotes: [], opacity: 0.85, loading: loading("規劃條件圖", "planning condition parcels", "計画条件区画"), ...OFFICIAL(arc("Cadastre_Project/PCU/MapServer/1")),
  }),
  D("moReclamation", {
    color: CYAN, count: 214,
    parts: [
      fill("mo-reclamation-year-fill", "land_by_year", 4, constGetter("year"), { fillOpacity: 0.55 }),
      line("mo-reclamation-year-line", "land_by_year", 4, constGetter("year")),
      fill("mo-reclamation-new-fill", "new_reclamation", 4, constGetter("new"), { fillOpacity: 0.4 }),
      line("mo-reclamation-new-line", "new_reclamation", 4, constGetter("new"), { dashed: true }),
    ],
    cats: [
      cat("year", ["year"], CYAN, "所選年份的陸地範圍", "Land extent in the selected year", "選択した年の陸地", { parts: ["mo-reclamation-year-fill", "mo-reclamation-year-line"] }),
      cat("new", ["new"], AMBER, "新城填海區", "New Urban Zone reclamation", "新都市区の埋立地", { parts: ["mo-reclamation-new-fill", "mo-reclamation-new-line"] }),
    ],
    dashLabel: null,
    title: { props: ["name", "year"], fallback: l3("填海與陸地範圍", "Reclamation and land extent", "埋立と陸地の範囲") },
    fields: [TXT("year", "年份", "Year", "年", { kind: "year" }), ...PLACE],
    legendNotes: [l3("年份層一次只顯示一個年份（在面板選），不是逐年新增面積", "Only one year is shown at a time (pick it in the panel); each year is the whole extent, not the yearly addition", "年は一度に 1 つだけ表示（パネルで選択）。各年は全体の範囲で、その年の増分ではない"), l3("1912–2023 共 32 個年份", "32 years between 1912 and 2023", "1912～2023 の 32 年分"), OFFICIAL_NOTE],
    popupNotes: [], opacity: 0.85, loading: loading("填海範圍", "reclamation", "埋立地"), ...OFFICIAL(arc("ThematicMap/evol_v2/MapServer")),
  }),
  D("moIndustrial", {
    color: MAGENTA, count: 196,
    parts: [
      fill("mo-industrial-planned-fill", "planned", 4, constGetter("planned"), { fillOpacity: 0.55, lowZoomHalo: { maxzoom: 13 } }),
      fill("mo-industrial-osm-fill", "osm_landuse", 9, constGetter("osm"), { fillOpacity: 0.65, lowZoomHalo: { maxzoom: 14 } }),
    ],
    cats: [
      cat("planned", ["planned"], MAGENTA, "規劃工業區（官方，3）", "Planned industrial zone (official, 3)", "計画工業区域（公式、3）", { parts: ["mo-industrial-planned-fill"] }),
      cat("osm", ["osm"], AMBER, "現況工業用地（OSM 補缺）", "Current industrial land (OSM gap fill)", "現況の工業用地（OSM 補完）", { parts: ["mo-industrial-osm-fill"] }),
    ],
    title: { props: ["name", "kind_name"], fallback: l3("工業用地", "Industrial land", "工業用地") },
    fields: [kindField([
      ["p", ["I"], MAGENTA, "規劃工業區", "Planned industrial zone", "計画工業区域"], ["i", ["industrial"], AMBER, "工業用地", "Industrial land", "工業用地"], ["f", ["factory"], AMBER, "工廠", "Factory", "工場"],
      ["s", ["scrap_yard"], AMBER, "廢料場", "Scrap yard", "スクラップ置場"], ["h", ["slaughterhouse"], AMBER, "屠場", "Slaughterhouse", "と畜場"], ["t", ["port"], AMBER, "港口作業區", "Port area", "港湾区域"],
      ["o", ["oil"], AMBER, "油庫", "Oil depot", "油槽所"], ["w", ["power"], AMBER, "電力用地", "Power site", "電力用地"],
    ]), NAME_PT, ...PLACE],
    legendNotes: [l3("規劃用途與現況是兩回事，不可相加", "Planned and current use are different things; do not add them up", "計画用途と現況は別物で合算できない"), l3("沒有廠商登記資料", "No company registry data", "事業者の登録データはない"), OSM_NOTE],
    popupNotes: [], opacity: 0.85, loading: loading("工業用地", "industrial land", "工業用地"), sourceOrg: OFFICIAL_ORG, sourceUrl: arc("Cadastre_Project/Plano_Director_v2/MapServer/2"), license: MIXED,
  }),
  // ───────── 公共服務、金融 ─────────
  kindPoints("moPostalServices", "mo-postal-services-circle", 185, POSTAL_ROWS, l3("郵政與便民據點", "Postal or public service point", "郵便・生活サービス"), loading("郵政與便民據點", "postal and service points", "郵便・生活サービス"),
    { sourceOrg: OFFICIAL_ORG, sourceUrl: poi(7), license: MIXED },
    { part: { hollow: { when: ["==", ["get", "source"], "osm"], js: (p) => p.source === "osm", label: l3("OSM 補缺（空心）", "OSM gap fill (hollow)", "OSM 補完（中抜き）") } }, notes: [l3("空心點＝OSM 補缺（177 處），實心＝官方（8 處）", "Hollow points are OSM gap fill (177); solid points are official (8)", "中抜きは OSM 補完（177）、塗りは公式（8）"), OSM_NOTE] }),
  kindPoints("moToilets", "mo-toilets-circle", 193, TOILET_ROWS, l3("公廁", "Public toilet", "公衆トイレ"), loading("公廁", "public toilets", "公衆トイレ"), OFFICIAL(poi(41))),
  kindPoints("moFinance", "mo-finance-circle", 226, FINANCE_ROWS, l3("金融據點", "Financial service", "金融拠点"), loading("金融據點", "financial services", "金融拠点"), OFFICIAL(poi(6))),
  // ───────── 水、防災 ─────────
  kindPoints("moWaterSewage", "mo-water-sewage-circle", 8, SEWAGE_ROWS, l3("污水與水質設施", "Sewage and water quality site", "下水・水質施設"), loading("污水設施", "sewage facilities", "下水施設"), OFFICIAL(poi(31)), { part: { small: false } }),
  kindPoints("moWaterLevelStations", "mo-water-level-stations-circle", 22, LEVEL_ROWS, l3("水位監測站", "Water monitoring station", "水位観測所"), loading("水位站", "water level stations", "水位観測所"), OFFICIAL(poi(37)), { part: { small: false }, notes: [l3("只有站位，沒有觀測值", "Station locations only; no readings", "観測地点の位置のみで観測値はない"), OFFICIAL_NOTE] }),
  D("moStormSurgeZones", {
    color: ORANGE, count: 25,
    parts: [fill("mo-storm-surge-zones-fill", "zone", 4, constGetter("zone"), { fillOpacity: 0.25 }), line("mo-storm-surge-zones-line", "zone", 4, constGetter("zone"))],
    cats: [cat("zone", ["zone"], ORANGE, "風暴潮警告分區", "Storm surge warning zone", "高潮警報の区域区分")],
    title: { props: ["name"], fallback: l3("風暴潮警告分區", "Storm surge warning zone", "高潮警報区域") },
    fields: [
      NAME_PT,
      ...([["population", "分區人口", "Population", "区域の人口"], ["households", "住戶數", "Households", "世帯数"], ["elderly", "長者人數", "Elderly residents", "高齢者数"]] as const).map(([prop, zh, en, ja]): PhField => ({
        prop, label: l3(zh, en, ja), showMissing: true,
        format: (v, locale) => (Number(v) > 0 ? Number(v).toLocaleString("en-US") : locale === "en" ? "No data" : locale === "ja" ? "データなし" : "無資料"),
      })),
      ...PLACE,
    ],
    legendNotes: [l3("警告分區，不是淹水範圍", "Warning zones, not flood extents", "警報の区域区分で浸水範囲ではない"), l3("人口等欄位為 0 代表無資料", "A zero in the population fields means no data", "人口などの 0 はデータなしを意味する"), OFFICIAL_NOTE],
    popupNotes: [], opacity: 0.85, loading: loading("風暴潮分區", "storm surge zones", "高潮警報区域"), ...OFFICIAL(arc("ThematicMap/StormSurge_Red/MapServer/0")),
  }),
  points("moShelters", "mo-shelters-circle", 17, GREEN, l3("避險中心", "Emergency shelter", "避難センター"), loading("避險中心", "shelters", "避難所"), OFFICIAL(arc("WebMap/Emergency_POI/MapServer/2")), { part: { small: false } }),
  D("moSlopes", {
    color: ORANGE, count: 293, srcMinzoom: 9,
    parts: [fill("mo-slopes-fill", "slope", 9, raw("risk_level"), { fillOpacity: 0.8, lowZoomHalo: { maxzoom: 14 } })],
    cats: [cat("r1", ["1"], AMBER, "風險等級 1", "Risk level 1", "リスク区分 1"), cat("r2", ["2"], ORANGE, "風險等級 2", "Risk level 2", "リスク区分 2"), cat("r3", ["3"], MAGENTA, "風險等級 3", "Risk level 3", "リスク区分 3")],
    title: { props: ["slope_id"], fallback: l3("斜坡", "Slope", "斜面") },
    fields: [TXT("slope_id", "斜坡編號", "Slope ID", "斜面番号", { kind: "code" }), TXT("risk_level", "風險等級", "Risk level", "リスク区分"), TXT("observed", "觀測日期", "Observed", "調査日"), ...PLACE],
    legendNotes: [l3("斜坡風險等級 1–3，官方未說明高低方向", "Risk levels 1–3; the source does not say which end is higher", "リスク区分 1～3。どちらが高いかは公式に説明がない"), OFFICIAL_NOTE],
    popupNotes: [], opacity: 0.9, loading: loading("斜坡", "slopes", "斜面"), ...OFFICIAL(arc("Cadastre_Project/Slope/MapServer/0")),
  }),
  D("moEarthquakes", {
    color: MAGENTA, count: 5,
    parts: [point("mo-earthquakes-circle", "points", constGetter("quake"), { minzoom: 4, size: { prop: "mag", title: l3("規模", "Magnitude", "マグニチュード"), bands: [{ min: 0, radius: 5, label: "<4.5" }, { min: 4.5, radius: 8, label: "4.5–4.9" }, { min: 5, radius: 11, label: "≥5.0" }] }, largeOnTop: { fillOpacity: 0.6 } })],
    cats: [cat("quake", ["quake"], MAGENTA, "地震震央", "Earthquake epicentre", "震央")],
    title: { props: ["place"], fallback: l3("地震", "Earthquake", "地震") },
    fields: [NUM("mag", "規模", "Magnitude", "マグニチュード", { digits: 1 }), NUM("depth_km", "深度", "Depth", "深さ", { digits: 1, unit: "km" }), TXT("date", "日期", "Date", "日付")],
    legendNotes: [l3("震央都在澳門境外（半徑 150 公里內，5 筆）", "All epicentres are outside Macau (within 150 km; 5 events)", "震央はすべてマカオの外（半径 150 km 以内、5 件）")],
    popupNotes: [], opacity: 0.9, loading: loading("地震", "earthquakes", "地震"),
    sourceOrg: "USGS Earthquake Catalog", sourceUrl: "https://earthquake.usgs.gov/fdsnws/event/1/", license: l3("公有領域", "Public domain", "パブリックドメイン"),
  }),
  D("moFloodWorks", {
    color: CYAN, count: 14,
    parts: [
      fill("mo-flood-works-fill", "area", 4, constGetter("work"), { fillOpacity: 0.4, lowZoomHalo: { maxzoom: 13 } }),
      point("mo-flood-works-circle", "points", constGetter("work"), {}),
    ],
    cats: [cat("work", ["work"], CYAN, "防災減災工程（範圍與位置）", "Flood-mitigation works (areas and sites)", "防災・減災工事（範囲と位置）", { radius: 6 })],
    title: { props: ["name"], fallback: l3("防災工程", "Flood-mitigation project", "防災工事") },
    fields: [NAME_PT, TXT("department", "主辦單位", "Department", "担当部局"), TXT("url", "官方頁面", "Official page", "公式ページ", { kind: "link" }), ...PLACE],
    legendNotes: [l3("工程項目的位置，不代表已完工或保護範圍", "Project locations; not completion status or protected areas", "工事の位置であり、完成状況や防護範囲ではない"), OFFICIAL_NOTE],
    popupNotes: [], opacity: 0.9, loading: loading("防災工程", "flood works", "防災工事"), ...OFFICIAL(arc("ThematicMap/Disaster_projects/MapServer/0")),
  }),
  // ───────── 公共安全 ─────────
  points("moPolice", "mo-police-circle", 24, BLUE, l3("保安部隊及警務單位", "Police and security forces", "警察・保安部隊"), loading("警務單位", "police sites", "警察施設"), OFFICIAL(poi(26))),
  points("moFireStations", "mo-fire-stations-circle", 10, ORANGE, l3("消防局及行動站", "Fire station", "消防署"), loading("消防局", "fire stations", "消防署"), OFFICIAL(poi(27)), { part: { small: false } }),
  points("moJustice", "mo-justice-circle", 17, VIOLET, l3("司法機關", "Justice institution", "司法機関"), loading("司法機關", "justice institutions", "司法機関"), OFFICIAL(poi(7)), { part: { small: false } }),
  kindPoints("moCustomsImmigration", "mo-customs-immigration-circle", 30, CUSTOMS_ROWS, l3("海關、出入境與廉政單位", "Customs, immigration or anti-corruption office", "税関・出入境・汚職対策"), loading("海關與出入境", "customs and immigration", "税関・出入境"), OFFICIAL(poi(25)), { notes: [l3("含橫琴口岸澳門口岸區", "Includes the Macao port area of Hengqin Port", "横琴口岸のマカオ側区域を含む"), OFFICIAL_NOTE] }),
  // ───────── 醫療、社福、教育、住宅 ─────────
  kindPoints("moHealth", "mo-health-circle", 1_033, HEALTH_ROWS, l3("醫療據點", "Health facility", "医療施設"), loading("醫療院所", "health facilities", "医療施設"), OFFICIAL(poi(1))),
  points("moElderlyServices", "mo-elderly-services-circle", 70, AMBER, l3("長者服務設施", "Elderly service", "高齢者サービス"), loading("長者服務", "elderly services", "高齢者サービス"), OFFICIAL(poi(54))),
  points("moChildcare", "mo-childcare-circle", 52, TEAL, l3("托兒所", "Nursery", "保育所"), loading("托兒所", "nurseries", "保育所"), OFFICIAL(poi(30))),
  kindPoints("moSocialServices", "mo-social-services-circle", 143, SOCIAL_ROWS, l3("社會服務設施", "Social service", "社会福祉施設"), loading("社會服務設施", "social services", "社会福祉施設"), OFFICIAL(poi(21)), { other: l3("未標類別", "Unclassified", "区分なし") }),
  kindPoints("moSchools", "mo-schools-circle", 144, SCHOOL_ROWS, l3("學校", "School", "学校"), loading("學校", "schools", "学校"), OFFICIAL(poi(15))),
  kindPoints("moPublicHousing", "mo-public-housing-circle", 79, HOUSING_ROWS, l3("公共房屋", "Public housing", "公営住宅"), loading("公共房屋", "public housing", "公営住宅"), OFFICIAL(poi(47))),
  points("moMarkets", "mo-markets-circle", 8, GREEN, l3("街市（傳統市場）", "Municipal market", "公設市場"), loading("街市", "markets", "市場"), OFFICIAL(poi(13)), { part: { small: false } }),
  // ───────── 環境、生態 ─────────
  points("moWeatherStations", "mo-weather-stations-circle", 17, CYAN, l3("氣象站", "Weather station", "気象観測所"), loading("氣象站", "weather stations", "気象観測所"), OFFICIAL(poi(36)), { part: { small: false }, notes: [l3("只有站位，沒有觀測值", "Station locations only; no readings", "観測地点の位置のみで観測値はない"), OFFICIAL_NOTE] }),
  points("moNoiseStations", "mo-noise-stations-circle", 7, MAGENTA, l3("噪音監測站", "Noise monitoring station", "騒音観測所"), loading("噪音監測站", "noise stations", "騒音観測所"), OFFICIAL(poi(35)), { part: { small: false }, notes: [l3("只有站位，沒有觀測值", "Station locations only; no readings", "観測地点の位置のみで観測値はない"), OFFICIAL_NOTE] }),
  kindPoints("moRecycling", "mo-recycling-circle", 416, RECYCLE_ROWS, l3("回收與垃圾設施", "Recycling or refuse point", "リサイクル・ごみ施設"), loading("回收點", "recycling points", "回収拠点"), OFFICIAL(poi(39))),
  points("moWasteFacilities", "mo-waste-facilities-circle", 3, AMBER, l3("焚化及廢物處理設施", "Incineration and waste facility", "焼却・廃棄物処理施設"), loading("廢物處理設施", "waste facilities", "廃棄物処理施設"), OFFICIAL(poi(32)), { part: { small: false } }),
  kindPoints("moEcoHotels", "mo-eco-hotels-circle", 32, HOTEL_ROWS, l3("環保酒店（環保飯店）", "Green hotel award", "環境配慮ホテル"), loading("環保酒店", "green hotels", "環境配慮ホテル"),
    { sourceOrg: l3("澳門環境保護局（得獎酒店名單 2025）", "Macao Environmental Protection Bureau (2025 award list)", "マカオ環境保護局（2025 年受賞リスト）"), sourceUrl: "https://www.dspa.gov.mo/h_award.aspx", license: l3("僅限非商業使用，須註明來源", "Non-commercial use only, with attribution", "非商用のみ・出典表示必須") },
    { part: { small: false }, fields: [NAME_PT, TXT("award_year", "得獎年度", "Award year", "受賞年", { kind: "year" }), ADDRESS, ...PLACE], notes: [l3("僅限非商業使用", "Non-commercial use only", "非商用のみ"), l3("環保局得獎名單接官方酒店位置", "Award list joined to official hotel locations", "受賞リストを公式のホテル位置に結合")] }),
  D("moSpeciesGrid", {
    color: SEQ5[2], count: 284, srcMinzoom: 9,
    parts: [fill("mo-species-grid-fill", "cell", 9, bandGetter("records", [5, 20, 100, 1_000], BANDS), { fillOpacity: 0.6 })],
    cats: bandCats(["1–4", "5–19", "20–99", "100–999", "≥1,000"]),
    title: { props: [], fallback: l3("物種紀錄格", "Species record cell", "生物記録メッシュ") },
    fields: [NUM("records", "紀錄筆數", "Records", "記録数"), NUM("species", "物種數", "Species", "種数"), TXT("year_min", "最早年", "Earliest year", "最初の年", { kind: "year" }), TXT("year_max", "最晚年", "Latest year", "最新の年", { kind: "year" }), ...PLACE],
    legendNotes: [l3("紀錄筆數反映調查熱度；空格代表沒有紀錄，不是沒有生物", "Counts reflect survey effort; an empty cell means no records, not no wildlife", "件数は調査の多さを反映。空白は記録なしで、生物がいないことではない")],
    popupNotes: [], opacity: 0.85, loading: loading("物種紀錄", "species records", "生物記録"),
    sourceOrg: "GBIF occurrence data", sourceUrl: "https://www.gbif.org/occurrence/search?country=MO", license: l3("CC BY 4.0（含 CC0）", "CC BY 4.0 (includes CC0)", "CC BY 4.0（CC0 を含む）"),
  }),
  D("moTreeCover", {
    color: GREEN, count: 446, srcMinzoom: 9,
    parts: [fill("mo-tree-cover-fill", "cover", 9, constGetter("tree"), { fillOpacity: 0.55 })],
    cats: [cat("tree", ["tree"], GREEN, "樹木覆蓋（衛星分類）", "Tree cover (satellite class)", "樹木被覆（衛星分類）")],
    title: { props: [], fallback: l3("樹木覆蓋", "Tree cover", "樹木被覆") },
    fields: [NUM("area_m2", "面積", "Area", "面積", { unit: "m²", digits: 0 }), ...PLACE],
    legendNotes: [SATELLITE_NOTE], popupNotes: [], opacity: 0.85, loading: loading("樹木覆蓋", "tree cover", "樹木被覆"), ...WORLDCOVER,
  }),
  D("moWetlands", {
    color: TEAL, count: 9, srcMinzoom: 9,
    parts: [fill("mo-wetlands-fill", "cover", 9, constGetter("wetland"), { fillOpacity: 0.8, lowZoomHalo: { maxzoom: 14 } })],
    cats: [cat("wetland", ["wetland"], TEAL, "草本濕地（衛星分類）", "Herbaceous wetland (satellite class)", "草本湿地（衛星分類）")],
    title: { props: [], fallback: l3("草本濕地", "Herbaceous wetland", "草本湿地") },
    fields: [NUM("area_m2", "面積", "Area", "面積", { unit: "m²", digits: 0 })],
    legendNotes: [SATELLITE_NOTE, l3("9 塊，不是法定濕地清冊", "9 patches; not an official wetland register", "9 区画。法定の湿地台帳ではない")], popupNotes: [], opacity: 0.9, loading: loading("濕地", "wetlands", "湿地"), ...WORLDCOVER,
  }),
  D("moSoil", {
    color: SEQ5[2], count: 109, srcMinzoom: 9,
    parts: [fill("mo-soil-fill", "cell", 9, bandGetter("ph_h2o", [5.2, 5.4, 5.6, 5.8], BANDS), { fillOpacity: 0.55 })],
    cats: bandCats(["pH <5.2", "pH 5.2–5.3", "pH 5.4–5.5", "pH 5.6–5.7", "pH ≥5.8"]),
    title: { props: [], fallback: l3("表土（模型值）", "Topsoil (modelled)", "表土（モデル値）") },
    fields: [NUM("ph_h2o", "表土酸鹼值 pH", "Topsoil pH", "表土 pH", { digits: 1 }), NUM("organic_carbon_stock_t_ha", "有機碳儲量", "Organic carbon stock", "有機炭素貯留量", { unit: "t/ha", digits: 1 }), ...PLACE],
    legendNotes: [l3("土壤是模型值（SoilGrids），不是實測", "Soil values are modelled (SoilGrids), not measured", "土壌はモデル値（SoilGrids）で実測ではない"), l3("格子沒有值＝未涵蓋", "A cell with no value is not covered", "値のないメッシュは未収録")],
    popupNotes: [], opacity: 0.85, loading: loading("土壤", "soil", "土壌"), sourceOrg: "ISRIC SoilGrids 2.0", sourceUrl: "https://soilgrids.org/", license: CCBY4,
  }),
  // ───────── 休閒、文化、觀光、宗教 ─────────
  kindPoints("moSports", "mo-sports-circle", 45, SPORT_ROWS, l3("運動場地", "Sports site", "スポーツ施設"), loading("運動場地", "sports sites", "スポーツ施設"), OFFICIAL(poi(19))),
  points("moParks", "mo-parks-circle", 110, GREEN, l3("公園與花園", "Park or garden", "公園・庭園"), loading("公園", "parks", "公園"), OFFICIAL(poi(11))),
  D("moTrails", {
    color: GREEN, count: 191,
    parts: [
      line("mo-trails-line", "trail", 4, raw("kind"), { lineWidth: { 步行徑: [2, 3.5], 單車徑: [2, 3.5] } }),
      line("mo-trails-walk-route-line", "walk_route", 4, constGetter("route"), { dashed: true }),
      point("mo-trails-walk-spot-circle", "walk_spot", constGetter("spot"), { ...dots(0.55), minzoom: 12 }),
    ],
    cats: [
      cat("walk", ["步行徑"], GREEN, "步行徑", "Hiking trail", "遊歩道", { parts: ["mo-trails-line"] }),
      cat("bike", ["單車徑"], CYAN, "單車徑", "Cycle path", "自転車道", { parts: ["mo-trails-line"] }),
      cat("route", ["route"], AMBER, "漫步路線", "Walking route", "散策ルート", { parts: ["mo-trails-walk-route-line"] }),
      cat("spot", ["spot"], VIOLET, "漫步景點", "Walking route stop", "散策ルートの見どころ", { parts: ["mo-trails-walk-spot-circle"], radius: 3 }),
    ],
    dashLabel: null,
    title: { props: ["name"], fallback: l3("步道", "Trail", "遊歩道") },
    fields: [NAME_PT, NAME_EN, TXT("route", "所屬路線", "Route", "ルート"), ADDRESS, TXT("url", "官方頁面", "Official page", "公式ページ", { kind: "link" }), ...PLACE],
    legendNotes: [OFFICIAL_NOTE], popupNotes: [], opacity: 0.95, loading: loading("步道", "trails", "遊歩道"), ...OFFICIAL(arc("ThematicMap/Walk_Trail_lane/MapServer/0")),
  }),
  points("moTrailPavilions", "mo-trail-pavilions-circle", 25, TEAL, l3("步行徑涼亭與設施點", "Trail rest point", "遊歩道の休憩所"), loading("步行徑設施", "trail rest points", "休憩所"), OFFICIAL(arc("ThematicMap/Walk_Trail_point/MapServer/0")), { fields: PLACE }),
  kindPoints("moCultureFacilities", "mo-culture-facilities-circle", 140, CULTURE_ROWS, l3("文化設施", "Cultural venue", "文化施設"), loading("文化設施", "cultural venues", "文化施設"), OFFICIAL(poi(14))),
  D("moHeritage", {
    color: ORANGE, count: 236,
    parts: [
      fill("mo-heritage-fill", "classified", 4, raw("kind"), { fillOpacity: 0.6, lowZoomHalo: { maxzoom: 14 } }),
      line("mo-heritage-buffer-line", "buffer", 4, constGetter("protect"), { dashed: true }),
    ],
    cats: [...catsOf(HERITAGE_ROWS).map((c) => ({ ...c, parts: ["mo-heritage-fill"] })), cat("protect", ["protect"], VIOLET, "世遺緩衝區與保護區範圍", "World Heritage buffer and protection areas", "世界遺産の緩衝地帯・保護区域", { parts: ["mo-heritage-buffer-line"] })],
    dashLabel: null,
    title: { props: ["name"], fallback: l3("文化財產", "Cultural property", "文化財") },
    fields: [kindField([...HERITAGE_ROWS, ["a", ["世界遺產歷史城區緩衝區"], VIOLET, "世界遺產歷史城區緩衝區", "Buffer zone of the Historic Centre", "歴史地区の緩衝地帯"], ["b", ["文化財產保護區"], VIOLET, "文化財產保護區", "Cultural property protection area", "文化財保護区域"]]), NAME_PT, TXT("heritage_id", "文物編號", "Heritage ID", "文化財番号", { kind: "code" }), TXT("url", "官方公報", "Official gazette", "公式官報", { kind: "link" }), ...PLACE],
    legendNotes: [OFFICIAL_NOTE], popupNotes: [], opacity: 0.9, loading: loading("文化財產", "heritage", "文化財"), ...OFFICIAL(arc("Cadastre_Project/Heritage_Classified/MapServer/0")),
  }),
  points("moWorldHeritage", "mo-world-heritage-circle", 30, AMBER, l3("澳門歷史城區世界遺產點", "Historic Centre of Macao World Heritage site", "マカオ歴史地区の世界遺産"), loading("世界遺產", "World Heritage sites", "世界遺産"), OFFICIAL(poi(28)), { part: { small: false }, fields: [NAME_PT, ADDRESS, ...PLACE] }),
  D("moCemeteries", {
    color: VIOLET, count: 32,
    parts: [
      point("mo-cemeteries-circle", "points", constGetter("municipal"), {}),
      fill("mo-cemeteries-area-fill", "osm_area", 4, raw("kind"), { fillOpacity: 0.6, lowZoomHalo: { maxzoom: 14 } }),
    ],
    cats: [
      cat("municipal", ["municipal"], "#e2e8f0", "市政墳場（官方點）", "Municipal cemetery (official point)", "市営墓地（公式の点）", { parts: ["mo-cemeteries-circle"], radius: 5 }),
      ...catsOf(CEMETERY_ROWS).map((c) => ({ ...c, parts: ["mo-cemeteries-area-fill"] })),
    ],
    otherLabel: l3("墓地範圍（OSM 補缺，未標類別）", "Cemetery area (OSM gap fill, unclassified)", "墓地の範囲（OSM 補完、区分なし）"), otherColor: GREY,
    title: { props: ["name"], fallback: l3("墓地", "Cemetery", "墓地") },
    fields: [NAME_PT, NAME_EN, ADDRESS, ...PLACE],
    legendNotes: [l3("點是官方市政墳場，面是 OSM 補缺；兩者不可相加", "Points are official municipal cemeteries, areas are OSM gap fill; do not add them up", "点は公式の市営墓地、面は OSM 補完。合算不可"), OSM_NOTE],
    popupNotes: [], opacity: 0.95, loading: loading("墓地", "cemeteries", "墓地"), sourceOrg: OFFICIAL_ORG, sourceUrl: poi(60), license: MIXED,
  }),
  kindPoints("moStayEat", "mo-stay-eat-circle", 752, STAY_ROWS, l3("住宿或餐飲", "Lodging or food", "宿泊・飲食"), loading("住宿餐飲", "lodging and dining", "宿泊・飲食"), OFFICIAL(poi(0))),
  kindPoints("moShops", "mo-shops-circle", 307, SHOP_ROWS, l3("特色小店與文創", "Distinctive and creative shop", "特色ある店舗"), loading("特色小店", "distinctive shops", "特色ある店舗"), OFFICIAL(poi(62))),
  D("moWalkingTour", {
    color: AMBER, count: 88,
    parts: [line("mo-walking-tour-line", "route", 4, constGetter("route"), { lineWidth: { route: [1.8, 3] } }), point("mo-walking-tour-circle", "spot", constGetter("spot"), dots(0.7))],
    cats: [cat("route", ["route"], AMBER, "步行旅遊路線（8）", "Walking tour route (8)", "街歩きルート（8）", { parts: ["mo-walking-tour-line"] }), cat("spot", ["spot"], CYAN, "路線景點（80）", "Route stop (80)", "ルートの見どころ（80）", { parts: ["mo-walking-tour-circle"] })],
    title: { props: ["name"], fallback: l3("步行旅遊", "Walking tour", "街歩きコース") },
    fields: [NAME_PT, NAME_EN, TXT("route", "所屬路線", "Route", "ルート"), ...PLACE],
    legendNotes: [OFFICIAL_NOTE], popupNotes: [], opacity: 0.95, loading: loading("步行路線", "walking tours", "街歩きコース"), ...OFFICIAL(arc("ThematicMap/WalkingTour_point/MapServer/0")),
  }),
  points("moCasinos", "mo-casinos-circle", 23, MAGENTA, l3("娛樂場（賭場）", "Casino", "カジノ"), loading("娛樂場", "casinos", "カジノ"), OFFICIAL(poi(5)), { part: { small: false } }),
  kindPoints("moReligion", "mo-religion-circle", 59, RELIGION_ROWS, l3("廟宇與教堂", "Temple or church", "寺廟・教会"), loading("宗教場所", "places of worship", "宗教施設"), OFFICIAL(poi(4))),
];

/** 站主限定私人圖磚檔名（deployContract 與 owner-data 清單用）。 */
export const MO_OWNER_FILES: readonly string[] = [...MO_DATA_SPECS.map((s) => s.file), "mo_terrain_relief.pmtiles", "mo_terrain_hillshade.pmtiles"];

/** 預設只開部分類別的圖層（其餘在面板切換）。 */
export const MO_DEFAULT_CATS: Partial<Record<MoDataKey, readonly string[]>> = {
  moRoads: ["major", "local", "walk", "planned", PH_CAT_OTHER_ID],
};

/** 填海年份（manifest `land_by_year` 實有的 32 個年份）。一次只畫一年；新城填海區沒有 `year`，恆顯示。 */
export const MO_RECLAMATION_YEARS = [
  1912, 1936, 1957, 1975, 1986, 1991, 1996, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008,
  2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023,
] as const;

/** 類別多選選項（zh 標籤；layerParamsSpec 用）。 */
export const moCatOptions = (spec: PhLayerSpec<string>): { value: string; label: string }[] =>
  [...spec.cats.map((c) => l3Option(c.id, c.label)), ...(spec.otherLabel ? [l3Option(PH_CAT_OTHER_ID, spec.otherLabel)] : [])];
export const MO_SPEC_BY_KEY: Readonly<Record<MoDataKey, MoLayerSpec>> = Object.fromEntries(MO_DATA_SPECS.map((s) => [s.key, s])) as Record<MoDataKey, MoLayerSpec>;

// ═════════════════════════ 圖層來源表（「說明・來源」） ═════════════════════════

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
export const MO_SOURCE_INFO: Record<string, LayerSourceInfo> = Object.fromEntries(MO_DATA_SPECS.map((sp) => [sp.key, {
  org: st(sp.sourceOrg), license: st(sp.license), url: sp.sourceUrl, asOf: sp.fetchedAt, from: "popup",
}]));
