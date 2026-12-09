// 日本滑雪圖層（2026-12-01）：滑雪場範圍、滑雪道、纜車與索道（OSM，經 OpenSkiMap 整理）。
// 規格在中性檔 data/skiLayerShared.ts（日韓共用）；本檔只放這國的 key、筆數、manifest、Host、圖例、popup、參數。
import { useEffect, type FC } from "react";
import { CableCar, MountainSnow, Snowflake, type LucideIcon } from "lucide-react";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { phText, type PhLayerSpec } from "../../data/intlLayerShared";
import { skiSourceInfo } from "../../data/skiLayerShared";
import { JP_SKI_SNOW_TOGGLE, JP_SKI_SPECS } from "./jpSkiSpecs";
import { JpSkiSnowLegend, JpSkiSnowSection, useJpSkiSnow } from "./jpSkiSnowPanel";
import { ensureJpSkiSnow, skiSnowOverride } from "./jpSkiSnowData";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";
import type { LayerHookEntry } from "../../layers/layerHookRegistry";
import type { GisLayerEntry } from "../../map/gisClickRegistry";
import type { JpSkiKey } from "./keys";

const BY_KEY = Object.fromEntries(JP_SKI_SPECS.map((s) => [s.key, s])) as Record<JpSkiKey, PhLayerSpec<JpSkiKey>>;

const META: Record<JpSkiKey, { zh: string; alt: string; icon: LucideIcon; topics: string[]; dataset: string; processing: string }> = {
  jpSkiAreas: { zh: "滑雪場範圍", alt: "Ski Areas (OSM)", icon: MountainSnow, topics: ["日本", "滑雪", "滑雪場", "雪場", "OSM", "OpenSkiMap"], dataset: "jp_ski_areas_osm",
    processing: "OpenSkiMap ski_areas 只收 OSM 來源的面；名稱改用 Geofabrik PBF 的 OSM 原始 tag；面 z4–14＋代表點 z0–9" },
  jpSkiRuns: { zh: "滑雪道", alt: "Ski Runs (OSM)", icon: Snowflake, topics: ["日本", "滑雪", "雪道", "滑雪道", "OSM", "OpenSkiMap"], dataset: "jp_ski_runs_osm",
    processing: "OpenSkiMap runs 只收線（面狀雪道不收）；難度依當地慣例分類，未標另列；z4–14" },
  jpSkiLifts: { zh: "纜車與索道", alt: "Ski Lifts & Aerialways (OSM)", icon: CableCar, topics: ["日本", "滑雪", "纜車", "吊椅", "索道", "OSM", "OpenSkiMap"], dataset: "jp_ski_lifts_osm",
    processing: "OpenSkiMap lifts（OSM aerialway／funicular，含觀光線）；停用、廢棄畫虛線；z4–14" },
};

export const JP_SKI_MANIFEST = Object.fromEntries(JP_SKI_SPECS.map((spec) => {
  const m = META[spec.key];
  const hasPoint = spec.parts.some((p) => p.geom === "point");
  const kinds = ["multiSelect", ...(spec.key === "jpSkiAreas" ? ["toggle"] : []), "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "toggle" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "JP", section: { theme: "運動休閒", group: "滑雪 Ski" },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: m.dataset, confidence: "MED" }], processing: `${m.processing}；analytics pipelines/recreation/ski_openskimap/`, note: "ODbL 1.0；© OpenStreetMap contributors，經 OpenSkiMap 整理" },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（滑雪規格）自建 mapbox-pmtiles source；source-layer=${[...new Set(spec.parts.map((p) => p.sourceLayer))].join("／")}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: phText(spec.legendNotes[0]!),
    topics: m.topics,
  } satisfies LayerManifestEntry];
})) as Record<JpSkiKey, LayerManifestEntry>;


export const JP_SKI_SOURCE_INFO = skiSourceInfo(JP_SKI_SPECS);
export const JP_SKI_PANELS = Object.fromEntries(JP_SKI_SPECS.map((s) => [s.key, makePhPanel(s, s.key === "jpSkiAreas" ? JpSkiSnowSection : undefined)])) as Record<JpSkiKey, FC<{ props: Record<string, unknown> }>>;
export const JP_SKI_HEADER_LABELS = Object.fromEntries(JP_SKI_SPECS.map((s) => [s.key, `${META[s.key].zh} ${META[s.key].alt}`])) as Record<JpSkiKey, string>;
/** 雪場範圍：開「依現在雪況上色」時改畫雪況圖例（圖例與地圖同步切換）。 */
const SNOW_TITLE = `${META.jpSkiAreas.zh}`;
export const JP_SKI_LEGENDS = JP_SKI_SPECS.map((spec) => ({
  id: spec.key,
  render: spec.key === "jpSkiAreas"
    ? ({ overlayParams }: { overlayParams: Record<string, number> }) => (overlayParams[JP_SKI_SNOW_TOGGLE] ? <JpSkiSnowLegend title={SNOW_TITLE} /> : <PhSpecLegend spec={spec} />)
    : () => <PhSpecLegend spec={spec} />,
}));

function makeHost(key: JpSkiKey): LayerHostComponent {
  const spec = BY_KEY[key];
  const hookId = `use${key[0]!.toUpperCase()}${key.slice(1)}Layer`;
  const Host: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId);
    const p = useKeyOverlayParams(key);
    const visible = deps.layerVisibility[key];
    const isAreas = key === "jpSkiAreas";
    // 雪場範圍：開層就抓一次雪況 JSON（popup 要用）；上色開關開著才把顏色覆蓋接上圖磚
    useEffect(() => { if (isAreas && visible) ensureJpSkiSnow(); }, [isAreas, visible]);
    const snow = useJpSkiSnow();
    const override = isAreas ? (p[JP_SKI_SNOW_TOGGLE] ? skiSnowOverride(snow) : null) : undefined;
    usePhDataLayer(deps.mapRef, spec, visible, p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`], undefined, override);
    return null;
  };
  return Host;
}
export const JP_SKI_HOSTS: LayerHookEntry[] = [
  { id: "useJpSkiAreasLayer", keys: ["jpSkiAreas"], Host: makeHost("jpSkiAreas") },
  { id: "useJpSkiRunsLayer", keys: ["jpSkiRuns"], Host: makeHost("jpSkiRuns") },
  { id: "useJpSkiLiftsLayer", keys: ["jpSkiLifts"], Host: makeHost("jpSkiLifts") },
];
/** 點擊：點、線放 `JP_SKI_LINE_CLICKS`；雪場範圍面放 `JP_SKI_FILL_CLICKS`（排在本國大範圍面層之前）。 */
export const JP_SKI_LINE_CLICKS: GisLayerEntry[] = [
  { layers: ["jp-ski-areas-circle"], type: "jpSkiAreas" },
  { layers: ["jp-ski-lifts-line", "jp-ski-lifts-closed-line"], type: "jpSkiLifts" },
  { layers: ["jp-ski-runs-line", "jp-ski-runs-unknown-line"], type: "jpSkiRuns" },
];
export const JP_SKI_FILL_CLICKS: GisLayerEntry[] = [{ layers: ["jp-ski-areas-line", "jp-ski-areas-fill"], type: "jpSkiAreas" }];
