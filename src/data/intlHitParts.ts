/**
 * 國際規格圖層（PhLayerSpec）點擊時命中的子圖層：usePhDataLayer 建層時登記子圖層 id，
 * 點擊端把命中的 id 放進 `_ph_part`，popup 分類（phCatOf）只看那一個子圖層的 getter。
 * 否則同一規格裡「固定類別」的子圖層（例：油氣井一律 well、太陽能一律 solar）會搶走其他子圖層的 popup 配色。
 */
export const PH_HIT_PART_PROP = "_ph_part";
const partIds = new Set<string>();

export function registerPhPartIds(ids: Iterable<string>): void {
  for (const id of ids) partIds.add(id);
}

export function isPhPartId(id: string | undefined): id is string {
  return !!id && partIds.has(id);
}
