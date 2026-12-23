import type { FoodPriceDay, FoodPriceSummary } from "../../../data/intelLoaders";
import { FOOD_LABELS } from "../../../data/intelLoaders";
import type { ErWaitTotal14dRow } from "../../../data/erHospitalLoader";
import type { PowerStatus } from "../../../data/energyLoader";
import { isoWeekThursdayMs, type PublicHealthWeek } from "../../../data/intelLoaders";
import type { InternetHealthTimelineSummary } from "../../../data/internetHealthLoader";
import { localDay } from "./monitorHistory";
import type { MonitorWidgetId } from "./monitorLayout";

/** affected＝來源明說有影響；unusual＝跟同類日子比偏離；unknown＝缺資料，不可當成平常。 */
export type PlainState = "affected" | "unusual" | "normal" | "unknown";
export interface PlainPlace {
  label: string;
  county: string;
  town: string;
  lon?: number;
  lat?: number;
  /** 同一項有不同事由時（警報），各地點自己的標記 */
  mark?: string;
}
export interface PlainChart {
  kind: "bars" | "line";
  points: { label: string; value: number; now?: boolean }[];
  /** 平常值；line 的 0 就是平常 */
  usual: number;
  note: string;
}
export interface PlainItem {
  id: string;
  name: string;
  state: PlainState;
  /** 狀態標籤，例：有影響、比平常貴 */
  tag: string;
  title: string;
  /** 放進整頁標題的短句 */
  brief?: string;
  /** 國家安全三項並列時的短寫 */
  short?: string;
  /** 只講現況、不判斷異常的項目（天氣）：固定排最前並展開 */
  pin?: boolean;
  /** lead＝預設顯示的列數，其餘收合 */
  table?: { head: string[]; rows: string[][]; lead: number; note: string };
  /** 地圖標記上的事由 */
  mark?: string;
  places?: PlainPlace[];
  /** href：來源要求附連結時用 */
  rows: { label: string; text: string; href?: string }[];
  chart?: PlainChart;
  card?: MonitorWidgetId;
}
export const HOUR = 3600000,
  DAY = 24 * HOUR;
/** 少於四個可比日不判斷（與 observation.reference 同一規則） */
export const MIN_DAYS = 4;
export const fmt = (n: number) => n.toLocaleString("zh-TW", { maximumFractionDigits: 0 });
export const shifted = (t: number) => new Date(t + 8 * HOUR);
export const isWeekend = (t: number) => [0, 6].includes(shifted(t).getUTCDay());
const dayLabel = (t: number) => {
  const d = shifted(t);
  return d.getUTCMonth() + 1 + "/" + d.getUTCDate() + "（" + "日一二三四五六"[d.getUTCDay()] + "）";
};
export const median = (values: number[]) => {
  const s = [...values].sort((a, b) => a - b),
    m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};
export const unknownItem = (
  id: PlainItem["id"],
  name: string,
  title: string,
  card?: MonitorWidgetId,
): PlainItem => ({ id, name, state: "unknown", tag: "無法判斷", title, rows: [], card });

type Fields = Record<string, string>;
const waterTime = (s: string | undefined) => Date.parse((s ?? "").trim().replace(" ", "T") + "+08:00");
const reasonOf = (r: Fields) => {
  const raw = [r.停水原因, r.降壓原因].find((s) => s && s !== "null" && s.replace(/[[\]\s]/g, "")) ?? "";
  const text = raw.replace(/^\[|\]$/g, "").trim();
  return text.length > 28 ? text.slice(0, 28) + "…" : text;
};
const uniqueSplit = (s: string | undefined) =>
  (s ?? "")
    .split(/[,、]/)
    .map((x) => x.trim())
    .filter((x) => x && x !== "null");

/** null＝來源沒讀到；[]＝來源有回應、目前沒有案件。兩者不可混用。 */
export function waterItem(rows: Fields[] | null, now: number): PlainItem {
  if (!rows) return unknownItem("water", "水", "台水停水公告讀不到，無法判斷");
  const cases = [
    ...new Map(
      rows
        .filter((r) => waterTime(r.案件日期時間) <= now && waterTime(r.恢復日期時間) > now)
        .map((r) => [r.案件編號, r]),
    ).values(),
  ].map((r) => {
    const n = (r.影響戶數 ?? "").trim();
    return {
      homes: /^\d+$/.test(n) ? Number(n) : null,
      counties: uniqueSplit(r.影響縣市),
      towns: uniqueSplit(r.影響行政區),
      planned: r.案件類型 === "計畫性",
      reason: reasonOf(r),
      end: waterTime(r.恢復日期時間),
    };
  });
  const scope = { label: "範圍", text: "只含台灣自來水公司，臺北市與新北部分地區由臺北自來水供水，未涵蓋" };
  if (!cases.length)
    return {
      id: "water",
      name: "水",
      state: "normal",
      tag: "平常",
      title: "台水目前沒有停水案件",
      rows: [scope],
    };
  const homes = cases.reduce((sum, c) => sum + (c.homes ?? 0), 0);
  const missing = cases.filter((c) => c.homes === null).length;
  const counties = new Set(cases.flatMap((c) => c.counties));
  const top = [...cases].sort((a, b) => (b.homes ?? -1) - (a.homes ?? -1)).slice(0, 3);
  const short = (c: (typeof cases)[number]) =>
    (c.counties[0] ?? "").replace(/[縣市]$/, "") + (c.towns[0] ?? "") + (c.towns.length > 1 ? "等地" : "");
  const planned = cases.filter((c) => c.planned).length;
  return {
    id: "water",
    name: "水",
    state: "affected",
    tag: "有影響",
    title:
      (counties.size ? counties.size + " 個縣市有地方停水" : cases.length + " 件停水進行中") +
      (homes ? "，約 " + (homes >= 10000 ? (homes / 10000).toFixed(1) + " 萬戶" : fmt(homes) + " 戶") : ""),
    brief: "停水有影響",
    mark: "停水",
    places: top.map((c) => ({
      label: short(c) + (c.homes === null ? "" : " " + fmt(c.homes) + " 戶"),
      county: c.counties[0] ?? "",
      town: c.towns[0] ?? "",
    })),
    rows: [
      {
        label: "為什麼",
        text: top.map((c) => short(c) + "：" + (c.reason || "原因未公布")).join("；"),
      },
      {
        label: "何時恢復",
        text:
          top
            .map((c) => {
              const d = shifted(c.end).toISOString();
              return (
                short(c) +
                " " +
                (localDay(c.end) === localDay(now) ? "" : d.slice(5, 10) + " ") +
                d.slice(11, 16)
              );
            })
            .join("、") + "（預計）",
      },
      { label: "跟平常比", text: "還沒有歷史資料，不能說算不算多" },
      {
        label: "件數",
        text:
          `共 ${cases.length} 件，事先排定 ${planned} 件、臨時 ${cases.length - planned} 件` +
          (missing ? `；${missing} 件沒寫戶數` : "") +
          "。同一戶可能重複計入",
      },
      scope,
    ],
  };
}

export function erItem(history: ErWaitTotal14dRow[] | null, now: number): PlainItem {
  const card = "erCongestion" as const;
  if (!history) return unknownItem("er", "看病", "急診資料讀不到，無法判斷", card);
  // 第一桶可能不完整；當前小時還沒結束，取前一個完整小時。
  const slot = Math.floor(now / HOUR) * HOUR - HOUR;
  const rows = history
    .slice(1)
    .filter((r) => Number.isFinite(r.total_wait) && r.total_wait >= 0 && r.hosp_cnt > 0);
  const current = rows.find((r) => r.bucket_ts * 1000 === slot);
  if (!current) return unknownItem("er", "看病", "急診最近一小時沒有資料，無法判斷", card);
  const kind = isWeekend(slot) ? "週末" : "平日";
  const past = [
    ...new Map(
      rows
        .filter((r) => {
          const t = r.bucket_ts * 1000,
            d = (slot - t) / DAY;
          return (
            Number.isInteger(d) && d > 0 && isWeekend(t) === isWeekend(slot) && r.hosp_cnt === current.hosp_cnt
          );
        })
        .map((r) => [r.bucket_ts, r]),
    ).values(),
  ].sort((a, b) => a.bucket_ts - b.bucket_ts);
  const people = `急診等床 ${fmt(current.total_wait)} 人`;
  if (past.length < MIN_DAYS)
    return unknownItem("er", "看病", `${people}，可比的${kind}只有 ${past.length} 天，還不能比`, card);
  const values = past.map((r) => r.total_wait);
  const usual = median(values),
    high = Math.max(...values),
    low = Math.min(...values);
  const pct = usual ? Math.round(((current.total_wait - usual) / usual) * 100) : 0;
  const unusual = current.total_wait > high && pct >= 10;
  const hour = shifted(slot).getUTCHours();
  return {
    id: "er",
    name: "看病",
    state: unusual ? "unusual" : "normal",
    tag: unusual ? "比平常多" : "平常",
    title:
      people + (Math.abs(pct) < 5 ? `，和${kind}差不多` : `，比${kind}${pct > 0 ? "多" : "少"} ${Math.abs(pct)}%`),
    brief: unusual ? "急診等床比平常多" : undefined,
    rows: [
      ...(unusual ? [{ label: "為什麼", text: "原因未公布" }] : []),
      {
        label: "跟平常比",
        text: `前 ${past.length} 個${kind}同時段是 ${fmt(low)} 到 ${fmt(high)} 人`,
      },
    ],
    chart: {
      kind: "bars",
      usual,
      points: [
        ...past.map((r) => ({ label: dayLabel(r.bucket_ts * 1000), value: r.total_wait })),
        { label: "今天", value: current.total_wait, now: true },
      ],
      note: `虛線是${kind} ${hour} 點的平常人數 ${fmt(usual)}。只跟${kind}比，未排除國定假日；同為 ${current.hosp_cnt} 家醫院。`,
    },
    card,
  };
}

export function foodItem(summary: FoodPriceSummary[] | null, daily: FoodPriceDay[] | null, now: number): PlainItem {
  const card = "foodPriceBoard" as const;
  if (!summary) return unknownItem("food", "食物價格", "食物價格讀不到，無法判斷", card);
  const today = localDay(now);
  const age = (d: string) => (Date.parse(today) - Date.parse(d)) / DAY;
  const usable = summary.filter(
    (r) =>
      r.latestLight !== "low_coverage" &&
      r.latestDev != null &&
      Number.isFinite(r.latestDev) &&
      age(r.latestDate) >= 0 &&
      age(r.latestDate) <= 3,
  );
  const stale = summary.filter((r) => !usable.includes(r)).map((r) => FOOD_LABELS[r.indicator]);
  const skipped = stale.length ? [{ label: "沒列入", text: stale.join("、") + "：報價太舊或資料不齊" }] : [];
  if (!usable.length) return { ...unknownItem("food", "食物價格", "最近三天沒有可用報價，無法判斷", card), rows: skipped };
  const odd = usable
    .filter((r) => r.latestLight === "amber" || r.latestLight === "red")
    .sort((a, b) => Math.abs(b.latestDev!) - Math.abs(a.latestDev!));
  const say = (r: FoodPriceSummary) =>
    `${FOOD_LABELS[r.indicator]}比平常${r.latestDev! > 0 ? "貴" : "便宜"} ${Math.round(Math.abs(r.latestDev!))}%`;
  const top = odd[0];
  if (!top)
    return {
      id: "food",
      name: "食物價格",
      state: "normal",
      tag: "平常",
      title: usable.map((r) => FOOD_LABELS[r.indicator]).join("、") + "都在平常範圍",
      rows: skipped,
      card,
    };
  const line = (daily ?? [])
    .filter((d) => d.indicator === top.indicator && d.devPct != null && d.light !== "low_coverage")
    .sort((a, b) => a.tradeDate.localeCompare(b.tradeDate));
  const first = line[0];
  return {
    id: "food",
    name: "食物價格",
    state: "unusual",
    tag: top.latestDev! > 0 ? "比平常貴" : "比平常便宜",
    title: say(top),
    brief: say(top),
    rows: [
      { label: "為什麼", text: "原因未公布" },
      ...(first && first.devPct != null && line.length >= 14
        ? [
            {
              label: "跟之前比",
              text: `${first.tradeDate.slice(5).replace("-", "/")} 時${first.devPct >= 0 ? "高" : "低"}出平常 ${Math.round(Math.abs(first.devPct))}%，現在${top.latestDev! >= 0 ? "高" : "低"}出 ${Math.round(Math.abs(top.latestDev!))}%`,
            },
          ]
        : []),
      ...(odd.length > 1 ? [{ label: "另外", text: odd.slice(1).map(say).join("、") }] : []),
      {
        label: "資料到",
        text: top.latestDate.slice(5).replace("-", "/") + (age(top.latestDate) > 0 ? "，不是今天的價格" : ""),
      },
      ...skipped,
    ],
    chart:
      line.length >= 14
        ? {
            kind: "line",
            usual: 0,
            points: line.map((d, i) => ({
              label: d.tradeDate.slice(5).replace("-", "/"),
              value: d.devPct!,
              now: i === line.length - 1,
            })),
            note: "虛線是平常價格，藍線是高出或低於平常多少。",
          }
        : undefined,
    card,
  };
}

const POWER = { Y: "供電吃緊", O: "供電警戒", R: "限電警戒" } as Record<string, string>;
export function powerItem(status: PowerStatus | null | undefined, now: number): PlainItem {
  const card = "powerCard" as const;
  const at = Date.parse(status?.observed_at ?? "");
  if (!status || !(at <= now) || now - at > HOUR / 2 || !status.reserve_indicator)
    return unknownItem("power", "用電", "台電沒有近半小時的資料，無法判斷", card);
  const warn = status.reserve_indicator === "G" ? null : (POWER[status.reserve_indicator] ?? "供電異常");
  const rate =
    status.reserve_rate_pct == null ? "" : `，今天尖峰預估還有 ${Math.round(status.reserve_rate_pct)}% 餘裕`;
  return {
    id: "power",
    name: "用電",
    state: warn ? "unusual" : "normal",
    tag: warn ?? "平常",
    title: (warn ? "台電燈號：" + warn : "供電充足") + rate,
    brief: warn ?? undefined,
    rows: warn ? [{ label: "為什麼", text: "原因未公布" }] : [],
    card,
  };
}

export function networkItem(summary: InternetHealthTimelineSummary | null, now: number): PlainItem {
  const card = "internetHealth" as const;
  const none = (t: string) => unknownItem("network", "網路", t, card);
  if (!summary || summary.empty || summary.source !== "ripe_atlas" || summary.metric !== "ping_success_ratio")
    return none("沒有可用的連線量測，無法判斷");
  const ready = summary.ipv4.points.filter(
    (p) => p.state === "ready" && p.value != null && Number.isFinite(p.value) && p.at * 1000 <= now,
  );
  const current = ready[ready.length - 1];
  if (!current || now - current.at * 1000 > 3 * HOUR) return none("最近三小時沒有連線量測，無法判斷");
  const past = ready.filter((p) => p.at < current.at && ((current.at - p.at) * 1000) % DAY === 0);
  if (past.length < MIN_DAYS) return none("可比的日子不足，還不能比");
  const usual = median(past.map((p) => p.value!)) * 100,
    value = current.value! * 100;
  const worse = usual - value >= 5;
  const pct = (n: number) => n.toFixed(1) + "%";
  return {
    id: "network",
    name: "網路",
    state: worse ? "unusual" : "normal",
    tag: worse ? "比平常差" : "平常",
    title: worse ? `連線成功率 ${pct(value)}，平常約 ${pct(usual)}` : "連線成功率和平常差不多",
    brief: worse ? "網路連線比平常差" : undefined,
    rows: worse ? [{ label: "為什麼", text: "原因未公布。單一量測來源，不能直接說是斷網" }] : [],
    card,
  };
}

const ORDER: Record<PlainState, number> = { affected: 0, unusual: 1, unknown: 2, normal: 3 };
/**
 * 疾病：疾管署急診週報。比平常多＝比去年同一週多兩成以上，而且高於前幾週平均；
 * 只有一邊成立多半是季節起伏，不算。週報晚一到兩週，寫明第幾週。
 * 各疾病的最新週可能不同：各自看新舊，太舊的只列出週次、不列入判斷。
 */
export function diseaseItem(report: PublicHealthWeek | null, now: number): PlainItem {
  const read = (report?.diseases ?? []).flatMap((d) => {
    const spark = d.spark, last = spark[spark.length - 1];
    if (last == null) return [];
    const before = spark.slice(0, -1).filter((v): v is number => v != null);
    const rising = before.length > 0 && last > before.reduce((a, b) => a + b, 0) / before.length;
    const week = d.week ?? report!.week, thursday = isoWeekThursdayMs(week, now);
    return [{ d, last, high: d.yoy != null && d.yoy >= 20 && rising, week, stale: thursday === null || now - thursday > 24 * DAY }];
  });
  if (!read.length || isoWeekThursdayMs(report!.week, now) === null) return unknownItem("disease", "傳染病", "疾病週報讀不到，無法判斷");
  const fresh = read.filter((r) => !r.stale);
  if (!fresh.length) return unknownItem("disease", "傳染病", `週報停在第 ${report!.week} 週，太舊無法判斷`);
  const compared = fresh.filter((r) => r.d.yoy != null);
  const high = fresh.filter((r) => r.high);
  const versus = (y: number | null) => (y == null ? "去年同週沒有資料" : Math.abs(y) < 1 ? "和去年同週差不多" : `比去年同週${y > 0 ? "多" : "少"} ${fmt(Math.abs(y))}%`);
  const rows = [
    ...read.map((r) => ({ label: r.d.label, text: r.stale ? `週報停在第 ${r.week} 週，太舊不列入判斷` : `第 ${r.week} 週急診 ${fmt(r.last)} 人次，${versus(r.d.yoy)}` })),
    { label: "怎麼看", text: "疾管署每週的急診人次，週報會晚一到兩週，不是今天的數字" },
  ];
  if (!compared.length) return { ...unknownItem("disease", "傳染病", "去年同週沒有資料，還不能比"), tag: NO_HISTORY, rows };
  const names = (list: typeof read) => list.map((r) => r.d.label).join("、");
  return {
    id: "disease", name: "傳染病",
    state: high.length ? "unusual" : "normal", tag: high.length ? "比平常多" : "平常",
    title: high.length ? `${names(high)}急診比去年同週多` : `${names(compared)}急診沒有明顯比去年多`,
    brief: high.length ? `${names(high)}比去年多` : undefined,
    rows,
  };
}
export const sortItems = (items: PlainItem[]) => [...items].sort((a, b) => Number(!!b.pin) - Number(!!a.pin) || ORDER[a.state] - ORDER[b.state]);
/** 「讀到了但沒有歷史可比」和「沒讀到」分開講 */
export const NO_HISTORY = "還不能比";
export function unknownNote(items: PlainItem[], label: (group: PlainItem[]) => string) {
  const unknown = items.filter((i) => i.state === "unknown");
  const waiting = unknown.filter((i) => i.tag === NO_HISTORY), missing = unknown.filter((i) => i.tag !== NO_HISTORY);
  return [missing.length ? label(missing) + "無法判斷" : "", waiting.length ? label(waiting) + NO_HISTORY : ""].filter(Boolean).join("、");
}
/** 總覽標題：缺資料（unknown）不當成平常，也不說「沒有影響」 */
export function overviewHeadline(all: PlainItem[]) {
  const items = all.filter((i) => !i.pin);
  const count = (s: PlainState) => items.filter((i) => i.state === s).length;
  const affected = count("affected"), unusual = count("unusual"), normal = count("normal"), unknown = count("unknown");
  const title = affected
    ? `現在有 ${affected} 件事影響生活`
    : unusual
      ? `${unknown ? "查得到的項目裡沒有影響生活的事" : "沒有影響生活的事"}，${unusual} 項和平常不同`
      : !unknown ? "目前都在平常範圍" : normal ? "查得到的項目都在平常範圍" : "目前還無法判斷";
  return {
    title,
    note: [affected && unusual ? `另有 ${unusual} 項和平常不同` : "", unknownNote(items, (g) => `${g.length} 項`)].filter(Boolean).join("、"),
  };
}
export function plainHeadline(all: PlainItem[]) {
  const items = all.filter((i) => !i.pin);
  const names = (state: PlainState) => items.filter((i) => i.state === state).map((i) => i.name);
  const briefs = sortItems(items).flatMap((i) => (i.brief ? [i.brief] : []));
  const normal = names("normal");
  const unknown = unknownNote(items, (g) => g.map((i) => i.name).join("、"));
  return {
    title: briefs.length ? briefs.join("，") : !unknown ? "目前都在平常範圍" : normal.length ? "能比較的項目都在平常範圍" : "目前還無法判斷",
    note: [
      normal.length && briefs.length ? normal.join("、") + "都在平常範圍" : "",
      unknown,
    ]
      .filter(Boolean)
      .join("；"),
  };
}
