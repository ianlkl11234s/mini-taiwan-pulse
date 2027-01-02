import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { LayerVisibility } from "../../../types";
import type { CountryCode } from "../../../constants/countries";
import { countryLayerKeys, getThemeLayerKeys, PANEL_COUNTRIES, panelLayerKeys, resolveLayerPanel, SIMULATION_THEMES, STATISTICS_ALL_OFF_KEYS, WORLD_THEMES } from "../layerPanels";
import { groupOtherCountryOpenLayers } from "../otherCountryOpenGroups";
import { LayersPanel, type LayersPanelProps } from "../LayersPanel";
import { MobileBottomSheet } from "../../MobileBottomSheet";

const ALL = new Set<CountryCode>(PANEL_COUNTRIES);
const vis = (...keys: string[]) => Object.fromEntries(keys.map((k) => [k, true])) as unknown as LayerVisibility;
const firstKey = (c: CountryCode) => countryLayerKeys(c)[0]!;
const codes = (groups: ReturnType<typeof groupOtherCountryOpenLayers>) => groups.map((g) => g.country);

describe("groupOtherCountryOpenLayers（G1-b）", () => {
  it("沒有釘選也列；同時開兩個以上國家都列，依國家選單順序", () => {
    const opened = vis(firstKey("VN"), firstKey("GB"), firstKey("JP"), firstKey("TW"));
    const expected = PANEL_COUNTRIES.filter((c) => ["VN", "GB", "JP"].includes(c));
    expect(codes(groupOtherCountryOpenLayers([], "TW", ALL, opened))).toEqual(expected);
  });

  it("有釘選時，釘選的在前、沒釘的接在後面，不重複", () => {
    const opened = vis(firstKey("VN"), firstKey("GB"), firstKey("JP"));
    const groups = groupOtherCountryOpenLayers(["VN", "TW"], "TW", ALL, opened);
    expect(codes(groups)).toEqual(["VN", ...PANEL_COUNTRIES.filter((c) => c === "GB" || c === "JP")]);
    expect(groups[0]!.layers.map((l) => l.key)).toEqual([firstKey("VN")]);
  });

  it("目前國家不列；全部關掉後整區消失", () => {
    expect(groupOtherCountryOpenLayers(["TW"], "TW", ALL, vis(firstKey("TW")))).toEqual([]);
    expect(codes(groupOtherCountryOpenLayers([], "VN", ALL, vis(firstKey("TW"))))).toEqual(["TW"]);
    expect(groupOtherCountryOpenLayers([], "TW", ALL, { ...vis(firstKey("VN")), [firstKey("VN")]: false })).toEqual([]);
  });

  it("統計圖層也列：他國統計、以及沒有自己一列的台灣統計", () => {
    const gbStat = [...panelLayerKeys("statistics", "GB")][0]!;
    expect(codes(groupOtherCountryOpenLayers([], "TW", ALL, vis(gbStat)))).toEqual(["GB"]);
    // 各國「全部關閉」涵蓋的統計，不論有沒有自己一列都要歸到唯一一國，才關得掉
    for (const key of STATISTICS_ALL_OFF_KEYS) {
      const owners = PANEL_COUNTRIES.filter((c) => groupOtherCountryOpenLayers([], c === "TW" ? "JP" : "TW", new Set([c]), vis(key)).length > 0);
      expect(owners, key).toHaveLength(1);
    }
  });

  it("不可見的國家（非站主的 CN）不列", () => {
    const cn = firstKey("CN");
    expect(groupOtherCountryOpenLayers(["CN"], "TW", new Set<CountryCode>(["TW"]), vis(cn))).toEqual([]);
    expect(codes(groupOtherCountryOpenLayers(["CN"], "TW", ALL, vis(cn)))).toEqual(["CN"]);
  });

  it("WORLD／SIM 圖層不列入任何國家", () => {
    const owned = new Set<string>([...PANEL_COUNTRIES.flatMap((c) => countryLayerKeys(c)), ...STATISTICS_ALL_OFF_KEYS]);
    const keys = [...getThemeLayerKeys(WORLD_THEMES), ...getThemeLayerKeys(SIMULATION_THEMES)].filter((k) => !owned.has(k));
    expect(keys.length).toBeGreaterThan(0);
    for (const current of ["TW", "JP"] as const) expect(groupOtherCountryOpenLayers([], current, ALL, vis(...keys))).toEqual([]);
  });
});

describe("圖層面板底部", () => {
  const panel = (country: CountryCode, visibility: LayerVisibility, search = "") => {
    const noop = () => undefined;
    const props = {
      ...resolveLayerPanel("layers", country), panelId: "layers", country, visibility, search, displayMode: {}, expandedLayer: null,
      getCount: noop, onSearchChange: noop, onLayerClick: noop, onToggleVisibility: noop, onDisplayModeChange: noop, onAllOff: noop, onCountrySelect: noop,
    } as unknown as LayersPanelProps;
    return renderToStaticMarkup(createElement(LayersPanel, props));
  };

  it("沒有釘選、從越南切回台灣後，仍開著的越南圖層列在底部；關掉就不畫", () => {
    expect(panel("TW", vis(firstKey("VN")))).toContain("其他國家仍開著的圖層");
    expect(panel("TW", vis())).not.toContain("其他國家仍開著的圖層");
    expect(panel("VN", vis(firstKey("VN")))).not.toContain("其他國家仍開著的圖層");
  });

  it("手機面板沒有全開時不貼底（會蓋住國家選單）；桌機貼底", () => {
    expect(panel("TW", vis(firstKey("VN")))).toContain("position:var(--sheet-section-position, sticky)");
    const sheet = renderToStaticMarkup(createElement(MobileBottomSheet, { isLandscape: false, children: () => null }));
    expect(sheet).toContain("--sheet-section-position:static");
  });
});
