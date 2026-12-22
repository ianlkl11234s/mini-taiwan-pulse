// 在瀏覽器外跑同一套規則（src/components/intel/monitor/plainGroups.ts），列出目前的異常。
import { fetchGatherings } from "../../src/components/intel/monitor/gatherings";
import { monitorFeed } from "../../deploy/cloudflare/src/worker.js";
import { fetchFoodPriceDaily, fetchFoodPriceSummary, fetchNewsTrending, fetchPlaActivityHistory, fetchPressureIndex, fetchPublicHealthWeekly, fetchSignalsTimeline, fetchSourceHealth, fetchTraDelaySummary } from "../../src/data/intelLoaders";
import { fetchErWaitTotal14d } from "../../src/data/erHospitalLoader";
import { fetchInternetHealthTimeline } from "../../src/data/internetHealthLoader";
import { fetchAqiStationsLatest } from "../../src/data/aqiStationsLoader";
import { fetchEarthquakes } from "../../src/data/earthquakeLoader";
import { fetchFloodSensorLatest } from "../../src/data/floodSensorLoader";
import { fetchRoadEventsDay } from "../../src/data/roadEventsLoader";
import { fetchPowerDashboard } from "../../src/data/energyLoader";
import { fetchActiveAlertsOrThrow } from "../../src/data/alertsLoader";
import { fetchPlaSeverityDaily } from "../../src/data/intelLoaders";
import { fetchVesselZoneDaily } from "../../src/data/intelLoaders";
import { fetchIsrSatellitePassesDaily, ISR_PASSES_FETCH_DAYS } from "../../src/data/isrSatellitePassesLoader";
import { airport, flightCounts, getForecast, getOutages, getThresholds, getWeather } from "../../src/components/intel/monitor/publicMonitorFeeds";
import { hazardItems, lifeItems, socialItems, trafficItems } from "../../src/components/intel/monitor/plainGroups";
import { securityItems } from "../../src/components/intel/monitor/situationItems";
import { fetchDrugShortage, fetchPublicSignals } from "../../src/components/intel/monitor/publicSignals";
import { noteKey } from "../../src/components/intel/monitor/aiBrief";
import { localDay } from "../../src/components/intel/monitor/monitorHistory";
import { loadRain } from "../../src/components/intel/monitor/TopicAnalysis";
import { readRiver, readWarning } from "../../src/components/intel/monitor/WaterPanel";
import { alertRows } from "../../src/components/intel/monitor/ObservationDesk";
import { vesselWatch } from "../../src/components/intel/monitor/VesselZoneCard";
import { deriveIsrLatestDisplay, isrWatch } from "../../src/components/intel/monitor/IsrSatellitePassCard";
import type { Fact } from "./check";

// 公開來源走 Worker 的同一份白名單，不另外維護網址
const real = globalThis.fetch;
const PREFIX = "/api/monitor/";
globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) =>
  typeof input === "string" && input.startsWith(PREFIX)
    ? monitorFeed(new Request("https://local.invalid" + input), input.slice(PREFIX.length))
    : real(input, init)) as typeof fetch;

const pla = async () => {
  const days = await fetchPlaSeverityDaily(120);
  const latest = days[days.length - 1];
  return !latest || latest.sorties === null ? null
    : { day: latest.reportDate, value: latest.sorties, history: days.map((d) => ({ day: d.reportDate, value: d.sorties })) };
};

export async function snapshot(now: number) {
  /** 沒讀到的來源：對應項目會是「無法判斷」，不會被當成正常 */
  const missing: string[] = [];
  const get = async <T,>(name: string, load: () => Promise<T>): Promise<T | null> => {
    try { return await load(); } catch (e) { missing.push(`${name}（${String((e as Error)?.message ?? e).slice(0, 80)}）`); return null; }
  };
  const [outages, food, foodDays, er, drought, power, network, roads, index, freeway, rail, flights] = await Promise.all([
    get("停水", getOutages), get("菜價", () => fetchFoodPriceSummary(180)), get("菜價日資料", () => fetchFoodPriceDaily(60)),
    get("急診", fetchErWaitTotal14d), get("水庫燈號", readWarning), get("供電", fetchPowerDashboard),
    get("網路", () => fetchInternetHealthTimeline({ range: "7d", source: "ripe_atlas", metric: "ping_success_ratio" })),
    get("道路", () => fetchRoadEventsDay(localDay(now))), get("壓力指數", fetchPressureIndex),
    get("國道", () => fetchSignalsTimeline(28 * 24 + 1, ["freeway"])), get("台鐵", () => fetchTraDelaySummary(60)), get("桃機", airport),
  ]);
  const [gatherings, signals, drug, disease, ships] = await Promise.all([get("集會活動", fetchGatherings), get("公開訊號", fetchPublicSignals), get("缺藥", fetchDrugShortage), get("疾病週報", fetchPublicHealthWeekly), get("公務船", async () => {
    const days = await fetchPlaActivityHistory();
    if (!days.length) throw new Error("沒有資料");
    return days.map((d) => ({ day: d.report_date, value: d.official_ships })).sort((a, b) => a.day.localeCompare(b.day));
  })]);
  const [forecast, weather, alerts, rain, flood, rivers, limits, quakes, air, trending, health, planes, vessels, isr] = await Promise.all([
    get("預報", getForecast), get("觀測", getWeather), get("警報", () => fetchActiveAlertsOrThrow()), get("雨量", loadRain), get("淹水", fetchFloodSensorLatest),
    get("水位", readRiver), get("警戒水位", getThresholds), get("地震", fetchEarthquakes), get("空氣", fetchAqiStationsLatest),
    get("新聞量", () => fetchNewsTrending(1, 50)), get("新聞來源", fetchSourceHealth),
    get("共機", pla), get("船舶", () => fetchVesselZoneDaily(120)), get("衛星", () => fetchIsrSatellitePassesDaily(ISR_PASSES_FETCH_DAYS)),
  ]);
  const groups = {
    民生: lifeItems({ outages, food, foodDays, er, drought, power: power?.status, network, disease, drug, signals }, now),
    交通: trafficItems({ roads, index, freeway, rail, flights: flights && flightCounts(flights, now), signals }, now),
    災害與天氣: hazardItems({
      forecast, weather, rain, flood, roads, rivers, limits, quakes, air,
      alerts: alerts && alertRows({ status: "ready", data: alerts, lastSuccessAt: now } as Parameters<typeof alertRows>[0], now),
    }, now),
    國家安全: securityItems({
      plaBoard: planes, vesselZone: vessels && vesselWatch(vessels), isrSatellitePasses: isr && isrWatch(isr, deriveIsrLatestDisplay(isr, "ready")),
    }, now, { ships, signals }),
    社會: socialItems({ trending, news: [], health, signals, gatherings }, now),
  };
  const items: Fact[] = Object.entries(groups).flatMap(([topic, list]) =>
    list.filter((i) => i.state === "affected" || i.state === "unusual").map((i) => ({
      key: noteKey(i), id: i.id, topic, name: i.name, title: i.title,
      facts: [i.brief ?? "", ...(i.places ?? []).map((p) => p.label), ...i.rows.map((r) => `${r.label}：${r.text}`)].filter(Boolean),
    })));
  return { now, items, missing, states: Object.fromEntries(Object.entries(groups).map(([t, l]) => [t, l.map((i) => `${i.name}:${i.state}`).join(" ")])) };
}
