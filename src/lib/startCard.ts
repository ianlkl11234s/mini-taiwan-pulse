/** 首頁起點卡（design-system §5.48）：關過、或自己開過圖層之後，這個瀏覽器就不再顯示。 */
export const START_CARD_KEY = "pulse.startCard.dismissed.v1";

/** 三個起始問題 → 直接打開的圖層。都是持續更新的台灣資料；換題前先確認圖層仍有即時資料。 */
export const START_QUESTIONS = [
  { layer: "rainGauge", labelKey: "startCard.rain" },
  { layer: "flights", labelKey: "startCard.flights" },
  { layer: "earthquakes", labelKey: "startCard.earthquakes" },
] as const;

export type StartLayer = (typeof START_QUESTIONS)[number]["layer"];

export function readStartCardDismissed(): boolean {
  try {
    return localStorage.getItem(START_CARD_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveStartCardDismissed(): void {
  try {
    localStorage.setItem(START_CARD_KEY, "1");
  } catch { /* 存不了就只在這次瀏覽收起 */ }
}
