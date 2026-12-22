import { useMemo } from "react";
import { withLoading } from "../../../lib/loadingRegistry";
import { cachedOnce } from "../../../lib/loaderCache";
import { useMonitorResource } from "../../../hooks/useMonitorResource";
import type { EvidenceRow } from "./topicEvidence";
import type { Basin } from "./waterEvidence";
import { localDay } from "./monitorHistory";
import { parseBrief } from "./aiBrief";
import { parseForecast, parseObservation } from "./weather";

async function readFeed(name: string) {
  return withLoading(
    "monitor:public:" + name,
    "公開觀測資料",
    fetch("/api/monitor/" + name, { credentials: "omit", cache: "no-store" }).then(async (r) => {
      if (!r.ok) throw new Error("公開來源讀取失敗");
      // 台灣 VM 抓到這份資料的時間；沒有這個標頭時不猜
      return { text: (await r.text()).trim(), at: Date.parse(r.headers.get("X-Pulse-Fetched-At") ?? "") };
    }),
  );
}
const read = async (name: string) => (await readFeed(name)).text;
/** 說明檔可能還沒產生，讀不到是正常情況，不當成錯誤 */
export const readAiBrief = cachedOnce(async () => {
  try {
    return parseBrief(await read("ai-brief"));
  } catch {
    return null;
  }
}, 5 * 60000);
type Fields = Record<string, string>;
function records(text: string, required: string) {
  const rows = JSON.parse(text);
  if (!Array.isArray(rows) || rows.some((r) => !r || typeof r[required] !== "string"))
    throw new Error("公開資料格式異動");
  return rows as Fields[];
}
export const getForecast = cachedOnce(async () => parseForecast(await read("forecast")), 30 * 60000);
export const getWeather = cachedOnce(async () => parseObservation(await read("weather")), 10 * 60000);
export const getOutages = cachedOnce(async () => records(await read("wateroff"), "案件編號"), 120000);
export const getThresholds = cachedOnce(
  async () => records(await read("river-levels"), "水位站名"),
  86400000,
);
const time = (s: string) => Date.parse(s.trim().replace(" ", "T") + "+08:00");
export function waterCases(rows: Fields[], now: number) {
  return [
    ...new Map(
      rows
        .filter((r) => {
          const start = time(r.案件日期時間 ?? ""),
            end = time(r.恢復日期時間 ?? "");
          return start <= now && end > now;
        })
        .map((r) => [r.案件編號, r]),
    ).values(),
  ].map((r) => {
    const affected = String(r.影響戶數 ?? "").trim();
    return {
      id: r.案件編號,
      area: [r.影響縣市, r.影響行政區].filter(Boolean).join("") || r.區處 || "區域未列",
      count:
        affected && /^\d+$/.test(affected) ? Number(affected).toLocaleString("zh-TW") + " 戶" : "戶數未列",
      start: r.案件日期時間!.slice(5, 16),
      end: r.恢復日期時間!.slice(5, 16),
      kind: r.案件類型,
      repair: /漏水搶修/.test(r.停水原因 ?? ""),
      scope: [r.停水地區, r.降壓地區].filter((s) => s && s !== "null").join("、"),
    };
  });
}
const normalize = (s: string) =>
  s
    .trim()
    .replace(/台/g, "臺")
    .replace(/[（(]即時[）)]$/, "");
/** 警戒值對照列：來源沒讀到時不可寫成「0 站配對」 */
export function thresholdSummary(status: string, matched: number) {
  if (status === "ready")
    return { count: matched + " 站配對", empty: "沒有可唯一核對的流域與站名，無法判定。" };
  return { count: "—", empty: status === "unknown" ? "讀取水利署警戒值中" : "警戒值未取得，無法比對。" };
}
export function stationThresholds(b: Basin, rows: Fields[]) {
  const checked = [];
  for (const r of b.rivers) {
    if (!r.station_name || r.water_level_m == null) continue;
    const name = normalize(r.station_name);
    if (!name || b.rivers.filter((p) => p.station_name && normalize(p.station_name) === name).length !== 1)
      continue;
    const matches = rows.filter(
      (v) => normalize(v.流域名稱 ?? "") === normalize(b.name) && normalize(v.水位站名 ?? "") === name,
    );
    if (matches.length !== 1) continue;
    const levels = ["一級", "二級", "三級"].flatMap((level) => {
      const raw = matches[0]![level + "警戒水位"]?.trim();
      return raw && /^-?\d+(\.\d+)?$/.test(raw) ? [{ level, height: Number(raw) }] : [];
    });
    if (!levels.length || levels.some((v, i) => i > 0 && v.height > levels[i - 1]!.height)) continue;
    const threshold = levels.find((v) => v.height <= r.water_level_m!) ?? levels[levels.length - 1]!;
    checked.push({ r, threshold, delta: Math.round(100 * (r.water_level_m - threshold.height)) });
  }
  return checked.sort((a, b) => b.delta - a.delta);
}
function csv(line: string) {
  const fields: string[] = [];
  let cell = "",
    quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (quoted && line[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && c === ",") {
      fields.push(cell.trim());
      cell = "";
    } else cell += c;
  }
  if (quoted) return [];
  return [...fields, cell.trim()];
}
export function airportRows(text: string) {
  const [header, ...rows] = text.trim().split(/\r?\n/);
  const names = csv(header ?? "");
  if (
    !["方向", "表訂日期", "表訂時間", "預計日期", "預計時間", "班次", "備註"].every((n) => names.includes(n))
  )
    throw new Error("航班格式異動");
  return rows.flatMap((line) => {
    const fields = csv(line);
    if (fields.length !== names.length) return [];
    const get = (key: string) => fields[names.indexOf(key)] ?? "";
    const dep = get("方向");
    if (!["D", "A"].includes(dep)) return [];
    return [
      {
        scheduled: time(get("表訂日期") + " " + get("表訂時間")),
        expected: time(get("預計日期") + " " + get("預計時間")),
        dep,
        number: get("航空公司代碼") + get("班次"),
        status: get("備註") + " " + get("航班動態中文"),
      },
    ];
  });
}
export const airport = cachedOnce(
  async () => {
    const { text, at } = await readFeed("taoyuan");
    if (!Number.isFinite(at)) throw new Error("班表缺擷取時間");
    return { at, rows: airportRows(text) };
  },
  120000,
);
/** 台灣 VM 每 5 分鐘抓一次；連續漏幾輪才算過期（與 worker 的 maxAgeMin 一致） */
const FLIGHT_MAX_AGE_MS = 20 * 60000;
export interface FlightCounts {
  total: number;
  valid: number;
  delayed: number;
  cancelled: number;
}
/** null＝當日班表未就緒或擷取已過期 */
export function flightCounts(feed: Awaited<ReturnType<typeof airport>>, now: number): FlightCounts | null {
  if (
    now - feed.at > FLIGHT_MAX_AGE_MS ||
    !feed.rows.some((r) => Number.isFinite(r.scheduled) && localDay(r.scheduled) === localDay(now))
  )
    return null;
  const rows = feed.rows.filter(
    (r) => r.scheduled >= now && r.scheduled < now + 3 * 3600000 && !/已到|已飛|出發|抵達機坪/.test(r.status),
  );
  const unique = [...new Map(rows.map((r) => [[r.dep, r.number, r.scheduled].join("|"), r])).values()];
  const valid = unique.filter((r) => Number.isFinite(r.expected) && !/取消|未定|停飛/.test(r.status));
  return {
    total: unique.length,
    valid: valid.length,
    delayed: valid.filter((r) => r.expected - r.scheduled >= 15 * 60000).length,
    cancelled: unique.filter((r) => /取消|停飛/.test(r.status)).length,
  };
}
export function flightSummary(feed: Awaited<ReturnType<typeof airport>>, now: number): EvidenceRow {
  const c = flightCounts(feed, now);
  if (!c) return { label: "桃機預計異動", value: "—", detail: "當日班表未就緒或擷取已過期" };
  const at = new Date(feed.at + 28800000).toISOString().slice(11, 16);
  return {
    label: "桃機預計異動",
    value: c.valid ? c.delayed + " 筆" : "—",
    detail: `${at} 擷取 · 未來 3 小時表訂起降 ${c.total} 筆，${c.valid} 筆可比，預計晚至少 15 分鐘 ${c.delayed} 筆、取消 ${c.cancelled} 筆。按航班號計，含共掛，非實際延誤率。`,
  };
}
export function useFlightEvidence(open: boolean, now: number): EvidenceRow[] {
  const query = useMonitorResource({
    open,
    queryKey: "monitor:taoyuan",
    intervalMs: 120000,
    emptyData: null as Awaited<ReturnType<typeof airport>> | null,
    load: airport,
  });
  return useMemo(
    () =>
      !open
        ? []
        : [
            query.status === "ready" && query.data
              ? flightSummary(query.data, now)
              : {
                  label: "桃機預計異動",
                  value: "—",
                  detail: query.status === "unknown" ? "讀取桃機即時班表中" : "班表未取得，無法判讀",
                },
          ],
    [now, open, query.status, query.data],
  );
}
