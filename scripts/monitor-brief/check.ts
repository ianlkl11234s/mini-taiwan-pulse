// Claude 說明的發布前檢查：純函式，不連網。任何一項不過就丟掉那則說明，畫面維持規則寫的內容。
export interface Fact { key: string; id: string; topic: string; name: string; title: string; facts: string[] }
export interface Source { title: string; url: string; publisher: string; published: string }
export interface Draft { notes: { item: number; text: string; sources: number[] }[] }

const numbers = (s: string) => (s.normalize("NFKC").match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => String(Number(n.replace(/,/g, ""))));
const CAUSE = /因為|由於|導致|造成|起因|原因|所致|受.{1,12}影響/;
const HEDGE = /可能|報導|指出|公告|表示|據|疑/;
/** 中文數字躲過數字比對，所以帶量詞的一律不收 */
const SPELLED = /[一二兩三四五六七八九十百千]+\s*(?:倍|成|戶|人|架|艘|次|則|元|度|萬|億|%)/;

const COUNTIES = ["臺北", "新北", "基隆", "桃園", "新竹", "苗栗", "臺中", "彰化", "南投", "雲林", "嘉義", "臺南", "高雄", "屏東", "宜蘭", "花蓮", "臺東", "澎湖", "金門", "馬祖", "連江"];
const norm = (s: string) => s.replace(/台(?=[北中南東])/g, "臺");
/** 說明提到、但這項異常沒有的縣市：同主題的別處新聞不能拿來解釋這件事 */
const elsewhere = (text: string, item: Fact) => {
  const own = norm([item.title, ...item.facts.filter((f) => !/^(範圍|沒列入)：/.test(f))].join(" "));
  return COUNTIES.filter((c) => norm(text).includes(c) && !own.includes(c));
};
/** 中文之間的半形標點改全形 */
const tidy = (s: string) => s.trim().replace(/(?<=[\u4e00-\u9fff\d%])\s*,\s*(?=[\u4e00-\u9fff])/g, "，").replace(/(?<=[\u4e00-\u9fff]);\s*/g, "；");

/** 回傳不合格的原因；null 表示通過 */
export function problem(text: string, allowed: string[]): string | null {
  if (!text.trim() || text.length > 140) return "長度不合";
  if (/https?:|www\.|[<>[\]{}`*#]/.test(text)) return "含連結或標記";
  if (SPELLED.test(text)) return "用中文數字寫數量";
  const known = new Set(allowed.flatMap(numbers));
  const extra = numbers(text).filter((n) => !known.has(n));
  return extra.length ? `數字對不上：${extra.join("、")}` : null;
}

export function review(draft: Draft, items: Fact[], sources: Source[][]) {
  const rejected: string[] = [];
  const used = new Set<number>();
  const notes = draft.notes.flatMap((n) => {
    const item = items[n.item];
    if (!item || used.has(n.item)) { rejected.push(`項目 ${n.item}：不存在或重複`); return []; }
    const cited = [...new Set(n.sources)].map((i) => sources[n.item]?.[i]);
    const why = !cited.length || cited.some((s) => !s)
      ? "沒有來源或來源不在清單"
      : problem(n.text, [item.title, ...item.facts, ...cited.map((s) => s!.title)]) ?? (CAUSE.test(n.text) && !HEDGE.test(n.text) ? "把原因說死" : null)
        ?? (elsewhere(n.text, item).length ? `提到不在清單的地點：${elsewhere(n.text, item).join("、")}` : null);
    if (why) { rejected.push(`${item.name}：${why}`); return []; }
    used.add(n.item);
    return [{ key: item.key, text: tidy(n.text), sources: cited.slice(0, 3).map((s) => ({ title: `${s!.publisher}：${s!.title}`.slice(0, 120), url: s!.url })) }];
  });
  return { notes, rejected };
}
