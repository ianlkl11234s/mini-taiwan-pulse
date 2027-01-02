import { supabase } from "../lib/supabase";
import { withLoading } from "../lib/loadingRegistry";
import { base64ToObjectUrl } from "./cwaImageryLoader";
import { IMAGERY_CDN_BASE, loadImageryManifestFrames } from "./imageryManifestLoader";

/**
 * 水利署 IoT 累積雨量柵格 PNG
 *
 * 後端：gis-platform migration 150
 *   public.get_latest_precipitation_raster(p_cumulative_hours SMALLINT)
 *
 * cumulative_hours = 1 / 3 / 6 / 24（API 對應不同 raster）
 *
 * 視覺化：mapbox image source + raster layer（沿用 cwaImageryLayer helper）
 */

export interface PrecipRasterFrame {
  cumulativeHours: number;
  observedAtIso: string;
  observedAtMs: number; // epoch ms，timeline 比對用
  url: string;          // object URL（記得 revokeObjectURL）
  ulLat: number;
  ulLng: number;
  brLat: number;
  brLng: number;
  isEmpty: boolean;
}

interface RawRow {
  cumulative_hours: number;
  observed_at: string;
  image_b64: string;   // base64-encoded PNG（RPC 已 encode(image_bytes,'base64')）
  mime_type: string;
  ul_lat: number;
  ul_lng: number;
  br_lat: number;
  br_lng: number;
  is_empty: boolean;
}

function rowToFrame(r: RawRow): PrecipRasterFrame {
  return {
    cumulativeHours: r.cumulative_hours,
    observedAtIso: r.observed_at,
    observedAtMs: new Date(r.observed_at).getTime(),
    url: base64ToObjectUrl(r.image_b64, r.mime_type),
    ulLat: r.ul_lat,
    ulLng: r.ul_lng,
    brLat: r.br_lat,
    brLng: r.br_lng,
    isEmpty: r.is_empty,
  };
}

export async function fetchLatestPrecipRaster(
  cumulativeHours: 1 | 3 | 6 | 24,
): Promise<PrecipRasterFrame | null> {
  const { data, error } = await withLoading(
    `precip-raster-${cumulativeHours}h`,
    `累積雨量柵格 ${cumulativeHours}h`,
    supabase.rpc("get_latest_precipitation_raster", {
      p_cumulative_hours: cumulativeHours,
    }),
  );
  if (error) throw new Error(`get_latest_precipitation_raster(${cumulativeHours}): ${error.message}`);
  const rows = (data ?? []) as RawRow[];
  if (rows.length === 0) return null;
  return rowToFrame(rows[0]!);
}

/**
 * 時間窗內全部 frames（migration 160 的 get_precipitation_raster_frames）。
 * 依 observedAtMs 升序，timeline 歷史播放用。
 * 先讀 R2 每日 manifest（url 為 CDN http URL，revoke 無害；空圖不在 manifest）；一份都沒有才退回 RPC。
 */
export async function fetchPrecipRasterFrames(
  cumulativeHours: 1 | 3 | 6 | 24,
  sinceIso: string,
  untilIso: string,
): Promise<PrecipRasterFrame[]> {
  const fromR2 = await loadImageryManifestFrames({
    source: "precip",
    products: [`ch${cumulativeHours}`],
    sinceIso,
    untilIso,
    loadingKey: `precip-raster-frames-${cumulativeHours}h`,
    loadingLabel: `累積雨量柵格 ${cumulativeHours}h`,
  });
  if (fromR2) {
    return fromR2.map((f) => ({
      cumulativeHours,
      observedAtIso: f.observedAtIso,
      observedAtMs: f.observedAtMs,
      url: f.url,
      ulLat: f.latMax,
      ulLng: f.lonMin,
      brLat: f.latMin,
      brLng: f.lonMax,
      isEmpty: false,
    }));
  }

  const { data, error } = await withLoading(
    `precip-raster-frames-${cumulativeHours}h`,
    `累積雨量柵格 ${cumulativeHours}h`,
    supabase.rpc("get_precipitation_raster_frames", {
      p_cumulative_hours: cumulativeHours,
      p_since: sinceIso,
      p_until: untilIso,
    }),
  );
  if (error) throw new Error(`get_precipitation_raster_frames(${cumulativeHours}): ${error.message}`);
  const rows = (data ?? []) as RawRow[];
  return rows.map(rowToFrame).sort((a, b) => a.observedAtMs - b.observedAtMs);
}

/**
 * 公開清單上該時距最後一張影格的時間（ISO）。只給圖例說明停更用；
 * 讀不到或格式不符回 null，圖例退回原本的「沒有可顯示的影格」。
 */
export async function fetchPrecipLastFrameIso(cumulativeHours: 1 | 3 | 6 | 24): Promise<string | null> {
  try {
    const res = await fetch(`${IMAGERY_CDN_BASE}/imagery/precip/latest.json`, { cache: "no-cache" });
    if (!res.ok) return null;
    const json = (await res.json()) as { products?: Record<string, { observed_at?: string }> };
    const iso = json.products?.[`ch${cumulativeHours}`]?.observed_at;
    return iso && Number.isFinite(new Date(iso).getTime()) ? iso : null;
  } catch (err) {
    console.warn("[PrecipRaster] latest.json 讀取失敗:", err);
    return null;
  }
}
