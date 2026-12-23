import type { ActiveAlert } from "../../../data/alertsLoader";
import type { AqiStation } from "../../../types";
import type { EarthquakeEvent } from "../../../data/earthquakeLoader";
import type { FloodSensorRow } from "../../../data/floodSensorLoader";
import type { PressureIndexNow, SignalsTimelinePoint, SourceHealthSummary, TraDelayDay, TrendingRow } from "../../../data/intelLoaders";
import { getNewsCategoryDef } from "../../../data/newsEventTypes";
import type { RainGaugeLatestRow } from "../../../data/rainGaugeLoader";
import { isAccidentEvent, type RoadEvent } from "../../../data/roadEventsLoader";
import type { IntelCardEvent } from "../IntelCard";
import { DAY, HOUR, MIN_DAYS, NO_HISTORY, fmt, isWeekend, median, shifted, unknownItem, type PlainItem, type PlainPlace } from "./livelihoodItems";
import { localDay } from "./monitorHistory";
import { gpsItem, type PublicSignals } from "./publicSignals";
import type { WatchValue, WatchValues } from "./monitorTopics";
import type { FlightCounts } from "./publicMonitorFeeds";
import { blocked, compareSignals, recentRoads, waterComparison } from "./topicEvidence";
import type { River } from "./waterEvidence";

const NO_REASON = { label: "為什麼", text: "原因未公布" };
const p90 = (values: number[]) => [...values].sort((a, b) => a - b)[Math.ceil(values.length * 0.9) - 1]!;
const clock = (t: number) => shifted(t).toISOString().slice(11, 16);
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n) + "…" : s);
/** 相對日期：今天、昨天、前天，其餘寫日期 */
export function whichDay(day: string, now: number) {
  const age = Math.round((Date.parse(localDay(now)) - Date.parse(day)) / DAY);
  return ["今天", "昨天", "前天"][age] ?? day.slice(5).replace("-", "/");
}

// ── 交通 ──────────────────────────────────────────────
function firstPoint(c: unknown): [number, number] | null {
  if (!Array.isArray(c)) return null;
  return typeof c[0] === "number" && typeof c[1] === "number" ? [c[0], c[1]] : firstPoint(c[0]);
}
const roadPlace = (r: RoadEvent): PlainPlace => {
  const at = r.geometry && "coordinates" in r.geometry ? firstPoint(r.geometry.coordinates) : null;
  return {
    label: cut(r.road_name || r.location_other || r.title || "位置未列", 18),
    county: "",
    town: "",
    ...(at ? { lon: at[0], lat: at[1] } : {}),
  };
};
export function roadItem(roads: RoadEvent[] | null, now: number): PlainItem {
  const newest = Math.max(0, ...(roads ?? []).filter((r) => r.last_updated_ts * 1000 <= now).map((r) => r.last_updated_ts * 1000));
  if (!roads || now - newest > 2 * HOUR) return unknownItem("road", "道路", "兩小時內沒有新的道路通報，無法判斷");
  const active = recentRoads(roads, now);
  const closed = active.filter(blocked),
    accidents = active.filter(isAccidentEvent);
  const scope = { label: "範圍", text: "只含交通部 TDX 的通報，沒有通報不代表一定暢通" };
  const accidentRow = accidents.length
    ? [{ label: "事故", text: `${accidents.length} 件：` + accidents.slice(0, 3).map((r) => roadPlace(r).label).join("、") }]
    : [];
  if (!closed.length)
    return {
      id: "road", name: "道路", state: "normal", tag: "平常",
      title: accidents.length ? `沒有封路通報，有 ${accidents.length} 件事故` : "沒有封路通報",
      rows: [...accidentRow, scope],
    };
  return {
    id: "road", name: "道路", state: "affected", tag: "有影響", mark: "封路",
    title: `${closed.length} 處道路封閉`,
    brief: `${closed.length} 處道路封閉`,
    places: closed.slice(0, 3).map(roadPlace),
    rows: [
      { label: "為什麼", text: closed.slice(0, 2).map((r) => cut(r.title ?? "原因未公布", 30)).join("；") },
      { label: "跟平常比", text: "還沒有歷史資料，不能說算不算多" },
      ...accidentRow,
      scope,
    ],
  };
}

export function freewayItem(index: PressureIndexNow | null, history: SignalsTimelinePoint[] | null, now: number): PlainItem {
  const none = (t: string) => unknownItem("freeway", "國道", t);
  if (!index || !history) return none("國道車流讀不到，無法判斷");
  const r = compareSignals("交通", now, index, history).find((x) => x.id === "freeway");
  // 後端缺車速時固定補 10 分，恰好 10 分就當成沒有資料。
  if (!r || r.delta === null || r.score === 10) return none("國道車流資料不足，無法判斷");
  const at = Date.parse(index.asof ?? "");
  const kind = isWeekend(at) ? "週末" : "平日";
  return {
    id: "freeway", name: "國道", state: r.flag ? "unusual" : "normal", tag: r.flag ? "比平常塞" : "平常",
    title: r.flag
      ? `國道比${kind}這個時間塞`
      : r.delta <= -10
        ? `國道比${kind}這個時間順`
        : `國道車流和${kind}這個時間差不多`,
    brief: r.flag ? "國道比平常塞" : undefined,
    rows: [
      ...(r.flag ? [NO_REASON] : []),
      { label: "跟平常比", text: `全線壅塞程度 ${fmt(r.score!)}，平常 ${fmt(r.median!)}（0 到 100，越高越塞）` },
    ],
  };
}

export function railItem(days: TraDelayDay[] | null, now: number): PlainItem {
  const card = "traDelay" as const;
  if (!days) return unknownItem("rail", "台鐵", "台鐵誤點資料讀不到，無法判斷", card);
  const rates = new Map<string, number>();
  for (const d of days) {
    const n = d.nearDestTrains, late = d.nearDestOver5;
    if (d.serviceDate < localDay(now) && n != null && late != null && n > 0 && late >= 0 && late <= n)
      rates.set(d.serviceDate, (100 * late) / n);
  }
  const last = [...rates.keys()].sort().pop();
  if (!last || Date.parse(localDay(now)) - Date.parse(last) > 3 * DAY)
    return unknownItem("rail", "台鐵", "最近三天沒有完整的誤點資料，無法判斷", card);
  const past = [...rates]
    .filter(([d]) => {
      const weeks = (Date.parse(last) - Date.parse(d)) / (7 * DAY);
      return weeks > 0 && weeks <= 8 && Number.isInteger(weeks);
    })
    .sort(([a], [b]) => a.localeCompare(b));
  const rate = rates.get(last)!;
  const text = `${whichDay(last, now)} ${rate.toFixed(1)}% 的車晚到超過 5 分鐘`;
  if (past.length < MIN_DAYS) return unknownItem("rail", "台鐵", text + "，可比的日子不足", card);
  const values = past.map(([, v]) => v), usual = median(values);
  const unusual = rate > p90(values) && rate - usual >= 3;
  const week = "日一二三四五六"[new Date(last).getUTCDay()];
  return {
    id: "rail", name: "台鐵", state: unusual ? "unusual" : "normal", tag: unusual ? "比平常晚" : "平常",
    title: text + (unusual ? `，平常約 ${usual.toFixed(1)}%` : rate < usual - 3 ? "，比平常少" : "，和平常差不多"),
    brief: unusual ? "台鐵誤點比平常多" : undefined,
    rows: [
      ...(unusual ? [NO_REASON] : []),
      { label: "資料到", text: `${last.slice(5).replace("-", "/")}，今天的要等營運結束才算` },
    ],
    chart: {
      kind: "bars", usual,
      points: [
        ...past.map(([d, v]) => ({ label: d.slice(5).replace("-", "/"), value: Math.round(v * 10) / 10 })),
        { label: last.slice(5).replace("-", "/"), value: Math.round(rate * 10) / 10, now: true },
      ],
      note: `晚到超過 5 分鐘的班次比例（%）。虛線是最近幾個星期${week}的平常值 ${usual.toFixed(1)}%。只計接近終點時還看得到位置的班次。`,
    },
    card,
  };
}

interface Airport { id: string; name: string; short: string; lon: number; lat: number; card?: PlainItem["card"] }
const TAOYUAN: Airport = { id: "flight", name: "桃園機場", short: "桃機", lon: 121.2342, lat: 25.0797, card: "airportPax" };
export const SONGSHAN: Airport = { id: "flightTsa", name: "松山機場", short: "松山機場", lon: 121.5525, lat: 25.0694 };
export function flightItem(c: FlightCounts | null, port = TAOYUAN): PlainItem {
  const { id, name, card } = port;
  if (!c) return unknownItem(id, name, `${port.short}班表讀不到，無法判斷`, card);
  const rows = [
    { label: "跟平常比", text: "還沒有歷史資料，不能說算不算多" },
    { label: "算法", text: "未來 3 小時表訂起降，按航班號計，共掛班號會重複算" },
  ];
  const late = `${c.delayed} 班預計晚 15 分鐘以上`;
  return c.cancelled
    ? {
        id, name, state: "affected", tag: "有影響", mark: "航班取消",
        title: `未來 3 小時有 ${c.cancelled} 班取消，${late}`,
        brief: `${port.short} ${c.cancelled} 班取消`,
        places: [{ label: name, county: "", town: "", lon: port.lon, lat: port.lat }],
        rows: [NO_REASON, ...rows], card,
      }
    : { id, name, state: "unknown", tag: NO_HISTORY, title: c.total ? `未來 3 小時 ${c.total} 班中，${late}` : "未來 3 小時沒有表訂航班", rows, card };
}

// ── 災害與天氣 ────────────────────────────────────────
const COUNTY = /(?:臺北|新北|桃園|臺中|臺南|高雄|基隆|新竹|嘉義)市|(?:新竹|苗栗|彰化|南投|雲林|嘉義|屏東|宜蘭|花蓮|臺東|澎湖|金門|連江)縣/g;
const countiesIn = (s: string | null | undefined) => [...new Set((s ?? "").replace(/台/g, "臺").match(COUNTY) ?? [])];
/** 新竹、嘉義各有縣和市，保留全名才分得出來 */
const shortCounty = (s: string) => (/^(新竹|嘉義)/.test(s) ? s : s.replace(/[縣市]$/, ""));
/** 超過兩週前發布的（休園、擱淺等）是長期公告，不算「現在發生的事」。 */
const LONG_NOTICE = 14 * DAY;
export function alertItem(alerts: ActiveAlert[] | null, now: number): PlainItem {
  const card = "alertBoard" as const;
  if (!alerts) return unknownItem("alert", "警報", "警報讀不到，無法判斷", card);
  const active = alerts.filter((a) => a.sent_ts * 1000 <= now && a.expires_ts * 1000 > now && a.group !== "earthquake");
  const recent = active.filter((a) => now - a.sent_ts * 1000 <= LONG_NOTICE);
  const list = recent.filter((a) => a.severity >= 2).sort((a, b) => b.severity - a.severity || b.sent_ts - a.sent_ts);
  const old = active.length - recent.length;
  const oldRow = old ? [{ label: "沒列入", text: `${old} 則兩週前就發布的長期公告（休園、海洋污染等）` }] : [];
  if (!list.length)
    return { id: "alert", name: "警報", state: "normal", tag: "平常", title: "目前沒有需要注意的警報", rows: oldRow, card };
  const where = (a: ActiveAlert) => {
    const named = countiesIn(a.description);
    return named.length ? named : countiesIn(a.area_desc + a.county);
  };
  const say = (a: ActiveAlert) => {
    const w = where(a);
    return (w.length > 3 ? `${w.length} 縣市` : w.map(shortCounty).join("、")) + a.term;
  };
  const top = list.slice(0, 3);
  const end = (a: ActiveAlert) => (localDay(a.expires_ts * 1000) === localDay(now) ? "" : whichDayAhead(a.expires_ts * 1000)) + clock(a.expires_ts * 1000);
  return {
    id: "alert", name: "警報", state: "affected", tag: "有影響",
    title: top.map(say).join("；") + (list.length > 3 ? `，另有 ${list.length - 3} 則` : ""),
    brief: say(top[0]!) + (list.length > 1 ? `等 ${list.length} 則警報` : "警報"),
    places: top.flatMap((a) => where(a).slice(0, 3).map((c) => ({ label: shortCounty(c) + a.term, county: c, town: "", mark: a.term }))),
    rows: [
      { label: "為什麼", text: top.map((a) => `${a.term}：${cut((a.description || a.headline || "原因未公布").replace(/\s+/g, "").replace(/^水利署訊/, ""), 48)}`).join("；") },
      { label: "到何時", text: top.map((a) => `${a.term} ${end(a)}`).join("、") },
      ...oldRow,
    ],
    card,
  };
}
const whichDayAhead = (t: number) => shifted(t).toISOString().slice(5, 10).replace("-", "/") + " ";

export function rainItem(rain: RainGaugeLatestRow[] | null, flood: FloodSensorRow[] | null, roads: RoadEvent[] | null, now: number): PlainItem {
  const fresh = (rain ?? []).filter((r) => {
    const age = now - Date.parse(r.observed_at);
    return age >= 0 && age <= HOUR && r.precipitation_1hr != null && r.precipitation_1hr >= 0;
  });
  if (!fresh.length) return unknownItem("rain", "雨與積水", "一小時內沒有雨量資料，無法判斷");
  const skipped = (rain ?? []).length - fresh.length;
  const coverage = skipped > 0 ? [{ label: "涵蓋", text: `只看一小時內有資料的 ${fresh.length} 個測站；另有 ${skipped} 個測站沒有資料或超過一小時未更新，沒有計入` }] : [];
  // 氣象署大雨標準：一小時 40 毫米或 24 小時 80 毫米以上。
  const heavy = fresh
    .filter((r) => r.precipitation_1hr! >= 40 || (r.precipitation_24hr ?? 0) >= 80)
    .sort((a, b) => b.precipitation_1hr! - a.precipitation_1hr!);
  const top = [...fresh].sort((a, b) => b.precipitation_1hr! - a.precipitation_1hr!)[0]!;
  const link = flood && roads ? waterComparison(fresh, flood, roads, now) : null;
  const linked = !!link?.linked;
  const site = (r: RainGaugeLatestRow) => `${r.county ?? ""}${r.town ?? r.station_name ?? ""}`;
  const base = { id: "rain", name: "雨與積水" };
  const standard = { label: "標準", text: "氣象署大雨標準：一小時 40 毫米，或 24 小時 80 毫米" };
  const water = {
    label: "積水",
    text: link ? link.message : "淹水感測器或道路通報讀不到，沒有比對",
  };
  if (!heavy.length && !linked)
    return {
      ...base, state: "normal", tag: "平常",
      title: top.precipitation_1hr! > 0 ? `沒有大雨，最多的地方一小時 ${fmt(top.precipitation_1hr!)} 毫米` : (skipped > 0 ? `有資料的 ${fresh.length} 個測站過去一小時都沒有雨` : "過去一小時全台測站都沒有雨"),
      rows: [...(top.precipitation_1hr! > 0 ? [{ label: "哪裡", text: site(top) }] : []), water, standard, ...coverage],
    };
  return {
    ...base, state: linked ? "affected" : "unusual", tag: linked ? "有影響" : "雨很大", mark: "大雨",
    title: heavy.length ? `${heavy.length} 個測站達到大雨標準` : "下雨、積水和封路出現在同一處",
    brief: heavy.length ? "有地方下大雨" : "有積水封路",
    places: heavy.slice(0, 3).map((r) => ({
      label: `${site(r)} ${fmt(r.precipitation_1hr!)} 毫米`, county: r.county ?? "", town: r.town ?? "",
      ...(r.lng != null && r.lat != null ? { lon: r.lng, lat: r.lat } : {}),
    })),
    rows: [water, standard, ...coverage],
  };
}

const station = (s: string | null | undefined) => (s ?? "").trim().replace(/台/g, "臺").replace(/[（(]即時[）)]$/, "");
export function riverItem(rivers: River[] | null, limits: Record<string, string>[] | null, now: number): PlainItem {
  if (!rivers || !limits) return unknownItem("river", "河川水位", "水位或警戒值讀不到，無法判斷");
  const group = <T,>(rows: T[], name: (r: T) => string) => {
    const m = new Map<string, T[]>();
    for (const r of rows) m.set(name(r), [...(m.get(name(r)) ?? []), r]);
    return m;
  };
  const byName = group(limits, (r) => station(r.水位站名));
  // 兩邊站號不同，只用全台唯一的站名對照；同名站不猜。
  const matched = [...group(rivers, (r) => station(r.station_name))].flatMap(([name, rs]) => {
    const l = byName.get(name), r = rs[0]!;
    const age = now - Date.parse(r.observed_at);
    if (!name || rs.length !== 1 || l?.length !== 1 || r.water_level_m == null || !(age >= 0 && age <= HOUR)) return [];
    const levels = ["一級", "二級", "三級"].flatMap((k) => {
      const raw = (l[0]![k + "警戒水位"] ?? "").trim();
      return /^-?\d+(\.\d+)?$/.test(raw) ? [{ k, h: Number(raw) }] : [];
    });
    if (!levels.length || levels.some((v, i) => i > 0 && v.h > levels[i - 1]!.h)) return [];
    return [{ r, name, over: levels.find((v) => r.water_level_m! >= v.h)?.k ?? null }];
  });
  if (!matched.length) return unknownItem("river", "河川水位", "一小時內沒有可對照警戒值的水位站，無法判斷");
  const over = matched.filter((m) => m.over).sort((a, b) => "一二三".indexOf(a.over![0]!) - "一二三".indexOf(b.over![0]!));
  const scope = { label: "範圍", text: `${matched.length} 站有警戒值可比，其餘 ${rivers.length - matched.length} 站沒有。以站名對照，實際警戒以水利署公告為準` };
  const base = { id: "river", name: "河川水位" };
  if (!over.length) return { ...base, state: "normal", tag: "平常", title: `可對照的 ${matched.length} 個水位站都低於警戒`, rows: [scope] };
  const serious = over.some((m) => m.over !== "三級");
  return {
    ...base, state: serious ? "affected" : "unusual", tag: serious ? "有影響" : "接近警戒", mark: "水位",
    title: `${over.length} 個水位站到達警戒水位`, brief: "河川水位到達警戒",
    places: over.slice(0, 3).map((m) => ({ label: `${m.name} ${m.over}`, county: "", town: "", lon: m.r.lng, lat: m.r.lat })),
    rows: [NO_REASON, scope],
  };
}

export function quakeItem(events: EarthquakeEvent[] | null, now: number): PlainItem {
  const card = "earthquake" as const;
  if (!events) return unknownItem("quake", "地震", "地震資料讀不到，無法判斷", card);
  const recent = events
    .filter((e) => e.occurred_ts * 1000 <= now && now - e.occurred_ts * 1000 <= DAY)
    .sort((a, b) => b.magnitude - a.magnitude);
  const top = recent[0];
  const rows = [{ label: "看不到的", text: "資料沒有各地震度，只能看規模" }];
  if (!top) return { id: "quake", name: "地震", state: "normal", tag: "平常", title: "過去 24 小時沒有地震報告", rows, card };
  const place = cut((top.location_desc ?? "").replace(/\s+/g, "").replace(/[（(].*$/, "") || "位置未列", 24);
  const big = top.magnitude >= 5;
  return {
    id: "quake", name: "地震", state: big ? "unusual" : "normal", tag: big ? "規模較大" : "平常", mark: "地震",
    title: `過去 24 小時 ${recent.length} 起，最大規模 ${top.magnitude.toFixed(1)}`,
    brief: big ? `規模 ${top.magnitude.toFixed(1)} 地震` : undefined,
    places: big ? [{ label: place, county: "", town: "", lon: top.epicenter_lng, lat: top.epicenter_lat }] : undefined,
    rows: [{ label: "最大那起", text: `${whichDay(localDay(top.occurred_ts * 1000), now)} ${clock(top.occurred_ts * 1000)}，${place}，深度 ${fmt(top.depth_km)} 公里` }, ...rows],
    card,
  };
}

export function airItem(stations: AqiStation[] | null, now: number): PlainItem {
  const fresh = (stations ?? []).filter((s) => {
    const age = now - Date.parse(s.observedAt ?? "");
    return s.aqi != null && s.aqi >= 0 && age >= 0 && age <= 3 * HOUR;
  });
  if (!fresh.length) return unknownItem("air", "空氣", "三小時內沒有空品資料，無法判斷");
  const skipped = (stations ?? []).length - fresh.length;
  const coverage = skipped > 0 ? [{ label: "涵蓋", text: `只看三小時內有 AQI 的 ${fresh.length} 個測站；另有 ${skipped} 個測站沒有資料或超過三小時未更新，沒有計入` }] : [];
  const sorted = [...fresh].sort((a, b) => b.aqi! - a.aqi!), top = sorted[0]!;
  const bad = sorted.filter((s) => s.aqi! > 100), severe = sorted.some((s) => s.aqi! > 150);
  const rows = [{ label: "標準", text: "環境部分級：超過 100 對敏感族群不健康，超過 150 對所有人不健康" }, ...coverage];
  const base = { id: "air", name: "空氣" };
  if (!bad.length)
    return { ...base, state: "normal", tag: "平常", title: `${skipped > 0 ? `有資料的 ${fresh.length} 個測站` : "全台"}都在 100 以下，最高是${top.county}${top.stationName}站 ${top.aqi}`, rows };
  return {
    ...base, state: severe ? "affected" : "unusual", tag: severe ? "有影響" : "空氣較差", mark: "空氣差",
    title: `${bad.length} 個測站空氣不好，最高 ${top.aqi}`, brief: `${bad.length} 個測站空氣不好`,
    places: bad.slice(0, 3).map((s) => ({ label: `${s.county}${s.stationName} ${s.aqi}`, county: s.county ?? "", town: "", lon: s.lon, lat: s.lat })),
    rows: [{ label: "主要污染", text: top.pollutant || "來源未列" }, ...rows],
  };
}

// ── 國家安全：共機、船舶、衛星是同一組 ─────────────────
const WATCH = [
  { key: "plaBoard", name: "共機", unit: "架次", days: "有資料的日子" },
  { key: "vesselZone", name: "船舶", unit: "艘", days: "有船接近的日子" },
  { key: "isrSatellitePasses", name: "衛星過境", unit: "次", days: "有資料的日子" },
] as const;
/** 公務船和共機同一份國防部通報，圖表也在共機那張卡 */
const OFFICIAL_SHIPS = { id: "officialShips", key: "plaBoard", name: "中國公務船", unit: "艘", days: "有通報的日子" } as const;
interface WatchSource { id?: string; key: (typeof WATCH)[number]["key"]; name: string; unit: string; days: string }
function watchItem(source: WatchSource, value: WatchValue | null | undefined, now: number): PlainItem {
  const { key, name, unit } = source, id = source.id ?? key;
  const seen = (value?.history ?? [])
    .filter((p): p is { day: string; value: number } => p.value !== null && p.day <= localDay(now))
    .sort((a, b) => a.day.localeCompare(b.day));
  // 軌道過境每天變化不大；最新一天突然掉到近兩週的六成以下，多半是還沒算完，退回前一天。
  const latest = seen[seen.length - 1];
  const unfinished =
    key === "isrSatellitePasses" && seen.length > 8 && latest!.value < 0.6 * median(seen.slice(-15, -1).map((p) => p.value))
      ? seen.pop()!
      : null;
  const last = seen[seen.length - 1];
  if (!last) return unknownItem(id, name, `${name}資料讀不到，無法判斷`, key);
  const when = whichDay(last.day, now), count = `${when} ${fmt(last.value)} ${unit}`;
  if (Date.parse(localDay(now)) - Date.parse(last.day) > 4 * DAY)
    return unknownItem(id, name, `最後一筆是 ${when}，太舊無法判斷`, key);
  // 船舶多數日子是 0，混進來會讓任何一次接近都變「異常」，只跟有接近的日子比。
  // 只取最近 30 筆：衛星數量逐年增加，拿太久以前比會天天都「比平常多」。
  const past = seen.slice(0, -1).filter((p) => key !== "vesselZone" || p.value > 0).slice(-30);
  if (past.length < 8) return unknownItem(id, name, `${count}，可比的日子不足`, key);
  const values = past.map((p) => p.value), usual = median(values);
  const unusual = last.value > p90(values) && last.value > usual;
  const shown = seen.slice(-14);
  return {
    id, name, state: unusual ? "unusual" : "normal", tag: unusual ? "比平常多" : "平常",
    title: `${count}，平常約 ${fmt(usual)}`,
    brief: unusual ? `${name}比平常多` : undefined,
    short: `${name} ${fmt(last.value)} ${unit}（${when}）`,
    rows: [
      ...(unusual ? [NO_REASON] : []),
      { label: "跟平常比", text: `跟最近 ${past.length} 個${source.days}比，九成在 ${fmt(p90(values))} ${unit}以下` },
      ...(unfinished ? [{ label: "沒列入", text: `${whichDay(unfinished.day, now)}只有 ${fmt(unfinished.value)} 次，可能還沒算完` }] : []),
      ...(key === "isrSatellitePasses" ? [{ label: "怎麼看", text: "過境是軌道經過，不代表正在拍攝臺灣" }] : []),
    ],
    chart: {
      kind: "bars", usual,
      points: shown.map((p, i) => ({ label: p.day.slice(5).replace("-", "/"), value: p.value, now: i === shown.length - 1 })),
      note: `最近 ${shown.length} 個有資料的日子。虛線是平常值 ${fmt(usual)} ${unit}。`,
    },
    card: key,
  };
}

/** 今天落在公告時段內的海上射擊。過去的公告會下架，沒有歷史可比，所以只列不判斷。 */
export function firingItem(features: readonly { properties: Record<string, unknown> | null }[] | null, now: number): PlainItem {
  if (!features) return unknownItem("firing", "射擊公告", "海上射擊公告讀不到，無法判斷");
  const today = localDay(now), codes = new Map<string, string>();
  for (const { properties: p } of features) {
    if (p?.notice_kind !== "射擊公告" || typeof p.windows !== "string") continue;
    let windows: { from?: string; to?: string }[];
    try { windows = JSON.parse(p.windows) as typeof windows; } catch { continue; }
    if (windows.some((w) => w.from && w.to && localDay(Date.parse(w.from)) <= today && today <= localDay(Date.parse(w.to))))
      codes.set(String(p.notice_code), String(p.title ?? "").replace(/^射擊公告[（(][^)）]*[)）][-\s–]*/, "").replace(/^[（(]更新[^)）]*[)）]/, ""));
  }
  return {
    id: "firing", name: "射擊公告", state: "unknown", tag: NO_HISTORY,
    title: codes.size ? `今天有 ${codes.size} 則海上射擊公告在時段內` : "今天沒有海上射擊公告",
    rows: [
      ...(codes.size ? [{ label: "內容", text: [...codes.values()].slice(0, 3).map((t) => cut(t, 36)).join("；") }] : []),
      { label: "怎麼看", text: "公告是事先劃設的例行訓練或試射範圍，不代表當下正在射擊" },
    ],
  };
}
export interface SecurityExtra {
  /** 公務船日序列；null＝沒讀到 */
  ships?: { day: string; value: number | null }[] | null;
  /** 只在看細節時讀（檔案較大）；undefined＝沒有要讀，不列這項 */
  firing?: Parameters<typeof firingItem>[0];
  /** 公開訊號檔（GPS 干擾）；undefined＝不列 */
  signals?: PublicSignals | null;
}
export function securityItems(watch: WatchValues, now: number, extra: SecurityExtra = {}) {
  const items = WATCH.map((s) => watchItem(s, watch[s.key], now));
  const last = extra.ships?.[extra.ships.length - 1];
  if (extra.ships !== undefined) items.splice(1, 0, watchItem(OFFICIAL_SHIPS, last ? { ...last, history: extra.ships! } : null, now));
  if (extra.signals !== undefined) items.push(gpsItem(extra.signals, now));
  if (extra.firing !== undefined) items.push(firingItem(extra.firing, now));
  return items;
}

// ── 社會 ──────────────────────────────────────────────
/** 後端以 5 分鐘判「延遲」，比抓取間隔還短會誤報；一小時沒成功才視為不可靠。 */
const staleSources = (h: SourceHealthSummary) => h.rows.filter((r) => r.lag_sec == null || r.lag_sec > 3600).length;
export function sourceItem(health: SourceHealthSummary | null): PlainItem {
  const card = "newsFeed" as const;
  if (!health?.total) return unknownItem("source", "新聞來源", "新聞來源狀態讀不到，無法判斷", card);
  const stale = staleSources(health);
  return stale * 2 >= health.total
    ? unknownItem("source", "新聞來源", `${health.total} 個來源有 ${stale} 個超過一小時沒更新`, card)
    : {
        id: "source", name: "新聞來源", state: "normal", tag: "平常", card,
        title: stale ? `${health.total} 個來源中有 ${stale} 個超過一小時沒更新` : `${health.total} 個來源都有在更新`,
        rows: [],
      };
}
export function surgeItem(trending: TrendingRow[] | null, news: IntelCardEvent[] | null, health: SourceHealthSummary | null, now: number): PlainItem {
  const card = "hotZones" as const;
  const none = (t: string) => unknownItem("surge", "新聞升溫", t, card);
  if (!trending || !health?.total) return none("新聞量讀不到，無法判斷");
  if (staleSources(health) * 2 >= health.total) return none("多數新聞來源沒更新，無法判斷");
  const comparable = trending.filter((r) => r.baseline_avg > 0 && r.cnt > 0);
  if (!comparable.length) return none("這個時段沒有可比的新聞量");
  // RPC 的 cnt 含上一整點加未滿的本小時，用兩小時均量當分母；少於 3 則不談升溫。
  const hot = comparable
    .map((r) => ({ ...r, usual: 2 * r.baseline_avg, times: r.cnt / (2 * r.baseline_avg) }))
    .filter((r) => r.cnt >= 3 && r.times >= 2)
    .sort((a, b) => b.times - a.times);
  const about = (r: { county: string; category: string }) => `${r.county}的${getNewsCategoryDef(r.category).label}新聞`;
  const scope = { label: "怎麼看", text: "只看報導數量，報導多不等於事情嚴重" };
  if (!hot.length)
    return { id: "surge", name: "新聞升溫", state: "normal", tag: "平常", title: "沒有哪個縣市的新聞突然變多", rows: [scope], card };
  const top = hot[0]!;
  const norm = (s: string | null | undefined) => (s ?? "").replace(/台/g, "臺");
  const titles = [
    ...new Set(
      (news ?? [])
        .filter((e) => norm(e.county) === norm(top.county) && (e.category ?? "other") === top.category && e.published_ts * 1000 <= now && now - e.published_ts * 1000 <= 2 * HOUR)
        .sort((a, b) => b.published_ts - a.published_ts)
        .map((e) => e.title.trim()),
    ),
  ].slice(0, 2);
  return {
    id: "surge", name: "新聞升溫", state: "unusual", tag: "比平常多", mark: "新聞",
    title: `${about(top)}是平常的 ${top.times.toFixed(1)} 倍`,
    brief: `${about(top)}變多`,
    places: hot.slice(0, 3).map((r) => ({ label: `${shortCounty(r.county)} ${r.cnt} 則`, county: r.county, town: "" })),
    rows: [
      { label: "在報什麼", text: titles.length ? titles.map((t) => `「${cut(t, 36)}」`).join("、") : "目前篩選內沒有對應的報導" },
      { label: "跟平常比", text: `近兩小時 ${top.cnt} 則，平常約 ${top.usual.toFixed(1)} 則` },
      ...(hot.length > 1 ? [{ label: "另外", text: hot.slice(1, 3).map(about).join("、") }] : []),
      scope,
    ],
    card,
  };
}

// ── 水庫（民生） ──────────────────────────────────────
const LIMITS: Record<string, string> = { 黃燈: "夜間減壓供水", 橙燈: "減量供水", 紅燈: "分區供水或停水" };
export function reservoirItem(rows: { region_name: string; alert_level?: string | null; published_date: string | null }[] | null): PlainItem {
  if (!rows?.length) return unknownItem("reservoir", "水庫", "水利署水情燈號讀不到，無法判斷");
  const known = rows.filter((r) => r.alert_level && (r.alert_level === "綠燈" || r.alert_level === "藍燈" || LIMITS[r.alert_level]));
  if (!known.length) return unknownItem("reservoir", "水庫", "水情燈號內容看不懂，無法判斷");
  const limited = known.filter((r) => LIMITS[r.alert_level!]);
  const green = known.filter((r) => r.alert_level === "綠燈");
  const newest = known.map((r) => r.published_date ?? "").sort().pop();
  const published = { label: "公告日", text: `${newest || "未列"}，之後沒有新公告就沿用` };
  return limited.length
    ? {
        id: "reservoir", name: "水庫", state: "affected", tag: "有影響",
        title: limited.map((r) => `${r.region_name}${LIMITS[r.alert_level!]}`).join("、"),
        brief: `${limited.length} 個地區限水`, rows: [published],
      }
    : {
        id: "reservoir", name: "水庫", state: "normal", tag: "沒有限水",
        title: green.length ? `${green.map((r) => r.region_name).join("、")}是綠燈，水情提醒但不限水` : "水情正常",
        rows: [published],
      };
}
