#!/usr/bin/env node
/**
 * 鄉鎮檔案切檔（方案 B：全台索引＋縣市切片）。純確定性、無損：合回來與原檔 deep-equal，寫檔前必驗。
 *   node scripts/preprocess/split-town-profiles.mjs [--check]
 * 輸入 town_profiles_<TAG>.json（正本，資料端產出，不改）；輸出同資料夾：
 *   town_profiles_<TAG>_index.json       第一次開檔案就抓：題目定義＋368 鄉鎮的名稱、類型、範圍、相似鄉鎮、各題數值（中位數、一般範圍、相似表、選單用）
 *   town_profiles_<縣市5碼>_<TAG>.json   目前鄉鎮所屬縣市：該縣市每個鄉鎮的完整紀錄，原樣搬
 *   town_profiles_<TAG>_schema_ref.json         網站不讀：_schema 的契約說明與來源文字（只為無損保存，不必上線）
 * 還原端：src/territory/townProfileModel.ts 的 unpackIndex。
 */
import { readFileSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

export const TAG = "20261224";
const DIR = join(fileURLToPath(new URL("../..", import.meta.url)), "public/geo/h3_territory");

const SCHEMA_KEEP = ["n_towns", "scores_order", "aspects2_text", "aspects4_names", "aspects6_names", "aspects7_names", "fault_names", "industry_div"];
const INDICATOR_KEEP = ["zh", "en", "ja", "unit", "decimals", "direction", "aux"];
const ASPECT_KEEP = ["zh", "en", "ja", "unit", "unit_en", "unit_ja", "decimals", "kind", "year", "formula", "formula_en", "formula_ja", "ranked"];
const BRIEF = ["co", "tw", "en", "ty", "sim", "bbox"];

const pick = (o, keys) => Object.fromEntries(Object.entries(o).filter(([k]) => keys.includes(k)));
const omit = (o, keys) => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));
const mapObj = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v, k)]));
/** 原檔有 9 個 -0.0（得票率差、海拔）；JSON.stringify 會寫成 0，這裡照原樣留 -0 才算無損（需要 Node 22 以上的 JSON.rawJSON） */
const toJson = (o) => JSON.stringify(o, (_, v) => (Object.is(v, -0) ? JSON.rawJSON("-0") : v));

/** 代號（_ 開頭＝全台檔、/ 開頭＝縣市切片）→ 檔名 */
export const fileName = (name) => (name.startsWith("/") ? `town_profiles_${name.slice(1, 6)}_${TAG}.json` : `town_profiles_${TAG}${name}`);

/** 代號 → 內容 */
export function split({ _schema: S, towns }) {
  const indKeys = Object.keys(S.indicators);
  const brief = mapObj(towns, (t, code) => {
    if (Object.keys(t.ind).join() !== indKeys.join()) throw new Error(`${code} 的 ind key 和 _schema.indicators 不一致`);
    // 數值；[數值]＝有值但不排名；null＝未涵蓋
    return { ...pick(t, BRIEF), val: indKeys.map((k) => { const i = t.ind[k]; return !i ? null : i[1] === null ? [i[0]] : i[0]; }) };
  });
  const out = {
    "_index.json": { _schema: { ...pick(S, SCHEMA_KEEP), indicators: mapObj(S.indicators, (d) => pick(d, INDICATOR_KEEP)), aspects: mapObj(S.aspects, (d) => pick(d, ASPECT_KEEP)) }, towns: brief },
    "_schema_ref.json": { ...omit(S, [...SCHEMA_KEEP, "indicators", "aspects"]), indicators: mapObj(S.indicators, (d) => omit(d, INDICATOR_KEEP)), aspects: mapObj(S.aspects, (d) => omit(d, ASPECT_KEEP)) },
  };
  for (const [code, t] of Object.entries(towns)) (out[`/${code.slice(0, 5)}.json`] ??= { towns: {} }).towns[code] = t;
  return out;
}

/** 合回原檔（無損驗證用）：切片裡就是完整紀錄，_schema 由索引＋ref 補齊 */
export function join2(files) {
  const S = files["_index.json"]._schema, R = files["_schema_ref.json"];
  const both = (a, b) => mapObj(a, (d, k) => ({ ...d, ...b[k] }));
  return {
    _schema: { ...R, ...S, indicators: both(S.indicators, R.indicators), aspects: both(S.aspects, R.aspects) },
    towns: Object.assign({}, ...Object.entries(files).filter(([n]) => n.startsWith("/")).map(([, f]) => f.towns)),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const src = JSON.parse(readFileSync(join(DIR, `town_profiles_${TAG}.json`), "utf8"));
  const text = mapObj(split(src), (o) => toJson(o));
  if (!isDeepStrictEqual(join2(mapObj(text, (s) => JSON.parse(s))), src)) throw new Error("合回後與原檔不同，不寫檔");
  for (const [name, s] of Object.entries(text)) {
    const path = join(DIR, fileName(name));
    if (process.argv.includes("--check")) { if (readFileSync(path, "utf8") !== s) throw new Error(`${path} 與重切結果不同`); }
    else writeFileSync(path, s);
    console.log(name.padEnd(12), Buffer.byteLength(s), "gzip", gzipSync(s, { level: 6 }).length);
  }
  console.log("無損：合回後與原檔 deep-equal");
}
