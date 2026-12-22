/**
 * 盧森堡補洞（2026-12-15）24 層規格（另有無人機地理區改用清理版檔，留在 luDataLayers.ts 原位）：
 * 公共運輸路線、國家自行車道、國道功能分類、規劃補充區、重大危險設施、中型燃燒設施、生質廢棄物、包裹櫃、市設施、
 * OSM 公廁飲水回收、運動休閒、餐廳、電波量測、森林急救點、洪水危害範圍、輸電鐵塔、OSM 小型發電、天然氣供應區、
 * 水質監測站、地下水點位、河川水體、森林分區、生物圈、居住核心。
 * 併進 `LU_DATA_SPECS`（luDataLayers.ts）一起走規格引擎；資料、處理、查重與不做的項目見 taipei-gis-analytics
 * `docs/topic-research/luxembourg_opendata/fill_20261215/PLAN.md` 與各 `_manifest.json`。
 * 不 import luDataLayers 的值（它 import 本檔）；色盤與輔助函式在此各寫一份。不 import mapStyleScale。
 */
import type { L3, PhCat, PhCatGetter, PhField, PhNote, PhPart } from "../../data/intlLayerShared";
import type { LuLayerSpec } from "./luDataLayers";

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const propGetter = (prop: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", prop], ""]], js: (p) => str(p[prop]) });
const constGetter = (v: string): PhCatGetter => ({ expr: ["literal", v], js: () => v });
const mapGetter = (prop: string, m: Readonly<Record<string, string>>, fallback: string): PhCatGetter => ({
  expr: ["match", ["to-string", ["coalesce", ["get", prop], ""]], ...Object.entries(m).flat(), fallback],
  js: (p) => m[str(p[prop])] ?? fallback,
});
const bandGetter = (prop: string, breaks: readonly number[], ids: readonly string[]): PhCatGetter => {
  const v = ["to-number", ["get", prop]];
  const expr: unknown[] = ["case", ["!=", ["typeof", ["get", prop]], "number"], "nodata"];
  breaks.forEach((b, i) => expr.push(["<", v, b], ids[i]!));
  expr.push(ids[breaks.length]!);
  return {
    expr: expr as PhCatGetter["expr"],
    js: (p) => {
      const x = p[prop];
      if (typeof x !== "number" || !Number.isFinite(x)) return "nodata";
      const i = breaks.findIndex((b) => x < b);
      return ids[i < 0 ? breaks.length : i]!;
    },
  };
};
const cat = (id: string, values: readonly string[], color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat => ({ id, values, color, label: l3(zh, en, ja), ...extra });
const idc = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat => cat(id, [id], color, zh, en, ja, extra);
const point = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom, cat: c, ...extra });
const line = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`盧森堡${zh}載入中`, `Loading Luxembourg ${en}`, `ルクセンブルクの${ja}を読み込み中`);

const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";
const AT = "2026-12-15";
const CC0_L = l3("CC0 1.0（公眾領域，可商用）", "CC0 1.0 (public domain, commercial use allowed)", "CC0 1.0（パブリックドメイン、商用可）");
const CC_BY_L = l3("CC BY 4.0（可商用，須標出處）", "CC BY 4.0 (commercial use allowed, attribution required)", "CC BY 4.0（商用可、出典表示必須）");
const ODBL_L = l3("ODbL 1.0（© OpenStreetMap contributors）", "ODbL 1.0 (© OpenStreetMap contributors)", "ODbL 1.0（© OpenStreetMap contributors）");
const ODBL_DB = l3("ODbL 1.0（Open Database License；data.public.lu 資料集授權欄）", "ODbL 1.0 (Open Database License; data.public.lu licence field)", "ODbL 1.0（data.public.lu のライセンス欄）");
const UNSTATED = l3("授權未明示（照公開資料使用，商用未確認）", "Licence not stated (used as published; commercial use unconfirmed)", "利用許諾の明示なし（公開データとして利用、商用は未確認）");
const UNSTATED_NOTE = l3("Géoportail 服務沒有授權欄位、對應的 data.public.lu 資料集也找不到，授權未明示", "The Géoportail service has no licence field and no matching data.public.lu dataset was found, so the licence is not stated", "Géoportail のサービスにライセンス欄がなく、対応する data.public.lu データセットも見つからないため、ライセンスは明示されていない");
const GP = "Géoportail national du Grand-Duché de Luxembourg";
const GP_URL = "https://www.geoportail.lu/";
const OSM_ORG = "OpenStreetMap contributors（Geofabrik luxembourg-latest, 2026-12-01）";
const OSM_URL = "https://www.openstreetmap.org/copyright";
const OSM_NOTE = l3("OpenStreetMap 志工繪製，覆蓋率依社群，不是官方名冊；營運者、電話、email、門牌不輸出", "Mapped by OpenStreetMap volunteers; coverage varies and this is not an official register; operator, phone, email and street address omitted", "OpenStreetMap ボランティアによる地図化で、網羅性はコミュニティ次第（公式名簿ではない）。運営者・電話・メール・番地は出力しない");
const UNIT_KW = "kW";

const CM_FIELDS: readonly PhField[] = [
  { prop: "cm_name", label: l3("市鎮（Commune）", "Municipality (commune)", "コミューン") },
  { prop: "ct_name", label: l3("區（Canton）", "Canton", "カントン") },
];
const NEAREST: PhNote = { text: l3("落在市鎮界外（河界、邊界），市鎮取最近者", "Lies outside commune polygons (border river); nearest used", "コミューン境界の外（国境の川など）にあり、最寄りを採用"), when: (p) => str(p.cm_method) === "nearest" };
const YES_NO_HALO = (maxzoom: number) => ({ maxzoom, width: [5, 2] as const, blur: [2.5, 1] as const });

const TRANSIT_MODE: Record<string, L3> = { rail: l3("鐵路", "Rail", "鉄道"), tram: l3("輕軌（Luxtram）", "Tram (Luxtram)", "トラム（Luxtram）"), bus: l3("公車", "Bus", "バス") };
const ROAD_CLASS: Record<string, L3> = {
  motorway: l3("高速公路", "Motorway", "高速道路"), link_international: l3("國際連絡道", "International link road", "国際連絡道路"), link_national: l3("國家連絡道", "National link road", "国内連絡道路"),
  distribution_high: l3("高交通量分配道", "High-traffic distribution road", "交通量の多い配分道路"), distribution_low: l3("低交通量分配道", "Low-traffic distribution road", "交通量の少ない配分道路"),
};
const FLOOD_SCN: Record<string, L3> = { hq10: l3("10 年一遇洪水", "10-year flood", "10 年確率洪水"), hq100: l3("100 年一遇洪水", "100-year flood", "100 年確率洪水"), extreme: l3("極端洪水", "Extreme flood", "極端洪水"), foci: l3("洪水重點地區", "Flood focus area", "洪水重点地区") };
const SEVESO_LEVEL: Record<string, L3> = { upper: l3("高門檻（Upper tier）", "Upper tier", "上位（Upper tier）"), lower: l3("低門檻（Lower tier）", "Lower tier", "下位（Lower tier）") };
const GW_TYPE: Record<string, L3> = { "2265": l3("水文地質鑽孔／觀測井", "Hydrogeological borehole / monitoring well", "水文地質ボーリング・観測井"), "629": l3("泉水", "Spring", "湧水"), "567": l3("飲用水取水點", "Drinking-water intake", "飲用水取水点") };
const ZONE_FR: Record<string, L3> = { "Zone centrale": l3("核心區", "Core zone", "核心地域"), "Zone tampon": l3("緩衝區", "Buffer zone", "緩衝地域"), "Zone de transition": l3("過渡區", "Transition zone", "移行地域") };
const OSM_SRC: Record<string, L3> = {
  solar: l3("光電", "Solar", "太陽光"), wind: l3("風力", "Wind", "風力"), hydro: l3("水力", "Hydro", "水力"), gas: l3("天然氣", "Gas", "ガス"), biomass: l3("生質", "Biomass", "バイオマス"),
  waste: l3("廢棄物", "Waste", "廃棄物"), biogas: l3("沼氣", "Biogas", "バイオガス"),
};
const LOCKER_NOTE = l3("營運商欄是來源的代碼（PSTL、DHLL、MDRL 等），未逐一對照公司名", "The operator field is the source's codes (PSTL, DHLL, MDRL…); not mapped to company names", "運営者欄は出典のコード（PSTL・DHLL・MDRL など）で、会社名との対応は未確認");

export const LU_FILL_SPECS: readonly LuLayerSpec[] = [
  {
    key: "luTransitRoutes", file: "lu_transit_routes.pmtiles", sourceId: "lu-transit-routes", srcMinzoom: 6, srcMaxzoom: 13, color: AMBER, count: 2_083,
    parts: [line("lu-transit-routes-line", "routes", 6, propGetter("mode"), { lineWidth: { rail: [1.2, 2.6], tram: [1.2, 2.6], bus: [0.6, 1.6] }, lowZoomLine: { zoom: 8, width: 0.4, opacity: 0.6 } })],
    cats: [
      idc("rail", VIOLET, "鐵路（CFL）", "Rail (CFL)", "鉄道（CFL）"),
      idc("tram", TEAL, "輕軌（Luxtram）", "Tram (Luxtram)", "トラム（Luxtram）"),
      idc("bus", AMBER, "公車路線", "Bus routes", "バス路線"),
    ],
    title: { props: ["route"], fallback: l3("運輸路線", "Transit route", "公共交通路線") },
    fields: [
      { prop: "mode", label: l3("運具", "Mode", "種別"), map: TRANSIT_MODE },
      { prop: "n_routes", label: l3("共用此線型的路線數", "Routes sharing this alignment", "この線形を共有する路線数"), kind: "num" },
      { prop: "n_trips", label: l3("時刻表班次數（GTFS）", "Timetable trips (GTFS)", "時刻表の便数（GTFS）"), kind: "num" },
      ...CM_FIELDS,
    ],
    legendNotes: [
      l3("全國 GTFS 的路線線型 2,083 條（鐵路 203、輕軌 26、公車 1,854）：同一幾何（含反向）合併成一條，拉遠時變細；跨境路線只畫境內；放大後顯示", "GTFS route shapes: 2,083 (203 rail, 26 tram, 1,854 bus); identical alignments including reverse are merged into one; thinner when zoomed out; cross-border routes clipped to Luxembourg; shown when zoomed in", "GTFS の路線形状 2,083（鉄道 203・トラム 26・バス 1,854）。同一形状（逆方向を含む）は 1 本に統合。縮小時は細く表示。越境路線は国内のみ。拡大時に表示"),
      l3("每條線代表一個線型，名稱取其中一條路線；班次數是時刻表加總、不是即時資訊", "Each line is one alignment named after one of its routes; trip counts are timetable totals, not real-time", "各線は 1 つの線形で、名称は含まれる路線の 1 つ。便数は時刻表の合計でリアルタイムではない"),
    ],
    popupNotes: [], sourceOrg: "Administration des transports publics (ATP) — GTFS（data.public.lu）", sourceUrl: "https://data.public.lu/en/datasets/horaires-et-arrets-des-transports-publics-gtfs/",
    license: CC_BY_L, fetchedAt: AT, opacity: 0.85, dashLabel: null, loading: loading("公共運輸路線", "transit routes", "公共交通路線"),
  },
  {
    key: "luCycleNetwork", file: "lu_cycle_network.pmtiles", sourceId: "lu-cycle-network", srcMinzoom: 6, srcMaxzoom: 13, color: GREEN, count: 592,
    parts: [line("lu-cycle-network-line", "sections", 6, constGetter("cycle"), { lineWidth: { cycle: [1.2, 2.6] } })],
    cats: [idc("cycle", GREEN, "國家自行車道（PC 路線）", "National cycle path (PC route)", "国のサイクリングロード（PC ルート）")],
    title: { props: ["route_id"], fallback: l3("自行車道", "Cycle path", "サイクリングロード") },
    fields: [
      { prop: "route_id", label: l3("路線編號", "Route no.", "ルート番号"), kind: "code" },
      { prop: "section", label: l3("分段", "Section", "区間"), kind: "code" },
      { prop: "length_m", label: l3("分段長度", "Section length", "区間長"), kind: "num", unit: "m", digits: 0 },
      ...CM_FIELDS,
    ],
    legendNotes: [
      l3("Géoportail 國家級自行車道（Pistes cyclables nationales）592 段；只有國家 PC 路線，區域與市鎮級自行車道不在本層；放大後顯示", "Géoportail national cycle paths: 592 sections; national PC routes only, regional and municipal cycle paths are not in this layer; shown when zoomed in", "Géoportail 国のサイクリングロード 592 区間。国の PC ルートのみで、広域・市町村レベルは含まない。拡大時に表示"),
    ],
    popupNotes: [NEAREST], sourceOrg: `${GP} — Administration du cadastre et de la topographie`, sourceUrl: GP_URL,
    license: UNSTATED, fetchedAt: AT, opacity: 0.85, dashLabel: null, loading: loading("自行車道", "cycle paths", "サイクリングロード"), sourceNotes: [UNSTATED_NOTE],
  },
  {
    key: "luRoadClasses", file: "lu_road_classes.pmtiles", sourceId: "lu-road-classes", srcMinzoom: 6, srcMaxzoom: 13, color: ORANGE, count: 771,
    parts: [line("lu-road-classes-line", "roads", 6, propGetter("road_class"), {
      lineWidth: { motorway: [2, 4], link_international: [1.6, 3.4], link_national: [1.4, 3], distribution_high: [1.1, 2.4], distribution_low: [0.8, 1.8] },
    })],
    cats: [
      idc("motorway", ORANGE, "高速公路", "Motorway", "高速道路"),
      idc("link_international", AMBER, "國際連絡道", "International link road", "国際連絡道路"),
      idc("link_national", MAGENTA, "國家連絡道", "National link road", "国内連絡道路"),
      idc("distribution_high", BLUE, "高交通量分配道", "High-traffic distribution road", "交通量の多い配分道路"),
      idc("distribution_low", GREY, "低交通量分配道", "Low-traffic distribution road", "交通量の少ない配分道路"),
    ],
    title: { props: ["type_fr"], fallback: l3("國道", "State road", "国道") },
    fields: [{ prop: "road_class", label: l3("功能分類", "Functional class", "機能分類"), map: ROAD_CLASS }, ...CM_FIELDS],
    legendNotes: [
      l3("橋梁與道路局 2025 年國道功能分類 771 段（高速 9、國際連絡 35、國家連絡 151、高交通量分配 208、低交通量分配 368）；只含國道，不含市鎮道路；放大後顯示", "Roads and Bridges Administration 2025 functional classification of state roads: 771 segments (9 motorway, 35 international link, 151 national link, 208 high-traffic and 368 low-traffic distribution); state roads only, no municipal roads; shown when zoomed in", "道路橋梁局 2025 年の国道機能分類 771 区間（高速 9・国際連絡 35・国内連絡 151・交通量多 208・少 368）。国道のみで市町村道は含まない。拡大時に表示"),
    ],
    popupNotes: [NEAREST], sourceOrg: `${GP} — Administration des ponts et chaussées`, sourceUrl: GP_URL,
    license: UNSTATED, fetchedAt: AT, opacity: 0.85, dashLabel: null, loading: loading("國道分類", "road classes", "国道分類"), sourceNotes: [UNSTATED_NOTE],
  },
  {
    key: "luPlanningAreas", file: "lu_planning_areas.pmtiles", sourceId: "lu-planning-areas", srcMinzoom: 6, srcMaxzoom: 14, color: AMBER, count: 3_175,
    parts: [
      fill("lu-planning-green-belt-fill", "green_belt", 6, constGetter("green_belt"), { fillOpacity: 0.5 }),
      fill("lu-planning-zae-fill", "zae", 6, constGetter("zae"), { lowZoomHalo: YES_NO_HALO(10) }),
      fill("lu-planning-preemption-fill", "preemption", 9, constGetter("preemption"), { lowZoomHalo: YES_NO_HALO(11) }),
      fill("lu-planning-pap-fill", "pap", 8, constGetter("pap"), { lowZoomHalo: YES_NO_HALO(11) }),
    ],
    cats: [
      idc("pap", AMBER, "已核准的特定開發計畫 PAP（放大後顯示）", "Approved particular development plan (PAP, shown when zoomed in)", "承認済み特定開発計画 PAP（拡大時に表示）", { parts: ["lu-planning-pap-fill"] }),
      idc("zae", VIOLET, "既有經濟活動區 ZAE", "Existing economic activity zone (ZAE)", "既存の経済活動区域 ZAE", { parts: ["lu-planning-zae-fill"] }),
      idc("preemption", MAGENTA, "先買權地塊（放大後顯示）", "Pre-emption plots (when zoomed in)", "先買権区画（拡大時に表示）", { parts: ["lu-planning-preemption-fill"] }),
      idc("green_belt", GREEN, "區際綠帶", "Inter-urban green belt", "都市間グリーンベルト", { parts: ["lu-planning-green-belt-fill"] }),
    ],
    title: { props: ["name", "ref"], fallback: l3("規劃區", "Planning area", "計画区域") },
    fields: [
      { prop: "category", label: l3("ZAE 類別", "ZAE category", "ZAE 区分") },
      { prop: "kind", label: l3("綠帶類型", "Green belt type", "グリーンベルト種別") },
      { prop: "area_ha", label: l3("面積", "Area", "面積"), kind: "num", unit: "ha", digits: 1 },
      { prop: "plan", label: l3("所屬計畫", "Plan", "計画") },
      { prop: "commune_src", label: l3("市鎮（來源欄）", "Commune (source field)", "コミューン（出典欄）") },
      ...CM_FIELDS,
    ],
    legendNotes: [
      l3("已核准 PAP 2,278 面、既有經濟活動區 ZAE 33 面、區際綠帶 1 面、先買權地塊 863 筆（PSZAE 部門計畫）；與「土地使用分區（PAG）」互補，不是同一份；PAP 的地籍號與地號不輸出；小面拉遠時以模糊外框標位置", "2,278 approved PAP plans, 33 existing ZAE zones, 1 inter-urban green belt and 863 pre-emption plots (PSZAE sector plan); complements the PAG zoning layer; cadastral numbers omitted; small areas get a blurred outline when zoomed out", "承認済み PAP 2,278・既存 ZAE 33・都市間グリーンベルト 1・先買権区画 863（PSZAE）。PAG の土地利用ゾーニングを補完する別データ。地番は出力しない。小さな面は縮小時にぼかした外枠で位置を示す"),
    ],
    popupNotes: [NEAREST], sourceOrg: `${GP} — Ministère de l'Intérieur／Ministère de l'Économie`, sourceUrl: GP_URL,
    license: UNSTATED, fetchedAt: AT, opacity: 0.6, dashLabel: null, loading: loading("規劃補充區", "planning areas", "計画区域"), sourceNotes: [UNSTATED_NOTE],
  },
  {
    key: "luHazardSites", file: "lu_hazard_sites.pmtiles", sourceId: "lu-hazard-sites", srcMinzoom: 6, srcMaxzoom: 14, color: ORANGE, count: 46,
    parts: [
      point("lu-hazard-eprtr-circle", "eprtr", 6, constGetter("eprtr")),
      point("lu-hazard-seveso-circle", "seveso", 6, mapGetter("level", { upper: "upper", lower: "lower" }, "seveso_na")),
    ],
    cats: [
      idc("upper", ORANGE, "SEVESO 高門檻", "SEVESO upper tier", "SEVESO 上位", { parts: ["lu-hazard-seveso-circle"], radius: 7 }),
      idc("lower", AMBER, "SEVESO 低門檻", "SEVESO lower tier", "SEVESO 下位", { parts: ["lu-hazard-seveso-circle"], radius: 6 }),
      idc("seveso_na", GREY, "SEVESO（來源未標門檻）", "SEVESO (tier not stated)", "SEVESO（区分の記載なし）", { parts: ["lu-hazard-seveso-circle"], radius: 5 }),
      idc("eprtr", VIOLET, "E-PRTR 排放設施（2017 年報告）", "E-PRTR facility (2017 reporting)", "E-PRTR 排出施設（2017 年報告）", { parts: ["lu-hazard-eprtr-circle"], radius: 5 }),
    ],
    title: { props: ["name"], fallback: l3("危險設施", "Hazardous site", "危険施設") },
    fields: [
      { prop: "level", label: l3("SEVESO 門檻", "SEVESO tier", "SEVESO 区分"), map: SEVESO_LEVEL },
      { prop: "nace_desc", label: l3("行業", "Industry", "業種") },
      { prop: "nace_code", label: l3("NACE 代碼", "NACE code", "NACE コード"), kind: "code" },
      ...CM_FIELDS,
    ],
    legendNotes: [
      l3("INSPIRE 生產設施：SEVESO III 重大危險設施 17 處（門檻欄 9 處有填）與 E-PRTR 排放設施 29 處（2017 年報告，年代較舊）；兩份名冊有重複公司，分屬不同法規、不合併", "INSPIRE production facilities: 17 SEVESO III major-hazard sites (tier stated for 9) and 29 E-PRTR facilities (2017 reporting, older); some companies appear in both registers and are not merged", "INSPIRE 生産施設：SEVESO III 重大危険施設 17（区分記載は 9）と E-PRTR 排出施設 29（2017 年報告で古い）。両名簿に重複する企業があるが統合しない"),
    ],
    popupNotes: [NEAREST, { text: l3("SEVESO 門檻：來源未標", "SEVESO tier: not stated in the source", "SEVESO 区分：出典に記載なし"), when: (p) => p.level == null && p.nace_desc != null && p.nace_code == null }], sourceOrg: "ACT／ITM — INSPIRE Production and Industrial Facilities（Géoportail）", sourceUrl: "https://data.public.lu/en/datasets/inspire-production-and-industrial-facilities/",
    license: CC0_L, fetchedAt: AT, opacity: 0.9, dashLabel: null, loading: loading("危險設施", "hazardous sites", "危険施設"),
  },
  {
    key: "luMediumCombustion", file: "lu_medium_combustion.pmtiles", sourceId: "lu-medium-combustion", srcMinzoom: 7, srcMaxzoom: 14, color: ORANGE, count: 117,
    parts: [point("lu-medium-combustion-circle", "plants", 7, mapGetter("sector", { Commercial: "commercial", Industriel: "industrial", "Admin.": "admin" }, "other"))],
    cats: [
      idc("commercial", AMBER, "商業", "Commercial", "商業"),
      idc("industrial", ORANGE, "工業", "Industrial", "工業"),
      idc("admin", BLUE, "行政機關", "Administration", "行政機関"),
      idc("other", GREY, "手工業與混合", "Craft and mixed", "手工業・混合"),
    ],
    title: { props: [], fallback: l3("中型燃燒設施", "Medium combustion plant", "中規模燃焼施設") },
    fields: [
      { prop: "sector", label: l3("部門", "Sector", "部門") },
      { prop: "type", label: l3("設施型式", "Type", "施設タイプ") },
      { prop: "fuel", label: l3("燃料", "Fuel", "燃料") },
      { prop: "n_units", label: l3("機組數", "Units", "ユニット数"), kind: "num" },
      { prop: "max_unit_kw", label: l3("最大單機熱功率", "Largest unit thermal power", "最大ユニット熱出力"), kind: "num", unit: UNIT_KW, digits: 0 },
      { prop: "commissioned", label: l3("投運時間", "Commissioned", "稼働時期") },
      { prop: "nace", label: l3("NACE 行業碼", "NACE code", "NACE コード"), kind: "code" },
      ...CM_FIELDS,
    ],
    legendNotes: [
      l3("環境局 2025-07-01 名冊：熱功率 1–50 MW 的中型燃燒設施 117 處（燃料多為燃油與天然氣）；營運者名稱、地址、許可編號不輸出；放大後顯示", "Environment Administration register of 2025-07-01: 117 medium combustion plants of 1–50 MW thermal power (mostly oil and gas); operator, address and permit numbers omitted; shown when zoomed in", "環境局 2025-07-01 名簿：熱出力 1–50 MW の中規模燃焼施設 117（燃料は主に重油とガス）。運営者名・住所・許可番号は出力しない。拡大時に表示"),
    ],
    popupNotes: [missing("nace", "NACE 行業碼", "NACE code", "NACE コード"), NEAREST], sourceOrg: `${GP} — Administration de l'environnement (AEV)`, sourceUrl: "https://data.public.lu/en/datasets/installations-de-combustion-moyennes/",
    license: CC0_L, fetchedAt: AT, opacity: 0.9, loading: loading("中型燃燒設施", "medium combustion plants", "中規模燃焼施設"),
  },
  {
    key: "luBiowaste", file: "lu_biowaste.pmtiles", sourceId: "lu-biowaste", srcMinzoom: 6, srcMaxzoom: 14, color: GREEN, count: 28,
    parts: [point("lu-biowaste-circle", "plants", 6, propGetter("kind"))],
    cats: [
      idc("biogas", GREEN, "共發酵沼氣廠", "Co-fermentation biogas plant", "共発酵バイオガス施設", { radius: 7 }),
      idc("compost", AMBER, "堆肥場", "Composting site", "堆肥施設", { radius: 7 }),
    ],
    title: { props: ["name"], fallback: l3("生質廢棄物設施", "Biowaste facility", "バイオ廃棄物施設") },
    fields: [{ prop: "commune_src", label: l3("市鎮（來源欄）", "Commune (source field)", "コミューン（出典欄）") }, ...CM_FIELDS],
    legendNotes: [
      l3("環境局生質廢棄物設施 28 處：共發酵沼氣廠 22、堆肥場 6；INSPIRE 沼氣設施 22 點與共發酵 22 點位置相同，只收一份；地址不輸出", "Environment Administration biowaste facilities: 28 (22 co-fermentation biogas plants, 6 composting sites); the INSPIRE biogas set of 22 coincides with the co-fermentation set and is kept once; addresses omitted", "環境局バイオ廃棄物施設 28（共発酵バイオガス 22・堆肥 6）。INSPIRE のバイオガス 22 点は共発酵と同位置のため 1 つだけ採用。住所は出力しない"),
    ],
    popupNotes: [NEAREST], sourceOrg: `${GP} — Administration de l'environnement`, sourceUrl: "https://data.public.lu/en/datasets/waste-and-resources-biowaste/",
    license: CC0_L, fetchedAt: AT, opacity: 0.9, loading: loading("生質廢棄物設施", "biowaste facilities", "バイオ廃棄物施設"),
  },
  {
    key: "luParcelLockers", file: "lu_parcel_lockers.pmtiles", sourceId: "lu-parcel-lockers", srcMinzoom: 8, srcMaxzoom: 14, color: VIOLET, count: 226,
    parts: [point("lu-parcel-lockers-circle", "lockers", 8, constGetter("locker"), { small: true })],
    cats: [idc("locker", VIOLET, "包裹自動櫃機", "Parcel locker", "宅配ロッカー")],
    title: { props: [], fallback: l3("包裹櫃", "Parcel locker", "宅配ロッカー") },
    fields: [{ prop: "operator", label: l3("營運商代碼（來源原值）", "Operator code (as in source)", "運営者コード（出典の値）"), kind: "code" }, ...CM_FIELDS],
    legendNotes: [
      l3("通訊管理局（ILR）登記的包裹自動櫃機 226 處（多營運商共用的位置以代碼合併）；放大後顯示", "Parcel lockers registered by the regulator ILR: 226 (shared sites combine operator codes); shown when zoomed in", "規制当局 ILR 登録の宅配ロッカー 226（共用地点は事業者コードを併記）。拡大時に表示"),
      LOCKER_NOTE,
    ],
    popupNotes: [NEAREST], sourceOrg: `${GP} — Institut Luxembourgeois de Régulation (ILR)`, sourceUrl: GP_URL,
    license: UNSTATED, fetchedAt: AT, opacity: 0.9, loading: loading("包裹櫃", "parcel lockers", "宅配ロッカー"), sourceNotes: [UNSTATED_NOTE],
  },
  {
    key: "luCityFacilities", file: "lu_city_facilities.pmtiles", sourceId: "lu-city-facilities", srcMinzoom: 9, srcMaxzoom: 15, color: GREEN, count: 198,
    parts: [point("lu-city-facilities-circle", "points", 9, propGetter("kind"))],
    cats: [
      idc("playground", GREEN, "遊戲場", "Playground", "遊び場"),
      idc("recycling", TEAL, "分類回收容器", "Recycling container", "分別回収コンテナ"),
    ],
    title: { props: ["name"], fallback: l3("市設施", "City facility", "市の施設") },
    fields: [...CM_FIELDS],
    legendNotes: [
      l3("只涵蓋盧森堡市（首都）：遊戲場 142、分類回收容器 56；其他市鎮沒有同類開放資料；放大後顯示", "Luxembourg City only: 142 playgrounds and 56 recycling containers; other communes have no comparable open data; shown when zoomed in", "ルクセンブルク市のみ：遊び場 142・分別回収コンテナ 56。他のコミューンに同種のオープンデータはない。拡大時に表示"),
    ],
    popupNotes: [], sourceOrg: "Ville de Luxembourg — Service Topographie et géomatique（data.public.lu）", sourceUrl: "https://data.public.lu/en/organizations/ville-de-luxembourg/",
    license: CC0_L, fetchedAt: AT, opacity: 0.9, loading: loading("市設施", "city facilities", "市の施設"),
  },
  {
    key: "luOsmAmenities", file: "lu_osm_amenities.pmtiles", sourceId: "lu-osm-amenities", srcMinzoom: 9, srcMaxzoom: 15, color: TEAL, count: 4_499,
    parts: [point("lu-osm-amenities-circle", "points", 9, propGetter("kind"), { small: true })],
    cats: [
      idc("toilets", MAGENTA, "公廁", "Public toilets", "公衆トイレ"),
      idc("drinking_water", CYAN, "飲水點", "Drinking water", "給水所"),
      idc("recycling", GREEN, "回收點", "Recycling point", "リサイクル拠点"),
      idc("waste_basket", GREY, "垃圾桶（預設不顯示）", "Waste basket (off by default)", "ごみ箱（初期は非表示）"),
    ],
    defaultCats: ["toilets", "drinking_water", "recycling"],
    title: { props: ["name"], fallback: l3("公共設施", "Public amenity", "公共施設") },
    fields: [
      { prop: "materials", label: l3("回收品項", "Materials", "回収品目") },
      { prop: "recycling_type", label: l3("回收類型", "Recycling type", "回収タイプ"), kind: "code" },
      { prop: "access", label: l3("開放對象", "Access", "利用条件"), kind: "code" },
      { prop: "fee", label: l3("收費", "Fee", "料金"), kind: "code" },
      { prop: "wheelchair", label: l3("輪椅可達", "Wheelchair access", "車椅子対応"), kind: "code" },
      ...CM_FIELDS,
    ],
    legendNotes: [
      l3("OSM 的公廁 293、飲水點 153、回收點 217、垃圾桶 3,836；垃圾桶太密，預設不顯示、要自己勾選；放大後顯示", "OSM public toilets 293, drinking water 153, recycling points 217 and waste baskets 3,836; waste baskets are very dense and off by default; shown when zoomed in", "OSM の公衆トイレ 293・給水所 153・リサイクル拠点 217・ごみ箱 3,836。ごみ箱は密集するため初期は非表示。拡大時に表示"),
      OSM_NOTE,
    ],
    popupNotes: [NEAREST], sourceOrg: OSM_ORG, sourceUrl: OSM_URL,
    license: ODBL_L, fetchedAt: AT, opacity: 0.9, loading: loading("公廁、飲水與回收點", "toilets, drinking water and recycling", "トイレ・給水・リサイクル"), sourceNotes: [OSM_NOTE],
  },
  {
    key: "luSportsLeisure", file: "lu_sports_leisure.pmtiles", sourceId: "lu-sports-leisure", srcMinzoom: 8, srcMaxzoom: 14, color: GREEN, count: 85,
    parts: [point("lu-sports-leisure-circle", "sites", 8, constGetter("site"))],
    cats: [idc("site", GREEN, "運動與休閒設施", "Sports and leisure site", "スポーツ・レジャー施設")],
    title: { props: ["type_fr"], fallback: l3("運動休閒設施", "Sports and leisure site", "スポーツ・レジャー施設") },
    fields: [
      { prop: "type_en", label: l3("類型（英）", "Type (EN)", "種類（英）") },
      { prop: "type_de", label: l3("類型（德）", "Type (DE)", "種類（独）") },
      { prop: "town", label: l3("所在地", "Town", "所在地") },
      ...CM_FIELDS,
    ],
    legendNotes: [
      l3("只涵蓋 Our 自然公園範圍的北部市鎮 85 處（遊戲場、運動館、網球場等）；不是全國名冊；電話、email、門牌不輸出；放大後顯示", "Only the northern communes of the Our Nature Park: 85 sites (playgrounds, sports halls, tennis courts…); not a national register; phone, email and street omitted; shown when zoomed in", "Our 自然公園の北部コミューンのみ 85 件（遊び場・体育館・テニスコートなど）。全国の名簿ではない。電話・メール・番地は出力しない。拡大時に表示"),
    ],
    popupNotes: [NEAREST], sourceOrg: `${GP} — Parc naturel de l'Our`, sourceUrl: GP_URL,
    license: UNSTATED, fetchedAt: AT, opacity: 0.9, loading: loading("運動休閒設施", "sports and leisure sites", "スポーツ・レジャー施設"), sourceNotes: [UNSTATED_NOTE],
  },
  {
    key: "luRestaurants", file: "lu_restaurants.pmtiles", sourceId: "lu-restaurants", srcMinzoom: 8, srcMaxzoom: 14, color: AMBER, count: 475,
    parts: [point("lu-restaurants-circle", "restaurants", 8, constGetter("restaurant"), { small: true })],
    cats: [idc("restaurant", AMBER, "餐廳（旅遊局登錄）", "Restaurant (tourism register)", "レストラン（観光局登録）")],
    title: { props: ["name"], fallback: l3("餐廳", "Restaurant", "レストラン") },
    fields: [{ prop: "city", label: l3("城鎮", "Town", "町") }, ...CM_FIELDS],
    legendNotes: [
      l3("盧森堡旅遊局（Visit Luxembourg）觀光資料庫登錄的餐廳 475 家（來源 485 筆、座標為 0,0 的 10 筆剔除），遠少於實際餐廳數；電話、email、門牌、聯絡人不輸出；放大後顯示", "Restaurants in the Visit Luxembourg tourism database: 475 (485 in the source, 10 with coordinates 0,0 dropped), far fewer than actually exist; phone, email, street and contact names omitted; shown when zoomed in", "Visit Luxembourg 観光データベース登録のレストラン 475（出典 485 件、座標 0,0 の 10 件を除外）。実際の店舗数よりはるかに少ない。電話・メール・番地・担当者名は出力しない。拡大時に表示"),
    ],
    popupNotes: [missing("name", "名稱", "Name", "名称"), NEAREST], sourceOrg: `${GP} — Luxembourg for Tourism`, sourceUrl: GP_URL,
    license: UNSTATED, fetchedAt: AT, opacity: 0.9, loading: loading("餐廳", "restaurants", "レストラン"), sourceNotes: [UNSTATED_NOTE],
  },
  {
    key: "luRadioMeasure", file: "lu_radio_measure.pmtiles", sourceId: "lu-radio-measure", srcMinzoom: 8, srcMaxzoom: 14, color: VIOLET, count: 1_493,
    parts: [
      point("lu-radio-measure-circle", "measure", 8, constGetter("measure"), { small: true }),
      point("lu-radio-small-cells-circle", "small_cells", 8, constGetter("small_cell")),
    ],
    cats: [
      idc("measure", VIOLET, "電磁場量測點", "EMF measurement point", "電磁界測定点", { parts: ["lu-radio-measure-circle"] }),
      idc("small_cell", CYAN, "小功率基地台（<50 W）", "Small-cell base station (<50 W)", "小電力基地局（<50 W）", { parts: ["lu-radio-small-cells-circle"], radius: 6 }),
    ],
    title: { props: ["site", "point_id"], fallback: l3("電波設施", "Radio site", "電波施設") },
    fields: [
      { prop: "operator", label: l3("營運商", "Operator", "事業者") },
      { prop: "technology", label: l3("技術", "Technology", "技術") },
      ...CM_FIELDS,
    ],
    legendNotes: [
      l3("環境部電波地籍：電磁場量測點 1,473 處（只有位置與點號，量測值在來源 PDF、不在本層）與小功率（<50 W）基地台 20 站；≥50 W 基地台在「行動通訊基地台」層；放大後顯示", "Environment ministry radio cadastre: 1,473 EMF measurement points (position and ID only; readings are in the source PDFs, not here) and 20 small-cell (<50 W) stations; ≥50 W stations are in the Mobile base stations layer; shown when zoomed in", "環境省 電波台帳：電磁界測定点 1,473（位置と番号のみ。測定値は出典 PDF にあり本層には無い）と小電力（<50 W）基地局 20。≥50 W は「携帯基地局」層。拡大時に表示"),
    ],
    popupNotes: [NEAREST], sourceOrg: `${GP} — Ministère de l'Environnement (cadastre hertzien)`, sourceUrl: "https://data.public.lu/en/datasets/cadastre-gsm/",
    license: CC0_L, fetchedAt: AT, opacity: 0.9, loading: loading("電波量測點", "radio measurement points", "電波測定点"),
  },
  {
    key: "luRescuePoints", file: "lu_rescue_points.pmtiles", sourceId: "lu-rescue-points", srcMinzoom: 8, srcMaxzoom: 14, color: ORANGE, count: 2_029,
    parts: [point("lu-rescue-points-circle", "points", 8, constGetter("rescue"), { small: true })],
    cats: [idc("rescue", ORANGE, "森林急救集合點", "Forest rescue point", "森林の救急集合点")],
    title: { props: ["code"], fallback: l3("急救集合點", "Rescue point", "救急集合点") },
    fields: [
      { prop: "code", label: l3("集合點編號", "Rescue point no.", "集合点番号"), kind: "code" },
      { prop: "place", label: l3("地名", "Place", "地名") },
      { prop: "ort", label: l3("所屬地區", "Locality", "地区") },
      ...CM_FIELDS,
    ],
    legendNotes: [
      l3("CGDIS 與自然森林局設在森林裡、供救護車對位的集合點 2,029 處（編號加地名）；放大後顯示", "Rescue points in forests where ambulances meet callers, set by CGDIS and the Nature and Forest Agency: 2,029 (number plus place name); shown when zoomed in", "CGDIS と自然森林局が森林内に設けた救急車の合流点 2,029（番号と地名）。拡大時に表示"),
    ],
    popupNotes: [NEAREST], sourceOrg: `${GP} — CGDIS／Administration de la nature et des forêts`, sourceUrl: "https://data.public.lu/en/datasets/rettungspunkte-fur-forststrassen/",
    license: ODBL_DB, fetchedAt: AT, opacity: 0.9, loading: loading("森林急救點", "forest rescue points", "森林救急点"),
  },
  {
    key: "luFloodHazard", file: "lu_flood_hazard.pmtiles", sourceId: "lu-flood-hazard", srcMinzoom: 6, srcMaxzoom: 13, color: BLUE, count: 1_101,
    parts: [
      fill("lu-flood-hazard-extreme-fill", "extreme", 6, constGetter("extreme"), { lowZoomHalo: YES_NO_HALO(9) }),
      fill("lu-flood-hazard-hq100-fill", "hq100", 6, constGetter("hq100"), { lowZoomHalo: YES_NO_HALO(9) }),
      fill("lu-flood-hazard-hq10-fill", "hq10", 6, constGetter("hq10"), { lowZoomHalo: YES_NO_HALO(9) }),
      fill("lu-flood-hazard-foci-fill", "foci", 6, constGetter("foci")),
    ],
    cats: [
      idc("extreme", "#a5b4fc", "極端洪水範圍（約 7,700 公頃）", "Extreme flood extent (~7,700 ha)", "極端洪水の範囲（約 7,700 ha）", { parts: ["lu-flood-hazard-extreme-fill"] }),
      idc("hq100", BLUE, "100 年一遇洪水範圍（約 6,400 公頃）", "100-year flood extent (~6,400 ha)", "100 年確率洪水の範囲（約 6,400 ha）", { parts: ["lu-flood-hazard-hq100-fill"] }),
      idc("hq10", CYAN, "10 年一遇洪水範圍（約 4,700 公頃）", "10-year flood extent (~4,700 ha)", "10 年確率洪水の範囲（約 4,700 ha）", { parts: ["lu-flood-hazard-hq10-fill"] }),
      idc("foci", ORANGE, "洪水重點地區", "Flood focus area", "洪水重点地区", { parts: ["lu-flood-hazard-foci-fill"] }),
    ],
    title: { props: ["name"], fallback: l3("洪水危害範圍", "Flood hazard extent", "洪水ハザード範囲"), fallbackBy: { prop: "scenario", map: FLOOD_SCN } },
    fields: [
      { prop: "scenario", label: l3("情境", "Scenario", "シナリオ"), map: FLOOD_SCN },
      { prop: "return_period_years", label: l3("重現期（來源欄）", "Return period (source field)", "再現期間（出典欄）"), kind: "num", unit: l3("年", "years", "年") },
      { prop: "area_ha", label: l3("此塊面積", "Area of this part", "この区画の面積"), kind: "num", unit: "ha", digits: 1 },
      ...CM_FIELDS,
    ],
    legendNotes: [
      l3("水管理局 2021 年洪水危害圖（2022 發布）：三個情境各為淹水潛勢範圍，沒有水深分級，只涵蓋洪水指令的主要河川；加洪水重點地區 10 面。來源每個情境是一個全國多邊形，已拆成單塊、剔除小於 25 m² 的碎片（面積佔比 ≥99.9%）；有水深分級的 Géoportail 版（單情境約 50–65 萬面）未收", "Water Management Agency 2021 flood hazard maps (published 2022): each scenario is an extent only, with no depth classes, covering the main rivers of the Floods Directive; plus 10 flood focus areas. Each scenario is one national polygon in the source, split into single parts with fragments under 25 m² dropped (≥99.9% of the area kept); the depth-classed Géoportail version (500–650k polygons per scenario) is not included", "水管理局 2021 年洪水ハザードマップ（2022 年公表）：各シナリオは浸水範囲のみで水深区分はなく、洪水指令の主要河川が対象。洪水重点地区 10 面を追加。出典は各シナリオが全国 1 ポリゴンで、単一パートに分割し 25 m² 未満の破片を除外（面積の 99.9% 以上を保持）。水深区分付きの Géoportail 版（シナリオあたり 50〜65 万面）は未収録"),
      l3("與「1995 年洪水實績範圍」不同：這是模擬的潛勢，不是實際發生；放大後顯示，小塊拉遠時以模糊外框標位置", "Different from the 1995 observed flood: these are modelled hazards, not events; shown when zoomed in, small parts get a blurred outline when zoomed out", "「1995 年洪水の実績範囲」とは別物：想定ハザードであり実績ではない。拡大時に表示。小さな区画は縮小時にぼかした外枠で位置を示す"),
    ],
    popupNotes: [NEAREST], sourceOrg: "Administration de la gestion de l'eau (AGE) — Flood hazard maps 2021／Flood foci（data.public.lu）", sourceUrl: "https://data.public.lu/en/datasets/flood-hazard-maps-100-year-flood/",
    license: CC0_L, fetchedAt: AT, opacity: 0.55, dashLabel: null, loading: loading("洪水危害範圍", "flood hazard extents", "洪水ハザード範囲"),
  },
  {
    key: "luPowerMasts", file: "lu_power_masts.pmtiles", sourceId: "lu-power-masts", srcMinzoom: 9, srcMaxzoom: 15, color: MAGENTA, count: 3_500,
    parts: [
      point("lu-power-transformers-circle", "transformers", 10, constGetter("transformer"), { small: true }),
      point("lu-power-masts-circle", "masts", 9, constGetter("mast"), { small: true }),
    ],
    cats: [
      idc("mast", MAGENTA, "輸配電鐵塔、電桿（放大後顯示）", "Electricity mast or pole (when zoomed in)", "鉄塔・電柱（拡大時に表示）", { parts: ["lu-power-masts-circle"] }),
      idc("transformer", AMBER, "配電變壓器（放大後顯示）", "Distribution transformer (when zoomed in)", "配電用変圧器（拡大時に表示）", { parts: ["lu-power-transformers-circle"] }),
    ],
    title: { props: [], fallback: l3("電力設施", "Electricity asset", "電力設備") },
    fields: [...CM_FIELDS],
    legendNotes: [
      l3("INSPIRE 公用事業：電桿鐵塔 2,529、配電變壓器 971；來源沒有電壓與編號，原本因低縮放糊成一片，沒放進「電力網」層，本層放大後才顯示", "INSPIRE utilities: 2,529 masts and poles and 971 distribution transformers; the source has no voltage or ID; they blur together when zoomed out, which is why they are not in the Power grid layer; shown when zoomed in", "INSPIRE 公益事業：鉄塔・電柱 2,529・配電用変圧器 971。出典に電圧と ID はない。縮小時に潰れるため「電力網」層には入れず、拡大すると表示"),
    ],
    popupNotes: [NEAREST], sourceOrg: "ACT — INSPIRE Utility and Governmental Services（BD-L-TC）", sourceUrl: "https://data.public.lu/en/datasets/inspire-utility-and-governmental-services/",
    license: CC0_L, fetchedAt: AT, opacity: 0.85, loading: loading("輸配電鐵塔", "electricity masts", "鉄塔・変圧器"),
  },
  {
    key: "luOsmPower", file: "lu_osm_power.pmtiles", sourceId: "lu-osm-power", srcMinzoom: 8, srcMaxzoom: 15, color: AMBER, count: 270,
    parts: [point("lu-osm-power-circle", "units", 8, mapGetter("source", { solar: "solar", wind: "wind", hydro: "hydro" }, "thermal"))],
    cats: [
      idc("solar", AMBER, "光電", "Solar", "太陽光", { radius: 5 }),
      idc("wind", CYAN, "風力", "Wind", "風力", { radius: 6 }),
      idc("hydro", BLUE, "水力", "Hydro", "水力", { radius: 6 }),
      idc("thermal", ORANGE, "燃氣、生質、廢棄物、沼氣", "Gas, biomass, waste, biogas", "ガス・バイオマス・廃棄物・バイオガス", { radius: 6 }),
    ],
    title: { props: ["name"], fallback: l3("發電設施（OSM）", "Generation unit (OSM)", "発電設備（OSM）"), fallbackBy: { prop: "source", map: OSM_SRC } },
    fields: [
      { prop: "kind", label: l3("類型", "Kind", "種別"), map: { generator: l3("發電機組", "Generator", "発電機"), plant: l3("電廠", "Power plant", "発電所") } },
      { prop: "source", label: l3("能源", "Source", "エネルギー源"), map: OSM_SRC },
      { prop: "method", label: l3("發電方式", "Method", "発電方式"), kind: "code" },
      { prop: "output_kw", label: l3("標註出力", "Tagged output", "タグ出力"), kind: "num", unit: UNIT_KW, digits: 0 },
      ...CM_FIELDS,
    ],
    legendNotes: [
      l3("OSM 標註的小型發電設施 270 處（光電 148、風力 79、水力 28、其他 15）；面取代表點；官方名冊只有大型機組與風機，兩者不同，OSM 不完整也不一定即時；放大後顯示", "OSM-tagged small generation units: 270 (148 solar, 79 wind, 28 hydro, 15 other); polygons shown at a representative point; the official registers only list large units and wind turbines, and OSM is incomplete and may be out of date; shown when zoomed in", "OSM でタグ付けされた小規模発電設備 270（太陽光 148・風力 79・水力 28・その他 15）。面は代表点で表示。公式名簿は大型機と風車のみで別物。OSM は不完全で最新とは限らない。拡大時に表示"),
      OSM_NOTE,
    ],
    popupNotes: [NEAREST, missing("output_kw", "標註出力", "Tagged output", "タグ出力")], sourceOrg: OSM_ORG, sourceUrl: OSM_URL,
    license: ODBL_L, fetchedAt: AT, opacity: 0.9, loading: loading("小型發電設施", "small generation units", "小規模発電設備"), sourceNotes: [OSM_NOTE],
  },
  {
    key: "luGasZones", file: "lu_gas_zones.pmtiles", sourceId: "lu-gas-zones", srcMinzoom: 6, srcMaxzoom: 13, color: AMBER, count: 526,
    parts: [fill("lu-gas-zones-fill", "sections", 6, propGetter("operator"))],
    cats: [
      idc("Creos", AMBER, "Creos 供應區", "Creos supply area", "Creos 供給区域"),
      idc("SUDenergie", TEAL, "SUDenergie 供應區", "SUDenergie supply area", "SUDenergie 供給区域"),
      idc("Dudelange", MAGENTA, "Dudelange 供應區", "Dudelange supply area", "Dudelange 供給区域"),
    ],
    // 526 面中只有 233 面來源有填供應商（Creos 176、SUDenergie 54、Dudelange 3）；其餘 293 面以中性灰另列，不可被當成 Creos 範圍（Codex review 2026-12-16）
    otherColor: GREY, otherLabel: l3("供應商未標註", "Supplier not recorded", "供給事業者不明"),
    title: { props: ["section"], fallback: l3("天然氣供應區", "Gas supply area", "天然ガス供給区域") },
    fields: [
      { prop: "operator", label: l3("供應商", "Supplier", "供給事業者") },
      { prop: "commune_src", label: l3("市鎮（來源欄）", "Commune (source field)", "コミューン（出典欄）") },
      ...CM_FIELDS,
    ],
    legendNotes: [
      l3("能源部：以地籍段（section）為單位、有天然氣網可供應的區域 526 面，標供應商（Creos 176、SUDenergie 54、Dudelange 3 為有填者）；這是供應範圍，不是管線位置（管線在「油氣管線與儲槽」層）", "Ministry of Energy: 526 cadastral sections where a gas network can supply, with the supplier (Creos 176, SUDenergie 54, Dudelange 3 where stated); this is the service area, not pipeline positions (those are in the Gas pipelines and tanks layer)", "エネルギー省：地籍区画（section）単位で天然ガス網が供給できる区域 526、供給事業者付き（記載のあるもの：Creos 176・SUDenergie 54・Dudelange 3）。供給範囲でありパイプライン位置ではない（「ガスパイプラインとタンク」層を参照）"),
    ],
    popupNotes: [NEAREST, missing("operator", "供應商", "Supplier", "供給事業者")], sourceOrg: `${GP} — Ministère de l'Énergie`, sourceUrl: GP_URL,
    license: UNSTATED, fetchedAt: AT, opacity: 0.55, dashLabel: null, loading: loading("天然氣供應區", "gas supply areas", "天然ガス供給区域"), sourceNotes: [UNSTATED_NOTE],
  },
  {
    key: "luWaterQuality", file: "lu_water_quality.pmtiles", sourceId: "lu-water-quality", srcMinzoom: 7, srcMaxzoom: 14, color: TEAL, count: 154,
    parts: [point("lu-water-quality-circle", "stations", 7, mapGetter("station_type", { "Bio+PC+C": "bio_pc", "PC+C": "pc", Bio: "bio" }, "other"))],
    cats: [
      idc("bio_pc", TEAL, "生物與理化監測", "Biological and physico-chemical", "生物・理化学"),
      idc("pc", BLUE, "理化監測", "Physico-chemical", "理化学"),
      idc("bio", GREEN, "生物監測", "Biological", "生物"),
      idc("other", GREY, "其他", "Other", "その他"),
    ],
    title: { props: ["name"], fallback: l3("水質監測站", "Water-quality station", "水質観測所") },
    fields: [
      { prop: "code", label: l3("測站代碼", "Station code", "観測所コード"), kind: "code" },
      { prop: "water_body", label: l3("所屬水體", "Water body", "水体") },
      { prop: "water_body_code", label: l3("水體代碼", "Water body code", "水体コード"), kind: "code" },
      { prop: "station_type", label: l3("監測類型", "Monitoring type", "監視タイプ"), kind: "code" },
      ...CM_FIELDS,
    ],
    legendNotes: [
      l3("水管理局水框架指令（2021–2026）地表水監測站 154 站；只有位置與水體對照，水質數值在 AGE 另發的表格、不在本層；放大後顯示", "Water Management Agency surface-water monitoring stations under the Water Framework Directive (2021–2026): 154; positions and water-body links only, readings are in separate AGE tables and not in this layer; shown when zoomed in", "水管理局 水枠組指令（2021–2026）の地表水観測所 154。位置と水体の対応のみで、水質値は AGE の別表にあり本層には無い。拡大時に表示"),
    ],
    popupNotes: [NEAREST, missing("water_body", "所屬水體", "Water body", "水体")], sourceOrg: `${GP} — Administration de la gestion de l'eau (AGE)`, sourceUrl: GP_URL,
    license: l3("CC0 1.0（AGE 其他水資料集授權；本層未逐頁確認授權欄）", "CC0 1.0 (as other AGE water datasets; this layer's own licence field not checked)", "CC0 1.0（AGE の他の水データセットに準拠。本層のライセンス欄は未確認）"), fetchedAt: AT, opacity: 0.9, loading: loading("水質監測站", "water-quality stations", "水質観測所"),
  },
  {
    key: "luGroundwaterPoints", file: "lu_groundwater_points.pmtiles", sourceId: "lu-groundwater-points", srcMinzoom: 7, srcMaxzoom: 15, color: BLUE, count: 3_564,
    parts: [point("lu-groundwater-points-circle", "points", 7, mapGetter("source_collection", { "2265": "borehole", "629": "spring", "567": "intake" }, "other"), { small: true })],
    cats: [
      idc("borehole", BLUE, "水文地質鑽孔、觀測井", "Hydrogeological borehole or monitoring well", "水文地質ボーリング・観測井"),
      idc("spring", CYAN, "泉水", "Spring", "湧水"),
      idc("intake", MAGENTA, "飲用水取水點", "Drinking-water intake", "飲用水取水点"),
      idc("other", GREY, "其他", "Other", "その他"),
    ],
    title: { props: ["name"], fallback: l3("地下水點位", "Groundwater point", "地下水地点") },
    fields: [
      { prop: "source_collection", label: l3("類別", "Type", "種別"), map: GW_TYPE },
      { prop: "station", label: l3("點位編號", "Point ID", "地点番号"), kind: "code" },
      ...CM_FIELDS,
    ],
    legendNotes: [
      l3("水管理局地下水點位 3,564：水文地質鑽孔與觀測井 1,631、泉水 1,068、飲用水取水點 865；取水點與「飲用水蓄水池」層（753 處）不是同一批；只有位置，沒有水位或水質；放大後顯示", "Water Management Agency groundwater points: 3,564 (1,631 boreholes and monitoring wells, 1,068 springs, 865 drinking-water intakes); intakes are not the same set as the Drinking-water reservoirs layer (753); positions only, no levels or quality; shown when zoomed in", "水管理局の地下水地点 3,564（ボーリング・観測井 1,631・湧水 1,068・飲用水取水点 865）。取水点は「飲用水貯水池」層（753）と別セット。位置のみで水位・水質は無い。拡大時に表示"),
    ],
    popupNotes: [NEAREST], sourceOrg: `${GP} — Administration de la gestion de l'eau (AGE)`, sourceUrl: "https://data.public.lu/en/datasets/forages-hydrogeologiques/",
    license: CC0_L, fetchedAt: AT, opacity: 0.9, loading: loading("地下水點位", "groundwater points", "地下水地点"),
  },
  {
    key: "luRivers", file: "lu_rivers.pmtiles", sourceId: "lu-rivers", srcMinzoom: 6, srcMaxzoom: 13, color: BLUE, count: 106,
    parts: [line("lu-rivers-line", "rivers", 6, propGetter("modified"), { lineWidth: { Nein: [1.2, 2.6], Ja: [1.2, 2.6] } })],
    cats: [
      cat("natural", ["Nein"], BLUE, "河川水體（自然）", "River water body (natural)", "河川水体（自然）"),
      cat("modified", ["Ja"], CYAN, "重度改造水體（HMWB）", "Heavily modified water body (HMWB)", "人工改変の著しい水体（HMWB）"),
    ],
    title: { props: ["name"], fallback: l3("河川水體", "River water body", "河川水体") },
    fields: [
      { prop: "code", label: l3("水體代碼", "Water body code", "水体コード"), kind: "code" },
      { prop: "modified", label: l3("重度改造", "Heavily modified", "人工改変"), map: { Ja: l3("是", "Yes", "はい"), Nein: l3("否", "No", "いいえ") } },
      ...CM_FIELDS,
    ],
    legendNotes: [
      l3("水框架指令劃定的河川水體 106 個（2021 版；不是全部河道，小溪多半未列）；放大後顯示", "Rivers delineated as water bodies under the Water Framework Directive: 106 (2021; not every watercourse, small streams are mostly absent); shown when zoomed in", "水枠組指令で区分された河川水体 106（2021 年版。全河道ではなく小川の多くは含まれない）。拡大時に表示"),
    ],
    popupNotes: [NEAREST], sourceOrg: `${GP} — Administration de la gestion de l'eau (AGE)`, sourceUrl: "https://data.public.lu/en/datasets/cours-deau/",
    license: CC0_L, fetchedAt: AT, opacity: 0.85, dashLabel: null, loading: loading("河川水體", "river water bodies", "河川水体"),
  },
  {
    key: "luForestDistricts", file: "lu_forest_anf.pmtiles", sourceId: "lu-forest-districts", srcMinzoom: 6, srcMaxzoom: 14, color: GREEN, count: 106,
    parts: [
      fill("lu-forest-districts-fill", "districts", 6, constGetter("district"), { fillOpacity: 0.35 }),
      line("lu-forest-trails-line", "nature_trails", 8, constGetter("trail"), { lineWidth: { trail: [1.2, 2.6] } }),
    ],
    cats: [
      idc("district", GREEN, "森林分區（Triage）", "Forest district (Triage)", "森林区（Triage）", { parts: ["lu-forest-districts-fill"] }),
      idc("trail", AMBER, "自然教學步道（放大後顯示）", "Nature trail (when zoomed in)", "自然学習歩道（拡大時に表示）", { parts: ["lu-forest-trails-line"] }),
    ],
    title: { props: ["name"], fallback: l3("森林分區", "Forest district", "森林区") },
    fields: [
      { prop: "no", label: l3("分區編號", "District no.", "区番号"), kind: "code" },
      { prop: "region", label: l3("所屬大區", "Region", "地域") },
      { prop: "length_km", label: l3("步道長度", "Trail length", "歩道長"), kind: "num", unit: "km", digits: 1 },
      ...CM_FIELDS,
    ],
    legendNotes: [
      l3("自然森林局森林分區 64 個（Triage）與自然教學步道 42 條（其中 26 條與「健行步道」層同一路線，整份保留以維持完整）；森林員姓名、住址、手機不輸出；放大後顯示", "Nature and Forest Agency forest districts: 64 (Triage) and 42 nature trails (26 of them the same routes as the Hiking trails layer, kept whole for completeness); forest ranger names, addresses and mobile numbers omitted; shown when zoomed in", "自然森林局の森林区 64（Triage）と自然学習歩道 42（うち 26 は「ハイキング歩道」層と同ルートだが、完全性のため全件保持）。森林官の氏名・住所・携帯番号は出力しない。拡大時に表示"),
    ],
    popupNotes: [NEAREST], sourceOrg: `${GP} — Administration de la nature et des forêts (ANF)`, sourceUrl: "https://data.public.lu/en/datasets/local-nature-and-forest-districts/",
    license: CC0_L, fetchedAt: AT, opacity: 0.7, dashLabel: null, loading: loading("森林分區", "forest districts", "森林区"),
  },
  {
    key: "luBiosphere", file: "lu_biosphere.pmtiles", sourceId: "lu-biosphere", srcMinzoom: 6, srcMaxzoom: 13, color: GREEN, count: 59,
    parts: [fill("lu-biosphere-fill", "zones", 6, propGetter("zone"), { lowZoomHalo: YES_NO_HALO(10) })],
    cats: [
      cat("core", ["Zone centrale"], GREEN, "核心區", "Core zone", "核心地域"),
      cat("buffer", ["Zone tampon"], TEAL, "緩衝區", "Buffer zone", "緩衝地域"),
      cat("transition", ["Zone de transition"], AMBER, "過渡區", "Transition zone", "移行地域"),
    ],
    title: { props: ["name"], fallback: l3("生物圈保護區", "Biosphere reserve", "生物圏保存地域") },
    fields: [
      { prop: "zone", label: l3("分區", "Zone", "地域区分"), map: ZONE_FR },
      { prop: "area_text", label: l3("面積（來源文字）", "Area (source text)", "面積（出典の文字）") },
      ...CM_FIELDS,
    ],
    legendNotes: [
      l3("UNESCO Minett 生物圈（盧森堡南部）分區 59 面：核心區 6、緩衝區 52、過渡區 1；小面拉遠時以模糊外框標位置", "UNESCO Minett Biosphere (southern Luxembourg) zoning: 59 polygons (6 core, 52 buffer, 1 transition); small areas get a blurred outline when zoomed out", "UNESCO ミネット生物圏（ルクセンブルク南部）の区分 59 面（核心 6・緩衝 52・移行 1）。小さな面は縮小時にぼかした外枠で位置を示す"),
    ],
    popupNotes: [NEAREST], sourceOrg: `${GP} — Ministère de l'Environnement`, sourceUrl: GP_URL,
    license: UNSTATED, fetchedAt: AT, opacity: 0.6, dashLabel: null, loading: loading("生物圈保護區", "biosphere zones", "生物圏保存地域"), sourceNotes: [UNSTATED_NOTE],
  },
  {
    key: "luSettlementCores", file: "lu_settlement_cores.pmtiles", sourceId: "lu-settlement-cores", srcMinzoom: 6, srcMaxzoom: 13, color: AMBER, count: 308,
    parts: [fill("lu-settlement-cores-fill", "cores", 6, bandGetter("population", [500, 1000, 2500, 10000], ["s0", "s1", "s2", "s3", "s4"]), { lowZoomHalo: YES_NO_HALO(9) })],
    cats: [
      idc("s0", "#fde68a", "人口 <500", "<500 residents", "人口 <500"),
      idc("s1", AMBER, "500–999", "500–999", "500–999"),
      idc("s2", ORANGE, "1,000–2,499", "1,000–2,499", "1,000–2,499"),
      idc("s3", MAGENTA, "2,500–9,999", "2,500–9,999", "2,500–9,999"),
      idc("s4", "#7c3aed", "≥10,000", "≥10,000", "≥10,000"),
      idc("nodata", "#6b7280", "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）"),
    ],
    title: { props: [], fallback: l3("居住核心", "Settlement core", "居住中心") },
    fields: [
      { prop: "population", label: l3("人口", "Population", "人口"), kind: "num", digits: 0 },
      { prop: "cells", label: l3("居住格數", "Inhabited cells", "居住セル数"), kind: "num", digits: 0 },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
      { prop: "density_per_km2", label: l3("密度", "Density", "密度"), kind: "num", unit: l3("人/km²", "per km²", "人/km²"), digits: 0 },
      ...CM_FIELDS,
    ],
    legendNotes: [
      l3("以人口格網連成的居住密集聚落 308 個（Noyaux d'habitat），附人口與居住格數，人口加總約 62.2 萬；來源沒寫年份，推定與人口格網同為普查年；與「關鍵棲地」生態廊道無關", "308 contiguous densely inhabited settlement cores (Noyaux d'habitat) built from the population grid, with population and cell counts (about 622,000 in total); the source gives no year, presumably the same census year as the grid; unrelated to the ecological connectivity layer", "人口グリッドから連結した居住密集集落 308（Noyaux d'habitat）。人口とセル数付き（合計約 62.2 万）。出典に年の記載はなく、グリッドと同じ国勢調査年と推定。生態回廊層とは無関係"),
    ],
    popupNotes: [NEAREST], sourceOrg: GP, sourceUrl: GP_URL,
    license: UNSTATED, fetchedAt: AT, opacity: 0.6, dashLabel: null, loading: loading("居住核心", "settlement cores", "居住中心"), sourceNotes: [UNSTATED_NOTE],
  },
];

function missing(prop: string, zh: string, en: string, ja: string): PhNote {
  return { text: l3(`${zh}：來源無資料`, `${en}: no data in the source`, `${ja}：出典にデータなし`), when: (p) => p[prop] == null };
}
