/**
 * 加拿大補洞（2026-12-15）10 層規格：小船港、助航設施、海洋氣象站、充電站、聯邦污染場址、廢棄物場址、合流制溢流（CSO）系統、
 * NAPS 空品測站、長期水質站、關鍵礦物。併進 `CA_WAVE_SPECS`（caWavesLayers.ts）一起走加拿大規格引擎（畫法重用 usePhDataLayer）。
 * 資料、處理、查重與不做的項目見 taipei-gis-analytics `docs/topic-research/canada_opendata/fill_20261215/PLAN.md`、
 * `pipelines/misc/ca/fill_build.py` 與各 `_manifest.json`。
 * 只 `import type` caWavesLayers（它 import 本檔），輔助函式在此各寫一份，避免循環。
 * 配色：避開加拿大既有同主題色（交通：港口金；環境：NPRI 依產業群、污水廠、AQHI；礦業：礦場）。
 */
import type { L3, PhCat, PhCatGetter, PhField, PhNote, PhPart } from "../../data/intlLayerShared";
import type { CaWaveSpec } from "./caWavesLayers";

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const propGetter = (prop: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", prop], ""]], js: (p) => str(p[prop]) });
const constGetter = (id: string): PhCatGetter => ({ expr: ["to-string", id], js: () => id });
const cat = (id: string, color: string, label: L3, extra: Partial<PhCat> = {}, values: readonly string[] = [id]): PhCat => ({ id, values, color, label, ...extra });
const catMap = (cats: readonly PhCat[]): Record<string, L3> => Object.fromEntries(cats.flatMap((c) => c.values.map((v) => [v, c.label])));
const pt = (id: string, sourceLayer: string, minzoom: number, getter: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom, cat: getter, ...extra });
const loading = (zh: string, en: string): L3 => l3(`加拿大${zh}載入中`, `Loading Canada ${en}`, `カナダの${zh}を読み込み中`);

const AT = "2026-12-15";
const OGL_CA = "Open Government Licence – Canada";
const PROV: PhField = { prop: "province", label: l3("省區", "Province / territory", "州・準州") };
const CITY: PhField = { prop: "city", label: l3("城市", "City", "都市") };
const missing = (prop: string, zh: string, en: string, ja: string): PhNote => ({ text: l3(`${zh}：來源無資料`, `${en}: no data in the source`, `${ja}：出典にデータなし`), when: (p) => p[prop] == null });

/** n／13 省區有資料；`absent`（省區代碼）未涵蓋（不是沒有）。與 caWavesLayers 的 COVER 同措辭。 */
const COVER = (n: number, absent: readonly string[]): L3 => l3(
  `有資料的省區 ${n}／13；${absent.join("、")} 未涵蓋，不代表沒有`,
  `Data in ${n} of 13 provinces/territories; ${absent.join(", ")} not covered, not empty`,
  `データがある州・準州は 13 中 ${n}。${absent.join("・")} は未収録で、存在しないという意味ではない`,
);
const COVER_ALL = l3("13 省區都有資料", "All 13 provinces/territories covered", "13 州・準州すべて収録");

// ───── 小船港 ─────
const HARBOUR_CATS: readonly PhCat[] = [
  cat("core_fishing", "#2563eb", l3("核心漁港（Core Fishing）", "Core fishing harbour", "中核漁港（Core Fishing）")),
  cat("non_core_fishing", "#a855f7", l3("非核心漁港（Non-Core Fishing）", "Non-core fishing harbour", "非中核漁港（Non-Core Fishing）")),
  cat("recreational", "#14b8a6", l3("遊憩港（Recreational）", "Recreational harbour", "レクリエーション港（Recreational）")),
];

// ───── NAPS ─────
const NAPS_CATS: readonly PhCat[] = [
  cat("PE", "#3b82f6", l3("一般人口暴露（都市）", "General population exposure (urban)", "一般人口曝露（都市）")),
  cat("RB", "#10b981", l3("區域背景（市區外）", "Regional background (outside urban areas)", "地域バックグラウンド（都市域外）")),
  cat("T", "#f97316", l3("交通源影響", "Transportation-influenced", "交通源の影響")),
  cat("PS", "#ef4444", l3("固定污染源影響", "Point-source-influenced", "固定発生源の影響")),
];
const NAPS_CLOSED = ["==", ["to-string", ["coalesce", ["get", "status"], ""]], "closed"];
const NAPS_URBAN: Record<string, L3> = {
  LU: l3("大型都會區（人口 ≥ 10 萬）", "Large urban (population ≥ 100,000)", "大都市域（人口 10 万以上）"), MU: l3("中型都市（3–10 萬）", "Medium urban (30,000–99,999)", "中規模都市（3–10 万）"),
  SU: l3("小型都市（1,000–29,999）", "Small urban (1,000–29,999)", "小規模都市（1,000–29,999）"), NU: l3("非都市（人口 < 1,000）", "Non-urban (population < 1,000)", "非都市（人口 1,000 未満）"),
};
const STATUS_ACTIVE: Record<string, L3> = { active: l3("現役（無結束日期）", "Active (no end date)", "稼働中（終了日なし）"), closed: l3("已結束（歷史站）", "Closed (historical)", "終了（過去の局）") };

// ───── 水質站 ─────
const WQ_CATS: readonly PhCat[] = [
  cat("river", "#06b6d4", l3("河川", "River or stream", "河川"), {}, ["River Or Stream"]),
  cat("lake", "#6366f1", l3("湖泊與池塘", "Lake or pond", "湖沼・池"), {}, ["Lake", "Pond"]),
  cat("estuary", "#f59e0b", l3("河口", "Estuary", "河口"), {}, ["Estuary"]),
];

// ───── CSO ─────
const CSO_CATS: readonly PhCat[] = [
  cat("discharged", "#f97316", l3("該年有溢流（≥ 1 個溢流點）", "Overflowed that year (≥ 1 CSO point)", "当年に越流あり（越流点 1 以上）")),
  cat("none", "#38bdf8", l3("該年沒有溢流", "No overflow that year", "当年の越流なし")),
];

// ───── 充電站 ─────
const EV_CATS: readonly PhCat[] = [
  cat("odi_registry", "#22d3ee", l3("政府名冊站點（ODI，多未標功率與對象）", "Government registry stations (ODI; power and access mostly unstated)", "政府名簿の充電所（ODI、出力・利用対象は多くが未記載）")),
  cat("zevip_public", "#22c55e", l3("補助案：公共場所", "Funded: public places", "補助事業：公共の場")),
  cat("zevip_workplace", "#a78bfa", l3("補助案：職場（不對外）", "Funded: workplace (not public)", "補助事業：職場（非公開）")),
  cat("zevip_murb", "#f472b6", l3("補助案：多戶住宅（不對外）", "Funded: multi-unit residential (not public)", "補助事業：集合住宅（非公開）")),
  cat("zevip_fleet", "#fb923c", l3("補助案：車隊（不對外）", "Funded: fleet (not public)", "補助事業：フリート（非公開）")),
];
const EV_POWER: Record<string, L3> = {
  level2: l3("Level 2（交流）", "Level 2 (AC)", "レベル 2（交流）"), dc_20_49: l3("直流快充 20–49 kW", "DC fast 20–49 kW", "直流急速 20–49 kW"), dc_50_99: l3("直流快充 50–99 kW", "DC fast 50–99 kW", "直流急速 50–99 kW"),
  dc_100_199: l3("直流快充 100–199 kW", "DC fast 100–199 kW", "直流急速 100–199 kW"), dc_200: l3("直流快充 ≥ 200 kW", "DC fast ≥ 200 kW", "直流急速 200 kW 以上"),
};
const EV_ACCESS: Record<string, L3> = { public: l3("公共", "Public", "公共"), restricted: l3("限內部使用", "Restricted use only", "内部利用に限る") };

// ───── 廢棄物 ─────
const WASTE_CATS: readonly PhCat[] = [
  cat("landfill", "#b45309", l3("掩埋場（工程掩埋）", "Landfill (engineered)", "埋立地（管理型）"), {}, ["Engineered landfill"]),
  cat("dump", "#ef4444", l3("傾倒場", "Dump site", "投棄場"), {}, ["Dump", "Dump site", "Dump active"]),
  cat("treatment", "#8b5cf6", l3("廢棄物處理與處置設施", "Waste treatment and disposal facility", "廃棄物処理・処分施設"), {}, ["Waste Treatment and Disposal"]),
  cat("transfer", "#22c55e", l3("轉運站、物料回收、堆肥", "Transfer station, material recovery, compost", "中継施設・資源回収・堆肥化"), {}, ["Transfer station", "Material recovery", "Compost"]),
  cat("unspecified", "#94a3b8", l3("未細分的廢棄物設施（來源未標性質）", "Waste facility, type not specified in the source", "種別が未記載の廃棄物施設"), {}, ["Facility mixed"]),
];

// ───── FCSI ─────
const FCSI_CATS: readonly PhCat[] = [
  cat("active", "#ef4444", l3("現行場址", "Active site", "現行の場所")),
  cat("suspected", "#f59e0b", l3("疑似場址", "Suspected site", "疑いのある場所")),
  cat("closed", "#64748b", l3("已結案場址", "Closed site", "処理済みの場所")),
];
const FCSI_PRIORITY: Record<string, L3> = {
  "1": l3("高優先處理", "High priority for action", "高優先"), "2": l3("中優先處理", "Medium priority for action", "中優先"), "3": l3("低優先處理", "Low priority for action", "低優先"),
  N: l3("非優先", "Not a priority for action", "優先度なし"), I: l3("資料不足", "Insufficient information", "情報不足"),
};

// ───── 助航設施 ─────
const NAV_CATS: readonly PhCat[] = [
  cat("light", "#fbbf24", l3("航行燈", "Navigation light", "航路灯")),
  cat("beacon", "#c084fc", l3("航行標（無燈）", "Navigation beacon", "航路標識（灯なし）")),
];

// ───── 關鍵礦物 ─────
const CRIT_CATS: readonly PhCat[] = [
  cat("advanced_exploration", "#a78bfa", l3("進階探勘案", "Advanced exploration project", "高度探査プロジェクト")),
  cat("mine", "#f97316", l3("礦場與其他生產據點", "Mine or other primary producing site", "鉱山・その他の一次生産地")),
  cat("advanced_processing", "#22d3ee", l3("進階加工案", "Advanced processing project", "高度加工プロジェクト")),
  cat("processing", "#34d399", l3("加工設施", "Processing facility", "加工施設")),
];

export const CA_FILL_SPECS: readonly CaWaveSpec[] = [
  {
    key: "caSmallCraftHarbours", file: "ca_small_craft_harbours.pmtiles", sourceId: "ca-small-craft-harbours", srcMinzoom: 3, srcMaxzoom: 12, color: "#2563eb", count: 1015,
    parts: [pt("ca-small-craft-harbours-circle", "ca_small_craft_harbours", 3, propGetter("harbour_type"))],
    cats: HARBOUR_CATS,
    title: { props: ["name"], fallback: l3("小船港", "Small craft harbour", "小型船舶港") },
    fields: [{ prop: "harbour_type", label: l3("港型", "Harbour type", "港の種別"), map: catMap(HARBOUR_CATS) }, { prop: "managed_by", label: l3("管理機關", "Managed by", "管理者") }, PROV],
    legendNotes: [
      l3("DFO 小船港名冊 1,015 處（官方檔，資料集頁 2026-03-24 更新）；管理者多為港務協會（Harbour Authority）", "DFO Small Craft Harbours list: 1,015 harbours (official file, dataset page updated 2026-03-24); most are run by Harbour Authorities", "DFO 小型船舶港名簿 1,015 港（公式ファイル、データセットページ 2026-03-24 更新）。管理者の多くは港湾協会（Harbour Authority）"),
      l3("約 97% 與「機場與港口」層的港口同位置（100 m 內）；本層多出港型與管理機關，兩層同時開啟時點會重疊", "About 97% sit within 100 m of a port in the Airports & Ports layer; this layer adds harbour type and manager, so points overlap when both are on", "約 97% は「空港と港」レイヤーの港と 100 m 以内で重なる。本レイヤーは港の種別と管理者を追加するため、両方を表示すると点が重なる"),
      COVER(12, ["YT"]),
    ],
    popupNotes: [],
    sourceOrg: "Fisheries and Oceans Canada, Small Craft Harbours Locations and Information", sourceUrl: "https://open.canada.ca/data/en/dataset/262451e7-6416-47b5-8453-f31d212ea657", license: OGL_CA,
    fetchedAt: AT, loading: loading("小船港", "small craft harbours"),
  },
  {
    key: "caNavAids", file: "ca_nav_aids.pmtiles", sourceId: "ca-nav-aids", srcMinzoom: 4, srcMaxzoom: 13, color: "#fbbf24", count: 2165,
    parts: [pt("ca-nav-aids-circle", "ca_nav_aids", 4, propGetter("kind"), { small: true })],
    cats: NAV_CATS,
    title: { props: [], fallback: l3("助航設施", "Aid to navigation", "航路標識"), fallbackBy: { prop: "kind", map: catMap(NAV_CATS) } },
    fields: [{ prop: "kind", label: l3("類型", "Type", "種別"), map: catMap(NAV_CATS) }, { prop: "source_year", label: l3("原圖年份", "Source map year", "原図の年"), kind: "year" }, PROV],
    legendNotes: [
      l3("取自 NRCan CanVec 50K 地形圖資料庫：只有航行燈與航行標兩類，沒有浮標；位置年代為 1949–2002 年、多數在 1970–1990 年代（見原圖年份），不是海岸防衛隊現行燈標表，不可用於航行", "From NRCan CanVec 50K topographic data: lights and beacons only, no buoys; positions date from 1949–2002, mostly the 1970s–1990s (see source map year). Not the Coast Guard's current list of lights; not for navigation", "NRCan CanVec 50K 地形図データ：航路灯と航路標識のみでブイは含まない。位置は 1949〜2002 年、多くは 1970〜1990 年代（原図の年を参照）。沿岸警備隊の現行灯台表ではなく、航行には使えない"),
      l3("50K 圖幅涵蓋不均，北極島嶼與北方海岸多數圖幅未收，點少不代表沒有", "50K sheet coverage is uneven; many northern and Arctic sheets are absent, so few points do not mean none", "50K 図郭の収録は均一でなく、北極圏・北部沿岸の多くが未収録。点が少なくても存在しないとは限らない"),
    ],
    popupNotes: [],
    sourceOrg: "Natural Resources Canada, CanVec Series – Transport Features (50K, navigational_aid)", sourceUrl: "https://open.canada.ca/data/en/dataset/2dac78ba-8543-48a6-8f07-faeef56f9895", license: OGL_CA,
    fetchedAt: AT, loading: loading("助航設施", "aids to navigation"),
  },
  {
    key: "caMarineWeatherStations", file: "ca_marine_weather_stations.pmtiles", sourceId: "ca-marine-weather-stations", srcMinzoom: 2, srcMaxzoom: 10, color: "#0284c7", count: 42,
    parts: [pt("ca-marine-weather-stations-circle", "ca_marine_weather_stations", 2, constGetter("station"))],
    cats: [cat("station", "#0284c7", l3("海洋氣象站與浮標（自動站）", "Marine weather station or buoy (automatic)", "海洋気象局・ブイ（自動観測）"))],
    title: { props: ["name_en"], fallback: l3("海洋氣象站", "Marine weather station", "海洋気象局") },
    fields: [{ prop: "wmo_id", label: l3("WMO 站號", "WMO ID", "WMO 局番号"), kind: "code" }, PROV],
    legendNotes: [
      l3("ECCC SWOB 海洋氣象站名冊 42 處（沿岸、大湖與離岸）；只有站點，不含即時觀測值", "ECCC SWOB marine station list: 42 stations (coastal, Great Lakes, offshore); locations only, no live observations", "ECCC SWOB 海洋観測局名簿 42 局（沿岸・五大湖・沖合）。位置のみでリアルタイム値は含まない"),
      l3("站點屬性寫「All rights reserved」，MSC 開放資料另以 ECCC Data Services End-use Licence 授權（可商用、須署名）；兩者並存，使用前請自行確認", "Station attributes say \"All rights reserved\" while MSC open data is licensed under the ECCC Data Services End-use Licence (commercial use allowed, attribution required); both are shown, check before reuse", "局の属性には「All rights reserved」とあり、MSC オープンデータは ECCC Data Services End-use Licence（商用可・要クレジット）で提供。両方を併記しているので再利用前に確認すること"),
      l3("沿岸與離岸站不歸省，不列涵蓋比例；站名未標示浮標或燈塔站，不自行分類", "Coastal and offshore stations are not assigned to a province, so no coverage share is given; the source does not mark buoys or light stations, so no type is inferred", "沿岸・沖合の局は州に属さないため、収録率は示さない。出典がブイか灯台局かを示さないため分類しない"),
    ],
    popupNotes: [],
    sourceOrg: l3("Environment and Climate Change Canada, MSC GeoMet（swob-marine-stations）", "Environment and Climate Change Canada, MSC GeoMet (swob-marine-stations)", "Environment and Climate Change Canada, MSC GeoMet（swob-marine-stations）"),
    sourceUrl: "https://api.weather.gc.ca/collections/swob-marine-stations", license: l3("ECCC Data Services End-use Licence（可商用、須署名；站點屬性另寫 All rights reserved）", "ECCC Data Services End-use Licence (commercial use allowed, attribution required; station attributes also say All rights reserved)", "ECCC Data Services End-use Licence（商用可・要クレジット。局の属性には All rights reserved の記載もあり）"),
    fetchedAt: AT, loading: loading("海洋氣象站", "marine weather stations"),
  },
  {
    key: "caEvCharging", file: "ca_ev_charging.pmtiles", sourceId: "ca-ev-charging", srcMinzoom: 3, srcMaxzoom: 13, color: "#22c55e", count: 11046,
    parts: [pt("ca-ev-charging-circle", "ca_ev_charging", 3, propGetter("cat"), { small: true, lowZoomPoint: { zoom: [4, 9], radius: 0.7, opacity: 0.6, stroke: 0 } })],
    cats: EV_CATS,
    title: { props: [], fallback: l3("充電站", "EV charging station", "EV 充電所"), fallbackBy: { prop: "cat", map: catMap(EV_CATS) } },
    fields: [{ prop: "cat", label: l3("來源與用途", "Source and use", "出典と用途"), map: catMap(EV_CATS) }, { prop: "power", label: l3("最高功率級別", "Highest power class", "最大出力区分"), map: EV_POWER },
      { prop: "ports", label: l3("連接埠數", "Ports", "ポート数"), kind: "num" }, { prop: "access", label: l3("使用限制", "Access", "利用制限"), map: EV_ACCESS },
      { prop: "program", label: l3("補助計畫", "Funding programme", "補助プログラム"), kind: "code" }, { prop: "open_year", label: l3("啟用年（最早）", "Opened (earliest)", "開設年（最古）"), kind: "year" },
      { prop: "provider", label: l3("名冊提供機關", "Registry provider", "名簿提供機関") }, CITY, PROV],
    legendNotes: [
      l3("兩個來源合併：StatCan ODI 的政府名冊站點 2,712（QC 2,524、ON 100、BC 88）＋NRCan ZEVIP／EVAFIDI／CHRI 補助案（2026-04-01 版）；不是全國全量", "Two sources merged: StatCan ODI government registries (2,712 stations: QC 2,524, ON 100, BC 88) plus NRCan ZEVIP/EVAFIDI/CHRI funded projects (2026-04-01 edition); not a full national census", "二つの出典を統合：StatCan ODI の政府名簿 2,712 所（QC 2,524・ON 100・BC 88）と NRCan ZEVIP／EVAFIDI／CHRI の補助事業（2026-04-01 版）。全国の全数ではない"),
      l3("補助案同座標同用途的列已合併成一站；與 ODI 站點 30 m 內視為同一站（261 站，留 ODI 點並標示補助計畫）", "Funded rows at the same coordinates and use are merged into one site; those within 30 m of an ODI station count as the same station (261, ODI point kept and marked with the programme)", "同一座標・同一用途の補助事業の行は 1 か所に統合。ODI の所から 30 m 以内は同一所とみなした（261 か所、ODI の点を残し補助事業を表示）"),
      l3("只有「補助案：公共場所」是對外開放；職場、多戶住宅、車隊不對外。CNG、氫氣補助 31 列不是充電，未收；申請人名稱與地址不輸出", "Only \"Funded: public places\" are open to the public; workplace, multi-unit residential and fleet sites are not. 31 CNG/hydrogen rows are not charging and are excluded; applicant names and addresses are not shown", "一般に開放されているのは「補助事業：公共の場」のみ。職場・集合住宅・フリートは非公開。CNG・水素の 31 行は充電ではないため除外。申請者名と住所は表示しない"),
      COVER(12, ["NU"]),
    ],
    popupNotes: [missing("ports", "連接埠數", "Ports", "ポート数")],
    sourceOrg: "Statistics Canada, Open Database of Infrastructure v2 (low_carbon); Natural Resources Canada, ZEVIP/EVAFIDI/CHRI funded projects", sourceUrl: "https://open.canada.ca/data/en/dataset/706a6d1a-df8e-40e3-8e0c-94211025c528", license: OGL_CA,
    fetchedAt: AT, loading: loading("充電站", "EV charging stations"),
  },
  {
    key: "caFederalContaminatedSites", file: "ca_fcsi_sites.pmtiles", sourceId: "ca-fcsi-sites", srcMinzoom: 3, srcMaxzoom: 12, color: "#ef4444", count: 23463,
    parts: [pt("ca-fcsi-sites-circle", "ca_fcsi_sites", 3, propGetter("status"), { small: true, lowZoomPoint: { zoom: [4, 9], radius: 0.6, opacity: 0.55, stroke: 0 } })],
    cats: FCSI_CATS,
    title: { props: ["name"], fallback: l3("聯邦污染場址", "Federal contaminated site", "連邦汚染サイト") },
    fields: [{ prop: "status", label: l3("現況", "Status", "状況"), map: catMap(FCSI_CATS) }, { prop: "priority", label: l3("處理優先序", "Priority for action", "対応の優先度"), map: FCSI_PRIORITY },
      { prop: "org", label: l3("申報機關", "Reporting organization", "報告機関") }, { prop: "reason", label: l3("聯邦參與原因", "Reason for federal involvement", "連邦が関与する理由") },
      { prop: "municipality", label: l3("市鎮", "Municipality", "市町村") }, { prop: "updated_year", label: l3("紀錄更新年", "Record updated", "記録更新年"), kind: "year" }, PROV],
    legendNotes: [
      l3("聯邦污染場址名錄（FCSI，2026-12-14 發布）共 24,433 筆，其中 23,463 筆有座標；無座標 924 筆與境外 46 筆未上圖，不合成座標", "Federal Contaminated Sites Inventory (published 2026-12-14): 24,433 records, 23,463 with coordinates; 924 without coordinates and 46 abroad are not drawn, and no coordinates are made up", "連邦汚染サイト一覧（FCSI、2026-12-14 公開）24,433 件のうち座標があるのは 23,463 件。座標なし 924 件と国外 46 件は描画せず、座標は補わない"),
      l3("現況：已結案 18,552、現行 3,905、疑似 1,006；處理優先序不是每筆都有（現行 83%、已結案 44%、疑似 0% 有填）", "Status: 18,552 closed, 3,905 active, 1,006 suspected; the priority is not filled for every record (83% of active, 44% of closed, 0% of suspected)", "状況：処理済み 18,552・現行 3,905・疑い 1,006。優先度は全件に付いておらず、現行 83%・処理済み 44%・疑い 0% のみ"),
      l3("只含聯邦管轄或責任的場址（含印第安法保留地），不是全國所有污染場址；污染物與經費不輸出", "Federal sites only (including Indian Act reserves), not every contaminated site in Canada; contaminants and expenditures are not shown", "連邦管轄・責任のサイトのみ（インディアン法の居留地を含む）で、全国のすべての汚染サイトではない。汚染物質と費用は表示しない"),
      COVER_ALL,
    ],
    popupNotes: [missing("priority", "處理優先序", "Priority", "優先度")],
    sourceOrg: "Treasury Board of Canada Secretariat, Federal Contaminated Sites Inventory", sourceUrl: "https://open.canada.ca/data/en/dataset/1d42f7b9-1549-40aa-8ac6-0e0302ff2902", license: OGL_CA,
    fetchedAt: AT, loading: loading("聯邦污染場址", "federal contaminated sites"),
  },
  {
    key: "caWasteSites", file: "ca_solid_waste_sites.pmtiles", sourceId: "ca-solid-waste-sites", srcMinzoom: 3, srcMaxzoom: 12, color: "#b45309", count: 6989,
    parts: [pt("ca-solid-waste-sites-circle", "ca_solid_waste_sites", 3, propGetter("detail"), { small: true, lowZoomPoint: { zoom: [4, 9], radius: 0.7, opacity: 0.6, stroke: 0 } })],
    cats: WASTE_CATS,
    title: { props: [], fallback: l3("廢棄物場址", "Waste site", "廃棄物施設"), fallbackBy: { prop: "detail", map: catMap(WASTE_CATS) } },
    fields: [{ prop: "detail", label: l3("類別", "Class", "区分"), map: catMap(WASTE_CATS) }, { prop: "status", label: l3("運轉狀態（來源原文）", "Operating status (source)", "稼働状況（出典）") },
      { prop: "provider", label: l3("名冊提供機關", "Registry provider", "名簿提供機関") }, CITY, PROV],
    legendNotes: [
      l3("StatCan ODI v2 整併各機關名冊；約 87% 來自 NRCan 且未標名稱與性質（列為「未細分」），運轉狀態多數沒填", "StatCan ODI v2 merges registries from many bodies; about 87% come from NRCan with no name or type (shown as \"not specified\") and most have no operating status", "StatCan ODI v2 が各機関の名簿を統合。約 87% は NRCan 由来で名称・種別なし（「未細分」として表示）、稼働状況もほとんど未記入"),
      l3("已剔除與「回收投放點（QC、MB）」層 50 m 內重複的 2,085 筆（MB 2,082、QC 3）；回收點請看該層", "2,085 records within 50 m of the Recycling Depots (QC, MB) layer were removed (MB 2,082, QC 3); see that layer for recycling points", "「リサイクル拠点（QC・MB）」レイヤーと 50 m 以内で重複する 2,085 件（MB 2,082・QC 3）を除外。リサイクル拠点はそちらを参照"),
      l3("名稱不輸出", "Names are not shown", "名称は表示しない"), COVER_ALL,
    ],
    popupNotes: [missing("status", "運轉狀態", "Status", "稼働状況")],
    sourceOrg: "Statistics Canada, Open Database of Infrastructure v2 (solid_waste)", sourceUrl: "https://www150.statcan.gc.ca/n1/pub/34-26-0003/342600032023001-eng.htm", license: OGL_CA,
    fetchedAt: AT, loading: loading("廢棄物場址", "waste sites"),
  },
  {
    key: "caCsoSystems", file: "ca_cso_systems.pmtiles", sourceId: "ca-cso-systems", srcMinzoom: 3, srcMaxzoom: 11, color: "#f97316", count: 844,
    parts: [pt("ca-cso-systems-circle", "ca_cso_systems", 3, propGetter("discharge_state"), { size: {
      prop: "cso_total", title: l3("圖示大小：系統的合流制溢流點總數", "Symbol size: total CSO points in the system", "記号の大きさ：システムの合流式越流点の総数"),
      bands: [{ min: 0, radius: 3, label: "1–2" }, { min: 3, radius: 4.5, label: "3–9" }, { min: 10, radius: 6.5, label: "≥ 10" }] } })],
    cats: CSO_CATS,
    sizeLegend: [{ prop: "cso_total", title: l3("圖示大小：系統的合流制溢流點總數", "Symbol size: total CSO points in the system", "記号の大きさ：システムの合流式越流点の総数"),
      bands: [{ min: 0, radius: 3, label: "1–2" }, { min: 3, radius: 4.5, label: "3–9" }, { min: 10, radius: 6.5, label: "≥ 10" }] }],
    title: { props: ["name"], fallback: l3("合流制溢流系統", "CSO system", "合流式越流システム") },
    fields: [{ prop: "discharge_state", label: l3("該年溢流", "Overflow that year", "当年の越流"), map: catMap(CSO_CATS) }, { prop: "year", label: l3("申報年", "Reporting year", "報告年"), kind: "year" },
      { prop: "cso_discharged", label: l3("有溢流的溢流點數", "CSO points that overflowed", "越流した越流点数"), kind: "num" }, { prop: "cso_total", label: l3("溢流點總數", "Total CSO points", "越流点の総数"), kind: "num" },
      { prop: "first_year", label: l3("最早申報年", "First reported", "最初の報告年"), kind: "year" }, { prop: "years_reported", label: l3("申報年數", "Years reported", "報告年数"), kind: "num" }, CITY, PROV],
    legendNotes: [
      l3("ECCC 污水排放規則（WSER）申報的 2025 年度合流制污水溢流（CSO）：每點是一個污水系統的申報座標，不是逐個溢流口位置", "Combined sewer overflow (CSO) reported under ECCC's Wastewater Systems Effluent Regulations for 2025: each point is a system's reported location, not individual overflow outfalls", "ECCC 排水規則（WSER）で報告された 2025 年の合流式下水道越流（CSO）。各点は一つの下水システムの報告座標で、個々の越流口の位置ではない"),
      l3("與「污水處理系統」層大致是同一批系統（約 88% 有相同設施編號），本層補上溢流點數；兩層座標可能差數十公尺到數公里", "Largely the same systems as the Wastewater Systems layer (about 88% share a facility ID); this layer adds overflow-point counts, and coordinates can differ by tens of metres to kilometres", "「下水処理システム」レイヤーとほぼ同じ系統（約 88% が同じ施設番号）。本レイヤーは越流点数を追加。座標は数十 m〜数 km ずれることがある"),
      l3("2013–2017 年只有約 180–240 個系統申報，2018 年起約 830–850 個，各年系統數不可直接比較；業主名不輸出", "Only about 180–240 systems reported in 2013–2017 versus about 830–850 from 2018, so yearly counts are not comparable; owner names are not shown", "報告システム数は 2013〜2017 年が約 180〜240、2018 年以降は約 830〜850 で、年ごとの比較はできない。事業者名は表示しない"),
      COVER(9, ["PE", "YT", "NT", "NU"]),
    ],
    popupNotes: [],
    sourceOrg: "Environment and Climate Change Canada, Combined Sewer Overflow points – Wastewater Systems Effluent Regulations", sourceUrl: "https://open.canada.ca/data/en/dataset/0d206ba7-1d8a-4480-b735-301dcd5c2483", license: OGL_CA,
    fetchedAt: AT, loading: loading("合流制溢流系統", "CSO systems"),
  },
  {
    key: "caNapsStations", file: "ca_naps_stations.pmtiles", sourceId: "ca-naps-stations", srcMinzoom: 3, srcMaxzoom: 11, color: "#3b82f6", count: 636,
    parts: [pt("ca-naps-stations-circle", "ca_naps_stations", 3, propGetter("site_type"), { hollow: { when: NAPS_CLOSED, js: (p) => str(p.status) === "closed", label: l3("空心＝已結束的歷史站（361）", "Hollow = closed historical station (361)", "白抜き＝終了した過去の局（361）") } })],
    cats: NAPS_CATS,
    title: { props: ["name"], fallback: l3("NAPS 測站", "NAPS station", "NAPS 観測局") },
    fields: [{ prop: "status", label: l3("狀態", "Status", "状態"), map: STATUS_ACTIVE }, { prop: "site_type", label: l3("站型", "Site type", "局の種別"), map: catMap(NAPS_CATS) }, { prop: "urbanization", label: l3("都市化程度", "Urbanization", "都市化の度合い"), map: NAPS_URBAN },
      { prop: "pollutants", label: l3("量測項目", "Pollutants measured", "測定項目") }, { prop: "start_year", label: l3("起始年", "Start year", "開始年"), kind: "year" }, { prop: "end_year", label: l3("結束年", "End year", "終了年"), kind: "year" }, CITY, PROV],
    legendNotes: [
      l3("ECCC 全國空氣污染監測網（NAPS）測站名冊 636 站（現役 275、歷史 361），含各站量測項目與起訖年；不含監測值", "ECCC National Air Pollution Surveillance (NAPS) station list: 636 stations (275 active, 361 historical) with pollutants and start/end years; no measurements", "ECCC 全国大気汚染監視（NAPS）観測局名簿 636 局（稼働 275・過去 361）。測定項目と開始・終了年を含み、測定値は含まない"),
      l3("NAPS 是採樣站；「AQHI 地點」是社區代表點，概念不同（AQHI 地點約 90% 在 5 km 內有 NAPS 站）；街道地址不輸出", "NAPS are sampling stations; \"AQHI locations\" are community representative points, a different concept (about 90% of AQHI locations have a NAPS station within 5 km); street addresses are not shown", "NAPS は採取局で、「AQHI 地点」は地域の代表点という別の概念（AQHI 地点の約 90% は 5 km 以内に NAPS 局がある）。番地は表示しない"),
      COVER_ALL,
    ],
    popupNotes: [missing("pollutants", "量測項目", "Pollutants", "測定項目")],
    sourceOrg: "Environment and Climate Change Canada, National Air Pollution Surveillance (NAPS) Program", sourceUrl: "https://open.canada.ca/data/en/dataset/1b36a356-defd-4813-acea-47bc3abd859b", license: OGL_CA,
    fetchedAt: AT, loading: loading("NAPS 測站", "NAPS stations"),
  },
  {
    key: "caWaterQualitySites", file: "ca_wq_sites.pmtiles", sourceId: "ca-wq-sites", srcMinzoom: 3, srcMaxzoom: 11, color: "#06b6d4", count: 395,
    parts: [pt("ca-wq-sites-circle", "ca_wq_sites", 3, propGetter("site_type_src"))],
    cats: WQ_CATS,
    title: { props: ["name"], fallback: l3("水質監測站", "Water quality site", "水質観測地点") },
    fields: [{ prop: "site_type_src", label: l3("水體類型", "Water body type", "水域の種別"), map: catMap(WQ_CATS) }, { prop: "basin", label: l3("Pearse 排水區", "Pearse drainage area", "Pearse 排水区") }, { prop: "ocean", label: l3("注入海域", "Drains to", "流入先の海洋") }, PROV],
    legendNotes: [
      l3("ECCC 全國長期水質監測站名冊 395 站（位置、水體類型、流域）；不含水質量測值，名冊不代表現在仍在採樣", "ECCC national long-term water quality monitoring sites: 395 sites (location, water body type, basin); no measurements, and the list does not mean sampling continues today", "ECCC 全国長期水質観測地点名簿 395 地点（位置・水域の種別・流域）。測定値は含まず、現在も採水しているとは限らない"),
      l3("來源座標的基準面混用（NAD83 327、NAD27 36、WGS84 32），本層一律當經緯度，NAD27 站最多偏數十公尺", "Source coordinates mix datums (NAD83 327, NAD27 36, WGS84 32); all are treated as lon/lat here, so NAD27 sites can be off by tens of metres", "出典の座標は測地系が混在（NAD83 327・NAD27 36・WGS84 32）。本レイヤーはすべて経緯度として扱うため、NAD27 の地点は数十 m ずれることがある"),
      COVER_ALL,
    ],
    popupNotes: [],
    sourceOrg: "Environment and Climate Change Canada, National Long-term Water Quality Monitoring Data (sites; the datamart file shared by the per-basin dataset pages, e.g. Fraser River)", sourceUrl: "https://data-donnees.az.ec.gc.ca/substances/monitor/national-long-term-water-quality-monitoring-data/", license: OGL_CA,
    fetchedAt: AT, loading: loading("水質監測站", "water quality sites"),
  },
  {
    key: "caCriticalMinerals", file: "ca_critical_minerals.pmtiles", sourceId: "ca-critical-minerals", srcMinzoom: 3, srcMaxzoom: 11, color: "#a78bfa", count: 292,
    parts: [pt("ca-critical-minerals-circle", "ca_critical_minerals", 3, propGetter("group"))],
    cats: CRIT_CATS,
    title: { props: ["name"], fallback: l3("關鍵礦物據點", "Critical minerals site", "重要鉱物サイト") },
    fields: [{ prop: "group", label: l3("類別", "Group", "区分"), map: catMap(CRIT_CATS) }, { prop: "stage", label: l3("發展階段（來源原文）", "Development stage (source)", "開発段階（出典）") }, { prop: "status", label: l3("狀態（來源原文）", "Status (source)", "状況（出典）") },
      { prop: "commodity", label: l3("礦種（來源原文）", "Commodities (source)", "鉱種（出典）") }, { prop: "operator", label: l3("營運者", "Operator", "事業者") }, PROV],
    legendNotes: [
      l3("NRCan 關鍵礦物進階計畫、礦場與加工設施 292 處；與「礦場、冶煉廠與探勘案」層逐點比對，39% 在 1 km 內重疊（礦場 77%、加工設施 100%，進階探勘案只有 14%）", "NRCan critical minerals advanced projects, mines and processing facilities: 292 sites; compared point by point with the Mines, Smelters & Exploration layer, 39% lie within 1 km (mines 77%, processing 100%, advanced exploration only 14%)", "NRCan 重要鉱物の高度プロジェクト・鉱山・加工施設 292 か所。「鉱山・製錬所・探査案」レイヤーと点ごとに比較すると 39% が 1 km 以内で重なる（鉱山 77%・加工 100%・高度探査案は 14% のみ）"),
      COVER(12, ["PE"]),
    ],
    popupNotes: [],
    sourceOrg: "Natural Resources Canada, Critical minerals advanced projects, mines and processing facilities in Canada", sourceUrl: "https://open.canada.ca/data/en/dataset/22b2db8a-dc12-47f2-9737-99d3da921751", license: OGL_CA,
    fetchedAt: AT, loading: loading("關鍵礦物", "critical minerals"),
  },
];
