/** 鄉鎮檔案面板的停靠位置。首屏的載入外殼（LazyTownProfile）也用，所以獨立一檔，不可引用 townProfileHexLayer 等重模組 */
import { LAYOUT } from "../styles/designTokens";
import { LONG_TERM_BAR_RESERVE_VAR } from "../components/longTermBar/longTermBarLayout";

export const RAIL_W = 56;
/** 左側浮動面板的左緣（與「地方輪廓」面板同位）：rail＋8 */
export const LEFT_DOCK_X = RAIL_W + 8;
/** 檔案面板上緣：一般視窗與「地方輪廓」面板同高（80）；視窗窄於 1000（平板）時右上工具列會換到較低的位置，面板與切換列讓到它下面 */
export const dockTop = (vw: number): number => (vw < 1000 ? 112 : 80);
/** 檔案面板寬度 */
export const PROFILE_WIDTH = 440;
/** 左側浮動檔案（B／C）高度：貼滿到時間軸上方（與地方輪廓面板同一個算式） */
export const leftHeight = (top: number) => `calc(100vh - ${top}px - max(${LAYOUT.mapBottomInset + 56}px, var(${LONG_TERM_BAR_RESERVE_VAR}, 0px)))`;
