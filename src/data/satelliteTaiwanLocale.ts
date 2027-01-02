/**
 * 台灣衛星中文化 / 用途短描 / 中文簡稱
 *
 * 為什麼 hardcode？
 * - UCS catalog 沒有「中文名」「中文用途」欄位
 * - 清單少且穩定；沒列到的顯示登錄名（例 IRIS-F2）
 * - 與 collector 資料無關，純 i18n / 標籤層
 *
 * 不在 DB 是因為這是 UI label，跨環境共用、改動風險低；
 * 若日後 TASA 多發射，仍是 commit 一次更新一行即可；NORAD 編號要對過公開目錄
 * （celestrak.org/satcat）再填，填錯會把中文名貼到別顆衛星（2027-01-02 清掉 10 個錯號）。
 */

export interface TaiwanSatLocale {
  zh: string;          // 福衛 8 號 A
  use: string;         // 光學遙測 / 氣象掩星 / GNSS-R 海風 / 通訊實驗 / AIS 船舶
  tier: "core" | "research" | "legacy"; // 現役主力 / 學研 / 超齡服役
  launch: string;      // YYYY-MM（給 §C 依發射日 DESC 排序用）
}

/** key = NORAD ID */
export const TAIWAN_SAT_LOCALE: Record<number, TaiwanSatLocale> = {
  // FORMOSAT-3 6 顆（2006 發射，~20 yr，已超齡）
  29047: { zh: "福衛 3 號 1", use: "氣象掩星", tier: "legacy", launch: "2006-04" },
  29048: { zh: "福衛 3 號 2", use: "氣象掩星", tier: "legacy", launch: "2006-04" },
  29050: { zh: "福衛 3 號 4", use: "氣象掩星", tier: "legacy", launch: "2006-04" },
  29051: { zh: "福衛 3 號 5", use: "氣象掩星", tier: "legacy", launch: "2006-04" },
  29052: { zh: "福衛 3 號 6", use: "氣象掩星", tier: "legacy", launch: "2006-04" },
  // FORMOSAT-5（2017）
  42920: { zh: "福衛 5 號", use: "光學遙測", tier: "core", launch: "2017-08" },
  // FORMOSAT-7（2019, 6 顆；編號不連續，同批發射的 44345–44348 是火箭殘骸與美國衛星）
  44349: { zh: "福衛 7 號 1", use: "氣象掩星", tier: "core", launch: "2019-06" },
  44351: { zh: "福衛 7 號 2", use: "氣象掩星", tier: "core", launch: "2019-06" },
  44343: { zh: "福衛 7 號 3", use: "氣象掩星", tier: "core", launch: "2019-06" },
  44350: { zh: "福衛 7 號 4", use: "氣象掩星", tier: "core", launch: "2019-06" },
  44358: { zh: "福衛 7 號 5", use: "氣象掩星", tier: "core", launch: "2019-06" },
  44353: { zh: "福衛 7 號 6", use: "氣象掩星", tier: "core", launch: "2019-06" },
  // TRITON 獵風者（FORMOSAT-7R，2023-10）
  58017: { zh: "獵風者", use: "GNSS-R 海風", tier: "core", launch: "2023-10" },
  // FORMOSAT-8A（2025-11）
  66666: { zh: "福衛 8A", use: "光學遙測", tier: "core", launch: "2025-11" },
};

/** 給 §C TWFleetSection 用：拿不到 locale 就 fallback 顯示 UCS name */
export function localeForTaiwanSat(norad: number): TaiwanSatLocale | null {
  return TAIWAN_SAT_LOCALE[norad] ?? null;
}
