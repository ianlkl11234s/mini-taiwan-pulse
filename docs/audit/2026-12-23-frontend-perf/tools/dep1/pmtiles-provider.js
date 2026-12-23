// 自製 TileProvider（mapbox-gl ≥3.21 的 addTileProvider；d.ts 標 @experimental／@private）。
// 在 mapbox 的 worker 裡以 import() 載入，只用 pmtiles 套件與 fetch，不碰任何內部物件。
import { PMTiles } from "./vendor/pmtiles.js";
export default class PulsePmtilesProvider {
  constructor(options) { this.archive = new PMTiles(options.url); }
  async load() {
    const [h, meta] = await Promise.all([this.archive.getHeader(), this.archive.getMetadata()]);
    return { tiles: [`${this.archive.source.getKey()}/{z}/{x}/{y}`], minzoom: h.minZoom, maxzoom: h.maxZoom,
      bounds: [h.minLon, h.minLat, h.maxLon, h.maxLat], attribution: meta?.attribution, vector_layers: meta?.vector_layers };
  }
  async loadTile({ z, x, y }, { signal }) {
    const r = await this.archive.getZxy(z, x, y, signal);
    return r ? { data: r.data, cacheControl: r.cacheControl, expires: r.expires } : { data: null };
  }
}
