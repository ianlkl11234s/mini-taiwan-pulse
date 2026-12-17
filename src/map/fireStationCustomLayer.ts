import type { CustomLayerInterface, Map as MapboxMap } from "mapbox-gl";
import { FireStationScene, type FireStationRow } from "../three/FireStationScene";
import { filterRowsByCategory } from "../data/categoryFilter3d";

/**
 * 消防分隊 3D Custom Layer — 光柱（高度依階級）+ 向外擴張漣漪。
 * 疊在既有 Mapbox circle 之上（circle 仍負責俯視標示 + click popup）。
 * onAdd 時自 fetch /geo/fire_stations.geojson 餵 scene（一次性，與 overlay 共用同檔已被瀏覽器快取）。
 *
 * 重繪策略：漣漪是純裝飾動畫——圖層可見時持續重畫（時間軸暫停也不停）；
 * 關閉後 render() 提早 return、不再 triggerRepaint，因此 0 repaint。
 */
const ANIMATE_WHILE_VISIBLE = true;

export interface FireStationLayerOptions {
  id?: string;
  getIsVisible: () => boolean;
  getOpacity?: () => number;
  getScale?: () => number;
  /** 圖例「類別」篩選的 bitmask（RV-F039）；undefined＝全選。每幀讀 store 現值，不進 React deps */
  getCategoryMask?: () => number | undefined;
  onSceneReady?: (scene: FireStationScene) => void;
}

export function createFireStationLayer(opts: FireStationLayerOptions): CustomLayerInterface {
  const scene = new FireStationScene();
  let map: MapboxMap | null = null;
  let loaded = false;
  let lastOpacity = -1;
  let lastScale = -1;
  let allRows: FireStationRow[] = [];
  let appliedMask: number | undefined | null = null; // null＝尚未套用

  /** mask 變了才重建（柱／帽／漣漪三個 InstancedMesh 跟 2D 點同步少掉被取消的類別） */
  const applyCategory = () => {
    const mask = opts.getCategoryMask?.();
    if (mask === appliedMask) return;
    appliedMask = mask;
    scene.setRows(filterRowsByCategory("fireStations", allRows, (r) => r.cat, mask) as FireStationRow[]);
  };

  const loadData = async () => {
    try {
      const res = await fetch("./geo/fire_stations.geojson");
      const fc = (await res.json()) as GeoJSON.FeatureCollection;
      const rows: FireStationRow[] = [];
      for (const f of fc.features) {
        if (!f.geometry || f.geometry.type !== "Point") continue;
        const [lng, lat] = f.geometry.coordinates as [number, number];
        rows.push({ lng, lat, cat: String(f.properties?.cat ?? "其他") });
      }
      allRows = rows;
      appliedMask = null;
      applyCategory();
      loaded = true;
      map?.triggerRepaint();
    } catch {
      /* 靜默：拿不到就不顯示 3D，circle 仍在 */
    }
  };

  return {
    id: opts.id ?? "fire-station-3d",
    type: "custom" as const,
    renderingMode: "3d" as const,

    onAdd(mapInstance: MapboxMap, gl: WebGLRenderingContext) {
      map = mapInstance;
      scene.init(gl);
      opts.onSceneReady?.(scene);
      loadData();
    },

    render(_gl: WebGLRenderingContext, matrix: number[]) {
      const show = opts.getIsVisible() && loaded;
      scene.setVisible(show);
      if (!show) return;
      applyCategory();
      const op = opts.getOpacity?.() ?? 0.85;
      if (op !== lastOpacity) { lastOpacity = op; scene.setOpacity(op); }
      const sc = opts.getScale?.() ?? 1;
      if (sc !== lastScale) { lastScale = sc; scene.setScale(sc); }
      scene.render(matrix);
      if (ANIMATE_WHILE_VISIBLE) map?.triggerRepaint();
    },

    onRemove() {
      scene.dispose();
    },
  };
}
