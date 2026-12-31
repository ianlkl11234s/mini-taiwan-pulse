import { cachedRpc } from "../lib/cachedRpc";
import { withLoading } from "../lib/loadingRegistry";
import { isMissingRpc } from "./liveIncidentsLoader";
import { rowsToSignals, type AisSignal, type AisSignalKind, type AisSignalRow } from "./aisSignals";

const LABEL: Record<AisSignalKind, string> = { ship: "船舶軌跡", gear: "漁網標", unknown: "身分未明訊號" };

/** 某一天某一類的原始列；資料庫還沒有這支函式時回 null（部署順序保護） */
export async function fetchAisSignalRows(date: string, kind: AisSignalKind): Promise<AisSignalRow[] | null> {
  const { data, error } = await withLoading(
    `ais:${kind}:${date}`, `${LABEL[kind]} ${date}`,
    cachedRpc("get_ais_signals_day", { target_date: date, p_kind: kind }),
  );
  if (error) {
    if (isMissingRpc(error)) return null;
    throw new Error(`Supabase get_ais_signals_day(${kind}): ${error.message}`);
  }
  return (data as AisSignalRow[] | null) ?? [];
}

const cache = new Map<string, AisSignal[]>();
const CACHE_MAX = 4;

/** 過完的日子才留快取；今天會一直長資料，每次重抓 */
export async function fetchAisSignals(date: string, kind: AisSignalKind, isToday: boolean): Promise<AisSignal[]> {
  const key = `${kind}|${date}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const signals = rowsToSignals((await fetchAisSignalRows(date, kind)) ?? []);
  if (!isToday && signals.length > 0) {
    cache.set(key, signals);
    if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value!);
  }
  return signals;
}
