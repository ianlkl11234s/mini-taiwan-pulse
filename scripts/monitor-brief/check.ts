// Claude 說明的發布前檢查：純函式，不連網。任何一項不過就丟掉那則說明，畫面維持規則寫的內容。
export interface Fact { key: string; id: string; topic: string; name: string; title: string; facts: string[] }
export interface Source { title: string; url: string; publisher: string; published: string }
export interface Draft { notes: { item: number; text: string; sources: number[] }[]; summary: string }

const numbers = (s: string) => (s.normalize("NFKC").match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => String(Number(n.replace(/,/g, ""))));
const CAUSE = /因為|由於|導致|造成|起因|原因|所致|受.{1,12}影響/;
const HEDGE = /可能|報導|指出|公告|表示|據|疑/;
/** 中文數字躲過數字比對，所以帶量詞的一律不收 */
const SPELLED = /[一二兩三四五六七八九十百千]+\s*(?:倍|成|戶|人|架|艘|次|則|元|度|萬|億|%)/;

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
      : problem(n.text, [item.title, ...item.facts, ...cited.map((s) => s!.title)]) ?? (CAUSE.test(n.text) && !HEDGE.test(n.text) ? "把原因說死" : null);
    if (why) { rejected.push(`${item.name}：${why}`); return []; }
    used.add(n.item);
    return [{ key: item.key, text: n.text.trim(), sources: cited.slice(0, 3).map((s) => ({ title: `${s!.publisher}：${s!.title}`.slice(0, 120), url: s!.url })) }];
  });
  // 總覽那句沒有附來源，所以只准整理現況，不准談原因
  let summary: { keys: string[]; text: string } | null = null;
  if (draft.summary.trim()) {
    const why = CAUSE.test(draft.summary) ? "總覽談了原因" : problem(draft.summary, items.flatMap((i) => [i.title, ...i.facts]));
    if (why) rejected.push(`總覽：${why}`);
    else summary = { keys: items.map((i) => i.key), text: draft.summary.trim() };
  }
  return { notes, summary, rejected };
}
