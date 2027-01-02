import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BLD_COUNT_BANDS, CANOPY_PCT_BANDS } from "../../../data/urbanFormGridTypes";
import { DEBRIS_RISK_OPTIONS, ECO_SENSITIVE_LEVEL_OPTIONS, FOREST_TYPE_OPTIONS, FREEWAY_FAUNA_GROUP_OPTIONS, NAV_AID_OPTIONS, RAIL_POINT_OPTIONS, TUNNEL_VENT_OPTIONS, VIO_KIND_OPTIONS } from "../../../data/atlasLayerTypes";
import { CWA_INTENSITY_BANDS } from "../../../data/earthquakeReplayTypes";
import { SUBSTATION_CLASS_COLORS } from "../../../data/energyLoader";
import { CEMS_STATUSES, CWA_UV_LEVELS, DRINKING_WATER_ZONE_TYPES, ENV_STALE_COLOR, RIVER_RPI_CLASSES, SEA_WATER_CLASSES, WATER_EFFLUENT_STATUSES } from "../../../data/environmentLayerTypes";
import { ER_LEVEL_COLORS } from "../../../data/erCongestionTypes";
import { JP_STATION_PAX_BUCKETS } from "../../../data/jpStationTypes";
import { JP_ZONING_CLASSES } from "../../../data/jpZoningUseDistrictTypes";
import { TYPHOON_AGENCY_COLORS, TYPHOON_GALE_COLOR, TYPHOON_STORM_COLOR } from "../../../data/typhoonTypes";
import { compositeOver, contrastRatio, deltaE, oklch, parseColor, toHex, type Rgb } from "../../../map/colorContrast";
import { LIGHT } from "../../../styles/designTokens";
import { DARK_FEATURE, FeatureThemeProvider, LIGHT_FEATURE, dataTextColor } from "../featureTheme";
import { ParkingOffstreetPanel, ParkingOnstreetPanel } from "../parkingPanels";
import { CyclingRoutePanel, FreewayCongestionPanel, HighwayPanel, RoadCongestionPanel } from "../roadPanels";
import { Row, Title } from "../shared";

const rgb = (color: string): Rgb => parseColor(color)!.rgb;
const light = (color: string) => dataTextColor(color, LIGHT_FEATURE);
/** 95% 白的面板疊在黑色底圖上，是淡色資訊卡最暗的底 */
const WORST: Rgb = [0.95, 0.95, 0.95];
/** 資料色剛好等於淡色文字 token（如 #6b7280）時不動，token 以白底量 */
const passes = (color: string) => contrastRatio(rgb(light(color)), light(color) === color ? [1, 1, 1] : WORST) >= 4.5;
const colorsOf = (rows: readonly { color: string }[]) => rows.map((row) => row.color);

/** 資訊卡內文實際會出現的色組；同一組＝同一個欄位的不同狀態 */
const GROUPS: Record<string, readonly string[]> = {
  放流水: [...colorsOf(WATER_EFFLUENT_STATUSES), ENV_STALE_COLOR],
  煙道: [...colorsOf(CEMS_STATUSES), ENV_STALE_COLOR],
  河川污染: [...colorsOf(RIVER_RPI_CLASSES), ENV_STALE_COLOR],
  紫外線: colorsOf(CWA_UV_LEVELS),
  海域水質: colorsOf(SEA_WATER_CLASSES),
  飲用水保護區: colorsOf(DRINKING_WATER_ZONE_TYPES),
  急診: Object.values(ER_LEVEL_COLORS),
  變電所: Object.values(SUBSTATION_CLASS_COLORS),
  颱風暴風圈: [TYPHOON_GALE_COLOR, TYPHOON_STORM_COLOR],
  颱風機關: Object.values(TYPHOON_AGENCY_COLORS),
  地震規模: ["#dc2626", "#ef4444", "#f97316", "#facc15", "#94a3b8"],
  地震深度: ["#ff3b30", "#ff9500", "#ffcc00", "#42a5f5", "#3949ab"],
  震度: colorsOf(CWA_INTENSITY_BANDS),
  土石流: colorsOf(DEBRIS_RISK_OPTIONS),
  生態敏感: colorsOf(ECO_SENSITIVE_LEVEL_OPTIONS),
  林型: colorsOf(FOREST_TYPE_OPTIONS),
  國道動物: colorsOf(FREEWAY_FAUNA_GROUP_OPTIONS),
  助航設施: colorsOf(NAV_AID_OPTIONS),
  鐵道點位: colorsOf(RAIL_POINT_OPTIONS),
  隧道通風口: colorsOf(TUNNEL_VENT_OPTIONS),
  監理所: colorsOf(VIO_KIND_OPTIONS),
  日本車站: colorsOf(JP_STATION_PAX_BUCKETS),
  日本用途地域: colorsOf(JP_ZONING_CLASSES),
  樹冠率: colorsOf(CANOPY_PCT_BANDS),
  建物數: colorsOf(BLD_COUNT_BANDS),
};

describe("資訊卡共用列的文字顏色（pulse-board #405）", () => {
  it.each(Object.entries(GROUPS))("%s：淡色對比至少 4.5，原本分得出來的狀態仍分得出來", (_name, colors) => {
    const unique = [...new Set(colors.map((color) => toHex(rgb(color))))];
    expect(unique.filter((color) => !passes(color))).toEqual([]);
    const merged: string[] = [];
    unique.forEach((a, i) => unique.slice(i + 1).forEach((b) => {
      const before = deltaE(rgb(a), rgb(b));
      // 原本就很接近的配色（例如日本住居系用途地域的幾種黃）只要求不變成同色
      if (light(a) === light(b) || deltaE(rgb(light(a)), rgb(light(b))) < (before < 6 ? 0 : before < 9 ? 1 : 2)) merged.push(`${a} ${b}`);
    }));
    expect(merged).toEqual([]);
  });

  it("任何顏色都達標，色相不變", () => {
    const steps = [0, 32, 64, 96, 128, 160, 192, 224, 255];
    for (const r of steps) for (const g of steps) for (const b of steps) {
      const before: Rgb = [r / 255, g / 255, b / 255];
      const after = rgb(light(toHex(before)));
      expect(passes(toHex(before)), toHex(before)).toBe(true);
      const [, chroma, hue] = oklch(before);
      const [, chromaAfter, hueAfter] = oklch(after);
      if (chroma < 0.04 || chromaAfter < 0.04) continue;
      const gap = Math.abs(hue - hueAfter);
      expect(Math.min(gap, 360 - gap), toHex(before)).toBeLessThan(6);
    }
  });

  it("暗色原樣；淡色 token 與解析不了的值不動；沒給顏色用主題文字色", () => {
    for (const color of Object.values(GROUPS).flat()) expect(dataTextColor(color, DARK_FEATURE)).toBe(color);
    for (const token of [LIGHT.textDim, LIGHT.statusWarn, "var(--x)"]) expect(light(token)).toBe(token);
  });

  it("放在半透明底塊上的文字，以疊上底塊後的底色計算", () => {
    const tints = ["rgba(0,0,0,0.04)", "rgba(239,68,68,0.12)", "rgba(46,125,50,0.22)", "rgba(34,211,238,0.08)", "#facc1522", "#dc26261a"];
    for (const tint of tints) {
      const layer = parseColor(tint)!;
      const background = compositeOver(layer.rgb, WORST, layer.alpha);
      for (const color of ["#fca5a5", "#ffffff", "#facc15", "#38bdf8", "#7cc47f"]) {
        expect(contrastRatio(rgb(dataTextColor(color, LIGHT_FEATURE, tint)), background), `${color} ${tint}`).toBeGreaterThanOrEqual(4.5);
      }
    }
    expect(dataTextColor("#fca5a5", DARK_FEATURE, tints[1])).toBe("#fca5a5");
  });

  it("道路與停車場的標題用主題文字色，淡色不是白字", () => {
    const panels = [RoadCongestionPanel, FreewayCongestionPanel, HighwayPanel, CyclingRoutePanel, ParkingOnstreetPanel, ParkingOffstreetPanel];
    for (const panel of panels) {
      const html = renderToStaticMarkup(createElement(FeatureThemeProvider, { palette: LIGHT_FEATURE, children: createElement(panel, { props: { name: "測試", level: 1 } }) }));
      const white = [...html.matchAll(/style="([^"]*[^-]color:#fff[^"]*)"/g)].filter((m) => !/background:#/.test(m[1]!));
      expect(white, panel.name).toEqual([]);
      expect(html, panel.name).toContain(`color:${LIGHT.textStrong}`);
    }
  });

  it("Row 的文字加深，標題圓點維持地圖顏色", () => {
    const html = (palette: typeof LIGHT_FEATURE) => renderToStaticMarkup(createElement(FeatureThemeProvider, {
      palette,
      children: [createElement(Title, { key: "t", color: "#facc15", children: "標題" }), createElement(Row, { key: "r", label: "狀態", value: "無效值", color: "#facc15" })],
    }));
    expect(html(LIGHT_FEATURE)).toContain("background:#facc15");
    expect(html(LIGHT_FEATURE)).not.toMatch(/[^-]color:#facc15/);
    expect(html(DARK_FEATURE)).toMatch(/[^-]color:#facc15/);
  });
});
