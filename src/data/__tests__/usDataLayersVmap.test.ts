import { describe, expect, it } from "vitest";
import { US_DATA_SPECS } from "../../countries/us/usDataLayers";

const CJK = /[぀-ヿ㐀-鿿]/;

/** 走訪規格裡所有 {zh,en,ja} 三語物件，找出英文欄位裝了中日文（vmap 欄位順序 [值, en, ja, zh?] 填反的典型症狀） */
function walk(node: unknown, path: string, out: string[], seen = new Set<unknown>()): void {
  if (!node || typeof node !== "object" || seen.has(node)) return;
  seen.add(node);
  const o = node as Record<string, unknown>;
  if (typeof o.zh === "string" && typeof o.en === "string" && typeof o.ja === "string" && CJK.test(o.en)) out.push(`${path}: en=${o.en}`);
  for (const [k, v] of Object.entries(o)) walk(v, `${path}.${k}`, out, seen);
}

describe("美國圖層三語對照表", () => {
  it("英文欄位不含中日文（vmap 順序為 [值, en, ja, zh?]）", () => {
    const bad: string[] = [];
    for (const spec of US_DATA_SPECS) walk(spec, spec.key ?? "spec", bad);
    expect(bad).toEqual([]);
  });
});
