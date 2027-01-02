// 衛星 TLE 載入 — 走 Supabase `satellite_classified` view（gis-platform 每 2h 從 Space-Track 同步）
//
// 不走 CelesTrak active.txt 是因為瀏覽器直接 fetch 會被 CelesTrak 用 403 擋（CORS / User-Agent）
// localStorage cache 6h 避免重 fetch。

import { withLoading } from "../lib/loadingRegistry";
import {
  classifyByCountryName,
  type SatelliteCategory,
  type SatelliteRecord,
} from "./satelliteTypes";
import { isCorrectedOut } from "./satelliteCatalogCorrections";
import { isTleActive, parseTleEpoch } from "./satelliteSGP4";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

const CACHE_KEY = "satellite-layer-tle-v6-catalog-checked";
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

interface CacheBlob {
  /** 寫入快取的時間（瀏覽器時間，只用於快取 TTL，不代表資料新鮮度） */
  cachedAt: number;
  /** 資料時間：這批 TLE 中最新的 epoch（epoch ms）；沒有有效 epoch 時為 null */
  fetchedAt: number | null;
  records: SatelliteRecord[];
}

interface SupabaseRow {
  norad_id: number;
  name: string;
  category: string;
  country_operator: string | null;
  tle_line1: string;
  tle_line2: string;
}

function readCache(): CacheBlob | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const blob = JSON.parse(raw) as CacheBlob;
    if (typeof blob.cachedAt !== "number" || Date.now() - blob.cachedAt > CACHE_TTL_MS) return null;
    return blob;
  } catch {
    return null;
  }
}

function writeCache(records: SatelliteRecord[], fetchedAt: number | null): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ cachedAt: Date.now(), fetchedAt, records } satisfies CacheBlob));
  } catch { /* ignore */ }
}

async function fetchRows<T>(path: string): Promise<T[]> {
  const url = `${SUPABASE_URL}/rest/v1/${path}`;
  const resp = await fetch(url, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
  });
  if (!resp.ok) throw new Error(`Supabase ${path.split("?")[0]} ${resp.status}`);
  return (await resp.json()) as T[];
}

const fetchView = (qs: string) =>
  fetchRows<SupabaseRow>(`satellite_classified?select=norad_id,name,category,country_operator,tle_line1,tle_line2&${qs}`);

/** 多久沒被收集器更新位置就當作已不在軌（收集器約每 2 小時一輪） */
const TRACKING_LOST_MS = 3 * 86400 * 1000;

/**
 * 已不在軌的編號。收集器每輪只更新「公開目錄沒有墜毀日的衛星本體」在 satellite_current 的位置，
 * 目錄一標墜毀，那顆的 collected_at 就停住。和同一批裡最新的時間比，不和瀏覽器時間比：
 * 整個收集器停擺時大家一起舊，不會被當成全部墜毀。查不到位置列的不判定，照常顯示。
 * 不能只看 TLE 多久沒更新：在軌的衛星也有停 2–3 週的（2027-01-02 有 7 顆停 11 天以上，同時已墜毀的只停 10 天）。
 */
export function lostTrackingIds(rows: readonly { norad_id: number; collected_at: string }[]): Set<number> {
  const times = rows.map((r) => [r.norad_id, Date.parse(r.collected_at)] as const).filter(([, t]) => Number.isFinite(t));
  const newest = times.reduce((m, [, t]) => Math.max(m, t), 0);
  return new Set(times.filter(([, t]) => newest - t > TRACKING_LOST_MS).map(([id]) => id));
}

const ID_CHUNK = 300;

/** 讀不到時回 null（不濾掉任何衛星，也不寫快取，下次再試） */
async function fetchLostTracking(ids: readonly number[]): Promise<Set<number> | null> {
  try {
    const chunks: number[][] = [];
    for (let i = 0; i < ids.length; i += ID_CHUNK) chunks.push(ids.slice(i, i + ID_CHUNK));
    const rows = await Promise.all(chunks.map((c) =>
      fetchRows<{ norad_id: number; collected_at: string }>(`satellite_current?select=norad_id,collected_at&norad_id=in.(${c.join(",")})`)));
    return lostTrackingIds(rows.flat());
  } catch (e) {
    console.warn("[satellite] 讀不到追蹤狀態，這次不濾已墜毀的衛星", e);
    return null;
  }
}

/** 把 Supabase row 轉成 SatelliteRecord，並決定 16 分群（CN 6 + TW 1 + 9 國）*/
function classify(row: SupabaseRow): SatelliteCategory | null {
  if (row.category === "debris") return null;
  return classifyByCountryName(row.country_operator, row.name);
}

async function fetchAll(): Promise<{ records: SatelliteRecord[]; complete: boolean }> {
  const [cnRows, twRows, twNameRows, intlRows, intlNameRows] = await Promise.all([
    // 中國 6 群
    fetchView("country_operator=eq.China&category=in.(military,earth_obs,navigation,geo_comms,science,tech_demo)"),
    // 台灣
    fetchView("country_operator=eq.Taiwan"),
    fetchView("or=(name.ilike.FORMOSAT*,name.eq.TRITON,name.ilike.YUSHAN*,name.ilike.IRIS-*)&category=neq.debris"),
    // 9 國軍事與地球觀測（UCS earth_obs/military，由 country_operator 區分）
    fetchView("country_operator=in.(USA,Japan,Russia,India,\"South Korea\",France,Germany,Italy,Israel)&category=in.(military,earth_obs)"),
    // 名稱保底（catalog country 缺失的）
    fetchView("or=(name.ilike.IGS-*,name.ilike.ALOS*,name.ilike.PERSONA*,name.ilike.CARTOSAT*,name.ilike.RISAT*,name.ilike.CSO*,name.ilike.PLEIADES*,name.ilike.SAR-LUPE*,name.ilike.SARAH*,name.ilike.TERRASAR*,name.ilike.OFEQ*,name.ilike.KOMPSAT*,name.ilike.COSMO-SKYMED*)&category=neq.debris"),
  ]);
  const seen = new Set<number>();
  const out: SatelliteRecord[] = [];
  for (const row of [...cnRows, ...twRows, ...twNameRows, ...intlRows, ...intlNameRows]) {
    if (seen.has(row.norad_id)) continue;
    seen.add(row.norad_id);
    if (isCorrectedOut(row.norad_id)) continue;
    const cat = classify(row);
    if (!cat) continue;
    if (!row.tle_line1 || !row.tle_line2) continue;
    if (!isTleActive(row.tle_line1)) continue;
    out.push({
      noradId: row.norad_id,
      name: row.name,
      category: cat,
      tleLine1: row.tle_line1,
      tleLine2: row.tle_line2,
    });
  }
  const lost = await fetchLostTracking(out.map((r) => r.noradId));
  return { records: lost ? out.filter((r) => !lost.has(r.noradId)) : out, complete: lost !== null };
}

/**
 * 這批 TLE 的資料時間＝最新一筆 TLE epoch（epoch ms）；沒有任何有效 epoch 回 null。
 * 不用瀏覽器抓取時間：上游同步停擺時，每次重抓都會把舊資料蓋成「剛更新」。
 */
export function latestTleEpochMs(records: readonly SatelliteRecord[]): number | null {
  let max = 0;
  for (const r of records) {
    const t = parseTleEpoch(r.tleLine1);
    if (t > max) max = t;
  }
  return max > 0 ? max : null;
}

/** 載入結果：失敗與「0 顆」分開；fetchedAt = 這批 TLE 的資料時間（最新 TLE epoch，epoch ms；無資料為 null） */
export type SatelliteLoadResult =
  | { ok: true; records: SatelliteRecord[]; fetchedAt: number | null }
  | { ok: false; message: string };

let lastFetchedAt: number | null = null;
let inFlight: Promise<SatelliteLoadResult> | null = null;

/** 最近一次成功載入的 TLE 資料時間（最新 TLE epoch，epoch ms）；尚未載入或無資料回 null */
export function getSatelliteTleFetchedAt(): number | null {
  return lastFetchedAt;
}

export function loadSatellitesResult(): Promise<SatelliteLoadResult> {
  const cached = readCache();
  if (cached) {
    lastFetchedAt = cached.fetchedAt;
    return Promise.resolve({ ok: true, records: cached.records, fetchedAt: cached.fetchedAt });
  }
  // 多個元件同時載入時共用同一次請求（失敗時也不會各自重打一輪）
  if (inFlight) return inFlight;
  const p: Promise<SatelliteLoadResult> = withLoading("satellite:tle", "衛星 TLE", fetchAll()).then(
    ({ records, complete }): SatelliteLoadResult => {
      const fetchedAt = latestTleEpochMs(records);
      if (complete) writeCache(records, fetchedAt);
      lastFetchedAt = fetchedAt;
      console.log(`[satellite] 載入 ${records.length} 顆衛星 (CN/TW)`);
      return { ok: true, records, fetchedAt };
    },
    (e): SatelliteLoadResult => {
      console.error("[satellite] Supabase fetch error", e);
      return { ok: false, message: e instanceof Error ? e.message : String(e) };
    },
  );
  inFlight = p;
  void p.then(() => { inFlight = null; });
  return p;
}

/** 舊介面：失敗回 []（地圖圖層用，載入失敗時地圖本來就沒有點）；面板請用 loadSatellitesResult */
export async function loadSatellites(): Promise<SatelliteRecord[]> {
  const r = await loadSatellitesResult();
  return r.ok ? r.records : [];
}
