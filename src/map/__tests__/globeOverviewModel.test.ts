import { describe, expect, it } from "vitest";
import { COUNTRIES, visibleCountries } from "../../constants/countries";
import { countryLayerCounts } from "../../components/sidebar/countryLayerCounts";
import {
  mobileCardFlyOffset,
  GLOBE_EDGE_MAX_ANGLE, GLOBE_OVERVIEW_MAX_ZOOM, isLabelFacing, globeEdgeCountries, GLOBE_TIER_FILL_OPACITY, GLOBE_TIER_MIN, globeBeforeId, globeCountries, globeLayersInOrder, globeOverviewVisible, globeTier, isSmallCountry,
  type GlobeCountry,
  type GlobeLabelBox,
  resolveLabelCollisions,
  FIELD_SAMPLE_LAYERS,
  fieldSampleLayerOn,
  globeClaimsFieldClick,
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
  it("關島、波多黎各、香港、盧森堡、澳門、馬爾他、新加坡、汶萊是小國；其他國家（含台灣）不是", () => {
    expect(COUNTRIES.filter(isSmallCountry).map((c) => c.code).sort()).toEqual(["BN", "GU", "HK", "LU", "MO", "MT", "PR", "SG"]);
  });
});

describe("標籤位置", () => {
  it("台灣與小國標籤放右側，其他置中", () => {
    const list = globeCountries(COUNTRIES, true, countryLayerCounts(COUNTRIES.map((c) => c.code), true));
    const side = list.filter((c) => c.labelSide).map((c) => c.code).sort();
    expect(side).toEqual(["BN", "GU", "HK", "LU", "MO", "MT", "PR", "SG", "TL", "TW"]);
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

describe("邊緣規則（§5.47 第二階段，60°）", () => {
  const c = (code: string, center: [number, number]) => ({ code, center }) as unknown as GlobeCountry;
  it("門檻是 60°，等於門檻仍算看得清楚", () => {
    expect(GLOBE_EDGE_MAX_ANGLE).toBe(60);
    expect(isLabelFacing([0, 0], [60, 0])).toBe(true);
    expect(isLabelFacing([0, 0], [60.5, 0])).toBe(false);
    // 經度跨 ±180 也算對
    expect(isLabelFacing([179, 10], [-179, 10])).toBe(true);
  });
  it("看亞洲時日本標得出來，美國、英國進邊緣列；背面也算", () => {
    const list = [c("JP", [137.5, 37.5]), c("US", [-98, 39]), c("GB", [-2, 54]), c("TW", [120.38, 23.61])];
    expect(globeEdgeCountries(list, [120, 25], true)).toEqual(["US", "GB"]);
    expect(globeEdgeCountries(list, [-95, 38], true)).toEqual(["JP", "GB", "TW"]);
  });
  it("平面投影（衛星底圖）沒有邊緣：回空清單", () => {
    expect(globeEdgeCountries([c("US", [-98, 39])], [120, 25], false)).toEqual([]);
  });
});

describe("標籤避讓（第三輪）", () => {
  const box = (code: string, x: number, y: number, count: number, width = 40, height = 18) =>
    ({ code, x, y, width, height, count }) as GlobeLabelBox;
  it("重疊時圖層數少的被擠掉，不重疊的都留", () => {
    const r = resolveLabelCollisions([box("NL", 100, 100, 38), box("GB", 120, 105, 67), box("FR", 300, 300, 1)]);
    expect(r.shown).toEqual(["GB", "FR"]);
    expect(r.crowded).toEqual(["NL"]);
  });
  it("連鎖：被擠掉的不再擋別人", () => {
    // GB 擋 NL，NL 本來會擋 CH，但 NL 沒放，所以 CH 留著
    const r = resolveLabelCollisions([box("GB", 100, 100, 67), box("NL", 130, 100, 38), box("CH", 165, 100, 39)]);
    expect(r.crowded).toEqual(["NL"]);
    expect(r.shown.sort()).toEqual(["CH", "GB"]);
  });
  it("開著卡片的國家優先保留", () => {
    const r = resolveLabelCollisions([box("GB", 100, 100, 67), box("IE", 110, 100, 72), box("NL", 115, 100, 38)], "NL" as never);
    expect(r.shown).toEqual(["NL"]);
    expect(r.crowded.sort()).toEqual(["GB", "IE"]);
  });
  it("間距小於 2px 也算重疊；同數依國碼", () => {
    expect(resolveLabelCollisions([box("B", 0, 0, 5), box("A", 41, 0, 5)]).crowded).toEqual(["B"]);
    expect(resolveLabelCollisions([box("B", 0, 0, 5), box("A", 43, 0, 5)]).crowded).toEqual([]);
  });
});

describe("點擊優先順序：國家卡 vs 全畫面讀值圖層", () => {
  it("清單內任一讀值圖層開著才算", () => {
    expect(fieldSampleLayerOn(null)).toBe(false);
    expect(fieldSampleLayerOn({})).toBe(false);
    expect(fieldSampleLayerOn({ windField: true })).toBe(true);
    expect(fieldSampleLayerOn({ oceanCurrents: true })).toBe(true);
    expect(fieldSampleLayerOn({ urbanHeat: false, canopyHeight: true })).toBe(true);
  });
  it("清單收風場、海流與其他格點／像素讀值圖層，不收有具體圖徵的圖層", () => {
    expect(FIELD_SAMPLE_LAYERS).toContain("windField");
    expect(FIELD_SAMPLE_LAYERS).toContain("oceanCurrents");
    expect(FIELD_SAMPLE_LAYERS).not.toContain("earthquakesGlobal" as never);
    expect(FIELD_SAMPLE_LAYERS).not.toContain("freewayTdcsSim" as never);
  });
  it("總覽顯示中點到有資料的國家才搶；海上或沒資料的國家、總覽沒顯示都讓給讀值", () => {
    expect(globeClaimsFieldClick(true, true, true)).toBe(true);
    expect(globeClaimsFieldClick(true, true, false)).toBe(false);
    expect(globeClaimsFieldClick(true, false, true)).toBe(false);
    expect(globeClaimsFieldClick(false, true, true)).toBe(false);
  });
});

describe("手機轉國家的鏡頭偏移（GLOBE-5）", () => {
  it("國家中心往上偏卡片高度一半，落在卡片上方", () => {
    expect(mobileCardFlyOffset(300)).toEqual([0, -150]);
    expect(mobileCardFlyOffset(301)).toEqual([0, -151]);
  });
  it("量不到卡片高度時不偏移", () => {
    expect(mobileCardFlyOffset(0)).toBeUndefined();
    expect(mobileCardFlyOffset(Number.NaN)).toBeUndefined();
  });
});
