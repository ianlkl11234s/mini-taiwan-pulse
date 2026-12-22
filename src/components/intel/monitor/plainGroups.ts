import type { ActiveAlert } from "../../../data/alertsLoader";
import type { PowerStatus } from "../../../data/energyLoader";
import type { FoodPriceDay, FoodPriceSummary, PressureIndexNow, PublicHealthWeek, SignalsTimelinePoint, SourceHealthSummary, TraDelayDay, TrendingRow } from "../../../data/intelLoaders";
import type { ErWaitTotal14dRow } from "../../../data/erHospitalLoader";
import type { InternetHealthTimelineSummary } from "../../../data/internetHealthLoader";
import type { EarthquakeEvent } from "../../../data/earthquakeLoader";
import type { FloodSensorRow } from "../../../data/floodSensorLoader";
import type { RainGaugeLatestRow } from "../../../data/rainGaugeLoader";
import type { RoadEvent } from "../../../data/roadEventsLoader";
import type { AqiStation } from "../../../types";
import type { IntelCardEvent } from "../IntelCard";
import { diseaseItem, erItem, foodItem, networkItem, powerItem, sortItems, waterItem } from "./livelihoodItems";
import type { FlightCounts } from "./publicMonitorFeeds";
import { gatheringItem, type Gatherings } from "./gatherings";
import { bloodItem, drugItem, fraudItem, fuelItem, plannedOutageItem, songshanCounts, talkItem, transitItem, withCables, withGas, type DrugShortage, type PublicSignals } from "./publicSignals";
import { airItem, alertItem, flightItem, freewayItem, quakeItem, railItem, rainItem, reservoirItem, riverItem, roadItem, sourceItem, SONGSHAN, surgeItem } from "./situationItems";
import type { Drought, River } from "./waterEvidence";
import { weatherItem, type Forecast, type Observation } from "./weather";

// 每一類由哪些項目組成。網站與 VM 的說明產生器（scripts/monitor-brief）共用，兩邊的結論才會一致。
// 所有輸入的 null 都表示「沒讀到」。

export interface LifeData {
  outages: Record<string, string>[] | null;
  food: FoodPriceSummary[] | null;
  foodDays: FoodPriceDay[] | null;
  er: ErWaitTotal14dRow[] | null;
  drought: Drought[] | null;
  power: PowerStatus | null | undefined;
  network: InternetHealthTimelineSummary | null;
  disease: PublicHealthWeek | null;
  drug: DrugShortage | null;
  signals: PublicSignals | null;
}
export const lifeItems = (d: LifeData, now: number) =>
  sortItems([
    waterItem(d.outages, now), foodItem(d.food, d.foodDays, now), erItem(d.er, now),
    reservoirItem(d.drought), withGas(powerItem(d.power, now), d.signals, now), withCables(networkItem(d.network, now), d.signals, now), diseaseItem(d.disease, now),
    bloodItem(d.signals, now), plannedOutageItem(d.signals, now), fuelItem(d.signals, now), drugItem(d.drug, now),
  ]);

export interface TrafficData {
  roads: RoadEvent[] | null;
  index: PressureIndexNow | null;
  freeway: SignalsTimelinePoint[] | null;
  rail: TraDelayDay[] | null;
  flights: FlightCounts | null;
  signals: PublicSignals | null;
}
export const trafficItems = (d: TrafficData, now: number) =>
  sortItems([roadItem(d.roads, now), freewayItem(d.index, d.freeway, now), railItem(d.rail, now), flightItem(d.flights), flightItem(songshanCounts(d.signals, now), SONGSHAN), transitItem(d.signals, now)]);

export interface HazardData {
  forecast: Forecast[] | null;
  weather: Observation[] | null;
  alerts: ActiveAlert[] | null;
  rain: RainGaugeLatestRow[] | null;
  flood: FloodSensorRow[] | null;
  roads: RoadEvent[] | null;
  rivers: River[] | null;
  limits: Record<string, string>[] | null;
  quakes: EarthquakeEvent[] | null;
  air: AqiStation[] | null;
}
export const hazardItems = (d: HazardData, now: number) =>
  sortItems([
    weatherItem(d.forecast, d.weather, now), alertItem(d.alerts, now), rainItem(d.rain, d.flood, d.roads, now),
    riverItem(d.rivers, d.limits, now), quakeItem(d.quakes, now), airItem(d.air, now),
  ]);

export interface SocialData {
  trending: TrendingRow[] | null;
  news: IntelCardEvent[] | null;
  health: SourceHealthSummary | null;
  signals: PublicSignals | null;
  gatherings: Gatherings | null;
}
export const socialItems = (d: SocialData, now: number) =>
  sortItems([gatheringItem(d.gatherings, now), talkItem(d.signals, now), surgeItem(d.trending, d.news, d.health, now), fraudItem(d.signals, now), sourceItem(d.health)].filter((i) => i !== null));
