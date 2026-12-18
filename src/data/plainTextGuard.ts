/**
 * 讀者看得到的文字不可夾帶的技術字眼：圖層說明（manifest `description`、`upstream.processingText`）、
 * 圖例（標題、分類、註腳）、「說明・來源」的固定備註，以及統計說明的英日文譯文。
 * 守門測試：`src/data/__tests__/plainText.test.ts`、`plainTextLegend.test.ts`。
 *
 * 判準刻意不抓「大寫開頭的駝峰字」：OpenStreetMap、BD TOPO 這類專有名詞是讀者需要的來源名。
 * 小寫開頭的駝峰字多半是程式識別字（圖層 key、欄位名），單位、品牌與官方縮寫寫在 PLAIN_TEXT_ALLOWED_CAMEL。
 *
 * 依語言分三組（站主 2026-12-17 拍板英日文也要白話）：
 * - 中文：全部規則。
 * - 英文：整句英文本來就是正文，不擋；「Green = D」這類圖例說明用的等號、true／buffer 這類一般英文字也不擋。
 *   仍擋 OSM 標籤、縮放級數、檔名、底線識別字、程式路徑與純程式術語。
 * - 日文：同中文，但不擋整句英文（官方名稱、署名照原文）。
 */
export type PlainTextLang = "zh" | "en" | "ja";

export const PLAIN_TEXT_ALLOWED_CAMEL: ReadonlySet<string> = new Set([
  "kV", "kW", "kWh", "MWh", "dB", "pH", "nW", "iOcean", "iTaiwan", "oTENTik", "eBird", "iNaturalist",
  // 官方縮寫與專有名詞：環境 DNA、電子飛航指南、愛爾蘭提議中的自然遺產區、邊界資料集名稱
  "eDNA", "eAIP", "pNHA", "pNHAs", "geoBoundaries", "swissTLMRegio",
]);

/** OSM 標籤的鍵（amenity=hospital 這類寫法讀者看不懂；改寫成「醫院」）。 */
const OSM_TAG = /\b(?:amenity|highway|landuse|railway|route|power|waterway|man_made|leisure|natural|tourism|shop|building|boundary|place|historic|aeroway|seamark|office|healthcare|emergency|military|barrier|craft|public_transport|sport|toll|piste|aerialway|water|wetland|protect_class|operator|denomination|religion|cuisine|site)(?::[a-z_]+)?\s*[=＝]/;

type Rule = readonly [name: string, re: RegExp, langs: readonly PlainTextLang[]];
const ALL: readonly PlainTextLang[] = ["zh", "en", "ja"];
const ZH_JA: readonly PlainTextLang[] = ["zh", "ja"];

const RULES: readonly Rule[] = [
  ["底線識別字", /\b[A-Za-z][A-Za-z0-9]*_[A-Za-z0-9_]+\b/, ALL],
  ["副檔名", /\.(?:py|ts|tsx|js|mjs|json|geojson|pmtiles|csv|parquet|gpkg|shp|zip|sql|tiff?|xml|ya?ml|md)\b/i, ALL],
  // 路徑要有下一層斜線（public/data/…）；「public/private」這類並列字不算
  ["程式路徑", /\b(?:pipelines|scripts|src|docs|public|output)\/[\w.-]+\/|taipei-gis-analytics/, ALL],
  ["程式路徑", /\banalytics\b/, ZH_JA],
  // 縮放級數：z8、z7–14、z12+、縮放 8 級、zoom 10、ズーム 8；讀者看不到目前縮放級數，改寫成「放大後」「拉遠時」
  ["縮放級數", /PMTiles|\bz\d{1,2}(?![\dA-Za-z])|\b(?:min|max)zoom\b|縮放\s*\d|放大(?:到|至)\s*(?:約\s*)?\d|\b[Zz]oom\s*(?:level\s*)?\d|ズーム\s*\d/, ALL],
  ["OSM 標籤", OSM_TAG, ALL],
  ["程式術語", /\b(?:bbox|GeoJSON|RPC|SQL|EPSG|tippecanoe|ogr2ogr|null)\b/, ALL],
  ["程式術語", /\b(?:centroid|dissolve|buffer|fallback|true|false)\b/, ZH_JA],
  // 數字或地名之間的「→」（2024 年 77 → 2025 年 124、台西→臺西）讀者看得懂；
  // 擋的是貼著英文的流程箭頭（GeoJSON → PMTiles）與 ASCII 箭頭。英文的「Low → High」是正常寫法，只擋 ASCII 箭頭。
  ["流程箭頭", /[A-Za-z][^→\s]{0,3}\s*→|→\s*[A-Za-z]|->|=>/, ZH_JA],
  ["流程箭頭", /->|=>/, ["en"]],
  ["欄位運算式", /\b[A-Za-z_][A-Za-z0-9_]*\s*(?:==|!=|>=|<=|=)\s*["'A-Za-z0-9]/, ZH_JA],
  ["欄位運算式", /\b[a-z_]+(?:==|!=|>=|<=|=)[a-z_"']/, ["en"]],
  ["整句英文", /(?:\b[A-Za-z]{2,}\b[ ,;:]+){6,}/, ["zh"]],
];

const LOWER_CAMEL = /\b[a-z]+[A-Z][A-Za-z]*\b/g;

/**
 * 「整句英文」不檢查的部分（spec §5.3：授權要求照原文標示的署名不可改寫）：
 * © 開頭的版權行、OGL 的「Contains … licensed under …」署名、「署名：」之後的指定署名句、
 * 「… via Geoportal Philippines」這類來源機關全名，以及「」裡的官方出版品標題。
 */
const VERBATIM = /©[^。；]*|Contains [^。；]*?licen[cs]ed under[^。；]*|署名：[^。；]*|[A-Z][A-Za-z ,&.'-]* via Geoportal Philippines|「[^」]*」/g;

/** 回傳命中的規則與命中字串；空陣列＝可以給讀者看。`lang` 預設中文。 */
export function technicalTerms(text: string, lang: PlainTextLang = "zh"): string[] {
  const hits = RULES.flatMap(([name, re, langs]) => {
    if (!langs.includes(lang)) return [];
    const m = (name === "整句英文" ? text.replace(VERBATIM, "") : text).match(re);
    return m ? [`${name}「${m[0]}」`] : [];
  });
  for (const word of text.match(LOWER_CAMEL) ?? []) {
    if (!PLAIN_TEXT_ALLOWED_CAMEL.has(word)) { hits.push(`小寫駝峰「${word}」`); break; }
  }
  return hits;
}
