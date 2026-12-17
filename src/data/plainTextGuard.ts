/**
 * 讀者看得到的圖層說明（manifest `description`、`upstream.processingText`）不可夾帶的技術字眼。
 * 守門測試：`src/data/__tests__/plainText.test.ts`。
 *
 * 判準刻意不抓「大寫開頭的駝峰字」：OpenStreetMap、BD TOPO 這類專有名詞是讀者需要的來源名。
 * 小寫開頭的駝峰字多半是程式識別字（圖層 key、欄位名），單位與品牌寫在 PLAIN_TEXT_ALLOWED_CAMEL。
 */
export const PLAIN_TEXT_ALLOWED_CAMEL: ReadonlySet<string> = new Set([
  "kV", "kW", "kWh", "MWh", "dB", "pH", "iOcean", "iTaiwan", "oTENTik", "eBird", "iNaturalist",
]);

const RULES: readonly (readonly [string, RegExp])[] = [
  ["底線識別字", /\b[A-Za-z][A-Za-z0-9]*_[A-Za-z0-9_]+\b/],
  ["副檔名", /\.(?:py|ts|tsx|js|mjs|json|geojson|pmtiles|csv|parquet|gpkg|shp|zip|sql|tiff?|xml|ya?ml|md)\b/i],
  ["程式路徑", /\b(?:pipelines|scripts|src|docs|public|output)\/|taipei-gis-analytics|\banalytics\b/],
  ["縮放級數", /PMTiles|\bz\d{1,2}\s*(?:[–\-~～]\s*z?\d{1,2}|起|以上|以下|\+)|\b(?:min|max)zoom\b/i],
  ["程式術語", /\b(?:bbox|GeoJSON|RPC|SQL|EPSG|tippecanoe|ogr2ogr|centroid|dissolve|buffer|fallback|null|true|false)\b/],
  // 數字或地名之間的「→」（2024 年 77 → 2025 年 124、台西→臺西）讀者看得懂；
  // 擋的是貼著英文的流程箭頭（GeoJSON → PMTiles）與 ASCII 箭頭
  ["流程箭頭", /[A-Za-z][^→\s]{0,3}\s*→|→\s*[A-Za-z]|->|=>/],
  ["欄位運算式", /\b[A-Za-z_][A-Za-z0-9_]*\s*(?:==|!=|>=|<=|=)\s*["'A-Za-z0-9]/],
  ["整句英文", /(?:\b[A-Za-z]{2,}\b[ ,;:]+){6,}/],
];

const LOWER_CAMEL = /\b[a-z]+[A-Z][A-Za-z]*\b/g;

/**
 * 「整句英文」不檢查的部分（spec §5.3：授權要求照原文標示的署名不可改寫）：
 * © 開頭的版權行、OGL 的「Contains … licensed under …」署名，以及「」裡的官方出版品標題。
 */
const VERBATIM = /©[^。；]*|Contains [^。；]*?licen[cs]ed under[^。；]*|「[^」]*」/g;

/** 回傳命中的規則與命中字串；空陣列＝可以給讀者看。 */
export function technicalTerms(text: string): string[] {
  const hits = RULES.flatMap(([name, re]) => {
    const m = (name === "整句英文" ? text.replace(VERBATIM, "") : text).match(re);
    return m ? [`${name}「${m[0]}」`] : [];
  });
  for (const word of text.match(LOWER_CAMEL) ?? []) {
    if (!PLAIN_TEXT_ALLOWED_CAMEL.has(word)) { hits.push(`小寫駝峰「${word}」`); break; }
  }
  return hits;
}
