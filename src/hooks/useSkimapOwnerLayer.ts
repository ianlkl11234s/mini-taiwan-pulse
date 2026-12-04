/**
 * 站主限定的 Skimap.org 雪場點（日本、南韓，2026-12-01）：讀私人 owner-data GeoJSON 後畫 circle。
 *
 * Skimap.org 條款不允許散布，檔案只放私有 S3 `private-research/owner-data/<sha256>/<檔名>`，經 coral-private sidecar
 * 驗站主 JWT 後回 Range（`lib/ownerData.ts`）；不進 public/、不進公開 CDN、不入倉。
 * - 非站主：App 端依 manifest topics 的 OWNER_ONLY 鎖住 toggle，visible 恆為 false，不發請求；sidecar 端非站主一律 401／403。
 * - 圖層可見才讀檔（同一份資料快取在模組內）；換底圖（style.load）重掛；撤權時清快取。
 * - 樣式、圖例、popup 共用 `data/skiLayerShared.ts` 的規格（PhLayerSpec，點的空心＝非營運中）。
 * 本檔不得 import 任何國家模組。
 */
import { useEffect, useRef, useState } from "react";
import type { AnyLayer, GeoJSONSource, Map as MapboxMap } from "mapbox-gl";
import type { PhLayerSpec } from "../data/intlLayerShared";
import type { OwnerDataAssetName } from "../data/ownerDataAssets";
import { fetchOwnerJson, ownerDataStatus } from "../lib/ownerData";
import { isAccessDenied } from "../lib/layerGates";
import { registerOwnerGateReset } from "../lib/ownerGateRevoke";
import { pointRadius, pointStrokePaint } from "../map/mapStyleScale";
import { phColorExpr, phPartCatFilter } from "./intlPhSpecLayers";
import { useMapReadyTick } from "./useMapReadyTick";

const EMPTY_FC: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };
const cache = new Map<OwnerDataAssetName, GeoJSON.FeatureCollection>();
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

function circlePaint(spec: PhLayerSpec<string>, isDark: boolean, opacity: number, scale: number) {
  const part = spec.parts[0]!;
  const op = clamp01(opacity);
  const color = phColorExpr(spec, part);
  const base = { "circle-radius": pointRadius("M", scale), "circle-color": color, "circle-opacity": op, ...pointStrokePaint(isDark, 1) };
  const when = part.hollow?.when;
  if (!when) return base;
  return {
    ...base,
    "circle-opacity": ["case", when, 0, op],
    "circle-stroke-color": ["case", when, color, base["circle-stroke-color"]],
    "circle-stroke-width": ["case", when, 1.5, base["circle-stroke-width"]],
    "circle-stroke-opacity": ["case", when, op, base["circle-stroke-opacity"]],
  };
}

export function useSkimapOwnerLayer(
  mapRef: React.RefObject<MapboxMap | null>, spec: PhLayerSpec<string>, asset: OwnerDataAssetName,
  visible: boolean, opacity: number, scale: number, isDark: boolean, catMask?: number,
) {
  const part = spec.parts[0]!;
  const sourceId = spec.sourceId;
  const layerId = part.id;
  const dataRef = useRef<GeoJSON.FeatureCollection | null>(cache.get(asset) ?? null);
  const [dataTick, setDataTick] = useState(0);
  const mapTick = useMapReadyTick(mapRef, visible);

  useEffect(() => registerOwnerGateReset([spec.key], () => {
    // 撤權：source 是本 hook 自建的，中央 clearOverlaySourcesForKeys 只認 OVERLAY_REGISTRY，必須自己清成空集合
    // （layer 由 visible=false 隱藏，且 visible=false 時不會走 setData，所以不清的話私人資料會留在 Mapbox source）
    const src = mapRef.current?.getSource(sourceId) as GeoJSONSource | undefined;
    src?.setData(EMPTY_FC);
    cache.delete(asset);
    ownerDataStatus.reset(asset);
    dataRef.current = null;
    setDataTick((n) => n + 1);
  }), [sourceId, spec.key, asset]);

  useEffect(() => {
    if (!visible || dataRef.current) return;
    let cancelled = false;
    fetchOwnerJson<GeoJSON.FeatureCollection>(asset, `${spec.key}:owner-data`, spec.loading.zh)
      .then((fc) => { if (cancelled) return; cache.set(asset, fc); dataRef.current = fc; setDataTick((n) => n + 1); })
      .catch((err) => { if (!cancelled && !isAccessDenied(err)) console.warn(`[${spec.key}] owner-data load failed:`, err); });
    return () => { cancelled = true; };
  }, [visible, asset, spec.key, spec.loading.zh, dataTick]);

  const filter = phPartCatFilter(spec, part, catMask);
  const filterSig = JSON.stringify(filter);
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!visible) {
      if (map.getLayer(layerId)) map.setLayoutProperty(layerId, "visibility", "none");
      return;
    }
    const mount = () => {
      if (!map.getSource(sourceId)) map.addSource(sourceId, { type: "geojson", data: EMPTY_FC, attribution: String(spec.sourceOrg) } as any);
      (map.getSource(sourceId) as GeoJSONSource).setData(dataRef.current ?? EMPTY_FC);
      if (!map.getLayer(layerId)) {
        map.addLayer({ id: layerId, type: "circle", source: sourceId, layout: { visibility: "visible" }, paint: circlePaint(spec, isDark, opacity, scale) } as unknown as AnyLayer);
      }
      map.setLayoutProperty(layerId, "visibility", "visible");
      for (const [k, v] of Object.entries(circlePaint(spec, isDark, opacity, scale))) map.setPaintProperty(layerId, k as any, v as any);
      map.setFilter(layerId, (filter ?? null) as any);
    };
    mount();
    map.on("style.load", mount);
    return () => { map.off("style.load", mount); };
  }, [mapRef, visible, mapTick, dataTick, opacity, scale, isDark, filterSig, sourceId, layerId]);
}
