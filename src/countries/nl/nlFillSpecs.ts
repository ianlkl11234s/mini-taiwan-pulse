/**
 * 荷蘭補洞（2026-12-15）8 層規格：離岸風場、貽貝與牡蠣棲地、區域堤防、水文水質測站、北布拉邦斷層、官方航標、燈塔、渡輪航線。
 * 併進 `NL_DATA_SPECS`（nlDataLayers.ts）一起走荷蘭規格引擎；資料、處理、查重與不做的項目見 taipei-gis-analytics
 * `docs/topic-research/netherlands_opendata/fill_20261215/PLAN.md` 與各 `_manifest.json`。
 * 不 import nlDataLayers（它 import 本檔）；色盤與輔助函式在此各寫一份。
 * 配色：避開荷蘭既有同主題色（能源：發電廠琥珀、電網洋紅、風機青；水資源：水利會與污水廠藍綠、主要堤防洋紅、抽水站藍；
 * 交通：站點藍、路網橘、鐵路紫、自行車綠、橋梁琥珀、航道青；海洋：漁業管制藍、貝類地塊琥珀；災害：地震洋紅）。
 */
import type { L3, PhCat, PhCatGetter, PhField, PhNote, PhPart } from "../../data/intlLayerShared";
import type { NlLayerSpec } from "./nlDataLayers";

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const propGetter = (prop: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", prop], ""]], js: (p) => str(p[prop]) });
const constGetter = (v: string): PhCatGetter => ({ expr: ["literal", v], js: () => v });
const cat = (id: string, values: readonly string[], color: string, label: L3, extra: Partial<PhCat> = {}): PhCat => ({ id, values, color, label, ...extra });
const point = (id: string, sourceLayer: string, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom: 4, cat: c, ...extra });
const line = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom: 4, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`荷蘭${zh}載入中`, `Loading Netherlands ${en}`, `オランダの${ja}を読み込み中`);
const missing = (prop: string, zh: string, en: string, ja: string): PhNote => ({ text: l3(`${zh}：來源無資料`, `${en}: no data in the source`, `${ja}：出典にデータなし`), when: (p) => p[prop] == null });

const [BLUE, ORANGE, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const [PINK, BURNT] = ["#e879f9", "#c2410c"] as const;
const GREY = "#94a3b8";
const AT = "2026-12-15";
const CC0_L = l3("CC0 1.0（公眾領域貢獻）", "CC0 1.0", "CC0 1.0");
const ODBL_L = l3("ODbL 1.0（© OpenStreetMap contributors）", "ODbL 1.0 (© OpenStreetMap contributors)", "ODbL 1.0（© OpenStreetMap contributors）");
const UNSTATED = l3("授權未明示（照公開資料使用，商用未確認）", "Licence not stated (used as published; commercial use unconfirmed)", "利用許諾の明示なし（公開データとして利用、商用は未確認）");
const OSM_ORG = l3("OpenStreetMap contributors（Overpass 鏡像，2026-12-14）", "OpenStreetMap contributors (Overpass mirror, 2026-12-14)", "OpenStreetMap contributors（Overpass ミラー、2026-12-14）");
const OSM_URL = "https://www.openstreetmap.org/copyright";
const YES_NO: Record<string, L3> = { yes: l3("是", "Yes", "はい"), no: l3("否", "No", "いいえ") };

const GM_FIELDS: readonly PhField[] = [
  { prop: "gm_name", label: l3("市鎮（gemeente）", "Municipality (gemeente)", "基礎自治体（gemeente）") },
  { prop: "pv_name", label: l3("省（provincie）", "Province (provincie)", "州（provincie）") },
];
const NEAREST: PhNote = { text: l3("位於市鎮界外（岸邊、水域），市鎮取最近者", "Lies outside municipal polygons (shore, water); nearest used", "自治体境界の外（海岸・水域）にあり、最寄りを採用"), when: (p) => str(p.gm_method) === "nearest" };

// ───── 離岸風場 ─────
const WIND_STATUS: Record<string, L3> = {
  operating: l3("營運中", "In operation", "運転中"),
  developing: l3("開發中", "In development", "開発中"),
  design: l3("設計階段", "In design", "設計段階"),
};
const WIND_ZONE_PARTS = ["nl-offshore-wind-zones-fill", "nl-offshore-wind-zones-line"] as const;
const WIND_HALO = { maxzoom: 9, width: [5, 2] as const, blur: [2.5, 1] as const };

// ───── 貽貝與牡蠣 ─────
const BED: Record<string, L3> = { mussel: l3("貽貝", "Mussel", "ムール貝"), oyster: l3("牡蠣", "Oyster", "カキ"), "mussel/oyster": l3("貽貝與牡蠣混合", "Mussel and oyster", "ムール貝とカキの混在") };
const SEED_LEGEND: Record<string, L3> = {
  "MZI percelen uitgegeven door Productschap mosselen": l3("由貽貝產業公會發放的採苗地塊", "Parcels issued by the mussel trade board", "ムール貝業界団体が割り当てた区画"),
  "MZI gebieden volgens Uitvoering Visserij Regeling": l3("依漁業執行規則劃定的採苗區", "Areas under the Fisheries Implementation Regulation", "漁業実施規則に基づく区域"),
  "MZI percelen van experimenteerders": l3("試驗者的採苗地塊", "Experimental parcels", "実験者の区画"),
};
const SHELL_PARTS = { beds: ["nl-shellfish-hab-beds-fill"], seed: ["nl-shellfish-hab-seeds-fill"] } as const;
const SHELL_HALO = { maxzoom: 10, width: [4, 1.5] as const, blur: [2, 1] as const };

// ───── 區域堤防 ─────
const DIKE_CAT: Record<string, L3> = { regionaal: l3("區域堤防", "Regional flood defence", "地域堤防"), overig: l3("其他堤防", "Other flood defence", "その他の堤防"), unknown: l3("未分類", "Unclassified", "未分類") };
const LEGGER: Record<string, L3> = {
  Vastgesteld: l3("已確定", "Adopted", "確定済み"), Gewijzigd: l3("已修訂", "Amended", "改定済み"),
  "Niet van toepassing": l3("不適用", "Not applicable", "適用外"), "In ontwerp": l3("草案中", "In draft", "草案中"),
};

// ───── 水文水質測站 ─────
const STATION_KIND: Record<string, L3> = {
  quality: l3("水質", "Water quality", "水質"), level_flow: l3("水位與流量", "Water level and flow", "水位・流量"), sediment_biota: l3("底泥與生物", "Sediment and biota", "底質・生物"),
  wave: l3("波浪", "Waves", "波浪"), weather: l3("氣象", "Weather", "気象"), other: l3("其他", "Other", "その他"),
};

// ───── 斷層 ─────
const FAULT_CLASS: Record<string, L3> = {
  "Diep gelegen breuken": l3("深層斷層", "Deep-lying fault", "深部の断層"),
  "Ondiep gelegen breuken": l3("淺層斷層", "Shallow-lying fault", "浅部の断層"),
  "Overige breuken buiten PNB": l3("其他斷層", "Other fault", "その他の断層"),
};
const FAULT_SUB: Record<string, L3> = {
  "Diep gelegen breuken": l3("深層斷層", "Deep-lying faults", "深部の断層"),
  "Peelrandbreuk-hoofdbreuk": l3("Peelrand 斷層（主斷層）", "Peel Boundary Fault (main fault)", "ペールランド断層（主断層）"),
  "Peelrandbreuk-zijbreuken": l3("Peelrand 斷層（支斷層）", "Peel Boundary Fault (side faults)", "ペールランド断層（支断層）"),
  Feldbisbreuk: l3("Feldbiss 斷層", "Feldbiss Fault", "フェルドビス断層"),
  "Diepe breuken buiten PNB": l3("其他深層斷層", "Other deep faults", "その他の深部の断層"),
  "Ondiepe breuken buiten PNB": l3("其他淺層斷層", "Other shallow faults", "その他の浅部の断層"),
};

// ───── 航標 ─────
const MARK_KIND: Record<string, L3> = { float: l3("浮標", "Floating mark", "浮標"), fixed: l3("固定標", "Fixed mark", "固定標識") };

export const NL_FILL_SPECS: readonly NlLayerSpec[] = [
  {
    key: "nlOffshoreWind", file: "nl_offshore_wind_areas.pmtiles", sourceId: "nl-offshore-wind", srcMinzoom: 4, srcMaxzoom: 11, color: BLUE, count: 37,
    parts: [
      fill("nl-offshore-wind-zones-fill", "zones", constGetter("zone"), { fillOpacity: 0.12 }),
      line("nl-offshore-wind-zones-line", "zones", 4, constGetter("zone"), { lineWidth: { zone: [0.8, 1.4] }, dashed: true }),
      fill("nl-offshore-wind-permits-fill", "permits", propGetter("status"), { lowZoomHalo: WIND_HALO }),
    ],
    cats: [
      cat("operating", ["operating"], BLUE, l3("營運中的風場地塊", "Wind farm parcels in operation", "運転中の風力発電区画"), { parts: ["nl-offshore-wind-permits-fill"] }),
      cat("developing", ["developing"], VIOLET, l3("開發中的風場地塊", "Wind farm parcels in development", "開発中の風力発電区画"), { parts: ["nl-offshore-wind-permits-fill"] }),
      cat("design", ["design"], TEAL, l3("設計階段的風場地塊", "Wind farm parcels in design", "設計段階の風力発電区画"), { parts: ["nl-offshore-wind-permits-fill"] }),
      cat("zone", ["zone"], GREY, l3("國家劃設的風能區外框", "Designated wind energy areas (outline)", "国が指定した洋上風力区域（外枠）"), { parts: WIND_ZONE_PARTS }),
    ],
    title: { props: ["name"], fallback: l3("離岸風場", "Offshore wind area", "洋上風力区域") },
    fields: [
      { prop: "status", label: l3("狀態", "Status", "状態"), map: WIND_STATUS },
      { prop: "owner", label: l3("所有者", "Owner", "所有者") },
      { prop: "built_year", label: l3("建成年", "Built", "建設年"), kind: "year" },
      { prop: "valid_from", label: l3("許可起日", "Valid from", "許可開始日"), kind: "code" },
      { prop: "code", label: l3("風能區代碼", "Area code", "区域コード"), kind: "code" },
      { prop: "plan", label: l3("所屬規劃", "Plan", "計画"), kind: "code" },
      { prop: "note", label: l3("備註（來源原文）", "Note (source)", "備考（出典）") },
      { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" },
    ],
    legendNotes: [
      l3("Rijkswaterstaat 北海風能資料：已許可或規劃中的風場地塊 24 塊（營運中 15、開發中 6、設計階段 3），加上國家劃設的風能區 13 塊（淡色虛線外框）", "Rijkswaterstaat North Sea wind data: 24 permitted or planned wind farm parcels (15 in operation, 6 in development, 3 in design) plus 13 designated wind energy areas (faint dashed outlines)", "Rijkswaterstaat の北海風力データ：許可済みまたは計画中の区画 24（運転中 15・開発中 6・設計段階 3）と、国が指定した区域 13（薄い破線の外枠）"),
      l3("面積依幾何計算；來源自帶的 km² 欄位與實際面積不符（例：Hollandse Kust (Noord) 來源寫 173.7、幾何為 290.3 km²），所以不採用", "Areas are computed from the geometry; the source's own km² field does not match the actual area (e.g. Hollandse Kust (Noord): 173.7 in the source, 290.3 km² by geometry), so it is not used", "面積は形状から計算。出典の km² 欄は実際の面積と合わない（例：Hollandse Kust (Noord) は出典 173.7、形状では 290.3 km²）ため使わない"),
      l3("Borssele Kavel V 只有 0.6 km²，拉遠時以模糊外框標出位置；所有者與建成年只有 9 塊有填", "Borssele Kavel V is only 0.6 km², so a blurred outline marks it when zoomed out; only 9 parcels have an owner and build year", "Borssele Kavel V は 0.6 km² しかなく、縮小時はぼかした外枠で位置を示す。所有者と建設年が入っているのは 9 区画のみ"),
    ],
    popupNotes: [missing("owner", "所有者", "Owner", "所有者")],
    sourceOrg: "Rijkswaterstaat — Windenergiegebieden Noordzee", sourceUrl: "https://data.overheid.nl/dataset/29547-windparken-noordzee--nederlands-continent",
    license: CC0_L, fetchedAt: AT, opacity: 0.85, dashLabel: null, loading: loading("離岸風場", "offshore wind areas", "洋上風力区域"),
  },
  {
    key: "nlShellfishHabitats", file: "nl_shellfish_habitats.pmtiles", sourceId: "nl-shellfish-habitats", srcMinzoom: 4, srcMaxzoom: 13, color: MAGENTA, count: 751,
    parts: [
      fill("nl-shellfish-hab-beds-fill", "beds", propGetter("bed"), { lowZoomHalo: SHELL_HALO }),
      fill("nl-shellfish-hab-seeds-fill", "seed_installations", constGetter("seed"), { lowZoomHalo: SHELL_HALO }),
    ],
    cats: [
      cat("mussel", ["mussel"], MAGENTA, l3("貽貝棲地", "Mussel habitat", "ムール貝の生息地"), { parts: SHELL_PARTS.beds }),
      cat("oyster", ["oyster"], GREEN, l3("牡蠣棲地", "Oyster habitat", "カキの生息地"), { parts: SHELL_PARTS.beds }),
      cat("both", ["mussel/oyster"], VIOLET, l3("貽貝與牡蠣混合棲地", "Mixed mussel and oyster habitat", "ムール貝・カキ混在の生息地"), { parts: SHELL_PARTS.beds }),
      cat("seed", ["seed"], ORANGE, l3("貽貝採苗設施", "Mussel seed installation", "ムール貝の採苗施設"), { parts: SHELL_PARTS.seed }),
    ],
    title: { props: ["name"], fallback: l3("貽貝與牡蠣棲地", "Mussel and oyster habitat", "ムール貝・カキの生息地"), fallbackBy: { prop: "bed", map: BED } },
    fields: [
      { prop: "bed", label: l3("棲地類型", "Habitat type", "生息地の種類"), map: BED },
      { prop: "legend", label: l3("採苗設施類別", "Seed installation class", "採苗施設の区分"), map: SEED_LEGEND },
      ...GM_FIELDS,
    ],
    legendNotes: [
      l3("RVO 貽貝與牡蠣棲地 671 面（貽貝 323、牡蠣 21、兩者混合 327）加貽貝採苗設施 80 面；671 面中 619 面小於 0.1 平方公里，拉遠時以模糊外框標出位置", "RVO mussel and oyster habitats: 671 polygons (323 mussel, 21 oyster, 327 mixed) plus 80 mussel seed installations; 619 of the 671 are under 0.1 km², so blurred outlines mark them when zoomed out", "RVO のムール貝・カキ生息地 671 面（ムール貝 323・カキ 21・混在 327）と採苗施設 80 面。671 面のうち 619 面は 0.1 km² 未満で、縮小時はぼかした外枠で位置を示す"),
      l3("與「貝類養殖地塊」（1,477 塊租用地塊）是不同資料集，不是同一批地塊", "A different dataset from Shellfish culture plots (1,477 leased plots), not the same set of parcels", "「貝類養殖区画」（賃借区画 1,477）とは別のデータセットで、同じ区画ではない"),
    ],
    popupNotes: [NEAREST], sourceOrg: "RVO — Mossel- en oesterhabitats；Mosselzaadinvanginstallaties", sourceUrl: "https://api.pdok.nl/rvo/mossel-en-oesterhabitats/ogc/v1",
    license: CC0_L, fetchedAt: AT, opacity: 0.8, dashLabel: null, loading: loading("貽貝與牡蠣棲地", "mussel and oyster habitats", "ムール貝・カキの生息地"),
  },
  {
    key: "nlRegionalDikes", file: "nl_regional_dikes.pmtiles", sourceId: "nl-regional-dikes", srcMinzoom: 5, srcMaxzoom: 13, color: AMBER, count: 24_188,
    parts: [line("nl-regional-dikes-line", "lines", 5, propGetter("category"), { lineWidth: { regionaal: [0.9, 2], overig: [0.7, 1.5], unknown: [0.7, 1.5] }, lowZoomLine: { zoom: 6, width: 0.5, opacity: 0.7 } })],
    cats: [
      cat("regional", ["regionaal"], AMBER, l3("區域堤防", "Regional flood defence", "地域堤防")),
      cat("other", ["overig", "unknown"], GREY, l3("其他堤防與未分類", "Other flood defences and unclassified", "その他の堤防・未分類")),
    ],
    title: { props: ["name"], fallback: l3("區域堤防", "Regional flood defence", "地域堤防") },
    fields: [
      { prop: "category", label: l3("類別", "Category", "区分"), map: DIKE_CAT },
      { prop: "manager", label: l3("管理機關（水利會）", "Manager (water board)", "管理者（水管理組合）") },
      { prop: "legger", label: l3("堤防登記簿狀態", "Register (legger) status", "堤防台帳の状態"), map: LEGGER },
      ...GM_FIELDS,
    ],
    legendNotes: [
      l3("21 個水利會登記的區域堤防與其他水防設施 24,188 段（區域 18,208、其他 5,965、未分類 15）；主要堤防不在這層，另見「主要堤防」層", "Regional flood defences and other water-retaining structures registered by the 21 water boards: 24,188 segments (18,208 regional, 5,965 other, 15 unclassified); primary flood defences are not here, see the Primary Flood Defences layer", "21 の水管理組合が登録した地域堤防などの水防施設 24,188 区間（地域 18,208・その他 5,965・未分類 15）。主要堤防はこの層になく、「主要堤防」層を参照"),
      l3("各水利會登記的詳細程度差很多（Wetterskip Fryslân 7,439 段、Schieland 與 Krimpenerwaard 73 段），段數與長度不能跨水利會比較", "Registration detail differs greatly between boards (Wetterskip Fryslân 7,439 segments, Schieland en de Krimpenerwaard 73), so counts and lengths cannot be compared across boards", "水管理組合ごとの登録の細かさが大きく違い（Wetterskip Fryslân 7,439 区間、Schieland en de Krimpenerwaard 73）、区間数や延長は組合間で比較できない"),
    ],
    popupNotes: [missing("legger", "堤防登記簿狀態", "Register status", "堤防台帳の状態"), NEAREST], sourceOrg: "Het Waterschapshuis — Keringen IMWA（PDOK）", sourceUrl: "https://api.pdok.nl/hwh/waterschappen-keringen-imwa/ogc/v1",
    license: CC0_L, fetchedAt: AT, opacity: 0.85, dashLabel: null, loading: loading("區域堤防", "regional flood defences", "地域堤防"),
  },
  {
    key: "nlWaterStations", file: "nl_water_stations.pmtiles", sourceId: "nl-water-stations", srcMinzoom: 4, srcMaxzoom: 14, color: GREEN, count: 2_489,
    parts: [point("nl-water-stations-circle", "stations", propGetter("kind"), { small: true, lowZoomPoint: { zoom: [6, 10], radius: 0.6, opacity: 0.85, stroke: 0 } })],
    cats: [
      cat("quality", ["quality"], GREEN, l3("水質（濃度、pH、鹽度、導電度、濁度等）", "Water quality (concentration, pH, salinity, conductivity, turbidity…)", "水質（濃度・pH・塩分・電気伝導度・濁度など）")),
      cat("level_flow", ["level_flow"], VIOLET, l3("水位與流量", "Water level and flow", "水位・流量")),
      cat("sediment_biota", ["sediment_biota"], BURNT, l3("底泥與生物", "Sediment and biota", "底質・生物")),
      cat("wave", ["wave"], PINK, l3("波浪", "Waves", "波浪")),
      cat("other", ["weather", "other"], GREY, l3("氣象與其他", "Weather and other", "気象・その他")),
    ],
    title: { props: ["name"], fallback: l3("測站", "Station", "観測所") },
    fields: [
      { prop: "kind", label: l3("主要類別", "Main kind", "主な種類"), map: STATION_KIND },
      { prop: "has_quality", label: l3("有水質項目", "Has water-quality items", "水質項目あり"), map: YES_NO },
      { prop: "has_weather", label: l3("有氣象項目", "Has weather items", "気象項目あり"), map: YES_NO },
      { prop: "n_items", label: l3("量測項目數", "Measurement items", "観測項目数"), kind: "num" },
      { prop: "code", label: l3("測站代碼", "Station code", "観測所コード"), kind: "code" },
      ...GM_FIELDS,
    ],
    legendNotes: [
      l3("Rijkswaterstaat Waterinfo 的測站目錄 2,489 點（目錄共 2,492 點，加勒比荷蘭 3 點不收）：只有位置與量測項目，沒有即時值；目錄不代表現在仍在運作", "Rijkswaterstaat Waterinfo station catalogue: 2,489 points (3 Caribbean Netherlands points of the 2,492 are excluded): positions and measurement items only, no live values; being in the catalogue does not mean the station is still operating", "Rijkswaterstaat Waterinfo の観測所カタログ 2,489 点（全 2,492 点のうちカリブ・オランダ 3 点は除外）。位置と観測項目のみで、リアルタイム値はない。カタログにあることは現在も稼働している意味ではない"),
      l3("是水文、水質、氣象的總目錄，不只水質；每點只標一個主要類別（優先順序：水質、水位與流量、波浪、氣象、底泥與生物）", "A general catalogue of hydrology, water quality and weather, not only water quality; each point shows one main kind (priority: water quality, level and flow, waves, weather, sediment and biota)", "水文・水質・気象の総合カタログで、水質だけではない。各点は主な種類を 1 つだけ表示（優先順位：水質、水位・流量、波浪、気象、底質・生物）"),
      l3("來源頁沒有寫授權條款", "The source pages state no licence terms", "出典ページにライセンスの記載がない"),
    ],
    popupNotes: [NEAREST], sourceOrg: "Rijkswaterstaat — Waterinfo（Waterwebservices DD-API 2.0）", sourceUrl: "https://waterinfo.rws.nl/",
    license: UNSTATED, fetchedAt: AT, opacity: 0.9, loading: loading("水文水質測站", "hydrology and water-quality stations", "水文・水質観測所"),
  },
  {
    key: "nlBrabantFaults", file: "nl_brabant_faults.pmtiles", sourceId: "nl-brabant-faults", srcMinzoom: 4, srcMaxzoom: 13, color: ORANGE, count: 268,
    parts: [line("nl-brabant-faults-line", "faults", 4, propGetter("klass"), { lineWidth: { "Diep gelegen breuken": [1.4, 2.6], "Ondiep gelegen breuken": [1.4, 2.6], "Overige breuken buiten PNB": [1.1, 2] } })],
    cats: [
      cat("deep", ["Diep gelegen breuken"], ORANGE, l3("深層斷層", "Deep-lying faults", "深部の断層")),
      cat("shallow", ["Ondiep gelegen breuken"], AMBER, l3("淺層斷層", "Shallow-lying faults", "浅部の断層")),
      cat("other", ["Overige breuken buiten PNB"], GREY, l3("其他斷層", "Other faults", "その他の断層")),
    ],
    title: { props: ["sub_klass"], fallback: l3("斷層", "Fault", "断層"), fallbackBy: { prop: "sub_klass", map: FAULT_SUB } },
    fields: [
      { prop: "klass", label: l3("類別", "Class", "区分"), map: FAULT_CLASS },
      { prop: "sub_klass", label: l3("子類", "Subclass", "副区分"), map: FAULT_SUB },
      { prop: "source", label: l3("來源成果（來源原文）", "Source study (as in source)", "出典の成果（原文）") },
      { prop: "layer_code", label: l3("地層代碼", "Layer code", "地層コード"), kind: "code" },
      { prop: "length_m", label: l3("長度", "Length", "長さ"), kind: "num", unit: "m", digits: 0 },
      ...GM_FIELDS,
    ],
    legendNotes: [
      l3("Provincie Noord-Brabant 發布的斷層線 268 條（深層 62、淺層 74、其他 132）；位置在北布拉邦 144、林堡 112、海爾德蘭 9、南荷蘭 3", "Fault lines published by Provincie Noord-Brabant: 268 (62 deep, 74 shallow, 132 other); located in Noord-Brabant 144, Limburg 112, Gelderland 9, Zuid-Holland 3", "Provincie Noord-Brabant が公開した断層線 268 本（深部 62・浅部 74・その他 132）。所在は北ブラバント 144・リンブルフ 112・ヘルダーラント 9・南ホラント 3"),
      l3("成果以 TNO 2020 為主（234 條），34 條來自 2007 年盤點；分類只依來源的深淺層，資料沒有斷層活動性或地震危險度欄位", "Mostly TNO 2020 results (234 lines), with 34 from a 2007 inventory; classes follow the source's depth only, and the data has no fault-activity or seismic-hazard field", "成果は TNO 2020 が中心（234 本）、34 本は 2007 年の調査。区分は出典の深さのみで、データに断層の活動性や地震危険度の項目はない"),
    ],
    popupNotes: [], sourceOrg: "Provincie Noord-Brabant（TNO 2020）", sourceUrl: "https://data.overheid.nl/dataset/73706-breuken",
    license: CC0_L, fetchedAt: AT, opacity: 0.9, dashLabel: null, loading: loading("斷層", "faults", "断層"),
  },
  {
    key: "nlNavMarks", file: "nl_nav_marks.pmtiles", sourceId: "nl-nav-marks", srcMinzoom: 4, srcMaxzoom: 14, color: TEAL, count: 18_357,
    parts: [point("nl-nav-marks-circle", "marks", propGetter("kind"), { small: true, lowZoomPoint: { zoom: [6, 11], radius: 0.5, opacity: 0.85, stroke: 0 } })],
    cats: [
      cat("float", ["float"], TEAL, l3("浮標", "Floating marks", "浮標")),
      cat("fixed", ["fixed"], MAGENTA, l3("固定標（柱、樁、標桿）", "Fixed marks (posts, piles, poles)", "固定標識（柱・杭・ポール）")),
    ],
    title: { props: ["name", "code"], fallback: l3("航標", "Navigation mark", "航路標識") },
    fields: [
      { prop: "kind", label: l3("類型", "Kind", "種類"), map: MARK_KIND },
      { prop: "code", label: l3("代碼", "Code", "コード"), kind: "code" },
      { prop: "waterway", label: l3("水道（來源原文）", "Waterway (as in source)", "水路（原文）") },
      { prop: "colour", label: l3("顏色（來源原文）", "Colour (as in source)", "色（原文）") },
      { prop: "shape", label: l3("形狀（來源原文）", "Shape (as in source)", "形状（原文）") },
      { prop: "iala_cat", label: l3("IALA 類別（來源分類）", "IALA category (source class)", "IALA 区分（出典の分類）"), kind: "code" },
      { prop: "light", label: l3("燈質（來源原文）", "Light character (as in source)", "灯質（原文）") },
      { prop: "light_group", label: l3("閃光組", "Flash group", "閃光群"), kind: "code" },
      { prop: "light_period_s", label: l3("週期", "Period", "周期"), kind: "num", unit: "s" },
      { prop: "light_colour", label: l3("燈色（來源原文）", "Light colour (as in source)", "灯色（原文）") },
      ...GM_FIELDS,
    ],
    legendNotes: [
      l3("Rijkswaterstaat 官方航標：浮標 10,065、固定標 8,292（含北海航道）；撤除日期已到的 6 筆與落在範圍外的 6 筆不收", "Official Rijkswaterstaat navigation marks: 10,065 floating and 8,292 fixed (incl. North Sea fairways); 6 with a past removal date and 6 outside the area are excluded", "Rijkswaterstaat の公式航路標識：浮標 10,065・固定標識 8,292（北海の航路を含む）。撤去日が過ぎた 6 件と範囲外の 6 件は除外"),
      l3("不可用於航行；固定標不等於燈塔，燈塔另見「燈塔」層（OpenStreetMap）。來源「登錄日期」有 7,859 筆是 2005-01-01，不是設置日期，所以不在彈窗顯示", "Not for navigation; fixed marks are not lighthouses, which are in the Lighthouses layer (OpenStreetMap). In the source, 7,859 records have a registration date of 2005-01-01, which is not an installation date, so it is not shown in the popup", "航海には使えない。固定標識は灯台ではなく、灯台は「灯台」層（OpenStreetMap）にある。出典の「登録日」は 7,859 件が 2005-01-01 で設置日ではないため、ポップアップには出さない"),
    ],
    popupNotes: [NEAREST], sourceOrg: "Rijkswaterstaat — Vaarwegmarkeringen Nederland（PDOK）", sourceUrl: "https://api.pdok.nl/rws/vaarwegmarkeringen-nederland/ogc/v1",
    license: CC0_L, fetchedAt: AT, opacity: 0.9, loading: loading("官方航標", "navigation marks", "航路標識"),
  },
  {
    key: "nlLighthouses", file: "nl_lighthouses_osm.pmtiles", sourceId: "nl-lighthouses", srcMinzoom: 4, srcMaxzoom: 14, color: VIOLET, count: 78,
    parts: [point("nl-lighthouses-circle", "lighthouses", constGetter("lighthouse"))],
    cats: [cat("lighthouse", ["lighthouse"], VIOLET, l3("燈塔", "Lighthouse", "灯台"), { radius: 5 })],
    title: { props: ["name"], fallback: l3("燈塔", "Lighthouse", "灯台") },
    fields: [
      { prop: "height_m", label: l3("高度", "Height", "高さ"), kind: "num", unit: "m" },
      { prop: "wikidata", label: l3("Wikidata 編號", "Wikidata ID", "Wikidata ID"), kind: "code" },
      { prop: "osm_id", label: l3("OSM 編號", "OSM id", "OSM ID"), kind: "code" },
      ...GM_FIELDS,
    ],
    legendNotes: [
      l3("OpenStreetMap 志工標註的燈塔 78 處（含以輪廓或以 seamark 標註者）；150 公尺內重複標註的合併 8 處，已停用的 1 處不收；非官方，不可用於航行", "78 lighthouses tagged by OpenStreetMap volunteers (including those mapped as outlines or with seamark tags); duplicates within 150 m merged (8) and 1 disused one excluded; unofficial, not for navigation", "OpenStreetMap のボランティアが付けた灯台 78 か所（外形や seamark で付与されたものを含む）。150 m 以内の重複 8 件を統合し、廃止 1 件は除外。非公式で航海には使えない"),
      l3("其中 37 處在官方固定航標 150 公尺內，與「官方航標」層可能畫到同一座", "37 of them lie within 150 m of an official fixed mark and may be drawn in both this layer and the Navigation marks layer", "うち 37 か所は公式の固定標識から 150 m 以内で、「公式航路標識」層と同じ対象が重なって描かれることがある"),
    ],
    popupNotes: [missing("name", "名稱", "Name", "名称"), NEAREST], sourceOrg: OSM_ORG, sourceUrl: OSM_URL,
    license: ODBL_L, fetchedAt: AT, opacity: 0.95, loading: loading("燈塔", "lighthouses", "灯台"),
  },
  {
    key: "nlFerryRoutes", file: "nl_ferries_osm.pmtiles", sourceId: "nl-ferry-routes", srcMinzoom: 4, srcMaxzoom: 12, color: BLUE, count: 558,
    parts: [line("nl-ferry-routes-line", "routes", 4, constGetter("route"), { lineWidth: { route: [1.3, 2.4] }, dashed: true })],
    cats: [cat("route", ["route"], BLUE, l3("渡輪航線（示意）", "Ferry route (schematic)", "フェリー航路（概略）"))],
    title: { props: ["name"], fallback: l3("渡輪航線", "Ferry route", "フェリー航路") },
    fields: [
      { prop: "operator", label: l3("營運者", "Operator", "運営者") },
      { prop: "from", label: l3("起點", "From", "起点") },
      { prop: "to", label: l3("終點", "To", "終点") },
      { prop: "cross_border", label: l3("通往境外", "Crosses the border", "国外へ"), map: YES_NO },
      { prop: "n_directions", label: l3("合併的方向數", "Directions merged", "統合した方向数"), kind: "num" },
      { prop: "osm_id", label: l3("OSM 編號", "OSM id", "OSM ID"), kind: "code" },
      ...GM_FIELDS,
    ],
    legendNotes: [
      l3("OpenStreetMap 的渡輪航線 558 條（往返兩個方向的相同路徑合併 120 條）；與荷蘭沒有交集的航線不收；其中只有 345 條有名稱", "558 OpenStreetMap ferry routes (120 identical two-way paths merged); routes that do not touch the Netherlands are excluded; only 345 have a name", "OpenStreetMap のフェリー航路 558 本（往復で同じ経路 120 本を統合）。オランダと接しない航路は除外。名称があるのは 345 本のみ"),
      l3("通往境外的 7 條整條保留（例：Hoek van Holland–Harwich、IJmuiden–Newcastle、Ditzum–Emden）；OSM 沒有畫成航線的渡輪不會出現", "The 7 routes that cross the border are kept whole (e.g. Hoek van Holland–Harwich, IJmuiden–Newcastle, Ditzum–Emden); ferries not mapped as routes in OSM do not appear", "国外へ向かう 7 本は全線を残す（例：Hoek van Holland–Harwich、IJmuiden–Newcastle、Ditzum–Emden）。OSM に航路として描かれていないフェリーは表示されない"),
    ],
    popupNotes: [missing("name", "名稱", "Name", "名称"), NEAREST], sourceOrg: OSM_ORG, sourceUrl: OSM_URL,
    license: ODBL_L, fetchedAt: AT, opacity: 0.85, dashLabel: null, loading: loading("渡輪航線", "ferry routes", "フェリー航路"),
  },
];
