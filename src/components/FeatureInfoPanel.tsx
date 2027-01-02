// Feature 點擊資訊 popup — registry dispatch 外殼。
//
// 各 layer 的 panel 元件在 src/components/featureInfo/*Panels.tsx（按 domain 分檔），
// layerType → 元件對應在 featureInfo/registry.tsx。新增 layer popup 只要：
// 1) 對應 domain 檔寫 panel 元件  2) registry.tsx 加 PANEL_REGISTRY + HEADER_LABELS 各一行。
import { KR_DATA_KEYS } from "../countries/kr/keys";
import { IE_DATA_KEYS } from "../countries/ie/keys";
import { PH_DATA_KEYS } from "../countries/ph/keys";
import { VN_DATA_KEYS } from "../countries/vn/keys";
import { TH_DATA_KEYS } from "../countries/th/keys";
import { ID_DATA_KEYS } from "../countries/id/keys";
import { CN_DATA_KEYS } from "../countries/cn/keys";
import { UST_AREA_KEYS, UST_DATA_KEYS, UST_METRIC_KEYS } from "../countries/ust/keys";
import { US_DATA_KEYS } from "../countries/us/keys";
import { NO_DATA_KEYS } from "../countries/no/keys";
import { EE_DATA_KEYS } from "../countries/ee/keys";
import { NL_DATA_KEYS } from "../countries/nl/keys";
import { CH_DATA_KEYS } from "../countries/ch/keys";
import { LU_DATA_KEYS } from "../countries/lu/keys";
import { AT_DATA_KEYS } from "../countries/at/keys";
import { FI_DATA_KEYS } from "../countries/fi/keys";
import { DK_DATA_KEYS } from "../countries/dk/keys";
import { MT_DATA_KEYS } from "../countries/mt/keys";
import { SG_DATA_KEYS } from "../countries/sg/keys";
import { KH_DATA_KEYS } from "../countries/kh/keys";
import { TL_DATA_KEYS } from "../countries/tl/keys";
import { BN_DATA_KEYS } from "../countries/bn/keys";
import { MY_DATA_KEYS } from "../countries/my/keys";
import { IN_DATA_KEYS } from "../countries/in/keys";
import { LA_DATA_KEYS } from "../countries/la/keys";
import { MO_DATA_KEYS } from "../countries/mo/keys";
import { HK_DATA_KEYS } from "../countries/hk/keys";
import { FR_DATA_KEYS } from "../countries/fr/keys";
import { CA_WAVE_KEYS } from "../countries/ca/keys";
import { G53_SELF_FOOTER_KEYS } from "../data/atlasLayerTypes";
import { useEffect, useRef, type CSSProperties } from "react";
import { X } from "lucide-react";
import { COLORS, SURFACE, LIGHT, FONT_CJK, RADIUS, FONT_SIZE } from "../styles/designTokens";
import type { FeatureInfo } from "../types";
import type { ReservoirContext } from "../data/reservoirContextLoader";
import { PANEL_REGISTRY, HEADER_LABELS } from "./featureInfo/registry";
import { WaterReservoirContextPanel } from "./featureInfo/waterPanels";
import { DARK_FEATURE, LIGHT_FEATURE, FeatureThemeProvider } from "./featureInfo/featureTheme";
import { SourceFooter, SourceFooterModeProvider } from "./featureInfo/shared";
import { popupSourceMode } from "../data/layerSourceInfo";
import { THEMES } from "./sidebar/layerCatalog";
import { LAYER_MANIFEST, type LayerManifestEntry } from "../data/layerManifest";
import { useLocale } from "../state/localeStore";
import { localizeLayerName, localizeSectionTitle, type I18nContext } from "../i18n/layerText";
import "./featureInfo/featureInfo.css";

// layerType 白名單：這些 panel 已經有自己的溯源 UI，不需要（也不該疊加）中央 SourceFooter。
// - chatHighlight：AI 助手標記點，非資料圖層，不顯示來源。
// - publicToilet / disasterShelters / nationalParks：panel 內把常數 source_org/license/url
//   併進 props（上游 feature 本身沒有這些欄位，是 panel 端補的產品知識），中央版讀不到這些
//   enrich 後的值，硬套會錯誤顯示「來源資訊待補」。
// - networkStructuresPanels 9 個 layerType：整份檔案走自訂 SourceRows（欄位命名慣例是
//   source_name/source_date/retrieved_at，不是中央版讀的 source_org/license/fetched_at），
//   兩種 schema 對不上，中央版一樣會誤判成「無來源」。
const FOOTER_SELF_MANAGED_LAYER_TYPES = new Set<string>([
  // 南韓第 3–5 波 18 層：panel 自掛 SourceFooter
  ...KR_DATA_KEYS,
  ...IE_DATA_KEYS,
  ...PH_DATA_KEYS,
  ...VN_DATA_KEYS,
  ...TH_DATA_KEYS,
  ...ID_DATA_KEYS,
  ...US_DATA_KEYS,
  ...NO_DATA_KEYS,
  ...EE_DATA_KEYS,
  ...NL_DATA_KEYS,
  ...CH_DATA_KEYS,
  ...LU_DATA_KEYS,
  ...AT_DATA_KEYS,
  ...FI_DATA_KEYS,
  ...DK_DATA_KEYS,
  ...MT_DATA_KEYS,
  ...SG_DATA_KEYS,
  ...KH_DATA_KEYS,
  ...TL_DATA_KEYS,
  ...BN_DATA_KEYS,
  ...MY_DATA_KEYS,
  ...IN_DATA_KEYS,
  ...LA_DATA_KEYS,
  ...MO_DATA_KEYS,
  ...HK_DATA_KEYS,
  ...FR_DATA_KEYS,
  "usAdminBoundaries",
  "usPopulation",
  "usCountySocioeconomic", "usCountyHousing", "usNibrsCounty", "usPresident2024", "usCountyRisk", "usCountyBusiness", "usCountyLivestock", "usLegislativeDistricts", // 美國第 2 波自訂層：usPanels 自掛 SourceFooter
  ...UST_AREA_KEYS, // 美國屬地：ustPanels 自掛 SourceFooter
  ...UST_DATA_KEYS,
  ...UST_METRIC_KEYS,
  ...CN_DATA_KEYS,
  ...CA_WAVE_KEYS, // 加拿大第 3–8 波：makePhPanel 自掛 SourceFooter
  "twMarineHeat", // 台灣圖層延伸 B6：海洋熱浪／珊瑚熱壓力 panel 依兩層各自掛 SourceFooter
  ...G53_SELF_FOOTER_KEYS, // G53 批 1：analytics PMTiles 無來源欄，atlasPanels withG53Footer 自掛
  "ieCoillteRecreation", "ieCoillteForestRoads", // 站主限定 Coillte：panel 自掛 SourceFooter（makeIePanel）
  // 2024 投開票所：RPC feature 無來源欄，panel 補中選會出處／OGDL-1.0 並自掛 SourceFooter
  "pollingStations2024",
  // 2026 議員選區：RPC feature 無來源欄，panel 補中選會出處／OGDL-1.0 並自掛 SourceFooter
  "councilDistricts2026",
  // 即時 119 案件／警廣即時路況（站主限定）：RPC feature 無來源欄，panel 自掛 SourceFooter
  "fire119Live", "pbsRoadEventsLive",
  "pelyrVessel", // 日本周邊即時船舶（站主限定）：依 source_id 署名，panel 自掛 SourceFooter
  // 台灣圖層延伸 B8：R2 即時快照三層，panel 自掛 SourceFooter（來源機關＋data.gov.tw／CWA 開放資料頁）
  "dengueCluster", "navNotice", "tideSwellAlert",
  // 道路挖掘施工：多機關來源，panel 依 src 自掛 SourceFooter
  "roadExcavation",
  // 2026 選舉活動（站主限定）：RPC feature 只有逐場來源連結，panel 補圖層層級的來源說明並自掛 SourceFooter
  "electionEvents2026",
  "chatHighlight",
  // VPB-4：feature／tile 無來源欄，panel 補官方出處並自掛 SourceFooter（原本顯示「來源資訊待補」）
  "immigrationOffice", "pollutionPenalty", "youbikeFullness", "groundwater",
  // feature 無來源欄，panel 補有依據的固定出處並自掛 SourceFooter（原本顯示「來源資訊待補」）
  "popCount", "h3Population",
  // VPB-28：AED／長照 tile 只有官方原始欄位、無來源欄，panel 補衛福部出處並自掛 SourceFooter（其餘醫療層沿用 feature 自帶來源）
  "medicalPOI",
  "jpMedicalAreasPrimary", "jpMedicalAreasSecondary", "jpMedicalAreasTertiary",
  "jpPopulationMesh1km", "fireIsochrone",
  "satellite", // 衛星：feature 無來源欄位，panel 補 Space-Track／UCS 常數並自掛 SourceFooter
  "landslideAnnual", // 年度崩塌地：tile 無來源欄，panel 補署名／授權並自掛 SourceFooter
  "householdRegistrationBranch", // 戶政辦公據點（B3）：tile 無來源欄，panel 補戶政司出處並自掛 SourceFooter
  // G36：PMTiles tile 無來源欄，panel 依 src／常數自掛 SourceFooter
  "fireHydrant",
  "trafficAccidents2025",
  "trafficAccidents2026",
  "trafficAccidentsTaichungA3",
  "twTaoyuanReportGrid", "twAccidentHotspots", // 衍生資料，panel 自掛來源頁腳
  "speedZoneSegment", // 區間測速推算路段：每筆帶 src_url、無 source_org，panel 自掛來源頁腳
  "eduSchoolEnrollment", "learningSites", // 學校學生數、終身學習據點：panel 自掛來源頁腳（GeoJSON 不帶 source_org）
  "techEnforcement", // 科技執法設備：panel 自掛來源頁腳（GeoJSON 每點帶 src_urls，不帶 source_org）
  "jpTrafficAccidents2025", // 日本 C083：PMTiles tile 無來源欄，panel 自掛 SourceFooter
  // 全球重大事件：來源是逐筆報導網址，panel 自己列「位置來源／報導來源」，沒有就不顯示（不放「來源資訊待補」）
  "globalEvent",
  // 集會與活動：每場活動在清單內自己列來源連結（多來源、逐場不同）
  "publicGathering",
  "analysisResult", // Agent 暫時分析結果：面板自帶「暫時分析結果 · 非完整來源圖層」footer
  // 區域統計：feature 只帶 R2 來源紀錄的 publisher／license／source_url（不是中央版讀的 source_org），
  // 中央版會一律誤判成「來源資訊待補」；panel 自掛 SourceFooter 並依語系翻機關與授權。
  "regionalStatistic",
  "publicToilet",
  // 日本第一波三層：tile 無來源欄，panel 補出典／授權並自掛 SourceFooter
  "jpEvacuationSites",
  "jpPublicOffices",
  "jpBusStops",
  // 日本第二波面層：panel 自掛出典（A33 另含各縣原典與京都府 license_note）與授權
  "jpLandslideWarningAreas",
  "jpInlandFloodAreas",
  // 日本第三波面層：panel 自掛出典與授權
  "jpZoningUseDistricts",
  "jpNationalForests",
  // 日本第四波：panel 自掛出典與授權（福祉另含自治體別 license_note）
  "jpWelfareDisability",
  // 淹水潛勢 10 情境：tile 無來源欄，panel 補水利署出處／授權並自掛 SourceFooter
  "waterFloodExtreme",
  "jpWelfareChild",
  "jpMajorRoads",
  "jpMunicipalRoads",
  "jpExpressways",
  // 英國第 0b 波：panel 自掛四地各自的署名與授權
  "gbAdminBoundaries",
  // 南韓第 0 波：panel 自掛 SGIS／admdongkor 署名
  "krAdminBoundaries",
  // 南韓 KRH-1：panel 自掛 KOGL 3／平台標籤 footer
  "krEcologyNaturalness",
  "krWasteDisposalRules",
  "krBusStops",
  "krRailStations",
  "krAirports",
  "krPorts",
  "krNationalRoads",
  "krRailLines",
  "krFuelStations",
  "krPowerPlants",
  "krRenewables",
  "krPowerLines",
  "krSubstations",
  "krPowerTowers",
  "krOilGas",
  "caAdminBoundaries",
  "ieAdminBoundaries",
  "phAdminBoundaries",
  "phPopulation",
  "vnAdminBoundaries",
  "vnPopulation",
  "thAdminBoundaries",
  "thPopulation",
  "idAdminBoundaries",
  "idPopulation",
  "idRuralDevelopment",
  "cnAdminBoundaries",
  "cnPopulation",
  "caTransitStops",
  "caAirportsPorts",
  "caMajorRoads",
  "caRailways",
  "caPowerPlants",
  "caWindTurbines",
  "caPowerGrid",
  "caOilGas",
  "caPopulationCentres",
  "caFederalDistricts",
  "caPostalFsa",
  "caIndigenousLands",
  "caDeprivation",
  "caRents",
  "caPlaceNames",
  "caClimateStations",
  "caAqhiStations",
  "caRadiationStations",
  "caNpriFacilities",
  "caWastewaterSystems",
  "caEarthquakes",
  "caEarthquakesLive",
  "phOpenaqAir",
  "caPopulationGrid",
  "gbSmallAreaBoundaries",
  "gbMaritimeLimits",
  "gbBuiltUpAreas",
  "gbGreenspace",
  "gbSportsFacilities",
  "gbGolfCourses",
  "gbCemeteries",
  "gbRivers",
  "gbHydroStations",
  "gbFloodDefenceAssets",
  "gbCoastalErosionRisk",
  "gbBathingWaters",
  "gbTransportHubs",
  "gbStationUsage",
  "gbLondonRailLines",
  "gbLondonStations",
  "gbRailReplay",
  "gbLondonBikePoints",
  "gbLondonJamCams",
  "gbLondonChargingZones",
  "gbMajorRoads",
  "gbBridgesTunnels",
  "gbRoadFacilities",
  "gbPublicFacilities",
  "gbPlacesOfWorship",
  "gbCompanies",
  "gbManufacturing",
  "gbFuneral",
  "gbAquaculture",
  "gbSoilParentMaterial",
  "gbPlanningConstraints",
  "gbBrownfield",
  "gbRecyclingCentres",
  "gbWastePermits",
  "gbPollutionInventory",
  "gbPollutionInventoryEngland",
  "gbNoise",
  "gbTrafficCountsAadf",
  "gbProtectedAreas",
  "gbMarineProtectedAreas",
  "gbWoodland",
  "gbForestRecreation",
  "gbTrails",
  "gbOpenAccessLand",
  "gbTreeProtection",
  "gbPowerPlants",
  "gbRenewables",
  "gbPowerLines",
  "gbSubstations",
  "gbFuelStations",
  "gbOilGasFields",
  "gbSchools",
  "gbHealthFacilities",
  "gbCareHomes",
  "gbCareServices",
  "gbFireStations",
  "gbCourts",
  "gbCulturalFacilities",
  "gbArtsVenues",
  "gbVisitorExperience",
  "gbSurplusLand",
  "gbGroundStability",
  "gbLandslide",
  "gbRadon",
  "gbRadiation",
  "gbEarthquakes",
  "disasterShelters",
  "nationalParks",
  // 日本第二輪自然保育三層＋DID：panel 自掛 SourceFooter
  "jpNaturalParkAreas2015", "jpNationalParksMoe", "jpWildlifeProtectionMoe", "jpDid",
  "osmBridgeCarriers",
  "osmBridgeFootprints",
  "officialBridgesNewTaipei",
  "bridgeComparisonNewTaipei",
  "tainanBridgeInspections",
  "officialBridgesHsinchu",
  "taipeiRoadTunnels",
  "tainanRoadTunnels",
  "changhuaTrafficSignals",
  // 全臺橋梁研究 2 層（站主限定）：panel 自帶 BSS 來源／擷取時間／授權狀態列。
  "bssNationalBridgePreview", "bssNationalBridgePointsPreview", "bridgeResilienceTwinCity",
  // 公車擁擠模擬：feature 只有路段欄位，panel 自掛模型來源。
  "busCrowdingSim",
  "busCrowdingSimVehicle",
  // 交通可及性（公開模擬資料家族）：panel 自掛 OSM／GHSL／TDX 來源。
  "transitReachGrid",
  "transitReachPlayback",
  // 國道逐車模擬（模擬面板）：panel 自掛 TDCS 出處與推算說明。
  "freewayTdcsSim",
  // 30 天地圖挑戰 Day 4 群聚：panel 自掛 GHSL／設施來源。
  "mapchallengeDay04Population", "mapchallengeDay04Facility", "mapchallengeDay04Overlap", "mapchallengeDay04ScaleTcCh",
  // 30 天地圖挑戰 Day 5 視野：panel 自掛路線線形／視線推估出處。
  "mapchallengeDay05SeaView", "mapchallengeDay05SeaViewRuns",
  // 30 天地圖挑戰 Day 6 復古：panel 自掛 THCTS 出處與授權。
  "mapchallengeDay06Coast", "mapchallengeDay06Taipei1932", "mapchallengeDay06Temples1921", "mapchallengeDay06Lighthouses",
  // 30 天地圖挑戰 Day 8 烏托邦：panel 自掛研究推估口徑與來源。
  "mapchallengeDay08Access", "mapchallengeDay08Parks", "mapchallengeDay08Sites",
  "mapchallengeDay09UrbanRural",
  // 30 天地圖挑戰 Day 17 光與暗：panel 自掛 NASA Black Marble／OSM／保護區來源。
  "mapchallengeDay17DarkSky", "mapchallengeDay17DarkRoads", "mapchallengeDay17LedShare",
  // 30 天地圖挑戰 Day 19 氣味：panel 自掛公害陳情／潛勢來源／環保裁處出處。
  "mapchallengeDay19Complaints", "mapchallengeDay19Potential", "mapchallengeDay19Penalties", "mapchallengeDay15Human", "mapchallengeDay15Eco", "mapchallengeDay15Quadrant", "mapchallengeDay21OsmRoads",
  // 衛星植被擾動（實驗）：panel 自掛 NASA OPERA／Sentinel-2 出處。
  "operaDistEvents", "operaDistQuake", "largeLandslideSites",
  // 30 天地圖挑戰 Day 23 味覺：panel 自掛財政部稅籍登記來源。
  "mapchallengeDay23TasteTerms", "mapchallengeDay23TasteVariants", "mapchallengeDay23TastePlaces", "mapchallengeDay23TasteForeign", "mapchallengeDay23TasteKr", "mapchallengeDay23TasteGb", "mapchallengeDay23TasteJp",
  // 縣市間遷徙流向：panel 自掛內政部戶政司來源。
  "twCountyMigrationFlows",
  "transitAccessGrid",
  "transitAccessPlayback",
  // 土壤液化 owner-only 8 層：tile 沒有來源欄位，panel 補官方機關常數並自掛 SourceFooter。
  "soilLiquefactionPotential", "weakSoilClay0To5", "weakSoilSand0To5", "weakSoilClay5To10",
  "weakSoilSand5To10", "weakSoilClay10To20", "weakSoilSand10To20", "liquefactionMonitoringSites",
  // 水質與污水 4 層：上游 source 欄位含內部表名，panel 改掛人類可讀來源的 SourceFooter。
  "riverRpiStations", "waterQualityStations", "sewageTreatmentPlants", "drinkingWaterProtectionZones",
  // 環境第二波 9 層：同上，panel 自掛人類可讀來源（即時層 feature 只有 RPC 欄位）。
  "seaWaterQualityStations", "riverRpiSegments", "pm25ManualStations", "dioxinStations", "incineratorEmissions",
  "nuscGammaRadiation", "waterEffluentLive", "cemsStackLive", "cwaUvDaily",
  // 日本氣象廳即時 4 層：feature 只有 view 欄位，panel 自掛「気象庁・公共データ利用規約」出典。
  "jmaAmedas", "jmaWarnings", "jmaQuakes", "jmaVolcanoes",
  "jmaWbgt", "jmaSnowcap", "jmaAutumnLeaves", "jmaSakura", "jmaRainySeason",
]);

// layerKey → 主題中文名對照（供 header eyebrow「圖層群組 · 圖層名」使用）。
// 來源：Layers 側欄的 THEMES（sidebar/layerCatalog.ts），本檔唯讀引用、不改該檔。
// 多數圖層 layerType 與側欄 layer key 同名；統計/衍生/子類 layerType 對不到時，
// eyebrow 會 fallback 回單純的 HEADER_LABELS（維持既有行為）。
const LAYER_GROUP_TITLES: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  for (const theme of THEMES) {
    for (const group of theme.groups) {
      for (const layer of group.layers) {
        // 存原始主題字串（識別字）；顯示時中文取「宗教 Religion」→「宗教」，外文走 localizeSectionTitle
        map[layer.key] = theme.title;
      }
    }
  }
  return map;
})();

/**
 * 標題列的圖層名（顯示層）：中文用 HEADER_LABELS；外文先查 `popupHeader.<layerType>`，
 * 再借用同名圖層已翻好的名稱（多數 layerType 就是 manifest key），最後回退中文。
 */
function localizeHeaderLabel(layerType: string, zh: string, i18n: I18nContext): string {
  if (i18n.active === "zh-TW") return zh;
  const own = i18n.lookup(`popupHeader.${layerType}`);
  if (own) return own;
  const entry = (LAYER_MANIFEST as Partial<Record<string, LayerManifestEntry>>)[layerType];
  if (entry?.name) return localizeLayerName(layerType, entry.name, i18n).primary;
  return zh;
}

interface Props {
  feature: FeatureInfo;
  onClose: () => void;
  /** 點擊水庫時由 useReservoirContextLayer 提供：含水情/集水區/流域/最近河川 */
  reservoirContext?: ReservoirContext | null;
  /** 主題：深色（預設）/ 淺色。白底地圖時傳 false 讓 chrome 中性化 */
  isDarkTheme?: boolean;
}

export function FeatureInfoPanel({ feature, onClose, reservoirContext, isDarkTheme = true }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    panelRef.current?.focus();
  }, [feature]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const target = event.target as HTMLElement | null;
      const isEditable = target?.isContentEditable || target?.tagName === "INPUT"
        || target?.tagName === "TEXTAREA" || target?.tagName === "SELECT";
      if (isEditable || !panelRef.current?.contains(document.activeElement)) return;
      event.preventDefault();
      onCloseRef.current();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
  // 主題化 chrome 色票（僅中性面板/邊框/次要文字；accent 藍、狀態色、資料色兩主題共用）
  const c = isDarkTheme
    ? {
        panelBg: SURFACE.strong, // rgba(10,10,20,0.88) 半透浮層
        border: "rgba(100, 170, 255, 0.25)",
        textDim: COLORS.textDim,
      }
    : {
        panelBg: LIGHT.surfacePanel,
        border: LIGHT.border,
        textDim: LIGHT.textDim,
      };
  // 內容子面板（各 domain *Panels）走 context 讀主題色
  const featurePalette = isDarkTheme ? DARK_FEATURE : LIGHT_FEATURE;
  const i18n = useLocale();
  const groupTitleRaw = LAYER_GROUP_TITLES[feature.layerType];
  // 主題名：子群組標題多半是「點位」「面」這類幾何分類，不適合當 eyebrow，所以用主題
  const groupTitle = groupTitleRaw
    ? i18n.active === "zh-TW" ? groupTitleRaw.replace(/\s+[A-Za-z].*$/, "") : localizeSectionTitle(groupTitleRaw, i18n)
    : undefined;
  const headerLabel = localizeHeaderLabel(feature.layerType, HEADER_LABELS[feature.layerType], i18n);

  // 水庫類：若點到的水庫有 compare_id 且 context 已載入，改顯示完整 context panel
  const isReservoir =
    feature.layerType === "waterDam" || feature.layerType === "waterReservoirPoly";
  const compareId = feature.properties.compare_id;
  const hasCompareId = typeof compareId === "number" && compareId > 0;

  // 水庫 context 面板彙整水情/集水區/流域/最近河川等多個資料源，不是單一 feature.properties
  // 能代表的溯源對象，central footer 在這個分支略過（沿用 panel 各自）。
  const isReservoirContextView = Boolean(isReservoir && hasCompareId && reservoirContext?.reservoir);

  let content: React.ReactNode;
  if (isReservoirContextView) {
    content = <WaterReservoirContextPanel ctx={reservoirContext!} />;
  } else {
    const Panel = PANEL_REGISTRY[feature.layerType];
    content = Panel ? <Panel props={feature.properties} /> : null;
  }

  // content 為 null（BASELINE_NO_PANEL：無對應 panel，只顯示 header）時不掛 footer——
  // 目標是「PANEL_REGISTRY 會渲染的 panel 都有 footer」，不是空白內容也硬掛一行待補。
  // 來源列模式（spec §5.2）：圖層側已有機關＋授權的不顯示；逐筆不同的留一行精簡來源；圖層側補不到的沿用一行來源。
  const sourceMode = popupSourceMode(feature.layerType);
  const showCentralFooter = sourceMode !== "none" && content != null && !isReservoirContextView && !FOOTER_SELF_MANAGED_LAYER_TYPES.has(feature.layerType);

  // CCTV 內嵌即時影像需要較大空間，只加寬此類 popup（影像框 width:100% 會跟著放大）
  const isCctv = feature.layerType === "cctv";
  return (
    <FeatureThemeProvider palette={featurePalette}>
    <div
      ref={panelRef}
      tabIndex={-1}
      style={{
        width: isCctv ? 460 : 280,
        maxWidth: "92vw",
        maxHeight: "80vh",
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        background: c.panelBg,
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        border: `1px solid ${c.border}`,
        // 開啟時程式 focus 只為了接 Esc；容器不是可操作控制項，不畫瀏覽器預設 focus 外框（設計規範 §5.2 框色固定）
        outline: "none",
        borderRadius: RADIUS.xl,
        padding: "12px 14px",
        fontFamily: FONT_CJK,
        "--fi-border-soft": featurePalette.borderSoft,
      } as CSSProperties}
    >
      {/* Close button */}
      <button
        type="button"
        className="fi-close"
        aria-label={i18n.t("popup.common.close")}
        title={i18n.t("popup.common.close")}
        onClick={onClose}
        style={{
          position: "absolute",
          top: 8,
          right: 8,
          background: "none",
          border: "none",
          color: c.textDim,
          cursor: "pointer",
          padding: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <X size={14} />
      </button>

      {/* Header eyebrow：圖層群組 · 圖層名（對不到群組時 fallback 回單純標籤） */}
      <div style={{ fontSize: FONT_SIZE.xs, color: c.textDim, letterSpacing: 1.2, marginBottom: 6, paddingRight: 20, flexShrink: 0 }}>
        {groupTitle ? `${groupTitle} · ${headerLabel}` : headerLabel}
      </div>

      <div style={{ overflowY: "auto", minHeight: 0, flex: 1 }}>
        <SourceFooterModeProvider value={sourceMode}>
          {content}
          {showCentralFooter && <SourceFooter props={feature.properties} />}
        </SourceFooterModeProvider>
      </div>
    </div>
    </FeatureThemeProvider>
  );
}
