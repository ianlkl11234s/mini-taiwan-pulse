import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { sectionHighlight, townHighlights } from "../townProfileHighlights";
import type { ProfileRow, SectionModel, TownProfile, TownProfilesFile } from "../townProfileModel";
import { SECTION_DEFS } from "../townProfileSections";

const row = (id: string, value = "1"): ProfileRow => ({
  id, name: id, value, unit: "", tight: false, position: null, rank: null, rankTitle: null,
  year: null, missing: null, notes: [], bar: true, hint: null,
});
const section = (id: SectionModel["id"], ids: string[]): SectionModel => ({
  id, heading: id, intro: null, rows: ids.map((id) => row(id)), more: [], blocks: [], moreBlocks: [], tables: [], moreTables: [], notes: [],
});
const ind = (position: number, typeRank = 2, typeTotal = 30, tie = 1): TownProfile["ind"][string] => [10, 2, 368, position, typeRank, typeTotal, tie];
const town = (over: Partial<TownProfile> = {}): TownProfile => ({
  co: "測試", tw: "測試", en: "Test", ty: "town", sc: [], ind: {}, nat: null, soc: null, occ: null,
  pir_src: "town", low_reg: 0, comp: null, div: [], spec: null, sim: [], stn: null, elev: null, attr: null, herit: null, hi: [], lo: [], bbox: [0, 0, 0, 0], ...over,
});

describe("town profile highlights", () => {
  it("uses comparable, non-zero main indicators and excludes neutral sections", () => {
    const profile = town({ ind: { growth: ind(0.98), old: ind(0.1), bed: ind(0.99), price: ind(1) } });
    expect(sectionHighlight(section("population", ["growth", "old"]), profile)?.id).toBe("growth");
    expect(sectionHighlight(section("ethnic", ["growth"]), profile)).toBeNull();
    expect(sectionHighlight(section("housing", ["price"]), town({ ...profile, pir_src: "county" }))).toBeNull();
  });

  it("filters zero and broad ties, then returns at most one row per section", () => {
    const profile = town({ ind: { flood: [0, 1, 368, 1, 1, 30, 1], bus: ind(0.99, 1, 30, 30), growth: ind(0.98), bed: ind(0.97), pm25: ind(0.96), forest: ind(0.95), st_jobs_ratio: ind(0.94) } });
    const highlights = townHighlights([
      section("hazard", ["flood"]), section("transport", ["bus"]), section("population", ["growth"]),
      section("care", ["bed"]), section("pollution", ["pm25"]), section("work", ["st_jobs_ratio"]),
    ], profile);
    expect(highlights).toHaveLength(4);
    expect(new Set(highlights.map(({ section }) => section.id)).size).toBe(highlights.length);
    expect(highlights.map(({ row }) => row.id)).not.toContain("flood");
  });

  it("keeps one highlight per topic and ignores unranked rows", () => {
    const sample = town({ ind: { growth: ind(0.9), day_night: ind(1), forest: ind(0.94), pm25: ind(0.95) } });
    const sections = [section("population", ["growth"]), section("flow", ["day_night"]), section("hazard", ["forest"]), section("pollution", ["pm25"])];
    expect(townHighlights(sections, sample).map((x) => x.row.id)).toEqual(["day_night", "pm25"]);
    expect(sectionHighlight({ ...sections[0]!, rows: [{ ...row("growth"), bar: false }] }, sample)).toBeNull();
  });

  const profilesPath = join(process.cwd(), "public/geo/h3_territory/town_profiles_20261224.json");
  it.skipIf(!existsSync(profilesPath))("evaluates all 368 local town profiles", () => {
    const data = JSON.parse(readFileSync(profilesPath, "utf8")) as TownProfilesFile;
    const towns = Object.values(data.towns);
    expect(towns).toHaveLength(368);
    const sections = SECTION_DEFS.map((def) => section(def.id, [...def.main]));
    for (const profile of towns) {
      const highlights = townHighlights(sections, profile);
      expect(highlights.length).toBeGreaterThanOrEqual(3);
      expect(highlights.length).toBeLessThanOrEqual(5);
      expect(new Set(highlights.map(({ section }) => section.id)).size).toBe(highlights.length);
      for (const { row } of highlights) expect(profile.ind[row.id]?.[0]).not.toBe(0);
    }
  });
});
