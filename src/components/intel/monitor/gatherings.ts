import { IMAGERY_CDN_BASE } from "../../../data/imageryManifestLoader";
import { cachedOnce } from "../../../lib/loaderCache";
import { withLoading } from "../../../lib/loadingRegistry";
import { DAY, HOUR, unknownItem, type PlainItem } from "./livelihoodItems";
import { localDay } from "./monitorHistory";

/** 近期可能影響周邊交通的集會與活動（analytics public_gatherings 每日一檔）。只列現況，不判斷多寡。 */
export interface Gathering {
  name: string;
  category: string;
  start_date: string;
  end_date: string | null;
  county: string | null;
  town: string | null;
  lat: number | null;
  lon: number | null;
  status: string;
  sources: { name: string; url: string }[];
}
export interface Gatherings {
  generated_at: string;
  sources: Record<string, { ok: boolean }>;
  activities: Gathering[];
}

export const fetchGatherings = cachedOnce(
  () => withLoading("monitor:gatherings", "集會與活動", (async () => {
    const res = await fetch(`${IMAGERY_CDN_BASE}/live/tw/public_gatherings/latest.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const doc = (await res.json()) as Gatherings;
    if (!Array.isArray(doc.activities)) throw new Error("public_gatherings: no activities");
    return doc;
  })()),
  60 * 60000,
);

const NEXT = 5; // 逐筆附連結的場次數，其餘按日期合計
const short = (day: string) => day.slice(5).replace("-", "/");
const STOPPED: Record<string, string> = { cancelled: "（取消）", postponed: "（延期）" };

export function gatheringItem(d: Gatherings | null, now: number): PlainItem {
  const age = d ? now - Date.parse(d.generated_at) : NaN;
  if (!d || !(age <= 36 * HOUR)) return unknownItem("gatherings", "集會與活動", "集會與活動清單讀不到，無法判斷");
  const today = localDay(now), tomorrow = localDay(now + DAY);
  const list = d.activities.filter((a) => (a.end_date ?? a.start_date) >= today).sort((a, b) => a.start_date.localeCompare(b.start_date));
  const label = (a: Gathering) => a.name + (STOPPED[a.status] ?? "");
  const open = list.filter((a) => !STOPPED[a.status]);
  const starting = open.filter((a) => a.start_date === today);
  const running = list.filter((a) => a.start_date < today);
  const ongoing = running.filter((a) => !STOPPED[a.status]);
  const coming = list.filter((a) => a.start_date >= today);
  const next = open.find((a) => a.start_date > today);
  const when = (day: string) => (day === today ? "今天" : day === tomorrow ? "明天" : short(day));
  const rest = new Map<string, number>();
  for (const a of coming.slice(NEXT)) rest.set(a.start_date, (rest.get(a.start_date) ?? 0) + 1);
  // 新聞是遶境與集會的主要來源，缺了要講
  const missing = d.sources.news?.ok === false || d.sources.tourism?.ok === false;
  return {
    id: "gatherings", name: "集會與活動", state: "normal", tag: "近期", pin: true,
    title: starting.length
      ? `今天有${starting.slice(0, 2).map((a) => a.name).join("、")}${starting.length > 2 ? `等 ${starting.length} 場` : ""}`
      : next ? `下一場是${when(next.start_date)}的${next.name}`
      : ongoing.length ? `${ongoing[0]!.name}進行中，到 ${short(ongoing[0]!.end_date ?? ongoing[0]!.start_date)}；沒有查到接下來的新活動`
      : "未來兩週沒有查到會影響交通的活動",
    places: coming.filter((a) => a.lat != null || (a.county && a.town)).slice(0, NEXT).map((a) => ({
      label: `${a.name}（${short(a.start_date)}）`, county: a.county ?? "", town: a.town ?? "", lon: a.lon ?? undefined, lat: a.lat ?? undefined,
    })),
    rows: [
      ...coming.slice(0, NEXT).map((a) => ({
        label: when(a.start_date), text: `${label(a)}${a.county ? `，${a.county}${a.town ?? ""}` : ""}`, href: a.sources[0]?.url,
      })),
      ...(rest.size ? [{ label: "之後", text: [...rest].map(([day, n]) => `${short(day)} 還有 ${n} 場`).join("、") }] : []),
      ...(running.length ? [{ label: "進行中", text: running.map((a) => `${label(a)}（到 ${short(a.end_date ?? a.start_date)}）`).join("、") }] : []),
      { label: "怎麼看", text: `只列可能影響周邊交通的活動，沒列出不代表沒有；時間與管制以主辦單位和警方公告為準${missing ? "。這次有來源沒讀到，清單可能不完整" : ""}` },
      { label: "來源", text: "觀光署、文化部、警政署、臺北市警察局、新聞報導標題" },
    ],
  };
}
