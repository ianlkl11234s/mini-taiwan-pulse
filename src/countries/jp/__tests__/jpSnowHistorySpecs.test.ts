import { describe, expect, it } from "vitest";
// @ts-expect-error — style-spec 的 CJS 入口無型別宣告（mapbox-gl 未導出），僅測試用
import { validate } from "mapbox-gl/dist/style-spec/index.cjs";
import { jpSeasonLabel, jpSnowNormalsColor, jpSnowNormalsFilter, jpSnowStationExprs, JP_SNOW_HISTORY_PARAMS, JP_SNOW_SEASON_MAX, JP_SNOW_SEASON_MIN } from "../jpSnowHistorySpecs";

/** 與 Mapbox addLayer 同一套驗證：壞的表達式會讓整層消失而且只在 console 留一行（2026-12-04 實例：兩個 zoom interpolate）。 */
const errorsOf = (layers: unknown[]) => (validate({ version: 8, sources: { s: { type: "vector", url: "pmtiles://x" } }, layers }) as { message: string }[]).map((e) => e.message);

describe("日本雪況歷史圖層：表達式可被 Mapbox 接受", () => {
  it.each([0, 1, 2])("測站逐冬 mode %i", (mode) => {
    const x = jpSnowStationExprs(mode, 2026, 1.2);
    expect(errorsOf([{ id: "a", type: "circle", source: "s", "source-layer": "l", layout: { "circle-sort-key": x.sortKey },
      paint: { "circle-radius": x.radius, "circle-color": x.color, "circle-opacity": ["case", x.noSnow, 0, 1], "circle-stroke-width": ["case", x.noSnow, 1.5, 1] } }])).toEqual([]);
  });
  it.each([0, 1, 2, 3, 4])("1 km 平年值 month %i", (m) => {
    expect(errorsOf([{ id: "b", type: "fill", source: "s", "source-layer": "l", filter: jpSnowNormalsFilter(m), paint: { "fill-color": jpSnowNormalsColor(m) } }])).toEqual([]);
  });
});

describe("季節標籤與滑桿", () => {
  it("寒候年結束年 → 2025/26、1999/00", () => {
    expect(jpSeasonLabel(2026)).toBe("2025/26");
    expect(jpSeasonLabel(2000)).toBe("1999/00");
    expect(jpSeasonLabel(1880)).toBe("1879/80");
  });
  it("滑桿預設最後完整的冬 2025/26，每個整數年都有標籤", () => {
    const slider = JP_SNOW_HISTORY_PARAMS.jpSnowStationSeasonal.find((p) => p.kind === "slider" && p.name === "jpSnowStationSeasonalSeason");
    expect(slider && slider.kind === "slider" && slider.default).toBe(JP_SNOW_SEASON_MAX);
    expect(slider && slider.kind === "slider" && Object.keys(slider.labelByValue ?? {}).length).toBe(JP_SNOW_SEASON_MAX - JP_SNOW_SEASON_MIN + 1);
  });
});
