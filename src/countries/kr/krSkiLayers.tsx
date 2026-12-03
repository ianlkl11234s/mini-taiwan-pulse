// 南韓滑雪圖層（2026-12-01）：滑雪場範圍、滑雪道、纜車與索道（OSM，經 OpenSkiMap 整理）。
// 規格在中性檔 data/skiLayerShared.ts（日韓共用）；本檔只放這國的 key、筆數、manifest、Host、圖例、popup、參數。
import type { FC } from "react";
import { CableCar, MountainSnow, Snowflake, type LucideIcon } from "lucide-react";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { phText, type PhLayerSpec } from "../../data/intlLayerShared";
import { skiSourceInfo } from "../../data/skiLayerShared";
import { KR_SKI_SPECS } from "./krSkiSpecs";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";
import type { LayerHookEntry } from "../../layers/layerHookRegistry";
import type { GisLayerEntry } from "../../map/gisClickRegistry";
import type { KrSkiKey } from "./keys";

const BY_KEY = Object.fromEntries(KR_SKI_SPECS.map((s) => [s.key, s])) as Record<KrSkiKey, PhLayerSpec<KrSkiKey>>;

const META: Record<KrSkiKey, { zh: string; alt: string; icon: LucideIcon; topics: string[]; dataset: string; processing: string }> = {
  krSkiAreas: { zh: "滑雪場範圍", alt: "Ski Areas (OSM)", icon: MountainSnow, topics: ["南韓", "滑雪", "滑雪場", "雪場", "OSM", "OpenSkiMap"], dataset: "kr_ski_areas_osm",
    processing: "OpenSkiMap ski_areas 只收 OSM 來源的面；名稱改用 Geofabrik PBF 的 OSM 原始 tag；面 z4–14＋代表點 z0–9" },
  krSkiRuns: { zh: "滑雪道", alt: "Ski Runs (OSM)", icon: Snowflake, topics: ["南韓", "滑雪", "雪道", "滑雪道", "OSM", "OpenSkiMap"], dataset: "kr_ski_runs_osm",
    processing: "OpenSkiMap runs 只收線（面狀雪道不收）；難度依當地慣例分類，未標另列；z4–14" },
  krSkiLifts: { zh: "纜車與索道", alt: "Ski Lifts & Aerialways (OSM)", icon: CableCar, topics: ["南韓", "滑雪", "纜車", "吊椅", "索道", "OSM", "OpenSkiMap"], dataset: "kr_ski_lifts_osm",
    processing: "OpenSkiMap lifts（OSM aerialway／funicular，含觀光線）；停用、廢棄畫虛線；z4–14" },
};

export const KR_SKI_MANIFEST = Object.fromEntries(KR_SKI_SPECS.map((spec) => {
  const m = META[spec.key];
  const hasPoint = spec.parts.some((p) => p.geom === "point");
  const kinds = ["multiSelect", "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "KR", section: { theme: "運動休閒", group: "滑雪 Ski" },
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
})) as Record<KrSkiKey, LayerManifestEntry>;


export const KR_SKI_SOURCE_INFO = skiSourceInfo(KR_SKI_SPECS);
export const KR_SKI_PANELS = Object.fromEntries(KR_SKI_SPECS.map((s) => [s.key, makePhPanel(s)])) as Record<KrSkiKey, FC<{ props: Record<string, unknown> }>>;
export const KR_SKI_HEADER_LABELS = Object.fromEntries(KR_SKI_SPECS.map((s) => [s.key, `${META[s.key].zh} ${META[s.key].alt}`])) as Record<KrSkiKey, string>;
export const KR_SKI_LEGENDS = KR_SKI_SPECS.map((spec) => ({ id: spec.key, render: () => <PhSpecLegend spec={spec} /> }));

function makeHost(key: KrSkiKey): LayerHostComponent {
  const spec = BY_KEY[key];
  const hookId = `use${key[0]!.toUpperCase()}${key.slice(1)}Layer`;
  const Host: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId);
    const p = useKeyOverlayParams(key);
    usePhDataLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? 1, deps.isDarkTheme, p[`${key}CategoryMask`]);
    return null;
  };
  return Host;
}
export const KR_SKI_HOSTS: LayerHookEntry[] = [
  { id: "useKrSkiAreasLayer", keys: ["krSkiAreas"], Host: makeHost("krSkiAreas") },
  { id: "useKrSkiRunsLayer", keys: ["krSkiRuns"], Host: makeHost("krSkiRuns") },
  { id: "useKrSkiLiftsLayer", keys: ["krSkiLifts"], Host: makeHost("krSkiLifts") },
];
/** 點擊：點、線放 `KR_SKI_LINE_CLICKS`；雪場範圍面放 `KR_SKI_FILL_CLICKS`（排在本國大範圍面層之前）。 */
export const KR_SKI_LINE_CLICKS: GisLayerEntry[] = [
  { layers: ["kr-ski-areas-circle"], type: "krSkiAreas" },
  { layers: ["kr-ski-lifts-line", "kr-ski-lifts-closed-line"], type: "krSkiLifts" },
  { layers: ["kr-ski-runs-line", "kr-ski-runs-unknown-line"], type: "krSkiRuns" },
];
export const KR_SKI_FILL_CLICKS: GisLayerEntry[] = [{ layers: ["kr-ski-areas-line", "kr-ski-areas-fill"], type: "krSkiAreas" }];
