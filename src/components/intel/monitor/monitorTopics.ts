import { createContext, useContext, useLayoutEffect } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { MonitorWidgetId } from "./monitorLayout";
import type { PressureSignal } from "../../../data/intelLoaders";

export const topics = {
  民生: ["powerCard", "erCongestion", "foodPriceBoard", "situationCards", "internetHealth"],
  交通: ["traDelay", "airportPax"],
  災防: ["alertBoard", "hazardStrip", "typhoon", "earthquake", "lightning", "radiation"],
  威脅: ["plaBoard", "vesselZone", "isrSatellitePasses"],
  社會: ["newsFeed", "hotZones", "triage", "timeline"],
  其他: ["taiex", "prison", "liveWall"],
} satisfies Record<string, MonitorWidgetId[]>;
export type Topic = keyof typeof topics;
/** 有摘要的分類；「其他」只放圖表，不判斷異常 */
export type BriefTopic = Exclude<Topic, "其他">;
/** 總覽（null）也有摘要 */
export const isBriefTopic = (t: Topic | null): t is BriefTopic | null => t !== "其他";
/** 水庫與河川細節收在這一類 */
export const WATER_TOPIC = "民生" satisfies BriefTopic;
export const topicLabel = (t: Topic) => ({ 災防: "災害與天氣", 威脅: "國家安全" } as Partial<Record<Topic, string>>)[t] ?? t;
export function topicOf(id: MonitorWidgetId) {
  return (Object.keys(topics) as Topic[]).find((t) => (topics[t] as MonitorWidgetId[]).includes(id)) ?? null;
}

export const signals = {
  民生: [
    ["power", "供電"],
    ["er", "急診"],
    ["aqi", "空品"],
  ],
  交通: [
    ["road", "道路事件"],
    ["freeway", "國道壅塞"],
    ["flight", "空域活動"],
  ],
  災防: [
    ["rain", "降雨"],
    ["pumb", "北市抽水站"],
    ["earthquake", "地震"],
    ["alert", "警報"],
  ],
} as const;
export function pressureItems(topic: keyof typeof signals, rows: PressureSignal[]) {
  return signals[topic].map(([id, label]) => {
    const value = rows.find((row) => row.id === id)?.score;
    return {
      label,
      score:
        value !== undefined && Number.isFinite(value) && value >= 0 && value <= 100
          ? Math.round(value)
          : null,
    };
  });
}

// Publish only the already resolved card values. No second request or shared data cache.
type WatchId = (typeof topics.威脅)[number];
export interface WatchObservation {
  day: string;
  value: number | null;
}
export interface WatchValue extends WatchObservation {
  /** 同一張卡已取得的日序列；null 是缺測，不可當 0。 */
  history: readonly WatchObservation[];
}
export type WatchValues = Partial<Record<WatchId, WatchValue | null>>;
export const WatchContext = createContext<Dispatch<SetStateAction<WatchValues>> | null>(null);
export function useWatchValue(id: WatchId, next: WatchValues[WatchId]) {
  const setWatch = useContext(WatchContext);
  useLayoutEffect(() => {
    setWatch?.((previous) => (previous[id] === next ? previous : { ...previous, [id]: next }));
  }, [setWatch, id, next]);
}
