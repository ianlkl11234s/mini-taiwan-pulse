import type {
  FoodPriceSummary,
  PressureIndexNow,
  SignalsTimelinePoint,
  TraDelayDay,
} from "../../../data/intelLoaders";
import { FOOD_LABELS } from "../../../data/intelLoaders";
import type { ErWaitTotal14dRow } from "../../../data/erHospitalLoader";
import type { RainGaugeLatestRow } from "../../../data/rainGaugeLoader";
import type { FloodSensorRow } from "../../../data/floodSensorLoader";
import { isAccidentEvent, isRoadEventActive, type RoadEvent } from "../../../data/roadEventsLoader";
import type { ActiveAlert } from "../../../data/alertsLoader";
import type { MonitorWidgetId } from "./monitorLayout";
import { signals } from "./monitorTopics";
import { localDay } from "./monitorHistory";

export type EvidenceRow = {
  label: string;
  value: string;
  detail: string;
  flag?: boolean;
  score?: number;
  median?: number;
  card?: MonitorWidgetId;
};
export type Reading = { title: string; summary: string; rows: EvidenceRow[]; note: string };
const hour = 3600000,
  day = 24 * hour;
const clock = (t: number) => new Date(t + 8 * hour).toISOString().slice(11, 16);
const weekend = (t: number) => [0, 6].includes(new Date(t + 8 * hour).getUTCDay());
const fmt = (n: number) => n.toLocaleString("zh-TW", { maximumFractionDigits: 1 });
const signed = (n: number) => (Math.abs(n) < 0.05 ? "0" : (n > 0 ? "+" : "") + fmt(n));
function baseline(values: number[], min = 5) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (sorted.length < min) return null;
  const mid = Math.floor(sorted.length / 2);
  return {
    n: sorted.length,
    median: (sorted[mid]! + sorted[sorted.length - 1 - mid]!) / 2,
    p90: sorted[Math.ceil(sorted.length * 0.9) - 1]!,
  };
}

export const signalIds = Object.values(signals)
  .flat()
  .map((x) => x[0]);
type Group = keyof typeof signals;
export function compareSignals(
  topic: Group,
  now: number,
  current: PressureIndexNow | null,
  history: SignalsTimelinePoint[],
) {
  const asof = Date.parse(current?.asof ?? "");
  const valid = !!current && asof <= now && now - asof <= hour && localDay(asof) === localDay(now);
  const slot = Math.floor(asof / hour) * hour;
  return signals[topic].map(([id, label]) => {
    const value = valid ? current.per_signal.find((r) => r.id === id)?.score : null;
    const days = new Map<number, number>();
    for (const r of history) {
      if (r.signal !== id || !Number.isFinite(r.score) || r.score < 0 || r.score > 100) continue;
      const t = Date.parse(r.hour),
        diff = (slot - t) / day;
      if (Number.isInteger(diff) && diff >= 1 && diff <= 28 && weekend(t) === weekend(slot))
        days.set(t, r.score);
    }
    const ref = baseline([...days.values()]);
    const comparable = ref && value != null && Number.isFinite(value) && value >= 0 && value <= 100;
    const delta = comparable ? Math.round((value - ref.median) * 10) / 10 : null;
    const flag = !!(comparable && delta !== null && delta >= 10 && value > ref.p90 && id !== "flight");
    return {
      id,
      label,
      delta,
      flag,
      score: comparable ? value : undefined,
      median: comparable ? ref.median : undefined,
      value: comparable ? signed(delta!) + " 分" : "—",
      detail: comparable
        ? `現值 ${fmt(value)} · 中位 ${fmt(ref.median)} · P90 ${fmt(ref.p90)}（${ref.n} 日）`
        : valid
          ? value != null && Number.isFinite(value) && value >= 0 && value <= 100
            ? "現值 " + fmt(value) + " · 可比日不足 5 天"
            : "未取得有效分數"
          : "非今日近一小時讀值",
    };
  });
}
export function erComparison(history: ErWaitTotal14dRow[], now: number): EvidenceRow {
  const t = Math.floor(now / hour) * hour - hour;
  const rows = history
    .slice(1)
    .filter((r) => Number.isFinite(r.total_wait) && r.total_wait >= 0 && r.hosp_cnt > 0);
  const current = rows.find((r) => r.bucket_ts * 1000 === t);
  const sample = new Map(
    rows
      .filter((r) => {
        const d = (t - r.bucket_ts * 1000) / day;
        return Number.isInteger(d) && d > 0 && d < 14 && r.hosp_cnt === current?.hosp_cnt;
      })
      .map((r) => [r.bucket_ts, r.total_wait]),
  );
  const ref = baseline([...sample.values()]);
  if (!current || !ref)
    return {
      label: "急診等床",
      value: "—",
      detail: "前一完整小時或相同回報院數的歷史不足",
      card: "erCongestion",
    };
  const delta = current.total_wait - ref.median;
  return {
    label: "急診等床",
    value: signed(delta) + " 人",
    detail: `${localDay(t).slice(5)} ${clock(t)} 平均 ${current.total_wait} 人 · 同時段中位 ${fmt(ref.median)} 人（${ref.n} 日、${current.hosp_cnt} 院）`,
    flag: current.total_wait > ref.p90 && delta >= ref.median * 0.1,
    card: "erCongestion",
  };
}
export function foodComparison(food: FoodPriceSummary[], now: number): EvidenceRow {
  const valid = food.filter(
    (r) =>
      r.latestDate <= localDay(now) &&
      r.latestLight !== "low_coverage" &&
      r.latestDev != null &&
      Number.isFinite(r.latestDev),
  );
  const top = valid.sort((a, b) => Math.abs(b.latestDev!) - Math.abs(a.latestDev!))[0];
  if (!top) return { label: "食品價格", value: "—", detail: "未取得可比較的交易日", card: "foodPriceBoard" };
  const age = (Date.parse(localDay(now)) - Date.parse(top.latestDate)) / day;
  return {
    label: FOOD_LABELS[top.indicator],
    value: signed(top.latestDev!) + "%",
    flag: age <= 3 && top.latestLight === "red",
    card: "foodPriceBoard",
    detail: `${top.latestDate} · ${valid.length} 項中偏離常態最多${age > 3 ? " · 已逾 3 天" : age > 0 ? " · 非今日報價" : ""}`,
  };
}
export function trainComparison(trains: TraDelayDay[], now: number): EvidenceRow {
  const rates = new Map<string, number>();
  for (const r of trains) {
    if (
      r.serviceDate >= localDay(now) ||
      !(r.nearDestTrains! > 0) ||
      !Number.isFinite(r.nearDestTrains) ||
      !Number.isFinite(r.nearDestOver5) ||
      r.nearDestOver5 == null ||
      r.nearDestOver5 < 0 ||
      r.nearDestOver5 > r.nearDestTrains!
    )
      continue;
    rates.set(r.serviceDate, (100 * r.nearDestOver5) / r.nearDestTrains!);
  }
  const last = [...rates.keys()].sort().pop();
  const ref =
    last &&
    baseline(
      [...rates]
        .filter(([d]) => {
          const weeks = (Date.parse(last) - Date.parse(d)) / (7 * day);
          return weeks > 0 && weeks <= 8 && Number.isInteger(weeks);
        })
        .map(([, v]) => v),
      4,
    );
  if (!last || !ref)
    return { label: "台鐵日報", value: "—", detail: "缺少完整營運日或可比週數不足", card: "traDelay" };
  const rate = rates.get(last)!,
    old = Date.parse(localDay(now)) - Date.parse(last) > 3 * day;
  return {
    label: "台鐵日報",
    value: signed(rate - ref.median) + " 百分點",
    detail: `${last} 到站逾 5 分鐘 ${rate.toFixed(2)}% · 同星期中位 ${ref.median.toFixed(2)}%（${ref.n} 週）${old ? " · 已過期" : ""}`,
    flag: !old && rate > ref.p90 && rate - ref.median >= 3,
    card: "traDelay",
  };
}
export function recentRoads(roads: RoadEvent[], now: number) {
  return [
    ...new Map(
      roads
        .filter(
          (r) =>
            r.source.startsWith("live_") &&
            r.last_updated_ts <= now / 1000 &&
            isRoadEventActive(r, now / 1000),
        )
        .map((r) => [r.source + "|" + r.event_id, r]),
    ).values(),
  ];
}
/** 工程案名常含「封閉」（例：分區計量管網建置封閉及漏水調查），不是封路。 */
export const blocked = (r: RoadEvent) =>
  /封閉|封路|道路中斷|禁止通行/.test(r.title ?? "") &&
  !/解除|開放通行|預計|取消|已排除|工程|採購|建置|調查/.test(r.title ?? "");
export function roadComparison(roads: RoadEvent[] | null, now: number): EvidenceRow {
  if (!roads?.length) return { label: "道路通報", value: "—", detail: "今日 TDX 未取得可核對的事件" };
  const active = recentRoads(roads, now),
    accidents = active.filter(isAccidentEvent),
    closures = active.filter(blocked);
  const incident = closures[0] ?? accidents[0];
  const place = incident?.road_name || incident?.location_other || incident?.title?.slice(0, 24);
  return {
    label: "即時路況",
    value: active.length + " 則",
    detail: `TDX 有效事件中，事故 ${accidents.length} 則、標題提及封閉 ${closures.length} 則${place ? " · " + place : ""}，不含預告`,
  };
}
type Point = { lat: number; lng: number };
function near(a: Point, b: Point, km: number) {
  return Math.hypot((a.lat - b.lat) * 111, (a.lng - b.lng) * 111 * Math.cos((a.lat * Math.PI) / 180)) <= km;
}
export function waterComparison(
  rain: RainGaugeLatestRow[],
  flood: FloodSensorRow[],
  roads: RoadEvent[],
  now: number,
) {
  const fresh = (s: string) => Date.parse(s) <= now && now - Date.parse(s) <= hour / 2;
  const gauges = rain
    .filter(
      (r) =>
        fresh(r.observed_at) &&
        r.precipitation_1hr != null &&
        Number.isFinite(r.precipitation_1hr) &&
        r.precipitation_1hr >= 0,
    )
    .sort((a, b) => b.precipitation_1hr! - a.precipitation_1hr!);
  const sensors = flood
    .filter(
      (s) =>
        fresh(s.observed_at) &&
        s.value != null &&
        Number.isFinite(s.value) &&
        s.value >= 0 &&
        (s.si_unit === "cm" || s.si_unit === "m"),
    )
    .map((s) => ({ ...s, cm: s.value! * (s.si_unit === "m" ? 100 : 1) }))
    .sort((a, b) => b.cm - a.cm);
  const closures = recentRoads(roads, now).filter((r) => blocked(r) && r.geometry?.type === "Point");
  const links = sensors
    .filter((s) => s.cm > 0)
    .flatMap((s) => {
      const rainAt = gauges.find(
        (r) =>
          r.precipitation_1hr! > 0 &&
          r.lat != null &&
          r.lng != null &&
          near(s, { lat: r.lat, lng: r.lng }, 3) &&
          Math.abs(Date.parse(s.observed_at) - Date.parse(r.observed_at)) <= 1200000,
      );
      if (!rainAt) return [];
      const road = closures.find(
        (r) =>
          r.geometry?.type === "Point" &&
          r.start_ts * 1000 <= Date.parse(s.observed_at) &&
          near(s, { lng: r.geometry.coordinates[0]!, lat: r.geometry.coordinates[1]! }, 1),
      );
      return [{ s, rainAt, road }];
    });
  const link = links.find((x) => x.road) ?? links[0];
  const g = link?.rainAt ?? gauges[0],
    s = link?.s ?? sensors[0];
  const rows: EvidenceRow[] = [
    {
      label: link ? "附近雨量" : "站點最高雨量",
      value: g ? fmt(g.precipitation_1hr!) + " mm" : "—",
      detail: g
        ? `${g.county ?? ""}${g.station_name ?? g.station_id} · ${clock(Date.parse(g.observed_at))} 前一小時累積，${gauges.length} 站可用`
        : "近 30 分鐘無可用雨量",
    },
    {
      label: link ? "附近感測器" : "最高感測值",
      value: s ? fmt(s.cm) + " cm" : "—",
      detail: s
        ? `${s.county_name ?? ""}${s.name ?? s.iow_station_id} · ${clock(Date.parse(s.observed_at))}，${sensors.length} 站可用，單站需複核`
        : "近 30 分鐘無可用水深",
    },
  ];
  const place = link?.s.town_name || link?.rainAt.town || link?.rainAt.county || "測站";
  const message = link
    ? link.road
      ? `${place}附近另有封閉通報（${link.road.road_name ?? link.road.event_id}），三項同時出現，原因待查。`
      : place + "附近測到降雨和水深正值，未配對到 TDX 封閉點。正值不代表已淹水。"
    : !s || !g
      ? "觀測不足，無法檢查雨量與積水是否相鄰。"
      : "未配對到相近的正雨量與水深，兩個最高值分別計算。";
  return { rows, message, linked: !!link?.road };
}
export type Extra = {
  food: FoodPriceSummary[];
  er: ErWaitTotal14dRow[];
  trains: TraDelayDay[];
  roads: RoadEvent[] | null;
  rain: RainGaugeLatestRow[];
  flood: FloodSensorRow[];
  alerts: ActiveAlert[] | null;
};
const methods = {
  民生: "供電看備轉燈號，空品看最高 AQI，急診分數含加護床。等床人數另取上一完整小時一般等床，各院平均再加總。比近 14 日同時段、回報院數相同的至少 5 日，高於 P90 且增幅達 10% 才提示。食價取來源季節基線偏離，紅燈且 3 日內才提示。",
  交通: "道路分數來自高嚴重度通報，國道分數隨平均車速降低而上升。道路取今日 TDX 有座標的有效即時通報，事故按文字辨識。台鐵為最近已結束營運日，近終點可判班次中逾 5 分鐘比例，較前 8 週同星期至少 4 日中位多 3 百分點且高於 P90 才提示。空域活動量不能判斷延誤。",
  災防: "警報分數反映最高級別，與件數分開看。查近 30 分鐘觀測。水深及雨量均大於零、相距 3 公里內、時間差 20 分鐘內，再查感測器 1 公里內當時已開始且現仍有效的 TDX 封閉點。僅供查核，無法證明積水造成封路。抽水站限北市。",
};
export function topicEvidence(
  topic: Group,
  now: number,
  current: PressureIndexNow | null,
  history: SignalsTimelinePoint[],
  extra: Extra,
): Reading {
  const comparisons = compareSignals(topic, now, current, history).sort(
    (a, b) => Number(b.flag) - Number(a.flag) || Math.abs(b.delta ?? 0) - Math.abs(a.delta ?? 0),
  );
  const valid = comparisons.filter((r) => r.delta !== null);
  const high = valid.filter((r) => r.flag);
  const leading = valid[0];
  const headline =
    high.length >= 2
      ? high.map((r) => r.label).join("、") + "同步偏高"
      : high.length
        ? high[0]!.label + "高於平常"
        : !leading
          ? "同時段資料不足"
          : Math.abs(leading.delta!) < 5
            ? "可比分項與平常相差不到 5 分"
            : leading.label +
              "分數較平常" +
              (leading.delta! > 0 ? "高 " : "低 ") +
              fmt(Math.abs(leading.delta!)) +
              " 分";

  let title = headline,
    summary = "",
    rows: EvidenceRow[] = [];
  if (topic === "民生") {
    const er = erComparison(extra.er, now),
      food = foodComparison(extra.food, now);
    rows = [er, food];
    if (er.flag) title = "急診等床比平常多 " + er.value.replace("+", "");
    else if (food.flag) title = food.label + "偏離常態 " + food.value;
    summary = er.flag
      ? "一般等床高於同時段九成觀測。"
      : er.value === "—"
        ? "一般等床缺可比資料。"
        : er.value === "0 人"
          ? "一般等床與平常持平。"
          : "一般等床比平常" +
            (er.value.startsWith("-") ? "少 " : "多 ") +
            er.value.replace(/[+-]/, "") +
            "。";
    if (food.value !== "—") summary += food.label + "最近交易日偏離 " + food.value + "。";
  } else if (topic === "交通") {
    const rail = trainComparison(extra.trains, now),
      road = roadComparison(extra.roads, now);
    rows = [road, rail];
    const disruption = valid.filter((r) => r.id !== "flight");
    summary =
      disruption.length === 2
        ? high.length === 2
          ? "道路事件與國道壅塞同時偏高。"
          : high.length
            ? "道路、國道只有一項明顯偏高。"
            : "道路事件和國道壅塞都未超過偏高門檻。"
        : "道路或國道的歷史資料不足。";
    summary += "空域活動量不能推算航班延誤。";
    if (rail.flag) summary += "最近營運日台鐵誤點率也高於歷史門檻，與即時路況分開判讀。";
  } else {
    const water = waterComparison(extra.rain, extra.flood, extra.roads ?? [], now);
    const alerts = extra.alerts?.filter(
      (a) => a.sent_ts > 0 && a.sent_ts * 1000 <= now && a.expires_ts * 1000 > now,
    );
    const severe = alerts?.filter((r) => r.severity >= 3);
    const newToday = severe?.filter((a) => localDay(a.sent_ts * 1000) === localDay(now));
    if (water.linked) title = "雨量、水深與封閉通報相鄰";
    else if (newToday?.length) title = "今日發布且仍有效的嚴重警報 " + newToday.length + " 則";
    summary =
      (high.length ? high.map((r) => r.label).join("、") + "分數偏高。" : "") +
      water.message +
      (extra.roads?.length ? "" : "未取得當日道路資料。");
    rows = [
      {
        label: "嚴重警報",
        value: severe ? severe.length + " 則" : "—",
        detail: severe
          ? `今日新發 ${newToday?.length} 則，跨日 ${severe.length - newToday!.length} 則${severe[0] ? " · " + severe[0].term + " " + severe[0].county : ""}`
          : "來源未就緒",
        card: "alertBoard",
      },
      ...water.rows,
    ];
  }
  return {
    title,
    summary,
    rows: [...rows, ...comparisons],
    note:
      methods[topic] +
      " 分數比近 28 天同小時的平日或週末中位數，至少 5 天，未排除假日。高於第 90 百分位（P90）且增加至少 10 分才提示。後端分數可能使用預設值，無法單獨證實事件。",
  };
}
