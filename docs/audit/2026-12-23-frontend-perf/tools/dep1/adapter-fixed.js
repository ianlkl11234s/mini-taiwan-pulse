// 因果驗證用，不是正式方案：只改 3.26 變動的兩處（transformRequest 變 Promise、Actor.send 不再收 callback）。
// 3.28 起 Style.setSourceType 拿掉，這條路就走不通。
import { PmTilesSource } from "./vendor/mapbox-pmtiles.js";
export class FixedPmTilesSource extends PmTilesSource {
  async loadVectorTile(tile, callback) {
    if (tile.actor && tile.state === "loading") { tile.reloadCallback = callback; return; }
    const map = this.map, ctl = new AbortController();
    tile.request = { abort: () => ctl.abort(), cancel: () => ctl.abort() };
    try {
      const url = map._requestManager.normalizeTileURL(tile.tileID.canonical.url(this.tiles, this.scheme));
      const request = await map._requestManager.transformRequest(url, "Tile"); // 舊版回物件，await 也相容
      const got = await this._protocol.tilev4({ url: request.url }, ctl);
      if (tile.aborted || ctl.signal.aborted) return callback(null);
      if (!tile.actor || tile.state === "expired") tile.actor = this._tileWorkers[url] ||= this.dispatcher.getActor();
      const params = { request, data: { rawData: got.data }, uid: tile.uid, tileID: tile.tileID, tileZoom: tile.tileZoom, zoom: tile.tileID.overscaledZ,
        maxZoom: this.maxzoom, tileSize: this.tileSize * tile.tileID.overscaleFactor(), type: "vector", source: this.id, scope: this.scope, pixelRatio: devicePixelRatio,
        showCollisionBoxes: map.showCollisionBoxes, promoteId: this.promoteId, isSymbolTile: tile.isSymbolTile, renderSourceType: tile.renderSourceType,
        brightness: 0, extraShadowCaster: tile.isExtraShadowCaster, scaleFactor: map.getScaleFactor?.() ?? 1 };
      const data = await (typeof tile.actor.sendCancelable === "function"
        ? tile.actor.send("loadTile", params)
        : new Promise((ok, no) => tile.actor.send("loadTile", params, (e, d) => (e ? no(e) : ok(d)), undefined, true)));
      delete tile.request;
      if (tile.aborted) return callback(null);
      tile.loadVectorData(data, map.painter);
      callback(null, data);
      if (tile.reloadCallback) { const cb = tile.reloadCallback; tile.reloadCallback = null; this.loadVectorTile(tile, cb); }
    } catch (e) { if (e?.name === "AbortError" || ctl.signal.aborted) callback(null); else callback(e); }
  }
}
