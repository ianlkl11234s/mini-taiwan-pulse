// C-5 類別色盤的資料本體。獨立成無相依的小檔：vite.config 載入鏈（layerSearch → 圖層資料）會 import 到色票，不能經過 designTokens／i18n。
// 其他程式照舊從 mapStyleScale 取（它 re-export）。
/**
 * C-5 類別色盤（2026-11-10）：同一機關多階層、原本同色相深淺區分的點圖層（警察、法院、檢察署）改用色相分明的類別色。
 * 兩種底圖各一套、同色相：暗底版在 0.85 透明度疊 `#292828` 對比 ≥ 3.15；淡底版在 0.85 疊 `#f8f8fa` 對比 ≥ 3.4。
 * 順序即挑選順序（貪婪法，前 n 色彼此最遠）：前 4 色兩套 ΔE（OKLab×100）≥ 17.7、
 * 紅綠色弱（protan／deutan）與藍黃色弱（tritan）模擬 ≥ 13；8 色全用時一般 ≥ 10、色弱模擬 ≥ 6。
 * 中性（其他、未分類）用 neutral。新圖層要「類別、無外部語意」的顏色時從這裡取，不要另挑。
 */
export const MAP_CATEGORICAL = {
  dark: ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"],
  light: ["#216bff", "#d93c0f", "#003e5d", "#652800", "#c23fb4", "#006057", "#07873a", "#4840e0"],
  neutral: { dark: "#94a3b8", light: "#64748b" },
} as const;

/**
 * 以 0 為界的雙向色階（ColorBrewer PuOr 6 級，棕橘負、紫正；兩端離 0 最遠＝最深）。統計面（statisticsVisuals 的 diverging）與點圖層（學校十年增減）共用，
 * 不另造色號。暗底版 α 0.75 疊暗陸對比約 2.55／4.62／7.86｜7.85／4.59／2.50。
 */
export const DIVERGING_PU_OR_6 = { light: ["#b35806", "#f1a340", "#fee0b6", "#d8daeb", "#998ec3", "#542788"], dark: ["#c85d03", "#efa448", "#feedd4", "#f0edfe", "#b9a6fe", "#935dde"] } as const;
/**
 * 學校十年增減（6 級）：橘＝減、紫＝增。與 DIVERGING_PU_OR_6 不同：拿掉近白的兩個中間級，改用有色相的淡橘／淡紫，
 * 暗底上「−10～0%」與「0～+10%」一眼分得出來，也不會和不可比的灰撞色。色票出自 ColorBrewer PuOr 11 級（#fdb863、#b2abd2 等），不另造。
 */
export const DIVERGING_SCHOOL_CHANGE_6 = { light: ["#b35806", "#e08214", "#fdb863", "#b2abd2", "#8073ac", "#542788"], dark: ["#c85d03", "#efa448", "#fbd09a", "#c9c0f5", "#9b8de0", "#6f45c4"] } as const;
/**
 * 學校原住民學生占比級距（4 級，低 → 高）：取統計 THEMES.income（cividis 8 階）的第 2／4／6／8 階（測試守與 statisticsVisuals 同值）。
 * 教育 Purples 的暗底版前三階明度太接近，圖上只看得到一種紫；cividis 是黃 → 藍、明度單調遞減，暗底亮底都拉得開。
 */
export const SCHOOL_INDIGENOUS_SHARE_4 = { light: ["#d8c55c", "#8d8778", "#4c526e", "#00224e"], dark: ["#f6e691", "#cac29d", "#8a98dd", "#046de6"] } as const;
