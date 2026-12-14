/**
 * 南韓補洞（2026-12-15）：_secondary_source_gaps 中有座標或圖形、網站沒有同內容層的 12 層。
 * 不含 React（params.ts 只能 import 這支）；沿用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`），做法同日本補洞 jpFillSpecs.ts。
 * 資料、處理、授權原句見 taipei-gis-analytics `pipelines/base_map/kr/build_fill.py` 與各 `_manifest.json`。
 * 類別色取共用類別色盤與既有延伸色；與同國既有層（漁場青綠、領海線天藍、遺產琥珀紫天藍）錯開。
 */
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { categoryMultiSelect, opacitySlider, scaleSlider } from "../../data/layerParamsSpec";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhPart } from "../../data/intlLayerShared";
import type { KrFillKey } from "./keys";

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const propGetter = (prop: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", prop], ""]], js: (p) => str(p[prop]) });
const constGetter = (v: string): PhCatGetter => ({ expr: ["literal", v], js: () => v });
const cat = (id: string, color: string, label: L3, extra: Partial<PhCat> = {}): PhCat => ({ id, values: [id], color, label, ...extra });
const point = (id: string, sourceLayer: string, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom: 4, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom: 4, cat: c, ...extra });
const line = (id: string, sourceLayer: string, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom: 4, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`南韓${zh}載入中`, `Loading South Korea ${en}`, `韓国の${ja}を読み込み中`);
const cats = (m: Readonly<Record<string, L3>>, colors: Readonly<Record<string, string>>, extra: Readonly<Record<string, Partial<PhCat>>> = {}): PhCat[] =>
  Object.keys(colors).map((k) => cat(k, colors[k]!, m[k]!, extra[k]));

const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const LIME = "#b8de29";
const ROSE = "#fb7185";
const CRIMSON = "#e11d48";

const AT = "2026-12-15";
const NO_LIMIT_L = l3("이용허락범위 제한 없음（公開資料平台標籤，須標出處）", "No restriction on use (data.go.kr label; attribution given)", "利用許諾範囲の制限なし（data.go.kr 表示・出典を明記）");
const KOGL1_L = l3("공공누리 제1유형（KOGL 1，須標出處）", "KOGL Type 1 (attribution required)", "公共ヌリ第1類型（KOGL 1・出典表示）");
const dg = (pk: string | number) => `https://www.data.go.kr/data/${pk}/fileData.do`;

const PLACE: readonly PhField[] = [
  { prop: "sgg_name", label: l3("市郡區", "City / county / district", "市・郡・区") },
  { prop: "sido_name", label: l3("시·도", "Province / city", "市・道") },
];
const PLACE_SEA_NOTE = { text: l3("離岸 3 公里以上，沒有市郡區歸屬", "More than 3 km offshore, so no district is given", "沖合 3 km 以上のため市郡区なし"), when: (p: Record<string, unknown>) => p.sgg_name == null };

const REEF_KIND = { square: l3("方形魚礁", "Square-type reef", "四角形魚礁"), sunken: l3("沉船（鋼製沉船、舊漁船）", "Sunken vessel", "沈船（鋼製・廃船）"), other: l3("其他型式", "Other types", "その他の型式") };
const NATURE = { natural: l3("自然海岸線", "Natural coastline", "自然海岸線"), artificial: l3("人工海岸線", "Artificial coastline", "人工海岸線"), bridge: l3("橋（不計入統計）", "Bridge (not counted)", "橋（統計対象外）"), estuary: l3("河口（不計入統計）", "River mouth (not counted)", "河口（統計対象外）") };
const COAST_KIND = {
  construction: l3("施工中", "Under construction", "工事中"), breakwater: l3("防波堤", "Breakwater", "防波堤"), groyne: l3("突堤（防沙堤）", "Groyne", "突堤"), pier: l3("棧橋", "Pier", "桟橋"),
  wharf: l3("碼頭", "Wharf", "埠頭"), seawall: l3("護岸、海堤", "Sea wall", "護岸"), steps: l3("登陸階梯", "Landing steps", "上陸階段"), slipway: l3("船台（船架）", "Slipway", "船台"),
  cliff: l3("斷崖", "Cliff", "断崖"), flat: l3("平坦（一般）", "Flat (general)", "平坦（一般）"), sand: l3("平坦（沙）", "Flat (sand)", "平坦（砂）"), rock: l3("平坦（岩盤）", "Flat (rock)", "平坦（岩盤）"),
  gravel: l3("平坦（礫石）", "Flat (gravel)", "平坦（礫）"), mud: l3("平坦（泥灘）", "Flat (mudflat)", "平坦（干潟）"), sand_gravel: l3("平坦（沙與礫）", "Flat (sand and gravel)", "平坦（砂・礫）"), mud_sand: l3("平坦（泥與沙）", "Flat (mud and sand)", "平坦（泥・砂）"),
};
const SURVEY = {
  "1": l3("直接測量（海岸線調查）", "Direct survey (coastline survey)", "直接測量（海岸線調査）"), "2": l3("直接測量（水路調查）", "Direct survey (hydrographic)", "直接測量（水路調査）"),
  "3": l3("間接測量（衛星影像等）", "Indirect (satellite imagery etc.)", "間接測量（衛星画像等）"), "4": l3("間接測量（海圖、航行通報）", "Indirect (charts, notices to mariners)", "間接測量（海図・水路通報）"), "5": l3("其他", "Other", "その他"),
};
const PERIOD = { p0: l3("2009 年以前（含年份未載明）", "2009 or earlier (or year missing)", "2009 年以前（年不明を含む）"), p1: l3("2010–2016 年", "2010–2016", "2010–2016 年"), p2: l3("2017 年以後", "2017 or later", "2017 年以降") };
const periodGetter: PhCatGetter = {
  expr: ["step", ["to-number", ["get", "year"], 0], "p0", 2010, "p1", 2017, "p2"],
  js: (p) => (Number(p.year) >= 2017 ? "p2" : Number(p.year) >= 2010 ? "p1" : "p0"),
};
const ZONE = { core: l3("核心管理區", "Core management zone", "核心管理区域"), buffer: l3("緩衝管理區", "Buffer management zone", "緩衝管理区域") };
const SITE = { wetland: l3("海岸濕地基礎調查定點", "Coastal wetland survey site", "沿岸湿地基礎調査地点"), mpa: l3("海洋保護區調查觀察定點", "Marine protected area survey site", "海洋保護区調査観察地点") };
const EEZ = { kr_jp_median: l3("韓日中間水域", "Korea–Japan Joint Fishery Zone", "韓日中間水域"), kr_cn_transition: l3("韓中過渡水域", "Korea–China Transitional Zone", "韓中過渡水域") };
const HEIGHT = { h0: l3("低於 1,000 m", "Under 1,000 m", "1,000 m 未満"), h1: l3("1,000–1,499 m", "1,000–1,499 m", "1,000–1,499 m"), h2: l3("1,500 m 以上", "1,500 m or higher", "1,500 m 以上") };
const heightGetter: PhCatGetter = {
  expr: ["step", ["to-number", ["get", "height_m"], 0], "h0", 1000, "h1", 1500, "h2"],
  js: (p) => (Number(p.height_m) >= 1500 ? "h2" : Number(p.height_m) >= 1000 ? "h1" : "h0"),
};
const ULV = { general: l3("一般空域", "General zone", "一般空域"), dedicated: l3("無人機專用或實技考試專用", "Drone-only or exam-only zone", "無人航空機専用・実技試験専用") };
const HERITAGE = {
  national_designated: l3("國家指定遺產", "National designated heritage", "国家指定遺産"), provincial_designated: l3("市道指定遺產", "City / provincial designated heritage", "市・道指定遺産"),
  national_registered: l3("國家登錄文化遺產", "National registered heritage", "国家登録文化遺産"), provincial_registered: l3("市道登錄文化遺產", "City / provincial registered heritage", "市・道登録文化遺産"),
};
const PART = { site: l3("遺產本體", "Heritage property", "遺産本体"), zone: l3("保護區", "Protection zone", "保護区域") };

export const KR_FILL_SPECS: readonly PhLayerSpec<KrFillKey>[] = [
  {
    key: "krFishingPorts", file: "kr_fishing_ports.pmtiles", sourceId: "kr-fishing-ports", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 113,
    parts: [point("kr-fishing-ports-circle", "ports", constGetter("port"), { lowZoomPoint: { zoom: [6, 10], radius: 0.6, opacity: 0.9, stroke: 0 } })],
    cats: [cat("port", BLUE, l3("漁港", "Fishing port", "漁港"))],
    title: { props: ["name"], fallback: l3("漁港", "Fishing port", "漁港") },
    fields: [
      { prop: "built", label: l3("年（來源欄位「연도」）", "Year (source field “연도”)", "年（出典の「연도」欄）"), kind: "year" },
      { prop: "households", label: l3("背後漁村戶數", "Households (hinterland)", "背後集落の世帯数"), kind: "num" },
      { prop: "population", label: l3("背後漁村人口", "Population (hinterland)", "背後集落の人口"), kind: "num" },
      { prop: "fishing_households", label: l3("漁業戶數", "Fishing households", "漁業世帯数"), kind: "num" },
      { prop: "fishers", label: l3("背後漁業人口", "Fishing population", "背後の漁業人口"), kind: "num" },
      { prop: "villages", label: l3("漁村契（漁民組織）", "Fishing village associations", "漁村契"), kind: "code" },
      { prop: "near_port", label: l3("最近的鄰近漁港", "Nearest other fishing port", "最寄りの漁港") },
      { prop: "near_class", label: l3("該鄰近漁港的種類", "Class of that port", "その漁港の種別"), kind: "code" },
      { prop: "near_km", label: l3("距鄰近漁港", "Distance to it", "その漁港までの距離"), kind: "num", unit: "km", digits: 1 },
      ...PLACE,
    ],
    legendNotes: [
      l3("漁港名冊 113 處（海洋水產部）；座標只到小數 2 位，位置約差 1 公里，點在港口附近而不是港口本體", "113 fishing ports from the Ministry of Oceans and Fisheries; coordinates have only two decimals (about 1 km), so a dot sits near the port rather than on it", "海洋水産部の漁港名簿 113 港。座標は小数 2 桁（約 1 km）で、点は港の近傍を示す"),
      l3("來源沒有標明各港屬國家、地方或漁村漁港；戶數與人口是背後漁村的填報值，不是行政區人口", "The source does not say which are national, local or village ports; household and population figures are for the hinterland villages, not the administrative area", "国家・地方・漁村定住漁港の区分は出典にない。世帯・人口は背後集落の報告値で、行政区の人口ではない"),
    ],
    popupNotes: [PLACE_SEA_NOTE],
    sourceOrg: "해양수산부 어항정보（공공데이터포털）", sourceUrl: dg(3083027), license: NO_LIMIT_L, fetchedAt: AT, opacity: 0.95, loading: loading("漁港", "fishing ports", "漁港"),
  },
  {
    key: "krArtificialReefs", file: "kr_artificial_reefs.pmtiles", sourceId: "kr-artificial-reefs", srcMinzoom: 4, srcMaxzoom: 14, color: CYAN, count: 7_958,
    parts: [point("kr-artificial-reefs-circle", "reefs", propGetter("kind"), { small: true, lowZoomPoint: { zoom: [6, 11], radius: 0.5, opacity: 0.85, stroke: 0 } })],
    cats: cats(REEF_KIND, { square: CYAN, sunken: ORANGE, other: LIME }),
    title: { props: ["place"], fallback: l3("人工魚礁", "Artificial reef", "人工魚礁"), fallbackBy: { prop: "kind", map: REEF_KIND } },
    fields: [
      { prop: "kind", label: l3("類別", "Category", "区分"), map: REEF_KIND },
      { prop: "kind_ko", label: l3("魚礁種類（原文）", "Reef type (Korean)", "魚礁の種類（原文）"), kind: "code" },
      { prop: "year", label: l3("設置年", "Year installed", "設置年"), kind: "year" },
      { prop: "depth_m", label: l3("水深", "Depth", "水深"), kind: "num", unit: "m" },
      { prop: "purpose", label: l3("用途", "Purpose", "用途"), kind: "code" },
      { prop: "province", label: l3("道（來源檔）", "Province (source file)", "道（出典ファイル）") },
    ],
    legendNotes: [
      l3("五個道市的設置點 7,958 筆：江原、全南光州、全北、慶北、慶南；一筆是一個設置座標，不是一座礁", "7,958 installation points from five provinces (Gangwon, Jeonnam-Gwangju, Jeonbuk, Gyeongbuk, Gyeongnam); one row is one coordinate, not one reef", "5 道市の設置地点 7,958 件（江原・全南光州・全北・慶北・慶南）。1 件は 1 座標で、魚礁 1 基ではない"),
      l3("未涵蓋：釜山（來源只有地點名稱）、仁川、京畿、忠南、蔚山、濟州；沒有點不代表沒有魚礁", "Not covered: Busan (names only, no coordinates), Incheon, Gyeonggi, Chungnam, Ulsan and Jeju; no dot does not mean no reef", "未収録：釜山（地名のみ）・仁川・京畿・忠南・蔚山・済州。点がない＝魚礁がない、ではない"),
    ],
    popupNotes: [
      { text: l3("設置年：來源未載明", "Year: not stated in the source", "設置年：出典に記載なし"), when: (p) => p.year == null },
      { text: l3("方形魚礁指名稱含「四角」的型式；沉船含鋼製沉船與舊漁船；其他依來源原文歸類", "Square types are names containing “square”; sunken vessels include steel wrecks and retired boats; others follow the source wording", "四角形は名称に「四角」を含む型式。沈船は鋼製・廃船。その他は出典の表記による"), when: () => true },
    ],
    sourceOrg: "강원특별자치도·전남광주통합특별시·전북특별자치도·경상북도·경상남도 인공어초 현황（공공데이터포털）", sourceUrl: dg(15031872), license: KOGL1_L, fetchedAt: AT, opacity: 0.85,
    loading: loading("人工魚礁", "artificial reefs", "人工魚礁"),
  },
  {
    key: "krCoastline", file: "kr_coastline.pmtiles", sourceId: "kr-coastline", srcMinzoom: 4, srcMaxzoom: 12, color: GREEN, count: 2_668,
    parts: [line("kr-coastline-line", "coast", propGetter("nature"), { lineWidth: { natural: [1.1, 2.2], artificial: [1.3, 2.6], bridge: [1.6, 3], estuary: [1, 2] } })],
    cats: cats(NATURE, { natural: GREEN, artificial: ORANGE, bridge: VIOLET, estuary: BLUE }),
    title: { props: ["name"], fallback: l3("海岸線", "Coastline", "海岸線"), fallbackBy: { prop: "nature", map: NATURE } },
    fields: [
      { prop: "nature", label: l3("自然或人工", "Natural or artificial", "自然・人工"), map: NATURE },
      { prop: "kind", label: l3("形態與材質", "Type and material", "形態・材質"), map: COAST_KIND },
      { prop: "island", label: l3("陸地或島嶼", "Mainland or island", "陸地・島"), map: { mainland: l3("陸地部（含連陸島）", "Mainland (incl. connected islands)", "陸地部（陸続きの島を含む）"), island: l3("島嶼部", "Island", "島嶼部") } },
      { prop: "survey", label: l3("調查方式", "Survey method", "調査方法"), map: SURVEY },
      { prop: "year", label: l3("調查年", "Survey year", "調査年"), kind: "year" },
      { prop: "area", label: l3("所屬自治體（來源）", "Municipality (source)", "自治体（出典）") },
      { prop: "info", label: l3("參考資訊（原文）", "Reference note (Korean)", "参考情報（原文）"), kind: "code" },
    ],
    legendNotes: [
      l3("國立海洋調查院 2026 版海岸線：十萬段線依屬性合併成 2,668 條；自然、人工、橋與河口分色", "Korea Hydrographic and Oceanographic Agency 2026 coastline: about 99,000 segments merged by attributes into 2,668 lines, coloured by natural, artificial, bridge and river mouth", "国立海洋調査院 2026 年版の海岸線。約 9.9 万区間を属性ごとに 2,668 本へ統合し、自然・人工・橋・河口で色分け"),
      l3("調查尺度的海岸線（約 1:25,000），不是地籍或測量邊界；河口與橋不計入自然、人工統計", "A survey-scale coastline (about 1:25,000), not a cadastral boundary; river mouths and bridges are not counted as natural or artificial", "調査縮尺（約 1/25,000）の海岸線で、地籍境界ではない。河口と橋は自然・人工の統計に含まれない"),
    ],
    popupNotes: [{ text: l3("形態與材質：來源未分類", "Type and material: unclassified in the source", "形態・材質：出典で未分類"), when: (p) => p.kind == null }],
    sourceOrg: "해양수산부 국립해양조사원 해안선（공공데이터포털）", sourceUrl: dg(15083948), license: NO_LIMIT_L, fetchedAt: AT, opacity: 0.85, dashLabel: null,
    loading: loading("海岸線", "coastline", "海岸線"),
  },
  {
    key: "krErosionShoreline", file: "kr_erosion_shoreline.pmtiles", sourceId: "kr-erosion-shoreline", srcMinzoom: 4, srcMaxzoom: 13, color: CRIMSON, count: 5_313,
    parts: [line("kr-erosion-shoreline-line", "lines", periodGetter, { lineWidth: { p0: [1.3, 2.6], p1: [1.5, 2.8], p2: [1.7, 3] }, lowZoomLine: { zoom: 5, width: 1.2, opacity: 0.8 } })],
    cats: cats(PERIOD, { p0: "#fda4af", p1: ROSE, p2: CRIMSON }),
    title: { props: ["section"], fallback: l3("連岸侵蝕影響海岸線", "Erosion-affected shoreline", "侵食の影響を受けた海岸線") },
    fields: [
      { prop: "section", label: l3("區段名（原文）", "Section name (Korean)", "区間名（原文）"), kind: "code" },
      { prop: "year", label: l3("調查年", "Survey year", "調査年"), kind: "year" },
      { prop: "month", label: l3("調查月", "Survey month", "調査月"), kind: "num" },
      { prop: "code", label: l3("區段代碼", "Section code", "区間コード"), kind: "code" },
      ...PLACE,
    ],
    legendNotes: [
      l3("連岸侵蝕影響的海岸線 5,313 段（海洋水產部）；同一處在不同年份各測一次，所以會有位置相同、年份不同的線", "5,313 shoreline sections affected by coastal erosion (Ministry of Oceans and Fisheries); the same place is surveyed in different years, so lines with identical shapes but different years exist", "沿岸侵食の影響を受けた海岸線 5,313 区間（海洋水産部）。同じ場所を年ごとに測るため、形が同じで年が異なる線がある"),
      l3("沒有侵蝕等級，只表示「受影響的海岸線」，不能比較嚴重度；調查年月依來源欄位值推定", "No erosion grade: it only marks affected shoreline and cannot rank severity; survey year and month are inferred from the source field values", "侵食の等級はなく、影響を受けた海岸線を示すのみで深刻度は比較できない。調査年月は出典の値からの推定"),
    ],
    popupNotes: [
      { text: l3("調查年：來源未載明", "Survey year: not stated", "調査年：記載なし"), when: (p) => p.year == null },
      { text: l3("離岸 3 公里以上，沒有市郡區歸屬", "More than 3 km offshore, so no district is given", "沖合 3 km 以上のため市郡区なし"), when: (p) => p.sgg_name == null },
    ],
    sourceOrg: "해양수산부 연안침식해안선 공간정보（공공데이터포털）", sourceUrl: dg(15128150), license: NO_LIMIT_L, fetchedAt: AT, opacity: 0.9, dashLabel: null,
    loading: loading("連岸侵蝕海岸線", "erosion-affected shoreline", "侵食海岸線"),
  },
  {
    key: "krErosionZones", file: "kr_erosion_zones.pmtiles", sourceId: "kr-erosion-zones", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 14,
    parts: [point("kr-erosion-zones-circle", "zones", propGetter("zone"), {})],
    cats: cats(ZONE, { core: ORANGE, buffer: AMBER }, { core: { radius: 7 }, buffer: { radius: 6 } }),
    sizeLegend: [{ prop: "zone", title: l3("點的大小", "Point size", "点の大きさ"), bands: [{ min: 0, radius: 6, label: l3("緩衝管理區", "Buffer zone", "緩衝区域") }, { min: 1, radius: 7, label: l3("核心管理區", "Core zone", "核心区域") }] }],
    title: { props: ["name"], fallback: l3("連岸侵蝕管理區", "Coastal erosion management zone", "沿岸侵食管理区域"), fallbackBy: { prop: "zone", map: ZONE } },
    fields: [
      { prop: "zone", label: l3("區分", "Zone type", "区分"), map: ZONE },
      { prop: "zone_ko", label: l3("區分（原文）", "Zone type (Korean)", "区分（原文）"), kind: "code" },
      { prop: "designated", label: l3("指定公告日", "Designation date", "指定告示日"), kind: "code" },
      { prop: "law", label: l3("依據法條", "Legal basis", "根拠法令"), kind: "code" },
      ...PLACE,
    ],
    legendNotes: [
      l3("依《沿岸管理法》指定的連岸侵蝕管理區 14 處（海洋水產部），來源只給一個點，實際範圍以公告為準", "14 coastal erosion management zones designated under the Coastal Management Act; the source gives a single point, so the official boundary is in the gazette", "沿岸管理法による沿岸侵食管理区域 14 か所。出典は 1 点のみで、実際の範囲は告示を参照"),
      l3("核心管理區與緩衝管理區各自一點；全國僅這 14 處，點很少是正常的", "Core and buffer zones are one point each; only these 14 exist nationwide, so few dots is expected", "核心・緩衝区域は各 1 点。全国で 14 か所のみで、点が少ないのは正常"),
    ],
    popupNotes: [],
    sourceOrg: "해양수산부 국립해양조사원 연안침식관리구역（공공데이터포털）", sourceUrl: dg(15114328), license: KOGL1_L, fetchedAt: AT, opacity: 0.95, loading: loading("連岸侵蝕管理區", "coastal erosion zones", "沿岸侵食管理区域"),
  },
  {
    key: "krSurveySites", file: "kr_survey_sites.pmtiles", sourceId: "kr-survey-sites", srcMinzoom: 4, srcMaxzoom: 14, color: LIME, count: 2_260,
    parts: [point("kr-survey-sites-circle", "sites", propGetter("kind"), { small: true, lowZoomPoint: { zoom: [6, 11], radius: 0.5, opacity: 0.85, stroke: 0 } })],
    cats: cats(SITE, { wetland: LIME, mpa: VIOLET }),
    title: { props: ["site_id"], fallback: l3("調查定點", "Survey site", "調査地点"), fallbackBy: { prop: "kind", map: SITE } },
    fields: [
      { prop: "kind", label: l3("類別", "Category", "区分"), map: SITE },
      { prop: "site_id", label: l3("定點編號", "Site ID", "地点番号"), kind: "code" },
      { prop: "year", label: l3("調查年", "Survey year", "調査年"), kind: "year" },
      ...PLACE,
    ],
    legendNotes: [
      l3("海岸濕地基礎調查定點 2,177、海洋保護區調查觀察定點 83；只有位置與調查年，沒有測值", "2,177 coastal wetland survey sites and 83 marine protected area survey sites; position and survey year only, no measurements", "沿岸湿地基礎調査地点 2,177、海洋保護区調査観察地点 83。位置と調査年のみで測定値はない"),
      l3("座標由度分秒字串換算；同一定點多年重複調查會各列一筆", "Coordinates are converted from degree-minute-second strings; a site surveyed in several years appears once per survey", "座標は度分秒表記からの換算。同じ地点を複数年調査した場合は調査ごとに 1 件"),
    ],
    popupNotes: [PLACE_SEA_NOTE],
    sourceOrg: "해양수산부 연안습지기초조사·해양보호구역 조사관찰 정점（공공데이터포털）", sourceUrl: dg(15128246), license: NO_LIMIT_L, fetchedAt: AT, opacity: 0.85, loading: loading("濕地與海洋保護區調查定點", "survey sites", "調査地点"),
  },
  {
    key: "krEezZones", file: "kr_eez_zones.pmtiles", sourceId: "kr-eez-zones", srcMinzoom: 4, srcMaxzoom: 8, color: CYAN, count: 2,
    parts: [fill("kr-eez-zones-fill", "zones", propGetter("kind"), { fillOpacity: 0.28, lowZoomHalo: { maxzoom: 9, width: [1.6, 1.6], blur: [0.6, 0.6], opacity: 0.9 } })],
    cats: cats(EEZ, { kr_jp_median: CYAN, kr_cn_transition: AMBER }),
    title: { props: ["name"], fallback: l3("漁業協定水域", "Fishery agreement zone", "漁業協定水域"), fallbackBy: { prop: "kind", map: EEZ } },
    fields: [
      { prop: "kind", label: l3("水域", "Zone", "水域"), map: EEZ },
      { prop: "law", label: l3("依據協定", "Agreement", "根拠協定"), kind: "code" },
      { prop: "agreement", label: l3("協定名稱（原文）", "Agreement title (Korean)", "協定名（原文）"), kind: "code" },
      { prop: "agreed", label: l3("協定日期", "Agreement date", "協定日"), kind: "code" },
    ],
    legendNotes: [
      l3("漁業協定水域，不是領海也不是專屬經濟海域的界線；雙方漁船依協定共同管理資源", "Fishery agreement waters, neither territorial sea nor an EEZ boundary; both sides manage fish stocks jointly under the agreement", "漁業協定水域で、領海でも EEZ 境界でもない。双方が協定に基づき資源を共同管理"),
      l3("與既有「領海線」（12 海里外側線）不同；範圍為協定公告的概略形狀", "Different from the existing Territorial Sea line (12 nm outer limit); shapes are the approximate extents in the agreements", "既存の「領海線」（12 海里外側線）とは別。範囲は協定に基づく概略形状"),
    ],
    popupNotes: [],
    sourceOrg: "해양수산부 국립해양조사원 한일중간수역·한중과도수역（공공데이터포털）", sourceUrl: dg(15114340), license: KOGL1_L, fetchedAt: AT, opacity: 0.85, loading: loading("漁業協定水域", "fishery agreement zones", "漁業協定水域"),
  },
  {
    key: "krHsZones", file: "kr_hs_zones.pmtiles", sourceId: "kr-hs-zones", srcMinzoom: 4, srcMaxzoom: 12, color: MAGENTA, count: 73,
    parts: [fill("kr-hs-zones-fill", "zones", constGetter("zone"), { fillOpacity: 0.32, lowZoomHalo: { maxzoom: 10, width: [1.2, 1.2], blur: [0.4, 0.4], opacity: 0.8 } })],
    cats: [cat("zone", MAGENTA, l3("高中學校群（分發區）", "High-school group zone", "高等学校学群"))],
    title: { props: ["name"], fallback: l3("高中學校群", "High-school group zone", "高等学校学群") },
    fields: [
      { prop: "office", label: l3("教育廳", "Office of Education", "教育庁") },
      { prop: "district_office", label: l3("教育支援廳", "District office", "教育支援庁") },
      { prop: "zone_id", label: l3("學校群編號", "Zone ID", "学群 ID"), kind: "code" },
      { prop: "base_date", label: l3("資料基準日", "Data reference date", "基準日"), kind: "code" },
      ...PLACE,
    ],
    legendNotes: [
      l3("高中學校群 73 區（韓國教育設施安全院）；是一般高中的分發區，不是學區的法定公告邊界", "73 high-school group zones (Korea Educational Facilities Safety Agency); catchments for allocating general high-school students, not a gazetted school-district boundary", "高等学校学群 73 区域（韓国教育施設安全院）。一般高校の配定区域で、法定の通学区域ではない"),
      l3("與既有「小學通學區」不同層；沒有學校群的縣市以空白呈現，不代表沒有高中", "A separate layer from the elementary school zones; areas without a zone are blank, which does not mean there are no high schools", "既存の「小学校通学区」とは別。学群のない地域は空白で、高校がないという意味ではない"),
    ],
    popupNotes: [],
    sourceOrg: "한국교육시설안전원 고등학교학교군（공공데이터포털）", sourceUrl: dg(15159263), license: NO_LIMIT_L, fetchedAt: AT, opacity: 0.85, loading: loading("高中學校群", "high-school zones", "高等学校学群"),
  },
  {
    key: "krNpShelters", file: "kr_np_shelters.pmtiles", sourceId: "kr-np-shelters", srcMinzoom: 4, srcMaxzoom: 14, color: VIOLET, count: 22,
    parts: [point("kr-np-shelters-circle", "shelters", constGetter("shelter"), {})],
    cats: [cat("shelter", VIOLET, l3("山屋、避難所", "Mountain hut / shelter", "山小屋・避難所"), { radius: 6 })],
    title: { props: ["name"], fallback: l3("國立公園避難所", "National park shelter", "国立公園の避難所") },
    fields: [
      { prop: "office", label: l3("管理事務所", "Park office", "管理事務所"), kind: "code" },
      { prop: "kind", label: l3("設施種類（原文）", "Facility type (Korean)", "施設種別（原文）"), kind: "code" },
      { prop: "floor_area_m2", label: l3("延床面積", "Floor area", "延床面積"), kind: "num", unit: "m²" },
      { prop: "built", label: l3("施工年", "Year built", "施工年"), kind: "year" },
      ...PLACE,
    ],
    legendNotes: [
      l3("國立公園公團管理的避難所（山屋）22 處，多在智異山、雪嶽山等高山；預約與開放狀況不在來源內", "22 shelters (mountain huts) managed by the Korea National Park Service, mostly on high mountains such as Jirisan and Seoraksan; booking and opening status are not in the source", "国立公園公団が管理する避難所（山小屋）22 か所。智異山・雪岳山など高山に多く、予約・開所状況は出典にない"),
    ],
    popupNotes: [{ text: l3("施工年：來源未載明", "Year built: not stated", "施工年：記載なし"), when: (p) => p.built == null }],
    sourceOrg: "국립공원공단 국립공원 대피소（공공데이터포털）", sourceUrl: dg(2982556), license: NO_LIMIT_L, fetchedAt: AT, opacity: 0.95, loading: loading("國立公園避難所", "national park shelters", "国立公園の避難所"),
  },
  {
    key: "krPeaks100", file: "kr_mountains100.pmtiles", sourceId: "kr-mountains100", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 100,
    parts: [point("kr-peaks100-circle", "peaks", heightGetter, {})],
    cats: cats(HEIGHT, { h0: AMBER, h1: ORANGE, h2: MAGENTA }, { h0: { radius: 4.5 }, h1: { radius: 5.5 }, h2: { radius: 7 } }),
    sizeLegend: [{ prop: "height_m", title: l3("山高", "Height", "標高"), bands: [{ min: 0, radius: 4.5, label: "<1,000 m" }, { min: 1000, radius: 5.5, label: "1,000–1,499 m" }, { min: 1500, radius: 7, label: "≥1,500 m" }] }],
    title: { props: ["name"], fallback: l3("名山", "Mountain", "名山") },
    fields: [
      { prop: "height_m", label: l3("海拔", "Height", "標高"), kind: "num", unit: "m", digits: 1 },
      { prop: "difficulty", label: l3("難易度（原文）", "Difficulty (Korean)", "難易度（原文）"), kind: "code" },
      { prop: "where", label: l3("所在地（原文）", "Location (Korean)", "所在地（原文）") },
      ...PLACE,
    ],
    legendNotes: [
      l3("山林廳選定的百大名山 100 座，一山一點（來源給的座標，不一定是主峰）", "The 100 famous mountains chosen by the Korea Forest Service, one dot per mountain (the source coordinate, not always the main summit)", "山林庁選定の百名山 100 座。1 座 1 点（出典の座標で、主峰とは限らない）"),
      l3("難易度欄 71 座未填；長篇介紹、路線與交通文字不輸出", "Difficulty is blank for 71 mountains; the long descriptions, routes and transport notes are not included", "難易度は 71 座が未記入。長文の紹介・コース・交通情報は掲載しない"),
    ],
    popupNotes: [{ text: l3("難易度：來源未填", "Difficulty: not filled in the source", "難易度：出典に未記入"), when: (p) => p.difficulty == null }],
    sourceOrg: "산림청 국립자연휴양림관리소 숲나들e 100대명산 정보（공공데이터포털）", sourceUrl: dg(15112801), license: NO_LIMIT_L, fetchedAt: AT, opacity: 0.95, loading: loading("百大名山", "100 famous mountains", "百名山"),
  },
  {
    key: "krUlvAirspace", file: "kr_ulv_airspace.pmtiles", sourceId: "kr-ulv-airspace", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 34,
    parts: [
      fill("kr-ulv-airspace-fill", "areas", propGetter("kind"), { fillOpacity: 0.3, lowZoomHalo: { maxzoom: 11, width: [1.2, 1.2], blur: [0.4, 0.4], opacity: 0.8 } }),
      point("kr-ulv-airspace-circle", "centres", propGetter("kind"), { small: true, filter: ["<", ["zoom"], 9] }),
    ],
    cats: cats(ULV, { general: BLUE, dedicated: ORANGE }),
    title: { props: ["name"], fallback: l3("超輕型載具空域", "Ultralight aircraft airspace", "超軽量動力機空域") },
    fields: [
      { prop: "code", label: l3("空域代碼", "Airspace code", "空域コード"), kind: "code" },
      { prop: "kind", label: l3("類別", "Category", "区分"), map: ULV },
      { prop: "note", label: l3("特記（原文）", "Note (Korean)", "特記（原文）"), kind: "code" },
      { prop: "shape", label: l3("範圍形式", "Shape", "範囲の形式"), map: { circle: l3("圓（中心點加半徑）", "Circle (centre and radius)", "円（中心点と半径）"), polygon: l3("多邊形", "Polygon", "多角形") } },
      { prop: "radius_m", label: l3("半徑", "Radius", "半径"), kind: "num", unit: "m" },
      { prop: "ceiling_ft", label: l3("高度上限（對地）", "Ceiling (above ground)", "高度上限（対地）"), kind: "num", unit: "ft" },
      ...PLACE,
    ],
    legendNotes: [
      l3("國土交通部公告的超輕型載具（含無人機）飛行空域 34 處；圓形空域依「中心點加半徑」畫出，多邊形依公告頂點", "34 flight zones for ultralight aircraft (including drones) announced by the Ministry of Land; circles are drawn from centre and radius, polygons from the gazetted vertices", "国土交通部が公示した超軽量飛行装置（無人機を含む）の飛行空域 34 か所。円は中心点と半径、多角形は公示の頂点から描画"),
      l3("高度上限 500 呎（對地）；僅供參考，不能當飛行許可，實際飛行請查最新公告", "Ceiling 500 ft above ground; for reference only, not a flight permit — check current notices before flying", "高度上限は対地 500 ft。参考情報で飛行許可ではなく、飛行前に最新の公示を確認"),
    ],
    popupNotes: [{ text: l3("圓形空域的外圈是以半徑換算的近似圓", "Circle outlines are approximated from the radius", "円形空域の外周は半径から近似した円"), when: (p) => p.shape === "circle" }],
    sourceOrg: "국토교통부 항공레저 초경량비행장치공역（공공데이터포털）", sourceUrl: dg(15061946), license: NO_LIMIT_L, fetchedAt: AT, opacity: 0.85, loading: loading("超輕型載具空域", "ultralight aircraft airspace", "超軽量動力機空域"),
  },
  {
    key: "krHeritageAreas", file: "kr_heritage_areas.pmtiles", sourceId: "kr-heritage-areas", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 11_678,
    parts: [
      fill("kr-heritage-areas-zone-fill", "areas", propGetter("grade"), { minzoom: 8, filter: ["==", ["get", "part"], "zone"], fillOpacity: 0.16, lowZoomHalo: { maxzoom: 12, width: [0.8, 0.8], blur: [0.2, 0.2], opacity: 0.55 } }),
      fill("kr-heritage-areas-fill", "areas", propGetter("grade"), { minzoom: 8, filter: ["==", ["get", "part"], "site"], fillOpacity: 0.6, lowZoomHalo: { maxzoom: 12, width: [1.2, 1.2], blur: [0.3, 0.3], opacity: 0.9 } }),
      point("kr-heritage-areas-circle", "centres", propGetter("grade"), { small: true, filter: ["<", ["zoom"], 10], lowZoomPoint: { zoom: [6, 10], radius: 0.5, opacity: 0.8, stroke: 0 } }),
    ],
    cats: cats(HERITAGE, { national_designated: ORANGE, provincial_designated: AMBER, national_registered: TEAL, provincial_registered: LIME }),
    title: { props: ["name"], fallback: l3("指定遺產範圍", "Heritage extent", "遺産の範囲"), fallbackBy: { prop: "grade", map: HERITAGE } },
    fields: [
      { prop: "grade", label: l3("等級", "Grade", "区分"), map: HERITAGE },
      { prop: "category", label: l3("類別（原文）", "Category (Korean)", "種別（原文）"), kind: "code" },
      { prop: "part", label: l3("範圍", "Extent", "範囲"), map: PART },
      { prop: "area_m2", label: l3("面積", "Area", "面積"), kind: "num", unit: "m²" },
      { prop: "code", label: l3("遺產代碼", "Heritage code", "遺産コード"), kind: "code" },
      ...PLACE,
    ],
    legendNotes: [
      l3("國家遺產廳公開的遺產範圍面 11,678 筆：遺產本體（深色）與保護區（淺色）；國家與市道、指定與登錄分色", "11,678 heritage extent polygons published by the Korea Heritage Service: the property (solid) and its protection zone (light), coloured by national / provincial and designated / registered", "国家遺産庁公開の遺産範囲 11,678 件。遺産本体（濃）と保護区域（淡）を、国家・市道、指定・登録で色分け"),
      l3("放大到約 z8 才看得到面，拉遠時顯示遺產本體的代表點；與既有「國家遺產」點層互補（那層是點、這層是範圍）", "Polygons appear from about z8 and zoomed out only a representative dot per property is shown; this complements the existing Heritage point layer (points there, extents here)", "z8 付近から面が表示され、縮小時は遺産本体の代表点のみ。既存の「国家遺産」点レイヤーを補完（あちらは点、こちらは範囲）"),
      l3("無形遺產、已解除指定者不在來源內；部分極小的本體在低縮放看不見", "Intangible heritage and de-listed items are not in the source; some very small properties are invisible at low zoom", "無形遺産と指定解除分は出典にない。ごく小さい遺産は低縮尺では見えない"),
    ],
    popupNotes: [{ text: l3("面積：來源為 0（未量測）", "Area: 0 in the source (not measured)", "面積：出典で 0（未測定）"), when: (p) => p.area_m2 == null }],
    sourceOrg: "국가유산청 국가유산공간정보서비스 지정유산 공간정보（공공데이터포털）", sourceUrl: dg(15148507), license: NO_LIMIT_L, fetchedAt: AT, opacity: 0.85, loading: loading("指定遺產範圍", "heritage extents", "遺産範囲"),
  },
];

const catOptions = (spec: PhLayerSpec<KrFillKey>) =>
  [...spec.cats.map((c) => ({ value: c.id, label: c.label.zh })), ...(spec.otherLabel ? [{ value: "other_brand", label: spec.otherLabel.zh }] : [])];
export const KR_FILL_PARAMS = Object.fromEntries(KR_FILL_SPECS.map((spec) => [spec.key, [
  categoryMultiSelect(spec.key, catOptions(spec)),
  opacitySlider(`${spec.key}Opacity`, spec.opacity ?? 0.85),
  ...(spec.parts.some((p) => p.geom === "point") ? [scaleSlider(`${spec.key}Scale`, 1)] : []),
]])) as Record<KrFillKey, LayerParamSpec[]>;
