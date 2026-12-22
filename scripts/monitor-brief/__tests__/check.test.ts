import { expect, it } from "vitest";
import { review, type Fact, type Source } from "../check";
import { outdated, parseRss, query } from "../news";

const item = (o: Partial<Fact> = {}): Fact => ({ key: "food|unusual|蛋價比平常貴", id: "food", topic: "民生", name: "食物價格", title: "蛋價比平常貴 20%", facts: ["資料到：12/20"], ...o });
const src: Source = { title: "蛋價再漲 3 元 雞蛋產量減少", publisher: "某報", url: "https://news.example/1", published: "2026-12-21 08:00" };
const run = (text: string, sources = [0]) => review({ notes: [{ item: 0, text, sources }] }, [item()], [[src]]);

it("數字要和規則算的或引用的標題一致", () => {
  expect(run("據報導，雞蛋產量減少，蛋價再漲 3 元。").notes).toHaveLength(1);
  expect(run("蛋價比平常貴 20%，據報導產量減少。").notes).toHaveLength(1);
  expect(run("據報導，蛋價貴了 35%。").rejected[0]).toContain("35");
  expect(run("據報導，蛋價貴了 ３５%。").rejected[0]).toContain("35");
  expect(run("據報導，蛋價貴了兩成。").notes).toHaveLength(0);
});
it("沒有來源、來源不在清單、把原因說死都不發布", () => {
  expect(run("據報導，雞蛋產量減少。", []).notes).toHaveLength(0);
  expect(run("據報導，雞蛋產量減少。", [0, 7]).notes).toHaveLength(0);
  expect(run("因為雞蛋產量減少，所以變貴。").rejected[0]).toContain("說死");
});
it("別的縣市的新聞不能拿來解釋這件事；半形逗號改全形", () => {
  const water = item({ id: "water", title: "15 個縣市有地方停水", facts: ["苗栗竹南鎮 5,536 戶", "台中北屯區", "範圍：臺北市未涵蓋"] });
  const note = (text: string) => review({ notes: [{ item: 0, text, sources: [0] }] }, [water], [[src]]);
  expect(note("據報導，高雄因工程停水。").rejected[0]).toContain("高雄");
  expect(note("據報導，臺北停水。").notes).toHaveLength(0);
  expect(note("據報導,臺中與苗栗因工程停水。").notes[0]!.text).toBe("據報導，臺中與苗栗因工程停水。");
});
it("不接受連結與標記，連結一律由程式填", () => {
  expect(run("據報導詳見 https://evil.example").notes).toHaveLength(0);
  expect(run("據報導<b>減產</b>").notes).toHaveLength(0);
  expect(run("據報導，雞蛋產量減少。").notes[0]!.sources).toEqual([{ title: "某報：蛋價再漲 3 元 雞蛋產量減少", url: "https://news.example/1" }]);
});
it("重新上架的舊聞不用；近期日期與跨年日期保留", () => {
  const now = Date.parse("2026-12-22T12:00:00+08:00");
  expect(outdated("台中4行政區7.8萬戶　4/19停水23小時", now)).toBe(true);
  expect(outdated("12/22上午8時預計復水", now)).toBe(false);
  expect(outdated("台南17區 明年1/6停水", now)).toBe(false);
  const rss = (d: string, link = "https://a.example/x") => `<item><title>蛋價漲 - 某報</title><link>${link}</link><pubDate>${d}</pubDate><source url="x">某報</source></item>`;
  expect(parseRss(rss("Mon, 21 Dec 2026 01:00:00 GMT"), now, 3)).toMatchObject([{ title: "蛋價漲", publisher: "某報", published: "2026-12-21 09:00" }]);
  expect(parseRss(rss("Mon, 07 Dec 2026 01:00:00 GMT"), now, 3)).toEqual([]);
  expect(parseRss(rss("Mon, 21 Dec 2026 01:00:00 GMT", "javascript:1"), now, 3)).toEqual([]);
});
it("搜尋詞取自主題，不含數字", () => {
  expect(query(item())).toBe("蛋價 上漲");
  expect(query(item({ id: "alert", title: "新竹縣、新竹市水庫放流；屏東、澎湖強風" }))).toBe("水庫放流 OR 強風");
});
