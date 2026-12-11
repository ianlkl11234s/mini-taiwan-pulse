/**
 * /blog 標籤（固定清單）。文章 front matter 的 `tags` 只能用這裡登記的 slug 對應的「名稱」；
 * 清單外的 tag 在建置時失敗（assertKnownTags）。顯示順序即此陣列順序（標籤總覽頁、列表）。
 *
 * 規則：
 * - 新增 tag 前先看現有相近的；預期之後會有第二篇才新增。
 * - 只出現一次的詞放文章 front matter 的 `keywords:`（進 meta keywords，不顯示、不產生頁面）。
 * - seriesLike：這個 tag 同時當「系列」用，文章側欄會多一塊「系列：<名>」依日期由舊到新列出同 tag 的文章（≥2 篇才出現）。
 * - description 寫一句「什麼文章用這個 tag」，會當 tag 頁導言。
 * 標籤頁網址 /blog/tag/<slug>/；改 slug 等於換網址，要在 nginx 加 301。
 */
export interface BlogTag {
  slug: string;
  name: string;
  description: string;
  seriesLike?: boolean;
}

export const BLOG_TAGS: readonly BlogTag[] = [
  { slug: "jp-snow", name: "日本雪季", description: "日本雪場、積雪與雪況的資料與動畫，同一個雪季的系列文章。", seriesLike: true },
  { slug: "election", name: "選舉", description: "選舉相關的資料、活動與開票結果分析。" },
  { slug: "animation", name: "動畫", description: "把資料隨時間變化做成動畫或影片的文章。" },
  { slug: "weather-water", name: "氣象與水文", description: "降雨、積雪、颱風、河川與水庫等氣象與水文資料。" },
  { slug: "satellite", name: "衛星影像", description: "用衛星影像或衛星衍生資料（夜光、建物高度等）做的地圖。" },
  { slug: "abroad", name: "國外", description: "台灣以外國家與地區的資料與比較。" },
  { slug: "region-compare", name: "地區比較", description: "跨縣市、鄉鎮或國家的比較與排名。" },
  { slug: "population", name: "人口", description: "人口分布、密度與日夜人口變化。" },
  { slug: "hexgrid", name: "六角網格", description: "用 H3 等六角網格彙整與呈現的資料。" },
  { slug: "transit", name: "大眾運輸", description: "鐵路、捷運、公車與其他公共運輸的資料與地圖。" },
  { slug: "accessibility", name: "可及性", description: "到某個地點或設施有多遠、多久到得了的分析。" },
  { slug: "roads", name: "道路", description: "道路、公路與道路網的資料與歷史。" },
  { slug: "ships-flights", name: "船舶與航空", description: "船舶 AIS 航跡、航班與航線的資料與地圖。" },
  { slug: "environment", name: "環境與公害", description: "空氣、噪音、異味、光害等環境品質與陳情資料。" },
  { slug: "nature", name: "自然與生態", description: "森林、棲地、公園與樹木等自然與生態資料。" },
  { slug: "energy", name: "能源", description: "發電廠與能源設施的資料與地圖。" },
  { slug: "infrastructure", name: "基礎設施", description: "發電、地下管線等基礎設施的資料與地圖。" },
  { slug: "terrain", name: "地形", description: "地形、等高線與海底地形，以及用地形概念做的地圖。" },
  { slug: "history", name: "歷史", description: "古地圖與歷史資料疊上現在的地圖。" },
  { slug: "data-quality", name: "資料品質", description: "資料缺漏、空值、地理編碼誤差與資料可信度的討論。" },
  { slug: "map-design", name: "地圖設計", description: "投影、版面、視覺表達與地圖本身怎麼設計。" },
  { slug: "ai-tools", name: "AI 與工具", description: "用 AI 協作、外掛與渲染流程做地圖的工具與工作流。" },
  { slug: "devlog", name: "開發日記", description: "Pulse 各主要圖層與功能的開發過程記錄。" },
];

export function tagByName(name: string): BlogTag | undefined {
  return BLOG_TAGS.find((t) => t.name === name);
}
