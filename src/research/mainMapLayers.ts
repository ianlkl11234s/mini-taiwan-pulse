import type { MapBridge } from "../chat/types";

export function applyMainMapLayers(
  layers: Record<string, boolean>,
  known: ReadonlySet<string>,
  locked: ReadonlySet<string>,
  bridge: MapBridge,
): void {
  const entries = Object.entries(layers);
  // Validate the whole command before touching any existing switch.
  if (entries.length > 20 || entries.some(([key, on]) => !known.has(key) || typeof on !== "boolean" || (on && locked.has(key)))) {
    throw new Error("UNKNOWN_OR_LOCKED_LAYER");
  }
  for (const on of [false, true]) {
    const keys = entries.filter(([, value]) => value === on).map(([key]) => key);
    if (keys.length) bridge.bulkSetVisibility(keys, on);
  }
  const visible = new Set(bridge.getVisibleLayerKeys());
  if (entries.some(([key, on]) => visible.has(key) !== on)) throw new Error("LAYER_VISIBILITY_CONFLICT");
}

/**
 * Split a scene's desired layers into the ones this map can apply and the ignored keys
 * (unknown, or locked while requested on). The gateway merges every acked patch into the
 * study scene and each later command renders that merged scene, so one bad key (e.g.
 * `bus` instead of `busLive`) used to fail every subsequent command. Inherited bad keys are
 * skipped; only keys sent by the current command count as `rejected` for that command.
 */
export function planMainMapLayers(
  layers: Record<string, boolean> | undefined,
  patchLayers: Record<string, boolean> | undefined,
  known: ReadonlySet<string>,
  locked: ReadonlySet<string>,
): { usable: Record<string, boolean>; ignored: string[]; rejected: string[] } {
  const usable: Record<string, boolean> = {};
  const ignored: string[] = [];
  for (const [key, on] of Object.entries(layers ?? {})) {
    if (known.has(key) && typeof on === "boolean" && !(on && locked.has(key))) usable[key] = on;
    else ignored.push(key);
  }
  const rejected = ignored.filter(key => patchLayers !== undefined && Object.prototype.hasOwnProperty.call(patchLayers, key));
  return { usable, ignored, rejected };
}

/** Keep tracked keys on manual camera changes; read current switches to avoid replaying stale values. */
export function captureLayerOverrides(previous: Record<string, boolean> | undefined, visibleKeys: string[]): Record<string, boolean> {
  const visible = new Set(visibleKeys);
  return Object.fromEntries(Object.keys(previous ?? {}).map(key => [key, visible.has(key)]));
}

/**
 * 還原統計顯示偏好等「系統自己關掉圖層」之後，讓場景裡的期望值跟實際開關一致：
 * 場景要求開、但實際已關的，改成關；不會把沒開的圖層打開，也不動本來就要關的項目。
 * 否則讀回比對會把「成功關掉比較」誤報成圖層衝突，後續重播也會重複要求開兩層。
 */
export function reconcileClosedLayers(layers: Record<string, boolean> | undefined, visibleKeys: readonly string[]): Record<string, boolean> | undefined {
  if (!layers) return layers;
  const visible = new Set(visibleKeys);
  let changed = false;
  const next: Record<string, boolean> = {};
  for (const [key, on] of Object.entries(layers)) {
    const value = on && !visible.has(key) ? false : on;
    if (value !== on) changed = true;
    next[key] = value;
  }
  return changed ? next : layers;
}
