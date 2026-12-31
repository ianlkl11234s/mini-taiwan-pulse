import { countrySlot, slottedList } from "../countries/slots";
import { STATISTICS_RENDER_KEYS } from '../data/regionalStatisticsRecipes';
import { PRESENTATION_KEYS } from '../state/statisticsPresentationStore';
import { repPointClickLayerIds } from './repPointOverlays';
/**
 * GIS 點擊接線註冊表（AR-22 Phase 4b）
 * ══════════════════════════════════════════════════════════════════
 *
 * 「哪些 Mapbox layer id 點下去要開哪個 popup」的單一登記簿。
 * 原本是 `useMapInteraction` click handler 內的區域常數 —— runtime 取不到，
 * 護欄只能靠**原始碼文字解析**（`extractGisLayers` / `extractGisConstRefTypes`）。
 * 提升成模組級 export 後那兩支解析器退役，契約測試改吃 runtime 真值。
 * **內容逐字未動**（含全部中文排序註解與那兩筆常數引用），只搬家。
 *
 * ── ⚠️ first-hit-wins：順序 = 行為 ──────────────────────────────────
 *   下方迴圈由上往下 `queryRenderedFeatures`，第一個命中就 break。
 *   細節豐富的小目標排前、大面積面層刻意排末（校地面 / 等時圈 / 溫度網格…）。
 *   **重排 = 靜默改掉「點下去命中哪一層」**，沒有型別能擋 → 由黃金快照的
 *   `gisLayers` section 逐位元凍結（`src/data/__tests__/__fixtures__/layer-golden/`）。
 *
 * ── 為什麼**不**從 manifest 派生（2026-08-12 拍板改案）─────────────
 *   Phase 3 原規劃「由 manifest 的 `popup` ＋ 新增的 `clickPriority` 欄位派生本表」。
 *   實作前重新評估，三條理由推翻：
 *
 *   1. **`layers` 陣列是實作細節，不該進 manifest** —— 它是「這個 layerType 由哪些
 *      Mapbox layer id 承載」，隨 overlay 的 sublayer 拆併而變，跟 manifest 想描述的
 *      「這層是什麼資料」不同層次。同樣的理由讓 `GATED_LAYERS` 在批 7 被評估後拒絕收編。
 *   2. **`powerPlant` 8 筆多對一，從 `popup` 產不出來** —— 六份不同 RPC ＋ 兩個
 *      Phase 8 SSOT entry 共用同一個 panel，各自有獨立 sourceId 與 layer id。
 *      manifest 的 `popup` 只記 layerType，反查會塌成一筆，接線直接少 7 條。
 *   3. **`clickPriority` 會是第二份順序 SSOT** —— 跨 key 的全域順序真正的家就是本表；
 *      再加一個數字欄位等於要求每次插層都重算 348 個優先級，而它守的東西
 *      （順序沒被意外改動）本表 ＋ fixture 已經守住了。
 *
 *   保留的是**雙向 runtime 驗證**（`src/data/__tests__/layerManifest.test.ts`）：
 *   manifest 每個 `popup` type 都要在本表（或兩支非 GIS 接線抽取器）找得到，
 *   本表每個 type 也都要有 manifest key 宣告它。宣告與接線任一邊漂移 = 紅。
 */
import type { FeatureInfo } from "../types";
import { DISASTER_ALERT_CLICK_LAYERS } from "../hooks/useDisasterAlertLayer";
import { PLA_ACTIVITY_CLICK_LAYERS } from "../hooks/usePlaActivityLayer";
import { VESSEL_WATCH_CLICK_LAYERS } from "../hooks/useVesselWatchLayer";
import { AIS_SIGNAL_CLICK_LAYERS } from "../hooks/useAisSignalsLayer";
import { GFW_HOURLY_GRID_CLICK_LAYERS } from "../hooks/useGfwHourlyGridLayer";
import { GFW_HOURLY_TRACKS_CLICK_LAYERS } from "../hooks/useGfwHourlyTracksLayer";
import { GFW_V4_TRACK_CLICK_LAYERS } from "../hooks/useGfwV4TracksLayer";
import { GFW_FISHING_EFFORT_CLICK_LAYERS } from "../hooks/useGfwFishingEffortLayer";
import { WORLD_SKI_FILL_CLICKS, WORLD_SKI_LINE_CLICKS } from "../data/worldSkiSpecs";
import { MARINE_OBSERVATION_CLICK_LAYERS } from "../hooks/useMarineObservationLayer";

export type GisLayerEntry = { layers: string[]; type: FeatureInfo["layerType"] };
/**
 * GIS_LAYERS 的陣列字面已約 1,000 筆，再多一筆物件字面 tsc 會報 TS2590（union type too complex，2026-11-21 Day 21 實測）。
 * 新增的條目先宣告成具名常數（型別已定，不再增加字面 union），再在 GIS_LAYERS 對應位置展開。
 */
/** 30 天地圖挑戰 Day 23 味覺：兩級格網（res 6／7）的家數圓；光暈不可點 */
const MAPCHALLENGE_DAY23_CLICK_LAYERS: GisLayerEntry[] = [
  { layers: ["mapchallenge-day23-taste-terms-circle-r6", "mapchallenge-day23-taste-terms-circle-r7"], type: "mapchallengeDay23TasteTerms" },
  { layers: ["mapchallenge-day23-taste-variants-circle-r6", "mapchallenge-day23-taste-variants-circle-r7"], type: "mapchallengeDay23TasteVariants" },
  // 店名裡的地名：只有家數圓可點（弧線與原產地空心圈不可點）
  { layers: ["mapchallenge-day23-taste-places-circle-r6", "mapchallenge-day23-taste-places-circle-r7"], type: "mapchallengeDay23TastePlaces" },
  { layers: ["mapchallenge-day23-taste-foreign-circle-r6", "mapchallenge-day23-taste-foreign-circle-r7"], type: "mapchallengeDay23TasteForeign" },
  // 第三批：南韓 res 6／7、英國與日本 res 5／7
  { layers: ["mapchallenge-day23-taste-kr-circle-r6", "mapchallenge-day23-taste-kr-circle-r7"], type: "mapchallengeDay23TasteKr" },
  { layers: ["mapchallenge-day23-taste-gb-circle-r5", "mapchallenge-day23-taste-gb-circle-r7"], type: "mapchallengeDay23TasteGb" },
  { layers: ["mapchallenge-day23-taste-jp-circle-r5", "mapchallenge-day23-taste-jp-circle-r7"], type: "mapchallengeDay23TasteJp" },
];
/** 30 天地圖挑戰 Day 15 Inside Out：H3 r8 全島網格面（有值的面＋未涵蓋斜線都要點得到；人類層每格都有值、沒有斜線）；放在 Day 4 網格面旁 */
const MAPCHALLENGE_DAY15_CLICK_LAYERS: GisLayerEntry[] = [
  { layers: ["mapchallenge-day15-quadrant-fill", "mapchallenge-day15-quadrant-hatch"], type: "mapchallengeDay15Quadrant" },
  { layers: ["mapchallenge-day15-human-fill"], type: "mapchallengeDay15Human" },
  { layers: ["mapchallenge-day15-eco-fill", "mapchallenge-day15-eco-hatch"], type: "mapchallengeDay15Eco" },
];
const MAPCHALLENGE_DAY21_CLICK_LAYERS: GisLayerEntry[] = [
  { layers: ["mapchallenge-day21-osm-roads-line"], type: "mapchallengeDay21OsmRoads" },
];

/** 已補過代表點 layer id 的條目：國家包可能在本檔求值前就到（插入時補一次），開站的整批補不能再補第二次 */
const REP_POINT_ALIASED = new WeakSet<GisLayerEntry>();

/** 查詢 Mapbox GIS 層（順序 load-bearing，見檔頭 first-hit-wins 段） */
export const GIS_LAYERS: GisLayerEntry[] = slottedList<GisLayerEntry>("gisClickLayers", [
  // 🏯 30 天地圖挑戰 Day 6 復古點與線（燈塔歷史／今日點、祠廟、今日地名、海岸線）：小目標，
  //    放在所有大面積面層（溫度網格、校地等）之前，兩層同開時才點得到（review F007）
  { layers: ["mapchallenge-day06-lighthouses-circle", "mapchallenge-day06-lighthouses-today-circle"], type: "mapchallengeDay06Lighthouses" },
  { layers: ["mapchallenge-day06-temples-1921-circle"], type: "mapchallengeDay06Temples1921" },
  { layers: ["mapchallenge-day06-coast-circle", "mapchallenge-day06-coast-line"], type: "mapchallengeDay06Coast" },
  // 👃 30 天地圖挑戰 Day 19 氣味：裁罰設施泡泡、潛勢層的設施點／棄置場址（hook 自建）與盛行風箭頭在陣列開頭；陳情網格面見下方面層段
  { layers: ["mapchallenge-day19-penalties-circle"], type: "mapchallengeDay19Penalties" },
  // 🍜 30 天地圖挑戰 Day 23 味覺：六角格家數圓（小目標，放前段）
  ...MAPCHALLENGE_DAY23_CLICK_LAYERS,
  { layers: ["mapchallenge-day19-facilities-circle", "mapchallenge-day19-dumping-circle", "mapchallenge-day19-wind-line"], type: "mapchallengeDay19Potential" },
  { layers: ["harm-reduction-prevention-centers-circle", "harm-reduction-prevention-centers-glow"], type: "harmReductionPreventionCenters" },
  { layers: ["harm-reduction-needle-circle", "harm-reduction-needle-glow"], type: "harmReductionNeedle" },
  { layers: ["harm-reduction-treatment-circle", "harm-reduction-treatment-glow"], type: "harmReductionTreatment" },
  { layers: ["harm-reduction-hiv-testing-circle", "harm-reduction-hiv-testing-glow"], type: "harmReductionHivTesting" },
  { layers: ["harm-reduction-hiv-selftest-circle", "harm-reduction-hiv-selftest-glow"], type: "harmReductionHivSelftest" },
  { layers: ["harm-reduction-alcohol-circle", "harm-reduction-alcohol-glow"], type: "harmReductionAlcohol" },
  { layers: ["harm-reduction-prep-circle", "harm-reduction-prep-glow"], type: "harmReductionPrep" },
  { layers: ["harm-reduction-internet-addiction-circle", "harm-reduction-internet-addiction-glow"], type: "harmReductionInternetAddiction" },
  { layers: ["harm-reduction-aftercare-circle", "harm-reduction-aftercare-glow"], type: "harmReductionAftercare" },
  { layers: ["harm-reduction-smoking-cessation-circle", "harm-reduction-smoking-cessation-glow"], type: "harmReductionSmokingCessation" },
  { layers: ["harm-reduction-anti-drug-pharmacies-circle", "harm-reduction-anti-drug-pharmacies-glow"], type: "harmReductionAntiDrugPharmacies" },
  { layers: ["harm-reduction-condom-outlets-circle", "harm-reduction-condom-outlets-glow"], type: "harmReductionCondomOutlets" },
  { layers: ["harm-reduction-therapeutic-communities-circle", "harm-reduction-therapeutic-communities-glow"], type: "harmReductionTherapeuticCommunities" },
  // 酒駕事故 3.7 萬點（PMTiles）：排在減害據點之後，避免同位置時搶走服務據點的 popup
  { layers: ["harm-reduction-dui-crashes-circle", "harm-reduction-dui-crashes-glow"], type: "harmReductionDuiCrashes" },
  { layers: ["traffic-accidents-2025-circle", "traffic-accidents-2025-glow"], type: "trafficAccidents2025" },
  { layers: ["traffic-accidents-2026-circle", "traffic-accidents-2026-glow"], type: "trafficAccidents2026" },
  { layers: ["traffic-accidents-taichung-a3-circle", "traffic-accidents-taichung-a3-glow"], type: "trafficAccidentsTaichungA3" },
  { layers: ["jp-traffic-accidents-2025-circle", "jp-traffic-accidents-2025-glow"], type: "jpTrafficAccidents2025" },
  { layers: ["disaster-resource-sites-circle", "disaster-resource-sites-glow"], type: "disasterResourceSites" },
  { layers: ["tsunami-sirens-circle", "tsunami-sirens-glow"], type: "tsunamiSirens" },
  { layers: ["nuclear-epz-evacuation-circle", "nuclear-epz-evacuation-glow"], type: "nuclearEpzEvacuation" },
  { layers: ["drinking-water-points-circle", "drinking-water-points-glow"], type: "drinkingWaterPoints" },
  { layers: ["public-waste-baskets-circle", "public-waste-baskets-glow"], type: "publicWasteBaskets" },
  { layers: ["material-recycling-points-circle", "material-recycling-points-glow"], type: "materialRecyclingPoints" },
  { layers: ["disaster-shelters-circle", "disaster-shelters-glow"], type: "disasterShelters" },
  { layers: ["playgrounds-circle", "playgrounds-glow"], type: "playgrounds" },
  { layers: ["accessible-park-facilities-circle", "accessible-park-facilities-glow"], type: "accessibleParkFacilities" },
  { layers: ["bicycle-support-circle", "bicycle-support-glow"], type: "bicycleSupport" },
  { layers: ["visitor-centres-circle", "visitor-centres-glow"], type: "visitorCentres" },
  { layers: ["road-congestion-hit"], type: "roadCongestion" },
  // 🚗 國道壅塞（W2）：同樣是「透明加寬命中層」的細線層，緊接省道排在最前段。
  //    兩層地理上不重疊（國道 vs 省道），先後順序對彼此無影響；
  //    收 `-hit` 而非 `-line`／`-glow` —— glow 帶 level!=0 filter，無資料路段點不到。
  { layers: ["freewayCongestion-hit"], type: "freewayCongestion" },
  // 國道看板文字回放（FWY-5）：「路況與施工」上層＋全部看板底層。排在國道車速回放前面（站主 2026-12-03）：
  //   看板點在點擊容錯範圍內就先出看板；沒點到看板（或只命中沒畫出來的零半徑圈）才往下輪到車速線。
  { layers: ["freeway-cms-event", "freeway-cms-dot"], type: "freewayCmsReplay" },
  // 國道車速回放（FWY-1）：門架圓（車流量模式才顯示）排在線前面；線收透明加寬命中層 `-hit`。
  { layers: ["freeway-gantry-volume", "freeway-gantry-hit"], type: "freewayGantryReplay" },
  { layers: ["submarine-cables-line", "submarine-cables-glow"], type: "submarineCable" },
  { layers: ["landing-stations-circle", "landing-stations-glow"], type: "landingStation" },
  { layers: ["internet-exchange-points-circle", "internet-exchange-points-glow"], type: "internetExchangePoint" },
  countrySlot("FR", 1), // 法國國家包（src/countries/fr/）
  { layers: ["osm-communication-sites-circle", "osm-communication-sites-glow"], type: "osmCommunicationSite" },
  { layers: ["ripe-atlas-probes-circle", "ripe-atlas-probes-glow"], type: "ripeAtlasProbe" },
  // 全球格網（z6／z8／z10 同 source）＋ 台灣兩級 PMTiles，各自 fill/line 兩個 layer
  { layers: ["ookla-mobile-global-fill", "ookla-mobile-global-line",
             "ookla-mobile-global-fill-lo", "ookla-mobile-global-line-lo",
             "ookla-tw-z16-mobile-fill", "ookla-tw-z16-mobile-line",
             "ookla-tw-z14-mobile-fill", "ookla-tw-z14-mobile-line"], type: "ooklaMobileGrid" },
  { layers: ["ookla-fixed-global-fill", "ookla-fixed-global-line",
             "ookla-fixed-global-fill-lo", "ookla-fixed-global-line-lo",
             "ookla-tw-z16-fixed-fill", "ookla-tw-z16-fixed-line",
             "ookla-tw-z14-fixed-fill", "ookla-tw-z14-fixed-line"], type: "ooklaFixedGrid" },
  // 🎓 教育：6 個學校點層共用 sourceId `edu-schools`（總覽 + 5 分級 + 偏遠），
  // 全部走同一個 SchoolPanel。校地面 `edu-campus-fill` 是大面積 fill → 排在陣列最末。
  {
    layers: [
      "edu-schools-glow", "edu-schools-circle",
      "edu-schools-elementary", "edu-schools-junior", "edu-schools-senior",
      "edu-schools-university", "edu-schools-special",
      "edu-schools-remote-halo", "edu-schools-remote-dot",
    ],
    type: "school",
  },
  // 🎓 幼托補習 4 個點層（W3）—— 各自獨立的 source，欄位契約也各不相同
  //    （幼兒園／互助教保中心欄位幾乎相同 → panel 共用，但 layerType 分開以便 header 標對）。
  //    ⚠️ 全部是**點層**，必須排在陣列末端的 4 個教育面層（campus / k12 / senior）之前。
  { layers: ["edu-cram-circle"], type: "eduCramSchool" },
  { layers: ["edu-kindergarten-circle"], type: "eduKindergarten" },
  { layers: ["edu-afterschool-circle"], type: "eduAfterschoolCare" },
  { layers: ["edu-mutual-care-circle"], type: "eduMutualCare" },
  // 🎓 大專學生數 bubble：半徑最大可達 22px → 排在上面 4 個小點層**之後**，
  //    否則落在 bubble 內的補習班/幼兒園小點會被整個蓋掉而點不到。
  { layers: ["edu-university-students-bubble"], type: "eduUniversityStudents" },
  { layers: ["convenience-stores-circle", "convenience-stores-glow"], type: "convenienceStore" },
  { layers: ["post-offices-circle", "post-offices-glow"], type: "postOffice" },
  { layers: ["ipost-boxes-circle", "ipost-boxes-glow"], type: "iPostBox" },
  { layers: ["community-centers-circle", "community-centers-glow"], type: "communityCenter" },
  { layers: ["gov-service-offices-circle", "gov-service-offices-glow"], type: "govServiceOffice" },
  { layers: ["gov-service-offices-hro-branch-circle", "gov-service-offices-hro-branch-glow"], type: "householdRegistrationBranch" },
  { layers: ["public-libraries-circle", "public-libraries-glow"], type: "publicLibrary" },
  { layers: ["welfare-centers-circle", "welfare-centers-glow"], type: "welfareCenter" },
  { layers: ["animal-adoption-circle", "animal-adoption-glow"], type: "animalAdoption" },
  { layers: ["animal-shelter-pressure-fill", "animal-shelter-pressure-line"], type: "animalShelterPressure" },
  { layers: ["animal-welfare-points-circle", "animal-welfare-points-glow"], type: "animalWelfarePoints" },
  { layers: ["retail-markets-circle", "retail-markets-glow"], type: "retailMarket" },
  { layers: ["public-toilets-circle", "public-toilets-glow"], type: "publicToilet" },
  // 運動賽事：場館點排在路線前（小範圍優先）
  { layers: ["sports-event-venues-circle"], type: "sportsEventVenue" },
  { layers: ["public-gatherings-circle"], type: "publicGathering" },
  { layers: ["sports-event-routes-line"], type: "sportsEventRoute" },
  { layers: ["weather-stations-circle", "weather-stations-glow"], type: "weatherStation" },
  { layers: ["bike-stations-circle", "bike-stations-glow"], type: "bikeStation" },
  { layers: ["bus-stations-city-circle", "bus-stations-city-glow"], type: "busStation" },
  { layers: ["bus-stations-intercity-circle", "bus-stations-intercity-glow"], type: "busStation" },
  { layers: ["lighthouses-circle", "lighthouses-glow"], type: "lighthouse" },
  { layers: ["energy-power-plants-circle", "energy-power-plants-halo"], type: "powerPlant" },
  { layers: ["energy-power-generation-hit-hit"], type: "powerPlant" },
  { layers: ["energy-substations-ehv-circle", "energy-substations-ehv-halo"], type: "osmSubstation" },
  { layers: ["energy-substations-circle"], type: "osmSubstation" },
  { layers: ["energy-power-lines-core", "energy-power-lines-cable"], type: "osmPowerLine" },
  { layers: ["energy-power-towers-circle"], type: "osmPowerTower" },
  { layers: ["energy-wind-turbines-core", "energy-wind-turbines-halo"], type: "osmWindTurbine" },
  { layers: ["energy-solar-farms-core", "energy-solar-farms-halo"], type: "osmSolarFarm" },
  { layers: ["energy-osm-power-plants-static-core"], type: "osmPowerPlantStatic" },
  { layers: ["energy-offshore-wind-zones-fill", "energy-offshore-wind-zones-line"], type: "offshoreWindZone" },
  { layers: ["energy-island-grid-core"], type: "islandPowerFacility" },
  { layers: ["energy-fossil-fuel-core"], type: "fossilFuelFacility" },
  { layers: ["energy-geothermal-wells-core", "energy-geothermal-wells-halo"], type: "geothermalWell" },
  { layers: ["energy-taipei-re-core"], type: "renewablePermitTaipei" },
  { layers: ["energy-ev-charging-circle"], type: "evCharging" },
  // Phase 8 SSOT 6-layer 共用 powerPlant panel
  { layers: ["energy-fac-primary-circle", "energy-fac-primary-halo"], type: "powerPlant" },
  { layers: ["energy-fac-offshore-fill", "energy-fac-offshore-line"], type: "powerPlant" },
  { layers: ["energy-fac-planned-circle"], type: "powerPlant" },
  { layers: ["energy-fac-historical-circle"], type: "powerPlant" },
  { layers: ["energy-fac-secondary-circle"], type: "powerPlant" },
  { layers: ["energy-fac-osm-supplement-circle"], type: "powerPlant" },
  // 化石燃料 14 layer（Phase B）— layer suffix 對齊 overlayRegistry
  { layers: ["fossil-gas-station-cpc-circle"], type: "gasStationCpc" },
  { layers: ["fossil-gas-station-fpcc-circle"], type: "gasStationFpcc" },
  { layers: ["fossil-gas-station-taisugar-circle"], type: "gasStationTaisugar" },
  { layers: ["fossil-gas-station-other-circle"], type: "gasStationOther" },
  { layers: ["fossil-gas-station-canonical-circle"], type: "gasStationCanonical" },
  { layers: ["fossil-lpg-subpackaging-circle"], type: "lpgSubpackaging" },
  { layers: ["fossil-lpg-retailers-circle"], type: "lpgRetailers" },
  { layers: ["fossil-lng-terminal-circle", "fossil-lng-terminal-halo"], type: "lngTerminal" },
  { layers: ["fossil-pipeline-gas-line"], type: "pipelineGas" },
  { layers: ["fossil-pipeline-oilgas-line"], type: "pipelineOilGas" },
  { layers: ["fossil-industrial-refinery-fill", "fossil-industrial-refinery-outline"], type: "industrialRefinery" },
  { layers: ["fossil-industrial-storage-tank-fill", "fossil-industrial-storage-tank-outline"], type: "industrialStorageTank" },
  { layers: ["fossil-industrial-power-plant-fill", "fossil-industrial-power-plant-outline"], type: "industrialPowerPlant" },
  { layers: ["fossil-coal-terminal-circle", "fossil-coal-terminal-halo"], type: "coalTerminal" },
  // 雲林 POC 覆蓋分析（PMTiles × OSM edge nearest distance）
  { layers: ["coverage-gas-all-line"], type: "gasCoverageAll" },
  { layers: ["coverage-gas-cpc-line"], type: "gasCoverageCpc" },
  { layers: ["coverage-gas-fpcc-line"], type: "gasCoverageFpcc" },
  { layers: ["coverage-gas-taisugar-line"], type: "gasCoverageTaisugar" },
  { layers: ["coverage-ev-island-line"], type: "evIsland" },
  { layers: ["hazard-lightning-core", "hazard-lightning-halo"], type: "lightningStrike" },
  { layers: ["hazard-lightning-cwa-core", "hazard-lightning-cwa-halo"], type: "lightningStrike" },
  countrySlot("JP", 1), // 日本國家包（src/countries/jp/）
  { layers: ["hazard-nuclear-core", "hazard-nuclear-halo"], type: "nuclearStation" },
  // 本土地震（useEarthquakeLayer 的 pre/post 兩態，穩定半徑可點；
  // ripple 動畫圈半徑會瞬時放大到 60~80px+ 且持續變動，納入點擊會蓋過其他層的既有命中範圍，故不收）
  { layers: ["earthquake-post", "earthquake-pre"], type: "earthquakes" },
  // 地震回放：測站點層可點；鄉鎮面量圖是大面積 fill → 排到最後段（見下方 GIS_LAYERS 末尾）
  { layers: ["eq-replay-station-circle"], type: "earthquakeReplayStation" },
  // 全球氣候 GLOBAL CLIMATE
  { layers: ["earthquakes-global-circle"], type: "earthquakeGlobal" },
  // 🌍 世界 WORLD
  // 「同一故事」圈畫在點下面：點蓋在圈上時先開點的 popup（queryRenderedFeatures 依繪製順序）。
  { layers: ["global-events-current-circle", "global-events-story-circle", "global-events-relations-line"], type: "globalEvent" },
  { layers: ["global-maritime-aisstream-circle"], type: "aisstreamVessel" },
  { layers: ["pelyr-vessels-live-point"], type: "pelyrVessel" },
  { layers: ["global-maritime-gfw-circle"], type: "gfwVesselPresence" },
  // grid hook 會把 alpha dominant 的 H 或 H+1 複製到專用 hit source；此處只查它，
  // 因此透明的另一小時絕不會搶 popup。
  { layers: [...GFW_HOURLY_GRID_CLICK_LAYERS], type: "gfwHourlyGrid" },
  // endpoint 永遠先於 line；同 runtime 座標的船隻已在 loader 聚合為完整 popup 清單。
  { layers: [...GFW_V4_TRACK_CLICK_LAYERS, ...GFW_HOURLY_TRACKS_CLICK_LAYERS], type: "gfwHourlyTrack" },
  { layers: ["gfw-dark-vessels-circle"], type: "gfwDarkVessel" },
  { layers: ["world-trash-debris-circle"], type: "worldTrashDebris" },
  ...WORLD_SKI_LINE_CLICKS,
  // 大面積 polygon 排在點層後，避免吃掉同位置的事件／船舶 popup。
  { layers: ["coral-reef-distribution-fill", "coral-reef-distribution-line"], type: "coralReefDistribution" },
  ...WORLD_SKI_FILL_CLICKS,
  countrySlot("JP", 2), // 日本國家包（src/countries/jp/）
  // 土壤液化監測站（owner-only 11 點）：點層，排在面層之前。
  { layers: ["soil-liquefaction-monitoring-sites-circle"], type: "liquefactionMonitoringSites" },
  countrySlot("JP", 3), // 日本國家包（src/countries/jp/）
  // 檢測點優先於承載線；橋梁輪廓是面，排在細線之後，避免先吃掉同位置點擊。
  { layers: ["tainan-bridge-inspections-circle"], type: "tainanBridgeInspections" },
  { layers: ["changhua-traffic-signals-circle"], type: "changhuaTrafficSignals" },
  { layers: ["bss-national-bridge-preview-point"], type: "bssNationalBridgePointsPreview" },
  { layers: ["bss-national-bridge-preview-original-direction-line", "bss-national-bridge-preview-offset-direction-line", "bss-national-bridge-preview-ordinary-route-context", "bss-national-bridge-preview-near-curved-carrier-local-context", "bss-national-bridge-preview-waterway-crossing-context", "bss-national-bridge-preview-multi-near-carrier-waterway-context", "bss-national-bridge-preview-tied-route-consensus-context", "bss-national-bridge-preview-no-waterway-carrier-consensus-context", "bss-national-bridge-preview-no-crossing-nearest-route-context", "bss-national-bridge-preview-stage1-local-direction-candidate"], type: "bssNationalBridgePreview" },
  // 村里面在最底層：橋線先命中；命中村里＝進入目的地視角（useMapInteraction 分流，不換 popup）。
  { layers: ["bridge-resilience-hit", "bridge-resilience-structure", "bridge-resilience-ground", "bridge-resilience-village-fill"], type: "bridgeResilienceTwinCity" },
  // 公車擁擠模擬：時間回放的車點先於路段；路段命中層與線同 filter（沒畫出來的段點不到），回放時隱藏。
  { layers: ["bus-crowding-sim-veh-circle", "bus-crowding-sim-veh-arrow"], type: "busCrowdingSimVehicle" },
  { layers: ["bus-crowding-sim-hit"], type: "busCrowdingSim" },
  { layers: ["taipei-road-tunnels-circle"], type: "taipeiRoadTunnels" },
  { layers: ["tainan-road-tunnels-circle"], type: "tainanRoadTunnels" },
  { layers: ["official-bridges-hsinchu-line", "official-bridges-hsinchu-coincident-endpoints"], type: "officialBridgesHsinchu" },
  { layers: ["osm-bridge-carriers-line"], type: "osmBridgeCarriers" },
  { layers: ["official-bridges-new-taipei-line", "official-bridges-new-taipei-coincident-endpoints"], type: "officialBridgesNewTaipei" },
  { layers: ["bridge-comparison-new-taipei-line", "bridge-comparison-new-taipei-coincident-endpoints"], type: "bridgeComparisonNewTaipei" },
  { layers: ["osm-bridge-footprints-fill", "osm-bridge-footprints-outline"], type: "osmBridgeFootprints" },
  // Allen 覆蓋面排在日本點與線之後，避免攔截細目標的 popup。
  { layers: ["allen-coral-atlas-benthic-fill", "allen-coral-atlas-geomorphic-fill"], type: "allenCoralAtlas" },
  countrySlot("JP", 4), // 日本國家包（src/countries/jp/）
  // 450m 旅宿密度格比人口 1km 網格更細，必須先命中；1.5km 密度格則排在人口網格後。
  { layers: ["jp-accommodation-density-450-fill", "jp-accommodation-density-450-outline"], type: "jpAccommodationDensity" },
  countrySlot("JP", 5), // 日本國家包（src/countries/jp/）
  { layers: ["jp-accommodation-density-1500-fill", "jp-accommodation-density-1500-outline"], type: "jpAccommodationDensity" },
  countrySlot("JP", 6), // 日本國家包（src/countries/jp/）
  countrySlot("GB", 1), // 英國國家包（src/countries/gb/）
  countrySlot("KR", 1), // 南韓國家包（src/countries/kr/）
  countrySlot("CA", 1), // 加拿大國家包（src/countries/ca/）
  countrySlot("KR", 2), // 南韓國家包（src/countries/kr/）
  countrySlot("CA", 2), // 加拿大國家包（src/countries/ca/）
  countrySlot("IE", 1), // 愛爾蘭國家包（src/countries/ie/）
  countrySlot("PH", 1), // 菲律賓國家包（src/countries/ph/）
  countrySlot("VN", 1), // 越南國家包（src/countries/vn/）
  countrySlot("TH", 1), // 泰國國家包（src/countries/th/）
  countrySlot("ID", 1), // 印尼國家包（src/countries/id/）
  // 美國（2026-11-25 第 0–1 波）：點、線在前，面（人口、行政界）最後
  { layers: ["us-schools-circle"], type: "usSchools" },
  { layers: ["us-childcare-circle"], type: "usChildcare" },
  { layers: ["us-long-term-care-circle"], type: "usLongTermCare" },
  { layers: ["us-hospitals-circle"], type: "usHospitals" },
  { layers: ["us-health-centers-circle"], type: "usHealthCenters" },
  { layers: ["us-hiv-care-circle"], type: "usHivCare" },
  { layers: ["us-shelters-circle"], type: "usShelters" },
  { layers: ["us-police-circle"], type: "usPolice" },
  { layers: ["us-fire-stations-circle"], type: "usFireStations" },
  { layers: ["us-snap-retailers-circle"], type: "usSnapRetailers" },
  { layers: ["us-prisons-circle", "us-courthouses-circle", "us-prison-areas-fill"], type: "usCourtsPrisons" },
  { layers: ["us-border-crossings-circle"], type: "usBorderCrossings" },
  { layers: ["us-place-names-circle"], type: "usPlaceNames" },
  { layers: ["us-bikeshare-circle"], type: "usBikeshare" },
  { layers: ["us-fatal-crashes-circle"], type: "usFatalCrashes" },
  { layers: ["us-grade-crossings-circle"], type: "usGradeCrossings" },
  { layers: ["us-bridges-circle"], type: "usBridges" },
  { layers: ["us-wastewater-wwtp-circle", "us-wastewater-cso-circle"], type: "usWastewater" },
  { layers: ["us-monitoring-stations-circle"], type: "usMonitoringStations" },
  { layers: ["us-dams-circle"], type: "usDams" },
  { layers: ["us-sports-facilities-circle"], type: "usSportsFacilities" },
  { layers: ["us-beach-stations-circle"], type: "usBeachStations" },
  { layers: ["us-landfills-circle"], type: "usLandfills" },
  { layers: ["us-weather-stations-circle"], type: "usWeatherStations" },
  { layers: ["us-air-quality-stations-circle"], type: "usAirQualityStations" },
  { layers: ["us-forest-recreation-sites-circle"], type: "usForestRecreationSites" },
  { layers: ["us-superfund-points-circle", "us-superfund-noboundary-circle", "us-superfund-fill"], type: "usSuperfundSites" },
  { layers: ["us-historic-places-circle"], type: "usHistoricPlaces" },
  { layers: ["us-lodging-circle"], type: "usLodging" },
  { layers: ["us-energy-star-hotels-circle"], type: "usEnergyStarHotels" },
  { layers: ["us-fast-food-circle", "us-restaurants-circle"], type: "usRestaurants" },
  { layers: ["us-bakery-others-circle", "us-cafes-bars-circle"], type: "usCafesBars" },
  { layers: ["us-public-services-circle"], type: "usPublicServices" },
  { layers: ["us-financial-points-circle"], type: "usFinancialPoints" },
  { layers: ["us-antenna-structures-circle"], type: "usAntennaStructures" },
  { layers: ["us-places-of-worship-circle"], type: "usPlacesOfWorship" },
  { layers: ["us-funeral-services-circle"], type: "usFuneralServices" },
  { layers: ["us-microplastics-circle"], type: "usMicroplastics" },
  { layers: ["us-pollution-incidents-circle"], type: "usPollutionIncidents" },
  { layers: ["us-coastal-survey-sites-circle"], type: "usCoastalSurveySites" },
  { layers: ["us-artificial-reefs-circle"], type: "usArtificialReefs" },
  { layers: ["us-tri-manufacturing-circle"], type: "usTriManufacturing" },
  { layers: ["us-slaughterhouses-circle"], type: "usSlaughterhouses" },
  { layers: ["us-animal-services-circle"], type: "usAnimalServices" },
  { layers: ["us-stations-circle"], type: "usStations" },
  { layers: ["us-hubs-circle"], type: "usTransportHubs" },
  { layers: ["us-power-plants-circle"], type: "usPowerPlants" },
  { layers: ["us-oil-gas-facilities-circle", "us-oil-gas-wells-circle", "us-oil-gas-pipelines-line"], type: "usOilGas" },
  { layers: ["us-state-wells-circle"], type: "usStateWells" },
  { layers: ["us-wind-turbines-circle", "us-solar-circle", "us-solar-fill"], type: "usRenewables" },
  { layers: ["us-fuel-stations-circle"], type: "usFuelStations" },
  { layers: ["us-aton-major-lights-circle", "us-aton-lights-circle", "us-aton-lighted-buoys-circle", "us-aton-buoys-circle", "us-aton-marks-circle"], type: "usNavAids" },
  { layers: ["us-ocean-stations-circle"], type: "usOceanStations" },
  { layers: ["us-ferry-routes-line"], type: "usFerryRoutes" },
  { layers: ["us-amtrak-routes-line"], type: "usAmtrakRoutes" },
  { layers: ["us-airspace-fill"], type: "usAirspace" },
  { layers: ["us-rail-lines-line"], type: "usRailLines" },
  { layers: ["us-highways-line"], type: "usHighways" },
  { layers: ["us-power-substations-circle", "us-power-lines-line"], type: "usPowerGrid" },
  { layers: ["us-tornado-tracks-line"], type: "usTornadoTracks" },
  { layers: ["us-faults-line"], type: "usFaults" },
  { layers: ["us-primary-secondary-roads-line"], type: "usPrimarySecondaryRoads" },
  { layers: ["us-cemeteries-circle", "us-cemeteries-fill"], type: "usCemeteries" },
  { layers: ["us-wildfire-fill"], type: "usWildfirePerimeters" },
  { layers: ["us-parks-fill"], type: "usParks" },
  { layers: ["us-uas-ceiling-fill"], type: "usUasFacilityMap" },
  { layers: ["us-forest-roads-line"], type: "usForestRoads" },
  { layers: ["us-critical-habitat-fill"], type: "usCriticalHabitat" },
  { layers: ["us-roadless-areas-fill"], type: "usRoadlessAreas" },
  { layers: ["us-protected-areas-fill"], type: "usProtectedAreas" },
  { layers: ["us-national-forests-fill"], type: "usNationalForests" },
  { layers: ["us-opportunity-zones-fill"], type: "usOpportunityZones" },
  { layers: ["us-qualified-tracts-fill"], type: "usQualifiedTracts" },
  { layers: ["us-scenic-byways-line"], type: "usScenicByways" },
  { layers: ["us-culture-venues-circle"], type: "usCultureVenues" },
  { layers: ["us-attractions-circle"], type: "usAttractions" },
  { layers: ["us-marine-protected-fill"], type: "usMarineProtected" },
  { layers: ["us-coastal-zone-fill"], type: "usCoastalZone" },
  { layers: ["us-campuses-fill"], type: "usCampuses" },
  { layers: ["us-tribal-areas-fill"], type: "usTribalAreas" },
  { layers: ["us-urban-areas-fill"], type: "usUrbanAreas" },
  { layers: ["us-school-districts-fill"], type: "usSchoolDistricts" },
  { layers: ["us-topo-large-fill", "us-topo-small-fill"], type: "usTopoIndex" },
  { layers: ["us-legis-congress-fill", "us-legis-upper-fill", "us-legis-lower-fill"], type: "usLegislativeDistricts" },
  { layers: ["us-county-socio-fill"], type: "usCountySocioeconomic" },
  { layers: ["us-county-housing-fill"], type: "usCountyHousing" },
  { layers: ["us-species-observations-fill"], type: "usSpeciesObservations" },
  { layers: ["us-county-business-fill"], type: "usCountyBusiness" },
  { layers: ["us-county-livestock-fill"], type: "usCountyLivestock" },
  { layers: ["us-county-risk-fill"], type: "usCountyRisk" },
  { layers: ["us-nibrs-county-fill"], type: "usNibrsCounty" },
  { layers: ["us-president-fill"], type: "usPresident2024" },
  { layers: ["us-population-tract-fill", "us-population-county-fill", "us-population-state-fill"], type: "usPopulation" },
  { layers: ["us-admin-county-fill", "us-admin-state-fill"], type: "usAdminBoundaries" },
  countrySlot("NO", 1), // 挪威國家包（src/countries/no/）
  countrySlot("EE", 1), // 愛沙尼亞國家包（src/countries/ee/）
  countrySlot("NL", 1), // 荷蘭國家包（src/countries/nl/）
  countrySlot("CH", 1), // 瑞士國家包（src/countries/ch/）
  countrySlot("LU", 1), // 盧森堡國家包（src/countries/lu/）
  countrySlot("AT", 1), // 奧地利國家包（src/countries/at/）
  countrySlot("FI", 1), // 芬蘭國家包（src/countries/fi/）
  countrySlot("DK", 1), // 丹麥國家包（src/countries/dk/）
  countrySlot("MT", 1), // 馬爾他國家包（src/countries/mt/）
  countrySlot("SG", 1), // 新加坡國家包（src/countries/sg/）
  countrySlot("KH", 1), // 柬埔寨國家包（src/countries/kh/）
  countrySlot("TL", 1), // 東帝汶國家包（src/countries/tl/）
  countrySlot("BN", 1), // 汶萊國家包（src/countries/bn/）
  countrySlot("MY", 1), // 馬來西亞國家包（src/countries/my/）
  countrySlot("IN", 1), // 印度國家包（src/countries/in/）
  countrySlot("LA", 1), // 寮國國家包（src/countries/la/）
  countrySlot("MO", 1), // 澳門國家包（src/countries/mo/）
  countrySlot("HK", 1), // 香港國家包（src/countries/hk/）
  // 美國屬地（2026-11-25 波多黎各、關島第 0–1 波）：點、線在前，人口面、行政界最後
  { layers: ["pr-transit-stops-circle"], type: "prTransitStops" },
  { layers: ["pr-transport-hubs-circle"], type: "prTransportHubs" },
  { layers: ["pr-power-plants-circle", "pr-power-plants-fill"], type: "prPowerPlants" },
  { layers: ["pr-renewables-circle", "pr-renewables-fill"], type: "prRenewables" },
  { layers: ["pr-fuel-stations-circle"], type: "prFuelStations" },
  { layers: ["pr-petroleum-circle"], type: "prPetroleum" },
  { layers: ["pr-power-substations-circle", "pr-power-lines-line", "pr-power-substations-fill"], type: "prPowerGrid" },
  { layers: ["pr-major-roads-line"], type: "prMajorRoads" },
  { layers: ["pr-schools-circle", "pr-childcare-circle", "pr-campuses-circle", "pr-campuses-fill"], type: "prSchools" },
  { layers: ["pr-medical-circle"], type: "prMedical" },
  { layers: ["pr-care-facilities-circle"], type: "prCareFacilities" },
  { layers: ["pr-fire-ems-circle"], type: "prFireEms" },
  { layers: ["pr-courts-circle", "pr-police-circle"], type: "prPoliceJustice" },
  { layers: ["pr-place-names-circle"], type: "prPlaceNames" },
  { layers: ["pr-shelters-circle"], type: "prShelters" },
  { layers: ["pr-tsunami-sirens-circle", "pr-tsunami-zones-fill"], type: "prTsunamiWarning" },
  { layers: ["pr-traffic-volume-circle"], type: "prTrafficVolume" },
  { layers: ["pr-fatal-crashes-circle"], type: "prFatalCrashes" },
  { layers: ["pr-bridges-circle"], type: "prBridges" },
  { layers: ["pr-road-facilities-circle"], type: "prRoadFacilities" },
  { layers: ["pr-storm-events-circle"], type: "prStormEvents" },
  { layers: ["pr-earthquakes-circle"], type: "prEarthquakes" },
  { layers: ["pr-hurricane-tracks-line"], type: "prHurricaneTracks" },
  { layers: ["pr-all-roads-main-line", "pr-all-roads-local-line"], type: "prAllRoads" },
  { layers: ["pr-contours-line"], type: "prContours" },
  { layers: ["pr-buildings-fill", "pr-building-density-fill"], type: "prBuildings" },
  { layers: ["pr-wildfire-circle", "pr-wildfire-fill"], type: "prWildfirePerimeters" },
  { layers: ["pr-marine-reefs-circle", "pr-marine-protected-fill", "pr-marine-protected-line", "pr-marine-czm-line"], type: "prMarineProtected" },
  { layers: ["pr-uas-fill", "pr-uas-line"], type: "prUasFacilityMap" },
  { layers: ["pr-urban-areas-circle", "pr-urban-areas-line", "pr-urban-areas-fill"], type: "prUrbanAreas" },
  { layers: ["pr-topo-index-fill", "pr-topo-index-line"], type: "prTopoIndex" },
  { layers: ["pr-legislative-sldu-line", "pr-legislative-sldl-line", "pr-legislative-cd-line", "pr-legislative-sldu-fill"], type: "prLegislativeDistricts" },
  { layers: ["pr-socioeconomic-municipio-fill", "pr-socioeconomic-tract-fill"], type: "prSocioeconomic" },
  { layers: ["pr-governor-2024-fill"], type: "prGovernor2024" },
  { layers: ["pr-crime-stats-fill"], type: "prCrimeStats" },
  { layers: ["pr-landslide-susceptibility-fill"], type: "prLandslideSusceptibility" },
  { layers: ["pr-risk-index-fill"], type: "prRiskIndex" },
  { layers: ["pr-fema-history-fill"], type: "prFemaHistory" },
  { layers: ["pr-wastewater-circle"], type: "prWastewater" },
  { layers: ["pr-monitoring-stations-circle"], type: "prMonitoringStations" },
  { layers: ["pr-dams-circle"], type: "prDams" },
  { layers: ["pr-beach-stations-circle"], type: "prBeachStations" },
  { layers: ["pr-weather-stations-circle"], type: "prWeatherStations" },
  { layers: ["pr-air-quality-circle"], type: "prAirQualityStations" },
  { layers: ["pr-superfund-circle", "pr-superfund-line", "pr-superfund-fill"], type: "prSuperfundSites" },
  { layers: ["pr-landfills-circle"], type: "prLandfills" },
  { layers: ["pr-recycling-circle"], type: "prRecyclingPoints" },
  { layers: ["pr-sports-facilities-circle"], type: "prSportsFacilities" },
  { layers: ["pr-parks-circle", "pr-parks-line", "pr-parks-fill"], type: "prParks" },
  { layers: ["pr-cemeteries-circle", "pr-cemeteries-fill"], type: "prCemeteries" },
  { layers: ["pr-funeral-services-circle"], type: "prFuneralServices" },
  { layers: ["pr-forest-recreation-circle"], type: "prForestRecreationSites" },
  { layers: ["pr-roadless-circle", "pr-roadless-line", "pr-roadless-fill"], type: "prRoadlessAreas" },
  { layers: ["pr-culture-venues-circle"], type: "prCultureVenues" },
  { layers: ["pr-historic-places-circle"], type: "prHistoricPlaces" },
  { layers: ["pr-attractions-circle"], type: "prAttractions" },
  { layers: ["pr-lodging-circle"], type: "prLodging" },
  { layers: ["pr-food-restaurants-circle", "pr-food-cafes-circle"], type: "prFoodPlaces" },
  { layers: ["pr-places-of-worship-circle"], type: "prPlacesOfWorship" },
  { layers: ["pr-financial-points-circle"], type: "prFinancialPoints" },
  { layers: ["pr-public-services-circle"], type: "prPublicServices" },
  { layers: ["pr-broadcast-stations-circle", "pr-broadcast-towers-circle"], type: "prBroadcastAntennas" },
  { layers: ["pr-pollution-incidents-circle"], type: "prPollutionIncidents" },
  { layers: ["pr-microplastics-circle"], type: "prMicroplastics" },
  { layers: ["pr-coastal-survey-circle"], type: "prCoastalSurveySites" },
  { layers: ["pr-marine-stations-circle"], type: "prMarineStations" },
  { layers: ["pr-tri-manufacturing-circle"], type: "prTriManufacturing" },
  { layers: ["pr-agri-points-circle"], type: "prAgriPoints" },
  { layers: ["pr-animal-services-circle"], type: "prAnimalServices" },
  { layers: ["pr-watersheds-line", "pr-watersheds-fill"], type: "prWatersheds" },
  { layers: ["pr-wetlands-fill"], type: "prWetlands" },
  { layers: ["pr-opportunity-zones-line", "pr-opportunity-zones-fill", "pr-qualified-tracts-line", "pr-qualified-tracts-fill"], type: "prPolicyZones" },
  { layers: ["pr-species-observations-fill"], type: "prSpeciesObservations" },
  { layers: ["pr-drought-fill"], type: "prDroughtMonitor" },
  { layers: ["pr-critical-habitat-circle", "pr-critical-habitat-line", "pr-critical-habitat-fill"], type: "prCriticalHabitat" },
  { layers: ["pr-protected-areas-circle", "pr-protected-areas-line", "pr-protected-areas-fill"], type: "prProtectedAreas" },
  { layers: ["pr-water-service-circle", "pr-water-service-line", "pr-water-service-fill"], type: "prWaterServiceAreas" },
  { layers: ["pr-national-forests-circle", "pr-national-forests-line", "pr-national-forests-fill"], type: "prNationalForests" },
  { layers: ["pr-county-business-fill"], type: "prCountyBusiness" },
  { layers: ["pr-population-barrio-fill", "pr-population-municipio-fill"], type: "prPopulation" },
  { layers: ["pr-admin-barrio-fill", "pr-admin-municipio-fill", "pr-admin-territory-fill"], type: "prAdminBoundaries" },
  { layers: ["gu-transit-stops-circle"], type: "guTransitStops" },
  { layers: ["gu-transport-hubs-circle"], type: "guTransportHubs" },
  { layers: ["gu-power-plants-circle", "gu-power-plants-fill"], type: "guPowerPlants" },
  { layers: ["gu-renewables-circle", "gu-renewables-fill"], type: "guRenewables" },
  { layers: ["gu-fuel-stations-circle"], type: "guFuelStations" },
  { layers: ["gu-petroleum-circle", "gu-petroleum-pipelines-line", "gu-petroleum-fill"], type: "guPetroleum" },
  { layers: ["gu-power-substations-circle", "gu-power-lines-line", "gu-power-lines-ug-line", "gu-power-substations-fill"], type: "guPowerGrid" },
  { layers: ["gu-major-roads-line"], type: "guMajorRoads" },
  { layers: ["gu-schools-circle", "gu-campuses-circle", "gu-campuses-fill"], type: "guSchools" },
  { layers: ["gu-medical-circle"], type: "guMedical" },
  { layers: ["gu-care-facilities-circle"], type: "guCareFacilities" },
  { layers: ["gu-fire-ems-circle"], type: "guFireEms" },
  { layers: ["gu-courts-circle", "gu-police-circle"], type: "guPoliceJustice" },
  { layers: ["gu-federal-agencies-circle"], type: "guFederalAgencies" },
  { layers: ["gu-place-names-circle"], type: "guPlaceNames" },
  { layers: ["gu-tsunami-assembly-circle", "gu-tsunami-zones-fill"], type: "guTsunamiWarning" },
  { layers: ["gu-land-use-applications-circle"], type: "guLandUseApplications" },
  { layers: ["gu-road-facilities-circle"], type: "guRoadFacilities" },
  { layers: ["gu-earthquakes-circle"], type: "guEarthquakes" },
  { layers: ["gu-bridges-line"], type: "guBridges" },
  { layers: ["gu-all-roads-main-line", "gu-all-roads-local-line"], type: "guAllRoads" },
  { layers: ["gu-contours-line"], type: "guContours" },
  { layers: ["gu-buildings-fill", "gu-building-density-fill"], type: "guBuildings" },
  { layers: ["gu-wildfire-circle", "gu-wildfire-fill"], type: "guWildfirePerimeters" },
  { layers: ["gu-chamorro-land-trust-circle", "gu-chamorro-land-trust-fill"], type: "guChamorroLandTrust" },
  { layers: ["gu-uas-fill", "gu-uas-line"], type: "guUasFacilityMap" },
  { layers: ["gu-liquefaction-fill"], type: "guLiquefaction" },
  { layers: ["gu-landslide-fill"], type: "guLandslide" },
  { layers: ["gu-urban-areas-circle", "gu-urban-areas-line", "gu-urban-areas-fill"], type: "guUrbanAreas" },
  { layers: ["gu-topo-index-fill", "gu-topo-index-line"], type: "guTopoIndex" },
  { layers: ["gu-legislative-cd-line"], type: "guLegislativeDistricts" },
  { layers: ["gu-socioeconomic-village-fill"], type: "guSocioeconomic" },
  { layers: ["gu-assessed-value-fill"], type: "guAssessedValue" },
  { layers: ["gu-risk-index-fill"], type: "guRiskIndex" },
  { layers: ["gu-wastewater-circle"], type: "guWastewater" },
  { layers: ["gu-monitoring-stations-circle"], type: "guMonitoringStations" },
  { layers: ["gu-water-quality-stations-circle"], type: "guWaterQualityStations" },
  { layers: ["gu-dams-circle"], type: "guDams" },
  { layers: ["gu-shore-protection-circle", "gu-shore-protection-line", "gu-shore-protection-fill"], type: "guShoreProtection" },
  { layers: ["gu-beach-stations-circle"], type: "guBeachStations" },
  { layers: ["gu-weather-stations-circle"], type: "guWeatherStations" },
  { layers: ["gu-airport-noise-line", "gu-airport-noise-fill"], type: "guAirportNoise" },
  { layers: ["gu-superfund-circle", "gu-superfund-line", "gu-superfund-fill"], type: "guSuperfundSites" },
  { layers: ["gu-landfills-circle"], type: "guLandfills" },
  { layers: ["gu-sports-facilities-circle"], type: "guSportsFacilities" },
  { layers: ["gu-parks-circle", "gu-parks-line", "gu-parks-fill"], type: "guParks" },
  { layers: ["gu-cemeteries-circle"], type: "guCemeteries" },
  { layers: ["gu-funeral-services-circle"], type: "guFuneralServices" },
  { layers: ["gu-culture-venues-circle"], type: "guCultureVenues" },
  { layers: ["gu-historic-places-circle"], type: "guHistoricPlaces" },
  { layers: ["gu-attractions-circle"], type: "guAttractions" },
  { layers: ["gu-lodging-circle"], type: "guLodging" },
  { layers: ["gu-food-restaurants-circle", "gu-food-cafes-circle"], type: "guFoodPlaces" },
  { layers: ["gu-places-of-worship-circle"], type: "guPlacesOfWorship" },
  { layers: ["gu-financial-points-circle"], type: "guFinancialPoints" },
  { layers: ["gu-public-services-circle"], type: "guPublicServices" },
  { layers: ["gu-broadcast-stations-circle", "gu-broadcast-towers-circle"], type: "guBroadcastAntennas" },
  { layers: ["gu-pollution-incidents-circle"], type: "guPollutionIncidents" },
  { layers: ["gu-coastal-survey-circle"], type: "guCoastalSurveySites" },
  { layers: ["gu-marine-stations-circle"], type: "guMarineStations" },
  { layers: ["gu-tri-manufacturing-circle"], type: "guTriManufacturing" },
  { layers: ["gu-animal-services-circle"], type: "guAnimalServices" },
  { layers: ["gu-marine-protected-fill", "gu-marine-protected-line", "gu-marine-czm-line"], type: "guMarineProtected" },
  { layers: ["gu-watersheds-streams-line", "gu-watersheds-line", "gu-watersheds-fill"], type: "guWatersheds" },
  { layers: ["gu-wetlands-fill"], type: "guWetlands" },
  { layers: ["gu-soil-types-fill"], type: "guSoilTypes" },
  { layers: ["gu-zoning-line", "gu-zoning-fill"], type: "guZoning" },
  { layers: ["gu-opportunity-zones-line", "gu-opportunity-zones-fill"], type: "guPolicyZones" },
  { layers: ["gu-species-observations-fill"], type: "guSpeciesObservations" },
  { layers: ["gu-critical-habitat-circle", "gu-critical-habitat-line", "gu-critical-habitat-fill"], type: "guCriticalHabitat" },
  { layers: ["gu-protected-areas-circle", "gu-conservation-areas-circle", "gu-protected-areas-line", "gu-protected-areas-fill", "gu-conservation-areas-fill"], type: "guProtectedAreas" },
  { layers: ["gu-forest-inventory-circle", "gu-forest-inventory-line", "gu-forest-inventory-fill"], type: "guForestInventoryAreas" },
  { layers: ["gu-water-service-circle", "gu-water-service-line", "gu-water-service-fill"], type: "guWaterServiceAreas" },
  { layers: ["gu-military-areas-circle", "gu-military-areas-line", "gu-military-areas-fill"], type: "guMilitaryAreas" },
  { layers: ["gu-population-blockgroup-fill", "gu-population-village-fill"], type: "guPopulation" },
  { layers: ["gu-admin-village-fill", "gu-admin-territory-fill"], type: "guAdminBoundaries" },
  countrySlot("VN", 2), // 越南國家包（src/countries/vn/）
  countrySlot("CN", 1), // 中國國家包（src/countries/cn/）
  countrySlot("JP", 7), // 日本國家包（src/countries/jp/）
  { layers: ["typhoon-agency-forecasts-points", "typhoon-agency-forecasts-line"], type: "typhoonAgencyForecast" },
  { layers: ["typhoon-tracks-current-ring", "typhoon-tracks-current-dot", "typhoon-tracks-points", "typhoon-tracks-radii-fill"], type: "typhoonTrack" },
  { layers: ["port-centroids-point-core", "port-centroids-point-glow"], type: "port" },
  { layers: ["airport-centroids-point-core", "airport-centroids-point-glow"], type: "airport" },
  { layers: ["port-polygons-fill", "port-polygons-line", "port-polygons-glow-1", "port-polygons-glow-2"], type: "port" },
  { layers: ["airport-boundaries-fill", "airport-boundaries-line", "airport-boundaries-glow-1", "airport-boundaries-glow-2"], type: "airport" },
  { layers: ["cctv-circle", "cctv-glow"], type: "cctv" },
  { layers: ["etc-gantry-circle", "etc-gantry-glow"], type: "etcGantry" },
  { layers: ["service-area-circle", "service-area-glow"], type: "serviceArea" },
  { layers: ["service-area-polygon-fill", "service-area-polygon-line"], type: "serviceAreaPolygon" },
  { layers: ["taxi-stand-circle", "taxi-stand-glow"], type: "taxiStand" },
  {
    layers: [
      "station-polygon-centroids-thsr-point-core", "station-polygon-centroids-thsr-point-glow",
      "station-polygon-centroids-tra-point-core", "station-polygon-centroids-tra-point-glow",
    ],
    type: "railStation",
  },
  { layers: ["station-points-tra-overview-point-core", "station-points-tra-overview-point-glow"], type: "railStation" },
  { layers: ["station-points-metro-overview-point-core", "station-points-metro-overview-point-glow"], type: "railStation" },
  { layers: ["station-points-tra-pt-fill", "station-points-tra-pt-glow-1", "station-points-tra-pt-glow-2"], type: "railStation" },
  // 「實際範圍」模式 z<10 仍以點顯示（metro-lowzoom-core），同樣要能點開站點 popup。
  { layers: ["station-points-metro-pt-fill", "station-points-metro-pt-glow-1", "station-points-metro-pt-glow-2", "station-points-metro-lowzoom-core"], type: "railStation" },
  { layers: ["active-faults-fill", "active-faults-line", "active-faults-glow"], type: "activeFault" },
  { layers: ["fire-events-layer"], type: "fireEvent" },
  { layers: ["fire-latest-layer"], type: "fireEvent" },
  { layers: ["waste-cleaning-squads-core", "waste-cleaning-squads-glow"], type: "wasteCleaningSquad" },
  { layers: ["fire-stations-circle", "fire-stations-glow"], type: "fireStation" },
  { layers: ["fire-hydrants-circle", "fire-hydrants-glow"], type: "fireHydrant" },
  { layers: ["livestock-farms-pig", "livestock-farms-chicken", "livestock-farms-cattle", "livestock-farms-duck", "livestock-farms-goose", "livestock-farms-sheep", "livestock-farms-other"], type: "livestockFarm" },
  { layers: ["livestock-slaughter-circle"], type: "livestockSlaughter" },
  { layers: ["livestock-feed-circle"], type: "livestockFeed" },
  { layers: ["livestock-market-circle"], type: "livestockMarket" },
  { layers: ["aquaculture-ponds-fill", "aquaculture-ponds-line"], type: "aquaculturePonds" },
  { layers: ["aquaculture-zone-fill", "aquaculture-zone-line"], type: "aquacultureZone" },
  { layers: ["aquaculture-cage-net-fill", "aquaculture-cage-net-line"], type: "aquacultureCageNet" },
  { layers: ["aquaculture-water-satellite-fill", "aquaculture-water-satellite-line"], type: "aquacultureWaterSatellite" },
  { layers: ["aquaculture-water-satellite-moa-fill", "aquaculture-water-satellite-moa-line"], type: "aquacultureWaterSatelliteMoa" },
  { layers: ["aquaculture-water-satellite-union-fill", "aquaculture-water-satellite-union-line"], type: "aquacultureWaterUnion" },
  { layers: ["aquaculture-integrated-fill", "aquaculture-integrated-line"], type: "aquacultureIntegrated" },
  { layers: ["street-trees-taipei-diff-circle"], type: "streetTreesTaipeiDiff" },
  { layers: ["protected-trees-national-circle"], type: "protectedTreesNational" },
  { layers: ["riverside-trees-taipei-circle"], type: "riversideTreesTaipei" },
  { layers: ["canopy-giants-circle"], type: "canopyGiants" },
  { layers: ["parks-taipei-circle"], type: "parksTaipei" },
  { layers: ["street-trees-taipei-3epoch-circle"], type: "streetTreesTaipei3epoch" },
  { layers: ["street-trees-national-circle"], type: "streetTreesNational" },
  { layers: ["tree-pits-taipei-fill", "tree-pits-taipei-line"], type: "treePitsTaipei" },
  { layers: ["buildings-gba-fill", "buildings-gba-extrusion"], type: "buildingsGba" },
  countrySlot("JP", 8), // 日本國家包（src/countries/jp/）
  // 網格背景層：細（總市值 150m/450m/1.5km）排前、粗（500m 都市紋理）排後 —— first-hit-wins。
  // 三個尺度的 layer id 都收（同時只有一個 visible，隱形的不會被 query 命中）；
  // 每尺度兩個 sublayer 都收（3D 模式看到的是 extrusion 側面，點它才要能開 popup，同 buildingsGba）
  { layers: [
    "property-value-grid-150-fill", "property-value-grid-150-extrusion",
    "property-value-grid-450-fill", "property-value-grid-450-extrusion",
    "property-value-grid-1500-fill", "property-value-grid-1500-extrusion",
  ], type: "propertyValueGrid" },
  { layers: [
    "property-value-admin-county-fill", "property-value-admin-county-line",
    "property-value-admin-township-fill", "property-value-admin-township-line",
  ], type: "propertyValueAdmin" },
  { layers: ["urban-form-grid-fill"], type: "urbanFormGrid" },
  { layers: ["urban-zoning-taipei-fill"], type: "urbanZoningTaipei" },
  { layers: ["urban-zoning-newtaipei-fill"], type: "urbanZoningNewTaipei" },
  // 非都市分區覆蓋全台山區與農地（68,220 面）→ 排在兩層都計分區之後，免得擋掉都市內的點選
  { layers: ["non-urban-zoning-fill"], type: "nonUrbanZoning" },
  { layers: ["sports-venues-school", "sports-venues-public-other", "sports-venues-private", "sports-venues-park", "sports-venues-center"], type: "sportsVenue" },
  { layers: ["culture-facilities-circle"], type: "culturalFacilities" },
  { layers: ["culture-museums-circle"], type: "culturalMuseums" },
  { layers: ["culture-events-circle"], type: "artsEvents" },
  { layers: ["culture-venues-circle"], type: "performingVenues" },
  // 🛕 宗教 Religion 6 layer（小集合優先；temples 19,201 最密排最後）
  { layers: ["religion-top100-circle", "religion-top100-glow"], type: "religionTop100" },
  { layers: ["religion-foundations-circle"], type: "religionFoundations" },
  { layers: ["religion-ancestral-halls-circle"], type: "religionAncestralHalls" },
  { layers: ["religion-other-worship-circle"], type: "religionOtherWorship" },
  { layers: ["religion-churches-circle"], type: "religionChurches" },
  { layers: ["religion-temples-circle"], type: "religionTemples" },
  // ⚰️ 殯葬 Funeral 5 layer（點層優先；三個面層置末，density 覆蓋全台故排最後）
  { layers: ["funeral-facilities-circle"], type: "funeralFacilities" },
  { layers: ["funeral-operators-circle"], type: "funeralOperators" },
  // 🤝 社福長照 9 層（點層，first-hit-wins 下排在面層之前即可；9 層彼此不重疊）
  { layers: ["welfare-mental-health-circle"], type: "welfareMentalHealth" },
  { layers: ["welfare-gov-offices-circle"], type: "welfareGovOffices" },
  { layers: ["welfare-disability-circle"], type: "welfareDisability" },
  { layers: ["welfare-social-work-orgs-circle"], type: "welfareSocialWorkOrgs" },
  { layers: ["welfare-elderly-homes-circle"], type: "welfareElderlyHomes" },
  { layers: ["welfare-child-services-circle"], type: "welfareChildServices" },
  { layers: ["welfare-childcare-circle"], type: "welfareChildcare" },
  { layers: ["welfare-nursing-homes-circle"], type: "welfareNursingHomes" },
  { layers: ["welfare-ltc-institutions-circle"], type: "welfareLtcInstitutions" },
  { layers: ["cemetery-zoning-fill"], type: "cemeteryZoning" },
  { layers: ["cemetery-osm-fill"], type: "cemeteryOsm" },
  // 🧳 觀光 Tourism 12 layer（點層優先；面層 hot-spring-zones / scenic-areas 置末避免大面積擋點）
  { layers: ["tour-attractions-circle", "tour-attractions-glow"], type: "tourAttractions" },
  { layers: ["tour-hot-springs-circle", "tour-hot-springs-glow"], type: "tourHotSprings" },
  { layers: ["tour-heritage-circle", "tour-heritage-glow"], type: "tourHeritage" },
  { layers: ["tour-service-sites-circle", "tour-service-sites-glow"], type: "tourServiceSites" },
  { layers: ["tour-visitor-stats-circle", "tour-visitor-stats-glow"], type: "tourVisitorStats" },
  { layers: ["tour-events-circle"], type: "tourEvents" },
  { layers: ["tour-factories-circle", "tour-factories-glow"], type: "tourFactories" },
  { layers: ["tour-amusement-parks-circle", "tour-amusement-parks-glow"], type: "tourAmusementParks" },
  { layers: ["tour-camping-circle", "tour-camping-glow"], type: "tourCamping" },
  { layers: ["tour-hotels-circle", "tour-hotels-glow"], type: "tourHotels" },
  { layers: ["tour-restaurants-circle"], type: "tourRestaurants" },
  { layers: ["tour-hot-spring-zones-fill"], type: "tourHotSpringZones" },
  { layers: ["tour-scenic-areas-fill"], type: "tourScenicAreas" },
  { layers: ["sat-current-point"], type: "satellite" },
  { layers: ["medical-hospitals-circle"], type: "medicalPOI" },
  { layers: ["medical-clinics-circle"], type: "medicalPOI" },
  { layers: ["medical-pharmacies-circle"], type: "medicalPOI" },
  { layers: ["medical-aed-circle"], type: "medicalPOI" },
  { layers: ["medical-ltc-circle"], type: "medicalPOI" },
  { layers: ["er-hospital-circle"], type: "erHospital" },
  { layers: ["emergency-hospitals-circle"], type: "emergencyHospitalLevel" },
  { layers: ["library-seats-circle"], type: "librarySeats" },
  { layers: ["parking-onstreet-fill", "parking-onstreet-circle"], type: "parkingOnstreet" },
  { layers: ["parking-offstreet-circle"], type: "parkingOffstreet" },
  { layers: ["election-events-2026-spread", "election-events-2026-group", "election-events-2026-circle", "election-events-2026-precision"], type: "electionEvents2026" },
  { layers: ["polling-stations-2024-circle"], type: "pollingStations2024" },
  // 設施研究 M（站主限定）：點與代表點優先，其次線／外框，最後面
  { layers: ["site-study-m-circle", "site-study-m-rep", "site-study-m-outline", "site-study-m-fill"], type: "siteStudyM" },
  { layers: ["site-study-m-ranges-circle", "site-study-m-ranges-rep", "site-study-m-ranges-outline", "site-study-m-ranges-fill"], type: "siteStudyMRanges" },
  { layers: ["site-study-m-parcels-circle", "site-study-m-parcels-rep", "site-study-m-parcels-outline", "site-study-m-parcels-fill"], type: "siteStudyMParcels" },
  { layers: ["site-study-m-past-circle", "site-study-m-past-rep", "site-study-m-past-outline", "site-study-m-past-fill"], type: "siteStudyMPast" },
  { layers: ["news-events-circle", "news-events-glow", "news-events-critical-halo", "news-events-count"], type: "newsEvent" },
  { layers: DISASTER_ALERT_CLICK_LAYERS, type: "disasterAlert" },
  // ⚠️ 特殊船舶（點 + 線）必須排在 plaActivity **之前**：共機活動區是覆蓋整個
  //    海峽的大面積 polygon，first-hit-wins 之下船點若排在它後面就永遠點不到。
  { layers: VESSEL_WATCH_CLICK_LAYERS, type: "vesselWatch" },
  { layers: AIS_SIGNAL_CLICK_LAYERS, type: "aisSignal" },
  { layers: ["firing-notice-areas-fill"], type: "firingNoticeAreas" },
  { layers: PLA_ACTIVITY_CLICK_LAYERS, type: "plaActivity" },
  // 即時 119：點與徽章（鄉鎮面量是大面積 fill，放面層段）；警廣點
  { layers: ["fire119-live-point", "fire119-live-badge"], type: "fire119Live" },
  { layers: ["pbs-road-events-live-point"], type: "pbsRoadEventsLive" },
  // 台灣圖層延伸 B8（2026-11-22）：R2 即時快照（層 id 見 hooks/useTwLiveSnapshotLayer.ts）
  { layers: ["tw-dengue-cluster-fill", "tw-dengue-cluster-center"], type: "dengueCluster" },
  { layers: ["tw-nav-notices-point", "tw-nav-notices-line"], type: "navNotice" },
  { layers: ["roadEvents-fill", "roadEvents-line", "roadEvents-point"], type: "roadEvent" },
  // 道路挖掘施工：點與代表點優先，其次線，最後面（first-hit-wins）
  { layers: ["road-excavation-point", "road-excavation-rep", "road-excavation-line", "road-excavation-dash", "road-excavation-fill"], type: "roadExcavation" },
  { layers: ["aqi-stations-circle", "aqi-stations-glow"], type: "aqiStation" },
  { layers: ["aqi-micro-circle"], type: "microSensor" },
  { layers: ["water-facilities-core", "water-facilities-glow"], type: "waterFacility" },
  { layers: ["water-monitor-stations-core", "water-monitor-stations-glow"], type: "waterMonitor" },
  { layers: ["water-detention-basins-core", "water-detention-basins-glow"], type: "waterDetentionBasin" },
  { layers: ["lakes-ponds-osm-fill", "lakes-ponds-osm-line"], type: "lakesPondsOsm" },
  { layers: ["water-flood-extreme-fill"], type: "waterFloodExtreme" },
  // R6 段 2：水庫即時水情平面圓點（同 waterDam 面板，帶蓄水率）；排在壩體前＝圓點蓋住壩體時先命中
  { layers: ["water-reservoir-status-circle"], type: "waterDam" },
  { layers: ["water-reservoir-dams-core", "water-reservoir-dams-glow-1", "water-reservoir-dams-glow-2"], type: "waterDam" },
  { layers: ["water-reservoir-poly-fill", "water-reservoir-poly-outline"], type: "waterReservoirPoly" },
  { layers: [...MARINE_OBSERVATION_CLICK_LAYERS], type: "marineObservation" },
  // 大潮與長浪警戒（B8）與 CWA 測站同址：兩層都開時讓測站 popup（觀測值）優先，圖例已寫「疊 CWA 海洋觀測看觀測值」；只開本層時照常點得到
  { layers: ["tw-tide-swell-alerts-point"], type: "tideSwellAlert" },
  { layers: ["rain-gauge-circle", "rain-gauge-glow"], type: "rainGauge" },
  { layers: ["bridge-rain-circle"], type: "bridgeRainThresholds" },
  // 桃園站有市府警戒值，與水利署站同址時優先
  { layers: ["taoyuan-water-circle"], type: "taoyuanWaterLevel" },
  { layers: ["river-level-circle", "river-level-glow"], type: "riverLevel" },
  // 💧 IoT 感測站兩層：properties 早已逐欄烤好（見 useIotWraRiverLayer / …Structure 的
  //    buildFC），W2 前只缺本表一行。iotWraRiver 1,634 站與 riverLevel 831 站僅重疊
  //    266 對 → 排在 river-level 之後，重疊處由既有的 riverLevel（有 24h 走勢圖）勝出。
  { layers: ["iot-wra-river-circle"], type: "iotWraRiver" },
  { layers: ["iot-wra-structure-circle"], type: "iotWraStructure" },
  { layers: ["groundwater-circle", "groundwater-glow"], type: "groundwater" },
  // 💧 地下水井靜態 backdrop（~733 灰點）：與動態 groundwater 層共用 GroundwaterPanel
  //    與同一組欄位。排在動態層**之後** —— 兩層同時開時由帶時間色階的動態層勝出。
  { layers: ["groundwater-wells-circle"], type: "groundwater" },
  { layers: ["flood-sensor-dot", "flood-sensor-glow"], type: "floodSensor" },
  { layers: ["flood-sensor-isochrone-fill"], type: "floodSensorIsochrone" },
  { layers: ["taipei-sewer-dot"], type: "taipeiSewer" },
  { layers: ["taipei-evac-dot"], type: "taipeiEvacuate" },
  { layers: ["taipei-pumb-dot", "taipei-pumb-glow"], type: "taipeiPumb" },
  { layers: ["agri-pois-circle"], type: "agriPOI" },
  { layers: ["business-registry-common-registration-addresses-circle"], type: "commonRegistrationAddresses" },
  { layers: ["business-registry-factory-locations-circle"], type: "factoryLocations" },
  { layers: ["business-registry-regulated-facilities-circle"], type: "regulatedFacilities" },
  { layers: ["business-registry-manufacturing-company-points-manufacturing-circle"], type: "manufacturingCompanyPoints" },
  // OVERLAY_REGISTRY 依 factory → manufacturing → regulated 建層；後建者在上。
  // GIS_LAYERS 是 first-hit-wins，因此格網 popup 必須反向查詢以對齊視覺 stack。
  { layers: ["business-registry-regulated-facility-density-1500-fill", "business-registry-regulated-facility-density-450-fill"], type: "regulatedFacilityDensityGrid" },
  { layers: ["business-registry-manufacturing-company-density-1500-fill", "business-registry-manufacturing-company-density-450-fill"], type: "manufacturingCompanyDensityGrid" },
  { layers: ["business-registry-factory-density-1500-fill", "business-registry-factory-density-450-fill"], type: "factoryDensityGrid" },
  { layers: ["business-registry-company-points-all-circle"], type: "companyPoints" },
  // 公司 B1/B5 格網依 overlayRegistry 的後加在上順序查詢：點位 > 年齡 > 產業 > 總覽。
  // 同一位置有多個可見格網時，popup 必須描述使用者實際看到的最上層。
  { layers: [
    "business-registry-company-demographics-grid-1500-companyAgeStructure-demographics-fill",
    "business-registry-company-demographics-grid-450-companyAgeStructure-demographics-fill",
  ], type: "companyAgeStructure" },
  { layers: [
    "business-registry-company-demographics-grid-1500-companyIndustryDistribution-demographics-fill",
    "business-registry-company-demographics-grid-450-companyIndustryDistribution-demographics-fill",
  ], type: "companyIndustryDistribution" },
  { layers: [
    "business-registry-company-capital-grid-1500-company-overview-density-fill",
    "business-registry-company-capital-grid-450-company-overview-density-fill",
  ], type: "companyPoints" },
  {
    layers: [
      "business-registry-company-capital-grid-150-fill", "business-registry-company-capital-grid-150-outline",
      "business-registry-company-capital-grid-450-fill", "business-registry-company-capital-grid-450-outline",
      "business-registry-company-capital-grid-1500-fill", "business-registry-company-capital-grid-1500-outline",
    ],
    type: "companyCapitalGrid",
  },
  { layers: ["business-registry-industrial-park-comparison-fill", "business-registry-industrial-park-comparison-outline"], type: "industrialParkComparison" },
  { layers: ["industrial-zone-park-boundaries-fill", "industrial-zone-park-boundaries-outline"], type: "industrialParkBoundaries" },
  { layers: ["agri-wholesale-market-circle"], type: "agriWholesaleMarket" },
  { layers: ["agri-produce-wholesale-circle"], type: "agriProduceWholesale" },
  { layers: ["agri-retail-circle"], type: "agriRetail" },
  { layers: ["farm-roads-line", "farm-roads-glow"], type: "farmRoads" },
  { layers: ["hiking-trails-line", "hiking-trails-glow"], type: "hikingTrails" },
  { layers: ["eco-network-zones-fill"], type: "ecoNetworkZones" },
  // 登山安全：山屋 / 山域事故（小目標，排在林業大面積前）
  { layers: ["mountain-huts-circle"], type: "mountainHut" },
  { layers: ["mountain-rescue-incidents-circle"], type: "mountainRescueIncident" },
  // 崩塌：省道歷史災情點（小目標）排在面層前
  { layers: ["highway-disaster-history-circle", "highway-disaster-history-glow"], type: "highwayDisaster" },
  // atlas 批次 2026-10：點位（小目標）排在面層前；線／混合幾何的點也在這裡
  { layers: ["indigenous-tribes-circle", "indigenous-tribes-glow"], type: "indigenousTribes" },
  { layers: ["indigenous-isolation-risk-circle", "indigenous-isolation-risk-glow"], type: "indigenousIsolationRisk" },
  { layers: ["provincial-road-signs-circle", "provincial-road-signs-glow"], type: "provincialRoadSigns" },
  { layers: ["provincial-road-mileposts-circle", "provincial-road-mileposts-glow"], type: "provincialRoadMileposts" },
  { layers: ["freeway-traffic-signs-circle", "freeway-traffic-signs-glow"], type: "freewayTrafficSigns" },
  { layers: ["freeway-interchanges-circle", "freeway-interchanges-glow"], type: "freewayInterchanges" },
  { layers: ["flood-disaster-points-ncdr-circle", "flood-disaster-points-ncdr-glow"], type: "floodDisasterPointsNcdr" },
  { layers: ["swcb-disaster-photo-points-circle", "swcb-disaster-photo-points-glow"], type: "swcbDisasterPhotoPoints" },
  { layers: ["cetacean-strandings-circle", "cetacean-strandings-glow"], type: "cetaceanStrandings" },
  { layers: ["sea-turtle-strandings-circle", "sea-turtle-strandings-glow"], type: "seaTurtleStrandings" },
  { layers: ["beach-water-quality-circle", "beach-water-quality-glow"], type: "beachWaterQuality" },
  { layers: ["marine-microplastics-circle", "marine-microplastics-glow"], type: "marineMicroplastics" },
  { layers: ["marine-pollution-incidents-circle", "marine-pollution-incidents-glow"], type: "marinePollutionIncidents" },
  { layers: ["namr-edna-survey-sites-circle", "namr-edna-survey-sites-glow"], type: "namrEdnaSurveySites" },
  { layers: ["place-names-moi-circle", "place-names-moi-glow"], type: "placeNames" },
  { layers: ["triangulation-points-moi-circle", "triangulation-points-moi-glow"], type: "triangulationPoints" },
  { layers: ["wra-floodgates-central-circle", "wra-floodgates-central-glow"], type: "wraFloodgatesCentral" },
  { layers: ["iow-structure-monitoring-circle", "iow-structure-monitoring-glow"], type: "iowStructureMonitoring" },
  { layers: ["wra-dredging-points-circle", "wra-dredging-points-glow"], type: "wraDredgingPoints" },
  // 文化幣藝文消費點 G23
  { layers: ["culture-coin-venues-circle", "culture-coin-venues-glow"], type: "cultureCoinVenues" },
  // 原民會文化健康站 G20：站址實心點＋鄉鎮中心空心圈
  { layers: ["cultural-health-stations-site", "cultural-health-stations-group"], type: "culturalHealthStations" },
  // 國營事業與國有資產 G16
  { layers: ["twc-service-offices-circle", "twc-service-offices-glow"], type: "twcServiceOffices" },
  { layers: ["twc-water-facilities-circle", "twc-water-facilities-glow"], type: "twcWaterFacilities" },
  { layers: ["taisugar-sugar-mills-circle", "taisugar-sugar-mills-glow"], type: "taisugarSugarMills" },
  { layers: ["state-property-tender-listings-circle", "state-property-tender-listings-glow"], type: "statePropertyTenderListings" },
  { layers: ["atm-sites-fisc-circle", "atm-sites-fisc-glow"], type: "atmSitesFisc" },
  { layers: ["financial-branches-fisc-circle", "financial-branches-fisc-glow"], type: "financialBranchesFisc" },
  { layers: ["securities-futures-institutions-circle", "securities-futures-institutions-glow"], type: "securitiesFuturesInstitutions" },
  { layers: ["insurance-institutions-circle", "insurance-institutions-glow"], type: "insuranceInstitutions" },
  { layers: ["post-office-fx-counters-circle", "post-office-fx-counters-glow"], type: "postOfficeFxCounters" },
  // 海域保護與漁業 G08：點層（捕魚點、魚礁中心點）
  { layers: ["open-fishing-locations-circle", "open-fishing-locations-glow"], type: "openFishingLocations" },
  { layers: ["artificial-reef-centers-circle", "artificial-reef-centers-glow"], type: "artificialReefCenters" },
  { layers: ["protected-reef-centers-circle", "protected-reef-centers-glow"], type: "protectedReefCenters" },
  // 地層下陷＋海堤 G19：測站點、等值線（線比面先命中）
  { layers: ["land-subsidence-stations-circle", "land-subsidence-stations-glow"], type: "landSubsidenceStations" },
  { layers: ["land-subsidence-contours-cumulative-line"], type: "landSubsidenceCumulative" },
  { layers: ["land-subsidence-contours-rate-line"], type: "landSubsidenceRate" },
  { layers: ["wra-ecology-survey-sites-circle", "wra-ecology-survey-sites-glow"], type: "wraEcologySurveySites" },
  { layers: ["provincial-road-monitored-point", "provincial-road-monitored-line"], type: "provincialRoadMonitored" },
  { layers: ["provincial-road-emergency-bays-point", "provincial-road-emergency-bays-line"], type: "provincialRoadEmergencyBays" },
  // FORESTRY — points / lines 先（小目標優先）
  { layers: ["forest-education-centers-circle"], type: "forestryPOI" },
  { layers: ["forest-trail-signs-circle"], type: "forestryPOI" },
  { layers: ["forest-signal-points-circle"], type: "forestryPOI" },
  { layers: ["forest-wildlife-circle"], type: "forestryPOI" },
  { layers: ["forest-roads-line"], type: "forestryLine" },
  { layers: ["forest-alishan-rail-circle", "forest-alishan-rail-glow"], type: "forestAlishanRail" },
  { layers: ["mountain-mobile-improvement-circle", "mountain-mobile-improvement-glow"], type: "mountainMobileImprovement" },
  { layers: ["eco-label-hotels-circle", "eco-label-hotels-glow"], type: "ecoLabelHotels" },
  // 台灣圖層延伸 B3（2026-11-20）
  { layers: ["namr-buoys-circle", "namr-buoys-glow"], type: "namrBuoys" },
  { layers: ["towing-yards-circle", "towing-yards-glow"], type: "towingYards" },
  { layers: ["swc-outdoor-classrooms-circle", "swc-outdoor-classrooms-glow"], type: "swcOutdoorClassrooms" },
  { layers: ["swc-eco-check-zones-fill"], type: "swcEcoCheckZones" },
  { layers: ["airport-height-surfaces-fill", "airport-height-surfaces-outline"], type: "airportHeightSurfaces" },
  { layers: ["land-office-jurisdiction-fill"], type: "landOfficeJurisdiction" },
  { layers: ["np-species-sites-circle", "np-species-sites-glow"], type: "npSpeciesSites" },
  { layers: ["itaiwan-hotspots-circle", "itaiwan-hotspots-glow"], type: "itaiwanHotspots" },
  // 菸害空間、空杯回收、便民據點（2026-12-01）
  { layers: ["smoke-free-places-fill", "smoke-free-places-outline"], type: "smokeFreePlaces" },
  { layers: ["designated-smoking-areas-circle", "designated-smoking-areas-glow"], type: "designatedSmokingAreas" },
  { layers: ["cup-recycle-points-circle", "cup-recycle-points-glow"], type: "cupRecyclePoints" },
  { layers: ["labor-insurance-offices-circle", "labor-insurance-offices-glow"], type: "laborInsuranceOffices" },
  { layers: ["employment-service-sites-circle", "employment-service-sites-glow"], type: "employmentServiceSites" },
  { layers: ["tax-offices-circle", "tax-offices-glow"], type: "taxOffices" },
  // 台灣圖層延伸 B7（2026-11-21）：縣市未涵蓋斜線面不可點
  // 台灣圖層補洞第一批（2026-12-23）
  { layers: ["national-park-hazard-spots-circle", "national-park-hazard-spots-glow"], type: "nationalParkHazardSpots" },
  { layers: ["public-artworks-circle", "public-artworks-glow"], type: "publicArtworks" },
  { layers: ["cooling-spots-circle", "cooling-spots-glow"], type: "coolingSpots" },
  { layers: ["hakka-sites-circle", "hakka-sites-glow"], type: "hakkaSites" },
  { layers: ["life-jacket-stations-circle", "life-jacket-stations-glow"], type: "lifeJacketStations" },
  // 台灣圖層補洞第二批（2026-12-23）
  { layers: ["traffic-signals-multi-circle", "traffic-signals-multi-glow"], type: "trafficSignalsMultiCity" },
  { layers: ["irrigation-water-quality-circle", "irrigation-water-quality-glow"], type: "irrigationWaterQuality" },
  { layers: ["drought-wells-circle", "drought-wells-glow"], type: "droughtWells" },
  { layers: ["screenline-traffic-circle", "screenline-traffic-glow"], type: "eastScreenlineTraffic" },
  { layers: ["coast-esi-line"], type: "coastOilSensitivity" },
  { layers: ["disused-railways-line"], type: "disusedRailways" },
  { layers: ["hakka-living-schools-circle", "hakka-living-schools-glow"], type: "hakkaLivingSchools" },
  { layers: ["sand-gravel-plants-circle", "sand-gravel-plants-glow"], type: "sandGravelPlants" },
  { layers: ["county-welfare-points-circle", "county-welfare-points-glow"], type: "countyWelfarePoints" },
  { layers: ["ev-motorcycle-charging-circle", "ev-motorcycle-charging-glow"], type: "evMotorcycleCharging" },
  { layers: ["county-streetlights-circle", "county-streetlights-glow"], type: "countyStreetlights" },
  { layers: ["forest-treatment-works-circle"], type: "forestryPOI" },
  { layers: ["forest-dam-lakes-circle"], type: "forestryPOI" },
  { layers: ["forest-flat-parks-circle"], type: "forestryPOI" },
  // FORESTRY polygons
  { layers: ["forest-recreation-fill"], type: "forestryPolygon" },
  // 大面積最後（compartments / reserve）
  { layers: ["forest-reserve-fill"], type: "forestryPolygon" },
  { layers: ["forest-compartments-fill"], type: "forestryPolygon" },
  { layers: ["agri-rural-regen-fill"], type: "agriRuralRegen" },
  // PMTiles polygon fill — 排序：細節豐富的小範圍優先（避免被 soil 大面積覆蓋）
  { layers: ["agri-leisure-farm-zones-fill"], type: "agriLeisureFarmZones" },
  { layers: ["agri-crop-suitability-fill"], type: "agriCropSuitability" },
  { layers: ["agri-soil-fertility-fill", "agri-soil-fertility-z7-fill"], type: "agriSoilFertility" },
  { layers: ["agri-soil-fill"], type: "agriSoil" },
  // 救援等時圈覆蓋面 — 放最末端，避免大面積擋住上方點層的點選
  { layers: ["fire-isochrone-coverage-fill"], type: "fireIsochrone" },
  // 醫療等時圈覆蓋面
  { layers: ["medical-isochrone-fill"], type: "medicalIsochrone" },
  // 🌊 領海界線（基線 / 12 浬領海 / 24 浬鄰接區 ＋ 26 個基點）—— 排在下方所有線 / 面批之前：
  //    26 個基點是小目標點層，且全部落在海岸線上；海堤線（water-levees-core）同樣沿海岸
  //    分佈、村里/鄉鎮的 fill 雖然 opacity 0 仍會被 queryRenderedFeatures 命中 ——
  //    排到它們後面就點不到基點。依檔頭「小目標優先」原則置於此。
  {
    layers: [
      "base-maritime-boundary-point",
      "base-maritime-boundary-line",
      "base-maritime-boundary-line-24nm",
    ],
    type: "maritimeBoundary",
  },
  // 🗑️ 清運點位 73,060 點：全站密度最高的點層，且 click 用 ±5px bbox 命中
  //    → 排在其他點層之後，免得在市區把消防栓 / 行道樹 / POI 的點擊整片吃掉。
  { layers: ["waste-stops-static-waste-stops-fill"], type: "wasteStopsStatic" },
  // 台鐵大站站體面；小站點層已在前段，所以面層放這裡不會搖先 popup。
  { layers: ["station-polygons-tra-poly-fill", "station-polygons-tra-poly-line"], type: "railStation" },
  // 🚄 高鐵站體面（12 面）。點位模式的派生面心已在前段；這裡保留原面 popup，
  //    依「面層不可搶點層」放在所有點層之後。與 station-points-* 共用 railStation panel。
  { layers: ["station-polygons-thsr-poly-fill", "station-polygons-thsr-poly-line"], type: "railStation" },
  // 🚆 軌道路線（靜態線，railRoutes）：線層在站點／站體面之後，免得蓋掉點在站上的 popup。
  { layers: ["rail-routes-line"], type: "railRoutes" },
  // 💧 水資源 線 / 面 5 層 —— 線層在前（±5px bbox 已夠命中細線，不必收 glow），
  //    面層依覆蓋面積由小到大排後，保護區流域級最大故置末。
  // 雨水下水道：人孔（z15+）在前，管線在後；管徑未提供的虛線也收
  { layers: ["storm-drainage-manhole", "storm-drainage-core", "storm-drainage-unknown"], type: "stormDrainage" },
  { layers: ["water-canals-core"], type: "waterCanals" },
  { layers: ["water-levees-core"], type: "waterLevees" },
  // 河川只收**面層**：同 layer key 的線層 water_rivers.geojson（2,015 筆）
  // river_name / river_code / river_type 三欄 100% 空字串（實測），接了只會開空白面板。
  { layers: ["water-river-polygons-fill"], type: "waterRivers" },
  // 流域只有輪廓線沒有 fill，不會擋住面內任何東西
  { layers: ["water-basins-line"], type: "waterBasins" },
  { layers: ["water-protection-zones-fill"], type: "waterProtectionZones" },
  // 🛣️ 內政部道路中線 + 自行車道（W2）—— 三層都排在下方 OSM 路網之前：
  //    同一條路上兩份切片會重疊，具體的「台1線／國1／某某自行車道」要贏過泛用的 OSM「道路」。
  //    三層彼此幾何不重疊（國道 / 省道 / 自行車道），內部先後對結果無影響。
  //    收 `-glow`（較寬）與 `-line` 兩層：±5px bbox 對 z6 的 0.5px 細線命中率仍偏低。
  { layers: ["national-highways-glow", "national-highways-line"], type: "highway" },
  { layers: ["provincial-roads-glow", "provincial-roads-line"], type: "provincialRoad" },
  { layers: ["cycling-routes-glow", "cycling-routes-line"], type: "cyclingRoute" },
  // Base map（行政邊界 / 等高線 / OSM 路網）— 小範圍優先（村→鄉→縣），等高線最末避免擋住
  //（海域界線同屬 base-*，但基點是小目標點層，已上移到上方線 / 面批之前）
  // 快速道路（trunk 子集，5.6 萬 edges）排在 osm_road_drive（55 萬 edges）之前：
  // 兩份切片在同一條路上會重疊，先命中的才決定標題，具體的「快速道路」要贏過泛用的「道路」。
  { layers: ["base-osm-expressway-line"], type: "osmExpressway" },
  { layers: ["base-osm-road-line"], type: "osmRoadDrive" },
  // 🗳 政治面層（面積大，排在點位之後；村里比選區細，先命中村里）
  { layers: ["council-districts-2026-fill", "council-districts-2026-line"], type: "councilDistricts2026" },
  { layers: ["base-village-boundary-line", "base-village-boundary-fill"], type: "villageBoundary" },
  { layers: ["base-township-boundary-line", "base-township-boundary-fill"], type: "townshipBoundary" },
  { layers: ["base-county-boundary-line", "base-county-boundary-fill"], type: "countyBoundary" },
  { layers: ["base-contour-25k-line"], type: "contour25k" },
  { layers: ["base-contour-dtm20-line"], type: "contourDtm20" },
  // 🌊 海底等深線（線）：陸域等高線的海域對照物，同樣是細線小目標 → 緊接排在後面
  //    （fill band 覆蓋全海域故另排在下方大面積面層那批，見檔尾）
  { layers: ["isobath-line"], type: "isobathLine" },
  // 警政司法民防 17 layer（layer id = `${sourceId}-${suffix}`，對齊 overlayRegistry）
  { layers: ["police-station-circle"], type: "policeStation" },
  { layers: ["women-child-warning-circle"], type: "womenChildWarning" },
  { layers: ["speed-camera-circle"], type: "speedCamera" },
  { layers: ["speed-zone-segment-line", "speed-zone-segment-circle"], type: "speedZoneSegment" },
  { layers: ["tech-enforcement-circle", "tech-enforcement-glow"], type: "techEnforcement" },
  { layers: ["edu-school-enrollment-circle"], type: "eduSchoolEnrollment" },
  { layers: ["learning-sites-circle"], type: "learningSites" },
  { layers: ["tw-taoyuan-report-grid-fill", "tw-taoyuan-report-grid-outline"], type: "twTaoyuanReportGrid" },
  { layers: ["tw-accident-hotspots-circle"], type: "twAccidentHotspots" },
  { layers: ["tw-accident-hotspots-2026-circle"], type: "twAccidentHotspots" },
  { layers: ["court-circle"], type: "court" },
  { layers: ["prosecutors-office-circle"], type: "prosecutorsOffice" },
  { layers: ["correctional-facility-circle"], type: "correctionalFacility" },
  { layers: ["court-jurisdiction-fill", "court-jurisdiction-line"], type: "courtJurisdiction" },
  // 比例圓（呈現方式）：圓與面同一份 properties，點圓開同一個 popup；圓排在面之前（圓疊在面上，先命中圓）
  // 圓模式把 -fill 關掉，缺值／遮蔽的斜線層仍顯示 → 一併登記，點到才出 popup（popup 標示缺值／遮蔽，不當 0）
  // 縣市間遷徙流向：弧線與端點疊在統計底色上，必須排在 regionalStatistic 前（first-hit-wins）
  { layers: ["tw-county-migration-flows-line", "tw-county-migration-flows-seat"], type: "twCountyMigrationFlows" },
  { layers: [...PRESENTATION_KEYS.map(key => `${key}-circle`), ...STATISTICS_RENDER_KEYS.map(key => `${key}-fill`), ...PRESENTATION_KEYS.flatMap(key => [`${key}-missing`, `${key}-suppressed`])], type: "regionalStatistic" },
  { layers: ["theft-taoyuan-circle"], type: "theftTaoyuan" },
  { layers: ["traffic-accident-yearly-circle"], type: "trafficAccidentYearly" },
  { layers: ["accident-taipei-circle"], type: "accidentTaipei" },
  { layers: ["a1-accident-realtime-circle", "a1-accident-realtime-halo", "a1-accident-realtime-ripple-outer"], type: "a1AccidentRealtime" },
  { layers: ["investigation-bureau-circle"], type: "investigationBureau" },
  { layers: ["anti-corruption-office-circle"], type: "antiCorruptionOffice" },
  { layers: ["immigration-office-circle"], type: "immigrationOffice" },
  { layers: ["coast-guard-station-circle"], type: "coastGuardStation" },
  { layers: ["civil-defense-shelter-circle"], type: "civilDefenseShelter" },
  // 🔊 噪音／聲響點層：與環境污染家族相鄰；三個 polygon 家族另置於陣列末段。
  // noise preset 要排在泛用 pollutionPenalty 前，兩個入口同開時才保留「裁處非 dB」語意。
  { layers: ["sound-camera-locations-circle"], type: "soundCameraLocations" },
  { layers: ["river-rpi-stations-circle"], type: "riverRpiStations" },
  { layers: ["sewage-treatment-plants-circle"], type: "sewageTreatmentPlants" },
  { layers: ["water-quality-stations-circle"], type: "waterQualityStations" },
  // 環境第二波點層（即時 4 層＋靜態 4 層）；RPI 河段線排在 RPI 測站點之後、面之前。
  { layers: ["water-effluent-live-circle"], type: "waterEffluentLive" },
  { layers: ["cems-stack-live-circle"], type: "cemsStackLive" },
  { layers: ["nusc-gamma-radiation-circle"], type: "nuscGammaRadiation" },
  { layers: ["cwa-uv-daily-circle"], type: "cwaUvDaily" },
  { layers: ["incinerator-emissions-circle"], type: "incineratorEmissions" },
  { layers: ["dioxin-stations-circle"], type: "dioxinStations" },
  { layers: ["pm25-manual-stations-circle"], type: "pm25ManualStations" },
  { layers: ["sea-water-quality-stations-circle"], type: "seaWaterQualityStations" },
  { layers: ["river-rpi-segments-line", "river-rpi-segments-tidal"], type: "riverRpiSegments" },
  { layers: ["official-noise-monitoring-circle"], type: "officialNoiseMonitoring" },
  { layers: ["pollution-penalty-noise-circle"], type: "noiseEnforcementEvents" },
  // 環境污染（點層優先於大面積；三層皆 PMTiles circle）
  { layers: ["pollution-site-circle"], type: "pollutionSite" },
  {
    layers: [
      "pollution-penalty-critical-circle",
      "pollution-penalty-general-circle",
      "pollution-penalty-mobile-circle",
    ],
    type: "pollutionPenalty",
  },
  { layers: ["pollution-facility-circle"], type: "pollutionFacility" },
  { layers: ["aviation-control-fill", "aviation-control-line"], type: "aviationControl" },
  // 崩塌面層：年度崩塌地（多為小面）→ 潛勢區 → 影響範圍（潛勢區多半落在影響範圍內，先命中）；
  //    排在坡度／坡向等全島 fill 之前。
  { layers: ["landslide-annual-fill", "landslide-annual-outline"], type: "landslideAnnual" },
  { layers: ["landslide-annual-2025-fill", "landslide-annual-2025-outline"], type: "landslideAnnual" },
  { layers: ["landslide-dod-areas-fill", "landslide-dod-areas-outline"], type: "landslideDodArea" },
  { layers: ["landslide-dod-impact-fill", "landslide-dod-impact-outline"], type: "landslideDodImpact" },
  // atlas 批次 2026-10 面層：小面在前，全島村里面（農村社區）最後
  { layers: ["taipei-waterlogging-history-fill", "taipei-waterlogging-history-outline"], type: "taipeiWaterloggingHistory" },
  { layers: ["freeway-eco-sensitive-fill", "freeway-eco-sensitive-outline"], type: "freewayEcoSensitive" },
  { layers: ["wra-central-drainage-fill", "wra-central-drainage-outline"], type: "wraCentralDrainage" },
  // 海域保護與漁業 G08 面層：小面在前（定置漁業權 → 野生動物保護區 → 自然保留區），海岸地區範圍沿全島海岸最後
  { layers: ["set-net-fishing-areas-fill", "set-net-fishing-areas-outline"], type: "setNetFishingAreas" },
  { layers: ["seawall-zones-fill", "seawall-zones-outline"], type: "seawallZones" },
  { layers: ["wildlife-protected-areas-fill", "wildlife-protected-areas-outline"], type: "wildlifeProtectedAreas" },
  { layers: ["marine-ecological-monitoring-sites-circle", "marine-ecological-monitoring-sites-glow"], type: "marineEcologicalMonitoringSites" },
  { layers: ["marine-wildlife-areas-fill", "marine-wildlife-areas-outline"], type: "marineWildlifeAreas" },
  { layers: ["exclusive-fishery-right-areas-fill", "exclusive-fishery-right-areas-outline"], type: "exclusiveFisheryRightAreas" },
  // 功能分區在重要濕地範圍內 → 排在範圍前面，點到分區時優先顯示分區
  // 土石流潛勢溪流：中點／溪流線先、影響範圍排在集水區前（影響範圍在溪流下游、與集水區相接）
  { layers: ["debris-flow-streams-points-circle", "debris-flow-streams-line", "debris-flow-impact-zones-fill", "debris-flow-catchments-fill"], type: "debrisFlowPotential" },
  { layers: ["swc-special-zones-fill", "swc-special-zones-outline"], type: "swcSpecialZones" },
  { layers: ["pollution-petition-hotspots-fill", "pollution-petition-hotspots-outline"], type: "pollutionPetitionHotspots" },
  { layers: ["geological-heritage-zones-fill", "geological-heritage-zones-outline"], type: "geologicalHeritageZones" },
  { layers: ["important-wetland-zones-fill", "important-wetland-zones-outline"], type: "importantWetlandZones" },
  { layers: ["important-wetlands-fill", "important-wetlands-outline"], type: "importantWetlands" },
  { layers: ["water-1944-taipei-fill", "water-1944-taipei-outline"], type: "water1944Taipei" },
  { layers: ["water-recreation-restricted-areas-fill", "water-recreation-restricted-areas-outline"], type: "waterRecreationRestrictedAreas" },
  { layers: ["toxic-chemical-facilities-circle", "toxic-chemical-facilities-glow"], type: "toxicChemicalFacilities" },
  { layers: ["freeway-hundred-meter-stakes-circle", "freeway-hundred-meter-stakes-glow"], type: "freewayHundredMeterStakes" },
  // 國道靜態批（2026-11-24）
  { layers: ["freeway-special-sections-line"], type: "freewaySpecialSections" },
  { layers: ["freeway-roadside-devices-circle", "freeway-roadside-devices-glow"], type: "freewayRoadsideDevices" },
  { layers: ["freeway-roadkill-circle", "freeway-roadkill-glow"], type: "freewayRoadkill" },
  { layers: ["freeway-eco-facilities-circle", "freeway-eco-facilities-glow"], type: "freewayEcoFacilities" },
  { layers: ["freeway-eco-survey-flora-circle", "freeway-eco-survey-flora-glow"], type: "freewayEcoSurveyFlora" },
  { layers: ["freeway-eco-survey-fauna-circle", "freeway-eco-survey-fauna-glow"], type: "freewayEcoSurveyFauna" },
  { layers: ["antivenom-hospitals-circle", "antivenom-hospitals-glow"], type: "antivenomHospitals" },
  { layers: ["natural-vegetation-map-fill", "forest-types-4th-survey-fill"], type: "vegetationForestTypes" },
  { layers: ["vehicle-inspection-offices-circle", "vehicle-inspection-offices-glow", "vehicle-inspection-jurisdictions-fill"], type: "vehicleInspectionOffices" },
  { layers: ["fireworks-sites-circle", "fireworks-sites-glow"], type: "fireworksSites" },
  { layers: ["iocean-fishing-reports-circle"], type: "iOceanFishing" },
  { layers: ["iocean-sightings-circle", "iocean-sightings-glow"], type: "iOceanSightings" },
  { layers: ["tra-level-crossings-circle", "tra-level-crossings-glow"], type: "traLevelCrossings" },
  { layers: ["wra-disaster-cctv-circle", "wra-disaster-cctv-glow"], type: "wraDisasterCctv" },
  { layers: ["broadcast-transmitters-circle", "broadcast-transmitters-glow"], type: "broadcastTransmitters" },
  { layers: ["landslide-event-catalog-fill", "landslide-event-catalog-outline"], type: "landslideEventCatalog" },
  // 大型崩塌地點：範圍多邊形（代表點 circle 由 repPointLayers 派生）
  { layers: ["large-landslide-sites-fill", "large-landslide-sites-outline"], type: "largeLandslideSites" },
  // 衛星植被擾動（實驗）：事件面＋花蓮地震崩塌塊（代表點 circle 由 repPointLayers 派生）
  { layers: ["opera-dist-events-fill", "opera-dist-events-outline"], type: "operaDistEvents" },
  { layers: ["opera-dist-quake-fill", "opera-dist-quake-outline"], type: "operaDistQuake" },
  { layers: ["pollution-control-zones-fill", "pollution-control-zones-outline"], type: "pollutionControlZones" },
  // G53 批 2／3：TEDS 點源工廠先、1 km 網格次之、5 km 網格最後
  { layers: ["teds-point-source-facilities-circle", "teds-grid-emissions-fill", "teds-grid-emissions-5km-fill"], type: "tedsGridEmissions" },
  { layers: ["post-mailboxes-circle", "post-mailboxes-glow"], type: "postMailboxes" },
  { layers: ["motorcycle-inspection-stations-circle", "motorcycle-inspection-stations-glow"], type: "motorcycleInspectionStations" },
  { layers: ["major-occupational-accidents-circle", "major-occupational-accidents-glow"], type: "majorOccupationalAccidents" },
  { layers: ["renewable-permits-national-circle", "renewable-permits-national-glow"], type: "renewablePermitsNational" },
  { layers: ["battery-swap-stations-circle", "battery-swap-stations-glow"], type: "batterySwapStations" },
  { layers: ["nature-reserves-fill", "nature-reserves-outline"], type: "natureReserves" },
  { layers: ["agri-rural-community-villages-fill", "agri-rural-community-villages-outline"], type: "agriRuralCommunityVillages" },
  { layers: ["coastal-area-extents-fill", "coastal-area-extents-outline"], type: "coastalAreaExtents" },
  { layers: ["aviation-restricted-fill", "aviation-restricted-line"], type: "aviationRestricted" },
  { layers: ["drone-nfz-fill", "drone-nfz-line"], type: "droneNoFlyZone" },
  { layers: ["drone-restricted-fill", "drone-restricted-line"], type: "droneRestrictedZone" },
  { layers: ["slope-vector-fill"], type: "slopeVector" },
  { layers: ["aspect-vector-fill"], type: "aspectVector" },
  // 警察覆蓋分析 isochrone（fill + line 兩層）
  { layers: ["police-iso-substation-fill", "police-iso-substation-line"], type: "policeIsoSubstation" },
  { layers: ["police-iso-precinct-fill", "police-iso-precinct-line"], type: "policeIsoPrecinct" },
  { layers: ["police-iso-city-dept-fill", "police-iso-city-dept-line"], type: "policeIsoCityDept" },
  // 🔊 噪音／聲響 polygon：細格網先於法定區，且全部晚於點層，避免攔截測站／裁處／設備。
  {
    layers: [
      "noise-capture-grid-250m-fill", "noise-capture-grid-250m-outline",
      "noise-capture-grid-500m-fill", "noise-capture-grid-500m-outline",
      "noise-capture-grid-1000m-fill", "noise-capture-grid-1000m-outline",
    ],
    type: "noiseCaptureGrid",
  },
  { layers: ["aviation-noise-zones-fill", "aviation-noise-zones-outline"], type: "aviationNoiseZones" },
  { layers: ["noise-control-zones-fill", "noise-control-zones-outline"], type: "noiseControlZones" },
  { layers: ["drinking-water-protection-zones-fill", "drinking-water-protection-zones-outline", "drinking-water-protection-zones-distance-outline"], type: "drinkingWaterProtectionZones" },
  // 地震回放 鄉鎮面量圖：368 鄉鎮大面積 fill → 排在點/線層之後
  { layers: ["eq-replay-town-fill"], type: "earthquakeReplayTown" },
  // GFW 每日捕撈活動是東亞大面積格網面；保留在船點／航跡／SAR 之後才查詢。
  { layers: [...GFW_FISHING_EFFORT_CLICK_LAYERS], type: "gfwFishingEffort" },
  // 溫度網格 2D：鋪滿全台陸地的大面積 fill → 放最末，不擋任何點/線層
  { layers: ["temperature-grid-fill"], type: "temperatureGrid" },
  // 殯葬業者密度：368 鄉鎮全台鋪滿的 fill → 同樣放最末
  { layers: ["funeral-density-fill"], type: "funeralOperatorDensity" },
  // 🎓 校地範圍：4,324 面大面積 fill，會蓋住其上的學校點 → 必須排最末
  //    面積面量圖 `edu-campus-area-fill` 是同一份切片的另一種讀法，欄位契約完全相同
  //    → 併進同一個 entry 共用 EduCampusPanel，不另開 layerType。
  { layers: ["edu-campus-fill", "edu-campus-area-fill"], type: "eduCampus" },
  // 🎓 國中小學區：里級面，比校地面更大 → 排在 edu-campus-fill 之後。
  //    國小／國中共用一個 type（欄位契約相同，panel 靠 level 自行分辨）。
  { layers: ["edu-district-k12-elementary-fill", "edu-district-k12-junior-fill"], type: "eduDistrictK12" },
  // 🎓 高中就學區：15 個面覆蓋全台，最不該搶點擊 → 整個陣列的最末
  { layers: ["edu-district-senior-fill"], type: "eduDistrictSenior" },
  // 🌊 海底等深線（深度分帶 fill）：覆蓋全海域的大面積 fill，同「大面積面層放最末」原則
  { layers: ["isobath-fill"], type: "isobathBand" },
  // 土壤液化（owner-only）：弱層 100 m 格比潛勢調查單元細，先命中；各自連同缺值斜線子層
  // （厚度 0 的格子 fill 透明但仍可點，popup 顯示「無弱層」）。潛勢連同「未調查」斜線層。
  // 放在 H3／田區等全範圍面層之前，否則被它們先吞掉；弱層依繪製順序反排（後加的畫在上面，先命中）。
  { layers: ["soil-liquefaction-weakSoilSand10To20-fill", "soil-liquefaction-weakSoilSand10To20-missing"], type: "weakSoilSand10To20" },
  { layers: ["soil-liquefaction-weakSoilClay10To20-fill", "soil-liquefaction-weakSoilClay10To20-missing"], type: "weakSoilClay10To20" },
  { layers: ["soil-liquefaction-weakSoilSand5To10-fill", "soil-liquefaction-weakSoilSand5To10-missing"], type: "weakSoilSand5To10" },
  { layers: ["soil-liquefaction-weakSoilClay5To10-fill", "soil-liquefaction-weakSoilClay5To10-missing"], type: "weakSoilClay5To10" },
  { layers: ["soil-liquefaction-weakSoilSand0To5-fill", "soil-liquefaction-weakSoilSand0To5-missing"], type: "weakSoilSand0To5" },
  { layers: ["soil-liquefaction-weakSoilClay0To5-fill", "soil-liquefaction-weakSoilClay0To5-missing"], type: "weakSoilClay0To5" },
  { layers: ["soil-liquefaction-potential-fill", "soil-liquefaction-potential-not-investigated"], type: "soilLiquefactionPotential" },
  // 🔷 H3 指標格 6 層（W2）：三個 factory 現算的六邊形網格，皆鋪滿有資料的行政區域。
  //    放在既有面層之後、田區之前 —— 這六層歷來零點擊接線，排最尾端對既有命中順序零影響。
  //    ⚠️ 每層都必須收 `-fill` **與** `-ext` 兩個 id：3D toggle 讓兩者互斥
  //       （非當前模式那層 visibility:none），只收 fill 的話 3D 模式整層點不到。
  { layers: ["h3-pop-count-fill", "h3-pop-count-ext"], type: "popCount" },
  { layers: ["h3-population-fill", "h3-population-ext"], type: "h3Population" },
  { layers: ["h3-indicators-fill", "h3-indicators-ext"], type: "indicators" },
  { layers: ["h3-socio-fill", "h3-socio-ext"], type: "socioeconomic" },
  { layers: ["h3-spatial-fill", "h3-spatial-ext"], type: "spatialEconomy" },
  { layers: ["h3-youbike-fill", "h3-youbike-ext"], type: "youbikeFullness" },
  // 🚆 交通可及性網格（模擬面板，H3 res 7 鋪滿全台）：與其他 H3 格一起放大面積面層段。
  { layers: ["transit-reach-grid-fill"], type: "transitReachGrid" },
  // 🚌 雙北大眾運輸可及性網格（模擬面板，H3 res9 鋪滿雙北）
  { layers: ["transit-access-grid-fill"], type: "transitAccessGrid" },
  // 🗺️ 30 天地圖挑戰 Day 4 群聚（模擬面板，H3 網格面）：臺中彰化細格範圍小，排在全台 r7 三層前
  { layers: ["mapchallenge-day04-scale-tc-ch-fill"], type: "mapchallengeDay04ScaleTcCh" },
  { layers: ["mapchallenge-day04-overlap-fill"], type: "mapchallengeDay04Overlap" },
  { layers: ["mapchallenge-day04-facility-fill"], type: "mapchallengeDay04Facility" },
  { layers: ["mapchallenge-day04-population-fill"], type: "mapchallengeDay04Population" },
  ...MAPCHALLENGE_DAY15_CLICK_LAYERS,
  // 🌊 30 天地圖挑戰 Day 5 視野（模擬面板，線；±5px bbox 命中）：最長連續海景在上、路段在下
  { layers: ["mapchallenge-day05-sea-view-runs-line"], type: "mapchallengeDay05SeaViewRuns" },
  { layers: ["mapchallenge-day05-sea-view-line"], type: "mapchallengeDay05SeaView" },
  // 🌙 30 天地圖挑戰 Day 17 光與暗（模擬面板）：連續暗路段（帶名次與起訖）在上、路段在下；保護區面見下方面層段
  { layers: ["mapchallenge-day17-dark-road-runs-line"], type: "mapchallengeDay17DarkRoads" },
  { layers: ["mapchallenge-day17-dark-road-segments-line"], type: "mapchallengeDay17DarkRoads" },
  // 🛣️ 30 天地圖挑戰 Day 21 OSM：道路線（和 Day 17 路段同一段，在點層之後）
  ...MAPCHALLENGE_DAY21_CLICK_LAYERS,
  // 🏯 30 天地圖挑戰 Day 6 復古：町界面放大面積段（面會吞點擊）；點與線 entry 在陣列開頭（review F007）
  { layers: ["mapchallenge-day06-taipei-1932-fill"], type: "mapchallengeDay06Taipei1932" },
  // 🌳 30 天地圖挑戰 Day 8 烏托邦：選址面（小）在上、步行分鐘統計區面（鋪滿中永和）在下
  // 現有公園（面）與河濱入口（點）：入口點在上，公園面其次，仍在選址面之上不衝突（選址只在 A–Dfull 才有）
  { layers: ["mapchallenge-day08-parks-circle"], type: "mapchallengeDay08Parks" },
  { layers: ["mapchallenge-day08-sites-fill"], type: "mapchallengeDay08Sites" },
  { layers: ["mapchallenge-day08-parks-fill"], type: "mapchallengeDay08Parks" },
  { layers: ["mapchallenge-day08-access-fill"], type: "mapchallengeDay08Access" },
  // 🏘️ 30 天地圖挑戰 Day 9 城鄉：全台鄉鎮面（大面積面層，排在 Day 8 之後）
  { layers: ["mapchallenge-day09-urban-rural-fill"], type: "mapchallengeDay09UrbanRural" },
  // 🌙 30 天地圖挑戰 Day 17 真正的黑夜：48 處保護區面（hook 自建、透明填色當點擊範圍；國家公園含大片海域）
  { layers: ["mapchallenge-day17-protected-fill"], type: "mapchallengeDay17DarkSky" },
  // 💡 30 天地圖挑戰 Day 17 縣市路燈 LED 化：22 縣市面（鋪滿全台，排在保護區之後）
  { layers: ["mapchallenge-day17-led-share-fill"], type: "mapchallengeDay17LedShare" },
  // 👃 30 天地圖挑戰 Day 19 異味陳情網格：自適應 H3 面（兩期兩份 source，同時只有一份有 feature）
  { layers: ["mapchallenge-day19-complaints-2025-fill", "mapchallenge-day19-complaints-2026-fill"], type: "mapchallengeDay19Complaints" },
  // 🏙️ 公共生活 OSM 覆蓋度 H3：鋪滿整個分析範圍的面層，排在最前會吞掉其下所有圖層的點擊
  //    （first-hit-wins）→ 與其他 H3 格一起放在大面積面層段。
  { layers: ["public-life-osm-coverage-fill", "public-life-osm-coverage-outline"], type: "publicLifeOsmCoverage" },
  countrySlot("KR", 3), // 南韓國家包（src/countries/kr/）
  // 航船布告的面（射擊區、施工區可達數十公里）：放面層段，避免吞掉海上測站與船點的點擊（B8）
  { layers: ["tw-nav-notices-fill"], type: "navNotice" },
  // 🏞️ 國家公園：大面積面層，排在道路、站點與 POI 之前會讓園區內的點擊先命中公園 → 放大面積面層段。
  { layers: ["national-parks-fill", "national-parks-outline"], type: "nationalParks" },
  // 原民／族語方言／客家文化重點發展區：鄉鎮級大面積面，排在點層之前會吞掉鄉鎮內所有點擊 → 放面層段
  { layers: ["indigenous-regions-fill", "indigenous-regions-outline"], type: "indigenousRegions" },
  { layers: ["indigenous-language-dialects-fill", "indigenous-language-dialects-outline"], type: "indigenousLanguageDialects" },
  { layers: ["hakka-cultural-zones-fill", "hakka-cultural-zones-outline"], type: "hakkaCulturalZones" },
  // G53 批 1（2026-11-09）國土利用監測變異點：逐點先、面次之；拉遠時點六角格看格內處數
  { layers: ["land-use-change-points-circle", "land-use-change-fill", "land-use-change-grid-hex"], type: "landUseChangeMonitoring" },
  // G53 批 1（2026-11-09）山坡地範圍：每縣市一個大面，排在其他點線面之後，不搶細節命中
  { layers: ["slopeland-swc-act-fill"], type: "slopelandSwcAct" },
  { layers: ["landslide-sensitive-zones-fill"], type: "landslideSensitiveZones" },
  // 台灣圖層補洞第一批（2026-12-23）：大範圍面排後面
  { layers: ["indigenous-reserved-land-fill", "indigenous-reserved-land-outline"], type: "indigenousReservedLand" },
  { layers: ["indigenous-traditional-territory-fill", "indigenous-traditional-territory-outline"], type: "indigenousTraditionalTerritory" },
  // 台灣圖層補洞第二批（2026-12-23）
  { layers: ["volcano-hazard-potential-fill", "volcano-hazard-potential-outline"], type: "volcanoHazardPotential" },
  { layers: ["national-park-zoning-fill", "national-park-zoning-outline"], type: "nationalParkZoning" },
  { layers: ["feeder-hosting-capacity-fill", "feeder-hosting-capacity-outline"], type: "feederHostingCapacity" },
  { layers: ["groundwater-recharge-zones-fill", "groundwater-recharge-zones-outline"], type: "groundwaterRechargeZones" },
  { layers: ["legislative-districts-11-fill", "legislative-districts-11-outline"], type: "legislativeDistricts11" },
  { layers: ["air-pollution-control-zones-fill", "air-pollution-control-zones-outline"], type: "airPollutionControlZones" },
  { layers: ["air-quality-zones-fill", "air-quality-zones-outline"], type: "airQualityZones" },
  // 即時 119 只到行政區的案件：鄉鎮面量（只畫有案件的鄉鎮），排在點線面之後
  { layers: ["fire119-live-district-fill"], type: "fire119Live" },
  // 🌾 FTW 田區（W2）：38.6 萬面覆蓋全台平原，密度遠高於上方任何面層
  //    → 放在整個陣列的**真正最末**，不搶任何點 / 線 / 面層的命中。
  //    只收 `-fill`：`-outline` 是同一批幾何的邊框，收了只是重複命中同一 feature。
  { layers: ["agri-ftw-fields-fill"], type: "agricultureField" },
  countrySlot("JP", 9), // 日本國家包（src/countries/jp/）
], applyRepPointClickAliases);

/**
 * 國土利用監測六角格篩選時以 fill-opacity 0 隱藏零權重格（不走 filter），queryRenderedFeatures 仍會命中。
 * 命中結果的 layer.paint 是逐 feature 求值後的值 → 丟掉 opacity 為 0 的六角格，讓點擊落到下一個條目（review F067）。
 */
export function dropHiddenLandUseHex<F extends { layer?: { id?: string; paint?: unknown } | null }>(features: F[]): F[] {
  return features.filter((feature) => {
    if (feature.layer?.id !== "land-use-change-grid-hex") return true;
    const opacity = (feature.layer.paint as Record<string, unknown> | undefined)?.["fill-opacity"];
    return typeof opacity !== "number" || opacity > 0;
  });
}

// V-5：面層的代表點 circle 沿用同一個 FeatureInfo 類型（點樣式下面層隱藏，點擊落在代表點上）
function applyRepPointClickAliases(entries: readonly GisLayerEntry[]): void {
  const fresh = entries.filter((entry) => !REP_POINT_ALIASED.has(entry));
  for (const entry of fresh) REP_POINT_ALIASED.add(entry);
  for (const { polygonLayerId, circleIds } of repPointClickLayerIds()) {
    for (const entry of fresh) if (entry.layers.includes(polygonLayerId)) entry.layers.push(...circleIds);
  }
}
applyRepPointClickAliases(GIS_LAYERS);
