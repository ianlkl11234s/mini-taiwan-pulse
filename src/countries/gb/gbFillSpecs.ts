/**
 * 英國補洞（2026-12-14）：陸上油氣井、蘇格蘭法定港界、小型機場與直升機場、燈塔與助航標記、港口與遊艇港、渡輪航線、
 * 蘇格蘭城鄉分類、北愛聚落分級、蘇格蘭租屋市場區。
 * 不含 React（params.ts 只能 import 這支）；沿用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`），與日本補洞同一套。
 * 資料、處理、授權原句見 taipei-gis-analytics `docs/topic-research/united_kingdom_opendata/fill_20261214/PLAN.md` 與各 `_manifest.json`。
 * 配色：取共用類別色盤與日本補洞用色；避開英國既有同題材圖層（海域界線 #38bdf8、海洋保護區 #0d9488、油氣田 #A8502A、變電所與加油站青色）。
 */
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { categoryMultiSelect, opacitySlider, scaleSlider } from "../../data/layerParamsSpec";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhPart, PhNote } from "../../data/intlLayerShared";
import type { GbFillKey } from "./keys";
import { l3Option } from "../../data/intlLayerShared";

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const propGetter = (prop: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", prop], ""]], js: (p) => str(p[prop]) });
const constGetter = (v: string): PhCatGetter => ({ expr: ["literal", v], js: () => v });
const cat = (id: string, color: string, label: L3, extra: Partial<PhCat> = {}): PhCat => ({ id, values: [id], color, label, ...extra });
const point = (id: string, sourceLayer: string, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom: 4, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom: 4, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`英國${zh}載入中`, `Loading UK ${en}`, `英国の${ja}を読み込み中`);

const [BLUE, ORANGE, AMBER, MAGENTA, VIOLET] = ["#4da3ff", "#ef4614", "#ffa41b", "#d749c7", "#978fff"] as const;
/** 避開英國既有同主題色：交通路網 #3b82f6／#2d82ff／#26c6da／#fb923c、樞紐 #b8a080、海域界線 #38bdf8、房地產 #9333ea。 */
const [FERRY_GREEN, AF_SMALL, AF_HELI, AF_OTHER, PORT_HARBOUR, GREEN] = ["#4d9a1f", "#e879f9", "#8b5cf6", "#c2410c", "#8b7cf6", "#2fbf71"] as const;
const GREY = "#94a3b8";
const BRMA_COLOR = "#ff8fab";
/** 城鄉分類八級：由最都市（紅）到最偏遠鄉村（綠）。 */
const URBAN_RURAL_8 = ["#d73027", "#f46d43", "#fdae61", "#fee08b", "#d9ef8b", "#a6d96a", "#66bd63", "#1a9850"] as const;

const AT = "2026-12-14";
const OGL_L = l3("Open Government Licence v3.0", "Open Government Licence v3.0", "Open Government Licence v3.0");
const ODBL_L = l3("ODbL 1.0（© OpenStreetMap contributors）", "ODbL 1.0 (© OpenStreetMap contributors)", "ODbL 1.0（© OpenStreetMap contributors）");
const NSTA_L = l3("NSTA Open User Licence（非商用，須依條款署名）", "NSTA Open User Licence (non-commercial; attribution required)", "NSTA Open User Licence（非商用・要クレジット表示）");
const PD_L = l3("公有領域（OurAirports）", "Public domain (OurAirports)", "パブリックドメイン（OurAirports）");

const PLACE: readonly PhField[] = [
  { prop: "lad_name", label: l3("地方政府區", "Local authority district", "地方自治体区") },
  { prop: "nation_name", label: l3("四地", "Nation", "構成国") },
];
const missing = (prop: string, zh: string, en: string, ja: string): PhNote => ({
  text: l3(`${zh}：來源無資料`, `${en}: no data in the source`, `${ja}：出典にデータなし`), when: (p) => p[prop] == null,
});

// ───── 陸上油氣井 ─────
const SITE = { present: l3("井口仍在（含封存、未封井）", "Wellsite still present (incl. suspended)", "坑口が現存（休止を含む）"), decommissioned: l3("已封井或拆除", "Decommissioned", "閉鎖・撤去済み"), other: l3("其他（計畫中、豁免）", "Other (planned, derogated)", "その他（計画中・適用除外）") };
const INTENT = { exploration: l3("探勘井", "Exploration", "探掘"), appraisal: l3("評價井", "Appraisal", "評価"), development: l3("開發井", "Development", "開発") };
const CONVENTIONAL = { conventional: l3("傳統", "Conventional", "在来型"), unconventional: l3("非傳統（頁岩、煤層氣等）", "Unconventional (shale, coalbed methane…)", "非在来型（シェール・炭層メタン等）") };

// ───── 蘇格蘭港界 ─────
const AUTH = { local: l3("地方政府", "Local authority", "地方自治体"), trust: l3("信託", "Trust port", "トラスト"), private: l3("民營", "Private", "民間"), crown: l3("王室", "Crown", "王室") };
const YESNO = { yes: l3("是", "Yes", "はい"), no: l3("否", "No", "いいえ") };

// ───── 機場 ─────
const AF_GROUP = { major: l3("大中型機場", "Large and medium airports", "大・中規模空港"), small: l3("小型機場", "Small airfields", "小規模飛行場"), heli: l3("直升機場", "Heliports", "ヘリポート"), closed: l3("已關閉", "Closed", "閉鎖"), other: l3("水上機場、熱氣球場", "Seaplane bases and balloon ports", "水上機基地・気球場") };
const afGetter: PhCatGetter = {
  expr: ["match", ["to-string", ["get", "type"]], ["large_airport", "medium_airport"], "major", "small_airport", "small", "heliport", "heli", "closed", "closed", "other"],
  js: (p) => ({ large_airport: "major", medium_airport: "major", small_airport: "small", heliport: "heli", closed: "closed" }[str(p.type)] ?? "other"),
};
const AF_TYPE = { large_airport: l3("大型機場", "Large airport", "大規模空港"), medium_airport: l3("中型機場", "Medium airport", "中規模空港"), small_airport: l3("小型機場", "Small airfield", "小規模飛行場"), heliport: l3("直升機場", "Heliport", "ヘリポート"), closed: l3("已關閉", "Closed", "閉鎖"), seaplane_base: l3("水上機場", "Seaplane base", "水上機基地"), balloonport: l3("熱氣球場", "Balloon port", "気球場") };

// ───── 航標、港口、渡輪（筆數於建置後填入） ─────
const NAV = { lighthouse: l3("燈塔", "Lighthouse", "灯台"), light: l3("燈（小型、浮動）", "Light (minor, float)", "灯火（小型・浮標）"), beacon: l3("燈標", "Beacon", "ビーコン"), buoy: l3("浮標", "Buoy", "ブイ") };
const PORT = { port: l3("港區", "Port area", "港湾区域"), harbour: l3("港灣（含漁港、小碼頭）", "Harbour (incl. fishing, small quay)", "港（漁港・桟橋を含む）"), marina: l3("遊艇港", "Marina", "マリーナ") };
const NAV_COUNT = 6_744;
const PORTS_COUNT = 1_139;
const FERRY_COUNT = 113;

// ───── 城鄉分類 ─────
const UR8 = [
  l3("大型都市（12.5 萬人以上）", "Large urban areas (125,000+)", "大規模都市地域（12.5 万人以上）"), l3("其他都市（1 萬至 12.5 萬人）", "Other urban areas (10,000–124,999)", "その他の都市地域（1 万〜12.5 万人）"),
  l3("可達的小鎮", "Accessible small towns", "アクセス可能な小さな町"), l3("偏遠小鎮", "Remote small towns", "遠隔の小さな町"), l3("極偏遠小鎮", "Very remote small towns", "極めて遠隔の小さな町"),
  l3("可達鄉村", "Accessible rural", "アクセス可能な農村"), l3("偏遠鄉村", "Remote rural", "遠隔の農村"), l3("極偏遠鄉村", "Very remote rural", "極めて遠隔の農村"),
] as const;
const ur8Getter: PhCatGetter = { expr: ["to-string", ["coalesce", ["get", "class8"], 0]], js: (p) => str(p.class8) };
const URBAN_RURAL_CATS: PhCat[] = UR8.map((label, i) => cat(String(i + 1), URBAN_RURAL_8[i]!, label));
const NI_BAND = [
  l3("A　貝爾法斯特都會區", "A  Belfast metropolitan urban area", "A　ベルファスト都市圏"), l3("B　德里市區", "B  Derry urban area", "B　デリー市街地"), l3("C　大型鎮", "C  Large town", "C　大きな町"), l3("D　中型鎮", "D  Medium town", "D　中規模の町"),
  l3("E　小型鎮", "E  Small town", "E　小さな町"), l3("F　中間聚落", "F  Intermediate settlement", "F　中間集落"), l3("G　村", "G  Village", "G　村"), l3("H　小村與小聚落", "H  Small village or hamlet", "H　小村・集落"),
] as const;
const NI_IDS = ["A", "B", "C", "D", "E", "F", "G", "H"] as const;
const NI_BAND_CATS: PhCat[] = NI_BAND.map((label, i) => cat(NI_IDS[i]!, URBAN_RURAL_8[i]!, label));

export const GB_FILL_SPECS: readonly PhLayerSpec<GbFillKey>[] = [
  {
    key: "gbOnshoreWells", file: "gb_onshore_wells.pmtiles", sourceId: "gb-onshore-wells", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 1_787,
    parts: [point("gb-onshore-wells-circle", "wells", propGetter("site"), { lowZoomPoint: { zoom: [6, 11], radius: 0.7, opacity: 0.9, stroke: 0 } })],
    cats: [cat("present", ORANGE, SITE.present), cat("decommissioned", GREY, SITE.decommissioned), cat("other", VIOLET, SITE.other)],
    title: { props: ["name"], fallback: l3("陸上油氣井", "Onshore well", "陸上油ガス井") },
    fields: [
      { prop: "well_id", label: l3("井口編號", "Well origin reference", "坑口番号"), kind: "code" },
      { prop: "site", label: l3("井口狀態", "Wellsite status", "坑口の状態"), map: SITE },
      { prop: "intent", label: l3("目的", "Intent", "目的"), map: INTENT },
      { prop: "fluid", label: l3("預期流體", "Fluid", "流体") },
      { prop: "conventional", label: l3("類型", "Type", "区分"), map: CONVENTIONAL },
      { prop: "unconventional_type", label: l3("非傳統井類別（原文）", "Unconventional type", "非在来型の種別"), kind: "code" },
      { prop: "spud_year", label: l3("開鑽年", "Spud year", "掘削開始年"), kind: "year" },
      { prop: "depth_m", label: l3("井深（量測深度）", "Total depth (measured)", "掘削深度"), kind: "num", unit: "m" },
      { prop: "operator", label: l3("作業者", "Operator", "事業者") },
      { prop: "n_wellbores", label: l3("井筒數（含側鑽）", "Wellbores (incl. sidetracks)", "坑井数（サイドトラック含む）"), kind: "num" },
      ...PLACE,
    ],
    legendNotes: [
      l3("1,787 個井口（2,138 條井筒依井口合併），來源為 NSTA 井作業通報系統；井口位置，不是地下井底", "1,787 wellsites (2,138 wellbores merged by well origin) from the NSTA well operations system; surface location, not the bottom hole", "1,787 坑口（2,138 坑井を坑口ごとに統合）。NSTA の坑井作業通知システム由来。地表の坑口位置で、坑底ではない"),
      l3("全部在英格蘭沿岸與內陸；其中 6 個登記為陸上、座標在近岸海域（利物浦灣、赫布里底海等）。蘇格蘭、威爾斯、北愛爾蘭沒有陸上井資料", "All in England, plus 6 wells registered as onshore whose coordinates are in coastal waters (Liverpool Bay, Sea of Hebrides…). Scotland, Wales and Northern Ireland have no onshore well data", "すべてイングランド。陸上として登録されながら座標が沿岸海域にある 6 坑を含む。スコットランド・ウェールズ・北アイルランドの陸上坑データはない"),
      l3("多數已封井，灰點不代表仍在生產；NSTA Open User Licence 限非商用，使用須依條款署名", "Most wells are decommissioned, so a grey dot is not producing; the NSTA Open User Licence is non-commercial and requires attribution", "多くは閉鎖済みで、灰色の点は生産中を意味しない。NSTA Open User Licence は非商用で、クレジット表示が必要"),
    ],
    popupNotes: [missing("operator", "作業者", "Operator", "事業者"), missing("depth_m", "井深", "Total depth", "掘削深度"), { text: l3("座標在近岸海域，沒有地方政府區歸屬", "Coordinates are offshore, so no local authority district is given", "座標が沿岸海域にあるため地方自治体区なし"), when: (p) => p.lad_name == null }],
    sourceOrg: "North Sea Transition Authority（Contains information provided by the North Sea Transition Authority）", sourceUrl: "https://open-data-ukcs-transition.hub.arcgis.com/",
    license: NSTA_L, fetchedAt: AT, opacity: 0.9, loading: loading("陸上油氣井", "onshore wells", "陸上油ガス井"),
  },
  {
    key: "gbHarbourLimits", file: "gb_harbour_limits.pmtiles", sourceId: "gb-harbour-limits", srcMinzoom: 4, srcMaxzoom: 13, color: VIOLET, count: 199,
    parts: [fill("gb-harbour-limits-fill", "limits", propGetter("authority_type"), { fillOpacity: 0.3, lowZoomHalo: { maxzoom: 9, width: [1.2, 1.2], blur: [0.4, 0.4], opacity: 0.85 } })],
    cats: [cat("local", VIOLET, AUTH.local), cat("trust", AMBER, AUTH.trust), cat("private", MAGENTA, AUTH.private), cat("crown", GREY, AUTH.crown)],
    title: { props: ["name"], fallback: l3("港界", "Harbour limit", "港界") },
    fields: [
      { prop: "authority", label: l3("港務機關", "Harbour authority", "港湾管理者") },
      { prop: "authority_type", label: l3("機關類型", "Authority type", "管理者の種類"), map: AUTH },
      { prop: "competent", label: l3("主管港務機關（Pilotage Act 1987）", "Competent harbour authority (Pilotage Act 1987)", "管轄港湾当局（Pilotage Act 1987）"), map: YESNO },
      { prop: "name_gd", label: l3("蓋爾語名稱", "Gaelic name", "ゲール語名"), kind: "code" },
      { prop: "locode", label: l3("UN/LOCODE", "UN/LOCODE", "UN/LOCODE"), kind: "code" },
      { prop: "legal_basis", label: l3("依據（來源原文）", "Legal basis (as in source)", "根拠（出典の表記）") },
      { prop: "note", label: l3("來源備註", "Source note", "出典の備考") },
      { prop: "source_date", label: l3("來源日期", "Source date", "出典の日付"), kind: "code" },
      ...PLACE,
    ],
    legendNotes: [
      l3("蘇格蘭法定港界 199 區（Marine Scotland）；只有蘇格蘭，英格蘭、威爾斯、北愛爾蘭沒有同類官方多邊形", "199 Scottish statutory harbour limits (Marine Scotland); Scotland only, as England, Wales and Northern Ireland have no comparable official polygons", "スコットランドの法定港界 199 区域（Marine Scotland）。スコットランドのみで、他の 3 構成国に同種の公式ポリゴンはない"),
      l3("來源自述：示意範圍、可能不完整、不具法律效力，不可用於航行或法律判斷", "The source says these are indicative, likely incomplete and not legally definitive; not for navigation or legal use", "出典によると概略の範囲で不完全な可能性があり、法的効力はない。航海や法的判断には使えない"),
    ],
    popupNotes: [{ text: l3("來源自述為示意範圍，非法定邊界", "Indicative only, per the source; not the legal boundary", "出典は概略の範囲としており、法的な境界ではない"), when: () => true }],
    sourceOrg: "Scottish Government（Marine Scotland）", sourceUrl: "https://spatialdata.gov.scot/geonetwork/srv/eng/catalog.search#/metadata/Marine_Scotland_FishDAC_1655",
    license: OGL_L, fetchedAt: AT, opacity: 0.85, dashLabel: null, loading: loading("蘇格蘭港界", "Scottish harbour limits", "スコットランドの港界"),
  },
  {
    key: "gbAirfields", file: "gb_airfields.pmtiles", sourceId: "gb-airfields", srcMinzoom: 4, srcMaxzoom: 14, color: AF_SMALL, count: 1_554,
    parts: [
      point("gb-airfields-circle", "airfields", afGetter, { small: true, filter: ["!=", ["get", "type"], "closed"], lowZoomPoint: { zoom: [6, 11], radius: 1, opacity: 1, stroke: 0.7 } }),
      point("gb-airfields-closed", "airfields", afGetter, { small: true, filter: ["==", ["get", "type"], "closed"], hollow: { label: l3("已關閉（空心）", "Closed (hollow)", "閉鎖（中抜き）") } }),
    ],
    cats: [cat("major", BLUE, AF_GROUP.major, { parts: ["gb-airfields-circle"] }), cat("small", AF_SMALL, AF_GROUP.small, { parts: ["gb-airfields-circle"] }), cat("heli", AF_HELI, AF_GROUP.heli, { parts: ["gb-airfields-circle"] }), cat("closed", GREY, AF_GROUP.closed, { parts: ["gb-airfields-closed"] }), cat("other", AF_OTHER, AF_GROUP.other, { parts: ["gb-airfields-circle"] })],
    title: { props: ["name"], fallback: l3("機場", "Airfield", "飛行場") },
    fields: [
      { prop: "type", label: l3("類型", "Type", "種類"), map: AF_TYPE },
      { prop: "iata", label: l3("IATA 代碼", "IATA code", "IATA コード"), kind: "code" },
      { prop: "icao", label: l3("ICAO／GPS 代碼", "ICAO / GPS code", "ICAO/GPS コード"), kind: "code" },
      { prop: "town", label: l3("所在城鎮", "Municipality", "所在地") },
      { prop: "scheduled", label: l3("定期航班", "Scheduled service", "定期便"), map: YESNO },
      { prop: "elevation_ft", label: l3("標高", "Elevation", "標高"), kind: "num", unit: "ft" },
      ...PLACE,
    ],
    legendNotes: [
      l3("1,554 處（OurAirports 社群資料）：小型機場 946、直升機場 170、已關閉 389、大中型 42（不在交通樞紐層者）；大型機場在「交通樞紐」層", "1,554 sites (OurAirports community data): 946 small airfields, 170 heliports, 389 closed, 42 large or medium not in the Transport hubs layer; major airports are in the Transport hubs layer", "1,554 か所（OurAirports のコミュニティデータ）：小規模飛行場 946・ヘリポート 170・閉鎖 389・交通ハブ層にない大中規模 42。主要空港は「交通ハブ」層にある"),
      l3("涵蓋四地，包含北愛爾蘭（交通樞紐層的機場只有大不列顛）；非官方，準確度無保證", "Covers all four nations including Northern Ireland (the Transport hubs layer has Great Britain only); unofficial, with no accuracy guarantee", "4 構成国すべて（北アイルランドを含む。交通ハブ層の空港はグレートブリテンのみ）。非公式で精度の保証はない"),
    ],
    popupNotes: [missing("icao", "ICAO／GPS 代碼", "ICAO / GPS code", "ICAO/GPS コード"), missing("elevation_ft", "標高", "Elevation", "標高")],
    sourceOrg: "OurAirports（David Megginson）", sourceUrl: "https://ourairports.com/data/", license: PD_L, fetchedAt: AT, opacity: 0.9, loading: loading("小型機場", "airfields", "飛行場"),
  },
  {
    key: "gbNavMarks", file: "gb_nav_marks_osm.pmtiles", sourceId: "gb-nav-marks", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: NAV_COUNT,
    parts: [point("gb-nav-marks-circle", "marks", propGetter("kind"), { small: true, lowZoomPoint: { zoom: [6, 11], radius: 0.5, opacity: 0.85, stroke: 0, radiusByCat: { lighthouse: 0.8 } } })],
    cats: [cat("lighthouse", AMBER, NAV.lighthouse, { radius: 4 }), cat("light", ORANGE, NAV.light), cat("beacon", MAGENTA, NAV.beacon), cat("buoy", GREEN, NAV.buoy)],
    title: { props: ["name"], fallback: l3("助航標記", "Navigation mark", "航路標識") },
    fields: [
      { prop: "kind", label: l3("類型", "Kind", "種類"), map: NAV },
      { prop: "seamark_type", label: l3("OSM seamark 類型", "OSM seamark type", "OSM seamark 種別"), kind: "code" },
      { prop: "category", label: l3("類別（OSM 原文）", "Category (OSM)", "カテゴリ（OSM）"), kind: "code" },
      { prop: "colour", label: l3("顏色（OSM 原文）", "Colour (OSM)", "色（OSM）"), kind: "code" },
      { prop: "light_character", label: l3("燈質", "Light character", "灯質"), kind: "code" },
      { prop: "light_range_nm", label: l3("光達距離", "Light range", "光達距離"), kind: "num", unit: "nm" },
      { prop: "height_m", label: l3("高度", "Height", "高さ"), kind: "num", unit: "m" },
      { prop: "operator", label: l3("營運者", "Operator", "運営者") },
      { prop: "osm_id", label: l3("OSM 編號", "OSM id", "OSM ID"), kind: "code" },
      ...PLACE,
    ],
    legendNotes: [
      l3("OpenStreetMap 志工標註的燈塔、燈、燈標、浮標；只收有 seamark 標籤者，各地完整度不一，不可用於航行", "Lighthouses, lights, beacons and buoys tagged by OpenStreetMap volunteers; only features with seamark tags, completeness varies, not for navigation", "OpenStreetMap のボランティアが付与した灯台・灯火・ビーコン・ブイ。seamark タグのあるものだけで、網羅度は地域差あり。航海には使えない"),
      l3("距英國海岸 12 公里內；離岸更遠的標記不收，北愛湖區與跨界水域可能漏", "Within 12 km of the UK coast; marks farther offshore are excluded and cross-border loughs may be missed", "英国の海岸から 12 km 以内。それより沖合の標識は収録せず、国境をまたぐ湖などは漏れる可能性がある"),
      l3("官方燈塔清單（Edinburgh DataShare）頁面沒寫授權，所以改用 OSM（ODbL）", "The official lighthouse list (Edinburgh DataShare) states no licence, so OSM (ODbL) is used instead", "公式の灯台リスト（Edinburgh DataShare）にはライセンス記載がないため、OSM（ODbL）を使用"),
    ],
    popupNotes: [missing("name", "名稱", "Name", "名称")],
    sourceOrg: "OpenStreetMap contributors", sourceUrl: "https://www.openstreetmap.org/copyright", license: ODBL_L, fetchedAt: AT, opacity: 0.9, loading: loading("燈塔與助航標記", "navigation marks", "航路標識"),
  },
  {
    key: "gbPortsOsm", file: "gb_ports_osm.pmtiles", sourceId: "gb-ports-osm", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: PORTS_COUNT,
    parts: [point("gb-ports-osm-circle", "ports", propGetter("kind"), { small: true, lowZoomPoint: { zoom: [6, 11], radius: 1.1, opacity: 1, stroke: 0.7, radiusByCat: { port: 1.5, harbour: 1.2, marina: 1.1 } } })],
    cats: [cat("port", BLUE, PORT.port, { radius: 4.5 }), cat("harbour", PORT_HARBOUR, PORT.harbour), cat("marina", GREEN, PORT.marina)],
    title: { props: ["name"], fallback: l3("港口", "Port", "港") },
    fields: [
      { prop: "kind", label: l3("類型", "Kind", "種類"), map: PORT },
      { prop: "harbour_category", label: l3("港灣類別（OSM 原文）", "Harbour category (OSM)", "港湾カテゴリ（OSM）"), kind: "code" },
      { prop: "operator", label: l3("營運者", "Operator", "運営者") },
      { prop: "osm_id", label: l3("OSM 編號", "OSM id", "OSM ID"), kind: "code" },
      ...PLACE,
    ],
    legendNotes: [
      l3("OpenStreetMap 志工標註的港區、港灣（含漁港、小碼頭）與遊艇港；面取代表點，同名 1.5 公里內合併", "Port areas, harbours (incl. fishing harbours and small quays) and marinas tagged by OSM volunteers; polygons shown as one representative point, same-name sites within 1.5 km merged", "OSM のボランティアが付与した港湾区域・港（漁港や小さな桟橋を含む）・マリーナ。面は代表点で表示し、同名で 1.5 km 以内は統合"),
      l3("英格蘭、威爾斯、北愛沒有官方港口點位清單，這是唯一的全英來源；渡輪碼頭已在「交通樞紐」層，這裡不重複", "England, Wales and Northern Ireland have no official port point list, so this is the only UK-wide source; ferry terminals are in the Transport hubs layer and are not repeated here", "イングランド・ウェールズ・北アイルランドには公式の港湾点データがなく、全英で使えるのはこの出典のみ。フェリーターミナルは「交通ハブ」層にあるため重複しない"),
    ],
    popupNotes: [missing("name", "名稱", "Name", "名称")],
    sourceOrg: "OpenStreetMap contributors", sourceUrl: "https://www.openstreetmap.org/copyright", license: ODBL_L, fetchedAt: AT, opacity: 0.9, loading: loading("港口與遊艇港", "ports and marinas", "港とマリーナ"),
  },
  {
    key: "gbFerryOsm", file: "gb_ferry_osm.pmtiles", sourceId: "gb-ferry-osm", srcMinzoom: 4, srcMaxzoom: 12, color: FERRY_GREEN, count: FERRY_COUNT,
    parts: [{ id: "gb-ferry-osm-line", sourceLayer: "routes", geom: "line", minzoom: 4, cat: constGetter("route"), lineWidth: { route: [1.6, 2.6] }, dashed: true }],
    cats: [cat("route", FERRY_GREEN, l3("渡輪航線（示意）", "Ferry route (schematic)", "フェリー航路（概略）"))],
    title: { props: ["name"], fallback: l3("渡輪航線", "Ferry route", "フェリー航路") },
    fields: [
      { prop: "operator", label: l3("營運者", "Operator", "運営者") },
      { prop: "from", label: l3("起點", "From", "起点") },
      { prop: "to", label: l3("終點", "To", "終点") },
      { prop: "duration", label: l3("航行時間（OSM 原文）", "Duration (OSM)", "所要時間（OSM）"), kind: "code" },
      { prop: "vehicles", label: l3("載運車輛", "Vehicles", "車両"), map: YESNO },
      { prop: "uk_nations", label: l3("碰到的英國構成國（3 公里內）", "UK nations touched (within 3 km)", "接する英国の構成国（3 km 以内）") },
      { prop: "n_directions", label: l3("合併的方向數", "Directions merged", "統合した方向数"), kind: "num" },
      { prop: "osm_id", label: l3("OSM 編號", "OSM id", "OSM ID"), kind: "code" },
    ],
    legendNotes: [
      l3("OpenStreetMap 的渡輪航線關聯；往返兩個方向的相同路徑合併為一條", "OpenStreetMap ferry route relations; identical paths in both directions are merged into one", "OpenStreetMap のフェリー航路リレーション。往復で同じ経路は 1 本に統合"),
      l3("113 條（35 條往返重複已合併）。航線 3 公里內碰到的英國構成國：英格蘭 69、蘇格蘭 35、北愛 12、威爾斯 5（Holyhead–都柏林、Fishguard–羅斯萊爾、Pembroke Dock–羅斯萊爾）；一條跨海航線會同時算在兩地。只收與英國相接的航線，跨海到愛爾蘭、法國、北歐的整條保留；OSM 沒有建成航線關聯的渡輪不會出現", "113 routes (35 two-way duplicates merged). UK nations within 3 km of a route: England 69, Scotland 35, Northern Ireland 12, Wales 5 (Holyhead–Dublin, Fishguard–Rosslare, Pembroke Dock–Rosslare); a cross-sea route counts for both ends. Only routes touching the UK are kept, with routes to Ireland, France and Scandinavia kept whole; ferries not mapped as OSM route relations are absent", "113 航路（往復の重複 35 を統合）。航路から 3 km 以内にある英国の構成国：イングランド 69・スコットランド 35・北アイルランド 12・ウェールズ 5（Holyhead–ダブリン、Fishguard–ロスレア、Pembroke Dock–ロスレア）。海を渡る航路は両端でそれぞれ数える。英国に接する航路のみ収録し、アイルランド・フランス・北欧への航路は全線を残す。OSM で航路リレーションになっていないフェリーは表示されない"),
    ],
    popupNotes: [missing("name", "名稱", "Name", "名称"), missing("operator", "營運者", "Operator", "運営者")],
    sourceOrg: "OpenStreetMap contributors", sourceUrl: "https://www.openstreetmap.org/copyright", license: ODBL_L, fetchedAt: AT, opacity: 0.8, dashLabel: null, loading: loading("渡輪航線", "ferry routes", "フェリー航路"),
  },
  {
    key: "gbUrbanRuralSco", file: "gb_urban_rural_sco.pmtiles", sourceId: "gb-urban-rural-sco", srcMinzoom: 4, srcMaxzoom: 12, color: URBAN_RURAL_8[2]!, count: 8,
    parts: [fill("gb-urban-rural-sco-fill", "areas", ur8Getter, { fillOpacity: 0.6 })],
    cats: URBAN_RURAL_CATS,
    title: { props: ["name8"], fallback: l3("城鄉分類", "Urban rural class", "都市・農村分類") },
    fields: [
      { prop: "class8", label: l3("八級分類代碼", "8-fold class", "8 区分コード"), kind: "code" },
      { prop: "desc8", label: l3("說明（來源原文）", "Description (as in source)", "説明（出典の表記）") },
      { prop: "name6", label: l3("六級分類（來源原文）", "6-fold class (as in source)", "6 区分（出典の表記）") },
      { prop: "name3", label: l3("三級分類（來源原文）", "3-fold class (as in source)", "3 区分（出典の表記）") },
      { prop: "name2", label: l3("二級分類（來源原文）", "2-fold class (as in source)", "2 区分（出典の表記）") },
    ],
    legendNotes: [
      l3("蘇格蘭政府城鄉分類 2022 八級（依聚落人口與到大聚落的車程）；只有蘇格蘭", "Scottish Government Urban Rural Classification 2022, eight classes by settlement size and drive time; Scotland only", "スコットランド政府の都市・農村分類 2022（集落の人口と移動時間による 8 区分）。スコットランドのみ"),
      l3("與英格蘭、威爾斯的 ONS 城鄉分類、北愛聚落分級是不同的分類，不可跨地比較；邊界以約 30 公尺容差簡化", "Not comparable with the ONS classification used in England and Wales or the Northern Ireland settlement bands; boundaries simplified to about 30 m", "イングランド・ウェールズの ONS 分類や北アイルランドの集落区分とは別物で、比較はできない。境界は約 30 m の許容差で簡略化"),
    ],
    popupNotes: [], sourceOrg: "Scottish Government（Copyright Scottish Government, contains Ordnance Survey data © Crown copyright and database right）",
    sourceUrl: "https://spatialdata.gov.scot/geonetwork/srv/eng/catalog.search#/metadata/564db46c-3153-423c-ac84-90d41ec2652c", license: OGL_L, fetchedAt: AT, opacity: 0.7, dashLabel: null,
    loading: loading("蘇格蘭城鄉分類", "Scottish urban rural classification", "スコットランドの都市・農村分類"),
  },
  {
    key: "gbNiSettlements", file: "gb_ni_settlements.pmtiles", sourceId: "gb-ni-settlements", srcMinzoom: 4, srcMaxzoom: 13, color: URBAN_RURAL_8[0]!, count: 527,
    parts: [fill("gb-ni-settlements-fill", "areas", propGetter("band"), { fillOpacity: 0.7, lowZoomHalo: { maxzoom: 9, width: [1.4, 1.4], blur: [0.4, 0.4], opacity: 0.9 } })],
    cats: NI_BAND_CATS,
    title: { props: ["name"], fallback: l3("聚落", "Settlement", "集落") },
    fields: [
      { prop: "band", label: l3("聚落分級", "Settlement band", "集落区分"), map: Object.fromEntries(NI_IDS.map((id, i) => [id, NI_BAND[i]!])) },
      { prop: "usual_residents_2011", label: l3("常住人口（2011 普查）", "Usual residents (2011 Census)", "常住人口（2011 年国勢調査）"), kind: "num" },
      { prop: "households_2011", label: l3("有人住戶數（2011 普查）", "Occupied households (2011 Census)", "居住世帯数（2011 年国勢調査）"), kind: "num" },
      { prop: "drive_20min", label: l3("20 分鐘車程內有服務據點", "Service point within 20 min drive", "20 分以内にサービス拠点"), map: YESNO },
      { prop: "drive_30min", label: l3("30 分鐘車程內有服務據點", "Service point within 30 min drive", "30 分以内にサービス拠点"), map: YESNO },
      { prop: "code", label: l3("聚落代碼", "Settlement code", "集落コード"), kind: "code" },
      ...PLACE,
    ],
    legendNotes: [
      l3("北愛爾蘭 527 個聚落界與分級（NISRA 2015，人口為 2011 普查）；超過 20 戶與 50 人的聚落才有；只有北愛", "527 Northern Ireland settlement limits and bands (NISRA 2015, 2011 Census population); only settlements of 20+ households and 50+ residents; Northern Ireland only", "北アイルランドの集落境界と区分 527（NISRA 2015、人口は 2011 年国勢調査）。20 世帯・50 人以上の集落のみ。北アイルランドのみ"),
      l3("A 最大；與蘇格蘭八級城鄉分類、英格蘭與威爾斯的 ONS 分類不同，不可跨地比較", "A is the largest; not comparable with the Scottish eight-fold classification or the ONS classification in England and Wales", "A が最大。スコットランドの 8 区分やイングランド・ウェールズの ONS 分類とは別で、比較はできない"),
    ],
    popupNotes: [], sourceOrg: "Northern Ireland Statistics and Research Agency（Contains NISRA data licensed under the Open Government Licence v3.0）",
    sourceUrl: "https://www.nisra.gov.uk/support/geography/urban-rural-classification", license: OGL_L, fetchedAt: AT, opacity: 0.8, dashLabel: null,
    loading: loading("北愛聚落", "Northern Ireland settlements", "北アイルランドの集落"),
  },
  {
    key: "gbBrmaSco", file: "gb_brma_sco.pmtiles", sourceId: "gb-brma-sco", srcMinzoom: 4, srcMaxzoom: 12, color: BRMA_COLOR, count: 18,
    parts: [fill("gb-brma-sco-fill", "areas", constGetter("brma"), { fillOpacity: 0.08 }), { id: "gb-brma-sco-line", sourceLayer: "areas", geom: "line", minzoom: 4, cat: constGetter("brma"), lineWidth: { brma: [1.6, 2.4] } }],
    cats: [cat("brma", BRMA_COLOR, l3("租屋市場區", "Broad Rental Market Area", "広域賃貸市場区域"))],
    title: { props: ["name"], fallback: l3("租屋市場區", "Broad Rental Market Area", "広域賃貸市場区域") },
    fields: [{ prop: "code", label: l3("代碼", "Code", "コード"), kind: "code" }],
    legendNotes: [
      l3("蘇格蘭 18 個租屋市場區（BRMA），用來訂住宅津貼（LHA）費率；這層只有邊界，沒有租金數字", "Scotland's 18 Broad Rental Market Areas, used to set Local Housing Allowance rates; boundaries only, without rent figures", "スコットランドの広域賃貸市場区域（BRMA）18。住宅手当（LHA）の水準を決めるための区域で、境界のみ。賃料の数値はない"),
      l3("只有蘇格蘭；英格蘭、威爾斯的對應區域由各自機關公布，未收", "Scotland only; the equivalent areas in England and Wales are published by other bodies and are not included", "スコットランドのみ。イングランド・ウェールズの同等の区域は別機関の公表で、未収録"),
    ],
    popupNotes: [], sourceOrg: "Scottish Government（Copyright Scottish Government, contains Ordnance Survey data © Crown copyright and database right）",
    sourceUrl: "https://spatialdata.gov.scot/geonetwork/srv/eng/catalog.search#/metadata/ecf60902-9e71-41bc-b822-6a1f37934dc1", license: OGL_L, fetchedAt: AT, opacity: 0.7, dashLabel: null,
    loading: loading("蘇格蘭租屋市場區", "Scottish rental market areas", "スコットランドの賃貸市場区域"),
  },
];

const catOptions = (spec: PhLayerSpec<GbFillKey>) =>
  [...spec.cats.map((c) => l3Option(c.id, c.label)), ...(spec.otherLabel ? [l3Option("other_brand", spec.otherLabel)] : [])];
export const GB_FILL_PARAMS = Object.fromEntries(GB_FILL_SPECS.map((spec) => [spec.key, [
  categoryMultiSelect(spec.key, catOptions(spec)),
  opacitySlider(`${spec.key}Opacity`, spec.opacity ?? 0.85),
  ...(spec.parts.some((p) => p.geom === "point") ? [scaleSlider(`${spec.key}Scale`, 1)] : []),
]])) as Record<GbFillKey, LayerParamSpec[]>;
