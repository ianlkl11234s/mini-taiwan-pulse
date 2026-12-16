/**
 * 地球總覽（spec §5.47）的海外領地：Natural Earth 把它們畫在母國的面裡，但母國有資料不代表領地有資料。
 * 國土形狀產生時（`gen-globe-shapes`）依 `boxes` 把落在框內的多邊形切成獨立 feature（`territory` 屬性），
 * 上色時依「這塊實際有沒有資料」分三種狀態，不靠母國代碼推測：
 *
 * - `data`（有資料）：跟母國同一級上色、可點開母國卡。證據是 `evidenceLayers` 在領地內有圖徵；
 *   這些圖層若都不在母國圖層清單了，自動降為 `unknown`。
 * - `none`（確定無資料）：母國全部圖層都查過、領地內沒有圖徵。不上色、不可點。只對查過的那一組圖層成立：
 *   母國圖層清單（`countryLayerKeys`）一變（`checkedLayers` 簽章對不上），自動降為 `unknown`。
 * - `unknown`（未確認）：沒查過，或結果有爭議。不上色，只畫虛線外框，不可點。
 *
 * 證據的查法（2026-12-17）：讀每個母國圖層的 PMTiles 目錄，數最大縮放層級落在領地框內的切片數（不是圖徵數）。
 * 逐層結果見 GLOBE-6 的 PR 描述。新增或移除母國圖層後重查，更新本表。
 * 沒列在這裡的外島（加拿大北極群島、日本、印尼、菲律賓、丹麥 Bornholm 等）是本土的一部分，跟著母國。
 */
import type { CountryCode } from "../constants/countries.generated";

export type TerritoryCoverage = "data" | "none" | "unknown";

/** [west, south, east, north]（經緯度）：只用來切形狀，多邊形的外框中心落在框內就歸這塊領地 */
export type TerritoryBox = readonly [number, number, number, number];

export interface GlobeTerritory {
  id: string;
  parent: CountryCode;
  name: string;
  boxes: readonly TerritoryBox[];
  coverage: TerritoryCoverage;
  /** `data`：在領地內有圖徵的母國圖層（擇要列，非站主限定） */
  evidenceLayers?: readonly string[];
  /** `none`：查證時母國的圖層清單簽章（`layerSetSignature`） */
  checkedLayers?: string;
  /** 查證結果一句話（給維護者，不上畫面） */
  note: string;
}

export const GLOBE_TERRITORIES: readonly GlobeTerritory[] = [
  {
    id: "US-AK", parent: "US", name: "阿拉斯加",
    // 含東南狹長地帶（到 -130）與跨過 180 度的阿留申群島西段
    boxes: [[-180, 51, -129.9, 72], [172, 51, 180, 53.5]],
    coverage: "data",
    evidenceLayers: ["usHighways", "usPowerPlants", "usFuelStations", "usNavAids"],
    note: "17 層中 16 層在框內有切片（國道 920、加油站 104、發電廠 94 片）；只有 Amtrak 沒有",
  },
  {
    id: "US-HI", parent: "US", name: "夏威夷",
    boxes: [[-178.5, 18.5, -154.5, 28.5]],
    coverage: "data",
    evidenceLayers: ["usHighways", "usPowerPlants", "usFuelStations", "usNavAids"],
    note: "17 層中 14 層在框內有切片（航標 109、國道 76、加油站 66 片）；Amtrak、油氣、州級油井沒有",
  },
  {
    id: "FR-GF", parent: "FR", name: "法屬圭亞那",
    boxes: [[-54.7, 2, -51.5, 5.9]],
    coverage: "data",
    evidenceLayers: ["frSchools", "frRoadAccidents", "frHealthFacilities", "frAirports"],
    note: "掃描的 44 層中 34 層在框內有切片（學校 86、交通事故 77、機場 72 片）；SNCF、加油站、Natura 2000 等沒有",
  },
  {
    id: "FR-GP", parent: "FR", name: "瓜地洛普",
    boxes: [[-61.9, 15.8, -60.95, 16.6]],
    coverage: "data",
    evidenceLayers: ["frSchools", "frRoadAccidents", "frHealthFacilities"],
    note: "學校 151、交通事故 138、醫療院所 38 片",
  },
  {
    id: "FR-MQ", parent: "FR", name: "馬丁尼克",
    boxes: [[-61.3, 14.3, -60.75, 14.95]],
    coverage: "data",
    evidenceLayers: ["frSchools", "frRoadAccidents", "frHealthFacilities"],
    note: "學校 118、交通事故 97、醫療院所 31 片",
  },
  {
    id: "FR-RE", parent: "FR", name: "留尼旺",
    boxes: [[55.1, -21.5, 55.9, -20.8]],
    coverage: "data",
    evidenceLayers: ["frSchools", "frRoadAccidents", "frHealthFacilities"],
    note: "學校 205、交通事故 181、醫療院所 52 片",
  },
  {
    id: "FR-YT", parent: "FR", name: "馬約特",
    boxes: [[44.9, -13.1, 45.35, -12.6]],
    coverage: "data",
    evidenceLayers: ["frSchools", "frRoadAccidents", "frHealthFacilities"],
    note: "學校 60、交通事故 38、醫療院所 18 片",
  },
  {
    id: "NL-BQ", parent: "NL", name: "荷屬加勒比（波奈、沙巴、聖佑達修斯）",
    boxes: [[-68.5, 11.9, -62.8, 17.8]],
    coverage: "none",
    checkedLayers: "46:f0d8694c",
    note: "46 層全部查過（皆 PMTiles、各一檔），三島框內 0 片",
  },
  {
    id: "NO-SV", parent: "NO", name: "斯瓦巴",
    boxes: [[10, 74, 35, 81.5]],
    coverage: "unknown",
    note: "39 層中只有海域界線在周圍海域有切片（62 片），陸上沒有任何圖層；算不算有資料待站主決定",
  },
  {
    id: "NO-JM", parent: "NO", name: "揚馬延",
    boxes: [[-9.3, 70.6, -7.8, 71.3]],
    coverage: "none",
    checkedLayers: "39:05ce6523",
    note: "39 層全部查過，框內 0 片",
  },
];

/** 圖層清單的簽章：層數＋排序後 key 的 FNV-1a 32 位雜湊（只用來偵測清單變了，不防碰撞） */
export function layerSetSignature(keys: readonly string[]): string {
  let hash = 0x811c9dc5;
  for (const ch of [...keys].sort().join(",")) {
    hash ^= ch.charCodeAt(0);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `${keys.length}:${hash.toString(16).padStart(8, "0")}`;
}

/** 此刻的狀態：證據圖層或查證時的圖層清單對不上就降為 `unknown`（不沿用舊結論）。`parentKeys`＝母國目前的圖層 key。 */
export function territoryCoverage(territory: GlobeTerritory, parentKeys: readonly string[]): TerritoryCoverage {
  if (territory.coverage === "data") {
    const present = new Set(parentKeys);
    return territory.evidenceLayers?.some((key) => present.has(key)) ? "data" : "unknown";
  }
  if (territory.coverage === "none") return territory.checkedLayers === layerSetSignature(parentKeys) ? "none" : "unknown";
  return "unknown";
}

function inBox([lng, lat]: readonly [number, number], [west, south, east, north]: TerritoryBox): boolean {
  return lng >= west && lng <= east && lat >= south && lat <= north;
}

/** 某國的一個多邊形（外環）歸哪塊領地：外環外框的中心落在哪塊的框內；本土回 null。 */
export function territoryForPolygon(code: CountryCode, outerRing: readonly (readonly number[])[]): GlobeTerritory | null {
  let west = Infinity, south = Infinity, east = -Infinity, north = -Infinity;
  for (const [x, y] of outerRing) {
    west = Math.min(west, x!); east = Math.max(east, x!);
    south = Math.min(south, y!); north = Math.max(north, y!);
  }
  const center: [number, number] = [(west + east) / 2, (south + north) / 2];
  return GLOBE_TERRITORIES.find((t) => t.parent === code && t.boxes.some((box) => inBox(center, box))) ?? null;
}

export interface GlobeTerritoryStates {
  /** 不跟母國上色的領地（`none`＋`unknown`）：上色、外框、點擊都排除 */
  hidden: string[];
  /** 未確認的領地：只畫虛線外框 */
  unknown: string[];
}

/** 有資料（地球上有上色）的國家底下，各領地此刻的狀態。母國沒上色時領地一律不畫。 */
export function globeTerritoryStates(shownCodes: readonly CountryCode[], keysOf: (code: CountryCode) => readonly string[]): GlobeTerritoryStates {
  const shown = new Set(shownCodes);
  const hidden: string[] = [];
  const unknown: string[] = [];
  for (const territory of GLOBE_TERRITORIES) {
    const state = shown.has(territory.parent) ? territoryCoverage(territory, keysOf(territory.parent)) : "none";
    if (state !== "data") hidden.push(territory.id);
    if (state === "unknown") unknown.push(territory.id);
  }
  return { hidden, unknown };
}
