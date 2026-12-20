import { supabase } from "../../../lib/supabase";
import { withLoading } from "../../../lib/loadingRegistry";
import { cachedByKey } from "../../../lib/loaderCache";
import { EXCLUDED_TERMS } from "../../../data/disasterAlertTypes";

// The map's day loader derives start/end bounds. For replay, preserve the
// published, effective and expiry clocks independently, including nulls.
interface DayRow {
  identifier: string;
  event_term: string | null;
  event: string | null;
  area_desc: string | null;
  sent_ts: number | null;
  effective_ts: number | null;
  onset_ts: number | null;
  expires_ts: number | null;
  msg_type: string | null;
  severity: string | null;
  geom: string | null;
}
export const localDay = (ms: number) => new Date(ms + 28800000).toISOString().slice(0, 10);
const epoch = (seconds: number | null) =>
  seconds != null && Number.isFinite(seconds) && seconds > 0 && seconds < 8640000000000
    ? seconds * 1000
    : null;

export type AlertBounds = [number, number, number, number];
export function geometryView(json: string | null) {
  if (!json) return null;
  try {
    const g = JSON.parse(json);
    if (!["Point", "MultiPoint", "LineString", "MultiLineString", "Polygon", "MultiPolygon"].includes(g.type))
      return null;
    let west = 180,
      east = -180,
      south = 90,
      north = -90;
    function visit(c: unknown) {
      if (!Array.isArray(c)) throw Error();
      if (Array.isArray(c[0])) {
        c.forEach(visit);
        return;
      }
      const [x, y] = c;
      if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 180 || Math.abs(y) > 90) throw Error();
      west = Math.min(west, x);
      east = Math.max(east, x);
      south = Math.min(south, y);
      north = Math.max(north, y);
    }
    visit(g.coordinates);
    if (east < west || east - west > 180) return null;
    return { lon: (east + west) / 2, lat: (north + south) / 2, point: g.type === "Point", bounds: g.type === "Point" ? undefined : [west, south, east, north] as AlertBounds };
  } catch {
    return null;
  }
}
export function parseHistory(rows: DayRow[]) {
  const unique = new Map(
    rows
      .filter((r) => r.identifier && !EXCLUDED_TERMS.has(r.event_term ?? r.event ?? ""))
      .map((r) => [r.identifier, r]),
  );
  return [...unique.values()]
    .map((r) => ({
      id: r.identifier,
      term: r.event_term || r.event || "未分類",
      area: r.area_desc?.trim() || "範圍未知",
      sent: epoch(r.sent_ts),
      effective: epoch(r.effective_ts),
      onset: epoch(r.onset_ts),
      expires: epoch(r.expires_ts),
      cancelled: r.msg_type?.toLowerCase() === "cancel",
      severe: r.severity === "Severe" || r.severity === "Extreme",
      location: geometryView(r.geom),
    }))
    .sort((a, b) => (b.sent ?? 0) - (a.sent ?? 0));
}
export type DayNotice = ReturnType<typeof parseHistory>[number];
export const loadHistory = cachedByKey(async (day: string) => {
  const { data, error } = await withLoading(
    "monitor:history:" + day,
    "歷史警報 " + day,
    supabase.rpc("get_disaster_alerts_day", { target_date: day }),
  );
  if (error) throw error;
  if (!Array.isArray(data)) throw new Error("歷史警報格式錯誤");
  return parseHistory(data as DayRow[]);
}, 600000);
export function phase(row: DayNotice, cutoff: number) {
  if (row.sent === null) return "發布未知";
  if (row.sent > cutoff) return "尚未發布";
  if (row.cancelled) return "取消通報";
  if (row.expires !== null && row.expires <= cutoff) return "已到期";
  if (row.effective !== null && row.effective > cutoff) return "待生效";
  if (row.effective === null || row.expires === null) return "效期不全";
  return localDay(row.effective) < localDay(cutoff) ? "跨日有效" : "有效";
}
