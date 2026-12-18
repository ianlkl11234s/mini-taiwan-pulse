/**
 * 愛爾蘭補洞（2026-12-15）：燈塔與助航標記、海洋觀測站、渡輪航線、防洪計畫受益區、排水區渠道與堤防、老樹、運動社團。
 * 不含 React（params.ts 只能 import 這支）；沿用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`），與英國、日本補洞同一套。
 * 資料、處理、授權原句見 taipei-gis-analytics `docs/topic-research/ireland_opendata/fill_20261215/PLAN.md` 與各 `_manifest.json`。
 * 配色：愛爾蘭既有水與海洋圖層以天藍 #38bdf8 為主（另有 #2dd4bf、#4ade80、#f59e0b、#ef4444、#3b82f6、#a78bfa、#f472b6），
 * 本批改取中等明度的橘、紫紅、橄欖、靛、玫瑰，深淺底圖都看得見。
 */
import type { LayerParamSpec } from "../../data/layerParamsSpec";
import { categoryMultiSelect, opacitySlider, scaleSlider } from "../../data/layerParamsSpec";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhPart, PhNote } from "../../data/intlLayerShared";
import type { IeFillKey } from "./keys";
import { l3Option } from "../../data/intlLayerShared";

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const propGetter = (prop: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", prop], ""]], js: (p) => str(p[prop]) });
const constGetter = (v: string): PhCatGetter => ({ expr: ["literal", v], js: () => v });
const cat = (id: string, color: string, label: L3, extra: Partial<PhCat> = {}): PhCat => ({ id, values: [id], color, label, ...extra });
const point = (id: string, sourceLayer: string, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom: 4, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom: 4, cat: c, ...extra });
const line = (id: string, sourceLayer: string, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom: 4, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`愛爾蘭${zh}載入中`, `Loading Ireland ${en}`, `アイルランドの${ja}を読み込み中`);

const AT = "2026-12-15";
const CC_BY_L = l3("CC BY 4.0", "CC BY 4.0", "CC BY 4.0");
const ODBL_L = l3("ODbL 1.0（© OpenStreetMap contributors）", "ODbL 1.0 (© OpenStreetMap contributors)", "ODbL 1.0（© OpenStreetMap contributors）");

const YESNO = { yes: l3("是", "Yes", "はい"), no: l3("否", "No", "いいえ") };
const GREY = "#94a3b8";
const PLACE: readonly PhField[] = [
  { prop: "la_name", label: l3("地方政府", "Local authority", "地方自治体") },
  { prop: "province_name", label: l3("省", "Province", "州") },
];
const missing = (prop: string, zh: string, en: string, ja: string): PhNote => ({
  text: l3(`${zh}：來源無資料`, `${en}: no data in the source`, `${ja}：出典にデータなし`), when: (p) => p[prop] == null,
});
const noLa: PhNote = { text: l3("座標在近岸海域，沒有地方政府歸屬", "Coordinates are offshore, so no local authority is given", "座標が沿岸海域にあるため地方自治体なし"), when: (p) => p.la_name == null };

// ───── 燈塔與助航標記 ─────
const NAV_COLORS = { lighthouse: "#f97316", buoy: "#c026d3", beacon: "#65a30d" } as const;
const NAV = { lighthouse: l3("燈塔", "Lighthouse", "灯台"), buoy: l3("浮標（均有燈）", "Buoy (all lit)", "ブイ（すべて灯付き）"), beacon: l3("燈標", "Beacon", "ビーコン") };
const LIT = { yes: l3("有燈", "Lit", "灯あり"), no: l3("無燈", "Unlit", "灯なし") };

// ───── 海洋觀測站 ─────
const MARINE_COLORS = { tide_gauge: "#eab308", weather_buoy: "#f43f5e", wave_buoy: "#6366f1" } as const;
const NETWORK = { tide_gauge: l3("潮位站", "Tide gauge", "検潮所"), weather_buoy: l3("氣象浮標", "Weather buoy", "気象ブイ"), wave_buoy: l3("波浪浮標", "Wave buoy", "波浪ブイ") };
const RECENT = { yes: l3("近 30 天有觀測", "Observed in the last 30 days", "直近 30 日に観測あり"), no: l3("近 30 天無觀測（已停用或久未回傳）", "No observation in the last 30 days (retired or silent)", "直近 30 日に観測なし（廃止または長期未送信）") };

// ───── 渡輪 ─────
const FERRY_COLORS = { domestic: "#be185d", ie_ni: "#e08a00", ie_wales: "#8b5cf6", ie_fr: "#0e9aa7" } as const;
const ROUTE_CLASS = {
  domestic: l3("國內（只碰到愛爾蘭）", "Domestic (Ireland only)", "国内（アイルランドのみ）"),
  ie_ni: l3("愛爾蘭與北愛之間", "Ireland to Northern Ireland", "アイルランド〜北アイルランド"),
  ie_wales: l3("愛爾蘭與威爾斯之間", "Ireland to Wales", "アイルランド〜ウェールズ"),
  ie_fr: l3("愛爾蘭與法國之間", "Ireland to France", "アイルランド〜フランス"),
};

// ───── 防洪計畫受益區 ─────
const FRS_COLORS = { yes: "#e11d8f", no: "#7c6cf5" } as const;
const FRS_INT = { yes: l3("需要人為介入才能運作", "Needs human intervention to operate", "運用に人の介入が必要"), no: l3("不需人為介入", "No human intervention needed", "人の介入は不要") };

// ───── 排水區 ─────
const DD_COLORS = { channel: "#ea580c", embankment: "#7c3aed" } as const;
const EMB_KIND = { embankment: l3("堤防", "Embankment", "堤防"), catch_drain: l3("截水溝", "Catch drain", "集水溝"), barrier: l3("擋牆", "Barrier wall", "防壁") };

// ───── 老樹 ─────
const TREE_COLORS = { exceptional: "#b45309", curiosity: "#c026d3", character: "#0891b2", named: "#e11d48", landmark: "#4f46e5" } as const;
const TREE_TYPE = {
  exceptional: l3("特別古老或巨大", "Exceptional age or size", "特に古い・巨大"), curiosity: l3("奇特外形", "Curiosity", "珍しい形"), character: l3("景觀特色", "Character", "景観の特色"),
  named: l3("有名字或傳說", "Named or legendary", "名前・伝説あり"), landmark: l3("地標", "Landmark", "ランドマーク"), other: l3("其他或未分類", "Other or unclassified", "その他・未分類"),
};
const treeGetter: PhCatGetter = {
  expr: ["match", ["to-string", ["get", "heritage_type"]], ["exceptional", "curiosity", "character", "named", "landmark"], ["to-string", ["get", "heritage_type"]], "other"],
  js: (p) => (["exceptional", "curiosity", "character", "named", "landmark"].includes(str(p.heritage_type)) ? str(p.heritage_type) : "other"),
};

// ───── 無人機空域 ─────
const UAS_COLORS = { REQ_AUTHORIZATION: "#e5484d", CONDITIONAL: "#f5a524", NO_RESTRICTION: "#94a3b8" } as const;
const UAS_TYPE = {
  REQ_AUTHORIZATION: l3("需取得授權才能飛", "Authorisation required", "飛行に許可が必要"),
  CONDITIONAL: l3("有條件（模型飛機俱樂部豁免區）", "Conditional (model aircraft club exemption zones)", "条件付き（模型航空機クラブの適用除外区域）"),
  NO_RESTRICTION: l3("無限制（機場安全資訊區）", "No restriction (aerodrome safety information area)", "制限なし（飛行場安全情報区域）"),
};
const UAS_REASON = { AIR_TRAFFIC: l3("航空交通", "Air traffic", "航空交通"), SENSITIVE: l3("敏感設施", "Sensitive site", "重要施設"), OTHER: l3("其他", "Other", "その他") };
const REF = { AMSL: l3("平均海平面起算（AMSL）", "Above mean sea level (AMSL)", "平均海面上（AMSL）"), AGL: l3("地面起算（AGL）", "Above ground level (AGL)", "地上（AGL）") };

// ───── 郵局 ─────
const POST_COLORS = { an_post: "#15803d", other: GREY } as const;
const POST_KIND = { an_post: l3("An Post 郵局", "An Post post office", "An Post 郵便局"), other: l3("其他（私營郵件服務、校園郵局等）", "Other (private mail services, campus post offices…)", "その他（民間郵便サービス・構内郵便局など）") };

// ───── 運動社團（色盲友善 8 色＋灰） ─────
const CLUB_COLORS = { gaelic: "#009e73", field: "#0072b2", court: "#e69f00", outdoor: "#7cb518", water: "#56b4e9", target: "#d55e00", combat: "#cc79a7", other: GREY, multi: "#6b4fbb" } as const;
const SPORT = {
  gaelic: l3("蓋爾運動（蓋爾式足球、板棍球、手球等）", "Gaelic games (football, hurling, handball…)", "ゲーリックゲーム（フットボール・ハーリング・ハンドボール等）"),
  field: l3("足球、橄欖球等場地球類", "Field team sports (soccer, rugby…)", "フィールド球技（サッカー・ラグビー等）"),
  court: l3("羽球、籃球等場館球拍與球類", "Court and racket sports", "コート・ラケット競技"),
  outdoor: l3("戶外：健行、單車、跑步等", "Outdoor: walking, cycling, running…", "アウトドア（ウォーキング・自転車・ランニング等）"),
  water: l3("水上運動", "Water sports", "水上競技"),
  target: l3("精準運動（高爾夫、射箭等）", "Target sports (golf, archery…)", "ターゲット競技（ゴルフ・アーチェリー等）"),
  combat: l3("武術與格鬥", "Martial arts and combat sports", "武道・格闘技"),
  other: l3("其他運動", "Other sports", "その他の競技"),
  multi: l3("多項運動（社區運動會等）", "Multi-sport (community games…)", "複数競技（コミュニティゲーム等）"),
};

export const IE_FILL_SPECS: readonly PhLayerSpec<IeFillKey>[] = [
  {
    key: "ieNavMarks", file: "ie_nav_marks.pmtiles", sourceId: "ie-nav-marks", srcMinzoom: 4, srcMaxzoom: 14, color: NAV_COLORS.lighthouse, count: 165,
    parts: [point("ie-nav-marks-circle", "marks", propGetter("kind"))],
    cats: [cat("lighthouse", NAV_COLORS.lighthouse, NAV.lighthouse), cat("buoy", NAV_COLORS.buoy, NAV.buoy), cat("beacon", NAV_COLORS.beacon, NAV.beacon)],
    title: { props: ["name"], fallback: l3("助航標記", "Navigation mark", "航路標識") },
    fields: [
      { prop: "kind", label: l3("類型", "Kind", "種類"), map: NAV },
      { prop: "type_raw", label: l3("來源類型（原文）", "Source type", "出典の種別"), kind: "code" },
      { prop: "lit", label: l3("有無燈", "Light", "灯"), map: LIT },
      ...PLACE,
    ],
    legendNotes: [
      l3("愛爾蘭燈塔委員會（Irish Lights）管理的 165 處助航標記：燈塔 53、浮標 100、燈標 12（6 有燈、6 無燈）；只含共和國，北愛爾蘭的標記已剔除（英國圖層「燈塔與助航標記」涵蓋）", "165 aids to navigation managed by the Commissioners of Irish Lights: 53 lighthouses, 100 buoys, 12 beacons (6 lit, 6 unlit); Republic only, Northern Ireland marks are removed (covered by the UK layer)", "アイルランド灯台委員会（Irish Lights）が管理する航路標識 165（灯台 53、ブイ 100、ビーコン 12［灯付き 6・灯なし 6］）。共和国のみで、北アイルランドの標識は除外（英国の層が対象）"),
      l3("只含 Irish Lights 管理者；各港務局與地方政府管理的助航設施不在內。不可用於航行", "Irish Lights marks only; those run by port companies and local authorities are not included. Not for navigation", "Irish Lights の管理分のみ。港湾会社や自治体が管理する標識は含まない。航海には使えない"),
      l3("原發布端連線逾時，改用同一資料的公開鏡像", "The original publisher was unreachable, so a public mirror of the same dataset is used", "公開元に接続できなかったため、同一データの公開ミラーを使用"),
    ],
    popupNotes: [missing("name", "名稱", "Name", "名称"), noLa],
    sourceOrg: "Commissioners of Irish Lights（National Marine Planning Framework 鏡像）", sourceUrl: "https://www.irishlights.ie/",
    license: CC_BY_L, fetchedAt: AT, opacity: 0.9, loading: loading("燈塔與助航標記", "navigation marks", "航路標識"),
  },
  {
    key: "ieMarineObsStations", file: "ie_marine_obs_stations.pmtiles", sourceId: "ie-marine-obs-stations", srcMinzoom: 4, srcMaxzoom: 14, color: MARINE_COLORS.tide_gauge, count: 41,
    parts: [point("ie-marine-obs-stations-circle", "stations", propGetter("network"), { hollow: { when: ["==", ["to-string", ["get", "recent"]], "no"], js: (p) => p.recent === "no", label: RECENT.no } })],
    cats: [cat("tide_gauge", MARINE_COLORS.tide_gauge, NETWORK.tide_gauge), cat("weather_buoy", MARINE_COLORS.weather_buoy, NETWORK.weather_buoy), cat("wave_buoy", MARINE_COLORS.wave_buoy, NETWORK.wave_buoy)],
    title: { props: ["name"], fallback: l3("海洋觀測站", "Marine observation station", "海洋観測所") },
    fields: [
      { prop: "network", label: l3("站網", "Network", "観測網"), map: NETWORK },
      { prop: "observes", label: l3("觀測項目", "Observes", "観測項目") },
      { prop: "recent", label: l3("近 30 天是否有觀測", "Observed in the last 30 days", "直近 30 日の観測"), map: YESNO },
      { prop: "first_obs", label: l3("最早觀測日", "First observation", "最初の観測日") },
      { prop: "last_obs", label: l3("最晚觀測日", "Latest observation", "最新の観測日") },
      { prop: "n_sensors", label: l3("合併感測器數", "Sensors merged", "統合したセンサー数"), kind: "num" },
      ...PLACE,
    ],
    legendNotes: [
      l3("Marine Institute 的潮位站、氣象浮標、波浪浮標共 41 站（潮位站 21、氣象浮標 9、波浪浮標 11）；只有站點位置、觀測項目與最早、最晚觀測日，沒有觀測值", "41 stations of the Marine Institute: 21 tide gauges, 9 weather buoys, 11 wave buoys; only positions, observed items and first and latest observation dates, no observed values", "海洋研究所の観測所 41（検潮所 21、気象ブイ 9、波浪ブイ 11）。位置・観測項目・最初と最新の観測日のみで、観測値は含まない"),
      l3("空心點＝近 30 天（以 2026-12-15 計）沒有觀測：潮位站 1、氣象浮標 5、波浪浮標 11；歷史站與已停用站也在內", "Hollow dot = no observation in the last 30 days (as of 2026-12-15): 1 tide gauge, 5 weather buoys, 11 wave buoys; historic and retired stations are included", "中空の点＝直近 30 日（2026-12-15 時点）に観測なし：検潮所 1、気象ブイ 5、波浪ブイ 11。過去の観測所・廃止観測所も含む"),
      l3("同一站網 100 公尺內的感測器合併為一站；波浪浮標座標取最晚一筆觀測位置", "Sensors of the same network within 100 m are merged into one station; wave buoy positions use the latest observed position", "同一観測網で 100 m 以内のセンサーは 1 観測所に統合。波浪ブイの座標は最新観測位置"),
    ],
    popupNotes: [noLa],
    sourceOrg: "Marine Institute, Ireland（ERDDAP）", sourceUrl: "https://erddap.marine.ie/erddap/index.html",
    license: CC_BY_L, fetchedAt: AT, opacity: 0.9, loading: loading("海洋觀測站", "marine observation stations", "海洋観測所"),
  },
  {
    key: "ieFerryOsm", file: "ie_ferry_osm.pmtiles", sourceId: "ie-ferry-osm", srcMinzoom: 4, srcMaxzoom: 12, color: FERRY_COLORS.ie_wales, count: 13,
    parts: [line("ie-ferry-osm-line", "routes", propGetter("route_class"), { lineWidth: { domestic: [1.8, 2.8], ie_ni: [1.8, 2.8], ie_wales: [2.2, 3.2], ie_fr: [2.2, 3.2] } })],
    cats: [cat("ie_wales", FERRY_COLORS.ie_wales, ROUTE_CLASS.ie_wales), cat("ie_fr", FERRY_COLORS.ie_fr, ROUTE_CLASS.ie_fr), cat("ie_ni", FERRY_COLORS.ie_ni, ROUTE_CLASS.ie_ni), cat("domestic", FERRY_COLORS.domestic, ROUTE_CLASS.domestic)],
    dashLabel: null,
    title: { props: ["name"], fallback: l3("渡輪航線", "Ferry route", "フェリー航路") },
    fields: [
      { prop: "route_class", label: l3("航線類別", "Route class", "航路区分"), map: ROUTE_CLASS },
      { prop: "operator", label: l3("營運者", "Operator", "運営者") },
      { prop: "from", label: l3("起點", "From", "起点") },
      { prop: "to", label: l3("終點", "To", "終点") },
      { prop: "duration", label: l3("航行時間（時:分）", "Duration (h:mm)", "所要時間（時:分）"), kind: "code" },
      { prop: "vehicles", label: l3("載運車輛", "Vehicles", "車両"), map: YESNO },
      { prop: "n_records", label: l3("合併的方向數", "Directions merged", "統合した方向数"), kind: "num" },
      { prop: "osm_id", label: l3("OSM 編號", "OSM id", "OSM ID"), kind: "code" },
    ],
    legendNotes: [
      l3("OpenStreetMap 的渡輪航線 13 條：國內 5、威爾斯 5、北愛 2、法國 1；往返同路徑已合併，跨海航線整條保留（含威爾斯、法國那一端）", "13 OpenStreetMap ferry routes: 5 domestic, 5 to Wales, 2 to Northern Ireland, 1 to France; identical two-way paths are merged and cross-sea routes are kept whole (including the Welsh and French ends)", "OpenStreetMap のフェリー航路 13（国内 5、ウェールズ 5、北アイルランド 2、フランス 1）。往復の同一経路は統合し、海を渡る航路は全線を残す（ウェールズ・フランス側を含む）"),
      l3("類別依航線 3 公里內碰到的地區判定；只收一端在愛爾蘭共和國的航線，英國境內航線不收。與英國圖層「渡輪航線（OSM）」的跨海航線（如 Fishguard–Rosslare）路徑相同、各自獨立", "Classes come from the regions within 3 km of the route; only routes with an end in the Republic are included, UK-internal routes are not. Cross-sea routes (e.g. Fishguard–Rosslare) are identical to those in the UK ferry layer and independent of it", "区分は航路の 3 km 以内にある地域で判定。共和国に端がある航路のみ収録し、英国内の航路は含まない。海を渡る航路（例：Fishguard–Rosslare）は英国の「フェリー航路」層と同じ経路で、互いに独立"),
      l3("航線是 OSM 志工畫的示意路徑，不等於實際航跡；OSM 沒有建成航線關聯的渡輪不會出現", "Routes are schematic paths drawn by OSM volunteers, not actual tracks; ferries without an OSM route relation do not appear", "航路は OSM ボランティアが描いた概略経路で、実際の航跡ではない。OSM に航路リレーションがないフェリーは表示されない"),
    ],
    popupNotes: [missing("name", "名稱", "Name", "名称"), missing("operator", "營運者", "Operator", "運営者")],
    sourceOrg: "OpenStreetMap contributors", sourceUrl: "https://www.openstreetmap.org/copyright", license: ODBL_L, fetchedAt: AT, opacity: 0.85, loading: loading("渡輪航線", "ferry routes", "フェリー航路"),
  },
  {
    key: "ieFrsBenefitingAreas", file: "ie_frs_benefiting_areas.pmtiles", sourceId: "ie-frs-benefiting-areas", srcMinzoom: 4, srcMaxzoom: 13, color: FRS_COLORS.no, count: 133,
    parts: [fill("ie-frs-benefiting-areas-fill", "areas", propGetter("intervention"), { fillOpacity: 0.7, lowZoomHalo: { maxzoom: 9, width: [5, 4], blur: [2, 1.5], opacity: 1 } })],
    cats: [cat("no", FRS_COLORS.no, FRS_INT.no), cat("yes", FRS_COLORS.yes, FRS_INT.yes)],
    title: { props: ["name"], fallback: l3("防洪計畫受益區", "Flood relief scheme benefiting area", "洪水対策の受益区域") },
    fields: [
      { prop: "scheme", label: l3("防洪計畫", "Scheme", "計画") },
      { prop: "intervention", label: l3("是否需要人為介入", "Human intervention", "人の介入"), map: FRS_INT },
      { prop: "demountable_defences", label: l3("可拆式防洪牆", "Demountable defences", "可搬式防水壁"), map: YESNO },
      { prop: "flood_gates", label: l3("閘門", "Flood gates", "水門"), map: YESNO },
      { prop: "penstocks", label: l3("大型閘板", "Penstocks", "ペンストック"), map: YESNO },
      { prop: "flood_warning_system", label: l3("預警系統", "Flood warning system", "洪水警報システム"), map: YESNO },
      { prop: "sop", label: l3("SOP 欄位值（來源未說明意義）", "SOP value (meaning not documented)", "SOP 値（出典に定義なし）"), kind: "num" },
      ...PLACE,
    ],
    legendNotes: [
      l3("OPW（公共工程局）防洪計畫完成後受益的範圍 133 面、37 項計畫；需人為介入（可拆式防洪牆、預警系統、閘門、大型閘板擇一以上）33 面、不需 100 面", "133 areas of 37 OPW flood relief schemes that benefit from the works; 33 need human intervention (demountable defences, warning system, gates or penstocks), 100 do not", "OPW（公共事業庁）の洪水対策で効果が及ぶ範囲 133 面（37 計画）。人の介入が必要（可搬式防水壁・警報・水門・ペンストック）33 面、不要 100 面"),
      l3("這是工程完成後的受益範圍，不是淹水潛勢或歷史淹水範圍；SOP 欄來源沒有說明，原樣保留、不解讀", "These are areas that benefit once works are in place, not flood hazard or historic flood extent; the SOP column is undocumented and kept as is", "工事完了後の受益範囲であり、浸水想定や過去の浸水範囲ではない。SOP 列は出典に説明がなく、そのまま保持"),
    ],
    popupNotes: [noLa],
    sourceOrg: "Office of Public Works (OPW)", sourceUrl: "https://data.gov.ie/dataset/opw-frs-benefiting-areas",
    license: CC_BY_L, fetchedAt: AT, opacity: 0.75, dashLabel: null, loading: loading("防洪計畫受益區", "flood relief benefiting areas", "洪水対策の受益区域"),
  },
  {
    key: "ieDrainageDistricts", file: "ie_drainage_districts.pmtiles", sourceId: "ie-drainage-districts", srcMinzoom: 4, srcMaxzoom: 13, color: DD_COLORS.channel, count: 3_393,
    parts: [
      line("ie-drainage-districts-channels", "channels", constGetter("channel"), { lineWidth: { channel: [1.6, 2.6] } }),
      line("ie-drainage-districts-embankments", "embankments", constGetter("embankment"), { lineWidth: { embankment: [2.2, 3.4] } }),
    ],
    cats: [
      cat("channel", DD_COLORS.channel, l3("排水區渠道", "Drainage district channel", "排水区の水路"), { parts: ["ie-drainage-districts-channels"] }),
      cat("embankment", DD_COLORS.embankment, l3("排水區堤防", "Drainage district embankment", "排水区の堤防"), { parts: ["ie-drainage-districts-embankments"] }),
    ],
    dashLabel: null,
    title: { props: ["scheme"], fallback: l3("排水區", "Drainage district", "排水区") },
    fields: [
      { prop: "scheme", label: l3("排水區", "Drainage district", "排水区") },
      { prop: "kind", label: l3("堤防類型", "Embankment type", "堤防の種類"), map: EMB_KIND },
      { prop: "ref", label: l3("渠道編號", "Channel reference", "水路番号"), kind: "code" },
      { prop: "source_sheet", label: l3("來源圖幅", "Source sheet", "出典図幅"), kind: "code" },
      { prop: "comment", label: l3("備註（原文）", "Comment (source text)", "備考（原文）") },
      ...PLACE,
    ],
    legendNotes: [
      l3("OPW 排水區（Drainage District）工程：渠道 3,251 段共約 4,626 公里，堤防 142 段共約 149 公里（堤防 138、截水溝 2、擋牆 2）", "OPW Drainage District works: 3,251 channel segments (about 4,626 km) and 142 embankment segments (about 149 km: 138 embankments, 2 catch drains, 2 barrier walls)", "OPW 排水区（Drainage District）の工事：水路 3,251 区間（約 4,626 km）、堤防 142 区間（約 149 km。堤防 138、集水溝 2、防壁 2）"),
      l3("排水區是 1842 至 1930 年代辦理的工程，與 1945、1995 年的幹線排水計畫（圖層「幹線排水計畫」）是不同系統，不重疊；不含受益土地範圍", "Drainage Districts are works carried out from 1842 into the 1930s and are a separate system from the 1945 and 1995 Arterial Drainage Schemes (the Arterial Drainage layer), so they do not overlap; benefited-land areas are not included", "排水区は 1842 年から 1930 年代にかけての工事で、1945・1995 年の幹線排水計画（「幹線排水計画」層）とは別系統で重複しない。受益地の範囲は含まない"),
    ],
    popupNotes: [],
    sourceOrg: "Office of Public Works (OPW)", sourceUrl: "https://data.gov.ie/dataset/drainage-district-channels",
    license: CC_BY_L, fetchedAt: AT, opacity: 0.85, loading: loading("排水區渠道與堤防", "drainage districts", "排水区"),
  },
  {
    key: "ieHeritageTrees", file: "ie_heritage_trees.pmtiles", sourceId: "ie-heritage-trees", srcMinzoom: 4, srcMaxzoom: 14, color: TREE_COLORS.exceptional, count: 718,
    parts: [point("ie-heritage-trees-circle", "trees", treeGetter, { small: true, lowZoomPoint: { zoom: [6, 11], radius: 0.9, opacity: 0.9, stroke: 0.5 } })],
    cats: [
      cat("exceptional", TREE_COLORS.exceptional, TREE_TYPE.exceptional), cat("curiosity", TREE_COLORS.curiosity, TREE_TYPE.curiosity), cat("character", TREE_COLORS.character, TREE_TYPE.character),
      cat("named", TREE_COLORS.named, TREE_TYPE.named), cat("landmark", TREE_COLORS.landmark, TREE_TYPE.landmark),
      { id: "other", values: ["other"], color: GREY, label: TREE_TYPE.other },
    ],
    title: { props: ["taxon"], fallback: l3("老樹", "Heritage tree", "古木") },
    fields: [
      { prop: "taxon", label: l3("學名", "Taxon", "学名") },
      { prop: "variety", label: l3("品種", "Variety", "品種") },
      { prop: "heritage_type", label: l3("價值類型", "Heritage type", "価値の種類"), map: TREE_TYPE },
      { prop: "category", label: l3("類別（原文）", "Category (source)", "区分（原文）"), kind: "code" },
      { prop: "form", label: l3("樹形（原文）", "Form (source)", "樹形（原文）"), kind: "code" },
      { prop: "age_range", label: l3("估計樹齡（原文）", "Age range (source)", "推定樹齢（原文）"), kind: "code" },
      { prop: "site", label: l3("所在地點", "Site", "所在地") },
      { prop: "survey_date", label: l3("調查日", "Survey date", "調査日") },
      { prop: "grid_ref", label: l3("方格參考", "Grid reference", "グリッド参照"), kind: "code" },
      ...PLACE,
    ],
    legendNotes: [
      l3("2009 年調查的具生物、文化、生態或歷史價值的樹 718 筆（愛爾蘭共和國；北愛 6 筆已剔除）；座標精度 100 公尺", "718 trees of biological, cultural, ecological or historic value from the 2009 survey (Republic of Ireland; 6 in Northern Ireland removed); positions are accurate to 100 m", "2009 年の調査による生物・文化・生態・歴史的価値のある木 718 本（アイルランド共和国。北アイルランドの 6 本は除外）。座標精度は 100 m"),
      l3("多數老樹在私人土地上，來源提醒進入前須取得許可；沒有樹冠、樹高與健康狀態。「其他或未分類」含來源未分類的 56 筆", "Most trees are on private land and the source asks visitors to get permission first; there is no crown, height or health data. \"Other or unclassified\" includes 56 trees the source left unclassified", "多くは私有地にあり、立ち入りには許可が必要と出典が注記。樹冠・樹高・健康状態はない。「その他・未分類」には出典が未分類とした 56 本を含む"),
    ],
    popupNotes: [missing("variety", "品種", "Variety", "品種")],
    sourceOrg: "National Biodiversity Data Centre／Tree Council of Ireland", sourceUrl: "https://data.gov.ie/dataset/heritage-trees-of-ireland",
    license: CC_BY_L, fetchedAt: AT, opacity: 0.9, loading: loading("老樹", "heritage trees", "古木"),
  },
  {
    key: "ieSportsClubs", file: "ie_sports_clubs.pmtiles", sourceId: "ie-sports-clubs", srcMinzoom: 4, srcMaxzoom: 14, color: CLUB_COLORS.gaelic, count: 7_533,
    parts: [point("ie-sports-clubs-circle", "clubs", propGetter("sport_group"), { small: true, lowZoomPoint: { zoom: [6, 11], radius: 0.55, opacity: 0.75, stroke: 0 } })],
    cats: (Object.keys(CLUB_COLORS) as (keyof typeof CLUB_COLORS)[]).map((id) => cat(id, CLUB_COLORS[id], SPORT[id])),
    title: { props: ["name"], fallback: l3("運動社團", "Sports club", "スポーツクラブ") },
    fields: [
      { prop: "sport_group", label: l3("運動類型", "Sport group", "競技区分"), map: SPORT },
      { prop: "activity", label: l3("運動項目（原文）", "Activities (source)", "種目（原文）") },
      { prop: "n_activities", label: l3("項目數（5 項以上只記筆數）", "Number of activities (counted when 5 or more)", "種目数（5 種目以上は件数のみ）"), kind: "num" },
      { prop: "affiliation", label: l3("所屬協會", "Affiliation", "所属団体") },
      { prop: "members", label: l3("會員數（自填）", "Members (self-reported)", "会員数（自己申告）"), kind: "num" },
      { prop: "under18", label: l3("接受 18 歲以下會員", "Accepts under-18 members", "18 歳未満の会員を受け入れ"), map: YESNO },
      ...PLACE,
    ],
    legendNotes: [
      l3("Get Ireland Active 登錄的運動社團 7,533 筆（愛爾蘭共和國；北愛 963 筆已剔除）；一點一個社團，不是場館，場館見「運動活動地點」層", "7,533 sports clubs registered with Get Ireland Active (Republic of Ireland; 963 in Northern Ireland removed); one point per club, not per venue (venues are in the Activity locations layer)", "Get Ireland Active 登録のスポーツクラブ 7,533（アイルランド共和国。北アイルランドの 963 は除外）。1 点が 1 クラブで施設ではない（施設は「スポーツ活動地点」層）"),
      l3("社團地址、網站、描述不輸出（小社團的地址可能是個人住所）；點位為社團登錄的位置。運動類型由來源的類別欄歸納，含 6 類以上者歸為多項運動（400 筆，皆為社區運動會 National Community Games 登錄）；會員數為 0 者視為未填", "Club addresses, websites and descriptions are not output (a small club's address may be a private home); points are the registered club locations. Sport groups are derived from the source category field and clubs with 6 or more categories are Multi-sport (400, all National Community Games entries); a member count of 0 is treated as not filled in", "クラブの住所・ウェブサイト・説明は出力しない（小規模クラブの住所は私邸の場合がある）。点は登録位置。競技区分は出典のカテゴリ欄から集約し、6 区分以上は複数競技（400 件、すべて National Community Games の登録）。会員数 0 は未記入扱い"),
    ],
    popupNotes: [missing("members", "會員數", "Members", "会員数"), noLa],
    sourceOrg: "Sport Ireland（Get Ireland Active）", sourceUrl: "https://data.gov.ie/dataset/getirelandactive_clubs",
    license: CC_BY_L, fetchedAt: AT, opacity: 0.85, loading: loading("運動社團", "sports clubs", "スポーツクラブ"),
  },
  {
    key: "ieUasZones", file: "ie_uas_zones.pmtiles", sourceId: "ie-uas-zones", srcMinzoom: 4, srcMaxzoom: 13, color: UAS_COLORS.REQ_AUTHORIZATION, count: 72,
    parts: [fill("ie-uas-zones-fill", "zones", propGetter("type"), { fillOpacity: 0.45, lowZoomHalo: { maxzoom: 9, width: [4, 3], blur: [1.5, 1], opacity: 1 } })],
    cats: [cat("REQ_AUTHORIZATION", UAS_COLORS.REQ_AUTHORIZATION, UAS_TYPE.REQ_AUTHORIZATION), cat("CONDITIONAL", UAS_COLORS.CONDITIONAL, UAS_TYPE.CONDITIONAL), cat("NO_RESTRICTION", UAS_COLORS.NO_RESTRICTION, UAS_TYPE.NO_RESTRICTION)],
    dashLabel: null,
    title: { props: ["name"], fallback: l3("無人機空域", "UAS zone", "ドローン空域") },
    fields: [
      { prop: "type", label: l3("限制類型", "Restriction type", "制限の種類"), map: UAS_TYPE },
      { prop: "reason", label: l3("原因", "Reason", "理由"), map: UAS_REASON },
      { prop: "reason_note", label: l3("原因說明（原文）", "Reason note (source)", "理由の補足（原文）") },
      { prop: "lower_ft", label: l3("高度下限", "Lower limit", "下限高度"), kind: "num", unit: "ft" },
      { prop: "lower_ref", label: l3("下限起算", "Lower limit reference", "下限の基準"), map: REF },
      { prop: "upper_ft", label: l3("高度上限", "Upper limit", "上限高度"), kind: "num", unit: "ft" },
      { prop: "upper_ref", label: l3("上限起算", "Upper limit reference", "上限の基準"), map: REF },
      { prop: "message", label: l3("限制說明（原文，含適用時間）", "Restriction message (source, incl. applicable times)", "制限の説明（原文・適用時間を含む）") },
      { prop: "conditions", label: l3("條件（原文）", "Conditions (source)", "条件（原文）"), kind: "code" },
      { prop: "updated", label: l3("來源更新時間（UTC）", "Source updated (UTC)", "出典の更新（UTC）") },
      { prop: "zone_id", label: l3("空域編號", "Zone id", "空域 ID"), kind: "code" },
      ...PLACE,
    ],
    legendNotes: [
      l3("愛爾蘭航空局（IAA）公告的無人機空域限制 72 面（共和國範圍；來源 80 面：範圍外 4 面與有起訖日期的臨時空域 4 面不收）：需授權 64、有條件 7、無限制 1", "72 UAS geographical zones published by the Irish Aviation Authority (Republic only; of the 80 source zones, 4 outside the Republic and 4 temporary zones with start/end dates are left out): 64 need authorisation, 7 conditional, 1 unrestricted", "アイルランド航空局（IAA）公表のドローン空域 72（共和国内のみ。出典 80 のうち範囲外 4 と起訖日付きの臨時空域 4 は対象外）：許可必要 64、条件付き 7、制限なし 1"),
      l3("有起訖日期的臨時空域 3 筆不收（本快照不會自動更新），請查 IAA 公告", "3 temporary zones with start/end dates inside the Republic are not included (this snapshot does not update automatically); check the IAA notices", "起訖日付きの臨時空域 3 件は収録していません（このスナップショットは自動更新されません）。IAA の公示を確認してください"),
      l3("來源沒有標示授權（服務與項目頁、IAA 頁面皆無）；不可作為飛航依據，以 IAA 公告為準。資料擷取日 2026-12-15", "The source states no licence (neither the service, the item page nor the IAA page). Not for flight planning: the IAA notices prevail. Retrieved 2026-12-15", "出典にライセンス表示なし（サービス・項目ページ・IAA ページとも）。飛行の根拠にはならず、IAA の公示を優先。取得日 2026-12-15"),
      l3("適用時間（含逐日例外）寫在限制說明文字內，點選空域查看。高度單位為英尺，下限與上限各自標明起算基準", "Applicable times (including day-by-day exceptions) are in the restriction text, see the popup. Heights are in feet with their own reference", "適用時間（日ごとの例外を含む）は制限の説明文に記載（ポップアップ参照）。高度の単位はフィート、基準は上下限ごとに表示"),
    ],
    popupNotes: [missing("conditions", "條件", "Conditions", "条件"), noLa],
    sourceOrg: "Irish Aviation Authority (IAA)", sourceUrl: "https://services6.arcgis.com/BkChpeOzfjSW2tpl/arcgis/rest/services/Geozones_Ireland/FeatureServer/0",
    license: l3("來源未標示授權", "No licence stated by the source", "出典にライセンス表示なし"), fetchedAt: AT, opacity: 0.8, loading: loading("無人機空域", "UAS zones", "ドローン空域"),
  },
  {
    key: "iePostOfficesOsm", file: "ie_post_offices_osm.pmtiles", sourceId: "ie-post-offices-osm", srcMinzoom: 4, srcMaxzoom: 14, color: POST_COLORS.an_post, count: 795,
    parts: [point("ie-post-offices-osm-circle", "offices", propGetter("kind"), { small: true, lowZoomPoint: { zoom: [6, 11], radius: 0.8, opacity: 0.9, stroke: 0.4 } })],
    cats: [cat("an_post", POST_COLORS.an_post, POST_KIND.an_post), cat("other", POST_COLORS.other, POST_KIND.other)],
    title: { props: ["name"], fallback: l3("郵局", "Post office", "郵便局") },
    fields: [
      { prop: "kind", label: l3("類型", "Kind", "種類"), map: POST_KIND },
      { prop: "operator", label: l3("營運者", "Operator", "運営者") },
      { prop: "brand", label: l3("品牌", "Brand", "ブランド") },
      { prop: "opening_hours", label: l3("營業時間（OSM 原文）", "Opening hours (OSM)", "営業時間（OSM）"), kind: "code" },
      { prop: "osm_id", label: l3("OSM 編號", "OSM id", "OSM ID"), kind: "code" },
      ...PLACE,
    ],
    legendNotes: [
      l3("OpenStreetMap 志工標註的郵局 795 處（愛爾蘭共和國；北愛與英國郵局已剔除）：An Post 782、其他 13；只有名稱、營運者、品牌與營業時間，沒有電話、網站、地址", "795 post offices tagged by OpenStreetMap volunteers (Republic of Ireland; Northern Ireland and UK post offices removed): 782 An Post, 13 other; only name, operator, brand and opening hours, no phone, website or address", "OpenStreetMap のボランティアが付与した郵便局 795（アイルランド共和国。北アイルランドと英国の郵便局は除外）：An Post 782、その他 13。名称・運営者・ブランド・営業時間のみで、電話・ウェブサイト・住所はない"),
      l3("An Post 官方清單只有沒有授權的社群 CSV，所以改用 OSM（ODbL）；OSM 沒標的郵局不會出現，也不代表仍在營業", "The An Post list exists only as an unlicensed community CSV, so OSM (ODbL) is used; post offices not mapped in OSM do not appear, and a mapped one is not necessarily still open", "An Post の公式一覧はライセンスのない有志 CSV しかないため OSM（ODbL）を使用。OSM に載っていない郵便局は表示されず、載っていても営業中とは限らない"),
    ],
    popupNotes: [missing("name", "名稱", "Name", "名称"), missing("opening_hours", "營業時間", "Opening hours", "営業時間"), noLa],
    sourceOrg: "OpenStreetMap contributors", sourceUrl: "https://www.openstreetmap.org/copyright", license: ODBL_L, fetchedAt: AT, opacity: 0.85, loading: loading("郵局", "post offices", "郵便局"),
  },
];

const catOptions = (spec: PhLayerSpec<IeFillKey>) => spec.cats.map((c) => l3Option(c.id, c.label));
export const IE_FILL_PARAMS = Object.fromEntries(IE_FILL_SPECS.map((spec) => [spec.key, [
  categoryMultiSelect(spec.key, catOptions(spec)),
  opacitySlider(`${spec.key}Opacity`, spec.opacity ?? 0.85),
  ...(spec.parts.some((p) => p.geom === "point") ? [scaleSlider(`${spec.key}Scale`, 1)] : []),
]])) as Record<IeFillKey, LayerParamSpec[]>;
