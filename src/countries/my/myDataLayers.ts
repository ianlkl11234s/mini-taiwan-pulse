/**
 * 馬來西亞第 0–12 波（2026-12-18）圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。全部重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`）。
 * 範圍：馬來西亞 16 州（13 州＋吉隆坡、布城、納閩）、160 個 district、1,858 個 mukim；半島、沙巴、砂拉越三區。馬新汶共用同一個 Geofabrik 檔，新加坡、汶萊的 OSM 點已用國面遮罩剔除。
 * district 歸屬（`dt_name`、`st_name`）以 geoBoundaries ADM2 空間判定（`dt_method`＝within／nearest／outside；outside＝海上，不歸 district）。
 * 授權：官方資料多為 data.gov.my 平台 CC BY 4.0（資料集頁未逐項核）；OSM（ODbL）與官方來源分開成層；WDPCA（Protected Planet）非商業、禁再散布，只發圖磚；授權未明示者照上並標「授權未明示」。
 * 陸界照原樣（geoBoundaries），不代表任何立場；Layang-Layang 等南沙離島不在陸界面內，不畫。
 * 資料、處理、授權原句見 taipei-gis-analytics `docs/topic-research/malaysia_opendata/waves/PLAN.md` 與各 `_manifest.json`。
 * 類別色取共用類別色盤 C-5（`MAP_CATEGORICAL`），中性灰＝其他、未知；序列色用於人口密度與 district 統計。
 */
import { PH_CAT_OTHER_ID } from "../../data/intlLayerShared";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhNote, PhPart } from "../../data/intlLayerShared";
import type { MyDataKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";

export type { L3 } from "../../data/intlLayerShared";
export { pickL3, phText } from "../../data/intlLayerShared";

export interface MyLayerSpec extends PhLayerSpec<MyDataKey> {
  /** 類別多選的預設選取（類別 id）；省略＝全選 */
  defaultCats?: readonly string[];
  /** 這層放進「說明・來源」備註的固定說明 */
  sourceNotes?: readonly L3[];
}

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const constGetter = (v: string): PhCatGetter => ({ expr: ["literal", v], js: () => v });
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
const point = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom, cat: c, ...extra });
const line = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "line", minzoom, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`馬來西亞${zh}載入中`, `Loading Malaysia ${en}`, `マレーシアの${ja}を読み込み中`);

const GREY = "#94a3b8";
export const MY_FETCHED_AT = "2026-12-18";

const ODBL = l3("© OpenStreetMap contributors，ODbL 1.0（相同方式分享）", "© OpenStreetMap contributors, ODbL 1.0 (share-alike)", "© OpenStreetMap contributors、ODbL 1.0（継承）");
const CCBY4 = l3("CC BY 4.0（可商用，須標出處；data.gov.my 平台條款，資料集頁未逐項核）", "CC BY 4.0 (commercial use allowed, attribution required; data.gov.my platform terms, dataset pages not checked one by one)", "CC BY 4.0（商用可・出典表示必須。data.gov.my のプラットフォーム条項で、各データセットページは個別確認していない）");
const CC0 = l3("CC0 1.0（公眾領域貢獻）", "CC0 1.0 (public domain dedication)", "CC0 1.0（パブリックドメイン提供）");
const UNSTATED = l3("授權未明示（照公開資料使用，商用未確認）", "Licence not stated (used as published; commercial use unconfirmed)", "利用許諾の明示なし（公開データとして利用、商用は未確認）");
const PD_AIR = l3("Public Domain（OurAirports 專案自述）", "Public Domain (as stated by OurAirports)", "パブリックドメイン（OurAirports の記載）");
const USGS = l3("美國政府公開資料（USGS，公有領域）", "US government open data (USGS, public domain)", "米国政府の公開データ（USGS、パブリックドメイン）");
const CCBYSA4 = l3("CC BY-SA 4.0（可商用，須標出處並以相同方式分享）", "CC BY-SA 4.0 (commercial use allowed, attribution and share-alike required)", "CC BY-SA 4.0（商用可・出典表示と継承が必要）");
const WDPCA_LIC = l3("Protected Planet 條款：非商業使用、禁再散布（本站只提供圖磚，不提供原始檔）", "Protected Planet terms: non-commercial use, no redistribution (this site serves tiles only, no raw files)", "Protected Planet 条項：非商用・再配布禁止（本サイトはタイルのみ提供し元データは提供しない）");
const ADMIN_LIC = l3("geoBoundaries gbOpen：州界 ODbL 1.0、district 界 CC BY 3.0、mukim 界 CC BY 4.0", "geoBoundaries gbOpen: state boundaries ODbL 1.0, district boundaries CC BY 3.0, mukim boundaries CC BY 4.0", "geoBoundaries gbOpen：州境界 ODbL 1.0・ディストリクト境界 CC BY 3.0・ムキム境界 CC BY 4.0");

const OSM = l3("OpenStreetMap contributors（Geofabrik 馬來西亞、新加坡、汶萊 2026-12-16）", "OpenStreetMap contributors (Geofabrik Malaysia, Singapore and Brunei, 2026-12-16)", "OpenStreetMap contributors（Geofabrik マレーシア・シンガポール・ブルネイ 2026-12-16）");
const OSM_URL = "https://download.geofabrik.de/asia/malaysia-singapore-brunei.html";
const OSM_NOTE = l3("OSM 快照（2026-12-16）：馬來西亞國面內（陸地加 12 浬，扣新加坡、汶萊），ODbL 與官方來源分開成層", "OSM snapshot (2026-12-16) within the Malaysian national mask (land plus 12 nm, minus Singapore and Brunei); kept separate from official sources because of ODbL", "OSM スナップショット（2026-12-16）：マレーシア国面内（陸地＋12 海里、シンガポール・ブルネイを除く）。ODbL のため公式データと別レイヤ");
const OSM_SPARSE = l3("OSM 稀疏：只收到有人標註的地點，沒有點不代表沒有設施；快照 2026-12-16，ODbL 與官方來源分開成層", "OSM is sparse: only mapped places are shown, and a missing point does not mean no facility; snapshot 2026-12-16, kept separate from official sources because of ODbL", "OSM は疎：登録済みの地点のみで、点がなくても施設がないとは限らない。スナップショット 2026-12-16、ODbL のため公式データと別レイヤ");

const LOC_FIELDS: readonly PhField[] = [
  { prop: "dt_name", label: l3("district", "District", "ディストリクト") },
  { prop: "st_name", label: l3("州", "State", "州") },
];
const NEAREST: PhNote = { text: l3("位置落在 district 界外（海岸、港區），district 取最近者", "Feature lies outside district polygons (coast or harbour); nearest district used", "ディストリクトの境界外（海岸・港湾）にあり、最寄りのディストリクトを採用"), when: (p) => str(p.dt_method) === "nearest" };
const OFFSHORE: PhNote = { text: l3("海上要素，不歸屬任何 district", "Offshore feature, not assigned to a district", "海上の要素で、ディストリクトには属さない"), when: (p) => str(p.dt_method) === "outside" };

export const MY_DATA_SPECS: readonly MyLayerSpec[] = [
  {
    key: "myAdminBoundaries", file: "my_admin_boundaries.pmtiles", sourceId: "my-admin-boundaries", srcMinzoom: 2, srcMaxzoom: 14, color: "#9ca3af", count: 2_035,
    parts: [
      line("my-admin-boundaries-country-line", "country", 2, constGetter("country"), { lineWidth: { "country": [1.6, 2.6] } }),
      line("my-admin-boundaries-state-line", "state", 3, constGetter("state"), { lineWidth: { "state": [1.2, 2] } }),
      line("my-admin-boundaries-district-line", "district", 4, constGetter("district"), { lineWidth: { "district": [0.5, 1.2] } }),
      line("my-admin-boundaries-mukim-line", "mukim", 9, constGetter("mukim"), { lineWidth: { "mukim": [0.3, 0.8] } }),
      fill("my-admin-boundaries-district-hit-fill", "district", 4, constGetter("district"), { fillOpacity: 0 }),
    ],
    cats: [
      cat("country", ["country"], "#cbd5e1", "國界（z2 起）", "National boundary (from z2)", "国境（z2 以上）", { parts: ["my-admin-boundaries-country-line"] }),
      cat("state", ["state"], "#94a3b8", "州界（13 州＋3 聯邦直轄區，z3 起）", "State boundary (13 states + 3 federal territories, from z3)", "州境界（13 州＋3 連邦直轄領、z3 以上）", { parts: ["my-admin-boundaries-state-line"] }),
      cat("district", ["district"], "#64748b", "district 界（160，z4 起）", "District boundary (160, from z4)", "ディストリクト境界（160、z4 以上）", { parts: ["my-admin-boundaries-district-line", "my-admin-boundaries-district-hit-fill"] }),
      cat("mukim", ["mukim"], "#475569", "mukim 界（1,858，z9 起；沙巴、砂拉越單位對照未驗）", "Mukim boundary (1,858, from z9; Sabah and Sarawak units not verified)", "ムキム境界（1,858、z9 以上。サバ・サラワクの単位は未検証）", { parts: ["my-admin-boundaries-mukim-line"] }),
    ],
    dashLabel: null,
    title: { props: ["dt_name", "st_name"], fallback: l3("行政區", "Administrative area", "行政区域") },
    fields: [{ prop: "st_name", label: l3("州", "State", "州") }, { prop: "dt_name", label: l3("district", "District", "ディストリクト") }, { prop: "population", label: l3("人口（DOSM 2024）", "Population (DOSM 2024)", "人口（DOSM 2024）"), kind: "num" }, { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" }, { prop: "density_per_km2", label: l3("人口密度", "Density", "人口密度"), kind: "num", unit: l3("人／km²", "people/km²", "人／km²"), digits: 1 }, { prop: "mk_name", label: l3("mukim", "Mukim", "ムキム") }],
    legendNotes: [l3("geoBoundaries 行政界：16 州（13 州＋吉隆坡、布城、納閩）、160 個 district（DOSM 2022 版）、1,858 個 mukim；陸界照原樣，不代表任何立場", "geoBoundaries administrative boundaries: 16 states (13 states + Kuala Lumpur, Putrajaya, Labuan), 160 districts (DOSM 2022 list) and 1,858 mukim; land borders as published, not an expression of any position", "geoBoundaries 行政境界：16 州（13 州＋クアラルンプール・プトラジャヤ・ラブアン）、160 ディストリクト（DOSM 2022）、1,858 ムキム。陸上の境界は原データのまま、いかなる立場も示さない")],
    popupNotes: [],
    sourceOrg: "© geoBoundaries（gbOpen，ADM1 ODbL 1.0／ADM2 CC BY 3.0／ADM3 CC BY 4.0）；人口 © Department of Statistics Malaysia（DOSM，data.gov.my，CC BY 4.0）", sourceUrl: "https://github.com/wmgeolab/geoBoundaries/raw/41af8f1/releaseData/gbOpen/MYS/ADM1/geoBoundaries-MYS-ADM1.geojson",
    license: ADMIN_LIC, fetchedAt: MY_FETCHED_AT, opacity: 0.85, loading: loading("行政邊界", "boundaries", "行政境界"),
  },
  {
    key: "myPopulation", file: "my_admin_boundaries.pmtiles", sourceId: "my-population", srcMinzoom: 2, srcMaxzoom: 14, color: "#f59e0b", count: 2_035,
    parts: [
      fill("my-population-district-fill", "district", 4, bandGetter("density_per_km2", [50, 200, 800, 2000, 5000], ["p0", "p1", "p2", "p3", "p4", "p5"]), { fillOpacity: 0.7 }),
    ],
    cats: [
      cat("p0", ["p0"], "#3b0f70", "<50 人／km²", "<50 /km²", "<50 人／km²"),
      cat("p1", ["p1"], "#7b2382", "50–200 人／km²", "50–200 /km²", "50–200 人／km²"),
      cat("p2", ["p2"], "#b73779", "200–800 人／km²", "200–800 /km²", "200–800 人／km²"),
      cat("p3", ["p3"], "#e75264", "800–2,000 人／km²", "800–2,000 /km²", "800–2,000 人／km²"),
      cat("p4", ["p4"], "#f9895f", "2,000–5,000 人／km²", "2,000–5,000 /km²", "2,000–5,000 人／km²"),
      cat("p5", ["p5"], "#feca8d", "≥5,000 人／km²", "≥5,000 /km²", "≥5,000 人／km²"),
      cat("nodata", ["nodata"], "#6b7280", "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）"),
    ],
    legendTitleNote: l3("人口密度（人／km²，district）", "Population density (people per km², districts)", "人口密度（km² あたり、ディストリクト）"),
    title: { props: ["dt_name"], fallback: l3("人口密度", "Population density", "人口密度") },
    fields: [{ prop: "density_per_km2", label: l3("人口密度", "Density", "人口密度"), kind: "num", unit: l3("人／km²", "people/km²", "人／km²"), digits: 1 }, { prop: "population", label: l3("人口（DOSM 2024）", "Population (DOSM 2024)", "人口（DOSM 2024）"), kind: "num" }, { prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" }, { prop: "st_name", label: l3("州", "State", "州") }],
    legendNotes: [l3("DOSM 2024 年估計人口 ÷ district 面積（等積投影）：160 個 district 合計 34,051,900 人；人口為估計值，不是普查", "DOSM 2024 population estimate ÷ district area (equal-area): the 160 districts total 34,051,900 people; an estimate, not a census count", "DOSM 2024 推計人口÷ディストリクト面積（等積投影）：160 ディストリクト合計 34,051,900 人。推計値で国勢調査ではない")],
    popupNotes: [],
    sourceOrg: "© geoBoundaries（gbOpen，ADM1 ODbL 1.0／ADM2 CC BY 3.0／ADM3 CC BY 4.0）；人口 © Department of Statistics Malaysia（DOSM，data.gov.my，CC BY 4.0）", sourceUrl: "https://github.com/wmgeolab/geoBoundaries/raw/41af8f1/releaseData/gbOpen/MYS/ADM1/geoBoundaries-MYS-ADM1.geojson",
    license: ADMIN_LIC, fetchedAt: MY_FETCHED_AT, opacity: 0.7, loading: loading("人口密度", "population density", "人口密度"),
  },
  {
    key: "myPlacesGeonames", file: "my_places_geonames.pmtiles", sourceId: "my-places-geonames", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 71_780,
    parts: [
      point("my-places-geonames-places-circle", "places", 4, raw("fclass"), { small: true, lowZoomPoint: { zoom: [4, 10], radius: 0.25, opacity: 0.4, stroke: 0 } }),
    ],
    cats: [
      cat("populated", ["P"], "#ef4614", "聚落（P）", "Populated place (P)", "集落（P）", { radius: 5 }),
      cat("admin", ["A"], "#ffa41b", "行政區（A）", "Administrative (A)", "行政区（A）"),
      cat("spot", ["S"], "#d749c7", "建物、設施（S）", "Spot feature (S)", "建物・施設（S）"),
      cat("hydro", ["H"], "#2d82ff", "水文（H：河、溪、海灣）", "Hydrographic (H: rivers, streams, bays)", "水文（H：河川・小川・湾）"),
      cat("terrain", ["T", "V", "R", "U"], "#00b6a6", "地形、植被、道路、海底（T／V／R／U）", "Terrain, vegetation, roads, undersea (T/V/R/U)", "地形・植生・道路・海底（T／V／R／U）"),
      cat("local", ["L"], "#94a3b8", "地區、區域（L）", "Locality or area (L)", "地区・区域（L）"),
    ],
    otherColor: GREY, otherLabel: l3("其他或未填", "Other or not recorded", "その他・未記入"),
    defaultCats: ["populated", "admin", "spot", "terrain"],
    title: { props: ["name"], fallback: l3("地名", "Place name", "地名") },
    fields: [{ prop: "fcode", label: l3("GeoNames 類型代碼", "GeoNames feature code", "GeoNames 種別コード"), kind: "code" }, { prop: "population", label: l3("人口（GeoNames）", "Population (GeoNames)", "人口（GeoNames）"), kind: "num" }, ...LOC_FIELDS],
    legendNotes: [l3("GeoNames 馬來西亞地名 71,780 筆（已合併同座標同名重複）；水文（H）占近半，預設只開聚落、行政、設施與地形，「地區」與水文類需手動打開", "GeoNames Malaysia: 71,780 names (same-name same-coordinate duplicates merged); hydrographic names are nearly half, so by default only populated, administrative, spot and terrain classes are on", "GeoNames マレーシア地名 71,780 件（同座標同名の重複は統合）。水文が半数近くを占めるため、既定では集落・行政・施設・地形のみ表示")],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: "© GeoNames（geonames.org，CC BY 4.0）", sourceUrl: "https://download.geonames.org/export/dump/MY.zip",
    license: CCBY4, fetchedAt: MY_FETCHED_AT, loading: loading("地名", "place names", "地名"),
  },
  {
    key: "myPlacesOsm", file: "my_places_osm.pmtiles", sourceId: "my-places-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 14_128,
    parts: [
      point("my-places-osm-places-circle", "places", 4, raw("kind"), { small: true, lowZoomPoint: { zoom: [4, 10], radius: 0.35, opacity: 0.5, stroke: 0 } }),
    ],
    cats: [
      cat("city", ["place=city"], "#ef4614", "市", "City", "市", { radius: 7 }),
      cat("town", ["place=town"], "#ffa41b", "鎮", "Town", "町", { radius: 5 }),
      cat("suburb", ["place=suburb", "place=quarter", "place=neighbourhood"], "#00daff", "街區、郊區", "Suburb, quarter, neighbourhood", "地区・郊外"),
      cat("village", ["place=village", "place=hamlet", "place=isolated_dwelling", "place=farm"], "#0c9743", "村、小村落、農莊", "Village, hamlet, farm", "村・集落・農場"),
      cat("locality", ["place=locality"], "#94a3b8", "地點（locality）", "Locality", "地点（locality）"),
    ],
    defaultCats: ["city", "town", "suburb", "village"],
    title: { props: ["name"], fallback: l3("聚落", "Settlement", "集落"), fallbackBy: { prop: "kind", map: { "place=city": l3("市", "City", "市"), "place=town": l3("鎮", "Town", "町"), "place=suburb": l3("郊區", "Suburb", "郊外"), "place=quarter": l3("分區（quarter）", "Quarter", "地区（quarter）"), "place=neighbourhood": l3("街區", "Neighbourhood", "近隣地区"), "place=village": l3("村", "Village", "村"), "place=hamlet": l3("小村落", "Hamlet", "集落"), "place=isolated_dwelling": l3("獨立住所", "Isolated dwelling", "孤立住居"), "place=farm": l3("農莊", "Farm", "農場"), "place=locality": l3("地點（locality）", "Locality", "地点（locality）") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "name_ms", label: l3("馬來文名稱", "Malay name", "マレー語名") }, { prop: "population", label: l3("人口", "Population", "人口"), kind: "num" }, ...LOC_FIELDS],
    legendNotes: [l3("OSM place=* 聚落點 14,128 筆（村 5,002、街區 4,120、小村落 3,220、郊區 534、鎮 425、市 61 等）", "OSM place=* points: 14,128 (villages 5,002, neighbourhoods 4,120, hamlets 3,220, suburbs 534, towns 425, cities 61 and others)", "OSM place=* 点 14,128 件（村 5,002・近隣 4,120・集落 3,220・郊外 534・町 425・市 61 ほか）"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("聚落點", "settlements", "集落点"),
  },
  {
    key: "myPopulationGhs", file: "my_population_ghs.pmtiles", sourceId: "my-population-ghs", srcMinzoom: 4, srcMaxzoom: 13, color: "#e75264", count: 130_822,
    parts: [
      fill("my-population-ghs-h3-res7-fill", "h3_res7", 4, bandGetter("pop", [50, 500, 2000, 8000, 20000], ["p0", "p1", "p2", "p3", "p4", "p5"]), { fillOpacity: 0.75 }),
      fill("my-population-ghs-h3-res8-res8-fill", "h3_res8", 10, bandGetter("pop", [10, 100, 400, 1500, 5000], ["p0", "p1", "p2", "p3", "p4", "p5"]), { fillOpacity: 0.75 }),
    ],
    cats: [
      cat("p0", ["p0"], "#3b0f70", "極少", "Very few", "ごくわずか"),
      cat("p1", ["p1"], "#7b2382", "少", "Few", "少"),
      cat("p2", ["p2"], "#b73779", "中", "Moderate", "中"),
      cat("p3", ["p3"], "#e75264", "多", "Many", "多"),
      cat("p4", ["p4"], "#f9895f", "很多", "Very many", "非常に多い"),
      cat("p5", ["p5"], "#feca8d", "最多", "Most", "最多"),
    ],
    legendTitleNote: l3("人口推估（人／格，z4–9 約 5.2 km²、z10 起約 0.74 km²）", "Estimated people per cell (z4–9 about 5.2 km², from z10 about 0.74 km²)", "推計人口／セル（z4–9 約 5.2 km²、z10 以上約 0.74 km²）"),
    title: { props: ["h3"], fallback: l3("人口格網", "Population cell", "人口グリッド") },
    fields: [{ prop: "pop", label: l3("推估人口", "Estimated population", "推計人口"), kind: "num", unit: l3("人", "people", "人"), digits: 0 }, { prop: "h3", label: l3("H3 格號", "H3 cell", "H3 セル"), kind: "code" }, ...LOC_FIELDS],
    legendNotes: [l3("GHS-POP E2025（100 m 格網加總到 H3）：res7 約 5.2 km²（z4–9）、res8 約 0.74 km²（z10–13）共 130,822 格；全球衛星與統計推估，不等於普查值", "GHS-POP E2025 (100 m grid aggregated to H3): res 7 about 5.2 km² (z4–9) and res 8 about 0.74 km² (z10–13), 130,822 cells in total; a global satellite and statistical estimate, not census counts", "GHS-POP E2025（100 m グリッドを H3 に集計）：res7 約 5.2 km²（z4–9）、res8 約 0.74 km²（z10–13）合計 130,822 セル。衛星と統計による推計で国勢調査値ではない")],
    popupNotes: [NEAREST],
    sourceOrg: "© European Commission JRC，GHSL GHS-POP R2023A E2025（100 m，經 HDX 馬來西亞裁切）；H3 彙整由本專案計算", sourceUrl: "https://data.humdata.org/dataset/f5333d5e-012a-4639-9745-bac38743a751/resource/c3090974-9133-449f-ac29-51ca490ebf44/download/ghs_pop_e2025_r2023a_54009_100_v1_0_mys.tif",
    license: CCBY4, fetchedAt: MY_FETCHED_AT, opacity: 0.75, loading: loading("人口格網", "population grid", "人口グリッド"),
  },
  {
    key: "myConstituenciesParlimen", file: "my_constituencies_parlimen.pmtiles", sourceId: "my-constituencies-parlimen", srcMinzoom: 4, srcMaxzoom: 14, color: "#978fff", count: 222,
    parts: [
      line("my-constituencies-parlimen-parlimen-line", "parlimen", 4, raw("delimitation"), { lineWidth: { "peninsular_2018_parlimen": [0.6, 1.4], "sabah_2019_parlimen": [0.6, 1.4], "sarawak_2026_parlimen": [0.6, 1.4] } }),
      fill("my-constituencies-parlimen-parlimen-hit-fill", "parlimen", 4, raw("delimitation"), { fillOpacity: 0 }),
    ],
    cats: [
      cat("pen", ["peninsular_2018_parlimen"], "#ef4614", "半島 2018 版（166 席）", "Peninsular 2018 (166 seats)", "半島 2018 年版（166 議席）"),
      cat("sbh", ["sabah_2019_parlimen"], "#00daff", "沙巴 2019 版（25 席）", "Sabah 2019 (25 seats)", "サバ 2019 年版（25 議席）"),
      cat("swk", ["sarawak_2026_parlimen"], "#d749c7", "砂拉越 2026 版（31 席）", "Sarawak 2026 (31 seats)", "サラワク 2026 年版（31 議席）"),
    ],
    title: { props: ["parlimen"], fallback: l3("國會選區", "Parliamentary constituency", "国会選挙区") },
    fields: [{ prop: "code_parlimen", label: l3("選區代碼", "Constituency code", "選挙区コード"), kind: "code" }, { prop: "state", label: l3("州", "State", "州") }, { prop: "delimitation", label: l3("劃界版本", "Delimitation", "区割り版"), kind: "code" }],
    legendNotes: [l3("MECo 重建的國會選區 222 席（半島 2018、沙巴 2019、砂拉越 2026 重劃版）；邊界由 Malaysian Election Corpus 重建，非選舉委員會（SPR）官方向量檔", "Parliamentary constituencies rebuilt by MECo: 222 seats (Peninsular 2018, Sabah 2019, Sarawak 2026 delimitations); boundaries are rebuilt by the Malaysian Election Corpus, not the Election Commission's (SPR) official vectors", "MECo が再構築した国会選挙区 222 議席（半島 2018・サバ 2019・サラワク 2026 の区割り）。境界は Malaysian Election Corpus による再構築で、選挙管理委員会（SPR）公式ベクターではない")],
    popupNotes: [],
    sourceOrg: "© Malaysian Election Corpus（Thevesh paper-meco-maps，CC0；原始選區邊界來自選舉委員會 SPR）", sourceUrl: "https://raw.githubusercontent.com/Thevesh/paper-meco-maps/main/data/geojson/delimitations/sarawak_2026_parlimen.geojson",
    license: CC0, fetchedAt: MY_FETCHED_AT, loading: loading("國會選區", "parliamentary constituencies", "国会選挙区"),
  },
  {
    key: "myConstituenciesDun", file: "my_constituencies_dun.pmtiles", sourceId: "my-constituencies-dun", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 617,
    parts: [
      line("my-constituencies-dun-dun-line", "dun", 5, raw("delimitation"), { lineWidth: { "peninsular_2018_dun": [0.4, 1], "sabah_2019_dun": [0.4, 1], "sarawak_2026_dun": [0.4, 1] } }),
      fill("my-constituencies-dun-dun-hit-fill", "dun", 4, raw("delimitation"), { fillOpacity: 0 }),
    ],
    cats: [
      cat("pen", ["peninsular_2018_dun"], "#ef4614", "半島 2018 版（445 席）", "Peninsular 2018 (445 seats)", "半島 2018 年版（445 議席）"),
      cat("sbh", ["sabah_2019_dun"], "#00daff", "沙巴 2019 版（73 席）", "Sabah 2019 (73 seats)", "サバ 2019 年版（73 議席）"),
      cat("swk", ["sarawak_2026_dun"], "#d749c7", "砂拉越 2026 版（99 席）", "Sarawak 2026 (99 seats)", "サラワク 2026 年版（99 議席）"),
    ],
    title: { props: ["dun"], fallback: l3("州議會選區", "State constituency", "州議会選挙区") },
    fields: [{ prop: "code_dun", label: l3("選區代碼", "Constituency code", "選挙区コード"), kind: "code" }, { prop: "parlimen", label: l3("所屬國會選區", "Parliamentary constituency", "所属国会選挙区") }, { prop: "state", label: l3("州", "State", "州") }],
    legendNotes: [l3("州議會（DUN）選區 617 席：半島 11 州、沙巴、砂拉越；吉隆坡、布城、納閩沒有州議會，砂拉越 2026 版已簡化", "State assembly (DUN) constituencies: 617 seats in 11 peninsular states, Sabah and Sarawak; Kuala Lumpur, Putrajaya and Labuan have no state assembly; the Sarawak 2026 file is simplified", "州議会（DUN）選挙区 617 議席：半島 11 州・サバ・サラワク。クアラルンプール・プトラジャヤ・ラブアンに州議会はない。サラワク 2026 版は簡略化済み")],
    popupNotes: [],
    sourceOrg: "© Malaysian Election Corpus（Thevesh paper-meco-maps，CC0；原始邊界來自選舉委員會 SPR）", sourceUrl: "https://raw.githubusercontent.com/Thevesh/paper-meco-maps/main/data/geojson/delimitations/sarawak_2026_dun.geojson",
    license: CC0, fetchedAt: MY_FETCHED_AT, loading: loading("州議會選區", "state constituencies", "州議会選挙区"),
  },
  {
    key: "myDistrictAmenities", file: "my_district_amenities.pmtiles", sourceId: "my-district-amenities", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 160,
    parts: [
      fill("my-district-amenities-district-fill", "district", 4, bandGetter("piped_water", [50, 80, 95, 99.9], ["a0", "a1", "a2", "a3", "a4"]), { fillOpacity: 0.65 }),
    ],
    cats: [
      cat("a0", ["a0"], "#c6dbef", "<50%", "<50%", "<50%"),
      cat("a1", ["a1"], "#9ecae1", "50–80%", "50–80%", "50–80%"),
      cat("a2", ["a2"], "#6baed6", "80–95%", "80–95%", "80–95%"),
      cat("a3", ["a3"], "#3182bd", "95–99.9%", "95–99.9%", "95–99.9%"),
      cat("a4", ["a4"], "#08519c", "≥99.9%", "≥99.9%", "≥99.9%"),
      cat("nodata", ["nodata"], "#6b7280", "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）"),
    ],
    legendTitleNote: l3("管線自來水普及率（% 家戶，2024）", "Piped water access (% of households, 2024)", "水道普及率（世帯 %、2024）"),
    title: { props: ["dt_name"], fallback: l3("district", "District", "ディストリクト") },
    fields: [{ prop: "piped_water", label: l3("管線自來水", "Piped water", "水道"), kind: "num", unit: "%", digits: 1 }, { prop: "electricity", label: l3("電力", "Electricity", "電気"), kind: "num", unit: "%", digits: 1 }, { prop: "sanitation", label: l3("衛生設施", "Sanitation", "衛生設備"), kind: "num", unit: "%", digits: 1 }, { prop: "st_name", label: l3("州", "State", "州") }],
    legendNotes: [l3("DOSM 2024 年各 district 家戶取得管線水、電力、衛生設施的比例；著色用管線自來水，其餘兩項在 popup；158/160 個 district 有資料，缺值不補 0", "DOSM 2024 share of households with piped water, electricity and sanitation by district; the colour shows piped water, the other two are in the popup; 158 of 160 districts have data, missing values are not set to 0", "DOSM 2024 ディストリクト別の水道・電気・衛生設備の世帯普及率。色は水道、他の 2 項目はポップアップ。158/160 ディストリクトにデータあり、欠損は 0 にしない")],
    popupNotes: [],
    sourceOrg: "© Department of Statistics Malaysia（DOSM，經 data.gov.my）", sourceUrl: "https://api.data.gov.my/data-catalogue/?id=hh_access_amenities&limit=5000",
    license: CCBY4, fetchedAt: MY_FETCHED_AT, opacity: 0.65, loading: loading("家戶設施普及率", "household amenities", "世帯設備普及率"),
  },
  {
    key: "myDistrictSocioeconomics", file: "my_district_socioeconomics.pmtiles", sourceId: "my-district-socioeconomics", srcMinzoom: 4, srcMaxzoom: 14, color: "#978fff", count: 160,
    parts: [
      fill("my-district-socioeconomics-district-fill", "district", 4, bandGetter("income_median_myr", [3000, 3750, 4500, 5500, 7000], ["i0", "i1", "i2", "i3", "i4", "i5"]), { fillOpacity: 0.65 }),
    ],
    cats: [
      cat("i0", ["i0"], "#efedf5", "<3,000 令吉", "<3,000 RM", "<3,000 リンギット"),
      cat("i1", ["i1"], "#dadaeb", "3,000–3,750 令吉", "3,000–3,750 RM", "3,000–3,750 リンギット"),
      cat("i2", ["i2"], "#bcbddc", "3,750–4,500 令吉", "3,750–4,500 RM", "3,750–4,500 リンギット"),
      cat("i3", ["i3"], "#9e9ac8", "4,500–5,500 令吉", "4,500–5,500 RM", "4,500–5,500 リンギット"),
      cat("i4", ["i4"], "#756bb1", "5,500–7,000 令吉", "5,500–7,000 RM", "5,500–7,000 リンギット"),
      cat("i5", ["i5"], "#54278f", "≥7,000 令吉", "≥7,000 RM", "≥7,000 リンギット"),
      cat("nodata", ["nodata"], "#6b7280", "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）"),
    ],
    legendTitleNote: l3("家戶月所得中位數（令吉，2022）", "Median monthly household income (RM, 2022)", "世帯月収中央値（リンギット、2022）"),
    title: { props: ["dt_name"], fallback: l3("district", "District", "ディストリクト") },
    fields: [{ prop: "income_median_myr", label: l3("月所得中位數", "Median income", "月収中央値"), kind: "num", unit: l3("令吉／月", "RM/month", "リンギット／月"), digits: 0 }, { prop: "income_mean_myr", label: l3("月所得平均", "Mean income", "月収平均"), kind: "num", unit: l3("令吉／月", "RM/month", "リンギット／月"), digits: 0 }, { prop: "poverty_absolute", label: l3("絕對貧窮率", "Absolute poverty rate", "絶対貧困率"), kind: "num", unit: "%", digits: 1 }, { prop: "poverty_relative", label: l3("相對貧窮率", "Relative poverty rate", "相対貧困率"), kind: "num", unit: "%", digits: 1 }, { prop: "st_name", label: l3("州", "State", "州") }],
    legendNotes: [l3("DOSM 家戶所得（HIES 2022）與貧窮率（2024）；district 面為 geoBoundaries 簡化面，160 個皆有所得、貧窮率 150 個有值，缺值不補 0", "DOSM household income (HIES 2022) and poverty rates (2024); district polygons are simplified geoBoundaries shapes; all 160 have income and 150 have poverty rates, missing values are not set to 0", "DOSM 世帯所得（HIES 2022）と貧困率（2024）。ディストリクトは簡略化した geoBoundaries 面。所得は 160 すべて、貧困率は 150 にあり、欠損は 0 にしない")],
    popupNotes: [],
    sourceOrg: "© Department of Statistics Malaysia（DOSM，經 data.gov.my）", sourceUrl: "https://api.data.gov.my/data-catalogue/?id=hh_poverty_district&limit=5000",
    license: CCBY4, fetchedAt: MY_FETCHED_AT, opacity: 0.65, loading: loading("所得與貧窮", "income and poverty", "所得と貧困"),
  },
  {
    key: "myRoadsOsm", file: "my_roads_osm.pmtiles", sourceId: "my-roads-osm", srcMinzoom: 4, srcMaxzoom: 13, color: "#ef4614", count: 1_496_513,
    parts: [
      line("my-roads-osm-roads-line", "roads", 4, raw("highway"), { lowZoomLine: { zoom: 8, width: 0.75, opacity: 0.9 }, lineWidth: { "motorway": [1.2, 2.8], "motorway_link": [1.2, 2.8], "trunk": [1, 2.4], "trunk_link": [1, 2.4], "primary": [0.9, 2], "primary_link": [0.9, 2], "secondary": [0.7, 1.6], "secondary_link": [0.7, 1.6], "tertiary": [0.6, 1.3], "tertiary_link": [0.6, 1.3], "unclassified": [0.3, 0.9], "residential": [0.3, 0.9], "living_street": [0.3, 0.9], "pedestrian": [0.3, 0.9], "service": [0.25, 0.7] } }),
    ],
    cats: [
      cat("motorway", ["motorway", "motorway_link"], "#ef4614", "高速公路", "Motorway", "高速道路"),
      cat("trunk", ["trunk", "trunk_link"], "#ffa41b", "幹道（trunk）", "Trunk road", "幹線道路（trunk）"),
      cat("primary", ["primary", "primary_link"], "#00daff", "主要道路（primary）", "Primary road", "主要道路（primary）"),
      cat("secondary", ["secondary", "secondary_link"], "#00b6a6", "次要道路（secondary）", "Secondary road", "二級道路（secondary）"),
      cat("tertiary", ["tertiary", "tertiary_link"], "#2d82ff", "三級道路（tertiary）", "Tertiary road", "三級道路（tertiary）"),
      cat("minor", ["unclassified", "residential", "living_street", "pedestrian"], "#94a3b8", "地方道路、住宅區街道", "Local and residential streets", "地方道路・住宅街"),
      cat("service", ["service"], "#64748b", "服務道路", "Service road", "サービス道路"),
    ],
    otherColor: GREY, otherLabel: l3("其他或未填", "Other or not recorded", "その他・未記入"),
    defaultCats: ["motorway", "trunk", "primary", "secondary"],
    title: { props: ["name", "ref"], fallback: l3("道路", "Road", "道路") },
    fields: [{ prop: "ref", label: l3("編號", "Reference", "番号"), kind: "code" }, { prop: "highway", label: l3("道路等級（原文）", "Highway class (original)", "道路種別（原文）") }, { prop: "oneway", label: l3("單行道", "One-way", "一方通行") }, { prop: "lanes", label: l3("車道數", "Lanes", "車線数") }, { prop: "maxspeed", label: l3("速限", "Max speed", "制限速度") }, { prop: "surface", label: l3("路面、地面", "Surface", "路面") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM highway 道路 1,496,513 段（依等級在不同縮放才出現）；預設只開高速、幹道、主要、次要道路，三級以下請手動開啟（約 150 萬段）", "OSM highways: 1,496,513 segments, shown at different zooms by class; by default only motorway, trunk, primary and secondary roads are on, lower classes are opt-in (about 1.5 million segments)", "OSM 道路 1,496,513 区間（等級ごとに表示ズームが異なる）。既定は高速・幹線・主要・二級のみ、三級以下は手動（約 150 万区間）"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("道路", "roads", "道路"),
  },
  {
    key: "myTracksOsm", file: "my_tracks_osm.pmtiles", sourceId: "my-tracks-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 108_962,
    parts: [
      line("my-tracks-osm-tracks-line", "tracks", 4, constGetter("track"), { lowZoomLine: { zoom: 9, width: 0.3, opacity: 0.5 }, lineWidth: { "track": [0.3, 1] } }),
    ],
    cats: [
      cat("track", ["track"], "#ffa41b", "農路、林道（highway=track）", "Farm or forest track (highway=track)", "農道・林道（highway=track）"),
    ],
    title: { props: ["name"], fallback: l3("農路、林道", "Track", "農道・林道") },
    fields: [{ prop: "surface", label: l3("路面、地面", "Surface", "路面") }, { prop: "tracktype", label: l3("路況等級", "Track grade", "路面等級") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM highway=track 108,962 段，多為油棕園、橡膠園與林區作業道；路面與等級多數未填", "OSM highway=track: 108,962 segments, mostly plantation and forestry working roads; surface and grade are mostly not recorded", "OSM highway=track 108,962 区間。多くはアブラヤシ園・ゴム園・林内作業道。路面と等級は大半が未記入"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("農路與林道", "tracks", "農道・林道"),
  },
  {
    key: "myBridgesOsm", file: "my_bridges_osm.pmtiles", sourceId: "my-bridges-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 55_399,
    parts: [
      line("my-bridges-osm-spans-line", "spans", 6, raw("kind"), { lowZoomLine: { zoom: 9, width: 0.4, opacity: 0.6 }, lineWidth: { "bridge=yes": [0.8, 2], "bridge=viaduct": [0.8, 2], "bridge=covered": [0.8, 2], "bridge=movable": [0.8, 2], "bridge=trestle": [0.8, 2], "bridge=overpass": [0.8, 2], "bridge=suspension_bridge": [0.8, 2], "bridge=aqueduct": [0.8, 2], "bridge=low_water_crossing": [0.8, 2], "bridge=boardwalk": [0.6, 1.4], "bridge=footbridge": [0.6, 1.4] } }),
      point("my-bridges-osm-structures-circle", "structures", 6, raw("kind")),
    ],
    cats: [
      cat("span", ["bridge=yes", "bridge=viaduct", "bridge=covered", "bridge=movable", "bridge=trestle", "bridge=overpass", "bridge=suspension_bridge", "bridge=aqueduct", "bridge=low_water_crossing"], "#ffa41b", "道路、鐵路橋段（含高架橋）", "Road or rail bridge span (incl. viaducts)", "道路・鉄道の橋区間（高架橋含む）", { parts: ["my-bridges-osm-spans-line"] }),
      cat("board", ["bridge=boardwalk", "bridge=footbridge"], "#0c9743", "木棧道、人行橋", "Boardwalk, footbridge", "木道・歩道橋", { parts: ["my-bridges-osm-spans-line"] }),
      cat("struct", ["man_made=bridge"], "#d749c7", "橋梁結構（man_made=bridge）", "Bridge structure (man_made=bridge)", "橋梁構造物（man_made=bridge）", { radius: 5, parts: ["my-bridges-osm-structures-circle"] }),
    ],
    otherColor: GREY, otherLabel: l3("其他或未填", "Other or not recorded", "その他・未記入"),
    title: { props: ["name"], fallback: l3("橋梁", "Bridge", "橋") },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "highway", label: l3("道路等級（原文）", "Highway class (original)", "道路種別（原文）") }, { prop: "railway", label: l3("鐵路類型（原文）", "Railway type (original)", "鉄道種別（原文）") }, { prop: "layer", label: l3("層級", "Layer", "レイヤ") }, { prop: "maxweight", label: l3("限重", "Max weight", "重量制限") }, { prop: "structure", label: l3("結構", "Structure", "構造") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 橋梁 55,399 筆：橋段 55,384 段（含 bridge=yes 54,458）與 15 處 man_made=bridge 結構；橋段是道路、鐵路上有 bridge 標記的線段，不是一座橋一筆", "OSM bridges: 55,399 features, 55,384 spans (bridge=yes 54,458) and 15 man_made=bridge structures; a span is a bridge-tagged road or rail segment, not one record per bridge", "OSM 橋 55,399 件：橋区間 55,384（bridge=yes 54,458 を含む）と man_made=bridge 構造物 15。橋区間は bridge タグ付き道路・鉄道の線分で、橋 1 本 1 件ではない"), l3("全國縮放看不到，放大到城市層級（約 z9 以上）才顯示", "Not visible at country zoom; zoom in to city level (about z9 or higher) to see it", "国全体のズームでは見えません。市街地レベル（約 z9 以上）に拡大すると表示されます"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("橋梁", "bridges", "橋"),
  },
  {
    key: "myCyclewaysOsm", file: "my_cycleways_osm.pmtiles", sourceId: "my-cycleways-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 1_576,
    parts: [
      line("my-cycleways-osm-cycleways-line", "cycleways", 4, constGetter("cycle"), { lineWidth: { "cycle": [0.8, 1.8] } }),
    ],
    cats: [
      cat("cycle", ["cycle"], "#0c9743", "自行車道（highway=cycleway）", "Cycleway (highway=cycleway)", "自転車道（highway=cycleway）"),
    ],
    title: { props: ["name"], fallback: l3("自行車道", "Cycleway", "自転車道") },
    fields: [{ prop: "surface", label: l3("路面、地面", "Surface", "路面") }, { prop: "foot", label: l3("步行", "Foot", "徒歩") }, { prop: "segregated", label: l3("人車分離", "Segregated", "分離") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM highway=cycleway 1,576 段；只含專用自行車道，不含共用車道", "OSM highway=cycleway: 1,576 segments; dedicated cycleways only, not shared lanes", "OSM highway=cycleway 1,576 区間。専用自転車道のみで共用レーンは含まない"), l3("全國縮放看不到，放大到城市層級（約 z9 以上）才顯示", "Not visible at country zoom; zoom in to city level (about z9 or higher) to see it", "国全体のズームでは見えません。市街地レベル（約 z9 以上）に拡大すると表示されます"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("自行車道", "cycleways", "自転車道"),
  },
  {
    key: "myRailOsm", file: "my_rail_osm.pmtiles", sourceId: "my-rail-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 5_020,
    parts: [
      line("my-rail-osm-rail-line", "rail", 4, raw("kind"), { lineWidth: { "railway=rail": [0.9, 1.8], "railway=light_rail": [0.9, 1.8], "railway=subway": [0.9, 1.8], "railway=monorail": [0.9, 1.8] } }),
    ],
    cats: [
      cat("rail", ["railway=rail"], "#ef4614", "鐵路（含 KTM 通勤、ETS）", "Railway (incl. KTM Komuter, ETS)", "鉄道（KTM 通勤・ETS 含む）"),
      cat("light", ["railway=light_rail"], "#00daff", "輕軌（LRT）", "Light rail (LRT)", "ライトレール（LRT）"),
      cat("subway", ["railway=subway"], "#d749c7", "地鐵（MRT）", "Subway (MRT)", "地下鉄（MRT）"),
      cat("mono", ["railway=monorail"], "#ffa41b", "單軌", "Monorail", "モノレール"),
    ],
    title: { props: ["name"], fallback: l3("鐵路", "Railway", "鉄道") },
    fields: [{ prop: "railway", label: l3("鐵路類型（原文）", "Railway type (original)", "鉄道種別（原文）") }, { prop: "gauge", label: l3("軌距", "Gauge", "軌間") }, { prop: "electrified", label: l3("電氣化", "Electrification", "電化") }, { prop: "usage", label: l3("用途", "Usage", "用途") }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 鐵路、地鐵、輕軌、單軌 5,020 段（含側線、調車場等線段）；軌距 1,000 mm 約 2,743 段、1,435 mm 約 1,348 段", "OSM rail, subway, light rail and monorail: 5,020 segments (including sidings and yards); gauge 1,000 mm about 2,743 and 1,435 mm about 1,348 segments", "OSM 鉄道・地下鉄・ライトレール・モノレール 5,020 区間（側線・操車場を含む）。軌間 1,000 mm 約 2,743、1,435 mm 約 1,348 区間"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("鐵路線", "railways", "鉄道路線"),
  },
  {
    key: "myRailShapesGtfs", file: "my_rail_shapes_gtfs_v2.pmtiles", sourceId: "my-rail-shapes-gtfs", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 8,
    parts: [
      line("my-rail-shapes-gtfs-shapes-line", "shapes", 4, constGetter("shape"), { lineWidth: { "shape": [1.2, 2.4] } }),
    ],
    cats: [
      cat("shape", ["shape"], "#00daff", "Prasarana 捷運線形（雙向合併為一條）", "Prasarana rail shapes (both directions merged)", "Prasarana 鉄道線形（双方向を統合）"),
    ],
    title: { props: ["shape_id"], fallback: l3("捷運線形", "Rail shape", "鉄道線形") },
    fields: [{ prop: "shape_id", label: l3("線形編號", "Shape ID", "線形 ID"), kind: "code" }],
    legendNotes: [l3("Prasarana rapid-rail-kl GTFS shapes 8 條（8 條線；雙向座標相同者已合併，n_records＝2）；只涵蓋 Klang Valley 捷運，KTMB 無線形檔", "Prasarana rapid-rail-kl GTFS shapes: 8 (8 lines; opposite directions with identical coordinates are merged, n_records = 2); Klang Valley rail only, KTMB has no shapes file", "Prasarana rapid-rail-kl の GTFS shapes 8 本（8 路線。座標が同じ逆方向は統合、n_records＝2）。クランバレーの鉄道のみで、KTMB には線形ファイルがない"), l3("全國縮放看不到，放大到城市層級（約 z9 以上）才顯示", "Not visible at country zoom; zoom in to city level (about z9 or higher) to see it", "国全体のズームでは見えません。市街地レベル（約 z9 以上）に拡大すると表示されます")],
    popupNotes: [],
    sourceOrg: "© data.gov.my／Prasarana（GTFS static rapid-rail-kl shapes.txt）", sourceUrl: "https://api.data.gov.my/gtfs-static/prasarana?category=rapid-rail-kl",
    license: CCBY4, fetchedAt: MY_FETCHED_AT, loading: loading("捷運線形", "rail shapes", "鉄道線形"),
  },
  {
    key: "myTransitStopsGtfs", file: "my_transit_stops_gtfs.pmtiles", sourceId: "my-transit-stops-gtfs", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 9_087,
    parts: [
      point("my-transit-stops-gtfs-stops-circle", "stops", 4, raw("feed"), { small: true, lowZoomPoint: { zoom: [4, 10], radius: 0.35, opacity: 0.5, stroke: 0 } }),
    ],
    cats: [
      cat("rail", ["ktmb", "rapid-rail-kl"], "#ef4614", "鐵路與捷運站（KTMB、Rapid Rail）", "Rail and metro stations (KTMB, Rapid Rail)", "鉄道・メトロ駅（KTMB・Rapid Rail）", { radius: 6 }),
      cat("klbus", ["rapid-bus-kl"], "#00daff", "公車站：吉隆坡（Rapid Bus KL）", "Bus stops: Kuala Lumpur (Rapid Bus KL)", "バス停：クアラルンプール（Rapid Bus KL）"),
      cat("penang", ["rapid-bus-penang"], "#2d82ff", "公車站：檳城（Rapid Bus Penang）", "Bus stops: Penang (Rapid Bus Penang)", "バス停：ペナン（Rapid Bus Penang）"),
      cat("mybas", ["mybas-johor", "mybas-melaka", "mybas-ipoh", "mybas-kuching"], "#00b6a6", "公車站：MyBAS（新山、馬六甲、怡保、古晉）", "Bus stops: MyBAS (Johor Bahru, Melaka, Ipoh, Kuching)", "バス停：MyBAS（ジョホールバル・マラッカ・イポー・クチン）"),
    ],
    title: { props: ["name"], fallback: l3("站點", "Stop", "停留所") },
    fields: [{ prop: "mode", label: l3("運具", "Mode", "モード") }, { prop: "feed", label: l3("GTFS 來源", "GTFS feed", "GTFS フィード"), kind: "code" }, { prop: "stop_id", label: l3("站號", "Stop ID", "停留所 ID"), kind: "code" }, ...LOC_FIELDS],
    legendNotes: [l3("GTFS 8 個 feed 合併 9,087 站（公車 8,757、鐵路與捷運 331）；只涵蓋 Klang Valley、檳城、新山、怡保、馬六甲、古晉，沙巴與其他地區見 OSM 站點層", "Eight GTFS feeds merged: 9,087 stops (bus 8,757, rail and metro 331); covering Klang Valley, Penang, Johor Bahru, Ipoh, Melaka and Kuching only, other areas see the OSM stops layer", "GTFS 8 フィードを統合した 9,087 停留所（バス 8,757・鉄道とメトロ 331）。クランバレー・ペナン・ジョホールバル・イポー・マラッカ・クチンのみ。他地域は OSM 停留所レイヤ")],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: "© data.gov.my／Prasarana／KTMB／MyBAS（GTFS static）", sourceUrl: "https://api.data.gov.my/gtfs-static/mybas-kuching",
    license: CCBY4, fetchedAt: MY_FETCHED_AT, loading: loading("GTFS 站點", "GTFS stops", "GTFS 停留所"),
  },
  {
    key: "myTransitStopsOsm", file: "my_transit_stops_osm.pmtiles", sourceId: "my-transit-stops-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 16_225,
    parts: [
      point("my-transit-stops-osm-stops-circle", "stops", 4, raw("kind"), { small: true, lowZoomPoint: { zoom: [4, 10], radius: 0.35, opacity: 0.5, stroke: 0 } }),
    ],
    cats: [
      cat("bus", ["highway=bus_stop"], "#2d82ff", "公車站", "Bus stop", "バス停"),
      cat("busst", ["amenity=bus_station"], "#00daff", "公車轉運站", "Bus station", "バスターミナル", { radius: 6 }),
      cat("rail", ["railway=station", "railway=halt"], "#ef4614", "鐵路站與小站", "Railway station or halt", "鉄道駅・停車場", { radius: 6 }),
      cat("sub", ["railway=subway_entrance"], "#d749c7", "捷運出入口", "Metro entrance", "メトロ出入口"),
    ],
    title: { props: ["name"], fallback: l3("站點", "Stop", "停留所"), fallbackBy: { prop: "kind", map: { "highway=bus_stop": l3("公車站", "Bus stop", "バス停"), "amenity=bus_station": l3("公車轉運站", "Bus station", "バスターミナル"), "railway=station": l3("鐵路站", "Railway station", "鉄道駅"), "railway=halt": l3("小站", "Halt", "停車場"), "railway=subway_entrance": l3("捷運出入口", "Subway entrance", "地下鉄出入口") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "ref", label: l3("編號", "Reference", "番号"), kind: "code" }, { prop: "network", label: l3("路網", "Network", "ネットワーク") }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, { prop: "shelter", label: l3("候車亭", "Shelter", "上屋") }, { prop: "bench", label: l3("座椅", "Bench", "ベンチ") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 公車站 15,166、轉運站 330、鐵路站 359、小站 37、捷運出入口 333，共 16,225 處；補 GTFS 沒涵蓋的沙巴、砂拉越與其他地區", "OSM bus stops 15,166, bus stations 330, rail stations 359, halts 37 and metro entrances 333: 16,225 in total; fills in Sabah, Sarawak and other areas the GTFS feeds do not cover", "OSM バス停 15,166・バスターミナル 330・鉄道駅 359・停車場 37・メトロ出入口 333、計 16,225。GTFS が網羅しないサバ・サラワクなどを補う"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("OSM 站點", "OSM stops", "OSM 停留所"),
  },
  {
    key: "myAirports", file: "my_airports.pmtiles", sourceId: "my-airports", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 122,
    parts: [
      point("my-airports-airports-circle", "airports", 4, raw("type")),
    ],
    cats: [
      cat("large", ["large_airport"], "#00daff", "大型機場", "Large airport", "大型空港", { radius: 7 }),
      cat("medium", ["medium_airport"], "#ef4614", "中型機場", "Medium airport", "中型空港", { radius: 6 }),
      cat("small", ["small_airport"], "#ffa41b", "小型機場、機場跑道", "Small airport or airstrip", "小型空港・滑走路"),
      cat("heli", ["heliport"], "#978fff", "直升機場", "Heliport", "ヘリポート", { radius: 5 }),
    ],
    title: { props: ["name"], fallback: l3("機場", "Airport", "空港") },
    fields: [{ prop: "icao", label: l3("ICAO", "ICAO", "ICAO"), kind: "code" }, { prop: "iata", label: l3("IATA", "IATA", "IATA"), kind: "code" }, { prop: "type", label: l3("機場類型（原文）", "Airport type (original)", "空港種別（原文）") }, { prop: "elevation_ft", label: l3("標高", "Elevation", "標高"), kind: "num" }, ...LOC_FIELDS],
    legendNotes: [l3("OurAirports 馬來西亞機場 122 處（大型 8、中型 21、小型 69、直升機場 24）", "OurAirports Malaysia: 122 airports (large 8, medium 21, small 69, heliports 24)", "OurAirports マレーシア 122 空港（大型 8・中型 21・小型 69・ヘリポート 24）")],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: "© OurAirports（davidmegginson.github.io/ourairports-data，public domain）", sourceUrl: "https://davidmegginson.github.io/ourairports-data/airports.csv",
    license: PD_AIR, fetchedAt: MY_FETCHED_AT, loading: loading("機場", "airports", "空港"),
  },
  {
    key: "myHubsOsm", file: "my_hubs_osm.pmtiles", sourceId: "my-hubs-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 184,
    parts: [
      point("my-hubs-osm-hubs-circle", "hubs", 4, raw("kind")),
    ],
    cats: [
      cat("marina", ["leisure=marina"], "#00daff", "遊艇港", "Marina", "マリーナ"),
      cat("lh", ["man_made=lighthouse"], "#ffa41b", "燈塔", "Lighthouse", "灯台", { radius: 5 }),
      cat("aero", ["aeroway=aerodrome"], "#978fff", "機場（OSM）", "Aerodrome (OSM)", "飛行場（OSM）"),
      cat("harbour", ["harbour=yes"], "#2d82ff", "港口", "Harbour", "港"),
    ],
    title: { props: ["name"], fallback: l3("港埠設施", "Port facility", "港湾施設"), fallbackBy: { prop: "kind", map: { "leisure=marina": l3("遊艇港", "Marina", "マリーナ"), "man_made=lighthouse": l3("燈塔", "Lighthouse", "灯台"), "aeroway=aerodrome": l3("機場（OSM）", "Aerodrome (OSM)", "飛行場（OSM）"), "harbour=yes": l3("港口", "Harbour", "港") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "icao", label: l3("ICAO", "ICAO", "ICAO"), kind: "code" }, { prop: "iata", label: l3("IATA", "IATA", "IATA"), kind: "code" }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 補缺：燈塔 76、機場（代表點）64、遊艇港 38、港口 6，共 184 處；官方港口名冊見 IMF PortWatch 港口層", "OSM gap filler: lighthouses 76, aerodromes (points) 64, marinas 38 and harbours 6, 184 in total; the official port list is in the IMF PortWatch ports layer", "OSM による補完：灯台 76・飛行場（代表点）64・マリーナ 38・港 6、計 184。公式の港湾リストは IMF PortWatch 港湾レイヤ"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("遊艇港與燈塔", "marinas and lighthouses", "マリーナ・灯台"),
  },
  {
    key: "myFerryOsm", file: "my_ferry_osm.pmtiles", sourceId: "my-ferry-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 512,
    parts: [
      line("my-ferry-osm-routes-line", "routes", 4, constGetter("route"), { dashed: true, lineWidth: { "route": [0.8, 1.8] } }),
      point("my-ferry-osm-terminals-circle", "terminals", 4, constGetter("terminal"), { lowZoomPoint: { zoom: [4, 10], radius: 0.6, opacity: 0.75, stroke: 0 } }),
    ],
    cats: [
      cat("route", ["route"], "#00daff", "渡輪航線", "Ferry route", "フェリー航路", { parts: ["my-ferry-osm-routes-line"] }),
      cat("terminal", ["terminal"], "#2d82ff", "渡輪碼頭", "Ferry terminal", "フェリーターミナル", { radius: 5, parts: ["my-ferry-osm-terminals-circle"] }),
    ],
    dashLabel: null,
    title: { props: ["name"], fallback: l3("渡輪", "Ferry", "フェリー") },
    fields: [{ prop: "operator", label: l3("營運者", "Operator", "運営者") }, { prop: "duration", label: l3("航行時間", "Duration", "所要時間") }, { prop: "from", label: l3("起點", "From", "起点") }, { prop: "to", label: l3("終點", "To", "終点") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 渡輪碼頭 321 處與離島跨海航線 191 條（蘭卡威、刁曼、檳城、沙巴離島等）；航線只含 OSM 有標註者，非完整班表", "OSM ferry terminals (321) and island crossing routes (191) (Langkawi, Tioman, Penang, Sabah islands and others); only routes mapped in OSM, not a full timetable", "OSM フェリー乗り場 321 か所と離島航路 191 本（ランカウイ・ティオマン・ペナン・サバの島々など）。OSM に記載のある航路のみで時刻表ではない"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("渡輪", "ferries", "フェリー"),
  },
  {
    key: "myPortsPortwatch", file: "my_ports_portwatch.pmtiles", sourceId: "my-ports-portwatch", srcMinzoom: 4, srcMaxzoom: 14, color: "#00b6a6", count: 41,
    parts: [
      point("my-ports-portwatch-ports-circle", "ports", 4, constGetter("port")),
    ],
    cats: [
      cat("port", ["port"], "#00b6a6", "港口代表點", "Port point", "港湾代表点", { radius: 5 }),
    ],
    title: { props: ["name"], fallback: l3("港口", "Port", "港湾") },
    fields: [{ prop: "vessel_count_total", label: l3("船舶數（PortWatch）", "Vessel count (PortWatch)", "船舶数（PortWatch）"), kind: "num" }, ...LOC_FIELDS],
    legendNotes: [l3("IMF PortWatch 港口資料庫馬來西亞 41 個港口；點位為港口代表點，授權未明示", "IMF PortWatch port database: 41 ports in Malaysia; points are port representatives, licence not stated", "IMF PortWatch 港湾データベースのマレーシア 41 港。代表点で、ライセンスは明示されていない")],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: "© IMF PortWatch（PortWatch_ports_database，ArcGIS FeatureServer）", sourceUrl: "https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services/PortWatch_ports_database/FeatureServer/0",
    license: UNSTATED, fetchedAt: MY_FETCHED_AT, loading: loading("港口", "ports", "港湾"),
  },
  {
    key: "myParkingOsm", file: "my_parking_osm.pmtiles", sourceId: "my-parking-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 18_607,
    parts: [
      point("my-parking-osm-parking-circle", "parking", 4, raw("kind"), { small: true, lowZoomPoint: { zoom: [4, 10], radius: 0.35, opacity: 0.5, stroke: 0 } }),
    ],
    cats: [
      cat("lot", ["amenity=parking"], "#2d82ff", "停車場", "Parking lot", "駐車場"),
      cat("space", ["amenity=parking_space"], "#00daff", "停車格", "Parking space", "駐車スペース"),
      cat("ent", ["amenity=parking_entrance"], "#ffa41b", "停車場出入口", "Parking entrance", "駐車場出入口"),
    ],
    defaultCats: ["lot", "ent"],
    title: { props: ["name"], fallback: l3("停車場", "Parking", "駐車場"), fallbackBy: { prop: "kind", map: { "amenity=parking": l3("停車場", "Parking lot", "駐車場"), "amenity=parking_space": l3("停車格", "Parking space", "駐車スペース"), "amenity=parking_entrance": l3("停車場出入口", "Parking entrance", "駐車場出入口") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "parking", label: l3("停車場形式", "Parking type", "駐車場形式") }, { prop: "access", label: l3("開放對象", "Access", "利用条件") }, { prop: "fee", label: l3("收費", "Fee", "料金") }, { prop: "capacity", label: l3("容量", "Capacity", "容量") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 停車場 18,607 筆（停車場 12,375、停車格 4,204、出入口 2,028）；預設只開停車場與出入口，停車格請手動開啟；多數未填收費與容量", "OSM parking: 18,607 features (lots 12,375, spaces 4,204, entrances 2,028); only lots and entrances are on by default, spaces are opt-in; fee and capacity are mostly not recorded", "OSM 駐車場 18,607 件（駐車場 12,375・駐車スペース 4,204・出入口 2,028）。既定は駐車場と出入口のみ、駐車スペースは手動。料金・収容台数は大半が未記入"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("停車場", "parking", "駐車場"),
  },
  {
    key: "myTollOsm", file: "my_toll_osm_v2.pmtiles", sourceId: "my-toll-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 586,
    parts: [
      point("my-toll-osm-toll-circle", "toll", 4, raw("kind"), { lowZoomPoint: { zoom: [4, 10], radius: 0.6, opacity: 0.75, stroke: 0 } }),
    ],
    cats: [
      cat("booth", ["barrier=toll_booth"], "#ffa41b", "收費站", "Toll booth", "料金所"),
      cat("gantry", ["highway=toll_gantry"], "#ef4614", "電子收費門架", "Toll gantry", "料金ゲート", { radius: 6 }),
    ],
    title: { props: ["name"], fallback: l3("收費站", "Toll", "料金所"), fallbackBy: { prop: "kind", map: { "barrier=toll_booth": l3("收費站", "Toll booth", "料金所"), "highway=toll_gantry": l3("電子收費門架", "Toll gantry", "料金ゲート") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, { prop: "charge", label: l3("費率（原文）", "Charge (original)", "料金（原文）") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 收費站 586 處（收費亭 585、電子門架 1）；費率欄為原文，未解析", "OSM toll points: 586 (booths 585, gantry 1); the charge field is the original text and not parsed", "OSM 料金所 586 か所（料金ブース 585・ゲート 1）。料金欄は原文のまま未解析"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("收費站", "toll points", "料金所"),
  },
  {
    key: "myRoadFacilitiesOsm", file: "my_road_facilities_osm.pmtiles", sourceId: "my-road-facilities-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 690,
    parts: [
      point("my-road-facilities-osm-facilities-circle", "facilities", 4, raw("kind"), { lowZoomPoint: { zoom: [4, 10], radius: 0.6, opacity: 0.75, stroke: 0 } }),
    ],
    cats: [
      cat("cam", ["highway=speed_camera"], "#d749c7", "測速照相", "Speed camera", "速度違反取締カメラ"),
      cat("lc", ["railway=level_crossing"], "#ef4614", "鐵路平交道", "Level crossing", "踏切"),
    ],
    title: { props: ["name"], fallback: l3("道路設施", "Road facility", "道路施設"), fallbackBy: { prop: "kind", map: { "highway=speed_camera": l3("測速照相", "Speed camera", "速度違反取締カメラ"), "railway=level_crossing": l3("鐵路平交道", "Level crossing", "踏切") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "maxspeed", label: l3("速限", "Max speed", "制限速度") }, { prop: "barrier", label: l3("柵欄", "Barrier", "遮断機") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 鐵路平交道 417、測速照相 273，共 690 處；官方 AES 測速點位未收", "OSM level crossings 417 and speed cameras 273: 690 in total; the official AES camera list is not included", "OSM 踏切 417・速度取締カメラ 273、計 690。公式の AES カメラ位置は未収録"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("測速與平交道", "cameras and crossings", "取締カメラ・踏切"),
  },
  {
    key: "myPlantsWri", file: "my_plants_wri.pmtiles", sourceId: "my-plants-wri", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 55,
    parts: [
      point("my-plants-wri-plants-circle", "plants", 4, raw("primary_fuel"), { size: { prop: "capacity_mw", title: l3("裝置容量", "Capacity", "設備容量"), bands: [{ min: 0, radius: 4, label: "<50 MW" }, { min: 50, radius: 6, label: "50–500" }, { min: 500, radius: 9, label: "≥500" }] } }),
    ],
    cats: [
      cat("gas", ["Gas"], "#ef4614", "天然氣", "Gas", "ガス"),
      cat("coal", ["Coal"], "#64748b", "燃煤", "Coal", "石炭"),
      cat("hydro", ["Hydro"], "#2d82ff", "水力", "Hydro", "水力"),
      cat("solar", ["Solar"], "#ffa41b", "太陽光電", "Solar", "太陽光"),
      cat("oil", ["Oil"], "#978fff", "燃油", "Oil", "石油"),
      cat("bio", ["Biomass"], "#0c9743", "生質能", "Biomass", "バイオマス"),
    ],
    sizeLegend: [{ prop: "capacity_mw", title: l3("裝置容量", "Capacity", "設備容量"), bands: [{ min: 0, radius: 4, label: "<50 MW" }, { min: 50, radius: 6, label: "50–500" }, { min: 500, radius: 9, label: "≥500" }] }],
    title: { props: ["name"], fallback: l3("發電廠", "Power plant", "発電所") },
    fields: [{ prop: "primary_fuel", label: l3("主要燃料", "Primary fuel", "主燃料") }, { prop: "capacity_mw", label: l3("裝置容量", "Capacity", "設備容量"), kind: "num", unit: "MW", digits: 1 }, { prop: "owner", label: l3("擁有者", "Owner", "所有者") }, { prop: "commissioning_year", label: l3("啟用年", "Commissioned", "運開年"), kind: "year" }, { prop: "gppd_id", label: l3("GPPD 編號", "GPPD ID", "GPPD ID"), kind: "code" }, ...LOC_FIELDS],
    legendNotes: [l3("WRI Global Power Plant Database v1.3：馬來西亞 55 座（2021 年停更，TNB、SESB、SEB 實際機組更多）；點越大裝置容量越大", "WRI Global Power Plant Database v1.3: 55 plants in Malaysia (frozen in 2021; TNB, SESB and SEB operate more units); larger points mean more capacity", "WRI Global Power Plant Database v1.3：マレーシア 55 基（2021 年で更新停止。TNB・SESB・SEB の実際の設備はより多い）。点が大きいほど設備容量が大きい")],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: "© World Resources Institute，Global Power Plant Database v1.3（CC BY 4.0）", sourceUrl: "https://wri-dataportal-prod.s3.amazonaws.com/manual/global_power_plant_database_v_1_3.zip",
    license: CCBY4, fetchedAt: MY_FETCHED_AT, loading: loading("發電廠", "power plants", "発電所"),
  },
  {
    key: "myPowerOsm", file: "my_power_osm.pmtiles", sourceId: "my-power-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 54_647,
    parts: [
      line("my-power-osm-lines-line", "lines", 4, raw("kind"), { lowZoomLine: { zoom: 8, width: 0.5, opacity: 0.6 }, lineWidth: { "power=line": [0.8, 1.8], "power=cable": [0.8, 1.8], "power=minor_line": [0.4, 1] } }),
      point("my-power-osm-plants-circle", "plants", 4, constGetter("plant")),
      point("my-power-osm-substations-circle", "substations", 4, constGetter("substation"), { small: true, lowZoomPoint: { zoom: [4, 10], radius: 0.35, opacity: 0.5, stroke: 0 } }),
      point("my-power-osm-towers-circle", "towers", 7, constGetter("tower"), { small: true, lowZoomPoint: { zoom: [4, 10], radius: 0.25, opacity: 0.4, stroke: 0 } }),
    ],
    cats: [
      cat("plant", ["plant"], "#ef4614", "電廠（power=plant）", "Power plant (power=plant)", "発電所（power=plant）", { radius: 6, parts: ["my-power-osm-plants-circle"] }),
      cat("sub", ["substation"], "#d749c7", "變電所", "Substation", "変電所", { parts: ["my-power-osm-substations-circle"] }),
      cat("hv", ["power=line", "power=cable"], "#2d82ff", "輸電線與電纜", "Transmission line or cable", "送電線・ケーブル", { parts: ["my-power-osm-lines-line"] }),
      cat("minor", ["power=minor_line"], "#00daff", "配電線", "Minor line", "配電線", { parts: ["my-power-osm-lines-line"] }),
      cat("tower", ["tower"], "#94a3b8", "輸電鐵塔（z7 起，預設關）", "Transmission tower (from z7, off by default)", "送電鉄塔（z7 以上・既定は非表示）", { parts: ["my-power-osm-towers-circle"] }),
    ],
    defaultCats: ["plant", "sub", "hv", "minor"],
    title: { props: ["name"], fallback: l3("電力設施", "Power facility", "電力施設") },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, { prop: "plant:source", label: l3("發電來源", "Plant source", "発電源") }, { prop: "plant:output:electricity", label: l3("發電出力", "Output", "出力") }, { prop: "voltage", label: l3("電壓", "Voltage", "電圧") }, { prop: "cables", label: l3("電纜數", "Cables", "ケーブル数") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 電力設施 54,647 筆：電廠 217、變電所 5,049、輸電線 2,958 段、鐵塔 46,423 座；132 kV 約 1,688 段、275 kV 約 772 段、500 kV 約 116 段；鐵塔數量大，預設關閉", "OSM power infrastructure: 54,647 features: 217 plants, 5,049 substations, 2,958 line segments and 46,423 towers; about 1,688 segments at 132 kV, 772 at 275 kV and 116 at 500 kV; towers are off by default because of their number", "OSM 電力施設 54,647 件：発電所 217・変電所 5,049・送電線 2,958 区間・鉄塔 46,423。132 kV 約 1,688 区間・275 kV 約 772 区間・500 kV 約 116 区間。鉄塔は数が多く既定で非表示"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("電力設施", "power infrastructure", "電力施設"),
  },
  {
    key: "myRenewablesOsm", file: "my_renewables_osm.pmtiles", sourceId: "my-renewables-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 660,
    parts: [
      point("my-renewables-osm-generators-circle", "generators", 4, raw("source"), { lowZoomPoint: { zoom: [4, 10], radius: 0.6, opacity: 0.75, stroke: 0 } }),
    ],
    cats: [
      cat("solar", ["solar"], "#ffa41b", "太陽光電", "Solar PV", "太陽光発電"),
      cat("hydro", ["hydro"], "#2d82ff", "水力", "Hydro", "水力", { radius: 5 }),
      cat("wind", ["wind"], "#00daff", "風力", "Wind", "風力", { radius: 5 }),
    ],
    title: { props: ["name"], fallback: l3("再生能源", "Renewable generator", "再生可能エネルギー") },
    fields: [{ prop: "source", label: l3("能源種類", "Source", "エネルギー源") }, { prop: "method", label: l3("發電方式", "Method", "発電方式") }, { prop: "output", label: l3("出力", "Output", "出力") }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM generator:source 標註的再生能源 660 處（太陽光電 650、水力 6、風力 4）；多為屋頂光電，OSM 稀疏，不代表全國裝置量", "OSM generator:source renewables: 660 (solar 650, hydro 6, wind 4); mostly rooftop PV, OSM is sparse and does not represent national installed capacity", "OSM generator:source の再生可能エネルギー 660 か所（太陽光 650・水力 6・風力 4）。多くは屋根置き太陽光で、OSM は疎であり全国の設備量を表さない"), OSM_SPARSE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("再生能源", "renewables", "再生可能エネルギー"),
  },
  {
    key: "myFuelOsm", file: "my_fuel_osm.pmtiles", sourceId: "my-fuel-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 3_936,
    parts: [
      point("my-fuel-osm-fuel-circle", "fuel", 4, raw("brand"), { small: true, lowZoomPoint: { zoom: [4, 10], radius: 0.5, opacity: 0.65, stroke: 0 } }),
    ],
    cats: [
      cat("petronas", ["Petronas", "PETRONAS", "Petronas Taman Fu Yen"], "#0c9743", "Petronas", "Petronas", "Petronas"),
      cat("shell", ["Shell", "SHELL"], "#ffa41b", "Shell", "Shell", "Shell"),
      cat("petron", ["Petron"], "#2d82ff", "Petron", "Petron", "Petron"),
      cat("caltex", ["Caltex", "CALTEX", "caltex"], "#ef4614", "Caltex", "Caltex", "Caltex"),
      cat("bhp", ["BHPetrol", "BHP", "BH Petrol"], "#d749c7", "BHPetrol", "BHPetrol", "BHPetrol"),
    ],
    otherColor: GREY, otherLabel: l3("其他品牌或未填", "Other or not recorded brand", "その他・ブランド未記入"),
    title: { props: ["name"], fallback: l3("加油站", "Fuel station", "ガソリンスタンド") },
    fields: [{ prop: "brand", label: l3("品牌", "Brand", "ブランド") }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, { prop: "diesel", label: l3("柴油", "Diesel", "ディーゼル") }, { prop: "ron95", label: l3("RON95", "RON95", "RON95") }, { prop: "lpg", label: l3("LPG", "LPG", "LPG") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM amenity=fuel 3,936 座；品牌著色（Petronas 約 1,083、Shell 約 984、Petron 約 691、Caltex 約 448、BHPetrol 約 367）", "OSM amenity=fuel: 3,936 stations coloured by brand (Petronas about 1,083, Shell 984, Petron 691, Caltex 448, BHPetrol 367)", "OSM amenity=fuel 3,936 か所。ブランド別に着色（Petronas 約 1,083・Shell 984・Petron 691・Caltex 448・BHPetrol 367）"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("加油站", "fuel stations", "ガソリンスタンド"),
  },
  {
    key: "myEvChargingOsm", file: "my_ev_charging_osm.pmtiles", sourceId: "my-ev-charging-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 231,
    parts: [
      point("my-ev-charging-osm-charging-circle", "charging", 4, raw("kind")),
    ],
    cats: [
      cat("ev", ["amenity=charging_station"], "#0c9743", "電動車充電站", "EV charging station", "EV 充電ステーション"),
    ],
    title: { props: ["name"], fallback: l3("充電站", "Charging station", "充電ステーション") },
    fields: [{ prop: "operator", label: l3("營運者", "Operator", "運営者") }, { prop: "brand", label: l3("品牌", "Brand", "ブランド") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM amenity=charging_station 231 處；OSM 稀疏，官方充電點未收", "OSM amenity=charging_station: 231; OSM is sparse and official charging points are not included", "OSM amenity=charging_station 231 か所。OSM は疎で公式の充電地点は未収録"), OSM_SPARSE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("充電站", "charging stations", "充電ステーション"),
  },
  {
    key: "myOilGasOsm", file: "my_oil_gas_osm.pmtiles", sourceId: "my-oil-gas-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#978fff", count: 171,
    parts: [
      line("my-oil-gas-osm-pipelines-line", "pipelines", 4, raw("substance"), { lineWidth: { "gas": [1, 2], "oil": [1, 2], "fuel": [1, 2] } }),
      point("my-oil-gas-osm-tanks-circle", "tanks", 4, raw("content")),
      point("my-oil-gas-osm-wells-industrial-circle", "wells_industrial", 4, constGetter("well")),
    ],
    cats: [
      cat("gas", ["gas"], "#ffa41b", "天然氣（管線、儲槽）", "Natural gas (pipeline, tank)", "天然ガス（パイプライン・タンク）", { parts: ["my-oil-gas-osm-pipelines-line", "my-oil-gas-osm-tanks-circle"] }),
      cat("oil", ["oil", "fuel"], "#978fff", "石油與油品（管線、儲槽）", "Oil and fuel (pipeline, tank)", "石油・燃料（パイプライン・タンク）", { parts: ["my-oil-gas-osm-pipelines-line", "my-oil-gas-osm-tanks-circle"] }),
      cat("well", ["well"], "#ef4614", "油井、石油設施", "Oil well or facility", "油井・石油施設", { radius: 5, parts: ["my-oil-gas-osm-wells-industrial-circle"] }),
    ],
    title: { props: ["name"], fallback: l3("油氣設施", "Oil and gas facility", "石油ガス施設") },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "substance", label: l3("輸送物質", "Substance", "輸送物質") }, { prop: "content", label: l3("儲存物", "Content", "貯蔵物") }, { prop: "location", label: l3("位置", "Location", "位置") }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 油氣設施 171 筆：儲槽 87、管線 68 段、油井與石油設施 16；OSM 稀疏，Petronas 幹線管網遠多於此", "OSM oil and gas: 171 features: 87 tanks, 68 pipeline segments and 16 wells or facilities; OSM is sparse and the Petronas trunk network is far larger", "OSM 石油ガス施設 171 件：タンク 87・パイプライン 68 区間・油井等 16。OSM は疎で、Petronas の幹線網ははるかに大きい"), OSM_SPARSE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("油氣設施", "oil and gas", "石油ガス施設"),
  },
  {
    key: "myDistrictCrops", file: "my_district_crops.pmtiles", sourceId: "my-district-crops", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 160,
    parts: [
      fill("my-district-crops-district-fill", "district", 4, bandGetter("ha_industrial_crops", [50, 200, 750, 1750], ["c0", "c1", "c2", "c3", "c4"]), { fillOpacity: 0.65 }),
    ],
    cats: [
      cat("c0", ["c0"], "#d9f0a3", "<50 ha", "<50 ha", "<50 ha"),
      cat("c1", ["c1"], "#addd8e", "50–200 ha", "50–200 ha", "50–200 ha"),
      cat("c2", ["c2"], "#78c679", "200–750 ha", "200–750 ha", "200–750 ha"),
      cat("c3", ["c3"], "#31a354", "750–1,750 ha", "750–1,750 ha", "750–1,750 ha"),
      cat("c4", ["c4"], "#006837", "≥1,750 ha", "≥1,750 ha", "≥1,750 ha"),
      cat("nodata", ["nodata"], "#6b7280", "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）"),
    ],
    legendTitleNote: l3("工業作物（含油棕、橡膠）種植面積（公頃，DOSM 最新年）", "Industrial crop planted area (incl. oil palm, rubber; ha, DOSM latest year)", "工芸作物の植栽面積（アブラヤシ・ゴム含む、ha、DOSM 最新年）"),
    title: { props: ["dt_name"], fallback: l3("district", "District", "ディストリクト") },
    fields: [{ prop: "ha_industrial_crops", label: l3("工業作物", "Industrial crops", "工芸作物"), kind: "num", unit: "ha", digits: 0 }, { prop: "ha_fruit", label: l3("水果", "Fruit", "果樹"), kind: "num", unit: "ha", digits: 0 }, { prop: "ha_vegetables", label: l3("蔬菜", "Vegetables", "野菜"), kind: "num", unit: "ha", digits: 0 }, { prop: "ha_cash_crops", label: l3("經濟作物", "Cash crops", "換金作物"), kind: "num", unit: "ha", digits: 0 }, { prop: "ha_herbs", label: l3("香草與藥草", "Herbs", "ハーブ"), kind: "num", unit: "ha", digits: 0 }, { prop: "ha_spices", label: l3("香料", "Spices", "香辛料"), kind: "num", unit: "ha", digits: 0 }, { prop: "st_name", label: l3("州", "State", "州") }],
    legendNotes: [l3("DOSM 各 district 依作物大類加總的種植面積（2024，單位依 DOSM 欄位推定為公頃）；著色用工業作物，其餘大類在 popup；155/160 個 district 有資料，缺值不補 0", "DOSM planted area by district and crop group (2024, unit assumed to be hectares from the DOSM field); the colour shows industrial crops, other groups are in the popup; 155 of 160 districts have data, missing values are not set to 0", "DOSM ディストリクト別・作物大分類の植栽面積（2024、単位は DOSM 欄から ha と推定）。色は工芸作物、他の分類はポップアップ。155/160 ディストリクトにデータあり、欠損は 0 にしない")],
    popupNotes: [],
    sourceOrg: "© Department of Statistics Malaysia（DOSM，經 data.gov.my）", sourceUrl: "https://api.data.gov.my/data-catalogue/?id=crops_district_area&limit=400000",
    license: CCBY4, fetchedAt: MY_FETCHED_AT, opacity: 0.65, loading: loading("作物面積", "crop area", "作物面積"),
  },
  {
    key: "myFarmlandOsm", file: "my_farmland_osm.pmtiles", sourceId: "my-farmland-osm", srcMinzoom: 4, srcMaxzoom: 12, color: "#0c9743", count: 13_582,
    parts: [
      fill("my-farmland-osm-farmland-fill", "farmland", 4, raw("kind"), { fillOpacity: 0.3, lowZoomHalo: { maxzoom: 8 } }),
    ],
    cats: [
      cat("orchard", ["landuse=orchard"], "#0c9743", "果園、種植園（多為油棕）", "Orchard or plantation (mostly oil palm)", "果樹園・プランテーション（多くはアブラヤシ）"),
      cat("farmland", ["landuse=farmland", "crop=rice"], "#ffa41b", "農田、稻田", "Farmland, paddy", "農地・水田"),
      cat("green", ["landuse=greenhouse_horticulture", "landuse=vineyard"], "#00daff", "溫室、葡萄園", "Greenhouse, vineyard", "温室・ブドウ園"),
      cat("yard", ["landuse=farmyard", "crop=poultry", "landuse=plantation"], "#978fff", "農場院落、家禽場、其他種植園", "Farmyard, poultry, other plantation", "農場敷地・養鶏・その他"),
    ],
    otherColor: GREY, otherLabel: l3("其他或未填", "Other or not recorded", "その他・未記入"),
    title: { props: ["name"], fallback: l3("農地", "Farmland", "農地"), fallbackBy: { prop: "kind", map: { "landuse=orchard": l3("果園", "Orchard", "果樹園"), "landuse=farmland": l3("農田", "Farmland", "農地"), "crop=rice": l3("稻田", "Rice paddy", "水田"), "landuse=greenhouse_horticulture": l3("溫室園藝", "Greenhouse horticulture", "温室園芸"), "landuse=vineyard": l3("葡萄園", "Vineyard", "ブドウ園"), "landuse=farmyard": l3("農場院落", "Farmyard", "農場の敷地"), "crop=poultry": l3("家禽場", "Poultry", "養鶏場"), "landuse=plantation": l3("種植園", "Plantation", "プランテーション") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "produce", label: l3("產物", "Produce", "産物") }, { prop: "trees", label: l3("樹種", "Trees", "樹種") }, { prop: "crop", label: l3("作物", "Crop", "作物") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 農地 13,582 面（果園 8,084、農田 5,434、溫室 53 等）；produce、trees、crop 欄僅少數有填（油棕 5,694 筆最多）；覆蓋不完整", "OSM farmland: 13,582 polygons (orchards 8,084, farmland 5,434, greenhouses 53 and others); produce, trees and crop are filled for few features (oil palm 5,694 is the largest); coverage is incomplete", "OSM 農地 13,582 面（果樹園 8,084・農地 5,434・温室 53 ほか）。produce・trees・crop は少数のみ記入（アブラヤシ 5,694 が最多）。網羅は不完全"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, opacity: 0.7, loading: loading("農地", "farmland", "農地"),
  },
  {
    key: "myLivestockOsm", file: "my_livestock_osm.pmtiles", sourceId: "my-livestock-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 933,
    parts: [
      fill("my-livestock-osm-farmyards-yard-fill", "farmyards", 4, raw("kind"), { fillOpacity: 0.35 }),
      fill("my-livestock-osm-buildings-fill", "buildings", 4, raw("kind"), { fillOpacity: 0.6 }),
    ],
    cats: [
      cat("bld", ["building=farm_auxiliary", "building=barn", "building=farm", "building=stable", "building=cowshed"], "#ffa41b", "農場附屬建物、畜舍", "Farm buildings and sheds", "農場付属建物・畜舎", { parts: ["my-livestock-osm-buildings-fill"] }),
      cat("yard", ["landuse=farmyard"], "#978fff", "農場院落", "Farmyard", "農場の敷地", { parts: ["my-livestock-osm-farmyards-yard-fill"] }),
    ],
    title: { props: ["name"], fallback: l3("畜牧設施", "Livestock facility", "畜産施設"), fallbackBy: { prop: "kind", map: { "building=farm_auxiliary": l3("農場附屬建物", "Farm auxiliary building", "農場付属建物"), "building=barn": l3("穀倉、畜舍", "Barn", "納屋"), "building=farm": l3("農舍", "Farm building", "農家"), "building=stable": l3("馬廄", "Stable", "馬小屋"), "building=cowshed": l3("牛舍", "Cowshed", "牛舎"), "landuse=farmyard": l3("農場院落", "Farmyard", "農場の敷地") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 畜牧相關 933 面：農場院落 588、農場附屬建物與畜舍 345；OSM 稀疏，不代表全國畜牧場數量", "OSM livestock-related: 933 polygons: 588 farmyards and 345 farm buildings and sheds; OSM is sparse and does not represent the national number of farms", "OSM 畜産関連 933 面：農場敷地 588・農場付属建物と畜舎 345。OSM は疎で全国の農場数を表さない"), l3("全國縮放看不到，放大到城市層級（約 z9 以上）才顯示", "Not visible at country zoom; zoom in to city level (about z9 or higher) to see it", "国全体のズームでは見えません。市街地レベル（約 z9 以上）に拡大すると表示されます"), OSM_SPARSE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, opacity: 0.7, loading: loading("畜牧設施", "livestock", "畜産施設"),
  },
  {
    key: "myAquacultureOsm", file: "my_aquaculture_osm.pmtiles", sourceId: "my-aquaculture-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 1_438,
    parts: [
      fill("my-aquaculture-osm-areas-fill", "areas", 4, constGetter("aqua"), { fillOpacity: 0.5 }),
    ],
    cats: [
      cat("aqua", ["aqua"], "#00daff", "水產養殖場（landuse=aquaculture）", "Aquaculture site (landuse=aquaculture)", "水産養殖場（landuse=aquaculture）"),
    ],
    title: { props: ["name"], fallback: l3("養殖場", "Aquaculture site", "養殖場") },
    fields: [{ prop: "aquaculture", label: l3("養殖種類", "Species group", "養殖種類") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM landuse=aquaculture 1,438 面；養殖種類僅 29 筆有填（魚 27、蝦 1、藻 1）", "OSM landuse=aquaculture: 1,438 polygons; the species group is recorded for only 29 (fish 27, shrimp 1, algae 1)", "OSM landuse=aquaculture 1,438 面。養殖種類は 29 件のみ記入（魚 27・エビ 1・藻 1）"), l3("全國縮放看不到，放大到城市層級（約 z9 以上）才顯示", "Not visible at country zoom; zoom in to city level (about z9 or higher) to see it", "国全体のズームでは見えません。市街地レベル（約 z9 以上）に拡大すると表示されます"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, opacity: 0.7, loading: loading("養殖場", "aquaculture", "養殖場"),
  },
  {
    key: "myStateAquaculture", file: "my_state_aquaculture.pmtiles", sourceId: "my-state-aquaculture", srcMinzoom: 4, srcMaxzoom: 14, color: "#2ca25f", count: 16,
    parts: [
      fill("my-state-aquaculture-state-fill", "state", 4, bandGetter("prod_total", [500, 5000, 15000, 50000], ["q0", "q1", "q2", "q3", "q4"]), { fillOpacity: 0.65 }),
    ],
    cats: [
      cat("q0", ["q0"], "#ccece6", "<500 噸", "<500 t", "<500 t"),
      cat("q1", ["q1"], "#99d8c9", "500–5,000 噸", "500–5,000 t", "500–5,000 t"),
      cat("q2", ["q2"], "#66c2a4", "5,000–15,000 噸", "5,000–15,000 t", "5,000–15,000 t"),
      cat("q3", ["q3"], "#2ca25f", "15,000–50,000 噸", "15,000–50,000 t", "15,000–50,000 t"),
      cat("q4", ["q4"], "#006d2c", "≥50,000 噸", "≥50,000 t", "≥50,000 t"),
      cat("nodata", ["nodata"], "#6b7280", "未涵蓋（不是 0）", "Not covered (not zero)", "未収録（0 ではない）"),
    ],
    legendTitleNote: l3("養殖漁業年產量（噸，DOSM 最新年）", "Aquaculture output (tonnes, DOSM latest year)", "養殖漁業の年間生産量（トン、DOSM 最新年）"),
    title: { props: ["st_name"], fallback: l3("州", "State", "州") },
    fields: [{ prop: "prod_total", label: l3("總產量", "Total", "総生産量"), kind: "num", unit: l3("噸", "t", "t"), digits: 0 }, { prop: "prod_freshwater_total", label: l3("淡水養殖小計", "Freshwater total", "淡水養殖小計"), kind: "num", unit: l3("噸", "t", "t"), digits: 0 }, { prop: "prod_brackish_total", label: l3("鹹淡水養殖小計", "Brackish total", "汽水養殖小計"), kind: "num", unit: l3("噸", "t", "t"), digits: 0 }, { prop: "prod_molluscs", label: l3("貝類", "Molluscs", "貝類"), kind: "num", unit: l3("噸", "t", "t"), digits: 0 }, { prop: "prod_seaweed", label: l3("海藻", "Seaweed", "海藻"), kind: "num", unit: l3("噸", "t", "t"), digits: 0 }],
    legendNotes: [l3("DOSM 各州依養殖系統的產量（噸），只到州級；*_total 為小計不可再加總；16 州中 15 州有值", "DOSM aquaculture output by state and system (tonnes), state level only; *_total fields are subtotals and must not be summed again; 15 of 16 states have values", "DOSM 州別・養殖方式別の生産量（トン）、州レベルのみ。*_total は小計で再合算しない。16 州中 15 州に値あり")],
    popupNotes: [],
    sourceOrg: "© Department of Statistics Malaysia（DOSM，經 data.gov.my）", sourceUrl: "https://api.data.gov.my/data-catalogue/?id=aquaculture_production&limit=100000",
    license: CCBY4, fetchedAt: MY_FETCHED_AT, opacity: 0.65, loading: loading("養殖產量", "aquaculture output", "養殖生産量"),
  },
  {
    key: "myAnimalOsm", file: "my_animal_osm.pmtiles", sourceId: "my-animal-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 616,
    parts: [
      point("my-animal-osm-animal-circle", "animal", 4, raw("kind"), { lowZoomPoint: { zoom: [4, 10], radius: 0.6, opacity: 0.75, stroke: 0 } }),
    ],
    cats: [
      cat("shelter", ["amenity=animal_shelter", "amenity=animal_boarding", "amenity=animal_breeding"], "#ef4614", "收容所、寄宿、繁殖場", "Shelter, boarding, breeding", "保護施設・ホテル・繁殖", { radius: 5 }),
      cat("vet", ["amenity=veterinary"], "#00daff", "獸醫", "Veterinary", "動物病院"),
      cat("shop", ["shop=pet", "shop=pet_grooming"], "#ffa41b", "寵物店、寵物美容", "Pet shop, grooming", "ペットショップ・トリミング"),
    ],
    title: { props: ["name"], fallback: l3("動物設施", "Animal facility", "動物関連施設"), fallbackBy: { prop: "kind", map: { "amenity=animal_shelter": l3("動物收容所", "Animal shelter", "動物保護施設"), "amenity=animal_boarding": l3("寵物寄宿", "Animal boarding", "ペットホテル"), "amenity=animal_breeding": l3("動物繁殖場", "Animal breeding", "動物繁殖施設"), "amenity=veterinary": l3("獸醫", "Veterinary", "動物病院"), "shop=pet": l3("寵物店", "Pet shop", "ペットショップ"), "shop=pet_grooming": l3("寵物美容", "Pet grooming", "ペットトリミング") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 寵物店 372、獸醫 156、美容 40、寄宿 24、收容所 21、繁殖場 4，共 616 處（已合併同座標同名）", "OSM pet shops 372, vets 156, grooming 40, boarding 24, shelters 21 and breeders 4: 616 in total (same-name same-coordinate duplicates merged)", "OSM ペットショップ 372・動物病院 156・トリミング 40・ホテル 24・保護施設 21・繁殖 4、計 616（同座標同名は統合）"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("動物設施", "animal facilities", "動物関連施設"),
  },
  {
    key: "myPublicFacilitiesOsm", file: "my_public_facilities_osm.pmtiles", sourceId: "my-public-facilities-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 2_600,
    parts: [
      point("my-public-facilities-osm-facilities-circle", "facilities", 4, raw("kind"), { lowZoomPoint: { zoom: [4, 10], radius: 0.5, opacity: 0.65, stroke: 0 } }),
    ],
    cats: [
      cat("wc", ["amenity=toilets"], "#00daff", "公廁", "Public toilet", "公衆トイレ"),
      cat("water", ["amenity=drinking_water"], "#2d82ff", "飲水點", "Drinking water", "飲料水"),
      cat("bin", ["amenity=waste_basket"], "#94a3b8", "垃圾桶", "Waste basket", "ごみ箱"),
    ],
    title: { props: ["name"], fallback: l3("公共設施", "Public facility", "公共施設"), fallbackBy: { prop: "kind", map: { "amenity=toilets": l3("公廁", "Public toilet", "公衆トイレ"), "amenity=drinking_water": l3("飲水點", "Drinking water", "飲料水"), "amenity=waste_basket": l3("垃圾桶", "Waste basket", "ごみ箱") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "fee", label: l3("收費", "Fee", "料金") }, { prop: "wheelchair", label: l3("輪椅可進入", "Wheelchair access", "車椅子対応") }, { prop: "access", label: l3("開放對象", "Access", "利用条件") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 公廁 1,922、飲水點 413、垃圾桶 265，共 2,600 處；收費、輪椅可進入等欄位多數未填", "OSM toilets 1,922, drinking water 413 and waste baskets 265: 2,600 in total; fee and wheelchair fields are mostly not recorded", "OSM 公衆トイレ 1,922・飲料水 413・ごみ箱 265、計 2,600。料金・車椅子対応欄は大半が未記入"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("公共設施", "public facilities", "公共施設"),
  },
  {
    key: "myServicesOsm", file: "my_services_osm.pmtiles", sourceId: "my-services-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 8_515,
    parts: [
      point("my-services-osm-services-circle", "services", 4, raw("kind"), { small: true, lowZoomPoint: { zoom: [4, 10], radius: 0.35, opacity: 0.5, stroke: 0 } }),
    ],
    cats: [
      cat("conv", ["shop=convenience"], "#ffa41b", "便利商店", "Convenience store", "コンビニ"),
      cat("cc", ["amenity=community_centre"], "#978fff", "社區中心", "Community centre", "コミュニティセンター"),
      cat("po", ["amenity=post_office"], "#ef4614", "郵局", "Post office", "郵便局", { radius: 5 }),
      cat("pb", ["amenity=post_box"], "#94a3b8", "郵筒", "Post box", "ポスト"),
    ],
    title: { props: ["name"], fallback: l3("民生設施", "Service", "生活施設"), fallbackBy: { prop: "kind", map: { "shop=convenience": l3("便利商店", "Convenience store", "コンビニ"), "amenity=community_centre": l3("社區中心", "Community centre", "コミュニティセンター"), "amenity=post_office": l3("郵局", "Post office", "郵便局"), "amenity=post_box": l3("郵筒", "Post box", "ポスト") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "brand", label: l3("品牌", "Brand", "ブランド") }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 便利商店 5,831（7-Eleven 約 1,647、KK Super Mart 約 519、FamilyMart 約 282）、社區中心 1,665、郵局 834、郵筒 187，共 8,515 處", "OSM convenience stores 5,831 (7-Eleven about 1,647, KK Super Mart 519, FamilyMart 282), community centres 1,665, post offices 834 and post boxes 187: 8,515 in total", "OSM コンビニ 5,831（7-Eleven 約 1,647・KK Super Mart 519・FamilyMart 282）・コミュニティセンター 1,665・郵便局 834・ポスト 187、計 8,515"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("民生設施", "services", "生活施設"),
  },
  {
    key: "myFinanceOsm", file: "my_finance_osm.pmtiles", sourceId: "my-finance-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 3_624,
    parts: [
      point("my-finance-osm-finance-circle", "finance", 4, raw("kind"), { small: true, lowZoomPoint: { zoom: [4, 10], radius: 0.5, opacity: 0.65, stroke: 0 } }),
    ],
    cats: [
      cat("bank", ["amenity=bank"], "#ffa41b", "銀行", "Bank", "銀行", { radius: 5 }),
      cat("atm", ["amenity=atm"], "#00daff", "提款機", "ATM", "ATM"),
    ],
    title: { props: ["name"], fallback: l3("金融設施", "Financial facility", "金融施設"), fallbackBy: { prop: "kind", map: { "amenity=bank": l3("銀行", "Bank", "銀行"), "amenity=atm": l3("提款機", "ATM", "ATM") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, { prop: "brand", label: l3("品牌", "Brand", "ブランド") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 銀行 2,471、提款機 1,154，共 3,624 處（已合併同座標同名）", "OSM banks 2,471 and ATMs 1,154: 3,624 in total (same-name same-coordinate duplicates merged)", "OSM 銀行 2,471・ATM 1,154、計 3,624（同座標同名は統合）"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("銀行與提款機", "banks and ATMs", "銀行・ATM"),
  },
  {
    key: "myCommTowersOsm", file: "my_comm_towers_osm.pmtiles", sourceId: "my-comm-towers-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 1_138,
    parts: [
      point("my-comm-towers-osm-towers-circle", "towers", 4, raw("kind"), { lowZoomPoint: { zoom: [4, 10], radius: 0.6, opacity: 0.75, stroke: 0 } }),
    ],
    cats: [
      cat("comm", ["man_made=communications_tower"], "#d749c7", "通訊塔", "Communications tower", "通信塔", { radius: 5 }),
      cat("tower", ["man_made=tower"], "#978fff", "塔", "Tower", "塔"),
      cat("mast", ["man_made=mast"], "#ffa41b", "桅杆", "Mast", "マスト"),
    ],
    title: { props: ["name"], fallback: l3("通訊塔", "Tower", "塔"), fallbackBy: { prop: "kind", map: { "man_made=communications_tower": l3("通訊塔", "Communications tower", "通信塔"), "man_made=tower": l3("塔", "Tower", "塔"), "man_made=mast": l3("桅杆", "Mast", "マスト") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "tower_type", label: l3("塔類型", "Tower type", "塔の種類") }, { prop: "mobile", label: l3("行動通訊", "Mobile network", "携帯通信") }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, { prop: "height", label: l3("高度", "Height", "高さ") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 塔 553、桅杆 465、通訊塔 120，共 1,138 座；OSM 稀疏，不代表全國基地台數量", "OSM towers 553, masts 465 and communications towers 120: 1,138 in total; OSM is sparse and does not represent the national number of cell sites", "OSM 塔 553・マスト 465・通信塔 120、計 1,138。OSM は疎で全国の基地局数を表さない"), OSM_SPARSE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("通訊塔", "communication towers", "通信塔"),
  },
  {
    key: "myFactoriesOsm", file: "my_factories_osm.pmtiles", sourceId: "my-factories-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#978fff", count: 1_731,
    parts: [
      point("my-factories-osm-works-circle", "works", 4, constGetter("works"), { lowZoomPoint: { zoom: [4, 10], radius: 0.5, opacity: 0.65, stroke: 0 } }),
    ],
    cats: [
      cat("works", ["works"], "#978fff", "工廠、工業設施（man_made=works）", "Factory or works (man_made=works)", "工場・工業施設（man_made=works）"),
    ],
    title: { props: ["name"], fallback: l3("工廠", "Factory", "工場") },
    fields: [{ prop: "product", label: l3("產品", "Product", "製品") }, { prop: "industrial", label: l3("工業類型", "Industrial type", "工業種別") }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM man_made=works 1,731 處；多數未填產品與營運者，OSM 稀疏", "OSM man_made=works: 1,731; product and operator are mostly not recorded and OSM is sparse", "OSM man_made=works 1,731 か所。製品・運営者は大半が未記入で、OSM は疎"), OSM_SPARSE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("工廠", "factories", "工場"),
  },
  {
    key: "myIndustrialLandOsm", file: "my_industrial_land_osm.pmtiles", sourceId: "my-industrial-land-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#64748b", count: 4_413,
    parts: [
      fill("my-industrial-land-osm-industrial-fill", "industrial", 4, constGetter("ind"), { fillOpacity: 0.3, lowZoomHalo: { maxzoom: 9 } }),
    ],
    cats: [
      cat("ind", ["ind"], "#64748b", "工業用地（landuse=industrial）", "Industrial land (landuse=industrial)", "工業用地（landuse=industrial）"),
    ],
    title: { props: ["name"], fallback: l3("工業用地", "Industrial land", "工業用地") },
    fields: [{ prop: "industrial", label: l3("工業類型", "Industrial type", "工業種別") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM landuse=industrial 4,413 面（工業區、港區倉儲等）；用途分類多數未填", "OSM landuse=industrial: 4,413 polygons (industrial estates, port storage and others); the use type is mostly not recorded", "OSM landuse=industrial 4,413 面（工業団地・港湾倉庫など）。用途分類は大半が未記入"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, opacity: 0.7, loading: loading("工業用地", "industrial land", "工業用地"),
  },
  {
    key: "myMiningMaus", file: "my_mining_maus.pmtiles", sourceId: "my-mining-maus", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 118,
    parts: [
      fill("my-mining-maus-mining-fill", "mining", 4, constGetter("mine"), { fillOpacity: 0.55, lowZoomHalo: { maxzoom: 9 } }),
    ],
    cats: [
      cat("mine", ["mine"], "#ef4614", "衛星判釋採礦區（錫礦池、採石、露天礦）", "Satellite-derived mining area (tin pools, quarries, open pits)", "衛星判読の鉱山域（錫鉱池・採石・露天掘り）"),
    ],
    title: { props: ["name"], fallback: l3("採礦區", "Mining area", "鉱山域") },
    fields: [{ prop: "area_km2", label: l3("面積", "Area", "面積"), kind: "area" }, ...LOC_FIELDS],
    legendNotes: [l3("Maus 等 2022 全球礦區多邊形（v2）馬來西亞段 118 面；衛星判釋產品，非官方許可範圍；CC BY-SA 4.0，須相同方式分享", "Maus et al. 2022 global mining polygons (v2), Malaysia part: 118 polygons; a satellite-derived product, not official permit areas; CC BY-SA 4.0, share-alike", "Maus ほか 2022 全球鉱山ポリゴン（v2）のマレーシア部分 118 面。衛星判読の産物で公式の許可範囲ではない。CC BY-SA 4.0（継承）")],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: "© Maus et al. 2022, Global-scale mining polygons (Version 2), PANGAEA 942325（CC BY-SA 4.0）", sourceUrl: "https://download.pangaea.de/dataset/942325/files/global_mining_polygons_v2.gpkg",
    license: CCBYSA4, fetchedAt: MY_FETCHED_AT, opacity: 0.7, loading: loading("採礦區", "mining areas", "鉱山域"),
  },
  {
    key: "myQuarriesOsm", file: "my_quarries_osm.pmtiles", sourceId: "my-quarries-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 262,
    parts: [
      fill("my-quarries-osm-areas-fill", "areas", 4, constGetter("quarry"), { fillOpacity: 0.5 }),
      point("my-quarries-osm-points-circle", "points", 4, constGetter("qpt")),
    ],
    cats: [
      cat("quarry", ["quarry"], "#ffa41b", "採石場（面）", "Quarry (area)", "採石場（面）", { parts: ["my-quarries-osm-areas-fill"] }),
      cat("qpt", ["qpt"], "#ef4614", "礦井、橫坑、採石場代表點", "Mine shaft, adit or quarry point", "竪坑・横坑・採石場代表点", { radius: 5, parts: ["my-quarries-osm-points-circle"] }),
    ],
    title: { props: ["name"], fallback: l3("採石場", "Quarry", "採石場") },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "resource", label: l3("礦產", "Resource", "鉱物") }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 採石場 256 面與礦井、橫坑、代表點 6 處；礦產欄 67 筆有填（骨材 43、鋁土 11、石灰岩 4 等）", "OSM quarries: 256 polygons and 6 shaft, adit or quarry points; the resource field is filled for 67 (aggregate 43, bauxite 11, limestone 4 and others)", "OSM 採石場 256 面と竪坑・横坑・代表点 6。鉱物欄は 67 件に記入（骨材 43・ボーキサイト 11・石灰岩 4 ほか）"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, opacity: 0.7, loading: loading("採石場", "quarries", "採石場"),
  },
  {
    key: "myEducationOsm", file: "my_education_osm_v2.pmtiles", sourceId: "my-education-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 9_418,
    parts: [
      point("my-education-osm-schools-circle", "schools", 4, raw("kind"), { small: true, lowZoomPoint: { zoom: [4, 10], radius: 0.35, opacity: 0.5, stroke: 0 } }),
    ],
    cats: [
      cat("school", ["amenity=school"], "#ffa41b", "學校", "School", "学校"),
      cat("college", ["amenity=college"], "#00daff", "學院", "College", "カレッジ", { radius: 5 }),
      cat("uni", ["amenity=university"], "#d749c7", "大學", "University", "大学", { radius: 6 }),
    ],
    title: { props: ["name"], fallback: l3("學校", "School", "学校"), fallbackBy: { prop: "kind", map: { "amenity=school": l3("學校", "School", "学校"), "amenity=college": l3("學院", "College", "カレッジ"), "amenity=university": l3("大學", "University", "大学") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, { prop: "operator_type", label: l3("營運類型", "Operator type", "運営種別") }, { prop: "isced", label: l3("ISCED 學制", "ISCED level", "ISCED 段階") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 學校 8,388、學院 710、大學 321，共 9,418 處（已合併同座標同名）；ISCED 學制欄僅少數有填", "OSM schools 8,388, colleges 710 and universities 321: 9,418 in total (same-name same-coordinate duplicates merged); the ISCED field is filled for few", "OSM 学校 8,388・カレッジ 710・大学 321、計 9,418（同座標同名は統合）。ISCED 欄は少数のみ記入"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("學校", "schools", "学校"),
  },
  {
    key: "myCampusesOsm", file: "my_campuses_osm.pmtiles", sourceId: "my-campuses-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 7_987,
    parts: [
      fill("my-campuses-osm-campuses-fill", "campuses", 4, raw("kind"), { fillOpacity: 0.35 }),
    ],
    cats: [
      cat("school", ["amenity=school"], "#ffa41b", "學校校地", "School grounds", "学校敷地"),
      cat("college", ["amenity=college"], "#00daff", "學院校地", "College grounds", "カレッジ敷地"),
      cat("uni", ["amenity=university"], "#d749c7", "大學校地", "University grounds", "大学敷地"),
      cat("edu", ["landuse=education"], "#978fff", "教育用地", "Education land", "教育用地"),
    ],
    title: { props: ["name"], fallback: l3("校地", "Campus", "キャンパス"), fallbackBy: { prop: "kind", map: { "amenity=school": l3("學校", "School", "学校"), "amenity=college": l3("學院", "College", "カレッジ"), "amenity=university": l3("大學", "University", "大学"), "landuse=education": l3("教育用地", "Education land", "教育用地") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 校地面 7,987 筆（學校 7,141、學院 466、大學 212、教育用地 168）", "OSM campus polygons: 7,987 (schools 7,141, colleges 466, universities 212, education land 168)", "OSM キャンパス面 7,987 件（学校 7,141・カレッジ 466・大学 212・教育用地 168）"), l3("全國縮放看不到，放大到城市層級（約 z9 以上）才顯示", "Not visible at country zoom; zoom in to city level (about z9 or higher) to see it", "国全体のズームでは見えません。市街地レベル（約 z9 以上）に拡大すると表示されます"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, opacity: 0.7, loading: loading("校地", "campuses", "キャンパス"),
  },
  {
    key: "myChildcareOsm", file: "my_childcare_osm.pmtiles", sourceId: "my-childcare-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 1_462,
    parts: [
      point("my-childcare-osm-childcare-circle", "childcare", 4, raw("kind"), { lowZoomPoint: { zoom: [4, 10], radius: 0.6, opacity: 0.75, stroke: 0 } }),
    ],
    cats: [
      cat("kg", ["amenity=kindergarten"], "#d749c7", "幼兒園", "Kindergarten", "幼稚園"),
      cat("prep", ["amenity=prep_school"], "#978fff", "預備學校", "Prep school", "準備学校"),
      cat("care", ["amenity=childcare"], "#00daff", "托育", "Childcare", "保育施設"),
    ],
    title: { props: ["name"], fallback: l3("幼兒園", "Kindergarten", "幼稚園"), fallbackBy: { prop: "kind", map: { "amenity=kindergarten": l3("幼兒園", "Kindergarten", "幼稚園"), "amenity=prep_school": l3("預備學校", "Prep school", "準備学校"), "amenity=childcare": l3("托育", "Childcare", "保育施設") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 幼兒園 1,151、預備學校 186、托育 125，共 1,462 處", "OSM kindergartens 1,151, prep schools 186 and childcare 125: 1,462 in total", "OSM 幼稚園 1,151・準備学校 186・保育 125、計 1,462"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("幼兒園與托育", "kindergartens", "幼稚園・保育"),
  },
  {
    key: "myHealthOsm", file: "my_health_osm.pmtiles", sourceId: "my-health-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 5_825,
    parts: [
      point("my-health-osm-health-circle", "health", 4, raw("kind"), { small: true, lowZoomPoint: { zoom: [4, 10], radius: 0.35, opacity: 0.5, stroke: 0 } }),
    ],
    cats: [
      cat("hospital", ["amenity=hospital", "healthcare=hospital"], "#ef4614", "醫院", "Hospital", "病院", { radius: 6 }),
      cat("clinic", ["amenity=clinic", "healthcare=clinic", "healthcare=centre"], "#ffa41b", "診所、醫療中心", "Clinic or health centre", "診療所・保健センター"),
      cat("doctors", ["amenity=doctors", "healthcare=doctor"], "#00daff", "醫師診間", "Doctors", "医院"),
      cat("dentist", ["amenity=dentist", "healthcare=dentist"], "#978fff", "牙醫", "Dentist", "歯科"),
      cat("pharm", ["amenity=pharmacy", "healthcare=pharmacy"], "#0c9743", "藥局", "Pharmacy", "薬局"),
      cat("lab", ["healthcare=laboratory"], "#d749c7", "檢驗所", "Laboratory", "検査機関"),
    ],
    title: { props: ["name"], fallback: l3("醫療院所", "Health facility", "医療機関"), fallbackBy: { prop: "kind", map: { "amenity=hospital": l3("醫院", "Hospital", "病院"), "healthcare=hospital": l3("醫院", "Hospital", "病院"), "amenity=clinic": l3("診所", "Clinic", "診療所"), "healthcare=clinic": l3("診所", "Clinic", "診療所"), "healthcare=centre": l3("醫療中心", "Health centre", "保健センター"), "amenity=doctors": l3("醫師診間", "Doctors", "医院"), "healthcare=doctor": l3("醫師診間", "Doctor", "医院"), "amenity=dentist": l3("牙醫", "Dentist", "歯科"), "healthcare=dentist": l3("牙醫", "Dentist", "歯科"), "amenity=pharmacy": l3("藥局", "Pharmacy", "薬局"), "healthcare=pharmacy": l3("藥局", "Pharmacy", "薬局"), "healthcare=laboratory": l3("檢驗所", "Laboratory", "検査機関") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "healthcare", label: l3("醫療類型（原文）", "Healthcare type (original)", "医療種別（原文）") }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, { prop: "operator_type", label: l3("營運類型", "Operator type", "運営種別") }, { prop: "emergency", label: l3("急診", "Emergency", "救急") }, { prop: "speciality", label: l3("專科", "Speciality", "診療科") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 醫療院所 5,825 處（診所 3,040、藥局 1,400、牙醫 579、醫院 488、診間 232、檢驗所 52 等；已合併同座標同名）；政府醫院約 346 處有標營運類型", "OSM health facilities: 5,825 (clinics 3,040, pharmacies 1,400, dentists 579, hospitals 488, doctors 232, laboratories 52 and others; same-name same-coordinate duplicates merged); about 346 government facilities carry an operator type", "OSM 医療機関 5,825 か所（診療所 3,040・薬局 1,400・歯科 579・病院 488・医院 232・検査機関 52 ほか。同座標同名は統合）。運営種別は政府系約 346 件に記入"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("醫療院所", "health facilities", "医療機関"),
  },
  {
    key: "mySocialOsm", file: "my_social_osm.pmtiles", sourceId: "my-social-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 1_914,
    parts: [
      point("my-social-osm-social-circle", "social", 4, raw("social_facility"), { lowZoomPoint: { zoom: [4, 10], radius: 0.5, opacity: 0.65, stroke: 0 } }),
    ],
    cats: [
      cat("elder", ["nursing_home", "assisted_living"], "#978fff", "護理之家、輔助生活", "Nursing home, assisted living", "介護施設・サービス付き住宅", { radius: 5 }),
      cat("group", ["group_home", "shelter", "day_care", "orphanage", "outreach", "healthcare", "care"], "#d749c7", "團體家屋、庇護、日照、孤兒院等", "Group home, shelter, day care, orphanage and others", "グループホーム・シェルター・デイケア・孤児院ほか"),
      cat("rehab", ["drug_rehabilitation"], "#ef4614", "戒癮機構", "Drug rehabilitation", "薬物依存治療施設"),
      cat("food", ["food_bank", "soup_kitchen;shelter"], "#ffa41b", "食物銀行、施餐", "Food bank, soup kitchen", "フードバンク・炊き出し"),
    ],
    otherColor: GREY, otherLabel: l3("社區中心與其他", "Community centre and other", "コミュニティセンター・その他"),
    title: { props: ["name"], fallback: l3("社福據點", "Social facility", "福祉施設") },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "social_facility", label: l3("社福類型（原文）", "Social facility (original)", "福祉種別（原文）") }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 社區中心 1,665 與社福設施 249，共 1,914 處；未歸入長照或社福類型者歸「社區中心與其他」", "OSM community centres 1,665 and social facilities 249: 1,914 in total; those without a care or social type fall under \"Community centre and other\"", "OSM コミュニティセンター 1,665・福祉施設 249、計 1,914。介護・福祉種別のないものは「コミュニティセンター・その他」"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("社福據點", "social facilities", "福祉施設"),
  },
  {
    key: "myPoliceOsm", file: "my_police_osm.pmtiles", sourceId: "my-police-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 1_020,
    parts: [
      point("my-police-osm-police-circle", "police", 4, raw("kind"), { lowZoomPoint: { zoom: [4, 10], radius: 0.6, opacity: 0.75, stroke: 0 } }),
    ],
    cats: [
      cat("police", ["amenity=police"], "#2d82ff", "警察局", "Police station", "警察署", { radius: 5 }),
    ],
    title: { props: ["name"], fallback: l3("警察局", "Police station", "警察署") },
    fields: [{ prop: "operator", label: l3("營運者", "Operator", "運営者") }, { prop: "police", label: l3("警察類型", "Police type", "警察種別") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM amenity=police 1,020 處；OSM 稀疏，不含 PDRM 全部警區與警亭", "OSM amenity=police: 1,020; OSM is sparse and does not include every PDRM district and kiosk", "OSM amenity=police 1,020 か所。OSM は疎で PDRM の全警区・交番は含まない"), OSM_SPARSE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("警察局", "police stations", "警察署"),
  },
  {
    key: "myJusticeOsm", file: "my_justice_osm.pmtiles", sourceId: "my-justice-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#978fff", count: 223,
    parts: [
      point("my-justice-osm-justice-circle", "justice", 4, raw("kind")),
    ],
    cats: [
      cat("court", ["amenity=courthouse"], "#978fff", "法院", "Courthouse", "裁判所"),
      cat("prison", ["amenity=prison"], "#ef4614", "監獄", "Prison", "刑務所"),
    ],
    title: { props: ["name"], fallback: l3("司法設施", "Justice facility", "司法施設"), fallbackBy: { prop: "kind", map: { "amenity=courthouse": l3("法院", "Courthouse", "裁判所"), "amenity=prison": l3("監獄", "Prison", "刑務所") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 法院 164、監所 59，共 223 處", "OSM courthouses 164 and prisons 59: 223 in total", "OSM 裁判所 164・刑務所 59、計 223"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("法院與監所", "courts and prisons", "裁判所・刑務所"),
  },
  {
    key: "myBorderOsm", file: "my_border_osm.pmtiles", sourceId: "my-border-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 320,
    parts: [
      point("my-border-osm-border-circle", "border", 4, raw("kind"), { lowZoomPoint: { zoom: [4, 10], radius: 0.6, opacity: 0.75, stroke: 0 } }),
    ],
    cats: [
      cat("bc", ["barrier=border_control"], "#ffa41b", "邊境管制站", "Border control", "国境検問所"),
      cat("gov", ["office=government"], "#00daff", "政府辦公室（海關、移民）", "Government office (customs, immigration)", "官公庁（税関・入国管理）"),
    ],
    title: { props: ["name"], fallback: l3("邊境據點", "Border post", "国境施設"), fallbackBy: { prop: "kind", map: { "barrier=border_control": l3("邊境管制站", "Border control", "国境検問所"), "office=government": l3("政府辦公室（海關、移民）", "Government office (customs, immigration)", "官公庁（税関・入国管理）") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "government", label: l3("機關類別", "Authority type", "官署種別") }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 邊境管制 261、海關與移民辦公室 59，共 320 處（含與泰國、新加坡、汶萊、印尼邊界的關卡）", "OSM border control 261 and customs or immigration offices 59: 320 in total (including crossings with Thailand, Singapore, Brunei and Indonesia)", "OSM 国境管理 261・税関・入国管理事務所 59、計 320（タイ・シンガポール・ブルネイ・インドネシアとの国境を含む）"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("邊境據點", "border posts", "国境施設"),
  },
  {
    key: "myFireOsm", file: "my_fire_osm.pmtiles", sourceId: "my-fire-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 873,
    parts: [
      point("my-fire-osm-fire-circle", "fire", 4, raw("kind"), { lowZoomPoint: { zoom: [4, 10], radius: 0.6, opacity: 0.75, stroke: 0 } }),
    ],
    cats: [
      cat("fs", ["amenity=fire_station"], "#ef4614", "消防局", "Fire station", "消防署", { radius: 6 }),
      cat("fh", ["emergency=fire_hydrant"], "#00daff", "消防栓", "Fire hydrant", "消火栓"),
    ],
    title: { props: ["name"], fallback: l3("消防設施", "Fire facility", "消防施設"), fallbackBy: { prop: "kind", map: { "amenity=fire_station": l3("消防局", "Fire station", "消防署"), "emergency=fire_hydrant": l3("消防栓", "Fire hydrant", "消火栓") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 消防局 351、消防栓 522，共 873 處；消防栓只收到有人標註者", "OSM fire stations 351 and hydrants 522: 873 in total; hydrants are only those someone mapped", "OSM 消防署 351・消火栓 522、計 873。消火栓は登録済みのもののみ"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("消防設施", "fire facilities", "消防施設"),
  },
  {
    key: "myDistrictCrime", file: "my_district_crime.pmtiles", sourceId: "my-district-crime", srcMinzoom: 4, srcMaxzoom: 14, color: "#de2d26", count: 160,
    parts: [
      fill("my-district-crime-district-fill", "district", 4, bandGetter("crimes_total", [25, 75, 150, 300, 700], ["k0", "k1", "k2", "k3", "k4", "k5"]), { fillOpacity: 0.65 }),
    ],
    cats: [
      cat("k0", ["k0"], "#fee5d9", "<25 件", "<25", "<25 件"),
      cat("k1", ["k1"], "#fcbba1", "25–75 件", "25–75", "25–75 件"),
      cat("k2", ["k2"], "#fc9272", "75–150 件", "75–150", "75–150 件"),
      cat("k3", ["k3"], "#fb6a4a", "150–300 件", "150–300", "150–300 件"),
      cat("k4", ["k4"], "#de2d26", "300–700 件", "300–700", "300–700 件"),
      cat("k5", ["k5"], "#a50f15", "≥700 件", "≥700", "≥700 件"),
      cat("nodata", ["nodata"], "#6b7280", "無資料（46 個 district，不是 0）", "No data (46 districts, not zero)", "データなし（46 ディストリクト、0 ではない）"),
    ],
    legendTitleNote: l3("114/160 個 district 有資料：犯罪總件數（2023，件數未除以人口）", "114 of 160 districts have data: total crimes (2023, counts not per capita)", "114/160 ディストリクトにデータあり：犯罪総件数（2023、人口割りなし）"),
    title: { props: ["dt_name"], fallback: l3("district", "District", "ディストリクト") },
    fields: [{ prop: "crimes_total", label: l3("犯罪總件數", "Total crimes", "犯罪総件数"), kind: "num", unit: l3("件", "cases", "件"), digits: 0 }, { prop: "all_assault", label: l3("暴力類合計", "Violent crime total", "暴力犯罪合計"), kind: "num", unit: l3("件", "cases", "件"), digits: 0 }, { prop: "all_property", label: l3("財產類合計", "Property crime total", "財産犯罪合計"), kind: "num", unit: l3("件", "cases", "件"), digits: 0 }, { prop: "murder", label: l3("謀殺", "Murder", "殺人"), kind: "num", unit: l3("件", "cases", "件"), digits: 0 }, { prop: "rape", label: l3("強姦", "Rape", "強姦"), kind: "num", unit: l3("件", "cases", "件"), digits: 0 }, { prop: "break_in", label: l3("侵入竊盜", "Break-in", "侵入窃盗"), kind: "num", unit: l3("件", "cases", "件"), digits: 0 }, { prop: "theft_vehicle_motorcycle", label: l3("機車竊盜", "Motorcycle theft", "バイク窃盗"), kind: "num", unit: l3("件", "cases", "件"), digits: 0 }, { prop: "st_name", label: l3("州", "State", "州") }],
    legendNotes: [l3("DOSM／PDRM 2023 年各 district 犯罪件數；只有 114/160 個 district 對得上（PDRM 警區名與 DOSM district 不同，對不上者留空），件數未除以人口，不能直接比較治安", "DOSM/PDRM 2023 crime counts by district; only 114 of 160 districts could be matched (PDRM police district names differ from DOSM districts; unmatched ones are left empty); counts are not per capita and do not compare safety directly", "DOSM／PDRM 2023 ディストリクト別犯罪件数。対応できたのは 114/160 のみ（PDRM の警区名が DOSM と異なり、対応できないものは空欄）。人口割りではなく治安の直接比較はできない")],
    popupNotes: [],
    sourceOrg: "© Department of Statistics Malaysia（DOSM，經 data.gov.my）；資料來源 PDRM", sourceUrl: "https://api.data.gov.my/data-catalogue/?id=crime_district&limit=60000",
    license: CCBY4, fetchedAt: MY_FETCHED_AT, opacity: 0.65, loading: loading("犯罪件數", "crime counts", "犯罪件数"),
  },
  {
    key: "mySheltersOsm", file: "my_shelters_osm.pmtiles", sourceId: "my-shelters-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 112,
    parts: [
      point("my-shelters-osm-shelters-circle", "shelters", 4, raw("kind")),
    ],
    cats: [
      cat("ap", ["emergency=assembly_point"], "#0c9743", "緊急集合點", "Assembly point", "緊急集合場所"),
      cat("bk", ["military=bunker", "building=bunker"], "#978fff", "防空洞、軍事掩體", "Bunker", "防空壕・軍事掩体"),
    ],
    title: { props: ["name"], fallback: l3("避難設施", "Shelter", "避難施設"), fallbackBy: { prop: "kind", map: { "emergency=assembly_point": l3("緊急集合點", "Assembly point", "緊急集合場所"), "military=bunker": l3("軍事防空洞", "Military bunker", "軍用バンカー"), "building=bunker": l3("防空洞建物", "Bunker building", "バンカー建物") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 緊急集合點 55、防空洞與掩體 57，共 112 處；OSM 稀疏，官方避難所名冊未收", "OSM assembly points 55 and bunkers 57: 112 in total; OSM is sparse and the official shelter register is not included", "OSM 緊急集合場所 55・防空壕と掩体 57、計 112。OSM は疎で公式の避難所名簿は未収録"), OSM_SPARSE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("避難設施", "shelters", "避難施設"),
  },
  {
    key: "myEarthquakesUsgs", file: "my_earthquakes_usgs.pmtiles", sourceId: "my-earthquakes-usgs", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 65,
    parts: [
      point("my-earthquakes-usgs-quakes-circle", "quakes", 4, bandGetter("magnitude", [4.5, 5.5], ["m4", "m5", "m6"])),
    ],
    cats: [
      cat("m4", ["m4"], "#ffa41b", "M4.5 以下", "M4.5 or below", "M4.5 以下"),
      cat("m5", ["m5"], "#ef4614", "M4.5–5.4", "M4.5–5.4", "M4.5–5.4", { radius: 5 }),
      cat("m6", ["m6"], "#d749c7", "M5.5 以上", "M5.5 and above", "M5.5 以上", { radius: 8 }),
    ],
    otherColor: GREY, otherLabel: l3("規模未填", "Magnitude not recorded", "規模未記入"),
    title: { props: ["place"], fallback: l3("地震", "Earthquake", "地震") },
    fields: [{ prop: "time", label: l3("時間（UTC）", "Time (UTC)", "時刻（UTC）") }, { prop: "magnitude", label: l3("規模", "Magnitude", "規模"), kind: "num", digits: 1 }, { prop: "mag_type", label: l3("規模類型", "Magnitude type", "規模の種類"), kind: "code" }, { prop: "depth_km", label: l3("深度", "Depth", "深さ"), kind: "num", unit: "km", digits: 1 }, ...LOC_FIELDS],
    legendNotes: [l3("USGS 2000 年起 M3.8 以上地震 65 筆（最大 M7.1），含近海；2015 年沙巴 Ranau 地震在其中；MET Malaysia 的地震警告未收", "USGS earthquakes M3.8 and above since 2000: 65 events (max M7.1), including offshore; the 2015 Ranau, Sabah earthquake is among them; MET Malaysia warnings are not included", "USGS 2000 年以降 M3.8 以上の地震 65 件（最大 M7.1、沖合含む）。2015 年サバ・ラナウ地震を含む。MET Malaysia の地震警報は未収録")],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: "© U.S. Geological Survey（ComCat／FDSN 事件目錄）", sourceUrl: "https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&minlatitude=0.8&maxlatitude=7.5&minlongitude=99&maxlongitude=119.5&starttime=2000-01-01&orderby=time-asc",
    license: USGS, fetchedAt: MY_FETCHED_AT, loading: loading("地震", "earthquakes", "地震"),
  },
  {
    key: "myFloodsSelangor", file: "my_floods_selangor.pmtiles", sourceId: "my-floods-selangor", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 70,
    parts: [
      point("my-floods-selangor-flood-points-circle", "flood_points", 4, constGetter("flood")),
    ],
    cats: [
      cat("flood", ["flood"], "#2d82ff", "歷年淹水點（只涵蓋雪蘭莪 1/16 州）", "Historical flood point (Selangor only, 1 of 16 states)", "過去の浸水地点（セランゴールのみ・16 州中 1 州）", { radius: 5 }),
    ],
    title: { props: ["name"], fallback: l3("淹水點", "Flood point", "浸水地点") },
    fields: [...LOC_FIELDS],
    legendNotes: [l3("雪蘭莪州 JPS 歷年淹水點 70 筆（2007–2021）；只涵蓋 16 州中的 1 州，其他州沒有開放檔，沒有點不代表沒有淹水；授權未明示", "Selangor JPS flood points: 70 (2007–2021); covers only 1 of 16 states, the others have no open file, so no point does not mean no flooding; licence not stated", "セランゴール州 JPS の浸水地点 70 件（2007–2021）。16 州中 1 州のみで他州に公開ファイルはなく、点がないことは浸水がないことを意味しない。ライセンスは明示なし")],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: "© Jabatan Pengairan dan Saliran Selangor（JPS Selangor GIS，Banjir_2021 MapServer）", sourceUrl: "https://jpsselgis.selangor.gov.my/gis/rest/services/Banjir_2021/MapServer/2",
    license: UNSTATED, fetchedAt: MY_FETCHED_AT, loading: loading("淹水點", "flood points", "浸水地点"),
  },
  {
    key: "myTideGaugesPsmsl", file: "my_tide_gauges_psmsl.pmtiles", sourceId: "my-tide-gauges-psmsl", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 20,
    parts: [
      point("my-tide-gauges-psmsl-stations-circle", "stations", 4, constGetter("tg")),
    ],
    cats: [
      cat("tg", ["tg"], "#00daff", "PSMSL RLR 測站（歷史月均，部分已停測）", "PSMSL RLR station (historic monthly means, some discontinued)", "PSMSL RLR 観測所（過去の月平均、一部は観測終了）", { radius: 5 }),
    ],
    title: { props: ["name"], fallback: l3("測站", "Station", "観測所") },
    fields: [{ prop: "psmsl_id", label: l3("PSMSL 編號", "PSMSL ID", "PSMSL ID"), kind: "code" }, ...LOC_FIELDS],
    legendNotes: [l3("PSMSL 馬來西亞周邊海平面測站 20 個；歷史月均資料，非即時，授權未明示", "PSMSL tide gauges around Malaysia: 20; historical monthly means, not real time, licence not stated", "PSMSL のマレーシア周辺検潮所 20 か所。過去の月平均で即時ではなく、ライセンスは明示なし")],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: "© Permanent Service for Mean Sea Level（PSMSL）", sourceUrl: "https://psmsl.org/data/obtaining/rlr.monthly.data/filelist.txt",
    license: UNSTATED, fetchedAt: MY_FETCHED_AT, loading: loading("海平面測站", "tide gauges", "検潮所"),
  },
  {
    key: "myWeatherStationsIsd", file: "my_weather_stations_isd.pmtiles", sourceId: "my-weather-stations-isd", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 28,
    parts: [
      point("my-weather-stations-isd-stations-circle", "stations", 4, constGetter("ws")),
    ],
    cats: [
      cat("ws", ["ws"], "#ffa41b", "NOAA ISD 氣象站（2024 年後仍有紀錄）", "NOAA ISD station (records after 2024)", "NOAA ISD 観測所（2024 年以降も記録あり）", { radius: 5 }),
    ],
    title: { props: ["name"], fallback: l3("氣象站", "Weather station", "観測所") },
    fields: [{ prop: "icao", label: l3("ICAO", "ICAO", "ICAO"), kind: "code" }, { prop: "usaf", label: l3("USAF", "USAF", "USAF"), kind: "code" }, { prop: "elevation_m", label: l3("海拔", "Elevation", "標高"), kind: "num", unit: "m", digits: 0 }, { prop: "begin", label: l3("觀測起日", "Begin", "観測開始") }, { prop: "end", label: l3("觀測迄日", "End", "観測終了") }, ...LOC_FIELDS],
    legendNotes: [l3("NOAA ISD 馬來西亞氣象站 28 站（只收 2024 年後仍有紀錄者）；官方 MET Malaysia 站名冊未取得，授權未明示", "NOAA ISD stations in Malaysia: 28 (only those with records after 2024); the official MET Malaysia list was not obtained, licence not stated", "NOAA ISD のマレーシア観測所 28 か所（2024 年以降も記録のあるもののみ）。MET Malaysia の公式名簿は未取得、ライセンスは明示なし")],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: "© NOAA NCEI Integrated Surface Database（isd-history.csv）", sourceUrl: "https://www.ncei.noaa.gov/pub/data/noaa/isd-history.csv",
    license: UNSTATED, fetchedAt: MY_FETCHED_AT, loading: loading("氣象站", "weather stations", "気象観測所"),
  },
  {
    key: "myEmissionSourcesCt", file: "my_emission_sources_ct.pmtiles", sourceId: "my-emission-sources-ct", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 136,
    parts: [
      point("my-emission-sources-ct-sources-circle", "sources", 4, raw("sector"), { size: { prop: "co2e_20yr_t", title: l3("CO2e（20 年，噸）", "CO2e (20-yr, t)", "CO2e（20 年、t）"), bands: [{ min: 0, radius: 4, label: "<10 萬" }, { min: 100000, radius: 6, label: "10 萬–100 萬" }, { min: 1000000, radius: 9, label: "≥100 萬" }] } }),
    ],
    cats: [
      cat("power", ["power"], "#ef4614", "電力", "Power", "電力"),
      cat("mfg", ["manufacturing"], "#978fff", "製造", "Manufacturing", "製造"),
      cat("mine", ["mineral-extraction"], "#ffa41b", "礦業", "Mining", "鉱業"),
    ],
    sizeLegend: [{ prop: "co2e_20yr_t", title: l3("CO2e（20 年，噸）", "CO2e (20-yr, t)", "CO2e（20 年、t）"), bands: [{ min: 0, radius: 4, label: "<10 萬" }, { min: 100000, radius: 6, label: "10 萬–100 萬" }, { min: 1000000, radius: 9, label: "≥100 萬" }] }],
    title: { props: ["name"], fallback: l3("排放源", "Emission source", "排出源") },
    fields: [{ prop: "sector", label: l3("部門", "Sector", "部門") }, { prop: "subsector", label: l3("子部門", "Subsector", "サブ部門") }, { prop: "asset_type", label: l3("設施類型", "Asset type", "施設種別") }, { prop: "co2e_20yr_t", label: l3("CO2e（20 年）", "CO2e (20-yr)", "CO2e（20 年）"), kind: "num", unit: l3("噸", "t", "t"), digits: 0 }, { prop: "capacity", label: l3("產能", "Capacity", "生産能力"), kind: "num" }, { prop: "capacity_unit", label: l3("產能單位", "Capacity unit", "生産能力の単位") }, ...LOC_FIELDS],
    legendNotes: [l3("Climate TRACE 2024 年模型推估的發電、製造、採礦固定排放源 136 座；位置與排放量為模型值，非官方查核；點越大 CO2e 越高", "Climate TRACE 2024 modelled fixed emission sources in power, manufacturing and mining: 136; positions and emissions are model values, not officially verified; larger points mean higher CO2e", "Climate TRACE 2024 のモデル推計による発電・製造・鉱業の固定排出源 136 件。位置と排出量はモデル値で公式の検証ではない。点が大きいほど CO2e が高い")],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: "© Climate TRACE（經 HDX，mys_co2e_20yr_source／mys_pm2_5_source）", sourceUrl: "https://data.humdata.org/dataset/2e7ccc20-2ec9-4d0e-b1ba-005c6f120f3c/resource/e34786b3-30de-453e-aa81-f9a393cadec4/download/mys_pm2_5_source.csv",
    license: CCBY4, fetchedAt: MY_FETCHED_AT, loading: loading("排放源", "emission sources", "排出源"),
  },
  {
    key: "myMangrovesGmw", file: "my_mangroves_gmw.pmtiles", sourceId: "my-mangroves-gmw", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 15_094,
    parts: [
      fill("my-mangroves-gmw-mangrove-fill", "mangrove", 4, constGetter("mg"), { fillOpacity: 0.55, lowZoomHalo: { maxzoom: 9 } }),
    ],
    cats: [
      cat("mg", ["mg"], "#0c9743", "紅樹林（2010 年衛星判釋）", "Mangrove (2010 satellite-derived)", "マングローブ（2010 年衛星判読）"),
    ],
    title: { props: ["name"], fallback: l3("紅樹林", "Mangrove", "マングローブ") },
    fields: [...LOC_FIELDS],
    legendNotes: [l3("Global Mangrove Watch 2010 基準年 15,094 面；2010 年狀態，近年變動未收；衛星判釋，非官方調查", "Global Mangrove Watch 2010 baseline: 15,094 polygons; the 2010 state, later changes are not included; satellite-derived, not an official survey", "Global Mangrove Watch 2010 基準年 15,094 面。2010 年の状態で近年の変化は未収録。衛星判読で公式調査ではない")],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: "© Global Mangrove Watch（Bunting et al. 2018），v2.5 2010 baseline，Zenodo 5828339", sourceUrl: "https://zenodo.org/records/5828339",
    license: CCBY4, fetchedAt: MY_FETCHED_AT, opacity: 0.7, loading: loading("紅樹林", "mangroves", "マングローブ"),
  },
  {
    key: "myMarineProtectedWdpca", file: "my_marine_protected_wdpca.pmtiles", sourceId: "my-marine-protected-wdpca", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 485,
    parts: [
      fill("my-marine-protected-wdpca-main-fill", "main", 4, constGetter("pa"), { fillOpacity: 0.3, lowZoomHalo: { maxzoom: 9 } }),
      line("my-marine-protected-wdpca-main-edge-line", "main", 4, constGetter("pa"), { lineWidth: { "pa": [0.6, 1.4] } }),
    ],
    cats: [
      cat("pa", ["pa"], "#0c9743", "WDPCA 保護區（陸域與海域，485 筆）", "WDPCA protected area (land and marine, 485)", "WDPCA 保護区（陸域・海域、485 件）"),
    ],
    title: { props: ["name"], fallback: l3("保護區", "Protected area", "保護区") },
    fields: [...LOC_FIELDS],
    legendNotes: [l3("Protected Planet WDPCA 馬來西亞全部 485 筆（含陸域與海域）；授權為非商業使用、禁再散布：本站只提供圖磚，不提供原始檔；OSM 保護區邊界另見 OSM 保護區層", "Protected Planet WDPCA, all 485 records for Malaysia (land and marine); licence is non-commercial and no redistribution: this site serves tiles only, no raw files; OSM protected-area boundaries are in the OSM protected areas layer", "Protected Planet WDPCA のマレーシア全 485 件（陸域・海域）。ライセンスは非商用・再配布禁止のため、本サイトはタイルのみ提供し元データは提供しない。OSM の保護区境界は OSM 保護区レイヤ")],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: "© UNEP-WCMC and IUCN, Protected Planet（WDPCA）", sourceUrl: "https://services5.arcgis.com/Mj0hjvkNtV7NRhA7/arcgis/rest/services/WDPCA_v5/FeatureServer/1/query",
    license: WDPCA_LIC, fetchedAt: MY_FETCHED_AT, opacity: 0.7, loading: loading("保護區", "protected areas", "保護区"),
  },
  {
    key: "myProtectedAreasOsm", file: "my_protected_areas_osm.pmtiles", sourceId: "my-protected-areas-osm", srcMinzoom: 4, srcMaxzoom: 12, color: "#00b6a6", count: 243,
    parts: [
      fill("my-protected-areas-osm-areas-fill", "areas", 4, raw("kind"), { fillOpacity: 0.3, lowZoomHalo: { maxzoom: 9 } }),
    ],
    cats: [
      cat("np", ["boundary=national_park"], "#0c9743", "國家公園", "National park", "国立公園"),
      cat("nr", ["leisure=nature_reserve"], "#00b6a6", "自然保護區", "Nature reserve", "自然保護区"),
      cat("pa", ["boundary=protected_area"], "#ffa41b", "保護區、森林保留區", "Protected area, forest reserve", "保護区・森林保護区"),
    ],
    title: { props: ["name"], fallback: l3("保護區", "Protected area", "保護区"), fallbackBy: { prop: "kind", map: { "boundary=national_park": l3("國家公園", "National park", "国立公園"), "leisure=nature_reserve": l3("自然保護區", "Nature reserve", "自然保護区"), "boundary=protected_area": l3("保護區", "Protected area", "保護区域") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "protect_class", label: l3("IUCN 保護等級", "IUCN class", "IUCN 区分"), kind: "code" }, { prop: "protection_title", label: l3("保護名稱", "Protection title", "保護名称") }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 保護區邊界 243 面（保護區 153、自然保護區 77、國家公園 13）；永久森林保留區（Hutan Simpanan Kekal）約 109 筆標名；邊界以 OSM 為準，非官方公告", "OSM protected-area boundaries: 243 polygons (protected areas 153, nature reserves 77, national parks 13); about 109 are tagged as Permanent Forest Reserve (Hutan Simpanan Kekal); OSM boundaries, not official gazettes", "OSM 保護区境界 243 面（保護区 153・自然保護区 77・国立公園 13）。永久森林保護区（Hutan Simpanan Kekal）は約 109 件。OSM 基準で官報ではない"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, opacity: 0.7, loading: loading("保護區", "protected areas", "保護区"),
  },
  {
    key: "myWetlandsOsm", file: "my_wetlands_osm.pmtiles", sourceId: "my-wetlands-osm", srcMinzoom: 4, srcMaxzoom: 12, color: "#00b6a6", count: 1_542,
    parts: [
      fill("my-wetlands-osm-wetlands-fill", "wetlands", 4, raw("wetland"), { fillOpacity: 0.45 }),
    ],
    cats: [
      cat("mangrove", ["mangrove", "mangrove;swamp"], "#0c9743", "紅樹林濕地", "Mangrove wetland", "マングローブ湿地"),
      cat("swamp", ["swamp", "bog"], "#00b6a6", "沼澤、泥炭沼", "Swamp, bog", "湿地林・泥炭湿地"),
      cat("marsh", ["marsh", "saltmarsh", "reedbed", "wet_meadow"], "#00daff", "草澤、鹽沼", "Marsh, saltmarsh", "草本湿地・塩性湿地"),
      cat("tidal", ["tidalflat", "mud"], "#ffa41b", "潮間帶泥灘", "Tidal flat", "干潟"),
    ],
    otherColor: GREY, otherLabel: l3("其他或未填", "Other or not recorded", "その他・未記入"),
    title: { props: ["name"], fallback: l3("濕地", "Wetland", "湿地") },
    fields: [{ prop: "wetland", label: l3("濕地類型（原文）", "Wetland type (original)", "湿地種別（原文）") }, { prop: "name_ms", label: l3("馬來文名稱", "Malay name", "マレー語名") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM natural=wetland 1,542 面（紅樹林 894、沼澤 78、草澤 36、潮灘 32 等）；類型 447 筆未填", "OSM natural=wetland: 1,542 polygons (mangrove 894, swamp 78, marsh 36, tidal flat 32 and others); the type is missing for 447", "OSM natural=wetland 1,542 面（マングローブ 894・湿地林 78・草本湿地 36・干潟 32 ほか）。種別は 447 件が未記入"), l3("全國縮放看不到，放大到城市層級（約 z9 以上）才顯示", "Not visible at country zoom; zoom in to city level (about z9 or higher) to see it", "国全体のズームでは見えません。市街地レベル（約 z9 以上）に拡大すると表示されます"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, opacity: 0.7, loading: loading("濕地", "wetlands", "湿地"),
  },
  {
    key: "myForestLandOsm", file: "my_forest_land_osm.pmtiles", sourceId: "my-forest-land-osm", srcMinzoom: 4, srcMaxzoom: 12, color: "#0c9743", count: 7_130,
    parts: [
      fill("my-forest-land-osm-forest-fill", "forest", 4, raw("kind"), { fillOpacity: 0.25, lowZoomHalo: { maxzoom: 9 } }),
    ],
    cats: [
      cat("wood", ["natural=wood"], "#0c9743", "樹林（natural=wood）", "Wood (natural=wood)", "森林（natural=wood）"),
      cat("forest", ["landuse=forest"], "#00b6a6", "林地（landuse=forest）", "Forest land (landuse=forest)", "林地（landuse=forest）"),
    ],
    title: { props: ["name"], fallback: l3("林地", "Forest", "森林"), fallbackBy: { prop: "kind", map: { "natural=wood": l3("樹林", "Wood", "森林"), "landuse=forest": l3("林地", "Forest", "林地") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "leaf_type", label: l3("葉型", "Leaf type", "葉の種類") }, { prop: "leaf_cycle", label: l3("葉期", "Leaf cycle", "落葉性") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 林地 7,130 面（樹林 5,436、林地 1,694）；只是 OSM 有繪製的部分，不等於全國森林面積；官方林地圖未收", "OSM forest: 7,130 polygons (wood 5,436, forest 1,694); only what OSM mappers drew, not the national forest area; the official forest map is not included", "OSM 森林 7,130 面（森林 5,436・林地 1,694）。OSM で描かれた範囲のみで全国の森林面積ではない。公式の森林図は未収録"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, opacity: 0.7, loading: loading("林地", "forest land", "森林"),
  },
  {
    key: "myForestPointsOsm", file: "my_forest_points_osm.pmtiles", sourceId: "my-forest-points-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 870,
    parts: [
      point("my-forest-points-osm-points-circle", "points", 4, raw("kind"), { lowZoomPoint: { zoom: [4, 10], radius: 0.6, opacity: 0.75, stroke: 0 } }),
    ],
    cats: [
      cat("camp", ["tourism=camp_site"], "#ffa41b", "露營地", "Camp site", "キャンプ場"),
      cat("guide", ["tourism=information"], "#00daff", "路標、資訊牌", "Guidepost, information", "道標・案内板"),
      cat("hut", ["tourism=wilderness_hut"], "#978fff", "野外避難小屋", "Wilderness hut", "避難小屋"),
      cat("ranger", ["amenity=ranger_station"], "#ef4614", "森林管理站", "Ranger station", "レンジャーステーション", { radius: 6 }),
    ],
    title: { props: ["name"], fallback: l3("森林設施", "Forest facility", "森林施設"), fallbackBy: { prop: "kind", map: { "tourism=camp_site": l3("露營地", "Camp site", "キャンプ場"), "tourism=information": l3("遊客資訊、路標", "Tourist information", "観光案内"), "tourism=wilderness_hut": l3("野外避難小屋", "Wilderness hut", "避難小屋"), "amenity=ranger_station": l3("森林管理站", "Ranger station", "レンジャーステーション") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "information", label: l3("資訊類型", "Information", "案内種別") }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 營地 461、路標 385、野外避難棚 12、森林管理站 12，共 870 處", "OSM camp sites 461, guideposts 385, wilderness huts 12 and ranger stations 12: 870 in total", "OSM キャンプ場 461・道標 385・避難小屋 12・レンジャーステーション 12、計 870"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("森林設施", "forest facilities", "森林施設"),
  },
  {
    key: "myTreesOsm", file: "my_trees_osm.pmtiles", sourceId: "my-trees-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 46_624,
    parts: [
      point("my-trees-osm-trees-circle", "trees", 4, raw("leaf_type"), { small: true, lowZoomPoint: { zoom: [4, 10], radius: 0.25, opacity: 0.4, stroke: 0 } }),
    ],
    cats: [
      cat("broad", ["broadleaved"], "#0c9743", "闊葉樹", "Broadleaved", "広葉樹"),
      cat("palm", ["palm"], "#ffa41b", "棕櫚類", "Palm", "ヤシ類"),
      cat("needle", ["needleleaved"], "#00b6a6", "針葉樹", "Needleleaved", "針葉樹"),
    ],
    otherColor: GREY, otherLabel: l3("葉型未填", "Leaf type not recorded", "葉の種類未記入"),
    title: { props: ["name"], fallback: l3("樹木", "Tree", "樹木") },
    fields: [{ prop: "species", label: l3("樹種", "Species", "樹種") }, { prop: "leaf_type", label: l3("葉型", "Leaf type", "葉の種類") }, { prop: "height", label: l3("高度", "Height", "高さ") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM natural=tree 46,624 棵（已合併同座標同名）；葉型多數未填（約 43,000 棵）；只收到有人標註者，不是行道樹普查", "OSM natural=tree: 46,624 trees (same-name same-coordinate duplicates merged); leaf type is not recorded for about 43,000; only mapped trees, not a street-tree census", "OSM natural=tree 46,624 本（同座標同名は統合）。葉の種類は約 43,000 本で未記入。登録済みのみで街路樹の全数調査ではない"), OSM_SPARSE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("樹木", "trees", "樹木"),
  },
  {
    key: "myWaterBodiesOsm", file: "my_water_bodies_osm.pmtiles", sourceId: "my-water-bodies-osm", srcMinzoom: 4, srcMaxzoom: 13, color: "#2d82ff", count: 24_832,
    parts: [
      fill("my-water-bodies-osm-water-fill", "water", 4, raw("water"), { fillOpacity: 0.55 }),
    ],
    cats: [
      cat("pond", ["pond", "fishpond", "pool"], "#00daff", "池塘、魚塭", "Pond, fish pond", "池・養魚池"),
      cat("lake", ["lake", "lagoon", "oxbow"], "#2d82ff", "湖泊、潟湖、牛軛湖", "Lake, lagoon, oxbow", "湖・潟湖・三日月湖"),
      cat("res", ["reservoir", "basin"], "#978fff", "水庫、蓄水池", "Reservoir, basin", "貯水池・貯水槽"),
      cat("river", ["river", "canal", "stream", "stream_pool", "stream pool", "drain", "ditch"], "#00b6a6", "河川、運河、溪流", "River, canal, stream", "河川・運河・小川"),
      cat("waste", ["wastewater", "sewage", "ash_pond"], "#ffa41b", "污水池、灰塘", "Wastewater or ash pond", "汚水池・灰池"),
    ],
    otherColor: GREY, otherLabel: l3("類型未填", "Type not recorded", "種別未記入"),
    title: { props: ["name"], fallback: l3("水體", "Water body", "水域") },
    fields: [{ prop: "water", label: l3("水體類型（原文）", "Water type (original)", "水域種別（原文）") }, { prop: "name", label: l3("名稱", "Name", "名称") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM natural=water 24,832 面（池塘 14,303、河 2,006、湖 1,163、水庫 967、污水池 794 等）；類型 4,135 面未填", "OSM natural=water: 24,832 polygons (ponds 14,303, rivers 2,006, lakes 1,163, reservoirs 967, wastewater 794 and others); the type is missing for 4,135", "OSM natural=water 24,832 面（池 14,303・河川 2,006・湖 1,163・貯水池 967・汚水池 794 ほか）。種別は 4,135 面が未記入"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, opacity: 0.7, loading: loading("水體", "water bodies", "水域"),
  },
  {
    key: "myReservoirsOsm", file: "my_reservoirs_osm.pmtiles", sourceId: "my-reservoirs-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 2_329,
    parts: [
      fill("my-reservoirs-osm-reservoirs-fill", "reservoirs", 4, raw("kind"), { fillOpacity: 0.5 }),
      point("my-reservoirs-osm-dams-circle", "dams", 4, constGetter("dam")),
    ],
    cats: [
      cat("res", ["water=reservoir", "landuse=reservoir"], "#2d82ff", "水庫", "Reservoir", "貯水池", { parts: ["my-reservoirs-osm-reservoirs-fill"] }),
      cat("lake", ["water=lake"], "#00daff", "湖泊", "Lake", "湖", { parts: ["my-reservoirs-osm-reservoirs-fill"] }),
      cat("dam", ["dam"], "#ef4614", "水壩", "Dam", "ダム", { radius: 5, parts: ["my-reservoirs-osm-dams-circle"] }),
    ],
    title: { props: ["name"], fallback: l3("水庫", "Reservoir", "貯水池") },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "water", label: l3("水體類型（原文）", "Water type (original)", "水域種別（原文）") }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 水庫與湖泊 2,230 面（湖 1,165、水庫 1,065）與水壩 99 處；Kenyir、Bakun 等大水庫在其中", "OSM reservoirs and lakes: 2,230 polygons (lakes 1,165, reservoirs 1,065) and 99 dams; large reservoirs such as Kenyir and Bakun are included", "OSM 貯水池・湖 2,230 面（湖 1,165・貯水池 1,065）とダム 99。ケニール・バクンなどの大規模貯水池を含む"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, opacity: 0.7, loading: loading("水庫與水壩", "reservoirs and dams", "貯水池・ダム"),
  },
  {
    key: "myWaterwaysOsm", file: "my_waterways_osm.pmtiles", sourceId: "my-waterways-osm", srcMinzoom: 4, srcMaxzoom: 13, color: "#00b6a6", count: 32_056,
    parts: [
      line("my-waterways-osm-waterways-line", "waterways", 4, raw("kind"), { lowZoomLine: { zoom: 8, width: 0.4, opacity: 0.6 }, lineWidth: { "waterway=river": [0.6, 1.6], "waterway=canal": [0.5, 1.2], "waterway=drain": [0.3, 0.8] } }),
    ],
    cats: [
      cat("river", ["waterway=river"], "#2d82ff", "河川", "River", "河川"),
      cat("canal", ["waterway=canal"], "#00daff", "運河、渠道", "Canal", "運河・水路"),
      cat("drain", ["waterway=drain"], "#94a3b8", "排水溝", "Drain", "排水路"),
    ],
    defaultCats: ["river", "canal"],
    title: { props: ["name"], fallback: l3("水道", "Waterway", "水路"), fallbackBy: { prop: "kind", map: { "waterway=river": l3("河川", "River", "河川"), "waterway=canal": l3("運河、渠道", "Canal", "運河・水路"), "waterway=drain": l3("排水溝", "Drain", "排水路") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "intermittent", label: l3("間歇性", "Intermittent", "季節性") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 河川 15,232、排水溝 8,446、運河與渠道 8,378，共 32,056 段；預設只開河川與運河，排水溝請手動開啟", "OSM rivers 15,232, drains 8,446 and canals 8,378: 32,056 segments; only rivers and canals are on by default, drains are opt-in", "OSM 河川 15,232・排水路 8,446・運河 8,378、計 32,056 区間。既定は河川と運河のみ、排水路は手動"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("河川與溝渠", "rivers and drains", "河川・水路"),
  },
  {
    key: "myWaterInfraOsm", file: "my_water_infra_osm.pmtiles", sourceId: "my-water-infra-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 4_642,
    parts: [
      point("my-water-infra-osm-facilities-circle", "facilities", 4, raw("kind"), { small: true, lowZoomPoint: { zoom: [4, 10], radius: 0.5, opacity: 0.65, stroke: 0 } }),
    ],
    cats: [
      cat("ww", ["man_made=wastewater_plant"], "#978fff", "污水處理廠", "Wastewater plant", "下水処理場", { radius: 5 }),
      cat("works", ["man_made=water_works"], "#00daff", "自來水廠", "Water works", "浄水場", { radius: 5 }),
      cat("tower", ["man_made=water_tower", "man_made=reservoir_covered"], "#2d82ff", "水塔、有蓋蓄水池", "Water tower, covered reservoir", "給水塔・覆蓋貯水槽"),
      cat("gate", ["waterway=weir", "waterway=sluice_gate", "waterway=lock_gate", "waterway=dam"], "#ef4614", "堰、水閘、船閘、水壩", "Weir, sluice, lock, dam", "堰・水門・閘門・ダム"),
      cat("pump", ["man_made=pumping_station", "man_made=water_well", "man_made=monitoring_station"], "#00b6a6", "抽水站、水井、監測站", "Pumping station, well, monitoring", "ポンプ場・井戸・観測所"),
    ],
    title: { props: ["name"], fallback: l3("水設施", "Water facility", "水関連施設"), fallbackBy: { prop: "kind", map: { "man_made=wastewater_plant": l3("污水處理廠", "Wastewater plant", "下水処理場"), "man_made=water_works": l3("自來水廠", "Water works", "浄水場"), "man_made=water_tower": l3("水塔", "Water tower", "給水塔"), "man_made=reservoir_covered": l3("有蓋蓄水池", "Covered reservoir", "覆蓋貯水槽"), "waterway=weir": l3("堰", "Weir", "堰"), "waterway=sluice_gate": l3("水閘", "Sluice gate", "水門"), "waterway=lock_gate": l3("船閘", "Lock gate", "閘門"), "waterway=dam": l3("水壩", "Dam", "ダム"), "man_made=pumping_station": l3("抽水站", "Pumping station", "ポンプ場"), "man_made=water_well": l3("水井", "Water well", "井戸"), "man_made=monitoring_station": l3("監測站", "Monitoring station", "観測所") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, { prop: "water_level", label: l3("水位站", "Water level", "水位観測") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 污水處理廠 1,623、水塔 1,478、有蓋蓄水池 467、自來水廠 400、堰 213、水壩 164、抽水站 160 等，共 4,642 處（已合併同座標同名）；污水處理廠含小型社區處理設施", "OSM wastewater plants 1,623, water towers 1,478, covered reservoirs 467, water works 400, weirs 213, dams 164, pumping stations 160 and others: 4,642 in total (same-name same-coordinate duplicates merged); wastewater plants include small community units", "OSM 下水処理場 1,623・給水塔 1,478・覆蓋貯水槽 467・浄水場 400・堰 213・ダム 164・ポンプ場 160 ほか、計 4,642（同座標同名は統合）。下水処理場には小規模な地域施設を含む"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("水設施", "water facilities", "水関連施設"),
  },
  {
    key: "myCoastalStructuresOsm", file: "my_coastal_structures_osm.pmtiles", sourceId: "my-coastal-structures-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#2d82ff", count: 1_350,
    parts: [
      line("my-coastal-structures-osm-structures-line", "structures", 4, raw("man_made"), { lowZoomLine: { zoom: 8, width: 0.6, opacity: 0.7 }, lineWidth: { "embankment": [0.8, 1.8], "breakwater": [1, 2.2], "groyne": [1, 2.2], "dyke": [1, 2.2] } }),
    ],
    cats: [
      cat("emb", ["embankment"], "#ffa41b", "堤防", "Embankment", "堤防"),
      cat("bw", ["breakwater"], "#2d82ff", "防波堤", "Breakwater", "防波堤"),
      cat("gr", ["groyne"], "#00daff", "突堤", "Groyne", "突堤"),
      cat("dk", ["dyke"], "#ef4614", "海堤", "Dyke", "護岸"),
    ],
    title: { props: ["name"], fallback: l3("海岸構造物", "Coastal structure", "海岸構造物") },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 堤防 1,302、防波堤 36、突堤 7、海堤 5，共 1,350 段", "OSM embankments 1,302, breakwaters 36, groynes 7 and dykes 5: 1,350 segments", "OSM 堤防 1,302・防波堤 36・突堤 7・護岸 5、計 1,350 区間"), l3("全國縮放看不到，放大到城市層級（約 z9 以上）才顯示", "Not visible at country zoom; zoom in to city level (about z9 or higher) to see it", "国全体のズームでは見えません。市街地レベル（約 z9 以上）に拡大すると表示されます"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("海岸構造物", "coastal structures", "海岸構造物"),
  },
  {
    key: "myWasteOsm", file: "my_waste_osm.pmtiles", sourceId: "my-waste-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 707,
    parts: [
      fill("my-waste-osm-landfill-fill", "landfill", 4, constGetter("landfill"), { fillOpacity: 0.5 }),
      point("my-waste-osm-points-circle", "points", 4, raw("kind"), { lowZoomPoint: { zoom: [4, 10], radius: 0.6, opacity: 0.75, stroke: 0 } }),
    ],
    cats: [
      cat("rec", ["amenity=recycling"], "#0c9743", "資源回收點", "Recycling point", "リサイクル拠点", { parts: ["my-waste-osm-points-circle"] }),
      cat("disp", ["amenity=waste_disposal"], "#94a3b8", "垃圾收集點", "Waste disposal point", "ごみ収集所", { parts: ["my-waste-osm-points-circle"] }),
      cat("ts", ["amenity=waste_transfer_station"], "#ef4614", "廢棄物轉運站", "Waste transfer station", "廃棄物中継施設", { radius: 6, parts: ["my-waste-osm-points-circle"] }),
      cat("landfill", ["landfill"], "#ffa41b", "垃圾掩埋場（面）", "Landfill (area)", "埋立地（面）", { parts: ["my-waste-osm-landfill-fill"] }),
    ],
    title: { props: ["name"], fallback: l3("廢棄物設施", "Waste facility", "廃棄物施設"), fallbackBy: { prop: "kind", map: { "amenity=recycling": l3("資源回收點", "Recycling point", "リサイクル拠点"), "amenity=waste_disposal": l3("垃圾收集點", "Waste disposal", "ごみ収集所"), "amenity=waste_transfer_station": l3("廢棄物轉運站", "Waste transfer station", "廃棄物中継施設") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "recycling_type", label: l3("回收點類型", "Recycling type", "回収種別") }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 垃圾收集點 356、資源回收點 253、轉運站 20（共 629 點）與掩埋場 78 面；官方掩埋場名冊未收", "OSM waste disposal 356, recycling 253 and transfer stations 20 (629 points) and 78 landfill polygons; the official landfill list is not included", "OSM ごみ収集所 356・リサイクル 253・中継施設 20（計 629 点）と埋立地 78 面。公式の埋立地名簿は未収録"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, opacity: 0.7, loading: loading("回收與廢棄物", "recycling and waste", "リサイクル・廃棄物"),
  },
  {
    key: "myCultureOsm", file: "my_culture_osm.pmtiles", sourceId: "my-culture-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#d749c7", count: 979,
    parts: [
      point("my-culture-osm-culture-circle", "culture", 4, raw("kind"), { lowZoomPoint: { zoom: [4, 10], radius: 0.6, opacity: 0.75, stroke: 0 } }),
    ],
    cats: [
      cat("lib", ["amenity=library"], "#00daff", "圖書館", "Library", "図書館"),
      cat("mus", ["tourism=museum"], "#d749c7", "博物館", "Museum", "博物館"),
      cat("gal", ["tourism=gallery", "amenity=arts_centre"], "#978fff", "美術館、藝文中心", "Gallery, arts centre", "美術館・アートセンター"),
      cat("perf", ["amenity=cinema", "amenity=theatre"], "#ffa41b", "電影院、劇院", "Cinema, theatre", "映画館・劇場"),
    ],
    title: { props: ["name"], fallback: l3("文化設施", "Cultural venue", "文化施設"), fallbackBy: { prop: "kind", map: { "amenity=library": l3("圖書館", "Library", "図書館"), "tourism=museum": l3("博物館", "Museum", "博物館"), "tourism=gallery": l3("美術館、畫廊", "Gallery", "ギャラリー"), "amenity=arts_centre": l3("藝文中心", "Arts centre", "アートセンター"), "amenity=cinema": l3("電影院", "Cinema", "映画館"), "amenity=theatre": l3("劇院", "Theatre", "劇場") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 圖書館 368、博物館 304、電影院 131、劇院 65、藝文中心 56、美術館 55，共 979 處", "OSM libraries 368, museums 304, cinemas 131, theatres 65, arts centres 56 and galleries 55: 979 in total", "OSM 図書館 368・博物館 304・映画館 131・劇場 65・アートセンター 56・美術館 55、計 979"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("文化設施", "cultural venues", "文化施設"),
  },
  {
    key: "myHeritageOsm", file: "my_heritage_osm.pmtiles", sourceId: "my-heritage-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 1_711,
    parts: [
      point("my-heritage-osm-heritage-circle", "heritage", 4, raw("kind"), { lowZoomPoint: { zoom: [4, 10], radius: 0.5, opacity: 0.65, stroke: 0 } }),
    ],
    cats: [
      cat("bld", ["historic=building"], "#ffa41b", "歷史建築", "Historic building", "歴史的建造物"),
      cat("mem", ["historic=memorial", "historic=monument"], "#d749c7", "紀念物、紀念碑", "Memorial, monument", "記念碑・モニュメント"),
      cat("tomb", ["historic=tomb", "historic=wayside_shrine"], "#978fff", "古墓、路邊神龕", "Tomb, wayside shrine", "墓・道端の祠"),
      cat("fort", ["historic=castle", "historic=fort", "historic=city_gate", "historic=ruins", "historic=archaeological_site"], "#ef4614", "城堡、堡壘、遺跡", "Castle, fort, ruins, archaeological site", "城・砦・遺跡"),
      cat("ship", ["historic=wreck", "historic=ship"], "#00daff", "沉船、歷史船舶", "Wreck, historic ship", "沈没船・歴史的船舶"),
    ],
    title: { props: ["name"], fallback: l3("歷史遺跡", "Historic site", "史跡"), fallbackBy: { prop: "kind", map: { "historic=building": l3("歷史建築", "Historic building", "歴史的建造物"), "historic=memorial": l3("紀念物", "Memorial", "記念碑"), "historic=monument": l3("紀念碑", "Monument", "モニュメント"), "historic=tomb": l3("古墓", "Tomb", "墓"), "historic=wayside_shrine": l3("路邊神龕", "Wayside shrine", "道端の祠"), "historic=castle": l3("城堡", "Castle", "城"), "historic=fort": l3("堡壘", "Fort", "砦"), "historic=city_gate": l3("城門", "City gate", "城門"), "historic=ruins": l3("遺跡廢墟", "Ruins", "廃墟"), "historic=archaeological_site": l3("考古遺址", "Archaeological site", "遺跡"), "historic=wreck": l3("沉船", "Wreck", "沈没船"), "historic=ship": l3("歷史船舶", "Historic ship", "歴史的船舶") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "heritage", label: l3("文化資產等級", "Heritage level", "遺産区分") }, { prop: "heritage_operator", label: l3("文化資產管理者", "Heritage operator", "遺産管理者") }, { prop: "wikidata", label: l3("Wikidata", "Wikidata", "Wikidata"), kind: "code" }, ...LOC_FIELDS],
    legendNotes: [l3("OSM historic=* 1,711 處（歷史建築 1,019、紀念物 139、古墓 136、紀念碑 132、神龕 127、城堡 75 等）；官方文化資產名冊未收，只有 6 筆標有世界遺產（whc）", "OSM historic=*: 1,711 (historic buildings 1,019, memorials 139, tombs 136, monuments 132, shrines 127, castles 75 and others); the official heritage register is not included and only 6 carry a World Heritage (whc) tag", "OSM historic=* 1,711 か所（歴史的建造物 1,019・記念碑 139・墓 136・モニュメント 132・祠 127・城 75 ほか）。公式の文化遺産名簿は未収録で、世界遺産（whc）の記載は 6 件のみ"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("歷史遺跡", "historic sites", "史跡"),
  },
  {
    key: "myTourismOsm", file: "my_tourism_osm.pmtiles", sourceId: "my-tourism-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ef4614", count: 3_006,
    parts: [
      point("my-tourism-osm-tourism-circle", "tourism", 4, raw("kind"), { lowZoomPoint: { zoom: [4, 10], radius: 0.5, opacity: 0.65, stroke: 0 } }),
    ],
    cats: [
      cat("att", ["tourism=attraction"], "#ef4614", "景點", "Attraction", "観光名所"),
      cat("view", ["tourism=viewpoint"], "#00daff", "觀景台", "Viewpoint", "展望地"),
      cat("camp", ["tourism=camp_site", "tourism=caravan_site", "tourism=picnic_site"], "#0c9743", "露營、野餐地", "Camp, caravan, picnic site", "キャンプ・ピクニック場"),
      cat("art", ["tourism=artwork"], "#d749c7", "公共藝術", "Artwork", "アート作品"),
      cat("park", ["tourism=zoo", "tourism=theme_park", "tourism=aquarium"], "#ffa41b", "動物園、主題樂園、水族館", "Zoo, theme park, aquarium", "動物園・テーマパーク・水族館"),
      cat("hut", ["tourism=alpine_hut", "tourism=wilderness_hut"], "#978fff", "山屋、避難小屋", "Hut", "山小屋・避難小屋"),
    ],
    title: { props: ["name"], fallback: l3("觀光景點", "Tourist site", "観光地"), fallbackBy: { prop: "kind", map: { "tourism=attraction": l3("景點", "Attraction", "観光名所"), "tourism=viewpoint": l3("觀景台", "Viewpoint", "展望地"), "tourism=camp_site": l3("露營地", "Camp site", "キャンプ場"), "tourism=caravan_site": l3("露營車營地", "Caravan site", "オートキャンプ場"), "tourism=picnic_site": l3("野餐地", "Picnic site", "ピクニック場"), "tourism=artwork": l3("公共藝術", "Artwork", "アート作品"), "tourism=zoo": l3("動物園", "Zoo", "動物園"), "tourism=theme_park": l3("主題樂園", "Theme park", "テーマパーク"), "tourism=aquarium": l3("水族館", "Aquarium", "水族館"), "tourism=alpine_hut": l3("山屋", "Alpine hut", "山小屋"), "tourism=wilderness_hut": l3("野外避難小屋", "Wilderness hut", "避難小屋") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 景點 1,079、觀景台 821、露營地 461、公共藝術 379、野餐地 119、動物園 54、主題樂園 44 等，共 3,006 處", "OSM attractions 1,079, viewpoints 821, camp sites 461, artworks 379, picnic sites 119, zoos 54, theme parks 44 and others: 3,006 in total", "OSM 観光名所 1,079・展望地 821・キャンプ場 461・アート作品 379・ピクニック場 119・動物園 54・テーマパーク 44 ほか、計 3,006"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("觀光景點", "attractions", "観光名所"),
  },
  {
    key: "myStayEatOsm", file: "my_stay_eat_osm.pmtiles", sourceId: "my-stay-eat-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#ffa41b", count: 35_703,
    parts: [
      point("my-stay-eat-osm-stay-eat-circle", "stay_eat", 4, raw("kind"), { small: true, lowZoomPoint: { zoom: [4, 10], radius: 0.25, opacity: 0.4, stroke: 0 } }),
    ],
    cats: [
      cat("rest", ["amenity=restaurant", "amenity=food_court"], "#ef4614", "餐廳、美食廣場", "Restaurant, food court", "レストラン・フードコート"),
      cat("cafe", ["amenity=cafe"], "#ffa41b", "咖啡廳", "Cafe", "カフェ"),
      cat("fast", ["amenity=fast_food"], "#d749c7", "速食店", "Fast food", "ファストフード"),
      cat("hotel", ["tourism=hotel", "tourism=resort"], "#00daff", "旅館、度假村", "Hotel, resort", "ホテル・リゾート", { radius: 5 }),
      cat("lodge", ["tourism=guest_house", "tourism=hostel", "tourism=apartment", "tourism=chalet", "tourism=motel"], "#2d82ff", "民宿、青旅、公寓、小屋、汽車旅館", "Guest house, hostel, apartment, chalet, motel", "ゲストハウス・ホステル・アパート・シャレー・モーテル"),
    ],
    defaultCats: ["hotel", "lodge", "rest", "cafe", "fast"],
    title: { props: ["name"], fallback: l3("旅宿餐飲", "Lodging or dining", "宿泊・飲食"), fallbackBy: { prop: "kind", map: { "amenity=restaurant": l3("餐廳", "Restaurant", "レストラン"), "amenity=food_court": l3("美食廣場", "Food court", "フードコート"), "amenity=cafe": l3("咖啡廳", "Cafe", "カフェ"), "amenity=fast_food": l3("速食店", "Fast food", "ファストフード"), "tourism=hotel": l3("旅館", "Hotel", "ホテル"), "tourism=resort": l3("度假村", "Resort", "リゾート"), "tourism=guest_house": l3("民宿", "Guest house", "ゲストハウス"), "tourism=hostel": l3("青年旅舍", "Hostel", "ホステル"), "tourism=apartment": l3("公寓式住宿", "Apartment", "アパートメント"), "tourism=chalet": l3("度假小屋", "Chalet", "シャレー"), "tourism=motel": l3("汽車旅館", "Motel", "モーテル") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "cuisine", label: l3("菜系", "Cuisine", "料理") }, { prop: "brand", label: l3("品牌", "Brand", "ブランド") }, { prop: "halal", label: l3("清真", "Halal", "ハラール") }, { prop: "stars", label: l3("星級", "Stars", "星の数") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 餐廳 18,076、咖啡廳 5,537、速食 3,988、旅館 3,456、美食廣場 1,727、民宿 1,043 等，共 35,703 處（已合併同座標同名）；清真標示只 1,497 筆", "OSM restaurants 18,076, cafes 5,537, fast food 3,988, hotels 3,456, food courts 1,727, guest houses 1,043 and others: 35,703 in total (same-name same-coordinate duplicates merged); the halal tag is present on only 1,497", "OSM レストラン 18,076・カフェ 5,537・ファストフード 3,988・ホテル 3,456・フードコート 1,727・ゲストハウス 1,043 ほか、計 35,703（同座標同名は統合）。ハラール表示は 1,497 件のみ"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("旅宿與餐飲", "lodging and dining", "宿泊・飲食"),
  },
  {
    key: "myHalalOsm", file: "my_halal_osm.pmtiles", sourceId: "my-halal-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 1_556,
    parts: [
      point("my-halal-osm-halal-circle", "halal", 4, raw("kind"), { lowZoomPoint: { zoom: [4, 10], radius: 0.5, opacity: 0.65, stroke: 0 } }),
    ],
    cats: [
      cat("yes", ["diet:halal=yes"], "#0c9743", "有清真選項", "Halal available", "ハラール対応"),
      cat("only", ["diet:halal=only"], "#ffa41b", "僅供清真", "Halal only", "ハラール専門", { radius: 5 }),
    ],
    title: { props: ["name"], fallback: l3("清真餐飲", "Halal place", "ハラール対応店"), fallbackBy: { prop: "kind", map: { "diet:halal=yes": l3("有清真選項", "Halal available", "ハラール対応"), "diet:halal=only": l3("僅供清真", "Halal only", "ハラール専門") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "cuisine", label: l3("菜系", "Cuisine", "料理") }, { prop: "brand", label: l3("品牌", "Brand", "ブランド") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM diet:halal 標註 1,556 處（有清真選項 1,518、僅供清真 38）；這是 OSM 的自填標註，不是官方清真認證（JAKIM）名單，沒有點不代表非清真", "OSM diet:halal tags: 1,556 places (halal available 1,518, halal only 38); a self-reported OSM tag, not the official JAKIM certification list, and a missing point does not mean non-halal", "OSM diet:halal タグ 1,556 か所（ハラール対応 1,518・専門 38）。OSM の自己申告タグで JAKIM の公式認証リストではなく、点がなくても非ハラールとは限らない"), OSM_SPARSE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("清真標示餐飲", "halal-tagged places", "ハラール表示店"),
  },
  {
    key: "myWaterRecreationOsm", file: "my_water_recreation_osm.pmtiles", sourceId: "my-water-recreation-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#00daff", count: 717,
    parts: [
      fill("my-water-recreation-osm-areas-fill", "areas", 4, raw("kind"), { fillOpacity: 0.5 }),
      point("my-water-recreation-osm-points-circle", "points", 4, raw("kind")),
    ],
    cats: [
      cat("beach", ["natural=beach"], "#ffa41b", "海灘", "Beach", "ビーチ"),
      cat("wp", ["leisure=water_park"], "#d749c7", "水上樂園", "Water park", "ウォーターパーク"),
      cat("swim", ["leisure=swimming_area", "leisure=bathing_place"], "#00daff", "游泳區、戲水處", "Swimming area, bathing place", "遊泳区域・水浴び場"),
    ],
    title: { props: ["name"], fallback: l3("海灘與戲水場", "Beach or swimming place", "ビーチ・水遊び場"), fallbackBy: { prop: "kind", map: { "natural=beach": l3("海灘", "Beach", "ビーチ"), "leisure=water_park": l3("水上樂園", "Water park", "ウォーターパーク"), "leisure=swimming_area": l3("游泳區", "Swimming area", "遊泳区域"), "leisure=bathing_place": l3("戲水處", "Bathing place", "水浴び場") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "surface", label: l3("路面、地面", "Surface", "路面") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 海灘 668（面 641、點 27）、水上樂園 36、游泳區 11、戲水處 2，共 717 筆；OSM 代理資料，官方海灘水質名冊未收", "OSM beaches 668 (641 areas, 27 points), water parks 36, swimming areas 11 and bathing places 2: 717 in total; OSM proxy data, the official bathing-water list is not included", "OSM ビーチ 668（面 641・点 27）・ウォーターパーク 36・遊泳区域 11・水浴び場 2、計 717。OSM による代理データで公式の水質名簿は未収録"), OSM_SPARSE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, opacity: 0.7, loading: loading("海灘與戲水場", "beaches", "ビーチ・水遊び場"),
  },
  {
    key: "myWorshipOsm", file: "my_worship_osm.pmtiles", sourceId: "my-worship-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#978fff", count: 10_788,
    parts: [
      point("my-worship-osm-worship-circle", "worship", 4, raw("religion"), { small: true, lowZoomPoint: { zoom: [4, 10], radius: 0.35, opacity: 0.5, stroke: 0 } }),
    ],
    cats: [
      cat("muslim", ["muslim"], "#0c9743", "伊斯蘭（清真寺、禮拜堂）", "Muslim (mosques, surau)", "イスラム（モスク・スラウ）"),
      cat("christian", ["christian"], "#2d82ff", "基督教", "Christian", "キリスト教"),
      cat("chinese", ["taoist", "chinese_folk", "confucian", "ancestor", "yiguandao", "maitreya_great_tao", "宗祠"], "#ef4614", "道教、民間信仰", "Taoist, Chinese folk", "道教・民間信仰"),
      cat("hindu", ["hindu", "sikh"], "#d749c7", "印度教、錫克教", "Hindu, Sikh", "ヒンドゥー教・シク教"),
      cat("buddhist", ["buddhist", "buddist;taoist;confucian"], "#ffa41b", "佛教", "Buddhist", "仏教"),
    ],
    otherColor: GREY, otherLabel: l3("其他或宗教未填", "Other or religion not recorded", "その他・宗教未記入"),
    title: { props: ["name"], fallback: l3("宗教場所", "Place of worship", "宗教施設") },
    fields: [{ prop: "religion", label: l3("宗教", "Religion", "宗教") }, { prop: "denomination", label: l3("教派", "Denomination", "宗派") }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 宗教場所 10,788 處（伊斯蘭 6,919、基督教 986、道教 830、印度教 715、佛教 667、民間信仰 111、錫克教 70）；宗教欄 476 筆未填", "OSM places of worship: 10,788 (Muslim 6,919, Christian 986, Taoist 830, Hindu 715, Buddhist 667, Chinese folk 111, Sikh 70); religion is missing for 476", "OSM 宗教施設 10,788 か所（イスラム 6,919・キリスト教 986・道教 830・ヒンドゥー 715・仏教 667・民間信仰 111・シク 70）。宗教欄は 476 件が未記入"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("宗教場所", "places of worship", "宗教施設"),
  },
  {
    key: "mySportsOsm", file: "my_sports_osm.pmtiles", sourceId: "my-sports-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 15_692,
    parts: [
      point("my-sports-osm-sports-circle", "sports", 4, raw("kind"), { small: true, lowZoomPoint: { zoom: [4, 10], radius: 0.35, opacity: 0.5, stroke: 0 } }),
    ],
    cats: [
      cat("pitch", ["leisure=pitch", "leisure=track"], "#0c9743", "球場、跑道", "Pitch, track", "競技場・トラック"),
      cat("pool", ["leisure=swimming_pool"], "#00daff", "游泳池", "Swimming pool", "プール"),
      cat("centre", ["leisure=sports_centre", "leisure=sports_hall", "leisure=stadium"], "#ef4614", "運動中心、體育館、體育場", "Sports centre, hall, stadium", "スポーツセンター・体育館・スタジアム", { radius: 5 }),
      cat("fit", ["leisure=fitness_centre"], "#d749c7", "健身房", "Fitness centre", "フィットネスセンター"),
      cat("golf", ["leisure=golf_course"], "#ffa41b", "高爾夫球場", "Golf course", "ゴルフ場"),
      cat("other", ["leisure=horse_riding", "leisure=ice_rink"], "#978fff", "馬術、溜冰", "Horse riding, ice rink", "乗馬・アイスリンク"),
    ],
    defaultCats: ["centre", "pool", "fit", "golf", "other", "pitch"],
    title: { props: ["name"], fallback: l3("運動場館", "Sports facility", "スポーツ施設"), fallbackBy: { prop: "kind", map: { "leisure=pitch": l3("運動場地", "Sports pitch", "競技場"), "leisure=track": l3("跑道", "Track", "トラック"), "leisure=swimming_pool": l3("游泳池", "Swimming pool", "プール"), "leisure=sports_centre": l3("運動中心", "Sports centre", "スポーツセンター"), "leisure=sports_hall": l3("體育館", "Sports hall", "体育館"), "leisure=stadium": l3("體育場", "Stadium", "スタジアム"), "leisure=fitness_centre": l3("健身房", "Fitness centre", "フィットネスセンター"), "leisure=golf_course": l3("高爾夫球場", "Golf course", "ゴルフ場"), "leisure=horse_riding": l3("馬術場", "Horse riding", "乗馬場"), "leisure=ice_rink": l3("溜冰場", "Ice rink", "アイスリンク") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "sport", label: l3("運動項目", "Sport", "競技") }, { prop: "access", label: l3("開放對象", "Access", "利用条件") }, { prop: "surface", label: l3("路面、地面", "Surface", "路面") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 運動場地 11,298、游泳池 2,758、運動中心 645、健身房 311、跑道 225、高爾夫 213、體育場 165 等，共 15,692 處（已合併同座標同名）", "OSM pitches 11,298, swimming pools 2,758, sports centres 645, fitness centres 311, tracks 225, golf courses 213, stadiums 165 and others: 15,692 in total (same-name same-coordinate duplicates merged)", "OSM 競技場 11,298・プール 2,758・スポーツセンター 645・フィットネス 311・トラック 225・ゴルフ場 213・スタジアム 165 ほか、計 15,692（同座標同名は統合）"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("運動場館", "sports facilities", "スポーツ施設"),
  },
  {
    key: "myParksOsm", file: "my_parks_osm.pmtiles", sourceId: "my-parks-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 8_333,
    parts: [
      fill("my-parks-osm-areas-fill", "areas", 4, raw("kind"), { fillOpacity: 0.4 }),
      point("my-parks-osm-points-circle", "points", 4, raw("kind"), { small: true, lowZoomPoint: { zoom: [4, 10], radius: 0.6, opacity: 0.75, stroke: 0 } }),
    ],
    cats: [
      cat("park", ["leisure=park", "leisure=recreation_ground"], "#0c9743", "公園、休閒場地", "Park, recreation ground", "公園・レクリエーション用地"),
      cat("pg", ["leisure=playground"], "#ffa41b", "遊戲場", "Playground", "遊び場"),
      cat("garden", ["leisure=garden"], "#00b6a6", "花園", "Garden", "庭園"),
    ],
    title: { props: ["name"], fallback: l3("公園", "Park", "公園"), fallbackBy: { prop: "kind", map: { "leisure=park": l3("公園", "Park", "公園"), "leisure=recreation_ground": l3("休閒場地", "Recreation ground", "レクリエーション用地"), "leisure=playground": l3("遊戲場", "Playground", "遊び場"), "leisure=garden": l3("花園", "Garden", "庭園") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, { prop: "access", label: l3("開放對象", "Access", "利用条件") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 公園與遊戲場 8,333 筆（面 7,039、點 1,294）；公園 4,556、遊戲場 2,610、花園 1,161", "OSM parks and playgrounds: 8,333 features (7,039 polygons, 1,294 points); parks 4,556, playgrounds 2,610, gardens 1,161", "OSM 公園・遊び場 8,333 件（面 7,039・点 1,294）。公園 4,556・遊び場 2,610・庭園 1,161"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, opacity: 0.7, loading: loading("公園與遊戲場", "parks and playgrounds", "公園・遊び場"),
  },
  {
    key: "myTrailsOsm", file: "my_trails_osm.pmtiles", sourceId: "my-trails-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#0c9743", count: 22_928,
    parts: [
      line("my-trails-osm-trails-line", "trails", 4, raw("sac_scale"), { lowZoomLine: { zoom: 9, width: 0.3, opacity: 0.5 }, lineWidth: { "hiking": [0.5, 1.4], "mountain_hiking": [0.7, 1.8], "demanding_mountain_hiking": [0.7, 1.8], "alpine_hiking": [0.9, 2], "demanding_alpine_hiking": [0.9, 2] } }),
    ],
    cats: [
      cat("hike", ["hiking"], "#0c9743", "健行（hiking）", "Hiking", "ハイキング"),
      cat("mtn", ["mountain_hiking", "demanding_mountain_hiking"], "#ffa41b", "山地健行", "Mountain hiking", "山岳ハイキング"),
      cat("alp", ["alpine_hiking", "demanding_alpine_hiking"], "#ef4614", "高山路線", "Alpine hiking", "アルパイン"),
    ],
    otherColor: GREY, otherLabel: l3("登山難度未填", "Difficulty not recorded", "難易度未記入"),
    title: { props: ["name"], fallback: l3("步道", "Trail", "遊歩道") },
    fields: [{ prop: "sac_scale", label: l3("登山難度", "SAC scale", "SAC 難易度") }, { prop: "surface", label: l3("路面、地面", "Surface", "路面") }, { prop: "trail_visibility", label: l3("步道清晰度", "Trail visibility", "道の視認性") }, { prop: "foot", label: l3("步行", "Foot", "徒歩") }, { prop: "bicycle", label: l3("自行車", "Bicycle", "自転車") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM highway=path 22,928 段；登山難度（SAC）只有約 550 段有填，其餘多為都市與公園步道", "OSM highway=path: 22,928 segments; the SAC difficulty is recorded for about 550, most of the rest are urban and park paths", "OSM highway=path 22,928 区間。SAC 難易度は約 550 区間のみ記入、残りは多くが都市・公園内の小道"), l3("全國縮放看不到，放大到城市層級（約 z9 以上）才顯示", "Not visible at country zoom; zoom in to city level (about z9 or higher) to see it", "国全体のズームでは見えません。市街地レベル（約 z9 以上）に拡大すると表示されます"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("步道", "trails", "遊歩道"),
  },
  {
    key: "myCemeteriesOsm", file: "my_cemeteries_osm.pmtiles", sourceId: "my-cemeteries-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#94a3b8", count: 2_663,
    parts: [
      fill("my-cemeteries-osm-areas-fill", "areas", 4, raw("religion"), { fillOpacity: 0.45 }),
      point("my-cemeteries-osm-points-circle", "points", 4, raw("religion"), { small: true }),
    ],
    cats: [
      cat("muslim", ["muslim"], "#0c9743", "伊斯蘭", "Muslim", "イスラム"),
      cat("chinese", ["chinese_folk", "taoist", "buddhist", "folk"], "#ef4614", "華人（民間信仰、佛、道）", "Chinese (folk, Buddhist, Taoist)", "華人系（民間信仰・仏教・道教）"),
      cat("christian", ["christian"], "#2d82ff", "基督教", "Christian", "キリスト教"),
      cat("hindu", ["hindu"], "#d749c7", "印度教", "Hindu", "ヒンドゥー教"),
    ],
    otherColor: GREY, otherLabel: l3("宗教未填或其他", "Other or religion not recorded", "その他・宗教未記入"),
    title: { props: ["name"], fallback: l3("墓區", "Cemetery", "墓地") },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "religion", label: l3("宗教", "Religion", "宗教") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 墓區 2,663 筆（面 2,394、點 269）；宗教欄 971 筆未填；伊斯蘭 1,203、華人民間信仰 216", "OSM cemeteries: 2,663 features (2,394 polygons, 269 points); religion is missing for 971; Muslim 1,203, Chinese folk 216", "OSM 墓地 2,663 件（面 2,394・点 269）。宗教欄は 971 件が未記入。イスラム 1,203・中国民間信仰 216"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, opacity: 0.7, loading: loading("墓區", "cemeteries", "墓地"),
  },
  {
    key: "myFuneralOsm", file: "my_funeral_osm.pmtiles", sourceId: "my-funeral-osm", srcMinzoom: 4, srcMaxzoom: 14, color: "#94a3b8", count: 101,
    parts: [
      point("my-funeral-osm-funeral-circle", "funeral", 4, raw("kind")),
    ],
    cats: [
      cat("dir", ["shop=funeral_directors"], "#978fff", "殯葬業者", "Funeral directors", "葬儀社"),
      cat("crem", ["amenity=crematorium"], "#ef4614", "火葬場", "Crematorium", "火葬場", { radius: 5 }),
      cat("hall", ["amenity=funeral_hall"], "#ffa41b", "殯儀館", "Funeral hall", "斎場"),
    ],
    title: { props: ["name"], fallback: l3("殯葬設施", "Funeral facility", "葬祭施設"), fallbackBy: { prop: "kind", map: { "shop=funeral_directors": l3("殯葬業者", "Funeral directors", "葬儀社"), "amenity=crematorium": l3("火葬場", "Crematorium", "火葬場"), "amenity=funeral_hall": l3("殯儀館", "Funeral hall", "斎場") } } },
    fields: [{ prop: "kind", label: l3("類型（原文）", "Type (original)", "種別（原文）"), kind: "code" }, { prop: "religion", label: l3("宗教", "Religion", "宗教") }, { prop: "operator", label: l3("營運者", "Operator", "運営者") }, ...LOC_FIELDS],
    legendNotes: [l3("OSM 殯葬業者 55、火葬場 38、殯儀館 8，共 101 處", "OSM funeral directors 55, crematoria 38 and funeral halls 8: 101 in total", "OSM 葬儀社 55・火葬場 38・斎場 8、計 101"), OSM_NOTE],
    popupNotes: [NEAREST, OFFSHORE],
    sourceOrg: OSM, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: MY_FETCHED_AT, loading: loading("殯葬設施", "funeral facilities", "葬祭施設"),
  },
];

/** 類別多選選項（zh 標籤；layerParamsSpec 用）。 */
export const myCatOptions = (spec: PhLayerSpec<string>): { value: string; label: string }[] =>
  [...spec.cats.map((c) => ({ value: c.id, label: c.label.zh })), ...(spec.otherLabel ? [{ value: PH_CAT_OTHER_ID, label: spec.otherLabel.zh }] : [])];
export const MY_SPEC_BY_KEY: Readonly<Record<MyDataKey, MyLayerSpec>> = Object.fromEntries(MY_DATA_SPECS.map((s) => [s.key, s])) as Record<MyDataKey, MyLayerSpec>;

// ═════════════════════════ 圖層來源表（「說明・來源」） ═════════════════════════

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
/** 馬來西亞各層來源表；sourceInfo.ts 展開進國家包。 */
export const MY_SOURCE_INFO: Record<string, LayerSourceInfo> = Object.fromEntries(MY_DATA_SPECS.map((sp) => [sp.key, {
  org: st(sp.sourceOrg), license: st(sp.license), url: sp.sourceUrl, asOf: MY_FETCHED_AT,
  ...(sp.sourceNotes?.length ? { notes: sp.sourceNotes.map((n) => st(n) as never) } : {}), from: "popup",
} satisfies LayerSourceInfo]));
