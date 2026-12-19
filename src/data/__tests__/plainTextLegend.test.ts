/**
 * 圖例、「說明・來源」固定備註與統計說明譯文是白話（2026-12-17 站主拍板：英日文與圖例也要白話）。
 *
 * - 圖例：LEGEND_REGISTRY 每一筆在中、英、日三種語系各畫一次（所有圖層開啟、參數用預設值），取畫出來的文字。
 *   只看得到預設狀態的分支；要切參數才出現的文字不在掃描範圍。
 * - 「說明・來源」的固定備註：getLayerNotes 依語系解析後的文字。
 * - 統計說明（配方 disclosure）的英日文譯文：`enums.statDisclosure` 的值（key 是中文原句，不檢查也不改）。
 *
 * 每段依自己的語言套規則：中文語系裡沒有中日文字的段落（雙語標題、來源原名）用英文規則。
 * 判準見 `src/data/plainTextGuard.ts`。
 */
import { readFileSync } from "node:fs";
import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { loadAllPacks } from "../../countries/packs";
import { LEGEND_REGISTRY } from "../../components/LegendPanel";
import { localeStore } from "../../state/localeStore";
import { LAYER_MANIFEST } from "../layerManifest";
import { getLayerNotes, resolveSourceText } from "../layerSourceInfo";
import { technicalTerms, type PlainTextLang } from "../plainTextGuard";

// 伺服端渲染沒有 getServerSnapshot 的 store 會丟錯；測試裡直接用 client snapshot
vi.mock("react", async (importOriginal) => {
  const react = await importOriginal<typeof import("react")>();
  const useSyncExternalStore = ((subscribe, getSnapshot, getServerSnapshot) =>
    react.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot ?? getSnapshot)) as typeof react.useSyncExternalStore;
  return { ...react, useSyncExternalStore, default: { ...react, useSyncExternalStore } };
});

await loadAllPacks();

const LOCALES = [["zh-TW", "zh"], ["en", "en"], ["ja", "ja"]] as const;
const CJK = /[\u3040-\u30ff\u4e00-\u9fff]/;
const allOn = new Proxy({}, { get: () => true }) as never;

function segments(text: string): string[] {
  return text.split(/\n|(?<=[。；;])|(?<=\.)\s/).map((s) => s.trim()).filter(Boolean);
}

function check(problems: string[], lang: PlainTextLang, where: string, text: string) {
  for (const seg of segments(text)) {
    const hits = technicalTerms(seg, CJK.test(seg) ? lang : "en");
    if (hits.length) problems.push(`${where}：${hits.join("、")}｜${seg.slice(0, 80)}`);
  }
}

function legendText(html: string): string {
  return html.replace(/<style[\s\S]*?<\/style>/g, "\n").replace(/<[^>]+>/g, "\n")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#x27;/g, "'");
}

describe("圖例、固定備註與統計說明譯文是白話", () => {
  it.each(LOCALES)("%s 圖例與固定備註不含技術字眼", async (locale, lang) => {
    await localeStore.ready(locale);
    localeStore.set(locale);
    const i18n = localeStore.getSnapshot();
    const problems: string[] = [];
    for (const entry of LEGEND_REGISTRY) {
      const html = renderToStaticMarkup(createElement(Fragment, null, entry.render({ visibility: allOn, overlayParams: {}, isDark: true, i18n })));
      check(problems, lang, `圖例 ${entry.id}`, legendText(html));
    }
    for (const [key, e] of Object.entries(LAYER_MANIFEST as Record<string, { section: unknown }>)) {
      if (e.section === null) continue;
      for (const note of getLayerNotes(key)) check(problems, lang, `備註 ${key}`, resolveSourceText(note, i18n));
    }
    localeStore.set("zh-TW");
    expect([...new Set(problems)], `${locale} 讀者看得到的文字含技術字眼`).toEqual([]);
  }, 120_000);

  it.each([["en", "en"], ["ja", "ja"]] as const)("%s 統計說明譯文不含技術字眼", (locale, lang) => {
    const table = JSON.parse(readFileSync(new URL(`../../i18n/locales/${locale}/enums.statDisclosure.json`, import.meta.url), "utf8")) as Record<string, string>;
    const problems: string[] = [];
    for (const [key, value] of Object.entries(table)) check(problems, lang, key.slice(0, 40), value);
    expect(problems).toEqual([]);
  });
});
