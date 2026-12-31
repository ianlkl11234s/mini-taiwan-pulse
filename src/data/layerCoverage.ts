/**
 * 局部資料層的資料範圍（design-system spec §5.42「圖層看不到」、map-layers.md §3.8 V-3）。
 *
 * 只登記「資料只在某個城市／縣市」的圖層；全國都有資料的層不登記。
 * 視野提示卡用它判斷「視野內沒有這層的資料」，並提供「前往〇〇」按鈕（飛到 `bbox`）。
 *
 * 刻意不寫進 `layerManifest.ts`：manifest 是多軌同時編輯的共用登記檔，資料範圍又是
 * 「同目的地合併一個按鈕」的分組鍵，集中成「區域表＋圖層 → 區域」兩張小表最好維護。
 * `bbox` 以本機 PMTiles header 與行政界外框取整（2026-10-31），涵蓋該層全部資料即可，不求精準行政界。
 * 守門：`layerCoverage.test.ts` 掃圖層名稱含城市名的層，沒登記（也沒列例外）就紅。
 */
import type { LayerVisibility } from "../types";

export type CoverageLabel = { zh: string; en: string; ja: string };
/** [west, south, east, north] */
export type CoverageBbox = readonly [number, number, number, number];
export interface CoverageArea {
  label: CoverageLabel;
  bbox: CoverageBbox;
  /** 「前往」要放大到比整框更近時的鏡頭中心；外框偏一邊（倫敦軌道延伸到 Reading）才填，預設框中心 */
  center?: readonly [number, number];
}

export const COVERAGE_AREAS = {
  // solar_detected_7c_20261231.pmtiles：彰化、雲林、嘉義縣市、臺南、高雄、屏東
  changhuaToPingtung: { label: { zh: "彰化到屏東七縣市", en: "Changhua to Pingtung (7 counties and cities)", ja: "彰化から屏東までの7県市" }, bbox: [120.02, 21.89, 121.05, 24.21] },
  // gb_london_rail 西到 Reading（伊莉莎白線），其餘四檔都在大倫敦內
  london: { label: { zh: "倫敦", en: "London", ja: "ロンドン" }, bbox: [-0.98, 51.28, 0.34, 51.71], center: [-0.12, 51.51] },
  seoul: { label: { zh: "首爾", en: "Seoul", ja: "ソウル" }, bbox: [126.76, 37.41, 127.19, 37.72] },
  // ca_toronto_{ksi_collisions,theft_from_vehicle,dev_applications}.pmtiles header bounds 聯集取整（2026-11-17 加拿大第 4、6、8 波）
  toronto: { label: { zh: "多倫多市", en: "City of Toronto", ja: "トロント市" }, bbox: [-79.65, 43.57, -79.1, 43.87] },
  // vn_angiang_demo_v2.pmtiles 104.535–105.500E、9.466–10.520N 與 vn_angiang_aquaculture_v3.pmtiles 103.90–105.53E、9.38–10.50N（含富國島）header bounds 聯集取整（2026-11-17）
  anGiang: { label: { zh: "越南安江省", en: "An Giang, Vietnam", ja: "ベトナム An Giang 省" }, bbox: [103.85, 9.35, 105.55, 10.55] },
  taipei: { label: { zh: "臺北市", en: "Taipei City", ja: "台北市" }, bbox: [121.44, 24.94, 121.69, 25.23] },
  newTaipei: { label: { zh: "新北市", en: "New Taipei City", ja: "新北市" }, bbox: [121.28, 24.67, 122.01, 25.30] },
  // 1944 水域：public/geo/historical_water_1944_taipei.geojson 外框（121.399–121.652, 24.946–25.155）取整，含板橋、新莊、汐止
  taipeiBasin: { label: { zh: "臺北盆地", en: "Taipei Basin", ja: "台北盆地" }, bbox: [121.39, 24.94, 121.66, 25.16] },
  // 新北外框已包住臺北市
  twinCity: { label: { zh: "雙北", en: "Taipei & New Taipei", ja: "台北・新北" }, bbox: [121.28, 24.67, 122.01, 25.30] },
  // 臺南、臺北、澎湖三地號誌的外框（2026-12-23）
  signalCities: { label: { zh: "臺南、臺北與澎湖", en: "Tainan, Taipei & Penghu", ja: "台南・台北・澎湖" }, bbox: [119.31, 22.88, 121.67, 25.22] },
  // 東部公路車流調查點外框（2026-12-23）
  easternTaiwan: { label: { zh: "東部", en: "Eastern Taiwan", ja: "台湾東部" }, bbox: [120.60, 22.10, 122.00, 25.15] },
  // 路緣斜坡只有臺北市與臺中市有開放資料（2026-12-31）
  rampCities: { label: { zh: "臺北與臺中", en: "Taipei & Taichung", ja: "台北・台中" }, bbox: [120.46, 23.99, 121.69, 25.23], center: [121.54, 25.04] },
  taoyuan: { label: { zh: "桃園市", en: "Taoyuan City", ja: "桃園市" }, bbox: [120.98, 24.59, 121.48, 25.13] },
  hsinchuCity: { label: { zh: "新竹市", en: "Hsinchu City", ja: "新竹市" }, bbox: [120.88, 24.70, 121.03, 24.86] },
  changhua: { label: { zh: "彰化縣", en: "Changhua County", ja: "彰化県" }, bbox: [120.22, 23.78, 120.71, 24.21] },
  taichung: { label: { zh: "臺中市", en: "Taichung City", ja: "台中市" }, bbox: [120.46, 23.99, 121.46, 24.45] },
  // 30 天地圖挑戰 Day 4 r8 細格：臺中市＋彰化縣（兩框聯集）
  taichungChanghua: { label: { zh: "臺中與彰化", en: "Taichung & Changhua", ja: "台中・彰化" }, bbox: [120.22, 23.78, 121.46, 24.45] },
  tainan: { label: { zh: "臺南市", en: "Tainan City", ja: "台南市" }, bbox: [120.03, 22.88, 120.66, 23.42] },
  // 30 天地圖挑戰 Day 8 烏托邦：新北市中和區＋永和區（資料與 1955 計畫圖 121.464–121.536°E、24.964–25.024°N）
  zhongheYonghe: { label: { zh: "中和與永和", en: "Zhonghe & Yonghe", ja: "中和・永和" }, bbox: [121.455, 24.955, 121.545, 25.03] },
  // th_flood_history.pmtiles header bounds 99.456–102.877E、12.652–14.753N 取整（2026-11-23 泰國第 4 波；只涵蓋 16 府）
  thCentralPlain: { label: { zh: "泰國中部平原（16 府）", en: "Central Thailand (16 provinces)", ja: "タイ中部平野（16 県）" }, bbox: [99.4, 12.6, 102.9, 14.8] },
  // th_eec.pmtiles header bounds 100.646–101.992E、12.506–13.977N 取整（EEC 3 府：Chon Buri、Rayong、Chachoengsao）
  thEec: { label: { zh: "泰國東部經濟走廊（3 府）", en: "Eastern Economic Corridor, Thailand (3 provinces)", ja: "タイ東部経済回廊（3 県）" }, bbox: [100.6, 12.5, 102.0, 14.0] },
  // id_subsidence.pmtiles 雅加達 5 縣市觀測點（2023–2025；106.7–106.95E、-6.4–-6.1N 取整）：全國只有雅加達有資料
  // id_transjakarta.pmtiles header bounds 106.61–107.17E、-6.60–-6.04N 取整（TransJakarta 靜態 GTFS，雅加達都會區 Jabodetabek 3 省 13 縣市）
  jabodetabek: { label: { zh: "雅加達都會區", en: "Greater Jakarta (Jabodetabek)", ja: "ジャカルタ首都圏" }, bbox: [106.6, -6.65, 107.2, -6.0] },
  // id_ikn.pmtiles header bounds 116.53–117.27E、-1.14–-0.64N 取整（新首都 IKN 與周邊規劃範圍）
  ikn: { label: { zh: "新首都 IKN 一帶", en: "New capital (IKN) area", ja: "新首都 IKN 周辺" }, bbox: [116.5, -1.15, 117.3, -0.6] },
  jakarta: { label: { zh: "雅加達", en: "Jakarta", ja: "ジャカルタ" }, bbox: [106.65, -6.45, 107.0, -6.05] },
  // 30 天地圖挑戰 Day 6 西南海岸線三代：高雄北端到雲林口湖（資料 22.77–23.66°N）
  swCoast: { label: { zh: "臺灣西南沿海", en: "Southwest coast of Taiwan", ja: "台湾南西部沿岸" }, bbox: [119.95, 22.74, 120.42, 23.70] },
  // 30 天地圖挑戰 Day 23 味覺第三批：資料涵蓋整個國家（day23_taste_terms_{kr,gb,jp}.geojson 外框取整，2026-11-23）。
  // 這三層掛在模擬面板（台灣視角下開），所以登記整國外框，讓提示卡給「前往」按鈕。
  day23Korea: { label: { zh: "南韓", en: "South Korea", ja: "韓国" }, bbox: [126.0, 33.1, 131.1, 38.7] },
  day23Uk: { label: { zh: "英國", en: "United Kingdom", ja: "イギリス" }, bbox: [-7.9, 49.9, 1.9, 60.3] },
  day23Japan: { label: { zh: "日本", en: "Japan", ja: "日本" }, bbox: [122.8, 24.1, 145.4, 45.6] },
  // opera_dist_hualien_0403_quake.pmtiles header bounds（121.036–121.778E、23.414–24.405N）取整；太魯閣影像在框內北段
  hualienQuake: { label: { zh: "花蓮", en: "Hualien", ja: "花蓮" }, bbox: [121.03, 23.41, 121.78, 24.41], center: [121.58, 24.2] },
} as const satisfies Record<string, CoverageArea>;

export type CoverageAreaId = keyof typeof COVERAGE_AREAS;

export const LAYER_COVERAGE: Partial<Record<keyof LayerVisibility, CoverageAreaId>> = {
  // 英國：倫敦（TfL）
  gbLondonRailLines: "london",
  gbLondonStations: "london",
  gbLondonBikePoints: "london",
  gbLondonJamCams: "london",
  gbLondonChargingZones: "london",
  // 南韓：首爾
  krSeoulSubwayCongestion: "seoul",
  krSeoulZoning: "seoul",
  statsKrSeoulLivingPopSgg: "seoul",
  statsKrSeoulLivingPopDaySgg: "seoul",
  statsKrSeoulLivingPopNightSgg: "seoul",
  statsKrSeoulDayNightRatioSgg: "seoul",
  // 台灣：臺北市
  accidentTaipei: "taipei",
  riversideTreesTaipei: "taipei",
  renewablePermitsTaipei: "taipei",
  streetTreesTaipei3epoch: "taipei",
  streetTreesTaipeiDiff: "taipei",
  treePitsTaipei: "taipei",
  urbanZoningTaipei: "taipei",
  taipeiRoadTunnels: "taipei",
  taipeiEvacuate: "taipei",
  taipeiPumb: "taipei",
  taipeiSewer: "taipei",
  taipeiWaterloggingHistory: "taipei",
  statsTaipeiFactoryCountByIndustryTownship: "taipei",
  statsTaipeiFactoryCountTownship: "taipei",
  statsTaipeiGarbageCollectedTownship: "taipei",
  statsTaipeiResourceRecyclingTownship: "taipei",
  statsTaipeiRiversideBicycles: "taipei",
  statsTaipeiRiversideRentalStations: "taipei",
  statsTaipeiRiversideRentalTrips: "taipei",
  statsTaipeiSewerRateLegacyTownship: "taipei",
  statsTaipeiSewerRatePublicTownship: "taipei",
  statsTaipeiTrafficViolationCitations: "taipei",
  statsTaipeiUrbanRentalStations: "taipei",
  statsTaipeiUrbanRentalTrips: "taipei",
  statsTaipeiUsagePermitBuildingAreaTownship: "taipei",
  statsTaipeiUsagePermitBuildingCountTownship: "taipei",
  statsTaipeiUsagePermitCountByBuildTypeTownship: "taipei",
  statsTaipeiUsagePermitCountTownship: "taipei",
  statsTaipeiUsagePermitHouseholdCountTownship: "taipei",
  water1944Taipei: "taipeiBasin",
  // 新北市、雙北
  bridgeComparisonNewTaipei: "newTaipei",
  officialBridgesNewTaipei: "newTaipei",
  urbanZoningNewTaipei: "newTaipei",
  floodSensorIsochrone: "twinCity",
  freewayTdcsSim: "twinCity",
  // 其他縣市
  theftTaoyuan: "taoyuan",
  taoyuanWaterLevel: "taoyuan",
  trafficSignalsMultiCity: "signalCities",
  eastScreenlineTraffic: "easternTaiwan",
  statsTaoyuanAirportArrivals: "taoyuan",
  statsTaoyuanAirportDepartures: "taoyuan",
  statsTaoyuanAirportPassengerMovements: "taoyuan",
  statsTaoyuanAirportTransit: "taoyuan",
  officialBridgesHsinchu: "hsinchuCity",
  changhuaTrafficSignals: "changhua",
  statsTaichungRoadNoiseMonitoringStations: "taichung",
  twTaoyuanReportGrid: "taoyuan", // 桃園市民眾檢舉格網（僅桃園）
  trafficAccidentsTaichungA3: "taichung", // 臺中市 A3 財損事故（僅臺中）
  tainanBridgeInspections: "tainan",
  solarDetected: "changhuaToPingtung", // 大面積光電（衛星判讀）目前做了七個縣市
  mapchallengeDay04ScaleTcCh: "taichungChanghua",
  mapchallengeDay06Coast: "swCoast",
  mapchallengeDay06Taipei1932: "taipei",
  mapchallengeDay08Access: "zhongheYonghe",
  mapchallengeDay08Parks: "zhongheYonghe",
  mapchallengeDay08Sites: "zhongheYonghe",
  mapchallengeDay08Plan1955: "zhongheYonghe",
  mapchallengeDay23TasteKr: "day23Korea",
  mapchallengeDay23TasteGb: "day23Uk",
  mapchallengeDay23TasteJp: "day23Japan",
  tainanRoadTunnels: "tainan",
  crosswalksTpe: "taipei",
  paintedSidewalksTpe: "taipei",
  curbRamps: "rampCities",
  crosswalkJunctionsTnn: "tainan",
  vnAngiangDemo: "anGiang",
  vnAngiangAquaculture: "anGiang",
  vnAngiangCrops: "anGiang",
  idSubsidence: "jakarta",
  idTransjakarta: "jabodetabek",
  idIkn: "ikn",
  thFloodHistory: "thCentralPlain",
  thEec: "thEec",
  caTorontoKsi: "toronto",
  caTorontoTheftFromVehicle: "toronto",
  caTorontoDevApplications: "toronto",
  operaDistQuake: "hualienQuake",
};

export function layerCoverage(key: string): { id: CoverageAreaId; area: CoverageArea } | null {
  const id = LAYER_COVERAGE[key as keyof LayerVisibility];
  return id ? { id, area: COVERAGE_AREAS[id] } : null;
}
