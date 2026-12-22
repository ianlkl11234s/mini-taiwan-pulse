/**
 * 領土格原型：把 tw_h3_grid.pmtiles 鋪在地圖上（灰色六角格底），依面板選的標籤／屬性上色，點格子選取。
 * 面板切到「鄉鎮／村里」時改畫 tw_h3_admin.pmtiles 對應圖層（面），上色、選取、點選卡片邏輯相同。
 *
 * 生命週期照 useSlopeVectorLayer（styleId＋mapTick＋mode 進 deps，換底圖或換模式後重建）。
 * 解析度不在前端切：磚本身 z4–7 放 res5、z8 res6、z9–10 res7、z11 res8、z12 res9（maxzoom 12 之後 overzoom）。
 * 點擊取值：queryRenderedFeatures 讀磚內屬性（不需 h3-js）。
 */
import { isPlacesCompare, useCompareSelector } from "../state/compareStore";
import { useEffect, useRef } from "react";
import type { Map as MapboxMap, MapMouseEvent, ExpressionSpecification } from "mapbox-gl";
import { registerPmtilesSourceTypeOnce } from "../map/pmtilesSourceType";
import { PMTILES_SOURCE_TYPE } from "../map/pmtilesConstants";
import { useMapReadyTick } from "../hooks/useMapReadyTick";
import { SELECTION_RING } from "../styles/designTokens";
import { hatchImageData, hatchImageId, mapSeamColor } from "../map/mapStyleScale";
import {
  TERRITORY_PMTILES_URL, TERRITORY_ADMIN_PMTILES_URL, TERRITORY_SOURCE_LAYER, TERRITORY_RESOLUTIONS, buildColorScale, fillColorExpr, fillOpacityExpr, gridBase,
  availableAtRes, noneExpr, presentExpr, uncoveredFilter, zoomToRes, villageTooFar,
  type TerritoryAttribute, type TerritoryMode, type TerritoryRes,
} from "./territoryAttributes";
import { territoryStore, useTerritory } from "./territoryStore";
import { useTerritoryModel } from "./useTerritoryAttributes";
import { useTerritoryFixedLayer } from "./useTerritoryFixedLayer";

const SOURCE_ID = "territory-h3";
const ADMIN_SOURCE_ID = "territory-admin";

/** 一組圖層（格子／鄉鎮／村里各一組）：fill 上色、hatch 缺值斜線（spec map-layers F-3：全站缺值一種畫法）、line 邊線、selected 選取外框 */
interface LayerSet {
  source: string; sourceLayer: string; idProp: string;
  fill: string; hatch: string; line: string; selected: string;
  lineWidth: ExpressionSpecification;
}
/** 格線：細到 res 帶低縮放端（格子約 4–6 px）也不糊成灰板 */
const GRID_LINE_WIDTH: ExpressionSpecification = ["interpolate", ["linear"], ["zoom"], 4, 0.2, 7, 0.3, 8, 0.4, 9, 0.25, 11, 0.3, 14, 0.8];
const SETS: Record<TerritoryMode, LayerSet> = {
  grid: {
    source: SOURCE_ID, sourceLayer: TERRITORY_SOURCE_LAYER, idProp: "h3",
    fill: "territory-h3-fill", hatch: "territory-h3-missing", line: "territory-h3-line", selected: "territory-h3-selected", lineWidth: GRID_LINE_WIDTH,
  },
  town: {
    source: ADMIN_SOURCE_ID, sourceLayer: "town", idProp: "code",
    fill: "territory-town-fill", hatch: "territory-town-missing", line: "territory-town-line", selected: "territory-town-selected",
    lineWidth: ["interpolate", ["linear"], ["zoom"], 4, 0.3, 9, 0.7, 14, 1.2],
  },
  village: {
    source: ADMIN_SOURCE_ID, sourceLayer: "village", idProp: "code",
    fill: "territory-village-fill", hatch: "territory-village-missing", line: "territory-village-line", selected: "territory-village-selected",
    lineWidth: ["interpolate", ["linear"], ["zoom"], 6, 0.2, 10, 0.4, 14, 1],
  },
};
export const TERRITORY_FILL_LAYER = SETS.grid.fill;
const layersOf = (ls: LayerSet) => [ls.fill, ls.hatch, ls.line, ls.selected] as const;

function safeIsStyleLoaded(map: MapboxMap): boolean {
  try { return map.isStyleLoaded(); } catch { return false; }
}

function firstSymbolLayerId(map: MapboxMap): string | undefined {
  try { return map.getStyle()?.layers?.find((layer) => layer.type === "symbol")?.id; } catch { return undefined; }
}

function removeAll(map: MapboxMap) {
  for (const ls of Object.values(SETS)) for (const id of [...layersOf(ls)].reverse()) if (map.getLayer(id)) map.removeLayer(id);
  for (const src of [SOURCE_ID, ADMIN_SOURCE_ID]) if (map.getSource(src)) map.removeSource(src);
}

interface PaintInput { activeAttr: TerritoryAttribute | null; opacity: number; isDark: boolean; mode: TerritoryMode; hidden: boolean; profile: boolean }

/** 這一級根本不提供的屬性（例：單位類型在格子模式）不畫斜線冒充「未涵蓋」，整層維持灰底，圖例另說明 */
function paintableAt(attr: TerritoryAttribute | null, mode: TerritoryMode): TerritoryAttribute | null {
  if (!attr) return null;
  if (mode !== "grid") return availableAtRes(attr, mode) ? attr : null;
  return TERRITORY_RESOLUTIONS.some((r) => availableAtRes(attr, r)) ? attr : null;
}

function applyPaint(map: MapboxMap, { activeAttr, opacity, isDark, mode, hidden, profile }: PaintInput) {
  const attr = paintableAt(activeAttr, mode);
  const ls = SETS[mode];
  const { fill: FILL, hatch: HATCH_LAYER, line: LINE_LAYER, selected: SELECTED_LAYER } = ls;
  if (!map.getLayer(FILL)) return;
  const base = gridBase(isDark);
  const scale = attr ? buildColorScale(attr, isDark, mode === "grid" ? "grid" : mode) : null;
  const color = attr && scale ? fillColorExpr(attr, scale, isDark, mode) : base.fill;
  map.setPaintProperty(FILL, "fill-color", color as ExpressionSpecification);
  map.setPaintProperty(FILL, "fill-opacity", fillOpacityExpr(attr, opacity, isDark) as ExpressionSpecification);
  // 上色中：格縫改底圖色細縫（spec map-layers F-2 分級面），同色相連的格子才看得出一格一格；未涵蓋的灰格維持灰線
  const none = attr ? noneExpr(attr) : null;
  const filled = attr ? (none ? ["any", presentExpr(attr), none] : presentExpr(attr)) : null;
  const seamed = filled ? ["case", filled, mapSeamColor(isDark), base.line] : base.line;
  map.setPaintProperty(LINE_LAYER, "line-color", seamed as ExpressionSpecification);
  map.setPaintProperty(LINE_LAYER, "line-opacity", filled ? ["case", filled, 0.55, base.lineOpacity] as ExpressionSpecification : base.lineOpacity);
  map.setPaintProperty(SELECTED_LAYER, "line-color", isDark ? SELECTION_RING.dark : SELECTION_RING.light);
  if (map.getLayer(HATCH_LAYER)) {
    const id = hatchImageId("missing", isDark);
    if (!map.hasImage(id)) map.addImage(id, hatchImageData("missing", isDark));
    map.setPaintProperty(HATCH_LAYER, "fill-pattern", id);
    map.setFilter(HATCH_LAYER, attr ? uncoveredFilter(attr) : ["==", ["get", ls.idProp], "__none__"]);
    map.setLayoutProperty(HATCH_LAYER, "visibility", attr && !hidden && !profile ? "visible" : "none");
  }
  // 固定格子大小：PMTiles 格子整組藏起來（改由欄位包 WebGL 圖層畫），切回自動再恢復
  // 鄉鎮檔案開著：底下的主題上色與選取整個隱藏（只留鄉鎮／村里界線；格子模式連格線也藏），關閉即還原
  const off = (id: string) => hidden || (profile && (id !== LINE_LAYER || mode === "grid"));
  for (const id of [FILL, LINE_LAYER, SELECTED_LAYER]) if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", off(id) ? "none" : "visible");
}

function applySelection(map: MapboxMap, selected: Record<string, unknown> | null, mode: TerritoryMode) {
  const ls = SETS[mode];
  if (!map.getLayer(ls.selected)) return;
  map.setFilter(ls.selected, ["==", ["to-string", ["get", ls.idProp]], selected ? String(selected[ls.idProp] ?? "") : ""]);
}

export function useTerritoryGridLayer(
  mapRef: React.RefObject<MapboxMap | null>,
  styleId: string,
  isDark: boolean,
) {
  const { open, opacity, selected, mode, gridSize, profileCode } = useTerritory();
  // 兩地並排也讓位：左圖只留該鄉鎮的六角格，和右圖一致
  const places = useCompareSelector(isPlacesCompare);
  const profile = profileCode !== null || places;
  const { active: activeAttr } = useTerritoryModel(open);
  const mapTick = useMapReadyTick(mapRef, open);
  const hidden = mode === "grid" && gridSize !== "auto";

  const paintRef = useRef<PaintInput>({ activeAttr, opacity, isDark, mode, hidden, profile });
  paintRef.current = { activeAttr, opacity, isDark, mode, hidden, profile };
  useTerritoryFixedLayer(mapRef, mapTick, styleId, isDark, activeAttr);

  // 生命週期：open 才掛 source／layers，關面板即移除
  useEffect(() => {
    let cancelled = false;
    let map: MapboxMap | null = null;
    let retryTimer: ReturnType<typeof setInterval> | null = null;
    const ls = SETS[mode];

    // 圖例解析度：實際讀畫面上渲染出的格子 res（實測 z8.5 已顯示 res8、z10.5 已顯示 res9，floor(zoom) 推算會錯一級）；
    // 讀不到（海上、圖磚未到）才退回縮放推算
    const onZoom = () => {
      if (!map) return;
      if (mode !== "grid") {
        territoryStore.setVillageTooFar(mode === "village" && villageTooFar(map.getZoom()));
        return;
      }
      // 固定格子大小：res 就是選的那一級（store.setGridSize 已設），不依畫面推算
      if (territoryStore.getSnapshot().gridSize !== "auto") return;
      let res: TerritoryRes | null = null;
      if (map.getLayer(TERRITORY_FILL_LAYER)) {
        const { width, height } = map.getCanvas().getBoundingClientRect();
        const box: [[number, number], [number, number]] = [[width / 2 - 40, height / 2 - 40], [width / 2 + 40, height / 2 + 40]];
        const r = Number(map.queryRenderedFeatures(box, { layers: [TERRITORY_FILL_LAYER] })[0]?.properties?.res);
        if ((TERRITORY_RESOLUTIONS as readonly number[]).includes(r)) res = r as TerritoryRes;
      }
      territoryStore.setRes(res ?? zoomToRes(map.getZoom()));
      // 跨過解析度切換點：選取格的 res 和畫面不同 → 用點擊經緯度選回新解析度的那一格（卡片值與格子大小跟著換）
      const { selected, selectedLngLat } = territoryStore.getSnapshot();
      if (selected && selectedLngLat && map.getLayer(TERRITORY_FILL_LAYER)) {
        const hit = map.queryRenderedFeatures(map.project(selectedLngLat), { layers: [TERRITORY_FILL_LAYER] })[0];
        if (hit && hit.properties?.h3 !== selected.h3) territoryStore.select({ ...(hit.properties ?? {}) });
      }
    };
    const onClick = (e: MapMouseEvent) => {
      if (!map || !map.getLayer(ls.fill)) return;
      if (territoryStore.getSnapshot().profileCode !== null || isPlacesCompare()) return; // 鄉鎮檔案開著：底下圖層已隱藏，點擊不得清掉要還原的選取
      if (mode === "grid" && territoryStore.getSnapshot().gridSize !== "auto") return; // 固定大小：由 useTerritoryFixedLayer 處理
      const hit = map.queryRenderedFeatures(e.point, { layers: [ls.fill] })[0];
      territoryStore.select(hit ? { ...(hit.properties ?? {}) } : null, [e.lngLat.lng, e.lngLat.lat]);
    };
    const onEnter = () => { if (map) map.getCanvas().style.cursor = "pointer"; };
    const onLeave = () => { if (map) map.getCanvas().style.cursor = ""; };

    const ensure = (): boolean => {
      map = mapRef.current;
      if (cancelled || !map) return false;
      if (!safeIsStyleLoaded(map)) return false;
      if (!open) { removeAll(map); return true; }

      registerPmtilesSourceTypeOnce();
      if (!map.getSource(ls.source)) {
        map.addSource(ls.source, { type: PMTILES_SOURCE_TYPE, url: mode === "grid" ? TERRITORY_PMTILES_URL : TERRITORY_ADMIN_PMTILES_URL, minzoom: 4, maxzoom: 12 } as never);
      }
      const before = firstSymbolLayerId(map);
      const base = gridBase(paintRef.current.isDark);
      const src = { source: ls.source, "source-layer": ls.sourceLayer } as const;
      if (!map.getLayer(ls.fill)) {
        map.addLayer({ id: ls.fill, type: "fill", ...src, paint: { "fill-color": base.fill, "fill-opacity": base.fillOpacity, "fill-antialias": false } }, before);
      }
      if (!map.getLayer(ls.hatch)) {
        const hid = hatchImageId("missing", paintRef.current.isDark);
        if (!map.hasImage(hid)) map.addImage(hid, hatchImageData("missing", paintRef.current.isDark));
        map.addLayer({ id: ls.hatch, type: "fill", ...src, layout: { visibility: "none" }, paint: { "fill-pattern": hid, "fill-antialias": false } }, before);
      }
      if (!map.getLayer(ls.line)) {
        map.addLayer({ id: ls.line, type: "line", ...src, paint: { "line-color": base.line, "line-opacity": base.lineOpacity, "line-width": ls.lineWidth } }, before);
      }
      if (!map.getLayer(ls.selected)) {
        map.addLayer({
          id: ls.selected, type: "line", ...src,
          filter: ["==", ["to-string", ["get", ls.idProp]], ""],
          paint: { "line-color": SELECTION_RING.dark, "line-width": 2.5, "line-opacity": 1 },
        }, before);
      }
      applyPaint(map, paintRef.current);
      applySelection(map, territoryStore.getSnapshot().selected, mode);
      onZoom();
      return true;
    };

    const retry = () => { if (ensure() && retryTimer) { clearInterval(retryTimer); retryTimer = null; } };
    retry();
    if (!map || !safeIsStyleLoaded(map as MapboxMap)) retryTimer = setInterval(retry, 200);

    // 換底圖：setStyle 晚於本 effect 重跑時，style.load 後再補一次（同 useSlopeVectorLayer）
    // style.load 當下 isStyleLoaded 常因圖磚載入中回 false：補一次不成就改輪詢，否則換底圖後格子整層消失（淡色底圖實測）
    const onStyleLoad = () => {
      if (cancelled) return;
      setTimeout(() => {
        if (cancelled) return;
        retry();
        if (!retryTimer && !(mapRef.current && mapRef.current.getLayer(ls.fill))) retryTimer = setInterval(retry, 200);
      }, 0);
    };
    const bound = map as MapboxMap | null;
    if (bound && open) {
      bound.on("style.load", onStyleLoad);
      bound.on("idle", onZoom);
      bound.on("click", onClick);
      bound.on("mouseenter", ls.fill, onEnter);
      bound.on("mouseleave", ls.fill, onLeave);
    }
    return () => {
      cancelled = true;
      if (retryTimer) clearInterval(retryTimer);
      if (bound) {
        bound.off("style.load", onStyleLoad);
        bound.off("idle", onZoom);
        bound.off("click", onClick);
        bound.off("mouseenter", ls.fill, onEnter);
        bound.off("mouseleave", ls.fill, onLeave);
        try { bound.getCanvas().style.cursor = ""; } catch { /* map 可能已銷毀 */ }
        if (!open) return;
        try { removeAll(bound); } catch { /* map 可能已銷毀 */ }
      }
    };
  }, [mapRef, open, styleId, mapTick, mode]);

  // 上色／透明度／主題變更：只改 paint
  useEffect(() => {
    const map = mapRef.current;
    // 不檢查 isStyleLoaded：Mapbox 在任何 source 還在載圖磚時都回 false，會把上色吞掉（實測：點標籤時圖磚載入中→格子不變色）。
    // 圖層還沒建好也沒關係，ensure() 建層時會讀 paintRef 補上。
    if (!map || !open) return;
    try { applyPaint(map, { activeAttr, opacity, isDark, mode, hidden, profile }); } catch { /* style 換到一半：等 style.load 後 ensure 補 */ }
  }, [mapRef, open, activeAttr, opacity, isDark, mapTick, mode, hidden, profile]);

  // 切回自動：先依縮放推算 res，重畫後 idle 再以畫面上的格子校正（固定時 res 是選的那一級）
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !open || hidden || mode !== "grid") return;
    territoryStore.setRes(zoomToRes(map.getZoom()));
    map.triggerRepaint();
  }, [mapRef, open, hidden, mode]);

  // 選取描邊
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !open) return;
    applySelection(map, selected, mode);
  }, [mapRef, open, selected, mapTick, mode]);
}
