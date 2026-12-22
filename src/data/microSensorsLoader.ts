/**
 * microSensorsLoader — 微型感測器：環境部 PM2.5（source='colife_epa'）＋臺中市（source='taichung'）。
 * LASS AirBox（source='lass_airbox'）2026-09-01 起上游停更，2026-12-22 站主決定下架：點位與來源狀態都濾掉
 *
 * - get_micro_sensors_latest_packed：每裝置最新一筆，只回最近 1 小時內有觀測的點，整包一個 jsonb
 *   （gis-platform mig 595；約 1 萬列，不受 PostgREST 列數上限影響）。migration 未套時退回
 *   get_micro_sensors_latest（mig 573，只有臺中）。
 * - 環境部感測器只有 PM2.5：溫度／濕度是 NULL。與臺中裝置代碼相同的感測器由 DB 去重（臺中優先）。
 * - get_micro_sensor_sources：每個來源的最新上游觀測時間（mig 573），圖例據此顯示「來源停更」。
 *   migration 未套時函式不存在 → 回空陣列、不顯示提示，圖層照常。
 */

import { supabase } from "../lib/supabase";
import { withLoading } from "../lib/loadingRegistry";
import { cachedOnce } from "../lib/loaderCache";
import {
  microSensorPm25Color,
  microSensorTemperatureColor,
  microSensorHumidityColor,
} from "./microSensorTypes";
import type { MicroSensor } from "../types";
import type { MessageKey } from "../i18n/keys";

/** 已下架的來源：DB 仍有舊資料，前端一律不顯示 */
const RETIRED_SOURCES: ReadonlySet<string> = new Set(["lass_airbox"]);

interface RawRow {
  device_id: string;
  source: string;
  area: string | null;
  app: string | null;
  /** 站名。DB live.micro_sensor_readings 有存，但 RPC 升級前不會回傳 → 必須 null-safe */
  site_name?: string | null;
  lon: number;
  lat: number;
  observed_at: string;
  pm25: number | null;
  pm10: number | null;
  pm1: number | null;
  temperature: number | null;
  humidity: number | null;
}

function toSensor(r: RawRow): MicroSensor {
  return {
    deviceId: r.device_id,
    siteName: r.site_name ?? null,
    source: r.source,
    area: r.area,
    app: r.app,
    lon: r.lon,
    lat: r.lat,
    observedAt: r.observed_at,
    pm25: r.pm25,
    pm10: r.pm10,
    pm1: r.pm1,
    temperature: r.temperature,
    humidity: r.humidity,
  };
}

async function fetchMicroSensorsLatestUncached(): Promise<MicroSensor[]> {
  const { data, error } = await withLoading(
    "micro-sensors:latest",
    "微型感測器",
    Promise.resolve(supabase.rpc("get_micro_sensors_latest_packed")).then((res) =>
      res.error && isMissingRpc(res.error) ? supabase.rpc("get_micro_sensors_latest") : res,
    ),
  );
  if (error) throw new Error(`get_micro_sensors_latest: ${error.message}`);
  return ((data ?? []) as RawRow[]).filter((r) => !RETIRED_SOURCES.has(r.source)).map(toSensor);
}

const fetchMicroSensorsLatestCached = cachedOnce(fetchMicroSensorsLatestUncached, 5 * 60_000);

/** 最新微感測快照。5min TTL 快取，toggle 不重抓 */
export function fetchMicroSensorsLatest(): Promise<MicroSensor[]> {
  return fetchMicroSensorsLatestCached();
}

/**
 * 三種顯示模式的顏色一次全烤進 properties（色階 SSOT = data/microSensorTypes.ts）：
 * 切模式時 hook 只需 setPaintProperty 換 `["get", colorPm25|colorTemp|colorHum]`，
 * 不必重建 GeoJSON。缺值一律吃 MICRO_SENSOR_NO_DATA_COLOR 中性灰。
 */
export function buildMicroSensorsGeoJSON(sensors: MicroSensor[]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: sensors.map((s) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [s.lon, s.lat] },
      properties: {
        deviceId: s.deviceId,
        siteName: s.siteName ?? "",
        source: s.source,
        area: s.area ?? "",
        app: s.app ?? "",
        observedAt: s.observedAt,
        pm25: s.pm25 ?? -1,
        pm10: s.pm10 ?? -1,
        pm1: s.pm1 ?? -1,
        temperature: s.temperature ?? -999,
        humidity: s.humidity ?? -1,
        colorPm25: microSensorPm25Color(s.pm25),
        colorTemp: microSensorTemperatureColor(s.temperature),
        colorHum: microSensorHumidityColor(s.humidity),
      },
    })),
  };
}

// ── 來源新鮮度（圖例「來源停更」提示）────────────────────────────────

/** 已知來源 → 顯示名 i18n key（popup「來源」列與圖例提示共用）；未知來源顯示原值 */
export const MICRO_SENSOR_SOURCE_LABEL_KEYS = {
  colife_epa: "popup.air.sourceColifeEpa",
  taichung: "popup.air.sourceTaichung",
} as const satisfies Record<string, MessageKey>;

export function microSensorSourceLabelKey(source: string): MessageKey | null {
  return (MICRO_SENSOR_SOURCE_LABEL_KEYS as Record<string, MessageKey>)[source] ?? null;
}

export interface MicroSensorSourceInfo {
  source: string;
  /** 上游資料最新觀測時間（ms）；null＝還沒有收據，不判斷 */
  latestObservedMs: number | null;
}

/**
 * live：最新觀測在 1 小時內（與主 RPC 的時間窗相同，地圖上看得到這個來源的點）
 * delayed：超過 1 小時、未滿 7 天（地圖上暫時沒有它的點）
 * stopped：超過 7 天（design-system 狀態字「停更」門檻）
 */
export type MicroSensorSourceState = "live" | "delayed" | "stopped";

export const MICRO_SENSOR_FRESH_WINDOW_MS = 60 * 60_000;
const STOPPED_AFTER_MS = 7 * 24 * 60 * 60_000;

export function microSensorSourceState(latestObservedMs: number, nowMs: number): MicroSensorSourceState {
  const age = nowMs - latestObservedMs;
  if (age <= MICRO_SENSOR_FRESH_WINDOW_MS) return "live";
  return age > STOPPED_AFTER_MS ? "stopped" : "delayed";
}

interface RawSourceRow {
  source: string;
  latest_observed_at: string | null;
}

/** 函式尚未部署（migration 未套）：PostgREST 回 PGRST202／404 */
export function isMissingRpc(err: unknown): boolean {
  const v = err as { code?: unknown; status?: unknown; message?: unknown } | null;
  return String(v?.code ?? "") === "PGRST202" || v?.status === 404
    || /could not find the function/i.test(String(v?.message ?? ""));
}

export function normalizeMicroSensorSources(rows: unknown): MicroSensorSourceInfo[] {
  if (!Array.isArray(rows)) return [];
  return (rows as RawSourceRow[])
    .filter((r) => r && typeof r.source === "string" && !RETIRED_SOURCES.has(r.source))
    .map((r) => {
      const ms = r.latest_observed_at ? Date.parse(r.latest_observed_at) : NaN;
      return { source: r.source, latestObservedMs: Number.isFinite(ms) ? ms : null };
    });
}

async function fetchMicroSensorSourcesUncached(): Promise<MicroSensorSourceInfo[]> {
  const { data, error } = await withLoading(
    "micro-sensors:sources",
    "微型感測來源狀態",
    Promise.resolve(supabase.rpc("get_micro_sensor_sources")).then((res) =>
      res.error && isMissingRpc(res.error) ? { data: [] as unknown[], error: null } : res,
    ),
  );
  if (error) throw new Error(`get_micro_sensor_sources: ${error.message}`);
  return normalizeMicroSensorSources(data);
}

const fetchMicroSensorSourcesCached = cachedOnce(fetchMicroSensorSourcesUncached, 5 * 60_000);

/** 各來源最新上游時間。5min TTL；失敗回空陣列（只少提示，不影響圖層） */
export function fetchMicroSensorSources(): Promise<MicroSensorSourceInfo[]> {
  return fetchMicroSensorSourcesCached().catch((err) => {
    console.warn("[microSensors] sources failed", err);
    return [];
  });
}
