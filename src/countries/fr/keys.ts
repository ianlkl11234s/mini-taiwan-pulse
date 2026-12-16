/**
 * 法國圖層 key（B1 P5a）。國家目錄裡**唯一**可以從外面靜態 import 的檔（只有 key 字串，開站成本可忽略）：
 * 型別給 LayerVisibility、packKeys 用；執行期清單給需要「這國有哪些圖層」又不想載入整包的地方。
 * 新增這國的圖層時在這裡加 key（types/index.ts 的 LayerVisibility 由這個型別展開）。
 */
/** 法國第 0–6 波規格驅動層（2026-12-05；規格在 frDataLayers.ts）。 */
export const FR_DATA_KEYS = [
  "frAdminBoundaries",
  "frPopulation",
  "frSncfStations",
  "frRailways",
  "frAirports",
  "frPorts",
  "frMainRoads",
  "frRoadAccidents",
  "frPowerPlants",
  "frPowerGrid",
  "frWindTurbines",
  "frEvCharging",
  "frFuelStations",
  "frGasPipelines",
  "frNuclearSites",
  "frEarthquakes",
  "frLandslides",
  "frClayShrinkSwell",
  "frHydroStations",
  "frWaterQualityStations",
  "frCoastalStructures",
  "frParks",
  "frNatureReserves",
  "frNatura2000",
  "frRamsar",
  "frBiotopeProtection",
  "frSchools",
  "frHealthFacilities",
  "frDefibrillators",
  "frFireStations",
  "frPolice",
  "frJustice",
  "frMuseums",
  "frCemeteries",
  // 補洞（2026-12-16，規格在 frFillSpecs.ts）
  "frTrafficCounts",
  "frLibraries",
  "frCultureVenues",
  "frHeritage",
  "frHigherEd",
  "frSocialCare",
  "frGroundwaterStations",
  "frWaterIntakes",
  "frSeismicZones",
  "frPowerCapacity",
] as const;
export type FrDataKey = (typeof FR_DATA_KEYS)[number];

export const FR_LAYER_KEYS = [
  "anfrWirelessSites",
  ...FR_DATA_KEYS,
] as const;
export type FrLayerKey = (typeof FR_LAYER_KEYS)[number];
