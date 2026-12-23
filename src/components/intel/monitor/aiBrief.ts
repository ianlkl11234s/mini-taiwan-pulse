import type { PlainItem } from "./livelihoodItems";

/** VM 上 Claude 產生、程式檢查過的說明（scripts/monitor-brief）。只補充，不影響規則算出的結論。 */
export interface AiNote {
  key: string;
  text: string;
  sources: { title: string; url: string }[];
}
export interface AiBrief {
  generatedAt: number;
  expiresAt: number;
  notes: AiNote[];
}
/** 去掉數字當身分：戶數、百分比每次更新都會變，但仍是同一件事；換了地點或主題就是另一件事。 */
const strip = (t: string) => t.replace(/[\d.,%]+/g, "").replace(/\s+/g, "");
/** 同一個固定說法（例：停水有影響）發生在不同地點是不同事件：把地點（縣市＋行政區，不含戶數等會變的數字）併入身分。 */
const where = (i: PlainItem) =>
  [...new Set((i.places ?? []).map((p) => (p.county || p.town ? `${p.county}${p.town}` : strip(p.label))))].sort().join("+");
export const noteKey = (i: PlainItem) => `${i.id}|${i.state}|${strip(i.brief ?? i.title)}|${where(i)}`;

const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() && v.length <= max ? v.trim() : null);
/** 格式不對的部分丟掉；整份不能用就回 null（畫面維持沒有 AI 說明的樣子）。 */
export function parseBrief(raw: string): AiBrief | null {
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    const generatedAt = Date.parse(String(o.generated_at)), expiresAt = Date.parse(String(o.expires_at));
    if (o.version !== 1 || !Number.isFinite(generatedAt) || !Number.isFinite(expiresAt) || !Array.isArray(o.notes)) return null;
    const notes = (o.notes as Record<string, unknown>[]).flatMap((n): AiNote[] => {
      const key = text(n?.key, 200), body = text(n?.text, 200);
      const sources = (Array.isArray(n?.sources) ? (n.sources as Record<string, unknown>[]) : []).flatMap((s) => {
        const title = text(s?.title, 120), url = text(s?.url, 600);
        return title && url && /^https:\/\//.test(url) ? [{ title, url }] : [];
      });
      return key && body && sources.length ? [{ key, text: body, sources: sources.slice(0, 3) }] : [];
    });
    return { generatedAt, expiresAt, notes };
  } catch {
    return null;
  }
}
const live = (b: AiBrief | null, now: number) => (b && b.generatedAt <= now + 5 * 60000 && b.expiresAt > now ? b : null);
/** 異常解除或換了一件事，說明就不顯示 */
export const noteFor = (b: AiBrief | null, item: PlainItem, now: number) =>
  live(b, now)?.notes.find((n) => n.key === noteKey(item)) ?? null;
