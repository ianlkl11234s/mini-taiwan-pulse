/**
 * 愛沙尼亞補洞（2026-12-15）6 層規格：消防取水點、水文與氣象測站、Natura 2000、官方航標與燈塔、渡輪時刻表航線、渡輪（OpenStreetMap）。
 * 併進 `EE_DATA_SPECS`（eeDataLayers.ts）一起走愛沙尼亞規格引擎；資料、處理、查重與不做的項目見 taipei-gis-analytics
 * `docs/topic-research/estonia_opendata/fill_20261215/PLAN.md` 與各 `_manifest.json`。
 * 不 import eeDataLayers（它 import 本檔）；色盤與輔助函式在此各寫一份。
 * 配色：避開愛沙尼亞既有同主題色（消防：救援隊橘紅；水資源：水壩藍、取水口青、污水廠藍綠、泉與地下水琥珀；
 * 交通：道路橘紅、鐵路紫、橋梁藍綠、港口機場青、公車琥珀；自然保育：保護區綠／藍綠／青／琥珀／紫、關鍵棲地綠、濕地藍綠）。
 */
import type { L3, PhCat, PhCatGetter, PhField, PhNote, PhPart } from "../../data/intlLayerShared";
import type { EeLayerSpec } from "./eeDataLayers";

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const propGetter = (prop: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", prop], ""]], js: (p) => str(p[prop]) });
const constGetter = (v: string): PhCatGetter => ({ expr: ["literal", v], js: () => v });
const cat = (id: string, values: readonly string[], color: string, label: L3, extra: Partial<PhCat> = {}): PhCat => ({ id, values, color, label, ...extra });
const point = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom, cat: c, ...extra });
const line = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`愛沙尼亞${zh}載入中`, `Loading Estonia ${en}`, `エストニアの${ja}を読み込み中`);
const missing = (prop: string, zh: string, en: string, ja: string): PhNote => ({ text: l3(`${zh}：來源無資料`, `${en}: no data in the source`, `${ja}：出典にデータなし`), when: (p) => p[prop] == null });

const [BLUE, AMBER, MAGENTA, TEAL, GREEN, VIOLET, ORANGE] = ["#2d82ff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff", "#ef4614"] as const;
const [PINK, BURNT] = ["#e879f9", "#c2410c"] as const;
const GREY = "#94a3b8";
const AT = "2026-12-15";
const ODBL_L = l3("ODbL 1.0（© OpenStreetMap contributors）", "ODbL 1.0 (© OpenStreetMap contributors)", "ODbL 1.0（© OpenStreetMap contributors）");
const CCBY_L = l3("CC BY 4.0（EELIS 開放資料）", "CC BY 4.0 (EELIS open data)", "CC BY 4.0（EELIS オープンデータ）");
const UNSTATED = l3("授權未明示（照公開資料使用，商用未確認）", "Licence not stated (used as published; commercial use unconfirmed)", "利用許諾の明示なし（公開データとして利用、商用は未確認）");
const OSM_ORG = l3("OpenStreetMap contributors（Overpass 鏡像，2026-12-14）", "OpenStreetMap contributors (Overpass mirror, 2026-12-14)", "OpenStreetMap contributors（Overpass ミラー、2026-12-14）");
const OSM_URL = "https://www.openstreetmap.org/copyright";
const YES_NO: Record<string, L3> = { yes: l3("是", "Yes", "はい"), no: l3("否", "No", "いいえ") };

const OV_FIELDS: readonly PhField[] = [
  { prop: "ov_name", label: l3("地方政府（omavalitsus）", "Municipality (omavalitsus)", "自治体（omavalitsus）") },
  { prop: "mk_name", label: l3("縣（maakond）", "County (maakond)", "県（maakond）") },
];
const NEAREST: PhNote = { text: l3("位於地方政府界外（岸邊、離島、水域），地方政府取最近者", "Lies outside municipal polygons (shore, islands, water); nearest used", "自治体境界の外（海岸・離島・水域）にあり、最寄りを採用"), when: (p) => str(p.ov_method) === "nearest" };
const OUTSIDE: PhNote = { text: l3("位於海上或境外，沒有地方政府歸屬", "At sea or abroad; no municipality assigned", "海上または国外のため、自治体の帰属なし"), when: (p) => str(p.ov_method) === "outside" };

// ───── 消防取水點 ─────
const HYDRANT_COND: Record<string, L3> = { ok: l3("正常（來源標「Korras」）", "OK (source: “Korras”)", "正常（出典「Korras」）"), broken: l3("故障（來源標「Rikkis」）", "Out of order (source: “Rikkis”)", "故障（出典「Rikkis」）") };
const FIRE_KIND: Record<string, L3> = {
  hydrant: l3("消防栓", "Fire hydrant", "消火栓"), intake_lvk: l3("取水點（代碼 LVK）", "Water intake point (code LVK)", "取水点（コード LVK）"),
  intake_vvk: l3("取水點（代碼 VVK）", "Water intake point (code VVK)", "取水点（コード VVK）"), intake_other: l3("取水點（來源沒有代碼）", "Water intake point (no code in source)", "取水点（出典にコードなし）"),
};
const HYD_PART = ["ee-fire-water-hydrants-circle"] as const;
const INT_PART = ["ee-fire-water-intakes-circle"] as const;
const LOWPT = { zoom: [6, 10] as [number, number], radius: 0.6, opacity: 0.85, stroke: 0 };

// ───── 測站 ─────
const STATION_KIND: Record<string, L3> = {
  hydro: l3("水文站（有水位或水溫）", "Hydrological (water level or temperature)", "水文観測所（水位・水温あり）"),
  weather: l3("氣象站（只有氣象項目）", "Weather (meteorological items only)", "気象観測所（気象項目のみ）"),
  none: l3("擷取時沒有任何數值", "No value at fetch time", "取得時に値なし"),
};

// ───── Natura 2000 ─────
const NATURA_KIND: Record<string, L3> = { bird: l3("鳥類保護區（Birds Directive SPA）", "Special Protection Area (Birds Directive)", "鳥類保護区（SPA）"), habitat: l3("棲地保護區（Habitats Directive SAC）", "Special Area of Conservation (Habitats Directive)", "生息地保護区（SAC）") };
const NATURA_HALO = { maxzoom: 8, width: [4, 1.5] as const, blur: [2, 1] as const };

// ───── 航標 ─────
const MARK_KIND: Record<string, L3> = {
  lighthouse: l3("燈塔（Tuletorn）", "Lighthouse (Tuletorn)", "灯台（Tuletorn）"), light_beacon: l3("燈標（Tulepaak）", "Light beacon (Tulepaak)", "灯標（Tulepaak）"),
  day_mark: l3("日標（Päevamärk）", "Day mark (Päevamärk)", "昼標（Päevamärk）"), float: l3("浮標與浮筒", "Buoy or float", "浮標・ブイ"),
};
const MARK_SUB: Record<string, L3> = {
  port: l3("左舷標", "Port-hand mark", "左舷標識"), starboard: l3("右舷標", "Starboard-hand mark", "右舷標識"), north: l3("北方位標", "North cardinal", "北方位標識"),
  east: l3("東方位標", "East cardinal", "東方位標識"), south: l3("南方位標", "South cardinal", "南方位標識"), west: l3("西方位標", "West cardinal", "西方位標識"),
  centre: l3("中線標（安全水域）", "Safe-water mark", "中央標識（安全水域）"), isolated_danger: l3("孤立危險標", "Isolated danger mark", "孤立障害標識"),
  special: l3("特殊標", "Special mark", "特殊標識"), none: l3("（無分類）", "(no subtype)", "（区分なし）"),
};
const MARK_REGION: Record<string, L3> = {
  Siseveed: l3("內陸水域（Siseveed）", "Inland waters (Siseveed)", "内水（Siseveed）"), Väinameri: l3("西部群島海域（Väinameri）", "Väinameri (West Estonian archipelago sea)", "西エストニア諸島海域（Väinameri）"),
  "Soome laht": l3("芬蘭灣（Soome laht）", "Gulf of Finland (Soome laht)", "フィンランド湾（Soome laht）"), "Liivi laht": l3("里加灣（Liivi laht）", "Gulf of Riga (Liivi laht)", "リガ湾（Liivi laht）"),
  Läänemeri: l3("波羅的海（Läänemeri）", "Baltic Sea (Läänemeri)", "バルト海（Läänemeri）"),
};
const MARK_STATUS: Record<string, L3> = { "0": l3("使用中", "In service", "運用中"), "2": l3("代碼 2（來源未說明）", "Code 2 (not explained by source)", "コード 2（出典に説明なし）"), "3": l3("代碼 3（來源未說明）", "Code 3 (not explained by source)", "コード 3（出典に説明なし）") };
const LEAD: Record<string, L3> = { front: l3("導標前標", "Leading mark, front", "導標（前）"), rear: l3("導標後標", "Leading mark, rear", "導標（後）") };
const MARK_HALO = { zoom: [5, 9] as [number, number], radius: 0.7, opacity: 0.85, stroke: 0 };

export const EE_FILL_SPECS: readonly EeLayerSpec[] = [
  {
    key: "eeFireWaterPoints", file: "ee_fire_water_points.pmtiles", sourceId: "ee-fire-water-points", srcMinzoom: 5, srcMaxzoom: 14, color: BLUE, count: 19_749,
    parts: [
      point("ee-fire-water-hydrants-circle", "hydrants", 5, propGetter("condition"), { small: true, lowZoomPoint: LOWPT }),
      point("ee-fire-water-intakes-circle", "intakes", 5, propGetter("kind"), { lowZoomPoint: LOWPT }),
    ],
    cats: [
      cat("ok", ["ok"], BLUE, l3("消防栓（正常）17,165", "Fire hydrant (OK) 17,165", "消火栓（正常）17,165"), { parts: HYD_PART }),
      cat("broken", ["broken"], MAGENTA, l3("消防栓（來源標故障）318", "Fire hydrant (marked out of order) 318", "消火栓（故障と記載）318"), { parts: HYD_PART }),
      cat("vvk", ["intake_vvk"], TEAL, l3("取水點（代碼 VVK）1,685", "Water intake point (code VVK) 1,685", "取水点（コード VVK）1,685"), { parts: INT_PART, radius: 4.5 }),
      cat("lvk", ["intake_lvk"], VIOLET, l3("取水點（代碼 LVK）565", "Water intake point (code LVK) 565", "取水点（コード LVK）565"), { parts: INT_PART, radius: 4.5 }),
      cat("none", ["intake_other"], GREY, l3("取水點（來源沒有代碼）16", "Water intake point (no code in source) 16", "取水点（コードなし）16"), { parts: INT_PART, radius: 4.5 }),
    ],
    title: { props: [], fallback: l3("消防取水點", "Fire-water point", "消防水利"), fallbackBy: { prop: "kind", map: FIRE_KIND } },
    fields: [
      { prop: "kind", label: l3("類型", "Kind", "種類"), map: FIRE_KIND },
      { prop: "condition", label: l3("狀態", "Condition", "状態"), map: HYDRANT_COND },
      { prop: "connection", label: l3("接頭型式（來源原文）", "Coupling type (as in source)", "接続方式（原文）") },
      { prop: "pipe_dn_mm", label: l3("管徑", "Pipe diameter", "管径"), kind: "num", unit: "mm", digits: 0 },
      { prop: "ref_no", label: l3("編號（來源原文）", "Reference no. (as in source)", "番号（原文）"), kind: "code" },
      { prop: "code", label: l3("來源代碼", "Source code", "出典コード"), kind: "code" },
      ...OV_FIELDS,
    ],
    legendNotes: [
      l3("Päästeamet（救援署）公開的消防栓 17,483 個（塔林 13,578）與取水點 2,266 個；兩者都是點位檔，座標逐筆與檔內的 L-EST97 欄位核對過（最大差 0.1 m 以內）", "Päästeamet (Rescue Board) fire hydrants (17,483, of which 13,578 in Tallinn) and water intake points (2,266); both are point files and each coordinate was checked against the file's own L-EST97 columns (max difference under 0.1 m)", "Päästeamet（救援庁）が公開する消火栓 17,483（タリン 13,578）と取水点 2,266。どちらも点データで、各座標をファイル内の L-EST97 欄と照合済み（最大差 0.1 m 未満）"),
      l3("取水點來源只給代碼 LVK（565）與 VVK（1,685），沒有附說明，本層不猜測其意義；16 筆沒有代碼", "For intake points the source gives only the codes LVK (565) and VVK (1,685) with no explanation, so this layer does not guess their meaning; 16 have no code", "取水点は出典がコード LVK（565）と VVK（1,685）だけを示し説明がないため、意味は推測しない。16 件はコードなし"),
      l3("檔案沒有標資料日期，官方清單可能已搬到他處維護，本檔可能落後；沒有標示的地方不代表沒有消防栓", "The files carry no data date and the official list may now be kept elsewhere, so this file may lag; a place without points does not mean it has no hydrants", "ファイルにデータ日付がなく、公式リストは別の場所で管理されている可能性があり、遅れている恐れがある。点がない場所に消火栓がないとは限らない"),
      l3("來源頁沒有寫授權條款", "The source pages state no licence terms", "出典ページにライセンスの記載がない"),
    ],
    popupNotes: [missing("condition", "狀態", "Condition", "状態"), NEAREST],
    sourceOrg: "Päästeamet — SMIT 開放資料（hydrant／veevotukohad）", sourceUrl: "https://opendata.smit.ee/gis/hydrant.csv",
    license: UNSTATED, fetchedAt: AT, opacity: 0.9, loading: loading("消防取水點", "fire-water points", "消防水利"),
  },
  {
    key: "eeMonitoringStations", file: "ee_monitoring_stations.pmtiles", sourceId: "ee-monitoring-stations", srcMinzoom: 4, srcMaxzoom: 14, color: GREEN, count: 153,
    parts: [point("ee-monitoring-stations-circle", "stations", 4, propGetter("kind"))],
    cats: [
      cat("hydro", ["hydro"], GREEN, l3("水文站（有水位或水溫）72", "Hydrological (water level or temperature) 72", "水文観測所（水位・水温あり）72"), { radius: 5.5 }),
      cat("weather", ["weather"], BLUE, l3("氣象站（只有氣象項目）32", "Weather (meteorological items only) 32", "気象観測所（気象項目のみ）32"), { radius: 5.5 }),
      cat("none", ["none"], "#64748b", l3("擷取時沒有任何數值 49", "No value at fetch time 49", "取得時に値なし 49"), { radius: 5.5 }),
    ],
    title: { props: ["name"], fallback: l3("測站", "Station", "観測所") },
    fields: [
      { prop: "kind", label: l3("主要類別", "Main kind", "主な種類"), map: STATION_KIND },
      { prop: "has_water_level", label: l3("有水位", "Has water level", "水位あり"), map: YES_NO },
      { prop: "has_water_temp", label: l3("有水溫", "Has water temperature", "水温あり"), map: YES_NO },
      { prop: "has_air_temp", label: l3("有氣溫", "Has air temperature", "気温あり"), map: YES_NO },
      { prop: "has_humidity", label: l3("有濕度", "Has humidity", "湿度あり"), map: YES_NO },
      { prop: "has_wind", label: l3("有風", "Has wind", "風あり"), map: YES_NO },
      { prop: "has_precip", label: l3("有降水", "Has precipitation", "降水あり"), map: YES_NO },
      { prop: "has_pressure", label: l3("有氣壓", "Has pressure", "気圧あり"), map: YES_NO },
      { prop: "n_items", label: l3("有值的觀測項目數", "Items with a value", "値のある観測項目数"), kind: "num", digits: 0 },
      { prop: "wmo_code", label: l3("WMO 站號", "WMO station no.", "WMO 観測所番号"), kind: "code" },
      ...OV_FIELDS,
    ],
    legendNotes: [
      l3("Keskkonnaagentuur（環境署）氣象署觀測資料檔的測站目錄 153 站（檔內 154 筆，同名同座標重複 1 筆已併）：只有位置與「擷取當下有值的觀測項目」，不顯示即時數值", "Station catalogue from the Estonian Environment Agency's weather-service observation file: 153 stations (154 records, 1 same-name same-location duplicate merged); only positions and the items that had a value at fetch time, no live values", "環境庁（Keskkonnaagentuur）気象サービス観測ファイルの観測所一覧 153 か所（記録 154 件、同名同座標の重複 1 件を統合）。位置と「取得時に値があった観測項目」のみで、リアルタイム値は表示しない"),
      l3("「沒有任何數值」的 49 站只代表擷取當下檔案沒給值，可能是暫時缺資料，不代表沒有儀器；水文站依「有水位或水溫」判定", "The 49 stations with “no value” only had nothing in the file at fetch time; it may be temporary and does not mean no instrument. “Hydrological” means a water level or water temperature was present", "「値なし」の 49 か所は取得時にファイルに値がなかっただけで、一時的な欠測の可能性があり、機器がないという意味ではない。水文観測所は水位または水温があるものとして判定"),
      l3("來源頁沒有寫授權條款", "The source pages state no licence terms", "出典ページにライセンスの記載がない"),
    ],
    popupNotes: [OUTSIDE, NEAREST],
    sourceOrg: "Keskkonnaagentuur — Ilmateenistus（觀測 XML）", sourceUrl: "https://www.ilmateenistus.ee/ilma_andmed/xml/observations.php",
    license: UNSTATED, fetchedAt: AT, opacity: 0.9, loading: loading("測站", "monitoring stations", "観測所"),
  },
  {
    key: "eeNatura2000", file: "ee_natura2000.pmtiles", sourceId: "ee-natura2000", srcMinzoom: 4, srcMaxzoom: 12, color: PINK, count: 605,
    parts: [
      fill("ee-natura2000-habitat-fill", "habitat", 4, constGetter("habitat"), { fillOpacity: 0.45, lowZoomHalo: NATURA_HALO }),
      fill("ee-natura2000-bird-fill", "bird", 4, constGetter("bird"), { fillOpacity: 0.4, lowZoomHalo: NATURA_HALO }),
    ],
    cats: [
      cat("bird", ["bird"], PINK, l3("鳥類保護區（SPA）66", "Special Protection Areas for birds (SPA) 66", "鳥類保護区（SPA）66"), { parts: ["ee-natura2000-bird-fill"] }),
      cat("habitat", ["habitat"], BURNT, l3("棲地保護區（SAC）539", "Special Areas of Conservation (SAC) 539", "生息地保護区（SAC）539"), { parts: ["ee-natura2000-habitat-fill"] }),
    ],
    title: { props: ["name"], fallback: l3("Natura 2000 區", "Natura 2000 site", "Natura 2000 区域") },
    fields: [
      { prop: "kind", label: l3("類型", "Kind", "種類"), map: NATURA_KIND },
      { prop: "site_code", label: l3("Natura 2000 代碼", "Natura 2000 code", "Natura 2000 コード"), kind: "code" },
      { prop: "register_code", label: l3("EELIS 登記碼", "EELIS register code", "EELIS 登録コード"), kind: "code" },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      { prop: "also_other_kind", label: l3("另一類型區範圍重疊", "Also designated as the other type", "もう一方の種類にも指定"), map: YES_NO },
      ...OV_FIELDS,
    ],
    legendNotes: [
      l3("EELIS 的 Natura 2000：鳥類區 66 處、棲地區 539 處（共 605 面）；其中 40 處同時是鳥類區與棲地區，兩層疊在一起（半透明）；總面積鳥類區約 13,464、棲地區約 12,108 平方公里，兩者重疊不可相加", "EELIS Natura 2000: 66 bird areas and 539 habitat areas (605 polygons); 40 sites are both and overlap (translucent); total area about 13,464 km² (bird) and 12,108 km² (habitat), overlapping so not additive", "EELIS の Natura 2000：鳥類区 66・生息地区 539（計 605 面）。うち 40 か所は両方に指定され重なって表示（半透明）。面積は鳥類区約 13,464・生息地区約 12,108 km² で、重複があり合算できない"),
      l3("這層是保護區的範圍；「自然保護區」層（EELIS 保護區 839 處）不含 Natura 2000。物種棲地（限閱）不收；539 個棲地區中 54 個小於 0.1 平方公里，拉遠時以模糊外框標出位置", "These are site boundaries; the Protected areas layer (EELIS, 839) does not include Natura 2000. Restricted species habitat is not included; 54 of the 539 habitat areas are under 0.1 km², so blurred outlines mark them when zoomed out", "保護区の範囲を示す層で、「保護区」層（EELIS 839 か所）は Natura 2000 を含まない。種の生息地（閲覧制限）は含めない。生息地区 539 のうち 54 は 0.1 km² 未満で、縮小時はぼかした外枠で位置を示す"),
    ],
    popupNotes: [],
    sourceOrg: "Keskkonnaagentuur — Keskkonnaregister (EELIS): Natura 2000 linnualad／loodusalad", sourceUrl: "https://gsavalik.envir.ee/geoserver/wfs",
    license: CCBY_L, fetchedAt: AT, opacity: 0.8, dashLabel: null, loading: loading("Natura 2000", "Natura 2000", "Natura 2000"),
  },
  {
    key: "eeNavMarks", file: "ee_nav_marks.pmtiles", sourceId: "ee-nav-marks", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 1_680,
    parts: [point("ee-nav-marks-circle", "marks", 4, propGetter("kind"), { small: true, lowZoomPoint: MARK_HALO })],
    cats: [
      cat("lighthouse", ["lighthouse"], MAGENTA, l3("燈塔 55", "Lighthouse 55", "灯台 55"), { radius: 6 }),
      cat("light_beacon", ["light_beacon"], AMBER, l3("燈標 243", "Light beacon 243", "灯標 243"), { radius: 4.5 }),
      cat("day_mark", ["day_mark"], GREY, l3("日標 28", "Day mark 28", "昼標 28")),
      cat("float", ["float"], BLUE, l3("浮標與浮筒 1,354", "Buoy or float 1,354", "浮標・ブイ 1,354")),
    ],
    title: { props: ["name", "code"], fallback: l3("航標", "Navigation mark", "航路標識") },
    fields: [
      { prop: "kind", label: l3("類型", "Kind", "種類"), map: MARK_KIND },
      { prop: "subtype", label: l3("浮標分類", "Buoy class", "浮標の区分"), map: MARK_SUB },
      { prop: "lead_role", label: l3("導標位置", "Leading-mark role", "導標の位置"), map: LEAD },
      { prop: "code", label: l3("登記編號", "Register no.", "登録番号"), kind: "code" },
      { prop: "type_name", label: l3("類型名稱（來源原文）", "Type name (as in source)", "種類名（原文）") },
      { prop: "region", label: l3("水域", "Water area", "水域"), map: MARK_REGION },
      { prop: "harbour", label: l3("所屬港口（來源原文）", "Harbour (as in source)", "所属港（原文）") },
      { prop: "fairway", label: l3("航道（來源原文）", "Fairway (as in source)", "航路（原文）") },
      { prop: "season", label: l3("設置期間（來源原文）", "Season (as in source)", "設置期間（原文）") },
      { prop: "colours", label: l3("顏色（來源原文）", "Colour (as in source)", "色（原文）") },
      { prop: "light_char", label: l3("燈質", "Light character", "灯質"), kind: "code" },
      { prop: "visibility_nm", label: l3("可視距離", "Visibility", "視認距離"), kind: "num", unit: "nm" },
      { prop: "height_m", label: l3("高度", "Height", "高さ"), kind: "num", unit: "m" },
      { prop: "light_elevation_m", label: l3("燈高", "Light elevation", "灯高"), kind: "num", unit: "m" },
      { prop: "radar_reflector", label: l3("雷達反射器", "Radar reflector", "レーダー反射器"), map: YES_NO },
      { prop: "status_code", label: l3("狀態代碼", "Status code", "状態コード"), map: MARK_STATUS },
      ...OV_FIELDS,
    ],
    legendNotes: [
      l3("Transpordiamet（運輸署）航標登記 1,682 筆，EstNo 907、908 各有一筆完全重複，去重後 1,680 筆：燈塔 55、燈標 243、日標 28、浮標與浮筒 1,354；其中內陸水域 509、海上 1,171", "Transpordiamet (Transport Administration) navigation-mark register: 1,682 records, 1,680 after removing 2 exact duplicates (EstNo 907 and 908): 55 lighthouses, 243 light beacons, 28 day marks and 1,354 buoys or floats; 509 on inland waters and 1,171 at sea", "Transpordiamet（運輸庁）の航路標識登録 1,682 件、EstNo 907・908 の完全重複 2 件を除き 1,680 件：灯台 55・灯標 243・昼標 28・浮標・ブイ 1,354。うち内水 509・海上 1,171"),
      l3("官方登記，不可用於航行；許多浮標只在夏季設置（設置期間見彈窗），冬季不一定在位。狀態代碼 2、3（24 筆）來源沒有說明；高度與燈高來源填 0 者視為無資料；持有者與維護者的聯絡資料不輸出", "Official register, not for navigation; many buoys are set only in summer (season in the popup) and may be absent in winter. Status codes 2 and 3 (24 records) are unexplained in the source; a height or light elevation of 0 is treated as no data; holder and maintainer contact data are not output", "公式登録で航海には使えない。多くの浮標は夏季のみ設置（設置期間はポップアップ）で、冬は無いことがある。状態コード 2・3（24 件）は出典に説明がない。高さ・灯高が 0 のものはデータなしとして扱う。保有者・保守者の連絡先は出力しない"),
      l3("來源頁沒有寫授權條款", "The source pages state no licence terms", "出典ページにライセンスの記載がない"),
    ],
    popupNotes: [missing("light_char", "燈質", "Light character", "灯質"), OUTSIDE, NEAREST],
    sourceOrg: "Transpordiamet — Navigatsioonimärkide andmekogu", sourceUrl: "https://nma.transpordiamet.ee/",
    license: UNSTATED, fetchedAt: AT, opacity: 0.9, loading: loading("航標", "navigation marks", "航路標識"),
  },
  {
    key: "eeFerriesTimetable", file: "ee_ferries_timetable.pmtiles", sourceId: "ee-ferries-timetable", srcMinzoom: 4, srcMaxzoom: 12, color: ORANGE, count: 5,
    parts: [line("ee-ferries-timetable-line", "routes", 4, constGetter("route"), { lineWidth: { route: [3, 5] }, lowZoomLine: { zoom: 6, width: 2.6, opacity: 1 } })],
    cats: [cat("route", ["route"], ORANGE, l3("有公開時刻表的渡輪航線（示意）", "Ferry route with a published timetable (schematic)", "時刻表が公開されているフェリー航路（概略）"))],
    title: { props: ["name"], fallback: l3("渡輪航線", "Ferry route", "フェリー航路") },
    fields: [
      { prop: "operator", label: l3("營運者", "Operator", "運営者") },
      { prop: "n_variants", label: l3("合併的航線變體數", "Route variants merged", "統合した路線数"), kind: "num", digits: 0 },
      ...OV_FIELDS,
    ],
    legendNotes: [
      l3("全國公共運輸時刻表（peatus.ee 的 GTFS）內的渡輪航線：10 條原始航線往返合併成 5 條（Virtsu–Kuivastu、Rohuküla–Heltermaa、Abruka–Roomassaare、Vilsandi–Papissaare、Munalaid–Manilaid）；線形取自來源的航線形狀", "Ferry routes in the national public-transport timetable (peatus.ee GTFS): 10 source routes merged into 5 lines (Virtsu–Kuivastu, Rohuküla–Heltermaa, Abruka–Roomassaare, Vilsandi–Papissaare, Munalaid–Manilaid); geometry from the feed's route shapes", "全国公共交通時刻表（peatus.ee の GTFS）のフェリー路線：元の 10 路線を往復で統合した 5 本（Virtsu–Kuivastu、Rohuküla–Heltermaa、Abruka–Roomassaare、Vilsandi–Papissaare、Munalaid–Manilaid）。線形は出典の路線形状"),
      l3("只有時刻表收錄的航線；Sõru–Triigi、Kihnu、Ruhnu、Prangli 等其他航線與跨國航線在「渡輪航線（OpenStreetMap）」層。本機連不上 peatus.ee，改取 Remix 的 GTFS 鏡像（2026-12-13 的檔）", "Only routes in the timetable; other routes (Sõru–Triigi, Kihnu, Ruhnu, Prangli) and international ones are in the Ferry routes (OpenStreetMap) layer. peatus.ee was unreachable from here, so the Remix GTFS mirror (file of 2026-12-13) was used", "時刻表にある路線のみ。Sõru–Triigi・Kihnu・Ruhnu・Prangli などその他の路線と国際路線は「フェリー航路（OpenStreetMap）」層。peatus.ee に接続できなかったため Remix の GTFS ミラー（2026-12-13 のファイル）を使用"),
      l3("來源頁沒有寫授權條款", "The source pages state no licence terms", "出典ページにライセンスの記載がない"),
    ],
    popupNotes: [],
    sourceOrg: "Transpordiamet — 公共運輸登記 GTFS（peatus.ee，Remix 鏡像）", sourceUrl: "https://eu-gtfs.remix.com/estonia_unified_gtfs.zip",
    license: UNSTATED, fetchedAt: AT, opacity: 0.9, dashLabel: null, loading: loading("渡輪時刻表航線", "ferry timetable routes", "フェリー時刻表路線"),
  },
  {
    key: "eeFerriesOsm", file: "ee_ferries_osm.pmtiles", sourceId: "ee-ferries-osm", srcMinzoom: 4, srcMaxzoom: 12, color: GREEN, count: 24,
    parts: [line("ee-ferries-osm-line", "routes", 4, propGetter("cross_border"), { lineWidth: { no: [2.4, 3.8], yes: [2.4, 3.8] }, dashed: true, lowZoomLine: { zoom: 6, width: 2, opacity: 1 } })],
    cats: [
      cat("domestic", ["no"], GREEN, l3("國內航線（示意）16", "Domestic route (schematic) 16", "国内航路（概略）16")),
      cat("cross", ["yes"], VIOLET, l3("通往境外的航線（整條保留）8", "Route to another country (kept whole) 8", "国外へ向かう航路（全線を残す）8")),
    ],
    title: { props: ["name"], fallback: l3("渡輪航線", "Ferry route", "フェリー航路") },
    fields: [
      { prop: "operator", label: l3("營運者", "Operator", "運営者") },
      { prop: "from", label: l3("起點", "From", "起点") },
      { prop: "to", label: l3("終點", "To", "終点") },
      { prop: "duration", label: l3("航程（來源原文）", "Duration (as in source)", "所要時間（原文）") },
      { prop: "vehicles", label: l3("可載車", "Carries vehicles", "車両可"), map: YES_NO },
      { prop: "cross_border", label: l3("通往境外", "Crosses the border", "国外へ"), map: YES_NO },
      { prop: "n_directions", label: l3("合併的方向數", "Directions merged", "統合した方向数"), kind: "num", digits: 0 },
      { prop: "osm_id", label: l3("OSM 編號", "OSM id", "OSM ID"), kind: "code" },
      ...OV_FIELDS,
    ],
    legendNotes: [
      l3("OpenStreetMap 的渡輪航線 24 條（有名稱或營運者者；冰上道路、公路編號關係、與時刻表層走同一水道的不收）；通往芬蘭、瑞典等的 8 條整條保留，國內 16 條多為時刻表層沒有的小島航線（Sõru–Triigi、Kihnu、Ruhnu、Naissaar、Aegna、Piirissaar 等）", "24 OpenStreetMap ferry routes (named or with an operator; ice roads, road-number relations and routes along the same waterway as the timetable layer are excluded); 8 routes to Finland, Sweden and others are kept whole, and the 16 domestic ones are mostly island routes missing from the timetable layer (Sõru–Triigi, Kihnu, Ruhnu, Naissaar, Aegna, Piirissaar…)", "OpenStreetMap のフェリー航路 24 本（名称または運営者があるもの。氷上道路・道路番号の関係・時刻表層と同じ水路のものは除外）。フィンランド・スウェーデンなど国外へ向かう 8 本は全線を残し、国内 16 本は時刻表層にない島の航路が中心（Sõru–Triigi、Kihnu、Ruhnu、Naissaar、Aegna、Piirissaar など）"),
      l3("OSM 志工標註，線形為示意、時刻與是否仍營運不保證；OSM 沒有畫成航線的渡輪不會出現；不可用於航行", "Volunteer-mapped in OSM: geometry is schematic, and timetables or whether a route still runs are not guaranteed; ferries not mapped as routes do not appear; not for navigation", "OSM のボランティアによる入力で、線形は概略、運航の有無や時刻は保証されない。OSM に航路として描かれていないフェリーは表示されない。航海には使えない"),
    ],
    popupNotes: [missing("operator", "營運者", "Operator", "運営者"), OUTSIDE, NEAREST],
    sourceOrg: OSM_ORG, sourceUrl: OSM_URL,
    license: ODBL_L, fetchedAt: AT, opacity: 0.85, dashLabel: null, loading: loading("渡輪航線（OSM）", "ferry routes (OSM)", "フェリー航路（OSM）"),
  },
];
