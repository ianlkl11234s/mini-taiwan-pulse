/**
 * 泰國補洞（2026-12-15）規格：地方重要濕地點、大型水庫、公路交通量偵測器、FIO 造林地、近岸海底等深線、燈塔與航標、渡輪航線。
 * 併進 `TH_DATA_SPECS`（thDataLayers.ts）走泰國規格引擎（重用菲律賓 `usePhDataLayer`）；資料、處理、查重與不做的項目見 taipei-gis-analytics
 * `docs/topic-research/thailand_opendata/fill_20261215/PLAN.md` 與各 `_manifest.json`。
 * 只 import 型別（thDataLayers 會 spread 本檔）；色盤與輔助函式在此各寫一份。
 * 配色：避開泰國既有同主題色（交通：站、路網、加油站琥珀，平交道橘，事故紅，天橋綠；自然保育：保留林綠、國家公園深綠、拉姆薩天藍；
 * 水資源：流域、灌溉專案天藍；海洋：棲地粉、保護區天藍、潮位青、海岸侵蝕橘）。
 * 授權空白的官方來源（NGIS、DOH、thaiwater）照常上線，圖例寫「授權未明示」（使用者 2026-11-21 決定）；OSM 層署名 © OpenStreetMap contributors（ODbL）。
 */
import type { ThLayerSpec } from "./thDataLayers";
import type { L3, PhCat, PhCatGetter, PhField, PhNote, PhPart, PhSizeBands } from "../../data/intlLayerShared";

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const propGetter = (prop: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", prop], ""]], js: (p) => str(p[prop]) });
const constGetter = (v: string): PhCatGetter => ({ expr: ["literal", v], js: () => v });
const cat = (id: string, values: readonly string[], color: string, label: L3, extra: Partial<PhCat> = {}): PhCat => ({ id, values, color, label, ...extra });
const pt = (id: string, sourceLayer: string, minzoom: number, getter: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom, cat: getter, ...extra });
const linePart = (id: string, sourceLayer: string, minzoom: number, getter: PhCatGetter, lineWidth: Readonly<Record<string, readonly [number, number]>>, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom, cat: getter, lineWidth, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`泰國${zh}載入中`, `Loading Thailand ${en}`, `タイの${ja}を読み込み中`);

const FETCHED = "2026-12-15";
const UNSTATED = l3("授權未明示", "License not stated", "ライセンスは明示されていない");
const ODBL_L = l3("ODbL 1.0（© OpenStreetMap contributors）", "ODbL 1.0 (© OpenStreetMap contributors)", "ODbL 1.0（© OpenStreetMap contributors）");
const OSM_URL = "https://www.openstreetmap.org/copyright";
const NEAREST_NOTE: PhNote = { text: l3("點落在府界外（岸邊、河道），府取最近者", "Point lies outside province polygons (shore, river); nearest province used", "点が県境の外（海岸・河道）にあり、最寄りの県を採用"), when: (p) => str(p.province_method) === "nearest" };
const PROVINCE_FIELDS: readonly PhField[] = [
  { prop: "province_th", label: l3("府（泰文）", "Province (Thai)", "県（タイ語）") },
  { prop: "province_en", label: l3("府（英文）", "Province (English)", "県（英語）") },
];

// ───── 地方重要濕地點 ─────
const WETLAND_COLOR = "#14b8a6";
// ───── 大型水庫 ─────
const RESERVOIR_COLOR = "#2563eb";
const RESERVOIR_BANDS: PhSizeBands = {
  prop: "max_storage_mcm", title: l3("最大蓄水量（百萬立方公尺）", "Maximum storage (million m³)", "最大貯水量（百万 m³）"),
  bands: [{ min: 0, radius: 4, label: "<500" }, { min: 500, radius: 6, label: "500–2,000" }, { min: 2000, radius: 8.5, label: "2,000–10,000" }, { min: 10000, radius: 12, label: "≥10,000" }],
};
// ───── 交通量偵測器 ─────
const SENSOR_COLOR = "#a855f7";
// ───── FIO 造林地 ─────
const FIO_COLOR = "#ca8a04";
// ───── 海底等深線 ─────
const DEPTH_CATS: readonly PhCat[] = [
  cat("d0", ["0-2"], "#7dd3fc", l3("0–2 公尺（1,271）", "0–2 m (1,271)", "0–2 m（1,271）")),
  cat("d2", ["2-5"], "#38bdf8", l3("2–5 公尺（837）", "2–5 m (837)", "2–5 m（837）")),
  cat("d5", ["5-10"], "#0ea5e9", l3("5–10 公尺（937）", "5–10 m (937)", "5–10 m（937）")),
  cat("d10", ["10-20"], "#0284c7", l3("10–20 公尺（1,178）", "10–20 m (1,178)", "10–20 m（1,178）")),
  cat("d20", ["20-30"], "#4f46e5", l3("20–30 公尺（748）", "20–30 m (748)", "20–30 m（748）")),
  cat("d30", ["30+"], "#7e22ce", l3("30 公尺以上（686）", "30 m and deeper (686)", "30 m 以深（686）")),
];
// ───── 燈塔與航標 ─────
const KIND_MAP: Record<string, L3> = {
  lighthouse: l3("燈塔", "Lighthouse", "灯台"),
  light: l3("航標燈（小型燈塔、燈標）", "Navigation light", "航路標識灯"),
  mark: l3("浮標與標桿", "Buoy or beacon", "浮標・標柱"),
};
// ───── 渡輪航線 ─────
const FERRY_COLOR = "#0891b2";

export const TH_FILL_SPECS: readonly ThLayerSpec[] = [
  {
    key: "thLocalWetlands", file: "th_local_wetlands.pmtiles", sourceId: "th-local-wetlands", srcMinzoom: 4, srcMaxzoom: 14, color: WETLAND_COLOR, count: 36_408,
    parts: [pt("th-local-wetlands-circle", "wetlands", 7, constGetter("wetland"), { small: true })],
    cats: [cat("wetland", ["wetland"], WETLAND_COLOR, l3("地方重要濕地點（36,408）", "Local important wetland point (36,408)", "地方の重要湿地の点（36,408）"))],
    heat: { intensity: 2 },
    title: { props: [], fallback: l3("地方重要濕地點", "Local important wetland", "地方の重要湿地") },
    fields: [
      { prop: "tambon_th", label: l3("區（tambon，泰文）", "Sub-district (tambon, Thai)", "区（tambon、タイ語）") },
      { prop: "tambon_en", label: l3("區（tambon，英文）", "Sub-district (tambon, English)", "区（tambon、英語）") },
      { prop: "amphoe_th", label: l3("縣（amphoe，泰文）", "District (amphoe, Thai)", "郡（amphoe、タイ語）") },
      { prop: "amphoe_en", label: l3("縣（amphoe，英文）", "District (amphoe, English)", "郡（amphoe、英語）") },
      ...PROVINCE_FIELDS,
      { prop: "src_fid", label: l3("來源編號（FID）", "Source id (FID)", "出典 ID（FID）"), kind: "code" },
    ],
    legendNotes: [
      l3("DWR 地方重要濕地點 36,408 點，分布在 76／77 府（來源沒有暖武里府的點）；只有點位，沒有範圍面；低縮放為熱區，放大後顯示個別點", "36,408 DWR local important wetland points in 76 of 77 provinces (the source has no points in Nonthaburi); points only, no extents; heat at low zoom, individual points when zoomed in", "DWR の地方重要湿地 36,408 点で 76／77 県に分布（出典にノンタブリー県の点はない）。点のみで範囲面はなく、低ズームはヒート、拡大すると個別点"),
      l3("來源的名稱、類型、地址欄位在伺服器端轉碼時損毀，無法還原，所以不顯示名稱與類型；所在區、縣、府取自行政區界的空間判定", "The source's name, type and address fields were corrupted by a wrong text conversion on the server and cannot be restored, so no name or type is shown; sub-district, district and province come from a spatial join with the administrative boundaries", "出典の名称・種別・住所欄はサーバー側の文字コード変換で壊れており復元できないため、名称と種別は表示しない。区・郡・県は行政界との空間判定"),
      l3("與「拉姆薩濕地」（國際重要濕地 15 處）是不同資料集：這裡是地方層級的小型濕地點", "A different dataset from Ramsar Sites (15 internationally important wetlands): these are small local-level wetland points", "「ラムサール湿地」（国際的に重要な 15 か所）とは別のデータセットで、こちらは地方レベルの小規模な湿地の点"),
    ],
    popupNotes: [NEAREST_NOTE],
    sourceOrg: l3("กรมทรัพยากรน้ำ（DWR）地方重要濕地點（gis.dwr.go.th）；存取 2026-12-15", "Department of Water Resources (DWR) local important wetland points (gis.dwr.go.th); accessed 2026-12-15", "水資源局（DWR）地方の重要湿地の点（gis.dwr.go.th）、2026-12-15 取得"),
    sourceUrl: "https://gdcatalog.go.th/dataset/gdpublish-dwr-81-04", license: l3("Open Data Common（推定，條款全文未讀到）", "Open Data Common (presumed; full terms not read)", "Open Data Common（推定、条項全文は未確認）"), fetchedAt: FETCHED,
    loading: loading("地方重要濕地點", "local important wetlands", "地方の重要湿地"),
  },
  {
    key: "thLargeReservoirs", file: "th_large_reservoirs.pmtiles", sourceId: "th-large-reservoirs", srcMinzoom: 4, srcMaxzoom: 14, color: RESERVOIR_COLOR, count: 35,
    parts: [pt("th-large-reservoirs-circle", "reservoirs", 4, constGetter("reservoir"), { size: RESERVOIR_BANDS })],
    cats: [cat("reservoir", ["reservoir"], RESERVOIR_COLOR, l3("大型水庫（35）", "Large reservoir (35)", "大規模貯水池（35）"))],
    sizeLegend: [RESERVOIR_BANDS],
    title: { props: ["name_th", "name_en"], fallback: l3("大型水庫", "Large reservoir", "大規模貯水池") },
    fields: [
      { prop: "name_en", label: l3("英文名稱", "English name", "英語名"), unlessSameAs: "name_th" },
      { prop: "max_storage_mcm", label: l3("最大蓄水量", "Maximum storage", "最大貯水量"), kind: "num", unit: l3("百萬立方公尺", "million m³", "百万 m³"), digits: 1 },
      { prop: "normal_storage_mcm", label: l3("正常蓄水量", "Normal storage", "常時貯水量"), kind: "num", unit: l3("百萬立方公尺", "million m³", "百万 m³"), digits: 1 },
      { prop: "basin_th", label: l3("流域（泰文）", "Basin (Thai)", "流域（タイ語）") },
      { prop: "basin_en", label: l3("流域（英文）", "Basin (English)", "流域（英語）") },
      { prop: "src_tambon_th", label: l3("區（tambon，來源，泰文）", "Sub-district (tambon, source, Thai)", "区（tambon、出典、タイ語）") },
      { prop: "src_amphoe_th", label: l3("縣（amphoe，來源，泰文）", "District (amphoe, source, Thai)", "郡（amphoe、出典、タイ語）") },
      ...PROVINCE_FIELDS,
      { prop: "dam_id", label: l3("thaiwater 水庫編號", "thaiwater reservoir id", "thaiwater 貯水池 ID"), kind: "code" },
    ],
    legendNotes: [
      l3("thaiwater 大型水庫名冊 35 座（2026-12-14 報表快照），分布在 26／77 府；圓大小依最大蓄水量", "35 large reservoirs in the thaiwater list (2026-12-14 report snapshot) across 26 of 77 provinces; circle size follows maximum storage", "thaiwater の大規模貯水池名簿 35 か所（2026-12-14 の報告スナップショット）、26／77 県に分布。円の大きさは最大貯水量"),
      l3("只取名稱、位置、蓄水容量等靜態欄位，不含每日蓄水量與入流量，不是即時資料", "Only static fields (name, position, storage capacity); no daily storage or inflow, not live data", "名称・位置・貯水容量などの静的項目のみで、日別の貯水量・流入量は含まず、リアルタイムデータではない"),
      l3("容量單位為百萬立方公尺（來源未標單位，以 Bhumibol 13,462、Sirikit 10,508、Lam Pao 2,450 與公開資料相符判定）", "Capacity unit is million m³ (the source states no unit; judged from Bhumibol 13,462, Sirikit 10,508 and Lam Pao 2,450 matching published figures)", "容量の単位は百万 m³（出典に単位の記載なし。Bhumibol 13,462・Sirikit 10,508・Lam Pao 2,450 が公開資料と一致することから判断）"),
      l3("只有 35 座大型水庫；中小型水庫不在這層（RID 灌溉專案層另有水庫類 409 處）", "Only 35 large reservoirs; small and medium ones are not in this layer (the RID irrigation-projects layer has 409 reservoir-type projects)", "大規模貯水池 35 か所のみ。中小規模は含まない（RID 灌漑事業レイヤーに貯水池タイプ 409 件）"),
    ],
    popupNotes: [NEAREST_NOTE],
    sourceOrg: l3("thaiwater.net（HII／RID 水情入口）大型水庫名冊；存取 2026-12-15", "thaiwater.net (HII / RID water situation portal) large-reservoir list; accessed 2026-12-15", "thaiwater.net（HII／RID 水情ポータル）大規模貯水池名簿、2026-12-15 取得"),
    sourceUrl: "https://www.thaiwater.net/", license: UNSTATED, fetchedAt: FETCHED,
    opacity: 0.95, loading: loading("大型水庫", "large reservoirs", "大規模貯水池"),
  },
  {
    key: "thTrafficSensors", file: "th_traffic_sensors.pmtiles", sourceId: "th-traffic-sensors", srcMinzoom: 5, srcMaxzoom: 14, color: SENSOR_COLOR, count: 234,
    parts: [pt("th-traffic-sensors-circle", "sensors", 5, constGetter("sensor"), { small: true })],
    cats: [cat("sensor", ["sensor"], SENSOR_COLOR, l3("交通量偵測器位置（234）", "Traffic-counter location (234)", "交通量計測器の位置（234）"))],
    title: { props: ["site_code"], fallback: l3("交通量偵測器", "Traffic counter", "交通量計測器") },
    fields: [
      { prop: "highway_code", label: l3("國道編號", "Highway number", "国道番号"), kind: "code" },
      { prop: "highway_name_th", label: l3("國道名稱（泰文）", "Highway name (Thai)", "国道名（タイ語）") },
      { prop: "road_name_th", label: l3("路段（泰文）", "Section (Thai)", "区間（タイ語）") },
      { prop: "km", label: l3("里程", "Kilometre post", "キロポスト"), kind: "code" },
      { prop: "directions", label: l3("方向（來源 IN／OUT）", "Directions (source IN / OUT)", "方向（出典 IN／OUT）"), kind: "code" },
      { prop: "n_records", label: l3("來源筆數", "Source records", "出典の件数"), kind: "num" },
      { prop: "update_date", label: l3("來源更新日", "Source updated", "出典更新日"), kind: "code" },
      ...PROVINCE_FIELDS,
    ],
    legendNotes: [
      l3("DOH 永久式交通量偵測器位置（BE 2568＝2025；來源 WFS 2026-05-21）：來源 465 筆（多數每個方向一筆）合併為 234 個位置，分布在 71／77 府", "DOH permanent traffic-counter locations (BE 2568 = 2025; source WFS 2026-05-21): 465 source records (mostly one per direction) merged into 234 locations in 71 of 77 provinces", "DOH の常設交通量計測器の位置（BE 2568＝2025、出典 WFS 2026-05-21）。出典 465 件（多くは方向別に 1 件）を 234 か所に統合、71／77 県に分布"),
      l3("只有位置，沒有交通量數值（來源就沒有）；只含 DOH 管轄的國道", "Locations only, no traffic counts (the source has none); DOH national highways only", "位置のみで交通量の値はない（出典にない）。DOH 管轄の国道のみ"),
    ],
    popupNotes: [NEAREST_NOTE],
    sourceOrg: l3("กรมทางหลวง（Department of Highways）交通量偵測器位置 BE 2568；存取 2026-12-15", "Department of Highways (DOH) traffic-counter locations BE 2568; accessed 2026-12-15", "Department of Highways（DOH）交通量計測器の位置 BE 2568、2026-12-15 取得"),
    sourceUrl: "https://gdcatalog.go.th/dataset/gdpublish-traffic-sensor-pnt", license: UNSTATED, fetchedAt: FETCHED,
    loading: loading("交通量偵測器", "traffic counters", "交通量計測器"),
  },
  {
    key: "thFioPlantations", file: "th_fio_plantations.pmtiles", sourceId: "th-fio-plantations", srcMinzoom: 4, srcMaxzoom: 13, color: FIO_COLOR, count: 229,
    parts: [{ id: "th-fio-plantations-fill", sourceLayer: "plantations", geom: "fill", minzoom: 4, cat: constGetter("plantation"), fillOpacity: 0.4, lowZoomHalo: { maxzoom: 9, width: [5, 2], blur: [2.5, 1] } }],
    cats: [cat("plantation", ["plantation"], FIO_COLOR, l3("FIO 造林地邊界（229）", "FIO plantation boundary (229)", "FIO 植林地の境界（229）"))],
    title: { props: ["plantation_th"], fallback: l3("FIO 造林地", "FIO plantation", "FIO 植林地") },
    fields: [
      { prop: "region_office_th", label: l3("FIO 區域辦事處（泰文）", "FIO regional office (Thai)", "FIO 地域事務所（タイ語）") },
      { prop: "district_office_th", label: l3("FIO 分區辦事處（泰文）", "FIO district office (Thai)", "FIO 地区事務所（タイ語）") },
      { prop: "area_km2", label: l3("面積（依幾何計算）", "Area (from geometry)", "面積（形状から計算）"), kind: "area" },
      ...PROVINCE_FIELDS,
    ],
    legendNotes: [
      l3("FIO（森林工業組織）經營的造林專案邊界 229 面，合計約 1,761 km²，分布在 54／77 府；中位面積 4.3 km²，38 塊小於 1 km²，拉遠時以模糊外框標出位置", "229 plantation-project boundaries run by FIO (Forest Industry Organization), about 1,761 km² in total, in 54 of 77 provinces; median area 4.3 km², 38 smaller than 1 km², shown with blurred outlines when zoomed out", "FIO（森林工業公社）が運営する植林事業の境界 229 面、合計約 1,761 km²、54／77 県に分布。中央値は 4.3 km²、38 面は 1 km² 未満で、縮小時はぼかした外枠で位置を示す"),
      l3("不是全國森林：國有保留林、森林公園是不同機關的資料，見各自圖層；來源另有 245 個位置點，未取", "Not national forest cover: reserved forests and forest parks are other agencies' data in their own layers; the source also has 245 location points, not used", "全国の森林ではない。国有保存林・森林公園は別機関のデータで各レイヤーを参照。出典にはほかに位置点 245 があるが未使用"),
      l3("面積依 WGS84 橢球重算（來源面積欄是網路麥卡托平方公尺，不採用）；辦事處名稱縮寫 ออป. 照來源保留", "Areas recomputed on the WGS84 ellipsoid (the source area field is in Web Mercator square metres and is not used); office-name abbreviation ออป. kept as in the source", "面積は WGS84 楕円体で再計算（出典の面積欄はウェブメルカトルの平方メートルのため不使用）。事務所名の略称 ออป. は出典のまま"),
    ],
    popupNotes: [],
    sourceOrg: l3("องค์การอุตสาหกรรมป่าไม้（FIO）造林地邊界（NGIS 代管）；存取 2026-12-15", "Forest Industry Organization (FIO) plantation boundaries (hosted by NGIS); accessed 2026-12-15", "森林工業公社（FIO）植林地の境界（NGIS 管理）、2026-12-15 取得"),
    sourceUrl: "https://ngis.go.th/", license: UNSTATED, fetchedAt: FETCHED,
    opacity: 0.8, loading: loading("FIO 造林地", "FIO plantations", "FIO 植林地"),
  },
  {
    key: "thBathymetry", file: "th_bathymetry.pmtiles", sourceId: "th-bathymetry", srcMinzoom: 5, srcMaxzoom: 12, color: "#0ea5e9", count: 5_657,
    parts: [linePart("th-bathymetry-line", "contours", 5, propGetter("depth_band"), Object.fromEntries(["0-2", "2-5", "5-10", "10-20", "20-30", "30+"].map((b) => [b, [0.7, 1.3] as const])), { lowZoomLine: { zoom: 8, width: 0.4, opacity: 0.6 } })],
    cats: DEPTH_CATS,
    title: { props: [], fallback: l3("海底等深線", "Depth contour", "海底等深線") },
    fields: [
      { prop: "depth_m", label: l3("水深", "Depth", "水深"), kind: "num", unit: "m", digits: 1 },
      { prop: "contour_id", label: l3("來源等深線編號", "Source contour id", "出典の等深線 ID"), kind: "code" },
      { prop: "province_th_src", label: l3("府（來源，泰文）", "Province (source, Thai)", "県（出典、タイ語）") },
      { prop: "province_en_src", label: l3("府（來源，英文）", "Province (source, English)", "県（出典、英語）") },
    ],
    legendNotes: [
      l3("DMR 近岸海底等深線 5,657 條（檔案日期 2022-02-28），只涵蓋暹羅灣沿岸 15 府；安達曼海側沒有。顏色表示水深，括號內為線數", "5,657 DMR nearshore depth contours (file dated 2022-02-28), covering only 15 coastal provinces on the Gulf of Thailand; none on the Andaman Sea side. Colour shows depth; counts in brackets", "DMR の沿岸海底等深線 5,657 本（ファイル日付 2022-02-28）。タイ湾沿岸 15 県のみで、アンダマン海側はない。色は水深、括弧内は本数"),
      l3("等深線間隔各處不同（淺水區 0.5–5 公尺），資料以方塊狀範圍分布、之間有空白，不是全灣完整：例如蘇梅島（Ko Samui）周邊 20 公里內沒有線，芭達雅外海東經 100.5–100.7、北緯 12.64–12.75 也沒有線；水深基準面來源未標", "Contour spacing varies (0.5–5 m in shallow water); data come in block-shaped extents with gaps between them, so the Gulf is not fully covered: e.g. no contours within 20 km of Ko Samui, and none off Pattaya at 100.5–100.7°E, 12.64–12.75°N; the source does not state the depth datum", "等深線の間隔は場所により異なる（浅海で 0.5–5 m）。データは方形の範囲で分布し間に空白があり、湾全体は網羅していない。例：サムイ島（Ko Samui）周辺 20 km 以内に線がなく、パタヤ沖の東経 100.5–100.7・北緯 12.64–12.75 にもない。水深の基準面は出典に記載なし"),
    ],
    popupNotes: [],
    sourceOrg: l3("กรมทรัพยากรธรณี（DMR）海底等深線（CC BY，版本未標；存取 2026-12-15）", "Department of Mineral Resources (DMR) bathymetric contours (CC BY, version not stated; accessed 2026-12-15)", "鉱物資源局（DMR）海底等深線（CC BY、バージョン不明、2026-12-15 取得）"),
    sourceUrl: "https://gdcatalog.go.th/dataset/gdpublish-bathymetry", license: l3("CC BY（版本未標）", "CC BY (version not stated)", "CC BY（バージョン不明）"), fetchedAt: FETCHED,
    opacity: 0.85, loading: loading("近岸海底等深線", "nearshore depth contours", "沿岸の海底等深線"),
  },
  {
    key: "thLighthouses", file: "th_lighthouses_osm.pmtiles", sourceId: "th-lighthouses", srcMinzoom: 4, srcMaxzoom: 14, color: "#8b5cf6", count: 142,
    parts: [pt("th-lighthouses-circle", "lighthouses", 4, propGetter("kind"))],
    cats: [
      cat("lighthouse", ["lighthouse"], "#8b5cf6", l3("燈塔（38）", "Lighthouse (38)", "灯台（38）"), { radius: 6 }),
      cat("light", ["light"], "#f43f5e", l3("航標燈（75）", "Navigation light (75)", "航路標識灯（75）"), { radius: 4.5 }),
      cat("mark", ["mark"], "#22d3ee", l3("浮標與標桿（29）", "Buoy or beacon (29)", "浮標・標柱（29）"), { radius: 3.5 }),
    ],
    title: { props: ["name_th", "name_en"], fallback: l3("燈塔與航標", "Lighthouse / navigation mark", "灯台・航路標識") },
    fields: [
      { prop: "name_en", label: l3("英文名稱", "English name", "英語名"), unlessSameAs: "name_th" },
      { prop: "kind", label: l3("類型", "Kind", "種別"), map: KIND_MAP },
      { prop: "seamark_type", label: l3("OSM 航標類型", "OSM seamark type", "OSM 航路標識の種類"), kind: "code" },
      { prop: "height_m", label: l3("燈高", "Light height", "灯高"), kind: "num", unit: "m", digits: 0 },
      { prop: "range_nm", label: l3("光達", "Range", "光達距離"), kind: "num", unit: l3("海里", "nm", "海里"), digits: 0 },
      { prop: "light_character", label: l3("燈質", "Light character", "灯質"), kind: "code" },
      { prop: "light_colour", label: l3("燈色", "Light colour", "灯色"), kind: "code" },
      { prop: "light_period_s", label: l3("週期", "Period", "周期"), kind: "num", unit: "s", digits: 1 },
      { prop: "list_ref", label: l3("燈標表編號", "Light-list number", "灯台表番号"), kind: "code" },
      { prop: "src_note", label: l3("標註來源", "Tagged source", "タグの出典"), kind: "code" },
      { prop: "wikidata", label: l3("Wikidata 編號", "Wikidata ID", "Wikidata ID"), kind: "code" },
      { prop: "osm_id", label: l3("OSM 編號", "OSM id", "OSM ID"), kind: "code" },
      ...PROVINCE_FIELDS,
    ],
    legendNotes: [
      l3("OpenStreetMap 志工標註的燈塔 38、航標燈 75、浮標與標桿 29；非官方，不可用於航行；其中 100 筆標註引自美國 NGA 燈標表 Pub. 112（2009）", "OpenStreetMap volunteer-tagged: 38 lighthouses, 75 navigation lights, 29 buoys and beacons; unofficial and not for navigation; 100 records cite the US NGA List of Lights Pub. 112 (2009)", "OpenStreetMap のボランティアが付与：灯台 38・航路標識灯 75・浮標と標柱 29。非公式で航海には使えない。うち 100 件は米国 NGA の灯台表 Pub. 112（2009）を出典に挙げている"),
      l3("官方燈塔、航標資料未找到：GD Catalog 搜尋燈塔、航標、浮標皆無資料集；浮標與標桿在 OSM 上只有 29 筆，不是航標全圖", "No official lighthouse or navigation-mark data found: GD Catalog searches for lighthouses, navigation marks and buoys returned no dataset; OSM has only 29 buoys and beacons, so this is not a full navigation-mark map", "公式の灯台・航路標識データは見つからなかった。GD Catalog で灯台・航路標識・浮標を検索しても該当データセットなし。OSM の浮標・標柱は 29 件のみで、航路標識の全体図ではない"),
      l3("只留落在泰國府界內或距泰國陸地 10 公里內的紀錄（鄰國的 39 筆未收，離岸更遠的浮標可能因此漏掉）", "Only records inside Thai provinces or within 10 km of Thai land are kept (39 neighbouring-country records dropped; buoys further offshore may be missed)", "タイの県内またはタイの陸地から 10 km 以内の記録のみ（隣国の 39 件は除外、さらに沖の浮標は漏れる可能性）"),
    ],
    popupNotes: [NEAREST_NOTE],
    sourceOrg: l3("© OpenStreetMap contributors（Overpass 鏡像，資料時點 2026-12-14），ODbL 1.0", "© OpenStreetMap contributors (Overpass mirror, data as of 2026-12-14), ODbL 1.0", "© OpenStreetMap contributors（Overpass ミラー、データ時点 2026-12-14）、ODbL 1.0"),
    sourceUrl: OSM_URL, license: ODBL_L, fetchedAt: FETCHED,
    opacity: 0.95, loading: loading("燈塔與航標", "lighthouses and navigation marks", "灯台と航路標識"),
  },
  {
    key: "thFerryRoutes", file: "th_ferries_osm.pmtiles", sourceId: "th-ferry-routes", srcMinzoom: 4, srcMaxzoom: 12, color: FERRY_COLOR, count: 383,
    parts: [linePart("th-ferry-routes-line", "routes", 4, constGetter("route"), { route: [2, 3.2] }, { dashed: true })],
    cats: [cat("route", ["route"], FERRY_COLOR, l3("渡輪航線（383，示意線）", "Ferry route (383, schematic)", "フェリー航路（383、概略線）"))],
    dashLabel: null,
    title: { props: ["name_th", "name_en", "name"], fallback: l3("渡輪航線", "Ferry route", "フェリー航路") },
    fields: [
      { prop: "name_en", label: l3("英文名稱", "English name", "英語名"), unlessSameAs: "name_th" },
      { prop: "name", label: l3("OSM 名稱（原文）", "OSM name (as tagged)", "OSM の名称（原文）"), unlessSameAs: "name_en" },
      { prop: "operator", label: l3("營運者", "Operator", "運営者") },
      { prop: "ref", label: l3("航線編號", "Route ref", "路線番号"), kind: "code" },
      { prop: "duration", label: l3("航行時間（OSM 原樣）", "Duration (as tagged in OSM)", "所要時間（OSM の記載のまま）"), kind: "code" },
      { prop: "n_merged", label: l3("合併的往返／重複筆數", "Merged round-trip / duplicate records", "統合した往復・重複の件数"), kind: "num" },
      { prop: "osm_ids", label: l3("OSM 編號", "OSM ids", "OSM ID"), kind: "code" },
      ...PROVINCE_FIELDS,
    ],
    legendNotes: [
      l3("OpenStreetMap 志工標註的渡輪航線 383 條（資料時點 2026-12-14），往返合併（合併 10 筆）；起訖任一端在泰國府內或距泰國陸地 10 公里內才收，跨國航線整條保留；34／77 府有航線", "383 ferry routes tagged by OpenStreetMap volunteers (data as of 2026-12-14); round trips merged (10 merged); kept when either end is inside a Thai province or within 10 km of Thai land, cross-border routes kept whole; routes in 34 of 77 provinces", "OpenStreetMap のボランティアが付与したフェリー航路 383 本（データ時点 2026-12-14）。往復は統合（10 件統合）。片端がタイの県内またはタイの陸地から 10 km 以内のものを収録し、国際航路は全体を保持。34／77 県に航路あり"),
      l3("航線是示意線，不是實際航道，也不是時刻表或營運狀態；383 條中 158 條沒有名稱（無名）", "Routes are schematic lines, not actual shipping lanes, timetables or operating status; 158 of the 383 have no name", "航路は概略線で、実際の航路・時刻表・運航状況ではない。383 本のうち 158 本は名称なし"),
      l3("非官方；Namtang GTFS 另有約 75 條渡輪路線，本層未採用", "Unofficial; Namtang GTFS also has about 75 ferry routes, not used in this layer", "非公式。Namtang GTFS にもフェリー路線が約 75 あるが、本レイヤーでは未使用"),
    ],
    popupNotes: [NEAREST_NOTE],
    sourceOrg: l3("© OpenStreetMap contributors（Overpass 鏡像，資料時點 2026-12-14），ODbL 1.0", "© OpenStreetMap contributors (Overpass mirror, data as of 2026-12-14), ODbL 1.0", "© OpenStreetMap contributors（Overpass ミラー、データ時点 2026-12-14）、ODbL 1.0"),
    sourceUrl: OSM_URL, license: ODBL_L, fetchedAt: FETCHED,
    opacity: 0.85, loading: loading("渡輪航線", "ferry routes", "フェリー航路"),
  },
];
