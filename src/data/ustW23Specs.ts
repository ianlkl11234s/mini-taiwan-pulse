/**
 * 美國屬地第 2–3 波（2026-12-24）規格驅動圖層：波多黎各、關島共用同一份產生器。
 * 由 `ustDataLayers.ts` 併入 `UST_DATA_SPECS`；本檔只 import 型別（避免循環相依）。
 * 資料、授權與限制見 taipei-gis-analytics `docs/topic-research/{puerto_rico,guam}_opendata/waves/w02、w03/`。
 * 子圖層 id 寫成字面值（gisClickRegistry 測試以字面比對）。
 * 分級面（社經、州長選舉、犯罪、風險、地勢等單一指標）另見 `ustMetricLayers.ts`。
 */
import type { L3, PhCat, PhCatGetter, PhField, PhNote, PhPart } from "./intlLayerShared";
import type { UstCc, UstLayerSpec } from "./ustDataLayers";
import type { UstDataKey } from "./ustDataKeys";

export const UST_W23_FETCHED_AT = "2026-12-24";

export interface UstW23Helpers {
  fields: readonly PhField[];
  nearest: PhNote;
  name: L3;
}

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const prop = (p: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", p], ""]], js: (o) => str(o[p]) });
const constant = (v: string): PhCatGetter => ({ expr: ["literal", v], js: () => v });
/** 數值分級：回傳 "c0"…"cN"；缺值 "na"。 */
const step = (p: string, breaks: readonly number[]): PhCatGetter => {
  const s: unknown[] = ["step", ["to-number", ["get", p], 0], "c0"];
  breaks.forEach((b, i) => s.push(b, `c${i + 1}`));
  return {
    expr: ["case", ["has", p], s, "na"],
    js: (o) => {
      const n = o[p] == null || o[p] === "" ? NaN : Number(o[p]);
      return Number.isFinite(n) ? `c${breaks.filter((b) => n >= b).length}` : "na";
    },
  };
};
const cat = (id: string, values: readonly string[], color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat =>
  ({ id, values, color, label: l3(zh, en, ja), ...extra });
const catMap = (cats: readonly PhCat[]) => Object.fromEntries(cats.flatMap((c) => c.values.map((v) => [v, c.label])));

const PD = l3("公有領域（美國聯邦政府著作）", "Public domain (U.S. federal government work)", "パブリックドメイン（米国連邦政府著作物）");
const UNSTATED = l3("授權未明示", "License not stated", "ライセンスは明示されていない");
const ODBL = l3("ODbL 1.0（© OpenStreetMap contributors；Overture 建物另含 CC BY 4.0 來源）", "ODbL 1.0 (© OpenStreetMap contributors; Overture buildings also include CC BY 4.0 sources)", "ODbL 1.0（© OpenStreetMap contributors。Overture 建物は CC BY 4.0 の出典も含む）");
const HIFLD_LIC = l3("CC BY 4.0（HIFLD 存檔 2025-08，SeerAI／source.coop 鏡像）", "CC BY 4.0 (HIFLD archive 2025-08, SeerAI / source.coop mirror)", "CC BY 4.0（HIFLD アーカイブ 2025-08、SeerAI／source.coop ミラー）");
const HIFLD_URL = "https://source.coop/seerai/hifld";
const GOVGUAM_ORG = l3("GovGuamGIS（關島政府 ArcGIS），授權未明示", "GovGuamGIS (Government of Guam ArcGIS), license not stated", "GovGuamGIS（グアム政府 ArcGIS）、ライセンス未明示");
const GOVGUAM_URL = "https://services2.arcgis.com/FPJlJZYRsD8OhCWA/ArcGIS/rest/services";
const HIFLD_STOPPED = l3("HIFLD 公開站已下架，使用 2025-08 的第三方存檔，之後不會更新", "HIFLD's public site was retired; a third-party 2025-08 archive is used and will not be updated", "HIFLD 公開サイトは終了。2025-08 の第三者アーカイブを使用し今後更新されない");

const SOURCE_MAP: Readonly<Record<string, L3>> = {
  osm: l3("OpenStreetMap（非官方）", "OpenStreetMap (unofficial)", "OpenStreetMap（非公式）"),
  hifld: l3("HIFLD 存檔", "HIFLD archive", "HIFLD アーカイブ"),
  usgs_structures: l3("USGS 全國建物設施資料", "USGS National Structures", "USGS National Structures"),
  govguamgis_ng911: l3("GovGuamGIS 911 地標", "GovGuamGIS 911 points of interest", "GovGuamGIS 911 地物"),
  govguamgis_dphss: l3("GovGuamGIS（公衛與社福部）", "GovGuamGIS (public health & social services)", "GovGuamGIS（公衆衛生・社会福祉局）"),
  hrsa: l3("HRSA 社區健康中心名冊", "HRSA health center list", "HRSA ヘルスセンター一覧"),
  hrsa_ryan_white: l3("HRSA 愛滋照護計畫名冊", "HRSA Ryan White list", "HRSA Ryan White 一覧"),
  OpenStreetMap: l3("OpenStreetMap", "OpenStreetMap", "OpenStreetMap"),
  "Google Open Buildings": l3("Google 影像模型判讀", "Google Open Buildings (imagery model)", "Google Open Buildings（画像モデル）"),
  "Microsoft ML Buildings": l3("Microsoft 影像模型判讀", "Microsoft ML Buildings (imagery model)", "Microsoft ML Buildings（画像モデル）"),
};
const SRC: PhField = { prop: "source", label: l3("資料來源", "Source", "出典"), map: SOURCE_MAP };

/** 子圖層 id（字面值）。 */
const IDS = {
  pr: {
    contours: "pr-contours-line", bGrid: "pr-building-density-fill", bFoot: "pr-buildings-fill", places: "pr-place-names-circle",
    urbanF: "pr-urban-areas-fill", urbanL: "pr-urban-areas-line", urbanP: "pr-urban-areas-circle", topoF: "pr-topo-index-fill", topoL: "pr-topo-index-line",
    sldu: "pr-legislative-sldu-fill", slduL: "pr-legislative-sldu-line", sldl: "pr-legislative-sldl-line", cd: "pr-legislative-cd-line",
    schools: "pr-schools-circle", campusF: "pr-campuses-fill", campusP: "pr-campuses-circle", childcare: "pr-childcare-circle",
    medical: "pr-medical-circle", care: "pr-care-facilities-circle", fire: "pr-fire-ems-circle", shelters: "pr-shelters-circle",
    police: "pr-police-circle", courts: "pr-courts-circle", sirens: "pr-tsunami-sirens-circle", zones: "pr-tsunami-zones-fill",
    uas: "pr-uas-fill", uasL: "pr-uas-line", roadMain: "pr-all-roads-main-line", roadLocal: "pr-all-roads-local-line", bridges: "pr-bridges-circle",
    facilities: "pr-road-facilities-circle", traffic: "pr-traffic-volume-circle", fatal: "pr-fatal-crashes-circle", quakes: "pr-earthquakes-circle",
    storms: "pr-storm-events-circle", tracks: "pr-hurricane-tracks-line", fireF: "pr-wildfire-fill", fireP: "pr-wildfire-circle",
    czm: "pr-marine-czm-line", mpaF: "pr-marine-protected-fill", mpaL: "pr-marine-protected-line", reefs: "pr-marine-reefs-circle",
  },
  gu: {
    contours: "gu-contours-line", bGrid: "gu-building-density-fill", bFoot: "gu-buildings-fill", places: "gu-place-names-circle",
    urbanF: "gu-urban-areas-fill", urbanL: "gu-urban-areas-line", urbanP: "gu-urban-areas-circle", topoF: "gu-topo-index-fill", topoL: "gu-topo-index-line",
    cd: "gu-legislative-cd-line",
    chamF: "gu-chamorro-land-trust-fill", chamP: "gu-chamorro-land-trust-circle", applications: "gu-land-use-applications-circle",
    schools: "gu-schools-circle", campusF: "gu-campuses-fill", campusP: "gu-campuses-circle",
    medical: "gu-medical-circle", care: "gu-care-facilities-circle", fire: "gu-fire-ems-circle",
    police: "gu-police-circle", courts: "gu-courts-circle", agencies: "gu-federal-agencies-circle",
    assembly: "gu-tsunami-assembly-circle",
    uas: "gu-uas-fill", uasL: "gu-uas-line", roadMain: "gu-all-roads-main-line", roadLocal: "gu-all-roads-local-line", bridges: "gu-bridges-line",
    facilities: "gu-road-facilities-circle", quakes: "gu-earthquakes-circle", liquefaction: "gu-liquefaction-fill", landslide: "gu-landslide-fill",
    fireF: "gu-wildfire-fill", fireP: "gu-wildfire-circle",
  },
} as const;

// ───────────── 欄位代碼的白話對照 ─────────────
const BUILDING_CATEGORY: Readonly<Record<string, L3>> = {
  house: l3("住宅（獨棟）", "House", "戸建住宅"), residential: l3("住宅", "Residential", "住宅"), apartments: l3("公寓", "Apartments", "アパート"),
  detached: l3("獨棟住宅", "Detached house", "戸建住宅"), terrace: l3("連棟住宅", "Terraced house", "長屋建て"), semidetached_house: l3("雙併住宅", "Semi-detached house", "二戸建住宅"),
  roof: l3("屋頂（棚架）", "Roof / canopy", "屋根（上屋）"), shed: l3("棚屋", "Shed", "小屋"), garage: l3("車庫", "Garage", "車庫"), garages: l3("車庫", "Garages", "車庫"),
  carport: l3("停車棚", "Carport", "カーポート"), service: l3("機房、附屬設施", "Service building", "付属設備棟"),
  commercial: l3("商業", "Commercial", "商業"), retail: l3("零售", "Retail", "小売"), supermarket: l3("超市", "Supermarket", "スーパー"), office: l3("辦公", "Office", "事務所"), hotel: l3("旅館", "Hotel", "ホテル"),
  industrial: l3("工業", "Industrial", "工業"), warehouse: l3("倉庫", "Warehouse", "倉庫"), manufacture: l3("工廠", "Factory", "工場"),
  school: l3("學校", "School", "学校"), university: l3("大學", "University", "大学"), college: l3("學院", "College", "カレッジ"), kindergarten: l3("幼兒園", "Kindergarten", "幼稚園"),
  hospital: l3("醫院", "Hospital", "病院"), church: l3("教堂", "Church", "教会"), chapel: l3("小教堂", "Chapel", "礼拝堂"), religious: l3("宗教建物", "Religious building", "宗教施設"),
  government: l3("政府建物", "Government building", "官公庁"), public: l3("公共建物", "Public building", "公共施設"), civic: l3("公共建物", "Civic building", "公共施設"),
  fire_station: l3("消防站", "Fire station", "消防署"), hangar: l3("機棚", "Hangar", "格納庫"), greenhouse: l3("溫室", "Greenhouse", "温室"), farm: l3("農舍", "Farm building", "農舎"),
  barn: l3("穀倉", "Barn", "納屋"), stable: l3("馬廄", "Stable", "厩舎"), sports_centre: l3("運動中心", "Sports centre", "スポーツセンター"), sports_hall: l3("體育館", "Sports hall", "体育館"),
  stadium: l3("體育場", "Stadium", "競技場"), grandstand: l3("看台", "Grandstand", "観客席"), parking: l3("停車建物", "Parking structure", "駐車場ビル"), storage_tank: l3("儲槽", "Storage tank", "貯槽"),
  bunker: l3("掩體", "Bunker", "掩体"), ruins: l3("廢墟", "Ruins", "廃墟"), construction: l3("興建中", "Under construction", "建設中"), static_caravan: l3("固定式拖車屋", "Static caravan", "定置型トレーラーハウス"),
  cabin: l3("小屋", "Cabin", "小屋"), dormitory: l3("宿舍", "Dormitory", "寮"), military: l3("軍用", "Military", "軍用"), toilets: l3("公廁", "Toilets", "公衆トイレ"), pavilion: l3("涼亭", "Pavilion", "あずまや"),
};
const PLACE_CATS: readonly PhCat[] = [
  cat("settlement", ["Populated Place", "Civil", "Census", "Military"], "#f59e0b", "聚落、行政與軍事地名", "Settlements, civil and military names", "集落・行政・軍事の地名"),
  cat("water", ["Stream", "Canal", "Lake", "Reservoir", "Channel", "Falls", "Spring", "Gut", "Swamp", "Bend"], "#38bdf8", "河流與水體", "Streams and water bodies", "河川・水域"),
  cat("land", ["Valley", "Summit", "Range", "Ridge", "Basin", "Flat", "Gap", "Cliff", "Plain", "Slope", "Woods", "Area"], "#a3e635", "地形", "Landforms", "地形"),
  cat("coast", ["Cape", "Island", "Bay", "Beach", "Bar", "Sea"], "#2dd4bf", "海岸與島嶼", "Coast and islands", "海岸・島"),
];
const PLACE_KIND: Readonly<Record<string, L3>> = {
  "Populated Place": l3("聚落", "Populated place", "集落"), Civil: l3("行政區", "Civil division", "行政区画"), Census: l3("普查指定地", "Census place", "国勢調査指定地"), Military: l3("軍事地點", "Military", "軍事施設"),
  Stream: l3("溪河", "Stream", "河川"), Canal: l3("水道", "Canal", "水路"), Lake: l3("湖", "Lake", "湖"), Reservoir: l3("水庫", "Reservoir", "貯水池"), Channel: l3("海峽、水道", "Channel", "水道"),
  Falls: l3("瀑布", "Falls", "滝"), Spring: l3("湧泉", "Spring", "泉"), Gut: l3("小水道", "Gut", "細流"), Swamp: l3("沼澤", "Swamp", "湿地"), Bend: l3("河灣", "Bend", "屈曲部"),
  Valley: l3("谷地", "Valley", "谷"), Summit: l3("山峰", "Summit", "山頂"), Range: l3("山脈", "Range", "山脈"), Ridge: l3("山脊", "Ridge", "尾根"), Basin: l3("盆地", "Basin", "盆地"),
  Flat: l3("平地", "Flat", "平地"), Gap: l3("山口", "Gap", "峠"), Cliff: l3("崖", "Cliff", "崖"), Plain: l3("平原", "Plain", "平野"), Slope: l3("坡地", "Slope", "斜面"), Woods: l3("林地", "Woods", "森林"), Area: l3("地區", "Area", "地区"),
  Cape: l3("岬角", "Cape", "岬"), Island: l3("島", "Island", "島"), Bay: l3("海灣", "Bay", "湾"), Beach: l3("海灘", "Beach", "浜"), Bar: l3("沙洲", "Bar", "砂州"), Sea: l3("海域", "Sea", "海域"),
};
const ZONE_CODE: Readonly<Record<string, L3>> = {
  R1: l3("R1 低密度住宅區", "R1 low-density residential", "R1 低密度住宅"), R2: l3("R2 中高密度住宅區", "R2 multiple-family residential", "R2 集合住宅"),
  A: l3("A 農業區", "A agricultural", "A 農業"), C: l3("C 商業區", "C commercial", "C 商業"), M1: l3("M1 輕工業區", "M1 light industrial", "M1 軽工業"), M2: l3("M2 重工業區", "M2 heavy industrial", "M2 重工業"),
  H: l3("H 旅館觀光區", "H hotel / resort", "H ホテル・リゾート"), LC: l3("LC 有限商業區", "LC limited commercial", "LC 制限商業"), "LC (Multiple Family Dwelling)": l3("LC 有限商業區（集合住宅）", "LC limited commercial (multi-family)", "LC 制限商業（集合住宅）"),
  "R1/C": l3("住宅／商業", "R1 / commercial", "住宅・商業"), "A/R1": l3("農業／住宅", "Agricultural / R1", "農業・住宅"), "M1/R2": l3("輕工業／集合住宅", "M1 / R2", "軽工業・集合住宅"),
  "Planned Unit Dvelopment  District": l3("整體開發區", "Planned unit development", "一体開発地区"),
};
const APPLICATION_TYPE: Readonly<Record<string, L3>> = {
  "Summary Zone Change": l3("簡易分區變更", "Summary zone change", "簡易ゾーン変更"), "Zone Change": l3("分區變更", "Zone change", "ゾーン変更"),
  "Conditional Use": l3("條件式使用", "Conditional use", "条件付き使用"), "Conditional Use TWHF": l3("條件式使用（勞工臨時宿舍）", "Conditional use (temporary workforce housing)", "条件付き使用（労働者仮設住宅）"),
  "Conditional Use TWHF PL 36-2": l3("條件式使用（勞工臨時宿舍，公法 36-2）", "Conditional use (workforce housing, PL 36-2)", "条件付き使用（労働者住宅、PL 36-2）"),
  "Conditional Use TWHF Renewal": l3("條件式使用展延（勞工臨時宿舍）", "Conditional use renewal (workforce housing)", "条件付き使用の更新（労働者住宅）"),
  "Minor Setback Variance": l3("輕微退縮變通", "Minor setback variance", "軽微なセットバック特例"), "Zone Variance - Height": l3("高度限制變通", "Height variance", "高さ制限の特例"),
  "Zone Variance - Setback": l3("退縮限制變通", "Setback variance", "セットバックの特例"), "Zone Variance - Use": l3("用途限制變通", "Use variance", "用途の特例"),
  "Tentative Subdivision": l3("土地分割初審", "Tentative subdivision", "宅地分割の仮審査"), "Tentative Development Plan": l3("開發計畫初審", "Tentative development plan", "開発計画の仮審査"),
  "Masterplan Amendment": l3("總體計畫修正", "Master plan amendment", "マスタープラン変更"), "Subdivision Variance": l3("土地分割變通", "Subdivision variance", "宅地分割の特例"),
};
/** 自由文字欄（含拼字錯誤）依關鍵字歸類。 */
function recommendation(v: string, locale: string): string {
  const t = (x: L3) => (locale === "en" ? x.en : locale === "ja" ? x.ja : x.zh);
  if (/no pos/i.test(v)) return t(l3("未表示意見", "No position", "意見なし"));
  if (/disapprov/i.test(v)) return t(l3("建議不予核准", "Recommends disapproval", "不承認を勧告"));
  if (/condition/i.test(v)) return t(l3("建議附條件核准", "Recommends approval with conditions", "条件付き承認を勧告"));
  if (/approv/i.test(v)) return t(l3("建議核准", "Recommends approval", "承認を勧告"));
  return t(l3("其他（見原始公告）", "Other (see source notice)", "その他（原文参照）"));
}
function determination(v: string, locale: string): string {
  const t = (x: L3) => (locale === "en" ? x.en : locale === "ja" ? x.ja : x.zh);
  if (/pending/i.test(v)) return t(l3("審議中", "Pending", "審議中"));
  if (/not provided|^none$/i.test(v)) return t(l3("來源未提供", "Not provided", "記載なし"));
  if (/governor/i.test(v)) return t(l3("總督核准", "Approved by the Governor", "知事が承認"));
  if (/condition/i.test(v)) return t(l3("附條件核准", "Approved with conditions", "条件付きで承認"));
  if (/disapprov|denied/i.test(v)) return t(l3("不予核准", "Disapproved", "不承認"));
  if (/approv/i.test(v)) return t(l3("核准", "Approved", "承認"));
  return t(l3("已出具決定文號（見原始公告）", "Decision document issued (see source)", "決定文書あり（原文参照）"));
}

const ROAD_LOCAL: readonly PhCat[] = [
  cat("local", ["local"], "#94a3b8", "一般巷道（放大後顯示）", "Local streets (zoom in)", "一般道路（拡大時）"),
  cat("ramp", ["ramp"], "#fb923c", "匝道", "Ramps", "ランプ"),
  cat("private", ["private"], "#c084fc", "私人道路", "Private roads", "私道"),
  cat("trail", ["4wd_trail"], "#a16207", "四輪傳動小徑", "4WD trails", "四駆用の道"),
  cat("minor_other", ["census_internal", "parking_lot", "walkway", "alley", "service", "bike_path", "stairway"], "#64748b", "步道、停車場通道、便道等", "Walkways, parking aisles, service roads etc.", "歩道・駐車場内通路・側道など"),
];
const ROAD_CATS_PR: readonly PhCat[] = [
  cat("primary", ["primary"], "#ef4444", "高速與一級道路", "Primary roads", "一級道路"),
  cat("secondary", ["secondary"], "#facc15", "主要道路（二級）", "Secondary roads", "二級道路"),
  ...ROAD_LOCAL,
];
const ROAD_W: Record<string, readonly [number, number]> = {
  primary: [2, 3.6], secondary: [1.3, 2.6], local: [0.5, 1.4], ramp: [0.9, 1.8], private: [0.4, 1], "4wd_trail": [0.4, 1],
  census_internal: [0.4, 0.9], parking_lot: [0.3, 0.8], walkway: [0.3, 0.8], alley: [0.4, 0.9], service: [0.4, 0.9], bike_path: [0.4, 0.9], stairway: [0.3, 0.8],
};

export function w23SpecsFor(cc: UstCc, h: UstW23Helpers): UstLayerSpec[] {
  const pr = cc === "pr";
  const I = IDS[cc];
  const P = IDS.pr;
  const G = IDS.gu;
  const A = h.fields;
  const N = h.nearest;
  const K = (s: string) => `${cc}${s}` as UstDataKey;
  const Z = pr ? 6 : 7;
  const n = <T>(a: T, b: T): T => (pr ? a : b);
  const loading = (zh: string, en: string, ja: string) => l3(`${h.name.zh}${zh}載入中`, `Loading ${h.name.en} ${en}`, `${h.name.ja}の${ja}を読み込み中`);
  const file = (name: string) => `${cc}_${name}.pmtiles`;
  const src = (name: string) => `${cc}-${name.replace(/_/g, "-")}`;
  const extraFile = (name: string, minzoom = Z, maxzoom = 14, org?: L3 | string) => ({ file: file(name), sourceId: src(name), srcMinzoom: minzoom, srcMaxzoom: maxzoom, ...(org ? { sourceOrg: org } : {}) });
  const base = (name: string, keySuffix: string) => ({ key: K(keySuffix), file: file(name), sourceId: src(name), srcMinzoom: Z, srcMaxzoom: 14, fetchedAt: UST_W23_FETCHED_AT });
  const point = (id: string, sourceLayer: string, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom: Z, cat: c, ...extra });
  const line = (id: string, sourceLayer: string, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom: Z, cat: c, ...extra });
  const fill = (id: string, sourceLayer: string, c: PhCatGetter, fillOpacity: number, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom: Z, cat: c, fillOpacity, ...extra });
  const notes = [N];

  // ── 底圖 ──
  const contourCats = [
    cat("index", ["index"], "#d6a35c", "計曲線（較粗）", "Index contour (thicker)", "計曲線（太線）"),
    cat("minor", ["minor"], "#a08968", "首曲線", "Intermediate contour", "主曲線"),
  ];
  const urbanCats = [cat("urban", ["2020 Census Urban Area"], "#c084fc", "2020 普查都市區", "2020 Census urban area", "2020 年国勢調査の都市地域", { radius: 4 })];
  const topoCats = pr ? [
    cat("s10", ["1:10,000"], "#f59e0b", "1:10,000", "1:10,000", "1:10,000"),
    cat("s20", ["1:20,000", "1:25,000"], "#38bdf8", "1:20,000–1:25,000", "1:20,000–1:25,000", "1:20,000–1:25,000"),
    cat("s30", ["1:30,000"], "#a3e635", "1:30,000", "1:30,000", "1:30,000"),
  ] : [cat("s24", ["1:24,000"], "#38bdf8", "1:24,000", "1:24,000", "1:24,000")];
  // ── 建物 ──
  const gridCats = [
    cat("g0", ["c0"], "#4b5a75", "格內 <10 棟", "<10 buildings per cell", "セル内 10 棟未満", { parts: [I.bGrid] }),
    cat("g1", ["c1"], "#5b7fb0", "10–49 棟", "10–49 buildings", "10–49 棟", { parts: [I.bGrid] }),
    cat("g2", ["c2"], "#e0a24b", "50–149 棟", "50–149 buildings", "50–149 棟", { parts: [I.bGrid] }),
    cat("g3", ["c3"], "#f4e285", "≥150 棟", "≥150 buildings", "150 棟以上", { parts: [I.bGrid] }),
    cat("foot", ["footprint"], "#9fb4d8", "建物輪廓（放大到街區才顯示）", "Building footprints (block-level zoom)", "建物の外形（街区レベルで表示）", { parts: [I.bFoot] }),
  ];

  const specs: UstLayerSpec[] = [
    {
      ...base("contours", "Contours"), color: "#d6a35c", count: n(9643, 413),
      parts: [line(I.contours, "contours", prop("category"), { lineWidth: { index: [1, 1.8], minor: [0.5, 1] }, lowZoomLine: { zoom: 8, width: 0.4, opacity: 0.5 } })],
      cats: contourCats,
      title: { props: [], fallback: l3("等高線", "Contour line", "等高線") },
      fields: [{ prop: "elev_m", label: l3("高程", "Elevation", "標高"), kind: "num", unit: "m" }, ...A],
      legendNotes: [l3("由高程模型推算的估計等高線，不是官方測繪成果；省略 0 m 與很短的線段", "Estimated contours derived from an elevation model, not an official survey; 0 m and very short segments omitted", "標高モデルから推定した等高線で公式測量ではない。0 m と短い線分は省略")],
      popupNotes: notes, sourceOrg: "USGS 3D Elevation Program", sourceUrl: "https://www.usgs.gov/3d-elevation-program", license: PD,
      loading: loading("等高線", "contours", "等高線"),
    },
    {
      ...base("building_density", "Buildings"), color: "#e0a24b", count: n(28532, 1057), opacity: 0.8,
      parts: [
        fill(I.bGrid, "grid", step("buildings", [10, 50, 150]), 0.8, { maxzoom: 12 }),
        fill(I.bFoot, "buildings", constant("footprint"), 0.75, { minzoom: 12 }),
      ],
      partFiles: { [I.bFoot]: extraFile("buildings", 12, 14) },
      cats: gridCats,
      title: { props: [], fallback: l3("建物", "Buildings", "建物") },
      fields: [
        { prop: "buildings", label: l3("格內建物數", "Buildings in cell", "セル内の建物数"), kind: "num", unit: l3("棟", "", "棟") },
        { prop: "roof_ratio", label: l3("屋頂面積占比", "Roof area share", "屋根面積の割合"), format: (v) => `${(Number(v) * 100).toFixed(1)}%` },
        { prop: "category", label: l3("建物類型", "Building type", "建物種別"), format: (v, locale) => { const m = BUILDING_CATEGORY[v]; return m ? (locale === "en" ? m.en : locale === "ja" ? m.ja : m.zh) : locale === "en" ? "Other" : locale === "ja" ? "その他" : "其他"; } },
        { prop: "height_m", label: l3("高度", "Height", "高さ"), kind: "num", unit: "m", digits: 1 },
        SRC, ...A,
      ],
      legendNotes: [
        l3("拉遠看密度格網；建物輪廓要放大到街區才顯示", "Density grid when zoomed out; footprints appear at block level", "縮小時は密度グリッド、建物の外形は街区レベルで表示"),
        l3("沒有格子代表資料來源在該格沒有建物，不代表確實沒有房子；部分輪廓由影像模型判讀，高度多缺值", "An empty cell means the sources have no building there, not that none exists; some footprints are model-derived and heights are mostly missing", "セルがないのは出典に建物がないだけで実在しないとは限らない。一部は画像モデル推定で高さは多くが欠損"),
      ],
      popupNotes: notes, sourceOrg: "Overture Maps Foundation（OSM、Google、Microsoft）", sourceUrl: "https://docs.overturemaps.org/", license: ODBL,
      loading: loading("建物", "buildings", "建物"),
    },
    {
      ...base("place_names", "PlaceNames"), color: "#f59e0b", count: n(5823, 928),
      parts: [point(I.places, "place_names", prop("category"), { small: true })],
      cats: PLACE_CATS,
      title: { props: ["name"], fallback: l3("地名", "Place name", "地名") },
      fields: [{ prop: "category", label: l3("類型", "Type", "種別"), map: PLACE_KIND }, { prop: "gnis_id", label: l3("GNIS 編號", "GNIS ID", "GNIS 番号"), kind: "code" }, ...A],
      legendNotes: [l3("美國地名資訊系統的官方地名點位", "Official name points from the U.S. Geographic Names Information System", "米国地名情報システム（GNIS）の公式地名")],
      popupNotes: [N], sourceOrg: "USGS Geographic Names Information System", sourceUrl: "https://www.usgs.gov/tools/geographic-names-information-system", license: PD,
      loading: loading("地名", "place names", "地名"),
    },
    {
      ...base("urban_areas", "UrbanAreas"), color: "#c084fc", count: n(26, 2),
      parts: [
        fill(I.urbanF, "urban_areas", prop("category"), 0.35),
        line(I.urbanL, "urban_areas", prop("category")),
        point(I.urbanP, "urban_areas_points", prop("category"), { maxzoom: 9 }),
      ],
      cats: urbanCats,
      title: { props: ["name"], fallback: l3("都市區", "Urban area", "都市地域") },
      fields: [{ prop: "land_km2", label: l3("陸地面積", "Land area", "陸地面積"), kind: "area" }, { prop: "uace", label: l3("普查都市區代碼", "Census UACE code", "UACE コード"), kind: "code" }, ...A],
      legendNotes: [l3("2020 普查劃定的都市區範圍，不是行政界", "Urban areas delineated by the 2020 Census; not administrative boundaries", "2020 年国勢調査で画定した都市地域（行政界ではない）")],
      popupNotes: [], sourceOrg: "U.S. Census Bureau TIGERweb", sourceUrl: "https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Urban/MapServer/8", license: PD,
      loading: loading("都市區範圍", "urban areas", "都市地域"),
    },
    {
      ...base("historical_topo_index", "TopoIndex"), color: "#38bdf8", count: n(354, 9),
      parts: [fill(I.topoF, "topo_quads", prop("category"), 0.06), line(I.topoL, "topo_quads", prop("category"))],
      cats: topoCats,
      title: { props: ["name"], fallback: l3("歷史地形圖幅", "Historical topo sheet", "旧版地形図の図郭") },
      fields: [
        { prop: "category", label: l3("比例尺", "Scale", "縮尺") }, { prop: "editions", label: l3("版次數", "Editions", "版数"), kind: "num" },
        { prop: "year_min", label: l3("最早年份", "Earliest year", "最古の年"), kind: "year" }, { prop: "year_max", label: l3("最晚年份", "Latest year", "最新の年"), kind: "year" },
        { prop: "latest_pdf", label: l3("掃描圖", "Scan", "スキャン図"), kind: "link" }, ...A,
      ],
      legendNotes: [l3("只是圖幅外框索引，不含掃描影像；點圖框可開官方掃描檔", "Sheet outlines only, no imagery; click a frame to open the official scan", "図郭の索引のみで画像は含まない。クリックで公式スキャンを開ける")],
      popupNotes: [], sourceOrg: "USGS Historical Topographic Map Collection", sourceUrl: "https://ngmdb.usgs.gov/topoview/", license: PD,
      loading: loading("歷史地形圖索引", "topo map index", "旧版地形図索引"),
    },
    {
      ...base("legislative_districts", "LegislativeDistricts"), color: "#f472b6", count: n(49, 1),
      parts: pr ? [
        fill(P.sldu, "sldu", constant("sldu"), 0.14),
        line(P.slduL, "sldu", constant("sldu"), { lineWidth: { sldu: [2, 3] } }),
        line(P.sldl, "sldl", constant("sldl"), { lineWidth: { sldl: [1, 1.8] } }),
        line(P.cd, "cd120", constant("cd"), { lineWidth: { cd: [2, 3] } }),
      ] : [line(G.cd, "cd120", constant("cd"), { lineWidth: { cd: [2, 3] } })],
      cats: [
        ...(pr ? [
          cat("sldu", ["sldu"], "#f472b6", "參議院選區（8）", "Senate districts (8)", "上院選挙区（8）"),
          cat("sldl", ["sldl"], "#38bdf8", "眾議院選區（40）", "House districts (40)", "下院選挙区（40）"),
        ] : []),
        cat("cd", ["cd"], "#facc15", "聯邦眾議院代表選區（全島單一席）", "U.S. House delegate district (at large)", "連邦下院代表の選挙区（全域 1 区）"),
      ],
      defaultCats: pr ? ["sldu"] : ["cd"],
      title: { props: ["name"], fallback: l3("選區", "Electoral district", "選挙区") },
      fields: [{ prop: "category", label: l3("類型", "Type", "種別"), map: {
        "參議院選區": l3("參議院選區", "Senate district", "上院選挙区"), "眾議院選區": l3("眾議院選區", "House district", "下院選挙区"),
        "聯邦眾議院代表選區（全區單一席）": l3("聯邦眾議院代表（全島單一席）", "U.S. House delegate (at large)", "連邦下院代表（全域 1 区）"),
      } }, { prop: "district", label: l3("選區編號", "District number", "区番号"), kind: "code" }],
      legendNotes: [pr
        ? l3("預設只畫參議院選區，眾議院與聯邦代表選區可在面板勾選；選區面含部分海域", "Senate districts by default; enable House and delegate districts in the panel. Polygons include some water", "初期表示は上院のみ。下院と連邦代表はパネルで選択。区域は一部の海域を含む")
        : l3("關島議會全島不分區，沒有次級選區；圖上只有聯邦代表選區", "Guam's legislature is elected at large; only the federal delegate district is shown", "グアム議会は全島 1 区のため、連邦代表の選挙区のみ表示")],
      popupNotes: [], sourceOrg: "U.S. Census Bureau TIGER/Line 2026", sourceUrl: "https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.html", license: PD,
      loading: loading("議會選區", "legislative districts", "選挙区"),
    },
  ];

  // ── 學校 ──
  const schoolCats = [
    cat("public_k12", ["public_k12"], "#f59e0b", "公立中小學", "Public K-12 school", "公立の小中高"),
    cat("college", ["college"], "#c084fc", "大專院校", "College / university", "大学・短大", { radius: 4.5 }),
    cat("campus", ["college_campus"], "#38bdf8", "大專校地", "College campus", "大学のキャンパス"),
    ...(pr ? [cat("childcare", ["child_care_center"], "#4ade80", "托育中心", "Child care center", "保育施設")] : []),
  ];
  specs.push({
    ...base("schools", "Schools"), color: "#f59e0b", count: n(994 + 93 + 131, 48 + 3),
    parts: [
      point(I.schools, "schools", prop("category")),
      fill(I.campusF, "campuses", prop("category"), 0.45, { lowZoomHalo: { maxzoom: 12 } }),
      point(I.campusP, "campuses_points", prop("category"), { maxzoom: 12, small: true }),
      ...(pr ? [point(P.childcare, "childcare", prop("category"), { small: true })] : []),
    ],
    partFiles: {
      [I.campusF]: extraFile("campuses", Z, 14, "HIFLD"), [I.campusP]: extraFile("campuses", Z, 14, "HIFLD"),
      ...(pr ? { [P.childcare]: extraFile("childcare_centers", Z, 14, "HIFLD") } : {}),
    },
    cats: schoolCats,
    title: { props: ["name"], fallback: l3("學校", "School", "学校") },
    fields: [
      { prop: "category", label: l3("類型", "Type", "種別"), map: catMap(schoolCats) },
      { prop: "level", label: l3("學制", "Level", "学校段階"), map: { Elementary: l3("小學", "Elementary", "小学校"), Middle: l3("中學", "Middle", "中学校"), High: l3("高中", "High", "高校"), Secondary: l3("中等學校", "Secondary", "中等学校"), Ungraded: l3("不分年級", "Ungraded", "学年区分なし"), Other: l3("其他", "Other", "その他") } },
      { prop: "enrolment", label: l3("學生數", "Enrolment", "児童生徒数"), kind: "num", showMissing: true }, { prop: "city", label: l3("城鎮", "City", "町") }, ...A,
    ],
    legendNotes: [
      l3("公立中小學與大專為 2024-25 學年官方名冊；私立中小學未收（來源檔沒有資料，不代表沒有私校）", "Public schools and colleges from 2024-25 federal lists; private K-12 not included (absent from the source file, not absent in reality)", "公立校と大学は 2024-25 年度の連邦名簿。私立の小中高は未収録（出典に無いだけ）"),
      pr ? l3("大專校地與托育中心為 HIFLD 2025-08 存檔；托育中心已剔除家庭式托育，不是完整名冊", "Campuses and child care from the HIFLD 2025-08 archive; home-based child care removed, not a complete list", "キャンパスと保育施設は HIFLD 2025-08 アーカイブ。家庭型保育は除外し完全な名簿ではない")
        : l3("大專校地為 HIFLD 2025-08 存檔", "Campuses from the HIFLD 2025-08 archive", "キャンパスは HIFLD 2025-08 アーカイブ"),
    ],
    popupNotes: [N], sourceOrg: "NCES EDGE 2024-25、IPEDS HD2024；HIFLD 2025-08", sourceUrl: "https://nces.ed.gov/programs/edge/",
    license: l3("逐列：NCES 公有領域／HIFLD 存檔 CC BY 4.0", "Per record: NCES public domain / HIFLD archive CC BY 4.0", "レコード別：NCES パブリックドメイン／HIFLD CC BY 4.0"),
    sourceNotes: [HIFLD_STOPPED], loading: loading("學校", "schools", "学校"),
  });

  // ── 醫療、照護、消防、避難、警政司法、聯邦機關 ──
  const medicalCats = [
    cat("hospital", ["hospital"], "#ef4444", "醫院", "Hospital", "病院", { radius: 4.5 }),
    cat("health_center", ["health_center"], "#38bdf8", "社區健康中心", "Community health center", "地域保健センター"),
    cat("hiv", ["ryan_white_hiv_provider"], "#c084fc", "愛滋照護單位", "HIV care provider", "HIV ケア機関"),
  ];
  specs.push({
    ...base("facilities", "Medical"), sourceId: `${cc}-medical`, color: "#ef4444", count: n(234, 8),
    parts: [point(I.medical, "medical", prop("category"))], cats: medicalCats,
    title: { props: ["name"], fallback: l3("醫療設施", "Medical facility", "医療施設") },
    fields: [{ prop: "category", label: l3("類型", "Type", "種別"), map: catMap(medicalCats) }, { prop: "operator", label: l3("營運單位", "Operator", "運営者") }, { prop: "city", label: l3("城鎮", "City", "町") }, SRC, ...A],
    legendNotes: [l3("不含一般診所與藥局，軍方醫療設施可能未收；沒有點不代表沒有設施", "Private clinics and pharmacies excluded; military facilities may be missing. No point does not mean no facility", "一般診療所と薬局は含まず、軍の施設は欠ける可能性。点がなくても施設がないとは限らない")],
    popupNotes: [N], sourceOrg: "USGS National Structures；HRSA", sourceUrl: "https://data.hrsa.gov/", license: PD, loading: loading("醫療設施", "medical facilities", "医療施設"),
  });
  const careCats = pr ? [
    cat("social", ["social_facility"], "#2dd4bf", "照護與安置據點", "Social care facility", "福祉・介護施設"),
    cat("nursing", ["nursing_or_assisted_living"], "#f59e0b", "護理之家、輔助生活", "Nursing / assisted living", "介護・生活支援施設", { radius: 4.5 }),
  ] : [cat("office", ["public_health_social_office"], "#2dd4bf", "公衛與社福辦公據點", "Public health / social services office", "保健・福祉の事務所")];
  specs.push({
    ...base("care_facilities", "CareFacilities"), color: "#2dd4bf", count: n(64, 8),
    parts: [point(I.care, "care", prop("category"))], cats: careCats,
    title: { props: ["name"], fallback: l3("照護機構（名稱未提供）", "Care facility (name not provided)", "福祉施設（名称なし）") },
    fields: [
      { prop: "category", label: l3("類型", "Type", "種別"), map: catMap(careCats) },
      { prop: "subtype", label: l3("細分類", "Subtype", "細分類"), map: { nursing_home: l3("護理之家", "Nursing home", "介護施設"), hospice: l3("安寧療護", "Hospice", "ホスピス"), ambulatory_care: l3("日間照護", "Ambulatory care", "通所ケア"), assisted_living: l3("輔助生活住宅", "Assisted living", "生活支援住宅") } },
      { prop: "beds", label: l3("床位", "Beds", "病床数"), kind: "num" }, { prop: "city", label: l3("城鎮", "City", "町") }, SRC, ...A,
    ],
    legendNotes: [pr
      ? l3("不是完整社福名冊：只留照護與安置類，庇護所、兒少安置與 6 床以下不上點位；多數來自 OpenStreetMap", "Not a complete directory: care and residential facilities only (shelters, child placement and ≤6-bed homes omitted); mostly from OpenStreetMap", "完全な名簿ではない。介護・入所系のみ（シェルター・児童養護・6 床以下は除外）。多くは OpenStreetMap")
      : l3("關島只有公衛與社福辦公據點 8 處（GovGuamGIS，授權未明示），不是照護機構名冊", "Guam has only 8 public health / social service offices (GovGuamGIS, license not stated), not a care facility directory", "グアムは保健・福祉の事務所 8 か所のみ（GovGuamGIS、ライセンス未明示）で施設名簿ではない")],
    popupNotes: [N], sourceOrg: pr ? "HIFLD；© OpenStreetMap contributors" : "HIFLD；GovGuamGIS", sourceUrl: pr ? HIFLD_URL : GOVGUAM_URL,
    license: pr ? l3("逐列：HIFLD 存檔 CC BY 4.0／OSM ODbL 1.0", "Per record: HIFLD CC BY 4.0 / OSM ODbL 1.0", "レコード別：HIFLD CC BY 4.0／OSM ODbL 1.0") : l3("逐列：HIFLD 存檔 CC BY 4.0／GovGuamGIS 授權未明示", "Per record: HIFLD CC BY 4.0 / GovGuamGIS license not stated", "レコード別：HIFLD CC BY 4.0／GovGuamGIS ライセンス未明示"),
    sourceNotes: [HIFLD_STOPPED], loading: loading("照護機構", "care facilities", "福祉施設"),
  });
  const fireCats = [cat("fire", ["fire_ems"], "#ef4444", "消防與緊急救護站", "Fire / EMS station", "消防・救急拠点")];
  specs.push({
    ...base("fire_ems", "FireEms"), color: "#ef4444", count: n(98, 23),
    parts: [point(I.fire, "fire_ems", prop("category"))], cats: fireCats,
    title: { props: ["name"], fallback: l3("消防救護站", "Fire / EMS station", "消防署") },
    fields: [{ prop: "city", label: l3("城鎮", "City", "町") }, SRC, ...A],
    legendNotes: [l3("站點位置不代表轄區或服務範圍", "Station locations do not indicate jurisdiction or coverage", "拠点の位置は管轄や到達範囲を示さない")],
    popupNotes: [N], sourceOrg: pr ? "USGS National Structures" : "USGS National Structures；GovGuamGIS", sourceUrl: "https://www.usgs.gov/national-map-data-download", license: pr ? PD : l3("USGS 公有領域；GovGuamGIS 授權未明示", "USGS public domain; GovGuamGIS license not stated", "USGS はパブリックドメイン、GovGuamGIS はライセンス未明示"),
    loading: loading("消防救護站", "fire stations", "消防署"),
  });
  if (pr) {
    const shelterCats = [
      cat("both", ["BOTH"], "#4ade80", "撤離與災後皆可用", "Evacuation and post-impact", "避難・被災後の両方"),
      cat("evac", ["EVAC"], "#38bdf8", "撤離避難用", "Evacuation shelter", "事前避難用"),
      cat("post", ["POST"], "#f59e0b", "災後收容用", "Post-impact shelter", "被災後の収容用"),
      cat("unmarked", ["未標用途"], "#94a3b8", "未標用途", "Use not stated", "用途の記載なし"),
    ];
    specs.push({
      ...base("shelters", "Shelters"), color: "#4ade80", count: 1336,
      parts: [point(P.shelters, "shelters", prop("category"), { small: true })], cats: shelterCats,
      title: { props: ["name"], fallback: l3("避難收容場所", "Shelter", "避難所") },
      fields: [{ prop: "category", label: l3("用途", "Use", "用途"), map: catMap(shelterCats) }, { prop: "capacity", label: l3("容納人數", "Capacity", "収容人数"), kind: "num", unit: l3("人", "people", "人"), showMissing: true }, ...A],
      legendNotes: [l3("這是備用場所名冊，不是目前開設中的收容所；實際開設以官方公告為準", "A roster of potential shelters, not shelters currently open; follow official announcements", "候補施設の名簿で、現在開設中の避難所ではない。開設状況は公式発表を確認")],
      popupNotes: [{ text: l3("名冊資料，不代表目前開設", "Roster entry; not necessarily open", "名簿上の施設で開設中とは限らない") }, N],
      sourceOrg: "FEMA／American Red Cross National Shelter System（HIFLD 存檔）", sourceUrl: HIFLD_URL, license: HIFLD_LIC, sourceNotes: [HIFLD_STOPPED],
      loading: loading("避難收容場所", "shelters", "避難所"),
    });
  }
  const justiceCats = [
    cat("police", ["police"], "#38bdf8", "警察據點", "Police station", "警察署"),
    cat("courthouse", ["courthouse"], "#facc15", "法院", "Courthouse", "裁判所", { radius: 4.5 }),
    cat("correctional", ["correctional"], "#a78bfa", "矯正機構", "Correctional facility", "矯正施設", { radius: 4.5 }),
  ];
  specs.push({
    ...base("police_stations", "PoliceJustice"), color: "#38bdf8", count: n(193 + 73, 15 + 5),
    parts: [point(I.police, "police", prop("category")), point(I.courts, "justice", prop("category"))],
    partFiles: { [I.courts]: extraFile("courts_corrections") }, cats: justiceCats,
    title: { props: ["name"], fallback: l3("警政司法據點", "Police / justice facility", "警察・司法施設") },
    fields: [{ prop: "category", label: l3("類型", "Type", "種別"), map: catMap(justiceCats) }, { prop: "city", label: l3("城鎮", "City", "町") }, SRC, ...A],
    legendNotes: [l3("只含公開的地方警察、法院與矯正機構點位，不代表轄區", "Publicly listed police, court and correctional sites only; no jurisdictions", "公開されている警察・裁判所・矯正施設の位置のみで管轄は示さない")],
    popupNotes: [N], sourceOrg: pr ? "USGS National Structures；HIFLD" : "USGS National Structures；GovGuamGIS", sourceUrl: "https://www.usgs.gov/national-map-data-download",
    license: pr ? l3("USGS 公有領域；HIFLD 存檔部分 CC BY 4.0", "USGS public domain; HIFLD part CC BY 4.0", "USGS はパブリックドメイン、HIFLD 分は CC BY 4.0") : l3("USGS 公有領域；GovGuamGIS 授權未明示", "USGS public domain; GovGuamGIS license not stated", "USGS はパブリックドメイン、GovGuamGIS はライセンス未明示"),
    loading: loading("警政司法據點", "police and courts", "警察・司法施設"),
  });
  if (!pr) {
    const agencyCats = [cat("agency", ["federal_agency"], "#facc15", "聯邦機關", "Federal agency", "連邦機関", { radius: 4.5 })];
    specs.push({
      ...base("federal_agencies", "FederalAgencies"), color: "#facc15", count: 8,
      parts: [point(G.agencies, "agencies", prop("category"))], cats: agencyCats,
      title: { props: ["name"], fallback: l3("聯邦機關", "Federal agency", "連邦機関") },
      fields: [...A],
      legendNotes: [l3("只有關島 911 地圖上標出的 8 處，不是海關、移民、海巡的完整名冊", "Only the 8 points on Guam's 911 map; not a complete list of customs, immigration or Coast Guard offices", "911 地図上の 8 か所のみで、税関・移民・沿岸警備隊の完全な一覧ではない")],
      popupNotes: [N], sourceOrg: GOVGUAM_ORG, sourceUrl: GOVGUAM_URL, license: UNSTATED, loading: loading("聯邦機關", "federal agencies", "連邦機関"),
    });
  }

  // ── 海嘯 ──
  const sirenOrg = pr ? "Puerto Rico Seismic Network (UPRM)" : "GovGuamGIS Tsunami Evacuation Map";
  const tsunamiCats = pr ? [
    cat("siren", ["siren"], "#facc15", "海嘯警報器（不代表運作中）", "Tsunami siren (not necessarily working)", "津波サイレン（作動中とは限らない）", { radius: 4 }),
    cat("inundation", ["inundation_2012"], "#38bdf8", "淹水模擬範圍（2012 年版）", "Modelled inundation (2012 version)", "浸水想定区域（2012 年版）"),
    cat("evac", ["evacuation_zone"], "#f97316", "疏散區", "Evacuation zone", "避難対象区域"),
  ] : [
    cat("assembly", ["assembly_point"], "#4ade80", "海嘯避難集合點", "Tsunami assembly point", "津波の集合場所", { radius: 4.5 }),
  ];
  specs.push({
    ...base("tsunami_warning", "TsunamiWarning"), color: pr ? "#f97316" : "#4ade80", count: n(100 + 3316, 22), opacity: 0.8,
    ...(pr ? { file: file("tsunami_zones"), sourceId: src("tsunami_zones") } : {}),
    parts: pr ? [
      fill(P.zones, "zones", prop("category"), 0.45),
      point(P.sirens, "sirens", prop("category")),
    ] : [
      // 關島疏散區面（l6_evacuation_zone）的內環在轉檔時變成另一塊面，畫出來會蓋滿全島；資料修好前不畫
      point(G.assembly, "l1_assembly_point", constant("assembly_point")),
    ],
    ...(pr ? { partFiles: { [P.sirens]: extraFile("tsunami_warning") } } : {}),
    cats: tsunamiCats,
    title: { props: ["name"], fallback: pr ? l3("海嘯疏散與警報", "Tsunami warning / zone", "津波の警報・区域") : l3("海嘯避難集合點", "Tsunami assembly point", "津波の集合場所") },
    fields: [{ prop: "category", label: l3("類型", "Type", "種別"), map: catMap(tsunamiCats) }, ...A],
    legendNotes: pr ? [
      l3("淹水區是 2012 年版的情境模擬，可能不是最新版；區外不代表安全", "Inundation areas are a 2012 scenario model and may be outdated; outside does not mean safe", "浸水想定は 2012 年版のシナリオで最新でない可能性。区域外が安全とは限らない"),
      l3("警報器只表示設置位置，不代表目前可運作或聲音傳得到", "Sirens show installation sites only, not whether they work or how far they are heard", "サイレンは設置位置のみで、作動状況や可聴範囲は示さない"),
    ] : [l3("規劃用的疏散資訊；實際避難以官方即時指示為準。疏散區範圍資料有誤，暫不顯示；拉遠時部分集合點會省略", "Planning information; follow official instructions in a real event. Evacuation zones are hidden because the source geometry is faulty; some points are omitted when zoomed out", "計画用の情報。実際の避難は公式の指示に従う。避難区域は形状の誤りのため非表示。縮小時は一部の地点を省略")],
    popupNotes: [], sourceOrg: sirenOrg, sourceUrl: pr ? "https://redsismica.uprm.edu/english/tsunami/tsunamireadygisdata.php" : GOVGUAM_URL, license: UNSTATED,
    loading: loading("海嘯資料", "tsunami data", "津波データ"),
  });

  // ── 交通 ──
  const uasCats = [
    cat("z", ["c0"], "#ef4444", "上限 0 呎（需另行申請）", "Ceiling 0 ft (manual approval)", "上限 0 ft（個別承認）"),
    cat("low", ["c1"], "#f97316", "50–150 呎", "50–150 ft", "50–150 ft"),
    cat("mid", ["c2"], "#facc15", "200–300 呎", "200–300 ft", "200–300 ft"),
    cat("high", ["c3"], "#4ade80", "400 呎", "400 ft", "400 ft"),
  ];
  specs.push({
    ...base("uas_facility_map", "UasFacilityMap"), color: "#facc15", count: n(1763, 549), opacity: 0.7,
    parts: [fill(I.uas, "cells", step("ceiling_ft", [1, 200, 400]), 0.5), line(I.uasL, "cells", step("ceiling_ft", [1, 200, 400]), { minzoom: 11 })],
    cats: uasCats,
    title: { props: ["airport"], fallback: l3("無人機飛行高度上限格網", "Drone altitude ceiling cell", "ドローン高度上限セル") },
    fields: [
      { prop: "ceiling_ft", label: l3("可快速核准高度上限", "Pre-approved ceiling", "自動承認の高度上限"), kind: "num", unit: l3("呎", "ft", "ft") },
      { prop: "airport_icao", label: l3("機場 ICAO", "Airport ICAO", "空港 ICAO"), kind: "code" },
      { prop: "laanc", label: l3("線上即時授權（LAANC）", "LAANC available", "LAANC 対応"), map: { "1": l3("可", "Yes", "対応"), "0": l3("不可", "No", "非対応") } },
      { prop: "effective", label: l3("圖資生效日（月/日/年）", "Effective date (M/D/Y)", "有効日（月/日/年）"), kind: "code" }, ...A,
    ],
    legendNotes: [l3("沒有格子不代表可以任意飛行；格網只涵蓋機場周邊管制空域，飛行前仍須查官方最新公告", "No cell does not mean you may fly freely; the grid covers controlled airspace near airports only. Check current official notices", "セルがなくても自由に飛べるわけではない。空港周辺の管制空域のみで、飛行前に公式情報を確認")],
    popupNotes: [], sourceOrg: "FAA UAS Data Delivery Service", sourceUrl: "https://udds-faa.opendata.arcgis.com/", license: PD, loading: loading("無人機空域", "drone airspace", "ドローン空域"),
  });
  const roadCats = pr ? ROAD_CATS_PR : ROAD_CATS_PR.slice(1);
  specs.push({
    ...base("all_roads", "AllRoads"), color: "#94a3b8", count: n(164553, 10412),
    parts: [
      line(I.roadLocal, "local", prop("category"), { minzoom: 10, lineWidth: ROAD_W }),
      line(I.roadMain, "main", prop("category"), { lineWidth: ROAD_W }),
    ],
    cats: roadCats,
    title: { props: ["name"], fallback: l3("道路（未命名）", "Road (unnamed)", "道路（名称なし）") },
    fields: [{ prop: "category", label: l3("類型", "Type", "種別"), map: catMap(roadCats) }, ...A],
    legendNotes: [l3("主要道路隨時顯示；一般巷道與其他通道要放大到鄉鎮範圍才顯示。普查製圖用路網，不含單行道與車道數", "Main roads always shown; local streets and other ways appear when zoomed to town level. Census mapping network without one-way or lane attributes", "主要道路は常時、一般道路などは町域まで拡大すると表示。国勢調査の地図用道路網で一方通行や車線数はない")],
    popupNotes: [N], sourceOrg: "U.S. Census Bureau TIGER/Line 2026", sourceUrl: "https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.html", license: PD,
    loading: loading("全部道路", "all roads", "全道路"),
  });
  if (pr) {
    const bridgeCats = [
      cat("good", ["good"], "#4ade80", "良好", "Good", "良好"),
      cat("fair", ["fair"], "#facc15", "尚可", "Fair", "普通"),
      cat("poor", ["poor"], "#ef4444", "不良", "Poor", "不良"),
    ];
    specs.push({
      ...base("bridges", "Bridges"), color: "#facc15", count: 2433,
      parts: [point(P.bridges, "bridges", prop("category"))], cats: bridgeCats, otherColor: "#94a3b8", otherLabel: l3("未評等", "Not rated", "評価なし"),
      title: { props: ["name", "carries"], fallback: l3("橋梁", "Bridge", "橋") },
      fields: [
        { prop: "category", label: l3("檢查評等", "Inspection rating", "点検評価"), map: catMap(bridgeCats) },
        { prop: "worst_condition_code", label: l3("最差構件分數（0–9）", "Worst component score (0–9)", "最低部材点（0–9）"), kind: "code" },
        { prop: "carries", label: l3("承載道路", "Carries", "通る道路") }, { prop: "year_built", label: l3("建造年份", "Year built", "架設年"), kind: "year" },
        { prop: "length_m", label: l3("橋長", "Length", "橋長"), kind: "num", unit: "m", digits: 1 }, { prop: "daily_traffic", label: l3("日交通量", "Daily traffic", "日交通量"), kind: "num", unit: l3("輛／日", "veh/day", "台／日") }, ...A,
      ],
      legendNotes: [l3("評等是定期檢查的結果，不是即時狀態；只收長 6 公尺以上的公路橋", "Ratings come from periodic inspections, not real-time status; highway bridges 6 m or longer only", "評価は定期点検の結果で現在の状態ではない。長さ 6 m 以上の道路橋のみ")],
      popupNotes: [N], sourceOrg: "FHWA National Bridge Inventory（NTAD）", sourceUrl: "https://geodata.bts.gov/", license: PD, loading: loading("橋梁", "bridges", "橋"),
    });
  } else {
    const bridgeCats = [cat("bridge", ["bridge"], "#facc15", "橋梁路段（群眾圖資）", "Bridge segment (crowd-sourced)", "橋の区間（市民地図）")];
    specs.push({
      ...base("bridges", "Bridges"), color: "#facc15", count: 120,
      parts: [line(G.bridges, "bridges", prop("category"), { lineWidth: { bridge: [3, 5] } })], cats: bridgeCats,
      title: { props: ["name"], fallback: l3("橋梁（未命名）", "Bridge (unnamed)", "橋（名称なし）") },
      fields: [...A],
      legendNotes: [l3("OpenStreetMap 衍生的橋梁路段，不是官方橋梁清冊、沒有狀況評等；同一座橋可能分成多段", "Bridge segments derived from OpenStreetMap; not an official inventory and no condition ratings. One bridge may be split", "OpenStreetMap 由来の橋区間。公式台帳でなく健全度もない。1 橋が複数に分かれる場合がある")],
      popupNotes: [], sourceOrg: "Overture Maps Foundation（OSM 衍生）", sourceUrl: "https://docs.overturemaps.org/", license: ODBL, loading: loading("橋梁", "bridges", "橋"),
    });
  }
  const facilityCats = [
    cat("parking", ["parking"], "#38bdf8", "停車場", "Parking", "駐車場"),
    cat("crossing", ["crossing"], "#f472b6", "行人穿越處", "Pedestrian crossing", "横断歩道"),
    cat("signals", ["traffic_signals"], "#facc15", "交通號誌", "Traffic signals", "信号機"),
    cat("rest", ["rest_area"], "#4ade80", "休息區", "Rest area", "休憩所"),
    cat("toll", ["toll_booth"], "#f97316", "收費站", "Toll booth", "料金所"),
  ];
  specs.push({
    ...base("road_facilities", "RoadFacilities"), color: "#38bdf8", count: n(11617, 682), ...(pr ? { heat: { intensity: 0.5 } } : {}),
    parts: [point(I.facilities, "facilities", prop("category"), { small: true })], cats: facilityCats,
    title: { props: ["name"], fallback: l3("道路設施", "Road facility", "道路施設") },
    fields: [{ prop: "category", label: l3("類型", "Type", "種別"), map: catMap(facilityCats) }, ...A],
    legendNotes: [l3("群眾圖資，涵蓋不完整；停車場以代表點表示，私人用地已剔除", "Crowd-sourced and incomplete; car parks shown as points, private ones removed", "市民地図で網羅性は不完全。駐車場は代表点で、私有は除外")],
    popupNotes: [N], sourceOrg: pr ? "© OpenStreetMap contributors" : "Overture Maps Foundation（OSM 衍生）", sourceUrl: pr ? "https://download.geofabrik.de/north-america/us/puerto-rico.html" : "https://docs.overturemaps.org/", license: ODBL,
    loading: loading("道路設施", "road facilities", "道路施設"),
  });
  if (pr) {
    const aadt = step("aadt", [1000, 3000, 7000, 15000]);
    const trafficCats = [
      cat("a0", ["c0"], "#4b6cb7", "<1,000 輛／日", "<1,000 veh/day", "1,000 台未満／日", { radius: 2.8 }),
      cat("a1", ["c1"], "#38bdf8", "1,000–3,000", "1,000–3,000", "1,000–3,000", { radius: 3.4 }),
      cat("a2", ["c2"], "#facc15", "3,000–7,000", "3,000–7,000", "3,000–7,000", { radius: 4.2 }),
      cat("a3", ["c3"], "#f97316", "7,000–15,000", "7,000–15,000", "7,000–15,000", { radius: 5 }),
      cat("a4", ["c4"], "#ef4444", "≥15,000", "≥15,000", "15,000 以上", { radius: 6 }),
    ];
    specs.push({
      ...base("traffic_volume", "TrafficVolume"), color: "#facc15", count: 3354,
      parts: [point(P.traffic, "stations", aadt)], cats: trafficCats,
      title: { props: ["station"], fallback: l3("交通量調查點", "Traffic count station", "交通量調査地点") },
      fields: [{ prop: "aadt", label: l3("年平均日交通量", "AADT", "年平均日交通量"), kind: "num", unit: l3("輛／日", "veh/day", "台／日"), showMissing: true }, { prop: "year", label: l3("資料年份", "Year", "年"), kind: "year" }, ...A],
      legendNotes: [l3("年平均推估值，不是即時流量；各站年份不同（2019–2022），比較時要看年份", "Annual average estimates, not live traffic; years differ by station (2019–2022)", "年平均の推計値でリアルタイムではない。地点により年が異なる（2019–2022）")],
      popupNotes: [N], sourceOrg: "DTOP（經 Instituto de Estadísticas de Puerto Rico）", sourceUrl: "https://datos.estadisticas.pr/", license: l3("公有領域（來源標示 Other (Public Domain)）", "Public domain (listed as Other (Public Domain))", "パブリックドメイン（出典表記 Other (Public Domain)）"),
      loading: loading("交通量", "traffic volume", "交通量"),
    });
    const fatalCats = [
      cat("ped", ["c1"], "#f97316", "有行人涉入", "Pedestrian involved", "歩行者が関係"),
      cat("noped", ["c0"], "#ef4444", "無行人涉入", "No pedestrian", "歩行者なし"),
    ];
    specs.push({
      ...base("fatal_crashes", "FatalCrashes"), color: "#ef4444", count: 297,
      parts: [point(P.fatal, "crashes", step("pedestrians", [1]))], cats: fatalCats,
      title: { props: [], fallback: l3("死亡事故（2023）", "Fatal crash (2023)", "死亡事故（2023）") },
      fields: [
        { prop: "year", label: l3("年", "Year", "年"), kind: "year" }, { prop: "month", label: l3("月", "Month", "月"), kind: "code" },
        { prop: "fatalities", label: l3("死亡人數", "Fatalities", "死者数"), kind: "num" }, { prop: "pedestrians", label: l3("涉入行人", "Pedestrians", "歩行者"), kind: "num" }, { prop: "vehicles", label: l3("涉入車輛", "Vehicles", "車両数"), kind: "num" },
        { prop: "road_type", label: l3("道路等級", "Road class", "道路区分"), map: {
          Interstate: l3("州際公路級", "Interstate", "インターステート"), "Other Principal Arterial": l3("其他主要幹道", "Other principal arterial", "その他の主要幹線"), "Minor Arterial": l3("次要幹道", "Minor arterial", "補助幹線"),
          "Major Collector": l3("主要集散道路", "Major collector", "主要集散道路"), "Minor Collector": l3("次要集散道路", "Minor collector", "補助集散道路"), Local: l3("一般道路", "Local road", "一般道路"),
        } }, ...A,
      ],
      legendNotes: [l3("只含 2023 年有人死亡的事故，不是全部交通事故", "Only 2023 crashes with fatalities, not all crashes", "2023 年の死亡事故のみで、全事故ではない")],
      popupNotes: [N], sourceOrg: "NHTSA FARS（NTAD）", sourceUrl: "https://geodata.bts.gov/", license: PD, loading: loading("死亡事故", "fatal crashes", "死亡事故"),
    });
  }

  // ── 災害 ──
  const depthCats = [
    cat("shallow", ["c0"], "#f97316", "深度 <30 公里", "Depth <30 km", "深さ 30 km 未満"),
    cat("mid", ["c1"], "#facc15", "30–70 公里", "30–70 km", "30–70 km"),
    cat("deep", ["c2"], "#38bdf8", "≥70 公里", "≥70 km", "70 km 以上"),
  ];
  specs.push({
    ...base("earthquakes", "Earthquakes"), color: "#f97316", count: n(15630, 3889), ...(pr ? { heat: { intensity: 0.45 } } : {}),
    parts: [point(I.quakes, "quakes", step("depth_km", [30, 70]), { size: { prop: "mag", title: l3("規模", "Magnitude", "マグニチュード"), bands: [{ min: 0, radius: 2.5, label: "<4" }, { min: 4, radius: 4, label: "4–5" }, { min: 5, radius: 7, label: "5–6" }, { min: 6, radius: 10, label: "≥6" }] } })],
    cats: depthCats,
    sizeLegend: [{ prop: "mag", title: l3("規模", "Magnitude", "マグニチュード"), bands: [{ min: 0, radius: 2.5, label: "<4" }, { min: 4, radius: 4, label: "4–5" }, { min: 5, radius: 7, label: "5–6" }, { min: 6, radius: 10, label: "≥6" }] }],
    title: { props: ["place"], fallback: l3("地震", "Earthquake", "地震") },
    fields: [{ prop: "mag", label: l3("規模", "Magnitude", "マグニチュード"), kind: "num", digits: 1 }, { prop: "depth_km", label: l3("深度", "Depth", "深さ"), kind: "num", unit: "km", digits: 1 }, { prop: "date", label: l3("發生日期", "Date", "発生日"), kind: "code" }],
    legendNotes: [l3("歷史地震事件，不是即時資訊；早年紀錄不完整，不能直接比較各年代次數；範圍含周邊海域", "Historical events, not real time; early records are incomplete, so counts across decades are not comparable. Includes surrounding waters", "過去の地震でリアルタイムではない。古い記録は不完全で年代間の件数比較はできない。周辺海域を含む")],
    popupNotes: [], sourceOrg: "USGS Earthquake Hazards Program", sourceUrl: "https://earthquake.usgs.gov/", license: PD, loading: loading("地震紀錄", "earthquakes", "地震記録"),
  });
  if (pr) {
    const stormCats = [
      cat("flash", ["Flash Flood"], "#ef4444", "暴洪", "Flash flood", "鉄砲水"),
      cat("flood", ["Flood"], "#38bdf8", "淹水", "Flood", "洪水"),
      cat("rain", ["Heavy Rain"], "#60a5fa", "豪雨", "Heavy rain", "大雨"),
      cat("debris", ["Debris Flow"], "#a16207", "土石流", "Debris flow", "土石流"),
      cat("wind", ["Thunderstorm Wind"], "#facc15", "雷雨強風", "Thunderstorm wind", "雷雨の強風"),
      cat("other", ["Hail", "Lightning", "Funnel Cloud", "Tornado"], "#c084fc", "冰雹、雷擊、漏斗雲、龍捲風", "Hail, lightning, funnel cloud, tornado", "雹・落雷・漏斗雲・竜巻"),
    ];
    specs.push({
      ...base("storm_events", "StormEvents"), color: "#38bdf8", count: 3788,
      parts: [point(P.storms, "events", prop("category"), { small: true })], cats: stormCats,
      title: { props: ["zone"], fallback: l3("氣象災害事件", "Storm event", "気象災害") },
      fields: [
        { prop: "category", label: l3("事件類型", "Event type", "事象の種類"), map: catMap(stormCats) },
        { prop: "begin", label: l3("開始時間", "Began", "開始"), format: (v) => { const m = /^(\d{2})-([A-Z]{3})-(\d{2}) (\d{2}:\d{2})/.exec(v); const mm = m ? "JANFEBMARAPRMAYJUNJULAUGSEPOCTNOVDEC".indexOf(m[2]!) / 3 + 1 : 0; return m && mm >= 1 ? `20${m[3]}-${String(mm).padStart(2, "0")}-${m[1]} ${m[4]}` : v; } },
        { prop: "deaths_direct", label: l3("直接死亡", "Direct deaths", "直接死者"), kind: "num" },
        { prop: "property_damage", label: l3("財產損失估計", "Property damage estimate", "物的被害の推計"), format: (v) => { const m = /^([\d.]+)([KMB])?$/i.exec(v); if (!m) return v; const k = { K: 1e3, M: 1e6, B: 1e9 }[(m[2] ?? "").toUpperCase() as "K" | "M" | "B"] ?? 1; return `US$${(Number(m[1]) * k).toLocaleString("en-US")}`; } },
        ...A,
      ],
      legendNotes: [l3("2006–2026 年有座標的事件；熱帶氣旋、高溫等以預報區記錄的事件沒有座標，未上圖", "Events with coordinates, 2006–2026; zone-based events (tropical cyclones, heat etc.) have no coordinates and are not shown", "2006–2026 年の座標ありの事象。熱帯低気圧や高温など予報区単位の事象は未表示")],
      popupNotes: [N], sourceOrg: "NOAA NCEI Storm Events Database", sourceUrl: "https://www.ncei.noaa.gov/pub/data/swdi/stormevents/csvfiles/", license: PD, loading: loading("氣象災害", "storm events", "気象災害"),
    });
    const trackCats = [
      cat("major", ["major"], "#ef4444", "強烈颶風（3 級以上）", "Major hurricane (Cat 3+)", "強いハリケーン（カテゴリ 3 以上）"),
      cat("hurricane", ["hurricane"], "#f97316", "颶風", "Hurricane", "ハリケーン"),
      cat("storm", ["tropical_storm"], "#facc15", "熱帶風暴", "Tropical storm", "熱帯暴風雨"),
      cat("depression", ["depression"], "#38bdf8", "熱帶低壓", "Tropical depression", "熱帯低圧部"),
    ];
    specs.push({
      ...base("hurricane_tracks", "HurricaneTracks"), color: "#f97316", count: 140, srcMaxzoom: 9,
      parts: [line(P.tracks, "tracks", prop("category"), { lineWidth: { major: [2.2, 3], hurricane: [1.6, 2.4], tropical_storm: [1, 1.6], depression: [0.7, 1.2] } })], cats: trackCats,
      title: { props: ["name", "storm_id"], fallback: l3("颶風路徑", "Hurricane track", "ハリケーン経路") },
      fields: [
        { prop: "category", label: l3("最大強度", "Peak intensity", "最大強度"), map: catMap(trackCats) }, { prop: "year", label: l3("年份", "Year", "年"), kind: "year" },
        { prop: "peak_wind_kt", label: l3("生涯最大風速", "Lifetime peak wind", "最大風速（全期間）"), kind: "num", unit: "kt" }, { prop: "max_wind_near_kt", label: l3("通過附近時最大風速", "Peak wind nearby", "接近時の最大風速"), kind: "num", unit: "kt" },
        { prop: "storm_id", label: l3("系統編號", "Storm ID", "番号"), kind: "code" },
      ],
      legendNotes: [l3("只收穿過本島周邊約 1 度範圍的系統；路徑是每 6 小時定位點的連線（估計）", "Only systems passing within about 1 degree of the island; tracks connect 6-hourly fixes (approximate)", "島の周囲約 1 度を通った系のみ。経路は 6 時間ごとの位置を結んだ推定")],
      popupNotes: [], sourceOrg: "NOAA NHC HURDAT2", sourceUrl: "https://www.nhc.noaa.gov/data/hurdat/", license: PD, loading: loading("颶風路徑", "hurricane tracks", "ハリケーン経路"),
    });
  }
  const fireAreaCats = [
    cat("human", ["Human"], "#f97316", "人為起火", "Human-caused", "人為"),
    cat("unknown", ["Undetermined"], "#ef4444", "起火原因未定", "Cause undetermined", "原因未確定"),
  ];
  specs.push({
    ...base("wildfire_perimeters", "WildfirePerimeters"), color: "#ef4444", count: n(43, 92), otherColor: "#ef4444", otherLabel: l3("其他原因、未填", "Other / not stated", "その他・未記載"),
    parts: [fill(I.fireF, "perimeters", prop("cause"), 0.55, { lowZoomHalo: { maxzoom: 12 } }), point(I.fireP, "points", prop("cause"), { maxzoom: 11, small: true })],
    cats: fireAreaCats,
    title: { props: ["name"], fallback: l3("野火周界", "Wildfire perimeter", "山火事の範囲") },
    fields: [{ prop: "date", label: l3("日期", "Date", "日付"), kind: "code" }, { prop: "acres", label: l3("面積", "Area", "面積"), kind: "num", unit: l3("英畝", "acres", "エーカー"), digits: 1 }, { prop: "cause", label: l3("起火原因", "Cause", "原因"), map: catMap(fireAreaCats) }, ...A],
    legendNotes: [l3("只含近年有上傳周界的事件，歷史不完整；拉遠時以代表點顯示", "Only recent fires with uploaded perimeters; history is incomplete. Points shown when zoomed out", "周界が登録された近年の事例のみで履歴は不完全。縮小時は代表点")],
    popupNotes: [], sourceOrg: "NIFC WFIGS", sourceUrl: "https://data-nifc.opendata.arcgis.com/", license: l3("NIFC 責任聲明（聯邦機關代管，無使用限制）", "NIFC disclaimer (federally hosted, no use restriction)", "NIFC 免責事項（利用制限なし）"),
    loading: loading("野火周界", "wildfire perimeters", "山火事の範囲"),
  });

  // ── 僅波多黎各：海洋保護 ──
  if (pr) {
    const mpaCats = [
      cat("no_take", ["Commercial and Recreational Fishing Prohibited"], "#ef4444", "禁止商業與休閒漁撈", "Commercial and recreational fishing prohibited", "商業・遊漁とも禁止", { parts: [P.mpaF, P.mpaL] }),
      cat("com_ban", ["Commercial Fishing Prohibited"], "#f97316", "禁止商業漁撈", "Commercial fishing prohibited", "商業漁業を禁止", { parts: [P.mpaF, P.mpaL] }),
      cat("limited", ["Commercial Fishing Restricted", "Commercial and Recreational Fishing Restricted"], "#facc15", "限制漁撈", "Fishing restricted", "漁業を制限", { parts: [P.mpaF, P.mpaL] }),
      cat("open", ["No Site Restrictions"], "#38bdf8", "無場域漁撈限制", "No site restrictions", "区域の制限なし", { parts: [P.mpaF, P.mpaL] }),
      cat("unknown", ["Restrictions Unknown"], "#94a3b8", "限制不明", "Restrictions unknown", "制限不明", { parts: [P.mpaF, P.mpaL] }),
      cat("czm", ["coastal_zone_management"], "#2dd4bf", "海岸管理區範圍", "Coastal zone management area", "沿岸域管理区域", { parts: [P.czm] }),
      cat("reef", ["artificial_reef"], "#c084fc", "人工魚礁", "Artificial reef", "人工魚礁", { parts: [P.reefs], radius: 4.5 }),
    ];
    specs.push({
      ...base("marine_protected", "MarineProtected"), color: "#38bdf8", count: 51,
      parts: [
        fill(P.mpaF, "mpa", prop("fishing_restriction"), 0.3),
        line(P.mpaL, "mpa", prop("fishing_restriction")),
        line(P.czm, "czm", constant("coastal_zone_management"), { dashed: true }),
        point(P.reefs, "reefs", constant("artificial_reef")),
      ],
      cats: mpaCats, dashLabel: null,
      title: { props: ["name"], fallback: l3("海洋保護區", "Marine protected area", "海洋保護区") },
      fields: [
        { prop: "fishing_restriction", label: l3("漁撈限制", "Fishing restriction", "漁業の制限"), map: catMap(mpaCats) },
        { prop: "category", label: l3("保護類型", "Protection level", "保護区分"), map: {
          "No Take": l3("禁取區", "No take", "採取禁止"), "Uniform Multiple Use": l3("一致多目標利用", "Uniform multiple use", "一律多目的利用"), "Zoned w/No Take Areas": l3("分區管理（含禁取區）", "Zoned with no-take areas", "区分管理（採取禁止区あり）"),
          "Zoned Multiple Use": l3("分區多目標利用", "Zoned multiple use", "区分多目的利用"), "No Access": l3("禁止進入", "No access", "立入禁止"), artificial_reef: l3("人工魚礁", "Artificial reef", "人工魚礁"), coastal_zone_management: l3("海岸管理區", "Coastal zone", "沿岸域"),
        } },
        { prop: "government_level", label: l3("管理層級", "Government level", "管理主体"), map: { Territorial: l3("屬地政府", "Territorial", "準州政府"), Federal: l3("聯邦", "Federal", "連邦"), Partnership: l3("共管", "Partnership", "共同管理") } },
        { prop: "established_year", label: l3("設立年份", "Established", "指定年"), kind: "year" },
        { prop: "composition", label: l3("魚礁材料", "Reef material", "礁の材料"), map: { "Cement, sand and gravel": l3("水泥、砂、礫石", "Cement, sand and gravel", "セメント・砂・砂利") } },
        { prop: "depth_ft", label: l3("水深", "Depth", "水深"), kind: "num", unit: l3("呎", "ft", "ft") },
      ],
      legendNotes: [l3("保護區彼此重疊，面積不可加總；不等於全面禁漁，要看漁撈限制。魚礁位置不可供航行使用", "Areas overlap and should not be summed; not all are no-take, see the fishing restriction. Reef positions are not for navigation", "区域は重複するため面積は合算不可。全面禁漁とは限らない。礁の位置は航行に使用不可")],
      popupNotes: [], sourceOrg: "NOAA（MPA Inventory 2023、Artificial Reefs、CZM）", sourceUrl: "https://marineprotectedareas.noaa.gov/dataanalysis/mpainventory/", license: PD,
      loading: loading("海洋保護區", "marine protected areas", "海洋保護区"),
    });
  }

  // ── 僅關島：土地、災害潛勢 ──
  if (!pr) {
    const chamCats = [cat("trust", ["chamorro_land_trust"], "#a3e635", "Chamorro 土地信託範圍", "Chamorro Land Trust land", "チャモロ土地信託の範囲", { radius: 3 })];
    specs.push({
      ...base("chamorro_land_trust", "ChamorroLandTrust"), color: "#a3e635", count: 1029, opacity: 0.8,
      parts: [fill(G.chamF, "cltc", constant("chamorro_land_trust"), 0.55), point(G.chamP, "cltc_points", constant("chamorro_land_trust"), { maxzoom: 11, small: true })],
      cats: chamCats,
      title: { props: [], fallback: l3("Chamorro 土地信託土地", "Chamorro Land Trust land", "チャモロ土地信託の土地") },
      fields: [...A],
      legendNotes: [l3("只有範圍與村名，沒有地號或承租人等權利人資料；是信託土地範圍，不是原住民聚落分布", "Outlines and village names only; no parcel or lessee data. Shows trust land, not where Chamorro people live", "範囲と村名のみで地番や借地人の情報はない。信託地の範囲で居住分布ではない")],
      popupNotes: [], sourceOrg: GOVGUAM_ORG, sourceUrl: GOVGUAM_URL, license: UNSTATED, loading: loading("土地信託範圍", "land trust", "土地信託"),
    });
    const appCats = [
      cat("zone", ["Zone Change"], "#f59e0b", "分區變更", "Zone change", "ゾーン変更"),
      cat("variance", ["Variance"], "#38bdf8", "限制變通", "Variance", "特例許可"),
      cat("conditional", ["Conditional Use"], "#c084fc", "條件式使用", "Conditional use", "条件付き使用"),
      cat("subdivision", ["Subdivision"], "#4ade80", "土地分割", "Subdivision", "宅地分割"),
      cat("plan", ["Hotel Tentative Development Plan", "Masterplan"], "#f472b6", "開發計畫、總體計畫", "Development / master plan", "開発・基本計画"),
    ];
    specs.push({
      ...base("land_use_applications", "LandUseApplications"), color: "#f59e0b", count: 131,
      parts: [point(G.applications, "applications", prop("category"))], cats: appCats,
      title: { props: [], fallback: l3("土地使用申請案", "Land use application", "土地利用の申請") },
      fields: [
        { prop: "application_type", label: l3("申請類型", "Application type", "申請の種類"), map: APPLICATION_TYPE },
        { prop: "date_submitted", label: l3("送件日期", "Submitted", "提出日"), kind: "code" },
        { prop: "current_zone", label: l3("現行分區", "Current zone", "現行区分"), map: ZONE_CODE }, { prop: "proposed_zone", label: l3("申請分區", "Proposed zone", "申請区分"), map: ZONE_CODE },
        { prop: "bsp_position", label: l3("統計與計畫局意見", "BSP position", "統計計画局の意見"), format: recommendation },
        { prop: "gluc_determination", label: l3("土地使用委員會決定", "Land Use Commission decision", "土地利用委員会の決定"), format: determination },
        ...A,
      ],
      legendNotes: [l3("這是開發審查的申請案位置，不是建案或在售房屋；不含申請人與地號", "Locations of land-use review applications, not construction projects or homes for sale; no applicant or parcel data", "開発審査の申請位置で、建設事業や分譲ではない。申請者・地番は含まない")],
      popupNotes: [{ text: l3("審查申請案，不代表已核准或會興建", "An application; not necessarily approved or built", "申請案件であり承認・建設を意味しない") }, N],
      sourceOrg: "Guam Bureau of Statistics and Plans（GovGuamGIS），授權未明示", sourceUrl: GOVGUAM_URL, license: UNSTATED, loading: loading("土地使用申請", "land use applications", "土地利用申請"),
    });
    const hazard = (kind: "liquefaction" | "landslide") => {
      const liq = kind === "liquefaction";
      const cats = [
        cat("veryhigh", ["Very High"], "#ef4444", "很高", "Very high", "非常に高い"),
        cat("high", ["High"], "#f59e0b", "高", "High", "高い"),
      ];
      specs.push({
        ...base(kind, liq ? "Liquefaction" : "Landslide"), color: "#f59e0b", count: 2, opacity: 0.65,
        parts: [fill(liq ? G.liquefaction : G.landslide, kind, prop("risk"), 0.7)], cats,
        title: { props: [], fallback: liq ? l3("土壤液化潛勢", "Liquefaction susceptibility", "液状化の可能性") : l3("坡地崩塌潛勢", "Landslide susceptibility", "斜面崩壊の可能性") },
        fields: [{ prop: "risk", label: l3("潛勢分級", "Rating", "区分"), map: catMap(cats) }, ...A],
        legendNotes: [liq
          ? l3("減災計畫的模型判定，只有兩個分級面；沒畫到的地方不代表沒有液化風險", "Model rating from the hazard mitigation plan (two classes); unmapped areas are not risk free", "減災計画のモデル判定で 2 区分のみ。未表示の場所が安全とは限らない")
          : l3("減災計畫的規劃用模型分級，不是實際崩塌紀錄", "Planning model from the hazard mitigation plan, not records of actual slides", "減災計画の計画用モデルで、実際の崩壊記録ではない")],
        popupNotes: [], sourceOrg: "GovGuamGIS State Hazard Mitigation Plan", sourceUrl: GOVGUAM_URL, license: UNSTATED,
        loading: liq ? loading("液化潛勢", "liquefaction", "液状化") : loading("崩塌潛勢", "landslide", "斜面崩壊"),
      });
    };
    hazard("liquefaction");
    hazard("landslide");
  }
  return specs;
}
