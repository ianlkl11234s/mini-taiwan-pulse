import { supabase } from "../lib/supabase";
import { withLoading } from "../lib/loadingRegistry";
import { cachedByKey } from "../lib/loaderCache";
import type { MessageKey } from "../i18n/keys";
import { parseTimeline } from "./iotWraRiverLoader";

/**
 * 桃園市自建水位站（桃園市政府水務局，data.gov.tw 178962，每 10 分鐘）
 * 後端：gis-platform migration 594 `get_taoyuan_water_day(date)`，每站一列、時序編碼 "epoch,公尺;…"。
 * 警戒值是桃園自己訂的，只能和本來源的水位比；不可拿去比水利署 IoT 站（起算點可能不同）。
 */
export interface TaoyuanWaterDayRow {
  station_id: string; name: string; town: string | null; lat: number; lng: number;
  /** null＝市府未設定，不是 0 */
  yellow_alert_m: number | null; red_alert_m: number | null;
  timeline: string; point_count: number;
}
export interface TaoyuanWaterStation extends Omit<TaoyuanWaterDayRow, "timeline" | "point_count"> { readings: { t: number; v: number }[] }

export type TaoyuanWaterStatus = "red" | "yellow" | "normal" | "unset" | "stale";
export const TAOYUAN_WATER_COLORS: Record<TaoyuanWaterStatus, string> = {
  red: "#ef4444", yellow: "#facc15", normal: "#3b82f6", unset: "#a78bfa", stale: "#6b7280",
};
export const TAOYUAN_WATER_STATUS_KEYS = {
  red: "legend.water.taoyuan.red", yellow: "legend.water.taoyuan.yellow", normal: "legend.water.taoyuan.normal",
  unset: "legend.water.taoyuan.unset", stale: "legend.water.taoyuan.stale",
} as const satisfies Record<TaoyuanWaterStatus, MessageKey>;
/** 每 10 分鐘一筆；超過 2 小時沒有新讀值就不再當成目前水位判斷 */
export const TAOYUAN_WATER_STALE_SEC = 2 * 3600;

export function taoyuanWaterStatus(value: number, yellow: number | null, red: number | null, ageSec: number): TaoyuanWaterStatus {
  if (ageSec > TAOYUAN_WATER_STALE_SEC) return "stale";
  if (yellow === null && red === null) return "unset";
  if (red !== null && value >= red) return "red";
  if (yellow !== null && value >= yellow) return "yellow";
  return "normal";
}

async function fetchDay(dateKey: string): Promise<TaoyuanWaterStation[]> {
  const { data, error } = await withLoading(`taoyuan-water-day-${dateKey}`, `桃園水位站 ${dateKey}`, supabase.rpc("get_taoyuan_water_day", { p_target_day: dateKey }));
  if (error) throw new Error(`get_taoyuan_water_day(${dateKey}): ${error.message}`);
  return ((data ?? []) as TaoyuanWaterDayRow[]).map(({ timeline, point_count: _n, ...station }) => ({ ...station, readings: parseTimeline(timeline) }));
}

/** 某日（台灣時間）全部測站；4 分鐘快取，圖層每 5 分鐘重抓一次當天 */
export const fetchTaoyuanWaterDay = cachedByKey(fetchDay, 4 * 60_000);

/** 某個時刻每站最近一筆讀值；那個時刻以前當天還沒有讀值的站不畫 */
export function taoyuanWaterFC(stations: readonly TaoyuanWaterStation[], t: number): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: stations.flatMap(({ readings, lat, lng, ...s }) => {
      let r: { t: number; v: number } | undefined;
      for (let i = readings.length - 1; i >= 0; i--) if (readings[i]!.t <= t) { r = readings[i]; break; }
      if (!r) return [];
      return [{
        type: "Feature" as const,
        geometry: { type: "Point" as const, coordinates: [lng, lat] },
        properties: { ...s, county: "桃園市", value: r.v, observed_at: new Date(r.t * 1000).toISOString(), status: taoyuanWaterStatus(r.v, s.yellow_alert_m, s.red_alert_m, t - r.t) },
      }];
    }),
  };
}
