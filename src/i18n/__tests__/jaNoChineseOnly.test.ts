/**
 * 日文介面的圖例與設定面板選項不露出中文（2026-12-18 站主拍板：日文沒翻的一起補）。
 *
 * 判準：日文不用的繁體字形（與、區、點、臺、縣、圖、發、鐵、醫、學、氣…）與中文虛詞（這、們、沒）；「裡」日文地名也用（苑裡），不算，
 * 或中文全形逗號「，」。日文與中文同形的詞（大学、空港以外的「国道」等）不算。
 * 圖例：LEGEND_REGISTRY 每一筆以日文、所有圖層開啟、預設參數畫一次（與 plainTextLegend 相同）。
 * 選項：每個圖層的下拉與多選（含切換的選項組）經 `paramOptionLabel` 在日文下的文字。
 */
import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { loadAllPacks } from "../../countries/packs";
import { LEGEND_REGISTRY } from "../../components/LegendPanel";
import { localeStore } from "../../state/localeStore";
import { LAYER_MANIFEST } from "../../data/layerManifest";
import { getParamsSpec, type LayerParamSpec, type ParamSelectOption } from "../../data/layerParamsSpec";
import { paramOptionLabel } from "../paramText";

vi.mock("react", async (importOriginal) => {
  const react = await importOriginal<typeof import("react")>();
  const useSyncExternalStore = ((subscribe, getSnapshot, getServerSnapshot) =>
    react.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot ?? getSnapshot)) as typeof react.useSyncExternalStore;
  return { ...react, useSyncExternalStore, default: { ...react, useSyncExternalStore } };
});

await loadAllPacks();

/** 日文不用的繁體字形與中文虛詞 */
const ZH_ONLY = /[與區點臺縣鄉總處觀圖將會變號廣發鐵價畫邊舊應擇顯讓證經營體關來國對錄條從劃灣濕礦戶歷醫藥學氣黨雙蟲屬檢濟壓燈樂圍溫參傳實寫帶這們沒嗎]|，/u;
/** 三語共用的原文出處署名（不分語系的同一字串），日文介面照原文 */
const ALLOW = new Set<string>([
  "© DLR／Airbus，Copernicus DEM GLO-90（ESA／EU）",
  "© DLR／Airbus，Copernicus DEM GLO-90（ESA／EU，AWS Open Data）",
  "© OCHA COD-AB Thailand（RTSD，HDX，CC BY-IGO）",
]);

const allOn = new Proxy({}, { get: () => true }) as never;

function legendText(html: string): string[] {
  return html.replace(/<style[\s\S]*?<\/style>/g, "\n").replace(/<[^>]+>/g, "\n")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#x27;/g, "'")
    .split("\n").map((s) => s.trim()).filter(Boolean);
}

function optionSets(s: LayerParamSpec): ParamSelectOption[][] {
  if (s.kind === "multiSelect") return [s.options];
  if (s.kind !== "select") return [];
  return [s.options, ...Object.values(s.optionsByParam?.byValue ?? {})];
}

describe("日文介面不露出中文", () => {
  it("圖例與設定選項不含日文不用的字形", async () => {
    await localeStore.ready("ja");
    localeStore.set("ja");
    const i18n = localeStore.getSnapshot();
    const hits = new Set<string>();
    for (const entry of LEGEND_REGISTRY) {
      const html = renderToStaticMarkup(createElement(Fragment, null, entry.render({ visibility: allOn, overlayParams: {}, isDark: true, i18n })));
      for (const seg of legendText(html)) if (ZH_ONLY.test(seg) && !ALLOW.has(seg)) hits.add(`圖例 ${entry.id}：${seg.slice(0, 60)}`);
    }
    for (const key of Object.keys(LAYER_MANIFEST)) {
      for (const s of getParamsSpec(key) ?? []) {
        for (const set of optionSets(s)) for (const o of set) {
          const shown = paramOptionLabel(o.label, o.localize, i18n, key);
          if (ZH_ONLY.test(shown) && !ALLOW.has(shown)) hits.add(`選項 ${key}：${shown}`);
        }
      }
    }
    expect([...hits].sort()).toEqual([]);
  }, 120_000);
});
