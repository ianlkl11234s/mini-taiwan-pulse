import { describe, expect, it } from "vitest";
import type { PhLayerSpec } from "../intlLayerShared";

// Codex review #1246 r4683973908、#1312 r4747569723：類別 values 必須是 getter 實際會輸出的值。
// getter 把來源值正規化（例 spur→branch、VP→old）後，values 還寫原始值 → 上色落到 fallback、部分勾選時整類被濾掉。
const modules = import.meta.glob(["../../countries/*/*Layers.ts", "../usDataLayers.ts", "../ustDataLayers.ts"], { eager: true });

function isSpec(v: unknown): v is PhLayerSpec<string> {
  return !!v && typeof v === "object" && Array.isArray((v as PhLayerSpec).parts) && Array.isArray((v as PhLayerSpec).cats)
    && (v as PhLayerSpec).parts.every((p) => p && typeof p === "object" && "cat" in p);
}

function collectSpecs(): Map<string, PhLayerSpec<string>> {
  const found = new Map<string, PhLayerSpec<string>>();
  const seen = new Set<unknown>();
  const walk = (v: unknown, depth: number) => {
    if (!v || typeof v !== "object" || seen.has(v) || depth > 3) return;
    seen.add(v);
    if (isSpec(v)) { found.set(String(v.key), v); return; }
    for (const child of Array.isArray(v) ? v : Object.values(v)) walk(child, depth + 1);
  };
  for (const mod of Object.values(modules)) walk(mod, 0);
  return found;
}

/** getter 表達式可能輸出的字串；有非字面輸出（例直接回傳屬性值）時回 null＝無法靜態判斷 */
function outputs(expr: unknown): Set<string> | null {
  if (typeof expr === "string") return new Set([expr]);
  if (!Array.isArray(expr)) return null;
  const [op, ...args] = expr as unknown[];
  const branches: unknown[] = [];
  if (op === "match") {
    for (let i = 2; i < args.length - 1; i += 2) branches.push(args[i]);
    branches.push(args[args.length - 1]);
  } else if (op === "case") {
    for (let i = 1; i < args.length - 1; i += 2) branches.push(args[i]);
    branches.push(args[args.length - 1]);
  } else return null;
  const out = new Set<string>();
  for (const b of branches) {
    const sub = outputs(b);
    if (!sub) return null;
    sub.forEach((s) => out.add(s));
  }
  return out;
}

describe("國際圖層規格：類別 values 與 getter 輸出一致", () => {
  const specs = collectSpecs();

  it("掃到各國的規格", () => {
    expect(specs.size).toBeGreaterThan(50);
    expect(specs.has("usRailLines")).toBe(true);
  });

  it("每個類別的 values 都是適用子圖層 getter 會輸出的值", () => {
    const problems: string[] = [];
    for (const spec of specs.values()) {
      for (const cat of spec.cats) {
        const parts = spec.parts.filter((p) => !cat.parts || cat.parts.includes(p.id));
        const sets = parts.map((p) => outputs(p.cat.expr));
        if (parts.length === 0 || sets.some((s) => s === null)) continue;
        const reachable = new Set(sets.flatMap((s) => [...s!]));
        const missing = cat.values.filter((v) => !reachable.has(v));
        if (missing.length) problems.push(`${spec.key}.${cat.id}: ${missing.join(",")}（getter 輸出 ${[...reachable].join(",")}）`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("lineWidth 的 key 是 getter 會輸出的值（無法靜態判斷時退回該子圖層類別的 values）", () => {
    // Codex review #1390 r4804788210、#1391 r4805832898：lineWidthExpr 直接拿 part.cat.expr 比對 key，不經 cats 解析；
    // key 寫成類別 id（"400"）或英文別名（autobahn），getter 實際輸出 "400 kV"／"Bundesstraße A" → 全部落到 fallback 細線。
    const problems: string[] = [];
    for (const spec of specs.values()) {
      for (const part of spec.parts) {
        if (!part.lineWidth) continue;
        let reachable = outputs(part.cat.expr);
        if (!reachable) {
          reachable = new Set(spec.cats.filter((c) => !c.parts || c.parts.includes(part.id)).flatMap((c) => c.values));
          if (reachable.size === 0) continue;
        }
        // 只擋「完全沒命中」：同一張寬度表常被多個子圖層共用，多出幾個用不到的 key 無害
        const keys = Object.keys(part.lineWidth);
        if (!keys.some((k) => reachable!.has(k))) {
          problems.push(`${spec.key}.${part.id}: 沒有任何 lineWidth key 命中（key ${keys.join(",")}／輸出 ${[...reachable].slice(0, 12).join(",")}）`);
        }
      }
    }
    expect(problems).toEqual([]);
  });
});
