/**
 * 全球重大事件每月期別檔（scripts/export/export-global-event-months.sh 產生，format `global-events-month-v1`）。
 * 給長期時間條「事件點」類用（STANDARD §4 globalEvents）：每列＝一個 AI 初判候選（不含雜訊），月份依台北時間切；
 * 地點是新聞提及的城市／國家代表點（不是精確發生地），座標到小數 2 位。
 * 時間條接線（manifest longTerm、adapter、地圖層）要等檔案上 R2 才能登記（layerLongTerm.test 要求有部署路徑），見 PR 說明。
 */
import type { GlobalEventRecord } from "./globalEventsLoader";
import { withLoading } from "../lib/loadingRegistry";
import { staticRpcFile } from "./staticRpc";

export type GlobalEventMonthPlaceKind = "country_center" | "city_center" | "event_point" | "other";

export interface GlobalEventMonthEvent {
  id: string;
  /** 收錄時間（unix 秒） */
  t: number;
  category: string | null;
  severity: number | null;
  title: string;
  places: { lng: number; lat: number; kind: GlobalEventMonthPlaceKind }[];
}

export interface GlobalEventMonth {
  month: string;
  partial: boolean;
  candidates: number;
  noiseExcluded: number;
  /** 沒有任何可畫地點、因此不在 events 裡的候選數 */
  noLocation: number;
  events: GlobalEventMonthEvent[];
}

const KINDS: Record<string, GlobalEventMonthPlaceKind> = { n: "country_center", c: "city_center", e: "event_point", o: "other" };

export function globalEventMonthFile(month: string): string {
  return `/static-rpc/get_global_event_month_${month.replace("-", "")}.json`;
}

/** 欄式 cols／rows 轉成物件；座標不合法的地點略過、沒有地點的列略過（不補 0、不猜座標）。 */
export function parseGlobalEventMonth(value: unknown): GlobalEventMonth {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("global event month file is not an object");
  const file = value as Record<string, unknown>;
  if (file.format !== "global-events-month-v1" || typeof file.month !== "string" || !Array.isArray(file.cols) || !Array.isArray(file.rows)) {
    throw new Error("global event month file has an unknown format");
  }
  const cols = file.cols as unknown[];
  const at = { id: cols.indexOf("id"), t: cols.indexOf("t"), cat: cols.indexOf("cat"), sev: cols.indexOf("sev"), title: cols.indexOf("title"), pts: cols.indexOf("pts") };
  if (Object.values(at).some((index) => index < 0)) throw new Error("global event month file is missing columns");
  const events = (file.rows as unknown[]).flatMap((row): GlobalEventMonthEvent[] => {
    if (!Array.isArray(row)) return [];
    const t = Number(row[at.t]);
    if (!Number.isFinite(t)) return [];
    const places = (Array.isArray(row[at.pts]) ? row[at.pts] as unknown[] : []).flatMap((pt) => {
      if (!Array.isArray(pt) || typeof pt[0] !== "number" || typeof pt[1] !== "number") return [];
      const lng = pt[0]; const lat = pt[1];
      if (!Number.isFinite(lng) || !Number.isFinite(lat) || lng < -180 || lng > 180 || lat < -90 || lat > 90) return [];
      return [{ lng, lat, kind: KINDS[String(pt[2])] ?? "other" }];
    });
    if (!places.length) return [];
    const severity = row[at.sev] === null ? null : Number(row[at.sev]);
    return [{ id: String(row[at.id] ?? ""), t, places,
      category: typeof row[at.cat] === "string" ? row[at.cat] as string : null,
      severity: severity !== null && Number.isFinite(severity) ? severity : null,
      title: String(row[at.title] ?? "") }];
  });
  return { month: file.month, partial: file.partial === true, candidates: Number(file.candidates ?? 0),
    noiseExcluded: Number(file.noise_excluded ?? 0), noLocation: Number(file.no_location ?? 0), events };
}

// ── GNEWS-6：時間範圍選單的「每月回看」──────────────────────────────────────────

/** 第一份月檔的月份（更早沒有收錄） */
export const GLOBAL_EVENT_FIRST_MONTH = "2026-09";

function taipeiMonth(nowMs: number): string {
  return new Date(nowMs + 8 * 3_600_000).toISOString().slice(0, 7);
}

/** 可回看的月份清單（舊→新，最後一個＝台北時間的當月）。月份檔還沒產出會在載入時回「尚無資料」。 */
export function globalEventMonthOptions(nowMs: number): string[] {
  const out: string[] = [];
  const last = taipeiMonth(nowMs);
  let [y, m] = GLOBAL_EVENT_FIRST_MONTH.split("-").map(Number) as [number, number];
  while (`${y}-${String(m).padStart(2, "0")}` <= last) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    if (++m > 12) { m = 1; y++; }
  }
  return out;
}

/** 月份（台北時間）的起訖（unix 秒，右開）與天數 */
export function globalEventMonthRange(month: string): { startSec: number; endSec: number; days: number } | null {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) return null;
  const y = Number(match[1]); const m = Number(match[2]);
  if (m < 1 || m > 12) return null;
  const startSec = Date.parse(`${month}-01T00:00:00+08:00`) / 1000;
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  const endSec = Date.parse(`${next}-01T00:00:00+08:00`) / 1000;
  return { startSec, endSec, days: Math.round((endSec - startSec) / 86_400) };
}

const LOCATION_KIND: Record<GlobalEventMonthPlaceKind, GlobalEventRecord["locationKind"]> = {
  country_center: "country_center", city_center: "city_center", event_point: "event_point", other: null,
};

/**
 * 月檔事件 → 既有全球事件管線吃的 AI 初判候選列（每個地點一列，同一事件共用 versionId）。
 * 月檔沒有的欄位一律 null／缺席，不補假值（例如沒有摘要、信心、台灣關聯）。
 */
export function globalEventMonthToRecords(month: GlobalEventMonth): GlobalEventRecord[] {
  return month.events.flatMap((event) => {
    const iso = new Date(event.t * 1000).toISOString();
    return event.places.map((place, index): GlobalEventRecord => ({
      eventId: event.id, versionId: event.id, versionNo: null, publicationNo: null, lifecycleState: null,
      eventPlaceId: `${event.id}:${index}`, titleZhTw: event.title, summaryZhTw: null,
      category: event.category, severity: event.severity, confidence: null,
      validFrom: iso, publishedAt: null, explicitValidTo: null, displayFrom: iso, displayTo: null,
      placeKey: null, placeName: null, countryCode: null, admin1: null, admin2: null, precision: null,
      locationSource: "month_file", displayPlaceId: null, locationKind: LOCATION_KIND[place.kind],
      isProxy: false, representativePrecision: null, proxyForEventPlaceId: null, locationLineage: null,
      coordinates: [place.lng, place.lat],
      candidateId: event.id, availableAt: iso, decision: null, mapSuppressed: false, sourceKind: "month_file",
    }));
  });
}

export type GlobalEventMonthLoad =
  | { status: "ready"; month: GlobalEventMonth }
  /** 月檔不存在（404）：該月尚無資料，不是 0 筆 */
  | { status: "missing" };

/** 讀一個月的檔；404 → missing，其他失敗（網路、格式）throw 由呼叫端顯示錯誤。載入掛 loadingRegistry。 */
export async function fetchGlobalEventMonth(month: string): Promise<GlobalEventMonthLoad> {
  const result = await withLoading(`global-events-month:${month}`, `國際新聞 ${month} 每月回看`, staticRpcFile<unknown>(globalEventMonthFile(month)));
  if (result.error) {
    if (result.error.status === 404 || result.error.status === 403) return { status: "missing" };
    throw new Error(result.error.message);
  }
  return { status: "ready", month: parseGlobalEventMonth(result.data) };
}
