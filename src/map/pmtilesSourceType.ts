// PMTiles SourceType 共用註冊。
//
// 原本 agriculture / fire / medical 三個 factory 各養一份 registerSourceTypeOnce
// + module flag，且 fire/medical 依賴「MapView 先 ensure agriculture」的呼叫順序
// 才不會重複註冊。統一收斂到這裡：誰先呼叫誰註冊，其餘 no-op。
import mapboxgl from "mapbox-gl";
// mapbox-pmtiles 的 package.json "main" 直接指 src/*.ts，會牽動 TS 編譯
// 套件原始檔；改 import dist/ 的 ESM build 並局部宣告型別繞過。
// @ts-expect-error 套件未提供 ESM build 的型別宣告
import { PmTilesSource } from "mapbox-pmtiles/dist/mapbox-pmtiles.js";
import { PMTILES_SOURCE_TYPE } from "./pmtilesConstants";

/**
 * mapbox-pmtiles 的 `load()` 無條件用檔頭 `maxZoom` 蓋掉來源設定，呼叫端傳的 `maxzoom` 從來沒有效果。
 * 同一個檔裡各子圖層切到的層級不同時（例：一層到 z10、另一層到 z12），放大超過較小者後那一層會整個消失。
 * 呼叫端有給 maxzoom、且介於檔頭 minZoom 與 maxZoom 之間時以呼叫端為準（Mapbox 改用該層圖磚過度放大），否則維持檔頭值。
 */
export function capHeaderMaxzoom<H extends { minZoom: number; maxZoom: number }>(header: H, maxzoom: unknown): H {
  return typeof maxzoom === "number" && maxzoom >= header.minZoom && maxzoom < header.maxZoom
    ? { ...header, maxZoom: maxzoom }
    : header;
}

type CapInternals = {
  _implementation?: { maxzoom?: number };
  _instance: { getHeader: () => Promise<{ minZoom: number; maxZoom: number }> };
};

export class CappedPmTilesSource extends (PmTilesSource as new (...args: unknown[]) => object) {
  load(callback?: unknown): Promise<unknown> {
    const { _implementation, _instance } = this as unknown as CapInternals;
    // 套件的 load() 只從 `_instance.getHeader()` 取層級，`tileBounds` 與 `maxzoom` 都由它派生；圖磚讀取不經過這裡。
    const getHeader = _instance.getHeader.bind(_instance);
    _instance.getHeader = async () => capHeaderMaxzoom(await getHeader(), _implementation?.maxzoom);
    const parentLoad = (PmTilesSource as unknown as { prototype: { load: (cb?: unknown) => Promise<unknown> } }).prototype.load;
    return parentLoad.call(this, callback);
  }
}

let registered = false;

export function registerPmtilesSourceTypeOnce(): void {
  if (registered) return;
  registered = true;
  const actualType = (PmTilesSource as unknown as { SOURCE_TYPE: string }).SOURCE_TYPE;
  if (actualType !== PMTILES_SOURCE_TYPE) {
    // 套件升版改了常數 → 立刻在 console 暴露，避免 silent 失效
    console.error(
      `[pmtiles] SOURCE_TYPE 不一致：mapbox-pmtiles="${actualType}" vs constants="${PMTILES_SOURCE_TYPE}"`,
    );
  }
  try {
    const Style = (mapboxgl as unknown as {
      Style: { setSourceType: (type: string, impl: unknown) => void };
    }).Style;
    Style.setSourceType(actualType, CappedPmTilesSource);
  } catch {
    // 已註冊過（mapbox 重複註冊會 throw），忽略
  }
}
