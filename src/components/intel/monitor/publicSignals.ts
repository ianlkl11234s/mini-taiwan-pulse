import { IMAGERY_CDN_BASE } from "../../../data/imageryManifestLoader";
import type { FlightCounts } from "./publicMonitorFeeds";
import { cachedOnce } from "../../../lib/loaderCache";
import { withLoading } from "../../../lib/loadingRegistry";
import { DAY, HOUR, MIN_DAYS, NO_HISTORY, fmt, isWeekend, median, unknownItem, type PlainItem } from "./livelihoodItems";

/**
 * 監看模式公開訊號：data-collectors 的 monitor_signals 每 10 分鐘寫一個 R2 檔，五段各自成敗。
 * 某段抓不到時檔案保留上次內容與 retrieved_at，所以一律先用 fresh() 檢查時間，過期就當沒讀到。
 */
type Section<T> = (T & { retrieved_at?: string; error?: string }) | undefined;
type StockLevel = "normal" | "low" | "urgent";
export interface PublicSignals {
  transit?: Section<{ systems: Record<string, { label: string; alerts: { title: string; text: string; start: string | null }[] | null }> }>;
  blood?: Section<{ source_at: string; centers: { name: string; stock: Record<string, StockLevel> }[] }>;
  outage?: Section<{
    days: { day: string; jobs: number; counties: Record<string, number>; top: { county: string | null; town: string; work: string; time: string; areas: number }[] }[];
    history: { day: string; jobs: number }[];
  }>;
  cable?: Section<{ faults: { name: string; since: string | null; what: string; backup: string; repair: string | null; repair_text: string }[] }>;
  fraud?: Section<{
    day: string; cases: number; loss_wan: number;
    methods: { name: string; cases: number; loss_wan: number }[];
    cities: { name: string; cases: number; loss_wan: number }[];
    history: { day: string; cases: number; loss_wan: number }[];
  }>;
  tsa?: Section<FlightCounts>;
  fuel?: Section<{ day: string; prices: Record<string, number>; history: ({ day: string } & Record<string, number | string>)[] }>;
  lng?: Section<{ month: string; kt: number; kt_last_year: number | null }>;
  talk?: Section<{ wiki: { day: string; top: { title: string; views: number }[] } | null; rumors: { text: string; asked: number }[] | null }>;
  gps?: Section<{ day: string; cells: number; bad: number; history: { day: string; cells: number; bad: number }[] }>;
}
export interface DrugShortage { newest: string; shortages: { day: string; drug: string }[]; retrieved_at: string }

export const fetchPublicSignals = cachedOnce(
  () => withLoading("monitor:signals", "通阻、血液、停電、海纜、詐騙", (async () => {
    const res = await fetch(`${IMAGERY_CDN_BASE}/live/tw/monitor_signals/latest.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const doc = (await res.json()) as { sections?: PublicSignals };
    if (!doc.sections) throw new Error("monitor_signals: no sections");
    return doc.sections;
  })()),
  5 * 60000,
);

/** 缺藥來源擋境外 IP，由台灣 VM 另寫一檔 */
export const fetchDrugShortage = cachedOnce(
  () => withLoading("monitor:drug", "缺藥公告", (async () => {
    const res = await fetch(`${IMAGERY_CDN_BASE}/live/tw/drug_shortage/latest.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as DrugShortage;
  })()),
  30 * 60000,
);

function fresh<T>(section: Section<T>, hours: number, now: number) {
  const at = Date.parse(section?.retrieved_at ?? "");
  return section && at <= now + 5 * 60000 && now - at <= hours * HOUR ? section : null;
}
const at8 = (day: string) => Date.parse(day + "T00:00:00+08:00");
const short = (day: string) => day.slice(5).replace("-", "/");
/** 只跟同類日子（平日或週末）比；不足四天回 null。 */
function usualOf<R extends { day: string }>(history: R[], day: string, value: (r: R) => number) {
  const past = history.filter((r) => r.day < day && isWeekend(at8(r.day)) === isWeekend(at8(day))).map(value);
  return past.length < MIN_DAYS ? null : median(past);
}

// ── 交通 ──
export function transitItem(s: PublicSignals | null, now: number): PlainItem {
  const systems = Object.values(fresh(s?.transit, 1, now)?.systems ?? {});
  const read = systems.filter((x) => x.alerts);
  if (!read.length) return unknownItem("transit", "營運公告", "營運公告讀不到，無法判斷");
  const lost = systems.filter((x) => !x.alerts).map((x) => x.label);
  const rows = lost.length ? [{ label: "沒讀到", text: lost.join("、") }] : [];
  const bad = read.flatMap((x) => x.alerts!.map((a) => ({ ...a, label: x.label })));
  const base = { id: "transit", name: "營運公告" };
  if (!bad.length)
    return { ...base, state: "normal", tag: "平常", title: `${read.map((x) => x.label).join("、")}都公告正常營運`, rows };
  const names = [...new Set(bad.map((b) => b.label))];
  return {
    ...base, state: "affected", tag: "有影響",
    title: bad.length === 1 ? `${bad[0]!.label}：${bad[0]!.title}` : `${names.join("、")}有營運公告`,
    brief: `${names.join("、")}營運有異常`,
    rows: [{ label: "為什麼", text: bad.slice(0, 3).map((b) => `${b.label}：${b.text || b.title}`).join("；") }, ...rows],
  };
}

/** 松山機場未來 3 小時；由收集器算好，超過半小時沒更新就當沒讀到。 */
export const songshanCounts = (s: PublicSignals | null, now: number): FlightCounts | null => fresh(s?.tsa, 0.5, now);

// ── 民生 ──
export function fuelItem(s: PublicSignals | null, now: number): PlainItem {
  const d = fresh(s?.fuel, 24, now);
  const p95 = d?.prices["95"];
  if (!d || p95 == null || now - at8(d.day) > 21 * DAY) return unknownItem("fuel", "油價", "中油牌價讀不到，無法判斷");
  const before = [...d.history].reverse().find((r) => r.day < d.day && typeof r["95"] === "number");
  const diff = before ? Math.round((p95 - Number(before["95"])) * 10) / 10 : null;
  const big = diff != null && Math.abs(diff) >= 1;
  const change = diff == null ? "" : diff === 0 ? "，跟上次一樣" : `，比上次${diff > 0 ? "漲" : "跌"} ${Math.abs(diff).toFixed(1)} 元`;
  return {
    id: "fuel", name: "油價",
    state: diff == null ? "unknown" : big ? "unusual" : "normal",
    tag: diff == null ? NO_HISTORY : big ? (diff > 0 ? "漲得多" : "跌得多") : "平常",
    title: `95 無鉛每公升 ${p95.toFixed(1)} 元${change}`,
    brief: big ? `油價${diff > 0 ? "漲" : "跌"} ${Math.abs(diff).toFixed(1)} 元` : undefined,
    rows: [
      { label: "其他油品", text: ["92", "98", "柴油"].filter((k) => d.prices[k] != null).map((k) => `${k} ${d.prices[k]!.toFixed(1)} 元`).join("、") },
      { label: "何時開始", text: `${short(d.day)} 起，台灣中油加油站牌價` },
    ],
  };
}

export function drugItem(d: DrugShortage | null, now: number): PlainItem {
  if (!d || !(now - Date.parse(d.retrieved_at) <= 24 * HOUR)) return unknownItem("drug", "缺藥", "缺藥公告讀不到，無法判斷");
  const recent = d.shortages.filter((x) => now - at8(x.day) <= 30 * DAY);
  return {
    id: "drug", name: "缺藥", state: "unknown", tag: NO_HISTORY,
    title: recent.length ? `近 30 天有 ${recent.length} 項藥品公告短缺` : "近 30 天首頁沒有新的短缺公告",
    rows: [
      ...(recent.length ? [{ label: "哪些藥", text: recent.slice(0, 3).map((x) => `${x.drug}（${short(x.day)}）`).join("；") }] : []),
      { label: "怎麼看", text: "食藥署徵求廠商供應的公告，多為醫院用藥，只含最近十來則，不是完整清單。用藥問題請問醫師或藥師" },
    ],
  };
}

/** 天然氣併進「用電」：只列進口量，不判斷夠不夠 */
export function withGas(item: PlainItem, s: PublicSignals | null, now: number): PlainItem {
  const d = fresh(s?.lng, 72, now);
  if (!d) return item;
  const wan = (kt: number) => Math.round(kt / 10) + " 萬公噸";
  const last = d.kt_last_year ? `，去年同月 ${wan(d.kt_last_year)}` : "";
  return { ...item, rows: [...item.rows, { label: "天然氣", text: `${Number(d.month.slice(5))} 月進口 ${wan(d.kt)}${last}。政府沒有公布即時存量天數` }] };
}

export function bloodItem(s: PublicSignals | null, now: number): PlainItem {
  const d = fresh(s?.blood, 12, now);
  if (!d || !(now - Date.parse(d.source_at) <= 3 * DAY)) return unknownItem("blood", "血液庫存", "血液庫存讀不到，無法判斷");
  const area = (n: string) => n.replace("捐血中心", "");
  const types = ["A", "B", "O", "AB"];
  const at = (level: StockLevel) => types.flatMap((t) => {
    const where = d.centers.filter((c) => c.stock[t] === level).map((c) => area(c.name));
    return where.length ? [{ t, where }] : [];
  });
  const urgent = at("urgent"), low = at("low");
  const everywhere = low.filter((x) => x.where.length === d.centers.length);
  const list = (g: typeof low) => g.map((x) => `${x.t} 型（${x.where.length === d.centers.length ? "全台" : x.where.join("、")}）`).join("、");
  const rows = [
    ...(urgent.length ? [{ label: "急缺", text: list(urgent) }] : []),
    ...(low.length ? [{ label: "偏低", text: list(low) }] : []),
    { label: "怎麼看", text: "急缺是庫存不到 4 天，偏低是 4 到 7 天，正常是 7 天以上。沒有公布精確天數" },
    { label: "來源", text: "台灣血液基金會", href: "https://www.blood.org.tw/" },
  ];
  const base = { id: "blood", name: "血液庫存", rows };
  const names = (g: typeof low) => g.map((x) => x.t).join("、") + " 型血";
  if (urgent.length) return { ...base, state: "unusual", tag: "急缺", title: `${names(urgent)}急缺`, brief: `${names(urgent)}急缺` };
  if (everywhere.length) return { ...base, state: "unusual", tag: "偏低", title: `全台 ${names(everywhere)}偏低，只剩 4 到 7 天`, brief: `${names(everywhere)}偏低` };
  return { ...base, state: "normal", tag: "平常", title: low.length ? `部分地區 ${names(low)}偏低` : "各血型庫存都在 7 天以上" };
}

export function plannedOutageItem(s: PublicSignals | null, now: number): PlainItem {
  const d = fresh(s?.outage, 36, now);
  const i = d ? d.days.findIndex((x) => at8(x.day) <= now && now < at8(x.day) + DAY) : -1;
  if (i < 0) return unknownItem("plannedOutage", "計畫停電", "台電計畫停電公告讀不到，無法判斷");
  const today = d!.days[i]!, next = d!.days[i + 1];
  const usual = usualOf(d!.history, today.day, (r) => r.jobs);
  const many = usual != null && today.jobs > usual * 1.5;
  const counties = Object.entries(today.counties).filter(([c]) => c !== "未列").slice(0, 3);
  return {
    id: "plannedOutage", name: "計畫停電",
    state: usual == null ? "unknown" : many ? "unusual" : "normal",
    tag: usual == null ? NO_HISTORY : many ? "比平常多" : "平常",
    title: `今天有 ${fmt(today.jobs)} 件施工停電` + (usual == null ? "" : `，平常約 ${fmt(usual)}`),
    brief: many ? "計畫停電比平常多" : undefined,
    rows: [
      ...(counties.length ? [{ label: "哪裡多", text: counties.map(([c, n]) => `${c} ${n} 件`).join("、") }] : []),
      ...(today.top.length ? [{ label: "範圍大的", text: today.top.slice(0, 3).map((j) => `${j.county ?? ""}${j.town} ${j.time}（${j.work}）`).join("；") }] : []),
      ...(next ? [{ label: "明天", text: `${fmt(next.jobs)} 件` }] : []),
      { label: "怎麼看", text: "台電事先排定的施工停電，不含突發停電，也沒有公布戶數" },
    ],
  };
}

/** 海纜併進「網路」：有障礙但連線正常，代表替代路線撐得住；新斷的或沒有替代路線才算不同。 */
export function withCables(item: PlainItem, s: PublicSignals | null, now: number): PlainItem {
  const d = fresh(s?.cable, 48, now);
  if (!d) return { ...item, rows: [...item.rows, { label: "海纜", text: "障礙公告讀不到" }] };
  if (!d.faults.length) return { ...item, rows: [...item.rows, { label: "海纜", text: "目前沒有障礙公告" }] };
  const names = [...new Set(d.faults.map((f) => f.name))];
  const cut = new Set(d.faults.filter((f) => f.what.includes("斷纜")).map((f) => f.name));
  const newest = d.faults.filter((f) => f.since && now - at8(f.since) <= 7 * DAY);
  const alone = d.faults.filter((f) => !f.backup || /^無/.test(f.backup));
  const watch = [...new Set([...newest, ...alone].map((f) => f.name))];
  const rows = [
    ...item.rows,
    { label: "海纜", text: `${names.length} 條待修${cut.size ? `，其中 ${cut.size} 條斷纜` : ""}：${names.slice(0, 4).join("、")}${names.length > 4 ? "等" : ""}` },
    ...(newest.length ? [{ label: "最近一週", text: newest.map((f) => `${f.name}（${short(f.since!)}）${f.what}`).slice(0, 2).join("；") }] : []),
    ...(alone.length ? [{ label: "沒有替代路線", text: [...new Set(alone.map((f) => f.name))].join("、") }] : []),
  ];
  if (!watch.length || item.state === "unusual") return { ...item, rows };
  const what = newest.length ? "一週內有新的海纜障礙" : "有海纜沒有替代路線";
  return { ...item, state: "unusual", tag: "要留意", title: item.state === "normal" ? `${what}，連線目前正常` : what, brief: what, rows };
}

// ── 國家安全 ──
export function gpsItem(s: PublicSignals | null, now: number): PlainItem {
  const d = fresh(s?.gps, 48, now);
  if (!d || now - at8(d.day) > 5 * DAY) return unknownItem("gps", "GPS 干擾", "GPS 干擾資料讀不到，無法判斷");
  const past = d.history.filter((r) => r.day < d.day).map((r) => r.bad);
  const usual = past.length < MIN_DAYS ? null : median(past);
  const many = usual != null && d.bad > Math.max(usual * 2, Math.max(...past));
  return {
    id: "gps", name: "GPS 干擾",
    state: usual == null ? "unknown" : many ? "unusual" : "normal",
    tag: usual == null ? NO_HISTORY : many ? "比平常多" : "平常",
    title: `${short(d.day)} 台灣周邊 ${d.cells} 格中有 ${d.bad} 格受干擾` + (usual == null ? "" : `，平常約 ${fmt(usual)} 格`),
    short: `GPS 干擾 ${d.bad} 格（${short(d.day)}）`,
    brief: many ? "GPS 干擾比平常多" : undefined,
    rows: [
      ...(many ? [{ label: "為什麼", text: "原因未公布" }] : []),
      { label: "怎麼看", text: "從民航機回報的定位品質推估，每格約 45 公里寬，只看得到有飛機經過的地方，不能判斷是誰造成的" },
      { label: "來源", text: "GPSJAM（gpsjam.org），晚一到兩天" },
    ],
  };
}

// ── 社會 ──
/** 只列、不判斷異常；放最前面。謠言只列已被查核為不實的。 */
export function talkItem(s: PublicSignals | null, now: number): PlainItem | null {
  const d = fresh(s?.talk, 12, now);
  const wiki = d?.wiki && now - at8(d.wiki.day) <= 5 * DAY ? d.wiki : null;
  if (!wiki && !d?.rumors?.length) return null; // 測試中的項目，讀不到就不列，不算進「無法判斷」
  return {
    id: "talk", name: "大家在關心什麼", state: "normal", tag: "測試中", pin: true,
    title: wiki ? `維基百科熱門：${wiki.top.slice(0, 3).map((t) => t.title).join("、")}` : "最近常被問的不實訊息",
    rows: [
      ...(wiki ? [{ label: "熱門條目", text: `${short(wiki.day)}：${wiki.top.slice(0, 6).map((t) => t.title).join("、")}` }] : []),
      ...(d?.rumors?.length ? [{ label: "不實訊息", text: d.rumors.slice(0, 3).map((r) => `「${r.text}」`).join("、") + "，以上都已被查核為不實" }] : []),
      { label: "來源", text: "維基百科台灣瀏覽排行（晚兩天）、Cofacts 真的假的（近 7 天，CC BY-SA 4.0）" },
    ],
  };
}
export function fraudItem(s: PublicSignals | null, now: number): PlainItem {
  const d = fresh(s?.fraud, 12, now);
  if (!d || now - at8(d.day) > 4 * DAY) return unknownItem("fraud", "詐騙", "詐騙受理件數讀不到，無法判斷");
  const usual = usualOf(d.history, d.day, (r) => r.cases);
  const many = usual != null && d.cases > usual * 1.3;
  const money = (wan: number) => (wan >= 10000 ? (wan / 10000).toFixed(1) + " 億元" : fmt(wan) + " 萬元");
  const costly = [...d.methods].sort((a, b) => b.loss_wan - a.loss_wan)[0];
  return {
    id: "fraud", name: "詐騙",
    state: usual == null ? "unknown" : many ? "unusual" : "normal",
    tag: usual == null ? NO_HISTORY : many ? "比平常多" : "平常",
    title: `${short(d.day)} 受理 ${fmt(d.cases)} 件${usual == null ? "" : `，平常約 ${fmt(usual)}`}，損失 ${money(d.loss_wan)}`,
    brief: many ? "詐騙案比平常多" : undefined,
    rows: [
      { label: "最多的手法", text: d.methods.slice(0, 3).map((m) => `${m.name} ${fmt(m.cases)} 件`).join("、") },
      ...(costly ? [{ label: "損失最多", text: `${costly.name} ${money(costly.loss_wan)}` }] : []),
      { label: "哪裡多", text: d.cities.slice(0, 3).map((c) => `${c.name} ${fmt(c.cases)} 件`).join("、") },
      { label: "怎麼看", text: "警政署 165 的受理件數，是報案那天，不是被騙那天；人口多的縣市件數自然多" },
    ],
  };
}
