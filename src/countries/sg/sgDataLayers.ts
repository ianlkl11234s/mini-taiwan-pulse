/**
 * 新加坡第 0–10 波（2026-12-18）圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。⚠️ 由 analytics `docs/topic-research/singapore_opendata/waves/wip/gen_sg_layers.py` 產生，勿手改。
 * 範圍：新加坡本島與離島，5 個 Region、55 個 Planning Area、332 個 Subzone（URA MP2025）。
 * 授權：data.gov.sg 資料多為 Singapore Open Data Licence v1.0；OSM（ODbL）、Overture（CDLA）、GeoNames（CC BY）、USGS 與 OurAirports 分開成層；WDPCA 非商業、禁再散布，只以圖磚顯示。
 * 以郵遞區號定位的層（學校、托育、避難所、消防等）為近似位置；HDB 轉售與租賃按鎮聚合，近似位置，只顯示 2025 年 4 房型。
 * 資料、處理、授權原句見 taipei-gis-analytics `docs/topic-research/singapore_opendata/waves/PLAN.md` 與各 `_manifest.json`。
 * 類別色取共用類別色盤 C-5（`MAP_CATEGORICAL`），中性灰＝其他、未知。
 */
import { PH_CAT_OTHER_ID } from "../../data/intlLayerShared";
import type { L3, PhCat, PhCatGetter, PhLayerSpec, PhPart, PhSizeBands } from "../../data/intlLayerShared";
import type { SgDataKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";

export type { L3 } from "../../data/intlLayerShared";
export { pickL3, phText } from "../../data/intlLayerShared";

export interface SgLayerSpec extends PhLayerSpec<SgDataKey> {
  /** 類別多選的預設選取（類別 id）；省略＝全選 */
  defaultCats?: readonly string[];
  /** 這層放進「說明・來源」備註的固定說明 */
  sourceNotes?: readonly L3[];
}

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const constGetter = (v: string): PhCatGetter => ({ expr: ["literal", v], js: () => v });
/** 依來源值對照到類別 id（未列者＝`fallback`）。 */
const mapGetter = (prop: string, m: Readonly<Record<string, string>>, fallback = "other"): PhCatGetter => ({
  expr: ["match", ["to-string", ["coalesce", ["get", prop], ""]], ...Object.entries(m).flat(), fallback],
  js: (p) => m[str(p[prop])] ?? fallback,
});
/** 數值分級（`breaks` 遞增；非數值＝nodata）。 */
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
/** 原值（類別 values 直接寫來源值時用）。 */
const raw = (prop: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", prop], ""]], js: (p) => str(p[prop]) });
const cat = (id: string, values: readonly string[], color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat =>
  ({ id, values, color, label: l3(zh, en, ja), ...extra });
/** 類別 id＝值（mapGetter／constGetter 輸出 id 時用）。 */
const idc = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat => cat(id, [id], color, zh, en, ja, extra);
const point = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom, cat: c, ...extra });
const line = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`新加坡${zh}載入中`, `Loading Singapore ${en}`, `シンガポールの${ja}を読み込み中`);

const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";

export const SG_FETCHED_AT = "2026-12-18";
export const SG_SCOPE_NOTE = l3(
  "範圍：新加坡本島與離島，5 個 Region、55 個 Planning Area、332 個 Subzone；沒有資料的區域標「未涵蓋」，不是 0",
  "Scope: Singapore main island and outlying islands — 5 regions, 55 planning areas, 332 subzones; areas without data are shown as not covered, not zero",
  "範囲：シンガポール本島と離島、5 地域・55 計画区・332 サブゾーン。データのない区域は「未収録」で、0 ではない",
);
export const SG_NOT_COVERED_COLOR = "#6b7280";
export const SG_DENSITY_BREAKS = [2000, 5000, 10000, 20000, 30000] as const;
export const SG_HH_BREAKS = [5000, 15000, 30000, 45000, 60000] as const;
const BANDS6 = ["p0", "p1", "p2", "p3", "p4", "p5"] as const;
const SODL = l3("Singapore Open Data Licence v1.0（須標出處；商用欄來源未明列）", "Singapore Open Data Licence v1.0 (attribution required; commercial-use terms not stated in the source)", "Singapore Open Data Licence v1.0（出典表示必須・商用可否は明記なし）");
const ODBL = l3("© OpenStreetMap contributors，ODbL 1.0（相同方式分享）", "© OpenStreetMap contributors, ODbL 1.0 (share-alike)", "© OpenStreetMap contributors、ODbL 1.0（継承）");
const CCBY4 = l3("CC BY 4.0（可商用，須標出處）", "CC BY 4.0 (commercial use allowed, attribution required)", "CC BY 4.0（商用可・出典表示必須）");
const CDLA = l3("CDLA Permissive 2.0（Overture places，須標出處）", "CDLA Permissive 2.0 (Overture places, attribution required)", "CDLA Permissive 2.0（Overture places・出典表示必須）");
const PD_OURAIRPORTS = l3("公開領域（OurAirports 網站聲明）", "Public domain (OurAirports statement)", "パブリックドメイン（OurAirports）");
const PD_USGS = l3("USGS 公有領域", "USGS public domain", "USGS パブリックドメイン");
const WDPA = l3("Protected Planet 條款：非商業使用、禁止再散布（WDPA／WDPCA）；只以圖磚顯示", "Protected Planet terms: non-commercial use only, no redistribution (WDPA/WDPCA); shown as tiles only", "Protected Planet 規約：非営利のみ・再配布禁止（WDPA／WDPCA）。タイル表示のみ");

const OSM_NOTE = l3("OSM 快照（Geofabrik 2026-12-16）以新加坡 Planning Area 面裁切，ODbL 與官方來源分開成層；OSM 只收有人標註的地點，沒有點不代表沒有設施", "OSM snapshot (Geofabrik 2026-12-16) clipped to the Planning Area polygons; kept separate from official sources because of ODbL. OSM holds mapped places only, so a missing point does not mean the facility does not exist", "OSM スナップショット（Geofabrik 2026-12-16）を計画区ポリゴンで切り出し。ODbL のため公式データと別レイヤ。OSM は登録された地点のみで、点がないことは施設がないことを意味しない");
const NC_NOTE = l3("非商用授權：原樣單獨成層，只以圖磚顯示、不提供下載", "Non-commercial licence: kept as published in its own layer, shown as tiles only and not offered for download", "非営利ライセンス：原データのまま単独レイヤ。タイル表示のみでダウンロードは提供しない");
const PLACE_MAP: Readonly<Record<string, string>> = { P: "populated", S: "spot", H: "hydro", T: "terrain", L: "local", R: "road" };
const NATURE_MAP: Readonly<Record<string, string>> = { "NATURE RESERVE": "reserve", "NATURE RESERVE OTHERS": "reserve", "NATIONAL PARK": "park", "NATURE AREA": "area", "NATURE AREA OTHERS": "area", "MARINE NATURE AREA": "marine" };
const SCHOOL_MAP: Readonly<Record<string, string>> = { "PRIMARY": "primary", "SECONDARY (S1-S5)": "secondary", "SECONDARY (S1-S4)": "secondary", "PRIMARY ／ SECONDARY (S1-S4)": "secondary", "JUNIOR COLLEGE": "jc", "MIXED LEVEL (S1-JC2)": "mixed", "MIXED LEVEL (P1-S4)": "mixed", "MIXED LEVEL (S1-S5, JC1-JC2)": "mixed", "CENTRALISED INSTITUTE": "mixed" };
const SHELTER_MAP: Readonly<Record<string, string>> = { "Civil Defence Public Shelter (HDB)": "hdb", "Civil Defence Public Shelter (School)": "school", "Civil Defence Public Shelter (MRT Station)": "mrt", "Civil Defence Public Shelter (Community Club/Centre)": "cc", "Civil Defence Public Shelter (Public Development)": "pub" };
const SRC_MAP: Readonly<Record<string, string>> = { gas: "gas", waste: "waste", solar: "solar", wind: "wind", battery: "battery" };
const LU_MAP: Readonly<Record<string, string>> = {
  "RESIDENTIAL": "res", "RESIDENTIAL WITH COMMERCIAL AT 1ST STOREY": "res", "COMMERCIAL & RESIDENTIAL": "res", "RESIDENTIAL / INSTITUTION": "res",
  "COMMERCIAL": "com", "HOTEL": "com", "COMMERCIAL / INSTITUTION": "com",
  "BUSINESS 1": "ind", "BUSINESS 2": "ind", "BUSINESS PARK": "ind", "BUSINESS 1 - WHITE": "ind", "BUSINESS 2 - WHITE": "ind", "BUSINESS PARK - WHITE": "ind",
  "CIVIC & COMMUNITY INSTITUTION": "civ", "PLACE OF WORSHIP": "civ", "EDUCATIONAL INSTITUTION": "civ", "HEALTH & MEDICAL CARE": "civ", "SPORTS & RECREATION": "civ",
  "ROAD": "trn", "TRANSPORT FACILITIES": "trn", "MASS RAPID TRANSIT": "trn", "LIGHT RAPID TRANSIT": "trn", "PORT / AIRPORT": "trn",
  "PARK": "grn", "OPEN SPACE": "grn", "AGRICULTURE": "grn", "CEMETERY": "grn", "BEACH AREA": "grn",
  "WATERBODY": "wat",
  "UTILITY": "oth", "RESERVE SITE": "oth", "WHITE": "oth", "SPECIAL USE": "oth",
};
const EQ_SIZE: PhSizeBands = { prop: "magnitude", title: l3("規模", "Magnitude", "マグニチュード"), bands: [{ min: 0, radius: 3, label: "<4.5" }, { min: 4.5, radius: 4.5, label: "4.5–4.9" }, { min: 5, radius: 7, label: "5.0–5.9" }, { min: 6, radius: 10, label: "≥6.0" }] };

export interface SgLayerSpec extends PhLayerSpec<SgDataKey> {
  defaultCats?: readonly string[];
  sourceNotes?: readonly L3[];
}

export const SG_DATA_SPECS: readonly SgLayerSpec[] = [
  {
    key: "sgAdminBoundaries", file: "sg_admin_boundaries.pmtiles", srcMinzoom: 2, srcMaxzoom: 14, sourceId: "sg-admin-boundaries", color: "#9ca3af", count: 393,
    parts: [
      line("sg-admin-subzone-line", "subzone", 4, constGetter("subzone"), { lineWidth: { subzone: [0.3, 0.9] } }),
      line("sg-admin-pa-line", "planning_area", 3, constGetter("pa"), { lineWidth: { pa: [0.8, 1.6] } }),
      line("sg-admin-region-line", "region", 2, constGetter("region"), { lineWidth: { region: [1.2, 2] } }),
      line("sg-admin-country-line", "country", 2, constGetter("country"), { lineWidth: { country: [1.6, 2.6] } }),
      fill("sg-admin-pa-fill", "planning_area", 3, constGetter("pa"), { fillOpacity: 0 }),
    ],
    cats: [idc("country", "#cbd5e1", "國界（z2 起）", "National boundary (from z2)", "国境（z2 以上）", { parts: ["sg-admin-country-line"] }), idc("region", "#94a3b8", "區域界（Region 5，z2 起）", "Region boundary (5, from z2)", "地域境界（5、z2 以上）", { parts: ["sg-admin-region-line"] }),
      idc("pa", "#64748b", "規劃區界（Planning Area 55，z3 起）", "Planning Area boundary (55, from z3)", "計画区境界（55、z3 以上）", { parts: ["sg-admin-pa-line", "sg-admin-pa-fill"] }), idc("subzone", "#475569", "子區界（Subzone 332，z4 起）", "Subzone boundary (332, from z4)", "サブゾーン境界（332、z4 以上）", { parts: ["sg-admin-subzone-line"] })],
    dashLabel: null,
    title: { props: ["pa_name", "rg_name"], fallback: l3("行政區", "Administrative area", "行政区域") },
    fields: [{ prop: "rg_name", label: l3("區域（Region）", "Region", "地域") }, { prop: "pa_code", label: l3("規劃區代碼", "Planning Area code", "計画区コード"), kind: "code" }, { prop: "pop_total", label: l3("居民人口（2020 普查）", "Resident population (Census 2020)", "居住人口（2020 国勢調査）") }, { prop: "households", label: l3("住戶數", "Households", "世帯数"), kind: "num" }, { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" }, { prop: "pop_density_km2", label: l3("人口密度", "Density", "人口密度"), kind: "num", digits: 1, unit: l3("人／km²", "people/km²", "人／km²") }],
    legendNotes: [l3("URA MP2025 行政邊界：5 個 Region、55 個 Planning Area、332 個 Subzone；人口為居民（公民與永久居民），不含非居民；資料期：MP2025 邊界（FMEL_UPD_D 20260928）；人口／住戶 Census 2020（data.gov.sg 檔 2026-11-19 更新）", "URA MP2025 行政邊界：5 個 Region、55 個 Planning Area、332 個 Subzone；人口為居民（公民與永久居民），不含非居民; data vintage: MP2025 邊界（FMEL_UPD_D 20260928）；人口／住戶 Census 2020（data.gov.sg 檔 2026-11-19 更新）", "URA MP2025 行政邊界：5 個 Region、55 個 Planning Area、332 個 Subzone；人口為居民（公民與永久居民），不含非居民; data vintage: MP2025 邊界（FMEL_UPD_D 20260928）；人口／住戶 Census 2020（data.gov.sg 檔 2026-11-19 更新）"), SG_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "Contains information from Master Plan 2025 Subzone／Region Boundary (No Sea) © Urban Redevelopment Authority；Census of Population 2020 © Singapore Department of Statistics，accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_704b5fbe9ee060fee8c73287ea023668/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, opacity: 0.85, loading: loading("行政邊界", "boundaries", "行政境界"),
  },
  {
    key: "sgPopulation", file: "sg_admin_boundaries.pmtiles", srcMinzoom: 2, srcMaxzoom: 14, sourceId: "sg-population", color: "#f59e0b", count: 332,
    parts: [fill("sg-population-subzone-fill", "subzone", 4, bandGetter("pop_density_km2", SG_DENSITY_BREAKS, BANDS6), { fillOpacity: 0.7 })],
    cats: [idc("p0", "#3b0f70", "<2,000 人／km²", "<2,000 /km²", "<2,000 人／km²"), idc("p1", "#7b2382", "2,000–4,999", "2,000–4,999", "2,000–4,999"), idc("p2", "#b73779", "5,000–9,999", "5,000–9,999", "5,000–9,999"), idc("p3", "#e75264", "10,000–19,999", "10,000–19,999", "10,000–19,999"), idc("p4", "#f9895f", "20,000–29,999", "20,000–29,999", "20,000–29,999"), idc("p5", "#feca8d", "≥30,000", "≥30,000", "≥30,000"), idc("nodata", SG_NOT_COVERED_COLOR, "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）")],
    legendTitleNote: l3("居民人口密度（人／km²，Subzone）", "Resident population density (people per km², subzones)", "居住人口密度（km² あたり、サブゾーン）"),
    title: { props: ["sz_name", "pa_name"], fallback: l3("子區", "Subzone", "サブゾーン") },
    fields: [{ prop: "pa_name", label: l3("規劃區（Planning Area）", "Planning Area", "計画区") }, { prop: "rg_name", label: l3("區域（Region）", "Region", "地域") }, { prop: "pop_total", label: l3("居民人口（2020 普查）", "Resident population (Census 2020)", "居住人口（2020 国勢調査）") }, { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" }, { prop: "pop_density_km2", label: l3("人口密度", "Density", "人口密度"), kind: "num", digits: 1, unit: l3("人／km²", "people/km²", "人／km²") }],
    legendNotes: [l3("居民人口密度（Census 2020）依 Subzone 著色；無居民或來源缺列的 Subzone 標「未涵蓋」，不是 0；資料期：MP2025 邊界（FMEL_UPD_D 20260928）；人口／住戶 Census 2020（data.gov.sg 檔 2026-11-19 更新）", "居民人口密度（Census 2020）依 Subzone 著色；無居民或來源缺列的 Subzone 標「未涵蓋」，不是 0; data vintage: MP2025 邊界（FMEL_UPD_D 20260928）；人口／住戶 Census 2020（data.gov.sg 檔 2026-11-19 更新）", "居民人口密度（Census 2020）依 Subzone 著色；無居民或來源缺列的 Subzone 標「未涵蓋」，不是 0; data vintage: MP2025 邊界（FMEL_UPD_D 20260928）；人口／住戶 Census 2020（data.gov.sg 檔 2026-11-19 更新）"), SG_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "Contains information from Master Plan 2025 Subzone／Region Boundary (No Sea) © Urban Redevelopment Authority；Census of Population 2020 © Singapore Department of Statistics，accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_704b5fbe9ee060fee8c73287ea023668/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("人口密度", "population density", "人口密度"),
  },
  {
    key: "sgHouseholds", file: "sg_admin_boundaries.pmtiles", srcMinzoom: 2, srcMaxzoom: 14, sourceId: "sg-households", color: "#2d82ff", count: 55,
    parts: [fill("sg-households-pa-fill", "planning_area", 3, bandGetter("households", SG_HH_BREAKS, BANDS6), { fillOpacity: 0.7 })],
    cats: [idc("p0", "#3b0f70", "<5,000 戶", "<5,000", "<5,000 世帯"), idc("p1", "#7b2382", "5,000–14,999", "5,000–14,999", "5,000–14,999"), idc("p2", "#b73779", "15,000–29,999", "15,000–29,999", "15,000–29,999"), idc("p3", "#e75264", "30,000–44,999", "30,000–44,999", "30,000–44,999"), idc("p4", "#f9895f", "45,000–59,999", "45,000–59,999", "45,000–59,999"), idc("p5", "#feca8d", "≥60,000", "≥60,000", "≥60,000"), idc("nodata", SG_NOT_COVERED_COLOR, "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）")],
    legendTitleNote: l3("住戶數（戶，Planning Area）", "Households (Planning Area)", "世帯数（計画区）"),
    title: { props: ["pa_name"], fallback: l3("規劃區", "Planning Area", "計画区") },
    fields: [{ prop: "rg_name", label: l3("區域（Region）", "Region", "地域") }, { prop: "households", label: l3("住戶數（2020 普查）", "Households (Census 2020)", "世帯数（2020 国勢調査）"), kind: "num" }, { prop: "pop_total", label: l3("居民人口", "Resident population", "居住人口"), kind: "num" }, { prop: "pop_hdb", label: l3("住 HDB 人口", "Living in HDB", "HDB 居住人口"), kind: "num" }, { prop: "pop_condo", label: l3("住公寓人口", "Living in condominiums", "コンド居住人口"), kind: "num" }, { prop: "pop_landed", label: l3("住有地住宅人口", "Living in landed housing", "戸建居住人口"), kind: "num" }, { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" }],
    legendNotes: [l3("住戶數（Census 2020）依 Planning Area 著色；住戶欄只有 Planning Area 層，沒有資料者標「未涵蓋」，不是 0；資料期：MP2025 邊界（FMEL_UPD_D 20260928）；人口／住戶 Census 2020（data.gov.sg 檔 2026-11-19 更新）", "住戶數（Census 2020）依 Planning Area 著色；住戶欄只有 Planning Area 層，沒有資料者標「未涵蓋」，不是 0; data vintage: MP2025 邊界（FMEL_UPD_D 20260928）；人口／住戶 Census 2020（data.gov.sg 檔 2026-11-19 更新）", "住戶數（Census 2020）依 Planning Area 著色；住戶欄只有 Planning Area 層，沒有資料者標「未涵蓋」，不是 0; data vintage: MP2025 邊界（FMEL_UPD_D 20260928）；人口／住戶 Census 2020（data.gov.sg 檔 2026-11-19 更新）"), SG_SCOPE_NOTE],
    popupNotes: [], sourceOrg: "Contains information from Master Plan 2025 Subzone／Region Boundary (No Sea) © Urban Redevelopment Authority；Census of Population 2020 © Singapore Department of Statistics，accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_704b5fbe9ee060fee8c73287ea023668/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("住戶數", "households", "世帯数"),
  },
  {
    key: "sgEezSingapore", file: "sg_eez_singapore.pmtiles", sourceId: "sg-eez-singapore", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 1,
    parts: [
      fill("sg-eez-singapore-fill", "main", 4, constGetter("all"), { fillOpacity: 0.18 }),
    ],
    cats: [idc("all", BLUE, "專屬經濟海域", "Exclusive Economic Zone", "Exclusive Economic Zone")],
    title: { props: ["name"], fallback: l3("專屬經濟海域", "Exclusive Economic Zone", "排他的経済水域") },
    fields: [{ prop: "pol_type", label: l3("界線類型", "Boundary type", "Boundary type") }, { prop: "area_km2_source", label: l3("面積（來源記載）", "Area (as published)", "Area (as published)"), kind: "num", unit: "km²" }],
    legendNotes: [l3("專屬經濟海域：1 筆；資料期：Maritime Boundaries Geodatabase v12（2023）", "Exclusive Economic Zone: 1 records; data vintage: Maritime Boundaries Geodatabase v12（2023）", "Exclusive Economic Zone: 1 records; data vintage: Maritime Boundaries Geodatabase v12（2023）"), l3("為來源記載的面積與邊界；界線依 Marine Regions，非官方劃界文件", "Area and boundary as published by Marine Regions; not an official delimitation document", "Area and boundary as published by Marine Regions; not an official delimitation document")],
    popupNotes: [], sourceOrg: "Flanders Marine Institute (2023). Maritime Boundaries Geodatabase: Maritime Boundaries and Exclusive Economic Zones (200NM), version 12. https://doi.org/10.14284/632（CC BY 4.0）", sourceUrl: "https://www.marineregions.org/gazetteer.php?p=details&id=8485",
    license: CCBY4, fetchedAt: SG_FETCHED_AT, loading: loading("專屬經濟海域", "Exclusive Economic Zone", "排他的経済水域"),
  },
  {
    key: "sgPlacesGeonames", file: "sg_places_geonames.pmtiles", sourceId: "sg-places-geonames", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 1766,
    parts: [
      point("sg-places-geonames-circle", "main", 4, mapGetter("feature_class", PLACE_MAP), { small: true }),
    ],
    cats: [idc("populated", ORANGE, "聚落（P）", "Populated place (P)", "Populated place (P)", { radius: 5 }), idc("spot", MAGENTA, "建物、設施（S：旅館、三角點、工業區等）", "Spot feature (S: hotels, trig points, industrial areas)", "Spot feature (S: hotels, trig points, industrial areas)"), idc("hydro", BLUE, "水文（H：溪、海灣、水道）", "Hydrographic (H: streams, bays, channels)", "Hydrographic (H: streams, bays, channels)"), idc("terrain", TEAL, "地形（T：島、岬、山丘）", "Terrain (T: islands, capes, hills)", "Terrain (T: islands, capes, hills)"), idc("local", AMBER, "地區、區域（L）", "Locality or area (L)", "Locality or area (L)"), idc("road", GREY, "道路、鐵路（R）", "Road or rail (R)", "Road or rail (R)")], otherColor: GREY, otherLabel: l3("類別混合或未標（同址合併）", "Mixed or unspecified class (merged at the same place)", "Mixed or unspecified class (merged at the same place)"),
    title: { props: ["name"], fallback: l3("地名（GeoNames）", "Place Names (GeoNames)", "地名（GeoNames）") },
    fields: [{ prop: "feature_code", label: l3("要素代碼", "Feature code", "Feature code"), kind: "code" }, { prop: "population", label: l3("人口（GeoNames 記載）", "Population (as listed)", "Population (as listed)"), kind: "num" }],
    legendNotes: [l3("地名（GeoNames）：1,766 筆；資料期：GeoNames SG.zip（下載當日）", "Place Names (GeoNames): 1,766 records; data vintage: GeoNames SG.zip（下載當日）", "Place Names (GeoNames): 1,766 records; data vintage: GeoNames SG.zip（下載當日）")],
    popupNotes: [], sourceOrg: "GeoNames（geonames.org，CC BY 4.0）", sourceUrl: "https://download.geonames.org/export/dump/SG.zip",
    license: CCBY4, fetchedAt: SG_FETCHED_AT, loading: loading("地名（GeoNames）", "Place Names (GeoNames)", "地名（GeoNames）"),
  },
  {
    key: "sgFarmsOverture", file: "sg_farms_overture.pmtiles", sourceId: "sg-farms-overture", srcMinzoom: 4, srcMaxzoom: 14, color: GREEN, count: 36,
    parts: [
      point("sg-farms-overture-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", GREEN, "農場（Overture）", "Farms (Overture)", "Farms (Overture)")],
    title: { props: ["name"], fallback: l3("農場（Overture）", "Farms (Overture)", "農場（Overture）") },
    fields: [{ prop: "pa_name", label: l3("規劃區（Planning Area）", "Planning Area", "Planning Area") }, { prop: "rg_name", label: l3("區域（Region）", "Region", "Region") }],
    legendNotes: [l3("農場（Overture）：36 筆；資料期：Overture Maps release 2026-11-18.0（places，pyarrow 取自 S3 公開 bucket 後以 OSM 新加坡面裁切）", "Farms (Overture): 36 records; data vintage: Overture Maps release 2026-11-18.0（places，pyarrow 取自 S3 公開 bucket 後以 OSM 新加坡面裁切）", "Farms (Overture): 36 records; data vintage: Overture Maps release 2026-11-18.0（places，pyarrow 取自 S3 公開 bucket 後以 OSM 新加坡面裁切）")],
    popupNotes: [], sourceOrg: "© Overture Maps Foundation（places，release 2026-11-18.0；來源含 Meta、Microsoft 等，CDLA Permissive 2.0）", sourceUrl: "s3://overturemaps-us-west-2/release/2026-11-18.0/theme=places/type=place/",
    license: CDLA, fetchedAt: SG_FETCHED_AT, loading: loading("農場（Overture）", "Farms (Overture)", "農場（Overture）"),
  },
  {
    key: "sgCommunityClubsPa", file: "sg_community_clubs_pa.pmtiles", sourceId: "sg-community-clubs-pa", srcMinzoom: 4, srcMaxzoom: 14, color: CYAN, count: 124,
    parts: [
      point("sg-community-clubs-pa-circle", "main", 4, raw("type")),
    ],
    cats: [cat("cc", ["CC"], CYAN, "社區俱樂部（CC）", "Community club (CC)", "Community club (CC)"), cat("wave", ["PAssion WaVe"], MAGENTA, "PAssion WaVe 據點", "PAssion WaVe site", "PAssion WaVe site")],
    title: { props: ["name"], fallback: l3("社區俱樂部（舊名冊）", "Community Clubs (older register)", "コミュニティクラブ（旧名簿）") },
    fields: [{ prop: "type", label: l3("類型", "Type", "Type") }, { prop: "block", label: l3("門牌號", "Block", "Block") }, { prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "pa_name", label: l3("規劃區（Planning Area）", "Planning Area", "Planning Area") }, { prop: "rg_name", label: l3("區域（Region）", "Region", "Region") }],
    legendNotes: [l3("社區俱樂部（舊名冊）：124 筆；資料期：PA Community Clubs（FMEL_UPD_D 2021-11，125 筆）", "Community Clubs (older register): 124 records; data vintage: PA Community Clubs（FMEL_UPD_D 2021-11，125 筆）", "Community Clubs (older register): 124 records; data vintage: PA Community Clubs（FMEL_UPD_D 2021-11，125 筆）"), l3("舊名冊，與「社區俱樂部／PAssion WaVe 據點」為同一批單位的另一版本，筆數相同", "Older register of the same units as the 「Community clubs / PAssion WaVe」 layer; same count", "Older register of the same units as the 「Community clubs / PAssion WaVe」 layer; same count")],
    popupNotes: [], sourceOrg: "Contains information from PA Community Clubs © People's Association, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_f706de1427279e61fe41e89e24d440fa/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("社區俱樂部（舊名冊）", "Community Clubs (older register)", "コミュニティクラブ（旧名簿）"),
  },
  {
    key: "sgCommunityClubsPassion", file: "sg_community_clubs_passion.pmtiles", sourceId: "sg-community-clubs-passion", srcMinzoom: 4, srcMaxzoom: 14, color: TEAL, count: 124,
    parts: [
      point("sg-community-clubs-passion-circle", "main", 4, raw("type")),
    ],
    cats: [cat("cc", ["CC"], TEAL, "社區俱樂部（CC）", "Community club (CC)", "Community club (CC)"), cat("wave", ["PAssionWave"], VIOLET, "PAssion WaVe 據點", "PAssion WaVe site", "PAssion WaVe site")],
    title: { props: ["name"], fallback: l3("社區俱樂部與 PAssion WaVe 據點", "Community Clubs & PAssion WaVe Sites", "コミュニティクラブと PAssion WaVe") },
    fields: [{ prop: "type", label: l3("類型", "Type", "Type") }, { prop: "block", label: l3("門牌號", "Block", "Block") }, { prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "pa_name", label: l3("規劃區（Planning Area）", "Planning Area", "Planning Area") }, { prop: "rg_name", label: l3("區域（Region）", "Region", "Region") }],
    legendNotes: [l3("社區俱樂部與 PAssion WaVe 據點：124 筆；資料期：PA Community Clubs／PAssion WaVe Outlets（FMEL_UPD_D 2026-12，129 筆）", "Community Clubs & PAssion WaVe Sites: 124 records; data vintage: PA Community Clubs／PAssion WaVe Outlets（FMEL_UPD_D 2026-12，129 筆）", "Community Clubs & PAssion WaVe Sites: 124 records; data vintage: PA Community Clubs／PAssion WaVe Outlets（FMEL_UPD_D 2026-12，129 筆）")],
    popupNotes: [], sourceOrg: "Contains information from Community Club / PAssion WaVe Outlet © People's Association, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_9de02d3fb33d96da1855f4fbef549a0f/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("社區俱樂部與 PAssion WaVe 據點", "Community Clubs & PAssion WaVe Sites", "コミュニティクラブと PAssion WaVe"),
  },
  {
    key: "sgConstituencyOffices", file: "sg_constituency_offices.pmtiles", sourceId: "sg-constituency-offices", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 92,
    parts: [
      point("sg-constituency-offices-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", AMBER, "選區辦事處", "Constituency Offices", "Constituency Offices")],
    title: { props: ["name"], fallback: l3("選區辦事處", "Constituency Offices", "選挙区事務所") },
    fields: [{ prop: "building", label: l3("建築名稱", "Building", "Building") }, { prop: "block", label: l3("門牌號", "Block", "Block") }, { prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "pa_name", label: l3("規劃區（Planning Area）", "Planning Area", "Planning Area") }, { prop: "rg_name", label: l3("區域（Region）", "Region", "Region") }],
    legendNotes: [l3("選區辦事處：92 筆；資料期：Constituency Offices（2026-10，98 筆）", "Constituency Offices: 92 records; data vintage: Constituency Offices（2026-10，98 筆）", "Constituency Offices: 92 records; data vintage: Constituency Offices（2026-10，98 筆）")],
    popupNotes: [], sourceOrg: "Contains information from Constituency Offices © People's Association, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_487a56abf8c30b50dae3826d3973dfb3/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("選區辦事處", "Constituency Offices", "選挙区事務所"),
  },
  {
    key: "sgHdbBranches", file: "sg_hdb_branches.pmtiles", sourceId: "sg-hdb-branches", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 21,
    parts: [
      point("sg-hdb-branches-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", ORANGE, "HDB 分處", "HDB Branches", "HDB Branches")],
    title: { props: ["name"], fallback: l3("HDB 分處", "HDB Branches", "HDB 支所") },
    fields: [{ prop: "building", label: l3("建築名稱", "Building", "Building") }, { prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "pa_name", label: l3("規劃區（Planning Area）", "Planning Area", "Planning Area") }, { prop: "rg_name", label: l3("區域（Region）", "Region", "Region") }],
    legendNotes: [l3("HDB 分處：21 筆；資料期：HDB Branches（2026-01，21 筆）", "HDB Branches: 21 records; data vintage: HDB Branches（2026-01，21 筆）", "HDB Branches: 21 records; data vintage: HDB Branches（2026-01，21 筆）")],
    popupNotes: [], sourceOrg: "Contains information from HDB Branches © Housing & Development Board, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_3535361f967e8005dc44b4ce4d2c5276/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("HDB 分處", "HDB Branches", "HDB 支所"),
  },
  {
    key: "sgNeaOffices", file: "sg_nea_offices.pmtiles", sourceId: "sg-nea-offices", srcMinzoom: 4, srcMaxzoom: 14, color: GREEN, count: 10,
    parts: [
      point("sg-nea-offices-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", GREEN, "環境局辦事處", "NEA Offices", "NEA Offices")],
    title: { props: ["name"], fallback: l3("環境局辦事處", "NEA Offices", "NEA 事務所") },
    fields: [{ prop: "building", label: l3("建築名稱", "Building", "Building") }, { prop: "block", label: l3("門牌號", "Block", "Block") }, { prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "pa_name", label: l3("規劃區（Planning Area）", "Planning Area", "Planning Area") }, { prop: "rg_name", label: l3("區域（Region）", "Region", "Region") }],
    legendNotes: [l3("環境局辦事處：10 筆；資料期：NEA Offices（2025-08，12 筆）", "NEA Offices: 10 records; data vintage: NEA Offices（2025-08，12 筆）", "NEA Offices: 10 records; data vintage: NEA Offices（2025-08，12 筆）")],
    popupNotes: [], sourceOrg: "Contains information from NEA Offices © National Environment Agency, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_5ff6c8be30ee24f83975ffae670c6246/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("環境局辦事處", "NEA Offices", "NEA 事務所"),
  },
  {
    key: "sgResidentsNetworksPa", file: "sg_residents_networks_pa.pmtiles", sourceId: "sg-residents-networks-pa", srcMinzoom: 4, srcMaxzoom: 14, color: VIOLET, count: 723,
    parts: [
      point("sg-residents-networks-pa-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", VIOLET, "居委會與居民網絡中心", "Residents' Committee & Network Centres", "Residents' Committee & Network Centres")],
    title: { props: ["name"], fallback: l3("居委會與居民網絡中心", "Residents' Committee & Network Centres", "住民委員会・ネットワークセンター") },
    fields: [{ prop: "block", label: l3("門牌號", "Block", "Block") }, { prop: "street", label: l3("街道", "Street", "Street") }, { prop: "unit", label: l3("樓層單位", "Unit", "Unit") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "pa_name", label: l3("規劃區（Planning Area）", "Planning Area", "Planning Area") }, { prop: "rg_name", label: l3("區域（Region）", "Region", "Region") }],
    legendNotes: [l3("居委會與居民網絡中心：723 筆；資料期：PA RC／RN（2026-12，724 筆）", "Residents' Committee & Network Centres: 723 records; data vintage: PA RC／RN（2026-12，724 筆）", "Residents' Committee & Network Centres: 723 records; data vintage: PA RC／RN（2026-12，724 筆）")],
    popupNotes: [], sourceOrg: "Contains information from Residents' Committee / Residents' Network Centre © People's Association, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_9ae25d6b3fefdd15983c4e46ecc7fcbd/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("居委會與居民網絡中心", "Residents' Committee & Network Centres", "住民委員会・ネットワークセンター"),
  },
  {
    key: "sgElectoral2025", file: "sg_electoral_2025.pmtiles", sourceId: "sg-electoral-2025", srcMinzoom: 4, srcMaxzoom: 14, color: MAGENTA, count: 33,
    parts: [
      fill("sg-electoral-2025-fill", "main", 4, constGetter("all"), { fillOpacity: 0.15 }),
    ],
    cats: [idc("all", MAGENTA, "選區邊界（GE2025）", "Electoral Boundaries (GE2025)", "Electoral Boundaries (GE2025)")],
    title: { props: ["name"], fallback: l3("選區邊界（GE2025）", "Electoral Boundaries (GE2025)", "選挙区境界（GE2025）") },
    fields: [{ prop: "name_full", label: l3("全名", "Full name", "Full name") }, { prop: "code", label: l3("代碼", "Code", "Code"), kind: "code" }],
    legendNotes: [l3("選區邊界（GE2025）：33 筆；資料期：ELD Electoral Boundary 2025（GE2025）", "Electoral Boundaries (GE2025): 33 records; data vintage: ELD Electoral Boundary 2025（GE2025）", "Electoral Boundaries (GE2025): 33 records; data vintage: ELD Electoral Boundary 2025（GE2025）")],
    popupNotes: [], sourceOrg: "Contains information from Electoral Boundary 2025 © Elections Department Singapore, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_7ddf956dfc1c59080bf95bba1c58a5d2/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("選區邊界（GE2025）", "Electoral Boundaries (GE2025)", "選挙区境界（GE2025）"),
  },
  {
    key: "sgLandUseMp2025", file: "sg_land_use_mp2025.pmtiles", sourceId: "sg-land-use-mp2025", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 113414,
    parts: [
      fill("sg-land-use-mp2025-fill", "main", 4, mapGetter("lu_desc", LU_MAP, "oth"), { fillOpacity: 0.28 }),
    ],
    cats: [idc("res", AMBER, "住宅（含住商混合）", "Residential (incl. mixed with commercial)", "Residential (incl. mixed with commercial)"), idc("com", MAGENTA, "商業、旅館", "Commercial and hotel", "Commercial and hotel"), idc("ind", VIOLET, "商務與工業（Business 1/2、商業園區）", "Business and industrial (Business 1/2, business park)", "Business and industrial (Business 1/2, business park)"), idc("civ", ORANGE, "公共機構（教育、醫療、宗教、社區、運動）", "Institutional (education, health, worship, community, sports)", "Institutional (education, health, worship, community, sports)"), idc("trn", GREY, "道路與交通設施", "Roads and transport facilities", "Roads and transport facilities"), idc("grn", GREEN, "公園、開放空間、農業、墓園", "Parks, open space, agriculture, cemeteries", "Parks, open space, agriculture, cemeteries"), idc("wat", BLUE, "水體", "Waterbody", "Waterbody"), idc("oth", CYAN, "公用事業、預留地、白地、特殊用途", "Utility, reserve sites, white sites, special use", "Utility, reserve sites, white sites, special use")],
    title: { props: ["lu_desc"], fallback: l3("土地使用分區（MP2025）", "Land Use Zoning (MP2025)", "土地利用区分（MP2025）") },
    fields: [{ prop: "lu_desc", label: l3("分區（原文）", "Zoning (original)", "Zoning (original)") }, { prop: "gpr", label: l3("容積率 GPR", "Gross plot ratio (GPR)", "Gross plot ratio (GPR)") }],
    legendNotes: [l3("土地使用分區（MP2025）：113,414 筆；資料期：URA Amendment to Master Plan 2025 Land Use Layer（FMEL_UPD_D 2026-05；data.gov.sg 檔大小 190 MB）", "Land Use Zoning (MP2025): 113,414 records; data vintage: URA Amendment to Master Plan 2025 Land Use Layer（FMEL_UPD_D 2026-05；data.gov.sg 檔大小 190 MB）", "Land Use Zoning (MP2025): 113,414 records; data vintage: URA Amendment to Master Plan 2025 Land Use Layer（FMEL_UPD_D 2026-05；data.gov.sg 檔大小 190 MB）"), l3("面積大、覆蓋全島，預設透明度 28%；容積率欄位 LND＝有地住宅、EVA＝待定、空值＝來源未填", "Large polygons covering the whole island, so default opacity is 28%; GPR values: LND = landed housing, EVA = to be determined, blank = not recorded", "Large polygons covering the whole island, so default opacity is 28%; GPR values: LND = landed housing, EVA = to be determined, blank = not recorded")],
    popupNotes: [], sourceOrg: "Contains information from Amendment to Master Plan 2025 Land Use Layer © Urban Redevelopment Authority, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_7a03324bed531cdff76a16239b0e84e1/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("土地使用分區（MP2025）", "Land Use Zoning (MP2025)", "土地利用区分（MP2025）"),
  },
  {
    key: "sgBuildingsMp2025", file: "sg_buildings_mp2025.pmtiles", sourceId: "sg-buildings-mp2025", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 15388,
    parts: [
      fill("sg-buildings-mp2025-fill", "main", 4, raw("bldg_type"), { fillOpacity: 0.55 }),
    ],
    cats: [cat("hdb", ["HDB"], ORANGE, "HDB 組屋", "HDB flats", "HDB flats"), cat("landmark", ["LANDMARK"], MAGENTA, "地標建物", "Landmark", "Landmark"), cat("edu", ["HIGHER EDUCATIONAL INSTITUTION"], CYAN, "高等教育機構", "Higher educational institution", "Higher educational institution"), cat("hmc", ["H&MC"], AMBER, "醫療與保健設施", "Health and medical care", "Health and medical care")],
    title: { props: ["bldg_type"], fallback: l3("建物輪廓（MP2025）", "Building Footprints (MP2025)", "建物輪郭（MP2025）") },
    fields: [{ prop: "bldg_type", label: l3("類型（原文）", "Type (original)", "Type (original)") }],
    legendNotes: [l3("建物輪廓（MP2025）：15,388 筆；資料期：URA Amendment to Master Plan 2025 Building Layer（FMEL_UPD_D 2026-05）", "Building Footprints (MP2025): 15,388 records; data vintage: URA Amendment to Master Plan 2025 Building Layer（FMEL_UPD_D 2026-05）", "Building Footprints (MP2025): 15,388 records; data vintage: URA Amendment to Master Plan 2025 Building Layer（FMEL_UPD_D 2026-05）"), l3("僅收 HDB、地標、高等教育與醫療四類建物，不是全島建物", "Only four building types (HDB, landmark, higher education, health) are included, not every building on the island", "Only four building types (HDB, landmark, higher education, health) are included, not every building on the island")],
    popupNotes: [], sourceOrg: "Contains information from Amendment to Master Plan 2025 Building Layer © Urban Redevelopment Authority, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_15dd877587e74558f4ca31e7b3fdcc09/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("建物輪廓（MP2025）", "Building Footprints (MP2025)", "建物輪郭（MP2025）"),
  },
  {
    key: "sgHdbBuildings", file: "sg_hdb_buildings.pmtiles", sourceId: "sg-hdb-buildings", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 13509,
    parts: [
      fill("sg-hdb-buildings-fill", "main", 4, constGetter("all"), { fillOpacity: 0.6 }),
    ],
    cats: [idc("all", AMBER, "HDB 組屋建物輪廓", "HDB Building Footprints", "HDB Building Footprints")],
    title: { props: ["blk_no"], fallback: l3("HDB 組屋建物輪廓", "HDB Building Footprints", "HDB 建物輪郭") },
    fields: [{ prop: "blk_no", label: l3("門牌號", "Block no.", "Block no.") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "pa_name", label: l3("規劃區（Planning Area）", "Planning Area", "Planning Area") }, { prop: "rg_name", label: l3("區域（Region）", "Region", "Region") }],
    legendNotes: [l3("HDB 組屋建物輪廓：13,509 筆；資料期：HDB Existing Building（FMEL_UPD_D 2025-09）", "HDB Building Footprints: 13,509 records; data vintage: HDB Existing Building（FMEL_UPD_D 2025-09）", "HDB Building Footprints: 13,509 records; data vintage: HDB Existing Building（FMEL_UPD_D 2025-09）")],
    popupNotes: [], sourceOrg: "Contains information from HDB Existing Building © Housing & Development Board, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_16b157c52ed637edd6ba1232e026258d/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("HDB 組屋建物輪廓", "HDB Building Footprints", "HDB 建物輪郭"),
  },
  {
    key: "sgGreenRoofsOsm", file: "sg_green_roofs_osm.pmtiles", sourceId: "sg-green-roofs-osm", srcMinzoom: 4, srcMaxzoom: 14, color: GREEN, count: 618,
    parts: [
      fill("sg-green-roofs-osm-fill", "main", 4, constGetter("all"), { fillOpacity: 0.6 }),
    ],
    cats: [idc("all", GREEN, "屋頂綠化建物（OSM）", "Green Roof Buildings (OSM)", "Green Roof Buildings (OSM)")],
    title: { props: ["name"], fallback: l3("屋頂綠化建物（OSM）", "Green Roof Buildings (OSM)", "屋上緑化建物（OSM）") },
    fields: [{ prop: "building", label: l3("建築名稱", "Building", "Building") }, { prop: "roof:shape", label: l3("屋頂形狀", "Roof shape", "Roof shape") }, { prop: "pa_name", label: l3("規劃區（Planning Area）", "Planning Area", "Planning Area") }, { prop: "rg_name", label: l3("區域（Region）", "Region", "Region") }],
    legendNotes: [l3("屋頂綠化建物（OSM）：618 筆；資料期：OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切", "Green Roof Buildings (OSM): 618 records; data vintage: OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切", "Green Roof Buildings (OSM): 618 records; data vintage: OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切"), l3("以 OSM roof:material=grass 作為屋頂綠化的代理標記，只含有人標註者", "Uses OSM roof:material=grass as a proxy for green roofs; only mapped buildings are included", "Uses OSM roof:material=grass as a proxy for green roofs; only mapped buildings are included"), OSM_NOTE],
    popupNotes: [], sourceOrg: "© OpenStreetMap contributors（Geofabrik malaysia-singapore-brunei-261216.osm.pbf，以新加坡 Planning Area 面裁切），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/malaysia-singapore-brunei.html",
    license: ODBL, fetchedAt: SG_FETCHED_AT, loading: loading("屋頂綠化建物（OSM）", "Green Roof Buildings (OSM)", "屋上緑化建物（OSM）"),
  },
  {
    key: "sgHdbResaleTown", file: "sg_hdb_resale_town.pmtiles", sourceId: "sg-hdb-resale-town", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 1182,
    parts: [
      fill("sg-hdb-resale-town-fill", "main", 4, bandGetter("median", [600000, 650000, 700000, 800000], ["b0", "b1", "b2", "b3", "b4"]), { filter: ["all", ["==", ["get", "year"], 2025], ["==", ["get", "flat_type"], "4 ROOM"]], fillOpacity: 0.7 }),
    ],
    cats: [idc("b0", "#3b0f70", "<60 萬", "<600k", "<600k"), idc("b1", "#8c2981", "60–65 萬", "600–650k", "600–650k"), idc("b2", "#de4968", "65–70 萬", "650–700k", "650–700k"), idc("b3", "#fe9f6d", "70–80 萬", "700–800k", "700–800k"), idc("b4", "#fcfdbf", "≥80 萬", "≥800k", "≥800k"), idc("nodata", "#6b7280", "未涵蓋（不是 0）", "Not covered (not zero)", "Not covered (not zero)")],
    title: { props: ["town"], fallback: l3("HDB 轉售價（依鎮）", "HDB Resale Price (by Town)", "HDB 再販価格（町別）") },
    fields: [{ prop: "town", label: l3("鎮（town）", "Town", "Town") }, { prop: "year", label: l3("年", "Year", "Year"), kind: "year" }, { prop: "flat_type", label: l3("房型", "Flat type", "Flat type") }, { prop: "median", label: l3("中位數", "Median", "Median"), kind: "num", unit: "S$" }, { prop: "p25", label: l3("第 25 百分位", "25th percentile", "25th percentile"), kind: "num", unit: "S$" }, { prop: "p75", label: l3("第 75 百分位", "75th percentile", "75th percentile"), kind: "num", unit: "S$" }, { prop: "n", label: l3("成交筆數", "Transactions", "Transactions"), kind: "num" }],
    legendNotes: [l3("HDB 轉售價（依鎮）：1,182 筆；資料期：data.gov.sg CSV（2017-01 起逐月，檔內最新月見 qa）", "HDB Resale Price (by Town): 1,182 records; data vintage: data.gov.sg CSV（2017-01 起逐月，檔內最新月見 qa）", "HDB Resale Price (by Town): 1,182 records; data vintage: data.gov.sg CSV（2017-01 起逐月，檔內最新月見 qa）"), l3("固定顯示：2025 年、4 房。按鎮聚合，近似位置：每鎮一個面，顯示 4 房型的中位價（S$）；其他年份與房型在資料內，圖上未切換", "Fixed to 2025, 4-room. Aggregated by town, approximate location: one polygon per town, showing the median for 4-room flats (S$); other years and flat types are in the data but not switchable on the map", "Fixed to 2025, 4-room. Aggregated by town, approximate location: one polygon per town, showing the median for 4-room flats (S$); other years and flat types are in the data but not switchable on the map")],
    popupNotes: [], sourceOrg: "Contains information from Resale flat prices based on registration date from Jan-2017 onwards © Housing & Development Board, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_8b84c4ee58e3cfc0ece0d773c8ca6abc/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("HDB 轉售價（依鎮）", "HDB Resale Price (by Town)", "HDB 再販価格（町別）"),
  },
  {
    key: "sgHdbRentalTown", file: "sg_hdb_rental_town.pmtiles", sourceId: "sg-hdb-rental-town", srcMinzoom: 4, srcMaxzoom: 14, color: CYAN, count: 712,
    parts: [
      fill("sg-hdb-rental-town-fill", "main", 4, bandGetter("median", [3100, 3300, 3500, 3700], ["b0", "b1", "b2", "b3", "b4"]), { filter: ["all", ["==", ["get", "year"], 2025], ["==", ["get", "flat_type"], "4-ROOM"]], fillOpacity: 0.7 }),
    ],
    cats: [idc("b0", "#3b0f70", "<3,100", "<3,100", "<3,100"), idc("b1", "#8c2981", "3,100–3,299", "3,100–3,299", "3,100–3,299"), idc("b2", "#de4968", "3,300–3,499", "3,300–3,499", "3,300–3,499"), idc("b3", "#fe9f6d", "3,500–3,699", "3,500–3,699", "3,500–3,699"), idc("b4", "#fcfdbf", "≥3,700", "≥3,700", "≥3,700"), idc("nodata", "#6b7280", "未涵蓋（不是 0）", "Not covered (not zero)", "Not covered (not zero)")],
    title: { props: ["town"], fallback: l3("HDB 租賃（依鎮）", "HDB Rental (by Town)", "HDB 賃貸（町別）") },
    fields: [{ prop: "town", label: l3("鎮（town）", "Town", "Town") }, { prop: "year", label: l3("年", "Year", "Year"), kind: "year" }, { prop: "flat_type", label: l3("房型", "Flat type", "Flat type") }, { prop: "median", label: l3("月租中位數", "Median monthly rent", "Median monthly rent"), kind: "num", unit: "S$" }, { prop: "p25", label: l3("第 25 百分位", "25th percentile", "25th percentile"), kind: "num", unit: "S$" }, { prop: "p75", label: l3("第 75 百分位", "75th percentile", "75th percentile"), kind: "num", unit: "S$" }, { prop: "n", label: l3("租約筆數", "Contracts", "Contracts"), kind: "num" }],
    legendNotes: [l3("HDB 租賃（依鎮）：712 筆；資料期：data.gov.sg CSV（2021-01 起逐月）", "HDB Rental (by Town): 712 records; data vintage: data.gov.sg CSV（2021-01 起逐月）", "HDB Rental (by Town): 712 records; data vintage: data.gov.sg CSV（2021-01 起逐月）"), l3("固定顯示：2025 年、4 房。按鎮聚合，近似位置：每鎮一個面，顯示 4 房型的月租中位數（S$）；其他年份與房型在資料內，圖上未切換", "Fixed to 2025, 4-room. Aggregated by town, approximate location: one polygon per town, showing the median monthly rent for 4-room flats (S$); other years and flat types are in the data but not switchable on the map", "Fixed to 2025, 4-room. Aggregated by town, approximate location: one polygon per town, showing the median monthly rent for 4-room flats (S$); other years and flat types are in the data but not switchable on the map")],
    popupNotes: [], sourceOrg: "Contains information from Renting Out of Flats from Jan 2021 © Housing & Development Board, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_c9f57187485a850908655db0e8cfe651/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("HDB 租賃（依鎮）", "HDB Rental (by Town)", "HDB 賃貸（町別）"),
  },
  {
    key: "sgIndustrialLandSalesJtc", file: "sg_industrial_land_sales_jtc.pmtiles", sourceId: "sg-industrial-land-sales-jtc", srcMinzoom: 4, srcMaxzoom: 14, color: VIOLET, count: 166,
    parts: [
      fill("sg-industrial-land-sales-jtc-fill", "main", 4, constGetter("all"), { fillOpacity: 0.35 }),
    ],
    cats: [idc("all", VIOLET, "JTC 工業用地出售地段", "JTC Industrial Land Sale Sites", "JTC Industrial Land Sale Sites")],
    title: { props: ["lot_no"], fallback: l3("JTC 工業用地出售地段", "JTC Industrial Land Sale Sites", "JTC 工業用地売却区画") },
    fields: [{ prop: "lot_no", label: l3("地段號", "Lot no.", "Lot no."), kind: "code" }, { prop: "pa_name", label: l3("規劃區（Planning Area）", "Planning Area", "Planning Area") }, { prop: "rg_name", label: l3("區域（Region）", "Region", "Region") }],
    legendNotes: [l3("JTC 工業用地出售地段：166 筆；資料期：JTC Industrial Government Land Sales Sites（FMEL_UPD_D 2017-05，166 面）", "JTC Industrial Land Sale Sites: 166 records; data vintage: JTC Industrial Government Land Sales Sites（FMEL_UPD_D 2017-05，166 面）", "JTC Industrial Land Sale Sites: 166 records; data vintage: JTC Industrial Government Land Sales Sites（FMEL_UPD_D 2017-05，166 面）")],
    popupNotes: [], sourceOrg: "Contains information from Industrial Government Land Sales - Sites © JTC Corporation, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_a751490a138b40eb13c48b0eb90e5c64/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("JTC 工業用地出售地段", "JTC Industrial Land Sale Sites", "JTC 工業用地売却区画"),
  },
  {
    key: "sgNatureAreasMp2025", file: "sg_nature_areas_mp2025.pmtiles", sourceId: "sg-nature-areas-mp2025", srcMinzoom: 4, srcMaxzoom: 14, color: GREEN, count: 54,
    parts: [
      fill("sg-nature-areas-mp2025-fill", "main", 4, mapGetter("classification", NATURE_MAP, "area"), { fillOpacity: 0.3 }),
    ],
    cats: [idc("reserve", GREEN, "自然保留區", "Nature reserve", "Nature reserve"), idc("park", TEAL, "國家公園", "National park", "National park"), idc("area", AMBER, "自然地帶（含其他）", "Nature area (incl. others)", "Nature area (incl. others)"), idc("marine", BLUE, "海洋自然地帶", "Marine nature area", "Marine nature area")],
    title: { props: ["classification"], fallback: l3("自然保留區、國家公園與自然地帶（MP2025）", "Nature Reserves, National Parks & Nature Areas (MP2025)", "自然保護区・国立公園・自然地帯（MP2025）") },
    fields: [{ prop: "classification", label: l3("分類（原文）", "Classification (original)", "Classification (original)") }],
    legendNotes: [l3("自然保留區、國家公園與自然地帶（MP2025）：54 筆；資料期：URA MP2025 SDCP 自然保留區邊界（FMEL_UPD_D 2025-12）", "Nature Reserves, National Parks & Nature Areas (MP2025): 54 records; data vintage: URA MP2025 SDCP 自然保留區邊界（FMEL_UPD_D 2025-12）", "Nature Reserves, National Parks & Nature Areas (MP2025): 54 records; data vintage: URA MP2025 SDCP 自然保留區邊界（FMEL_UPD_D 2025-12）")],
    popupNotes: [], sourceOrg: "Contains information from Master Plan 2025 SDCP Nature Reserve, National Park and Nature Area Boundary © Urban Redevelopment Authority, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_4617a296298180aa9faf2369bc3ff1c9/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("自然保留區、國家公園與自然地帶（MP2025）", "Nature Reserves, National Parks & Nature Areas (MP2025)", "自然保護区・国立公園・自然地帯（MP2025）"),
  },
  {
    key: "sgNatureReservesGazette", file: "sg_nature_reserves_gazette.pmtiles", sourceId: "sg-nature-reserves-gazette", srcMinzoom: 4, srcMaxzoom: 14, color: TEAL, count: 78,
    parts: [
      fill("sg-nature-reserves-gazette-fill", "main", 4, raw("reserve_name"), { fillOpacity: 0.35 }),
    ],
    cats: [cat("ccnr", ["Central Catchment Nature Reserve"], GREEN, "中央集水區自然保留區", "Central Catchment Nature Reserve", "Central Catchment Nature Reserve"), cat("btnr", ["Bukit Timah Nature Reserve"], TEAL, "武吉知馬自然保留區", "Bukit Timah Nature Reserve", "Bukit Timah Nature Reserve"), cat("sbwr", ["Sungei Buloh Wetland Reserve"], CYAN, "雙溪布洛濕地保護區", "Sungei Buloh Wetland Reserve", "Sungei Buloh Wetland Reserve"), cat("lnr", ["Labrador Nature Reserve"], AMBER, "拉柏多自然保留區", "Labrador Nature Reserve", "Labrador Nature Reserve")],
    title: { props: ["reserve_name"], fallback: l3("自然保留區法定地段", "Gazetted Nature Reserve Lots", "法定自然保護区区画") },
    fields: [{ prop: "lot_id", label: l3("地段編號", "Lot ID", "Lot ID"), kind: "code" }, { prop: "reserve_name", label: l3("保留區", "Reserve", "Reserve") }],
    legendNotes: [l3("自然保留區法定地段：78 筆；資料期：NParks Nature Reserves 公報地段（FMEL_UPD_D 2018-05，78 筆）", "Gazetted Nature Reserve Lots: 78 records; data vintage: NParks Nature Reserves 公報地段（FMEL_UPD_D 2018-05，78 筆）", "Gazetted Nature Reserve Lots: 78 records; data vintage: NParks Nature Reserves 公報地段（FMEL_UPD_D 2018-05，78 筆）")],
    popupNotes: [], sourceOrg: "Contains information from Nature Reserves Gazette © National Parks Board, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_dfd037f5064cb2e2b2e358ceeccb4af7/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("自然保留區法定地段", "Gazetted Nature Reserve Lots", "法定自然保護区区画"),
  },
  {
    key: "sgParksNparks", file: "sg_parks_nparks.pmtiles", sourceId: "sg-parks-nparks", srcMinzoom: 4, srcMaxzoom: 14, color: GREEN, count: 462,
    parts: [
      fill("sg-parks-nparks-fill", "main", 4, mapGetter("nature_reserve_flag", { "1": "reserve" }, "park"), { fillOpacity: 0.3 }),
    ],
    cats: [idc("park", GREEN, "公園", "Park", "Park"), idc("reserve", TEAL, "自然保留區", "Nature reserve", "Nature reserve")],
    title: { props: ["name"], fallback: l3("公園與自然保留區範圍（NParks）", "Parks & Nature Reserves (NParks)", "公園・自然保護区（NParks）") },
    fields: [{ prop: "code", label: l3("代碼", "Code", "Code"), kind: "code" }, { prop: "pa_name", label: l3("規劃區（Planning Area）", "Planning Area", "Planning Area") }, { prop: "rg_name", label: l3("區域（Region）", "Region", "Region") }],
    legendNotes: [l3("公園與自然保留區範圍（NParks）：462 筆；資料期：NParks Parks and Nature Reserves（FMEL_UPD_D 2026-01）", "Parks & Nature Reserves (NParks): 462 records; data vintage: NParks Parks and Nature Reserves（FMEL_UPD_D 2026-01）", "Parks & Nature Reserves (NParks): 462 records; data vintage: NParks Parks and Nature Reserves（FMEL_UPD_D 2026-01）")],
    popupNotes: [], sourceOrg: "Contains information from NParks Parks and Nature Reserves © National Parks Board, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_77d7ec97be83d44f61b85454f844382f/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("公園與自然保留區範圍（NParks）", "Parks & Nature Reserves (NParks)", "公園・自然保護区（NParks）"),
  },
  {
    key: "sgParkFacilitiesNparks", file: "sg_park_facilities_nparks.pmtiles", sourceId: "sg-park-facilities-nparks", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 14342, heat: { intensity: 0.5 },
    parts: [
      point("sg-park-facilities-nparks-circle", "main", 4, raw("facility_class"), { small: true }),
    ],
    cats: [cat("carpark", ["CARPARK"], GREY, "停車場", "Car park", "Car park"), cat("info", ["NOTICEBOARD", "MAPBOARD", "ACCESS POINT"], CYAN, "告示板、地圖板、入口", "Notice boards, map boards, access points", "Notice boards, map boards, access points"), cat("play", ["FITNESS AREA", "PLAYGROUND", "BBQ PIT", "FOOT RELAX", "ALLOTMENT GARDEN"], GREEN, "健身區、遊樂場、烤肉區等", "Fitness areas, playgrounds, BBQ pits and similar", "Fitness areas, playgrounds, BBQ pits and similar"), cat("amenity", ["TOILET", "DRINKING FOUNTAIN", "SHELTER"], AMBER, "廁所、飲水機、涼亭", "Toilets, drinking fountains, shelters", "Toilets, drinking fountains, shelters")], otherColor: GREY, otherLabel: l3("其他設施（碼頭、露營地、單車停放等）", "Other facilities (jetties, campsites, bicycle parking, etc.)", "Other facilities (jetties, campsites, bicycle parking, etc.)"),
    title: { props: ["name"], fallback: l3("公園設施", "Park facility", "公園施設") },
    fields: [{ prop: "facility_class", label: l3("設施類別（原文）", "Facility class (original)", "Facility class (original)") }, { prop: "pa_name", label: l3("規劃區（Planning Area）", "Planning Area", "Planning Area") }, { prop: "rg_name", label: l3("區域（Region）", "Region", "Region") }],
    legendNotes: [l3("公園設施（NParks）：14,342 筆；資料期：NParks Park Facilities（2026-12，14,754 筆）", "Park Facilities (NParks): 14,342 records; data vintage: NParks Park Facilities（2026-12，14,754 筆）", "Park Facilities (NParks): 14,342 records; data vintage: NParks Park Facilities（2026-12，14,754 筆）"), l3("1.4 萬點，低縮放以熱區呈現，放大後顯示個別設施", "14,000 points: shown as a heat zone when zoomed out and as individual facilities when zoomed in", "14,000 points: shown as a heat zone when zoomed out and as individual facilities when zoomed in")],
    popupNotes: [], sourceOrg: "Contains information from NParks Park Facilities © National Parks Board, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_14d807e20158338fd578c2913953516e/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("公園設施（NParks）", "Park Facilities (NParks)", "公園施設（NParks）"),
  },
  {
    key: "sgHeritageTrees", file: "sg_heritage_trees.pmtiles", sourceId: "sg-heritage-trees", srcMinzoom: 4, srcMaxzoom: 14, color: GREEN, count: 254,
    parts: [
      point("sg-heritage-trees-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", GREEN, "受保護樹木（Heritage Trees）", "Heritage Trees", "Heritage Trees")],
    title: { props: ["name"], fallback: l3("受保護樹木", "Heritage tree", "保護樹木") },
    fields: [{ prop: "ht_code", label: l3("編號", "Code", "Code"), kind: "code" }, { prop: "description", label: l3("說明（原文）", "Description (original)", "Description (original)") }, { prop: "pa_name", label: l3("規劃區（Planning Area）", "Planning Area", "Planning Area") }, { prop: "rg_name", label: l3("區域（Region）", "Region", "Region") }],
    legendNotes: [l3("受保護樹木（Heritage Trees）：254 筆；資料期：NParks Heritage Trees（FMEL_UPD_D 2025-08，255 株）", "Heritage Trees: 254 records; data vintage: NParks Heritage Trees（FMEL_UPD_D 2025-08，255 株）", "Heritage Trees: 254 records; data vintage: NParks Heritage Trees（FMEL_UPD_D 2025-08，255 株）")],
    popupNotes: [], sourceOrg: "Contains information from NParks Heritage Trees © National Parks Board, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_644ff187b6d14d6316f47284a4a6c81f/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("受保護樹木（Heritage Trees）", "Heritage Trees", "保護樹木（Heritage Trees）"),
  },
  {
    key: "sgHeritageRoadBuffers", file: "sg_heritage_road_buffers.pmtiles", sourceId: "sg-heritage-road-buffers", srcMinzoom: 4, srcMaxzoom: 14, color: TEAL, count: 5,
    parts: [
      fill("sg-heritage-road-buffers-fill", "main", 4, constGetter("all"), { fillOpacity: 0.35 }),
    ],
    cats: [idc("all", TEAL, "古道綠帶緩衝區", "Heritage Road Green Buffers", "Heritage Road Green Buffers")],
    title: { props: ["road"], fallback: l3("古道綠帶緩衝區", "Heritage Road Green Buffers", "ヘリテージロード緑地帯") },
    fields: [{ prop: "road", label: l3("道路", "Road", "Road") }],
    legendNotes: [l3("古道綠帶緩衝區：5 筆；資料期：NParks Heritage Road Green Buffers（2026-01，5 筆）", "Heritage Road Green Buffers: 5 records; data vintage: NParks Heritage Road Green Buffers（2026-01，5 筆）", "Heritage Road Green Buffers: 5 records; data vintage: NParks Heritage Road Green Buffers（2026-01，5 筆）")],
    popupNotes: [], sourceOrg: "Contains information from Heritage Road Green Buffers © National Parks Board, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_9233bdb05de067c3b3db21b836467a6a/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("古道綠帶緩衝區", "Heritage Road Green Buffers", "ヘリテージロード緑地帯"),
  },
  {
    key: "sgTreeConservationAreas", file: "sg_tree_conservation_areas.pmtiles", sourceId: "sg-tree-conservation-areas", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 2,
    parts: [
      fill("sg-tree-conservation-areas-fill", "main", 4, constGetter("all"), { fillOpacity: 0.35 }),
    ],
    cats: [idc("all", AMBER, "樹木保育區", "Tree Conservation Areas", "Tree Conservation Areas")],
    title: { props: ["name"], fallback: l3("樹木保育區", "Tree Conservation Areas", "樹木保全区域") },
    fields: [{ prop: "region", label: l3("範圍（原文）", "Area (original)", "Area (original)") }],
    legendNotes: [l3("樹木保育區：2 筆；資料期：NParks Tree Conservation Area（2016-09，2 筆）", "Tree Conservation Areas: 2 records; data vintage: NParks Tree Conservation Area（2016-09，2 筆）", "Tree Conservation Areas: 2 records; data vintage: NParks Tree Conservation Area（2016-09，2 筆）")],
    popupNotes: [], sourceOrg: "Contains information from Tree Conservation Area © National Parks Board, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_52b9eabe398353bd6acd9aee15b13f72/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("樹木保育區", "Tree Conservation Areas", "樹木保全区域"),
  },
  {
    key: "sgMangrovesGmw2010", file: "sg_mangroves_gmw2010.pmtiles", sourceId: "sg-mangroves-gmw2010", srcMinzoom: 4, srcMaxzoom: 14, color: GREEN, count: 116,
    parts: [
      fill("sg-mangroves-gmw2010-fill", "main", 4, constGetter("all"), { fillOpacity: 0.5 }),
    ],
    cats: [idc("all", GREEN, "紅樹林分布（GMW 2010）", "Mangroves (GMW 2010)", "Mangroves (GMW 2010)")],
    title: { props: ["name"], fallback: l3("紅樹林分布（GMW 2010）", "Mangroves (GMW 2010)", "マングローブ分布（GMW 2010）") },
    fields: [],
    legendNotes: [l3("紅樹林分布（GMW 2010）：116 筆；資料期：GMW 2010 baseline v2.5（衛星判釋，約 25 m 像元向量化）", "Mangroves (GMW 2010): 116 records; data vintage: GMW 2010 baseline v2.5（衛星判釋，約 25 m 像元向量化）", "Mangroves (GMW 2010): 116 records; data vintage: GMW 2010 baseline v2.5（衛星判釋，約 25 m 像元向量化）"), l3("2010 年遙測判釋，不是現況", "Remote-sensing extent for 2010, not the current situation", "Remote-sensing extent for 2010, not the current situation")],
    popupNotes: [], sourceOrg: "Bunting et al. (2022) Global Mangrove Watch: updated 2010 mangrove forest extent (v2.5), Remote Sensing 14(5):1034, CC BY 4.0", sourceUrl: "https://zenodo.org/records/5828339",
    license: CCBY4, fetchedAt: SG_FETCHED_AT, loading: loading("紅樹林分布（GMW 2010）", "Mangroves (GMW 2010)", "マングローブ分布（GMW 2010）"),
  },
  {
    key: "sgMarineProtectedWdpca", file: "sg_marine_protected_wdpca.pmtiles", sourceId: "sg-marine-protected-wdpca", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 1,
    parts: [
      fill("sg-marine-protected-wdpca-fill", "main", 4, constGetter("all"), { fillOpacity: 0.3 }),
    ],
    cats: [idc("all", BLUE, "非陸域保護區（WDPCA）", "Marine & Other Protected Area (WDPCA)", "Marine & Other Protected Area (WDPCA)")],
    title: { props: ["name_eng"], fallback: l3("非陸域保護區（WDPCA）", "Marine & Other Protected Area (WDPCA)", "海域等保護区（WDPCA）") },
    fields: [{ prop: "desig_eng", label: l3("指定類型", "Designation", "Designation") }, { prop: "iucn_cat", label: l3("IUCN 類別", "IUCN category", "IUCN category"), kind: "code" }, { prop: "status", label: l3("狀態", "Status", "Status") }, { prop: "status_yr", label: l3("指定年", "Year designated", "Year designated"), kind: "year" }, { prop: "gov_type", label: l3("治理類型", "Governance type", "Governance type") }],
    legendNotes: [l3("非陸域保護區（WDPCA）：1 筆；資料期：WDPCA_v5 FeatureServer（抓取當日）", "Marine & Other Protected Area (WDPCA): 1 records; data vintage: WDPCA_v5 FeatureServer（抓取當日）", "Marine & Other Protected Area (WDPCA): 1 records; data vintage: WDPCA_v5 FeatureServer（抓取當日）"), l3("Protected Planet 條款：非商業使用、禁止再散布；只以圖磚顯示，不提供下載", "Protected Planet terms: non-commercial use only, no redistribution; shown as tiles only, not offered for download", "Protected Planet terms: non-commercial use only, no redistribution; shown as tiles only, not offered for download"), NC_NOTE],
    popupNotes: [], sourceOrg: "UNEP-WCMC and IUCN (2026), Protected Planet: The World Database on Protected Areas (WDPA) and World Database on Other Effective Area-based Conservation Measures (WD-OECM)", sourceUrl: "https://services5.arcgis.com/Mj0hjvkNtV7NRhA7/arcgis/rest/services/WDPCA_v5/FeatureServer/1",
    license: WDPA, fetchedAt: SG_FETCHED_AT, loading: loading("非陸域保護區（WDPCA）", "Marine & Other Protected Area (WDPCA)", "海域等保護区（WDPCA）"),
  },
  {
    key: "sgMonumentsNhb", file: "sg_monuments_nhb.pmtiles", sourceId: "sg-monuments-nhb", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 77,
    parts: [
      point("sg-monuments-nhb-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", AMBER, "國家古蹟（NHB）", "National Monuments (NHB)", "National Monuments (NHB)")],
    title: { props: ["name"], fallback: l3("國家古蹟（NHB）", "National Monuments (NHB)", "国定記念物（NHB）") },
    fields: [{ prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "description", label: l3("說明（原文）", "Description (original)", "Description (original)") }],
    legendNotes: [l3("國家古蹟（NHB）：77 筆；資料期：NHB Monuments（data.gov.sg）", "National Monuments (NHB): 77 records; data vintage: NHB Monuments（data.gov.sg）", "National Monuments (NHB): 77 records; data vintage: NHB Monuments（data.gov.sg）")],
    popupNotes: [], sourceOrg: "Contains information from Monuments © National Heritage Board, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_b29c230ec6b609e29ed42f71ca9a8767/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("國家古蹟（NHB）", "National Monuments (NHB)", "国定記念物（NHB）"),
  },
  {
    key: "sgHistoricSites", file: "sg_historic_sites.pmtiles", sourceId: "sg-historic-sites", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 100,
    parts: [
      point("sg-historic-sites-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", ORANGE, "歷史地點（NHB）", "Historic Sites (NHB)", "Historic Sites (NHB)")],
    title: { props: ["name"], fallback: l3("歷史地點（NHB）", "Historic Sites (NHB)", "史跡（NHB）") },
    fields: [{ prop: "building", label: l3("建築名稱", "Building", "Building") }, { prop: "block", label: l3("門牌號", "Block", "Block") }, { prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "description", label: l3("說明（原文）", "Description (original)", "Description (original)") }],
    legendNotes: [l3("歷史地點（NHB）：100 筆；資料期：NHB Historic Sites（2026-04，100 筆）", "Historic Sites (NHB): 100 records; data vintage: NHB Historic Sites（2026-04，100 筆）", "Historic Sites (NHB): 100 records; data vintage: NHB Historic Sites（2026-04，100 筆）")],
    popupNotes: [], sourceOrg: "Contains information from Historic Sites © National Heritage Board, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_31e16b12809e66673e90d8b04fdee1b2/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("歷史地點（NHB）", "Historic Sites (NHB)", "史跡（NHB）"),
  },
  {
    key: "sgConservationAreasMp2025", file: "sg_conservation_areas_mp2025.pmtiles", sourceId: "sg-conservation-areas-mp2025", srcMinzoom: 4, srcMaxzoom: 14, color: MAGENTA, count: 297,
    parts: [
      fill("sg-conservation-areas-mp2025-fill", "main", 4, constGetter("all"), { fillOpacity: 0.3 }),
    ],
    cats: [idc("all", MAGENTA, "保存區（MP2025）", "Conservation Areas (MP2025)", "Conservation Areas (MP2025)")],
    title: { props: ["name"], fallback: l3("保存區（MP2025）", "Conservation Areas (MP2025)", "保存地区（MP2025）") },
    fields: [],
    legendNotes: [l3("保存區（MP2025）：297 筆；資料期：URA MP2025 SDCP Conservation Area layer", "Conservation Areas (MP2025): 297 records; data vintage: URA MP2025 SDCP Conservation Area layer", "Conservation Areas (MP2025): 297 records; data vintage: URA MP2025 SDCP Conservation Area layer")],
    popupNotes: [], sourceOrg: "Contains information from Master Plan 2025 SDCP Conservation Area layer © Urban Redevelopment Authority, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_71dde3cffb001759a26674bbde7d888b/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("保存區（MP2025）", "Conservation Areas (MP2025)", "保存地区（MP2025）"),
  },
  {
    key: "sgConservedBuildingsMp2025", file: "sg_conserved_buildings_mp2025.pmtiles", sourceId: "sg-conserved-buildings-mp2025", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 7258,
    parts: [
      fill("sg-conserved-buildings-mp2025-fill", "main", 4, constGetter("all"), { fillOpacity: 0.6 }),
    ],
    cats: [idc("all", AMBER, "保存建物輪廓（MP2025）", "Conserved Buildings (MP2025)", "Conserved Buildings (MP2025)")],
    title: { props: ["conservation_area"], fallback: l3("保存建物", "Conserved building", "保存建物") },
    fields: [{ prop: "conservation_area", label: l3("所屬保存區", "Conservation area", "Conservation area") }],
    legendNotes: [l3("保存建物輪廓（MP2025）：7,258 筆；資料期：URA MP2025 SDCP Conserved Building layer（2026-10，7,258 筆）", "Conserved Buildings (MP2025): 7,258 records; data vintage: URA MP2025 SDCP Conserved Building layer（2026-10，7,258 筆）", "Conserved Buildings (MP2025): 7,258 records; data vintage: URA MP2025 SDCP Conserved Building layer（2026-10，7,258 筆）")],
    popupNotes: [], sourceOrg: "Contains information from Master Plan 2025 SDCP Conserved Building layer © Urban Redevelopment Authority, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_a328030a7344573a34fd92808cb5713c/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("保存建物輪廓（MP2025）", "Conserved Buildings (MP2025)", "保存建物（MP2025）"),
  },
  {
    key: "sgLibrariesNlb", file: "sg_libraries_nlb.pmtiles", sourceId: "sg-libraries-nlb", srcMinzoom: 4, srcMaxzoom: 14, color: CYAN, count: 27,
    parts: [
      point("sg-libraries-nlb-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", CYAN, "公共圖書館（NLB）", "Public Libraries (NLB)", "Public Libraries (NLB)")],
    title: { props: ["name"], fallback: l3("公共圖書館（NLB）", "Public Libraries (NLB)", "公共図書館（NLB）") },
    fields: [{ prop: "building", label: l3("建築名稱", "Building", "Building") }, { prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "code", label: l3("館代碼", "Library code", "Library code"), kind: "code" }],
    legendNotes: [l3("公共圖書館（NLB）：27 筆；資料期：NLB Libraries（KML 轉檔，FMEL_UPD_D 2019-04，27 館）", "Public Libraries (NLB): 27 records; data vintage: NLB Libraries（KML 轉檔，FMEL_UPD_D 2019-04，27 館）", "Public Libraries (NLB): 27 records; data vintage: NLB Libraries（KML 轉檔，FMEL_UPD_D 2019-04，27 館）")],
    popupNotes: [], sourceOrg: "Contains information from Libraries © National Library Board, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_27b8dae65d9ca1539e14d09578b17cbf/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("公共圖書館（NLB）", "Public Libraries (NLB)", "公共図書館（NLB）"),
  },
  {
    key: "sgTheatresNac", file: "sg_theatres_nac.pmtiles", sourceId: "sg-theatres-nac", srcMinzoom: 4, srcMaxzoom: 14, color: MAGENTA, count: 34,
    parts: [
      point("sg-theatres-nac-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", MAGENTA, "表演場館（NAC）", "Performing Venues (NAC)", "Performing Venues (NAC)")],
    title: { props: ["name"], fallback: l3("表演場館（NAC）", "Performing Venues (NAC)", "公演会場（NAC）") },
    fields: [{ prop: "block", label: l3("門牌號", "Block", "Block") }, { prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }],
    legendNotes: [l3("表演場館（NAC）：34 筆；資料期：NAC Theatre（2023-12，36 筆）", "Performing Venues (NAC): 34 records; data vintage: NAC Theatre（2023-12，36 筆）", "Performing Venues (NAC): 34 records; data vintage: NAC Theatre（2023-12，36 筆）")],
    popupNotes: [], sourceOrg: "Contains information from Theatre © National Arts Council, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_39620e0a12a31733842dcb6759b51a85/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("表演場館（NAC）", "Performing Venues (NAC)", "公演会場（NAC）"),
  },
  {
    key: "sgArtsVenuesOsm", file: "sg_arts_venues_osm.pmtiles", sourceId: "sg-arts-venues-osm", srcMinzoom: 4, srcMaxzoom: 14, color: VIOLET, count: 105,
    parts: [
      point("sg-arts-venues-osm-circle", "main", 4, raw("amenity")),
      point("sg-arts-venues-osm-area-circle", "area", 4, raw("amenity")),
    ],
    cats: [idc("cinema", VIOLET, "電影院", "Cinema", "Cinema"), idc("theatre", MAGENTA, "劇院", "Theatre", "Theatre"), cat("arts", ["arts_centre"], AMBER, "藝文中心", "Arts centre", "Arts centre")],
    title: { props: ["name"], fallback: l3("劇院、藝文中心與電影院（OSM）", "Theatres, Arts Centres & Cinemas (OSM)", "劇場・文化施設・映画館（OSM）") },
    fields: [{ prop: "operator", label: l3("營運者", "Operator", "Operator") }, { prop: "amenity", label: l3("類型（原文）", "Type (original)", "Type (original)") }],
    legendNotes: [l3("劇院、藝文中心與電影院（OSM）：105 筆；資料期：OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切", "Theatres, Arts Centres & Cinemas (OSM): 105 records; data vintage: OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切", "Theatres, Arts Centres & Cinemas (OSM): 105 records; data vintage: OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切"), l3("面狀要素以其中心點顯示", "Areas are shown at their centre point", "Areas are shown at their centre point"), OSM_NOTE],
    popupNotes: [], sourceOrg: "© OpenStreetMap contributors（Geofabrik malaysia-singapore-brunei-261216.osm.pbf，以新加坡 Planning Area 面裁切），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/malaysia-singapore-brunei.html",
    license: ODBL, fetchedAt: SG_FETCHED_AT, loading: loading("劇院、藝文中心與電影院（OSM）", "Theatres, Arts Centres & Cinemas (OSM)", "劇場・文化施設・映画館（OSM）"),
  },
  {
    key: "sgTouristAttractions", file: "sg_tourist_attractions.pmtiles", sourceId: "sg-tourist-attractions", srcMinzoom: 4, srcMaxzoom: 14, color: MAGENTA, count: 104,
    parts: [
      point("sg-tourist-attractions-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", MAGENTA, "旅遊景點（STB）", "Tourist Attractions (STB)", "Tourist Attractions (STB)")],
    title: { props: ["name"], fallback: l3("旅遊景點（STB）", "Tourist Attractions (STB)", "観光名所（STB）") },
    fields: [{ prop: "address", label: l3("地址", "Address", "Address") }, { prop: "website", label: l3("網站", "Website", "Website") }],
    legendNotes: [l3("旅遊景點（STB）：104 筆；資料期：STB Tourist Attractions（FMEL_UPD_D 2018-06，109 筆）", "Tourist Attractions (STB): 104 records; data vintage: STB Tourist Attractions（FMEL_UPD_D 2018-06，109 筆）", "Tourist Attractions (STB): 104 records; data vintage: STB Tourist Attractions（FMEL_UPD_D 2018-06，109 筆）")],
    popupNotes: [], sourceOrg: "Contains information from Tourist Attractions © Singapore Tourism Board, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_0f2f47515425404e6c9d2a040dd87354/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("旅遊景點（STB）", "Tourist Attractions (STB)", "観光名所（STB）"),
  },
  {
    key: "sgHotelsHlb", file: "sg_hotels_hlb.pmtiles", sourceId: "sg-hotels-hlb", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 464,
    parts: [
      point("sg-hotels-hlb-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", ORANGE, "持牌旅館（HLB）", "Licensed Hotels (HLB)", "Licensed Hotels (HLB)")],
    title: { props: ["name"], fallback: l3("持牌旅館（HLB）", "Licensed Hotels (HLB)", "ライセンスホテル（HLB）") },
    fields: [{ prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "total_rooms", label: l3("房間數", "Rooms", "Rooms"), kind: "num" }],
    legendNotes: [l3("持牌旅館（HLB）：464 筆；資料期：HLB Hotels（data.gov.sg）", "Licensed Hotels (HLB): 464 records; data vintage: HLB Hotels（data.gov.sg）", "Licensed Hotels (HLB): 464 records; data vintage: HLB Hotels（data.gov.sg）")],
    popupNotes: [], sourceOrg: "Contains information from Hotels © Hotels Licensing Board, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_654e22f14e5bb817423f0e0c9ac4f632/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("持牌旅館（HLB）", "Licensed Hotels (HLB)", "ライセンスホテル（HLB）"),
  },
  {
    key: "sgInfoPointsOsm", file: "sg_info_points_osm.pmtiles", sourceId: "sg-info-points-osm", srcMinzoom: 4, srcMaxzoom: 14, color: CYAN, count: 773,
    parts: [
      point("sg-info-points-osm-circle", "main", 4, raw("information"), { small: true }),
    ],
    cats: [idc("board", CYAN, "告示板、資訊板", "Information board", "Information board"), idc("map", AMBER, "地圖牌", "Map", "Map"), idc("guidepost", GREEN, "路標", "Guidepost", "Guidepost"), cat("office", ["office", "concierge", "terminal"], MAGENTA, "遊客中心、服務櫃檯、資訊終端", "Visitor centre, concierge, terminal", "Visitor centre, concierge, terminal"), cat("marker", ["route_marker"], VIOLET, "路線標記", "Route marker", "Route marker")], otherColor: GREY, otherLabel: l3("類型未填或混合", "Type not recorded or mixed", "Type not recorded or mixed"),
    title: { props: ["name"], fallback: l3("遊客資訊點", "Information point", "観光案内") },
    fields: [{ prop: "operator", label: l3("營運者", "Operator", "Operator") }, { prop: "information", label: l3("類型（原文）", "Type (original)", "Type (original)") }],
    legendNotes: [l3("遊客資訊點與導覽牌（OSM）：773 筆；資料期：OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切", "Tourist Information Points (OSM): 773 records; data vintage: OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切", "Tourist Information Points (OSM): 773 records; data vintage: OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切"), OSM_NOTE],
    popupNotes: [], sourceOrg: "© OpenStreetMap contributors（Geofabrik malaysia-singapore-brunei-261216.osm.pbf，以新加坡 Planning Area 面裁切），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/malaysia-singapore-brunei.html",
    license: ODBL, fetchedAt: SG_FETCHED_AT, loading: loading("遊客資訊點與導覽牌（OSM）", "Tourist Information Points (OSM)", "観光案内（OSM）"),
  },
  {
    key: "sgFoodCentresMarketsNea", file: "sg_food_centres_markets_nea.pmtiles", sourceId: "sg-food-centres-markets-nea", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 110,
    parts: [
      point("sg-food-centres-markets-nea-circle", "main", 4, raw("type")),
    ],
    cats: [cat("mhc", ["MHC"], ORANGE, "市場與熟食中心", "Market and hawker centre", "Market and hawker centre"), cat("hc", ["HC"], AMBER, "熟食中心", "Hawker centre", "Hawker centre"), cat("mk", ["MK"], GREEN, "市場", "Market", "Market")],
    title: { props: ["name"], fallback: l3("熟食中心與市場（NEA）", "Food Centres & Markets (NEA)", "フードセンター・市場（NEA）") },
    fields: [{ prop: "location", label: l3("位置", "Location", "Location") }, { prop: "owner", label: l3("業主", "Owner", "Owner") }, { prop: "status", label: l3("改善計畫狀態", "Upgrading status", "Upgrading status") }, { prop: "stalls_total", label: l3("攤位數", "Stalls", "Stalls"), kind: "num" }],
    legendNotes: [l3("熟食中心與市場（NEA）：110 筆；資料期：NEA Market and Food Centre（2014-12，110 筆）", "Food Centres & Markets (NEA): 110 records; data vintage: NEA Market and Food Centre（2014-12，110 筆）", "Food Centres & Markets (NEA): 110 records; data vintage: NEA Market and Food Centre（2014-12，110 筆）")],
    popupNotes: [], sourceOrg: "Contains information from NEA Market and Food Centre © National Environment Agency, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_a57a245b3cf3ec76ad36d55393a16e97/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("熟食中心與市場（NEA）", "Food Centres & Markets (NEA)", "フードセンター・市場（NEA）"),
  },
  {
    key: "sgHawkerCentres", file: "sg_hawker_centres.pmtiles", sourceId: "sg-hawker-centres", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 129,
    parts: [
      point("sg-hawker-centres-circle", "main", 4, raw("status")),
    ],
    cats: [cat("existing", ["Existing", "Existing (new)", "Existing (replacement)"], AMBER, "營運中", "Existing", "Existing"), cat("construction", ["Under Construction"], ORANGE, "興建中", "Under construction", "Under construction"), cat("interim", ["Interim Centre"], CYAN, "過渡中心", "Interim centre", "Interim centre")],
    title: { props: ["name"], fallback: l3("小販中心（NEA）", "Hawker Centres (NEA)", "ホーカーセンター（NEA）") },
    fields: [{ prop: "block", label: l3("門牌號", "Block", "Block") }, { prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "stalls_cooked_food", label: l3("熟食攤位數", "Cooked-food stalls", "Cooked-food stalls"), kind: "num" }, { prop: "year_completed_original", label: l3("原啟用年", "Year completed", "Year completed"), kind: "year" }],
    legendNotes: [l3("小販中心（NEA）：129 筆；資料期：NEA Hawker Centres（FMEL_UPD_D 2024-12，129 處）", "Hawker Centres (NEA): 129 records; data vintage: NEA Hawker Centres（FMEL_UPD_D 2024-12，129 處）", "Hawker Centres (NEA): 129 records; data vintage: NEA Hawker Centres（FMEL_UPD_D 2024-12，129 處）")],
    popupNotes: [], sourceOrg: "Contains information from Hawker Centres © National Environment Agency, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_4a086da0a5553be1d89383cd90d07ecd/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("小販中心（NEA）", "Hawker Centres (NEA)", "ホーカーセンター（NEA）"),
  },
  {
    key: "sgSchoolsMoe", file: "sg_schools_moe.pmtiles", sourceId: "sg-schools-moe", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 332,
    parts: [
      point("sg-schools-moe-circle", "main", 4, mapGetter("level", SCHOOL_MAP, "mixed")),
    ],
    cats: [idc("primary", AMBER, "小學", "Primary", "Primary"), idc("secondary", ORANGE, "中學", "Secondary", "Secondary"), idc("jc", MAGENTA, "初級學院", "Junior college", "Junior college", { radius: 5 }), idc("mixed", CYAN, "跨級與集中式學院", "Mixed level and centralised institute", "Mixed level and centralised institute")],
    title: { props: ["name"], fallback: l3("學校（MOE）", "Schools (MOE)", "学校（MOE）") },
    fields: [{ prop: "level", label: l3("學制（原文）", "Level (original)", "Level (original)") }, { prop: "type", label: l3("性質（原文）", "Type (original)", "Type (original)") }, { prop: "nature", label: l3("男女別", "Nature", "Nature") }, { prop: "zone", label: l3("分區", "Zone", "Zone") }, { prop: "address", label: l3("地址", "Address", "Address") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }],
    legendNotes: [l3("學校（MOE）：332 筆；資料期：MOE General information of schools（CSV 337 所，無座標）", "Schools (MOE): 332 records; data vintage: MOE General information of schools（CSV 337 所，無座標）", "Schools (MOE): 332 records; data vintage: MOE General information of schools（CSV 337 所，無座標）"), l3("位置由郵遞區號對應建物座標定位，為近似位置", "Positions are matched from postal codes to building coordinates, so they are approximate", "Positions are matched from postal codes to building coordinates, so they are approximate")],
    popupNotes: [], sourceOrg: "Contains information from General information of schools © Ministry of Education, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_688b934f82c1059ed0a6993d2a829089/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("學校（MOE）", "Schools (MOE)", "学校（MOE）"),
  },
  {
    key: "sgChildcareEcda", file: "sg_childcare_ecda.pmtiles", sourceId: "sg-childcare-ecda", srcMinzoom: 4, srcMaxzoom: 14, color: CYAN, count: 1429,
    parts: [
      point("sg-childcare-ecda-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", CYAN, "幼兒園與托兒中心（ECDA）", "Childcare & Preschool Centres (ECDA)", "Childcare & Preschool Centres (ECDA)")],
    title: { props: ["name"], fallback: l3("幼兒園與托兒中心（ECDA）", "Childcare & Preschool Centres (ECDA)", "保育所・幼稚園（ECDA）") },
    fields: [{ prop: "organisation", label: l3("營運機構", "Organisation", "Organisation") }, { prop: "service_model", label: l3("服務型態（原碼）", "Service model (raw)", "Service model (raw)"), kind: "code" }, { prop: "address", label: l3("地址", "Address", "Address") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }],
    legendNotes: [l3("幼兒園與托兒中心（ECDA）：1,429 筆；資料期：ECDA Listing of Centres（CSV 1,830 筆，無座標）", "Childcare & Preschool Centres (ECDA): 1,429 records; data vintage: ECDA Listing of Centres（CSV 1,830 筆，無座標）", "Childcare & Preschool Centres (ECDA): 1,429 records; data vintage: ECDA Listing of Centres（CSV 1,830 筆，無座標）"), l3("位置由郵遞區號對應建物座標定位，為近似位置", "Positions are matched from postal codes to building coordinates, so they are approximate", "Positions are matched from postal codes to building coordinates, so they are approximate")],
    popupNotes: [], sourceOrg: "Contains information from Listing of Centres © Early Childhood Development Agency, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_696c994c50745b079b3684f0e90ffc53/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("幼兒園與托兒中心（ECDA）", "Childcare & Preschool Centres (ECDA)", "保育所・幼稚園（ECDA）"),
  },
  {
    key: "sgStudentCareCentres", file: "sg_student_care_centres.pmtiles", sourceId: "sg-student-care-centres", srcMinzoom: 4, srcMaxzoom: 14, color: VIOLET, count: 334,
    parts: [
      point("sg-student-care-centres-circle", "main", 4, raw("audit_status")),
    ],
    cats: [cat("a", ["Grade A"], VIOLET, "評等 A", "Grade A", "Grade A"), cat("b", ["Grade B", "Grade B-"], AMBER, "評等 B、B-", "Grade B and B-", "Grade B and B-")], otherColor: GREY, otherLabel: l3("評等其他或未評", "Other grade or not graded", "Other grade or not graded"),
    title: { props: ["name"], fallback: l3("課後托顧中心（MSF）", "Student Care Centres (MSF)", "学童保育（MSF）") },
    fields: [{ prop: "audit_status", label: l3("評等", "Audit status", "Audit status") }, { prop: "operator_type", label: l3("營運者類型", "Operator type", "Operator type") }, { prop: "address", label: l3("地址", "Address", "Address") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }],
    legendNotes: [l3("課後托顧中心（MSF）：334 筆；資料期：MSF Student Care Services（2026-09，336 筆）", "Student Care Centres (MSF): 334 records; data vintage: MSF Student Care Services（2026-09，336 筆）", "Student Care Centres (MSF): 334 records; data vintage: MSF Student Care Services（2026-09，336 筆）"), l3("位置由郵遞區號對應建物座標定位，為近似位置", "Positions are matched from postal codes to building coordinates, so they are approximate", "Positions are matched from postal codes to building coordinates, so they are approximate")],
    popupNotes: [], sourceOrg: "Contains information from Student Care Services © Ministry of Social and Family Development, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_77e6e0d58ce4743dab1f26dfcbbeb6f4/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("課後托顧中心（MSF）", "Student Care Centres (MSF)", "学童保育（MSF）"),
  },
  {
    key: "sgFireStations", file: "sg_fire_stations.pmtiles", sourceId: "sg-fire-stations", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 21,
    parts: [
      point("sg-fire-stations-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", ORANGE, "消防局（SCDF）", "Fire Stations (SCDF)", "Fire Stations (SCDF)")],
    title: { props: ["name"], fallback: l3("消防局（SCDF）", "Fire Stations (SCDF)", "消防署（SCDF）") },
    fields: [{ prop: "address", label: l3("地址", "Address", "Address") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }],
    legendNotes: [l3("消防局（SCDF）：21 筆；資料期：SCDF Fire Stations（FMEL_UPD_D 2017-09）", "Fire Stations (SCDF): 21 records; data vintage: SCDF Fire Stations（FMEL_UPD_D 2017-09）", "Fire Stations (SCDF): 21 records; data vintage: SCDF Fire Stations（FMEL_UPD_D 2017-09）"), l3("位置由郵遞區號對應建物座標定位，為近似位置", "Positions are matched from postal codes to building coordinates, so they are approximate", "Positions are matched from postal codes to building coordinates, so they are approximate")],
    popupNotes: [], sourceOrg: "Contains information from Fire Stations © Singapore Civil Defence Force, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_5d3d2c4f3556edb5d8c995f42e603b24/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("消防局（SCDF）", "Fire Stations (SCDF)", "消防署（SCDF）"),
  },
  {
    key: "sgFirePosts", file: "sg_fire_posts.pmtiles", sourceId: "sg-fire-posts", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 30,
    parts: [
      point("sg-fire-posts-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", AMBER, "消防哨（SCDF）", "Fire Posts (SCDF)", "Fire Posts (SCDF)")],
    title: { props: ["name"], fallback: l3("消防哨（SCDF）", "Fire Posts (SCDF)", "消防分駐所（SCDF）") },
    fields: [{ prop: "address", label: l3("地址", "Address", "Address") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }],
    legendNotes: [l3("消防哨（SCDF）：30 筆；資料期：SCDF Fire Posts（CSV 32 筆，2024-12，無座標）", "Fire Posts (SCDF): 30 records; data vintage: SCDF Fire Posts（CSV 32 筆，2024-12，無座標）", "Fire Posts (SCDF): 30 records; data vintage: SCDF Fire Posts（CSV 32 筆，2024-12，無座標）"), l3("位置由郵遞區號對應建物座標定位，為近似位置", "Positions are matched from postal codes to building coordinates, so they are approximate", "Positions are matched from postal codes to building coordinates, so they are approximate")],
    popupNotes: [], sourceOrg: "Contains information from Fire Posts © Singapore Civil Defence Force, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_9d7aaaaad7cf2646e82689ab87d1c1a1/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("消防哨（SCDF）", "Fire Posts (SCDF)", "消防分駐所（SCDF）"),
  },
  {
    key: "sgCivilShelters", file: "sg_civil_shelters.pmtiles", sourceId: "sg-civil-shelters", srcMinzoom: 4, srcMaxzoom: 14, color: CYAN, count: 572,
    parts: [
      point("sg-civil-shelters-circle", "main", 4, mapGetter("shelter_type", SHELTER_MAP, "pub"), { small: true }),
    ],
    cats: [idc("hdb", CYAN, "HDB 組屋", "HDB", "HDB"), idc("school", AMBER, "學校", "School", "School"), idc("mrt", MAGENTA, "捷運站", "MRT station", "MRT station"), idc("cc", TEAL, "社區俱樂部或中心", "Community club or centre", "Community club or centre"), idc("pub", VIOLET, "公共開發案", "Public development", "Public development")],
    title: { props: ["name"], fallback: l3("民防避難所", "Civil defence shelter", "民間防衛シェルター") },
    fields: [{ prop: "shelter_type", label: l3("類型（原文）", "Type (original)", "Type (original)") }, { prop: "address", label: l3("地址", "Address", "Address") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }],
    legendNotes: [l3("公共民防避難所（SCDF）：572 筆；資料期：SCDF Civil Defence Public Shelters（CSV 589 筆，無座標）", "Public Civil Defence Shelters (SCDF): 572 records; data vintage: SCDF Civil Defence Public Shelters（CSV 589 筆，無座標）", "Public Civil Defence Shelters (SCDF): 572 records; data vintage: SCDF Civil Defence Public Shelters（CSV 589 筆，無座標）"), l3("位置由郵遞區號對應建物座標定位，為近似位置", "Positions are matched from postal codes to building coordinates, so they are approximate", "Positions are matched from postal codes to building coordinates, so they are approximate")],
    popupNotes: [], sourceOrg: "Contains information from Civil Defence Public Shelters © Singapore Civil Defence Force, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_291795a678b8cf82f108780a6235ce18/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("公共民防避難所（SCDF）", "Public Civil Defence Shelters (SCDF)", "公共民間防衛シェルター（SCDF）"),
  },
  {
    key: "sgAedPublic", file: "sg_aed_public.pmtiles", sourceId: "sg-aed-public", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 8782, heat: { intensity: 0.6 },
    parts: [
      point("sg-aed-public-circle", "main", 4, constGetter("all"), { small: true }),
    ],
    cats: [idc("all", ORANGE, "公共 AED（SCDF）", "Public AEDs (SCDF)", "Public AEDs (SCDF)")],
    title: { props: ["name"], fallback: l3("AED", "AED", "AED") },
    fields: [{ prop: "building", label: l3("建築名稱", "Building", "Building") }, { prop: "road", label: l3("道路", "Road", "Road") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "location_desc", label: l3("放置位置（原文）", "Location (original)", "Location (original)") }, { prop: "floor", label: l3("樓層", "Floor", "Floor") }, { prop: "operating_hours", label: l3("可取用時間", "Operating hours", "Operating hours") }],
    legendNotes: [l3("公共 AED（SCDF）：8,782 筆；資料期：SCDF Public Access AEDs（FMEL_UPD_D 2020-02，9,644 筆）", "Public AEDs (SCDF): 8,782 records; data vintage: SCDF Public Access AEDs（FMEL_UPD_D 2020-02，9,644 筆）", "Public AEDs (SCDF): 8,782 records; data vintage: SCDF Public Access AEDs（FMEL_UPD_D 2020-02，9,644 筆）"), l3("近 9 千處，低縮放以熱區呈現，放大後顯示個別位置", "Nearly 9,000 sites: shown as a heat zone when zoomed out and as individual sites when zoomed in", "Nearly 9,000 sites: shown as a heat zone when zoomed out and as individual sites when zoomed in")],
    popupNotes: [], sourceOrg: "Contains information from Public Access AEDs © Singapore Civil Defence Force, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_4e6b82c58a8a832f6f1fee5dfa6d47ea/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("公共 AED（SCDF）", "Public AEDs (SCDF)", "公共 AED（SCDF）"),
  },
  {
    key: "sgPoliceEstablishments", file: "sg_police_establishments.pmtiles", sourceId: "sg-police-establishments", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 99,
    parts: [
      point("sg-police-establishments-circle", "main", 4, raw("type")),
    ],
    cats: [cat("npc", ["Neighbourhood Police Centre"], BLUE, "鄰里警察中心", "Neighbourhood police centre", "Neighbourhood police centre", { radius: 5 }), cat("npp", ["Neighbourhood Police Post"], CYAN, "鄰里警察崗亭", "Neighbourhood police post", "Neighbourhood police post")], otherColor: GREY, otherLabel: l3("其他或同址合併", "Other, or merged at the same place", "Other, or merged at the same place"),
    title: { props: ["name"], fallback: l3("警察設施（SPF）", "Police Establishments (SPF)", "警察施設（SPF）") },
    fields: [{ prop: "type", label: l3("類型（原文）", "Type (original)", "Type (original)") }, { prop: "division", label: l3("分區", "Division", "Division") }, { prop: "block", label: l3("門牌號", "Block", "Block") }, { prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "operating_hours", label: l3("服務時間", "Operating hours", "Operating hours") }],
    legendNotes: [l3("警察設施（SPF）：99 筆；資料期：SPF Establishments 2018（FMEL_UPD_D 2019-10）", "Police Establishments (SPF): 99 records; data vintage: SPF Establishments 2018（FMEL_UPD_D 2019-10）", "Police Establishments (SPF): 99 records; data vintage: SPF Establishments 2018（FMEL_UPD_D 2019-10）"), l3("來源為 2018 年版名冊", "The source register dates from 2018", "The source register dates from 2018")],
    popupNotes: [], sourceOrg: "Contains information from Singapore Police Force Establishments (2018) © Singapore Police Force, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_83525629a0051cffb0d3979b1cbfea96/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("警察設施（SPF）", "Police Establishments (SPF)", "警察施設（SPF）"),
  },
  {
    key: "sgFuelStations", file: "sg_fuel_stations.pmtiles", sourceId: "sg-fuel-stations", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 57,
    parts: [
      point("sg-fuel-stations-circle", "main", 4, raw("brand")),
      point("sg-fuel-stations-area-circle", "area", 4, raw("brand")),
    ],
    cats: [cat("shell", ["Shell"], AMBER, "Shell", "Shell", "Shell"), cat("esso", ["Esso"], BLUE, "Esso", "Esso", "Esso"), cat("spc", ["SPC", "SPC (Singapore Petroleum Company)"], GREEN, "SPC", "SPC", "SPC"), cat("caltex", ["Caltex"], ORANGE, "Caltex", "Caltex", "Caltex")], otherColor: GREY, otherLabel: l3("其他或品牌未填", "Other or brand not recorded", "Other or brand not recorded"),
    title: { props: ["name"], fallback: l3("加油站（OSM）", "Fuel Stations (OSM)", "ガソリンスタンド（OSM）") },
    fields: [{ prop: "brand", label: l3("品牌", "Brand", "Brand") }, { prop: "operator", label: l3("營運者", "Operator", "Operator") }],
    legendNotes: [l3("加油站（OSM）：57 筆；資料期：OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切", "Fuel Stations (OSM): 57 records; data vintage: OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切", "Fuel Stations (OSM): 57 records; data vintage: OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切"), l3("面狀加油站以其中心點顯示", "Station areas are shown at their centre point", "Station areas are shown at their centre point"), OSM_NOTE],
    popupNotes: [], sourceOrg: "© OpenStreetMap contributors（Geofabrik malaysia-singapore-brunei-261216.osm.pbf，以新加坡 Planning Area 面裁切），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/malaysia-singapore-brunei.html",
    license: ODBL, fetchedAt: SG_FETCHED_AT, loading: loading("加油站（OSM）", "Fuel Stations (OSM)", "ガソリンスタンド（OSM）"),
  },
  {
    key: "sgOilGas", file: "sg_oil_gas.pmtiles", sourceId: "sg-oil-gas", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 159,
    parts: [
      point("sg-oil-gas-facility-circle", "facility", 4, raw("man_made")),
      point("sg-oil-gas-facility-area-circle", "facility_area", 4, constGetter("tank_area"), { small: true }),
      line("sg-oil-gas-pipeline-line", "pipeline", 4, mapGetter("substance", { oil: "oil", gas: "gas", water: "water" }, "unknown"), { lineWidth: { oil: [1, 2], gas: [1, 2], water: [0.6, 1.4], unknown: [0.6, 1.4] } }),
    ],
    cats: [idc("flare", ORANGE, "燃燒塔", "Flare", "Flare", { parts: ["sg-oil-gas-facility-circle"] }), cat("tank", ["storage_tank", "tank_area"], AMBER, "儲槽（含面狀儲槽區中心點）", "Storage tanks (incl. tank-area centres)", "Storage tanks (incl. tank-area centres)", { parts: ["sg-oil-gas-facility-circle", "sg-oil-gas-facility-area-circle"] }), idc("gasometer", MAGENTA, "儲氣槽", "Gasometer", "Gasometer", { parts: ["sg-oil-gas-facility-circle"] }), idc("oil", VIOLET, "油管", "Oil pipeline", "Oil pipeline", { parts: ["sg-oil-gas-pipeline-line"] }), idc("gas", CYAN, "氣管", "Gas pipeline", "Gas pipeline", { parts: ["sg-oil-gas-pipeline-line"] }), idc("water", BLUE, "水管（PUB 等）", "Water pipeline", "Water pipeline", { parts: ["sg-oil-gas-pipeline-line"] }), idc("unknown", GREY, "管線（物質未標）", "Pipeline (substance not recorded)", "Pipeline (substance not recorded)", { parts: ["sg-oil-gas-pipeline-line"] })], otherColor: GREY, otherLabel: l3("類型未填", "Type not recorded", "Type not recorded"),
    title: { props: ["name"], fallback: l3("油氣設施", "Oil and gas facility", "石油ガス施設") },
    fields: [{ prop: "man_made", label: l3("類型（原文）", "Type (original)", "Type (original)") }, { prop: "substance", label: l3("輸送物質", "Substance", "Substance") }, { prop: "location", label: l3("敷設方式", "Location", "Location") }, { prop: "industrial", label: l3("工業類型", "Industrial type", "Industrial type") }, { prop: "operator", label: l3("營運者", "Operator", "Operator") }],
    legendNotes: [l3("油氣儲槽、管線與煉油設施（OSM）：159 筆；資料期：OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切", "Oil & Gas Tanks, Pipelines & Refineries (OSM): 159 records; data vintage: OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切", "Oil & Gas Tanks, Pipelines & Refineries (OSM): 159 records; data vintage: OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切"), OSM_NOTE],
    popupNotes: [], sourceOrg: "© OpenStreetMap contributors（Geofabrik malaysia-singapore-brunei-261216.osm.pbf，以新加坡 Planning Area 面裁切），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/malaysia-singapore-brunei.html",
    license: ODBL, fetchedAt: SG_FETCHED_AT, loading: loading("油氣儲槽、管線與煉油設施（OSM）", "Oil & Gas Tanks, Pipelines & Refineries (OSM)", "石油ガス貯蔵・パイプライン（OSM）"),
  },
  {
    key: "sgPowerGrid", file: "sg_power_grid.pmtiles", sourceId: "sg-power-grid", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 165,
    parts: [
      point("sg-power-grid-substation-circle", "substation", 4, raw("power"), { small: true }),
      point("sg-power-grid-substation-area-circle", "substation_area", 4, constGetter("substation"), { small: true }),
      line("sg-power-grid-line-line", "line", 4, raw("power"), { lineWidth: { cable: [1, 2], line: [1.2, 2.4], minor_line: [0.8, 1.6] } }),
    ],
    cats: [idc("transformer", AMBER, "變壓器", "Transformer", "Transformer", { parts: ["sg-power-grid-substation-circle"] }), idc("substation", MAGENTA, "變電站（含面狀變電站中心點）", "Substation (incl. substation-area centres)", "Substation (incl. substation-area centres)", { parts: ["sg-power-grid-substation-circle", "sg-power-grid-substation-area-circle"] }), idc("cable", CYAN, "電纜", "Cable", "Cable", { parts: ["sg-power-grid-line-line"] }), idc("line", BLUE, "輸電線", "Power line", "Power line", { parts: ["sg-power-grid-line-line"] }), cat("minor", ["minor_line"], VIOLET, "配電線", "Minor line", "Minor line", { parts: ["sg-power-grid-line-line"] })],
    title: { props: ["name"], fallback: l3("電網設施", "Power grid facility", "電力設備") },
    fields: [{ prop: "power", label: l3("類型（原文）", "Type (original)", "Type (original)") }, { prop: "voltage", label: l3("電壓（V）", "Voltage (V)", "Voltage (V)"), kind: "num" }, { prop: "operator", label: l3("營運者", "Operator", "Operator") }],
    legendNotes: [l3("電網設施（OSM）：165 筆；資料期：OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切", "Power Grid (OSM): 165 records; data vintage: OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切", "Power Grid (OSM): 165 records; data vintage: OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切"), OSM_NOTE],
    popupNotes: [], sourceOrg: "© OpenStreetMap contributors（Geofabrik malaysia-singapore-brunei-261216.osm.pbf，以新加坡 Planning Area 面裁切），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/malaysia-singapore-brunei.html",
    license: ODBL, fetchedAt: SG_FETCHED_AT, loading: loading("電網設施（OSM）", "Power Grid (OSM)", "電力網（OSM）"),
  },
  {
    key: "sgPowerPlants", file: "sg_power_plants.pmtiles", sourceId: "sg-power-plants", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 68,
    parts: [
      point("sg-power-plants-plant-circle", "plant", 4, mapGetter("generator:source", SRC_MAP, "other")),
      point("sg-power-plants-plant-area-circle", "plant_area", 4, mapGetter("plant:source", SRC_MAP, "other")),
    ],
    cats: [idc("gas", ORANGE, "天然氣", "Gas", "Gas", { radius: 6 }), idc("waste", MAGENTA, "垃圾焚化發電", "Waste-to-energy", "Waste-to-energy", { radius: 6 }), idc("solar", AMBER, "太陽光電", "Solar", "Solar"), idc("wind", CYAN, "風力", "Wind", "Wind"), idc("battery", VIOLET, "儲能電池", "Battery storage", "Battery storage")], otherColor: GREY, otherLabel: l3("其他或能源別未標", "Other or source not recorded", "Other or source not recorded"),
    title: { props: ["name"], fallback: l3("電廠與發電設施（OSM）", "Power Plants & Generators (OSM)", "発電所（OSM）") },
    fields: [{ prop: "plant:source", label: l3("燃料／能源（廠區）", "Plant source", "Plant source") }, { prop: "generator:source", label: l3("燃料／能源（機組）", "Generator source", "Generator source") }, { prop: "plant:output:electricity", label: l3("廠區裝置容量", "Plant output", "Plant output") }, { prop: "generator:output:electricity", label: l3("機組容量", "Generator output", "Generator output") }, { prop: "operator", label: l3("營運者", "Operator", "Operator") }],
    legendNotes: [l3("電廠與發電設施（OSM）：68 筆；資料期：OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切", "Power Plants & Generators (OSM): 68 records; data vintage: OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切", "Power Plants & Generators (OSM): 68 records; data vintage: OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切"), l3("機組點與廠區面（以中心點顯示）分開收；同一電廠可能同時出現兩者", "Generator points and plant areas (shown at their centre) are collected separately; one plant can appear in both", "Generator points and plant areas (shown at their centre) are collected separately; one plant can appear in both"), OSM_NOTE],
    popupNotes: [], sourceOrg: "© OpenStreetMap contributors（Geofabrik malaysia-singapore-brunei-261216.osm.pbf，以新加坡 Planning Area 面裁切），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/malaysia-singapore-brunei.html",
    license: ODBL, fetchedAt: SG_FETCHED_AT, loading: loading("電廠與發電設施（OSM）", "Power Plants & Generators (OSM)", "発電所（OSM）"),
  },
  {
    key: "sgSolarPvRegion", file: "sg_solar_pv_region.pmtiles", sourceId: "sg-solar-pv-region", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 140,
    parts: [
      fill("sg-solar-pv-region-fill", "main", 4, bandGetter("capacity_kwac", [35000, 50000, 100000], ["b0", "b1", "b2", "b3"]), { filter: ["all", ["==", ["get", "year"], 2021], ["==", ["get", "residential_status"], "Non-Residential"]], fillOpacity: 0.7 }),
    ],
    cats: [idc("b0", "#3b0f70", "<3.5 萬 kWac", "<35,000 kWac", "<35,000 kWac"), idc("b1", "#8c2981", "3.5–5 萬", "35,000–50,000", "35,000–50,000"), idc("b2", "#de4968", "5–10 萬", "50,000–100,000", "50,000–100,000"), idc("b3", "#fe9f6d", "≥10 萬", "≥100,000", "≥100,000"), idc("nodata", "#6b7280", "未涵蓋（不是 0）", "Not covered (not zero)", "Not covered (not zero)")],
    title: { props: ["region"], fallback: l3("太陽能光電裝置（依區域，2021）", "Solar PV Installations (by Region, 2021)", "太陽光発電設備（地域別・2021）") },
    fields: [{ prop: "region", label: l3("區（URA 五區）", "Region", "Region") }, { prop: "year", label: l3("年", "Year", "Year"), kind: "year" }, { prop: "residential_status", label: l3("用途", "Use", "Use") }, { prop: "installations", label: l3("裝置數", "Installations", "Installations"), kind: "num" }, { prop: "capacity_kwac", label: l3("裝置容量", "Capacity", "Capacity"), kind: "num", unit: "kWac" }, { prop: "share_of_total_capacity_pct", label: l3("占全國容量比例", "Share of national capacity", "Share of national capacity"), kind: "num", unit: "%" }],
    legendNotes: [l3("太陽能光電裝置（依區域，2021）：140 筆；資料期：data.gov.sg CSV（逐年 2008 起；STALE：只到 URA 5 區）", "Solar PV Installations (by Region, 2021): 140 records; data vintage: data.gov.sg CSV（逐年 2008 起；STALE：只到 URA 5 區）", "Solar PV Installations (by Region, 2021): 140 records; data vintage: data.gov.sg CSV（逐年 2008 起；STALE：只到 URA 5 區）"), l3("固定顯示：2021 年、非住宅用途。按區彙總：每區一個面；住宅與其他年份在資料內，圖上未切換", "Fixed to 2021, non-residential use. Aggregated by region: one polygon per region; residential and other years are in the data but not switchable on the map", "Fixed to 2021, non-residential use. Aggregated by region: one polygon per region; residential and other years are in the data but not switchable on the map")],
    popupNotes: [], sourceOrg: "Contains information from Solar PV Installations by URA Planning Region © Urban Redevelopment Authority／Energy Market Authority, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_cd4f91f7a1ebb2b7ceb1a70c0dbb706d/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("太陽能光電裝置（依區域，2021）", "Solar PV Installations (by Region, 2021)", "太陽光発電設備（地域別・2021）"),
  },
  {
    key: "sgBanksAtmsOverture", file: "sg_banks_atms_overture.pmtiles", sourceId: "sg-banks-atms-overture", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 722,
    parts: [
      point("sg-banks-atms-overture-circle", "main", 4, raw("category"), { small: true }),
    ],
    cats: [idc("atm", CYAN, "提款機", "ATM", "ATM"), cat("bank", ["bank", "bank_or_credit_union"], BLUE, "銀行、信用合作社", "Bank or credit union", "Bank or credit union")], otherColor: GREY, otherLabel: l3("同址合併（銀行與提款機）", "Merged at the same place (bank and ATM)", "Merged at the same place (bank and ATM)"),
    title: { props: ["name"], fallback: l3("銀行與提款機（Overture）", "Banks & ATMs (Overture)", "銀行・ATM（Overture）") },
    fields: [{ prop: "brand", label: l3("品牌", "Brand", "Brand") }, { prop: "category", label: l3("類別（原文）", "Category (original)", "Category (original)") }, { prop: "pa_name", label: l3("規劃區（Planning Area）", "Planning Area", "Planning Area") }, { prop: "rg_name", label: l3("區域（Region）", "Region", "Region") }],
    legendNotes: [l3("銀行與提款機（Overture）：722 筆；資料期：Overture Maps release 2026-11-18.0（places，pyarrow 取自 S3 公開 bucket 後以 OSM 新加坡面裁切）", "Banks & ATMs (Overture): 722 records; data vintage: Overture Maps release 2026-11-18.0（places，pyarrow 取自 S3 公開 bucket 後以 OSM 新加坡面裁切）", "Banks & ATMs (Overture): 722 records; data vintage: Overture Maps release 2026-11-18.0（places，pyarrow 取自 S3 公開 bucket 後以 OSM 新加坡面裁切）")],
    popupNotes: [], sourceOrg: "© Overture Maps Foundation（places，release 2026-11-18.0；來源含 Meta、Microsoft 等，CDLA Permissive 2.0）", sourceUrl: "s3://overturemaps-us-west-2/release/2026-11-18.0/theme=places/type=place/",
    license: CDLA, fetchedAt: SG_FETCHED_AT, loading: loading("銀行與提款機（Overture）", "Banks & ATMs (Overture)", "銀行・ATM（Overture）"),
  },
  {
    key: "sgMoneyChangersMas", file: "sg_money_changers_mas.pmtiles", sourceId: "sg-money-changers-mas", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 160,
    parts: [
      point("sg-money-changers-mas-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", AMBER, "持牌換匯商（MAS）", "Licensed Money-changers (MAS)", "Licensed Money-changers (MAS)")],
    title: { props: ["name"], fallback: l3("持牌換匯商（MAS）", "Licensed Money-changers (MAS)", "両替商（MAS）") },
    fields: [{ prop: "address", label: l3("地址", "Address", "Address") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "licence_type", label: l3("執照類型", "Licence type", "Licence type") }],
    legendNotes: [l3("持牌換匯商（MAS）：160 筆；資料期：MAS Money-changing Licensees（2026-10，231 筆）", "Licensed Money-changers (MAS): 160 records; data vintage: MAS Money-changing Licensees（2026-10，231 筆）", "Licensed Money-changers (MAS): 160 records; data vintage: MAS Money-changing Licensees（2026-10，231 筆）"), l3("位置由郵遞區號對應建物座標定位，為近似位置", "Positions are matched from postal codes to building coordinates, so they are approximate", "Positions are matched from postal codes to building coordinates, so they are approximate")],
    popupNotes: [], sourceOrg: "Contains information from Locations of Money Changer © Monetary Authority of Singapore, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_f2dc6f340fcf53007e18dad9df92d229/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("持牌換匯商（MAS）", "Licensed Money-changers (MAS)", "両替商（MAS）"),
  },
  {
    key: "sgRemittanceMas", file: "sg_remittance_mas.pmtiles", sourceId: "sg-remittance-mas", srcMinzoom: 4, srcMaxzoom: 14, color: VIOLET, count: 144,
    parts: [
      point("sg-remittance-mas-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", VIOLET, "持牌匯款業者（MAS）", "Licensed Remittance Providers (MAS)", "Licensed Remittance Providers (MAS)")],
    title: { props: ["name"], fallback: l3("持牌匯款業者（MAS）", "Licensed Remittance Providers (MAS)", "送金業者（MAS）") },
    fields: [{ prop: "address", label: l3("地址", "Address", "Address") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "licence_type", label: l3("執照類型", "Licence type", "Licence type") }],
    legendNotes: [l3("持牌匯款業者（MAS）：144 筆；資料期：MAS Remittance Licensees（2026-10，244 筆）", "Licensed Remittance Providers (MAS): 144 records; data vintage: MAS Remittance Licensees（2026-10，244 筆）", "Licensed Remittance Providers (MAS): 144 records; data vintage: MAS Remittance Licensees（2026-10，244 筆）"), l3("位置由郵遞區號對應建物座標定位，為近似位置", "Positions are matched from postal codes to building coordinates, so they are approximate", "Positions are matched from postal codes to building coordinates, so they are approximate")],
    popupNotes: [], sourceOrg: "Contains information from Locations of Remittance © Monetary Authority of Singapore, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_b47c770f3ff44972bc73ea717e8fa87d/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("持牌匯款業者（MAS）", "Licensed Remittance Providers (MAS)", "送金業者（MAS）"),
  },
  {
    key: "sgSocialFacilitiesOsm", file: "sg_social_facilities_osm.pmtiles", sourceId: "sg-social-facilities-osm", srcMinzoom: 4, srcMaxzoom: 14, color: MAGENTA, count: 162,
    parts: [
      point("sg-social-facilities-osm-circle", "main", 4, raw("amenity")),
      point("sg-social-facilities-osm-area-circle", "area", 4, raw("amenity")),
    ],
    cats: [cat("social", ["social_facility"], MAGENTA, "社福設施", "Social facility", "Social facility"), cat("community", ["community_centre"], AMBER, "社區中心", "Community centre", "Community centre")],
    title: { props: ["name"], fallback: l3("社福設施與社區中心（OSM）", "Social Facilities & Community Centres (OSM)", "福祉施設・コミュニティセンター（OSM）") },
    fields: [{ prop: "social_facility", label: l3("社福類型（原文）", "Social facility type (original)", "Social facility type (original)") }, { prop: "social_facility:for", label: l3("服務對象（原文）", "For (original)", "For (original)") }, { prop: "operator", label: l3("營運者", "Operator", "Operator") }],
    legendNotes: [l3("社福設施與社區中心（OSM）：162 筆；資料期：OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切", "Social Facilities & Community Centres (OSM): 162 records; data vintage: OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切", "Social Facilities & Community Centres (OSM): 162 records; data vintage: OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切"), l3("面狀設施以其中心點顯示", "Areas are shown at their centre point", "Areas are shown at their centre point"), OSM_NOTE],
    popupNotes: [], sourceOrg: "© OpenStreetMap contributors（Geofabrik malaysia-singapore-brunei-261216.osm.pbf，以新加坡 Planning Area 面裁切），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/malaysia-singapore-brunei.html",
    license: ODBL, fetchedAt: SG_FETCHED_AT, loading: loading("社福設施與社區中心（OSM）", "Social Facilities & Community Centres (OSM)", "福祉施設・コミュニティセンター（OSM）"),
  },
  {
    key: "sgDisabilityServices", file: "sg_disability_services.pmtiles", sourceId: "sg-disability-services", srcMinzoom: 4, srcMaxzoom: 14, color: CYAN, count: 88,
    parts: [
      point("sg-disability-services-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", CYAN, "身心障礙服務據點（MSF）", "Disability Services (MSF)", "Disability Services (MSF)")],
    title: { props: ["name"], fallback: l3("身心障礙服務據點（MSF）", "Disability Services (MSF)", "障害者サービス（MSF）") },
    fields: [{ prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "pa_name", label: l3("規劃區（Planning Area）", "Planning Area", "Planning Area") }, { prop: "rg_name", label: l3("區域（Region）", "Region", "Region") }],
    legendNotes: [l3("身心障礙服務據點（MSF）：88 筆；資料期：MSF Disability Services（2024-06，154 筆）", "Disability Services (MSF): 88 records; data vintage: MSF Disability Services（2024-06，154 筆）", "Disability Services (MSF): 88 records; data vintage: MSF Disability Services（2024-06，154 筆）")],
    popupNotes: [], sourceOrg: "Contains information from Disability Services © Ministry of Social and Family Development, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_9bde6cb42dce64ebaf2dc7ccc2db6201/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("身心障礙服務據點（MSF）", "Disability Services (MSF)", "障害者サービス（MSF）"),
  },
  {
    key: "sgSocialServiceOffices", file: "sg_social_service_offices.pmtiles", sourceId: "sg-social-service-offices", srcMinzoom: 4, srcMaxzoom: 14, color: TEAL, count: 24,
    parts: [
      point("sg-social-service-offices-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", TEAL, "社會服務辦事處（MSF）", "Social Service Offices (MSF)", "Social Service Offices (MSF)")],
    title: { props: ["name"], fallback: l3("社會服務辦事處（MSF）", "Social Service Offices (MSF)", "社会サービス事務所（MSF）") },
    fields: [{ prop: "building", label: l3("建築名稱", "Building", "Building") }, { prop: "block", label: l3("門牌號", "Block", "Block") }, { prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }],
    legendNotes: [l3("社會服務辦事處（MSF）：24 筆；資料期：MSF Social Service Offices（2026-09，24 筆）", "Social Service Offices (MSF): 24 records; data vintage: MSF Social Service Offices（2026-09，24 筆）", "Social Service Offices (MSF): 24 records; data vintage: MSF Social Service Offices（2026-09，24 筆）")],
    popupNotes: [], sourceOrg: "Contains information from Social Service Offices © Ministry of Social and Family Development, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_22cfe2aed0bf20a679ab59bcaf0f8248/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("社會服務辦事處（MSF）", "Social Service Offices (MSF)", "社会サービス事務所（MSF）"),
  },
  {
    key: "sgEldercareMoh", file: "sg_eldercare_moh.pmtiles", sourceId: "sg-eldercare-moh", srcMinzoom: 4, srcMaxzoom: 14, color: VIOLET, count: 120,
    parts: [
      point("sg-eldercare-moh-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", VIOLET, "長者照護服務據點（MOH）", "Eldercare Services (MOH)", "Eldercare Services (MOH)")],
    title: { props: ["name"], fallback: l3("長者照護服務據點（MOH）", "Eldercare Services (MOH)", "高齢者ケア（MOH）") },
    fields: [{ prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "pa_name", label: l3("規劃區（Planning Area）", "Planning Area", "Planning Area") }, { prop: "rg_name", label: l3("區域（Region）", "Region", "Region") }],
    legendNotes: [l3("長者照護服務據點（MOH）：120 筆；資料期：MOH Eldercare Services（KML 轉檔，FMEL_UPD_D 2016-07）", "Eldercare Services (MOH): 120 records; data vintage: MOH Eldercare Services（KML 轉檔，FMEL_UPD_D 2016-07）", "Eldercare Services (MOH): 120 records; data vintage: MOH Eldercare Services（KML 轉檔，FMEL_UPD_D 2016-07）")],
    popupNotes: [], sourceOrg: "Contains information from Eldercare Services © Ministry of Health, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_f0fd1b3643ed8bd34bd403dedd7c1533/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("長者照護服務據點（MOH）", "Eldercare Services (MOH)", "高齢者ケア（MOH）"),
  },
  {
    key: "sgDementiaGoToPoints", file: "sg_dementia_go_to_points.pmtiles", sourceId: "sg-dementia-go-to-points", srcMinzoom: 4, srcMaxzoom: 14, color: MAGENTA, count: 707,
    parts: [
      point("sg-dementia-go-to-points-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", MAGENTA, "失智友善據點（Go-to Points）", "Dementia Go-to Points", "Dementia Go-to Points")],
    title: { props: ["name"], fallback: l3("失智友善據點（Go-to Points）", "Dementia Go-to Points", "認知症フレンドリー拠点") },
    fields: [{ prop: "address", label: l3("地址", "Address", "Address") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "pa_name", label: l3("規劃區（Planning Area）", "Planning Area", "Planning Area") }, { prop: "rg_name", label: l3("區域（Region）", "Region", "Region") }],
    legendNotes: [l3("失智友善據點（Go-to Points）：707 筆；資料期：MOH Dementia Friendly Go-To-Points（2026-08，831 筆）", "Dementia Go-to Points: 707 records; data vintage: MOH Dementia Friendly Go-To-Points（2026-08，831 筆）", "Dementia Go-to Points: 707 records; data vintage: MOH Dementia Friendly Go-To-Points（2026-08，831 筆）")],
    popupNotes: [], sourceOrg: "Contains information from Dementia Friendly Go-To-Points © Ministry of Health, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_e2d10e591bc8560b8946a0da24790fa5/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("失智友善據點（Go-to Points）", "Dementia Go-to Points", "認知症フレンドリー拠点"),
  },
  {
    key: "sgChasClinics", file: "sg_chas_clinics.pmtiles", sourceId: "sg-chas-clinics", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 895,
    parts: [
      point("sg-chas-clinics-circle", "main", 4, raw("licence_type"), { small: true }),
    ],
    cats: [cat("mc", ["MC"], ORANGE, "醫療診所（MC）", "Medical clinic (MC)", "Medical clinic (MC)"), cat("md", ["MD"], CYAN, "牙科診所（MD）", "Dental clinic (MD)", "Dental clinic (MD)")], otherColor: GREY, otherLabel: l3("醫療與牙科同址合併", "Medical and dental merged at the same place", "Medical and dental merged at the same place"),
    title: { props: ["name"], fallback: l3("CHAS 社區健康援助計畫診所（MOH）", "CHAS Clinics (MOH)", "CHAS クリニック（MOH）") },
    fields: [{ prop: "licence_type", label: l3("執照類型（原碼）", "Licence type (raw)", "Licence type (raw)"), kind: "code" }, { prop: "block", label: l3("門牌號", "Block", "Block") }, { prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "programme_codes", label: l3("計畫代碼", "Programme codes", "Programme codes"), kind: "code" }],
    legendNotes: [l3("CHAS 社區健康援助計畫診所（MOH）：895 筆；資料期：MOH CHAS Clinics（FMEL_UPD_D 2021-09，1,193 筆）", "CHAS Clinics (MOH): 895 records; data vintage: MOH CHAS Clinics（FMEL_UPD_D 2021-09，1,193 筆）", "CHAS Clinics (MOH): 895 records; data vintage: MOH CHAS Clinics（FMEL_UPD_D 2021-09，1,193 筆）"), l3("來源停在 2021 年版，名冊較舊", "The source stops at the 2021 edition, so the register is dated", "The source stops at the 2021 edition, so the register is dated")],
    popupNotes: [], sourceOrg: "Contains information from CHAS Clinics © Ministry of Health, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_548c33ea2d99e29ec63a7cc9edcccedc/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("CHAS 社區健康援助計畫診所（MOH）", "CHAS Clinics (MOH)", "CHAS クリニック（MOH）"),
  },
  {
    key: "sgPharmaciesHsa", file: "sg_pharmacies_hsa.pmtiles", sourceId: "sg-pharmacies-hsa", srcMinzoom: 4, srcMaxzoom: 14, color: TEAL, count: 165,
    parts: [
      point("sg-pharmacies-hsa-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", TEAL, "零售藥局（HSA）", "Retail Pharmacies (HSA)", "Retail Pharmacies (HSA)")],
    title: { props: ["name"], fallback: l3("零售藥局（HSA）", "Retail Pharmacies (HSA)", "薬局（HSA）") },
    fields: [{ prop: "building", label: l3("建築名稱", "Building", "Building") }, { prop: "block", label: l3("門牌號", "Block", "Block") }, { prop: "road", label: l3("道路", "Road", "Road") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }],
    legendNotes: [l3("零售藥局（HSA）：165 筆；資料期：HSA Retail pharmacy locations（FMEL_UPD_D 2026-12）", "Retail Pharmacies (HSA): 165 records; data vintage: HSA Retail pharmacy locations（FMEL_UPD_D 2026-12）", "Retail Pharmacies (HSA): 165 records; data vintage: HSA Retail pharmacy locations（FMEL_UPD_D 2026-12）")],
    popupNotes: [], sourceOrg: "Contains information from Retail pharmacy locations © Health Sciences Authority, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_bb92615f43de22933e4479558b1f6c36/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("零售藥局（HSA）", "Retail Pharmacies (HSA)", "薬局（HSA）"),
  },
  {
    key: "sgWaterbodiesMp2025", file: "sg_waterbodies_mp2025.pmtiles", sourceId: "sg-waterbodies-mp2025", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 1020,
    parts: [
      fill("sg-waterbodies-mp2025-fill", "main", 4, constGetter("all"), { fillOpacity: 0.4 }),
    ],
    cats: [idc("all", BLUE, "水體（MP2025）", "Waterbodies (MP2025)", "Waterbodies (MP2025)")],
    title: { props: ["name"], fallback: l3("水體", "Waterbody", "水域") },
    fields: [],
    legendNotes: [l3("水體（MP2025）：1,020 筆；資料期：URA MP2025 SDCP Waterbody layer（FMEL_UPD_D 2026-06）", "Waterbodies (MP2025): 1,020 records; data vintage: URA MP2025 SDCP Waterbody layer（FMEL_UPD_D 2026-06）", "Waterbodies (MP2025): 1,020 records; data vintage: URA MP2025 SDCP Waterbody layer（FMEL_UPD_D 2026-06）")],
    popupNotes: [], sourceOrg: "Contains information from Master Plan 2025 SDCP Waterbody layer © Urban Redevelopment Authority, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_7e2ac2f82f751cea2402c1e3e775f702/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("水體（MP2025）", "Waterbodies (MP2025)", "水域（MP2025）"),
  },
  {
    key: "sgAbcWatersSites", file: "sg_abc_waters_sites.pmtiles", sourceId: "sg-abc-waters-sites", srcMinzoom: 4, srcMaxzoom: 14, color: CYAN, count: 38,
    parts: [
      fill("sg-abc-waters-sites-fill", "main", 4, constGetter("all"), { fillOpacity: 0.4 }),
    ],
    cats: [idc("all", CYAN, "ABC 水域設計計畫地點（PUB）", "ABC Waters Design Sites (PUB)", "ABC Waters Design Sites (PUB)")],
    title: { props: ["Name"], fallback: l3("ABC 水域設計計畫地點（PUB）", "ABC Waters Design Sites (PUB)", "ABC ウォーターズ設計地点（PUB）") },
    fields: [{ prop: "INC_CRC", label: l3("狀態（原碼）", "Status (raw)", "Status (raw)"), kind: "code" }],
    legendNotes: [l3("ABC 水域設計計畫地點（PUB）：38 筆；資料期：PUB ABC Waters Sites（FMEL_UPD_D 2019-07）", "ABC Waters Design Sites (PUB): 38 records; data vintage: PUB ABC Waters Sites（FMEL_UPD_D 2019-07）", "ABC Waters Design Sites (PUB): 38 records; data vintage: PUB ABC Waters Sites（FMEL_UPD_D 2019-07）")],
    popupNotes: [], sourceOrg: "Contains information from PUB ABC Waters Sites © PUB, Singapore's National Water Agency, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_b76264072198a51af7f7a8b8e1005591/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("ABC 水域設計計畫地點（PUB）", "ABC Waters Design Sites (PUB)", "ABC ウォーターズ設計地点（PUB）"),
  },
  {
    key: "sgAbcWatersCompleted", file: "sg_abc_waters_completed.pmtiles", sourceId: "sg-abc-waters-completed", srcMinzoom: 4, srcMaxzoom: 14, color: TEAL, count: 75,
    parts: [
      fill("sg-abc-waters-completed-fill", "main", 4, constGetter("all"), { fillOpacity: 0.4 }),
    ],
    cats: [idc("all", TEAL, "已完工 ABC Waters 專案範圍（PUB）", "Completed ABC Waters Projects (PUB)", "Completed ABC Waters Projects (PUB)")],
    title: { props: ["project"], fallback: l3("已完工 ABC Waters 專案範圍（PUB）", "Completed ABC Waters Projects (PUB)", "ABC ウォーターズ完工区域（PUB）") },
    fields: [{ prop: "project", label: l3("專案", "Project", "Project") }],
    legendNotes: [l3("已完工 ABC Waters 專案範圍（PUB）：75 筆；資料期：PUB ABC Waters Completed（2026-12，75 筆）", "Completed ABC Waters Projects (PUB): 75 records; data vintage: PUB ABC Waters Completed（2026-12，75 筆）", "Completed ABC Waters Projects (PUB): 75 records; data vintage: PUB ABC Waters Completed（2026-12，75 筆）")],
    popupNotes: [], sourceOrg: "Contains information from ABC Waters Completed © PUB, Singapore's National Water Agency, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_b5f239cc954bb7920245a7b8ad95dde8/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("已完工 ABC Waters 專案範圍（PUB）", "Completed ABC Waters Projects (PUB)", "ABC ウォーターズ完工区域（PUB）"),
  },
  {
    key: "sgWaterLevelSensors", file: "sg_water_level_sensors.pmtiles", sourceId: "sg-water-level-sensors", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 326,
    parts: [
      point("sg-water-level-sensors-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", BLUE, "排水道水位感測器（PUB）", "Drain Water-level Sensors (PUB)", "Drain Water-level Sensors (PUB)")],
    title: { props: ["station_name"], fallback: l3("排水道水位感測器（PUB）", "Drain Water-level Sensors (PUB)", "排水路水位センサー（PUB）") },
    fields: [{ prop: "station_id", label: l3("測站編號", "Station ID", "Station ID"), kind: "code" }, { prop: "pa_name", label: l3("規劃區（Planning Area）", "Planning Area", "Planning Area") }, { prop: "rg_name", label: l3("區域（Region）", "Region", "Region") }],
    legendNotes: [l3("排水道水位感測器（PUB）：326 筆；資料期：PUB Water Level Sensors（XLSX，328 站，data.gov.sg）", "Drain Water-level Sensors (PUB): 326 records; data vintage: PUB Water Level Sensors（XLSX，328 站，data.gov.sg）", "Drain Water-level Sensors (PUB): 326 records; data vintage: PUB Water Level Sensors（XLSX，328 站，data.gov.sg）"), l3("只含靜態位置，不含即時水位", "Static locations only; no live water level", "Static locations only; no live water level")],
    popupNotes: [], sourceOrg: "Contains information from PUB Water Level Sensors © PUB, Singapore's National Water Agency, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_31333fa5cf0834f012d840365b336610/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("排水道水位感測器（PUB）", "Drain Water-level Sensors (PUB)", "排水路水位センサー（PUB）"),
  },
  {
    key: "sgEarthquakesUsgs", file: "sg_earthquakes_usgs.pmtiles", sourceId: "sg-earthquakes-usgs", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 1856,
    parts: [
      point("sg-earthquakes-usgs-circle", "main", 4, bandGetter("magnitude", [4.5, 5, 6], ["m4", "m45", "m5", "m6"]), { largeOnTop: { fillOpacity: 0.5 }, size: EQ_SIZE }),
    ],
    cats: [idc("m4", CYAN, "規模 4.0–4.4", "M4.0–4.4", "M4.0–4.4"), idc("m45", AMBER, "規模 4.5–4.9", "M4.5–4.9", "M4.5–4.9", { radius: 4 }), idc("m5", ORANGE, "規模 5.0–5.9", "M5.0–5.9", "M5.0–5.9", { radius: 6 }), idc("m6", MAGENTA, "規模 ≥6.0", "M≥6.0", "M≥6.0", { radius: 8 })], sizeLegend: [EQ_SIZE],
    title: { props: ["place"], fallback: l3("地震", "Earthquake", "地震") },
    fields: [{ prop: "magnitude", label: l3("規模", "Magnitude", "Magnitude"), kind: "num", digits: 1 }, { prop: "mag_type", label: l3("規模類型", "Magnitude type", "Magnitude type") }, { prop: "depth_km", label: l3("深度", "Depth", "Depth"), kind: "num", unit: "km" }, { prop: "place", label: l3("位置描述", "Place", "Place") }, { prop: "time", label: l3("發生時間", "Time", "Time") }],
    legendNotes: [l3("周邊地震目錄（USGS）：1,856 筆；資料期：USGS FDSN 查詢（2020-01-01 起、M≥4、半徑 1,000 km、抓取當日）", "Nearby Earthquakes (USGS): 1,856 records; data vintage: USGS FDSN 查詢（2020-01-01 起、M≥4、半徑 1,000 km、抓取當日）", "Nearby Earthquakes (USGS): 1,856 records; data vintage: USGS FDSN 查詢（2020-01-01 起、M≥4、半徑 1,000 km、抓取當日）"), l3("新加坡周邊 1,000 km、規模 4 以上；新加坡本身幾乎無本地地震", "Within 1,000 km of Singapore, magnitude 4 or above; Singapore itself has almost no local earthquakes", "Within 1,000 km of Singapore, magnitude 4 or above; Singapore itself has almost no local earthquakes")],
    popupNotes: [], sourceOrg: "U.S. Geological Survey（earthquake.usgs.gov，公有領域）", sourceUrl: "https://earthquake.usgs.gov/fdsnws/event/1/query",
    license: PD_USGS, fetchedAt: SG_FETCHED_AT, loading: loading("周邊地震目錄（USGS）", "Nearby Earthquakes (USGS)", "周辺の地震（USGS）"),
  },
  {
    key: "sgEmissionsClimateTrace", file: "sg_emissions_climate_trace.pmtiles", sourceId: "sg-emissions-climate-trace", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 32,
    parts: [
      point("sg-emissions-climate-trace-circle", "main", 4, raw("sector")),
    ],
    cats: [idc("power", ORANGE, "電力", "Power", "Power", { radius: 6 }), idc("manufacturing", MAGENTA, "製造", "Manufacturing", "Manufacturing"), idc("transportation", CYAN, "運輸（港、機場）", "Transportation (ports, airports)", "Transportation (ports, airports)")],
    title: { props: ["name"], fallback: l3("排放設施", "Emitting facility", "排出施設") },
    fields: [{ prop: "sector", label: l3("部門", "Sector", "Sector") }, { prop: "subsector", label: l3("子部門", "Subsector", "Subsector") }, { prop: "asset_type", label: l3("設施類型", "Asset type", "Asset type") }, { prop: "capacity", label: l3("容量", "Capacity", "Capacity"), kind: "num" }, { prop: "capacity_units", label: l3("容量單位", "Capacity unit", "Capacity unit") }],
    legendNotes: [l3("設施溫室氣體與空污排放（Climate TRACE）：32 筆；資料期：Climate TRACE 新加坡 source 層（HDX 2026-12-01 更新；年份 2024–2026）", "Facility Emissions (Climate TRACE): 32 records; data vintage: Climate TRACE 新加坡 source 層（HDX 2026-12-01 更新；年份 2024–2026）", "Facility Emissions (Climate TRACE): 32 records; data vintage: Climate TRACE 新加坡 source 層（HDX 2026-12-01 更新；年份 2024–2026）")],
    popupNotes: [], sourceOrg: "Climate TRACE（climatetrace.org，經 Humanitarian Data Exchange，CC BY 4.0）", sourceUrl: "https://data.humdata.org/dataset/sgp-climate-trace",
    license: CCBY4, fetchedAt: SG_FETCHED_AT, loading: loading("設施溫室氣體與空污排放（Climate TRACE）", "Facility Emissions (Climate TRACE)", "施設別排出量（Climate TRACE）"),
  },
  {
    key: "sgEwasteRecycling", file: "sg_ewaste_recycling.pmtiles", sourceId: "sg-ewaste-recycling", srcMinzoom: 4, srcMaxzoom: 14, color: VIOLET, count: 714,
    parts: [
      point("sg-ewaste-recycling-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", VIOLET, "電子廢棄物回收點（NEA）", "E-waste Recycling Points (NEA)", "E-waste Recycling Points (NEA)")],
    title: { props: ["name"], fallback: l3("電子廢棄物回收點", "E-waste recycling point", "電子廃棄物回収") },
    fields: [{ prop: "building", label: l3("建築名稱", "Building", "Building") }, { prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "description", label: l3("說明（原文）", "Description (original)", "Description (original)") }],
    legendNotes: [l3("電子廢棄物回收點（NEA）：714 筆；資料期：NEA E-waste Recycling（2022-06，718 筆）", "E-waste Recycling Points (NEA): 714 records; data vintage: NEA E-waste Recycling（2022-06，718 筆）", "E-waste Recycling Points (NEA): 714 records; data vintage: NEA E-waste Recycling（2022-06，718 筆）")],
    popupNotes: [], sourceOrg: "Contains information from E-waste Recycling © National Environment Agency, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_db40d004afeb5a7f0f555fdcc34934cc/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("電子廢棄物回收點（NEA）", "E-waste Recycling Points (NEA)", "電子廃棄物回収（NEA）"),
  },
  {
    key: "sgHazardousWasteCollectors", file: "sg_hazardous_waste_collectors.pmtiles", sourceId: "sg-hazardous-waste-collectors", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 76,
    parts: [
      point("sg-hazardous-waste-collectors-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", ORANGE, "有毒工業廢棄物收集商（NEA）", "Toxic Industrial Waste Collectors (NEA)", "Toxic Industrial Waste Collectors (NEA)")],
    title: { props: ["name"], fallback: l3("有毒工業廢棄物收集商（NEA）", "Toxic Industrial Waste Collectors (NEA)", "有害産業廃棄物回収業者（NEA）") },
    fields: [{ prop: "block", label: l3("門牌號", "Block", "Block") }, { prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "description", label: l3("說明（原文）", "Description (original)", "Description (original)") }],
    legendNotes: [l3("有毒工業廢棄物收集商（NEA）：76 筆；資料期：NEA 有毒工業廢棄物收集商（FMEL_UPD_D 2021-10，77 筆）", "Toxic Industrial Waste Collectors (NEA): 76 records; data vintage: NEA 有毒工業廢棄物收集商（FMEL_UPD_D 2021-10，77 筆）", "Toxic Industrial Waste Collectors (NEA): 76 records; data vintage: NEA 有毒工業廢棄物收集商（FMEL_UPD_D 2021-10，77 筆）")],
    popupNotes: [], sourceOrg: "Contains information from Toxic Industrial Waste Collectors © National Environment Agency, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_b494a1190d9968608705f4fdd66a7fbf/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("有毒工業廢棄物收集商（NEA）", "Toxic Industrial Waste Collectors (NEA)", "有害産業廃棄物回収業者（NEA）"),
  },
  {
    key: "sgLightbulbRecycling", file: "sg_lightbulb_recycling.pmtiles", sourceId: "sg-lightbulb-recycling", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 2,
    parts: [
      point("sg-lightbulb-recycling-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", AMBER, "燈泡與燈管回收點", "Lightbulb & Lamp Recycling Points", "Lightbulb & Lamp Recycling Points")],
    title: { props: ["name"], fallback: l3("燈泡與燈管回收點", "Lightbulb & Lamp Recycling Points", "電球・蛍光灯回収") },
    fields: [{ prop: "building", label: l3("建築名稱", "Building", "Building") }, { prop: "block", label: l3("門牌號", "Block", "Block") }, { prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "description", label: l3("說明（原文）", "Description (original)", "Description (original)") }],
    legendNotes: [l3("燈泡與燈管回收點：2 筆；資料期：NEA Lighting Waste Collection Points（2024-06，2 筆）", "Lightbulb & Lamp Recycling Points: 2 records; data vintage: NEA Lighting Waste Collection Points（2024-06，2 筆）", "Lightbulb & Lamp Recycling Points: 2 records; data vintage: NEA Lighting Waste Collection Points（2024-06，2 筆）")],
    popupNotes: [], sourceOrg: "Contains information from Lighting Waste Collection Points © National Environment Agency, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_6226f69998ed0cb62151af37706508cd/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("燈泡與燈管回收點", "Lightbulb & Lamp Recycling Points", "電球・蛍光灯回収"),
  },
  {
    key: "sgRecyclingBins", file: "sg_recycling_bins.pmtiles", sourceId: "sg-recycling-bins", srcMinzoom: 4, srcMaxzoom: 14, color: GREEN, count: 12292, heat: { intensity: 0.5 },
    parts: [
      point("sg-recycling-bins-circle", "main", 4, constGetter("all"), { small: true }),
    ],
    cats: [idc("all", GREEN, "資源回收箱（NEA）", "Recycling Bins (NEA)", "Recycling Bins (NEA)")],
    title: { props: ["name"], fallback: l3("資源回收箱", "Recycling bin", "リサイクルボックス") },
    fields: [{ prop: "block", label: l3("門牌號", "Block", "Block") }, { prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }],
    legendNotes: [l3("資源回收箱（NEA）：12,292 筆；資料期：NEA Recycling Bins（FMEL_UPD_D 2017-06，12,578 筆）", "Recycling Bins (NEA): 12,292 records; data vintage: NEA Recycling Bins（FMEL_UPD_D 2017-06，12,578 筆）", "Recycling Bins (NEA): 12,292 records; data vintage: NEA Recycling Bins（FMEL_UPD_D 2017-06，12,578 筆）"), l3("1.2 萬點，低縮放以熱區呈現，放大後顯示個別回收箱", "12,000 points: shown as a heat zone when zoomed out and as individual bins when zoomed in", "12,000 points: shown as a heat zone when zoomed out and as individual bins when zoomed in")],
    popupNotes: [], sourceOrg: "Contains information from Recycling Bins © National Environment Agency, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_4dde14826642f49eefff48b7832b90db/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("資源回收箱（NEA）", "Recycling Bins (NEA)", "リサイクルボックス（NEA）"),
  },
  {
    key: "sgWasteDisposalSites", file: "sg_waste_disposal_sites.pmtiles", sourceId: "sg-waste-disposal-sites", srcMinzoom: 4, srcMaxzoom: 14, color: MAGENTA, count: 7,
    parts: [
      point("sg-waste-disposal-sites-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", MAGENTA, "廢棄物處置場（NEA）", "Waste Disposal Sites (NEA)", "Waste Disposal Sites (NEA)")],
    title: { props: ["name"], fallback: l3("廢棄物處置場（NEA）", "Waste Disposal Sites (NEA)", "廃棄物処分場（NEA）") },
    fields: [{ prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "description", label: l3("說明（原文）", "Description (original)", "Description (original)") }],
    legendNotes: [l3("廢棄物處置場（NEA）：7 筆；資料期：NEA Waste Disposal Site（2018-02，7 筆）", "Waste Disposal Sites (NEA): 7 records; data vintage: NEA Waste Disposal Site（2018-02，7 筆）", "Waste Disposal Sites (NEA): 7 records; data vintage: NEA Waste Disposal Site（2018-02，7 筆）")],
    popupNotes: [], sourceOrg: "Contains information from Waste Disposal Site © National Environment Agency, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_4b6f69760d43000af97708ca7367c334/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("廢棄物處置場（NEA）", "Waste Disposal Sites (NEA)", "廃棄物処分場（NEA）"),
  },
  {
    key: "sgAfterDeathFacilities", file: "sg_after_death_facilities.pmtiles", sourceId: "sg-after-death-facilities", srcMinzoom: 4, srcMaxzoom: 14, color: VIOLET, count: 17,
    parts: [
      point("sg-after-death-facilities-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", VIOLET, "身後設施（NEA）", "After-death Facilities (NEA)", "After-death Facilities (NEA)")],
    title: { props: ["name"], fallback: l3("身後設施（NEA）", "After-death Facilities (NEA)", "葬祭関連施設（NEA）") },
    fields: [{ prop: "street", label: l3("街道", "Street", "Street") }, { prop: "description", label: l3("說明（原文）", "Description (original)", "Description (original)") }],
    legendNotes: [l3("身後設施（NEA）：17 筆；資料期：NEA After Death Facilities（2026-12，17 筆）", "After-death Facilities (NEA): 17 records; data vintage: NEA After Death Facilities（2026-12，17 筆）", "After-death Facilities (NEA): 17 records; data vintage: NEA After Death Facilities（2026-12，17 筆）")],
    popupNotes: [], sourceOrg: "Contains information from After Death Facilities © National Environment Agency, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_8057b4f4c7eca22c3c51c4ac05440f21/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("身後設施（NEA）", "After-death Facilities (NEA)", "葬祭関連施設（NEA）"),
  },
  {
    key: "sgAshScatteringGardens", file: "sg_ash_scattering_gardens.pmtiles", sourceId: "sg-ash-scattering-gardens", srcMinzoom: 4, srcMaxzoom: 14, color: TEAL, count: 2,
    parts: [
      point("sg-ash-scattering-gardens-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", TEAL, "內陸骨灰撒放園（NEA）", "Ash-scattering Gardens (NEA)", "Ash-scattering Gardens (NEA)")],
    title: { props: ["name"], fallback: l3("內陸骨灰撒放園（NEA）", "Ash-scattering Gardens (NEA)", "散骨園（NEA）") },
    fields: [{ prop: "street", label: l3("街道", "Street", "Street") }, { prop: "description", label: l3("說明（原文）", "Description (original)", "Description (original)") }],
    legendNotes: [l3("內陸骨灰撒放園（NEA）：2 筆；資料期：NEA Inland Ash Scattering Gardens（2026-12，2 筆）", "Ash-scattering Gardens (NEA): 2 records; data vintage: NEA Inland Ash Scattering Gardens（2026-12，2 筆）", "Ash-scattering Gardens (NEA): 2 records; data vintage: NEA Inland Ash Scattering Gardens（2026-12，2 筆）")],
    popupNotes: [], sourceOrg: "Contains information from Inland Ash Scattering Gardens © National Environment Agency, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_8dc64019ee16bda33f7758bc4e9d2223/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("內陸骨灰撒放園（NEA）", "Ash-scattering Gardens (NEA)", "散骨園（NEA）"),
  },
  {
    key: "sgCemeteriesActive", file: "sg_cemeteries_active.pmtiles", sourceId: "sg-cemeteries-active", srcMinzoom: 4, srcMaxzoom: 14, color: GREY, count: 8,
    parts: [
      point("sg-cemeteries-active-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", GREY, "營運中墓園（NEA，點）", "Active Cemeteries (NEA, points)", "Active Cemeteries (NEA, points)")],
    title: { props: ["name"], fallback: l3("營運中墓園（NEA，點）", "Active Cemeteries (NEA, points)", "稼働中墓地（NEA）") },
    fields: [{ prop: "street", label: l3("街道", "Street", "Street") }, { prop: "description", label: l3("說明（原文）", "Description (original)", "Description (original)") }],
    legendNotes: [l3("營運中墓園（NEA，點）：8 筆；資料期：NEA Active Cemeteries（FMEL_UPD_D 2020-04）", "Active Cemeteries (NEA, points): 8 records; data vintage: NEA Active Cemeteries（FMEL_UPD_D 2020-04）", "Active Cemeteries (NEA, points): 8 records; data vintage: NEA Active Cemeteries（FMEL_UPD_D 2020-04）")],
    popupNotes: [], sourceOrg: "Contains information from Active Cemeteries © National Environment Agency, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_4a9b83ee745c10c3aa5829fb80e09d9c/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("營運中墓園（NEA，點）", "Active Cemeteries (NEA, points)", "稼働中墓地（NEA）"),
  },
  {
    key: "sgCrematoria", file: "sg_crematoria.pmtiles", sourceId: "sg-crematoria", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 5,
    parts: [
      point("sg-crematoria-circle", "main", 4, raw("type")),
    ],
    cats: [cat("gov", ["Government-Managed Crematorium"], ORANGE, "政府管理", "Government-managed", "Government-managed"), cat("private", ["Private crematorium"], VIOLET, "私人經營", "Private", "Private")],
    title: { props: ["name"], fallback: l3("火葬場（NEA）", "Crematoria (NEA)", "火葬場（NEA）") },
    fields: [{ prop: "type", label: l3("類型（原文）", "Type (original)", "Type (original)") }, { prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }],
    legendNotes: [l3("火葬場（NEA）：5 筆；資料期：NEA Crematoria（FMEL_UPD_D 2025-10，5 處）", "Crematoria (NEA): 5 records; data vintage: NEA Crematoria（FMEL_UPD_D 2025-10，5 處）", "Crematoria (NEA): 5 records; data vintage: NEA Crematoria（FMEL_UPD_D 2025-10，5 處）")],
    popupNotes: [], sourceOrg: "Contains information from Crematoria © National Environment Agency, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_7c7c57950ceda95e8efa6cec46029b5d/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("火葬場（NEA）", "Crematoria (NEA)", "火葬場（NEA）"),
  },
  {
    key: "sgGymsHpb", file: "sg_gyms_hpb.pmtiles", sourceId: "sg-gyms-hpb", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 149,
    parts: [
      point("sg-gyms-hpb-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", ORANGE, "公共健身房（HPB Gyms@SG）", "Public Gyms (HPB)", "Public Gyms (HPB)")],
    title: { props: ["name"], fallback: l3("公共健身房（HPB Gyms@SG）", "Public Gyms (HPB)", "公共ジム（HPB）") },
    fields: [{ prop: "building", label: l3("建築名稱", "Building", "Building") }, { prop: "block", label: l3("門牌號", "Block", "Block") }, { prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "operating_hours", label: l3("營業時間", "Operating hours", "Operating hours") }],
    legendNotes: [l3("公共健身房（HPB Gyms@SG）：149 筆；資料期：Gyms@SG（2024-06，159 筆）", "Public Gyms (HPB): 149 records; data vintage: Gyms@SG（2024-06，159 筆）", "Public Gyms (HPB): 149 records; data vintage: Gyms@SG（2024-06，159 筆）")],
    popupNotes: [], sourceOrg: "Contains information from Gyms@SG © Health Promotion Board／Sport Singapore, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_b3ae090692ecf632116c9885cfbd3424/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("公共健身房（HPB Gyms@SG）", "Public Gyms (HPB)", "公共ジム（HPB）"),
  },
  {
    key: "sgSportFacilities", file: "sg_sport_facilities.pmtiles", sourceId: "sg-sport-facilities", srcMinzoom: 4, srcMaxzoom: 14, color: GREEN, count: 4785,
    parts: [
      point("sg-sport-facilities-circle", "main", 4, constGetter("all"), { small: true }),
    ],
    cats: [idc("all", GREEN, "運動設施（2024 全國普查）", "Sport Facilities (2024 Census)", "Sport Facilities (2024 Census)")],
    title: { props: ["venue_name"], fallback: l3("運動設施", "Sport facility", "スポーツ施設") },
    fields: [{ prop: "facility", label: l3("設施（原文）", "Facility (original)", "Facility (original)") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }, { prop: "pa_name", label: l3("規劃區（Planning Area）", "Planning Area", "Planning Area") }, { prop: "rg_name", label: l3("區域（Region）", "Region", "Region") }],
    legendNotes: [l3("運動設施（2024 全國普查）：4,785 筆；資料期：Sport Singapore 2024 全國運動設施普查（CSV 16,595 筆）", "Sport Facilities (2024 Census): 4,785 records; data vintage: Sport Singapore 2024 全國運動設施普查（CSV 16,595 筆）", "Sport Facilities (2024 Census): 4,785 records; data vintage: Sport Singapore 2024 全國運動設施普查（CSV 16,595 筆）")],
    popupNotes: [], sourceOrg: "Contains information from Sport Facilities（2024 National Sport Facilities Master Plan survey） © Sport Singapore, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_2cfb0867cdeb2b7303068995699dc33b/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("運動設施（2024 全國普查）", "Sport Facilities (2024 Census)", "スポーツ施設（2024）"),
  },
  {
    key: "sgSportsgCentres", file: "sg_sportsg_centres.pmtiles", sourceId: "sg-sportsg-centres", srcMinzoom: 4, srcMaxzoom: 14, color: CYAN, count: 45,
    parts: [
      point("sg-sportsg-centres-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", CYAN, "SportSG 運動中心", "SportSG Centres", "SportSG Centres")],
    title: { props: ["name"], fallback: l3("SportSG 運動中心", "SportSG Centres", "SportSG センター") },
    fields: [{ prop: "block", label: l3("門牌號", "Block", "Block") }, { prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }],
    legendNotes: [l3("SportSG 運動中心：45 筆；資料期：SportSG Sport Facilities（2025-07，45 筆）", "SportSG Centres: 45 records; data vintage: SportSG Sport Facilities（2025-07，45 筆）", "SportSG Centres: 45 records; data vintage: SportSG Sport Facilities（2025-07，45 筆）")],
    popupNotes: [], sourceOrg: "Contains information from SportSG Sport Facilities © Sport Singapore, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_9b87bab59d036a60fad2a91530e10773/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("SportSG 運動中心", "SportSG Centres", "SportSG センター"),
  },
  {
    key: "sgWaterActivityCentres", file: "sg_water_activity_centres.pmtiles", sourceId: "sg-water-activity-centres", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 32,
    parts: [
      point("sg-water-activity-centres-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", BLUE, "水上運動與游泳設施（SportSG）", "Water Activity & Swimming Facilities (SportSG)", "Water Activity & Swimming Facilities (SportSG)")],
    title: { props: ["name"], fallback: l3("水上運動與游泳設施（SportSG）", "Water Activity & Swimming Facilities (SportSG)", "水上スポーツ・プール（SportSG）") },
    fields: [{ prop: "block", label: l3("門牌號", "Block", "Block") }, { prop: "street", label: l3("街道", "Street", "Street") }, { prop: "postal_code", label: l3("郵遞區號", "Postal code", "Postal code"), kind: "code" }],
    legendNotes: [l3("水上運動與游泳設施（SportSG）：32 筆；資料期：SportSG Water Activities（FMEL_UPD_D 2014-04，32 筆）", "Water Activity & Swimming Facilities (SportSG): 32 records; data vintage: SportSG Water Activities（FMEL_UPD_D 2014-04，32 筆）", "Water Activity & Swimming Facilities (SportSG): 32 records; data vintage: SportSG Water Activities（FMEL_UPD_D 2014-04，32 筆）")],
    popupNotes: [], sourceOrg: "Contains information from Water Activities © Sport Singapore, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_3db7e1a18c685a2a61ced5a0deb83dae/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("水上運動與游泳設施（SportSG）", "Water Activity & Swimming Facilities (SportSG)", "水上スポーツ・プール（SportSG）"),
  },
  {
    key: "sgAirports", file: "sg_airports.pmtiles", sourceId: "sg-airports", srcMinzoom: 4, srcMaxzoom: 14, color: MAGENTA, count: 10,
    parts: [
      point("sg-airports-circle", "main", 4, raw("type")),
    ],
    cats: [cat("large", ["large_airport"], MAGENTA, "大型機場", "Large airport", "Large airport", { radius: 7 }), cat("medium", ["medium_airport"], AMBER, "中型機場（軍用為主）", "Medium airport (mostly military)", "Medium airport (mostly military)", { radius: 5 }), cat("small", ["small_airport"], CYAN, "小型機場", "Small airport", "Small airport"), cat("heli", ["heliport"], VIOLET, "直升機場", "Heliport", "Heliport")],
    title: { props: ["name"], fallback: l3("機場與直升機場（OurAirports）", "Airports & Heliports (OurAirports)", "空港・ヘリポート（OurAirports）") },
    fields: [{ prop: "icao", label: l3("ICAO", "ICAO", "ICAO"), kind: "code" }, { prop: "iata", label: l3("IATA", "IATA", "IATA"), kind: "code" }, { prop: "scheduled_service", label: l3("定期航班", "Scheduled service", "Scheduled service") }, { prop: "elevation_ft", label: l3("標高", "Elevation", "Elevation"), kind: "num", unit: "ft" }],
    legendNotes: [l3("機場與直升機場（OurAirports）：10 筆；資料期：OurAirports airports.csv（下載當日）；檔內 6 筆含小型機場", "Airports & Heliports (OurAirports): 10 records; data vintage: OurAirports airports.csv（下載當日）；檔內 6 筆含小型機場", "Airports & Heliports (OurAirports): 10 records; data vintage: OurAirports airports.csv（下載當日）；檔內 6 筆含小型機場")],
    popupNotes: [], sourceOrg: "OurAirports（davidmegginson/ourairports-data，公開領域）", sourceUrl: "https://ourairports.com/countries/SG/",
    license: PD_OURAIRPORTS, fetchedAt: SG_FETCHED_AT, loading: loading("機場與直升機場（OurAirports）", "Airports & Heliports (OurAirports)", "空港・ヘリポート（OurAirports）"),
  },
  {
    key: "sgBusStopsLta", file: "sg_bus_stops_lta.pmtiles", sourceId: "sg-bus-stops-lta", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 5204,
    parts: [
      point("sg-bus-stops-lta-circle", "main", 4, constGetter("all"), { small: true }),
    ],
    cats: [idc("all", AMBER, "公車站（LTA）", "Bus Stops (LTA)", "Bus Stops (LTA)")],
    title: { props: ["bus_stop_num"], fallback: l3("公車站（LTA）", "Bus Stops (LTA)", "バス停（LTA）") },
    fields: [{ prop: "bus_stop_num", label: l3("站碼", "Stop code", "Stop code"), kind: "code" }, { prop: "roof_num", label: l3("站牌編號", "Shelter ID", "Shelter ID"), kind: "code" }, { prop: "pa_name", label: l3("規劃區（Planning Area）", "Planning Area", "Planning Area") }, { prop: "rg_name", label: l3("區域（Region）", "Region", "Region") }],
    legendNotes: [l3("公車站（LTA）：5,204 筆；資料期：LTA Bus Stop（2026-08，5,205 筆）", "Bus Stops (LTA): 5,204 records; data vintage: LTA Bus Stop（2026-08，5,205 筆）", "Bus Stops (LTA): 5,204 records; data vintage: LTA Bus Stop（2026-08，5,205 筆）")],
    popupNotes: [], sourceOrg: "Contains information from LTA Bus Stop © Land Transport Authority, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_3f172c6feb3f4f92a2f47d93eed2908a/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("公車站（LTA）", "Bus Stops (LTA)", "バス停（LTA）"),
  },
  {
    key: "sgMrtExits", file: "sg_mrt_exits.pmtiles", sourceId: "sg-mrt-exits", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 624,
    parts: [
      point("sg-mrt-exits-circle", "main", 4, raw("system")),
    ],
    cats: [cat("mrt", ["MRT"], ORANGE, "MRT 出入口", "MRT exit", "MRT exit"), cat("lrt", ["LRT"], CYAN, "LRT 出入口", "LRT exit", "LRT exit")],
    title: { props: ["station_name"], fallback: l3("捷運與輕軌出入口（LTA）", "MRT & LRT Station Exits (LTA)", "MRT・LRT 出入口（LTA）") },
    fields: [{ prop: "station_name", label: l3("車站", "Station", "Station") }, { prop: "exit_code", label: l3("出口編號", "Exit code", "Exit code"), kind: "code" }, { prop: "system", label: l3("系統", "System", "System") }],
    legendNotes: [l3("捷運與輕軌出入口（LTA）：624 筆；資料期：LTA MRT Station Exit，data.gov.sg lastUpdatedAt 2026-10-18（FMEL_UPD_D 2025-12）", "MRT & LRT Station Exits (LTA): 624 records; data vintage: LTA MRT Station Exit，data.gov.sg lastUpdatedAt 2026-10-18（FMEL_UPD_D 2025-12）", "MRT & LRT Station Exits (LTA): 624 records; data vintage: LTA MRT Station Exit，data.gov.sg lastUpdatedAt 2026-10-18（FMEL_UPD_D 2025-12）")],
    popupNotes: [], sourceOrg: "Contains information from LTA MRT Station Exit © Land Transport Authority, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_b39d3a0871985372d7e1637193335da5/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("捷運與輕軌出入口（LTA）", "MRT & LRT Station Exits (LTA)", "MRT・LRT 出入口（LTA）"),
  },
  {
    key: "sgRailLines", file: "sg_rail_lines.pmtiles", sourceId: "sg-rail-lines", srcMinzoom: 4, srcMaxzoom: 14, color: VIOLET, count: 1361,
    parts: [
      line("sg-rail-lines-line", "main", 4, raw("rail_type"), { lineWidth: { MRT: [1.2, 2.6], LRT: [1, 2.2], RAILWAY: [1, 2.2] } }),
    ],
    cats: [cat("mrt", ["MRT"], ORANGE, "MRT", "MRT", "MRT"), cat("lrt", ["LRT"], CYAN, "LRT", "LRT", "LRT"), cat("rail", ["RAILWAY"], GREY, "國鐵（馬來亞鐵路）", "National railway", "National railway")],
    title: { props: ["rail_type"], fallback: l3("軌道", "Rail line", "鉄道") },
    fields: [{ prop: "rail_type", label: l3("類型", "Type", "Type") }, { prop: "ground_level", label: l3("地上／地下", "Above/underground", "Above/underground") }],
    legendNotes: [l3("軌道路線（MRT／LRT，MP2019）：1,361 筆；資料期：URA Master Plan 2019 Rail Line（FMEL_UPD_D 2019-12）", "Rail Lines (MRT/LRT, MP2019): 1,361 records; data vintage: URA Master Plan 2019 Rail Line（FMEL_UPD_D 2019-12）", "Rail Lines (MRT/LRT, MP2019): 1,361 records; data vintage: URA Master Plan 2019 Rail Line（FMEL_UPD_D 2019-12）"), l3("來源為 2019 年總體計畫（MP2019）", "The source is Master Plan 2019", "The source is Master Plan 2019")],
    popupNotes: [], sourceOrg: "Contains information from Master Plan 2019 Rail Line layer © Urban Redevelopment Authority, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_222bfc84eb86c7c11994d02f8939da8d/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("軌道路線（MRT／LRT，MP2019）", "Rail Lines (MRT/LRT, MP2019)", "鉄道路線（MRT／LRT、MP2019）"),
  },
  {
    key: "sgRoads", file: "sg_roads.pmtiles", sourceId: "sg-roads", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 254421,
    parts: [
      line("sg-roads-minor-line", "minor", 11, raw("highway"), { lineWidth: { tertiary: [0.5, 1.6], tertiary_link: [0.4, 1.2], residential: [0.3, 1.2], unclassified: [0.3, 1.2], living_street: [0.3, 1], service: [0.2, 0.8], busway: [0.4, 1.2], raceway: [0.4, 1.2] } }),
      line("sg-roads-major-line", "major", 4, raw("highway"), { lineWidth: { motorway: [1.2, 3], motorway_link: [0.8, 1.8], trunk: [1, 2.6], trunk_link: [0.8, 1.6], primary: [0.8, 2.2], primary_link: [0.6, 1.5], secondary: [0.6, 1.8], secondary_link: [0.5, 1.2] } }),
      line("sg-roads-path-line", "path", 13, raw("highway"), { lineWidth: { footway: [0.3, 1], pedestrian: [0.3, 1], steps: [0.3, 1], corridor: [0.3, 1], cycleway: [0.4, 1.2], path: [0.3, 1], track: [0.3, 1], bridleway: [0.3, 1] } }),
    ],
    cats: [cat("motorway", ["motorway", "motorway_link"], ORANGE, "快速道路", "Expressway", "Expressway", { parts: ["sg-roads-major-line"] }), cat("trunk", ["trunk", "trunk_link"], AMBER, "幹線道路", "Trunk road", "Trunk road", { parts: ["sg-roads-major-line"] }), cat("primary", ["primary", "primary_link"], CYAN, "主要道路", "Primary road", "Primary road", { parts: ["sg-roads-major-line"] }), cat("secondary", ["secondary", "secondary_link"], TEAL, "次要道路", "Secondary road", "Secondary road", { parts: ["sg-roads-major-line"] }), cat("tertiary", ["tertiary", "tertiary_link"], VIOLET, "三級道路", "Tertiary road", "Tertiary road", { parts: ["sg-roads-minor-line"] }), cat("local", ["residential", "unclassified", "living_street"], GREY, "社區與其他道路", "Local roads", "Local roads", { parts: ["sg-roads-minor-line"] }), cat("service", ["service", "busway", "raceway"], GREY, "服務道路", "Service roads", "Service roads", { parts: ["sg-roads-minor-line"] }), cat("foot", ["footway", "pedestrian", "steps", "corridor"], GREEN, "步道、階梯", "Footpaths and steps", "Footpaths and steps", { parts: ["sg-roads-path-line"] }), cat("cycle", ["cycleway"], BLUE, "自行車道", "Cycleway", "Cycleway", { parts: ["sg-roads-path-line"] }), cat("trail", ["path", "track", "bridleway"], MAGENTA, "小徑、農路", "Paths and tracks", "Paths and tracks", { parts: ["sg-roads-path-line"] })],
    title: { props: ["name"], fallback: l3("道路", "Road", "道路") },
    fields: [{ prop: "highway", label: l3("道路類型（原文）", "Road type (original)", "Road type (original)") }, { prop: "ref", label: l3("路線編號", "Route", "Route") }, { prop: "maxspeed", label: l3("速限", "Speed limit", "Speed limit") }, { prop: "lanes", label: l3("車道數", "Lanes", "Lanes") }, { prop: "oneway", label: l3("單行", "One-way", "One-way") }],
    legendNotes: [l3("道路網（OSM）：254,421 筆；資料期：OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切", "Road Network (OSM): 254,421 records; data vintage: OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切", "Road Network (OSM): 254,421 records; data vintage: OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切"), l3("25 萬段；主要道路 z4 起、社區道路 z11 起、步道 z13 起顯示，拉遠只看到主要道路", "250,000 segments: main roads show from z4, local roads from z11, footpaths from z13, so only main roads are visible when zoomed out", "250,000 segments: main roads show from z4, local roads from z11, footpaths from z13, so only main roads are visible when zoomed out"), OSM_NOTE],
    popupNotes: [], sourceOrg: "© OpenStreetMap contributors（Geofabrik malaysia-singapore-brunei-261216.osm.pbf，以新加坡 Planning Area 面裁切），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/malaysia-singapore-brunei.html",
    license: ODBL, fetchedAt: SG_FETCHED_AT, loading: loading("道路網（OSM）", "Road Network (OSM)", "道路網（OSM）"),
  },
  {
    key: "sgBridgesOsm", file: "sg_bridges_osm.pmtiles", sourceId: "sg-bridges-osm", srcMinzoom: 4, srcMaxzoom: 14, color: CYAN, count: 5245,
    parts: [
      line("sg-bridges-osm-line", "main", 4, constGetter("all"), { lineWidth: { all: [0.8, 2] } }),
    ],
    cats: [idc("all", CYAN, "橋梁路段（OSM）", "Bridge Segments (OSM)", "Bridge Segments (OSM)")],
    title: { props: ["name"], fallback: l3("橋梁", "Bridge", "橋") },
    fields: [{ prop: "highway", label: l3("道路類型（原文）", "Road type (original)", "Road type (original)") }, { prop: "bridge", label: l3("橋類型", "Bridge type", "Bridge type") }, { prop: "layer", label: l3("層級", "Layer", "Layer"), kind: "num" }],
    legendNotes: [l3("橋梁路段（OSM）：5,245 筆；資料期：OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切", "Bridge Segments (OSM): 5,245 records; data vintage: OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切", "Bridge Segments (OSM): 5,245 records; data vintage: OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切"), OSM_NOTE],
    popupNotes: [], sourceOrg: "© OpenStreetMap contributors（Geofabrik malaysia-singapore-brunei-261216.osm.pbf，以新加坡 Planning Area 面裁切），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/malaysia-singapore-brunei.html",
    license: ODBL, fetchedAt: SG_FETCHED_AT, loading: loading("橋梁路段（OSM）", "Bridge Segments (OSM)", "橋梁区間（OSM）"),
  },
  {
    key: "sgBridgesLta", file: "sg_bridges_lta.pmtiles", sourceId: "sg-bridges-lta", srcMinzoom: 4, srcMaxzoom: 14, color: ORANGE, count: 603,
    parts: [
      fill("sg-bridges-lta-fill", "main", 4, raw("type"), { fillOpacity: 0.8 }),
    ],
    cats: [cat("bridge", ["Vehicular Bridge"], ORANGE, "車行橋", "Vehicular bridge", "Vehicular bridge"), cat("flyover", ["Flyover"], AMBER, "立體交叉（高架）", "Flyover", "Flyover"), cat("tunnel", ["Vehicular Tunnel"], VIOLET, "車行隧道", "Vehicular tunnel", "Vehicular tunnel"), cat("underpass", ["Vehicular Underpass"], CYAN, "車行地下道", "Vehicular underpass", "Vehicular underpass")],
    title: { props: ["name"], fallback: l3("橋梁、地下道", "Bridge or underpass", "橋・地下道") },
    fields: [{ prop: "type", label: l3("類型（原文）", "Type (original)", "Type (original)") }],
    legendNotes: [l3("車行橋、地下道與立體交叉（LTA）：603 筆；資料期：LTA Vehicular Bridge／Underpass／Flyover（FMEL_UPD_D 2024-04）", "Vehicular Bridges, Tunnels & Flyovers (LTA): 603 records; data vintage: LTA Vehicular Bridge／Underpass／Flyover（FMEL_UPD_D 2024-04）", "Vehicular Bridges, Tunnels & Flyovers (LTA): 603 records; data vintage: LTA Vehicular Bridge／Underpass／Flyover（FMEL_UPD_D 2024-04）")],
    popupNotes: [], sourceOrg: "Contains information from LTA Vehicular Bridge/Underpass/Flyover © Land Transport Authority, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_97268dd70d5634bbed12c7845852ec4b/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("車行橋、地下道與立體交叉（LTA）", "Vehicular Bridges, Tunnels & Flyovers (LTA)", "車道橋・トンネル・高架（LTA）"),
  },
  {
    key: "sgCyclingPathsLta", file: "sg_cycling_paths_lta.pmtiles", sourceId: "sg-cycling-paths-lta", srcMinzoom: 4, srcMaxzoom: 14, color: GREEN, count: 8504,
    parts: [
      line("sg-cycling-paths-lta-line", "main", 4, constGetter("all"), { lineWidth: { all: [0.6, 1.8] } }),
    ],
    cats: [idc("all", GREEN, "自行車道網（LTA）", "Cycling Path Network (LTA)", "Cycling Path Network (LTA)")],
    title: { props: ["name"], fallback: l3("自行車道", "Cycling path", "自転車道") },
    fields: [{ prop: "town", label: l3("鎮", "Town", "Town") }, { prop: "maintained_by", label: l3("維管單位", "Maintained by", "Maintained by") }],
    legendNotes: [l3("自行車道網（LTA）：8,504 筆；資料期：LTA Cycling Path Network（2026-07，8,523 段）", "Cycling Path Network (LTA): 8,504 records; data vintage: LTA Cycling Path Network（2026-07，8,523 段）", "Cycling Path Network (LTA): 8,504 records; data vintage: LTA Cycling Path Network（2026-07，8,523 段）")],
    popupNotes: [], sourceOrg: "Contains information from Cycling Path Network © Land Transport Authority, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_8f468b25193f64be8a16fa7d8f60f553/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("自行車道網（LTA）", "Cycling Path Network (LTA)", "自転車道（LTA）"),
  },
  {
    key: "sgParkConnectorsTracks", file: "sg_park_connectors_tracks.pmtiles", sourceId: "sg-park-connectors-tracks", srcMinzoom: 4, srcMaxzoom: 14, color: TEAL, count: 14310,
    parts: [
      line("sg-park-connectors-tracks-line", "main", 4, raw("path_type"), { lineWidth: { Footpath: [0.4, 1.2], "Service Track/Road": [0.4, 1.2], "Pedestrian Overhead Bridge": [0.6, 1.4], "Bridge/Drain Crossing": [0.6, 1.4], Underpass: [0.6, 1.4], Staircase: [0.5, 1.4], "Cycle Track": [0.6, 1.6], "Boardwalk/Trail": [0.5, 1.4] }, lowZoomLine: { zoom: 8, width: 0.3, opacity: 0.5 } }),
    ],
    cats: [cat("foot", ["Footpath", "Service Track/Road", "Pedestrian Overhead Bridge", "Bridge/Drain Crossing", "Underpass"], TEAL, "步道、服務道路、人行天橋與地下道", "Footpaths, service roads, overpasses and underpasses", "Footpaths, service roads, overpasses and underpasses"), cat("stairs", ["Staircase"], AMBER, "階梯", "Staircase", "Staircase"), cat("cycle", ["Cycle Track"], BLUE, "自行車道", "Cycle track", "Cycle track"), cat("board", ["Boardwalk/Trail"], GREEN, "木棧道、小徑", "Boardwalk or trail", "Boardwalk or trail")], otherColor: GREY, otherLabel: l3("類型未填", "Type not recorded", "Type not recorded"),
    title: { props: ["name"], fallback: l3("步道", "Track", "遊歩道") },
    fields: [{ prop: "park", label: l3("所屬公園或連接道", "Park or connector", "Park or connector") }, { prop: "path_type", label: l3("路徑類型（原文）", "Path type (original)", "Path type (original)") }, { prop: "park_type", label: l3("公園類型", "Park type", "Park type") }, { prop: "use_category", label: l3("可使用者（原文）", "Permitted use (original)", "Permitted use (original)") }],
    legendNotes: [l3("公園連接道與步道（NParks）：14,310 筆；資料期：NParks Tracks（FMEL_UPD_D 2025-08，15,425 段）", "Park Connectors & Tracks (NParks): 14,310 records; data vintage: NParks Tracks（FMEL_UPD_D 2025-08，15,425 段）", "Park Connectors & Tracks (NParks): 14,310 records; data vintage: NParks Tracks（FMEL_UPD_D 2025-08，15,425 段）")],
    popupNotes: [], sourceOrg: "Contains information from NParks Tracks © National Parks Board, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_306cc1018cb733346681883ee6d73054/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("公園連接道與步道（NParks）", "Park Connectors & Tracks (NParks)", "パークコネクター・遊歩道（NParks）"),
  },
  {
    key: "sgHdbCarparks", file: "sg_hdb_carparks.pmtiles", sourceId: "sg-hdb-carparks", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 2276,
    parts: [
      point("sg-hdb-carparks-circle", "main", 4, raw("car_park_type"), { small: true }),
    ],
    cats: [cat("multi", ["MULTI-STOREY CAR PARK", "SURFACE/MULTI-STOREY CAR PARK"], BLUE, "多層停車場", "Multi-storey car park", "Multi-storey car park"), cat("surface", ["SURFACE CAR PARK"], AMBER, "平面停車場", "Surface car park", "Surface car park"), cat("other", ["BASEMENT CAR PARK", "COVERED CAR PARK", "MECHANISED AND SURFACE CAR PARK", "MECHANISED CAR PARK"], VIOLET, "地下、有蓋、機械式停車場", "Basement, covered and mechanised car parks", "Basement, covered and mechanised car parks")],
    title: { props: ["car_park_no"], fallback: l3("HDB 停車場", "HDB Car Parks", "HDB 駐車場") },
    fields: [{ prop: "car_park_no", label: l3("停車場編號", "Car park no.", "Car park no."), kind: "code" }, { prop: "address", label: l3("地址", "Address", "Address") }, { prop: "car_park_type", label: l3("類型（原文）", "Type (original)", "Type (original)") }, { prop: "parking_system", label: l3("收費系統", "Parking system", "Parking system") }, { prop: "short_term_parking", label: l3("短時停車", "Short-term parking", "Short-term parking") }, { prop: "free_parking", label: l3("免費時段", "Free parking", "Free parking") }],
    legendNotes: [l3("HDB 停車場：2,276 筆；資料期：HDB Carpark Information（data.gov.sg，2276 筆）", "HDB Car Parks: 2,276 records; data vintage: HDB Carpark Information（data.gov.sg，2276 筆）", "HDB Car Parks: 2,276 records; data vintage: HDB Carpark Information（data.gov.sg，2276 筆）")],
    popupNotes: [], sourceOrg: "Contains information from HDB Carpark Information © Housing & Development Board, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_23f946fa557947f93a8043bbef41dd09/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("HDB 停車場", "HDB Car Parks", "HDB 駐車場"),
  },
  {
    key: "sgSafetyZones", file: "sg_safety_zones.pmtiles", sourceId: "sg-safety-zones", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 231,
    parts: [
      fill("sg-safety-zones-fill", "main", 4, raw("zone_type"), { fillOpacity: 0.4 }),
    ],
    cats: [cat("school", ["學校安全區（School Zone）"], AMBER, "學校安全區", "School zone", "School zone"), cat("silver", ["銀髮安全區（Silver Zone）"], MAGENTA, "銀髮安全區", "Silver zone", "Silver zone")],
    title: { props: ["site_name"], fallback: l3("銀髮與學校安全區（LTA）", "Silver & School Zones (LTA)", "シルバー・スクールゾーン（LTA）") },
    fields: [{ prop: "zone_type", label: l3("類型", "Type", "Type") }],
    legendNotes: [l3("銀髮與學校安全區（LTA）：231 筆；資料期：LTA Silver Zone（2023-07）、School Zone（2016-03）", "Silver & School Zones (LTA): 231 records; data vintage: LTA Silver Zone（2023-07）、School Zone（2016-03）", "Silver & School Zones (LTA): 231 records; data vintage: LTA Silver Zone（2023-07）、School Zone（2016-03）")],
    popupNotes: [], sourceOrg: "Contains information from LTA Silver Zone／LTA School Zone © Land Transport Authority, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_dc343c021aa470fc71da90d31e552a9a/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("銀髮與學校安全區（LTA）", "Silver & School Zones (LTA)", "シルバー・スクールゾーン（LTA）"),
  },
  {
    key: "sgTaxiStops", file: "sg_taxi_stops.pmtiles", sourceId: "sg-taxi-stops", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 370,
    parts: [
      point("sg-taxi-stops-circle", "main", 4, raw("type_desc"), { small: true }),
    ],
    cats: [cat("stand", ["TAXI STAND"], AMBER, "計程車站", "Taxi stand", "Taxi stand"), cat("stop", ["TAXI STOP"], CYAN, "招呼站", "Taxi stop", "Taxi stop"), cat("pickup", ["TAXI PICK UP / DROP OFF"], MAGENTA, "上下客點", "Pick-up/drop-off", "Pick-up/drop-off")], otherColor: GREY, otherLabel: l3("類型未填", "Type not recorded", "Type not recorded"),
    title: { props: ["name"], fallback: l3("計程車招呼站", "Taxi stop", "タクシー乗り場") },
    fields: [{ prop: "type_desc", label: l3("類型（原文）", "Type (original)", "Type (original)") }],
    legendNotes: [l3("計程車招呼站（LTA）：370 筆；資料期：LTA Taxi Stop（FMEL_UPD_D 2024-01）", "Taxi Stops (LTA): 370 records; data vintage: LTA Taxi Stop（FMEL_UPD_D 2024-01）", "Taxi Stops (LTA): 370 records; data vintage: LTA Taxi Stop（FMEL_UPD_D 2024-01）")],
    popupNotes: [], sourceOrg: "Contains information from LTA Taxi Stop © Land Transport Authority, accessed from data.gov.sg under the Singapore Open Data Licence v1.0", sourceUrl: "https://data.gov.sg/datasets/d_fa1896e73ded89dd513788d501d45033/view",
    license: SODL, fetchedAt: SG_FETCHED_AT, loading: loading("計程車招呼站（LTA）", "Taxi Stops (LTA)", "タクシー乗り場（LTA）"),
  },
  {
    key: "sgBikeRental", file: "sg_bike_rental.pmtiles", sourceId: "sg-bike-rental", srcMinzoom: 4, srcMaxzoom: 14, color: CYAN, count: 138,
    parts: [
      point("sg-bike-rental-circle", "main", 4, constGetter("all")),
    ],
    cats: [idc("all", CYAN, "共享單車租賃點（OSM）", "Bike Rental Points (OSM)", "Bike Rental Points (OSM)")],
    title: { props: ["name"], fallback: l3("單車租賃點", "Bike rental point", "レンタサイクル") },
    fields: [{ prop: "operator", label: l3("營運者", "Operator", "Operator") }, { prop: "capacity", label: l3("容量", "Capacity", "Capacity"), kind: "num" }],
    legendNotes: [l3("共享單車租賃點（OSM）：138 筆；資料期：OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切", "Bike Rental Points (OSM): 138 records; data vintage: OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切", "Bike Rental Points (OSM): 138 records; data vintage: OSM Geofabrik malaysia-singapore-brunei-261216（2026-12-16 快照），以 OSM 新加坡 admin_level=2 面裁切"), OSM_NOTE],
    popupNotes: [], sourceOrg: "© OpenStreetMap contributors（Geofabrik malaysia-singapore-brunei-261216.osm.pbf，以新加坡 Planning Area 面裁切），ODbL 1.0", sourceUrl: "https://download.geofabrik.de/asia/malaysia-singapore-brunei.html",
    license: ODBL, fetchedAt: SG_FETCHED_AT, loading: loading("共享單車租賃點（OSM）", "Bike Rental Points (OSM)", "シェアサイクル（OSM）"),
  },
];
/** 類別多選選項（zh 標籤；layerParamsSpec 用）。 */
export const sgCatOptions = (spec: PhLayerSpec<string>): { value: string; label: string }[] =>
  [...spec.cats.map((c) => ({ value: c.id, label: c.label.zh })), ...(spec.otherLabel ? [{ value: PH_CAT_OTHER_ID, label: spec.otherLabel.zh }] : [])];
export const SG_SPEC_BY_KEY: Readonly<Record<SgDataKey, SgLayerSpec>> = Object.fromEntries(SG_DATA_SPECS.map((s) => [s.key, s])) as Record<SgDataKey, SgLayerSpec>;

// ═════════════════════════ 圖層來源表（「說明・來源」） ═════════════════════════

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
/** 新加坡各層來源表；sourceInfo.ts 展開進國家包。 */
export const SG_SOURCE_INFO: Record<string, LayerSourceInfo> = Object.fromEntries(SG_DATA_SPECS.map((sp) => [sp.key, {
  org: st(sp.sourceOrg), license: st(sp.license), url: sp.sourceUrl, asOf: SG_FETCHED_AT,
  ...(sp.sourceNotes?.length ? { notes: sp.sourceNotes.map((n) => st(n) as never) } : {}), from: "popup",
} satisfies LayerSourceInfo]));
