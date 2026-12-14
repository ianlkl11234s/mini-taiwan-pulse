/**
 * /blog 靜態文章頁契約：全文與結構化資料在原始 HTML、每篇都登記在 sitemap／llms.txt、nginx 有獨立 location。
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  activeTags,
  activeTopics,
  assertKnownTags,
  assertUniqueChallengeDays,
  challengePosts,
  extractFaq,
  loadPosts,
  mainMapLink,
  neighbors,
  parseFrontMatter,
  parseMapBlock,
  postPath,
  relatedPosts,
  renderFeed,
  renderIndexPage,
  renderChallengePage,
  renderPostPage,
  renderTagIndexPage,
  renderTagPage,
  renderTopicPage,
  toPost,
} from "../generator";
import { MAP_CHALLENGE_DAYS, MAP_CHALLENGE_PATH } from "../mapChallenge";
import { BLOG_TAGS, tagByName } from "../tags";

const root = fileURLToPath(new URL("../../..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const posts = loadPosts(join(root, "content/blog"));
const ORIGIN = "https://mini-taiwan-pulse.itsmigu.com";

function ldGraph(html: string): Array<Record<string, unknown>> {
  const m = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html);
  expect(m, "JSON-LD 區塊").not.toBeNull();
  return (JSON.parse(m![1]!) as { "@graph": Array<Record<string, unknown>> })["@graph"];
}

describe("front matter", () => {
  it("支援純值、行內陣列、縮排清單與引號", () => {
    const { data, body } = parseFrontMatter('---\ntitle: 標題\ntags: [a, b]\nlink: "/?v=1&x=2"\nlist:\n  - one\n  - two\n---\n內文');
    expect(data).toEqual({ title: "標題", tags: ["a", "b"], link: "/?v=1&x=2", list: ["one", "two"] });
    expect(body).toBe("內文");
  });

  it("FAQ 只取「常見問題」小節的 ### 問答", () => {
    const faq = extractFaq("## 前言\n\n### 不算\n內容\n\n## 常見問題\n\n### 問一？\n答一。\n\n### 問二？\n答 [連結](https://x)。\n\n## 下一步\n\n### 也不算\n");
    expect(faq).toEqual([{ question: "問一？", answer: "答一。" }, { question: "問二？", answer: "答 連結。" }]);
  });

  it("slug 不可與主題頁或保留路徑撞名（文章與主題頁共用 /blog/<x>/）", () => {
    expect(() => toPost("---\nslug: layers\ntopic: layers\ntitle: t\ndescription: d\ndate: 2026-01-01\n---\n")).toThrow(/保留路徑/);
    expect(() => toPost("---\nslug: about\ntopic: layers\ntitle: t\ndescription: d\ndate: 2026-01-01\n---\n")).toThrow(/保留路徑/);
  });

  it("主題必須登記在 topics.ts", () => {
    expect(() => toPost("---\nslug: x\ntopic: nope\ntitle: t\ndescription: d\ndate: 2026-01-01\n---\n")).toThrow(/未知主題/);
  });
});

describe("嵌入地圖區塊", () => {
  it("只接受站內 /embed，主站連結去掉 rsys", () => {
    const m = parseMapBlock("src: /embed?v=1&lng=121&lat=25&z=11&layers=rail&rsys=trtc&date=2026-08-06\ncaption: 台北捷運\nheight: 9999");
    expect(m).toEqual({ src: "/embed?v=1&lng=121&lat=25&z=11&layers=rail&rsys=trtc&date=2026-08-06", caption: "台北捷運", height: 720 });
    expect(mainMapLink(m.src)).toBe("/?v=1&lng=121&lat=25&z=11&layers=rail&date=2026-08-06");
    expect(() => parseMapBlock("src: https://evil.example/embed?v=1&x")).toThrow();
  });
});

describe("上一篇／下一篇、相關文章", () => {
  const mk = (slug: string, date: string, topic = "layers") => toPost(`---\nslug: ${slug}\ntopic: ${topic}\ntitle: ${slug}\ndescription: d\ndate: ${date}\n---\n`);
  const list = [mk("c", "2026-03-01"), mk("b", "2026-02-01", "analysis"), mk("a", "2026-01-01")];

  it("依發布日：上一篇較早、下一篇較新", () => {
    expect(neighbors(list, list[1]!)).toEqual({ prev: list[2], next: list[0] });
    expect(neighbors(list, list[0]!).next).toBeUndefined();
    expect(neighbors(list, list[2]!).prev).toBeUndefined();
  });

  it("相關文章同主題優先、不含自己", () => {
    expect(relatedPosts(list, list[0]!).map((p) => p.slug)).toEqual(["a", "b"]);
  });

  it("主題頁只列該主題；列表頁只列有文章的主題", () => {
    expect(activeTopics(list).map((t) => t.id)).toEqual(["layers", "analysis"]);
    const page = renderTopicPage(activeTopics(list)[0]!, list);
    expect(page).toContain('href="/blog/c/"');
    expect(page).not.toContain('href="/blog/b/"');
  });
});

describe("文章頁", () => {
  it("至少有一篇文章，slug 不重複", () => {
    expect(posts.length).toBeGreaterThan(0);
    expect(new Set(posts.map((p) => p.slug)).size).toBe(posts.length);
  });

  for (const post of posts) {
    it(`${post.slug}：全文、canonical、BlogPosting／Person JSON-LD 都在靜態 HTML`, () => {
      const html = renderPostPage(post, posts, join(root, "public"));
      expect(html).toContain(`<link rel="canonical" href="${ORIGIN}${postPath(post)}" />`);
      expect(html).toContain('<ol data-toc><li><a href="#s1">');
      expect(html).toContain(`<h1>`);
      // 內文第一段（去掉 markdown 連結語法）必須直接出現在 HTML，不靠 JS 渲染
      const firstPara = post.body.trim().split("\n")[0]!.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").slice(0, 20);
      expect(html).toContain(firstPara);
      const graph = ldGraph(html);
      const article = graph.find((n) => n["@type"] === "BlogPosting");
      expect(article?.headline).toBe(post.title);
      expect(article?.datePublished).toBe(post.date);
      expect(graph.some((n) => n["@type"] === "Person" && n.name === "Migu")).toBe(true);
      // CSP 只開 script-src 'self'：除了 JSON-LD 資料區塊，不可有 inline script
      const scripts = html.match(/<script\b[^>]*>/g) ?? [];
      for (const tag of scripts) expect(tag === '<script type="application/ld+json">' || /\ssrc="\/blog\//.test(tag), tag).toBe(true);
      // 不把首頁的 en/ja hreflang 帶到文章頁（文章只有中文）
      expect(html).not.toContain("hreflang");
    });

    it(`${post.slug}：已登記在 sitemap.xml 與 llms.txt`, () => {
      expect(read("public/sitemap.xml")).toContain(`<loc>${ORIGIN}${postPath(post)}</loc>`);
      expect(read("public/sitemap.xml")).toContain(`<loc>${ORIGIN}/blog/${post.topic}/</loc>`);
      expect(read("public/llms.txt")).toContain(`${ORIGIN}${postPath(post)}`);
    });
  }

  it("每一篇都能從列表頁或其主題頁連到，RSS 列出每一篇", () => {
    const index = renderIndexPage(posts);
    const feed = renderFeed(posts);
    for (const p of posts) {
      // 列表頁每個主題只放最新 3 篇，其餘由「全部 N 篇」連到主題頁
      const topic = activeTopics(posts).find((t) => t.id === p.topic)!;
      expect(index).toContain(`href="/blog/${topic.id}/"`);
      expect(renderTopicPage(topic, posts)).toContain(`href="${postPath(p)}"`);
      expect(feed).toContain(`<link>${ORIGIN}${postPath(p)}</link>`);
    }
    for (const loc of ["/blog/", "/blog/about/"]) expect(read("public/sitemap.xml")).toContain(`<loc>${ORIGIN}${loc}</loc>`);
  });
});

describe("nginx /blog", () => {
  const nginx = read("nginx.conf");
  const start = nginx.indexOf("location ^~ /blog/ {");
  const block = nginx.slice(start, nginx.indexOf("\n    }", start));

  it("在 SPA fallback 之前，缺頁回 404、無斜線 301", () => {
    expect(start).toBeGreaterThan(0);
    expect(start).toBeLessThan(nginx.indexOf("    location / {"));
    expect(block).toContain("try_files $uri $uri/ =404;");
    expect(block).toContain('rewrite "^(/blog(?:/[a-z0-9-]+){1,2})$" $1/ permanent;');
    expect(nginx).toContain("location = /blog { absolute_redirect off; return 301 /blog/; }");
    expect(block).toContain("absolute_redirect off;");
  });

  it("v2.13.0 已發布的 /blog/rail/… 舊網址 301 到新網址（在通用斜線規則之前）", () => {
    const old = block.indexOf('rewrite "^/blog/rail/([a-z0-9-]+)(/.*)?$" /blog/$1$2 permanent;');
    expect(block).toContain('rewrite "^/blog/rail/?$" /blog/layers/ permanent;');
    expect(old).toBeGreaterThan(0);
    expect(old).toBeLessThan(block.indexOf('rewrite "^(/blog(?:/[a-z0-9-]+){1,2})$"'));
  });

  it("重寫安全標頭：一條 Cache-Control、CSP script-src 只開 self", () => {
    expect(block.match(/add_header Cache-Control/g)?.length).toBe(1);
    expect(block).toContain("X-Content-Type-Options");
    expect(block).toContain("Strict-Transport-Security");
    expect(block).toMatch(/Content-Security-Policy "[^"]*script-src 'self';/);
  });
});

describe("封面與圖片", () => {
  const base = (extra: string) => toPost(`---\nslug: one\ntopic: layers\ntitle: t\ndescription: d\ndate: 2026-01-01\n${extra}---\n內文\n`);

  it("只有一張封面時不加 blog-only-dark（淺色主題也看得到）", () => {
    const post = base("cover: c.jpg\n");
    const html = renderPostPage(post, [post], join(root, "public"));
    expect(html).toContain('<img src="/blog/one/c.jpg"');
    expect(html).not.toContain("blog-only-dark");
    expect(renderIndexPage([post])).not.toContain("blog-only-dark");
  });

  it("深淺兩張封面各自標主題", () => {
    const post = base("cover: d.jpg\ncoverLight: l.jpg\n");
    const html = renderPostPage(post, [post], join(root, "public"));
    expect(html).toContain('class="blog-only-dark" src="/blog/one/d.jpg"');
    expect(html).toContain('class="blog-only-light" src="/blog/one/l.jpg"');
  });

  it("外站圖片在 build 時報錯（CSP img-src 只開 self）", () => {
    const post = toPost("---\nslug: one\ntopic: layers\ntitle: t\ndescription: d\ndate: 2026-01-01\n---\n![x](https://example.com/a.jpg)\n");
    expect(() => renderPostPage(post, [post], join(root, "public"))).toThrow(/不支援外站圖片/);
  });

  it("文章資料夾的 .mp4 輸出成 video，同名 .jpg 當封面", () => {
    const slug = "mapchallenge-2026-day07-ten-minute-map";
    const post = toPost(`---\nslug: ${slug}\ntopic: making\ntitle: t\ndescription: d\ndate: 2026-01-01\n---\n![計時剪輯](day07-timelapse.mp4)\n`);
    const html = renderPostPage(post, [post], join(root, "public"));
    expect(html).toContain(`<video src="/blog/${slug}/day07-timelapse.mp4" poster="/blog/${slug}/day07-timelapse.jpg" controls playsinline preload="none"`);
    expect(html).not.toContain('<img src="/blog/' + slug + '/day07-timelapse.mp4"');
  });

  it("同源絕對網址（BLOG_ORIGIN）轉成站內路徑；檔案不存在則略過（F264）", () => {
    const ok = toPost(`---\nslug: one\ntopic: layers\ntitle: t\ndescription: d\ndate: 2026-01-01\n---\n![x](${ORIGIN}/blog/taipei-street-trees-map/cover-dark.jpg)\n`);
    const html = renderPostPage(ok, [ok], join(root, "public"));
    expect(html).toContain('<img src="/blog/taipei-street-trees-map/cover-dark.jpg" alt="x"');
    const missing = toPost(`---\nslug: one\ntopic: layers\ntitle: t\ndescription: d\ndate: 2026-01-01\n---\n![x](${ORIGIN}/blog/nope/none.jpg)\n`);
    expect(renderPostPage(missing, [missing], join(root, "public"))).not.toContain("/blog/nope/none.jpg");
  });
});

describe("30 天地圖挑戰", () => {
  const mk = (slug: string, extra = "", date = "2026-11-05") =>
    toPost(`---\nslug: ${slug}\ntopic: layers\ntitle: 標題${slug}\ndescription: 說明${slug}\ndate: ${date}\nseries: 30 天地圖挑戰\n${extra}---\n內文\n`);

  it("題目表 30 天、Day 1–30 連續", () => {
    expect(MAP_CHALLENGE_DAYS.map((d) => d.day)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    for (const d of MAP_CHALLENGE_DAYS) expect(d.theme && d.description).toBeTruthy();
  });

  it("challengeDay 解析為整數；非 1–30 整數丟錯；同一天重複丟錯", () => {
    expect(mk("a", "challengeDay: 5\n").challengeDay).toBe(5);
    expect(mk("a").challengeDay).toBeUndefined();
    for (const bad of ["0", "31", "5.5", "abc", "-1"]) expect(() => mk("a", `challengeDay: ${bad}\n`)).toThrow(/challengeDay/);
    expect(() => assertUniqueChallengeDays([mk("a", "challengeDay: 5\n"), mk("b", "challengeDay: 5\n")])).toThrow(/重複/);
    expect(() => assertUniqueChallengeDays([mk("a", "challengeDay: 5\n"), mk("b", "challengeDay: 6\n"), mk("c")])).not.toThrow();
  });

  it("slug 不可佔用總覽頁路徑", () => {
    expect(() => mk("30daymapchallenge")).toThrow(/保留路徑/);
  });

  const list = [mk("d6", "challengeDay: 6\n", "2026-11-06"), mk("d5", "challengeDay: 5\n"), mk("plain", "", "2026-11-01")];

  it("總覽頁：30 格，已發布的連到文章，未發布的不連結、標「尚未發布」", () => {
    expect(challengePosts(list).map((p) => p.slug)).toEqual(["d5", "d6"]);
    const html = renderChallengePage(list);
    const cells = html.match(/<li class="blog-challenge__cell[^"]*">[\s\S]*?<\/li>/g) ?? [];
    expect(cells.length).toBe(30);
    const pending = cells.filter((c) => c.includes("blog-challenge__cell--pending"));
    expect(pending.length).toBe(28);
    for (const c of pending) {
      expect(c).not.toContain("<a ");
      expect(c).toContain("尚未發布");
    }
    expect(cells[4]).toContain('href="/blog/d5/"');
    expect(cells[4]).toContain("Senses: Sight");
    expect(cells[5]).toContain('href="/blog/d6/"');
    expect(html).toContain("已完成 <strong>2</strong>／30");
    expect(html).not.toContain('href="/blog/plain/"');
    expect(html).toContain(`<link rel="canonical" href="${ORIGIN}${MAP_CHALLENGE_PATH}" />`);
    expect(html).toContain(`<meta property="og:url" content="${ORIGIN}${MAP_CHALLENGE_PATH}" />`);
    const page = ldGraph(html).find((n) => n["@type"] === "CollectionPage");
    expect((page?.hasPart as unknown[]).length).toBe(2);
  });

  it("入口：列表頁挑戰區塊、頂部列連結；挑戰文章有 Day 標示與回總覽連結；沒挑戰文章時都不出現", () => {
    const index = renderIndexPage(list);
    expect(index).toContain("blog-shelf--challenge");
    expect(index).toContain(`<a href="${MAP_CHALLENGE_PATH}">30 天挑戰</a>`);
    const post = renderPostPage(list[1]!, list, join(root, "public"));
    expect(post).toContain("Day 5 · Senses: Sight");
    expect(post).toContain("回到 30 天挑戰總覽");
    expect(renderPostPage(list[2]!, list, join(root, "public"))).not.toContain("回到 30 天挑戰總覽");
    const none = [mk("x")];
    expect(renderIndexPage(none)).not.toContain(MAP_CHALLENGE_PATH);
  });

  it("總覽頁登記在 sitemap.xml 與 llms.txt，且至少有一篇挑戰文章（否則總覽頁不會產生）", () => {
    expect(challengePosts(posts).length).toBeGreaterThan(0);
    expect(read("public/sitemap.xml")).toContain(`<loc>${ORIGIN}${MAP_CHALLENGE_PATH}</loc>`);
    expect(read("public/llms.txt")).toContain(`${ORIGIN}${MAP_CHALLENGE_PATH}`);
  });

  it("每篇文章的 cover／coverLight 檔案都真的存在（否則文章與卡片破圖、社群預覽圖 404）", () => {
    const missing: string[] = [];
    for (const post of posts) {
      for (const file of [post.cover, post.coverLight]) {
        if (file && !/^https?:\/\//.test(file) && !existsSync(join(root, "public/blog", post.slug, file))) missing.push(`${post.slug}/${file}`);
      }
    }
    expect(missing).toEqual([]);
  });
});

describe("標籤", () => {
  const mk = (slug: string, tags: string, date: string, extra = "") =>
    toPost(`---\nslug: ${slug}\ntopic: layers\ntitle: 標題${slug}\ndescription: d\ndate: ${date}\ntags: [${tags}]\n${extra}---\n內文\n`);
  const pub = join(root, "public");

  it("tags.ts：slug 唯一、名稱唯一、每個都有說明", () => {
    expect(new Set(BLOG_TAGS.map((t) => t.slug)).size).toBe(BLOG_TAGS.length);
    expect(new Set(BLOG_TAGS.map((t) => t.name)).size).toBe(BLOG_TAGS.length);
    for (const t of BLOG_TAGS) {
      expect(t.slug).toMatch(/^[a-z0-9-]+$/);
      expect(t.description).toBeTruthy();
    }
  });

  it("清單外的 tag 建置時丟錯，訊息列出文章與 tag", () => {
    const bad = mk("x", "選舉, 亂寫", "2026-01-01");
    expect(() => assertKnownTags([bad])).toThrow(/x：「亂寫」[\s\S]*src\/blog\/tags\.ts/);
    expect(() => assertKnownTags([mk("x", "選舉, 動畫", "2026-01-01")])).not.toThrow();
  });

  it("現有文章的 tag 全在清單內", () => {
    expect(() => assertKnownTags(posts)).not.toThrow();
  });

  it("keywords 解析，meta keywords ＝ tags ＋ keywords，且不顯示在畫面", () => {
    const post = mk("x", "選舉", "2026-01-01", "keywords: [同票, 機率]\n");
    expect(post.keywords).toEqual(["同票", "機率"]);
    expect(mk("y", "選舉", "2026-01-01").keywords).toEqual([]);
    const html = renderPostPage(post, [post], pub);
    expect(html).toContain('<meta name="keywords" content="選舉, 同票, 機率" />');
    expect(html).not.toMatch(/<span[^>]*>同票/);
    expect(ldGraph(html).find((n) => n["@type"] === "BlogPosting")?.keywords).toBe("選舉, 同票, 機率");
  });

  it("麵包屑的 tag 是連到 tag 頁的連結", () => {
    const post = mk("x", "選舉, 氣象與水文", "2026-01-01");
    const html = renderPostPage(post, [post], pub);
    expect(html).toContain('<a class="blog-tag" href="/blog/tag/election/">#選舉</a>');
    expect(html).toContain('<a class="blog-tag" href="/blog/tag/weather-water/">#氣象與水文</a>');
    expect(html).not.toContain('<span class="blog-tag">');
  });

  const list = [mk("c", "動畫", "2026-03-01"), mk("b", "動畫, 選舉", "2026-02-01"), mk("a", "選舉", "2026-01-01")];

  it("tag 頁：h1、篇數、卡片、麵包屑、canonical；只列該 tag 的文章（新到舊）", () => {
    const tag = tagByName("動畫")!;
    const html = renderTagPage(tag, list);
    expect(html).toContain("<h1>#動畫</h1>");
    expect(html).toContain(`${tag.description}共 2 篇。`);
    expect(html).toContain('<a href="/blog/tag/">標籤</a>');
    expect(html).toContain(`<link rel="canonical" href="${ORIGIN}/blog/tag/animation/" />`);
    expect(html.indexOf('href="/blog/c/"')).toBeGreaterThan(0);
    expect(html.indexOf('href="/blog/c/"')).toBeLessThan(html.indexOf('href="/blog/b/"'));
    expect(html).not.toContain('href="/blog/a/"');
    expect((html.match(/class="blog-card"/g) ?? []).length).toBe(2);
    expect(ldGraph(html).some((n) => n["@type"] === "CollectionPage")).toBe(true);
  });

  it("總覽頁：只列有文章的 tag、依清單順序、含篇數與說明；頂部列有「標籤」", () => {
    expect(activeTags(list).map((t) => t.name)).toEqual(["選舉", "動畫"]);
    const html = renderTagIndexPage(list);
    expect(html).toContain("<h1>標籤</h1>");
    expect(html.indexOf("#選舉")).toBeLessThan(html.indexOf("#動畫"));
    expect(html).toContain("2 篇");
    expect(html).toContain('href="/blog/tag/animation/"');
    expect(html).not.toContain("#日本雪季");
    expect(html).toContain('<a href="/blog/">文章</a><a href="/blog/tag/">標籤</a>');
  });

  it("seriesLike 側欄：≥2 篇才出現、由舊到新、本篇 aria-current 不連結；非 seriesLike 不出現", () => {
    const one = [mk("s1", "日本雪季", "2026-02-01")];
    expect(renderPostPage(one[0]!, one, pub)).not.toContain("系列：日本雪季");
    const snow = [mk("s3", "日本雪季", "2026-03-01"), mk("s2", "日本雪季, 動畫", "2026-02-01"), mk("s1", "日本雪季", "2026-01-01")];
    const html = renderPostPage(snow[1]!, snow, pub);
    expect(html).toContain("系列：日本雪季");
    const block = /系列：日本雪季<\/p>\s*<ol class="blog-series">([\s\S]*?)<\/ol>/.exec(html)![1]!;
    expect(block).toBe('<li><a href="/blog/s1/">標題s1</a></li><li aria-current="page">標題s2</li><li><a href="/blog/s3/">標題s3</a></li>');
    // 非 seriesLike 的 tag 即使 ≥2 篇也不出現側欄
    expect(renderPostPage(list[0]!, list, pub)).not.toContain("系列：動畫");
  });

  it("seriesLike 側欄放在既有 series 區塊之前", () => {
    const snow = [mk("s2", "日本雪季", "2026-02-01", "series: 某系列\n"), mk("s1", "日本雪季", "2026-01-01", "series: 某系列\n")];
    const html = renderPostPage(snow[0]!, snow, pub);
    expect(html.indexOf("系列：日本雪季")).toBeGreaterThan(0);
    expect(html.indexOf("系列：日本雪季")).toBeLessThan(html.indexOf("系列：某系列"));
  });

  it("slug 不可佔用 /blog/tag/", () => {
    expect(() => mk("tag", "選舉", "2026-01-01")).toThrow(/保留路徑/);
  });

  it("總覽與每個有文章的 tag 頁都登記在 sitemap.xml", () => {
    const sm = read("public/sitemap.xml");
    expect(sm).toContain(`<loc>${ORIGIN}/blog/tag/</loc>`);
    for (const t of activeTags(posts)) expect(sm).toContain(`<loc>${ORIGIN}/blog/tag/${t.slug}/</loc>`);
    expect(read("public/llms.txt")).toContain(`${ORIGIN}/blog/tag/`);
  });
});
