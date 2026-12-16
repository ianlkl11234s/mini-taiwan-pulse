/**
 * 法國補洞（2026-12-16）圖層規格：特許經營高速公路交通量、公共圖書館、文化場所、受保護文化資產、高等教育機構、FINESS 社福機構、
 * 地下水位站、取水設施、地震分區、發電與儲能裝置容量（依省）。併進 `FR_DATA_SPECS`（frDataLayers.ts）一起走規格引擎；
 * 博物館層改版（v2）在 frDataLayers.ts 內原地修改。資料、處理、查重與不做的項目見 taipei-gis-analytics
 * `docs/topic-research/france_opendata/fill_20261216/outcomes_notes.md` 與各 `_manifest.json`。
 * 不 import frDataLayers 的值（它 import 本檔）；色盤與輔助函式在此各寫一份。不 import mapStyleScale。
 */
import type { L3, PhCat, PhCatGetter, PhField, PhNote, PhPart } from "../../data/intlLayerShared";
import type { FrLayerSpec } from "./frDataLayers";

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const propGetter = (prop: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", prop], ""]], js: (p) => str(p[prop]) });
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
const cat = (id: string, values: readonly string[], color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat => ({ id, values, color, label: l3(zh, en, ja), ...extra });
const idc = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat => cat(id, [id], color, zh, en, ja, extra);
const point = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom, cat: c, ...extra });
const line = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`法國${zh}載入中`, `Loading France ${en}`, `フランスの${ja}を読み込み中`);

const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";
const AT = "2026-12-16";
const LO2_L = l3("Licence Ouverte 2.0（Etalab，可商用，須標出處）", "Licence Ouverte 2.0 (Etalab; commercial use allowed, attribution required)", "Licence Ouverte 2.0（Etalab、商用可・出典表示必須）");
const LOFR_L = l3("Licence Ouverte（資料集授權欄 fr-lo，Etalab，可商用，須標出處）", "Licence Ouverte (dataset licence field fr-lo, Etalab; commercial use allowed, attribution required)", "Licence Ouverte（データセットのライセンス欄 fr-lo、Etalab、商用可・出典表示必須）");
const UNSTATED = l3("授權未明示（照公開資料使用，商用未確認）", "Licence not stated (used as published; commercial use unconfirmed)", "利用許諾の明示なし（公開データとして利用、商用は未確認）");
const HUBEAU_NOTE = l3("Hub'Eau 的頁面與 data.gouv.fr 都沒有載明這份資料的授權，授權未明示", "Neither the Hub'Eau pages nor data.gouv.fr state a licence for this dataset, so the licence is not stated", "Hub'Eau のページと data.gouv.fr にこのデータのライセンス記載がなく、ライセンスは明示されていない");
const GEORISQUES_NOTE = l3("Géorisques 網站頁尾聲明 Licence Ouverte 2.0，不是逐資料集的授權欄", "Géorisques states Licence Ouverte 2.0 in its site footer, not per dataset", "Géorisques はサイトのフッターで Licence Ouverte 2.0 を表示（データセットごとの表示ではない）");
const MC = "Ministère de la Culture";

const DEP_FIELDS: readonly PhField[] = [
  { prop: "dep_name", label: l3("省（Département）", "Department", "県（デパルトマン）") },
  { prop: "reg_name", label: l3("大區（Région）", "Region", "地域圏（レジオン）"), unlessSameAs: "dep_name" },
];
const NEAREST: PhNote = { text: l3("點落在省界外（海岸、邊界），省取最近者", "Feature lies outside department polygons (coast or border); nearest used", "県境の外（海岸・国境）にあり、最寄りの県を採用"), when: (p) => str(p.dep_method) === "nearest" };
const YES_NO = { true: l3("是", "Yes", "はい"), false: l3("否", "No", "いいえ") };

// ═════════════════════════ 交通：特許經營高速公路交通量 ═════════════════════════

const TRAFFIC_COLORS = ["#6ee7b7", "#22d3ee", "#818cf8", "#c084fc", "#f472b6", "#fb2e5f"] as const;
const TRAFFIC_IDS = ["t0", "t1", "t2", "t3", "t4", "t5"] as const;
const TRAFFIC_CATS: readonly PhCat[] = [
  idc("t0", TRAFFIC_COLORS[0], "<5,000 輛／日", "<5,000 veh/day", "<5,000 台／日"),
  idc("t1", TRAFFIC_COLORS[1], "5,000–9,999", "5,000–9,999", "5,000–9,999"),
  idc("t2", TRAFFIC_COLORS[2], "10,000–19,999", "10,000–19,999", "10,000–19,999"),
  idc("t3", TRAFFIC_COLORS[3], "20,000–49,999", "20,000–49,999", "20,000–49,999"),
  idc("t4", TRAFFIC_COLORS[4], "50,000–99,999", "50,000–99,999", "50,000–99,999"),
  idc("t5", TRAFFIC_COLORS[5], "≥100,000", "≥100,000", "≥100,000"),
];

// ═════════════════════════ 文化 ═════════════════════════

const LIB_CATS: readonly PhCat[] = [
  idc("municipal", BLUE, "市鎮圖書館", "Municipal library", "市町村図書館"),
  idc("intercommunal", CYAN, "跨市鎮圖書館", "Inter-municipal library", "広域（市町村連合）図書館"),
  idc("classified", AMBER, "分級市立圖書館", "Classified municipal library", "分級市立図書館"),
  idc("departmental", VIOLET, "省圖書館", "Departmental library", "県立図書館"),
  idc("other", GREY, "其他（協會圖書館、市鎮聯合組織圖書館）", "Other (associative, SIVOM)", "その他（協会図書館・SIVOM）"),
];
const LIB_STATUS = {
  "Bibliothèque municipale": l3("市鎮圖書館", "Municipal library", "市町村図書館"),
  "Bibliothèque intercommunale": l3("跨市鎮圖書館", "Inter-municipal library", "広域図書館"),
  "Bibliothèque municipale classée": l3("分級市立圖書館", "Classified municipal library", "分級市立図書館"),
  "Bibliothèque associative": l3("協會圖書館", "Associative library", "協会図書館"),
  "Bibliothèque SIVOM": l3("市鎮聯合組織圖書館", "SIVOM library", "SIVOM 図書館"),
  "Département": l3("省", "Department", "県"),
} as const;
const LIB_PREMISES = {
  "Bâtiment ouvert": l3("對外開放的館舍", "Building open to the public", "一般に開放された建物"),
  "Lieu uniquement administratif": l3("僅行政辦公地點", "Administrative site only", "事務所のみ"),
  "Bibliobus": l3("巡迴書車", "Mobile library (bibliobus)", "移動図書館"),
  "Réserve de documents non ouverte au public": l3("不對外開放的書庫", "Document store closed to the public", "非公開書庫"),
} as const;

const VENUE_CATS: readonly PhCat[] = [
  idc("cinema", BLUE, "電影院", "Cinema", "映画館"),
  idc("performing", ORANGE, "劇場與表演場地（劇院、表演舞台、歌劇院、創作中心）", "Theatres and performing-arts venues", "劇場・舞台芸術施設"),
  idc("conservatoire", AMBER, "音樂與戲劇學院", "Conservatoire", "コンセルヴァトワール"),
  idc("archives", TEAL, "檔案館", "Archives", "文書館"),
  idc("bookstore", GREEN, "書店", "Bookshop", "書店"),
  idc("press", MAGENTA, "報刊店與文具店（零售）", "Newsagent / stationer (retail)", "新聞・文具店（小売）"),
  idc("memorial", VIOLET, "記憶場所與名人故居", "Memorial site / house of an illustrious person", "記憶の場・著名人の家"),
  idc("microfolie", CYAN, "Microfolie 數位文化空間", "Microfolie digital culture space", "Microfolie デジタル文化空間"),
  idc("other", GREY, "其他（藝術中心、文化中心、高等藝術學校）", "Other (art centres, cultural centres, art schools)", "その他（アートセンター・文化センター・芸術系高等教育）"),
];

const HERITAGE_CATS: readonly PhCat[] = [
  idc("mh", ORANGE, "歷史建築", "Listed historic monument", "歴史的建造物"),
  idc("acr", CYAN, "當代建築遺產", "Remarkable contemporary architecture", "傑出した現代建築"),
  idc("unesco", AMBER, "世界遺產", "UNESCO World Heritage", "世界遺産"),
  idc("national", MAGENTA, "國家紀念物", "National monument", "国立記念物"),
  idc("spr", VIOLET, "傑出文化遺產區", "Remarkable heritage site (area)", "傑出した遺産地区"),
  idc("archaeo", TEAL, "考古遺址", "Archaeological site", "考古遺跡"),
  idc("garden", GREEN, "著名庭園", "Remarkable garden", "傑出した庭園"),
  idc("other", GREY, "歐洲文化路徑", "European cultural route", "欧州文化の道"),
];

// ═════════════════════════ 教育／社福 ═════════════════════════

const ESR_CATS: readonly PhCat[] = [
  cat("university", ["Université"], BLUE, "大學", "University", "大学"),
  cat("school", ["École", "Ecole"], ORANGE, "專門學院（含工程師學院）", "École (incl. engineering schools)", "エコール（グランゼコールなど）"),
  cat("grande", ["Grand établissement"], MAGENTA, "大型高教機構", "Grand établissement", "グラン・ゼタブリスマン"),
  cat("other", ["Autre établissement"], GREY, "其他機構", "Other institution", "その他の機関"),
];

const FINESS_CATS: readonly PhCat[] = [
  idc("elderly", VIOLET, "長者機構與服務", "Facilities and services for older people", "高齢者施設・サービス"),
  idc("disabled_adult", BLUE, "成人身心障礙機構與服務", "Facilities and services for disabled adults", "障害のある成人向け施設・サービス"),
  idc("disabled_child", CYAN, "兒少身心障礙機構與服務", "Facilities and services for disabled children and young people", "障害のある子ども・若者向け施設・サービス"),
  idc("child_protection", ORANGE, "兒少保護機構與服務", "Child protection facilities and services", "児童保護施設・サービス"),
  idc("other_social", TEAL, "其他社福（收容、安置、重返社會、社會行動等）", "Other social facilities (accommodation, reintegration, social action…)", "その他の社会福祉施設（宿泊・社会復帰・社会活動など）"),
];

// ═════════════════════════ 水資源 ═════════════════════════

const GW_CATS: readonly PhCat[] = [
  cat("active", ["active"], BLUE, "仍在量測（最後量測在近兩年內）", "Still measuring (last measurement within two years)", "観測継続中（最終観測が直近 2 年以内）"),
  cat("historical", ["historical"], GREY, "歷史站（最後量測超過兩年）", "Historical (last measurement over two years ago)", "過去の観測所（最終観測が 2 年超前）"),
  cat("unknown", [""], AMBER, "未註記最後量測日", "Last measurement date not recorded", "最終観測日の記載なし"),
];

const INTAKE_CATS: readonly PhCat[] = [
  idc("groundwater", BLUE, "精確位置：地下水取水（井、泉）", "Exact location: groundwater intake (wells, springs)", "正確な位置：地下水の取水（井戸・泉）"),
  idc("surface", TEAL, "精確位置：地表水取水（河川、湖泊、水庫）", "Exact location: surface-water intake (rivers, lakes, reservoirs)", "正確な位置：表流水の取水（河川・湖沼・貯水池）"),
  idc("coastal", AMBER, "精確位置：海岸取水（僅 6 處）", "Exact location: coastal intake (only 6)", "正確な位置：沿岸の取水（6 件のみ）"),
  idc("center", GREY, "市鎮中心點（空心）：位置只到市鎮，非實際位置", "Commune-centre point (hollow): location only to the commune, not the real position", "市町村中心点（白抜き）：位置は市町村までで実際の位置ではない"),
];

// ═════════════════════════ 災害／能源 ═════════════════════════

const SEISMIC_COLORS = ["#ffe08a", "#ffb84d", "#ff8a3d", "#e5484d", "#a3123a"] as const;
const SEISMIC_CATS: readonly PhCat[] = [
  cat("z1", ["1"], SEISMIC_COLORS[0], "1 級：很低", "Zone 1: very low", "ゾーン 1：非常に低い"),
  cat("z2", ["2"], SEISMIC_COLORS[1], "2 級：低", "Zone 2: low", "ゾーン 2：低い"),
  cat("z3", ["3"], SEISMIC_COLORS[2], "3 級：中等", "Zone 3: moderate", "ゾーン 3：中程度"),
  cat("z4", ["4"], SEISMIC_COLORS[3], "4 級：中高", "Zone 4: medium", "ゾーン 4：やや高い"),
  cat("z5", ["5"], SEISMIC_COLORS[4], "5 級：高", "Zone 5: high", "ゾーン 5：高い"),
];

const POWER_CATS: readonly PhCat[] = [
  idc("solar", AMBER, "太陽光電", "Solar", "太陽光"),
  idc("wind", CYAN, "風力", "Wind", "風力"),
  idc("hydro", BLUE, "水力", "Hydro", "水力"),
  idc("nuclear", MAGENTA, "核能", "Nuclear", "原子力"),
  idc("thermal", ORANGE, "非再生熱力", "Non-renewable thermal", "非再生可能エネルギーの火力"),
  idc("bio", GREEN, "生質能", "Bioenergy", "バイオエネルギー"),
  idc("storage", VIOLET, "儲能（非水力）", "Storage (non-hydro)", "蓄電（水力以外）"),
  idc("other", GREY, "其他（海洋能、地熱、其他）", "Other (marine, geothermal, other)", "その他（海洋・地熱など）"),
];
const mw = (prop: string, zh: string, en: string, ja: string): PhField => ({ prop, label: l3(zh, en, ja), kind: "num", unit: "MW", digits: 1 });

export const FR_FILL_SPECS: readonly FrLayerSpec[] = [
  {
    key: "frTrafficCounts", file: "fr_traffic_counts.pmtiles", sourceId: "fr-traffic-counts", srcMinzoom: 4, srcMaxzoom: 12, color: TRAFFIC_COLORS[3], count: 1_100,
    parts: [line("fr-traffic-counts-line", "segments", 4, bandGetter("aadt", [5000, 10000, 20000, 50000, 100000], TRAFFIC_IDS), {
      lineWidth: { t0: [1.8, 3], t1: [1.8, 3], t2: [1.8, 3], t3: [1.8, 3], t4: [1.8, 3], t5: [1.8, 3] }, // 各級同寬：分級只用顏色
    })],
    cats: TRAFFIC_CATS,
    title: { props: ["road"], fallback: l3("高速公路計數路段", "Motorway count segment", "高速道路の計測区間") },
    fields: [
      { prop: "aadt", label: l3("年平均日交通量（TMJA）", "Annual average daily traffic (TMJA)", "年平均日交通量（TMJA）"), kind: "num", unit: l3("輛／日", "veh/day", "台／日") },
      { prop: "heavy_pct", label: l3("重車比例", "Heavy-vehicle share", "大型車混入率"), kind: "num", unit: "%", digits: 1 },
      { prop: "year", label: l3("計數年", "Count year", "計測年"), kind: "year" },
      { prop: "length_m", label: l3("路段長度", "Segment length", "区間延長"), kind: "num", unit: "m" },
      { prop: "concession", label: l3("路網性質", "Network type", "路線区分"), map: { concessionnaire: l3("特許經營（收費）路段", "Concession (toll) section", "コンセッション（有料）区間"), non_concede: l3("非特許路段", "Non-concession section", "非コンセッション区間") } },
      ...DEP_FIELDS,
    ],
    legendNotes: [
      l3("特許經營國道網（RRNc）永久計數站 1,100 個路段的年平均日交通量（TMJA）：高速公路 1,098 段、國道 2 段；各段計數年為 2021、2022 或 2024，涵蓋 75／101 省；重車比例有 6 段來源值不合理，留空", "Annual average daily traffic (TMJA) on 1,100 segments of the concession national road network (RRNc): 1,098 motorway and 2 national-road segments; count year 2021, 2022 or 2024; 75 of 101 departments covered; 6 segments have an implausible heavy-vehicle share and are left blank", "コンセッション国道網（RRNc）の常設計測 1,100 区間の年平均日交通量（TMJA）：高速道路 1,098・国道 2。計測年は 2021・2022・2024 で、101 県中 75 県をカバー。大型車混入率が不合理な 6 区間は空欄"),
      l3("非特許國道與沒有計數站的路段不上色（不是 0）", "Non-concession national roads and segments without a counting station are not coloured (not zero)", "非コンセッション国道と計測所のない区間は着色しない（0 ではない）"),
    ],
    popupNotes: [NEAREST], sourceOrg: "Ministère de la Transition écologique／DGITM — TMJA sur le réseau routier national", sourceUrl: "https://www.data.gouv.fr/datasets/trafic-moyen-journalier-annuel-sur-le-reseau-routier-national",
    license: LOFR_L, fetchedAt: AT, loading: loading("高速公路交通量", "motorway traffic counts", "高速道路の交通量"),
  },
  {
    key: "frLibraries", file: "fr_libraries.pmtiles", sourceId: "fr-libraries", srcMinzoom: 4, srcMaxzoom: 12, color: BLUE, count: 15_515, heat: { intensity: 7 },
    parts: [point("fr-libraries-circle", "libraries", 4, propGetter("kind"), { small: true })],
    cats: LIB_CATS,
    title: { props: ["name"], fallback: l3("公共圖書館", "Public library", "公共図書館") },
    fields: [
      { prop: "status", label: l3("類型", "Type", "種別"), map: LIB_STATUS },
      { prop: "premises", label: l3("據點性質", "Site type", "拠点の性質"), map: LIB_PREMISES },
      { prop: "city", label: l3("市鎮", "Commune", "コミューン") },
      { prop: "area_m2", label: l3("館舍面積", "Floor area", "延床面積"), kind: "num", unit: "m²" },
      { prop: "seats", label: l3("座位數", "Seats", "座席数"), kind: "num" },
      { prop: "books", label: l3("館藏冊數", "Books", "蔵書数"), kind: "num" },
      { prop: "borrowers", label: l3("借閱人數", "Borrowers", "貸出利用者数"), kind: "num" },
      { prop: "loans", label: l3("借出次數", "Loans", "貸出数"), kind: "num" },
      { prop: "sunday_open", label: l3("週日開放", "Open on Sundays", "日曜開館"), map: YES_NO },
      { prop: "free", label: l3("服務免費", "Free services", "サービス無料"), map: YES_NO },
      ...DEP_FIELDS,
    ],
    legendNotes: [
      l3("文化部市鎮與跨市鎮圖書館名冊 15,704 筆中有座標的 15,515 筆（166 筆無座標不補，23 筆在海外集體等範圍外）；活動數據（冊數、借閱）缺值留空，年度來源未標；電話與地址不輸出", "Ministry of Culture register of municipal and inter-municipal libraries: 15,515 of 15,704 records have coordinates (166 have none and are not filled in; 23 lie outside the covered territory); activity figures are blank where missing and the reference year is not stated; phone and address omitted", "文化省の市町村・広域図書館名簿 15,704 件のうち座標のある 15,515 件（座標なし 166 件は補完しない、対象範囲外 23 件）。蔵書・貸出などの活動数値は欠損を空欄とし、年度は出典に記載なし。電話・住所は出力しない"),
    ],
    popupNotes: [NEAREST], sourceOrg: "Ministère de la Culture — Service du livre et de la lecture", sourceUrl: "https://www.data.gouv.fr/datasets/adresses-des-bibliotheques-publiques-2",
    license: LO2_L, fetchedAt: AT, loading: loading("圖書館", "libraries", "図書館"),
  },
  {
    key: "frCultureVenues", file: "fr_culture_venues.pmtiles", sourceId: "fr-culture-venues", srcMinzoom: 4, srcMaxzoom: 14, color: GREEN, count: 18_021, heat: { intensity: 3 },
    parts: [point("fr-culture-venues-circle", "venues", 4, propGetter("kind"), { small: true })],
    cats: VENUE_CATS, defaultCats: ["cinema", "performing", "conservatoire", "archives", "bookstore", "memorial", "microfolie", "other"],
    title: { props: ["name"], fallback: l3("文化場所", "Cultural venue", "文化施設") },
    fields: [
      { prop: "label", label: l3("標章或類別（Basilic）", "Label or category (Basilic)", "ラベル・区分（Basilic）") },
      { prop: "city", label: l3("市鎮", "Commune", "コミューン") },
      { prop: "cinema_screens", label: l3("電影院銀幕數", "Cinema screens", "スクリーン数"), kind: "num" },
      { prop: "cinema_seats", label: l3("電影院座位數", "Cinema seats", "映画館の座席数"), kind: "num" },
      { prop: "theatre_halls", label: l3("劇場廳數", "Theatre halls", "劇場のホール数"), kind: "num" },
      { prop: "theatre_capacity", label: l3("劇場容量", "Theatre capacity", "劇場の収容人数"), kind: "num" },
      ...DEP_FIELDS,
    ],
    legendNotes: [
      l3("文化部 Basilic 名冊（電影院、劇場、音樂院、檔案館、書店、報刊店、記憶場所、Microfolie 等）18,021 處；圖書館與 Musée de France 在各自的圖層、歷史建築在「受保護文化資產」層，不重複；報刊店 7,370 處是零售據點，預設不顯示", "Ministry of Culture Basilic register (cinemas, theatres, conservatoires, archives, bookshops, newsagents, memorial sites, Microfolies…): 18,021 venues; libraries, Musées de France and listed monuments are in their own layers and not repeated; the 7,370 newsagents are retail outlets and hidden by default", "文化省 Basilic 名簿（映画館・劇場・コンセルヴァトワール・文書館・書店・新聞店・記憶の場・Microfolie など）18,021 件。図書館・Musée de France・歴史的建造物は別レイヤーで重複しない。新聞・文具店 7,370 件は小売店で既定は非表示"),
    ],
    popupNotes: [NEAREST], sourceOrg: `${MC}（DEPS）— Basilic`, sourceUrl: "https://www.data.gouv.fr/datasets/base-des-lieux-et-equipements-culturels-basilic",
    license: LO2_L, fetchedAt: AT, loading: loading("文化場所", "cultural venues", "文化施設"),
  },
  {
    key: "frHeritage", file: "fr_heritage.pmtiles", sourceId: "fr-heritage", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 51_330, heat: { intensity: 2.5 },
    parts: [point("fr-heritage-circle", "sites", 4, propGetter("kind"), { small: true })],
    cats: HERITAGE_CATS,
    title: { props: ["name"], fallback: l3("受保護文化資產", "Protected heritage site", "保護された文化遺産") },
    fields: [
      { prop: "label", label: l3("保護標章", "Protection label", "保護ラベル") },
      { prop: "label_year", label: l3("標章年份", "Label year", "ラベル付与年"), kind: "year" },
      { prop: "city", label: l3("市鎮", "Commune", "コミューン") },
      ...DEP_FIELDS,
    ],
    legendNotes: [
      l3("文化部 Basilic 名冊的歷史建築 46,624、當代建築遺產 1,782、傑出文化遺產區 1,131、考古遺址 886、著名庭園 469、世界遺產 312、國家紀念物 95 等共 51,330 處；一處一點，範圍型（如遺產區）也只有一點；地址不輸出", "Ministry of Culture Basilic register: 46,624 listed historic monuments, 1,782 remarkable contemporary buildings, 1,131 remarkable heritage areas, 886 archaeological sites, 469 gardens, 312 World Heritage and 95 national monuments — 51,330 sites in total, one point each (areas too); addresses omitted", "文化省 Basilic 名簿：歴史的建造物 46,624・現代建築 1,782・遺産地区 1,131・考古遺跡 886・庭園 469・世界遺産 312・国立記念物 95 など計 51,330 件。1 件 1 点（地区も 1 点）。住所は出力しない"),
      l3("同一位置常有多筆（最多 74 筆疊在同一點，共 17,210 筆與他筆同座標），地圖上只看得到一個點", "Several records often share one location (up to 74 on one point; 17,210 records share coordinates with another), so only one dot is visible", "同じ位置に複数件が重なる（最大 74 件・計 17,210 件が他と同座標）ため地図上では 1 点に見える"),
    ],
    popupNotes: [NEAREST], sourceOrg: `${MC}（DEPS）— Basilic（Mérimée ほか）`, sourceUrl: "https://www.data.gouv.fr/datasets/base-des-lieux-et-equipements-culturels-basilic",
    license: LO2_L, fetchedAt: AT, loading: loading("受保護文化資產", "protected heritage", "保護された文化遺産"),
  },
  {
    key: "frHigherEd", file: "fr_higher_ed.pmtiles", sourceId: "fr-higher-ed", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 239,
    parts: [point("fr-higher-ed-circle", "institutions", 4, propGetter("type_src"))],
    cats: ESR_CATS,
    title: { props: ["name"], fallback: l3("高等教育機構", "Higher-education institution", "高等教育機関") },
    fields: [
      { prop: "acronym", label: l3("簡稱", "Acronym", "略称") },
      { prop: "sector", label: l3("公私立", "Sector", "設置区分"), map: { public: l3("公立", "Public", "公立"), private: l3("私立", "Private", "私立") } },
      { prop: "students", label: l3("註冊人數", "Enrolled students", "在籍学生数"), kind: "num" },
      { prop: "city", label: l3("市鎮", "Commune", "コミューン") },
      ...DEP_FIELDS,
    ],
    legendNotes: [
      l3("高教研究部主要高等教育機構名冊 245 所，本土與海外省 239 所（6 所在海外集體等範圍外）：大學 65、學院 145、大型機構 25、其他 10（總數含範圍外）；註冊人數為來源最新年度；既有「學校」層只含小學到高中", "Ministry of Higher Education main-institutions register: 245, of which 239 in metropolitan France and the overseas departments (6 lie outside the covered territory); enrolment is the latest year in the source; the existing schools layer covers primary to upper-secondary only", "高等教育研究省の主要機関名簿 245 件のうち本土・海外県 239 件（6 件は対象範囲外）。在籍学生数は出典の最新年度。既存の「学校」レイヤーは小学校〜高校のみ"),
    ],
    popupNotes: [NEAREST], sourceOrg: "Ministère de l'Enseignement supérieur et de la Recherche — Principaux établissements d'enseignement supérieur", sourceUrl: "https://www.data.gouv.fr/datasets/principaux-etablissements-d-enseignement-superieur-mesr",
    license: LOFR_L, fetchedAt: AT, opacity: 0.9, loading: loading("高等教育機構", "higher-education institutions", "高等教育機関"),
  },
  {
    key: "frSocialCare", file: "fr_finess_social.pmtiles", sourceId: "fr-finess-social", srcMinzoom: 4, srcMaxzoom: 12, color: VIOLET, count: 49_479, heat: { intensity: 2.5 },
    parts: [point("fr-finess-social-circle", "facilities", 4, propGetter("kind"), { small: true })],
    cats: FINESS_CATS,
    title: { props: ["name"], fallback: l3("社福機構", "Social-care facility", "社会福祉施設") },
    fields: [
      { prop: "category", label: l3("FINESS 機構類別", "FINESS category", "FINESS 施設区分") },
      { prop: "capacity", label: l3("核定容量", "Authorised capacity", "認可定員"), kind: "num" },
      { prop: "opened", label: l3("開辦年", "Opened", "開設年"), kind: "year" },
      { prop: "finess", label: l3("FINESS 編號", "FINESS ID", "FINESS 番号"), kind: "code" },
      ...DEP_FIELDS,
    ],
    legendNotes: [
      l3("FINESS 現行社會與醫療社會領域機構 49,479 處（座標只到市政廳者 2,442 處不收）：長者 9,908、成人身障 8,652、兒少身障 4,891、兒少保護 4,658、其他社福 21,370；衛生領域（醫院、藥局、診所）不在本層；電話、地址不輸出", "FINESS active social and medico-social establishments: 49,479 (2,442 whose coordinates are only the town-hall centroid excluded) — 9,908 for older people, 8,652 for disabled adults, 4,891 for disabled children, 4,658 child protection, 21,370 other social; the health domain (hospitals, pharmacies, practices) is not in this layer; phone and address omitted", "FINESS 現行の社会・医療社会分野の施設 49,479 件（座標が役場の位置のみの 2,442 件は除外）：高齢者 9,908・成人障害 8,652・児童障害 4,891・児童保護 4,658・その他 21,370。衛生分野（病院・薬局・診療所）は含まない。電話・住所は出力しない"),
      l3("同一位置常有多筆（最多 27 筆，共 9,353 筆與他筆同座標），地圖上只看得到一個點", "Several establishments often share one location (up to 27; 9,353 share coordinates with another), so only one dot is visible", "同じ位置に複数施設が重なる（最大 27 件・計 9,353 件が他と同座標）ため地図上では 1 点に見える"),
    ],
    popupNotes: [NEAREST], sourceOrg: "DataSanté／ANS — Référentiel FINESS (t_finess)", sourceUrl: "https://www.data.gouv.fr/datasets/referentiel-finess-t-finess",
    license: LOFR_L, fetchedAt: AT, loading: loading("社福機構", "social-care facilities", "社会福祉施設"),
  },
  {
    key: "frGroundwaterStations", file: "fr_groundwater_stations.pmtiles", sourceId: "fr-groundwater-stations", srcMinzoom: 4, srcMaxzoom: 14, color: CYAN, count: 23_414,
    parts: [point("fr-groundwater-stations-circle", "stations", 4, propGetter("status"), { small: true })],
    cats: GW_CATS, defaultCats: ["active"],
    title: { props: ["code"], fallback: l3("地下水位站", "Groundwater-level station", "地下水位観測所") },
    fields: [
      { prop: "city", label: l3("市鎮", "Commune", "コミューン") },
      { prop: "altitude_m", label: l3("站點高程", "Station altitude", "観測所標高"), kind: "num", unit: "m", digits: 1 },
      { prop: "depth_m", label: l3("調查深度", "Investigation depth", "調査深度"), kind: "num", unit: "m", digits: 1 },
      { prop: "n_measures", label: l3("量測筆數", "Measurements", "観測数"), kind: "num" },
      { prop: "first_measure", label: l3("最早量測日", "First measurement", "最初の観測日") },
      { prop: "last_measure", label: l3("最後量測日", "Last measurement", "最終観測日") },
      ...DEP_FIELDS,
    ],
    legendNotes: [
      l3("Hub'Eau 地下水位 API 23,414 站：近兩年仍有量測 3,537、歷史站 19,075、未註記 802；只有站點與量測期間，沒有水位值；預設只開仍在量測的站", "Hub'Eau groundwater-level API: 23,414 stations — 3,537 still measuring in the last two years, 19,075 historical, 802 without a last-measurement date; locations and measurement periods only, no water levels; only stations still measuring are shown by default", "Hub'Eau 地下水位 API 23,414 観測所：直近 2 年に観測あり 3,537・過去 19,075・日付なし 802。位置と観測期間のみで水位値はない。既定は観測継続中のみ表示"),
    ],
    popupNotes: [NEAREST], sourceOrg: "BRGM／OFB — Hub'Eau 地下水位（ADES）", sourceUrl: "https://hubeau.eaufrance.fr/page/api-piezometrie",
    license: UNSTATED, fetchedAt: AT, loading: loading("地下水位站", "groundwater stations", "地下水位観測所"), sourceNotes: [HUBEAU_NOTE],
  },
  {
    key: "frWaterIntakes", file: "fr_water_intakes.pmtiles", sourceId: "fr-water-intakes", srcMinzoom: 4, srcMaxzoom: 14, color: TEAL, count: 84_056,
    parts: [
      point("fr-water-intakes-circle", "intakes", 4, propGetter("kind"), { small: true, filter: ["==", ["get", "loc_precision"], "exact"] }),
      point("fr-water-intakes-center-circle", "intakes", 7, propGetter("kind"), { filter: ["==", ["get", "loc_precision"], "commune_center"],
        hollow: { label: l3("市鎮中心點（位置只到市鎮）", "Commune-centre point (location only to the commune)", "市町村中心点（位置は市町村まで）") } }),
    ],
    cats: INTAKE_CATS,
    title: { props: ["name"], fallback: l3("取水設施", "Water intake", "取水施設") },
    fields: [
      { prop: "code", label: l3("設施編號", "Facility ID", "施設番号"), kind: "code" },
      { prop: "loc_precision", label: l3("位置性質", "Location type", "位置の性質"), map: { exact: l3("設施位置（精度見下）", "Facility location (precision below)", "施設の位置（精度は下記）"), commune_center: l3("市鎮中心點（位置只到市鎮）", "Commune-centre point (location only to the commune)", "市町村中心点（位置は市町村まで）") } },
      { prop: "n_total", label: l3("此市鎮中心共有取水設施", "Intakes at this commune centre", "この市町村中心の取水施設数"), kind: "num", unit: l3("處", "", "件") },
      { prop: "n_groundwater", label: l3("其中地下水", "of which groundwater", "うち地下水"), kind: "num" },
      { prop: "n_surface", label: l3("其中地表水", "of which surface water", "うち表流水"), kind: "num" },
      { prop: "city", label: l3("市鎮", "Commune", "コミューン") },
      { prop: "since", label: l3("啟用年", "In operation since", "供用開始年"), kind: "year" },
      { prop: "precision", label: l3("座標精度", "Coordinate precision", "座標精度"), map: {
        "1": l3("公分級（現場測量）", "Centimetre (surveyed)", "センチメートル級（測量）"), "2": l3("公尺級", "Metre", "メートル級"),
        "3": l3("十公尺級", "Decametre", "10 m 級"), "4": l3("公里級（估計）", "Kilometre (estimated)", "キロメートル級（推定）") } },
      ...DEP_FIELDS,
    ],
    legendNotes: [
      l3("BNPE 取水設施參考表 178,750 筆，收進 157,220 處（已停用 1,260 筆、精度未知 20,035 筆不收）：精確位置（精度公分到公里級）67,379 處逐筆成點（地下水 40,751、地表水 26,622、海岸 6）；座標只到市鎮中心的 89,841 處，依市鎮合併成 16,677 個空心點，每點帶該市鎮中心的設施數（最多 196 處）。市鎮中心點＝位置只到市鎮，非設施實際位置，不要拿來量距離或做空間分析", "BNPE water-intake table, 178,750 records, 157,220 kept (1,260 closed and 20,035 of unknown precision excluded): 67,379 intakes with exact locations (centimetre to kilometre precision) as individual points (groundwater 40,751, surface water 26,622, coastal 6); 89,841 intakes whose coordinates are only the commune centre are merged per commune into 16,677 hollow points, each carrying the number of intakes at that centre (up to 196). A commune-centre point means the location is only known to the commune, not the real position — do not use it for distance or spatial analysis", "BNPE 取水施設参照表 178,750 件のうち 157,220 件を収録（廃止 1,260 件・精度不明 20,035 件は除外）：正確な位置（cm〜km 級）の 67,379 件を 1 件 1 点で表示（地下水 40,751・表流水 26,622・沿岸 6）。座標が市町村中心のみの 89,841 件は市町村ごとに 16,677 の白抜き点へ統合し、各点にその中心の施設数（最大 196）を付与。市町村中心点は位置が市町村までで実際の位置ではないため、距離計算や空間分析には使わないこと"),
      l3("全國縮放（z7 以下）只畫精確位置的點，市鎮中心的空心點從 z7 起才顯示，避免 1.7 萬個市鎮中心在全國視野疊成假的密集區；取水量與用途不在本層，座標精度見彈窗", "At national zoom (below z7) only exact-location points are drawn; hollow commune-centre points appear from z7 so that 16,677 commune centres do not form false dense areas; abstraction volumes and uses are not in this layer, precision is in the popup", "全国表示（z7 未満）では正確な位置の点のみ描画し、市町村中心の白抜き点は z7 以上で表示（1.7 万の市町村中心が偽の密集域になるのを避ける）。取水量・用途は本レイヤーに含まない。精度はポップアップに表示"),
      l3("同一位置常有多筆（最多 87 筆，共 13,615 筆與他筆同座標），地圖上只看得到一個點", "Several intakes often share one location (up to 87; 13,615 share coordinates with another), so only one dot is visible", "同じ位置に複数の取水施設が重なる（最大 87 件・計 13,615 件が他と同座標）ため地図上では 1 点に見える"),
    ],
    popupNotes: [{ text: l3("這是市鎮中心點：BNPE 只記到市鎮，設施實際位置未知（同市鎮的設施合併為此一點）", "Commune-centre point: BNPE records only the commune; the real positions are unknown (all intakes of this commune are merged into this point)", "市町村中心点：BNPE は市町村までしか記録しておらず、実際の位置は不明（この市町村の施設を 1 点に統合）"), when: (p) => str(p.loc_precision) === "commune_center" }, NEAREST], sourceOrg: "OFB／Eaufrance — Hub'Eau 取水（BNPE）", sourceUrl: "https://hubeau.eaufrance.fr/page/api-prelevements-eau",
    license: UNSTATED, fetchedAt: AT, loading: loading("取水設施", "water intakes", "取水施設"), sourceNotes: [HUBEAU_NOTE],
  },
  {
    key: "frSeismicZones", file: "fr_seismic_zones.pmtiles", sourceId: "fr-seismic-zones", srcMinzoom: 4, srcMaxzoom: 11, color: SEISMIC_COLORS[3],
    count: 5,
    parts: [fill("fr-seismic-zones-fill", "zones", 4, propGetter("zone"))],
    cats: SEISMIC_CATS,
    title: { props: [], fallback: l3("地震分區", "Seismic zone", "地震ゾーン") },
    fields: [
      { prop: "zone", label: l3("分區", "Zone", "ゾーン"), map: {
        "1": l3("1 級：很低", "1: very low", "1：非常に低い"), "2": l3("2 級：低", "2: low", "2：低い"), "3": l3("3 級：中等", "3: moderate", "3：中程度"),
        "4": l3("4 級：中高", "4: medium", "4：やや高い"), "5": l3("5 級：高", "5: high", "5：高い") } },
      { prop: "communes", label: l3("此分區的市鎮數", "Communes in this zone", "このゾーンのコミューン数"), kind: "num" },
      { prop: "area_km2", label: l3("此分區的面積", "Area of this zone", "このゾーンの面積"), kind: "area" },
    ],
    legendNotes: [
      l3("法定地震分區（2011 年起施行）逐市鎮取自 Géorisques，34,875 個市鎮中 34,862 個有分區，依分區合併成面（邊界簡化約 40 m）：1 級 14,724、2 級 11,138、3 級 6,986、4 級 1,948、5 級 66（全在瓜德羅普與馬丁尼克）", "Statutory seismic zones (in force since 2011), per commune from Géorisques: 34,862 of 34,875 communes have a zone and are merged into zone polygons (outlines simplified by about 40 m): zone 1 14,724, zone 2 11,138, zone 3 6,986, zone 4 1,948, zone 5 66 (all in Guadeloupe and Martinique)", "法定地震ゾーン（2011 年施行）。Géorisques からコミューン単位で取得、34,875 コミューン中 34,862 に区分があり、ゾーンごとに面へ統合（境界は約 40 m に簡略化）：1 級 14,724・2 級 11,138・3 級 6,986・4 級 1,948・5 級 66（すべてグアドループとマルティニーク）"),
      l3("API 沒有回傳分區的 13 個市鎮（含巴黎）不著色，不當作 1 級；面橫跨多省故不帶省欄位", "13 communes for which the API returned no zone (including Paris) are not coloured and not treated as zone 1; polygons span several departments so there is no department field", "API が区分を返さなかった 13 コミューン（パリを含む）は着色せず、1 級とも扱わない。面は複数県にまたがるため県の欄はない"),
    ],
    popupNotes: [], sourceOrg: "BRGM／Ministère de la Transition écologique — Géorisques（地震分區）", sourceUrl: "https://www.georisques.gouv.fr/risques/seismes/donnees",
    license: LO2_L, fetchedAt: AT, opacity: 0.55, loading: loading("地震分區", "seismic zones", "地震ゾーン"), sourceNotes: [GEORISQUES_NOTE],
  },
  {
    key: "frPowerCapacity", file: "fr_odre_departement.pmtiles", sourceId: "fr-power-capacity", srcMinzoom: 4, srcMaxzoom: 9, color: AMBER, count: 101,
    parts: [fill("fr-power-capacity-fill", "departements", 4, propGetter("top_source"))],
    cats: POWER_CATS,
    title: { props: ["dep_name"], fallback: l3("省發電與儲能裝置容量", "Installed generation and storage capacity (department)", "県別の発電・蓄電設備容量") },
    fields: [
      mw("total_mw", "合計裝置容量", "Total installed capacity", "設備容量合計"),
      mw("mw_solar", "太陽光電", "Solar", "太陽光"), mw("mw_wind", "風力", "Wind", "風力"), mw("mw_hydro", "水力", "Hydro", "水力"),
      mw("mw_nuclear", "核能", "Nuclear", "原子力"), mw("mw_thermal", "非再生熱力", "Non-renewable thermal", "非再生可能エネルギーの火力"),
      mw("mw_bio", "生質能", "Bioenergy", "バイオエネルギー"), mw("mw_storage", "儲能（非水力）", "Storage (non-hydro)", "蓄電（水力以外）"), mw("mw_other", "其他", "Other", "その他"),
      { prop: "mw_per_km2", label: l3("每平方公里裝置容量", "Capacity per km²", "面積あたり設備容量"), kind: "num", unit: "MW／km²", digits: 2 },
      { prop: "installations", label: l3("登記設施數", "Registered installations", "登録設備数"), kind: "num" },
      { prop: "dep_name", label: l3("省（Département）", "Department", "県（デパルトマン）") },
    ],
    legendNotes: [
      l3("顏色＝各省裝置容量最大的來源（不是發電量）；ODRÉ 全國登記簿 143,712 筆只有市鎮碼、沒有座標，故依省加總 101 省（合計約 17.8 萬 MW，核電 16 省居首、光電 38 省、風力 16 省、水力 15 省、熱力 15 省、生質 1 省）；47 筆沒有省碼與聖皮耶等海外集體 3 個代碼未計入", "Colour = the source with the largest installed capacity in each department (capacity, not generation). The ODRÉ national register (143,712 rows) has only commune codes, no coordinates, so capacity is summed for 101 departments (about 178,000 MW; largest source: nuclear in 16 departments, solar 38, wind 16, hydro 15, thermal 15, bioenergy 1); 47 rows without a department code and 3 overseas-collectivity codes are not counted", "色＝県ごとに設備容量が最大の電源（発電量ではない）。ODRÉ 全国登録簿 143,712 件は市町村コードのみで座標がないため、101 県に集計（合計約 17.8 万 MW。最大電源は原子力 16 県・太陽光 38 県・風力 16 県・水力 15 県・火力 15 県・バイオ 1 県）。県コードのない 47 件と海外準県の 3 コードは集計外"),
      l3("登記簿含 36 kW 以下的家用光電彙總列；來源單位是 kW，本層換成 MW", "The register includes aggregated rows for installations under 36 kW; the source unit is kW and is converted to MW here", "登録簿には 36 kW 未満の集計行を含む。出典の単位は kW で、本レイヤーでは MW に換算"),
    ],
    popupNotes: [], sourceOrg: "ODRÉ（RTE／Enedis／ELD／EDF SEI）— Registre national des installations de production et de stockage d'électricité", sourceUrl: "https://odre.opendatasoft.com/explore/dataset/registre-national-installation-production-stockage-electricite-agrege/",
    license: LO2_L, fetchedAt: AT, opacity: 0.6, loading: loading("發電與儲能容量", "generation and storage capacity", "発電・蓄電設備容量"),
  },
];
