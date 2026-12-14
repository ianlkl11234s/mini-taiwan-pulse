/**
 * 印尼補洞（2026-12-15）規格驅動層（重用菲律賓規格引擎 `usePhDataLayer`；併進 `ID_DATA_SPECS`）：河川、水壩與水庫。
 * 資料、處理、查重結論與不做的項目見 taipei-gis-analytics `docs/topic-research/indonesia_opendata/fill_20261215/PLAN.md` 與各 `_manifest.json`。
 * 本檔只 import 型別與 idWavesLayers 的小工具（idDataLayers 會 spread 本檔）。
 * 配色：避開印尼既有同主題色（水資源：水利設施青綠、流域綠；能源：電廠橘紅；災害：斷層紅、InaRISK 紅橘綠；觀光：景點粉紅、營地琥珀）。
 */
import type { IdLayerSpec } from "./idWavesLayers";
import { KAB_FIELDS, NEAREST, ODBL, UNSTATED, cat, constGetter, l3, point, propGetter, str } from "./idWavesLayers";
import type { PhCat, PhPart } from "../../data/intlLayerShared";

const AT = "2026-12-15";
const loading = (zh: string, en: string, ja: string) => l3(`印尼${zh}載入中`, `Loading Indonesia ${en}`, `インドネシアの${ja}を読み込み中`);
const CC_BY_L = l3("CC BY（Global Dam Watch 網站標示「free CC BY license」，未標版本）", "CC BY (Global Dam Watch states 'free CC BY license'; version not stated)", "CC BY（Global Dam Watch は「free CC BY license」と記載。版は未記載）");

// ───── 河川 ─────
const RIVER_COLORS = { major: "#2563eb", trunk: "#0ea5e9", branch: "#22d3ee", small: "#7dd3fc", area: "#38bdf8" } as const;
const RIVER_CLASS = {
  major: l3("主幹（單線 ≥60 km）", "Main (single line ≥60 km)", "主幹（1 線 60 km 以上）"),
  trunk: l3("幹流（20–60 km）", "Trunk (20–60 km)", "幹流（20–60 km）"),
  branch: l3("支流（5–20 km）", "Branch (5–20 km)", "支流（5–20 km）"),
  small: l3("小溪（<5 km）", "Small stream (<5 km)", "小川（5 km 未満）"),
};
const RIVER_CATS: readonly PhCat[] = [
  cat("major", ["major"], RIVER_COLORS.major, "主幹（單線 ≥60 km；660）", "Main (single line ≥60 km; 660)", "主幹（1 線 60 km 以上。660）", { parts: ["id-rivers-line"] }),
  cat("trunk", ["trunk"], RIVER_COLORS.trunk, "幹流（20–60 km；3,601）", "Trunk (20–60 km; 3,601)", "幹流（20–60 km。3,601）", { parts: ["id-rivers-line"] }),
  cat("branch", ["branch"], RIVER_COLORS.branch, "支流（5–20 km；18,983）", "Branch (5–20 km; 18,983)", "支流（5–20 km。18,983）", { parts: ["id-rivers-line"] }),
  cat("small", ["small"], RIVER_COLORS.small, "小溪（<5 km；47,343）", "Small stream (<5 km; 47,343)", "小川（5 km 未満。47,343）", { parts: ["id-rivers-line"] }),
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
const CAP_NULL = ["!", ["has", "capacity_mcm"]] as unknown[];

// ───── 觀光村 ─────
const VILLAGE_COLOR = "#e879f9";
const VILLAGE_CATS: readonly PhCat[] = [
  cat("village", ["village"], VILLAGE_COLOR, "觀光村（Jadesta 登錄，2,533）", "Tourism village (Jadesta-registered, 2,533)", "観光村（Jadesta 登録。2,533）", { parts: ["id-village-tourism-circle"] }),
];

export const ID_FILL_SPECS: readonly IdLayerSpec[] = [
  {
    key: "idRivers", file: "id_rivers.pmtiles", sourceId: "id-rivers", srcMinzoom: 4, srcMaxzoom: 11, color: RIVER_COLORS.trunk, count: 72_982, opacity: 0.85,
    parts: [
      { id: "id-rivers-area-fill", sourceLayer: "areas", geom: "fill", minzoom: 6, cat: constGetter("area"), fillOpacity: 0.55 },
      { id: "id-rivers-line", sourceLayer: "lines", geom: "line", minzoom: 4, cat: propGetter("size_class"), lineWidth: { major: [1.8, 3.4], trunk: [1.2, 2.4], branch: [0.8, 1.6], small: [0.5, 1.1] } },
    ],
    cats: RIVER_CATS,
    title: { props: ["name"], fallback: l3("河川", "River", "河川"), fallbackBy: { prop: "size_class", map: RIVER_CLASS } },
    fields: [
      { prop: "size_class", label: l3("線長分級", "Length class", "線長区分"), map: RIVER_CLASS },
      { prop: "length_km", label: l3("這條線的長度", "Length of this line", "この線の長さ"), kind: "num", unit: "km", digits: 1 },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      ...KAB_FIELDS,
    ],
    legendNotes: [
      l3("BNPB 轉存的基本地形圖河川：線 70,587 條（來源 70,593；剔除零長度 2、完全相同 4）＋河川面 2,395，線長合計約 458,000 km", "BNPB-hosted base topographic map rivers: 70,587 lines (70,593 in the source; 2 zero-length and 4 exact duplicates removed) plus 2,395 river areas, about 458,000 km of lines in total", "BNPB 転載の基本地形図の河川：線 70,587（出典 70,593。長さ 0 の 2 と完全重複の 4 を除外）と河川面 2,395。線の総延長は約 458,000 km"),
      l3("來源沒有河序或等級（等級欄全為 0），分級是依單條線的長度（本站計算，不是水文河序）；一條河可能由多條線接成，所以長度不等於河長", "The source has no stream order or class (class fields are all 0); classes follow the length of each single line (computed here, not hydrological stream order). A river may consist of several lines, so length is not river length", "出典に河川次数や等級はない（等級欄はすべて 0）。区分は 1 本の線の長さによる（本サイトで計算。水文学的な次数ではない）。1 本の河川が複数の線でできていることがあり、長さは河川の長さではない"),
      l3("拉近才出現：主幹 z4 起、幹流 z6、支流 z8、小溪 z10；河川面 z6 起", "Appears as you zoom in: main from z4, trunk z6, branch z8, small streams z10; river areas from z6", "拡大すると現れる：主幹は z4、幹流 z6、支流 z8、小川 z10。河川面は z6 から"),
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
        size: { prop: "capacity_mcm", title: l3("水庫容量（百萬 m³）", "Reservoir capacity (million m³)", "貯水容量（百万 m³）"), bands: [{ min: 0, radius: 3.5, label: "<10" }, { min: 10, radius: 5.5, label: "10–100" }, { min: 100, radius: 8, label: "100–1,000" }, { min: 1000, radius: 11, label: "≥1,000" }] },
        hollow: { when: CAP_NULL, js: (p: Record<string, unknown>) => p.capacity_mcm == null, label: l3("空心＝來源未標容量", "Hollow = capacity not stated in the source", "白抜き＝出典に容量の記載なし") },
      } as Partial<PhPart>),
    ],
    cats: DAM_CATS,
    title: { props: ["name", "reservoir"], fallback: l3("水壩（來源未標名稱）", "Dam (name not stated)", "ダム（名称の記載なし）") },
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
    title: { props: ["name"], fallback: l3("觀光村（來源未標名稱）", "Tourism village (name not stated)", "観光村（名称の記載なし）") },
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
];

void str; void ODBL;
