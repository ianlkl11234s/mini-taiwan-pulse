// 日本雪場「現在雪況」：執行期抓 data.itsmigu.com/ski-snow/jp/v1/latest.json（jp_ski_snow_v1，collector 每日一份），
// 以 osm_id 接到雪場圖磚的 feature。檔案可能還不存在（collector 未部署）或季外：一律解析成「不可用」狀態，圖層照常顯示、雪況區塊顯示灰色說明，不丟例外。
// 本檔不含 React（hook 在 jpSkiSnowPanel.tsx）；顏色與判斷都是純函式，方便測試。
import { withLoading } from "../../lib/loadingRegistry";

export const JP_SKI_SNOW_URL = "https://data.itsmigu.com/ski-snow/jp/v1/latest.json";

/** 只在 DEV 讓 `VITE_JP_SKI_SNOW_URL` 覆蓋（本機預覽用 dry-run 檔）；正式建置一律用正式網址。 */
export function jpSkiSnowUrl(): string {
  const override = import.meta.env.DEV ? import.meta.env.VITE_JP_SKI_SNOW_URL?.trim() : "";
  return override || JP_SKI_SNOW_URL;
}

export interface JpSkiSnowResort { lv: number | null; st: string | null; d_km: number | null; dz_m: number | null }
export interface JpSkiSnowStation {
  name: string; pref?: string | null; lat?: number | null; lng?: number | null; alt_m?: number | null;
  cm: number | null; cm_q?: number | null; norm_cm: number | null; ratio_pct?: number | null;
}
export interface JpSkiSnowFile {
  schema: string;
  status: string;
  generated_at?: string;
  grid_valid_time_jst?: string | null;
  station_obs_time_jst?: string | null;
  level_labels?: Record<string, string>;
  resorts: Record<string, Partial<JpSkiSnowResort>>;
  stations?: Record<string, Partial<JpSkiSnowStation>>;
}
export type JpSkiSnowState =
  | { kind: "idle" }
  | { kind: "loading" }
  /** 檔案不存在、連不上或格式不符 */
  | { kind: "unavailable" }
  | { kind: "ok"; data: JpSkiSnowFile };

const numOrNull = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** 驗證並收斂成可用狀態；格式不符＝不可用。缺值一律 null，不補 0。 */
export function parseJpSkiSnow(raw: unknown): JpSkiSnowState {
  if (!raw || typeof raw !== "object") return { kind: "unavailable" };
  const f = raw as JpSkiSnowFile;
  if (f.schema !== "jp_ski_snow_v1" || (f.status !== "ok" && f.status !== "off_season") || !f.resorts || typeof f.resorts !== "object") return { kind: "unavailable" };
  return { kind: "ok", data: f };
}

/** 網格級距 0–7；255、缺值或超出範圍＝null。 */
export function snowLevel(r: Partial<JpSkiSnowResort> | undefined): number | null {
  const lv = numOrNull(r?.lv);
  return lv != null && Number.isInteger(lv) && lv >= 0 && lv <= 7 ? lv : null;
}

// 色階：0 無積雪（深藍灰實心）→ 1–7 由淺藍、紫、洋紅到黃（與 1 km 平年值網格同一套，夏季雪況一眼對照）；無資料另用灰色空心環。
export const SNOW_LEVEL_COLORS = ["#4b5b73", "#dbeafe", "#93c5fd", "#3b82f6", "#7c3aed", "#c026d3", "#fb7185", "#fde047"] as const;
export const SNOW_NO_DATA_COLOR = "#9ca3af";
export const SNOW_LEVEL_DEFAULT_LABELS = ["無", "<5 cm", "5–20 cm", "20–50 cm", "50–100 cm", "100–150 cm", "150–200 cm", "≥200 cm"] as const;
export const snowLevelLabel = (data: JpSkiSnowFile | null, lv: number): string => data?.level_labels?.[String(lv)] ?? SNOW_LEVEL_DEFAULT_LABELS[lv]!;

type Expr = unknown[];
export interface SnowColorOverride { color: Expr | string; /** 沒有雪況（未接上、缺值、季外）的 feature 為真 */ missing: Expr | boolean }

/** 依 osm_id 分級上色的 match 表達式；不可用／季外時全部走無資料。 */
export function skiSnowOverride(state: JpSkiSnowState): SnowColorOverride {
  if (state.kind !== "ok") return { color: SNOW_NO_DATA_COLOR, missing: true };
  const groups = SNOW_LEVEL_COLORS.map(() => [] as string[]);
  const withData: string[] = [];
  for (const [id, r] of Object.entries(state.data.resorts)) {
    const lv = snowLevel(r);
    if (lv == null) continue;
    groups[lv]!.push(id);
    withData.push(id);
  }
  if (withData.length === 0) return { color: SNOW_NO_DATA_COLOR, missing: true };
  const color: Expr = ["match", ["get", "osm_id"]];
  groups.forEach((ids, lv) => { if (ids.length) color.push(ids, SNOW_LEVEL_COLORS[lv]!); });
  color.push(SNOW_NO_DATA_COLOR);
  return { color, missing: ["match", ["get", "osm_id"], withData, false, true] };
}

/** 平年比標籤：平年值 ≥10 cm 才給（D9）；<70% 偏少、70–130% 接近、>130% 偏多。 */
export type SnowRatioKind = "low" | "normal" | "high" | "early" | "none";
export function snowRatio(cm: number | null, norm: number | null, ratioPct?: number | null): { kind: SnowRatioKind; pct: number | null } {
  if (norm == null) return { kind: "none", pct: null };
  if (norm < 10) return { kind: "early", pct: null };
  if (cm == null) return { kind: "none", pct: null };
  const pct = numOrNull(ratioPct) ?? Math.round((cm / norm) * 100);
  return { kind: pct < 70 ? "low" : pct <= 130 ? "normal" : "high", pct };
}

// ───── 狀態庫（module 層，所有 popup／圖例共用同一份） ─────
let state: JpSkiSnowState = { kind: "idle" };
let startedAt = 0;
const listeners = new Set<() => void>();
const RETRY_MS = 30 * 60_000;
const setState = (next: JpSkiSnowState) => { state = next; listeners.forEach((l) => l()); };
export const getJpSkiSnowState = (): JpSkiSnowState => state;
export const subscribeJpSkiSnow = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
/** 測試用 */
export function resetJpSkiSnow(next: JpSkiSnowState = { kind: "idle" }) { state = next; startedAt = 0; listeners.forEach((l) => l()); }

/** 開圖層時呼叫：每個頁面生命週期抓一次（不可用時 30 分鐘後才重試）。404／斷線都解析成「不可用」，不丟例外、不重複閃載入。 */
export function ensureJpSkiSnow(now = Date.now()): void {
  if (state.kind === "loading" || state.kind === "ok") return;
  if (state.kind === "unavailable" && now - startedAt < RETRY_MS) return;
  startedAt = now;
  setState({ kind: "loading" });
  void withLoading("jp-ski-snow", "雪場現在雪況 スキー場の積雪",
    fetch(jpSkiSnowUrl())
      .then((res) => (res.ok ? res.json() : null))
      .then(parseJpSkiSnow)
      .catch((): JpSkiSnowState => ({ kind: "unavailable" })),
  ).then(setState);
}
