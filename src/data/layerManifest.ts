import { extensibleRecord, onRecordExtended, setRecordOrder } from "../countries/slots";
import { layerIndexRow } from "./layerIndex";
import type { PackLayerKey } from "../countries/packKeys";
import type { CountryCode } from "../constants/countries";
import type { LongTermSpec } from "./layerLongTerm";
import { FOREST_RESERVE_PMTILES_URL } from "./forestReserveTypes";
import { industrialDensitySources } from "./industrialDensityTypes";
import { getStatisticsVisual } from "./statisticsVisuals";
import { COMPARISON_ENABLED_RECIPES, type ComparisonStatisticsLayerKey } from './comparisonStatisticsRecipes';
import { CORAL_REEF_COLOR } from "./coralReefTypes";
import { ELECTION_LAYER_COLOR } from "./electionEventsTypes";
import { JP_TRAFFIC_ACCIDENT_SEVERITY_OPTIONS } from "./jpTrafficAccidentsTypes";
import { TECH_ENFORCEMENT_EQUIP_OPTIONS, TECH_ENFORCEMENT_URL } from "./techEnforcementTypes";
import { SCHOOL_ENROLLMENT_UNLOCATED, SCHOOL_ENROLLMENT_URL, SCHOOL_LEVEL_OPTIONS } from "./schoolEnrollmentTypes";
import { LEARNING_KIND_OPTIONS, LEARNING_SITES_URL } from "./learningSitesTypes";
import { HOTSPOT_COLOR, HOTSPOT_URLS, TAOYUAN_REPORT_CLASSES, TAOYUAN_REPORT_URL } from "./trafficEnforcementTypes";
import { DISASTER_RESOURCE_HOLDER_OPTIONS, FIRING_AGENCY_OPTIONS, NUCLEAR_EPZ_KIND_OPTIONS, TAICHUNG_A3_VEHICLE_OPTIONS, TRAFFIC_ACCIDENT_CLASS_OPTIONS, TSUNAMI_SIREN_COLOR } from "./safetyG36Types";
import { WASTE_FACILITY_COLORS } from "./wasteFacilityColors";
import { AGRI_ENABLED_STATISTICS_RECIPES, type AgriStatisticsLayerKey } from "./agriStatisticsRecipes";
import { SOCIAL_ENABLED_STATISTICS_RECIPES, type SocialStatisticsLayerKey } from "./socialStatisticsRecipes";
import { LABOR_ENABLED_STATISTICS_RECIPES, type LaborStatisticsLayerKey } from "./laborStatisticsRecipes";
import { ENVIRONMENT_ENABLED_STATISTICS_RECIPES, type EnvironmentStatisticsLayerKey } from "./environmentStatisticsRecipes";
import { DEMOGRAPHICS_ENABLED_STATISTICS_RECIPES, demographicsDisclosure, demographicsDisplayLabel, type DemographicsStatisticsLayerKey } from "./demographicsStatisticsRecipes";
import { ADDICTION_ENABLED_STATISTICS_RECIPES, type AddictionStatisticsLayerKey } from "./addictionStatisticsRecipes";
import { LANDSLIDE_ENABLED_STATISTICS_RECIPES, type LandslideStatisticsLayerKey } from "./landslideStatisticsRecipes";
import { ATLAS_ENABLED_STATISTICS_RECIPES, atlasRecipeCountry, type AtlasStatisticsLayerKey } from "./atlasStatisticsRecipes";
import { TW_STATISTICS_PLACEMENT, twStatisticsSection } from "./statisticsTabThemes";
import { EDUCATION_PRESENTATION_VIEWS, type EducationPresentationViewKey } from "./statisticsPresentationViews";
import { statisticsManifestParams } from "./statisticsParamsSpec";
// ══════════════════════════════════════════════════════════════════
//  Layer Manifest — 一個 layer 的「登記資料」單一真實來源（AR-22）
// ══════════════════════════════════════════════════════════════════
//
// 問題：新增一層要碰 14 個檔案約 21 處（完整觸點表見 docs/development-rules.md §4）。
// 其中大約一半是**純登記**——同一份事實（這層叫什麼、什麼顏色、哪顆 icon、
// 資料從哪來、屬於哪個主題）被抄進 5、6 張表，抄漏就漂移，而且多半 tsc 擋不住
// （值錯不是型別錯）。
//
// 本檔把那份事實收成一處，其他表改成從這裡派生。
//
// ── 界線：什麼進 manifest、什麼不進 ────────────────────────────────
//   進：登記簿類觸點 —— LAYER_COLORS(#7) / THEMES 的 LayerDef(#8) /
//       LAYER_ICONS(#17) / UPSTREAM_REGISTRY(#18)，以及 legend(#13) /
//       popup(#15,#16) / params(#11) 的「指向」宣告。
//   不進：loader(#3) / hook(#5) / paint 表達式(#6) / legend 元件(#12) /
//       popup 元件(#14) —— 那些是實質邏輯，塞進 manifest 只會變成一個巨大的
//       什麼都有的檔案，退回原點。
//
// ── Phase 1 現況（5 試點層）────────────────────────────────────────
//   已派生（改這裡畫面就會變）：color / icon / name・label /
//     expandable / gated / upstream
//   僅宣告（Phase 3 才接線，但已有測試釘住宣告與現況一致）：
//     section / dataClass / source / legend / popup / params
//   等價證明（搬移期）：src/data/__tests__/layerGoldenSnapshot.test.ts 必須全綠
//     —— 搬移零失真才算數。⚠️ Phase 4 起該 fixture 只凍 3 個 section
//     （overlays / params / gisLayers）；已派生欄位改由 layerManifest.test.ts
//     逐 key 焊死，理由見 layerGoldenExtract.ts 的 FIXTURE_SECTIONS。
//
// ⚠️ import 方向：本檔只能 import `../types`、lucide-react，以及**零 import 的純色票
//    常數檔**（religionTypes / funeralTypes 等，見下方色票規約）。
//    layerCatalog / IconRailSidebar / upstreamRegistry 是**下游**，反向 import
//    會造成 cycle（layerVisibilityStore → layerCatalog → layerManifest 這條鏈上
//    任何回頭都會炸）。
//
// ── 色票規約：外部色票常數用「引用」不用「複製字面」──────────────────
//    宗教 / 殯葬 / 教育三組的色票 SSOT 是 `RELIGION_LAYER_COLORS` /
//    `FUNERAL_LAYER_COLORS` / `EDUCATION_LAYER_COLORS` —— 那些檔同時餵
//    LAYER_COLORS 與圖層自己的 paint 表達式，是**三邊共用**的單一真實來源。
//    把 hex 複製進 manifest 等於破壞它們的存在理由（改一邊漂移另一邊，
//    而且 tsc 不會叫）。所以 manifest 的 color 欄寫 `RELIGION_LAYER_COLORS.religionTemples`。

import type { LucideIcon } from "lucide-react";
import { LifeBuoy, CircleHelp } from "lucide-react";
import { US_DATA_SPECS } from "./usDataLayers";
import type { UsDataKey } from "./usDataKeys";
import { UST_DATA_SPECS, UST_NAME, ustSpecFiles, type UstCc } from "./ustDataLayers";
import { UST_METRIC_SPECS } from "./ustMetricLayers";
import type { UstAreaKey, UstDataKey, UstMetricKey } from "./ustDataKeys";
import { Banknote, Bed, Bird, Utensils, Cigarette, Wifi, Video, Radio, Network, LandPlot, TrainFront, TrainTrack, Factory, Church, Landmark, HeartHandshake, Sparkles, Camera, Cross, Briefcase, Flower, Grid3x3, Building2, CalendarDays, Theater, Library, Truck, Droplet, Flame, Timer, FlaskConical, Radiation, LayoutGrid, ShieldCheck, Trash2, PlaneTakeoff, Cable, Store, Mail, PackageCheck, Users, BookOpen, ShoppingBasket, Toilet, GraduationCap, Activity, Trees, Droplets, ThermometerSun, Mountain, Castle, PartyPopper, FerrisWheel, Tent, BedDouble, UtensilsCrossed, School, University, Accessibility, Map, Shapes, Baby, BarChart3, Shield, TreePine, Sprout, Ruler, Hammer, MapPin, Signal, Waves, Route, Footprints, PawPrint, Coins, Hospital, Stethoscope, Pill, HeartPulse, Clock, AlertCircle, ShieldAlert, AlertTriangle, Crosshair, Hexagon, Gavel, Scale, Lock, MapPinned, Search, Anchor, Bike, Tornado, Wind, Cloud, Lightbulb, CloudRain, Rewind, CloudLightning, Atom, Satellite, CloudSun, Thermometer, Moon, Sunset, MessageSquareWarning, CircleDot, Car, Biohazard, TreePalm, TreeDeciduous, Flower2, GitBranch, Dam, Gauge, Container, Brush, Recycle, Shirt, Battery, ShoppingCart, Warehouse, Fish, Layers, Plane, Ban, Bus, Ship, Receipt, Coffee, SquareParking, CircleParking, Zap, Power, Spline, TowerControl, Fuel, PlugZap, Sun, Radar, Volume2, Syringe, TestTube, ShieldPlus, Wine, MonitorSmartphone, Handshake, CigaretteOff, Package, House, CarFront, Siren, Construction, Leaf, Milestone, Shovel, Signpost, TrafficCone, Turtle, TrendingDown, BrickWall, Ticket, HousePlus, CreditCard, TrendingUp, Umbrella, Languages, Vote, Mailbox, Motorbike, ScanSearch, RadioTower, ArrowLeftRight, MountainSnow, Snowflake, CableCar, DoorOpen, FileText, Tag, Map as MapIcon, UsersRound, Dumbbell, TriangleAlert } from "lucide-react";
import type { LayerVisibility, FeatureInfo } from "../types";
import type { UpstreamRef } from "./upstreamRegistry";
import type { StatisticsLevel } from "./regionalStatisticsLoader";
import { RELIGION_LAYER_COLORS } from "./religionTypes";
import { GIBS_NIGHT_LIGHTS_LAYER_COLOR } from "./gibsNightLightsTypes";
import { JP_ACCOMMODATION_DENSITY_LAYER_COLOR, JP_ACCOMMODATION_DENSITY_SCALES } from "./jpTourismTypes";
import { NETWORK_STRUCTURES_COLORS } from "./networkStructuresTypes";
import { FUNERAL_LAYER_COLORS } from "./funeralTypes";
import { WELFARE_LAYER_COLORS } from "./welfareTypes";
import { EDUCATION_LAYER_COLORS } from "./educationTypes";
import {
  COMMON_REGISTRATION_BASE_COLOR, FACTORY_LOCATION_COLOR,
  INDUSTRIAL_PARK_COLOR, REGULATED_FACILITY_COLOR,
  INDUSTRIAL_PARK_COMPARISON_COLORS, COMPANY_GRID_SCALES,
} from "./businessRegistryTypes";
import { COMPANY_DEMOGRAPHICS_SCALES } from "./businessDemographicsTypes";
import { NOISE_LAYER_COLORS } from "./noiseTypes";
import { ENVIRONMENT_LAYER_COLORS } from "./environmentLayerTypes";
import { PUBLIC_LIFE_COLORS } from "./publicLifePalette";
import { HARM_REDUCTION_COLORS } from "./harmReductionTypes";
import { LANDSLIDE_LAYER_COLORS } from "./landslideTypes";
import { ATLAS_LAYER_COLORS } from "./atlasLayerColors";
import { BUS_CROWDING_REPRESENTATIVE_COLOR } from "./busCrowdingSimTypes";
import { BUS_CROWDING_SIM_ASSETS } from "./busCrowdingSimAssets";
import { TRANSIT_REACH_COLOR } from "./transitReachTypes";
import { FREEWAY_TDCS_SIM_COLOR } from "./freewayTdcsSimTypes";
import { FREEWAY_GANTRY_COLOR } from "./freewayGantryReplayTypes";
import { FREEWAY_CMS_COLOR } from "./freewayCmsReplayTypes";
import { TRANSIT_ACCESS_COLOR } from "./transitAccessTypes";
import { SPORTS_EVENTS_LAYER_COLOR, SPORTS_EVENT_ROUTES_LAYER_COLOR } from "./sportsEventTypes";
import { GATHERINGS_LAYER_COLOR } from "./publicGatheringTypes";
import { MAPCHALLENGE_DAY04_COLOR } from "./mapchallengeDay04Types";
import { MAPCHALLENGE_DAY05_COLOR } from "./mapchallengeDay05Types";
import { MAPCHALLENGE_DAY06_COLOR } from "./mapchallengeDay06Types";
import { MAPCHALLENGE_DAY08_COLOR } from "./mapchallengeDay08Types";
import { MAPCHALLENGE_DAY09_COLOR } from "./mapchallengeDay09Types";
import { MAPCHALLENGE_DAY17_DARK_SKY_COLOR, MAPCHALLENGE_DAY17_LED_COLOR, MAPCHALLENGE_DAY17_NIGHT_FALL_COLOR, MAPCHALLENGE_DAY17_ROADS_COLOR } from "./mapchallengeDay17Types";
import { MAPCHALLENGE_DAY21_COLOR } from "./mapchallengeDay21Types";
import { MAPCHALLENGE_DAY15_ECO_COLOR, MAPCHALLENGE_DAY15_HUMAN_COLOR, MAPCHALLENGE_DAY15_QUADRANT_COLOR } from "./mapchallengeDay15Types";
import { OPERA_DIST_ALERT_COLOR, OPERA_DIST_ANNUAL_COLOR, OPERA_DIST_EVENTS_COLOR, OPERA_DIST_QUAKE_COLOR } from "./operaDistTypes";
import { LARGE_LANDSLIDE_SITES_COLOR } from "./largeLandslideSitesTypes";
import { MAPCHALLENGE_DAY23_FOREIGN_COLOR, MAPCHALLENGE_DAY23_INTL_COLOR, MAPCHALLENGE_DAY23_PLACES_COLOR, MAPCHALLENGE_DAY23_TERMS_COLOR, MAPCHALLENGE_DAY23_VARIANTS_COLOR } from "./mapchallengeDay23Types";
import { MAPCHALLENGE_DAY19_COMPLAINTS_COLOR, MAPCHALLENGE_DAY19_PENALTIES_COLOR, MAPCHALLENGE_DAY19_POTENTIAL_COLOR } from "./mapchallengeDay19Types";

/**
 * 資料體質分級 —— 決定這層走哪條上線路徑、要不要進 deploy 腳本清單、
 * 能不能進 /embed 白名單。分級刻意對齊「前端怎麼拿到資料」而非「資料在講什麼」。
 *
 *   A 靜態 GeoJSON —— public/*.geojson 全量 fetch，OVERLAY_REGISTRY 驅動。
 *                     體積上限約 5MB，超過要改切 PMTiles。
 *   B 靜態切片 PMTiles —— HTTP Range 按需載入。⚠️ 必須同步 deploy/cloudflare/src/worker.js 目錄清單 +
 *                     deploy 腳本清單（觸點 #20，PT-1 曾因漏此步 13 層全站 404）。
 *   C 動態資料 —— Supabase RPC / 即時 API 餵 setData。必須註冊 loadingRegistry
 *                （規則 3），且時間相依一律走 timeStore 訂閱（規則 6）。
 *   D 自行接線 —— **沒有 OVERLAY_REGISTRY entry**：Three.js / WebGL CustomLayer，
 *                 或 hook 自己 addSource/addLayer（fireEvents 走 Supabase RPC、
 *                 worldTrashDebris 走靜態 geojson、fireIsochrone 走 PMTiles factory）。
 *                 分級看的是「派生機制適不適用」不是「資料長什麼樣」——沒有 registry
 *                 entry 就沒得派生，真實來源改記在 source 的 note。
 *                 manifest 的 source 欄位走 kind:"custom"。
 */
export type LayerDataClass = "A" | "B" | "C" | "D";

/**
 * 單一 OVERLAY_REGISTRY config 的來源描述。形狀跟著 dataClass 走 ——
 * 測試會驗它與 OVERLAY_REGISTRY 對得上。
 *
 * ⚠️ 少數 key 在 OVERLAY_REGISTRY 有**多筆同 id 的 config**（`propertyValueGrid` 三尺度、
 *    `stationsTRA` / `waterRivers` / `waterReservoirs` 各 2 筆）——那些 entry 的 `source`
 *    寫成 `LayerSource[]`，見 `LayerManifestEntry.source`。
 *    ⚠️ 多筆的 `kind` **不保證同質**（`waterReservoirs` = pmtiles 面 + geojson 壩體點）。
 *    共用 `sourceId`（教育 edu-schools ×7、運動場館 ×5）是**完全不同的事**：
 *    那是多個 key 各自一筆 config 指向同一份資料，仍寫單數形。
 */
export type LayerSource =
  | { kind: "geojson"; sourceId: string; url: string }
  | {
      kind: "pmtiles";
      sourceId: string;
      url: string;
      sourceLayer?: string;
      minzoom: number;
      maxzoom: number;
      /** 與此切片同版、但不另建 layer toggle 的小型契約檔。 */
      companionAssets?: string[];
    }
  /** dynamicData：source 以空 FeatureCollection 起手，由 loader 按日 setData 餵入 */
  | { kind: "supabase"; sourceId: string; fallbackUrl: string }
  /**
   * 無 OVERLAY_REGISTRY entry（Three.js CustomLayer 等）—— note 說明資料實際從哪來。
   *
   * `staticAssets`：本層自己 fetch 的**靜態檔相對路徑**，寫法同 `url`（`"./dir/file"`）。
   * ✅ **已追認（2026-08-12 owner）**：其他三種 kind 的檔路徑都在結構化欄位（`url` /
   * `fallbackUrl`）裡，只有 `custom` 把它埋在 `note` 的自由文字中 —— 而 `custom`
   * 恰好是**唯一沒有 OVERLAY_REGISTRY 可交叉驗證**的那種，等於部署契約檢查最需要
   * 機械枚舉的一群反而只剩人腦。觸點 #20 的 5 個缺口（hillshade / flood /
   * fishery×3 / power_poles）能長期潛伏，這是結構性原因之一。
   * 本欄把那份事實抬成結構化資料，`deployContract` 測試逐檔斷言它有被部署。
   * `note` 原文一律保留不動（人讀敘事與機器讀清單各司其職）。
   *
   * 沒有靜態檔的層（純 Supabase RPC / 純 WebGL 特效）不寫本欄 —— 缺席即「無靜態檔」，
   * 不需要 null 佔位。glob 型引用（`fireIsochrone` 的 `public/fire/*.pmtiles`）
   * 也不寫：本欄是**具體檔路徑**清單，塞 glob 會讓下游 parser 無法逐檔比對。
   */
  | { kind: "custom"; note: string; staticAssets?: string[] };

/**
 * 圖層名稱（layer-panel-unify P2）。面板同一行顯示：中文主名＋外文小字＋來源標籤。
 * - `zh`：中文主名（含中文口徑，例「急性病床（每萬人口）」）
 * - `alt`：外文名（英文或日文），沒有就省略
 * - `qualifier`：來源、版本或限定詞（例「国土地理院」「2014」「5/10 min」），同名多層靠它區分
 */
export interface LayerName {
  zh: string;
  alt?: string;
  qualifier?: string;
}

/** `name` → 整串名稱：`中文 外文（限定詞）`。搜尋同時索引三段，所以中文、外文、來源都搜得到。 */
export function composeLayerLabel(name: LayerName): string {
  return `${name.zh}${name.alt ? ` ${name.alt}` : ""}${name.qualifier ? `（${name.qualifier}）` : ""}`;
}

/** manifest 寫名稱的唯一入口：同時產生 `name` 與由它組出的 `label`，兩者不會不同步。 */
export function layerName(name: LayerName): { name: LayerName; label: string } {
  return { name, label: composeLayerLabel(name) };
}

/**
 * 圖層的國家主體（議題 1「國家主體化」PR 4）：國家碼，或不分國家的世界、模擬入口。
 * `layerCatalog.ts` 的 `ThemeScope` 是它的別名。定義在這裡而非 catalog，避免 manifest ↔ catalog 互相 import。
 */
export type LayerCountry = CountryCode | "WORLD" | "SIM";

/** sidebar 座標：THEMES 的主題 title + 子群 title（Phase 1 只宣告，不派生位置） */
export interface LayerSection {
  theme: string;
  group: string;
}

/**
 * 全部 entry 共同的欄位 —— **刻意不含 THEMES LayerDef 那一組**
 * （`section` / `name` / `label` / `expandable` / `gated`）。
 * 那一組的真值來源是 THEMES 的 LayerDef，而 10 個 orphan key 根本沒有 LayerDef，
 * 所以它們整組一起消失，見下方 `LayerManifestEntry` 的兩個變體。
 */
interface LayerManifestBase {
  // ── 身分 ──
  /** LayerVisibility 的 key，與 record 的 key 相同（冗餘但讓單筆 entry 可獨立閱讀） */
  key: keyof LayerVisibility;

  // ── 已派生：改這裡畫面就會變（三張 348-key 全量表，orphan 也在裡面）──
  /** 代表色 hex（sidebar 圓點 / 部分 paint 的 fallback） */
  color: string;
  /** lucide icon **元件參照**（不是字串——字串→元件需要一張 name map，
   *  等於把整包 lucide-react 拉進 bundle，或再養一張手寫表，兩者都自我打臉） */
  icon: LucideIcon;
  /** 資料血緣（對應 taipei-gis-analytics catalog dataset），形狀同 UPSTREAM_REGISTRY */
  upstream: UpstreamRef;

  // ── 僅宣告：Phase 3 接線，但已有測試釘住與現況一致 ──
  dataClass: LayerDataClass;
  /**
   * 單一 config → 寫單數形；**同 key 多 config** → 寫陣列，且**順序必須與
   * OVERLAY_REGISTRY 內的出現順序相同**（測試逐位對齊比對）。
   * 順序是 load-bearing：它決定 layer 疊放，Phase 3 由 manifest 派生 `GIS_LAYERS`
   * 時又是 first-hit-wins，重排會靜默改掉點擊命中的那一層。
   * `kind:"custom"` 無 registry entry 可多配，只能單數形。
   *
   * ⚠️ **陣列各元素的 `kind` 不保證同質**（批 6 `waterReservoirs` 證偽了原本的同質假設：
   * 水庫面是 PMTiles、壩體點是 GeoJSON，同一個 toggle 兩種載入路徑）。
   * `dataClass` 只有一個值，混合時取**上線路徑最重**的那個：
   * `pmtiles → B` ＞ `supabase → C` ＞ `geojson → A`
   * （B 背著 nginx location + deploy 清單的義務，漏了會 404；A 只是一支 fetch）。
   * 用 precedence 而非「首元素的 kind」是因為 precedence 與陣列順序無關 ——
   * 順序服務的是疊放語意，不該連帶決定體質。
   */
  source: LayerSource | LayerSource[];
  /**
   * 圖例群組 id —— 同一組 key 共用一份圖例元件時填同一個 id
   * （例：urbanZoningTaipei / urbanZoningNewTaipei 共用 UrbanZoningLegend）。
   * null = 有意識地不需要圖例（單色 POI / 純線層，鐵則 2 不適用）。
   */
  legend: string | null;
  /**
   * popup 的 FeatureInfo layerType。**不保證與 key 同名**
   * （newsEvents 的 layerType 是 "newsEvent"）—— 這正是要收進 manifest 的漂移點。
   * null = 沒有可點選物件。
   *
   * **一個 key 對多個 layerType** → 寫陣列，且**順序必須與 GIS_LAYERS 的出現順序相同**
   * （測試逐位對齊比對）。`earthquakeReplay` 是首例：同一個 toggle 建出 5 個 layer，
   * 其中測站點（`eq-replay-station-circle` → `earthquakeReplayStation`）與鄉鎮面
   * （`eq-replay-town-fill` → `earthquakeReplayTown`）**各自有 GIS_LAYERS 條目、
   * 各自有 panel 元件**。只宣告一個 = 已知為假，Phase 3 依 popup 派生 GIS_LAYERS 時
   * 會靜默丟掉另一個的接線。
   *
   * ⚠️ 順序 load-bearing 但**不代表相鄰**：GIS_LAYERS 是 first-hit-wins，
   * 點層排在前段、大面積面層刻意排在末段（earthquakeReplay 兩筆分別在第 90 / 286 列），
   * 陣列只保證兩者的相對先後，Phase 3 派生仍需要 README 已登記的 `clickPriority` 欄位。
   */
  popup: FeatureInfo["layerType"] | FeatureInfo["layerType"][] | null;
  /**
   * 參數控件規格佔位（Phase 4 才把 useLayerParamsRuntime 的 case 派生掉）。
   * 現在只記「有幾個控件、各是什麼型別」，讓測試能釘住宣告不漂移。
   */
  params: { count: number; kinds: ("slider" | "toggle" | "select" | "multiSelect" | "palette" | "linkedSelect" | "playback")[] } | null;

  // ── 人讀 ──
  /** 一句話說明這層在講什麼（給 sidebar tooltip / 資料源瀏覽器 / BYOK 對話用） */
  description: string;
  /** 主題標籤（跨主題檢索用，非 sidebar 分區） */
  topics: string[];

  // ── 長期時間 ──
  /**
   * 能看長期變化的圖層才寫（涵蓋超過 30 天、隨時間變化有意義）；缺席＝不適用（靜態或即時）。
   * 類別、涵蓋、粒度、資料檔、能否加總、斷點、細節分層。規範：`docs/features/longterm-time/STANDARD.md`；
   * 型別與各欄說明見 `layerLongTerm.ts`，檢查見 `__tests__/layerLongTerm.test.ts`。
   */
  longTerm?: LongTermSpec;

  // ── 資料時區 ──
  /**
   * 上游按哪個時區切「一天」（IANA 名稱，如 `Europe/London`）；缺席＝`Asia/Taipei`。
   * 依日期取資料（日期進 URL／檔名、RPC 帶日期、依日界篩快照）的外國圖層必寫，
   * 取資料時用 `lib/layerDataTime.ts` 的 `dataDateKeyFor(key, unixSec)` 換成當地日期。
   * 時間軸顯示仍是台北時間。規範：`docs/TIMELINE_ARCHITECTURE.md`「資料時區宣告」。
   */
  dataTimeZone?: string;
}

/**
 * 在 THEMES 裡的 key（338 個）—— 有 sidebar 座標，也就有一筆 LayerDef 可派生。
 */
export interface LayerManifestThemedEntry extends LayerManifestBase {
  /**
   * 國家主體（PR 4，2026-10-28）。圖層屬於哪個國家的主題樹，或世界／模擬入口。
   * 圖層國家歸屬的正本。主題身分是 (country, section.theme)：主題 title 只在同一國家內唯一，
   * 可跨國同名（例：日本「交通」與之後英國「交通」）；測試釘住 (country, section.theme) 對得到同國家的 THEMES 主題。
   */
  country: LayerCountry;
  /** sidebar 座標（觸點 #8 的位置資訊） */
  section: LayerSection;
  /**
   * 結構化名稱（layer-panel-unify P2）：中文主名、外文小字、來源／版本標籤。
   * 面板一律讀這裡；用 `...layerName({ zh, alt?, qualifier? })` 寫，`label` 會一起產生。
   */
  name: LayerName;
  /**
   * 由 `name` 組出的整串名稱（`composeLayerLabel`）：搜尋索引、Agent、無障礙名稱、
   * 圖例標題等「只要一個字串」的地方讀它。不要手寫，改 `name`。
   */
  label: string;
  /** sidebar toggle 是否可展開參數面板 */
  expandable?: boolean;
  /** owner-only 私人圖層（非 owner 顯示鎖頭、禁 toggle） */
  gated?: boolean;
}

/**
 * **orphan key**（10 個，批 8）—— `LayerVisibility` 有這個 key、`LAYER_COLORS` /
 * `LAYER_ICONS` / `UPSTREAM_REGISTRY` 三張 348-key 全量表也有，但 **THEMES 沒有**：
 * 沒有 sidebar toggle，因此沒有 LayerDef。
 *
 * ⚠️ `label` 一族在這裡是 `never` 而不是「選填」，這是**刻意**的：
 * 它們的唯一真值來源就是 LayerDef，orphan 沒有 LayerDef ⇒ 沒有真值可搬。
 * 填一個「看起來合理」的 label 等於在 SSOT 裡發明一個沒人能驗證的事實 ——
 * 正是 `layerManifest.test.ts` 開頭那段（沒人驗證的宣告會悄悄爛掉）要防的東西。
 * 同 `legend` / `popup` 用 null 表達「有意識地沒有」，這裡用型別表達「不存在」。
 */
export interface LayerManifestOrphanEntry extends LayerManifestBase {
  /** null = 不在 THEMES。這是本 union 的判別欄位。 */
  section: null;
  /** orphan 不在任何主題樹，沒有國家主體。 */
  country?: never;
  name?: never;
  label?: never;
  expandable?: never;
  gated?: never;
}

/**
 * 判別聯集，判別欄位是 `section`：
 * 非 null ⇒ 在 THEMES、有 LayerDef 那一組欄位；null ⇒ orphan、那組欄位不存在。
 *
 * 型別本身就是護欄：orphan 若手癢寫了 `label`，兩個變體都不接受（變體一的
 * `section` 型別對不上、變體二的 `label` 是 `never`）→ tsc 直接紅。
 */
export type LayerManifestEntry = LayerManifestThemedEntry | LayerManifestOrphanEntry;

/**
 * 🛰️ 太空 16 層**共用同一份 source.note**（不是為了省字：它們真的是同一套實作 ——
 * 一個 hook、三個 source、五個 layer，16 個 toggle 只是 `cat` 欄位的 filter）。
 * 各層自己的差異只在 color / label / description，寫在各自 entry。
 */
const SAT_SOURCE_NOTE =
  "useSatellitesLayer 單一實作服務全部 16 個 toggle：Supabase view satellite_classified 取 TLE（localStorage cache 6h）→ satellite.js SGP4 逐秒推算 → 3 個自建 geojson source（sat-footprint-fc / sat-track-fc / sat-point-fc）× 5 個 layer（footprint 內外圈 / 未來軌跡 / 即時點 / 變軌 pulse ring）；分類以 `cat` 欄位走 match 表達式上色、各 toggle 以 layer-level filter 切分 —— 非 OVERLAY_REGISTRY";

const AGRI_STATISTICS_COLORS: Record<string, string> = {
  農業統計: "#65a30d", 畜牧統計: "#b45309", 漁業統計: "#0891b2", 林業統計: "#15803d", 交通統計: "#2563eb",
};

/**
 * Catalog aliases are bridge-only: recipe.dataset_id stays the runtime release
 * contract, while the catalog keeps the canonical family id.
 */
export const AGRI_CATALOG_DATASET_ALIASES: Readonly<Record<string, string>> = {
  fishery_stats_by_county: "fishery_stats",
  moa_crop_township_statistics_7302: "crop_township_statistics",
};

/** 24 enabled recipes share the dynamic Statistics renderer; this derives only their manifest registration. */
const AGRI_STATISTICS_MANIFEST_ENTRIES = Object.fromEntries(AGRI_ENABLED_STATISTICS_RECIPES.map((recipe) => [recipe.layer_key, {
  key: recipe.layer_key,
  country: "TW", section: twStatisticsSection(recipe.layer_key),
  ...layerName({ zh: recipe.label }), expandable: true, color: AGRI_STATISTICS_COLORS[recipe.group] ?? "#64748b", icon: Recycle,
  upstream: { status: "verified", datasets: [{ datasetId: AGRI_CATALOG_DATASET_ALIASES[recipe.dataset_id] ?? recipe.dataset_id, confidence: "HIGH" }] }, dataClass: "D",
  source: { kind: "custom", note: `Immutable ${recipe.dataset_id} release, exact selector and ${recipe.boundary_version} reference geometry; regionalStatisticsMap runtime` },
  legend: recipe.layer_key, popup: "regionalStatistic", params: statisticsManifestParams(recipe.layer_key),
  description: recipe.disclosure ?? "依公開完整期別與行政區參考邊界呈現；缺值不補零。",
  topics: ["統計", recipe.group.replace("統計", ""), "行政區", recipe.level === "township" ? "鄉鎮市區" : "縣市"],
}])) as Record<AgriStatisticsLayerKey, LayerManifestEntry>;

const SOCIAL_STATISTICS_COLORS: Record<string, string> = {
  教育與少子化統計: "#2563eb", 醫療與長照統計: "#dc2626", 住宅存量與使用: "#7c3aed",
};
/** Social-statistics recipes use the shared dynamic Statistics renderer. */
const SOCIAL_STATISTICS_MANIFEST_ENTRIES = Object.fromEntries(SOCIAL_ENABLED_STATISTICS_RECIPES.map((recipe) => [recipe.layer_key, {
  key: recipe.layer_key,
  country: "TW", section: twStatisticsSection(recipe.layer_key),
  ...layerName({ zh: recipe.label }), expandable: true, color: SOCIAL_STATISTICS_COLORS[recipe.group] ?? "#64748b", icon: Recycle,
  upstream: { status: "verified", datasets: [{ datasetId: recipe.dataset_id, confidence: "HIGH" }] }, dataClass: "D",
  source: { kind: "custom", note: `Immutable ${recipe.dataset_id} release, exact selector and ${recipe.boundary_version} reference geometry; regionalStatisticsMap runtime` },
  legend: recipe.layer_key, popup: "regionalStatistic", params: statisticsManifestParams(recipe.layer_key),
  description: recipe.disclosure ?? "依公開完整期別與行政區參考邊界呈現；缺值不補零。",
  topics: ["統計", recipe.group.replace("統計", ""), "行政區", recipe.level === "township" ? "鄉鎮市區" : "縣市"],
}])) as Record<SocialStatisticsLayerKey, LayerManifestEntry>;

/** Labor recipes are an incremental local delivery and share the dynamic Statistics renderer. */
const LABOR_STATISTICS_MANIFEST_ENTRIES = Object.fromEntries(LABOR_ENABLED_STATISTICS_RECIPES.map((recipe) => [recipe.layer_key, {
  key: recipe.layer_key,
  country: "TW", section: twStatisticsSection(recipe.layer_key),
  ...layerName({ zh: recipe.label }), expandable: true, color: getStatisticsVisual(recipe.layer_key, recipe.label, recipe.group).accent, icon: getStatisticsVisual(recipe.layer_key, recipe.label, recipe.group).icon,
  upstream: { status: "verified", datasets: [{ datasetId: recipe.dataset_id, confidence: "HIGH" }] }, dataClass: "D",
  source: { kind: "custom", note: `Immutable ${recipe.dataset_id} release, exact selector and ${recipe.boundary_version} reference geometry; regionalStatisticsMap runtime` },
  legend: recipe.layer_key, popup: "regionalStatistic", params: statisticsManifestParams(recipe.layer_key),
  description: recipe.disclosure,
  topics: ["統計", "工作", "所得", "勞動", recipe.level === "village" ? "村里" : "縣市"],
}])) as Record<LaborStatisticsLayerKey, LayerManifestEntry>;

/** Environment recipes (環境部／國土管理署 18 dataset) share the dynamic Statistics renderer. */
const ENVIRONMENT_STATISTICS_MANIFEST_ENTRIES = Object.fromEntries(ENVIRONMENT_ENABLED_STATISTICS_RECIPES.map((recipe) => {
  const visual = getStatisticsVisual(recipe.layer_key, recipe.label, recipe.group);
  return [recipe.layer_key, {
    key: recipe.layer_key,
    country: "TW", section: twStatisticsSection(recipe.layer_key),
    ...layerName({ zh: recipe.label }), expandable: true, color: visual.accent, icon: visual.icon,
    upstream: { status: "verified", datasets: [{ datasetId: recipe.dataset_id, confidence: "HIGH" }] }, dataClass: "D",
    source: { kind: "custom", note: `Immutable ${recipe.dataset_id} release, exact selector and ${recipe.boundary_version} reference geometry; regionalStatisticsMap runtime` },
    legend: recipe.layer_key, popup: "regionalStatistic", params: statisticsManifestParams(recipe.layer_key),
    description: recipe.disclosure,
    topics: ["統計", "環境", recipe.group.replace("統計", ""), recipe.subgroup, "縣市"],
  }];
})) as Record<EnvironmentStatisticsLayerKey, LayerManifestEntry>;

/** Demographics recipes (內政部戶政司 RIS 戶籍人口／年齡結構) share the dynamic Statistics renderer. */
const DEMOGRAPHICS_LEVEL_QUALIFIERS: Partial<Record<string, string>> = { county: "縣市", township: "鄉鎮市區", village: "村里" };
const DEMOGRAPHICS_STATISTICS_MANIFEST_ENTRIES = Object.fromEntries(DEMOGRAPHICS_ENABLED_STATISTICS_RECIPES.map((recipe) => {
  const visual = getStatisticsVisual(recipe.layer_key, recipe.label, recipe.group);
  return [recipe.layer_key, {
    key: recipe.layer_key,
    country: "TW", section: twStatisticsSection(recipe.layer_key),
    ...layerName({ zh: demographicsDisplayLabel(recipe), qualifier: DEMOGRAPHICS_LEVEL_QUALIFIERS[recipe.level] ?? "縣市" }), expandable: true, color: visual.accent, icon: visual.icon,
    upstream: { status: "verified", datasets: [{ datasetId: recipe.dataset_id, confidence: "HIGH" }] }, dataClass: "D",
    source: { kind: "custom", note: `Immutable ${recipe.dataset_id} release, exact selector and ${recipe.boundary_version} reference geometry; regionalStatisticsMap runtime` },
    legend: recipe.layer_key, popup: "regionalStatistic", params: statisticsManifestParams(recipe.layer_key),
    description: demographicsDisclosure(recipe),
    topics: ["統計", "人口", "戶籍", recipe.subgroup.replace(/（[^）]*）$/, ""), DEMOGRAPHICS_LEVEL_QUALIFIERS[recipe.level] ?? "縣市"],
  }];
})) as Record<DemographicsStatisticsLayerKey, LayerManifestEntry>;

/** Addiction recipes（HIV、毒品／酒駕／地檢署、吸菸檳榔調查、服務據點；縣市＋鄉鎮）share the dynamic Statistics renderer. */
const ADDICTION_LEVEL_QUALIFIERS: Partial<Record<string, string>> = { county: "縣市", township: "鄉鎮市區", prosecutor_district: "地檢署轄區" };
const ADDICTION_STATISTICS_MANIFEST_ENTRIES = Object.fromEntries(ADDICTION_ENABLED_STATISTICS_RECIPES.map((recipe) => {
  const visual = getStatisticsVisual(recipe.layer_key, recipe.label, recipe.subgroup);
  return [recipe.layer_key, {
    key: recipe.layer_key,
    country: "TW", section: twStatisticsSection(recipe.layer_key),
    ...layerName({ zh: recipe.label, qualifier: ADDICTION_LEVEL_QUALIFIERS[recipe.level] ?? "縣市" }), expandable: true, color: visual.accent, icon: visual.icon,
    upstream: { status: "verified", datasets: [{ datasetId: recipe.dataset_id, confidence: "HIGH" }] }, dataClass: "D",
    source: { kind: "custom", note: `Immutable ${recipe.dataset_id} release, exact selector and ${recipe.boundary_version} reference geometry; regionalStatisticsMap runtime` },
    legend: recipe.layer_key, popup: "regionalStatistic", params: statisticsManifestParams(recipe.layer_key),
    description: recipe.disclosure,
    topics: ["統計", "成癮", "減害", recipe.subgroup.replace(/（[^）]*）$/, ""), ADDICTION_LEVEL_QUALIFIERS[recipe.level] ?? "縣市"],
  }];
})) as Record<AddictionStatisticsLayerKey, LayerManifestEntry>;

/** Landslide recipes（崩塌筆數／面積、治山防災工程經費、水土保持災害損失；縣市）share the dynamic Statistics renderer. */
const LANDSLIDE_STATISTICS_MANIFEST_ENTRIES = Object.fromEntries(LANDSLIDE_ENABLED_STATISTICS_RECIPES.map((recipe) => {
  const visual = getStatisticsVisual(recipe.layer_key, recipe.label, recipe.subgroup);
  return [recipe.layer_key, {
    key: recipe.layer_key,
    country: "TW", section: twStatisticsSection(recipe.layer_key),
    ...layerName({ zh: recipe.label, qualifier: "縣市" }), expandable: true, color: visual.accent, icon: visual.icon,
    upstream: { status: "verified", datasets: [{ datasetId: recipe.dataset_id, confidence: "HIGH" }] }, dataClass: "D",
    source: { kind: "custom", note: `Immutable ${recipe.dataset_id} release, exact selector and ${recipe.boundary_version} reference geometry; regionalStatisticsMap runtime` },
    legend: recipe.layer_key, popup: "regionalStatistic", params: statisticsManifestParams(recipe.layer_key),
    description: recipe.disclosure,
    topics: ["統計", "災害", "崩塌", "水土保持", recipe.subgroup, "縣市"],
  }];
})) as Record<LandslideStatisticsLayerKey, LayerManifestEntry>;

/** atlas 統計的層級短名（名稱 qualifier 與 topics）：英國 LAD＝地方行政區。 */
function atlasLevelQualifier(level: StatisticsLevel): string {
  return level === "gb_lad" ? "地方行政區" : level === "kr_sido" ? "道級" : level === "kr_sigungu" ? "市郡區" : level === "ca_pr" ? "省／地區" : level === "ca_cd" ? "普查區" : level === "ie_la" ? "地方政府" : level === "ie_ed" ? "選舉分區" : level === "township" ? "鄉鎮" : level === "village" ? "村里" : "縣市";
}

/** 英國統計只有 LAD 一個層級，名稱本身已帶地區括號，不再加層級 qualifier（避免雙括號）。 */
function atlasNameQualifier(level: StatisticsLevel): string | undefined {
  return level === "gb_lad" ? undefined : atlasLevelQualifier(level);
}

/** Atlas recipes（疾病與健康、財稅與消費、原民與農村、體育、災害風險、海洋；縣市＋鄉鎮）share the dynamic Statistics renderer. */
const ATLAS_STATISTICS_MANIFEST_ENTRIES = Object.fromEntries(ATLAS_ENABLED_STATISTICS_RECIPES.map((recipe) => {
  const visual = getStatisticsVisual(recipe.layer_key, recipe.label, recipe.subgroup);
  return [recipe.layer_key, {
    key: recipe.layer_key,
    country: atlasRecipeCountry(recipe), section: TW_STATISTICS_PLACEMENT[recipe.layer_key] ?? { theme: recipe.data_theme, group: recipe.subgroup },
    ...layerName({ zh: recipe.label, qualifier: atlasNameQualifier(recipe.level) }), expandable: true, color: visual.accent, icon: visual.icon,
    upstream: { status: "verified", datasets: [{ datasetId: recipe.dataset_id, confidence: "HIGH" }] }, dataClass: "D",
    source: { kind: "custom", note: `Immutable ${recipe.dataset_id} release, exact selector and ${recipe.boundary_version} reference geometry; regionalStatisticsMap runtime` },
    legend: recipe.layer_key, popup: "regionalStatistic", params: statisticsManifestParams(recipe.layer_key),
    description: recipe.disclosure,
    topics: ["統計", recipe.data_theme.split(" ")[0]!.replace(/統計$/, ""), recipe.subgroup, recipe.group_label, atlasLevelQualifier(recipe.level), ...(atlasRecipeCountry(recipe) === "GB" ? ["英國"] : atlasRecipeCountry(recipe) === "KR" ? ["南韓"] : atlasRecipeCountry(recipe) === "CA" ? ["加拿大"] : atlasRecipeCountry(recipe) === "IE" ? ["愛爾蘭"] : [])],
  }];
})) as Record<AtlasStatisticsLayerKey, LayerManifestEntry>;

/** Fixed-stage education views are presentation keys; they never add to the 45 source recipes. */
const EDUCATION_PRESENTATION_MANIFEST_ENTRIES = Object.fromEntries(EDUCATION_PRESENTATION_VIEWS.map((view) => {
  const metric = view.metrics[0]!;
  const recipe = SOCIAL_ENABLED_STATISTICS_RECIPES.find(candidate => candidate.layer_key === metric.layerKey)!;
  return [view.key, {
    key: view.key,
    country: "TW", section: twStatisticsSection(view.key),
    ...layerName({ zh: view.label }), expandable: true, color: SOCIAL_STATISTICS_COLORS['教育與少子化統計'], icon: Recycle,
    upstream: { status: 'verified', datasets: [{ datasetId: recipe.dataset_id, confidence: 'HIGH' }] }, dataClass: 'D',
    source: { kind: 'custom', note: `Fixed ${view.stage} presentation view over immutable ${recipe.dataset_id} releases; regionalStatisticsMap runtime` },
    legend: view.key, popup: 'regionalStatistic', params: statisticsManifestParams(view.key),
    description: '固定學制 view；指標只可切換至產品矩陣列出的既有公開 selector，缺值不補零。',
    topics: ['統計', '教育', '行政區', '縣市'],
  }];
})) as Record<EducationPresentationViewKey, LayerManifestEntry>;

/**
 * Phase 1 試點：5 個**體質各異**的層。刻意不挑 5 個長得像的——
 * 派生機制要先撞過所有形狀（有無 overlay entry / 有無 labelMobile /
 * 圖例獨佔或共用 / popup 同名或異名或沒有），Phase 2 批次搬移才不會每批都返工。
 *
 * ⚠️ `satisfies` 而非型別標註：標註成 Partial<Record<…>> 會把 key 的 literal 型別
 *    丟掉，ManifestKey 就退化成 348 個 key 的全集，下游 Omit 的 tsc 護欄整個失效。
 */
const COMPARISON_UPSTREAM: UpstreamRef = {
  status: 'catalog_missing',
  datasets: [],
  processing: 'Pulse offline derived Statistics family; exact runtime release allowlist and regionalStatisticsMap processing remain local.',
  note: 'Catalog entry pending; this bridge status does not change the runtime comparison_statistics recipe contract.',
};

const COMPARISON_MANIFEST_ENTRIES = Object.fromEntries(COMPARISON_ENABLED_RECIPES.map(recipe => [recipe.layer_key, {
  key: recipe.layer_key, country: "TW", section: twStatisticsSection(recipe.layer_key), ...layerName({ zh: recipe.label }),
  expandable: true, color: '#2563eb', icon: Recycle,
  upstream: COMPARISON_UPSTREAM, dataClass: 'D',
  source: { kind: 'custom', note: 'Offline derived immutable Statistics artifacts; exact release allowlist and regionalStatisticsMap runtime' },
  legend: recipe.layer_key, popup: 'regionalStatistic', params: statisticsManifestParams(recipe.layer_key),
  description: recipe.disclosure, topics: ['統計', recipe.groupLabel, recipe.level === 'county' ? '縣市' : '鄉鎮市區'],
}])) as Record<ComparisonStatisticsLayerKey, LayerManifestEntry>;

/** 台灣圖層延伸 B6：年拼圖發布包的檔案清單（幀清單＋每年拼圖＋每年數值檔），給 custom source 的 staticAssets */
function twMarineHeatAssets(prefix: string, first: number, last: number): string[] {
  const dir = `./marine/${prefix}`;
  const out = [`${dir}/${prefix}_frames_v1.json`];
  for (let y = first; y <= last; y++) out.push(`${dir}/${prefix}_${y}_v1.png`, `${dir}/${prefix}_values_${y}_v1.json`);
  return out;
}

// ══════════════════════════════════════════════════════════════
// 🇵🇷🇬🇺 美國屬地（2026-11-25 波多黎各、關島第 0–1 波）：行政邊界、人口＋規格驅動 8×2 層；兩地同一份規格（data/ustDataLayers.ts）
// ══════════════════════════════════════════════════════════════
const UST_DATA_ENTRY_META: Record<string, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; topics: string[]; processing: string; note: string; desc: Partial<Record<UstCc, string>> }> = {
  TransitStops: { theme: "交通", group: "場站", zh: "大眾運輸站點", alt: "Transit Stops", icon: Bus, topics: ["交通", "公車", "捷運", "渡輪", "GTFS"],
    processing: "NTAD National Transit Map Stops（bbox）→ mode 依 GTFS stop_type；行政區判定；PMTiles stops z7–14", note: "公有領域；GTFS 彙整，非即時",
    desc: { pr: "波多黎各大眾運輸站點 5,550 處（National Transit Map；Tren Urbano 16、渡輪 6）", gu: "關島 GRTA 公車站 124 處（National Transit Map 靜態 GTFS）" } },
  TransportHubs: { theme: "交通", group: "樞紐節點", zh: "機場與港口", alt: "Airports & Ports", icon: Plane, topics: ["交通", "機場", "港口", "FAA"],
    processing: "FAA NASR（NTAD Aviation Facilities）＋USACE 主要港口（PR）／GovGuamGIS Ng911 地標（GU）；PMTiles hubs z6–14", note: "FAA／USACE 公有領域；GovGuamGIS 授權未明示",
    desc: { pr: "波多黎各機場 17、直升機場 27、主要港口 3（FAA、USACE）", gu: "關島機場 3、港口 2、遊艇港 3、下水坡道 7、直升機場 1（FAA、GovGuamGIS）" } },
  MajorRoads: { theme: "交通", group: "路網", zh: "主要道路", alt: "Major Roads", icon: Route, topics: ["交通", "道路", "公路"],
    processing: "PR：FHWA NHS（STFIPS=72）功能分類＋OSM Tren Urbano；GU：TIGER/Line 2026 S1200；PMTiles roads z6–13", note: "公有領域（Tren Urbano ODbL）",
    desc: { pr: "波多黎各國道系統 9,598 段（FHWA，含交通量）＋Tren Urbano 捷運線", gu: "關島主要道路 347 段（Census TIGER/Line 2026）" } },
  PowerPlants: { theme: "能源", group: "電力 · 廠", zh: "電廠", alt: "Power Plants", icon: Factory, topics: ["能源", "電廠", "發電", "HIFLD"],
    processing: "HIFLD 存檔 Power Plants（bbox）；燃料依 EIA 主燃料代碼；GU 另以 Overture 補缺（<1 km 去重）；PMTiles plants z6–14", note: "HIFLD 存檔 CC BY 4.0（2025-08 後不更新）；容量缺值不補 0",
    desc: { pr: "波多黎各電廠 48 座（HIFLD 存檔；依燃料分色）", gu: "關島電廠 18 處（HIFLD 存檔 12＋Overture 補 6）" } },
  PowerGrid: { theme: "能源", group: "電力 · 電網", zh: "輸電線與變電所", alt: "Power Lines & Substations", icon: Zap, topics: ["能源", "電網", "輸電線", "變電所"],
    processing: "PR：HIFLD 存檔輸電線＋OSM 變電所；GU：GovGuamGIS GPA 架空線、地下電纜、變電所（FOUO 照明層不收）；PMTiles lines／substations z6–14", note: "PR 逐列 CC BY 4.0／ODbL；GU 授權未明示",
    desc: { pr: "波多黎各輸電線 268 段（HIFLD 存檔）、變電所 551 處（OSM）", gu: "關島電力局輸配電線 4,256 段、變電所 53 處（GovGuamGIS）" } },
  Renewables: { theme: "能源", group: "再生能源", zh: "風機與太陽能", alt: "Wind Turbines & Solar", icon: Sun, topics: ["能源", "再生能源", "風電", "太陽能", "USWTDB"],
    processing: "USGS USWTDB 風機＋OSM（PR）／Overture（GU）太陽能；PMTiles generators z6–14", note: "USWTDB 公有領域；OSM／Overture 非官方",
    desc: { pr: "波多黎各風機 63 座、太陽能發電場 48 處", gu: "關島太陽能 83 處、風機 1 座" } },
  FuelStations: { theme: "能源", group: "石化 · 加油站", zh: "加油站", alt: "Fuel Stations", icon: Fuel, topics: ["能源", "加油站"],
    processing: "PR：Geofabrik OSM amenity=fuel；GU：Overture places gas_station；PMTiles stations z7–14", note: "非官方（OSM ODbL／Overture CDLA）",
    desc: { pr: "波多黎各加油站 919 處（OSM，依品牌分色）", gu: "關島加油站 46 處（Overture）" } },
  Petroleum: { theme: "能源", group: "石化 · 油氣", zh: "油氣設施", alt: "Oil & Gas Facilities", icon: Droplet, topics: ["能源", "油氣", "儲運站", "儲槽", "管線"],
    processing: "HIFLD 存檔油品儲運站；GU 另加 Overture 儲槽、管線；PMTiles facilities／pipelines z6–14", note: "HIFLD 存檔 CC BY 4.0；OSM 儲槽內容物多未標",
    desc: { pr: "波多黎各油品儲運站 4 處（HIFLD 存檔；聯邦名冊未列煉油廠、LNG）", gu: "關島油品儲運站 1、儲槽 150、管線 48（HIFLD、OSM）" } },
  Contours: { theme: "底圖", group: "地形", zh: "等高線", alt: "Contour Lines", icon: Mountain, topics: ["底圖", "地形", "等高線", "高程"],
    processing: "USGS 3DEP 高程模型推算等高線；PMTiles contours", note: "推估等高線，非官方測繪",
    desc: { pr: "波多黎各等高線 9,643 段（由 3DEP 高程模型推算）", gu: "關島等高線 413 段（由 3DEP 高程模型推算）" } },
  Buildings: { theme: "人口社經", group: "都市紋理", zh: "建物", alt: "Buildings", icon: Building2, topics: ["人口社經", "建物", "建物密度", "Overture"],
    processing: "Overture buildings → 密度格網（z12 以下）＋建物輪廓（z12 起）", note: "ODbL；部分輪廓為影像模型判讀",
    desc: { pr: "波多黎各建物：密度格網 28,532 格、輪廓約 216 萬棟（放大到街區才顯示）", gu: "關島建物：密度格網 1,057 格、輪廓約 2.9 萬棟（放大到街區才顯示）" } },
  PlaceNames: { theme: "底圖", group: "地名 Gazetteer", zh: "地名", alt: "Place Names", icon: MapPin, topics: ["底圖", "地名", "GNIS"],
    processing: "USGS GNIS 官方地名；PMTiles place_names", note: "公有領域",
    desc: { pr: "波多黎各官方地名 5,823 處", gu: "關島官方地名 928 處" } },
  UrbanAreas: { theme: "人口社經", group: "都市紋理", zh: "都市區範圍", alt: "Urban Areas", icon: LayoutGrid, topics: ["人口社經", "都市區", "Census"],
    processing: "TIGERweb 2020 Census Urban Area", note: "公有領域",
    desc: { pr: "波多黎各 2020 普查都市區 26 個", gu: "關島 2020 普查都市區 2 個" } },
  TopoIndex: { theme: "底圖", group: "歷史地圖", zh: "歷史地形圖索引", alt: "Historical Topo Map Index", icon: Layers, topics: ["底圖", "歷史地圖", "地形圖", "USGS"],
    processing: "USGS Historical Topographic Map Collection 圖幅外框，附掃描檔連結", note: "公有領域；只有索引，不含影像",
    desc: { pr: "波多黎各歷史地形圖幅 354 框（點開可看官方掃描檔）", gu: "關島歷史地形圖幅 9 框（點開可看官方掃描檔）" } },
  LegislativeDistricts: { theme: "人口社經", group: "選區", zh: "議會選區", alt: "Legislative Districts", icon: Vote, topics: ["人口社經", "選區", "議會"],
    processing: "TIGER/Line 2026 cd120／sldu／sldl", note: "公有領域",
    desc: { pr: "波多黎各參議院 8 區、眾議院 40 區、聯邦代表 1 區", gu: "關島聯邦代表選區（全島單一席；島議會不分區）" } },
  Schools: { theme: "教育", group: "學校", zh: "學校與校地", alt: "Schools & Campuses", icon: School, topics: ["教育", "學校", "大學", "托育"],
    processing: "NCES 2024-25 公立校與大專；HIFLD 2025-08 校地與托育中心", note: "NCES 公有領域；HIFLD 存檔 CC BY 4.0",
    desc: { pr: "波多黎各公立中小學、大專、大專校地與托育中心", gu: "關島公立中小學、大專與大專校地" } },
  Medical: { theme: "醫療", group: "點位", zh: "醫療設施", alt: "Medical Facilities", icon: Hospital, topics: ["醫療", "醫療", "醫院", "健康中心"],
    processing: "USGS National Structures＋HRSA", note: "公有領域；不含一般診所",
    desc: { pr: "波多黎各醫院、社區健康中心、愛滋照護單位 234 處", gu: "關島醫院、社區健康中心等 8 處" } },
  CareFacilities: { theme: "社福長照", group: "長照住宿", zh: "照護機構", alt: "Care Facilities", icon: HeartHandshake, topics: ["社福長照", "社福", "長照", "照護"],
    processing: "HIFLD 存檔＋OSM（PR）／GovGuamGIS（GU）", note: "不是完整名冊",
    desc: { pr: "波多黎各照護與安置據點 64 處（多數來自 OSM）", gu: "關島公衛與社福辦公據點 8 處（GovGuamGIS，授權未明示）" } },
  FireEms: { theme: "消防", group: "點位", zh: "消防救護站", alt: "Fire & EMS Stations", icon: Flame, topics: ["消防", "消防", "緊急救護"],
    processing: "USGS National Structures（GU 另加 GovGuamGIS 911）", note: "不代表轄區",
    desc: { pr: "波多黎各消防救護站 98 處", gu: "關島消防救護站 23 處" } },
  Shelters: { theme: "民防避難", group: "避難", zh: "避難收容場所名冊", alt: "Shelter Roster", icon: Tent, topics: ["災害", "避難", "收容", "災害"],
    processing: "FEMA／紅十字會 NSS（HIFLD 2025-08 存檔）", note: "名冊，非目前開設中",
    desc: { pr: "波多黎各備用避難收容場所 1,336 處（名冊，不是開設中）" } },
  PoliceJustice: { theme: "執法治安", group: "警政司法", zh: "警察與法院監所", alt: "Police, Courts & Corrections", icon: Shield, topics: ["執法治安", "警政", "法院", "監所"],
    processing: "USGS National Structures＋HIFLD（PR）／GovGuamGIS（GU）", note: "不代表轄區",
    desc: { pr: "波多黎各警察據點 193、法院與矯正機構 73 處", gu: "關島警察據點 15、法院與矯正機構 5 處" } },
  FederalAgencies: { theme: "執法治安", group: "聯邦機關", zh: "聯邦機關", alt: "Federal Agencies", icon: Landmark, topics: ["執法治安", "聯邦機關"],
    processing: "GovGuamGIS 911 地標", note: "授權未明示；非完整名冊",
    desc: { gu: "關島 911 地圖上的聯邦機關 8 處" } },
  TsunamiWarning: { theme: "災害", group: "海嘯", zh: "海嘯警報與疏散區", alt: "Tsunami Warning & Zones", icon: Waves, topics: ["災害", "海嘯", "疏散", "災害"],
    processing: "PR：UPRM 警報器與淹水區；GU：GovGuamGIS 疏散圖", note: "授權未明示；警報器不代表運作中",
    desc: { pr: "波多黎各海嘯警報器 100 處、淹水模擬（2012 版）與疏散區", gu: "關島海嘯避難集合點 22 處與疏散區" } },
  UasFacilityMap: { theme: "交通", group: "空域", zh: "無人機飛行高度上限", alt: "Drone Altitude Ceilings", icon: PlaneTakeoff, topics: ["交通", "無人機", "空域", "FAA"],
    processing: "FAA UAS Facility Map 格網", note: "沒有格子不代表可任意飛行",
    desc: { pr: "波多黎各機場周邊無人機高度上限格網 1,763 格", gu: "關島機場周邊無人機高度上限格網 549 格" } },
  AllRoads: { theme: "交通", group: "路網", zh: "全部道路", alt: "All Roads", icon: Route, topics: ["交通", "道路", "路網"],
    processing: "TIGER/Line 2026 All Roads；主要道路與一般道路分層", note: "公有領域",
    desc: { pr: "波多黎各全部道路 164,553 段（巷道放大後顯示）", gu: "關島全部道路 10,412 段（巷道放大後顯示）" } },
  Bridges: { theme: "交通", group: "橋梁", zh: "橋梁", alt: "Bridges", icon: Cable, topics: ["交通", "橋梁"],
    processing: "PR：FHWA NBI；GU：Overture（OSM 衍生）", note: "PR 為定期檢查評等；GU 為群眾圖資",
    desc: { pr: "波多黎各公路橋 2,433 座（定期檢查評等）", gu: "關島橋梁路段 120 段（群眾圖資，無評等）" } },
  RoadFacilities: { theme: "交通", group: "路網", zh: "道路設施", alt: "Road Facilities", icon: SquareParking, topics: ["交通", "停車", "號誌", "道路設施"],
    processing: "OSM（PR）／Overture（GU）停車場、穿越處、號誌等", note: "ODbL；群眾圖資",
    desc: { pr: "波多黎各停車場、行人穿越處、號誌等 11,617 處", gu: "關島停車場、行人穿越處、號誌等 682 處" } },
  TrafficVolume: { theme: "交通", group: "路網", zh: "交通量", alt: "Traffic Volume", icon: Gauge, topics: ["交通", "交通量", "AADT"],
    processing: "DTOP 年平均日交通量", note: "年度推估，非即時",
    desc: { pr: "波多黎各交通量調查點 3,354 處（2019–2022）" } },
  FatalCrashes: { theme: "交通", group: "事故", zh: "死亡事故", alt: "Fatal Crashes", icon: TriangleAlert, topics: ["交通", "事故", "交通安全"],
    processing: "NHTSA FARS 2023", note: "只含死亡事故",
    desc: { pr: "波多黎各 2023 年死亡事故 297 件" } },
  Earthquakes: { theme: "災害", group: "地質", zh: "地震紀錄", alt: "Earthquake History", icon: Activity, topics: ["災害", "地震", "災害"],
    processing: "USGS 地震目錄", note: "歷史事件，非即時",
    desc: { pr: "波多黎各周邊歷史地震 15,630 筆", gu: "關島周邊歷史地震 3,889 筆" } },
  StormEvents: { theme: "災害", group: "氣象災害", zh: "氣象災害事件", alt: "Storm Events", icon: CloudLightning, topics: ["災害", "氣象災害", "淹水"],
    processing: "NOAA NCEI Storm Events（有座標者）", note: "公有領域",
    desc: { pr: "波多黎各 2006–2026 有座標的氣象災害事件 3,788 筆" } },
  HurricaneTracks: { theme: "災害", group: "氣象災害", zh: "颶風路徑", alt: "Hurricane Tracks", icon: Tornado, topics: ["災害", "颶風", "熱帶氣旋"],
    processing: "NOAA HURDAT2", note: "路徑為 6 小時定位點連線",
    desc: { pr: "波多黎各周邊歷史颶風路徑 140 條" } },
  WildfirePerimeters: { theme: "災害", group: "野火", zh: "野火周界", alt: "Wildfire Perimeters", icon: Flame, topics: ["災害", "野火"],
    processing: "NIFC WFIGS", note: "歷史不完整",
    desc: { pr: "波多黎各近年野火周界 43 處", gu: "關島近年野火周界 92 處" } },
  MarineProtected: { theme: "海洋", group: "海域管理", zh: "海洋保護區與魚礁", alt: "Marine Protected Areas & Reefs", icon: Fish, topics: ["海洋", "海洋保護區", "魚礁", "漁業"],
    processing: "NOAA MPA Inventory、人工魚礁、海岸管理區", note: "保護區重疊，不等於禁漁",
    desc: { pr: "波多黎各海洋保護區、人工魚礁與海岸管理區", gu: "關島海洋保護區 9 處與沿岸管理區界" } },
  ChamorroLandTrust: { theme: "人口社經", group: "政策分區", zh: "Chamorro 土地信託", alt: "Chamorro Land Trust", icon: LandPlot, topics: ["人口社經", "土地", "信託土地"],
    processing: "GovGuamGIS 信託土地範圍（只取幾何與村名）", note: "授權未明示；不含權利人",
    desc: { gu: "關島 Chamorro 土地信託土地 1,029 塊（只有範圍）" } },
  LandUseApplications: { theme: "人口社經", group: "政策分區", zh: "土地使用申請案", alt: "Land Use Applications", icon: FileText, topics: ["人口社經", "土地使用", "開發審查"],
    processing: "GovGuamGIS 開發審查申請案", note: "授權未明示；申請案不是建案",
    desc: { gu: "關島土地使用申請案 131 件" } },
  Liquefaction: { theme: "災害", group: "地質", zh: "土壤液化潛勢", alt: "Liquefaction Susceptibility", icon: ShieldAlert, topics: ["災害", "液化", "地震"],
    processing: "GovGuamGIS 減災計畫", note: "授權未明示；規劃用模型",
    desc: { gu: "關島土壤液化潛勢分級（減災計畫）" } },
  Landslide: { theme: "災害", group: "地質", zh: "坡地崩塌潛勢", alt: "Landslide Susceptibility", icon: MountainSnow, topics: ["災害", "崩塌", "坡地"],
    processing: "GovGuamGIS 減災計畫", note: "授權未明示；規劃用模型",
    desc: { gu: "關島坡地崩塌潛勢分級（減災計畫）" } },
  Wastewater: { theme: "水資源", group: "污水", zh: "污水處理廠", alt: "Wastewater Plants", icon: Droplet, topics: ["水資源", "污水", "水資源"],
    processing: "EPA FRS／ICIS-NPDES；bbox／行政區判定；PMTiles z6–14", note: "以排放許可為單位",
    desc: { pr: "波多黎各污水處理廠 63 處（排放許可）", gu: "關島污水處理廠 6 處（排放許可）" } },
  MonitoringStations: { theme: "水資源", group: "監測站", zh: "水文站位", alt: "Monitoring Locations", icon: Gauge, topics: ["水資源", "水文", "監測站", "USGS"],
    processing: "USGS Water Data；bbox／行政區判定；PMTiles z6–14", note: "歷年登錄站位，不代表仍在觀測",
    desc: { pr: "波多黎各 USGS 水文站位 7,232 處", gu: "關島 USGS 水文站位 313 處" } },
  WaterQualityStations: { theme: "水資源", group: "監測站", zh: "水質採樣站", alt: "Water Quality Stations", icon: Gauge, topics: ["水資源", "水質", "監測站"],
    processing: "Water Quality Portal；bbox／行政區判定；PMTiles z6–14", note: "部分供應者授權未明示",
    desc: { gu: "關島水質採樣站 2,448 處（歷年）" } },
  Watersheds: { theme: "水資源", group: "水系", zh: "集水區與水系", alt: "Watersheds & Streams", icon: Waves, topics: ["水資源", "集水區", "河川"],
    processing: "USGS WBD／3DHP；bbox／行政區判定；PMTiles z6–14", note: "公有領域",
    desc: { pr: "波多黎各 HUC12 集水區 227 個", gu: "關島集水區 10 個與水系線 930 段" } },
  WaterServiceAreas: { theme: "水資源", group: "水利設施", zh: "供水範圍", alt: "Water Service Areas", icon: MapPinned, topics: ["水資源", "供水", "自來水"],
    processing: "EPA；bbox／行政區判定；PMTiles z6–14", note: "部分邊界為模型推估",
    desc: { pr: "波多黎各社區供水系統服務範圍 71 個", gu: "關島供水系統服務範圍 3 個" } },
  Dams: { theme: "水資源", group: "水利設施", zh: "水壩", alt: "Dams", icon: Dam, topics: ["水資源", "水壩", "水利"],
    processing: "USACE NID；bbox／行政區判定；PMTiles z6–14", note: "只含名冊門檻以上的壩",
    desc: { pr: "波多黎各水壩 36 座（全國水壩名冊）", gu: "關島水壩 1 座（Fena）" } },
  ShoreProtection: { theme: "海洋", group: "海岸", zh: "護岸設施", alt: "Shore Protection", icon: BrickWall, topics: ["海洋", "護岸", "海岸"],
    processing: "GovGuamGIS；bbox／行政區判定；PMTiles z6–14", note: "授權未明示",
    desc: { gu: "關島護岸設施 209 處" } },
  BeachStations: { theme: "水資源", group: "海灘", zh: "海灘監測站", alt: "Beach Monitoring Stations", icon: Waves, topics: ["水資源", "海灘", "水質"],
    processing: "EPA BEACON；bbox／行政區判定；PMTiles z6–14", note: "只有站位",
    desc: { pr: "波多黎各海灘監測站 46 處", gu: "關島海灘監測站 93 處" } },
  DroughtMonitor: { theme: "環境氣候", group: "氣象觀測", zh: "乾旱監測", alt: "Drought Monitor", icon: CloudSun, topics: ["環境氣候", "乾旱"],
    processing: "U.S. Drought Monitor；bbox／行政區判定；PMTiles z6–14", note: "2026-12-15 週的快照；須署名 NDMC",
    desc: { pr: "波多黎各乾旱分級（2026-12-15 週快照）" } },
  WeatherStations: { theme: "環境氣候", group: "氣象觀測", zh: "氣象站", alt: "Weather Stations", icon: CloudSun, topics: ["環境氣候", "氣象站"],
    processing: "NOAA GHCN-Daily；bbox／行政區判定；PMTiles z6–14", note: "只有站位",
    desc: { pr: "波多黎各氣象站 110 處", gu: "關島氣象站 11 處" } },
  AirQualityStations: { theme: "環境氣候", group: "空氣品質", zh: "空氣品質測站", alt: "Air Quality Stations", icon: Wind, topics: ["環境氣候", "空氣品質"],
    processing: "EPA AQS；bbox／行政區判定；PMTiles z6–14", note: "只有站位",
    desc: { pr: "波多黎各現役空氣品質測站 12 站" } },
  AirportNoise: { theme: "環境氣候", group: "噪音", zh: "航空噪音等值線", alt: "Aircraft Noise Contours", icon: PlaneTakeoff, topics: ["環境氣候", "噪音", "機場"],
    processing: "GovGuamGIS；bbox／行政區判定；PMTiles z6–14", note: "模型推估；授權未明示",
    desc: { gu: "關島機場周邊噪音等值線（規劃模型）" } },
  SuperfundSites: { theme: "環境氣候", group: "污染場址", zh: "超級基金污染場址", alt: "Superfund Sites", icon: ShieldAlert, topics: ["環境氣候", "污染場址", "Superfund"],
    processing: "EPA；bbox／行政區判定；PMTiles z6–14", note: "只含 NPL 場址",
    desc: { pr: "波多黎各超級基金場址 26 處", gu: "關島超級基金場址 2 處" } },
  Landfills: { theme: "廢棄物", group: "掩埋場", zh: "掩埋場", alt: "Landfills", icon: Trash2, topics: ["廢棄物", "掩埋場", "廢棄物"],
    processing: "EPA LMOP；bbox／行政區判定；PMTiles z6–14", note: "缺座標場址未上圖",
    desc: { pr: "波多黎各掩埋場 32 處", gu: "關島掩埋場 2 處" } },
  RecyclingPoints: { theme: "廢棄物", group: "回收", zh: "回收點", alt: "Recycling Points", icon: Recycle, topics: ["廢棄物", "回收"],
    processing: "OpenStreetMap；bbox／行政區判定；PMTiles z6–14", note: "ODbL；群眾圖資，數量偏少",
    desc: { pr: "波多黎各回收點 19 處（群眾圖資）" } },
  SportsFacilities: { theme: "運動休閒", group: "運動設施", zh: "運動場所", alt: "Sports Places", icon: Dumbbell, topics: ["運動休閒", "運動", "健身房"],
    processing: "Overture Maps；bbox／行政區判定；PMTiles z6–14", note: "商業地點資料",
    desc: { pr: "波多黎各運動場所 1,397 處", gu: "關島運動場所 88 處" } },
  Parks: { theme: "運動休閒", group: "公園", zh: "公園", alt: "Parks", icon: TreePine, topics: ["運動休閒", "公園"],
    processing: "PAD-US／GovGuamGIS；bbox／行政區判定；PMTiles z6–14", note: "GU 授權未明示",
    desc: { pr: "波多黎各州立與地方公園 413 處", gu: "關島公園 70 處（GovGuamGIS，授權未明示）" } },
  Cemeteries: { theme: "殯葬", group: "墓區", zh: "墓園", alt: "Cemeteries", icon: Cross, topics: ["殯葬", "墓園", "殯葬"],
    processing: "Census／USGS；bbox／行政區判定；PMTiles z6–14", note: "涵蓋不完整",
    desc: { pr: "波多黎各墓園 56 處", gu: "關島墓園 17 處（點位）" } },
  FuneralServices: { theme: "殯葬", group: "服務", zh: "殯儀服務", alt: "Funeral Services", icon: Flower2, topics: ["殯葬", "殯葬", "殯儀"],
    processing: "Overture Maps；bbox／行政區判定；PMTiles z6–14", note: "商業地點資料",
    desc: { pr: "波多黎各殯儀服務 266 處", gu: "關島殯儀服務 2 處" } },
  NationalForests: { theme: "林業", group: "國有林", zh: "國家森林", alt: "National Forest", icon: Trees, topics: ["林業", "森林", "El Yunque"],
    processing: "USDA Forest Service；bbox／行政區判定；PMTiles z6–14", note: "CC BY 4.0",
    desc: { pr: "波多黎各 El Yunque 國家森林範圍" } },
  ForestRecreationSites: { theme: "林業", group: "森林遊憩", zh: "森林遊憩據點", alt: "Forest Recreation Sites", icon: Tent, topics: ["林業", "森林遊憩", "步道"],
    processing: "USDA Forest Service；bbox／行政區判定；PMTiles z6–14", note: "CC BY 4.0；只涵蓋 El Yunque",
    desc: { pr: "波多黎各 El Yunque 遊憩據點 26 處" } },
  RoadlessAreas: { theme: "林業", group: "國有林", zh: "無道路區", alt: "Roadless Areas", icon: Trees, topics: ["林業", "森林", "保育"],
    processing: "USDA Forest Service；bbox／行政區判定；PMTiles z6–14", note: "CC BY 4.0",
    desc: { pr: "波多黎各 El Yunque 盤點無道路區 2 處" } },
  ForestInventoryAreas: { theme: "林業", group: "森林盤點", zh: "森林盤點分區", alt: "Forest Inventory Areas", icon: Trees, topics: ["林業", "森林"],
    processing: "GovGuamGIS；bbox／行政區判定；PMTiles z6–14", note: "授權未明示；不是法定林地",
    desc: { gu: "關島森林資源盤點分區 89 塊" } },
  ProtectedAreas: { theme: "環境氣候", group: "生態保育", zh: "保護區", alt: "Protected Areas", icon: Leaf, topics: ["環境氣候", "保護區", "生態"],
    processing: "PAD-US；bbox／行政區判定；PMTiles z6–14", note: "面互相重疊，面積不可加總",
    desc: { pr: "波多黎各保護區 206 處（GAP 1–2）", gu: "關島保護區 15 處與政府保育區 4 處" } },
  CriticalHabitat: { theme: "環境氣候", group: "生態保育", zh: "關鍵棲地", alt: "Critical Habitat", icon: PawPrint, topics: ["環境氣候", "棲地", "瀕危物種"],
    processing: "USFWS；bbox／行政區判定；PMTiles z6–14", note: "範圍互相重疊",
    desc: { pr: "波多黎各瀕危物種關鍵棲地 16 筆", gu: "關島瀕危物種關鍵棲地 22 筆" } },
  Wetlands: { theme: "環境氣候", group: "生態保育", zh: "濕地", alt: "Wetlands", icon: Waves, topics: ["環境氣候", "濕地"],
    processing: "USFWS NWI；bbox／行政區判定；PMTiles z6–14", note: "航照判讀，非法定界線",
    desc: { pr: "波多黎各濕地 16,357 塊（不顯示外海）", gu: "關島濕地 1,878 塊" } },
  SpeciesObservations: { theme: "環境氣候", group: "生態保育", zh: "物種觀測紀錄", alt: "Species Observations", icon: Bird, topics: ["環境氣候", "生物多樣性", "GBIF"],
    processing: "GBIF；bbox／行政區判定；PMTiles z6–14", note: "觀測努力，不是豐度",
    desc: { pr: "波多黎各各市物種觀測紀錄筆數", gu: "關島各村物種觀測紀錄筆數" } },
  PolicyZones: { theme: "人口社經", group: "政策分區", zh: "政策分區", alt: "Policy Zones", icon: LandPlot, topics: ["人口社經", "機會區", "政策分區"],
    processing: "HUD；bbox／行政區判定；PMTiles z6–14", note: "兩類面積不可相加",
    desc: { pr: "波多黎各機會區與低收入住宅合格普查區", gu: "關島機會區 25 區" } },
  Zoning: { theme: "人口社經", group: "政策分區", zh: "土地使用分區", alt: "Zoning", icon: LandPlot, topics: ["人口社經", "土地分區"],
    processing: "GovGuamGIS；bbox／行政區判定；PMTiles z6–14", note: "授權未明示；非法定分區圖",
    desc: { gu: "關島土地使用分區 122 面" } },
  MilitaryAreas: { theme: "人口社經", group: "政策分區", zh: "軍事設施範圍", alt: "Military Installations", icon: Shield, topics: ["人口社經", "軍事"],
    processing: "Census TIGER/Line；bbox／行政區判定；PMTiles z6–14", note: "概略範圍",
    desc: { gu: "關島軍事設施 3 處（普查製圖範圍）" } },
  CultureVenues: { theme: "觀光", group: "文化", zh: "文化設施", alt: "Cultural Venues", icon: Landmark, topics: ["觀光", "文化", "圖書館", "博物館", "劇院"],
    processing: "IMLS／Overture；依名稱細分類；PMTiles z6–14", note: "依店名判讀，非完整名冊",
    desc: { pr: "波多黎各文化設施 550 處", gu: "關島文化設施 17 處" } },
  HistoricPlaces: { theme: "觀光", group: "史蹟", zh: "史蹟名錄", alt: "Historic Places", icon: Landmark, topics: ["觀光", "史蹟"],
    processing: "National Park Service；bbox／行政區判定；PMTiles z6–14", note: "多數是示意點",
    desc: { pr: "波多黎各國家史蹟名錄 358 筆", gu: "關島國家史蹟名錄 68 筆" } },
  Attractions: { theme: "觀光", group: "景點", zh: "遊憩景點", alt: "Attractions", icon: FerrisWheel, topics: ["觀光", "景點", "觀光"],
    processing: "Overture Maps；bbox／行政區判定；PMTiles z6–14", note: "依店名判讀，非完整名冊",
    desc: { pr: "波多黎各露營地、水上樂園、動物園等 104 處", gu: "關島水上樂園、動物園、主題樂園等 6 處" } },
  Lodging: { theme: "觀光", group: "住宿", zh: "住宿", alt: "Lodging", icon: Bed, topics: ["觀光", "住宿", "旅館"],
    processing: "Overture Maps；bbox／行政區判定；PMTiles z6–14", note: "不含整棟出租民宅",
    desc: { pr: "波多黎各住宿 1,426 處", gu: "關島住宿 76 處" } },
  FoodPlaces: { theme: "觀光", group: "餐飲", zh: "餐飲店家", alt: "Food & Drink", icon: Utensils, topics: ["觀光", "餐飲", "餐廳"],
    processing: "Overture Maps；bbox／行政區判定；PMTiles z6–14", note: "只收高可信度店家",
    desc: { pr: "波多黎各餐飲店家 7,772 處", gu: "關島餐飲店家 201 處" } },
  PlacesOfWorship: { theme: "宗教", group: "禮拜場所", zh: "禮拜場所", alt: "Places of Worship", icon: Church, topics: ["宗教", "宗教", "教堂"],
    processing: "Overture Maps；bbox／行政區判定；PMTiles z6–14", note: "商業地點資料",
    desc: { pr: "波多黎各禮拜場所 2,604 處", gu: "關島禮拜場所 77 處" } },
  FinancialPoints: { theme: "基礎建設", group: "金融", zh: "金融服務點", alt: "Financial Services", icon: Banknote, topics: ["基礎建設", "金融", "銀行", "ATM"],
    processing: "FDIC／Overture；bbox／行政區判定；PMTiles z6–14", note: "ATM 與信用合作社不完整",
    desc: { pr: "波多黎各銀行、信用合作社、ATM 385 處", gu: "關島銀行、信用合作社、ATM 31 處" } },
  PublicServices: { theme: "基礎建設", group: "公共生活", zh: "公共服務據點", alt: "Public Services", icon: Mail, topics: ["基礎建設", "郵局", "公所"],
    processing: "USGS／GSA；bbox／行政區判定；PMTiles z6–14", note: "非完整名冊",
    desc: { pr: "波多黎各郵局、市政廳、聯邦建物 259 處", gu: "關島郵局、村辦公室、聯邦建物 30 處" } },
  BroadcastAntennas: { theme: "基礎建設", group: "通訊", zh: "廣播與天線", alt: "Broadcast & Antennas", icon: RadioTower, topics: ["基礎建設", "廣播", "天線"],
    processing: "FCC；bbox／行政區判定；PMTiles z6–14", note: "不含執照人個資",
    desc: { pr: "波多黎各廣播電臺 331 與天線結構 768", gu: "關島廣播電臺 37 與天線結構 26" } },
  PollutionIncidents: { theme: "海洋", group: "海域事件", zh: "海洋污染事件", alt: "Marine Incidents", icon: TriangleAlert, topics: ["海洋", "海洋污染", "事故"],
    processing: "NOAA IncidentNews；bbox／行政區判定；PMTiles z6–14", note: "歷年事件",
    desc: { pr: "波多黎各周邊海域事件 74 件", gu: "關島周邊海域事件 23 件" } },
  Microplastics: { theme: "海洋", group: "海域事件", zh: "微塑膠樣本", alt: "Microplastics Samples", icon: Fish, topics: ["海洋", "微塑膠", "海洋"],
    processing: "NOAA NCEI；bbox／行政區判定；PMTiles z6–14", note: "CC0；單位不同不可比",
    desc: { pr: "周邊加勒比海微塑膠樣本 406 筆" } },
  CoastalSurveySites: { theme: "海洋", group: "海象與調查", zh: "珊瑚礁調查站位", alt: "Reef Survey Sites", icon: Fish, topics: ["海洋", "珊瑚礁", "調查"],
    processing: "NOAA NCEI；bbox／行政區判定；PMTiles z6–14", note: "抽樣調查，非定點站",
    desc: { pr: "波多黎各珊瑚礁魚類調查站位 901 處", gu: "關島珊瑚礁魚類調查站位 328 處" } },
  MarineStations: { theme: "海洋", group: "海象與調查", zh: "海象觀測站", alt: "Marine Stations", icon: Anchor, topics: ["海洋", "海象", "潮位", "浮標"],
    processing: "NOAA；bbox／行政區判定；PMTiles z6–14", note: "只有站位",
    desc: { pr: "波多黎各水位站、浮標 22 處", gu: "關島水位站、浮標 4 處" } },
  TriManufacturing: { theme: "工商登記", group: "製造業", zh: "有毒物質申報設施", alt: "TRI Facilities", icon: Factory, topics: ["工商登記", "製造業", "TRI"],
    processing: "EPA TRI；bbox／行政區判定；PMTiles z6–14", note: "只含達申報門檻者",
    desc: { pr: "波多黎各 TRI 申報設施 81 處", gu: "關島 TRI 申報設施 1 處" } },
  AgriPoints: { theme: "農業", group: "農業據點", zh: "農業據點", alt: "Agricultural Sites", icon: Sprout, topics: ["農業", "農業", "市集"],
    processing: "Overture Maps；bbox／行政區判定；PMTiles z6–14", note: "不收農場",
    desc: { pr: "波多黎各農業資材與市集 83 處" } },
  SoilTypes: { theme: "農業", group: "土壤", zh: "土壤分類", alt: "Soil Types", icon: Mountain, topics: ["農業", "土壤"],
    processing: "GovGuamGIS；bbox／行政區判定；PMTiles z6–14", note: "授權未明示",
    desc: { gu: "關島土壤調查單元 1,445 面" } },
  AnimalServices: { theme: "動物福利", group: "動物醫療", zh: "獸醫與動物收容救援", alt: "Veterinary & Animal Rescue", icon: PawPrint, topics: ["動物福利", "獸醫", "動物"],
    processing: "Overture Maps；bbox／行政區判定；PMTiles z6–14", note: "非官方名冊",
    desc: { pr: "波多黎各獸醫與動物收容救援 196 處", gu: "關島獸醫與動物收容救援 4 處" } },
};
const UST_DATA_MANIFEST_ENTRIES = Object.fromEntries(UST_DATA_SPECS.map((spec) => {
  const cc = spec.key.slice(0, 2) as UstCc;
  const m = UST_DATA_ENTRY_META[spec.key.slice(2)]!;
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = ["multiSelect", ...(spec.heat ? ["palette"] : []), "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "palette" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: cc.toUpperCase() as "PR" | "GU", section: { theme: m.theme, group: m.group },
    ...layerName(spec.key === "guMarineProtected" ? { zh: "海洋保護區", alt: "Marine Protected Areas" } : spec.key === "guCareFacilities" ? { zh: "公衛社福據點", alt: "Health & Social Offices" } : spec.key === "guTsunamiWarning" ? { zh: "海嘯集合點與疏散區", alt: "Tsunami Assembly & Zones" } : { zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: ustSpecFiles(spec).map((f) => ({ datasetId: f.replace(/\.pmtiles$/, ""), confidence: "HIGH" as const })), processing: m.processing, note: m.note },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（美國屬地規格）自建 mapbox-pmtiles source；source-layer=${layers}`, staticAssets: ustSpecFiles(spec).map((f) => `./world/${f}`) },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: m.desc[cc]!,
    topics: [UST_NAME[cc].zh, ...m.topics],
  }];
})) as Record<UstDataKey, LayerManifestEntry>;
const UST_METRIC_ENTRY_META: typeof UST_DATA_ENTRY_META = {
  CountyBusiness: { theme: "工商登記", group: "企業統計", zh: "商業型態統計", alt: "Business Patterns", icon: Coins, topics: ["工商登記", "工商", "就業"],
    processing: "U.S. Census Bureau CBP；bbox／行政區判定；PMTiles z6–14", note: "就業與薪資為加雜訊估計",
    desc: { pr: "波多黎各各市有員工事業單位、就業、薪資（2023）" } },
  Socioeconomic: { theme: "人口社經", group: "社經", zh: "社經指標", alt: "Socioeconomic Indicators", icon: Coins, topics: ["人口社經", "社經", "所得", "房價", "租金"],
    processing: "PR：ACS 2020–2024、RUCC、HUD FMR；GU：2020 Island Areas 普查", note: "抽樣或普查值；缺值不當 0",
    desc: { pr: "波多黎各市與普查區的所得、房價、租金、城鄉分類", gu: "關島各村人口、年齡、家戶數" } },
  Governor2024: { theme: "人口社經", group: "選區", zh: "州長選舉 2024", alt: "Governor Election 2024", icon: Vote, topics: ["人口社經", "選舉", "州長"],
    processing: "第三方彙整的市級票數", note: "非官方；授權未明示",
    desc: { pr: "波多黎各 2024 州長選舉各市得票（非官方彙整）" } },
  CrimeStats: { theme: "執法治安", group: "警政司法", zh: "犯罪通報", alt: "Reported Offences", icon: Siren, topics: ["執法治安", "犯罪", "治安"],
    processing: "警察局 2026 年 1–9 月初步件數（市級）", note: "初步件數，未除人口；授權未明示",
    desc: { pr: "波多黎各各市第一類犯罪通報件數（2026 年 1–9 月初步）" } },
  LandslideSusceptibility: { theme: "災害", group: "地質", zh: "易崩塌地形", alt: "Landslide-prone Terrain", icon: MountainSnow, topics: ["災害", "崩塌", "坡地"],
    processing: "USGS 坡度起伏門檻模型（市級彙總）", note: "地形模型估計",
    desc: { pr: "波多黎各各市易崩塌地形占比與清冊崩塌數" } },
  RiskIndex: { theme: "災害", group: "風險指數", zh: "天災風險", alt: "Natural Hazard Risk", icon: ShieldAlert, topics: ["災害", "天災風險", "FEMA"],
    processing: "FEMA National Risk Index 預期年損失", note: "模型估計；不顯示評級",
    desc: { pr: "波多黎各各市天災預期年損失", gu: "關島各普查區天災預期年損失" } },
  FemaHistory: { theme: "災害", group: "風險指數", zh: "聯邦災害紀錄", alt: "Federal Disaster History", icon: BarChart3, topics: ["災害", "災害宣告", "FEMA"],
    processing: "OpenFEMA 宣告與公共設施復原工程（市級彙總）", note: "歷年累積承諾數",
    desc: { pr: "波多黎各各市聯邦災害宣告與復原工程" } },
  AssessedValue: { theme: "人口社經", group: "住宅", zh: "土地評定值", alt: "Assessed Land Value", icon: Scale, topics: ["人口社經", "土地", "評定值"],
    processing: "GovGuamGIS 2024 地籍評定值村級加總", note: "稅務評定值，不是市價；授權未明示",
    desc: { gu: "關島各村土地評定值加總與地塊數" } },
};
const UST_METRIC_MANIFEST_ENTRIES = Object.fromEntries(UST_METRIC_SPECS.map((spec) => {
  const cc = spec.cc;
  const m = UST_METRIC_ENTRY_META[spec.key.slice(2)]!;
  const select = spec.metrics.length > 1;
  const kinds = (select ? ["select", "slider"] : ["slider"]) as ("select" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: cc.toUpperCase() as "PR" | "GU", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: spec.file.replace(/\.pmtiles$/, ""), confidence: "HIGH" }], processing: m.processing, note: m.note },
    dataClass: "D",
    source: { kind: "custom", note: `useUstMetricLayer 自建 mapbox-pmtiles source；source-layer=${spec.layers.map((l) => l.sourceLayer).join("／")}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: m.desc[cc]!,
    topics: [UST_NAME[cc].zh, ...m.topics],
  }];
})) as Record<UstMetricKey, LayerManifestEntry>;
const ustArea = (cc: UstCc, kind: "admin" | "population"): LayerManifestEntry => {
  const admin = kind === "admin";
  const key = `${cc}${admin ? "AdminBoundaries" : "Population"}` as UstAreaKey;
  const pr = cc === "pr";
  return {
    key,
    country: cc.toUpperCase() as "PR" | "GU", section: admin ? { theme: "底圖", group: "行政邊界" } : { theme: "人口社經", group: "人口分布" },
    ...layerName(admin ? { zh: "行政區界", alt: "Administrative Boundaries" } : { zh: "人口密度", alt: "Population Density", qualifier: pr ? "ACS 2020–2024" : "2020 普查" }),
    expandable: true,
    color: admin ? "#9ca3af" : "#f59e0b",
    icon: admin ? Map : Users,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: `${cc}_${admin ? "admin_boundaries" : "population"}`, confidence: "HIGH" }],
      processing: admin
        ? (pr ? "Census Cartographic Boundary 2024 500k（state／county／cousub，STATEFP=72）→ territory、78 municipio、901 barrio；PMTiles z5–13" : "Census Cartographic Boundary 2024 500k（STATEFP=66）→ territory、19 village；PMTiles z6–14")
        : (pr ? "ACS 2020–2024 五年 B01003（table-based summary file）接 CB 2024 市、區 → 密度（陸地面積）；全島 3,234,309 對帳一致；PMTiles z5–13" : "GovGuamGIS 2020 Census 區塊群表接 CB 2024 區塊群，加總到 19 村 → 密度；9 個區塊群來源表空白標未涵蓋；PMTiles z6–14"),
      note: admin ? "公有領域；不畫海域主張線" : (pr ? "公有領域；五年估計含誤差範圍" : "GovGuamGIS 授權未明示；7 村總數偏低（來源表空白）"),
    },
    dataClass: "D",
    source: { kind: "custom", note: `useUst${admin ? "Admin" : "Population"}Layers 自建 mapbox-pmtiles source（select 擇一層級）`, staticAssets: [`./world/${cc}_${admin ? "admin_boundaries" : "population"}.pmtiles`] },
    legend: key,
    popup: key,
    params: { count: 2, kinds: admin ? ["slider", "select"] : ["select", "slider"] },
    description: admin
      ? (pr ? "波多黎各行政區界（屬地、78 市、901 區；Census 製圖邊界 2024）" : "關島行政區界（島界、19 村；Census 製圖邊界 2024）")
      : (pr ? "波多黎各人口密度（ACS 2020–2024 五年估計；市、區兩層級）" : "關島人口密度（2020 普查；村、區塊群兩層級）"),
    topics: [UST_NAME[cc].zh, admin ? "行政區" : "人口", admin ? "邊界" : "人口密度", "Census"],
  };
};
const UST_AREA_MANIFEST_ENTRIES: Record<UstAreaKey, LayerManifestEntry> = {
  prAdminBoundaries: ustArea("pr", "admin"), prPopulation: ustArea("pr", "population"),
  guAdminBoundaries: ustArea("gu", "admin"), guPopulation: ustArea("gu", "population"),
};

/** 美國第 1 波 9 層（2026-11-25）：規格在 usDataLayers.ts，本表只放側欄分類、名稱、上游說明。 */
const US_DATA_ENTRY_META: Record<UsDataKey, { theme: string; group: string; zh: string; alt: string; icon: LucideIcon; dataset: string; description: string; topics: string[]; processing: string; note: string }> = {
  usStations: { theme: "交通", group: "場站", zh: "大眾運輸站", alt: "Transit Stops", icon: Bus, dataset: "us_stations", topics: ["美國", "交通", "公車站", "地鐵", "Amtrak", "GTFS"],
    description: "美國大眾運輸站 582,087 處（BTS National Transit Map 各業者 GTFS 彙整＋Amtrak 1,022 站；公車站要放大後才顯示）", processing: "NTM Stops CSV（location_type 0／1）＋NTAD Amtrak Stations；郡面空間判定；PMTiles stops z5–11（z5–8 只留軌道、渡輪、Amtrak）", note: "NTM CC BY 3.0 US／Amtrak 公有領域；未上傳 GTFS 的業者未涵蓋" },
  usRailLines: { theme: "交通", group: "鐵路", zh: "鐵路網", alt: "Rail Network", icon: TrainTrack, dataset: "us_rail_lines", topics: ["美國", "交通", "鐵路", "FRA", "NARN"],
    description: "美國鐵路網 235,645 段（FRA North American Rail Network；幹線、支線、調車場、停駛線）", processing: "NTAD NARN Lines 只收 COUNTRY=US、50 州＋DC；州郡取來源欄位；PMTiles rail z3–12（z3–6 只畫幹線）", note: "公有領域；STFIPS 填州縮寫的 57 段丟棄" },
  usHighways: { theme: "交通", group: "公路", zh: "國家公路系統", alt: "National Highway System", icon: Route, dataset: "us_highways", topics: ["美國", "交通", "公路", "州際公路", "NHS", "FHWA", "AADT"],
    description: "美國國家公路系統 482,407 段（FHWA NHS 2025-08 版；州際公路、快速道路、主要幹道；含 AADT）", processing: "NTAD NHS GeoJSON；州郡取來源 STFIPS／CTFIPS；PMTiles roads z3–12（z3–5 只畫州際）", note: "公有領域；AADT 為各州回報年份；0／負值視為缺值" },
  usTransportHubs: { theme: "交通", group: "機場與港口", zh: "機場與港口", alt: "Airports & Ports", icon: Plane, dataset: "us_transport_hubs", topics: ["美國", "交通", "機場", "港口", "FAA", "USACE"],
    description: "美國營運中航空設施 18,947 處（FAA NASR；商業客運 505）＋USACE 主要港口 145", processing: "NTAD Aviation Facilities（ARPT_STATUS=O）＋USACE Principal Ports 面轉代表點；PMTiles hubs z3–10", note: "公有領域；私用設施預設不開；不輸出電話欄" },
  usPowerPlants: { theme: "能源", group: "電廠", zh: "電廠", alt: "Power Plants", icon: Factory, dataset: "us_power_plants", topics: ["美國", "能源", "電廠", "EIA-860"],
    description: "美國運轉中電廠 14,325 座（EIA-860 2025；依最大容量能源分色、容量分級大小）", processing: "EIA-860 2025 Plant＋Generator（Operable）彙總到電廠；郡面空間判定；PMTiles plants z3–10", note: "公有領域；≥1 MW；退役與規劃中機組不含" },
  usPowerGrid: { theme: "能源", group: "電網", zh: "輸電網", alt: "Transmission Lines", icon: Cable, dataset: "us_power_grid", topics: ["美國", "能源", "輸電線", "變電所", "HIFLD", "OSM"],
    description: "美國輸電線 94,339 段（HIFLD 存檔 2025-08；依電壓分色）＋變電所 73,586 處（OSM，放大後顯示）", processing: "SeerAI HIFLD 存檔 GeoParquet＋Overture base/infrastructure class=substation；郡面空間判定；PMTiles lines z3–11（z3–6 只畫 ≥220 kV 與直流）、substations z7–12", note: "輸電線 CC BY 4.0（HIFLD 存檔，不再更新）；變電所 ODbL（OSM，非官方）" },
  usRenewables: { theme: "能源", group: "再生能源", zh: "風機與大型太陽能", alt: "Wind Turbines & Utility Solar", icon: Wind, dataset: "us_renewables", topics: ["美國", "能源", "風機", "太陽能", "USWTDB", "USPVDB"],
    description: "美國風機 77,649 座（USWTDB v9.1）＋大型地面型太陽能 6,611 處（USPVDB v4.0，放大後畫範圍）", processing: "USWTDB CSV、USPVDB GeoJSON；郡面空間判定；PMTiles turbines z4–10／solar_points z3–10／solar z8–13", note: "公有領域；屋頂型太陽能不含" },
  usOilGas: { theme: "能源", group: "石化 · 油氣", zh: "油氣設施與管線", alt: "Oil & Gas Infrastructure", icon: Flame, dataset: "us_oil_gas", topics: ["美國", "能源", "煉油廠", "天然氣", "管線", "外海", "BOEM", "HIFLD"],
    description: "美國煉油廠 132、天然氣處理廠 478、LNG 站 8、外海平台 1,303、外海井 56,495、管線 49,165 段", processing: "HIFLD 存檔（EIA 層）＋BOEM／BSEE MMC_Layers 0–2；外海標 offshore 保留；PMTiles facilities z3–10／wells z6–10／pipelines z3–11", note: "逐列：HIFLD 存檔 CC BY 4.0／BOEM 聯邦作品；陸域油氣井見「州油氣井」（18 州）" },
  usStateWells: { theme: "能源", group: "石化 · 油氣", zh: "州油氣井", alt: "State Oil & Gas Wells", icon: Flame, dataset: "us_state_wells", topics: ["美國", "能源", "油氣井", "州"],
    description: "美國 18 州主管機關油氣井 2,216,726 口（州子層；其他州未涵蓋）", processing: "各州 ArcGIS 井位服務逐州下載（筆數對帳）；狀態依州原文關鍵字歸類；郡面空間判定、跨州誤落點丟棄；PMTiles wells z6–12", note: "授權未明示（各州）；不收井名與地主名" },
  usNavAids: { theme: "交通", group: "航標", zh: "航標", alt: "Aids to Navigation", icon: Anchor, dataset: "us_aton", topics: ["美國", "海事", "航標", "燈塔", "浮標", "海岸防衛隊", "NOAA"],
    description: "美國海岸防衛隊航標 49,463 處（燈塔與固定燈 14,635、燈浮標 6,990、浮標 10,757、無燈標誌 15,967、其他 1,114；NOAA MarineCadastre 2025-11-25 版）", processing: "AtoN.gpkg；屬地、境外（Natural Earth 國界與離他國陸地較近者）、名稱結尾 (C) 的加拿大航標與同名同座標同屬性重複列排除；州郡歸屬（5 km 內）；PMTiles 分 major_lights z3／lights z6／lighted_buoys z7／buoys z8／marks z9，各到 z11；備註欄不輸出", note: "公有領域；不可用於航行；只涵蓋 31 州" },
  usOceanStations: { theme: "海洋", group: "海象觀測站", zh: "潮位站與浮標站", alt: "Tide & Buoy Stations", icon: Waves, dataset: "us_ocean_stations", topics: ["美國", "海洋", "潮位站", "浮標", "NOAA", "NDBC", "CO-OPS"],
    description: "美國潮位站 225、五大湖水位站 50（NOAA CO-OPS）與浮標、岸基、平台、海嘯監測站 817（NDBC），共 1,092 站；只有站點，無即時值", processing: "CO-OPS mdapi stations?type=waterlevels＋NDBC activestations.xml；離 50 州海岸 350 km 內；NDBC 轉載的 CO-OPS 站 500 m 內去重；PMTiles stations z3–10", note: "公有領域；NDBC 清單含夥伴機構營運的站" },
  usFerryRoutes: { theme: "交通", group: "渡輪", zh: "渡輪航線", alt: "Ferry Routes", icon: Ship, dataset: "us_ferry_routes", topics: ["美國", "交通", "渡輪", "航線", "BTS", "NCFO"],
    description: "美國渡輪航線 534 條（BTS 全國渡輪營運者普查 936 筆，去程回程合併；資料到 2020-12-31，載客載車為 2019 年去回程合計）", processing: "NTAD Ferry Routes 964 段，同營運者、同兩端、同載運類別的去回程合併（936→534）；排除屬地（波多黎各、美屬維京、美屬薩摩亞）28 段；州郡以代表點歸屬；PMTiles routes z3–12", note: "公有領域；約 3 成沒回報載客量" },
  usAmtrakRoutes: { theme: "交通", group: "鐵路", zh: "Amtrak 路線", alt: "Amtrak Routes", icon: TrainFront, dataset: "us_amtrak_routes", topics: ["美國", "交通", "鐵路", "Amtrak", "客運"],
    description: "Amtrak 客運路線 49 條（BTS／FRA，2026-05-12 更新）", processing: "NTAD Amtrak Routes；座標簡化 0.0002 度（約 20 m）；PMTiles routes z3–12", note: "公有領域；共用軌道的路線互相重疊" },
  usAirspace: { theme: "交通", group: "空域", zh: "FAA 管制與特殊用途空域", alt: "FAA Controlled & Special-Use Airspace", icon: Radar, dataset: "us_airspace", topics: ["美國", "交通", "空域", "航空", "FAA", "禁航", "限制區", "MOA"],
    description: "美國 B／C／D 級管制空域 1,270 面與禁航、限制、軍事作業、警告、警戒、危險區 1,513 面，共 2,783 面（FAA AIS 2026-12-15 擷取；僅供檢視，不可用於飛行）", processing: "FAA Class_Airspace（取 B／C／D，不含 E 級 4,336 筆與重複的特殊用途型別）與 Special_Use_Airspace；排除屬地、加拿大、墨西哥、巴哈馬等外國空域（B／C／D 只收 CLASS 型）；座標簡化 0.0005 度（約 50 m）；PMTiles areas z3–11", note: "授權未明示（聯邦政府作品）；不含 E 級與臨時空域" },
  usFuelStations: { theme: "能源", group: "加油站", zh: "加油站", alt: "Gas Stations", icon: Fuel, dataset: "us_fuel_stations", topics: ["美國", "能源", "加油站", "Overture"],
    description: "美國加油站 170,712 處（Overture Places，非官方；放大後顯示）", processing: "Overture places gas_station／fueling_station／truck_gas_station；郡面空間判定；PMTiles stations z6–12", note: "CDLA-Permissive-2.0；非官方" },
  usSchools: { theme: "教育", group: "學校", zh: "學校", alt: "Schools", icon: School, dataset: "us_schools", topics: ["美國", "教育", "學校"],
    description: "美國公私立中小學與大專院校 128,248 所（2024-25／2023-24 學年）", processing: "全國教育統計中心公立、私立與大專名冊合併，同點同名併點；州郡以空間判定", note: "公有領域；屬地不含" },
  usCampuses: { theme: "教育", group: "校地", zh: "大專校地", alt: "College Campuses", icon: GraduationCap, dataset: "us_campuses", topics: ["美國", "教育", "大專", "校地"],
    description: "美國大專校地範圍 5,796 面（HIFLD 存檔 2025-08）", processing: "取 2025-08 存檔的大專校地面，排除屬地", note: "CC BY 4.0；僅大專，不含中小學校地" },
  usSchoolDistricts: { theme: "教育", group: "學區", zh: "學區", alt: "School Districts", icon: MapPinned, dataset: "us_school_districts", topics: ["美國", "教育", "學區"],
    description: "美國學區界線 13,305 面（統一 10,856、小學 1,971、中學 478；2025 年版）", processing: "人口普查局 2025 年簡化版學區界線", note: "公有領域；三類互相重疊，預設只開統一學區" },
  usChildcare: { theme: "社福長照", group: "托育", zh: "托育中心", alt: "Child Care Centers", icon: Baby, dataset: "us_childcare", topics: ["美國", "社福", "托育", "幼兒"],
    description: "美國托育機構 122,158 處（HIFLD 存檔 2025-08；不含家庭式托育）", processing: "排除家庭式托育與人名住所後併點", note: "CC BY 4.0；不含住址電話" },
  usLongTermCare: { theme: "社福長照", group: "長照住宿", zh: "長照住宿機構", alt: "Nursing & Assisted Living", icon: BedDouble, dataset: "us_long_term_care", topics: ["美國", "社福", "長照", "護理之家"],
    description: "美國護理之家與協助生活機構 42,600 處（聯邦認證名單 2026-11＋存檔 2025-08）", processing: "聯邦認證名單與存檔合併併點；8 床以下協助生活不出點位", note: "公有領域／CC BY 4.0" },
  usHospitals: { theme: "醫療", group: "點位", zh: "醫院", alt: "Hospitals", icon: Hospital, dataset: "us_hospitals", topics: ["美國", "醫療", "醫院"],
    description: "美國醫院 8,353 家（存檔 2025-08＋地質調查局名冊；急診與星等取自聯邦醫療保險名單）", processing: "兩來源依距離與名稱配對併點", note: "公有領域／CC BY 4.0" },
  usHealthCenters: { theme: "醫療", group: "點位", zh: "社區健康中心", alt: "Community Health Centers", icon: Stethoscope, dataset: "us_health_centers", topics: ["美國", "醫療", "社區健康中心"],
    description: "美國聯邦資助社區健康中心服務據點 17,585 處", processing: "衛生資源服務署據點名冊併點", note: "公有領域" },
  usHivCare: { theme: "醫療", group: "點位", zh: "愛滋照護機構", alt: "HIV Care Providers", icon: HeartHandshake, dataset: "us_hiv_care", topics: ["美國", "醫療", "愛滋", "照護"],
    description: "美國接受聯邦愛滋照護補助的機構 2,137 處（2023 通報年度）", processing: "衛生資源服務署組織名冊併點", note: "公有領域；組織層級名冊" },
  usShelters: { theme: "民防避難", group: "避難設施", zh: "避難收容場所名冊", alt: "Shelter Directory", icon: Tent, dataset: "us_shelters", topics: ["美國", "防災", "避難", "收容"],
    description: "美國避難收容場所名冊 68,098 處（存檔 2025-08；事前登錄，不代表目前開放）", processing: "國家收容系統名冊併點，不含聯絡資料", note: "CC BY 4.0；各州涵蓋不均" },
  usPolice: { theme: "執法治安", group: "警政", zh: "警察機關", alt: "Police Agencies", icon: Shield, dataset: "us_police", topics: ["美國", "治安", "警察"],
    description: "美國警察機關據點 25,903 處（存檔 2025-08＋地質調查局名冊）", processing: "兩來源依距離與名稱配對併點", note: "公有領域／CC BY 4.0" },
  usCourtsPrisons: { theme: "執法治安", group: "司法矯正", zh: "監所與法院", alt: "Prisons & Courthouses", icon: Scale, dataset: "us_courts_prisons", topics: ["美國", "司法", "監獄", "法院"],
    description: "美國監獄 1,852、法院 3,654 與監所範圍 5,933 面", processing: "監獄與法院取地質調查局、監所範圍取存檔 2025-08", note: "公有領域／CC BY 4.0" },
  usBorderCrossings: { theme: "交通", group: "口岸", zh: "陸路邊境口岸", alt: "Land Border Crossings", icon: DoorOpen, dataset: "us_border_crossings", topics: ["美國", "交通", "邊境", "口岸"],
    description: "美國陸路邊境口岸 110 處與近 12 個月入境量（2025-11 至 2026-10）", processing: "運輸統計局月資料彙整為近 12 個月", note: "公有領域；只有陸路入境" },
  usPlaceNames: { theme: "底圖", group: "地名 Gazetteer", zh: "地名", alt: "Place Names", icon: Tag, dataset: "us_place_names", topics: ["美國", "地名", "聚落"],
    description: "美國官方地名 959,247 筆（2026-12-08 版；預設只開聚落）", processing: "地質調查局地名檔分五大類", note: "公有領域；屬地不含" },
  usUrbanAreas: { theme: "人口社經", group: "都市紋理", zh: "都市區範圍", alt: "Urban Areas", icon: Building2, dataset: "us_urban_areas", topics: ["美國", "都市", "人口"],
    description: "美國都市化範圍 2,612 區（2020 普查定義；人口 2020–2024 估計）", processing: "普查局都市區界線接人口估計", note: "公有領域" },
  usTopoIndex: { theme: "底圖", group: "歷史地圖", zh: "歷史地形圖索引", alt: "Historical Topo Map Index", icon: MapIcon, dataset: "us_historical_topo_index", topics: ["美國", "歷史地圖", "地形圖"],
    description: "美國歷史地形圖圖幅索引 70,741 幅（1879–2006；附官方下載連結）", processing: "掃描清單依比例尺與圖幅範圍彙整，不下載影像", note: "公有領域" },
  usTribalAreas: { theme: "人口社經", group: "原住民族", zh: "原住民族地區", alt: "Tribal Areas", icon: UsersRound, dataset: "us_tribal_areas", topics: ["美國", "原住民", "保留地"],
    description: "美國原住民族相關統計地區 704 處（2025 年版；不等於法定信託土地）", processing: "普查局原住民族地區界線", note: "公有領域" },
  usFireStations: { theme: "消防", group: "點位", zh: "消防站與 EMS 站", alt: "Fire & EMS Stations", icon: Flame, dataset: "us_fire_ems_stations", topics: ["美國", "消防", "緊急救護"],
    description: "美國消防站與緊急醫療站 51,864 處", processing: "地質調查局公共建物名冊取消防與救護", note: "公有領域；來源不分兩類" },
  usSnapRetailers: { theme: "基礎建設", group: "公共生活", zh: "食物券可用店家", alt: "SNAP Retailers", icon: Store, dataset: "us_snap_retailers", topics: ["美國", "食物券", "零售"],
    description: "美國可使用食物券（SNAP）的零售店 246,140 家（不是社福據點）", processing: "農業部食物營養局店家清單併同點重複紀錄", note: "授權未明示" },
  usBikeshare: { theme: "交通", group: "共享運具", zh: "共享單車站", alt: "Bike Share Stations", icon: Bike, dataset: "us_bikeshare", topics: ["美國", "交通", "共享單車", "微型運具"],
    description: "美國共享單車固定站點 9,487 處（BTS，2025 年仍營運；不含可借車數）", processing: "逐年紀錄取 2025 年未結束的站、併跨系統同座標重複；PMTiles bikeshare z3–13", note: "公有領域；不是即時車輛數" },
  usUasFacilityMap: { theme: "交通", group: "空域", zh: "無人機飛行高度上限", alt: "UAS Facility Map Ceilings", icon: Radar, dataset: "us_uas_facility_map", topics: ["美國", "交通", "無人機", "空域", "FAA"],
    description: "美國管制空域機場周邊的無人機自動授權高度上限 5,492 面（FAA；不可用於飛行決策）", processing: "FAA UAS Facility Maps 同高度、同機場的相鄰格合併；PMTiles uas_ceiling z3–12", note: "授權未明示；不可用於飛行決策" },
  usPrimarySecondaryRoads: { theme: "交通", group: "公路", zh: "主次幹道", alt: "Primary & Secondary Roads", icon: Route, dataset: "us_primary_secondary_roads", topics: ["美國", "交通", "道路", "州道", "TIGER"],
    description: "美國主要與次要道路 262,982 段（人口普查局 TIGER/Line 2026；不含地方道路，與國家公路系統口徑不同）", processing: "TIGER/Line 2026 PRISECROADS 逐州合併，簡化約 10 m；PMTiles roads z3–11", note: "公有領域；不含地方道路" },
  usGradeCrossings: { theme: "交通", group: "鐵路", zh: "鐵路平交道與立體交叉", alt: "Rail–Road Crossings", icon: TrafficCone, dataset: "us_grade_crossings", topics: ["美國", "交通", "鐵路", "平交道", "FRA"],
    description: "美國鐵路與道路交叉點 241,787 處（聯邦鐵路署清冊，含平面與立體交叉）", processing: "FRA Grade Crossing Inventory；明顯無效的交通量與年份改為缺值；PMTiles grade_crossings z3–12", note: "公有領域；清冊為填報值" },
  usFatalCrashes: { theme: "交通", group: "事故", zh: "死亡事故（2023）", alt: "Fatal Crashes (2023)", icon: TriangleAlert, dataset: "us_fatal_crashes", topics: ["美國", "交通", "事故", "死亡事故", "FARS"],
    description: "美國 2023 年死亡交通事故 37,640 件（NHTSA 定版；只含死亡事故，不含當事人資料）", processing: "FARS 2023 Final，剔除座標不明；PMTiles fatal_crashes z3–13", note: "公有領域；只含死亡事故" },
  usBridges: { theme: "交通", group: "橋梁", zh: "公路橋梁", alt: "Highway Bridges", icon: Milestone, dataset: "us_bridges", topics: ["美國", "交通", "橋梁", "NBI"],
    description: "美國公路橋梁與涵洞 621,327 座（國家橋梁清冊 2025-06；依橋況分色）", processing: "NBI 取少數欄位；橋況 ≥7 良好、5–6 尚可、≤4 不良；PMTiles bridges z3–11（低縮放抽稀）", note: "公有領域；非即時安全狀態" },
  usFaults: { theme: "災害", group: "地質", zh: "第四紀斷層", alt: "Quaternary Faults", icon: Mountain, dataset: "us_faults", topics: ["美國", "災害", "斷層", "地震", "USGS"],
    description: "美國第四紀活動斷層 112,809 段（USGS；只涵蓋 16 州，其他州未涵蓋）", processing: "USGS Qfaults 全國 GIS 檔（2020-10），簡化線形；PMTiles faults z3–11", note: "公有領域；僅 16 州" },
  usTornadoTracks: { theme: "災害", group: "氣象災害", zh: "龍捲風路徑", alt: "Tornado Tracks", icon: Tornado, dataset: "us_tornado_tracks", topics: ["美國", "災害", "龍捲風", "NOAA"],
    description: "美國 1950–2025 年龍捲風路徑 73,424 條（NOAA SPC；起迄點直線）", processing: "SPC SVRGIS 路徑檔，不可能的長寬值改缺值；PMTiles tornado_tracks z3–11", note: "公有領域；早年通報較少" },
  usWildfirePerimeters: { theme: "災害", group: "野火", zh: "野火周界（2020–2025）", alt: "Wildfire Perimeters (2020–2025)", icon: Flame, dataset: "us_wildfire_perimeters", topics: ["美國", "災害", "野火", "火災", "NIFC"],
    description: "美國 2020–2025 年野火與計畫燒除周界 34,603 面（跨機關消防中心）", processing: "NIFC WFIGS 周界，簡化約 20 m；PMTiles wildfire z3–11", note: "NIFC 責任聲明；不是完整火災史" },
  usWastewater: { theme: "水資源", group: "污水", zh: "污水處理與溢流許可設施", alt: "Wastewater Permit Facilities", icon: Droplets, dataset: "us_wastewater", topics: ["美國", "水資源", "污水", "EPA"],
    description: "美國污水處理廠 15,853 處與合流制溢流許可設施 684 處（EPA 許可名冊，不是水質量測）", processing: "EPA FRS／ECHO 許可清單併同一設施多張許可；PMTiles wwtp、cso z3–12", note: "公有領域；許可名冊" },
  usMonitoringStations: { theme: "水資源", group: "監測站", zh: "水文監測站", alt: "Water Monitoring Stations", icon: Gauge, dataset: "us_monitoring_stations", topics: ["美國", "水資源", "測站", "水位", "USGS"],
    description: "美國現役即時水文測站 16,687 站（地質調查局；只有站位，無量測值）", processing: "USGS site service 取現役且有即時連續資料的站；PMTiles monitoring_stations z3–12", note: "公有領域；只有站位" },
  usDams: { theme: "水資源", group: "水利設施", zh: "水壩", alt: "Dams", icon: Dam, dataset: "us_dams", topics: ["美國", "水資源", "水壩", "水土保持", "NID"],
    description: "美國水壩 92,472 座（陸軍工兵團清冊 2026-12-17；依潰壩後果分級分色，含農業部水保協建壩）", processing: "NID 全國 CSV，0 值壩高與庫容改缺值；PMTiles dams z3–12", note: "公有領域；分級不是潰壩機率" },
  usSportsFacilities: { theme: "運動休閒", group: "運動設施", zh: "運動設施", alt: "Sports Facilities", icon: Dumbbell, dataset: "us_sports_facilities", topics: ["美國", "運動", "健身房", "球場", "Overture"],
    description: "美國運動設施 252,314 處（Overture Places，非官方名冊，含私人健身房）", processing: "Overture places 運動類別白名單，排除停業與低可信度並併重複；PMTiles sports_facilities z3–12", note: "逐筆授權；非官方" },
  usParks: { theme: "運動休閒", group: "公園", zh: "公園與遊憩區", alt: "Parks & Recreation Areas", icon: Trees, dataset: "us_parks", topics: ["美國", "公園", "遊憩區", "國家公園", "州立公園", "PAD-US"],
    description: "美國公園與遊憩區 149,469 面（地質調查局保護區資料庫 4.1）", processing: "PAD-US 4.1 取公園與遊憩區類別，面積由幾何計算；PMTiles parks z3–12", note: "公有領域；地方公園收錄不均" },
  usCemeteries: { theme: "殯葬", group: "墓區", zh: "墓區", alt: "Cemeteries", icon: Cross, dataset: "us_cemeteries", topics: ["美國", "殯葬", "墓園", "墓區"],
    description: "美國墓區範圍 65,755 面（人口普查局地標資料；多數沒有名稱）", processing: "TIGER/Line 2025 地標 K2582 逐州合併，剔除極小無名面與誤標；PMTiles cemeteries z3–12", note: "公有領域；不保證完整" },
  usBeachStations: { theme: "水資源", group: "海灘", zh: "海灘水質監測站", alt: "Beach Monitoring Stations", icon: Waves, dataset: "us_beach_stations", topics: ["美國", "水資源", "海灘", "水質監測", "EPA"],
    description: "美國海灘水質監測站 6,843 站（EPA；27 州，只有站位）", processing: "EPA BEACON 站位，排除屬地與錯誤座標；PMTiles beach_stations z3–13", note: "EPA Data License；不是開放泳場清單" },
  usLandfills: { theme: "廢棄物", group: "掩埋場", zh: "掩埋場", alt: "Landfills", icon: Trash2, dataset: "us_landfills", topics: ["美國", "廢棄物", "掩埋場", "垃圾", "EPA", "LMOP"],
    description: "美國掩埋場 2,287 處（2024-09；不含缺座標的場）", processing: "EPA LMOP 清冊，關閉年依狀態拆欄；PMTiles landfills z3–12", note: "公有領域" },
  usWeatherStations: { theme: "環境氣候", group: "氣象觀測", zh: "氣象站", alt: "Weather Stations", icon: CloudRain, dataset: "us_weather_stations", topics: ["美國", "氣象", "雨量站", "測站", "NOAA", "GHCN"],
    description: "美國現役氣象站位 29,521 站（多數是志願雨量站；非即時值）", processing: "NOAA GHCN-Daily 站冊取現役站；PMTiles weather_stations z3–12", note: "公有領域" },
  usAirQualityStations: { theme: "環境氣候", group: "空氣品質", zh: "空氣品質監測站", alt: "Air Quality Monitors", icon: Wind, dataset: "us_air_quality_stations", topics: ["美國", "空氣品質", "PM2.5", "臭氧", "測站", "EPA"],
    description: "美國現役空品監測站 2,246 站（站位與監測項目；非即時濃度）", processing: "EPA AQS 站冊與監測器取現役站；PMTiles air_quality_stations z3–12", note: "公有領域" },
  usSuperfundSites: { theme: "環境氣候", group: "污染場址", zh: "列管污染場址", alt: "Superfund Sites", icon: Biohazard, dataset: "us_superfund_sites", topics: ["美國", "污染", "超級基金", "NPL", "EPA", "土壤"],
    description: "美國超級基金污染場址 1,805 處（列管中、提議、已除名）", processing: "EPA NPL 邊界依場址編號併面，缺邊界者用代表點；PMTiles superfund_sites／superfund_points", note: "EPA 資料使用授權" },
  usNationalForests: { theme: "林業", group: "國有林", zh: "國有林邊界", alt: "National Forest Boundaries", icon: TreePine, dataset: "us_national_forests", topics: ["美國", "林業", "國有林", "森林", "USFS"],
    description: "美國國有林與國家草原行政邊界 111 個（界內含非聯邦土地）", processing: "USFS 行政邊界簡化約 20 公尺；PMTiles national_forests z3–10", note: "CC BY 4.0" },
  usRoadlessAreas: { theme: "林業", group: "國有林", zh: "國有林無道路區", alt: "Roadless Areas", icon: Trees, dataset: "us_roadless_areas", topics: ["美國", "林業", "無道路區", "保育", "USFS"],
    description: "美國國有林無道路區 2,938 處", processing: "USFS 2001 規則與愛達荷、科羅拉多州規則合併層；PMTiles roadless_areas z3–11", note: "CC BY 4.0" },
  usForestRecreationSites: { theme: "林業", group: "森林遊憩", zh: "國有林遊憩點", alt: "Forest Recreation Sites", icon: Tent, dataset: "us_forest_recreation_sites", topics: ["美國", "林業", "露營", "步道", "遊憩", "USFS"],
    description: "美國國有林遊憩點 31,087 處（露營地、步道口等 9 類）", processing: "USFS 遊憩站點併成 9 類，排除私人小屋與污水傾倒站；PMTiles forest_recreation_sites z3–12", note: "CC BY 4.0" },
  usForestRoads: { theme: "林業", group: "林道", zh: "林道", alt: "Forest Roads", icon: Route, dataset: "us_forest_roads", topics: ["美國", "林業", "林道", "道路", "USFS"],
    description: "美國國有林道路 170,798 段（約 82% 只適合高底盤車）", processing: "USFS NFS Roads 簡化約 10 公尺；PMTiles forest_roads z3–12", note: "CC BY 4.0" },
  usProtectedAreas: { theme: "環境氣候", group: "生態保育", zh: "自然保護區", alt: "Protected Areas", icon: Leaf, dataset: "us_protected_areas", topics: ["美國", "保育", "保護區", "荒野", "PAD-US"],
    description: "美國自然保護區 122,099 面（GAP 1–2；面互相重疊）", processing: "PAD-US 4.1 取 GAP 1–2；PMTiles protected_areas z3–11", note: "公有領域" },
  usCriticalHabitat: { theme: "環境氣候", group: "生態保育", zh: "瀕危物種關鍵棲地", alt: "Critical Habitat", icon: Turtle, dataset: "us_critical_habitat", topics: ["美國", "保育", "瀕危物種", "棲地", "FWS"],
    description: "美國瀕危物種關鍵棲地 873 筆（面互相重疊）", processing: "FWS 關鍵棲地面圖層；PMTiles critical_habitat z3–11", note: "聯邦作品" },
  usSpeciesObservations: { theme: "環境氣候", group: "生態保育", zh: "物種觀測筆數（各郡）", alt: "Species Records by County", icon: PawPrint, dataset: "us_species_observations", topics: ["美國", "物種觀測", "賞鳥", "GBIF", "郡"],
    description: "美國各郡物種觀測紀錄筆數（反映觀測多寡，不是物種豐富度）", processing: "GBIF 依郡分面統計；PMTiles species_observations z3–9", note: "CC0／CC BY 4.0" },
  usOpportunityZones: { theme: "人口社經", group: "政策分區", zh: "機會區", alt: "Opportunity Zones", icon: MapPinned, dataset: "us_policy_zones", topics: ["美國", "政策", "機會區", "投資", "HUD"],
    description: "美國聯邦機會區 7,820 個普查區（投資稅賦優惠）", processing: "HUD 機會區面圖層；PMTiles opportunity_zones z3–11", note: "公有領域" },
  usQualifiedTracts: { theme: "人口社經", group: "政策分區", zh: "低收入住宅加碼普查區", alt: "Qualified Census Tracts", icon: Hexagon, dataset: "us_policy_zones", topics: ["美國", "政策", "住宅", "QCT", "HUD"],
    description: "美國低收入住宅稅額抵減加碼普查區 14,315 個（2026）", processing: "HUD QCT 2026；PMTiles qualified_census_tracts z3–11", note: "公有領域" },
  usHistoricPlaces: { theme: "觀光", group: "史蹟", zh: "國家史蹟名冊", alt: "Historic Places", icon: Landmark, dataset: "us_historic_places", topics: ["美國", "史蹟", "文化資產", "NPS", "NRHP"],
    description: "美國國家史蹟名冊 73,182 點（多為示意位置）", processing: "NPS NRHP 點位併掉同案同地重複；PMTiles historic_places z3–12", note: "公有領域" },
  usScenicByways: { theme: "觀光", group: "風景道", zh: "國家風景道", alt: "Scenic Byways", icon: Signpost, dataset: "us_scenic_byways", topics: ["美國", "觀光", "風景道", "自駕", "FHWA"],
    description: "美國聯邦指定風景道 227 條", processing: "FHWA 風景道線；PMTiles scenic_byways z3–11", note: "公有領域" },
  usCultureVenues: { theme: "觀光", group: "文化", zh: "文化場館", alt: "Cultural Venues", icon: Landmark, dataset: "us_culture_venues", topics: ["美國", "觀光", "文化", "博物館", "劇院", "Overture"],
    description: "美國博物館、藝廊、劇院等文化場館 89,635 處（依店名細分，非完整名冊）", processing: "Overture places 文化類依名稱細分；PMTiles culture_venues z3–12", note: "Overture 逐筆授權" },
  usAttractions: { theme: "觀光", group: "景點", zh: "遊憩景點", alt: "Attractions", icon: FerrisWheel, dataset: "us_attractions", topics: ["美國", "觀光", "露營", "動物園", "主題樂園", "Overture"],
    description: "美國露營地、水上樂園、動物園、遊樂場等 18,464 處（非完整名冊）", processing: "USGS 營地＋Overture 遊樂類依名稱細分；PMTiles attractions z3–12", note: "Overture 逐筆授權" },
  usLodging: { theme: "觀光", group: "住宿", zh: "住宿點位", alt: "Lodging", icon: BedDouble, dataset: "us_lodging", topics: ["美國", "觀光", "住宿", "飯店", "民宿", "Overture"],
    description: "美國住宿點位 167,861 處（Overture 彙整，非官方名冊）", processing: "Overture places 住宿類；PMTiles lodging z3–12", note: "Overture 逐筆授權" },
  usEnergyStarHotels: { theme: "觀光", group: "住宿", zh: "能源認證旅館", alt: "ENERGY STAR Hotels", icon: Leaf, dataset: "us_energy_star_hotels", topics: ["美國", "觀光", "旅館", "節能", "ENERGYSTAR"],
    description: "美國 ENERGY STAR 認證旅館 615 家（含歷年認證）", processing: "EPA ENERGY STAR 清單，地址經 Census Geocoder 定位", note: "公有領域" },
  usRestaurants: { theme: "觀光", group: "餐飲", zh: "餐廳", alt: "Restaurants", icon: UtensilsCrossed, dataset: "us_restaurants", topics: ["美國", "餐飲", "餐廳", "速食", "Overture"],
    description: "美國餐廳與速食 619,302 家（Overture，可信度 0.95 以上）", processing: "Overture places 餐飲類分餐廳與速食兩層；PMTiles z3–12", note: "Overture 逐筆授權" },
  usCafesBars: { theme: "觀光", group: "餐飲", zh: "咖啡、酒吧與烘焙", alt: "Cafes, Bars & Bakeries", icon: Coffee, dataset: "us_cafes_bars", topics: ["美國", "餐飲", "咖啡", "酒吧", "烘焙", "Overture"],
    description: "美國咖啡、酒吧、烘焙 246,936 家（Overture，可信度 0.95 以上）", processing: "Overture places 分兩個圖磚層；PMTiles z3–12", note: "Overture 逐筆授權" },
  usPublicServices: { theme: "基礎建設", group: "公共生活", zh: "公共服務據點", alt: "Public Service Sites", icon: Mailbox, dataset: "us_public_services", topics: ["美國", "公共服務", "郵局", "圖書館", "法院", "政府"],
    description: "美國郵局、市鎮政府、圖書館、法院、聯邦建物 79,182 處", processing: "USGS 建物、IMLS 圖書館、GSA 不動產合併；PMTiles public_services z3–12", note: "公有領域" },
  usFinancialPoints: { theme: "基礎建設", group: "金融", zh: "銀行、信用合作社與 ATM", alt: "Banks, Credit Unions & ATMs", icon: CreditCard, dataset: "us_financial_points", topics: ["美國", "金融", "銀行", "ATM", "FDIC", "Overture"],
    description: "美國銀行分行、信用合作社、ATM 240,806 處", processing: "銀行取 FDIC，其餘取 Overture；加密貨幣 ATM 另列；PMTiles z3–12", note: "逐筆授權" },
  usAntennaStructures: { theme: "基礎建設", group: "通訊", zh: "天線結構", alt: "Antenna Structures", icon: RadioTower, dataset: "us_antenna_structures", topics: ["美國", "通訊", "天線", "基地台", "FCC"],
    description: "美國 FCC 登記天線結構 141,254 座", processing: "FCC ASR 取已建成未拆除；PMTiles antenna_structures z3–12", note: "公有領域" },
  usPlacesOfWorship: { theme: "宗教", group: "禮拜場所", zh: "禮拜場所", alt: "Places of Worship", icon: Church, dataset: "us_places_of_worship", topics: ["美國", "宗教", "教會", "寺廟", "清真寺", "Overture"],
    description: "美國禮拜場所 386,245 處（Overture，可信度 0.8 以上）", processing: "Overture places 宗教場所類；PMTiles places_of_worship z3–12", note: "Overture 逐筆授權" },
  usFuneralServices: { theme: "殯葬", group: "殯葬服務", zh: "殯儀與火化業者", alt: "Funeral & Cremation Services", icon: Flower, dataset: "us_funeral_services", topics: ["美國", "殯葬", "殯儀", "火化", "Overture"],
    description: "美國殯儀與火化業者 28,928 家", processing: "Overture places 殯葬類排除墓園、碑石、寵物；PMTiles z3–12", note: "Overture 逐筆授權" },
  usMicroplastics: { theme: "海洋", group: "海洋污染", zh: "微塑膠調查樣本", alt: "Microplastics Samples", icon: FlaskConical, dataset: "us_marine_environment", topics: ["美國", "海洋", "微塑膠", "污染", "NOAA"],
    description: "美國海域微塑膠調查樣本 12,046 筆（1972 起）", processing: "NCEI 微塑膠資料取美國周邊樣本；PMTiles microplastics z3–11", note: "CC0 1.0" },
  usPollutionIncidents: { theme: "海洋", group: "海洋污染", zh: "海洋污染事件", alt: "Pollution Incidents", icon: TriangleAlert, dataset: "us_marine_environment", topics: ["美國", "海洋", "漏油", "污染", "事故", "NOAA"],
    description: "NOAA 介入的污染事件 4,655 件（1957 起）", processing: "IncidentNews 事件檔取 370 公里內；PMTiles pollution_incidents z3–11", note: "公有領域" },
  usCoastalSurveySites: { theme: "海洋", group: "調查站位", zh: "沿海生態調查點位", alt: "Coastal Survey Sites", icon: Crosshair, dataset: "us_coastal_survey_sites", topics: ["美國", "海洋", "生態調查", "EPA", "NCCA"],
    description: "美國沿海與五大湖生態調查站位 1,147 處（NCCA 2020）", processing: "EPA NCCA 2020 站冊；PMTiles coastal_survey_sites z3–12", note: "公有領域" },
  usMarineProtected: { theme: "海洋", group: "海域管理", zh: "海洋保護區", alt: "Marine Protected Areas", icon: Anchor, dataset: "us_marine_protected", topics: ["美國", "海洋", "保護區", "禁漁", "NOAA"],
    description: "美國海洋保護區 886 處（面互相重疊）", processing: "NOAA MPA Inventory；PMTiles marine_protected_areas z3–11", note: "公有領域" },
  usCoastalZone: { theme: "海洋", group: "海域管理", zh: "海岸管理區", alt: "Coastal Zone", icon: Waves, dataset: "us_marine_protected", topics: ["美國", "海洋", "海岸", "管理", "NOAA"],
    description: "美國 29 州海岸管理區（示意界線）", processing: "NOAA CZMA 界線；PMTiles coastal_zone z3–10", note: "公有領域" },
  usArtificialReefs: { theme: "海洋", group: "海域管理", zh: "人工魚礁", alt: "Artificial Reefs", icon: Fish, dataset: "us_marine_protected", topics: ["美國", "海洋", "魚礁", "漁業", "NOAA"],
    description: "美國人工魚礁 30,391 點", processing: "NOAA 彙整各州人工魚礁；PMTiles artificial_reefs z3–12", note: "公有領域" },
  usTriManufacturing: { theme: "工商登記", group: "製造業", zh: "製造業列管設施", alt: "TRI Manufacturing Facilities", icon: Factory, dataset: "us_tri_manufacturing", topics: ["美國", "產業", "製造業", "工廠", "排放", "EPA", "TRI"],
    description: "美國毒性物質排放申報製造業設施 19,129 處（2024）", processing: "EPA TRI 2024 取製造業；PMTiles tri_manufacturing z3–12", note: "公有領域" },
  usSlaughterhouses: { theme: "農業", group: "畜牧", zh: "聯邦檢驗屠宰場", alt: "Slaughter Plants", icon: Warehouse, dataset: "us_slaughter_establishments", topics: ["美國", "農業", "畜牧", "屠宰", "FSIS", "USDA"],
    description: "美國聯邦檢驗屠宰場 1,109 處（2026-08 名冊）", processing: "FSIS 名冊取屠宰作業，地址經 Census Geocoder 定位", note: "公有領域" },
  usAnimalServices: { theme: "動物福利", group: "動物服務", zh: "獸醫與動物收容救援", alt: "Veterinary & Animal Rescue", icon: PawPrint, dataset: "us_animal_services", topics: ["美國", "動物", "獸醫", "收容", "救援", "Overture"],
    description: "美國獸醫與收容救援據點 57,109 處（Overture，非官方名冊）", processing: "Overture places 獸醫與收容類；PMTiles animal_services z3–12", note: "Overture 逐筆授權" },
};
const US_DATA_MANIFEST_ENTRIES = Object.fromEntries(US_DATA_SPECS.map((spec) => {
  const m = US_DATA_ENTRY_META[spec.key];
  const hasPoint = spec.parts.some((x) => x.geom === "point");
  const layers = [...new Set(spec.parts.map((x) => x.sourceLayer))].join("／");
  const kinds = ["multiSelect", ...(spec.heat ? ["palette"] : []), "slider", ...(hasPoint ? ["slider"] : [])] as ("multiSelect" | "palette" | "slider")[];
  return [spec.key, {
    key: spec.key,
    country: "US", section: { theme: m.theme, group: m.group },
    ...layerName({ zh: m.zh, alt: m.alt }),
    expandable: true,
    color: spec.color,
    icon: m.icon,
    upstream: { status: "verified", datasets: [{ datasetId: m.dataset, confidence: "HIGH" }], processing: m.processing, note: m.note },
    dataClass: "D",
    source: { kind: "custom", note: `usePhDataLayer（美國規格）自建 mapbox-pmtiles source；source-layer=${layers}`, staticAssets: [`./world/${spec.file}`] },
    legend: spec.key,
    popup: spec.key,
    params: { count: kinds.length, kinds },
    description: m.description,
    topics: m.topics,
  }];
})) as Record<UsDataKey, LayerManifestEntry>;

const STATIC_LAYER_MANIFEST = {
  ...US_DATA_MANIFEST_ENTRIES,
  // ══════════════════════════════════════════════════════════════
  // 🇺🇸 美國 United States（2026-11-25 第 0–1 波：C001 行政邊界、C023 人口；其餘 9 層由 US_DATA_MANIFEST_ENTRIES 派生）
  // ══════════════════════════════════════════════════════════════
  usCountySocioeconomic: {
    key: "usCountySocioeconomic",
    country: "US", section: { theme: "人口社經", group: "社經" },
    ...layerName({ zh: "郡社經指標", alt: "County Socioeconomics" }),
    expandable: true,
    color: "#f59e0b",
    icon: Users,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "us_county_socioeconomic", confidence: "HIGH" }],
      processing: "人口普查局抽樣估計、農業部城鄉分類、疾病管制中心脆弱度依郡碼合併",
      note: "公有領域；缺值不補 0",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useUsCountyMetricLayer 自建 mapbox-pmtiles source；source-layer=county_socioeconomic",
      staticAssets: ["./world/us_county_socioeconomic.pmtiles"],
    },
    legend: "usCountySocioeconomic",
    popup: "usCountySocioeconomic",
    params: { count: 2, kinds: ["select", "slider"] },
    description: "美國 3,144 郡城鄉分類、家戶所得、貧窮率、社會脆弱度（單選切換）",
    topics: ["美國", "社經", "所得", "貧窮", "城鄉"],
  },
  usCountyHousing: {
    key: "usCountyHousing",
    country: "US", section: { theme: "人口社經", group: "住宅" },
    ...layerName({ zh: "郡住宅指標", alt: "County Housing" }),
    expandable: true,
    color: "#38bdf8",
    icon: House,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "us_county_housing", confidence: "HIGH" }],
      processing: "人口普查局、住房部、聯邦住房金融署資料依郡碼合併",
      note: "公有領域；缺值不補 0",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useUsCountyMetricLayer 自建 mapbox-pmtiles source；source-layer=county_housing",
      staticAssets: ["./world/us_county_housing.pmtiles"],
    },
    legend: "usCountyHousing",
    popup: "usCountyHousing",
    params: { count: 2, kinds: ["select", "slider"] },
    description: "美國 3,144 郡租金、房價、房價指數年增率、自有住宅總值與建照戶數（單選切換）",
    topics: ["美國", "住宅", "租金", "房價", "建照"],
  },
  usCountyRisk: {
    key: "usCountyRisk",
    country: "US", section: { theme: "災害", group: "風險指數" },
    ...layerName({ zh: "郡災害風險與宣告", alt: "County Hazard Risk & Declarations" }),
    expandable: true,
    color: "#f97316",
    icon: ShieldAlert,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "us_county_risk", confidence: "HIGH" }],
      processing: "FEMA 全國風險指數郡檔與 OpenFEMA 災害宣告彙總到郡",
      note: "風險指數為模型值；11 郡宣告欄缺資料，不補 0",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useUsCountyMetricLayer 自建 mapbox-pmtiles source；source-layer=county_risk",
      staticAssets: ["./world/us_county_risk.pmtiles"],
    },
    legend: "usCountyRisk",
    popup: "usCountyRisk",
    params: { count: 2, kinds: ["select", "slider"] },
    description: "美國 3,144 郡災害風險等級（FEMA 模型值）、歷年災害宣告次數與推估年均損失（單選切換）",
    topics: ["美國", "災害", "風險", "FEMA", "災害宣告"],
  },
  usCountyBusiness: {
    key: "usCountyBusiness",
    country: "US", section: { theme: "工商登記", group: "事業單位" },
    ...layerName({ zh: "各郡事業單位與製造業", alt: "County Businesses & Manufacturing" }),
    expandable: true,
    color: "#38bdf8",
    icon: Briefcase,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "us_county_business", confidence: "HIGH" }],
      processing: "Census CBP 2023 郡檔彙總；PMTiles county_business z3–9",
      note: "公有領域",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useUsCountyMetricLayer 自建 mapbox-pmtiles source；source-layer=county_business",
      staticAssets: ["./world/us_county_business.pmtiles"],
    },
    legend: "usCountyBusiness",
    popup: "usCountyBusiness",
    params: { count: 2, kinds: ["select", "slider"] },
    description: "美國 3,144 郡事業單位、受僱人數、薪資與製造業（2023，單選切換）",
    topics: ["美國", "產業", "公司", "製造業", "就業", "CBP"],
  },
  usCountyLivestock: {
    key: "usCountyLivestock",
    country: "US", section: { theme: "農業", group: "畜牧" },
    ...layerName({ zh: "各郡畜牧", alt: "County Livestock" }),
    expandable: true,
    color: "#f59e0b",
    icon: Sprout,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "us_county_livestock", confidence: "HIGH" }],
      processing: "NASS 農業普查郡合計；PMTiles county_livestock z3–9",
      note: "公有領域",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useUsCountyMetricLayer 自建 mapbox-pmtiles source；source-layer=county_livestock",
      staticAssets: ["./world/us_county_livestock.pmtiles"],
    },
    legend: "usCountyLivestock",
    popup: "usCountyLivestock",
    params: { count: 2, kinds: ["select", "slider"] },
    description: "美國 3,144 郡牛、豬、雞、羊數量（2022 農業普查，單選切換）",
    topics: ["美國", "農業", "畜牧", "牛", "豬", "雞", "NASS"],
  },
  usNibrsCounty: {
    key: "usNibrsCounty",
    country: "US", section: { theme: "執法治安", group: "犯罪通報" },
    ...layerName({ zh: "各郡犯罪通報", alt: "County Crime Reporting" }),
    expandable: true,
    color: "#38bdf8",
    icon: FileText,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "us_nibrs_county", confidence: "HIGH" }],
      processing: "聯邦調查局事件報告依警察機關所在郡加總",
      note: "公有領域；沒通報的郡不補 0",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useUsCountyMetricLayer 自建 mapbox-pmtiles source；source-layer=counties",
      staticAssets: ["./world/us_nibrs_county.pmtiles"],
    },
    legend: "usNibrsCounty",
    popup: "usNibrsCounty",
    params: { count: 2, kinds: ["select", "slider"] },
    description: "美國各郡 2024 犯罪通報涵蓋狀態、件數與比率（不可當治安排名）",
    topics: ["美國", "治安", "犯罪通報"],
  },
  usPresident2024: {
    key: "usPresident2024",
    country: "US", section: { theme: "人口社經", group: "選區" },
    ...layerName({ zh: "2024 總統選舉（郡）", alt: "2024 Presidential Election" }),
    expandable: true,
    color: "#d6604d",
    icon: Vote,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "us_president_2024_county", confidence: "HIGH" }],
      processing: "投票所資料加總到郡，逐州和官方總數核對",
      note: "授權未明示；228 郡留空",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useUsCountyMetricLayer 自建 mapbox-pmtiles source；source-layer=president_2024",
      staticAssets: ["./world/us_president_2024_county.pmtiles"],
    },
    legend: "usPresident2024",
    popup: "usPresident2024",
    params: { count: 1, kinds: ["slider"] },
    description: "美國 2024 總統選舉各郡兩黨得票率差距",
    topics: ["美國", "選舉"],
  },
  usLegislativeDistricts: {
    key: "usLegislativeDistricts",
    country: "US", section: { theme: "人口社經", group: "選區" },
    ...layerName({ zh: "國會與州議會選區", alt: "Legislative Districts" }),
    expandable: true,
    color: "#f472b6",
    icon: Landmark,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "us_legislative_districts", confidence: "HIGH" }],
      processing: "普查局 2026 年版選區界線裁水域並簡化",
      note: "公有領域",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useUsLegislativeLayers 自建 mapbox-pmtiles source；source-layer=congress／state_upper／state_lower",
      staticAssets: ["./world/us_legislative_districts.pmtiles"],
    },
    legend: "usLegislativeDistricts",
    popup: "usLegislativeDistricts",
    params: { count: 2, kinds: ["select", "slider"] },
    description: "美國聯邦眾議院（第 120 屆界線）436、州參議院 1,942、州眾議院 4,833 選區（單選切換）",
    topics: ["美國", "選區", "國會", "州議會"],
  },
  usAdminBoundaries: {
    key: "usAdminBoundaries",
    country: "US", section: { theme: "底圖", group: "行政邊界" },
    ...layerName({ zh: "行政區界", alt: "Administrative Boundaries" }),
    expandable: true,
    color: "#9ca3af",
    icon: Map,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "us_admin_boundaries", confidence: "HIGH" }],
      processing: "Census Cartographic Boundary 2025（1:500,000）州 51（50 州＋DC）、郡 3,144，排除屬地；PMTiles nation z1–8／state z2–10／county z4–12／state_labels z2–8",
      note: "公有領域；屬地（PR、GU、VI、AS、MP、UM）另列；康乃狄克州郡級單位為 9 個規劃區",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useUsAdminLayers 自建 mapbox-pmtiles source；source-layer=state／county（select 擇一）",
      staticAssets: ["./world/us_admin_boundaries.pmtiles"],
    },
    legend: "usAdminBoundaries",
    popup: "usAdminBoundaries",
    params: { count: 2, kinds: ["slider", "select"] },
    description: "美國行政區界（51 州、3,144 郡；Census CB 2025）",
    topics: ["美國", "行政區", "邊界", "州", "郡", "Census"],
  },
  usPopulation: {
    key: "usPopulation",
    country: "US", section: { theme: "人口社經", group: "人口分布" },
    ...layerName({ zh: "人口密度", alt: "Population Density", qualifier: "ACS 2020–2024" }),
    expandable: true,
    color: "#f59e0b",
    icon: Users,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "us_population", confidence: "HIGH" }],
      processing: "ACS 2024 5 年 table-based summary file B01003 依 GEOID 接 CB 2025 州／郡、CB 2024 普查區；密度＝人口 ÷ ALAND；州加總 334,922,499 與全國值一致；PMTiles state z2–9／county z3–11／tract z7–12",
      note: "公有領域；抽樣估計（含 90% 誤差界）；14 個普查區無 ACS 列、25 個全水域，畫灰「未涵蓋」",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useUsPopulationLayers 自建 mapbox-pmtiles source；source-layer=state／county／tract（select 擇一）",
      staticAssets: ["./world/us_population.pmtiles"],
    },
    legend: "usPopulation",
    popup: "usPopulation",
    params: { count: 2, kinds: ["select", "slider"] },
    description: "美國人口與人口密度（ACS 2020–2024 5 年估計；州、郡、普查區三層級）",
    topics: ["美國", "人口", "人口密度", "ACS", "Census"],
  },
  ...UST_DATA_MANIFEST_ENTRIES,
  ...UST_METRIC_MANIFEST_ENTRIES,
  ...UST_AREA_MANIFEST_ENTRIES,
  ...COMPARISON_MANIFEST_ENTRIES,
  ...AGRI_STATISTICS_MANIFEST_ENTRIES,
  ...SOCIAL_STATISTICS_MANIFEST_ENTRIES,
  ...LABOR_STATISTICS_MANIFEST_ENTRIES,
  ...ENVIRONMENT_STATISTICS_MANIFEST_ENTRIES,
  ...DEMOGRAPHICS_STATISTICS_MANIFEST_ENTRIES,
  ...ADDICTION_STATISTICS_MANIFEST_ENTRIES,
  ...LANDSLIDE_STATISTICS_MANIFEST_ENTRIES,
  ...ATLAS_STATISTICS_MANIFEST_ENTRIES,
  ...EDUCATION_PRESENTATION_MANIFEST_ENTRIES,
  statsMaritimeSubsidyCounty: {
    key: "statsMaritimeSubsidyCounty", country: "TW", section: twStatisticsSection("statsMaritimeSubsidyCounty"),
    ...layerName({ zh: "航港局獎補助金額（受補助對象所在地）" }), expandable: true, color: "#2563eb", icon: Anchor,
    upstream: { status: "verified", datasets: [{ datasetId: "maritime_bureau_subsidy_county", confidence: "HIGH" }] },
    dataClass: "D", source: { kind: "custom", note: "Versioned public statistics RPC plus verified county geometry; regionalStatisticsMap runtime" },
    legend: "statsMaritimeSubsidyCounty", popup: "regionalStatistic", params: statisticsManifestParams("statsMaritimeSubsidyCounty"),
    description: "依受補助對象所在地彙總的航港局獎補助金額；不是工程地、港口投資地或最終受益地。PARTIAL coverage、未分配金額與缺值會明確揭露。", topics: ["統計", "交通", "航港", "行政區"],
  },
  statsCivilAeronauticsSubsidyCounty: {
    key: "statsCivilAeronauticsSubsidyCounty", country: "TW", section: twStatisticsSection("statsCivilAeronauticsSubsidyCounty"),
    ...layerName({ zh: "民航局獎補助費（受補助對象所在地）" }), expandable: true, color: "#d97706", icon: Anchor,
    upstream: { status: "verified", datasets: [{ datasetId: "civil_aeronautics_subsidy_county", confidence: "HIGH" }] },
    dataClass: "D", source: { kind: "custom", note: "Immutable 112Q4 statistics releases plus verified county geometry; regionalStatisticsMap runtime" },
    legend: "statsCivilAeronauticsSubsidyCounty", popup: "regionalStatistic", params: statisticsManifestParams("statsCivilAeronauticsSubsidyCounty"),
    description: "112Q4 年度累計歷史快照，依受補助對象所在地縣市呈現；不是機場、工程或實際受益地。不得跨預算類型或期別合計。", topics: ["統計", "交通", "民航", "行政區", "歷史版本"],
  },
  statsTaipeiTrafficViolationCitations: {
    key: "statsTaipeiTrafficViolationCitations", country: "TW", section: twStatisticsSection("statsTaipeiTrafficViolationCitations"),
    ...layerName({ zh: "臺北市交通違規舉發筆數（法條）" }), expandable: true, color: "#7c3aed", icon: Recycle,
    upstream: { status: "verified", datasets: [{ datasetId: "taipei_traffic_violation_citations_135096", confidence: "HIGH" }] },
    dataClass: "D", source: { kind: "custom", note: "Immutable Taipei-only law-article statistics releases plus verified county geometry; regionalStatisticsMap runtime" },
    legend: "statsTaipeiTrafficViolationCitations", popup: "regionalStatistic", params: statisticsManifestParams("statsTaipeiTrafficViolationCitations"),
    description: "臺北市法條分類交通違規舉發筆數；其餘縣市為缺資料，法條間不得相加推論唯一事件或人數。", topics: ["統計", "交通", "違規", "臺北市", "行政區"],
  },
  statsTaichungRoadNoiseMonitoringStations: {
    key: "statsTaichungRoadNoiseMonitoringStations", country: "TW", section: twStatisticsSection("statsTaichungRoadNoiseMonitoringStations"),
    ...layerName({ zh: "臺中市道路交通噪音監測站數" }), expandable: true, color: "#0891b2", icon: Recycle,
    upstream: { status: "verified", datasets: [{ datasetId: "taichung_road_noise_monitoring_stations_89477", confidence: "HIGH" }] },
    dataClass: "D", source: { kind: "custom", note: "Immutable Taichung-only control-zone releases plus verified county geometry; regionalStatisticsMap runtime" },
    legend: "statsTaichungRoadNoiseMonitoringStations", popup: "regionalStatistic", params: statisticsManifestParams("statsTaichungRoadNoiseMonitoringStations"),
    description: "臺中市道路交通噪音監測站數，依管制區類別呈現；不是不合格站數、噪音均值或暴露人口。", topics: ["統計", "交通", "噪音", "臺中市", "行政區"],
  },
  statsBusOperatingRouteLengthKm: { key: "statsBusOperatingRouteLengthKm", country: "TW", section: twStatisticsSection("statsBusOperatingRouteLengthKm"), ...layerName({ zh: "期末營業里程" }), expandable: true, color: "#2563eb", icon: Recycle, upstream: { status: "verified", datasets: [{ datasetId: "segis_bus_operation_county_315fh_1d3", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable 114Y county statistics releases plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsBusOperatingRouteLengthKm", popup: "regionalStatistic", params: statisticsManifestParams("statsBusOperatingRouteLengthKm"), description: "114 年縣市市區客運期末營業里程；不是即時路況、乘客量或唯一線路數。", topics: ["統計", "交通", "公車", "行政區"] },
  statsBusApprovedRouteCount: { key: "statsBusApprovedRouteCount", country: "TW", section: twStatisticsSection("statsBusApprovedRouteCount"), ...layerName({ zh: "核定路線數" }), expandable: true, color: "#16a34a", icon: Recycle, upstream: { status: "verified", datasets: [{ datasetId: "segis_bus_operation_county_315fh_1d3", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable 114Y county statistics releases plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsBusApprovedRouteCount", popup: "regionalStatistic", params: statisticsManifestParams("statsBusApprovedRouteCount"), description: "114 年縣市市區客運核定路線數；不是即時路況、乘客量或唯一線路數。", topics: ["統計", "交通", "公車", "行政區"] },
  statsUrbanBusOperatorCount: { key: "statsUrbanBusOperatorCount", country: "TW", section: twStatisticsSection("statsUrbanBusOperatorCount"), ...layerName({ zh: "市區客運業家數" }), expandable: true, color: "#c026d3", icon: Recycle, upstream: { status: "verified", datasets: [{ datasetId: "segis_bus_operation_county_315fh_1d3", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable 114Y county statistics releases plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsUrbanBusOperatorCount", popup: "regionalStatistic", params: statisticsManifestParams("statsUrbanBusOperatorCount"), description: "114 年縣市市區客運業家數；不是即時路況、乘客量或唯一線路數。", topics: ["統計", "交通", "公車", "行政區"] },
  statsBusOperatingVehicleCount: { key: "statsBusOperatingVehicleCount", country: "TW", section: twStatisticsSection("statsBusOperatingVehicleCount"), ...layerName({ zh: "期末營業車輛" }), expandable: true, color: "#ea580c", icon: Recycle, upstream: { status: "verified", datasets: [{ datasetId: "segis_bus_operation_county_315fh_1d3", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable 114Y county statistics releases plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsBusOperatingVehicleCount", popup: "regionalStatistic", params: statisticsManifestParams("statsBusOperatingVehicleCount"), description: "114 年縣市市區客運期末營業車輛；不是即時路況、乘客量或唯一線路數。", topics: ["統計", "交通", "公車", "行政區"] },
  statsBusAccessibleVehicleCount: { key: "statsBusAccessibleVehicleCount", country: "TW", section: twStatisticsSection("statsBusAccessibleVehicleCount"), ...layerName({ zh: "期末無障礙車輛" }), expandable: true, color: "#0891b2", icon: Recycle, upstream: { status: "verified", datasets: [{ datasetId: "segis_bus_operation_county_315fh_1d3", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable 114Y county statistics releases plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsBusAccessibleVehicleCount", popup: "regionalStatistic", params: statisticsManifestParams("statsBusAccessibleVehicleCount"), description: "114 年縣市市區客運期末無障礙車輛；不是即時路況、乘客量或唯一線路數。", topics: ["統計", "交通", "公車", "行政區"] },
  statsBusElectricVehicleCount: { key: "statsBusElectricVehicleCount", country: "TW", section: twStatisticsSection("statsBusElectricVehicleCount"), ...layerName({ zh: "期末電動車輛" }), expandable: true, color: "#ca8a04", icon: Recycle, upstream: { status: "verified", datasets: [{ datasetId: "segis_bus_operation_county_315fh_1d3", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable 114Y county statistics releases plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsBusElectricVehicleCount", popup: "regionalStatistic", params: statisticsManifestParams("statsBusElectricVehicleCount"), description: "114 年縣市市區客運期末電動車輛；7 縣市來源為缺資料，非零。", topics: ["統計", "交通", "公車", "行政區"] },
  statsBusOperatingTripCount: { key: "statsBusOperatingTripCount", country: "TW", section: twStatisticsSection("statsBusOperatingTripCount"), ...layerName({ zh: "營業行車次數" }), expandable: true, color: "#7c3aed", icon: Recycle, upstream: { status: "verified", datasets: [{ datasetId: "segis_bus_operation_county_315fh_1d3", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable 114Y county statistics releases plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsBusOperatingTripCount", popup: "regionalStatistic", params: statisticsManifestParams("statsBusOperatingTripCount"), description: "114 年縣市市區客運營業行車次數；不是不重複乘客或唯一事件。", topics: ["統計", "交通", "公車", "行政區"] },
  statsBusOperatingVehicleKm: { key: "statsBusOperatingVehicleKm", country: "TW", section: twStatisticsSection("statsBusOperatingVehicleKm"), ...layerName({ zh: "營業行車里程" }), expandable: true, color: "#dc2626", icon: Recycle, upstream: { status: "verified", datasets: [{ datasetId: "segis_bus_operation_county_315fh_1d3", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable 114Y county statistics releases plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsBusOperatingVehicleKm", popup: "regionalStatistic", params: statisticsManifestParams("statsBusOperatingVehicleKm"), description: "114 年縣市市區客運營業行車里程；不是即時路況、乘客量或唯一線路數。", topics: ["統計", "交通", "公車", "行政區"] },
  statsTmrtStationOutboundCounty: { key: "statsTmrtStationOutboundCounty", country: "TW", section: twStatisticsSection("statsTmrtStationOutboundCounty"), ...layerName({ zh: "中捷車站所在地出站人次" }), expandable: true, color: "#0891b2", icon: Recycle, upstream: { status: "verified", datasets: [{ datasetId: "tmrt_station_outbound_county", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable 2025-12 facility-crosswalk statistics release plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsTmrtStationOutboundCounty", popup: "regionalStatistic", params: statisticsManifestParams("statsTmrtStationOutboundCounty"), description: "中捷車站所在地出站人次歷史快照；不是不重複旅客、居民旅運或全市旅次。", topics: ["統計", "交通", "捷運", "臺中市", "歷史版本"] },
  statsTaipeiUrbanRentalStations: { key: "statsTaipeiUrbanRentalStations", country: "TW", section: twStatisticsSection("statsTaipeiUrbanRentalStations"), ...layerName({ zh: "市區自行車租借站數" }), expandable: true, color: "#2563eb", icon: Bike, upstream: { status: "verified", datasets: [{ datasetId: "segis_taipei_bicycle_usage_township_110", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable SEGIS 110Y Taipei-township release plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsTaipeiUrbanRentalStations", popup: "regionalStatistic", params: statisticsManifestParams("statsTaipeiUrbanRentalStations"), description: "110 年臺北市 12 區市區自行車租借站數；不是即時站點、車輛可用量或全臺統計。", topics: ["統計", "交通", "自行車", "臺北市", "鄉鎮市區", "歷史版本"] },
  statsTaipeiUrbanRentalTrips: { key: "statsTaipeiUrbanRentalTrips", country: "TW", section: twStatisticsSection("statsTaipeiUrbanRentalTrips"), ...layerName({ zh: "市區自行車年租借次數" }), expandable: true, color: "#16a34a", icon: Bike, upstream: { status: "verified", datasets: [{ datasetId: "segis_taipei_bicycle_usage_township_110", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable SEGIS 110Y Taipei-township release plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsTaipeiUrbanRentalTrips", popup: "regionalStatistic", params: statisticsManifestParams("statsTaipeiUrbanRentalTrips"), description: "110 年臺北市 12 區市區自行車年租借人次；不是不重複騎士或即時旅次。", topics: ["統計", "交通", "自行車", "臺北市", "鄉鎮市區", "歷史版本"] },
  statsTaipeiRiversideRentalStations: { key: "statsTaipeiRiversideRentalStations", country: "TW", section: twStatisticsSection("statsTaipeiRiversideRentalStations"), ...layerName({ zh: "河濱公園租借站數" }), expandable: true, color: "#0891b2", icon: Bike, upstream: { status: "verified", datasets: [{ datasetId: "segis_taipei_bicycle_usage_township_110", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable SEGIS 110Y Taipei-township release plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsTaipeiRiversideRentalStations", popup: "regionalStatistic", params: statisticsManifestParams("statsTaipeiRiversideRentalStations"), description: "110 年臺北市 12 區河濱公園自行車租借站數；不是市區站數或即時服務狀態。", topics: ["統計", "交通", "自行車", "臺北市", "鄉鎮市區", "歷史版本"] },
  statsTaipeiRiversideBicycles: { key: "statsTaipeiRiversideBicycles", country: "TW", section: twStatisticsSection("statsTaipeiRiversideBicycles"), ...layerName({ zh: "河濱公園自行車數" }), expandable: true, color: "#ea580c", icon: Bike, upstream: { status: "verified", datasets: [{ datasetId: "segis_taipei_bicycle_usage_township_110", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable SEGIS 110Y Taipei-township release plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsTaipeiRiversideBicycles", popup: "regionalStatistic", params: statisticsManifestParams("statsTaipeiRiversideBicycles"), description: "110 年臺北市 12 區河濱公園自行車數；不是可租車輛即時庫存。", topics: ["統計", "交通", "自行車", "臺北市", "鄉鎮市區", "歷史版本"] },
  statsTaipeiRiversideRentalTrips: { key: "statsTaipeiRiversideRentalTrips", country: "TW", section: twStatisticsSection("statsTaipeiRiversideRentalTrips"), ...layerName({ zh: "河濱公園年租借次數" }), expandable: true, color: "#7c3aed", icon: Bike, upstream: { status: "verified", datasets: [{ datasetId: "segis_taipei_bicycle_usage_township_110", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable SEGIS 110Y Taipei-township release plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsTaipeiRiversideRentalTrips", popup: "regionalStatistic", params: statisticsManifestParams("statsTaipeiRiversideRentalTrips"), description: "110 年臺北市 12 區河濱公園年租借人次；不是不重複騎士或即時旅次。", topics: ["統計", "交通", "自行車", "臺北市", "鄉鎮市區", "歷史版本"] },
  statsA1AccidentCount: { key: "statsA1AccidentCount", country: "TW", section: twStatisticsSection("statsA1AccidentCount"), ...layerName({ zh: "A1 交通事故件數" }), expandable: true, color: "#dc2626", icon: AlertTriangle, upstream: { status: "verified", datasets: [{ datasetId: "npa_a1_accident_county_177136", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable NPA 114Y A1 county release plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsA1AccidentCount", popup: "regionalStatistic", params: statisticsManifestParams("statsA1AccidentCount"), description: "114 年 A1 當場或 24 小時內死亡事故件數；不是全部交通事故。連江缺資料與未分配事件會揭露。", topics: ["統計", "交通", "事故", "行政區"] },
  statsA1DeathCount: { key: "statsA1DeathCount", country: "TW", section: twStatisticsSection("statsA1DeathCount"), ...layerName({ zh: "A1 交通事故死亡人數" }), expandable: true, color: "#991b1b", icon: AlertTriangle, upstream: { status: "verified", datasets: [{ datasetId: "npa_a1_accident_county_177136", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable NPA 114Y A1 county release plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsA1DeathCount", popup: "regionalStatistic", params: statisticsManifestParams("statsA1DeathCount"), description: "114 年 A1 當場或 24 小時內死亡人數；不是全事故死亡或事故件數。連江缺資料與未分配人數會揭露。", topics: ["統計", "交通", "事故", "行政區"] },
  statsA1InjuryCount: { key: "statsA1InjuryCount", country: "TW", section: twStatisticsSection("statsA1InjuryCount"), ...layerName({ zh: "A1 交通事故受傷人數" }), expandable: true, color: "#f59e0b", icon: AlertTriangle, upstream: { status: "verified", datasets: [{ datasetId: "npa_a1_accident_county_177136", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable NPA 114Y A1 county release plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsA1InjuryCount", popup: "regionalStatistic", params: statisticsManifestParams("statsA1InjuryCount"), description: "114 年 A1 當場或 24 小時內死亡事故的受傷人數；不是全部交通事故傷者。連江缺資料與未分配人數會揭露。", topics: ["統計", "交通", "事故", "行政區"] },
  statsAirportTakeoffsLandings: { key: "statsAirportTakeoffsLandings", country: "TW", section: twStatisticsSection("statsAirportTakeoffsLandings"), ...layerName({ zh: "機場所在地起降架次" }), expandable: true, color: "#2563eb", icon: Plane, upstream: { status: "verified", datasets: [{ datasetId: "caa_airport_activity_county_33238", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable CAA 115-07 facility-crosswalk release plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsAirportTakeoffsLandings", popup: "regionalStatistic", params: statisticsManifestParams("statsAirportTakeoffsLandings"), description: "115 年 7 月各機場所在地起降架次；不是居民活動或航空公司所在地。PARTIAL coverage、望安未分配與恆春缺值會揭露。", topics: ["統計", "交通", "民航", "行政區"] },
  statsAirportPassengerMovements: { key: "statsAirportPassengerMovements", country: "TW", section: twStatisticsSection("statsAirportPassengerMovements"), ...layerName({ zh: "機場所在地旅客人次" }), expandable: true, color: "#16a34a", icon: Plane, upstream: { status: "verified", datasets: [{ datasetId: "caa_airport_activity_county_33238", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable CAA 115-07 facility-crosswalk release plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsAirportPassengerMovements", popup: "regionalStatistic", params: statisticsManifestParams("statsAirportPassengerMovements"), description: "115 年 7 月各機場所在地旅客人次，含入境、出境與過境；不是居民或不重複旅客。PARTIAL coverage、望安未分配與恆春缺值會揭露。", topics: ["統計", "交通", "民航", "行政區"] },
  statsAirportCargoTonnes: { key: "statsAirportCargoTonnes", country: "TW", section: twStatisticsSection("statsAirportCargoTonnes"), ...layerName({ zh: "機場所在地貨運量" }), expandable: true, color: "#7c3aed", icon: Plane, upstream: { status: "verified", datasets: [{ datasetId: "caa_airport_activity_county_33238", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable CAA 115-07 facility-crosswalk release plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsAirportCargoTonnes", popup: "regionalStatistic", params: statisticsManifestParams("statsAirportCargoTonnes"), description: "115 年 7 月各機場所在地貨運量；不是居民貨運或航空公司所在地。PARTIAL coverage、望安未分配與恆春缺值會揭露。", topics: ["統計", "交通", "民航", "行政區"] },
  statsTaoyuanAirportArrivals: { key: "statsTaoyuanAirportArrivals", country: "TW", section: twStatisticsSection("statsTaoyuanAirportArrivals"), ...layerName({ zh: "桃園機場所在地入境旅客人次" }), expandable: true, color: "#0891b2", icon: Plane, upstream: { status: "verified", datasets: [{ datasetId: "taoyuan_airport_passengers_county_32997", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable Taoyuan Airport 2022 facility-crosswalk release plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsTaoyuanAirportArrivals", popup: "regionalStatistic", params: statisticsManifestParams("statsTaoyuanAirportArrivals"), description: "2022 年桃園機場所在地入境旅客人次；僅桃園市有值，其餘縣市為缺資料，不是 0 或居民統計。", topics: ["統計", "交通", "民航", "桃園市", "歷史版本"] },
  statsTaoyuanAirportDepartures: { key: "statsTaoyuanAirportDepartures", country: "TW", section: twStatisticsSection("statsTaoyuanAirportDepartures"), ...layerName({ zh: "桃園機場所在地出境旅客人次" }), expandable: true, color: "#2563eb", icon: Plane, upstream: { status: "verified", datasets: [{ datasetId: "taoyuan_airport_passengers_county_32997", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable Taoyuan Airport 2022 facility-crosswalk release plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsTaoyuanAirportDepartures", popup: "regionalStatistic", params: statisticsManifestParams("statsTaoyuanAirportDepartures"), description: "2022 年桃園機場所在地出境旅客人次；僅桃園市有值，其餘縣市為缺資料，不是 0 或居民統計。", topics: ["統計", "交通", "民航", "桃園市", "歷史版本"] },
  statsTaoyuanAirportTransit: { key: "statsTaoyuanAirportTransit", country: "TW", section: twStatisticsSection("statsTaoyuanAirportTransit"), ...layerName({ zh: "桃園機場所在地過境旅客人次" }), expandable: true, color: "#ea580c", icon: Plane, upstream: { status: "verified", datasets: [{ datasetId: "taoyuan_airport_passengers_county_32997", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable Taoyuan Airport 2022 facility-crosswalk release plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsTaoyuanAirportTransit", popup: "regionalStatistic", params: statisticsManifestParams("statsTaoyuanAirportTransit"), description: "2022 年桃園機場所在地過境旅客人次；僅桃園市有值，其餘縣市為缺資料，不是 0 或居民統計。", topics: ["統計", "交通", "民航", "桃園市", "歷史版本"] },
  statsTaoyuanAirportPassengerMovements: { key: "statsTaoyuanAirportPassengerMovements", country: "TW", section: twStatisticsSection("statsTaoyuanAirportPassengerMovements"), ...layerName({ zh: "桃園機場所在地旅客人次總計" }), expandable: true, color: "#7c3aed", icon: Plane, upstream: { status: "verified", datasets: [{ datasetId: "taoyuan_airport_passengers_county_32997", confidence: "HIGH" }] }, dataClass: "D", source: { kind: "custom", note: "Immutable Taoyuan Airport 2022 facility-crosswalk release plus verified geometry; regionalStatisticsMap runtime" }, legend: "statsTaoyuanAirportPassengerMovements", popup: "regionalStatistic", params: statisticsManifestParams("statsTaoyuanAirportPassengerMovements"), description: "2022 年桃園機場所在地旅客人次總計；這是總計欄位，不可再與入境、出境、過境指標相加。僅桃園市有值。", topics: ["統計", "交通", "民航", "桃園市", "歷史版本"] },
  statsOffstreetSmallCarParkingSpacesCount: {
    key: "statsOffstreetSmallCarParkingSpacesCount", country: "TW", section: twStatisticsSection("statsOffstreetSmallCarParkingSpacesCount"),
    ...layerName({ zh: "小型汽車路外停車位" }), expandable: true, color: "#0891b2", icon: Recycle,
    upstream: { status: "verified", datasets: [{ datasetId: "dgbas_county_transport_supply_10935", confidence: "HIGH" }] },
    dataClass: "D", source: { kind: "custom", note: "Versioned county statistics RPC and verified geometry; regionalStatisticsMap runtime" },
    legend: "statsOffstreetSmallCarParkingSpacesCount", popup: "regionalStatistic", params: statisticsManifestParams("statsOffstreetSmallCarParkingSpacesCount"),
    description: "縣市原生行政區統計的小型汽車路外停車位；不是道路流量或居民比率。", topics: ["統計", "交通", "停車", "行政區"],
  },
  statsOnstreetSmallCarParkingSpacesCount: {
    key: "statsOnstreetSmallCarParkingSpacesCount", country: "TW", section: twStatisticsSection("statsOnstreetSmallCarParkingSpacesCount"),
    ...layerName({ zh: "小型汽車路邊停車位" }), expandable: true, color: "#16a34a", icon: Recycle,
    upstream: { status: "verified", datasets: [{ datasetId: "dgbas_county_transport_supply_10935", confidence: "HIGH" }] },
    dataClass: "D", source: { kind: "custom", note: "Versioned county statistics RPC and verified geometry; regionalStatisticsMap runtime" },
    legend: "statsOnstreetSmallCarParkingSpacesCount", popup: "regionalStatistic", params: statisticsManifestParams("statsOnstreetSmallCarParkingSpacesCount"),
    description: "縣市原生行政區統計的小型汽車路邊停車位；不是道路流量或居民比率。", topics: ["統計", "交通", "停車", "行政區"],
  },
  statsMotorcycleRegisteredCount: {
    key: "statsMotorcycleRegisteredCount", country: "TW", section: twStatisticsSection("statsMotorcycleRegisteredCount"),
    ...layerName({ zh: "機車登記數" }), expandable: true, color: "#c026d3", icon: Recycle,
    upstream: { status: "verified", datasets: [{ datasetId: "dgbas_county_transport_supply_10935", confidence: "HIGH" }] },
    dataClass: "D", source: { kind: "custom", note: "Versioned county statistics RPC and verified geometry; regionalStatisticsMap runtime" },
    legend: "statsMotorcycleRegisteredCount", popup: "regionalStatistic", params: statisticsManifestParams("statsMotorcycleRegisteredCount"),
    description: "縣市原生行政區統計的機車登記數；不是居民比率或道路流量。", topics: ["統計", "交通", "車籍", "行政區"],
  },
  statsAutomobileRegisteredCount: {
    key: "statsAutomobileRegisteredCount", country: "TW", section: twStatisticsSection("statsAutomobileRegisteredCount"),
    ...layerName({ zh: "汽車登記數" }), expandable: true, color: "#2563eb", icon: Recycle,
    upstream: { status: "verified", datasets: [{ datasetId: "dgbas_county_transport_supply_10935", confidence: "HIGH" }] },
    dataClass: "D", source: { kind: "custom", note: "Versioned county statistics RPC and verified geometry; regionalStatisticsMap runtime" },
    legend: "statsAutomobileRegisteredCount", popup: "regionalStatistic", params: statisticsManifestParams("statsAutomobileRegisteredCount"),
    description: "縣市原生行政區統計的汽車登記數；不是居民比率或道路流量。", topics: ["統計", "交通", "車籍", "行政區"],
  },
  statsAutomobileLicenseHoldersCount: {
    key: "statsAutomobileLicenseHoldersCount", country: "TW", section: twStatisticsSection("statsAutomobileLicenseHoldersCount"),
    ...layerName({ zh: "汽車駕照持有人數" }), expandable: true, color: "#ea580c", icon: Recycle,
    upstream: { status: "verified", datasets: [{ datasetId: "dgbas_county_transport_supply_10935", confidence: "HIGH" }] },
    dataClass: "D", source: { kind: "custom", note: "Versioned county statistics RPC and verified geometry; regionalStatisticsMap runtime" },
    legend: "statsAutomobileLicenseHoldersCount", popup: "regionalStatistic", params: statisticsManifestParams("statsAutomobileLicenseHoldersCount"),
    description: "縣市原生行政區統計的汽車駕照持有人數；不是居民比率或道路流量。", topics: ["統計", "交通", "駕照", "行政區"],
  },
  statsMotorcycleLicenseHoldersCount: {
    key: "statsMotorcycleLicenseHoldersCount", country: "TW", section: twStatisticsSection("statsMotorcycleLicenseHoldersCount"),
    ...layerName({ zh: "機車駕照持有人數" }), expandable: true, color: "#ca8a04", icon: Recycle,
    upstream: { status: "verified", datasets: [{ datasetId: "dgbas_county_transport_supply_10935", confidence: "HIGH" }] },
    dataClass: "D", source: { kind: "custom", note: "Versioned county statistics RPC and verified geometry; regionalStatisticsMap runtime" },
    legend: "statsMotorcycleLicenseHoldersCount", popup: "regionalStatistic", params: statisticsManifestParams("statsMotorcycleLicenseHoldersCount"),
    description: "縣市原生行政區統計的機車駕照持有人數；不是居民比率或道路流量。", topics: ["統計", "交通", "駕照", "行政區"],
  },

  statsWaterSupplyHistorical: {
    key: "statsWaterSupplyHistorical", country: "TW", section: twStatisticsSection("statsWaterSupplyHistorical"),
    ...layerName({ zh: "供水普及率（2015 年，7 縣市）" }), expandable: true, color: "#06b6d4", icon: Recycle,
    upstream: { status: "verified", datasets: [{ datasetId: "water_supply_county_historical", confidence: "MED" }] },
    dataClass: "D", source: { kind: "custom", note: "Versioned statistics RPC and verified geometry; regionalStatisticsMap runtime" },
    legend: "statsWaterSupplyHistorical", popup: "regionalStatistic", params: statisticsManifestParams("statsWaterSupplyHistorical"),
    description: "依行政區與原始資料期別呈現；未收錄區域保留缺資料，來源與處理可展開查閱", topics: ["統計", "行政區", "歷史版本"],
  },

  statsPigWaterCounty: {
    key: "statsPigWaterCounty", country: "TW", section: twStatisticsSection("statsPigWaterCounty"),
    ...layerName({ zh: "養豬用水量（歷史統計）" }), expandable: true, color: "#0891b2", icon: Recycle,
    upstream: { status: "verified", datasets: [{ datasetId: "livestock_pig_water_county", confidence: "MED" }] },
    dataClass: "D", source: { kind: "custom", note: "Versioned statistics RPC and verified geometry; regionalStatisticsMap runtime" },
    legend: "statsPigWaterCounty", popup: "regionalStatistic", params: statisticsManifestParams("statsPigWaterCounty"),
    description: "依行政區與原始資料期別呈現；未收錄區域保留缺資料，來源與處理可展開查閱", topics: ["統計", "行政區", "歷史版本"],
  },

  statsWasteRecyclingRate: {
    key: "statsWasteRecyclingRate", country: "TW", section: twStatisticsSection("statsWasteRecyclingRate"),
    ...layerName({ zh: "一般廢棄物回收率" }), expandable: true, color: "#059669", icon: Recycle,
    upstream: { status: "verified", datasets: [{ datasetId: "waste_recycling_rate_county", confidence: "MED" }] },
    dataClass: "D", source: { kind: "custom", note: "Versioned statistics RPC and verified geometry; regionalStatisticsMap runtime" },
    legend: "statsWasteRecyclingRate", popup: "regionalStatistic", params: statisticsManifestParams("statsWasteRecyclingRate"),
    description: "依行政區與原始資料期別呈現；未收錄區域保留缺資料，來源與處理可展開查閱", topics: ["統計", "行政區", "歷史版本"],
  },
  statsResidentialElectricity: {
    key: "statsResidentialElectricity", country: "TW", section: twStatisticsSection("statsResidentialElectricity"),
    ...layerName({ zh: "住宅每月售電量" }), expandable: true, color: "#f59e0b", icon: Recycle,
    upstream: { status: "verified", datasets: [{ datasetId: "residential_electricity_sales_county_monthly", confidence: "MED" }] },
    dataClass: "D", source: { kind: "custom", note: "Versioned statistics RPC and verified geometry; regionalStatisticsMap runtime" },
    legend: "statsResidentialElectricity", popup: "regionalStatistic", params: statisticsManifestParams("statsResidentialElectricity"),
    description: "依行政區與原始資料期別呈現；未收錄區域保留缺資料，來源與處理可展開查閱", topics: ["統計", "行政區", "歷史版本"],
  },
  statsRiceHarvest: {
    key: "statsRiceHarvest", country: "TW", section: twStatisticsSection("statsRiceHarvest"),
    ...layerName({ zh: "全年稻作收穫面積（複種計次）" }), expandable: true, color: "#84cc16", icon: Recycle,
    upstream: { status: "verified", datasets: [{ datasetId: "rice_harvested_area_township", confidence: "MED" }] },
    dataClass: "D", source: { kind: "custom", note: "Versioned statistics RPC and verified geometry; regionalStatisticsMap runtime" },
    legend: "statsRiceHarvest", popup: "regionalStatistic", params: statisticsManifestParams("statsRiceHarvest"),
    description: "依行政區與原始資料期別呈現；未收錄區域保留缺資料，來源與處理可展開查閱", topics: ["統計", "行政區", "歷史版本"],
  },
  statsBirthsTownship: {
    key: "statsBirthsTownship", country: "TW", section: twStatisticsSection("statsBirthsTownship"),
    ...layerName({ zh: "每月出生數（歷史快照）" }), expandable: true, color: "#a78bfa", icon: Recycle,
    upstream: { status: "verified", datasets: [{ datasetId: "village_births_township_monthly", confidence: "MED" }] },
    dataClass: "D", source: { kind: "custom", note: "Versioned statistics RPC and verified geometry; regionalStatisticsMap runtime" },
    legend: "statsBirthsTownship", popup: "regionalStatistic", params: statisticsManifestParams("statsBirthsTownship"),
    description: "依行政區與原始資料期別呈現；未收錄區域保留缺資料，來源與處理可展開查閱", topics: ["統計", "行政區", "歷史版本"],
  },

  statsWasteCounty: {
    key: "statsWasteCounty", country: "TW", section: twStatisticsSection("statsWasteCounty"),
    ...layerName({ zh: "垃圾清運車輛數" }), expandable: true, color: "#10b981", icon: Truck,
    upstream: { status: "verified", datasets: [{ datasetId: "waste_vehicles_county", confidence: "MED" }] },
    dataClass: "D", source: { kind: "custom", note: "Versioned public statistics RPC and verified geometry manifest; regionalStatisticsMap runtime" },
    legend: "statsWasteCounty", popup: "regionalStatistic", params: statisticsManifestParams("statsWasteCounty"),
    description: "依縣市與資料期別呈現原始統計值；與既有GIS圖層獨立開關", topics: ["統計", "行政區", "歷史版本"],
  },
  statsRecyclingCounty: {
    key: "statsRecyclingCounty", country: "TW", section: twStatisticsSection("statsRecyclingCounty"),
    ...layerName({ zh: "資源回收車輛數" }), expandable: true, color: "#eab308", icon: Recycle,
    upstream: { status: "verified", datasets: [{ datasetId: "waste_vehicles_county", confidence: "MED" }] },
    dataClass: "D", source: { kind: "custom", note: "Versioned public statistics RPC and verified geometry manifest; regionalStatisticsMap runtime" },
    legend: "statsRecyclingCounty", popup: "regionalStatistic", params: statisticsManifestParams("statsRecyclingCounty"),
    description: "依縣市與資料期別呈現原始統計值；與既有GIS圖層獨立開關", topics: ["統計", "行政區", "歷史版本"],
  },

  // ① 純 registry 靜態 GeoJSON —— 最單純的形狀：legend 獨佔、popup 與 key 同名
  cctv: {
    key: "cctv",
    country: "TW", section: { theme: "交通 Move", group: "道路設施 Road Facilities" },
    ...layerName({ zh: "道路攝影機", alt: "CCTV" }),
    expandable: true,
    color: "#26c6da",
    icon: Video,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "cctv", confidence: "MED" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "cctv", url: "./geo/cctv.geojson" },
    legend: "cctv",
    popup: "cctv",
    params: { count: 4, kinds: ["multiSelect", "slider", "slider", "slider"] },
    description: "全台道路監視器點位（含即時影像連結）",
    topics: ["交通", "監視", "即時影像"],
  },

  // ② Supabase 動態 —— dynamicData: true（空 FeatureCollection 起手，loader 按日餵入）；
  //    popup layerType "newsEvent" 與 key "newsEvents" **不同名**，正是要收編的漂移點
  newsEvents: {
    key: "newsEvents",
    country: "TW", section: { theme: "情勢 Situation", group: "事件" },
    ...layerName({ zh: "新聞事件", alt: "News Events" }),
    expandable: true,
    color: "#ff9800",
    icon: Radio,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "layer2_polygon", confidence: "LOW" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "news-events",
      fallbackUrl: "./geo/news_events.geojson",
    },
    legend: "newsEvents",
    popup: "newsEvent",
    params: { count: 8, kinds: ["multiSelect", "slider", "select", "select", "toggle", "toggle", "toggle", "slider"] },
    description: "新聞事件地理標定（分類著色 + 嚴重度篩選 + 時間漣漪）",
    topics: ["情勢", "新聞", "事件"],
  },

  // 🗳 政治：2026 選舉活動（公開靜態檔 geo/election_events_2026_20261205.geojson，2026-11-30 站主決定開放；gis-platform mig 572 刪 gated_layers 列）
  electionEvents2026: {
    key: "electionEvents2026",
    country: "TW", section: { theme: "政治 Politics", group: "選舉" },
    ...layerName({ zh: "2026 選舉活動", alt: "2026 Election Events" }),
    expandable: true,
    color: ELECTION_LAYER_COLOR,
    icon: Vote,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "taipei-gis-analytics pipelines/analysis/election_events_2026（研究原型）：整合政黨行程、候選人公開貼文、中央社、警政署集會申請等來源，去重後定位（地址／地標／路口；沒有確切地點的記在聚落、鄉鎮市區或縣市代表點，gis-platform mig 514），寫入 Supabase intel schema；投票日後把最終版（截至 2026-11-28）匯出成公開靜態檔，前端一次載入。",
      note: "研究原型。收錄公開預告或報導過的活動，不是全部；各陣營、各縣市來源完整度不同，不可比較活動量。不進 embed／分析倉庫／MCP。",
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "election-events-2026",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "electionEvents2026",
    popup: "electionEvents2026",
    params: { count: 5, kinds: ["multiSelect", "slider", "slider", "select", "select"] },
    description: "研究中。2026 地方選舉（投票日 11/28）各陣營公開預告或報導過的造勢、掃街、座談等活動。色＝陣營、大小＝規模；相對時間軸時間，已過的活動變淡，未來的照常顯示。有外環＝只知道在某聚落／鄉鎮市區／縣市的代表點，不是活動地點；同一代表點 2 場以上合成一個標場次數的圖示；同一確切地點 2 場以上拉遠時也合成（實心分色圓），放大到街區時展開成各場自己的點。",
    topics: ["政治", "選舉", "活動", "研究中"],
  },

  // 設施研究 M 四層（站主限定研究資料；owner-data 私人檔，類別、圖例與 popup 文字都在檔內）
  siteStudyM: {
    key: "siteStudyM",
    country: "TW", section: { theme: "基礎建設 Infrastructure", group: "設施研究 Site Study" },
    ...layerName({ zh: "設施研究 M", alt: "Site Study M" }),
    expandable: true,
    color: "#94a3b8",
    icon: Building2,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      note: "站主限定的研究資料。不進 embed／分析倉庫／MCP。",
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "site-study-m",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "siteStudyM",
    popup: "siteStudyM",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "站主限定的研究資料。",
    topics: ["研究中", "OWNER_ONLY"],
  },

  siteStudyMRanges: {
    key: "siteStudyMRanges",
    country: "TW", section: { theme: "基礎建設 Infrastructure", group: "設施研究 Site Study" },
    ...layerName({ zh: "設施研究 M・範圍", alt: "Site Study M · Ranges" }),
    expandable: true,
    color: "#94a3b8",
    icon: Building2,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      note: "站主限定的研究資料。不進 embed／分析倉庫／MCP。",
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "site-study-m-ranges",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "siteStudyMRanges",
    popup: "siteStudyMRanges",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "站主限定的研究資料。",
    topics: ["研究中", "OWNER_ONLY"],
  },

  siteStudyMParcels: {
    key: "siteStudyMParcels",
    country: "TW", section: { theme: "基礎建設 Infrastructure", group: "設施研究 Site Study" },
    ...layerName({ zh: "設施研究 M・地塊", alt: "Site Study M · Parcels" }),
    expandable: true,
    color: "#94a3b8",
    icon: Building2,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      note: "站主限定的研究資料。不進 embed／分析倉庫／MCP。",
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "site-study-m-parcels",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "siteStudyMParcels",
    popup: "siteStudyMParcels",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "站主限定的研究資料。",
    topics: ["研究中", "OWNER_ONLY"],
  },

  siteStudyMPast: {
    key: "siteStudyMPast",
    country: "TW", section: { theme: "基礎建設 Infrastructure", group: "設施研究 Site Study" },
    ...layerName({ zh: "設施研究 M・歷史", alt: "Site Study M · Past" }),
    expandable: true,
    color: "#94a3b8",
    icon: Building2,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      note: "站主限定的研究資料。不進 embed／分析倉庫／MCP。",
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "site-study-m-past",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "siteStudyMPast",
    popup: "siteStudyMPast",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "站主限定的研究資料。",
    topics: ["研究中", "OWNER_ONLY"],
  },

  // 🗳 政治：2024 投開票所（CDN 靜態快照 polling_stations_2024.json；來源表 gis-platform mig 495；不 gate、不進 embed 白名單）
  pollingStations2024: {
    key: "pollingStations2024",
    country: "TW", section: { theme: "政治 Politics", group: "選舉" },
    ...layerName({ zh: "2024 投開票所", alt: "2024 Polling Stations" }),
    expandable: true,
    color: ELECTION_LAYER_COLOR,
    icon: Vote,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "taipei-gis-analytics pipelines/analysis/polling_stations：中選會 2024 投開票所名冊（data.gov.tw 168059，無座標）離線定位（站名比對 POI／門牌／路名），掛上中選會選舉資料庫 2024 總統站別結果；寫入 Supabase reference.polling_stations_2024；2026-11 起匯出成 CDN 靜態快照 /static-rpc/polling_stations_2024.json（scripts/export/export-static-rpc-snapshots.sh @polling，2024 結果不會再變），前端一次載入後依視窗 bbox 篩選點位、低縮放熱區由同一份算出。",
      note: "OGDL-1.0。座標為本站自行定位；僅定位到村里／鄉鎮代表點的約 2,200 所不顯示。2026-11-28 的投開票所以各縣市選委會公告為準。",
    },
    dataClass: "C",
    // [0] 低縮放熱區（全臺一次抓）、[1] z ≥ 12 bbox 點位；順序＝OVERLAY_REGISTRY 疊放順序
    source: [
      { kind: "supabase", sourceId: "polling-stations-2024-heat", fallbackUrl: "./geo/_empty.geojson" },
      { kind: "supabase", sourceId: "polling-stations-2024", fallbackUrl: "./geo/_empty.geojson" },
    ],
    legend: "pollingStations2024",
    popup: "pollingStations2024",
    params: { count: 4, kinds: ["multiSelect", "slider", "slider", "select"] },
    description: "2024 年總統大選的投開票所位置與該所總統得票。拉遠看熱區（選舉人數，或民進黨／國民黨／民眾黨三層得票熱區），放大到街區層級才顯示各所；著色可選中性、領先政黨或投票率。2026-11-28 的投開票所以各縣市選委會公告為準。",
    topics: ["政治", "選舉", "投開票所", "投票率"],
  },

  // 🗳 政治：2026 議員選區（CDN 靜態快照 get_council_districts_2026.json，原 RPC 輸出；gis-platform mig 496；不 gate）
  councilDistricts2026: {
    key: "councilDistricts2026",
    country: "TW", section: { theme: "政治 Politics", group: "選舉" },
    ...layerName({ zh: "2026 議員選區", alt: "2026 Council Districts" }),
    expandable: true,
    color: ELECTION_LAYER_COLOR,
    icon: Vote,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "taipei-gis-analytics pipelines/analysis/election_districts_2026：官方沒有議員選區 polygon，依中選會 A0046 公告（縣市議員選舉區）的組成鄉鎮／村里，以內政部村里界（village_boundary_20260626）自建並簡化；寫入 Supabase，前端經公開 RPC 一次取全臺。",
      note: "OGDL-1.0（中選會公告）＋村里界。161 區全為區域選區；原住民選區（平地／山地）沒有對應範圍，不在本層。",
    },
    dataClass: "C",
    source: { kind: "supabase", sourceId: "council-districts-2026", fallbackUrl: "./geo/_empty.geojson" },
    legend: "councilDistricts2026",
    popup: "councilDistricts2026",
    params: { count: 1, kinds: ["slider"] },
    description: "2026-11-28 縣市議員選舉的區域選舉區範圍（161 區），點選看應選席次與組成鄉鎮。依中選會公告自村里界組成；原住民選區沒有對應範圍、不在本層。",
    topics: ["政治", "選舉", "選舉區", "議員"],
  },

  // ③ PMTiles polygon —— 有 labelMobile、圖例與 urbanZoningNewTaipei **共用**同一元件
  urbanZoningTaipei: {
    key: "urbanZoningTaipei",
    country: "TW", section: { theme: "底圖 Base Map", group: "土地使用分區 Zoning" },
    ...layerName({ zh: "北市土地使用分區", alt: "Taipei Zoning" }),
    expandable: true,
    color: "#f2c94c",
    icon: LandPlot,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "urban_zoning_taipei", confidence: "HIGH" }],
      note: "臺北市都市計畫土地使用分區 15,514 面（data.taipei SHP，docs/data-catalog/urban_composite/urban_zoning_taipei.md）",
    },
    dataClass: "B",
    source: [
      {
      kind: "pmtiles",
      sourceId: "urban-zoning-taipei",
      url: "./urban/urban_zoning_taipei_20261201.pmtiles",
      sourceLayer: "urban_zoning_taipei",
      minzoom: 6,
      maxzoom: 15,
    },
      { kind: "pmtiles", sourceId: "urban-zoning-taipei-points", url: "./urban/urban_zoning_taipei_points_20261201.pmtiles", sourceLayer: "urban_zoning_taipei_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "urbanZoning",
    popup: "urbanZoningTaipei",
    params: { count: 5, kinds: ["select", "multiSelect", "slider", "palette", "slider"] },
    description: "臺北市都市計畫土地使用分區（分 9 類上色）",
    topics: ["土地使用", "都市計畫", "底圖"],
  },

  // ④ Three.js CustomLayer —— **沒有 OVERLAY_REGISTRY entry**、沒有 popup。
  //    逼 source 欄位處理 kind:"custom" 形狀，正是要測的體質差異。
  rail: {
    key: "rail",
    country: "TW", section: { theme: "交通 Move", group: "即時運具" },
    ...layerName({ zh: "鐵道", alt: "Rail" }),
    expandable: true,
    color: "#ee6c00",
    icon: TrainFront,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "rail", confidence: "MED" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "Three.js RailScene（軌道 bundle + TRA/THSR/Metro 時刻表推算車位，非 OVERLAY_REGISTRY）",
    },
    legend: "rail",
    popup: null,
    params: { count: 6, kinds: ["toggle", "toggle", "select", "slider", "slider", "slider"] },
    description: "台鐵／高鐵／捷運列車依時刻表推算的即時位置與軌道",
    topics: ["交通", "鐵道", "即時"],
  },

  // 靜態軌道路線：geojson overlay（無時刻表、無 Three.js）。即時列車請看上面的 `rail`。
  railRoutes: {
    key: "railRoutes",
    country: "TW", section: { theme: "交通 Move", group: "路網" },
    ...layerName({ zh: "軌道路線", alt: "Rail Routes" }),
    expandable: true,
    color: "#ee6c00",
    icon: TrainTrack,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "rail", confidence: "MED" }],
      processing: "mini-taipei-v3 軌道幾何（台鐵 golden、高鐵、台北／高雄／台中捷運、高雄輕軌）去重後的單向路線；信義線東延段（象山→廣慈/奉天宮）線形取自 OpenStreetMap (ways 197881274, 806179562, 453081585)，ODbL 1.0 © OpenStreetMap contributors，地下線形為近似",
      note: "僅路線幾何，不含時刻表或列車位置；含貓空纜車",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "rail-routes", url: "./rail/routes_static.geojson" },
    legend: "railRoutes",
    popup: "railRoutes",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "全台軌道路線（台鐵、高鐵、各都會捷運與輕軌）；純靜態線形，不載入時刻表。即時列車位置請用「鐵道」圖層",
    topics: ["交通", "鐵道", "路線", "捷運"],
  },

  // ⑤ 多控件（8 個，slider/select/toggle 三型都有）—— 控件密度最高的 overlay 層，
  //    順帶覆蓋「PMTiles + 圖例共用 + labelMobile + upstream.processing」複合形狀
  pollutionFacility: {
    key: "pollutionFacility",
    country: "TW", section: { theme: "環境氣候 Environment", group: "環境污染" },
    ...layerName({ zh: "污染潛勢設施", alt: "Facility" }),
    expandable: true,
    color: "#f97316",
    icon: Factory,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "pollution_source", confidence: "HIGH" }],
      processing: "EMS_S_01 列管對象 × EMS_P_46 裁處 → 介質×嚴重度 PMTiles（列管≠污染）",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "pollution-facility",
      url: "./geo/pollution_facilities.pmtiles",
      sourceLayer: "pollution_facilities",
      minzoom: 0,
      maxzoom: 14,
    },
    legend: "pollution",
    popup: "pollutionFacility",
    params: { count: 9, kinds: ["palette", "slider", "slider", "select", "toggle", "toggle", "toggle", "toggle", "toggle"] },
    description: "環境部列管污染潛勢設施 152k 點（介質 × 嚴重度分色，列管≠污染）",
    topics: ["環境", "污染", "列管"],
  },
  toxicChemicalFacilities: {
    key: "toxicChemicalFacilities", country: "TW", section: { theme: "環境氣候 Environment", group: "環境污染" }, ...layerName({ zh: "毒化物運作場所", alt: "Toxic Chemical Operating Sites" }), expandable: true,
    color: ATLAS_LAYER_COLORS.toxicChemicalFacilities, icon: Biohazard,
    upstream: { status: "verified", datasets: [{ datasetId: "toxic_chemical_facilities", confidence: "HIGH" }], processing: "analytics hazards/toxic_chemical_facilities 20260712：EMS_S_05 唯一地址 7,232 中 7,045 有座標（地址定位為主）；6,744 個管制編號", note: "與 regulatedFacilities（EMS 全介質列管設施）、pollutionFacility（列管×裁處）不同：本層只含有毒化物運作許可的場所；化學物質明細由 popup 依 ems_no 查 toxic_permits lookup。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "toxic-chemical-facilities", url: "./hazards/toxic_chemical_facilities.pmtiles", sourceLayer: "toxic_chemical_facilities", minzoom: 5, maxzoom: 12 },
    legend: "toxicChemicalFacilities", popup: "toxicChemicalFacilities", params: { count: 2, kinds: ["slider", "slider"] },
    description: "環境部毒性及關注化學物質運作場所 7,045 個地址點（6,744 個管制編號）；列管只代表有運作許可，不代表外洩或風險等級。",
    topics: ["環境", "毒化物", "化學物質", "列管", "環境部"],
  },
  importantWetlands: {
    key: "importantWetlands", country: "TW", section: { theme: "自然保育 Conservation", group: "濕地 Wetlands" }, ...layerName({ zh: "國家重要濕地", alt: "Wetlands of Importance" }), expandable: true,
    color: ATLAS_LAYER_COLORS.importantWetlands, icon: Leaf,
    upstream: { status: "catalog_missing", datasets: [], processing: "data.gov.tw 25659 → TGOS 重要濕地範圍圖 SHP（2026-01-09 版，89 面，TWD97 TM2 轉經緯度）；mini scripts/fetch/fetch-g37-opendata.py", note: "analytics 尚無 pipeline／catalog；保育利用計畫功能分區（578 面）另見 importantWetlandZones。" },
    dataClass: "A", source: [
      { kind: "geojson", sourceId: "important-wetlands", url: "./environment/important_wetlands.geojson" },
      { kind: "geojson", sourceId: "important-wetlands-points", url: "./environment/important_wetlands.geojson" },
    ],
    legend: "importantWetlands", popup: "importantWetlands", params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "內政部國家公園署公告的國家重要濕地範圍 89 處（國際級、國家級、地方級、暫定地方級）。",
    topics: ["環境", "濕地", "保育", "國家公園署"],
  },
  importantWetlandZones: {
    key: "importantWetlandZones", country: "TW", section: { theme: "自然保育 Conservation", group: "濕地 Wetlands" }, ...layerName({ zh: "重要濕地功能分區", alt: "Wetland Conservation Zoning" }), expandable: true,
    color: ATLAS_LAYER_COLORS.importantWetlandZones, icon: Leaf,
    upstream: { status: "catalog_missing", datasets: [], processing: "data.gov.tw 25659 資源清單第三列 → TGOS 重要濕地保育利用計畫功能分區圖 SHP（2026-02-12 版，578 面／48 處，TWD97 TM2 轉經緯度；資源清單寫 577 筆）；mini scripts/fetch/fetch-g37-opendata.py", note: "analytics 尚無 pipeline／catalog；面積由 TWD97 幾何計算；來源 DBF 把「(木宜)梧」存成問號，依範圍圖寫法還原。" },
    dataClass: "A", source: [
      { kind: "geojson", sourceId: "important-wetland-zones", url: "./environment/important_wetland_zones.geojson" },
      { kind: "geojson", sourceId: "important-wetland-zones-points", url: "./environment/important_wetland_zones.geojson" },
    ],
    legend: "importantWetlandZones", popup: "importantWetlandZones", params: { count: 4, kinds: ["select", "multiSelect", "slider", "slider"] },
    description: "內政部國家公園署重要濕地保育利用計畫功能分區 578 面（核心保育區、生態復育區、環境教育區、管理服務區、其他分區）；只有已公告保育利用計畫的 48 處濕地有分區。",
    topics: ["環境", "濕地", "保育", "功能分區", "國家公園署"],
  },
  jpAccommodationDensity: {
    key: "jpAccommodationDensity", country: "JP", section: { theme: "觀光", group: "住・食 Stay & Eat" },
    ...layerName({ zh: "旅宿密度網格", alt: "宿泊施設密度グリッド" }), expandable: true,
    color: JP_ACCOMMODATION_DENSITY_LAYER_COLOR, icon: Grid3x3,
    upstream: { status: "verified", datasets: [{ datasetId: "jp_accommodation_canonical", confidence: "HIGH" }], processing: "25,459 筆 drawable canonical entities 以 EPSG:6933 聚合為 450m / 1.5km 網格；sum(n_records) 均守恆。", note: "只計 canonical；不叠加 OSM coverage，避免重複計數。502 筆 null geometry 未入格。" },
    dataClass: "B",
    source: JP_ACCOMMODATION_DENSITY_SCALES.map((scale) => ({
      kind: "pmtiles" as const, sourceId: scale.sourceId, url: scale.sourceUrl,
      sourceLayer: scale.sourceLayer, minzoom: scale.minzoom, maxzoom: scale.maxzoom,
    })),
    legend: "jpAccommodationDensity", popup: "jpAccommodationDensity",
    params: { count: 3, kinds: ["select", "slider", "palette"] },
    description: "Canonical 旅宿可繪點的 450m / 1.5km 非空網格；顏色表示格內旅宿數，不含 OSM 另一份 coverage。",
    topics: ["日本", "旅宿", "密度", "網格"],
  },

  // ══════════════════════════════════════════════════════════════
  //  Phase 2 批 1 —— 宗教 Religion 6 層
  //  同構家族：一個 legend 元件涵蓋 6 個 key（id 取該 entry 首個 key
  //  "religionTemples"），color 全部引用 RELIGION_LAYER_COLORS。
  //  體質混：temples 量體大走 PMTiles(B)，其餘 5 層 geojson(A)。
  // ══════════════════════════════════════════════════════════════
  religionTemples: {
    key: "religionTemples",
    country: "TW", section: { theme: "宗教 Religion", group: "宗教場所 Places of Worship" },
    ...layerName({ zh: "寺廟", alt: "Temples" }),
    expandable: true,
    color: RELIGION_LAYER_COLORS.religionTemples,
    icon: Church,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "temples", confidence: "HIGH" }],
      processing: "內政部宗教資訊系統 XML × 文資 × 百景 × OSM trust chain（religious_site 120m + 名稱 0.85）；主祀神的 9 個神明系統由上游歸併產生",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "religion-temples",
      url: "./religion/temples.pmtiles",
      sourceLayer: "temples",
      minzoom: 5,
      maxzoom: 14,
    },
    legend: "religionTemples",
    popup: "religionTemples",
    params: { count: 5, kinds: ["multiSelect", "select", "palette", "slider", "slider"] },
    description: "全台登記寺廟 19,201 座（依主祀神歸成 9 個神明系統分色）",
    topics: ["宗教", "寺廟", "民俗"],
  },

  religionChurches: {
    key: "religionChurches",
    country: "TW", section: { theme: "宗教 Religion", group: "宗教場所 Places of Worship" },
    ...layerName({ zh: "教會", alt: "Churches" }),
    expandable: true,
    color: RELIGION_LAYER_COLORS.religionChurches,
    icon: Church,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "churches", confidence: "HIGH" }],
      note: "教會 2,116（OSM 補 1,066 聚會點；ODbL）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "religion-churches", url: "./religion/churches.geojson" },
    legend: "religionTemples",
    popup: "religionChurches",
    params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "全台教會 2,116 處（含 OSM 補入的聚會點）",
    topics: ["宗教", "基督宗教"],
  },

  religionAncestralHalls: {
    key: "religionAncestralHalls",
    country: "TW", section: { theme: "宗教 Religion", group: "宗教場所 Places of Worship" },
    ...layerName({ zh: "宗祠", alt: "Ancestral Halls" }),
    expandable: true,
    color: RELIGION_LAYER_COLORS.religionAncestralHalls,
    icon: Landmark,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "ancestral_halls", confidence: "HIGH" }],
      note: "宗祠 173（登記宗祠 69 / 基金會 8 / 文資祠堂 96）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "religion-ancestral-halls", url: "./religion/ancestral_halls.geojson" },
    legend: "religionTemples",
    popup: "religionAncestralHalls",
    params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "宗祠家廟 173 處（登記宗祠 / 宗親基金會 / 文資祠堂三類）",
    topics: ["宗教", "宗族", "文資"],
  },

  religionFoundations: {
    key: "religionFoundations",
    country: "TW", section: { theme: "宗教 Religion", group: "宗教場所 Places of Worship" },
    ...layerName({ zh: "宗教基金會", alt: "Foundations" }),
    expandable: true,
    color: RELIGION_LAYER_COLORS.religionFoundations,
    icon: HeartHandshake,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "foundations", confidence: "HIGH" }],
      note: "宗教基金會 165（單一源）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "religion-foundations", url: "./religion/foundations.geojson" },
    legend: "religionTemples",
    popup: "religionFoundations",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "全國性宗教財團法人 165 處",
    topics: ["宗教", "法人"],
  },

  religionOtherWorship: {
    key: "religionOtherWorship",
    country: "TW", section: { theme: "宗教 Religion", group: "宗教場所 Places of Worship" },
    ...layerName({ zh: "其他宗教場所", alt: "Other Worship" }),
    expandable: true,
    color: RELIGION_LAYER_COLORS.religionOtherWorship,
    icon: Sparkles,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "other_worship", confidence: "HIGH" }],
      note: "其他宗教場所 1,319（清真寺/神社遺構/風獅爺…；全 OSM 源 ODbL）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "religion-other-worship", url: "./religion/other_worship.geojson" },
    legend: "religionTemples",
    popup: "religionOtherWorship",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "清真寺／神社遺構／風獅爺等其他信仰場所 1,319 處（全 OSM 源）",
    topics: ["宗教", "民俗", "OSM"],
  },

  religionTop100: {
    key: "religionTop100",
    country: "TW", section: { theme: "宗教 Religion", group: "精選" },
    ...layerName({ zh: "宗教百景", alt: "Top 100" }),
    expandable: true,
    color: RELIGION_LAYER_COLORS.religionTop100,
    icon: Camera,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "top100", confidence: "HIGH" }],
      note: "宗教百景 100 點（docs/data-catalog/religion/top100.md）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "religion-top100", url: "./religion/top100.geojson" },
    legend: "religionTemples",
    popup: "religionTop100",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "內政部宗教百景 100 處精選",
    topics: ["宗教", "觀光", "精選"],
  },
  // ══════════════════════════════════════════════════════════════
  //  Phase 2 批 1 —— 殯葬 Funeral 5 層
  //  同構家族：一個 legend 元件涵蓋 5 個 key（id 取首個 key "funeralFacilities"），
  //  color 全部引用 FUNERAL_LAYER_COLORS。
  //  🔴 A/B/C 三源刻意不整合（2026-08-05 拍板）：A 官方名冊 OGDL、B OSM ODbL、
  //     C 都計 OGDL —— 授權與母體都不同，合併會產生一份誰也無法追溯的東西。
  // ══════════════════════════════════════════════════════════════
  funeralFacilities: {
    key: "funeralFacilities",
    country: "TW", section: { theme: "殯葬 Funeral", group: "殯葬設施與業者 Funeral Facilities & Operators" },
    ...layerName({ zh: "殯葬設施", alt: "Facilities" }),
    expandable: true,
    color: FUNERAL_LAYER_COLORS.funeralFacilities,
    icon: Cross,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "funeral_facilities_moi", confidence: "HIGH" }],
      note: "A 源 設施 3,707 點（母體 4,145，438 筆無座標）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "funeral-facilities", url: "./funeral/funeral_facilities.geojson" },
    legend: "funeralFacilities",
    popup: "funeralFacilities",
    params: { count: 4, kinds: ["select", "select", "slider", "slider"] },
    description: "內政部殯葬設施名冊 3,707 點（殯儀館／火化場／納骨塔／公墓分類）",
    topics: ["殯葬", "公共設施"],
  },

  funeralOperators: {
    key: "funeralOperators",
    country: "TW", section: { theme: "殯葬 Funeral", group: "殯葬設施與業者 Funeral Facilities & Operators" },
    ...layerName({ zh: "禮儀業者", alt: "Operators" }),
    expandable: true,
    color: FUNERAL_LAYER_COLORS.funeralOperators,
    icon: Briefcase,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "funeral_operators_biz", confidence: "HIGH" }],
      note: "A 源 禮儀業者 6,233 點（前端預設只畫 is_active=true 的 4,569）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "funeral-operators", url: "./funeral/funeral_operators.geojson" },
    legend: "funeralFacilities",
    popup: "funeralOperators",
    params: { count: 4, kinds: ["select", "select", "slider", "slider"] },
    description: "殯葬禮儀服務業 6,233 家登記地（預設只畫營業中 4,569）",
    topics: ["殯葬", "商業登記"],
  },

  cemeteryOsm: {
    key: "cemeteryOsm",
    country: "TW", section: { theme: "殯葬 Funeral", group: "墓區範圍" },
    ...layerName({ zh: "墓區範圍", alt: "OSM Cemeteries" }),
    expandable: true,
    color: FUNERAL_LAYER_COLORS.cemeteryOsm,
    icon: Flower,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "cemetery_osm", confidence: "HIGH" }],
      note: "B 源 OSM 墓區 3,229 面（ODbL，僅 34.5% 有 name）",
    },
    dataClass: "B",
    source: [
      {
      kind: "pmtiles",
      sourceId: "cemetery-osm",
      url: "./funeral/cemetery_osm.pmtiles",
      sourceLayer: "cemetery_osm",
      minzoom: 6,
      maxzoom: 14,
    },
      { kind: "pmtiles", sourceId: "cemetery-osm-points", url: "./funeral/cemetery_osm_points.pmtiles", sourceLayer: "cemetery_osm_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "funeralFacilities",
    popup: "cemeteryOsm",
    params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "OSM 實地測繪墓區範圍 3,229 面（ODbL；僅 34.5% 有名稱）",
    topics: ["殯葬", "OSM", "土地使用"],
  },

  cemeteryZoning: {
    key: "cemeteryZoning",
    country: "TW", section: { theme: "殯葬 Funeral", group: "墓區範圍" },
    ...layerName({ zh: "都計墓葬用地（北北）", alt: "Zoning" }),
    expandable: true,
    color: FUNERAL_LAYER_COLORS.cemeteryZoning,
    icon: LandPlot,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "cemetery_zoning_urban", confidence: "HIGH" }],
      note: "C 源 都計墓葬類法定用地 114 面（僅臺北 12＋新北 102）",
    },
    dataClass: "A",
    source: [
      { kind: "geojson", sourceId: "cemetery-zoning", url: "./funeral/cemetery_zoning.geojson" },
      { kind: "geojson", sourceId: "cemetery-zoning-points", url: "./funeral/cemetery_zoning.geojson" },
    ],
    legend: "funeralFacilities",
    popup: "cemeteryZoning",
    params: { count: 4, kinds: ["select", "multiSelect", "slider", "slider"] },
    description: "都市計畫墓葬類法定用地 114 面（僅臺北 12＋新北 102，非全國）",
    topics: ["殯葬", "都市計畫", "土地使用"],
  },

  // 無 OVERLAY_REGISTRY entry → dataClass D：上游刻意不帶幾何（附面 48.9MB → 純數值 5.1KB），
  // 由 hook 自行 join 既有的鄉鎮界 PMTiles。派生機制不適用，真實來源記在 source.note。
  funeralOperatorDensity: {
    key: "funeralOperatorDensity",
    country: "TW", section: { theme: "殯葬 Funeral", group: "分析" },
    ...layerName({ zh: "業者密度", alt: "Operator Density" }),
    expandable: true,
    color: FUNERAL_LAYER_COLORS.funeralOperatorDensity,
    icon: Grid3x3,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "funeral_operators_district", confidence: "HIGH" }],
      note: "A 源 區級密度 325 區（無幾何，join base_map/township_boundary.pmtiles）",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useFuneralDensityLayer 自行接線：純數值 JSON（TOWNCODE → 家數）join public/base_map/township_boundary.pmtiles，無自身幾何故無 OVERLAY_REGISTRY entry",
      staticAssets: ["./base_map/township_boundary.pmtiles"],
    },
    legend: "funeralFacilities",
    popup: "funeralOperatorDensity",
    params: { count: 1, kinds: ["slider"] },
    description: "禮儀業者區級密度面量圖 325 區（⚠️ 是登記地家數，非服務涵蓋率）",
    topics: ["殯葬", "密度分析"],
  },
  // ══════════════════════════════════════════════════════════════
  //  Phase 2 批 1 —— 文化 Culture 5 層
  //  與宗教/殯葬相反的形狀：5 個 key **各自獨佔**一份圖例（legend id = 自己的 key），
  //  color 是 layerCatalog 的字面 hex（沒有外部色票常數）。
  //  批 1 唯一的 dataClass C：librarySeats 走 Supabase RPC 動態餵資料。
  //  上游 handoff: taipei-gis-analytics/docs/handoff/culture-layers.md
  // ══════════════════════════════════════════════════════════════
  culturalFacilities: {
    key: "culturalFacilities",
    country: "TW", section: { theme: "文化 Culture", group: "設施 Facilities" },
    ...layerName({ zh: "文化設施", alt: "Cultural Facilities" }),
    expandable: true,
    color: "#ef8a3c",
    icon: Landmark,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "cultural_facilities_moc", confidence: "HIGH" }],
      note: "文化設施全國 787 點（MOC 文化資料開放平台，docs/data-catalog/culture/cultural_facilities_moc.md）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "culture-facilities", url: "./culture/cultural_facilities_national.geojson" },
    legend: "culturalFacilities",
    popup: "culturalFacilities",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "文化部文化設施全國 787 點（類型分色）",
    topics: ["文化", "公共設施"],
  },

  culturalMuseums: {
    key: "culturalMuseums",
    country: "TW", section: { theme: "文化 Culture", group: "設施 Facilities" },
    ...layerName({ zh: "地方文化館", alt: "Local Museums" }),
    expandable: true,
    color: "#b5651d",
    icon: Building2,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "local_cultural_museums_moc", confidence: "HIGH" }],
      note: "地方文化館全國 252 點（MOC，docs/data-catalog/culture/local_cultural_museums_moc.md）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "culture-museums", url: "./culture/local_cultural_museums_national.geojson" },
    legend: "culturalMuseums",
    popup: "culturalMuseums",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "地方文化館全國 252 點（社區型小型館舍，與文化設施分開計）",
    topics: ["文化", "館舍"],
  },

  artsEvents: {
    key: "artsEvents",
    country: "TW", section: { theme: "文化 Culture", group: "藝文活動 Arts & Events" },
    ...layerName({ zh: "藝文活動", alt: "Arts Events" }),
    expandable: true,
    color: "#4d9de0",
    icon: CalendarDays,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "arts_events_moc", confidence: "HIGH" }],
      note: "藝文活動全國 6,121 點（MOC，docs/data-catalog/culture/arts_events_moc.md）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "culture-events", url: "./culture/arts_events_national.geojson" },
    legend: "artsEvents",
    popup: "artsEvents",
    params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "文化部藝文活動全國 6,121 場（含展演期間，overlay filter 依當日篩選）",
    topics: ["文化", "活動", "展演"],
  },

  performingVenues: {
    key: "performingVenues",
    country: "TW", section: { theme: "文化 Culture", group: "藝文活動 Arts & Events" },
    ...layerName({ zh: "表演場館", alt: "Performing Venues" }),
    expandable: true,
    color: "#7c4dff",
    icon: Theater,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "performing_venues_moc", confidence: "HIGH" }],
      note: "表演場館全國 857 點（MOC，docs/data-catalog/culture/performing_venues_moc.md）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "culture-venues", url: "./culture/performing_venues_national.geojson" },
    legend: "performingVenues",
    popup: "performingVenues",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "表演場館全國 857 點（劇場／音樂廳／展演空間）",
    topics: ["文化", "展演", "場館"],
  },

  // 批 1 唯一 dataClass C：dynamicData 空 FeatureCollection 起手，loader 輪詢 RPC 餵入
  librarySeats: {
    key: "librarySeats",
    country: "TW", section: { theme: "文化 Culture", group: "即時 Realtime" },
    ...layerName({ zh: "圖書館即時座位", alt: "Library Seats" }),
    expandable: true,
    color: "#22c55e",
    icon: Library,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "tpml_seat", confidence: "HIGH" }],
      note: "北市圖 6 分館即時座位 RPC（get_tpml_seat_current / 24h，realtime）已 apply 到 production（gis-platform migration 290/291）；29 閱覽區聚合成 6 marker，10min 資料/5min 輪詢",
    },
    dataClass: "C",
    source: { kind: "supabase", sourceId: "library-seats", fallbackUrl: "./geo/_empty.geojson" },
    legend: "librarySeats",
    popup: "librarySeats",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "北市圖 6 分館即時空位率（29 閱覽區聚合，10 分鐘資料／5 分鐘輪詢）",
    topics: ["文化", "圖書館", "即時"],
  },
  // ══════════════════════════════════════════════════════════════
  //  Phase 2 批 1 —— 消防 Fire & Rescue 5 層
  //  本批 popup 漂移最密集的一組：**5 層裡 4 層的 layerType 與 key 不同名**
  //  （fireStations→fireStation / fireHydrants→fireHydrant，單複數差一個 s），
  //  而且 fireEvents 與 fireLatest **共用同一個 layerType "fireEvent"**（多對一）——
  //  兩層本來就共用 FireEventPanel。這正是 manifest 要收編的那類漂移。
  //  體質：3 層 D（無 OVERLAY_REGISTRY entry，各自 hook/factory 自行接線）。
  // ══════════════════════════════════════════════════════════════
  fireStations: {
    key: "fireStations",
    country: "TW", section: { theme: "消防 Fire & Rescue", group: "消防據點與設備 Fire Stations & Equipment" },
    ...layerName({ zh: "消防分隊", alt: "Fire Station" }),
    expandable: true,
    color: "#e53935",
    icon: Truck,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "fire_stations", confidence: "MED" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "fire-stations", url: "./geo/fire_stations.geojson" },
    legend: "fireStations",
    popup: "fireStation",
    params: { count: 6, kinds: ["multiSelect", "toggle", "toggle", "slider", "slider", "slider"] },
    description: "全台消防分隊據點（也是「救援等時圈」的計算起點）",
    topics: ["消防", "緊急應變"],
  },

  vehicleInspectionOffices: {
    key: "vehicleInspectionOffices", country: "TW", section: { theme: "基礎建設 Infrastructure", group: "公共生活 Public Life" }, ...layerName({ zh: "監理所站與轄區", alt: "Motor Vehicle Offices & Jurisdictions" }), expandable: true,
    color: ATLAS_LAYER_COLORS.vehicleInspectionOffices, icon: Car,
    upstream: { status: "verified", datasets: [{ datasetId: "vehicle_inspection_offices", confidence: "MED" }, { datasetId: "vehicle_inspection_jurisdictions", confidence: "MED" }], processing: "analytics transport/vehicle_inspection 1150421：公路局 data.gov.tw 14203 名冊 37 所站；本機離線 tw_geocoder 門牌 28、路段內插 3，OSM 同名地物補 3（300 m 內且鄉鎮檢核），3 處無座標；轄區依名冊文字以鄉鎮界組面（汽車／機車各 368 鄉鎮），汽車 24 鄉鎮來源未載明保留灰色不推定", note: "所站位置由地址推估；轄區面依轄區文字組成。" },
    dataClass: "B", source: [
      { kind: "pmtiles", sourceId: "vehicle-inspection-jurisdictions", url: "./geo/vehicle_inspection_jurisdictions_1150421.pmtiles", sourceLayer: "vehicle_inspection_jurisdictions", minzoom: 4, maxzoom: 12 },
      { kind: "pmtiles", sourceId: "vehicle-inspection-offices", url: "./geo/vehicle_inspection_offices_1150421.pmtiles", sourceLayer: "vehicle_inspection_offices", minzoom: 4, maxzoom: 14 },
    ],
    legend: "vehicleInspectionOffices", popup: "vehicleInspectionOffices", params: { count: 4, kinds: ["multiSelect", "select", "slider", "slider"] },
    description: "公路局監理所、監理站、分站位置與汽車／機車監理轄區（依鄉鎮組成），可切換業務。",
    topics: ["監理", "公路局", "駕照", "行照", "轄區", "公共服務"],
  },
  fireworksSites: {
    key: "fireworksSites", country: "TW", section: { theme: "消防 Fire & Rescue", group: "消防據點與設備 Fire Stations & Equipment" }, ...layerName({ zh: "爆竹煙火製造及儲存場所", alt: "Fireworks Manufacturing & Storage Sites" }), expandable: true,
    color: ATLAS_LAYER_COLORS.fireworksSites, icon: Sparkles,
    upstream: { status: "verified", datasets: [{ datasetId: "fireworks_sites", confidence: "MED" }], processing: "analytics fire/fireworks_sites 7070_v2：消防署 data.gov.tw 7070 名冊 19 處；本機離線 tw_geocoder 定位：門牌 7、路段內插 1、鄉鎮 2（不打 TGOS／Google），9 處無座標未上圖；個人經營 3 處名稱不顯示、地址與點位粗化到鄉鎮", note: "位置由地址推估；名冊 19 處、地圖上 10 處。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "fireworks-sites", url: "./geo/fireworks_sites_7070_v2.pmtiles", sourceLayer: "fireworks_sites", minzoom: 4, maxzoom: 14 },
    legend: "fireworksSites", popup: "fireworksSites", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "消防署名冊的爆竹煙火製造與儲存場所（19 處中 10 處可定位）。",
    topics: ["消防", "爆竹煙火", "危險物品", "公共安全", "消防署"],
  },
  mountainMobileImprovement: {
    key: "mountainMobileImprovement", country: "TW", section: { theme: "通訊 Telecom", group: "山區行動通訊 Mountain Mobile" }, ...layerName({ zh: "改善山區行動通訊站點", alt: "Mountain Mobile Coverage Improvement Sites" }), expandable: true,
    color: ATLAS_LAYER_COLORS.mountainMobileImprovement, icon: Signal,
    upstream: { status: "verified", datasets: [{ datasetId: "mountain_mobile_improvement", confidence: "HIGH" }], processing: "analytics infrastructure/mountain_mobile_improvement v1：數位發展部 data.gov.tw 160533（前瞻計畫 109–112 年，148 點）＋173234 對不到 160533（距離 ≥ 1 km）的 9 點，共 157 點；2 點座標疑誤（浸水營古道東段）不上圖", note: "覆蓋旗標空白＝未知，不是無訊號；來源無基地台位置與涵蓋半徑，光暈僅示意。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "mountain-mobile-improvement", url: "./geo/mountain_mobile_improvement_v1.pmtiles", sourceLayer: "mountain_mobile_improvement", minzoom: 4, maxzoom: 14 },
    legend: "mountainMobileImprovement", popup: "mountainMobileImprovement", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "數位發展部列管的山區行動通訊改善站點 157 處（步道林道、山莊山屋、森林園區等），含主辦業者、通訊技術與五家業者覆蓋旗標。",
    topics: ["通訊", "山區", "行動通訊", "登山", "步道", "數位發展部"],
  },
  ecoLabelHotels: {
    key: "ecoLabelHotels", country: "TW", section: { theme: "環境氣候 Environment", group: "環保標章旅館 Eco-label Hotels" }, ...layerName({ zh: "環保標章旅館", alt: "Eco-label Hotels" }), expandable: true,
    color: ATLAS_LAYER_COLORS.ecoLabelHotels, icon: BedDouble,
    upstream: { status: "verified", datasets: [{ datasetId: "eco_label_hotels", confidence: "HIGH" }], processing: "analytics environment/eco_label_hotels 145035：環境部環保標章旅館 286 列 → 去重 1、座標疑誤 2 不上圖 → 283 家；縣市鄉鎮依地址解析；核發與到期日補自 161312（8 家對不到留空）", note: "等級金／銀／銅；電話、統編不收。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "eco-label-hotels", url: "./environment/eco_label_hotels_145035.pmtiles", sourceLayer: "eco_label_hotels", minzoom: 4, maxzoom: 14 },
    legend: "ecoLabelHotels", popup: "ecoLabelHotels", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "環境部環保標章旅館 283 家（金級 50、銀級 94、銅級 139），含等級、核發與到期日。",
    topics: ["環保標章", "旅館", "旅宿", "住宿", "永續", "環境部"],
  },
  // ── 台灣圖層延伸 B3（2026-11-20）──
  namrBuoys: {
    key: "namrBuoys", country: "TW", section: { theme: "海洋 Marine", group: "調查站網 Survey Sites" }, ...layerName({ zh: "國海院浮標站位", alt: "NAMR Buoy Stations" }), expandable: true,
    color: ATLAS_LAYER_COLORS.namrBuoys, icon: Anchor,
    upstream: { status: "verified", datasets: [{ datasetId: "namr_buoys", confidence: "HIGH" }], processing: "analytics marine/namr_buoys：國家海洋研究院 data.gov.tw 171309、171315（BIG5 CSV，更新 2026-02-03）資料浮標 8＋加馬輻射錨碇 1 共 9 座；與 CWA／ISOHE 116 站逐站比對，5 座同址", note: "只有站位沒有觀測值；5 座與氣象署資料浮標同址（不併進即時的海象觀測層）；最後資料日期是 2026-02-03 的值。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "namr-buoys", url: "./marine/namr_buoys_v1.pmtiles", sourceLayer: "namr_buoys", minzoom: 4, maxzoom: 14 },
    legend: "namrBuoys", popup: "namrBuoys", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "國家海洋研究院 9 座浮標站位（資料浮標 8、加馬輻射錨碇 1；僅站位，無觀測值），其中 5 座與氣象署資料浮標同址。",
    topics: ["海洋", "浮標", "海象", "觀測站", "國家海洋研究院"],
  },
  // ── 台灣圖層延伸 B6（2026-11-21）：月幀 raster，每年一張拼圖（12 格）＋年度數值檔；期別用年份／月份下拉 ──
  twMarineHeatwaves: {
    key: "twMarineHeatwaves", country: "TW", section: { theme: "海洋 Marine", group: "海域環境 Marine Environment" }, ...layerName({ zh: "海洋熱浪月分級", alt: "Marine Heatwaves" }), expandable: true,
    color: "#ff8c1a", icon: Thermometer,
    upstream: { status: "verified", datasets: [{ datasetId: "marine.odb_marine_heatwave_monthly", confidence: "HIGH" }], processing: "analytics marine/odb_marine_heatwave_monthly：ODB Ocean APIverse /api/mhw（0.25°、115–126°E／18–28°N）1982-01～2026-10 每月 1,760 格（海洋 1,382）→ 每月一幀 LA PNG（L＝熱浪等級 0–4）→ pack_year_atlas 每年一張拼圖＋數值檔", note: "Hobday et al. 2018 四級；陸地以海溫為空判定（API 陸地等級回 0，不可當無熱浪）；太平島不在範圍；授權未標示（ODB 開放 API 免費使用）。" },
    dataClass: "D",
    source: { kind: "custom", note: "useTwMarineHeatLayer：讀 odb_mhw_frames_v1.json → 當年拼圖裁出當月格（canvas）→ image source＋raster layer（tw-marine-heat-twMarineHeatwaves-src／-layer，raster-color 依 L 上色）；popup 由 useMapInteraction 呼叫 pickTwMarineHeatCell 查年度數值檔 —— 非 OVERLAY_REGISTRY", staticAssets: twMarineHeatAssets("odb_mhw", 1982, 2026) },
    legend: "twMarineHeatwaves", popup: "twMarineHeat", params: { count: 4, kinds: ["slider", "select", "select", "multiSelect"] },
    description: "國科會海洋學門資料庫（ODB）海洋熱浪月分級（0.25° 網格、月平均，1982-01～2026-10）：無熱浪、中等、強烈、嚴重、極端。",
    topics: ["海洋", "海洋熱浪", "海溫", "氣候變遷", "網格", "時序"],
    longTerm: {
      kind: "periodSnapshot",
      // 涵蓋：odb_mhw_frames_v1.json period_first 1982-01／period_last 2026-10（538 幀，2026-11-21 實測 API 最新到 2026-10）
      coverage: { start: "1982-01-01", end: "2026-10-31" },
      granularity: "month",
      data: {
        form: "periodFiles",
        files: ["./marine/odb_mhw/odb_mhw_<year>_v1.png", "./marine/odb_mhw/odb_mhw_values_<year>_v1.json"],
        note: "每年一張拼圖（12 個月格，1 月左上逐列往右）＋每年一個數值檔；幀清單 odb_mhw_frames_v1.json 記各月在哪一格",
      },
      summable: false, // 等級
      breaks: [],
    },
  },
  twCoralBleachingHeatStress: {
    key: "twCoralBleachingHeatStress", country: "TW", section: { theme: "海洋 Marine", group: "海域環境 Marine Environment" }, ...layerName({ zh: "珊瑚白化熱壓力", alt: "Coral Bleaching Heat Stress" }), expandable: true,
    color: "#f472b6", icon: Waves,
    upstream: { status: "verified", datasets: [{ datasetId: "marine.coral_bleaching_heat_stress", confidence: "HIGH" }], processing: "analytics marine/coral_bleaching_heat_stress：NOAA CRW v3.1 月合成 dhw-max＋baa5-max（5 km）2003-01～2026-10 裁切 115.30–122.25°E／20.40–25.55°N → 只畫 NOAA 台灣虛擬站範圍（Northern Taiwan、Southern Taiwan、Dongsha，礁格外推 20 km）→ 每月一幀 RGBA（R＝DHW×10、G＝警報 0–7）→ 每年一張拼圖＋數值檔", note: "衛星海溫熱壓力，不等於現地珊瑚一定白化；監測範圍不是礁體本身；金門、馬祖、太平島未涵蓋；1985–2002 年因授權限制未收。" },
    dataClass: "D",
    source: { kind: "custom", note: "useTwMarineHeatLayer：讀 crw_heat_stress_frames_v1.json → 當年拼圖裁出當月格 → image source＋raster layer（tw-marine-heat-twCoralBleachingHeatStress-src／-layer），raster-color-mix 選 G（警報）或 R（DHW）；popup 由 pickTwMarineHeatCell 查年度數值檔 —— 非 OVERLAY_REGISTRY", staticAssets: twMarineHeatAssets("crw_heat_stress", 2003, 2026) },
    legend: "twCoralBleachingHeatStress", popup: "twMarineHeat", params: { count: 5, kinds: ["slider", "select", "select", "select", "multiSelect"] },
    description: "NOAA Coral Reef Watch 珊瑚白化熱壓力月最大值（5 km，2003-01～2026-10）：白化警報 8 級或累積熱壓力 DHW，只畫 NOAA 珊瑚礁監測範圍。",
    topics: ["海洋", "珊瑚礁", "珊瑚白化", "海溫", "氣候變遷", "網格", "時序"],
    longTerm: {
      kind: "periodSnapshot",
      // 涵蓋：crw_heat_stress_frames_v1.json period_first 2003-01／period_last 2026-10（286 幀；1985–2002 因 OSTIA 授權不收）
      coverage: { start: "2003-01-01", end: "2026-10-31" },
      granularity: "month",
      data: {
        form: "periodFiles",
        files: ["./marine/crw_heat_stress/crw_heat_stress_<year>_v1.png", "./marine/crw_heat_stress/crw_heat_stress_values_<year>_v1.json"],
        note: "每年一張拼圖（12 個月格）＋每年一個數值檔（只含監測範圍內 1,420 格）；幀清單 crw_heat_stress_frames_v1.json 記各月在哪一格",
      },
      summable: false, // 月最大值與等級
      breaks: [],
    },
  },
  towingYards: {
    key: "towingYards", country: "TW", section: { theme: "交通 Move", group: "道路設施 Road Facilities" }, ...layerName({ zh: "違規拖吊保管場", alt: "Vehicle Towing Yards" }), expandable: true,
    color: ATLAS_LAYER_COLORS.towingYards, icon: Truck,
    upstream: { status: "verified", datasets: [{ datasetId: "towing_yards", confidence: "MED" }], processing: "analytics transportation/towing_yards 7319：警政署 88 列（2026-11-20 快照），離線門牌定位 63＋Google 門牌級補解 9，共 72 處上圖，16 筆無法定位未上圖；09 開頭手機剔除", note: "位置依地址推定，不是官方座標；另有 16 筆無法定位、未上圖。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "towing-yards", url: "./civic_facilities/towing_yards_v2.pmtiles", sourceLayer: "towing_yards", minzoom: 4, maxzoom: 14 },
    legend: "towingYards", popup: "towingYards", params: { count: 2, kinds: ["slider", "slider"] },
    description: "警察機關車輛違規拖吊保管場 72 處（來源 88 筆，另 16 筆無法定位未上圖；位置依地址推定）。",
    topics: ["交通", "拖吊", "保管場", "違規", "警政署"],
  },
  swcOutdoorClassrooms: {
    key: "swcOutdoorClassrooms", country: "TW", section: { theme: "自然保育 Conservation", group: "水土保持 Soil & Water Conservation" }, ...layerName({ zh: "水土保持戶外教室", alt: "SWC Outdoor Classrooms" }), expandable: true,
    color: ATLAS_LAYER_COLORS.swcOutdoorClassrooms, icon: School,
    upstream: { status: "verified", datasets: [{ datasetId: "swc_outdoor_classrooms", confidence: "HIGH" }], processing: "analytics education/swc_outdoor_classrooms 108030：水保署 SHP（檔案日期 2020-08）18 處；DBF 截斷字不補", note: "管理單位與電話為 2020 年版，可能已過時。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "swc-outdoor-classrooms", url: "./education/swc_outdoor_classrooms_108030.pmtiles", sourceLayer: "swc_outdoor_classrooms", minzoom: 4, maxzoom: 14 },
    legend: "swcOutdoorClassrooms", popup: "swcOutdoorClassrooms", params: { count: 2, kinds: ["slider", "slider"] },
    description: "水保署水土保持戶外教室及教學園區 18 處（2020 年版，含管理單位與開放時間）。",
    topics: ["水土保持", "戶外教室", "環境教育", "水保署"],
  },
  swcEcoCheckZones: {
    key: "swcEcoCheckZones", country: "TW", section: { theme: "自然保育 Conservation", group: "水土保持 Soil & Water Conservation" }, ...layerName({ zh: "水保工程第一級生態檢核區", alt: "SWC Tier-1 Ecological Check Zones" }), expandable: true,
    color: ATLAS_LAYER_COLORS.swcEcoCheckZones, icon: TreeDeciduous,
    upstream: { status: "verified", datasets: [{ datasetId: "swc_eco_check_zones", confidence: "HIGH" }], processing: "analytics hazards/swc_eco_check_zones 159097：水保署 109 年度 SHP（檔案日期 2021-01-20）2,173 面；TM2-121° 轉 WGS84，8 面 make_valid；代表點檔 _points（z4–10）供點／面切換", note: "不是法定分區公告，無年度或等級欄；面積合計約台灣陸域六成，拉遠用代表點、8 級起畫面。" },
    dataClass: "B", source: [
      { kind: "pmtiles", sourceId: "swc-eco-check-zones", url: "./hazards/swc_eco_check_zones_159097.pmtiles", sourceLayer: "swc_eco_check_zones", minzoom: 5, maxzoom: 14 },
      { kind: "pmtiles", sourceId: "swc-eco-check-zones-points", url: "./hazards/swc_eco_check_zones_159097_points.pmtiles", sourceLayer: "swc_eco_check_zones_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "swcEcoCheckZones", popup: "swcEcoCheckZones", params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "109 年度水土保持工程第一級生態檢核區域 2,173 面（拉遠為代表點，8 級起畫範圍；非法定分區）。",
    topics: ["水土保持", "生態檢核", "水保署", "山坡地"],
  },
  airportHeightSurfaces: {
    key: "airportHeightSurfaces", country: "TW", section: { theme: "交通 Move", group: "樞紐節點" }, ...layerName({ zh: "機場周邊限高管制面", alt: "Airport Height Restriction Surfaces" }), expandable: true,
    color: ATLAS_LAYER_COLORS.airportHeightSurfaces, icon: PlaneTakeoff,
    upstream: { status: "verified", datasets: [{ datasetId: "airport_height_surfaces", confidence: "MED" }], processing: "analytics aviation_drone/airport_height_surfaces 35876：民航局 KML 95 面（桃園 34、松山 15、臺東 14、恆春 11、金門 11、綠島 5、蘭嶼 5）；高雄國際機場只有 CAD 折線未涵蓋；45701 只有線與點不上圖", note: "面是查詢範圍不是公告原圖；高雄與其他民航機場未涵蓋；與無人機紅區／黃區的飛行規則不同。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "airport-height-surfaces", url: "./coverage/airport_height_surfaces_35876.pmtiles", sourceLayer: "airport_height_surfaces", minzoom: 4, maxzoom: 14 },
    legend: "airportHeightSurfaces", popup: "airportHeightSurfaces", params: { count: 3, kinds: ["multiSelect", "multiSelect", "slider"] },
    description: "民航局機場周邊禁限建（限高）管制面 95 面，涵蓋 7 個機場，依面別分色；高雄國際機場來源只有折線，未涵蓋。",
    topics: ["交通", "航空", "機場", "限高", "禁限建", "民航局"],
  },
  landOfficeJurisdiction: {
    key: "landOfficeJurisdiction", country: "TW", section: { theme: "基礎建設 Infrastructure", group: "郵政與便民 Postal & Services" }, ...layerName({ zh: "地政事務所轄區", alt: "Land Office Jurisdictions" }), expandable: true,
    color: ATLAS_LAYER_COLORS.landOfficeJurisdiction, icon: MapPinned,
    upstream: { status: "verified", datasets: [{ datasetId: "land_office_jurisdiction", confidence: "HIGH" }], processing: "analytics civic_facilities/land_office_jurisdiction 13045：測繪中心 110 面（13044 為子集）；機關名稱與代碼補自地政司 7620；agency_code 對應 govServiceOffices 地政點 org_code（102 面可對）", note: "8 面在機關便民據點的地政點找不到對應；轄區文字有 7 處與現行鄉鎮名不同。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "land-office-jurisdiction", url: "./civic_facilities/land_office_jurisdiction_13045.pmtiles", sourceLayer: "land_office_jurisdiction", minzoom: 4, maxzoom: 14 },
    legend: "landOfficeJurisdiction", popup: "landOfficeJurisdiction", params: { count: 1, kinds: ["slider"] },
    description: "內政部國土測繪中心地政事務所轄區 110 面（含機關名稱與轄區鄉鎮）。",
    topics: ["地政", "地政事務所", "轄區", "行政區", "國土測繪中心"],
  },
  npSpeciesSites: {
    key: "npSpeciesSites", country: "TW", section: { theme: "自然保育 Conservation", group: "物種調查 Species Surveys" }, ...layerName({ zh: "國家公園物種調查點位", alt: "National Park Species Survey Sites" }), expandable: true,
    color: ATLAS_LAYER_COLORS.npSpeciesSites, icon: PawPrint,
    upstream: { status: "verified", datasets: [{ datasetId: "np_species_survey_points", confidence: "MED" }], processing: "analytics environment/np_species_survey_points 73252：國家公園署 24 個 CSV（111、112 年）1,451,504 筆紀錄合併為 144,228 個調查點位；台灣框外 4,776 列不上圖；人名欄與備註不收", note: "單位是調查點位不是逐筆紀錄；2,304 點座標經模糊處理；PMTiles 逐點完整，拉遠為熱區。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "np-species-sites", url: "./environment/np_species_survey_points_sites_73252_lt2.pmtiles", sourceLayer: "np_species_survey_points", minzoom: 4, maxzoom: 14 },
    legend: "npSpeciesSites", popup: "npSpeciesSites", params: { count: 4, kinds: ["multiSelect", "palette", "slider", "slider"] },
    description: "國家公園與都會公園物種調查點位 144,228 個（涵蓋 145 萬筆紀錄；拉遠為熱區，部分座標經模糊處理）。",
    topics: ["自然保育", "物種調查", "國家公園", "生物多樣性", "國家公園署"],
  },
  itaiwanHotspots: {
    key: "itaiwanHotspots", country: "TW", section: { theme: "通訊 Telecom", group: "公共 Wi-Fi Public Wi-Fi" }, ...layerName({ zh: "iTaiwan 公共 Wi-Fi 熱點", alt: "iTaiwan Public Wi-Fi Hotspots" }), expandable: true,
    color: ATLAS_LAYER_COLORS.itaiwanHotspots, icon: Wifi,
    upstream: { status: "verified", datasets: [{ datasetId: "itaiwan_hotspots", confidence: "HIGH" }], processing: "analytics infrastructure/itaiwan_hotspots 5962：國發會 iTaiwan 熱點名單 14,727 列，刪整列重複 8 列＝14,719 點（座標全部有效、相異 13,168）；PMTiles z0–14 逐點完整", note: "一點＝一筆登記，同址常有多筆，不是 AP 數；來源只有 2025-11 版現況，無開設／停用日期；Administration 欄實為場所別。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "itaiwan-hotspots", url: "./geo/itaiwan_hotspots_5962.pmtiles", sourceLayer: "itaiwan_hotspots", minzoom: 4, maxzoom: 14 },
    legend: "itaiwanHotspots", popup: "itaiwanHotspots", params: { count: 4, kinds: ["multiSelect", "palette", "slider", "slider"] },
    description: "國發會 iTaiwan 公共區域免費無線上網熱點 14,719 筆登記（洽公場所、文教館所、大眾運輸節點、旅遊景點、公立醫院等；拉遠為熱區）。",
    topics: ["通訊", "Wi-Fi", "iTaiwan", "公共場所", "國發會"],
  },
  // ── 菸害空間、空杯回收、便民據點（2026-12-01）──
  smokeFreePlaces: {
    key: "smokeFreePlaces", country: "TW", section: { theme: "醫療 Medical", group: "減害服務 Harm Reduction" }, ...layerName({ zh: "禁菸場所", alt: "Smoke-Free Places" }), expandable: true,
    color: ATLAS_LAYER_COLORS.smokeFreePlaces, icon: CigaretteOff,
    upstream: { status: "verified", datasets: [{ datasetId: "smoke_free_places", confidence: "MED" }], processing: "analytics poi/smoke_free_places：臺北市衛生局 179014 KML 5,353 筆（原生點 3,507、面 1,692 取代表點、線 154 取中點）＋縣市端候選（國健署 31163 全國公園綠地與臺南、花蓮、嘉義市、彰化、新北自有名單，離線、TGOS 門牌級與 Google 重查定位後上圖；地址沒寫鄉鎮者用來源行政區欄補上鄉鎮再查，鄉鎮對不上不上圖）；點檔 smoke_free_places_points 7,093 點，面檔 smoke_free_places_areas 只有臺北市（1,692 面部件＋159 線部件）", note: "縣市端涵蓋不齊、筆數待定（目前 ROAD_POLICY=none，路段與路口描述不上圖）；北市 KML 資料來源有 595 筆『尚待確認』；位置由地址推估者 popup 標示。" },
    dataClass: "B", source: [
      { kind: "pmtiles", sourceId: "smoke-free-places", url: "./harm_reduction/smoke_free_places_areas_20261201.pmtiles", sourceLayer: "smoke_free_places_areas", minzoom: 8, maxzoom: 15 },
      { kind: "pmtiles", sourceId: "smoke-free-places-points", url: "./harm_reduction/smoke_free_places_points_20261204.pmtiles", sourceLayer: "smoke_free_places", minzoom: 4, maxzoom: 14 },
    ],
    legend: "smokeFreePlaces", popup: "smokeFreePlaces", params: { count: 5, kinds: ["select", "multiSelect", "multiSelect", "slider", "slider"] },
    description: "禁菸場所（公園綠地、超商與咖啡廳、交通場站、學校周邊等）：臺北市衛生局完整名單加縣市端已公開名單，縣市端涵蓋不齊；只有臺北市有面，可切換點／面。",
    topics: ["菸害防制", "禁菸", "公共空間", "衛生局", "國健署"],
  },
  designatedSmokingAreas: {
    key: "designatedSmokingAreas", country: "TW", section: { theme: "醫療 Medical", group: "減害服務 Harm Reduction" }, ...layerName({ zh: "指定吸菸區", alt: "Designated Smoking Areas" }), expandable: true,
    color: ATLAS_LAYER_COLORS.designatedSmokingAreas, icon: Cigarette,
    upstream: { status: "verified", datasets: [{ datasetId: "designated_smoking_areas", confidence: "HIGH" }], processing: "analytics poi/designated_smoking_areas：臺北市衛生局 177504（2026-11-24）267 處；不收照片連結、管理單位電話", note: "只有臺北市；位置資訊僅供參考，實際以現場公告及標示為準。與禁菸場所意思相反，另列一層。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "designated-smoking-areas", url: "./harm_reduction/designated_smoking_areas_20261124.pmtiles", sourceLayer: "designated_smoking_areas", minzoom: 4, maxzoom: 14 },
    legend: "designatedSmokingAreas", popup: "designatedSmokingAreas", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "臺北市公告的指定吸菸區 267 處（戶外開放式、戶外負壓式、室內吸菸室）；只有臺北市。",
    topics: ["菸害防制", "吸菸區", "臺北市", "衛生局"],
  },
  cupRecyclePoints: {
    key: "cupRecyclePoints", country: "TW", section: { theme: "廢棄物 Waste", group: "投放點" }, ...layerName({ zh: "空杯回收點", alt: "Beverage Cup Recycling Points" }), expandable: true,
    color: ATLAS_LAYER_COLORS.cupRecyclePoints, icon: Coffee,
    upstream: { status: "verified", datasets: [{ datasetId: "cup_recycle_points", confidence: "HIGH" }], processing: "analytics waste_management/cup_recycle_points：臺北市環保局 178764（2026-11-26）1,392 點、191 品牌；手機號碼與公司名稱欄不收", note: "只有臺北市；2 筆來源地址縣市誤寫、座標在基隆；是飲料空杯回收，不是一般資源回收點。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "cup-recycle-points", url: "./environment/cup_recycle_points_20261126.pmtiles", sourceLayer: "cup_recycle_points", minzoom: 4, maxzoom: 14 },
    legend: "cupRecyclePoints", popup: "cupRecyclePoints", params: { count: 2, kinds: ["slider", "slider"] },
    description: "臺北市飲料店與超商的飲料空杯回收點 1,392 處（191 個品牌）；只有臺北市。",
    topics: ["資源回收", "空杯", "飲料杯", "臺北市", "環保局"],
  },
  laborInsuranceOffices: {
    key: "laborInsuranceOffices", country: "TW", section: { theme: "基礎建設 Infrastructure", group: "郵政與便民 Postal & Services" }, ...layerName({ zh: "勞保局辦事處", alt: "Bureau of Labor Insurance Offices" }), expandable: true,
    color: ATLAS_LAYER_COLORS.laborInsuranceOffices, icon: ShieldCheck,
    upstream: { status: "verified", datasets: [{ datasetId: "labor_insurance_offices", confidence: "HIGH" }], processing: "analytics civic_facilities/labor_insurance_offices：勞保局 6061（2026-06-25）24 處，含金門、馬祖", note: "櫃台與電話服務時間照來源，不代表當日是否營業。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "labor-insurance-offices", url: "./civic_facilities/labor_insurance_offices_20260625.pmtiles", sourceLayer: "labor_insurance_offices", minzoom: 4, maxzoom: 14 },
    legend: "laborInsuranceOffices", popup: "laborInsuranceOffices", params: { count: 2, kinds: ["slider", "slider"] },
    description: "勞動部勞工保險局辦事處 24 處（含金門、馬祖），附櫃台與電話服務時間。",
    topics: ["勞保", "勞工保險局", "便民據點", "勞動部"],
  },
  employmentServiceSites: {
    key: "employmentServiceSites", country: "TW", section: { theme: "基礎建設 Infrastructure", group: "郵政與便民 Postal & Services" }, ...layerName({ zh: "就業服務據點", alt: "Employment Service Sites" }), expandable: true,
    color: ATLAS_LAYER_COLORS.employmentServiceSites, icon: Briefcase,
    upstream: { status: "verified", datasets: [{ datasetId: "employment_service_sites", confidence: "HIGH" }], processing: "analytics civic_facilities/employment_service_sites：勞發署 24562（115 年 10 月版）397 列，387 點上圖（341 門牌、44 路段內插、2 Google 門牌）、10 列無座標未上圖", note: "同址多據點共用座標、不做 jitter（6 組地址重複），popup 列出同址其他據點。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "employment-service-sites", url: "./civic_facilities/employment_service_sites_20261202.pmtiles", sourceLayer: "employment_service_sites", minzoom: 4, maxzoom: 14 },
    legend: "employmentServiceSites", popup: "employmentServiceSites", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "勞動部勞動力發展署就業服務據點 387 處（分署、就業中心、就業服務站、服務台等）。",
    topics: ["就業服務", "勞發署", "就業中心", "便民據點"],
  },
  taxOffices: {
    key: "taxOffices", country: "TW", section: { theme: "基礎建設 Infrastructure", group: "郵政與便民 Postal & Services" }, ...layerName({ zh: "稅務機關", alt: "Tax Offices" }), expandable: true,
    color: ATLAS_LAYER_COLORS.taxOffices, icon: Receipt,
    upstream: { status: "verified", datasets: [{ datasetId: "tax_offices", confidence: "MED" }], processing: "analytics civic_facilities/tax_offices：國稅局五局 94 處（38110/29219/30106/29248/29006）＋7 縣市地方稅務機關 66 處（北市 121966、新北 123103、桃園 43232、臺中 83964、臺南 79980、高雄 43894、新竹縣 109272）；160 點（來源座標 16、門牌 114、路段內插 30）", note: "地方稅務機關只有 7 縣市有開放名冊；臺南 9 個設在地政事務所、區公所、監理站的稅務櫃臺不重複收；總處與分處同址者共用座標；行動電話、電子信箱不收。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "tax-offices", url: "./civic_facilities/tax_offices_20261201.pmtiles", sourceLayer: "tax_offices", minzoom: 4, maxzoom: 14 },
    legend: "taxOffices", popup: "taxOffices", params: { count: 4, kinds: ["multiSelect", "multiSelect", "slider", "slider"] },
    description: "國稅局（五局）與臺北、新北、桃園、臺中、臺南、高雄、新竹縣地方稅務機關共 160 處；其他縣市沒有地方稅務機關名冊。",
    topics: ["稅務", "國稅局", "稅捐稽徵處", "報稅", "便民據點"],
  },
  // ── 台灣圖層延伸 B7（2026-11-21）──
  // 台灣圖層補洞第一批（2026-12-23）
  pollutionPetitionHotspots: {
    key: "pollutionPetitionHotspots", country: "TW", section: { theme: "環境氣候 Environment", group: "環境污染" }, ...layerName({ zh: "公害陳情熱區", alt: "Pollution Complaint Hotspots" }), expandable: true,
    color: ATLAS_LAYER_COLORS.pollutionPetitionHotspots, icon: MessageSquareWarning,
    upstream: { status: "verified", datasets: [{ datasetId: "pollution_petition_hotspots", confidence: "HIGH" }], processing: "analytics pipelines/shared/tw_layer_fill/build.py pollution_petition_hotspots：data.gov.tw 6392（2026-12-23 下載）正規化後切 PMTiles" },
    dataClass: "B", source: [
      { kind: "pmtiles", sourceId: "pollution-petition-hotspots", url: "./environment/pollution_petition_hotspots_20261223.pmtiles", sourceLayer: "pollution_petition_hotspots", minzoom: 6, maxzoom: 13 },
      { kind: "pmtiles", sourceId: "pollution-petition-hotspots-points", url: "./environment/pollution_petition_hotspots_20261223_points.pmtiles", sourceLayer: "pollution_petition_hotspots_points", minzoom: 4, maxzoom: 12 },
    ],
    legend: "pollutionPetitionHotspots", popup: "pollutionPetitionHotspots", params: { count: 4, kinds: ["select", "select", "slider", "slider"] },
    description: "環境部公害陳情熱區：陳情比率較高的 500 公尺網格，可切換 2024 上半年到 2026 年 11 月。",
    topics: ["公害陳情", "污染", "環境部"],
  },
  airQualityZones: {
    key: "airQualityZones", country: "TW", section: { theme: "環境氣候 Environment", group: "空品" }, ...layerName({ zh: "空氣品質區", alt: "Air Quality Zones" }), expandable: true,
    color: ATLAS_LAYER_COLORS.airQualityZones, icon: Wind,
    upstream: { status: "verified", datasets: [{ datasetId: "air_quality_zones", confidence: "HIGH" }], processing: "analytics pipelines/shared/tw_layer_fill/build.py air_quality_zones：data.gov.tw 6380（2026-12-23 下載）正規化後切 PMTiles" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "air-quality-zones", url: "./environment/air_quality_zones_20261223.pmtiles", sourceLayer: "air_quality_zones", minzoom: 4, maxzoom: 11 },
    legend: "airQualityZones", popup: "airQualityZones", params: { count: 2, kinds: ["multiSelect", "slider"] },
    description: "環境部把台灣分成 7 個空氣品質區，空品預報與管制以此為單位。",
    topics: ["空氣品質", "空品區", "環境部"],
  },
  airPollutionControlZones: {
    key: "airPollutionControlZones", country: "TW", section: { theme: "環境氣候 Environment", group: "空品" }, ...layerName({ zh: "空氣污染防制區等級", alt: "Air Pollution Control Zone Classes" }), expandable: true,
    color: ATLAS_LAYER_COLORS.airPollutionControlZones, icon: Wind,
    upstream: { status: "verified", datasets: [{ datasetId: "air_pollution_control_zones", confidence: "HIGH" }], processing: "analytics pipelines/shared/tw_layer_fill/build.py air_pollution_control_zones：data.gov.tw 6379（2026-12-23 下載）正規化後切 PMTiles" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "air-pollution-control-zones", url: "./environment/air_pollution_control_zones_20261223.pmtiles", sourceLayer: "air_pollution_control_zones", minzoom: 4, maxzoom: 11 },
    legend: "airPollutionControlZones", popup: "airPollutionControlZones", params: { count: 2, kinds: ["select", "slider"] },
    description: "各縣市細懸浮微粒、懸浮微粒、臭氧的空氣污染防制區等級（二級＝符合標準、三級＝未符合）。",
    topics: ["空氣污染", "防制區", "PM2.5", "環境部"],
  },
  nationalParkHazardSpots: {
    key: "nationalParkHazardSpots", country: "TW", section: { theme: "災害 Hazard", group: "山域事故 Mountain Rescue" }, ...layerName({ zh: "國家公園危險地點", alt: "National Park Hazard Spots" }), expandable: true,
    color: ATLAS_LAYER_COLORS.nationalParkHazardSpots, icon: AlertTriangle,
    upstream: { status: "verified", datasets: [{ datasetId: "national_park_hazard_spots", confidence: "HIGH" }], processing: "analytics pipelines/shared/tw_layer_fill/build.py national_park_hazard_spots：data.gov.tw 169663（2026-12-23 下載）正規化後切 PMTiles" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "national-park-hazard-spots", url: "./hazards/national_park_hazard_spots_20261223.pmtiles", sourceLayer: "national_park_hazard_spots", minzoom: 6, maxzoom: 13 },
    legend: "nationalParkHazardSpots", popup: "nationalParkHazardSpots", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "玉山與陽明山國家公園公布的危險地點 227 處，含崩塌落石路段、急流與硫氣噴孔。",
    topics: ["國家公園", "登山安全", "玉山", "陽明山"],
  },
  publicArtworks: {
    key: "publicArtworks", country: "TW", section: { theme: "文化 Culture", group: "設施 Facilities" }, ...layerName({ zh: "公共藝術作品", alt: "Public Artworks" }), expandable: true,
    color: ATLAS_LAYER_COLORS.publicArtworks, icon: Brush,
    upstream: { status: "verified", datasets: [{ datasetId: "public_artworks", confidence: "HIGH" }], processing: "analytics pipelines/shared/tw_layer_fill/build.py public_artworks：data.gov.tw 6219（2026-12-23 下載）正規化後切 PMTiles" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "public-artworks", url: "./culture/public_artworks_20261223.pmtiles", sourceLayer: "public_artworks", minzoom: 5, maxzoom: 14 },
    legend: "publicArtworks", popup: "publicArtworks", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "文化部公共藝術作品 6,179 件，可依學校、機關、交通建設等場域篩選。",
    topics: ["公共藝術", "文化部", "藝術"],
  },
  indigenousReservedLand: {
    key: "indigenousReservedLand", country: "TW", section: { theme: "原民與農村 Indigenous & Rural", group: "原住民族 Indigenous Peoples" }, ...layerName({ zh: "原住民保留地範圍", alt: "Indigenous Reserved Land" }), expandable: true,
    color: ATLAS_LAYER_COLORS.indigenousReservedLand, icon: LandPlot,
    upstream: { status: "verified", datasets: [{ datasetId: "indigenous_reserved_land", confidence: "HIGH" }], processing: "analytics pipelines/shared/tw_layer_fill/build.py indigenous_reserved_land：data.gov.tw 33685（2026-12-23 下載）正規化後切 PMTiles" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "indigenous-reserved-land", url: "./indigenous_rural/indigenous_reserved_land_20261223.pmtiles", sourceLayer: "indigenous_reserved_land", minzoom: 5, maxzoom: 13 },
    legend: "indigenousReservedLand", popup: "indigenousReservedLand", params: { count: 1, kinds: ["slider"] },
    description: "原住民族委員會公布的原住民保留地範圍，依地段彙整 1,117 個範圍。",
    topics: ["原住民族", "保留地", "土地", "原民會"],
  },
  indigenousTraditionalTerritory: {
    key: "indigenousTraditionalTerritory", country: "TW", section: { theme: "原民與農村 Indigenous & Rural", group: "原住民族 Indigenous Peoples" }, ...layerName({ zh: "原住民族傳統領域", alt: "Indigenous Traditional Territories" }), expandable: true,
    color: ATLAS_LAYER_COLORS.indigenousTraditionalTerritory, icon: LandPlot,
    upstream: { status: "verified", datasets: [{ datasetId: "indigenous_traditional_territory", confidence: "HIGH" }], processing: "analytics pipelines/shared/tw_layer_fill/build_territory.py：原民會公告附件（SHP、PDF 範圍圖對位）與 data.gov.tw 45350 調查 KML（2026-12-23 下載）切 PMTiles" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "indigenous-traditional-territory", url: "./indigenous_rural/indigenous_traditional_territory_20261223.pmtiles", sourceLayer: "indigenous_traditional_territory", minzoom: 5, maxzoom: 13 },
    legend: "indigenousTraditionalTerritory", popup: "indigenousTraditionalTerritory", params: { count: 2, kinds: ["select", "slider"] },
    description: "原民會公告的 6 處傳統領域、被撤銷的邵族公告，以及 397 個早年調查範圍（未公告）。",
    topics: ["原住民族", "傳統領域", "部落", "土地", "原民會"],
  },
  coolingSpots: {
    key: "coolingSpots", country: "TW", section: { theme: "基礎建設 Infrastructure", group: "公共生活 Public Life" }, ...layerName({ zh: "涼適點", alt: "Cooling Spots" }), expandable: true,
    color: ATLAS_LAYER_COLORS.coolingSpots, icon: Snowflake,
    upstream: { status: "verified", datasets: [{ datasetId: "cooling_spots", confidence: "HIGH" }], processing: "analytics pipelines/shared/tw_layer_fill/build.py cooling_spots：data.gov.tw 177893（2026-12-23 下載）正規化後切 PMTiles" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "cooling-spots", url: "./environment/cooling_spots_20261223.pmtiles", sourceLayer: "cooling_spots", minzoom: 5, maxzoom: 14 },
    legend: "coolingSpots", popup: "coolingSpots", params: { count: 4, kinds: ["multiSelect", "palette", "slider", "slider"] },
    description: "環境部 Cool map 涼適點 11,939 處：公有場館、合作店家與戶外遮蔭空間。",
    topics: ["高溫", "避暑", "涼適點", "環境部"],
  },
  hakkaSites: {
    key: "hakkaSites", country: "TW", section: { theme: "原民與農村 Indigenous & Rural", group: "客家 Hakka" }, ...layerName({ zh: "客庄景點", alt: "Hakka Village Attractions" }), expandable: true,
    color: ATLAS_LAYER_COLORS.hakkaSites, icon: Castle,
    upstream: { status: "verified", datasets: [{ datasetId: "hakka_sites", confidence: "HIGH" }], processing: "analytics pipelines/shared/tw_layer_fill/build.py hakka_sites：data.gov.tw 162963（2026-12-23 下載）正規化後切 PMTiles" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "hakka-sites", url: "./indigenous_rural/hakka_sites_20261223.pmtiles", sourceLayer: "hakka_sites", minzoom: 5, maxzoom: 13 },
    legend: "hakkaSites", popup: "hakkaSites", params: { count: 2, kinds: ["slider", "slider"] },
    description: "客家委員會整理的客庄旅遊景點與店家 128 處（歷史資料）。",
    topics: ["客家", "客庄", "景點", "客委會"],
  },
  lifeJacketStations: {
    key: "lifeJacketStations", country: "TW", section: { theme: "運動休閒 Sports & Leisure", group: "水域遊憩 Water Recreation" }, ...layerName({ zh: "救生衣借用站", alt: "Life Jacket Loan Stations" }), expandable: true,
    color: ATLAS_LAYER_COLORS.lifeJacketStations, icon: Anchor,
    upstream: { status: "verified", datasets: [{ datasetId: "life_jacket_stations", confidence: "HIGH" }], processing: "analytics pipelines/shared/tw_layer_fill/build.py life_jacket_stations：data.gov.tw 157575（2026-12-23 下載）正規化後切 PMTiles" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "life-jacket-stations", url: "./marine/life_jacket_stations_20261223.pmtiles", sourceLayer: "life_jacket_stations", minzoom: 5, maxzoom: 13 },
    legend: "lifeJacketStations", popup: "lifeJacketStations", params: { count: 2, kinds: ["slider", "slider"] },
    description: "海巡署安檢所等 60 處救生衣借用站與可借件數。",
    topics: ["救生衣", "海巡署", "水域安全", "釣魚"],
  },
  groundwaterRechargeZones: {
    key: "groundwaterRechargeZones", country: "TW", section: { theme: "水資源 Water", group: "水庫與地下水 Reservoirs & Groundwater" }, ...layerName({ zh: "地下水補注地質敏感區", alt: "Groundwater Recharge Sensitive Zones" }), expandable: true,
    color: ATLAS_LAYER_COLORS.groundwaterRechargeZones, icon: Droplets,
    upstream: { status: "verified", datasets: [{ datasetId: "groundwater_recharge_zones", confidence: "HIGH" }], processing: "analytics pipelines/shared/tw_layer_fill/build.py groundwater_recharge_zones：data.gov.tw 27744（2026-12-23 下載）正規化後切 PMTiles" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "groundwater-recharge-zones", url: "./geo/groundwater_recharge_zones_20261223.pmtiles", sourceLayer: "groundwater_recharge_zones", minzoom: 5, maxzoom: 13 },
    legend: "groundwaterRechargeZones", popup: "groundwaterRechargeZones", params: { count: 1, kinds: ["slider"] },
    description: "地質法公告的 6 處地下水補注地質敏感區，雨水與河水由這些地方滲入地下。",
    topics: ["地下水", "地質敏感區", "補注區", "地調所"],
  },
  geologicalHeritageZones: {
    key: "geologicalHeritageZones", country: "TW", section: { theme: "自然保育 Conservation", group: "保護區 Protected Areas" }, ...layerName({ zh: "地質遺跡地質敏感區", alt: "Geological Heritage Zones" }), expandable: true,
    color: ATLAS_LAYER_COLORS.geologicalHeritageZones, icon: Mountain,
    upstream: { status: "verified", datasets: [{ datasetId: "geological_heritage_zones", confidence: "HIGH" }], processing: "analytics pipelines/shared/tw_layer_fill/build.py geological_heritage_zones：data.gov.tw 27744（2026-12-23 下載）正規化後切 PMTiles" },
    dataClass: "B", source: [
      { kind: "pmtiles", sourceId: "geological-heritage-zones", url: "./geo/geological_heritage_zones_20261223.pmtiles", sourceLayer: "geological_heritage_zones", minzoom: 5, maxzoom: 13 },
      { kind: "pmtiles", sourceId: "geological-heritage-zones-points", url: "./geo/geological_heritage_zones_20261223_points.pmtiles", sourceLayer: "geological_heritage_zones_points", minzoom: 4, maxzoom: 12 },
    ],
    legend: "geologicalHeritageZones", popup: "geologicalHeritageZones", params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "地質法公告的 19 處地質遺跡，例如大華壺穴、桶盤嶼玄武岩、小野柳濁流岩。",
    topics: ["地質", "地質遺跡", "玄武岩", "壺穴", "地調所"],
  },
  // 台灣圖層補洞第二批（2026-12-23）
  volcanoHazardPotential: {
    key: "volcanoHazardPotential", country: "TW", section: { theme: "災害 Hazard", group: "地震 / 斷層" }, ...layerName({ zh: "火山災害潛勢", alt: "Volcanic Hazard Potential" }), expandable: true,
    color: ATLAS_LAYER_COLORS.volcanoHazardPotential, icon: Mountain,
    upstream: { status: "verified", datasets: [{ datasetId: "volcano_hazard_potential", confidence: "HIGH" }], processing: "analytics pipelines/shared/tw_layer_fill/build2.py：data.gov.tw 162529（2026-12-23 下載）正規化後切 PMTiles" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "volcano-hazard-potential", url: "./hazards/volcano_hazard_potential_20261223.pmtiles", sourceLayer: "volcano_hazard_potential", minzoom: 6, maxzoom: 14 },
    legend: "volcanoHazardPotential", popup: "volcanoHazardPotential", params: { count: 2, kinds: ["select", "slider"] },
    description: "大屯火山群 7 座與龜山島，假設噴發時熔岩流、火山碎屑流、火山灰等可能到達的範圍。",
    topics: ["火山", "大屯火山", "龜山島", "火山灰", "地調所"],
  },
  nationalParkZoning: {
    key: "nationalParkZoning", country: "TW", section: { theme: "自然保育 Conservation", group: "保護區 Protected Areas" }, ...layerName({ zh: "國家公園使用分區", alt: "National Park Zoning" }), expandable: true,
    color: ATLAS_LAYER_COLORS.nationalParkZoning, icon: Trees,
    upstream: { status: "verified", datasets: [{ datasetId: "national_park_zoning", confidence: "HIGH" }], processing: "analytics pipelines/shared/tw_layer_fill/build2.py：data.gov.tw 174421（2026-12-23 下載）正規化後切 PMTiles" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "national-park-zoning", url: "./geo/national_park_zoning_20261223.pmtiles", sourceLayer: "national_park_zoning", minzoom: 5, maxzoom: 14 },
    legend: "nationalParkZoning", popup: "nationalParkZoning", params: { count: 2, kinds: ["multiSelect", "slider"] },
    description: "9 座國家公園與壽山國家自然公園的使用分區：生態保護區、特別景觀區、史蹟保存區、遊憩區、一般管制區。",
    topics: ["國家公園", "使用分區", "生態保護區", "登山"],
  },
  feederHostingCapacity: {
    key: "feederHostingCapacity", country: "TW", section: { theme: "能源 Energy", group: "電力 · 電網" }, ...layerName({ zh: "饋線可併網容量", alt: "Feeder Hosting Capacity" }), expandable: true,
    color: ATLAS_LAYER_COLORS.feederHostingCapacity, icon: PlugZap,
    upstream: { status: "verified", datasets: [{ datasetId: "feeder_hosting_capacity", confidence: "HIGH" }], processing: "analytics pipelines/shared/tw_layer_fill/build2.py：data.gov.tw 161874（2026-12-23 下載）正規化後切 PMTiles" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "feeder-hosting-capacity", url: "./energy/feeder_hosting_capacity_20261223.pmtiles", sourceLayer: "feeder_hosting_capacity", minzoom: 6, maxzoom: 12 },
    legend: "feederHostingCapacity", popup: "feederHostingCapacity", params: { count: 2, kinds: ["multiSelect", "slider"] },
    description: "台電配電線路還能接多少再生能源：每格是格內變壓器所屬饋線的可併網容量中位數。",
    topics: ["台電", "饋線", "再生能源", "太陽光電", "併網"],
  },
  trafficSignalsMultiCity: {
    key: "trafficSignalsMultiCity", country: "TW", section: { theme: "交通 Move", group: "路網結構 Network Structures" }, ...layerName({ zh: "交通號誌（臺南、臺北、澎湖）", alt: "Traffic Signals (Tainan, Taipei, Penghu)" }), expandable: true,
    color: ATLAS_LAYER_COLORS.trafficSignalsMultiCity, icon: TrafficCone,
    upstream: { status: "verified", datasets: [{ datasetId: "traffic_signals_multi", confidence: "HIGH" }], processing: "analytics pipelines/shared/tw_layer_fill/build2.py：data.gov.tw 137239、121890、113153（2026-12-23 下載）正規化後切 PMTiles" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "traffic-signals-multi", url: "./road/traffic_signals_multi_20261223.pmtiles", sourceLayer: "traffic_signals_multi", minzoom: 5, maxzoom: 14 },
    legend: "trafficSignalsMultiCity", popup: "trafficSignalsMultiCity", params: { count: 4, kinds: ["multiSelect", "palette", "slider", "slider"] },
    description: "臺南、臺北、澎湖公開的交通號誌位置 24,464 點。",
    topics: ["號誌", "紅綠燈", "路口", "交通"],
  },
  coastOilSensitivity: {
    key: "coastOilSensitivity", country: "TW", section: { theme: "海洋 Marine", group: "海域環境 Marine Environment" }, ...layerName({ zh: "海岸油污敏感指標", alt: "Coastal Oil Spill Sensitivity (ESI)" }), expandable: true,
    color: ATLAS_LAYER_COLORS.coastOilSensitivity, icon: Waves,
    upstream: { status: "verified", datasets: [{ datasetId: "coast_esi", confidence: "HIGH" }], processing: "analytics pipelines/shared/tw_layer_fill/build2.py：海洋委員會海洋保育署（2026-12-23 下載）正規化後切 PMTiles" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "coast-esi", url: "./marine/coast_esi_20261223.pmtiles", sourceLayer: "coast_esi", minzoom: 5, maxzoom: 13 },
    legend: "coastOilSensitivity", popup: "coastOilSensitivity", params: { count: 2, kinds: ["multiSelect", "slider"] },
    description: "本島海岸線的油污敏感等級 2,496 段，數字越大代表油污越難清除、生態越敏感。",
    topics: ["海岸", "油污", "ESI", "海保署"],
  },
  irrigationWaterQuality: {
    key: "irrigationWaterQuality", country: "TW", section: { theme: "水資源 Water", group: "水利設施 Water Facilities" }, ...layerName({ zh: "灌溉水質監測點", alt: "Irrigation Water Quality" }), expandable: true,
    color: ATLAS_LAYER_COLORS.irrigationWaterQuality, icon: Droplet,
    upstream: { status: "verified", datasets: [{ datasetId: "irrigation_water_quality", confidence: "HIGH" }], processing: "analytics pipelines/shared/tw_layer_fill/build2.py：農業部（2026-12-23 下載）正規化後切 PMTiles" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "irrigation-water-quality", url: "./water_resources/irrigation_water_quality_20261223.pmtiles", sourceLayer: "irrigation_water_quality", minzoom: 5, maxzoom: 13 },
    legend: "irrigationWaterQuality", popup: "irrigationWaterQuality", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "農業部灌溉水質監測點 2,366 處，依最近一次電導度上色，點選看酸鹼值與水溫。",
    topics: ["灌溉", "水質", "農業", "電導度"],
  },
  droughtWells: {
    key: "droughtWells", country: "TW", section: { theme: "水資源 Water", group: "水庫與地下水 Reservoirs & Groundwater" }, ...layerName({ zh: "公有抗旱井", alt: "Public Drought Wells" }), expandable: true,
    color: ATLAS_LAYER_COLORS.droughtWells, icon: Droplets,
    upstream: { status: "verified", datasets: [{ datasetId: "drought_wells", confidence: "HIGH" }], processing: "analytics pipelines/shared/tw_layer_fill/build2.py：經濟部水利署（2026-12-23 下載）正規化後切 PMTiles" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "drought-wells", url: "./water_resources/drought_wells_20261223.pmtiles", sourceLayer: "drought_wells", minzoom: 5, maxzoom: 13 },
    legend: "droughtWells", popup: "droughtWells", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "台水、水利署與縣市政府的抗旱備援水井 1,192 口，依井深上色。",
    topics: ["抗旱", "水井", "地下水", "水利署"],
  },
  legislativeDistricts11: {
    key: "legislativeDistricts11", country: "TW", section: { theme: "政治 Politics", group: "選舉" }, ...layerName({ zh: "立委選舉區（第 11 屆）", alt: "Legislative Districts (11th)" }), expandable: true,
    color: ATLAS_LAYER_COLORS.legislativeDistricts11, icon: Vote,
    upstream: { status: "verified", datasets: [{ datasetId: "legislative_districts_11", confidence: "HIGH" }], processing: "analytics pipelines/shared/tw_layer_fill/build2.py：data.gov.tw 170247（2026-12-23 下載）正規化後切 PMTiles" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "legislative-districts-11", url: "./geo/legislative_districts_11_20261223.pmtiles", sourceLayer: "legislative_districts_11", minzoom: 5, maxzoom: 13 },
    legend: "legislativeDistricts11", popup: "legislativeDistricts11", params: { count: 1, kinds: ["slider"] },
    description: "第 11 屆區域立法委員 73 個選舉區的範圍，點選看包含哪些鄉鎮市區。",
    topics: ["立委", "選舉區", "選舉", "中選會"],
  },
  eastScreenlineTraffic: {
    key: "eastScreenlineTraffic", country: "TW", section: { theme: "交通 Move", group: "道路設施 Road Facilities" }, ...layerName({ zh: "東部公路車流量調查點", alt: "Eastern Highway Traffic Counts" }), expandable: true,
    color: ATLAS_LAYER_COLORS.eastScreenlineTraffic, icon: Gauge,
    upstream: { status: "verified", datasets: [{ datasetId: "screenline_traffic", confidence: "HIGH" }], processing: "analytics pipelines/shared/tw_layer_fill/build2.py：data.gov.tw 167694（2026-12-23 下載）正規化後切 PMTiles" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "screenline-traffic", url: "./road/screenline_traffic_20261223.pmtiles", sourceLayer: "screenline_traffic", minzoom: 5, maxzoom: 12 },
    legend: "eastScreenlineTraffic", popup: "eastScreenlineTraffic", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "宜蘭、花蓮、臺東與通往東部的公路 66 個調查點，平日與假日一天的車流量。",
    topics: ["車流量", "公路", "蘇花", "交通調查"],
  },
  disusedRailways: {
    key: "disusedRailways", country: "TW", section: { theme: "交通 Move", group: "路網" }, ...layerName({ zh: "廢棄與停用鐵道", alt: "Disused & Abandoned Railways" }), expandable: true,
    color: ATLAS_LAYER_COLORS.disusedRailways, icon: TrainTrack,
    upstream: { status: "verified", datasets: [{ datasetId: "disused_railways", confidence: "HIGH" }], processing: "analytics pipelines/shared/tw_layer_fill/build2.py：OpenStreetMap 貢獻者（2026-12-23 下載）正規化後切 PMTiles" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "disused-railways", url: "./rail/disused_railways_20261223.pmtiles", sourceLayer: "disused_railways", minzoom: 6, maxzoom: 14 },
    legend: "disusedRailways", popup: "disusedRailways", params: { count: 2, kinds: ["multiSelect", "slider"] },
    description: "糖鐵、林鐵與改線後的鐵道舊線，約 1,376 公里，許多已改成自行車道。",
    topics: ["鐵道", "糖鐵", "林鐵", "舊鐵道", "自行車道"],
  },
  hakkaLivingSchools: {
    key: "hakkaLivingSchools", country: "TW", section: { theme: "原民與農村 Indigenous & Rural", group: "客家 Hakka" }, ...layerName({ zh: "客語生活學校", alt: "Hakka Living Schools" }), expandable: true,
    color: ATLAS_LAYER_COLORS.hakkaLivingSchools, icon: School,
    upstream: { status: "verified", datasets: [{ datasetId: "hakka_living_schools", confidence: "MED" }], processing: "analytics demographics/hakka_living_schools 162475：客委會 4,766 列（學校×年度，105–114 年度）正規化校名後合併為 822 校，依地址定位（離線 671＋Google 44）715 校上圖，107 校無法定位未上圖", note: "位置依地址推定，不是官方座標；另有 107 筆（校）地址無法定位、未上圖。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "hakka-living-schools", url: "./indigenous_rural/hakka_living_schools_v1.pmtiles", sourceLayer: "hakka_living_schools", minzoom: 4, maxzoom: 14 },
    legend: "hakkaLivingSchools", popup: "hakkaLivingSchools", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "客委會客語生活學校 715 校（105–114 年度名單；另 107 校地址無法定位未上圖），可依學制篩選並疊在客家文化重點發展區上。",
    topics: ["客家", "客語", "學校", "客語生活學校", "客委會"],
  },
  sandGravelPlants: {
    key: "sandGravelPlants", country: "TW", section: { theme: "工商登記 Business Registry", group: "製造業" }, ...layerName({ zh: "砂石碎解洗選場", alt: "Sand & Gravel Processing Plants" }), expandable: true,
    color: ATLAS_LAYER_COLORS.sandGravelPlants, icon: Mountain,
    upstream: { status: "verified", datasets: [{ datasetId: "sand_gravel_plants", confidence: "MED" }], processing: "analytics industrial_zone/sand_gravel_plants 32708：地調礦業中心名冊 328 列，依地址定位（離線 213＋Google 30）243 處上圖，85 筆無法定位未上圖", note: "位置依地址推定，不是官方座標；另有 85 筆地址無法定位、未上圖；來源無臺北、基隆、嘉義市、澎湖、金門、連江。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "sand-gravel-plants", url: "./industrial_zone/sand_gravel_plants_v1.pmtiles", sourceLayer: "sand_gravel_plants", minzoom: 4, maxzoom: 14 },
    legend: "sandGravelPlants", popup: "sandGravelPlants", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "地調礦業中心砂石碎解洗選場 243 處（來源 328 筆，另 85 筆地址無法定位未上圖），依登記類別分色，可疊河川對照。",
    topics: ["砂石", "碎解洗選場", "礦業", "河川", "地質調查及礦業管理中心"],
  },
  countyWelfarePoints: {
    key: "countyWelfarePoints", country: "TW", section: { theme: "社福長照 Welfare", group: "公部門與民間" }, ...layerName({ zh: "縣市社福據點（關懷據點・實物銀行）", alt: "County Welfare Points (Care Stations & Food Banks)" }), expandable: true,
    color: ATLAS_LAYER_COLORS.countyWelfarePoints, icon: HeartHandshake,
    upstream: { status: "verified", datasets: [{ datasetId: "county_welfare_points", confidence: "MED" }], processing: "analytics welfare/county_welfare_points：各縣市 data.gov.tw 名冊（據點 14 縣市、實物銀行 3 縣市）3,691 處上圖（來源座標 1,113、離線 2,347、Google 231），373 筆無法定位未上圖；不收電話與負責人", note: "未涵蓋縣市畫斜線；另有 373 筆地址無法定位、未上圖；與社福服務中心（157 處）不同。" },
    dataClass: "B", source: [
      { kind: "pmtiles", sourceId: "county-welfare-points-uncovered", url: "./base_map/county_boundary.pmtiles", sourceLayer: "county_boundary", minzoom: 0, maxzoom: 14 },
      { kind: "pmtiles", sourceId: "county-welfare-points", url: "./welfare/county_welfare_points_v1.pmtiles", sourceLayer: "county_welfare_points", minzoom: 4, maxzoom: 14 },
    ],
    legend: "countyWelfarePoints", popup: "countyWelfarePoints", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "各縣市政府公開的社區照顧關懷據點與實物銀行 3,691 處（另 373 筆地址無法定位未上圖）；沒有名冊的縣市畫斜線。不同於社福服務中心。",
    topics: ["社福", "社區照顧關懷據點", "實物銀行", "長照", "縣市政府"],
  },
  evMotorcycleCharging: {
    key: "evMotorcycleCharging", country: "TW", section: { theme: "能源 Energy", group: "充電與換電站 EV Charging & Battery Swap" }, ...layerName({ zh: "電動機車充換電站（縣市環保局）", alt: "E-scooter Charging & Swap Stations (County EPA Lists)" }), expandable: true,
    color: ATLAS_LAYER_COLORS.evMotorcycleCharging, icon: Motorbike,
    upstream: { status: "verified", datasets: [{ datasetId: "ev_motorcycle_charging", confidence: "MED" }], processing: "analytics energy/ev_motorcycle_charging：13 縣市環保局名冊 4,464 處上圖（來源座標 1,950、離線 2,347、Google 167），205 筆無法定位未上圖；桃園經緯度互換已修", note: "未涵蓋縣市畫斜線；另有 205 筆地址無法定位、未上圖；與電動車充電站（TDX，汽車為主）、電動機車換電站（中油／台電）不同。" },
    dataClass: "B", source: [
      { kind: "pmtiles", sourceId: "ev-motorcycle-charging-uncovered", url: "./base_map/county_boundary.pmtiles", sourceLayer: "county_boundary", minzoom: 0, maxzoom: 14 },
      { kind: "pmtiles", sourceId: "ev-motorcycle-charging", url: "./energy/ev_motorcycle_charging_v1.pmtiles", sourceLayer: "ev_motorcycle_charging", minzoom: 4, maxzoom: 14 },
    ],
    legend: "evMotorcycleCharging", popup: "evMotorcycleCharging", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "縣市環保局的電動機車充電站與換電站名冊 4,464 處（13 縣市完整名冊；另 205 筆地址無法定位未上圖），無名冊縣市畫斜線。機車專用，不同於汽車為主的電動車充電站。",
    topics: ["能源", "電動機車", "充電站", "換電站", "環保局", "縣市政府"],
  },
  countyStreetlights: {
    key: "countyStreetlights", country: "TW", section: { theme: "基礎建設 Infrastructure", group: "公共生活 Public Life" }, ...layerName({ zh: "縣市路燈點位", alt: "County Streetlight Points" }), expandable: true,
    color: ATLAS_LAYER_COLORS.countyStreetlights, icon: Lightbulb,
    upstream: { status: "verified", datasets: [{ datasetId: "county_streetlights", confidence: "MED" }], processing: "analytics infrastructure/county_streetlights：各縣市 data.gov.tw 路燈清冊 951,143 點（全為來源座標）；網格檔 0.01° 方格 4,363 格（z4–11）、逐點檔 z12–14；高雄只有公園處管養 35 區、彰化只有省道、桃園只有中壢區公所", note: "未涵蓋縣市畫斜線、部分涵蓋縣市寫在圖例；LED 依燈具類型欄判讀，不是台電契約戶 LED 用電占比（縣市路燈 LED 化）。" },
    dataClass: "B", source: [
      { kind: "pmtiles", sourceId: "county-streetlights-uncovered", url: "./base_map/county_boundary.pmtiles", sourceLayer: "county_boundary", minzoom: 0, maxzoom: 14 },
      { kind: "pmtiles", sourceId: "county-streetlights-grid", url: "./civic_facilities/county_streetlights_grid_v1.pmtiles", sourceLayer: "county_streetlights_grid", minzoom: 4, maxzoom: 11 },
      { kind: "pmtiles", sourceId: "county-streetlights", url: "./civic_facilities/county_streetlights_v1.pmtiles", sourceLayer: "county_streetlights", minzoom: 12, maxzoom: 14 },
    ],
    legend: "countyStreetlights", popup: "countyStreetlights", params: { count: 4, kinds: ["multiSelect", "palette", "slider", "slider"] },
    description: "各縣市政府公開的路燈點位清冊 95 萬點（臺北、新北、臺中、新竹市、嘉義市完整；高雄、彰化、桃園部分；其餘縣市畫斜線）。拉遠為 0.01° 方格點位數，放大後逐點顯示，可依燈具類型是否為 LED 篩選。",
    topics: ["路燈", "照明", "LED", "基礎建設", "縣市政府"],
  },
  fireHydrants: {
    key: "fireHydrants",
    country: "TW", section: { theme: "消防 Fire & Rescue", group: "消防據點與設備 Fire Stations & Equipment" },
    ...layerName({ zh: "消防栓", alt: "Hydrant" }),
    expandable: true,
    color: "#2196f3",
    icon: Droplet,
    upstream: {
      status: "verified",
      // analytics 2026-08-11「fire 三軌統一」(211f68a) 把 environment/fire_hydrants.md
      // 併進 fire/hydrants.md（registry id `fire.hydrants`，catalog dataset_id `hydrants`），
      // 舊檔已刪 → 此處跟著改名。下方 pmtiles 檔名／source-layer **刻意保留舊名**
      // （二進位烙印，上游重產才會變），同 c016f15 的處置。
      datasets: [{ datasetId: "hydrants", confidence: "MED" }],
      // 2026-12-23：每個地區只取一份自來水事業名冊（高雄由市消防局多版名冊改用台水），與分析倉庫 ds_fire_hydrants 同一份。
      // source-layer 沿用 fire_hydrants。
      processing: "analytics hydrants_national.csv 196,094 支（臺北自來水事業處 128639 收 30,443、台灣自來水公司 44642 收 165,651；同座標與兩家供水區交界 15 m 內重複者留一，縣市鄉鎮以座標落點為準；台水種類編碼 0–3 歸地上式、4–5 歸地下式、空碼 56 支歸其他）；mini scripts/preprocess/build-g36-safety-public.py",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "fire-hydrants",
      url: "./geo/fire_hydrants_national_v3.pmtiles",
      sourceLayer: "fire_hydrants",
      minzoom: 0,
      maxzoom: 12,
    },
    legend: "fireHydrants",
    popup: "fireHydrant",
    params: { count: 5, kinds: ["multiSelect", "slider", "palette", "slider", "slider"] },
    description: "全台消防栓點位：臺北市與新北部分區為臺北自來水事業處名冊，其餘 19 縣市為台灣自來水公司名冊；金門、連江未涵蓋（資料量大，放大時才分區載入）",
    topics: ["消防", "基礎設施"],
  },

  // G36（2026-10-31）：消防署救災資源資料庫，一個保管場所一點；品項數量多為 0，popup 只列數量 > 0 的品項
  disasterResourceSites: {
    key: "disasterResourceSites",
    country: "TW", section: { theme: "消防 Fire & Rescue", group: "消防據點與設備 Fire Stations & Equipment" },
    ...layerName({ zh: "救災資源據點", alt: "Disaster Resource Sites" }),
    expandable: true,
    color: DISASTER_RESOURCE_HOLDER_OPTIONS[0].color,
    icon: Warehouse,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "data.gov.tw 77862（內政部消防署，下載 2026-10-31）→ mini scripts/preprocess/build-g36-safety-public.py；5,568 保管場所中 5,379 處有效座標（189 處座標為 0 或落在境外未畫）",
      note: "analytics 尚無 catalog；保管單位分類依名稱關鍵字粗分",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "disaster-resource-sites", url: "./geo/disaster_resource_sites.geojson" },
    legend: "disasterResourceSites",
    popup: "disasterResourceSites",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "消防署救災資源資料庫登錄的機具與物資保管場所（消防分隊、公所、派出所、清潔隊、學校等），popup 列出有登錄數量的品項",
    topics: ["消防", "救災", "物資", "整備"],
  },

  // ⬇ 以下 3 層皆無 OVERLAY_REGISTRY entry → dataClass D（派生機制不適用），
  //   真實來源（Supabase RPC / PMTiles factory）記在 source.note。
  fireEvents: {
    key: "fireEvents",
    country: "TW", section: { theme: "消防 Fire & Rescue", group: "事件" },
    ...layerName({ zh: "火災歷史", alt: "Fire History" }),
    expandable: true,
    color: "#ff5722",
    icon: Flame,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "fire_incidents", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useFireEventsLayer 自行接線：按年讀 CDN 靜態快照 /static-rpc/get_fire_events_by_year_<民國年>.json（原 RPC 輸出；111–113 年不會再變），餵進自建的 fire-events-src geojson source",
    },
    legend: "fireEvents",
    popup: "fireEvent",
    params: { count: 3, kinds: ["multiSelect", "palette", "slider"] },
    description: "歷史火災點位（111–113 年）：即時模式用下方長期時間條選期間或逐月播放；歷史模式照舊選年／月／日",
    topics: ["消防", "災害", "歷史"],
    longTerm: {
      kind: "event",
      // 涵蓋：get_fire_event_years 快照＝111、112、113 年（各 1.5–1.7 萬筆）；App.tsx FIRE_MAX_YEAR=113
      coverage: { start: "2022-01-01", end: "2024-12-31" },
      granularity: "month",
      data: {
        form: "periodFiles",
        files: ["/static-rpc/get_fire_events_by_year_<rocYear>.json"],
        note: "每年一檔（get_fire_events_by_year 原樣輸出）；每筆 t＝發生時間（unix 秒）、m＝月",
      },
      summable: true,
      breaks: [],
    },
  },

  fireLatest: {
    key: "fireLatest",
    country: "TW", section: { theme: "消防 Fire & Rescue", group: "事件" },
    ...layerName({ zh: "火災最新年度", alt: "Latest" }),
    expandable: true,
    color: "#ff1744",
    icon: Flame,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "fire_incidents", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useFireLatestLayer 自行接線：與 fireEvents 同源（靜態快照 get_fire_event_years.json 取最新年再讀該年快照），另建 fire-latest-src source 讓它不進歷史模式也常駐",
    },
    legend: "fireEvents",
    popup: "fireEvent",
    params: { count: 4, kinds: ["multiSelect", "palette", "slider", "slider"] },
    description: "資料庫最新年度火災快照（不需切歷史模式，任何模式都可開）",
    topics: ["消防", "災害"],
  },

  // 即時 119 案件（owner-only RPC get_fire119_live；gis-platform mig 555 登記 gated_layers）
  fire119Live: {
    key: "fire119Live",
    country: "TW", section: { theme: "消防 Fire & Rescue", group: "事件" },
    ...layerName({ zh: "即時 119 案件", alt: "Live 119 Incidents" }),
    expandable: true,
    color: "#ff5722",
    icon: Siren,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "data-collectors external/fire119_vm（HiCloud VM，每分鐘）：18 個縣市 119 民眾版案件清單＋新北送醫中救護車，剔除隱私欄位後寫 Supabase live.fire119_incidents（mig 555，保留 14 天、S3 正本每日打包）；路名以 analytics road_gazetteer（OSM）對到路段中點與 road_key，鄉鎮只到 town_code。前端只經 owner-only RPC 讀取。",
      note: "站主限定。點的位置不是事發精確地點：路段級為路段中點、臺北為站方模糊化位置；只到行政區的案件畫鄉鎮面量；新北只有送醫中救護車，畫在目的醫院。路段線 © OpenStreetMap contributors（ODbL）。不進 embed／分析倉庫／MCP。",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useFire119LiveLayer 自建 source（點、徽章 geojson＋鄉鎮界與路段線兩個 PMTiles）：開著時每分鐘重抓 get_fire119_live，不接時間軸；鄉鎮代表點 src/data/townRepresentativePoints.json（lazy import）。",
      staticAssets: ["./base_map/township_boundary.pmtiles", "./base_map/road_lines_20261116.pmtiles"],
    },
    legend: "fire119Live",
    popup: "fire119Live",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "站主限定。各縣市 119 即時案件（每分鐘更新）：色＝類別（火災、救護、救援、其他），受理／出動／到達會脈動、送醫中空心、返隊變灰後淡出。點是路段中點或站方位置，不是事發精確地點；只到行政區的案件畫鄉鎮面量與件數；新北畫在送醫目的醫院。",
    topics: ["消防", "119", "救護", "即時", "OWNER_ONLY"],
  },

  fireIsochrone: {
    key: "fireIsochrone",
    country: "TW", section: { theme: "消防 Fire & Rescue", group: "分析" },
    ...layerName({ zh: "救援等時圈", alt: "Isochrone" }),
    expandable: true,
    color: "#22c55e",
    icon: Timer,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromLayers: ["fireStations"],
      derivationType: "isochrone",
      processing: "Mapbox Isochrone API 路網等時圈（driving，救援抵達 5/10/15 分鐘）— 從消防分隊出發",
      processingText: "從各消防分隊出發，沿道路網算出開車 5、10、15 分鐘內到得了的範圍。",
      note: "FIX: 派生分析：消防分隊 + 路網救援等時圈",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "fireIsochroneLayerFactory 自行接線：public/fire/*.pmtiles（sourceLayer coverage，全國聚合 + 各縣市環差 5/10/15 分鐘共 69 features），縣市下拉走 setFilter 而非換 source",
    },
    legend: "fireIsochrone",
    popup: "fireIsochrone",
    params: { count: 2, kinds: ["select", "slider"] },
    description: "消防分隊路網救援等時圈（5／10／15 分鐘環差，21 縣市＋全國聚合）",
    topics: ["消防", "可達性", "派生分析"],
  },
  // ══════════════════════════════════════════════════════════════
  //  Phase 2 批 1 —— 微型主題 4 層（都市分析 1 / 民防避難 1 / 世界 1 / 情勢剩 1）
  //  各自是所屬主題的唯一（或最後一個）成員，搬完這 4 層那 4 個主題就 100% manifest 化。
  // ══════════════════════════════════════════════════════════════
  urbanFormGrid: {
    key: "urbanFormGrid",
    country: "TW", section: { theme: "都市分析 Urban Analysis", group: "都市紋理" },
    ...layerName({ zh: "都市紋理網格", alt: "Urban Form" }),
    expandable: true,
    color: "#8d9c6b",
    icon: LayoutGrid,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "urban_form_grid", confidence: "HIGH" }],
      note: "都市紋理網格 500m 145,119 格（GBA+Meta 樹冠合成，public/urban/urban_form_grid_500m.pmtiles）；上游 handoff 見 taipei-gis-analytics/docs/handoff/urban-form-grid.md",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "urban-form-grid",
      url: "./urban/urban_form_grid_500m.pmtiles",
      sourceLayer: "urban_form",
      minzoom: 5,
      maxzoom: 12,
    },
    legend: "urbanFormGrid",
    popup: "urbanFormGrid",
    params: { count: 2, kinds: ["select", "slider"] },
    description: "全台 500m 都市紋理網格 145,119 格（建物密度 × 樹冠覆蓋合成指標）",
    topics: ["都市", "網格", "建物"],
  },

  // legend id 是 "policeStation" 而非自己的 key —— 它掛在警政司法民防 18 key 共用的
  // PoliceJusticeLegend 上，依拍板④取該 entry 的首個 key。批 4 搬執法治安時同一組 id。
  civilDefenseShelter: {
    key: "civilDefenseShelter",
    country: "TW", section: { theme: "民防避難 Civil Defense", group: "避難設施" },
    ...layerName({ zh: "防空避難", alt: "Civil Defense Shelters" }),
    expandable: true,
    color: "#64748b",
    icon: ShieldCheck,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "civil_defense_shelters", confidence: "MED" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "civil-defense-shelter",
      url: "./police_justice/civil_defense_shelters/civil_defense_shelters_v2.pmtiles",
      sourceLayer: "civil_defense_shelters",
      minzoom: 7,
      maxzoom: 14,
    },
    legend: "policeStation",
    popup: "civilDefenseShelter",
    params: { count: 3, kinds: ["palette", "slider", "slider"] },
    description: "全台防空避難處所（放大後載入；拉遠時只顯示部分點位）",
    topics: ["民防", "避難", "防災"],
  },

  // G36（2026-10-31）：民防避難 › 警報與疏散
  tsunamiSirens: {
    key: "tsunamiSirens",
    country: "TW", section: { theme: "民防避難 Civil Defense", group: "警報與疏散" },
    ...layerName({ zh: "海嘯警報臺", alt: "Tsunami Sirens" }),
    expandable: true,
    color: TSUNAMI_SIREN_COLOR,
    icon: Siren,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "data.gov.tw 34102（內政部警政署，下載 2026-10-31）TWD97 → WGS84；377 座中 1 座（新北淡水興仁派出所）缺 Y 座標未畫",
      note: "analytics docs/api-platforms/npa 有端點登記、尚無 catalog",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "tsunami-sirens", url: "./hazards/tsunami_sirens.geojson" },
    legend: "tsunamiSirens",
    popup: "tsunamiSirens",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "警政署全國海嘯警報臺 376 座（沿海與離島派出所、港務警察），含語音廣播與遙控／人工操作",
    topics: ["民防", "海嘯", "警報", "地震"],
  },

  nuclearEpzEvacuation: {
    key: "nuclearEpzEvacuation",
    country: "TW", section: { theme: "民防避難 Civil Defense", group: "警報與疏散" },
    ...layerName({ zh: "核電廠集結點與收容處所", alt: "Nuclear EPZ Evacuation" }),
    expandable: true,
    color: NUCLEAR_EPZ_KIND_OPTIONS[0].color,
    icon: Radiation,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "data.gov.tw 102114 集結點 182 處＋102434 避難收容處所（69 個村里對應，合併成 18 處收容所；恆春 15 個里對應「各旅宿」泛稱、無座標未畫），核安會，下載 2026-10-31",
      note: "analytics docs/systems/nuclear_radiation_tic.md 有待辦，尚無 catalog",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "nuclear-epz-evacuation", url: "./hazards/nuclear_epz_evacuation.geojson" },
    legend: "nuclearEpzEvacuation",
    popup: "nuclearEpzEvacuation",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "核一、二、三廠緊急應變計畫區內地方政府規劃的集結點，以及各村里預計安置的收容處所（popup 列出對應村里）",
    topics: ["民防", "核安", "疏散", "避難"],
  },

  worldTrashDebris: {
    key: "worldTrashDebris",
    country: "WORLD", section: { theme: "全球環境 Global Environment", group: "廢棄物觀測 Waste Observations" },
    ...layerName({ zh: "垃圾與殘骸觀測", alt: "Trash & Debris Observations" }),
    expandable: true,
    color: "#f59e0b",
    icon: Trash2,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "trash_debris_outerview", confidence: "HIGH" }],
      processing: "Outerview 全球垃圾殘骸 ~25k Point（區域名 + id）；點密度反映 Mapillary 街景覆蓋，非真實垃圾分佈",
      note: "外部資料源 Outerview（CC-BY-4.0）。",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useWorldTrashDebrisLayer 自行接線：靜態 public/world/trash_debris.geojson（~25k Point）自建 world-trash-debris source，未走 OVERLAY_REGISTRY",
      staticAssets: ["./world/trash_debris.geojson"],
    },
    legend: "worldTrashDebris",
    popup: "worldTrashDebris",
    params: { count: 2, kinds: ["palette", "slider"] },
    description: "Outerview 全球垃圾殘骸 ~25k 點（⚠️ 點密度是街景覆蓋度，不是垃圾分佈）",
    topics: ["世界", "環境", "垃圾"],
  },

  worldSkiAreas: {
    key: "worldSkiAreas",
    country: "WORLD", section: { theme: "全球環境 Global Environment", group: "雪地休閒 Winter Recreation" },
    ...layerName({ zh: "全球滑雪場", alt: "World Ski Areas" }),
    expandable: true,
    color: "#00daff",
    icon: MountainSnow,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "world_ski_areas", confidence: "MED" }],
      processing: "OpenSkiMap ski_areas 只收 OSM 來源；名稱用 OSM 原始 tag（Overpass）；面 z4–14、代表點 z0–9、無面的點與 OpenSkiMap 推得的點 z0–14；analytics pipelines/recreation/ski_openskimap/04_build_world.py",
      note: "ODbL 1.0；© OpenStreetMap contributors，經 OpenSkiMap 整理。DISPLAY_ONLY：與日韓滑雪層範圍重疊，不入分析倉庫以免重複計數。",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "規格引擎（src/data/worldSkiSpecs.ts＋layers/hosts/worldSkiHosts.tsx）自建 mapbox-pmtiles source；未走 OVERLAY_REGISTRY",
      staticAssets: ["./world/world_ski_areas.pmtiles"],
    },
    legend: "worldSkiAreas",
    popup: "worldSkiAreas",
    params: { count: 3, kinds: ['multiSelect', 'slider', 'slider'] },
    description: "全球滑雪場（OSM 經 OpenSkiMap 整理）：範圍面與點；另以淡色小點標出 OpenSkiMap 由雪道推得、無名稱的點（未確認為雪場）",
    topics: ["世界", "滑雪", "滑雪場", "雪場", "OSM", "OpenSkiMap"],
  },

  worldSkiRuns: {
    key: "worldSkiRuns",
    country: "WORLD", section: { theme: "全球環境 Global Environment", group: "雪地休閒 Winter Recreation" },
    ...layerName({ zh: "全球滑雪道", alt: "World Ski Runs" }),
    expandable: true,
    color: "#3b82f6",
    icon: Snowflake,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "world_ski_runs", confidence: "MED" }],
      processing: "OpenSkiMap runs 只收線；難度為正規化分類（不分國家慣例）；z7–14；analytics pipelines/recreation/ski_openskimap/04_build_world.py",
      note: "ODbL 1.0；© OpenStreetMap contributors，經 OpenSkiMap 整理。DISPLAY_ONLY：與日韓滑雪層範圍重疊，不入分析倉庫以免重複計數。",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "規格引擎（src/data/worldSkiSpecs.ts＋layers/hosts/worldSkiHosts.tsx）自建 mapbox-pmtiles source；未走 OVERLAY_REGISTRY",
      staticAssets: ["./world/world_ski_runs.pmtiles"],
    },
    legend: "worldSkiRuns",
    popup: "worldSkiRuns",
    params: { count: 2, kinds: ['multiSelect', 'slider'] },
    description: "全球滑雪道（OSM 經 OpenSkiMap 整理），依難度分類上色；放大後顯示",
    topics: ["世界", "滑雪", "雪道", "滑雪道", "OSM", "OpenSkiMap"],
  },

  worldSkiLifts: {
    key: "worldSkiLifts",
    country: "WORLD", section: { theme: "全球環境 Global Environment", group: "雪地休閒 Winter Recreation" },
    ...layerName({ zh: "全球纜車與索道", alt: "World Ski Lifts & Aerialways" }),
    expandable: true,
    color: "#ffa41b",
    icon: CableCar,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "world_ski_lifts", confidence: "MED" }],
      processing: "OpenSkiMap lifts（OSM aerialway／funicular，含觀光線）；停用、廢棄畫虛線；z6–14；analytics pipelines/recreation/ski_openskimap/04_build_world.py",
      note: "ODbL 1.0；© OpenStreetMap contributors，經 OpenSkiMap 整理。DISPLAY_ONLY：與日韓滑雪層範圍重疊，不入分析倉庫以免重複計數。",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "規格引擎（src/data/worldSkiSpecs.ts＋layers/hosts/worldSkiHosts.tsx）自建 mapbox-pmtiles source；未走 OVERLAY_REGISTRY",
      staticAssets: ["./world/world_ski_lifts.pmtiles"],
    },
    legend: "worldSkiLifts",
    popup: "worldSkiLifts",
    params: { count: 2, kinds: ['multiSelect', 'slider'] },
    description: "全球纜車與索道（OSM 經 OpenSkiMap 整理），依類型分色；放大後顯示",
    topics: ["世界", "滑雪", "纜車", "吊椅", "索道", "OSM", "OpenSkiMap"],
  },

  coralReefDistribution: {
    key: "coralReefDistribution",
    country: "WORLD", section: { theme: "全球環境 Global Environment", group: "海洋生態 Marine Ecosystems" },
    ...layerName({ zh: "珊瑚礁歷史分布", alt: "Historical Coral Reefs" }),
    expandable: true,
    color: CORAL_REEF_COLOR,
    icon: Waves,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "coral_reef_distribution", confidence: "HIGH" }],
      processing: "UNEP-WCMC Global distribution of coral reefs v4.1（2021-03 發布）全球 polygon PMTiles；19 欄原始語意逐 tile 對帳。",
      note: "歷史分布資料；空白、低 zoom 不可解讀為沒有珊瑚。使用限制以原始授權為準。",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "公開端點：/api/private-research/coral 匿名受限 Range 讀取，逐請求驗證固定物件 checksum 與 ETag；useCoralReefDistributionLayer 自建 sourceId=coral-reef-distribution，source-layer=coral_reef_distribution，z0–12；fill=coral-reef-distribution-fill、outline=coral-reef-distribution-line；未走 OVERLAY_REGISTRY，也不登記 deploy asset。",
    },
    legend: "coralReefDistribution",
    popup: "coralReefDistribution",
    params: { count: 1, kinds: ["slider"] },
    description: "全球暖水珊瑚礁歷史基線（v4.1，2021-03）；非健康、活珊瑚覆蓋率或白化。",
    topics: ["世界", "海洋", "自然環境", "珊瑚礁", "本地研究"],
  },

  allenCoralAtlas: {
    key: "allenCoralAtlas",
    country: "WORLD", section: { theme: "全球環境 Global Environment", group: "海洋生態 Marine Ecosystems" },
    ...layerName({ zh: "珊瑚礁棲地分類", alt: "Allen Coral Atlas", qualifier: "私人研究" }),
    expandable: true,
    color: "#ee6c83",
    icon: Waves,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "allen_coral_atlas", confidence: "HIGH" }],
      processing: "Allen Coral Atlas 棲地分類與礁體地形分區的本地 PMTiles 快照；完整相交 polygon，未作行政裁切。",
      note: "本人限定私人非商業研究，禁止公開 CDN、分享 URL 與離線公開快取；401/403 時清除圖層。",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useAllenCoralAtlasLayer 以 owner-authenticated Range endpoint 自建 allen-coral-atlas-benthic／allen-coral-atlas-geomorphic source；view 一次僅顯示一種主題，fill ids 分別為 allen-coral-atlas-benthic-fill／allen-coral-atlas-geomorphic-fill；未走 OVERLAY_REGISTRY，也不登記 deploy asset。",
    },
    legend: "allenCoralAtlas",
    popup: "allenCoralAtlas",
    params: { count: 3, kinds: ["slider", "select", "select"] },
    description: "Allen Coral Atlas 5m 名目解析度淺海分類與礁體地形快照；© Allen Coral Atlas Partnership and Arizona State University，僅本人私人非商業研究。",
    topics: ["世界", "海洋", "珊瑚礁", "棲地", "本地研究", "OWNER_ONLY"],
  },

  globalEvents: {
    key: "globalEvents",
    country: "WORLD", section: { theme: "全球情勢 Global Situation", group: "重大事件 Major Events" },
    ...layerName({ zh: "全球重大事件", alt: "Global Events" }),
    expandable: true,
    color: "#f97316",
    icon: MapPinned,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "Collector + Qwen 兩層判斷全量保留，anon-safe candidate window 分頁讀取；Codex cloud 選擇性深度研究，publisher 正式發布保持獨立",
      note: "AI 初判與正式事件同層區分。unknown geometry 保留列表不畫點；城市／地點與國家代表位置保留來源，跨國弧線只是事件關聯",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useGlobalEventsLayer 自建 points/association sources；預設最近一天嚴重事件，分類／最低嚴重度／天數可調；另可依 timeStore 切 immutable intervals。候選 JSON envelope 每頁 200 全頁取完；正式事件仍最多 100 件。顯示避讓不變更原座標",
    },
    legend: "globalEvents",
    popup: "globalEvent",
    params: { count: 10, kinds: ["slider", "select", "select", "select", "select", "toggle", "toggle", "toggle", "toggle", "toggle"] },
    description: "全球情勢最近七天總覽與時間軸回放；同位置事件可展開，跨國弧線只表示事件關聯，不是移動軌跡",
    topics: ["世界", "重要事件", "情報"],
  },

  aisstreamVessels: {
    key: "aisstreamVessels",
    country: "WORLD", section: { theme: "全球海事 Global Maritime", group: "船舶" },
    ...layerName({ zh: "AISStream 船舶", alt: "AISStream Vessels" }),
    expandable: true,
    color: "#22d3ee",
    icon: Ship,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "aisstream_vessels_current", confidence: "HIGH" }],
      processing: "Supabase RPC get_aisstream_vessels_current；依目前 viewport 查詢最近 30 分鐘的 AIS 點位",
      note: "AISStream API key 由 data-collectors 管理；前端只讀 gis-platform migration 371 的公開 RPC，不直接碰 live table",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useGlobalMaritimeLayers 自建 global-maritime-aisstream-current GeoJSON source/circle；目前是即時點位，尚未將逐船 trail 接入",
    },
    legend: "aisstreamVessels",
    popup: "aisstreamVessel",
    params: { count: 1, kinds: ["slider"] },
    description: "AISStream 最近 30 分鐘回報的船舶位置（視窗查詢；非全量船舶）",
    topics: ["世界", "海事", "船舶", "AISStream"],
  },

  // 日本周邊即時船舶（owner-only RPC get_pelyr_vessels_live；gis-platform mig 597 登記 gated_layers）
  pelyrVessels: {
    key: "pelyrVessels",
    country: "WORLD", section: { theme: "全球海事 Global Maritime", group: "船舶" },
    ...layerName({ zh: "日本周邊即時船舶", alt: "Live Vessels around Japan" }),
    expandable: true,
    color: "#38bdf8",
    icon: Ship,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "data-collectors pelyr_vessels（pulse-host，每 10 分鐘）：Pelyr HTTPS API 免費方案，北緯 30–46、東經 128.5–146 分格抓取，超過單次上限就再切細 → Supabase live.pelyr_vessels_current（mig 597，每艘只留最新一筆），資料庫觸發器同時把有更新的船位存進 live.pelyr_vessel_rounds（mig 598，最近 7 天航跡）；更早的在 S3。前端只經 owner-only RPC 讀取。",
      note: "站主限定：Pelyr Data Licence 2.0 限非商用、需署名，且不得以檔案或會回傳船位的公開介面提供給第三人。不進 embed／分析倉庫／MCP。岸台訊號為主，沖繩到九州之間與外海幾乎收不到，沒有點不代表沒有船；範圍邊緣會帶到韓國東南岸。",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "航跡：get_pelyr_vessel_trails 依時間軸日期載單日，當天每 2 分鐘只補新輪次，與台灣船舶共用 ShipScene（custom layer pelyr-vessels-3d）。航跡函式未部署時退回 usePelyrVesselsLayer 的 circle 圖層（get_pelyr_vessels_live，最近 60 分鐘，不接時間軸）。兩個船位的直線會穿過陸地時，依 world/jp_sea_routing/sea_grid.v1.bin.gz（国土数値情報 N03＋World Bank Global Shipping Traffic Density，皆 CC BY 4.0）改沿海面走；該段為推算，非實際航跡。",
    },
    legend: "pelyrVessels",
    popup: "pelyrVessel",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "站主限定。日本本土沿岸船舶的航跡，跟著時間軸移動，可回放最近 7 天；依船種上色，資料每 10 分鐘更新。沖繩到九州之間收不到訊號。",
    topics: ["世界", "日本", "海事", "船舶", "即時", "OWNER_ONLY"],
  },

  gfwVesselPresence: {
    key: "gfwVesselPresence",
    country: "WORLD", section: { theme: "全球海事 Global Maritime", group: "船舶" },
    ...layerName({ zh: "GFW 舊版每日船舶", alt: "Historical Presence" }),
    expandable: true,
    color: "#f59e0b",
    icon: Fish,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "gfw_vessel_presence_daily", confidence: "HIGH" }],
      processing: "Supabase RPC get_gfw_vessel_presence_current；每日快照/延遲資料依 viewport 查詢",
      note: "舊版每日 presence collector（data-collectors gfw_vessel_presence）因授權 gate 刻意停用（GFW_VESSEL_PRESENCE_ENABLED=false），live.gfw_vessel_presence_* 自始 0 列，本層目前空白；最新 release 以小時 Grid／Tracks／SAR 的完整 UTC 日期為準",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useGlobalMaritimeLayers 自建 global-maritime-gfw-presence GeoJSON source/circle；每日/延遲資料，與 AISStream 完全分開",
    },
    legend: "gfwVesselPresence",
    popup: "gfwVesselPresence",
    params: { count: 1, kinds: ["slider"] },
    description: "Global Fishing Watch 舊版每日 presence；收集器待授權尚未啟用，目前沒有資料（最新船舶看小時 Grid／Tracks／SAR）",
    topics: ["世界", "海事", "船舶", "GFW"],
  },

  gfwHourlyGrid: {
    key: "gfwHourlyGrid",
    dataTimeZone: "UTC", // release_id 是 UTC 日，小時從 T00:00Z 起算
    country: "WORLD", section: { theme: "全球海事 Global Maritime", group: "船舶" },
    ...layerName({ zh: "GFW 小時船舶網格", alt: "Hourly Grid" }),
    expandable: true,
    color: "#fb923c",
    icon: Grid3x3,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "gfw_hourly_grid", confidence: "HIGH" }],
      processing: "GFW public-global-presence；HOURLY / HIGH，依 UTC 小時產出格網中心與格內船舶清單",
      note: "v2 Point 與 strict optional v3 Polygon GeoJSON manifest；前端不持有 GFW token，格網中心不是原始 AIS 精確座標。未定 PMTiles source-layer/sidecar 時 fail closed",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useGfwHourlyGridLayer 依 timeStore 讀取 H/H+1 並 crossfade；DEV 預設經同源 production proxy，只有 VITE_GFW_HOURLY_USE_LOCAL_POC=true 才讀 POC；v3 只在 root full_fidelity=true 時標示完整性",
      staticAssets: ["./gfw_hourly_grid_poc/manifest.json"],
    },
    legend: "gfwHourlyGrid",
    popup: "gfwHourlyGrid",
    params: { count: 1, kinds: ["slider"] },
    description: "0.1° GFW 小時 vessel presence 格網；色階與透明度依船舶數連續插值，點擊列出格內完整船舶",
    topics: ["世界", "海事", "船舶", "GFW", "時間軸", "網格"],
  },

  gfwHourlyTracks: {
    key: "gfwHourlyTracks",
    dataTimeZone: "UTC", // 每日檔 days/{UTC 日}.geojson
    country: "WORLD", section: { theme: "全球海事 Global Maritime", group: "船舶" },
    ...layerName({ zh: "GFW 小時近似航跡", alt: "Hourly Tracks" }),
    expandable: true,
    color: "#5eead4",
    icon: Route,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "gfw_hourly_tracks", confidence: "HIGH" }],
      processing: "schema-4 selected-day PMTiles frames；固定 z6 Range Worker 載入 H-1/H/H+1，並以 content-addressed detail shards 補全 popup",
      note: "正式 root/release 均需 bytes/SHA-256、taxonomy 與 release truth 驗證；每個頂點是 GFW 格網近似位置，非原始 AIS 精確航跡",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "優先同域 /global-maritime/gfw-hourly/v4/manifest.json；驗證過的 schema-4 release 以 PMTiles Range Worker 載入，v2/v3 僅在 formal root 不可用時 fallback",
      staticAssets: ["./gfw_hourly_tracks_poc/manifest.json"],
    },
    legend: "gfwHourlyTracks",
    popup: "gfwHourlyTrack",
    params: { count: 8, kinds: ["slider", "select", "toggle", "toggle", "toggle", "toggle", "toggle", "toggle"] },
    description: "GFW schema-4 小時船舶近似航跡；跟隨時間軸載入 H-1/H/H+1，六船種獨立選取、同座標完整聚合",
    topics: ["世界", "海事", "船舶", "GFW", "時間軸", "軌跡"],
  },

  gfwFishingEffort: {
    key: "gfwFishingEffort",
    dataTimeZone: "UTC", // GFW 每日 fishing effort 以 UTC 日彙整
    country: "WORLD", section: { theme: "全球海事 Global Maritime", group: "船舶" },
    ...layerName({ zh: "GFW 每日捕撈活動", alt: "Fishing Effort" }),
    expandable: true,
    color: "#22c55e",
    icon: Fish,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "gfw_fishing_effort_daily", confidence: "HIGH" }],
      processing: "GFW public apparent fishing effort；以 UTC 日獨立彙整 polygon、apparent_fishing_hours 與 aggregation facets",
      note: "schema-4 daily fishing effort 與 Grid、Tracks、SAR 各自獨立；apparent fishing effort 不是漁獲量或違法捕撈判定",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "優先同域 /global-maritime/gfw-hourly/v4/manifest.json；驗證 root/release 與 immutable gzip artifact 後載入，舊版僅作 fallback",
      staticAssets: [],
    },
    legend: "gfwFishingEffort",
    popup: "gfwFishingEffort",
    params: { count: 1, kinds: ["slider"] },
    description: "GFW 每日 apparent fishing effort sample；面積色階代表捕撈活動小時，不代表漁獲量、船數或違法性",
    topics: ["世界", "海事", "漁業", "GFW", "時間軸", "捕撈活動"],
  },

  gfwDarkVessels: {
    key: "gfwDarkVessels",
    country: "WORLD", section: { theme: "全球海事 Global Maritime", group: "船舶" },
    ...layerName({ zh: "GFW SAR 未匹配", alt: "AIS Unmatched Detections" }),
    expandable: true,
    color: "#f43f5e",
    icon: Crosshair,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "gfw_sar_unmatched_hourly", confidence: "HIGH" }],
      processing: "GFW SAR presence matched=false；依 UTC 小時切分未與 AIS 匹配的偵測格點",
      note: "2026-08-25 live schema probe 已驗證 public-global-sar-presence:v4.0 wrapper；空時段仍會產生 0-feature asset；不可詮釋為違法或確認關閉 AIS",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "production 預設同域 /global-maritime/gfw-hourly/manifest.json（env 僅在 production 可選 override），unified v2 dark_vessels.hours exact-hour lazy load；DEV 預設同源 proxy，local POC opt-in 時才可能 fail closed",
      staticAssets: [],
    },
    legend: "gfwDarkVessels",
    popup: "gfwDarkVessel",
    params: { count: 1, kinds: ["slider"] },
    description: "GFW SAR 偵測未與 AIS 匹配的格網中心；非暗船、違法船或確認關 AIS 認定",
    topics: ["世界", "海事", "SAR", "AIS", "GFW", "時間軸", "偵測"],
  },

  osmBridgeCarriers: {
    key: "osmBridgeCarriers",
    expandable: true,
    country: "TW", section: { theme: "交通 Move", group: "路網結構 Network Structures" },
    ...layerName({ zh: "OSM 橋梁承載線" }),
    color: NETWORK_STRUCTURES_COLORS.carriers,
    icon: Network,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "network_structures", confidence: "HIGH" }],
      processing: "OSM bridge=* 承載線；carrier_kind 分類。",
    },
    dataClass: "B",
    source: { kind: "pmtiles", sourceId: "osm-bridge-carriers", url: "./network_structures/osm_bridge_carriers_20260906.pmtiles", sourceLayer: "osm_bridge_carriers", minzoom: 5, maxzoom: 14 },
    legend: "osmBridgeCarriers",
    popup: "osmBridgeCarriers",
    params: { count: 2, kinds: ["slider", "select"] },
    description: "OSM 橋梁的道路、鐵道與其他承載線。",
    topics: ["交通", "路網", "bridge", "橋梁"],
  },
  osmBridgeFootprints: {
    key: "osmBridgeFootprints",
    expandable: true,
    country: "TW", section: { theme: "交通 Move", group: "路網結構 Network Structures" },
    ...layerName({ zh: "OSM 橋梁輪廓" }),
    color: NETWORK_STRUCTURES_COLORS.footprint,
    icon: Network,
    upstream: { status: "verified", datasets: [{ datasetId: "network_structures", confidence: "HIGH" }], processing: "OSM man_made=bridge 原生輪廓；不以 buffer 補全。" },
    dataClass: "B",
    source: [
      { kind: "pmtiles", sourceId: "osm-bridge-footprints", url: "./network_structures/osm_bridge_footprints_20260906_v2.pmtiles", sourceLayer: "osm_bridge_footprints", minzoom: 7, maxzoom: 15 },
      { kind: "pmtiles", sourceId: "osm-bridge-footprints-points", url: "./network_structures/osm_bridge_footprints_20260906_v2_points.pmtiles", sourceLayer: "osm_bridge_footprints_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "osmBridgeFootprints",
    popup: "osmBridgeFootprints",
    params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "OSM 原生橋梁輪廓，資料可能不完整。",
    topics: ["交通", "路網", "bridge", "橋梁"],
  },
  officialBridgesNewTaipei: {
    key: "officialBridgesNewTaipei",
    expandable: true,
    country: "TW", section: { theme: "交通 Move", group: "路網結構 Network Structures" },
    ...layerName({ zh: "新北市轄管橋梁" }),
    color: NETWORK_STRUCTURES_COLORS.official,
    icon: Network,
    upstream: { status: "verified", datasets: [{ datasetId: "network_structures", confidence: "HIGH" }], processing: "新北市轄管橋梁官方清冊；幾何為近似軸線。" }, dataClass: "B",
    source: { kind: "pmtiles", sourceId: "official-bridges-new-taipei", url: "./network_structures/official_bridges_new_taipei_20260906.pmtiles", sourceLayer: "official_bridges", minzoom: 7, maxzoom: 15 },
    legend: "officialBridgesNewTaipei",
    popup: "officialBridgesNewTaipei",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "新北市轄管橋梁，不代表全市所有橋梁。",
    topics: ["交通", "路網", "bridge", "橋梁", "新北"],
  },
  bridgeComparisonNewTaipei: {
    key: "bridgeComparisonNewTaipei",
    expandable: true,
    country: "TW", section: { theme: "交通 Move", group: "路網結構 Network Structures" },
    ...layerName({ zh: "新北橋梁 OSM 比對" }),
    color: NETWORK_STRUCTURES_COLORS.matched,
    icon: Network,
    upstream: { status: "verified", datasets: [{ datasetId: "network_structures", confidence: "HIGH" }], processing: "官方清冊與 OSM way 的候選比對，狀態不等於權威配對。" }, dataClass: "B",
    source: { kind: "pmtiles", sourceId: "bridge-comparison-new-taipei", url: "./network_structures/bridge_comparison_new_taipei_20260906.pmtiles", sourceLayer: "bridge_comparison", minzoom: 7, maxzoom: 15 },
    legend: "bridgeComparisonNewTaipei",
    popup: "bridgeComparisonNewTaipei",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "新北官方橋梁與 OSM 的候選比對。",
    topics: ["交通", "路網", "bridge", "橋梁", "新北"],
  },
  tainanBridgeInspections: {
    key: "tainanBridgeInspections",
    expandable: true,
    country: "TW", section: { theme: "交通 Move", group: "路網結構 Network Structures" },
    ...layerName({ zh: "臺南橋梁定期檢測紀錄" }),
    color: "#a855f7",
    icon: Network,
    upstream: { status: "verified", datasets: [{ datasetId: "network_structures", confidence: "HIGH" }], processing: "臺南市轄管橋梁檢測原始紀錄；獨立點位，不與 OSM 或其他清冊自動合併。" },
    dataClass: "B",
    source: { kind: "pmtiles", sourceId: "tainan-bridge-inspections", url: "./network_structures/tainan_bridge_inspections_20260924.pmtiles", sourceLayer: "tainan_bridge_inspections", minzoom: 7, maxzoom: 15 },
    legend: "tainanBridgeInspections",
    popup: "tainanBridgeInspections",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "臺南 112–113 年 1,719 筆檢測紀錄點；名稱含天橋、地下道，不等於實體道路橋數或即時安全狀態。",
    topics: ["交通", "橋梁", "檢測", "臺南"],
  },
  officialBridgesHsinchu: {
    key: "officialBridgesHsinchu", expandable: true,
    country: "TW", section: { theme: "交通 Move", group: "路網結構 Network Structures" },
    ...layerName({ zh: "新竹市橋梁清冊" }), color: "#22d3ee", icon: Network,
    upstream: { status: "verified", datasets: [{ datasetId: "network_structures", confidence: "HIGH" }], processing: "新竹市官方橋梁清冊；橋頭尾連線是近似軸線，未與檢測名冊推定配對。" },
    dataClass: "B",
    source: { kind: "pmtiles", sourceId: "official-bridges-hsinchu", url: "./network_structures/official_bridges_hsinchu_20260924.pmtiles", sourceLayer: "official_bridges_hsinchu", minzoom: 8, maxzoom: 15 },
    legend: "officialBridgesHsinchu", popup: "officialBridgesHsinchu",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "新竹市官方清冊 175 筆；有名稱、路線及登錄長度，端點連線不是橋身幾何。",
    topics: ["交通", "橋梁", "新竹"],
  },
  taipeiRoadTunnels: {
    key: "taipeiRoadTunnels", expandable: true,
    country: "TW", section: { theme: "交通 Move", group: "路網結構 Network Structures" },
    ...layerName({ zh: "臺北市道路隧道" }), color: "#f59e0b", icon: Network,
    upstream: { status: "verified", datasets: [{ datasetId: "tunnels", confidence: "HIGH" }], processing: "臺北市官方登錄點；方向端點僅保留屬性，不推定隧道線形。" }, dataClass: "B",
    source: { kind: "pmtiles", sourceId: "taipei-road-tunnels", url: "./network_structures/taipei_road_tunnels_20260924.pmtiles", sourceLayer: "taipei_road_tunnels", minzoom: 7, maxzoom: 15 },
    legend: "taipeiRoadTunnels", popup: "taipeiRoadTunnels", params: { count: 2, kinds: ["slider", "slider"] },
    description: "臺北 13 個官方登錄點，含 21 筆方向明細；不是洞口或隧道路廊。",
    topics: ["交通", "隧道", "臺北"],
  },
  tainanRoadTunnels: {
    key: "tainanRoadTunnels", expandable: true,
    country: "TW", section: { theme: "交通 Move", group: "路網結構 Network Structures" },
    ...layerName({ zh: "臺南市道路隧道" }), color: "#fb923c", icon: Network,
    upstream: { status: "verified", datasets: [{ datasetId: "tunnels", confidence: "MED" }], processing: "臺南市官方登錄點；原始 X/Y 未宣告 CRS，WGS84 是數值範圍推定。" }, dataClass: "B",
    source: { kind: "pmtiles", sourceId: "tainan-road-tunnels", url: "./network_structures/tainan_road_tunnels_20260924.pmtiles", sourceLayer: "tainan_road_tunnels", minzoom: 7, maxzoom: 15 },
    legend: "tainanRoadTunnels", popup: "tainanRoadTunnels", params: { count: 2, kinds: ["slider", "slider"] },
    description: "臺南 6 個官方登錄點；來源未宣告 CRS，非隧道線形或通行狀態。",
    topics: ["交通", "隧道", "臺南"],
  },
  changhuaTrafficSignals: {
    key: "changhuaTrafficSignals", expandable: true,
    country: "TW", section: { theme: "交通 Move", group: "路網結構 Network Structures" },
    ...layerName({ zh: "彰化縣道路號誌" }), color: "#84cc16", icon: Network,
    upstream: { status: "verified", datasets: [{ datasetId: "roadside_facilities", confidence: "HIGH" }], processing: "彰化縣官方號誌清冊點；不推定路口中心或即時燈態。" }, dataClass: "B",
    source: { kind: "pmtiles", sourceId: "changhua-traffic-signals", url: "./network_structures/changhua_traffic_signals_20260924.pmtiles", sourceLayer: "changhua_traffic_signals", minzoom: 7, maxzoom: 16 },
    legend: "changhuaTrafficSignals", popup: "changhuaTrafficSignals", params: { count: 2, kinds: ["slider", "slider"] },
    description: "彰化縣 3,448 個可定位號誌清冊點；非獨立路口數，也沒有即時燈態。",
    topics: ["交通", "號誌", "路口", "彰化"],
  },
  bssNationalBridgePreview: {
    key: "bssNationalBridgePreview",
    expandable: true,
    country: "TW", section: { theme: "交通 Move", group: "橋梁研究（進行中）" },
    ...layerName({ zh: "全臺橋梁方向候選", qualifier: "進行中" }),
    color: "#22d3ee",
    icon: Network,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "v5：BSS 登錄紀錄配對 OSM 橋實體，共 23,276 條線（OSM 橋實體整段 17,830、新北官方頭尾近似軸 206、路網推估 5,240）；點位另由獨立圖層顯示。",
      note: "OWNER_ONLY / HOLD_BSS_BULK_REUSE_RIGHTS_UNCONFIRMED；方向線／參考線不可計作已確認橋身、實測橋長或連通路網；高架形態僅供複核。分析專題：taipei-gis-analytics/pipelines/analysis/bridge_resilience/",
    },
    dataClass: "D",
    source: { kind: "custom", note: "Owner-only same-origin Range API /api/private-research/bss-bridge/tiles; private bss_bridge_location_direction_preview_20261002_v5.pmtiles (sha256 a7f1ea3f…6400); source-layer=bss_bridge_national_preview; not publicly redistributed; rollback: v4 archive (private-research/bss-bridge/2d71de78…072f/bss_bridge_location_direction_preview_20260927_v4.pmtiles, kept in S3) lacks the v5_class field, so repointing sidecar BSS_BRIDGE_ASSETS alone is NOT a safe rollback — roll back together with the matching v4-aware frontend release", staticAssets: ["PRIVATE_OWNER_ONLY: bss_bridge_location_direction_preview_20261002_v5.pmtiles"] },
    legend: "bssNationalBridgePreview",
    popup: "bssNationalBridgePreview",
    params: { count: 3, kinds: ["slider", "select", "select"] },
    description: "進行中；站主限定，BSS 授權 HOLD，不公開。v5：26,188 筆 BSS 紀錄（不是去重後橋座數）中 23,276 筆有線——OSM 橋實體整段 17,830（唯一 14,291、同實體多標段 3,539）、新北官方頭尾近似軸 206、路網推估 5,240（低把握度）；另 2,912 筆只有點（多候選待複核 1,731、無候選 1,181）。線依 v5 分類著色，仍不是已審核身份、工程橋長或路網。v4 影像抽驗 300 筆：103 支持、2 負向、195 未定，整體錯誤率 <3% 尚未證明。來源：BSS 公開查詢（授權 HOLD）、OpenStreetMap（ODbL）、新北市官方清冊。",
    topics: ["交通", "橋梁", "BSS", "進行中", "OWNER_ONLY", "HOLD_BSS_BULK_REUSE_RIGHTS_UNCONFIRMED"],
  },
  bssNationalBridgePointsPreview: {
    key: "bssNationalBridgePointsPreview",
    expandable: true,
    country: "TW", section: { theme: "交通 Move", group: "橋梁研究（進行中）" },
    ...layerName({ zh: "全臺橋梁清冊點位", qualifier: "進行中" }),
    color: "#facc15",
    icon: Network,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "BSS 22 縣市登錄點共 26,188 筆唯一 source key；方向候選線另由獨立圖層顯示。",
      note: "OWNER_ONLY / HOLD_BSS_BULK_REUSE_RIGHTS_UNCONFIRMED；清冊點不是橋身端點或已驗證道路連通節點。分析專題：taipei-gis-analytics/pipelines/analysis/bridge_resilience/",
    },
    dataClass: "D",
    source: { kind: "custom", note: "Owner-only same-origin Range API /api/private-research/bss-bridge/tiles; private bss_bridge_location_direction_preview_20261002_v5.pmtiles (same file as bssNationalBridgePreview); source-layer=bss_bridge_national_preview; geometry_role=point; not publicly redistributed; rollback: v4 object kept in S3 (see bssNationalBridgePreview)", staticAssets: ["PRIVATE_OWNER_ONLY: bss_bridge_location_direction_preview_20261002_v5.pmtiles"] },
    legend: "bssNationalBridgePointsPreview",
    popup: "bssNationalBridgePointsPreview",
    params: { count: 4, kinds: ["palette", "slider", "slider", "select"] },
    description: "進行中；站主限定，BSS 授權 HOLD，不公開。26,188 筆 BSS 來源紀錄的清冊點位（不是去重後橋座數）；v5 其中 2,912 筆只有點、沒有線（多候選待複核 1,731、無候選 1,181）。點位是清冊參考位置，不是橋頭尾或路網節點。v4 影像抽驗 300 筆：103 支持、2 負向、195 未定，整體錯誤率 <3% 尚未證明。來源：BSS 公開查詢（授權 HOLD）、OpenStreetMap（ODbL）、新北市官方清冊。",
    topics: ["交通", "橋梁", "BSS", "清冊點位", "進行中", "OWNER_ONLY", "HOLD_BSS_BULK_REUSE_RIGHTS_UNCONFIRMED"],
  },
  bridgeResilienceTwinCity: {
    key: "bridgeResilienceTwinCity",
    expandable: true,
    country: "SIM", section: { theme: "雙北跨河橋梁中斷", group: "橋梁中斷" },
    ...layerName({ zh: "雙北跨河橋梁韌性", qualifier: "推估・研究中" }),
    color: "#f59e0b",
    icon: Network,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "73 座雙北跨河橋（26 座人工複核＋47 座選橋 v7 自動選入、待複核；含 499 條 OSM 路段）以自由車流路網模擬單橋失效（汽車／機車）與關渡＋淡江聯合中斷，逐村里彙總額外行駛時間與受影響目的地人口比；替代路線取戶籍權重最大的 3 組起訖對。",
      note: "OWNER_ONLY / HOLD_BSS_BULK_REUSE_RIGHTS_UNCONFIRMED；自由車流模型時間、不含壅塞；是失效後果不是風險；人口不等於實際旅次；淡江大橋交流道匝道一併移除（上界）。分析專題：taipei-gis-analytics/pipelines/analysis/bridge_resilience/（README §8）",
    },
    dataClass: "D",
    source: { kind: "custom", note: "Owner-only same-origin Range API /api/private-research/bridge-resilience/{tiles,summary,impacts,destinations,decay-impacts,decay-summary,fingerprint}; private bridge-resilience-20261002-v4.pmtiles (sha256 417bb96b…feeb) + bridge_summary.json + village_impacts.json + village_destinations.json (destination view, lazy-loaded on first village click, 10 MB read in ≤8 MiB Range chunks) + decay_village_impacts.json + decay_summary.json (distance-decay view, tau=20 min, default weighting, per-mode status) + bridge_fingerprint.json (fingerprint v2: four-dimension percentiles within 73 bridges + within original 26, no composite score); source-layer=bridges/replacement_routes/villages (villages = water-clipped display boundary; bridges carry validated=false for 47 auto-selected); from bridge-display-bundle-20261002-v4 (73 bridges); not publicly redistributed; rollback: point sidecar BRIDGE_RESILIENCE_ASSETS back to the v3 keys listed in its comment (private-research/bridge-resilience/61b6859f…64cc/bridge-resilience-20261001-v3.pmtiles etc., kept in S3)", staticAssets: ["PRIVATE_OWNER_ONLY: bridge-resilience-20261002-v4.pmtiles", "PRIVATE_OWNER_ONLY: bridge_summary.json", "PRIVATE_OWNER_ONLY: village_impacts.json", "PRIVATE_OWNER_ONLY: village_destinations.json", "PRIVATE_OWNER_ONLY: decay_village_impacts.json", "PRIVATE_OWNER_ONLY: decay_summary.json", "PRIVATE_OWNER_ONLY: bridge_fingerprint.json"] },
    legend: "bridgeResilienceTwinCity",
    popup: "bridgeResilienceTwinCity",
    params: { count: 7, kinds: ["slider", "select", "select", "toggle", "select", "toggle", "toggle"] },
    description: "研究中；站主限定，BSS 授權 HOLD，不公開。73 座雙北跨河橋：26 座人工複核、47 座自動選入尚未人工複核（地圖較淡，名次只供參考）。點選橋看單橋失效後的額外時間（p90／平均）、可及性損失、暴露／孤立人口與替代橋；可切汽車／機車、顯示受影響村里面量圖（點村里切到目的地視角：從該村里出發去哪些行政區變慢）與代表性替代路線，關渡／淡江可切換聯合中斷。自由車流模型時間、不含壅塞；是失效後果不是風險；人口不等於實際旅次；淡江大橋交流道匝道一併移除，屬上界。來源：OpenStreetMap（ODbL）、新北市官方橋梁清冊、內政部戶籍人口 114Y06M。",
    topics: ["交通", "橋梁", "韌性", "雙北", "進行中", "OWNER_ONLY", "HOLD_BSS_BULK_REUSE_RIGHTS_UNCONFIRMED"],
  },
  busCrowdingSim: {
    key: "busCrowdingSim",
    expandable: true,
    country: "SIM", section: { theme: "臺北 307 走廊公車擁擠", group: "公車擁擠" },
    ...layerName({ zh: "公車路段超載班次比例", qualifier: "推估・研究中" }),
    color: BUS_CROWDING_REPRESENTATIVE_COLOR,
    icon: Bus,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "taipei-gis-analytics bus_crowding 模型（P2 v3＋P4 情境，P3 匯出）：以 TDX 公車路線、站序與班表，加上日夜人口推估需求，模擬平日 7–9 時每班次在各站間的負載；路段值＝離開該站的班次中負載比 ≥ 1.0（容量假設 65 人）的比例。7–9 時佔全日比例分兩版：0.137（YouBike 推估）、0.180（捷運推估）。",
      note: "模擬推估，非實測；只涵蓋臺北市 307 走廊周邊 257 條路線（559 條路線×方向），新北市區公車未涵蓋；班次 < 5 的路段不畫；23 條路線有 52 段站點投影非單調，未輸出；s3 新接駁線沒有實際路線幾何，不畫。分析專題：taipei-gis-analytics/docs/topic-research/bus_crowding/",
    },
    dataClass: "D",
    source: { kind: "custom", note: "Owner-only same-origin Range API /api/private-research/bus-crowding/<key> (34-key allowlist in server/coral-private/bus-crowding-assets.mjs; size+sha256 pinned); local root bus-crowding-sim.local/ (gitignored, generated by scripts/preprocess/build-bus-crowding-sim.py from taipei-gis-analytics output/bus_crowding/p3_viz{,_am137}/data), production private S3 migu-private-research-ap-southeast-2/private-research/bus-crowding/<sha256>/<filename>; hook-built GeoJSON source: segments loaded once, per-version/per-scenario values written into feature properties via setData (line-sort-key draws high values on top); not publicly redistributed (user decision 2026-10-25: owner-only)", staticAssets: Object.values(BUS_CROWDING_SIM_ASSETS).map((a) => `PRIVATE_OWNER_ONLY: ${a.filename}`) },
    legend: "busCrowdingSim",
    popup: ["busCrowdingSimVehicle", "busCrowdingSim"],
    params: { count: 4, kinds: ["slider", "select", "select", "select"] },
    description: "研究中；站主限定。臺北市 307 走廊周邊 257 條公車路線（新北市區公車未涵蓋）平日 7–9 時各路段「超載班次比例」：離開該站的班次中，負載達容量（假設 65 人）的比例。可切參數版本（7–9 時佔全日 13.7% 較寬鬆／18.0% 較擁擠）與方案（基準＋7 個調度情境）。班次 < 5 的路段不畫。資料日 2026-10-14；模擬推估，非實測，數字只看範圍。來源：TDX 公車路線與班表、本站公車擁擠模型。",
    topics: ["交通", "公車", "擁擠", "模擬", "推估", "研究中", "OWNER_ONLY"],
  },
  transitReachGrid: {
    key: "transitReachGrid",
    expandable: true,
    country: "SIM", section: { theme: "全台交通可及性", group: "交通可及性" },
    ...layerName({ zh: "網格交通可及性", qualifier: "推估・情境推演" }),
    color: TRANSIT_REACH_COLOR,
    icon: Hexagon,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "taipei-gis-analytics transit_reach（G28 P5）：以 OSM 路網＋TDX 台鐵／高鐵／國內航班時刻表＋船班表建單一多運具圖，從每個 H3 res 7 起點格（格心最近路網節點，5,721 格）跑最短時間；指標＝1／2／3 小時內可達 GHSL 人口、到最近大都市主站（臺北、板橋、桃園、臺中、臺南、高雄）時間、人口加權平均旅行時間；全運具與純開車各算自由車流與尖峰兩版，增益＝兩者之差。",
      note: "DISPLAY_ONLY（尚未入分析倉庫）。理想規則的情境推演，非實測：鐵道與航班取 TDX 定期時刻表每段最快一班、不計等車與班次頻率，換車 +5 分、台鐵↔高鐵 8 分、取車／進站 5 分、機場報到 40 分；開車用 OSM 路網類別車速（自由車流）或【推估】尖峰係數（僅台北市區有 VD 實測）；船班航行時間含第三方公告與 4 條【估算】，不反映停航與班次；離島未計班次頻率，常停航的航線仍算可達。起點格心離路網 >3 km 者未計算；720 分內到不了標未涵蓋（不是 0）。分析專題：taipei-gis-analytics/docs/topic-research/transit_reach/",
    },
    dataClass: "D",
    source: { kind: "custom", note: "公開模擬資料家族（src/data/simBundle.ts）：https://data.itsmigu.com/sim/v1/transit_reach/current.json → <bundle_version>/bundle.json → grid/res7.json（bundle.json files[] 驗 sha256）；hook 以 h3 cellToBoundary 產面、全部指標寫進 properties，切指標只改 paint 的 get 欄位；斷點讀 bundle.json layers[reach_grid].breaks" },
    legend: "transitReachGrid",
    popup: "transitReachGrid",
    params: { count: 4, kinds: ["slider", "select", "select", "select"] },
    description: "情境推演；全台 H3 res 7 網格從每格出發的交通可及性：1／2／3 小時內可達人口、到最近大都市主站時間、人口加權平均旅行時間，可切全運具（台鐵＋高鐵＋航班＋船班＋開車）／純開車／增益與自由車流／尖峰（推估）。理想規則的情境推演，非實測：鐵道與航班取 TDX 定期時刻表每段最快一班、不計等車與班次頻率，換車 +5 分、台鐵↔高鐵 8 分、取車／進站 5 分、機場報到 40 分；開車用 OSM 路網類別車速（自由車流）或【推估】尖峰係數（僅台北市區有 VD 實測）；船班航行時間含第三方公告與 4 條【估算】，不反映停航與班次；離島未計班次頻率，常停航的航線仍算可達。來源：OpenStreetMap（ODbL）、GHSL GHS-POP R2023A（CC BY 4.0）、TDX 運輸資料流通服務（政府資料開放授權）。",
    topics: ["交通", "可及性", "模擬", "情境推演", "推估", "鐵道", "人口"],
  },
  transitReachPlayback: {
    key: "transitReachPlayback",
    expandable: true,
    country: "SIM", section: { theme: "全台交通可及性", group: "交通可及性" },
    ...layerName({ zh: "單一起點到達時間", qualifier: "推估・情境推演" }),
    color: TRANSIT_REACH_COLOR,
    icon: Timer,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "taipei-gis-analytics transit_reach（G28 P5）：252 個台鐵／高鐵車站起點 × 運具組合（台鐵＋開車、台鐵＋高鐵＋開車、全運具、純開車）× 車速（自由車流／尖峰）預算每個 H3 res 8 陸地格（56,149 格）的最早到達時間（Uint16，0.1 分），共 1,992 檔；前端只播放，不重算。",
      note: "DISPLAY_ONLY（尚未入分析倉庫）。理想規則的情境推演，非實測：鐵道與航班取 TDX 定期時刻表每段最快一班、不計等車與班次頻率，換車 +5 分、台鐵↔高鐵 8 分、取車／進站 5 分、機場報到 40 分；開車用 OSM 路網類別車速（自由車流）或【推估】尖峰係數（僅台北市區有 VD 實測）；船班航行時間含第三方公告與 4 條【估算】，不反映停航與班次；離島未計班次頻率，常停航的航線仍算可達。高鐵站起點沒有「台鐵＋開車」組合。分析專題：taipei-gis-analytics/docs/topic-research/transit_reach/",
    },
    dataClass: "D",
    source: { kind: "custom", note: "公開模擬資料家族（src/data/simBundle.ts）：https://data.itsmigu.com/sim/v1/transit_reach/current.json → <bundle_version>/bundle.json → cells.json、origins.json、routes.json、od/{speed}/{mode}/{origin}.u16（files_od.json 清單驗 sha256，切起點才抓一檔 112 KB）；自訂 WebGL 圖層 transitReachCustomLayer 每幀只更新時間 uniform；等時線切起點時前端 d3-contour 算一次" },
    legend: "transitReachPlayback",
    popup: "transitReachPlayback",
    // 預設（起點清單未載入）只顯示 primary 的縣市列；車站列在選項 ≥2 時才出現
    params: { count: 7, kinds: ["slider", "linkedSelect", "select", "select", "select", "toggle", "playback"] },
    description: "情境推演；選一個台鐵／高鐵車站出發，播放 0–12 小時內交通可及範圍逐步擴張（H3 res 8 網格，前 2 小時每 15 分一階、之後每 30 分；整點等時線）。可切運具組合、自由車流／尖峰（推估），以及比較模式：航班／船班或高鐵讓哪裡提早 10 分以上。航班、船班畫成虛線。理想規則的情境推演，非實測：鐵道與航班取 TDX 定期時刻表每段最快一班、不計等車與班次頻率，換車 +5 分、台鐵↔高鐵 8 分、取車／進站 5 分、機場報到 40 分；開車用 OSM 路網類別車速（自由車流）或【推估】尖峰係數（僅台北市區有 VD 實測）；船班航行時間含第三方公告與 4 條【估算】，不反映停航與班次；離島未計班次頻率，常停航的航線仍算可達。來源：OpenStreetMap（ODbL）、GHSL GHS-POP R2023A（CC BY 4.0）、TDX 運輸資料流通服務（政府資料開放授權）。",
    topics: ["交通", "可及性", "等時圈", "模擬", "情境推演", "推估", "鐵道", "航班", "船班"],
  },
  transitAccessGrid: {
    key: "transitAccessGrid",
    expandable: true,
    country: "SIM", section: { theme: "雙北大眾運輸可及性", group: "大眾運輸可及性" },
    ...layerName({ zh: "網格大眾運輸可及性", qualifier: "推估・情境推演" }),
    color: TRANSIT_ACCESS_COLOR,
    icon: Hexagon,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "taipei-gis-analytics transit_access P2：雙北每個有人口的 H3 res9 格（15,979 格）到最近醫院、中大型超市、學校（國小／國中／高中職）、金融（分行＋郵局）的大眾運輸旅行時間；反向計算（據點→格，4,018 個據點依 res10 合併成 3,159 個計算起點，含雙北界外 8 km 據點），60 分窗、最多 3 次轉乘、上限 120 分；5 時段 × 公車表定／GPS 兩版；另算開車（自由車流）到最近據點；人口 GHSL 2020 重算到 res9。",
      note: "DISPLAY_ONLY（尚未入分析倉庫）。情境推演，非實測：以 TDX 時刻表（捷運、臺鐵、高鐵、公路客運、雙北與桃園／基隆市區公車）建 GTFS，用 r5 計算大眾運輸＋步行（每段步行上限 15 分）在時間窗內每分鐘出發的旅行時間分位數（P5 運氣好／P50 一般／P95 運氣差）；公車分表定版與 GPS 實際行駛版（雙北公車 GPS 反推實際班次；桃園、基隆兩版都是表定）。與 TDX、Google 路線規劃抽樣對照，單一格誤差約 10 分、模擬可能偏樂觀 0–6 分，只適合看量級。三級分區門檻（可行／邊緣／依賴私人運具）是假設值、網站上可調，結果對開車基準很敏感。反向計算（回程語意）與去程抽樣平均絕對差 4–5 分。最近據點時間＝各據點分位數的最小值（偏保守）；時間內可達比例由 5 個分位數推得下界。雙北以外未涵蓋。分析專題：taipei-gis-analytics/docs/topic-research/transit_access/",
    },
    dataClass: "D",
    source: { kind: "custom", note: "公開模擬資料家族（src/data/simBundle.ts）：https://data.itsmigu.com/sim/v1/transit_access/current.json → <bundle_version>/bundle.json → grid/cells.json、facilities.json、car.u8、grid/<network>/<slot>/{near.u8,count.u16,arg.u16}（bundle.json files[] 驗 sha256；切時段／版本才抓該組約 1.5 MB）；hook 以 h3 cellToBoundary 產面，目前類別原始值寫進 properties，指標／分位數／門檻只改 paint expression" },
    legend: "transitAccessGrid",
    popup: "transitAccessGrid",
    // 預設指標＝三級分區：據點數門檻（count）與可達時間 T（night）的控件隱藏
    params: { count: 11, kinds: ["slider", "select", "select", "select", "select", "select", "slider", "slider", "slider", "slider", "toggle"] },
    description: "情境推演；雙北每個有人口的 H3 res9 網格搭大眾運輸＋步行到最近醫院、超市、學校、金融據點要多久：可切時段（平日尖峰／離峰／深夜、週六、週日）、公車表定或 GPS 實際行駛版與兩版比較，指標有最近據點時間、時間內可達據點數、等車不確定（P95−P5）、大眾運輸÷開車、三級分區（門檻可調）、時間內可達比例。情境推演，非實測：以 TDX 時刻表（捷運、臺鐵、高鐵、公路客運、雙北與桃園／基隆市區公車）建 GTFS，用 r5 計算大眾運輸＋步行（每段步行上限 15 分）在時間窗內每分鐘出發的旅行時間分位數（P5 運氣好／P50 一般／P95 運氣差）；公車分表定版與 GPS 實際行駛版（雙北公車 GPS 反推實際班次；桃園、基隆兩版都是表定）。與 TDX、Google 路線規劃抽樣對照，單一格誤差約 10 分、模擬可能偏樂觀 0–6 分，只適合看量級。來源：TDX 運輸資料流通服務（政府資料開放授權）、OpenStreetMap（ODbL）、GHSL GHS-POP R2023A（CC BY 4.0）、醫院（衛福部，Pulse 醫院圖層）、學校（EduGis 113 學年，授權未標示）、金融機構分支（data.gov.tw 24323，政府資料開放授權）、郵局（授權未標示）。",
    topics: ["交通", "大眾運輸", "可及性", "公車", "捷運", "醫院", "學校", "超市", "模擬", "情境推演", "推估", "人口"],
  },
  transitAccessPlayback: {
    key: "transitAccessPlayback",
    expandable: true,
    country: "SIM", section: { theme: "雙北大眾運輸可及性", group: "大眾運輸可及性" },
    ...layerName({ zh: "單一起點大眾運輸擴張", qualifier: "推估・情境推演" }),
    color: TRANSIT_ACCESS_COLOR,
    icon: Timer,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "taipei-gis-analytics transit_access P1：8 個起點（臺北車站、板橋、淡水、汐止、三峽、新店安坑、內湖科學園區、土城頂埔）× 5 時段 × 公車表定／GPS 兩版，到雙北每個 H3 res9 格（25,592 格）的大眾運輸旅行時間 P5／P50／P95（120 分窗、上限 240 分）；前端只播放，不重算。",
      note: "DISPLAY_ONLY（尚未入分析倉庫）。情境推演，非實測：以 TDX 時刻表（捷運、臺鐵、高鐵、公路客運、雙北與桃園／基隆市區公車）建 GTFS，用 r5 計算大眾運輸＋步行（每段步行上限 15 分）在時間窗內每分鐘出發的旅行時間分位數（P5 運氣好／P50 一般／P95 運氣差）；公車分表定版與 GPS 實際行駛版（雙北公車 GPS 反推實際班次；桃園、基隆兩版都是表定）。與 TDX、Google 路線規劃抽樣對照，單一格誤差約 10 分、模擬可能偏樂觀 0–6 分，只適合看量級。240 分內到不了標不可達（不是 0）。雙北以外未涵蓋。分析專題：taipei-gis-analytics/docs/topic-research/transit_access/",
    },
    dataClass: "D",
    source: { kind: "custom", note: "公開模擬資料家族（src/data/simBundle.ts）：https://data.itsmigu.com/sim/v1/transit_access/current.json → <bundle_version>/bundle.json → single/cells.json、origins.json、single/<network>/<slot>/<origin>.u8（每檔 77 KB，切起點／時段／版本才抓）；沿用 transitReachCustomLayer 自訂 WebGL 圖層（另給 id），每幀只更新時間 uniform；比較模式 PuOr 雙向分色" },
    legend: "transitAccessPlayback",
    popup: "transitAccessPlayback",
    params: { count: 6, kinds: ["slider", "select", "select", "select", "select", "playback"] },
    description: "情境推演；從雙北 8 個起點之一出發，播放 0–4 小時內搭大眾運輸＋步行可到範圍逐步擴張（H3 res9 網格，前 2 小時每 15 分一階、之後每 30 分），可切時段、分位數（P5 運氣好／P50 一般／P95 運氣差）與公車表定／GPS 實際行駛版；比較模式顯示 GPS 版比表定版早或晚到多少。情境推演，非實測：以 TDX 時刻表（捷運、臺鐵、高鐵、公路客運、雙北與桃園／基隆市區公車）建 GTFS，用 r5 計算大眾運輸＋步行（每段步行上限 15 分）在時間窗內每分鐘出發的旅行時間分位數（P5 運氣好／P50 一般／P95 運氣差）；公車分表定版與 GPS 實際行駛版（雙北公車 GPS 反推實際班次；桃園、基隆兩版都是表定）。與 TDX、Google 路線規劃抽樣對照，單一格誤差約 10 分、模擬可能偏樂觀 0–6 分，只適合看量級。來源：TDX 運輸資料流通服務（政府資料開放授權）、OpenStreetMap（ODbL）、GHSL GHS-POP R2023A（CC BY 4.0）、醫院（衛福部，Pulse 醫院圖層）、學校（EduGis 113 學年，授權未標示）、金融機構分支（data.gov.tw 24323，政府資料開放授權）、郵局（授權未標示）。",
    topics: ["交通", "大眾運輸", "可及性", "等時圈", "公車", "捷運", "模擬", "情境推演", "推估"],
  },
  bridgeRainThresholds: {
    key: "bridgeRainThresholds",
    country: "TW", section: { theme: "交通 Move", group: "路網結構 Network Structures" },
    ...layerName({ zh: "一級監控橋梁參考雨量" }),
    expandable: true,
    color: "#ef4444",
    icon: Network,
    upstream: { status: "verified", datasets: [{ datasetId: "rain_gauge_stations", confidence: "MED" }], processing: "前期記錄的公路局 115 年第 4 版一級監控橋梁表參考測站及雨量條件，配對 CWA latest 觀測；現行表版次待覆核，橋位為 OSM 同名候選中心點。" },
    dataClass: "D",
    source: { kind: "custom", note: "useBridgeRainLayer 從 Supabase get_rain_gauge_latest 讀取即時雨量，依前期記錄的公路局 1150904 門檻計算雨量條件；現行來源版本待覆核，非封橋或安全狀態。" },
    legend: "bridgeRainThresholds",
    popup: "bridgeRainThresholds",
    params: { count: 1, kinds: ["slider"] },
    description: "10 座公路局一級監控橋梁的參考雨量試點；表版次待覆核，缺測與未覆核條件顯示未知，位置為 OSM 同名候選。",
    topics: ["交通", "橋梁", "雨量", "監控"],
  },
  // 日本第二輪 C083（2026-11-06）：警察庁 2025 本票人身事故點位；對應台灣 trafficAccidents2025。見 analytics docs/handoff/jp-c083-traffic-accidents.md
  jpTrafficAccidents2025: {
    key: "jpTrafficAccidents2025",
    country: "JP", section: { theme: "執法治安", group: "交通事故" },
    ...layerName({ zh: "人身交通事故", alt: "人身事故", qualifier: "2025" }),
    expandable: true,
    color: JP_TRAFFIC_ACCIDENT_SEVERITY_OPTIONS[1].color,
    icon: CarFront,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "jp_traffic_accidents_2025", confidence: "HIGH" }],
      processing: "analytics pipelines/world/jp_traffic_accidents_2025：本票 287,023 件，度分秒×1000 換十進位，缺座標 3 件剔除 → 287,020 點；PMTiles z5–12（z12 全點，以下抽稀只供熱區）",
      note: "警察庁 2025 年本票＝2025 年計入統計的人身事故（約 97% 發生於 2025 年，約 3% 為 2024 年以前發生、2025 年才計入；2026-10-01 公開）；物損事故不在本票，未涵蓋；年齢等當事者屬性不收；PDL1.0",
    },
    dataClass: "B",
    source: { kind: "pmtiles", sourceId: "jp-traffic-accidents-2025", url: "./world/jp_traffic_accidents_2025.pmtiles", sourceLayer: "jp_traffic_accidents_2025", minzoom: 5, maxzoom: 12 },
    legend: "jpTrafficAccidents2025",
    popup: "jpTrafficAccidents2025",
    params: { count: 4, kinds: ["multiSelect", "multiSelect", "slider", "slider"] },
    description: "警察庁 2025 年本票（2025 年計入統計）全日本人身交通事故 28.7 萬件（死亡 2,495 件、負傷 28.5 萬件），可依事故內容與事故類型篩選；物損事故未納入",
    topics: ["世界", "日本", "治安", "交通事故", "傷亡", "道路安全"],
  },

  // ⚠️ GIS_LAYERS 裡它的 layer id 陣列是**常數引用**（PLA_ACTIVITY_CLICK_LAYERS），
  //    字面陣列解析器抓不到 → 需 extractGisConstRefTypes 才驗得出 popup 宣告為真。
  plaActivity: {
    key: "plaActivity",
    country: "TW", section: { theme: "情勢 Situation", group: "軍事" },
    ...layerName({ zh: "共機活動區", alt: "PLA Activity" }),
    expandable: true,
    color: "#38bdf8",
    icon: PlaneTakeoff,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "pla_activity", confidence: "HIGH" }],
      note: "共機活動區多邊形（spatial.pla_tracks，migration 330）。幾何由國防部每日航跡示意圖"
        + "向量化而來 — 依示意圖描繪之活動區域、非精確航跡；方法見 "
        + "taipei-gis-analytics/docs/topic-research/defense_pla/shape-extraction-methodology.md。"
        + "popup 的架次／逾越中線數值另讀 live.pla_activity_daily（同一 catalog dataset）",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "usePlaActivityLayer 自行接線：Supabase RPC get_pla_tracks_range / get_pla_activity_range 餵自建的 pla-activity source（走廊藍為 LAYER_COLORS，不規則活動區另用紫，見 plaTracksLoader.PLA_KIND_COLORS）",
    },
    legend: "plaActivity",
    popup: "plaActivity",
    params: { count: 5, kinds: ["multiSelect", "select", "toggle", "slider", "toggle"] },
    description: "國防部每日航跡示意圖向量化的共機活動區（⚠️ 是活動區域非精確航跡）",
    topics: ["情勢", "軍事", "國防"],
  },

  // ⚠️ 同 plaActivity：GIS_LAYERS 用**常數引用**（VESSEL_WATCH_CLICK_LAYERS），
  //    非字面陣列。點層排在 plaActivity 之前 —— first-hit-wins，船點若排在
  //    共機活動區大面積 polygon 之後，海峽內的船會點不到。
  vesselWatch: {
    key: "vesselWatch",
    country: "TW", section: { theme: "情勢 Situation", group: "軍事" },
    ...layerName({ zh: "特殊船舶", alt: "Vessel Watch" }),
    expandable: true,
    // rose-400：刻意與 `ships`（#1ad9e5 青）拉開 —— 兩層同時開時要一眼分得出
    color: "#fb7185",
    icon: Radar,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "ship", confidence: "HIGH" }],
      note: "gis-platform migration 339/340；設計文件 mini-taiwan-pulse/docs/archive/2026-10-04/proposal/vessel-watch-layer.md",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useVesselWatchLayer 自行接線（無 OVERLAY_REGISTRY entry）：Supabase RPC "
        + "get_vessel_watch_current（最後已知位置）/ get_vessel_watch_trails（軌跡視窗）"
        + "餵自建的 vessel-watch-current（circle）與 vessel-watch-trails（line）兩個 source。"
        + "分類色票 SSOT 在 data/vesselWatchTypes.ts（loader / 圖例 / popup 三邊共用）",
    },
    legend: "vesselWatch",
    popup: "vesselWatch",
    params: { count: 4, kinds: ["multiSelect", "slider", "slider", "toggle"] },
    description: "台灣周邊海域的海警／海巡／科研船／軍艦即時位置與軌跡（AIS）",
    topics: ["情勢", "軍事", "海域", "船舶"],
  },

  // G36（2026-10-31）：射擊公告是有期間的臨時範圍，不是即時狀態
  firingNoticeAreas: {
    key: "firingNoticeAreas",
    country: "TW", section: { theme: "情勢 Situation", group: "軍事" },
    ...layerName({ zh: "射擊公告區", alt: "Live-fire Notice Areas" }),
    expandable: true,
    color: FIRING_AGENCY_OPTIONS[0].color,
    icon: Crosshair,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "data.gov.tw 136419 海軍實彈射擊公告（2025-07-31～08-31，94 則）＋143315 海巡署射擊通報（2024-03～2026-03，93 則），下載 2026-10-31；不收聯絡電話",
      note: "analytics pipelines/sentinel/registry/regulations.yaml 有登記 136419，尚無 catalog；公告範圍與期間，非即時狀態",
    },
    dataClass: "A",
    source: [
      { kind: "geojson", sourceId: "firing-notice-areas", url: "./marine/firing_notice_areas.geojson" },
      { kind: "geojson", sourceId: "firing-notice-areas-points", url: "./marine/firing_notice_areas.geojson" },
    ],
    legend: "firingNoticeAreas",
    popup: "firingNoticeAreas",
    params: { count: 4, kinds: ["select", "multiSelect", "slider", "slider"] },
    description: "海軍實彈射擊公告與海巡署射擊通報的公告範圍（各有起訖期間；資料皆為過去公告，非即時狀態）",
    topics: ["情勢", "軍事", "射擊", "海域"],
  },
  // ══════════════════════════════════════════════════════════════
  //  Phase 2 批 2 —— 基礎建設 Infrastructure 11 層
  //  批次搬移的機械化基準線：**11/11 都是 dataClass A**（單一 geojson +
  //  OVERLAY_REGISTRY 驅動，無 pmtiles、無 dynamicData），形狀完全同構。
  //
  //  ⚠️ 兩個容易寫錯的地方：
  //  1. **合法無 legend**：11 層裡 7 層 LEGEND_REGISTRY 根本沒覆蓋（單色 POI，
  //     UX 鐵則 2 的圖例要求不適用）→ legend 照實填 `null`。判準是機械的：
  //     **key 不在 LEGEND_REGISTRY 任何 entry 的 keys 裡就是 null**，不要看圖層
  //     「感覺該有圖例」就發明一個 id —— 那會讓 Phase 3 派生出一個不存在的圖例。
  //     真的有圖例的只有 submarineCables / landingStations / govServiceOffices /
  //     publicToilets 4 層，且各自獨佔（依拍板④ legend id 退化成同名）。
  //  2. **popup 11/11 都是 key 的單數形**（postOffices→postOffice、
  //     iPostBoxes→iPostBox…）。比批 1 消防的 4/5 更整齊，也因此更危險 ——
  //     肉眼掃過去像同名，只有逐 key 反查 GIS_LAYERS 才看得出差一個 s。
  //
  //  submarineCables 的 `params: null` 是**有意沒有控件**
  //  （純靜態線位），不是抽取器沒掃到。⚠️ Phase 0~3 這件事寄生在
  //  useLayerParamsRuntime 的 `return []` 字面上（emptyByDesign）；Phase 4 起
  //  本欄位就是唯一表達，由 layerConsistency.test.ts 的 NO_PARAMS_LEDGER 凍結。
  // ══════════════════════════════════════════════════════════════
  submarineCables: {
    key: "submarineCables",
    country: "WORLD", section: { theme: "全球通訊 Global Communications", group: "全球骨幹 Global Backbone" },
    ...layerName({ zh: "OSM 通訊海纜", alt: "Submarine Cable" }),
    expandable: true,
    color: "#26c6da",
    icon: Cable,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "submarine_cable", confidence: "LOW" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "submarine-cables", url: "./geo/submarine_cables.geojson" },
    legend: "submarineCables",
    popup: "submarineCable",
    params: null,
    description: "OSM 志工繪製的海纜世界概覽 104 條；OpenInfraMap 簡化線位，非完整清冊或工程圖",
    topics: ["基礎建設", "通訊", "海纜"],
  },

  landingStations: {
    key: "landingStations",
    country: "WORLD", section: { theme: "全球通訊 Global Communications", group: "全球骨幹 Global Backbone" },
    ...layerName({ zh: "OSM 海纜登陸站", alt: "Landing Station" }),
    expandable: true,
    color: "#ffb74d",
    icon: Radio,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "submarine_cable", confidence: "LOW" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "landing-stations", url: "./geo/landing_stations.geojson" },
    legend: "landingStations",
    popup: "landingStation",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "OSM crowd 海纜登陸站 58 處；標註不完整，空白區域不代表沒有設施",
    topics: ["基礎建設", "通訊", "海纜"],
  },

  internetExchangePoints: {
    key: "internetExchangePoints",
    country: "WORLD", section: { theme: "全球通訊 Global Communications", group: "網路互連 Internet Exchange" },
    ...layerName({ zh: "網際網路交換中心", alt: "Internet Exchange" }),
    expandable: true,
    color: "#22C55E",
    icon: Network,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "internet_exchange_points", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "internet-exchange-points",
      url: "./geo/internet_exchange_points.geojson",
    },
    legend: "internetExchangePoints",
    popup: "internetExchangePoint",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "PCH Active IXP Directory 全球網際網路交換中心點位；顏色為洲區、大小為參與者數",
    topics: ["通訊", "網際網路", "IXP", "全球"],
  },

  osmCommunicationSites: {
    key: "osmCommunicationSites",
    country: "WORLD", section: { theme: "全球通訊 Global Communications", group: "群眾無線站點 Crowdsourced Wireless Sites" },
    ...layerName({ zh: "OSM 通訊塔候選點概覽", alt: "OpenStreetMap Communication Candidates" }),
    expandable: true,
    color: "#38BDF8",
    icon: Radio,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "osm_communication_sites", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "osm-communication-sites", url: "./geo/osm_communication_sites.geojson" },
    legend: "osmCommunicationSites",
    popup: "osmCommunicationSite",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "OpenStreetMap mapped communication candidates；全球區域抽樣，非官方且不完整",
    topics: ["通訊", "行動網路", "OpenStreetMap", "全球"],
  },

  ripeAtlasProbes: {
    key: "ripeAtlasProbes",
    country: "WORLD", section: { theme: "全球通訊 Global Communications", group: "量測節點 Measurement Nodes" },
    ...layerName({ zh: "RIPE Atlas 連線量測節點", alt: "Connected Probes" }),
    expandable: true,
    color: "#22D3EE",
    icon: Activity,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "ripe_atlas_probes", confidence: "HIGH" }],
      note: "RIPE Atlas public probe metadata 3,000／13,534 點穩定概覽；座標保留 80–400m obfuscation。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "ripe-atlas-probes", url: "./geo/ripe_atlas_probes.geojson" },
    legend: "ripeAtlasProbes",
    popup: "ripeAtlasProbe",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "RIPE Atlas 連線量測探針；座標經 80–400m 模糊化，存在志願者偏差",
    topics: ["通訊", "網路量測", "RIPE Atlas", "全球"],
  },

  ooklaMobilePerformance: {
    key: "ooklaMobilePerformance",
    country: "WORLD", section: { theme: "全球通訊 Global Communications", group: "網路效能格網 Network Performance Grid" },
    ...layerName({ zh: "Ookla 行動網路效能格網", alt: "Mobile Performance Grid" }),
    expandable: true,
    color: "#F46D43",
    icon: Grid3x3,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "network_performance_grid", confidence: "HIGH" }],
      note: "Ookla Speedtest 使用者樣本聚合格網；非 coverage map；CC BY-NC-SA 4.0。2026-Q1 官方 z16 Parquet 聚合，產物為 --slim（整層常數在 FeatureCollection metadata／前端 OOKLA_GRID_META，不逐格重複）。",
    },
    dataClass: "B",
    source: { kind: "pmtiles", sourceId: "ookla-mobile-global", url: "./geo/ookla_mobile_global_20260930_t3.pmtiles", sourceLayer: "ookla", minzoom: 0, maxzoom: 6 },
    legend: "ooklaPerformanceGrid",
    popup: "ooklaMobileGrid",
    params: { count: 3, kinds: ["select", "select", "slider"] },
    description: "全球格網可切三種大小（約 500 km／156 km／78 km）；Ookla Speedtest 行動網路下載／上傳／延遲聚合格網；使用者樣本，不代表覆蓋範圍",
    topics: ["通訊", "網路效能", "Ookla", "全球"],
  },

  ooklaFixedPerformance: {
    key: "ooklaFixedPerformance",
    country: "WORLD", section: { theme: "全球通訊 Global Communications", group: "網路效能格網 Network Performance Grid" },
    ...layerName({ zh: "Ookla 固定網路效能格網", alt: "Fixed Performance Grid" }),
    expandable: true,
    color: "#FDAE61",
    icon: Grid3x3,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "network_performance_grid", confidence: "HIGH" }],
      note: "Ookla Speedtest 使用者樣本聚合格網；非 coverage map；CC BY-NC-SA 4.0。2026-Q1 官方 z16 Parquet 聚合，產物為 --slim（整層常數在 FeatureCollection metadata／前端 OOKLA_GRID_META，不逐格重複）。",
    },
    dataClass: "B",
    source: { kind: "pmtiles", sourceId: "ookla-fixed-global", url: "./geo/ookla_fixed_global_20260930_t3.pmtiles", sourceLayer: "ookla", minzoom: 0, maxzoom: 6 },
    legend: "ooklaPerformanceGrid",
    popup: "ooklaFixedGrid",
    params: { count: 3, kinds: ["select", "select", "slider"] },
    description: "全球格網可切三種大小（約 500 km／156 km／78 km）；Ookla Speedtest 固定網路下載／上傳／延遲聚合格網；使用者樣本，不代表覆蓋範圍",
    topics: ["通訊", "網路效能", "Ookla", "全球"],
  },

  ooklaMobileTaiwan: {
    key: "ooklaMobileTaiwan",
    country: "TW", section: { theme: "通訊 Telecom", group: "網路效能格網 Network Performance Grid" },
    ...layerName({ zh: "Ookla 台灣行動細格", alt: "Taiwan Mobile Fine Grid" }),
    expandable: true,
    color: "#F46D43",
    icon: Grid3x3,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "network_performance_grid_tw", confidence: "HIGH" }],
      note: "Ookla Speedtest 使用者樣本聚合格網；非 coverage map；CC BY-NC-SA 4.0。2026-Q1 官方 z16 Parquet 聚合，產物為 --slim（整層常數在 FeatureCollection metadata／前端 OOKLA_GRID_META，不逐格重複）。",
    },
    dataClass: "B",
    source: [
      { kind: "pmtiles", sourceId: "ookla-tw-z14-mobile", url: "./geo/ookla_tw_z14.pmtiles", sourceLayer: "mobile", minzoom: 6, maxzoom: 14 },
      { kind: "pmtiles", sourceId: "ookla-tw-z16-mobile", url: "./geo/ookla_tw_z16.pmtiles", sourceLayer: "mobile", minzoom: 15, maxzoom: 16 },
    ],
    legend: "ooklaPerformanceGrid",
    popup: "ooklaMobileGrid",
    params: { count: 2, kinds: ["select", "slider"] },
    description: "台灣範圍行動網路細格：約 2.4 km，放大後自動換成 610 m 原始格；使用者樣本，不代表覆蓋範圍",
    topics: ["通訊", "網路效能", "Ookla", "台灣"],
  },

  ooklaFixedTaiwan: {
    key: "ooklaFixedTaiwan",
    country: "TW", section: { theme: "通訊 Telecom", group: "網路效能格網 Network Performance Grid" },
    ...layerName({ zh: "Ookla 台灣固定網路細格", alt: "Taiwan Fixed Fine Grid" }),
    expandable: true,
    color: "#4575B4",
    icon: Grid3x3,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "network_performance_grid_tw", confidence: "HIGH" }],
      note: "Ookla Speedtest 使用者樣本聚合格網；非 coverage map；CC BY-NC-SA 4.0。2026-Q1 官方 z16 Parquet 聚合，產物為 --slim（整層常數在 FeatureCollection metadata／前端 OOKLA_GRID_META，不逐格重複）。",
    },
    dataClass: "B",
    source: [
      { kind: "pmtiles", sourceId: "ookla-tw-z14-fixed", url: "./geo/ookla_tw_z14.pmtiles", sourceLayer: "fixed", minzoom: 6, maxzoom: 14 },
      { kind: "pmtiles", sourceId: "ookla-tw-z16-fixed", url: "./geo/ookla_tw_z16.pmtiles", sourceLayer: "fixed", minzoom: 15, maxzoom: 16 },
    ],
    legend: "ooklaPerformanceGrid",
    popup: "ooklaFixedGrid",
    params: { count: 2, kinds: ["select", "slider"] },
    description: "台灣範圍固定網路細格：約 2.4 km，放大後自動換成 610 m 原始格；WiFi／乙太連線的測速樣本",
    topics: ["通訊", "網路效能", "Ookla", "台灣"],
  },

  convenienceStores: {
    key: "convenienceStores",
    country: "TW", section: { theme: "基礎建設 Infrastructure", group: "郵政與便民 Postal & Services" },
    ...layerName({ zh: "超商", alt: "Convenience Store" }),
    expandable: true,
    color: "#26c6da",
    icon: Store,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "convenience_store", confidence: "MED" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "convenience-stores", url: "./geo/convenience_stores.geojson" },
    legend: "convenienceStores",
    popup: "convenienceStore",
    params: { count: 3, kinds: ["slider", "palette", "slider"] },
    description: "全台便利商店點位（單色 POI，無圖例）",
    topics: ["基礎建設", "零售", "生活機能"],
  },

  postOffices: {
    key: "postOffices",
    country: "TW", section: { theme: "基礎建設 Infrastructure", group: "郵政與便民 Postal & Services" },
    ...layerName({ zh: "郵局", alt: "Post Office" }),
    expandable: true,
    color: "#d32f2f",
    icon: Mail,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "post_offices", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "post-offices", url: "./civic_facilities/post_offices_national.geojson" },
    legend: null,
    popup: "postOffice",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "中華郵政郵局據點全國 1,278 處",
    topics: ["基礎建設", "郵政", "公共服務"],
  },

  iPostBoxes: {
    key: "iPostBoxes",
    country: "TW", section: { theme: "基礎建設 Infrastructure", group: "郵政與便民 Postal & Services" },
    ...layerName({ zh: "i郵箱", alt: "iPost Box" }),
    expandable: true,
    color: "#ef6c00",
    icon: PackageCheck,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "ibox", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "ipost-boxes", url: "./civic_facilities/ibox_national.geojson" },
    legend: null,
    popup: "iPostBox",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "中華郵政 i郵箱智慧包裹櫃全國 2,345 處",
    topics: ["基礎建設", "郵政", "物流"],
  },

  communityCenters: {
    key: "communityCenters",
    country: "TW", section: { theme: "基礎建設 Infrastructure", group: "郵政與便民 Postal & Services" },
    ...layerName({ zh: "活動中心（部分縣市）", alt: "Community Center" }),
    expandable: true,
    color: "#26a69a",
    icon: Users,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "community_centers", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "community-centers", url: "./civic_facilities/community_centers_national.geojson" },
    legend: null,
    popup: "communityCenter",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "村里活動中心 1,794 處（⚠️ 非全國，僅有開放資料的縣市）",
    topics: ["基礎建設", "社區", "公共服務"],
  },

  govServiceOffices: {
    key: "govServiceOffices",
    country: "TW", section: { theme: "基礎建設 Infrastructure", group: "郵政與便民 Postal & Services" },
    ...layerName({ zh: "機關便民據點", alt: "Gov Service Office" }),
    expandable: true,
    color: "#8d6e63",
    icon: Landmark,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "gov_service_offices", confidence: "HIGH" }, { datasetId: "household_registration_offices", confidence: "MED" }], processing: "analytics civic_facilities/household_registration_offices 7437：戶政司 368 列＝主所 210＋轄下辦公據點 158；離線 geocode 305＋Google 門牌級補解 32＝337（main 194／branch 143），本層只補 branch 143 點（新檔名 household_registration_offices_7437_v2.pmtiles），15 筆無法定位未上圖；主所以站上名冊為準", note: "戶政辦公據點位置依地址推定；另 15 處無法定位未上圖。",
    },
    dataClass: "B",
    source: [
      { kind: "geojson", sourceId: "gov-service-offices", url: "./civic_facilities/gov_service_offices_national.geojson" },
      { kind: "pmtiles", sourceId: "gov-service-offices-hro-branch", url: "./civic_facilities/household_registration_offices_7437_v2.pmtiles", sourceLayer: "household_registration_offices", minzoom: 4, maxzoom: 14 },
    ],
    legend: "govServiceOffices",
    popup: ["govServiceOffice", "householdRegistrationBranch"],
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "各級機關便民服務據點全國 702 處，另含戶政事務所轄下辦公據點 143 處（可與主所分開篩選）",
    topics: ["基礎建設", "行政", "公共服務"],
  },

  publicLibraries: {
    key: "publicLibraries",
    country: "TW", section: { theme: "文化 Culture", group: "設施 Facilities" },
    ...layerName({ zh: "公共圖書館", alt: "Public Library" }),
    expandable: true,
    color: "#5c6bc0",
    icon: BookOpen,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "public_libraries", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "public-libraries", url: "./culture/public_libraries_national.geojson" },
    legend: null,
    popup: "publicLibrary",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "公共圖書館全國 634 處（含分館；與「圖書館即時座位」是不同圖層）",
    topics: ["基礎建設", "圖書館", "公共服務"],
  },

  welfareCenters: {
    key: "welfareCenters",
    country: "TW", section: { theme: "社福長照 Welfare", group: "公部門與民間" },
    ...layerName({ zh: "社福中心", alt: "Welfare Center" }),
    expandable: true,
    color: "#ec407a",
    icon: HeartHandshake,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "welfare_centers", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "welfare-centers", url: "./civic_facilities/welfare_centers_national.geojson" },
    legend: null,
    popup: "welfareCenter",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "社會福利服務中心全國 157 處",
    topics: ["基礎建設", "社福", "公共服務"],
  },

  animalAdoption: {
    key: "animalAdoption",
    country: "TW", section: { theme: "動物福利 Animal Welfare", group: "認領養與收容 Adoption & Shelter" },
    ...layerName({ zh: "待認領養動物", alt: "Animal Adoption" }),
    expandable: true,
    color: "#f59e0b",
    icon: PawPrint,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "animal_adoption", confidence: "HIGH" }],
      note: "農業部動物認領養每日快照；地圖顯示收容所摘要，不直接載入個體清單。",
    },
    dataClass: "D",
    source: { kind: "custom", note: "Supabase shelter-summary RPC 由 useAnimalAdoptionLayer 動態建立 GeoJSON source/circle layers" },
    legend: "animalAdoption",
    popup: "animalAdoption",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "各公立收容所待認領養動物數量（每日快照，缺值不補 0）",
    topics: ["動物福利", "認領養", "收容所", "時序"],
  },

  animalShelterPressure: {
    key: "animalShelterPressure",
    country: "TW", section: { theme: "動物福利 Animal Welfare", group: "收容成果與壓力" },
    ...layerName({ zh: "收容壓力", alt: "Shelter Pressure" }),
    expandable: true,
    color: "#f97316",
    icon: PawPrint,
    upstream: {
      status: "verified",
      datasets: [
        { datasetId: "animal_shelter_pressure_monthly", confidence: "HIGH" },
        { datasetId: "animal_shelter_outcomes_monthly", confidence: "HIGH" },
      ],
      note: "農業部收容所官方月報；壓力只採同一官方來源的在養量／容量，不跨源混加。",
    },
    dataClass: "D",
    source: { kind: "custom", note: "Supabase monthly-pressure RPC 以 feature-state 套用既有 NLSC county_boundary PMTiles，不另載縣市幾何" },
    legend: "animalShelterPressure",
    popup: "animalShelterPressure",
    params: { count: 1, kinds: ["slider"] },
    description: "各縣市收容所最新官方月報容量使用率；缺值透明、不以 0 補值",
    topics: ["動物福利", "收容所", "官方月報", "容量壓力"],
  },

  animalWelfarePoints: {
    key: "animalWelfarePoints",
    country: "TW", section: { theme: "動物福利 Animal Welfare", group: "服務據點 Service Points" },
    ...layerName({ zh: "動物服務據點", alt: "Animal Services" }),
    expandable: true,
    color: "#2563eb",
    icon: PawPrint,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "animal_service_points", confidence: "HIGH" }],
      note: "20 個官方與地方名冊來源；地圖預設只取 active、located canonical points。地方名冊為 partial coverage，不能用缺點推論無服務。",
    },
    dataClass: "D",
    source: { kind: "custom", note: "Supabase get_animal_welfare_points 以 5,000 筆 offset 分頁，useAnimalWelfarePointsLayer 建立未 cluster 的 GeoJSON circle layers" },
    legend: "animalWelfarePoints",
    popup: "animalWelfarePoints",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "全國動物醫院、寵物登記、疫苗與友善場所等服務點（7 類；約 7k active located canonical points）",
    topics: ["動物福利", "動物醫院", "寵物服務", "服務據點"],
  },

  retailMarkets: {
    key: "retailMarkets",
    country: "TW", section: { theme: "基礎建設 Infrastructure", group: "郵政與便民 Postal & Services" },
    ...layerName({ zh: "公有市場", alt: "Public Market" }),
    expandable: true,
    color: "#66bb6a",
    icon: ShoppingBasket,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "public_retail_markets", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "retail-markets", url: "./poi/public_retail_markets_national.geojson" },
    legend: null,
    popup: "retailMarket",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "公有零售市場全國 731 處",
    topics: ["基礎建設", "市場", "民生"],
  },

  publicToilets: {
    key: "publicToilets",
    country: "TW", section: { theme: "基礎建設 Infrastructure", group: "公共生活 Public Life" },
    ...layerName({ zh: "公廁", alt: "Public Toilet" }),
    expandable: true,
    color: "#7e57c2",
    icon: Toilet,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "public_toilets", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "public-toilets", url: "./environment/public_toilets_national.geojson" },
    legend: "publicToilets",
    popup: "publicToilet",
    params: { count: 4, kinds: ["multiSelect", "palette", "slider", "slider"] },
    description: "環境部列管公廁全國 13,281 座（本主題量體最大的一層）",
    topics: ["基礎建設", "公廁", "公共服務"],
  },
  // ══════════════════════════════════════════════════════════════
  //  Phase 2 批 2 —— 運動休閒 Sports & Leisure 6 層
  //  運動場館 5 層是**批 1 至今最徹底的多對一**（母體：運動部全國場館名冊
  //  約 15,000 點，catalog dataset sports/all_venues）：
  //    - 同一份 `./sports/all_venues.geojson`、同一個 sourceId `sports-venues`
  //      （5 個 OverlayConfig 各自 id 不同、sourceId 相同 → hydrate 只 fetch 一次，
  //      各層以 `場館類別` filter 切分，layer id 後綴見 sportsTypes.SPORTS_LAYERS）
  //    - 同一個 legend entry（id 取首個 key "sportsSchool"，拍板④家族共用形狀）
  //    - 同一個 popup layerType `"sportsVenue"` —— **5 → 1**，比批 1 消防的
  //      fireEvents/fireLatest 2 → 1 更極端。schema 一樣不需要改動。
  //    - 同一個 catalog dataset `all_venues`
  //  parksTaipei 則與這 5 層無關（自己的 source / legend / popup），只是同主題。
  //
  //  ⚠️ 色票：sportsTypes.ts 匯出的是 **category-keyed** 的 SPORTS_CATEGORY_COLOR
  //  （依「場館類別」欄位值分色），不是 layer-key-keyed 的 *_LAYER_COLORS 記錄，
  //  且 LAYER_COLORS 從未 import 它 —— 拍板①的「引用不複製」不適用，寫字面 hex。
  // ══════════════════════════════════════════════════════════════
  sportsSchool: {
    key: "sportsSchool",
    country: "TW", section: { theme: "運動休閒 Sports & Leisure", group: "運動場館" },
    ...layerName({ zh: "學校場館", alt: "School" }),
    expandable: true,
    color: "#5c6bc0",
    icon: GraduationCap,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "all_venues", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "sports-venues", url: "./sports/all_venues.geojson" },
    legend: "sportsSchool",
    popup: "sportsVenue",
    params: { count: 4, kinds: ["multiSelect", "palette", "slider", "slider"] },
    description: "各級學校運動場館（全國場館名冊中「學校場館」類）",
    topics: ["運動", "場館", "學校"],
  },

  sportsPublicOther: {
    key: "sportsPublicOther",
    country: "TW", section: { theme: "運動休閒 Sports & Leisure", group: "運動場館" },
    ...layerName({ zh: "其他公共場館", alt: "Other Public Venues" }),
    expandable: true,
    color: "#26a69a",
    icon: Activity,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "all_venues", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "sports-venues", url: "./sports/all_venues.geojson" },
    legend: "sportsSchool",
    popup: "sportsVenue",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "學校與國民運動中心以外的公共運動場館",
    topics: ["運動", "場館", "公共設施"],
  },

  sportsPrivate: {
    key: "sportsPrivate",
    country: "TW", section: { theme: "運動休閒 Sports & Leisure", group: "運動場館" },
    ...layerName({ zh: "民營場館", alt: "Private Venues" }),
    expandable: true,
    color: "#ef6c00",
    icon: Activity,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "all_venues", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "sports-venues", url: "./sports/all_venues.geojson" },
    legend: "sportsSchool",
    popup: "sportsVenue",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "民營運動場館（健身房／球館等商業經營場地）",
    topics: ["運動", "場館", "商業"],
  },

  sportsPark: {
    key: "sportsPark",
    country: "TW", section: { theme: "運動休閒 Sports & Leisure", group: "運動場館" },
    ...layerName({ zh: "運動公園/開放空間", alt: "Park" }),
    expandable: true,
    color: "#66bb6a",
    icon: Trees,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "all_venues", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "sports-venues", url: "./sports/all_venues.geojson" },
    legend: "sportsSchool",
    popup: "sportsVenue",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "運動公園與開放空間型場地（免費開放為主）",
    topics: ["運動", "公園", "開放空間"],
  },

  sportsCenter: {
    key: "sportsCenter",
    country: "TW", section: { theme: "運動休閒 Sports & Leisure", group: "運動場館" },
    ...layerName({ zh: "國民運動中心", alt: "Sports Center" }),
    expandable: true,
    color: "#ec407a",
    icon: Building2,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "all_venues", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "sports-venues", url: "./sports/all_venues.geojson" },
    legend: "sportsSchool",
    popup: "sportsVenue",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "各縣市國民運動中心（綜合型室內場館）",
    topics: ["運動", "場館", "公共設施"],
  },

  parksTaipei: {
    key: "parksTaipei",
    country: "TW", section: { theme: "運動休閒 Sports & Leisure", group: "公園 Parks" },
    ...layerName({ zh: "公園", alt: "Parks", qualifier: "臺北、臺中、臺南" }),
    expandable: true,
    color: "#7cb342",
    icon: Trees,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "parks", confidence: "HIGH" }],
      note: "臺北、臺中、臺南三市公園點位（public/urban/parks_taipei.geojson；key 沿用舊名）。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "parks-taipei", url: "./urban/parks_taipei.geojson" },
    legend: "parksTaipei",
    popup: "parksTaipei",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "臺北、臺中、臺南三市公園點位 2,917 處（臺北市 1,350、臺中市 1,081、臺南市 486；其他縣市未涵蓋）；公園／兒童遊戲場／綠地／鄰里公園等 7 類分色",
    topics: ["運動", "公園", "都市綠地"],
  },
  waterRecreationRestrictedAreas: {
    key: "waterRecreationRestrictedAreas", country: "TW", section: { theme: "運動休閒 Sports & Leisure", group: "水域遊憩 Water Recreation" }, ...layerName({ zh: "水域遊憩禁止／限制區", alt: "Water Recreation Restricted Areas" }), expandable: true,
    color: ATLAS_LAYER_COLORS.waterRecreationRestrictedAreas, icon: Ban,
    upstream: { status: "catalog_missing", datasets: [], processing: "data.gov.tw 38872（觀光署 CSV 頂點座標文字）→ 依數值量級判斷 TM2 121°／119°／經緯度後連線；mini scripts/fetch/fetch-g37-opendata.py", note: "範圍是依公告頂點的示意；嵵裡沙灘 1 則座標對不上地名未上圖；只含國家風景區。" },
    dataClass: "A", source: [
      { kind: "geojson", sourceId: "water-recreation-restricted-areas", url: "./tourism/water_recreation_restricted_areas.geojson" },
      { kind: "geojson", sourceId: "water-recreation-restricted-areas-points", url: "./tourism/water_recreation_restricted_areas.geojson" },
    ],
    legend: "waterRecreationRestrictedAreas", popup: "waterRecreationRestrictedAreas", params: { count: 4, kinds: ["select", "multiSelect", "slider", "slider"] },
    description: "交通部觀光署各國家風景區公告的禁止或限制水域遊憩活動區域（21 則公告、33 區）；範圍為依公告頂點的示意，以公告附圖為準。",
    topics: ["運動休閒", "水域遊憩", "海域", "觀光", "禁止"],
  },
  // 運動賽事：場館點（一館一點，場數依篩選在前端重算）＋賽事路線（部分賽事）。
  // 公開靜態檔 sports/sports_event_{venues,routes}_<日期>.geojson（lock 資產、R2 供應；手動更新的快照，換資料換檔名）。
  // 場館層由 hook 讀檔後依篩選 setData（dynamicData），source kind 沿用 electionEvents2026 的寫法（supabase＝空起手由 loader 餵入）。
  sportsEvents: {
    key: "sportsEvents",
    country: "TW", section: { theme: "運動休閒 Sports & Leisure", group: "賽事活動 Events" },
    ...layerName({ zh: "運動賽事場館", alt: "Sports Event Venues" }),
    expandable: true,
    color: SPORTS_EVENTS_LAYER_COLOR,
    icon: Footprints,
    upstream: {
      status: "pulse_only", datasets: [], derivationType: "aggregate",
      processing: "taipei-gis-analytics activity-sourcing（sports_events）：彙整政府開放資料與公開賽事平台列表的路跑、馬拉松、單車等活動，依起點地名或地址定位後合併成場館（venues_latest.geojson）→ mini scripts/preprocess/build-sports-events-public.py 精簡成公開靜態檔。收集端 2026-12-17 起在 HiCloud VM 每日排程（見 docs/PROJECTS.md 運動賽事列）；網站用的公開靜態檔仍是手動產生的快照，換資料換檔名。",
      processingText: "彙整政府開放資料與公開賽事平台列出的路跑、馬拉松、單車等活動，依起點地名或地址定位，同一地點的活動合併成一個場館。",
      note: "收錄公開列表上找得到的活動，不是全部；狀態是快照當天的狀態。只定位到鄉鎮等粗略位置的以空心點標示（大概位置，不是場館）；部分場館座標待確認；無法定位的活動未上圖。",
    },
    dataClass: "C",
    source: { kind: "supabase", sourceId: "sports-event-venues", fallbackUrl: "./geo/_empty.geojson" },
    legend: "sportsEvents",
    popup: "sportsEventVenue",
    params: { count: 7, kinds: ["multiSelect", "multiSelect", "select", "multiSelect", "select", "slider", "slider"] },
    description: "全台路跑、馬拉松、單車、鐵人等運動賽事，一個場館一個點，點的大小＝依目前篩選（類別、狀態、期間、月份）算出的場數；空心點＝只知道大概位置。點開列出該場館的活動並連回原始頁面。",
    topics: ["運動休閒", "路跑", "馬拉松", "單車", "賽事", "活動"],
  },
  sportsEventRoutes: {
    key: "sportsEventRoutes",
    country: "TW", section: { theme: "運動休閒 Sports & Leisure", group: "賽事活動 Events" },
    ...layerName({ zh: "賽事路線", alt: "Race Routes" }),
    expandable: true,
    color: SPORTS_EVENT_ROUTES_LAYER_COLOR,
    icon: Route,
    upstream: {
      status: "pulse_only", datasets: [], derivationType: "aggregate",
      processing: "taipei-gis-analytics activity-sourcing（sports_events）：依主辦公開路線圖、簡章路線圖或文字路名描繪部分賽事路線（routes_latest.geojson）→ mini scripts/preprocess/build-sports-events-public.py。收集端 2026-12-17 起在 HiCloud VM 每日排程（見 docs/PROJECTS.md 運動賽事列）；網站用的公開靜態檔仍是手動產生的快照，換資料換檔名。",
      processingText: "依主辦單位公開的路線圖、簡章路線圖或文字路名描繪部分賽事路線，不是官方軌跡。",
      note: "路線為描繪結果，非官方軌跡；只含部分賽事。popup 標示描線依據等級、信心與描線里程對官方里程的差距。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "sports-event-routes", url: "./sports/sports_event_routes_20261222.geojson" },
    legend: "sportsEventRoutes",
    popup: "sportsEventRoute",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "部分運動賽事的路線（依主辦公開路線圖或簡章描繪，非官方軌跡）；點選場館時，該場館的路線會高亮。",
    topics: ["運動休閒", "路跑", "馬拉松", "賽事", "路線"],
  },
  // 集會與活動：R2 每日一檔（live/tw/public_gatherings/layer.geojson），一地點一點、場數依篩選在前端重算。
  publicGatherings: {
    key: "publicGatherings",
    country: "TW", section: { theme: "運動休閒 Sports & Leisure", group: "賽事活動 Events" },
    ...layerName({ zh: "集會與活動", alt: "Gatherings & Events" }),
    expandable: true,
    color: GATHERINGS_LAYER_COLOR,
    icon: CalendarDays,
    upstream: {
      status: "pulse_only", datasets: [], derivationType: "aggregate",
      processing: "taipei-gis-analytics public_gatherings（每日）：交通部觀光署活動、文化部藝文活動、警政署集會遊行、臺北市警察局公告、Google 新聞報導標題 → 去重、定位後同一地點合併成一筆 → R2 live/tw/public_gatherings/layer.geojson（今天起 60 天）。",
      processingText: "彙整政府公開的活動與集會清單，以及新聞報導標題提到的活動（只存活動名稱、日期、地點與連結），同一地點的活動合併成一個點。",
      note: "官方清單不完整，沒列出不代表沒有；「可能影響周邊交通」是提示，不是人數；沒有明確地點的活動未上圖。",
    },
    dataClass: "C",
    source: { kind: "supabase", sourceId: "public-gatherings", fallbackUrl: "./geo/_empty.geojson" },
    legend: "publicGatherings",
    popup: "publicGathering",
    params: { count: 5, kinds: ["multiSelect", "select", "toggle", "slider", "slider"] },
    description: "全台接下來 60 天的集會、遶境、演唱會、市集、展覽等活動，一個地點一個點（每天更新）；顏色＝主要類別、大小＝依目前篩選算出的場數。收錄公開清單與新聞提到的活動，沒列出不代表沒有。",
    topics: ["運動休閒", "集會", "遶境", "演唱會", "活動", "即時"],
  },
  // ══════════════════════════════════════════════════════════════
  //  Phase 2 批 2 —— 觀光 Tourism 11 層
  //  與基礎建設／運動休閒相反的形狀：**11/11 都有 labelMobile**（桌機標籤是
  //  `中文 English` 全稱、手機只留中文），也**11/11 popup 與 key 同名**——
  //  批 2 唯一完全沒有 popup 漂移的主題。體質仍是全 A（單一 geojson）。
  //
  //  legend 7/11 為 null（依然是機械判準：key 不在 LEGEND_REGISTRY 就是 null）。
  //  有圖例的 4 層 —— tourAttractions / tourHeritage / tourEvents / tourHotels ——
  //  恰好就是有 select 控件（分類／狀態／類別下拉）的那幾層，兩者同源：
  //  有分色維度才需要圖例。
  //
  //  ⚠️ 色票：overlayRegistry 確實從 data/tourTypes.ts 取 TOUR_*_COLOR，但那些是
  //  **category-keyed 的 match 表達式**（依 `category` / `class` 欄位值分色），
  //  不是 layer-key-keyed 的 *_LAYER_COLORS 記錄，LAYER_COLORS 也從未 import 它。
  //  hex 撞色（tourHeritage #6d4c41 = 該表「Culture」類色兼 fallback 基底、
  //  tourHotels #1976d2 = 「旅館」類色）是巧合而非同一份 SSOT ——
  //  已逐一核對過，拍板①「引用不複製」不適用，寫字面 hex。
  //
  //  tourHotSpringZones / tourScenicAreas 是本批僅有的**面層**（fill + line +
  //  glow 三個 layer），因此只有 1 個 slider（透明度預設 0.50，其餘點層是 0.85），
  //  沒有「大小」控件 —— 面沒有點半徑可調。
  // ══════════════════════════════════════════════════════════════
  tourAttractions: {
    key: "tourAttractions",
    country: "TW", section: { theme: "觀光 Tourism", group: "玩・自然 Nature" },
    ...layerName({ zh: "觀光景點", alt: "Attractions" }),
    expandable: true,
    color: "#e65100",
    icon: Camera,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "attraction", confidence: "HIGH" }],
      note: "觀光景點全國 ~6,070 點（docs/data-catalog/tourism/attraction.md）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "tour-attractions", url: "./tourism/attractions_national_v2.geojson" },
    legend: "tourAttractions",
    popup: "tourAttractions",
    params: { count: 4, kinds: ["multiSelect", "select", "slider", "slider"] },
    description: "交通部觀光署觀光景點全國 ~6,070 點（可切「分類／熱度」兩種著色模式）",
    topics: ["觀光", "景點", "旅遊"],
  },

  tourHotSprings: {
    key: "tourHotSprings",
    country: "TW", section: { theme: "觀光 Tourism", group: "玩・自然 Nature" },
    ...layerName({ zh: "溫泉露頭", alt: "Hot Springs" }),
    expandable: true,
    color: "#d81b60",
    icon: Droplets,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "hot_spring", confidence: "HIGH" }],
      note: "溫泉露頭全國 150 點（docs/data-catalog/tourism/hot_spring.md）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "tour-hot-springs", url: "./tourism/hot_springs_national.geojson" },
    legend: null,
    popup: "tourHotSprings",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "溫泉露頭全國 150 點（單色 POI，無圖例）",
    topics: ["觀光", "溫泉", "自然"],
  },

  tourHotSpringZones: {
    key: "tourHotSpringZones",
    country: "TW", section: { theme: "觀光 Tourism", group: "玩・自然 Nature" },
    ...layerName({ zh: "溫泉露頭區", alt: "Hot Spring Zones" }),
    expandable: true,
    color: "#c2185b",
    icon: ThermometerSun,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "hot_spring_zone", confidence: "HIGH" }],
      note: "溫泉露頭區 16 面（docs/data-catalog/tourism/hot_spring_zone.md）",
    },
    dataClass: "A",
    source: [
      { kind: "geojson", sourceId: "tour-hot-spring-zones", url: "./tourism/hot_spring_zones_national.geojson" },
      { kind: "geojson", sourceId: "tour-hot-spring-zones-points", url: "./tourism/hot_spring_zones_national.geojson" },
    ],
    legend: null,
    popup: "tourHotSpringZones",
    // 面層：fill + line + glow 三個 layer，只有透明度可調（預設 0.50），無「大小」
    params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "溫泉露頭區 16 面（面狀範圍；與點狀的「溫泉露頭」是兩份資料）",
    topics: ["觀光", "溫泉", "土地使用"],
  },

  tourScenicAreas: {
    key: "tourScenicAreas",
    country: "TW", section: { theme: "觀光 Tourism", group: "玩・自然 Nature" },
    ...layerName({ zh: "國家風景區", alt: "Scenic Areas" }),
    expandable: true,
    color: "#26a69a",
    icon: Mountain,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "scenic_area", confidence: "HIGH" }],
      note: "國家風景區 12 面（docs/data-catalog/tourism/scenic_area.md）",
    },
    dataClass: "A",
    source: [
      { kind: "geojson", sourceId: "tour-scenic-areas", url: "./tourism/national_scenic_areas_national.geojson" },
      { kind: "geojson", sourceId: "tour-scenic-areas-points", url: "./tourism/national_scenic_areas_national.geojson" },
    ],
    legend: null,
    popup: "tourScenicAreas",
    params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "國家風景區 12 處管理處轄區範圍（面層）",
    topics: ["觀光", "風景區", "土地使用"],
  },

  // ── 文化、觀光、原民補強 G35（2026-10-31）：analytics → build-g35-culture-public.py → public/tourism/ ──
  tourServiceSites: {
    key: "tourServiceSites", country: "TW", section: { theme: "觀光 Tourism", group: "玩・自然 Nature" }, ...layerName({ zh: "旅遊服務站點（官方）", alt: "Tourist Service Sites" }), expandable: true,
    color: ATLAS_LAYER_COLORS.tourServiceSites, icon: Signpost,
    upstream: { status: "verified", datasets: [{ datasetId: "service_sites", confidence: "HIGH" }], note: "交通部觀光署 旅遊服務站點（data.gov.tw 44055）797 處：借問站 627、遊客中心與旅遊服務中心 170；類別名稱依站名歸納（官方代碼表未取得）。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "tour-service-sites", url: "./tourism/tourism_service_sites.geojson" },
    legend: "tourServiceSites", popup: "tourServiceSites", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "觀光署公布的遊客中心、旅遊服務中心與借問站 797 處；與 OSM「遊客中心」層並列。",
    topics: ["觀光", "遊客中心", "借問站", "旅遊服務"],
  },
  tourVisitorStats: {
    key: "tourVisitorStats", country: "TW", section: { theme: "觀光 Tourism", group: "玩・自然 Nature" }, ...layerName({ zh: "主要觀光據點遊客人數", alt: "Visitors at Major Tourist Spots" }), expandable: true,
    color: ATLAS_LAYER_COLORS.tourVisitorStats, icon: TrendingUp,
    upstream: { status: "verified", datasets: [{ datasetId: "visitor_stats", confidence: "MED" }], note: "交通部觀光署 主要觀光遊憩據點遊客人數月別統計（data.gov.tw 8116，2012–2024）；2024 年 368 據點中名稱配得到景點點位的 270 個上圖（完全相同 163、包含 72、字尾 35），98 個配不到。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "tour-visitor-stats", url: "./tourism/visitor_spot_stats.geojson" },
    legend: "tourVisitorStats", popup: "tourVisitorStats", params: { count: 2, kinds: ["slider", "slider"] },
    description: "主要觀光遊憩據點 2024 年全年遊客人次（依人次分級上色，彈窗有歷年趨勢）；270 個據點，另 98 個配不到點位未上圖。",
    topics: ["觀光", "遊客人數", "景點", "統計"],
  },

  tourHeritage: {
    key: "tourHeritage",
    country: "TW", section: { theme: "觀光 Tourism", group: "玩・人文 Heritage" },
    ...layerName({ zh: "文化資產", alt: "Heritage" }),
    expandable: true,
    color: "#ea580c",
    icon: Castle,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "heritage", confidence: "HIGH" }],
      note: "文化資產全國 3,013 點、七類（docs/data-catalog/tourism/heritage.md）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "tour-heritage", url: "./tourism/heritage_national_v2.geojson" },
    legend: "tourHeritage",
    popup: "tourHeritage",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "文化資產全國 3,013 點（古蹟、歷史建築、文化景觀、考古遺址、聚落建築群、紀念建築、史蹟七類分色，亮色系；2026-11-05 由棕色改）",
    topics: ["觀光", "文資", "人文"],
  },

  historicalMapSinica: {
    key: "historicalMapSinica",
    country: "TW", section: { theme: "歷史底圖 Historical Basemaps", group: "歷史地圖" },
    ...layerName({ zh: "古地圖（清末至日治）", alt: "Historical Maps", qualifier: "臺灣百年歷史地圖" }),
    expandable: true,
    color: "#a16207",
    icon: Map,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "中研院人社中心 GIS 專題中心「臺灣百年歷史地圖」WMTS（外部 XYZ，z8–18，tileSize 256）；清末至日治古地圖（含 1904／1921 臺灣堡圖與美軍地形圖），共 25 張（清單 SSOT：src/data/historicalMapSinica.ts）",
      note: "外部圖磚直連，非 analytics 資料集；授權 CC BY-NC（非商業）；圖資為歷史掃描，位置可能有偏移；沒有 feature 屬性與 popup；預設關閉",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useHistoricalMapLayer 外部 XYZ raster https://gis.sinica.edu.tw/tileserver/file-exists.php?img={層名}-{副檔名}-{z}-{x}-{y}，z8–18，依 historicalMapSinicaEraIdx 換 source，插在底圖第一個 symbol 下",
    },
    legend: "historicalMapSinica",
    popup: null,
    params: { count: 2, kinds: ["slider", "select"] },
    description: "中研院臺灣百年歷史地圖：清末至日治古地圖（含 1904／1921 臺灣堡圖與美軍地形圖）（25 張，外部圖磚，CC BY-NC，位置可能有偏移）",
    topics: ["歷史", "古地圖", "人文", "底圖"],
  },

  historicalMapPostwar: {
    key: "historicalMapPostwar",
    country: "TW", section: { theme: "歷史底圖 Historical Basemaps", group: "歷史地圖" },
    ...layerName({ zh: "戰後地形圖（1950–2003）", alt: "Postwar Topographic Maps", qualifier: "臺灣百年歷史地圖" }),
    expandable: true,
    color: "#92400e",
    icon: Ruler,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "中研院人社中心 GIS 專題中心「臺灣百年歷史地圖」WMTS（外部 XYZ，z8–18，tileSize 256）；戰後地形圖，共 24 張（清單 SSOT：src/data/historicalMapSinica.ts）",
      note: "外部圖磚直連，非 analytics 資料集；授權 CC BY-NC（非商業）；圖資為歷史掃描，位置可能有偏移；沒有 feature 屬性與 popup；預設關閉",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useHistoricalMapLayer 外部 XYZ raster https://gis.sinica.edu.tw/tileserver/file-exists.php?img={層名}-{副檔名}-{z}-{x}-{y}，z8–18，依 historicalMapPostwarEraIdx 換 source，插在底圖第一個 symbol 下",
    },
    legend: "historicalMapPostwar",
    popup: null,
    params: { count: 2, kinds: ["slider", "select"] },
    description: "中研院臺灣百年歷史地圖：戰後地形圖（24 張，外部圖磚，CC BY-NC，位置可能有偏移）",
    topics: ["歷史", "古地圖", "人文", "底圖"],
  },

  historicalImagery: {
    key: "historicalImagery",
    country: "TW", section: { theme: "歷史底圖 Historical Basemaps", group: "歷史地圖" },
    ...layerName({ zh: "歷史航照與衛星影像", alt: "Historical Aerial & Satellite Imagery", qualifier: "臺灣百年歷史地圖" }),
    expandable: true,
    color: "#57534e",
    icon: Satellite,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "中研院人社中心 GIS 專題中心「臺灣百年歷史地圖」WMTS（外部 XYZ，z8–18，tileSize 256）；歷史航照與衛星影像，共 5 張（清單 SSOT：src/data/historicalMapSinica.ts）",
      note: "外部圖磚直連，非 analytics 資料集；授權 CC BY-NC（非商業）；圖資為歷史掃描，位置可能有偏移；沒有 feature 屬性與 popup；預設關閉",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useHistoricalMapLayer 外部 XYZ raster https://gis.sinica.edu.tw/tileserver/file-exists.php?img={層名}-{副檔名}-{z}-{x}-{y}，z8–18，依 historicalImageryEraIdx 換 source，插在底圖第一個 symbol 下",
    },
    legend: "historicalImagery",
    popup: null,
    params: { count: 2, kinds: ["slider", "select"] },
    description: "中研院臺灣百年歷史地圖：歷史航照與衛星影像（5 張，外部圖磚，CC BY-NC，位置可能有偏移）",
    topics: ["歷史", "古地圖", "人文", "底圖"],
  },

  historicalBoundaries: {
    key: "historicalBoundaries",
    country: "TW", section: { theme: "歷史底圖 Historical Basemaps", group: "歷史地圖" },
    ...layerName({ zh: "歷史界線與路網", alt: "Historical Boundaries & Railways", qualifier: "臺灣百年歷史地圖" }),
    expandable: true,
    color: "#be123c",
    icon: Route,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "中研院人社中心 GIS 專題中心「臺灣百年歷史地圖」WMTS（外部 XYZ，z8–18，tileSize 256）；歷史界線與路網（透明 PNG 疊加層），共 8 張（清單 SSOT：src/data/historicalMapSinica.ts）",
      note: "外部圖磚直連，非 analytics 資料集；授權 CC BY-NC（非商業）；圖資為歷史掃描，位置可能有偏移；沒有 feature 屬性與 popup；預設關閉",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useHistoricalMapLayer 外部 XYZ raster https://gis.sinica.edu.tw/tileserver/file-exists.php?img={層名}-{副檔名}-{z}-{x}-{y}，z8–18，依 historicalBoundariesEraIdx 換 source，插在底圖第一個 symbol 下（疊加層：永遠在其他歷史圖層之上）",
    },
    legend: "historicalBoundaries",
    popup: null,
    params: { count: 2, kinds: ["slider", "select"] },
    description: "中研院臺灣百年歷史地圖：歷史界線與路網（透明 PNG 疊加層）（8 張，外部圖磚，CC BY-NC，位置可能有偏移）",
    topics: ["歷史", "古地圖", "人文", "底圖"],
  },

  historicalLandUse: {
    key: "historicalLandUse",
    country: "TW", section: { theme: "歷史底圖 Historical Basemaps", group: "歷史地圖" },
    ...layerName({ zh: "歷史土地利用", alt: "Historical Land Use", qualifier: "臺灣百年歷史地圖" }),
    expandable: true,
    color: "#4d7c0f",
    icon: Sprout,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "中研院人社中心 GIS 專題中心「臺灣百年歷史地圖」WMTS（外部 XYZ，z8–18，tileSize 256）；歷史土地利用，共 16 張（清單 SSOT：src/data/historicalMapSinica.ts）",
      note: "外部圖磚直連，非 analytics 資料集；授權 CC BY-NC（非商業）；圖資為歷史掃描，位置可能有偏移；沒有 feature 屬性與 popup；預設關閉",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useHistoricalMapLayer 外部 XYZ raster https://gis.sinica.edu.tw/tileserver/file-exists.php?img={層名}-{副檔名}-{z}-{x}-{y}，z8–18，依 historicalLandUseEraIdx 換 source，插在底圖第一個 symbol 下",
    },
    legend: "historicalLandUse",
    popup: null,
    params: { count: 2, kinds: ["slider", "select"] },
    description: "中研院臺灣百年歷史地圖：歷史土地利用（16 張，外部圖磚，CC BY-NC，位置可能有偏移）",
    topics: ["歷史", "古地圖", "人文", "底圖"],
  },

  historicalThematic: {
    key: "historicalThematic",
    country: "TW", section: { theme: "歷史底圖 Historical Basemaps", group: "歷史地圖" },
    ...layerName({ zh: "歷史主題圖", alt: "Historical Thematic Maps", qualifier: "臺灣百年歷史地圖" }),
    expandable: true,
    color: "#0e7490",
    icon: BookOpen,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "中研院人社中心 GIS 專題中心「臺灣百年歷史地圖」WMTS（外部 XYZ，z8–18，tileSize 256）；歷史主題圖（水利、地質、林務、測量），共 7 張（清單 SSOT：src/data/historicalMapSinica.ts）",
      note: "外部圖磚直連，非 analytics 資料集；授權 CC BY-NC（非商業）；圖資為歷史掃描，位置可能有偏移；沒有 feature 屬性與 popup；預設關閉",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useHistoricalMapLayer 外部 XYZ raster https://gis.sinica.edu.tw/tileserver/file-exists.php?img={層名}-{副檔名}-{z}-{x}-{y}，z8–18，依 historicalThematicEraIdx 換 source，插在底圖第一個 symbol 下",
    },
    legend: "historicalThematic",
    popup: null,
    params: { count: 2, kinds: ["slider", "select"] },
    description: "中研院臺灣百年歷史地圖：歷史主題圖（水利、地質、林務、測量）（7 張，外部圖磚，CC BY-NC，位置可能有偏移）",
    topics: ["歷史", "古地圖", "人文", "底圖"],
  },

  water1944Taipei: {
    key: "water1944Taipei",
    country: "TW", section: { theme: "歷史底圖 Historical Basemaps", group: "歷史地圖" },
    ...layerName({ zh: "1944 水域", alt: "1944 Waterbodies", qualifier: "臺北盆地" }),
    expandable: true,
    color: ATLAS_LAYER_COLORS.water1944Taipei,
    icon: Waves,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "中研院「臺灣百年歷史地圖」1944 美軍地形圖 AM25K_1944A 圖磚 → 依顏色抽取臺北盆地水域面 474 面（GIS/_worktree-backups/2026-11-06/water1944/scripts）→ mini scripts/preprocess/build-water-1944-taipei.py 與今日河川面（water_river_polygons，外擴 50 m，TWD97）切成交集（still）與差集（gone）、丟 < 500 m² 碎片、補鄉鎮 → 830 片",
      note: "衍生資料，非 analytics 資料集；原圖 CC BY-NC（非商業）；只涵蓋臺北盆地，細水路未收錄，位置可能偏移 5–15 m",
    },
    dataClass: "A",
    source: [
      { kind: "geojson", sourceId: "water-1944-taipei", url: "./geo/historical_water_1944_taipei.geojson" },
      { kind: "geojson", sourceId: "water-1944-taipei-points", url: "./geo/historical_water_1944_taipei.geojson" },
    ],
    legend: "water1944Taipei",
    popup: "water1944Taipei",
    params: { count: 4, kinds: ["select", "multiSelect", "slider", "slider"] },
    description: "1944 美軍地形圖抽取的臺北盆地水域，依今日河川面切成「今日仍是河道」223 片與「今日已非河道」607 片（站主限定）",
    topics: ["歷史", "古地圖", "水域", "河川", "OWNER_ONLY"],
  },

  tourEvents: {
    key: "tourEvents",
    country: "TW", section: { theme: "觀光 Tourism", group: "玩・體驗 Experience" },
    ...layerName({ zh: "觀光活動・節慶", alt: "Tourism Events" }),
    expandable: true,
    color: "#f9a825",
    icon: PartyPopper,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "activity", confidence: "HIGH" }],
      note: "觀光活動・節慶全國 ~828 點（docs/data-catalog/tourism/activity.md）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "tour-events", url: "./tourism/activities_national_v2.geojson" },
    legend: "tourEvents",
    popup: "tourEvents",
    params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "觀光活動・節慶全國 ~828 場（狀態下拉：全部／進行中／未開始，依當日判定）",
    topics: ["觀光", "活動", "節慶"],
  },

  tourFactories: {
    key: "tourFactories",
    country: "TW", section: { theme: "觀光 Tourism", group: "玩・體驗 Experience" },
    ...layerName({ zh: "觀光工廠", alt: "Tourism Factories" }),
    expandable: true,
    color: "#546e7a",
    icon: Factory,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "tourism_factory", confidence: "HIGH" }],
      note: "觀光工廠全國 158 點（docs/data-catalog/tourism/tourism_factory.md）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "tour-factories", url: "./tourism/tourism_factories_national.geojson" },
    legend: null,
    popup: "tourFactories",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "經濟部認證觀光工廠全國 158 家",
    topics: ["觀光", "工廠", "體驗"],
  },

  tourAmusementParks: {
    key: "tourAmusementParks",
    country: "TW", section: { theme: "觀光 Tourism", group: "玩・體驗 Experience" },
    ...layerName({ zh: "民營遊樂園", alt: "Amusement Parks" }),
    expandable: true,
    color: "#00acc1",
    icon: FerrisWheel,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "amusement_park", confidence: "HIGH" }],
      note: "民營遊樂園全國 26 點（docs/data-catalog/tourism/amusement_park.md）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "tour-amusement-parks", url: "./tourism/amusement_parks_national.geojson" },
    legend: null,
    popup: "tourAmusementParks",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "民營觀光遊樂業全國 26 家",
    topics: ["觀光", "遊樂園", "體驗"],
  },

  tourCamping: {
    key: "tourCamping",
    country: "TW", section: { theme: "觀光 Tourism", group: "玩・體驗 Experience" },
    ...layerName({ zh: "露營場", alt: "Campgrounds" }),
    expandable: true,
    color: "#7cb342",
    icon: Tent,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "camping", confidence: "HIGH" }],
      note: "露營場全國 1,737 點（docs/data-catalog/tourism/camping.md）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "tour-camping", url: "./tourism/camping_national.geojson" },
    legend: null,
    popup: "tourCamping",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "露營場全國 1,737 處",
    topics: ["觀光", "露營", "戶外"],
  },

  tourHotels: {
    key: "tourHotels",
    country: "TW", section: { theme: "觀光 Tourism", group: "住・食 Stay & Eat" },
    ...layerName({ zh: "旅宿", alt: "Hotels & B&Bs" }),
    expandable: true,
    color: "#1976d2",
    icon: BedDouble,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "hotel", confidence: "HIGH" }],
      note: "旅宿全國 ~15,654 點（docs/data-catalog/tourism/hotel.md）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "tour-hotels", url: "./tourism/hotels_national.geojson" },
    legend: "tourHotels",
    popup: "tourHotels",
    params: { count: 4, kinds: ["multiSelect", "palette", "slider", "slider"] },
    description: "旅宿全國 ~15,654 家（國際觀光旅館／一般觀光旅館／旅館／民宿 4 類分色）",
    topics: ["觀光", "旅宿", "住宿"],
  },

  tourRestaurants: {
    key: "tourRestaurants",
    country: "TW", section: { theme: "觀光 Tourism", group: "住・食 Stay & Eat" },
    ...layerName({ zh: "觀光餐飲", alt: "Restaurants" }),
    expandable: true,
    color: "#c62828",
    icon: UtensilsCrossed,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "tourism.restaurant", confidence: "HIGH" }],
      note: "觀光餐飲全國 ~3,688 點（docs/data-catalog/tourism/restaurant.md）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "tour-restaurants", url: "./tourism/restaurants_national_v2.geojson" },
    legend: null,
    popup: "tourRestaurants",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "觀光署收錄餐飲店家全國 ~3,688 家（非全國餐飲母體）",
    topics: ["觀光", "餐飲", "美食"],
  },
  // ══════════════════════════════════════════════════════════════
  //  Phase 2 批 3 —— 教育 Education 17 層
  //  **17/17 都有 labelMobile**（桌機 `中文 English`、手機改成「中文 (筆數)」——
  //  與觀光的「手機只留中文」不同款：這裡手機版反而多帶一個數量）。
  //
  //  ⚠️ 色票走拍板①「引用不複製」：EDUCATION_LAYER_COLORS 是 layer-key-keyed 且
  //  **正在餵 LAYER_COLORS**（layerCatalog 原本是 `...EDUCATION_LAYER_COLORS` 一行
  //  spread），同時也餵 overlayRegistry 的 paint 與 LegendPanel —— 三邊共用的 SSOT。
  //  唯一例外是總覽層 `schools`：它不在該常數裡（色票在 layerCatalog 上方的字面
  //  `#42a5f5`，與 6 個學制層的分色體系無關）→ 寫字面 hex。
  //
  //  popup 是目前最密集的**多對一**：`school` 一個 layerType 對 7 個 layer
  //  （schools + 5 個 eduSchool* + eduRemoteSchools，同一份 schools.geojson 的
  //  filter 切分）、`eduCampus` 對 2、`eduDistrictK12` 對 2。批 1 消防的
  //  fireEvents/fireLatest 已證明 schema 不用改，這裡只是規模更大。
  //
  //  legend **17/17 全部是同一個 id `schools`** —— LEGEND_REGISTRY 只有一筆
  //  entry 覆蓋整個教育主題（首個 key = schools），批 1 拍板④的「家族共用」形狀。
  //
  //  dataClass A 12 / B 5（eduCampusPolygon・eduCampusArea・eduDistrictElementary・
  //  eduDistrictJunior・eduCramSchool）。三組共用 sourceId 只下載一次
  //  （edu-schools ×7、edu-campus ×2、edu-district-k12 ×2）—— 同批 2 運動場館的形狀，
  //  契約測試按 `id` 過濾不受影響。
  // ══════════════════════════════════════════════════════════════
  schools: {
    key: "schools",
    country: "TW", section: { theme: "教育 Education", group: "學校 Schools" },
    ...layerName({ zh: "學校總覽", alt: "All Schools" }),
    expandable: true,
    // ⚠️ 不在 EDUCATION_LAYER_COLORS 裡：總覽層沿用搬進教育主題前的舊色
    color: "#42a5f5",
    icon: GraduationCap,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "schools", confidence: "HIGH" }],
      note: "第 38 主題 education；6 個點層共用同一份 schools.geojson（4,315 點）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "edu-schools", url: "./education/schools.geojson" },
    legend: "schools",
    popup: "school",
    params: { count: 3, kinds: ["slider", "slider", "toggle"] },
    description: "全國各級學校 4,315 點總覽（依學制上色，可切「分級配色」）",
    topics: ["教育", "學校", "公共設施"],
  },

  eduSchoolElementary: {
    key: "eduSchoolElementary",
    country: "TW", section: { theme: "教育 Education", group: "學校 Schools" },
    ...layerName({ zh: "國小", alt: "Elementary" }),
    expandable: true,
    color: EDUCATION_LAYER_COLORS.eduSchoolElementary,
    icon: School,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "schools", confidence: "HIGH" }],
      note: "第 38 主題 education；6 個點層共用同一份 schools.geojson — 國小 2,656（含附設國小 42）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "edu-schools", url: "./education/schools.geojson" },
    legend: "schools",
    popup: "school",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "國小 2,656 校（含附設國小 42；從各級學校資料依學制篩出）",
    topics: ["教育", "學校", "國小"],
  },

  // 2026-12-19：學校學生數（國小／國中／高中職 4,152 點）。與「學校總覽」系列（4,315 點，含大學與特教、沒有學生數）並存、不取代：
  // 本層每點帶 103–114 學年學生數、十年增減、全校 50 人以下、偏遠分級與原住民學生占比級距。缺值（來源沒有該學年）不當 0；6 個單位尚未定位，不放在假座標。
  eduSchoolEnrollment: {
    key: "eduSchoolEnrollment",
    country: "TW", section: { theme: "教育 Education", group: "學校 Schools" },
    ...layerName({ zh: "學校學生數", alt: "School Enrolment" }),
    expandable: true,
    color: SCHOOL_LEVEL_OPTIONS[0].color.dark,
    icon: School,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "school_statistics", confidence: "HIGH" }],
      processing: "analytics tw-stats-schools（教育部統計處校別資料 103–114 學年＋偏遠地區學校名錄＋原住民學生名冊級距；座標接 113 學年 EduGis 名錄）→ 一單位（學制×校碼）一點 GeoJSON",
      note: `4,152 點／4,158 單位，${SCHOOL_ENROLLMENT_UNLOCATED} 個單位尚未定位（不在圖上）；一個學制×校碼一點，同校高中附設國中、國小各是一個單位；缺鍵＝來源沒有該學年的學校，不是 0 人；原住民學生只給級距，不輸出人數；名錄座標授權未確認`,
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "edu-school-enrollment", url: SCHOOL_ENROLLMENT_URL },
    legend: "eduSchoolEnrollment",
    popup: "eduSchoolEnrollment",
    params: { count: 6, kinds: ["select", "select", "multiSelect", "select", "slider", "slider"] },
    description: "國小、國中、高中職各校學生數（103–114 學年）：可切十年增減（2015→2025 學年）與原住民學生占比級距，可篩學制、全校 50 人以下、偏遠地區；與「學校總覽」並存，缺值不當 0",
    topics: ["教育", "學校", "少子化", "偏遠"],
  },

  // 2026-12-19：終身學習據點（樂齡學習中心、新住民學習中心、社區大學上課地點）合併成一層，用類型多選篩選。已定位 1,066／1,147；未定位的不在圖上。
  learningSites: {
    key: "learningSites",
    country: "TW", section: { theme: "教育 Education", group: "終身學習 Lifelong Learning" },
    ...layerName({ zh: "終身學習據點", alt: "Lifelong Learning Sites" }),
    expandable: true,
    color: LEARNING_KIND_OPTIONS[0].color.dark,
    icon: BookOpen,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "tw_lifelong_learning", confidence: "MED" }],
      processing: "analytics tw-lifelong-learning（教育部終身教育司樂齡 368、新住民 39、社大 115 春季班上課地址 740 處）→ 既有地址池、離線門牌與內插、Google 補查定位 → 合併 GeoJSON",
      note: "樂齡與新住民是中心本部，不含村里據點；社大點位＝115 春季班上課地址，同址多校合併成一點，來源沒有課程明細；已定位 1,066／1,147，其餘 81 處不在圖上；門牌內插與場館位置為近似位置",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "learning-sites", url: LEARNING_SITES_URL },
    legend: "learningSites",
    popup: "learningSites",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "樂齡學習中心、新住民學習中心與社區大學上課地點（已定位 1,066 處），可依類型篩選；樂齡與新住民為中心本部，不含村里據點",
    topics: ["教育", "終身學習", "社區大學", "POI"],
  },

  eduSchoolJunior: {
    key: "eduSchoolJunior",
    country: "TW", section: { theme: "教育 Education", group: "學校 Schools" },
    ...layerName({ zh: "國中", alt: "Junior High" }),
    expandable: true,
    color: EDUCATION_LAYER_COLORS.eduSchoolJunior,
    icon: School,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "schools", confidence: "HIGH" }],
      note: "第 38 主題 education；6 個點層共用同一份 schools.geojson — 國中 964（含附設國中 228）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "edu-schools", url: "./education/schools.geojson" },
    legend: "schools",
    popup: "school",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "國中 964 校（含附設國中 228）",
    topics: ["教育", "學校", "國中"],
  },

  eduSchoolSenior: {
    key: "eduSchoolSenior",
    country: "TW", section: { theme: "教育 Education", group: "學校 Schools" },
    ...layerName({ zh: "高中職", alt: "Senior High" }),
    expandable: true,
    color: EDUCATION_LAYER_COLORS.eduSchoolSenior,
    icon: School,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "schools", confidence: "HIGH" }],
      note: "第 38 主題 education；6 個點層共用同一份 schools.geojson — 高中職 508",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "edu-schools", url: "./education/schools.geojson" },
    legend: "schools",
    popup: "school",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "高中職 508 校",
    topics: ["教育", "學校", "高中職"],
  },

  eduSchoolUniversity: {
    key: "eduSchoolUniversity",
    country: "TW", section: { theme: "教育 Education", group: "學校 Schools" },
    ...layerName({ zh: "大專", alt: "University" }),
    expandable: true,
    color: EDUCATION_LAYER_COLORS.eduSchoolUniversity,
    icon: University,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "schools", confidence: "HIGH" }],
      note: "第 38 主題 education；6 個點層共用同一份 schools.geojson — 大專 159（含空大進修 10／宗教研修 9）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "edu-schools", url: "./education/schools.geojson" },
    legend: "schools",
    popup: "school",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "大專校院 159 校（含空大進修 10／宗教研修 9）",
    topics: ["教育", "學校", "大專"],
  },

  eduSchoolSpecial: {
    key: "eduSchoolSpecial",
    country: "TW", section: { theme: "教育 Education", group: "學校 Schools" },
    ...layerName({ zh: "特教", alt: "Special Education" }),
    expandable: true,
    color: EDUCATION_LAYER_COLORS.eduSchoolSpecial,
    icon: Accessibility,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "schools", confidence: "HIGH" }],
      note: "第 38 主題 education；6 個點層共用同一份 schools.geojson — 特教 28",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "edu-schools", url: "./education/schools.geojson" },
    legend: "schools",
    popup: "school",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "特殊教育學校 28 校",
    topics: ["教育", "學校", "特教"],
  },

  eduRemoteSchools: {
    key: "eduRemoteSchools",
    country: "TW", section: { theme: "教育 Education", group: "學校 Schools" },
    ...layerName({ zh: "偏遠地區學校", alt: "Remote Schools" }),
    expandable: true,
    // 偏遠三級（偏遠／特偏／極偏）的中間色代表整層，見 educationTypes.ts
    color: EDUCATION_LAYER_COLORS.eduRemoteSchools,
    icon: Mountain,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "schools", confidence: "HIGH" }],
      note: "第 38 主題 education；6 個點層共用同一份 schools.geojson — region_type 非 null 的 1,152 校（偏遠 830／特偏 192／極偏 130）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "edu-schools", url: "./education/schools.geojson" },
    legend: "schools",
    popup: "school",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "偏遠地區學校 1,152 校（偏遠 830／特偏 192／極偏 130；非偏遠學校沒有等級，不是 0）",
    topics: ["教育", "學校", "偏鄉"],
  },

  eduUniversityStudents: {
    key: "eduUniversityStudents",
    country: "TW", section: { theme: "教育 Education", group: "學校 Schools" },
    ...layerName({ zh: "大專學生數", alt: "University Students" }),
    expandable: true,
    color: EDUCATION_LAYER_COLORS.eduUniversityStudents,
    icon: BarChart3,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "university_students", confidence: "HIGH" }],
      note: "第 38 主題 education；大專校別學生數 159 點 bubble — ⚠️ **英文欄位**；🔴 21 筆 students_total 為 null（進修學院/空大 10 歸母校、宗教研修 9 不在統計、停辦改名 2），不可當 0",
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "edu-university-students",
      url: "./education/university_students.geojson",
    },
    legend: "schools",
    popup: "eduUniversityStudents",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "大專校別學生數 159 點，圓的大小代表學生數；21 校沒有學生數資料，不可當 0",
    topics: ["教育", "大專", "統計"],
  },

  eduCampusPolygon: {
    key: "eduCampusPolygon",
    country: "TW", section: { theme: "教育 Education", group: "校地 Campus" },
    ...layerName({ zh: "校地範圍", alt: "Campus Area" }),
    expandable: true,
    color: EDUCATION_LAYER_COLORS.eduCampusPolygon,
    icon: LandPlot,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "campus_polygon", confidence: "HIGH" }],
      note: "第 38 主題 education；校地面 4,336 → 前端濾掉 non_school 12 筆後渲染 4,324（PMTiles z8-15）",
    },
    dataClass: "B",
    source: [
      {
      kind: "pmtiles",
      sourceId: "edu-campus",
      url: "./education/campus_polygon_v2.pmtiles",
      sourceLayer: "campus_polygon",
      minzoom: 7,
      maxzoom: 15,
    },
      { kind: "pmtiles", sourceId: "edu-campus-points", url: "./education/campus_polygon_points.pmtiles", sourceLayer: "campus_polygon_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "schools",
    popup: "eduCampus",
    params: { count: 4, kinds: ["select", "multiSelect", "slider", "slider"] },
    description: "校地範圍面 4,324（依學制分色；與「校地面積」是同一份資料的兩種呈現）",
    topics: ["教育", "校地", "土地使用"],
  },

  eduCampusArea: {
    key: "eduCampusArea",
    country: "TW", section: { theme: "教育 Education", group: "校地 Campus" },
    ...layerName({ zh: "校地面積", alt: "Campus Size" }),
    expandable: true,
    color: EDUCATION_LAYER_COLORS.eduCampusArea,
    icon: Grid3x3,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "campus_polygon", confidence: "HIGH" }],
      note: "第 38 主題 education；與 eduCampusPolygon **同源同切片**（campus_polygon.pmtiles，同一個 sourceId 只下載一次），按 area_ha 分 5 級的另一種讀法 —— 那層按學制分色，本層是面積面量圖（< 1 / 1~2 / 2~5 / 5~10 / ≥ 10 公頃，合計 4,324）",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "edu-campus",
      url: "./education/campus_polygon_v2.pmtiles",
      sourceLayer: "campus_polygon",
      minzoom: 7,
      maxzoom: 15,
    },
    legend: "schools",
    popup: "eduCampus",
    params: { count: 1, kinds: ["slider"] },
    description: "校地面積面量圖（< 1 / 1~2 / 2~5 / 5~10 / ≥ 10 公頃，合計 4,324）",
    topics: ["教育", "校地", "面量圖"],
  },

  eduDistrictElementary: {
    key: "eduDistrictElementary",
    country: "TW", section: { theme: "教育 Education", group: "學區 District" },
    ...layerName({ zh: "國小學區", alt: "Elementary District" }),
    expandable: true,
    color: EDUCATION_LAYER_COLORS.eduDistrictElementary,
    icon: Map,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "school_district_k12", confidence: "HIGH" }],
      note: "第 38 主題 education；國小學區 621 面（PMTiles z6-13）— 僅臺北／新北／臺中／新竹市 4 縣市有公告，另 11 縣市無資料 ≠ 無學區；臺北為 110 學年度",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "edu-district-k12",
      url: "./education/school_district_k12.pmtiles",
      sourceLayer: "school_district_k12",
      minzoom: 6,
      maxzoom: 13,
    },
    legend: "schools",
    // ⚠️ 與 eduDistrictJunior 共用同一個 layerType（一份切片、level filter 切分）
    popup: "eduDistrictK12",
    params: { count: 2, kinds: ["multiSelect", "slider"] },
    description: "國小學區 621 面（僅 4 縣市有公告，無資料 ≠ 無學區）",
    topics: ["教育", "學區", "里界"],
  },

  eduDistrictJunior: {
    key: "eduDistrictJunior",
    country: "TW", section: { theme: "教育 Education", group: "學區 District" },
    ...layerName({ zh: "國中學區", alt: "Junior High District" }),
    expandable: true,
    color: EDUCATION_LAYER_COLORS.eduDistrictJunior,
    icon: Map,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "school_district_k12", confidence: "HIGH" }],
      note: "第 38 主題 education；國中學區 239 面，與國小層共用同一份 PMTiles — 僅 4 縣市有公告；precision=village_partial 654 面為整里近似（實際看 popup 的 lin_specs）",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "edu-district-k12",
      url: "./education/school_district_k12.pmtiles",
      sourceLayer: "school_district_k12",
      minzoom: 6,
      maxzoom: 13,
    },
    legend: "schools",
    popup: "eduDistrictK12",
    params: { count: 2, kinds: ["multiSelect", "slider"] },
    description: "國中學區 239 面（其中 654 面以整個村里近似）",
    topics: ["教育", "學區", "里界"],
  },

  eduDistrictSenior: {
    key: "eduDistrictSenior",
    country: "TW", section: { theme: "教育 Education", group: "學區 District" },
    ...layerName({ zh: "高中就學區（縣市級）", alt: "Senior High District" }),
    expandable: true,
    color: EDUCATION_LAYER_COLORS.eduDistrictSenior,
    icon: Shapes,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "school_district_senior", confidence: "HIGH" }],
      note: "第 38 主題 education；高中就學區 15 面 —— **縣市級**，與國中小學區的**里級**粒度不同，不可互相比較或合併",
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "edu-district-senior",
      url: "./education/school_district_senior.geojson",
    },
    legend: "schools",
    popup: "eduDistrictSenior",
    params: { count: 1, kinds: ["slider"] },
    description: "高中就學區 15 面（縣市級，與國中小學區的里級粒度不可混用）",
    topics: ["教育", "學區", "縣市界"],
  },

  eduKindergarten: {
    key: "eduKindergarten",
    country: "TW", section: { theme: "教育 Education", group: "幼托補習 Childcare & Cram" },
    ...layerName({ zh: "幼兒園", alt: "Kindergarten" }),
    expandable: true,
    color: EDUCATION_LAYER_COLORS.eduKindergarten,
    icon: Baby,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "kindergartens", confidence: "HIGH" }],
      note: "第 38 主題 education；幼兒園 6,689 點（公立 2,392／私立 4,297）— 原始中文欄位名；`縣市名稱`／`地址` 全數帶 [NN] 代碼前綴（geocode 需要，顯示端才去掉）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "edu-kindergarten", url: "./education/kindergartens.geojson" },
    legend: "schools",
    popup: "eduKindergarten",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "幼兒園 6,689 點（公立 2,392／私立 4,297，依公私立分色）",
    topics: ["教育", "幼托", "學前"],
  },

  eduCramSchool: {
    key: "eduCramSchool",
    country: "TW", section: { theme: "教育 Education", group: "幼托補習 Childcare & Cram" },
    ...layerName({ zh: "短期補習班", alt: "Cram School" }),
    expandable: true,
    color: EDUCATION_LAYER_COLORS.eduCramSchool,
    icon: BookOpen,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "cram_schools", confidence: "HIGH" }],
      note: "第 38 主題 education；短期補習班 17,137 點（PMTiles z8-15）— ⚠️ 上游 daily 更新，前端是 2026-08-07 快照；🔴 `各地短期補習班數量` 欄是全國總數 17772 不是縣市數，popup 禁顯示",
    },
    // 本主題點數之最（17,137）→ 切 PMTiles，透明度／大小 slider 與其餘幼托三層分開
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "edu-cram",
      url: "./education/cram_schools_v2.pmtiles",
      sourceLayer: "cram_schools",
      minzoom: 7,
      maxzoom: 15,
    },
    legend: "schools",
    popup: "eduCramSchool",
    params: { count: 4, kinds: ["multiSelect", "palette", "slider", "slider"] },
    description: "短期補習班 17,137 點（依類別分色；上游 daily 更新，前端為快照）",
    topics: ["教育", "補習", "幼托"],
  },

  eduAfterschoolCare: {
    key: "eduAfterschoolCare",
    country: "TW", section: { theme: "教育 Education", group: "幼托補習 Childcare & Cram" },
    ...layerName({ zh: "兒童課後照顧中心", alt: "Afterschool Care" }),
    expandable: true,
    color: EDUCATION_LAYER_COLORS.eduAfterschoolCare,
    icon: Users,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "afterschool_care", confidence: "HIGH" }],
      note: "第 38 主題 education；兒童課後照顧服務中心 782 點 — schema 與幼兒園不同（`名稱`／`縣市`）；`立案時間` 是民國 YYYMMDD",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "edu-afterschool", url: "./education/afterschool_care.geojson" },
    legend: "schools",
    popup: "eduAfterschoolCare",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "兒童課後照顧服務中心 782 點（單色 POI）",
    topics: ["教育", "幼托", "課後照顧"],
  },

  eduMutualCare: {
    key: "eduMutualCare",
    country: "TW", section: { theme: "教育 Education", group: "幼托補習 Childcare & Cram" },
    ...layerName({ zh: "互助教保服務中心", alt: "Mutual Care" }),
    expandable: true,
    color: EDUCATION_LAYER_COLORS.eduMutualCare,
    icon: HeartHandshake,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "mutual_care", confidence: "HIGH" }],
      note: "第 38 主題 education；職場／社區互助教保服務中心 148 點 — 欄位與幼兒園幾乎相同（代碼欄名為 `學校代碼`），popup 共用同一個 panel",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "edu-mutual-care", url: "./education/mutual_care.geojson" },
    legend: "schools",
    popup: "eduMutualCare",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "職場／社區互助教保服務中心 148 點（全數私立）",
    topics: ["教育", "幼托", "互助教保"],
  },

  // ══════════════════════════════════════════════════════════════
  //  🤝 社福長照 Welfare 9 層（第 40 主題；2026-08-13 上游 welfare 批次）
  //  同構家族：9 層都是靜態 GeoJSON 點層、欄位契約共通、走 registry 通用路徑
  //  （**沒有** loader / hook / CustomLayer），一個 legend 元件涵蓋 9 個 key
  //  （id 取首個 key "welfareNursingHomes"），color 全部引用 WELFARE_LAYER_COLORS。
  //
  //  🔴 三個會接錯的地方（完整版見 welfareTypes.ts 檔頭 / 上游 handoff 開場）：
  //   1. `welfareLtcInstitutions`（長照服務法**立案機構** 3,117）與既有 `medLTC`
  //      （長照 2.0 **特約單位** 23,894）是兩套互不相容的登記體系，名稱交集只有
  //      2,365。**不可 UNION** —— 併起來會重複計算又漏算。故本批不與 medLTC 合併、
  //      不共用 legend、不放同一個主題群，讓使用者自己選一邊。
  //   2. 既有 `welfareCenters`（2026-11-08 TWL-12 起與本批同放 社福長照／公部門與民間）
  //      來源不同、不是本批的一員。本批的 `welfareGovOffices` 已在上游把 `T0103` 社福服務中心排掉（307→151）
  //      正是為了不跟它重複 → **兩層零重疊，可放心同時開**；要算「全部公部門社福
  //      據點」時記得把 welfareCenters 的 162 筆加回來。
  //   3. `permit_status` **不是**有效/失效（上游沒發代碼表，已用兩份現行名冊回推
  //      證偽）→ 9 層一律不拿它做 filter，popup 也不顯示。
  //
  //  ⚠️ 98 筆（約 1%）`coord_precision === "approximate"` 是路段／區中心不是門牌。
  //     9 層共用同一組精度篩選 select ＋ 高 zoom 降階顯示（welfareTypes 的兩個
  //     含 zoom 的 expr）。**不刪點** —— 那些機構是真的存在。
  // ══════════════════════════════════════════════════════════════
  welfareNursingHomes: {
    key: "welfareNursingHomes",
    country: "TW", section: { theme: "社福長照 Welfare", group: "住宿照顧" },
    ...layerName({ zh: "護理機構", alt: "Nursing Homes" }),
    expandable: true,
    color: WELFARE_LAYER_COLORS.welfareNursingHomes,
    icon: BedDouble,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "nursing_homes", confidence: "HIGH" }],
      note: "1,611 點（座標 100%）；1,499 筆帶 nh_type/床數/評鑑，另 112 筆只有骨幹基本欄。⚠️ 床數三欄上游給的是**字串**",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "welfare-nursing-homes", url: "./welfare/nursing_homes_national.geojson" },
    legend: "welfareNursingHomes",
    popup: "welfareNursingHomes",
    params: { count: 4, kinds: ["select", "select", "slider", "slider"] },
    description: "護理機構全國 1,611 點（一般護理之家／居家護理所／產後護理之家三分色，半徑隨總床數）",
    topics: ["社福", "長照", "護理之家", "床數"],
  },

  welfareElderlyHomes: {
    key: "welfareElderlyHomes",
    country: "TW", section: { theme: "社福長照 Welfare", group: "住宿照顧" },
    ...layerName({ zh: "老人住宿機構", alt: "Elderly Homes" }),
    expandable: true,
    color: WELFARE_LAYER_COLORS.welfareElderlyHomes,
    icon: HeartPulse,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "elderly_care_homes", confidence: "HIGH" }],
      note: "1,160 點（座標 100%）；1,090 筆帶核定床數/公私別/立案日期，另 70 筆只有骨幹基本欄",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "welfare-elderly-homes", url: "./welfare/elderly_care_homes_national_v2.geojson" },
    legend: "welfareNursingHomes",
    popup: "welfareElderlyHomes",
    params: { count: 4, kinds: ["multiSelect", "select", "slider", "slider"] },
    description: "老人住宿機構全國 1,160 點（公立／公設民營／私立分色，半徑隨核定床數）",
    topics: ["社福", "長照", "老人機構", "床數"],
  },

  welfareDisability: {
    key: "welfareDisability",
    country: "TW", section: { theme: "社福長照 Welfare", group: "住宿照顧" },
    ...layerName({ zh: "身障福利機構", alt: "Disability" }),
    expandable: true,
    color: WELFARE_LAYER_COLORS.welfareDisability,
    icon: Accessibility,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "disability_facilities", confidence: "HIGH" }],
      note: "334 點（座標 100%）；266 筆帶核定/實際安置量 → 使用率分色。⚠️ 88 筆分母為 0 或無欄位，落灰不可當 0%",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "welfare-disability", url: "./welfare/disability_facilities_national.geojson" },
    legend: "welfareNursingHomes",
    popup: "welfareDisability",
    params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "身心障礙福利機構全國 334 點（實際安置／核定量使用率分色，88 筆無核定量落灰）",
    topics: ["社福", "身心障礙", "使用率"],
  },

  welfareLtcInstitutions: {
    key: "welfareLtcInstitutions",
    country: "TW", section: { theme: "社福長照 Welfare", group: "長照與托育" },
    ...layerName({ zh: "長照立案機構", alt: "LTC Institutions" }),
    expandable: true,
    color: WELFARE_LAYER_COLORS.welfareLtcInstitutions,
    icon: HeartHandshake,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "ltc_institutions", confidence: "HIGH" }],
      note: "🔴 《長照服務法》**立案機構** 3,117（座標 100%）—— 與既有 medLTC 的**特約單位** 23,894 是兩套體系，名稱交集僅 2,365，不可 UNION",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "welfare-ltc-institutions", url: "./welfare/ltc_institutions_national.geojson" },
    legend: "welfareNursingHomes",
    popup: "welfareLtcInstitutions",
    params: { count: 4, kinds: ["select", "select", "slider", "slider"] },
    description: "長照服務法立案機構全國 3,117 點（居家式／社區式／住宿式／綜合式四分色；與「長照機構」的特約單位不同體系）",
    topics: ["社福", "長照", "立案機構"],
  },

  welfareChildcare: {
    key: "welfareChildcare",
    country: "TW", section: { theme: "社福長照 Welfare", group: "長照與托育" },
    ...layerName({ zh: "托嬰中心", alt: "Childcare" }),
    expandable: true,
    color: WELFARE_LAYER_COLORS.welfareChildcare,
    icon: Baby,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "childcare_centers", confidence: "HIGH" }],
      note: "1,578 點（座標 100%）。⚠️ 名單約 21 個月舊（骨幹 165355 的 Last-Modified 停在 2024-11-12，托嬰異動頻繁）；居家托育（保母）**仍無全國源**",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "welfare-childcare", url: "./welfare/childcare_centers_national.geojson" },
    legend: "welfareNursingHomes",
    popup: "welfareChildcare",
    params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "機構式托嬰中心全國 1,578 點（⚠️ 名單約 21 個月舊；不含居家托育保母）",
    topics: ["社福", "托育", "兒童"],
  },

  welfareChildServices: {
    key: "welfareChildServices",
    country: "TW", section: { theme: "社福長照 Welfare", group: "長照與托育" },
    ...layerName({ zh: "兒少服務", alt: "Child Services" }),
    expandable: true,
    color: WELFARE_LAYER_COLORS.welfareChildServices,
    icon: Users,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "child_services", confidence: "HIGH" }],
      note: "1,396 點／母體 1,425（座標 98.0%）。⚠️ 少的 29 筆是**結構性無地址**（行動據點、到宅療育、依法保密的安置機構），不是待 geocode。三類混裝：早療 1,084／親子館 196／兒少福利與安置 116",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "welfare-child-services", url: "./welfare/child_services_national.geojson" },
    legend: "welfareNursingHomes",
    popup: "welfareChildServices",
    params: { count: 4, kinds: ["select", "select", "slider", "slider"] },
    description: "兒少服務全國 1,396 點（早療／親子館／兒少安置三類分色；⚠️ 早療含醫院診所，與醫療主題重疊）",
    topics: ["社福", "兒童", "早期療育"],
  },

  welfareGovOffices: {
    key: "welfareGovOffices",
    country: "TW", section: { theme: "社福長照 Welfare", group: "公部門與民間" },
    ...layerName({ zh: "公部門社福據點", alt: "Gov Offices" }),
    expandable: true,
    color: WELFARE_LAYER_COLORS.welfareGovOffices,
    icon: Landmark,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "welfare_service_centers", confidence: "HIGH" }],
      note: "151 點／母體 307（座標 100%）。少的 156 筆是**刻意排他過濾**（T0103 社福服務中心已由既有 welfareCenters 呈現）→ 兩層零重疊，可同時開。⚠️ 性侵害防治中心只有 13 筆（22 縣市應各 1，datagov 13718 連結 404）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "welfare-gov-offices", url: "./welfare/welfare_gov_offices_national.geojson" },
    legend: "welfareNursingHomes",
    popup: "welfareGovOffices",
    params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "公部門社福據點全國 151 點（局處／防治中心／長照管理中心／公所；已排除「社福中心」圖層既有的 162 筆）",
    topics: ["社福", "公部門", "公共服務"],
  },

  welfareMentalHealth: {
    key: "welfareMentalHealth",
    country: "TW", section: { theme: "社福長照 Welfare", group: "公部門與民間" },
    ...layerName({ zh: "心理衛生機構", alt: "Mental Health" }),
    expandable: true,
    color: WELFARE_LAYER_COLORS.welfareMentalHealth,
    icon: Activity,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "mental_health_facilities", confidence: "HIGH" }],
      note: "70 點（座標 100%）；社區心衛中心 33／毒防中心 21／康復之家 8／心理諮商所 4／社區復健 4",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "welfare-mental-health", url: "./welfare/mental_health_facilities_national.geojson" },
    legend: "welfareNursingHomes",
    popup: "welfareMentalHealth",
    params: { count: 4, kinds: ["multiSelect", "select", "slider", "slider"] },
    description: "心理衛生機構全國 70 點（社區心衛中心／毒防中心／康復之家／心理諮商所／社區復健五分色）",
    topics: ["社福", "心理衛生", "毒品防制"],
  },

  welfareSocialWorkOrgs: {
    key: "welfareSocialWorkOrgs",
    country: "TW", section: { theme: "社福長照 Welfare", group: "公部門與民間" },
    ...layerName({ zh: "社福團體", alt: "Social Work Orgs" }),
    expandable: true,
    color: WELFARE_LAYER_COLORS.welfareSocialWorkOrgs,
    icon: Briefcase,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "social_work_orgs", confidence: "HIGH" }],
      note: "587 點（座標 100%）。🔴 這是**組織**不是服務設施，地址多為辦公室 —— 上游明確不建議放進服務可近性分析，故配灰色降存在感、預設關閉",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "welfare-social-work-orgs", url: "./welfare/social_work_orgs_national.geojson" },
    legend: "welfareNursingHomes",
    popup: "welfareSocialWorkOrgs",
    params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "社福團體／社工事務所／基金會全國 587 點（⚠️ 是登記組織不是服務設施，地址多為辦公室，不可當可近性指標）",
    topics: ["社福", "民間團體", "社工"],
  },

  // ══════════════════════════════════════════════════════════════
  //  Phase 2 批 3 —— 林業 Forestry 16 層
  //  與同批教育**幾乎每個維度都相反**，一批之內就撞完兩極：
  //    labelMobile 教育 17/17，林業只有 mountainHuts / hikingTrails 2/16；
  //    popup 教育是「多個 key 擠進一個 layerType」，林業是**依幾何型別分類**——
  //    `forestryPolygon`(3) / `forestryPOI`(8) / `forestryLine`(1) 三個泛型
  //    layerType 吃掉 12 層，另外 3 層各有專屬（canopyGiants / mountainHut /
  //    hikingTrails），canopyHeight 是 raster **完全沒有 popup**（本批唯一 null）。
  //
  //  legend：14 層共用 `forestCompartments`（LEGEND_REGISTRY 一筆 entry 覆蓋
  //  整個林業主題），canopyHeight / canopyGiants 各自獨佔。本批 0 層 legend: null。
  //
  //  ⚠️ 色票：本主題**沒有**餵 LAYER_COLORS 的 `*_LAYER_COLORS` 常數
  //  （forestReserveTypes 的 FOREST_RESERVE_TYPE_MATCH 依保安林類別、
  //  canopyGiantsTypes 依距離帶，都是 category-keyed 的表達式，LAYER_COLORS
  //  從未 import）→ 照批 2 判準寫字面 hex，不引用。
  //
  //  dataClass A 11 / B 5。B 的 5 層（forestCompartments・forestReserve・
  //  forestRoads・hikingTrails・canopyHeight）已核對 scripts/deploy 的
  //  upload-deploy-assets.sh 清單（觸點 #20）全數在列。canopyHeight 是 raster
  //  PMTiles，**沒有 sourceLayer**（其餘 4 層有）—— source 欄位的 optional
  //  sourceLayer 正是為這種形狀留的。
  // ══════════════════════════════════════════════════════════════
  vegetationForestTypes: {
    key: "vegetationForestTypes", country: "TW", section: { theme: "林業 Forestry", group: "林班與林型 Compartments & Forest Types" }, ...layerName({ zh: "植群與森林林型", alt: "Vegetation & Forest Types" }), expandable: true,
    color: ATLAS_LAYER_COLORS.vegetationForestTypes, icon: Trees,
    upstream: { status: "verified", datasets: [{ datasetId: "natural_vegetation_map", confidence: "HIGH" }, { datasetId: "forest_types_4th_survey", confidence: "HIGH" }], processing: "analytics forestry/vegetation_forest_types：林保署 data.gov.tw 9930 天然植群圖（2014，49,943 面）、57873 第四次森林資源調查林型（575,206 面）；全量檔 z11–14，概覽小檔 z4–10＝EPSG:3826 100 m 格網化→去 <4 格碎塊→向量化→50 m 簡化→依大類融合（只有 *_class_key）", note: "面積用幾何計算（植群 AREA_HA 有離群值）；林型「針闊葉樹混」截斷寫法已併入「針闊葉樹混淆」。全覆蓋土地覆蓋圖，不做點／面切換。" },
    dataClass: "B", source: [
      { kind: "pmtiles", sourceId: "natural-vegetation-map-z4-10", url: "./forestry/natural_vegetation_map_2014_z4_10.pmtiles", sourceLayer: "natural_vegetation_map_z4_10", minzoom: 4, maxzoom: 10 },
      { kind: "pmtiles", sourceId: "natural-vegetation-map", url: "./forestry/natural_vegetation_map_2014.pmtiles", sourceLayer: "natural_vegetation_map", minzoom: 11, maxzoom: 14 },
      { kind: "pmtiles", sourceId: "forest-types-4th-survey-z4-10", url: "./forestry/forest_types_4th_survey_z4_10.pmtiles", sourceLayer: "forest_types_4th_survey_z4_10", minzoom: 4, maxzoom: 10 },
      { kind: "pmtiles", sourceId: "forest-types-4th-survey", url: "./forestry/forest_types_4th_survey.pmtiles", sourceLayer: "forest_types_4th_survey", minzoom: 11, maxzoom: 14 },
    ],
    legend: "vegetationForestTypes", popup: "vegetationForestTypes", params: { count: 3, kinds: ["select", "multiSelect", "slider"] },
    description: "天然植群圖（2014）與第四次森林資源調查林型，可切換資料集；放大後可點選看植群型與林型。",
    topics: ["林業", "植群", "植被", "森林", "林型", "土地覆蓋", "林保署"],
  },
  forestCompartments: {
    key: "forestCompartments",
    country: "TW", section: { theme: "林業 Forestry", group: "林班與林型 Compartments & Forest Types" },
    ...layerName({ zh: "林班", alt: "Compartments" }),
    expandable: true,
    color: "#15803D",
    icon: Trees,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "national_forest_compartments", confidence: "HIGH" }],
    },
    dataClass: "B",
    source: [
      {
      kind: "pmtiles",
      sourceId: "forest-compartments",
      url: "./forestry/national_forest_compartments.pmtiles",
      sourceLayer: "national_forest_compartments",
      minzoom: 0,
      maxzoom: 13,
    },
      { kind: "pmtiles", sourceId: "forest-compartments-points", url: "./forestry/national_forest_compartments_points.pmtiles", sourceLayer: "national_forest_compartments_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "forestCompartments",
    popup: "forestryPolygon",
    params: { count: 5, kinds: ["select", "slider", "slider", "toggle", "slider"] },
    description: "國有林事業區林班界（面層切片）",
    topics: ["林業", "林班", "土地使用"],
  },

  forestReserve: {
    key: "forestReserve",
    country: "TW", section: { theme: "自然保育 Conservation", group: "森林保育 Forest Conservation" },
    ...layerName({ zh: "保安林", alt: "Reserve" }),
    expandable: true,
    color: "#0F766E",
    icon: Shield,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "forest_reserve", confidence: "HIGH" }],
    },
    dataClass: "B",
    source: [
      {
      kind: "pmtiles",
      sourceId: "forest-reserve",
      url: FOREST_RESERVE_PMTILES_URL,
      sourceLayer: "forest_reserve",
      minzoom: 0,
      maxzoom: 13,
    },
      { kind: "pmtiles", sourceId: "forest-reserve-points", url: "./forestry/forest_reserve_points.pmtiles", sourceLayer: "forest_reserve_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "forestCompartments",
    popup: "forestryPolygon",
    params: { count: 6, kinds: ["select", "multiSelect", "slider", "slider", "toggle", "slider"] },
    description: "保安林編號區（依保安林種類分色）",
    topics: ["林業", "保安林", "土地使用"],
  },

  forestRecreation: {
    key: "forestRecreation",
    country: "TW", section: { theme: "自然保育 Conservation", group: "森林保育 Forest Conservation" },
    ...layerName({ zh: "森林遊樂區", alt: "Recreation" }),
    expandable: true,
    color: "#65A30D",
    icon: TreePine,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "forest_recreation_areas", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: [
      {
      kind: "geojson",
      sourceId: "forest-recreation",
      url: "./forestry/forest_recreation_areas.geojson",
    },
      { kind: "geojson", sourceId: "forest-recreation-points", url: "./forestry/forest_recreation_areas.geojson" },
    ],
    legend: "forestCompartments",
    popup: "forestryPolygon",
    params: { count: 5, kinds: ["select", "slider", "slider", "toggle", "slider"] },
    description: "國家森林遊樂區範圍（面層）",
    topics: ["林業", "遊樂區", "觀光"],
  },

  forestFlatParks: {
    key: "forestFlatParks",
    country: "TW", section: { theme: "林業 Forestry", group: "林班與林型 Compartments & Forest Types" },
    ...layerName({ zh: "平地森林", alt: "Flat Parks" }),
    expandable: true,
    color: "#A3E635",
    icon: Sprout,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "flat_forest_parks", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "forest-flat-parks",
      url: "./forestry/flat_forest_parks.geojson",
    },
    legend: "forestCompartments",
    // 雖列在「分區」子群，資料實為點位 → popup 走 forestryPOI 而非 forestryPolygon
    popup: "forestryPOI",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "平地森林園區點位",
    topics: ["林業", "平地森林", "公共設施"],
  },

  canopyHeight: {
    key: "canopyHeight",
    country: "TW", section: { theme: "林業 Forestry", group: "樹冠 Canopy" },
    ...layerName({ zh: "樹冠高度", alt: "Canopy Height" }),
    expandable: true,
    color: "#33691e",
    icon: Ruler,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "canopy_height_meta", confidence: "HIGH" }],
      note: "全台樹冠高度 raster PMTiles（Meta/WRI 2020 10m，public/forestry/canopy_height_taiwan.pmtiles）。",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "canopy-height",
      url: "./forestry/canopy_height_rgb_taiwan.pmtiles",
      // raster 切片沒有 vector sourceLayer —— 本批唯一一筆
      minzoom: 6,
      maxzoom: 12,
    },
    legend: "canopyHeight",
    // 本批唯一沒有向量 feature 的層（raster，GIS_LAYERS 無條目）——
    // W2：值編碼 raster 的點擊讀值探針（rasterProbeSampler，對標 climateFieldSampler）。
    // urbanHeat 與 canopyHeight 共用 `rasterProbe` 一個 layerType —— 兩層可能同時開啟，
    // 一次點擊就該同時得到兩個讀數（同 climateField 的風場/海流）。
    // 解碼：R 的原始 DN 就是公尺高度（overlayRegistry canopyHeight 註解：色帶 stop 0.025↔1m）。
    popup: "rasterProbe",
    params: { count: 1, kinds: ["slider"] },
    description: "全台樹冠高度 raster（Meta/WRI 2020 10m，RGB 編碼切片）",
    topics: ["林業", "樹冠", "遙測"],
  },

  canopyGiants: {
    key: "canopyGiants",
    country: "TW", section: { theme: "林業 Forestry", group: "樹冠 Canopy" },
    ...layerName({ zh: "樹冠巨木", alt: "Canopy Giants" }),
    expandable: true,
    color: "#a50026",
    icon: TreePine,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["canopy_height_meta"],
      derivationType: "coverage",
      processing: "從 Meta/WRI 10m 樹冠高度資料篩出 45m+ 巨木，再以可及性分析補上距離分級。",
      processingText: "從 Meta 與世界資源研究所的 10 公尺樹冠高度資料篩出樹高 45 公尺以上的巨木，再依可到達的距離分級。",
      note: "衍生 GeoJSON：public/forestry/canopy_giants_taiwan.geojson。",
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "canopy-giants",
      url: "./forestry/canopy_giants_taiwan.geojson",
    },
    legend: "canopyGiants",
    popup: "canopyGiants",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "樹冠 45 公尺以上巨木點位（依離步道的距離分色）",
    topics: ["林業", "巨木", "衍生分析"],
  },

  forestTreatmentWorks: {
    key: "forestTreatmentWorks",
    country: "TW", section: { theme: "林業 Forestry", group: "林道、鐵路與工程 Forest Roads, Railway & Works" },
    ...layerName({ zh: "治理工程", alt: "Treatment Works" }),
    expandable: true,
    color: "#F59E0B",
    icon: Hammer,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "forestry_treatment_works", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "forest-treatment-works",
      url: "./forestry/forestry_treatment_works.geojson",
    },
    legend: "forestCompartments",
    popup: "forestryPOI",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "林業治理工程點位（崩塌地治理／野溪整治等）",
    topics: ["林業", "治理工程", "防災"],
  },

  forestTrailSigns: {
    key: "forestTrailSigns",
    country: "TW", section: { theme: "林業 Forestry", group: "步道與山屋 Trails & Mountain Huts" },
    ...layerName({ zh: "步道路標", alt: "Trail Signs" }),
    expandable: true,
    color: "#84CC16",
    icon: MapPin,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "mountain_trail_signs", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "forest-trail-signs",
      url: "./forestry/mountain_trail_signs.geojson",
    },
    legend: "forestCompartments",
    popup: "forestryPOI",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "山區步道路標點位（與山屋／通訊點疊圖 = 登山安全敘事）",
    topics: ["林業", "步道", "登山"],
  },

  forestSignalPoints: {
    key: "forestSignalPoints",
    country: "TW", section: { theme: "林業 Forestry", group: "步道與山屋 Trails & Mountain Huts" },
    ...layerName({ zh: "通訊點", alt: "Signal Points" }),
    expandable: true,
    color: "#22C55E",
    icon: Signal,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "mountain_signal_points", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "forest-signal-points",
      url: "./forestry/mountain_signal_points.geojson",
    },
    legend: "forestCompartments",
    popup: "forestryPOI",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "山區手機通訊可用點位（登山安全用）",
    topics: ["林業", "通訊", "登山"],
  },

  forestEducationCenters: {
    key: "forestEducationCenters",
    country: "TW", section: { theme: "林業 Forestry", group: "步道與山屋 Trails & Mountain Huts" },
    ...layerName({ zh: "自然教育中心", alt: "Natural Education Centers" }),
    expandable: true,
    color: "#0EA5E9",
    icon: GraduationCap,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "forest_education_centers", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "forest-education-centers",
      url: "./forestry/forest_education_centers.geojson",
    },
    legend: "forestCompartments",
    popup: "forestryPOI",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "林業保育署自然教育中心點位",
    topics: ["林業", "環境教育", "公共設施"],
  },

  mountainHuts: {
    key: "mountainHuts",
    country: "TW", section: { theme: "林業 Forestry", group: "步道與山屋 Trails & Mountain Huts" },
    ...layerName({ zh: "山屋・高山營地", alt: "Mountain Huts" }),
    expandable: true,
    color: "#ec4899",
    icon: Tent,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "mountain_huts", confidence: "HIGH" }],
      processing: "官方玉山國家公園 30 × OSM 126 走 trust chain（250m + 名稱 0.55）跨源命中 20，合成 136 實體；OSM 部分 ODbL",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mountain-huts", url: "./forestry/mountain_huts.geojson" },
    legend: "forestCompartments",
    popup: "mountainHut",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "山屋・高山營地 136 處（官方 30 × OSM 126 跨源合成）",
    topics: ["林業", "山屋", "登山"],
  },

  forestDamLakes: {
    key: "forestDamLakes",
    country: "TW", section: { theme: "災害 Hazard", group: "崩塌與山坡地 Landslide & Slopeland" },
    ...layerName({ zh: "堰塞湖", alt: "Dam Lakes" }),
    expandable: true,
    color: "#06B6D4",
    icon: Waves,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "dam_lakes_in_forest", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "forest-dam-lakes",
      url: "./forestry/dam_lakes_in_forest.geojson",
    },
    legend: "forestCompartments",
    popup: "forestryPOI",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "林區內堰塞湖點位（崩塌堵塞形成，土砂災害關聯）",
    topics: ["林業", "堰塞湖", "防災"],
  },

  forestRoads: {
    key: "forestRoads",
    country: "TW", section: { theme: "林業 Forestry", group: "林道、鐵路與工程 Forest Roads, Railway & Works" },
    ...layerName({ zh: "林道", alt: "Forest Roads" }),
    expandable: true,
    color: "#A16207",
    icon: Route,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "forest_roads", confidence: "HIGH" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "forest-roads",
      url: "./forestry/forest_roads.pmtiles",
      sourceLayer: "forest_roads",
      minzoom: 0,
      maxzoom: 14,
    },
    legend: "forestCompartments",
    // 本批唯一的 forestryLine（線層專屬 layerType）
    popup: "forestryLine",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "全台林道線形",
    topics: ["林業", "林道", "路網"],
  },

  forestAlishanRail: {
    key: "forestAlishanRail",
    country: "TW", section: { theme: "林業 Forestry", group: "林道、鐵路與工程 Forest Roads, Railway & Works" },
    ...layerName({ zh: "阿里山鐵路", alt: "Alishan Rail" }),
    expandable: true,
    color: ATLAS_LAYER_COLORS.forestAlishanRail,
    icon: TrainFront,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "alishan_forest_railway_points", confidence: "HIGH" }],
      processing: "analytics transportation/alishan_forest_railway_points v1：林鐵及文資處 data.gov.tw 136446（22 站，WGS84）＋38128 SHP 中無車站代號的 5 點，共 27 點；里程、海拔補自 38128",
      note: "取代舊來源（datasetId 誤掛 wildlife_distribution_3rd_alt 的 38128 25 點）；沼平、對高岳、祝山為支線，里程不可與本線比較。",
    },
    dataClass: "B",
    source: { kind: "pmtiles", sourceId: "forest-alishan-rail", url: "./forestry/alishan_forest_railway_points_v1.pmtiles", sourceLayer: "alishan_forest_railway_points", minzoom: 4, maxzoom: 14 },
    legend: "forestAlishanRail",
    popup: "forestAlishanRail",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "阿里山林業鐵路車站 22 站與監工區、車庫園區、水山（共 27 點），含里程、海拔與站介紹連結。",
    topics: ["林業", "鐵道", "文化資產", "阿里山"],
  },

  hikingTrails: {
    key: "hikingTrails",
    country: "TW", section: { theme: "林業 Forestry", group: "步道與山屋 Trails & Mountain Huts" },
    ...layerName({ zh: "全台步道", alt: "Hiking Trails" }),
    expandable: true,
    color: "#d62728",
    icon: Footprints,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "hiking_trails", confidence: "HIGH" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "hiking-trails",
      url: "./forestry/hiking_trails.pmtiles",
      sourceLayer: "hiking_trails",
      minzoom: 0,
      maxzoom: 13,
    },
    legend: "forestCompartments",
    popup: "hikingTrails",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "全台步道 7,339 條線形（glow + line 兩個 layer）",
    topics: ["林業", "步道", "登山"],
  },

  forestWildlife: {
    key: "forestWildlife",
    country: "TW", section: { theme: "自然保育 Conservation", group: "綠網與生態 Ecological Networks" },
    ...layerName({ zh: "野生動物分布", alt: "Wildlife" }),
    expandable: true,
    color: "#A855F7",
    icon: PawPrint,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "wildlife_distribution_3rd", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "forest-wildlife",
      url: "./forestry/wildlife_distribution_3rd.geojson",
    },
    legend: "forestCompartments",
    popup: "forestryPOI",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "第三次野生動物分布調查點位",
    topics: ["林業", "生態", "野生動物"],
  },
  // ══════════════════════════════════════════════════════════════
  //  Phase 2 批 4 —— 房地產 Real Estate 7 層
  //  拍板②（同 key 多 config）的**唯一實例**：`propertyValueGrid` 的 source 是
  //  三筆 pmtiles 陣列（150m / 450m / 1.5km），順序 = OVERLAY_REGISTRY 順序。
  //  租賃／買賣／預售 6 層是「一 key 一 config」的老形狀，別跟上面混為一談：
  //  三張 Grid 共用 sourceId `re-grid`（同一份切片以 type filter 切分），
  //  三張 Point 共用同一個 Three.js CustomLayer。
  //  legend 一個 id `realEstateRentalGrid` 吃掉全部 7 層裡的 6 層＋自己一層。
  // ══════════════════════════════════════════════════════════════
  realEstateRentalGrid: {
    key: "realEstateRentalGrid",
    country: "TW", section: { theme: "房地產 Real Estate", group: "租賃" },
    ...layerName({ zh: "租賃熱力圖", alt: "Rental Grid" }),
    expandable: true,
    color: "#41919A",
    icon: Building2,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "real_estate", confidence: "LOW" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "re-grid",
      url: "./coverage/real_estate_grid.pmtiles",
      sourceLayer: "real_estate_grid",
      minzoom: 6,
      maxzoom: 14,
    },
    legend: "realEstateRentalGrid",
    popup: null,
    params: { count: 3, kinds: ["palette", "slider", "toggle"] },
    description: "實價登錄租賃案件 150m 網格中位單價",
    topics: ["房地產", "租賃", "網格"],
    longTerm: {
      kind: "periodSnapshot",
      // 涵蓋：src/lib/realEstateTime.ts RANGE_START／RANGE_END（2024Q3–2026Q1，RE_PERIODS 7 季）
      coverage: { start: "2024-07-01", end: "2026-03-31" },
      granularity: "quarter",
      data: {
        form: "singleFile",
        file: "./coverage/real_estate_grid.pmtiles",
        timeField: "period",
        note: "單一 PMTiles，period＝季（2024Q3…；ALL＝全期彙總，不是一期）",
      },
      summable: false, // 中位單價
      breaks: [],
    },
  },

  realEstateRentalPoint: {
    key: "realEstateRentalPoint",
    country: "TW", section: { theme: "房地產 Real Estate", group: "租賃" },
    ...layerName({ zh: "租賃交易點", alt: "Rental Point" }),
    expandable: true,
    color: "#41919A",
    icon: MapPin,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "real_estate", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "Three.js CustomLayer `re-points-three`（RealEstatePointsScene 讀 ./coverage/real_estate_points_buffer.bin，三種交易型別共用同一份 buffer 與同一個 layer，由 rePointsStore 的型別 filter 切分）—— 非 OVERLAY_REGISTRY",
      staticAssets: ["./coverage/real_estate_points_buffer.bin"],
    },
    legend: "realEstateRentalGrid",
    popup: null,
    params: { count: 2, kinds: ["slider", "toggle"] },
    description: "實價登錄租賃交易點位（時間軸播放，GPU fade）",
    topics: ["房地產", "租賃", "交易點"],
    longTerm: {
      kind: "event",
      // 涵蓋：src/lib/realEstateTime.ts RANGE_START／RANGE_END（2024Q3–2026Q1，RE_PERIODS 7 季）
      coverage: { start: "2024-07-01", end: "2026-03-31" },
      granularity: "day",
      data: {
        form: "singleFile",
        file: "./coverage/real_estate_points_buffer.bin",
        timeField: "trade_ts",
        note: "三種交易型別共用一份 buffer；tradeTsRel＝trade_ts − RANGE_START（float32）",
      },
      summable: true,
      breaks: [],
    },
  },

  realEstateSaleGrid: {
    key: "realEstateSaleGrid",
    country: "TW", section: { theme: "房地產 Real Estate", group: "買賣" },
    ...layerName({ zh: "買賣熱力圖", alt: "Sale Grid" }),
    expandable: true,
    color: "#d73027",
    icon: Building2,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "real_estate", confidence: "LOW" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "re-grid",
      url: "./coverage/real_estate_grid.pmtiles",
      sourceLayer: "real_estate_grid",
      minzoom: 6,
      maxzoom: 14,
    },
    legend: "realEstateRentalGrid",
    popup: null,
    params: { count: 2, kinds: ["slider", "toggle"] },
    description: "實價登錄買賣案件 150m 網格中位單價",
    topics: ["房地產", "買賣", "網格"],
    longTerm: {
      kind: "periodSnapshot",
      // 涵蓋：src/lib/realEstateTime.ts RANGE_START／RANGE_END（2024Q3–2026Q1，RE_PERIODS 7 季）
      coverage: { start: "2024-07-01", end: "2026-03-31" },
      granularity: "quarter",
      data: {
        form: "singleFile",
        file: "./coverage/real_estate_grid.pmtiles",
        timeField: "period",
        note: "單一 PMTiles，period＝季（2024Q3…；ALL＝全期彙總，不是一期）",
      },
      summable: false, // 中位單價
      breaks: [],
    },
  },

  realEstateSalePoint: {
    key: "realEstateSalePoint",
    country: "TW", section: { theme: "房地產 Real Estate", group: "買賣" },
    ...layerName({ zh: "買賣交易點", alt: "Sale Point" }),
    expandable: true,
    color: "#d73027",
    icon: MapPin,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "real_estate", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "Three.js CustomLayer `re-points-three`（RealEstatePointsScene 讀 ./coverage/real_estate_points_buffer.bin，三種交易型別共用同一份 buffer 與同一個 layer，由 rePointsStore 的型別 filter 切分）—— 非 OVERLAY_REGISTRY",
      staticAssets: ["./coverage/real_estate_points_buffer.bin"],
    },
    legend: "realEstateRentalGrid",
    popup: null,
    params: { count: 2, kinds: ["slider", "toggle"] },
    description: "實價登錄買賣交易點位（時間軸播放，GPU fade）",
    topics: ["房地產", "買賣", "交易點"],
    longTerm: {
      kind: "event",
      // 涵蓋：src/lib/realEstateTime.ts RANGE_START／RANGE_END（2024Q3–2026Q1，RE_PERIODS 7 季）
      coverage: { start: "2024-07-01", end: "2026-03-31" },
      granularity: "day",
      data: {
        form: "singleFile",
        file: "./coverage/real_estate_points_buffer.bin",
        timeField: "trade_ts",
        note: "三種交易型別共用一份 buffer；tradeTsRel＝trade_ts − RANGE_START（float32）",
      },
      summable: true,
      breaks: [],
    },
  },

  realEstatePresaleGrid: {
    key: "realEstatePresaleGrid",
    country: "TW", section: { theme: "房地產 Real Estate", group: "預售" },
    ...layerName({ zh: "預售熱力圖", alt: "Presale Grid" }),
    expandable: true,
    color: "#fd8d3c",
    icon: Building2,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "real_estate", confidence: "LOW" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "re-grid",
      url: "./coverage/real_estate_grid.pmtiles",
      sourceLayer: "real_estate_grid",
      minzoom: 6,
      maxzoom: 14,
    },
    legend: "realEstateRentalGrid",
    popup: null,
    params: { count: 3, kinds: ["palette", "slider", "toggle"] },
    description: "實價登錄預售屋 150m 網格中位單價",
    topics: ["房地產", "預售", "網格"],
    longTerm: {
      kind: "periodSnapshot",
      // 涵蓋：src/lib/realEstateTime.ts RANGE_START／RANGE_END（2024Q3–2026Q1，RE_PERIODS 7 季）
      coverage: { start: "2024-07-01", end: "2026-03-31" },
      granularity: "quarter",
      data: {
        form: "singleFile",
        file: "./coverage/real_estate_grid.pmtiles",
        timeField: "period",
        note: "單一 PMTiles，period＝季（2024Q3…；ALL＝全期彙總，不是一期）",
      },
      summable: false, // 中位單價
      breaks: [],
    },
  },

  realEstatePresalePoint: {
    key: "realEstatePresalePoint",
    country: "TW", section: { theme: "房地產 Real Estate", group: "預售" },
    ...layerName({ zh: "預售交易點", alt: "Presale Point" }),
    expandable: true,
    color: "#fd8d3c",
    icon: MapPin,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "real_estate", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "Three.js CustomLayer `re-points-three`（RealEstatePointsScene 讀 ./coverage/real_estate_points_buffer.bin，三種交易型別共用同一份 buffer 與同一個 layer，由 rePointsStore 的型別 filter 切分）—— 非 OVERLAY_REGISTRY",
      staticAssets: ["./coverage/real_estate_points_buffer.bin"],
    },
    legend: "realEstateRentalGrid",
    popup: null,
    params: { count: 2, kinds: ["slider", "toggle"] },
    description: "實價登錄預售屋交易點位（時間軸播放，GPU fade）",
    topics: ["房地產", "預售", "交易點"],
    longTerm: {
      kind: "event",
      // 涵蓋：src/lib/realEstateTime.ts RANGE_START／RANGE_END（2024Q3–2026Q1，RE_PERIODS 7 季）
      coverage: { start: "2024-07-01", end: "2026-03-31" },
      granularity: "day",
      data: {
        form: "singleFile",
        file: "./coverage/real_estate_points_buffer.bin",
        timeField: "trade_ts",
        note: "三種交易型別共用一份 buffer；tradeTsRel＝trade_ts − RANGE_START（float32）",
      },
      summable: true,
      breaks: [],
    },
  },

  propertyValueAdmin: {
    key: "propertyValueAdmin",
    country: "TW", section: twStatisticsSection("propertyValueAdmin"),
    ...layerName({ zh: "不動產總市值行政區", alt: "Property Value" }),
    expandable: true,
    color: "#ec7014",
    icon: Coins,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromLayers: ["buildingsGba", "realEstateSaleGrid"],
      derivedFromDatasets: ["property_value"],
      derivationType: "custom",
      processing: "每棟 GBA 建物面積 × 樓層 × 所在網格實價買賣中位單價 × 縣市 GFA 校正係數，再聚合至縣市／鄉鎮市區",
      processingText: "以每棟建物面積乘上樓層數，再乘所在網格的實價登錄買賣中位單價，依各縣市總樓地板面積校正後，加總到縣市與鄉鎮市區。",
      note: "上游 pipeline taipei-gis-analytics/pipelines/urban_composite/property_value/；缺金門、連江、澎湖，缺值不當作 0",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "Static property_value_admin.json joined by administrative code to independent county/township PMTiles sources via feature-state",
      staticAssets: [
        "./urban/property_value_admin.json",
        "./base_map/county_boundary.pmtiles",
        "./base_map/township_boundary.pmtiles",
      ],
    },
    legend: "propertyValueAdmin",
    popup: "propertyValueAdmin",
    params: { count: 2, kinds: ["select", "slider"] },
    description: "不動產模型估值依縣市／鄉鎮市區聚合；市場交易建物口徑，缺值不是 0",
    topics: ["房地產", "總市值", "統計", "行政區"],
  },

  propertyValueGrid: {
    key: "propertyValueGrid",
    country: "TW", section: { theme: "房地產 Real Estate", group: "總市值" },
    ...layerName({ zh: "不動產總市值網格", alt: "Value Grid" }),
    expandable: true,
    color: "#ed6925",
    icon: Coins,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromLayers: ["buildingsGba", "realEstateSaleGrid"],
      derivedFromDatasets: ["property_value"],
      derivationType: "custom",
      processing: "每棟 GBA 建物 footprint × 樓層(h÷3.2) × 所在 150m 網格實價買賣中位單價 × per-county GFA 校正係數 → 聚合回 150m 格（v_mkt 萬元，市場only）；全台 204.1 兆",
      processingText: "以每棟建物的占地面積乘上樓層數（由建物高度推估，每層約 3.2 公尺），再乘所在 150 公尺方格的實價登錄買賣中位單價，依各縣市總樓地板面積校正後，加總成每格的估計市值（萬元）；全台合計約 204.1 兆元。",
      note: "上游 pipeline taipei-gis-analytics/pipelines/urban_composite/property_value/；handoff 見 docs/handoff/property-value.md",
    },
    dataClass: "B",
    source: [
      {
        kind: "pmtiles",
        sourceId: "property-value-grid-150",
        url: "./urban/property_value_grid_150m.pmtiles",
        sourceLayer: "grid_value_150m",
        minzoom: 4,
        maxzoom: 14,
      },
      {
        kind: "pmtiles",
        sourceId: "property-value-grid-450",
        url: "./urban/property_value_grid_450m.pmtiles",
        sourceLayer: "grid_value_450m",
        minzoom: 4,
        maxzoom: 13,
      },
      {
        kind: "pmtiles",
        sourceId: "property-value-grid-1500",
        url: "./urban/property_value_grid_1500m.pmtiles",
        sourceLayer: "grid_value_1500m",
        minzoom: 4,
        maxzoom: 12,
      },
    ],
    legend: "propertyValueGrid",
    popup: "propertyValueGrid",
    params: { count: 5, kinds: ["select", "select", "palette", "slider", "toggle"] },
    description: "全台不動產總市值網格，150 公尺／450 公尺／1.5 公里三種尺度（單位萬元，全台合計 204.1 兆）",
    topics: ["房地產", "總市值", "網格", "3D"],
  },
  // ══════════════════════════════════════════════════════════════
  //  Phase 2 批 4 —— 醫療 Medical 8 層
  //  POI 5 層共用一個 legend id `medHospital` 與一個 popup `medicalPOI`；
  //  分析 2 層（medIsochrone / medDesert）共用**同一個 fill layer**，
  //  是「兩個 toggle 一個 layer」的新形狀 —— 見 medDesert 就地註解。
  //  體質橫跨 A/B/C/D 四種，一個主題撞完全部。
  // ══════════════════════════════════════════════════════════════
  medHospital: {
    key: "medHospital",
    country: "TW", section: { theme: "醫療 Medical", group: "醫療院所與急救 Hospitals, Clinics & First Aid" },
    ...layerName({ zh: "醫院", alt: "Hospital" }),
    expandable: true,
    color: "#e53935",
    icon: Hospital,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "medical", confidence: "MED" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "medical-hospitals", url: "./geo/medical_hospitals.geojson" },
    legend: "medHospital",
    popup: "medicalPOI",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "全台醫院點位（醫療 POI 四層之首，量體最小走 geojson）",
    topics: ["醫療", "醫院", "POI"],
  },

  emergencyHospitals: {
    key: "emergencyHospitals",
    country: "TW", section: { theme: "醫療 Medical", group: "醫療院所與急救 Hospitals, Clinics & First Aid" },
    ...layerName({ zh: "急救責任醫院分級", alt: "Emergency Hospitals" }),
    expandable: true,
    color: "#a5b4fc",
    icon: HeartPulse,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "hospitals", confidence: "HIGH" }],
      processing: "analytics safety.emergency_hospitals 252 家（縣市開放資料 13 份 + 衛福部名冊）；座標為地址地理編碼；2026-05 匯入快照；29 家來源未標分級（未標分級 ≠ 一般級）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "emergency-hospitals", url: "./geo/emergency_hospitals.geojson" },
    legend: "emergencyHospitals",
    popup: "emergencyHospitalLevel",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "全國急救責任醫院 252 家，依重度／中度／一般分級上色（29 家來源未標分級另列灰色，快照 2026-05）",
    topics: ["醫療", "急救責任醫院", "急診", "分級"],
  },

  medClinic: {
    key: "medClinic",
    country: "TW", section: { theme: "醫療 Medical", group: "醫療院所與急救 Hospitals, Clinics & First Aid" },
    ...layerName({ zh: "診所 / 其他醫療", alt: "Clinic" }),
    expandable: true,
    color: "#42a5f5",
    icon: Stethoscope,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "medical", confidence: "MED" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "medical-clinics",
      url: "./geo/medical_clinics.pmtiles",
      sourceLayer: "medical_clinics",
      minzoom: 0,
      maxzoom: 12,
    },
    legend: "medHospital",
    popup: "medicalPOI",
    params: { count: 4, kinds: ["select", "palette", "slider", "slider"] },
    description: "全台診所與其他醫療機構點位（可篩選只看衛生所 407 處）",
    topics: ["醫療", "診所", "POI"],
  },

  medPharmacy: {
    key: "medPharmacy",
    country: "TW", section: { theme: "醫療 Medical", group: "醫療院所與急救 Hospitals, Clinics & First Aid" },
    ...layerName({ zh: "藥局", alt: "Pharmacy" }),
    expandable: true,
    color: "#66bb6a",
    icon: Pill,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "medical", confidence: "MED" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "medical-pharmacies",
      url: "./geo/medical_pharmacies.pmtiles",
      sourceLayer: "medical_pharmacies",
      minzoom: 0,
      maxzoom: 12,
    },
    legend: "medHospital",
    popup: "medicalPOI",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "全台健保特約藥局點位",
    topics: ["醫療", "藥局", "POI"],
  },

  medAED: {
    key: "medAED",
    country: "TW", section: { theme: "醫療 Medical", group: "醫療院所與急救 Hospitals, Clinics & First Aid" },
    ...layerName({ zh: "AED 點位", alt: "AED" }),
    expandable: true,
    color: "#fdd835",
    icon: HeartPulse,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "aed", confidence: "HIGH" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "medical-aed",
      url: "./geo/medical_aed_v2.pmtiles",
      sourceLayer: "medical_aed",
      minzoom: 0,
      maxzoom: 12,
    },
    legend: "medHospital",
    popup: "medicalPOI",
    params: { count: 3, kinds: ["palette", "slider", "slider"] },
    description: "全台公共 AED 設置點位",
    topics: ["醫療", "AED", "急救"],
  },

  medLTC: {
    key: "medLTC",
    country: "TW", section: { theme: "社福長照 Welfare", group: "長照與托育" },
    ...layerName({ zh: "長照機構", alt: "LTC" }),
    expandable: true,
    color: "#ab47bc",
    icon: Accessibility,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "long_term_care", confidence: "HIGH" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "medical-ltc",
      url: "./geo/medical_ltc_v2.pmtiles",
      sourceLayer: "medical_ltc",
      minzoom: 0,
      maxzoom: 12,
    },
    legend: "medHospital",
    popup: "medicalPOI",
    params: { count: 3, kinds: ["palette", "slider", "slider"] },
    description: "全台長期照顧服務機構點位",
    topics: ["醫療", "長照", "POI"],
  },

  erHospital: {
    key: "erHospital",
    country: "TW", section: { theme: "醫療 Medical", group: "即時 Emergency" },
    ...layerName({ zh: "急診壅塞", alt: "ER" }),
    expandable: true,
    color: "#ef4444",
    icon: Activity,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "er_hospital_realtime", confidence: "HIGH" }],
      note: "即時急診壅塞 RPC（get_er_hospital_latest / 24h，realtime.er_hospital_status）已 apply 到 production；座標 join medical geojson",
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "er-hospital",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "erHospital",
    popup: "erHospital",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "急診壅塞即時狀態（等待推床／滯留人數，座標 join 醫院 POI）",
    topics: ["醫療", "急診", "即時"],
  },

  medIsochrone: {
    key: "medIsochrone",
    country: "TW", section: { theme: "醫療 Medical", group: "分析" },
    ...layerName({ zh: "醫療等時圈", alt: "Isochrone" }),
    expandable: true,
    color: "#22c55e",
    icon: Clock,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromLayers: ["medHospital", "medClinic"],
      derivationType: "isochrone",
      processing: "OSRM 路網等時圈計算（駕車時間 5/10/15/30 分鐘）— 從醫療 POI 出發沿實際路網擴散",
      processingText: "從各醫療院所出發，沿實際道路網算出開車 5、10、15、30 分鐘內到得了的範圍。",
      note: "FIX: 派生分析：醫療 POI + 路網等時圈計算結果",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "PMTiles factory medicalIsochroneLayerFactory（./medical/medical_isochrone.pmtiles，source medical-isochrone / layer medical-isochrone-fill）—— medIsochrone 與 medDesert **共用同一個 fill layer**，差別只在 level filter；非 OVERLAY_REGISTRY",
      staticAssets: ["./medical/medical_isochrone.pmtiles"],
    },
    legend: "medIsochrone",
    popup: "medicalIsochrone",
    params: { count: 1, kinds: ["slider"] },
    description: "醫療設施 OSRM 路網等時圈（駕車 5/10/15/30 分鐘分級）",
    topics: ["醫療", "等時圈", "可達性"],
  },

  // ⚠️ 與 medIsochrone **共用同一個 fill layer**（不是兩層疊在一起）：medIsochrone ON
  //    顯示 4 個 level，medIsochrone OFF 而本層 ON 就把 filter 收成 over15。
  //    因此兩者的 source（custom，同一個 factory）與 popup（medicalIsochrone）必然相同 ——
  //    這是「兩個 toggle 一個 layer」，與批 2 運動場館「多 config 共用 sourceId」不同款。
  // 📌 記一筆現況出入（本次不動，搬移階段零失真）：upstream.processing 寫「> 30 分鐘」，
  //    但 factory 實際 filter 的 level 是 `over15`（> 15 分鐘）。description 記渲染實況。
  medDesert: {
    key: "medDesert",
    country: "TW", section: { theme: "醫療 Medical", group: "分析" },
    ...layerName({ zh: "醫療沙漠", alt: "Desert" }),
    expandable: true,
    color: "#ef4444",
    icon: AlertCircle,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromLayers: ["medIsochrone"],
      derivationType: "inverse",
      processing: "等時圈反演 — 距任一醫療設施駕車 > 30 分鐘的村里標為醫療沙漠",
      processingText: "由醫療院所的開車可達範圍反推，標出開車到任何醫療設施都超過 30 分鐘的村里。",
      note: "FIX: 派生分析：等時圈反演的醫療沙漠",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "PMTiles factory medicalIsochroneLayerFactory（./medical/medical_isochrone.pmtiles，source medical-isochrone / layer medical-isochrone-fill）—— medIsochrone 與 medDesert **共用同一個 fill layer**，差別只在 level filter；非 OVERLAY_REGISTRY",
      staticAssets: ["./medical/medical_isochrone.pmtiles"],
    },
    legend: "medIsochrone",
    popup: "medicalIsochrone",
    params: { count: 1, kinds: ["slider"] },
    description: "醫療沙漠：距任一醫療設施駕車 > 15 分鐘的網格（等時圈同層 filter 收窄）",
    topics: ["醫療", "服務缺口", "可達性"],
  },
  // ══════════════════════════════════════════════════════════════
  //  Phase 2 批 4 —— 執法治安 Law & Order 20 層
  //  批 1 立的「legend id 與自身 key 完全無關」規約在這裡是主場：本主題 17 層
  //  共用 `policeStation` 這個 id —— 該 LEGEND_REGISTRY entry 實際涵蓋 18 key
  //  （多出的 `civilDefenseShelter` 屬民防主題、批 1 已搬，它就是當初壓測這條規約的那層）。
  //  另外 3 層覆蓋分析共用 `policeIsoSubstation`。
  //  popup 100% 覆蓋且 **20/20 與 key 同名** —— 前三批沒出現過的整齊度。
  // ══════════════════════════════════════════════════════════════
  policeStation: {
    key: "policeStation",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "警政" },
    ...layerName({ zh: "警察機關", alt: "Police" }),
    expandable: true,
    color: "#1e40af", // 警察 — 深藍
    icon: ShieldAlert,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "police_stations", confidence: "MED" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "police-station", url: "./police_justice/police_stations/police_stations_20260626.geojson" },
    legend: "policeStation",
    popup: "policeStation",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "全台警察機關點位（警局／分局／派出所）",
    topics: ["治安", "警政", "POI"],
  },

  womenChildWarning: {
    key: "womenChildWarning",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "警政" },
    ...layerName({ zh: "婦幼警示點", alt: "Women/Child Warning" }),
    expandable: true,
    color: "#ec4899", // 婦幼 — 粉
    icon: AlertTriangle,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "women_child_warning", confidence: "MED" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "women-child-warning", url: "./police_justice/women_child_warning/women_child_warning_20260626.geojson" },
    legend: "policeStation",
    popup: "womenChildWarning",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "婦幼安全警示點位",
    topics: ["治安", "婦幼", "POI"],
  },

  speedCamera: {
    key: "speedCamera",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "警政" },
    ...layerName({ zh: "測速照相", alt: "Speed Camera" }),
    expandable: true,
    color: "#dc2626", // 測速 — 紅
    icon: Crosshair,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "speed_cameras", confidence: "MED" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "speed-camera", url: "./police_justice/speed_cameras/speed_cameras_20260824.geojson" },
    legend: "policeStation",
    popup: "speedCamera",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "固定式測速照相點位（2026-08-24 版 2,805 點，含國道、闖紅燈、平交道與 TGOS 補點）",
    topics: ["治安", "交通執法", "POI"],
  },

  speedZoneSegment: {
    key: "speedZoneSegment",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "警政" },
    ...layerName({ zh: "區間測速", alt: "Speed Zone" }),
    expandable: true,
    color: "#b91c1c", // 區間測速 — 深紅
    icon: Timer,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "speed_zone_segments", confidence: "MED" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "speed-zone-segment", url: "./police_justice/tw_section_speed_segments/tw_section_speed_segments_20261218.geojson" },
    legend: "policeStation",
    popup: "speedZoneSegment",
    params: { count: 3, kinds: ["slider", "slider", "slider"] },
    // 2026-12-19：由新北 25 條擴充為 15 縣市 95 筆（77 條推算線＋18 處設備位置點）；線是依里程牌或道路推算，不是官方線形。
    description: "區間測速：77 條推算路段（線）與 18 處來源只給位置的設備點；15 縣市，新北為重畫版",
    topics: ["治安", "交通執法", "POI"],
  },

  // 2026-12-19：各縣市警察局公布的科技執法設備清單（路口多功能、違停、不停讓行人、區間測速…）。「來源未載」不等於沒有執法；連江縣未涵蓋（不是 0）。
  techEnforcement: {
    key: "techEnforcement",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "警政" },
    ...layerName({ zh: "科技執法設備", alt: "Tech Enforcement", qualifier: "2026" }),
    expandable: true,
    color: TECH_ENFORCEMENT_EQUIP_OPTIONS[0].color,
    icon: Camera,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "tw_tech_enforcement", confidence: "MED" }],
      processing: "analytics tw_tech_enforcement（40 個 data.gov.tw 清單與縣市平台；座標以來源為主，缺座標者由路口名稱、里程牌離線定位）→ 同址去重 → GeoJSON",
      note: "來源未載取締項目者標「來源未載」，不代表沒有執法；連江縣未找到公開清單（未涵蓋）；另有 15 處無法取得座標未上圖；桃園區間測速為 2024 下半年清單，點為路段起點（里程牌內插）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "tech-enforcement", url: TECH_ENFORCEMENT_URL },
    legend: "techEnforcement",
    popup: "techEnforcement",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "各縣市警察局公布的科技執法設備清單（路口多功能、違規停車、不停讓行人、區間測速等），可依取締項目篩選；來源未載不代表沒有執法，連江縣未涵蓋",
    topics: ["治安", "交通執法", "POI"],
  },

  // 2026-12-19：桃園市民眾檢舉交通違規（250 m 格網）。反映「檢舉行為」，不是違規多寡；<5 件或地點過度集中的格子被遮蔽＝無資料，不是 0。
  twTaoyuanReportGrid: {
    key: "twTaoyuanReportGrid",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "警政" },
    ...layerName({ zh: "桃園民眾檢舉格網", alt: "Taoyuan Citizen Reports", qualifier: "250 m" }),
    expandable: true,
    color: TAOYUAN_REPORT_CLASSES[2].color,
    icon: Grid3x3,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "tw_taoyuan_citizen_report_grid", confidence: "MED" }],
      processing: "analytics tw_taoyuan_citizen_report_grid（桃園市警察局民眾檢舉違規資料，依地點落入 250 m 格；每格每年少於 5 件或地點過度集中者遮蔽）",
      note: "件數反映民眾檢舉行為與執法量，不是違規多寡；遮蔽格是無資料，不是 0",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "tw-taoyuan-report-grid", url: TAOYUAN_REPORT_URL },
    legend: "twTaoyuanReportGrid",
    popup: "twTaoyuanReportGrid",
    params: { count: 3, kinds: ["select", "select", "slider"] },
    description: "桃園市 250 m 格網的民眾檢舉交通違規件數，可選年度與類別（全部／停車）；件數反映檢舉行為，不是違規多寡，遮蔽格為無資料",
    topics: ["治安", "交通執法", "桃園"],
  },

  // 2026-12-19：A1＋A2 事故在 40 m 內群聚成的路口。只表示「事故件數多」，沒有車流量，不是風險排名。
  twAccidentHotspots: {
    key: "twAccidentHotspots",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "交通事故" },
    ...layerName({ zh: "事故路口群聚", alt: "Crash Hotspots", qualifier: "40 m" }),
    expandable: true,
    color: HOTSPOT_COLOR,
    icon: Siren,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "tw_accident_hotspots_2025", confidence: "MED" }, { datasetId: "tw_accident_hotspots_2026", confidence: "MED" }],
      processing: "analytics tw_accident_hotspots_2025／2026（npa_accident_incidents A1＋A2，剔除代用座標後以 40 m 半徑群聚；≥8 件的群）",
      note: "只表示事故件數多，沒有車流量，不是風險排名；2026 只到現有月份，不能與 2025 全年直接比；不適合跨縣市比較，新北與高雄可能被低估",
    },
    dataClass: "A",
    source: [
      { kind: "geojson", sourceId: "tw-accident-hotspots", url: HOTSPOT_URLS[2025] },
      { kind: "geojson", sourceId: "tw-accident-hotspots-2026", url: HOTSPOT_URLS[2026] },
    ],
    legend: "twAccidentHotspots",
    popup: "twAccidentHotspots",
    params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "A1＋A2 交通事故在 40 m 內群聚的路口，圓越大事故件數越多；2025 全年與 2026 到現有月份可切換，只表示事故件數多，不是風險排名",
    topics: ["治安", "交通事故", "道路安全"],
  },

  policeIsoSubstation: {
    key: "policeIsoSubstation",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "警察覆蓋分析" },
    ...layerName({ zh: "派出所", qualifier: "5/10 min" }),
    expandable: true,
    color: "#1e40af",
    icon: Hexagon,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "police_stations", confidence: "LOW" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "police-iso-substation",
      url: "./police_justice/isochrone/police_iso_substation_combined.pmtiles",
      sourceLayer: "police_iso_substation",
      minzoom: 4,
      maxzoom: 14,
    },
    legend: "policeIsoSubstation",
    popup: "policeIsoSubstation",
    params: { count: 3, kinds: ["select", "select", "slider"] },
    description: "派出所 5／10 分鐘路網等時圈",
    topics: ["治安", "等時圈", "可達性"],
  },

  policeIsoPrecinct: {
    key: "policeIsoPrecinct",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "警察覆蓋分析" },
    ...layerName({ zh: "分局", qualifier: "15/30 min" }),
    expandable: true,
    color: "#3b82f6",
    icon: Hexagon,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "police_stations", confidence: "LOW" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "police-iso-precinct",
      url: "./police_justice/isochrone/police_iso_precinct_combined.pmtiles",
      sourceLayer: "police_iso_precinct",
      minzoom: 4,
      maxzoom: 14,
    },
    legend: "policeIsoSubstation",
    popup: "policeIsoPrecinct",
    params: { count: 3, kinds: ["select", "select", "slider"] },
    description: "分局 15／30 分鐘路網等時圈",
    topics: ["治安", "等時圈", "可達性"],
  },

  policeIsoCityDept: {
    key: "policeIsoCityDept",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "警察覆蓋分析" },
    ...layerName({ zh: "縣市警局", qualifier: "30/60 min" }),
    expandable: true,
    color: "#60a5fa",
    icon: Hexagon,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "police_stations", confidence: "LOW" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "police-iso-city-dept",
      url: "./police_justice/isochrone/police_iso_police_dept_combined.pmtiles",
      sourceLayer: "police_iso_police_dept",
      minzoom: 4,
      maxzoom: 14,
    },
    legend: "policeIsoSubstation",
    popup: "policeIsoCityDept",
    params: { count: 3, kinds: ["select", "select", "slider"] },
    description: "縣市警察局 30／60 分鐘路網等時圈",
    topics: ["治安", "等時圈", "可達性"],
  },

  court: {
    key: "court",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "司法矯正" },
    ...layerName({ zh: "法院", alt: "Courts" }),
    expandable: true,
    color: "#7c3aed", // 法院 — 紫
    icon: Gavel,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "courts", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "court", url: "./police_justice/courts/courts_20260626.geojson" },
    legend: "policeStation",
    popup: "court",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "各級法院點位",
    topics: ["治安", "司法", "POI"],
  },

  prosecutorsOffice: {
    key: "prosecutorsOffice",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "司法矯正" },
    ...layerName({ zh: "檢察署", alt: "Prosecutors" }),
    expandable: true,
    color: "#a855f7", // 檢察署 — 淺紫
    icon: Scale,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "prosecutors_offices", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "prosecutors-office", url: "./police_justice/prosecutors_offices/prosecutors_offices_20260626.geojson" },
    legend: "policeStation",
    popup: "prosecutorsOffice",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "各級檢察署點位",
    topics: ["治安", "司法", "POI"],
  },

  correctionalFacility: {
    key: "correctionalFacility",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "司法矯正" },
    ...layerName({ zh: "矯正機關", alt: "Correctional" }),
    expandable: true,
    color: "#374151", // 矯正 — 鐵灰
    icon: Lock,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "correctional_facilities", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "correctional-facility", url: "./police_justice/correctional_facilities/correctional_facilities_20260626.geojson" },
    legend: "policeStation",
    popup: "correctionalFacility",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "矯正機關點位（監獄／看守所／技訓所）",
    topics: ["治安", "矯正", "POI"],
  },

  courtJurisdiction: {
    key: "courtJurisdiction",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "司法矯正" },
    ...layerName({ zh: "法院管轄區", alt: "Jurisdiction" }),
    expandable: true,
    color: "#c4b5fd", // 法院管轄區 — 紫白（polygon fill）
    icon: MapPinned,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "court_jurisdictions", confidence: "MED" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "court-jurisdiction",
      url: "./police_justice/court_jurisdictions/court_jurisdictions.pmtiles",
      sourceLayer: "court_jurisdictions",
      minzoom: 6,
      maxzoom: 10,
    },
    legend: "policeStation",
    popup: "courtJurisdiction",
    params: { count: 1, kinds: ["slider"] },
    description: "地方法院管轄區範圍面",
    topics: ["治安", "司法", "行政區"],
  },

  theftTaoyuan: {
    key: "theftTaoyuan",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "治安態勢" },
    ...layerName({ zh: "桃園竊盜", alt: "Theft Taoyuan" }),
    expandable: true,
    color: "#f59e0b", // 竊盜 — 橙
    icon: Search,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "theft_points_taoyuan", confidence: "MED" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "theft-taoyuan", url: "./police_justice/theft_points_taoyuan/theft_points_taoyuan_20260626.geojson" },
    legend: "policeStation",
    popup: "theftTaoyuan",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "桃園市竊盜案件發生點位",
    topics: ["治安", "竊盜", "桃園"],
  },

  trafficAccidentYearly: {
    key: "trafficAccidentYearly",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "交通事故" },
    ...layerName({ zh: "A1 死亡事故", alt: "Fatal Accident" }),
    expandable: true,
    color: "#fb7185", // A1 死亡 — 玫紅
    icon: AlertTriangle,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "traffic_accident_yearly", confidence: "MED" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "traffic-accident-yearly", url: "./police_justice/traffic_accident_yearly/traffic_accident_yearly_20260626.geojson" },
    legend: "policeStation",
    popup: "trafficAccidentYearly",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "A1 類（24 小時內死亡）交通事故年度點位",
    topics: ["治安", "交通事故", "傷亡"],
  },

  accidentTaipei: {
    key: "accidentTaipei",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "交通事故" },
    ...layerName({ zh: "北市事故點", alt: "Taipei Dots" }),
    expandable: true,
    color: "#fda4af", // 北市事故 — 淡玫
    icon: AlertCircle,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "accident_taipei_dots", confidence: "MED" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "accident-taipei", url: "./police_justice/accident_taipei_dots/accident_taipei_dots_20260626.geojson" },
    legend: "policeStation",
    popup: "accidentTaipei",
    params: { count: 3, kinds: ["slider", "palette", "slider"] },
    description: "臺北市交通事故點位",
    topics: ["治安", "交通事故", "臺北"],
  },

  a1AccidentRealtime: {
    key: "a1AccidentRealtime",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "交通事故" },
    ...layerName({ zh: "A1 即時事故", alt: "A1 Realtime" }),
    expandable: true,
    color: "#ef4444", // A1 realtime — 鮮紅
    icon: AlertTriangle,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "traffic_accident", confidence: "HIGH" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "a1-accident-realtime",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "policeStation",
    popup: "a1AccidentRealtime",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "A1 死亡交通事故即時通報",
    topics: ["治安", "交通事故", "即時"],
  },

  // G36（2026-10-31）：警政署 A1／A2 逐案清冊彙整的全國事故點位；2026-12-01 改用 177136 全年檔重做（補齊 10 月缺口與 11-18 後），見 docs/features/tw-accidents-2026/README.md
  trafficAccidents2025: {
    key: "trafficAccidents2025",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "交通事故" },
    ...layerName({ zh: "A1／A2 交通事故", alt: "A1/A2 Crashes", qualifier: "2025" }),
    expandable: true,
    color: TRAFFIC_ACCIDENT_CLASS_OPTIONS[1].color,
    icon: CarFront,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "npa_accident_incidents_2025", confidence: "HIGH" }],
      processing: "analytics npa_accident_incidents_2025（警政署 177136「114 年傷亡道路交通事故資料」A1＋A2 十二個月，以事故去重）403,050 點，剔除 4 點座標在台灣外 → 403,046；mini scripts/preprocess/build-g36-safety-public.py accidents2025 瘦身切 PMTiles（z12 起全點，以下抽稀只供熱區）",
      note: "資料期間 2025-01-01～2025-12-31（12 個月完整）；A3（僅財損）無座標未納入。2026-12-01 前的舊版（12197 月檔，只到 11-17）已被取代",
    },
    dataClass: "B",
    source: { kind: "pmtiles", sourceId: "traffic-accidents-2025", url: "./geo/traffic_accidents_2025_v2.pmtiles", sourceLayer: "traffic_accidents_2025", minzoom: 5, maxzoom: 12 },
    legend: "trafficAccidents2025",
    popup: "trafficAccidents2025",
    params: { count: 5, kinds: ["toggle", "multiSelect", "multiSelect", "slider", "slider"] },
    description: "2025 年全年（1 月 1 日～12 月 31 日）全國 A1（24 小時內死亡）與 A2（受傷）交通事故 40 萬件，可依嚴重度與主要肇因篩選；A3 僅財損未納入",
    topics: ["治安", "交通事故", "傷亡", "道路安全"],
  },

  // 2026-12-01：115 年（2026）A1／A2；警政署 57023＋57024 滾動檔，資料期間照實標，見 docs/features/tw-accidents-2026/README.md
  trafficAccidents2026: {
    key: "trafficAccidents2026",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "交通事故" },
    ...layerName({ zh: "A1／A2 交通事故", alt: "A1/A2 Crashes", qualifier: "2026" }),
    expandable: true,
    color: TRAFFIC_ACCIDENT_CLASS_OPTIONS[1].color,
    icon: CarFront,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "npa_accident_incidents_2026", confidence: "HIGH" }],
      processing: "analytics npa_accident_incidents_2026（警政署 57023 A1 JSON＋57024 A2 月檔 ZIP，以事故去重）320,103 點，剔除 12 點座標在台灣外 → 320,091（A1 1,293、A2 318,798）；mini scripts/preprocess/build-g36-safety-public.py accidents2026 瘦身切 PMTiles（z12 起全點，以下抽稀只供熱區）",
      note: "資料期間：A1 2026-01-01～11-23、A2 2026-01-01～11-02（來源月檔 11 月只有前兩天；10 月 A2 只有 26 個警察機關、件數偏少約 2 成）；不補不截。A3（僅財損）無座標未納入。來源是滾動檔，2027 年會被覆蓋成 116 年，原始檔已另存",
    },
    dataClass: "B",
    source: { kind: "pmtiles", sourceId: "traffic-accidents-2026", url: "./geo/traffic_accidents_2026_v1.pmtiles", sourceLayer: "traffic_accidents_2026", minzoom: 5, maxzoom: 12 },
    legend: "trafficAccidents2026",
    popup: "trafficAccidents2026",
    params: { count: 5, kinds: ["toggle", "multiSelect", "multiSelect", "slider", "slider"] },
    description: "2026 年（115 年）全國 A1（24 小時內死亡）與 A2（受傷）交通事故 32 萬件：A1 到 11 月 23 日、A2 到 11 月 2 日，10 月件數偏少約 2 成；可依嚴重度與主要肇因篩選；A3 僅財損未納入",
    topics: ["治安", "交通事故", "傷亡", "道路安全"],
  },

  // 2026-12-02：臺中市警察局 115 年 1–9 月 A3（僅財損）事故；全國 A1／A2 檔沒有 A3，全國 A3 只有地址，所以這是唯一有座標的來源且只有臺中市。見 docs/features/tw-accidents-taichung-a3/README.md
  trafficAccidentsTaichungA3: {
    key: "trafficAccidentsTaichungA3",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "交通事故" },
    ...layerName({ zh: "臺中 A3 財損事故", alt: "Taichung A3 Crashes", qualifier: "2026" }),
    expandable: true,
    color: TAICHUNG_A3_VEHICLE_OPTIONS[0].color,
    icon: CarFront,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "taichung_a3_accident_2026", confidence: "HIGH" }],
      processing: "analytics taichung_a3_accident_2026（臺中市警察局 115 年 1–9 月月檔，事故類別代碼 3＝A3；代碼依官方代碼表轉寫）52,082 列，剔除 3 點座標在臺中外 → 52,079；mini scripts/preprocess/build-g36-safety-public.py taichunga3 切 PMTiles（z12 起全點，以下抽稀只供熱區）",
      note: "僅臺中市、2026-01～09（10 月檔尚未發布）；事故類別代碼 4 每月約 300 筆，官方代碼表未定義，未納入；A3 多數欄位沒填（道路類別約 11%、事故類型約 73% 有值），空白不補；不含機關電話與個人屬性欄",
    },
    dataClass: "B",
    source: { kind: "pmtiles", sourceId: "traffic-accidents-taichung-a3", url: "./geo/taichung_a3_accidents_2026_v1.pmtiles", sourceLayer: "taichung_a3_accidents", minzoom: 5, maxzoom: 12 },
    legend: "trafficAccidentsTaichungA3",
    popup: "trafficAccidentsTaichungA3",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "臺中市 2026 年 1～9 月 A3（僅財損）交通事故 5.2 萬件，可依當事者車種篩選。僅臺中市，其他縣市沒有座標資料；事故類別代碼 4（每月約 300 筆）官方代碼表未定義，未納入",
    topics: ["治安", "交通事故", "財損", "臺中"],
  },

  investigationBureau: {
    key: "investigationBureau",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "廉政移民海巡" },
    ...layerName({ zh: "調查局", alt: "MJIB" }),
    expandable: true,
    color: "#0f766e", // 調查局 — 墨綠
    icon: Search,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "investigation_bureau", confidence: "MED" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "investigation-bureau", url: "./police_justice/investigation_bureau/investigation_bureau_20260626.geojson" },
    legend: "policeStation",
    popup: "investigationBureau",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "法務部調查局各級機關點位",
    topics: ["治安", "廉政", "POI"],
  },

  antiCorruptionOffice: {
    key: "antiCorruptionOffice",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "廉政移民海巡" },
    ...layerName({ zh: "廉政署", alt: "AAC" }),
    expandable: true,
    color: "#14b8a6", // 廉政 — 青
    icon: Sparkles,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "anti_corruption_offices", confidence: "MED" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "anti-corruption-office", url: "./police_justice/anti_corruption_offices/anti_corruption_offices_20260626.geojson" },
    legend: "policeStation",
    popup: "antiCorruptionOffice",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "法務部廉政署與各機關政風單位點位",
    topics: ["治安", "廉政", "POI"],
  },

  immigrationOffice: {
    key: "immigrationOffice",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "廉政移民海巡" },
    ...layerName({ zh: "移民署", alt: "Immigration" }),
    expandable: true,
    color: "#0ea5e9", // 移民 — 天藍
    icon: PlaneTakeoff,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "immigration_offices", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "immigration-office", url: "./police_justice/immigration_offices/immigration_offices_20260626.geojson" },
    legend: "policeStation",
    popup: "immigrationOffice",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "內政部移民署各服務站點位",
    topics: ["治安", "移民", "POI"],
  },

  coastGuardStation: {
    key: "coastGuardStation",
    country: "TW", section: { theme: "執法治安 Law & Order", group: "廉政移民海巡" },
    ...layerName({ zh: "海巡", alt: "Coast Guard" }),
    expandable: true,
    color: "#0284c7", // 海巡 — 海藍
    icon: Anchor,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "coast_guard_stations", confidence: "MED" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "coast-guard-station", url: "./police_justice/coast_guard_stations/coast_guard_stations_20260626_v2.geojson" },
    legend: "policeStation",
    popup: "coastGuardStation",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "海洋委員會海巡署各級單位點位",
    topics: ["治安", "海巡", "POI"],
  },
  majorOccupationalAccidents: {
    key: "majorOccupationalAccidents", country: "TW", section: { theme: "執法治安 Law & Order", group: "勞動檢查 Labor Inspection" }, ...layerName({ zh: "重大職業災害", alt: "Major Occupational Accidents" }), expandable: true,
    color: ATLAS_LAYER_COLORS.majorOccupationalAccidents, icon: Construction,
    upstream: { status: "verified", datasets: [{ datasetId: "major_occupational_accidents", confidence: "HIGH" }], processing: "analytics hazards/major_occupational_accidents_20260712（不用 20260710 北市舊版）：事件 2,480 起，1,238 起地址定位（49.9%）", note: "定位率約一半，點數不可當事件總數；上游 severity 為粗推估不採用；自然人雇主姓名與地址不輸出。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "major-occupational-accidents", url: "./hazards/major_occupational_accidents.geojson" },
    legend: "majorOccupationalAccidents", popup: "majorOccupationalAccidents", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "勞動部職安署公開的重大職業災害 2018–2026：2,480 起中 1,238 起（49.9%）能定位上圖，依災害類型分色。",
    topics: ["勞動", "職災", "職業安全", "勞動檢查"],
  },
  // ══════════════════════════════════════════════════════════════
  //  Phase 2 批 4 —— 人口社經 People 6 層（**全部 dataClass D**）
  //  六層都走 H3 factory（demographicsLayerFactory / h3LayerFactory /
  //  youbikeLayerFactory）：h3-js 把 H3 cell 現算成多邊形後手動
  //  addSource/addLayer —— 沒有 OVERLAY_REGISTRY entry，所以 source 一律
  //  `kind: "custom"`，真實來源記在 note（同批 1 已澄清的 D 定義）。
  //  ⚠️ 不要因為「它們看起來像 polygon 圖層」就硬套 geojson/pmtiles 形狀。
  //  全部無 popup（H3 格子沒有點擊接線），legend 2 層合法為 null。
  // ══════════════════════════════════════════════════════════════
  popCount: {
    key: "popCount",
    country: "TW", section: { theme: "人口社經 People", group: "人口分布" },
    ...layerName({ zh: "人口數", alt: "Population" }),
    expandable: true,
    color: "#f9bd31",
    icon: Users,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "population", confidence: "MED" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "demographicsLayerFactory 以 h3-js cellToBoundary 把 H3 cell 轉成多邊形後手動 addSource/addLayer（h3-pop-count-src / -fill / -ext）；資料走 h3Loader 的 Supabase RPC ＋本地 JSON fallback —— 非 OVERLAY_REGISTRY",
    },
    legend: "popCount",
    // W2：properties 只有 { color, value, height }，`value` = 當前選定指標的原始值。
    // panel 於點擊當下讀 layerParamsStore 取指標名（凍結，不反應式訂閱），
    // 六層共用 h3MetricPanels 的 body、分開 layerType 只為 header 標得出是哪一層。
    popup: "popCount",
    params: { count: 4, kinds: ["slider", "slider", "toggle", "slider"] },
    description: "H3 網格人口數（日間／夜間，可依年份回放）",
    topics: ["人口", "H3", "統計"],
    longTerm: {
      kind: "periodSnapshot",
      // 涵蓋：get_h3_demographics_years 快照＝104–113 年 res7 全有、res8 只到 108 年（h3Loader.pickDemographicsYearlyResolution）
      coverage: { start: "2015-01-01", end: "2024-12-31" },
      granularity: "year",
      data: {
        form: "periodFiles",
        files: ["/static-rpc/get_h3_demographics_yearly_<rocYear>_r7.json"],
        note: "每年每解析度一檔（get_h3_demographics_yearly 原樣、全量）",
      },
      summable: true,
      breaks: [],
      detailTiers: [
        { from: "2015-01-01", to: "2018-12-31", level: "full", note: "104–107 年有 res8 細網格（約 5.6 萬格）", files: ["/static-rpc/get_h3_demographics_yearly_<rocYear>_r8.json"] },
        { from: "2019-01-01", to: "2019-12-31", level: "reduced", note: "108 年 res8 只有 2,636 格，不完整", files: ["/static-rpc/get_h3_demographics_yearly_<rocYear>_r8.json"] },
        { from: "2020-01-01", to: "2024-12-31", level: "reduced", note: "109 年起沒有 res8，只有 res7" },
      ],
    },
  },

  // 台灣圖層延伸 B5 N11（2026-11-21）：縣市間遷徙流向，底色＝統計 statsCountyOdNetMigration（同一份 OD 加總）
  twCountyMigrationFlows: {
    key: "twCountyMigrationFlows",
    country: "TW", section: { theme: "人口社經 People", group: "遷徙流向" },
    ...layerName({ zh: "縣市間遷徙流向", alt: "Inter-county Migration Flows" }),
    expandable: true,
    color: "#22d3ee",
    icon: ArrowLeftRight,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "county_migration_od", confidence: "HIGH" }],
      processing: "taipei-gis-analytics pipelines/demographics/county_migration_od（#420）：內政部 各直轄市、縣（市）間遷徙人口數按性別分（data.gov.tw 168209，村里×遷入縣市月檔）加總成縣市 22×22 年度 OD（2024、2025 各 462 組）；scripts/preprocess/build-county-migration-od.py 轉成 src/data/countyMigrationOd.json",
      note: "戶籍登記的跨縣市遷徙，不含國外遷入遷出、初設戶籍、縣市內跨鄉鎮；與「人口遷徙（縣市）」統計口徑不同。2026 年未滿 12 個月不出。端點為縣市政府所在地（約略座標，只作示意）",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useCountyMigrationFlowsLayer：OD 檔 src/data/countyMigrationOd.json（約 27 KB，lazy import 隨 dist 出貨，不進 public）；自建 geojson source tw-county-migration-flows（弧線）／tw-county-migration-seats（端點），styledata 時把弧線移到統計底色之上；年份與 statsCountyOd* 底色期別雙向連動",
    },
    legend: "twCountyMigrationFlows",
    popup: "twCountyMigrationFlows",
    params: { count: 2, kinds: ["select", "slider"] },
    description: "縣市之間一年有多少人把戶籍遷過去（內政部，2024、2025 年）。弧線由遷出縣市彎向遷入縣市，越粗人越多；預設畫全國前 30 條，加上每個縣市最大的一條遷出。點縣市（底色面或端點）只看該縣市遷入前 5（青）與遷出前 5（黃），再點一次或按 Esc 取消；未滿 100 人不畫。只算跨縣市的戶籍遷徙，不含國外與初設戶籍，和「人口遷徙（縣市）」統計口徑不同；戶籍登記不等於實際搬家。底色可開「縣市間淨遷入人數」，年份會跟著連動。來源：內政部戶政司（data.gov.tw 168209），政府資料開放授權條款第 1 版。",
    topics: ["人口", "遷徙", "人口移動", "戶籍", "流向", "OD"],
  },

  h3Population: {
    key: "h3Population",
    country: "TW", section: { theme: "人口社經 People", group: "人口分布" },
    ...layerName({ zh: "人流模擬", alt: "Pop. Flow" }),
    expandable: true,
    color: "#ff6b6b",
    icon: Activity,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "population", confidence: "MED" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "h3LayerFactory 手動 addSource/addLayer（h3-population-fill / -ext），同樣是 H3 cell → polygon 現算 —— 非 OVERLAY_REGISTRY",
    },
    legend: null,
    // W2：properties 只有 { color, value, height }，`value` = 當前選定指標的原始值。
    // panel 於點擊當下讀 layerParamsStore 取指標名（凍結，不反應式訂閱），
    // 六層共用 h3MetricPanels 的 body、分開 layerType 只為 header 標得出是哪一層。
    popup: "h3Population",
    params: { count: 5, kinds: ["slider", "slider", "toggle", "slider", "select"] },
    description: "H3 人流模擬（日夜人口差推估的移動量）",
    topics: ["人口", "H3", "人流"],
  },

  indicators: {
    key: "indicators",
    country: "TW", section: { theme: "人口社經 People", group: "人口分布" },
    ...layerName({ zh: "人口指標", alt: "Indicators" }),
    expandable: true,
    color: "#e25822",
    icon: BarChart3,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "county_indicators_yearly", confidence: "MED" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "demographicsLayerFactory（h3-indicators-src / -fill / -ext）—— 非 OVERLAY_REGISTRY",
    },
    legend: "indicators",
    // W2：properties 只有 { color, value, height }，`value` = 當前選定指標的原始值。
    // panel 於點擊當下讀 layerParamsStore 取指標名（凍結，不反應式訂閱），
    // 六層共用 h3MetricPanels 的 body、分開 layerType 只為 header 標得出是哪一層。
    popup: "indicators",
    params: { count: 6, kinds: ["select", "select", "slider", "slider", "toggle", "slider"] },
    description: "縣市年度人口指標（出生／死亡／遷徙等，多指標下拉切換）",
    topics: ["人口", "H3", "指標"],
    longTerm: {
      kind: "periodSnapshot",
      // 涵蓋：get_h3_demographics_years 快照＝104–113 年 res7 全有、res8 只到 108 年（h3Loader.pickDemographicsYearlyResolution）
      coverage: { start: "2015-01-01", end: "2024-12-31" },
      granularity: "year",
      data: {
        form: "periodFiles",
        files: ["/static-rpc/get_h3_demographics_yearly_<rocYear>_r7.json"],
        note: "每年每解析度一檔（get_h3_demographics_yearly 原樣、全量）",
      },
      summable: false, // 多指標混合（含率與平均），保守視為不可加總
      breaks: [],
      detailTiers: [
        { from: "2015-01-01", to: "2018-12-31", level: "full", note: "104–107 年有 res8 細網格（約 5.6 萬格）", files: ["/static-rpc/get_h3_demographics_yearly_<rocYear>_r8.json"] },
        { from: "2019-01-01", to: "2019-12-31", level: "reduced", note: "108 年 res8 只有 2,636 格，不完整", files: ["/static-rpc/get_h3_demographics_yearly_<rocYear>_r8.json"] },
        { from: "2020-01-01", to: "2024-12-31", level: "reduced", note: "109 年起沒有 res8，只有 res7" },
      ],
    },
  },

  socioeconomic: {
    key: "socioeconomic",
    country: "TW", section: { theme: "人口社經 People", group: "社經" },
    ...layerName({ zh: "社經面貌", alt: "Socio-Econ" }),
    expandable: true,
    color: "#7c4dff",
    icon: BarChart3,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "village_comprehensive_extended", confidence: "LOW" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "demographicsLayerFactory（h3-socio-src / -fill / -ext）—— 非 OVERLAY_REGISTRY",
    },
    legend: "socioeconomic",
    // W2：properties 只有 { color, value, height }，`value` = 當前選定指標的原始值。
    // panel 於點擊當下讀 layerParamsStore 取指標名（凍結，不反應式訂閱），
    // 六層共用 h3MetricPanels 的 body、分開 layerType 只為 header 標得出是哪一層。
    popup: "socioeconomic",
    params: { count: 6, kinds: ["select", "select", "slider", "slider", "toggle", "slider"] },
    description: "村里社經面貌綜合指標（所得／教育／年齡結構）",
    topics: ["社經", "H3", "村里"],
  },

  spatialEconomy: {
    key: "spatialEconomy",
    country: "TW", section: { theme: "人口社經 People", group: "社經" },
    ...layerName({ zh: "空間經濟", alt: "Spatial-Econ" }),
    expandable: true,
    color: "#ff6e40",
    icon: Store,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "village_comprehensive_extended", confidence: "LOW" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "demographicsLayerFactory（h3-spatial-src / -fill / -ext）—— 非 OVERLAY_REGISTRY",
    },
    legend: "spatialEconomy",
    // W2：properties 只有 { color, value, height }，`value` = 當前選定指標的原始值。
    // panel 於點擊當下讀 layerParamsStore 取指標名（凍結，不反應式訂閱），
    // 六層共用 h3MetricPanels 的 body、分開 layerType 只為 header 標得出是哪一層。
    popup: "spatialEconomy",
    params: { count: 6, kinds: ["select", "select", "slider", "slider", "toggle", "slider"] },
    description: "村里空間經濟指標（產業家數／營業額分布）",
    topics: ["社經", "H3", "產業"],
  },

  youbikeFullness: {
    key: "youbikeFullness",
    country: "TW", section: { theme: "交通 Move", group: "共享運具" },
    ...layerName({ zh: "YouBike 有車率", alt: "Fullness" }),
    expandable: true,
    color: "#f57c00",
    icon: Bike,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "youbike_baselines", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "youbikeLayerFactory 手動 addSource/addLayer（h3-youbike-fill / -ext）—— 非 OVERLAY_REGISTRY",
    },
    legend: null,
    // W2：本層無 metric 參數，`value` 恆為 cell.fr 有車率、另帶 capacity（cell.sc
    // 平均車柱數）—— 本群唯一多一欄者，panel 不走 GLOSS 直接寫死兩列。
    popup: "youbikeFullness",
    params: { count: 6, kinds: ["select", "select", "slider", "slider", "toggle", "slider"] },
    description: "YouBike 站點有車率的 H3 聚合（共享運具供給熱區）",
    topics: ["共享運具", "H3", "即時"],
  },

  companyPoints: {
    key: "companyPoints",
    country: "TW", section: { theme: "工商登記 Business Registry", group: "整體公司" },
    ...layerName({ zh: "公司登記分布", alt: "Company Registry" }),
    expandable: true,
    color: "#2563eb",
    icon: Building2,
    upstream: { status: "verified", datasets: [{ datasetId: "company_points", confidence: "HIGH" }] },
    dataClass: "B",
    source: [
      {
        kind: "pmtiles", sourceId: COMPANY_GRID_SCALES[2].sourceId,
        url: COMPANY_GRID_SCALES[2].sourceUrl,
        sourceLayer: COMPANY_GRID_SCALES[2].sourceLayer, minzoom: COMPANY_GRID_SCALES[2].minzoom, maxzoom: COMPANY_GRID_SCALES[2].maxzoom,
      },
      {
        kind: "pmtiles", sourceId: COMPANY_GRID_SCALES[1].sourceId,
        url: COMPANY_GRID_SCALES[1].sourceUrl,
        sourceLayer: COMPANY_GRID_SCALES[1].sourceLayer, minzoom: COMPANY_GRID_SCALES[1].minzoom, maxzoom: COMPANY_GRID_SCALES[1].maxzoom,
      },
      {
        kind: "pmtiles", sourceId: "business-registry-company-points",
        url: "./business_registry/company_points_202608_r2.pmtiles",
        sourceLayer: "company_points", minzoom: 8, maxzoom: 14,
        companionAssets: ["./business_registry/company_filters_202608_r2.json"],
      },
    ],
    legend: "companyPoints",
    popup: "companyPoints",
    params: { count: 12, kinds: ["palette", "slider", "slider", "select", "select", "select", "slider", "slider", "select", "select", "select", "select"] },
    description: "2026 年 8 月公司登記快照；拉遠時顯示每 1.5 公里或 450 公尺方格的公司密度（家／平方公里）概覽，放大到街區才可點選個別公司。設定篩選條件時概覽隱藏，請放大到街區。",
    topics: ["工商登記", "公司", "資本額", "行業"],
  },

  companyCapitalGrid: {
    key: "companyCapitalGrid",
    country: "TW", section: { theme: "工商登記 Business Registry", group: "整體公司" },
    ...layerName({ zh: "公司資本額網格", alt: "Company Capital Grid" }),
    expandable: true,
    color: "#7c3aed",
    icon: Building2,
    upstream: { status: "verified", datasets: [{ datasetId: "company_capital_grid", confidence: "HIGH" }] },
    dataClass: "B",
    source: COMPANY_GRID_SCALES.map((scale) => ({
      kind: "pmtiles" as const,
      sourceId: scale.sourceId,
      url: scale.sourceUrl,
      sourceLayer: scale.sourceLayer,
      minzoom: scale.minzoom,
      maxzoom: scale.maxzoom,
    })),
    legend: "companyCapitalGrid",
    popup: "companyCapitalGrid",
    params: { count: 4, kinds: ["select", "select", "palette", "slider"] },
    description: "150m / 450m / 1.5km 三尺度非空網格，可切換資本額總和、公司數與資本額中位數",
    topics: ["工商登記", "公司", "網格", "資本額"],
  },

  companyIndustryDistribution: {
    key: "companyIndustryDistribution",
    country: "TW", section: { theme: "工商登記 Business Registry", group: "整體公司" },
    ...layerName({ zh: "登記產業分布", alt: "Company Industry" }),
    expandable: true, color: "#318ac2", icon: Building2,
    upstream: { status: "verified", datasets: [{ datasetId: "company_demographics_grid", confidence: "HIGH" }], processing: "202608 公司登記快照；第一順位行業中類聚合，不代表實際主營產業。" },
    dataClass: "B",
    source: COMPANY_DEMOGRAPHICS_SCALES.slice().reverse().map((scale) => ({ kind: "pmtiles" as const, sourceId: scale.sourceId, url: scale.sourceUrl, sourceLayer: scale.sourceLayer, minzoom: scale.minzoom, maxzoom: scale.maxzoom })),
    legend: "companyIndustryDistribution", popup: "companyIndustryDistribution",
    params: { count: 4, kinds: ["select", "multiSelect", "select", "slider"] },
    description: "202608 公司登記第一順位行業中類；拉遠為 1.5km、放大後為 450m 網格，預設依所選群組中家數最多者分色，可切換每 km² 合計密度。缺失欄位不視為 0。",
    topics: ["工商登記", "公司", "行業", "網格"],
  },

  companyAgeStructure: {
    key: "companyAgeStructure",
    country: "TW", section: { theme: "工商登記 Business Registry", group: "整體公司" },
    ...layerName({ zh: "公司年齡結構", alt: "Company Age" }),
    expandable: true, color: "#f97316", icon: Building2,
    upstream: { status: "verified", datasets: [{ datasetId: "company_demographics_grid", confidence: "HIGH" }], processing: "202608 snapshot；設立年缺失、無效值和已知值分開保留。" },
    dataClass: "B",
    source: COMPANY_DEMOGRAPHICS_SCALES.slice().reverse().map((scale) => ({ kind: "pmtiles" as const, sourceId: scale.sourceId, url: scale.sourceUrl, sourceLayer: scale.sourceLayer, minzoom: scale.minzoom, maxzoom: scale.maxzoom })),
    legend: "companyAgeStructure", popup: "companyAgeStructure",
    params: { count: 3, kinds: ["select", "palette", "slider"] },
    description: "202608 公司設立年齡網格；預設為近 5 年（2022–2026）已知設立年占比，可改看年齡中位數。",
    topics: ["工商登記", "公司", "設立年", "網格"],
  },

  manufacturingCompanyPoints: {
    key: "manufacturingCompanyPoints",
    country: "TW", section: { theme: "工商登記 Business Registry", group: "製造業" },
    ...layerName({ zh: "製造業公司登記點位", alt: "Manufacturing Registry" }),
    expandable: true,
    color: "#f97316",
    icon: Building2,
    upstream: { status: "verified", datasets: [{ datasetId: "manufacturing_company_points", confidence: "HIGH" }] },
    dataClass: "B",
    source: { kind: "pmtiles", sourceId: "business-registry-manufacturing-company-points", url: "./business_registry/manufacturing_company_points_202608_allzoom_b8.pmtiles", sourceLayer: "manufacturing_company_points", minzoom: 0, maxzoom: 14 },
    legend: "manufacturingCompanyPoints",
    popup: "manufacturingCompanyPoints",
    params: { count: 3, kinds: ["palette", "slider", "slider"] },
    description: "202608 製造業公司登記；全台尺度即顯示全部可定位登記點，不抽稀、不聚合；不是工廠位置",
    topics: ["工商登記", "製造業", "公司"],
  },

  factoryLocations: {
    key: "factoryLocations",
    country: "TW", section: { theme: "工商登記 Business Registry", group: "製造業" },
    ...layerName({ zh: "生產中工廠登記", alt: "Factory Locations" }),
    expandable: true,
    color: FACTORY_LOCATION_COLOR,
    icon: Factory,
    upstream: { status: "verified", datasets: [{ datasetId: "factory_locations", confidence: "HIGH" }] },
    dataClass: "B",
    source: { kind: "pmtiles", sourceId: "business-registry-factory-locations", url: "./business_registry/factory_locations_202606_allzoom_b8.pmtiles", sourceLayer: "factory_locations", minzoom: 0, maxzoom: 14 },
    legend: "factoryLocations",
    popup: "factoryLocations",
    params: { count: 3, kinds: ["palette", "slider", "slider"] },
    description: "202606 生產中工廠登記；全台尺度即顯示全部可定位工廠，不抽稀、不聚合；座標 coverage 90.09%",
    topics: ["工商登記", "製造業", "工廠", "工廠地址"],
  },

  regulatedFacilities: {
    key: "regulatedFacilities",
    country: "TW", section: { theme: "工商登記 Business Registry", group: "製造業" },
    ...layerName({ zh: "列管設施", alt: "Regulated Facilities" }),
    expandable: true,
    color: REGULATED_FACILITY_COLOR,
    icon: Factory,
    upstream: { status: "verified", datasets: [{ datasetId: "regulated_facilities", confidence: "HIGH" }] },
    dataClass: "B",
    source: { kind: "pmtiles", sourceId: "business-registry-regulated-facilities", url: "./business_registry/regulated_facilities_20260818_allzoom_b8.pmtiles", sourceLayer: "regulated_facilities", minzoom: 0, maxzoom: 14 },
    legend: "regulatedFacilities",
    popup: "regulatedFacilities",
    params: { count: 3, kinds: ["palette", "slider", "slider"] },
    description: "環境部 20260818 active 列管設施；列管身分不代表排放、裁罰或風險等級，全台尺度即顯示全部可定位點，不抽稀、不聚合",
    topics: ["工商登記", "列管設施", "環境部"],
  },

  factoryDensityGrid: {
    key: "factoryDensityGrid", country: "TW", section: { theme: "工商登記 Business Registry", group: "製造業" },
    ...layerName({ zh: "生產中工廠密度", alt: "Factory Density" }), expandable: true, color: "#21a685", icon: Factory,
    upstream: { status: "verified", datasets: [{ datasetId: "factory_locations", confidence: "HIGH" }], processing: "202606 生產中工廠登記，有座標 records 密度；不代表產能。" },
    dataClass: "B", source: industrialDensitySources("factoryDensityGrid"),
    legend: "factoryDensityGrid", popup: "factoryDensityGrid", params: { count: 2, kinds: ["palette", "slider"] },
    description: "2026 年 6 月生產中的工廠登記，以有座標的筆數算密度，不代表產能。拉遠時用 1.5 公里方格、放大後用 450 公尺方格，單位是每平方公里筆數，兩種尺度色階相同可以互比。",
    topics: ["工商登記", "密度", "網格"],
  },

  manufacturingCompanyDensityGrid: {
    key: "manufacturingCompanyDensityGrid", country: "TW", section: { theme: "工商登記 Business Registry", group: "製造業" },
    ...layerName({ zh: "製造業公司登記密度", alt: "Manufacturing Registry Density" }), expandable: true, color: "#21a685", icon: Factory,
    upstream: { status: "verified", datasets: [{ datasetId: "manufacturing_company_points", confidence: "HIGH" }], processing: "202608 製造業公司登記地址密度，不代表實際工廠位置。" },
    dataClass: "B", source: industrialDensitySources("manufacturingCompanyDensityGrid"),
    legend: "manufacturingCompanyDensityGrid", popup: "manufacturingCompanyDensityGrid", params: { count: 2, kinds: ["palette", "slider"] },
    description: "2026 年 8 月製造業公司登記地址的密度，不代表實際工廠位置。拉遠時用 1.5 公里方格、放大後用 450 公尺方格，單位是每平方公里筆數，兩種尺度色階相同可以互比。",
    topics: ["工商登記", "密度", "網格"],
  },

  regulatedFacilityDensityGrid: {
    key: "regulatedFacilityDensityGrid", country: "TW", section: { theme: "工商登記 Business Registry", group: "製造業" },
    ...layerName({ zh: "列管設施密度", alt: "Regulated Facility Density" }), expandable: true, color: "#21a685", icon: Factory,
    upstream: { status: "verified", datasets: [{ datasetId: "regulated_facilities", confidence: "HIGH" }], processing: "20260818 active 列管設施密度，不代表排放、裁罰或風險。" },
    dataClass: "B", source: industrialDensitySources("regulatedFacilityDensityGrid"),
    legend: "regulatedFacilityDensityGrid", popup: "regulatedFacilityDensityGrid", params: { count: 2, kinds: ["palette", "slider"] },
    description: "2026 年 8 月 18 日仍在列管的設施密度，不代表排放、裁罰或風險。拉遠時用 1.5 公里方格、放大後用 450 公尺方格，單位是每平方公里筆數，兩種尺度色階相同可以互比。",
    topics: ["工商登記", "密度", "網格"],
  },

  industrialParkBoundaries: {
    key: "industrialParkBoundaries",
    country: "TW", section: { theme: "工商登記 Business Registry", group: "園區" },
    ...layerName({ zh: "產業園區邊界", alt: "Industrial Parks" }),
    expandable: true,
    color: INDUSTRIAL_PARK_COLOR,
    icon: LandPlot,
    upstream: { status: "verified", datasets: [{ datasetId: "industrial_park_boundaries", confidence: "HIGH" }] },
    dataClass: "B",
    source: [
      {
      kind: "pmtiles", sourceId: "industrial-zone-park-boundaries",
      url: "./industrial_zone/industrial_park_boundaries_20260818.pmtiles",
      sourceLayer: "industrial_park_boundaries", minzoom: 5, maxzoom: 14,
    },
      { kind: "pmtiles", sourceId: "industrial-zone-park-boundaries-points", url: "./industrial_zone/industrial_park_boundaries_20260818_points.pmtiles", sourceLayer: "industrial_park_boundaries_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "industrialParkBoundaries",
    popup: "industrialParkBoundaries",
    params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "20260818 產業園區 polygon；v1 不含科學園區，不以 A3 membership 虛構邊界",
    topics: ["工商登記", "產業園區", "工業區", "邊界"],
  },

  industrialParkComparison: {
    key: "industrialParkComparison",
    country: "TW", section: { theme: "工商登記 Business Registry", group: "園區" },
    ...layerName({ zh: "園區商工比較", alt: "Industrial Park Metrics" }),
    expandable: true,
    color: INDUSTRIAL_PARK_COMPARISON_COLORS[4],
    icon: BarChart3,
    upstream: { status: "verified", datasets: [{ datasetId: "industrial_park_comparison", confidence: "HIGH" }] },
    dataClass: "B",
    source: [
      {
      kind: "pmtiles", sourceId: "business-registry-industrial-park-comparison",
      url: "./business_registry/industrial_park_comparison_20260818.pmtiles",
      sourceLayer: "industrial_park_comparison", minzoom: 5, maxzoom: 14,
    },
      { kind: "pmtiles", sourceId: "business-registry-industrial-park-comparison-points", url: "./business_registry/industrial_park_comparison_20260818_points.pmtiles", sourceLayer: "industrial_park_comparison_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "industrialParkComparison",
    popup: "industrialParkComparison",
    params: { count: 4, kinds: ["select", "select", "slider", "slider"] },
    description: "215 產業園區內已定位工廠／製造業公司觀測指標；受 geocode coverage 影響，不含科學園區 membership",
    topics: ["工商登記", "產業園區", "工廠", "公司", "資本額"],
  },

  commonRegistrationAddresses: {
    key: "commonRegistrationAddresses",
    country: "TW", section: { theme: "工商登記 Business Registry", group: "整體公司" },
    ...layerName({ zh: "共同登記地址", alt: "Shared Address" }),
    expandable: true,
    color: COMMON_REGISTRATION_BASE_COLOR,
    icon: Building2,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "common_registration_addresses", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "business-registry-common-registration-addresses",
      url: "./business_registry/common_registration_addresses_202608_r2.geojson",
    },
    legend: "commonRegistrationAddresses",
    popup: "commonRegistrationAddresses",
    params: { count: 4, kinds: ["palette", "slider", "slider", "slider"] },
    description: "同一門牌登記至少 5 家公司的聚合點；可用門檻篩選，大小表示公司數，顏色表示資本額中位數",
    topics: ["工商登記", "公司", "共同登記地址", "資本額"],
  },

  // ══════════════════════════════════════════════════════════════
  //  Phase 2 批 4 —— 全球氣候 Global Climate 5 層（**全部 dataClass D**）
  //  兩種 popup 陷阱在這裡同時出現，兩個都是「照抽取器填 null 就會是已知為假」：
  //   ① key ≠ layerType：earthquakesGlobal → `earthquakeGlobal`、
  //      typhoonTracks → `typhoonTrack`（都是單數形，肉眼掃過去像同名）
  //   ② **完全不經 GIS_LAYERS**：windField / oceanCurrents → `climateField`，
  //      它是「向量 feature 全部沒命中」時的 fallback（點哪都能讀值），
  //      本來就不對應任何 layer id → 需要 extractNonGisFeatureTypes 才驗得出來。
  //  dustForecast 是 raster image source，真的沒有 popup（同批 3 canopyHeight）。
  // ══════════════════════════════════════════════════════════════
  earthquakesGlobal: {
    key: "earthquakesGlobal",
    country: "WORLD", section: { theme: "全球氣候 Global Climate", group: "事件" },
    ...layerName({ zh: "全球地震", alt: "USGS Earthquake" }),
    expandable: true,
    color: "#dc2626",
    icon: AlertTriangle,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "usgs_earthquakes_global", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "hook 自建 source + 兩個 circle 層（earthquakes-global-circle 主層 / -pre 預示）＋ Three.js custom layer earthquakes-global-ripple-3d 畫擴散圈（不經 Mapbox 資料管線），資料走 earthquakesGlobalLoader 打 Supabase public.earthquakes_global（USGS feed 由上游 collector 抓，前端不直接打）—— 非 OVERLAY_REGISTRY。ripple/pre 為裝飾層，刻意不進 gisClickRegistry 免搶點擊",
    },
    legend: "earthquakesGlobal",
    popup: "earthquakeGlobal",
    params: { count: 3, kinds: ["select", "slider", "toggle"] },
    description: "USGS 全球地震（規模分大小、深度分色，回溯天數可選，跟時間軸播放並跑震波擴散圈）",
    topics: ["全球氣候", "地震", "即時"],
  },

  typhoonTracks: {
    key: "typhoonTracks",
    country: "WORLD", section: { theme: "全球氣候 Global Climate", group: "事件" },
    ...layerName({ zh: "颱風軌跡", alt: "Typhoon Track" }),
    expandable: true,
    color: "#a855f7",
    icon: Tornado,
    upstream: {
      status: "verified",
      datasets: [
        { datasetId: "jma_typhoon_positions", confidence: "HIGH" },
        { datasetId: "cwa_typhoon_positions", confidence: "HIGH" },
      ],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "hook 自建 3 個 source（typhoon-tracks-lines / -points / -current）與線／點 layer，資料走 typhoonTracksLoader —— 非 OVERLAY_REGISTRY",
    },
    legend: "typhoonTracks",
    popup: "typhoonTrack",
    params: { count: 2, kinds: ["select", "slider"] },
    description: "颱風軌跡（實測實線＋預報虛線＋軌跡點；氣象署 7／10 級風圈與 70% 機率圈）",
    topics: ["全球氣候", "颱風", "即時"],
  },

  typhoonAgencyForecasts: {
    key: "typhoonAgencyForecasts",
    country: "WORLD", section: { theme: "全球氣候 Global Climate", group: "事件" },
    ...layerName({ zh: "各國颱風預報", alt: "Agency Forecasts" }),
    expandable: true,
    color: "#22c55e",
    icon: Tornado,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "ncdr_typhoon_agency_forecasts", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "hook 自建 2 個 source（typhoon-agency-forecasts-lines / -points）與線／點／標籤 layer，資料走 typhoonAgencyForecastsLoader（public.typhoon_agency_forecasts，mig 476）—— 非 OVERLAY_REGISTRY",
    },
    legend: "typhoonAgencyForecasts",
    popup: "typhoonAgencyForecast",
    params: { count: 1, kinds: ["slider"] },
    description: "NCDR 彙整五家（氣象署／氣象廳／JTWC／中國／韓國）颱風預報路徑，每家一色、標發佈時間，跟時間軸取各家最新一版",
    topics: ["全球氣候", "颱風", "即時"],
  },

  windField: {
    key: "windField",
    country: "WORLD", section: { theme: "全球氣候 Global Climate", group: "預報場（GFS 風場 / CMEMS 海流 / CAMS 沙塵）" },
    ...layerName({ zh: "風場", alt: "Wind Field", qualifier: "10m" }),
    expandable: true,
    color: "#94a3b8",
    icon: Wind,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "noaa_gfs_wind_forecast", confidence: "MED" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "climateParticleLineLayer（WebGL 粒子線，layer id `climate-windfield`）逐幀讀 climate frame raster（climateFrames + climateFrameStore）—— 沒有 mapbox source，非 OVERLAY_REGISTRY",
    },
    legend: "windField",
    popup: "climateField",
    params: { count: 4, kinds: ["slider", "slider", "slider", "slider"] },
    description: "GFS 10m 風場（粒子流線動畫，點擊讀值）",
    topics: ["全球氣候", "風場", "預報"],
  },

  oceanCurrents: {
    key: "oceanCurrents",
    country: "WORLD", section: { theme: "全球氣候 Global Climate", group: "預報場（GFS 風場 / CMEMS 海流 / CAMS 沙塵）" },
    ...layerName({ zh: "海流", alt: "Ocean Currents" }),
    expandable: true,
    color: "#0ea5e9",
    icon: Waves,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "cmems_ocean_forecast", confidence: "LOW" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "climateParticleLineLayer（WebGL 粒子線，layer id `climate-ocean-currents`）逐幀讀 climate frame raster（climateFrames + climateFrameStore）—— 沒有 mapbox source，非 OVERLAY_REGISTRY",
    },
    legend: "oceanCurrents",
    popup: "climateField",
    params: { count: 4, kinds: ["slider", "slider", "slider", "slider"] },
    description: "CMEMS 表層海流（粒子流線動畫，點擊讀值）",
    topics: ["全球氣候", "海流", "預報"],
  },

  dustForecast: {
    key: "dustForecast",
    country: "WORLD", section: { theme: "全球氣候 Global Climate", group: "預報場（GFS 風場 / CMEMS 海流 / CAMS 沙塵）" },
    ...layerName({ zh: "沙塵預報", alt: "Dust Forecast" }),
    expandable: true,
    color: "#b45309",
    icon: Cloud,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "cams_atmosphere_forecast", confidence: "LOW" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "hook 自建 raster image source（dust-forecast-img / dust-forecast-raster），逐幀 PNG ＋ meta JSON —— 非 OVERLAY_REGISTRY",
    },
    legend: "dustForecast",
    popup: null,
    params: { count: 1, kinds: ["slider"] },
    description: "CAMS 沙塵預報濃度場（raster 疊圖）",
    topics: ["全球氣候", "沙塵", "預報"],
  },

  // ══════════════════════════════════════════════════════════════
  // 📍 底圖 Base Map 12 層（AR-22 Phase 2 批 5）
  // ══════════════════════════════════════════════════════════════
  // 全批 popup 12/12 與 key 同名（本工程搬過的主題裡第二個 100% 同名者，
  // 前一個是批 4 執法治安 20/20）。hillshade 唯一 popup: null ——
  // 它**有 HEADER_LABELS 條目**卻沒有 GIS_LAYERS 條目，見該 entry 就地說明。
  //
  // 色票：12 個在 HANDWRITTEN_LAYER_COLORS 原本就是字面 hex，沒有任何
  // `*_LAYER_COLORS` 常數在餵這張表（`nonUrbanZoningTypes` / `buildingsGbaTypes` /
  // `urbanZoningTypes` 匯出的是 category-keyed 的 match 表達式）→ 照拍板①判準寫字面。
  //
  // ⚠️ dataClass 別照「檔案長相」猜：hillshade / slopeVector / aspectVector 三層
  // **沒有 OVERLAY_REGISTRY entry**（hook 自建 source）→ D，但 slope/aspect 實際上
  // 是不折不扣的 PMTiles，**部署清單照樣要涵蓋**（見 changelog 觸點 #20 核對）。

  countyBoundary: {
    key: "countyBoundary",
    country: "TW", section: { theme: "底圖 Base Map", group: "行政邊界" },
    ...layerName({ zh: "縣市界", alt: "County" }),
    expandable: true,
    color: "#4b5563",
    icon: MapPinned,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "county_boundary", confidence: "MED" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "base-county-boundary",
      url: "./base_map/county_boundary.pmtiles",
      sourceLayer: "county_boundary",
      minzoom: 0,
      maxzoom: 14,
    },
    legend: null,
    popup: "countyBoundary",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "內政部縣市行政區界（22 縣市，fill + line 雙層）",
    topics: ["底圖", "行政區", "邊界"],
  },

  townshipBoundary: {
    key: "townshipBoundary",
    country: "TW", section: { theme: "底圖 Base Map", group: "行政邊界" },
    ...layerName({ zh: "鄉鎮市區界", alt: "Township" }),
    expandable: true,
    color: "#6b7280",
    icon: MapPinned,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "township_boundary", confidence: "MED" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "base-township-boundary",
      url: "./base_map/township_boundary.pmtiles",
      sourceLayer: "township_boundary",
      minzoom: 6,
      maxzoom: 14,
    },
    legend: null,
    popup: "townshipBoundary",
    params: { count: 2, kinds: ["slider", "slider"] },
    // ⚠️ 同一份切片被 earthquakeReplay 的鄉鎮震度面另建一個 source（`eq-replay-township`，
    //    promoteId + feature-state 染色，通用路徑不支援）——刪這個檔會連帶弄壞地震回放。
    description: "內政部鄉鎮市區界（368 區，fill + line 雙層）",
    topics: ["底圖", "行政區", "邊界"],
  },

  villageBoundary: {
    key: "villageBoundary",
    country: "TW", section: { theme: "底圖 Base Map", group: "行政邊界" },
    ...layerName({ zh: "村里界", alt: "Village" }),
    expandable: true,
    color: "#9ca3af",
    icon: MapPinned,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "village_boundary", confidence: "MED" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "base-village-boundary",
      url: "./base_map/village_boundary.pmtiles",
      sourceLayer: "village_boundary",
      minzoom: 8,
      maxzoom: 14,
    },
    legend: null,
    popup: "villageBoundary",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "內政部村里界（最細一級行政區，放大後才顯示）",
    topics: ["底圖", "行政區", "邊界"],
  },

  // 底圖主題第 13 層（2026-08-13 新增「海域界線」子群）——
  // 前 3 層是陸域行政界，本層是**海域法定界線**（不是行政區），故另立子群。
  // 4 種 feature 由 properties.layer 區分，色票 SSOT 在 data/maritimeBoundaryTypes.ts
  // （paint / legend / popup 三邊共用）；manifest 的 color 是 sidebar 圓點的代表色，
  // 與那 4 個分類色是兩件事（照底圖批拍板①判準寫字面 hex）。
  maritimeBoundary: {
    key: "maritimeBoundary",
    country: "TW", section: { theme: "底圖 Base Map", group: "海域界線" },
    ...layerName({ zh: "領海界線", alt: "Maritime Boundary" }),
    expandable: true,
    color: "#38bdf8",
    icon: Waves,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "maritime_boundary", confidence: "HIGH" }],
      note:
        "內政部「中華民國第一批領海基線、領海及鄰接區外界線」98 年修正公告（靜態，極少更新）；" +
        "上游 pipeline: taipei-gis-analytics/pipelines/environment/maritime_boundary/01_process_maritime_boundary.py",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "base-maritime-boundary",
      url: "./base_map/maritime_boundary.pmtiles",
      sourceLayer: "maritime_boundary",
      minzoom: 0,
      maxzoom: 12,
    },
    legend: "maritimeBoundary",
    popup: "maritimeBoundary",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "內政部公告的領海基線、12 浬領海與 24 浬鄰接區外界線",
    topics: ["底圖", "海域", "主權", "邊界"],
  },

  contour25k: {
    key: "contour25k",
    country: "TW", section: { theme: "底圖 Base Map", group: "地形" },
    ...layerName({ zh: "等高線", alt: "Contour", qualifier: "25k・10m" }),
    expandable: true,
    color: "#8B4513",
    icon: Mountain,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "contour_25k", confidence: "MED" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "base-contour-25k",
      url: "./base_map/contour_25k.pmtiles",
      sourceLayer: "contour_25k",
      minzoom: 8,
      maxzoom: 14,
    },
    legend: null,
    popup: "contour25k",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "經建版 2.5 萬分之一地形圖等高線（間距 10m）",
    topics: ["底圖", "地形", "等高線"],
  },

  contourDtm20: {
    key: "contourDtm20",
    country: "TW", section: { theme: "底圖 Base Map", group: "地形" },
    ...layerName({ zh: "等高線", alt: "Contour", qualifier: "DTM20・20m" }),
    expandable: true,
    color: "#a16207",
    icon: Mountain,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "contour_dtm20", confidence: "MED" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "base-contour-dtm20",
      url: "./base_map/contour_dtm20.pmtiles",
      sourceLayer: "contour_dtm20",
      minzoom: 7,
      maxzoom: 14,
    },
    legend: null,
    popup: "contourDtm20",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "DTM 20m 網格推導等高線（比 25k 稀疏、涵蓋較廣）",
    topics: ["底圖", "地形", "等高線"],
  },

  // ⚠️ dataClass D 但**不是自繪**：單張預烤 PNG（App.tsx 直呼 useStaticRasterLayer），
  //    沒有 OVERLAY_REGISTRY entry → 派生機制不適用，真實來源記在 source.note。
  //    popup: null 是**真的沒有點擊接線**（GIS_LAYERS 無條目）—— 它在 HEADER_LABELS
  //    有一條 `hillshade: "山體陰影"`，但那只是 BYOK chat bridge 能標的 layerType 全集，
  //    不構成 popup 接線。批 4 立的是「D 不等於 popup null」，這裡是反向的另一半：
  //    **HEADER_LABELS 有條目也不等於有 popup**（osmExpressway 批 8 同款）。
  hillshade: {
    key: "hillshade",
    country: "TW", section: { theme: "底圖 Base Map", group: "地形" },
    ...layerName({ zh: "山體陰影", alt: "Hillshade" }),
    expandable: true,
    color: "#6b7280",
    icon: Mountain,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "hillshade", confidence: "MED" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useStaticRasterLayer（App.tsx 直呼；source `base-hillshade-src` / layer `base-hillshade-layer`）把單張預烤 colormap PNG `./base_map/hillshade.png` 貼到 TERRAIN_BBOX —— 非 OVERLAY_REGISTRY",
      staticAssets: ["./base_map/hillshade.png"],
    },
    legend: null,
    popup: null,
    params: { count: 1, kinds: ["slider"] },
    description: "全臺山體陰影灰階圖（單張 PNG 預烤，單色無分類故無圖例）",
    topics: ["底圖", "地形", "陰影"],
  },

  slopeVector: {
    key: "slopeVector",
    country: "TW", section: { theme: "底圖 Base Map", group: "地形" },
    ...layerName({ zh: "坡度分級", alt: "Slope", qualifier: "6 級" }),
    expandable: true,
    color: "#fc8d59",
    icon: Mountain,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "slope", confidence: "MED" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useSlopeVectorLayer 自建 PMTiles source（`slope-vector` ← ./base_map/slope_vector.pmtiles，source-layer `slope`，z5-12）→ layer `slope-vector-fill` —— 非 OVERLAY_REGISTRY，但**檔案照樣要進 nginx /base_map/ 與 deploy 清單**",
      staticAssets: ["./base_map/slope_vector.pmtiles"],
    },
    legend: "slopeVector",
    popup: "slopeVector",
    params: { count: 1, kinds: ["slider"] },
    description: "建管六級坡分級面（依坡度 1–6 級分色）",
    topics: ["底圖", "地形", "坡度"],
  },

  aspectVector: {
    key: "aspectVector",
    country: "TW", section: { theme: "底圖 Base Map", group: "地形" },
    ...layerName({ zh: "坡向分級", alt: "Aspect", qualifier: "8 向" }),
    expandable: true,
    color: "#ff7f00",
    icon: Mountain,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "aspect", confidence: "MED" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useAspectVectorLayer 自建 PMTiles source（`aspect-vector` ← ./base_map/aspect_vector.pmtiles，source-layer `aspect`，z5-12）→ layer `aspect-vector-fill` —— 非 OVERLAY_REGISTRY，但**檔案照樣要進 nginx /base_map/ 與 deploy 清單**",
      staticAssets: ["./base_map/aspect_vector.pmtiles"],
    },
    legend: "aspectVector",
    popup: "aspectVector",
    params: { count: 2, kinds: ["multiSelect", "slider"] },
    description: "坡向八方位分級面（N/NE/E/…/NW 分色）",
    topics: ["底圖", "地形", "坡向"],
  },

  // 🌊 海底等深線 GEBCO 2025（15 arc-second，Public Domain）——單一 PMTiles source-layer
  // `isobath` 混 LineString/Polygon，靠 `kind` 屬性拆兩個 OVERLAY_REGISTRY sub-layer
  // （fill=band 12 級深度分帶、line=line 11 級等深線），popup 因此宣告成陣列，
  // 順序＝GIS_LAYERS 出現序（line 排在陸域等高線旁，fill 因覆蓋全海域排在大面積面層那批）。
  isobath: {
    key: "isobath",
    country: "TW", section: { theme: "底圖 Base Map", group: "地形" },
    ...layerName({ zh: "海底等深線", alt: "Isobath" }),
    expandable: true,
    color: "#0a4272",
    icon: Waves,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "gebco_isobath", confidence: "HIGH" }],
      note: "GEBCO 2025 Grid 海底地形（15 arc-second ≈450m）。上游 catalog docs/data-catalog/base_map/gebco_isobath.md、handoff docs/handoff/gebco_isobath.md 皆已建立（2026-08-23）。",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "isobath",
      url: "./base_map/gebco_isobath.pmtiles",
      sourceLayer: "isobath",
      minzoom: 4,
      maxzoom: 12,
    },
    legend: "isobath",
    popup: ["isobathLine", "isobathBand"],
    params: { count: 4, kinds: ["select", "toggle", "slider", "slider"] },
    description: "全球海底等深線（GEBCO，等深線 11 級 + 深度分帶 12 級，3 種配色模式）",
    topics: ["底圖", "地形", "海洋", "等深線"],
  },

  buildingsGba: {
    key: "buildingsGba",
    country: "TW", section: { theme: "底圖 Base Map", group: "建成環境" },
    ...layerName({ zh: "建物輪廓", alt: "Buildings" }),
    expandable: true,
    color: "#78909c",
    icon: Building2,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "buildings_3d_gba", confidence: "HIGH" }],
      note: "全台 3D 建物輪廓 152 萬棟（GBA/OSM 融合，public/urban/buildings_3d_taiwan.pmtiles）；上游 handoff 見 taipei-gis-analytics/docs/handoff/gba_canopy_frontend.md",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "buildings-gba",
      url: "./urban/buildings_value_taiwan.pmtiles",
      sourceLayer: "buildings",
      minzoom: 8,
      maxzoom: 16,
    },
    legend: "buildingsGba",
    popup: "buildingsGba",
    params: { count: 3, kinds: ["select", "slider", "slider"] },
    // ⚠️ 現況出入（照抄不夾帶修正）：upstream.note 寫的檔名是 `buildings_3d_taiwan.pmtiles`，
    //    OVERLAY_REGISTRY 實際載的是 `buildings_value_taiwan.pmtiles`（含房價欄位的後續版本）。
    //    同批 3 forestAlishanRail / 批 4 medDesert 的處理方式：就地註明，修對應是另一件事。
    description: "全台建物輪廓（可依高度、來源、夜光三種方式著色，放大到街區才以立體顯示）",
    topics: ["底圖", "建物", "都市"],
  },

  // legend 填 `"urbanZoning"` 而非 LEGEND_REGISTRY 首個 key `"urbanZoningTaipei"` ——
  // 拍板④的機械規則背後 load-bearing 的性質是「共用元件 ⇔ 共用 id」（Phase 3 依 id
  // 分組派生 LEGEND_REGISTRY，兩個 id 對一個元件會派生出兩筆）。試點
  // urbanZoningTaipei 早於拍板④、已寫 `"urbanZoning"` → **家族已有 manifest 成員時
  // 沿用其既有 id**，不回頭改試點（搬移階段不夾帶）。批 6 的 pollution 家族同款。
  urbanZoningNewTaipei: {
    key: "urbanZoningNewTaipei",
    country: "TW", section: { theme: "底圖 Base Map", group: "土地使用分區 Zoning" },
    ...layerName({ zh: "新北土地使用分區", alt: "New Taipei Zoning" }),
    expandable: true,
    color: "#eb5757",
    icon: Map,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "urban_zoning_newtaipei", confidence: "HIGH" }],
      note: "新北市都市計畫土地使用分區 34,190 面（urban.planning.ntpc.gov.tw opendata，docs/data-catalog/urban_composite/urban_zoning_newtaipei.md）",
    },
    dataClass: "B",
    source: [
      {
      kind: "pmtiles",
      sourceId: "urban-zoning-newtaipei",
      url: "./urban/urban_zoning_newtaipei.pmtiles",
      sourceLayer: "urban_zoning_newtaipei",
      minzoom: 6,
      maxzoom: 15,
    },
      { kind: "pmtiles", sourceId: "urban-zoning-newtaipei-points", url: "./urban/urban_zoning_newtaipei_points.pmtiles", sourceLayer: "urban_zoning_newtaipei_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "urbanZoning",
    popup: "urbanZoningNewTaipei",
    params: { count: 5, kinds: ["select", "multiSelect", "slider", "palette", "slider"] },
    description: "新北市都市計畫土地使用分區（與臺北市同一套分類上色）",
    topics: ["土地使用", "都市計畫", "底圖"],
  },

  nonUrbanZoning: {
    key: "nonUrbanZoning",
    country: "TW", section: { theme: "底圖 Base Map", group: "土地使用分區 Zoning" },
    ...layerName({ zh: "非都市土地使用分區", alt: "Non-Urban Zoning" }),
    expandable: true,
    color: "#a2c14e",
    icon: Sprout,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "non_urban_zoning", confidence: "HIGH" }],
      processing: "內政部區域計畫法非都市土地使用分區 68,220 面 / 18 縣市（北市・嘉義市全境都市計畫故無），z5-14 PMTiles",
    },
    dataClass: "B",
    source: [
      {
      kind: "pmtiles",
      sourceId: "non-urban-zoning",
      url: "./urban/non_urban_zoning.pmtiles",
      sourceLayer: "non_urban_zoning",
      minzoom: 5,
      maxzoom: 14,
    },
      { kind: "pmtiles", sourceId: "non-urban-zoning-points", url: "./urban/non_urban_zoning_points.pmtiles", sourceLayer: "non_urban_zoning_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "nonUrbanZoning",
    popup: "nonUrbanZoning",
    params: { count: 5, kinds: ["select", "multiSelect", "slider", "palette", "slider"] },
    description: "非都市土地使用分區（與北市/新北兩層互補，合起來是全國拼圖）",
    topics: ["土地使用", "區域計畫", "底圖"],
  },

  osmRoadDrive: {
    key: "osmRoadDrive",
    country: "TW", section: { theme: "底圖 Base Map", group: "道路底圖" },
    ...layerName({ zh: "OSM 道路", alt: "OSM Roads" }),
    expandable: true,
    color: "#fb923c",
    icon: Route,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "osm_road_drive", confidence: "MED" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "base-osm-road",
      url: "./base_map/osm_road_drive.pmtiles",
      sourceLayer: "osm_road_drive",
      minzoom: 6,
      maxzoom: 14,
    },
    legend: "osmRoadDrive",
    popup: "osmRoadDrive",
    params: { count: 4, kinds: ["multiSelect", "slider", "slider", "slider"] },
    description: "OSM 可行車道路網（依道路等級著色，小路放大後才顯示）",
    topics: ["底圖", "道路", "OSM"],
  },

  // ══════════════════════════════════════════════════════════════
  // ⚠️ 災害 Hazard 12 層（AR-22 Phase 2 批 5）
  // ══════════════════════════════════════════════════════════════
  // dataClass **7 D / 4 C / 1 A**（backlog 預估「3 C + 7 D」漏數了 A 與 C 各一）。
  // 7 個 D 全部**不是自繪**：NCDR 示警 5 層與地震 2 層都是 hook 自建 source
  // （動態餵 Supabase），只是沒有 OVERLAY_REGISTRY entry → 派生機制不適用。
  //
  // ⚠️ `earthquakes`（CWA 國內）與批 4 已搬的 `earthquakesGlobal`（USGS 全球）
  // **差一個 Global，grep 會互相命中**，且兩者的 popup layerType 一單一複
  // （`earthquakes` / `earthquakeGlobal`）。逐 key 精確錨定，別用前綴。
  //
  // 色票：12 個原本就是字面 hex。`disasterAlertTypes` 的 `ALERT_GROUPS[].types`
  // 是 event_term-keyed 的分色表（餵 paint 與 LegendPanel），**沒有在餵
  // `LAYER_COLORS`** → 照拍板①的批 2 反向判準寫字面，不引用。

  // ── NCDR 災害示警 5 群組：共用單一 source + 單一 popup ──
  // 5 層共用 `disaster-alerts` source（一次載入一整天全部 alert，各層以
  // properties.group filter 切分），layer id 是 `${group}-fill/-line/-point`。
  // 5 層的 popup 全是 `disasterAlert` —— 其 layer id 陣列在 GIS_LAYERS 寫成
  // **常數引用** `DISASTER_ALERT_CLICK_LAYERS`，字面陣列解析器抓不到，
  // 靠批 1 補的 `extractGisConstRefTypes` 才驗得出（同 `plaActivity`）。
  // legend 也是 5 層共用一筆（首個 key `lifelineAlerts`，拍板④）。
  lifelineAlerts: {
    key: "lifelineAlerts",
    country: "TW", section: { theme: "災害 Hazard", group: "即時警示" },
    ...layerName({ zh: "民生中斷", alt: "Lifeline" }),
    expandable: true,
    color: "#facc15",
    icon: Lightbulb,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "ncdr_alerts", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useDisasterAlertLayer 自建 geojson source `disaster-alerts`（Supabase RPC get_disaster_alerts_day 按日載入 + LRU 7 天），5 群組共用，layer id `lifelineAlerts-fill/-line/-point`；另有 5 群組共用的 B2 脈動層 `disaster-alert-pulse-0/-1`（只吃 pulse=1 錨點、不可點）—— 非 OVERLAY_REGISTRY",
    },
    legend: "lifelineAlerts",
    popup: "disasterAlert",
    params: { count: 2, kinds: ["multiSelect", "slider"] },
    description: "國家災害防救科技中心民生中斷示警（停水停電停氣等，依事件類別分色）",
    topics: ["災害", "示警", "民生"],
  },

  floodAlerts: {
    key: "floodAlerts",
    country: "TW", section: { theme: "災害 Hazard", group: "即時警示" },
    ...layerName({ zh: "水文防汛", alt: "Flood Alerts" }),
    expandable: true,
    color: "#2563eb",
    icon: Waves,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "ncdr_alerts", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "同 lifelineAlerts 的 `disaster-alerts` source，layer id `floodAlerts-fill/-line/-point` —— 非 OVERLAY_REGISTRY",
    },
    legend: "lifelineAlerts",
    popup: "disasterAlert",
    params: { count: 2, kinds: ["multiSelect", "slider"] },
    description: "NCDR 水文防汛示警（淹水/水庫放流/河川高水位）",
    topics: ["災害", "示警", "水文"],
  },

  weatherAlerts: {
    key: "weatherAlerts",
    country: "TW", section: { theme: "災害 Hazard", group: "即時警示" },
    ...layerName({ zh: "氣象特報", alt: "Weather Alerts" }),
    expandable: true,
    color: "#7c3aed",
    icon: CloudRain,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "ncdr_alerts", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "同 lifelineAlerts 的 `disaster-alerts` source，layer id `weatherAlerts-fill/-line/-point`（大面積特報，唯一不補 centroid 點的群組）—— 非 OVERLAY_REGISTRY",
    },
    legend: "lifelineAlerts",
    popup: "disasterAlert",
    params: { count: 2, kinds: ["multiSelect", "slider"] },
    description: "NCDR 氣象特報（豪雨/強風/低溫等大面積警戒範圍）",
    topics: ["災害", "示警", "氣象"],
  },

  transitAlerts: {
    key: "transitAlerts",
    country: "TW", section: { theme: "災害 Hazard", group: "即時警示" },
    ...layerName({ zh: "交通阻斷", alt: "Transit Alerts" }),
    expandable: true,
    color: "#f97316",
    icon: TrainFront,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "ncdr_alerts", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "同 lifelineAlerts 的 `disaster-alerts` source，layer id `transitAlerts-fill/-line/-point` —— 非 OVERLAY_REGISTRY",
    },
    legend: "lifelineAlerts",
    popup: "disasterAlert",
    params: { count: 2, kinds: ["multiSelect", "slider"] },
    description: "NCDR 交通阻斷示警（道路封閉/鐵路中斷/航班異常）",
    topics: ["災害", "示警", "交通"],
  },

  safetyAlerts: {
    key: "safetyAlerts",
    country: "TW", section: { theme: "災害 Hazard", group: "即時警示" },
    ...layerName({ zh: "安全環境", alt: "Safety Alerts" }),
    expandable: true,
    color: "#ef4444",
    icon: AlertTriangle,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "ncdr_alerts", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "同 lifelineAlerts 的 `disaster-alerts` source，layer id `safetyAlerts-fill/-line/-point` —— 非 OVERLAY_REGISTRY",
    },
    legend: "lifelineAlerts",
    popup: "disasterAlert",
    params: { count: 2, kinds: ["multiSelect", "slider"] },
    description: "NCDR 安全環境示警（毒災/輻射/公共安全事件）",
    topics: ["災害", "示警", "公共安全"],
  },

  // ⚠️ popup `earthquakes` 是**複數形、與 key 同名**；批 4 的 `earthquakesGlobal`
  //    是**單數形 `earthquakeGlobal`**。兩者相鄰又只差一個 Global，別互抄。
  earthquakes: {
    key: "earthquakes",
    country: "TW", section: { theme: "災害 Hazard", group: "地震 / 斷層" },
    ...layerName({ zh: "地震", alt: "Earthquake" }),
    expandable: true,
    color: "#ff3b30",
    icon: Activity,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "earthquake", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useEarthquakeLayer 自建 geojson source `earthquakes`（Supabase table earthquake_events 按時間窗載入），4 個 layer：earthquake-pre / -post / -ripple-0 / -ripple-1（後兩者是擴散動畫，不可點）—— 非 OVERLAY_REGISTRY",
    },
    legend: "earthquakes",
    popup: "earthquakes",
    params: { count: 2, kinds: ["slider", "select"] },
    description: "CWA 國內地震事件（依 timeline 分 pre/post/ripple 三態，圓徑依規模、色依深度）",
    topics: ["災害", "地震", "即時"],
  },

  // ⚠️ 本工程首例「**一個 key 對兩個 popup layerType**」（batch 5 schema commit
  //    為它把 `popup` 擴成陣列）。5 個 layer 裡兩個各自有 GIS_LAYERS 條目與 panel：
  //    測站點 `eq-replay-station-circle` → `earthquakeReplayStation`（GIS_LAYERS 第 90 列）
  //    鄉鎮面 `eq-replay-town-fill` → `earthquakeReplayTown`（第 286 列，大面積置末）
  //    陣列順序＝GIS_LAYERS 出現順序（first-hit-wins，重排會改掉點擊命中哪一層）。
  earthquakeReplay: {
    key: "earthquakeReplay",
    country: "TW", section: { theme: "災害 Hazard", group: "地震 / 斷層" },
    ...layerName({ zh: "地震回放", alt: "EQ Replay" }),
    expandable: true,
    color: "#e11d48",
    icon: Rewind,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "earthquake", confidence: "HIGH" }],
      processing: "CWA/NCDR/中研院五件套（事件 / 逐站 PGA / 368 鄉鎮震度 / 2.5km 等震度網格 / 震源機制解）合成單一事件回放動畫",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "earthquakeReplayLayerFactory 自建 4 個 source（eq-replay-epicenter / -stations / -grid / -township）× 5 個 layer；鄉鎮面走 PMTiles `./base_map/township_boundary.pmtiles` + promoteId TOWNCODE + feature-state 染色（通用路徑不支援故不進 OVERLAY_REGISTRY），資料本身走 Supabase RPC earthquake_replay_events + 4 張表",
      staticAssets: ["./base_map/township_boundary.pmtiles"],
    },
    legend: "earthquakeReplay",
    popup: ["earthquakeReplayStation", "earthquakeReplayTown"],
    params: { count: 1, kinds: ["slider"] },
    description: "單一地震事件回放：依序顯示震央、P 波與 S 波波前、各測站最大地動加速度、鄉鎮震度與震源機制（沙灘球）",
    topics: ["災害", "地震", "回放"],
  },

  soilLiquefactionPotential: {
    key: "soilLiquefactionPotential", country: "TW", section: { theme: "災害 Hazard", group: "土壤液化" }, ...layerName({ zh: "土壤液化潛勢", alt: "Soil Liquefaction" }), expandable: true,
    color: "#ff0000", icon: Layers,
    upstream: { status: "verified", datasets: [{ datasetId: "soil_liquefaction_potential", confidence: "HIGH" }], note: "OWNER_ONLY / RIGHTS_HOLD_REUSE_TERMS_UNCONFIRMED：官方圖台公開瀏覽，尚未確認可再利用授權。" },
    dataClass: "D", source: { kind: "custom", note: "Owner-only same-origin Range API /api/private-research/soil-liquefaction/tiles; private soil-liquefaction.pmtiles; source-layer=potential; not publicly redistributed", staticAssets: ["PRIVATE_OWNER_ONLY: soil-liquefaction.pmtiles"] }, legend: "soilLiquefactionPotential", popup: "soilLiquefactionPotential", params: { count: 1, kinds: ["slider"] },
    description: "經濟部地質調查及礦業管理中心土壤液化潛勢（高／中／低為官方綜合類別）；未調查區以斜線標示，不等於低潛勢。", topics: ["災害", "土壤液化", "OWNER_ONLY", "RIGHTS_HOLD_REUSE_TERMS_UNCONFIRMED"],
  },
  weakSoilClay0To5: { key: "weakSoilClay0To5", country: "TW", section: { theme: "災害 Hazard", group: "土壤液化" }, ...layerName({ zh: "弱層黏土", qualifier: "0–5m" }), expandable: true, color: "#787878", icon: Layers, upstream: { status: "verified", datasets: [{ datasetId: "weak_soil_profile", confidence: "HIGH" }], note: "OWNER_ONLY / RIGHTS_HOLD_REUSE_TERMS_UNCONFIRMED" }, dataClass: "D", source: { kind: "custom", note: "Owner-only same-origin Range API; private soil-liquefaction.pmtiles; source-layer=weak_soil; field=soft_clay_thickness_0_5m (m, 0 = no weak layer, null = missing)", staticAssets: ["PRIVATE_OWNER_ONLY: soil-liquefaction.pmtiles"] }, legend: "weakSoilClay", popup: "weakSoilClay0To5", params: { count: 1, kinds: ["slider"] }, description: "地表下 0–5m 弱層黏土厚度（SPT-N≤4；m，0＝無弱層、缺值斜線）；僅供初步評估。", topics: ["災害", "土壤液化", "弱層", "OWNER_ONLY", "RIGHTS_HOLD_REUSE_TERMS_UNCONFIRMED"] },
  weakSoilSand0To5: { key: "weakSoilSand0To5", country: "TW", section: { theme: "災害 Hazard", group: "土壤液化" }, ...layerName({ zh: "弱層砂土", qualifier: "0–5m" }), expandable: true, color: "#fca253", icon: Layers, upstream: { status: "verified", datasets: [{ datasetId: "weak_soil_profile", confidence: "HIGH" }], note: "OWNER_ONLY / RIGHTS_HOLD_REUSE_TERMS_UNCONFIRMED" }, dataClass: "D", source: { kind: "custom", note: "Owner-only same-origin Range API; private soil-liquefaction.pmtiles; source-layer=weak_soil; field=loose_sand_thickness_0_5m (m, 0 = no weak layer, null = missing)", staticAssets: ["PRIVATE_OWNER_ONLY: soil-liquefaction.pmtiles"] }, legend: "weakSoilSand", popup: "weakSoilSand0To5", params: { count: 1, kinds: ["slider"] }, description: "地表下 0–5m 弱層砂土厚度（SPT-N≤10；m，0＝無弱層、缺值斜線）；僅供初步評估。", topics: ["災害", "土壤液化", "弱層", "OWNER_ONLY", "RIGHTS_HOLD_REUSE_TERMS_UNCONFIRMED"] },
  weakSoilClay5To10: { key: "weakSoilClay5To10", country: "TW", section: { theme: "災害 Hazard", group: "土壤液化" }, ...layerName({ zh: "弱層黏土", qualifier: "5–10m" }), expandable: true, color: "#787878", icon: Layers, upstream: { status: "verified", datasets: [{ datasetId: "weak_soil_profile", confidence: "HIGH" }], note: "OWNER_ONLY / RIGHTS_HOLD_REUSE_TERMS_UNCONFIRMED" }, dataClass: "D", source: { kind: "custom", note: "Owner-only same-origin Range API; private soil-liquefaction.pmtiles; source-layer=weak_soil; field=soft_clay_thickness_5_10m (m, 0 = no weak layer, null = missing)", staticAssets: ["PRIVATE_OWNER_ONLY: soil-liquefaction.pmtiles"] }, legend: "weakSoilClay", popup: "weakSoilClay5To10", params: { count: 1, kinds: ["slider"] }, description: "地表下 5–10m 弱層黏土厚度（SPT-N≤4；m，0＝無弱層、缺值斜線）；僅供初步評估。", topics: ["災害", "土壤液化", "弱層", "OWNER_ONLY", "RIGHTS_HOLD_REUSE_TERMS_UNCONFIRMED"] },
  weakSoilSand5To10: { key: "weakSoilSand5To10", country: "TW", section: { theme: "災害 Hazard", group: "土壤液化" }, ...layerName({ zh: "弱層砂土", qualifier: "5–10m" }), expandable: true, color: "#fca253", icon: Layers, upstream: { status: "verified", datasets: [{ datasetId: "weak_soil_profile", confidence: "HIGH" }], note: "OWNER_ONLY / RIGHTS_HOLD_REUSE_TERMS_UNCONFIRMED" }, dataClass: "D", source: { kind: "custom", note: "Owner-only same-origin Range API; private soil-liquefaction.pmtiles; source-layer=weak_soil; field=loose_sand_thickness_5_10m (m, 0 = no weak layer, null = missing)", staticAssets: ["PRIVATE_OWNER_ONLY: soil-liquefaction.pmtiles"] }, legend: "weakSoilSand", popup: "weakSoilSand5To10", params: { count: 1, kinds: ["slider"] }, description: "地表下 5–10m 弱層砂土厚度（SPT-N≤10；m，0＝無弱層、缺值斜線）；僅供初步評估。", topics: ["災害", "土壤液化", "弱層", "OWNER_ONLY", "RIGHTS_HOLD_REUSE_TERMS_UNCONFIRMED"] },
  weakSoilClay10To20: { key: "weakSoilClay10To20", country: "TW", section: { theme: "災害 Hazard", group: "土壤液化" }, ...layerName({ zh: "弱層黏土", qualifier: "10–20m" }), expandable: true, color: "#787878", icon: Layers, upstream: { status: "verified", datasets: [{ datasetId: "weak_soil_profile", confidence: "HIGH" }], note: "OWNER_ONLY / RIGHTS_HOLD_REUSE_TERMS_UNCONFIRMED" }, dataClass: "D", source: { kind: "custom", note: "Owner-only same-origin Range API; private soil-liquefaction.pmtiles; source-layer=weak_soil; field=soft_clay_thickness_10_20m (m, 0 = no weak layer, null = missing)", staticAssets: ["PRIVATE_OWNER_ONLY: soil-liquefaction.pmtiles"] }, legend: "weakSoilClay", popup: "weakSoilClay10To20", params: { count: 1, kinds: ["slider"] }, description: "地表下 10–20m 弱層黏土厚度（SPT-N≤4；m，0＝無弱層、缺值斜線）；僅供初步評估。", topics: ["災害", "土壤液化", "弱層", "OWNER_ONLY", "RIGHTS_HOLD_REUSE_TERMS_UNCONFIRMED"] },
  weakSoilSand10To20: { key: "weakSoilSand10To20", country: "TW", section: { theme: "災害 Hazard", group: "土壤液化" }, ...layerName({ zh: "弱層砂土", qualifier: "10–20m" }), expandable: true, color: "#fca253", icon: Layers, upstream: { status: "verified", datasets: [{ datasetId: "weak_soil_profile", confidence: "HIGH" }], note: "OWNER_ONLY / RIGHTS_HOLD_REUSE_TERMS_UNCONFIRMED" }, dataClass: "D", source: { kind: "custom", note: "Owner-only same-origin Range API; private soil-liquefaction.pmtiles; source-layer=weak_soil; field=loose_sand_thickness_10_20m (m, 0 = no weak layer, null = missing)", staticAssets: ["PRIVATE_OWNER_ONLY: soil-liquefaction.pmtiles"] }, legend: "weakSoilSand", popup: "weakSoilSand10To20", params: { count: 1, kinds: ["slider"] }, description: "地表下 10–20m 弱層砂土厚度（SPT-N≤10；m，0＝無弱層、缺值斜線）；僅供初步評估。", topics: ["災害", "土壤液化", "弱層", "OWNER_ONLY", "RIGHTS_HOLD_REUSE_TERMS_UNCONFIRMED"] },
  liquefactionMonitoringSites: { key: "liquefactionMonitoringSites", country: "TW", section: { theme: "災害 Hazard", group: "土壤液化" }, ...layerName({ zh: "土壤液化監測站" }), expandable: true, color: "#2563eb", icon: Layers, upstream: { status: "verified", datasets: [{ datasetId: "liquefaction_monitoring_sites", confidence: "HIGH" }], note: "OWNER_ONLY / RIGHTS_HOLD_REUSE_TERMS_UNCONFIRMED：官方 JS 公開列點，尚未確認再利用授權。" }, dataClass: "D", source: { kind: "custom", note: "Owner-only same-origin Range API; private soil-liquefaction.pmtiles; source-layer=monitoring_sites; 11 official site locations, not live observations", staticAssets: ["PRIVATE_OWNER_ONLY: soil-liquefaction.pmtiles"] }, legend: "liquefactionMonitoringSites", popup: "liquefactionMonitoringSites", params: { count: 1, kinds: ["slider"] }, description: "官方圖台列出的 11 個土壤液化監測站位置與名稱；不是即時觀測值。", topics: ["災害", "土壤液化", "監測", "OWNER_ONLY", "RIGHTS_HOLD_REUSE_TERMS_UNCONFIRMED"] },

  // 本批唯一 dataClass A，也是唯一 `params: null`（地調所固定線位，有意沒有控件，
  // 非抽取器漏掃；Phase 4 起本欄位即唯一表達，見 NO_PARAMS_LEDGER）。
  // popup `activeFault` 是**去複數 s 的單數形**（同批 2 基礎建設 11/11 的形狀）。
  activeFaults: {
    key: "activeFaults",
    country: "TW", section: { theme: "災害 Hazard", group: "地震 / 斷層" },
    ...layerName({ zh: "活動斷層", alt: "Fault Zone" }),
    expandable: true,
    color: "#ef5350",
    icon: Mountain,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "earthquake", confidence: "LOW" }],
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "active-faults",
      url: "./geo/active_faults.geojson",
    },
    legend: null,
    popup: "activeFault",
    params: null,
    description: "經濟部地調所活動斷層帶（glow + fill + line 三層）",
    topics: ["災害", "地震", "斷層"],
  },

  // 落雷家族 2 → 1：兩層各自一筆 config、各自獨佔一個 legend，
  // 但 **popup 共用 `lightningStrike`**（多對一，同批 1 fireEvents/fireLatest）。
  lightning: {
    key: "lightning",
    country: "TW", section: { theme: "災害 Hazard", group: "雷暴" },
    ...layerName({ zh: "落雷", alt: "Lightning 60min", qualifier: "台電" }),
    expandable: true,
    color: "#fb923c",
    icon: CloudLightning,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "lightning_taipower", confidence: "HIGH" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "hazard-lightning",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "lightning",
    popup: "lightningStrike",
    params: { count: 4, kinds: ["multiSelect", "slider", "slider", "slider"] },
    description: "台電落雷偵測（滾動 60 分鐘視窗，halo + core 雙層，含電流強度）",
    topics: ["災害", "雷擊", "即時"],
  },

  lightningCwa: {
    key: "lightningCwa",
    country: "TW", section: { theme: "災害 Hazard", group: "雷暴" },
    ...layerName({ zh: "落雷", alt: "Lightning 60min", qualifier: "氣象署" }),
    expandable: true,
    color: "#a78bfa",
    icon: CloudLightning,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "lightning_cwa", confidence: "HIGH" }],
      processing: "氣象署閃電落雷即時觀測（KMZ，滾動 1 小時視窗每 5 分更新）；只到分鐘級、無電流強度。台電源自 2026-07-10 起端點活著但永遠回空檔，本源為替代兼交叉驗證",
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "hazard-lightning-cwa",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "lightningCwa",
    popup: "lightningStrike",
    params: { count: 4, kinds: ["multiSelect", "slider", "slider", "slider"] },
    description: "氣象署落雷偵測（滾動 60 分鐘視窗，台電源枯竭後的替代兼交叉驗證）",
    topics: ["災害", "雷擊", "即時"],
  },

  mountainRescueIncidents: {
    key: "mountainRescueIncidents",
    country: "TW", section: { theme: "災害 Hazard", group: "山域事故 Mountain Rescue" },
    ...layerName({ zh: "山域事故", alt: "Mountain Rescue" }),
    expandable: true,
    color: "#f2c94c",
    icon: Mountain,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "mountain_rescue_incidents", confidence: "HIGH" }],
      processing: "消防署 2019-2024 山域意外事故救援案件 2,465 點（上游 CSV X/Y 欄名對調已修正）",
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "mountain-rescue-incidents",
      url: "./hazards/mountain_rescue_incidents.geojson",
    },
    legend: "mountainRescueIncidents",
    popup: "mountainRescueIncident",
    params: { count: 4, kinds: ["multiSelect", "select", "slider", "slider"] },
    description: "山域意外事故救援案件點（可依年份篩選，圓徑依受困人數）",
    topics: ["災害", "山域", "救援"],
  },

  // ══════════ 崩塌 Landslide（農水署大規模崩塌 111–115 年版、公路局省道歷史災情、農水署年度全島崩塌地）══════════
  landslideDodAreas: {
    key: "landslideDodAreas", country: "TW", section: { theme: "災害 Hazard", group: "崩塌與山坡地 Landslide & Slopeland" }, ...layerName({ zh: "大規模崩塌潛勢區", alt: "Large-scale Landslide Areas" }), expandable: true,
    color: LANDSLIDE_LAYER_COLORS.landslideDodAreas, icon: Mountain,
    upstream: { status: "verified", datasets: [{ datasetId: "landslide_dod_areas", confidence: "HIGH" }], note: "農業部農村發展及水土保持署大規模崩塌潛勢區 111–115 年版（data.gov.tw 152081 等 5 筆）；322 面，逐年處數不同（36→94），跨年比較用 lslno_old。" },
    dataClass: "A", source: [
      { kind: "geojson", sourceId: "landslide-dod-areas", url: "./hazards/landslide_dod_areas.geojson" },
      { kind: "geojson", sourceId: "landslide-dod-areas-points", url: "./hazards/landslide_dod_areas.geojson" },
    ],
    legend: "landslideDodAreas", popup: "landslideDodArea", params: { count: 4, kinds: ["select", "select", "slider", "slider"] },
    description: "大規模崩塌潛勢區（依年度版本切換，預設 115 年版；依來源風險等級上色，點開看保全住戶與聚落）",
    topics: ["災害", "崩塌", "大規模崩塌", "保全戶"],
  },
  landslideDodImpact: {
    key: "landslideDodImpact", country: "TW", section: { theme: "災害 Hazard", group: "崩塌與山坡地 Landslide & Slopeland" }, ...layerName({ zh: "大規模崩塌影響範圍", alt: "Landslide Impact Zones" }), expandable: true,
    color: LANDSLIDE_LAYER_COLORS.landslideDodImpact, icon: House,
    upstream: { status: "verified", datasets: [{ datasetId: "landslide_dod_impact", confidence: "HIGH" }], note: "農業部農村發展及水土保持署大規模崩塌影響範圍 111–115 年版（data.gov.tw 159098 等 5 筆）；322 面。" },
    dataClass: "A", source: [
      { kind: "geojson", sourceId: "landslide-dod-impact", url: "./hazards/landslide_dod_impact_20261201.geojson" },
      { kind: "geojson", sourceId: "landslide-dod-impact-points", url: "./hazards/landslide_dod_impact_20261201.geojson" },
    ],
    legend: "landslideDodImpact", popup: "landslideDodImpact", params: { count: 4, kinds: ["select", "select", "slider", "slider"] },
    description: "大規模崩塌影響範圍（與潛勢區共用年度版本選單；點開看保全戶數）",
    topics: ["災害", "崩塌", "大規模崩塌", "保全戶"],
  },
  highwayDisasterHistory: {
    key: "highwayDisasterHistory", country: "TW", section: { theme: "災害 Hazard", group: "崩塌與山坡地 Landslide & Slopeland" }, ...layerName({ zh: "省道歷史災情", alt: "Highway Disaster History" }), expandable: true,
    color: LANDSLIDE_LAYER_COLORS.highwayDisasterHistory, icon: Route,
    upstream: { status: "verified", datasets: [{ datasetId: "highway_disaster_history", confidence: "HIGH" }], note: "交通部公路局道路（橋梁）歷史災情（data.gov.tw 31020）；通報自 2014-01-13 起，最新筆數與日期見圖層資訊卡「資料版本」（無座標者不畫）。2018 年起通報筆數暴增約 10 倍，疑為通報制度改變。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "highway-disaster-history", url: "./hazards/highway_disaster_history.pmtiles", sourceLayer: "highway_disaster_history", minzoom: 5, maxzoom: 12 },
    legend: "highwayDisasterHistory", popup: "highwayDisaster", params: { count: 4, kinds: ["multiSelect", "multiSelect", "slider", "slider"] },
    description: "省道落石、坍方、土石流、預警性封閉等歷史災情點（可依類別與通報年份篩選）；2018 年起筆數暴增約 10 倍疑為通報制度改變，不代表災害增加。",
    topics: ["災害", "崩塌", "落石", "道路"],
  },
  landslideAnnual: {
    key: "landslideAnnual", country: "TW", section: { theme: "災害 Hazard", group: "崩塌與山坡地 Landslide & Slopeland" }, ...layerName({ zh: "年度全島崩塌地", alt: "Annual Landslide Inventory" }), expandable: true,
    color: LANDSLIDE_LAYER_COLORS.landslideAnnual, icon: Layers,
    upstream: { status: "verified", datasets: [{ datasetId: "landslide_annual_swcb", confidence: "HIGH" }, { datasetId: "landslide_annual_swcb_114", confidence: "HIGH" }], note: "農業部農村發展及水土保持署年度全島崩塌地（衛星影像判釋）；2017、2018、2023、2024 四年共 143,511 面在 107MB 合併檔，2025（114 年，data.gov.tw 179093，影像 2025-10～2026-05，42,322 面）是獨立單年檔（landslide_annual_swcb_2025_20261120，不重切合併檔）；2019–2022 未納入、2016 以前為林業署另一口徑未納入；2024 為 V2 版（影像 2024-12～2025-05）。走 S3 deploy-assets/hazards/；z<10 切片會遺漏小面（單年檔 z6 少約 20%）。跨年比較是不同影像期的判釋結果；2025 版沒有縣市欄。" },
    dataClass: "B", source: [
      { kind: "pmtiles", sourceId: "landslide-annual", url: "./hazards/landslide_annual_swcb_20261006.pmtiles", sourceLayer: "landslide_annual", minzoom: 6, maxzoom: 14 },
      { kind: "pmtiles", sourceId: "landslide-annual-points", url: "./hazards/landslide_annual_swcb_20261006_points.pmtiles", sourceLayer: "landslide_annual_points", minzoom: 4, maxzoom: 10 },
      { kind: "pmtiles", sourceId: "landslide-annual-2025", url: "./hazards/landslide_annual_swcb_2025_20261120.pmtiles", sourceLayer: "landslide_annual", minzoom: 6, maxzoom: 14 },
      { kind: "pmtiles", sourceId: "landslide-annual-2025-points", url: "./hazards/landslide_annual_swcb_2025_20261120_points.pmtiles", sourceLayer: "landslide_annual_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "landslideAnnual", popup: "landslideAnnual", params: { count: 5, kinds: ["select", "select", "slider", "palette", "slider"] },
    description: "年度全島崩塌地範圍（只有 2017、2018、2023、2024、2025 五年；放大後顯示）",
    topics: ["災害", "崩塌", "衛星判釋"],
  },

  // ══════════ atlas 批次 2026-10（26 層點／線／面；資料 scripts/preprocess/build-atlas-public.py）══════════
  indigenousTribes: {
    key: "indigenousTribes", country: "TW", section: { theme: "原民與農村 Indigenous & Rural", group: "原住民族 Indigenous Peoples" }, ...layerName({ zh: "原住民族部落", alt: "Indigenous Tribes" }), expandable: true,
    color: ATLAS_LAYER_COLORS.indigenousTribes, icon: Tent,
    upstream: { status: "verified", datasets: [{ datasetId: "indigenous_tribes", confidence: "HIGH" }], note: "原民會部落位置 GIS 點位表（data.gov.tw 156632，2022-07）比對現行核定部落（7093，2026-09）；735 點，13 點不在現行核定名單（灰色），另 13 個核定部落無點位未上圖。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "indigenous-tribes", url: "./indigenous_rural/indigenous_tribes.geojson" },
    legend: "indigenousTribes", popup: "indigenousTribes", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "原住民族部落點位，依族別上色；灰點為不在現行核定名單的部落。",
    topics: ["原住民族", "部落", "族別"],
  },
  indigenousIsolationRisk: {
    key: "indigenousIsolationRisk", country: "TW", section: { theme: "原民與農村 Indigenous & Rural", group: "原住民族 Indigenous Peoples" }, ...layerName({ zh: "原鄉易成孤島地區", alt: "Indigenous Isolation-risk Areas" }), expandable: true,
    color: ATLAS_LAYER_COLORS.indigenousIsolationRisk, icon: Mountain,
    upstream: { status: "verified", datasets: [{ datasetId: "indigenous_isolation_risk_areas", confidence: "HIGH" }], note: "原民會原住民族地區易成孤島地區清冊（data.gov.tw 170259，114 年度）；168 點為地區代表中心點，3 點以村里代表點代替。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "indigenous-isolation-risk", url: "./indigenous_rural/indigenous_isolation_risk_areas.geojson" },
    legend: "indigenousIsolationRisk", popup: "indigenousIsolationRisk", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "颱風豪雨時可能因土石流、淹水或道路中斷而成孤島的原鄉地區（點為代表中心點，依成因上色）。",
    topics: ["原住民族", "孤島", "防災", "土石流"],
  },
  // ── 文化、觀光、原民補強 G35（2026-10-31）：analytics → build-g35-culture-public.py → public/indigenous_rural/ ──
  indigenousRegions: {
    key: "indigenousRegions", country: "TW", section: { theme: "原民與農村 Indigenous & Rural", group: "原住民族 Indigenous Peoples" }, ...layerName({ zh: "原住民族地區（55 鄉鎮）", alt: "Indigenous Regions (55 Townships)" }), expandable: true,
    color: ATLAS_LAYER_COLORS.indigenousRegions, icon: LandPlot,
    upstream: { status: "verified", datasets: [{ datasetId: "indigenous_townships_55", confidence: "HIGH" }], note: "原民會原住民族地區 55 個鄉（鎮、市、區）（data.gov.tw 163124，政府資料開放授權條款第 1 版）；範圍套內政部鄉鎮界 TOWN_MOI_1140318。" },
    dataClass: "A", source: [
      { kind: "geojson", sourceId: "indigenous-regions", url: "./indigenous_rural/indigenous_regions_55.geojson" },
      { kind: "geojson", sourceId: "indigenous-regions-points", url: "./indigenous_rural/indigenous_regions_55.geojson" },
    ],
    legend: "indigenousRegions", popup: "indigenousRegions", params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "原民會公告的 55 個原住民族地區（鄉鎮市區）範圍；範圍是鄉鎮界，不是法定邊界判定。",
    topics: ["原住民族", "原住民族地區", "鄉鎮"],
  },
  indigenousLanguageDialects: {
    key: "indigenousLanguageDialects", country: "TW", section: { theme: "原民與農村 Indigenous & Rural", group: "原住民族 Indigenous Peoples" }, ...layerName({ zh: "族語方言分布", alt: "Indigenous Language Dialects" }), expandable: true,
    color: ATLAS_LAYER_COLORS.indigenousLanguageDialects, icon: Languages,
    upstream: { status: "verified", datasets: [{ datasetId: "indigenous_language_dialects", confidence: "HIGH" }], note: "原民會原住民族語言方言別分布參考表（data.gov.tw 164237，2023-07）：16 族 42 方言、133 列（方言×鄉鎮），併成 59 個鄉鎮面；舊代碼桃園縣復興鄉 10003130 對到現行 68000130。" },
    dataClass: "A", source: [
      { kind: "geojson", sourceId: "indigenous-language-dialects", url: "./indigenous_rural/indigenous_language_dialects.geojson" },
      { kind: "geojson", sourceId: "indigenous-language-dialects-points", url: "./indigenous_rural/indigenous_language_dialects.geojson" },
    ],
    legend: "indigenousLanguageDialects", popup: "indigenousLanguageDialects", params: { count: 4, kinds: ["select", "multiSelect", "slider", "slider"] },
    description: "16 族 42 種族語方言分布在哪些鄉鎮（依族別上色，兩族以上塗灰；村里名單在彈窗）；語言推廣參考表，不是使用人口調查。",
    topics: ["原住民族", "族語", "方言", "語言"],
  },
  hakkaCulturalZones: {
    key: "hakkaCulturalZones", country: "TW", section: { theme: "原民與農村 Indigenous & Rural", group: "客家 Hakka" }, ...layerName({ zh: "客家文化重點發展區", alt: "Hakka Cultural Development Zones" }), expandable: true,
    color: ATLAS_LAYER_COLORS.hakkaCulturalZones, icon: Landmark,
    upstream: { status: "verified", datasets: [{ datasetId: "hakka_cultural_zones", confidence: "HIGH" }], note: "客委會客家文化重點發展區（data.gov.tw 162466）70 個鄉鎮市區；範圍套內政部鄉鎮界 TOWN_MOI_1140318。" },
    dataClass: "A", source: [
      { kind: "geojson", sourceId: "hakka-cultural-zones", url: "./indigenous_rural/hakka_cultural_zones.geojson" },
      { kind: "geojson", sourceId: "hakka-cultural-zones-points", url: "./indigenous_rural/hakka_cultural_zones.geojson" },
    ],
    legend: "hakkaCulturalZones", popup: "hakkaCulturalZones", params: { count: 4, kinds: ["select", "multiSelect", "slider", "slider"] },
    description: "客委會公告的 70 個客家文化重點發展區（客家人口比率三分之一以上的鄉鎮市區），依客語腔調上色。",
    topics: ["客家", "客語", "文化", "鄉鎮"],
  },
  agriRuralCommunityVillages: {
    key: "agriRuralCommunityVillages", country: "TW", section: { theme: "原民與農村 Indigenous & Rural", group: "農村 Rural" }, ...layerName({ zh: "農村社區分類（村里）", alt: "Rural Community Villages" }), expandable: true,
    color: ATLAS_LAYER_COLORS.agriRuralCommunityVillages, icon: Sprout,
    upstream: { status: "verified", datasets: [{ datasetId: "rural_community_villages", confidence: "HIGH" }], note: "農業部農村發展及水土保持署 農村社區分類（平地／丘陵／高山，4,271 村里面）；PMTiles z7–12 逐 zoom 4,271 面完整。" },
    dataClass: "B", source: [
      { kind: "pmtiles", sourceId: "agri-rural-community-villages", url: "./indigenous_rural/rural_community_villages.pmtiles", sourceLayer: "rural_community_villages", minzoom: 7, maxzoom: 12 },
      { kind: "pmtiles", sourceId: "agri-rural-community-villages-points", url: "./indigenous_rural/rural_community_villages_points.pmtiles", sourceLayer: "rural_community_villages_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "agriRuralCommunityVillages", popup: "agriRuralCommunityVillages", params: { count: 4, kinds: ["select", "multiSelect", "slider", "slider"] },
    description: "依村里分平地、丘陵、高山三類農村社區（放大後顯示）。",
    topics: ["農村", "農村社區", "村里"],
  },
  traLevelCrossings: {
    key: "traLevelCrossings", country: "TW", section: { theme: "交通 Move", group: "道路設施 Road Facilities" }, ...layerName({ zh: "臺鐵平交道", alt: "TRA Level Crossings" }), expandable: true,
    color: ATLAS_LAYER_COLORS.traLevelCrossings, icon: TrainTrack,
    upstream: { status: "verified", datasets: [{ datasetId: "tra_level_crossings", confidence: "MED" }], processing: "analytics transportation/tra_level_crossings 11970：臺鐵 data.gov.tw 11970（2024-08-26）801 處；來源座標 415、OSM 同縣市同名節點補位 25，361 處無座標未上圖；改制前縣市名改為今日縣市", note: "清單可能仍列已廢除者（46 處離最近 OSM 平交道 >200 m，未查證）；補位 © OpenStreetMap contributors（ODbL）。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "tra-level-crossings", url: "./rail/tra_level_crossings_11970.pmtiles", sourceLayer: "tra_level_crossings", minzoom: 6, maxzoom: 14 },
    legend: "traLevelCrossings", popup: "traLevelCrossings", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "臺鐵公開的平交道 440 處（來源 801 處，361 處無座標未上圖），依平交道分類著色。",
    topics: ["鐵路", "臺鐵", "平交道", "交通安全"],
  },
  provincialRoadSigns: {
    key: "provincialRoadSigns", country: "TW", section: { theme: "交通 Move", group: "道路設施 Road Facilities" }, ...layerName({ zh: "省道交通標誌", alt: "Provincial Road Signs" }), expandable: true,
    color: ATLAS_LAYER_COLORS.provincialRoadSigns, icon: Construction,
    upstream: { status: "verified", datasets: [{ datasetId: "provincial_road_signs", confidence: "HIGH" }], note: "交通部公路局 省道標誌清查（data.gov.tw 146233 等 9 筆）；22,522 點，9 類（速限、測速取締、限高、限重、彎路、險坡、行人、兒童、交流道名稱）。PMTiles z9–14 逐 zoom 完整。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "provincial-road-signs", url: "./geo/provincial_road_signs_v2.pmtiles", sourceLayer: "provincial_road_signs", minzoom: 7, maxzoom: 14 },
    legend: "provincialRoadSigns", popup: "provincialRoadSigns", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "省道速限、測速取締、限高限重等標誌位置（放大後顯示點位，較低縮放以熱區顯示）。",
    topics: ["交通", "省道", "標誌", "速限", "限高"],
  },
  provincialRoadMileposts: {
    key: "provincialRoadMileposts", country: "TW", section: { theme: "交通 Move", group: "道路設施 Road Facilities" }, ...layerName({ zh: "省道里程牌", alt: "Provincial Road Mileposts" }), expandable: true,
    color: ATLAS_LAYER_COLORS.provincialRoadMileposts, icon: Milestone,
    upstream: { status: "verified", datasets: [{ datasetId: "provincial_road_mileposts", confidence: "HIGH" }], note: "交通部公路局 省道里程牌（data.gov.tw 7040）；30,098 點，PMTiles z11–14 逐 zoom 完整。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "provincial-road-mileposts", url: "./geo/provincial_road_mileposts_v2.pmtiles", sourceLayer: "provincial_road_mileposts", minzoom: 7, maxzoom: 14 },
    legend: "provincialRoadMileposts", popup: "provincialRoadMileposts", params: { count: 3, kinds: ["palette", "slider", "slider"] },
    description: "省道里程牌（線性參考用，放大後顯示）。",
    topics: ["交通", "省道", "里程"],
  },
  freewayTrafficSigns: {
    key: "freewayTrafficSigns", country: "TW", section: { theme: "交通 Move", group: "道路設施 Road Facilities" }, ...layerName({ zh: "國道交通標誌", alt: "Freeway Traffic Signs" }), expandable: true,
    color: ATLAS_LAYER_COLORS.freewayTrafficSigns, icon: Signpost,
    upstream: { status: "verified", datasets: [{ datasetId: "freeway_traffic_signs", confidence: "HIGH" }], note: "交通部高速公路局 交通標誌（data.gov.tw 98447）；51,405 點，約 1／4 來源未給標誌代碼名稱。PMTiles z10–14 逐 zoom 完整。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "freeway-traffic-signs", url: "./geo/freeway_traffic_signs_v2.pmtiles", sourceLayer: "freeway_traffic_signs", minzoom: 7, maxzoom: 14 },
    legend: "freewayTrafficSigns", popup: "freewayTrafficSigns", params: { count: 4, kinds: ["palette", "multiSelect", "slider", "slider"] },
    description: "國道里程牌與各類交通標誌（放大後顯示）。",
    topics: ["交通", "國道", "標誌", "里程"],
  },
  freewayInterchanges: {
    key: "freewayInterchanges", country: "TW", section: { theme: "交通 Move", group: "道路設施 Road Facilities" }, ...layerName({ zh: "國道交流道", alt: "Freeway Interchanges" }), expandable: true,
    color: ATLAS_LAYER_COLORS.freewayInterchanges, icon: Route,
    upstream: { status: "verified", datasets: [{ datasetId: "freeway_interchanges", confidence: "HIGH" }], note: "交通部高速公路局 國道交流道（data.gov.tw 166496）；207 點。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "freeway-interchanges", url: "./geo/freeway_interchanges.geojson" },
    legend: "freewayInterchanges", popup: "freewayInterchanges", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "國道交流道、系統交流道與路線端點。",
    topics: ["交通", "國道", "交流道"],
  },
  freewayEcoSensitive: {
    key: "freewayEcoSensitive", country: "TW", section: { theme: "自然保育 Conservation", group: "綠網與生態 Ecological Networks" }, ...layerName({ zh: "國道生態敏感路段", alt: "Freeway Eco-sensitive Sections" }), expandable: true,
    color: ATLAS_LAYER_COLORS.freewayEcoSensitive, icon: Sprout,
    upstream: { status: "verified", datasets: [{ datasetId: "freeway_eco_sensitive_sections", confidence: "HIGH" }], note: "交通部高速公路局 國道生態敏感路段（data.gov.tw 31290）；200 面，敏感等級 1–3 為來源分級（方向未說明）。" },
    dataClass: "A", source: [
      { kind: "geojson", sourceId: "freeway-eco-sensitive", url: "./geo/freeway_eco_sensitive_sections.geojson" },
      { kind: "geojson", sourceId: "freeway-eco-sensitive-points", url: "./geo/freeway_eco_sensitive_sections.geojson" },
    ],
    legend: "freewayEcoSensitive", popup: "freewayEcoSensitive", params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "國道沿線生態敏感路段範圍（同色深淺表示來源敏感等級）。",
    topics: ["交通", "國道", "生態"],
  },
  provincialRoadMonitored: {
    key: "provincialRoadMonitored", country: "TW", section: { theme: "交通 Move", group: "道路設施 Road Facilities" }, ...layerName({ zh: "省道防救災監控路段", alt: "Provincial Road Monitored Sections" }), expandable: true,
    color: ATLAS_LAYER_COLORS.provincialRoadMonitored, icon: TrafficCone,
    upstream: { status: "verified", datasets: [{ datasetId: "provincial_road_monitored_sections", confidence: "HIGH" }], note: "交通部公路局 省道防救災監控路段（data.gov.tw 16193 等 4 筆）；110 筆（102 線、8 點只有起點座標）。PMTiles z8–12 逐 zoom 完整（z5–7 極短路段會退化，故 z8 起）。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "provincial-road-monitored", url: "./geo/provincial_road_monitored_sections_v2.pmtiles", sourceLayer: "provincial_road_monitored_sections", minzoom: 7, maxzoom: 12 },
    legend: "provincialRoadMonitored", popup: "provincialRoadMonitored", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "省道一級／二級監控路段、監控橋梁與易淹水土石流路段，點開看雨量站與封路門檻。",
    topics: ["交通", "省道", "防災", "封路", "雨量"],
  },
  provincialRoadEmergencyBays: {
    key: "provincialRoadEmergencyBays", country: "TW", section: { theme: "交通 Move", group: "道路設施 Road Facilities" }, ...layerName({ zh: "省道緊急避車彎", alt: "Provincial Road Emergency Bays" }), expandable: true,
    color: ATLAS_LAYER_COLORS.provincialRoadEmergencyBays, icon: MapPin,
    upstream: { status: "verified", datasets: [{ datasetId: "provincial_road_emergency_bays", confidence: "HIGH" }], note: "交通部公路局 省道緊急避車彎（data.gov.tw 99940，112–113 年清單）；47 筆（34 點、13 線）。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "provincial-road-emergency-bays", url: "./geo/provincial_road_emergency_bays.geojson" },
    legend: "provincialRoadEmergencyBays", popup: "provincialRoadEmergencyBays", params: { count: 2, kinds: ["slider", "slider"] },
    description: "省道山區路段的緊急避車彎（淡紫為只出現在舊年度清單）。",
    topics: ["交通", "省道", "避車彎"],
  },
  floodDisasterPointsNcdr: {
    key: "floodDisasterPointsNcdr", country: "TW", section: { theme: "災害 Hazard", group: "淹水 Flooding" }, ...layerName({ zh: "淹水災點（NCDR）", alt: "Flood Disaster Points" }), expandable: true,
    color: ATLAS_LAYER_COLORS.floodDisasterPointsNcdr, icon: CloudRain,
    upstream: { status: "verified", datasets: [{ datasetId: "flood_disaster_points_ncdr", confidence: "HIGH" }], note: "國家災害防救科技中心 淹水災點（2021–2025，8,646 點，只到年）；2023 年覆蓋不足，筆數是通報列數。PMTiles z5–12 逐 zoom 完整。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "flood-disaster-points-ncdr", url: "./hazards/flood_disaster_points_ncdr.pmtiles", sourceLayer: "flood_disaster_points_ncdr", minzoom: 5, maxzoom: 12 },
    legend: "floodDisasterPointsNcdr", popup: "floodDisasterPointsNcdr", params: { count: 4, kinds: ["multiSelect", "multiSelect", "slider", "slider"] },
    description: "歷年淹水災點，依情資來源上色、可依事件年篩選；只到年，不是淹水次數。",
    topics: ["災害", "淹水", "災點"],
  },
  taipeiWaterloggingHistory: {
    key: "taipeiWaterloggingHistory", country: "TW", section: { theme: "災害 Hazard", group: "淹水 Flooding" }, ...layerName({ zh: "臺北市歷年積水範圍", alt: "Taipei Waterlogging History" }), expandable: true,
    color: ATLAS_LAYER_COLORS.taipeiWaterloggingHistory, icon: Droplets,
    upstream: { status: "verified", datasets: [{ datasetId: "taipei_waterlogging_history", confidence: "HIGH" }], note: "臺北市政府工務局水利工程處 歷年積水範圍（data.gov.tw 143898）；739 面，深度單位依值域推定為公分。" },
    dataClass: "A", source: [
      { kind: "geojson", sourceId: "taipei-waterlogging-history", url: "./hazards/taipei_waterlogging_history.geojson" },
      { kind: "geojson", sourceId: "taipei-waterlogging-history-points", url: "./hazards/taipei_waterlogging_history.geojson" },
    ],
    legend: "taipeiWaterloggingHistory", popup: "taipeiWaterloggingHistory", params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "臺北市歷年積水範圍，點開看日期、地點與積水深度。",
    topics: ["災害", "淹水", "積水", "臺北"],
  },
  swcbDisasterPhotoPoints: {
    key: "swcbDisasterPhotoPoints", country: "TW", section: { theme: "災害 Hazard", group: "崩塌與山坡地 Landslide & Slopeland" }, ...layerName({ zh: "土砂災害照片點位", alt: "Sediment Disaster Photo Points" }), expandable: true,
    color: ATLAS_LAYER_COLORS.swcbDisasterPhotoPoints, icon: Camera,
    upstream: { status: "verified", datasets: [{ datasetId: "swcb_disaster_photo_points", confidence: "HIGH" }], note: "農業部農村發展及水土保持署 土砂災害照片（data.gov.tw 138000、174226）；34,419 點，只放照片連結不嵌影像。PMTiles z5–12 逐 zoom 完整。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "swcb-disaster-photo-points", url: "./hazards/swcb_disaster_photo_points_v2_lt2.pmtiles", sourceLayer: "swcb_disaster_photo_points", minzoom: 5, maxzoom: 12 },
    legend: "swcbDisasterPhotoPoints", popup: "swcbDisasterPhotoPoints", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "水保署土砂災害事件照片與媒體報導的拍攝點，點開看事件、日期與照片連結。",
    topics: ["災害", "崩塌", "土石流", "照片"],
  },
  cetaceanStrandings: {
    key: "cetaceanStrandings", country: "TW", section: { theme: "海洋 Marine", group: "擱淺 Strandings" }, ...layerName({ zh: "鯨豚擱淺", alt: "Cetacean Strandings" }), expandable: true,
    color: ATLAS_LAYER_COLORS.cetaceanStrandings, icon: Fish,
    upstream: { status: "verified", datasets: [{ datasetId: "cetacean_strandings", confidence: "HIGH" }], note: "海洋保育署 MARN 鯨豚擱淺（data.gov.tw 157624，2020–2026-06）；1,019 事件中 936 有座標上圖，6 點座標與通報縣市不一致（橘色）。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "cetacean-strandings", url: "./marine/cetacean_strandings.geojson" },
    legend: "cetaceanStrandings", popup: "cetaceanStrandings", params: { count: 4, kinds: ["multiSelect", "multiSelect", "slider", "slider"] },
    description: "鯨豚擱淺事件，依死亡／活體上色；橘點為座標與縣市不一致的疑誤點。",
    topics: ["海洋", "鯨豚", "擱淺", "海豚"],
  },
  seaTurtleStrandings: {
    key: "seaTurtleStrandings", country: "TW", section: { theme: "海洋 Marine", group: "擱淺 Strandings" }, ...layerName({ zh: "海龜擱淺", alt: "Sea Turtle Strandings" }), expandable: true,
    color: ATLAS_LAYER_COLORS.seaTurtleStrandings, icon: Turtle,
    upstream: { status: "verified", datasets: [{ datasetId: "sea_turtle_strandings", confidence: "HIGH" }], note: "海洋保育署 MARN 海龜擱淺（2020–2026-06）；2,262 事件中 1,719 有座標上圖（約 24% 無座標），1 點座標與通報縣市不一致（橘色）。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "sea-turtle-strandings", url: "./marine/sea_turtle_strandings.geojson" },
    legend: "seaTurtleStrandings", popup: "seaTurtleStrandings", params: { count: 4, kinds: ["multiSelect", "multiSelect", "slider", "slider"] },
    description: "海龜擱淺事件，依物種上色；約 24% 事件無座標未上圖。",
    topics: ["海洋", "海龜", "擱淺"],
  },
  beachWaterQuality: {
    key: "beachWaterQuality", country: "TW", section: { theme: "海洋 Marine", group: "海域環境 Marine Environment" }, ...layerName({ zh: "海水浴場水質", alt: "Beach Water Quality" }), expandable: true,
    color: ATLAS_LAYER_COLORS.beachWaterQuality, icon: Waves,
    upstream: { status: "verified", datasets: [{ datasetId: "beach_water_quality", confidence: "HIGH" }], note: "環境部 海水浴場水質監測（20 站，2019–2024 游泳季）；顏色為最近一次採樣等級。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "beach-water-quality", url: "./marine/beach_water_quality.geojson" },
    legend: "beachWaterQuality", popup: "beachWaterQuality", params: { count: 2, kinds: ["slider", "slider"] },
    description: "海水浴場最近一次水質等級（優良／普通／不宜親水），只在游泳季採樣。",
    topics: ["海洋", "水質", "海水浴場"],
  },
  marineMicroplastics: {
    key: "marineMicroplastics", country: "TW", section: { theme: "海洋 Marine", group: "海域環境 Marine Environment" }, ...layerName({ zh: "海洋微塑膠調查站", alt: "Marine Microplastics Survey" }), expandable: true,
    color: ATLAS_LAYER_COLORS.marineMicroplastics, icon: FlaskConical,
    upstream: { status: "verified", datasets: [{ datasetId: "marine_microplastics_survey", confidence: "HIGH" }], note: "海洋委員會 海洋微塑膠調查（25 站，2021-04～2023-11）；站位為各航次座標平均，2 站航次位置差 >1 km 需複核。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "marine-microplastics", url: "./marine/marine_microplastics_stations.geojson" },
    legend: "marineMicroplastics", popup: "marineMicroplastics", params: { count: 2, kinds: ["slider", "slider"] },
    description: "海洋微塑膠調查站，顏色是表層平均總濃度（個／m³）。",
    topics: ["海洋", "微塑膠", "污染"],
  },
  marinePollutionIncidents: {
    key: "marinePollutionIncidents", country: "TW", section: { theme: "海洋 Marine", group: "海域環境 Marine Environment" }, ...layerName({ zh: "海洋污染事件", alt: "Marine Pollution Incidents" }), expandable: true,
    color: ATLAS_LAYER_COLORS.marinePollutionIncidents, icon: Biohazard,
    upstream: { status: "verified", datasets: [{ datasetId: "marine_pollution_incidents", confidence: "HIGH" }], note: "海洋保育署 海洋污染事件（2003 起）；部分事件上游沒有提供座標（有的填成 (0,0)），這些只算進件數、不畫在地圖上；總件數、上圖件數與沒有座標的件數見圖層資訊卡「資料版本」。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "marine-pollution-incidents", url: "./marine/marine_pollution_incidents.geojson" },
    legend: "marinePollutionIncidents", popup: "marinePollutionIncidents", params: { count: 2, kinds: ["slider", "slider"] },
    description: "海洋污染事件位置，依應變分級上色。",
    topics: ["海洋", "污染", "油污", "應變"],
  },
  namrEdnaSurveySites: {
    key: "namrEdnaSurveySites", country: "TW", section: { theme: "海洋 Marine", group: "調查站網 Survey Sites" }, ...layerName({ zh: "環境 DNA 調查站位", alt: "eDNA Survey Sites" }), expandable: true,
    color: ATLAS_LAYER_COLORS.namrEdnaSurveySites, icon: MapPin,
    upstream: { status: "verified", datasets: [{ datasetId: "namr_edna_survey_sites", confidence: "HIGH" }], note: "國家海洋研究院 環境 DNA 調查站位（119 站，度分秒換算）。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "namr-edna-survey-sites", url: "./marine/namr_edna_survey_sites.geojson" },
    legend: "namrEdnaSurveySites", popup: "namrEdnaSurveySites", params: { count: 2, kinds: ["slider", "slider"] },
    description: "國家海洋研究院環境 DNA 調查站位。",
    topics: ["海洋", "環境DNA", "調查"],
  },
  // ── 海域保護與漁業 G08（2026-10-17）：analytics data/processed/marine → build-atlas-public.py → public/marine/ ──
  natureReserves: {
    key: "natureReserves", country: "TW", section: { theme: "自然保育 Conservation", group: "保護區 Protected Areas" }, ...layerName({ zh: "自然保留區", alt: "Nature Reserves" }), expandable: true,
    color: ATLAS_LAYER_COLORS.natureReserves, icon: TreePine,
    upstream: { status: "verified", datasets: [{ datasetId: "nature_reserves", confidence: "HIGH" }], note: "農業部林業及自然保育署 自然保留區（24 面，全國含陸域）；日期為法定公告日。" },
    dataClass: "A", source: [
      { kind: "geojson", sourceId: "nature-reserves", url: "./marine/nature_reserves.geojson" },
      { kind: "geojson", sourceId: "nature-reserves-points", url: "./marine/nature_reserves.geojson" },
    ],
    legend: "natureReserves", popup: "natureReserves", params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "全國自然保留區範圍（含陸域，不限海域）；僅供參考，不構成法規適用判斷。",
    topics: ["海洋", "保護區", "自然保留區", "保育"],
  },
  wildlifeProtectedAreas: {
    key: "wildlifeProtectedAreas", country: "TW", section: { theme: "自然保育 Conservation", group: "保護區 Protected Areas" }, ...layerName({ zh: "野生動物保護區", alt: "Wildlife Protected Areas" }), expandable: true,
    color: ATLAS_LAYER_COLORS.wildlifeProtectedAreas, icon: Leaf,
    upstream: { status: "verified", datasets: [{ datasetId: "wildlife_protected_areas", confidence: "HIGH" }], note: "農業部林業及自然保育署 野生動物保護區（32 面，同名多面為分區，全國含陸域）。" },
    dataClass: "A", source: [
      { kind: "geojson", sourceId: "wildlife-protected-areas", url: "./marine/wildlife_protected_areas.geojson" },
      { kind: "geojson", sourceId: "wildlife-protected-areas-points", url: "./marine/wildlife_protected_areas.geojson" },
    ],
    legend: "wildlifeProtectedAreas", popup: "wildlifeProtectedAreas", params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "全國野生動物保護區與分區（含陸域，不限海域）；僅供參考，不構成法規適用判斷。",
    topics: ["海洋", "保護區", "野生動物", "保育"],
  },
  iOceanFishing: {
    key: "iOceanFishing", country: "TW", section: { theme: "海洋 Marine", group: "海域保護與漁業 Protected Areas & Fisheries" }, ...layerName({ zh: "iOcean 垂釣回報", alt: "iOcean Recreational Fishing Reports" }), expandable: true,
    color: ATLAS_LAYER_COLORS.iOceanFishing, icon: Fish,
    upstream: { status: "verified", datasets: [{ datasetId: "iocean_fishing_reports", confidence: "MED" }], processing: "analytics marine/iocean_fishing_reports 20260506：海保署 data.gov.tw 157622 公民回報 56,420 筆；z4–9 另做 0.01° 格網彙總點（n_reports、catch_count），z10–14 逐筆；框外 124 筆不上圖", note: "公民回報未經查核；party_size 品質差不顯示；無個資欄位。" },
    dataClass: "B", source: [
      { kind: "pmtiles", sourceId: "iocean-fishing-reports-z4-9", url: "./marine/iocean_fishing_reports_20260506_z4_9.pmtiles", sourceLayer: "iocean_fishing_reports_z4_9", minzoom: 4, maxzoom: 9 },
      { kind: "pmtiles", sourceId: "iocean-fishing-reports", url: "./marine/iocean_fishing_reports_20260506.pmtiles", sourceLayer: "iocean_fishing_reports", minzoom: 10, maxzoom: 14 },
    ],
    legend: "iOceanFishing", popup: "iOceanFishing", params: { count: 4, kinds: ["multiSelect", "palette", "slider", "slider"] },
    description: "民眾在 iOcean 回報的垂釣紀錄 56,420 筆；拉遠看熱區，放大看每筆的釣法與漁獲。",
    topics: ["海洋", "釣魚", "垂釣", "釣點", "公民科學", "海保署"],
  },
  iOceanSightings: {
    key: "iOceanSightings", country: "TW", section: { theme: "海洋 Marine", group: "海域保護與漁業 Protected Areas & Fisheries" }, ...layerName({ zh: "iOcean 海洋生物目擊", alt: "iOcean Marine Wildlife Sightings" }), expandable: true,
    color: ATLAS_LAYER_COLORS.iOceanSightings, icon: Turtle,
    upstream: { status: "verified", datasets: [{ datasetId: "iocean_sightings", confidence: "MED" }], processing: "analytics marine/iocean_sightings 20260506_gen：海保署 data.gov.tw 157621 公民回報 2,135 筆；類群依物種名推定；保育物種（名錄 161739 對上、鯨豚、貝類、珊瑚）1,963 筆座標四捨五入到 0.01°；框外 19 筆不上圖", note: "公民回報未經查核；來源只有回報 UUID，未進成品。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "iocean-sightings", url: "./marine/iocean_sightings_20260506_gen.pmtiles", sourceLayer: "iocean_sightings", minzoom: 4, maxzoom: 14 },
    legend: "iOceanSightings", popup: "iOceanSightings", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "民眾在 iOcean 回報的鯨豚、海龜等海洋生物目擊 2,135 筆；保育物種位置已粗化到約 1 公里。",
    topics: ["海洋", "海洋生物", "鯨豚", "海龜", "目擊", "公民科學", "海保署"],
  },
  openFishingLocations: {
    key: "openFishingLocations", country: "TW", section: { theme: "海洋 Marine", group: "海域保護與漁業 Protected Areas & Fisheries" }, ...layerName({ zh: "開放捕魚點", alt: "Open Fishing Locations" }), expandable: true,
    color: ATLAS_LAYER_COLORS.openFishingLocations, icon: Fish,
    upstream: { status: "verified", datasets: [{ datasetId: "open_fishing_locations", confidence: "HIGH" }], note: "海洋委員會海洋保育署 開放捕魚點位（155 點，資源更新 2026-07-22）；點位不是範圍。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "open-fishing-locations", url: "./marine/open_fishing_locations.geojson" },
    legend: "openFishingLocations", popup: "openFishingLocations", params: { count: 2, kinds: ["slider", "slider"] },
    description: "海洋保育署公布的開放捕魚點位；點位不代表可進入或安全。",
    topics: ["海洋", "釣魚", "釣點", "開放捕魚"],
  },
  // ── 海洋保育補接 G33（2026-10-29）：analytics → build-atlas-public.py → public/marine/ ──
  marineWildlifeAreas: {
    key: "marineWildlifeAreas", country: "TW", section: { theme: "自然保育 Conservation", group: "保護區 Protected Areas" }, ...layerName({ zh: "海域野生動物保護區與棲息環境", alt: "Marine Wildlife Habitat & Protected Areas" }), expandable: true,
    color: ATLAS_LAYER_COLORS.marineWildlifeAreas, icon: Waves,
    upstream: { status: "verified", datasets: [{ datasetId: "white_dolphin_habitat", confidence: "HIGH" }], note: "海洋委員會海洋保育署 iocean（data.gov.tw 157562）6 面：中華白海豚重要棲息環境 1 面（野生動物重要棲息環境）＋貓嶼、望安、棉花嶼花瓶嶼、觀新藻礁、馬祖燕鷗 5 個野生動物保護區。官方 GeoJSON 座標是 TWD97 公尺值卻標 CRS84，本層採由 SHP 轉出的正確經緯度成品。" },
    dataClass: "A", source: [
      { kind: "geojson", sourceId: "marine-wildlife-areas", url: "./marine/marine_wildlife_areas.geojson" },
      { kind: "geojson", sourceId: "marine-wildlife-areas-points", url: "./marine/marine_wildlife_areas.geojson" },
    ],
    legend: "marineWildlifeAreas", popup: "marineWildlifeAreas", params: { count: 4, kinds: ["select", "multiSelect", "slider", "slider"] },
    description: "海保署公布的 6 個海域野生動物範圍：中華白海豚重要棲息環境與 5 個野生動物保護區（法定類別不同，分色）；不在「野生動物保護區」圖層內。僅供參考，不構成法規適用判斷。",
    topics: ["海洋", "保護區", "野生動物", "白海豚", "保育"],
  },
  marineEcologicalMonitoringSites: {
    key: "marineEcologicalMonitoringSites", country: "TW", section: { theme: "海洋 Marine", group: "調查站網 Survey Sites" }, ...layerName({ zh: "全海域生態系調查點位", alt: "Marine Ecosystem Survey Sites" }), expandable: true,
    color: ATLAS_LAYER_COLORS.marineEcologicalMonitoringSites, icon: MapPin,
    upstream: { status: "verified", datasets: [{ datasetId: "marine_ecological_monitoring_sites", confidence: "HIGH" }], note: "國家海洋研究院 全海域生態系調查點位（data.gov.tw 171350，54 站；站位清單，不是監測結果）。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "marine-ecological-monitoring-sites", url: "./marine/marine_ecological_monitoring_sites.geojson" },
    legend: "marineEcologicalMonitoringSites", popup: "marineEcologicalMonitoringSites", params: { count: 2, kinds: ["slider", "slider"] },
    description: "國家海洋研究院全海域生態系調查的 54 個站位；站位清單，不是監測結果或目前生態狀況。",
    topics: ["海洋", "生態系", "調查", "珊瑚礁"],
  },
  coastalAreaExtents: {
    key: "coastalAreaExtents", country: "TW", section: { theme: "海洋 Marine", group: "海域保護與漁業 Protected Areas & Fisheries" }, ...layerName({ zh: "海岸地區範圍（111 年版）", alt: "Coastal Area Extents (2022)" }), expandable: true,
    color: ATLAS_LAYER_COLORS.coastalAreaExtents, icon: Waves,
    upstream: { status: "verified", datasets: [{ datasetId: "coastal_area_extents", confidence: "HIGH" }], note: "內政部國家公園署 111 年海岸地區範圍（data.gov.tw 20821，343 面；7 面面積 < 1 m² 的退化面未上圖）。PMTiles z5–12，小島礁依面積延後出現，z12 起 336 面完整。" },
    dataClass: "B", source: [
      { kind: "pmtiles", sourceId: "coastal-area-extents", url: "./marine/coastal_area_extents.pmtiles", sourceLayer: "coastal_area_extents", minzoom: 5, maxzoom: 12 },
      { kind: "pmtiles", sourceId: "coastal-area-extents-points", url: "./marine/coastal_area_extents_points.pmtiles", sourceLayer: "coastal_area_extents_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "coastalAreaExtents", popup: "coastalAreaExtents", params: { count: 4, kinds: ["select", "multiSelect", "slider", "slider"] },
    description: "111 年版海岸地區範圍，分濱海陸地與近岸海域；不是現行海岸線或管制。",
    topics: ["海洋", "海岸", "海岸地區", "近岸海域"],
  },
  artificialReefCenters: {
    key: "artificialReefCenters", country: "TW", section: { theme: "海洋 Marine", group: "海域保護與漁業 Protected Areas & Fisheries" }, ...layerName({ zh: "人工魚礁區（中心位置）", alt: "Artificial Reef Areas (centers)" }), expandable: true,
    color: ATLAS_LAYER_COLORS.artificialReefCenters, icon: Anchor,
    upstream: { status: "verified", datasets: [{ datasetId: "artificial_reef_areas", confidence: "HIGH" }], note: "農業部漁業署 人工魚礁禁漁區（88 處）；依公告座標文字解析的中心位置，非範圍（10 處為頂點平均）。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "artificial-reef-centers", url: "./marine/artificial_reef_areas.geojson" },
    legend: "artificialReefCenters", popup: "artificialReefCenters", params: { count: 2, kinds: ["slider", "slider"] },
    description: "人工魚礁禁漁區的中心位置（非範圍）；範圍規則見彈窗文字。",
    topics: ["海洋", "漁業", "人工魚礁", "禁漁區"],
  },
  protectedReefCenters: {
    key: "protectedReefCenters", country: "TW", section: { theme: "海洋 Marine", group: "海域保護與漁業 Protected Areas & Fisheries" }, ...layerName({ zh: "保護礁區（中心位置）", alt: "Protected Reef Areas (centers)" }), expandable: true,
    color: ATLAS_LAYER_COLORS.protectedReefCenters, icon: Hexagon,
    upstream: { status: "verified", datasets: [{ datasetId: "protected_reef_areas", confidence: "HIGH" }], note: "農業部漁業署 保護礁禁漁區（68 處，67 處有點；1 處來源僅有地名描述未上圖）；中心位置，非範圍。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "protected-reef-centers", url: "./marine/protected_reef_areas.geojson" },
    legend: "protectedReefCenters", popup: "protectedReefCenters", params: { count: 2, kinds: ["slider", "slider"] },
    description: "保護礁禁漁區的中心位置（非範圍，多為 A、B 兩點連線中點）。",
    topics: ["海洋", "漁業", "保護礁", "禁漁區"],
  },
  setNetFishingAreas: {
    key: "setNetFishingAreas", country: "TW", section: { theme: "海洋 Marine", group: "海域保護與漁業 Protected Areas & Fisheries" }, ...layerName({ zh: "定置漁業權區", alt: "Set-net Fishery Right Areas" }), expandable: true,
    color: ATLAS_LAYER_COLORS.setNetFishingAreas, icon: Grid3x3,
    upstream: { status: "verified", datasets: [{ datasetId: "set_net_fishing_areas", confidence: "HIGH" }], note: "農業部漁業署 定置漁業權區（65 面，114-08-05 版；來源 EPSG:3857 已轉經緯度）。授權：漁業署網站著作權聲明，未見開放授權。" },
    dataClass: "A", source: [
      { kind: "geojson", sourceId: "set-net-fishing-areas", url: "./marine/set_net_fishing_areas.geojson" },
      { kind: "geojson", sourceId: "set-net-fishing-areas-points", url: "./marine/set_net_fishing_areas.geojson" },
    ],
    legend: "setNetFishingAreas", popup: "setNetFishingAreas", params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "定置漁業權區範圍（114-08-05 版）；不代表現行許可、可否進入或航行安全。",
    topics: ["海洋", "漁業", "定置網", "漁業權"],
  },
  exclusiveFisheryRightAreas: {
    key: "exclusiveFisheryRightAreas", country: "TW", section: { theme: "海洋 Marine", group: "海域保護與漁業 Protected Areas & Fisheries" }, ...layerName({ zh: "專用漁業權範圍", alt: "Exclusive Fishery Right Areas" }), expandable: true,
    color: ATLAS_LAYER_COLORS.exclusiveFisheryRightAreas, icon: Fish,
    upstream: { status: "catalog_missing", datasets: [], processing: "analytics environment/fishery_rights（19 面，漁業署 SHP 轉檔 2026-02-28）；catalog 文件 environment/fishery_rights.md 缺 frontmatter dataset_id", note: "現存／屆期為來源標記，日期不明；與定置漁業權（setNetFishingAreas）是不同法律類別。舊的 17 個縣市代表點孤兒檔（fishery/exclusive_fishery_rights.geojson）已移除，不是本層。" },
    dataClass: "A", source: [
      { kind: "geojson", sourceId: "exclusive-fishery-right-areas", url: "./marine/exclusive_fishery_right_areas.geojson" },
      { kind: "geojson", sourceId: "exclusive-fishery-right-areas-points", url: "./marine/exclusive_fishery_right_areas.geojson" },
    ],
    legend: "exclusiveFisheryRightAreas", popup: "exclusiveFisheryRightAreas", params: { count: 4, kinds: ["select", "multiSelect", "slider", "slider"] },
    description: "各區漁會專用漁業權水域 19 面（來源標現存 11、屆期 8）；與定置漁業權區是不同類別，不代表現行權利或可否進入。",
    topics: ["海洋", "漁業", "漁業權", "專用漁業權", "漁會"],
  },
  // ── 地層下陷＋海堤 G19（2026-10-17）：analytics data/processed/water_resources → build-land-subsidence-public.py → public/hazards/ ──
  landSubsidenceStations: {
    key: "landSubsidenceStations", country: "TW", section: { theme: "水資源 Water", group: "地層下陷與海堤 Land Subsidence & Seawalls" }, ...layerName({ zh: "地層下陷監測站", alt: "Land Subsidence Monitoring Stations" }), expandable: true,
    color: ATLAS_LAYER_COLORS.landSubsidenceStations, icon: TrendingDown,
    upstream: { status: "verified", datasets: [{ datasetId: "land_subsidence_stations", confidence: "HIGH" }], note: "經濟部水利署 GNSS 測站 42／磁環分層監測井 62／深層水準樁 9（上圖 112；金湖國小上游座標錯不上圖）；popup 趨勢讀靜態快照 /static-rpc/get_land_subsidence_timeseries_<站號 hex>.json（mig 474 RPC 原樣輸出，2026-11-09 起）。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "land-subsidence-stations", url: "./hazards/land_subsidence_stations.geojson" },
    legend: "landSubsidenceStations", popup: "landSubsidenceStations", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "水利署地層下陷監測站（GNSS、磁環分層監測井、深層水準樁）；點開看長期趨勢。單站量測不代表整個地區。",
    topics: ["地層下陷", "水資源", "地下水", "GNSS", "監測站"],
  },
  landSubsidenceCumulative: {
    key: "landSubsidenceCumulative", country: "TW", section: { theme: "水資源 Water", group: "地層下陷與海堤 Land Subsidence & Seawalls" }, ...layerName({ zh: "累積下陷量等值線", alt: "Cumulative Subsidence Contours" }), expandable: true,
    color: ATLAS_LAYER_COLORS.landSubsidenceCumulative, icon: Spline,
    upstream: { status: "verified", datasets: [{ datasetId: "land_subsidence_contours", confidence: "HIGH" }], note: "經濟部水利署 累積下陷量等值線（data.gov.tw 58361）507 條；預設各縣市最新期 125 條。PMTiles z5–13，z9 起 696 條完整。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "land-subsidence-contours", url: "./hazards/land_subsidence_contours.pmtiles", sourceLayer: "contours", minzoom: 5, maxzoom: 13 },
    legend: "landSubsidenceCumulative", popup: "landSubsidenceCumulative", params: { count: 2, kinds: ["select", "slider"] },
    description: "各縣市累積地層下陷量等值線（mm，負值＝下陷），可切換期別。",
    topics: ["地層下陷", "等值線", "累積下陷量", "水資源"],
  },
  landSubsidenceRate: {
    key: "landSubsidenceRate", country: "TW", section: { theme: "水資源 Water", group: "地層下陷與海堤 Land Subsidence & Seawalls" }, ...layerName({ zh: "平均下陷速率等值線", alt: "Subsidence Rate Contours" }), expandable: true,
    color: ATLAS_LAYER_COLORS.landSubsidenceRate, icon: Spline,
    upstream: { status: "verified", datasets: [{ datasetId: "land_subsidence_contours", confidence: "HIGH" }], note: "經濟部水利署 平均下陷速率等值線（data.gov.tw 58362）189 條；預設各縣市最新期 41 條。缺 2015–2017、2018–2019 全台圖。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "land-subsidence-contours", url: "./hazards/land_subsidence_contours.pmtiles", sourceLayer: "contours", minzoom: 5, maxzoom: 13 },
    legend: "landSubsidenceRate", popup: "landSubsidenceRate", params: { count: 2, kinds: ["select", "slider"] },
    description: "各縣市平均地層下陷速率等值線（cm/年，負值＝下陷），可切換期別。",
    topics: ["地層下陷", "等值線", "下陷速率", "水資源"],
  },
  seawallZones: {
    key: "seawallZones", country: "TW", section: { theme: "水資源 Water", group: "地層下陷與海堤 Land Subsidence & Seawalls" }, ...layerName({ zh: "一般性海堤區域", alt: "Seawall Zones" }), expandable: true,
    color: ATLAS_LAYER_COLORS.seawallZones, icon: BrickWall,
    upstream: { status: "verified", datasets: [{ datasetId: "seawall_zones_wra", confidence: "HIGH" }], note: "經濟部水利署 一般性海堤區域（data.gov.tw 129277）239 面，上游建置 2024-06-12；管理單位統一為第N河川分署。" },
    dataClass: "A", source: [
      { kind: "geojson", sourceId: "seawall-zones", url: "./hazards/seawall_zones.geojson" },
      { kind: "geojson", sourceId: "seawall-zones-points", url: "./hazards/seawall_zones.geojson" },
    ],
    legend: "seawallZones", popup: "seawallZones", params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "水利署一般性海堤區域範圍（海堤名、海岸段、管理分署）。",
    topics: ["海堤", "海岸", "水資源", "防洪"],
  },
  // ── 文化幣藝文消費點 G23（2026-10-24）：analytics data/processed/culture/culture_coin_venues_moc → build-atlas-public.py → public/culture/ ──
  cultureCoinVenues: {
    key: "cultureCoinVenues", country: "TW", section: { theme: "文化 Culture", group: "藝文消費 Culture Coin" }, ...layerName({ zh: "文化幣藝文消費點", alt: "Culture Coin Venues" }), expandable: true,
    color: ATLAS_LAYER_COLORS.cultureCoinVenues, icon: Ticket,
    upstream: { status: "verified", datasets: [{ datasetId: "culture_coin_venues_moc", confidence: "HIGH" }], note: "文化部 文化幣藝文消費點（data.gov.tw 177601）店家 4,264 處，資料下載日 2026-10-24；342 處來源 (0,0) 依地址回補；不含街頭藝人 550 筆。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "culture-coin-venues", url: "./culture/culture_coin_venues.geojson" },
    legend: "cultureCoinVenues", popup: "cultureCoinVenues", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "可使用文化幣的書店、電影院、表演場域、博物館、文資場域、唱片行／樂器行與文創工藝店（依類別著色）。",
    topics: ["文化", "文化幣", "書店", "電影院", "藝文"],
  },
  // ── 原民會文化健康站 G20（2026-10-24）：analytics data/processed/welfare/cultural_health_stations_cip → build-atlas-public.py → public/welfare/ ──
  // ── 國營事業與國有資產 G16（2026-10-24）：analytics socioeconomic/state_assets 07_export_points → build-atlas-public.py → public/state_assets/ ──
  twcServiceOffices: {
    key: "twcServiceOffices", country: "TW", section: { theme: "水資源 Water", group: "自來水（台水）" }, ...layerName({ zh: "台水廠所", alt: "TWC Offices" }), expandable: true,
    color: ATLAS_LAYER_COLORS.twcServiceOffices, icon: Building2,
    upstream: { status: "verified", datasets: [{ datasetId: "twc_service_offices", confidence: "HIGH" }], note: "台灣自來水公司 各區處廠所地址及座標（data.gov.tw 86110，metadata 2024-11-22）137 個單位；16 個與其他單位同址。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "twc-service-offices", url: "./state_assets/twc_service_offices.geojson" },
    legend: "twcServiceOffices", popup: "twcServiceOffices", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "台灣自來水公司總管理處、區管理處、營運所、服務所與給水廠等單位位置（辦公處所，不是淨水設施本身）。",
    topics: ["自來水", "台水", "國營事業", "服務所", "營運所"],
  },
  twcWaterFacilities: {
    key: "twcWaterFacilities", country: "TW", section: { theme: "水資源 Water", group: "自來水（台水）" }, ...layerName({ zh: "台水淨水設施", alt: "TWC Water Facilities" }), expandable: true,
    color: ATLAS_LAYER_COLORS.twcWaterFacilities, icon: Droplets,
    upstream: { status: "verified", datasets: [{ datasetId: "twc_water_facilities", confidence: "HIGH" }], note: "台灣自來水公司 供水轄區資訊（淨水場、水井、海淡廠；data.gov.tw 36602，metadata 2024-08-22）487 列、486 有座標；19 列連結大型淨水場 17 座（設計出水量）。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "twc-water-facilities", url: "./state_assets/twc_water_facilities.geojson" },
    legend: "twcWaterFacilities", popup: "twcWaterFacilities", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "台水淨水場、水井、海水淡化廠與取水站，含供水轄區與原水來源；大型淨水場附設計出水量。",
    topics: ["自來水", "台水", "淨水場", "水井", "海水淡化", "國營事業"],
  },
  taisugarSugarMills: {
    key: "taisugarSugarMills", country: "TW", section: { theme: "工商登記 Business Registry", group: "國營事業" }, ...layerName({ zh: "台糖糖廠據點", alt: "Taisugar Sugar Mills" }), expandable: true,
    color: ATLAS_LAYER_COLORS.taisugarSugarMills, icon: Factory,
    upstream: { status: "verified", datasets: [{ datasetId: "taisugar_sugar_mills", confidence: "HIGH" }], note: "台灣糖業公司 各糖廠據點（data.gov.tw 41592，metadata 2024-08-14）14 處；南靖改用地址定位。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "taisugar-sugar-mills", url: "./state_assets/taisugar_sugar_mills.geojson" },
    legend: "taisugarSugarMills", popup: "taisugarSugarMills", params: { count: 2, kinds: ["slider", "slider"] },
    description: "台糖各糖廠據點與園區看點（據點位置，不是台糖土地範圍）。",
    topics: ["台糖", "糖廠", "國營事業", "觀光工廠"],
  },
  statePropertyTenderListings: {
    key: "statePropertyTenderListings", country: "TW", section: { theme: "房地產 Real Estate", group: "國有財產標售" }, ...layerName({ zh: "國有財產待標售標的", alt: "State Property for Tender" }), expandable: true,
    color: ATLAS_LAYER_COLORS.statePropertyTenderListings, icon: Gavel,
    upstream: { status: "verified", datasets: [{ datasetId: "state_property_tender_listings", confidence: "HIGH" }], note: "財政部國有財產署 國有非公用土地／房地未標脫資訊（data.gov.tw 9659、13152）2026-10-24 快照 955 筆、947 有座標；土地依地號宗地中心、房地依門牌定位。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "state-property-tender-listings", url: "./state_assets/state_property_tender_listings.geojson" },
    legend: "statePropertyTenderListings", popup: "statePropertyTenderListings", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "國有財產署公告待標售（未標脫）的國有土地與房地，含標號、標售日、面積、使用分區、公告現值與定位精度（半動態快照）。",
    topics: ["國有財產", "標售", "國有地", "不動產", "國產署"],
  },
  atmSitesFisc: {
    key: "atmSitesFisc", country: "TW", section: { theme: "基礎建設 Infrastructure", group: "金融據點" }, ...layerName({ zh: "ATM 裝設點（財金公司名冊）", alt: "ATM Sites (FISC Roster)" }), expandable: true,
    color: ATLAS_LAYER_COLORS.atmSitesFisc, icon: CreditCard,
    upstream: { status: "verified", datasets: [{ datasetId: "atm_sites_fisc", confidence: "HIGH" }], note: "財金資訊公司 金融機構 ATM 位置查詢一覽表（data.gov.tw 24333）名冊快照 2026-10-24：27,412 裝設點、27,390 有座標；座標依序取數位發展部 175482、中華郵政 6121、地址定位與 Google，逐點標定位精度。裝設點不等於機台數。PMTiles z5–12 逐 zoom 完整。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "atm-sites-fisc", url: "./finance/atm_sites_fisc_lt2.pmtiles", sourceLayer: "atm_sites_fisc", minzoom: 5, maxzoom: 12 },
    legend: "atmSitesFisc", popup: "atmSitesFisc", params: { count: 5, kinds: ["multiSelect", "toggle", "toggle", "slider", "slider"] },
    description: "財金公司名冊的 ATM 裝設地點，含機構類別、輪椅可用、視障語音、國際卡提款與定位精度（一點一個裝設地點，不是一台機器）。",
    topics: ["ATM", "金融", "提款機", "無障礙", "金融可及性"],
  },
  financialBranchesFisc: {
    key: "financialBranchesFisc", country: "TW", section: { theme: "基礎建設 Infrastructure", group: "金融據點" }, ...layerName({ zh: "金融機構總分支機構", alt: "Financial Institution Branches" }), expandable: true,
    color: ATLAS_LAYER_COLORS.financialBranchesFisc, icon: Landmark,
    upstream: { status: "verified", datasets: [{ datasetId: "financial_branches_fisc", confidence: "HIGH" }], note: "財金資訊公司「總分支機構位置」查詢一覽表（data.gov.tw 24323）名冊快照 2026-10-24：4,989 處、4,988 有座標；座標來源混合，逐點標定位精度。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "financial-branches-fisc", url: "./finance/financial_branches_fisc.geojson" },
    legend: "financialBranchesFisc", popup: "financialBranchesFisc", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "銀行、信用合作社、農漁會信用部等金融機構的總分支機構位置與定位精度（不含各地郵局）。",
    topics: ["銀行", "分行", "金融", "農會信用部", "金融可及性"],
  },
  securitiesFuturesInstitutions: {
    key: "securitiesFuturesInstitutions", country: "TW", section: { theme: "基礎建設 Infrastructure", group: "金融據點" }, ...layerName({ zh: "證券期貨據點", alt: "Securities & Futures Offices" }), expandable: true,
    color: ATLAS_LAYER_COLORS.securitiesFuturesInstitutions, icon: TrendingUp,
    upstream: { status: "verified", datasets: [{ datasetId: "securities_futures_institutions", confidence: "HIGH" }], note: "證交所證券商分公司（data.gov.tw 44723）、期交所期貨商總／分公司（17480、17481）、投信投顧公會投信／投顧（44656、44657）名冊 2026-10-24 下載：1,071 處、1,038 有座標（33 處名冊未列營業地址）；座標沿用同址 G10 金融點位或地址定位，逐點標定位精度。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "securities-futures-institutions", url: "./finance/securities_futures_institutions.geojson" },
    legend: "securitiesFuturesInstitutions", popup: "securitiesFuturesInstitutions", params: { count: 4, kinds: ["multiSelect", "toggle", "slider", "slider"] },
    description: "證券商分公司、期貨商總分公司、投信與投顧公司的營業據點與定位精度（名冊據點，不是營業員或開戶數）。",
    topics: ["證券", "期貨", "投信", "投顧", "券商", "金融"],
  },
  insuranceInstitutions: {
    key: "insuranceInstitutions", country: "TW", section: { theme: "基礎建設 Infrastructure", group: "金融據點" }, ...layerName({ zh: "保險公司與保險代理人", alt: "Insurers & Insurance Agencies" }), expandable: true,
    color: ATLAS_LAYER_COLORS.insuranceInstitutions, icon: Umbrella,
    upstream: { status: "verified", datasets: [{ datasetId: "insurance_institutions", confidence: "HIGH" }], note: "保發中心保險公司基本資料含分公司（data.gov.tw 122361）392 處＋保代公會代理人公司（14516、15326、142715）去重 263 家，2026-10-24 下載：655 處皆有座標；座標沿用同址 G10 金融點位或地址定位，逐點標定位精度。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "insurance-institutions", url: "./finance/insurance_institutions.geojson" },
    legend: "insuranceInstitutions", popup: "insuranceInstitutions", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "人壽、產物、再保險公司的總分公司與保險代理人公司（含銀行兼營）的據點與定位精度；不含通訊處與業務員。",
    topics: ["保險", "壽險", "產險", "保險代理人", "金融"],
  },
  postOfficeFxCounters: {
    key: "postOfficeFxCounters", country: "TW", section: { theme: "基礎建設 Infrastructure", group: "金融據點" }, ...layerName({ zh: "郵局外幣現鈔經辦局", alt: "Post Offices Exchanging Foreign Cash" }), expandable: true,
    color: ATLAS_LAYER_COLORS.postOfficeFxCounters, icon: Coins,
    upstream: { status: "verified", datasets: [{ datasetId: "post_office_fx_cash_counters", confidence: "HIGH" }], note: "中華郵政外幣現鈔及旅行支票經辦局網頁名冊（data.gov.tw 170638）290 局，2026-10-25 下載；座標全取自中華郵政全國營業據點（5950）同電腦局號。非外幣收兌處。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "post-office-fx-counters", url: "./finance/post_office_fx_cash_counters.geojson" },
    legend: "postOfficeFxCounters", popup: "postOfficeFxCounters", params: { count: 2, kinds: ["slider", "slider"] },
    description: "可買賣外幣現鈔與旅行支票的郵局（中華郵政經辦局）；不是央行核准的外幣收兌處。",
    topics: ["外幣", "外幣兌換", "換匯", "郵局", "旅行支票", "金融"],
  },
  debrisFlowPotential: {
    key: "debrisFlowPotential", country: "TW", section: { theme: "災害 Hazard", group: "崩塌與山坡地 Landslide & Slopeland" }, ...layerName({ zh: "土石流潛勢溪流", alt: "Debris Flow Potential Streams" }), expandable: true,
    color: ATLAS_LAYER_COLORS.debrisFlowPotential, icon: Mountain,
    upstream: { status: "verified", datasets: [
      { datasetId: "debris_flow_catchments", confidence: "HIGH" },
      { datasetId: "debris_flow_impact_zones", confidence: "HIGH" },
      { datasetId: "debris_flow_streams", confidence: "HIGH" },
    ], processing: "analytics hazards/debris_flow_{streams,catchments,impact_zones} 115：水保署 data.gov.tw 176524／176525／176526（.cpg UTF-8 重讀，舊 debris_flow 亂碼已解）；溪流 1,753 線、集水區 1,753 面、影響範圍 1,894 面＋溪流中點檔（z4–10）", note: "一層三檔，select 切換顯示；舊 datasetId debris_flow（warehouse_stub）由三者取代、舊條目不動；影響範圍保全住戶門牌不收。" },
    dataClass: "B", source: [
      { kind: "pmtiles", sourceId: "debris-flow-catchments", url: "./hazards/debris_flow_catchments_115.pmtiles", sourceLayer: "debris_flow_catchments", minzoom: 4, maxzoom: 14 },
      { kind: "pmtiles", sourceId: "debris-flow-impact-zones", url: "./hazards/debris_flow_impact_zones_115.pmtiles", sourceLayer: "debris_flow_impact_zones", minzoom: 4, maxzoom: 14 },
      { kind: "pmtiles", sourceId: "debris-flow-streams", url: "./hazards/debris_flow_streams_115.pmtiles", sourceLayer: "debris_flow_streams", minzoom: 4, maxzoom: 14 },
      { kind: "pmtiles", sourceId: "debris-flow-streams-points", url: "./hazards/debris_flow_streams_115_points.pmtiles", sourceLayer: "debris_flow_streams_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "debrisFlowPotential", popup: "debrisFlowPotential", params: { count: 4, kinds: ["multiSelect", "select", "slider", "slider"] },
    description: "水保署 115 年度土石流潛勢溪流 1,753 條，可切換溪流線、影響範圍、集水區，依風險等級（高／中／低／持續觀察）上色。",
    topics: ["災害", "土石流", "坡地災害", "水保署"],
  },
  landUseChangeMonitoring: {
    key: "landUseChangeMonitoring", country: "TW", section: { theme: "底圖 Base Map", group: "土地使用分區 Zoning" }, ...layerName({ zh: "國土利用監測變異點", alt: "Land Use Change Monitoring" }), expandable: true,
    color: ATLAS_LAYER_COLORS.landUseChangeMonitoring, icon: ScanSearch,
    upstream: { status: "verified", datasets: [{ datasetId: "land_use_change_monitoring", confidence: "HIGH" }], processing: "analytics urban_composite/land_use_change_monitoring 107–112：國土管理署 data.gov.tw 168030（107 年 TWD67 已轉）143,891 面；另產逐點檔（z10–12）與 H3 res7 網格檔（z4–9，5,435 格，分年／分類計數）", note: "「疑似變異」非查報確認；97 筆空／框外幾何不上圖；同一地點不同年度各一列。" },
    dataClass: "B", source: [
      { kind: "pmtiles", sourceId: "land-use-change-grid", url: "./urban/land_use_change_monitoring_107_112_grid.pmtiles", sourceLayer: "land_use_change_monitoring_grid", minzoom: 4, maxzoom: 9 },
      { kind: "pmtiles", sourceId: "land-use-change", url: "./urban/land_use_change_monitoring_107_112.pmtiles", sourceLayer: "land_use_change_monitoring", minzoom: 10, maxzoom: 14 },
      { kind: "pmtiles", sourceId: "land-use-change-points", url: "./urban/land_use_change_monitoring_107_112_points.pmtiles", sourceLayer: "land_use_change_monitoring_points", minzoom: 10, maxzoom: 12 },
    ],
    legend: "landUseChangeMonitoring", popup: "landUseChangeMonitoring", params: { count: 4, kinds: ["multiSelect", "multiSelect", "slider", "slider"] },
    description: "國土管理署衛星影像判釋的國土利用疑似變異點 107–112 年 143,891 處，依類別（裸露地、建物、道路、水體）上色；拉遠畫六角格。",
    topics: ["土地使用", "國土利用監測", "違規使用", "國土管理署"],
  },
  landslideSensitiveZones: {
    key: "landslideSensitiveZones", country: "TW", section: { theme: "災害 Hazard", group: "崩塌與山坡地 Landslide & Slopeland" }, ...layerName({ zh: "山崩與地滑地質敏感區", alt: "Landslide-Sensitive Geological Zones" }), expandable: true,
    color: ATLAS_LAYER_COLORS.landslideSensitiveZones, icon: Mountain,
    upstream: { status: "verified", datasets: [{ datasetId: "gsmma_landslide_sensitive_zones", confidence: "HIGH" }], processing: "地調所 data.gov.tw 27744 的 L0001–L0017 共 18 個壓縮檔（2026-12-11 下載），EPSG:3826 轉 4326 後切 PMTiles，168,736 個多邊形全數保留", note: "臺南、嘉義、高雄為變更後版本；公告日取公告清單。澎湖、金門、連江沒有公告。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "landslide-sensitive-zones", url: "./geo/gsmma_landslide_sensitive_zones_20221226.pmtiles", sourceLayer: "landslide_sensitive", minzoom: 6, maxzoom: 13 },
    legend: "landslideSensitiveZones", popup: "landslideSensitiveZones", params: { count: 1, kinds: ["slider"] },
    description: "地質法公告的山崩與地滑地質敏感區（本島 19 縣市），開發前須做地質調查的範圍，不是崩塌預測。",
    topics: ["災害", "崩塌", "地質敏感區", "山坡地", "地調所"],
  },
  slopelandSwcAct: {
    key: "slopelandSwcAct", country: "TW", section: { theme: "災害 Hazard", group: "崩塌與山坡地 Landslide & Slopeland" }, ...layerName({ zh: "山坡地範圍（水保法）", alt: "Slopeland (Soil and Water Conservation Act)" }), expandable: true,
    color: ATLAS_LAYER_COLORS.slopelandSwcAct, icon: Mountain,
    upstream: { status: "verified", datasets: [{ datasetId: "slopeland_swc_act", confidence: "HIGH" }], processing: "analytics urban_composite/slopeland_swc_act 115：水保署 data.gov.tw 178645（115 年版，檔 1150708；zip 無 .prj，以 EPSG:3826 處理）15 縣市各一列", note: "不含六都（市府自行公告）、不含澎湖（來源缺）；114 年版 172915 只差南投縣面積。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "slopeland-swc-act", url: "./urban/slopeland_swc_act_115.pmtiles", sourceLayer: "slopeland_swc_act", minzoom: 4, maxzoom: 13 },
    legend: "slopelandSwcAct", popup: "slopelandSwcAct", params: { count: 1, kinds: ["slider"] },
    description: "水土保持法公告的山坡地範圍（15 縣市，不含六都與澎湖），115 年版。",
    topics: ["水土保持", "山坡地", "土地使用", "水保署"],
  },
  swcSpecialZones: {
    key: "swcSpecialZones", country: "TW", section: { theme: "災害 Hazard", group: "崩塌與山坡地 Landslide & Slopeland" }, ...layerName({ zh: "特定水土保持區", alt: "Special Soil and Water Conservation Zones" }), expandable: true,
    color: ATLAS_LAYER_COLORS.swcSpecialZones, icon: Mountain,
    upstream: { status: "verified", datasets: [{ datasetId: "swc_special_zones", confidence: "HIGH" }], processing: "analytics urban_composite/swc_special_zones 115：水保署 data.gov.tw 176847（115 年度，檔 1150922）66 區；代表點檔 _points（z4–10）供點／面切換", note: "114 年度 54 區（173077）只備查不上圖；Desig_Code 無官方代碼表，劃定依據 label 依水保法第 16 條款次推定。" },
    dataClass: "B", source: [
      { kind: "pmtiles", sourceId: "swc-special-zones", url: "./urban/swc_special_zones_115.pmtiles", sourceLayer: "swc_special_zones", minzoom: 4, maxzoom: 14 },
      { kind: "pmtiles", sourceId: "swc-special-zones-points", url: "./urban/swc_special_zones_115_points.pmtiles", sourceLayer: "swc_special_zones_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "swcSpecialZones", popup: "swcSpecialZones", params: { count: 4, kinds: ["select", "multiSelect", "slider", "slider"] },
    description: "水保署公告的特定水土保持區 66 區（大規模崩塌、土石流、崩塌地、水庫集水區、河岸），115 年度版。",
    topics: ["水土保持", "土地使用", "崩塌", "土石流", "水保署"],
  },
  freewayHundredMeterStakes: {
    key: "freewayHundredMeterStakes", country: "TW", section: { theme: "交通 Move", group: "道路設施 Road Facilities" }, ...layerName({ zh: "國道百公尺樁", alt: "Freeway 100 m Stakes" }), expandable: true,
    color: ATLAS_LAYER_COLORS.freewayHundredMeterStakes, icon: Milestone,
    upstream: { status: "verified", datasets: [{ datasetId: "freeway_hundred_meter_stakes", confidence: "HIGH" }], processing: "analytics transportation/freeway_hundred_meter_stakes 95016：高公局 KML（2019-11）＋國 4 豐潭延伸段、國 2 甲 CSV，10,082 支；PMTiles z5–14 逐點完整", note: "與 freewayTrafficSigns 的指 45 里程牌（公里牌）不同實體，兩層並存；lr 全為 M、不分向。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "freeway-hundred-meter-stakes", url: "./geo/freeway_hundred_meter_stakes_95016.pmtiles", sourceLayer: "freeway_hundred_meter_stakes", minzoom: 5, maxzoom: 14 },
    legend: "freewayHundredMeterStakes", popup: "freewayHundredMeterStakes", params: { count: 3, kinds: ["palette", "slider", "slider"] },
    description: "國道每 100 公尺一支的里程樁 10,082 支（線性參考用；拉遠為熱區，10 級起畫樁位）。",
    topics: ["交通", "國道", "里程", "高速公路局"],
  },
  freewaySpecialSections: {
    key: "freewaySpecialSections", country: "TW", section: { theme: "交通 Move", group: "道路設施 Road Facilities" }, ...layerName({ zh: "國道特殊路段", alt: "Freeway Special Sections" }), expandable: true,
    color: ATLAS_LAYER_COLORS.freewaySpecialSections, icon: Mountain,
    upstream: { status: "verified", datasets: [{ datasetId: "freeway_special_sections", confidence: "HIGH" }], processing: "analytics transportation/freeway_special_sections（2026-11-25 發包入倉）", note: "交通部高速公路局 data.gov.tw 31038、31035、95069；127 條線（隧道 64、開放路肩 35、爬坡道 28）。位置由國道里程換算（主線中心線近似，精度約 0.1 km）；開放路肩來源 59 筆，不含 24 筆無法定位的路段。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "freeway-special-sections", url: "./geo/freeway_special_sections_20261124.pmtiles", sourceLayer: "freeway_special_sections", minzoom: 5, maxzoom: 14 },
    legend: "freewaySpecialSections", popup: "freewaySpecialSections", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "國道隧道、開放路肩與爬坡道共 127 條（位置由里程換算，精度約 0.1 km；開放路肩不含 24 筆無法定位的路段）。",
    topics: ["交通", "國道", "隧道", "開放路肩", "爬坡道", "高速公路局"],
  },
  freewayRoadsideDevices: {
    key: "freewayRoadsideDevices", country: "TW", section: { theme: "交通 Move", group: "道路設施 Road Facilities" }, ...layerName({ zh: "國道路邊設備", alt: "Freeway Roadside Devices" }), expandable: true,
    color: ATLAS_LAYER_COLORS.freewayRoadsideDevices, icon: Radio,
    upstream: { status: "verified", datasets: [{ datasetId: "freeway_roadside_devices", confidence: "HIGH" }], processing: "analytics transportation/freeway_roadside_devices（2026-11-25 發包入倉）", note: "交通部高速公路局 data.gov.tw 37667（資訊可變標誌）、37661（車輛偵測器）；4,295 處，資料日 2026-11-24；只有設備位置、不含即時值；3 筆座標 0,0 已排除。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "freeway-roadside-devices", url: "./geo/freeway_roadside_devices_20261124.pmtiles", sourceLayer: "freeway_roadside_devices", minzoom: 5, maxzoom: 14 },
    legend: "freewayRoadsideDevices", popup: "freewayRoadsideDevices", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "國道資訊可變標誌（999）與車輛偵測器（3,296）位置，資料日 2026-11-24；預設只顯示資訊可變標誌。",
    topics: ["交通", "國道", "資訊可變標誌", "車輛偵測器", "高速公路局"],
  },
  freewayRoadkill: {
    key: "freewayRoadkill", country: "TW", section: { theme: "自然保育 Conservation", group: "綠網與生態 Ecological Networks" }, ...layerName({ zh: "國道路殺紀錄", alt: "Freeway Roadkill" }), expandable: true,
    color: ATLAS_LAYER_COLORS.freewayRoadkill, icon: PawPrint,
    upstream: { status: "verified", datasets: [{ datasetId: "freeway_roadkill_records", confidence: "HIGH" }], processing: "analytics transportation/freeway_roadkill_records（2026-11-25 發包入倉）", note: "交通部高速公路局 data.gov.tw 31291；107,156 筆（2009–2026）。位置由國道里程換算（主線中心線近似，精度約 0.1 km），非實際路殺位置；低縮放圖磚（z5–10）只帶類群、年份、路線欄。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "freeway-roadkill", url: "./geo/freeway_roadkill_records_20261124.pmtiles", sourceLayer: "freeway_roadkill_records", minzoom: 5, maxzoom: 14 },
    legend: "freewayRoadkill", popup: "freewayRoadkill", params: { count: 5, kinds: ["palette", "multiSelect", "select", "slider", "slider"] },
    description: "國道路殺動物紀錄 10.7 萬筆（2009–2026；位置由里程換算，精度約 0.1 km；拉遠為熱區，11 級起畫逐筆）。",
    topics: ["自然保育", "路殺", "國道", "生態", "高速公路局"],
  },
  freewayEcoFacilities: {
    key: "freewayEcoFacilities", country: "TW", section: { theme: "自然保育 Conservation", group: "綠網與生態 Ecological Networks" }, ...layerName({ zh: "國道生態友善設施", alt: "Freeway Wildlife Crossings" }), expandable: true,
    color: ATLAS_LAYER_COLORS.freewayEcoFacilities, icon: Footprints,
    upstream: { status: "verified", datasets: [{ datasetId: "freeway_eco_friendly_facilities", confidence: "HIGH" }], processing: "analytics transportation/freeway_eco_friendly_facilities（2026-11-25 發包入倉）", note: "交通部高速公路局 data.gov.tw 31292；22 處（動物通道 14、防護網 8），只涵蓋國 1 苗栗段與國 3 部分路段。位置由國道里程換算（精度約 0.1 km），區間類為區間中點。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "freeway-eco-facilities", url: "./geo/freeway_eco_friendly_facilities_20261124.pmtiles", sourceLayer: "freeway_eco_friendly_facilities", minzoom: 5, maxzoom: 14 },
    legend: "freewayEcoFacilities", popup: "freewayEcoFacilities", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "國道動物通道與防護網 22 處（只涵蓋國 1 苗栗段與國 3 部分路段；區間類的點為區間中點）。",
    topics: ["自然保育", "動物通道", "國道", "生態友善", "高速公路局"],
  },
  freewayEcoSurveyFlora: {
    key: "freewayEcoSurveyFlora", country: "TW", section: { theme: "自然保育 Conservation", group: "綠網與生態 Ecological Networks" }, ...layerName({ zh: "國道植物生態調查", alt: "Freeway Flora Survey" }), expandable: true,
    color: ATLAS_LAYER_COLORS.freewayEcoSurveyFlora, icon: Leaf,
    upstream: { status: "verified", datasets: [{ datasetId: "freeway_eco_survey_flora", confidence: "HIGH" }], processing: "analytics transportation/freeway_eco_survey_flora（2026-11-25 發包入倉）", note: "交通部高速公路局 data.gov.tw 31289；30,746 筆（2009–2018），約 2,925 個調查座標；只收植物，動物調查另成一層。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "freeway-eco-survey-flora", url: "./geo/freeway_eco_survey_flora_20261124.pmtiles", sourceLayer: "freeway_eco_survey_flora", minzoom: 5, maxzoom: 14 },
    legend: "freewayEcoSurveyFlora", popup: "freewayEcoSurveyFlora", params: { count: 3, kinds: ["palette", "slider", "slider"] },
    description: "國道沿線植物生態調查 3.1 萬筆（2009–2018；拉遠為熱區，11 級起畫逐筆）。",
    topics: ["自然保育", "植物", "生態調查", "國道", "高速公路局"],
  },
  freewayEcoSurveyFauna: {
    key: "freewayEcoSurveyFauna", country: "TW", section: { theme: "自然保育 Conservation", group: "綠網與生態 Ecological Networks" }, ...layerName({ zh: "國道動物生態調查", alt: "Freeway Fauna Survey" }), expandable: true,
    color: ATLAS_LAYER_COLORS.freewayEcoSurveyFauna, icon: PawPrint,
    upstream: { status: "verified", datasets: [{ datasetId: "freeway_eco_survey_fauna", confidence: "HIGH" }], processing: "analytics transportation/freeway_eco_survey_fauna（2026-11-25 發包入倉）：保育類依農業部《陸域保育類野生動物名錄》（2019-01-09 修正版）比對，7,677 筆座標模糊至約 1 km 方格", note: "交通部高速公路局 data.gov.tw 31285；84,678 筆（2008–2021）；保育類位置為 1 km 方格中心、非實際位置，不可做點對點距離計算；紀錄量反映調查努力。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "freeway-eco-survey-fauna", url: "./geo/freeway_eco_survey_fauna_20261124.pmtiles", sourceLayer: "freeway_eco_survey_fauna", minzoom: 5, maxzoom: 14 },
    legend: "freewayEcoSurveyFauna", popup: "freewayEcoSurveyFauna", params: { count: 4, kinds: ["palette", "multiSelect", "slider", "slider"] },
    description: "國道沿線動物生態調查 8.5 萬筆（2008–2021；保育類位置已模糊至約 1 公里方格；拉遠為熱區，11 級起畫逐筆）。",
    topics: ["自然保育", "動物調查", "生態調查", "國道", "高速公路局"],
  },
  antivenomHospitals: {
    key: "antivenomHospitals", country: "TW", section: { theme: "醫療 Medical", group: "醫療院所與急救 Hospitals, Clinics & First Aid" }, ...layerName({ zh: "抗蛇毒血清儲備點", alt: "Antivenom Reserve Hospitals" }), expandable: true,
    color: ATLAS_LAYER_COLORS.antivenomHospitals, icon: Syringe,
    upstream: { status: "verified", datasets: [{ datasetId: "antivenom_reserve_hospitals", confidence: "HIGH" }], processing: "analytics emergency_response/antivenom_reserve_hospitals 20241230：疾管署 data.gov.tw 24468 共 428 列（院所 × 血清種類）依醫事機構代碼＋名稱合併為 191 家", note: "四種血清各有布林欄 has_*；篩選語意＝有任一勾選種類即顯示。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "antivenom-hospitals", url: "./geo/antivenom_reserve_hospitals_20241230.pmtiles", sourceLayer: "antivenom_reserve_hospitals", minzoom: 4, maxzoom: 14 },
    legend: "antivenomHospitals", popup: "antivenomHospitals", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "疾管署公告儲備抗蛇毒血清的醫療院所 191 家，可依血清種類（龜殼花及赤尾鮐、雨傘節及飯匙倩、百步蛇、鎖鏈蛇）篩選。",
    topics: ["醫療", "蛇咬", "抗蛇毒血清", "急救", "疾管署"],
  },
  wraDisasterCctv: {
    key: "wraDisasterCctv", country: "TW", section: { theme: "水資源 Water", group: "水利設施 Water Facilities" }, ...layerName({ zh: "水利署防災影像", alt: "WRA Disaster Monitoring Cameras" }), expandable: true,
    color: ATLAS_LAYER_COLORS.wraDisasterCctv, icon: Camera,
    upstream: { status: "verified", datasets: [{ datasetId: "wra_disaster_cctv", confidence: "HIGH" }], processing: "analytics water_resources/wra_disaster_cctv 20261109：水利署 data.gov.tw 36687（水情影像 132）＋41567（疏濬工區 134）合併 266 點；36687 影像網址的 CCTV_SN 每天換，popup 開啟時向 opendata.wra.gov.tw 重抓清單依 cameraid 對回當天網址", note: "41567 座標只到 0.01°（121 支）或 0.1°（13 支），同工區多支共用座標（22 處）→ popup 列出同工區攝影機切換。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "wra-disaster-cctv", url: "./geo/wra_disaster_cctv_20261109.pmtiles", sourceLayer: "wra_disaster_cctv", minzoom: 4, maxzoom: 14 },
    legend: "wraDisasterCctv", popup: "wraDisasterCctv", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "水利署河川水情影像監視站 132 支與疏濬工區管制站 134 支；點開可看即時影像。",
    topics: ["水利", "CCTV", "攝影機", "即時影像", "河川", "疏濬", "防災"],
  },
  landslideEventCatalog: {
    key: "landslideEventCatalog", country: "TW", section: { theme: "災害 Hazard", group: "崩塌與山坡地 Landslide & Slopeland" }, ...layerName({ zh: "事件型崩塌目錄", alt: "Event-based Landslide Inventory" }), expandable: true,
    color: ATLAS_LAYER_COLORS.landslideEventCatalog, icon: Mountain,
    upstream: { status: "verified", datasets: [{ datasetId: "landslide_event_catalog", confidence: "HIGH" }], processing: "analytics hazards/landslide_event_catalog 093–114：水保署 data.gov.tw 22 個事件型崩塌目錄（96823…177455；113／114 年跟 FileToJson 索引到實際 zip）合併 43,779 面（104 年 1 筆空幾何不上圖）＋代表點檔（z4–12）；日期寫法統一、事件類型旗標 has_typhoon／rain／quake／other", note: "事件後判釋，和 landslideAnnual 年度全島判釋不同；98 年莫拉克占 27%。" },
    dataClass: "B", source: [
      { kind: "pmtiles", sourceId: "landslide-event-catalog", url: "./hazards/landslide_event_catalog_093_114.pmtiles", sourceLayer: "landslide_event_catalog", minzoom: 10, maxzoom: 14 },
      { kind: "pmtiles", sourceId: "landslide-event-catalog-points", url: "./hazards/landslide_event_catalog_093_114_points.pmtiles", sourceLayer: "landslide_event_catalog_points", minzoom: 4, maxzoom: 12 },
    ],
    legend: "landslideEventCatalog", popup: "landslideEventCatalog", params: { count: 6, kinds: ["select", "multiSelect", "multiSelect", "slider", "palette", "slider"] },
    description: "水保署民國 93–114 年歷次颱風、豪雨、地震後衛星判釋的崩塌地 43,779 處，可依年度與事件類型篩選（預設 114 年）。",
    topics: ["災害", "崩塌", "颱風", "豪雨", "地震", "莫拉克", "水保署"],
  },
  largeLandslideSites: {
    key: "largeLandslideSites", country: "TW", section: { theme: "災害 Hazard", group: "崩塌與山坡地 Landslide & Slopeland" }, ...layerName({ zh: "大型崩塌地點（2004–2025）", alt: "Large Landslide Sites 2004–2025" }), expandable: true,
    color: LARGE_LANDSLIDE_SITES_COLOR, icon: Mountain,
    upstream: {
      status: "verified", datasets: [{ datasetId: "large_landslide_sites", confidence: "HIGH" }],
      processing: "analytics hazards/large_landslide_sites（口徑 docs/deep-dives/2026-12-large-landslides）：水保署事件型崩塌目錄 93–114 年 43,779 列，連續面積 ≥10 公頃的部件（及重疊部件）合併成 919 處；範圍＝該處全部紀錄的足跡聯集（簡化 4 m）＋代表點檔（z4–12）；現況恢復＝Sentinel-2 L2A 2025-10～2026-03 綠度中位 ÷ 周邊 60–300 m 森林綠度中位（RI），門檻 0.4／0.7／0.9 分四級；高程、坡度取 20 m DEM 首次足跡內中位數",
      note: "日期是判釋影像區間，不是事件發生日；「再次被記錄」不等於再次崩塌；現況是單一時點，不是時間序列；2009 與更早的處沒有事前影像，不算恢復分數；site 155（花蓮萬榮）最大記錄 718.8 公頃含大片堆積區與河道，面積不等於單一崩塌面積；17 處低坡度疑為河道或堆積區。",
    },
    dataClass: "B", source: [
      { kind: "pmtiles", sourceId: "large-landslide-sites", url: "./hazards/large_landslide_sites_2004_2025.pmtiles", sourceLayer: "large_landslide_sites", minzoom: 8, maxzoom: 14 },
      { kind: "pmtiles", sourceId: "large-landslide-sites-points", url: "./hazards/large_landslide_sites_2004_2025_points.pmtiles", sourceLayer: "large_landslide_sites_points", minzoom: 4, maxzoom: 12 },
    ],
    legend: "largeLandslideSites", popup: "largeLandslideSites", params: { count: 4, kinds: ["select", "multiSelect", "slider", "slider"] },
    description: "水保署事件型崩塌目錄（2004–2025）中面積 10 公頃以上的崩塌，合併成 919 處：縮小時是點（點越大，記錄到的最大面積越大），放大後換成範圍多邊形。顏色是現在（2025 年 10 月至 2026 年 3 月衛星影像）崩塌地的綠度占周邊森林的比例：仍大多裸露（不到 4 成）、部分長回（4–7 成）、大致長回（7–9 成）、接近周邊森林（9 成以上）。點開看首次記錄事件、面積、之後又被記錄的事件、高程坡度與恢復程度。日期是判釋影像的日期，不是發生日；「之後又被記錄」不等於再次崩塌；現況是單一時點，不是時間序列。來源：農業部農村發展及水土保持署（政府資料開放授權條款第 1 版）；Contains modified Copernicus Sentinel data 2025–2026。",
    topics: ["災害", "崩塌", "大規模崩塌", "莫拉克", "水保署", "Sentinel-2", "植生恢復", "衛星"],
  },
  pollutionControlZones: {
    key: "pollutionControlZones", country: "TW", section: { theme: "環境氣候 Environment", group: "環境污染" }, ...layerName({ zh: "土壤及地下水污染管制區", alt: "Soil & Groundwater Pollution Control Zones" }), expandable: true,
    color: ATLAS_LAYER_COLORS.pollutionControlZones, icon: Biohazard,
    upstream: { status: "verified", datasets: [{ datasetId: "pollution_control_zones", confidence: "HIGH" }], processing: "analytics environment/pollution_control_zones 202611：環境部 data.gov.tw 6384（土壤 7,402 場址，2026-11 月檔）、35092（地下水 401 場址，範圍圖取自土污整治網開放資料集頁）；同場址多地號依 site_id 合併為 7,803 面＋代表點檔（z4–12）", note: "含已解除列管；site_id 與 pollutionSite 同一套；102 個名稱含來源造字遺失的「?」；土壤 H10227 一片幾何在北緯 16° 未上圖。" },
    dataClass: "B", source: [
      { kind: "pmtiles", sourceId: "pollution-control-zones", url: "./environment/pollution_control_zones_202611.pmtiles", sourceLayer: "pollution_control_zones", minzoom: 8, maxzoom: 14 },
      { kind: "pmtiles", sourceId: "pollution-control-zones-points", url: "./environment/pollution_control_zones_202611_points.pmtiles", sourceLayer: "pollution_control_zones_points", minzoom: 4, maxzoom: 12 },
    ],
    legend: "pollutionControlZones", popup: "pollutionControlZones", params: { count: 6, kinds: ["select", "multiSelect", "multiSelect", "multiSelect", "slider", "slider"] },
    description: "環境部公告的土壤及地下水污染控制場址、整治場址與地下水受污染使用限制地區範圍 7,803 場址（含已解除，預設只開列管中）。",
    topics: ["環境污染", "土壤污染", "地下水污染", "控制場址", "整治場址", "環境部"],
  },
  tedsGridEmissions: {
    key: "tedsGridEmissions", country: "TW", section: { theme: "環境氣候 Environment", group: "空品" }, ...layerName({ zh: "空污排放網格 TEDS", alt: "Air Pollutant Emission Grid (TEDS)" }), expandable: true,
    color: ATLAS_LAYER_COLORS.tedsGridEmissions, icon: Factory,
    upstream: { status: "verified", datasets: [
      { datasetId: "teds_grid_emissions", confidence: "HIGH" },
      { datasetId: "teds_point_source_facilities", confidence: "HIGH" },
    ], processing: "analytics environment/teds_grid_emissions、teds_point_source_facilities（TEDS 13.0，排放年 2023）：環境部 data.gov.tw 48201／170705／152688／47244 全量 zip；1 km 格（點／線／面／生物源 101,364 列，z10–12）、5 km 合成格（z4–9）、點源工廠 15,996 家（255,912 排放口依管制編號彙總，z4–14）；TM2（離島 119 中央經線）轉 WGS84", note: "推估清冊不是監測值；全部污染物為 0 的格不收；非公路運輸與氨網格未收。" },
    dataClass: "B", source: [
      { kind: "pmtiles", sourceId: "teds-grid-emissions-5km", url: "./environment/teds_grid_emissions_teds13_5km.pmtiles", sourceLayer: "teds_grid_emissions_5km", minzoom: 4, maxzoom: 9 },
      { kind: "pmtiles", sourceId: "teds-grid-emissions", url: "./environment/teds_grid_emissions_teds13.pmtiles", sourceLayer: "teds_grid_emissions", minzoom: 10, maxzoom: 12 },
      { kind: "pmtiles", sourceId: "teds-point-source-facilities", url: "./environment/teds_point_source_facilities_teds13.pmtiles", sourceLayer: "teds_point_source_facilities", minzoom: 4, maxzoom: 14 },
    ],
    legend: "tedsGridEmissions", popup: "tedsGridEmissions", params: { count: 5, kinds: ["select", "select", "palette", "slider", "slider"] },
    description: "環境部 TEDS 13.0 推估的空氣污染物排放量（2023 年）：1 km 網格分點源、線源、面源、生物源四種來源，另可看 15,996 家點源工廠，可切換 PM2.5、PM10、SOx、NOx、NMHC、CO。",
    topics: ["空品", "空氣污染", "排放清冊", "TEDS", "PM2.5", "工廠", "環境部"],
  },
  broadcastTransmitters: {
    key: "broadcastTransmitters", country: "TW", section: { theme: "通訊 Telecom", group: "廣播與電波 Broadcast" }, ...layerName({ zh: "廣播發射站與電波監測站", alt: "Broadcast Transmitters & Radio Monitoring Stations" }), expandable: true,
    color: ATLAS_LAYER_COLORS.broadcastTransmitters, icon: RadioTower,
    upstream: { status: "verified", datasets: [{ datasetId: "broadcast_transmitters", confidence: "HIGH" }], processing: "analytics infrastructure/broadcast_transmitters 1150703：NCC data.gov.tw 6445（FM 290）、6446（AM 136）、6825（電波監測站 21）合併 447 點；金聲廣播電臺經度筆誤 102→120 依地址修正", note: "同站址多電臺（FM 245 址、AM 92 址）點重疊；station_class 照來源原文。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "broadcast-transmitters", url: "./geo/broadcast_transmitters_1150703.pmtiles", sourceLayer: "broadcast_transmitters", minzoom: 4, maxzoom: 14 },
    legend: "broadcastTransmitters", popup: "broadcastTransmitters", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "NCC 公告的 FM 廣播電臺 290 座、AM 廣播電臺 136 座發射機位置，以及 21 個電波監測站；含頻率與電臺類別。",
    topics: ["通訊", "廣播", "電臺", "FM", "AM", "電波監測", "NCC"],
  },
  postMailboxes: {
    key: "postMailboxes", country: "TW", section: { theme: "基礎建設 Infrastructure", group: "郵政與便民 Postal & Services" }, ...layerName({ zh: "郵筒", alt: "Mailboxes" }), expandable: true,
    color: ATLAS_LAYER_COLORS.postMailboxes, icon: Mailbox,
    upstream: { status: "verified", datasets: [{ datasetId: "post_mailboxes", confidence: "HIGH" }], processing: "analytics civic_facilities/post_mailboxes 1150428：中華郵政郵筒（data.gov.tw 178399 主、7964 備援）6,033 筒 → 6,024 筒上圖（9 筒座標無效）；特色郵筒 52781 併入 featured_note", note: "service 欄 regular／express／dual／pair（同址兩筒）；信筒編號有 6 組重複。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "post-mailboxes", url: "./civic_facilities/post_mailboxes_1150428.pmtiles", sourceLayer: "post_mailboxes", minzoom: 4, maxzoom: 14 },
    legend: "postMailboxes", popup: "postMailboxes", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "中華郵政全國郵筒 6,024 筒（普通、限時、雙用、同址兩筒），含收信時間與特色郵筒說明。",
    topics: ["郵政", "郵筒", "中華郵政", "便民"],
  },
  motorcycleInspectionStations: {
    key: "motorcycleInspectionStations", country: "TW", section: { theme: "環境氣候 Environment", group: "環境污染" }, ...layerName({ zh: "機車排氣定檢站", alt: "Motorcycle Emission Inspection Stations" }), expandable: true,
    color: ATLAS_LAYER_COLORS.motorcycleInspectionStations, icon: Motorbike,
    upstream: { status: "verified", datasets: [{ datasetId: "motorcycle_inspection_stations", confidence: "HIGH" }], processing: "analytics environment/motorcycle_inspection_stations 20261109：MOENV API mpi_s_01（data.gov.tw 6352）3,934 站 → 3,893 站上圖（來源座標 3,305、離線地址比對補 588），41 站無法定位", note: "precision 欄：source／geocoded_door／geocoded_road；手機號不收；同主題另有縣市到檢率統計（motorcycle_inspection_county）。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "motorcycle-inspection-stations", url: "./environment/motorcycle_inspection_stations_20261109.pmtiles", sourceLayer: "motorcycle_inspection_stations", minzoom: 4, maxzoom: 14 },
    legend: "motorcycleInspectionStations", popup: "motorcycleInspectionStations", params: { count: 2, kinds: ["slider", "slider"] },
    description: "環境部機車排氣定期檢驗站 3,893 站（名冊 3,934 站，41 站無法定位）；部分站點位置由地址推估。",
    topics: ["環境", "空氣污染", "機車", "排氣定檢", "環境部"],
  },
  culturalHealthStations: {
    key: "culturalHealthStations", country: "TW", section: { theme: "社福長照 Welfare", group: "長照與托育" }, ...layerName({ zh: "原民文化健康站", alt: "Indigenous Cultural Health Stations" }), expandable: true,
    color: ATLAS_LAYER_COLORS.culturalHealthStations, icon: HousePlus,
    upstream: { status: "verified", datasets: [{ datasetId: "cultural_health_stations_cip", confidence: "HIGH" }], note: "原住民族委員會 原住民族文化健康站通訊錄（data.gov.tw 157725，2025-07-22）525 站；191 站離線 geocode 到站址，334 站只到鄉鎮中心（同鄉鎮併一圈）；不含電話。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "cultural-health-stations", url: "./welfare/cultural_health_stations.geojson" },
    legend: "culturalHealthStations", popup: "culturalHealthStations", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "原住民族委員會設置的部落／都會文化健康站（長者照顧與文化活動據點）；實心點依地址定位，空心圈只到鄉鎮中心。",
    topics: ["社福", "長照", "原住民", "文化健康站", "部落"],
  },
  placeNames: {
    key: "placeNames", country: "TW", section: { theme: "底圖 Base Map", group: "地名 Gazetteer" }, ...layerName({ zh: "臺灣地名", alt: "Taiwan Place Names" }), expandable: true,
    color: ATLAS_LAYER_COLORS.placeNames, icon: MapPin,
    upstream: { status: "verified", datasets: [{ datasetId: "place_names_moi", confidence: "HIGH" }], note: "內政部地政司 臺灣地區地名資料（data.gov.tw 40281 等 5 筆）；39,252 筆有座標，同一實體只畫一點、精度 >1.2 km 的 105 點不上圖，共 36,431 點；依類別 z9／z12／z14 分級（PMTiles 逐 zoom 稽核相符）。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "place-names-moi", url: "./geo/place_names_moi_v2.pmtiles", sourceLayer: "place_names_moi", minzoom: 7, maxzoom: 14 },
    legend: "placeNames", popup: "placeNames", params: { count: 4, kinds: ["palette", "multiSelect", "slider", "slider"] },
    description: "內政部地名點位（自然、村里、聚落、地標），點開看地名由來、拼音與座標精度。",
    topics: ["底圖", "地名", "聚落", "地標"],
  },
  triangulationPoints: {
    key: "triangulationPoints", country: "TW", section: { theme: "底圖 Base Map", group: "地名 Gazetteer" }, ...layerName({ zh: "三角點", alt: "Triangulation Points" }), expandable: true,
    color: ATLAS_LAYER_COLORS.triangulationPoints, icon: Mountain,
    upstream: { status: "verified", datasets: [{ datasetId: "triangulation_points_moi", confidence: "HIGH" }], note: "內政部 三角點（data.gov.tw 26485）；2,658 點，TWD67 度分秒以七參數換算 WGS84（約 ±10 m）。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "triangulation-points-moi", url: "./geo/triangulation_points_moi.geojson" },
    legend: "triangulationPoints", popup: "triangulationPoints", params: { count: 2, kinds: ["slider", "slider"] },
    description: "一至三等三角點與標高。",
    topics: ["底圖", "三角點", "測量", "高程"],
  },
  wraFloodgatesCentral: {
    key: "wraFloodgatesCentral", country: "TW", section: { theme: "水資源 Water", group: "水利設施 Water Facilities" }, ...layerName({ zh: "中央管水門", alt: "Central Floodgates" }), expandable: true,
    color: ATLAS_LAYER_COLORS.wraFloodgatesCentral, icon: Waves,
    upstream: { status: "verified", datasets: [{ datasetId: "wra_floodgates_central", confidence: "HIGH" }], note: "經濟部水利署 水門位置（data.gov.tw 32722）；808 點，多為 1999–2000 測量成果，非現況、無啟閉狀態。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "wra-floodgates-central", url: "./geo/wra_floodgates_central.geojson" },
    legend: "wraFloodgatesCentral", popup: "wraFloodgatesCentral", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "中央管河川水門、閘門、疏散門位置（1999–2000 測量，非現況）。",
    topics: ["水利", "水門", "閘門"],
  },
  wraCentralDrainage: {
    key: "wraCentralDrainage", country: "TW", section: { theme: "水資源 Water", group: "水利設施 Water Facilities" }, ...layerName({ zh: "中央管區域排水", alt: "Central Regional Drainage" }), expandable: true,
    color: ATLAS_LAYER_COLORS.wraCentralDrainage, icon: Droplets,
    upstream: { status: "verified", datasets: [{ datasetId: "wra_central_drainage", confidence: "HIGH" }], note: "經濟部水利署 中央管區域排水設施範圍；33 條。" },
    dataClass: "A", source: [
      { kind: "geojson", sourceId: "wra-central-drainage", url: "./geo/wra_central_drainage.geojson" },
      { kind: "geojson", sourceId: "wra-central-drainage-points", url: "./geo/wra_central_drainage.geojson" },
    ],
    legend: "wraCentralDrainage", popup: "wraCentralDrainage", params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "中央管區域排水的設施範圍，點開看流經縣市與起訖。",
    topics: ["水利", "排水"],
  },
  iowStructureMonitoring: {
    key: "iowStructureMonitoring", country: "TW", section: { theme: "水資源 Water", group: "水利設施 Water Facilities" }, ...layerName({ zh: "水利結構監測站", alt: "IoW Structure Monitoring" }), expandable: true,
    color: ATLAS_LAYER_COLORS.iowStructureMonitoring, icon: Activity,
    upstream: { status: "verified", datasets: [{ datasetId: "iow_structure_monitoring_stations", confidence: "HIGH" }], note: "經濟部水利署 IoT 堤防結構安全與閘門監測站（data.gov.tw 142981 等；堤防 27、閘門 75）；站點基底，非即時數值。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "iow-structure-monitoring", url: "./geo/wra_iow_structure_monitoring.geojson" },
    legend: "iowStructureMonitoring", popup: "iowStructureMonitoring", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "堤防與閘門結構安全監測站位置與感測項目。",
    topics: ["水利", "堤防", "監測", "IoT"],
  },
  wraDredgingPoints: {
    key: "wraDredgingPoints", country: "TW", section: { theme: "水資源 Water", group: "水利設施 Water Facilities" }, ...layerName({ zh: "河川疏濬工程", alt: "River Dredging Projects" }), expandable: true,
    color: ATLAS_LAYER_COLORS.wraDredgingPoints, icon: Shovel,
    upstream: { status: "verified", datasets: [{ datasetId: "wra_dredging_points", confidence: "HIGH" }], note: "經濟部水利署 河川疏濬工程（137 件，快照）；113 件座標只到小數 2 位（約 ±1 km）、23 件 1 位、1 件整數度。數量單位來源未註明。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "wra-dredging-points", url: "./geo/wra_dredging_points.geojson" },
    legend: "wraDredgingPoints", popup: "wraDredgingPoints", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "河川疏濬工程點位與執行狀態（座標多為約略，點開看精度）。",
    topics: ["水利", "疏濬", "河川"],
  },
  wraEcologySurveySites: {
    key: "wraEcologySurveySites", country: "TW", section: { theme: "水資源 Water", group: "水利設施 Water Facilities" }, ...layerName({ zh: "河川生態調查站", alt: "River Ecology Survey Sites" }), expandable: true,
    color: ATLAS_LAYER_COLORS.wraEcologySurveySites, icon: Leaf,
    upstream: { status: "verified", datasets: [{ datasetId: "wra_ecology_survey_sites", confidence: "HIGH" }], note: "經濟部水利署 河川生態調查（1995–2019，1,195 站，2019 後停更）；調查紀錄 140,841 筆另存分析倉庫。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "wra-ecology-survey-sites", url: "./geo/wra_ecology_survey_sites.geojson" },
    legend: "wraEcologySurveySites", popup: "wraEcologySurveySites", params: { count: 2, kinds: ["slider", "slider"] },
    description: "河川生態調查站，顏色是調查到的物種數。",
    topics: ["水利", "生態", "河川", "物種"],
  },

  // popup `nuclearStation` 與 key **完全無關**（不是單複數差異）——
  // 同批 1 legend 的 `civilDefenseShelter → policeStation`，只有逐 key 反查 layer id
  // （hazard-nuclear-core / -halo）才看得出來。
  nuclearRadiation: {
    key: "nuclearRadiation",
    country: "TW", section: { theme: "災害 Hazard", group: "核安" },
    ...layerName({ zh: "核安輻射", alt: "Radiation" }),
    expandable: true,
    color: "#22c55e",
    icon: Atom,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "nuclear_radiation_taipower", confidence: "HIGH" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "hazard-nuclear",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "nuclearRadiation",
    popup: "nuclearStation",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "核能電廠周界環境輻射監測即時值（halo + core 雙層）",
    topics: ["災害", "核安", "輻射"],
  },

  // ══════════════════════════════════════════════════════════════
  // 🛰️ 太空 Space 16 層（AR-22 Phase 2 批 5）
  // ══════════════════════════════════════════════════════════════
  // **16 個 key 共用一切**：同一個 hook、同一份 upstream dataset、同一顆 icon、
  // 同一筆 legend（首個 key `satellitesYaogan`，拍板④）、同一個 popup layerType
  // （`satellite` ← layer id `sat-current-point`）、同一組 params（1 slider）。
  // 差異只在 color / label / section.group / description。
  //
  // 這是本工程規模最大的共用：**legend 16 → 1** 與 **popup 16 → 1** 同時發生，
  // 雙雙超過批 3 教育的 `school` 1 對 7。
  //
  // ⚠️ `satellites` 家族**沒有**走自己的 picking（本批預期的風險項）——
  // 它就是一條普通的 GIS_LAYERS 字面條目，`extractGisLayers` 直接抓得到，
  // 不需要像批 1/批 4 那樣補解析器。但這是**逐層打開 hook 讀 addLayer id 之後**
  // 才確定的，不是從「D 體質」推出來的。
  //
  // 色票：16 個在 HANDWRITTEN_LAYER_COLORS 原本就是字面 hex。`satelliteTypes.ts`
  // 的 `SATELLITE_COLORS` 是 **category-keyed**（`cat` 欄位值 → 色）且餵的是
  // hook 內的 match 表達式，`LAYER_COLORS` 從未 import 它 → 照批 2 反向判準寫字面。
  // ⚠️ 兩表的 hex 逐一相同（layer key 與 category 一一對應是巧合的整齊），
  // 但「有沒有在餵 LAYER_COLORS」才是判準，撞色不構成引用理由。

  satellitesTaiwan: {
    key: "satellitesTaiwan",
    country: "TW", section: { theme: "太空 Space", group: "台灣" },
    ...layerName({ zh: "台灣", alt: "FORMOSAT / TRITON / IRIS-C" }),
    expandable: true,
    color: "#4fc3f7",
    icon: Satellite,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "celestrak_satellites", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: { kind: "custom", note: SAT_SOURCE_NOTE },
    legend: "satellitesYaogan",
    popup: "satellite",
    params: { count: 1, kinds: ["slider"] },
    description: "台灣自主衛星（福衛系列光學/雷達、獵風者 GNSS-R、IRIS-C 立方衛星）",
    topics: ["太空", "台灣", "遙測"],
  },

  satellitesYaogan: {
    key: "satellitesYaogan",
    country: "TW", section: { theme: "太空 Space", group: "中國" },
    ...layerName({ zh: "遙感", alt: "Yaogan" }),
    expandable: true,
    color: "#ef5350",
    icon: Satellite,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "celestrak_satellites", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: { kind: "custom", note: SAT_SOURCE_NOTE },
    legend: "satellitesYaogan",
    popup: "satellite",
    params: { count: 1, kinds: ["slider"] },
    description: "中國遙感系列（軍用光學/電子偵察，16 層中數量最大的一支）",
    topics: ["太空", "中國", "偵察"],
  },

  satellitesJilin: {
    key: "satellitesJilin",
    country: "TW", section: { theme: "太空 Space", group: "中國" },
    ...layerName({ zh: "吉林", alt: "Jilin" }),
    expandable: true,
    color: "#ff7043",
    icon: Satellite,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "celestrak_satellites", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: { kind: "custom", note: SAT_SOURCE_NOTE },
    legend: "satellitesYaogan",
    popup: "satellite",
    params: { count: 1, kinds: ["slider"] },
    description: "吉林一號商業遙感星座（長光衛星，高重訪率光學）",
    topics: ["太空", "中國", "商業遙感"],
  },

  satellitesGaofen: {
    key: "satellitesGaofen",
    country: "TW", section: { theme: "太空 Space", group: "中國" },
    ...layerName({ zh: "高分", alt: "Gaofen" }),
    expandable: true,
    color: "#ec407a",
    icon: Satellite,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "celestrak_satellites", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: { kind: "custom", note: SAT_SOURCE_NOTE },
    legend: "satellitesYaogan",
    popup: "satellite",
    params: { count: 1, kinds: ["slider"] },
    description: "高分系列（國家高分辨率對地觀測，民用掛名的軍民兩用）",
    topics: ["太空", "中國", "對地觀測"],
  },

  satellitesTJS: {
    key: "satellitesTJS",
    country: "TW", section: { theme: "太空 Space", group: "中國" },
    ...layerName({ zh: "TJS / TJSW GEO 情報" }),
    expandable: true,
    color: "#ba68c8",
    icon: Satellite,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "celestrak_satellites", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: { kind: "custom", note: SAT_SOURCE_NOTE },
    legend: "satellitesYaogan",
    popup: "satellite",
    params: { count: 1, kinds: ["slider"] },
    description: "通信技術試驗衛星（GEO 靜止軌道，普遍研判為預警/訊號情報）",
    topics: ["太空", "中國", "GEO"],
  },

  satellitesBeidou: {
    key: "satellitesBeidou",
    country: "TW", section: { theme: "太空 Space", group: "中國" },
    ...layerName({ zh: "北斗", alt: "BD-3 PNT" }),
    expandable: true,
    color: "#5e7ce2",
    icon: Satellite,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "celestrak_satellites", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: { kind: "custom", note: SAT_SOURCE_NOTE },
    legend: "satellitesYaogan",
    popup: "satellite",
    params: { count: 1, kinds: ["slider"] },
    description: "北斗三號導航星座（PNT 定位授時，MEO/IGSO/GEO 混合軌道）",
    topics: ["太空", "中國", "導航"],
  },

  satellitesShiyan: {
    key: "satellitesShiyan",
    country: "TW", section: { theme: "太空 Space", group: "中國" },
    ...layerName({ zh: "試驗", alt: "Shiyan / Shijian" }),
    expandable: true,
    color: "#9e9e9e",
    icon: Satellite,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "celestrak_satellites", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: { kind: "custom", note: SAT_SOURCE_NOTE },
    legend: "satellitesYaogan",
    popup: "satellite",
    params: { count: 1, kinds: ["slider"] },
    description: "試驗/實踐系列（技術驗證掛名，含在軌操作與變軌測試）",
    topics: ["太空", "中國", "試驗"],
  },

  satellitesUSA: {
    key: "satellitesUSA",
    country: "TW", section: { theme: "太空 Space", group: "國際偵察" },
    ...layerName({ zh: "美國", alt: "KH / BlackSky / Planet" }),
    expandable: true,
    color: "#93c5fd",
    icon: Satellite,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "celestrak_satellites", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: { kind: "custom", note: SAT_SOURCE_NOTE },
    legend: "satellitesYaogan",
    popup: "satellite",
    params: { count: 1, kinds: ["slider"] },
    description: "美國偵察與商業遙感（KH 鎖眼系列 + BlackSky / Planet 高重訪）",
    topics: ["太空", "美國", "偵察"],
  },

  satellitesJapan: {
    key: "satellitesJapan",
    country: "TW", section: { theme: "太空 Space", group: "國際偵察" },
    ...layerName({ zh: "日本", alt: "IGS / ALOS" }),
    expandable: true,
    color: "#fb7185",
    icon: Satellite,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "celestrak_satellites", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: { kind: "custom", note: SAT_SOURCE_NOTE },
    legend: "satellitesYaogan",
    popup: "satellite",
    params: { count: 1, kinds: ["slider"] },
    description: "日本情報收集衛星 IGS 與陸域觀測 ALOS 系列",
    topics: ["太空", "日本", "偵察"],
  },

  satellitesRussia: {
    key: "satellitesRussia",
    country: "TW", section: { theme: "太空 Space", group: "國際偵察" },
    ...layerName({ zh: "俄羅斯", alt: "PERSONA / RESURS / COSMOS" }),
    expandable: true,
    color: "#a8a29e",
    icon: Satellite,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "celestrak_satellites", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: { kind: "custom", note: SAT_SOURCE_NOTE },
    legend: "satellitesYaogan",
    popup: "satellite",
    params: { count: 1, kinds: ["slider"] },
    description: "俄羅斯偵察與資源觀測（PERSONA 光學、RESURS、COSMOS 軍用編號）",
    topics: ["太空", "俄羅斯", "偵察"],
  },

  satellitesIndia: {
    key: "satellitesIndia",
    country: "TW", section: { theme: "太空 Space", group: "國際偵察" },
    ...layerName({ zh: "印度", alt: "CARTOSAT / RISAT / EOS" }),
    expandable: true,
    color: "#f59e0b",
    icon: Satellite,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "celestrak_satellites", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: { kind: "custom", note: SAT_SOURCE_NOTE },
    legend: "satellitesYaogan",
    popup: "satellite",
    params: { count: 1, kinds: ["slider"] },
    description: "印度對地觀測（CARTOSAT 製圖、RISAT 雷達、EOS 系列）",
    topics: ["太空", "印度", "對地觀測"],
  },

  satellitesKorea: {
    key: "satellitesKorea",
    country: "TW", section: { theme: "太空 Space", group: "國際偵察" },
    ...layerName({ zh: "韓國", alt: "KOMPSAT" }),
    expandable: true,
    color: "#2dd4bf",
    icon: Satellite,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "celestrak_satellites", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: { kind: "custom", note: SAT_SOURCE_NOTE },
    legend: "satellitesYaogan",
    popup: "satellite",
    params: { count: 1, kinds: ["slider"] },
    description: "南韓多用途實用衛星 KOMPSAT（阿里郎系列，光學 + SAR）",
    topics: ["太空", "南韓", "遙測"],
  },

  satellitesFrance: {
    key: "satellitesFrance",
    country: "TW", section: { theme: "太空 Space", group: "國際偵察" },
    ...layerName({ zh: "法國", alt: "CSO / PLEIADES / ELISA" }),
    expandable: true,
    color: "#3b82f6",
    icon: Satellite,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "celestrak_satellites", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: { kind: "custom", note: SAT_SOURCE_NOTE },
    legend: "satellitesYaogan",
    popup: "satellite",
    params: { count: 1, kinds: ["slider"] },
    description: "法國軍用光學 CSO、商業 PLEIADES 與電子情報 ELISA",
    topics: ["太空", "法國", "偵察"],
  },

  satellitesGermany: {
    key: "satellitesGermany",
    country: "TW", section: { theme: "太空 Space", group: "國際偵察" },
    ...layerName({ zh: "德國", alt: "SAR-Lupe / SARah" }),
    expandable: true,
    color: "#fde047",
    icon: Satellite,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "celestrak_satellites", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: { kind: "custom", note: SAT_SOURCE_NOTE },
    legend: "satellitesYaogan",
    popup: "satellite",
    params: { count: 1, kinds: ["slider"] },
    description: "德國軍用雷達偵察星座 SAR-Lupe 與後繼 SARah",
    topics: ["太空", "德國", "SAR"],
  },

  satellitesItaly: {
    key: "satellitesItaly",
    country: "TW", section: { theme: "太空 Space", group: "國際偵察" },
    ...layerName({ zh: "義大利", alt: "COSMO-SkyMed" }),
    expandable: true,
    color: "#34d399",
    icon: Satellite,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "celestrak_satellites", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: { kind: "custom", note: SAT_SOURCE_NOTE },
    legend: "satellitesYaogan",
    popup: "satellite",
    params: { count: 1, kinds: ["slider"] },
    description: "義大利 COSMO-SkyMed X 波段 SAR 星座（軍民兩用）",
    topics: ["太空", "義大利", "SAR"],
  },

  satellitesIsrael: {
    key: "satellitesIsrael",
    country: "TW", section: { theme: "太空 Space", group: "國際偵察" },
    ...layerName({ zh: "以色列", alt: "Ofeq / EROS" }),
    expandable: true,
    color: "#c4b5fd",
    icon: Satellite,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "celestrak_satellites", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: { kind: "custom", note: SAT_SOURCE_NOTE },
    legend: "satellitesYaogan",
    popup: "satellite",
    params: { count: 1, kinds: ["slider"] },
    description: "以色列偵察衛星 Ofeq 與商業遙感 EROS",
    topics: ["太空", "以色列", "偵察"],
  },

  // ══════════════════════════════════════════════════════════════════
  //  🌤️ 環境氣候 Environment（Phase 2 批 6・19 層）
  // ══════════════════════════════════════════════════════════════════
  //
  // 四個子群體質截然不同：
  //   氣象 6 —— 1 A + 1 B + 4 D（影像/3D/網格全走自建 source）
  //   空品 3 —— 全 D（兩支 Supabase RPC 點層 + 一支 raster image source）
  //   環境污染 4 —— 全 B PMTiles，與試點 pollutionFacility 同主題
  //   都市樹木 6 —— B 4 + A 2
  //
  // ⚠️ 色票拍板①：19 層在 `HANDWRITTEN_LAYER_COLORS` 原本就是字面 hex，
  //    `pollutionTypes` / `temperatureGridTypes` / `microSensorTypes` 匯出的都是
  //    **表達式 / band 分色資料**（severity-keyed、溫度級距、PM2.5 級距），
  //    `LAYER_COLORS` 從未 import 它們 → 一律寫字面 hex，無 spread 可刪。
  //
  // ⚠️ legend 拍板④的例外條款（批 5 精煉）在本批第二次適用：
  //    `pollutionSite` 與試點 `pollutionFacility` **同一筆 LEGEND_REGISTRY entry**
  //    （PollutionSeverityLegend）→ 沿用試點的 freeform id `"pollution"`。
  //    但**裁處 3 層是另一筆 entry、另一個元件** → 不屬於 pollution 家族，
  //    照機械規則取自家 entry 首 key `"pollutionPenaltyCritical"`。
  //    （backlog 批 6 欄寫「環境污染 4 層沿用 pollution」是過度概括，
  //      4 層裡只有 pollutionSite 適用 —— 規則背後 load-bearing 的是
  //      「共用元件 ⇔ 共用 id」，不是「同一個子群」。）

  weatherStations: {
    key: "weatherStations",
    country: "TW", section: { theme: "環境氣候 Environment", group: "氣象" },
    ...layerName({ zh: "氣象站", alt: "Weather Station" }),
    expandable: true,
    color: "#4dd0e1",
    icon: CloudSun,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "weather", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "weather-stations",
      url: "./geo/weather_stations.geojson",
    },
    legend: null,
    popup: "weatherStation",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "中央氣象署地面氣象測站點位（點擊看站點屬性；即時觀測尚未接入）",
    topics: ["環境", "氣象", "測站"],
  },

  // 衛星雲圖 / 雷達回波是同一支 hook 的兩個 dataset：Supabase RPC 取 frame 清單 →
  // createCwaImageryLayer 建 Mapbox image source（非 OVERLAY_REGISTRY）→ 依 timeStore 換圖。
  cwaCloudImagery: {
    key: "cwaCloudImagery",
    country: "TW", section: { theme: "環境氣候 Environment", group: "氣象" },
    ...layerName({ zh: "衛星雲圖", alt: "Cloud Imagery" }),
    expandable: true,
    color: "#b0c4de",
    icon: Cloud,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "cwa_satellite", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useCwaImageryLayer：Supabase RPC get_cwa_imagery_list / get_cwa_imagery_frame 取 CWA dataset O-C0042-004 的逐時影像 → createCwaImageryLayer 建 image source + raster layer（cwa-cloud-src / cwa-cloud-layer），依 timeStore 切 frame —— 非 OVERLAY_REGISTRY",
    },
    legend: null,
    popup: null,
    params: { count: 1, kinds: ["slider"] },
    description: "中央氣象署真彩色衛星雲圖（逐時影像疊圖，隨時間軸播放）",
    topics: ["環境", "氣象", "衛星影像"],
  },

  cwaRadarImagery: {
    key: "cwaRadarImagery",
    country: "TW", section: { theme: "環境氣候 Environment", group: "氣象" },
    ...layerName({ zh: "雷達回波", alt: "Radar Imagery" }),
    expandable: true,
    color: "#4fc3f7",
    icon: CloudRain,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "cwa_satellite", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "同 cwaCloudImagery 的 useCwaImageryLayer，dataset O-A0058-005，source/layer 為 cwa-radar-src / cwa-radar-layer —— 非 OVERLAY_REGISTRY",
    },
    legend: null,
    popup: null,
    params: { count: 1, kinds: ["slider"] },
    description: "中央氣象署雷達回波合成圖（降雨強度，隨時間軸播放）",
    topics: ["環境", "氣象", "雷達"],
  },

  // 溫度波（3D）與溫度網格（2D fill）**共用同一份 RPC 資料**，差別只在呈現方式。
  temperatureWave: {
    key: "temperatureWave",
    country: "TW", section: { theme: "環境氣候 Environment", group: "氣象" },
    ...layerName({ zh: "溫度波", alt: "Temperature Wave" }),
    expandable: true,
    color: "#ff6b35",
    icon: Thermometer,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "weather", confidence: "MED" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "Three.js CustomLayer（temperatureWaveCustomLayer + TemperatureWaveScene，layer id temperature-wave-3d）：Supabase RPC get_temperature_grid_info / get_temperature_frames 取 0.03° 網格逐時溫度場 → 頂點高度依溫度起伏 —— 非 OVERLAY_REGISTRY",
    },
    legend: "temperatureWave",
    popup: null,
    params: { count: 2, kinds: ["toggle", "slider"] },
    description: "全台氣溫場的 3D 起伏波形（高度＝溫度，隨時間軸變形）",
    topics: ["環境", "氣象", "溫度", "3D"],
  },

  temperatureGrid: {
    key: "temperatureGrid",
    country: "TW", section: { theme: "環境氣候 Environment", group: "氣象" },
    ...layerName({ zh: "溫度網格", alt: "Temperature Grid" }),
    expandable: true,
    color: "#f46d43",
    icon: Grid3x3,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "weather", confidence: "MED" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "temperatureGridLayerFactory 自建 source temperature-grid-src + fill layer temperature-grid-fill：與 temperatureWave 共用同一份 RPC 網格資料，幾何只建一次、時間變化全走 setFeatureState（8k polygon 重建會卡死）—— 非 OVERLAY_REGISTRY",
    },
    legend: "temperatureGrid",
    popup: "temperatureGrid",
    params: { count: 1, kinds: ["slider"] },
    description: "全台氣溫場的 2D 方格色階（10 級 step 分色，點擊讀該格溫度）",
    topics: ["環境", "氣象", "溫度"],
  },

  // ⚠️ raster PMTiles → 無 sourceLayer（同批 3 的 canopyHeight）。
  urbanHeat: {
    key: "urbanHeat",
    country: "TW", section: { theme: "都市分析 Urban Analysis", group: "都市熱島 Urban Heat" },
    ...layerName({ zh: "都市熱島", alt: "Urban Heat" }),
    expandable: true,
    color: "#b2182b",
    icon: ThermometerSun,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "urban_heat_lst", confidence: "HIGH" }],
      note: "都市熱島地表溫度 raster PMTiles（Landsat 8/9 C2 L2 ST_B10 2019–2025 暖季合成，經 Microsoft Planetary Computer STAC；public/environment/urban_heat_lst_taiwan.pmtiles）。",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "urban-heat-lst",
      url: "./environment/urban_heat_lst_taiwan.pmtiles",
      minzoom: 6,
      maxzoom: 11,
    },
    legend: "urbanHeat",
    // W2：值編碼 raster 的點擊讀值探針（rasterProbeSampler，對標 climateFieldSampler）。
    // urbanHeat 與 canopyHeight 共用 `rasterProbe` 一個 layerType —— 兩層可能同時開啟，
    // 一次點擊就該同時得到兩個讀數（同 climateField 的風場/海流）。
    // 解碼：ΔT(K)=R/5−30、°C=G/4+10（urbanHeatTypes.ts 檔頭，與上游 encoding.json 同源）；A<128 為 nodata。
    popup: "rasterProbe",
    params: { count: 2, kinds: ["select", "slider"] },
    description: "地表溫度熱島強度（Landsat 熱紅外暖季合成，raster 切片）",
    topics: ["環境", "熱島", "衛星影像"],
  },

  aqiImagery: {
    key: "aqiImagery",
    country: "TW", section: { theme: "環境氣候 Environment", group: "空品" },
    ...layerName({ zh: "空氣品質色階", alt: "AQI Raster" }),
    expandable: true,
    color: "#8bc34a",
    icon: Wind,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "air_quality", confidence: "MED" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useAqiImageryLayer：Supabase RPC get_aqi_imagery_frames_batch 取 airtw 色階圖 24h frames → 複用 createCwaImageryLayer 建 image source + raster layer（aqi-imagery-src / aqi-imagery-layer）—— 非 OVERLAY_REGISTRY",
    },
    legend: "aqiImagery",
    popup: null,
    params: { count: 1, kinds: ["slider"] },
    description: "環境部空氣品質內插色階圖（全台面狀 AQI，隨時間軸播放）",
    topics: ["環境", "空品", "AQI"],
  },

  // ⚠️ params: null —— 測站點位本身有意沒有控件（數值圖層是 aqiImagery /
  //    aqiMicroSensors）。THEMES 仍是 expandable: true，兩者的不一致是現況，
  //    搬移不夾帶修正。（Phase 4 前這件事寫在 useLayerParamsRuntime 的
  //    `return []` 字面上，現已收束到本欄位。）
  aqiStations: {
    key: "aqiStations",
    country: "TW", section: { theme: "環境氣候 Environment", group: "空品" },
    ...layerName({ zh: "空氣品質測站", alt: "AQI Station" }),
    expandable: true,
    color: "#00bcd4",
    icon: CircleDot,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "air_quality", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useAqiStationsLayer：Supabase RPC get_aqi_stations_at / get_aqi_stations_latest → 自建 source aqi-stations-src + 2 layer（aqi-stations-glow / aqi-stations-circle）—— 非 OVERLAY_REGISTRY",
    },
    legend: "aqiImagery",
    popup: "aqiStation",
    params: null,
    description: "環境部空品測站即時 AQI（點擊看該站六項污染物讀值）",
    topics: ["環境", "空品", "測站"],
  },

  aqiMicroSensors: {
    key: "aqiMicroSensors",
    country: "TW", section: { theme: "環境氣候 Environment", group: "空品" },
    ...layerName({ zh: "微型感測器", alt: "Micro Sensors" }),
    expandable: true,
    color: "#7e57c2",
    icon: Activity,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "air_quality", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useMicroSensorsLayer：Supabase RPC get_micro_sensors_latest_packed（mig 595，未套時退回 get_micro_sensors_latest；只回最近 1 小時有觀測的點；5 分鐘 refetch）→ 自建 source aqi-micro-src + 1 layer（aqi-micro-circle；2026-10-02 R5 取消聚合）—— 非 OVERLAY_REGISTRY；圖例另讀 get_micro_sensor_sources 顯示來源停更（gis-platform mig 573）",
    },
    legend: "aqiMicroSensors",
    popup: "microSensor",
    params: { count: 2, kinds: ["select", "slider"] },
    description: "環境部與臺中市微型感測器即時 PM2.5，約 9,000 點；溫度、濕度只有臺中市",
    topics: ["環境", "空品", "公民科學"],
  },

  // 六層刻意保持獨立：測站／群眾量測／法定分類／裁處／設備清單不可合成噪音分數。
  officialNoiseMonitoring: {
    key: "officialNoiseMonitoring",
    country: "TW", section: { theme: "環境氣候 Environment", group: "噪音／聲響 Noise" },
    ...layerName({ zh: "官方噪音測站", alt: "Official Monitoring" }),
    expandable: true,
    color: NOISE_LAYER_COLORS.officialNoiseMonitoring,
    icon: Volume2,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "official_noise_monitoring", confidence: "HIGH" }],
      processing: "320 unique stations／426 mixed-grain features；最近可用 30 日窗內實際回報樣本的聲能平均",
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "official-noise-monitoring",
      url: "./environment/official_noise_monitoring.geojson",
    },
    legend: "officialNoiseMonitoring",
    popup: "officialNoiseMonitoring",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "官方站點最近可用視窗內的實際回報樣本 LAeq；非完整連續月均值，無已驗 dB 站仍保留",
    topics: ["環境", "噪音", "官方測站", "LAeq", "時間涵蓋率"],
  },

  noiseCaptureGrid: {
    key: "noiseCaptureGrid",
    country: "TW", section: { theme: "環境氣候 Environment", group: "噪音／聲響 Noise" },
    ...layerName({ zh: "公民格網", qualifier: "NoiseCapture" }),
    expandable: true,
    color: NOISE_LAYER_COLORS.noiseCaptureGrid,
    icon: Grid3x3,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "noise_capture_grid", confidence: "HIGH" }],
      processing: "rolling 365 天品質門檻；1 km／500 m／250 m = 1／1／3 格，5/5 provisional",
    },
    dataClass: "B",
    source: [
      {
        kind: "pmtiles", sourceId: "noise-capture-grid",
        url: "./environment/noise_capture_grid.pmtiles", sourceLayer: "noise_capture_1000m",
        minzoom: 7, maxzoom: 15,
      },
      {
        kind: "pmtiles", sourceId: "noise-capture-grid",
        url: "./environment/noise_capture_grid.pmtiles", sourceLayer: "noise_capture_500m",
        minzoom: 7, maxzoom: 15,
      },
      {
        kind: "pmtiles", sourceId: "noise-capture-grid",
        url: "./environment/noise_capture_grid.pmtiles", sourceLayer: "noise_capture_250m",
        minzoom: 7, maxzoom: 15,
      },
    ],
    legend: "noiseCaptureGrid",
    popup: "noiseCaptureGrid",
    params: { count: 1, kinds: ["slider"] },
    description: "NoiseCapture／Noise-Planet rolling-365 公民科學格網；高度稀疏且 provisional，留白不代表安靜或 0 dB",
    topics: ["環境", "噪音", "公民科學", "NoiseCapture", "ODbL", "provisional"],
  },

  noiseControlZones: {
    key: "noiseControlZones",
    country: "TW", section: { theme: "環境氣候 Environment", group: "噪音／聲響 Noise" },
    ...layerName({ zh: "噪音管制區", alt: "Control Zones" }),
    expandable: true,
    color: NOISE_LAYER_COLORS.noiseControlZones,
    icon: LandPlot,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "noise_control_zones", confidence: "HIGH" }],
      processing: "臺中 113 年官方 polygon；原始 geometry 拓樸修復不等於改畫法定邊界",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles", sourceId: "noise-control-zones",
      url: "./environment/noise_control_zones.pmtiles", sourceLayer: "noise_control_zones",
      minzoom: 6, maxzoom: 15,
    },
    legend: "noiseControlZones",
    popup: "noiseControlZones",
    params: { count: 2, kinds: ["multiSelect", "slider"] },
    description: "臺中 v1 第一至第四類法定噪音管制區；類別不是實測聲音大小",
    topics: ["環境", "噪音", "法定管制區", "臺中"],
  },

  aviationNoiseZones: {
    key: "aviationNoiseZones",
    country: "TW", section: { theme: "環境氣候 Environment", group: "噪音／聲響 Noise" },
    ...layerName({ zh: "航空噪音法定里別", alt: "Aviation Zones" }),
    expandable: true,
    color: NOISE_LAYER_COLORS.aviationNoiseZones,
    icon: PlaneTakeoff,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "aviation_noise_zones", confidence: "HIGH" }],
      processing: "桃園／高雄法定村里 membership join 2026-06-26 NLSC 村里界；admin_join，非 DNL contour",
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "aviation-noise-zones",
      url: "./environment/aviation_noise_zones.geojson",
    },
    legend: "aviationNoiseZones",
    popup: "aviationNoiseZones",
    params: { count: 1, kinds: ["slider"] },
    description: "桃園／高雄 v1 航空噪音法定村里 membership；不是 DNL 實測等噪音線",
    topics: ["環境", "噪音", "航空", "法定里別", "行政區 join"],
  },

  noiseEnforcementEvents: {
    key: "noiseEnforcementEvents",
    country: "TW", section: { theme: "環境氣候 Environment", group: "噪音／聲響 Noise" },
    ...layerName({ zh: "噪音裁處事件", alt: "Enforcement" }),
    expandable: true,
    color: NOISE_LAYER_COLORS.noiseEnforcementEvents,
    icon: Gavel,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "pollution_source", confidence: "HIGH" }],
      processing: "重用既有 pollution_penalties.pmtiles，固定 event_medium=noise；不建立第二份資產",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles", sourceId: "pollution-penalty",
      url: "./geo/pollution_penalties.pmtiles", sourceLayer: "pollution_penalties",
      minzoom: 5, maxzoom: 14,
    },
    legend: "noiseEnforcementEvents",
    popup: "noiseEnforcementEvents",
    params: { count: 3, kinds: ["palette", "slider", "slider"] },
    description: "官方噪音裁處事件與罰鍰（固定 noise subset）；不是 dB 觀測或聲音強度",
    topics: ["環境", "噪音", "裁處", "罰鍰"],
  },

  soundCameraLocations: {
    key: "soundCameraLocations",
    country: "TW", section: { theme: "環境氣候 Environment", group: "噪音／聲響 Noise" },
    ...layerName({ zh: "聲音照相設備", alt: "Sound Camera" }),
    expandable: true,
    color: NOISE_LAYER_COLORS.soundCameraLocations,
    icon: Camera,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "sound_camera_locations", confidence: "HIGH" }],
      processing: "333 筆官方清單；只畫 267 筆 is_renderable=true，66 pending 不以行政區中心補位",
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "sound-camera-locations",
      url: "./environment/sound_camera_locations.geojson",
    },
    legend: "soundCameraLocations",
    popup: "soundCameraLocations",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "臺南／彰化官方設備或執法路段清單；定位精度混合，不代表即時啟用、違規事件位置或 dB",
    topics: ["環境", "噪音", "聲音照相", "定位精度", "設備清單"],
  },

  // 水質與污水 4 層（taipei-gis-analytics output/environment-layers，2026-10-02 快照，隨 dist 打包）。
  riverRpiStations: {
    key: "riverRpiStations",
    country: "TW", section: { theme: "環境氣候 Environment", group: "水質與污水 Water Quality" },
    ...layerName({ zh: "河川污染指數測站", alt: "River RPI" }),
    expandable: true,
    color: ENVIRONMENT_LAYER_COLORS.riverRpiStations,
    icon: Waves,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "river_rpi_stations", confidence: "HIGH" }],
      processing: "311 站；每站最新一筆有 RPI 的採樣與近 12 個月平均；低於偵測極限保留「<」",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "river-rpi-stations", url: "./environment/river_rpi_stations.geojson" },
    legend: "riverRpiStations",
    popup: "riverRpiStations",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "環境部河川水質監測站最新河川污染指數（RPI）官方四級；月更、約延遲 2 個月，無 RPI 不代表乾淨",
    topics: ["環境", "水質", "河川", "RPI", "監測站"],
  },
  waterQualityStations: {
    key: "waterQualityStations",
    country: "TW", section: { theme: "環境氣候 Environment", group: "水質與污水 Water Quality" },
    ...layerName({ zh: "水質監測站", alt: "Water Quality" }),
    expandable: true,
    color: ENVIRONMENT_LAYER_COLORS.waterQualityStations,
    icon: FlaskConical,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "water_quality_stations", confidence: "HIGH" }],
      processing: "2,449 站排除無座標／(0,0)／台灣外 607 站後 1,842 站；最新採樣日來自讀值表",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "water-quality-stations", url: "./environment/water_quality_stations.geojson" },
    legend: "waterQualityStations",
    popup: "waterQualityStations",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "環境部、水利署與臺北翡翠水庫的河川／地下水／水庫水質監測站點位；無讀值的站以中空點保留",
    topics: ["環境", "水質", "地下水", "水庫", "監測站"],
  },
  sewageTreatmentPlants: {
    key: "sewageTreatmentPlants",
    country: "TW", section: { theme: "環境氣候 Environment", group: "水質與污水 Water Quality" },
    ...layerName({ zh: "公共污水處理廠", alt: "Sewage Plants" }),
    expandable: true,
    color: ENVIRONMENT_LAYER_COLORS.sewageTreatmentPlants,
    icon: Factory,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "sewage_treatment_plants", confidence: "MED" }],
      processing: "內政部 82 廠地址經 Google geocode；14 處為幾何中心／約略位置",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "sewage-treatment-plants", url: "./environment/sewage_treatment_plants.geojson" },
    legend: "sewageTreatmentPlants",
    popup: "sewageTreatmentPlants",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "內政部公共污水處理廠位置（地址定位）；位置不確定者以淡色中空點標示",
    topics: ["環境", "污水", "下水道", "處理廠"],
  },
  // ≠ waterProtectionZones（水利署依自來水法劃設的自來水水質水量保護區）：法源、主管機關、範圍皆不同，不合併、不同色。
  drinkingWaterProtectionZones: {
    key: "drinkingWaterProtectionZones",
    country: "TW", section: { theme: "環境氣候 Environment", group: "水質與污水 Water Quality" },
    ...layerName({ zh: "飲用水水源保護區", alt: "Drinking Water", qualifier: "環境部" }),
    expandable: true,
    color: ENVIRONMENT_LAYER_COLORS.drinkingWaterProtectionZones,
    icon: Droplet,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "drinking_water_protection_zones", confidence: "HIGH" }],
      processing: "134 面（保護區 87／取水口一定距離 47）；2026-07-20 上傳版，20 m 簡化",
    },
    dataClass: "A",
    source: [
      { kind: "geojson", sourceId: "drinking-water-protection-zones", url: "./environment/drinking_water_protection_zones.geojson" },
      { kind: "geojson", sourceId: "drinking-water-protection-zones-points", url: "./environment/drinking_water_protection_zones.geojson" },
    ],
    legend: "drinkingWaterProtectionZones",
    popup: "drinkingWaterProtectionZones",
    params: { count: 4, kinds: ["select", "multiSelect", "slider", "slider"] },
    description: "環境部依飲用水管理條例公告的飲用水水源水質保護區與取水口一定距離；不同於水利署自來水水質水量保護區",
    topics: ["環境", "水質", "飲用水", "保護區"],
  },

  // ── 環境第二波（2026-10-02）：5 個靜態 GeoJSON（taipei-gis-analytics data/processed，隨 dist 打包）──
  seaWaterQualityStations: {
    key: "seaWaterQualityStations",
    country: "TW", section: { theme: "環境氣候 Environment", group: "水質與污水 Water Quality" },
    ...layerName({ zh: "海域水質測站", alt: "Sea Water" }),
    expandable: true,
    color: ENVIRONMENT_LAYER_COLORS.seaWaterQualityStations,
    icon: Droplets,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "sea_water_quality_stations", confidence: "HIGH" }],
      processing: "250 站號（含離島，站號含採樣深度）每站最新一次採樣全項目；<偵測極限保留極限值＋旗標，ND／未測為 null",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "sea-water-quality-stations", url: "./environment/sea_water_quality_stations.geojson" },
    legend: "seaWaterQualityStations",
    popup: "seaWaterQualityStations",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "海洋委員會國家海域水質測站最新一次採樣（約每季）；顏色為甲乙丙海域環境分類，過期站以中空灰點保留",
    topics: ["環境", "水質", "海域", "海洋", "監測站"],
  },
  riverRpiSegments: {
    key: "riverRpiSegments",
    country: "TW", section: { theme: "環境氣候 Environment", group: "水質與污水 Water Quality" },
    ...layerName({ zh: "河川污染指數河段（推估）", alt: "River RPI Segments" }),
    expandable: true,
    color: ENVIRONMENT_LAYER_COLORS.riverRpiSegments,
    icon: Spline,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "river_rpi_segments", confidence: "MED" }],
      processing: "全台 54 個有 RPI 測站的流域、311 站→301 河段（10 站未成段：8 站找不到 200 m 內同流域河線僅留點位、2 站河段長度為 0 不畫）；測站代表其下游至下一站（推估，非實測內插）；測站河名與 OSM 河線同名者直接對應，其餘 61 站依位置改派 200 m 內同流域最近河線；跨流域以水利署流域範圍面判定；中心線與流向取自 OSM（ODbL）",
      note: "推估河段；僅有測站的河川著色；感潮只在淡水河／高屏溪標示，其餘近河口段可能感潮；部分河段帶待複核事項（popup 白話揭露）",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "river-rpi-segments", url: "./environment/river_rpi_segments.geojson" },
    legend: "riverRpiSegments",
    popup: "riverRpiSegments",
    params: { count: 2, kinds: ["slider", "select"] },
    description: "全台河川污染指數（RPI）推估河段：以測站代表下游至下一站，可切換最新一次／近 12 月平均；河名改派與待複核事項見 popup；© OpenStreetMap contributors (ODbL)",
    topics: ["環境", "水質", "河川", "RPI", "河川污染", "推估"],
  },
  pm25ManualStations: {
    key: "pm25ManualStations",
    country: "TW", section: { theme: "環境氣候 Environment", group: "空品" },
    ...layerName({ zh: "PM2.5 手動採樣站", alt: "PM2.5 Manual" }),
    expandable: true,
    color: ENVIRONMENT_LAYER_COLORS.pm25ManualStations,
    icon: Wind,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "pm25_manual_stations", confidence: "MED" }],
      processing: "45 站；近 12 月有效樣本平均（手動濾紙秤重，約每 3 天 1 筆）；座標＝同名空品自動站",
      note: "座標不是手動採樣器實際位置；14 站停測",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "pm25-manual-stations", url: "./environment/pm25_manual_stations.geojson" },
    legend: "pm25ManualStations",
    popup: "pm25ManualStations",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "環境部 PM2.5 手動採樣（約每 3 天 1 筆日平均，非即時）近 12 月平均；座標為同名自動站，停測站以中空灰點保留",
    topics: ["環境", "空品", "PM2.5", "監測站"],
  },
  dioxinStations: {
    key: "dioxinStations",
    country: "TW", section: { theme: "環境氣候 Environment", group: "空品" },
    ...layerName({ zh: "環境空氣戴奧辛測站", alt: "Dioxin" }),
    expandable: true,
    color: ENVIRONMENT_LAYER_COLORS.dioxinStations,
    icon: Biohazard,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "dioxin_stations", confidence: "MED" }],
      processing: "33 站最新一次採樣（pg I-TEQ/m3，約每半年 1–2 次）；座標＝同編號空品站",
      note: "實際採樣點（採樣地址）是否與空品站同址未驗證",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "dioxin-stations", url: "./environment/dioxin_stations.geojson" },
    legend: "dioxinStations",
    popup: "dioxinStations",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "環境部環境空氣戴奧辛定期採樣（約每半年）最新值；過期站以中空灰點保留",
    topics: ["環境", "空品", "戴奧辛", "監測站"],
  },
  incineratorEmissions: {
    key: "incineratorEmissions",
    country: "TW", section: { theme: "環境氣候 Environment", group: "環境污染" },
    ...layerName({ zh: "焚化廠空污監測", alt: "Incinerators" }),
    expandable: true,
    color: ENVIRONMENT_LAYER_COLORS.incineratorEmissions,
    icon: Factory,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "incinerator_emissions", confidence: "HIGH" }],
      processing: "25 廠最新申報月各污染物；戴奧辛為各爐最近一次有效檢測；廠座標沿用 waste_facilities 焚化爐點",
      note: "未與排放標準比對；粉塵多數月份未申報（null 非 0）；2 廠無廠址未畫",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "incinerator-emissions", url: "./environment/incinerator_emissions.geojson" },
    legend: "incineratorEmissions",
    popup: "incineratorEmissions",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "環境部焚化廠空污監測（月報）：以氮氧化物 NOx 著色，戴奧辛、粉塵、不透光率等照實列在 popup",
    topics: ["環境", "污染", "焚化廠", "空污", "戴奧辛"],
  },

  // ── 環境第二波：即時 4 層（public RPC，migration 419–422；當下快照，不接 timeStore）──
  nuscGammaRadiation: {
    key: "nuscGammaRadiation",
    country: "TW", section: { theme: "環境氣候 Environment", group: "環境污染" },
    ...layerName({ zh: "環境輻射", alt: "Gamma", qualifier: "核安會" }),
    expandable: true,
    color: ENVIRONMENT_LAYER_COLORS.nuscGammaRadiation,
    icon: Radiation,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "radiation_realtime_nusc", confidence: "HIGH" }],
      processing: "RPC get_nusc_gamma_latest(p_stale_minutes=30)；每站最新一筆，15 分鐘輪詢",
      note: "analytics registry id environment.radiation_realtime_nusc；≠ 台電核設施周界 nuclearRadiation",
    },
    dataClass: "C",
    source: { kind: "supabase", sourceId: "nusc-gamma-radiation", fallbackUrl: "./geo/_empty.geojson" },
    legend: "nuscGammaRadiation",
    popup: "nuscGammaRadiation",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "核安會全國環境輻射即時監測（μSv/h，15 分鐘）；與台電核電廠周界輻射（災害・核安）為不同測站網",
    topics: ["環境", "輻射", "核安會", "即時"],
  },
  gibsNightLights: {
    key: "gibsNightLights",
    country: "WORLD", section: { theme: "全球環境 Global Environment", group: "夜間燈光 Night Lights" },
    ...layerName({ zh: "衛星夜光", alt: "Night Lights", qualifier: "NASA GIBS" }),
    expandable: true,
    color: GIBS_NIGHT_LIGHTS_LAYER_COLOR,
    icon: Moon,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "瀏覽器直連 NASA GIBS WMTS（epsg3857/best，GoogleMapsCompatible_Level8，z0–8）：VIIRS_Night_Lights（2012-01-01／2016-01-01）／VIIRS_Black_Marble（2016-01-01）；日期固定、不接時間軸",
      note: "NASA GIBS 致謝文（attribution 原文照登）；年度合成影像，只能看不能量化；不入我們的 DB／倉庫",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useGibsNightLightsLayer：raster source（gibs-night-lights-src，tiles 模板 {z}/{y}/{x}，maxzoom 8）＋ raster layer（插在第一個 symbol 下方）；切樣式時 setTiles —— 非 OVERLAY_REGISTRY",
    },
    legend: "gibsNightLights",
    popup: null,
    params: { count: 2, kinds: ["slider", "select"] },
    description: "NASA 衛星夜間燈光（VIIRS；2012／2016 年合成影像，只能看不能量化；不是逐時開燈）",
    topics: ["世界", "環境", "光害", "夜光", "衛星"],
  },
  waterEffluentLive: {
    key: "waterEffluentLive",
    country: "TW", section: { theme: "環境氣候 Environment", group: "水質與污水 Water Quality" },
    ...layerName({ zh: "放流水連線監測", alt: "Effluent" }),
    expandable: true,
    color: ENVIRONMENT_LAYER_COLORS.waterEffluentLive,
    icon: FlaskConical,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "effluent_auto_monitoring", confidence: "HIGH" }],
      processing: "RPC get_water_effluent_latest(p_stale_hours=3)；每設施最新值，點開以 p_cno 拉全部測項；1 小時輪詢",
      note: "analytics registry id environment.effluent_auto_monitoring；座標 NULL 不畫",
    },
    dataClass: "C",
    source: { kind: "supabase", sourceId: "water-effluent-live", fallbackUrl: "./geo/_empty.geojson" },
    legend: "waterEffluentLive",
    popup: "waterEffluentLive",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "環境部水量水質自動監測連線放流水（每小時）：超限紅、異常黃、資料逾時灰；超標以上游「超限值」為準",
    topics: ["環境", "水質", "放流水", "即時", "工廠"],
  },
  cemsStackLive: {
    key: "cemsStackLive",
    country: "TW", section: { theme: "環境氣候 Environment", group: "環境污染" },
    ...layerName({ zh: "煙道 CEMS 連線監測", alt: "CEMS" }),
    expandable: true,
    color: ENVIRONMENT_LAYER_COLORS.cemsStackLive,
    icon: Gauge,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "cems_realtime", confidence: "HIGH" }],
      processing: "RPC get_cems_stack_latest(p_stale_hours=6, p_include_items=true)；設施狀態由各測項 code2 首碼彙整；1 小時輪詢",
      note: "analytics registry id environment.cems_realtime；上游延遲 4–5 小時；座標 NULL 不畫",
    },
    dataClass: "C",
    source: { kind: "supabase", sourceId: "cems-stack-live", fallbackUrl: "./geo/_empty.geojson" },
    legend: "cemsStackLive",
    popup: "cemsStackLive",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "環境部固定污染源 CEMS 煙道每小時值（上游延遲約 4–5 小時）：依運轉狀態著色，數值逾限紅",
    topics: ["環境", "污染", "空污", "CEMS", "即時", "工廠"],
  },
  cwaUvDaily: {
    key: "cwaUvDaily",
    country: "TW", section: { theme: "環境氣候 Environment", group: "氣象" },
    ...layerName({ zh: "紫外線（前一天最大值）", alt: "UV" }),
    expandable: true,
    color: ENVIRONMENT_LAYER_COLORS.cwaUvDaily,
    icon: Sun,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "uv_index_daily_max", confidence: "HIGH" }],
      processing: "RPC get_cwa_uv_latest(p_stale_days=2)；每站最新一日，6 小時重抓",
      note: "analytics registry id environment.uv_index_daily_max；前一天最大值，非即時",
    },
    dataClass: "C",
    source: { kind: "supabase", sourceId: "cwa-uv-daily", fallbackUrl: "./geo/_empty.geojson" },
    legend: "cwaUvDaily",
    popup: "cwaUvDaily",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "中央氣象署紫外線指數「前一天最大值」（非即時）五級：低、中、高、過量、危險",
    topics: ["環境", "氣象", "紫外線", "UV"],
  },

  // 裁處 3 層共用同一份 PMTiles **同一個 sourceId**（pollution-penalty），
  // 以 severity_event 的 layer-level filter 切分 —— 同批 2 運動場館的形狀。
  // popup 也是 3 → 1（同一筆 GIS_LAYERS 條目列了 3 個 layer id → pollutionPenalty）。
  pollutionPenaltyCritical: {
    key: "pollutionPenaltyCritical",
    country: "TW", section: { theme: "環境氣候 Environment", group: "環境污染" },
    ...layerName({ zh: "重大裁處", alt: "Critical Penalty" }),
    expandable: true,
    color: "#ef4444",
    icon: AlertTriangle,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "pollution_source", confidence: "HIGH" }],
      processing: "EMS_P_46 裁處事件 geocoded → severity_event=critical 重大裁處 PMTiles filter",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "pollution-penalty",
      url: "./geo/pollution_penalties.pmtiles",
      sourceLayer: "pollution_penalties",
      minzoom: 5,
      maxzoom: 14,
    },
    legend: "pollutionPenaltyCritical",
    popup: "pollutionPenalty",
    params: { count: 7, kinds: ["palette", "slider", "slider", "select", "select", "select", "toggle"] },
    description: "環境部重大裁處事件點位（罰鍰金額 / 違反法規 / 裁處年份可篩）",
    topics: ["環境", "污染", "裁處"],
  },

  pollutionPenaltyGeneral: {
    key: "pollutionPenaltyGeneral",
    country: "TW", section: { theme: "環境氣候 Environment", group: "環境污染" },
    ...layerName({ zh: "一般裁處", alt: "General Penalty" }),
    expandable: true,
    color: "#94a3b8",
    icon: AlertCircle,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "pollution_source", confidence: "HIGH" }],
      processing: "EMS_P_46 裁處事件 geocoded → severity_event=high/normal 一般裁處 PMTiles filter",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "pollution-penalty",
      url: "./geo/pollution_penalties.pmtiles",
      sourceLayer: "pollution_penalties",
      minzoom: 5,
      maxzoom: 14,
    },
    legend: "pollutionPenaltyCritical",
    popup: "pollutionPenalty",
    params: { count: 7, kinds: ["palette", "slider", "slider", "select", "select", "select", "toggle"] },
    description: "環境部一般裁處事件點位（severity high / normal）",
    topics: ["環境", "污染", "裁處"],
  },

  pollutionPenaltyMobile: {
    key: "pollutionPenaltyMobile",
    country: "TW", section: { theme: "環境氣候 Environment", group: "環境污染" },
    ...layerName({ zh: "移動污染", alt: "Mobile Penalty" }),
    expandable: true,
    color: "#22c55e",
    icon: Car,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "pollution_source", confidence: "HIGH" }],
      processing: "EMS_P_46 裁處事件 geocoded → severity_event=mobile 移動污染 PMTiles filter",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "pollution-penalty",
      url: "./geo/pollution_penalties.pmtiles",
      sourceLayer: "pollution_penalties",
      minzoom: 5,
      maxzoom: 14,
    },
    legend: "pollutionPenaltyCritical",
    popup: "pollutionPenalty",
    params: { count: 7, kinds: ["palette", "slider", "slider", "select", "select", "select", "toggle"] },
    description: "移動污染源（車輛）裁處事件點位",
    topics: ["環境", "污染", "裁處", "交通"],
  },

  // ⚠️ legend 沿用試點 pollutionFacility 的 `"pollution"`（同一筆 LEGEND_REGISTRY
  //    entry / 同一個 PollutionSeverityLegend 元件）—— 拍板④例外條款第二例。
  pollutionSite: {
    key: "pollutionSite",
    country: "TW", section: { theme: "環境氣候 Environment", group: "環境污染" },
    ...layerName({ zh: "污染場址", alt: "Site" }),
    expandable: true,
    color: "#111827",
    icon: Biohazard,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "pollution_source", confidence: "HIGH" }],
      processing: "EMS_S_07 確認污染場址（S4）PMTiles",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "pollution-site",
      url: "./geo/pollution_sites.pmtiles",
      sourceLayer: "pollution_sites",
      minzoom: 0,
      maxzoom: 14,
    },
    legend: "pollution",
    popup: "pollutionSite",
    params: { count: 3, kinds: ["slider", "slider", "toggle"] },
    description: "環境部列管確認污染場址 8,253 處（土壤 / 地下水污染整治場址）",
    topics: ["環境", "污染", "場址"],
  },

  streetTreesTaipeiDiff: {
    key: "streetTreesTaipeiDiff",
    country: "TW", section: { theme: "環境氣候 Environment", group: "都市樹木 Urban Trees" },
    ...layerName({ zh: "行道樹變化", alt: "Street Tree Diff" }),
    expandable: true,
    color: "#2e7d32",
    icon: TreePine,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "street_trees_taipei_diff", confidence: "HIGH" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "street-trees-taipei-diff",
      url: "./urban/street_trees_taipei_diff.pmtiles",
      sourceLayer: "street_trees_taipei_diff",
      minzoom: 5,
      maxzoom: 14,
    },
    legend: "streetTreesTaipeiDiff",
    popup: "streetTreesTaipeiDiff",
    params: { count: 5, kinds: ["select", "select", "palette", "slider", "slider"] },
    description: "台北行道樹兩時點比對（新植 / 移除 / 存續，逐株軌跡）",
    topics: ["環境", "都市樹木", "台北"],
  },

  streetTreesTaipei3epoch: {
    key: "streetTreesTaipei3epoch",
    country: "TW", section: { theme: "環境氣候 Environment", group: "都市樹木 Urban Trees" },
    ...layerName({ zh: "行道樹三時點", alt: "Street Tree 3-Epoch" }),
    expandable: true,
    color: "#558b2f",
    icon: Sprout,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "street_trees_taipei_3epoch", confidence: "HIGH" }],
      note: "台北行道樹三時點 2022/2024/2026 軌跡（public/urban/street_trees_taipei_3epoch.pmtiles）。",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "street-trees-taipei-3epoch",
      url: "./urban/street_trees_taipei_3epoch.pmtiles",
      sourceLayer: "street_trees_taipei_3epoch",
      minzoom: 5,
      maxzoom: 14,
    },
    legend: "streetTreesTaipei3epoch",
    popup: "streetTreesTaipei3epoch",
    params: { count: 5, kinds: ["select", "select", "palette", "slider", "slider"] },
    description: "台北行道樹 2022 / 2024 / 2026 三時點存續軌跡",
    topics: ["環境", "都市樹木", "台北"],
  },

  streetTreesNational: {
    key: "streetTreesNational",
    country: "TW", section: { theme: "環境氣候 Environment", group: "都市樹木 Urban Trees" },
    ...layerName({ zh: "行道樹全國", alt: "Street Trees TW" }),
    expandable: true,
    color: "#43a047",
    icon: TreePalm,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "street_trees_national", confidence: "HIGH" }],
      note: "行道樹全國分佈 台北+台中 210,436 點（public/urban/street_trees_national.pmtiles）。",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "street-trees-national",
      url: "./urban/street_trees_national.pmtiles",
      sourceLayer: "street_trees_national",
      minzoom: 5,
      maxzoom: 14,
    },
    legend: "streetTreesNational",
    popup: "streetTreesNational",
    params: { count: 6, kinds: ["multiSelect", "select", "multiSelect", "palette", "slider", "slider"] },
    description: "行道樹全國分佈 210,436 株（目前涵蓋台北 + 台中）",
    topics: ["環境", "都市樹木"],
  },

  protectedTreesNational: {
    key: "protectedTreesNational",
    country: "TW", section: { theme: "環境氣候 Environment", group: "都市樹木 Urban Trees" },
    ...layerName({ zh: "受保護樹木", alt: "Protected Trees" }),
    expandable: true,
    color: "#00695c",
    icon: TreeDeciduous,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "protected_trees_national", confidence: "HIGH" }],
      note: "受保護樹木全國 8 城彙整（public/urban/protected_trees_national.geojson）。",
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "protected-trees-national",
      url: "./urban/protected_trees_national.geojson",
    },
    legend: "protectedTreesNational",
    popup: "protectedTreesNational",
    params: { count: 4, kinds: ["select", "multiSelect", "slider", "slider"] },
    description: "各縣市列管受保護老樹（8 城彙整，樹種 / 樹齡 / 胸徑）",
    topics: ["環境", "都市樹木", "保護"],
  },

  riversideTreesTaipei: {
    key: "riversideTreesTaipei",
    country: "TW", section: { theme: "環境氣候 Environment", group: "都市樹木 Urban Trees" },
    ...layerName({ zh: "河濱喬木", alt: "Riverside Trees" }),
    expandable: true,
    color: "#0288d1",
    icon: Waves,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "riverside_trees_taipei", confidence: "HIGH" }],
      note: "台北河濱喬木 30 座河濱公園（public/urban/riverside_trees_taipei.geojson）。",
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "riverside-trees-taipei",
      url: "./urban/riverside_trees_taipei.geojson",
    },
    legend: "riversideTreesTaipei",
    popup: "riversideTreesTaipei",
    params: { count: 5, kinds: ["multiSelect", "multiSelect", "palette", "slider", "slider"] },
    description: "台北 30 座河濱公園喬木清冊",
    topics: ["環境", "都市樹木", "台北", "河濱"],
  },

  treePitsTaipei: {
    key: "treePitsTaipei",
    country: "TW", section: { theme: "環境氣候 Environment", group: "都市樹木 Urban Trees" },
    ...layerName({ zh: "人行道樹穴", alt: "Tree Pits" }),
    expandable: true,
    color: "#8d6e63",
    icon: Flower2,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "tree_pits_taipei", confidence: "HIGH" }],
      note: "台北人行道樹穴 56,720 面（public/urban/tree_pits_taipei.pmtiles）。",
    },
    dataClass: "B",
    source: [
      {
      kind: "pmtiles",
      sourceId: "tree-pits-taipei",
      url: "./urban/tree_pits_taipei_v2.pmtiles",
      sourceLayer: "tree_pits_taipei",
      minzoom: 7,
      maxzoom: 16,
    },
      { kind: "pmtiles", sourceId: "tree-pits-taipei-points", url: "./urban/tree_pits_taipei_points.pmtiles", sourceLayer: "tree_pits_taipei_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "treePitsTaipei",
    popup: "treePitsTaipei",
    params: { count: 5, kinds: ["select", "multiSelect", "slider", "palette", "slider"] },
    description: "台北人行道樹穴 56,720 面（面狀，含空穴 / 已植）",
    topics: ["環境", "都市樹木", "台北"],
  },

  // ══════════════════════════════════════════════════════════════════
  //  💧 水資源 Water（Phase 2 批 6・23 層）
  // ══════════════════════════════════════════════════════════════════
  //
  // 三個子群：點位 12（D 10 / A 2 / B 1）、面 / 線 8（B 4 / A 3 / D 1）、
  // 分析 3（B 1 / D 2）。**12 個 D 沒有一個是「自繪」** —— 全是 hook 自建
  // source 餵 Supabase RPC（即時水情），只是不走 OVERLAY_REGISTRY。
  //
  // ⚠️ `waterReservoirs` 是本工程首個**混合 kind 的 source 陣列**：
  //    水庫面走 PMTiles、壩體點走 GeoJSON。dataClass 依「最重路徑」precedence
  //    取 B（見 `LayerManifestEntry.source` 的 docstring 與批 6 schema commit）。
  //    它同時也是 popup 陣列的第二例（waterDam 壩體 + waterReservoirPoly 面）。
  //
  // ⚠️ 雙生字密集區，逐 key 對照過（前綴包含關係一律以精確錨定驗證）：
  //    `groundwater`（面 / 線・時間驅動彩色）≠ `groundwaterWells`（點位・靜態灰點
  //    backdrop）—— 兩層同一支 loader 不同 RPC，且 **只有 groundwater 有 popup**
  //    （GIS_LAYERS 是 `groundwater-circle`，不是 `groundwater-wells-circle`）；
  //    `floodSensor` ≠ `floodSensorIsochrone`（各有自己的 GIS_LAYERS 條目，
  //    但**共用同一筆 legend entry**）；`riverLevel` / `iotWraRiver` / `waterRivers` 三者無關。
  //
  // ⚠️ 色票拍板①：23 層在 `HANDWRITTEN_LAYER_COLORS` 原本就是字面 hex，
  //    本主題沒有任何 `*_LAYER_COLORS` 常數在餵那張表 → 一律字面，無 spread 可刪。

  waterFacilities: {
    key: "waterFacilities",
    country: "TW", section: { theme: "水資源 Water", group: "水利設施 Water Facilities" },
    ...layerName({ zh: "水利設施", alt: "Facility" }),
    expandable: true,
    color: "#fbbf24",
    icon: Factory,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "water_facilities_osm", confidence: "MED" }],
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "water-facilities",
      url: "./geo/water_facilities.geojson",
    },
    legend: "waterFacilities",
    popup: "waterFacility",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "水利設施點位（OSM 取水口 / 水處理 / 閘門等）",
    topics: ["水資源", "設施"],
  },

  waterMonitorStations: {
    key: "waterMonitorStations",
    country: "TW", section: { theme: "水資源 Water", group: "水位與雨量 Water Level & Rainfall" },
    ...layerName({ zh: "監測站", alt: "Monitor" }),
    expandable: true,
    color: "#f472b6",
    icon: Gauge,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "rain_gauge_stations", confidence: "LOW" }],
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "water-monitor-stations",
      url: "./geo/water_monitor_stations.geojson",
    },
    legend: "waterMonitorStations",
    popup: "waterMonitor",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "水利署各類監測站靜態點位（雨量 / 水位 / 水質）",
    topics: ["水資源", "監測"],
  },

  // ⚠️ 本工程首個**混合 kind** 的 source 陣列（pmtiles 面 + geojson 壩體點），
  //    順序＝OVERLAY_REGISTRY 出現序（面在前、點在後 = 疊放由下而上）。
  //    popup 也是陣列，順序＝GIS_LAYERS 出現序（waterDam 在 waterReservoirPoly 前）。
  waterReservoirs: {
    key: "waterReservoirs",
    country: "TW", section: { theme: "水資源 Water", group: "水庫與地下水 Reservoirs & Groundwater" },
    ...layerName({ zh: "水庫", alt: "Reservoir" }),
    expandable: true,
    color: "#06b6d4",
    icon: Dam,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "reservoir_storage_wra", confidence: "HIGH" }],
    },
    dataClass: "B",
    source: [
      {
        kind: "pmtiles",
        sourceId: "water-reservoir-poly",
        url: "./geo/water_reservoirs.pmtiles",
        sourceLayer: "reservoirs",
        minzoom: 5,
        maxzoom: 13,
      },
      {
        kind: "geojson",
        sourceId: "water-reservoir-dams",
        url: "./geo/water_dams.geojson",
      },
      // R6 段 2：即時水情平面圓點（useReservoirStatusLayer 依時間軸 setData）
      {
        kind: "supabase",
        sourceId: "water-reservoir-status",
        fallbackUrl: "./geo/_empty.geojson",
      },
    ],
    legend: "waterReservoirs",
    popup: ["waterDam", "waterReservoirPoly"],
    params: { count: 3, kinds: ["toggle", "slider", "slider"] },
    description: "全台水庫蓄水範圍面 + 壩體點位 + 即時水情圓點（色＝警示等級、大小＝有效容量，點擊看蓄水率；立體效果開啟為 3D 水位計）",
    topics: ["水資源", "水庫"],
  },

  marineObservationCwa: {
    key: "marineObservationCwa",
    country: "TW", section: { theme: "水資源 Water", group: "海象觀測 Marine Observation" },
    ...layerName({ zh: "CWA 海洋觀測站", alt: "CWA Marine" }),
    expandable: true,
    color: "#22d3ee",
    icon: Waves,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      note: "中央氣象署固定式海洋觀測網路；production public marine observation RPC 已上線，但 taipei-gis-analytics catalog 尚未建立對應 dataset entry。",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useMarineObservationLayers 以 source_network=cwa 呼叫 stations/current RPC，按 station_uid 組成獨立 GeoJSON source；不與 ISOHE 或 CMEMS 預報合併。",
    },
    legend: "marineObservationCwa",
    popup: "marineObservation",
    params: { count: 1, kinds: ["slider"] },
    description: "中央氣象署固定式海洋觀測站；點色表示 freshness／source status，各指標保留 depth、quality 與 vertical datum。",
    topics: ["水資源", "海洋", "觀測站", "CWA", "即時"],
  },

  marineObservationIsohe: {
    key: "marineObservationIsohe",
    country: "TW", section: { theme: "水資源 Water", group: "海象觀測 Marine Observation" },
    ...layerName({ zh: "ISOHE 港區海氣象", alt: "ISOHE Port" }),
    expandable: true,
    color: "#f59e0b",
    icon: Anchor,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      note: "港灣環境資訊網 ISOHE 港區海氣象固定站；production public marine observation RPC 已上線，但 taipei-gis-analytics catalog 尚未建立對應 dataset entry。",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useMarineObservationLayers 以 source_network=isohe 呼叫 stations/current RPC，按 station_uid 組成獨立 GeoJSON source；不與 CWA 或 CMEMS 預報合併。",
    },
    legend: "marineObservationIsohe",
    popup: "marineObservation",
    params: { count: 1, kinds: ["slider"] },
    description: "ISOHE 港區海氣象固定站；採自身更新頻率判讀 freshness，不與 CWA 同名指標平均或直接比較不同 vertical datum。",
    topics: ["水資源", "海洋", "港區", "ISOHE", "即時"],
  },

  // ⚠️ 與 `groundwater` 是不同層：這層是**靜態 backdrop**（48h 內有讀值的 ~733 站，
  //    灰色小點、不受 timeline 影響），layer id 是 `groundwater-wells-circle`
  //    （GIS_LAYERS 裡的 `groundwater-circle` 是動態層的）。W2 popup 補強後兩者各有
  //    一筆 GIS_LAYERS 條目，因欄位契約相同而共用 `groundwater` layerType 與 panel。
  groundwaterWells: {
    key: "groundwaterWells",
    country: "TW", section: { theme: "水資源 Water", group: "水庫與地下水 Reservoirs & Groundwater" },
    ...layerName({ zh: "水井點位", alt: "Wells" }),
    expandable: true,
    color: "#64748b",
    icon: Droplet,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "groundwater_wells", confidence: "MED" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useGroundwaterWellsLayer：Supabase RPC get_groundwater_latest（5min TTL 快取）→ 自建 source groundwater-wells + 1 layer groundwater-wells-circle，作為動態層的靜態站位 backdrop —— 非 OVERLAY_REGISTRY",
    },
    legend: null,
    // W2 popup 補強：properties 與動態 `groundwater` 層完全同一組欄位
    // （well_name / station_id / water_level_m / delta_24h / observed_at）
    // → 共用 `groundwater` layerType 與 GroundwaterPanel，不另立型別。
    popup: "groundwater",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "地下水井監測網站位 backdrop（灰點，呈現監測密度）",
    topics: ["水資源", "地下水", "監測"],
  },

  rainGauge: {
    key: "rainGauge",
    country: "TW", section: { theme: "水資源 Water", group: "水位與雨量 Water Level & Rainfall" },
    ...layerName({ zh: "即時雨量", alt: "Rain Gauge" }),
    expandable: true,
    color: "#3b82f6",
    icon: CloudRain,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "rain_gauge_stations", confidence: "MED" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useRainGaugeLayer（走 timelineSliceLayer factory）：Supabase RPC get_rain_gauge_day 取當日全時序 → 自建 source rain-gauge + 3 layer（heatmap / glow / rain-gauge-circle），timeStore 訂閱切片 —— 非 OVERLAY_REGISTRY",
    },
    legend: "rainGauge",
    popup: "rainGauge",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "全台雨量站 10 分鐘 / 1 小時累積雨量（CWA 分級色階 + 熱區）",
    topics: ["水資源", "雨量", "即時"],
  },

  riverLevel: {
    key: "riverLevel",
    country: "TW", section: { theme: "水資源 Water", group: "水位與雨量 Water Level & Rainfall" },
    ...layerName({ zh: "河川水位", alt: "River Level" }),
    expandable: true,
    color: "#22d3ee",
    icon: Waves,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "river_level_stations_wra", confidence: "MED" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useRiverLevelLayer（走 timelineSliceLayer factory）：Supabase RPC get_river_water_level_day → 自建 source river-level + 2 layer（glow / river-level-circle）—— 非 OVERLAY_REGISTRY",
    },
    legend: "riverLevel",
    popup: "riverLevel",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "水利署河川水位站即時水位（對警戒水位的相對高度）",
    topics: ["水資源", "河川", "即時"],
  },

  floodSensor: {
    key: "floodSensor",
    country: "TW", section: { theme: "災害 Hazard", group: "淹水 Flooding" },
    ...layerName({ zh: "都市淹水感測", alt: "USWG" }),
    expandable: true,
    color: "#ef4444",
    icon: Droplets,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "water.uswg_measurements", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useFloodSensorLayer：Supabase RPC get_uswg_latest / get_uswg_day → 自建 source flood-sensor + 4 layer（1km / 500m 影響範圍 buffer 2 層 + glow + flood-sensor-dot）—— 非 OVERLAY_REGISTRY",
    },
    legend: "floodSensor",
    popup: "floodSensor",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "水利署都市淹水感測器（USWG）即時積水深度",
    topics: ["水資源", "淹水", "即時"],
  },

  iotWraRiver: {
    key: "iotWraRiver",
    country: "TW", section: { theme: "水資源 Water", group: "水位與雨量 Water Level & Rainfall" },
    ...layerName({ zh: "IoT 河川", alt: "IoT River" }),
    expandable: true,
    color: "#06b6d4",
    icon: Waves,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "river_water_level_realtime", confidence: "MED" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useIotWraRiverLayer：Supabase RPC get_iot_wra_day（p_station_type=\"river\"）→ 自建 source iot-wra-river + 2 layer（glow / iot-wra-river-circle）—— 非 OVERLAY_REGISTRY",
    },
    legend: "iotWraRiver",
    // W2 popup 補強：properties 早已由 useIotWraRiverLayer.buildFC 逐欄烤好
    // （name / measurement_name / si_unit / value / delta_m / observed_at），只缺接線。
    popup: "iotWraRiver",
    params: { count: 4, kinds: ["slider", "slider", "toggle", "toggle"] },
    description: "水利署 IoT 河川水位感測器（民間協力布建的密網）",
    topics: ["水資源", "河川", "IoT", "即時"],
  },

  iotWraStructure: {
    key: "iotWraStructure",
    country: "TW", section: { theme: "水資源 Water", group: "水利設施 Water Facilities" },
    ...layerName({ zh: "IoT 水工結構", alt: "IoT Structure" }),
    expandable: true,
    color: "#a855f7",
    icon: Gauge,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "dam_weirs_wra", confidence: "MED" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useIotWraStructureLayer：Supabase RPC get_iot_wra_latest（p_station_type=null 取全類別）→ 自建 source iot-wra-structure + 2 layer（glow / iot-wra-structure-circle）—— 非 OVERLAY_REGISTRY",
    },
    legend: "iotWraStructure",
    // W2 popup 補強：同 iotWraRiver，另多 county_name / station_type
    // （5 類水工結構不點開分不出是哪一類）。
    popup: "iotWraStructure",
    params: { count: 7, kinds: ["slider", "slider", "toggle", "toggle", "toggle", "toggle", "toggle"] },
    description: "水利署 IoT 水工結構物感測（堰壩 / 閘門 / 抽水站等，5 類可篩）",
    topics: ["水資源", "水工結構", "IoT", "即時"],
  },

  taoyuanWaterLevel: {
    key: "taoyuanWaterLevel",
    country: "TW", section: { theme: "水資源 Water", group: "水位與雨量 Water Level & Rainfall" },
    ...layerName({ zh: "桃園水位站", alt: "Taoyuan Water Level" }),
    expandable: true,
    color: "#3b82f6",
    icon: Waves,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "data-collectors taoyuan_water_level：data.gov.tw 178962（桃園市政府水務局）每 10 分鐘 → live.taoyuan_water_level → RPC get_taoyuan_water_day。",
      note: "即時水位無 analytics catalog 對應文件；保留 30 天，正本在 S3。",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useTaoyuanWaterLayer：Supabase RPC get_taoyuan_water_day → 自建 source taoyuan-water + 1 layer taoyuan-water-circle —— 非 OVERLAY_REGISTRY",
    },
    legend: "taoyuanWaterLevel",
    popup: "taoyuanWaterLevel",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "桃園市自建水位站：顏色表示水位是否達到市府黃色、紅色警戒值",
    topics: ["水資源", "河川", "淹水", "即時"],
  },

  // 北市三層走同一支 wicTaipeiLoader 的三個 RPC（get_taipei_{sewer,evacuate,pumb}_latest）。
  taipeiSewer: {
    key: "taipeiSewer",
    country: "TW", section: { theme: "水資源 Water", group: "水位與雨量 Water Level & Rainfall" },
    ...layerName({ zh: "北市下水道水位", alt: "Sewer (TP)" }),
    expandable: true,
    color: "#3b82f6",
    icon: Waves,
    // 2026-10-29 改正：原掛 storm_drainage_pipes（scripts/audit/10_apply_class_b_fixes.py 硬配）是靜態
    // 雨水下水道管網，不是即時水位；analytics catalog 沒有 WIC 下水道水位的對應文件。
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "data-collectors wic_sewer：GET https://wic.gov.taipei/OpenData/API/Sewer/Get（臺北市水利處 WIC 下水道水位）→ live.taipei_sewer_measurements → RPC get_taipei_sewer_latest。",
      note: "即時水位無 analytics catalog 對應文件；storm_drainage_pipes 是雨水下水道管網（靜態），不是本層來源。",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useTaipeiSewerLayer：Supabase RPC get_taipei_sewer_latest(p_hours:1) → 自建 source taipei-sewer-src + 1 layer taipei-sewer-dot —— 非 OVERLAY_REGISTRY",
    },
    legend: "taipeiSewer",
    popup: "taipeiSewer",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "台北市下水道水位監測（WIC，防汛期即時水情）",
    topics: ["水資源", "下水道", "台北", "即時"],
  },

  stormDrainage: {
    key: "stormDrainage",
    country: "TW", section: { theme: "水資源 Water", group: "水利設施 Water Facilities" },
    ...layerName({ zh: "雨水下水道（真實管徑）", alt: "Storm Drains (1:1)" }),
    expandable: true,
    color: "#22d3ee",
    icon: Spline,
    upstream: {
      status: "verified",
      datasets: [
        { datasetId: "storm_drainage_pipes", confidence: "HIGH" },
        { datasetId: "storm_drainage_manholes", confidence: "HIGH" },
      ],
      processing: "analytics water_resources/storm_drainage_pipes/01_build.py：2026-12-02 重打 data.gov.tw 145829／25914／52453（管線 31,434 段）＋128497／25924／52454（人孔 32,817 個）；桃園用 2024-06 第二個 resource。寬度 w_m（圓管直徑、箱涵寬）與 wd＝w_m÷cos(緯度) 供 1:1 畫線；PMTiles z6–16，人孔 z14 起、不含北市虛人孔。",
      note: "只涵蓋臺北市、桃園市、嘉義市。桃園圓管直徑由『管徑寬度 0.1 占位＋管徑高度』推定；管徑缺 927 段畫虛線。人孔孔蓋大小只有嘉義市有來源值，其他以 0.6 m 假設。北市日期欄是建檔日、不是鋪設日。",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "storm-drainage",
      url: "./geo/storm_drainage_20261202.pmtiles",
      sourceLayer: "storm_drainage",
      minzoom: 6,
      maxzoom: 16,
    },
    legend: "stormDrainage",
    popup: "stormDrainage",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "臺北市、桃園市、嘉義市雨水下水道管線與人孔：拉到最近時，地圖上的管寬就是地底真實管徑（1:1）；拉遠保留最小寬度、依管徑分粗細。",
    topics: ["水資源", "下水道", "雨水下水道", "排水", "管線", "人孔", "台北", "桃園", "嘉義"],
  },

  taipeiEvacuate: {
    key: "taipeiEvacuate",
    country: "TW", section: { theme: "水資源 Water", group: "水利設施 Water Facilities" },
    ...layerName({ zh: "北市疏散門", alt: "Evacuate Gate (TP)" }),
    expandable: true,
    color: "#22c55e",
    icon: Gauge,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "civil_defense_shelters", confidence: "MED" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useTaipeiEvacuateLayer：Supabase RPC get_taipei_evacuate_latest(p_hours:1) → 自建 source taipei-evac-src + 1 layer taipei-evac-dot —— 非 OVERLAY_REGISTRY",
    },
    legend: "taipeiEvacuate",
    popup: "taipeiEvacuate",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "台北市堤防疏散門開關狀態（WIC，颱風豪雨時的封閉狀況）",
    topics: ["水資源", "防汛", "台北", "即時"],
  },

  // ⚠️ label 的「Pumb」是現況拼字（正字為 Pump）—— 黃金快照釘住，搬移不夾帶修正。
  taipeiPumb: {
    key: "taipeiPumb",
    country: "TW", section: { theme: "水資源 Water", group: "水利設施 Water Facilities" },
    ...layerName({ zh: "北市抽水站", alt: "Pump Station (TP)" }),
    expandable: true,
    color: "#06b6d4",
    icon: Droplets,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "pump_stations_wra", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useTaipeiPumbLayer：Supabase RPC get_taipei_pumb_latest(p_hours:1) → 自建 source taipei-pumb-src + 2 layer（taipei-pumb-glow / taipei-pumb-dot）—— 非 OVERLAY_REGISTRY",
    },
    legend: "taipeiPumb",
    popup: "taipeiPumb",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "台北市抽水站即時運轉狀態（WIC，機組啟動台數 / 前池水位）",
    topics: ["水資源", "防汛", "台北", "即時"],
  },

  waterBasins: {
    key: "waterBasins",
    country: "TW", section: { theme: "水資源 Water", group: "河川與湖泊 Rivers & Lakes" },
    ...layerName({ zh: "流域", alt: "Basin" }),
    expandable: true,
    color: "#4dd0e1",
    icon: Waves,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "river_basins_wra", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "water-basins",
      url: "./geo/water_basins.geojson",
    },
    legend: null,
    // W2 popup 補強：basin_name + 集水面積；純輪廓線且無 symbol label，
    // 點開之前無從得知身處哪個流域，而那正是這層的用途。
    popup: "waterBasins",
    params: { count: 1, kinds: ["slider"] },
    description: "中央管河川流域界（純輪廓線，不分色故無圖例）",
    topics: ["水資源", "流域"],
  },

  // ⚠️ 同 key 2 config（拍板②），兩筆**皆 pmtiles**（與 waterReservoirs 的混合形不同）：
  //    河川面在前、河川中心線在後，順序＝OVERLAY_REGISTRY 出現序。
  waterRivers: {
    key: "waterRivers",
    country: "TW", section: { theme: "水資源 Water", group: "河川與湖泊 Rivers & Lakes" },
    ...layerName({ zh: "河川", alt: "River" }),
    expandable: true,
    color: "#38bdf8",
    icon: GitBranch,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "river_polygons_wra", confidence: "HIGH" }],
    },
    dataClass: "B",
    source: [
      {
        kind: "pmtiles",
        sourceId: "water-river-polygons",
        url: "./geo/water_river_polygons.pmtiles",
        sourceLayer: "river_polygons",
        minzoom: 4,
        maxzoom: 13,
      },
      { kind: "pmtiles", sourceId: "water-river-polygons-points", url: "./geo/water_river_polygons_points.pmtiles", sourceLayer: "river_polygons_points", minzoom: 4, maxzoom: 10 },
      {
        kind: "pmtiles",
        sourceId: "water-rivers",
        url: "./geo/water_rivers.pmtiles",
        sourceLayer: "rivers",
        minzoom: 4,
        maxzoom: 13,
      },
    ],
    legend: null,
    // W2 popup 補強：**只接面層** `water-river-polygons-fill`（12,210/13,262 帶河名）；
    // 同 key 的線層 water_rivers.geojson 三個欄位 100% 空字串，接了只會開空白面板。
    popup: "waterRivers",
    params: { count: 5, kinds: ["select", "slider", "slider", "palette", "slider"] },
    description: "河川水域面 + 中心線（同一個 toggle 疊兩份切片）",
    topics: ["水資源", "河川"],
  },

  waterLevees: {
    key: "waterLevees",
    country: "TW", section: { theme: "水資源 Water", group: "水利設施 Water Facilities" },
    ...layerName({ zh: "堤防", alt: "Levee" }),
    expandable: true,
    color: "#f59e0b",
    icon: Shield,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "river_levees_wra", confidence: "HIGH" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "water-levees",
      url: "./geo/water_levees.pmtiles",
      sourceLayer: "levees",
      minzoom: 5,
      maxzoom: 13,
    },
    legend: null,
    // W2 popup 補強：本群欄位最豐富的線層（name / river / basin / county /
    // levee_type / side / status）。status「待建」已進 paint 表達式，popup 補文字。
    popup: "waterLevees",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "水利署堤防線（單色，無分類維度故無圖例）",
    topics: ["水資源", "防洪"],
  },

  waterCanals: {
    key: "waterCanals",
    country: "TW", section: { theme: "水資源 Water", group: "水利設施 Water Facilities" },
    ...layerName({ zh: "灌排渠道", alt: "Canal" }),
    expandable: true,
    color: "#a78bfa",
    icon: Droplets,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "irrigation_canals", confidence: "HIGH" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "water-canals",
      url: "./geo/water_canals.pmtiles",
      sourceLayer: "canals",
      minzoom: 5,
      maxzoom: 13,
    },
    legend: "waterCanals",
    // W2 popup 補強：PMTiles 欄位是縮寫，語意由上游 pipeline 白名單確認
    // （01_fetch_wfs.py：o=管理處 / n=渠道名 / t=屬性）。
    popup: "waterCanals",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "農田水利署灌溉排水渠道（依引灌需求屬性 3 類分色）",
    topics: ["水資源", "灌溉", "農業"],
  },

  waterProtectionZones: {
    key: "waterProtectionZones",
    country: "TW", section: { theme: "水資源 Water", group: "水庫與地下水 Reservoirs & Groundwater" },
    ...layerName({ zh: "自來水保護區與地下水管制", alt: "Water Supply Protection", qualifier: "水利署" }),
    expandable: true,
    color: "#10b981",
    icon: ShieldCheck,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "water_zones_wra", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: [
      {
      kind: "geojson",
      sourceId: "water-protection-zones",
      url: "./geo/water_protection_zones.geojson",
    },
      { kind: "geojson", sourceId: "water-protection-zones-points", url: "./geo/water_protection_zones.geojson" },
    ],
    legend: "waterProtectionZones",
    // W2 popup 補強：law_ref（公告文號）是別處拿不到的資訊，管制區的重點就是
    // 「這裡受什麼法規管」。
    popup: "waterProtectionZones",
    params: { count: 4, kinds: ["select", "multiSelect", "slider", "slider"] },
    description: "水利署依自來水法公告的自來水水質水量保護區，以及地下水管制區（禁止／限制超抽）；與環境部飲用水水源保護區不同法源（依管制類別分色）",
    topics: ["水資源", "管制", "保護區", "水源", "自來水", "地下水"],
  },

  waterDetentionBasins: {
    key: "waterDetentionBasins",
    country: "TW", section: { theme: "水資源 Water", group: "水利設施 Water Facilities" },
    ...layerName({ zh: "滯洪池", alt: "Detention" }),
    expandable: true,
    color: "#0284c7",
    icon: Container,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "detention_basins", confidence: "MED" }],
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "water-detention-basins",
      url: "./geo/water_detention_basins.geojson",
    },
    legend: null,
    popup: "waterDetentionBasin",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "滯洪池點位與容量（點擊看設計滯洪量）",
    topics: ["水資源", "防洪"],
  },

  // ⚠️ 與 `groundwaterWells`（靜態 backdrop）是不同層：這層才是 timeline 驅動的
  //    彩色動態層，也才是 GIS_LAYERS `groundwater-circle` 的擁有者。
  groundwater: {
    key: "groundwater",
    country: "TW", section: { theme: "水資源 Water", group: "水庫與地下水 Reservoirs & Groundwater" },
    ...layerName({ zh: "地下水井", alt: "Groundwater" }),
    expandable: true,
    color: "#0ea5e9",
    icon: Droplet,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "groundwater_wells", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useGroundwaterLayer（走 timelineSliceLayer factory）：Supabase RPC get_groundwater_day → 自建 source groundwater + 2 layer（groundwater-glow / groundwater-circle），顏色＝當日累積水位變化 —— 非 OVERLAY_REGISTRY",
    },
    legend: "groundwater",
    popup: "groundwater",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "地下水井日內水位變化（紅降藍升，半徑＝變化強度）",
    topics: ["水資源", "地下水", "即時"],
  },

  lakesPondsOsm: {
    key: "lakesPondsOsm",
    country: "TW", section: { theme: "水資源 Water", group: "河川與湖泊 Rivers & Lakes" },
    ...layerName({ zh: "湖泊 / 埤塘", alt: "Lakes & Ponds" }),
    expandable: true,
    color: "#4fc3f7",
    icon: Waves,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "lakes_ponds_osm", confidence: "HIGH" }],
    },
    dataClass: "B",
    source: [
      {
      kind: "pmtiles",
      sourceId: "lakes-ponds-osm",
      url: "./water_resources/lakes_ponds_osm.pmtiles",
      sourceLayer: "lakes_ponds_osm",
      minzoom: 5,
      maxzoom: 14,
    },
      { kind: "pmtiles", sourceId: "lakes-ponds-osm-points", url: "./water_resources/lakes_ponds_osm_points.pmtiles", sourceLayer: "lakes_ponds_osm_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "lakesPondsOsm",
    popup: "lakesPondsOsm",
    params: { count: 5, kinds: ["select", "multiSelect", "slider", "palette", "slider"] },
    description: "全台湖泊與埤塘水體面（OSM，含桃園埤塘群）",
    topics: ["水資源", "湖泊", "埤塘"],
  },

  waterFloodExtreme: {
    key: "waterFloodExtreme",
    country: "TW", section: { theme: "災害 Hazard", group: "淹水 Flooding" },
    ...layerName({ zh: "淹水潛勢", alt: "Flood" }),
    expandable: true,
    color: "#fb7185",
    icon: AlertTriangle,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "flood_hazard_wra", confidence: "MED" }],
    },
    dataClass: "B",
    source: [
      {
      kind: "pmtiles",
      sourceId: "water-flood-extreme",
      url: "./geo/water_flood_650mm_24hr.pmtiles",
      sourceLayer: "flood_scenario",
      minzoom: 5,
      maxzoom: 13,
    },
      { kind: "pmtiles", sourceId: "water-flood-extreme-points", url: "./geo/water_flood_650mm_24hr_points.pmtiles", sourceLayer: "flood_scenario_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "waterFloodExtreme",
    popup: "waterFloodExtreme",
    params: { count: 5, kinds: ["select", "slider", "select", "select", "slider"] },
    description: "水利署淹水潛勢圖，10 種降雨情境（6／12／24 小時）可切換，依淹水深度分級；模式模擬，僅供防災整備",
    topics: ["水資源", "淹水", "災害潛勢"],
  },

  // ⚠️ dataClass D 但**是不折不扣的 PMTiles**（同批 5 的 slopeVector / aspectVector）：
  //    hook 自己建 PmTilesSource，不走 OVERLAY_REGISTRY → 觸點 #20 的部署清單
  //    只掃 dataClass === "B" 會漏掉這支，檔路徑記在 note 裡。
  floodSensorIsochrone: {
    key: "floodSensorIsochrone",
    country: "TW", section: { theme: "災害 Hazard", group: "淹水 Flooding" },
    ...layerName({ zh: "淹水 3 分步行圈（雙北）", alt: "Isochrone" }),
    expandable: true,
    color: "#ef4444",
    icon: Timer,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "water.uswg_measurements", confidence: "LOW" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useFloodSensorIsochroneLayer 自建 PmTilesSource（public/flood/uswg_isochrone_3min.pmtiles，source-layer isochrone）+ 2 layer（flood-sensor-isochrone-fill / -line），並以 Supabase RPC get_uswg_latest 的即時值染色 —— 非 OVERLAY_REGISTRY",
      staticAssets: ["./flood/uswg_isochrone_3min.pmtiles"],
    },
    legend: "floodSensor",
    popup: "floodSensorIsochrone",
    params: { count: 1, kinds: ["slider"] },
    description: "雙北淹水感測器 3 分鐘步行可達範圍（沿路網等時圈）",
    topics: ["水資源", "淹水", "可達性"],
  },

  precipRaster: {
    key: "precipRaster",
    country: "TW", section: { theme: "水資源 Water", group: "水位與雨量 Water Level & Rainfall" },
    ...layerName({ zh: "累積雨量柵格", alt: "Precip Raster" }),
    expandable: true,
    color: "#60a5fa",
    icon: CloudRain,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "water.precipitation_raster_frames", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "usePrecipRasterLayer：Supabase RPC get_latest_precipitation_raster / get_precipitation_raster_frames 取柵格影像 frames → image source + raster layer（precip-raster / precip-raster-layer），依 timeStore 換 frame —— 非 OVERLAY_REGISTRY",
    },
    legend: "precipRaster",
    popup: null,
    params: { count: 2, kinds: ["slider", "select"] },
    description: "累積雨量柵格圖（多時距累積，隨時間軸播放）",
    topics: ["水資源", "雨量", "即時"],
  },

  // ══════════════════════════════════════════════════════════════════
  // 🗑️ 廢棄物 Waste 18 層（AR-22 Phase 2 批 7）
  // ══════════════════════════════════════════════════════════════════
  //
  // 本主題的三個特徵，逐一與前六批不同：
  //
  // 1. **legend 18/18 全是 null** —— 整個主題在 LEGEND_REGISTRY 一筆條目都沒有。
  //    這是拍板④「不看圖層感覺該不該有圖例」規約遇過最極端的一次（批 2 是 14/28）。
  //    憑感覺補會發明出不存在的圖例 id。
  //
  // 2. **17/18 是 dataClass D**（唯一有 OVERLAY_REGISTRY entry 的是 wasteStopsStatic）。
  //    但**沒有一層是自繪**：全部走 Supabase RPC（wasteLoader / wasteScheduleLoader），
  //    只是渲染路徑各自建 source/layer 或 Three.js scene（同批 5 災害 / 批 6 水資源）。
  //
  // 3. **popup 走第四種真值來源**：wf* 9 層與 wd* 4 層的點擊接線
  //    **完全不在 useMapInteraction.ts** —— wasteMapboxLayers.ts 的 8 個 circle 子層
  //    各自 `map.on("click", coreLayerId, …)`、App.tsx 對 3D scene 的 raycast inline
  //    setFeatureInfo。前置 commit 補了 `extractCustomHandlerFeatureTypes` 才驗得出來。
  //    ⚠️ 反過來，`wasteSchedule` **有點選互動卻沒有 popup**：它走
  //    `setWasteScheduleTooltipInfo` 這個獨立 tooltip 狀態（同列車／公車），
  //    不是 FeatureInfo → popup: null。「有 click handler」不蘊含「有 popup」。
  //
  // 色票拍板①：`wasteLoader` 的 WASTE_FACILITY_COLORS / WASTE_DISPOSAL_COLORS 是
  // **facility_type / point_type-keyed**（餵 wasteMapboxLayers 的 circle-color），
  // 不是 layer-key-keyed，`LAYER_COLORS` 從未 import 它們 → 寫字面 hex。
  // hex 逐一相同是巧合（同批 5 SATELLITE_COLORS 的判準）。
  // ⚠️ 2026-10-09 例外（R6 段 2 決議）：五類設施（wfIncinerator／wfLandfill／
  // wfLandfillCoastal／wfTransfer／wfMedical）有平面圓點＋共用類別圖例，識別色必須＝
  // paint＝圖例 → WASTE_FACILITY_COLORS 搬到零 import 的 `wasteFacilityColors.ts`，
  // 這五層的 color 改**引用**（r6Stage2.test.ts 守門）。其餘 wf*／wd* 照舊字面。

  wasteTruck: {
    key: "wasteTruck",
    country: "TW", section: { theme: "廢棄物 Waste", group: "即時" },
    ...layerName({ zh: "垃圾車（含音符）", alt: "Truck" }),
    expandable: true,
    color: "#fbbf24",
    icon: Truck,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "garbage_collection", confidence: "MED" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useWasteLayer：Supabase RPC get_waste_trails（live 近 60 分鐘、60s 輪詢）/ get_waste_trails_day / get_waste_trails_matched_day（replay 整日）→ wasteTruckCustomLayer 的 Three.js scene 逐幀插值，另掛 WasteMusicNoteScene 音符 —— 非 OVERLAY_REGISTRY",
    },
    // R6 段 3：補 LG-1 單列圖例（全部狀態同一色，平面模式另註明拉近顯示方向箭頭）
    legend: "wasteTruck",
    // W2：收尾「表定模擬車可點、GPS 真車不可點」的族群不一致。
    // `WasteTruckScene.pickTruck` 本來就存在（逐行同 WasteScheduleScene.pickRoute），
    // 只是從來沒有人呼叫 —— useMapInteraction 補一個分支即可。
    // 走 FeatureInfoPanel 而非隨車 tooltip：欄位是車號／縣市／路線這種查詢型資訊，
    // 且同樣「會移動的 Three.js 物件開 panel」的前例是 ship（pickShip → setFeatureInfo）。
    popup: "wasteTruck",
    params: { count: 5, kinds: ["slider", "slider", "slider", "slider", "toggle"] },
    description: "高雄／台南垃圾車即時軌跡（含音符動畫，可回放整日）",
    topics: ["廢棄物", "清運", "即時"],
  },

  // ⚠️ **有點選互動但 popup: null**：`pickRoute` 命中後走 `setWasteScheduleTooltipInfo`
  //    （獨立 tooltip 狀態，同列車／公車），不是 setFeatureInfo → 不構成 FeatureInfo 接線。
  wasteSchedule: {
    key: "wasteSchedule",
    country: "TW", section: { theme: "廢棄物 Waste", group: "即時" },
    ...layerName({ zh: "垃圾車（表定）", alt: "Schedule" }),
    expandable: true,
    color: "#fbbf24",
    icon: CalendarDays,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "garbage_collection", confidence: "MED" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useWasteScheduleLayer：CDN 靜態快照 /static-rpc/get_waste_schedule_day_<dow>_<分組>.json（7 天 × 8 區分組，原 RPC 輸出；day-of-week 驅動，訂閱 timeStore.subscribeDate 取 dow，不進 currentTime deps）→ wasteScheduleCustomLayer 的 WasteScheduleScene 依表定時刻推算車輛位置 —— 非 OVERLAY_REGISTRY",
    },
    legend: null,
    popup: null,
    params: {
      count: 12,
      kinds: [
        "toggle", "toggle", "toggle", "toggle", "toggle", "toggle", "toggle", "toggle",
        "slider", "slider", "slider", "slider",
      ],
    },
    description: "全台 22 縣市垃圾車表定路線（依星期幾推算，與 GPS 實跡並行）",
    topics: ["廢棄物", "清運", "時刻表"],
  },

  // ⚠️ label 開頭是**全形空白 + └**（sidebar 縮排成 wasteSchedule 的子項），逐字元照抄
  wasteScheduleNote: {
    key: "wasteScheduleNote",
    country: "TW", section: { theme: "廢棄物 Waste", group: "即時" },
    ...layerName({ zh: "表定音符", alt: "Notes" }),
    color: "#fff8d6",
    icon: CalendarDays,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "waste_collection_routes", confidence: "LOW" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "與 wasteSchedule 共用同一份表定資料：wasteScheduleCustomLayer 另掛一個 WasteMusicNoteScene（Three.js），只受本 toggle 控制顯隱 —— 非 OVERLAY_REGISTRY",
    },
    legend: null,
    popup: null,
    params: null,
    description: "表定垃圾車的音符動畫（獨立開關，與 GPS 版音符分開）",
    topics: ["廢棄物", "清運", "視覺"],
  },

  wasteCleaningSquads: {
    key: "wasteCleaningSquads",
    country: "TW", section: { theme: "廢棄物 Waste", group: "即時" },
    ...layerName({ zh: "清潔隊", alt: "Squads" }),
    color: "#22c55e",
    icon: Brush,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "waste_cleaning_squads", confidence: "MED" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useWasteCleaningSquadLayer：Supabase RPC（fetchWasteCleaningSquads，spatial.waste_cleaning_squads 359 點）→ 自建 geojson source waste-cleaning-squads-src + 2 layer（-glow / -core），toggle 開才抓、之後永久 cache —— 非 OVERLAY_REGISTRY",
    },
    legend: null,
    popup: "wasteCleaningSquad",
    params: null,
    description: "全國清潔隊辦公點（23 縣市 359 處，綠色雙圓與橘色清運點區隔）",
    topics: ["廢棄物", "公部門", "點位"],
  },

  wasteStopsStatic: {
    key: "wasteStopsStatic",
    country: "TW", section: { theme: "廢棄物 Waste", group: "投放點" },
    ...layerName({ zh: "全台清運點位（靜態）", alt: "Stops" }),
    expandable: true,
    color: "#fbbf24",
    icon: MapPinned,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "waste_collection_stops", confidence: "HIGH" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "waste-stops-static",
      url: "./geo/waste_stops_static_20260930.pmtiles",
      sourceLayer: "waste_stops",
      minzoom: 6,
      maxzoom: 14,
    },
    legend: "wasteStopsStatic",
    // W2 popup 補強：同主題的 wasteDisposalPoint（wd*）與 wasteCleaningSquad 早有 panel，
    // 唯獨密度最高、最貼近民生的清運點位不可點。route_name + routes_count 正好回答
    // 「我家這個點屬哪條路線 / 有幾條路線經過」。
    popup: "wasteStopsStatic",
    params: { count: 5, kinds: ["slider", "slider", "palette", "slider", "slider"] },
    description: "全台垃圾車停靠點位（靜態快照，非即時）",
    topics: ["廢棄物", "清運", "點位"],
  },

  // ── 投放點 wd* 4 層：wasteMapboxLayers 的 circle 子層，popup 全走 wasteDisposalPoint ──
  //    4 層共用 useWasteDisposalPointLayer 的一次全量抓取（13,751 筆），
  //    各自以 point_type 切分成自己的 source（**不是**共用 sourceId —— 是 4 份 setData）。
  wdClothes: {
    key: "wdClothes",
    country: "TW", section: { theme: "廢棄物 Waste", group: "投放點" },
    ...layerName({ zh: "衣物回收箱", alt: "Clothes" }),
    expandable: true,
    color: "#f97316",
    icon: Shirt,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "waste_positions_realtime", confidence: "LOW" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "wasteMapboxLayers.setupWasteMapboxLayers：自建 source waste-wdClothes-src + 2 circle layer（-glow / -core），資料來自 useWasteDisposalPointLayer 的 Supabase RPC 全量投放點（13,751 筆）依 point_type=clothes_box 切分 —— 非 OVERLAY_REGISTRY",
    },
    legend: null,
    popup: "wasteDisposalPoint",
    params: { count: 3, kinds: ["slider", "slider", "slider"] },
    description: "全台舊衣回收箱點位（7,236 處）",
    topics: ["廢棄物", "回收", "投放點"],
  },

  wdMixed: {
    key: "wdMixed",
    country: "TW", section: { theme: "廢棄物 Waste", group: "投放點" },
    ...layerName({ zh: "混合投放點", alt: "Mixed" }),
    expandable: true,
    color: "#14b8a6",
    icon: Trash2,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "waste_positions_realtime", confidence: "LOW" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "wasteMapboxLayers：自建 source waste-wdMixed-src + 2 circle layer，point_type ∈ {mixed, community_station, food_waste_dropoff, huge_waste_dropoff} 切分 —— 非 OVERLAY_REGISTRY",
    },
    legend: null,
    popup: "wasteDisposalPoint",
    params: { count: 3, kinds: ["slider", "slider", "slider"] },
    description: "社區資收站／廚餘／大型廢棄物等混合投放點（6,368 處）",
    topics: ["廢棄物", "回收", "投放點"],
  },

  wdRecyclingContainer: {
    key: "wdRecyclingContainer",
    country: "TW", section: { theme: "廢棄物 Waste", group: "投放點" },
    ...layerName({ zh: "街頭資收桶", alt: "Container" }),
    expandable: true,
    color: "#84cc16",
    icon: Recycle,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "waste_positions_realtime", confidence: "LOW" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "wasteMapboxLayers：自建 source waste-wdRecyclingContainer-src + 2 circle layer，point_type=recycling_container 切分 —— 非 OVERLAY_REGISTRY",
    },
    legend: null,
    popup: "wasteDisposalPoint",
    params: { count: 3, kinds: ["slider", "slider", "slider"] },
    description: "街頭資源回收桶點位（145 處）",
    topics: ["廢棄物", "回收", "投放點"],
  },

  wdBattery: {
    key: "wdBattery",
    country: "TW", section: { theme: "廢棄物 Waste", group: "投放點" },
    ...layerName({ zh: "電池回收", alt: "Battery" }),
    expandable: true,
    color: "#fbbf24",
    icon: Battery,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "waste_positions_realtime", confidence: "LOW" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "wasteMapboxLayers：自建 source waste-wdBattery-src + 2 circle layer，point_type=battery 切分 —— 非 OVERLAY_REGISTRY",
    },
    legend: null,
    popup: "wasteDisposalPoint",
    params: { count: 3, kinds: ["slider", "slider", "slider"] },
    description: "電池回收點位（僅 2 處，資料涵蓋度低）",
    topics: ["廢棄物", "回收", "投放點"],
  },

  // ── 處理設施 wf* 9 層：popup 全走 wasteFacility，但**渲染路徑分兩套** ──
  //    3D scene（wasteFacilityCustomLayer 的 6 個 sub-scene，App.tsx raycast 出 popup）
  //    與 Mapbox circle（wasteMapboxLayers 的 4 個 wf* 子層）。
  //    ⚠️ `wfMonitoring` **兩套都在**（6 個 3D scene 之一，同時也在 8 個 circle 子層裡）。
  wfIncinerator: {
    key: "wfIncinerator",
    country: "TW", section: { theme: "廢棄物 Waste", group: "處理設施" },
    ...layerName({ zh: "焚化爐", alt: "Incinerator" }),
    expandable: true,
    color: WASTE_FACILITY_COLORS.incinerator!,
    icon: Flame,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "waste_facilities", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useWasteFacilityLayer 一次抓全量 4,609 筆（Supabase RPC）依 facility_type 分群 → wasteFacilityCustomLayer 的 WasteIncineratorScene（Three.js，含底圈標示，立體效果開時）＋ wasteMapboxLayers 的 waste-wfIncinerator-src circle（預設平面，R6 段 2）；popup：平面走 circle click、立體走 App.tsx 的 map click raycast —— 非 OVERLAY_REGISTRY",
    },
    // R6 段 2：五類設施共用一份類別圖例（LG-1），家族首 key＝本層
    legend: "wfIncinerator",
    popup: "wasteFacility",
    params: { count: 4, kinds: ["slider", "slider", "slider", "toggle"] },
    description: "全台焚化爐（預設平面點；立體效果開啟為 3D 煙囪＋地面底圈）",
    topics: ["廢棄物", "處理設施", "3D"],
  },

  wfLandfill: {
    key: "wfLandfill",
    country: "TW", section: { theme: "廢棄物 Waste", group: "處理設施" },
    ...layerName({ zh: "衛生掩埋場", alt: "Landfill" }),
    expandable: true,
    color: WASTE_FACILITY_COLORS.landfill!,
    icon: Mountain,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "waste_facilities", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "同 wfIncinerator 的 useWasteFacilityLayer 全量抓取（facility_type=landfill）→ WasteLandfillScene（Three.js，立體效果開時；預設平面走 wasteMapboxLayers circle，R6 段 2）—— 非 OVERLAY_REGISTRY",
    },
    legend: "wfIncinerator",
    popup: "wasteFacility",
    params: { count: 4, kinds: ["slider", "slider", "slider", "toggle"] },
    description: "全台衛生掩埋場（154 處）",
    topics: ["廢棄物", "處理設施", "3D"],
  },

  wfLandfillCoastal: {
    key: "wfLandfillCoastal",
    country: "TW", section: { theme: "廢棄物 Waste", group: "處理設施" },
    ...layerName({ zh: "濱海掩埋場", alt: "Coastal" }),
    expandable: true,
    color: WASTE_FACILITY_COLORS.landfill_coastal!,
    icon: Waves,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "waste_facilities", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "同 wfIncinerator 的 useWasteFacilityLayer 全量抓取（facility_type=landfill_coastal）→ WasteLandfillCoastalScene（Three.js，立體效果開時；預設平面走 wasteMapboxLayers circle，R6 段 2，同 Landfill 換深青）—— 非 OVERLAY_REGISTRY",
    },
    legend: "wfIncinerator",
    popup: "wasteFacility",
    params: { count: 4, kinds: ["slider", "slider", "slider", "toggle"] },
    description: "臨海掩埋場（23 處，含離海距離欄位）",
    topics: ["廢棄物", "處理設施", "海岸"],
  },

  wfTransfer: {
    key: "wfTransfer",
    country: "TW", section: { theme: "廢棄物 Waste", group: "處理設施" },
    ...layerName({ zh: "轉運站", alt: "Transfer" }),
    expandable: true,
    color: WASTE_FACILITY_COLORS.transfer_station!,
    icon: Truck,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "waste_facilities", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "同 wfIncinerator 的 useWasteFacilityLayer 全量抓取（facility_type=transfer_station）→ WasteTransferScene（Three.js，立體效果開時；預設平面走 wasteMapboxLayers circle，R6 段 2）—— 非 OVERLAY_REGISTRY",
    },
    legend: "wfIncinerator",
    popup: "wasteFacility",
    params: { count: 4, kinds: ["slider", "slider", "slider", "toggle"] },
    description: "垃圾轉運站（28 處）",
    topics: ["廢棄物", "處理設施", "3D"],
  },

  wfMedical: {
    key: "wfMedical",
    country: "TW", section: { theme: "廢棄物 Waste", group: "處理設施" },
    ...layerName({ zh: "醫療廢棄物", alt: "Medical" }),
    expandable: true,
    color: WASTE_FACILITY_COLORS.medical_waste!,
    icon: AlertTriangle,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "waste_facilities", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "同 wfIncinerator 的 useWasteFacilityLayer 全量抓取（facility_type=medical_waste）→ WasteMedicalScene（Three.js，立體效果開時；預設平面走 wasteMapboxLayers circle，R6 段 2）—— 非 OVERLAY_REGISTRY",
    },
    legend: "wfIncinerator",
    popup: "wasteFacility",
    params: { count: 4, kinds: ["slider", "slider", "slider", "toggle"] },
    description: "醫療廢棄物處理設施（40 處）",
    topics: ["廢棄物", "處理設施", "醫療"],
  },

  // ⚠️ 唯一**兩套渲染路徑都在**的一層：既是 wasteFacilityCustomLayer 的 6 個 3D scene 之一
  //    （WasteMonitoringWellScene），也在 wasteMapboxLayers 的 8 個 circle 子層裡。
  //    popup 兩邊都是 wasteFacility，宣告不受影響。
  wfMonitoring: {
    key: "wfMonitoring",
    country: "TW", section: { theme: "廢棄物 Waste", group: "處理設施" },
    ...layerName({ zh: "地下水監測井", alt: "Monitor" }),
    expandable: true,
    color: "#3b82f6",
    icon: Gauge,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "waste_facilities", confidence: "MED" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useWasteFacilityLayer 全量抓取（facility_type=monitoring_well）→ **兩套渲染同時存在**：wasteFacilityCustomLayer 的 WasteMonitoringWellScene（Three.js）＋ wasteMapboxLayers 的 waste-wfMonitoring-src circle 子層 —— 非 OVERLAY_REGISTRY",
    },
    legend: null,
    popup: "wasteFacility",
    params: { count: 4, kinds: ["slider", "slider", "slider", "toggle"] },
    description: "掩埋場周邊地下水監測井（574 口）",
    topics: ["廢棄物", "監測", "地下水"],
  },

  wfRecycling: {
    key: "wfRecycling",
    country: "TW", section: { theme: "廢棄物 Waste", group: "處理設施" },
    ...layerName({ zh: "資源回收廠", alt: "Recycling" }),
    expandable: true,
    color: "#22c55e",
    icon: Recycle,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "waste_facilities", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "wasteMapboxLayers（量級大改走 Mapbox 原生 circle 而非 Three.js）：自建 source waste-wfRecycling-src + 2 circle layer，資料來自 useWasteFacilityLayer 依 facility_type=recycling_plant 切分 —— 非 OVERLAY_REGISTRY",
    },
    legend: null,
    popup: "wasteFacility",
    params: { count: 3, kinds: ["slider", "slider", "slider"] },
    description: "資源回收廠（653 處）",
    topics: ["廢棄物", "回收", "處理設施"],
  },

  wfScrapYard: {
    key: "wfScrapYard",
    country: "TW", section: { theme: "廢棄物 Waste", group: "處理設施" },
    ...layerName({ zh: "廢車 / 廢金屬", alt: "Scrap" }),
    expandable: true,
    color: "#737373",
    icon: Trash2,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "waste_facilities", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "wasteMapboxLayers：自建 source waste-wfScrapYard-src + 2 circle layer，facility_type=scrap_yard 切分 —— 非 OVERLAY_REGISTRY",
    },
    legend: null,
    popup: "wasteFacility",
    params: { count: 3, kinds: ["slider", "slider", "slider"] },
    description: "廢車／廢金屬處理場（僅 3 處，資料涵蓋度低）",
    topics: ["廢棄物", "回收", "處理設施"],
  },

  wfOther: {
    key: "wfOther",
    country: "TW", section: { theme: "廢棄物 Waste", group: "處理設施" },
    ...layerName({ zh: "其他事廢設施", alt: "Other" }),
    expandable: true,
    color: "#6b7280",
    icon: MapPinned,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "waste_facilities", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "wasteMapboxLayers：自建 source waste-wfOther-src + 2 circle layer，facility_type ∈ {other, food_waste_processing, repair_shop} 切分（本主題量級最大的一層）—— 非 OVERLAY_REGISTRY",
    },
    legend: null,
    popup: "wasteFacility",
    params: { count: 3, kinds: ["slider", "slider", "slider"] },
    description: "其他事業廢棄物處理設施（3,164 處，含廚餘處理與維修廠）",
    topics: ["廢棄物", "處理設施", "事業廢棄物"],
  },

  // ══════════════════════════════════════════════════════════════════
  // 🌾 農業 Agriculture 29 層（AR-22 Phase 2 批 7）
  // ══════════════════════════════════════════════════════════════════
  //
  // 四種 dataClass 全到齊（A 5 / B 9 / C 8 / D 7，繼批 4 醫療、批 6 環境氣候之後第三次），
  // 且三種「非 OVERLAY_REGISTRY」形狀在同一主題內並存：
  //
  //   - **C 動態 8 層**（畜牧飼養場 7 ＋ 屠宰場）走 `dynamicData` overlay config，
  //     資料來自 owner-only RPC；`fallbackUrl` 指的那兩個 geojson **刻意不上傳 S3**
  //     （upload 腳本註解在案、pull 端還 `rm -f`）—— 不是漏，是斷 prod 供應的設計。
  //   - **D 7 層**全部走 `agricultureLayerFactory`（PMTiles factory，同批 3 fireIsochrone /
  //     批 6 floodSensorIsochrone 的形狀）：hook 自建 PmTiles source，沒有 registry entry
  //     可派生 → D，但檔案照樣要進 deploy 清單，路徑記在 `source.note` 裡。
  //   - `agriPOI` 是 D 之中唯一的 **geojson lazy hydrate**（空 FC 起手，visible 才 fetch）。
  //
  // legend 拍板④：本主題**沒有任何一層屬於已有 manifest 成員的圖例家族**
  // → 例外條款不觸發，10 個 legend id 全數照機械規則取 LEGEND_REGISTRY entry 的首個 key，
  // 5 層合法無圖例（agriculture / agriLeisureFarmZones / agriRuralRegen / agriSoil / farmRoads）。
  //
  // 色票拍板①：`agriPOITypes` 的 `AGRI_POI_TYPES[].color` 是 **poi_type-keyed**
  //（餵 factory 的 circle-color match 表達式），`LAYER_COLORS` 從未 import → 寫字面 hex
  //（`agriPOI` 的 #6a1b9a 同時是該表 agritourism_certified 的色，是巧合）。

  agriPOI: {
    key: "agriPOI",
    country: "TW", section: { theme: "農業 Agriculture", group: "農產銷售與農旅 Produce Sales & Agritourism" },
    ...layerName({ zh: "休農場 / 田媽媽 / 特色農旅", alt: "POI" }),
    expandable: true,
    color: "#6a1b9a",
    icon: Store,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "agriculture_pois", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "agricultureLayerFactory.ensureAgriPOILayers：自建 geojson source agri-pois（空 FC 起手，toggle 開才 lazy fetch public/agriculture/agriculture_pois.geojson，走 loadingRegistry）+ 1 circle layer agri-pois-circle，依 poi_type match 上色 —— 非 OVERLAY_REGISTRY",
      staticAssets: ["./agriculture/agriculture_pois.geojson"],
    },
    legend: "agriPOI",
    popup: "agriPOI",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "休閒農場／田媽媽／特色農業旅遊場域三合一 POI（840 點）",
    topics: ["農業", "觀光", "點位"],
  },

  agriRetail: {
    key: "agriRetail",
    country: "TW", section: { theme: "農業 Agriculture", group: "農產銷售與農旅 Produce Sales & Agritourism" },
    ...layerName({ zh: "農產零售商", alt: "Retail" }),
    expandable: true,
    color: "#e91e63",
    icon: ShoppingCart,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "agri_retail_companies", confidence: "HIGH" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "agri-retail",
      url: "./agriculture/agri_retail_companies.pmtiles",
      sourceLayer: "agri_retail",
      minzoom: 0,
      maxzoom: 12,
    },
    legend: "agriRetail",
    popup: "agriRetail",
    params: { count: 3, kinds: ["palette", "slider", "slider"] },
    description: "農產零售商登記點位",
    topics: ["農業", "商業", "點位"],
  },

  agriProduceWholesale: {
    key: "agriProduceWholesale",
    country: "TW", section: { theme: "農業 Agriculture", group: "農產銷售與農旅 Produce Sales & Agritourism" },
    ...layerName({ zh: "蔬果批發商", alt: "Produce Wholesale" }),
    expandable: true,
    color: "#3f51b5",
    icon: Truck,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "produce_wholesale_companies", confidence: "HIGH" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "agri-produce-wholesale",
      url: "./agriculture/produce_wholesale_companies.pmtiles",
      sourceLayer: "produce_wholesale",
      minzoom: 0,
      maxzoom: 12,
    },
    legend: "agriRetail",
    popup: "agriProduceWholesale",
    params: { count: 3, kinds: ["palette", "slider", "slider"] },
    description: "蔬果批發商登記點位",
    topics: ["農業", "商業", "點位"],
  },

  agriWholesaleMarket: {
    key: "agriWholesaleMarket",
    country: "TW", section: { theme: "農業 Agriculture", group: "農產銷售與農旅 Produce Sales & Agritourism" },
    ...layerName({ zh: "農產批發市場", alt: "Wholesale Market" }),
    expandable: true,
    color: "#ffd600",
    icon: Warehouse,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "agri_wholesale_market_companies", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "agri-wholesale-market",
      url: "./agriculture/agri_wholesale_market_companies.geojson",
    },
    legend: "agriRetail",
    popup: "agriWholesaleMarket",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "農產批發市場（果菜／花卉／魚類等公有批發市場）",
    topics: ["農業", "商業", "點位"],
  },

  // ── 🐷 畜牧 Livestock ───────────────────────────────────────────────
  // ⚠️ 飼養場 7 層是**多個 key 各自一筆 config 共用同一個 `sourceId` `livestock-farms`**
  //    （同批 3 教育 edu-schools ×7、批 2 運動場館 ×5）——**不是**拍板②的「同 key 多 config」，
  //    仍寫單數形，契約測試按 `id` 過濾不受影響。7 層以畜種 filter 切分同一份資料，
  //    popup 也共用一個 `livestockFarm`（7 → 1）。
  // ⚠️ 它們是站主限定：資料走 owner-data 私人檔（/api/private-research/owner-data/livestock-*，2026-11-08 起取代 owner-only RPC），
  //    `kind: "supabase"` 在這裡的意思是 dynamicData（空 FC 起手、hook setData），fallbackUrl 用共用的 _empty.geojson。
  //    名單來源是 topics 的 "OWNER_ONLY"（GATED_LAYERS 由此派生），
  //    不用 `gated` 欄位（`gated` 對齊的是 LayerDef → 照現況不填）。
  livestockFarmPig: {
    key: "livestockFarmPig",
    country: "TW", section: { theme: "農業 Agriculture", group: "畜牧 Livestock" },
    ...layerName({ zh: "畜禽飼養場·豬", alt: "Pig Farms" }),
    expandable: true,
    color: "#ec6a5e",
    icon: PawPrint,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "livestock_farms", confidence: "MED" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "livestock-farms",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "livestockFarmPig",
    popup: "livestockFarm",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "養豬場登記點位（依飼養規模分級）",
    topics: ["農業", "畜牧", "動態", "OWNER_ONLY"],
  },

  livestockFarmChicken: {
    key: "livestockFarmChicken",
    country: "TW", section: { theme: "農業 Agriculture", group: "畜牧 Livestock" },
    ...layerName({ zh: "畜禽飼養場·雞", alt: "Chicken Farms" }),
    expandable: true,
    color: "#f4b400",
    icon: PawPrint,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "livestock_farms", confidence: "MED" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "livestock-farms",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "livestockFarmPig",
    popup: "livestockFarm",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "養雞場登記點位（蛋雞／肉雞）",
    topics: ["農業", "畜牧", "動態", "OWNER_ONLY"],
  },

  livestockFarmCattle: {
    key: "livestockFarmCattle",
    country: "TW", section: { theme: "農業 Agriculture", group: "畜牧 Livestock" },
    ...layerName({ zh: "畜禽飼養場·牛", alt: "Cattle Farms" }),
    expandable: true,
    color: "#6d4c41",
    icon: PawPrint,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "livestock_farms", confidence: "MED" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "livestock-farms",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "livestockFarmPig",
    popup: "livestockFarm",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "養牛場登記點位（乳牛／肉牛）",
    topics: ["農業", "畜牧", "動態", "OWNER_ONLY"],
  },

  livestockFarmDuck: {
    key: "livestockFarmDuck",
    country: "TW", section: { theme: "農業 Agriculture", group: "畜牧 Livestock" },
    ...layerName({ zh: "畜禽飼養場·鴨", alt: "Duck Farms" }),
    expandable: true,
    color: "#00897b",
    icon: PawPrint,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "livestock_farms", confidence: "MED" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "livestock-farms",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "livestockFarmPig",
    popup: "livestockFarm",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "養鴨場登記點位",
    topics: ["農業", "畜牧", "動態", "OWNER_ONLY"],
  },

  livestockFarmGoose: {
    key: "livestockFarmGoose",
    country: "TW", section: { theme: "農業 Agriculture", group: "畜牧 Livestock" },
    ...layerName({ zh: "畜禽飼養場·鵝", alt: "Goose Farms" }),
    expandable: true,
    color: "#26c6da",
    icon: PawPrint,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "livestock_farms", confidence: "MED" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "livestock-farms",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "livestockFarmPig",
    popup: "livestockFarm",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "養鵝場登記點位",
    topics: ["農業", "畜牧", "動態", "OWNER_ONLY"],
  },

  livestockFarmSheep: {
    key: "livestockFarmSheep",
    country: "TW", section: { theme: "農業 Agriculture", group: "畜牧 Livestock" },
    ...layerName({ zh: "畜禽飼養場·羊", alt: "Sheep/Goat Farms" }),
    expandable: true,
    color: "#ab47bc",
    icon: PawPrint,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "livestock_farms", confidence: "MED" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "livestock-farms",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "livestockFarmPig",
    popup: "livestockFarm",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "養羊場登記點位（綿羊／山羊）",
    topics: ["農業", "畜牧", "動態", "OWNER_ONLY"],
  },

  livestockFarmOther: {
    key: "livestockFarmOther",
    country: "TW", section: { theme: "農業 Agriculture", group: "畜牧 Livestock" },
    ...layerName({ zh: "畜禽飼養場·其他", alt: "Other Farms" }),
    expandable: true,
    color: "#9e9e9e",
    icon: PawPrint,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "livestock_farms", confidence: "MED" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "livestock-farms",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "livestockFarmPig",
    popup: "livestockFarm",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "其他畜禽飼養場（鹿／兔／鴕鳥等）",
    topics: ["農業", "畜牧", "動態", "OWNER_ONLY"],
  },

  livestockSlaughter: {
    key: "livestockSlaughter",
    country: "TW", section: { theme: "農業 Agriculture", group: "畜牧 Livestock" },
    ...layerName({ zh: "屠宰場", alt: "Slaughterhouses" }),
    expandable: true,
    color: "#c62828",
    icon: Factory,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "slaughterhouses", confidence: "HIGH" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "livestock-slaughter",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "livestockSlaughter",
    popup: "livestockSlaughter",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "合法屠宰場（依屠宰畜種與規模）",
    topics: ["農業", "畜牧", "動態", "OWNER_ONLY"],
  },

  livestockFeed: {
    key: "livestockFeed",
    country: "TW", section: { theme: "農業 Agriculture", group: "畜牧 Livestock" },
    ...layerName({ zh: "飼料廠", alt: "Feed Factories" }),
    expandable: true,
    color: "#455a64",
    icon: Warehouse,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "feed_factories", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "livestock-feed",
      url: "./agriculture/feed_factories.geojson",
    },
    legend: "livestockSlaughter",
    popup: "livestockFeed",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "飼料製造工廠登記點位",
    topics: ["農業", "畜牧", "點位"],
  },

  livestockMarket: {
    key: "livestockMarket",
    country: "TW", section: { theme: "農業 Agriculture", group: "畜牧 Livestock" },
    ...layerName({ zh: "拍賣/批發市場", alt: "Markets" }),
    expandable: true,
    color: "#d500f9",
    icon: ShoppingCart,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "livestock_markets", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "livestock-market",
      url: "./agriculture/livestock_markets.geojson",
    },
    legend: "livestockSlaughter",
    popup: "livestockMarket",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "家畜禽拍賣／批發市場",
    topics: ["農業", "畜牧", "點位"],
  },

  // ── 🐟 養殖漁業 Aquaculture ────────────────────────────────────────
  aquaculturePonds: {
    key: "aquaculturePonds",
    country: "TW", section: { theme: "農業 Agriculture", group: "養殖漁業 Aquaculture" },
    ...layerName({ zh: "逐口魚塭", alt: "Aquaculture Ponds" }),
    expandable: true,
    color: "#26c6da",
    icon: Fish,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "aquaculture_ponds_osm", confidence: "MED" }],
    },
    dataClass: "B",
    source: [
      {
        kind: "pmtiles",
        sourceId: "aquaculture-ponds",
        url: "./fishery/aquaculture_ponds_osm.pmtiles",
        sourceLayer: "aquaculture_ponds_osm",
        minzoom: 5,
        maxzoom: 14,
      },
      { kind: "pmtiles", sourceId: "aquaculture-ponds-points", url: "./fishery/aquaculture_ponds_osm_points.pmtiles", sourceLayer: "aquaculture_ponds_osm_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "aquaculturePonds",
    popup: "aquaculturePonds",
    params: { count: 4, kinds: ["select", "slider", "palette", "slider"] },
    description: "逐口魚塭範圍（OSM 水體標註）",
    topics: ["農業", "漁業", "養殖"],
  },

  aquacultureZone: {
    key: "aquacultureZone",
    country: "TW", section: { theme: "農業 Agriculture", group: "養殖漁業 Aquaculture" },
    ...layerName({ zh: "養殖漁業生產區", alt: "Production Zone" }),
    expandable: true,
    color: "#66bb6a",
    icon: Fish,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "aquaculture_production_zone", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: [
      {
      kind: "geojson",
      sourceId: "aquaculture-zone",
      url: "./fishery/aquaculture_production_zone.geojson",
    },
      { kind: "geojson", sourceId: "aquaculture-zone-points", url: "./fishery/aquaculture_production_zone.geojson" },
    ],
    legend: "aquaculturePonds",
    popup: "aquacultureZone",
    params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "官方劃設的養殖漁業生產區範圍",
    topics: ["農業", "漁業", "分區"],
  },

  aquacultureCageNet: {
    key: "aquacultureCageNet",
    country: "TW", section: { theme: "農業 Agriculture", group: "養殖漁業 Aquaculture" },
    ...layerName({ zh: "海上箱網", alt: "Cage Net" }),
    expandable: true,
    color: "#5c6bc0",
    icon: Fish,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "aquaculture_cage_net", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: [
      {
      kind: "geojson",
      sourceId: "aquaculture-cage-net",
      url: "./fishery/aquaculture_cage_net.geojson",
    },
      { kind: "geojson", sourceId: "aquaculture-cage-net-points", url: "./fishery/aquaculture_cage_net.geojson" },
    ],
    legend: "aquaculturePonds",
    popup: "aquacultureCageNet",
    params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "海上箱網養殖區範圍",
    topics: ["農業", "漁業", "海域"],
  },

  aquacultureWaterSatellite: {
    key: "aquacultureWaterSatellite",
    country: "TW", section: { theme: "農業 Agriculture", group: "養殖漁業 Aquaculture" },
    ...layerName({ zh: "衛星偵測養殖水體", alt: "Satellite Detected" }),
    expandable: true,
    color: "#26c6da",
    icon: Satellite,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "aquaculture_water_satellite", confidence: "HIGH" }],
    },
    dataClass: "B",
    source: [
      {
      kind: "pmtiles",
      sourceId: "aquaculture-water-satellite",
      url: "./fishery/aquaculture_water_satellite.pmtiles",
      sourceLayer: "aquaculture_water_satellite",
      minzoom: 5,
      maxzoom: 14,
    },
      { kind: "pmtiles", sourceId: "aquaculture-water-satellite-points", url: "./fishery/aquaculture_water_satellite_points.pmtiles", sourceLayer: "aquaculture_water_satellite_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "aquaculturePonds",
    popup: "aquacultureWaterSatellite",
    params: { count: 5, kinds: ["select", "select", "slider", "palette", "slider"] },
    description: "衛星影像偵測出的養殖水體（補官方圖資之不足）",
    topics: ["農業", "漁業", "遙測"],
  },

  aquacultureWaterSatelliteMoa: {
    key: "aquacultureWaterSatelliteMoa",
    country: "TW", section: { theme: "農業 Agriculture", group: "養殖漁業 Aquaculture" },
    ...layerName({ zh: "魚塭·官方標籤版", alt: "MOA Labeled", qualifier: "2026-07" }),
    expandable: true,
    color: "#26c6da",
    icon: ShieldCheck,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "aquaculture_water_satellite_moa", confidence: "HIGH" }],
    },
    dataClass: "B",
    source: [
      {
      kind: "pmtiles",
      sourceId: "aquaculture-water-satellite-moa",
      url: "./fishery/aquaculture_water_satellite_moa.pmtiles",
      sourceLayer: "aquaculture_water_satellite_moa",
      minzoom: 5,
      maxzoom: 14,
    },
      { kind: "pmtiles", sourceId: "aquaculture-water-satellite-moa-points", url: "./fishery/aquaculture_water_satellite_moa_points.pmtiles", sourceLayer: "aquaculture_water_satellite_moa_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "aquacultureWaterSatelliteMoa",
    popup: "aquacultureWaterSatelliteMoa",
    params: { count: 7, kinds: ["select", "slider", "toggle", "toggle", "toggle", "palette", "slider"] },
    description: "農業部標籤版魚塭圖資（2026-07 版）",
    topics: ["農業", "漁業", "官方圖資"],
  },

  // ⚠️ 本層是**新舊名並存**的狀態，三個欄位刻意不一致，改動前先讀完這段（B170 / master c016f15）：
  //    上游 analytics 2026-08-11 把 dataset_id 由 `aquaculture_water_satellite_union`
  //    改名為 `aquaculture_water_sat_union`（少一個 satellite）。
  //      · upstream.datasetId → **新名**（跟著上游 catalog 走）
  //      · source.url         → **新名**（c016f15 已 git mv public/fishery/ 的實體檔）
  //      · source.sourceId    → **舊名**（純前端 Mapbox source 識別字，改它等於無謂的全域改名）
  //      · source.sourceLayer → **舊名，且不要改**：MVT 內部層名烙在 2026-07 版 pmtiles
  //        二進位裡（tippecanoe --layer aquaculture_water_satellite_union），不隨外部檔名/
  //        dataset_id 改名而變。要等上游重產 pmtiles 才會變成新名，屆時此處與
  //        overlayRegistry 同一處註解需一起同步。
  aquacultureWaterUnion: {
    key: "aquacultureWaterUnion",
    country: "TW", section: { theme: "農業 Agriculture", group: "養殖漁業 Aquaculture" },
    ...layerName({ zh: "魚塭·整合版（官方∪衛星）", alt: "Union" }),
    expandable: true,
    color: "#26c6da",
    icon: Layers,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "aquaculture_water_sat_union", confidence: "HIGH" }],
    },
    dataClass: "B",
    source: [
      {
      kind: "pmtiles",
      sourceId: "aquaculture-water-satellite-union",
      url: "./fishery/aquaculture_water_sat_union.pmtiles",
      sourceLayer: "aquaculture_water_satellite_union",
      minzoom: 5,
      maxzoom: 14,
    },
      { kind: "pmtiles", sourceId: "aquaculture-water-satellite-union-points", url: "./fishery/aquaculture_water_sat_union_points.pmtiles", sourceLayer: "aquaculture_water_satellite_union_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "aquacultureWaterUnion",
    popup: "aquacultureWaterUnion",
    params: { count: 6, kinds: ["select", "slider", "toggle", "toggle", "toggle", "slider"] },
    description: "官方標籤 ∪ 衛星偵測的魚塭整合圖層",
    topics: ["農業", "漁業", "整合"],
  },

  aquacultureIntegrated: {
    key: "aquacultureIntegrated",
    country: "TW", section: { theme: "農業 Agriculture", group: "養殖漁業 Aquaculture" },
    ...layerName({ zh: "養殖漁業整合", alt: "Integrated" }),
    expandable: true,
    color: "#26c6da",
    icon: Fish,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromLayers: ["aquaculturePonds", "aquacultureWaterSatellite", "aquacultureZone"],
      derivationType: "aggregate",
      processing: "整合逐口魚塭（OSM）+ 衛星偵測補充 + 生產區為單一 PMTiles（20,212 面），依 source 三色染色",
      processingText: "把開放街圖的逐口魚塭、衛星偵測補充的魚塭和養殖生產區合併成一份共 20,212 個面的圖，依資料來源分三種顏色。",
      note: "派生分析：三來源養殖面聚合",
    },
    dataClass: "B",
    source: [
      {
      kind: "pmtiles",
      sourceId: "aquaculture-integrated",
      url: "./fishery/aquaculture_integrated.pmtiles",
      sourceLayer: "aquaculture_integrated",
      minzoom: 5,
      maxzoom: 14,
    },
      { kind: "pmtiles", sourceId: "aquaculture-integrated-points", url: "./fishery/aquaculture_integrated_points.pmtiles", sourceLayer: "aquaculture_integrated_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "aquacultureIntegrated",
    popup: "aquacultureIntegrated",
    params: { count: 5, kinds: ["select", "multiSelect", "slider", "palette", "slider"] },
    description: "三來源養殖面聚合（逐口魚塭 + 衛星偵測 + 生產區，20,212 面依來源三色）",
    topics: ["農業", "漁業", "派生分析"],
  },

  // ── 面 / 分區 ──────────────────────────────────────────────────────
  // ⚠️ 以下 3 層與土壤 3 層都是 dataClass **D 但不折不扣的 PMTiles**
  //    （同批 5 slopeVector / aspectVector、批 6 floodSensorIsochrone）：
  //    agricultureLayerFactory 自建 PmTiles source，沒有 registry entry 可派生 →
  //    觸點 #20 的部署清單只掃 `dataClass === "B"` 會全部漏掉，檔路徑記在 note 裡。
  agriculture: {
    key: "agriculture",
    country: "TW", section: { theme: "農業 Agriculture", group: "農地與農路 Farmland & Farm Roads" },
    ...layerName({ zh: "農田範圍", alt: "FTW Fields", qualifier: "2025" }),
    expandable: true,
    color: "#2e7d32",
    icon: Sprout,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "ftw_fields", confidence: "MED" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "agricultureLayerFactory.ensureAgricultureLayers：自建 PmTiles source agri-ftw-fields（public/agriculture/ftw_fields_2025.pmtiles，source-layer fields，z5-14）+ 2 layer（-fill z5 起 / -outline z10 起），fill 透明度依 confidence —— 非 OVERLAY_REGISTRY",
      staticAssets: ["./agriculture/ftw_fields_2025.pmtiles"],
    },
    legend: null,
    // W2：切片只帶 tippecanoe 白名單 4 欄（field_id / confidence_mean / area_ha /
    // source_tile）。confidence_mean 實測值域僅 [0.500, 0.581]（上游 catalog 明載
    // 上限 0.6）→ panel 不畫成 0~100% 進度條，並揭露「AI 推論非法定分區、會高估」。
    popup: "agricultureField",
    params: { count: 7, kinds: ["select", "slider", "slider", "toggle", "slider", "palette", "slider"] },
    description: "全台農田範圍（FTW Fields 2025，38.6 萬田區）",
    topics: ["農業", "農地", "面"],
  },

  agriLeisureFarmZones: {
    key: "agriLeisureFarmZones",
    country: "TW", section: { theme: "農業 Agriculture", group: "農地與農路 Farmland & Farm Roads" },
    ...layerName({ zh: "休閒農業區", alt: "Leisure Farm Zones" }),
    expandable: true,
    color: "#66bb6a",
    icon: Sprout,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "leisure_farm_zones_2025", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "agricultureLayerFactory.ensureAgriLeisureFarmZonesLayers：自建 PmTiles source agri-leisure-farm-zones（public/agriculture/leisure_farm_zones_2025.pmtiles，source-layer leisure_farm_zones，z6-13）+ fill＋outline 兩個子圖層（ensureSimplePolyLayer） —— 非 OVERLAY_REGISTRY",
      staticAssets: ["./agriculture/leisure_farm_zones_2025.pmtiles"],
    },
    legend: null,
    popup: "agriLeisureFarmZones",
    params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "官方劃設的休閒農業區範圍（2025 版）",
    topics: ["農業", "觀光", "分區"],
  },

  agriRuralRegen: {
    key: "agriRuralRegen",
    country: "TW", section: { theme: "原民與農村 Indigenous & Rural", group: "農村 Rural" },
    ...layerName({ zh: "農村再生社區", alt: "Rural Regen" }),
    expandable: true,
    color: "#ffb74d",
    icon: MapPinned,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "rural_regen_communities_2025", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "agricultureLayerFactory.ensureAgriRuralRegenLayers：自建 PmTiles source agri-rural-regen（public/agriculture/rural_regen_communities_2025.pmtiles，source-layer rural_regen_communities，z7-13）+ fill＋outline 兩個子圖層（ensureSimplePolyLayer） —— 非 OVERLAY_REGISTRY",
      staticAssets: ["./agriculture/rural_regen_communities_2025.pmtiles"],
    },
    legend: null,
    popup: "agriRuralRegen",
    params: { count: 3, kinds: ["select", "slider", "slider"] },
    description: "農村再生計畫社區範圍（2025 版）",
    topics: ["農業", "農村", "分區"],
  },

  ecoNetworkZones: {
    key: "ecoNetworkZones",
    country: "TW", section: { theme: "自然保育 Conservation", group: "綠網與生態 Ecological Networks" },
    ...layerName({ zh: "國土綠網分區", alt: "Eco Network Zones" }),
    expandable: true,
    color: "#4caf50",
    icon: Mountain,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "eco_network_zones", confidence: "HIGH" }],
    },
    dataClass: "B",
    source: [
      {
      kind: "pmtiles",
      sourceId: "eco-network-zones",
      url: "./agriculture/eco_network_zones.pmtiles",
      sourceLayer: "eco_network_zones",
      minzoom: 0,
      maxzoom: 13,
    },
      { kind: "pmtiles", sourceId: "eco-network-zones-points", url: "./agriculture/eco_network_zones_points.pmtiles", sourceLayer: "eco_network_zones_points", minzoom: 4, maxzoom: 10 },
    ],
    legend: "ecoNetworkZones",
    popup: "ecoNetworkZones",
    params: { count: 4, kinds: ["select", "multiSelect", "slider", "slider"] },
    description: "國土生態綠網保育軸帶分區",
    topics: ["農業", "生態", "分區"],
  },

  // ── 土壤 ───────────────────────────────────────────────────────────
  agriSoil: {
    key: "agriSoil",
    country: "TW", section: { theme: "農業 Agriculture", group: "土壤" },
    ...layerName({ zh: "全台土壤分類", alt: "Soil Map" }),
    expandable: true,
    color: "#8d6e63",
    icon: Mountain,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "soil_map_national", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "agricultureLayerFactory.ensureAgriSoilLayers：自建 PmTiles source agri-soil（public/agriculture/soil_map_national.pmtiles，source-layer soil，z6-13）+ fill＋outline 兩個子圖層（ensureSimplePolyLayer） —— 非 OVERLAY_REGISTRY",
      staticAssets: ["./agriculture/soil_map_national.pmtiles"],
    },
    legend: null,
    popup: "agriSoil",
    params: { count: 4, kinds: ["select", "slider", "palette", "slider"] },
    description: "全台土壤分類圖（土綱／土類）",
    topics: ["農業", "土壤", "面"],
  },

  agriSoilFertility: {
    key: "agriSoilFertility",
    country: "TW", section: { theme: "農業 Agriculture", group: "土壤" },
    ...layerName({ zh: "土壤肥力", alt: "Soil Fertility", qualifier: "250m" }),
    expandable: true,
    color: "#00897b",
    icon: Sprout,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "soil_fertility_grid_250m", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "agricultureLayerFactory.ensureAgriSoilFertilityLayers：自建 PmTiles source agri-soil-fertility（public/agriculture/soil_fertility_grid_250m.pmtiles，source-layer soil_fertility，z8-14；§3.8 另有 z7 小檔 soil_fertility_grid_250m_z7 接 z7–8）+ 1 fill layer，依 select 控件切換 SOIL_FERTILITY_METRICS 指標染色 —— 非 OVERLAY_REGISTRY",
      staticAssets: ["./agriculture/soil_fertility_grid_250m.pmtiles", "./agriculture/soil_fertility_grid_250m_z7.pmtiles"],
    },
    legend: "agriSoilFertility",
    popup: "agriSoilFertility",
    params: { count: 2, kinds: ["slider", "select"] },
    description: "250m 網格土壤肥力（pH／有機質／氮磷鉀等多指標可切換）",
    topics: ["農業", "土壤", "網格"],
  },

  agriCropSuitability: {
    key: "agriCropSuitability",
    country: "TW", section: { theme: "農業 Agriculture", group: "土壤" },
    ...layerName({ zh: "作物適栽", alt: "Crop Suitability" }),
    expandable: true,
    color: "#1b5e20",
    icon: Sprout,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "crop_suitability_132", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "agricultureLayerFactory.ensureAgriCropSuitabilityLayers：自建 PmTiles source agri-crop-suitability（public/agriculture/crop_suitability_132.pmtiles，source-layer crop_suitability，z6-13）+ 1 fill layer，以 select 控件的 crop_layer_id 做 layer-level filter 切換作物 —— 非 OVERLAY_REGISTRY",
      staticAssets: ["./agriculture/crop_suitability_132.pmtiles"],
    },
    legend: "agriCropSuitability",
    popup: "agriCropSuitability",
    params: { count: 5, kinds: ["select", "slider", "select", "palette", "slider"] },
    description: "132 種作物的適栽分級圖（依 select 切換作物）",
    topics: ["農業", "土壤", "作物"],
  },

  // ── 線 ─────────────────────────────────────────────────────────────
  farmRoads: {
    key: "farmRoads",
    country: "TW", section: { theme: "農業 Agriculture", group: "農地與農路 Farmland & Farm Roads" },
    ...layerName({ zh: "農路", alt: "Farm Roads" }),
    expandable: true,
    color: "#a4b494",
    icon: Route,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "farm_roads", confidence: "HIGH" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "farm-roads",
      url: "./agriculture/farm_roads.pmtiles",
      sourceLayer: "farm_roads",
      minzoom: 0,
      maxzoom: 13,
    },
    legend: null,
    popup: "farmRoads",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "農路線形（含 glow 底線與主線兩層）",
    topics: ["農業", "路網", "線"],
  },
  // ══════════════════════════════════════════════════════════════════
  // 🚦 交通 Move —— 樞紐節點 7 ＋ 場站 6 ＋ 即時運具 5（AR-22 Phase 2 批 8-1）
  // ══════════════════════════════════════════════════════════════════
  //
  // 交通主題共 33 層，其中 `rail`（Phase 1 試點）與 `cctv`（試點）已搬，本批搬剩下 31 層，
  // 分兩個 commit：本段 18 層（樞紐節點 / 場站 / 即時運具），下一段 13 層（路網 / 即時監控 / 停車）。
  //
  // ⚠️ **本段是「popup 判準第五層修正（有點選互動 ≠ 有 popup）」規模最大的一次**：
  // 即時運具 5 層裡有 4 層走**獨立 tooltip 狀態**而不是 `setFeatureInfo` ——
  //   busLive / touristShuttleLive → `setBusTooltipInfo`（兩者共用同一個 bus tooltip）
  //   flights                      → `setTooltipInfo`（flight tooltip）
  //   busIntercityLive             → 連 picking 都沒有（useMapInteraction 完全沒提到它）
  // 只有 `ships` 是真的 `setFeatureInfo({ layerType: "ship" })`（批 4 的
  // `extractNonGisFeatureTypes` 已涵蓋）。照「Three.js 一定有 popup」推會四層全填錯。
  //
  // `stationsTHSR` 與 `stationsTRA` 的站體面及派生面心、`stationsMetro` 的原始點
  // 全部共用 `railStation` popup。點層在 GIS_LAYERS 前段，站體面放末段，
  // 避免面範圍搖先同區的細節點位。
  //
  // dataClass：A 8 ／ B 1（busStationsCity 是 PMTiles）／ D 9。
  // 9 個 D 沒有一個是「自繪 = 沒資料」：航空 4 層自建 PmTilesSource（同批 5 slopeVector /
  // 批 6 floodSensorIsochrone），即時運具 5 層是 Three.js scene 餵 Supabase RPC。
  // 檔路徑一律記進 `source.note`（觸點 #20 掃 dataClass B 會全漏）。

  // ── 樞紐節點 ───────────────────────────────────────────────────────
  ports: {
    key: "ports",
    country: "TW", section: { theme: "交通 Move", group: "樞紐節點" },
    ...layerName({ zh: "港口", alt: "Port" }),
    expandable: true,
    color: "#4a90d9",
    icon: Anchor,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "ports", confidence: "MED" }],
    },
    dataClass: "A",
    source: [
      { kind: "geojson", sourceId: "port-polygons", url: "./geo/port_polygons.geojson" },
      { kind: "geojson", sourceId: "port-centroids", url: "./geo/port_polygons.geojson" },
    ],
    legend: "ports",
    popup: "port",
    params: { count: 7, kinds: ["multiSelect", "slider", "select", "slider", "slider", "toggle", "slider"] },
    description: "港口實際範圍／代表點切換，依港口等級上色，可另開 3D 光柱",
    topics: ["交通", "港口", "樞紐"],
  },

  airports: {
    key: "airports",
    country: "TW", section: { theme: "交通 Move", group: "樞紐節點" },
    ...layerName({ zh: "機場", alt: "Airport" }),
    expandable: true,
    color: "#daa520",
    icon: PlaneTakeoff,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "airport", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: [
      { kind: "geojson", sourceId: "airport-boundaries", url: "./geo/airports.geojson" },
      { kind: "geojson", sourceId: "airport-centroids", url: "./geo/airports.geojson" },
    ],
    legend: null,
    popup: "airport",
    params: { count: 6, kinds: ["slider", "select", "slider", "slider", "toggle", "slider"] },
    description: "機場實際範圍／代表點切換，可另開 3D 光柱",
    topics: ["交通", "航空", "樞紐"],
  },

  lighthouses: {
    key: "lighthouses",
    country: "TW", section: { theme: "交通 Move", group: "樞紐節點" },
    ...layerName({ zh: "燈塔", alt: "Lighthouse" }),
    expandable: true,
    color: "#ffd700",
    icon: Lightbulb,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "light_house", confidence: "HIGH" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "lighthouses", url: "./geo/lighthouse.geojson" },
    legend: null,
    popup: "lighthouse",
    params: { count: 2, kinds: ["slider", "toggle"] },
    // ⚠️ 有 registry entry（→ A）但**同時**有 Three.js `LighthouseScene` 的旋轉光束
    //    （Beam toggle 控制它）。兩套渲染並存不改變體質判準：有 entry 就派生得動。
    //    同批 6 `waterDam`（GIS_LAYERS 條目與 raycast 並存）的鏡像。
    description: "燈塔點位（雙圓光暈，可切換立體旋轉光束與照射距離）",
    topics: ["交通", "航海", "樞紐"],
  },

  aviationControl: {
    key: "aviationControl",
    country: "TW", section: { theme: "交通 Move", group: "樞紐節點" },
    ...layerName({ zh: "飛航情報/終端管制", alt: "FIR + TMA" }),
    expandable: true,
    color: "#4682B4",
    icon: Plane,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "airspace_aip", confidence: "LOW" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useAviationAirspaceLayer 自建 PmTilesSource（無 OVERLAY_REGISTRY entry）：./coverage/aviation_airspace.pmtiles（z4-12，source-layer aviation_airspace）—— 與 aviationRestricted **共用同一份切片**，以 `layer` 欄位 filter 拆兩個 toggle（本層 = FIR 3 + TMA 6；FIR 範圍極大只畫邊框，TMA 才有淡 fill）",
      staticAssets: ["./coverage/aviation_airspace.pmtiles"],
    },
    legend: "aviationControl",
    popup: "aviationControl",
    params: { count: 2, kinds: ["multiSelect", "slider"] },
    description: "飛航情報區 FIR ＋ 終端管制區 TMA（航管區域，非禁航）",
    topics: ["交通", "航空", "空域"],
  },

  aviationRestricted: {
    key: "aviationRestricted",
    country: "TW", section: { theme: "交通 Move", group: "樞紐節點" },
    ...layerName({ zh: "機場管制/限航/危險", alt: "CTR+RCR+DANGER" }),
    expandable: true,
    color: "#DC3545",
    icon: Hexagon,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "drone_restricted_zones", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "同 aviationControl 的 ./coverage/aviation_airspace.pmtiles（useAviationAirspaceLayer），本層 filter = CTR + CONTROL + SURFACE + RCR + DANGER + ULZ + CIRCUIT 共 72 區，按類別走 ICAO 色",
      staticAssets: ["./coverage/aviation_airspace.pmtiles"],
    },
    // 與 aviationControl 共用同一筆 LEGEND_REGISTRY entry（機械規則取其首 key）
    legend: "aviationControl",
    popup: "aviationRestricted",
    params: { count: 2, kinds: ["multiSelect", "slider"] },
    description: "對航空器有限制的具體區域（機場管制／軍方限航／危險／起降航線）",
    topics: ["交通", "航空", "空域", "管制"],
  },

  droneNoFlyZone: {
    key: "droneNoFlyZone",
    country: "TW", section: { theme: "交通 Move", group: "樞紐節點" },
    ...layerName({ zh: "無人機紅區／未分類快照", alt: "Drone NFZ" }),
    expandable: true,
    color: "#DC3545",
    icon: Ban,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "drone_restricted_zones", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useDroneRestrictedZonesLayer 自建 PmTilesSource（無 OVERLAY_REGISTRY entry）：./coverage/drone_restricted_zones.pmtiles（11MB，z5-14，source-layer drone_restricted_zones）—— 與 droneRestrictedZone 共用 2026-06-30 快照切片，以「空域顏色」欄位拆兩個 toggle（本層 = 紅區 4,311 ＋ 未分類 1,324）；未分類或歷史顏色不能判定當前飛行規則",
      staticAssets: ["./coverage/drone_restricted_zones.pmtiles"],
    },
    legend: "droneNoFlyZone",
    popup: "droneNoFlyZone",
    params: { count: 1, kinds: ["slider"] },
    description: "民航局 dronegis 2026-06-30 歷史紅區及未分類參考範圍（5,635 面）；有效日期多數缺值，不作當前飛行判定",
    topics: ["交通", "航空", "無人機", "管制"],
  },

  droneRestrictedZone: {
    key: "droneRestrictedZone",
    country: "TW", section: { theme: "交通 Move", group: "樞紐節點" },
    ...layerName({ zh: "無人機黃區快照", alt: "Drone Restricted" }),
    expandable: true,
    color: "#FFC107",
    icon: AlertTriangle,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "drone_restricted_zones", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "同 droneNoFlyZone 的 ./coverage/drone_restricted_zones.pmtiles（useDroneRestrictedZonesLayer），本層 filter = 空域顏色「黃區」108 面",
      staticAssets: ["./coverage/drone_restricted_zones.pmtiles"],
    },
    // 與 droneNoFlyZone 共用同一筆 LEGEND_REGISTRY entry（機械規則取其首 key）
    legend: "droneNoFlyZone",
    popup: "droneRestrictedZone",
    params: { count: 1, kinds: ["slider"] },
    description: "民航局 dronegis 2026-06-30 歷史黃區參考範圍（108 面）；不作當前飛行或申請判定",
    topics: ["交通", "航空", "無人機", "管制"],
  },

  // ── 場站 ───────────────────────────────────────────────────────────
  stationsTHSR: {
    key: "stationsTHSR",
    country: "TW", section: { theme: "交通 Move", group: "場站" },
    ...layerName({ zh: "高鐵站", alt: "THSR Station" }),
    expandable: true,
    color: "#ff8c00",
    icon: TrainFront,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "rail_stations", confidence: "MED" }],
    },
    dataClass: "A",
    source: [
      { kind: "geojson", sourceId: "station-polygons", url: "./geo/station_polygons.geojson" },
      { kind: "geojson", sourceId: "station-polygon-centroids", url: "./geo/station_polygons.geojson" },
    ],
    legend: null,
    // station_points.geojson 零筆 thsr：範圍模式用原站體面，點位模式由
    // overlay hydration 自同一面資料派生面心，兩者都保留同一份 popup properties。
    popup: "railStation",
    params: { count: 5, kinds: ["slider", "select", "slider", "toggle", "slider"] },
    description: "高鐵站體實際範圍／代表點切換，可另開 3D 光柱",
    topics: ["交通", "軌道", "場站"],
  },

  stationsTRA: {
    key: "stationsTRA",
    country: "TW", section: { theme: "交通 Move", group: "場站" },
    ...layerName({ zh: "台鐵站", alt: "TRA Station" }),
    expandable: true,
    color: "#b8a080",
    icon: TrainTrack,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "rail_stations", confidence: "MED" }],
    },
    dataClass: "A",
    // 「同 key 多 config」：原站體面＋面心派生點＋原小站點。
    // waterReservoirs×2 已搬）。⚠️ 順序 = OVERLAY_REGISTRY 出現序：面在前、點在後，
    // 決定疊放，測試逐位對齊。兩筆 kind 同質（都是 geojson）→ dataClass 直接是 A。
    // 三組都接 railStation popup；點層優先、面層置後。
    source: [
      { kind: "geojson", sourceId: "station-polygons", url: "./geo/station_polygons.geojson" },
      { kind: "geojson", sourceId: "station-polygon-centroids", url: "./geo/station_polygons.geojson" },
      { kind: "geojson", sourceId: "station-points", url: "./geo/station_points.geojson" },
    ],
    legend: null,
    popup: "railStation",
    params: { count: 5, kinds: ["slider", "select", "slider", "toggle", "slider"] },
    description: "台鐵站：原模式以大站範圍面＋小站點呈現，可切為全點位模式",
    topics: ["交通", "軌道", "場站"],
  },

  stationsMetro: {
    key: "stationsMetro",
    country: "TW", section: { theme: "交通 Move", group: "場站" },
    ...layerName({ zh: "捷運站", alt: "Metro Station" }),
    expandable: true,
    color: "#00bcd4",
    icon: CircleDot,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "rail_stations", confidence: "MED" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "station-points", url: "./geo/station_points.geojson" },
    legend: "stationsMetro",
    // 與 stationsTRA **共用同一個 layerType**（各自的 GIS_LAYERS 條目 → 同一個 railStation
    // panel）。批 4 的「兩個 key 一個 layer」是共用 layer id，這裡是兩組 layer id 共用 type。
    popup: "railStation",
    params: { count: 5, kinds: ["slider", "select", "slider", "toggle", "slider"] },
    description: "捷運站點；上游無站體面，「實際範圍」以站點範圍光暈示意（z<10 仍顯示點），可另開 3D 光柱",
    topics: ["交通", "軌道", "場站"],
  },

  busStationsCity: {
    key: "busStationsCity",
    country: "TW", section: { theme: "交通 Move", group: "場站" },
    ...layerName({ zh: "市區公車站", alt: "City Bus" }),
    expandable: true,
    color: "#66bb6a",
    icon: Bus,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "bus", confidence: "LOW" }],
    },
    // ⚠️ 本段唯一的 B：市區公車站點數量大，切了 PMTiles；公路客運站仍是 geojson。
    //    同一個子群兩種載入路徑，掃主題判體質會錯。
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "bus-stations-city",
      url: "./geo/bus_stations_city.pmtiles",
      sourceLayer: "bus_stations_city",
      minzoom: 0,
      maxzoom: 12,
    },
    legend: "busStationsCity",
    popup: "busStation",
    params: { count: 3, kinds: ["slider", "palette", "slider"] },
    description: "市區公車站牌點位（雙圓光暈）",
    topics: ["交通", "公車", "場站"],
  },

  busStationsIntercity: {
    key: "busStationsIntercity",
    country: "TW", section: { theme: "交通 Move", group: "場站" },
    ...layerName({ zh: "公路客運站", alt: "Intercity" }),
    expandable: true,
    color: "#ab47bc",
    icon: Bus,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "bus", confidence: "LOW" }],
    },
    dataClass: "A",
    source: {
      kind: "geojson",
      sourceId: "bus-stations-intercity",
      url: "./geo/bus_stations_intercity.geojson",
    },
    legend: "busStationsIntercity",
    // 與 busStationsCity 共用同一個 layerType（兩組 layer id → 同一個 busStation panel）
    popup: "busStation",
    params: { count: 3, kinds: ["slider", "palette", "slider"] },
    description: "公路客運站牌點位（雙圓 glow）",
    topics: ["交通", "公車", "場站"],
  },

  bikeStations: {
    key: "bikeStations",
    country: "TW", section: { theme: "交通 Move", group: "場站" },
    ...layerName({ zh: "公共自行車", alt: "Bike Station" }),
    expandable: true,
    color: "#ffca28",
    icon: Bike,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "bike", confidence: "MED" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "bike-stations", url: "./geo/bike_stations.geojson" },
    legend: null,
    popup: "bikeStation",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "YouBike／公共自行車站點位（雙圓 glow）",
    topics: ["交通", "自行車", "場站"],
  },

  // ── 即時運具 ───────────────────────────────────────────────────────
  // ⚠️ 五層裡只有 ships 走 setFeatureInfo。其餘四層的點選命中另有去處
  //    （bus tooltip / flight tooltip），不構成 FeatureInfo 接線 → popup: null。
  flights: {
    key: "flights",
    country: "TW", section: { theme: "交通 Move", group: "即時運具" },
    ...layerName({ zh: "航班", alt: "Flight" }),
    expandable: true,
    color: "#64aaff",
    icon: Plane,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "opensky_flights", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "Three.js FlightScene（無 OVERLAY_REGISTRY entry）：airspaceLoader 的 get_flight_dates / get_flight_trails RPC 取當日軌跡 → flightTrails.ts 純函數解析（/embed 讀同欄位的靜態快照鏡像，共用這條解析路徑）→ 逐格插值畫光弧",
    },
    legend: "flights",
    // 點中飛機走 setTooltipInfo（flight tooltip，含高度計算），**不是 setFeatureInfo**
    // —— 同批 7 `wasteSchedule` 的形狀（有點選互動 ≠ 有 popup）。
    popup: null,
    params: { count: 4, kinds: ["slider", "slider", "slider", "slider"] },
    description: "即時／回放航班軌跡（高度誇張倍率 ＋ 光暈球）",
    topics: ["交通", "航空", "即時"],
  },

  historicalFlightTrails: {
    key: "historicalFlightTrails",
    country: "TW", section: { theme: "交通 Move", group: "歷史軌跡" },
    ...layerName({ zh: "歷史航班軌跡", alt: "Taiwan" }),
    expandable: true,
    color: "#4d99ff",
    icon: Plane,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "歷史航班樣本；依機場、日期載入已保留的實測航跡。",
      note: "Coverage 以 manifest 為準；catalog entry pending，不等於完整航班或即時軌跡。",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "歷史航班樣本 manifest 與 GeoJSON 資產；依機場、日期載入已保留的實測航跡。",
      staticAssets: ["./flight-trails/manifest.json"],
    },
    legend: "historicalFlightTrails",
    popup: "historicalFlightTrails",
    params: { count: 5, kinds: ["slider", "slider", "slider", "select", "select"] },
    description: "台灣機場的歷史航班樣本軌跡，保留資料缺口與原始點位品質資訊。",
    topics: ["交通", "航空", "歷史", "航跡"],
  },

  ships: {
    key: "ships",
    country: "TW", section: { theme: "交通 Move", group: "即時運具" },
    ...layerName({ zh: "船舶", alt: "Ship" }),
    expandable: true,
    color: "#1ad9e5",
    icon: Ship,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "ship", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "Three.js ShipScene（無 OVERLAY_REGISTRY entry）：shipLoader 的 get_ship_dates / 軌跡 RPC → shipTrails.ts 純函數解析（GPS 異常過濾 + ship_type 映射，/embed 快照共用）→ 船頭圓點 ＋ 拖尾",
    },
    legend: "ships",
    // 本段唯一真的 setFeatureInfo：ShipScene.pickShip 命中 → layerType "ship"。
    // 不經 GIS_LAYERS，由批 4 的 extractNonGisFeatureTypes 涵蓋。
    popup: "ship",
    params: { count: 3, kinds: ["slider", "slider", "toggle"] },
    description: "AIS 即時／回放船舶位置（依船種分色 ＋ 拖尾；可開「漁火模擬」：依 AIS 位置與太陽高度模擬的漁船燈光，不是衛星觀測）",
    topics: ["交通", "海運", "即時"],
  },

  aisNetMarkers: {
    key: "aisNetMarkers",
    country: "TW", section: { theme: "交通 Move", group: "即時運具" },
    ...layerName({ zh: "漁網標", alt: "Fishing Gear Beacons" }),
    expandable: true,
    color: "#f472b6",
    icon: LifeBuoy,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "ship", confidence: "HIGH" }],
      note: "與 ships 同一份 AIS；依名稱、MMSI、自報船種分類，規則見 docs/features/ais-signals/README.md",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useAisSignalsLayer：get_ais_signals_day(日期, gear) → Mapbox circle（id ais-net-markers-circle），位置隨時間軸內插",
    },
    legend: "aisNetMarkers",
    popup: "aisSignal",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "綁在漁網或浮標上的 AIS 發報器，不是船。依名稱帶的電量、電壓、網具字樣或「船號＋序號」判斷；所屬船號是名稱自填，未經查證",
    topics: ["交通", "海運", "漁業", "即時"],
  },

  aisUnknownSignals: {
    key: "aisUnknownSignals",
    country: "TW", section: { theme: "交通 Move", group: "即時運具" },
    ...layerName({ zh: "身分未明訊號", alt: "Unidentified AIS Signals" }),
    expandable: true,
    color: "#cbd5e1",
    icon: CircleHelp,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "ship", confidence: "HIGH" }],
      note: "與 ships 同一份 AIS；依名稱、MMSI、自報船種分類，規則見 docs/features/ais-signals/README.md",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useAisSignalsLayer：get_ais_signals_day(日期, unknown) → Mapbox circle（id ais-unknown-signals-circle）",
    },
    legend: "aisUnknownSignals",
    popup: "aisSignal",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "AIS 收到但分不出是船還是漁網標的訊號：沒有名稱、名稱是亂碼或資訊不足，也包含落水求救器與氣象浮標",
    topics: ["交通", "海運", "漁業", "即時"],
  },

  busLive: {
    key: "busLive",
    country: "TW", section: { theme: "交通 Move", group: "即時運具" },
    ...layerName({ zh: "公車", alt: "Bus" }),
    expandable: true,
    color: "#4fc3f7",
    icon: Bus,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "bus_realtime", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "Three.js BusScene ＋ BusEngine（無 OVERLAY_REGISTRY entry）：busLoader 按縣市 lazy 載靜態路線幾何 JSON（per-city 快取）＋ Supabase 即時位置 RPC 30s 輪詢，以路線 progress 插值定位",
    },
    legend: null,
    // BusScene.pickBus 命中 → setBusTooltipInfo（獨立 bus tooltip 狀態），非 setFeatureInfo
    popup: null,
    // 區域多選 ＋ 配色 select ＋ 3 slider；預設只載雙北以維持既有 payload／cache 行為。
    params: {
      count: 5,
      kinds: ["multiSelect", "select", "slider", "slider", "slider"],
    },
    description: "市區公車即時／回放位置（八大區域可多選，依路線 progress 插值）",
    topics: ["交通", "公車", "即時"],
  },

  busIntercityLive: {
    key: "busIntercityLive",
    country: "TW", section: { theme: "交通 Move", group: "即時運具" },
    ...layerName({ zh: "公路客運", alt: "Intercity" }),
    expandable: true,
    color: "#ba68c8",
    icon: Bus,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "bus_realtime", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "Three.js BusScene ＋ BusEngine（無 OVERLAY_REGISTRY entry）：useBusIntercityLayer 走 busLoader 的 loadBusIntercityRoutes / fetchBusIntercityCurrent / fetchBusIntercityTrails，Engine 內以 \"Intercity\" 虛擬 city key 管理路線（全國單一資料源，無縣市切換）",
    },
    legend: null,
    // ⚠️ 唯一**連 picking 都沒有**的即時運具：useMapInteraction 完全沒有它的分支。
    popup: null,
    params: { count: 4, kinds: ["select", "slider", "slider", "slider"] },
    description: "公路客運即時／回放位置（全國單一資料源）",
    topics: ["交通", "公車", "即時"],
  },

  touristShuttleLive: {
    key: "touristShuttleLive",
    country: "TW", section: { theme: "交通 Move", group: "即時運具" },
    ...layerName({ zh: "台灣好行", alt: "Tourist Shuttle" }),
    expandable: true,
    color: "#26a69a",
    icon: Bus,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "bus_realtime", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "Three.js BusScene ＋ BusEngine（無 OVERLAY_REGISTRY entry）：touristShuttleLoader 的 get_tourist_shuttle_current（無參數）/ get_tourist_shuttle_dates / trails RPC，Engine 內以 \"TouristShuttle\" 虛擬 city key 管理路線",
    },
    legend: "touristShuttleLive",
    // 與 busLive **共用同一個 bus tooltip 狀態**（setBusTooltipInfo），非 setFeatureInfo
    popup: null,
    params: { count: 4, kinds: ["select", "slider", "slider", "slider"] },
    description: "台灣好行觀光巴士即時／回放位置",
    topics: ["交通", "公車", "觀光", "即時"],
  },
  // ══════════════════════════════════════════════════════════════════
  // 🚦 交通 Move —— 路網 8 ＋ 即時監控 3 ＋ 停車 2（AR-22 Phase 2 批 8-2）
  // ══════════════════════════════════════════════════════════════════
  //
  // 交通主題至此全數搬完（33 層 = 試點 rail/cctv 2 ＋ 批 8-1 的 18 ＋ 本段 13）。
  //
  // ⚠️ **`osmExpressway` 是批 5 `hillshade` 反例的第二例**：`HEADER_LABELS` 有一條
  // `osmExpressway: "快速道路 (OSM)"`，但 `GIS_LAYERS` **沒有**它的條目 → `popup: null`。
  // 那張表是 BYOK chat bridge 能標的 layerType 全集，不構成點擊接線。
  // 它同時也是批 5 記過的「別主題 key 夾在本區塊正中間」——`LAYER_COLORS` /
  // `LAYER_ICONS` 都把它排在底圖的 osmRoadDrive 與 hillshade 之間，THEMES 位置卻在這裡。
  //
  // ⚠️ **`roadEvents` → `roadEvent` 是本主題唯一的 key ≠ layerType**（去複數 s）。
  // 路網 4 條線層（highways / osmExpressway / provincialRoads / cyclingRoutes）
  // 則是合法無 popup —— 純線層沒有 GIS_LAYERS 條目，不是漏抓。
  //
  // dataClass：A 5 ／ B 3 ／ C 2 ／ D 3（四種齊，繼批 4 醫療、批 6 環境氣候、
  // 批 7 農業之後第四次）。⚠️ 3 個 D 有兩個藏著要部署的檔（觸點 #20 掃 B 會漏）：
  //   roadCongestion → ./road/road_congestion_highway.pmtiles（**新目錄 /road/**）
  //   freewayCongestion / roadEvents → 純 Supabase RPC，無靜態檔

  // ── 路網 ───────────────────────────────────────────────────────────
  highways: {
    key: "highways",
    country: "TW", section: { theme: "交通 Move", group: "路網" },
    ...layerName({ zh: "國道", alt: "Highway" }),
    expandable: true,
    color: "#ff6b6b",
    icon: Route,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "freeway", confidence: "MED" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "national-highways",
      url: "./geo/national_highway.pmtiles",
      sourceLayer: "national_highway",
      minzoom: 0,
      maxzoom: 13,
    },
    legend: null,
    // W2：與 provincialRoads 同一份內政部道路中線 schema（22 欄），共用 MoiRoadBody
    // 但分開 layerType 讓 header 標得出「國道／省道」。ROADALIAS 0% 空（中山高／福爾摩沙）
    // 是最穩定的可讀名稱；ROADNAME 只在交流道／服務區有值。
    popup: "highway",
    params: { count: 3, kinds: ["slider", "slider", "slider"] },
    description: "國道路線（glow 底線 ＋ 主線兩層）",
    topics: ["交通", "路網", "國道"],
  },

  osmExpressway: {
    key: "osmExpressway",
    country: "TW", section: { theme: "交通 Move", group: "路網" },
    ...layerName({ zh: "快速道路", alt: "Expressway" }),
    expandable: true,
    color: "#FF8C00",
    icon: Route,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "osm_expressway", confidence: "MED" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "base-osm-expressway",
      url: "./base_map/osm_expressway.pmtiles",
      sourceLayer: "osm_expressway",
      minzoom: 5,
      maxzoom: 14,
    },
    legend: null,
    // W2 popup 補強：欄位契約與 osmRoadDrive 完全相同 → 共用 OsmRoadDrivePanel，
    // layerType 維持獨立好讓 popup 標題顯示「快速道路 (OSM)」。
    popup: "osmExpressway",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "OSM 快速道路線形（單色橘線，與國道分開）",
    topics: ["交通", "路網", "快速道路"],
  },

  provincialRoads: {
    key: "provincialRoads",
    country: "TW", section: { theme: "交通 Move", group: "路網" },
    ...layerName({ zh: "省道", alt: "Provincial Road" }),
    expandable: true,
    color: "#ffa94d",
    icon: Route,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "road", confidence: "MED" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "provincial-roads",
      url: "./geo/provincial_road.pmtiles",
      sourceLayer: "provincial_road",
      minzoom: 0,
      maxzoom: 13,
    },
    legend: null,
    // W2：地圖上沒有 symbol label，「這是台幾線」在此之前無法得知 → ROADNUM 當標題。
    // 代碼語意（ROADCLASS1/2、ROADSTRUCT、MDATE）出自內政部通用電子地圖圖層內容說明
    // 附表1；WIDTH / ROADCOMNUM / DIR 三欄語意存疑，panel 刻意不顯示（見 roadPanels 註解）。
    popup: "provincialRoad",
    params: { count: 3, kinds: ["slider", "slider", "slider"] },
    description: "省道路線（glow 底線 ＋ 主線兩層）",
    topics: ["交通", "路網", "省道"],
  },

  cyclingRoutes: {
    key: "cyclingRoutes",
    country: "TW", section: { theme: "交通 Move", group: "路網" },
    ...layerName({ zh: "自行車道", alt: "Cycling Route" }),
    expandable: true,
    color: "#66bb6a",
    icon: Bike,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "bike", confidence: "MED" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "cycling-routes", url: "./geo/cycling_routes.geojson" },
    legend: null,
    // W2：本群欄位最豐富的一層（起訖路段 + 長度 + 方向）。
    // CyclingType / AuthorityName 上游回傳字串字面 "NULL"（1,749 筆全部）、
    // FinishedTime 有 ROC→西元轉換 bug（24.4% 壞值）→ panel 皆已擋掉。
    popup: "cyclingRoute",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "自行車道路線（glow 底線 ＋ 主線兩層）",
    topics: ["交通", "路網", "自行車"],
  },

  etcGantry: {
    key: "etcGantry",
    country: "TW", section: { theme: "交通 Move", group: "道路設施 Road Facilities" },
    ...layerName({ zh: "ETC 收費門架", alt: "Gantry" }),
    expandable: true,
    color: "#f06292",
    icon: Receipt,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "etc_gantry", confidence: "MED" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "etc-gantry", url: "./geo/etc_gantry.geojson" },
    legend: null,
    popup: "etcGantry",
    params: { count: 3, kinds: ["slider", "slider", "slider"] },
    description: "國道 ETC 計程收費門架點位",
    topics: ["交通", "路網", "國道", "收費"],
  },

  serviceArea: {
    key: "serviceArea",
    country: "TW", section: { theme: "交通 Move", group: "道路設施 Road Facilities" },
    ...layerName({ zh: "國道服務區", alt: "Service Area" }),
    expandable: true,
    color: "#4db6ac",
    icon: Coffee,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "service_area", confidence: "MED" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "service-area", url: "./geo/service_area.geojson" },
    legend: null,
    // ⚠️ 與 serviceAreaPolygon 是**兩個獨立的 key / source / popup**（點 vs 面），
    //    不是批 4 的「兩個 key 一個 layer」。色票同為 #4db6ac 是刻意成對，不是共用。
    popup: "serviceArea",
    params: { count: 3, kinds: ["slider", "slider", "slider"] },
    description: "國道服務區點位（雙圓 glow）",
    topics: ["交通", "路網", "國道", "服務區"],
  },

  serviceAreaPolygon: {
    key: "serviceAreaPolygon",
    country: "TW", section: { theme: "交通 Move", group: "道路設施 Road Facilities" },
    ...layerName({ zh: "國道服務區範圍", alt: "SA Area" }),
    expandable: true,
    color: "#4db6ac",
    icon: Coffee,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "service_area_polygon", confidence: "MED" }],
    },
    dataClass: "A",
    source: [
      {
      kind: "geojson",
      sourceId: "service-area-polygon",
      url: "./geo/service_area_polygon.geojson",
    },
      { kind: "geojson", sourceId: "service-area-polygon-points", url: "./geo/service_area_polygon.geojson" },
    ],
    legend: null,
    popup: "serviceAreaPolygon",
    params: { count: 4, kinds: ["select", "slider", "slider", "slider"] },
    description: "國道服務區範圍面（fill ＋ 邊框）",
    topics: ["交通", "路網", "國道", "服務區"],
  },

  taxiStand: {
    key: "taxiStand",
    country: "TW", section: { theme: "交通 Move", group: "道路設施 Road Facilities" },
    ...layerName({ zh: "計程車招呼站", alt: "Taxi Stand" }),
    expandable: true,
    color: "#ffd54f",
    icon: Car,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "taxi_stand", confidence: "MED" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "taxi-stand", url: "./geo/taxi_stand.geojson" },
    legend: null,
    popup: "taxiStand",
    params: { count: 3, kinds: ["slider", "slider", "slider"] },
    description: "計程車招呼站點位（雙圓 glow）",
    topics: ["交通", "路網", "計程車"],
  },

  // ── 即時監控 ───────────────────────────────────────────────────────
  freewayCongestion: {
    key: "freewayCongestion",
    country: "TW", section: { theme: "交通 Move", group: "即時監控" },
    ...layerName({ zh: "國道壅塞", alt: "Congestion" }),
    expandable: true,
    color: "#ef5350",
    icon: AlertTriangle,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "road_congestion", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useFreewayLayer 自建 source `freeway-congestion` ＋ 三個 line layer（無 OVERLAY_REGISTRY entry）：freewayLoader 一次載一整天所有路段 timeline（每 10 分鐘一快照，LRU 7 天），依 timeStore 的 currentTime 找最近快照 setData 重建整包 GeoJSON。無靜態檔要部署。",
    },
    legend: "freewayCongestion",
    // W2：補上透明加寬命中層 `freewayCongestion-hit`（比照 roadCongestion 的
    // `road-congestion-hit`）——可視線 z6 僅 0.5px，glow 又帶 level!=0 filter，
    // 兩者都不適合當靶。properties 早已烤好 section_name / road_name /
    // direction_label / speed（freewayLoader.buildFreewayGeoJSON）。
    popup: "freewayCongestion",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "國道路段壅塞等級（依時間軸逐快照染色）",
    topics: ["交通", "即時", "壅塞", "國道"],
  },

  freewayGantryReplay: {
    key: "freewayGantryReplay",
    // FWY-1：長期時間條「每日數值＋可展開成當天」（STANDARD.md §5，站主 2026-12-02 拍板）：
    // 時間條每天一根（全國塞車公里·小時），點某天展開成那天 0–24 時（5 分鐘一格）逐格回放；不跟即時時間軸。
    country: "TW", section: { theme: "交通 Move", group: "即時監控" },
    ...layerName({ zh: "國道車速回放", alt: "Freeway Speed Replay" }),
    expandable: true,
    color: FREEWAY_GANTRY_COLOR,
    icon: Gauge,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "freeway_gantry_replay", confidence: "HIGH" }],
      processing: "交通部高速公路局「交通資料庫」TDCS M05A（門架間各車種中位數車速＋車數）、M03A（門架各車種通過量），5 分鐘；taipei-gis-analytics pipelines/transportation/freeway_gantry_replay 每日一包（最近約 3–4 天為初步數字）。線形：OpenStreetMap（© OpenStreetMap contributors）沿國道與匝道拓樸；門架座標：高公局國道計費門架座標及里程牌價表（data.gov.tw 21165）",
      note: "分析倉庫：pulse-data registry freeway_gantry_replay（表 ds_transportation_freeway_gantry_replay，每小時×門架對、車種成欄、只收定稿日、每 30 天重發；2026-12-02 發包）。地圖用的 5 分鐘每日包在 R2 freeway-gantry/v1/。M05A＝data.gov.tw 37757、M03A＝37751。",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useFreewayGantryReplayLayer 自建 geojson source（無 OVERLAY_REGISTRY entry）：讀 R2 data.itsmigu.com/freeway-gantry/v1/index.json → network/pairs.<hash>.geojson、gantries.<hash>.geojson（一次）→ 時間軸那天的 days/<YYYYMMDD>.<hash>.json＋.bin.gz（約 1.5 MB，DecompressionStream 解壓）；feature-state 染色，promoteId pair／gantry。DEV 可用 VITE_FREEWAY_GANTRY_BASE 覆寫。契約：analytics freeway_gantry_replay/frontend-contract.md",
    },
    legend: "freewayGantryReplay",
    popup: "freewayGantryReplay",
    params: { count: 5, kinds: ["slider", "slider", "select", "select", "toggle"] },
    description: "國道 ETC 門架間每 5 分鐘車速回放（由綠到紅），可切車種、看門架車流量；點一段看車速、車流與推算的通過時間。資料：交通部高速公路局「交通資料庫」；線形 © OpenStreetMap contributors。",
    topics: ["交通", "國道", "車速", "壅塞", "時間軸"],
    longTerm: {
      kind: "dailyValue",
      // 回補起點 2026-10-21（analytics README）；每日更新
      coverage: { start: "2026-10-21", end: "ongoing" },
      granularity: "day",
      data: {
        form: "series",
        file: "https://data.itsmigu.com/freeway-gantry/v1/index.json",
        intraday: {
          index: "https://data.itsmigu.com/freeway-gantry/v1/index.json",
          dayFile: "days/<YYYYMMDD>.<hash>.json＋.bin.gz（實際檔名讀 index days[].meta／bin）",
          slotMinutes: 5,
          slotsPerDay: 288,
          slotAnchor: "start",
          timeZone: "Asia/Taipei",
          provisionalField: "days[].provisional",
          valueField: "days[].congested_km_h",
          note: "車速 255、車量 65535＝該格沒資料（不是 0）；車速缺＋車量 0＝沒車通過。最近約 3 天為即時版（初步數字），資料日 +3 天清晨由官方更新版整天覆蓋。",
        },
        note: "每日數值＝全部車種車速 < 40 km/h 的時段 × 門架對線形長度 × 5/60 加總（公里·小時），由 analytics pipeline 寫進 index days[].congested_km_h；前端不自己算，沒有這欄畫斜線。",
      },
      summable: true,
      breaks: [],
    },
  },

  freewayCmsReplay: {
    key: "freewayCmsReplay",
    // FWY-5（站主 2026-12-03）：國道 CMS 看板點依「當下顯示的訊息類別」上色（甲案），點了才看文字（擬真 LED＋前後一小時換過的文字），
    // 另有沿線看板走廊（丙案試做）。長期時間條「每日數值＋可展開成當天」（STANDARD.md §5），10 分鐘一格，不跟即時時間軸。
    country: "TW", section: { theme: "交通 Move", group: "即時監控" },
    ...layerName({ zh: "國道看板文字回放", alt: "Freeway Message Signs Replay" }),
    expandable: true,
    color: FREEWAY_CMS_COLOR,
    icon: Signpost,
    upstream: {
      status: "pulse_only",
      datasets: [],
      processing: "交通部高速公路局「交通資料庫」motc20 CMS（CMSLive 約每 2 分鐘一檔＋當日 CMS_0000 靜態檔）；每 10 分鐘取桶內第一個檔（144 格，每格記實際來源檔時間），taipei-gis-analytics pipelines/transportation/freeway_cms_replay 每日一包。看板座標用當天靜態檔，座標 0／缺、或只在動態檔出現的看板排除、不補座標。",
      processingText: "取高速公路局交通資料庫的資訊看板內容，每 10 分鐘留一筆，一天 144 筆，整理成可回放的紀錄；看板位置用當天的看板清單，沒有位置的看板不畫、也不補位置。",
      note: "DISPLAY_ONLY（站主 2026-12-03 決定先不進分析倉庫）。解鎖條件：站主決定入倉後，在 pulse-data registry 登記 warehouse 區塊並發包。類別碼是高公局原始 Message/Type（7 路況與施工、1 行車時間、6 宣導與提醒），官方代碼表未取得、名稱依內容歸納；看板會輪播，快照只抓到輪到的那一則。",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useFreewayCmsReplayLayer 自建 geojson source（無 OVERLAY_REGISTRY entry）：讀 R2 data.itsmigu.com/freeway-cms/v1/index.json → 時間軸那天的 days/<YYYYMMDD>.<hash>.json（純 JSON，約數百 KB）；看板點由日檔 boards 產生，feature-state 染色，promoteId id。DEV 可用 VITE_FREEWAY_CMS_BASE 覆寫。契約：主 agent 定稿 v1（pulse-freeway-cms-index-v1／day-v1）。",
    },
    legend: "freewayCmsReplay",
    popup: "freewayCmsReplay",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "國道資訊可變標誌（CMS）每 10 分鐘快照回放：看板點依當下顯示的訊息類別上色（路況與施工、行車時間、宣導與提醒；空白、故障、沒有快照另外標示），點看板看擬真 LED 文字與前後一小時換過的文字，可開沿線看板走廊。資料：交通部高速公路局「交通資料庫」。",
    topics: ["交通", "國道", "看板", "路況", "時間軸"],
    longTerm: {
      kind: "dailyValue",
      // 起點＝R2 index 實際最早的一天（2026-06-02，六個月回補種子 184 天）；時間條的可選日期只由這裡長出來，起點晚了早期日子就選不到；每日更新
      coverage: { start: "2026-06-02", end: "ongoing" },
      granularity: "day",
      data: {
        form: "series",
        file: "https://data.itsmigu.com/freeway-cms/v1/index.json",
        intraday: {
          index: "https://data.itsmigu.com/freeway-cms/v1/index.json",
          dayFile: "days/<YYYYMMDD>.<sha256 前 12 碼>.json（實際檔名讀 index days[].file）",
          slotMinutes: 10,
          slotsPerDay: 144,
          slotAnchor: "start",
          timeZone: "Asia/Taipei",
          provisionalField: "days[].provisional",
          valueField: "days[].event_board_hours",
          note: "grid -1＝該格沒有快照、-2＝快照裡沒有這塊看板、-3＝看板故障（Status≠0，原始碼在 status）、-4＝沒有文字；四種分開，不當成 0 或某一類。每格實際來源檔時間在 slot_src。",
        },
        note: "每日數值＝當天顯示「路況與施工」（Type 7）的看板×格數 × 10/60（看板·小時），由 analytics pipeline 寫進 index days[].event_board_hours；展開當天的曲線＝每格 Type 7 看板數（slot_counts[\"7\"]），同口徑。",
      },
      summable: true,
      breaks: [],
    },
  },

  freewayTdcsSim: {
    key: "freewayTdcsSim",
    // 模擬面板（公開，2026-11-04 使用者拍板正式可見）；比照 transitReach／transitAccess 不鎖站主。
    country: "SIM", section: { theme: "雙北國道逐車模擬", group: "國道逐車" },
    ...layerName({ zh: "雙北國道逐車模擬", qualifier: "推算" }),
    expandable: true,
    color: FREEWAY_TDCS_SIM_COLOR,
    icon: Truck,
    // 上游登記：analytics data-catalog／pulse-data registry 的 freeway_tdcs_sim（analytics #286、pulse-data #55）。
    // 推算圖層 → pulse_only＋derivedFromDatasets，資料來源總覽帶出 TDCS 出處與推算說明（lineage）＋catalog 來源卡。
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["freeway_tdcs_sim"],
      derivationType: "custom",
      processing: "資料：交通部高速公路局「交通資料庫」TDCS M06A（各類車種旅次路徑原始資料，2026-09-28）。推算：taipei-gis-analytics pipelines/analysis/freeway_tdcs（sim/network.py、trips.py、lanes.py）：TDCS M06A 2026-09-28 13–17 時檔，取 16:00–18:00 經過雙北範圍內門架的旅次（約 13 萬趟、同時最多約 1.5 萬台）；門架間沿國道線形等速內插，車道以規則分配（換道 2.5 秒橫移）。",
      processingText: "用高速公路局 2026 年 9 月 28 日的車輛旅次資料，取下午 4 點到 6 點經過雙北門架的約 13 萬趟旅次，在門架之間沿國道等速推算車輛位置，並依規則分配車道。",
      note: "DISPLAY_ONLY（尚未入分析倉庫）；模擬面板公開圖層，資料在 R2 sim/v1/freeway_tdcs。門架通過時間是真實的；門架之間位置、車速、車道與換道、上下匝道時間皆為推算。分析專題：taipei-gis-analytics/docs/topic-research/freeway_tdcs/",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useFreewayTdcsSimLayer ＋ map/freewayTdcsSimCustomLayer（Three.js 自訂圖層，無 OVERLAY_REGISTRY entry）：讀 R2 模擬資料包 data.itsmigu.com/sim/v1/freeway_tdcs/（ADR-0025；scripts/preprocess/build-freeway-tdcs-sim-bundle.py 自 public/freeway_tdcs/ 的 v3 三檔切出：共用檔約 3 MB＋每 5 分鐘一個時段檔 ≤2 MB，播到哪載到哪；DEV 讀不到時退回本機 public/freeway_tdcs/sim/）；時間跟全站時間軸（timeStore），拖尾每 60 秒一塊、GPU 依時間淡出。",
    },
    legend: "freewayTdcsSim",
    popup: "freewayTdcsSim",
    params: { count: 6, kinds: ["slider", "select", "multiSelect", "slider", "slider", "slider"] },
    description: "雙北國道 2026-09-28（教師節連假最後一天）16:00–18:00 逐車推算位置：車點＋拖尾，可依車速或車種著色、點車看上下交流道並跟隨。資料：交通部高速公路局「交通資料庫」（TDCS M06A）；門架之間位置與車道為推算。",
    topics: ["交通", "國道", "模擬", "推估", "車流"],
  },
  mapchallengeDay04Population: {
    key: "mapchallengeDay04Population",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-04）：靜態 GeoJSON，不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 4 群聚 Clusters" },
    ...layerName({ zh: "人口密度基準", alt: "Population Density Baseline" }),
    expandable: true,
    color: MAPCHALLENGE_DAY04_COLOR,
    icon: Users,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["ghsl_pop_h3_tw", "village_boundary", "admin_villages", "convenience_store", "cram_schools", "medical", "factory_locations", "temples", "schools"],
      derivationType: "custom",
      processing: "taipei-gis-analytics pipelines/analysis/mapchallenge_2026_day04_clusters（30 天地圖挑戰 Day 4 群聚）：GHSL GHS-POP R2023A 2020 人口重算到 H3 r7（約 5.2 km²），只留人口密度 ≥100 人/km² 的格；六類設施點（超商 OSM、補習班名錄、衛福部診所、經濟部工廠登記 2026-06、內政部寺廟登記、教育部國中小名錄）數到格內；熱區＝有人住的格中人口／設施各取前 10%，<k>_c 標 3 兩邊都是、1 只有人口、2 只有設施、0 都不是。",
      processingText: "把歐盟全球人口資料（2020 年推估）換算到每格約 5.2 平方公里的六角形網格，只留每平方公里 100 人以上的格；再數出超商、補習班、診所、工廠、寺廟、國中小六類設施落在各格的數量，人口與設施各取前 10% 當熱區。",
      note: "DISPLAY_ONLY（不入分析倉庫；pulse-data registry 登記為 mapchallenge_day04_clusters）。人口是 GHSL 2020 模型推估，不是戶籍；設施數是點位落格計數，點位座標誤差與名錄完整度沿用各來源。重疊率為分析報告確定值（前端常數）。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day04-population", url: "./mapchallenge/day04_clusters_r7.geojson" },
    legend: "mapchallengeDay04Population",
    popup: "mapchallengeDay04Population",
    params: { count: 1, kinds: ["slider"] },
    description: "30 天地圖挑戰 Day 4 群聚：全台六角形網格（每格約 5.2 km²，只畫人口密度 ≥100 人/km² 的 2,773 格）人口密度 5 級；人口為 GHSL 2020 模型推估（2020），不是戶籍。點格看格內人口、是否人口核心格（前 10%）與六類設施數。來源：GHSL GHS-POP R2023A 2020（CC BY 4.0）、經濟部工廠登記 2026-06、內政部寺廟登記、教育部學校名錄、衛福部醫事機構、補習班名錄（政府資料開放授權）、OpenStreetMap（ODbL，超商）；本站 Day 4 群聚分析。",
    topics: ["人口", "群聚", "熱區", "網格", "30 天地圖挑戰"],
  },
  mapchallengeDay04Facility: {
    key: "mapchallengeDay04Facility",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-04）：靜態 GeoJSON，不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 4 群聚 Clusters" },
    ...layerName({ zh: "設施群聚", alt: "Facility Clusters" }),
    expandable: true,
    color: MAPCHALLENGE_DAY04_COLOR,
    icon: Store,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["ghsl_pop_h3_tw", "village_boundary", "admin_villages", "convenience_store", "cram_schools", "medical", "factory_locations", "temples", "schools"],
      derivationType: "custom",
      processing: "taipei-gis-analytics pipelines/analysis/mapchallenge_2026_day04_clusters（30 天地圖挑戰 Day 4 群聚）：GHSL GHS-POP R2023A 2020 人口重算到 H3 r7（約 5.2 km²），只留人口密度 ≥100 人/km² 的格；六類設施點（超商 OSM、補習班名錄、衛福部診所、經濟部工廠登記 2026-06、內政部寺廟登記、教育部國中小名錄）數到格內；熱區＝有人住的格中人口／設施各取前 10%，<k>_c 標 3 兩邊都是、1 只有人口、2 只有設施、0 都不是。",
      processingText: "把歐盟全球人口資料（2020 年推估）換算到每格約 5.2 平方公里的六角形網格，只留每平方公里 100 人以上的格；再數出超商、補習班、診所、工廠、寺廟、國中小六類設施落在各格的數量，人口與設施各取前 10% 當熱區。",
      note: "DISPLAY_ONLY（不入分析倉庫；pulse-data registry 登記為 mapchallenge_day04_clusters）。人口是 GHSL 2020 模型推估，不是戶籍；設施數是點位落格計數，點位座標誤差與名錄完整度沿用各來源。重疊率為分析報告確定值（前端常數）。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day04-facility", url: "./mapchallenge/day04_clusters_r7.geojson" },
    legend: "mapchallengeDay04Facility",
    popup: "mapchallengeDay04Facility",
    params: { count: 2, kinds: ["slider", "select"] },
    description: "30 天地圖挑戰 Day 4 群聚：全台六角形網格中有人住的格內，便利商店、補習班、診所、工廠、寺廟、國中小六類設施的每格數量 5 級（可切設施，每類一組色階；數量 0 的格畫淡灰）。設施資料約 2026 年（國中小名錄約 2024）。來源：GHSL GHS-POP R2023A 2020（CC BY 4.0）、經濟部工廠登記 2026-06、內政部寺廟登記、教育部學校名錄、衛福部醫事機構、補習班名錄（政府資料開放授權）、OpenStreetMap（ODbL，超商）；本站 Day 4 群聚分析。",
    topics: ["群聚", "便利商店", "補習班", "診所", "工廠", "寺廟", "學校", "網格", "30 天地圖挑戰"],
  },
  mapchallengeDay04Overlap: {
    key: "mapchallengeDay04Overlap",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-04）：靜態 GeoJSON，不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 4 群聚 Clusters" },
    ...layerName({ zh: "熱區重疊", alt: "Hotspot Overlap" }),
    expandable: true,
    color: MAPCHALLENGE_DAY04_COLOR,
    icon: Layers,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["ghsl_pop_h3_tw", "village_boundary", "admin_villages", "convenience_store", "cram_schools", "medical", "factory_locations", "temples", "schools"],
      derivationType: "custom",
      processing: "taipei-gis-analytics pipelines/analysis/mapchallenge_2026_day04_clusters（30 天地圖挑戰 Day 4 群聚）：GHSL GHS-POP R2023A 2020 人口重算到 H3 r7（約 5.2 km²），只留人口密度 ≥100 人/km² 的格；六類設施點（超商 OSM、補習班名錄、衛福部診所、經濟部工廠登記 2026-06、內政部寺廟登記、教育部國中小名錄）數到格內；熱區＝有人住的格中人口／設施各取前 10%，<k>_c 標 3 兩邊都是、1 只有人口、2 只有設施、0 都不是。",
      processingText: "把歐盟全球人口資料（2020 年推估）換算到每格約 5.2 平方公里的六角形網格，只留每平方公里 100 人以上的格；再數出六類設施落在各格的數量，人口與設施各取前 10% 當熱區，標出兩邊都是、只有人口、只有設施或都不是。",
      note: "DISPLAY_ONLY（不入分析倉庫；pulse-data registry 登記為 mapchallenge_day04_clusters）。人口是 GHSL 2020 模型推估，不是戶籍；設施數是點位落格計數，點位座標誤差與名錄完整度沿用各來源。重疊率為分析報告確定值（前端常數）。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day04-overlap", url: "./mapchallenge/day04_clusters_r7.geojson" },
    legend: "mapchallengeDay04Overlap",
    popup: "mapchallengeDay04Overlap",
    params: { count: 3, kinds: ["slider", "select", "multiSelect"] },
    description: "30 天地圖挑戰 Day 4 群聚：人口熱區（有人住的格中人口前 10%）與設施熱區（設施數前 10%）是否重疊，四類可篩選；重疊率＝人口熱區裡也是設施熱區的比例（超商 82%、補習班 75%、診所 77%、工廠 41%、寺廟 41%、國中小 72%）。來源：GHSL GHS-POP R2023A 2020（CC BY 4.0）、經濟部工廠登記 2026-06、內政部寺廟登記、教育部學校名錄、衛福部醫事機構、補習班名錄（政府資料開放授權）、OpenStreetMap（ODbL，超商）；本站 Day 4 群聚分析。",
    topics: ["群聚", "熱區", "人口", "設施", "網格", "30 天地圖挑戰"],
  },
  mapchallengeDay04ScaleTcCh: {
    key: "mapchallengeDay04ScaleTcCh",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-04）：靜態 GeoJSON，不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 4 群聚 Clusters" },
    ...layerName({ zh: "臺中與彰化工廠細格", alt: "Taichung vs Changhua Factory Fine Grid" }),
    expandable: true,
    color: MAPCHALLENGE_DAY04_COLOR,
    icon: Factory,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["ghsl_pop_h3_tw", "village_boundary", "admin_villages", "convenience_store", "cram_schools", "medical", "factory_locations", "temples", "schools"],
      derivationType: "custom",
      processing: "taipei-gis-analytics pipelines/analysis/mapchallenge_2026_day04_clusters（30 天地圖挑戰 Day 4 群聚）：GHSL GHS-POP R2023A 2020 人口重算到 H3 r7（約 5.2 km²），只留人口密度 ≥100 人/km² 的格；六類設施點（超商 OSM、補習班名錄、衛福部診所、經濟部工廠登記 2026-06、內政部寺廟登記、教育部國中小名錄）數到格內；熱區＝有人住的格中人口／設施各取前 10%，<k>_c 標 3 兩邊都是、1 只有人口、2 只有設施、0 都不是。臺中／彰化細格另以 H3 r8（約 0.74 km²）重算，熱區由兩縣市各自取前 10%。",
      processingText: "與全台版同樣方法，但臺中與彰化改用每格約 0.74 平方公里的較細網格重算，熱區由兩縣市各自取前 10%。",
      note: "DISPLAY_ONLY（不入分析倉庫；pulse-data registry 登記為 mapchallenge_day04_clusters）。人口是 GHSL 2020 模型推估，不是戶籍；設施數是點位落格計數，點位座標誤差與名錄完整度沿用各來源。重疊率為分析報告確定值（前端常數）。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day04-scale-tc-ch", url: "./mapchallenge/day04_clusters_r8_tc_ch.geojson" },
    legend: "mapchallengeDay04ScaleTcCh",
    popup: "mapchallengeDay04ScaleTcCh",
    params: { count: 2, kinds: ["slider", "multiSelect"] },
    description: "30 天地圖挑戰 Day 4 群聚：臺中市與彰化縣較細的六角形網格（每格約 0.74 km²，2,652 格）的人口熱區 × 工廠熱區，熱區由兩縣市各自取前 10%、兩縣市不互相比較；重疊率臺中 18%、彰化 45%。來源：GHSL GHS-POP R2023A 2020（CC BY 4.0）、經濟部工廠登記 2026-06、內政部寺廟登記、教育部學校名錄、衛福部醫事機構、補習班名錄（政府資料開放授權）、OpenStreetMap（ODbL，超商）；本站 Day 4 群聚分析。",
    topics: ["群聚", "熱區", "工廠", "臺中", "彰化", "網格", "30 天地圖挑戰"],
  },

  mapchallengeDay05SeaView: {
    key: "mapchallengeDay05SeaView",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-05）：靜態 GeoJSON，不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 5 視野 Perspectives" },
    ...layerName({ zh: "海景路段", alt: "Sea View Segments" }),
    expandable: true,
    color: MAPCHALLENGE_DAY05_COLOR,
    icon: Waves,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["dtm_20m", "buildings_3d_gba", "canopy_height_meta", "seawall_zones_wra", "forest_reserve"],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 5 視野分析（地形：內政部 20 m 數值地形模型 2024；建物高度：GBA／OSM 融合；樹冠高度：Meta／WRI，CC BY 4.0；海堤：經濟部水利署；保安林：農業部林業及自然保育署全臺保安林分布概略圖 1151 版；路線：OpenStreetMap，ODbL）：臺灣本島（綠島、小琉球、澎湖、金門、馬祖未涵蓋）鐵路與道路沿線每 50 m 取樣，用地形＋建物＋樹冠高度做 90 方位視線推估；每個取樣點算看得到海的連續視角（view_deg）與離海岸線距離（dsea_m），分隧道（-1）、看不到海（0）、看得到海（1）、開闊海景（2）、樹縫間看得到（3，視線會通但被路邊 6–40 m 的樹叢部分遮擋，view_deg 為不計樹的視角）五級；路邊樹叢以 10 m 樹冠資料（Meta／WRI）計入；海堤範圍以高出地面 3 m、沿海保安林（飛砂防止、防風、潮害防備、漁業）以樹高 8 m 估算（假設值）；海面須高出前方遮擋物 0.1° 才算看得到；海以漲潮時為準：地形資料把彰化、雲林等地的潮間帶泥灘當成陸地，改以 OpenStreetMap 海岸線（平均高潮線）外側、高程 ≤3 m 且連著海的範圍也算海；連續海景只計開闊與看得到海兩級；連續 ≥500 m（中斷 ≤200 m 視為連續）合成路段，依長度排名。",
      processingText: "沿臺灣本島鐵路與道路每 50 公尺取一點，用地形、建物高度與樹冠高度推估往 90 個方向看不看得到海，分成隧道、看不到海、看得到海、開闊海景、樹縫間看得到五級；外島未涵蓋。",
      note: "DISPLAY_ONLY（不入分析倉庫；pulse-data registry 登記為 mapchallenge_day05_sea_view）。視線是模型推估，不含隔音牆、護欄與車內視角（路邊 6–40 m 樹叢另列「樹縫間看得到」，6 m 內行道樹未計）；高架段以橋面高度加 6 m 估算（OSM 標為路堤者不加）；海堤（3 m）與沿海保安林（8 m）高度為假設值，保安林範圍為概略圖；海以漲潮時為準，退潮時潮間帶海岸實際離水較遠。路線來自 OpenStreetMap，與官方路線資料可能有出入。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day05-sea-view", url: "./mapchallenge/day05_sea_view_segments.geojson" },
    legend: "mapchallengeDay05SeaView",
    popup: "mapchallengeDay05SeaView",
    params: { count: 3, kinds: ["slider", "select", "multiSelect"] },
    description: "30 天地圖挑戰 Day 5 視野：臺灣本島沿海鐵路與道路逐段判定看不看得到海（開闊海景、看得到海、樹縫間看得到、看不到海、隧道五級），可切換運具與判定類別。以地形、建物、樹冠視線推估，連續 ≥500 m、中斷 ≤200 m 視為連續；路邊 40 m 內的樹叢以 10 m 樹冠資料（樹冠：Meta／WRI）計入，海堤與沿海防風林以假設高度計入，海以漲潮時為準（潮間帶算海），「樹縫間」指視線被樹部分遮擋；綠島、小琉球、澎湖、金門、馬祖未涵蓋。點線段看路線、判定、海景視角與離海距離。來源：地形：內政部 20 m 數值地形模型（2024）；建物高度：GBA／OSM 融合；樹冠高度：Meta／WRI（CC BY 4.0）；海堤：經濟部水利署；保安林：農業部林業及自然保育署；路線：OpenStreetMap（ODbL）。",
    topics: ["海景", "鐵路", "道路", "視線", "海岸", "30 天地圖挑戰"],
  },
  mapchallengeDay05SeaViewRuns: {
    key: "mapchallengeDay05SeaViewRuns",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-05）：靜態 GeoJSON，不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 5 視野 Perspectives" },
    ...layerName({ zh: "最長連續海景", alt: "Longest Sea View Runs" }),
    expandable: true,
    color: MAPCHALLENGE_DAY05_COLOR,
    icon: Route,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["dtm_20m", "buildings_3d_gba", "canopy_height_meta", "seawall_zones_wra", "forest_reserve"],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 5 視野分析（地形：內政部 20 m 數值地形模型 2024；建物高度：GBA／OSM 融合；樹冠高度：Meta／WRI，CC BY 4.0；海堤：經濟部水利署；保安林：農業部林業及自然保育署全臺保安林分布概略圖 1151 版；路線：OpenStreetMap，ODbL）：臺灣本島（綠島、小琉球、澎湖、金門、馬祖未涵蓋）鐵路與道路沿線每 50 m 取樣，用地形＋建物＋樹冠高度做 90 方位視線推估；每個取樣點算看得到海的連續視角（view_deg）與離海岸線距離（dsea_m），分隧道（-1）、看不到海（0）、看得到海（1）、開闊海景（2）、樹縫間看得到（3，視線會通但被路邊 6–40 m 的樹叢部分遮擋，view_deg 為不計樹的視角）五級；路邊樹叢以 10 m 樹冠資料（Meta／WRI）計入；海堤範圍以高出地面 3 m、沿海保安林（飛砂防止、防風、潮害防備、漁業）以樹高 8 m 估算（假設值）；海面須高出前方遮擋物 0.1° 才算看得到；海以漲潮時為準：地形資料把彰化、雲林等地的潮間帶泥灘當成陸地，改以 OpenStreetMap 海岸線（平均高潮線）外側、高程 ≤3 m 且連著海的範圍也算海；連續海景只計開闊與看得到海兩級；連續 ≥500 m（中斷 ≤200 m 視為連續）合成路段，依長度排名。",
      processingText: "沿臺灣本島鐵路與道路每 50 公尺推估看不看得到海，把連續 500 公尺以上看得到海的路段（中斷不超過 200 公尺視為連續）合成一段，依長度排名。",
      note: "DISPLAY_ONLY（不入分析倉庫；pulse-data registry 登記為 mapchallenge_day05_sea_view）。視線是模型推估，不含隔音牆、護欄與車內視角（路邊 6–40 m 樹叢另列「樹縫間看得到」，6 m 內行道樹未計）；高架段以橋面高度加 6 m 估算（OSM 標為路堤者不加）；海堤（3 m）與沿海保安林（8 m）高度為假設值，保安林範圍為概略圖；海以漲潮時為準，退潮時潮間帶海岸實際離水較遠。路線來自 OpenStreetMap，與官方路線資料可能有出入。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day05-sea-view-runs", url: "./mapchallenge/day05_sea_view_runs.geojson" },
    legend: "mapchallengeDay05SeaViewRuns",
    popup: "mapchallengeDay05SeaViewRuns",
    params: { count: 3, kinds: ["slider", "select", "select"] },
    description: "30 天地圖挑戰 Day 5 視野：鐵路與道路上最長的連續海景路段（各取前 30 名），可切離海距離範圍（不限、≤200 m、≤100 m）與運具；前 3 名線更粗；只計開闊與看得到海兩級（被路邊樹叢遮擋的「樹縫間」不算）。以地形、建物、樹冠視線推估，連續 ≥500 m、中斷 ≤200 m 視為連續；路邊 40 m 內的樹叢以 10 m 樹冠資料（樹冠：Meta／WRI）計入，海堤與沿海防風林以假設高度計入，海以漲潮時為準（潮間帶算海）；綠島、小琉球、澎湖、金門、馬祖未涵蓋。點線看名次、長度、起訖鄉鎮與高架比例。來源：地形：內政部 20 m 數值地形模型（2024）；建物高度：GBA／OSM 融合；樹冠高度：Meta／WRI（CC BY 4.0）；海堤：經濟部水利署；保安林：農業部林業及自然保育署；路線：OpenStreetMap（ODbL）。",
    topics: ["海景", "鐵路", "道路", "視線", "排名", "30 天地圖挑戰"],
  },

  mapchallengeDay06Coast: {
    key: "mapchallengeDay06Coast",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-06）：靜態 GeoJSON，不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 6 復古 Vintage" },
    ...layerName({ zh: "臺南海岸線三代", alt: "Tainan Coastlines, 3 Eras" }),
    expandable: true,
    color: MAPCHALLENGE_DAY06_COLOR,
    icon: Waves,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["thcts_sinica_gis", "township_boundary", "place_names_moi"],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 6 復古：中央研究院，《臺灣歷史文化地圖系統》第一版，（台北，中央研究院，2003年9月），CC BY-NC-SA 3.0 臺灣版 圖層 242 十七至十八世紀臺灣西南部海岸線、244 十九世紀、243 二十世紀初（TWD67 轉 WGS84）；各段距今天海岸線的距離以 OpenStreetMap natural=coastline（ODbL，2026-11-06 擷取）算線段中點的最短距離。今日地名取內政部地名資料（2026-10-12 版）名稱含「鯤鯓」「塭」「汕」、且位在某代海岸線最東界以西的今天陸地（上限口徑，未扣當年沙洲）者。",
      processingText: "取中央研究院《臺灣歷史文化地圖系統》的十七至二十世紀初臺灣西南部海岸線，量各段到今天海岸線的距離，並標出地名含「鯤鯓」「塭」「汕」且位在舊海岸線以西的今天陸地。",
      note: "DISPLAY_ONLY（不入分析倉庫；pulse-data registry 待登記為 mapchallenge_day06_vintage）。本層為 THCTS 衍生資料，依 CC BY-NC-SA 3.0 臺灣版同條款釋出（非商業）。TWD67 轉 WGS84 以七參數轉換，車站實證中位殘差約 49 m。三代海岸線描的是含台江內海、倒風內海等潟湖的水陸界，不只外海岸；19 世紀線在北緯 23.05–23.15° 與 17–18 世紀一樣深入內陸，可能描了殘存水域或另一時點，原始圖說未查；三代確切年代與底圖未查。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day06-coast", url: "./mapchallenge/day06_coast.geojson" },
    legend: "mapchallengeDay06Coast",
    popup: "mapchallengeDay06Coast",
    params: { count: 4, kinds: ["slider", "slider", "multiSelect", "select"] },
    description: "30 天地圖挑戰 Day 6 復古：臺灣西南部 17–18 世紀、19 世紀、20 世紀初三代海岸線（含台江內海等潟湖岸），可依年代篩選；另可顯示當年海岸線以西、今天地名仍帶「鯤鯓」「塭」「汕」的地點（51 處）。三代共同範圍內，當年海水最深入處到今天外海岸的中位距離：17–18 世紀約 17.9 km、19 世紀約 7.6 km、20 世紀初約 2.0 km。點線看年代、距今天海岸線的距離。來源：中央研究院《臺灣歷史文化地圖系統》（CC BY-NC-SA 3.0 臺灣版，本層為衍生資料）；OpenStreetMap（ODbL）；內政部地名資料。",
    topics: ["海岸線", "台江內海", "古地圖", "臺南", "地名", "30 天地圖挑戰"],
  },
  mapchallengeDay06Taipei1932: {
    key: "mapchallengeDay06Taipei1932",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-06）：靜態 GeoJSON，不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 6 復古 Vintage" },
    ...layerName({ zh: "1932 臺北市町界", alt: "Taipei Town Divisions 1932" }),
    expandable: true,
    color: MAPCHALLENGE_DAY06_COLOR,
    icon: Grid3x3,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["thcts_sinica_gis", "village_boundary"],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 6 復古：中央研究院，《臺灣歷史文化地圖系統》第一版，（台北，中央研究院，2003年9月），CC BY-NC-SA 3.0 臺灣版 圖層 228 1932年臺北市町界（78 面、74 個町與大字，同名多面合併；TWD67 轉 WGS84）。與內政部村里界（2026-06-26 版）以 TWD97 面積疊合：列出占町面積 ≥20% 的主要里；町名去掉「町」後的詞幹出現在重疊（占該里 ≥5%）的里名中，算「町名今天仍在里名」（單字詞幹要求里名以它開頭）。",
      processingText: "取中央研究院《臺灣歷史文化地圖系統》的 1932 年臺北市町界，與內政部現行村里界疊合，列出各町主要對應的里，並比對町名今天是否還留在里名裡。",
      note: "DISPLAY_ONLY（不入分析倉庫；pulse-data registry 待登記為 mapchallenge_day06_vintage）。本層為 THCTS 衍生資料，依 CC BY-NC-SA 3.0 臺灣版同條款釋出（非商業）。TWD67 轉 WGS84 以七參數轉換，車站實證中位殘差約 49 m。datum 殘差約 50 m，0.1 km² 級小町的里比例有幾個百分點誤差；沿淡水河、新店溪的町（西園、馬場、濱町、泉町）有 4–17% 面積落在今新北市，是 1932 町界含河道、今天縣市界在河心的定義差；綠町→綠堤里可能只是巧合，未查里名由來。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day06-taipei-1932", url: "./mapchallenge/day06_taipei_1932.geojson" },
    legend: "mapchallengeDay06Taipei1932",
    popup: "mapchallengeDay06Taipei1932",
    params: { count: 2, kinds: ["slider", "multiSelect"] },
    description: "30 天地圖挑戰 Day 6 復古：1932 年臺北市 74 個町與大字的範圍，分「町名今天仍在里名」（13 個，例如西門、東門、南門、新起、永樂、蓬萊、圓山）與「已消失」，放大後顯示町名。點面看今天大致對應的區與里。來源：中央研究院《臺灣歷史文化地圖系統》（CC BY-NC-SA 3.0 臺灣版，本層為衍生資料）；內政部村里界（2026-06-26）。",
    topics: ["町", "日治", "古地圖", "臺北", "地名", "30 天地圖挑戰"],
  },
  mapchallengeDay06Temples1921: {
    key: "mapchallengeDay06Temples1921",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-06）：靜態 GeoJSON，不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 6 復古 Vintage" },
    ...layerName({ zh: "廟不搬家：1921 祠廟", alt: "Temples That Stayed, 1921" }),
    expandable: true,
    color: MAPCHALLENGE_DAY06_COLOR,
    icon: Church,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["thcts_sinica_gis", "temples"],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 6 復古：中央研究院，《臺灣歷史文化地圖系統》第一版，（台北，中央研究院，2003年9月），CC BY-NC-SA 3.0 臺灣版 圖層 175 臺灣地形圖祠廟（1921，1,439 點；TWD67 轉 WGS84）。每點找今天最近的登記寺廟（內政部全國宗教資訊系統寺廟 19,201 筆，2026-08-01 擷取），100 m 內有者算「原址仍有寺廟」；對照組＝每點整批平移 300／600 m × 8 方向（落海剔除）後同樣計算。有名稱的 29 點另做同名比對（名稱正規化、500 m 內）。",
      processingText: "取中央研究院《臺灣歷史文化地圖系統》1921 年地形圖上的 1,439 處祠廟，找今天最近的登記寺廟，100 公尺內有寺廟就算原址仍有寺廟，並以整批平移的位置當對照組。",
      note: "DISPLAY_ONLY（不入分析倉庫；pulse-data registry 待登記為 mapchallenge_day06_vintage）。本層為 THCTS 衍生資料，依 CC BY-NC-SA 3.0 臺灣版同條款釋出（非商業）。TWD67 轉 WGS84 以七參數轉換，車站實證中位殘差約 49 m。今天名錄只含已登記寺廟，未登記小廟、土地公祠不在內，延續率是下限；寺廟密集區可能把別座廟算進來（偏高），以對照組處理。只能說「附近仍有廟」，除同名者外不能說是同一座。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day06-temples-1921", url: "./mapchallenge/day06_temples_1921.geojson" },
    legend: "mapchallengeDay06Temples1921",
    popup: "mapchallengeDay06Temples1921",
    params: { count: 3, kinds: ["slider", "slider", "multiSelect"] },
    description: "30 天地圖挑戰 Day 6 復古：1921 年地形圖上的 1,439 座祠廟，1,007 座（70%）原址 100 m 內今天仍有登記寺廟；把所有點整批平移 300 或 600 m 再算，只有約 9%。可依有無篩選；有名稱且今天找得到同名寺廟的 14 處標出名稱（例：指南宮 16 m、吳鳳廟 8 m）。點看最近的今日寺廟與距離。來源：中央研究院《臺灣歷史文化地圖系統》（CC BY-NC-SA 3.0 臺灣版，本層為衍生資料）；內政部全國宗教資訊系統（2026-08-01 擷取）。",
    topics: ["寺廟", "宗教", "日治", "古地圖", "延續", "30 天地圖挑戰"],
  },
  mapchallengeDay06Lighthouses: {
    key: "mapchallengeDay06Lighthouses",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-06）：靜態 GeoJSON，不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 6 復古 Vintage" },
    ...layerName({ zh: "燈塔與測候所今昔", alt: "Lighthouses & Weather Stations Then and Now" }),
    expandable: true,
    color: MAPCHALLENGE_DAY06_COLOR,
    icon: TowerControl,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["thcts_sinica_gis", "light_house", "weather"],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 6 復古：中央研究院，《臺灣歷史文化地圖系統》第一版，（台北，中央研究院，2003年9月），CC BY-NC-SA 3.0 臺灣版 圖層 199 臺灣地形圖燈塔（16 處）與 186 日治初期（1896–1901）測候所（5 處；TWD67 轉 WGS84）。今日位置：燈塔取 Pulse 現行燈塔清單（36 座主要燈塔），測候所取中央氣象署測站清單的署屬有人站；名稱正規化後同名者優先，改名或改字者取 150 m 內最近一座；直線距離 ≤150 m 算原址。兩份今日清單為 Pulse 現行靜態檔，未另查更新日期。",
      processingText: "取中央研究院《臺灣歷史文化地圖系統》的日治時期燈塔與測候所，對照今天的燈塔與氣象站清單，同名或 150 公尺內最近的一座算作原址。",
      note: "DISPLAY_ONLY（不入分析倉庫；pulse-data registry 待登記為 mapchallenge_day06_vintage）。本層為 THCTS 衍生資料，依 CC BY-NC-SA 3.0 臺灣版同條款釋出（非商業）。TWD67 轉 WGS84 以七參數轉換，車站實證中位殘差約 49 m。今日燈塔清單只收 36 座主要燈塔，不含港燈與燈杆，「清單無對應」不代表消失；彭佳嶼歷史點位落在海上，判為原圖數化偏差、不畫連線；塭港堆燈塔今日座標疑為概略值；未查各站遷址史，不推論原因。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day06-lighthouses", url: "./mapchallenge/day06_lighthouse_weather.geojson" },
    legend: "mapchallengeDay06Lighthouses",
    popup: "mapchallengeDay06Lighthouses",
    params: { count: 4, kinds: ["slider", "slider", "select", "multiSelect"] },
    description: "30 天地圖挑戰 Day 6 復古：日治時期地形圖上的 16 座燈塔與 1896 年起設的 5 個測候所，連到今天同一座燈塔或氣象站，分原址（150 m 內）、遷移、今日清單無對應。5 個百年測候所今天都還是氣象署有人站，臺北站只差 10 m。可切燈塔／測候所。點看名稱、設立年、今昔距離。來源：中央研究院《臺灣歷史文化地圖系統》（CC BY-NC-SA 3.0 臺灣版，本層為衍生資料）；Pulse 燈塔圖層（36 座主要燈塔）、中央氣象署測站清單。",
    topics: ["燈塔", "氣象站", "日治", "古地圖", "今昔", "30 天地圖挑戰"],
  },

  mapchallengeDay08Access: {
    key: "mapchallengeDay08Access",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-08）：靜態 GeoJSON，不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 8 烏托邦 Utopia" },
    ...layerName({ zh: "走到大公園要幾分鐘", alt: "Walking Minutes to a Large Park" }),
    expandable: true,
    color: MAPCHALLENGE_DAY08_COLOR,
    icon: Footprints,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["minimal_statistical_area", "osm_taiwan_latest_260622", "taipei_evacuation_gates_143891"],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 8 烏托邦：taipei-gis-analytics pipelines/analysis/mapchallenge_2026_day08_utopia（10_export_web.py）。研究範圍新北市中和區＋永和區；人口取內政部最小統計區 113 年（2024），長幼＝65 歲以上＋0–14 歲；公園取 OpenStreetMap（ODbL）≥1 ha（含河濱公園，但河濱公園只能從穿過堤防的入口〔陸橋、地下道、上堤階梯、疏散門〕進入，入口由 OSM 步行路網推定；一般公園入口以公園邊界每 50 m 一點代理），沿 OSM 路網算步行分鐘（一般 4.8 km/h、長幼 3.6 km/h，>30 或走不到記為 30）。各方案把該方案用地當成新公園後重算。",
      processingText: "以新北市中和區與永和區為範圍，用最小統計區人口與開放街圖的 1 公頃以上公園，沿步行路網算出到最近公園要走幾分鐘（長者與兒童走得較慢），並比較各方案新增公園後的變化。",
      note: "DISPLAY_ONLY（不入分析倉庫）。研究推估，非法定查估；固定 2024 人口；選址為貪婪啟發式；D／Dfull 是幾何反事實（假如 1955 計畫公園都留著），不是歷史重演。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day08-access", url: "./mapchallenge/day08_access_v2.geojson" },
    legend: "mapchallengeDay08Access",
    popup: "mapchallengeDay08Access",
    params: { count: 3, kinds: ["slider", "select", "select"] },
    description: "30 天地圖挑戰 Day 8 烏托邦：中和＋永和 2,673 個最小統計區，走到最近一座 ≥1 ha 公園（含河濱公園，河濱公園只能從穿堤入口進入）要幾分鐘（≤5／5–10／10–15／>15）。可切方案（現況、A 效率、B 公平、B2 長幼優先、C 未開闢公園地、D 1955 七公園、Dfull 1955 公園＋綠地）與步速（一般 4.8 km/h、長幼 3.6 km/h）。10 分鐘內可達人口：現況 85.7%，A 方案 99.3%。點面看人口與現況、方案後的分鐘數。研究推估，非法定查估；固定 2024 人口。來源：內政部最小統計區人口、OpenStreetMap（ODbL）；臺北市疏散門開放資料（data.gov.tw 143891）。河濱入口新北沒有開放清單，由 OSM 推定，OSM 沒標的門會漏，是偏保守的下限；颱風期疏散門關閉未模擬。D／Dfull 方案的用地數化自 1955 中和鄉都市計畫圖（國家文化記憶庫，CC BY-NC 3.0 TW，僅限非商業使用）。",
    topics: ["公園", "步行", "可及性", "中和", "永和", "都市計畫", "30 天地圖挑戰"],
  },
  mapchallengeDay08Parks: {
    key: "mapchallengeDay08Parks",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-08）：靜態 GeoJSON，不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 8 烏托邦 Utopia" },
    ...layerName({ zh: "現有公園與河濱入口", alt: "Existing Parks and Riverside Entrances" }),
    expandable: true,
    color: MAPCHALLENGE_DAY08_COLOR,
    icon: Trees,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["osm_taiwan_latest_260622", "taipei_evacuation_gates_143891"],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 8 烏托邦：taipei-gis-analytics pipelines/analysis/mapchallenge_2026_day08_utopia（10_export_web.py）。現有 ≥1 ha 公園取 OpenStreetMap（ODbL），範圍為中和＋永和加 1 km 緩衝（49 面，其中河濱公園 14 面）；河濱公園只能從穿過堤防的入口（陸橋、地下道、上堤階梯、疏散門，63 處）進入，入口由 OSM 步行路網推定，臺北市部分參照臺北市疏散門開放資料（data.gov.tw 143891）。",
      processingText: "取開放街圖中和、永和一帶 1 公頃以上的公園，河濱公園只能從穿過堤防的陸橋、地下道、階梯或疏散門進入，入口依步行路網推定。",
      note: "DISPLAY_ONLY（不入分析倉庫）。新北沒有開放的疏散門清單，OSM 沒標的門會漏，入口數是偏保守的下限；颱風期疏散門關閉時進不去，未模擬。研究推估，非法定資料。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day08-parks", url: "./mapchallenge/day08_parks.geojson" },
    legend: "mapchallengeDay08Parks",
    popup: "mapchallengeDay08Parks",
    params: { count: 3, kinds: ["slider", "slider", "multiSelect"] },
    description: "30 天地圖挑戰 Day 8 烏托邦：中和＋永和周邊現有 ≥1 ha 公園（49 面，其中河濱公園 14 面），以及河濱公園唯一能進入的穿堤入口（陸橋 48、疏散門 8、上堤階梯 6、地下道 1，共 63 處）。步行可及的計算把河濱公園算進去，但只從這些入口進。入口由 OpenStreetMap 步行路網推定，新北沒有開放的疏散門清單，OSM 沒標的門會漏，是偏保守的下限；颱風期疏散門關閉未模擬。可依一般公園、河濱公園、穿堤入口篩選。點看名稱、面積；入口點看種類、路名與所屬公園。來源：OpenStreetMap（ODbL）、臺北市疏散門開放資料（data.gov.tw 143891）。",
    topics: ["公園", "河濱", "堤防", "疏散門", "中和", "永和", "30 天地圖挑戰"],
  },
  mapchallengeDay08Sites: {
    key: "mapchallengeDay08Sites",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-08）：靜態 GeoJSON，不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 8 烏托邦 Utopia" },
    ...layerName({ zh: "新公園選址與代價", alt: "New Park Sites and Their Cost" }),
    expandable: true,
    color: MAPCHALLENGE_DAY08_COLOR,
    icon: Trees,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["minimal_statistical_area", "osm_taiwan_latest_260622", "taipei_evacuation_gates_143891", "urban_zoning_newtaipei", "buildings_3d_gba", "real_estate", "ncl_zhonghe_plan_1955"],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 8 烏托邦：taipei-gis-analytics pipelines/analysis/mapchallenge_2026_day08_utopia（10_export_web.py）。研究範圍新北市中和區＋永和區；人口取內政部最小統計區 113 年（2024），長幼＝65 歲以上＋0–14 歲；公園取 OpenStreetMap（ODbL）≥1 ha（含河濱公園，但河濱公園只能從穿過堤防的入口〔陸橋、地下道、上堤階梯、疏散門〕進入，入口由 OSM 步行路網推定；一般公園入口以公園邊界每 50 m 一點代理），沿 OSM 路網算步行分鐘（一般 4.8 km/h、長幼 3.6 km/h，>30 或走不到記為 30）。候選用地分三類：T1 計畫公園用地未開闢、T2 工業區、T3 住宅商業街廓（新北市都市計畫土地使用分區），各方案以貪婪法選 5 處。用地上人口與組成取國土利用調查（109 年分類，經最小統計區）；總代價＝土地（內政部實價登錄土地交易 p25／p50／p75）＋建物＋戶別給付（新北市查估拆遷補償救濟標準）＋公園工程，低／基準／高三值。1955 公園與綠地依國家文化記憶庫〈訂定中和鄉都市計畫（1955年）〉圖面數化。",
      processingText: "從未開闢的公園預定地、工業區與住宅商業街廓三類候選用地中，各方案挑 5 處改成公園，並估算用地上現住的人口，以及土地、建物、拆遷補償和工程的總代價（低、基準、高三種估計）。",
      note: "DISPLAY_ONLY（不入分析倉庫）。研究推估，非法定查估；固定 2024 人口；選址為貪婪啟發式；D／Dfull 是幾何反事實（假如 1955 計畫公園都留著），不是歷史重演。學校用地（8 面）不上圖。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day08-sites", url: "./mapchallenge/day08_sites_v2.geojson" },
    legend: "mapchallengeDay08Sites",
    popup: "mapchallengeDay08Sites",
    params: { count: 3, kinds: ["slider", "select", "multiSelect"] },
    description: "30 天地圖挑戰 Day 8 烏托邦：要讓中和＋永和每個人走 10 分鐘就到大公園，A／B／B2／C 各選 5 處新公園用地（T1 未開闢公園用地、T2 工業區、T3 住宅商業街廓）；D／Dfull 顯示 1955 都市計畫的公園與綠地。點面看新增覆蓋人口、住在用地上的人口、總代價（億元，低／基準／高）；1955 面另顯示今日仍是公園的比例。研究推估，非法定查估；固定 2024 人口。D／Dfull 的用地數化自 1955 中和鄉都市計畫圖（國家文化記憶庫，CC BY-NC 3.0 TW，僅限非商業使用）。",
    topics: ["公園", "都市計畫", "拆遷", "中和", "永和", "1955", "30 天地圖挑戰"],
  },
  mapchallengeDay08Plan1955: {
    key: "mapchallengeDay08Plan1955",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-08）：單張 image source（useMapchallengeDay08PlanLayer），不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 8 烏托邦 Utopia" },
    ...layerName({ zh: "1955 中和鄉都市計畫圖", alt: "1955 Zhonghe Town Plan Map" }),
    expandable: true,
    color: "#a16207",
    icon: Map,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["ncl_zhonghe_plan_1955"],
      derivationType: "custom",
      processing: "國家文化記憶庫〈訂定中和鄉都市計畫（1955年）〉（永和社區大學），CC BY-NC 3.0 TW；taipei-gis-analytics mapchallenge_2026_day08_utopia 以仿射對位（控制點 RMS 約 30 m、檢核點約 55 m），四角座標寫在 src/data/mapchallengeDay08Types.ts。",
      processingText: "取國家文化記憶庫的〈訂定中和鄉都市計畫（1955年）〉圖面，以控制點對位到現今地圖上，位置誤差約 30 至 55 公尺。",
      note: "掃描原圖，沒有 feature 屬性與 popup；位置可能偏移約 30–55 m；非商業授權，須標示來源。",
    },
    dataClass: "D",
    source: { kind: "custom", note: "useMapchallengeDay08PlanLayer：Mapbox image source（./mapchallenge/day08_plan1955.jpg，四角 MAPCHALLENGE_DAY08_PLAN_CORNERS），raster 插在底圖第一個 symbol 下" },
    legend: "mapchallengeDay08Plan1955",
    popup: null,
    params: { count: 1, kinds: ["slider"] },
    description: "30 天地圖挑戰 Day 8 烏托邦：1955 年中和鄉都市計畫圖原圖（含今永和），可調透明度疊在今天的地圖上，對照當年畫了公園、今天卻沒有的地方。來源：國家文化記憶庫（永和社區大學），CC BY-NC 3.0 TW；位置可能偏移約 30–55 m。",
    topics: ["古地圖", "都市計畫", "中和", "永和", "1955", "30 天地圖挑戰"],
  },
  mapchallengeDay09UrbanRural: {
    key: "mapchallengeDay09UrbanRural",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-09）：靜態 GeoJSON（鄉鎮彙總），不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 9 城鄉 Urban-rural" },
    ...layerName({ zh: "人口變少時，哪些設施還留著", alt: "Which Services Stay Where People Are Few" }),
    expandable: true,
    color: MAPCHALLENGE_DAY09_COLOR,
    icon: House,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["household_registration_population", "schools", "police_stations", "medical", "cram_schools", "financial_access_township"],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 9 城鄉：Pulse 分析倉庫 2026-11-09 實算（taipei-gis-analytics docs/topic-research/mapchallenge_2026_day09_urban_rural），設施點位依落在哪個鄉鎮計數，368 鄉鎮彙總。人口與面積：內政部戶籍人口（鄉鎮市區，2026-08-31）；國小：各級學校名冊（國民小學本校，約 2024）；派出所／分駐所：警政署警察機關資料（2026-06）；郵局：中華郵政營業據點（2026-07）；衛生所、診所、藥局：健保署特約醫事機構名冊（2026 年 5–7 月）；短期補習班：教育部全國立案短期補習班（2026-08）；銀行等金融分支：財金公司金融機構總分支名冊（2026-10）；超商：財金公司 ATM 裝設點名冊（2026-10）推估。城鄉依人口密度由低到高分五等份（每組約 74 鄉鎮，自訂，非官方分類）；顏色＝log2(鄉鎮每萬人數／全國每萬人數)。",
      processingText: "依各鄉鎮的人口密度由低到高分成五組（自訂，非官方分類），數出各鄉鎮的國小、派出所、郵局、衛生所、診所、藥局、補習班、金融分支與超商，與全國平均的每萬人數量相比。",
      note: "DISPLAY_ONLY（不入分析倉庫）。醫療與學校名冊只發布鄉鎮彙總、不發布點位。單期橫斷面，不能推論設施隨人口減少而關閉；鄉鎮內有據點不等於居民容易到達。超商只算設有銀行 ATM 的 7-11、全家、萊爾富、OK 門市（雙北比對約 96% 門市對得到，離島可能漏算）；衛生所只含有健保門診者（臺北市 12 區健康服務中心不在名冊，高雄十多區亦無）。屏東縣瑪家鄉國小 0 未查證。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day09-urban-rural", url: "./mapchallenge/day09_urban_rural.geojson" },
    legend: "mapchallengeDay09UrbanRural",
    popup: "mapchallengeDay09UrbanRural",
    params: { count: 2, kinds: ["slider", "select"] },
    description: "30 天地圖挑戰 Day 9 城鄉：全台 368 鄉鎮依人口密度分五等份，比較 9 類設施每萬人分到幾處。公共服務（國小、派出所、郵局、衛生所）越偏遠每人分到越多：派出所每萬人從最稀疏組 5.37 到最密集組 0.34；市場服務（補習班、診所、藥局、銀行）跟著人走：補習班從 0.82 到 9.10；超商是例外，從 4.43 到 6.18 幾乎持平。可切指標；顏色是相對全國平均（越亮每人分到越多），深灰＝鄉鎮內一個都沒有。點面看人口、密度、9 類設施數與每萬人數。城鄉分組自訂、非官方分類。來源：內政部、教育部、警政署、中華郵政、健保署、財金公司。",
    topics: ["城鄉", "人口密度", "公共服務", "派出所", "補習班", "超商", "鄉鎮", "30 天地圖挑戰"],
  },
  mapchallengeDay17DarkSky: {
    key: "mapchallengeDay17DarkSky",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-17）：image source＋保護區 geojson（useMapchallengeDay17DarkSkyLayer），不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 17 光與暗 Light & dark" },
    ...layerName({ zh: "真正的黑夜", alt: "Where Real Darkness Remains" }),
    expandable: true,
    color: MAPCHALLENGE_DAY17_DARK_SKY_COLOR,
    icon: Moon,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["black_marble_vnp46a4", "national_park_boundaries", "nature_reserves", "wildlife_protected_areas"],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 17 光與暗：taipei-gis-analytics pipelines/analysis/mapchallenge_2026_day17_light_dark（01–03、08）。NASA Black Marble VNP46A4（Collection 2，2025 年合成，AllAngle_Composite_Snow_Free，15″ 約 460 m）；品質旗標 ≠ 0 設缺值。天空光害推估 S(p)＝Σ L(q)·cos(lat)·max(d, 1 km)^−2.5（d ≤ 200 km，光源含福建沿海與海上），相對值 rel＝S／S(台北車站)；5 級＝台灣行政區陸地五分位（切點 0.0047／0.0120／0.0467／0.1327，1 級最暗）。保護區 48 處（國家公園 9＋壽山國家自然公園、自然保留區 22、野生動物保護區 16；國家重要濕地缺面檔未排名）依區內天空推估平均排名，另算最暗級陸地占比與區內地面亮度最大值。PNG 已轉 EPSG:3857，四角座標寫在 src/data/mapchallengeDay17Types.ts。",
      processingText: "用 NASA 夜間燈光衛星 2025 年合成影像，推估各地天空受周邊光源（含福建沿海與海上）影響的亮度，以台北車站為基準換成相對值，依全台陸地分五級，並據此排出 48 處保護區的夜空暗度。",
      note: "DISPLAY_ONLY（不入分析倉庫）。天空光害是推估相對值，不是實測天空亮度（mag/arcsec²）；未計地形遮蔽、大氣與自然天光。5 級是台灣陸地的相對五分位，不是國際暗空標準。地面亮度 0 表示低於衛星偵測門檻，不是完全沒有光。國家公園界授權查無聲明；自然保留區、野生動物保護區為農業部林業及自然保育署 OGDL 1.0。",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useMapchallengeDay17DarkSkyLayer：Mapbox image source（天空光害推估／2025 地面亮度兩張 PNG，切影像時 updateImage，四角 MAPCHALLENGE_DAY17_IMAGE_CORNERS），raster 插在底圖第一個 symbol 下；保護區 geojson 外框＋透明填色（點擊範圍）疊在最上",
      staticAssets: ["./mapchallenge/day17_skyglow_2025.png", "./mapchallenge/day17_ground_radiance_2025.png", "./mapchallenge/day17_protected_area_dark_rank.geojson"],
    },
    legend: "mapchallengeDay17DarkSky",
    popup: "mapchallengeDay17DarkSky",
    params: { count: 2, kinds: ["slider", "select"] },
    description: "30 天地圖挑戰 Day 17 光與暗：台灣哪裡還有真正的黑夜。衛星量的是地面往上發的光，地面暗不代表天空暗（陽明山地面只有台北車站的 3.4%，天空推估卻有 7.4%），所以用光源擴散推估天空被人造光照亮的程度（相對值，台北車站＝1），分 5 級，1 級＝全台陸地最暗 20%；合歡山暗空公園（鳶峰）落在最暗級。可切天空光害推估或 2025 地面亮度。疊 48 處保護區排名：陸地為主最暗的是旭海－觀音鼻自然保留區、玉里野生動物保護區、玉山國家公園。點保護區看排名、天空推估平均、最暗級陸地占比、區內地面亮度最大值。推估值，不是實測天空亮度，未計地形遮蔽。來源：NASA Black Marble VNP46A4（2025）；保護區：各國家公園管理處、農業部林業及自然保育署（OGDL 1.0）。",
    topics: ["光害", "夜空", "暗空", "夜光", "衛星", "國家公園", "保護區", "30 天地圖挑戰"],
  },
  mapchallengeDay17DarkRoads: {
    key: "mapchallengeDay17DarkRoads",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-17）：靜態 GeoJSON 兩份（路段＋連續暗路段），不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 17 光與暗 Light & dark" },
    ...layerName({ zh: "衛星看不到光的路段", alt: "Roads Where Satellites See No Light" }),
    expandable: true,
    color: MAPCHALLENGE_DAY17_ROADS_COLOR,
    icon: Route,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["black_marble_vnp46a4", "osm_taiwan_roads_260905", "ntpc_streetlights"],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 17 光與暗：taipei-gis-analytics pipelines/analysis/mapchallenge_2026_day17_light_dark（04–08）。OSM（Geofabrik taiwan-260905）motorway／trunk／primary／secondary／tertiary／unclassified（不含 *_link、residential、service、track、path），同編號 linemerge 後每 50 m 取一點查 NASA Black Marble VNP46A4 2025 年地面亮度：0＝衛星偵測不到、低＝0 < rad ≤ 3 nW/cm²/sr（門檻由新北市路燈 data.gov.tw 123962 校正，Youden J）、有光＝> 3。隧道樣點跳過不切斷；連續 0 的露天樣點 ≥ 1 km 合成暗路段（353 段，雙向車道與共線段去重），依長度排名；另算 2024 年同樣為 0 的樣點比例。",
      processingText: "沿開放街圖的主要與一般道路每 50 公尺取一點，查 NASA 夜間燈光衛星 2025 年的地面亮度，把連續 1 公里以上衛星偵測不到光的路段合成暗路段，依長度排名。",
      note: "DISPLAY_ONLY（不入分析倉庫）。一個像素約 460 m，單盞路燈看不到，所以只能說「衛星看不到光」，不代表沒有路燈。新北校正：「0」的 46 點只有 2 點 230 m 內有市管路燈，「低」有 84% 230 m 內有市管路燈（只有市管路燈，不含公路局與私人照明），所以預設只畫「0」。暗路段長度對年份敏感（2024 年偵測不到 1,218 km，2025 年 1,520 km）。道路等級與路名來自 OSM，可能和官方不同。",
    },
    dataClass: "A",
    source: [
      { kind: "geojson", sourceId: "mapchallenge-day17-dark-road-segments", url: "./mapchallenge/day17_dark_road_segments.geojson" },
      { kind: "geojson", sourceId: "mapchallenge-day17-dark-road-runs", url: "./mapchallenge/day17_dark_road_runs.geojson" },
    ],
    legend: "mapchallengeDay17DarkRoads",
    popup: "mapchallengeDay17DarkRoads",
    params: { count: 2, kinds: ["slider", "select"] },
    description: "30 天地圖挑戰 Day 17 光與暗：全台省道、縣道、鄉道等級道路每 50 m 查 2025 年衛星地面亮度，衛星偵測不到（0）的有 1,520 km（3.34%），連續 ≥ 1 km 的 353 段；最長的是台8 中部橫貫公路 49.9 km（南投仁愛到花蓮秀林），前 10 長加光暈。可切加顯示「低亮度」，但低亮度在新北校正中 84% 附近仍有路燈，所以預設不顯示。點線段看道路編號與名稱、偵測不到長度、起訖鄉鎮、2024 年也偵測不到的比例。一個像素約 460 m，看不到單盞路燈，不代表沒有路燈。來源：NASA Black Marble VNP46A4（2025）、OpenStreetMap（ODbL）、新北市路燈（data.gov.tw 123962，校正用）。",
    topics: ["光害", "夜光", "道路", "山區道路", "橫貫公路", "衛星", "30 天地圖挑戰"],
  },
  mapchallengeDay17NightFall: {
    key: "mapchallengeDay17NightFall",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-17）：canvas source 依時間軸逐地亮起（useMapchallengeDay17NightFallLayer），不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 17 光與暗 Light & dark" },
    ...layerName({ zh: "入夜變亮", alt: "Lights Come On at Dusk" }),
    expandable: true,
    color: MAPCHALLENGE_DAY17_NIGHT_FALL_COLOR,
    icon: Sunset,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["black_marble_vnp46a4"],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 17 光與暗：taipei-gis-analytics pipelines/analysis/mapchallenge_2026_day17_light_dark（08）的 2025 地面亮度 PNG（NASA Black Marble VNP46A4 年合成，log10(1+nW/cm²/sr)，0–150 nW 套 inferno，0 或缺值透明，EPSG:3857）。前端依時間軸算 48×48 經緯格的太陽高度（src/utils/solarElevation.ts），太陽 ≥ 0° 透明、降到 −8° 全亮（smoothstep），平滑放大成遮罩疊到影像上。",
      processingText: "用 NASA 夜間燈光衛星 2025 年的地面亮度影像，依時間軸上的太陽高度逐步顯示：太陽下山後才漸漸亮起。",
      note: "DISPLAY_ONLY（不入分析倉庫）。亮度是 2025 年平均，不是逐時觀測；亮起時間是依太陽高度的模擬，不是實際開燈時間。沒有 feature 屬性，所以沒有 popup。",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useMapchallengeDay17NightFallLayer：Mapbox canvas source（animate:false，四角 MAPCHALLENGE_DAY17_IMAGE_CORNERS），把 2025 地面亮度 PNG 與太陽高度遮罩用 destination-in 合成；timeStore.subscribeThrottled(500) 驅動，遮罩不變不重畫、白天隱藏；raster 插在底圖第一個 symbol 下",
      staticAssets: ["./mapchallenge/day17_ground_radiance_2025.png"],
    },
    legend: "mapchallengeDay17NightFall",
    popup: null,
    params: { count: 1, kinds: ["slider"] },
    description: "30 天地圖挑戰 Day 17 光與暗：跟著時間軸看台灣入夜亮燈。2025 年衛星地面亮度依當下太陽高度逐地亮起：太陽還在地平線上是透明，降到地平線下 8° 全亮；東邊先暗先亮，金門比花蓮晚十幾分鐘。可同時開船舶的「漁火模擬」看海上漁船燈火。依太陽高度模擬入夜亮燈，亮度是 2025 年平均，不是逐時觀測。來源：NASA Black Marble VNP46A4（2025）。",
    topics: ["光害", "夜光", "入夜", "太陽高度", "時間軸", "衛星", "30 天地圖挑戰"],
  },
  mapchallengeDay17LedShare: {
    key: "mapchallengeDay17LedShare",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-17）：靜態 GeoJSON（22 縣市），不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 17 光與暗 Light & dark" },
    ...layerName({ zh: "縣市路燈 LED 化", alt: "Streetlight LED Share by County" }),
    expandable: true,
    color: MAPCHALLENGE_DAY17_LED_COLOR,
    icon: Lightbulb,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["taipower_streetlight_county"],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 17 光與暗：taipei-gis-analytics pipelines/analysis/mapchallenge_2026_day17_light_dark（10_led_by_county.py）。台灣電力公司各縣市路燈用電量統計（data.gov.tw 152419）2021–2025 年，依縣市彙總包制、表制、LED 三類路燈契約；LED 用電占比＝LED 用電度數 ÷（包制＋表制＋LED）用電度數；另附 LED 契約戶數占比。縣市界：內政部國土測繪中心直轄市、縣市界線。",
      processingText: "取台灣電力公司各縣市路燈用電量統計 2021 至 2025 年，算出 LED 路燈用電占全部路燈用電的比例，另附 LED 契約戶數占比。",
      note: "DISPLAY_ONLY（不入分析倉庫）。台電路燈用電契約戶，一戶可含多盞燈；LED 較省電，用電占比會低估燈數占比；不含私設路燈。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day17-led-share", url: "./mapchallenge/day17_led_share_by_county.geojson" },
    legend: "mapchallengeDay17LedShare",
    popup: "mapchallengeDay17LedShare",
    params: { count: 2, kinds: ["slider", "select"] },
    description: "30 天地圖挑戰 Day 17 光與暗：各縣市路燈的 LED 用電占比（LED 用電 ÷ 路燈總用電）。全台從 2021 年 42.1% 升到 2025 年 52.2%；2025 年最高金門 95.3%、臺北 89.0%，最低連江 5.2%、花蓮 12.6%；5 年增幅最大是臺南（從 29.8% 到 72.5%）。可切 2021–2025 年；琥珀＝LED 少（鈉燈色）、冷白＝LED 多。點縣市看 LED 用電量、總用電量、LED 契約戶數與總戶數。台電契約戶一戶可含多盞燈，LED 較省電，用電占比會低估燈數占比；不含私設路燈。來源：台灣電力公司各縣市路燈用電量統計（data.gov.tw 152419，政府資料開放授權條款第 1 版）。",
    topics: ["路燈", "LED", "節能", "光害", "台電", "縣市", "30 天地圖挑戰"],
  },
  mapchallengeDay19Complaints: {
    key: "mapchallengeDay19Complaints",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-19）：靜態 GeoJSON 兩份（2025／2026 期間各一，期間 select 只顯示所選那份），不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 19 氣味 Smell" },
    ...layerName({ zh: "異味陳情網格", alt: "Odor Complaints Grid" }),
    expandable: true,
    color: MAPCHALLENGE_DAY19_COMPLAINTS_COLOR,
    icon: MessageSquareWarning,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["epa_pollution_complaints_map"],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 19 氣味：taipei-gis-analytics pipelines/analysis/mapchallenge_2026_day19_smell（00–05）。環境部公害陳情案件分佈圖（GISEPA_P_06，data.gov.tw 6390）月包／半年包，取污染主項為異味的案件（2025 全年 62,451 件；2026 年 1–6、8、9 月 40,568 件，7 月官方未提供），完全重複列去除；細項對應 6 群（餐飲油煙、露天燃燒、燒香紙錢、工廠作業、畜牧與堆肥、其他或不明）。座標是被陳情對象地址，自適應 H3 網格：res 9（約 0.1 km²）格內 ≥3 個不同被陳情地點才單獨畫，否則併到 res 8（約 0.7 km²）、再併到 res 7（約 5 km²，父格扣掉已畫子格），仍不足不畫（2025 有 2,358 件、2026 有 2,345 件未畫）。每件只落在一個多邊形，不輸出地址、點位、地點數。密度 5 級切點為 2025 格的 q50／q75／q90／q97（31.7／63.3／108／212 件/km²），兩期共用。",
      processingText: "取環境部公害陳情案件中污染類別為異味的案件，依陳情內容分成六群，依被陳情地點彙總到六角形網格；地點太少的格會併到較大的格，仍不足的不畫，也不顯示地址。",
      note: "DISPLAY_ONLY（不入分析倉庫）。同一地點可重複陳情（最多一處 431 件），件數多不等於最臭；陳情反映有人聞到且願意通報，不是氣味實測。大格代表案件稀疏，不是範圍大。2026 不併入 2025，7 月未涵蓋。",
    },
    dataClass: "A",
    source: [
      { kind: "geojson", sourceId: "mapchallenge-day19-complaints-2025", url: "./mapchallenge/day19_complaints_2025.geojson" },
      { kind: "geojson", sourceId: "mapchallenge-day19-complaints-2026", url: "./mapchallenge/day19_complaints_2026.geojson" },
    ],
    legend: "mapchallengeDay19Complaints",
    popup: "mapchallengeDay19Complaints",
    params: { count: 3, kinds: ["slider", "select", "select"] },
    description: "30 天地圖挑戰 Day 19 氣味：民眾向環保單位陳情「聞到異味」的案件，依被陳情對象位置畫成網格。2025 全年 62,451 件，最多的是餐飲油煙 19,228 件，其次露天燃燒 14,047 件、工廠作業 11,899 件；市中心以油煙為主、近郊一圈以露天燃燒為主、中部工業區以工廠作業為主。可切 2025 全年或 2026 年 1–9 月（40,568 件，7 月官方未提供），兩期分開看、不相加；可只看單一類別。顏色＝主因、濃淡＝每 km² 件數。格內不足 3 個不同地點就併到較大的格，所以大格代表案件稀疏；同一地點可重複陳情，件數多不等於最臭。點網格看件數、密度與六類件數。來源：環境部公害陳情案件分佈圖（data.gov.tw 6390，政府資料開放授權條款第 1 版）。",
    topics: ["氣味", "異味", "空氣污染", "陳情", "餐飲油煙", "露天燃燒", "30 天地圖挑戰"],
  },
  mapchallengeDay19Potential: {
    key: "mapchallengeDay19Potential",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-19）：image source（三張潛勢 PNG，切風向時 updateImage）＋設施點／盛行風箭頭／棄置場址 geojson（useMapchallengeDay19PotentialLayer），不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 19 氣味 Smell" },
    ...layerName({ zh: "設施氣味潛勢＋風", alt: "Odor Potential & Wind" }),
    expandable: true,
    color: MAPCHALLENGE_DAY19_POTENTIAL_COLOR,
    icon: Wind,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["teds_grid_emissions", "landfills_national", "incinerator_emissions", "sewage_treatment_plants", "slaughterhouses", "feed_factories", "era5_wind_2025", "dumping_sites_wr_p_244"],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 19 氣味：taipei-gis-analytics pipelines/analysis/mapchallenge_2026_day19_smell（00–05）。TWD97 500 m 格（本島）；畜牧以 TEDS 13.0 氨排放（牛、豬、雞、鴨鵝，1 km 格平均攤 4 子格，本島 63,953 t/yr），設施依假設權重（掩埋場 30、公共污水廠 15、焚化廠 10、屠宰場 10、飼料廠 5），以 exp(−d/1.2 km) 擴散、6 km 截斷；有風版依 ERA5 2025 逐時（Copernicus／ECMWF，經 Open-Meteo，0.25° 共 74 點）冬季（1–3、10–12 月）／夏季（6–8 月）16 方位風花，把氣味推往下風（乘「吹往該方向頻率 ×16＋靜風比例」）。4 級＝陸地格前 25%／10%／3%／1%。驗證：不計風版潛勢前 10% 的格子落了 31% 的畜牧與堆肥類陳情，但只有 1.1% 的餐飲油煙類；異味裁罰設施 23% 落在前 10%。棄置場址只供疊看，不進潛勢。PNG 已轉 Web Mercator，四角座標寫在 src/data/mapchallengeDay19Types.ts。",
      processingText: "以每格 500 公尺的網格，依畜牧業氨排放量與掩埋場、污水廠、焚化廠、屠宰場、飼料廠的假設權重，推估氣味擴散的潛勢，有風版再依 2025 年冬季與夏季的風向把氣味推往下風，分四級。",
      note: "DISPLAY_ONLY（不入分析倉庫）。設施權重為假設值；潛勢是相對排序，不是實測濃度，未計地形與排放時段。離島未涵蓋。公共污水廠座標為地址轉座標。",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useMapchallengeDay19PotentialLayer：Mapbox image source（不計風／冬季／夏季三張 PNG，切風向時 updateImage，四角 MAPCHALLENGE_DAY19_IMAGE_CORNERS），raster 插在底圖第一個 symbol 下；設施點、盛行風箭頭、棄置場址三份 geojson（source mapchallenge-day19-facilities／-wind／-dumping）由同一 hook 疊在最上",
      staticAssets: [
        "./mapchallenge/day19_potential_iso.png", "./mapchallenge/day19_potential_winter.png", "./mapchallenge/day19_potential_summer.png",
        "./mapchallenge/day19_odor_facilities.geojson", "./mapchallenge/day19_wind_arrows.geojson", "./mapchallenge/day19_dumping_sites.geojson",
      ],
    },
    legend: "mapchallengeDay19Potential",
    popup: "mapchallengeDay19Potential",
    params: { count: 5, kinds: ["slider", "select", "toggle", "toggle", "toggle"] },
    description: "30 天地圖挑戰 Day 19 氣味：哪裡比較可能聞到設施散出的氣味。以 500 m 格推估畜牧（TEDS 13.0 氨排放）與掩埋場、公共污水廠、焚化廠、屠宰場、飼料廠的氣味潛勢，離設施越遠越淡（1.2 km 衰減、6 km 截斷），分 4 級（陸地格前 25%／10%／3%／1%）。可切不計風、冬季風（1–3、10–12 月）或夏季風（6–8 月），有風版把氣味推往下風；可疊設施點、盛行風箭頭與列管廢棄物棄置場址。驗證：潛勢前 10% 的格子落了 31% 的畜牧與堆肥類陳情，餐飲油煙類只有 1.1%，所以這張圖抓的是畜牧與設施，不是人多的地方。設施權重為假設值，潛勢是相對排序、不是實測濃度；離島未涵蓋。點設施、棄置場址、風箭頭看細節。來源：TEDS 13.0、ERA5（Copernicus／ECMWF，經 Open-Meteo）、各設施來源（掩埋場、焚化廠、公共污水廠、屠宰場、飼料廠）、列管廢棄物棄置場址，政府資料開放授權條款第 1 版。",
    topics: ["氣味", "異味", "空氣污染", "畜牧", "掩埋場", "風向", "陳情", "30 天地圖挑戰"],
  },
  mapchallengeDay19Penalties: {
    key: "mapchallengeDay19Penalties",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-19）：靜態 GeoJSON（505 處設施），不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 19 氣味 Smell" },
    ...layerName({ zh: "異味裁罰設施", alt: "Odor Penalties" }),
    expandable: true,
    color: MAPCHALLENGE_DAY19_PENALTIES_COLOR,
    icon: Gavel,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["pollution_penalties"],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 19 氣味：taipei-gis-analytics pipelines/analysis/mapchallenge_2026_day19_smell（00–05）。環境部環保裁處事件中違反事實欄寫到「異味污染物」的裁罰 848 件，依設施彙總成 505 處（裁罰件數、不同日數、年份範圍、罰鍰合計）。最高超標倍數＝事實欄「檢測值」÷ 其後第一個法定標準值（只認 10／30／50／1000／2000／4000／6000，先剔除管道高度等數字），848 件中 476 件抓得到。個人經營的畜牧場（名稱含養豬場、牧場等且非公司／合作社登記）名稱遮成「畜牧場（名稱不顯示）」（64 處）；不輸出管制編號與事實欄原文。",
      processingText: "取環境部環保裁處事件中違反事實提到異味污染物的 848 件裁罰，依設施彙總成 505 處；個人經營的畜牧場名稱不顯示。",
      note: "DISPLAY_ONLY（不入分析倉庫）。事實欄 2017 年起才有、約 6 成空白，848 件是下限；只算事實欄寫到異味污染物的裁罰。未載明倍數不等於未超標。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day19-penalties", url: "./mapchallenge/day19_odor_penalties.geojson" },
    legend: "mapchallengeDay19Penalties",
    popup: "mapchallengeDay19Penalties",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "30 天地圖挑戰 Day 19 氣味：官方認定有異味污染而裁罰的設施。2017 年起事實欄寫到「異味污染物」的裁罰 848 件、505 處設施；圓越大裁罰件數越多（1–62 件），顏色是最高超標倍數（≤2、2–5、>5 倍，灰色＝未載明倍數）。可只看有載明倍數或超標 >5 倍的設施。點設施看名稱、縣市、裁罰件數、不同日數、年份與罰鍰合計。事實欄 2017 年起才有、約 6 成空白，848 件是下限；個人經營的畜牧場不顯示名稱。來源：環境部環保裁處（政府資料開放授權條款第 1 版）。",
    topics: ["氣味", "異味", "空氣污染", "裁罰", "畜牧", "工廠", "30 天地圖挑戰"],
  },
  mapchallengeDay15Human: {
    key: "mapchallengeDay15Human",
    // 30 天地圖挑戰（模擬面板，公開，2026-12-07 站主同意）：靜態 PMTiles（三層共用一檔），不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 15 由內而外 Inside Out" },
    ...layerName({ zh: "人類活動強度", alt: "Human Activity Intensity" }),
    expandable: true,
    color: MAPCHALLENGE_DAY15_HUMAN_COLOR,
    icon: Activity,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "taipei-gis-analytics pipelines/analysis/day15_inside_out（30 天地圖挑戰 Day 15 Inside Out，scores/12_export_publish.py 輸出 day15_publish_r8.parquet）→ mini scripts/preprocess/build-mapchallenge-day15-pmtiles.py 切 PMTiles（v2：人類活動強度改用全部範圍格排名 human_pct_all）（z6–11，逐 zoom 稽核 55,453 格不丟）。本島 H3 r8（每格約 0.66 km²，陸域占格 ≥50%）。人類活動強度＝信令日夜人口密度（2020-11）、夜光（2025 NASA Black Marble）、建成地比例（土地覆蓋 2014–2026 混合，含 ESA WorldCover 2021；建物 Global Building Atlas）、OSM 車行道路密度（2026-06）四項百分位等權平均；森林棲地完整性＝樹冠（Meta×WRI）、林型（林業及自然保育署）與土地覆蓋組成的山區森林型棲地分數。兩者各取百分位，核心＝各自前 25%；四象限依兩種核心旗標分類；接觸帶＝到兩種核心格心距離都 ≤3 km。缺資料（水體或裸露地為主、衛星判讀不確定）標未涵蓋，不補 0。",
      note: "定案方法：taipei-gis-analytics docs/topic-research/day15_inside_out/METHODS.md。DISPLAY_ONLY（不入分析倉庫；pulse-data registry 登記為 mapchallenge_day15_inside_out）。生態分數衡量的是山區森林型棲地的完整程度，不是物種多樣性；低地與濕地幾乎不會得高分，雙低不代表沒有生態價值。人類活動強度百分位以全部本島格排名（每格都有值）；森林棲地完整性百分位以兩者都有值的格排名。建物資料 Global Building Atlas 為非商用授權。",
    },
    dataClass: "B",
    source: { kind: "pmtiles", sourceId: "mapchallenge-day15-human", url: "./mapchallenge/day15_inside_out_r8_v2.pmtiles", sourceLayer: "day15_inside_out", minzoom: 6, maxzoom: 11 },
    legend: "mapchallengeDay15Human",
    popup: "mapchallengeDay15Human",
    params: { count: 1, kinds: ["slider"] },
    description: "30 天地圖挑戰 Day 15 Inside Out（誰的首都？）：本島 H3 r8 網格（每格約 0.66 km²）的人類活動強度百分位，分 5 級（0–25、25–50、50–75、75–90、90–100%），前 25% 是人類活動核心（後兩級）。強度＝人口密度、夜光、建成地比例、道路密度四項百分位等權平均，百分位在全部本島格排名，每格都有值。點格看縣市鄉鎮、兩種百分位、象限、是否核心、是否接觸帶與到最近森林棲地核心的距離。資料年份：人口 2020-11 電信信令、夜光 2025 NASA Black Marble、道路 OSM 2026-06、土地覆蓋 2014–2026 混合（含 ESA WorldCover 2021）、樹冠 Meta×WRI、林型 林業及自然保育署、建物 Global Building Atlas（非商用）。",
    topics: ["人類活動", "都市化", "人口", "夜光", "網格", "30 天地圖挑戰"],
  },
  mapchallengeDay15Eco: {
    key: "mapchallengeDay15Eco",
    // 30 天地圖挑戰（模擬面板，公開，2026-12-07 站主同意）：靜態 PMTiles（三層共用一檔），不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 15 由內而外 Inside Out" },
    ...layerName({ zh: "森林棲地完整性", alt: "Forest Habitat Integrity" }),
    expandable: true,
    color: MAPCHALLENGE_DAY15_ECO_COLOR,
    icon: Trees,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "taipei-gis-analytics pipelines/analysis/day15_inside_out（30 天地圖挑戰 Day 15 Inside Out，scores/12_export_publish.py 輸出 day15_publish_r8.parquet）→ mini scripts/preprocess/build-mapchallenge-day15-pmtiles.py 切 PMTiles（v2：人類活動強度改用全部範圍格排名 human_pct_all）（z6–11，逐 zoom 稽核 55,453 格不丟）。本島 H3 r8（每格約 0.66 km²，陸域占格 ≥50%）。人類活動強度＝信令日夜人口密度（2020-11）、夜光（2025 NASA Black Marble）、建成地比例（土地覆蓋 2014–2026 混合，含 ESA WorldCover 2021；建物 Global Building Atlas）、OSM 車行道路密度（2026-06）四項百分位等權平均；森林棲地完整性＝樹冠（Meta×WRI）、林型（林業及自然保育署）與土地覆蓋組成的山區森林型棲地分數。兩者各取百分位，核心＝各自前 25%；四象限依兩種核心旗標分類；接觸帶＝到兩種核心格心距離都 ≤3 km。缺資料（水體或裸露地為主、衛星判讀不確定）標未涵蓋，不補 0。",
      note: "定案方法：taipei-gis-analytics docs/topic-research/day15_inside_out/METHODS.md。DISPLAY_ONLY（不入分析倉庫；pulse-data registry 登記為 mapchallenge_day15_inside_out）。生態分數衡量的是山區森林型棲地的完整程度，不是物種多樣性；低地與濕地幾乎不會得高分，雙低不代表沒有生態價值。人類活動強度百分位以全部本島格排名（每格都有值）；森林棲地完整性百分位以兩者都有值的格排名。建物資料 Global Building Atlas 為非商用授權。",
    },
    dataClass: "B",
    source: { kind: "pmtiles", sourceId: "mapchallenge-day15-eco", url: "./mapchallenge/day15_inside_out_r8_v2.pmtiles", sourceLayer: "day15_inside_out", minzoom: 6, maxzoom: 11 },
    legend: "mapchallengeDay15Eco",
    popup: "mapchallengeDay15Eco",
    params: { count: 1, kinds: ["slider"] },
    description: "30 天地圖挑戰 Day 15 Inside Out（誰的首都？）：本島 H3 r8 網格（每格約 0.66 km²）的森林棲地完整性百分位，分 5 級（0–25、25–50、50–75、75–90、90–100%），前 25% 是森林棲地核心（後兩級）。斜線＝未涵蓋（以水體或裸露地為主、或衛星判讀不確定，共 1,860 km²），不是最低級。生態分數衡量的是山區森林型棲地的完整程度，不是物種多樣性；低地與濕地幾乎不會得高分。雙低不代表沒有生態價值。點格看縣市鄉鎮、兩種百分位、象限、是否核心、是否接觸帶與到最近人類活動核心的距離。資料年份：人口 2020-11 電信信令、夜光 2025 NASA Black Marble、道路 OSM 2026-06、土地覆蓋 2014–2026 混合（含 ESA WorldCover 2021）、樹冠 Meta×WRI、林型 林業及自然保育署、建物 Global Building Atlas（非商用）。",
    topics: ["森林", "棲地", "樹冠", "山區", "網格", "30 天地圖挑戰"],
  },
  mapchallengeDay15Quadrant: {
    key: "mapchallengeDay15Quadrant",
    // 30 天地圖挑戰（模擬面板，公開，2026-12-07 站主同意）：靜態 PMTiles（三層共用一檔），不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 15 由內而外 Inside Out" },
    ...layerName({ zh: "四象限與接觸帶", alt: "Quadrants & Contact Zone" }),
    expandable: true,
    color: MAPCHALLENGE_DAY15_QUADRANT_COLOR,
    icon: LayoutGrid,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "taipei-gis-analytics pipelines/analysis/day15_inside_out（30 天地圖挑戰 Day 15 Inside Out，scores/12_export_publish.py 輸出 day15_publish_r8.parquet）→ mini scripts/preprocess/build-mapchallenge-day15-pmtiles.py 切 PMTiles（v2：人類活動強度改用全部範圍格排名 human_pct_all）（z6–11，逐 zoom 稽核 55,453 格不丟）。本島 H3 r8（每格約 0.66 km²，陸域占格 ≥50%）。人類活動強度＝信令日夜人口密度（2020-11）、夜光（2025 NASA Black Marble）、建成地比例（土地覆蓋 2014–2026 混合，含 ESA WorldCover 2021；建物 Global Building Atlas）、OSM 車行道路密度（2026-06）四項百分位等權平均；森林棲地完整性＝樹冠（Meta×WRI）、林型（林業及自然保育署）與土地覆蓋組成的山區森林型棲地分數。兩者各取百分位，核心＝各自前 25%；四象限依兩種核心旗標分類；接觸帶＝到兩種核心格心距離都 ≤3 km。缺資料（水體或裸露地為主、衛星判讀不確定）標未涵蓋，不補 0。",
      note: "定案方法：taipei-gis-analytics docs/topic-research/day15_inside_out/METHODS.md。DISPLAY_ONLY（不入分析倉庫；pulse-data registry 登記為 mapchallenge_day15_inside_out）。生態分數衡量的是山區森林型棲地的完整程度，不是物種多樣性；低地與濕地幾乎不會得高分，雙低不代表沒有生態價值。人類活動強度百分位以全部本島格排名（每格都有值）；森林棲地完整性百分位以兩者都有值的格排名。建物資料 Global Building Atlas 為非商用授權。",
    },
    dataClass: "B",
    source: { kind: "pmtiles", sourceId: "mapchallenge-day15-quadrant", url: "./mapchallenge/day15_inside_out_r8_v2.pmtiles", sourceLayer: "day15_inside_out", minzoom: 6, maxzoom: 11 },
    legend: "mapchallengeDay15Quadrant",
    popup: "mapchallengeDay15Quadrant",
    params: { count: 2, kinds: ["slider", "toggle"] },
    description: "30 天地圖挑戰 Day 15 Inside Out（誰的首都？）：本島 H3 r8 網格（每格約 0.66 km²）依人類活動核心與森林棲地核心（各自前 25%）分成四象限：人高生低 8,590 km²、人低生高 8,648 km²、雙低 17,176 km²、雙高 0（兩種核心沒有重疊）；斜線＝未涵蓋 1,860 km²。洋紅外框＝接觸帶（到兩種核心格心距離都 ≤3 km），共 2,985 km²、占本島 8.2%，可切換顯示。兩項百分位的 Spearman 相關 −0.88。生態分數衡量的是山區森林型棲地的完整程度，不是物種多樣性；低地與濕地幾乎不會得高分。雙低不代表沒有生態價值。資料年份：人口 2020-11 電信信令、夜光 2025 NASA Black Marble、道路 OSM 2026-06、土地覆蓋 2014–2026 混合（含 ESA WorldCover 2021）、樹冠 Meta×WRI、林型 林業及自然保育署、建物 Global Building Atlas（非商用）。",
    topics: ["人類活動", "森林", "棲地", "接觸帶", "四象限", "網格", "30 天地圖挑戰"],
  },
  // ── 衛星植被擾動（實驗，模擬面板，站主限定，2026-12-09）：NASA OPERA DIST。前兩層瀏覽器直連 NASA GIBS 外部圖磚，
  //    不經我們的 DB／R2；站主限定只是 UI 鎖（圖磚本身是 NASA 公開網址）。
  operaDistAnnual: {
    key: "operaDistAnnual",
    country: "SIM", section: { theme: "衛星植被擾動（實驗）", group: "植被擾動 Vegetation Disturbance" },
    ...layerName({ zh: "年度植被擾動", alt: "Annual Vegetation Disturbance", qualifier: "NASA OPERA" }),
    expandable: true,
    color: OPERA_DIST_ANNUAL_COLOR,
    icon: Leaf,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "瀏覽器直連 NASA GIBS WMTS（epsg3857/best，OPERA_L3_DIST-ANN-HLS_Color_Index，GoogleMapsCompatible_Level12，z0–12）：date＝2023-01-01／2024-01-01／2025-01-01（＝該年總表）；圖磚是官方 DIST 狀態色表的調色盤 PNG，「無擾動」深灰用 raster-color 去背",
      note: "NASA OPERA DIST-ANN v1（HLS，30 m）；不分原因（崩塌、砍伐、火災、乾旱、農地收割都會出現）；雲多的地方偵測會延遲；不入我們的 DB／倉庫",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useOperaDistGibsLayer（annual）：raster source（opera-dist-annual-src，tiles 模板 {z}/{y}/{x}，maxzoom 12，宣告 512px 避免縮小時 mipmap 混色）＋ raster layer（raster-color 去背，插在第一個 symbol 下方）；切年份時 setTiles —— 非 OVERLAY_REGISTRY",
    },
    legend: "operaDistAnnual",
    popup: null,
    params: { count: 2, kinds: ["slider", "select"] },
    description: "站主限定實驗。NASA 衛星（Landsat＋Sentinel-2，30 m）判讀的年度植被擾動總表：紅＝已確認損失 ≥50%、黃＝<50%（進行中），灰階＝已結束或前一年開始。不分原因，崩塌、砍伐、火災、乾旱、農地收割都會出現；雲多的地方偵測會延遲，0.1 公頃以下的小崩塌常抓不到。",
    topics: ["衛星", "植被", "崩塌", "遙測", "NASA", "實驗", "OWNER_ONLY"],
  },
  operaDistAlert: {
    key: "operaDistAlert",
    country: "SIM", section: { theme: "衛星植被擾動（實驗）", group: "植被擾動 Vegetation Disturbance" },
    ...layerName({ zh: "每日植被擾動警報", alt: "Daily Vegetation Disturbance Alert", qualifier: "NASA OPERA" }),
    expandable: true,
    color: OPERA_DIST_ALERT_COLOR,
    icon: Satellite,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "瀏覽器直連 NASA GIBS WMTS（OPERA_L3_DIST-ALERT-HLS_Color_Index，GoogleMapsCompatible_Level12，z0–12）：date＝時間軸台北日期（HLS 在台灣上午過境，台北日＝UTC 日）；可用日期 2023-01-01 起、分段缺日與發布延遲寫在 operaDistTypes",
      note: "NASA OPERA DIST-ALERT v1（HLS，30 m）；只顯示當天衛星拍到的地方；不入我們的 DB／倉庫",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useOperaDistGibsLayer（alert）：raster source（opera-dist-alert-src，maxzoom 12，宣告 512px）＋ raster layer（raster-color 去背）；clock.subscribeDate 換日才 setTiles，超出範圍／缺日／未發布隱藏並在圖例標「這天沒有資料」—— 非 OVERLAY_REGISTRY",
    },
    legend: "operaDistAlert",
    popup: null,
    params: { count: 1, kinds: ["slider"] },
    description: "站主限定實驗。NASA 衛星逐日植被擾動警報，跟著時間軸日期換圖：只顯示當天衛星拍到的地方（其餘透明），依「首次偵測、暫定、已確認」與損失比例上色。不分原因；雲多的地方偵測會延遲，0.1 公頃以下的小崩塌常抓不到。",
    topics: ["衛星", "植被", "崩塌", "遙測", "NASA", "實驗", "OWNER_ONLY"],
  },
  operaDistEvents: {
    key: "operaDistEvents",
    country: "SIM", section: { theme: "衛星植被擾動（實驗）", group: "植被擾動 Vegetation Disturbance" },
    ...layerName({ zh: "全台植被擾動事件", alt: "Vegetation Disturbance Events", qualifier: "NASA OPERA" }),
    expandable: true,
    color: OPERA_DIST_EVENTS_COLOR,
    icon: Layers,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "opera_dist_vegetation", confidence: "HIGH" }],
      processing: "analytics hazards/opera_dist_vegetation：NASA OPERA DIST-ANN v1 2023–2025 年度總表（台灣圖幅）把同年相連、開始日期相近的已確認損失 30 m 格合成 483,137 個事件面（含 MultiPolygon）＋代表點檔（z4–12）；欄位 year／start_date／duration_days／max_loss_pct／mean_loss_pct／severity（≥50% high）／status（塊內過半格進行中＝ongoing）／area_ha／county／swcb_overlap",
      note: "不分原因：平地多為農作收割、翻耕與魚塭（臺南、屏東、嘉義、雲林、高雄面積最多）；雲延遲使開始日期可能晚於實際；東沙、南沙、釣魚臺未涵蓋。",
    },
    dataClass: "B",
    source: [
      { kind: "pmtiles", sourceId: "opera-dist-events", url: "./hazards/opera_dist_veg_events_tw_2023_2025.pmtiles", sourceLayer: "opera_dist_events", minzoom: 8, maxzoom: 14 },
      { kind: "pmtiles", sourceId: "opera-dist-events-points", url: "./hazards/opera_dist_veg_events_tw_2023_2025_points.pmtiles", sourceLayer: "opera_dist_events_points", minzoom: 4, maxzoom: 12 },
    ],
    legend: "operaDistEvents",
    popup: "operaDistEvents",
    params: { count: 9, kinds: ["select", "select", "select", "slider", "slider", "slider", "slider", "palette", "slider"] },
    description: "實驗圖層。NASA 衛星（Landsat＋Sentinel-2，30 m）判讀的全台植被減少事件 2023–2025 共 48 萬筆，可依年份、開始月份、最短持續天數與損失強度篩選（預設 2024 年、持續 30 天以上）。平地大多是農作變化，山區才多是崩塌、伐木或火災；不分原因，0.1 公頃以下的小崩塌常抓不到。",
    topics: ["衛星", "植被", "崩塌", "遙測", "NASA", "實驗"],
  },
  operaDistQuake: {
    key: "operaDistQuake",
    country: "SIM", section: { theme: "衛星植被擾動（實驗）", group: "植被擾動 Vegetation Disturbance" },
    ...layerName({ zh: "花蓮 0403 地震崩塌與恢復", alt: "Hualien 0403 Quake Landslides & Recovery" }),
    expandable: true,
    color: OPERA_DIST_QUAKE_COLOR,
    icon: Mountain,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "opera_dist_vegetation", confidence: "HIGH" }],
      processing: "analytics hazards/opera_dist_vegetation：T51QUG（花蓮）2024 年度總表已確認、開始日期 2024-04-03～06-02 的 3,096 塊（2,012.8 公頃）；植被覆蓋取 Sentinel-2 L2A 2024-02-14／2024-04-29／2026-11-05 塊內中位數，現在減地震前分已恢復／接近／部分／仍裸露，任一期雲遮過半為未知；另出三期太魯閣真彩影像 raster PMTiles（z9–14）",
      note: "植被覆蓋缺值時欄位不存在（tippecanoe 丟 null），popup 寫「雲遮未知」不當 0；與水保署 0403 判釋的面積重疊率約 53–58%（不是準確度）。",
    },
    dataClass: "B",
    source: [
      // 順序＝OVERLAY_REGISTRY：Sentinel-2 底圖 config 在 registry 前段，崩塌塊在 ATLAS_OVERLAYS
      {
        kind: "pmtiles", sourceId: "opera-dist-quake-s2", url: "./hazards/opera_dist_taroko_s2_after_20240429.pmtiles", minzoom: 9, maxzoom: 14,
        // 同一層的另兩期影像（影像選單 sourceUrlByParam 換檔）
        companionAssets: ["./hazards/opera_dist_taroko_s2_before_20240214.pmtiles", "./hazards/opera_dist_taroko_s2_now_20261105.pmtiles"],
      },
      { kind: "pmtiles", sourceId: "opera-dist-quake", url: "./hazards/opera_dist_hualien_0403_quake.pmtiles", sourceLayer: "opera_dist_quake", minzoom: 9, maxzoom: 15 },
    ],
    legend: "operaDistQuake",
    popup: "operaDistQuake",
    params: { count: 2, kinds: ["select", "slider"] },
    description: "實驗圖層。2024-04-03 花蓮地震後衛星判讀的崩塌塊 3,096 處，依現在（2026-11）比地震前少了多少植被分成已恢復、接近恢復、部分恢復、仍裸露與雲遮未知；底圖可切地震前、地震後、現在三期 Sentinel-2 影像（太魯閣一帶）。",
    topics: ["衛星", "植被", "崩塌", "地震", "花蓮", "太魯閣", "遙測", "實驗"],
  },
  mapchallengeDay21OsmRoads: {
    key: "mapchallengeDay21OsmRoads",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-21）：靜態 PMTiles，不在 GATED_LAYERS。年份由圖層自己的拉桿控制，
    // 不接長期時間條（時間條目前只支援 event 類；待支援 periodSnapshot 後再接），所以不寫 longTerm。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 21 開放街圖 OSM" },
    ...layerName({ zh: "道路畫進 OSM 的年份", alt: "When Roads Were Drawn into OSM" }),
    expandable: true,
    color: MAPCHALLENGE_DAY21_COLOR,
    icon: Spline,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["osm_full_history_ohsome", "osm_taiwan_roads_260905"],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 21 OSM：taipei-gis-analytics pipelines/analysis/mapchallenge_2026_day21_osm_road_growth（01–04）。ohsome API（HeiGIT）OpenStreetMap 完整歷史（2007-10-08～2026-07-27），臺北市、新北市、基隆市現況道路（motorway～service，不含停車場通道與車道）切成 ≤100 m 小段，每 10 m 取樣點；每年 1 月 1 日快照若 ≥60% 樣點在當時道路 15 m 內就算已存在，最早出現的快照 Y 年 → 年份 Y−1（2008-01-01 就有 → 2007＝2007 年以前，含；終點才出現 → 2026）。highway 由 Geofabrik 2026-06-22 快照補、路名先查 2026-09-05 再查 06-22 快照；同 way／同年／同等級的相連小段合併後切 PMTiles（z8–14；主幹與次要 z8 起、一般道路 z10 起、service 與其他 z12 起）。共 178,996 小段、約 13,670 km。",
      processingText: "用開放街圖的完整編輯歷史，回推臺北市、新北市、基隆市現有道路最早出現在圖上的年份，共約 13,670 公里。",
      note: "DISPLAY_ONLY（不入分析倉庫；pulse-data registry 登記為 mapchallenge_day21_osm）。年份＝畫進 OSM 的年份，不是道路開通年份。依位置判定：已刪除的路不顯示；路線重畫到新位置會被算成新畫；高架疊在舊平面道路上會繼承舊年份。早期（2007–2011）因單線後來拆成雙向，各年累計長度多算約 10–24%，2014 年以後差距在 ±2% 以內。",
    },
    dataClass: "B",
    source: { kind: "pmtiles", sourceId: "mapchallenge-day21-osm-roads", url: "./mapchallenge/day21_osm_road_years.pmtiles", sourceLayer: "day21_osm_road_years", minzoom: 8, maxzoom: 14 },
    legend: "mapchallengeDay21OsmRoads",
    popup: "mapchallengeDay21OsmRoads",
    params: { count: 4, kinds: ["multiSelect", "slider", "slider", "toggle"] },
    description: "30 天地圖挑戰 Day 21 OSM：雙北＋基隆的每段道路是哪一年第一次畫進 OpenStreetMap。顏色＝年份，深藍是 2007 年以前、越往紫紅橘黃越新；線寬分主幹、次要、一般道路三級。新增最多的是 2011 年（1,748 km）、2013 年（1,622 km）與 2010 年（1,420 km），2018 年起每年只剩 71–345 km。可用年份拉桿看到某年為止的路網，或只看當年新增的路；可依道路等級篩選。年份是畫進 OSM 的年份，不是道路開通年份；2007 代表 2007 年以前；資料到 2026-07-27；早期（2007–2011）因單線後來拆成雙向會略多算；已刪除的路不顯示；路線重畫到新位置會被算成新畫。點路段看年份、道路等級、路名與 OSM 連結。來源：© OpenStreetMap contributors（ODbL），歷史經 ohsome API（HeiGIT）。",
    topics: ["OpenStreetMap", "OSM", "道路", "路網", "編輯史", "雙北", "基隆", "30 天地圖挑戰"],
  },
  mapchallengeDay23TasteTerms: {
    key: "mapchallengeDay23TasteTerms",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-22）：靜態 GeoJSON（六角格彙總家數，無店名／地址／單店座標），不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 23 味覺 Taste" },
    ...layerName({ zh: "小吃店名分布", alt: "Snack Words in Shop Names" }),
    expandable: true,
    color: MAPCHALLENGE_DAY23_TERMS_COLOR,
    icon: UtensilsCrossed,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["tax_registry"],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 23 味覺：taipei-gis-analytics pipelines/analysis/mapchallenge_2026_day23_taste（01–03、04、10）。財政部稅籍登記 2026-08-16 快照，篩營業中且主要行業（行業代號第一碼）以 56 開頭（餐飲業）共 181,255 家，其中 179,672 家有座標；用店名關鍵字分類後彙總到 H3 六角格（res 6 約 36 km²、res 7 約 5.2 km²），點放在格心。24 個詞。第一批 12 個：牛肉湯、爌肉、火雞肉飯、飯湯、意麵（排除店名含「鍋燒」者）、鱔魚、肉燥飯、粄條／板條（兩種寫法合計）、肉圓、碗粿、甕（甕缸雞類）、活魚。第二批 12 個（由店名片段的縣市集中倍數自動找出、再人工挑選，無排除規則）：米干、綠豆湯、外省麵、現炒、大麵、蝦仁、虱目魚粥、切仔麵、春捲、塩水雞／鹽水雞（兩種寫法合計）、燉品、扁食。不設最低家數。輸出只有詞、家數、格網級別與格 id。",
      processingText: "取財政部稅籍登記中營業中的餐飲業，依店名關鍵字分出 24 個詞，彙總各六角形網格的家數。",
      note: "DISPLAY_ONLY（不入分析倉庫；pulse-data registry 登記為 mapchallenge_day23_taste）。只計店名含該詞的登記餐飲店；攤販與店名未寫品項者不在內；不代表口味偏好。圓點是六角格中心，不是店家位置；稅籍表含獨資行號地址，公開檔不含店名、地址、統編與單店座標。約 0.9% 的店沒有座標，不在圖上。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day23-taste-terms", url: "./mapchallenge/day23_taste_terms_v2.geojson" },
    legend: "mapchallengeDay23TasteTerms",
    popup: "mapchallengeDay23TasteTerms",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "30 天地圖挑戰 Day 23 味覺：登記餐飲店的店名裡含某個小吃詞的家數。資料是財政部稅籍登記（2026-08-16）營業中、主要行業為餐飲業的 181,255 家，彙總到 H3 六角格、畫在格心。選單可選 24 個詞：牛肉湯、爌肉、火雞肉飯、飯湯、意麵、鱔魚、肉燥飯、粄條／板條、肉圓、碗粿、甕（甕缸雞類）、活魚、米干、綠豆湯、外省麵、現炒、大麵、蝦仁、虱目魚粥、切仔麵、春捲、塩水雞／鹽水雞、燉品、扁食；每個詞一個顏色。圓面積正比於該格家數，只有 1–2 家也照畫；縮小時每格約 36 平方公里，放大後換成約 5.2 平方公里的小格。點圓點看該詞、該格家數與資料日期。只計店名含該詞的登記餐飲店；攤販與店名未寫品項者不在內；不代表口味偏好。圓點是格子中心，不是店家位置，不顯示店名與地址。來源：財政部財政資訊中心全國營業（稅籍）登記資料（政府資料開放授權條款第 1 版）。",
    topics: ["味覺", "小吃", "店名", "餐飲", "稅籍登記", "30 天地圖挑戰"],
  },
  mapchallengeDay23TasteVariants: {
    key: "mapchallengeDay23TasteVariants",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-22）：靜態 GeoJSON（六角格彙總家數，無店名／地址／單店座標），不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 23 味覺 Taste" },
    ...layerName({ zh: "同物異字", alt: "Same Dish, Different Characters" }),
    expandable: true,
    color: MAPCHALLENGE_DAY23_VARIANTS_COLOR,
    icon: Languages,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["tax_registry"],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 23 味覺：taipei-gis-analytics pipelines/analysis/mapchallenge_2026_day23_taste（01–03）。財政部稅籍登記 2026-08-16 快照，篩營業中且主要行業（行業代號第一碼）以 56 開頭（餐飲業）共 181,255 家，其中 179,672 家有座標；用店名關鍵字分類後彙總到 H3 六角格（res 6 約 36 km²、res 7 約 5.2 km²），點放在格心。三組寫法：魯肉飯／滷肉飯／肉燥飯、粄條／板條（粿條全台只有 1 家，不列）、爌肉／焢肉／控肉。同組內各寫法各自比對、不互斥（店名同時含兩種寫法會各算一次）。每個（組 × 寫法 × 格）一點，並帶同格同組各寫法的家數。不設最低家數。",
      processingText: "取財政部稅籍登記中營業中的餐飲業，比對三組同一道菜的不同寫法（例如魯肉飯與滷肉飯），彙總各六角形網格的家數。",
      note: "DISPLAY_ONLY（不入分析倉庫；pulse-data registry 登記為 mapchallenge_day23_taste）。只計店名含該詞的登記餐飲店；攤販與店名未寫品項者不在內；不代表口味偏好。圓點是六角格中心，不是店家位置；同一格有多種寫法時圓點疊在同一個格心。公開檔不含店名、地址、統編與單店座標。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day23-taste-variants", url: "./mapchallenge/day23_taste_variants.geojson" },
    legend: "mapchallengeDay23TasteVariants",
    popup: "mapchallengeDay23TasteVariants",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "30 天地圖挑戰 Day 23 味覺：同一種食物在登記餐飲店店名裡的不同寫法。資料是財政部稅籍登記（2026-08-16）營業中、主要行業為餐飲業的 181,255 家，彙總到 H3 六角格、畫在格心。選單可選三組：魯肉飯／滷肉飯／肉燥飯、粄條／板條、爌肉／焢肉／控肉；同組內每種寫法一個顏色、同時顯示，圓面積正比於該格用這種寫法的家數，只有 1–2 家也照畫。縮小時每格約 36 平方公里，放大後換成約 5.2 平方公里的小格。點圓點看該格各寫法的家數與資料日期。只計店名含該詞的登記餐飲店；攤販與店名未寫品項者不在內；不代表口味偏好。店名同時含兩種寫法會各算一次；圓點是格子中心，不是店家位置，不顯示店名與地址。來源：財政部財政資訊中心全國營業（稅籍）登記資料（政府資料開放授權條款第 1 版）。",
    topics: ["味覺", "小吃", "店名", "用字", "寫法", "餐飲", "稅籍登記", "30 天地圖挑戰"],
  },
  mapchallengeDay23TastePlaces: {
    key: "mapchallengeDay23TastePlaces",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-23）：靜態 GeoJSON（六角格彙總家數＋原產地代表點＋弧線，無店名／地址／單店座標），不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 23 味覺 Taste" },
    ...layerName({ zh: "店名裡的地名", alt: "Place Names in Shop Names" }),
    expandable: true,
    color: MAPCHALLENGE_DAY23_PLACES_COLOR,
    icon: Signpost,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["tax_registry"],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 23 味覺第二批：taipei-gis-analytics pipelines/analysis/mapchallenge_2026_day23_taste（04、10）。財政部稅籍登記 2026-08-16 快照，篩營業中且主要行業（行業代號第一碼）以 56 開頭（餐飲業）共 181,255 家；店名同時含地名與品項的店算一個招牌，共 8 個：池上＋飯包／便當、嘉義＋雞肉飯、臺南（含「台南」）＋虱目魚、岡山＋羊肉、彰化＋肉圓、東石／布袋＋蚵、北港＋任何品項、美濃＋粄條（含「板條」）。只留登記縣市在原產縣市以外的店（原產縣市依序為臺東縣、嘉義市與嘉義縣、臺南市、高雄市、彰化縣、嘉義市與嘉義縣、雲林縣、高雄市），彙總到 H3 六角格（res 6 約 36 km²、res 7 約 5.2 km²），點放在格心；另輸出每個招牌的原產地代表點，以及原產地到每個格心的二次貝茲弧線（帶該格家數）。不設最低家數。輸出只有招牌 id、家數、格網級別與格 id。",
      processingText: "取財政部稅籍登記中營業中的餐飲業，找出店名同時有地名與品項的 8 種招牌（例如池上便當、嘉義雞肉飯），只算開在原產縣市以外的店，彙總各六角形網格的家數並連回原產地。",
      note: "DISPLAY_ONLY（不入分析倉庫；pulse-data registry 登記為 mapchallenge_day23_taste）。只計店名同時含地名與品項、且登記在原產縣市以外的登記餐飲店；攤販不在內。弧線只是把店名裡的地名和店的所在格連起來，不代表人或貨的移動；店名寫地名不代表店主或食材來自該地。圓點是六角格中心，不是店家位置；公開檔不含店名、地址、統編與單店座標。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day23-taste-places", url: "./mapchallenge/day23_taste_places.geojson" },
    legend: "mapchallengeDay23TastePlaces",
    popup: "mapchallengeDay23TastePlaces",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "30 天地圖挑戰 Day 23 味覺：店名裡掛著地名的登記餐飲店開在哪裡。資料是財政部稅籍登記（2026-08-16）營業中、主要行業為餐飲業的 181,255 家。選單可選 8 個招牌：池上＋飯包／便當、嘉義＋雞肉飯、臺南＋虱目魚、岡山＋羊肉、彰化＋肉圓、東石／布袋＋蚵、北港＋任何品項、美濃＋粄條；店名要同時含地名與品項才算（北港不限品項）。圖上只畫登記在原產縣市以外的店，彙總到 H3 六角格、畫在格心：一個空心圈標出店名裡那個地名的位置，發光圓點是外縣市有這個招牌的格子（圓面積正比於該格家數，只有 1–2 家也照畫），弧線把地名和每個格子連起來、線越粗該格家數越多。縮小時每格約 36 平方公里，放大後換成約 5.2 平方公里的小格。點圓點看招牌、該格家數與資料日期。弧線只是把店名裡的地名和店的所在格連起來，不代表人或貨的移動。圓點是格子中心，不是店家位置，不顯示店名與地址。來源：財政部財政資訊中心全國營業（稅籍）登記資料（政府資料開放授權條款第 1 版）。",
    topics: ["味覺", "小吃", "店名", "地名", "招牌", "餐飲", "稅籍登記", "30 天地圖挑戰"],
  },
  mapchallengeDay23TasteForeign: {
    key: "mapchallengeDay23TasteForeign",
    // 30 天地圖挑戰（模擬面板，公開，2026-11-23）：靜態 GeoJSON（六角格彙總家數，無店名／地址／單店座標），不在 GATED_LAYERS。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 23 味覺 Taste" },
    ...layerName({ zh: "外來料理店名", alt: "Foreign Cuisine Words in Shop Names" }),
    expandable: true,
    color: MAPCHALLENGE_DAY23_FOREIGN_COLOR,
    icon: Milestone,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromDatasets: ["tax_registry"],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 23 味覺第二批：taipei-gis-analytics pipelines/analysis/mapchallenge_2026_day23_taste（04、10）。財政部稅籍登記 2026-08-16 快照，篩營業中且主要行業（行業代號第一碼）以 56 開頭（餐飲業）共 181,255 家；店名含某組任一用詞就算該組（同一家在同一組只算一次，可同時屬於多組），九組用詞：越南（越南、越式、河粉、越娘、西貢、河內）、泰（泰式、泰國、打拋、泰味、曼谷、清邁、月亮蝦）、印尼（印尼、爪哇、峇里、巴東）、雲南／滇緬（雲南、滇、米干、緬甸、擺夷、傣）、日（拉麵、壽司、丼、居酒屋、日式、日本料理、燒鳥、串燒、壽喜、天婦羅、烏龍麵、蕎麥）、韓（韓式、韓國、石鍋拌飯、泡菜鍋、韓食、首爾、釜山）、港（港式、茶餐廳、燒臘、香港、廣東粥、飲茶）、義（義式、義大利、披薩、比薩、義麵）、美（美式、漢堡、熱狗）。彙總到 H3 六角格（res 6 約 36 km²、res 7 約 5.2 km²），點放在格心。不設最低家數。輸出只有組 id、家數、格網級別與格 id。",
      processingText: "取財政部稅籍登記中營業中的餐飲業，依店名用詞分成越南、泰、印尼、雲南滇緬、日、韓、港、義、美九組，彙總各六角形網格的家數。",
      note: "DISPLAY_ONLY（不入分析倉庫；pulse-data registry 登記為 mapchallenge_day23_taste）。只計店名含這些用詞的登記餐飲店；攤販與店名沒寫的不在內。用詞是人工挑的，會漏收也會誤收；「美」1,485 家中 1,226 家（83%）店名含「漢堡」，「港」1,342 家中 702 家（52%）含「燒臘」。不代表店主國籍，也不代表口味偏好。各組圓的半徑係數不同，不同組之間不能用圓的大小互比。圓點是六角格中心，不是店家位置；公開檔不含店名、地址、統編與單店座標。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day23-taste-foreign", url: "./mapchallenge/day23_taste_foreign.geojson" },
    legend: "mapchallengeDay23TasteForeign",
    popup: "mapchallengeDay23TasteForeign",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "30 天地圖挑戰 Day 23 味覺：登記餐飲店的店名裡含外來料理用詞的家數。資料是財政部稅籍登記（2026-08-16）營業中、主要行業為餐飲業的 181,255 家，彙總到 H3 六角格、畫在格心。選單可選九組：越南、泰、印尼、雲南／滇緬、日、韓、港、義、美；每組有一串比對用詞（例：越南＝越南、越式、河粉、越娘、西貢、河內），店名含任一個就算，圖例與說明框會列出該組全部用詞。「美」這組約八成是店名含「漢堡」的店，「港」這組約一半是含「燒臘」的店。圓面積正比於該格家數，只有 1–2 家也照畫；家數多的組整體畫得比較小，不同組之間不能用圓的大小互比。縮小時每格約 36 平方公里，放大後換成約 5.2 平方公里的小格。點圓點看該組、該格家數與資料日期。只計店名含這些用詞的登記餐飲店；攤販與店名沒寫的不在內；不代表店主國籍，也不代表口味偏好。圓點是格子中心，不是店家位置，不顯示店名與地址。來源：財政部財政資訊中心全國營業（稅籍）登記資料（政府資料開放授權條款第 1 版）。",
    topics: ["味覺", "外來料理", "異國料理", "店名", "餐飲", "稅籍登記", "30 天地圖挑戰"],
  },

  mapchallengeDay23TasteKr: {
    key: "mapchallengeDay23TasteKr",
    // 30 天地圖挑戰 Day 23 第三批（模擬面板，公開，2026-11-23）：靜態 GeoJSON（六角格彙總家數，無店名／地址／單店座標），不在 GATED_LAYERS。資料只涵蓋南韓，開圖層不自動移動鏡頭；範圍登記在 layerCoverage.ts，視野提示卡給「前往」按鈕。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 23 味覺 Taste" },
    ...layerName({ zh: "南韓店名裡的味道", alt: "Tastes in Korean restaurant names" }),
    expandable: true,
    color: MAPCHALLENGE_DAY23_INTL_COLOR,
    icon: UtensilsCrossed,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 23 味覺第三批：taipei-gis-analytics pipelines/analysis/mapchallenge_2026_day23_taste/intl/kr（規格 docs/topic-research/mapchallenge_2026_day23_taste/intl/layer-spec.md）。來源：小商工人市場振興公團（소상공인시장진흥공단）「상가(상권)정보」，公共資料入口 data.go.kr（https://www.data.go.kr/data/15083033/fileData.do），基準日 2026-09-30（每季更新）；授權原文「이용허락범위 제한 없음」（利用許可範圍：無限制，2026-11-22 讀自該資料頁）。母體是業種大分類「음식」（餐飲，含咖啡店、酒館、員工餐廳）815,570 家，店名與座標皆 100%。店名含某個詞就算（），彙總到 H3 六角格（res 6 約 36 km²、res 7 約 5.2 km²），點放在格心。不設最低家數。輸出只有詞代碼、家數、格網級別與格 id。限制：只計店名含該詞的店，不代表口味偏好；分母含咖啡店與酒館；2026 年起光州與全南合併，行政區是 16 個市道。出處標示：資料：小商工人市場振興公團「商街（商圈）資訊」（2026-09-30），公共資料入口 data.go.kr；授權「이용허락범위 제한 없음」（利用許可範圍：無限制）。",
      processingText: "取南韓小商工人市場振興公團的商圈資訊中所有餐飲店，依店名是否含特定詞彙總各六角形網格的家數。",
      note: "DISPLAY_ONLY（不入分析倉庫；pulse-data registry 登記為 mapchallenge_day23_taste_kr）。只計店名含該詞的店；不代表口味偏好。分母含咖啡店與酒館；2026 年起光州與全南合併，行政區是 16 個市道。三國來源性質不同，家數不可跨國比較；各詞、大格與小格的圓半徑係數都不同，不同詞、不同國家、不同縮放之間不能用圓的大小互比。圓點是六角格中心，不是店家位置；公開檔不含店名、地址與單店座標。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day23-taste-kr", url: "./mapchallenge/day23_taste_terms_kr.geojson" },
    legend: "mapchallengeDay23TasteKr",
    popup: "mapchallengeDay23TasteKr",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "30 天地圖挑戰 Day 23 味覺：南韓的店名裡含某個料理詞的店家數。資料只涵蓋南韓，要把地圖移到南韓才看得到圓點。資料是小商工人市場振興公團「商街（商圈）資訊」（基準日 2026-09-30）業種大分類「음식」（餐飲，含咖啡店、酒館、員工餐廳）的 815,570 家，彙總到 H3 六角格、畫在格心。選單可選：。圓面積正比於該格家數，只有 1–2 家也照畫；家數多的詞整體畫得比較小，大格與小格的比例也不同，不同詞、不同國家、不同縮放之間不能用圓的大小互比。縮小時每格約 36 平方公里，放大後換成約 5.2 平方公里的小格。點圓點看該詞、該格家數與資料日期。只計店名含該詞的店；不代表口味偏好。分母含咖啡店與酒館；2026 年起光州與全南合併，行政區是 16 個市道。圓點是格子中心，不是店家位置，不顯示店名與地址。來源：資料：小商工人市場振興公團「商街（商圈）資訊」（2026-09-30），公共資料入口 data.go.kr；授權「이용허락범위 제한 없음」（利用許可範圍：無限制）。",
    topics: ["味覺", "店名", "餐飲", "南韓", "韓國", "30 天地圖挑戰"],
  },

  mapchallengeDay23TasteGb: {
    key: "mapchallengeDay23TasteGb",
    // 30 天地圖挑戰 Day 23 第三批（模擬面板，公開，2026-11-23）：靜態 GeoJSON（六角格彙總家數，無店名／地址／單店座標），不在 GATED_LAYERS。資料只涵蓋英國，開圖層不自動移動鏡頭；範圍登記在 layerCoverage.ts，視野提示卡給「前往」按鈕。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 23 味覺 Taste" },
    ...layerName({ zh: "英國店名裡的味道", alt: "Tastes in UK food business names" }),
    expandable: true,
    color: MAPCHALLENGE_DAY23_INTL_COLOR,
    icon: UtensilsCrossed,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 23 味覺第三批：taipei-gis-analytics pipelines/analysis/mapchallenge_2026_day23_taste/intl/gb（規格 docs/topic-research/mapchallenge_2026_day23_taste/intl/layer-spec.md）。來源：Food Standards Agency（英國食品標準局）Food Hygiene Rating Scheme（FHRS；蘇格蘭為 FHIS）開放資料 API（https://ratings.food.gov.uk/open-data；API https://api.ratings.food.gov.uk/），API 擷取日 2026-11-22（最新評級日 2026-11-20；來源每日更新）；授權原文「Use of proprietary food hygiene ratings information and services is subject to the terms of the Open Government Licence (OGL).」（2026-11-23 讀自 https://ratings.food.gov.uk/terms-and-conditions）。母體是業態 Restaurant/Cafe/Canteen、Takeaway/sandwich shop、Pub/bar/nightclub 共 254,817 家，店名 100%，226,649 家有座標（88.9%）。資產檔另含 oatcake（17 家），不放進選單、不畫。店名含某個詞就算（fisheries（炸魚薯條店（約克夏叫法））、chippy（炸魚薯條店（口語））、fish bar（炸魚薯條店）、balti（巴蒂咖哩）、pasty（康瓦爾餡餅）、cob（麵包捲（東密德蘭叫法））、butty（三明治（西北英格蘭叫法））、pie & mash（派與薯泥）、jerk（牙買加烤肉）），彙總到 H3 六角格（res 5 約 253 km²、res 7 約 5.2 km²），點放在格心。不設最低家數。輸出只有詞代碼、家數、格網級別與格 id。限制：只計店名含該詞的店，不代表口味偏好；約 11% 的店 API 沒給座標，不在地圖上；分母含酒館。出處標示：Contains Food Standards Agency data (Food Hygiene Rating Scheme), licensed under the Open Government Licence v3.0. © Crown copyright",
      processingText: "取英國食品標準局食品衛生評級中的餐廳、外帶店與酒館，依店名是否含特定詞彙總各六角形網格的家數；約 11% 的店沒有座標，不在圖上。",
      note: "DISPLAY_ONLY（不入分析倉庫；pulse-data registry 登記為 mapchallenge_day23_taste_gb）。只計店名含該詞的店；不代表口味偏好。約 11% 的店 API 沒給座標，不在地圖上；分母含酒館。三國來源性質不同，家數不可跨國比較；各詞、大格與小格的圓半徑係數都不同，不同詞、不同國家、不同縮放之間不能用圓的大小互比。圓點是六角格中心，不是店家位置；公開檔不含店名、地址與單店座標。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day23-taste-gb", url: "./mapchallenge/day23_taste_terms_gb.geojson" },
    legend: "mapchallengeDay23TasteGb",
    popup: "mapchallengeDay23TasteGb",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "30 天地圖挑戰 Day 23 味覺：英國的店名裡含某個料理詞的店家數。資料只涵蓋英國，要把地圖移到英國才看得到圓點。資料是英國食品標準局 Food Hygiene Rating Scheme 開放資料（API 擷取日 2026-11-22）業態為 Restaurant/Cafe/Canteen、Takeaway/sandwich shop、Pub/bar/nightclub 的 254,817 家，其中 226,649 家有座標，彙總到 H3 六角格、畫在格心。選單可選：fisheries（炸魚薯條店（約克夏叫法））、chippy（炸魚薯條店（口語））、fish bar（炸魚薯條店）、balti（巴蒂咖哩）、pasty（康瓦爾餡餅）、cob（麵包捲（東密德蘭叫法））、butty（三明治（西北英格蘭叫法））、pie & mash（派與薯泥）、jerk（牙買加烤肉）。圓面積正比於該格家數，只有 1–2 家也照畫；家數多的詞整體畫得比較小，大格與小格的比例也不同，不同詞、不同國家、不同縮放之間不能用圓的大小互比。縮小時每格約 253 平方公里，放大後換成約 5.2 平方公里的小格。點圓點看該詞、該格家數與資料日期。只計店名含該詞的店；不代表口味偏好。約 11% 的店 API 沒給座標，不在地圖上；分母含酒館。圓點是格子中心，不是店家位置，不顯示店名與地址。來源：Contains Food Standards Agency data (Food Hygiene Rating Scheme), licensed under the Open Government Licence v3.0. © Crown copyright",
    topics: ["味覺", "店名", "餐飲", "英國", "30 天地圖挑戰"],
  },

  mapchallengeDay23TasteJp: {
    key: "mapchallengeDay23TasteJp",
    // 30 天地圖挑戰 Day 23 第三批（模擬面板，公開，2026-11-23）：靜態 GeoJSON（六角格彙總家數，無店名／地址／單店座標），不在 GATED_LAYERS。資料只涵蓋日本，開圖層不自動移動鏡頭；範圍登記在 layerCoverage.ts，視野提示卡給「前往」按鈕。
    country: "SIM", section: { theme: "30 天地圖挑戰", group: "Day 23 味覺 Taste" },
    ...layerName({ zh: "日本店名裡的味道（OSM）", alt: "Tastes in Japanese restaurant names (OSM)" }),
    expandable: true,
    color: MAPCHALLENGE_DAY23_INTL_COLOR,
    icon: UtensilsCrossed,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivationType: "custom",
      processing: "30 天地圖挑戰 Day 23 味覺第三批：taipei-gis-analytics pipelines/analysis/mapchallenge_2026_day23_taste/intl/jp（規格 docs/topic-research/mapchallenge_2026_day23_taste/intl/layer-spec.md）。來源：OpenStreetMap（經 Overpass API，https://overpass-api.de/api/interpreter；https://www.openstreetmap.org/copyright），Overpass 擷取日 2026-11-22；授權原文「The data included in this document is from www.openstreetmap.org. The data is made available under ODbL.」；© OpenStreetMap contributors（ODbL）。母體是 amenity＝restaurant／fast_food／cafe／food_court／pub／bar、落在 47 都道府縣內的 204,709 處，95% 有店名。店名含某個詞就算（うどん（烏龍麵）、お好み焼（御好燒（大阪燒／廣島燒））、たこ焼（章魚燒）、そば（蕎麥麵）、牛たん（牛舌）、ジンギスカン（成吉思汗烤羊肉）、もつ鍋（牛腸鍋）、もんじゃ（文字燒）），彙總到 H3 六角格（res 5 約 253 km²、res 7 約 5.2 km²），點放在格心。不設最低家數。輸出只有詞代碼、家數、格網級別與格 id。限制：只計店名含該詞的店，不代表口味偏好；OSM 為志願者繪製，非全國名冊，都會區與觀光地收錄較完整，數字不宜與其他國家並列。出處標示：© OpenStreetMap contributors（ODbL）。",
      processingText: "取開放街圖日本 47 都道府縣的餐飲店，依店名是否含特定詞彙總各六角形網格的家數；開放街圖由志願者繪製，不是全國名冊。",
      note: "DISPLAY_ONLY（不入分析倉庫；pulse-data registry 登記為 mapchallenge_day23_taste_jp）。只計店名含該詞的店；不代表口味偏好。OSM 為志願者繪製，非全國名冊，都會區與觀光地收錄較完整，數字不宜與其他國家並列。三國來源性質不同，家數不可跨國比較；各詞、大格與小格的圓半徑係數都不同，不同詞、不同國家、不同縮放之間不能用圓的大小互比。圓點是六角格中心，不是店家位置；公開檔不含店名、地址與單店座標。",
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "mapchallenge-day23-taste-jp", url: "./mapchallenge/day23_taste_terms_jp.geojson" },
    legend: "mapchallengeDay23TasteJp",
    popup: "mapchallengeDay23TasteJp",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "30 天地圖挑戰 Day 23 味覺：日本的店名裡含某個料理詞的店家數。資料只涵蓋日本，要把地圖移到日本才看得到圓點。資料是 OpenStreetMap（Overpass 擷取日 2026-11-22）的餐廳、速食、咖啡店、美食街、酒館與酒吧，落在 47 都道府縣內的 204,709 處，彙總到 H3 六角格、畫在格心。選單可選：うどん（烏龍麵）、お好み焼（御好燒（大阪燒／廣島燒））、たこ焼（章魚燒）、そば（蕎麥麵）、牛たん（牛舌）、ジンギスカン（成吉思汗烤羊肉）、もつ鍋（牛腸鍋）、もんじゃ（文字燒）。圓面積正比於該格家數，只有 1–2 家也照畫；家數多的詞整體畫得比較小，大格與小格的比例也不同，不同詞、不同國家、不同縮放之間不能用圓的大小互比。縮小時每格約 253 平方公里，放大後換成約 5.2 平方公里的小格。點圓點看該詞、該格家數與資料日期。只計店名含該詞的店；不代表口味偏好。OSM 為志願者繪製，非全國名冊，都會區與觀光地收錄較完整，數字不宜與其他國家並列。圓點是格子中心，不是店家位置，不顯示店名與地址。來源：© OpenStreetMap contributors（ODbL）。",
    topics: ["味覺", "店名", "餐飲", "日本", "OpenStreetMap", "OSM", "30 天地圖挑戰"],
  },

  roadCongestion: {
    key: "roadCongestion",
    country: "TW", section: { theme: "交通 Move", group: "即時監控" },
    ...layerName({ zh: "省道路況", alt: "Provincial", qualifier: "v1" }),
    expandable: true,
    color: "#fb923c",
    icon: AlertTriangle,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "road_congestion", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useRoadCongestionLayer 自建 PmTilesSource `road-congestion`（無 OVERLAY_REGISTRY entry）：幾何是靜態 ./road/road_congestion_highway.pmtiles（source-layer road_congestion_highway，promoteId = section_uid），染色走 Mapbox feature-state —— 全站首個「PMTiles 幾何 + feature-state」圖層，不每 tick 重建 GeoJSON。⚠️ 目錄 /road/ 只有這一個檔在用。",
      staticAssets: ["./road/road_congestion_highway.pmtiles"],
    },
    legend: "roadCongestion",
    // layer id `road-congestion-hit` 是**刻意加的透明加寬命中層**（四鐵則③：細線點擊
    // 命中率極差），GIS_LAYERS 收的就是它 —— 不是渲染層。
    popup: "roadCongestion",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "省道即時路況（交通部 TDX，以 5 分鐘為一段，依車速上色）",
    topics: ["交通", "即時", "壅塞", "省道"],
  },

  roadEvents: {
    key: "roadEvents",
    country: "TW", section: { theme: "交通 Move", group: "即時監控" },
    ...layerName({ zh: "即時路況", alt: "Road Events" }),
    expandable: true,
    color: "#ef4444",
    icon: AlertTriangle,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "road_event", confidence: "HIGH" }],
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useRoadEventsLayer 自建 source ＋ fill/line/circle 三個 layer（無 OVERLAY_REGISTRY entry，混合幾何）：roadEventsLoader 一次載一整天事件（LRU 7 天），依 timeStore 過濾 start_ts ≤ now < end_ts 的 active 事件。無靜態檔要部署。",
    },
    legend: "roadEvents",
    // ⚠️ 本主題唯一的 key ≠ layerType：roadEvents → "roadEvent"（去複數 s）
    popup: "roadEvent",
    params: { count: 2, kinds: ["multiSelect", "slider"] },
    description: "TDX 即時路況事件（事故／施工／壅塞／活動／災害分色，混合幾何）",
    topics: ["交通", "即時", "事件"],
  },

  roadExcavation: {
    key: "roadExcavation",
    country: "TW", section: { theme: "交通 Move", group: "即時監控" },
    ...layerName({ zh: "道路挖掘施工", alt: "Road Excavation Works" }),
    expandable: true,
    color: "#ffa41b",
    icon: Construction,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "road_excavation", confidence: "HIGH" }],
      processing: "data-collectors 收集各機關道路挖掘（掘路）許可 → gis-platform 正規化成「期間版本」（first_seen／last_seen，同日重疊的版本都回傳）→ 公開 RPC get_road_excavation_day（mig 585）。",
      note: "許可型資料：核准期間、管線種類、申請單位與施工範圍面，不是現場通報。市區道路只涵蓋臺北、新北、臺中、屏東、高雄；其他縣市只有省道（公路局）。桃園、臺南、嘉義市等縣市的市區道路未涵蓋。北市只列當天施工，新北與臺中含整段核准期間，縣市間密度不可直接比較。",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useRoadExcavationLayer 自建 source（完整幾何）＋代表點 source（由 ax／ay 在記憶體產生，z7 全國視角用）：roadExcavationLoader 一次載一天（跨日才打 RPC，LRU 7 天），依 t0／t1 用 Mapbox filter 過濾時間點。無靜態檔要部署。",
    },
    legend: "roadExcavation",
    popup: "roadExcavation",
    params: { count: 5, kinds: ["slider", "slider", "multiSelect", "multiSelect", "multiSelect"] },
    description: "道路挖掘施工（許可型）：各機關核准的挖掘期間、管線種類（電力／自來水／電信／瓦斯／污水…）、申請單位與施工範圍面，可回看 7 天。與「即時路況」（TDX 通報型：事故／施工／壅塞）不同，本層涵蓋市區道路（臺北、新北、臺中、屏東、高雄；其餘縣市只有省道）。",
    topics: ["交通", "道路", "施工", "挖掘", "管線"],
  },

  // 警廣即時路況（owner-only RPC get_pbs_road_events_live；gis-platform mig 555 登記 gated_layers）
  pbsRoadEventsLive: {
    key: "pbsRoadEventsLive",
    country: "TW", section: { theme: "交通 Move", group: "即時監控" },
    ...layerName({ zh: "警廣即時路況", alt: "PBS Road Reports" }),
    expandable: true,
    color: "#facc15",
    icon: Radio,
    upstream: {
      status: "catalog_missing",
      datasets: [],
      processing: "data-collectors external/fire119_vm（HiCloud VM，每 5 分鐘）：警廣路況 rtr.pbs.gov.tw（data.gov.tw 15221）寫 Supabase live.pbs_road_events（mig 555，保留 14 天、S3 正本每日打包）；狀態由說明文字推得（含「排除」＝已排除、「處理中」＝處理中）。前端只經 owner-only RPC 讀取。",
      note: "站主限定。座標精度不一（約 2.6% 只到約 1 公里），無座標的不上圖；說明不一定會更新，「通報」不代表仍在進行。不進 embed／分析倉庫／MCP。",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "usePbsRoadEventsLiveLayer 自建 geojson source＋circle：開著時每分鐘重抓 get_pbs_road_events_live，不接時間軸。無靜態檔要部署。",
    },
    legend: "pbsRoadEventsLive",
    popup: "pbsRoadEventsLive",
    params: { count: 3, kinds: ["slider", "slider", "select"] },
    description: "站主限定。警廣即時路況（每分鐘重抓）：事故黃、其他灰，已排除變灰。",
    topics: ["交通", "即時", "警廣", "事故", "OWNER_ONLY"],
  },

  // ── 台灣圖層延伸 B8（2026-11-22）：R2 即時快照（collector 寫 live/tw/…，前端定期重抓，不經 Supabase）──
  dengueClusters: {
    key: "dengueClusters",
    country: "TW", section: { theme: "醫療 Medical", group: "即時 Emergency" },
    ...layerName({ zh: "登革熱聚集區", alt: "Dengue Clusters" }),
    expandable: true,
    color: "#ef4444",
    icon: Biohazard,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "poi.dengue_cluster_daily", confidence: "HIGH" }],
      processing: "data-collectors external/tw_live_snapshots_vm（HiCloud VM，每日 15:13）：疾管署 od.cdc.gov.tw/eic/DengueCluster/ 22 縣市檔＋_all（data.gov.tw 179291）→ 正規化、_all 與縣市聯集比對 → R2 live/tw/dengue_cluster/latest.geojson＋status.json；S3 cdc_dengue_cluster/archives/ 是唯一歷史（來源只給近兩週）。",
      note: "一級發布區面（村里內的小區），不是病例住址；非流行季整天 0 筆屬正常。來源說明寫病例數 ≥2，但歷史快照有 1 例的，照實顯示。",
    },
    dataClass: "D",
    source: { kind: "custom", note: "useDengueClusterLayer（hooks/useTwLiveSnapshotLayer.ts）：開著時每 30 分鐘重抓 R2 live/tw/dengue_cluster/latest.geojson → geojson source＋fill／line，z12 以前另畫中心空心圈（面太小）。無靜態檔要部署。" },
    legend: "dengueClusters",
    popup: "dengueCluster",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "疾管署近兩週本土登革熱病例聚集區（每日更新）：一級發布區面、紅色外框；沒有聚集區時圖例會寫明。",
    topics: ["醫療", "傳染病", "登革熱", "即時", "疾管署"],
  },
  navNotices: {
    key: "navNotices",
    country: "TW", section: { theme: "海洋 Marine", group: "航行安全 Navigation Safety" },
    ...layerName({ zh: "航船布告", alt: "Navigational Notices" }),
    expandable: true,
    color: "#f59e0b",
    icon: Anchor,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "marine.motcmpb_nav_notices", confidence: "HIGH" }],
      processing: "data-collectors external/tw_live_snapshots_vm（HiCloud VM，每小時 :27）：航港局 aton.motcmpb.gov.tw 航船布告（data.gov.tw 179037）→ 合併重複列、時段兩欄對調修正、Circle／Sector 依中心與半徑推算成面、info 遮蔽電話與承辦人姓名 → R2 live/tw/nav_notices/latest.geojson＋status.json（內容變才重寫）；S3 motcmpb_nav_notices/archives/。",
      note: "來源只列有效中的布告，前端仍依 start_at／end_at 再濾一次；約 700 則沒有幾何不上圖。「永久」類常是多年前未下架的公告，預設不顯示（站主 2026-11-22）。射擊公告與 firingNoticeAreas（海軍／海巡歷史公告）主題重疊、來源不同。",
    },
    dataClass: "D",
    source: { kind: "custom", note: "useNavNoticesLayer（hooks/useTwLiveSnapshotLayer.ts）：開著時每 10 分鐘重抓 R2 live/tw/nav_notices/latest.geojson（約 6 MB，gzip 0.5 MB）→ 一個 geojson source，fill／outline／line／circle 依 geometry-type 分層、依類型上色，類型與期限篩選走 setFilter。無靜態檔要部署。" },
    legend: "navNotices",
    popup: "navNotice",
    params: { count: 4, kinds: ["slider", "slider", "multiSelect", "multiSelect"] },
    description: "交通部航港局航船布告（有效期間內）：礙航、射擊、航標、離岸風場施工四類，點、線、面依公告範圍；可疊 AIS 船舶一起看。",
    topics: ["海洋", "航行安全", "航船布告", "射擊", "離岸風電", "即時"],
  },
  tideSwellAlerts: {
    key: "tideSwellAlerts",
    country: "TW", section: { theme: "水資源 Water", group: "海象觀測 Marine Observation" },
    ...layerName({ zh: "大潮與長浪警戒", alt: "Tide & Swell Alerts" }),
    expandable: true,
    color: "#38bdf8",
    icon: Waves,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "marine.cwa_tide_swell_alerts", confidence: "HIGH" }],
      processing: "data-collectors cwa_marine_alerts（pulse-host，每小時 :56）：氣象署 O-B0069-001 大潮監測 20 點＋O-B0070-001 長浪監測 20 浮標（公開 S3）→ 依 O-B0076 站表定位（地區名監測點以最大潮高比對 O-B0075 選站）→ R2 live/tw/cwa_tide_swell_alerts/latest.geojson＋status.json；S3 cwa_marine_alerts/archives/。",
      note: "每點是過去 8 小時視窗的警戒狀態；警戒字串依檔內說明與實測（暴潮警戒）分 0／1／2 級，沒看過的字串等級留空（灰）。點位與 CWA 海洋觀測站同址，可疊 marineObservationCwa 看觀測值；臺北港浮標座標取自已停更的 O-B0079 站表。",
    },
    dataClass: "D",
    source: { kind: "custom", note: "useTideSwellAlertsLayer（hooks/useTwLiveSnapshotLayer.ts）：開著時每 10 分鐘重抓 R2 live/tw/cwa_tide_swell_alerts/latest.geojson → geojson source＋circle（色＝警戒等級），等級 ≥1 另一層外環脈動（requestAnimationFrame；prefers-reduced-motion 靜態）。無靜態檔要部署。" },
    legend: "tideSwellAlerts",
    popup: "tideSwellAlert",
    params: { count: 3, kinds: ["slider", "slider", "multiSelect"] },
    description: "氣象署大潮與長浪監測 40 點（每小時）：顏色是警戒等級，有警戒時點會脈動；位置與 CWA 海洋觀測站相同。",
    topics: ["水資源", "海洋", "大潮", "暴潮", "長浪", "警戒", "即時", "CWA"],
  },

  // ── 停車 Parking ───────────────────────────────────────────────────
  // 兩層共用一筆 LEGEND_REGISTRY entry（機械規則取首 key parkingOnstreet），
  // 但 popup **各自獨立**（批 6 floodSensor / floodSensorIsochrone 的同款組合：
  // 共用 legend ≠ 共用 popup，兩個維度要分開查）。
  parkingOnstreet: {
    key: "parkingOnstreet",
    country: "TW", section: { theme: "交通 Move", group: "停車 Parking" },
    ...layerName({ zh: "路邊停車", alt: "On-street" }),
    expandable: true,
    color: "#64748b",
    icon: SquareParking,
    upstream: {
      status: "pulse_only",
      datasets: [],
      note: "停車 hybrid v1 路邊 RPC（get_parking_segments_current）已 apply 到 production；台北 POLYGON 有 geom 無即時空位、新北/台中點有空位率。catalog dataset 條目待補（handoff pending）",
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "parking-onstreet",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "parkingOnstreet",
    popup: "parkingOnstreet",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "路邊停車格（台北面／新北・台中點含空位率）",
    topics: ["交通", "停車", "即時"],
  },

  parkingOffstreet: {
    key: "parkingOffstreet",
    country: "TW", section: { theme: "交通 Move", group: "停車 Parking" },
    ...layerName({ zh: "場外停車場", alt: "Off-street" }),
    expandable: true,
    color: "#22c55e",
    icon: CircleParking,
    upstream: {
      status: "pulse_only",
      datasets: [],
      note: "停車 hybrid v1 場外 RPC（get_parking_lots_current）已 apply 到 production；city/tourism/freeway_service_area 三源全點座標含空位率。catalog dataset 條目待補（handoff pending）",
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "parking-offstreet",
      fallbackUrl: "./geo/_empty.geojson",
    },
    // 與 parkingOnstreet 共用同一筆 LEGEND_REGISTRY entry（取其首 key）
    legend: "parkingOnstreet",
    popup: "parkingOffstreet",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "場外停車場點位（市區／觀光／國道服務區三源，含即時空位率）",
    topics: ["交通", "停車", "即時"],
  },
  // ══════════════════════════════════════════════════════════════════
  // ⚡ 能源 Energy —— 電力 · 廠 8 ＋ 電力 · 電網 7（AR-22 Phase 2 批 8-3）
  // ══════════════════════════════════════════════════════════════════
  //
  // 能源共 41 層（＋ 8 個 orphan），本段 15 層。體質：C 10 ／ D 5。
  //
  // **C 9 層全部走同一個形狀**：`dynamicData` overlay config、`fallbackUrl` 一律指
  // `./geo/_empty.geojson`（空 FeatureCollection 起手，energyLoader 的 owner-only RPC
  // 餵進來）。批 7 農業 C 層是「fallbackUrl 指真檔但刻意不部署」，這裡連檔都是空殼 ——
  // **兩者都不是部署缺口**，觸點 #20 的機械斷言未來要能區分三種。
  //
  // ⚠️ **`powerPlant` 是全 manifest 最大的 popup 多對一：8 個 layer 共用**
  // （本段 6 個 fac* ＋ powerGenerationUnit ＋ orphan `powerPlants`），
  // 超過批 3 教育 `school` 的 1 對 7、與批 5 太空 16→1 不同類（那是 16 個 toggle
  // 同一份 source 的 filter 切分，這裡是**六份不同 RPC 的結果共用一個 panel**）。
  //
  // ⚠️ **4 個 Bloom/Glow 視覺實驗層**（powerPlantGlow / aviationRestrictedGlow 在「廠」、
  // powerLinesGlow / substationEhvGlow 在「電網」）：**本段 5 個 D 就是它們再加 powerPoles**。
  // 四者全 `legend: null`、全 `popup: null`，`upstream.status` 是 `pulse_only`。
  // 它們共用別層的 SSOT 資料，**不是獨立資料來源** —— note 已寫明共用誰。
  // ⚠️ 別把 orphan `powerPlants` 算進來：它是 legacy 單一發電廠層（C 體質、有 registry
  // entry），只是同樣掛 pulse_only 而已。
  //
  // ⚠️ **`aviationRestrictedGlow` 是「區塊註解不可信」的第九種變形**：
  // 名字與資料都是航空（共用 `aviation_airspace.pmtiles`），THEMES 位置卻在
  // **能源 / 電力 · 廠**（它是跟其他 Bloom 測試層放一起的）。按名字猜主題會猜錯。

  // ── 電力 · 廠 ──────────────────────────────────────────────────────
  facPrimary: {
    key: "facPrimary",
    country: "TW", section: { theme: "能源 Energy", group: "電力 · 廠" },
    ...layerName({ zh: "發電廠 主要・運轉中", alt: "Primary" }),
    expandable: true,
    color: "#F2D64B",
    icon: Zap,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "power_plants", confidence: "MED" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "energy-fac-primary",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "facPrimary",
    popup: "powerPlant",
    params: { count: 5, kinds: ["multiSelect", "slider", "slider", "slider", "slider"] },
    // ⚠️ 站主限定靠 topics "OWNER_ONLY"（GATED_LAYERS 由此派生），不填 `gated`（同批 7 飼養場 7 層）。
    description: "SSOT 運轉中發電廠（大廠與其他廠分別控大小，即時出力資料驅動）",
    topics: ["能源", "電力", "發電廠", "OWNER_ONLY"],
  },

  facSecondary: {
    key: "facSecondary",
    country: "TW", section: { theme: "能源 Energy", group: "電力 · 廠" },
    ...layerName({ zh: "發電廠 小型分散", alt: "Secondary" }),
    expandable: true,
    color: "#8C7C4A",
    icon: CircleDot,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "power_plants", confidence: "MED" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "energy-fac-secondary",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "facPrimary",
    popup: "powerPlant",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "SSOT 小型分散式發電設施",
    topics: ["能源", "電力", "發電廠", "OWNER_ONLY"],
  },

  facPlanned: {
    key: "facPlanned",
    country: "TW", section: { theme: "能源 Energy", group: "電力 · 廠" },
    ...layerName({ zh: "發電廠 未來規劃", alt: "Planned" }),
    expandable: true,
    color: "#F2E085",
    icon: Clock,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "power_plants", confidence: "LOW" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "energy-fac-planned",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "facPrimary",
    popup: "powerPlant",
    params: { count: 4, kinds: ["multiSelect", "multiSelect", "slider", "slider"] },
    description: "SSOT 規劃中／興建中發電廠",
    topics: ["能源", "電力", "發電廠", "規劃", "OWNER_ONLY"],
  },

  facHistorical: {
    key: "facHistorical",
    country: "TW", section: { theme: "能源 Energy", group: "電力 · 廠" },
    ...layerName({ zh: "發電廠 歷史・退役", alt: "Historical" }),
    expandable: true,
    color: "#525252",
    icon: Power,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "power_plants", confidence: "MED" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "energy-fac-historical",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "facPrimary",
    popup: "powerPlant",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "SSOT 已除役／停機發電廠",
    topics: ["能源", "電力", "發電廠", "歷史", "OWNER_ONLY"],
  },

  facOsmSupplement: {
    key: "facOsmSupplement",
    country: "TW", section: { theme: "能源 Energy", group: "電力 · 廠" },
    ...layerName({ zh: "發電廠 OSM 補充", alt: "Supplement" }),
    expandable: true,
    color: "#94a3b8",
    icon: MapPin,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "osm_power", confidence: "LOW" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "energy-fac-osm-supplement",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "facPrimary",
    popup: "powerPlant",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "OSM 補充的發電設施（SSOT 未收錄的 IPP／小型廠）",
    topics: ["能源", "電力", "發電廠", "OSM", "OWNER_ONLY"],
  },

  powerGenerationUnit: {
    key: "powerGenerationUnit",
    country: "TW", section: { theme: "能源 Energy", group: "電力 · 廠" },
    ...layerName({ zh: "機組即時出力", alt: "Live Output" }),
    expandable: true,
    color: "#f97316",
    icon: Power,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "power_generation", confidence: "MED" }],
    },
    dataClass: "C",
    // ⚠️ registry 裡只有一個 `hit` 層：實際的柱體是 Three.js PowerGenerationBeamScene，
    //    這個 config 存在的理由是**給它一個可點的透明命中層**（同批 8-2 roadCongestion
    //    的 road-congestion-hit）。有 entry → 體質是 C，不是 D。
    source: {
      kind: "supabase",
      sourceId: "energy-power-generation-hit",
      fallbackUrl: "./geo/_empty.geojson",
    },
    // ⚠️ 家族首 key 是 orphan `powerPlants`（同一筆 EnergyFuelLegend entry）——
    //    機械規則照樣取首 key，跨「在不在 THEMES」不影響（批 1 civilDefenseShelter
    //    → policeStation 的同款，只是這次首 key 是 orphan）。
    legend: "powerPlants",
    popup: "powerPlant",
    params: { count: 4, kinds: ["multiSelect", "toggle", "slider", "slider"] },
    description: "台電機組即時出力（預設平面圓點：色＝燃料、大小＝出力 MW；立體效果開啟疊 3D 光柱）",
    topics: ["能源", "電力", "即時", "OWNER_ONLY"],
  },

  powerPlantGlow: {
    key: "powerPlantGlow",
    country: "TW", section: { theme: "能源 Energy", group: "視覺實驗 Visual Experiments" },
    ...layerName({ zh: "發電廠 Bloom 測試" }),
    expandable: true,
    color: "#f0abfc",
    icon: Zap,
    upstream: {
      status: "pulse_only",
      datasets: [],
      note: "視覺實驗 layer，共用 get_ssot_power_plants_with_output SSOT",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "usePowerPlantGlowLayer ＋ map/powerPlantGlowCustomLayer 的 WebGL CustomLayer（無 OVERLAY_REGISTRY entry）：資料共用 energyLoader 的 fetchFacPrimary（只讀 status == null 的運轉中廠），pulse 在 shader 內走 uTime。⚠️ 純視覺實驗，無自己的資料來源、無靜態檔。",
    },
    legend: null,
    popup: null,
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "發電廠光暈視覺實驗層（疊在「發電廠 主要・運轉中」上）",
    topics: ["能源", "電力", "視覺實驗", "OWNER_ONLY"],
  },

  aviationRestrictedGlow: {
    key: "aviationRestrictedGlow",
    // ⚠️ 名字與資料都是航空，THEMES 位置卻在能源／電力 · 廠（跟其他 Bloom 測試層同組）。
    //    按名字猜主題會猜錯 —— 區塊註解不可信的第九種變形。
    country: "TW", section: { theme: "交通 Move", group: "樞紐節點" },
    ...layerName({ zh: "機場管制/限航 Rim Glow 測試" }),
    expandable: true,
    color: "#f87171",
    icon: Zap,
    upstream: {
      status: "pulse_only",
      datasets: [],
      note: "視覺實驗 layer，共用 aviation_airspace PMTiles rim glow 疊層",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useAviationRestrictedGlowLayer 自建 PmTilesSource（無 OVERLAY_REGISTRY entry）：共用 aviationRestricted 的 ./coverage/aviation_airspace.pmtiles，疊 4 個 line-blur 層 ＋ 1 個淡 fill 做霓虹管邊框（Path A 純 Mapbox 方案，不用 additive/Three.js）。⚠️ 純視覺實驗，無自己的資料來源。",
      staticAssets: ["./coverage/aviation_airspace.pmtiles"],
    },
    legend: null,
    popup: null,
    params: { count: 1, kinds: ["slider"] },
    description: "機場管制區 rim glow 視覺實驗層（純 Mapbox line-blur 疊層）",
    topics: ["能源", "視覺實驗", "航空", "OWNER_ONLY"],
  },

  // ── 電力 · 電網 ────────────────────────────────────────────────────
  osmSubstations: {
    key: "osmSubstations",
    country: "TW", section: { theme: "能源 Energy", group: "電力 · 電網" },
    ...layerName({ zh: "變電所 區域", alt: "Substation" }),
    expandable: true,
    color: "#f97316",
    icon: Cable,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "osm_power", confidence: "HIGH" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "energy-substations",
      fallbackUrl: "./geo/_empty.geojson",
    },
    // ⚠️ 與 osmSubstationsEhv **各自獨佔一筆 LEGEND_REGISTRY entry**（兩個元件），
    //    但 popup **共用** "osmSubstation"。共用 legend 與共用 popup 是兩個獨立維度，
    //    這一組正好是反過來的（批 6 floodSensor 那組是共用 legend、各自 popup）。
    legend: "osmSubstations",
    popup: "osmSubstation",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "OSM 區域變電所（migration 235 電網層級分色）",
    topics: ["能源", "電網", "變電所", "OWNER_ONLY"],
  },

  osmSubstationsEhv: {
    key: "osmSubstationsEhv",
    country: "TW", section: { theme: "能源 Energy", group: "電力 · 電網" },
    ...layerName({ zh: "變電所 超高壓", alt: "EHV" }),
    expandable: true,
    color: "#ef4444",
    icon: Cable,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "osm_power", confidence: "HIGH" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "energy-substations-ehv",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "osmSubstationsEhv",
    popup: "osmSubstation",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "OSM 超高壓變電所（345kV 級，halo ＋ core 兩層）",
    topics: ["能源", "電網", "變電所", "OWNER_ONLY"],
  },

  osmPowerLines: {
    key: "osmPowerLines",
    country: "TW", section: { theme: "能源 Energy", group: "電力 · 電網" },
    ...layerName({ zh: "高壓輸電線", alt: "Power Lines" }),
    expandable: true,
    color: "#62D9AD",
    icon: Spline,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "osm_power", confidence: "HIGH" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "energy-power-lines",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "osmPowerLines",
    popup: "osmPowerLine",
    params: { count: 3, kinds: ["slider", "slider", "toggle"] },
    description: "OSM 高壓輸電線（依電壓層級分色，core ＋ cable 兩層）",
    topics: ["能源", "電網", "輸電線", "OWNER_ONLY"],
  },

  osmPowerTowers: {
    key: "osmPowerTowers",
    country: "TW", section: { theme: "能源 Energy", group: "電力 · 電網" },
    ...layerName({ zh: "高壓鐵塔", alt: "Power Towers" }),
    expandable: true,
    color: "#468BA6",
    icon: TowerControl,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "osm_power", confidence: "HIGH" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "energy-power-towers",
      fallbackUrl: "./geo/_empty.geojson",
    },
    // 與 osmPowerLines 共用同一筆 LEGEND_REGISTRY entry（取首 key），popup 各自獨立
    legend: "osmPowerLines",
    popup: "osmPowerTower",
    params: { count: 3, kinds: ["slider", "palette", "slider"] },
    description: "OSM 高壓鐵塔點位",
    topics: ["能源", "電網", "鐵塔", "OWNER_ONLY"],
  },

  powerPoles: {
    key: "powerPoles",
    country: "TW", section: { theme: "能源 Energy", group: "電力 · 電網" },
    ...layerName({ zh: "電桿", alt: "Power Poles" }),
    expandable: true,
    color: "#94a3b8",
    icon: TowerControl,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "power_poles", confidence: "HIGH" }],
    },
    // ⚠️ D 卻是不折不扣的 PMTiles（同批 5 slopeVector / 批 6 floodSensorIsochrone /
    //    批 7 農業 factory 7 層）。純靜態零 DB 呼叫，體質判準只看有沒有 registry entry。
    dataClass: "D",
    source: {
      kind: "custom",
      note: "usePowerPolesLayer 自建 PmTilesSource（無 OVERLAY_REGISTRY entry）：./coverage/power_poles.pmtiles（26MB，source-layer power_poles，tippecanoe -Z8 -z14 --cluster-densest-as-needed）—— 台電全國電桿 2,959,326 點，circle 依 pole_type 5 類分色。純 PMTiles 靜態，零 DB／零 API。",
      staticAssets: ["./coverage/power_poles.pmtiles"],
    },
    legend: "powerPoles",
    // 兩百多萬點刻意不接點擊（GIS_LAYERS 無條目）—— legend 有、popup 沒有，兩者無關。
    popup: null,
    params: { count: 5, kinds: ["multiSelect", "slider", "slider", "slider", "slider"] },
    description: "台電全國電桿 296 萬點（依電桿類型分 5 類上色，熱區與全台顯示可切）",
    topics: ["能源", "電網", "電桿"],
  },

  powerLinesGlow: {
    key: "powerLinesGlow",
    country: "TW", section: { theme: "能源 Energy", group: "視覺實驗 Visual Experiments" },
    ...layerName({ zh: "高壓輸電線 Bloom 測試" }),
    expandable: true,
    color: "#22d3ee",
    icon: Zap,
    upstream: {
      status: "pulse_only",
      datasets: [],
      note: "視覺實驗 layer，共用 get_osm_power_lines SSOT，測試爆炸參數",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "usePowerLinesGlowTestLayer 自建 geojson source ＋ 4 個 line-blur pass（無 OVERLAY_REGISTRY entry）：資料共用 energyLoader 的 fetchOsmPowerLines。⚠️ 走純 Mapbox 而非 Three.js 是**硬限制**——App.tsx 已為 OsmPowerLinesGlowScene 掛了一個 THREE.WebGLRenderer，同一個 Mapbox gl context 塞第二個會狀態互污、後者渲染不出來。無靜態檔。",
    },
    legend: null,
    popup: null,
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "輸電線光暈視覺實驗層（以多層模糊線條呈現，與立體光暈版對照）",
    topics: ["能源", "電網", "視覺實驗", "OWNER_ONLY"],
  },

  substationEhvGlow: {
    key: "substationEhvGlow",
    country: "TW", section: { theme: "能源 Energy", group: "視覺實驗 Visual Experiments" },
    ...layerName({ zh: "變電所 EHV Bloom 測試" }),
    expandable: true,
    color: "#fb923c",
    icon: Zap,
    upstream: {
      status: "pulse_only",
      datasets: [],
      note: "視覺實驗 layer，共用 get_osm_substations SSOT，filter EHV",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "useSubstationEhvGlowLayer ＋ map/substationEhvGlowCustomLayer 的 WebGL CustomLayer（無 OVERLAY_REGISTRY entry）：資料共用 energyLoader 的 fetchOsmSubstations 再 filter EHV。⚠️ 純視覺實驗，無自己的資料來源、無靜態檔。",
    },
    legend: null,
    popup: null,
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "超高壓變電所光暈視覺實驗層（疊在「變電所 超高壓」上）",
    topics: ["能源", "電網", "視覺實驗", "OWNER_ONLY"],
  },
  // ══════════════════════════════════════════════════════════════════
  // ⛽ 能源 Energy —— 石化 · 油氣 10 ＋ 石化 · 加油站 5（AR-22 Phase 2 批 8-4）
  // ══════════════════════════════════════════════════════════════════
  //
  // **15 層全部 dataClass C**（本工程第一個單一體質的大子群）：全走 energyLoader 的
  // owner-only RPC、`fallbackUrl` 一律 `./geo/_empty.geojson`。無靜態檔要部署。
  //
  // ⚠️ **legend 14 → 1 是本工程第二大的共用**（僅次於批 4 執法治安的 18）：
  // 本段 14 層共用同一筆 `LEGEND_REGISTRY` entry，機械規則取首 key → `"gasStationCpc"`。
  // 第 15 層 `fossilFuelInfra` **不屬這個家族** —— 它掛在
  // `EnergySpecialtyLegend`（首 key `offshoreWindZones`，跨到下一段的再生能源子群）。
  // ⚠️ 這正是批 6 立的「**逐 LEGEND_REGISTRY entry 判、不是逐 sidebar 子群判**」：
  // 同一個「石化 · 油氣」子群橫跨兩筆 entry，全填 gasStationCpc 會被契約測試擋下。
  //
  // ⚠️ **popup 14/15 與 key 同名**，唯一例外也是 `fossilFuelInfra`
  // （→ `fossilFuelFacility`）—— legend 與 popup 兩個維度的例外**剛好是同一層**，
  // 那是因為它是 legacy 層、當初就跟能源 MVP 那批一起接的線，不是巧合。

  // ── 石化 · 加油站 ──────────────────────────────────────────────────
  gasStationCpc: {
    key: "gasStationCpc",
    country: "TW", section: { theme: "能源 Energy", group: "石化 · 加油站" },
    ...layerName({ zh: "加油站 中油", alt: "CPC" }),
    expandable: true,
    color: "#00875A",
    icon: Fuel,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "gas_stations", confidence: "MED" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "fossil-gas-station-cpc",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "gasStationCpc",
    popup: "gasStationCpc",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "台灣中油直營／加盟加油站",
    topics: ["能源", "石化", "加油站"],
  },

  gasStationFpcc: {
    key: "gasStationFpcc",
    country: "TW", section: { theme: "能源 Energy", group: "石化 · 加油站" },
    ...layerName({ zh: "加油站 台塑", alt: "FPCC" }),
    expandable: true,
    color: "#1E40AF",
    icon: Fuel,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "gas_stations", confidence: "MED" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "fossil-gas-station-fpcc",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "gasStationCpc",
    popup: "gasStationFpcc",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "台塑石化加油站",
    topics: ["能源", "石化", "加油站"],
  },

  gasStationTaisugar: {
    key: "gasStationTaisugar",
    country: "TW", section: { theme: "能源 Energy", group: "石化 · 加油站" },
    ...layerName({ zh: "加油站 台糖", alt: "Taisugar" }),
    expandable: true,
    color: "#EA580C",
    icon: Fuel,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "gas_stations", confidence: "MED" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "fossil-gas-station-taisugar",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "gasStationCpc",
    popup: "gasStationTaisugar",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "台糖加油站",
    topics: ["能源", "石化", "加油站"],
  },

  gasStationOther: {
    key: "gasStationOther",
    country: "TW", section: { theme: "能源 Energy", group: "石化 · 加油站" },
    ...layerName({ zh: "加油站 其他 / 私營", alt: "Other" }),
    expandable: true,
    color: "#D1D5DB",
    icon: Fuel,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "gas_stations", confidence: "MED" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "fossil-gas-station-other",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "gasStationCpc",
    popup: "gasStationOther",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "其他品牌／私營加油站",
    topics: ["能源", "石化", "加油站"],
  },

  gasStationCanonical: {
    key: "gasStationCanonical",
    country: "TW", section: { theme: "能源 Energy", group: "石化 · 加油站" },
    ...layerName({ zh: "加油站 SSOT 合併", alt: "Canonical" }),
    expandable: true,
    color: "#0FBFBF",
    icon: Fuel,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "gas_stations", confidence: "HIGH" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "fossil-gas-station-canonical",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "gasStationCpc",
    popup: "gasStationCanonical",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "四個品牌去重合併後的加油站 SSOT",
    topics: ["能源", "石化", "加油站", "SSOT"],
  },

  // ── 石化 · 油氣 ────────────────────────────────────────────────────
  lpgSubpackaging: {
    key: "lpgSubpackaging",
    country: "TW", section: { theme: "能源 Energy", group: "石化 · 油氣" },
    ...layerName({ zh: "LPG 分裝 / 儲存場", alt: "Subpackaging" }),
    expandable: true,
    color: "#F2622E",
    icon: Container,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "lpg_facilities_canonical", confidence: "MED" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "fossil-lpg-subpackaging",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "gasStationCpc",
    popup: "lpgSubpackaging",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "液化石油氣分裝場／儲存場",
    topics: ["能源", "石化", "LPG", "OWNER_ONLY"],
  },

  lpgRetailers: {
    key: "lpgRetailers",
    country: "TW", section: { theme: "能源 Energy", group: "石化 · 油氣" },
    ...layerName({ zh: "LPG 加氣站 / 瓦斯行", alt: "Retailer" }),
    expandable: true,
    color: "#D9863D",
    icon: Flame,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "lpg_facilities_canonical", confidence: "MED" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "fossil-lpg-retailers",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "gasStationCpc",
    popup: "lpgRetailers",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "液化石油氣加氣站與瓦斯零售商",
    topics: ["能源", "石化", "LPG", "OWNER_ONLY"],
  },

  lngTerminal: {
    key: "lngTerminal",
    country: "TW", section: { theme: "能源 Energy", group: "石化 · 油氣" },
    ...layerName({ zh: "LNG 接收站", alt: "Terminal" }),
    expandable: true,
    color: "#F2B84B",
    icon: Container,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "gem_lng_terminals_tw", confidence: "HIGH" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "fossil-lng-terminal",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "gasStationCpc",
    popup: "lngTerminal",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "液化天然氣接收站（GEM 全球資料庫台灣段）",
    topics: ["能源", "石化", "LNG", "OWNER_ONLY"],
  },

  pipelineGas: {
    key: "pipelineGas",
    country: "TW", section: { theme: "能源 Energy", group: "石化 · 油氣" },
    ...layerName({ zh: "天然氣主幹線", alt: "Gas Pipeline" }),
    expandable: true,
    color: "#F2D64B",
    icon: Spline,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "gem_gas_pipelines_tw", confidence: "HIGH" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "fossil-pipeline-gas",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "gasStationCpc",
    popup: "pipelineGas",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "天然氣輸送主幹線（GEM）",
    topics: ["能源", "石化", "管線", "OWNER_ONLY"],
  },

  pipelineOilGas: {
    key: "pipelineOilGas",
    country: "TW", section: { theme: "能源 Energy", group: "石化 · 油氣" },
    ...layerName({ zh: "油氣管線", alt: "OSM Oil/Gas Pipeline" }),
    expandable: true,
    color: "#EDF249",
    icon: Spline,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "gem_oil_ngl_pipelines_tw", confidence: "HIGH" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "fossil-pipeline-oilgas",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "gasStationCpc",
    popup: "pipelineOilGas",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "原油／NGL 輸送管線（GEM）",
    topics: ["能源", "石化", "管線", "OWNER_ONLY"],
  },

  industrialRefinery: {
    key: "industrialRefinery",
    country: "TW", section: { theme: "能源 Energy", group: "石化 · 油氣" },
    ...layerName({ zh: "煉油 / 化工廠", alt: "Refinery" }),
    expandable: true,
    color: "#F97316",
    icon: Factory,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "osm_refineries", confidence: "HIGH" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "fossil-industrial-refinery",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "gasStationCpc",
    popup: "industrialRefinery",
    params: { count: 3, kinds: ["slider", "toggle", "slider"] },
    description: "OSM 煉油廠／石化工廠面（halo ＋ fill ＋ 可切邊框）",
    topics: ["能源", "石化", "工業", "OWNER_ONLY"],
  },

  industrialStorageTank: {
    key: "industrialStorageTank",
    country: "TW", section: { theme: "能源 Energy", group: "石化 · 油氣" },
    ...layerName({ zh: "油氣儲槽", alt: "Storage Tank" }),
    expandable: true,
    color: "#06B6D4",
    icon: Container,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "osm_storage_tanks_oil_gas", confidence: "HIGH" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "fossil-industrial-storage-tank",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "gasStationCpc",
    popup: "industrialStorageTank",
    params: { count: 3, kinds: ["slider", "toggle", "slider"] },
    description: "OSM 油氣儲槽面（halo ＋ fill ＋ 可切邊框）",
    topics: ["能源", "石化", "工業", "OWNER_ONLY"],
  },

  industrialPowerPlant: {
    key: "industrialPowerPlant",
    country: "TW", section: { theme: "能源 Energy", group: "石化 · 油氣" },
    ...layerName({ zh: "火力廠", alt: "polygon Thermal Plant" }),
    expandable: true,
    color: "#D946EF",
    icon: Factory,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "osm_fossil_power_plants", confidence: "MED" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "fossil-industrial-power-plant",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "gasStationCpc",
    // ⚠️ 雙生字：本層 popup 是 "industrialPowerPlant"，與批 8-3 的 "powerPlant"
    //    （8 個 layer 共用的那個）是**不同的 layerType**。名字像但 panel 不同。
    popup: "industrialPowerPlant",
    params: { count: 3, kinds: ["slider", "toggle", "slider"] },
    description: "開放街圖的火力發電廠廠區面（與「發電廠 主要・運轉中」的點位互補）",
    topics: ["能源", "石化", "工業", "發電廠", "OWNER_ONLY"],
  },

  coalTerminal: {
    key: "coalTerminal",
    country: "TW", section: { theme: "能源 Energy", group: "石化 · 油氣" },
    ...layerName({ zh: "煤炭碼頭", alt: "Coal Terminal" }),
    expandable: true,
    color: "#3B82F6",
    icon: Anchor,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "gem_coal_terminals", confidence: "HIGH" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "fossil-coal-terminal",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "gasStationCpc",
    popup: "coalTerminal",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "燃煤進口碼頭（GEM）",
    topics: ["能源", "石化", "煤炭", "OWNER_ONLY"],
  },

  fossilFuelInfra: {
    key: "fossilFuelInfra",
    country: "TW", section: { theme: "能源 Energy", group: "石化 · 油氣" },
    ...layerName({ zh: "石化能源設施", alt: "Fossil Fuel", qualifier: "舊版" }),
    expandable: true,
    color: "#1f2937",
    icon: Container,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "gem_coal_plants", confidence: "MED" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "energy-fossil-fuel",
      fallbackUrl: "./geo/_empty.geojson",
    },
    // ⚠️ 本段唯一**不屬 gasStationCpc 家族**的一層：它掛在 EnergySpecialtyLegend
    //    （首 key offshoreWindZones，那些層在下一段的再生能源子群）。
    //    同一個 sidebar 子群橫跨兩筆 registry entry —— 批 6 環境污染的同款，
    //    全填 gasStationCpc 會被「同 id 必落同一筆 entry」測試擋下。
    legend: "offshoreWindZones",
    // ⚠️ 也是本段唯一 key ≠ layerType（→ fossilFuelFacility）。legend 與 popup
    //    兩個維度的例外剛好同一層 —— 因為它是 legacy 層、當初跟能源 MVP 一起接的線。
    popup: "fossilFuelFacility",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "早期能源 MVP 的石化設施合併層（已被上面的分類層取代，保留相容）",
    topics: ["能源", "石化", "legacy", "OWNER_ONLY"],
  },
  // ══════════════════════════════════════════════════════════════════
  // ♻️ 能源 Energy —— 再生能源 6 ＋ 覆蓋分析 5（AR-22 Phase 2 批 8-5）
  // ══════════════════════════════════════════════════════════════════
  //
  // 能源 41 層至此全數搬完。本段體質 A 1 ／ B 5 ／ C 5。
  //
  // ⚠️ **覆蓋分析 5 層是本批唯一有靜態檔要部署的一段**（觸點 #20）：
  // 全部是 `./coverage/taiwan_*_nearest.pmtiles`（z6-12），沿路網最近距離分析的產物。
  // 其中 `gasCoverageAll` / `evIsland` 的 upstream 是**衍生型**
  // （`derivedFromLayers` ＋ `derivationType: "coverage"` ＋ `processing`）——
  // manifest 照抄整包，不是只抄 status/datasets。
  //
  // ⚠️ **`windPlan` 的 `params` 是 null**：單一潛力區面，有意沒有控件
  // （同類另 3 個：activeFaults / aqiStations / submarineCables）。
  // **不是抽取器沒掃到**，照抄不夾帶修正。Phase 4 起本欄位即唯一表達
  // （P3-3 之前寄生在 useLayerParamsRuntime 的 `return []` 字面）。
  //
  // ⚠️ 再生能源子群同樣橫跨兩筆 LEGEND_REGISTRY entry ＋ 2 個 null：
  //   EnergySpecialtyLegend（首 key offshoreWindZones）→ offshoreWindZones /
  //     geothermalWells / renewablePermitsTaipei ＋ 上一段的 fossilFuelInfra
  //     ＋ orphan islandPowerGrid
  //   RenewablePoiLegend（首 key osmWindTurbines）→ osmWindTurbines
  //     ＋ orphan osmSolarFarms / osmPowerPlantsStatic
  //   windPlan / evChargingStations → null（單色，鐵則 2 不適用）
  // **兩筆 entry 的成員都跨到 orphan**，Phase 3 依 legend 分組派生時要一起處理。

  // ── 再生能源 ───────────────────────────────────────────────────────
  offshoreWindZones: {
    key: "offshoreWindZones",
    country: "TW", section: { theme: "能源 Energy", group: "再生能源" },
    ...layerName({ zh: "離岸風場", alt: "Offshore Wind" }),
    expandable: true,
    color: "#22d3ee",
    icon: Waves,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "offshore_wind_zones", confidence: "HIGH" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "energy-offshore-wind-zones",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "offshoreWindZones",
    popup: "offshoreWindZone",
    params: { count: 1, kinds: ["slider"] },
    description: "OSM 離岸風場範圍面 36 處（fill ＋ 邊框）",
    topics: ["能源", "再生能源", "風力"],
  },

  osmWindTurbines: {
    key: "osmWindTurbines",
    country: "TW", section: { theme: "能源 Energy", group: "再生能源" },
    ...layerName({ zh: "風機", alt: "Wind Turbines" }),
    expandable: true,
    color: "#67e8f9",
    icon: Wind,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "osm_power", confidence: "LOW" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "energy-wind-turbines",
      fallbackUrl: "./geo/_empty.geojson",
    },
    // ⚠️ 家族另兩個成員（osmSolarFarms / osmPowerPlantsStatic）是 orphan ——
    //    本層是首 key，所以 id 就是自己；反過來說那兩個 orphan 必須沿用 "osmWindTurbines"。
    legend: "osmWindTurbines",
    popup: "osmWindTurbine",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "OSM 陸域／離岸風力發電機點位",
    topics: ["能源", "再生能源", "風力"],
  },

  windPlan: {
    key: "windPlan",
    country: "TW", section: { theme: "能源 Energy", group: "再生能源" },
    ...layerName({ zh: "風電場規劃", alt: "Wind Plan" }),
    expandable: true,
    color: "#7efcb0",
    icon: Wind,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "renewable", confidence: "MED" }],
    },
    dataClass: "A",
    source: { kind: "geojson", sourceId: "wind-plan", url: "./geo/wind_plan.geojson" },
    legend: null,
    // 3 個 layer id（glow / fill / line）全不在 GIS_LAYERS → 無點擊接線
    popup: null,
    // ⚠️ 這個 null 是**有意的**（單一潛力區面，無可調視覺維度），不是抽取器漏掃。
    //    Phase 4 起由 layerConsistency 的 NO_PARAMS_LEDGER 雙向凍結。
    params: null,
    description: "離岸風電場規劃區位（glow ＋ fill ＋ 邊框，無控件）",
    topics: ["能源", "再生能源", "風力", "規劃"],
  },

  geothermalWells: {
    key: "geothermalWells",
    country: "TW", section: { theme: "能源 Energy", group: "再生能源" },
    ...layerName({ zh: "地熱井", alt: "Geothermal" }),
    expandable: true,
    color: "#ef4444",
    icon: Sparkles,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "geothermal_wells", confidence: "HIGH" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "energy-geothermal-wells",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "offshoreWindZones",
    popup: "geothermalWell",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "地熱探勘井／生產井點位",
    topics: ["能源", "再生能源", "地熱"],
  },

  renewablePermitsTaipei: {
    key: "renewablePermitsTaipei",
    country: "TW", section: { theme: "能源 Energy", group: "再生能源" },
    ...layerName({ zh: "北市再生能源許可", alt: "Renewable Permits" }),
    expandable: true,
    color: "#fbbf24",
    icon: Building2,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "renewable", confidence: "HIGH" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "energy-taipei-re",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "offshoreWindZones",
    // ⚠️ key 是複數 Permits、layerType 是單數 Permit（批 2 基礎建設同款單複數陷阱）
    popup: "renewablePermitTaipei",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "臺北市再生能源設備設置許可點位",
    topics: ["能源", "再生能源", "臺北"],
  },
  renewablePermitsNational: {
    key: "renewablePermitsNational", country: "TW", section: { theme: "能源 Energy", group: "再生能源" }, ...layerName({ zh: "全國太陽光電施工許可", alt: "Solar Permits (Nationwide)" }), expandable: true,
    color: ATLAS_LAYER_COLORS.renewablePermitsNational, icon: Sun,
    upstream: { status: "verified", datasets: [{ datasetId: "renewable", confidence: "HIGH" }, { datasetId: "renewable_permits_nlsc_geocoded", confidence: "MED" }], processing: "gis-platform public.renewable_permits（176025，8,195 列）唯讀匯出 8,038 列有地號代表點（twland＋NLSC 回填）；scripts/export/export-renewable-permits-national.sh → build-atlas-public.py PMTiles", note: "analytics renewable_permits_20260615.geojson 全部是 (0,0) 佔位，不可直接用。與 renewablePermitsTaipei（北市 438 筆設置，含屋頂型）母體不同，兩層並存。" },
    dataClass: "B", source: { kind: "pmtiles", sourceId: "renewable-permits-national", url: "./energy/renewable_permits_national.pmtiles", sourceLayer: "renewable_permits_national", minzoom: 5, maxzoom: 12 },
    legend: "renewablePermitsNational", popup: "renewablePermitsNational", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "經濟部能源署太陽光電施工許可的案場土地地號 8,038 點（419 座案場，民國 108–113 年）；點是地號代表點，容量不可逐點加總。",
    topics: ["能源", "再生能源", "太陽光電", "許可", "漁電共生"],
  },

  evChargingStations: {
    key: "evChargingStations",
    country: "TW", section: { theme: "能源 Energy", group: "充電與換電站 EV Charging & Battery Swap" },
    ...layerName({ zh: "電動車充電站", alt: "EV Charging" }),
    expandable: true,
    color: "#10b981",
    icon: PlugZap,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "ev_charging_stations", confidence: "HIGH" }],
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "energy-ev-charging",
      fallbackUrl: "./geo/_empty.geojson",
    },
    // 單色 POI，鐵則 2 不適用（layerConsistency 的 NO_LEGEND_LEDGER 已在案）
    legend: null,
    // ⚠️ key 是複數 Stations、layerType 連 Station 都沒有（→ evCharging）
    popup: "evCharging",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "全台電動車充電站點位",
    topics: ["能源", "再生能源", "電動車"],
  },
  batterySwapStations: {
    key: "batterySwapStations", country: "TW", section: { theme: "能源 Energy", group: "充電與換電站 EV Charging & Battery Swap" }, ...layerName({ zh: "電動機車換電站", alt: "E-scooter Battery Swap Sites" }), expandable: true,
    color: ATLAS_LAYER_COLORS.batterySwapStations, icon: Battery,
    upstream: { status: "catalog_missing", datasets: [], processing: "data.gov.tw 106247（中油換電加油站 400）＋165894（台電換電站租賃據點 12）；mini scripts/fetch/fetch-g37-opendata.py", note: "業者自建換電站不是政府資料，不在本層；台電是出租土地，用途為換電站或充電站。" },
    dataClass: "A", source: { kind: "geojson", sourceId: "battery-swap-stations", url: "./energy/battery_swap_stations.geojson" },
    legend: "batterySwapStations", popup: "batterySwapStations", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "中油提供電動機車換電的加油站 400 站，加上台電出租作換電站用的土地 12 筆；不含業者自建換電站。",
    topics: ["能源", "交通", "電動機車", "換電", "中油", "台電"],
  },

  // ── 覆蓋分析 ───────────────────────────────────────────────────────
  // 5 層同構：PMTiles（./coverage/taiwan_*_nearest.pmtiles，z6-12）＋ 單一 line 層
  // ＋ 共用一筆 legend entry（首 key gasCoverageAll）＋ popup 全與 key 同名。
  // ⚠️ 與上一段的 gasStation* 5 層前綴極像（gasCoverage* vs gasStation*）——
  //    刪手寫表時一律用精確錨定，別用前綴 grep。
  gasCoverageAll: {
    key: "gasCoverageAll",
    country: "TW", section: { theme: "能源 Energy", group: "覆蓋分析" },
    ...layerName({ zh: "加油站 最近距離", alt: "Coverage All" }),
    expandable: true,
    color: "#F2A516",
    icon: Fuel,
    // 衍生型 upstream：不是「上游有一份資料」而是「本站自己從別的 layer 算出來的」。
    // derivedFromLayers / derivationType / processing 三欄照抄，不可只抄 status。
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromLayers: ["gasStationCpc", "gasStationFpcc", "gasStationTaisugar", "gasStationOther"],
      derivationType: "coverage",
      processing: "全台加油站聚合 + OSRM 路網最近距離分析 → PMTiles（30km 覆蓋分級：0-5/5-10/10-20/20-30/30km+）",
      processingText: "彙整全台加油站，沿道路計算各地到最近加油站的距離，分成 0–5、5–10、10–20、20–30、30 公里以上五級。",
      note: "DERIVED: pulse-derived coverage analysis (PMTiles from gas stations + road netwo",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "coverage-gas-all",
      url: "./coverage/taiwan_all_gas_nearest.pmtiles",
      sourceLayer: "coverage_all_gas",
      minzoom: 6,
      maxzoom: 12,
    },
    legend: "gasCoverageAll",
    popup: "gasCoverageAll",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "全台各處到最近加油站（四品牌合併）的路網距離分級",
    topics: ["能源", "覆蓋分析", "加油站"],
  },

  gasCoverageCpc: {
    key: "gasCoverageCpc",
    country: "TW", section: { theme: "能源 Energy", group: "覆蓋分析" },
    ...layerName({ zh: "中油 最近距離", alt: "Coverage CPC" }),
    expandable: true,
    color: "#41AEF2",
    icon: Fuel,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "gas_stations", confidence: "LOW" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "coverage-gas-cpc",
      url: "./coverage/taiwan_cpc_nearest.pmtiles",
      sourceLayer: "coverage_cpc",
      minzoom: 6,
      maxzoom: 12,
    },
    legend: "gasCoverageAll",
    popup: "gasCoverageCpc",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "全台各處到最近中油加油站的路網距離分級",
    topics: ["能源", "覆蓋分析", "加油站"],
  },

  gasCoverageFpcc: {
    key: "gasCoverageFpcc",
    country: "TW", section: { theme: "能源 Energy", group: "覆蓋分析" },
    ...layerName({ zh: "台塑 最近距離", alt: "Coverage FPCC" }),
    expandable: true,
    color: "#22C55E",
    icon: Fuel,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "gas_stations", confidence: "LOW" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "coverage-gas-fpcc",
      url: "./coverage/taiwan_fpcc_nearest.pmtiles",
      sourceLayer: "coverage_fpcc",
      minzoom: 6,
      maxzoom: 12,
    },
    legend: "gasCoverageAll",
    popup: "gasCoverageFpcc",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "全台各處到最近台塑加油站的路網距離分級",
    topics: ["能源", "覆蓋分析", "加油站"],
  },

  gasCoverageTaisugar: {
    key: "gasCoverageTaisugar",
    country: "TW", section: { theme: "能源 Energy", group: "覆蓋分析" },
    ...layerName({ zh: "台糖 最近距離", alt: "Coverage Taisugar" }),
    expandable: true,
    color: "#F2522E",
    icon: Fuel,
    upstream: {
      status: "verified",
      datasets: [{ datasetId: "gas_stations", confidence: "LOW" }],
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "coverage-gas-taisugar",
      url: "./coverage/taiwan_taisugar_nearest.pmtiles",
      sourceLayer: "coverage_taisugar",
      minzoom: 6,
      maxzoom: 12,
    },
    legend: "gasCoverageAll",
    popup: "gasCoverageTaisugar",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "全台各處到最近台糖加油站的路網距離分級",
    topics: ["能源", "覆蓋分析", "加油站"],
  },

  evIsland: {
    key: "evIsland",
    country: "TW", section: { theme: "能源 Energy", group: "覆蓋分析" },
    ...layerName({ zh: "充電站 最近距離", alt: "EV Island" }),
    expandable: true,
    color: "#F23535",
    icon: PlugZap,
    upstream: {
      status: "pulse_only",
      datasets: [],
      derivedFromLayers: ["evChargingStations"],
      derivationType: "coverage",
      processing: "全台充電站 + 路網最近距離分析 → 反演孤島區域（縣市邊界內距任一充電站 > N km） PMTiles",
      processingText: "彙整全台充電站，沿道路計算各地到最近充電站的距離，反推出縣市內離任何充電站都太遠的「充電孤島」。",
      note: "DERIVED: pulse-derived island analysis (PMTiles from EV chargers + road network)",
    },
    dataClass: "B",
    source: {
      kind: "pmtiles",
      sourceId: "coverage-ev-island",
      url: "./coverage/taiwan_ev_nearest.pmtiles",
      sourceLayer: "coverage_ev",
      minzoom: 6,
      maxzoom: 12,
    },
    legend: "gasCoverageAll",
    popup: "evIsland",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "充電站服務孤島（距任一充電站超過門檻的區域）",
    topics: ["能源", "覆蓋分析", "電動車"],
  },
  // ══════════════════════════════════════════════════════════════════
  // 👻 orphan key 9 個 —— section: null（AR-22 Phase 2 批 8-6，Phase 2 收尾）
  // ══════════════════════════════════════════════════════════════════
  //
  // 這 10 個 key 在 `LayerVisibility` 有、在 `LAYER_COLORS` / `LAYER_ICONS` /
  // `UPSTREAM_REGISTRY` 三張 348-key 全量表也有，但 **THEMES 沒有** ——
  // 沒有 sidebar toggle，因此沒有 LayerDef，也就沒有 `label` 那一組欄位。
  // 拍板③ 的 schema 改動（`1eb4911`）就是為了讓它們能登記：`section: null`，
  // name / label / expandable / gated 在型別上是 `never`（寫了 tsc 直接紅）。
  //
  // **「orphan」只描述「不在 THEMES」，不等於「死碼」** —— 三種體質混在一起：
  //
  //   ① 有 registry entry ＋ 有真實 consumer（5）：facOffshore / islandPowerGrid /
  //      osmPowerPlantsStatic / osmSolarFarms / powerPlants ——
  //      App.tsx 照樣把 layerVisibility.<key> 餵進 useEnergyPoiLayer，
  //      只是使用者無法從 sidebar 打開（`layerConsistency` 的
  //      ORPHAN_LEDGER 有記：被 SSOT 6-layer 取代後移出 sidebar，key 保留）。
  //   ② 無 registry entry 但**有真實 consumer**（2）：powerStatusHud /
  //      powerRegionDemand —— monitor 面板的供電燈號 HUD 與北中南東 4 區 3D bars，
  //      App.tsx 909 行以 `||` 合成 energyDashboardActive 驅動 usePowerDashboard。
  //      ⚠️ 它們的 `UPSTREAM_REGISTRY` note 寫 "stale/unused color" 是**過時的**，
  //      manifest 照抄（搬移零失真）但在 entry 就地註明實況。
  //
  // ⚠️ **legend 有 7 個非 null**，
  // 而且 3 個的家族首 key 在 THEMES 裡
  // （islandPowerGrid → offshoreWindZones、osmSolarFarms / osmPowerPlantsStatic →
  // osmWindTurbines）；反過來 `powerPlants` 自己是首 key，THEMES 裡的
  // `powerGenerationUnit` 得沿用它。**legend 家族跨越「在不在 THEMES」這條線**，
  // Phase 3 依 legend 分組派生 `LEGEND_REGISTRY` 時不能只掃有 section 的 entry。

  facOffshore: {
    key: "facOffshore",
    section: null,
    color: "#1F4373",
    icon: Waves,
    upstream: {
      status: "pulse_only",
      datasets: [],
      note: "not in active THEMES (stale/unused color)",
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "energy-fac-offshore",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "facOffshore",
    // powerPlant 家族的第 8 個成員（批 8-3 的 6 個 ＋ powerPlants ＋ 本層）
    popup: "powerPlant",
    params: { count: 2, kinds: ["multiSelect", "slider"] },
    description: "SSOT 離岸風電場址 polygon 8 處（大彰化／Formosa／Hai Long）—— 被 OSM offshoreWindZones 36 面取代後移出 sidebar，key 與渲染保留",
    topics: ["能源", "再生能源", "風力", "orphan", "OWNER_ONLY"],
  },

  islandPowerGrid: {
    key: "islandPowerGrid",
    section: null,
    color: "#a78bfa",
    icon: Anchor,
    upstream: {
      status: "pulse_only",
      datasets: [],
      note: "not in active THEMES (stale/unused color)",
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "energy-island-grid",
      fallbackUrl: "./geo/_empty.geojson",
    },
    // 家族首 key 在 THEMES 裡（offshoreWindZones，批 8-5）
    legend: "offshoreWindZones",
    popup: "islandPowerFacility",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "離島電網設施 14 處（澎湖／金門／馬祖／蘭嶼／綠島／琉球）—— facPrimary 的 is_island 已涵蓋後移出 sidebar",
    topics: ["能源", "電網", "離島", "orphan"],
  },

  osmSolarFarms: {
    key: "osmSolarFarms",
    section: null,
    color: "#fbbf24",
    icon: Sun,
    upstream: {
      status: "pulse_only",
      datasets: [],
      note: "not in active THEMES (stale/unused color)",
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "energy-solar-farms",
      fallbackUrl: "./geo/_empty.geojson",
    },
    // 家族首 key 在 THEMES 裡（osmWindTurbines，批 8-5）
    legend: "osmWindTurbines",
    popup: "osmSolarFarm",
    params: { count: 2, kinds: ["slider", "slider"] },
    description: "OSM 光電廠 734 處（POI centroid）—— 與 SSOT facilities 重疊後移出 sidebar",
    topics: ["能源", "再生能源", "太陽能", "orphan"],
  },

  osmPowerPlantsStatic: {
    key: "osmPowerPlantsStatic",
    section: null,
    color: "#9ca3af",
    icon: Factory,
    upstream: {
      status: "pulse_only",
      datasets: [],
      note: "not in active THEMES (stale/unused color)",
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "energy-osm-power-plants-static",
      fallbackUrl: "./geo/_empty.geojson",
    },
    legend: "osmWindTurbines",
    // ⚠️ 雙生字：popup 是單數 `osmPowerPlantStatic`（key 是複數 Plants）
    popup: "osmPowerPlantStatic",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "OSM 電廠 513 處（補 IPP／小型，與 all_power_plants_v 可能重疊）—— 與 SSOT facilities 重疊後移出 sidebar",
    topics: ["能源", "電力", "發電廠", "orphan", "OWNER_ONLY"],
  },

  powerPlants: {
    key: "powerPlants",
    section: null,
    color: "#facc15",
    icon: Zap,
    upstream: {
      status: "pulse_only",
      datasets: [],
      note: "not in active THEMES (stale/unused color)",
    },
    dataClass: "C",
    source: {
      kind: "supabase",
      sourceId: "energy-power-plants",
      fallbackUrl: "./geo/_empty.geojson",
    },
    // ⚠️ **反向**：本層自己是家族首 key，THEMES 裡的 powerGenerationUnit（批 8-3）
    //    得沿用它。legend 家族跨越「在不在 THEMES」這條線，兩個方向都出現了。
    legend: "powerPlants",
    popup: "powerPlant",
    params: { count: 3, kinds: ["multiSelect", "slider", "slider"] },
    description: "legacy 單一發電廠層 all_power_plants_v 10,665 設施（fuel_type 分色 + capacity_mw 分大小）—— 已被 facPrimary 等 6 層取代後移出 sidebar",
    topics: ["能源", "電力", "發電廠", "orphan", "legacy", "OWNER_ONLY"],
  },

  powerStatusHud: {
    key: "powerStatusHud",
    section: null,
    color: "#22c55e",
    icon: Activity,
    // ⚠️ 現況出入（照抄不夾帶修正，同批 3 forestAlishanRail / 批 4 medDesert）：
    //    note 寫 "stale/unused color"，實際上**這層有真實 consumer** ——
    //    App.tsx 以 `powerStatusHud || powerRegionDemand` 合成 energyDashboardActive
    //    驅動 usePowerDashboard（5 分鐘 poll）。它不在 sidebar 是因為 KPI 性質、
    //    預定整合到 monitor 面板（layerConsistency 的 ORPHAN_LEDGER 有記）。
    upstream: {
      status: "pulse_only",
      datasets: [],
      note: "not in active THEMES (stale/unused color)",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "無 OVERLAY_REGISTRY entry：usePowerDashboard 的 fetchPowerDashboard RPC（5 分鐘 poll，cron 寫入頻率 10 分鐘）→ 渲染成 top-left 供電燈號 KPI 卡片，不是地圖圖層。與 powerRegionDemand **共用同一份 dashboard 資料**（不重複拉 RPC）。",
    },
    // 與 powerRegionDemand 共用一筆 EnergyReserveLegend entry；首 key 是 powerRegionDemand
    legend: "powerRegionDemand",
    popup: null,
    params: null,
    description: "供電燈號 KPI HUD（備轉容量率燈號，top-left 卡片；非地圖圖層）",
    topics: ["能源", "電力", "即時", "orphan"],
  },

  powerRegionDemand: {
    key: "powerRegionDemand",
    section: null,
    color: "#3b82f6",
    icon: BarChart3,
    // ⚠️ 同 powerStatusHud：note 的 "stale/unused" 與實況不符，照抄不夾帶。
    upstream: {
      status: "pulse_only",
      datasets: [],
      note: "not in active THEMES (stale/unused color)",
    },
    dataClass: "D",
    source: {
      kind: "custom",
      note: "無 OVERLAY_REGISTRY entry：usePowerRegionBarsLayer 掛 map/powerRegionBarsCustomLayer 的 WebGL CustomLayer，資料由 usePowerDashboard 的 dashboardRef 提供（與 HUD 共用，不重複拉 RPC）—— 北中南東 4 區質心柱，高 ∝ consumption_mw、色 = reserve_indicator。",
    },
    legend: "powerRegionDemand",
    popup: null,
    params: null,
    description: "北中南東 4 區用電 3D bars（高 ∝ 用電量、色 = 備轉指標）",
    topics: ["能源", "電力", "即時", "orphan"],
  },

  // ══════════ 公共生活 Public life（OSM snapshot；非完整官方清冊）══════════
  drinkingWaterPoints: { key: "drinkingWaterPoints", country: "TW", section: { theme: "基礎建設 Infrastructure", group: "公共生活 Public Life" }, ...layerName({ zh: "飲水點", alt: "Drinking Water" }), expandable: true, color: PUBLIC_LIFE_COLORS.drinkingWaterPoints, icon: Droplet, upstream: { status: "verified", datasets: [{ datasetId: "poi.public_life_osm", confidence: "MED" }], note: "OpenStreetMap snapshot exploration；非完整官方清冊。" }, dataClass: "B", source: { kind: "pmtiles", sourceId: "drinking-water-points", url: "./public_life/drinking_water_points.pmtiles", sourceLayer: "drinking_water_points", minzoom: 0, maxzoom: 14 }, legend: "drinkingWaterPoints", popup: "drinkingWaterPoints", params: { count: 2, kinds: ["slider", "slider"] }, description: "開放街圖標記的飲水點快照，探索用，不是完整官方清冊；任何縮放都保留每一筆可定位的點。", topics: ["公共生活", "OSM", "飲水"] },
  publicWasteBaskets: { key: "publicWasteBaskets", country: "TW", section: { theme: "基礎建設 Infrastructure", group: "公共生活 Public Life" }, ...layerName({ zh: "公共垃圾桶", alt: "Waste Baskets" }), expandable: true, color: PUBLIC_LIFE_COLORS.publicWasteBaskets, icon: Trash2, upstream: { status: "verified", datasets: [{ datasetId: "poi.public_life_osm", confidence: "MED" }], note: "OpenStreetMap snapshot exploration；非完整官方清冊。" }, dataClass: "A", source: { kind: "geojson", sourceId: "public-waste-baskets", url: "./public_life/public_waste_baskets.geojson" }, legend: "publicWasteBaskets", popup: "publicWasteBaskets", params: { count: 2, kinds: ["slider", "slider"] }, description: "OSM 標記公共垃圾桶的 snapshot exploration，非完整官方清冊。", topics: ["公共生活", "OSM", "廢棄物"] },
  materialRecyclingPoints: { key: "materialRecyclingPoints", country: "TW", section: { theme: "基礎建設 Infrastructure", group: "公共生活 Public Life" }, ...layerName({ zh: "資源回收點", alt: "Recycling" }), expandable: true, color: PUBLIC_LIFE_COLORS.materialRecyclingPoints, icon: Recycle, upstream: { status: "verified", datasets: [{ datasetId: "poi.public_life_osm", confidence: "MED" }], note: "OpenStreetMap snapshot exploration；materials 未標註時不推論可回收材料。" }, dataClass: "A", source: { kind: "geojson", sourceId: "material-recycling-points", url: "./public_life/material_recycling_points.geojson" }, legend: "materialRecyclingPoints", popup: "materialRecyclingPoints", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] }, description: "OSM 標記資源回收點；僅顯示來源明列的材料。", topics: ["公共生活", "OSM", "回收"] },
  disasterShelters: { key: "disasterShelters", country: "TW", section: { theme: "民防避難 Civil Defense", group: "避難設施" }, ...layerName({ zh: "預定收容處所", alt: "Disaster Shelters" }), expandable: true, color: PUBLIC_LIFE_COLORS.disasterShelters, icon: ShieldAlert, upstream: { status: "verified", datasets: [{ datasetId: "emergency_response.shelters", confidence: "HIGH" }], note: "內政部消防署 73242 預定收容處所；不代表目前已開設。" }, dataClass: "B", source: { kind: "pmtiles", sourceId: "disaster-shelters", url: "./public_life/disaster_shelters.pmtiles", sourceLayer: "disaster_shelters", minzoom: 0, maxzoom: 14 }, legend: "disasterShelters", popup: "disasterShelters", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] }, description: "全國預定天災收容處所；不代表目前已開設；任何縮放都保留每一筆有效座標。", topics: ["公共生活", "災害", "政府開放資料"] },
  playgrounds: { key: "playgrounds", country: "TW", section: { theme: "運動休閒 Sports & Leisure", group: "公園 Parks" }, ...layerName({ zh: "遊戲場", alt: "Playgrounds" }), expandable: true, color: PUBLIC_LIFE_COLORS.playgrounds, icon: PartyPopper, upstream: { status: "verified", datasets: [{ datasetId: "poi.public_life_osm", confidence: "MED" }], note: "OpenStreetMap snapshot exploration；非完整官方清冊。" }, dataClass: "A", source: { kind: "geojson", sourceId: "playgrounds", url: "./public_life/playgrounds.geojson" }, legend: "playgrounds", popup: "playgrounds", params: { count: 2, kinds: ["slider", "slider"] }, description: "OSM 遊戲場 snapshot exploration，非完整官方清冊。", topics: ["公共生活", "公園", "OSM"] },
  accessibleParkFacilities: { key: "accessibleParkFacilities", country: "TW", section: { theme: "基礎建設 Infrastructure", group: "公共生活 Public Life" }, ...layerName({ zh: "無障礙設施探索", alt: "Accessibility" }), expandable: true, color: PUBLIC_LIFE_COLORS.accessibleParkFacilities, icon: Accessibility, upstream: { status: "verified", datasets: [{ datasetId: "poi.public_life_osm", confidence: "MED" }], note: "wheelchair=yes/limited/no/unknown 依 OSM 標記；unknown 不等於 false。" }, dataClass: "B", source: { kind: "pmtiles", sourceId: "accessible-park-facilities", url: "./public_life/accessible_park_facilities.pmtiles", sourceLayer: "accessible_park_facilities", minzoom: 0, maxzoom: 14 }, legend: "accessibleParkFacilities", popup: "accessibleParkFacilities", params: { count: 5, kinds: ["multiSelect", "multiSelect", "palette", "slider", "slider"] }, description: "開放街圖廣義無障礙標記設施快照，含出入口、公廁、遊戲場、路徑與其他地點；標記不明不等於沒有無障礙；任何縮放都保留每一筆。", topics: ["公共生活", "無障礙", "OSM"] },
  bicycleSupport: { key: "bicycleSupport", country: "TW", section: { theme: "交通 Move", group: "共享運具" }, ...layerName({ zh: "自行車支援", alt: "Bicycle Support" }), expandable: true, color: PUBLIC_LIFE_COLORS.bicycleSupport, icon: Bike, upstream: { status: "verified", datasets: [{ datasetId: "poi.public_life_osm", confidence: "MED" }], note: "OpenStreetMap snapshot exploration；非完整官方清冊。" }, dataClass: "B", source: { kind: "pmtiles", sourceId: "bicycle-support", url: "./public_life/bicycle_support.pmtiles", sourceLayer: "bicycle_support", minzoom: 0, maxzoom: 14 }, legend: "bicycleSupport", popup: "bicycleSupport", params: { count: 4, kinds: ["multiSelect", "palette", "slider", "slider"] }, description: "開放街圖自行車支援設施快照，探索用，不是完整官方清冊；任何縮放都保留每一筆。", topics: ["公共生活", "自行車", "OSM"] },
  nationalParks: { key: "nationalParks", country: "TW", section: { theme: "自然保育 Conservation", group: "保護區 Protected Areas" }, ...layerName({ zh: "國家（自然）公園", alt: "National Parks" }), expandable: true, color: "#15803d", icon: TreePine, upstream: { status: "verified", datasets: [{ datasetId: "tourism.national_park_boundaries", confidence: "HIGH" }], note: "官方計畫邊界；各園版次不同，不代表即時開放或管制狀態。" }, dataClass: "B", source: [
      { kind: "pmtiles", sourceId: "national-parks", url: "./public_life/national_parks.pmtiles", sourceLayer: "national_parks", minzoom: 4, maxzoom: 12 },
      { kind: "pmtiles", sourceId: "national-parks-points", url: "./public_life/national_parks_points.pmtiles", sourceLayer: "national_parks_points", minzoom: 4, maxzoom: 10 },
    ], legend: "nationalParks", popup: "nationalParks", params: { count: 3, kinds: ["select", "slider", "slider"] }, description: "9 座國家公園 + 1 座國家自然公園的官方計畫邊界。", topics: ["環境", "保護區", "政府開放資料"] },
  visitorCentres: { key: "visitorCentres", country: "TW", section: { theme: "觀光 Tourism", group: "玩・自然 Nature" }, ...layerName({ zh: "遊客中心", alt: "Visitor Centres" }), expandable: true, color: PUBLIC_LIFE_COLORS.visitorCentres, icon: MapPinned, upstream: { status: "verified", datasets: [{ datasetId: "poi.public_life_osm", confidence: "MED" }], note: "OpenStreetMap snapshot exploration；非完整官方清冊。" }, dataClass: "A", source: { kind: "geojson", sourceId: "visitor-centres", url: "./public_life/visitor_centres.geojson" }, legend: "visitorCentres", popup: "visitorCentres", params: { count: 2, kinds: ["slider", "slider"] }, description: "OSM 遊客中心 snapshot exploration，非完整官方清冊。", topics: ["觀光", "公共生活", "OSM"] },
  publicLifeOsmCoverage: { key: "publicLifeOsmCoverage", country: "TW", section: { theme: "基礎建設 Infrastructure", group: "公共生活 Public Life" }, ...layerName({ zh: "公共生活 OSM 映射密度" }), expandable: true, color: "#2563eb", icon: Grid3x3, upstream: { status: "verified", datasets: [{ datasetId: "poi.public_life_osm", confidence: "MED" }], note: "OSM 映射密度，不是服務品質、人口覆蓋或道路可達性。" }, dataClass: "B", source: { kind: "pmtiles", sourceId: "public-life-osm-coverage", url: "./public_life/public_life_osm_coverage.pmtiles", sourceLayer: "public_life_osm_coverage", minzoom: 5, maxzoom: 11 }, legend: "publicLifeOsmCoverage", popup: "publicLifeOsmCoverage", params: { count: 1, kinds: ["slider"] }, description: "OSM 公共生活資料的觀測密度；不可解讀為服務覆蓋或可達性。", topics: ["公共生活", "OSM", "映射密度"] },

  // ══════════ 減害服務 Harm Reduction（官方名冊；座標由地址定位，少數為推估）══════════
  harmReductionNeedle: { key: "harmReductionNeedle", country: "TW", section: { theme: "醫療 Medical", group: "減害服務 Harm Reduction" }, ...layerName({ zh: "清潔針具據點", alt: "Needle & Syringe Services" }), expandable: true, color: HARM_REDUCTION_COLORS.harmReductionNeedle, icon: Syringe, upstream: { status: "verified", datasets: [{ datasetId: "harm_reduction_needle_points", confidence: "HIGH" }], note: "疾管署清潔針具執行點名冊（2026-07-14）＋縣市衛生局名單；990 點全數定位（綠島鄉衛生所、連江縣衛生局 2 點依機構名稱人工核對）。" }, dataClass: "A", source: { kind: "geojson", sourceId: "harm-reduction-needle", url: "./harm_reduction/needle_points.geojson" }, legend: "harmReductionNeedle", popup: "harmReductionNeedle", params: { count: 4, kinds: ["multiSelect", "toggle", "slider", "slider"] }, description: "清潔針具衛教諮詢站、針具自動服務機與回收桶，一個據點可同時提供多類服務。", topics: ["醫療", "減害", "公共衛生"] },
  harmReductionTreatment: { key: "harmReductionTreatment", country: "TW", section: { theme: "醫療 Medical", group: "減害服務 Harm Reduction" }, ...layerName({ zh: "替代療法與藥癮戒治", alt: "Substitution & Addiction Treatment" }), expandable: true, color: HARM_REDUCTION_COLORS.harmReductionTreatment, icon: Pill, upstream: { status: "verified", datasets: [{ datasetId: "drug_treatment_facilities", confidence: "HIGH" }], note: "衛福部指定藥癮戒治及替代治療機構名單（2026-08-31）＋data.gov.tw 133353；226 點。" }, dataClass: "A", source: { kind: "geojson", sourceId: "harm-reduction-treatment", url: "./harm_reduction/drug_treatment_facilities.geojson" }, legend: "harmReductionTreatment", popup: "harmReductionTreatment", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] }, description: "替代治療、指定藥癮戒治機構與衛星給藥點，可看美沙冬／丁基原啡因供應。", topics: ["醫療", "減害", "藥癮治療"] },
  harmReductionHivSelftest: { key: "harmReductionHivSelftest", country: "TW", section: { theme: "醫療 Medical", group: "減害服務 Harm Reduction" }, ...layerName({ zh: "愛滋自我篩檢通路", alt: "HIV Self-test Outlets" }), expandable: true, color: HARM_REDUCTION_COLORS.harmReductionHivSelftest, icon: TestTube, upstream: { status: "verified", datasets: [{ datasetId: "hiv_selftest_outlets", confidence: "HIGH" }], note: "疾管署愛滋自我篩檢通路（快照 2026-10-06）；681 點全數定位（1 點來源無地址，依名稱人工核對）；不含庫存。" }, dataClass: "A", source: { kind: "geojson", sourceId: "harm-reduction-hiv-selftest", url: "./harm_reduction/hiv_selftest_outlets.geojson" }, legend: "harmReductionHivSelftest", popup: "harmReductionHivSelftest", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] }, description: "可取得愛滋自我篩檢試劑的自動服務機與實體通路（衛生局所、藥局、醫療院所等）。", topics: ["醫療", "減害", "愛滋"] },
  harmReductionHivTesting: { key: "harmReductionHivTesting", country: "TW", section: { theme: "醫療 Medical", group: "減害服務 Harm Reduction" }, ...layerName({ zh: "愛滋篩檢與指定醫療", alt: "HIV Testing & Care" }), expandable: true, color: HARM_REDUCTION_COLORS.harmReductionHivTesting, icon: Stethoscope, upstream: { status: "verified", datasets: [{ datasetId: "hiv_testing_sites", confidence: "HIGH" }], note: "疾管署匿名篩檢（2026-09-22／07-22）、指定醫事機構與藥局（2026-07-15）、多元性別健康中心（2026-06-12）；694 點。" }, dataClass: "A", source: { kind: "geojson", sourceId: "harm-reduction-hiv-testing", url: "./harm_reduction/hiv_testing_sites.geojson" }, legend: "harmReductionHivTesting", popup: "harmReductionHivTesting", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] }, description: "匿名篩檢院所、愛滋指定醫事機構與藥局、多元性別健康中心。", topics: ["醫療", "減害", "愛滋"] },
  harmReductionPreventionCenters: { key: "harmReductionPreventionCenters", country: "TW", section: { theme: "醫療 Medical", group: "減害服務 Harm Reduction" }, ...layerName({ zh: "毒品危害防制中心", alt: "Drug Abuse Prevention Centers" }), expandable: true, color: HARM_REDUCTION_COLORS.harmReductionPreventionCenters, icon: ShieldPlus, upstream: { status: "verified", datasets: [{ datasetId: "drug_prevention_centers", confidence: "HIGH" }], note: "法務部 data.gov.tw 13717（2024-02-01）＋10091；23 處。" }, dataClass: "A", source: { kind: "geojson", sourceId: "harm-reduction-prevention-centers", url: "./harm_reduction/drug_prevention_centers.geojson" }, legend: "harmReductionPreventionCenters", popup: "harmReductionPreventionCenters", params: { count: 2, kinds: ["slider", "slider"] }, description: "各縣市毒品危害防制中心，提供個案追蹤輔導與轉介。", topics: ["醫療", "減害", "毒品防制"] },
  // ── 第二批（2026-10-06）：治療 → 預防／減害 → 社會復歸；酒駕事故掛「執法治安 › 治安態勢」──
  harmReductionAlcohol: { key: "harmReductionAlcohol", country: "TW", section: { theme: "醫療 Medical", group: "減害服務 Harm Reduction" }, ...layerName({ zh: "酒癮治療與酒駕酒癮評估", alt: "Alcohol Treatment & DUI Assessment" }), expandable: true, color: HARM_REDUCTION_COLORS.harmReductionAlcohol, icon: Wine, upstream: { status: "verified", datasets: [{ datasetId: "alcohol_treatment_facilities", confidence: "HIGH" }], note: "衛福部心理健康司酒癮治療費用補助方案及酒駕酒癮評估機構名單（2026-08-07）；135 點。" }, dataClass: "A", source: { kind: "geojson", sourceId: "harm-reduction-alcohol", url: "./harm_reduction/alcohol_treatment_facilities.geojson" }, legend: "harmReductionAlcohol", popup: "harmReductionAlcohol", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] }, description: "酒癮治療指定機構、酒癮治療費用補助方案與酒駕酒癮評估機構；popup 註明是否也提供藥癮治療。", topics: ["醫療", "減害", "酒癮"] },
  harmReductionSmokingCessation: { key: "harmReductionSmokingCessation", country: "TW", section: { theme: "醫療 Medical", group: "減害服務 Harm Reduction" }, ...layerName({ zh: "戒菸服務機構", alt: "Smoking Cessation Providers" }), expandable: true, color: HARM_REDUCTION_COLORS.harmReductionSmokingCessation, icon: CigaretteOff, upstream: { status: "verified", datasets: [{ datasetId: "smoking_cessation_providers", confidence: "HIGH" }], note: "國健署戒菸服務合約機構（2026-10-06 官網匯出，來源無版本日）；2,277 點。" }, dataClass: "A", source: { kind: "geojson", sourceId: "harm-reduction-smoking-cessation", url: "./harm_reduction/smoking_cessation_providers.geojson" }, legend: "harmReductionSmokingCessation", popup: "harmReductionSmokingCessation", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] }, description: "提供戒菸門診（給藥）或戒菸衛教的醫院、診所、藥局與衛生所。", topics: ["醫療", "減害", "戒菸"] },
  harmReductionInternetAddiction: { key: "harmReductionInternetAddiction", country: "TW", section: { theme: "醫療 Medical", group: "減害服務 Harm Reduction" }, ...layerName({ zh: "網路成癮治療資源", alt: "Internet Addiction Services" }), expandable: true, color: HARM_REDUCTION_COLORS.harmReductionInternetAddiction, icon: MonitorSmartphone, upstream: { status: "verified", datasets: [{ datasetId: "internet_addiction_services", confidence: "HIGH" }], note: "衛福部各縣市網路成癮治療服務資源表（2026-07-28）；455 點，不含連江縣；機構類型依名稱歸類。" }, dataClass: "A", source: { kind: "geojson", sourceId: "harm-reduction-internet-addiction", url: "./harm_reduction/internet_addiction_services.geojson" }, legend: "harmReductionInternetAddiction", popup: "harmReductionInternetAddiction", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] }, description: "各縣市網路成癮治療的醫療院所與心理諮商所。", topics: ["醫療", "減害", "心理健康"] },
  harmReductionPrep: { key: "harmReductionPrep", country: "TW", section: { theme: "醫療 Medical", group: "減害服務 Harm Reduction" }, ...layerName({ zh: "PrEP 服務醫院", alt: "HIV PrEP Providers" }), expandable: true, color: HARM_REDUCTION_COLORS.harmReductionPrep, icon: HeartPulse, upstream: { status: "verified", datasets: [{ datasetId: "prep_service_sites", confidence: "HIGH" }], note: "疾管署 PrEP 服務醫院名單（2026-09-02）；178 點可定位（1 點無地址未畫）。" }, dataClass: "A", source: { kind: "geojson", sourceId: "harm-reduction-prep", url: "./harm_reduction/prep_service_sites.geojson" }, legend: "harmReductionPrep", popup: "harmReductionPrep", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] }, description: "提供公費或自費愛滋暴露前預防性投藥（PrEP）的醫院與診所。", topics: ["醫療", "減害", "愛滋"] },
  harmReductionCondomOutlets: { key: "harmReductionCondomOutlets", country: "TW", section: { theme: "醫療 Medical", group: "減害服務 Harm Reduction" }, ...layerName({ zh: "保險套販售點", alt: "Condom Outlets" }), expandable: true, color: HARM_REDUCTION_COLORS.harmReductionCondomOutlets, icon: Package, upstream: { status: "verified", datasets: [{ datasetId: "condom_outlets", confidence: "HIGH" }], note: "高雄、新竹市、屏東、嘉義市 data.gov.tw（2023-08～2026-08）；74 點，僅 4 縣市。" }, dataClass: "A", source: { kind: "geojson", sourceId: "harm-reduction-condom-outlets", url: "./harm_reduction/condom_outlets.geojson" }, legend: "harmReductionCondomOutlets", popup: "harmReductionCondomOutlets", params: { count: 3, kinds: ["multiSelect", "slider", "slider"] }, description: "保險套自動販賣機與平價保險套藥局；僅高雄、新竹市、屏東、嘉義市有開放名冊。", topics: ["醫療", "減害", "性健康"] },
  harmReductionAntiDrugPharmacies: { key: "harmReductionAntiDrugPharmacies", country: "TW", section: { theme: "醫療 Medical", group: "減害服務 Harm Reduction" }, ...layerName({ zh: "社區藥局反毒站", alt: "Community Anti-drug Pharmacies" }), expandable: true, color: HARM_REDUCTION_COLORS.harmReductionAntiDrugPharmacies, icon: ShieldCheck, upstream: { status: "verified", datasets: [{ datasetId: "anti_drug_pharmacies", confidence: "HIGH" }], note: "新北 data.gov.tw 125302（2026-08-07）＋高雄 107877 的 113 年清冊；436 點，僅 2 縣市。" }, dataClass: "A", source: { kind: "geojson", sourceId: "harm-reduction-anti-drug-pharmacies", url: "./harm_reduction/anti_drug_pharmacies.geojson" }, legend: "harmReductionAntiDrugPharmacies", popup: "harmReductionAntiDrugPharmacies", params: { count: 2, kinds: ["slider", "slider"] }, description: "提供藥物濫用與戒癮資源諮詢的社區藥局；僅新北、高雄有開放名冊。", topics: ["醫療", "減害", "毒品防制"] },
  harmReductionTherapeuticCommunities: { key: "harmReductionTherapeuticCommunities", country: "TW", section: { theme: "醫療 Medical", group: "減害服務 Harm Reduction" }, ...layerName({ zh: "治療性社區與中途之家", alt: "Therapeutic Communities & Halfway Houses" }), expandable: true, color: HARM_REDUCTION_COLORS.harmReductionTherapeuticCommunities, icon: House, upstream: { status: "verified", datasets: [{ datasetId: "therapeutic_communities", confidence: "HIGH" }], note: "衛福部藥癮治療性社區／社區復健方案承辦機構（2025-07-29）；17 點可定位（2 點查無位置未畫），座標為機構辦公處。" }, dataClass: "A", source: { kind: "geojson", sourceId: "harm-reduction-therapeutic-communities", url: "./harm_reduction/therapeutic_communities.geojson" }, legend: "harmReductionTherapeuticCommunities", popup: "harmReductionTherapeuticCommunities", params: { count: 2, kinds: ["slider", "slider"] }, description: "衛福部藥癮治療性社區與社區復健方案（中途之家、自立方案）承辦機構；座標為辦公處而非安置地點。", topics: ["醫療", "減害", "藥癮治療"] },
  harmReductionAftercare: { key: "harmReductionAftercare", country: "TW", section: { theme: "醫療 Medical", group: "減害服務 Harm Reduction" }, ...layerName({ zh: "更生保護會", alt: "Offender Aftercare Offices" }), expandable: true, color: HARM_REDUCTION_COLORS.harmReductionAftercare, icon: Handshake, upstream: { status: "verified", datasets: [{ datasetId: "offender_aftercare_offices", confidence: "HIGH" }], note: "法務部 data.gov.tw 10060（2023-06-05，3 年未更新）；22 處。" }, dataClass: "A", source: { kind: "geojson", sourceId: "harm-reduction-aftercare", url: "./harm_reduction/offender_aftercare_offices.geojson" }, legend: "harmReductionAftercare", popup: "harmReductionAftercare", params: { count: 2, kinds: ["slider", "slider"] }, description: "臺灣更生保護會總會、各地分會與福建更生保護會（資料為 2023-06 版）。", topics: ["醫療", "減害", "社會復歸"] },
  harmReductionDuiCrashes: { key: "harmReductionDuiCrashes", country: "TW", section: { theme: "執法治安 Law & Order", group: "交通事故" }, ...layerName({ zh: "酒駕肇事事故", alt: "Drunk-driving Crashes" }), expandable: true, color: HARM_REDUCTION_COLORS.harmReductionDuiCrashes, icon: CarFront, upstream: { status: "verified", datasets: [{ datasetId: "dui_crash_points", confidence: "HIGH" }], note: "警政署 A1／A2 道路交通事故 107–114 年，任一當事者肇因為酒醉駕駛即收；36,814 點（3 點無座標未畫）；PMTiles z5–12。" }, dataClass: "B", source: { kind: "pmtiles", sourceId: "harm-reduction-dui-crashes", url: "./harm_reduction/dui_crash_points_lt2.pmtiles", sourceLayer: "dui_crash_points", minzoom: 5, maxzoom: 12 }, legend: "harmReductionDuiCrashes", popup: "harmReductionDuiCrashes", params: { count: 5, kinds: ["multiSelect", "multiSelect", "multiSelect", "slider", "slider"] }, description: "107–114 年 A1／A2 酒駕肇事事故點位，可依類別、年份與酒駕判定口徑篩選；可與減害服務的酒癮治療／酒駕酒癮評估機構對照。", topics: ["交通事故", "酒駕", "減害"] },

} satisfies Partial<Record<keyof LayerVisibility, LayerManifestEntry>>;

/**
 * 圖層登記簿。外國國家包（`src/countries/<cc>/manifest.ts`）載入後原地併入（B1 P5a）。
 * 型別含國家包的 key（`PackLayerKey`），但**執行期沒載入就沒有**：單一 key 一律用 `layerLookup.getLayerEntry`；
 * 需要全部國家的讀者用索引（`layerLookup`），或先 `loadAllPacks()`。
 */
export const LAYER_MANIFEST = extensibleRecord("layerManifest", STATIC_LAYER_MANIFEST) as typeof STATIC_LAYER_MANIFEST & Record<Exclude<PackLayerKey, keyof typeof STATIC_LAYER_MANIFEST>, LayerManifestEntry>;

/** Statistics presentation policy: normalize the manifest itself so every derived consumer agrees. */
export function normalizeStatisticsEntry(key: string, entry: LayerManifestEntry): void {
  if (!key.startsWith('stats')) return;
  const visual = getStatisticsVisual(key, 'label' in entry ? entry.label : undefined, entry.section?.group);
  Object.assign(entry, { icon: visual.icon, color: visual.accent });
}
for (const [key, entry] of Object.entries(STATIC_LAYER_MANIFEST)) normalizeStatisticsEntry(key, entry as LayerManifestEntry);

/** 已收進 manifest 的 key（literal union）—— 下游手寫表用它 Omit 出「還沒搬的」 */
export type ManifestKey = keyof typeof LAYER_MANIFEST;

/** runtime 用的 key 清單（測試與派生 helper 共用） */
export const MANIFEST_KEYS: ManifestKey[] = Object.keys(LAYER_MANIFEST) as ManifestKey[];

// 國家包載入（B1 P5a）：統計圖層照同一套規則改寫 icon／color，key 清單原地累加（宣告順序＝包內順序，接在最後）
// 國家包的 key 排回搬家前的宣告位置（順序提示在索引裡，由 gen-layer-index 從全部載入後的 manifest 產生）
setRecordOrder("layerManifest", (key) => layerIndexRow(key)?.mo);
onRecordExtended("layerManifest", (added) => {
  for (const [key, entry] of Object.entries(added)) normalizeStatisticsEntry(key, entry as LayerManifestEntry);
  MANIFEST_KEYS.splice(0, MANIFEST_KEYS.length, ...(Object.keys(LAYER_MANIFEST) as ManifestKey[]));
});

// ── 派生 helper：下游表用這些函式取值，不要各自 reach into LAYER_MANIFEST ──

/** LAYER_COLORS 的 manifest 分片 */
export function manifestColors(): Record<ManifestKey, string> {
  return Object.fromEntries(
    MANIFEST_KEYS.map((k) => [k, LAYER_MANIFEST[k].color]),
  ) as Record<ManifestKey, string>;
}

/** LAYER_ICONS 的 manifest 分片 */
export function manifestIcons(): Record<ManifestKey, LucideIcon> {
  return Object.fromEntries(
    MANIFEST_KEYS.map((k) => [k, LAYER_MANIFEST[k].icon]),
  ) as Record<ManifestKey, LucideIcon>;
}

/** UPSTREAM_REGISTRY 的 manifest 分片 */
export function manifestUpstream(): Record<ManifestKey, UpstreamRef> {
  return Object.fromEntries(
    MANIFEST_KEYS.map((k) => [k, LAYER_MANIFEST[k].upstream]),
  ) as Record<ManifestKey, UpstreamRef>;
}
