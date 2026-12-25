/** 印度規格驅動資料層 key（SSOT：types／registry／測試共用，不放其他相依）。第 0–1 波，全部走規格引擎。 */
export const IN_DATA_KEYS = [
  "inAdminBoundaries",
  "inPopulation",
  "inPopulationDistrict",
  "inStations",
  "inRailways",
  "inUrbanRail",
  "inBusStops",
  "inMajorRoads",
  "inAirports",
  "inPowerPlants",
  "inPowerGrid",
  "inFuelStations",
  "inOilGas",
] as const;
export type InDataKey = (typeof IN_DATA_KEYS)[number];
