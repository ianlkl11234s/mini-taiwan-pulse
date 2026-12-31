import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseReleases } from "../parseReleases";

describe("parseReleases", () => {
  const changelog = readFileSync("CHANGELOG.md", "utf8");

  it("最新一筆等於 CHANGELOG 最新的已發布版本", () => {
    const latest = changelog.match(/^## v(\d+\.\d+\.\d+) — (\d{4}-\d{2}-\d{2})/m)!;
    expect(parseReleases(changelog)[0]).toMatchObject({ version: latest[1], date: latest[2] });
  });

  it("只取指定筆數，每筆都有說明", () => {
    const releases = parseReleases(changelog, 5);
    expect(releases).toHaveLength(5);
    expect(releases.every((r) => r.summary.trim().length > 0)).toBe(true);
  });

  it("沒有版本總覽時回空陣列", () => {
    expect(parseReleases("# Changelog\n")).toEqual([]);
  });
});
