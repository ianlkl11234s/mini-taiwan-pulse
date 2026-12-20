import type { WatchObservation, WatchValue, WatchValues } from "./monitorTopics";

export interface WatchAnalysis {
  title: string;
  summary: string;
  rows: { label: string; value: string; detail: string; flag?: boolean }[];
  note: string;
}

type WatchId = keyof WatchValues;
const SOURCES: readonly { id: WatchId; label: string; unit: string; positiveBaseline?: boolean }[] = [
  { id: "plaBoard", label: "共機", unit: "架次" },
  { id: "vesselZone", label: "特殊船舶", unit: "艘", positiveBaseline: true },
  { id: "isrSatellitePasses", label: "衛星過境", unit: "次" },
];
const quantile = (values: readonly number[], p: number): number | null => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const index = (sorted.length - 1) * p;
  const lower = Math.floor(index),
    upper = Math.ceil(index);
  return sorted[lower]! + (sorted[upper]! - sorted[lower]!) * (index - lower);
};
const fmt = (value: number) => (Number.isInteger(value) ? String(value) : value.toFixed(1));
const taipeiToday = (now: number) => new Date(now + 8 * 3_600_000).toISOString().slice(0, 10);

function sharedDay(values: readonly WatchValue[], today: string): string | null {
  if (values.length !== SOURCES.length) return null;
  const common = new Set(
    values[0]!.history.filter((point) => point.value !== null).map((point) => point.day),
  );
  for (const value of values.slice(1)) {
    const days = new Set(value.history.filter((point) => point.value !== null).map((point) => point.day));
    for (const day of common) if (!days.has(day)) common.delete(day);
  }
  const days = [...common].filter((d) => d <= today).sort();
  return days.length ? days[days.length - 1]! : null;
}
function atDay(value: WatchValue, day: string): WatchObservation | null {
  return value.history.find((point) => point.day === day && point.value !== null) ?? null;
}

/** 量尺不同的來源只在共同實測日，以各自歷史 p90 比較；不推論意圖或因果。 */
export function watchAnalysis(watch: WatchValues, now: number): WatchAnalysis {
  const available = SOURCES.flatMap((source) => {
    const value = watch[source.id];
    return value && value.day <= taipeiToday(now) && value.value != null ? [{ source, value }] : [];
  });
  const day = sharedDay(
    available.map((item) => item.value),
    taipeiToday(now),
  );
  let thresholdReady = 0;
  const rows: WatchAnalysis["rows"] = available.map(({ source, value }) => {
    const point = day ? atDay(value, day) : null;
    const observed = point?.value ?? value.value;
    // 基線不能偷看可比日或之後的資料。船舶卡以有量日建基線，避免大量真實 0 把稀疏接近事件偽裝成異常。
    const values = value.history
      .filter((item) => item.day < (day ?? value.day))
      .map((item) => item.value)
      .filter((item): item is number => item !== null && (!source.positiveBaseline || item > 0));
    const median = quantile(values, 0.5);
    const p90 = values.length >= 8 ? quantile(values, 0.9) : null;
    if (p90 !== null) thresholdReady++;
    const high = point !== null && point.value !== null && p90 !== null && point.value > p90;
    const date = point
      ? value.day === day
        ? `同日 ${day}`
        : `最新 ${value.day}；比對 ${day}`
      : `最新 ${value.day}；無共同可比日`;
    const baseline =
      median === null ? "歷史不足" : `中位 ${fmt(median)}${p90 === null ? "；p90不足" : `；p90 ${fmt(p90)}`}`;
    return {
      label: source.label,
      value: `${fmt(observed!)} ${source.unit}`,
      detail: `${date}｜${baseline}｜樣本 ${values.length}${source.positiveBaseline ? "（有量日）" : ""}`,
      flag: high || undefined,
    };
  });
  for (const source of SOURCES)
    if (!available.some((item) => item.source.id === source.id))
      rows.push({ label: source.label, value: "—", detail: "缺漏或尚未完成可用觀測" });
  if (!day)
    return {
      title: "尚無共同觀測日",
      summary: "三來源日期或可用觀測未對齊，未比較高低。",
      rows,
      note: "缺漏、0 與非零觀測偏差已保留；不可據此推斷意圖。",
    };
  const highCount = rows.filter((row) => row.flag).length;
  const allHigh =
    available.length === SOURCES.length && thresholdReady === SOURCES.length && highCount === SOURCES.length;
  const isToday = day === taipeiToday(now);
  const ageDays = Math.max(
    0,
    Math.floor((Date.parse(`${taipeiToday(now)}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) / 86_400_000),
  );
  return {
    title:
      allHigh && isToday ? "三源同步偏高" : isToday ? "今天的海空觀測" : `最近共同觀測日 ${day.slice(5)}`,
    summary:
      (isToday ? "" : "今日資料未齊。") +
      (thresholdReady < SOURCES.length
        ? `${SOURCES.length - thresholdReady} 項歷史樣本不足，未判定同步高低。`
        : allHigh
          ? "三項同日均高於各自歷史 p90。"
          : highCount
            ? `${highCount} 項高於各自歷史 p90；其餘未達門檻。`
            : "共機、船舶與衛星過境均未超過各自歷史的第 90 百分位。"),
    rows,
    note: `${isToday ? "以今日" : `以最新共同可比日 ${day}${ageDays > 1 ? `（較今日 ${ageDays} 日）` : ""}`} 比對。各取比對日前可用紀錄，至少 8 筆才比較第 90 百分位。船舶基線只取有量日，不同來源涵蓋範圍不同，不能推斷意圖。`,
  };
}
