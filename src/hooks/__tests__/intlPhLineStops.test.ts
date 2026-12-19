import { describe, expect, it } from "vitest";
import type { PhLayerSpec, PhPart } from "../../data/intlLayerShared";
import { lineOpacityExpr, lineWidthExpr } from "../intlPhSpecLayers";

// Codex review #1568：bn-cadastre-line 的 lowZoomLine.zoom=14 讓 interpolate stops 變 [14,10,14]，Mapbox 整層拒收。
const modules = import.meta.glob(["../../countries/*/*{Layers,Specs}.ts", "../../data/usDataLayers.ts", "../../data/ustDataLayers.ts"], { eager: true });

function collectSpecs(): Map<string, PhLayerSpec<string>> {
  const found = new Map<string, PhLayerSpec<string>>();
  const seen = new Set<unknown>();
  const walk = (v: unknown, depth: number) => {
    if (!v || typeof v !== "object" || seen.has(v) || depth > 3) return;
    seen.add(v);
    const s = v as PhLayerSpec;
    if (Array.isArray(s.parts) && Array.isArray(s.cats) && s.parts.every((p) => p && typeof p === "object" && "cat" in p)) { found.set(String(s.key), s); return; }
    for (const child of Array.isArray(v) ? v : Object.values(v)) walk(child, depth + 1);
  };
  for (const mod of Object.values(modules)) walk(mod, 0);
  return found;
}

/** interpolate 的 stop 輸入值（["interpolate", type, input, s1, v1, s2, v2...] 的 s*） */
function stops(expr: unknown): number[] | null {
  if (!Array.isArray(expr) || expr[0] !== "interpolate") return null;
  const out: number[] = [];
  for (let i = 3; i < expr.length; i += 2) out.push(expr[i] as number);
  return out;
}
const ascending = (xs: number[]) => xs.every((x, i) => i === 0 || x > xs[i - 1]!);

describe("lineWidthExpr／lineOpacityExpr stops 嚴格遞增", () => {
  it("掃到有 lowZoomLine 的線子圖層（含 bn）", () => {
    const specs = [...collectSpecs().values()];
    expect(specs.length).toBeGreaterThan(50);
    expect(specs.some((s) => s.parts.some((p) => p.lowZoomLine))).toBe(true);
  });

  it("所有國家規格的線子圖層，寬度與透明度 stops 都嚴格遞增", () => {
    const bad: string[] = [];
    for (const spec of collectSpecs().values()) {
      for (const part of spec.parts) {
        if (part.geom !== "line") continue;
        for (const [name, e] of [["width", lineWidthExpr(part)], ["opacity", lineOpacityExpr(part, 0.8)]] as const) {
          const st = stops(e);
          if (st && !ascending(st)) bad.push(`${part.id}.${name}: [${st.join(",")}]`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it("lowZoomLine.zoom >= 10 時被忽略而不是輸出壞 stops", () => {
    const part = { id: "x", sourceLayer: "x", geom: "line", minzoom: 12, cat: { expr: "a", js: () => "a" }, lineWidth: { a: [0.3, 0.7] }, lowZoomLine: { zoom: 14, width: 0.2, opacity: 0.5 } } as unknown as PhPart;
    expect(stops(lineWidthExpr(part))).toEqual([10, 14]);
    expect(lineOpacityExpr(part, 0.8)).toBe(0.8);
  });

  it("合法 lowZoomLine（zoom < 10）仍帶低縮放 stop", () => {
    const part = { id: "x", sourceLayer: "x", geom: "line", minzoom: 4, cat: { expr: "a", js: () => "a" }, lineWidth: { a: [0.3, 0.7] }, lowZoomLine: { zoom: 8, width: 0.2, opacity: 0.5 } } as unknown as PhPart;
    expect(stops(lineWidthExpr(part))).toEqual([8, 10, 14]);
    expect(stops(lineOpacityExpr(part, 0.8))).toEqual([8, 10]);
  });
});
