/**
 * 2026-09-30 使用者確認照建議＋D 區修正（R3b）。
 * 線與面分階（design-system map-layers §3.2 L-1／L-4、§3.3 F-1／F-2；R3a）。
 *
 * 2026-09-30 使用者確認「照建議」，只改 osmPowerLines/cable 透明度 0.6 → 0.85。
 * 比較頁：docs/features/map-layer-restyle/r3-tiers.html。改階直接改這裡，不要回去改 overlayRegistry 的字面值。
 * 只收 OVERLAY_REGISTRY 畫的線面；hook 自己畫的另在 R3b。由 lineFillSpec.ts 的 withLineFillSpec 套用。
 *
 * 面（FILL_TIERS，key＝config id）：
 *   透明度依資料變化 → keep；規則網格 → grid；序列色分級 → graded；現在 ≤0.2 → background；其他 → coverage。
 *   同一個 config 裡非中心線（suffix 不含 core）的線＝這些面的外框，照 F-2 依面的階畫。
 * 線（LINE_TIERS，key＝`config id/suffix`；行政界用 config id）：
 *   寬＝線寬依資料變化 → keep；z14 ≤1.2 → thin；≥3 → emphasis；其他 → standard。
 *   透明度＝依資料 → keep；現在 ≥0.75 → standard（0.85）；其他 → reference（0.6）。
 */
import type { LayerVisibility } from "../types";
import type { LineTier } from "./mapStyleScale";

export type FillTier = "graded" | "coverage" | "background" | "grid";
export type LineOpacityTier = "standard" | "reference";
export interface LineTierSpec { width: LineTier | "keep"; opacity: LineOpacityTier | "keep" }

export const FILL_TIERS: Partial<Record<keyof LayerVisibility, FillTier | "keep">> = {
  activeFaults: "background", // 活動斷層 Fault Zone
  airports: "background", // 機場 Airport
  aquacultureCageNet: "coverage", // 海上箱網 Cage Net
  aquacultureIntegrated: "coverage", // 養殖漁業整合 Integrated
  aquaculturePonds: "coverage", // 逐口魚塭 Aquaculture Ponds
  aquacultureWaterSatellite: "coverage", // 衛星偵測養殖水體 Satellite Detected
  aquacultureWaterSatelliteMoa: "coverage", // 魚塭·官方標籤版(2026-07) MOA Labeled
  aquacultureWaterUnion: "coverage", // 魚塭·整合版 (官方∪衛星) Union
  aquacultureZone: "coverage", // 養殖漁業生產區 Production Zone
  aviationNoiseZones: "background", // 航空噪音法定里別 Aviation Zones
  buildingsGba: "graded", // 建物輪廓 Buildings
  cemeteryOsm: "coverage", // 墓區範圍 OSM Cemeteries
  cemeteryZoning: "coverage", // 都計墓葬用地 Zoning（北北）
  companyAgeStructure: "grid", // 公司年齡結構 Company Age
  companyCapitalGrid: "grid", // 公司資本額網格 Company Capital Grid
  companyIndustryDistribution: "grid", // 登記產業分布 Company Industry
  companyPoints: "keep", // 公司登記分布 Company Registry
  courtJurisdiction: "background", // 法院管轄區 Jurisdiction
  ecoNetworkZones: "coverage", // 國土綠網分區 Eco Network Zones
  eduCampusArea: "graded", // 校地面積 Campus Size
  eduCampusPolygon: "coverage", // 校地範圍 Campus Area
  eduDistrictElementary: "coverage", // 國小學區 Elementary District
  eduDistrictJunior: "coverage", // 國中學區 Junior High District
  eduDistrictSenior: "background", // 高中就學區（縣市級） Senior High District
  facOffshore: "background", // None
  factoryDensityGrid: "grid", // 生產中工廠密度 Factory Density
  forestCompartments: "coverage", // 林班 Compartments
  forestRecreation: "coverage", // 森林遊樂區 Recreation
  forestReserve: "coverage", // 保安林 Reserve
  industrialParkBoundaries: "coverage", // 產業園區邊界 Industrial Parks
  industrialParkComparison: "coverage", // 園區商工比較 Industrial Park Metrics
  industrialPowerPlant: "coverage", // 火力廠 polygon Thermal Plant
  industrialRefinery: "coverage", // 煉油 / 化工廠 Refinery
  industrialStorageTank: "coverage", // 油氣儲槽 Storage Tank
  isobath: "coverage", // 海底等深線 Isobath
  jpAccommodationDensity: "graded", // 旅宿密度網格 宿泊施設密度グリッド
  jpBuildingHeight: "grid", // 建物高度 PLATEAU
  lakesPondsOsm: "coverage", // 湖泊 / 埤塘 Lakes & Ponds
  mapchallengeDay04Facility: "grid", // 30 天地圖挑戰 Day 4 設施群聚 Facility Clusters
  mapchallengeDay04Overlap: "grid", // 30 天地圖挑戰 Day 4 熱區重疊 Hotspot Overlap
  mapchallengeDay04Population: "grid", // 30 天地圖挑戰 Day 4 人口密度基準 Population Density Baseline
  mapchallengeDay15Human: "grid", // 30 天地圖挑戰 Day 15 人類活動強度（H3 r8 百分位 5 級；未涵蓋斜線）
  mapchallengeDay15Eco: "grid", // 30 天地圖挑戰 Day 15 森林棲地完整性（H3 r8 百分位 5 級；未涵蓋斜線）
  mapchallengeDay15Quadrant: "grid", // 30 天地圖挑戰 Day 15 四象限與接觸帶（H3 r8；未涵蓋斜線）
  mapchallengeDay06Taipei1932: "coverage", // 30 天地圖挑戰 Day 6 1932 臺北市町界（面＋類別色）
  mapchallengeDay09UrbanRural: "graded", // 30 天地圖挑戰 Day 9 城鄉（鄉鎮 choropleth，密度五等份／設施 7 階）
  mapchallengeDay17LedShare: "graded", // 30 天地圖挑戰 Day 17 縣市路燈 LED 化（縣市 choropleth，LED 用電占比 5 級）
  mapchallengeDay19Complaints: "keep", // 30 天地圖挑戰 Day 19 異味陳情網格（類別色＋透明度依密度 5 級＝資料編碼，無外框）
  mapchallengeDay08Access: "graded", // 30 天地圖挑戰 Day 8 走到大公園要幾分鐘（viridis 四級）
  mapchallengeDay08Parks: "coverage", // 30 天地圖挑戰 Day 8 現有公園（面＋類別色；入口點另見 POINT_TIERS）
  mapchallengeDay08Sites: "coverage", // 30 天地圖挑戰 Day 8 新公園選址與代價（面＋類別色，外框用反差中性色）
  mapchallengeDay04ScaleTcCh: "grid", // 30 天地圖挑戰 Day 4 臺中與彰化工廠細格
  manufacturingCompanyDensityGrid: "grid", // 製造業公司登記密度 Manufacturing Registry Density
  nationalParks: "coverage", // 國家（自然）公園 National Parks
  jpNaturalParkAreas2015: "coverage", // 日本 自然公園地域 2015
  jpNationalParksMoe: "coverage", // 日本 国立公園（環境省 令和7）
  jpWildlifeProtectionMoe: "coverage", // 日本 国指定鳥獣保護区（環境省 令和7）
  jpDid: "graded", // 日本 人口集中地区 DID
  noiseCaptureGrid: "keep", // NoiseCapture 公民格網
  noiseControlZones: "background", // 噪音管制區 Control Zones
  nonUrbanZoning: "coverage", // 非都市土地使用分區 Non-Urban Zoning
  offshoreWindZones: "coverage", // 離岸風場 Offshore Wind
  ooklaFixedPerformance: "keep", // Ookla 固定網路效能格網 Fixed Performance Grid
  ooklaFixedTaiwan: "keep", // Ookla 台灣固定網路細格 Taiwan Fixed Fine Grid
  ooklaMobilePerformance: "keep", // Ookla 行動網路效能格網 Mobile Performance Grid
  ooklaMobileTaiwan: "keep", // Ookla 台灣行動細格 Taiwan Mobile Fine Grid
  osmBridgeFootprints: "background", // OSM 橋梁輪廓
  parkingOnstreet: "graded", // 路邊停車 On-street
  siteStudyM: "keep", // 設施研究 M（面填色用固定比例的透明度，隨滑桿縮放）
  siteStudyMRanges: "keep", // 設施研究 M・範圍
  siteStudyMParcels: "keep", // 設施研究 M・地塊
  siteStudyMPast: "keep", // 設施研究 M・歷史
  policeIsoCityDept: "keep", // 縣市警局 30/60 min
  policeIsoPrecinct: "keep", // 分局 15/30 min
  policeIsoSubstation: "keep", // 派出所 5/10 min
  ports: "background", // 港口 Port
  propertyValueGrid: "keep", // 不動產總市值網格 Value Grid
  publicLifeOsmCoverage: "graded", // 公共生活 OSM 映射密度
  realEstatePresaleGrid: "grid", // 預售熱力圖 Presale Grid
  realEstateRentalGrid: "grid", // 租賃熱力圖 Rental Grid
  realEstateSaleGrid: "grid", // 買賣熱力圖 Sale Grid
  regulatedFacilityDensityGrid: "grid", // 列管設施密度 Regulated Facility Density
  serviceAreaPolygon: "background", // 國道服務區範圍 SA Area
  stationsTHSR: "background", // 高鐵站 THSR Station
  stationsTRA: "background", // 台鐵站 TRA Station
  tourHotSpringZones: "background", // 溫泉露頭區 Hot Spring Zones
  tourScenicAreas: "background", // 國家風景區 Scenic Areas
  treePitsTaipei: "coverage", // 人行道樹穴 Tree Pits
  urbanFormGrid: "grid", // 都市紋理網格 Urban Form
  urbanZoningNewTaipei: "coverage", // 新北土地使用分區 New Taipei Zoning
  urbanZoningTaipei: "coverage", // 北市土地使用分區 Taipei Zoning
  waterFloodExtreme: "keep", // 淹水潛勢 Flood（10 降雨情境）
  waterProtectionZones: "keep", // 自來水保護區與地下水管制 Water Supply Protection
  waterReservoirs: "coverage", // 水庫 Reservoir
  waterRivers: "coverage", // 河川 River
  windPlan: "background", // 風電場規劃 Wind Plan
};

/** 行政界（L-5）三層另外在 overlayRegistry 明寫中性灰；寬度與透明度仍由這裡套。 */
export const LINE_TIERS: Readonly<Record<string, LineTierSpec>> = {
  "bridgeComparisonNewTaipei/line": { width: "emphasis", opacity: "standard" }, // 新北橋梁 OSM 比對
  "contour25k/line": { width: "keep", opacity: "reference" }, // 等高線 Contour 25k (10m)
  "contourDtm20/line": { width: "keep", opacity: "reference" }, // 等高線 Contour DTM20 (20m)
  "countyBoundary": { width: "emphasis", opacity: "standard" }, // 縣市界 County
  "cyclingRoutes/line": { width: "standard", opacity: "reference" }, // 自行車道 Cycling Route
  "evIsland/line": { width: "standard", opacity: "reference" }, // 充電站 最近距離 EV Island
  "farmRoads/line": { width: "standard", opacity: "standard" }, // 農路 Farm Roads
  "forestRoads/line": { width: "standard", opacity: "standard" }, // 林道 Forest Roads
  "gasCoverageAll/line": { width: "standard", opacity: "standard" }, // 加油站 最近距離 Coverage All
  "gasCoverageCpc/line": { width: "standard", opacity: "standard" }, // 中油 最近距離 Coverage CPC
  "gasCoverageFpcc/line": { width: "standard", opacity: "standard" }, // 台塑 最近距離 Coverage FPCC
  "gasCoverageTaisugar/line": { width: "standard", opacity: "standard" }, // 台糖 最近距離 Coverage Taisugar
  "highways/line": { width: "standard", opacity: "reference" }, // 國道 Highway
  "hikingTrails/line": { width: "standard", opacity: "standard" }, // 全台步道 Hiking Trails
  "mapchallengeDay05SeaView/line": { width: "keep", opacity: "standard" }, // 30 天地圖挑戰 Day 5 海景路段（寬依運具＋判定）
  "mapchallengeDay05SeaViewRuns/line": { width: "keep", opacity: "standard" }, // 30 天地圖挑戰 Day 5 最長連續海景（寬依名次）
  "mapchallengeDay17DarkRoads/line": { width: "keep", opacity: "standard" }, // 30 天地圖挑戰 Day 17 衛星看不到光的路段（寬依等級／名次；連續暗路段 11 名後透明只當點擊範圍）
  "mapchallengeDay15Quadrant/contact": { width: "standard", opacity: "standard" }, // 30 天地圖挑戰 Day 15 接觸帶外框（獨立要素，不是面外框；開關＝透明度 0）
  "mapchallengeDay21OsmRoads/line": { width: "keep", opacity: "standard" }, // 30 天地圖挑戰 Day 21 OSM 道路畫進的年份（寬依道路等級三級＝資料編碼）
  "mapchallengeDay06Coast/line": { width: "keep", opacity: "standard" }, // 30 天地圖挑戰 Day 6 臺南海岸線三代（L-1 強調值，最舊一代 ×1.4，mapchallengeDay06CoastWidthExpr）
  "mapchallengeDay06Lighthouses/link": { width: "standard", opacity: "standard" }, // 30 天地圖挑戰 Day 6 今昔連線（虛線）
  "maritimeBoundary/line": { width: "standard", opacity: "reference" }, // 領海界線 Maritime Boundary
  "maritimeBoundary/line-24nm": { width: "standard", opacity: "reference" }, // 領海界線 Maritime Boundary
  "officialBridgesHsinchu/line": { width: "emphasis", opacity: "standard" }, // 新竹市橋梁清冊
  "officialBridgesNewTaipei/line": { width: "emphasis", opacity: "standard" }, // 新北市轄管橋梁
  "osmBridgeCarriers/line": { width: "standard", opacity: "standard" }, // OSM 橋梁承載線
  "osmExpressway/line": { width: "emphasis", opacity: "standard" }, // 快速道路 Expressway
  "osmPowerLines/cable": { width: "thin", opacity: "standard" }, // 高壓輸電線 Power Lines
  "osmPowerLines/core": { width: "keep", opacity: "keep" }, // 高壓輸電線 Power Lines
  "osmRoadDrive/line": { width: "keep", opacity: "standard" }, // OSM 道路 OSM Roads
  "pipelineGas/line": { width: "standard", opacity: "standard" }, // 天然氣主幹線 Gas Pipeline
  "pipelineOilGas/line": { width: "standard", opacity: "reference" }, // 油氣管線 OSM Oil/Gas Pipeline
  "provincialRoads/line": { width: "standard", opacity: "reference" }, // 省道 Provincial Road
  "riverRpiSegments/line": { width: "emphasis", opacity: "standard" }, // 河川污染指數河段（推估）
  "riverRpiSegments/tidal": { width: "emphasis", opacity: "standard" }, // RPI 河段 感潮段（虛線）
  "speedZoneSegment/line": { width: "emphasis", opacity: "standard" }, // 區間測速 Speed Zone
  "submarineCables/line": { width: "standard", opacity: "reference" }, // OSM 通訊海纜 Submarine Cable
  "townshipBoundary": { width: "standard", opacity: "standard" }, // 鄉鎮市區界 Township
  "villageBoundary": { width: "thin", opacity: "standard" }, // 村里界 Village
  "waterBasins/line": { width: "thin", opacity: "reference" }, // 流域 Basin
  "waterCanals/core": { width: "thin", opacity: "reference" }, // 灌排渠道 Canal
  "stormDrainage/core": { width: "keep", opacity: "keep" }, // 雨水下水道：線寬＝真實管徑（1:1），透明度由圖層滑桿
  "stormDrainage/unknown": { width: "keep", opacity: "keep" }, // 雨水下水道 管徑未提供（虛線，固定細線）
  "waterLevees/core": { width: "thin", opacity: "keep" }, // 堤防 Levee
  "waterRivers/core": { width: "thin", opacity: "standard" }, // 河川 River
};

/** R3b：key/實際子圖層 id；共用實體層只套一次。資料與時序編碼 keep。 */
export type HookLineTierSpec = LineTierSpec & { outline?: FillTier };
export const HOOK_LINE_TIERS: Readonly<Record<string, HookLineTierSpec>> = {
  "agriculture/agri-ftw-fields-outline": {"width": "thin", "opacity": "reference"}, // src/map/agricultureLayerFactory.ts
  "agriLeisureFarmZones/agri-leisure-farm-zones-outline": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // src/map/agricultureLayerFactory.ts
  "agriRuralRegen/agri-rural-regen-outline": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // src/map/agricultureLayerFactory.ts
  "agriSoil/agri-soil-outline": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // src/map/agricultureLayerFactory.ts
  "animalShelterPressure/animal-shelter-pressure-line": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // src/hooks/useAnimalShelterPressureLayer.ts
  "aviationControl/aviation-control-line": {"width": "standard", "opacity": "reference"}, // src/hooks/useAviationAirspaceLayer.ts
  "aviationRestricted/aviation-restricted-line": {"width": "standard", "opacity": "reference"}, // src/hooks/useAviationAirspaceLayer.ts
  "bssNationalBridgePreview/bss-national-bridge-preview-multi-near-carrier-waterway-context": {"width": "emphasis", "opacity": "keep"}, // src/hooks/useBssBridgeLayers.ts
  "bssNationalBridgePreview/bss-national-bridge-preview-near-curved-carrier-local-context": {"width": "emphasis", "opacity": "keep"}, // src/hooks/useBssBridgeLayers.ts
  "bssNationalBridgePreview/bss-national-bridge-preview-no-crossing-nearest-route-context": {"width": "emphasis", "opacity": "keep"}, // src/hooks/useBssBridgeLayers.ts
  "bssNationalBridgePreview/bss-national-bridge-preview-no-waterway-carrier-consensus-context": {"width": "emphasis", "opacity": "keep"}, // src/hooks/useBssBridgeLayers.ts
  "bssNationalBridgePreview/bss-national-bridge-preview-offset-direction-line": {"width": "standard", "opacity": "keep"}, // src/hooks/useBssBridgeLayers.ts（方向線原本比情境線細，保留粗細區分，Claude 驗收修正）
  "bssNationalBridgePreview/bss-national-bridge-preview-ordinary-route-context": {"width": "emphasis", "opacity": "keep"}, // src/hooks/useBssBridgeLayers.ts
  "bssNationalBridgePreview/bss-national-bridge-preview-original-direction-line": {"width": "standard", "opacity": "keep"}, // src/hooks/useBssBridgeLayers.ts（方向線原本比情境線細，保留粗細區分，Claude 驗收修正）
  "bssNationalBridgePreview/bss-national-bridge-preview-stage1-local-direction-candidate": {"width": "standard", "opacity": "keep"}, // src/hooks/useBssBridgeLayers.ts（方向線原本比情境線細，保留粗細區分，Claude 驗收修正）
  "bssNationalBridgePreview/bss-national-bridge-preview-tied-route-consensus-context": {"width": "emphasis", "opacity": "keep"}, // src/hooks/useBssBridgeLayers.ts
  "bssNationalBridgePreview/bss-national-bridge-preview-waterway-crossing-context": {"width": "emphasis", "opacity": "keep"}, // src/hooks/useBssBridgeLayers.ts
  "coralReefDistribution/coral-reef-distribution-line": {"width": "thin", "opacity": "reference"}, // src/hooks/useCoralReefDistributionLayer.ts
  "droneNoFlyZone/drone-nfz-line": {"width": "standard", "opacity": "standard"}, // src/hooks/useDroneRestrictedZonesLayer.ts
  "droneRestrictedZone/drone-restricted-line": {"width": "standard", "opacity": "standard"}, // src/hooks/useDroneRestrictedZonesLayer.ts
  "flights/static-trails-line": {"width": "thin", "opacity": "reference"}, // src/map/staticTrails.ts
  "floodAlerts/floodAlerts-line": {"width": "standard", "opacity": "standard"}, // src/hooks/useDisasterAlertLayer.ts
  "floodSensorIsochrone/flood-sensor-isochrone-line": {"width": "thin", "opacity": "reference"}, // src/hooks/useFloodSensorIsochroneLayer.ts
  "freewayCongestion/freewayCongestion-line": {"width": "emphasis", "opacity": "standard"}, // src/hooks/useFreewayLayer.ts
  "funeralOperatorDensity/funeral-density-line": {"width": "thin", "opacity": "reference"}, // src/hooks/useFuneralDensityLayer.ts
  "gfwFishingEffort/gfw-fishing-effort-outline": {"width": "thin", "opacity": "reference"}, // src/hooks/useGfwFishingEffortLayer.ts
  "gfwHourlyGrid/gfw-hourly-grid-next-outline": {"width": "keep", "opacity": "keep"}, // src/hooks/useGfwHourlyGridLayer.ts
  "gfwHourlyGrid/gfw-hourly-grid-outline": {"width": "keep", "opacity": "keep"}, // src/hooks/useGfwHourlyGridLayer.ts
  "gfwHourlyGrid/gfw-hourly-grid-pmtiles-next-outline": {"width": "keep", "opacity": "keep"}, // src/hooks/useGfwHourlyGridLayer.ts
  "gfwHourlyGrid/gfw-hourly-grid-pmtiles-outline": {"width": "keep", "opacity": "keep"}, // src/hooks/useGfwHourlyGridLayer.ts
  "gfwHourlyGrid/gfw-hourly-grid-pmtiles-preload-outline": {"width": "keep", "opacity": "keep"}, // src/hooks/useGfwHourlyGridLayer.ts
  "gfwHourlyTracks/gfw-hourly-tracks-line": {"width": "standard", "opacity": "reference"}, // src/hooks/useGfwHourlyTracksLayer.ts
  "globalEvents/global-events-relations-line": {"width": "thin", "opacity": "keep"}, // src/hooks/useGlobalEventsLayer.ts
  "globalEvents/global-events-story-links-line": {"width": "standard", "opacity": "keep"}, // 可能同一件事虛線 · src/hooks/useGlobalEventsLayer.ts
  "jpAdminBoundaries/jp-admin-municipality-line": {"width": "standard", "opacity": "reference"}, // src/countries/jp/useJpAdminLayers.ts
  "jpAdminPrefecture/jp-admin-prefecture-line": {"width": "standard", "opacity": "reference"}, // src/countries/jp/useJpAdminLayers.ts
  "gbAdminBoundaries/gb-admin-lad-line": {"width": "emphasis", "opacity": "standard"}, // L-5 行政界：LAD 比照縣市 · src/countries/gb/useGbAdminLayers.ts
  "krAdminBoundaries/kr-admin-sido-line": {"width": "emphasis", "opacity": "standard"}, // L-5 行政界：시·도比照縣市 · src/countries/kr/useKrAdminLayers.ts
  "krAdminBoundaries/kr-admin-sgg-line": {"width": "standard", "opacity": "standard"}, // L-5：시군구比照鄉鎮市區 · src/countries/kr/useKrAdminLayers.ts
  "krAdminBoundaries/kr-admin-emd-line": {"width": "thin", "opacity": "standard"}, // L-5：행정동比照村里 · src/countries/kr/useKrAdminLayers.ts
  "krPorts/kr-ports-line": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // 港灣區外框 · src/countries/kr/useKrTransportLayers.ts
  "krNationalParks/kr-national-parks-line": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // 國立公園外框 · src/countries/kr/useKrDataLayers.ts
  "krCatchments/kr-catchments-line": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // 集水區外框 · src/countries/kr/useKrDataLayers.ts
  "krMarineProtectedAreas/kr-marine-protected-areas-line": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // 海洋保護區外框 · src/countries/kr/useKrDataLayers.ts
  "krNationalRoads/kr-national-roads-line": {"width": "standard", "opacity": "standard"}, // 一般國道（單一類，標準階）· src/countries/kr/useKrTransportLayers.ts
  "krRailLines/kr-rail-lines-line": {"width": "keep", "opacity": "keep"}, // 寬、透明度依 line_class（幹線強調、地鐵輕軌標準、側線細）· src/countries/kr/useKrTransportLayers.ts
  "krPowerLines/kr-power-lines-line": {"width": "keep", "opacity": "keep"}, // 寬、透明度依電壓（比照 osmPowerLines）· src/countries/kr/useKrEnergyLayers.ts
  "krPowerLines/kr-power-cables-line": {"width": "keep", "opacity": "keep"}, // 地下／海底電纜虛線，依電壓 · src/countries/kr/useKrEnergyLayers.ts
  "krOilGas/kr-oil-gas-line": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // 油氣設施外框（依類型色）· src/countries/kr/useKrEnergyLayers.ts
  "krOilGas/kr-oil-gas-pipelines-line": {"width": "keep", "opacity": "keep"}, // 油氣管線（依 substance）· src/countries/kr/useKrEnergyLayers.ts
  "caAdminBoundaries/ca-admin-pr-line": {"width": "emphasis", "opacity": "standard"}, // L-5 行政界：省／地區比照縣市 · src/countries/ca/useCaAdminLayers.ts
  "caAdminBoundaries/ca-admin-cd-line": {"width": "standard", "opacity": "standard"}, // L-5：普查區比照鄉鎮市區 · src/countries/ca/useCaAdminLayers.ts
  "caAdminBoundaries/ca-admin-csd-line": {"width": "thin", "opacity": "standard"}, // L-5：普查分區比照村里 · src/countries/ca/useCaAdminLayers.ts
  "ieAdminBoundaries/ie-admin-la-line": {"width": "emphasis", "opacity": "standard"}, // L-5 行政界：地方政府比照縣市 · src/countries/ie/useIeAdminLayers.ts
  "ieAdminBoundaries/ie-admin-ed-line": {"width": "standard", "opacity": "standard"}, // L-5：選舉分區比照鄉鎮市區 · src/countries/ie/useIeAdminLayers.ts
  "ieAdminBoundaries/ie-admin-sa-line": {"width": "thin", "opacity": "standard"}, // L-5：統計小區比照村里 · src/countries/ie/useIeAdminLayers.ts
  "caMajorRoads/ca-major-roads-line": {"width": "keep", "opacity": "keep"}, // 寬依道路等級（L-1 三階 match）· src/countries/ca/useCaTransportLayers.ts
  "caRailways/ca-rail-tracks-line": {"width": "keep", "opacity": "keep"}, // 寬、透明度依 track_class · src/countries/ca/useCaTransportLayers.ts
  "caRailways/ca-rail-tracks-minor-line": {"width": "keep", "opacity": "keep"}, // 支線、側線 z10 起 · src/countries/ca/useCaTransportLayers.ts
  "caPowerGrid/ca-power-lines-line": {"width": "standard", "opacity": "standard"}, // 電力線（不分電壓）· src/countries/ca/useCaEnergyLayers.ts
  "caPowerGrid/ca-power-cables-line": {"width": "standard", "opacity": "standard"}, // 水下電力線虛線 · src/countries/ca/useCaEnergyLayers.ts
  "caOilGas/ca-oil-gas-major-pipelines-line": {"width": "keep", "opacity": "keep"}, // 主要管線（依產品）· src/countries/ca/useCaEnergyLayers.ts
  "caOilGas/ca-oil-gas-pipelines-line": {"width": "keep", "opacity": "keep"}, // ODI 集輸管線 z8 起（依物質）· src/countries/ca/useCaEnergyLayers.ts
  "caPopulationCentres/ca-population-centres-outline": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // 人口中心面外框（F-2）· src/countries/ca/useCaEnergyLayers.ts
  "caFederalDistricts/ca-fed-line": {"width": "standard", "opacity": "standard"}, // L-5 行政界中性灰：聯邦選區比照鄉鎮市區 · src/countries/ca/useCaAreaLayers.ts
  "caPostalFsa/ca-fsa-line": {"width": "thin", "opacity": "standard"}, // L-5：FSA 細外框 · src/countries/ca/useCaAreaLayers.ts
  "caIndigenousLands/ca-indigenous-lands-outline": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // 原住民土地面外框（F-2）· src/countries/ca/useCaAreaLayers.ts
  "caDeprivation/ca-cimd-seam": {"width": "keep", "opacity": "keep"}, // 分級面底圖色細縫（F-2 gradedSeamPaint）· src/countries/ca/useCaAreaLayers.ts
  "caRents/ca-rents-seam": {"width": "keep", "opacity": "keep"}, // 分級面底圖色細縫（F-2 gradedSeamPaint）· src/countries/ca/useCaAreaLayers.ts
  "gbSmallAreaBoundaries/gb-small-areas-line": {"width": "thin", "opacity": "standard"}, // L-5：統計小區比照村里 · src/countries/gb/useGbAdminLayers.ts
  "gbSmallAreaBoundaries/gb-ni-sdz-line": {"width": "thin", "opacity": "standard"}, // L-5：北愛 SDZ（與 DZ 擇一）· src/countries/gb/useGbAdminLayers.ts
  "gbSmallAreaBoundaries/gb-small-areas-low-line": {"width": "thin", "opacity": "standard"}, // L-5：統計小區 z5–7 低縮放段 · src/countries/gb/useGbAdminLayers.ts
  "gbSmallAreaBoundaries/gb-ni-sdz-low-line": {"width": "thin", "opacity": "standard"}, // L-5：北愛 SDZ z5–7 低縮放段 · src/countries/gb/useGbAdminLayers.ts
  "twCountyMigrationFlows/tw-county-migration-flows-line": {"width": "keep", "opacity": "standard"}, // 線寬＝人數 4 級（資料驅動） · src/hooks/useCountyMigrationFlowsLayer.ts
  "gbMaritimeLimits/gb-maritime-limits-line": {"width": "keep", "opacity": "standard"}, // L-5 海域界：寬依界線類型（L-1 三階 match）· src/countries/gb/useGbMaritimeLimitsLayer.ts
  "gbMaritimeLimits/gb-maritime-limits-dashed": {"width": "keep", "opacity": "standard"}, // L-2 [4,3]：大陸棚、四地分區 · src/countries/gb/useGbMaritimeLimitsLayer.ts
  "gbMaritimeLimits/gb-maritime-limits-closing": {"width": "keep", "opacity": "standard"}, // 海灣封口線 z8 起 · src/countries/gb/useGbMaritimeLimitsLayer.ts
  "gbRivers/gb-rivers-line": {"width": "keep", "opacity": "keep"}, // 寬依 form／北愛 Strahler（L-1 三階）、湖中連接段淡化 · src/countries/gb/useGbWaterLayers.ts
  "gbFloodDefenceAssets/gb-flood-defences-line": {"width": "standard", "opacity": "keep"}, // 透明度：天然高地淡化（資料編碼）· src/countries/gb/useGbWaterLayers.ts
  "gbFloodDefenceAssets/gb-flood-defences-z5-6-line": {"width": "standard", "opacity": "keep"}, // z5–6 小檔 · src/countries/gb/useGbWaterLayers.ts
  "gbCoastalErosionRisk/gb-coastal-erosion-outline": {"width": "keep", "opacity": "keep"}, // 侵蝕帶外框（低縮放加寬，寬度逐縮放）· src/countries/gb/useGbWaterLayers.ts
  "gbCoastalErosionRisk/gb-coastal-erosion-ni-line": {"width": "emphasis", "opacity": "standard"}, // 北愛 2019 風險等級線 · src/countries/gb/useGbWaterLayers.ts
  "gbLondonRailLines/gb-london-rail-lines-line": {"width": "standard", "opacity": "standard"}, // 依 mode 5 色 · src/countries/gb/useGbTransportLayers.ts
  "gbProtectedAreas/gb-protected-areas-line": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // 保護區外框（依類別色）· src/countries/gb/useGbNatureLayers.ts
  "gbMarineProtectedAreas/gb-marine-protected-areas-line": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // 海洋保護區外框 · src/countries/gb/useGbNatureLayers.ts
  "gbTrails/gb-trails-national-line": {"width": "emphasis", "opacity": "standard"}, // 國家步道（粗線，比照 hikingTrails）· src/countries/gb/useGbNatureLayers.ts
  "gbPowerLines/gb-power-lines-line": {"width": "keep", "opacity": "keep"}, // 寬、透明度依電壓 5 級（比照 osmPowerLines）· src/countries/gb/useGbEnergyLayers.ts
  "gbPowerLines/gb-power-cables-line": {"width": "keep", "opacity": "keep"}, // 地下／海底電纜虛線，依電壓 · src/countries/gb/useGbEnergyLayers.ts
  "gbOilGasFields/gb-oil-gas-fields-line": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // 油氣田外框（依類型色）· src/countries/gb/useGbEnergyLayers.ts
  "gbTrails/gb-trails-forest-line": {"width": "standard", "opacity": "standard"}, // 公有林步道依 category 分色 · src/countries/gb/useGbNatureLayers.ts
  "gbLondonChargingZones/gb-london-charging-zones-line": {"width": "standard", "opacity": "standard"}, // 收費區外框 · src/countries/gb/useGbTransportLayers.ts
  "gbPlanningConstraints/gb-planning-constraints-line": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // 規劃限制區外框（依類別色）· src/countries/gb/useGbEnvPlanningLayers.ts
  "gbMajorRoads/gb-major-roads-line": {"width": "keep", "opacity": "standard"}, // 寬依 road_class 對 L-1 三階（高速強調／A 標準／B 細，L-5）· src/countries/gb/useGbTransportLayers.ts
  "gbBridgesTunnels/gb-bridges-tunnels-bridge-line": {"width": "keep", "opacity": "standard"}, // 寬依 road_class（同主要路網 L-5）· src/countries/gb/useGbOsmLayers.ts
  "gbBridgesTunnels/gb-bridges-tunnels-tunnel-line": {"width": "keep", "opacity": "standard"}, // 隧道虛線，寬依 road_class · src/countries/gb/useGbOsmLayers.ts
  "jpAirports/jp-airports-line": {"width": "standard", "opacity": "reference"}, // src/countries/jp/useJpAirportsLayer.ts
  "jpCareCombined/jp-medical-care-aggregate-outline": {"width": "keep", "opacity": "keep", "outline": "graded"}, // src/countries/jp/useJpMedicalLayers.ts
  "jpCareDayServices/jp-medical-care-aggregate-outline": {"width": "keep", "opacity": "keep", "outline": "graded"}, // src/countries/jp/useJpMedicalLayers.ts
  "jpCareEquipment/jp-medical-care-aggregate-outline": {"width": "keep", "opacity": "keep", "outline": "graded"}, // src/countries/jp/useJpMedicalLayers.ts
  "jpCareHomeVisit/jp-medical-care-aggregate-outline": {"width": "keep", "opacity": "keep", "outline": "graded"}, // src/countries/jp/useJpMedicalLayers.ts
  "jpCarePlanning/jp-medical-care-aggregate-outline": {"width": "keep", "opacity": "keep", "outline": "graded"}, // src/countries/jp/useJpMedicalLayers.ts
  "jpCareResidential/jp-medical-care-aggregate-outline": {"width": "keep", "opacity": "keep", "outline": "graded"}, // src/countries/jp/useJpMedicalLayers.ts
  "jpMarineEbsaCoastal/jp-tourism-jp-marine-ebsa-coastal-line": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // src/countries/jp/useJpTourismLayers.ts
  "jpMedicalAreasPrimary/jp-medical-areas-1-outline": {"width": "keep", "opacity": "keep", "outline": "background"}, // src/countries/jp/useJpMedicalLayers.ts
  "jpMedicalAreasSecondary/jp-medical-areas-2-outline": {"width": "keep", "opacity": "keep", "outline": "background"}, // src/countries/jp/useJpMedicalLayers.ts
  "jpMedicalAreasTertiary/jp-medical-areas-3-outline": {"width": "keep", "opacity": "keep", "outline": "background"}, // src/countries/jp/useJpMedicalLayers.ts
  "jpMedicalClinics/jp-medical-facilities-aggregate-outline": {"width": "keep", "opacity": "keep", "outline": "graded"}, // src/countries/jp/useJpMedicalLayers.ts
  "jpMedicalDental/jp-medical-facilities-aggregate-outline": {"width": "keep", "opacity": "keep", "outline": "graded"}, // src/countries/jp/useJpMedicalLayers.ts
  "jpMedicalHospitals/jp-medical-facilities-aggregate-outline": {"width": "keep", "opacity": "keep", "outline": "graded"}, // src/countries/jp/useJpMedicalLayers.ts
  "jpMedicalMaternity/jp-medical-facilities-aggregate-outline": {"width": "keep", "opacity": "keep", "outline": "graded"}, // src/countries/jp/useJpMedicalLayers.ts
  "jpMedicalPharmacies/jp-medical-facilities-aggregate-outline": {"width": "keep", "opacity": "keep", "outline": "graded"}, // src/countries/jp/useJpMedicalLayers.ts
  "jpNaturalParksNational/jp-tourism-jp-natural-parks-national-line": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // src/countries/jp/useJpTourismLayers.ts
  "jpNaturalParksPrefectural/jp-tourism-jp-natural-parks-prefectural-line": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // src/countries/jp/useJpTourismLayers.ts
  "jpNaturalParksQuasiNational/jp-tourism-jp-natural-parks-quasi-national-line": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // src/countries/jp/useJpTourismLayers.ts
  "jpNatureConservationArea/jp-tourism-jp-nature-conservation-area-line": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // src/countries/jp/useJpTourismLayers.ts
  "jpNatureConservationSpecialDistrict/jp-tourism-jp-nature-conservation-special-district-line": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // src/countries/jp/useJpTourismLayers.ts
  "jpPrimitiveNatureEnvironmentArea/jp-tourism-jp-primitive-nature-environment-area-line": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // src/countries/jp/useJpTourismLayers.ts
  "jpRailways/jp-railways-line": {"width": "emphasis", "opacity": "standard"}, // src/countries/jp/useJpRailwaysLayer.ts
  "jpExpressways/jp-expressways-line": {"width": "emphasis", "opacity": "standard"}, // src/countries/jp/useJpExpresswaysLayer.ts
  "jpMajorRoads/jp-major-roads-line": {"width": "standard", "opacity": "standard"}, // 線寬依 road_class_code 資料編碼（L-5 三階）· src/countries/jp/useJpMajorRoadsLayer.ts
  "jpMajorRoads/jp-major-roads-z5-line": {"width": "standard", "opacity": "standard"}, // 線寬依 road_class_code 資料編碼（L-5 三階）· src/countries/jp/useJpMajorRoadsLayer.ts
  "jpMunicipalRoads/jp-municipal-roads-hokkaido_tohoku-line": {"width": "thin", "opacity": "standard"}, // 市町村道 6 片同一樣式（L-1 最細階＋淡色）· src/countries/jp/useJpMunicipalRoadsLayer.ts
  "jpMunicipalRoads/jp-municipal-roads-kanto-line": {"width": "thin", "opacity": "standard"}, // 市町村道 6 片同一樣式（L-1 最細階＋淡色）· src/countries/jp/useJpMunicipalRoadsLayer.ts
  "jpMunicipalRoads/jp-municipal-roads-chubu-line": {"width": "thin", "opacity": "standard"}, // 市町村道 6 片同一樣式（L-1 最細階＋淡色）· src/countries/jp/useJpMunicipalRoadsLayer.ts
  "jpMunicipalRoads/jp-municipal-roads-kinki-line": {"width": "thin", "opacity": "standard"}, // 市町村道 6 片同一樣式（L-1 最細階＋淡色）· src/countries/jp/useJpMunicipalRoadsLayer.ts
  "jpMunicipalRoads/jp-municipal-roads-chugoku_shikoku-line": {"width": "thin", "opacity": "standard"}, // 市町村道 6 片同一樣式（L-1 最細階＋淡色）· src/countries/jp/useJpMunicipalRoadsLayer.ts
  "jpMunicipalRoads/jp-municipal-roads-kyushu_okinawa-line": {"width": "thin", "opacity": "standard"}, // 市町村道 6 片同一樣式（L-1 最細階＋淡色）· src/countries/jp/useJpMunicipalRoadsLayer.ts
  "jpWaterLakes/jp-water-jpWaterLakes-outline": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // src/countries/jp/useJpWaterLayers.ts
  "jpWaterSupplyAreas/jp-water-jpWaterSupplyAreas-outline": {"width": "keep", "opacity": "keep", "outline": "background"}, // src/countries/jp/useJpWaterLayers.ts
  "jpWaterRivers/jp-water-jpWaterRivers": {"width": "standard", "opacity": "standard"}, // src/countries/jp/useJpWaterLayers.ts
  "jpWildlifeProtectionNational/jp-tourism-jp-wildlife-protection-national-line": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // src/countries/jp/useJpTourismLayers.ts
  "jpWildlifeSpecialProtectionDesignatedArea/jp-tourism-jp-wildlife-special-protection-designated-area-line": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // src/countries/jp/useJpTourismLayers.ts
  "jpWildlifeSpecialProtectionDistrict/jp-tourism-jp-wildlife-special-protection-district-line": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // src/countries/jp/useJpTourismLayers.ts
  "jpWorldNaturalHeritageHistorical/jp-tourism-jp-world-natural-heritage-historical-line": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // src/countries/jp/useJpTourismLayers.ts
  "lifelineAlerts/lifelineAlerts-line": {"width": "standard", "opacity": "standard"}, // src/hooks/useDisasterAlertLayer.ts
  "plaActivity/pla-activity-line": {"width": "keep", "opacity": "keep"}, // src/hooks/usePlaActivityLayer.ts
  "propertyValueAdmin/property-value-admin-county-line": {"width": "keep", "opacity": "keep", "outline": "graded"}, // src/hooks/usePropertyValueAdminLayer.ts
  "propertyValueAdmin/property-value-admin-township-line": {"width": "keep", "opacity": "keep", "outline": "graded"}, // src/hooks/usePropertyValueAdminLayer.ts
  "rail/rail-tracks-line": {"width": "emphasis", "opacity": "standard"}, // src/map/railTracks.ts
  "roadCongestion/road-congestion-line": {"width": "emphasis", "opacity": "standard"}, // src/hooks/useRoadCongestionLayer.ts
  "roadEvents/roadEvents-line": {"width": "standard", "opacity": "standard"}, // src/hooks/useRoadEventsLayer.ts
  "safetyAlerts/safetyAlerts-line": {"width": "standard", "opacity": "standard"}, // src/hooks/useDisasterAlertLayer.ts
  "satellitesYaogan/sat-footprint-outer": {"width": "thin", "opacity": "reference"}, // src/hooks/useSatellitesLayer.ts
  "satellitesYaogan/sat-track": {"width": "standard", "opacity": "reference"}, // src/hooks/useSatellitesLayer.ts
  "soilLiquefactionPotential/soil-liquefaction-potential-outline": {"width": "thin", "opacity": "reference"}, // src/hooks/useSoilLiquefactionLayers.ts
  "transitAlerts/transitAlerts-line": {"width": "standard", "opacity": "standard"}, // src/hooks/useDisasterAlertLayer.ts
  "typhoonTracks/typhoon-tracks-line-forecast": {"width": "standard", "opacity": "reference"}, // src/hooks/useTyphoonTracksLayer.ts
  "typhoonTracks/typhoon-tracks-line-observed": {"width": "emphasis", "opacity": "standard"}, // src/hooks/useTyphoonTracksLayer.ts
  "vesselWatch/vessel-watch-trail-line": {"width": "standard", "opacity": "reference"}, // src/hooks/useVesselWatchLayer.ts
  "weatherAlerts/weatherAlerts-line": {"width": "standard", "opacity": "standard"}, // src/hooks/useDisasterAlertLayer.ts
  "phAdminBoundaries/ph-admin-region-line": {"width": "emphasis", "opacity": "standard"}, // L-5 行政界：region 比照縣市 · src/countries/ph/usePhLayers.ts
  "phAdminBoundaries/ph-admin-province-line": {"width": "emphasis", "opacity": "standard"}, // L-5：省比照縣市 · src/countries/ph/usePhLayers.ts
  "phAdminBoundaries/ph-admin-municipality-line": {"width": "standard", "opacity": "standard"}, // L-5：市鎮比照鄉鎮市區 · src/countries/ph/usePhLayers.ts
  "phAdminBoundaries/ph-admin-barangay-line": {"width": "thin", "opacity": "standard"}, // L-5：barangay 比照村里 · src/countries/ph/usePhLayers.ts
  "phPopulation/ph-population-region-line": {"width": "keep", "opacity": "keep"}, // 分級面底圖色細縫（F-2）· src/countries/ph/usePhLayers.ts
  "phPopulation/ph-population-province-line": {"width": "keep", "opacity": "keep"}, // 分級面底圖色細縫（F-2）· src/countries/ph/usePhLayers.ts
  "phPopulation/ph-population-municipality-line": {"width": "keep", "opacity": "keep"}, // 分級面底圖色細縫（F-2）· src/countries/ph/usePhLayers.ts
  "phPopulation/ph-population-barangay-line": {"width": "keep", "opacity": "keep"}, // 分級面底圖色細縫（F-2）· src/countries/ph/usePhLayers.ts
  "phMajorRoads/ph-major-roads-line": {"width": "keep", "opacity": "standard"}, // 寬依道路等級 · src/countries/ph/usePhLayers.ts
  "phMajorRoads/ph-major-rail-line": {"width": "standard", "opacity": "standard"}, // 鐵道單一類 · src/countries/ph/usePhLayers.ts
  "phPowerGrid/ph-power-lines-line": {"width": "keep", "opacity": "standard"}, // 寬依電壓（比照 osmPowerLines）· src/countries/ph/usePhLayers.ts
  "phPowerGrid/ph-power-cables-line": {"width": "keep", "opacity": "standard"}, // 地下／海底電纜虛線，寬依電壓 · src/countries/ph/usePhLayers.ts
  "phPipelines/ph-pipelines-line": {"width": "standard", "opacity": "standard"}, // 依內容物分色 · src/countries/ph/usePhLayers.ts
  "thAdminBoundaries/th-admin-country-line": {"width": "emphasis", "opacity": "standard"}, // L-5：國界 · src/countries/th/useThLayers.ts
  "thAdminBoundaries/th-admin-province-line": {"width": "emphasis", "opacity": "standard"}, // L-5：77 府比照縣市 · src/countries/th/useThLayers.ts
  "thAdminBoundaries/th-admin-amphoe-line": {"width": "emphasis", "opacity": "standard"}, // L-5：928 縣 · src/countries/th/useThLayers.ts
  "thAdminBoundaries/th-admin-tambon-line": {"width": "emphasis", "opacity": "standard"}, // L-5：7,425 區 · src/countries/th/useThLayers.ts
  "thPopulation/th-population-province-line": {"width": "keep", "opacity": "keep"}, // 分級面底圖色細縫（F-2）· src/countries/th/useThLayers.ts
  "thPopulation/th-population-amphoe-line": {"width": "keep", "opacity": "keep"}, // 同上 · src/countries/th/useThLayers.ts
  "thMajorRoads/th-major-roads-line": {"width": "keep", "opacity": "standard"}, // 寬依道路等級 · src/countries/ph/usePhLayers.ts（泰國規格）
  "thMajorRoads/th-major-rail-line": {"width": "standard", "opacity": "standard"}, // 鐵道 · src/countries/ph/usePhLayers.ts（泰國規格）
  "thPowerGrid/th-power-lines-line": {"width": "keep", "opacity": "standard"}, // 寬依電壓 · src/countries/ph/usePhLayers.ts（泰國規格）
  "thPipelines/th-pipelines-line": {"width": "keep", "opacity": "standard"}, // 依內容物分色、油氣較寬 · src/countries/ph/usePhLayers.ts（泰國規格）
  "vnAdminBoundaries/vn-admin-province-line": {"width": "emphasis", "opacity": "standard"}, // L-5：34 省比照縣市 · src/countries/vn/useVnLayers.ts
  "vnPopulation/vn-population-province-line": {"width": "keep", "opacity": "keep"}, // 分級面底圖色細縫（F-2）· src/countries/vn/useVnLayers.ts
  "vnMajorRoads/vn-major-roads-line": {"width": "keep", "opacity": "standard"}, // 寬依道路等級 · src/countries/ph/usePhLayers.ts（越南規格）
  "vnMajorRoads/vn-major-rail-line": {"width": "standard", "opacity": "standard"}, // 鐵道營運中 · src/countries/ph/usePhLayers.ts（越南規格）
  "vnMajorRoads/vn-major-rail-construction-line": {"width": "standard", "opacity": "standard"}, // 鐵道興建中虛線 · src/countries/ph/usePhLayers.ts（越南規格）
  "vnPowerGrid/vn-power-lines-line": {"width": "keep", "opacity": "standard"}, // 寬依電壓 · src/countries/ph/usePhLayers.ts（越南規格）
  "vnPowerGrid/vn-power-cables-line": {"width": "keep", "opacity": "standard"}, // 地下／海底電纜虛線 · src/countries/ph/usePhLayers.ts（越南規格）
  "vnOilGas/vn-pipelines-gem-line": {"width": "keep", "opacity": "standard"}, // GEM 油氣管線 · src/countries/ph/usePhLayers.ts（越南規格）
  "vnOilGas/vn-pipelines-osm-line": {"width": "standard", "opacity": "standard"}, // OSM 天然氣管線 · src/countries/ph/usePhLayers.ts（越南規格）
  "vnAngiangDemo/vn-angiang-clusters-outline": {"width": "keep", "opacity": "standard"}, // 安江工業群外框，低縮放加粗 · src/countries/ph/usePhLayers.ts（越南規格）
  "phUrbanRail/ph-urban-rail-line": {"width": "keep", "opacity": "standard"}, // 依線別分色，營運線比渡線粗 · src/countries/ph/usePhLayers.ts
  "phExpressways/ph-expressways-line": {"width": "keep", "opacity": "standard"}, // 依收費分色，收費路較粗 · src/countries/ph/usePhLayers.ts  "fire119Live/fire119-live-district-line": {"width": "thin", "opacity": "reference", "outline": "graded"}, // 只到行政區的案件鄉鎮外框 · src/hooks/useFire119LiveLayer.ts
  "fire119Live/fire119-live-road": {"width": "emphasis", "opacity": "reference"}, // 點開／滑過路段級案件時淡淡高亮整條路 · src/hooks/useFire119LiveLayer.ts
  "cnAdminBoundaries/cn-admin-province-line": {"width": "emphasis", "opacity": "standard"}, // L-5：省比照縣市 · src/countries/cn/useCnLayers.ts
  "cnAdminBoundaries/cn-admin-prefecture-line": {"width": "standard", "opacity": "standard"}, // L-5：地級比照鄉鎮市區 · src/countries/cn/useCnLayers.ts
  "cnPopulation/cn-population-province-line": {"width": "keep", "opacity": "keep"}, // 分級面底圖色細縫（F-2）· src/countries/cn/useCnLayers.ts
  "cnPopulation/cn-population-prefecture-line": {"width": "keep", "opacity": "keep"}, // 分級面底圖色細縫（F-2）· src/countries/cn/useCnLayers.ts
  "cnMajorRoads/cn-major-roads-line": {"width": "keep", "opacity": "standard"}, // 寬依道路等級 · src/countries/cn/useCnLayers.ts
  "cnMajorRoads/cn-major-rail-line": {"width": "keep", "opacity": "standard"}, // 寬依鐵路類型（高鐵較粗）· src/countries/cn/useCnLayers.ts
  "cnPowerGrid/cn-power-lines-line": {"width": "keep", "opacity": "standard"}, // 寬依電壓（比照 osmPowerLines）· src/countries/cn/useCnLayers.ts
  "cnRivers/cn-rivers-line": {"width": "keep", "opacity": "standard"}, // 寬依流量等級 · src/countries/cn/useCnLayers.ts
  "cnActiveFaults/cn-active-faults-line": {"width": "standard", "opacity": "standard"}, // 依錯動型態分色 · src/countries/cn/useCnLayers.ts
  "cnEez/cn-eez-outline": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // src/countries/cn/useCnLayers.ts
  "cnEthnicAutonomy/cn-ethnic-autonomy-outline": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // src/countries/cn/useCnLayers.ts
  "cnDams/cn-reservoirs-outline": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // src/countries/cn/useCnLayers.ts
  "cnNatureReserves/cn-nature-reserves-outline": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // src/countries/cn/useCnLayers.ts
  "cnWdpa/cn-wdpa-outline": {"width": "keep", "opacity": "keep", "outline": "coverage"}, // src/countries/cn/useCnLayers.ts
  "cnPipelines/cn-pipelines-line": {"width": "standard", "opacity": "standard"}, // 運轉中實線，依輸送物分色；路線精度低者淡化 · src/countries/cn/useCnLayers.ts
  "cnPipelines/cn-pipelines-planned-line": {"width": "standard", "opacity": "standard"}, // 非運轉中虛線 · src/countries/cn/useCnLayers.ts
};

export const HOOK_FILL_TIERS: Readonly<Record<string, FillTier | "keep">> = {
  "fire119Live/fire119-live-district-fill": "graded", // 只到行政區的案件件數面量 · src/hooks/useFire119LiveLayer.ts
  "agriCropSuitability/agri-crop-suitability-fill": "graded", // src/map/agricultureLayerFactory.ts
  "agriLeisureFarmZones/agri-leisure-farm-zones-fill": "coverage", // src/map/agricultureLayerFactory.ts
  "agriRuralRegen/agri-rural-regen-fill": "coverage", // src/map/agricultureLayerFactory.ts
  "agriSoil/agri-soil-fill": "coverage", // src/map/agricultureLayerFactory.ts
  "agriSoilFertility/agri-soil-fertility-fill": "graded", // src/map/agricultureLayerFactory.ts
  "agriSoilFertility/agri-soil-fertility-z7-fill": "graded", // z7 小檔 · src/map/agricultureLayerFactory.ts
  "agriculture/agri-ftw-fields-fill": "keep", // src/map/agricultureLayerFactory.ts
  "allenCoralAtlas/allen-coral-atlas-benthic-fill": "coverage", // src/hooks/useAllenCoralAtlasLayer.ts
  "allenCoralAtlas/allen-coral-atlas-geomorphic-fill": "coverage", // src/hooks/useAllenCoralAtlasLayer.ts
  "animalShelterPressure/animal-shelter-pressure-fill": "coverage", // src/hooks/useAnimalShelterPressureLayer.ts
  "aspectVector/aspect-vector-fill": "coverage", // src/hooks/useAspectVectorLayer.ts
  "aviationControl/aviation-control-fill": "coverage", // src/hooks/useAviationAirspaceLayer.ts
  "aviationRestricted/aviation-restricted-fill": "coverage", // src/hooks/useAviationAirspaceLayer.ts
  "bridgeResilienceTwinCity/bridge-resilience-village-fill": "coverage", // src/hooks/useBridgeResilienceLayers.ts
  "coralReefDistribution/coral-reef-distribution-fill": "coverage", // src/hooks/useCoralReefDistributionLayer.ts
  "droneNoFlyZone/drone-nfz-fill": "coverage", // src/hooks/useDroneRestrictedZonesLayer.ts
  "droneRestrictedZone/drone-restricted-fill": "coverage", // src/hooks/useDroneRestrictedZonesLayer.ts
  "earthquakeReplay/eq-replay-grid-fill": "keep", // src/map/earthquakeReplayLayerFactory.ts
  "earthquakeReplay/eq-replay-town-fill": "keep", // src/map/earthquakeReplayLayerFactory.ts
  "fireIsochrone/fire-isochrone-coverage-fill": "graded", // src/map/fireIsochroneLayerFactory.ts
  "floodAlerts/floodAlerts-fill": "keep", // src/hooks/useDisasterAlertLayer.ts
  "floodSensorIsochrone/flood-sensor-isochrone-fill": "coverage", // src/hooks/useFloodSensorIsochroneLayer.ts
  "funeralOperatorDensity/funeral-density-fill": "graded", // src/hooks/useFuneralDensityLayer.ts
  "gfwFishingEffort/gfw-fishing-effort-fill": "coverage", // src/hooks/useGfwFishingEffortLayer.ts
  "gfwHourlyGrid/gfw-hourly-grid-fill": "keep", // src/hooks/useGfwHourlyGridLayer.ts
  "gfwHourlyGrid/gfw-hourly-grid-next-fill": "keep", // src/hooks/useGfwHourlyGridLayer.ts
  "gfwHourlyGrid/gfw-hourly-grid-pmtiles-fill": "keep", // src/hooks/useGfwHourlyGridLayer.ts
  "gfwHourlyGrid/gfw-hourly-grid-pmtiles-next-fill": "keep", // src/hooks/useGfwHourlyGridLayer.ts
  "gfwHourlyGrid/gfw-hourly-grid-pmtiles-preload-fill": "keep", // src/hooks/useGfwHourlyGridLayer.ts
  "h3Population/h3-population-fill": "graded", // src/map/h3LayerFactory.ts
  "indicators/h3-indicators-fill": "graded", // src/map/demographicsLayerFactory.ts
  "jpAdminBoundaries/jp-admin-municipality-fill": "background", // src/countries/jp/useJpAdminLayers.ts
  "jpAdminPrefecture/jp-admin-prefecture-fill": "background", // src/countries/jp/useJpAdminLayers.ts
  "jpAirports/jp-airports-fill": "coverage", // src/countries/jp/useJpAirportsLayer.ts
  "jpCareCombined/jp-medical-care-aggregate-fill": "graded", // src/countries/jp/useJpMedicalLayers.ts
  "jpCareDayServices/jp-medical-care-aggregate-fill": "graded", // src/countries/jp/useJpMedicalLayers.ts
  "jpCareEquipment/jp-medical-care-aggregate-fill": "graded", // src/countries/jp/useJpMedicalLayers.ts
  "jpCareHomeVisit/jp-medical-care-aggregate-fill": "graded", // src/countries/jp/useJpMedicalLayers.ts
  "jpCarePlanning/jp-medical-care-aggregate-fill": "graded", // src/countries/jp/useJpMedicalLayers.ts
  "jpCareResidential/jp-medical-care-aggregate-fill": "graded", // src/countries/jp/useJpMedicalLayers.ts
  "jpNationalForests/jp-national-forests-fill": "coverage", // src/countries/jp/useJpNationalForestsLayer.ts
  "krPorts/kr-ports-fill": "coverage", // 港灣區面 · src/countries/kr/useKrTransportLayers.ts
  "krNationalParks/kr-national-parks-fill": "coverage", // 國立公園面 · src/countries/kr/useKrDataLayers.ts
  "krCatchments/kr-catchments-fill": "coverage", // 集水區面 · src/countries/kr/useKrDataLayers.ts
  "krMarineProtectedAreas/kr-marine-protected-areas-fill": "coverage", // 海洋保護區面 · src/countries/kr/useKrDataLayers.ts
  "krOilGas/kr-oil-gas-fill": "coverage", // 油氣設施面（依類型色）· src/countries/kr/useKrEnergyLayers.ts
  "caPopulationCentres/ca-population-centres-fill": "coverage", // 人口中心面（依規模色）· src/countries/ca/useCaEnergyLayers.ts
  "caPostalFsa/ca-fsa-fill": "coverage", // FSA 面（都市／農村）· src/countries/ca/useCaAreaLayers.ts
  "caIndigenousLands/ca-indigenous-lands-fill": "coverage", // 原住民土地面（4 類）· src/countries/ca/useCaAreaLayers.ts
  "caDeprivation/ca-cimd-fill": "graded", // CIMD 五分位（BuPu 5 級）· src/countries/ca/useCaAreaLayers.ts
  "caDeprivation/ca-cimd-na-fill": "coverage", // 無指數＝缺值斜線（F-3）· src/countries/ca/useCaAreaLayers.ts
  "caRents/ca-rents-fill": "graded", // 平均月租 5 級（YlOrBr）· src/countries/ca/useCaAreaLayers.ts
  "caRents/ca-rents-na-fill": "coverage", // 不公布＝缺值斜線（F-3）· src/countries/ca/useCaAreaLayers.ts
  "caPopulationGrid/ca-population-grid-r5-fill": "graded", // GHSL 人口密度 7 級（YlOrBr，H3 r5）· src/countries/ca/useCaEnvLayers.ts
  "caPopulationGrid/ca-population-grid-r6-fill": "graded", // GHSL 人口密度 7 級（YlOrBr，H3 r6）· src/countries/ca/useCaEnvLayers.ts
  "caPopulationGrid/ca-population-grid-r7-fill": "graded", // GHSL 人口密度 7 級（YlOrBr，H3 r7）· src/countries/ca/useCaEnvLayers.ts
  "gbBuiltUpAreas/gb-built-up-areas-fill": "coverage", // src/countries/gb/useGbOpenSpaceLayers.ts
  "gbGreenspace/gb-greenspace-park-fill": "coverage", // src/countries/gb/useGbOpenSpaceLayers.ts
  "gbSportsFacilities/gb-greenspace-sports-fill": "coverage", // src/countries/gb/useGbOpenSpaceLayers.ts
  "gbGolfCourses/gb-greenspace-golf-fill": "coverage", // src/countries/gb/useGbOpenSpaceLayers.ts
  "gbCemeteries/gb-greenspace-burial-fill": "coverage", // src/countries/gb/useGbOpenSpaceLayers.ts
  "gbCoastalErosionRisk/gb-coastal-erosion-fill": "coverage", // src/countries/gb/useGbWaterLayers.ts
  "gbPlanningConstraints/gb-planning-constraints-fill": "keep", // 透明度：綠帶淡化（資料編碼）· src/countries/gb/useGbEnvPlanningLayers.ts
  "gbSoilParentMaterial/gb-soil-parent-material-fill": "graded", // 土層深度 5 級（bilbao 序列色）· src/countries/gb/useGbBusinessAgriLayers.ts
  "gbSoilParentMaterial/gb-soil-parent-material-na": "coverage", // 未分類＝缺值斜線（F-3）· src/countries/gb/useGbBusinessAgriLayers.ts
  "gbNoise/gb-noise-fill": "graded", // Lden 五帶（台灣 NoiseCapture dB 色階）· src/countries/gb/useGbEnvPlanningLayers.ts
  "gbGroundStability/gb-geosure-fill": "graded", // GeoSure 易發性三級（比照土壤液化潛勢）· src/countries/gb/useGbHazardLayers.ts
  "gbRadon/gb-radon-fill": "grid", // 氡氣 1 km 方格 6 級（網格色盤）· src/countries/gb/useGbHazardLayers.ts
  "gbProtectedAreas/gb-protected-areas-fill": "keep", // 透明度：景觀類淡化（資料編碼）· src/countries/gb/useGbNatureLayers.ts
  "gbMarineProtectedAreas/gb-marine-protected-areas-fill": "coverage", // src/countries/gb/useGbNatureLayers.ts
  "gbWoodland/gb-woodland-fill": "graded", // 林型分類面（類別色，非覆蓋範圍）· src/countries/gb/useGbNatureLayers.ts
  "gbOpenAccessLand/gb-open-access-land-fill": "coverage", // src/countries/gb/useGbNatureLayers.ts
  "gbOpenAccessLand/gb-open-access-land-z5-fill": "coverage", // z5–6 小檔 · src/countries/gb/useGbNatureLayers.ts
  "gbTreeProtection/gb-ancient-woodland-fill": "coverage", // src/countries/gb/useGbNatureLayers.ts
  "gbOilGasFields/gb-oil-gas-fields-fill": "keep", // 透明度：生產中深、其他淡化（資料編碼）· src/countries/gb/useGbEnergyLayers.ts
  "gbTreeProtection/gb-tpo-fill": "coverage", // src/countries/gb/useGbNatureLayers.ts
  "gbLondonChargingZones/gb-london-charging-zones-fill": "coverage", // src/countries/gb/useGbTransportLayers.ts
  "jpInlandFloodAreas/jp-inland-flood-areas-fill": "graded", // src/countries/jp/useJpInlandFloodAreasLayer.ts
  "jpLandslideWarningAreas/jp-landslide-warning-areas-fill": "coverage", // src/countries/jp/useJpLandslideWarningAreasLayer.ts
  "jpMarineEbsaCoastal/jp-tourism-jp-marine-ebsa-coastal-fill": "coverage", // src/countries/jp/useJpTourismLayers.ts
  "jpMedicalAreasPrimary/jp-medical-areas-1-fill": "background", // src/countries/jp/useJpMedicalLayers.ts
  "jpMedicalAreasSecondary/jp-medical-areas-2-fill": "background", // src/countries/jp/useJpMedicalLayers.ts
  "jpMedicalAreasTertiary/jp-medical-areas-3-fill": "background", // src/countries/jp/useJpMedicalLayers.ts
  "jpMedicalClinics/jp-medical-facilities-aggregate-fill": "graded", // src/countries/jp/useJpMedicalLayers.ts
  "jpMedicalDental/jp-medical-facilities-aggregate-fill": "graded", // src/countries/jp/useJpMedicalLayers.ts
  "jpMedicalHospitals/jp-medical-facilities-aggregate-fill": "graded", // src/countries/jp/useJpMedicalLayers.ts
  "jpMedicalMaternity/jp-medical-facilities-aggregate-fill": "graded", // src/countries/jp/useJpMedicalLayers.ts
  "jpMedicalPharmacies/jp-medical-facilities-aggregate-fill": "graded", // src/countries/jp/useJpMedicalLayers.ts
  "jpNaturalParksNational/jp-tourism-jp-natural-parks-national-fill": "coverage", // src/countries/jp/useJpTourismLayers.ts
  "jpNaturalParksPrefectural/jp-tourism-jp-natural-parks-prefectural-fill": "coverage", // src/countries/jp/useJpTourismLayers.ts
  "jpNaturalParksQuasiNational/jp-tourism-jp-natural-parks-quasi-national-fill": "coverage", // src/countries/jp/useJpTourismLayers.ts
  "jpNatureConservationArea/jp-tourism-jp-nature-conservation-area-fill": "coverage", // src/countries/jp/useJpTourismLayers.ts
  "jpNatureConservationSpecialDistrict/jp-tourism-jp-nature-conservation-special-district-fill": "coverage", // src/countries/jp/useJpTourismLayers.ts
  "jpPopulationMesh1km/jp-population-mesh-fill": "coverage", // src/countries/jp/useJpPopulationMeshLayer.ts
  "jpPrimitiveNatureEnvironmentArea/jp-tourism-jp-primitive-nature-environment-area-fill": "coverage", // src/countries/jp/useJpTourismLayers.ts
  "jpZoningUseDistricts/jp-zoning-use-districts-fill": "coverage", // src/countries/jp/useJpZoningUseDistrictsLayer.ts
  "jpWaterLakes/jp-water-jpWaterLakes": "coverage", // src/countries/jp/useJpWaterLayers.ts
  "jpWaterSupplyAreas/jp-water-jpWaterSupplyAreas": "background", // src/countries/jp/useJpWaterLayers.ts
  "jpWildlifeProtectionNational/jp-tourism-jp-wildlife-protection-national-fill": "coverage", // src/countries/jp/useJpTourismLayers.ts
  "jpWildlifeSpecialProtectionDesignatedArea/jp-tourism-jp-wildlife-special-protection-designated-area-fill": "coverage", // src/countries/jp/useJpTourismLayers.ts
  "jpWildlifeSpecialProtectionDistrict/jp-tourism-jp-wildlife-special-protection-district-fill": "coverage", // src/countries/jp/useJpTourismLayers.ts
  "jpWorldNaturalHeritageHistorical/jp-tourism-jp-world-natural-heritage-historical-fill": "coverage", // src/countries/jp/useJpTourismLayers.ts
  "lifelineAlerts/lifelineAlerts-fill": "keep", // src/hooks/useDisasterAlertLayer.ts
  "medDesert/medical-isochrone-fill": "graded", // src/map/medicalIsochroneLayerFactory.ts
  "medIsochrone/medical-isochrone-fill": "graded", // src/map/medicalIsochroneLayerFactory.ts
  "plaActivity/pla-activity-fill": "keep", // src/hooks/usePlaActivityLayer.ts
  "popCount/h3-pop-count-fill": "graded", // src/map/demographicsLayerFactory.ts
  "propertyValueAdmin/property-value-admin-county-fill": "graded", // src/hooks/usePropertyValueAdminLayer.ts
  "propertyValueAdmin/property-value-admin-township-fill": "graded", // src/hooks/usePropertyValueAdminLayer.ts
  "roadEvents/roadEvents-fill": "graded", // src/hooks/useRoadEventsLayer.ts
  "safetyAlerts/safetyAlerts-fill": "keep", // src/hooks/useDisasterAlertLayer.ts
  "satellitesYaogan/sat-footprint-inner": "coverage", // src/hooks/useSatellitesLayer.ts
  "slopeVector/slope-vector-fill": "coverage", // src/hooks/useSlopeVectorLayer.ts
  "socioeconomic/h3-socio-fill": "graded", // src/map/demographicsLayerFactory.ts
  "soilLiquefactionPotential/soil-liquefaction-potential-fill": "coverage", // src/hooks/useSoilLiquefactionLayers.ts
  "soilLiquefactionPotential/soil-liquefaction-potential-not-investigated": "coverage", // src/hooks/useSoilLiquefactionLayers.ts
  "spatialEconomy/h3-spatial-fill": "graded", // src/map/demographicsLayerFactory.ts
  "temperatureGrid/temperature-grid-fill": "keep", // src/map/temperatureGridLayerFactory.ts
  "transitAlerts/transitAlerts-fill": "keep", // src/hooks/useDisasterAlertLayer.ts
  "weakSoilClay0To5/soil-liquefaction-weakSoilClay0To5-fill": "coverage", // src/hooks/useSoilLiquefactionLayers.ts
  "weakSoilClay0To5/soil-liquefaction-weakSoilClay0To5-missing": "coverage", // src/hooks/useSoilLiquefactionLayers.ts
  "weakSoilClay10To20/soil-liquefaction-weakSoilClay10To20-fill": "coverage", // src/hooks/useSoilLiquefactionLayers.ts
  "weakSoilClay10To20/soil-liquefaction-weakSoilClay10To20-missing": "coverage", // src/hooks/useSoilLiquefactionLayers.ts
  "weakSoilClay5To10/soil-liquefaction-weakSoilClay5To10-fill": "coverage", // src/hooks/useSoilLiquefactionLayers.ts
  "weakSoilClay5To10/soil-liquefaction-weakSoilClay5To10-missing": "coverage", // src/hooks/useSoilLiquefactionLayers.ts
  "weakSoilSand0To5/soil-liquefaction-weakSoilSand0To5-fill": "coverage", // src/hooks/useSoilLiquefactionLayers.ts
  "weakSoilSand0To5/soil-liquefaction-weakSoilSand0To5-missing": "coverage", // src/hooks/useSoilLiquefactionLayers.ts
  "weakSoilSand10To20/soil-liquefaction-weakSoilSand10To20-fill": "coverage", // src/hooks/useSoilLiquefactionLayers.ts
  "weakSoilSand10To20/soil-liquefaction-weakSoilSand10To20-missing": "coverage", // src/hooks/useSoilLiquefactionLayers.ts
  "weakSoilSand5To10/soil-liquefaction-weakSoilSand5To10-fill": "coverage", // src/hooks/useSoilLiquefactionLayers.ts
  "weakSoilSand5To10/soil-liquefaction-weakSoilSand5To10-missing": "coverage", // src/hooks/useSoilLiquefactionLayers.ts
  "weatherAlerts/weatherAlerts-fill": "keep", // src/hooks/useDisasterAlertLayer.ts
  "youbikeFullness/h3-youbike-fill": "graded", // src/map/youbikeLayerFactory.ts
  "phPopulation/ph-population-region-fill": "graded", // 人口密度 6 級＋未涵蓋灰 · src/countries/ph/usePhLayers.ts
  "phPopulation/ph-population-province-fill": "graded", // 同上 · src/countries/ph/usePhLayers.ts
  "phPopulation/ph-population-municipality-fill": "graded", // 同上 · src/countries/ph/usePhLayers.ts
  "phPopulation/ph-population-barangay-fill": "graded", // 同上 · src/countries/ph/usePhLayers.ts
  "thPopulation/th-population-province-fill": "graded", // 人口密度 6 級 · src/countries/th/useThLayers.ts
  "thPopulation/th-population-amphoe-fill": "graded", // 同上 · src/countries/th/useThLayers.ts
  "vnPopulation/vn-population-province-fill": "graded", // 人口密度 5 級 · src/countries/vn/useVnLayers.ts
  "vnAngiangDemo/vn-angiang-clusters-fill": "coverage", // 安江工業群依狀態分色 · src/countries/ph/usePhLayers.ts（越南規格）
  "cnPopulation/cn-population-province-fill": "graded", // 人口密度 6 級＋未涵蓋灰 · src/countries/cn/useCnLayers.ts
  "cnPopulation/cn-population-prefecture-fill": "graded", // 同上（GHS 模型值）· src/countries/cn/useCnLayers.ts
  "cnEez/cn-eez-fill": "coverage", // src/countries/cn/useCnLayers.ts
  "cnEthnicAutonomy/cn-ethnic-autonomy-fill": "coverage", // 依層級分色 · src/countries/cn/useCnLayers.ts
  "cnDams/cn-reservoirs-fill": "coverage", // src/countries/cn/useCnLayers.ts
  "cnNatureReserves/cn-nature-reserves-fill": "coverage", // 依分區分色 · src/countries/cn/useCnLayers.ts
  "cnWdpa/cn-wdpa-fill": "coverage", // 依類別分色 · src/countries/cn/useCnLayers.ts
};
/**
 * 暗底面透明度的個別例外（F-1 暗底，2026-11-10）：值＝暗底預設透明度，取代 FILL_OPACITY_DARK 的階。
 * Day 9 城鄉的最高階是亮黃，0.7 疊暗陸會變橄欖色；0.85 才讀得出「最亮＝最多」。Day 17 LED 化最高級近白，同理。
 */
export const FILL_DARK_OPACITY_OVERRIDE: Readonly<Record<string, number>> = {
  mapchallengeDay09UrbanRural: 0.85,
  // Day 17 LED 化最高級近白（冷白＝LED 多），0.7 疊暗陸會變灰；同 Day 9 理由用 0.85
  mapchallengeDay17LedShare: 0.85,
};

