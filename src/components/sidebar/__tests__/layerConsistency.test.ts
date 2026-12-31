/**
 * Layer Manifest 完整性閘（AR-22 Phase 4 — 護欄永久化）
 * ══════════════════════════════════════════════════════════════════
 *
 * ⚠️ 本檔 Phase 4 前是「文字掃描 ratchet」：讀 `useLayerParamsRuntime.ts` 原始碼找
 * `case "key"` 字面、比對三份 BASELINE_* 手寫豁免集。那個形狀有三個問題 ——
 * (1) 掃描原始碼 = heuristic，`paramsCaseKeys()` 連註解都會掃到（P3-3 實際踩過，
 *     檔頭寫個字面就憑空生出幽靈 key）；
 * (2) 豁免集與 manifest 各記一份，兩邊都對得上現況卻可能互相分岔；
 * (3) 它守的是「接線接了沒」，但 348 層搬完 manifest 之後，**接線本身已由 manifest
 *     派生** —— 真正的失敗模式改成了「新層根本沒進 manifest」。
 *
 * 本檔改守 manifest 的**完整性**，三件事：
 *
 *   1. **key 空間完整**：`keyof LayerVisibility` 每一個 key 都必須有 manifest entry。
 *      這條同時封掉 `HANDWRITTEN_LAYER_COLORS` / `HANDWRITTEN_UPSTREAM` 那兩個
 *      `Omit<…, ManifestKey>` 逃生口 —— 它們現在是空物件，但型別**允許**新 key
 *      只登記在那裡而繞過 manifest，tsc 不會紅（layerCatalog 註解自己承認這是
 *      「唯一沒有機械護欄的漏法」）。
 *   2. **必要欄有真值**：tsc 擋得住「欄位不存在」（required field → TS2741），
 *      擋不住「填了空字串／空陣列／空殼血緣」。本檔逐欄體檢並**點名缺什麼**。
 *   3. **豁免必須顯式登記**：`section` / `legend` / `popup` / `params` 四個欄位可以
 *      寫 `null`，那是「有意識地沒有」。但 `null` 本身不會痛 —— 新層照抄一個 `null`
 *      就悄悄豁免掉 UX 四鐵則。四份 ledger 把現況凍結成集合，**雙向**斷言：
 *      新層宣告 null 卻沒進 ledger → 紅；接好線了卻還留在 ledger → 紅（ratchet 只進不退）。
 *
 * ── 與 `data/__tests__/layerManifest.test.ts` 的分工（不重複）──────
 *   layerManifest.test.ts  = 「manifest **宣告** vs **現況**」逐欄對帳
 *                            （section ⇔ THEMES、source ⇔ OVERLAY_REGISTRY、
 *                             legend ⇔ LEGEND_REGISTRY、popup ⇔ GIS_LAYERS、
 *                             params ⇔ 實際控件）。宣告錯 = 紅。
 *   本檔                    = 「manifest 本身完不完整、豁免是不是有意識的決定」。
 *                            不碰任何下游登記簿的值。
 *
 *   兩者合起來才擋得住「新層漏接線」：對帳擋「宣告與現況不符」，
 *   完整性擋「根本沒宣告」與「用 null 靜默豁免」。
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import {
  STATISTICS_TAB_CHOROPLETH_LAYER_KEYS,
  GLOBAL_ENVIRONMENT_THEME_TITLE,
  GLOBAL_SITUATION_THEME_TITLE,
  JAPAN_TAB_THEME_TITLES,
  LAYER_COLORS,
  LAYER_MACRO_GROUPS,
  THEMES,
  THEME_NAME_KEYS,
  THEME_SCOPE,
  WORLD_TAB_THEME_TITLES,
  themeKey,
  themeMacroGroup,
  themeName,
} from "../layerCatalog";
import { JAPAN_MACRO_GROUPS, JAPAN_THEMES, LAYER_PANELS, PANEL_COUNTRIES, countryLayerKeys, resolveLayerPanel } from "../layerPanels";
import { hasLayerDetails } from "../../LayerSidebar";
import { ParamControlList } from "../LayerParamControls";
import type { ParamControl } from "../../../state/layerParamsControls";
import { STATISTICS_KEYS } from "../../../data/regionalStatisticsRecipes";
import { LAYER_MANIFEST, MANIFEST_KEYS, type LayerManifestEntry } from "../../../data/layerManifest";
import { buildDefaultVisibility } from "../../../state/layerVisibilityStore";
import { loadAllPacks } from "../../../countries/packs";

// 全部圖層（含延後載入的國家包，B1 P5a）一起驗
await loadAllPacks();

const entries = MANIFEST_KEYS.map(
  (k) => [k as string, LAYER_MANIFEST[k] as LayerManifestEntry] as const,
);
const manifestKeys = new Set<string>(MANIFEST_KEYS);

/**
 * `LAYER_COLORS` 的型別是 `Record<keyof LayerVisibility, string>` —— tsc 保證它
 * **涵蓋** `LayerVisibility` 的每一個 key，所以它的 runtime key 集合就是
 * 「type-only 的 `keyof LayerVisibility`」唯一可迭代的代理。
 */
const allLayerKeys = Object.keys(LAYER_COLORS);

// ══════════════════════════════════════════════════════════════════
//  豁免 ledger（四份）—— 每一筆都必須是有意識的決定，且寫得出理由
// ══════════════════════════════════════════════════════════════════

/**
 * `section: null`（orphan）—— `LayerVisibility` / `LAYER_COLORS` / `LAYER_ICONS` /
 * `UPSTREAM_REGISTRY` 有這個 key，但 **THEMES 沒有**：沒有 sidebar toggle。
 *
 * ⚠️ orphan **不等於死碼**（批 8 已查證）：多數是「從 sidebar 下架但 key 保留供
 * internal use / API gate / 子 UI 控制」。真的要刪層是另一件事，走刪除流程。
 */
const ORPHAN_LEDGER = new Set([
  // Energy MVP：KPI 性質，已整合到 monitor 面板（LayerVisibility key 保留）
  "powerStatusHud", "powerRegionDemand",
  // Phase 8 SSOT 整理後從 sidebar 移除（key 保留供 internal use）：
  // - powerPlants legacy → 已被 facPrimary 等 6 layer 取代
  // - osmSolarFarms / osmPowerPlantsStatic → 跟 SSOT facilities 重疊
  // - islandPowerGrid → SSOT facPrimary 內 is_island 已涵蓋
  "powerPlants", "osmSolarFarms", "osmPowerPlantsStatic", "islandPowerGrid",
  // SSOT facOffshore (8 polygon) 被換成 OSM offshoreWindZones (36 polygon) 後從 sidebar 移除
  "facOffshore",
]);

/**
 * `params: null`（鐵則 1 豁免 —— 沒有透明度/參數控件）。
 *
 * ⚠️ Phase 4 前這件事**分兩處記**：7 個在本檔的 `BASELINE_NO_PARAMS`、
 * 另外 5 個靠 `useLayerParamsRuntime.ts` 裡 `case "x": return [];` 的**字面**被
 * `paramsCaseKeys()` 正則掃出來（`emptyByDesign`）。同一件事兩種表達、其中一種
 * 還是掃原始碼文字 —— P4 收斂成 manifest 的 `params: null` 單一表達，
 * 那 5 個空 case 分支隨之刪除（`default: return []` 逐字等價）。
 */
const NO_PARAMS_LEDGER = new Set([
  // ── 原 emptyByDesign（hook 裡寫死 return []，P4 已刪分支）──
  // 純靜態展示層，沒有可調的視覺維度：
  "windPlan",          // 離岸風場規劃區：單一潛力區面，無分類無密度
  "submarineCables",   // 海底電纜：固定線位
  "activeFaults",      // 活動斷層：地調所固定線位
  "aqiStations",       // 測站點位本身（數值圖層是 aqiImagery / aqiMicroSensors）
  // ── 原 BASELINE_NO_PARAMS ──
  // wasteScheduleNote：Three.js ShaderMaterial 音符特效，opacity 要動 shader uniform，
  // 屬裝飾性圖層 → 有意識地不做（2026-06-10 決定）
  "wasteScheduleNote",
  "jmaKosa",           // 黃砂予測：不畫在地圖上，時刻選單在 JmaKosaPanel 面板內
  "wasteCleaningSquads",         // 單色綠 POI，無 size/opacity slider（透過 isDark 自動配色）
  // powerStatusHud / powerRegionDemand：搬 monitor 面板，不在 sidebar（見 ORPHAN_LEDGER）
  "powerStatusHud", "powerRegionDemand",
]);

/**
 * `legend: null`（鐵則 2 豁免 —— 不需要圖例）。
 *
 * 判準（development-rules §4a 規則 2）：**只要同層內用顏色區分出 ≥ 2 種類別/級別
 * 就必須有圖例**。單色 POI / 純線層 / 上游已把色階燒進 PNG 的 raster
 * → 鐵則 2 不適用。下面每一群的理由是逐批搬移時查證過的（見
 * docs/features/layer-manifest/changelog.md 各批），不是目測。
 */
const NO_LEGEND_LEDGER = new Set([
  // 交通：車站/場站/線形皆單色（鐵道車種分色在 rail，已接 RailLegend；stationsMetro 已依線著色並補圖例）
  "stationsTHSR", "stationsTRA",
  "lighthouses", "airports", "highways", "provincialRoads",
  "etcGantry", "serviceArea", "serviceAreaPolygon", "taxiStand", "windPlan",
  // busStationsCity／busStationsIntercity：R5 拉遠改熱區，補單色＋熱區色階圖例（已移出）
  "bikeStations", "cyclingRoutes",
  "weatherStations",
  // h3Population：同屬預烤 properties.color 的連續色階（h3LayerFactory 的 DAY/NIGHT
  // 兩套色階），但「現在顯示哪一套」存在 params、沒進 overlayParams，圖例拿不到
  // → 硬畫會有一半機率跟地圖對不上。待把 metric 併進 overlayParams 再補。
  "h3Population",
  // 公共設施：郵局 / i郵箱 / 活動中心 皆單色 POI（govServiceOffices 3 類分色 → 已接 legend）
  "postOffices", "iPostBoxes", "communityCenters",
  // 公共設施 Batch 2：圖書館 / 社福 / 市場 皆單色 POI（publicToilets 4 級分色 → 已接 legend）
  "publicLibraries", "welfareCenters", "retailMarkets",
  "activeFaults", "youbikeFullness",
  // cwaCloudImagery / cwaRadarImagery：CWA 上游直接給已上色的雲圖／雷達 PNG，
  // 前端只是 raster image source，沒有自己的色階可派生 → 鐵則 2 不適用。
  "cwaCloudImagery", "cwaRadarImagery",
  "busLive", "busIntercityLive", "waterBasins", "waterRivers", "waterLevees",
  // 水庫（單色青面）／滯洪池（單色 #0284c7 點）：paint 無 match/step 分類。
  // 同組的 waterProtectionZones / waterFacilities / waterMonitorStations / waterFloodExtreme
  // 皆為屬性驅動多色，已接 LEGEND_REGISTRY。
  // R6 段 2：waterReservoirs 已有即時水情圖例（ReservoirStatusLegend），移出 ledger
  "waterDetentionBasins",
  // groundwaterWells（靜態井位 backdrop，單色灰點）→ 鐵則 2 不適用。
  // precipRaster（IoW 上游已把色階燒進 PNG）：圖例只放資料狀態（FB-067），已移出 ledger。
  "groundwaterWells",
  "agriculture", "agriSoil", "agriLeisureFarmZones",
  "agriRuralRegen", "farmRoads", "wasteSchedule", // wasteTruck：R6 段 3 補圖例，移出 ledger
  "wasteScheduleNote", "wasteCleaningSquads",
  // R6 段 2：焚化爐／掩埋場／濱海掩埋／轉運站／醫療已有類別圖例（WasteFacilityLegend），移出 ledger
  "wfMonitoring",
  "wfRecycling", "wfScrapYard", "wfOther", "wdClothes", "wdMixed",
  "wdRecyclingContainer", "wdBattery",
  // Bloom 實驗層：單色光暈疊在既有 layer 上（發電廠/變電所/電線/航空管制），無分類
  "powerPlantGlow", "substationEhvGlow", "powerLinesGlow", "aviationRestrictedGlow",
  // Energy MVP：充電站單色 POI（osmSubstations 已升級電網層級分色 → 已接 SubstationLegend）
  "evChargingStations",
  // Base map：行政邊界 3 層皆單色灰 + 等高線 2 層皆單色棕；osmExpressway 單色橘線
  // （osmRoadDrive 才有 highway 分級 6 色 → 已接 OsmRoadDriveLegend）；hillshade 單色灰 raster
  "countyBoundary", "townshipBoundary", "villageBoundary",
  "contour25k", "contourDtm20", "osmExpressway", "hillshade",
  // 🧳 觀光 Tourism：單色 POI / 單色面層（分類 < 2）。有分類/雙模式圖例的 4 層
  // （tourAttractions / tourHotels / tourHeritage / tourEvents）已接 LEGEND_REGISTRY。
  "tourHotSprings", "tourHotSpringZones", "tourScenicAreas",
  "tourFactories", "tourAmusementParks", "tourCamping", "tourRestaurants",
  // 日本 Japan Batch 2：行政區 2 層（單色灰階面）＋ 機場 1 層（單色面），
  // 皆無分類分色，本輪不做（見任務書「4 層都是單一顏色」；jpStations 已接種類／運量
  // 雙模式圖例，見 LEGEND_REGISTRY）。
  "jpAdminPrefecture", "jpAdminBoundaries", "jpAirports",
  // 日本旅宿 JTA / 地方許可仍採單一色；canonical / OSM 已依旅宿類型分色。
  // 自然保護／世界遺產每個 toggle 採單一色；Ramsar filter 只切 geometry precision。
  "jpAccommodationJta", "jpAccommodationLocal",
  "jpNaturalParksNational", "jpNaturalParksQuasiNational", "jpNaturalParksPrefectural",
  "jpNatureConservationArea", "jpPrimitiveNatureEnvironmentArea", "jpNatureConservationSpecialDistrict",
  "jpWildlifeProtectionNational", "jpWildlifeSpecialProtectionDistrict", "jpWildlifeSpecialProtectionDesignatedArea",
  "jpWorldHeritageCultural", "jpWorldHeritageNatural", "jpWorldNaturalHeritageHistorical",
  "jpRamsarSites", "jpMarineEbsaCoastal",
]);

/**
 * `popup: null`（鐵則 3 豁免 —— 沒有 click popup）。
 *
 * ⚠️ **本 ledger 是 Phase 4 就地凍結的現況**（57 筆；2026-09-29 土壤液化 8 層改接 popup，已自 ledger 移除）。Phase 2 逐批搬移時，每一筆
 * `popup` 宣告都與 `GIS_LAYERS` / `HEADER_LABELS` 機械對帳過（見 layerManifest.test.ts
 * 那條雙向斷言），所以「宣告 null 的層確實沒有接線」是查證過的；
 * **但「它是否*應該*有 popup」是 UX 判斷，沒有逐筆重新考證。**
 *
 * 那不影響本 ledger 的作用：它是 ratchet。新層若也想宣告 `popup: null`，
 * 必須在這裡加一行**並寫下理由** —— 而不是靜默跟著現況走。
 * 既有的 57 筆若哪天補了 popup，也必須從這裡移除（雙向斷言會叫）。
 *
 * 已查證的兩大類（其餘按主題分群，理由待補時逐筆補在該行）：
 *   - **Three.js scene 自帶 picking**：`useMapInteraction` 的 `pickFlight` /
 *     `pickTrain` / `pickBus` 路徑直接 `setFeatureInfo`，不經 GIS_LAYERS 命中，
 *     所以 manifest 的 `popup`（= GIS_LAYERS 的 layerType）本來就是 null。
 *     ⚠️ 這類**有 tooltip**，不是「點了沒反應」。
 *   - **raster / 純線 / 純面背景層**：沒有承載屬性的 feature 可點。
 */
const NO_POPUP_LEDGER = new Set([
  // 交通 Move —— rail / flights / bus 三族走 Three.js scene picking（非 GIS_LAYERS）
  "rail", "flights", "busLive", "busIntercityLive", "touristShuttleLive",
  // 房地產 6 層同族，皆走浮動 tooltip 而非 FeatureInfoPanel：
  //   Grid ×3 —— useMapInteraction 綁 `re-grid-*-fill` 的 mousemove hover tooltip
  //              （「行動裝置沒有 hover、要不要補 click」是 EDGE，待 owner 拍板）
  //   Point ×3 —— W2 補回 click picking（RealEstatePointsScene.pickPoint，
  //              WebGL CustomLayer 進不了 queryRenderedFeatures 故無法走 GIS_LAYERS）
  "realEstateRentalGrid", "realEstateRentalPoint",
  "realEstateSaleGrid", "realEstateSalePoint",
  "realEstatePresaleGrid", "realEstatePresalePoint",
  "dustForecast",                                    // 全球氣候：raster 沙塵預報
  "hillshade",                                       // 底圖：raster 山影
  // 環境氣候 raster：雲圖 / 雷達 / AQI 影像皆為上游已上色成品，無數值通道
  //（熱島 urbanHeat / 樹冠 canopyHeight 是值編碼 raster，W2 已接點擊讀值探針 → 不在本表）
  "cwaCloudImagery", "cwaRadarImagery", "aqiImagery",
  // JMA 發布幀影像：PNG 只有等級值、無 feature 可 query（點擊讀值探針待 owner 拍板）
  "jmaSnowDepth", "jmaRadar", "jmaRasrf", "jmaRiskLand", "jmaRiskInund", "jmaUvIndex", "jmaSst", "jmaSeaIce", "jmaHimawari",
  "jmaAnaSnowFirst", "jmaAnaSnowDays", "jmaAnaRainDays", "jmaAnaRiskLandHours", "jmaAnaRiskInundHours",
  // 上游直連（P5）：GIBS 雪覆蓋是上游已上色 raster（無數值通道）；洪水キキクル 線只帶 level，圖例已標示，
  // 實測當下全國無警戒、屬性待雨天抽驗再決定 popup；黃砂是圖片面板，沒有地圖 feature。
  "gibsSnowCover", "jmaRiskFlood", "jmaKosa",
  // GIBS 衛星夜光：上游已上色的年度合成 raster（無數值通道、無 feature），只能看不能量化
  "gibsNightLights",
  // 衛星植被擾動（實驗）：NASA OPERA DIST 兩個 GIBS raster，上游已上色的調色盤 PNG（無數值通道、無 feature）；
  // 類別看圖例，可點的事件面另有 operaDistEvents（2026-12-09）
  "operaDistAnnual", "operaDistAlert",
  // 溫度波：不是 raster 而是 Three.js mesh（無 raycast）；同一份 RPC 的 2D 雙生層
  // temperature-grid-fill 已可點 → 「3D 模式是否也要能點」是 EDGE，待 owner 拍板
  "temperatureWave",
  // 水資源：雨量 raster（IoW 上游已把色階燒進 PNG，無數值通道）
  // （waterFloodExtreme 已於 G29 10 情境改版補 popup，移出本表）
  "precipRaster", "jpWaterFloodHazard", // official raster has no queryable feature properties/popup
  // 日本第四波：地理院タイル地形 raster（已上色成品 PNG，無 feature 屬性）
  "jpGsiHillshade", "jpGsiRelief",
  // 日本補洞：重ねるハザードマップ津波、高潮圖磚，同 jpWaterFloodHazard（2026-12-14）
  "jpTsunamiHazard", "jpStormSurgeHazard",
  // 古地圖：中研院臺灣百年歷史地圖，外部 XYZ 掃描 raster（無 feature 屬性）
  "historicalMapSinica", "historicalMapPostwar", "historicalImagery", "historicalBoundaries", "historicalLandUse", "historicalThematic",
  // 30 天地圖挑戰 Day 8：1955 中和鄉都市計畫圖（單張 image source 掃描圖，同古地圖無 feature 屬性；2026-11-08）
  "mapchallengeDay08Plan1955",
  // 30 天地圖挑戰 Day 17 入夜變亮：2025 地面亮度 PNG 依太陽高度合成的 canvas raster（無 feature 屬性；保護區與暗路段兩層有 popup；2026-11-17）
  "mapchallengeDay17NightFall",
  // 英國 C003：OS Terrain 50 地形 raster（上游烘好的 PNG，無 feature 屬性）
  "gbTerrainHillshade", "gbTerrainRelief",
  // 加拿大第 2 波：NRCan MRDEM-30 山體陰影 raster（PNG，無 feature 屬性）
  "caHillshade",
  // 愛爾蘭第 1 波：INFOMAR 海床地形 raster（已著色 PNG，無 feature 屬性）
  "ieBathymetry",
  // 菲律賓第 2、6 波：Copernicus DEM 山體陰影／色別標高、GHSL 建成面積、Hansen 樹冠流失（PNG raster，無 feature 屬性；2026-11-16）
  "phTerrainHillshade", "phTerrainRelief", "phBuiltSurface", "phForestLoss",
  // 柬埔寨 raster（2026-12-18）：Copernicus DEM 山體陰影、色別標高（PNG PMTiles，無 feature 屬性）
  "khTerrainHillshade", "khTerrainRelief",
  // 印度地形（標高＋陰影）與崩塌敏感度：PNG raster，沒有 feature 屬性可點（2026-12-26）
  "inTerrain", "inLandslide", "inMarineHeat", "inSoil",
  "laTerrain",
  "moTerrain",
  "hkTerrain",
  // 東帝汶／新加坡／汶萊地形（2026-12-24）：PNG raster，沒有 feature 屬性可點
  "tlTerrainHillshade", "tlTerrainRelief", "sgTerrainHillshade", "sgTerrainRelief", "bnTerrainHillshade", "bnTerrainRelief",
  // 泰國 raster（2026-11-22）：山體陰影、色別標高（PNG PMTiles，無 feature 屬性）
  "thTerrainHillshade", "thTerrainRelief", "thSoilPh", "thSoilOrganicCarbon",
  // 印尼 raster（2026-11-23）：山體陰影、色別標高、InaRISK 崩塌／淹水／多災種（PNG PMTiles，無 feature 屬性；DISPLAY_ONLY）
  "idTerrainHillshade", "idTerrainRelief", "idInariskLandslide", "idInariskFlood", "idInariskMulti",
  // 越南第 2、3、6 波：Copernicus DEM 山體陰影／色別標高、崩塌潛勢、WDPCA 保護區（站主限定）（raster，無 feature 屬性；2026-11-17）
  "vnTerrainHillshade", "vnTerrainRelief", "vnLandslideSusceptibility", "vnWdpca",
  "cnPopulationGrid", // 中國人口網格：已上色 raster，沒有 feature 屬性
  "cnTerrain", "cnAquaculture", "cnSoil", // 中國第 2–5 波 raster（地形山影、養殖、土壤）：已上色 PNG，沒有 feature 屬性
  // 廢棄物：表定模擬車走 WasteScheduleScene.pickRoute → 隨車 tooltip；音符是裝飾性特效
  //（GPS 實跡車 wasteTruck 已於 W2 接上 FeatureInfoPanel，故不在本表）
  "wasteSchedule", "wasteScheduleNote",
  // 能源：glow 光暈層疊在既有可點層上（點擊由底下那層接）＋ 桿線 ＋ 風場規劃區
  "powerPlantGlow", "aviationRestrictedGlow", "powerPoles", "powerLinesGlow",
  "substationEhvGlow", "windPlan",
  // orphan（無 sidebar toggle，見 ORPHAN_LEDGER）
  "powerStatusHud", "powerRegionDemand",
]);

// ══════════════════════════════════════════════════════════════════
//  1. key 空間完整性
// ══════════════════════════════════════════════════════════════════

describe("manifest 完整性：key 空間", () => {
  it("每個 LayerVisibility key 都有 manifest entry", () => {
    const missing = allLayerKeys.filter((k) => !manifestKeys.has(k)).sort();
    expect(
      missing,
      `這些 layer key 沒有 manifest entry：${missing.join(", ")}\n` +
      `→ 在 src/data/layerManifest.ts 的 LAYER_MANIFEST 補一筆完整 entry\n` +
      `（section / color / icon / upstream / dataClass / source / legend / popup /` +
      ` params / description / topics，缺一不可；不需要的欄位寫 null 並登記進本檔的 ledger）\n` +
      `⚠️ 只把 key 塞進 HANDWRITTEN_LAYER_COLORS / HANDWRITTEN_UPSTREAM 是繞過 manifest —— ` +
      `tsc 不會紅，但整條派生鏈（sidebar / icon / 血緣 / 圖例 / popup / 參數）都拿不到它。`,
    ).toEqual([]);
  });

  it("manifest 沒有 LayerVisibility 以外的幽靈 key", () => {
    const known = new Set(allLayerKeys);
    const phantom = MANIFEST_KEYS.filter((k) => !known.has(k)).sort();
    expect(phantom, `manifest 有這些 key 但 LAYER_COLORS 查無：${phantom.join(", ")}`).toEqual([]);
  });

  /**
   * 2026-07-02 稽核列的第 5 個靜默失敗點是「`DEFAULT_ON` 漏加」。
   * 那個形狀**已在結構上消失**：`buildDefaultVisibility()` 的 key 全集由
   * `LAYER_COLORS` 派生（型別強制完整），新層不必碰 `layerVisibilityStore`；
   * 且 `DEFAULT_ON` 現為空集合（2026-08-10 起訪客一進站不打任何 RPC）。
   * 保留本條的意義：預設開啟清單若哪天長出成員，它必須是 manifest 認得的 key
   * —— 一個沒有 manifest entry 的層預設開啟＝一進站就載入一個沒人登記的圖層。
   */
  it("預設開啟清單（若有）全部是 manifest key", () => {
    const defaults = buildDefaultVisibility() as unknown as Record<string, boolean>;
    const on = Object.keys(defaults).filter((k) => defaults[k]).sort();
    expect(
      on.filter((k) => !manifestKeys.has(k)),
      "這些層預設開啟卻沒有 manifest entry",
    ).toEqual([]);
    expect(
      Object.keys(defaults).length,
      "buildDefaultVisibility 的 key 數與 LAYER_COLORS 不同 → 派生鏈斷了",
    ).toBe(allLayerKeys.length);
  });
});

// ══════════════════════════════════════════════════════════════════
//  2. 必要欄有真值（tsc 只擋「欄位不存在」，擋不住「填了空的」）
// ══════════════════════════════════════════════════════════════════

/** 回傳這筆 entry 所有「填了但沒真值」的欄位名 + 原因。 */
function missingFields(key: string, m: LayerManifestEntry): string[] {
  const bad: string[] = [];

  if (m.key !== key) bad.push(`key（entry.key="${m.key}" 與 record key 不同）`);
  if (!/^#[0-9a-fA-F]{3,8}$/.test(m.color)) bad.push(`color（"${m.color}" 不是 hex 色碼）`);
  if (!m.icon) bad.push("icon（不是 lucide 元件參照）");
  if (!m.description?.trim()) bad.push("description（空字串）");
  if (!Array.isArray(m.topics) || m.topics.length === 0 || m.topics.some((t) => !t.trim())) {
    bad.push("topics（空陣列或含空字串）");
  }
  if (!["A", "B", "C", "D"].includes(m.dataClass)) bad.push(`dataClass（"${m.dataClass}" 不是 A/B/C/D）`);

  const sources = Array.isArray(m.source) ? m.source : [m.source];
  if (sources.length === 0) bad.push("source（空陣列）");
  for (const s of sources) {
    if (s.kind === "custom") {
      if (!s.note?.trim()) bad.push("source.note（custom source 沒說明資料實際從哪來）");
    } else if (!s.sourceId?.trim()) {
      bad.push("source.sourceId（空字串）");
    }
  }

  // 血緣：verified 必須真的指到 catalog dataset；非 verified 必須說得出為什麼
  const u = m.upstream;
  if (!u) {
    bad.push("upstream");
  } else if (u.status === "verified" && u.datasets.length === 0) {
    bad.push("upstream.datasets（status=verified 卻沒有任何 catalog dataset）");
  } else if (
    u.status !== "verified" &&
    !u.note && !u.processing && !u.derivedFromLayers && !u.derivedFromDatasets
  ) {
    bad.push(`upstream（status=${u.status} 卻沒有 note／血緣說明）`);
  }

  // themed entry 才有 LayerDef 那一組；orphan 的 label 在型別上是 never
  if (m.section !== null) {
    if (!m.label?.trim()) bad.push("label（空字串）");
    if (!m.section.theme?.trim() || !m.section.group?.trim()) bad.push("section（theme/group 空字串）");
  }

  return bad;
}

describe("manifest 完整性：必要欄有真值", () => {
  it("每筆 entry 的必要欄都填了真值（不是空字串／空陣列／空殼血緣）", () => {
    const problems = entries
      .map(([k, m]) => [k, missingFields(k, m)] as const)
      .filter(([, bad]) => bad.length > 0)
      .map(([k, bad]) => `${k}: ${bad.join("、")}`);

    expect(
      problems,
      `這些 manifest entry 的欄位是空殼：\n  ${problems.join("\n  ")}\n` +
      `→ 去 src/data/layerManifest.ts 補真值。欄位「不存在」由 tsc 擋（TS2741），` +
      `本條擋的是「填了但等於沒填」。\n` +
      `新圖層另須在 pulse-data registry 建條目並寫更新契約（runner／detect／cadence 或 recheck），見 CLAUDE.md §5b。`,
    ).toEqual([]);
  });
});

// ══════════════════════════════════════════════════════════════════
//  3. 豁免 ledger 雙向凍結（ratchet：只進不退）
// ══════════════════════════════════════════════════════════════════

/**
 * 把「manifest 裡宣告 null 的 key 集合」與 ledger 雙向釘死。
 *
 * - 宣告 null 卻不在 ledger → 新層靜默豁免了鐵則，紅。
 * - 在 ledger 卻沒宣告 null → 接好線了還留著豁免，紅（ratchet 只進不退）。
 */
function ledger(
  label: string,
  isExempt: (m: LayerManifestEntry) => boolean,
  led: Set<string>,
  howToFix: string,
) {
  const declared = entries.filter(([, m]) => isExempt(m)).map(([k]) => k).sort();
  const undeclaredExempt = declared.filter((k) => !led.has(k));
  const staleLedger = [...led].filter((k) => !declared.includes(k)).sort();

  expect(
    undeclaredExempt,
    `這些 layer 在 manifest 宣告了「沒有 ${label}」但沒登記進本檔的 ledger：` +
    `${undeclaredExempt.join(", ")}\n→ ${howToFix}\n` +
    `（豁免必須是**有意識的決定**：在 ledger 加一行並寫下理由，` +
    `否則新層照抄一個 null 就悄悄跳過了 UX 鐵則）`,
  ).toEqual([]);

  expect(
    staleLedger,
    `這些 layer 已經有 ${label} 了，請從本檔的 ledger 移除（ratchet 只進不退）：` +
    `${staleLedger.join(", ")}`,
  ).toEqual([]);
}

describe("manifest 完整性：豁免 ledger", () => {
  it("orphan（section: null）＝ ORPHAN_LEDGER", () => {
    ledger(
      "sidebar toggle",
      (m) => m.section === null,
      ORPHAN_LEDGER,
      "要上 sidebar → 在 manifest 填 section: { theme, group } + label（THEMES 由此派生）",
    );
  });

  it("鐵則 1：params: null ＝ NO_PARAMS_LEDGER（透明度/參數控件）", () => {
    ledger(
      "透明度/參數控件",
      (m) => m.params === null,
      NO_PARAMS_LEDGER,
      "在 src/data/layerParamsSpec.ts 的 LAYER_PARAMS_SPEC 加一筆 " +
      "opacitySlider(\"<key>Opacity\", 0.8)，manifest 的 params 同步寫 { count, kinds }",
    );
  });

  it("鐵則 2：legend: null ＝ NO_LEGEND_LEDGER（圖例）", () => {
    ledger(
      "圖例",
      (m) => m.legend === null,
      NO_LEGEND_LEDGER,
      "同層分類 ≥ 2 種顏色就要在 LegendPanel.tsx 寫 sub-component + LEGEND_REGISTRY 加一行，" +
      "manifest 的 legend 填該圖例 id（development-rules §4a 規則 2）",
    );
  });

  it("鐵則 3：popup: null ＝ NO_POPUP_LEDGER（click popup）", () => {
    ledger(
      "click popup",
      (m) => m.popup === null,
      NO_POPUP_LEDGER,
      "承載屬性的 feature 都要接 FeatureInfoPanel：types 的 FeatureInfo.layerType 加 key → " +
      "featureInfo/registry 的 PANEL_REGISTRY + HEADER_LABELS 各加一行 → " +
      "map/gisClickRegistry 的 GIS_LAYERS 加條目，manifest 的 popup 填該 layerType" +
      "（development-rules §4a 規則 3）",
    );
  });
});

// ══════════════════════════════════════════════════════════════════
//  4. 鐵則 4 沒有 per-layer 觸點，但兩個 sidebar 的閾值必須同步
// ══════════════════════════════════════════════════════════════════

describe("鐵則 4：select 控件渲染閾值", () => {
  /**
   * §4a 規則 4：`options.length ≤ 3` → 橫向 button row；`≥ 4` → 原生 `<select>`。
   * 這條**不是 per-layer 觸點**（兩個 sidebar 自動依 options 長度切換，新層不用做任何事），
   * 唯一的失敗模式是「兩個 sidebar 的閾值改了一邊忘了另一邊」——
   * 桌機看到 dropdown、手機看到撐爆的 button row。
   */
  it("共用 ParamControlList：≤3 個選項畫按鈕列、≥4 個用原生 <select>", () => {
    const select = (n: number): ParamControl => ({
      type: "select",
      label: "測試",
      value: "0",
      options: Array.from({ length: n }, (_, i) => ({ label: `選項${i}`, value: String(i) })),
      onChange: () => {},
    });
    const markup = (n: number) => renderToStaticMarkup(createElement(ParamControlList, { controls: [select(n)] }));
    expect(markup(3)).not.toContain("<select");
    expect(markup(4)).toContain("<select");
    // 兩個 sidebar 都走共用 LayersPanel（下方「區域統計 sidebar 接線」釘 <LayersPanel／<ExpandedControls 接線）；
    // sidebar 自己掛 <ParamControlList> 或自己判斷 options.length 由 ESLint pulse/sidebar-shared-param-controls 擋。
  });
});

describe("區域統計 sidebar 接線", () => {
  it("統計圖層即使一般參數可展開旗標漂移，仍有資料詳情入口", () => {
    for (const key of STATISTICS_KEYS) expect(hasLayerDetails(key, false)).toBe(true);
    expect(hasLayerDetails("flights", false)).toBe(false);
  });

  it("desktop rail 與 mobile bottom-sheet 都掛載統計詳情（共用 ExpandedControls），每一列都有可存取的展開按鈕", () => {
    // C 段：統計的篩選走共用連動選單（ParamControlList），來源與處理紀錄在最後的「說明・來源」
    const expanded = readFileSync('src/components/sidebar/ExpandedControls.tsx', 'utf8');
    expect(expanded).toContain('<LayerInfoLine layerKey={layerKey}><StatisticsDetails layerKey={layerKey} textColor={TEXT_STRONG} /></LayerInfoLine>');
    expect(expanded.indexOf('<ParamControlList controls={controls} />')).toBeLessThan(expanded.indexOf('<StatisticsDetails'));
    expect(expanded).toContain('useLinkedSelects(layerKey);');
    const panel = readFileSync('src/components/sidebar/LayersPanel.tsx', 'utf8');
    expect(panel).toContain('<ExpandedControls');
    // 群組變體由目錄資料（LayerDef.variant）決定，不在面板裡查群組表
    expect(panel).toContain('if (!variant.lead) return null;');
    // 每一列都有展開區（至少「說明・來源」），列按鈕帶 aria-expanded
    expect(panel).toContain('{isExpanded && (');
    expect(readFileSync('src/components/sidebar/LayerRow.tsx', 'utf8')).toContain('aria-expanded={expandable ? expanded : undefined}');
    for (const file of ['src/components/IconRailSidebar.tsx', 'src/components/LayerSidebar.tsx']) {
      expect(readFileSync(file, 'utf8')).toContain('<LayersPanel');
    }
    expect(readFileSync('src/components/MobileBottomSheet.tsx', 'utf8')).toContain('zIndex: 40');
    expect(readFileSync('src/App.tsx', 'utf8')).toContain('onLayerClick={handleLayerClick}');
  });
});

describe("主題國家主體（THEME_SCOPE）", () => {
  it("每個主題的 (country, title) 都登記在 THEME_SCOPE[country]，且沒有多出不存在的主題", () => {
    const themeKeys = new Set(THEMES.map(themeKey));
    const registered = Object.entries(THEME_SCOPE).flatMap(([country, titles]) => titles.map((title) => `${country}:${title}`));
    expect([...themeKeys].filter((key) => !registered.includes(key))).toEqual([]);
    expect(registered.filter((key) => !themeKeys.has(key))).toEqual([]);
    expect(registered).toHaveLength(new Set(registered).size);
  });

  it("主題身分 (country, title) 全站唯一", () => {
    expect(THEMES.length).toBe(new Set(THEMES.map(themeKey)).size);
  });

  it("每個面板（含各國圖層入口）只放單一國家主體的主題，title 在面板內唯一（大分類、摺疊狀態靠它）", () => {
    for (const panel of [...LAYER_PANELS, ...PANEL_COUNTRIES.map((code) => ({ ...resolveLayerPanel("layers", code), id: `layers:${code}` }))]) {
      const titles = panel.themes.map((theme) => theme.title);
      expect(titles, panel.id).toHaveLength(new Set(titles).size);
      expect(new Set(panel.themes.map((theme) => theme.country)).size, panel.id).toBeLessThanOrEqual(1);
    }
  });
});

describe("日本與世界 tab 命名規則", () => {
  it("日本圖層不重複加日本前綴，並保留中文＋日文代表名稱", () => {
    const japanThemes = new Set(JAPAN_TAB_THEME_TITLES);
    const japanEntries = entries.filter(([, manifest]) =>
      manifest.section !== null && japanThemes.has(manifest.section.theme));

    expect(japanEntries.length).toBeGreaterThan(0);
    expect(japanEntries.filter(([, manifest]) => manifest.label?.startsWith("日本"))).toEqual([]);
    expect(LAYER_MANIFEST.jpAdminPrefecture.label).toBe("都道府縣界 都道府県境");
    expect(LAYER_MANIFEST.jpStations.label).toBe("車站 駅");
    expect(LAYER_MANIFEST.jpAccommodationCanonical.label).toBe("旅宿去重總覽 宿泊施設の統合一覧");
    expect(LAYER_MANIFEST.jpPopulationMesh1km.label).toBe("人口網格 人口メッシュ");
  });

  it("世界 tab 依全球主題分組，不再出現泛稱世界主題", () => {
    expect(WORLD_TAB_THEME_TITLES).toEqual([
      GLOBAL_SITUATION_THEME_TITLE,
      "全球海事 Global Maritime",
      "全球氣候 Global Climate",
      GLOBAL_ENVIRONMENT_THEME_TITLE,
      "全球通訊 Global Communications",
    ]);
    expect(THEMES.some((theme) => theme.title === "世界 World")).toBe(false);
    expect(LAYER_MACRO_GROUPS.map((group) => group.key)).not.toContain("world");
    expect(LAYER_MANIFEST.globalEvents.section).toEqual({
      theme: GLOBAL_SITUATION_THEME_TITLE,
      group: "重大事件 Major Events",
    });
    expect(LAYER_MANIFEST.worldTrashDebris.section).toEqual({
      theme: GLOBAL_ENVIRONMENT_THEME_TITLE,
      group: "廢棄物觀測 Waste Observations",
    });
  });
});

describe("主題顯示名稱與大分類（面板統一 B 段 P3／P4）", () => {
  it("每個主題（含各入口重組的主題）都登記了顯示名稱（新增主題要補 THEME_NAMES）", () => {
    const keys = [...THEMES, ...LAYER_PANELS.flatMap((panel) => panel.themes)].map(themeKey);
    const missing = [...new Set(keys)].filter((key) => !THEME_NAME_KEYS.has(key));
    expect(missing).toEqual([]);
  });

  it("日本 16 個主題一律有日文副標，與中文同字也照樣顯示", () => {
    expect(JAPAN_TAB_THEME_TITLES).toHaveLength(16);
    for (const title of JAPAN_TAB_THEME_TITLES) {
      expect(themeName({ country: "JP", title }).sub, title).toBeTruthy();
    }
    expect(themeName({ country: "JP", title: "宗教" })).toEqual({ zh: "宗教", sub: "宗教" });
    expect(themeName({ country: "JP", title: "社福長照" })).toEqual({ zh: "社福長照", sub: "社会福祉・介護" });
  });

  it("有大分類的面板：主題不漏不重、同一大分類相鄰、順序與定義一致（圖層入口逐國檢查）", () => {
    for (const panel of [...LAYER_PANELS, ...PANEL_COUNTRIES.map((code) => ({ ...resolveLayerPanel("layers", code), id: `layers:${code}` }))]) {
      if (!panel.macroGroups) continue;
      const titles = panel.themes.map((theme) => theme.title);
      const groupOf = (title: string) => panel.macroGroups!.findIndex((group) => group.themes.includes(title));
      for (const title of titles) {
        expect(panel.macroGroups.filter((group) => group.themes.includes(title)), `${panel.id}:${title}`).toHaveLength(1);
      }
      const order = titles.map(groupOf);
      expect(order, panel.id).toEqual([...order].sort((a, b) => a - b));
      for (const group of panel.macroGroups) {
        for (const title of group.themes) expect(titles, `${panel.id}:${group.zh}`).toContain(title);
      }
    }
  });

  it("圖層入口「全部關閉」只關目前國家（§8 乙）：台灣不含統計面與日本層，日本含日本層", () => {
    const tw = new Set<string>(countryLayerKeys("TW"));
    expect([...STATISTICS_TAB_CHOROPLETH_LAYER_KEYS].filter((key) => tw.has(key))).toEqual([]);
    expect(tw.has("jpStations")).toBe(false);
    expect(tw.has("ooklaMobileTaiwan")).toBe(true);
    expect(countryLayerKeys("JP")).toContain("jpStations");
    // 法國：ANFR＋第 0–6 波 34 層（2026-12-05）＋補洞 10 層（2026-12-16）
    expect(countryLayerKeys("FR")).toContain("anfrWirelessSites");
    expect(countryLayerKeys("FR")).toContain("frAdminBoundaries");
    expect(countryLayerKeys("FR")).toHaveLength(45);
    expect(countryLayerKeys("GB")).toEqual(["gbAdminBoundaries", "gbSmallAreaBoundaries", "gbMaritimeLimits", "gbHarbourLimits", "gbBuiltUpAreas", "gbGreenspace", "gbSportsFacilities", "gbGolfCourses", "gbCemeteries", "gbTerrainHillshade", "gbTerrainRelief", "gbPlanningConstraints", "gbBrownfield", "gbLondonStations", "gbStationUsage", "gbLondonBikePoints", "gbMajorRoads", "gbBridgesTunnels", "gbRoadFacilities", "gbTrafficCountsAadf", "gbLondonRailLines", "gbLondonJamCams", "gbFerryOsm", "gbTransportHubs", "gbAirfields", "gbPortsOsm", "gbNavMarks", "gbRailReplay", "gbLondonChargingZones", "gbSurplusLand", "gbBrmaSco", "gbCompanies", "gbManufacturing", "gbUrbanRuralSco", "gbNiSettlements", "gbSchools", "gbCareHomes", "gbCareServices", "gbCulturalFacilities", "gbArtsVenues", "gbVisitorExperience", "gbPublicFacilities", "gbPlacesOfWorship", "gbFuneral", "gbEarthquakes", "gbGroundStability", "gbRadon", "gbLandslide", "gbCoastalErosionRisk", "gbHealthFacilities", "gbFireStations", "gbCourts", "gbBathingWaters", "gbMarineProtectedAreas", "gbHydroStations", "gbRivers", "gbFloodDefenceAssets", "gbProtectedAreas", "gbTreeProtection", "gbRadiation", "gbPollutionInventory", "gbPollutionInventoryEngland", "gbNoise", "gbWoodland", "gbOpenAccessLand", "gbForestRecreation", "gbTrails", "gbPowerPlants", "gbPowerLines", "gbSubstations", "gbRenewables", "gbFuelStations", "gbOilGasFields", "gbOnshoreWells", "gbRecyclingCentres", "gbWastePermits", "gbAquaculture", "gbSoilParentMaterial"]);
    expect(tw.has("gbAdminBoundaries")).toBe(false);
    expect([...countryLayerKeys("KR")].sort()).toEqual(["krAdminBoundaries", "krAirports", "krAnimalHospitals", "krArtificialReefs", "krBicycleParking", "krBridges", "krBusStops", "krCatchments", "krCemeteriesOsm", "krChildProtectionZones", "krCivilDefenseShelters", "krCivilDefenseWater", "krClothingBins", "krCoastalErosionFacilities", "krCoastline", "krEcologyNaturalness", "krEezZones", "krEmergencyBells", "krErosionShoreline", "krErosionZones", "krFestivals", "krFireStations", "krFishingGrounds", "krFishingPorts", "krForestOsm", "krFuelStations", "krHeritage", "krHeritageAreas", "krHospitalsPharmacies", "krHsZones", "krIndustrialComplexes", "krLibraries", "krLocalCultureCenters", "krLodging", "krMarineEnvSites", "krMarinePollutionIncidents", "krMarineProtectedAreas", "krMuseums", "krNationalParks", "krNationalRoads", "krNoiseSites", "krNpLocationSigns", "krNpShelters", "krNpTrails", "krOilGas", "krParkingLots", "krPeaks100", "krPerformances", "krPoliceBoxes", "krPopulationH3", "krPorts", "krPowerLines", "krPowerPlants", "krPowerTowers", "krProtectedTrees", "krPublicBicycleStations", "krRailLines", "krRailStations", "krRenewables", "krRiversOsm", "krRuralExperienceVillages", "krSafeDeliveryBoxes", "krSchoolDistricts", "krSchools", "krSeniorCenters", "krSeoulSubwayCongestion", "krSeoulZoning", "krSkiAreas", "krSkiAreasSkimap", "krSkiLifts", "krSkiRuns", "krSlaughterhouses", "krSluiceGates", "krSpeedCameras", "krSportsFacilities", "krStreetTrees", "krSubstations", "krSurveySites", "krTerritorialSea", "krTraditionalTemples", "krUlvAirspace", "krUrbanParks", "krWasteDisposalRules", "krWaterLevelStations", "krWaterQualityStations"]);
    expect(tw.has("krAdminBoundaries")).toBe(false);
    expect([...countryLayerKeys("CA")].sort()).toEqual(["caAbFloodHazard", "caAbattoirs", "caAdminBoundaries", "caAirportsPorts", "caAqhiStations", "caBcChildcare", "caBridgesTunnels", "caBroadbandHex", "caCbsaOffices", "caClimateStations", "caCourtsCorrections", "caCriticalHabitat", "caCriticalMinerals", "caCsoSystems", "caDams", "caDeprivation", "caDroughtMonitor", "caEarthquakes", "caEarthquakesLive", "caEcozones", "caEvCharging", "caFederalContaminatedSites", "caFederalDistricts", "caFerryRoutes", "caFloodMapInventory", "caForestManagement", "caGlaciers", "caGrainElevators", "caHillshade", "caIndigenousLands", "caLodeCulture", "caLodeHealth", "caLodeSchools", "caLodeSports", "caMajorRoads", "caMarineConservation", "caMarineWeatherStations", "caMaritimeZones", "caMines", "caNapsStations", "caNavAids", "caNpriFacilities", "caNsAquaculture", "caOdbus", "caOilGas", "caParksCanadaAccommodation", "caPermafrost", "caPlaceNames", "caPopulationCentres", "caPopulationGrid", "caPostalFsa", "caPowerGrid", "caPowerPlants", "caProtectedAreas", "caRadiationStations", "caRailways", "caRecyclingDepots", "caRents", "caRiversLakes", "caSoilLandscapes", "caTideStations", "caTorontoDevApplications", "caTorontoKsi", "caTorontoTheftFromVehicle", "caTransitStops", "caWasteSites", "caWastewaterSystems", "caWaterQualitySites", "caWildfirePoints", "caWindTurbines"]);
    expect(tw.has("caAdminBoundaries")).toBe(false);
    expect([...countryLayerKeys("IE")].sort()).toEqual(["ieActivityLocations", "ieAdminBoundaries", "ieAirportsPorts", "ieAquaculture", "ieArterialDrainage", "ieArtsVenues", "ieBathingWaters", "ieBathymetry", "ieCareHomes", "ieChildcareServices", "ieCoastalErosion", "ieCoillteForestRoads", "ieCoillteRecreation", "ieCommercialValuations", "ieCourts", "ieDefibrillators", "ieDrainageDistricts", "ieDublinbikesStations", "ieEvCharging", "ieFerryOsm", "ieFireStations", "ieFloodZones", "ieFrsBenefitingAreas", "ieFuelStations", "ieGaeltacht", "ieGardaStations", "ieGraveyards", "ieGroundwaterFlooding", "ieHealthFacilities", "ieHeritageSites", "ieHeritageTrees", "ieHydrometricStations", "ieIndustrialFacilities", "ieLakeWaterBodies", "ieLandslideEvents", "ieLandslideExtents", "ieMarineObsStations", "ieMarineSurveyStations", "ieMaritimeBoundaries", "ieMuseums", "ieNationalParks", "ieNationalTrails", "ieNavMarks", "ieNoiseMaps", "ieOffshoreRenewables", "ieParks", "iePeatExtractionBogs", "iePeatSoils", "iePlaceNames", "iePlanningApplications", "iePostOfficesOsm", "iePowerLines", "iePowerPlants", "iePrisons", "ieProposedNha", "ieProtectedMarineSites", "ieProtectedSites", "iePrtrFacilities", "iePublicFacilities", "ieRadiationStations", "ieRadonRisk", "ieRecyclingPoints", "ieReligiousSites", "ieRiverFloodExtents", "ieRiverWaterBodies", "ieRoadMarkers", "ieRoadRailNetwork", "ieSchoolPlanningAreas", "ieSchools", "ieSeabedSurveyCoverage", "ieSoils", "ieSportsClubs", "ieStateAssets", "ieStreetTrees", "ieSubstations", "ieTrafficCounters", "ieTransitStops", "ieUasZones", "ieWasteFacilities", "ieWaterMonitoring", "ieWildAtlanticWay", "ieWindFarms", "ieZoning"]);
    expect(tw.has("ieAdminBoundaries")).toBe(false);
    expect([...countryLayerKeys("PH")].sort()).toEqual(["phAdminBoundaries", "phAquaculture", "phArtsVenues", "phBridges", "phBuiltSurface", "phBusStops", "phCemeteries", "phCoastIslands", "phCoastalResources", "phDams", "phEarthquakes", "phEcozones", "phExpressways", "phFinancialServices", "phFireStations", "phFishPorts", "phForestLoss", "phForestryPrograms", "phFuelStations", "phHealthFacilities", "phJails", "phKba", "phKmPosts", "phLakes", "phMajorRoads", "phMarineStations", "phNatureSpots", "phNcrSafeOpenSpaces", "phNoahFlood100yr", "phNoahLandslide", "phOpenaqAir", "phParking", "phParks", "phPipelines", "phPlaceNames", "phPlacesOfWorship", "phPoliceStations", "phPollutionSources", "phPopulation", "phPostOffices", "phPoverty", "phPowerGrid", "phPowerPlants", "phPublicFacilities", "phReclamation", "phRenewables", "phSchoolCampuses", "phSchools", "phSportsVenues", "phStations", "phTerrainHillshade", "phTerrainRelief", "phTourismDevelopmentAreas", "phTourismServices", "phTouristAttractions", "phTrails", "phTransportHubs", "phTrees", "phUrbanRail", "phWasteFacilities", "phWaterPermits", "phWdpca", "phWetlands"]);
    expect(tw.has("phAdminBoundaries")).toBe(false);
    expect([...countryLayerKeys("VN")].sort()).toEqual(["vnAdminBoundaries", "vnAngiangAquaculture", "vnAngiangCrops", "vnAngiangDemo", "vnBicycleRental", "vnBridges", "vnCoalMines", "vnCourtsPrisons", "vnDams", "vnEnvisoftStations", "vnFarmTracks", "vnFerryRoutes", "vnFieldBoundaries", "vnFinancialServices", "vnFuelStations", "vnGlideEvents", "vnHealthFacilities", "vnKindergartens", "vnLandslideSusceptibility", "vnMajorRoads", "vnNationalTouristAreas", "vnNavAids", "vnOilGas", "vnParking", "vnParks", "vnPlaceNames", "vnPlacesOfWorship", "vnPolice", "vnPopulation", "vnPostalServices", "vnPowerGrid", "vnPowerPlants", "vnProtectedAreasOdm", "vnPublicAmenities", "vnRenewables", "vnRiverbankErosion", "vnRivers", "vnSchoolCampuses", "vnSchools", "vnSoil", "vnStations", "vnTerrainHillshade", "vnTerrainRelief", "vnTourAttractions", "vnTourNature", "vnTourServices", "vnTransportHubs", "vnWaterStructures", "vnWaterSupply", "vnWdpca"]);
    expect(tw.has("vnAdminBoundaries")).toBe(false);
    expect([...countryLayerKeys("TH")].sort()).toEqual(["thAccommodation", "thAdminBoundaries", "thAirQualityStations", "thArtsEvents", "thBanks", "thBasins", "thBathymetry", "thCoastalChange", "thCrops", "thEec", "thElderlyHousing", "thElectionConstituencies", "thExperiences", "thFactories", "thFarmMarkets", "thFerryRoutes", "thFioPlantations", "thFloodHistory", "thFootbridges", "thForestParks", "thFuelStations", "thHealthFacilities", "thHighlandVillages", "thHistoricSites", "thIrrigationProjects", "thJailsCourts", "thKindergartens", "thLandfills", "thLandslideSafePoints", "thLargeReservoirs", "thLighthouses", "thLocalWetlands", "thMajorRoads", "thMarineHabitats", "thMarineProtectedAreas", "thMuseumsLibraries", "thNationalParks", "thNationalReservedForests", "thNatureSpots", "thParks", "thPipelines", "thPlaceNames", "thPlacesOfWorship", "thPoliceStations", "thPopulation", "thPostOffices", "thPowerGrid", "thPowerPlants", "thProvinceSocioeconomic", "thRailCrossings", "thRamsarSites", "thRenewables", "thRoadAccidents", "thSchools", "thSeaLevelStations", "thSoilOrganicCarbon", "thSoilPh", "thSportsVenues", "thStations", "thTerrainHillshade", "thTerrainRelief", "thTrafficSensors", "thTransportHubs", "thVeterinary", "thWeatherStations"]);
    expect(tw.has("thAdminBoundaries")).toBe(false);
    expect([...countryLayerKeys("ID")].sort()).toEqual(["idAccommodation", "idAdminBoundaries", "idAquaculture", "idBanks", "idBridges", "idCamps", "idCemeteries", "idCommTowers", "idConservationForest", "idCulturalFacilities", "idDams", "idDibiHydromet", "idExperiences", "idFactories", "idFarmland", "idFaults", "idFerries", "idFireStations", "idFuelStations", "idHealthFacilities", "idHeritageSites", "idHistQuakes", "idIkn", "idImmigrationOffices", "idInariskFlood", "idInariskLandslide", "idInariskMulti", "idLighthouses", "idMarkets", "idMountainRescue", "idNatureSpots", "idNavMarks", "idOuterIslands", "idParks", "idPlaceNames", "idPlacesOfWorship", "idPoliceStations", "idPopulation", "idPostOffices", "idPowerGrid", "idPowerPlants", "idPrisonsCourts", "idRailLines", "idRenewables", "idRivers", "idRuralDevelopment", "idSchools", "idSpecialEconomicZones", "idSportsVenues", "idStations", "idSubsidence", "idTerrainHillshade", "idTerrainRelief", "idTransjakarta", "idTransportHubs", "idVeterinary", "idVillageTourism", "idWaterFacilities", "idWatersheds", "idWeatherStations"]);
    expect([...countryLayerKeys("US")].sort()).toEqual(["usAdminBoundaries", "usAirQualityStations", "usAirspace", "usAmtrakRoutes", "usAnimalServices", "usAntennaStructures", "usArtificialReefs", "usAttractions", "usBeachStations", "usBikeshare", "usBorderCrossings", "usBridges", "usCafesBars", "usCampuses", "usCemeteries", "usChildcare", "usCoastalSurveySites", "usCoastalZone", "usCountyBusiness", "usCountyHousing", "usCountyLivestock", "usCountyRisk", "usCountySocioeconomic", "usCourtsPrisons", "usCriticalHabitat", "usCultureVenues", "usDams", "usEnergyStarHotels", "usFatalCrashes", "usFaults", "usFerryRoutes", "usFinancialPoints", "usFireStations", "usForestRecreationSites", "usForestRoads", "usFuelStations", "usFuneralServices", "usGradeCrossings", "usHealthCenters", "usHighways", "usHistoricPlaces", "usHivCare", "usHospitals", "usLandfills", "usLegislativeDistricts", "usLodging", "usLongTermCare", "usMarineProtected", "usMicroplastics", "usMonitoringStations", "usNationalForests", "usNavAids", "usNibrsCounty", "usOceanStations", "usOilGas", "usOpportunityZones", "usParks", "usPlaceNames", "usPlacesOfWorship", "usPolice", "usPollutionIncidents", "usPopulation", "usPowerGrid", "usPowerPlants", "usPresident2024", "usPrimarySecondaryRoads", "usProtectedAreas", "usPublicServices", "usQualifiedTracts", "usRailLines", "usRenewables", "usRestaurants", "usRoadlessAreas", "usScenicByways", "usSchoolDistricts", "usSchools", "usShelters", "usSlaughterhouses", "usSnapRetailers", "usSpeciesObservations", "usSportsFacilities", "usStateWells", "usStations", "usSuperfundSites", "usTopoIndex", "usTornadoTracks", "usTransportHubs", "usTriManufacturing", "usTribalAreas", "usUasFacilityMap", "usUrbanAreas", "usWastewater", "usWeatherStations", "usWildfirePerimeters"]);
    expect([...countryLayerKeys("NO")].sort()).toEqual(["noAdminBoundaries", "noAirports", "noAquaculture", "noCentrality", "noContaminatedSites", "noDams", "noFairways", "noFloodProtection", "noFuelCharging", "noGlaciers", "noHealthFacilities", "noHousingPrice", "noHousingStarts", "noHydroStations", "noHydropower", "noIncomeMedian", "noIndustrialSites", "noKindergartens", "noLandslideEvents", "noMajorRoads", "noMaritimeBoundaries", "noMountainHuts", "noNavLights", "noOffshoreWindAreas", "noOutdoorAreas", "noPetroleum", "noPopulation", "noPorts", "noPowerGrid", "noProtectedAreas", "noQuickClay", "noRailways", "noSalmonFjords", "noSchools", "noShelters", "noTransitStops", "noWastewaterPlants", "noWaterQualityStations", "noWindPower"]);
    expect(tw.has("idAdminBoundaries")).toBe(false);
    expect([...countryLayerKeys("CN")].sort()).toEqual(["cnActiveFaults", "cnAdminBoundaries", "cnAquaculture", "cnBridgesTunnels", "cnBusStops", "cnDams", "cnEez", "cnEthnicAutonomy", "cnMajorRoads", "cnMedical", "cnNatureReserves", "cnNuclearPlants", "cnPipelines", "cnPlaceNames", "cnPopulation", "cnPopulationGrid", "cnPowerGrid", "cnPowerPlants", "cnRivers", "cnSchools", "cnSoil", "cnTerrain", "cnTransportHubs", "cnWdpa"]);
    expect(tw.has("cnAdminBoundaries")).toBe(false);
  });

  it("日本大分類沿用台灣共用的 5 類（2026-10-26 使用者決定），且與 THEME_MACRO_GROUPS 一致", () => {
    expect(JAPAN_MACRO_GROUPS.map((group) => group.zh)).toEqual(["基準", "移動與城市", "公共生活", "安全與治理", "環境與資源"]);
    expect(resolveLayerPanel("layers", "JP").macroGroups).toBe(JAPAN_MACRO_GROUPS);
    for (const group of JAPAN_MACRO_GROUPS) {
      const key = LAYER_MACRO_GROUPS.find((candidate) => candidate.zh === group.zh)!.key;
      for (const title of group.themes) expect(themeMacroGroup({ country: "JP", title }), title).toBe(key);
    }
  });

  it("統計大分類照使用者決定的 5 類（S-B），世界沿用台灣大分類名（W-A）", () => {
    const panel = (id: string) => LAYER_PANELS.find((candidate) => candidate.id === id)!;
    expect(panel("statistics").macroGroups!.map((group) => group.zh)).toEqual(["人口與社會", "經濟與住宅", "交通", "土地與環境", "基準"]);
    expect(panel("world").macroGroups!.map((group) => group.zh)).toEqual(["公共生活", "環境與資源", "情報"]);
    expect(panel("world").themes.map((theme) => theme.title)).toEqual([
      "全球通訊 Global Communications", "全球氣候 Global Climate", GLOBAL_ENVIRONMENT_THEME_TITLE, GLOBAL_SITUATION_THEME_TITLE, "全球海事 Global Maritime",
    ]);
    // 世界大分類與 THEMES 排序讀同一張對照，不另立一份
    for (const group of panel("world").macroGroups!) {
      const key = LAYER_MACRO_GROUPS.find((candidate) => candidate.zh === group.zh)!.key;
      for (const title of group.themes) expect(themeMacroGroup({ country: "WORLD", title }), title).toBe(key);
    }
  });

  it("日本主題一律預設收合，與台灣一致（2026-10-03 使用者決定）", () => {
    for (const theme of JAPAN_THEMES) {
      expect(theme.defaultCollapsed, theme.title).toBe(true);
    }
  });

  it("圖層名稱結構化：日本圖層有中文主名與日文小字，來源放限定詞", () => {
    expect(LAYER_MANIFEST.jpStations.name).toEqual({ zh: "車站", alt: "駅" });
    expect(LAYER_MANIFEST.jpReligionGsi.name).toEqual({ zh: "宗教設施", alt: "宗教施設", qualifier: "国土地理院" });
  });

  it("小分組與主題標題不露內部代碼：要有中文、不含国土数値情報代碼（A10 這類）或 historical", () => {
    const titles = new Set<string>();
    for (const panel of LAYER_PANELS) {
      for (const theme of panel.themes) {
        titles.add(themeName(theme).zh);
        for (const group of theme.groups) titles.add(group.title);
      }
    }
    for (const [, entry] of entries) if (entry.section) titles.add(entry.section.group);
    const leaks = [...titles].filter((title) => !/[\u4e00-\u9fff]/.test(title) || /\b[A-Z]\d{2}\b/.test(title) || /historical/i.test(title));
    expect(leaks).toEqual([]);
  });
});
