/**
 * layerSourcePauses — 哪些即時圖層「現在沒有新資料」（gis-platform mig 596）。
 * 正常時回 0 列。只代表沒有新資料，看不出是上游或收集器的問題，文字不可斷言原因。
 * 函式未套用或失敗時回空陣列：只少一行提示，圖層照常。
 */
import { supabase } from "../lib/supabase";
import { withLoading } from "../lib/loadingRegistry";
import { cachedOnce } from "../lib/loaderCache";
import { isMissingRpc } from "./microSensorsLoader";

export interface SourcePause {
  layerKey: string;
  /** 縣市；null＝整個來源 */
  area: string | null;
  lastObservedMs: number;
}

export function parseSourcePauses(rows: unknown): SourcePause[] {
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((r: { layer_key?: unknown; area?: unknown; last_observed_at?: unknown } | null) => {
    const lastObservedMs = typeof r?.last_observed_at === "string" ? Date.parse(r.last_observed_at) : NaN;
    if (typeof r?.layer_key !== "string" || !Number.isFinite(lastObservedMs)) return [];
    return [{ layerKey: r.layer_key, area: typeof r.area === "string" ? r.area : null, lastObservedMs }];
  });
}

const fetchCached = cachedOnce(async () => {
  const { data, error } = await withLoading("layer-source-pauses", "資料更新狀態", Promise.resolve(supabase.rpc("get_layer_source_pauses")).then((res) =>
    res.error && isMissingRpc(res.error) ? { data: [], error: null } : res));
  if (error) throw new Error(`get_layer_source_pauses: ${error.message}`);
  return parseSourcePauses(data);
}, 5 * 60_000);

export function fetchSourcePauses(): Promise<SourcePause[]> {
  return fetchCached().catch((err) => {
    console.warn("[layerSourcePauses] failed", err);
    return [];
  });
}
