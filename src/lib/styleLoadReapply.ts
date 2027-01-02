/**
 * 底圖換樣式後重新套用圖層：style.load 之後排一個 0ms 計時器再套。
 * 清理時必須同時取消已排的計時器，否則圖層被隱藏或撤權後它還會把資料加回地圖。
 */
export function reapplyOnStyleLoad(
  map: { on(type: "style.load", cb: () => void): unknown; off(type: "style.load", cb: () => void): unknown },
  apply: () => void,
): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const onStyleLoad = () => { timer = setTimeout(apply, 0); };
  map.on("style.load", onStyleLoad);
  return () => { map.off("style.load", onStyleLoad); clearTimeout(timer); };
}

/**
 * 掛載圖層並在換底圖後重掛。先直接試；底圖還不能寫入（addSource／addLayer 丟錯）時，等 idle 再試。
 * 不用 isStyleLoaded() 判斷：只要有圖磚在載入它就回 false，而 style.load 可能早已發生過，
 * 「沒載好就放棄、只等 style.load」會讓圖層永遠不出現（pulse-board #413）。
 */
export function mountOnStyle(
  map: Parameters<typeof reapplyOnStyleLoad>[0] & { on(type: "idle", cb: () => void): unknown; off(type: "idle", cb: () => void): unknown },
  mount: () => void,
): () => void {
  const attempt = () => {
    map.off("idle", attempt);
    try { mount(); } catch { map.on("idle", attempt); }
  };
  attempt();
  const offStyleLoad = reapplyOnStyleLoad(map, attempt);
  return () => { offStyleLoad(); map.off("idle", attempt); };
}
