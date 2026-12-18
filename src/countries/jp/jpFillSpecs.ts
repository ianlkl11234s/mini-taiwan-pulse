/**
 * 日本補洞（2026-12-14）：同概念的次要來源 10 層（港口、航路標識、渡輪、巴士路段、共享單車、高速巴士、三種指定區域）。
 * 不含 React（params.ts 只能 import 這支）；沿用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`）。
 * 資料、處理、授權原句見 taipei-gis-analytics `docs/topic-research/japan_opendata/fill_20261214/PLAN.md` 與各 `_manifest.json`。
 * 類別色取共用類別色盤 C-5（`MAP_CATEGORICAL`）與既有延伸色；中性灰＝來源無資料。同開的層不重複用色。
 */
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { categoryMultiSelect, opacitySlider, scaleSlider } from "../../data/layerParamsSpec";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhPart, PhNote } from "../../data/intlLayerShared";
import type { JpFillKey } from "./keys";
import { l3Option } from "../../data/intlLayerShared";

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const propGetter = (prop: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", prop], ""]], js: (p) => str(p[prop]) });
const constGetter = (v: string): PhCatGetter => ({ expr: ["literal", v], js: () => v });
const cat = (id: string, color: string, label: L3, extra: Partial<PhCat> = {}): PhCat => ({ id, values: [id], color, label, ...extra });
const point = (id: string, sourceLayer: string, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom: 4, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom: 4, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`日本${zh}載入中`, `Loading Japan ${en}`, `日本の${ja}を読み込み中`);

const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";
const LIME = "#b8de29";
const PINK = "#dea6c6";
const OLIVE = "#91862d";
const CREAM = "#fcfdbf";
// 巴士業者數：深淺底圖都要看得出「家數多」最醒目，黃、綠取中等亮度
const BUS_GREEN = "#9ccc1c";
const BUS_GOLD = "#e8c400";
const ROSE = "#fb7185"; // 不用洋紅：渡輪碼頭與急傾斜地的點已用

const AT = "2026-12-14";
const PDL_L = l3("公共資料利用規約 PDL1.0（須標出處）", "Public Data License 1.0 (attribution required)", "公共データ利用規約（PDL1.0）");
const GOV_L = l3("政府標準利用規約（須標出處）", "Government of Japan Standard Terms of Use (attribution required)", "政府標準利用規約");
const CC_BY_L = l3("CC BY 4.0", "CC BY 4.0", "CC BY 4.0");
const KSJ_LTD_L = l3("CC BY 4.0（部分縣另有條件，已逐縣核對）", "CC BY 4.0 (some prefectures add conditions, checked one by one)", "CC BY 4.0（一部制限、都道府県ごとに確認済み）");
const ODBL_L = l3("ODbL 1.0（© OpenStreetMap contributors）", "ODbL 1.0 (© OpenStreetMap contributors)", "ODbL 1.0（© OpenStreetMap contributors）");

const PLACE: readonly PhField[] = [
  { prop: "mu_name", label: l3("市區町村", "Municipality", "市区町村") },
  { prop: "pf_name", label: l3("都道府縣", "Prefecture", "都道府県") },
];
const DESIGNATED: readonly PhField[] = [
  { prop: "place", label: l3("所在地（公告原文）", "Location (as gazetted)", "所在地（告示の表記）") },
  { prop: "area_ha", label: l3("指定面積", "Designated area", "指定面積"), kind: "num", unit: "ha", digits: 2 },
  { prop: "designated", label: l3("公告日期", "Date gazetted", "告示年月日"), kind: "code" },
];
const missing = (prop: string, zh: string, en: string, ja: string): PhNote => ({
  text: l3(`${zh}：來源無資料`, `${en}: no data in the source`, `${ja}：出典にデータなし`), when: (p) => p[prop] == null,
});
const AREA_NOTES: readonly PhNote[] = [missing("area_ha", "指定面積", "Designated area", "指定面積"), missing("designated", "公告日期", "Date gazetted", "告示年月日")];
const APPROX = l3(
  "圖上是概略範圍（約 1/25,000），正式範圍請向都道府縣主管機關確認；2021 年度資料，之後的新增或解除未反映",
  "Approximate extents (about 1:25,000); check the official boundary with the prefecture. Data are from fiscal 2021 and later changes are not included",
  "おおよその範囲（1/25,000 相当）。正式な区域は都道府県の担当部局で確認。2021 年度のデータで、以後の指定・解除は未反映",
);
const ksj = (code: string) => `https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-${code}.html`;

const PORT_KIND = { harbour: l3("港灣", "Port or harbour", "港湾"), fishing: l3("漁港", "Fishing port", "漁港") };
const GRADE = {
  A: l3("A：性能明顯下降", "A: performance clearly reduced", "A：性能が相当低下"), B: l3("B：性能下降", "B: performance reduced", "B：性能が低下"),
  C: l3("C：有異狀，性能未下降", "C: signs of wear, performance kept", "C：変状あり・性能低下なし"), D: l3("D：沒有異狀", "D: no defects found", "D：変状なし"),
};
const NAV_KIND = {
  lighthouse: l3("燈塔", "Lighthouse", "灯台"), buoy: l3("浮標", "Buoy", "浮標・灯浮標"), beacon: l3("立標、燈標", "Beacon", "立標・灯標"),
  light: l3("照射燈、導燈", "Floodlight or leading light", "照射灯・導灯・指向灯"), signal: l3("通航、潮流、無線信號所", "Traffic, tide or radio signal station", "船舶通航・潮流・無線信号所"),
};
const MINISTRY = { mlit: l3("國土交通省", "Ministry of Land (MLIT)", "国土交通省"), maff: l3("農林水產省農村振興局", "Ministry of Agriculture (MAFF)", "農林水産省農村振興局"), rinya: l3("林野廳", "Forestry Agency", "林野庁") };
const REASON = {
  steep: l3("急傾斜地崩壞", "Steep-slope failure", "急傾斜地崩壊"), flood: l3("溢淹（出水）", "River flooding", "出水"), coastal: l3("海嘯、暴潮", "Tsunami or storm surge", "津波・高潮"),
  slide: l3("地滑、土石流", "Landslide or debris flow", "地すべり・土石流"), other: l3("火山、地盤變動、雪崩", "Volcanic, ground movement or avalanche", "火山・地盤変動・なだれ"),
};
const cats = (m: Readonly<Record<string, L3>>, colors: Readonly<Record<string, string>>, extra: Readonly<Record<string, Partial<PhCat>>> = {}): PhCat[] =>
  Object.keys(colors).map((k) => cat(k, colors[k]!, m[k]!, extra[k]));
const OPERATORS = { o1: l3("1 家業者", "1 operator", "1 事業者"), o2: l3("2 家業者", "2 operators", "2 事業者"), o3: l3("3 家以上", "3 or more", "3 事業者以上") };
/** 巴士路段：行駛業者數分 1／2／3 家以上。 */
const operatorsGetter: PhCatGetter = {
  expr: ["step", ["to-number", ["get", "n_operators"], 1], "o1", 2, "o2", 3, "o3"],
  js: (p) => `o${Math.min(3, Math.max(1, Number(p.n_operators) || 1))}`,
};
const NAV_OTHER: Partial<PhCat> = { parts: ["jp-nav-marks-circle"] };
/** 航標種類：照射燈、導燈、指向燈合為一類。 */
const navGetter: PhCatGetter = {
  expr: ["match", ["to-string", ["get", "kind"]], ["floodlight", "leading"], "light", ["to-string", ["get", "kind"]]],
  js: (p) => (p.kind === "floodlight" || p.kind === "leading" ? "light" : str(p.kind)),
};
const ROUTES = { r1: l3("1 條路線", "1 route", "1 路線"), r2: l3("2–5 條路線", "2–5 routes", "2〜5 路線"), r6: l3("6 條以上（轉乘據點）", "6 or more (interchange)", "6 路線以上（乗り継ぎ拠点）") };
const routesGetter: PhCatGetter = {
  expr: ["step", ["to-number", ["get", "n_routes"], 0], "r1", 2, "r2", 6, "r6"],
  js: (p) => (Number(p.n_routes) >= 6 ? "r6" : Number(p.n_routes) >= 2 ? "r2" : "r1"),
};
const VEHICLES = { yes: l3("可", "Yes", "可"), no: l3("不可", "No", "不可") };

export const JP_FILL_SPECS: readonly PhLayerSpec<JpFillKey>[] = [
  {
    key: "jpPortsGsi", file: "jp_ports_gsi.pmtiles", sourceId: "jp-ports-gsi", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 1_949,
    parts: [point("jp-ports-gsi-circle", "ports", propGetter("kind"), { lowZoomPoint: { zoom: [6, 10], radius: 0.5, opacity: 0.9, stroke: 0 } })],
    cats: cats(PORT_KIND, { harbour: BLUE, fishing: TEAL }),
    title: { props: ["name"], fallback: l3("港口", "Port", "港"), fallbackBy: { prop: "kind", map: PORT_KIND } },
    fields: [{ prop: "kind", label: l3("類別", "Category", "区分"), map: PORT_KIND }, ...PLACE],
    legendNotes: [
      l3("地形圖上有標示的港灣 1,146 處、漁港 803 處，不是完整名冊；沒有標示的小港不在內", "1,146 ports and 803 fishing ports marked on the topographic map; not a complete register, so small unmarked ports are missing", "地形図に記号のある港湾 1,146・漁港 803。完全な台帳ではなく、記号のない小さな港は含まない"),
      l3("名稱取自地圖上最近的同類註記（1.5 公里內）", "Names come from the nearest matching map label (within 1.5 km)", "名称は最寄りの同種の注記（1.5 km 以内）から付与"),
    ],
    popupNotes: [{ text: l3("名稱：地圖附近沒有對應的註記", "Name: no matching map label nearby", "名称：近くに対応する注記なし"), when: (p) => p.name == null }],
    sourceOrg: "国土地理院（最適化ベクトルタイルを加工して作成）", sourceUrl: "https://github.com/gsi-cyberjapan/optimal_bvmap",
    license: PDL_L, fetchedAt: AT, opacity: 0.95, loading: loading("港灣與漁港", "ports and fishing ports", "港湾・漁港"),
  },
  {
    key: "jpPortBerths", file: "jp_port_berths.pmtiles", sourceId: "jp-port-berths", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 1_500,
    parts: [point("jp-port-berths-circle", "berths", propGetter("grade"), { lowZoomPoint: { zoom: [7, 11], radius: 0.6, opacity: 0.9, stroke: 0 } })],
    cats: cats(GRADE, { A: ORANGE, B: AMBER, C: LIME, D: OLIVE }),
    otherColor: GREY, otherLabel: l3("未填寫（不等於良好）", "Not reported (not the same as good)", "未記入（良好という意味ではない）"),
    title: { props: ["name"], fallback: l3("碼頭設施", "Berth", "係留施設") },
    fields: [
      { prop: "grade", label: l3("點檢結果", "Inspection result", "点検の結果（総合）"), map: GRADE },
      { prop: "grades_all", label: l3("各座點檢結果", "Result for each berth", "各岸壁の結果"), kind: "code" },
      { prop: "port", label: l3("港灣", "Port", "港湾") },
      { prop: "length_m", label: l3("長度", "Length", "延長"), kind: "num", unit: "m" },
      { prop: "depth_m", label: l3("設計水深", "Design depth", "計画水深"), kind: "num", unit: "m", digits: 1 },
      { prop: "opened", label: l3("啟用年", "In service since", "供用開始年"), kind: "year" },
      { prop: "manager", label: l3("管理者", "Port authority", "管理者") },
      ...PLACE,
    ],
    legendNotes: [
      l3("有填報維護資訊的公共碼頭設施 1,500 處（39 都道府縣），不是全部碼頭；東京灣、瀨戶內海較多", "1,500 public berth facilities whose maintenance records were reported (39 prefectures), not every berth", "維持管理情報が登録された係留施設 1,500（39 都道府県）。すべての岸壁ではない"),
      l3("A 最差、D 最好；來源合併記載的多座碼頭算一處，取最差的結果", "A is the worst grade and D the best; berths the source lists together count as one facility, shown with the worst grade", "A が最も悪く D が最も良い。出典でまとめて記載された岸壁は 1 施設とし、最も悪い結果を表示"),
    ],
    popupNotes: [missing("grade", "點檢結果", "Inspection result", "点検の結果"), missing("opened", "啟用年", "In service since", "供用開始年")],
    sourceOrg: "国土交通省「国土交通データプラットフォーム 港湾（係留施設）」を加工して作成", sourceUrl: "https://www.geospatial.jp/ckan/dataset/ipf0401",
    license: GOV_L, fetchedAt: AT, opacity: 0.95, loading: loading("港灣碼頭設施", "port berths", "港湾の係留施設"),
  },
  {
    key: "jpNavMarks", file: "jp_nav_marks.pmtiles", sourceId: "jp-nav-marks", srcMinzoom: 4, srcMaxzoom: 14, color: CREAM, count: 5_015,
    // 燈塔先畫（在下）並在拉遠時縮小調淡，浮標、立標疊在上面；z11 起回到原樣
    parts: [
      point("jp-nav-marks-lighthouse-circle", "marks", navGetter, { filter: ["==", ["get", "kind"], "lighthouse"], small: true, lowZoomPoint: { zoom: [6, 11], radius: 0.36, opacity: 0.6, stroke: 0 } }),
      point("jp-nav-marks-circle", "marks", navGetter, { filter: ["!=", ["get", "kind"], "lighthouse"], small: true, lowZoomPoint: { zoom: [6, 11], radius: 0.6, opacity: 1, stroke: 0 } }),
    ],
    cats: cats(NAV_KIND, { lighthouse: CREAM, buoy: PINK, beacon: GREEN, light: VIOLET, signal: "#b45309" }, {
      lighthouse: { radius: 4.5, parts: ["jp-nav-marks-lighthouse-circle"] }, buoy: NAV_OTHER, beacon: NAV_OTHER, light: NAV_OTHER, signal: NAV_OTHER,
    }),
    sizeLegend: [{ prop: "kind", title: l3("點的大小", "Point size", "点の大きさ"), bands: [{ min: 0, radius: 3, label: l3("其他標識", "Other marks", "その他") }, { min: 1, radius: 4.5, label: l3("燈塔", "Lighthouse", "灯台") }] }],
    title: { props: ["name"], fallback: l3("航路標識", "Navigation mark", "航路標識") },
    fields: [
      { prop: "kind", label: l3("類別", "Category", "区分"), map: { ...NAV_KIND, floodlight: NAV_KIND.light, leading: NAV_KIND.light } },
      { prop: "kind_ja", label: l3("種別（原文）", "Type (Japanese)", "種別"), kind: "code" },
      { prop: "color", label: l3("塗色（原文）", "Colour (Japanese)", "塗色"), kind: "code" },
      { prop: "shape", label: l3("構造（原文）", "Structure (Japanese)", "構造"), kind: "code" },
      { prop: "material", label: l3("材質（原文）", "Material (Japanese)", "材質"), kind: "code" },
      { prop: "opened", label: l3("啟用年", "In service since", "供用開始年"), kind: "year" },
      ...PLACE,
    ],
    legendNotes: [
      l3("燈塔 3,032 座、浮標 1,180、立標與燈標 558、照射燈與導燈 196、信號所 49", "3,032 lighthouses, 1,180 buoys, 558 beacons, 196 floodlights and leading lights and 49 signal stations", "灯台 3,032・浮標 1,180・立標と灯標 558・照射灯と導灯など 196・信号所 49"),
      l3("不可用於航行；位置與狀態以海上保安廳航路告示為準", "Not for navigation; see the Japan Coast Guard notices for current positions and status", "航海には使用不可。位置・状態は海上保安庁の水路通報を参照"),
    ],
    popupNotes: [{ text: l3("離岸 3 公里以上，沒有市區町村歸屬", "More than 3 km offshore, so no municipality is given", "沖合 3 km 以上のため市区町村なし"), when: (p) => p.mu_name == null }],
    sourceOrg: "国土交通省「国土交通データプラットフォーム 航路標識」を加工して作成", sourceUrl: "https://www.geospatial.jp/ckan/dataset/ipf0901",
    license: GOV_L, fetchedAt: AT, opacity: 0.9, loading: loading("燈塔與航路標識", "lighthouses and navigation marks", "灯台・航路標識"),
  },
  {
    key: "jpFerryOsm", file: "jp_ferry_osm.pmtiles", sourceId: "jp-ferry-osm", srcMinzoom: 4, srcMaxzoom: 14, color: CYAN, count: 1_610,
    parts: [
      { id: "jp-ferry-osm-line", sourceLayer: "routes", geom: "line", minzoom: 4, cat: constGetter("route"), lineWidth: { route: [1, 1.8] } },
      point("jp-ferry-osm-circle", "terminals", constGetter("terminal"), { small: true, lowZoomPoint: { zoom: [6, 11], radius: 0.45, opacity: 0.9, stroke: 0 } }),
    ],
    cats: [cat("route", CYAN, l3("渡輪航線", "Ferry route", "フェリー航路"), { parts: ["jp-ferry-osm-line"] }), cat("terminal", MAGENTA, l3("渡輪碼頭", "Ferry terminal", "フェリーターミナル"), { parts: ["jp-ferry-osm-circle"] })],
    title: { props: ["name"], fallback: l3("渡輪", "Ferry", "フェリー"), fallbackBy: { prop: "kind", map: { route: l3("渡輪航線", "Ferry route", "フェリー航路"), terminal: l3("渡輪碼頭", "Ferry terminal", "フェリーターミナル") } } },
    fields: [
      { prop: "kind", label: l3("類別", "Category", "区分"), map: { route: l3("渡輪航線", "Ferry route", "フェリー航路"), terminal: l3("渡輪碼頭", "Ferry terminal", "フェリーターミナル") } },
      { prop: "operator", label: l3("營運者", "Operator", "運航者"), unlessSameAs: "name" },
      { prop: "duration", label: l3("航行時間（時:分）", "Duration (h:mm)", "所要時間（時:分）"), kind: "code" },
      { prop: "vehicles", label: l3("可載汽車", "Carries cars", "自動車の航送"), map: VEHICLES },
    ],
    legendNotes: [
      l3("不完整：航線 766 段、碼頭 844 處；以群組方式繪製的航線與畫成面的碼頭沒有收", "Incomplete: 766 route segments and 844 terminals; routes stored only as relations and terminals drawn as areas are not included", "不完全：航路 766・ターミナル 844。リレーションのみの航路と面で描かれたターミナルは未収録"),
      l3("OpenStreetMap 志工繪製，停航的航線可能仍在，班次請查業者", "Mapped by OpenStreetMap volunteers; discontinued routes may remain, check operators for timetables", "OpenStreetMap のボランティアによる入力。休止した航路が残る場合あり。運航は事業者に確認"),
    ],
    popupNotes: [{ text: l3("名稱：OSM 未標", "Name: not tagged in OSM", "名称：OSM に記載なし"), when: (p) => p.name == null }, { text: l3("營運者：OSM 未標", "Operator: not tagged in OSM", "運航者：OSM に記載なし"), when: (p) => p.operator == null }],
    sourceOrg: "OpenStreetMap contributors（Geofabrik japan, 2026-11-30）", sourceUrl: "https://www.openstreetmap.org/copyright", license: ODBL_L, fetchedAt: AT, opacity: 0.9, dashLabel: null,
    loading: loading("渡輪航線", "ferry routes", "フェリー航路"),
  },
  {
    key: "jpBusRoutes", file: "jp_bus_routes.pmtiles", sourceId: "jp-bus-routes", srcMinzoom: 4, srcMaxzoom: 12, color: BUS_GREEN, count: 328_525,
    parts: [{ id: "jp-bus-routes-line", sourceLayer: "routes", geom: "line", minzoom: 4, cat: operatorsGetter, lineWidth: { o1: [0.9, 2], o2: [1.6, 3], o3: [2.8, 4.5] }, lowZoomLine: { zoom: 5, width: 0.6, opacity: 0.65 } }],
    cats: cats(OPERATORS, { o1: OLIVE, o2: BUS_GREEN, o3: BUS_GOLD }),
    title: { props: [], fallback: l3("巴士路段", "Bus route segment", "バス路線の区間") },
    fields: [
      { prop: "n_operators", label: l3("行駛這段路的業者數", "Operators on this segment", "この区間の事業者数"), kind: "num" },
      { prop: "operators", label: l3("業者", "Operators", "事業者") },
      ...PLACE,
    ],
    legendNotes: [
      l3("民營、公營與社區巴士行駛的路段（社區巴士的業者寫自治體名）；不含高速巴士與預約制巴士", "Private, public and community buses (community buses are listed under the municipality); highway and on-demand buses are excluded", "民間・公営・コミュニティバスを収録（コミュニティバスの事業者は自治体名）。高速バスとデマンドバスは対象外"),
      l3("2022 年度資料（約 2022 年 8 月），之後的停駛、改線、新路線未反映", "Fiscal 2022 data (around August 2022); later closures, reroutings and new routes are not included", "2022 年度のデータ（おおむね 2022 年 8 月時点）。以後の廃止・経路変更・新設は未反映"),
      l3("共 328,525 段，計的是路段數，不是路線數；來源只有業者名，沒有路線名與班次", "328,525 road segments, not a count of routes; the source gives operator names only, without route names or frequency", "328,525 は区間数で、路線数ではない。出典にあるのは事業者名のみで、路線名・運行本数はない"),
      l3("線形完全相同的才合成一段；各業者畫法略有不同時會分開，家數可能偏少。沒有線不代表沒有巴士", "Only identical shapes are merged, so roads drawn slightly differently by each operator stay separate and the operator count may be low. No line does not mean no bus service", "線形が完全に一致する区間のみ統合。事業者ごとに線形が少し異なる場合は別区間となり、事業者数は少なめに出ることがある。線がない＝バスがない、ではない"),
    ],
    popupNotes: [{ text: l3("2022 年度資料；來源沒有路線名與班次", "Fiscal 2022 data; the source has no route names or frequency", "2022 年度のデータ。路線名・運行本数は出典になし"), when: () => true }],
    sourceOrg: "国土数値情報（バスルートデータ）（国土交通省）を加工して作成", sourceUrl: ksj("N07-2022"), license: CC_BY_L, fetchedAt: AT, opacity: 0.85, dashLabel: null,
    loading: loading("巴士路段", "bus route segments", "バス路線"),
  },
  {
    key: "jpSharedBikes", file: "jp_shared_bikes.pmtiles", sourceId: "jp-shared-bikes", srcMinzoom: 4, srcMaxzoom: 14, color: LIME, count: 17_923,
    parts: [point("jp-shared-bikes-circle", "stations", propGetter("operator"), { small: true, lowZoomPoint: { zoom: [7, 13], radius: 0.3, opacity: 0.85, stroke: 0 } })],
    cats: [
      { id: "hello", values: ["HELLO CYCLING"], color: LIME, label: l3("HELLO CYCLING", "HELLO CYCLING", "HELLO CYCLING") },
      { id: "docomo", values: ["docomo bike share"], color: ORANGE, label: l3("docomo（僅東京）", "docomo bike share (Tokyo only)", "ドコモ・バイクシェア（東京のみ）") },
    ],
    title: { props: ["name"], fallback: l3("共享單車站", "Bike-share station", "シェアサイクルポート") },
    fields: [
      { prop: "operator", label: l3("業者", "Operator", "事業者") },
      { prop: "capacity", label: l3("可停車位", "Docks or spaces", "駐輪可能台数"), kind: "num" },
      ...PLACE,
    ],
    legendNotes: [
      l3("兩家業者共 17,923 站：HELLO CYCLING 15,976、docomo 東京 1,947；其他城市的系統沒有收", "17,923 stations from two operators: HELLO CYCLING 15,976 and docomo in Tokyo 1,947; other cities' systems are not included", "2 事業者で計 17,923：HELLO CYCLING 15,976・ドコモ（東京）1,947。他都市の事業者は未収録"),
      l3("站點位置快照，不是目前可借車輛；拉遠只顯示部分點", "Snapshot of station locations, not bikes available now; thinned when zoomed out", "ポート位置のスナップショットで、現在の利用可能台数ではない。縮小時は一部のみ"),
    ],
    popupNotes: [missing("capacity", "可停車位", "Docks or spaces", "駐輪可能台数")],
    sourceOrg: "OpenStreet株式会社・株式会社ドコモ・バイクシェア（公共交通オープンデータセンター）", sourceUrl: "https://ckan.odpt.org/dataset/c_bikeshare_gbfs-openstreet",
    license: CC_BY_L, fetchedAt: AT, opacity: 0.85, loading: loading("共享單車站", "bike-share stations", "シェアサイクルポート"),
  },
  {
    key: "jpHighwayBusStops", file: "jp_highway_bus_stops.pmtiles", sourceId: "jp-highway-bus-stops", srcMinzoom: 4, srcMaxzoom: 14, color: VIOLET, count: 5_152,
    parts: [point("jp-highway-bus-stops-circle", "stops", routesGetter, { lowZoomPoint: { zoom: [6, 11], radius: 0.45, radiusByCat: { r6: 0.5 }, opacity: 0.9, stroke: 0 } })],
    cats: cats(ROUTES, { r1: VIOLET, r2: ROSE, r6: AMBER }, { r1: { radius: 3 }, r2: { radius: 4 }, r6: { radius: 6 } }),
    sizeLegend: [{ prop: "n_routes", title: l3("停靠路線數", "Routes serving the stop", "停車する路線数"), bands: [{ min: 0, radius: 3, label: "1" }, { min: 2, radius: 4, label: "2–5" }, { min: 6, radius: 6, label: "≥6" }] }],
    title: { props: ["name"], fallback: l3("高速巴士站", "Highway bus stop", "高速バス停") },
    fields: [
      { prop: "n_routes", label: l3("停靠路線數", "Routes serving the stop", "停車する路線数"), kind: "num" },
      { prop: "routes", label: l3("路線（最多列 6 條）", "Routes (up to 6 listed)", "路線（最大 6 件）") },
      { prop: "n_operators", label: l3("業者數", "Number of operators", "事業者数"), kind: "num" },
      { prop: "operators", label: l3("業者（最多列 6 家）", "Operators (up to 6 listed)", "事業者（最大 6 社）") },
      ...PLACE,
    ],
    legendNotes: [
      l3("5,152 站（2023 年度）；同一地點的多家業者合成一站", "5,152 stops (fiscal 2023); operators at the same spot are merged", "5,152 か所（2023 年度）。同一地点の複数事業者は統合"),
      l3("約七成與一般巴士站在同一位置；之後停駛或改點的路線未反映", "About 70% share a location with a local bus stop; later route changes are not included", "約 7 割は一般のバス停と同じ位置。以後の廃止・変更は未反映"),
    ],
    popupNotes: [], sourceOrg: "国土数値情報（高速バス停留所データ）（国土交通省）を加工して作成", sourceUrl: ksj("P36-2023"),
    license: CC_BY_L, fetchedAt: AT, opacity: 0.9, loading: loading("高速巴士站", "highway bus stops", "高速バス停"),
  },
  {
    key: "jpLandslidePrevention", file: "jp_landslide_prevention.pmtiles", sourceId: "jp-landslide-prevention", srcMinzoom: 4, srcMaxzoom: 13, color: ORANGE, count: 6_920,
    parts: [fill("jp-landslide-prevention-fill", "areas", propGetter("ministry"), { fillOpacity: 0.55, lowZoomHalo: { maxzoom: 9, width: [1.2, 1.2], blur: [0.4, 0.4], opacity: 0.75 } })],
    cats: cats(MINISTRY, { mlit: ORANGE, maff: LIME, rinya: GREEN }),
    title: { props: ["name"], fallback: l3("地滑防止區域", "Landslide prevention area", "地すべり防止区域") },
    fields: [{ prop: "ministry", label: l3("主管機關", "Responsible agency", "所管"), map: MINISTRY }, ...DESIGNATED, ...PLACE],
    legendNotes: [
      l3("依地滑防止法指定的 6,920 區；未涵蓋：香川縣、宮城縣（國交、林野）、長野縣（農林、林野）與各機關未公開部分", "6,920 areas designated under the Landslide Prevention Act; not covered: Kagawa, Miyagi (MLIT, Forestry), Nagano (MAFF, Forestry) and areas agencies did not release", "地すべり等防止法による 6,920 区域。未収録：香川県、宮城県（国交・林野）、長野県（農水・林野）、各機関の非公開分"),
      APPROX,
    ],
    popupNotes: AREA_NOTES, sourceOrg: "国土数値情報（地すべり防止区域データ）（国土交通省）を加工して作成", sourceUrl: ksj("A46-2021"),
    license: KSJ_LTD_L, fetchedAt: AT, opacity: 0.85, loading: loading("地滑防止區域", "landslide prevention areas", "地すべり防止区域"),
  },
  {
    key: "jpSteepSlope", file: "jp_steep_slope.pmtiles", sourceId: "jp-steep-slope", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 29_607,
    parts: [
      fill("jp-steep-slope-fill", "areas", constGetter("area"), { fillOpacity: 0.55, lowZoomHalo: { maxzoom: 10, width: [1, 1.2], blur: [0.4, 0.4], opacity: 0.6 } }),
      point("jp-steep-slope-circle", "sites", constGetter("point"), { small: true, lowZoomPoint: { zoom: [7, 12], radius: 0.35, opacity: 0.85, stroke: 0 } }),
    ],
    cats: [
      cat("area", AMBER, l3("指定範圍", "Designated area", "指定区域"), { parts: ["jp-steep-slope-fill"] }),
      cat("point", MAGENTA, l3("只有位置點（廣島縣、大阪府一部分）", "Point only (Hiroshima, part of Osaka)", "位置のみ（広島県・大阪府の一部）"), { parts: ["jp-steep-slope-circle"] }),
    ],
    title: { props: ["name"], fallback: l3("急傾斜地崩壞危險區域", "Steep-slope failure hazard area", "急傾斜地崩壊危険区域") },
    fields: [{ prop: "shape_type", label: l3("來源形狀", "Shape in the source", "出典の形状"), map: { area: l3("範圍", "Area", "区域"), point: l3("只有位置點", "Point only", "位置のみ") } }, ...DESIGNATED, ...PLACE],
    legendNotes: [
      l3("範圍 26,674 處、只有點的 2,933 處；未涵蓋：宮城、福井、山梨、愛知、京都、奈良、山口、香川、福岡、大分、宮崎", "26,674 areas and 2,933 point-only sites; not covered: Miyagi, Fukui, Yamanashi, Aichi, Kyoto, Nara, Yamaguchi, Kagawa, Fukuoka, Oita, Miyazaki", "区域 26,674・位置のみ 2,933。未収録：宮城・福井・山梨・愛知・京都・奈良・山口・香川・福岡・大分・宮崎"),
      APPROX,
    ],
    popupNotes: AREA_NOTES, sourceOrg: "国土数値情報（急傾斜地崩壊危険区域データ）（国土交通省）を加工して作成", sourceUrl: ksj("A47-2021"),
    license: KSJ_LTD_L, fetchedAt: AT, opacity: 0.85, dashLabel: null, loading: loading("急傾斜地崩壞危險區域", "steep-slope hazard areas", "急傾斜地崩壊危険区域"),
  },
  {
    key: "jpDisasterRisk", file: "jp_disaster_risk.pmtiles", sourceId: "jp-disaster-risk", srcMinzoom: 4, srcMaxzoom: 13, color: VIOLET, count: 21_088,
    parts: [fill("jp-disaster-risk-fill", "zones", propGetter("reason"), { fillOpacity: 0.5, lowZoomHalo: { maxzoom: 10, width: [1.1, 1.2], blur: [0.4, 0.4], opacity: 0.65 } })],
    cats: cats(REASON, { steep: VIOLET, flood: BLUE, coastal: CYAN, slide: PINK, other: GREY }),
    title: { props: ["name"], fallback: l3("災害危險區域", "Disaster hazard zone", "災害危険区域") },
    fields: [
      { prop: "reason", label: l3("指定理由", "Reason", "指定理由"), map: REASON },
      { prop: "reason_ja", label: l3("指定理由（原文）", "Reason (Japanese)", "指定理由（原文）"), kind: "code" },
      { prop: "zone", label: l3("區分（原文）", "Class (Japanese)", "区分"), kind: "code" },
      { prop: "issuer", label: l3("指定者", "Designated by", "指定主体"), map: { prefecture: l3("都道府縣", "Prefecture", "都道府県"), municipality: l3("市町村", "Municipality", "市町村") } },
      { prop: "ordinance", label: l3("依據條例", "Ordinance", "根拠条例"), kind: "code" },
      ...DESIGNATED, ...PLACE,
    ],
    legendNotes: [
      l3("依建築基準法第 39 條限制建築的 21,088 區；多數縣直接沿用急傾斜地指定，兩層會重疊", "21,088 zones where building is restricted under Article 39 of the Building Standards Act; most prefectures reuse the steep-slope areas, so the two layers overlap", "建築基準法第 39 条により建築が制限される 21,088 区域。多くの県は急傾斜地の指定を準用し、両レイヤーは重なる"),
      l3("未涵蓋：長野縣、廣島縣（縣指定）、南部町、富岡町、延岡市（條件不允許或未確認）、山形縣（來源只有清單），以及來源未公開的自治體", "Not covered: Nagano and Hiroshima (prefectural), Nanbu, Tomioka and Nobeoka (terms not allowed or unconfirmed), Yamagata (list only, no shapes), and authorities that did not release data", "未収録：長野県・広島県（県指定）、南部町・富岡町・延岡市（条件により不可または未確認）、山形県（一覧のみ）、非公開の自治体"),
      APPROX,
    ],
    popupNotes: AREA_NOTES, sourceOrg: "国土数値情報（災害危険区域データ）（国土交通省）を加工して作成", sourceUrl: ksj("A48-2021"),
    license: KSJ_LTD_L, fetchedAt: AT, opacity: 0.85, loading: loading("災害危險區域", "disaster hazard zones", "災害危険区域"),
  },
];

const catOptions = (spec: PhLayerSpec<JpFillKey>) =>
  [...spec.cats.map((c) => l3Option(c.id, c.label)), ...(spec.otherLabel ? [l3Option("other_brand", spec.otherLabel)] : [])];
export const JP_FILL_PARAMS = Object.fromEntries(JP_FILL_SPECS.map((spec) => [spec.key, [
  categoryMultiSelect(spec.key, catOptions(spec)),
  opacitySlider(`${spec.key}Opacity`, spec.opacity ?? 0.85),
  ...(spec.parts.some((p) => p.geom === "point") ? [scaleSlider(`${spec.key}Scale`, 1)] : []),
]])) as Record<JpFillKey, LayerParamSpec[]>;
