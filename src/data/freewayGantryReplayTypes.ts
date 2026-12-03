/**
 * 國道車速回放（FWY-1）：型別、常數、配色的單一出處（地圖 paint、圖例、popup 三邊共用）。
 *
 * 前端契約正本：taipei-gis-analytics `pipelines/transportation/freeway_gantry_replay/frontend-contract.md`
 * （schema `pulse-freeway-gantry-index-v1`／`pulse-freeway-gantry-day-v1`）。
 * 資料：交通部高速公路局「交通資料庫」TDCS M05A（門架間車速＋車數）、M03A（門架通過量），每日一包；
 * 線形：OpenStreetMap（© OpenStreetMap contributors）。
 */

export const FREEWAY_GANTRY_REPLAY_KEY = "freewayGantryReplay" as const;

/** R2 公開網址（每日一包＋index.json 指標）。開發時 `VITE_FREEWAY_GANTRY_BASE` 覆寫（只在 DEV 生效）。 */
export const DEFAULT_FREEWAY_GANTRY_ROOT = "https://data.itsmigu.com/freeway-gantry/v1/";

export const FREEWAY_GANTRY_INDEX_SCHEMA = "pulse-freeway-gantry-index-v1";
export const FREEWAY_GANTRY_DAY_SCHEMA = "pulse-freeway-gantry-day-v1";

/** 圖層色（側欄色點） */
export const FREEWAY_GANTRY_COLOR = "#f97316";

/** 顯示方式：車速（線依車速上色）／車流量（門架圓點大小＝5 分鐘通過量，線照舊依車速上色） */
export const FREEWAY_GANTRY_MODES = ["speed", "volume"] as const;
export type FreewayGantryMode = (typeof FREEWAY_GANTRY_MODES)[number];
export const FREEWAY_GANTRY_MODE_LABELS: Record<FreewayGantryMode, string> = { speed: "車速", volume: "車速＋門架車流量" };

/** 車種代碼（對應 day meta `vehicles[].code`；陣列第二維順序以 meta 為準，不寫死位置） */
export const FREEWAY_GANTRY_VEHICLES = ["all", "31", "32", "41", "42", "5"] as const;
export type FreewayGantryVehicle = (typeof FREEWAY_GANTRY_VEHICLES)[number];
export const FREEWAY_GANTRY_VEHICLE_LABELS: Record<FreewayGantryVehicle, string> = {
  all: "全部車種", "31": "小客車", "32": "小貨車", "41": "大客車", "42": "大貨車", "5": "聯結車",
};

/**
 * 車速分級（km/h，下限含）：沿用「國道壅塞」的綠→紅色系，深色底圖看得見。
 * 色票順序＝由慢到快；`FREEWAY_GANTRY_SPEED_BREAKS[i]` 是第 i+1 級的下限。
 */
export const FREEWAY_GANTRY_SPEED_BREAKS = [20, 40, 60, 80] as const;
export const FREEWAY_GANTRY_SPEED_COLORS = ["#b91c1c", "#ef4444", "#f97316", "#eab308", "#22c55e"] as const;
/** 沒有車速（沒車通過或該時段沒資料）：灰，不畫成 0 km/h */
export const FREEWAY_GANTRY_NODATA_COLOR = "#6b7280";
/** 門架車流量圓點 */
export const FREEWAY_GANTRY_VOLUME_COLOR = "#38bdf8";
/** 「塞車」門檻：低於此車速的段另畫一層加寬強調，全國視角才讀得出來 */
export const FREEWAY_GANTRY_JAM_KMH = 60;
/** 車數低於此值的格車速可信度低（契約 §4），線改半透明 */
export const FREEWAY_GANTRY_LOW_VOLUME = 3;

export const SPEED_MISSING = 255;
export const VOLUME_MISSING = 65535;
export const SLOT_SECONDS = 300;
export const SLOTS_PER_DAY = 288;

/** 線形預設只畫同國道、平面↔高架、匝道；`cross`（經系統交流道換國道）和主線重疊，另由開關顯示 */
export const FREEWAY_GANTRY_DEFAULT_KINDS = ["same", "elevated", "ramp"] as const;

export function speedColor(speed: number | null): string {
  if (speed == null || speed < 0) return FREEWAY_GANTRY_NODATA_COLOR;
  let i = 0;
  while (i < FREEWAY_GANTRY_SPEED_BREAKS.length && speed >= FREEWAY_GANTRY_SPEED_BREAKS[i]!) i++;
  return FREEWAY_GANTRY_SPEED_COLORS[i]!;
}

/**
 * 依線形長度與車速推算「約幾分鐘開完」。車速缺值回 null（不可當 0）。
 * 這是推算值：門架間中位數車速 × 線形長度，和官方的中位數旅行時間（M04A）不同。
 */
export function estimatedMinutes(lengthM: number | null, speedKmh: number | null): number | null {
  if (lengthM == null || !Number.isFinite(lengthM) || lengthM <= 0) return null;
  if (speedKmh == null || !Number.isFinite(speedKmh) || speedKmh <= 0) return null;
  return (lengthM / 1000 / speedKmh) * 60;
}

// ── 資料檔 schema ─────────────────────────────────────────────

export interface FreewayGantryIndexDay {
  date: string;
  provisional: boolean;
  edition?: string;
  meta: string;
  bin: string;
  slots_missing?: number;
  /**
   * 每日數值（時間條長條高度，STANDARD.md §5）：全部車種車速 < 40 km/h 的時段 × 門架對線形長度 × 5/60 加總，
   * 單位公里·小時。由上游 pipeline 產生，前端不自己算；舊 index 沒有這欄＝長條畫斜線「尚無每日數值」。
   */
  congested_km_h?: number | null;
  /** 對照用：全部車種車速 < 40 km/h 的「門架對×5 分鐘」格數 */
  congested_pair_slots?: number | null;
}

export interface FreewayGantryIndex {
  schema: string;
  attribution: string;
  days: FreewayGantryIndexDay[];
  missing_dates?: string[];
  final_through?: string;
  first_date?: string;
  last_date?: string;
  network: { pairs: { path: string }; gantries: { path: string }; unmatched_pairs?: string[] };
}

export interface FreewayGantryArraySpec {
  dtype: "uint8" | "uint16";
  offset: number;
  length: number;
  shape: [number, number, number];
  missing: number;
}

export interface FreewayGantryDayMeta {
  schema: string;
  date: string;
  slots: number;
  slot_minutes: number;
  provisional: boolean;
  edition?: string;
  vehicles: { code: string; label?: string }[];
  pairs: string[];
  gantries: string[];
  bin: { path: string; bytes_raw: number };
  arrays: { m05a_speed: FreewayGantryArraySpec; m05a_volume: FreewayGantryArraySpec; m03a_volume: FreewayGantryArraySpec };
}

/** 解碼後的一天 */
export interface FreewayGantryDay {
  date: string;
  provisional: boolean;
  slots: number;
  vehicles: string[];
  pairs: string[];
  gantries: string[];
  pairIndex: Map<string, number>;
  gantryIndex: Map<string, number>;
  speed: Uint8Array;
  pairVolume: Uint16Array;
  gantryVolume: Uint16Array;
  /** 最後一個有車速資料的時段（今天的包只到抓取當下）；全天沒有為 -1 */
  lastSlotWithData: number;
  /** 各時段有沒有資料（任一門架對任一車種的車量不是 65535）；1＝有。時間條畫缺時段斜線用 */
  slotHasData: Uint8Array;
}

/** 塞車門檻（km/h，不含）：和 index `days[].congested_km_h` 同口徑（analytics frontend-contract.md） */
export const FREEWAY_GANTRY_CONGESTED_KMH = 40;

/** 門架對的線形資訊（路網檔 properties：pair、kind、length_m） */
export interface FreewayGantryPairInfo { kind: string; lengthM: number | null }

export function freewayGantryPairInfo(pairs: GeoJSON.FeatureCollection): Map<string, FreewayGantryPairInfo> {
  const out = new Map<string, FreewayGantryPairInfo>();
  for (const f of pairs.features) {
    const p = f.properties ?? {};
    if (p.pair == null) continue;
    const len = Number(p.length_m);
    out.set(String(p.pair), { kind: String(p.kind ?? ""), lengthM: p.length_m != null && Number.isFinite(len) && len > 0 ? len : null });
  }
  return out;
}

/**
 * 當天每 5 分鐘的全國塞車長度（公里）：Σ「全部車種」車速 < 40 km/h 的門架對線形長度，排除 `kind=cross`
 * （轉接線形和主線重疊）。和每日 `congested_km_h` 同口徑：每日值 ＝ Σ 本序列 × 5/60。
 * 車速 255（沒資料）不算塞車；找不到線形長度的門架對不算；整個時段沒資料（slotHasData=0）回 NaN（不可畫成 0）。
 * 這是唯一允許前端算的塞車量：日檔已在記憶體，只為展開成當天畫曲線（STANDARD.md §5）。
 */
export function freewayGantryCongestedKmBySlot(
  day: Pick<FreewayGantryDay, "slots" | "vehicles" | "pairs" | "speed" | "slotHasData">,
  pairInfo: ReadonlyMap<string, FreewayGantryPairInfo>,
): Float64Array {
  const T = day.slots;
  const out = new Float64Array(T).fill(Number.NaN);
  const v = day.vehicles.indexOf("all");
  if (v < 0) return out;
  for (let t = 0; t < T; t++) if (day.slotHasData[t]) out[t] = 0;
  const V = day.vehicles.length;
  for (let p = 0; p < day.pairs.length; p++) {
    const info = pairInfo.get(day.pairs[p]!);
    if (!info || info.kind === "cross" || info.lengthM == null) continue;
    const km = info.lengthM / 1000;
    const base = (p * V + v) * T;
    for (let t = 0; t < T; t++) {
      const s = day.speed[base + t]!;
      if (s !== SPEED_MISSING && s < FREEWAY_GANTRY_CONGESTED_KMH && !Number.isNaN(out[t]!)) out[t]! += km;
    }
  }
  return out;
}

/** 讀某一格：缺值回 null（255／65535 不當 0） */
export function readSpeed(day: FreewayGantryDay, p: number, v: number, slot: number): number | null {
  const x = day.speed[(p * day.vehicles.length + v) * day.slots + slot];
  return x === undefined || x === SPEED_MISSING ? null : x;
}
export function readPairVolume(day: FreewayGantryDay, p: number, v: number, slot: number): number | null {
  const x = day.pairVolume[(p * day.vehicles.length + v) * day.slots + slot];
  return x === undefined || x === VOLUME_MISSING ? null : x;
}
export function readGantryVolume(day: FreewayGantryDay, g: number, v: number, slot: number): number | null {
  const x = day.gantryVolume[(g * day.vehicles.length + v) * day.slots + slot];
  return x === undefined || x === VOLUME_MISSING ? null : x;
}

/**
 * 時間條用：涵蓋範圍內每一天的狀態。
 * `data`＝有檔；`provisional`＝有檔、初步數字；`missing`＝範圍內沒有檔（來源缺檔或列在 missing_dates）。
 */
export type FreewayGantryDateState = "data" | "provisional" | "missing";

export function freewayGantryDateStates(index: Pick<FreewayGantryIndex, "days" | "missing_dates">): { date: string; state: FreewayGantryDateState }[] {
  const byDate = new Map(index.days.map((d) => [d.date, d] as const));
  const all = [...index.days.map((d) => d.date), ...(index.missing_dates ?? [])].filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
  if (all.length === 0) return [];
  const out: { date: string; state: FreewayGantryDateState }[] = [];
  const end = Date.parse(`${all[all.length - 1]}T00:00:00Z`);
  for (let ms = Date.parse(`${all[0]}T00:00:00Z`); ms <= end; ms += 86_400_000) {
    const date = new Date(ms).toISOString().slice(0, 10);
    const d = byDate.get(date);
    out.push({ date, state: !d ? "missing" : d.provisional ? "provisional" : "data" });
  }
  return out;
}
