// 日本滑雪場（Skimap.org，站主限定）（2026-12-01，站主同意）：只有 Skimap.org 來源、OSM 沒畫範圍的雪場點。
// Skimap.org 條款未授權散布：檔案只在私有 S3 owner-data（jp-ski-areas-skimap），不進 public/、公開 CDN 或分析倉庫。
// 規格在中性檔 data/skimapOwnerShared.ts，圖層由 hooks/useSkimapOwnerLayer.ts 畫。
import type { FC } from "react";
import { Cable } from "lucide-react";
import type { LayerManifestEntry } from "../../data/layerManifest";
import { layerName } from "../../data/layerManifest";
import { phText } from "../../data/intlLayerShared";
import { skiSourceInfo } from "../../data/skiLayerShared";
import { JP_SKIMAP_KEY, JP_SKIMAP_SPEC } from "./jpSkimapOwnerSpecs";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { useSkimapOwnerLayer } from "../../hooks/useSkimapOwnerLayer";
import { bumpHostRender, type LayerHostComponent } from "../../layers/layerHostDeps";
import { useKeyOverlayParams } from "../../layers/layerParamsAccess";
import type { LayerHookEntry } from "../../layers/layerHookRegistry";
import type { GisLayerEntry } from "../../map/gisClickRegistry";

const KEY = JP_SKIMAP_KEY;
const SPEC = JP_SKIMAP_SPEC;

export const JP_SKIMAP_MANIFEST = {
  [KEY]: {
    key: KEY,
    country: "JP", section: { theme: "運動休閒", group: "滑雪 Ski" },
    ...layerName({ zh: "滑雪場（Skimap.org，站主限定）", alt: "Ski Areas (Skimap.org, owner only)" }),
    expandable: true,
    color: SPEC.color,
    icon: Cable,
    upstream: { status: "catalog_missing", datasets: [], processing: "OpenSkiMap ski_areas 中只有 skimap.org 來源的點；analytics pipelines/recreation/ski_openskimap/04_build.py 另存站主限定檔",
      note: "Skimap.org 條款未授權散布；僅站主私人研究使用（私有 S3 owner-data，不入倉）" },
    dataClass: "D",
    source: { kind: "custom", note: "useSkimapOwnerLayer 讀私人 owner-data GeoJSON（同源 Range API，sidecar 驗站主 JWT）" },
    legend: KEY,
    popup: KEY,
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: phText(SPEC.legendNotes[0]!),
    topics: ["日本", "滑雪", "滑雪場", "Skimap.org", "OWNER_ONLY"],
  } satisfies LayerManifestEntry,
};
export const JP_SKIMAP_SOURCE_INFO = skiSourceInfo([SPEC]);
export const JP_SKIMAP_PANELS: Record<typeof KEY, FC<{ props: Record<string, unknown> }>> = { [KEY]: makePhPanel(SPEC) };
export const JP_SKIMAP_HEADER_LABELS: Record<typeof KEY, string> = { [KEY]: "滑雪場（Skimap.org，站主限定） Ski Areas (Skimap.org, owner only)" };
export const JP_SKIMAP_LEGENDS = [{ id: KEY, render: () => <PhSpecLegend spec={SPEC} /> }];
const SkimapHost: LayerHostComponent = ({ deps }) => {
  bumpHostRender("useJpSkiAreasSkimapLayer");
  const p = useKeyOverlayParams(KEY);
  useSkimapOwnerLayer(deps.mapRef, SPEC, "jp-ski-areas-skimap", deps.layerVisibility[KEY], p[`${KEY}Opacity`] ?? 0.9, p[`${KEY}Scale`] ?? 1, deps.isDarkTheme, p[`${KEY}CategoryMask`]);
  return null;
};
export const JP_SKIMAP_HOSTS: LayerHookEntry[] = [{ id: "useJpSkiAreasSkimapLayer", keys: [KEY], Host: SkimapHost }];
export const JP_SKIMAP_CLICKS: GisLayerEntry[] = [{ layers: ["jp-ski-skimap-circle"], type: KEY }];
