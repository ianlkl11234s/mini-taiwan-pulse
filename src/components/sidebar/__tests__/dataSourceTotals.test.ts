import { describe, expect, it } from "vitest";
import { loadAllPacks } from "../../../countries/packs";
import { computeStatusTotals } from "../DataSourcePanel";

/** 資料來源面板頂端「全部 N」與各狀態數字：國家包載入後必須比載入前多（原本 useMemo deps 為 []，永遠停在載入前）。 */
describe("computeStatusTotals", () => {
  it("國家包載入後總數增加，且各狀態加總＝全部", async () => {
    const before = computeStatusTotals();
    await loadAllPacks();
    const after = computeStatusTotals();
    expect(after.all).toBeGreaterThan(before.all);
    expect(after.all).toBe(after.verified + after.pulse_only + after.catalog_missing);
  });
});
