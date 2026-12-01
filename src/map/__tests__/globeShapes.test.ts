import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { COUNTRIES } from "../../constants/countries";
import { GLOBE_SHAPES_PATH, NATURAL_EARTH_IDS, WORLD_ATLAS_FILE, buildGlobeShapes, renderGlobeShapes, type Topology } from "./globeShapesCodegen";

const root = join(import.meta.dirname, "..", "..", "..");
const topology = JSON.parse(readFileSync(createRequire(import.meta.url).resolve(WORLD_ATLAS_FILE), "utf8")) as Topology;
const generatedText = readFileSync(join(root, GLOBE_SHAPES_PATH), "utf8");
const generated = JSON.parse(generatedText) as { features: { properties: { code: string } }[] };

describe("地球總覽國土形狀（spec §5.47）", () => {
  it("國家清單裡每一國都對得到 Natural Earth 的形狀", () => {
    const ids = new Set(topology.objects.countries!.geometries.map((g) => g.id));
    for (const { code } of COUNTRIES) {
      const id = (NATURAL_EARTH_IDS as Record<string, string>)[code];
      expect(id, `${code} 沒有 Natural Earth id`).toBeDefined();
      expect(ids.has(id), `${code} 的 id ${id} 不在 world-atlas`).toBe(true);
    }
  });

  it("國碼對照不重複（台灣、中國大陸、波多黎各、關島、美國各自一個面）", () => {
    const values = Object.values(NATURAL_EARTH_IDS);
    expect(new Set(values).size).toBe(values.length);
  });

  it("產生檔是最新（改了國家清單要重跑 gen-globe-shapes）", () => {
    const expected = renderGlobeShapes(buildGlobeShapes(topology, COUNTRIES.map((c) => c.code)));
    expect(generatedText).toBe(expected);
  });

  it("產生檔每國恰好一個 feature", () => {
    expect(generated.features.map((f) => f.properties.code).sort()).toEqual(COUNTRIES.map((c) => c.code).sort());
  });
});
