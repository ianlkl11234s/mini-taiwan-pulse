/**
 * 法國圖層 key（B1 P5a）。國家目錄裡**唯一**可以從外面靜態 import 的檔（只有 key 字串，開站成本可忽略）：
 * 型別給 LayerVisibility、packKeys 用；執行期清單給需要「這國有哪些圖層」又不想載入整包的地方。
 * 新增這國的圖層時在這裡加 key（types/index.ts 的 LayerVisibility 由這個型別展開）。
 */
export const FR_LAYER_KEYS = [
  "anfrWirelessSites",
] as const;
export type FrLayerKey = (typeof FR_LAYER_KEYS)[number];
