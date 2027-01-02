/**
 * AIS 訊號身分：船／漁網標／身分未明。分類在資料庫端做（名稱、MMSI、自報船種），規則正本 docs/features/ais-signals/README.md。
 * 本檔是純函式：名稱拆解與「某一刻的位置」，不 import supabase／three。
 */
import type { TrailPoint } from "../types";
import { parseShipTrail, filterGpsAnomalies } from "./shipTrails";

export type AisSignalKind = "ship" | "gear" | "unknown";

/** 判斷依據代碼（與資料庫函式回傳值一致） */
export const AIS_REASONS = [
  "battery", "voltage", "word", "serial",
  "typed", "odd_id", "named",
  "no_name", "garbled", "weak", "distress", "buoy", "test",
] as const;
export type AisReason = (typeof AIS_REASONS)[number];

export interface AisSignalRow {
  mmsi: string;
  ship_name: string | null;
  ship_type: string | null;
  reason: AisReason;
  trail: string;
}

export interface AisSignal {
  mmsi: string;
  name: string;
  reason: AisReason;
  path: TrailPoint[];
}

/** 只有「船號＋序號」、沒有直接寫出電量或網具 → 推定，畫淡一點 */
export const isInferredGear = (reason: AisReason) => reason === "serial";

export const AIS_GEAR_COLOR = { dark: "#f472b6", light: "#be185d" } as const;
export const AIS_UNKNOWN_COLOR = { dark: "#cbd5e1", light: "#475569" } as const;

export interface GearName {
  /** 名稱自稱的船號，例 MINPUYU16888；只有數字的也照留 */
  parent: string | null;
  /** 第幾個標 */
  serial: string | null;
  /** 電量百分比 0–100 */
  battery: number | null;
  /** 電壓（V） */
  voltage: number | null;
}

/** 拆解漁網標名稱：MINPUYU16888-40-62% → 船號 MINPUYU16888、第 40 個、62%。拆不出來的欄位回 null，不猜。 */
export function parseGearName(raw: string): GearName {
  let s = raw.trim().toUpperCase();
  let battery: number | null = null;
  let voltage: number | null = null;
  // 名稱欄只有 20 字，序號與電量常黏在一起（MINLIANYU61508-2799% ＝ 第 27 個、99%），所以電量只取最後兩碼（或 100）
  const pct = /(100|\d{1,2}) *%[\])]*$/.exec(s);
  const volt = /(?:[ _]|^)(\d{1,2})(?:\.(\d{1,2})?)?(?:V(\d)?)?$/.exec(s);
  if (pct) {
    battery = Number(pct[1]);
    s = s.slice(0, pct.index);
  } else if (volt && /V\d?$|_\d{1,2}\.\d?$/.test(s)) {
    voltage = Number(`${volt[1]}.${volt[2] ?? volt[3] ?? 0}`);
    s = s.slice(0, volt.index);
  }
  s = s.replace(/[\s\-_=[(]+$/, "");
  const m = /^(.*?\d{3,})(?:\s*[-+*]+\s*|\s+)([A-Z]?-?\d{1,3}|[A-Z])$/.exec(s);
  const parent = (m ? m[1]! : s).replace(/[\s\-]+$/, "");
  return { parent: /\d{3,}/.test(parent) ? parent : null, serial: m ? m[2]! : null, battery, voltage };
}

export function rowsToSignals(rows: readonly AisSignalRow[]): AisSignal[] {
  return rows.map((r) => ({
    mmsi: r.mmsi, name: r.ship_name ?? "", reason: r.reason, path: filterGpsAnomalies(parseShipTrail(r.trail)),
  }));
}

/** 與船舶圖層同一口徑（PELYR_HOLD_SEC）：今天的資料，最後一筆之後最多停 60 分鐘 */
export const AIS_HOLD_SEC = 60 * 60;

/**
 * 某一刻的位置（兩筆之間直線內插）；不在首末筆之間＝當時沒有收到，回 null。
 * holdSec > 0 只給「今天」用：時間軸在最後一筆之後 holdSec 內，停在最後位置不外推（observedAt 回最後一筆的真實時間）；
 * 超過就回 null。歷史回放不傳 holdSec。
 */
export function positionAt(path: readonly TrailPoint[], t: number, holdSec = 0): [number, number] | null {
  return positionWithTime(path, t, holdSec)?.pos ?? null;
}

export function positionWithTime(
  path: readonly TrailPoint[], t: number, holdSec = 0,
): { pos: [number, number]; observedAt: number | null } | null {
  let hi = path.length - 1;
  if (hi < 0 || t < path[0]![3]) return null;
  const last = path[hi]!;
  if (t > last[3]) {
    return holdSec > 0 && t - last[3] <= holdSec ? { pos: [last[1], last[0]], observedAt: last[3] } : null;
  }
  let lo = 0;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (path[mid]![3] <= t) lo = mid; else hi = mid;
  }
  const a = path[lo]!, b = path[hi]!;
  const f = b[3] > a[3] ? (t - a[3]) / (b[3] - a[3]) : 0;
  return { pos: [a[1] + (b[1] - a[1]) * f, a[0] + (b[0] - a[0]) * f], observedAt: null };
}

export function signalsAt(signals: readonly AisSignal[], kind: AisSignalKind, t: number, holdSec = 0): GeoJSON.FeatureCollection<GeoJSON.Point> {
  const features: GeoJSON.Feature<GeoJSON.Point>[] = [];
  for (const s of signals) {
    const p = positionWithTime(s.path, t, holdSec);
    if (!p) continue;
    features.push({
      type: "Feature",
      geometry: { type: "Point", coordinates: p.pos },
      properties: { kind, mmsi: s.mmsi, name: s.name, reason: s.reason, inferred: isInferredGear(s.reason) ? 1 : 0, timestamp: Math.round(p.observedAt ?? t) },
    });
  }
  return { type: "FeatureCollection", features };
}
