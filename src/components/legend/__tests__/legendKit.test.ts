import { createElement, Fragment, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DARK_LEGEND, LEGEND_SWATCH, LegendCompactCtx, LegendFillOpacityCtx, LegendNotesDisclosure, LegendNote, LegendThemeCtx, LegendTitle, LIGHT_LEGEND, SwatchDot, SwatchHatch, SwatchSquare, SwatchSteps } from "../legendKit";
import { overlayFillOpacity } from "../../../map/legendLayerOpacity";
import { UrbanDotRow } from "../legendShared";
import { LEGEND_REGISTRY } from "../../LegendPanel";
import { legendKeys } from "../../../data/legendGroups";
import { encodeParamsToOverlay, layerParamsStore } from "../../../state/layerParamsStore";
import { localeStore } from "../../../state/localeStore";
import type { LayerVisibility } from "../../../types";
import { hatchImageData } from "../../../map/mapStyleScale";
import { MEDICAL_POI_TYPES, MEDICAL_POI_PAINT_COLORS, medicalPoiColor } from "../../../data/medicalPOITypes";
import { LAYER_SOURCE_INFO, resolveSourceText } from "../../../data/layerSourceInfo";
import { loadAllPacks } from "../../../countries/packs";

// 全部圖層（含延後載入的國家包，B1 P5）一起驗
await loadAllPacks();

describe("legendKit", () => {
  it("LG-11：標題中文在前、英文小字在後，不轉大寫", () => {
    const html = renderToStaticMarkup(createElement(LegendTitle, { zh: "醫療據點", en: "Medical" }));
    expect(html.indexOf("醫療據點")).toBeLessThan(html.indexOf("Medical"));
    expect(html).not.toMatch(/uppercase|MEDICAL/);
  });

  it("LG-1：點色票 10px，描邊用底圖色（淡色底圖為白）", () => {
    const html = renderToStaticMarkup(createElement(LegendThemeCtx.Provider, { value: LIGHT_LEGEND }, createElement(SwatchDot, { color: "#e53935" })));
    expect(html).toContain(`width:${LEGEND_SWATCH.dot}px`);
    expect(html).toContain("0 0 1px #ffffff");
  });

  it("LG-7：缺值單向斜線、遮蔽交叉斜線；地圖 hatch 圖同樣區分", () => {
    const missing = renderToStaticMarkup(createElement(SwatchHatch, { kind: "missing" }));
    const suppressed = renderToStaticMarkup(createElement(SwatchHatch, { kind: "suppressed" }));
    expect(missing.match(/repeating-linear-gradient/g)).toHaveLength(1);
    expect(suppressed.match(/repeating-linear-gradient/g)).toHaveLength(2);
    const lit = (kind: "missing" | "suppressed") => hatchImageData(kind, true).data.filter((_, i) => i % 4 === 3 && _ > 0).length;
    expect(lit("suppressed")).toBeGreaterThan(lit("missing"));
  });

  it("LG-14：面色票畫「色 × 圖層透明度疊在底圖陸地色」的合成色，加 1px 面板邊框；沒有透明度資訊時維持原色票", () => {
    const render = (alpha: number | null, theme = DARK_LEGEND, el: ReactElement = createElement(SwatchSquare, { color: "#3182bd" })) =>
      renderToStaticMarkup(createElement(LegendThemeCtx.Provider, { value: theme }, createElement(LegendFillOpacityCtx.Provider, { value: alpha }, el)));
    // 稽核像素驗證：#3182bd@0.55 疊暗陸 #292828 → #2d5a7a
    expect(render(0.55)).toContain("background:#2d5a7a");
    expect(render(0.55)).toContain(`1px solid ${DARK_LEGEND.border}`);
    expect(render(0.55)).toContain("opacity:1");
    // 淡底：疊 #f8f8fa
    expect(render(0.55, LIGHT_LEGEND)).not.toContain("background:#3182bd");
    // 透明度很低時仍有邊框可辨位置
    expect(render(0.05)).toContain(`1px solid ${DARK_LEGEND.border}`);
    // 不知道透明度／呼叫端自己指定 opacity／只有外框的面：原畫法
    expect(render(null)).toContain("background:#3182bd");
    expect(render(0.55, DARK_LEGEND, createElement(SwatchSquare, { color: "#3182bd", opacity: 0.6 }))).toContain("background:#3182bd");
    expect(render(0.55, DARK_LEGEND, createElement(SwatchSquare, { color: "#3182bd", outline: true }))).toContain("2px solid #3182bd");
    const steps = render(0.55, DARK_LEGEND, createElement(SwatchSteps, { colors: ["#3182bd", "#08519c"] }));
    expect(steps).toContain("background:#2d5a7a");
    expect(steps).not.toContain("#08519c");
  });

  it("LG-14：圖層透明度與地圖同一路徑求值（fill-opacity 數值，隨滑桿變）", () => {
    const base = encodeParamsToOverlay(layerParamsStore.getAll());
    const def = overlayFillOpacity("aviationNoiseZones", true, base);
    expect(def).toBeGreaterThan(0);
    const lower = overlayFillOpacity("aviationNoiseZones", true, { ...base, aviationNoiseZonesOpacity: 0.2 });
    expect(lower).toBeLessThan(def!);
    expect(overlayFillOpacity("notAnOverlayKey", true, base)).toBeUndefined();
  });

  it("LG-14：滑桿拉到 0 回 0（不當查不到）；不論參數都是 0 的點擊用面仍查不到", () => {
    const base = encodeParamsToOverlay(layerParamsStore.getAll());
    // 切到面模式（V-5 點／面切換；哪個索引是面不寫死）
    const polyIdx = [0, 1, 2].find((i) => overlayFillOpacity("lakesPondsOsm", true, { ...base, lakesPondsOsmDisplayModeIdx: i }) !== undefined);
    expect(polyIdx).toBeDefined();
    expect(overlayFillOpacity("lakesPondsOsm", true, { ...base, lakesPondsOsmDisplayModeIdx: polyIdx!, lakesPondsOsmOpacity: 0 })).toBe(0);
    expect(overlayFillOpacity("countyBoundary", true, base)).toBeUndefined();
  });

  it("LG-14：只認目前畫著的面（V-5 點模式時面隱藏 → 不合成）", () => {
    const base = encodeParamsToOverlay(layerParamsStore.getAll());
    const modes = [0, 1, 2].map((i) => overlayFillOpacity("cemeteryOsm", true, { ...base, cemeteryOsmDisplayModeIdx: i }));
    expect(modes.filter((v) => v === undefined).length).toBeGreaterThan(0);
    expect(modes.filter((v) => v !== undefined).length).toBe(1);
  });

  it("LG-9：compact 時註記不顯示", () => {
    const note = createElement(LegendNote, null, "來源：內政部");
    expect(renderToStaticMarkup(note)).toContain("來源：內政部");
    expect(renderToStaticMarkup(createElement(LegendCompactCtx.Provider, { value: true }, note))).toBe("");
  });
});

describe("LegendNotesDisclosure", () => {
  const disclosure = () => createElement(LegendNotesDisclosure, { resetKey: "k", children: createElement(LegendNote, null, "位置限制") });
  it("一般模式顯示「說明」按鈕", () => {
    expect(renderToStaticMarkup(disclosure())).toContain("<button");
  });
  it("compact（停靠 popup 開著）時註記不顯示，按鈕也不顯示，不留空的說明", () => {
    expect(renderToStaticMarkup(createElement(LegendCompactCtx.Provider, { value: true }, disclosure()))).toBe("");
  });
});

describe("LegendPanel 收斂 ratchet", () => {
  // 標題不手寫 letterSpacing: 1、手寫色票尺寸只能減少：改由 ESLint
  // pulse/legend-no-letter-spacing、legend-no-hand-sized-swatch 檢查（既有違規記在 eslint-suppressions.json）。
  it("R4 A 類圖例以對應 geometry 的 legendKit 色票渲染", () => {
    const html = (id: string) => {
      const entry = LEGEND_REGISTRY.find((e) => e.id === id);
      expect(entry, id).toBeDefined();
      const visibility = Object.fromEntries(legendKeys(id).map((k) => [k, true])) as unknown as LayerVisibility;
      return renderToStaticMarkup(createElement(Fragment, null, entry!.render({ visibility, overlayParams: encodeParamsToOverlay(layerParamsStore.getAll()), isDark: true, i18n: localeStore.getSnapshot() })));
    };
    const dots = (markup: string) => markup.split(`width:${LEGEND_SWATCH.dot}px;height:${LEGEND_SWATCH.dot}px`).length - 1;
    const squares = (markup: string) => markup.split(`width:${LEGEND_SWATCH.square.width}px;height:${LEGEND_SWATCH.square.height}px`).length - 1;
    const lines = (markup: string) => markup.split("<line ").length - 1;
    // 線圖層（道路、橋梁承載物）用線色票
    for (const id of ["osmRoadDrive", "osmBridgeCarriers"]) {
      const markup = html(id);
      expect(lines(markup), id).toBeGreaterThan(1);
      expect(dots(markup) + squares(markup), id).toBe(0);
    }
    // 點圖層（消火栓、噪音稽查、聲音照相）用點色票
    for (const id of ["fireHydrants", "noiseEnforcementEvents", "soundCameraLocations"]) {
      const markup = html(id);
      expect(dots(markup), id).toBeGreaterThan(1);
      expect(lines(markup) + squares(markup), id).toBe(0);
    }
    // 都市開放空間共用列：square 切面色票，否則點
    expect(squares(renderToStaticMarkup(createElement(UrbanDotRow, { color: "#22c55e", label: "公園", square: true })))).toBe(1);
    expect(dots(renderToStaticMarkup(createElement(UrbanDotRow, { color: "#22c55e", label: "行道樹" })))).toBe(1);
  });

  it("R4 K-1：醫療圖例與 paint 共用暗／淡主色常數", () => {
    for (const item of MEDICAL_POI_TYPES) {
      expect(medicalPoiColor(item.id, true)).toBe(MEDICAL_POI_PAINT_COLORS[item.id].dark);
      expect(medicalPoiColor(item.id, false)).toBe(MEDICAL_POI_PAINT_COLORS[item.id].light);
    }
  });

  it("使用限制（4-1 a）：有 restrictions 的圖層，圖例顯示共用短標（可點開全文）、全文在 title", () => {
    const i18n = localeStore.getSnapshot();
    const keys = Object.keys(LAYER_SOURCE_INFO).filter((k) => LAYER_SOURCE_INFO[k]!.restrictions?.length);
    expect(keys.length).toBeGreaterThan(0);
    for (const key of keys) {
      const entry = LEGEND_REGISTRY.find((e) => legendKeys(e.id).includes(key as keyof LayerVisibility));
      expect(entry, key).toBeDefined();
      const visibility = { [key]: true } as unknown as LayerVisibility;
      const html = renderToStaticMarkup(createElement(Fragment, null, entry!.render({ visibility, overlayParams: encodeParamsToOverlay(layerParamsStore.getAll()), isDark: true, i18n })));
      expect(html, key).toContain('aria-expanded="false"');
      for (const r of LAYER_SOURCE_INFO[key]!.restrictions!) {
        expect(html, key).toContain(i18n.t(`legend.restriction.${r.kind}` as never));
        const full = resolveSourceText(r.text, i18n).slice(0, 12).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
        expect(html, key).toContain(full);
      }
    }
  });
});
