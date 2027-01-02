// 環境污染主題共用常數（介質 / 嚴重度 / 年份）。
// overlayRegistry / LegendPanel / featureInfo panels / useLayerParamsRuntime 共用單一真實來源。
//
// 語意紅線（P0）：EMS_S_01 列管對象 ≠ 污染源。前端一律用：
//   - 污染潛勢設施（regulated facility × 介質 × 嚴重度）
//   - 污染裁處事件（P_46 開罰事件，分重大 / 一般 / 移動污染，可歷史時間軸播放）
//   - 污染場址（EMS_S_07 確認污染場址 = S4）

import { MAP_CATEGORICAL } from "../map/categoricalPalette";

/** 介質 key（設施 5 介質；事件另有 noise / other） */
export type PollutionMedium = "air" | "water" | "waste" | "toxic" | "soil" | "noise" | "other";
export type PollutionPenaltySeverity = "critical" | "high" | "normal" | "mobile";

/**
 * 介質色（2027-01-02 使用者選定「換亮一階」；原本的棕、土黃、橘在暗底太暗且互相撞色）。
 * 六色取自 C-5 類別色盤，暗／淡底各一套；空污用中性灰，兩種底圖都比「其他」醒目。
 */
export const pollutionMediumColor = (medium: PollutionMedium, isDark: boolean): string => {
  if (medium === "air") return isDark ? "#cbd5e1" : "#334155";
  const index = MEDIUM_CATEGORY_INDEX[medium];
  return index === undefined ? MAP_CATEGORICAL.neutral[isDark ? "dark" : "light"] : MAP_CATEGORICAL[isDark ? "dark" : "light"][index]!;
};
/** 介質 → C-5 類別色盤編號：水污藍、廢棄物琥珀、毒化物洋紅、土污綠、噪音朱紅（其他＝中性色）。 */
const MEDIUM_CATEGORY_INDEX: Partial<Record<PollutionMedium, number>> = { water: 0, waste: 3, toxic: 4, soil: 6, noise: 1 };

export const POLLUTION_MEDIUM_LABELS: Record<PollutionMedium, string> = {
  air: "空污 Air",
  water: "水污 Water",
  waste: "廢棄物 Waste",
  toxic: "毒化物 Toxic",
  soil: "土污 Soil",
  noise: "噪音 Noise",
  other: "其他 Other",
};

/** 設施 filter checkbox 用的 5 介質（不含 noise/other，那是事件層的裁處法規類別） */
export const FACILITY_MEDIA: PollutionMedium[] = ["air", "water", "waste", "toxic", "soil"];

/** 裁處事件 medium select 選項（idx 0 = 全部；soil 來自土壤及地下水污染整治法裁處） */
export const PENALTY_MEDIA: PollutionMedium[] = ["air", "water", "waste", "toxic", "soil", "noise", "other"];

/** 嚴重度階梯（S0 潛勢 → S4 確認污染場址） */
export interface SeverityBand {
  sev: number;
  color: string;
  label: string;
}

export const SEVERITY_BANDS: SeverityBand[] = [
  { sev: 0, color: "#fde68a", label: "S0 潛勢（登記未罰）" },
  { sev: 1, color: "#fbbf24", label: "S1 曾違規（罰 ≥1）" },
  { sev: 2, color: "#f97316", label: "S2 慣犯（罰 ≥3）" },
  { sev: 3, color: "#dc2626", label: "S3 重大（連續 / 累計 ≥100 萬）" },
  { sev: 4, color: "#111827", label: "S4 確認污染場址" },
];

/** Mapbox step expression：max_sev → 色（用於 facilities + sites 的 severity styling） */
export const SEVERITY_COLOR_EXPR: unknown[] = [
  "step", ["coalesce", ["to-number", ["get", "max_sev"]], 0],
  SEVERITY_BANDS[0]!.color,
  1, SEVERITY_BANDS[1]!.color,
  2, SEVERITY_BANDS[2]!.color,
  3, SEVERITY_BANDS[3]!.color,
  4, SEVERITY_BANDS[4]!.color,
];

/** 裁處事件 event_medium → 色 */
export const penaltyMediumColorExpr = (isDark: boolean): unknown[] => [
  "match", ["get", "event_medium"],
  ...PENALTY_MEDIA.filter((m) => m !== "other").flatMap((m) => [m, pollutionMediumColor(m, isDark)]),
  pollutionMediumColor("other", isDark),
];

/** 點與外框之間的細縫（px） */
export const PENALTY_FRAME_GAP = 1;

/**
 * 重大裁處半徑：大小 ∝ log10(罰鍰)，全 zoom（含拉到全台 z5）都反映金額，再乘 zoom 微幅放大與使用者 scale。
 * zoom 必須是最外層 interpolate 的輸入，不能再包進 ["*", ...]，否則整層 addLayer 會失敗。
 * `extra`（px）不隨縮放變化，給外框留細縫用。
 */
export const penaltyCriticalRadius = (scale: number, extra: number): unknown[] => {
  const moneyR: unknown[] = [
    "interpolate", ["linear"],
    ["log10", ["max", 10, ["coalesce", ["to-number", ["get", "penalty_money"]], 10]]],
    3, 2,   // ≤1千
    4, 3,   // 1萬
    5, 4.5, // 10萬
    6, 6.5, // 100萬
    7, 8.5, // 1千萬
    9, 11,  // ≥1億
  ];
  const at = (factor: number) => (extra ? ["+", ["*", scale, factor, moneyR], extra] : ["*", scale, factor, moneyR]);
  return ["interpolate", ["linear"], ["zoom"], 5, at(0.85), 10, at(1.1), 14, at(1.6)];
};

export const PENALTY_SEVERITY_LABELS: Record<PollutionPenaltySeverity, string> = {
  critical: "重大裁處",
  high: "高額一般裁處",
  normal: "一般裁處",
  mobile: "移動污染",
};

export const PENALTY_SEVERITY_COLORS: Record<PollutionPenaltySeverity, string> = {
  critical: "#ef4444",
  high: "#f59e0b",
  normal: "#94a3b8",
  mobile: "#22c55e",
};

export const PENALTY_CRITICAL_FILTER: unknown[] = ["==", ["get", "severity_event"], "critical"];
/** 連續處罰或停工（重大裁處的外框編碼；圖例 legend.environment.penaltyNote）。 */
export const PENALTY_REPEAT_OR_STOP: unknown[] = [
  "any",
  ["==", ["coalesce", ["to-number", ["get", "is_continuous"]], 0], 1],
  ["==", ["coalesce", ["to-number", ["get", "is_stop_order"]], 0], 1],
];
/** 重大裁處外框：只給連續處罰／停工。 */
export const PENALTY_CRITICAL_FRAME_FILTER: unknown[] = ["all", PENALTY_CRITICAL_FILTER, PENALTY_REPEAT_OR_STOP];
export const PENALTY_GENERAL_FILTER: unknown[] = [
  "any",
  ["==", ["get", "severity_event"], "high"],
  ["==", ["get", "severity_event"], "normal"],
];
export const PENALTY_MOBILE_FILTER: unknown[] = ["==", ["get", "severity_event"], "mobile"];

/** 裁處事件年份範圍（來源 P_46 penalty_year 2010–2026） */
export const PENALTY_YEAR_MIN = 2010;
export const PENALTY_YEAR_MAX = 2026;

export function pollutionYearOptions(): { label: string; value: string }[] {
  const opts = [{ label: "全部年份 All", value: "0" }];
  for (let y = PENALTY_YEAR_MIN; y <= PENALTY_YEAR_MAX; y++) {
    opts.push({ label: String(y), value: String(y) });
  }
  return opts;
}

/** 播放模式：0 = 累積至該年、1 = 僅該年 */
export const PENALTY_MODE_OPTIONS: { label: string; value: string }[] = [
  { label: "累積 ≤ 該年", value: "0" },
  { label: "僅該年", value: "1" },
];
