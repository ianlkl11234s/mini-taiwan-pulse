import type { Fact, Source } from "./check";

const decode = (s: string) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").trim();
const tag = (x: string, name: string) => decode(x.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1] ?? "");

/** 舊聞常被重新上架成今天：標題寫明的日期離現在超過 20 天就不用 */
export function outdated(title: string, now: number): boolean {
  const today = new Date(now + 8 * 3600000), year = today.getUTCFullYear();
  return [...title.normalize("NFKC").matchAll(/(?<![\d/])(\d{1,2})(?:\/|月)(\d{1,2})(?![\d/])/g)].some(([, m, d]) => {
    if (+m! < 1 || +m! > 12 || +d! < 1 || +d! > 31) return false;
    const gap = Math.min(...[year - 1, year, year + 1].map((y) => Math.abs(Date.UTC(y, +m! - 1, +d!) - today.getTime())));
    return gap > 20 * 86400000;
  });
}

/** 只收標題、媒體、日期與連結；內文不抓。 */
export function parseRss(xml: string, now: number, days: number): Source[] {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].flatMap(([, x]) => {
    const publisher = tag(x!, "source"), url = tag(x!, "link"), at = Date.parse(tag(x!, "pubDate"));
    const full = tag(x!, "title"), tail = ` - ${publisher}`;
    const title = full.endsWith(tail) ? full.slice(0, -tail.length) : full;
    return title && publisher && /^https:\/\//.test(url) && at <= now + 3600000 && now - at <= days * 86400000 && !outdated(title, now)
      ? [{ title: title.slice(0, 100), publisher, url, published: new Date(at + 8 * 3600000).toISOString().slice(0, 16).replace("T", " ") }]
      : [];
  });
}

const WORDS: Record<string, string> = {
  water: "停水 台水", reservoir: "水庫 水情 燈號", power: "台電 供電 備轉", er: "急診 壅塞", network: "網路 斷線 海纜",
  road: "道路 封閉", freeway: "國道 壅塞", rail: "台鐵 誤點", flight: "桃園機場 航班 取消", rain: "大雨 積水", river: "河川 水位 警戒",
  quake: "地震 氣象署", air: "空氣品質", plaBoard: "國防部 共機 架次", vesselZone: "中國 海警船 海域", isrSatellitePasses: "中國 偵察衛星 台灣",
};
const HAZARD = /水庫放流|強風|豪雨|大雨|雷雨|颱風|低溫|高溫|濃霧|土石流|淹水|停班停課|海嘯|火山/g;
/** 搜尋詞只由規則算出的主題與名稱組成 */
export function query(item: Fact): string {
  if (WORDS[item.id]) return WORDS[item.id]!;
  if (item.id === "food") return item.title.split("比")[0]! + " 上漲";
  const hazards = [...new Set(item.title.match(HAZARD) ?? [])];
  return hazards.length ? hazards.join(" OR ") : item.title.replace(/[\d.,%]+/g, " ").split(/[，；、。：\s]+/).filter(Boolean).slice(0, 3).join(" ");
}
export async function search(item: Fact, now: number): Promise<Source[]> {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query(item) + " when:3d")}&hl=zh-TW&gl=TW&ceid=TW:zh-Hant`;
  const r = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`新聞搜尋 ${r.status}`);
  return parseRss(await r.text(), now, 3).slice(0, 10);
}
