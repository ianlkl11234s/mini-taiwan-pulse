/**
 * 設定面板的分類選項在英日文介面用各國圖層規格已寫好的英日文（2026-12-18 站主拍板甲案）。
 *
 * 選項的 `label` 永遠是中文（Agent、黃金快照讀這個）；各國規格的 `{ zh, en, ja }` 經 `l3Option` 掛在選項上，
 * 面板經 `paramOptionLabel` 先取它，再查 params.json，最後才顯示中文。
 *
 * - 逐一列出每個圖層的下拉與多選選項（含依其他參數切換的選項組、預設值下隱藏的控件）：
 *   各國規格有英文的，英文面板不得顯示中文；有日文的，日文面板就顯示那份日文。
 * - 實際面板路徑（buildParamControls）也要用到同一份文字；不傳 i18n 時選項不帶 `localize`。
 * - 原始碼不得再把 `{ zh, en, ja }` 只取 `.label.zh` 做成選項（那會丟掉英日文）。
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadAllPacks } from "../../countries/packs";
import { getParamsSpec, type LayerParamSpec, type ParamSelectOption } from "../../data/layerParamsSpec";
import { LAYER_MANIFEST } from "../../data/layerManifest";
import { paramOptionLabel } from "../../i18n/paramText";
import { buildParamControls } from "../layerParamsControls";
import { localeStore } from "../localeStore";

await loadAllPacks();

const CJK = /[㐀-鿿]/u;
const LOCALES = ["en", "ja"] as const;

/** 一個控件的所有選項組：固定選項＋依其他參數切換的每一組 */
function optionSets(s: LayerParamSpec): ParamSelectOption[][] {
  if (s.kind === "multiSelect") return [s.options];
  if (s.kind !== "select") return [];
  return [s.options, ...Object.values(s.optionsByParam?.byValue ?? {})];
}

function allOptions(): { key: string; country: string; option: ParamSelectOption }[] {
  const out: { key: string; country: string; option: ParamSelectOption }[] = [];
  for (const [key, entry] of Object.entries(LAYER_MANIFEST)) {
    for (const s of getParamsSpec(key) ?? []) {
      for (const set of optionSets(s)) for (const option of set) out.push({ key, country: String((entry as { country?: string }).country ?? "TW"), option });
    }
  }
  return out;
}

describe("設定面板選項用各國規格的英日文", () => {
  it.each(LOCALES)("%s：各國規格有譯文的選項，面板不顯示中文", async (locale) => {
    await localeStore.ready(locale);
    localeStore.set(locale);
    const i18n = localeStore.getSnapshot();
    const options = allOptions();
    const withL3 = options.filter(({ option }) => option.localize);
    expect(withL3.length, "應有各國三語選項").toBeGreaterThan(500);
    const leaks: string[] = [];
    for (const { key, option } of withL3) {
      const own = option.localize!(i18n);
      const shown = paramOptionLabel(option.label, option.localize, i18n, key);
      if (locale === "en" && !CJK.test(own) && CJK.test(shown)) leaks.push(`${key}: ${option.label} → ${shown}`);
      if (locale === "ja" && own && own !== option.label && shown !== own) leaks.push(`${key}: ${option.label} → ${shown}（規格：${own}）`);
    }
    expect(leaks).toEqual([]);

    // 盤點輸出（PARAMS_I18N_OUT 有設才寫）：仍是中文的選項，分國；最後一欄是只查 params.json 時的文字（改前）
    const outPath = process.env.PARAMS_I18N_OUT;
    if (outPath) {
      const { writeFileSync } = await import("node:fs");
      const rows = options.map(({ key, country, option }) => [locale, country, key, option.label, paramOptionLabel(option.label, option.localize, i18n, key), option.localize ? "l3" : "-", paramOptionLabel(option.label, undefined, i18n, key)].join("\t"));
      writeFileSync(`${outPath}.${locale}.tsv`, rows.join("\n"));
    }
  });

  it.each(LOCALES)("%s：實際面板（buildParamControls）用同一份文字", async (locale) => {
    await localeStore.ready(locale);
    localeStore.set(locale);
    const i18n = localeStore.getSnapshot();
    const mismatched: string[] = [];
    for (const key of Object.keys(LAYER_MANIFEST)) {
      const spec = getParamsSpec(key);
      if (!spec?.some((s) => s.kind === "multiSelect" && s.options.some((o) => o.localize))) continue;
      for (const control of buildParamControls(key, undefined, i18n) ?? []) {
        if (control.type !== "multiSelect") continue;
        const s = spec.find((x) => x.kind === "multiSelect" && x.options.length === control.options.length && x.options.every((o, i) => o.value === control.options[i]!.value));
        if (!s || s.kind !== "multiSelect") continue;
        s.options.forEach((o, i) => {
          const want = paramOptionLabel(o.label, o.localize, i18n, key);
          if (control.options[i]!.label !== want) mismatched.push(`${key}: ${control.options[i]!.label} ≠ ${want}`);
        });
      }
    }
    expect(mismatched).toEqual([]);
  });

  it("不傳 i18n（Agent、黃金快照）時選項不帶 localize", () => {
    const leaked: string[] = [];
    for (const key of Object.keys(LAYER_MANIFEST)) {
      for (const control of buildParamControls(key) ?? []) {
        if ("options" in control && Array.isArray(control.options) && control.options.some((o) => typeof o === "object" && o && "localize" in o)) leaked.push(key);
      }
    }
    expect(leaked).toEqual([]);
  });

  it("原始碼不把三語文字只取 .label.zh 做成選項", () => {
    const root = join(__dirname, "..", "..");
    const bad: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        if (statSync(full).isDirectory()) { if (name !== "__tests__" && name !== "locales") walk(full); continue; }
        if (!/\.tsx?$/.test(name)) continue;
        readFileSync(full, "utf8").split("\n").forEach((line, i) => {
          if (/\{ (value: [\w.]+, label: [\w.]+\.label\.zh|label: [\w.]+\.label\.zh, value: [\w.]+) \}/.test(line)) bad.push(`${full.slice(root.length + 1)}:${i + 1}`);
        });
      }
    };
    walk(root);
    expect(bad, "改用 intlLayerShared 的 l3Option(value, label)").toEqual([]);
  });
});
