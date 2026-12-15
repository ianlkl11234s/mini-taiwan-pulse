/**
 * 印尼補洞（2026-12-15）規格驅動層（重用菲律賓規格引擎 `usePhDataLayer`；併進 `ID_DATA_SPECS`）：河川、水壩與水庫。
 * 資料、處理、查重結論與不做的項目見 taipei-gis-analytics `docs/topic-research/indonesia_opendata/fill_20261215/PLAN.md` 與各 `_manifest.json`。
 * 本檔只 import 型別與 idWavesLayers 的小工具（idDataLayers 會 spread 本檔）。
 * 配色：避開印尼既有同主題色（水資源：水利設施青綠、流域綠；能源：電廠橘紅；災害：斷層紅、InaRISK 紅橘綠；觀光：景點粉紅、營地琥珀）。
 */
import type { IdLayerSpec } from "./idWavesLayers";
import { KAB_FIELDS, NEAREST, ODBL, UNSTATED, cat, constGetter, l3, point, propGetter, str } from "./idWavesLayers";
import type { PhCat, PhNote, PhPart } from "../../data/intlLayerShared";

const AT = "2026-12-15";
const loading = (zh: string, en: string, ja: string) => l3(`印尼${zh}載入中`, `Loading Indonesia ${en}`, `インドネシアの${ja}を読み込み中`);
const CC_BY_L = l3("CC BY（Global Dam Watch 網站標示「free CC BY license」，未標版本）", "CC BY (Global Dam Watch states 'free CC BY license'; version not stated)", "CC BY（Global Dam Watch は「free CC BY license」と記載。版は未記載）");

// ───── 河川 ─────
const RIVER_COLORS = { major: "#7aa7ff", trunk: "#38bdf8", branch: "#06b6d4", small: "#0891b2", area: "#38bdf8" } as const;
const RIVER_CLASS = {
  major: l3("60 km 以上", "60 km or longer", "60 km 以上"),
  trunk: l3("20–60 km", "20–60 km", "20–60 km"),
  branch: l3("5–20 km", "5–20 km", "5–20 km"),
  small: l3("未滿 5 km", "Under 5 km", "5 km 未満"),
};
const RIVER_CATS: readonly PhCat[] = [
  cat("major", ["major"], RIVER_COLORS.major, "60 km 以上（單一線段；660）", "60 km or longer (single line; 660)", "60 km 以上（1 線。660）", { parts: ["id-rivers-line"] }),
  cat("trunk", ["trunk"], RIVER_COLORS.trunk, "20–60 km（3,601）", "20–60 km (3,601)", "20–60 km（3,601）", { parts: ["id-rivers-line"] }),
  cat("branch", ["branch"], RIVER_COLORS.branch, "5–20 km（18,983）", "5–20 km (18,983)", "5–20 km（18,983）", { parts: ["id-rivers-line"] }),
  cat("small", ["small"], RIVER_COLORS.small, "未滿 5 km（47,343）", "Under 5 km (47,343)", "5 km 未満（47,343）", { parts: ["id-rivers-line"] }),
  cat("area", ["area"], RIVER_COLORS.area, "河川面（寬河道、河口；2,395）", "River area (wide channels, estuaries; 2,395)", "河川面（広い河道・河口。2,395）", { parts: ["id-rivers-area-fill"] }),
];

// ───── 水壩與水庫 ─────
const DAM_USE = {
  irrigation: l3("灌溉", "Irrigation", "灌漑"), hydropower: l3("水力發電", "Hydropower", "水力発電"),
  flood_control: l3("防洪", "Flood control", "洪水調節"), unknown: l3("來源未標", "Not stated", "記載なし"),
};
const DAM_COLOR = "#818cf8";
const DAM_CATS: readonly PhCat[] = [
  cat("dam", ["dam"], DAM_COLOR, "水壩（124；圓大小＝水庫容量）", "Dam (124; circle size = reservoir capacity)", "ダム（124。円の大きさ＝貯水容量）", { parts: ["id-dams-circle"] }),
  cat("reservoir", ["reservoir"], DAM_COLOR, "水庫範圍（83）", "Reservoir extent (83)", "貯水池の範囲（83）", { parts: ["id-dams-reservoir-fill"] }),
];
const DAM_BANDS = { prop: "capacity_mcm", title: l3("水庫容量（百萬 m³）", "Reservoir capacity (million m³)", "貯水容量（百万 m³）"), bands: [{ min: 0, radius: 3.5, label: "<10" }, { min: 10, radius: 5.5, label: "10–100" }, { min: 100, radius: 8, label: "100–1,000" }, { min: 1000, radius: 11, label: "≥1,000" }] };
const CAP_NULL = ["!", ["has", "capacity_mcm"]] as unknown[];

// ───── 觀光村 ─────
const VILLAGE_COLOR = "#84cc16";
const VILLAGE_CATS: readonly PhCat[] = [
  cat("village", ["village"], VILLAGE_COLOR, "觀光村（Jadesta 登錄，2,533）", "Tourism village (Jadesta-registered, 2,533)", "観光村（Jadesta 登録。2,533）", { parts: ["id-village-tourism-circle"] }),
];

// ───── 海事：燈塔、航標、渡輪（OSM，Geofabrik 2026-12-13 版）─────
const OSM_L = l3("ODbL 1.0（OpenStreetMap contributors）", "ODbL 1.0 (OpenStreetMap contributors)", "ODbL 1.0（OpenStreetMap contributors）");
const OSM_SRC = l3("OpenStreetMap contributors（Geofabrik 印尼檔，資料時點 2026-12-13）", "OpenStreetMap contributors (Geofabrik Indonesia extract, data as of 2026-12-13)", "OpenStreetMap contributors（Geofabrik インドネシア抽出、データ時点 2026-12-13）");
const NOT_FOR_NAV: PhNote = { text: l3("志工繪製，不可用於航行", "Volunteer-mapped; not for navigation", "ボランティア作成。航行には使用不可") };
const LH_COLOR = "#facc15";
const LH_CATS: readonly PhCat[] = [
  cat("lighthouse", ["lighthouse", "light"], LH_COLOR, "燈塔與航行燈（876）", "Lighthouses and navigation lights (876)", "灯台と航路灯（876）", { parts: ["id-lighthouses-circle"] }),
];
const MARK_TYPE = {
  beacon_lateral: l3("立標・側面標", "Beacon, lateral", "標識・側面標識"), beacon_cardinal: l3("立標・方位標", "Beacon, cardinal", "標識・方位標識"),
  beacon_isolated_danger: l3("立標・孤立障礙標", "Beacon, isolated danger", "標識・孤立障害標識"), beacon_special_purpose: l3("立標・專用標", "Beacon, special purpose", "標識・特殊標識"),
  buoy_lateral: l3("浮標・側面標", "Buoy, lateral", "ブイ・側面標識"), buoy_cardinal: l3("浮標・方位標", "Buoy, cardinal", "ブイ・方位標識"),
  buoy_isolated_danger: l3("浮標・孤立障礙標", "Buoy, isolated danger", "ブイ・孤立障害標識"), buoy_safe_water: l3("浮標・安全水域標", "Buoy, safe water", "ブイ・可航水域標識"),
  buoy_special_purpose: l3("浮標・專用標", "Buoy, special purpose", "ブイ・特殊標識"),
};
const BEACON_COLOR = "#c084fc";
const BUOY_COLOR = "#f472b6";
const MARK_CATS: readonly PhCat[] = [
  cat("beacon", ["beacon_lateral", "beacon_cardinal", "beacon_isolated_danger", "beacon_special_purpose"], BEACON_COLOR, "立標（固定在岸邊或淺灘，346）", "Beacon (fixed on shore or shoal, 346)", "標識（岸や浅瀬に固定、346）", { parts: ["id-nav-marks-circle"] }),
  cat("buoy", ["buoy_lateral", "buoy_cardinal", "buoy_isolated_danger", "buoy_safe_water", "buoy_special_purpose"], BUOY_COLOR, "浮標（漂在水面，176）", "Buoy (floating, 176)", "ブイ（浮標、176）", { parts: ["id-nav-marks-circle"] }),
];
const FERRY_COLOR = "#fb923c";
const FERRY_CATS: readonly PhCat[] = [cat("route", ["route"], FERRY_COLOR, "渡輪航線（951 條；往返合併）", "Ferry route (951; round trips merged)", "フェリー航路（951。往復は 1 本に統合）", { parts: ["id-ferries-line"] })];
const QUAKE_DEPTH_COLORS = { d0: "#dc2626", d30: "#f97316", d70: "#facc15", d150: "#38bdf8", d300: "#3949ab" } as const;
const QUAKE_MAG_BANDS = { prop: "mag", title: l3("規模（M）", "Magnitude (M)", "マグニチュード（M）"), bands: [{ min: 0, radius: 2.5, label: "4.5–4.9" }, { min: 5, radius: 4.5, label: "5.0–5.9" }, { min: 6, radius: 8, label: "6.0–6.9" }, { min: 7, radius: 13, label: "≥7.0" }] };
const QUAKE_CATS: readonly PhCat[] = [
  cat("d0", ["d0"], QUAKE_DEPTH_COLORS.d0, "深度 0–30 km（9,734）", "Depth 0–30 km (9,734)", "深さ 0–30 km（9,734）", { parts: ["id-hist-quakes-circle"] }),
  cat("d30", ["d30"], QUAKE_DEPTH_COLORS.d30, "30–70 km（20,921）", "30–70 km (20,921)", "30–70 km（20,921）", { parts: ["id-hist-quakes-circle"] }),
  cat("d70", ["d70"], QUAKE_DEPTH_COLORS.d70, "70–150 km（8,202）", "70–150 km (8,202)", "70–150 km（8,202）", { parts: ["id-hist-quakes-circle"] }),
  cat("d150", ["d150"], QUAKE_DEPTH_COLORS.d150, "150–300 km（3,777）", "150–300 km (3,777)", "150–300 km（3,777）", { parts: ["id-hist-quakes-circle"] }),
  cat("d300", ["d300"], QUAKE_DEPTH_COLORS.d300, "300 km 以上（1,761）", "300 km or deeper (1,761)", "300 km 以上（1,761）", { parts: ["id-hist-quakes-circle"] }),
];
const YESNO = { yes: l3("是", "Yes", "はい"), no: l3("否", "No", "いいえ") };

export const ID_FILL_SPECS: readonly IdLayerSpec[] = [
  {
    key: "idRivers", file: "id_rivers.pmtiles", sourceId: "id-rivers", srcMinzoom: 4, srcMaxzoom: 11, color: RIVER_COLORS.trunk, count: 72_982, opacity: 0.85,
    parts: [
      { id: "id-rivers-area-fill", sourceLayer: "areas", geom: "fill", minzoom: 6, cat: constGetter("area"), fillOpacity: 0.55 },
      { id: "id-rivers-line", sourceLayer: "lines", geom: "line", minzoom: 4, cat: propGetter("size_class"), lineWidth: { major: [1.3, 2.4], trunk: [1.3, 2.4], branch: [1.3, 2.4], small: [1.3, 2.4] } },
    ],
    cats: RIVER_CATS,
    title: { props: ["name"], fallback: l3("河川", "River", "河川"), fallbackBy: { prop: "size_class", map: RIVER_CLASS } },
    fields: [
      { prop: "size_class", label: l3("線段長度級距", "Line length band", "線の長さ区分"), map: RIVER_CLASS },
      { prop: "length_km", label: l3("這條線的長度", "Length of this line", "この線の長さ"), kind: "num", unit: "km", digits: 1 },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      ...KAB_FIELDS,
    ],
    legendNotes: [
      l3("BNPB 轉存的基本地形圖河川：線 70,587 條（來源 70,593；剔除零長度 2、完全相同 4）＋河川面 2,395，線長合計約 458,000 km", "BNPB-hosted base topographic map rivers: 70,587 lines (70,593 in the source; 2 zero-length and 4 exact duplicates removed) plus 2,395 river areas, about 458,000 km of lines in total", "BNPB 転載の基本地形図の河川：線 70,587（出典 70,593。長さ 0 の 2 と完全重複の 4 を除外）と河川面 2,395。線の総延長は約 458,000 km"),
      l3("來源沒有河序或等級（等級欄全為 0）。依來源單一線段長度分色，不是河川等級；一條河可能由多條線接成，所以長度不等於河長", "The source has no stream order or class (class fields are all 0). Colours follow the length of each single source line; this is not a river class. A river may consist of several lines, so length is not river length", "出典に河川次数や等級はない（等級欄はすべて 0）。色は出典の 1 本の線の長さによる区分で、河川の等級ではない。1 本の河川が複数の線でできていることがあり、長さは河川の長さではない"),
      l3("拉近才出現：60 km 以上 z4 起、20–60 km z5、5–20 km z7、未滿 5 km z10；河川面 z6 起", "Appears as you zoom in: 60 km or longer from z4, 20–60 km z5, 5–20 km z7, under 5 km z10; river areas from z6", "拡大すると現れる：60 km 以上は z4、20–60 km は z5、5–20 km は z7、5 km 未満は z10。河川面は z6 から"),
      l3("11,082 條線有名稱，其餘來源空白，不補", "11,082 lines have a name; the rest are blank in the source and not filled in", "名称があるのは 11,082 本。残りは出典が空白で補わない"),
    ],
    popupNotes: [NEAREST], sourceOrg: l3("BNPB Basemap／Sungai（原資料 BIG 基本地形圖），存取 2026-12-15", "BNPB Basemap / Sungai (original data: BIG base topographic map), accessed 2026-12-15", "BNPB Basemap／Sungai（原データ BIG 基本地形図）、2026-12-15 取得"),
    sourceUrl: "https://gis.bnpb.go.id/server/rest/services/Basemap/Sungai/MapServer", license: UNSTATED, fetchedAt: AT,
    loading: loading("河川", "rivers", "河川"),
  },
  {
    key: "idDams", file: "id_dams.pmtiles", sourceId: "id-dams", srcMinzoom: 3, srcMaxzoom: 12, color: DAM_COLOR, count: 207, opacity: 0.85,
    parts: [
      { id: "id-dams-reservoir-fill", sourceLayer: "reservoirs", geom: "fill", minzoom: 6, cat: constGetter("reservoir"), fillOpacity: 0.4 },
      point("id-dams-circle", "dams", 3, constGetter("dam"), {
        size: DAM_BANDS,
        hollow: { when: CAP_NULL, js: (p: Record<string, unknown>) => p.capacity_mcm == null, label: l3("空心＝來源未標容量", "Hollow = capacity not stated in the source", "白抜き＝出典に容量の記載なし") },
      } as Partial<PhPart>),
    ],
    cats: DAM_CATS, sizeLegend: [DAM_BANDS],
    title: { props: ["name", "reservoir"], fallback: l3("水壩", "Dam", "ダム") },
    fields: [
      { prop: "river", label: l3("河流", "River", "河川") },
      { prop: "dam_type", label: l3("壩型", "Dam type", "種別") },
      { prop: "year", label: l3("建成年", "Year built", "完成年"), kind: "year" },
      { prop: "height_m", label: l3("壩高", "Dam height", "堤高"), kind: "num", unit: "m", digits: 0 },
      { prop: "length_m", label: l3("壩長", "Dam length", "堤長"), kind: "num", unit: "m", digits: 0 },
      { prop: "capacity_mcm", label: l3("水庫容量", "Reservoir capacity", "貯水容量"), kind: "num", unit: l3("百萬 m³", "million m³", "百万 m³"), digits: 1 },
      { prop: "area_km2", label: l3("水庫面積", "Reservoir area", "貯水池面積"), kind: "num", unit: "km²", digits: 1 },
      { prop: "main_use", label: l3("主要用途", "Main use", "主な用途"), map: DAM_USE },
      { prop: "quality", label: l3("資料品質（來源評等）", "Data quality (source rating)", "データ品質（出典の評価）"), kind: "code" },
      ...KAB_FIELDS,
    ],
    legendNotes: [
      l3("Global Dam Watch v1.0（2024）印尼 124 座壩（有名稱 20 座）＋水庫範圍 83 面；這是全球資料庫，不是印尼水壩全名冊", "Global Dam Watch v1.0 (2024): 124 dams in Indonesia (20 named) plus 83 reservoir polygons; a global database, not a full Indonesian dam register", "Global Dam Watch v1.0（2024）：インドネシアのダム 124（名称あり 20）と貯水池 83 面。世界データベースであり、インドネシアのダム全名簿ではない"),
      l3("來源以 -99 表示缺值，這裡一律改成空白不顯示：容量空白 41 座、建成年空白 86 座、壩高空白 104 座；主要用途 113 座來源未標", "The source uses -99 for missing values; these are shown as blank: capacity blank for 41 dams, year blank for 86, height blank for 104; main use is not stated for 113", "出典は欠測を -99 で表す。ここでは空欄にして表示しない：容量空欄 41・完成年空欄 86・堤高空欄 104。主な用途は 113 が記載なし"),
      l3("與同國「水壩、堰與閘」（OpenStreetMap）重疊：124 座中 59 座在 5 km 內有 OSM 壩，65 座沒有；兩層是不同來源，不去重", "Overlap with this country's 'Dams, weirs and gates' (OpenStreetMap): 59 of the 124 have an OSM dam within 5 km and 65 do not; the two layers are separate sources and are not de-duplicated", "同国の「ダム・堰・水門」（OpenStreetMap）との重なり：124 のうち 59 は 5 km 以内に OSM のダムがあり、65 はない。出典が別のため重複排除しない"),
    ],
    popupNotes: [NEAREST], sourceOrg: l3("Global Dam Watch database v1.0（Lehner et al. 2024）", "Global Dam Watch database v1.0 (Lehner et al. 2024)", "Global Dam Watch database v1.0（Lehner et al. 2024）"),
    sourceUrl: "https://www.globaldamwatch.org/database", license: CC_BY_L, fetchedAt: AT,
    loading: loading("水壩與水庫", "dams and reservoirs", "ダムと貯水池"),
  },
  {
    key: "idVillageTourism", file: "id_village_tourism.pmtiles", sourceId: "id-village-tourism", srcMinzoom: 4, srcMaxzoom: 14, color: VILLAGE_COLOR, count: 2_533, opacity: 0.85,
    parts: [point("id-village-tourism-circle", "villages", 4, constGetter("village"), {} as Partial<PhPart>)],
    cats: VILLAGE_CATS,
    title: { props: ["name"], fallback: l3("觀光村", "Tourism village", "観光村") },
    fields: [
      { prop: "address", label: l3("地址（來源自填）", "Address (self-entered in the source)", "住所（出典で自己入力）") },
      { prop: "jadesta_id", label: l3("Jadesta 編號", "Jadesta ID", "Jadesta ID"), kind: "code" },
      ...KAB_FIELDS,
    ],
    legendNotes: [
      l3("Jadesta（印尼觀光部觀光村網）分布圖登錄的觀光村：抓到 6,340 筆（頁面自稱 6,357），保留 2,533 筆", "Tourism villages registered on the Jadesta map (Ministry of Tourism): 6,340 records fetched (the page states 6,357); 2,533 kept", "Jadesta（観光省の観光村サイト）の分布図に登録された観光村：6,340 件取得（ページ記載は 6,357）、2,533 件を採用"),
      l3("剔除 3,807 筆：同一座標有 4 村以上共用 2,503 筆（多為縣市中心或雅加達預設座標，雅加達預設點單獨 1,020 筆）、座標離登錄縣市超過 5 km 1,250 筆、不在任何縣市 5 km 內 54 筆；這是資料品質取捨，不代表那些村不存在", "3,807 removed: 2,503 sharing one coordinate with 3 or more other villages (mostly regency-centre or Jakarta default coordinates; the Jakarta default alone is 1,020), 1,250 more than 5 km from their registered regency, 54 outside any regency; a data-quality cut, not proof the villages do not exist", "3,807 件を除外：同一座標を 4 村以上で共有 2,503 件（県市中心やジャカルタの既定座標が多い。既定座標だけで 1,020 件）、登録県市から 5 km 超 1,250 件、どの県市の 5 km 以内にもない 54 件。データ品質上の取捨で、村の不在を意味しない"),
      l3("各村自行登錄，位置與名稱未經逐一查證；來源頁面沒有授權標示", "Villages register themselves; positions and names are not checked one by one; the source pages state no license", "各村が自己登録。位置・名称は 1 件ずつ検証されていない。出典ページにライセンス表示なし"),
      l3("不含村落頁的管理者姓名與電話（沒有抓取）；地址欄的電話與稱謂＋人名已清除", "Village-page contact names and phone numbers were not fetched; phone numbers and titled personal names in the address field were removed", "村ページの管理者名・電話は取得していない。住所欄の電話・敬称付き人名は除去"),
    ],
    popupNotes: [NEAREST], sourceOrg: l3("Kementerian Pariwisata（Jadesta 觀光村網），存取 2026-12-15", "Ministry of Tourism of Indonesia (Jadesta), accessed 2026-12-15", "観光省 Jadesta、2026-12-15 取得"),
    sourceUrl: "https://jadesta.kemenpar.go.id/sebaran", license: UNSTATED, fetchedAt: AT,
    loading: loading("觀光村", "tourism villages", "観光村"),
  },
  {
    key: "idLighthouses", file: "id_lighthouses_osm.pmtiles", sourceId: "id-lighthouses", srcMinzoom: 3, srcMaxzoom: 14, color: LH_COLOR, count: 876, opacity: 0.9,
    parts: [point("id-lighthouses-circle", "lighthouses", 3, propGetter("kind"), { hollow: { when: ["==", ["get", "kind"], "light"] as unknown[], js: (p: Record<string, unknown>) => p.kind === "light", label: l3("空心＝無名稱的航行燈", "Hollow = unnamed navigation light", "白抜き＝名称のない航路灯") } } as Partial<PhPart>)],
    cats: LH_CATS,
    title: { props: ["name"], fallback: l3("燈塔", "Lighthouse", "灯台") },
    fields: [
      { prop: "height_m", label: l3("高度", "Height", "高さ"), kind: "num", unit: "m", digits: 0 },
      { prop: "light_range_nm", label: l3("燈光射程", "Light range", "光達距離"), kind: "num", unit: l3("海里", "nautical miles", "海里"), digits: 0 },
      { prop: "light_character", label: l3("燈光特性", "Light character", "灯質") },
      { prop: "operator", label: l3("管理單位", "Operator", "管理者") },
      ...KAB_FIELDS,
    ],
    legendNotes: [
      l3("OSM 燈塔與航行燈 876 處（man_made=lighthouse，或 seamark 燈塔、主燈、副燈）；150 m 內重複合併 29 處、標示廢棄 1 處與印尼縣市 5 km 外 80 處（鄰國、公海）已排除", "876 OSM lighthouses and navigation lights (man_made=lighthouse or seamark lighthouse/major/minor light); 29 duplicates within 150 m merged, 1 disused and 80 more than 5 km from any Indonesian regency (neighbouring countries, open sea) excluded", "OSM の灯台・航路灯 876 件（man_made=lighthouse または seamark の灯台・主要灯・副灯）。150 m 以内の重複 29 件を統合、廃止 1 件とインドネシアの県市から 5 km 超の 80 件（隣国・公海）を除外"),
      l3("官方開放檔案查無燈塔名冊（BIG 海事服務只有外圍小島、BNPB 只有機場與港口），所以用 OSM；名稱只有 625 處", "No official open lighthouse list was found (BIG's maritime service has only outer islands, BNPB only airports and ports), so OSM is used; 625 have a name", "公式のオープンデータに灯台名簿は見つからず（BIG の海事サービスは外縁島のみ、BNPB は空港と港のみ）、OSM を使用。名称があるのは 625 件"),
      l3("OSM 志工繪製，覆蓋不均，不可用於航行", "Volunteer-mapped OSM data with uneven coverage; not for navigation", "ボランティアが作成した OSM データで網羅性にばらつきあり。航行には使用不可"),
    ],
    popupNotes: [NEAREST, NOT_FOR_NAV], sourceOrg: OSM_SRC, sourceUrl: "https://www.openstreetmap.org/copyright", license: OSM_L, fetchedAt: AT,
    loading: loading("燈塔", "lighthouses", "灯台"),
  },
  {
    key: "idNavMarks", file: "id_nav_marks_osm.pmtiles", sourceId: "id-nav-marks", srcMinzoom: 4, srcMaxzoom: 14, color: BEACON_COLOR, count: 523, opacity: 0.9,
    parts: [point("id-nav-marks-circle", "marks", 4, propGetter("mark_type"), {} as Partial<PhPart>)],
    cats: MARK_CATS,
    title: { props: ["name"], fallback: l3("航標", "Navigation mark", "航路標識"), fallbackBy: { prop: "mark_type", map: MARK_TYPE } },
    fields: [
      { prop: "mark_type", label: l3("類型", "Type", "種類"), map: MARK_TYPE },
      { prop: "category", label: l3("側面標方向", "Lateral category", "側面標識の区分"), kind: "code" },
      { prop: "colour", label: l3("顏色", "Colour", "色"), kind: "code" },
      { prop: "light_character", label: l3("燈光特性", "Light character", "灯質") },
      ...KAB_FIELDS,
    ],
    legendNotes: [
      l3("OSM seamark 立標與浮標 523 處（593 筆中，印尼縣市 5 km 外 70 處已排除）；這不是官方航標表，覆蓋遠少於實際數量", "523 OSM seamark beacons and buoys (70 of 593 more than 5 km from any Indonesian regency excluded); not an official navaid list, and coverage is far below the real number", "OSM seamark の標識・ブイ 523 件（593 件中、インドネシアの県市から 5 km 超の 70 件を除外）。公式の航路標識表ではなく、実数よりはるかに少ない"),
      l3("OSM 志工繪製，不可用於航行", "Volunteer-mapped OSM data; not for navigation", "ボランティア作成の OSM データ。航行には使用不可"),
    ],
    popupNotes: [NEAREST, NOT_FOR_NAV], sourceOrg: OSM_SRC, sourceUrl: "https://www.openstreetmap.org/copyright", license: OSM_L, fetchedAt: AT,
    loading: loading("航標", "navigation marks", "航路標識"),
  },
  {
    key: "idFerries", file: "id_ferries_osm.pmtiles", sourceId: "id-ferries", srcMinzoom: 3, srcMaxzoom: 12, color: FERRY_COLOR, count: 951, opacity: 0.9,
    parts: [{ id: "id-ferries-line", sourceLayer: "routes", geom: "line", minzoom: 3, cat: constGetter("route") }],
    cats: FERRY_CATS,
    title: { props: ["name"], fallback: l3("渡輪航線", "Ferry route", "フェリー航路") },
    fields: [
      { prop: "operator", label: l3("營運者", "Operator", "運航者") },
      { prop: "from", label: l3("起點", "From", "起点") },
      { prop: "to", label: l3("終點", "To", "終点") },
      { prop: "duration", label: l3("航行時間", "Duration", "所要時間") },
      { prop: "vehicles", label: l3("可載車", "Carries vehicles", "車両の積載"), map: YESNO },
      { prop: "length_km", label: l3("航線長度", "Route length", "航路長"), kind: "num", unit: "km", digits: 1 },
      { prop: "n_directions", label: l3("合併的方向數", "Directions merged", "統合した方向数"), kind: "num", digits: 0 },
      { prop: "cross_border", label: l3("跨國航線", "Cross-border route", "国際航路"), map: YESNO },
      { prop: "incomplete", label: l3("航線不完整", "Route incomplete", "航路が不完全"), map: { yes: YESNO.yes } },
      ...KAB_FIELDS,
    ],
    legendNotes: [
      l3("OSM route=ferry 951 條：384 條關聯（成員線段合併）加上沒掛在關聯下的線；往返兩條幾何相同者 177 條已合併；碰不到印尼的 4 條已排除", "951 OSM route=ferry routes: 384 relations (member segments merged) plus lines not in any relation; 177 round-trip duplicates with identical geometry merged; 4 not touching Indonesia excluded", "OSM route=ferry 951 本：関係 384（メンバー線分を結合）と関係に属さない線。幾何が同一の往復 177 本を統合、インドネシアに接しない 4 本を除外"),
      l3("資料取自 Geofabrik 的印尼裁切檔：跨國航線可能在國界被切斷，11 條端點在印尼陸地 22 km 外已標「跨國航線」；1 條缺成員線段，標「航線不完整」，沒有補線", "From Geofabrik's Indonesia-clipped extract: cross-border routes may be cut at the clip edge; 11 routes with an end more than 22 km from Indonesian land are marked cross-border; 1 route is missing member segments and marked incomplete, with no lines added", "Geofabrik のインドネシア切り出しファイル由来：国際航路は切り出し境界で途切れることがある。端点がインドネシアの陸地から 22 km 超の 11 本を国際航路と表示、メンバー線分が欠けた 1 本は不完全と表示し、線は補っていない"),
      l3("停航的航線可能仍留在 OSM；OSM 志工繪製，不可用於航行", "Discontinued routes may remain in OSM; volunteer-mapped, not for navigation", "運休した航路が OSM に残ることがある。ボランティア作成で航行には使用不可"),
    ],
    popupNotes: [NEAREST, NOT_FOR_NAV], sourceOrg: OSM_SRC, sourceUrl: "https://www.openstreetmap.org/copyright", license: OSM_L, fetchedAt: AT,
    loading: loading("渡輪航線", "ferry routes", "フェリー航路"),
  },
  {
    key: "idHistQuakes", file: "id_usgs_quakes.pmtiles", sourceId: "id-hist-quakes", srcMinzoom: 3, srcMaxzoom: 10, color: QUAKE_DEPTH_COLORS.d30, count: 44_395, opacity: 0.85,
    parts: [point("id-hist-quakes-circle", "quakes", 3, propGetter("depth_class"), { size: QUAKE_MAG_BANDS, largeOnTop: { fillOpacity: 0.35 } } as Partial<PhPart>)],
    cats: QUAKE_CATS, sizeLegend: [QUAKE_MAG_BANDS],
    title: { props: ["place"], fallback: l3("地震", "Earthquake", "地震") },
    fields: [
      { prop: "time_utc", label: l3("時間（UTC）", "Time (UTC)", "時刻（UTC）") },
      { prop: "mag", label: l3("規模", "Magnitude", "マグニチュード"), kind: "num", digits: 1 },
      { prop: "mag_type", label: l3("規模類型", "Magnitude type", "規模の種類"), kind: "code" },
      { prop: "depth_km", label: l3("深度", "Depth", "深さ"), kind: "num", unit: "km", digits: 1 },
      { prop: "event_id", label: l3("USGS 事件 id", "USGS event id", "USGS イベント ID"), kind: "code" },
    ],
    legendNotes: [
      l3("USGS ComCat 目錄，規模 4.5 以上，1976-01-01 至 2026-12-14（UTC）共 44,395 筆；小於 4.5 不收。這是靜態快照，不會更新；不是 BMKG 官方目錄（BMKG 擋連線）", "USGS ComCat catalogue, magnitude 4.5 and above, 1976-01-01 to 2026-12-14 (UTC), 44,395 events; below 4.5 not included. A static snapshot that is not updated; not the official BMKG catalogue (BMKG blocks connections)", "USGS ComCat カタログ、M4.5 以上、1976-01-01〜2026-12-14（UTC）の 44,395 件。4.5 未満は収録しない。更新されない静的スナップショットで、BMKG 公式カタログではない（BMKG は接続を遮断）"),
      l3("範圍框（緯度 -12～8、經度 94～142）內的震央，含鄰國與外海，不是印尼境內", "Epicentres inside a bounding box (lat -12 to 8, lon 94 to 142), including neighbouring countries and open sea; not limited to Indonesia", "範囲枠（緯度 -12〜8、経度 94〜142）内の震央で、隣国や沖合を含む。インドネシア国内に限らない"),
      l3("拉近才出現：M6.0 以上 z3 起、M5.5 以上 z4、M5.0 以上 z5、M4.5–4.9 要 z6 起", "Appears as you zoom in: M6.0+ from z3, M5.5+ z4, M5.0+ z5, M4.5–4.9 from z6", "拡大すると現れる：M6.0 以上は z3、M5.5 以上は z4、M5.0 以上は z5、M4.5〜4.9 は z6 から"),
      l3("和站上「全球地震」（近期、會動）不同：這層是 1976 年以來的歷史目錄，靜態不更新", "Unlike the site's Global Earthquakes layer (recent, live), this is a historical catalogue since 1976 and is static", "サイトの「世界の地震」（直近・更新あり）と違い、1976 年以降の履歴カタログで更新されない"),
    ],
    popupNotes: [], sourceOrg: l3("U.S. Geological Survey, ANSS ComCat（FDSN event 服務）", "U.S. Geological Survey, ANSS ComCat (FDSN event service)", "U.S. Geological Survey, ANSS ComCat（FDSN event サービス）"),
    sourceUrl: "https://earthquake.usgs.gov/fdsnws/event/1/", license: l3("公有領域（USGS，美國政府著作）", "Public domain (USGS, US government work)", "パブリックドメイン（USGS、米国政府著作物）"), fetchedAt: AT,
    loading: loading("歷史地震", "historical earthquakes", "歴史地震"),
  },
];

void str; void ODBL;
