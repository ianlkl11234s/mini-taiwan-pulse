import { fetchGatherings } from "./gatherings";
import { useCallback, useMemo } from "react";
import { fetchFoodPriceDaily, fetchFoodPriceSummary, fetchPlaActivityHistory, fetchPublicHealthWeekly, fetchSignalsTimeline, fetchTraDelaySummary, type PressureIndexNow } from "../../../data/intelLoaders";
import { fetchErWaitTotal14d } from "../../../data/erHospitalLoader";
import { fetchInternetHealthTimeline } from "../../../data/internetHealthLoader";
import { fetchAqiStationsLatest } from "../../../data/aqiStationsLoader";
import { fetchEarthquakes } from "../../../data/earthquakeLoader";
import { fetchFloodSensorLatest } from "../../../data/floodSensorLoader";
import { fetchTwLiveSnapshot } from "../../../data/twLiveSnapshots";
import { fetchRoadEventsDay } from "../../../data/roadEventsLoader";
import type { PowerDashboard } from "../../../data/energyLoader";
import type { IntelQueryState } from "../../../hooks/useIntelPollingQuery";
import { useMonitorResource } from "../../../hooks/useMonitorResource";
import { cachedOnce } from "../../../lib/loaderCache";
import type { PlainItem } from "./livelihoodItems";
import { localDay } from "./monitorHistory";
import type { BriefTopic, WatchValues } from "./monitorTopics";
import { airport, flightCounts, getForecast, getWeather, getOutages, getThresholds, readAiBrief } from "./publicMonitorFeeds";
import { fetchDrugShortage, fetchPublicSignals } from "./publicSignals";
import { hazardItems, lifeItems, socialItems, trafficItems } from "./plainGroups";
import { securityItems } from "./situationItems";
import { loadRain, type TopicInputs } from "./TopicAnalysis";
import { readRiver, readWarning } from "./WaterPanel";

const loadFood = () => fetchFoodPriceSummary(180);
const loadFoodDays = () => fetchFoodPriceDaily(60);
const loadRail = () => fetchTraDelaySummary(60);
const loadNetwork = () => fetchInternetHealthTimeline({ range: "7d", source: "ripe_atlas", metric: "ping_success_ratio" });
/** 讀不到時這支會回空陣列，換成錯誤才不會被當成沒有船 */
const loadShips = async () => {
  const days = await fetchPlaActivityHistory();
  if (!days.length) throw new Error("公務船沒有資料");
  return days.map((d) => ({ day: d.report_date, value: d.official_ships })).sort((a, b) => a.day.localeCompare(b.day));
};
const loadFiring = async () => (await fetchTwLiveSnapshot("navNotices")).fc.features;
const loadFreeway = cachedOnce(() => fetchSignalsTimeline(28 * 24 + 1, ["freeway"]), 15 * 60000);

/** data=null 表示沒讀到；不可與空陣列（來源說目前沒有）混用。 */
function useSource<T>(open: boolean, key: string, minutes: number, load: () => Promise<T>) {
  const q = useMonitorResource<T | null>({ open, queryKey: "plain:" + key, intervalMs: minutes * 60000, emptyData: null, load });
  return { data: q.status === "ready" ? q.data : null, wait: open && q.status === "unknown" };
}

export interface PlainInputs {
  power: IntelQueryState<PowerDashboard | null>;
  pressure: IntelQueryState<PressureIndexNow>;
  watch: WatchValues;
  topic: TopicInputs;
  /** 上層共用查詢（警報、新聞）是否還在第一次讀取 */
  alertsWait: boolean;
  newsWait: boolean;
}
export type PlainGroup = { topic: BriefTopic; items: PlainItem[]; loading: boolean };

/** scope=null 讀五類（總覽）；否則只讀該類，其他來源不發請求。 */
export function usePlainItems(scope: BriefTopic | null, input: PlainInputs, now: number): PlainGroup[] {
  const on = (t: BriefTopic) => scope === null || scope === t;
  const life = on("民生"), move = on("交通"), hazard = on("災防");
  const day = localDay(now);
  const loadRoads = useCallback(() => fetchRoadEventsDay(day), [day]);
  const outages = useSource(life, "outages", 2, getOutages);
  const drought = useSource(life, "drought", 60, readWarning);
  const er = useSource(life, "er", 5, fetchErWaitTotal14d);
  const food = useSource(life, "food", 60, loadFood);
  const foodDays = useSource(life, "food-days", 60, loadFoodDays);
  const network = useSource(life, "network", 5, loadNetwork);
  const disease = useSource(life, "disease", 6 * 60, fetchPublicHealthWeekly);
  const signals = useSource(true, "signals", 5, fetchPublicSignals);
  const gatherings = useSource(on("社會"), "gatherings", 60, fetchGatherings);
  const drug = useSource(life, "drug", 60, fetchDrugShortage);
  const ships = useSource(on("威脅"), "ships", 60, loadShips);
  // 檔案較大，總覽不讀
  const firing = useSource(scope === "威脅", "firing", 60, loadFiring);
  const roads = useSource(move || hazard, "roads:" + day, 5, loadRoads);
  const freeway = useSource(move, "freeway", 15, loadFreeway);
  const rail = useSource(move, "rail", 60, loadRail);
  const flights = useSource(move, "flights", 2, airport);
  const rain = useSource(hazard, "rain", 5, loadRain);
  const flood = useSource(hazard, "flood", 5, fetchFloodSensorLatest);
  const rivers = useSource(hazard, "rivers", 5, readRiver);
  const limits = useSource(hazard, "limits", 24 * 60, getThresholds);
  const quakes = useSource(hazard, "quakes", 5, fetchEarthquakes);
  const forecast = useSource(hazard, "forecast", 30, getForecast);
  const weather = useSource(hazard, "weather", 10, getWeather);
  const air = useSource(hazard, "air", 15, fetchAqiStationsLatest);

  const { power, pressure, watch, topic: shared, alertsWait, newsWait } = input;
  const powerNow = power.status === "ready" ? power.data?.status : null;
  const index = pressure.status === "ready" ? pressure.data : null;
  const { alerts, trending, health } = shared;
  const news = shared.day === day ? shared.news : null;

  const groups: Record<BriefTopic, PlainItem[]> = {
    民生: useMemo(
      () => !life ? [] : lifeItems({
        outages: outages.data, food: food.data, foodDays: foodDays.data, er: er.data, drought: drought.data, power: powerNow, network: network.data, disease: disease.data, drug: drug.data, signals: signals.data,
      }, now),
      [life, now, outages.data, food.data, foodDays.data, er.data, drought.data, powerNow, network.data, disease.data, drug.data, signals.data],
    ),
    交通: useMemo(
      () => !move ? [] : trafficItems({
        roads: roads.data, index, freeway: freeway.data, rail: rail.data, flights: flights.data ? flightCounts(flights.data, now) : null, signals: signals.data,
      }, now),
      [move, now, roads.data, index, freeway.data, rail.data, flights.data, signals.data],
    ),
    災防: useMemo(
      () => !hazard ? [] : hazardItems({
        forecast: forecast.data, weather: weather.data, alerts, rain: rain.data, flood: flood.data, roads: roads.data,
        rivers: rivers.data, limits: limits.data, quakes: quakes.data, air: air.data,
      }, now),
      [hazard, now, alerts, rain.data, flood.data, roads.data, rivers.data, limits.data, quakes.data, air.data, forecast.data, weather.data],
    ),
    威脅: useMemo(
      () => securityItems(watch, now, { ships: ships.data, signals: signals.data, firing: scope === "威脅" ? firing.data : undefined }),
      [watch, now, ships.data, signals.data, firing.data, scope],
    ),
    社會: useMemo(() => socialItems({ trending, news, health, signals: signals.data, gatherings: gatherings.data }, now), [trending, news, health, signals.data, gatherings.data, now]),
  };
  const wait: Record<BriefTopic, boolean> = {
    民生: [outages, drought, er, food, network, disease, drug, signals].some((q) => q.wait) || power.status === "unknown",
    交通: [roads, freeway, rail, flights, signals].some((q) => q.wait) || pressure.status === "unknown",
    災防: [roads, rain, flood, rivers, limits, quakes, air, forecast, weather].some((q) => q.wait) || alertsWait,
    威脅: (["plaBoard", "vesselZone", "isrSatellitePasses"] as const).some((k) => watch[k] === undefined) || ships.wait || firing.wait || signals.wait,
    社會: newsWait || signals.wait || gatherings.wait,
  };
  return (Object.keys(groups) as BriefTopic[]).filter(on).map((topic) => ({ topic, items: groups[topic], loading: wait[topic] }));
}

/** Claude 說明：讀不到就當作沒有，不影響其他內容 */
export const useAiBrief = () => useSource(true, "ai-brief", 5, readAiBrief).data;
