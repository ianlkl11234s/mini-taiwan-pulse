import { describe, expect, it } from "vitest";
import { KR_PACK_CLICK_SLOTS } from "../kr/clicks";

// Codex review #1347：滑雪場範圍面必須排在垃圾規則／生態等大範圍面之前（gisHitCandidates 依登記順序、第一個命中就停）
describe("南韓點擊順序", () => {
  it("滑雪場範圍面（kr-ski-areas-fill）排在 krWasteDisposalRules 與 krEcologyNaturalness 之前", () => {
    const types: string[] = Object.keys(KR_PACK_CLICK_SLOTS).map(Number).sort((a, b) => a - b)
      .flatMap((k) => KR_PACK_CLICK_SLOTS[k]!.map((e) => (e.layers.includes("kr-ski-areas-fill") ? "krSkiFill" : e.type)));
    const ski = types.indexOf("krSkiFill");
    expect(ski).toBeGreaterThanOrEqual(0);
    for (const broad of ["krWasteDisposalRules", "krEcologyNaturalness", "krAdminBoundaries"]) {
      expect(ski, broad).toBeLessThan(types.indexOf(broad));
    }
  });

  // Codex review #1716：集水區鋪滿全國，排在較小的面之前會讓同開時點不到墓園、工業區等
  it("河川集水區（krCatchments）排在較小的面之後", () => {
    const types: string[] = Object.keys(KR_PACK_CLICK_SLOTS).map(Number).sort((a, b) => a - b)
      .flatMap((k) => KR_PACK_CLICK_SLOTS[k]!.map((e) => e.type));
    const catchments = types.indexOf("krCatchments");
    expect(catchments).toBeGreaterThanOrEqual(0);
    for (const small of ["krMarineProtectedAreas", "krNationalParks", "krCemeteriesOsm", "krIndustrialComplexes", "krFishingGrounds", "krSeoulZoning"]) {
      expect(types.indexOf(small), small).toBeGreaterThanOrEqual(0);
      expect(catchments, small).toBeGreaterThan(types.indexOf(small));
    }
  });
});
