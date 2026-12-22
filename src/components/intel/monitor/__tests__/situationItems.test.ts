import { plainHeadline } from "../livelihoodItems";
import { expect, it } from "vitest";
import type { ActiveAlert } from "../../../../data/alertsLoader";
import type { PressureIndexNow, SignalsTimelinePoint, SourceHealthSummary, TraDelayDay } from "../../../../data/intelLoaders";
import type { RainGaugeLatestRow } from "../../../../data/rainGaugeLoader";
import type { RoadEvent } from "../../../../data/roadEventsLoader";
import type { AqiStation } from "../../../../types";
import { alertRows } from "../ObservationDesk";
import type { River } from "../waterEvidence";
import { airItem, alertItem, flightItem, freewayItem, quakeItem, railItem, rainItem, reservoirItem, riverItem, roadItem, securityItems, sourceItem, surgeItem } from "../situationItems";

const now = Date.parse("2026-12-22T12:05:00+08:00"), DAY = 86400000, HOUR = 3600000;
const sec = (s: string) => Date.parse(s + "+08:00") / 1000;
const iso = (ago: number) => new Date(now - ago).toISOString();

const road = (over: Partial<RoadEvent>) =>
  ({ event_id: "r", source: "live_city", event_type: 2, title: "道路施工", geometry: { type: "Point", coordinates: [121, 25] },
    start_ts: now / 1000 - 600, end_ts: now / 1000 + 600, last_updated_ts: now / 1000 - 60, ...over }) as RoadEvent;
it("道路：工程案名裡的「封閉」不算封路；沒有新通報不寫成平常", () => {
  expect(roadItem([road({ title: "鶯歌所分區計量管網委外建置封閉及漏水調查(三)(單價採購)" })], now).state).toBe("normal");
  const r = roadItem([road({ title: "台9線道路封閉", road_name: "台9線" })], now);
  expect(r).toMatchObject({ state: "affected", title: "1 處道路封閉" });
  expect(r.places?.[0]).toMatchObject({ label: "台9線", lon: 121, lat: 25 });
  expect(roadItem([], now).state).toBe("unknown");
  expect(roadItem(null, now).state).toBe("unknown");
  expect(roadItem([road({ last_updated_ts: now / 1000 - 3 * 3600 })], now).state).toBe("unknown");
});
it("國道：後端缺資料補的 10 分不當成順暢", () => {
  const index = (score: number) => ({ asof: iso(5 * 60000), per_signal: [{ id: "freeway", label: "國道", score }] }) as PressureIndexNow;
  const slot = Date.parse("2026-12-22T12:00:00+08:00");
  const history = Array.from({ length: 28 }, (_, i) => ({ signal: "freeway", score: 20, hour: new Date(slot - (i + 1) * DAY).toISOString() })) as SignalsTimelinePoint[];
  expect(freewayItem(index(10), history, now).state).toBe("unknown");
  expect(freewayItem(index(22), history, now).state).toBe("normal");
  expect(freewayItem(index(60), history, now).tag).toBe("比平常塞");
  expect(freewayItem(index(60), null, now).state).toBe("unknown");
});
it("台鐵：同星期比較，太舊不判斷", () => {
  const days = (late: number, end = "2026-12-21") =>
    Array.from({ length: 6 }, (_, i) => ({
      serviceDate: new Date(Date.parse(end) - i * 7 * DAY).toISOString().slice(0, 10), nearDestTrains: 100, nearDestOver5: i ? 6 : late,
    })) as TraDelayDay[];
  expect(railItem(days(7), now)).toMatchObject({ state: "normal", title: "昨天 7.0% 的車晚到超過 5 分鐘，和平常差不多" });
  expect(railItem(days(15), now).state).toBe("unusual");
  expect(railItem(days(7, "2026-12-14"), now).state).toBe("unknown");
});
it("桃機：有取消才說有影響，沒歷史就說還不能比", () => {
  expect(flightItem(null).state).toBe("unknown");
  expect(flightItem({ total: 90, valid: 90, delayed: 12, cancelled: 0 }).tag).toBe("還不能比");
  expect(flightItem({ total: 90, valid: 88, delayed: 12, cancelled: 2 }).state).toBe("affected");
  const ok = { ...flightItem(null), id: "x", name: "道路", state: "normal" as const, tag: "平常" };
  expect(plainHeadline([ok, flightItem({ total: 90, valid: 90, delayed: 12, cancelled: 0 })])).toEqual({ title: "能比較的項目都在平常範圍", note: "桃園機場還不能比" });
  expect(plainHeadline([ok, flightItem(null)]).note).toBe("桃園機場無法判斷");
  expect(plainHeadline([flightItem(null)]).title).toBe("目前還無法判斷");
});
const alert = (over: Partial<ActiveAlert>) =>
  ({ id: "w1", group: "weather", term: "強風", severity: 2, headline: "陸上強風特報(黃色燈號)", description: "風力偏強，屏東縣、澎湖縣局部地區有強風",
    area_desc: "屏東縣恆春鎮", county: "屏東縣", sent_ts: sec("2026-12-22T10:34"), expires_ts: sec("2026-12-22T21:00"), ...over }) as ActiveAlert;
it("警報：同一則特報的舊版被最新版取代，不同地震各自保留", () => {
  const data = [alert({}), alert({ id: "w0", sent_ts: sec("2026-12-21T10:31"), description: "桃園市、新竹市" }),
    alert({ id: "e1", group: "earthquake", term: "M4.3 地震", headline: "a" }), alert({ id: "e2", group: "earthquake", term: "M4.1 地震", headline: "b" })];
  const rows = alertRows({ status: "ready", data, lastSuccessAt: now } as Parameters<typeof alertRows>[0], now);
  expect(rows.map((r) => r.id).sort()).toEqual(["e1", "e2", "w1"]);
});
it("警報：長期公告與地震不混進現在的警報", () => {
  const r = alertItem([alert({}), alert({ id: "p", group: "safety", term: "國家森林遊樂區", severity: 3, sent_ts: sec("2026-06-01T12:15"), expires_ts: sec("2027-05-01T00:00") }),
    alert({ id: "e", group: "earthquake", term: "M4.3 地震" })], now);
  expect(r).toMatchObject({ state: "affected", title: "屏東、澎湖強風" });
  expect(r.rows.find((x) => x.label === "沒列入")?.text).toContain("1 則");
  expect(alertItem([], now).state).toBe("normal");
  expect(alertItem(null, now).state).toBe("unknown");
});
it("雨：用氣象署大雨標準；過期測站不能當成沒下雨", () => {
  const gauge = (mm: number, ago = 10 * 60000) => ({ station_id: "s", county: "屏東縣", town: "來義鄉", lat: 22.5, lng: 120.7, precipitation_1hr: mm, precipitation_24hr: mm, observed_at: iso(ago) }) as RainGaugeLatestRow;
  expect(rainItem([gauge(1)], [], [], now)).toMatchObject({ state: "normal", title: "沒有大雨，最多的地方一小時 1 毫米" });
  expect(rainItem([gauge(45)], [], [], now).state).toBe("unusual");
  expect(rainItem([gauge(0, 3 * HOUR)], [], [], now).state).toBe("unknown");
});
it("河川：同名站不猜，警戒值讀不到是無法判斷", () => {
  const river = (id: string, name: string, level: number) => ({ station_id: id, station_name: name, water_level_m: level, lat: 24, lng: 121, observed_at: iso(10 * 60000) }) as River;
  const limit = (name: string) => ({ 水位站名: name, 一級警戒水位: "7.7", 二級警戒水位: "6.7", 三級警戒水位: "5.6" });
  expect(riverItem([river("1", "蘭陽大橋(即時)", 3)], [limit("蘭陽大橋")], now).state).toBe("normal");
  expect(riverItem([river("1", "蘭陽大橋", 6)], [limit("蘭陽大橋")], now).tag).toBe("接近警戒");
  expect(riverItem([river("1", "蘭陽大橋", 8)], [limit("蘭陽大橋")], now).state).toBe("affected");
  expect(riverItem([river("1", "大橋", 8), river("2", "大橋", 1)], [limit("大橋")], now).state).toBe("unknown");
  expect(riverItem([river("1", "蘭陽大橋", 8)], null, now).state).toBe("unknown");
});
it("地震與空品門檻", () => {
  const quake = (m: number) => ({ event_id: "q", magnitude: m, depth_km: 10, epicenter_lat: 24, epicenter_lng: 122, location_desc: "花蓮縣政府  東方 (位於)", occurred_ts: now / 1000 - 3600, report_type: "local" });
  expect(quakeItem([quake(4.3)], now).state).toBe("normal");
  expect(quakeItem([quake(5.2)], now).state).toBe("unusual");
  expect(quakeItem([], now).title).toContain("沒有地震報告");
  const air = (aqi: number, ago = HOUR) => [{ stationId: "1", stationName: "嘉義", county: "嘉義市", lon: 120, lat: 23, aqi, observedAt: iso(ago) }] as AqiStation[];
  expect(airItem(air(91), now).state).toBe("normal");
  expect(airItem(air(120), now).state).toBe("unusual");
  expect(airItem(air(160), now).state).toBe("affected");
  expect(airItem(air(91, 5 * HOUR), now).state).toBe("unknown");
});
it("國家安全：三項固定並列；船舶不拿 0 當平常；缺一項不影響另外兩項", () => {
  const history = (last: number, usual: number[]) => {
    const points = [...usual, last].map((value, i, all) => ({ day: new Date(Date.parse("2026-12-21") - (all.length - 1 - i) * DAY).toISOString().slice(0, 10), value }));
    return { ...points[points.length - 1]!, history: points };
  };
  const ten = Array(10).fill(100) as number[];
  const r = securityItems({ plaBoard: history(0, ten), vesselZone: history(3, [...Array(20).fill(0), ...Array(9).fill(3)]), isrSatellitePasses: history(138, ten) }, now);
  expect(r.map((i) => [i.name, i.state])).toEqual([["共機", "normal"], ["船舶", "normal"], ["衛星過境", "unusual"]]);
  expect(r[2]!.title).toBe("昨天 138 次，平常約 100");
  expect(securityItems({ plaBoard: history(0, ten) }, now).map((i) => i.state)).toEqual(["normal", "unknown", "unknown"]);
});
it("衛星：最新一天突然腰斬視為還沒算完，退回前一天並寫明", () => {
  const values = [...Array(20).fill(100), 138, 55];
  const points = values.map((value, i) => ({ day: new Date(Date.parse("2026-12-21") - (values.length - 1 - i) * DAY).toISOString().slice(0, 10), value }));
  const r = securityItems({ isrSatellitePasses: { ...points[points.length - 1]!, history: points } }, now)[2]!;
  expect(r).toMatchObject({ state: "unusual", title: "前天 138 次，平常約 100" });
  expect(r.rows.find((x) => x.label === "沒列入")?.text).toBe("昨天只有 55 次，可能還沒算完");
});
const health = (lag: number | null) => ({ total: 2, ok: 0, lagging: 2, degraded: 0, unknown: 0, rows: [{ lag_sec: lag }, { lag_sec: lag }] }) as SourceHealthSummary;
it("社會：抓取間隔內的「延遲」不算失效，來源真的停了才無法判斷", () => {
  expect(sourceItem(health(400)).state).toBe("normal");
  expect(sourceItem(health(7200)).state).toBe("unknown");
  const row = (cnt: number) => [{ county: "臺南市", category: "crime", cnt, baseline_avg: 1, surge_ratio: null }];
  expect(surgeItem(row(5), [], health(400), now)).toMatchObject({ state: "unusual", tag: "比平常多" });
  expect(surgeItem(row(2), [], health(400), now).state).toBe("normal");
  expect(surgeItem(row(5), [], health(null), now).state).toBe("unknown");
  expect(surgeItem([], [], health(400), now).state).toBe("unknown");
});
it("水庫：綠燈是提醒不是限水", () => {
  const r = (alert_level: string | null) => [{ region_name: "台中地區", alert_level, published_date: "2026-04-27" }];
  expect(reservoirItem(r("綠燈"))).toMatchObject({ state: "normal", tag: "沒有限水" });
  expect(reservoirItem(r("橙燈"))).toMatchObject({ state: "affected", title: "台中地區減量供水" });
  expect(reservoirItem(r(null)).state).toBe("unknown");
  expect(reservoirItem(null).state).toBe("unknown");
});
