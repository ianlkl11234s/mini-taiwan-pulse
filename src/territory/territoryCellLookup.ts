/**
 * 固定格子大小時點格子：卡片要那一格的全部屬性。欄位包一欄一段，要全部屬性得發幾十個小 Range，
 * 改成取 PMTiles 裡該級原生縮放（res9＝z12、res8＝z11、res7＝z10、res6＝z8、res5＝z7）含點擊點的那一張磚，
 * 解碼後找同一個 h3。屬性與自動模式 queryRenderedFeatures 讀到的是同一份磚內資料，卡片內容一致。
 */
import { PMTiles } from "pmtiles";
import { VectorTile } from "@mapbox/vector-tile";
import Pbf from "pbf";
import { withLoading } from "../lib/loadingRegistry";
import { TERRITORY_PMTILES_URL, TERRITORY_SOURCE_LAYER, type TerritoryRes } from "./territoryAttributes";

/** 各級在 PMTiles 裡的原生縮放（磚分配：res5 z4–7、res6 z8、res7 z9–10、res8 z11、res9 z12） */
export const NATIVE_ZOOM: Record<TerritoryRes, number> = { 5: 7, 6: 8, 7: 10, 8: 11, 9: 12 };

/** 經緯度 → 該縮放的磚座標 */
export function tileOf(lng: number, lat: number, z: number): [number, number] {
  const n = 2 ** z;
  const x = Math.floor(((lng + 180) / 360) * n);
  const r = (lat * Math.PI) / 180;
  const y = Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n);
  return [Math.min(n - 1, Math.max(0, x)), Math.min(n - 1, Math.max(0, y))];
}

let archive: PMTiles | null = null;
const tileCache = new Map<string, Promise<VectorTile | null>>();
const TILE_CACHE_MAX = 16;

function loadTile(z: number, x: number, y: number, label: string): Promise<VectorTile | null> {
  const key = `${z}/${x}/${y}`;
  const hit = tileCache.get(key);
  if (hit) return hit;
  archive ??= new PMTiles(new URL(TERRITORY_PMTILES_URL, window.location.href).href);
  const p = withLoading(`territory-cell-tile-${key}`, label, archive.getZxy(z, x, y).then((r) => (r?.data ? new VectorTile(new Pbf(new Uint8Array(r.data))) : null)));
  tileCache.set(key, p);
  p.catch(() => tileCache.delete(key));
  while (tileCache.size > TILE_CACHE_MAX) tileCache.delete(tileCache.keys().next().value!);
  return p;
}

/** 取該格的磚內屬性；找不到（海上、磚缺）回 null */
export async function lookupCellProps(res: TerritoryRes, lng: number, lat: number, h3: string, label: string): Promise<Record<string, unknown> | null> {
  const z = NATIVE_ZOOM[res];
  const [x, y] = tileOf(lng, lat, z);
  const tile = await loadTile(z, x, y, label);
  const layer = tile?.layers[TERRITORY_SOURCE_LAYER];
  if (!layer) return null;
  for (let i = 0; i < layer.length; i++) {
    const props = layer.feature(i).properties;
    if (String(props.h3) === h3) return { ...props };
  }
  return null;
}
