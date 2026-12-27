/**
 * 地球總覽國家卡（spec §5.47 第二階段）「代表圖層」：每國最多 3 層，挑「這國特有、其他國家沒有」的圖層。
 * 站主 2026-12-01 指定；沒列的國家（波多黎各、關島、法國、瑞士、中國…）由 `globeCardModel` 自動取該國最大主題的前 3 層。
 * 測試（`globeCountryCardModel.test.ts`）擋：key 存在且屬於該國、不是站主限定、不是暫緩上線；有 `camera` 的必須比國家預設鏡頭近、中心在國界框內。
 *
 * `camera`（第三輪）：在國家預設鏡頭看不到的層（只有某城市、或縮放門檻較高），按「打開」改飛到這裡。
 * zoom＝該層最小顯示縮放（視野提示卡實測）＋0.5；center：局部資料取 `layerCoverage` 範圍框中心，
 * 全國資料取 PMTiles 檔頭的 center（tippecanoe 寫入的資料最密處，2026-12-01 讀 data.itsmigu.com/site/world/ 檔頭）。
 */
import type { LayerVisibility } from "../types";
import type { CountryCode } from "./countries";

export interface HighlightCamera {
  center: readonly [number, number];
  zoom: number;
}

export interface CountryHighlight {
  key: keyof LayerVisibility;
  camera?: HighlightCamera;
}

const at = (lng: number, lat: number, zoom: number): HighlightCamera => ({ center: [lng, lat], zoom });

export const COUNTRY_HIGHLIGHTS: Readonly<Partial<Record<CountryCode, readonly CountryHighlight[]>>> = {
  TW: [{ key: "busLive", camera: at(121.52, 25.045, 13) }, { key: "tourHotSprings" }, { key: "indigenousTribes" }],
  JP: [{ key: "jmaVolcanoes" }, { key: "jmaSnowDepth" }, { key: "jmaWarnings" }],
  // 首爾：layerCoverage seoul 框中心；z10 起
  KR: [{ key: "krSeoulSubwayCongestion", camera: at(126.975, 37.565, 10.5) }, { key: "krEmergencyBells" }, { key: "krSafeDeliveryBoxes" }],
  IE: [{ key: "ieGaeltacht" }, { key: "ieWildAtlanticWay" }, { key: "iePeatExtractionBogs" }],
  // 倫敦：layerCoverage london 鏡頭中心、z5 起；氡氣：gb_radon_atlas 檔頭 center、z5 起
  GB: [{ key: "gbLondonJamCams", camera: at(-0.12, 51.51, 5.5) }, { key: "gbLondonChargingZones" }, { key: "gbRadon", camera: at(-2.64, 50.85, 5.5) }],
  CA: [{ key: "caPermafrost" }, { key: "caGlaciers" }, { key: "caGrainElevators" }],
  PH: [{ key: "phCoastalResources" }, { key: "phReclamation" }, { key: "phNatureSpots" }],
  // 農田邊界樣本：vn_field_boundaries 檔頭 center、z10 起
  VN: [{ key: "vnRiverbankErosion" }, { key: "vnCoalMines" }, { key: "vnFieldBoundaries", camera: at(107.14, 16.83, 10.5) }],
  // 高地村全國可見；淹水：layerCoverage 中部平原框中心、z6；
  // 作物 z6 起：th_crops 檔頭 center（南部 99.47, 7.69）畫面上只有 36 個面，改用實測 5.1 萬個面的東北部（2026-12-01）
  TH: [{ key: "thHighlandVillages" }, { key: "thFloodHistory", camera: at(101.15, 13.7, 6.5) }, { key: "thCrops", camera: at(101.5, 15.5, 6.5) }],
  // 馬來西亞（2026-12-18）：三層都是全國範圍，縮小就看得到（人口格網、紅樹林、礦區）
  MY: [{ key: "myPopulationGhs" }, { key: "myMangrovesGmw" }, { key: "myMiningMaus" }],
  // 印度：三層在預設鏡頭都看得到全國
  IN: [{ key: "inPowerPlants" }, { key: "inAirports" }, { key: "inPopulationDistrict" }],
  // 寮國：三層在預設鏡頭都看得到全國
  LA: [{ key: "laRoads" }, { key: "laPopulation" }, { key: "laDams" }],
  // IKN：layerCoverage ikn 框中心、z5；雅加達下陷：jakarta 框中心、z8
  ID: [{ key: "idIkn", camera: at(116.9, -0.875, 5.5) }, { key: "idSubsidence", camera: at(106.825, -6.25, 8.5) }, { key: "idFaults" }],
  // 快黏土、山屋：檔頭 center、z6 起
  NO: [{ key: "noQuickClay", camera: at(11.09, 60.13, 6.5) }, { key: "noGlaciers" }, { key: "noMountainHuts", camera: at(6.14, 58.99, 6.5) }],
  // 沼澤、泉與喀斯特：檔頭 center、z7 起
  EE: [{ key: "eeRailBaltica" }, { key: "eeMires", camera: at(23.8, 59.05, 7.5) }, { key: "eeSpringsKarst", camera: at(26.05, 59.25, 7.5) }],
  // 抽水站、自行車路網：檔頭 center、z8 起
  NL: [{ key: "nlPrimaryDikes" }, { key: "nlPumpingStations", camera: at(4.71, 52.8, 8.5) }, { key: "nlCyclingNetwork", camera: at(4.5, 51.9, 8.5) }],
  // 帝汶海油氣田、物種紀錄、專屬經濟海域：全國或海域可見，不需另飛鏡頭
  TL: [{ key: "tlAnpOilGasFields" }, { key: "tlSpeciesOccurrences" }, { key: "tlMarineEez" }],
  // 汶萊：離岸油氣全國可見；水上屋火災：Kampong Ayer（首都水上村）z11.5 起；清真寺：全國可見
  BN: [{ key: "bnOffshoreOil" }, { key: "bnWaterVillageFires", camera: at(114.945, 4.889, 11.5) }, { key: "bnReligiousSites" }],
  // 州油氣井：us_state_wells 檔頭 center（加州）、z6 起
  US: [{ key: "usStateWells", camera: at(-119.75, 35.5, 6.5) }, { key: "usOilGas" }, { key: "usRenewables" }],
  // 新加坡：全島 z10.4 即可見；小販中心、避難所為點、HDB 轉售價按鎮聚合為面（2026-12-18）
  SG: [{ key: "sgHawkerCentres" }, { key: "sgCivilShelters" }, { key: "sgHdbResaleTown" }],
  // 轟炸紀錄、土地租讓、經濟特區：全國可見（轟炸為熱區、其餘外框與點 z4 起）
  KH: [{ key: "khBombing19651975" }, { key: "khEconomicLandConcessions" }, { key: "khSpecialEconomicZones" }],
};
