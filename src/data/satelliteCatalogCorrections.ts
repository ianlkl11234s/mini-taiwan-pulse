/**
 * 衛星國別更正表：資料庫的國別來自 UCS 衛星資料庫（匯入後不再更新），和公開衛星目錄的登記國不符、
 * 或身分未定的編號列在這裡，一律不顯示（站主 2027-01-02：和實際狀況有出入就移出）。
 * 依據：CelesTrak SATCAT（https://celestrak.org/pub/satcat.csv）的 OWNER 欄，2027-01-02 核對全部 657 顆。
 * 資料庫改用公開目錄的登記國之後，這份表就可以刪掉。已墜毀的衛星不列在這裡，由 satelliteLoader 依追蹤狀態濾掉。
 */
export interface SatelliteCorrection {
  /** 公開目錄的名稱 */
  catalogName: string;
  /** 公開目錄的登記國代碼；TBD＝身分未定 */
  owner: string;
  /** 原本被算在哪裡、為什麼移出 */
  reason: string;
}

export const SATELLITE_CORRECTIONS: Readonly<Record<number, SatelliteCorrection>> = {
  39427: { catalogName: "TRITON-1", owner: "UK", reason: "英國的船舶訊號試驗衛星，因名稱和獵風者相同被算進台灣" },
  43678: { catalogName: "DIWATA-2B", owner: "RP", reason: "菲律賓衛星，原本算在日本" },
  55053: { catalogName: "EOSSAT-1", owner: "SAFR", reason: "南非衛星，原本算在美國" },
  50993: { catalogName: "ION SCV-004", owner: "IT", reason: "義大利的衛星運載平台，原本算在美國；用途不是軍事或地球觀測，不改列義大利" },
  42849: { catalogName: "CICERO 3", owner: "NOR", reason: "登記挪威且已停用，原本以 OBJECT AA 算在美國" },
  42848: { catalogName: "OBJECT Z", owner: "TBD", reason: "身分未定，無法確認是哪一顆" },
  43822: { catalogName: "OBJECT BS", owner: "TBD", reason: "身分未定，無法確認是哪一顆" },
};

export const isCorrectedOut = (noradId: number): boolean => noradId in SATELLITE_CORRECTIONS;
