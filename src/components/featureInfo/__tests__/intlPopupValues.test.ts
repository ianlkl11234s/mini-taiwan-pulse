import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CA_WAVE_SPECS } from "../../../countries/ca/caWavesLayers";
import { CN_DATA_SPECS } from "../../../countries/cn/cnDataLayers";
import { TH_DATA_SPECS } from "../../../countries/th/thDataLayers";
import type { PhLayerSpec } from "../../../data/intlLayerShared";
import { fmtNum, makePhPanel } from "../intlSpecPanel";

const specs = [...TH_DATA_SPECS, ...CA_WAVE_SPECS, ...CN_DATA_SPECS] as unknown as PhLayerSpec<string>[];
const card = (key: string, props: Record<string, unknown>) => {
  const spec = specs.find((s) => s.key === key);
  if (!spec) throw new Error(key);
  return renderToStaticMarkup(createElement(makePhPanel(spec), { props }));
};

describe("國家包資訊卡的數值", () => {
  it("來源用 0 代表沒資料的欄位寫明，不當成真的 0；有值照常", () => {
    const zero = card("thEec", { tambon_th_src: "นาเกลือ", households: 0, persons: 0 });
    expect(zero.split("無資料（來源填 0）")).toHaveLength(3);
    const some = card("thEec", { tambon_th_src: "กร่ำ", households: 1316, persons: 2996 });
    expect(some).toContain("1,316");
    expect(some).not.toContain("無資料");
  });

  it("沒標成缺值的欄位，0 仍是 0", () => {
    expect(card("thPowerPlants", { capacity_mw: 0 })).toContain("0 MW");
  });

  it("有值但太小時寫「小於」，不四捨五入成 0", () => {
    expect(fmtNum(0.003, 2)).toBe("<0.01");
    expect(fmtNum(0.006, 2)).toBe("0.01");
    expect(fmtNum(0.3)).toBe("<1");
    expect(fmtNum(0, 2)).toBe("0");
    expect(fmtNum(-0.001, 2)).not.toContain("<");
  });

  it("類型不夾帶圖例筆數，括號裡的其他說明保留", () => {
    expect(card("thIrrigationProjects", { facility_type: "sluice_gate" })).not.toMatch(/水門（\d/);
    expect(card("thIrrigationProjects", { facility_type: "other" })).toContain("其他（無法由名稱判定）");
    for (const [key, prop] of [["caMarineConservation", "kind"], ["caBridgesTunnels", "kind"], ["cnEthnicAutonomy", "kind"]] as const) {
      const map = specs.find((s) => s.key === key)?.fields.find((f) => f.prop === prop)?.map ?? {};
      expect(Object.keys(map).length).toBeGreaterThan(0);
      for (const l of Object.values(map)) for (const text of [l.zh, l.en, l.ja]) expect(text, key).not.toMatch(/\d/);
    }
  });

  it("時間戳換成曼谷當地日期", () => {
    expect(card("thFootbridges", { update_date: "2025-01-04T22:50:01.314Z" })).toContain("2025-01-05");
  });
});
