export const choiceKey = "pulse.ga4.choice.v1";
export type AnalyticsChoice = "granted" | "denied";

export function readChoice(): AnalyticsChoice | null {
  try {
    const value = localStorage.getItem(choiceKey);
    if (value === "granted" || value === "denied") return value;
  } catch { /* 儲存空間不可用時不啟用分析 */ }
  return null;
}

export function saveChoice(value: AnalyticsChoice): boolean {
  try {
    localStorage.setItem(choiceKey, value);
    return true;
  } catch {
    return false;
  }
}

export const choiceLabels = {
  "zh-TW": {
    message: "允許 Google Analytics 使用分析 Cookie，統計地圖操作和回訪嗎？拒絕不影響地圖使用。",
    allow: "允許", deny: "拒絕", privacy: "隱私說明", error: "無法儲存選擇，請檢查瀏覽器設定。",
  },
  en: {
    message: "Allow Google Analytics cookies to measure map interactions and return visits? You can use the map either way.",
    allow: "Allow", deny: "Decline", privacy: "Privacy", error: "Could not save your choice. Check your browser settings.",
  },
  ja: {
    message: "地図の操作と再訪を集計するため、Google Analytics の分析用 Cookie を許可しますか？拒否しても地図は使えます。",
    allow: "許可する", deny: "拒否する", privacy: "プライバシー", error: "設定を保存できません。ブラウザの設定をご確認ください。",
  },
};
