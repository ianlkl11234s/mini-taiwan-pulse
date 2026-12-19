import { readFile } from "node:fs/promises";
import { expect, it } from "vitest";
import { SCHOOL_ENROLLMENT_POINTS, SCHOOL_ENROLLMENT_URL } from "../schoolEnrollmentTypes";
import { LEARNING_SITES_LOCATED, LEARNING_SITES_URL } from "../learningSitesTypes";

type Collection = { features: { geometry: { type: string }; properties: Record<string, unknown> }[] };
const read = async (url: string) => JSON.parse(await readFile(new URL(`../../../public/${url.replace(/^\.\//, "")}`, import.meta.url), "utf8")) as Collection;

it("學校學生數：4,152 個點、三個學制、缺鍵不補 0（高中職沒有 chg_status 與原住民級距）", async () => {
  const { features } = await read(SCHOOL_ENROLLMENT_URL);
  expect(features).toHaveLength(SCHOOL_ENROLLMENT_POINTS);
  expect(features.every((f) => f.geometry.type === "Point")).toBe(true);
  expect(new Set(features.map((f) => f.properties.level))).toEqual(new Set(["elementary", "junior", "senior"]));
  const senior = features.filter((f) => f.properties.level === "senior");
  expect(senior.every((f) => !("chg_status" in f.properties) && !("ib114" in f.properties))).toBe(true);
  expect(features.filter((f) => f.properties.level === "junior").every((f) => !("n103" in f.properties))).toBe(true);
  expect(features.some((f) => f.properties.n114 === 0)).toBe(true);
});

it("終身學習據點：已定位 1,066 處、三種類型", async () => {
  const { features } = await read(LEARNING_SITES_URL);
  expect(features).toHaveLength(LEARNING_SITES_LOCATED);
  expect(new Set(features.map((f) => f.properties.kind))).toEqual(new Set(["elder_center", "new_resident_center", "community_college_site"]));
});
