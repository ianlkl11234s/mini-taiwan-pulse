import { afterEach, describe, expect, it } from "vitest";
import { categoryMaskAllows, createCategoryFilterMemo, filterRowsByCategory, layerCategoryMask } from "../categoryFilter3d";
import { CATEGORY_FILTERS, categoryDefs, categoryFilterExpr } from "../categoryFilters";
import { serializeMultiSelectValues } from "../layerParamsSpec";
import { layerParamsStore } from "../../state/layerParamsStore";

/**
 * RV-F039／RV-F045：3D 光柱要跟圖例類別篩選同步。
 * 驗收：取消某類別後，3D 的資料列同步減少（與 2D 點層同一個 bitmask、同一組判斷）。
 */
const fire = [
  { cat: "大隊" }, { cat: "分隊" }, { cat: "分隊" }, { cat: "分駐所" }, { cat: "其他" }, { cat: "未知類別" },
];
const ALL_FIRE = 0b1111; // 大隊／分隊／分駐所／其他

describe("filterRowsByCategory（消防）", () => {
  it("全選：回同一個陣列（不重建）", () => {
    expect(filterRowsByCategory("fireStations", fire, (r) => r.cat, ALL_FIRE)).toBe(fire);
    expect(filterRowsByCategory("fireStations", fire, (r) => r.cat, undefined)).toBe(fire);
  });

  it("取消「分隊」：兩列分隊消失、其餘保留", () => {
    const out = filterRowsByCategory("fireStations", fire, (r) => r.cat, ALL_FIRE & ~0b0010);
    expect(out).toHaveLength(fire.length - 2);
    expect(out.some((r) => r.cat === "分隊")).toBe(false);
  });

  it("取消「其他」：不在選項內的值（未知類別）一併消失", () => {
    const out = filterRowsByCategory("fireStations", fire, (r) => r.cat, ALL_FIRE & ~0b1000);
    expect(out.map((r) => r.cat)).toEqual(["大隊", "分隊", "分隊", "分駐所"]);
  });

  it("全關：沒有任何一列", () => {
    expect(filterRowsByCategory("fireStations", fire, (r) => r.cat, 0)).toHaveLength(0);
  });

  it("沒有規格的圖層不篩", () => {
    expect(filterRowsByCategory("noSuchLayer", fire, (r) => r.cat, 0)).toBe(fire);
  });
});

describe("與 2D 的 Mapbox filter 結果一致", () => {
  it.each([["fireStations", "cat", ["大隊", "分隊", "分駐所", "其他", "未知類別", ""]],
    ["ports", "port_class", ["國際商港", "客運港", "第一類漁港", "亂填", ""]],
    ["powerGenerationUnit", "fuel_type", ["nuclear", "核能", "coal", "煤", "solar", "wind", "offshore_wind", "oil_gas", "不明", ""]]] as const)(
    "%s：每個 mask 下 3D 留／去與 2D 表達式的規則相同",
    (key, prop, values) => {
      const def = categoryDefs(CATEGORY_FILTERS[key]!)[0]!;
      const bits = def.options.length + (def.other ? 1 : 0);
      for (let mask = 0; mask < 1 << Math.min(bits, 6); mask++) {
        const expr = categoryFilterExpr(def, mask);
        for (const v of values) {
          const allowed = categoryMaskAllows(def, mask, v);
          if (expr === null) { expect(allowed).toBe(true); continue; }
          const s = String(v);
          const e = expr as unknown[];
          let want: boolean;
          if (e[0] === "in") want = (e[2] as [string, string[]])[1].includes(s);
          else if (e[0] === "!") want = !((e[1] as unknown[])[2] as [string, string[]])[1].includes(s);
          else want = false; // 全關：恆假
          expect(allowed, `${key} mask=${mask} value=${v} prop=${prop}`).toBe(want);
        }
      }
    },
  );
});

describe("發電機組光柱（燃料多值合成一類）", () => {
  const plants = [
    { fuel_type: "coal" }, { fuel_type: "煤" }, { fuel_type: "nuclear" }, { fuel_type: "wind" }, { fuel_type: null },
  ];
  it("取消「燃煤」：coal／煤 兩種原值都消失", () => {
    const def = categoryDefs(CATEGORY_FILTERS.powerGenerationUnit!)[0]!;
    const all = (1 << (def.options.length + (def.other ? 1 : 0))) - 1;
    const coalBit = 1 << def.options.findIndex((o) => o.zh === "燃煤");
    const out = filterRowsByCategory("powerGenerationUnit", plants, (r) => r.fuel_type, all & ~coalBit);
    const fuels = out.map((r) => r.fuel_type);
    expect(fuels).not.toContain("coal");
    expect(fuels).not.toContain("煤");
    expect(fuels).toContain("nuclear");
    expect(fuels).toContain("wind");
    expect(out.length).toBeLessThan(plants.length);
  });
});

describe("createCategoryFilterMemo", () => {
  it("同 rows＋同 mask 回同一個陣列；mask 變了才換", () => {
    const memo = createCategoryFilterMemo<{ cat: string }>("fireStations", (r) => r.cat);
    const a = memo(fire, 0b0001);
    expect(memo(fire, 0b0001)).toBe(a);
    expect(memo(fire, 0b0011)).not.toBe(a);
    expect(a).toHaveLength(1);
  });
});

describe("layerCategoryMask 讀 store 現值", () => {
  afterEach(() => layerParamsStore.reset());

  it("圖例取消類別後，mask 變、3D 資料列同步減少", () => {
    const before = filterRowsByCategory("fireStations", fire, (r) => r.cat, layerCategoryMask("fireStations"));
    expect(before).toBe(fire);
    layerParamsStore.setParam("fireStations", "fireStationsCat", serializeMultiSelectValues(["大隊", "分駐所", "__other__"]));
    const after = filterRowsByCategory("fireStations", fire, (r) => r.cat, layerCategoryMask("fireStations"));
    expect(after.some((r) => r.cat === "分隊")).toBe(false);
    expect(after.length).toBeLessThan(fire.length);
  });

  it("沒有類別規格的圖層回 undefined", () => {
    expect(layerCategoryMask("noSuchLayer")).toBeUndefined();
  });
});
