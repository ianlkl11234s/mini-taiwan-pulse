import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

describe("GFW v4 phase 2 standalone benchmark", () => {
  it("injects the Mercator engine before anything that calls toMercatorGround", () => {
    const source = readFileSync(fileURLToPath(new URL("./phase2Main.tsx", import.meta.url)), "utf8");
    const imports = [...source.matchAll(/^import\s[^;]*?(?:from\s+)?["']([^"']+)["'];?$/gm)].map(match => match[1]);
    expect(imports[0]).toBe("../utils/mercatorEngineMapbox");
    expect(imports).toContain("../three/GfwV4TrackScene");
  });
});
