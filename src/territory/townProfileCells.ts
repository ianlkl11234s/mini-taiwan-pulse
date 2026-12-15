/**
 * 鄉鎮檔案的六角格資料：只取這個鄉鎮 bbox 內那幾張 PMTiles 磚（res8＝z11、res9＝z12），解碼後留下 town_code 相符的格子，
 * 組成小小的 GeoJSON 交給地圖。和地圖縮放無關——大鄉鎮縮小看全境時一樣是 500 m 格，不必整包欄位包、也不吃預設的粗格磚。
 * 磚內每格已帶 town_code、ghsl_pop_2020、transit_level、各災害比例（與輪廓卡讀到的同一份）。
 */
import { PMTiles } from "pmtiles";
import { VectorTile } from "@mapbox/vector-tile";
import Pbf from "pbf";
import { cellToBoundary } from "h3-js";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { withLoading } from "../lib/loadingRegistry";
import { TERRITORY_PMTILES_URL, TERRITORY_SOURCE_LAYER } from "./territoryAttributes";
import { GRID_FIELDS } from "./townProfileThemes";
import { tileOf } from "./territoryCellLookup";

/** 地圖畫格子需要的欄位（其餘不帶，GeoJSON 才小） */
const KEEP = ["h3", "town_code", "res", "ghsl_pop_2020", "transit_level", "landslide_hist_ratio"] as const;
export const TILES_MAX = 60;

let archive: PMTiles | null = null;
const tileCache = new Map<string, Promise<VectorTile | null>>();

function loadTile(z: number, x: number, y: number): Promise<VectorTile | null> {
  const key = `${z}/${x}/${y}`;
  const hit = tileCache.get(key);
  if (hit) return hit;
  archive ??= new PMTiles(new URL(TERRITORY_PMTILES_URL, window.location.href).href);
  const p = archive.getZxy(z, x, y).then((r) => (r?.data ? new VectorTile(new Pbf(new Uint8Array(r.data))) : null));
  tileCache.set(key, p);
  p.catch(() => tileCache.delete(key));
  while (tileCache.size > 24) tileCache.delete(tileCache.keys().next().value!);
  return p;
}

/** bbox 覆蓋的磚座標（純函式，測試用）；超過 TILES_MAX 張代表選錯解析度 */
export function tilesCovering(bbox: [number, number, number, number], z: number): [number, number][] {
  const [x0, y1] = tileOf(bbox[0], bbox[1], z);
  const [x1, y0] = tileOf(bbox[2], bbox[3], z);
  const out: [number, number][] = [];
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) out.push([x, y]);
  return out;
}

export type TownCells = FeatureCollection<Geometry, Record<string, unknown>>;
export const EMPTY_CELLS: TownCells = { type: "FeatureCollection", features: [] };

/** 取某鄉鎮在磚縮放 z 的格子；失敗會丟出（loadingRegistry 會標記），呼叫端顯示重試 */
export function loadTownCells(code: string, bbox: [number, number, number, number], z: number, label: string): Promise<TownCells> {
  const keys = z === 11 ? [...KEEP, ...GRID_FIELDS] : [...KEEP, "debris_flow_ratio", "flood650_ratio"];
  const tiles = tilesCovering(bbox, z);
  if (tiles.length > TILES_MAX) return Promise.reject(new Error(`磚數過多 ${tiles.length}`));
  return withLoading(`territory-town-cells-${code}-${z}`, label, Promise.all(tiles.map(([x, y]) => loadTile(z, x, y))).then((vts) => {
    const seen = new Set<string>();
    const features: Feature<Geometry, Record<string, unknown>>[] = [];
    vts.forEach((vt) => {
      const layer = vt?.layers[TERRITORY_SOURCE_LAYER];
      if (!layer) return;
      for (let k = 0; k < layer.length; k++) {
        const f = layer.feature(k);
        if (String(f.properties.town_code) !== code) continue;
        const h3 = String(f.properties.h3);
        if (seen.has(h3)) continue; // 同一格跨磚界會在兩張磚都出現
        seen.add(h3);
        // 磚會把跨磚界的格子切開：用 h3 編號重建完整六角形（不留磚縫）
        const ring = cellToBoundary(h3, true);
        ring.push(ring[0]!);
        const props: Record<string, unknown> = {};
        for (const key of keys) if (f.properties[key] !== undefined) props[key] = f.properties[key];
        features.push({ type: "Feature", geometry: { type: "Polygon", coordinates: [ring] }, properties: props });
      }
    });
    return { type: "FeatureCollection", features } as TownCells;
  }));
}
