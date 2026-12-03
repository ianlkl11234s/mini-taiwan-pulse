// 全球滑雪圖層（2026-12-02）：Host、圖例、popup、點擊。規格在 data/worldSkiSpecs.ts（無 React）。
// 世界圖層，不放國家包；與日韓滑雪層（jpSki*／krSki*）範圍重疊，倉庫標 DISPLAY_ONLY。
import type { FC } from "react";
import type { PhLayerSpec } from "../../data/intlLayerShared";
import { WORLD_SKI_SCALE_DEFAULT, WORLD_SKI_SPECS, type WorldSkiKey } from "../../data/worldSkiSpecs";
import { PhSpecLegend } from "../../components/legend/intlSpecLegend";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { usePhDataLayer } from "../../hooks/intlPhSpecLayers";
import { bumpHostRender, type LayerHostComponent } from "../layerHostDeps";
import { useKeyOverlayParams } from "../layerParamsAccess";
import type { LayerHookEntry } from "../layerHookRegistry";

const BY_KEY = Object.fromEntries(WORLD_SKI_SPECS.map((s) => [s.key, s])) as Record<WorldSkiKey, PhLayerSpec<WorldSkiKey>>;

export const WORLD_SKI_HEADER_LABELS: Record<WorldSkiKey, string> = {
  worldSkiAreas: "全球滑雪場 World Ski Areas",
  worldSkiRuns: "全球滑雪道 World Ski Runs",
  worldSkiLifts: "全球纜車與索道 World Ski Lifts",
};
export const WORLD_SKI_PANELS = Object.fromEntries(WORLD_SKI_SPECS.map((s) => [s.key, makePhPanel(s)])) as Record<WorldSkiKey, FC<{ props: Record<string, unknown> }>>;
export const WORLD_SKI_LEGENDS = WORLD_SKI_SPECS.map((spec) => ({ id: spec.key, render: () => <PhSpecLegend spec={spec} /> }));

function makeHost(key: WorldSkiKey): LayerHostComponent {
  const spec = BY_KEY[key];
  const hookId = `use${key[0]!.toUpperCase()}${key.slice(1)}Layer`;
  const Host: LayerHostComponent = ({ deps }) => {
    bumpHostRender(hookId);
    const p = useKeyOverlayParams(key);
    usePhDataLayer(deps.mapRef, spec, deps.layerVisibility[key], p[`${key}Opacity`] ?? spec.opacity ?? 0.85, p[`${key}Scale`] ?? WORLD_SKI_SCALE_DEFAULT, deps.isDarkTheme, p[`${key}CategoryMask`]);
    return null;
  };
  return Host;
}
export const WORLD_SKI_HOSTS: LayerHookEntry[] = [
  { id: "useWorldSkiAreasLayer", keys: ["worldSkiAreas"], Host: makeHost("worldSkiAreas") },
  { id: "useWorldSkiRunsLayer", keys: ["worldSkiRuns"], Host: makeHost("worldSkiRuns") },
  { id: "useWorldSkiLiftsLayer", keys: ["worldSkiLifts"], Host: makeHost("worldSkiLifts") },
];
