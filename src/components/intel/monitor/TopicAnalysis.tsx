import { useCallback, useMemo } from "react";
import {
  fetchFoodPriceSummary,
  fetchSignalsTimeline,
  fetchTraDelaySummary,
  type PressureIndexNow,
  type TrendingRow,
  type SourceHealthSummary,
} from "../../../data/intelLoaders";
import { fetchErWaitTotal14d } from "../../../data/erHospitalLoader";
import { fetchRoadEventsDay } from "../../../data/roadEventsLoader";
import { fetchRainGaugeLatest } from "../../../data/rainGaugeLoader";
import { fetchFloodSensorLatest } from "../../../data/floodSensorLoader";
import { fetchNewsEventsDayClusters, type NewsFilter } from "../../../data/newsEventsLoader";
import { cachedOnce, cachedByKey } from "../../../lib/loaderCache";
import { useMonitorResource } from "../../../hooks/useMonitorResource";
import type { ActiveAlert } from "../../../data/alertsLoader";
import type { IntelCardEvent } from "../IntelCard";
import { localDay } from "./monitorHistory";
import { useFlightEvidence } from "./publicMonitorFeeds";
import { useParkingEvidence } from "./parkingEvidence";
import { useNetworkEvidence } from "./networkEvidence";
import { topicEvidence, signalIds, type EvidenceRow, type Reading } from "./topicEvidence";
import { watchAnalysis } from "./watchAnalysis";
import { socialAnalysis } from "./socialAnalysis";
import type { Topic, WatchValues } from "./monitorTopics";
import type { MonitorWidgetId } from "./monitorLayout";

const loadHours = cachedOnce(() => fetchSignalsTimeline(28 * 24 + 1, signalIds), 15 * 60000);
export const loadRain = cachedOnce(fetchRainGaugeLatest, 5 * 60000);
const loadFood = () => fetchFoodPriceSummary(180);
const loadTrain = () => fetchTraDelaySummary(60);
const lastWeek = cachedByKey(
  async (key) => {
    const [date, filter] = JSON.parse(key) as [string, NewsFilter];
    const clusters = await fetchNewsEventsDayClusters(date, filter);
    return clusters.flatMap((c) => (c.events ?? []).map((e) => ({ ...e, county: c.county ?? undefined })));
  },
  30 * 60000,
  4,
);
const empty: never[] = [];
function useRows<T>(open: boolean, key: string, load: () => Promise<T[]>, minutes: number) {
  const query = useMonitorResource<T[]>({
    open,
    queryKey: "topic:" + key,
    load,
    intervalMs: minutes * 60000,
    emptyData: empty,
  });
  return query.status === "ready" ? query.data : query.status === "unknown" ? undefined : null;
}
export type TopicInputs = {
  news: IntelCardEvent[] | null;
  trending: TrendingRow[] | null;
  health: SourceHealthSummary | null;
  alerts: ActiveAlert[] | null;
  day: string;
  filter: NewsFilter;
  county: string;
  cats: string[];
};
export function TopicAnalysis({
  topic,
  watch,
  now,
  current,
  inputs,
  jump,
}: {
  topic: Exclude<Topic, "水情">;
  watch: WatchValues;
  now: number;
  current: PressureIndexNow | null;
  inputs: TopicInputs;
  jump: (id: MonitorWidgetId) => void;
}) {
  const day = localDay(now);
  const flights = useFlightEvidence(topic === "交通", now);
  const parking = useParkingEvidence(topic === "交通", now);
  const network = useNetworkEvidence(topic === "民生", now);
  const weekKey = JSON.stringify([localDay(now - 7 * 86400000), inputs.filter]);
  const loadWeek = useCallback(() => lastWeek(weekKey), [weekKey]);
  const previous = useRows(topic === "社會" && inputs.day === day, "news:" + weekKey, loadWeek, 30);
  const roadLoad = useCallback(() => fetchRoadEventsDay(day), [day]);
  const hours = useRows(topic === "民生" || topic === "交通" || topic === "災防", "history", loadHours, 15);
  const food = useRows(topic === "民生", "food", loadFood, 60);
  const er = useRows(topic === "民生", "er", fetchErWaitTotal14d, 5);
  const trains = useRows(topic === "交通", "train", loadTrain, 60);
  const roads = useRows(topic === "交通" || topic === "災防", "road:" + day, roadLoad, 10);
  const rain = useRows(topic === "災防", "rain", loadRain, 5);
  const flood = useRows(topic === "災防", "water", fetchFloodSensorLatest, 5);
  const pending =
    topic === "民生"
      ? [hours, food, er]
      : topic === "交通"
        ? [hours, trains, roads]
        : topic === "災防"
          ? [hours, roads, rain, flood]
          : [];
  const analysis: Reading = useMemo(() => {
    if (topic === "威脅") return watchAnalysis(watch, now);
    if (topic === "社會")
      return socialAnalysis({
        ...inputs,
        now,
        previous:
          previous?.filter(
            (e) =>
              (inputs.county === "全部" || inputs.county === e.county) &&
              (!inputs.cats.length || inputs.cats.includes(e.category ?? "other")),
          ) ?? null,
      });
    return topicEvidence(topic, now, current, hours ?? [], {
      food: food ?? [],
      er: er ?? [],
      trains: trains ?? [],
      roads: roads ?? null,
      rain: rain ?? [],
      flood: flood ?? [],
      alerts: inputs.alerts,
    });
  }, [topic, now, current, watch, inputs, previous, hours, food, er, trains, roads, rain, flood]);
  const evidence: EvidenceRow[] =
    topic === "民生"
      ? [...analysis.rows, ...network]
      : topic === "交通"
        ? [...analysis.rows, ...flights, ...parking]
        : analysis.rows;
  const loading =
    pending.includes(undefined) || (topic === "社會" && inputs.day === day && previous === undefined);
  return (
    <div className="ms-insight" key={topic}>
      <div className="ms-brief-title">
        <span>{day} · 今日觀察</span>
        <span>{loading ? "比對中…" : pending.includes(null) ? "部分來源讀取失敗" : "臺灣時間"}</span>
      </div>
      <h3>{loading ? "正在比對近期觀測" : analysis.title}</h3>
      {!loading && <p>{analysis.summary}</p>}
      {!loading && (
        <>
          <div className="ms-evidence">
            {evidence.map((r, index) => (
              <div key={r.label + index} data-flag={r.flag || undefined}>
                {r.card ? <button onClick={() => jump(r.card!)}>{r.label} ↗</button> : <b>{r.label}</b>}
                <b>{r.value}</b>
                <small>
                  {r.detail}
                  {r.score != null && r.median != null && (
                    <span className="ms-scale" aria-hidden="true">
                      <i style={{ width: r.score + "%" }} />
                      <em style={{ left: r.median + "%" }} />
                    </span>
                  )}
                </small>
              </div>
            ))}
          </div>
          <details>
            <summary>比較方法與資料限制</summary>
            {analysis.note}
            {topic === "交通" && import.meta.env.DEV && (
              <p>
                <a target="_blank" rel="noreferrer" href="https://data.gov.tw/dataset/177644">
                  桃園國際機場即時航班第二版 ↗
                </a>{" "}
                · 政府資料開放授權條款第 1
                版。排除已到、出發和已飛者。停車空位率依同一時段、容量相同場站加權估計。
              </p>
            )}
          </details>
        </>
      )}
    </div>
  );
}
