/** 東南亞網格批的國家包接線 helper（2026-12-24）：參數規格與 manifest 條目。本檔不得 import 任何國家模組。 */
import { Mountain } from "lucide-react";
import { layerName, type LayerManifestEntry } from "./layerManifest";
import type { LayerParamSpec } from "./layerParamsSpec";
import { opacitySlider } from "./layerParamsSpec";
import { seaGridIdxName, seaGridSelectOptions, type SeaGridSpec, type SeaRasterSpec } from "./seaGridSpecs";

/** 單選下拉層：下拉＋透明度（蓋掉國家包通用的類別多選）。 */
export function seaGridParams(specs: readonly SeaGridSpec<string>[]): Record<string, LayerParamSpec[]> {
  return Object.fromEntries(specs.filter((s) => s.select).map((s) => [s.key, [
    {
      kind: "select" as const, category: "data" as const, name: `${s.key}${s.select!.name}`, label: s.select!.label, default: s.select!.def,
      options: seaGridSelectOptions(s.select!), out: seaGridIdxName(s.key), encode: s.select!.options.map((o) => o.value),
    },
    opacitySlider(`${s.key}Opacity`, s.opacity ?? 0.85),
  ]]));
}

/** 通用規格條目的修正：來源處理方式，以及單選下拉層的參數型別。 */
export function seaGridManifest<K extends string>(entries: Record<K, LayerManifestEntry>, specs: readonly SeaGridSpec<string>[]): Record<K, LayerManifestEntry> {
  const all = entries as Record<string, LayerManifestEntry>;
  return Object.fromEntries(specs.map((s) => {
    const entry = all[s.key]!;
    return [s.key, {
      ...entry,
      upstream: { ...entry.upstream, processing: `${typeof s.sourceOrg === "string" ? s.sourceOrg : s.sourceOrg.zh}；analytics pipelines（東南亞網格批，2026-12-24）` },
      ...(s.select ? { params: { count: 2, kinds: ["select", "slider"] } } : {}),
    }];
  })) as Record<K, LayerManifestEntry>;
}

export function seaRasterParams(specs: readonly SeaRasterSpec[]): Record<string, LayerParamSpec[]> {
  return Object.fromEntries(specs.map((s) => [s.key, [opacitySlider(`${s.key}Opacity`, s.opacity)]]));
}

export function seaRasterManifest<K extends string>(country: LayerManifestEntry["country"], zhCountry: string, specs: readonly SeaRasterSpec[]): Record<K, LayerManifestEntry> {
  return Object.fromEntries(specs.map((spec) => {
    const relief = spec.kind === "relief";
    return [spec.key, {
      key: spec.key,
      country, section: { theme: "底圖", group: "地形" },
      ...layerName(relief ? { zh: "色別標高", alt: "Elevation Tint" } : { zh: "山體陰影", alt: "Hillshade" }),
      expandable: true,
      color: spec.steps?.[spec.steps.length - 2]?.color ?? "#9ca3af",
      icon: Mountain,
      upstream: { status: "verified", datasets: [{ datasetId: `${spec.cc}_terrain`, confidence: "HIGH" }], processing: `Copernicus DEM GLO-30（AWS Open Data）→ ${relief ? "gdaldem color-relief" : "gdaldem hillshade"} → 國界面裁切 → PNG raster PMTiles z${spec.minzoom}–${spec.maxzoom}`, note: "Copernicus DEM（免費、要署名）；沒有 feature 屬性與 popup" },
      dataClass: "D",
      source: { kind: "custom", note: `useSeaRasterLayer 自建 mapbox-pmtiles raster source；minzoom=${spec.minzoom} maxzoom=${spec.maxzoom}，插在底圖第一個 symbol 下`, staticAssets: [`./world/${spec.file}`] },
      legend: spec.key,
      popup: null,
      params: { count: 1, kinds: ["slider"] },
      description: `${zhCountry}${relief ? "色別標高" : "山體陰影"}（Copernicus DEM GLO-30，約 30 m，數值地表模型）`,
      topics: [zhCountry, "底圖", "地形", relief ? "標高" : "陰影", "Copernicus DEM"],
    }];
  })) as Record<K, LayerManifestEntry>;
}
