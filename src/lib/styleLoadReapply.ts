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
