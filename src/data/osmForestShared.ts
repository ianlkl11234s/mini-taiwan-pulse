/**
 * 日本、南韓 OSM 森林分布規格（2026-12-01）：landuse=forest／natural=wood 面，重用菲律賓規格引擎（`PhLayerSpec`）。
 * 兩國同一套規格，放在中性檔由國家包各自呼叫（國家包不可互相 import）。本檔不得 import 任何國家模組。
 *
 * 只表示「OSM 有畫成森林的範圍」：OSM 沒畫不等於沒有森林，也不是官方森林簿。日本的 jpNationalForests 是林野庁国有林範圍，
 * 和本層不同。分析倉庫標 DISPLAY_ONLY（覆蓋不完整、兩種 tag 語意混用、面互相重疊）。
 * 資料：taipei-gis-analytics `pipelines/forestry/osm_forest_jp_kr/build.py` 與各 `_manifest.json`。
 */
import type { L3, PhLayerSpec } from "./intlLayerShared";
import type { LayerSourceInfo } from "./layerSourceInfo";

export type ForestCountry = "JP" | "KR";
const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const st = (t: L3) => ({ "zh-TW": t.zh, en: t.en, ja: t.ja });

const COUNTRY = { JP: l3("日本", "Japan", "日本"), KR: l3("南韓", "South Korea", "韓国") } as const;
const OSM_DATE = { JP: "2026-11-30", KR: "2026-10-30" } as const;
const FOREST = "#0c9743";
const WOOD = "#00b6a6";
const BOTH = "#7fbf3f";

export function osmForestSpec<K extends string>(cc: ForestCountry, key: K, count: number): PhLayerSpec<K> {
  const low = cc.toLowerCase();
  const kind = { expr: ["to-string", ["coalesce", ["get", "kind"], ""]], js: (p: Record<string, unknown>) => String(p.kind ?? "") };
  const n = count.toLocaleString();
  return {
    key, file: `${low}_forest_osm.pmtiles`, sourceId: `${low}-forest-osm`, srcMinzoom: 4, srcMaxzoom: 13, color: FOREST, count,
    parts: [
      { id: `${low}-forest-osm-fill`, sourceLayer: "forest", geom: "fill", minzoom: 4, cat: kind, fillOpacity: 0.45 },
    ],
    cats: [
      { id: "forest", values: ["forest"], color: FOREST, label: l3("森林（landuse=forest）", "Forest (landuse=forest)", "森林（landuse=forest）") },
      { id: "wood", values: ["wood"], color: WOOD, label: l3("林地（natural=wood）", "Wood (natural=wood)", "樹林（natural=wood）") },
      { id: "both", values: ["both"], color: BOTH, label: l3("兩種標籤都有", "Both tags", "両方のタグ") },
    ],
    otherColor: FOREST, otherLabel: l3("其他", "Other", "その他"),
    title: { props: [], fallback: l3("OSM 森林範圍", "OSM forest area", "OSM 森林範囲") },
    fields: [
      { prop: "kind", label: l3("OSM 標籤", "OSM tag", "OSM タグ"), map: {
        forest: l3("landuse=forest", "landuse=forest", "landuse=forest"), wood: l3("natural=wood", "natural=wood", "natural=wood"),
        both: l3("landuse=forest＋natural=wood", "landuse=forest + natural=wood", "landuse=forest＋natural=wood") } },
      { prop: "area_ha", label: l3("面積（約）", "Area (approx.)", "面積（概算）"), kind: "num", unit: "ha", digits: 1 },
      { prop: "osm_id", label: l3("OSM 編號", "OSM ID", "OSM ID"), kind: "code" },
    ],
    legendNotes: [
      l3(`${COUNTRY[cc].zh} OSM 畫成森林的面 ${n} 塊（OSM ${OSM_DATE[cc]}）；OSM 沒畫不等於沒有森林`,
        `${n} OSM forest polygons (OSM ${OSM_DATE[cc]}); absence in OSM does not mean no forest`,
        `OSM で森林として描かれた面 ${n} 件（OSM ${OSM_DATE[cc]}）。OSM にないからといって森林がないわけではない`),
      cc === "JP"
        ? l3("不是官方森林簿；林野庁的国有林範圍是另一層「國有林」", "Not an official forest register; Forestry Agency national forests are a separate layer", "公式の森林簿ではない。林野庁の国有林は別レイヤー")
        : l3("不是官方林相圖；各地繪製完整度差很多", "Not an official forest map; mapping completeness varies by area", "公式の林相図ではない。地域により描画の完全さが大きく異なる"),
      l3("兩種標籤在 OSM 常混用，面可能重疊；面積為近似值，不適合加總", "The two tags are often used interchangeably and polygons may overlap; areas are approximate and should not be summed", "2 つのタグは混用が多く面が重なることがある。面積は概算で合計には不向き"),
    ],
    popupNotes: [],
    sourceOrg: `© OpenStreetMap contributors（Geofabrik ${OSM_DATE[cc]}）`, sourceUrl: "https://www.openstreetmap.org/copyright",
    license: l3("ODbL 1.0（© OpenStreetMap contributors）", "ODbL 1.0 (© OpenStreetMap contributors)", "ODbL 1.0（© OpenStreetMap contributors）"),
    fetchedAt: OSM_DATE[cc], opacity: 0.8,
    loading: l3(`${COUNTRY[cc].zh}森林分布載入中`, `Loading ${COUNTRY[cc].en} forest`, `${COUNTRY[cc].ja}の森林分布を読み込み中`),
  };
}

export function osmForestSourceInfo(spec: PhLayerSpec<string>): LayerSourceInfo {
  return { org: spec.sourceOrg as string, license: st(spec.license as L3), url: spec.sourceUrl, asOf: spec.fetchedAt, from: "popup" } satisfies LayerSourceInfo;
}
