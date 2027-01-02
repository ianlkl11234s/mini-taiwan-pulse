import { afterEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StartCard } from "../StartCard";
import { START_QUESTIONS, readStartCardDismissed, saveStartCardDismissed, startQuestionNeedsLive } from "../../lib/startCard";
import { LAYER_MANIFEST } from "../../data/layerManifest";
import { GATED_LAYERS } from "../sidebar/layerCatalog";

afterEach(() => vi.unstubAllGlobals());

describe("首頁起點卡（§5.48）", () => {
  it("三個問題都對應公開的台灣圖層", () => {
    for (const { layer } of START_QUESTIONS) {
      expect(LAYER_MANIFEST[layer].country).toBe("TW");
      expect(GATED_LAYERS.has(layer)).toBe(false);
    }
  });
  it("問「現在」的題目要把時間軸切回即時", () => {
    for (const { layer } of START_QUESTIONS) expect(startQuestionNeedsLive(layer)).toBe(true);
  });
  it("畫出標題、三個問題與關閉鈕", () => {
    const html = renderToStaticMarkup(createElement(StartCard, { onPick: () => {}, onClose: () => {} }));
    for (const text of ["看見台灣現在的樣子", "現在哪裡在下雨？", "天上有哪些飛機？", "最近哪裡有地震？", 'aria-label="關閉"']) expect(html).toContain(text);
  });
  it("關掉後記住；儲存空間不能用時不報錯", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) });
    expect(readStartCardDismissed()).toBe(false);
    saveStartCardDismissed();
    expect(readStartCardDismissed()).toBe(true);
    vi.stubGlobal("localStorage", { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } });
    expect(readStartCardDismissed()).toBe(false);
    expect(() => saveStartCardDismissed()).not.toThrow();
  });
});
