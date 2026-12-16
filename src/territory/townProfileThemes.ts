/** 只挑 20261215 的 res8 圖磚實際提供的逐格數字。鄉鎮統計、村里回填值不拿來畫格子。 */
import type { SectionId } from "./townProfileSections";
import type { TerritoryAttribute } from "./territoryAttributes";

export const GRID_FIELDS = [
  "forest_ratio", "farm_ratio", "lake_ratio", "fish_ratio", "elev_mean_m", "slope_mean_deg",
  "school_count", "medical_count", "cvs_count", "tour_lodging_count", "factory_count",
  "accident_per_km2", "debris_flow_ratio", "flood650_ratio", "sale_count",
] as const;
export type GridField = typeof GRID_FIELDS[number];
export type ProfileLayer = "pop" | "transit" | "hazard" | GridField;

// 以圖磚實際指標命名捷徑。對應的是相關分布（例如每萬人便利商店 → 店數），不把鄉鎮值當成格內值。
const THEMES: Partial<Record<string, ProfileLayer>> = {
  forest: "forest_ratio", flood: "flood650_ratio", debris: "debris_flow_ratio",
  accident_per_km2: "accident_per_km2", tour_lodging_count: "tour_lodging_count", factory: "factory_count",
  reg_pop: "pop", bus: "transit", stop: "transit", cvs: "cvs_count", doctors: "medical_count",
  // 單價可能借用較大區域的中位數，相關地圖只呈現本格成交筆數。
  price: "sale_count", farmland: "farm_ratio", aqua_land: "fish_ratio",
};
export const SECTION_MAPS: Partial<Record<SectionId, ProfileLayer[]>> = {
  care: ["school_count"], agri: ["lake_ratio"], hazard: ["elev_mean_m", "slope_mean_deg", "hazard"],
};

export const rowLayer = (id: string) => THEMES[id];
export function profilePins(ids: string[]): ProfileLayer[] {
  return [...new Set(ids.flatMap((id) => rowLayer(id) ?? []))];
}
export function gridAttribute(list: readonly TerritoryAttribute[], layer: ProfileLayer) {
  return list.find((a) => a.key === layer && a.levels?.includes("8") && a.kind !== "town_value" && a.kind !== "village_value");
}
