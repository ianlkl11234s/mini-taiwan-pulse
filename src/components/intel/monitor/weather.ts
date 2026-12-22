import { HOUR, median, shifted, unknownItem, type PlainItem } from "./livelihoodItems";

export interface CountyWeather {
  county: string;
  temp: number | null;
  humidity: number | null;
  /** 目前這一段的預報 */
  sky: string;
  rain: number | null;
  /** 下一段的降雨機率 */
  later: number | null;
}
export interface Forecast {
  county: string;
  periods: { start: number; end: number; sky: string; rain: number | null }[];
}
export interface Observation {
  county: string;
  at: number;
  altitude: number;
  temp: number | null;
  humidity: number | null;
}
type Raw = Record<string, unknown>;
const at = (o: unknown, ...path: string[]): unknown => path.reduce<unknown>((v, k) => (v as Raw | undefined)?.[k], o);
/** 氣象署以 -99、-990 等負值表示缺測，不能當成零下幾度 */
const measured = (v: unknown, low: number) => {
  const n = v === "" || v == null ? NaN : Number(v);
  return Number.isFinite(n) && n > low ? n : null;
};

/** F-C0032-001：各縣市 36 小時預報 */
export function parseForecast(text: string): Forecast[] {
  const list = at(JSON.parse(text), "cwaopendata", "dataset", "location");
  if (!Array.isArray(list) || !list.length) throw new Error("天氣預報格式異動");
  return list.map((l) => {
    const elements = (at(l, "weatherElement") as Raw[] | undefined) ?? [];
    const times = (name: string) => (elements.find((e) => e.elementName === name)?.time as Raw[] | undefined) ?? [];
    const rain = new Map(times("PoP").map((t) => [t.startTime, measured(at(t, "parameter", "parameterName"), -1)]));
    return {
      county: String(at(l, "locationName") ?? ""),
      periods: times("Wx").map((t) => ({
        start: Date.parse(String(t.startTime)),
        end: Date.parse(String(t.endTime)),
        sky: String(at(t, "parameter", "parameterName") ?? ""),
        rain: rain.get(t.startTime) ?? null,
      })),
    };
  });
}
/** O-A0003-001：局屬與自動站現況 */
export function parseObservation(text: string): Observation[] {
  const list = at(JSON.parse(text), "cwaopendata", "dataset", "Station");
  if (!Array.isArray(list) || !list.length) throw new Error("天氣觀測格式異動");
  return list.map((s) => ({
    county: String(at(s, "GeoInfo", "CountyName") ?? ""),
    at: Date.parse(String(at(s, "ObsTime", "DateTime"))),
    altitude: Number(at(s, "GeoInfo", "StationAltitude")),
    temp: measured(at(s, "WeatherElement", "AirTemperature"), -30),
    humidity: measured(at(s, "WeatherElement", "RelativeHumidity"), 0),
  }));
}

/** 北到南、再東部與離島；前八個是預設顯示的代表縣市 */
const MAIN = ["臺北市", "桃園市", "臺中市", "臺南市", "高雄市", "宜蘭縣", "花蓮縣", "臺東縣"];
const REST = ["基隆市", "新北市", "新竹市", "新竹縣", "苗栗縣", "彰化縣", "南投縣", "雲林縣", "嘉義市", "嘉義縣", "屏東縣", "澎湖縣", "金門縣", "連江縣"];
const until = (t: number, now: number) => {
  const h = shifted(t).getUTCHours();
  const day = Math.floor((t + 8 * HOUR) / (24 * HOUR)) - Math.floor((now + 8 * HOUR) / (24 * HOUR));
  return (day === 0 ? "今天" : day === 1 ? "明天" : "後天") + ` ${h} 點`;
};
const short = (c: string) => (/^(新竹|嘉義)/.test(c) ? c : c.replace(/[縣市]$/, ""));

/** 天氣只講現況，不判斷異常；高低溫、大雨是否到警戒以氣象署特報為準（見警報）。 */
export function weatherItem(forecast: Forecast[] | null, seen: Observation[] | null, now: number): PlainItem {
  const usable = (forecast ?? []).map((f) => ({ county: f.county.replace(/台/g, "臺"), periods: f.periods.filter((p) => p.end > now) }));
  const first = usable.find((f) => f.periods.length)?.periods;
  const fresh = (seen ?? []).filter((o) => o.at <= now && now - o.at <= 2 * HOUR && o.altitude < 200);
  if (!first && !fresh.length) return { ...unknownItem("weather", "天氣", "天氣資料讀不到"), pin: true };
  const rows = [...MAIN, ...REST].map((county): CountyWeather => {
    const stations = fresh.filter((o) => o.county.replace(/台/g, "臺") === county);
    const mid = (values: (number | null)[]) => {
      const valid = values.filter((v): v is number => v !== null);
      return valid.length ? median(valid) : null;
    };
    const [current, next] = usable.find((f) => f.county === county)?.periods ?? [];
    return {
      county, temp: mid(stations.map((o) => o.temp)), humidity: mid(stations.map((o) => o.humidity)),
      sky: current?.sky ?? "", rain: current?.rain ?? null, later: next?.rain ?? null,
    };
  });
  const temps = rows.flatMap((r) => (r.temp === null ? [] : [Math.round(r.temp)]));
  const wet = rows.filter((r) => (r.rain ?? 0) >= 50);
  const soon = rows.filter((r) => (r.later ?? 0) >= 50);
  const names = (list: CountyWeather[]) => (list.length > 4 ? `${list.length} 個縣市` : list.map((r) => short(r.county)).join("、"));
  const now1 = !temps.length
    ? "氣溫讀不到"
    : Math.min(...temps) === Math.max(...temps)
      ? `現在約 ${temps[0]} 度`
      : `現在 ${Math.min(...temps)} 到 ${Math.max(...temps)} 度`;
  const rain1 = !first
    ? "降雨預報讀不到"
    : wet.length
      ? `${until(first[0]!.end, now)}前，${names(wet)}可能下雨`
      : soon.length && first[1]
        ? `${until(first[0]!.end, now)}後，${names(soon)}可能下雨`
        : `${until((first[1] ?? first[0]!).end, now)}前多半不會下雨`;
  return {
    id: "weather", name: "天氣", pin: true,
    state: "normal", tag: !first ? "只有氣溫" : wet.length || soon.length ? "可能下雨" : "少雨",
    title: `${now1}，${rain1}`,
    rows: [],
    table: {
      head: ["縣市", "現在", "濕度", "天氣", first ? `降雨・${until(first[0]!.end, now)}前` : "降雨", first?.[1] ? "降雨・之後" : ""],
      rows: rows.map((r) => [
        short(r.county),
        r.temp === null ? "—" : `${Math.round(r.temp)}°`,
        r.humidity === null ? "—" : `${Math.round(r.humidity)}%`,
        r.sky || "—",
        r.rain === null ? "—" : `${r.rain}%`,
        first?.[1] ? (r.later === null ? "—" : `${r.later}%`) : "",
      ]),
      lead: MAIN.length,
      note: `降雨機率五成以上才寫「可能下雨」。氣溫、濕度取各縣市海拔 200 公尺以下測站的中間值。資料來源：中央氣象署。`,
    },
  };
}
