import { describe, expect, it } from "vitest";
import { COUNTRIES, visibleCountries } from "../../constants/countries";
import { countryLayerCounts } from "../../components/sidebar/countryLayerCounts";
import {
  GLOBE_OVERVIEW_MAX_ZOOM, isOnNearSide, GLOBE_TIER_FILL_OPACITY, GLOBE_TIER_MIN, globeBeforeId, globeCountries, globeLayersInOrder, globeOverviewVisible, globeTier, isSmallCountry,
} from "../globeOverviewModel";

describe("地球總覽門檻（spec §5.47）", () => {
  it("門檻小於所有國家預設鏡頭的縮放：從國家選單選國家不會掉進總覽", () => {
    const minCameraZoom = Math.min(...COUNTRIES.map((c) => c.camera.zoom));
    expect(GLOBE_OVERVIEW_MAX_ZOOM).toBeLessThan(minCameraZoom);
  });

  it("縮放 < 3 且沒被抑制才顯示；≥ 3 消失", () => {
    expect(globeOverviewVisible(2.99, false)).toBe(true);
    expect(globeOverviewVisible(3, false)).toBe(false);
    expect(globeOverviewVisible(1.6, true)).toBe(false);
  });
});

describe("分級", () => {
  it("1–19／20–59／60–199／200+，0 不上色", () => {
    expect([0, 1, 19, 20, 59, 60, 199, 200, 655].map(globeTier)).toEqual([null, 0, 0, 1, 1, 2, 2, 3, 3]);
    expect(GLOBE_TIER_FILL_OPACITY).toHaveLength(GLOBE_TIER_MIN.length);
    expect([...GLOBE_TIER_FILL_OPACITY]).toEqual([...GLOBE_TIER_FILL_OPACITY].sort());
  });
});

describe("小國判定", () => {
  it("關島、波多黎各是小國；其他國家（含台灣）不是", () => {
    expect(COUNTRIES.filter(isSmallCountry).map((c) => c.code).sort()).toEqual(["GU", "PR"]);
  });
});

describe("標籤位置", () => {
  it("中小國標籤放右側，大國放正中", () => {
    const list = globeCountries(COUNTRIES, true, countryLayerCounts(COUNTRIES.map((c) => c.code), true));
    const side = list.filter((c) => c.labelSide).map((c) => c.code).sort();
    expect(side).toEqual(expect.arrayContaining(["TW", "GU", "PR", "NL", "EE", "IE", "KR"]));
    expect(side).not.toContain("US");
    expect(side).not.toContain("JP");
  });
});

describe("看得到的國家清單", () => {
  it("非站主不含站主限定國家；圖層數 0 的國家不列", () => {
    const counts = countryLayerCounts(COUNTRIES.map((c) => c.code), false);
    const list = globeCountries(visibleCountries(false), false, { ...counts, GB: 0 });
    const codes = list.map((c) => c.code);
    expect(codes).not.toContain("CN");
    expect(codes).not.toContain("GB");
    expect(codes).toContain("TW");
    // 即使呼叫端傳了全部國家，非站主仍排除 ownerOnly
    expect(globeCountries(COUNTRIES, false, counts).map((c) => c.code)).not.toContain("CN");
  });

  it("圖層數與國家選單同一支函式（countryLayerCounts）", () => {
    const counts = countryLayerCounts(COUNTRIES.map((c) => c.code), true);
    for (const c of globeCountries(COUNTRIES, true, counts)) expect(c.count).toBe(counts[c.code]);
  });
});

describe("圖層順序", () => {
  const own = new Set(["globe-fill"]);
  it("插在第一個資料圖層與第一個底圖地名中較前者", () => {
    const layers = [
      { id: "bg", type: "background" },
      { id: "water", type: "fill", source: "composite" },
      { id: "data-a", type: "circle", source: "quake" },
      { id: "road", type: "line", source: "composite" },
      { id: "place-label", type: "symbol", source: "composite" },
    ];
    expect(globeBeforeId(layers, own)).toBe("data-a");
    expect(globeBeforeId(layers.filter((l) => l.id !== "data-a"), own)).toBe("place-label");
    expect(globeBeforeId([{ id: "sat", type: "raster", source: "mapbox" }], own)).toBeUndefined();
  });

  it("略過自己的圖層；判斷要不要搬", () => {
    const layers = [
      { id: "water", type: "fill", source: "composite" },
      { id: "data-a", type: "circle", source: "quake" },
      { id: "globe-fill", type: "fill", source: "globe-overview-shapes" },
    ];
    expect(globeBeforeId(layers, own)).toBe("data-a");
    expect(globeLayersInOrder(layers, ["globe-fill"], "data-a")).toBe(false);
    expect(globeLayersInOrder([layers[0]!, layers[2]!, layers[1]!], ["globe-fill"], "data-a")).toBe(true);
  });
});

describe("地球背面", () => {
  it("看美洲時台灣、日本在背面；看亞洲時台灣在正面", () => {
    expect(isOnNearSide([-95, 38], [120.38, 23.61])).toBe(false);
    expect(isOnNearSide([-95, 38], [137.5, 37.5])).toBe(false);
    expect(isOnNearSide([100, 25], [120.38, 23.61])).toBe(true);
    // 經度跨 ±180 也算對
    expect(isOnNearSide([179, 10], [-179, 10])).toBe(true);
  });
});
