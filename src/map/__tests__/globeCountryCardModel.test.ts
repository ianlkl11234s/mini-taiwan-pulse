import { describe, expect, it } from "vitest";
import { COUNTRIES, countryDef, type CountryCode } from "../../constants/countries";
import { COUNTRY_HIGHLIGHTS } from "../../constants/countryHighlights";
import { GATED_LAYERS, RELEASE_HOLD_LAYERS } from "../../components/sidebar/layerCatalog";
import { countryLayerKeys, countryLayerThemes } from "../../components/sidebar/layerPanels";
import { countryLayerCounts } from "../../components/sidebar/countryLayerCounts";
import { GLOBE_CARD_MAX_HIGHLIGHTS, GLOBE_CARD_MAX_THEMES, globeCardHighlights, globeCardModel } from "../globeCountryCardModel";

const codes = COUNTRIES.map((c) => c.code);

describe("代表圖層清單（§5.47 第二階段）", () => {
  it.each(Object.entries(COUNTRY_HIGHLIGHTS))("%s：每個 key 都屬於該國、不是站主限定、不是暫緩上線", (code, keys) => {
    const own = new Set<string>(countryLayerKeys(code as CountryCode));
    expect(keys!.length).toBeLessThanOrEqual(GLOBE_CARD_MAX_HIGHLIGHTS);
    for (const { key } of keys!) {
      expect(own.has(key), `${key} 不在 ${code} 主題樹`).toBe(true);
      expect(GATED_LAYERS.has(key), `${key} 是站主限定`).toBe(false);
      expect(RELEASE_HOLD_LAYERS.has(key), `${key} 暫緩上線`).toBe(false);
    }
  });

  it.each(codes)("%s：非站主拿到的代表圖層都看得到、屬於該國、最多 3 層", (code) => {
    const own = new Set<string>(countryLayerKeys(code));
    for (const isOwner of [false, true]) {
      const list = globeCardHighlights(code, isOwner);
      expect(list.length).toBeLessThanOrEqual(GLOBE_CARD_MAX_HIGHLIGHTS);
      for (const { layer } of list) {
        expect(own.has(layer.key)).toBe(true);
        expect(RELEASE_HOLD_LAYERS.has(layer.key)).toBe(false);
        if (!isOwner) expect(GATED_LAYERS.has(layer.key)).toBe(false);
      }
    }
  });

  it.each(Object.entries(COUNTRY_HIGHLIGHTS))("%s：帶 camera 的項目比國家預設鏡頭近、中心在該國國界框內", (code, items) => {
    const def = countryDef(code as CountryCode);
    for (const { key, camera } of items!) {
      if (!camera) continue;
      expect(camera.zoom, `${key} 的 zoom 不比預設鏡頭近，不必帶 camera`).toBeGreaterThan(def.camera.zoom);
      const [lng, lat] = camera.center;
      const inside = def.bboxes.some(([w, s, e, n]) => lng >= w && lng <= e && lat >= s && lat <= n);
      expect(inside, `${key} 的 center 不在 ${code} 國界框內`).toBe(true);
    }
  });

  it("沒指定的國家取最大主題的前 3 層（主題樹順序）", () => {
    const unlisted = codes.filter((code) => !COUNTRY_HIGHLIGHTS[code]);
    expect(unlisted.length).toBeGreaterThan(0);
    for (const code of unlisted) {
      const list = globeCardHighlights(code, false);
      if (list.length === 0) continue;
      const theme = countryLayerThemes(code).find((t) => t.groups.some((g) => g.layers.some((l) => l.key === list[0]!.layer.key)))!;
      const order = theme.groups.flatMap((g) => g.layers.map((l) => l.key));
      const idx = list.map((l) => order.indexOf(l.layer.key));
      expect(idx).toEqual([...idx].sort((a, b) => a - b));
    }
  });
});

describe("國家卡內容", () => {
  it.each(codes)("%s：圖層數與選單同一口徑、主題依層數排序最多 6 個", (code) => {
    for (const isOwner of [false, true]) {
      const model = globeCardModel(code, isOwner);
      expect(model.layerCount).toBe(countryLayerCounts([code], isOwner)[code]);
      expect(model.topThemes.length).toBeLessThanOrEqual(GLOBE_CARD_MAX_THEMES);
      expect(model.themeCount).toBeGreaterThanOrEqual(model.topThemes.length);
      const counts = model.topThemes.map((t) => t.count);
      expect(counts).toEqual([...counts].sort((a, b) => b - a));
      expect(counts.every((n) => n > 0)).toBe(true);
    }
  });
});
