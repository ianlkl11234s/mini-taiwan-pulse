import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Map as MapboxMap } from "mapbox-gl";
import type { CountryCode } from "../../constants/countries";
import { countryLayerKeys } from "../../components/sidebar/layerPanels";
import { GATED_LAYERS } from "../../components/sidebar/layerCatalog";
import { GLOBE_TERRITORIES, globeTerritoryStates, layerSetSignature, territoryCoverage, territoryForPolygon, type GlobeTerritory } from "../../constants/globeTerritories";
import { applyGlobePaint } from "../globeOverviewLayers";
import type { GlobeCountry } from "../globeOverviewModel";

const root = join(import.meta.dirname, "..", "..", "..");
const shapes = JSON.parse(readFileSync(join(root, "src/map/globeCountryShapes.generated.json"), "utf8")) as {
  features: { properties: { code: CountryCode; territory?: string } }[];
};

const territory = (id: string) => GLOBE_TERRITORIES.find((t) => t.id === id)!;

describe("海外領地三種狀態（GLOBE-6）", () => {
  const dataT: GlobeTerritory = { id: "X-D", parent: "US", name: "", boxes: [], coverage: "data", evidenceLayers: ["a", "b"], note: "" };
  const noneT: GlobeTerritory = { id: "X-N", parent: "NL", name: "", boxes: [], coverage: "none", checkedLayers: layerSetSignature(["a", "b", "c"]), note: "" };
  const unknownT: GlobeTerritory = { id: "X-U", parent: "NO", name: "", boxes: [], coverage: "unknown", note: "" };

  it("有資料：證據圖層還在就是有資料，全部不在了降為未確認", () => {
    expect(territoryCoverage(dataT, ["b", "z"])).toBe("data");
    expect(territoryCoverage(dataT, ["z"])).toBe("unknown");
  });

  it("確定無資料：只對查過的那一組圖層成立，母國圖層清單一變就降為未確認（不沿用舊結論）", () => {
    expect(territoryCoverage(noneT, ["c", "a", "b"])).toBe("none");
    expect(territoryCoverage(noneT, ["a", "b", "c", "d"])).toBe("unknown");
    expect(territoryCoverage(noneT, ["a", "b", "x"])).toBe("unknown");
  });

  it("未確認：維持未確認，不推測", () => {
    expect(territoryCoverage(unknownT, [])).toBe("unknown");
    expect(territoryCoverage(unknownT, ["a"])).toBe("unknown");
  });

  it("簽章只看集合（順序無關）", () => {
    expect(layerSetSignature(["b", "a"])).toBe(layerSetSignature(["a", "b"]));
    expect(layerSetSignature(["a"])).not.toBe(layerSetSignature(["b"]));
  });

  it("上色排除：確定無資料與未確認都不跟母國上色，未確認另列虛線；母國沒上色時領地一律不畫", () => {
    const keysOf = (code: CountryCode) => countryLayerKeys(code) as readonly string[];
    const states = globeTerritoryStates(["US", "FR", "NL", "NO"], keysOf);
    for (const id of ["US-AK", "US-HI", "FR-GF", "FR-GP", "FR-MQ", "FR-RE", "FR-YT"]) expect(states.hidden, id).not.toContain(id);
    for (const t of GLOBE_TERRITORIES) {
      const state = territoryCoverage(t, keysOf(t.parent));
      expect(states.hidden.includes(t.id), t.id).toBe(state !== "data");
      expect(states.unknown.includes(t.id), t.id).toBe(state === "unknown");
    }
    expect(states.unknown).toContain("NO-SV");
    const parentOff = globeTerritoryStates(["FR"], keysOf);
    expect(parentOff.hidden).toContain("US-AK");
    expect(parentOff.unknown).not.toContain("NO-SV");
  });

  it("證據圖層屬於母國、不是站主限定（非站主也看得到的資料才算數）", () => {
    for (const t of GLOBE_TERRITORIES) {
      expect(t.coverage === "data" ? (t.evidenceLayers?.length ?? 0) > 0 : true, t.id).toBe(true);
      expect(t.coverage === "none" ? typeof t.checkedLayers : "string", t.id).toBe("string");
      const keys = countryLayerKeys(t.parent) as readonly string[];
      for (const key of t.evidenceLayers ?? []) {
        expect(keys, `${t.id} 的證據圖層 ${key}`).toContain(key);
        expect(GATED_LAYERS.has(key as never), `${t.id} 的證據圖層 ${key} 是站主限定`).toBe(false);
      }
    }
  });
});

describe("領地切形狀（產生檔）", () => {
  it("點名的四處都切成獨立的面：阿拉斯加、夏威夷、法屬圭亞那、荷屬加勒比", () => {
    const ids = new Set(shapes.features.map((f) => f.properties.territory).filter(Boolean));
    for (const id of ["US-AK", "US-HI", "FR-GF", "NL-BQ"]) expect(ids.has(id), id).toBe(true);
  });

  it("每塊領地只歸自己的母國；本土的面不會被框吃掉", () => {
    expect(territoryForPolygon("US", [[-124, 32], [-67, 32], [-67, 49], [-124, 49], [-124, 32]])).toBeNull();
    expect(territoryForPolygon("US", [[-150, 60], [-149, 60], [-149, 61], [-150, 60]])?.id).toBe("US-AK");
    expect(territoryForPolygon("US", [[178, 52], [179, 52], [179, 52.5], [178, 52]])?.id).toBe("US-AK"); // 阿留申西段（跨 180 度）
    expect(territoryForPolygon("CA", [[-150, 60], [-149, 60], [-149, 61], [-150, 60]])).toBeNull();
    expect(territoryForPolygon("FR", [[2, 46], [3, 46], [3, 47], [2, 46]])).toBeNull();
    expect(territoryForPolygon("FR", [[9, 42], [9.4, 42], [9.4, 42.8], [9, 42]])).toBeNull(); // 科西嘉是本土
  });
});

/** 只支援總覽用到的運算式：all、in（literal 陣列）、!、get、coalesce、literal */
function evaluate(expr: unknown, props: Record<string, unknown>): unknown {
  if (!Array.isArray(expr)) return expr;
  const [op, ...args] = expr as [string, ...unknown[]];
  switch (op) {
    case "all": return args.every((a) => evaluate(a, props));
    case "!": return !evaluate(args[0], props);
    case "get": return props[args[0] as string];
    case "literal": return args[0];
    case "coalesce": return args.map((a) => evaluate(a, props)).find((v) => v !== undefined && v !== null);
    case "in": return (evaluate(args[1], props) as unknown[]).includes(evaluate(args[0], props));
    default: throw new Error(`未支援的運算子 ${op}`);
  }
}

function fakeMap() {
  const filters = new Map<string, unknown>();
  const map = {
    getLayer: () => true,
    setFilter: (id: string, f: unknown) => void filters.set(id, f),
    setPaintProperty: () => undefined,
    getSource: () => ({ setData: () => undefined }),
  };
  return { map: map as unknown as MapboxMap, filters };
}

const country = (code: CountryCode, tier: GlobeCountry["tier"]): GlobeCountry => ({ code, count: 1, tier, small: false, labelSide: false, center: [0, 0] });

describe("上色濾鏡（GLOBE-6 回歸）", () => {
  const countries = [country("US", 0), country("FR", 1), country("NL", 2)];
  const paint = (hidden: string[], unknown: string[] = []) => {
    const { map, filters } = fakeMap();
    applyGlobePaint(map, { countries, isDark: true, shown: true, reducedMotion: true, hiddenTerritories: hidden, unknownTerritories: unknown });
    return filters;
  };
  const featuresOf = (code: CountryCode) => shapes.features.filter((f) => f.properties.code === code);
  const filled = (filters: Map<string, unknown>, layer: string, props: Record<string, unknown>) => !!evaluate(filters.get(layer), props);

  it("母國本土（美、法、荷）上色不變：同一級、外框照畫", () => {
    const filters = paint(["NL-BQ", "NO-SV", "NO-JM"], ["NO-SV"]);
    for (const [code, tier] of [["US", 0], ["FR", 1], ["NL", 2]] as const) {
      const mainland = featuresOf(code).filter((f) => !f.properties.territory);
      expect(mainland, code).toHaveLength(1);
      expect(filled(filters, `globe-overview-fill-${tier}`, mainland[0]!.properties), code).toBe(true);
      expect(filled(filters, "globe-overview-line", mainland[0]!.properties), code).toBe(true);
      for (let other = 0; other < 4; other++) if (other !== tier) expect(filled(filters, `globe-overview-fill-${other}`, mainland[0]!.properties)).toBe(false);
    }
  });

  it("有資料的領地跟母國同一級；確定無資料的不上色、不畫外框；未確認只進虛線層", () => {
    const filters = paint(["NL-BQ", "NO-SV"], ["NO-SV"]);
    expect(filled(filters, "globe-overview-fill-0", { code: "US", territory: "US-AK" })).toBe(true);
    expect(filled(filters, "globe-overview-fill-0", { code: "US", territory: "US-HI" })).toBe(true);
    expect(filled(filters, "globe-overview-fill-1", { code: "FR", territory: "FR-GF" })).toBe(true);
    expect(filled(filters, "globe-overview-fill-2", { code: "NL", territory: "NL-BQ" })).toBe(false);
    expect(filled(filters, "globe-overview-line", { code: "NL", territory: "NL-BQ" })).toBe(false);
    expect(filled(filters, "globe-overview-unknown", { code: "NL", territory: "NL-BQ" })).toBe(false);
    expect(filled(filters, "globe-overview-unknown", { code: "NO", territory: "NO-SV" })).toBe(true);
    expect(filled(filters, "globe-overview-unknown", { code: "US" })).toBe(false);
  });

  it("目前查證結果：荷屬加勒比確定無資料（46 層 0 片）", () => {
    expect(territory("NL-BQ").coverage).toBe("none");
    expect(territory("US-AK").coverage).toBe("data");
    expect(territory("FR-GF").coverage).toBe("data");
  });
});
