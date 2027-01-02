// Feature popup 內容子面板的 light / dark 主題分發。
//
// FeatureInfoPanel 依 isDarkTheme 算 palette 並用 <FeatureThemeProvider> 包住內容；
// 各 domain 子面板（*Panels.tsx）與 shared.tsx 的 Row/Badge/SourceFooter 用 useFeatureTheme()
// 讀「中性 chrome」色（文字階 / 中性底 / 邊框 / 連結）。
//
// 只處理中性 chrome — accent 藍、狀態色（綠橘紅黃）、各 layer 資料色兩主題共用，不進本 palette。
import { createContext, useContext, type ReactNode } from "react";
import { lightPanelTextColor } from "../../map/colorContrast";
import { COLORS, LIGHT } from "../../styles/designTokens";

export interface FeaturePalette {
  /** 主要數值文字（Row value / 強調）*/
  textStrong: string;
  /** 一般內文 */
  textDefault: string;
  /** 次要 / 標籤（Row label）*/
  textMuted: string;
  /** 最淡 / footer / 註解 */
  textDim: string;
  /** 中性淺底（原 rgba(255,255,255,0.04~0.06) 類）*/
  bgSubtle: string;
  /** 中性較實底（原 rgba(255,255,255,0.08~0.12) 類 / badge off）*/
  bgStrong: string;
  /** 中性邊框 / 分隔線 */
  border: string;
  /** Row 之間的細線（比 border 更淡，B 版密度用）*/
  borderSoft: string;
  /** 連結色（accent-on-white 需加深）*/
  link: string;
  /** 警示（SourceFooter「來源資訊待補」等）*/
  warn: string;
}

export const DARK_FEATURE: FeaturePalette = {
  textStrong: COLORS.textStrong,
  textDefault: COLORS.textDefault,
  textMuted: COLORS.textMuted,
  textDim: COLORS.textDim,
  bgSubtle: "rgba(255,255,255,0.05)",
  bgStrong: "rgba(255,255,255,0.10)",
  border: "rgba(255,255,255,0.10)",
  borderSoft: "rgba(255,255,255,0.06)",
  link: "#7DD3FC",
  warn: COLORS.statusWarn,
};

// 淡色一律取自 designTokens.ts LIGHT（= tokens.css --light-*）。原本的大寫 hex（#1F2937 等）
// 改成 token 的小寫寫法，顏色值相同。
export const LIGHT_FEATURE: FeaturePalette = {
  textStrong: LIGHT.textStrong,
  textDefault: LIGHT.textDefault,
  textMuted: LIGHT.textMuted,
  textDim: LIGHT.textDim,
  bgSubtle: LIGHT.fillSubtle,
  bgStrong: LIGHT.fillStrong,
  border: LIGHT.border,
  borderSoft: LIGHT.borderSoft,
  link: LIGHT.link,
  warn: LIGHT.statusWarn,
};

/** 已經為白底選過的文字色；不含面板底色等 token，否則資料色剛好是白色時會變成白底白字 */
const LIGHT_TEXT_TOKENS = new Set<string>([
  LIGHT.textStrong, LIGHT.textDefault, LIGHT.textMuted, LIGHT.textDim, LIGHT.link, LIGHT.accent, LIGHT.statusWarn, LIGHT.statusErr,
]);

/**
 * 資料色（地圖圓點色、寫死的提示色）當資訊卡文字：暗色原樣；淡色加深到對比 ≥ 4.5，已是淡色文字 token 的不動（pulse-board #405、#409）。
 * 文字放在半透明底塊上時傳 `tint`（該底塊的 background），對比改以疊上底塊後的底色量。
 */
export function dataTextColor(color: string, palette: FeaturePalette, tint?: string): string {
  return palette !== LIGHT_FEATURE || LIGHT_TEXT_TOKENS.has(color) ? color : lightPanelTextColor(color, tint);
}

const FeatureThemeContext = createContext<FeaturePalette>(DARK_FEATURE);

/** 子面板讀主題色。未被 Provider 包住時 fallback 深色（向後相容）。*/
export const useFeatureTheme = (): FeaturePalette => useContext(FeatureThemeContext);

export function FeatureThemeProvider({
  palette,
  children,
}: {
  palette: FeaturePalette;
  children: ReactNode;
}) {
  return <FeatureThemeContext.Provider value={palette}>{children}</FeatureThemeContext.Provider>;
}
