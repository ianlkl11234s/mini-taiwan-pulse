// 南韓補洞（2026-12-15）：12 層的 manifest、Host、圖例、popup、點擊登記。規格、筆數與圖例文字在 krFillSpecs.ts。
import type { FC } from "react";
import { Anchor, Castle, Fish, FlagTriangleRight, Mountain, MountainSnow, Plane, School, Spline, Waves, Waypoints, type LucideIcon } from "lucide-react";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { phText, type L3, type PhLayerSpec } from "../../data/intlLayerShared";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { KR_FILL_SPECS } from "./krFillSpecs";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";
import type { LayerHookEntry } from "../../layers/layerHookRegistry";
import type { GisLayerEntry } from "../../map/gisClickRegistry";
import type { KrFillKey } from "./keys";

interface Meta { zh: string; alt: string; icon: LucideIcon; theme: string; group: string; dataset: string; topics: string[]; processing: string }
const PIPE = "analytics pipelines/base_map/kr/build_fill.py";
const META: Record<KrFillKey, Meta> = {
  krFishingPorts: { zh: "漁港", alt: "Fishing Ports", icon: Anchor, theme: "海洋", group: "海域保護與漁業 Protected Areas & Fisheries", dataset: "kr_fishing_ports", topics: ["南韓", "漁港", "어항", "漁村", "漁業"],
    processing: "해양수산부 어항정보 CSV（CP949）113 筆；座標到小數 2 位；地址、電話不輸出" },
  krArtificialReefs: { zh: "人工魚礁", alt: "Artificial Reefs", icon: Fish, theme: "海洋", group: "海域保護與漁業 Protected Areas & Fisheries", dataset: "kr_artificial_reefs", topics: ["南韓", "人工魚礁", "인공어초", "漁業", "海洋"],
    processing: "五個道市檔（度分秒、度分、十進位三種座標格式）合併並去重；釜山檔沒有座標未收" },
  krCoastline: { zh: "海岸線（自然與人工）", alt: "Coastline (natural / artificial)", icon: Waves, theme: "底圖", group: "海岸線 Coastline", dataset: "kr_coastline", topics: ["南韓", "海岸線", "해안선", "自然海岸", "人工海岸"],
    processing: "국립해양조사원 2026 해안선 SHP 99,166 段，依屬性相同且相接者合併為 2,668 條；PMTiles z4–12" },
  krErosionShoreline: { zh: "連岸侵蝕海岸線", alt: "Erosion-affected Shoreline", icon: Spline, theme: "災害", group: "海岸侵蝕", dataset: "kr_erosion_shoreline", topics: ["南韓", "海岸侵蝕", "연안침식", "海岸線"],
    processing: "해양수산부 연안침식해안선 SHP 5,314 段；相同幾何、區段、年月的重複列去除；調查年月由欄位值推定" },
  krErosionZones: { zh: "連岸侵蝕管理區", alt: "Coastal Erosion Management Zones", icon: FlagTriangleRight, theme: "災害", group: "海岸侵蝕", dataset: "kr_erosion_zones", topics: ["南韓", "連岸侵蝕", "연안침식관리구역", "管理區"],
    processing: "국립해양조사원 연안침식관리구역 SHP（EPSG:5179）14 點；名稱拆出海灘名與核心／緩衝區" },
  krSurveySites: { zh: "濕地與海洋保護區調查定點", alt: "Wetland & MPA Survey Sites", icon: Waypoints, theme: "海洋", group: "海域環境", dataset: "kr_survey_sites", topics: ["南韓", "濕地", "海洋保護區", "調查定點", "연안습지"],
    processing: "연안습지기초조사 2,177 點＋해양보호구역 조사관찰 83 點；度分秒字串換算十進位" },
  krEezZones: { zh: "韓日中間水域與韓中過渡水域", alt: "Joint Fishery & Transitional Zones", icon: Waves, theme: "底圖", group: "海域界線", dataset: "kr_eez_zones", topics: ["南韓", "專屬經濟海域", "漁業協定", "한일중간수역", "한중과도수역"],
    processing: "국립해양조사원 SHP（EPSG:5179）各 2 面合併成一個多邊形；PMTiles z4–8" },
  krHsZones: { zh: "高中學校群", alt: "High-school Group Zones", icon: School, theme: "教育", group: "學區 District", dataset: "kr_hs_zones", topics: ["南韓", "高中", "學校群", "고등학교학교군", "學區"],
    processing: "한국교육시설안전원 SHP（EPSG:5186）73 面；PMTiles z4–12" },
  krNpShelters: { zh: "國立公園避難所", alt: "National Park Shelters", icon: Mountain, theme: "林業", group: "點位", dataset: "kr_np_shelters", topics: ["南韓", "國立公園", "대피소", "山屋", "登山"],
    processing: "국립공원공단 대피소 SHP 22 點（dbf 欄名被截斷，欄位依順序對應）" },
  krPeaks100: { zh: "百大名山", alt: "100 Famous Mountains", icon: MountainSnow, theme: "林業", group: "點位", dataset: "kr_mountains100", topics: ["南韓", "名山", "100대명산", "登山", "산림청"],
    processing: "산림청 숲나들e 100대명산 CSV；X／Y 座標欄；長篇介紹、路線、交通文字不輸出" },
  krUlvAirspace: { zh: "超輕型載具空域", alt: "Ultralight Aircraft Airspace", icon: Plane, theme: "交通", group: "樞紐節點", dataset: "kr_ulv_airspace", topics: ["南韓", "空域", "無人機", "초경량비행장치", "飛行空域"],
    processing: "국토교통부 空域表 34 列；DMS 頂點組面、「中心點加半徑」以近似圓畫出，另附代表點" },
  krHeritageAreas: { zh: "指定遺產範圍", alt: "Heritage Extents", icon: Castle, theme: "觀光", group: "玩・人文 Heritage", dataset: "kr_heritage_areas", topics: ["南韓", "文化遺產", "遺產範圍", "保護區", "국가유산"],
    processing: "국가유산청 공간정보 SHP 六檔（EPSG:5179）11,685 面，同代碼同形狀者去重；本體與保護區兩種面＋本體代表點" },
};

const hasPoint = (spec: PhLayerSpec<KrFillKey>) => spec.parts.some((p) => p.geom === "point");
const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
const byKey = <T,>(f: (spec: PhLayerSpec<KrFillKey>) => T) => Object.fromEntries(KR_FILL_SPECS.map((s) => [s.key, f(s)])) as Record<KrFillKey, T>;

export const KR_FILL_MANIFEST = byKey((spec) => {
  const m = META[spec.key];
  const kinds: ("multiSelect" | "slider")[] = ["multiSelect", "slider", ...(hasPoint(spec) ? (["slider"] as const) : [])];
  return {
    key: spec.key,
    country: "KR", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: m.dataset, confidence: "HIGH" }], processing: `${m.processing}；${PIPE}`, note: phText(spec.license) },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（南韓補洞規格）自建 mapbox-pmtiles source；source-layer=${[...new Set(spec.parts.map((p) => p.sourceLayer))].join("／")}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: phText(spec.legendNotes[0]!),
    topics: m.topics,
  } satisfies LayerManifestEntry as LayerManifestEntry;
});
export const KR_FILL_SOURCE_INFO = byKey((s) => ({ org: st(s.sourceOrg), license: st(s.license), url: s.sourceUrl, asOf: s.fetchedAt, from: "popup" } satisfies LayerSourceInfo as LayerSourceInfo));
export const KR_FILL_PANELS = byKey<FC<{ props: Record<string, unknown> }>>((s) => makePhPanel(s));
export const KR_FILL_HEADER_LABELS = byKey((s) => `${META[s.key].zh} ${META[s.key].alt}`);
export const KR_FILL_LEGENDS = KR_FILL_SPECS.map((spec) => ({ id: spec.key, render: () => <PhSpecLegend spec={spec} /> }));

const hookId = (key: KrFillKey) => `use${key[0]!.toUpperCase()}${key.slice(1)}Layer`;
function makeHost(spec: PhLayerSpec<KrFillKey>): LayerHostComponent {
  const key = spec.key;
  const Host: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId(key));
    const p = useKeyOverlayParams(key);
    usePhDataLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`]);
    return null;
  };
  return Host;
}
export const KR_FILL_HOSTS: LayerHookEntry[] = KR_FILL_SPECS.map((spec) => ({ id: hookId(spec.key), keys: [spec.key], Host: makeHost(spec) }));

/** 點與線：排在南韓點、線段。 */
export const KR_FILL_POINT_CLICKS: GisLayerEntry[] = [
  { layers: ["kr-fishing-ports-circle"], type: "krFishingPorts" },
  { layers: ["kr-artificial-reefs-circle"], type: "krArtificialReefs" },
  { layers: ["kr-survey-sites-circle"], type: "krSurveySites" },
  { layers: ["kr-erosion-zones-circle"], type: "krErosionZones" },
  { layers: ["kr-np-shelters-circle"], type: "krNpShelters" },
  { layers: ["kr-peaks100-circle"], type: "krPeaks100" },
  { layers: ["kr-erosion-shoreline-line"], type: "krErosionShoreline" },
  { layers: ["kr-coastline-line"], type: "krCoastline" },
  { layers: ["kr-heritage-areas-circle"], type: "krHeritageAreas" },
  { layers: ["kr-ulv-airspace-circle"], type: "krUlvAirspace" },
];
/** 面：小面（遺產、空域）在前，大面（學校群、協定水域）在後。 */
export const KR_FILL_AREA_CLICKS: GisLayerEntry[] = [
  { layers: ["kr-heritage-areas-fill", "kr-heritage-areas-zone-fill"], type: "krHeritageAreas" },
  { layers: ["kr-ulv-airspace-fill"], type: "krUlvAirspace" },
  { layers: ["kr-hs-zones-fill"], type: "krHsZones" },
  { layers: ["kr-eez-zones-fill"], type: "krEezZones" },
];
