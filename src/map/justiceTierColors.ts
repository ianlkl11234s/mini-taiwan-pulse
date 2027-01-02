/**
 * 警察、法院、檢察署的階層 → C-5 類別色盤（mapStyleScale MAP_CATEGORICAL）索引。地圖（overlayRegistry）與圖例（civicServiceLegends）共用。
 * 2026-11-10 使用者同意：原本同色相深淺（警察 4 階藍、法院 6 階紫）在暗底看不到也分不開，改色相分明；
 * 量最多的一階維持機關原本的色相（派出所藍、地方法院／地檢署紫）。挑選與色弱模擬見 docs/design-system/map-layers.md §3.9 C-5。
 */
export const POLICE_TIER_COLOR_KEYS = [
  ["headquarters", 2],
  ["police_dept", 3],
  ["precinct", 6],
  ["substation", 0],
  ["specialized", 1],
  ["security", 4],
] as const;

export const COURT_TIER_COLOR_KEYS = [
  ["supreme", 3],
  ["high", 4],
  ["district", 7],
  ["admin", 2],
  ["ipc", 1],
  ["juvenile_family", 6],
] as const;

export const PROSECUTOR_TIER_COLOR_KEYS = [
  ["supreme", 3],
  ["high", 4],
  ["district", 7],
] as const;

/** 法院點半徑係數（階層越高越大）；檢察署外圈以同級法院為準，才圈得住。 */
const COURT_RADIUS_FACTOR = { supreme: 1.7, high: 1.35, admin: 1.2, ipc: 1.15, juvenile_family: 1.15, district: 0.85 } as const;
/** [縮放層級, 法院基準半徑, 間隙寬, 外圈寬]（px） */
const JUSTICE_ZOOM_STOPS = [[6, 3, 1.2, 1.2], [10, 6, 1.6, 1.8], [14, 9, 2.5, 2.5]] as const;
const byZoom = (value: (stop: (typeof JUSTICE_ZOOM_STOPS)[number]) => unknown): unknown[] =>
  ["interpolate", ["linear"], ["zoom"], ...JUSTICE_ZOOM_STOPS.flatMap((stop) => [stop[0], value(stop)])];
export const courtRadius = (scale: number): unknown[] => {
  const factor = ["match", ["get", "court_type"], ...Object.entries(COURT_RADIUS_FACTOR).flat(), COURT_RADIUS_FACTOR.district];
  return byZoom(([, base]) => ["*", scale * base, factor]);
};
/** 檢察署：間隙內緣＝同級法院半徑；外圈從間隙外緣開始。 */
export const prosecutorRingRadius = (scale: number, outsideGap: boolean): unknown[] => {
  const { supreme, high, district } = COURT_RADIUS_FACTOR;
  const factor = ["match", ["get", "pros_type"], "supreme", supreme, "high", high, district];
  return byZoom(([, base, gap]) => ["+", ["*", scale * base, factor], outsideGap ? gap : 0]);
};
export const PROSECUTOR_RING_GAP = byZoom(([, , gap]) => gap);
export const PROSECUTOR_RING_WIDTH = byZoom(([, , , ring]) => ring);

export const tierColorIndex = (keys: ReadonlyArray<readonly [string, number]>, value: string) => keys.find(([v]) => v === value)?.[1];

/**
 * 警察覆蓋等時圈 overlap_count 色階（step 斷點：1、2、3、5、8、12、20 站）。重疊越多越醒目：
 * 淡底由淺到深（原色）；暗底 2026-11-10 改由暗紅到亮黃（原本最內圈 #7f1d1d 疊暗陸幾乎看不到）。地圖與圖例共用。
 */
export const POLICE_ISO_OVERLAP_BREAKS = [1, 2, 3, 5, 8, 12, 20] as const;
export const POLICE_ISO_OVERLAP_COLORS = {
  light: ["#fef2f2", "#fee2e2", "#fca5a5", "#f87171", "#ef4444", "#dc2626", "#991b1b", "#7f1d1d"],
  dark: ["#9b2c2c", "#b83232", "#d43d2f", "#e8592a", "#f47c2a", "#f9a23a", "#fcc55a", "#fde68a"],
} as const;
