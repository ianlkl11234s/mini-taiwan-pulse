/**
 * 美國屬地第 4–8 波（2026-12-24）規格驅動圖層：波多黎各、關島共用同一份產生器，由 `ustDataLayers.ts` 併入 `UST_DATA_SPECS`。
 * 資料、授權與限制見 taipei-gis-analytics `docs/topic-research/{puerto_rico,guam}_opendata/waves/w04–w08/`。
 * HOLD 不接；表演場館與遊樂類依名稱細分類收錄、動物收容救援照收（站主 2026-12-24 決定）。子圖層 id 寫成字面值（gisClickRegistry 測試以字面比對）。
 * 本檔只 import 型別（避免循環相依）。
 */
import type { L3, PhCat, PhCatGetter, PhField, PhPart } from "../../data/intlLayerShared";
import type { UstCc, UstLayerSpec, UstPartFile } from "./ustDataLayers";
import type { UstDataKey } from "./keys";
import type { UstW23Helpers } from "./ustW23Specs";

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const prop = (p: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", p], ""]], js: (o) => str(o[p]) });
const constant = (v: string): PhCatGetter => ({ expr: ["literal", v], js: () => v });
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
/** [原始值, 中, 英, 日] → PhField map */
const dict = (rows: readonly (readonly [string, string, string, string])[]): Record<string, L3> => Object.fromEntries(rows.map((r) => [r[0], l3(r[1], r[2], r[3])]));
const pick = (x: L3, locale: string) => (locale === "en" ? x.en : locale === "ja" ? x.ja : x.zh);
const f = (p: string, zh: string, en: string, ja: string, extra: Partial<PhField> = {}): PhField => ({ prop: p, label: l3(zh, en, ja), ...extra });
const num = (p: string, zh: string, en: string, ja: string, unit?: string | L3, extra: Partial<PhField> = {}): PhField => f(p, zh, en, ja, { kind: "num", ...(unit ? { unit } : {}), ...extra });
const acres = (p: string): PhField => f(p, "面積", "Area", "面積", { format: (v) => { const ha = Number(v) * 0.404686; return ha >= 100 ? `${(ha / 100).toFixed(1)} km²` : `${ha.toFixed(1)} ha`; } });

const PD = l3("公有領域（美國聯邦政府著作）", "Public domain (U.S. federal government work)", "パブリックドメイン（米国連邦政府著作物）");
const UNSTATED = l3("授權未明示", "License not stated", "ライセンスは明示されていない");
const ODBL = l3("ODbL 1.0（© OpenStreetMap contributors）", "ODbL 1.0 (© OpenStreetMap contributors)", "ODbL 1.0（© OpenStreetMap contributors）");
const OVERTURE = l3("Overture 逐筆授權（CDLA-Permissive-2.0／Apache-2.0／CC0-1.0）", "Per-record Overture licenses (CDLA-Permissive-2.0 / Apache-2.0 / CC0-1.0)", "Overture のレコード別ライセンス（CDLA-Permissive-2.0／Apache-2.0／CC0-1.0）");
const CCBY = l3("CC BY 4.0", "CC BY 4.0", "CC BY 4.0");
const MIT = l3("EPA 資料項目授權（MIT License）", "EPA item license (MIT License)", "EPA のアイテムライセンス（MIT License）");
const NDMC = l3("NDMC 許可（可商用與非商用，須署名）", "NDMC terms (commercial and non-commercial use with attribution)", "NDMC の利用許可（商用・非商用可、出典表示必須）");
const GBIF_LIC = l3("CC BY 4.0／CC0 1.0（各紀錄；已排除 CC BY-NC）", "CC BY 4.0 / CC0 1.0 per record (CC BY-NC excluded)", "CC BY 4.0／CC0 1.0（レコード別。CC BY-NC は除外）");
const FED_OVERTURE = l3("聯邦資料為公有領域；Overture 逐筆授權", "Federal data is public domain; Overture records carry their own licenses", "連邦データはパブリックドメイン、Overture はレコード別ライセンス");

const SRC_MAP = dict([
  ["overture", "Overture Maps（非官方）", "Overture Maps (unofficial)", "Overture Maps（非公式）"],
  ["imls_pls_fy2023", "IMLS 公共圖書館調查 2023", "IMLS Public Libraries Survey FY2023", "IMLS 公共図書館調査 2023"],
  ["fdic", "FDIC 銀行名冊", "FDIC BankFind", "FDIC BankFind"],
  ["fcc_query", "FCC 廣播電臺查詢", "FCC broadcast query", "FCC 放送局検索"],
  ["fcc_asr", "FCC 天線結構登記", "FCC Antenna Structure Registration", "FCC アンテナ構造物登録"],
  ["usgs_structures", "USGS 全國建物設施資料", "USGS National Structures", "USGS National Structures"],
  ["gsa_iolp", "GSA 聯邦房產清冊", "GSA property inventory", "GSA 連邦不動産目録"],
]);
const SRC = f("source", "資料來源", "Source", "出典", { map: SRC_MAP });

/** 子圖層 id（字面值）。 */
const PR_IDS = {
  wastewater: "pr-wastewater-circle", monitoring: "pr-monitoring-stations-circle",
  basinF: "pr-watersheds-fill", basinL: "pr-watersheds-line",
  svcF: "pr-water-service-fill", svcL: "pr-water-service-line", svcP: "pr-water-service-circle",
  dams: "pr-dams-circle", drought: "pr-drought-fill",
  sports: "pr-sports-facilities-circle", parksF: "pr-parks-fill", parksL: "pr-parks-line", parksP: "pr-parks-circle",
  beach: "pr-beach-stations-circle", cemF: "pr-cemeteries-fill", cemP: "pr-cemeteries-circle", funeral: "pr-funeral-services-circle",
  landfills: "pr-landfills-circle", recycling: "pr-recycling-circle", weather: "pr-weather-stations-circle", air: "pr-air-quality-circle",
  superF: "pr-superfund-fill", superL: "pr-superfund-line", superP: "pr-superfund-circle",
  forestF: "pr-national-forests-fill", forestL: "pr-national-forests-line", forestP: "pr-national-forests-circle",
  recsites: "pr-forest-recreation-circle", roadlessF: "pr-roadless-fill", roadlessL: "pr-roadless-line", roadlessP: "pr-roadless-circle",
  protF: "pr-protected-areas-fill", protL: "pr-protected-areas-line", protP: "pr-protected-areas-circle",
  habF: "pr-critical-habitat-fill", habL: "pr-critical-habitat-line", habP: "pr-critical-habitat-circle",
  wetlands: "pr-wetlands-fill", species: "pr-species-observations-fill",
  oz: "pr-opportunity-zones-fill", ozL: "pr-opportunity-zones-line", qct: "pr-qualified-tracts-fill", qctL: "pr-qualified-tracts-line",
  culture: "pr-culture-venues-circle", historic: "pr-historic-places-circle", attractions: "pr-attractions-circle", lodging: "pr-lodging-circle",
  cafes: "pr-food-cafes-circle", restaurants: "pr-food-restaurants-circle", worship: "pr-places-of-worship-circle",
  financial: "pr-financial-points-circle", services: "pr-public-services-circle",
  bcStations: "pr-broadcast-stations-circle", bcTowers: "pr-broadcast-towers-circle",
  incidents: "pr-pollution-incidents-circle", microplastics: "pr-microplastics-circle", coastal: "pr-coastal-survey-circle",
  marineStations: "pr-marine-stations-circle", tri: "pr-tri-manufacturing-circle", agri: "pr-agri-points-circle", animals: "pr-animal-services-circle",
} as const;
const GU_IDS = {
  wastewater: "gu-wastewater-circle", monitoring: "gu-monitoring-stations-circle", wq: "gu-water-quality-stations-circle",
  basinF: "gu-watersheds-fill", basinL: "gu-watersheds-line", streams: "gu-watersheds-streams-line",
  svcF: "gu-water-service-fill", svcL: "gu-water-service-line", svcP: "gu-water-service-circle",
  dams: "gu-dams-circle", shoreF: "gu-shore-protection-fill", shoreL: "gu-shore-protection-line", shoreP: "gu-shore-protection-circle",
  sports: "gu-sports-facilities-circle", parksF: "gu-parks-fill", parksL: "gu-parks-line", parksP: "gu-parks-circle",
  beach: "gu-beach-stations-circle", cemP: "gu-cemeteries-circle", funeral: "gu-funeral-services-circle",
  landfills: "gu-landfills-circle", weather: "gu-weather-stations-circle", noiseF: "gu-airport-noise-fill", noiseL: "gu-airport-noise-line",
  superF: "gu-superfund-fill", superL: "gu-superfund-line", superP: "gu-superfund-circle",
  invF: "gu-forest-inventory-fill", invL: "gu-forest-inventory-line", invP: "gu-forest-inventory-circle",
  protF: "gu-protected-areas-fill", protL: "gu-protected-areas-line", protP: "gu-protected-areas-circle",
  consF: "gu-conservation-areas-fill", consP: "gu-conservation-areas-circle",
  habF: "gu-critical-habitat-fill", habL: "gu-critical-habitat-line", habP: "gu-critical-habitat-circle",
  wetlands: "gu-wetlands-fill", species: "gu-species-observations-fill", zoningF: "gu-zoning-fill", zoningL: "gu-zoning-line",
  oz: "gu-opportunity-zones-fill", ozL: "gu-opportunity-zones-line", militaryF: "gu-military-areas-fill", militaryL: "gu-military-areas-line", militaryP: "gu-military-areas-circle",
  culture: "gu-culture-venues-circle", historic: "gu-historic-places-circle", attractions: "gu-attractions-circle", lodging: "gu-lodging-circle",
  cafes: "gu-food-cafes-circle", restaurants: "gu-food-restaurants-circle", worship: "gu-places-of-worship-circle",
  financial: "gu-financial-points-circle", services: "gu-public-services-circle",
  bcStations: "gu-broadcast-stations-circle", bcTowers: "gu-broadcast-towers-circle",
  incidents: "gu-pollution-incidents-circle", coastal: "gu-coastal-survey-circle",
  czm: "gu-marine-czm-line", mpaF: "gu-marine-protected-fill", mpaL: "gu-marine-protected-line",
  marineStations: "gu-marine-stations-circle", tri: "gu-tri-manufacturing-circle", soil: "gu-soil-types-fill", animals: "gu-animal-services-circle",
} as const;

// ───────────── 類別 ─────────────
const STATE = {
  superfund: [cat("final", ["列管中"], "#ef4444", "列管中", "Listed (NPL)", "指定中"), cat("deleted", ["已除名"], "#4ade80", "已除名", "Deleted", "指定解除")],
  landfill: [cat("open", ["Open"], "#f97316", "營運中", "Open", "稼働中"), cat("closed", ["Closed"], "#94a3b8", "已關閉", "Closed", "閉鎖")],
} as const;

export function w48SpecsFor(cc: UstCc, h: UstW23Helpers): UstLayerSpec[] {
  const pr = cc === "pr";
  const P = PR_IDS;
  const G = GU_IDS;
  const I = (pr ? PR_IDS : GU_IDS) as typeof PR_IDS;
  const A = h.fields;
  const N = h.nearest;
  const Z = pr ? 6 : 7;
  const n = <T>(a: T, b: T): T => (pr ? a : b);
  const file = (name: string) => `${cc}_${name}.pmtiles`;
  const src = (name: string) => `${cc}-${name.replace(/_/g, "-")}`;
  const extraFile = (name: string): UstPartFile => ({ file: file(name), sourceId: src(name), srcMinzoom: Z, srcMaxzoom: 14 });

  const point = (id: string, sourceLayer: string, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom: Z, cat: c, ...extra });
  const line = (id: string, sourceLayer: string, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom: Z, cat: c, ...extra });
  const fill = (id: string, sourceLayer: string, c: PhCatGetter, fillOpacity: number, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom: Z, cat: c, fillOpacity, ...extra });
  /** 面＋外框＋拉遠代表點（小面次像素時仍看得到） */
  const area = (ids: readonly [string, string, string], layer: string, c: PhCatGetter, opacity = 0.4): PhPart[] => [
    fill(ids[0], layer, c, opacity), line(ids[1], layer, c), point(ids[2], `${layer}_points`, c, { maxzoom: 10.5, small: true }),
  ];
  /** 密集點層拉遠時縮小 */
  const dense: Partial<PhPart> = { lowZoomPoint: { zoom: [9, 12], radius: 0.55, opacity: 0.75, stroke: 0 } };

  const specs: UstLayerSpec[] = [];
  interface Def {
    suffix: string; data: string; color: string; count: number; parts: PhPart[]; cats: readonly PhCat[];
    title: L3; titleProps?: readonly string[]; fields: readonly PhField[]; legend: readonly L3[]; popup?: readonly L3[];
    org: string | L3; url: string; license: string | L3; load: readonly [string, string, string];
    opacity?: number; partFiles?: Readonly<Record<string, UstPartFile>>; other?: L3; dashLabel?: L3 | null;
  }
  const add = (d: Def) => specs.push({
    key: `${cc}${d.suffix}` as UstDataKey, file: file(d.data), sourceId: src(d.data), srcMinzoom: Z, srcMaxzoom: 14, fetchedAt: "2026-12-24",
    color: d.color, count: d.count, parts: d.parts, cats: d.cats,
    ...(d.opacity !== undefined ? { opacity: d.opacity } : {}), ...(d.partFiles ? { partFiles: d.partFiles } : {}),
    ...(d.other ? { otherLabel: d.other, otherColor: "#94a3b8" } : {}), ...(d.dashLabel !== undefined ? { dashLabel: d.dashLabel } : {}),
    title: { props: [...(d.titleProps ?? ["name"])], fallback: d.title },
    fields: [...d.fields, ...A], legendNotes: d.legend,
    popupNotes: [...(d.popup ?? []).map((text) => ({ text })), N],
    sourceOrg: d.org, sourceUrl: d.url, license: d.license,
    loading: l3(`${h.name.zh}${d.load[0]}載入中`, `Loading ${h.name.en} ${d.load[1]}`, `${h.name.ja}の${d.load[2]}を読み込み中`),
  });

  const SITE_TYPE = dict([
    ["Well", "水井", "Well", "井戸"], ["Multiple wells", "井群", "Multiple wells", "井戸群"], ["Test hole not completed as a well", "試鑽孔", "Test hole", "試掘孔"], ["Collector or Ranney type well", "集水井", "Collector well", "集水井"],
    ["Stream", "河川", "Stream", "河川"], ["Canal", "渠道", "Canal", "水路"], ["Ditch", "溝渠", "Ditch", "溝"], ["Tidal stream", "感潮河段", "Tidal stream", "感潮河川"], ["Diversion", "引水道", "Diversion", "分水路"],
    ["Lake, Reservoir, Impoundment", "湖泊水庫", "Lake or reservoir", "湖・貯水池"], ["Playa", "乾鹽湖", "Playa", "プラヤ"], ["Atmosphere", "大氣（雨量等）", "Atmosphere", "大気（雨量など）"], ["Spring", "湧泉", "Spring", "湧水"],
    ["Estuary", "河口", "Estuary", "河口"], ["Wetland", "濕地", "Wetland", "湿地"], ["Coastal", "海岸", "Coastal", "沿岸"], ["Ocean", "海洋", "Ocean", "海洋"], ["Combined sewer", "合流下水道", "Combined sewer", "合流式下水道"], ["Storm sewer", "雨水下水道", "Storm sewer", "雨水管"],
    ["Tunnel, shaft, or mine", "隧道、豎井或礦坑", "Tunnel, shaft or mine", "トンネル・立坑・鉱山"], ["Outcrop", "露頭", "Outcrop", "露頭"], ["Sinkhole", "落水洞", "Sinkhole", "陥没穴"], ["Laboratory or sample-preparation area", "實驗室或樣品處理區", "Laboratory", "実験室"], ["Land", "陸域", "Land", "陸地"], ["Cave", "洞穴", "Cave", "洞窟"],
  ]);
  // ═════ 水資源 ═════
  const wwCats = [
    cat("major", ["Major"], "#38bdf8", "大型", "Major", "大規模"), cat("minor", ["Minor"], "#4ade80", "小型", "Minor", "小規模"),
    cat("other", ["Other/Nonclassified"], "#94a3b8", "未分級", "Not classified", "区分なし"),
  ];
  add({
    suffix: "Wastewater", data: "wastewater_plants", color: "#38bdf8", count: n(63, 6), parts: [point(I.wastewater, "plants", prop("size"))], cats: wwCats,
    title: l3("污水處理廠", "Wastewater plant", "下水処理場"),
    fields: [
      f("size", "規模", "Size", "規模", { map: catMap(wwCats) }),
      f("permit_status", "排放許可狀態", "Permit status", "排水許可の状態", { map: dict([["Effective", "有效", "Effective", "有効"], ["Terminated", "已終止", "Terminated", "終了"], ["Admin Continued", "行政展延中", "Administratively continued", "行政上の継続"], ["Expired", "已到期", "Expired", "失効"], ["Not Needed", "不需許可", "Not needed", "許可不要"]]) }),
      f("receiving_water", "承受水體", "Receiving water", "放流先水域"), f("npdes_id", "許可編號", "Permit number", "許可番号", { kind: "code" }),
    ],
    legend: [l3("以排放許可為單位，含已失效的許可；不代表現行運轉", "One record per discharge permit, including ended permits; not proof of current operation", "排水許可単位で、失効した許可も含む。現在の稼働を示すものではない")],
    org: "EPA FRS／ICIS-NPDES", url: "https://geodata.epa.gov/arcgis/rest/services/OEI/FRS_Wastewater/MapServer/0", license: PD, load: ["污水處理廠", "wastewater plants", "下水処理場"],
  });

  const monCats = [
    cat("well", ["Well", "Multiple wells", "Test hole not completed as a well", "Collector or Ranney type well"], "#a78bfa", "地下水井與試鑽孔", "Wells and test holes", "井戸・試掘孔"),
    cat("river", ["Stream", "Canal", "Ditch", "Tidal stream", "Diversion"], "#38bdf8", "河川與渠道", "Streams and canals", "河川・水路"),
    cat("lake", ["Lake, Reservoir, Impoundment", "Playa"], "#2dd4bf", "湖泊水庫", "Lakes and reservoirs", "湖沼・貯水池"),
    cat("weather", ["Atmosphere"], "#facc15", "氣象（雨量等）", "Atmosphere (rain gauges etc.)", "気象（雨量など）"),
    cat("spring", ["Spring"], "#4ade80", "湧泉", "Springs", "湧水"),
  ];
  add({
    suffix: "MonitoringStations", data: "monitoring_locations", color: "#38bdf8", count: n(7232, 313),
    parts: [point(I.monitoring, "sites", prop("category"), pr ? dense : {})], cats: monCats, other: l3("河口、海岸、下水道等", "Estuary, coast, sewer and other", "河口・海岸・下水道など"),
    title: l3("USGS 水文站位", "USGS monitoring location", "USGS 観測地点"),
    fields: [f("category", "站位類型", "Site type", "地点種別", { map: SITE_TYPE }), f("site_no", "站號", "Site number", "地点番号", { kind: "code" })],
    legend: [l3("歷年登錄的站位，不代表現在仍在觀測；不含觀測值", "Sites registered over the years, not necessarily active; no measurements", "過去に登録された地点で、現在観測中とは限らない。観測値は含まない")],
    org: "USGS Water Data", url: "https://waterdata.usgs.gov/", license: PD, load: ["水文站位", "monitoring locations", "観測地点"],
  });

  if (!pr) {
    const wqCats = [
      cat("ocean", ["Ocean", "BEACH Program Site-Ocean"], "#38bdf8", "海洋與海灘", "Ocean and beach", "海洋・海浜"),
      cat("estuary", ["Estuary", "BEACH Program Site-Estuary", "Wetland Estuarine-Forested"], "#2dd4bf", "河口", "Estuary", "河口"),
      cat("river", ["River/Stream", "Stream", "River/stream Effluent-Dominated", "Canal Drainage"], "#4ade80", "河川與排水", "Streams and drainage", "河川・排水路"),
      cat("well", ["Well", "Well: Test hole not completed as a well"], "#a78bfa", "地下水井", "Wells", "井戸"),
    ];
    add({
      suffix: "WaterQualityStations", data: "water_quality_stations", color: "#2dd4bf", count: 2448,
      parts: [point(G.wq, "stations", prop("category"), dense)], cats: wqCats, other: l3("大氣、湖泊、湧泉等", "Atmosphere, lakes, springs and other", "大気・湖沼・湧水など"),
      title: l3("水質採樣站", "Water quality station", "水質調査地点"),
      fields: [f("category", "站位類型", "Site type", "地点種別", { map: { ...SITE_TYPE, ...catMap(wqCats), ...dict([["Subsurface: Cave", "洞穴", "Cave", "洞窟"], ["Reservoir", "水庫", "Reservoir", "貯水池"], ["Facility Municipal Sewage (POTW)", "污水處理設施", "Sewage treatment facility", "下水処理施設"], ["Seep", "滲水", "Seep", "浸出水"], ["Facility Other", "其他設施", "Other facility", "その他施設"], ["Waste Sewer", "污水下水道", "Waste sewer", "汚水管"]]) } }), f("agency", "登錄機構", "Organization", "登録機関"), f("station_id", "站號", "Station ID", "地点番号", { kind: "code" })],
      legend: [l3("歷年採樣站位，多數已不再採樣；不含檢測值；不同機構在同一點各自登錄的會重疊。部分供應者授權未明示", "Historical sampling stations, mostly inactive; no results; organizations register the same spot separately. Some providers state no license", "過去の採水地点で大半は現在未使用。測定値なし。同一地点が機関ごとに重複。一部提供元はライセンス未明示")],
      org: "Water Quality Portal（USGS、EPA、Guam EPA 等）", url: "https://www.waterqualitydata.us/", license: l3("聯邦機關資料為公有領域；其他供應者授權未明示", "Federal records are public domain; other providers state no license", "連邦機関はパブリックドメイン、その他の提供元はライセンス未明示"), load: ["水質站", "water quality stations", "水質地点"],
    });
  }

  const basinCats = [
    cat("basin", ["basin"], "#38bdf8", "集水區（HUC12）", "Watersheds (HUC12)", "流域（HUC12）", pr ? {} : { parts: [G.basinF, G.basinL] }),
    ...(pr ? [] : [cat("stream", ["Channel Line", "Surface Connector", "Waterbody Connector"], "#2dd4bf", "溪流與水道", "Streams and connectors", "河道・水系線", { parts: [G.streams] })]),
  ];
  add({
    suffix: "Watersheds", data: "watersheds_streams", color: "#38bdf8", count: n(227, 940), cats: basinCats,
    parts: [fill(I.basinF, "basins", constant("basin"), 0.1), line(I.basinL, "basins", constant("basin")), ...(pr ? [] : [line(G.streams, "streams", prop("category"), { lineWidth: { "Channel Line": [0.8, 2], "Surface Connector": [0.5, 1.4], "Waterbody Connector": [0.5, 1.4] } })])],
    title: l3("集水區與水系", "Watershed / stream", "流域・河川"),
    fields: [f("huc12", "集水區代碼", "HUC12", "流域コード", { kind: "code" }), num("area_km2", "面積", "Area", "面積", "km²", { digits: 1 })],
    legend: [pr ? l3("USGS 第 12 級集水區界線", "USGS 12-digit watershed boundaries", "USGS の 12 桁流域界") : l3("USGS 第 12 級集水區與 3D 水系線", "USGS 12-digit watersheds and 3D hydrography lines", "USGS の 12 桁流域と 3D 水系線")],
    org: "USGS Watershed Boundary Dataset；3D Hydrography Program", url: "https://www.usgs.gov/national-hydrography", license: PD, load: ["集水區", "watersheds", "流域"],
  });

  const svcCats = [cat("system", ["System Sourced"], "#2dd4bf", "供水系統服務範圍", "Water system service area", "水道事業の給水区域")];
  add({
    suffix: "WaterServiceAreas", data: "water_service_areas", color: "#2dd4bf", count: n(71, 3), opacity: 0.8,
    parts: area([I.svcF, I.svcL, I.svcP], "systems", constant("System Sourced"), 0.3), cats: svcCats,
    title: l3("供水範圍", "Water service area", "給水区域"),
    fields: [num("population_served", "服務人口", "Population served", "給水人口", l3("人", "", "人")), f("pwsid", "供水系統編號", "System ID", "水道事業番号", { kind: "code" })],
    legend: [l3("部分邊界為模型推估；不含軍方供水；沒有範圍不代表沒有供水", "Some boundaries are modelled; military systems excluded; a gap does not mean no water supply", "一部の境界はモデル推定。軍の水道は含まない。空白は給水なしを意味しない")],
    org: "EPA Community Water System Service Area Boundaries", url: "https://www.epa.gov/ground-water-and-drinking-water", license: MIT, load: ["供水範圍", "water service areas", "給水区域"],
  });

  const damCats = [
    cat("hydro", ["Hydroelectric"], "#38bdf8", "發電", "Hydroelectric", "発電"), cat("irrigation", ["Irrigation"], "#4ade80", "灌溉", "Irrigation", "かんがい"),
    cat("supply", ["Water Supply"], "#2dd4bf", "供水", "Water supply", "上水"), cat("flood", ["Flood Risk Reduction"], "#f59e0b", "防洪", "Flood control", "治水"),
    cat("recreation", ["Recreation"], "#c084fc", "遊憩", "Recreation", "レクリエーション"),
  ];
  add({
    suffix: "Dams", data: "dams", color: "#38bdf8", count: n(36, 1), parts: [point(I.dams, "dams", prop("category"))], cats: damCats,
    title: l3("水壩", "Dam", "ダム"),
    fields: [
      f("category", "主要用途", "Primary purpose", "主目的", { map: catMap(damCats) }),
      f("hazard", "下游危害分級", "Downstream hazard class", "下流危険度区分", { map: dict([["High", "高", "High", "高"], ["Significant", "中", "Significant", "中"], ["Low", "低", "Low", "低"], ["Undetermined", "未定", "Undetermined", "未定"]]) }),
      num("height_ft", "壩高", "Height", "堤高", "ft"), f("year_completed", "完工年", "Completed", "竣工年", { kind: "year" }),
      f("owner_type", "所有權類型", "Owner type", "所有者区分", { map: dict([["Public Utility", "公用事業", "Public utility", "公益事業"], ["State", "州政府", "State", "州"], ["Private", "民間", "Private", "民間"], ["Local Government", "地方政府", "Local government", "地方政府"], ["Federal", "聯邦", "Federal", "連邦"]]) }),
      f("river", "河川", "River", "河川"),
    ],
    legend: [l3("只含全國水壩名冊收錄門檻以上的壩；危害分級是「若潰壩的下游影響」，不是現況安全評等", "Only dams above the National Inventory threshold; the hazard class rates downstream consequences, not current safety", "全米ダム台帳の基準以上のみ。危険度区分は決壊時の下流影響であり現状の安全評価ではない")],
    org: "USACE National Inventory of Dams", url: "https://nid.sec.usace.army.mil/", license: PD, load: ["水壩", "dams", "ダム"],
  });

  if (!pr) {
    const shoreCats = [
      cat("engineered", ["Engineered"], "#f97316", "工程護岸", "Engineered", "人工護岸"), cat("natural", ["Natural"], "#4ade80", "天然護岸", "Natural", "自然護岸"),
      cat("marginal", ["Marginal"], "#facc15", "簡易／狀況不佳", "Marginal", "簡易・不十分"), cat("none", ["None"], "#94a3b8", "未設護岸", "None", "護岸なし"),
    ];
    add({
      suffix: "ShoreProtection", data: "shore_protection", color: "#f97316", count: 209,
      parts: area([G.shoreF, G.shoreL, G.shoreP], "structures", prop("bankprotectiontype"), 0.6).map((p) => (p.geom === "point" ? { ...p, maxzoom: 13 } : p)),
      cats: shoreCats, other: l3("未填類型", "Type not recorded", "種別未記入"),
      title: l3("護岸設施", "Shore protection", "護岸施設"), titleProps: [],
      fields: [f("bankprotectiontype", "護岸類型", "Bank protection type", "護岸の種別", { map: catMap(shoreCats) })],
      legend: [l3("含天然與工程護岸；授權未明示", "Natural and engineered protection; license not stated", "自然・人工護岸を含む。ライセンス未明示")],
      org: "GovGuamGIS Shore_Protection", url: "https://services2.arcgis.com/FPJlJZYRsD8OhCWA/ArcGIS/rest/services/Shore_Protection/FeatureServer", license: UNSTATED, load: ["護岸", "shore protection", "護岸"],
    });
  }

  const beachCats = [cat("station", ["beach_monitoring_station", "beach_monitoring_stations"], "#2dd4bf", "海灘監測站", "Beach monitoring station", "海水浴場の観測地点")];
  add({
    suffix: "BeachStations", data: "beach_stations", color: "#2dd4bf", count: n(46, 93), parts: [point(I.beach, "stations", constant("beach_monitoring_station"))], cats: beachCats,
    title: l3("海灘監測站", "Beach monitoring station", "海水浴場の観測地点"),
    fields: [f("station_id", "站號", "Station ID", "地点番号", { kind: "code" }), f("agency", "監測機關", "Agency", "観測機関")],
    legend: [l3("監測站位置，不含檢測結果與即時警示", "Station locations only; no results or live advisories", "地点の位置のみ。測定結果やリアルタイム警報は含まない")],
    org: "EPA BEACON／Water Quality Portal", url: "https://www.epa.gov/waterdata/beach-advisory-and-closing-online-notification-beacon", license: PD, load: ["海灘監測站", "beach stations", "海水浴場の観測地点"],
  });

  // ═════ 環境氣候、廢棄物 ═════
  if (pr) {
    const droughtCats = [
      cat("d0", ["D0"], "#fde047", "D0 異常乾燥", "D0 Abnormally dry", "D0 異常乾燥"), cat("d1", ["D1"], "#fbbf77", "D1 中度乾旱", "D1 Moderate drought", "D1 中程度の干ばつ"),
      cat("d2", ["D2"], "#f97316", "D2 嚴重乾旱", "D2 Severe drought", "D2 深刻な干ばつ"),
    ];
    add({
      suffix: "DroughtMonitor", data: "drought_monitor", color: "#f97316", count: 25, opacity: 0.7, parts: [fill(P.drought, "drought", prop("category"), 0.7)], cats: droughtCats,
      title: l3("乾旱分級", "Drought category", "干ばつ区分"), titleProps: [],
      fields: [f("category", "分級", "Category", "区分", { map: catMap(droughtCats) })],
      legend: [l3("2026-12-15 那一週的快照，不是即時；沒有色塊的地方＝該週未列乾旱", "Snapshot for the week of 2026-12-15, not live; uncoloured areas were not in drought that week", "2026-12-15 の週の時点値でリアルタイムではない。色のない場所はその週の干ばつ指定なし")],
      org: "U.S. Drought Monitor（NDMC、USDA、NOAA）", url: "https://droughtmonitor.unl.edu/", license: NDMC, load: ["乾旱分級", "drought data", "干ばつ区分"],
    });
  }
  const weatherCats = [
    cat("cocorahs", ["CoCoRaHS 志願雨量站"], "#38bdf8", "志願雨量站（CoCoRaHS）", "CoCoRaHS volunteer gauges", "ボランティア雨量計（CoCoRaHS）"),
    cat("coop", ["COOP 合作觀測站"], "#4ade80", "合作觀測站（COOP）", "Cooperative observers (COOP)", "協力観測所（COOP）"),
    cat("wban", ["WBAN 正式氣象站（機場等）"], "#facc15", "正式氣象站（機場等）", "Official stations (airports etc.)", "正式気象観測所（空港など）"),
  ];
  add({
    suffix: "WeatherStations", data: "weather_stations", color: "#38bdf8", count: n(110, 11), parts: [point(I.weather, "stations", prop("category"))], cats: weatherCats,
    title: l3("氣象站", "Weather station", "気象観測所"),
    fields: [f("category", "站種", "Network", "観測網", { map: catMap(weatherCats) }), num("elevation_m", "海拔", "Elevation", "標高", "m"), f("station_id", "站號", "Station ID", "地点番号", { kind: "code" })],
    legend: [l3("只有站位，不是即時觀測值", "Station locations only, not live readings", "地点の位置のみで、リアルタイム観測値ではない")],
    org: "NOAA NCEI GHCN-Daily", url: "https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-daily", license: PD, load: ["氣象站", "weather stations", "気象観測所"],
  });
  if (pr) {
    const airCats = [cat("station", ["station"], "#c084fc", "現役空氣品質測站", "Active air quality station", "稼働中の大気測定局")];
    add({
      suffix: "AirQualityStations", data: "air_quality_stations", color: "#c084fc", count: 12, parts: [point(P.air, "stations", constant("station"))], cats: airCats,
      title: l3("空氣品質測站", "Air quality station", "大気測定局"),
      fields: [num("parameter_count", "監測項目數", "Parameters", "測定項目数"), f("parameters", "監測項目（原文）", "Parameters (source text)", "測定項目（原文）"), f("site_id", "站號", "Site ID", "局番号", { kind: "code" })],
      legend: [l3("只有站位，不含濃度值；現役＝未關閉且 2025-06-26 後仍有採樣", "Locations only, no concentrations; active = not closed and sampled since 2025-06-26", "位置のみで濃度は含まない。稼働中＝未閉鎖かつ 2025-06-26 以降に採取あり")],
      org: "EPA Air Quality System", url: "https://aqs.epa.gov/aqsweb/airdata/download_files.html", license: PD, load: ["空氣品質測站", "air quality stations", "大気測定局"],
    });
  }
  add({
    suffix: "SuperfundSites", data: "superfund_sites", color: "#ef4444", count: n(26, 2), parts: area([I.superF, I.superL, I.superP], "sites", prop("category"), 0.5), cats: STATE.superfund,
    title: l3("超級基金污染場址", "Superfund site", "スーパーファンド用地"),
    fields: [f("category", "狀態", "Status", "状態", { map: catMap(STATE.superfund) }), f("city", "所在地", "City", "所在地"), f("epa_id", "EPA 編號", "EPA ID", "EPA 番号", { kind: "code" })],
    legend: [l3("只含全國優先清單（NPL）場址；邊界是整治管理範圍，不代表污染擴散範圍", "National Priorities List sites only; boundaries are management areas, not contamination extent", "全国優先リスト（NPL）掲載地のみ。境界は管理区域で汚染の広がりではない")],
    org: "EPA Superfund NPL Site Boundaries", url: "https://www.epa.gov/superfund", license: PD, load: ["污染場址", "Superfund sites", "汚染用地"],
  });
  if (!pr) {
    const noiseCats = [
      cat("db85", ["85"], "#7f1d1d", "超過 85 dB", "Above 85 dB", "85 dB 超"), cat("db80", ["80"], "#dc2626", "80–85 dB", "80–85 dB", "80–85 dB"),
      cat("db75", ["75"], "#f97316", "75–80 dB", "75–80 dB", "75–80 dB"), cat("db70", ["70"], "#facc15", "70–75 dB", "70–75 dB", "70–75 dB"),
      cat("db65", ["65"], "#fde68a", "65–70 dB", "65–70 dB", "65–70 dB"),
      cat("line2020", ["line2020"], "#38bdf8", "關島機場 2020 年研究等值線", "2020 airport study contour lines", "2020 年空港調査の等値線", { parts: [G.noiseL] }),
    ];
    const level: PhCatGetter = { expr: ["case", ["has", "levelmean"], ["to-string", ["get", "levelmean"]], "line2020"], js: (o) => (o.levelmean == null ? "line2020" : String(o.levelmean)) };
    add({
      suffix: "AirportNoise", data: "airport_noise", color: "#f97316", count: 13, opacity: 0.75,
      parts: [fill(G.noiseF, "contours", level, 0.45, { filter: ["==", ["geometry-type"], "Polygon"] }), line(G.noiseL, "contours", level, { filter: ["==", ["geometry-type"], "LineString"] })],
      cats: noiseCats, title: l3("航空噪音等值線", "Aircraft noise contour", "航空機騒音コンター"), titleProps: [],
      fields: [num("levelmean", "噪音級", "Noise level", "騒音レベル", "dB"), f("layer", "研究版本", "Study", "調査版", { format: (v, locale) => pick(/2013/.test(v) ? l3("2013 年研究（Andersen 空軍基地周邊）", "2013 study (around Andersen AFB)", "2013 年調査（アンダーセン空軍基地周辺）") : l3("關島國際機場 2020 年研究", "2020 Guam airport study", "2020 年グアム国際空港調査"), locale) })],
      legend: [l3("規劃用模型推估，不是量測值；含 2020 國際機場與 2013 北部空軍基地兩套研究；授權未明示", "Planning model estimates, not measurements; two studies (2020 international airport, 2013 northern air base); license not stated", "計画用モデルの推計で実測値ではない。2020 年国際空港と 2013 年北部空軍基地の 2 調査。ライセンス未明示")],
      org: "GovGuamGIS（GIAA）", url: "https://services2.arcgis.com/FPJlJZYRsD8OhCWA/ArcGIS/rest/services/HazardsConstraints_Manmade/FeatureServer", license: UNSTATED, load: ["航空噪音", "noise contours", "騒音コンター"],
    });
  }
  add({
    suffix: "Landfills", data: "landfills", color: "#f97316", count: n(32, 2), parts: [point(I.landfills, "landfills", prop("category"))], cats: STATE.landfill,
    title: l3("掩埋場", "Landfill", "埋立処分場"),
    fields: [
      f("category", "狀態", "Status", "状態", { map: catMap(STATE.landfill) }), f("open_year", "啟用年", "Opened", "供用開始", { kind: "year" }), f("closed_year", "關閉年", "Closed", "閉鎖年", { kind: "year" }),
      f("expected_closure_year", "預計關閉年", "Expected closure", "閉鎖予定", { kind: "year" }), num("waste_in_place_tons", "已掩埋量", "Waste in place", "埋立量", l3("噸（美噸）", "short tons", "米トン")),
    ],
    legend: [l3("EPA 掩埋場沼氣計畫名冊；缺座標的場址未上圖", "EPA Landfill Methane Outreach database; sites without coordinates are not drawn", "EPA の埋立ガス事業データベース。座標のない施設は未表示")],
    org: "EPA Landfill Methane Outreach Program", url: "https://www.epa.gov/lmop/lmop-landfill-and-project-database", license: PD, load: ["掩埋場", "landfills", "埋立処分場"],
  });
  if (pr) {
    const recCats = [
      cat("centre", ["centre"], "#4ade80", "回收站／回收中心", "Recycling centre", "リサイクルセンター"), cat("container", ["container"], "#38bdf8", "回收箱", "Recycling container", "回収ボックス"),
      cat("untyped", ["未標類型"], "#94a3b8", "未標類型", "Type not stated", "種別未記載"),
    ];
    add({
      suffix: "RecyclingPoints", data: "recycling_points", color: "#4ade80", count: 19, parts: [point(P.recycling, "points", prop("category"))], cats: recCats,
      title: l3("回收點", "Recycling point", "リサイクル拠点"),
      fields: [f("category", "類型", "Type", "種別", { map: catMap(recCats) })],
      legend: [l3("OpenStreetMap 群眾圖資，數量明顯少於實際，不是完整名冊", "OpenStreetMap volunteer data, far fewer than reality; not a complete list", "OpenStreetMap の有志データで実数より大幅に少ない。網羅的な一覧ではない")],
      org: "© OpenStreetMap contributors", url: "https://www.openstreetmap.org/copyright", license: ODBL, load: ["回收點", "recycling points", "リサイクル拠点"],
    });
  }

  // ═════ 運動休閒、殯葬 ═════
  const sportCats = [
    cat("gym", ["gym"], "#f472b6", "健身房", "Gyms", "ジム"),
    cat("golf", ["golf_course", "golf_club", "disc_golf_course", "driving_range", "miniature_golf_course"], "#4ade80", "高爾夫", "Golf", "ゴルフ"),
    cat("court", ["basketball_court", "baseball_field", "tennis_court", "volleyball_court", "soccer_field"], "#fbbf24", "球場", "Courts and fields", "球技コート・グラウンド"),
    cat("pool", ["swimming_pool"], "#38bdf8", "游泳池", "Swimming pools", "プール"),
    cat("outdoor", ["surfing", "race_track", "skate_park", "shooting_range", "archery_range", "ice_skating_rink"], "#fb923c", "衝浪、賽道、滑板、射擊等", "Surfing, tracks, skating, shooting", "サーフィン・コース・スケート・射撃"),
  ];
  const SPORT_KIND = dict([
    ["gym", "健身房", "Gym", "ジム"], ["sport_or_fitness_facility", "運動健身場所", "Sport or fitness facility", "運動施設"], ["basketball_court", "籃球場", "Basketball court", "バスケットコート"],
    ["swimming_pool", "游泳池", "Swimming pool", "プール"], ["baseball_field", "棒球場", "Baseball field", "野球場"], ["surfing", "衝浪點", "Surf spot", "サーフスポット"], ["race_track", "賽道", "Race track", "レース場"],
    ["tennis_court", "網球場", "Tennis court", "テニスコート"], ["pool_billiards", "撞球場", "Billiards", "ビリヤード"], ["skate_park", "滑板場", "Skate park", "スケートパーク"], ["gymnastics_center", "體操館", "Gymnastics centre", "体操施設"],
    ["shooting_range", "射擊場", "Shooting range", "射撃場"], ["volleyball_court", "排球場", "Volleyball court", "バレーコート"], ["golf_course", "高爾夫球場", "Golf course", "ゴルフ場"], ["bowling_alley", "保齡球館", "Bowling alley", "ボウリング場"],
    ["soccer_field", "足球場", "Soccer field", "サッカー場"], ["archery_range", "射箭場", "Archery range", "アーチェリー場"], ["miniature_golf_course", "迷你高爾夫", "Mini golf", "パターゴルフ"], ["disc_golf_course", "飛盤高爾夫", "Disc golf", "ディスクゴルフ"],
    ["driving_range", "高爾夫練習場", "Driving range", "ゴルフ練習場"], ["ice_skating_rink", "溜冰場", "Ice rink", "スケートリンク"], ["golf_club", "高爾夫俱樂部", "Golf club", "ゴルフクラブ"],
  ]);
  add({
    suffix: "SportsFacilities", data: "sports_places", color: "#f472b6", count: n(1397, 88), parts: [point(I.sports, "places", prop("category"), pr ? dense : {})], cats: sportCats,
    other: l3("其他運動場所（保齡球、撞球、體操等）", "Other (bowling, billiards, gymnastics etc.)", "その他（ボウリング・ビリヤード・体操など）"),
    title: l3("運動場所", "Sports place", "スポーツ施設"),
    fields: [f("category", "類型", "Type", "種別", { map: SPORT_KIND })],
    legend: [l3("商家地點資料，含民營業者、可能已歇業；不是官方名冊", "Commercial place data including private businesses that may have closed; not an official list", "事業所の地点データで閉業を含む可能性があり、公式一覧ではない")],
    org: "Overture Maps Foundation", url: "https://docs.overturemaps.org/guides/places/", license: l3("CDLA-Permissive-2.0（部分來源另有授權）", "CDLA-Permissive-2.0 (some sources carry other licenses)", "CDLA-Permissive-2.0（一部は別ライセンス）"), load: ["運動場所", "sports places", "スポーツ施設"],
  });
  const parkCats = pr
    ? [cat("state", ["SP"], "#2dd4bf", "州立公園", "Commonwealth park", "州立公園"), cat("local", ["LP"], "#4ade80", "地方公園", "Local park", "地方公園")]
    : [cat("public", ["Public Park"], "#4ade80", "公園", "Public park", "公園"), cat("historic", ["National Historic Park"], "#f472b6", "國家歷史公園", "National historical park", "国立歴史公園")];
  add({
    suffix: "Parks", data: "parks", color: "#4ade80", count: n(413, 70), opacity: 0.85, parts: area([I.parksF, I.parksL, I.parksP], "parks", prop(n("category", "type")), 0.45), cats: parkCats,
    title: l3("公園", "Park", "公園"),
    fields: [f(n("category", "type"), "類型", "Type", "種別", { map: catMap(parkCats) }), ...(pr ? [f("manager_type", "管理者", "Manager", "管理者", { map: dict([["STAT", "州政府", "Commonwealth", "州政府"], ["UNK", "未標示", "Not stated", "不明"]]) })] : [])],
    legend: [pr ? l3("保護地清冊中的公園類，市鎮小公園可能未收", "Park records from the protected areas inventory; small municipal parks may be missing", "保護区台帳の公園区分で、小規模な市の公園は漏れる可能性") : l3("關島政府緊急應變圖台的公園面；授權未明示", "Park polygons from the Government of Guam emergency view; license not stated", "グアム政府の防災ビューの公園ポリゴン。ライセンス未明示")],
    org: n("USGS PAD-US 4.1", "GovGuamGIS"), url: n("https://www.usgs.gov/programs/gap-analysis-project/science/pad-us-data-overview", "https://services2.arcgis.com/FPJlJZYRsD8OhCWA/ArcGIS/rest/services"), license: pr ? PD : UNSTATED, load: ["公園", "parks", "公園"],
  });
  const cemCats = [cat("cemetery", ["cemetery"], "#c084fc", "墓園", "Cemetery", "墓地")];
  add({
    suffix: "Cemeteries", data: "cemeteries", color: "#c084fc", count: n(56, 17), opacity: 0.85,
    parts: pr ? [fill(P.cemF, "cemeteries", constant("cemetery"), 0.6), point(P.cemP, "cemeteries_points", constant("cemetery"), { maxzoom: 12, small: true })] : [point(G.cemP, "cemeteries", constant("cemetery"))],
    cats: cemCats, title: l3("墓園", "Cemetery", "墓地"), fields: pr ? [] : [SRC],
    legend: [pr ? l3("普查製圖用的墓園面，涵蓋不完整；多數沒有名稱", "Cartographic cemetery areas from the Census; coverage is incomplete and most are unnamed", "国勢調査の地図用墓地ポリゴンで網羅性は不完全。大半は名称なし") : l3("點位，不是墓區範圍；部分來源授權未明示", "Points, not cemetery extents; some sources state no license", "地点であり墓域ではない。一部の出典はライセンス未明示")],
    org: n("U.S. Census Bureau TIGER/Line 2025", "USGS National Structures；GovGuamGIS Ng_911"), url: n("https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.html", "https://carto.nationalmap.gov/arcgis/rest/services/structures/MapServer"),
    license: pr ? PD : l3("USGS 公有領域；GovGuamGIS 授權未明示", "USGS public domain; GovGuamGIS license not stated", "USGS はパブリックドメイン、GovGuamGIS はライセンス未明示"), load: ["墓園", "cemeteries", "墓地"],
  });
  const funeralCats = [cat("funeral", ["殯儀服務"], "#a78bfa", "殯儀服務", "Funeral services", "葬祭サービス")];
  add({
    suffix: "FuneralServices", data: "funeral_services", color: "#a78bfa", count: n(266, 2), parts: [point(I.funeral, "services", constant("殯儀服務"))], cats: funeralCats,
    title: l3("殯儀服務", "Funeral service", "葬祭業者"), fields: [],
    legend: [l3("商業地點資料，不是官方名冊；墓地範圍在墓園圖層", "Commercial place data, not an official list; cemetery areas are in the cemetery layer", "事業所の地点データで公式一覧ではない。墓地は墓地レイヤ")],
    org: "Overture Maps Foundation（places）", url: "https://docs.overturemaps.org/guides/places/", license: OVERTURE, load: ["殯儀服務", "funeral services", "葬祭業者"],
  });

  // ═════ 林業、生態保育 ═════
  if (pr) {
    const nfCats = [cat("forest", ["national_forest"], "#22c55e", "國家森林", "National forest", "国有林")];
    add({
      suffix: "NationalForests", data: "national_forests", color: "#22c55e", count: 1, opacity: 0.85, parts: area([P.forestF, P.forestL, P.forestP], "forests", constant("national_forest"), 0.4), cats: nfCats,
      title: l3("國家森林", "National forest", "国有林"), fields: [acres("acres")],
      legend: [l3("行政邊界含界內非聯邦土地；州有林見保護區圖層", "Administrative boundary including non-federal land inside; commonwealth forests are in the protected areas layer", "行政境界で内部の非連邦地を含む。州有林は保護区レイヤ")],
      org: "USDA Forest Service", url: "https://data.fs.usda.gov/geodata/edw/", license: CCBY, load: ["國家森林", "national forest", "国有林"],
    });
    const recCats = [
      cat("trail", ["TRAILHEAD"], "#f97316", "步道口", "Trailhead", "登山口"), cat("picnic", ["PICNIC SITE"], "#facc15", "野餐區", "Picnic site", "ピクニック場"),
      cat("view", ["OBSERVATION SITE", "INTERPRETIVE VISITOR CENTER (MAJOR)", "INTERPRETIVE SITE"], "#c084fc", "觀景與解說", "Viewing and interpretation", "展望・解説"),
      cat("info", ["INFO SITE/FEE STATION"], "#38bdf8", "資訊站／收費站", "Information / fee station", "案内所・料金所"),
    ];
    add({
      suffix: "ForestRecreationSites", data: "forest_recreation_sites", color: "#22c55e", count: 26, parts: [point(P.recsites, "sites", prop("category"))], cats: recCats,
      other: l3("其他遊憩據點", "Other recreation sites", "その他のレクリエーション地点"),
      title: l3("森林遊憩據點", "Forest recreation site", "森林レクリエーション地点"),
      fields: [f("category", "類型", "Type", "種別", { map: { ...catMap(recCats), "OTHER RECREATION CONCESSION SITE": l3("遊憩特許經營點", "Recreation concession", "レクリエーション事業地") } }), f("fee", "收費", "Fee", "料金", { map: dict([["Y", "收費", "Fee charged", "有料"], ["N", "不收費", "Free", "無料"]]) })],
      legend: [l3("只涵蓋 El Yunque 國家森林，不是全島景點", "El Yunque National Forest only, not island-wide attractions", "エル・ユンケ国有林内のみで全島の名所ではない")],
      org: "USDA Forest Service", url: "https://data.fs.usda.gov/geodata/edw/", license: CCBY, load: ["森林遊憩據點", "recreation sites", "森林レクリエーション地点"],
    });
    const roadlessCats = [cat("roadless", ["inventoried_roadless"], "#10b981", "盤點無道路區", "Inventoried roadless area", "道路のない区域")];
    add({
      suffix: "RoadlessAreas", data: "roadless_areas", color: "#10b981", count: 2, opacity: 0.85, parts: area([P.roadlessF, P.roadlessL, P.roadlessP], "areas", constant("inventoried_roadless"), 0.5), cats: roadlessCats,
      title: l3("無道路區", "Roadless area", "無道路区域"), fields: [f("forest", "所屬森林", "Forest", "所属国有林"), acres("acres")],
      legend: [l3("2001 年全國無道路規則的盤點區；只涵蓋 El Yunque", "Inventoried areas under the 2001 Roadless Rule; El Yunque only", "2001 年無道路規則の対象区域。エル・ユンケのみ")],
      org: "USDA Forest Service", url: "https://data.fs.usda.gov/geodata/edw/", license: CCBY, load: ["無道路區", "roadless areas", "無道路区域"],
    });
  }
  if (!pr) {
    const invCats = [cat("inventory", ["inventory"], "#22c55e", "森林資源盤點分區", "Forest inventory unit", "森林資源調査区画")];
    add({
      suffix: "ForestInventoryAreas", data: "forest_inventory_areas", color: "#22c55e", count: 89, opacity: 0.85, parts: area([G.invF, G.invL, G.invP], "areas", constant("inventory"), 0.35), cats: invCats,
      title: l3("森林盤點分區", "Forest inventory area", "森林調査区画"), fields: [num("acres_gis", "面積（GIS 計算）", "Area (GIS)", "面積（GIS 計算）", "acres", { digits: 1 })],
      legend: [l3("盤點分區，不是法定林地，也不代表區內全是森林；授權未明示", "Inventory units, not legal forest land nor proof of forest cover; license not stated", "調査用の区画で法定林地ではなく、全域が森林とも限らない。ライセンス未明示")],
      org: "GovGuamGIS Guam Forest System Inventory", url: "https://services2.arcgis.com/FPJlJZYRsD8OhCWA/ArcGIS/rest/services", license: UNSTATED, load: ["森林盤點分區", "forest inventory areas", "森林調査区画"],
    });
  }

  const protCats = [
    cat("marine", ["MPA"], "#6366f1", "海洋保護區", "Marine protected area", "海洋保護区"),
    cat("refuge", ["NWR"], "#facc15", "國家野生動物保護區", "National wildlife refuge", "国立野生生物保護区"),
    cat("wilderness", ["WA"], "#f97316", "荒野區", "Wilderness area", "原生自然地域"),
    cat("research", ["RNA", "REA"], "#c084fc", "研究保留區", "Research areas", "研究保護区"),
    cat("easement", ["CONE"], "#a3e635", "保育地役權", "Conservation easement", "保全地役権"),
    cat("conservation", ["SCA", "PCON"], "#2dd4bf", "地方與民間保育地", "Commonwealth and private conservation land", "州・民間の保全地"),
    ...(pr ? [] : [cat("govguam", ["govguam"], "#38bdf8", "關島政府保育區（授權未明示）", "GovGuam conservation areas (license not stated)", "グアム政府の保全区域（ライセンス未明示）", { parts: [G.consF, G.consP] })]),
  ];
  const ACCESS = dict([["OA", "開放進入", "Open access", "立入自由"], ["RA", "限制進入", "Restricted access", "立入制限あり"], ["XA", "禁止進入", "Closed", "立入禁止"], ["UK", "未知", "Unknown", "不明"]]);
  const MANAGER = dict([["FED", "聯邦", "Federal", "連邦"], ["TERR", "屬地政府", "Territorial", "準州政府"], ["STAT", "州政府", "Commonwealth", "州政府"], ["NGO", "民間團體", "NGO", "民間団体"], ["JNT", "共同管理", "Joint", "共同管理"], ["TRIB", "原住民族", "Tribal", "先住民族"]]);
  const protParts = area([I.protF, I.protL, I.protP], "areas", prop("designation"), 0.4);
  add({
    suffix: "ProtectedAreas", data: "protected_areas", color: "#2dd4bf", count: n(206, 19), opacity: 0.85,
    parts: [...protParts, ...(pr ? [] : [fill(G.consF, "areas", constant("govguam"), 0.35), point(G.consP, "areas_points", constant("govguam"), { maxzoom: 10.5, small: true })])],
    ...(pr ? {} : { partFiles: { [G.consF]: extraFile("conservation_areas"), [G.consP]: extraFile("conservation_areas") } }),
    cats: protCats, other: l3("其他指定區（特別遊憩管理區等）", "Other designations (recreation areas etc.)", "その他の指定区域"),
    title: l3("保護區", "Protected area", "保護区"),
    fields: [
      f("designation", "指定類型", "Designation", "指定区分", { map: { ...catMap(protCats), SRMA: l3("特別遊憩管理區", "Special recreation management area", "特別レクリエーション管理区域"), WSR: l3("原始與風景河川", "Wild and Scenic River", "原生景観河川"), NCA: l3("國家保育區", "National conservation area", "国立保全地域") } }),
      f("manager_type", "管理者", "Manager", "管理者", { map: MANAGER }), f("public_access", "公眾進入", "Public access", "一般立入", { map: ACCESS }), acres("acres"),
    ],
    legend: [l3("只收生態保育等級較高（GAP 1–2）的保護地；面互相重疊，面積不可加總；含海洋保護區", "Only GAP status 1–2 lands; areas overlap so do not add up; includes marine protected areas", "保全度の高い GAP 1–2 のみ。区域は重複するため面積は合算不可。海洋保護区を含む")],
    org: pr ? "USGS PAD-US 4.1" : "USGS PAD-US 4.1；GovGuamGIS", url: "https://www.usgs.gov/programs/gap-analysis-project/science/pad-us-data-overview",
    license: pr ? PD : l3("PAD-US 公有領域；GovGuamGIS 授權未明示", "PAD-US public domain; GovGuamGIS license not stated", "PAD-US はパブリックドメイン、GovGuamGIS はライセンス未明示"), load: ["保護區", "protected areas", "保護区"],
  });

  const habCats = [
    cat("endangered", ["Endangered"], "#ef4444", "瀕危物種", "Endangered", "絶滅危惧（Endangered）"), cat("threatened", ["Threatened"], "#fbbf24", "受威脅物種", "Threatened", "準絶滅危惧（Threatened）"),
    cat("proposed", ["proposed"], "#c084fc", "提議中（尚未公告）", "Proposed (not final)", "指定提案中"),
  ];
  const habGet: PhCatGetter = { expr: ["case", ["==", ["get", "category"], "提議中"], "proposed", ["to-string", ["get", "status"]]], js: (o) => (o.category === "提議中" ? "proposed" : str(o.status)) };
  add({
    suffix: "CriticalHabitat", data: "critical_habitat", color: "#ef4444", count: n(16, 22), opacity: 0.85, parts: area([I.habF, I.habL, I.habP], "habitat", habGet, 0.4), cats: habCats,
    title: l3("關鍵棲地", "Critical habitat", "重要生息地"), titleProps: ["name", "scientific_name"],
    fields: [
      f("scientific_name", "學名", "Scientific name", "学名"), f("status", "物種狀態", "Species status", "指定区分", { map: dict([["Endangered", "瀕危", "Endangered", "絶滅危惧"], ["Threatened", "受威脅", "Threatened", "準絶滅危惧"], ["Proposed Endangered", "提議列為瀕危", "Proposed endangered", "絶滅危惧への指定提案"], ["Proposed Threatened", "提議列為受威脅", "Proposed threatened", "準絶滅危惧への指定提案"]]) }),
      f("category", "公告階段", "Rule stage", "公告段階", { map: dict([["最終公告", "最終公告", "Final rule", "最終規則"], ["提議中", "提議中", "Proposed", "提案中"]]) }),
    ],
    legend: [l3("只含面狀棲地；不同物種的範圍互相重疊；跨區範圍只顯示本地部分", "Polygon habitat only; areas of different species overlap; cross-boundary areas show only the local part", "面的な生息地のみ。種ごとの区域は重複し、区域をまたぐ範囲は当地の部分のみ表示")],
    org: "USFWS Critical Habitat", url: "https://ecos.fws.gov/ecp/report/table/critical-habitat.html", license: PD, load: ["關鍵棲地", "critical habitat", "重要生息地"],
  });

  // category「NA」目前只有分類代碼 L（湖泊）的面（波多黎各 21 個，關島 0），併入池塘與湖泊
  const wetCats = [
    cat("riverine", ["Riverine"], "#38bdf8", "河道濕地", "Riverine", "河川"), cat("emergent", ["Freshwater Emergent Wetland"], "#a3e635", "淡水草澤", "Freshwater emergent", "淡水草本湿地"),
    cat("forested", ["Freshwater Forested/Shrub Wetland"], "#22c55e", "淡水林澤／灌叢", "Freshwater forested / shrub", "淡水の樹林・低木湿地"), cat("pond", ["Freshwater Pond", "Lake", "NA"], "#2dd4bf", "池塘與湖泊", "Ponds and lakes", "池・湖"),
    cat("estuary", ["Estuarine and Marine Wetland"], "#f59e0b", "河口與海岸濕地", "Estuarine and marine wetland", "河口・海岸湿地"), cat("deepwater", ["Estuarine and Marine Deepwater"], "#6366f1", "河口深水水域", "Estuarine deepwater", "河口の深い水域"),
  ];
  add({
    suffix: "Wetlands", data: "wetlands", color: "#22c55e", count: n(16357, 1878), opacity: 0.85, parts: [fill(I.wetlands, "wetlands", prop("category"), 0.6, { filter: ["!=", ["get", "water_zone"], "海洋深水"] })], cats: wetCats,
    other: l3("未分類", "Not classified", "区分なし"), title: l3("濕地", "Wetland", "湿地"), titleProps: [],
    fields: [f("category", "類型", "Type", "種別", { map: { ...catMap(wetCats) } }), f("code", "分類代碼", "Classification code", "分類コード", { kind: "code" }), acres("acres")],
    legend: [l3("航照判讀結果，不是法定濕地界線；沒有顯示外海（海洋深水）", "Aerial photo interpretation, not a regulatory boundary; open ocean (marine deepwater) is not shown", "空中写真判読で法定境界ではない。外洋（海の深い水域）は表示しない")],
    org: "USFWS National Wetlands Inventory", url: "https://www.fws.gov/program/national-wetlands-inventory", license: PD, load: ["濕地", "wetlands", "湿地"],
  });

  const br = pr ? [3000, 6000, 12000, 24000] : [150, 300, 600, 1200];
  const fmt = (x: number) => x.toLocaleString("en-US");
  const obsLabels = [`<${fmt(br[0]!)}`, ...br.slice(0, -1).map((x, i) => `${fmt(x)}–${fmt(br[i + 1]! - 1)}`), `≥${fmt(br[br.length - 1]!)}`];
  const obsCats = ["#440154", "#3b528b", "#21918c", "#5ec962", "#fde725"].map((color, i) => cat(`c${i}`, [`c${i}`], color, `${obsLabels[i]} 筆`, `${obsLabels[i]} records`, `${obsLabels[i]} 件`));
  add({
    suffix: "SpeciesObservations", data: "species_observations", color: "#5ec962", count: n(78, 19), opacity: 0.8, parts: [fill(I.species, "areas", step("observations", br), 0.75)], cats: obsCats,
    title: l3("物種觀測紀錄", "Species observation records", "生物観察記録"),
    fields: [num("observations", "觀測紀錄筆數", "Observation records", "観察記録数", l3("筆", "", "件"), { showMissing: true })],
    legend: [l3("顏色＝各行政區的觀測紀錄筆數，反映有多少人去記錄，不是物種豐度或族群數量", "Colour is the number of observation records per area; it reflects observer effort, not abundance", "色は行政区ごとの観察記録数で、観察の多さを示し生物の豊富さではない")],
    org: "GBIF.org", url: "https://www.gbif.org/", license: GBIF_LIC, load: ["觀測紀錄", "observation records", "観察記録"],
  });

  // ═════ 分區、政策區、軍事 ═════
  const zoneCats = [
    cat("oz", ["oz"], "#22d3ee", "機會區（Opportunity Zone）", "Opportunity Zones", "機会ゾーン", { parts: [I.oz, I.ozL] }),
    ...(pr ? [cat("qct", ["qct"], "#f472b6", "低收入住宅合格普查區（QCT）", "Qualified Census Tracts (LIHTC)", "適格国勢調査区（QCT）", { parts: [P.qct, P.qctL] })] : []),
  ];
  add({
    suffix: "PolicyZones", data: "policy_zones", color: "#22d3ee", count: n(1087, 25), opacity: 0.85,
    parts: [fill(I.oz, "opportunity_zones", constant("oz"), 0.35), line(I.ozL, "opportunity_zones", constant("oz")), ...(pr ? [fill(P.qct, "qct", constant("qct"), 0.35), line(P.qctL, "qct", constant("qct"))] : [])],
    cats: zoneCats, title: l3("政策分區", "Policy zone", "政策区域"),
    fields: [f("category", "分區種類", "Zone type", "区域の種類", { map: dict([["opportunity_zone", "機會區", "Opportunity Zone", "機会ゾーン"], ["qualified_census_tract_2026", "合格普查區（QCT，2026）", "Qualified Census Tract (2026)", "適格国勢調査区（2026）"]]) }), f("tract_geoid", "普查區代碼", "Census tract", "国勢調査区コード", { kind: "code" })],
    legend: [pr ? l3("兩類是不同制度、範圍會重疊，面積不可相加；機會區用 2010 普查區界", "Two different programmes with overlapping areas; do not add them up. Opportunity Zones use 2010 tracts", "別制度で区域が重複するため面積は合算不可。機会ゾーンは 2010 年の調査区") : l3("關島沒有合格普查區（QCT）紀錄；機會區用 2010 普查區界", "Guam has no Qualified Census Tract records; Opportunity Zones use 2010 tracts", "グアムに適格調査区の記録はない。機会ゾーンは 2010 年の調査区")],
    org: "U.S. HUD", url: "https://hudgis-hud.opendata.arcgis.com/", license: PD, load: ["政策分區", "policy zones", "政策区域"],
  });
  if (!pr) {
    const zc = [
      cat("agri", ["A"], "#84cc16", "農業區（A）", "Agricultural (A)", "農業（A）"), cat("r1", ["R-1"], "#facc15", "單戶住宅（R-1）", "Single-family residential (R-1)", "戸建住宅（R-1）"),
      cat("r2", ["R-2"], "#f59e0b", "多戶住宅（R-2）", "Multi-family residential (R-2)", "集合住宅（R-2）"), cat("com", ["C", "C & R-2"], "#ef4444", "商業（含商住混合）", "Commercial (incl. mixed)", "商業（複合含む）"),
      cat("ind", ["M", "M-1", "M-2"], "#a78bfa", "工業（M、M-1、M-2）", "Industrial (M, M-1, M-2)", "工業（M・M-1・M-2）"), cat("hotel", ["H"], "#38bdf8", "旅館度假（H）", "Hotel / resort (H)", "ホテル・リゾート（H）"),
      cat("pud", ["P.U.D."], "#f472b6", "計畫單元開發（PUD）", "Planned unit development", "一体開発（PUD）"),
    ];
    add({
      suffix: "Zoning", data: "zoning", color: "#facc15", count: 122, opacity: 0.75, parts: [fill(G.zoningF, "zones", prop("category"), 0.55), line(G.zoningL, "zones", prop("category"))], cats: zc,
      title: l3("土地使用分區", "Zoning", "用途地域"), titleProps: [],
      fields: [f("category", "分區", "Zone", "区分", { map: catMap(zc) }), num("area_ha", "面積", "Area", "面積", "ha", { digits: 1 })],
      legend: [l3("由地籍分區欄融合而成，不是法定分區圖；代碼中文為依慣例的譯名；授權未明示", "Dissolved from parcel zoning attributes, not a legal zoning map; names follow code conventions; license not stated", "地籍の区分欄を融合したもので法定の区域図ではない。名称はコードの慣例による。ライセンス未明示")],
      org: "GovGuamGIS", url: "https://services2.arcgis.com/FPJlJZYRsD8OhCWA/ArcGIS/rest/services", license: UNSTATED, load: ["土地分區", "zoning", "用途地域"],
    });
    const milCats = [cat("military", ["military_installation"], "#94a3b8", "軍事設施範圍", "Military installation", "軍事施設")];
    add({
      suffix: "MilitaryAreas", data: "military_areas", color: "#94a3b8", count: 3, opacity: 0.75, parts: area([G.militaryF, G.militaryL, G.militaryP], "areas", constant("military_installation"), 0.4), cats: milCats,
      title: l3("軍事設施", "Military installation", "軍事施設"), fields: [],
      legend: [l3("普查製圖用的概略範圍，不是地籍或管制界線；範圍內沒有其他資料不代表沒有設施", "Generalized Census map areas, not parcel or restriction boundaries", "国勢調査の地図用の概略範囲で、地籍や規制境界ではない")],
      org: "U.S. Census Bureau TIGER/Line 2025", url: "https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.html", license: PD, load: ["軍事設施範圍", "military areas", "軍事施設"],
    });
    const soilGroup = (id: string, color: string, label: string, values: string[]) => cat(id, values, color, `${label} 系`, `${label} series`, `${label} 系`);
    const soilCats = [
      soilGroup("agfayan", "#b45309", "Agfayan", ["Agfayan clay", "Agfayan-Akina association", "Agfayan-Akina-Rock outcrop association", "Agfayan-Rock outcrop complex"]),
      soilGroup("akina", "#ef4444", "Akina", ["Akina silty clay", "Akina-Agfayan association", "Akina-Atate association", "Akina-Atate sily clays", "Akina-Badland association", "Akina-Badland complex", "Akina-Urban land complex"]),
      soilGroup("guam", "#38bdf8", "Guam", ["Guam cobbly clay loam", "Guam-Saipan complex", "Guam-Urban land complex", "Guam-Yigo land complex"]),
      soilGroup("pulantat", "#facc15", "Pulantat", ["Pulantat clay", "Pulantat-Chacha clays", "Pulantat-Kagman clays", "Pulantat-Urban land complex"]),
      soilGroup("ritidian", "#94a3b8", "Ritidian", ["Ritidian-Rock outcrop complex"]),
      soilGroup("inarajan", "#2dd4bf", "Inarajan", ["Inarajan Variant mucky clay", "Inarajan clay", "Inarajan sandy clay loam"]),
      soilGroup("ylig", "#4ade80", "Ylig／Togcha", ["Ylig clay", "Togcha-Akina silty clays", "Togcho-Ylig complex"]),
    ];
    add({
      suffix: "SoilTypes", data: "soil_types", color: "#b45309", count: 1445, opacity: 0.8, parts: [fill(G.soil, "soil", prop("name"), 0.6)], cats: soilCats,
      other: l3("其他土系、水體與無資料", "Other series, water and no data", "その他の土壌・水面・データなし"), title: l3("土壤分類", "Soil map unit", "土壌区分"),
      fields: [f("description", "土壤單元說明（原文）", "Map unit (source text)", "土壌単位（原文）")],
      legend: [l3("土壤調查分類，調查年份未標；不是肥力或作物適栽圖；授權未明示", "Soil survey map units, survey year not stated; not a fertility or crop suitability map; license not stated", "土壌調査の区分で調査年不明。肥沃度や適作図ではない。ライセンス未明示")],
      org: "GovGuamGIS（USDA NRCS 分類名）", url: "https://services2.arcgis.com/FPJlJZYRsD8OhCWA/ArcGIS/rest/services/Soil_Types/FeatureServer", license: UNSTATED, load: ["土壤分類", "soil types", "土壌区分"],
    });
  }

  // ═════ 文化觀光、宗教、公共服務 ═════
  const cultureCats = [
    cat("library", ["圖書館"], "#4ade80", "圖書館", "Libraries", "図書館"), cat("museum", ["博物館"], "#f59e0b", "博物館", "Museums", "博物館"),
    cat("gallery", ["藝廊"], "#c084fc", "藝廊", "Galleries", "ギャラリー"), cat("center", ["文化中心"], "#f472b6", "文化中心", "Cultural centres", "文化センター"),
    cat("theatre", ["劇院與劇團"], "#ef4444", "劇院與劇團", "Theatres and companies", "劇場・劇団"), cat("hall", ["表演藝術中心與禮堂"], "#38bdf8", "表演藝術中心與禮堂", "Performing arts centres", "舞台芸術センター・公会堂"),
    cat("outdoor", ["戶外劇場"], "#a3e635", "戶外劇場", "Outdoor theatres", "野外劇場"), cat("concert", ["音樂廳與交響樂團"], "#2dd4bf", "音樂廳與交響樂團", "Concert halls and orchestras", "コンサートホール・楽団"),
    cat("live", ["現場音樂與舞廳"], "#818cf8", "現場音樂與舞廳", "Live music and ballrooms", "ライブ会場・舞踏場"), cat("dinner", ["晚餐劇場"], "#a16207", "晚餐劇場", "Dinner theatres", "ディナーシアター"),
  ].filter((c) => pr || ["museum", "gallery", "library", "center", "theatre", "dinner"].includes(c.id));
  add({
    suffix: "CultureVenues", data: "culture_venues", color: "#f59e0b", count: n(550, 17), parts: [point(I.culture, "venues", prop("category"))], cats: cultureCats,
    title: l3("文化設施", "Cultural venue", "文化施設"), fields: [f("category", "類型", "Type", "種別", { map: catMap(cultureCats) }), SRC],
    legend: [l3("細分類依店名判讀，認不出類型的沒有收，不是完整名冊", "Sub-types are read from the venue name; places whose type cannot be told are left out, so this is not a complete list", "細分類は名称から判断。種類が分からない施設は未収録で、完全な一覧ではない"), l3("交響樂團多為樂團登記地點；晚餐劇場含巡迴演出公司；只有位置，不含節目", "Orchestra points are often the organisation's address; dinner theatres include touring companies; no programmes", "交響楽団は団体の所在地が多い。ディナーシアターは巡回公演会社を含む。公演情報はない")],
    org: "IMLS Public Libraries Survey FY2023；Overture Maps Foundation", url: "https://www.imls.gov/research-evaluation/surveys/public-libraries-survey-pls", license: FED_OVERTURE, load: ["文化設施", "cultural venues", "文化施設"],
  });
  const histCats = [
    cat("building", ["建物"], "#f59e0b", "建築物", "Buildings", "建築物"), cat("district", ["歷史街區"], "#c084fc", "歷史街區", "Historic districts", "歴史地区"),
    cat("site", ["基地"], "#4ade80", "遺址地點", "Sites", "遺跡"), cat("object", ["物件"], "#f472b6", "物件與構造物", "Objects and structures", "記念物・構造物"),
  ];
  add({
    suffix: "HistoricPlaces", data: "historic_places", color: "#f59e0b", count: n(358, 68), parts: [point(I.historic, "places", prop("category"))], cats: histCats,
    title: l3("史蹟名錄", "National Register listing", "国家歴史登録財"),
    fields: [f("category", "類型", "Type", "種別", { map: catMap(histCats) }), f("national_historic_landmark", "國家歷史地標", "National Historic Landmark", "国定歴史建造物", { map: dict([["yes", "是", "Yes", "指定あり"]]) }), f("ref_id", "名錄編號", "Reference number", "登録番号", { kind: "code" })],
    legend: [l3("多數是示意點；考古點位置受限不公開，沒有點不代表沒有遺址", "Most points are indicative; restricted archaeological locations are withheld", "多くは目安の点。考古遺跡の位置は非公開で、点がなくても遺跡がないとは限らない")],
    org: "National Park Service, National Register of Historic Places", url: "https://www.nps.gov/subjects/nationalregister/", license: PD, load: ["史蹟", "historic places", "史跡"],
  });
  const attrCats = [
    cat("camp", ["露營地"], "#22c55e", "露營地", "Campgrounds", "キャンプ場"), cat("water", ["水上樂園"], "#38bdf8", "水上樂園", "Water parks", "ウォーターパーク"),
    cat("garden", ["植物園"], "#a3e635", "植物園", "Botanical gardens", "植物園"), cat("zoo", ["動物園"], "#f59e0b", "動物園", "Zoos", "動物園"), cat("aquarium", ["水族館"], "#2dd4bf", "水族館", "Aquariums", "水族館"),
    cat("trampoline", ["彈跳床與室內遊樂場"], "#c084fc", "彈跳床與室內遊樂場", "Trampoline and indoor play", "トランポリン・室内遊び場"),
    cat("theme", ["主題樂園與大型遊樂設施"], "#ef4444", "主題樂園與大型遊樂設施", "Theme parks and big rides", "テーマパーク・大型遊具"),
    cat("minigolf", ["迷你高爾夫"], "#fde047", "迷你高爾夫", "Mini golf", "ミニゴルフ"),
  ].filter((c) => (pr ? c.id !== "theme" : ["water", "garden", "zoo", "aquarium", "theme"].includes(c.id)));
  add({
    suffix: "Attractions", data: "attractions", color: "#22c55e", count: n(104, 6), parts: [point(I.attractions, "attractions", prop("category"))], cats: attrCats,
    title: l3("遊憩景點", "Attraction", "行楽施設"), fields: [f("category", "類型", "Type", "種別", { map: catMap(attrCats) })],
    legend: [l3("細分類依店名判讀，認不出類型的沒有收，不是完整名冊", "Sub-types are read from the venue name; places whose type cannot be told are left out, so this is not a complete list", "細分類は名称から判断。種類が分からない施設は未収録で、完全な一覧ではない"), l3("商業地點資料，不是官方名冊", "Commercial place data, not an official list", "事業所の地点データで公式一覧ではない")],
    org: "Overture Maps Foundation（places）", url: "https://docs.overturemaps.org/guides/places/", license: OVERTURE, load: ["遊憩景點", "attractions", "行楽施設"],
  });
  const lodgeCats = [
    cat("hotel", ["飯店"], "#38bdf8", "飯店", "Hotels", "ホテル"), cat("motel", ["汽車旅館"], "#f97316", "汽車旅館", "Motels", "モーテル"), cat("bnb", ["民宿"], "#f472b6", "民宿", "B&Bs", "民宿"),
    cat("resort", ["度假村"], "#facc15", "度假村", "Resorts", "リゾート"), cat("inn", ["旅店"], "#4ade80", "旅店", "Inns", "旅館"), cat("hostel", ["青年旅館"], "#c084fc", "青年旅館", "Hostels", "ホステル"),
    cat("other_lodging", ["其他住宿"], "#94a3b8", "其他住宿", "Other lodging", "その他の宿泊"),
  ];
  add({
    suffix: "Lodging", data: "lodging", color: "#38bdf8", count: n(1426, 76), parts: [point(I.lodging, "lodging", prop("category"), pr ? dense : {})], cats: lodgeCats,
    title: l3("住宿", "Lodging", "宿泊施設"), fields: [f("category", "類型", "Type", "種別", { map: catMap(lodgeCats) })],
    legend: [l3("不含露營地與整棟出租民宅；不代表合法登記旅宿", "Excludes campgrounds and whole-home rentals; not a list of registered lodging", "キャンプ場と一棟貸し民泊は含まない。許可登録宿の一覧ではない")],
    org: "Overture Maps Foundation（places）", url: "https://docs.overturemaps.org/guides/places/", license: OVERTURE, load: ["住宿", "lodging", "宿泊施設"],
  });
  const foodCats = [
    cat("restaurant", ["餐廳"], "#f97316", "餐廳", "Restaurants", "レストラン", { parts: [I.restaurants] }), cat("fast_food", ["速食與簡餐"], "#facc15", "速食與簡餐", "Fast food and casual", "ファストフード・軽食", { parts: [I.restaurants] }),
    cat("coffee", ["咖啡與飲料"], "#2dd4bf", "咖啡與飲料", "Coffee and drinks", "カフェ・飲料", { parts: [I.cafes] }), cat("bar", ["酒吧與酒廠"], "#c084fc", "酒吧與酒廠", "Bars and breweries", "バー・醸造所", { parts: [I.cafes] }),
    cat("bakery", ["烘焙甜點"], "#f472b6", "烘焙甜點", "Bakeries and sweets", "ベーカリー・菓子", { parts: [I.cafes] }), cat("other_food", ["其他餐飲"], "#94a3b8", "其他餐飲", "Other food", "その他の飲食", { parts: [I.cafes] }),
  ];
  add({
    suffix: "FoodPlaces", data: "food_places", color: "#f97316", count: n(7772, 201),
    parts: [point(I.cafes, "cafes_bars", prop("category"), pr ? dense : {}), point(I.restaurants, "restaurants", prop("category"), pr ? dense : {})], cats: foodCats,
    title: l3("餐飲店家", "Food and drink place", "飲食店"), fields: [f("category", "類型", "Type", "種別", { map: catMap(foodCats) })],
    legend: [l3("只收可信度 0.95 以上的店家，實際比這多很多，不可拿來算密度", "Only places with confidence 0.95+; far fewer than reality, do not use for density", "信頼度 0.95 以上のみ。実数はずっと多く、密度の算出には使えない")],
    org: "Overture Maps Foundation（places）", url: "https://docs.overturemaps.org/guides/places/", license: OVERTURE, load: ["餐飲店家", "food places", "飲食店"],
  });
  const worshipCats = [
    cat("christian", ["基督宗教"], "#38bdf8", "基督宗教", "Christian", "キリスト教"), cat("muslim", ["清真寺"], "#4ade80", "清真寺", "Mosques", "モスク"), cat("jewish", ["猶太會堂"], "#facc15", "猶太會堂", "Synagogues", "シナゴーグ"),
    cat("hindu", ["印度教"], "#f472b6", "印度教", "Hindu", "ヒンドゥー教"), cat("buddhist", ["佛教"], "#f97316", "佛教", "Buddhist", "仏教"),
  ];
  add({
    suffix: "PlacesOfWorship", data: "places_of_worship", color: "#38bdf8", count: n(2604, 77), parts: [point(I.worship, "places", prop("category"), pr ? dense : {})], cats: worshipCats,
    title: l3("禮拜場所", "Place of worship", "礼拝施設"), fields: [f("category", "宗教", "Religion", "宗教", { map: catMap(worshipCats) })],
    legend: [l3("只收可信度 0.8 以上的禮拜場所；不含宗教團體辦公室與宗教學校，來源分類可能有誤", "Confidence 0.8+ only; excludes offices and religious schools; source categories may be wrong", "信頼度 0.8 以上のみ。事務所や宗教学校は除く。分類誤りの可能性")],
    org: "Overture Maps Foundation（places）", url: "https://docs.overturemaps.org/guides/places/", license: OVERTURE, load: ["禮拜場所", "places of worship", "礼拝施設"],
  });
  const finCats = [
    cat("branch", ["銀行分行"], "#38bdf8", "銀行分行", "Bank branches", "銀行支店"), cat("credit_union", ["信用合作社"], "#4ade80", "信用合作社", "Credit unions", "信用組合"),
    cat("atm", ["ATM"], "#facc15", "ATM", "ATMs", "ATM"), ...(pr ? [cat("crypto", ["加密貨幣 ATM"], "#f472b6", "加密貨幣 ATM", "Crypto ATMs", "暗号資産 ATM")] : []),
  ];
  add({
    suffix: "FinancialPoints", data: "financial_points", color: "#38bdf8", count: n(385, 31), parts: [point(I.financial, "points", prop("category"))], cats: finCats,
    title: l3("金融服務點", "Financial service point", "金融サービス拠点"), fields: [f("category", "類型", "Type", "種別", { map: catMap(finCats) }), SRC],
    legend: [l3("銀行分行取聯邦存款保險公司名冊；信用合作社與 ATM 取商業地點資料，不完整", "Bank branches come from FDIC; credit unions and ATMs come from place data and are incomplete", "銀行支店は FDIC、信用組合と ATM は地点データで網羅的ではない")],
    org: "FDIC BankFind；Overture Maps Foundation", url: "https://banks.data.fdic.gov/", license: FED_OVERTURE, load: ["金融服務點", "financial points", "金融拠点"],
  });
  const svcPtCats = [
    cat("post", ["郵局"], "#38bdf8", "郵局", "Post offices", "郵便局"), cat("hall", ["市政廳／村辦公室"], "#f59e0b", pr ? "市政廳" : "村辦公室", pr ? "Town halls" : "Village offices", pr ? "市庁舎" : "村役場"),
    cat("federal", ["聯邦建物（含租用）"], "#c084fc", "聯邦建物（含租用）", "Federal buildings (incl. leased)", "連邦施設（賃借含む）"),
  ];
  add({
    suffix: "PublicServices", data: "public_services", color: "#38bdf8", count: n(259, 30), parts: [point(I.services, "services", prop("category"))], cats: svcPtCats,
    title: l3("公共服務據點", "Public service site", "公共サービス拠点"), fields: [f("category", "類型", "Type", "種別", { map: catMap(svcPtCats) }), SRC],
    legend: [l3("非完整名冊；法院在法院圖層", "Not a complete list; courts are in the courts layer", "網羅的な一覧ではない。裁判所は裁判所レイヤ")],
    org: "USGS National Structures；GSA Inventory of Owned and Leased Properties", url: "https://carto.nationalmap.gov/arcgis/rest/services/structures/MapServer", license: PD, load: ["公共服務據點", "public services", "公共サービス拠点"],
  });
  const bcCats = [
    cat("fm", ["FM 廣播"], "#38bdf8", "FM 廣播", "FM radio", "FM 放送", { parts: [I.bcStations] }), cat("am", ["AM 廣播"], "#f59e0b", "AM 廣播", "AM radio", "AM 放送", { parts: [I.bcStations] }),
    cat("tv", ["電視"], "#f472b6", "電視", "Television", "テレビ", { parts: [I.bcStations] }), cat("tower", ["天線結構"], "#c084fc", "高塔天線結構", "Antenna structures", "アンテナ構造物", { parts: [I.bcTowers] }),
  ];
  add({
    suffix: "BroadcastAntennas", data: "broadcast_antennas", color: "#c084fc", count: n(1099, 63),
    parts: [point(I.bcTowers, "towers", prop("category"), { small: true }), point(I.bcStations, "stations", prop("category"))], cats: bcCats,
    title: l3("廣播與天線", "Broadcast station / antenna", "放送局・アンテナ"), titleProps: ["name"],
    fields: [
      f("category", "類型", "Type", "種別", { map: catMap(bcCats) }), f("frequency", "頻率", "Frequency", "周波数"), f("community", "服務社區", "Community of license", "免許地域"),
      num("height_m", "高度", "Height", "高さ", "m", { digits: 1 }), f("built_year", "建造年", "Built", "建設年", { kind: "year" }), SRC,
    ],
    legend: [l3("電臺位置取通訊委員會查詢；天線結構只含需向航空主管機關通報的高塔；不含執照人姓名與地址", "Stations from FCC queries; structures only include towers requiring FAA notice; no licensee names or addresses", "局は FCC 検索、構造物は FAA 届出対象の高い塔のみ。免許人の氏名・住所は含まない")],
    org: "Federal Communications Commission", url: "https://www.fcc.gov/media/radio/fm-query", license: PD, load: ["廣播與天線", "antennas", "放送局・アンテナ"],
  });

  // ═════ 海洋 ═════
  const incCats = [cat("oil", ["Oil"], "#f97316", "油污", "Oil", "油"), cat("chemical", ["Chemical"], "#c084fc", "化學品", "Chemical", "化学物質"), cat("other_threat", ["Other"], "#38bdf8", "其他事件", "Other incidents", "その他")];
  add({
    suffix: "PollutionIncidents", data: "marine_environment", color: "#f97316", count: n(74, 23), parts: [point(I.incidents, "incidents", prop("category"))], cats: incCats,
    other: l3("未分類", "Not classified", "区分なし"), title: l3("海洋污染事件", "Marine incident", "海洋事故"),
    fields: [f("category", "威脅類型", "Threat", "脅威の種類", { map: catMap(incCats) }), f("open_date", "立案日期", "Opened", "受付日", { kind: "code" }), f("commodity", "物質（原文）", "Commodity (source text)", "物質（原文）"), num("max_potential_release_gal", "最大可能外洩量", "Max potential release", "最大流出可能量", "gal")],
    legend: [l3("位置是來源登記的概略座標", "Positions are the approximate coordinates recorded by the source", "位置は出典に登録されたおおよその座標"), l3("歷年事件，不是現況；只含聯邦海洋暨大氣總署介入者，含少數非污染事件（天候、失蹤等）", "Past incidents, not current conditions; only those NOAA responded to, including a few non-pollution cases", "過去の事例で現況ではない。NOAA が対応した件のみで、汚染以外も少数含む")],
    org: "NOAA IncidentNews", url: "https://incidentnews.noaa.gov/", license: PD, load: ["海洋污染事件", "marine incidents", "海洋事故"],
  });
  if (pr) {
    const mpCats = [cat("water", ["Ocean water"], "#38bdf8", "海水樣本", "Ocean water samples", "海水サンプル"), cat("nurdle", ["Nurdle Patrol"], "#f97316", "塑膠原料粒（海灘調查）", "Nurdle Patrol beach surveys", "ペレット海浜調査")];
    add({
      suffix: "Microplastics", data: "marine_environment", color: "#38bdf8", count: 406, parts: [point(P.microplastics, "microplastics", prop("name"))], cats: mpCats,
      title: l3("微塑膠樣本（周邊加勒比海）", "Microplastics sample (surrounding Caribbean)", "マイクロプラスチック試料（周辺カリブ海）"), titleProps: [],
      fields: [
        f("name", "樣本類型", "Sample type", "試料の種類", { map: catMap(mpCats) }),
        f("category", "濃度分級", "Concentration class", "濃度区分", { map: dict([["Very Low", "很低", "Very low", "非常に低い"], ["Low", "低", "Low", "低い"], ["Medium", "中", "Medium", "中"], ["High", "高", "High", "高い"], ["Very High", "很高", "Very high", "非常に高い"]]) }),
        num("value", "量測值", "Value", "測定値", undefined, { digits: 3 }), f("unit", "單位", "Unit", "単位", { kind: "code" }), f("sample_date", "採樣日", "Sampled", "採取日", { kind: "code" }), f("organization", "採樣單位", "Organization", "採取機関"),
      ],
      legend: [l3("周邊加勒比海歷年樣本，不是現況；兩類單位不同，不可直接比較", "Past samples from surrounding Caribbean waters; the two types use different units and are not comparable", "周辺カリブ海の過去の試料。2 種類は単位が異なり直接比較できない")],
      org: "NOAA NCEI", url: "https://www.ncei.noaa.gov/products/microplastics", license: l3("CC0 1.0", "CC0 1.0", "CC0 1.0"), load: ["微塑膠樣本", "microplastics", "マイクロプラスチック試料"],
    });
  }
  const coastCats = [cat("reef", ["reef_fish_survey_site"], "#2dd4bf", "珊瑚礁魚類調查站位", "Reef fish survey site", "サンゴ礁魚類の調査地点")];
  add({
    suffix: "CoastalSurveySites", data: "coastal_survey_sites", color: "#2dd4bf", count: n(901, 328), parts: [point(I.coastal, "sites", constant("reef_fish_survey_site"), { small: true })], cats: coastCats,
    title: l3("珊瑚礁調查站位", "Reef survey site", "サンゴ礁調査地点"),
    fields: [f("first_year", "首次調查年", "First surveyed", "初回調査年", { kind: "year" }), f("last_year", "最近調查年", "Last surveyed", "直近調査年", { kind: "year" })],
    legend: [l3("抽樣調查站位，多數只調查一次，不是固定監測站；不含調查數值", "Sampled survey sites, mostly visited once, not fixed stations; no results", "標本調査地点で多くは 1 回のみ。定点ではなく調査値は含まない")],
    org: "NOAA Coral Reef Conservation Program（NCEI）", url: "https://www.coris.noaa.gov/", license: PD, load: ["調查站位", "survey sites", "調査地点"],
  });
  const stCats = [
    cat("tide", ["水位站（CO-OPS）"], "#60a5fa", "水位站", "Water level stations", "水位観測所"), cat("buoy", ["浮標"], "#e879f9", "浮標", "Buoys", "ブイ"), cat("fixed", ["固定站"], "#a3e635", "固定站", "Fixed platforms", "固定観測点"),
  ];
  add({
    suffix: "MarineStations", data: "marine_stations", color: "#60a5fa", count: n(22, 4), parts: [point(I.marineStations, "stations", prop("category"))], cats: stCats,
    title: l3("海象觀測站", "Marine station", "海象観測地点"), fields: [f("category", "類型", "Type", "種別", { map: catMap(stCats) }), f("agency", "營運單位", "Operator", "運用機関"), f("station_id", "站號", "Station ID", "地点番号", { kind: "code" })],
    legend: [l3("只有站位，不是即時觀測值；不含遠海浮標", "Locations only, not live readings; offshore buoys outside the area excluded", "位置のみでリアルタイム値ではない。遠洋ブイは含まない")],
    org: "NOAA CO-OPS、NOAA National Data Buoy Center", url: "https://www.ndbc.noaa.gov/", license: PD, load: ["海象站", "marine stations", "海象観測地点"],
  });
  if (!pr) {
    const mpaCats = [
      cat("no_take", ["Commercial and Recreational Fishing Prohibited"], "#ef4444", "禁止商業與休閒漁撈", "Commercial and recreational fishing prohibited", "商業・遊漁とも禁止", { parts: [G.mpaF, G.mpaL] }),
      cat("com_ban", ["Commercial Fishing Prohibited"], "#f97316", "禁止商業漁撈", "Commercial fishing prohibited", "商業漁業を禁止", { parts: [G.mpaF, G.mpaL] }),
      cat("limited", ["Commercial Fishing Restricted", "Commercial and Recreational Fishing Restricted"], "#facc15", "限制漁撈", "Fishing restricted", "漁業を制限", { parts: [G.mpaF, G.mpaL] }),
      cat("open", ["No Site Restrictions"], "#38bdf8", "無場域漁撈限制", "No site restrictions", "区域の制限なし", { parts: [G.mpaF, G.mpaL] }),
      cat("mixed", ["Commercial Fishing Restricted and Recreational Fishing Prohibited", "Commercial Fishing Prohibited and Recreational Fishing Restricted"], "#c084fc", "一類禁止、另一類限制", "One fishery prohibited, the other restricted", "一方は禁止・他方は制限", { parts: [G.mpaF, G.mpaL] }),
      cat("unknown", ["Restrictions Unknown"], "#94a3b8", "限制不明", "Restrictions unknown", "制限不明", { parts: [G.mpaF, G.mpaL] }),
      cat("czm", ["coastal_zone_management"], "#14b8a6", "沿岸管理區界", "Coastal zone boundary", "沿岸域管理区域の境界", { parts: [G.czm] }),
    ];
    add({
      suffix: "MarineProtected", data: "marine_protected", color: "#38bdf8", count: 11, opacity: 0.85,
      parts: [line(G.czm, "czm", constant("coastal_zone_management")), fill(G.mpaF, "mpa", prop("fishing_restriction"), 0.3), line(G.mpaL, "mpa", prop("fishing_restriction"))],
      cats: mpaCats, dashLabel: null, title: l3("海洋保護區", "Marine protected area", "海洋保護区"),
      fields: [
        f("fishing_restriction", "漁撈限制", "Fishing restriction", "漁業の制限", { map: catMap(mpaCats) }),
        f("government_level", "管理層級", "Government level", "管理主体", { map: dict([["Territorial", "屬地政府", "Territorial", "準州政府"], ["Federal", "聯邦", "Federal", "連邦"], ["Partnership", "合作管理", "Partnership", "共同管理"]]) }),
        f("established_year", "設立年", "Established", "設立年", { kind: "year" }),
      ],
      legend: [l3("保護區彼此重疊、面積不可加總；不等於全面禁漁（看漁撈限制）；跨區範圍只顯示本地部分", "Areas overlap and do not add up; protection does not mean a full fishing ban; cross-boundary areas show only the local part", "区域は重複し面積は合算不可。全面禁漁とは限らない。区域をまたぐ範囲は当地の部分のみ表示")],
      org: "NOAA（MPA Inventory、CZM）", url: "https://marineprotectedareas.noaa.gov/dataanalysis/mpainventory/", license: PD, load: ["海洋保護區", "marine protected areas", "海洋保護区"],
    });
  }

  // ═════ 產業、農業、動物 ═════
  const triCats = [
    cat("chem", ["Chemicals"], "#c084fc", "化學", "Chemicals", "化学"), cat("petro", ["Petroleum"], "#f97316", "石油煤製品", "Petroleum", "石油製品"),
    cat("food", ["Food", "Beverages", "Tobacco"], "#4ade80", "食品、飲料、菸草", "Food, beverages, tobacco", "食品・飲料・たばこ"),
    cat("metal", ["Primary Metals", "Fabricated Metals"], "#38bdf8", "金屬", "Metals", "金属"), cat("machine", ["Electrical Equipment", "Machinery", "Transportation Equipment", "Computers and Electronic Products"], "#facc15", "機械、電機、電子", "Machinery and electronics", "機械・電機・電子"),
    cat("mineral", ["Nonmetallic Mineral Product", "Nonmetallic Mineral Pr"], "#a8a29e", "非金屬礦物製品", "Nonmetallic minerals", "窯業・土石"), cat("other_mfg", ["Wood Products", "Paper", "Miscellaneous Manufacturing"], "#94a3b8", "木、紙與其他製造", "Wood, paper and other", "木・紙・その他"),
  ];
  add({
    suffix: "TriManufacturing", data: "tri_manufacturing", color: "#c084fc", count: n(81, 1), parts: [point(I.tri, "facilities", prop("category"))], cats: triCats,
    title: l3("有毒物質申報設施", "TRI reporting facility", "有害物質の届出施設"),
    fields: [f("category", "行業", "Sector", "業種", { map: catMap(triCats) }), num("total_releases_lb", "申報排放量（2024）", "Reported releases (2024)", "届出排出量（2024）", "lb", { digits: 0 })],
    legend: [l3("只含達申報門檻的設施，不是工廠名冊；排放量是申報估計值，不代表暴露風險", "Only facilities above reporting thresholds; releases are reported estimates, not exposure risk", "届出基準以上の施設のみ。排出量は推計値で曝露リスクを示さない")],
    org: "U.S. EPA Toxics Release Inventory 2024", url: "https://www.epa.gov/toxics-release-inventory-tri-program", license: PD, load: ["製造業設施", "TRI facilities", "届出施設"],
  });
  if (pr) {
    const agriCats = [cat("supply", ["農業供應與服務"], "#84cc16", "農業資材與服務", "Farm supplies and services", "農業資材・サービス"), cat("market", ["農夫市集"], "#f59e0b", "農夫市集", "Farmers' markets", "直売市")];
    add({
      suffix: "AgriPoints", data: "agri_points", color: "#84cc16", count: 83, parts: [point(P.agri, "points", prop("category"))], cats: agriCats,
      title: l3("農業據點", "Agricultural site", "農業拠点"), fields: [f("category", "類型", "Type", "種別", { map: catMap(agriCats) })],
      legend: [l3("商業地點資料，不收農場（多為住家或個人），不是官方名冊", "Commercial place data; farms are excluded (mostly homes); not an official list", "地点データ。住居が多い農場は除外。公式一覧ではない")],
      org: "Overture Maps Foundation（places）", url: "https://docs.overturemaps.org/guides/places/", license: OVERTURE, load: ["農業據點", "agricultural sites", "農業拠点"],
    });
  }
  const vetCats = [cat("vet", ["獸醫與動物醫院"], "#38bdf8", "獸醫與動物醫院", "Veterinary clinics and animal hospitals", "動物病院"), cat("shelter", ["動物收容與救援"], "#f97316", "動物收容與救援", "Animal shelters and rescues", "保護施設・救護団体")];
  add({
    suffix: "AnimalServices", data: "animal_services", color: "#38bdf8", count: n(196, 4),
    parts: [point(I.animals, "services", prop("category"))], cats: vetCats,
    title: l3("動物服務據點", "Animal service", "動物関連施設"), fields: [f("category", "類型", "Type", "種別", { map: catMap(vetCats) })],
    legend: [l3("商業地點資料，不是官方名冊；收容救援類可能有非收容單位，很多沒有對外開放的場所", "Commercial place data, not an official list; some shelter or rescue entries are not shelters and many have no public premises", "事業所の地点データで公式一覧ではない。保護施設の区分には該当しない団体もあり、公開施設のない団体も多い")],
    org: "Overture Maps Foundation（places）", url: "https://docs.overturemaps.org/guides/places/", license: OVERTURE, load: ["動物服務", "animal services", "動物関連施設"],
  });
  return specs;
}
