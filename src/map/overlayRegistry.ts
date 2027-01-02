import { countrySlot, isCountrySlot, slottedList, type CountrySlot } from "../countries/slots";
import { STORM_DRAIN_COLORS, stormDrainMinPx, stormDrainTrueSize } from "./stormDrainageStyle";
import { CATEGORY_FILTERS, categoryDefs, categoryFilterExpr, categoryMaskKey } from "../data/categoryFilters";
import { POLLING_COLOR_MODES, POLLING_DEFAULT_COLOR_MODE, POLLING_HEAT_FADE, POLLING_HEAT_PARTIES, POLLING_LEAD_COLOR, POLLING_MIN_ZOOM, POLLING_NEUTRAL_COLOR, POLLING_POINT_FADE, POLLING_ROAD_OPACITY, POLLING_TURNOUT_BREAKS, POLLING_TURNOUT_COLORS, pollingHeatRamp } from "../data/pollingStationsTypes";
import { COUNCIL_DISTRICT_COLOR } from "../data/councilDistrictsLoader";
import { SPREAD_FADE, SPREAD_MINZOOM } from "./electionSpread";
import { ELECTION_APPROX_PRECISIONS, ELECTION_CAMPS, ELECTION_CAMP_COLOR, ELECTION_GROUP_ICON_SCALE, ELECTION_HOLLOW_STATUSES, ELECTION_PAST_OPACITY, ELECTION_PAST_RADIUS, ELECTION_RING_FILL_OPACITY, ELECTION_RING_OFFSET, ELECTION_RING_STROKE, ELECTION_RING_STROKE_OPACITY, ELECTION_TIER_RADIUS } from "../data/electionEventsTypes";
import { FORESTRY_PAINT_COLORS, HIKING_TRAIL_PAINT_COLORS } from "./layerPaintColors";
import { gridRampFor, heatmapRampFor, heatmapStackFactor } from "../state/layerPalette";
import { FACILITY_STATUS_PAINT_COLORS } from "./layerPaintColors";
import { THEMED_PAINT_COLORS } from "./layerPaintColors";
import { GOV_SERVICE_PAINT_COLORS, ROAD_DRIVE_PAINT_COLORS } from "./layerPaintColors";
import { FOSSIL_PAINT_COLORS } from "./layerPaintColors";
import { INDUSTRIAL_DENSITY_DATASETS, industrialDensitySources, industrialDensityColorExpr, type IndustrialDensityKey } from "../data/industrialDensityTypes";
import type { OverlayConfig, OverlayLayerSpec } from "../types";
import { JMA_ATTRIBUTION } from "../data/jmaTypes";
import { JMA_POINT_LAYER_COLORS, jmaDiffColorExpr, jmaPhenologyCode, type JmaPhenologyLayerKey } from "../data/jmaPointTypes";
import { paramDefault } from "../data/layerParamsSpec";
import { FIRE_HYDRANT_CAT_COLOR, fireStationColorMatch } from "../data/fireTypes";
import { FLOOD_SCENARIOS, FLOOD_SCENARIO_DEFAULT, floodDepthFilter, floodScenarioUrl } from "../data/floodScenarios";
import { withPointSpec } from "./pointSpec";
import { SITE_STUDY_M_LAYER_KEYS, SITE_STUDY_M_NEUTRAL, SITE_STUDY_M_PARTS, SITE_STUDY_M_PART_LIST, type SiteStudyLayerKey } from "../data/siteStudyMTypes";
import {
  MAPCHALLENGE_DAY05_RUNS_URL, MAPCHALLENGE_DAY05_RUN_SORT_KEY, MAPCHALLENGE_DAY05_SEGMENTS_URL, MAPCHALLENGE_DAY05_SORT_KEY, MAPCHALLENGE_DAY05_TIERS,
  mapchallengeDay05KindFilter, mapchallengeDay05RunColorExpr, mapchallengeDay05ScopeAt, mapchallengeDay05TierColorExpr,
} from "../data/mapchallengeDay05Types";
import {
  MAPCHALLENGE_DAY05_GLOW, MAPCHALLENGE_DAY05_GLOW_LIGHT_FACTOR, mapchallengeDay05RunWidthExpr, mapchallengeDay05SegmentWidthExpr,
} from "../data/mapchallengeDay05Style";
import {
  MAPCHALLENGE_DAY06_COAST_URL, MAPCHALLENGE_DAY06_ERAS, MAPCHALLENGE_DAY06_LABEL_MINZOOM, MAPCHALLENGE_DAY06_LIGHTHOUSE_URL,
  MAPCHALLENGE_DAY06_LINK_DASH, MAPCHALLENGE_DAY06_STATUSES, MAPCHALLENGE_DAY06_STATUS_COLOR_EXPR, MAPCHALLENGE_DAY06_SURVIVE,
  MAPCHALLENGE_DAY06_SURVIVE_COLOR_EXPR, MAPCHALLENGE_DAY06_TAIPEI_URL, MAPCHALLENGE_DAY06_TEMPLES_URL, MAPCHALLENGE_DAY06_TEMPLE_CLASSES,
  MAPCHALLENGE_DAY06_TEMPLE_COLOR_EXPR, MAPCHALLENGE_DAY06_ZONE_FILL_OPACITY, mapchallengeDay06EraColorExpr, mapchallengeDay06TodayColor,
  mapchallengeDay06TypeFilter, MAPCHALLENGE_DAY06_TAIPEI_LABEL_MINZOOM, MAPCHALLENGE_DAY06_SAME_RING, mapchallengeDay06CoastWidthExpr,
} from "../data/mapchallengeDay06Types";
import {
  MAPCHALLENGE_DAY08_ACCESS_URL, MAPCHALLENGE_DAY08_PARK_CLASSES, MAPCHALLENGE_DAY08_PARK_FILL_OPACITY, MAPCHALLENGE_DAY08_PARKS_URL, mapchallengeDay08ParkColor, mapchallengeDay08ParkColorExpr, MAPCHALLENGE_DAY08_SITE_CLASSES, MAPCHALLENGE_DAY08_SITE_FILL_OPACITY, MAPCHALLENGE_DAY08_SITES_URL,
  mapchallengeDay08AccessColorExpr, mapchallengeDay08ScenarioAt, mapchallengeDay08SiteColorExpr, mapchallengeDay08SiteOutline,
  mapchallengeDay08SpeedAt, mapchallengeDay08TimeProp, MAPCHALLENGE_DAY08_PLAN_ATTRIBUTION,
} from "../data/mapchallengeDay08Types";
import { MAPCHALLENGE_DAY09_URL, mapchallengeDay09ColorExpr, mapchallengeDay09MetricAt } from "../data/mapchallengeDay09Types";
import {
  MAPCHALLENGE_DAY17_GLOW, MAPCHALLENGE_DAY17_GLOW_LIGHT_FACTOR, MAPCHALLENGE_DAY17_LOW_COLOR, MAPCHALLENGE_DAY17_ROADS_ATTRIBUTION, MAPCHALLENGE_DAY17_RUNS_URL,
  MAPCHALLENGE_DAY17_SEGMENTS_URL, MAPCHALLENGE_DAY17_TOP_RANK, mapchallengeDay17GlowColor, mapchallengeDay17ScopeAt, mapchallengeDay17ZeroColor,
  MAPCHALLENGE_DAY17_LED_ATTRIBUTION, MAPCHALLENGE_DAY17_LED_URL, mapchallengeDay17LedColorExpr, mapchallengeDay17LedYearAt,
} from "../data/mapchallengeDay17Types";
import { mapchallengeDay17RunWidthExpr, mapchallengeDay17SegmentWidthExpr, mapchallengeDay17TopWidthExpr } from "../data/mapchallengeDay17Style";
import {
  MAPCHALLENGE_DAY19_COMPLAINTS_ATTRIBUTION, MAPCHALLENGE_DAY19_PENALTIES_ATTRIBUTION, MAPCHALLENGE_DAY19_PENALTIES_URL, MAPCHALLENGE_DAY19_PERIODS,
  mapchallengeDay19CategoryAt, mapchallengeDay19PenaltyScopeAt, mapchallengeDay19PeriodAt,
} from "../data/mapchallengeDay19Types";
import {
  mapchallengeDay19CategoryColor, mapchallengeDay19DensOpacityExpr, mapchallengeDay19PenaltyRadiusExpr, mapchallengeDay19RatioColorExpr, mapchallengeDay19TopColorExpr,
} from "../data/mapchallengeDay19Style";
import { MAPCHALLENGE_DAY21_ATTRIBUTION, MAPCHALLENGE_DAY21_ROADS_SOURCE_LAYER, MAPCHALLENGE_DAY21_ROADS_URL, mapchallengeDay21YearAt } from "../data/mapchallengeDay21Types";
import {
  MAPCHALLENGE_DAY23_ATTRIBUTION, MAPCHALLENGE_DAY23_GLOW, MAPCHALLENGE_DAY23_RES, MAPCHALLENGE_DAY23_SWITCH_ZOOM, MAPCHALLENGE_DAY23_TERMS_URL, MAPCHALLENGE_DAY23_VARIANTS_URL,
  MAPCHALLENGE_DAY23_FOREIGN_URL, MAPCHALLENGE_DAY23_INTL, MAPCHALLENGE_DAY23_ORIGIN, MAPCHALLENGE_DAY23_PLACES_URL, mapchallengeDay23IntlTermAt,
  mapchallengeDay23ForeignAt, mapchallengeDay23GroupAt, mapchallengeDay23PlaceAt, mapchallengeDay23TermAt, mapchallengeDay23TermColor,
} from "../data/mapchallengeDay23Types";
import {
  mapchallengeDay23GlowOpacity, mapchallengeDay23RadiusExpr, mapchallengeDay23SortKeyExpr, mapchallengeDay23TermColorExpr, mapchallengeDay23TermFilter,
  mapchallengeDay23VariantColorExpr, mapchallengeDay23VariantFilter,
  mapchallengeDay23ArcOpacity, mapchallengeDay23ArcWidthExpr, mapchallengeDay23ForeignFilter, mapchallengeDay23OriginFilter, mapchallengeDay23PlaceFilter,
} from "../data/mapchallengeDay23Style";
import { mapchallengeDay21ColorExpr, mapchallengeDay21SortKeyExpr, mapchallengeDay21WidthExpr, mapchallengeDay21YearFilter } from "../data/mapchallengeDay21Style";
import {
  MAPCHALLENGE_DAY15_ATTRIBUTION, MAPCHALLENGE_DAY15_CONTACT_COLOR, MAPCHALLENGE_DAY15_MAXZOOM, MAPCHALLENGE_DAY15_MINZOOM, MAPCHALLENGE_DAY15_SOURCE_LAYER, MAPCHALLENGE_DAY15_URL,
  mapchallengeDay15ContactFilter, mapchallengeDay15HasLevel, mapchallengeDay15LevelColorExpr, mapchallengeDay15NoLevel, mapchallengeDay15QuadrantColorExpr,
  mapchallengeDay15QuadrantKnown, mapchallengeDay15QuadrantUnknown, type MapchallengeDay15Metric,
} from "../data/mapchallengeDay15Types";
import { MAPCHALLENGE_DAY04_HOTSPOT_CLASSES, MAPCHALLENGE_DAY04_R7_URL, MAPCHALLENGE_DAY04_R8_URL, mapchallengeFacilityAt, mapchallengeFacilityColorExpr, mapchallengeHotspotColorExpr, mapchallengePopulationColorExpr } from "../data/mapchallengeDay04Types";
import { RESERVOIR_WATER_COLOR, powerOutputRadiusExpr, reservoirAlertColorExpr, reservoirCapacityRadiusExpr, reservoirPctLabelExpr } from "./r6FlatEncodings";
import { withDarkContrast } from "./darkContrast";
import { withLineFillSpec } from "./lineFillSpec";
import { withRepPoints } from "./repPointOverlays";
import { COURT_TIER_COLOR_KEYS, POLICE_ISO_OVERLAP_BREAKS, POLICE_ISO_OVERLAP_COLORS, POLICE_TIER_COLOR_KEYS, PROSECUTOR_TIER_COLOR_KEYS } from "./justiceTierColors";
import { categoricalColor, categoricalNeutral, BOUNDARY_GRAY, GRADED_SEAM, POINT_ICON_PX, SUBSTATION_ICON_DIAGONAL_PX, RASTER, EXTRUSION, LABEL, poiLabelLayout, labelHaloPaint, badgeLabelLayout, mapSeamColor, TRANSFER_STATION, transferRingColor, POINT_STROKE, pointStrokePaint, pointRadius, densePointOpacity, densePointsFromZoom, heatmapMaxzoom, heatmapPaint, POINT_OPACITY, propertyValueGridHeightScale, hatchImageId, lineWidthExpr } from "./mapStyleScale";

/** 消防栓 196,094 點（20 縣市）：P-4 依點數為 10，但保留原本點 minzoom 12。 */
const FIRE_HYDRANTS_POINTS_FROM_ZOOM = densePointsFromZoom(196_094, 12);
const FIRE_HYDRANTS_OPACITY_DEFAULT = densePointOpacity(196_094);

/**
 * R5（P-4）密集點的出點縮放：第一參數＝全資料集點數（2026-10-02 量測），第二參數＝原本點的 minzoom
 * （較高者保留，不讓點比原本更早出現）。熱區畫在這個縮放以下。
 */
const DENSE_FROM = {
  trafficAccidents2025: densePointsFromZoom(403_046, 5),
  trafficAccidents2026: densePointsFromZoom(320_091, 5),
  trafficAccidentsTaichungA3: densePointsFromZoom(52_079, 5),
  jpTrafficAccidents2025: densePointsFromZoom(287_020, 5),
  pollutionPenaltyGeneral: densePointsFromZoom(248_556, 5),
  npSpeciesSites: densePointsFromZoom(144_228), // 台灣圖層延伸 B3（2026-11-20）
  coolingSpots: densePointsFromZoom(11_939, 5), // 台灣圖層補洞第一批（2026-12-23）
  trafficSignalsMultiCity: densePointsFromZoom(24_464, 5), // 台灣圖層補洞第二批（2026-12-23）
  itaiwanHotspots: densePointsFromZoom(14_719), // 通訊缺口補資料（2026-12-01）
  streetTreesNational: densePointsFromZoom(210_436),
  manufacturingCompanyPoints: densePointsFromZoom(184_944),
  pollutionFacility: densePointsFromZoom(152_246),
  pollutionPenaltyMobile: densePointsFromZoom(111_067, 5),
  streetTreesTaipei3epoch: densePointsFromZoom(105_675),
  streetTreesTaipeiDiff: densePointsFromZoom(99_527),
  factoryLocations: densePointsFromZoom(90_652),
  regulatedFacilities: densePointsFromZoom(80_732),
  wasteStopsStatic: densePointsFromZoom(73_060, 6),
  pollutionPenaltyCritical: densePointsFromZoom(55_281, 5),
  busStationsCity: densePointsFromZoom(49_989),
  agriRetail: densePointsFromZoom(37_430, 8),
  medLTC: densePointsFromZoom(31_330),
  noiseEnforcementEvents: densePointsFromZoom(29_661, 5),
  osmPowerTowers: densePointsFromZoom(26_589, 8),
  medClinic: densePointsFromZoom(23_704),
  accidentTaipei: densePointsFromZoom(22_918, 10),
  // §3.8 V-1（2026-10-31）：台灣 v2 重切檔 z7 起，≥ 1 萬點的低縮放畫熱區
  civilDefenseShelter: densePointsFromZoom(62_695, 7),
  eduCramSchool: densePointsFromZoom(17_137, 7),
  provincialRoadMileposts: densePointsFromZoom(30_098, 7),
  freewayTrafficSigns: densePointsFromZoom(51_405, 7),
  // G53 批 1（2026-11-09）：國道百公尺樁 PMTiles z5 起
  freewayHundredMeterStakes: densePointsFromZoom(10_082, 5),
  // 國道靜態批（2026-11-24）：圖磚 z11 起帶全欄位，路殺 10.7 萬點依 P-4 規則 z12 起畫點
  freewayRoadkill: densePointsFromZoom(107_156, 11),
  freewayEcoSurveyFlora: densePointsFromZoom(30_746, 11),
  freewayEcoSurveyFauna: densePointsFromZoom(84_678, 11),
  // G53 批 2／3（2026-11-10）：TEDS 點源工廠 15,996 家（顯示模式「點源工廠」）
  tedsGridEmissions: densePointsFromZoom(15_996, 4),
  placeNames: densePointsFromZoom(36_431, 7),
  agriProduceWholesale: densePointsFromZoom(22_843, 8),
  accessibleParkFacilities: densePointsFromZoom(20_870),
  religionTemples: densePointsFromZoom(19_201),
  harmReductionDuiCrashes: densePointsFromZoom(36_814),
  highwayDisasterHistory: densePointsFromZoom(16_163),
  swcbDisasterPhotoPoints: densePointsFromZoom(34_419),
  atmSitesFisc: densePointsFromZoom(27_390),
  tourHotels: densePointsFromZoom(15_654),
  medAED: densePointsFromZoom(15_490),
  busStationsIntercity: densePointsFromZoom(15_383),
  publicToilets: densePointsFromZoom(13_281, 11),
  convenienceStores: densePointsFromZoom(13_223),
  sportsSchool: densePointsFromZoom(12_221, 7),
  bicycleSupport: densePointsFromZoom(11_989),
  commonRegistrationAddresses: densePointsFromZoom(11_121, 6),
  riversideTreesTaipei: densePointsFromZoom(10_917),
} as const;

/** 共同登記地址「至少 N 家公司」門檻；點與熱區共用。 */
const commonRegistrationFilter = (p?: Record<string, number>): unknown[] => [
  ">=",
  ["to-number", ["get", "n_companies"], 0],
  p?.commonRegistrationAddressesMinCompanies ?? 5,
];

/** 行道樹變化 status 篩選（點用 opacity 歸零）→ 熱區 weight：0=全部 1=只看消失 2=只看變動。 */
function streetTreesDiffStatusWeight(filt: number): unknown {
  if (filt === 1) return ["case", ["==", ["get", "status"], "disappeared"], 1, 0];
  if (filt === 2) return ["case", ["==", ["get", "status"], "persisted"], 0, 1];
  return 1;
}

/** 行道樹三時點軌跡篩選（點用 opacity 歸零）→ 熱區 weight。 */
function streetTrees3epochTrajWeight(filtIdx: number): unknown {
  const codes = STREET_TREE_3EPOCH_TRAJ_FILTERS[filtIdx]?.codes ?? null;
  return codes ? ["match", ["get", "traj"], codes, 1, 0] : 1;
}

/**
 * R5（P-4／G-2）密集點的熱區子圖層：畫在出點縮放以下（maxzoom 見 heatmapMaxzoom），不可點擊
 * （gisClickRegistry 只登記點）。與點共用同一個透明度滑桿：熱區透明度＝0.8 ×（滑桿 ÷ 預設）。
 * - `opacity` 省略＝該層用 `opacityParam` 乘數型滑桿，由 applyLayerOpacity 統一乘上，這裡傳 1。
 * - `filter` 與點的子圖層相同（函式形式時 suffix 也要列進 rebuildOnParamChange 才會跟著更新）。
 * - `weight`：點用 opacity 歸零做篩選時，熱區改吃同條件的 `["case", 條件, 1, 0]`。
 * - `intensity`：依資料密度校正（2026-10-02：全台 z7.3／本州 z6 視角，以 heatmap kernel 離線模擬＋瀏覽器截圖對照，
 *   全台層取「頂色像素約佔熱區 11%」、日本層約 2%；只有臺北的層改在臺北 z9.3 視角取約 11%（行道樹全市均勻密集，
 *   0.03 會整片飽和）；以 fireHydrants 0.1、medClinic 1、jpReligionGsi 1 為目視定錨）。
 *   低縮放切片有抽稀的層（busStationsCity、medLTC、medAED、agri* 等）值較高是在補抽稀，不代表資料較稀。
 */
export function denseHeatmapLayer(o: {
  suffix?: string;
  pointsFromZoom: number;
  intensity: number;
  /** 熱區顏色讀哪一層的色盤選單（R7）；省略＝`opacity.layer` */
  layer?: string;
  opacity?: { layer: string; param: string };
  filter?: OverlayLayerSpec["filter"];
  weight?: (params?: Record<string, number>) => unknown;
}): OverlayLayerSpec {
  const layer = o.layer ?? o.opacity?.layer;
  if (!layer) throw new Error("denseHeatmapLayer 需要 layer（色盤選單的 layer key）");
  return {
    suffix: o.suffix ?? "heatmap",
    type: "heatmap",
    maxzoom: heatmapMaxzoom(o.pointsFromZoom),
    ...(o.filter ? { filter: o.filter } : {}),
    // R7：顏色由解析器依該層色盤＋底圖給；Q6 B：同時開 ≥2 層熱區時透明度再乘疊放倍率。
    paint: (isDark, p) => {
      let scale = 1;
      if (o.opacity) {
        const def = Number(paramDefault(o.opacity.layer, o.opacity.param));
        scale = def > 0 ? (p?.[o.opacity.param] ?? def) / def : 1;
      }
      return heatmapPaint(scale, o.intensity, o.weight ? o.weight(p) : 1, heatmapRampFor(layer, isDark), heatmapStackFactor());
    },
  };
}

/** 診所層「機構類型」篩選（0=全部、1=只看衛生所）；欄位 category 來自健保特約名冊。 */
const medClinicKindFilter = (p?: Record<string, number>): unknown[] =>
  (p?.medClinicKindIdx ?? 0) === 1 ? ["==", ["get", "category"], "health_center"] : ["all"];

/** 變電所菱形：32px 方塊轉 45°，對角寬 ≈ 45px；回傳讓對角寬＝targetPx×ratio 的 icon-size。 */
const substationIconSize = (targetPx: number, ratio: number) => (targetPx * ratio) / SUBSTATION_ICON_DIAGONAL_PX;
import { carrierColorExpression, comparisonColorExpression, comparisonGeometryFilter, comparisonStatusFilter, NETWORK_STRUCTURES_COLORS } from "../data/networkStructuresTypes";
import { ECO_NETWORK_ZONE_MATCH } from "../data/ecoNetworkZoneTypes";
import {
  OSM_COMMUNICATION_COLOR_EXPR, RIPE_ATLAS_NODE_COLOR_EXPR,
  OOKLA_GRID_META, OOKLA_TESTS_ALPHA_EXPR, ooklaSpeedColorExpr, OOKLA_FINE_TILE_ZOOM, ooklaGridFilter,
} from "../data/telecomTypes";
import { RAIL_ROUTES_URL, RAIL_ROUTES_SOURCE_ID, RAIL_ROUTES_FALLBACK_COLOR, railRoutesSystemFilter } from "../data/railRoutesTypes";
import { FOREST_RESERVE_PMTILES_URL, FOREST_RESERVE_TYPE_MATCH } from "../data/forestReserveTypes";
import { NEWS_CATEGORY_COLOR_EXPR } from "../data/newsEventTypes";
import {
  SEVERITY_COLOR_EXPR,
  PENALTY_MEDIUM_COLOR_EXPR,
  PENALTY_SEVERITY_COLORS,
  PENALTY_CRITICAL_FILTER,
  PENALTY_GENERAL_FILTER,
  PENALTY_MOBILE_FILTER,
} from "../data/pollutionTypes";
import {
  FARM_COLOR, FARM_COLOR_RAMP, FARM_SIZE_DOMAIN, FARM_RADIUS_PX, FARM_HIGHLIGHT_OPTIONS,
  OTHER_SPECIES_SIZE_DOMAIN, OTHER_SIZE_DOMAIN_DEFAULT,
  OTHER_SPECIES_COLOR_RAMP, OTHER_COLOR_RAMP_DEFAULT,
  POULTRY_HEADS, SLAUGHTER_COLOR, FEED_COLOR, MARKET_COLOR,
} from "../data/livestockTypes";
import {
  sportsCategoryColorExpr, SPORTS_LAYERS, SPORTS_AREA_DOMAIN, SPORTS_RADIUS_PX,
  SPORTS_RADIUS_FALLBACK_PX, SPORTS_CLOSED_DIM, type SportsLayerMeta,
} from "../data/sportsTypes";
import {
  availabilityColorExpr, neutralCapacityColorExpr, sourceCategoryRingExpr,
} from "../data/parkingLoader";
import {
  streetTreeSpeciesColorExpr, streetTreeDiameterColorExpr, streetTreeHeightColorExpr,
} from "../data/streetTreeColors";
import {
  protectedTreeAgeColorExpr, protectedTreeCityColorExpr, PROTECTED_TREE_CITIES,
  riversideTreeSpeciesColorExpr, RIVERSIDE_PARKS,
  taipeiParkCategoryColorExpr, TAIPEI_PARK_CATEGORIES, PARK_AREA_DOMAIN,
  streetTree3epochTrajColorExpr, streetTree3epochSpeciesColorExpr,
  streetTree3epochDiameterColorExpr, streetTree3epochHeightColorExpr,
  STREET_TREE_3EPOCH_TRAJ_FILTERS,
  streetTreeNationalSpeciesColorExpr, streetTreeNationalCityColorExpr, STREET_TREE_NATIONAL_CITIES,
  treePitTypeColorExpr, TREE_PIT_TYPES,
} from "../data/urbanOpenSpaceTypes";
import { buildingHeightColorExpr, buildingSrcColorExpr, buildingNightLightColorExpr } from "../data/buildingsGbaTypes";
import { jpBuildingHasHeightExpr, jpBuildingHeightColorExpr } from "../data/jpHeightTypes";
import {
  buildingValueColorExpr, propertyValueGridColorExpr, propertyValueGridOpacityExpr,
  propertyValueGridHeightExpr, PROPERTY_VALUE_SCALES, type PropertyValueScale,
  resolvePropertyValueGridMode, propertyValueGridPerCapitaColorExpr, propertyValueGridPerCapitaOpacityExpr,
} from "../data/propertyValueTypes";
import { canopyGiantDistColorExpr } from "../data/canopyGiantsTypes";
import { urbanFormGridColorExpr, urbanFormGridOpacityExpr } from "../data/urbanFormGridTypes";
import { resolveUrbanHeatMode, urbanHeatRasterColor } from "../data/urbanHeatTypes";
import {
  OPERA_DIST_ATTRIBUTION, OPERA_DIST_EVENTS_MAXZOOM, OPERA_DIST_EVENTS_MINZOOM, OPERA_DIST_EVENTS_SOURCE_LAYER, OPERA_DIST_EVENTS_URL,
  OPERA_DIST_QUAKE_IMAGERY, OPERA_DIST_QUAKE_IMAGERY_DEFAULT, OPERA_DIST_QUAKE_IMAGERY_MAXZOOM, OPERA_DIST_QUAKE_IMAGERY_MINZOOM,
  OPERA_DIST_QUAKE_MAXZOOM, OPERA_DIST_QUAKE_MINZOOM, OPERA_DIST_QUAKE_SOURCE_LAYER, OPERA_DIST_QUAKE_URL, OPERA_DIST_S2_ATTRIBUTION,
  operaDistEventsFilter, operaDistRecoveryColorExpr, operaDistSeverityColorExpr,
} from "../data/operaDistTypes";
import {
  LARGE_LANDSLIDE_SITES_ATTRIBUTION, LARGE_LANDSLIDE_SITES_MAXZOOM, LARGE_LANDSLIDE_SITES_MINZOOM, LARGE_LANDSLIDE_SITES_POLYGON_FROM_ZOOM,
  LARGE_LANDSLIDE_SITES_SOURCE_LAYER, LARGE_LANDSLIDE_SITES_URL, largeLandslideRecoveryColorExpr,
} from "../data/largeLandslideSitesTypes";
import { isobathBandColorExpr, isobathLineColorExpr } from "../data/isobathTypes";
import { urbanZoningColorExpr, URBAN_ZONING_CATEGORIES } from "../data/urbanZoningTypes";
import { nonUrbanZoningColorExpr, nonUrbanZoningCodeFilter } from "../data/nonUrbanZoningTypes";
import {
  mountainRescueColorExpr, mountainRescueYearFilter, rescueScaleByPersonsExpr,
  mountainHutColorExpr,
} from "../data/mountainSafetyTypes";
import {
  deityFamilyColorExpr, ancestralHallColorExpr, registryModeFilter, templeFilter,
  RELIGION_LAYER_COLORS,
} from "../data/religionTypes";
import {
  facilityTypeColorExpr, facilityFilter,
  operatorEntityColorExpr, operatorFilter,
  cemeteryZoningColorExpr,
  FUNERAL_LAYER_COLORS,
} from "../data/funeralTypes";
import {
  welfareFilter, welfarePrecisionOpacityExpr, welfarePrecisionStrokeWidthExpr,
  nursingTypeColorExpr, nursingTypeFilter, nursingBedsExpr,
  elderlyAttrColorExpr, elderlyBedsExpr,
  disabilityUsageColorExpr,
  ltcServiceColorExpr, ltcServiceFilter,
  childServiceColorExpr, childServiceFilter,
  mentalHealthColorExpr,
  WELFARE_LAYER_COLORS,
} from "../data/welfareTypes";
import {
  culturalFacilityColorExpr, CULTURAL_FACILITY_TYPES,
  culturalMuseumColorExpr, CULTURAL_MUSEUM_TYPES,
  ARTS_EVENT_ONGOING_COLOR, ARTS_EVENT_UPCOMING_COLOR, PERFORMING_VENUE_COLOR,
} from "../data/cultureTypes";
import {
  SCHOOL_LEVEL_COLORS, schoolLevelFilter, schoolLevelColorExpr,
  REMOTE_SCHOOL_FILTER, regionTypeColorExpr,
  CAMPUS_NON_SCHOOL_FILTER, campusLevelColorExpr, campusAreaColorExpr,
  CAMPUS_PMTILES_MINZOOM, CAMPUS_PMTILES_MAXZOOM,
  districtLevelFilter, districtPrecisionColorExpr, districtSeniorColorExpr,
  DISTRICT_K12_PMTILES_MINZOOM, DISTRICT_K12_PMTILES_MAXZOOM,
  kindergartenOwnershipColorExpr, cramCategoryColorExpr,
  CRAM_PMTILES_MINZOOM, CRAM_PMTILES_MAXZOOM,
  geocodeFadeOpacity, universityBubbleRadius, universityBubbleColorExpr,
  EDUCATION_LAYER_COLORS,
} from "../data/educationTypes";
import {
  TOUR_ATTRACTIONS_CATEGORY_COLOR, TOUR_HOTELS_CLASS_COLOR, TOUR_HERITAGE_CATEGORY_COLOR,
} from "../data/tourTypes";
import {
  maritimeBoundaryColorExpr, MARITIME_SOLID_LINE_KINDS,
} from "../data/maritimeBoundaryTypes";
import {
  commonRegistrationCapitalColorExpr,
  commonRegistrationRadiusExpr,
  companyCapitalQColorExpr,
  companyGridColorExpr,
  companyGridDensityColorExpr,
  COMPANY_INDUSTRY_MID_OPTIONS,
  COMPANY_GRID_SCALES,
  type CompanyGridScale,
  companyPointFiltersActive,
  companyPointFilter,
  FACTORY_LOCATION_COLOR,
  INDUSTRIAL_PARK_COLOR,
  REGULATED_FACILITY_COLOR,
  industrialParkComparisonColorExpr,
} from "../data/businessRegistryTypes";
import {
  COMPANY_DEMOGRAPHICS_SCALES, COMPANY_INDUSTRY_GROUPS, companyAgeColorExpr,
  companyIndustryDominantColorExpr, companyDemographicsDensityColorExpr, companyDemographicsSumExpr, companyIndustryFields,
} from "../data/businessDemographicsTypes";
import { IXP_REGION_COLOR_EXPR } from "../data/telecomTypes";
import { allMultiSelectBitmask, multiSelectFilter, multiSelectOpacityExpression } from "../data/multiSelectMapbox";
import { sportsRouteColor, sportsRouteFocusColor, sportsRouteFocusFilter, sportsVenueColorExpr } from "../data/sportsEventTypes";
import { GATHERING_RADIUS_MAX, GATHERING_STOPPED_ONLY, gatheringColorExpr } from "../data/publicGatheringTypes";
import {
  accessibleFacilityFilter, bicycleSupportServiceFilter, disasterShelterTypeFilter,
  publicToiletTypeFilter, recyclingMaterialFilter,
} from "../data/publicLifeTypes";
import {
  ACCESSIBILITY_STATUS_COLORS, BICYCLE_SUPPORT_COLORS, PUBLIC_LIFE_COLORS,
} from "../data/publicLifePalette";
import {
  CONDOM_OUTLET_OPTIONS, DUI_CLASS_OPTIONS, HARM_REDUCTION_COLORS, HIV_TESTING_CATEGORY_OPTIONS,
  INTERNET_SERVICE_TYPE_OPTIONS, SELFTEST_CHANNEL_OPTIONS, SMOKING_FACILITY_OPTIONS, TREATMENT_CATEGORY_OPTIONS,
  alcoholServiceFilter, categoryColorExpression, condomOutletFilter, duiCrashFilter, hivTestingCategoryFilter,
  internetServiceTypeFilter, needleServiceFilter, prepFundingFilter, selftestChannelFilter, smokingFacilityFilter,
  treatmentCategoryFilter,
} from "../data/harmReductionTypes";
import { TECH_ENFORCEMENT_EQUIP_OPTIONS, TECH_ENFORCEMENT_URL, techEnforcementFilter } from "../data/techEnforcementTypes";
import { SCHOOL_ENROLLMENT_URL, schoolEnrollmentColor, schoolEnrollmentFilter, schoolEnrollmentRadius, schoolEnrollmentStroke, SCHOOL_SORT_KEY } from "../data/schoolEnrollmentTypes";
import { LEARNING_SITES_URL, learningSitesColor, learningSitesFilter } from "../data/learningSitesTypes";
import { HOTSPOT_COLOR, HOTSPOT_URLS, TAOYUAN_REPORT_URL, hotspotRadius, hotspotYearInFile, taoyuanReportColor, taoyuanReportFillOpacity, taoyuanReportProperty } from "../data/trafficEnforcementTypes";
import {
  DISASTER_RESOURCE_HOLDER_OPTIONS, FIRING_AGENCY_OPTIONS, NUCLEAR_EPZ_KIND_OPTIONS, TAICHUNG_A3_VEHICLE_OPTIONS, TRAFFIC_ACCIDENT_CLASS_OPTIONS, TSUNAMI_SIREN_COLOR,
  disasterResourceHolderFilter, firingAgencyFilter, g36ColorExpression, nuclearEpzKindFilter, taichungA3Filter, trafficAccidentFilter,
} from "../data/safetyG36Types";
import { JP_TRAFFIC_ACCIDENT_SEVERITY_OPTIONS, jpTrafficAccidentFilter } from "../data/jpTrafficAccidentsTypes";
import {
  ANNUAL_MIN_ZOOM, LANDSLIDE_LAYER_COLORS, annualYearFilter, annualYearInNewFile, dodRiskColorExpr, dodYearFilter, highwayCategoryColorExpr, highwayDisasterFilter,
} from "../data/landslideTypes";
import {
  ANIMAL_STATUS_OPTIONS, ATLAS_LAYER_COLORS, ATLAS_LANDSLIDE_SENSITIVE_DARK, ATLAS_SLOPELAND_DARK, BEACH_LEVEL_OPTIONS, FLOOD_INFO_SOURCE_OPTIONS, FLOOD_YEARS, FREEWAY_SIGN_GROUP_OPTIONS,
  FREEWAY_SIGNS_MIN_ZOOM, GATE_KIND_OPTIONS, INTERCHANGE_TYPE_OPTIONS, ISOLATION_CAUSE_OPTIONS, MILEPOSTS_MIN_ZOOM, MONITORED_MIN_ZOOM,
  MONITOR_SERIES_OPTIONS, PLACE_CATEGORY_OPTIONS, PLACE_NAMES_MIN_ZOOM, POLLUTION_LEVEL_OPTIONS, ROAD_SIGN_SERIES_OPTIONS,
  ROAD_SIGNS_POINT_MIN_ZOOM, ROAD_SIGNS_TILE_MIN_ZOOM, RURAL_COMMUNITY_OPTIONS, RURAL_MIN_ZOOM, STRANDING_YEARS,
  STRUCTURE_CATEGORY_OPTIONS, SWCB_PHOTO_CATEGORY_OPTIONS, TURTLE_SPECIES_OPTIONS, DREDGING_STATUS_OPTIONS, COASTAL_AREA_TYPE_OPTIONS, MARINE_WILDLIFE_AREA_OPTIONS,
  EXCLUSIVE_FISHERY_STATUS_OPTIONS, SOLAR_DETECTED_TYPE_OPTIONS, RENEWABLE_PERMIT_CLASS_OPTIONS, OCCUPATIONAL_ACCIDENT_TYPE_OPTIONS, WETLAND_LEVEL_OPTIONS, WETLAND_ZONE_OPTIONS, WATER_1944_STATUS_OPTIONS, WATER_1944_POLYGON_MIN_ZOOM,
  WATER_RECREATION_KIND_OPTIONS, BATTERY_SWAP_OPERATOR_OPTIONS,
  CULTURE_COIN_CATEGORY_OPTIONS, CULTURAL_HEALTH_KIND_OPTIONS,
  DIALECT_GROUP_OPTIONS, HAKKA_ACCENT_OPTIONS, TOUR_SERVICE_SITE_OPTIONS, visitorColorExpr,
  TWC_OFFICE_TYPE_OPTIONS, TWC_FACILITY_TYPE_OPTIONS, STATE_TENDER_KIND_OPTIONS,
  ATM_INSTITUTION_OPTIONS, BRANCH_CATEGORY_OPTIONS, atmSiteFilter,
  SECURITIES_TYPE_OPTIONS, INSURANCE_TYPE_OPTIONS, securitiesFuturesFilter,
  atlasMultiSelectFilter, atlasYearFilter, ecoLevelColorExpr, ecologyColorExpr, emergencyBayColorExpr, flaggedColorExpr,
  AIR_QUALITY_ZONES_OPTIONS, NATIONAL_PARK_HAZARD_SPOTS_OPTIONS, PUBLIC_ARTWORKS_OPTIONS, COOLING_SPOTS_OPTIONS, petitionCountColorExpr, petitionPeriodFilter, airControlColorExpr,
  VOLCANO_HAZARD_POTENTIAL_OPTIONS, NATIONAL_PARK_ZONING_OPTIONS, FEEDER_HOSTING_CAPACITY_OPTIONS, TRAFFIC_SIGNALS_MULTI_CITY_OPTIONS, COAST_OIL_SENSITIVITY_OPTIONS, IRRIGATION_WATER_QUALITY_OPTIONS, DROUGHT_WELLS_OPTIONS, EAST_SCREENLINE_TRAFFIC_OPTIONS, DISUSED_RAILWAYS_OPTIONS, RAIL_STRUCTURE_OPTIONS, STATION_EXIT_OPTIONS, RAIL_YARD_OPTIONS, RAIL_POINT_OPTIONS, PORT_STRUCTURE_OPTIONS, FISHING_PORT_AREA_OPTIONS, WHARF_OPTIONS, NAV_AID_OPTIONS, FERRY_ROUTE_OPTIONS, AIRFIELD_OPTIONS, HELIPAD_OPTIONS, AIRPORT_POINT_OPTIONS, SIDEWALK_OPTIONS, CROSSING_OPTIONS, CROSSWALK_TPE_OPTIONS, FOOTBRIDGE_OPTIONS, CURB_RAMP_OPTIONS, HIGHWAY_BRIDGE_OPTIONS, CITY_DEVICE_OPTIONS, BUS_TERMINAL_OPTIONS, BUS_LANE_OPTIONS, ROPEWAY_OPTIONS, RAMP_DENSITY_OPTIONS, TUNNEL_KIND_OPTIONS, TUNNEL_VENT_OPTIONS, INDIGENOUS_TRADITIONAL_TERRITORY_OPTIONS, territoryShowFilter, volcanoScenarioFilter,
  MAILBOX_SERVICE_OPTIONS, BROADCAST_KIND_OPTIONS, WRA_CCTV_KIND_OPTIONS, TRA_CROSSING_TYPE_OPTIONS, IOCEAN_GROUP_OPTIONS, FISHING_TYPE_OPTIONS, FIREWORKS_KIND_OPTIONS, alishanRailColorExpr, mountainMobileColorExpr, ECO_HOTEL_LEVEL_OPTIONS, NAMR_BUOY_KIND_OPTIONS, NP_PARK_OPTIONS, ITAIWAN_VENUE_OPTIONS, SMOKE_FREE_VENUE_OPTIONS, SMOKING_AREA_KIND_OPTIONS, EMPLOYMENT_SITE_KIND_OPTIONS, TAX_GROUP_OPTIONS, airportSurfaceColorExpr, FREEWAY_SPECIAL_KIND_OPTIONS, FREEWAY_ROADSIDE_KIND_OPTIONS, FREEWAY_ROADKILL_GROUP_OPTIONS, FREEWAY_ECO_FACILITY_OPTIONS, FREEWAY_FAUNA_GROUP_OPTIONS, freewayRoadkillPeriodFilter, freewayRoadkillPeriodWeight, HAKKA_SCHOOL_KIND_OPTIONS, SAND_GRAVEL_REG_OPTIONS, WELFARE_POINT_KIND_OPTIONS, EV_MOTO_KIND_OPTIONS, B7_COUNTY_COVERAGE, welfareUncoveredCounties, STREETLIGHT_GRID_STEPS, streetlightLedColorExpr, ATLAS_OTHER_COLOR, type B7CoverageKey, GOV_HR_BRANCH_COLOR, GOV_HR_BRANCH_FILTER_INDEX, VIO_KIND_OPTIONS, VIO_ZONE_OPTIONS, VEG_CLASS_OPTIONS, FOREST_TYPE_OPTIONS, vegClassFilter, TEDS_VIEW_OPTIONS, TEDS_POLLUTANT_OPTIONS, TEDS_DENSITY_STEPS,
  pollutionZoneColorExpr, pollutionZoneStatusFilter, landslideEventColorExpr, landslideEventFilter,
  DEBRIS_RISK_OPTIONS,
  LAND_CHANGE_CLASS_OPTIONS, LAND_CHANGE_YEARS,
  SWC_ZONE_TYPE_OPTIONS,
  antivenomSerumFilter,
  matchColorExpr, microplasticColorExpr, triangulationColorExpr, tribeColorExpr,
} from "../data/atlasLayerTypes";
import { contourColorExpr, contourFilter, SEAWALL_MIN_ZOOM, STATION_TYPE_OPTIONS, type ContourType } from "../data/landSubsidenceTypes";
import {
  AVIATION_NOISE_ZONE_COLOR_EXPR,
  NOISE_CAPTURE_ATTRIBUTION,
  NOISE_CAPTURE_COLOR_EXPR,
  NOISE_CONTROL_ZONE_COLOR_EXPR,
  NOISE_ENFORCEMENT_COLOR_EXPR,
  NOISE_ENFORCEMENT_FILTER,
  NOISE_LAYER_COLORS,
  OFFICIAL_NOISE_COLOR_EXPR,
  SOUND_CAMERA_PRECISION_META,
  officialNoisePeriodFilter,
  soundCameraFilter,
} from "../data/noiseTypes";
import {
  DRINKING_WATER_ZONE_COLOR_EXPR, ENVIRONMENT_LAYER_COLORS, RIVER_RPI_COLOR_EXPR, RIVER_RPI_NO_DATA_COLOR, SEWAGE_UNCERTAIN_EXPR, WATER_QUALITY_STATION_COLOR_EXPR,
  riverRpiClassFilter, waterQualityStationTypeFilter,
  CEMS_STATUSES, CWA_UV_LEVELS, DIOXIN_STATION_STOPS, ENV_ALERT_COLOR, ENV_STALE_COLOR, INCINERATOR_NOX_STOPS, NUSC_GAMMA_STOPS,
  OSM_ODBL_ATTRIBUTION, PM25_MANUAL_INACTIVE_EXPR, PM25_MANUAL_STOPS, RIVER_RPI_TIDAL_VALUES, SEA_WATER_CLASS_COLOR_EXPR,
  SEA_WATER_STALE_EXPR, WATER_EFFLUENT_STATUSES, envInterpolate, envStatusColorExpr, riverRpiSegmentColorExpr,
} from "../data/environmentLayerTypes";
import { PORT_CLASS_COLOR_EXPRESSION } from "../data/transportHubTypes";
import {
  JP_ACCOMMODATION_DENSITY_ATTRIBUTION,
  JP_ACCOMMODATION_DENSITY_STOPS,
  jpAccommodationDensityColorExpr,
  JP_ACCOMMODATION_DENSITY_SCALES,
  type JpAccommodationDensityScale,
} from "../data/jpTourismTypes";
import { medicalPoiColor } from "../data/medicalPOITypes";
import { emergencyHospitalColorExpression } from "../data/emergencyHospitalTypes";

function jpAccommodationDensityOverlay(scale: JpAccommodationDensityScale): OverlayConfig {
  return {
    id: "jpAccommodationDensity",
    sourceUrl: scale.sourceUrl,
    sourceId: scale.sourceId,
    attribution: JP_ACCOMMODATION_DENSITY_ATTRIBUTION,
    pmtiles: { sourceLayer: scale.sourceLayer, minzoom: scale.minzoom, maxzoom: scale.maxzoom },
    layers: [
      {
        suffix: "fill", type: "fill",
        paint: (isDark, params) => ({
          "fill-color": jpAccommodationDensityColorExpr(gridRampFor("jpAccommodationDensity", isDark, JP_ACCOMMODATION_DENSITY_STOPS.length)),
          "fill-opacity": params?.jpAccommodationDensityOpacity ?? 0.72,
        }),
      },
      {
        suffix: "outline", type: "line", minzoom: 9,
        paint: (isDark, params) => ({
          "line-color": THEMED_PAINT_COLORS.jpAccommodationOutline[isDark ? "dark" : "light"],
          "line-width": ["interpolate", ["linear"], ["zoom"], 9, 0.15, 14, 0.55],
          "line-opacity": params?.jpAccommodationDensityOpacity ?? 0.72,
        }),
      },
    ],
  };
}

function industrialDensityOverlay(id: IndustrialDensityKey, source: ReturnType<typeof industrialDensitySources>[number]): OverlayConfig {
  const coarse = source.size === 1500;
  return {
    id, sourceId: source.sourceId, sourceUrl: source.url,
    pmtiles: { sourceLayer: source.sourceLayer, minzoom: source.minzoom, maxzoom: source.maxzoom },
    layers: [{ suffix: "fill", type: "fill", minzoom: coarse ? 4 : 10, ...(coarse ? { maxzoom: 10.01 } : {}),
      paint: (isDark, params) => {
        const opacity = params?.[`${id}Opacity`] ?? 0.85;
        return {
          "fill-color": industrialDensityColorExpr(gridRampFor(id, isDark, 7)),
          // roundZoom bridge 保持 source 活躍，精確 z10 切換可見尺度。
          "fill-opacity": coarse ? ["interpolate", ["linear"], ["zoom"], 4, opacity, 9.999, opacity, 10, 0] : opacity,
        };
      },
    }],
  };
}

function companyCapitalGridOverlay(scale: CompanyGridScale): OverlayConfig {
  const scaleIdx = Number(scale.value);
  return {
    id: "companyCapitalGrid",
    sourceUrl: scale.sourceUrl,
    sourceId: scale.sourceId,
    pmtiles: { sourceLayer: scale.sourceLayer, minzoom: scale.minzoom, maxzoom: scale.maxzoom },
    layers: [
      {
        suffix: "fill", type: "fill", minzoom: 4,
        paint: (isDark, p) => ({
          "fill-color": companyGridColorExpr(p?.companyGridModeIdx ?? 0, scaleIdx, gridRampFor("companyCapitalGrid", isDark, 7)),
          "fill-opacity": p?.companyCapitalGridOpacity ?? 0.85,
        }),
      },
      {
        suffix: "outline", type: "line", minzoom: 10,
        paint: (isDark, p) => ({
          "line-color": THEMED_PAINT_COLORS.companyGridOutline[isDark ? "dark" : "light"],
          "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.15, 14, 0.55],
          "line-opacity": p?.companyCapitalGridOpacity ?? 0.85,
        }),
      },
    ],
  };
}

/** B1 概覽：與 B2 共用格網 source，但 suffix 必須獨立，避免 Mapbox layer id 衝突。 */
function companyPointsDensityGridOverlay(scale: CompanyGridScale): OverlayConfig {
  const is1500m = scale.value === "2";
  const overviewStartZoom = is1500m ? 4 : 10;
  const overviewEndZoom = is1500m ? 10 : 12;
  return {
    id: "companyPoints",
    sourceUrl: scale.sourceUrl,
    sourceId: scale.sourceId,
    pmtiles: { sourceLayer: scale.sourceLayer, minzoom: scale.minzoom, maxzoom: scale.maxzoom },
    layers: [{
      suffix: "company-overview-density-fill", type: "fill",
      minzoom: is1500m ? 4 : 10,
      // Mapbox 的 maxzoom 為 exclusive；在交界精確停用舊格網，避免已透明的
      // fill 仍被 queryRenderedFeatures 命中而攔截下一尺度／z12 公司點擊。
      maxzoom: overviewEndZoom,
      // 格網未套用 detail filter，filters active 時絕不可顯示為篩選後總量。
      layout: (_isDark, p) => ({ visibility: companyPointFiltersActive(p) ? "none" : "visible" }),
      paint: (isDark, p) => ({
        "fill-color": companyGridDensityColorExpr(scale, gridRampFor("companyPoints", isDark, 7)),
        // 依使用者 opacity 顯示；zoom gate 必須最外層，Mapbox 才會接受 zoom expression。
        "fill-opacity": ["interpolate", ["linear"], ["zoom"],
          overviewStartZoom, (p?.companyPointsOpacity ?? 0.82),
          overviewEndZoom - 0.001, (p?.companyPointsOpacity ?? 0.82),
          overviewEndZoom, 0,
        ],
      }),
    }],
  };
}

function companyDemographicsOverlay(id: "companyIndustryDistribution" | "companyAgeStructure", scale: (typeof COMPANY_DEMOGRAPHICS_SCALES)[number]): OverlayConfig {
  const is1500m = scale.value === "1500";
  const start = is1500m ? 4 : 10;
  const end = is1500m ? 10 : undefined;
  return {
    id, sourceUrl: scale.sourceUrl, sourceId: scale.sourceId,
    pmtiles: { sourceLayer: scale.sourceLayer, minzoom: scale.minzoom, maxzoom: scale.maxzoom },
    layers: [{
      suffix: `${id}-demographics-fill`, type: "fill", minzoom: start, ...(end === undefined ? {} : { maxzoom: end + 0.01 }),
      layout: (_isDark, p) => id === "companyIndustryDistribution"
        && (p?.companyIndustryDistributionMidIdx ?? 0) === 0
        && (p?.companyIndustryGroupsMask ?? ((1 << COMPANY_INDUSTRY_GROUPS.length) - 1)) === 0
        ? { visibility: "none" } : { visibility: "visible" },
      paint: (isDark, p) => {
        const opacity = p?.[`${id}Opacity`] ?? (id === "companyAgeStructure" ? 0.85 : 0.68);
        const mask = p?.companyIndustryGroupsMask ?? 2047;
        const midIdx = p?.companyIndustryDistributionMidIdx ?? 0;
        const midCode = midIdx > 0 ? COMPANY_INDUSTRY_MID_OPTIONS[midIdx - 1]?.value : undefined;
        const color = id === "companyIndustryDistribution"
          ? (p?.companyIndustryDisplayIdx ?? 0) === 1
            ? companyDemographicsDensityColorExpr(companyDemographicsSumExpr(companyIndustryFields(mask, midCode)), scale, gridRampFor(id, isDark, 7))
            : companyIndustryDominantColorExpr(mask, midCode)
          : companyAgeColorExpr(p?.companyAgeStructureModeIdx ?? 0, gridRampFor(id, isDark, 7));
        const zoomOpacity: number | unknown[] = end === undefined
          ? opacity
          : ["interpolate", ["linear"], ["zoom"], start, opacity, end - 0.001, opacity, end, 0];
        return { "fill-color": color, "fill-opacity": zoomOpacity };
      },
    }],
  };
}

/**
 * 🎓 教育：總覽層 schools ＋ 5 個分級 ＋ 偏遠層，六者共用同一個 sourceId。
 * hydrateOverlayIfNeeded 以 sourceId 去重，所以 2.5MB 的 schools.geojson 只 fetch 一次，
 * 而 addOverlay 有 `if (!map.getSource(...))` 守衛、關層走 visibility:"none" 不拔 source，
 * 因此任一層開關都不會影響其他層。
 * ⚠️ 改這個常數要同步 useMapInteraction.ts 的 layer id 字串（`${sourceId}-${suffix}`）。
 */
const EDU_SCHOOLS_SOURCE = "edu-schools";

/**
 * 教育點層共用 paint（5 個分級層 + 偏遠層）。
 * 尺寸走 UX baseline 的「1k~10k 點」級距；`sizeBoost` 給筆數極少的分級（特教 28 點）放大，
 * 否則全台視野下根本找不到。opacity / scale 由六層共用的一組 param 控制。
 */
function eduSchoolCirclePaint(color: unknown, sizeBoost = 1) {
  return (isDark: boolean, p?: Record<string, number>) => {
    const scale = (p?.schoolScale ?? 1) * sizeBoost;
    return {
      "circle-radius": [
        "interpolate", ["linear"], ["zoom"],
        6, 2.2 * scale, 10, 4 * scale, 14, 6.5 * scale, 17, 10 * scale,
      ],
      "circle-color": color,
      "circle-opacity": p?.eduSchoolsOpacity ?? 0.85,
      "circle-stroke-color": isDark ? "#0d1117" : "#ffffff",
      "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0, 10, 0.4, 14, 0.8],
    };
  };
}

/** 台北時區今日 YYYY/MM/DD（sv-SE 慣例見 useTimeline.ts:82；藝文活動進行中/未開始判斷用） */
function cultureTodayStr(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Taipei" }).replace(/-/g, "/");
}

/**
 * 台北時區今日 YYYY-MM-DD（觀光活動 tourEvents 用；activities start_time/end_time 是 ISO 時間戳，
 * 比較用 ["slice", ["get","start_time"], 0, 10] 取日期段對此字串比 → 保留連字號，**不** replace 斜線）。
 */
function tourTodayStr(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Taipei" });
}

const TOUR_HOTEL_CLASS_VALUES = ["1", "2", "3", "4"];

/** tourHotels 類別篩選：bitmask 對應 hotel_classes 的 4 個穩定類別。 */
function tourHotelsClassFilter(p?: Record<string, number>): unknown[] {
  return multiSelectFilter(
    "hotel_classes",
    p?.tourHotelsClassMask ?? allMultiSelectBitmask(TOUR_HOTEL_CLASS_VALUES),
    TOUR_HOTEL_CLASS_VALUES,
  );
}

// tourAttractions 熱度著色（annual_visitors_2024 log10 色帶；非 number（含 null）= 灰「無統計」，絕不當 0）
const TOUR_ATTRACTIONS_HEAT_COLOR: unknown[] = [
  "case",
  ["==", ["typeof", ["get", "annual_visitors_2024"]], "number"],
  ["interpolate", ["linear"],
    ["log10", ["max", ["get", "annual_visitors_2024"], 1]],
    4, "#ffe082", 5, "#ffb300", 6, "#f4511e", 7.5, "#b71c1c"],
  "#616161",
];

function publicLifePointOverlay(
  id: keyof import("../types").LayerVisibility,
  sourceUrl: string,
  sourceId: string,
  color: unknown,
  pmtiles?: { sourceLayer: string; minzoom: number; maxzoom: number },
  attribution = "© OpenStreetMap contributors (ODbL) · snapshot exploration，非完整官方清冊",
  radius: readonly [number, number] = [3, 6],
  options?: {
    filter?: (params?: Record<string, number>) => unknown[];
    labelMinzoom?: number;
    /** R5 密集點：出點縮放以下畫熱區（點數 ≥ 10k 才給）。 */
    dense?: { pointsFromZoom: number; intensity: number; weight?: (params?: Record<string, number>) => unknown };
    /** circle-sort-key（值大者畫在上層），例如讓少數嚴重事件不被大量輕微事件蓋住。 */
    sortKey?: unknown;
    /** 符合條件的點畫成空心圓（例：位置只是推定），圖例用 `hollow` 列對應。 */
    hollow?: unknown[];
  },
): OverlayConfig {
  const paramFilter = options?.filter;
  const sortLayout = options?.sortKey === undefined ? {} : { layout: { "circle-sort-key": options.sortKey } };
  const filterProps = paramFilter ? { filter: paramFilter } : {};
  const hollow = options?.hollow;
  const dense = options?.dense;
  const pointMinzoom = dense ? { minzoom: dense.pointsFromZoom } : {};
  // 透明度 fallback 跟滑桿預設一致（P-3 依點數分階）
  const opacityDefault = Number(paramDefault(id, `${id}Opacity`) ?? .85);
  const labelFilter = (params?: Record<string, number>): unknown[] => ["all",
    ...(paramFilter ? [paramFilter(params)] : []),
    ["has", "name"],
    ["!=", ["get", "name"], ""],
  ];
  // Mapbox GL production 會在 PMTiles/vector source 的 symbol placement 路徑
  // 拋出 continuePlacement undefined-length，進而中止整張地圖 render。
  // PMTiles 保留 circle/popup；名稱 label 只加在已驗證穩定的 GeoJSON source。
  const labelLayers: OverlayConfig["layers"] = pmtiles ? [] : [{
    suffix: "label", type: "symbol", minzoom: Math.max(options?.labelMinzoom ?? 14, LABEL.minZoom),
    layout: {
      "text-field": ["get", "name"],
      ...poiLabelLayout(),
      "text-font": ["DIN Pro Medium", "Arial Unicode MS Regular"],
      "text-variable-anchor": ["top", "bottom", "left", "right"],
      "text-radial-offset": .8,
      "text-max-width": 14,
      "text-optional": true,
    },
    filter: labelFilter,
    paint: (dark, p) => ({
      "text-color": dark ? "#f8fafc" : "#0f172a",
      ...labelHaloPaint(dark),
      "text-opacity": p?.[`${id}Opacity`] ?? opacityDefault,
    }),
  }];
  return { id, sourceUrl, sourceId, ...(pmtiles ? { pmtiles } : {}), attribution, rebuildOnParamChange: [...(dense && paramFilter ? ["heatmap"] : []), "glow", "circle", ...(pmtiles ? [] : ["label"])], layers: [
    ...(dense ? [denseHeatmapLayer({ ...dense, opacity: { layer: id, param: `${id}Opacity` }, ...filterProps })] : []),
    { suffix: "glow", type: "circle", ...pointMinzoom, paint: (_dark, p) => {
      const scale = p?.[`${id}Scale`] ?? 1;
      const opacity = p?.[`${id}Opacity`] ?? opacityDefault;
      return { "circle-color": color, "circle-radius": ["interpolate", ["linear"], ["zoom"], 0, Math.max(.9, radius[0] * .5) * scale, 5, radius[0] * 1.8 * scale, 12, radius[1] * 1.8 * scale], "circle-blur": .8, "circle-opacity": hollow ? ["case", hollow, 0, opacity * .28] : opacity * .28 };
    }, ...sortLayout, ...filterProps },
    { suffix: "circle", type: "circle", ...pointMinzoom, paint: (dark, p) => {
      const scale = p?.[`${id}Scale`] ?? 1;
      const opacity = p?.[`${id}Opacity`] ?? opacityDefault;
      return { "circle-color": color, "circle-radius": ["interpolate", ["linear"], ["zoom"], 0, Math.max(.7, radius[0] * .35) * scale, 5, radius[0] * scale, 12, radius[1] * scale], "circle-opacity": hollow ? ["case", hollow, opacity * .15, opacity] : opacity, "circle-stroke-color": hollow ? ["case", hollow, color, dark ? "#0f172a" : "#fff"] : dark ? "#0f172a" : "#fff", "circle-stroke-width": hollow ? ["interpolate", ["linear"], ["zoom"], 0, ["case", hollow, .5, .25], 5, ["case", hollow, 1.2, .6], 12, ["case", hollow, 2.4, 1.2]] : ["interpolate", ["linear"], ["zoom"], 0, .25, 5, .6, 12, 1.2], "circle-stroke-opacity": opacity };
    }, ...sortLayout, ...filterProps },
    ...labelLayers,
  ] };
}
/**
 * 年度全島崩塌地：2017／2018／2023／2024 在舊的 4 年合併檔，2025（114 年）是獨立單年檔——兩份各一個 config（同 id、不同 sourceId），
 * 年份 select 決定哪一份可見（隱藏的子圖層不載圖磚，不會白抓 107MB 檔）。filter 兩邊相同（year＝所選年），舊檔沒有 2025、新檔只有 2025。
 */
function landslideAnnualOverlays(): OverlayConfig[] {
  const make = (inNewFile: boolean, sourceId: string, sourceUrl: string, years: string): OverlayConfig => {
    const layout = (_dark: boolean, p?: Record<string, number>) => ({ visibility: annualYearInNewFile(p?.landslideAnnualYearIdx) === inNewFile ? "visible" : "none" });
    return {
      id: "landslideAnnual", sourceUrl, sourceId,
      pmtiles: { sourceLayer: "landslide_annual", minzoom: 6, maxzoom: 14 },
      attribution: `農業部農村發展及水土保持署 年度全島崩塌地（${years}）· 政府資料開放授權條款第1版`,
      rebuildOnParamChange: ["fill", "outline"],
      layers: [
        { suffix: "fill", type: "fill", minzoom: ANNUAL_MIN_ZOOM, layout, filter: (p) => annualYearFilter(p?.landslideAnnualYearIdx), paint: (_dark, p) => ({
          "fill-color": LANDSLIDE_LAYER_COLORS.landslideAnnual,
          "fill-opacity": p?.landslideAnnualOpacity ?? 0.55,
        }) },
        { suffix: "outline", type: "line", minzoom: ANNUAL_MIN_ZOOM, layout, filter: (p) => annualYearFilter(p?.landslideAnnualYearIdx), paint: (dark, p) => ({
          "line-color": dark ? "#fdba74" : "#7c2d12",
          "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.4, 14, 1.2],
          "line-opacity": Math.min(1, (p?.landslideAnnualOpacity ?? 0.55) + 0.3),
        }) },
      ],
    };
  };
  return [
    make(false, "landslide-annual", "./hazards/landslide_annual_swcb_20261006.pmtiles", "2017／2018／2023／2024"),
    make(true, "landslide-annual-2025", "./hazards/landslide_annual_swcb_2025_20261120.pmtiles", "2025"),
  ];
}
const PUBLIC_LIFE_OVERLAYS: OverlayConfig[] = [
  publicLifePointOverlay("drinkingWaterPoints", "./public_life/drinking_water_points.pmtiles", "drinking-water-points", PUBLIC_LIFE_COLORS.drinkingWaterPoints, { sourceLayer: "drinking_water_points", minzoom: 0, maxzoom: 14 }, undefined, undefined, { labelMinzoom: 13 }),
  publicLifePointOverlay("publicWasteBaskets", "./public_life/public_waste_baskets.geojson", "public-waste-baskets", PUBLIC_LIFE_COLORS.publicWasteBaskets, undefined, undefined, undefined, { labelMinzoom: 15 }),
  publicLifePointOverlay("materialRecyclingPoints", "./public_life/material_recycling_points.geojson", "material-recycling-points", PUBLIC_LIFE_COLORS.materialRecyclingPoints, undefined, undefined, undefined, { labelMinzoom: 14, filter: (p) => recyclingMaterialFilter(p?.materialRecyclingPointsMaterialMask) }),
  publicLifePointOverlay("disasterShelters", "./public_life/disaster_shelters.pmtiles", "disaster-shelters", PUBLIC_LIFE_COLORS.disasterShelters, { sourceLayer: "disaster_shelters", minzoom: 0, maxzoom: 14 }, "內政部消防署 data.gov.tw 73242 · 政府資料開放授權條款第1版", undefined, { labelMinzoom: 15, filter: (p) => disasterShelterTypeFilter(p?.disasterSheltersTypeMask) }),
  publicLifePointOverlay("playgrounds", "./public_life/playgrounds.geojson", "playgrounds", PUBLIC_LIFE_COLORS.playgrounds, undefined, undefined, undefined, { labelMinzoom: 14 }),
  publicLifePointOverlay("accessibleParkFacilities", "./public_life/accessible_park_facilities.pmtiles", "accessible-park-facilities", ["match", ["get", "accessibility_status"], "yes", ACCESSIBILITY_STATUS_COLORS.yes, "limited", ACCESSIBILITY_STATUS_COLORS.limited, "no", ACCESSIBILITY_STATUS_COLORS.no, ACCESSIBILITY_STATUS_COLORS.unknown], { sourceLayer: "accessible_park_facilities", minzoom: 0, maxzoom: 14 }, undefined, [2, 5], { labelMinzoom: 16, filter: (p) => accessibleFacilityFilter(p?.accessibleParkFacilitiesTypeMask, p?.accessibleParkFacilitiesStatusMask), dense: { pointsFromZoom: DENSE_FROM.accessibleParkFacilities, intensity: 0.3 } }),
  publicLifePointOverlay("bicycleSupport", "./public_life/bicycle_support.pmtiles", "bicycle-support", ["case", ["==", ["get", "has_repair"], true], BICYCLE_SUPPORT_COLORS.repair, ["==", ["get", "has_air"], true], BICYCLE_SUPPORT_COLORS.air, ["==", ["get", "has_parking"], true], BICYCLE_SUPPORT_COLORS.parking, ["==", ["get", "has_water"], true], BICYCLE_SUPPORT_COLORS.water, ["==", ["get", "has_toilet"], true], BICYCLE_SUPPORT_COLORS.toilet, BICYCLE_SUPPORT_COLORS.other], { sourceLayer: "bicycle_support", minzoom: 0, maxzoom: 14 }, undefined, [2, 5], { labelMinzoom: 14, filter: (p) => bicycleSupportServiceFilter(p?.bicycleSupportServiceMask), dense: { pointsFromZoom: DENSE_FROM.bicycleSupport, intensity: 3 } }),
  { id: "nationalParks", sourceUrl: "./public_life/national_parks.pmtiles", sourceId: "national-parks", pmtiles: { sourceLayer: "national_parks", minzoom: 4, maxzoom: 12 }, attribution: "國家公園署 / 海洋國家公園管理處 / TGOS · 政府資料開放授權條款第1版", rebuildOnParamChange: ["fill", "outline"], layers: [
    { suffix: "fill", type: "fill", paint: (_dark, p) => ({ "fill-color": "#15803d", "fill-opacity": (p?.nationalParksOpacity ?? .5) * .55 }) },
    { suffix: "outline", type: "line", paint: (_dark, p) => ({ "line-color": "#22c55e", "line-width": ["interpolate", ["linear"], ["zoom"], 4, .8, 12, 2.2], "line-opacity": p?.nationalParksOpacity ?? .5 }) },
  ] },
  publicLifePointOverlay("visitorCentres", "./public_life/visitor_centres.geojson", "visitor-centres", PUBLIC_LIFE_COLORS.visitorCentres, undefined, undefined, undefined, { labelMinzoom: 13 }),
  { id: "publicLifeOsmCoverage", sourceUrl: "./public_life/public_life_osm_coverage.pmtiles", sourceId: "public-life-osm-coverage", pmtiles: { sourceLayer: "public_life_osm_coverage", minzoom: 5, maxzoom: 11 }, attribution: "© OpenStreetMap contributors (ODbL) · 映射密度，不是服務品質、人口覆蓋或道路可達性", rebuildOnParamChange: ["fill", "outline"], layers: [
    { suffix: "fill", type: "fill", paint: (_d, p) => ({ "fill-color": ["step", ["coalesce", ["to-number", ["get", "observed_count"]], 0], "#e2e8f0", 1, "#bfdbfe", 5, "#60a5fa", 15, "#1d4ed8"], "fill-opacity": p?.publicLifeOsmCoverageOpacity ?? .55 }) },
    { suffix: "outline", type: "line", paint: (_d, p) => ({ "line-color": "#2563eb", "line-width": ["interpolate", ["linear"], ["zoom"], 4, .2, 12, .8], "line-opacity": (p?.publicLifeOsmCoverageOpacity ?? .55) * .8 }) },
  ] },
];

/** 減害服務：官方名冊 GeoJSON＋酒駕事故 PMTiles（git 管理），共用公共生活點層 helper；attribution 必須明傳（helper 預設是 OSM）。 */
/** G36（2026-10-31）消防、民防、情勢與交通事故：點層共用公共生活點層 helper（attribution 明傳），射擊公告區為面。 */
const G36_SAFETY_OVERLAYS: OverlayConfig[] = [
  { ...publicLifePointOverlay("trafficAccidents2025", "./geo/traffic_accidents_2025_v2.pmtiles", "traffic-accidents-2025", g36ColorExpression("cat", TRAFFIC_ACCIDENT_CLASS_OPTIONS), { sourceLayer: "traffic_accidents_2025", minzoom: 5, maxzoom: 12 }, "內政部警政署 114 年傷亡道路交通事故資料（2025-01-01～12-31）· 政府資料開放授權條款第1版", [2, 5], { filter: (p) => trafficAccidentFilter(p?.trafficAccidents2025ClassMask, p?.trafficAccidents2025CauseMask), dense: { pointsFromZoom: DENSE_FROM.trafficAccidents2025, intensity: 0.3 }, sortKey: ["match", ["get", "cat"], "A1", 1, 0] }), sourceUrlByParam: { param: "trafficAccidents2025PedestrianOnly", urls: ["./geo/traffic_accidents_2025_v2.pmtiles", "./geo/traffic_accidents_pedestrian_2025_v1.pmtiles"] } },
  { ...publicLifePointOverlay("trafficAccidents2026", "./geo/traffic_accidents_2026_v1.pmtiles", "traffic-accidents-2026", g36ColorExpression("cat", TRAFFIC_ACCIDENT_CLASS_OPTIONS), { sourceLayer: "traffic_accidents_2026", minzoom: 5, maxzoom: 12 }, "內政部警政署即時交通事故資料 A1／A2（2026-01-01～11-02；A1 到 11-23）· 政府資料開放授權條款第1版", [2, 5], { filter: (p) => trafficAccidentFilter(p?.trafficAccidents2026ClassMask, p?.trafficAccidents2026CauseMask), dense: { pointsFromZoom: DENSE_FROM.trafficAccidents2026, intensity: 0.3 }, sortKey: ["match", ["get", "cat"], "A1", 1, 0] }), sourceUrlByParam: { param: "trafficAccidents2026PedestrianOnly", urls: ["./geo/traffic_accidents_2026_v1.pmtiles", "./geo/traffic_accidents_pedestrian_2026_v1.pmtiles"] } },
  publicLifePointOverlay("trafficAccidentsTaichungA3", "./geo/taichung_a3_accidents_2026_v1.pmtiles", "traffic-accidents-taichung-a3", g36ColorExpression("veh_g", TAICHUNG_A3_VEHICLE_OPTIONS), { sourceLayer: "taichung_a3_accidents", minzoom: 5, maxzoom: 12 }, "臺中市政府警察局 115 年各月交通事故資料 A3（2026-01～09，僅臺中）· 政府資料開放授權條款第1版", [2, 5], { filter: (p) => taichungA3Filter(p?.trafficAccidentsTaichungA3VehicleMask), dense: { pointsFromZoom: DENSE_FROM.trafficAccidentsTaichungA3, intensity: 0.2 } }),
  // 科技執法設備（C23）：顏色＝設備類型 equip_primary；篩選＝取締項目 tag_* 布林欄（任一被選為 true）。
  publicLifePointOverlay("techEnforcement", TECH_ENFORCEMENT_URL, "tech-enforcement", g36ColorExpression("equip_primary", TECH_ENFORCEMENT_EQUIP_OPTIONS), undefined, "各縣市政府警察局科技執法設備清單（data.gov.tw 與縣市平台）· 政府資料開放授權條款第1版", [3, 6], { filter: (p) => techEnforcementFilter(p?.techEnforcementTagMask) }),
  publicLifePointOverlay("jpTrafficAccidents2025", "./world/jp_traffic_accidents_2025.pmtiles", "jp-traffic-accidents-2025", g36ColorExpression("sev", JP_TRAFFIC_ACCIDENT_SEVERITY_OPTIONS), { sourceLayer: "jp_traffic_accidents_2025", minzoom: 5, maxzoom: 12 }, "出典：警察庁ウェブサイト（交通事故統計情報のオープンデータ 2025）を加工して作成 · 公共データ利用規約第1.0版", [2, 5], { filter: (p) => jpTrafficAccidentFilter(p?.jpTrafficAccidents2025SeverityMask, p?.jpTrafficAccidents2025TypeMask), dense: { pointsFromZoom: DENSE_FROM.jpTrafficAccidents2025, intensity: 1 }, sortKey: ["match", ["get", "sev"], "fatal", 1, 0] }),
  publicLifePointOverlay("disasterResourceSites", "./geo/disaster_resource_sites.geojson", "disaster-resource-sites", g36ColorExpression("holder", DISASTER_RESOURCE_HOLDER_OPTIONS), undefined, "內政部消防署 救災資源資料庫（data.gov.tw 77862）· 政府資料開放授權條款第1版", undefined, { labelMinzoom: 15, filter: (p) => disasterResourceHolderFilter(p?.disasterResourceSitesHolderMask) }),
  publicLifePointOverlay("tsunamiSirens", "./hazards/tsunami_sirens.geojson", "tsunami-sirens", TSUNAMI_SIREN_COLOR, undefined, "內政部警政署 全國海嘯警報臺（data.gov.tw 34102）· 政府資料開放授權條款第1版", [3.5, 7], { labelMinzoom: 12 }),
  publicLifePointOverlay("nuclearEpzEvacuation", "./hazards/nuclear_epz_evacuation.geojson", "nuclear-epz-evacuation", g36ColorExpression("kind", NUCLEAR_EPZ_KIND_OPTIONS), undefined, "核能安全委員會 核電廠緊急應變計畫區集結點與避難收容處所（data.gov.tw 102114／102434）· 政府資料開放授權條款第1版", [3.5, 7], { labelMinzoom: 12, filter: (p) => nuclearEpzKindFilter(p?.nuclearEpzEvacuationKindMask) }),
  {
    id: "firingNoticeAreas",
    sourceUrl: "./marine/firing_notice_areas.geojson",
    sourceId: "firing-notice-areas",
    attribution: "國防部海軍司令部（data.gov.tw 136419）、海洋委員會海巡署（143315）· 政府資料開放授權條款第1版 · 公告範圍，非即時狀態",
    rebuildOnParamChange: ["fill", "outline"],
    layers: [
      { suffix: "fill", type: "fill", filter: (p) => firingAgencyFilter(p?.firingNoticeAreasAgencyMask), paint: (_dark, p) => ({ "fill-color": g36ColorExpression("agency", FIRING_AGENCY_OPTIONS), "fill-opacity": (p?.firingNoticeAreasOpacity ?? 0.6) * 0.18 }) },
      { suffix: "outline", type: "line", filter: (p) => firingAgencyFilter(p?.firingNoticeAreasAgencyMask), paint: (_dark, p) => ({ "line-color": g36ColorExpression("agency", FIRING_AGENCY_OPTIONS), "line-width": ["interpolate", ["linear"], ["zoom"], 5, 0.8, 10, 1.8], "line-dasharray": [4, 3], "line-opacity": p?.firingNoticeAreasOpacity ?? 0.6 }) },
    ],
  },
];

const HARM_REDUCTION_OVERLAYS: OverlayConfig[] = [
  publicLifePointOverlay("harmReductionNeedle", "./harm_reduction/needle_points.geojson", "harm-reduction-needle", HARM_REDUCTION_COLORS.harmReductionNeedle, undefined, "衛生福利部疾病管制署 清潔針具執行點名冊（2026-07-14）＋縣市衛生局名單", undefined, { labelMinzoom: 14, filter: (p) => needleServiceFilter(p?.harmReductionNeedleServiceMask, p?.harmReductionNeedleOnly24h) }),
  publicLifePointOverlay("harmReductionTreatment", "./harm_reduction/drug_treatment_facilities.geojson", "harm-reduction-treatment", categoryColorExpression("category", TREATMENT_CATEGORY_OPTIONS), undefined, "衛生福利部 指定藥癮戒治及替代治療機構名單（2026-08-31）＋data.gov.tw 133353", undefined, { labelMinzoom: 13, filter: (p) => treatmentCategoryFilter(p?.harmReductionTreatmentCategoryMask) }),
  publicLifePointOverlay("harmReductionHivSelftest", "./harm_reduction/hiv_selftest_outlets.geojson", "harm-reduction-hiv-selftest", categoryColorExpression("channel", SELFTEST_CHANNEL_OPTIONS), undefined, "衛生福利部疾病管制署 愛滋自我篩檢通路（快照 2026-10-06）", undefined, { labelMinzoom: 14, filter: (p) => selftestChannelFilter(p?.harmReductionHivSelftestChannelMask) }),
  publicLifePointOverlay("harmReductionHivTesting", "./harm_reduction/hiv_testing_sites.geojson", "harm-reduction-hiv-testing", categoryColorExpression("category", HIV_TESTING_CATEGORY_OPTIONS), undefined, "衛生福利部疾病管制署 匿名篩檢與愛滋指定醫事機構（2026-09-22 等）", undefined, { labelMinzoom: 14, filter: (p) => hivTestingCategoryFilter(p?.harmReductionHivTestingCategoryMask) }),
  publicLifePointOverlay("harmReductionPreventionCenters", "./harm_reduction/drug_prevention_centers.geojson", "harm-reduction-prevention-centers", HARM_REDUCTION_COLORS.harmReductionPreventionCenters, undefined, "法務部 毒品危害防制中心（data.gov.tw 13717）· 政府資料開放授權條款第1版", [4, 8], { labelMinzoom: 10 }),
  // ── 第二批（2026-10-06）──
  publicLifePointOverlay("harmReductionAlcohol", "./harm_reduction/alcohol_treatment_facilities.geojson", "harm-reduction-alcohol", HARM_REDUCTION_COLORS.harmReductionAlcohol, undefined, "衛生福利部心理健康司 酒癮治療費用補助方案機構及酒駕酒癮評估機構名單（2026-08-07）", undefined, { labelMinzoom: 13, filter: (p) => alcoholServiceFilter(p?.harmReductionAlcoholServiceMask) }),
  publicLifePointOverlay("harmReductionSmokingCessation", "./harm_reduction/smoking_cessation_providers.geojson", "harm-reduction-smoking-cessation", categoryColorExpression("facility_type", SMOKING_FACILITY_OPTIONS), undefined, "衛生福利部國民健康署 戒菸服務合約機構（2026-10-06 官網匯出）", undefined, { labelMinzoom: 15, filter: (p) => smokingFacilityFilter(p?.harmReductionSmokingCessationFacilityMask) }),
  publicLifePointOverlay("harmReductionInternetAddiction", "./harm_reduction/internet_addiction_services.geojson", "harm-reduction-internet-addiction", categoryColorExpression("service_type", INTERNET_SERVICE_TYPE_OPTIONS), undefined, "衛生福利部 各縣市網路成癮治療服務資源表（2026-07-28）", undefined, { labelMinzoom: 14, filter: (p) => internetServiceTypeFilter(p?.harmReductionInternetAddictionServiceTypeMask) }),
  publicLifePointOverlay("harmReductionPrep", "./harm_reduction/prep_service_sites.geojson", "harm-reduction-prep", HARM_REDUCTION_COLORS.harmReductionPrep, undefined, "衛生福利部疾病管制署 PrEP 服務醫院名單（2026-09-02）", undefined, { labelMinzoom: 13, filter: (p) => prepFundingFilter(p?.harmReductionPrepFundingMask) }),
  publicLifePointOverlay("harmReductionCondomOutlets", "./harm_reduction/condom_outlets.geojson", "harm-reduction-condom-outlets", categoryColorExpression("outlet_type", CONDOM_OUTLET_OPTIONS), undefined, "高雄市、新竹市、屏東縣、嘉義市政府 保險套販售點（data.gov.tw）· 政府資料開放授權條款第1版", undefined, { labelMinzoom: 14, filter: (p) => condomOutletFilter(p?.harmReductionCondomOutletsOutletTypeMask) }),
  publicLifePointOverlay("harmReductionAntiDrugPharmacies", "./harm_reduction/anti_drug_pharmacies.geojson", "harm-reduction-anti-drug-pharmacies", HARM_REDUCTION_COLORS.harmReductionAntiDrugPharmacies, undefined, "新北市政府、高雄市政府 社區藥局反毒站（data.gov.tw 125302／107877）· 政府資料開放授權條款第1版", undefined, { labelMinzoom: 14 }),
  publicLifePointOverlay("harmReductionTherapeuticCommunities", "./harm_reduction/therapeutic_communities.geojson", "harm-reduction-therapeutic-communities", HARM_REDUCTION_COLORS.harmReductionTherapeuticCommunities, undefined, "衛生福利部心理健康司 藥癮治療性社區／社區復健方案承辦機構（2025-07-29）", [4, 8], { labelMinzoom: 11 }),
  publicLifePointOverlay("harmReductionAftercare", "./harm_reduction/offender_aftercare_offices.geojson", "harm-reduction-aftercare", HARM_REDUCTION_COLORS.harmReductionAftercare, undefined, "法務部 更生保護會（data.gov.tw 10060，2023-06）· 政府資料開放授權條款第1版", [4, 8], { labelMinzoom: 10 }),
  publicLifePointOverlay("harmReductionDuiCrashes", "./harm_reduction/dui_crash_points_lt2.pmtiles", "harm-reduction-dui-crashes", categoryColorExpression("accident_class", DUI_CLASS_OPTIONS), { sourceLayer: "dui_crash_points", minzoom: 5, maxzoom: 12 }, "內政部警政署 A1／A2 道路交通事故資料（107–114 年）· 政府資料開放授權條款第1版", undefined, { filter: (p) => duiCrashFilter(p?.harmReductionDuiCrashesClassMask, p?.harmReductionDuiCrashesYearMask, p?.harmReductionDuiCrashesBasisMask), dense: { pointsFromZoom: DENSE_FROM.harmReductionDuiCrashes, intensity: 1 } }),
];

/**
 * 崩塌 4 層。潛勢區／影響範圍：git GeoJSON，依共用年度版本選單（landslideDodYearIdx，預設 115 年版）濾出單一年度，
 * 依來源 risk 上色；影響範圍以虛線外框＋較淡填色和潛勢區區分。省道歷史災情：git PMTiles 點，共用點層 helper
 * （類別色＋類別／年份多選＋密集點熱區）。年度全島崩塌地：107MB PMTiles（S3 volume），只畫單一年度、z10 起
 * （z6–z9 切片會遺漏小面，z10 起 143,511 面完整）。
 */
const LANDSLIDE_OVERLAYS: OverlayConfig[] = [
  {
    id: "landslideDodImpact",
    sourceUrl: "./hazards/landslide_dod_impact_20261201.geojson",
    sourceId: "landslide-dod-impact",
    attribution: "農業部農村發展及水土保持署 大規模崩塌影響範圍（111–115 年版）· 政府資料開放授權條款第1版",
    rebuildOnParamChange: ["fill", "outline"],
    layers: [
      { suffix: "fill", type: "fill", filter: (p) => dodYearFilter(p?.landslideDodYearIdx), paint: (_dark, p) => ({
        "fill-color": dodRiskColorExpr(),
        "fill-opacity": p?.landslideDodImpactOpacity ?? 0.35,
      }) },
      { suffix: "outline", type: "line", filter: (p) => dodYearFilter(p?.landslideDodYearIdx), paint: (_dark, p) => ({
        "line-color": dodRiskColorExpr(),
        "line-width": ["interpolate", ["linear"], ["zoom"], 8, 0.6, 14, 1.6],
        "line-dasharray": [2, 2],
        "line-opacity": Math.min(1, (p?.landslideDodImpactOpacity ?? 0.35) + 0.4),
      }) },
    ],
  },
  {
    id: "landslideDodAreas",
    sourceUrl: "./hazards/landslide_dod_areas.geojson",
    sourceId: "landslide-dod-areas",
    attribution: "農業部農村發展及水土保持署 大規模崩塌潛勢區（111–115 年版）· 政府資料開放授權條款第1版",
    rebuildOnParamChange: ["fill", "outline"],
    layers: [
      { suffix: "fill", type: "fill", filter: (p) => dodYearFilter(p?.landslideDodYearIdx), paint: (_dark, p) => ({
        "fill-color": dodRiskColorExpr(),
        "fill-opacity": p?.landslideDodAreasOpacity ?? 0.55,
      }) },
      { suffix: "outline", type: "line", filter: (p) => dodYearFilter(p?.landslideDodYearIdx), paint: (dark, p) => ({
        "line-color": dark ? "#fde68a" : "#7c2d12",
        "line-width": ["interpolate", ["linear"], ["zoom"], 8, 0.5, 14, 1.4],
        "line-opacity": Math.min(1, (p?.landslideDodAreasOpacity ?? 0.55) + 0.3),
      }) },
    ],
  },
  ...landslideAnnualOverlays(),
  publicLifePointOverlay("highwayDisasterHistory", "./hazards/highway_disaster_history.pmtiles", "highway-disaster-history", highwayCategoryColorExpr(), { sourceLayer: "highway_disaster_history", minzoom: 5, maxzoom: 12 }, "交通部公路局 道路（橋梁）歷史災情（data.gov.tw 31020）· 政府資料開放授權條款第1版", undefined, { filter: (p) => highwayDisasterFilter(p?.highwayDisasterHistoryCategoryMask, p?.highwayDisasterHistoryYearMask), dense: { pointsFromZoom: DENSE_FROM.highwayDisasterHistory, intensity: 1 } }),
];

/**
 * aquacultureWaterSatelliteMoa 的「確認／漁電共生／其他」三組類別篩選 checkbox（0/1 param，預設全開）
 * → 組成 display_class in-list filter。三組皆關閉時回傳恆假 filter（面全隱藏，而非退回顯示全部）。
 */
function moaDisplayClassFilter(p?: Record<string, number>): unknown[] {
  const classes: string[] = [];
  if ((p?.aquacultureWaterSatelliteMoaShowConfirmed ?? 1) === 1) classes.push("confirmed");
  if ((p?.aquacultureWaterSatelliteMoaShowSolar ?? 1) === 1) classes.push("solar_symbiotic");
  if ((p?.aquacultureWaterSatelliteMoaShowOther ?? 1) === 1) classes.push("unverified", "ambiguous", "mountain_suspect");
  return classes.length > 0
    ? ["in", ["get", "display_class"], ["literal", classes]]
    : ["==", ["get", "display_class"], "__none__"];
}

/**
 * aquacultureWaterUnion 的「兩版都有／只官方／只舊版」三組類別篩選 checkbox（0/1 param，預設全開）
 * → 組成 union_class in-list filter（同 moaDisplayClassFilter pattern）。
 */
function unionClassFilter(p?: Record<string, number>): unknown[] {
  const classes: string[] = [];
  if ((p?.aquacultureWaterUnionShowBoth ?? 1) === 1) classes.push("both");
  if ((p?.aquacultureWaterUnionShowMoaOnly ?? 1) === 1) classes.push("moa_only");
  if ((p?.aquacultureWaterUnionShowOsmOnly ?? 1) === 1) classes.push("osm_only");
  return classes.length > 0
    ? ["in", ["get", "union_class"], ["literal", classes]]
    : ["==", ["get", "union_class"], "__none__"];
}

const BASE_RADIUS = 5;

function hubModeLayout(param: string, mode: "polygon" | "point") {
  const expected = mode === "point" ? 1 : 0;
  return (_isDark: boolean, params?: Record<string, number>) => ({
    visibility: (params?.[param] ?? 0) === expected ? "visible" : "none",
  });
}

function hubPointLayers(
  suffixPrefix: string,
  modeParam: string,
  color: unknown,
  scaleParam: string,
  opacityParam?: string,
): OverlayConfig["layers"] {
  const opacity = (params?: Record<string, number>) => opacityParam
    ? Math.max(0, Math.min(1, params?.[opacityParam] ?? 1))
    : 1;
  return [
    {
      suffix: `${suffixPrefix}point-glow`,
      type: "circle",
      layout: hubModeLayout(modeParam, "point"),
      paint: (_isDark, params) => {
        const scale = params?.[scaleParam] ?? 1;
        return {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 7 * scale, 9, 11 * scale, 13, 16 * scale],
          "circle-color": color,
          "circle-blur": 0.8,
          "circle-opacity": 0.28 * opacity(params),
        };
      },
    },
    {
      suffix: `${suffixPrefix}point-core`,
      type: "circle",
      layout: hubModeLayout(modeParam, "point"),
      paint: (isDark, params) => {
        const scale = params?.[scaleParam] ?? 1;
        return {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 3.5 * scale, 9, 5.5 * scale, 13, 8 * scale],
          "circle-color": color,
          "circle-opacity": 0.92 * opacity(params),
          "circle-stroke-color": isDark ? "#0b1118" : "#ffffff",
          "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 5, 0.8, 12, 1.4],
          "circle-stroke-opacity": 0.9 * opacity(params),
        };
      },
    },
  ];
}

// ── 捷運站：依線著色、轉乘站白底深描邊 ──
// 資料屬性由 scripts/preprocess/build-station-points.py --enrich 寫入（line_color 取自 routes_static.geojson）。
// 半徑由 withPointSpec 的 tier M 固定（P-1），轉乘站以描邊加粗顯示；描邊讀 feature 資料，withPointSpec 會保留。
const METRO_LINE_COLOR = ["coalesce", ["get", "line_color"], ["get", "color"]];
const METRO_IS_TRANSFER = ["==", ["get", "transfer"], true];
function metroTransferCore(layer: OverlayLayerSpec): OverlayLayerSpec {
  const base = layer.paint;
  return {
    ...layer,
    paint: (isDark, params) => ({
      ...base(isDark, params),
      "circle-color": ["case", METRO_IS_TRANSFER, TRANSFER_STATION.fill, METRO_LINE_COLOR],
      "circle-stroke-color": ["case", METRO_IS_TRANSFER, transferRingColor(isDark), mapSeamColor(isDark)],
      "circle-stroke-width": ["case", METRO_IS_TRANSFER, TRANSFER_STATION.ringWidth, POINT_STROKE.width],
    }),
  };
}
function metroPointLayers(prefix: string): OverlayConfig["layers"] {
  return hubPointLayers(prefix, "metroDisplayModeIdx", METRO_LINE_COLOR, "stationScale")
    .map((l) => (l.suffix.endsWith("point-core") ? metroTransferCore(l) : l));
}

// ── 🐷 畜牧 Livestock helpers ──
// ── 設施研究 M（站主限定，四個圖層共用）：樣式只讀 feature 的 color，不寫任何類別值 ──
const SITE_STUDY_M_COLOR = ["to-color", ["get", "color"], SITE_STUDY_M_NEUTRAL] as unknown as string;
const SITE_STUDY_M_REP_MAXZOOM = 11;
const SITE_STUDY_M_OPACITY_DEFAULT = 0.85;
function siteStudyMCirclePaint(id: string, isDark: boolean, p: Record<string, number> | undefined) {
  const op = p?.[`${id}Opacity`] ?? SITE_STUDY_M_OPACITY_DEFAULT;
  return {
    "circle-radius": pointRadius("M", p?.[`${id}Scale`] ?? 1),
    "circle-color": SITE_STUDY_M_COLOR,
    "circle-opacity": op,
    ...pointStrokePaint(isDark, op / SITE_STUDY_M_OPACITY_DEFAULT),
  };
}
const FARM_SOURCE = "./geo/_empty.geojson"; // dynamicData：資料由 useLivestockLayers 讀 owner-data 私人檔後 setData

// 飼養場圓圈大小：per-species 總隻數 log 尺標（各層獨立 domain + 兩端 clamp）。
// 無 zoom 項（用戶要大小純綁數量，不隨 zoom 變）。
function farmRadius(scale: number, lo: number, hi: number): unknown[] {
  const [rMin, rMax] = FARM_RADIUS_PX;
  return [
    "interpolate", ["linear"],
    ["ln", ["max", ["to-number", ["get", "總隻數"]], 1]],
    Math.log(lo), rMin * scale,
    Math.log(hi), rMax * scale,
  ];
}

// 「其他」層依主畜種各自 size domain（鵪鶉量大、鹿量小，不共用尺標）
function otherFarmRadius(scale: number): unknown[] {
  const m: unknown[] = ["match", ["get", "主畜種"]];
  for (const [sp, dom] of Object.entries(OTHER_SPECIES_SIZE_DOMAIN)) {
    m.push(sp, farmRadius(scale, dom[0], dom[1]));
  }
  m.push(farmRadius(scale, OTHER_SIZE_DOMAIN_DEFAULT[0], OTHER_SIZE_DOMAIN_DEFAULT[1])); // default
  return m;
}

// 同色系「淺→深」依總隻數內插（越多越深）
function farmColorRamp(lo: number, hi: number, light: string, dark: string): unknown[] {
  return [
    "interpolate", ["linear"],
    ["ln", ["max", ["to-number", ["get", "總隻數"]], 1]],
    Math.log(lo), light,
    Math.log(hi), dark,
  ];
}

// 「其他」層依主畜種各自色系（domain 同 size，各物種淺→深）
function otherFarmColor(): unknown[] {
  const m: unknown[] = ["match", ["get", "主畜種"]];
  for (const [sp, dom] of Object.entries(OTHER_SPECIES_SIZE_DOMAIN)) {
    const ramp = OTHER_SPECIES_COLOR_RAMP[sp] ?? OTHER_COLOR_RAMP_DEFAULT;
    m.push(sp, farmColorRamp(dom[0], dom[1], ramp[0], ramp[1]));
  }
  m.push(farmColorRamp(OTHER_SIZE_DOMAIN_DEFAULT[0], OTHER_SIZE_DOMAIN_DEFAULT[1], OTHER_COLOR_RAMP_DEFAULT[0], OTHER_COLOR_RAMP_DEFAULT[1]));
  return m;
}

// 飼養場單層 config：4 層共用 livestock-farms source（1 次 fetch），靠 config.filter 分畜種。
function livestockFarmOverlay(
  id: "livestockFarmPig" | "livestockFarmChicken" | "livestockFarmCattle" | "livestockFarmDuck" | "livestockFarmGoose" | "livestockFarmSheep" | "livestockFarmOther",
  species: string,
  filter: unknown[],
): OverlayConfig {
  const color = FARM_COLOR[species] ?? "#9e9e9e";
  const [lo, hi]: [number, number] = FARM_SIZE_DOMAIN[id] ?? [1, 100];
  const [lightColor, darkColor] = FARM_COLOR_RAMP[species] ?? [color, color];
  // 同色系「淺→深」依總隻數內插（越多越深）；「其他」層再依主畜種各自色系
  const colorExpr: unknown[] = id === "livestockFarmOther"
    ? otherFarmColor()
    : farmColorRamp(lo, hi, lightColor, darkColor);
  const suffix = id.replace("livestockFarm", "").toLowerCase();
  return {
    id,
    sourceUrl: FARM_SOURCE,
    sourceId: "livestock-farms",
    // owner-only 動態：由 useLivestockLayers 讀站主私人檔（owner-data 家族）後 setData（見 docs/features/owner-gated-layers）；
    // sourceUrl 是共用的空 FeatureCollection（dynamicData 起手用）。
    dynamicData: true,
    filter,
    layers: [
      {
        suffix,
        type: "circle",
        minzoom: 6,
        paint: (isDark, p) => {
          const scale = p?.[`${id}Scale`] ?? 1;
          const opacity = p?.[`${id}Opacity`] ?? 0.85;
          // 品項高亮：下拉選一個種類明細品項（idx>0）→ 命中場保持正常、其他淡化
          const hIdx = p?.[`${id}HighlightIdx`] ?? 0;
          const selected = hIdx > 0 ? FARM_HIGHLIGHT_OPTIONS[id][hIdx] : undefined;
          // 基礎透明度（低精度 523 場淡化，避免誤讀為精確場址）
          const baseFill: unknown[] = ["case", ["==", ["get", "精度"], "低"], opacity * 0.35, opacity];
          const matched: unknown[] = ["in", selected ?? "", ["get", "種類明細"]];
          const fillExpr: unknown[] = selected ? ["case", matched, baseFill, opacity * 0.08] : baseFill;
          const strokeExpr: unknown[] | number = selected
            ? ["case", matched, opacity * 0.7, opacity * 0.06]
            : opacity * 0.7;
          return {
            "circle-radius": id === "livestockFarmOther" ? otherFarmRadius(scale) : farmRadius(scale, lo, hi),
            "circle-color": colorExpr,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.4, 14, 1],
            "circle-opacity": fillExpr,
            "circle-stroke-opacity": strokeExpr,
          };
        },
      },
    ],
  };
}

// ── 🏟️ 運動場館 Sports helpers ──
const SPORTS_SOURCE = "./sports/all_venues.geojson";

// 圓圈大小：area_sqm log 尺標（兩端 clamp）；area_sqm 缺值（380 筆 NULL/0）退化為固定半徑。
// 無 zoom 項（大小純綁面積，比照 livestock farmRadius）。
function sportsRadius(scale: number): unknown[] {
  const [lo, hi] = SPORTS_AREA_DOMAIN;
  const [rMin, rMax] = SPORTS_RADIUS_PX;
  const area: unknown[] = ["to-number", ["get", "area_sqm"], 0]; // null → 0
  const logSize: unknown[] = [
    "interpolate", ["linear"],
    ["ln", ["max", area, 1]],
    Math.log(lo), rMin * scale,
    Math.log(hi), rMax * scale,
  ];
  return ["case", [">", area, 0], logSize, SPORTS_RADIUS_FALLBACK_PX * scale];
}

// 單一 sublayer config：5 層共用 sports-venues source（sourceId 相同 → 只 fetch 一次），
// 靠 config.filter 分 layer 隸屬類；circle 依 category 27 類 match 分色 + open_status 淡化。
function sportsVenueOverlay(meta: SportsLayerMeta): OverlayConfig {
  const { id, layerValue, suffix } = meta;
  // R5：學校場館 1.2 萬點 → 拉遠畫熱區（config.filter 分類，熱區自動吃同一個 filter）
  const pointsFromZoom = id === "sportsSchool" ? DENSE_FROM.sportsSchool : 7;
  const opacityDefault = Number(paramDefault(id, `${id}Opacity`) ?? 0.8);
  return {
    id,
    sourceUrl: SPORTS_SOURCE,
    sourceId: "sports-venues",
    filter: ["==", ["get", "layer"], layerValue],
    layers: [
      ...(id === "sportsSchool"
        ? [denseHeatmapLayer({ suffix: `${suffix}-heatmap`, pointsFromZoom, intensity: 3, opacity: { layer: id, param: `${id}Opacity` } })]
        : []),
      {
        suffix,
        type: "circle",
        minzoom: pointsFromZoom,
        paint: (isDark, p) => {
          const scale = p?.[`${id}Scale`] ?? 1;
          const opacity = p?.[`${id}Opacity`] ?? opacityDefault;
          // open_status="不對外" 淡化（避免誤讀為可用場地）
          const closed: unknown[] = ["==", ["get", "open_status"], "不對外"];
          const fillOpacity: unknown[] = ["case", closed, opacity * SPORTS_CLOSED_DIM, opacity];
          const strokeOpacity: unknown[] = ["case", closed, opacity * SPORTS_CLOSED_DIM * 0.8, opacity * 0.7];
          return {
            "circle-radius": sportsRadius(scale),
            "circle-color": sportsCategoryColorExpr() as any,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 7, 0.3, 14, 1],
            "circle-opacity": fillOpacity,
            "circle-stroke-opacity": strokeOpacity,
          };
        },
      },
    ],
  };
}

// ── 雲林覆蓋 PMTiles factory（5 layer 共用） ──
//   nearest distance 5 級色階：0-5km 深綠 / 5-10km 草綠 / 10-20km 黃 / 20-30km 橙 / 30km+ 紅
//   gas palette：「遠 = 沒油 = 警示紅」；ev palette：「遠 = 孤島 = 警示紅」（同方向）
//   ev 將「充足區間」改低調灰，凸顯偏遠 — 與加油站視覺區隔。
type CoveragePalette = "gas" | "ev";
function coverageColorExpr(palette: CoveragePalette): unknown[] {
  if (palette === "ev") {
    return [
      "match", ["get", "band"],
      "0-5km",    "rgba(150,150,150,0.4)",
      "5-10km",   "rgba(150,150,150,0.5)",
      "10-20km",  "#F2D64B",
      "20-30km",  "#F2A516",
      "over-30km","#F23535",
      "#7F1D1D",
    ];
  }
  return [
    "match", ["get", "band"],
    "0-5km",    "#16A34A",
    "5-10km",   "#84CC16",
    "10-20km",  "#F2D64B",
    "20-30km",  "#F2A516",
    "over-30km","#F23535",
    "#7F1D1D",
  ];
}
function gasCoverageOverlay(opts: {
  id: OverlayConfig["id"];
  sourceId: string;
  pmtilesUrl: string;
  sourceLayer: string;
  opacityKey: string;
  widthKey: string;
  palette: CoveragePalette;
}): OverlayConfig[] {
  const { id, sourceId, pmtilesUrl, sourceLayer, opacityKey, widthKey, palette } = opts;
  const defaultOpacity = palette === "ev" ? 0.6 : 0.85;
  return [{
    id,
    sourceUrl: pmtilesUrl,
    sourceId,
    pmtiles: { sourceLayer, minzoom: 6, maxzoom: 12 },
    rebuildOnParamChange: [opacityKey, widthKey],
    layers: [
      {
        suffix: "line",
        type: "line",
        paint: (_isDark, params) => {
          const o = params?.[opacityKey] ?? defaultOpacity;
          const w = params?.[widthKey] ?? 0.5;
          return {
            "line-color": coverageColorExpr(palette) as any,
            "line-width": [
              "interpolate", ["linear"], ["zoom"],
              6, w,
              10, w * 2.5,
              14, w * 5,
            ],
            "line-opacity": o,
          };
        },
      },
    ],
  }];
}

// ── 房地產 REAL ESTATE factory（3 類 × {grid 150m, point}，共 2 個 PMTiles source） ──
//   grid 依 price_per_sqm_median 上色、point 依 price_per_sqm；domain 單位 NT$/m²。
//   period filter 由 useRealEstateTimeline 用 setFilter 動態切換（realtime→ALL / historical→當季）。
//   ⚠️ 不用 rebuildOnParamChange：opacity 走 paint diff（setPaintProperty），避免 rebuild 洗掉 setFilter。
type RePalette = "rental" | "sale" | "presale";
// 每類：色票（low→high）+ 含雙北 domain + 排除雙北壓縮 domain（雙北房價過高會壓縮色階）。
// 色票科學分歧/序列、high=貴=紅、low 在深色底圖可辨識。domainExcl 由資料 p99（不含雙北）決定。
export const RE_PALETTES: Record<RePalette, { colors: string[]; domain: [number, number]; domainExcl: [number, number] }> = {
  // domain ≈ 全體 p95；domainExcl ≈ 排除雙北 p95（sale max 是 3200 萬 outlier，故用 p95 封頂）
  rental:  { colors: ["#41919A", "#7DB3B8", "#B3D6D8", "#EAB49C", "#D17A57", "#B33C1B"], domain: [92, 518], domainExcl: [92, 386] },
  sale:    { colors: ["#1a9850", "#f7f7f7", "#d73027"], domain: [28480, 227802], domainExcl: [28480, 147000] },
  presale: { colors: ["#ffffb2", "#fd8d3c", "#bd0026"], domain: [72845, 387844], domainExcl: [72845, 202000] },
};
/** `colors` 省略＝RE_PALETTES 色票（買賣網格、3D 點）；租賃（6 點）與預售（3 點）網格改由色盤選單給（R7） */
function reColorExpr(palette: RePalette, field: string, excludeTaipei: boolean, colors: readonly string[] = RE_PALETTES[palette].colors): unknown[] {
  const p = RE_PALETTES[palette];
  const [lo, hi] = excludeTaipei ? p.domainExcl : p.domain;
  const n = colors.length;
  const stops = colors.flatMap((c, i) => [lo + ((hi - lo) * i) / (n - 1), c]);
  return ["interpolate", ["linear"], ["coalesce", ["get", field], 0], ...stops];
}
// ── 🏢 房地產總市值網格 factory（三尺度共用，見 OVERLAY_REGISTRY 內的接線註解）──
//   純 paint-function（無 rebuildOnParamChange，本層無 param-driven filter）：opacity / 3D /
//   對比 / 高度都是 paint property，走 setPaintProperty diff，同 urbanFormGrid 機制。
//   2D/3D 切換照 buildingsGba 慣例用「把非當前模式那層的 opacity 壓 0」而非 layout.visibility ——
//   layout.visibility 已被「尺度選擇」佔用（setOverlayVisible 是整個 config 一起切）。
/** R7：總市值 9 階／人均 8 階都由色盤選單決定（兩種模式各一個選單） */
function propertyValueGridFill(scaleIdx: number, modeIdx: number, isDark: boolean): unknown[] {
  return modeIdx === 1
    ? propertyValueGridPerCapitaColorExpr(gridRampFor("propertyValueGrid", isDark, 8, "propertyValueGridPerCapitaPalette"))
    : propertyValueGridColorExpr(scaleIdx, gridRampFor("propertyValueGrid", isDark, 9, "propertyValueGridPalette"));
}

function propertyValueGridOverlay(scale: PropertyValueScale): OverlayConfig {
  const scaleIdx = Number(scale.value);
  return {
    id: "propertyValueGrid",
    sourceUrl: scale.sourceUrl,
    sourceId: scale.sourceId,
    pmtiles: { sourceLayer: scale.sourceLayer, minzoom: scale.minzoom, maxzoom: scale.maxzoom },
    layers: [
      {
        suffix: "fill",
        type: "fill",
        paint: (isDark, p) => {
          // 有效模式（0=總市值 / 1=人均）：150m 磚沒有 pop → helper 統一回退總市值，
          // 與 UI disabled / 圖例判斷同源（SSOT propertyValueTypes.ts）
          const modeIdx = resolvePropertyValueGridMode(scaleIdx, p?.propertyValueGridModeIdx ?? 0);
          const extruded = (p?.propertyValueGridExtruded ?? 0) === 1;
          const op = p?.propertyValueGridOpacity ?? 0.7;
          return {
            "fill-color": propertyValueGridFill(scaleIdx, modeIdx, isDark) as any,
            // 3D 模式交棒給 extrusion（壓 0 隱藏，避免與立體塊 z-fighting）
            "fill-opacity": (extruded ? 0
              : modeIdx === 1 ? propertyValueGridPerCapitaOpacityExpr(op)
              : propertyValueGridOpacityExpr(op)) as any,
          };
        },
      },
      {
        suffix: "extrusion",
        type: "fill-extrusion",
        paint: (isDark, p) => {
          const modeIdx = resolvePropertyValueGridMode(scaleIdx, p?.propertyValueGridModeIdx ?? 0);
          const extruded = (p?.propertyValueGridExtruded ?? 0) === 1;
          return {
            // 人均模式只換「顏色」，extrusion 高度**維持 v_mkt**（見下方 height 註解）
            "fill-extrusion-color": propertyValueGridFill(scaleIdx, modeIdx, isDark) as any,
            // 🔵 高度=量體、顏色=強度（刻意設計，兩模式共用）：3D 高度永遠是 v_mkt 總量 ——
            //    「這格壓了多少錢」的天際線不隨模式消失；人均模式下顏色改答「平均每人多有錢」，
            //    高黃=人少錢多、高紫=人多攤薄，兩通道疊出密度語意。pop<10 灰格照常用
            //    v_mkt 立高度（值本身可信，只是人均不可靠）。
            "fill-extrusion-height": propertyValueGridHeightExpr(
              scaleIdx,
              p?.propertyValueGridContrast ?? 1.8,
              propertyValueGridHeightScale(p?.propertyValueGridElevationScale) * EXTRUSION.propertyValueHeightBase,
            ) as any,
            "fill-extrusion-base": 0,
            // ⚠️ fill-extrusion-opacity 不支援 data-driven → 只能給純數字（非 3D 模式壓 0 隱藏）；
            //    v_mkt=0 的格 height 恰為 0（FLOOR 以下 → norm 夾成 0），自然貼地不需另外淡出；
            //    人均灰格的「半透明」在 3D 同樣做不到 data-driven，僅靠 #555 色相標示
            "fill-extrusion-opacity": extruded
              ? Math.min(1, EXTRUSION.opacity * ((p?.propertyValueGridOpacity ?? 0.7) / 0.7))
              : 0,
            "fill-extrusion-vertical-gradient": EXTRUSION.verticalGradient,
          };
        },
      },
    ],
  };
}

function realEstateGridOverlay(id: OverlayConfig["id"], palette: RePalette, type: string): OverlayConfig {
  return {
    id,
    sourceUrl: "./coverage/real_estate_grid.pmtiles",
    sourceId: "re-grid",
    pmtiles: { sourceLayer: "real_estate_grid", minzoom: 6, maxzoom: 14 },
    // 初始 = realtime 全期靜態（period=ALL）；historical 模式由 hook 改成當季
    filter: ["all", ["==", ["get", "type"], type], ["==", ["get", "period"], "ALL"]],
    layers: [
      {
        suffix: `${type}-fill`,
        type: "fill",
        paint: (isDark, params) => ({
          "fill-color": reColorExpr(
            palette, "price_per_sqm_median", !!(params?.realEstateExcludeTaipei),
            (id === "realEstateRentalGrid" || id === "realEstatePresaleGrid") ? gridRampFor(id, isDark, RE_PALETTES[palette].colors.length) : undefined,
          ) as any,
          "fill-opacity": params?.realEstateOpacity ?? 0.7,
        }),
      },
      {
        suffix: `${type}-line`,
        type: "line",
        paint: (isDark) => ({
          "line-color": THEMED_PAINT_COLORS.realEstateOutline[isDark ? "dark" : "light"],
          "line-width": 0.3,
        }),
      },
    ],
  };
}

/**
 * 環境第二波點層共用 overlay：填色依資料；hollowExpr 成立（過期／停測／缺值）→ 填色透明＋灰描邊。
 * alertExpr 成立 → 紅描邊（核安會輻射 ≥0.2 μSv/h）。半徑與一般描邊由 pointSpec（POINT_TIERS）套用；
 * 這裡的描邊依資料變化（資料編碼），pointSpec 會保留。
 */
function envPointOverlay(
  id: keyof import("../types").LayerVisibility,
  sourceUrl: string,
  sourceId: string,
  colorExpr: unknown[],
  hollowExpr: unknown[],
  opts: { dynamicData?: boolean; alertExpr?: unknown[] } = {},
): OverlayConfig {
  const opacityKey = `${String(id)}Opacity`;
  return {
    id, sourceUrl, sourceId,
    ...(opts.dynamicData ? { dynamicData: true } : {}),
    layers: [{
      suffix: "circle", type: "circle", minzoom: 5, maxzoom: 22,
      paint: (isDark, p) => {
        const op = p?.[opacityKey] ?? 0.9;
        const seam = mapSeamColor(isDark);
        const strokeColor: unknown[] = opts.alertExpr
          ? ["case", hollowExpr, ENV_STALE_COLOR, opts.alertExpr, ENV_ALERT_COLOR, seam]
          : ["case", hollowExpr, ENV_STALE_COLOR, seam];
        const strokeWidth: unknown[] = opts.alertExpr
          ? ["case", hollowExpr, 1.8, opts.alertExpr, 2, 1]
          : ["case", hollowExpr, 1.8, 1];
        return {
          "circle-color": ["case", hollowExpr, ENV_STALE_COLOR, colorExpr] as unknown as string,
          "circle-opacity": ["case", hollowExpr, 0, op] as unknown as number,
          "circle-stroke-color": strokeColor as unknown as string,
          "circle-stroke-width": strokeWidth as unknown as number,
          "circle-stroke-opacity": op,
        };
      },
    }],
  };
}

// ── JMA／環境省 時間軸點位（P4）共用：季節類標籤（已觀測「10/3 +2」；未觀測「(10/3)」＝平年日）──
const JMA_SEASONAL_LABEL_MINZOOM = 6;
export function jmaSeasonalLabelLayer(opacityParam: string, opacityDefault: number, filter?: (p?: Record<string, number>) => unknown[]): OverlayLayerSpec {
  return {
    suffix: "label", type: "symbol", minzoom: JMA_SEASONAL_LABEL_MINZOOM,
    layout: {
      "text-field": ["get", "label"],
      ...poiLabelLayout(),
      "text-font": ["DIN Pro Medium", "Arial Unicode MS Regular"],
      "text-variable-anchor": ["top", "bottom", "left", "right"],
      "text-radial-offset": .8,
      "text-optional": true,
    },
    ...(filter ? { filter } : {}),
    paint: (dark, p) => ({
      "text-color": dark ? "#f8fafc" : "#0f172a",
      ...labelHaloPaint(dark),
      "text-opacity": p?.[opacityParam] ?? opacityDefault,
    }),
  };
}

/** 物候前線：已觀測＝與平年差發散色實心；未觀測＝圖層色中空（as-of 已過平年日 → 描邊加粗）。 */
function jmaPhenologyOverlay(key: JmaPhenologyLayerKey, sourceId: string): OverlayConfig {
  const idxParam = `${key}PhenomenonIdx`;
  const filter = (p?: Record<string, number>): unknown[] => ["==", ["get", "phenomenon_code"], jmaPhenologyCode(key, p?.[idxParam])];
  const observed: unknown[] = ["==", ["get", "state"], "observed"];
  const notObserved: unknown[] = ["!=", ["get", "state"], "observed"];
  const pastNormal: unknown[] = ["!=", ["get", "days_past_normal"], null];
  return {
    id: key,
    sourceUrl: "./geo/_empty.geojson",
    sourceId,
    dynamicData: true,
    attribution: JMA_ATTRIBUTION,
    rebuildOnParamChange: ["circle", "label"],
    rebuildOnParamKeys: [idxParam],
    layers: [{
      suffix: "circle", type: "circle", minzoom: 3, maxzoom: 22,
      filter,
      paint: (isDark, p) => {
        const op = p?.[`${key}Opacity`] ?? 0.9;
        const s = p?.[`${key}Scale`] ?? 1;
        return {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 4, 3.5 * s, 8, 6 * s, 12, 9 * s] as unknown as number,
          "circle-color": jmaDiffColorExpr(JMA_POINT_LAYER_COLORS[key]) as unknown as string,
          "circle-opacity": ["case", observed, op, 0] as unknown as number,
          // withPointSpec 會把 case 的 fallback 換成標準描邊 → 資料編碼一律寫在條件分支（未觀測／已過平年），fallback 給已觀測
          "circle-stroke-color": ["case", notObserved, JMA_POINT_LAYER_COLORS[key], mapSeamColor(isDark)] as unknown as string,
          "circle-stroke-width": ["case", ["all", notObserved, pastNormal], 2.4, notObserved, 1.4, 0.8] as unknown as number,
          "circle-stroke-opacity": op,
        };
      },
    }, jmaSeasonalLabelLayer(`${key}Opacity`, 0.9, filter)],
  } satisfies OverlayConfig;
}

/** 2026 選舉活動主點與精度外環共用的半徑／陣營色／已過運算式 */
function electionPointExpr(p?: Record<string, number>) {
  const scale = p?.electionEvents2026Scale ?? 1;
  const past = ["==", ["coalesce", ["get", "_past"], 0], 1];
  const base = [
    "*",
    ["match", ["get", "scale_tier"], "L", ELECTION_TIER_RADIUS.L, "M", ELECTION_TIER_RADIUS.M, ELECTION_TIER_RADIUS.S],
    ["case", past, ELECTION_PAST_RADIUS, 1],
    scale,
  ];
  const campColor = [
    "match", ["get", "camp_key"],
    ...ELECTION_CAMPS.filter((c) => c.key !== "other").flatMap((c) => [c.key, c.color]),
    ELECTION_CAMP_COLOR.other,
  ];
  return { base, campColor, past };
}

/**
 * 設施研究 M 的圖層設定（四層同一份）：顏色讀 feature 的 color（類別與色票都在檔內）。
 * 面在全國縮放下小到看不見：z11 以下另畫代表點（loader 產生的 _rep 點）；點資料直接畫圓點。
 */
function siteStudyMOverlay(id: SiteStudyLayerKey): OverlayConfig {
  const part = SITE_STUDY_M_PART_LIST.find((x) => SITE_STUDY_M_PARTS[x].layerKey === id)!;
  const k = (p: Record<string, number> | undefined) => (p?.[`${id}Opacity`] ?? SITE_STUDY_M_OPACITY_DEFAULT) / SITE_STUDY_M_OPACITY_DEFAULT;
  return {
    id,
    sourceUrl: "./geo/_empty.geojson",
    sourceId: SITE_STUDY_M_PARTS[part].sourceId,
    dynamicData: true,
    layers: [
      {
        suffix: "fill",
        type: "fill",
        filter: ["==", ["geometry-type"], "Polygon"],
        paint: (_isDark, p) => ({ "fill-color": SITE_STUDY_M_COLOR, "fill-opacity": Math.min(1, 0.5 * k(p)) }),
      },
      {
        // 面外框與線狀資料共用（no-fill-outline-color：外框一律獨立 line 子圖層）
        suffix: "outline",
        type: "line",
        filter: ["!=", ["geometry-type"], "Point"],
        paint: (_isDark, p) => ({ "line-color": SITE_STUDY_M_COLOR, "line-width": lineWidthExpr("standard"), "line-opacity": Math.min(1, k(p)) }),
      },
      {
        // 面的代表點：只在面還看不清楚的縮放顯示
        suffix: "rep",
        type: "circle",
        maxzoom: SITE_STUDY_M_REP_MAXZOOM,
        filter: ["all", ["==", ["geometry-type"], "Point"], ["==", ["coalesce", ["get", "_rep"], 0], 1]],
        paint: (isDark, p) => siteStudyMCirclePaint(id, isDark, p),
      },
      {
        suffix: "circle",
        type: "circle",
        filter: ["all", ["==", ["geometry-type"], "Point"], ["!=", ["coalesce", ["get", "_rep"], 0], 1]],
        paint: (isDark, p) => siteStudyMCirclePaint(id, isDark, p),
      },
    ],
  };
}

/** 國家包 overlay 的插槽標記（型別上當成 OverlayConfig，好放進下面各段陣列；登記簿建立時取出） */
const overlaySlot = (country: string, n: number) => countrySlot(country, n) as unknown as OverlayConfig;
void overlaySlot;

export const OVERLAY_REGISTRY: OverlayConfig[] = [
  // ── 🌡️ 都市熱島 Urban Heat（Landsat 8/9 地表溫度，雙通道值編碼 RGBA PMTiles，z6–11/512px）──
  // R = ΔT（ΔT = R/5 − 30）、G = 絕對°C（°C = G/4 + 10）、A = 有效遮罩；顏色不預烤，
  // 前端用 raster-color 動態上色，切 raster-color-mix 就能在兩種模式間切換（色票 SSOT =
  // data/urbanHeatTypes.ts）。⚠️ mix 係數 = 上游量化參數的硬編契約，上游改 offset/scale
  // 等同 breaking change（見 taipei-gis-analytics/docs/handoff/urban_heat_lst.md §6.1）。
  // maxzoom 11（資料 60m，z11 已是 38m/px；設 12 會去要不存在的磚，交給 Mapbox overzoom）。
  // raster-resampling: nearest —— R/G 是量化數值不是顏色，線性內插會在 nodata 邊界混出假值。
  // raster layer 不允許 source-layer → pmtiles 不填 sourceLayer。
  // ⚠️ 放在 registry 最前面是刻意的：addAllOverlays 依陣列順序 addLayer，順序即 z-order；
  //    全島滿版 raster 排後面會蓋掉所有 POI 圖層。
  {
    id: "urbanHeat",
    sourceUrl: "./environment/urban_heat_lst_taiwan.pmtiles",
    sourceId: "urban-heat-lst",
    pmtiles: { minzoom: 6, maxzoom: 11 },
    layers: [
      {
        suffix: "raster", type: "raster",
        paint: (_isDark, p) => {
          const mode = resolveUrbanHeatMode(p?.urbanHeatModeIdx ?? 0);
          return {
            "raster-opacity": p?.urbanHeatOpacity ?? RASTER.opacity,
            "raster-resampling": "nearest",
            "raster-fade-duration": 0,
            // 係數作用在 0–255 原始 DN（mapbox computeRasterColorMix 已含 ×255）→ raster-value = 物理值
            "raster-color-mix": [...mode.mix],
            "raster-color-range": [...mode.range],
            "raster-color": urbanHeatRasterColor(p?.urbanHeatModeIdx ?? 0),
          };
        },
      },
    ],
  },

  // ── 衛星植被擾動（實驗）：花蓮 0403 地震 太魯閣 Sentinel-2 真彩底圖（operaDistQuake 的第一個 config）──
  // 同 key 兩個 config：這裡的 raster 放 registry 前段（同 urbanHeat：raster 晚加會蓋掉 POI），恢復級距面另在 ATLAS_OVERLAYS。
  // 影像選單 operaDistQuakeImageryIdx 換檔（sourceUrlByParam：before／after／now 三檔 zoom 相同）；raster PMTiles 不填 sourceLayer。
  {
    id: "operaDistQuake",
    sourceUrl: OPERA_DIST_QUAKE_IMAGERY.find((i) => i.value === OPERA_DIST_QUAKE_IMAGERY_DEFAULT)!.url,
    sourceUrlByParam: { param: "operaDistQuakeImageryIdx", urls: OPERA_DIST_QUAKE_IMAGERY.map((i) => i.url) },
    sourceId: "opera-dist-quake-s2",
    attribution: OPERA_DIST_S2_ATTRIBUTION,
    pmtiles: { minzoom: OPERA_DIST_QUAKE_IMAGERY_MINZOOM, maxzoom: OPERA_DIST_QUAKE_IMAGERY_MAXZOOM },
    layers: [{
      suffix: "raster", type: "raster",
      paint: () => ({ "raster-opacity": 1, "raster-fade-duration": 0 }),
    }],
  },

  // ── 🌊 海底等深線 Isobath（GEBCO 2025 15″ 網格，Public Domain）──
  // 單一 tippecanoe source-layer `isobath` 混 LineString/Polygon，靠 `kind` 屬性
  // 拆兩個 mapbox layer：fill 吃 kind=band（12 段深度分帶），line 吃 kind=line
  // （11 級等深線）。fill 排在 line 之前，讓等深線疊在分帶色塊之上。
  // toggle（分帶填色）與 opacity 一律用 opacity 壓 0 切換，不用 layout.visibility
  // （同 forestCompartments 慣例，見 overlayManager.ts 對 visibility 誤判的說明）。
  // ⚠️ 放在 registry 前段（緊接 urbanHeat）是刻意的：band fill 覆蓋全海域，
  //    晚加會蓋掉沿海 POI（港口/燈塔/特殊船舶/海底電纜等）。
  {
    id: "isobath",
    sourceUrl: "./base_map/gebco_isobath.pmtiles",
    sourceId: "isobath",
    pmtiles: { sourceLayer: "isobath", minzoom: 4, maxzoom: 12 },
    attribution: "GEBCO 2025 Grid（15″，Public Domain）",
    layers: [
      {
        suffix: "fill",
        type: "fill",
        filter: ["==", ["get", "kind"], "band"],
        paint: (_isDark, p) => ({
          "fill-color": isobathBandColorExpr(p?.isobathModeIdx ?? 0),
          "fill-opacity": (p?.isobathShowBands ?? 1) ? (p?.isobathBandOpacity ?? 0.35) : 0,
        }),
      },
      {
        suffix: "line",
        type: "line",
        filter: ["==", ["get", "kind"], "line"],
        paint: (_isDark, p) => ({
          "line-color": isobathLineColorExpr(p?.isobathModeIdx ?? 0),
          // 隨 zoom 縮放（layer-onboarding 線層 baseline：次要線 z6≈0.5 → z14≈2）。
          // 固定寬度在 z13+ 會細到看不見（2026-08-23 畫面實測）。
          // zoom 只出現在最外層 interpolate，符合 isobathTypes.ts 檔頭的表達式規則。
          "line-width": ["interpolate", ["linear"], ["zoom"], 5, 0.4, 8, 0.7, 12, 1.4, 15, 2.2],
          "line-opacity": p?.isobathOpacity ?? 0.85,
        }),
      },
    ],
  },

  // ── THSR Station Polygon (高鐵站) ──
  {
    id: "stationsTHSR",
    opacityParam: "thsrOpacity",
    sourceUrl: "./geo/station_polygons.geojson",
    sourceId: "station-polygons",
    filter: ["==", ["get", "system_id"], "thsr"],
    layers: [
      {
        suffix: "thsr-poly-glow-2",
        type: "line",
        layout: hubModeLayout("thsrDisplayModeIdx", "polygon"),
        paint: (isDark) => ({
          "line-color": isDark ? "#ff8c00" : "#cc7000",
          "line-width": 15,
          "line-blur": 8,
          "line-opacity": isDark ? 0.08 : 0.14,
        }),
      },
      {
        suffix: "thsr-poly-glow-1",
        type: "line",
        layout: hubModeLayout("thsrDisplayModeIdx", "polygon"),
        paint: (isDark) => ({
          "line-color": isDark ? "#ff8c00" : "#cc7000",
          "line-width": 6,
          "line-blur": 3,
          "line-opacity": isDark ? 0.15 : 0.28,
        }),
      },
      {
        suffix: "thsr-poly-fill",
        type: "fill",
        layout: hubModeLayout("thsrDisplayModeIdx", "polygon"),
        paint: (isDark) => ({
          "fill-color": isDark ? "#ff8c00" : "#e8a040",
          "fill-opacity": isDark ? 0.08 : 0.12,
        }),
      },
      {
        suffix: "thsr-poly-line",
        type: "line",
        layout: hubModeLayout("thsrDisplayModeIdx", "polygon"),
        paint: (isDark) => ({
          "line-color": isDark ? "#ff8c00" : "#e8a040",
          "line-width": isDark ? 1 : 1.5,
          "line-opacity": isDark ? 0.35 : 0.55,
        }),
      },
    ],
  },

  // 高鐵只有站體面；點位模式在 lazy hydration 後從原面心派生，properties 原樣保留。
  {
    id: "stationsTHSR",
    opacityParam: "thsrOpacity",
    sourceUrl: "./geo/station_polygons.geojson",
    sourceId: "station-polygon-centroids",
    geojsonTransform: "centroid",
    filter: ["==", ["get", "system_id"], "thsr"],
    layers: hubPointLayers("thsr-", "thsrDisplayModeIdx", "#ff8c00", "stationScale"),
  },

  // ── TRA Station Polygon (台鐵大站) ──
  {
    id: "stationsTRA",
    opacityParam: "traOpacity",
    sourceUrl: "./geo/station_polygons.geojson",
    sourceId: "station-polygons",
    filter: ["==", ["get", "system_id"], "tra"],
    layers: [
      {
        suffix: "tra-poly-glow-2",
        type: "line",
        layout: hubModeLayout("traDisplayModeIdx", "polygon"),
        paint: (isDark) => ({
          "line-color": isDark ? "#ffffff" : "#d4c4a8",
          "line-width": 15,
          "line-blur": 8,
          "line-opacity": isDark ? 0.06 : 0.12,
        }),
      },
      {
        suffix: "tra-poly-glow-1",
        type: "line",
        layout: hubModeLayout("traDisplayModeIdx", "polygon"),
        paint: (isDark) => ({
          "line-color": isDark ? "#ffffff" : "#d4c4a8",
          "line-width": 6,
          "line-blur": 3,
          "line-opacity": isDark ? 0.12 : 0.25,
        }),
      },
      {
        suffix: "tra-poly-fill",
        type: "fill",
        layout: hubModeLayout("traDisplayModeIdx", "polygon"),
        paint: (isDark) => ({
          "fill-color": isDark ? "#ffffff" : "#e8dcc8",
          "fill-opacity": isDark ? 0.08 : 0.12,
        }),
      },
      {
        suffix: "tra-poly-line",
        type: "line",
        layout: hubModeLayout("traDisplayModeIdx", "polygon"),
        paint: (isDark) => ({
          "line-color": isDark ? "#ffffff" : "#e8dcc8",
          "line-width": isDark ? 1 : 1.5,
          "line-opacity": isDark ? 0.3 : 0.5,
        }),
      },
    ],
  },

  // 台鐵大站面的代表點；小站繼續由 station_points 承載，點位模式才能完整覆蓋。
  {
    id: "stationsTRA",
    opacityParam: "traOpacity",
    sourceUrl: "./geo/station_polygons.geojson",
    sourceId: "station-polygon-centroids",
    geojsonTransform: "centroid",
    filter: ["==", ["get", "system_id"], "tra"],
    layers: hubPointLayers("tra-", "traDisplayModeIdx", "#b8a080", "stationScale"),
  },

  // ── TRA Station Points (台鐵小站) ──
  // z<10 使用 overview 點補齊全 212 個小站；大站同時由上方
  // station-polygon-centroids 顯示，因此全台視角不再只剩 32 個大站。
  // z>=10 交還原 detail layers，保留既有近距樣式。
  {
    id: "stationsTRA",
    opacityParam: "traOpacity",
    sourceUrl: "./geo/station_points.geojson",
    sourceId: "station-points",
    filter: ["==", ["get", "system_id"], "tra"],
    rebuildOnParamChange: ["tra-pt-glow-2", "tra-pt-glow-1", "tra-pt-fill"],
    layers: [
      ...hubPointLayers(
        "tra-overview-",
        "traDisplayModeIdx",
        "#b8a080",
        "stationScale",
      ).map((layer) => ({ ...layer, maxzoom: 10 })),
      {
        suffix: "tra-pt-glow-2",
        type: "circle",
        minzoom: 10,
        paint: (_isDark, params) => {
          const scale = params?.stationScale ?? 1;
          return {
            "circle-radius": BASE_RADIUS * scale * 2.5,
            "circle-blur": 1,
            "circle-color": _isDark ? "#ffffff" : "#d4c4a8",
            "circle-opacity": _isDark ? 0.06 : 0.12,
          };
        },
      },
      {
        suffix: "tra-pt-glow-1",
        type: "circle",
        minzoom: 10,
        paint: (_isDark, params) => {
          const scale = params?.stationScale ?? 1;
          return {
            "circle-radius": BASE_RADIUS * scale * 1.5,
            "circle-blur": 0.6,
            "circle-color": _isDark ? "#ffffff" : "#d4c4a8",
            "circle-opacity": _isDark ? 0.12 : 0.25,
          };
        },
      },
      {
        suffix: "tra-pt-fill",
        type: "circle",
        minzoom: 10,
        paint: (_isDark, params) => {
          const scale = params?.stationScale ?? 1;
          return {
            "circle-radius": BASE_RADIUS * scale,
            "circle-color": _isDark ? "#b8a080" : "#a08060",
            "circle-opacity": _isDark ? 0.08 : 0.12,
            "circle-stroke-width": _isDark ? 1 : 1.5,
            "circle-stroke-color": _isDark ? "#b8a080" : "#a08060",
            "circle-stroke-opacity": _isDark ? 0.3 : 0.5,
          };
        },
      },
    ],
  },

  // ── Metro Station Points (捷運/輕軌站) ──
  // z<10 使用 overview 點，讓全台視角仍看得到系統分佈；
  // z>=10 無縫交給原本的 detail layers，保留既有細節與 3D 光柱邏輯。
  {
    id: "stationsMetro",
    opacityParam: "metroOpacity",
    sourceUrl: "./geo/station_points.geojson",
    sourceId: "station-points",
    filter: ["in", ["get", "system_id"], ["literal", ["trtc", "krtc", "klrt", "tmrt"]]],
    // 不用 rebuildOnParamChange：rebuild 會把「原本有一層隱藏」當成整組隱藏，
    // 顯示模式切到「實際範圍」時 metro-pt-* 會被藏回去。半徑、透明度都能走 paint diff。
    layers: [
      // Mapbox 點位：所有縮放都有點（原本 maxzoom 10，放大後點會消失）
      ...metroPointLayers("metro-overview-"),
      // 實際範圍（光暈示意）：低縮放仍顯示點，z≥10 換成下面的範圍光暈
      {
        ...metroPointLayers("metro-lowzoom-")[1]!,
        suffix: "metro-lowzoom-core",
        layout: hubModeLayout("metroDisplayModeIdx", "polygon"),
        maxzoom: 10,
      },
      // 以下 metro-pt-* 只在「實際範圍」模式出現；是範圍的呈現方式，不套 R2 光暈規則（pointSpec 例外）
      {
        suffix: "metro-pt-range",
        type: "circle",
        layout: hubModeLayout("metroDisplayModeIdx", "polygon"),
        minzoom: 11,
        paint: (_isDark, params) => {
          const scale = params?.stationScale ?? 1;
          const is3d = (params?.metroPillar3d ?? 0) > 0;
          return {
            "circle-radius": BASE_RADIUS * scale * 8,
            "circle-blur": 0.8,
            "circle-color": _isDark ? "#ffffff" : "#00838f",
            "circle-opacity": is3d ? (_isDark ? 0.04 : 0.08) : (_isDark ? 0.03 : 0.06),
          };
        },
      },
      {
        suffix: "metro-pt-glow-2",
        type: "circle",
        layout: hubModeLayout("metroDisplayModeIdx", "polygon"),
        minzoom: 10,
        paint: (_isDark, params) => {
          const scale = params?.stationScale ?? 1;
          const is3d = (params?.metroPillar3d ?? 0) > 0;
          return {
            "circle-radius": BASE_RADIUS * scale * 2.5,
            "circle-blur": 1,
            "circle-color": _isDark ? "#00bcd4" : "#00838f",
            "circle-opacity": is3d ? 0 : (_isDark ? 0.06 : 0.12),
          };
        },
      },
      {
        suffix: "metro-pt-glow-1",
        type: "circle",
        layout: hubModeLayout("metroDisplayModeIdx", "polygon"),
        minzoom: 10,
        paint: (_isDark, params) => {
          const scale = params?.stationScale ?? 1;
          const is3d = (params?.metroPillar3d ?? 0) > 0;
          return {
            "circle-radius": BASE_RADIUS * scale * 1.5,
            "circle-blur": 0.6,
            "circle-color": _isDark ? "#00bcd4" : "#00838f",
            "circle-opacity": is3d ? 0 : (_isDark ? 0.12 : 0.25),
          };
        },
      },
      {
        suffix: "metro-pt-fill",
        type: "circle",
        layout: hubModeLayout("metroDisplayModeIdx", "polygon"),
        minzoom: 10,
        paint: (_isDark, params) => {
          const scale = params?.stationScale ?? 1;
          const is3d = (params?.metroPillar3d ?? 0) > 0;
          return {
            "circle-radius": BASE_RADIUS * scale,
            "circle-color": METRO_LINE_COLOR as unknown as string,
            "circle-opacity": is3d ? 0 : (_isDark ? 0.08 : 0.12),
            "circle-stroke-width": _isDark ? 1 : 1.5,
            "circle-stroke-color": METRO_LINE_COLOR as unknown as string,
            "circle-stroke-opacity": is3d ? 0 : (_isDark ? 0.3 : 0.5),
          };
        },
      },
    ],
  },

  // ── Ports ──
  {
    id: "ports",
    opacityParam: "portOpacity",
    sourceUrl: "./geo/port_polygons.geojson",
    sourceId: "port-polygons",
    layers: [
      {
        suffix: "glow-2",
        type: "line",
        layout: hubModeLayout("portDisplayModeIdx", "polygon"),
        paint: (isDark, params) => {
          const g = params?.portGlow ?? 1;
          return {
            "line-color": PORT_CLASS_COLOR_EXPRESSION,
            "line-width": 12 * g,
            "line-blur": 8 * g,
            "line-opacity": g * (isDark ? 0.04 : 0.10),
          };
        },
      },
      {
        suffix: "glow-1",
        type: "line",
        layout: hubModeLayout("portDisplayModeIdx", "polygon"),
        paint: (isDark, params) => {
          const g = params?.portGlow ?? 1;
          return {
            "line-color": PORT_CLASS_COLOR_EXPRESSION,
            "line-width": 5 * g,
            "line-blur": 3 * g,
            "line-opacity": g * (isDark ? 0.10 : 0.20),
          };
        },
      },
      {
        suffix: "fill",
        type: "fill",
        layout: hubModeLayout("portDisplayModeIdx", "polygon"),
        paint: (isDark) => ({
          "fill-color": PORT_CLASS_COLOR_EXPRESSION,
          "fill-opacity": isDark ? 0.16 : 0.22,
        }),
      },
      {
        suffix: "line",
        type: "line",
        layout: hubModeLayout("portDisplayModeIdx", "polygon"),
        paint: (isDark) => ({
          "line-color": PORT_CLASS_COLOR_EXPRESSION,
          "line-width": isDark ? 1 : 1.5,
          "line-opacity": isDark ? 0.25 : 0.40,
        }),
      },
    ],
  },

  {
    id: "ports",
    opacityParam: "portOpacity",
    sourceUrl: "./geo/port_polygons.geojson",
    sourceId: "port-centroids",
    geojsonTransform: "centroid",
    layers: hubPointLayers("", "portDisplayModeIdx", PORT_CLASS_COLOR_EXPRESSION, "portScale"),
  },

  // ── Lighthouses ──
  {
    id: "lighthouses",
    sourceUrl: "./geo/lighthouse.geojson",
    sourceId: "lighthouses",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        suffix: "glow",
        type: "circle",
        paint: (isDark, params) => {
          const scale = params?.lighthouseScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 8 * scale, 10, 12 * scale, 14, 16 * scale,
            ],
            "circle-color": "#ffd700",
            "circle-blur": 1,
            "circle-opacity": isDark ? 0.3 : 0.2,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, params) => {
          const scale = params?.lighthouseScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 3 * scale, 10, 5 * scale, 14, 7 * scale,
            ],
            "circle-color": "#ffd700",
            "circle-stroke-color": isDark ? "#fff8dc" : "#b8860b",
            "circle-stroke-width": 1,
            "circle-opacity": isDark ? 0.9 : 0.8,
          };
        },
      },
    ],
  },

  // ── National Highway (國道) ──
  {
    id: "highways",
    opacityParam: "highwaysOpacity",
    sourceUrl: "./geo/national_highway.pmtiles",
    sourceId: "national-highways",
    pmtiles: { sourceLayer: "national_highway", minzoom: 0, maxzoom: 13 },
    rebuildOnParamChange: ["glow", "line"],
    layers: [
      {
        suffix: "glow",
        type: "line",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (isDark, params) => {
          const g = params?.highwayGlow ?? 1;
          return {
            "line-color": isDark ? "#ff6b6b" : "#cc3333",
            "line-width": 8 * g,
            "line-blur": 6 * g,
            "line-opacity": g * (isDark ? 0.08 : 0.12),
          };
        },
      },
      {
        suffix: "line",
        type: "line",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (isDark, params) => {
          const w = params?.highwayWidth ?? 1;
          return {
            "line-color": isDark ? "#ff6b6b" : "#cc3333",
            "line-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0.5 * w, 10, 1.5 * w, 13, 3 * w, 16, 5 * w,
            ],
            "line-opacity": isDark ? 0.6 : 0.5,
          };
        },
      },
    ],
  },

  // ── Provincial Road (省道) ──
  {
    id: "provincialRoads",
    opacityParam: "provincialRoadsOpacity",
    sourceUrl: "./geo/provincial_road.pmtiles",
    sourceId: "provincial-roads",
    pmtiles: { sourceLayer: "provincial_road", minzoom: 0, maxzoom: 13 },
    rebuildOnParamChange: ["glow", "line"],
    layers: [
      {
        suffix: "glow",
        type: "line",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (isDark, params) => {
          const g = params?.provincialGlow ?? 1;
          return {
            "line-color": isDark ? "#ffa94d" : "#cc7722",
            "line-width": 6 * g,
            "line-blur": 5 * g,
            "line-opacity": g * (isDark ? 0.05 : 0.08),
          };
        },
      },
      {
        suffix: "line",
        type: "line",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (isDark, params) => {
          const w = params?.provincialWidth ?? 1;
          return {
            "line-color": isDark ? "#ffa94d" : "#cc7722",
            "line-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0.3 * w, 10, 1 * w, 13, 2 * w, 16, 3.5 * w,
            ],
            "line-opacity": isDark ? 0.45 : 0.4,
          };
        },
      },
    ],
  },

  // ── Wind Plan (離岸風電) ──
  {
    id: "windPlan",
    sourceUrl: "./geo/wind_plan.geojson",
    sourceId: "wind-plan",
    layers: [
      {
        suffix: "glow",
        type: "line",
        paint: (isDark) => ({
          "line-color": isDark ? "#5efca0" : "#3dbd6e",
          "line-width": 8,
          "line-blur": 6,
          "line-opacity": isDark ? 0.06 : 0.12,
        }),
      },
      {
        suffix: "fill",
        type: "fill",
        paint: (isDark) => ({
          "fill-color": isDark ? "#7efcb0" : "#2d9d5e",
          "fill-opacity": isDark ? 0.08 : 0.12,
        }),
      },
      {
        suffix: "line",
        type: "line",
        paint: (isDark) => ({
          "line-color": isDark ? "#7efcb0" : "#2d9d5e",
          "line-width": isDark ? 1 : 1.5,
          "line-opacity": isDark ? 0.35 : 0.50,
        }),
      },
    ],
  },

  // ── Bus Stations (City) ──
  {
    id: "busStationsCity",
    opacityParam: "busStationsCityOpacity",
    sourceUrl: "./geo/bus_stations_city.pmtiles",
    sourceId: "bus-stations-city",
    pmtiles: { sourceLayer: "bus_stations_city", minzoom: 0, maxzoom: 12 },
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      denseHeatmapLayer({ layer: "busStationsCity", pointsFromZoom: DENSE_FROM.busStationsCity, intensity: 1.5 }),
      {
        suffix: "glow",
        type: "circle", minzoom: DENSE_FROM.busStationsCity,
        paint: (isDark, params) => {
          const scale = params?.busScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 2 * scale, 10, 5 * scale, 14, 10 * scale, 17, 16 * scale,
            ],
            "circle-blur": 1,
            "circle-color": isDark ? "#66bb6a" : "#388e3c",
            "circle-opacity": isDark ? 0.12 : 0.15,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle", minzoom: DENSE_FROM.busStationsCity,
        paint: (isDark, params) => {
          const scale = params?.busScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 0.8 * scale, 10, 1.5 * scale, 14, 3.5 * scale, 17, 6 * scale,
            ],
            "circle-color": isDark ? "#66bb6a" : "#388e3c",
            "circle-stroke-color": isDark ? "#a5d6a7" : "#2e7d32",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0, 10, 0.3, 14, 0.5,
            ],
            // P-3：乘數型透明度滑桿（opacityParam，預設 1）→ 點數分階套在主體 alpha
            "circle-opacity": POINT_OPACITY.over10k,
          };
        },
      },
    ],
  },

  // ── Bus Stations (Intercity) ──
  {
    id: "busStationsIntercity",
    opacityParam: "busStationsIntercityOpacity",
    sourceUrl: "./geo/bus_stations_intercity.geojson",
    sourceId: "bus-stations-intercity",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      denseHeatmapLayer({ layer: "busStationsIntercity", pointsFromZoom: DENSE_FROM.busStationsIntercity, intensity: 1 }),
      {
        suffix: "glow",
        type: "circle", minzoom: DENSE_FROM.busStationsIntercity,
        paint: (isDark, params) => {
          const scale = params?.busScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 2.5 * scale, 10, 6 * scale, 14, 12 * scale, 17, 18 * scale,
            ],
            "circle-blur": 1,
            "circle-color": isDark ? "#ab47bc" : "#7b1fa2",
            "circle-opacity": isDark ? 0.12 : 0.15,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle", minzoom: DENSE_FROM.busStationsIntercity,
        paint: (isDark, params) => {
          const scale = params?.busScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 1 * scale, 10, 2 * scale, 14, 4 * scale, 17, 7 * scale,
            ],
            "circle-color": isDark ? "#ab47bc" : "#7b1fa2",
            "circle-stroke-color": isDark ? "#ce93d8" : "#6a1b9a",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0, 10, 0.3, 14, 0.5,
            ],
            // P-3：乘數型透明度滑桿（opacityParam，預設 1）→ 點數分階套在主體 alpha
            "circle-opacity": POINT_OPACITY.over10k,
          };
        },
      },
    ],
  },

  // ── Bike Stations ──
  {
    id: "bikeStations",
    opacityParam: "bikeStationsOpacity",
    sourceUrl: "./geo/bike_stations.geojson",
    sourceId: "bike-stations",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        suffix: "glow",
        type: "circle",
        paint: (isDark, params) => {
          const scale = params?.bikeScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 1.5 * scale, 10, 4 * scale, 14, 8 * scale, 17, 14 * scale,
            ],
            "circle-blur": 1,
            "circle-color": isDark ? "#ffca28" : "#f9a825",
            "circle-opacity": isDark ? 0.12 : 0.15,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, params) => {
          const scale = params?.bikeScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 0.6 * scale, 10, 1.2 * scale, 14, 3 * scale, 17, 5 * scale,
            ],
            "circle-color": isDark ? "#ffca28" : "#f9a825",
            "circle-stroke-color": isDark ? "#ffe082" : "#f57f17",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0, 10, 0.3, 14, 0.5,
            ],
            "circle-opacity": isDark ? 0.7 : 0.6,
          };
        },
      },
    ],
  },

  // ── Cycling Routes (自行車道) ──
  {
    id: "cyclingRoutes",
    opacityParam: "cyclingRoutesOpacity",
    sourceUrl: "./geo/cycling_routes.geojson",
    sourceId: "cycling-routes",
    rebuildOnParamChange: ["glow", "line"],
    layers: [
      {
        suffix: "glow",
        type: "line",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (isDark, params) => {
          const w = params?.cyclingWidth ?? 1;
          return {
            "line-color": isDark ? "#66bb6a" : "#388e3c",
            "line-width": 6 * w,
            "line-blur": 5,
            "line-opacity": isDark ? 0.06 : 0.10,
          };
        },
      },
      {
        suffix: "line",
        type: "line",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (isDark, params) => {
          const w = params?.cyclingWidth ?? 1;
          return {
            "line-color": isDark ? "#66bb6a" : "#388e3c",
            "line-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0.3 * w, 10, 1 * w, 13, 2 * w, 16, 3.5 * w,
            ],
            "line-opacity": isDark ? 0.5 : 0.45,
          };
        },
      },
    ],
  },

  // ── Freeway Congestion (國道壅塞) ──
  // 已改由 useFreewayLayer (src/hooks/useFreewayLayer.ts) 動態管理：
  // 從 Supabase realtime.freeway_sections 依 timeline 回放，不再使用靜態 GeoJSON

  // ── Weather Stations (氣象站) ──
  {
    id: "weatherStations",
    opacityParam: "weatherStationsOpacity",
    sourceUrl: "./geo/weather_stations.geojson",
    sourceId: "weather-stations",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        suffix: "glow",
        type: "circle",
        paint: (isDark, params) => {
          const scale = params?.weatherScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 2 * scale, 10, 5 * scale, 14, 10 * scale, 17, 16 * scale,
            ],
            "circle-blur": 1,
            "circle-color": isDark ? "#4dd0e1" : "#00838f",
            "circle-opacity": isDark ? 0.12 : 0.15,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, params) => {
          const scale = params?.weatherScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 0.8 * scale, 10, 1.5 * scale, 14, 3.5 * scale, 17, 6 * scale,
            ],
            "circle-color": isDark ? "#4dd0e1" : "#00838f",
            "circle-stroke-color": isDark ? "#80deea" : "#006064",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0, 10, 0.3, 14, 0.5,
            ],
            "circle-opacity": isDark ? 0.7 : 0.6,
          };
        },
      },
    ],
  },

  // ── Airports ──
  {
    id: "airports",
    sourceUrl: "./geo/airports.geojson",
    sourceId: "airport-boundaries",
    layers: [
      {
        suffix: "glow-2",
        type: "line",
        layout: hubModeLayout("airportDisplayModeIdx", "polygon"),
        paint: (isDark, params) => {
          const glow = params?.airportGlow ?? 0.8;
          const opacity = params?.airportOpacity ?? 0.9;
          return {
            "line-color": isDark ? "#ffffff" : "#daa520",
            "line-width": 30,
            "line-blur": 15,
            "line-opacity": glow * opacity * (isDark ? 0.06 : 0.15),
          };
        },
      },
      {
        suffix: "glow-1",
        type: "line",
        layout: hubModeLayout("airportDisplayModeIdx", "polygon"),
        paint: (isDark, params) => {
          const glow = params?.airportGlow ?? 0.8;
          const opacity = params?.airportOpacity ?? 0.9;
          return {
            "line-color": isDark ? "#ffffff" : "#daa520",
            "line-width": 10,
            "line-blur": 5,
            "line-opacity": glow * opacity * (isDark ? 0.15 : 0.3),
          };
        },
      },
      {
        suffix: "fill",
        type: "fill",
        layout: hubModeLayout("airportDisplayModeIdx", "polygon"),
        paint: (isDark, params) => {
          const opacity = params?.airportOpacity ?? 0.9;
          return {
            "fill-color": isDark ? "#ffffff" : "#c89520",
            "fill-opacity": opacity * (isDark ? 0.12 : 0.18),
          };
        },
      },
      {
        suffix: "line",
        type: "line",
        layout: hubModeLayout("airportDisplayModeIdx", "polygon"),
        paint: (isDark, params) => {
          const opacity = params?.airportOpacity ?? 0.9;
          return {
            "line-color": isDark ? "#ffffff" : "#c89520",
            "line-width": isDark ? 1.5 : 2,
            "line-opacity": opacity * (isDark ? 0.5 : 0.7),
          };
        },
      },
    ],
  },
  {
    id: "airports",
    sourceUrl: "./geo/airports.geojson",
    sourceId: "airport-centroids",
    geojsonTransform: "centroid",
    layers: hubPointLayers("", "airportDisplayModeIdx", "#daa520", "airportScale", "airportOpacity"),
  },
  // ── CCTV (道路 CCTV 攝影機，~6,129 點) ──
  // source 分色：freeway 橙 / highway 黃 / city 青
  {
    id: "cctv",
    sourceUrl: "./geo/cctv.geojson",
    sourceId: "cctv",
    layers: [
      {
        suffix: "glow",
        type: "circle",
        minzoom: 7,
        paint: (isDark, p) => {
          const scale = p?.cctvScale ?? 1;
          const opacity = p?.cctvOpacity ?? 0.8;
          const z = p?.cctvZ ?? 0;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              7, 1.5 * scale, 11, 4 * scale, 14, 8 * scale, 17, 12 * scale,
            ],
            "circle-blur": 1,
            "circle-color": [
              "match", ["get", "source"],
              "freeway", "#ff9800",
              "highway", "#ffd54f",
              "city", "#26c6da",
              "#26c6da",
            ] as unknown as string,
            "circle-opacity": (isDark ? 0.15 : 0.18) * opacity,
            "circle-translate": [0, -z],
            "circle-translate-anchor": "viewport",
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        minzoom: 7,
        paint: (isDark, p) => {
          const scale = p?.cctvScale ?? 1;
          const opacity = p?.cctvOpacity ?? 0.8;
          const z = p?.cctvZ ?? 0;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              7, 0.6 * scale, 11, 1.4 * scale, 14, 3 * scale, 17, 5 * scale,
            ],
            "circle-color": [
              "match", ["get", "source"],
              "freeway", "#ff9800",
              "highway", "#ffd54f",
              "city", "#26c6da",
              "#26c6da",
            ] as unknown as string,
            "circle-stroke-color": isDark ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.3)",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              7, 0, 11, 0.3, 14, 0.5,
            ],
            "circle-opacity": opacity,
            "circle-translate": [0, -z],
            "circle-translate-anchor": "viewport",
          };
        },
      },
    ],
  },

  // ── 消防分隊 (全台 22 縣市，677 點) ──
  // cat 分色：大隊 深紅 / 分隊 紅 / 分駐所 橘 / 其他 灰（色號 SSOT = data/fireTypes.ts FIRE_STATION_CATS）
  {
    id: "fireStations",
    sourceUrl: "./geo/fire_stations.geojson",
    sourceId: "fire-stations",
    layers: [
      {
        suffix: "glow",
        type: "circle",
        minzoom: 7,
        paint: (isDark, p) => {
          const scale = p?.fireStationsScale ?? 1;
          const opacity = p?.fireStationsOpacity ?? 0.85;
          const z = p?.fireStationsZ ?? 0;
          // 半徑依階級分大小（大隊最大 → 分駐所/其他 最小）。
          // 注意：["zoom"] 必須在 interpolate 最上層，cat 倍率要放進每個 stop 的輸出（match）。
          const catR = (b: number) => [
            "match", ["get", "cat"],
            "大隊", b * 1.8, "分隊", b * 1.2, "分駐所", b * 0.85, b * 0.6,
          ];
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              7, catR(2 * scale), 11, catR(5 * scale), 14, catR(9 * scale), 17, catR(14 * scale),
            ] as unknown as number,
            "circle-blur": 1,
            "circle-color": fireStationColorMatch() as unknown as string,
            // 散點 toggle 關閉 → opacity 0（仍可被 queryRenderedFeatures 命中 → popup 照常）
            "circle-opacity": (isDark ? 0.16 : 0.2) * opacity * (p?.fireStationsDots ?? 1),
            "circle-translate": [0, -z],
            "circle-translate-anchor": "viewport",
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        minzoom: 7,
        paint: (isDark, p) => {
          const scale = p?.fireStationsScale ?? 1;
          const opacity = p?.fireStationsOpacity ?? 0.85;
          const z = p?.fireStationsZ ?? 0;
          const dots = p?.fireStationsDots ?? 1;
          const catR = (b: number) => [
            "match", ["get", "cat"],
            "大隊", b * 1.8, "分隊", b * 1.2, "分駐所", b * 0.85, b * 0.6,
          ];
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              7, catR(1 * scale), 11, catR(2.2 * scale), 14, catR(4 * scale), 17, catR(6.5 * scale),
            ] as unknown as number,
            "circle-color": fireStationColorMatch() as unknown as string,
            "circle-stroke-color": isDark ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.9)",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              7, 0, 11, 0.5, 14, 1,
            ],
            "circle-opacity": opacity * dots,
            "circle-stroke-opacity": dots,
            "circle-translate": [0, -z],
            "circle-translate-anchor": "viewport",
          };
        },
      },
    ],
  },

  // ── 消防栓（自來水事業名冊：臺北自來水事業處＋台水，20 縣市 196,094 點；台水點依種類編碼歸地上式／地下式）──
  // cat 分色：地上式 藍 / 地下式 青 / 其他 灰藍；70k 點 → 原本 minzoom 12 控密度。
  // R5（P-4／G-2）：10k–100k 本應 z ≥ 10 出點，但保留原本較高的 12；z < 12 改畫 magma 熱區。
  {
    id: "fireHydrants",
    sourceUrl: "./geo/fire_hydrants_national_v3.pmtiles",
    sourceId: "fire-hydrants",
    pmtiles: { sourceLayer: "fire_hydrants", minzoom: 0, maxzoom: 12 },
    layers: [
      {
        // 熱區不可點擊（gisClickRegistry 只登記 circle/glow）；透明度滑桿按比例同時控制熱區。
        suffix: "heatmap",
        type: "heatmap",
        maxzoom: heatmapMaxzoom(FIRE_HYDRANTS_POINTS_FROM_ZOOM),
        // intensity 0.1：臺北／高雄市區點極密（約為日本宗教設施的 10 倍），目視校正。
        paint: (isDark, p) => heatmapPaint((p?.fireHydrantsOpacity ?? FIRE_HYDRANTS_OPACITY_DEFAULT) / FIRE_HYDRANTS_OPACITY_DEFAULT, 0.1, 1, heatmapRampFor("fireHydrants", isDark), heatmapStackFactor()),
      },
      {
        suffix: "glow",
        type: "circle",
        minzoom: FIRE_HYDRANTS_POINTS_FROM_ZOOM,
        paint: (isDark, p) => {
          const scale = p?.fireHydrantsScale ?? 1;
          const opacity = p?.fireHydrantsOpacity ?? FIRE_HYDRANTS_OPACITY_DEFAULT;
          const z = p?.fireHydrantsZ ?? 0;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              12, 1.5 * scale, 15, 4 * scale, 18, 8 * scale,
            ],
            "circle-blur": 1,
            "circle-color": [
              "match", ["get", "cat"],
              "地上式", FIRE_HYDRANT_CAT_COLOR.地上式,
              "地下式", FIRE_HYDRANT_CAT_COLOR.地下式,
              FIRE_HYDRANT_CAT_COLOR.其他,
            ] as unknown as string,
            "circle-opacity": (isDark ? 0.14 : 0.18) * opacity,
            "circle-translate": [0, -z],
            "circle-translate-anchor": "viewport",
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        minzoom: FIRE_HYDRANTS_POINTS_FROM_ZOOM,
        paint: (isDark, p) => {
          const scale = p?.fireHydrantsScale ?? 1;
          const opacity = p?.fireHydrantsOpacity ?? FIRE_HYDRANTS_OPACITY_DEFAULT;
          const z = p?.fireHydrantsZ ?? 0;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              12, 0.8 * scale, 15, 2 * scale, 18, 4.5 * scale,
            ],
            "circle-color": [
              "match", ["get", "cat"],
              "地上式", FIRE_HYDRANT_CAT_COLOR.地上式,
              "地下式", FIRE_HYDRANT_CAT_COLOR.地下式,
              FIRE_HYDRANT_CAT_COLOR.其他,
            ] as unknown as string,
            "circle-stroke-color": isDark ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.3)",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              12, 0, 15, 0.4, 18, 0.8,
            ],
            "circle-opacity": opacity,
            "circle-translate": [0, -z],
            "circle-translate-anchor": "viewport",
          };
        },
      },
    ],
  },

  // 救援等時圈 coverage 已改用 PMTiles 向量切片（src/map/fireIsochroneLayerFactory.ts），
  // 不走 overlayRegistry。理由：GeoJSON 全台高頂點多邊形要麼大要麼簡化變醜，
  // PMTiles 依縮放/視窗分級載入，又清晰又流暢。

  // ── ETC Gantry (國道收費門架，341 點) ──
  {
    id: "etcGantry",
    sourceUrl: "./geo/etc_gantry.geojson",
    sourceId: "etc-gantry",
    layers: [
      {
        suffix: "glow",
        type: "circle",
        paint: (isDark, p) => {
          const scale = p?.etcGantryScale ?? 1;
          const opacity = p?.etcGantryOpacity ?? 0.8;
          const z = p?.etcGantryZ ?? 0;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 2 * scale, 10, 5 * scale, 14, 10 * scale,
            ],
            "circle-blur": 1,
            "circle-color": isDark ? "#f06292" : "#c2185b",
            "circle-opacity": (isDark ? 0.18 : 0.2) * opacity,
            "circle-translate": [0, -z],
            "circle-translate-anchor": "viewport",
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, p) => {
          const scale = p?.etcGantryScale ?? 1;
          const opacity = p?.etcGantryOpacity ?? 0.8;
          const z = p?.etcGantryZ ?? 0;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 1 * scale, 10, 2.2 * scale, 14, 4 * scale,
            ],
            "circle-color": isDark ? "#f06292" : "#c2185b",
            "circle-stroke-color": isDark ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.3)",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0, 10, 0.4, 14, 0.7,
            ],
            "circle-opacity": opacity,
            "circle-translate": [0, -z],
            "circle-translate-anchor": "viewport",
          };
        },
      },
    ],
  },

  // ── Service Area (國道服務區，22 點) ──
  {
    id: "serviceArea",
    sourceUrl: "./geo/service_area.geojson",
    sourceId: "service-area",
    layers: [
      {
        suffix: "glow",
        type: "circle",
        paint: (isDark, p) => {
          const scale = p?.serviceAreaScale ?? 1.4;
          const opacity = p?.serviceAreaOpacity ?? 0.85;
          const z = p?.serviceAreaZ ?? 0;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 4 * scale, 10, 9 * scale, 14, 16 * scale,
            ],
            "circle-blur": 1,
            "circle-color": isDark ? "#4db6ac" : "#00897b",
            "circle-opacity": (isDark ? 0.2 : 0.25) * opacity,
            "circle-translate": [0, -z],
            "circle-translate-anchor": "viewport",
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, p) => {
          const scale = p?.serviceAreaScale ?? 1.4;
          const opacity = p?.serviceAreaOpacity ?? 0.85;
          const z = p?.serviceAreaZ ?? 0;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 2 * scale, 10, 4 * scale, 14, 7 * scale,
            ],
            "circle-color": isDark ? "#4db6ac" : "#00897b",
            "circle-stroke-color": isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.35)",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0.3, 10, 0.6, 14, 1,
            ],
            "circle-opacity": opacity,
            "circle-translate": [0, -z],
            "circle-translate-anchor": "viewport",
          };
        },
      },
    ],
  },

  // ── Service Area Polygon (國道服務區範圍，19 面) ──
  {
    id: "serviceAreaPolygon",
    sourceUrl: "./geo/service_area_polygon.geojson",
    sourceId: "service-area-polygon",
    layers: [
      {
        suffix: "fill",
        type: "fill",
        paint: (isDark, p) => {
          const opacity = p?.serviceAreaPolygonOpacity ?? 0.2;
          return {
            "fill-color": isDark ? "#4db6ac" : "#00897b",
            "fill-opacity": isDark ? opacity : opacity * 1.3,
          };
        },
      },
      {
        suffix: "line",
        type: "line",
        paint: (isDark, p) => {
          const width = p?.serviceAreaPolygonLineWidth ?? 1.5;
          return {
            "line-color": isDark ? "#4db6ac" : "#00897b",
            "line-width": width,
            "line-opacity": isDark ? 0.6 : 0.75,
          };
        },
      },
    ],
  },

  // ── Taxi Stand (計程車招呼站，224 點) ──
  {
    id: "taxiStand",
    sourceUrl: "./geo/taxi_stand.geojson",
    sourceId: "taxi-stand",
    layers: [
      {
        suffix: "glow",
        type: "circle",
        paint: (isDark, p) => {
          const scale = p?.taxiStandScale ?? 1;
          const opacity = p?.taxiStandOpacity ?? 0.8;
          const z = p?.taxiStandZ ?? 0;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              8, 2 * scale, 12, 6 * scale, 16, 12 * scale,
            ],
            "circle-blur": 1,
            "circle-color": isDark ? "#ffd54f" : "#f9a825",
            "circle-opacity": (isDark ? 0.18 : 0.2) * opacity,
            "circle-translate": [0, -z],
            "circle-translate-anchor": "viewport",
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, p) => {
          const scale = p?.taxiStandScale ?? 1;
          const opacity = p?.taxiStandOpacity ?? 0.8;
          const z = p?.taxiStandZ ?? 0;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              8, 1 * scale, 12, 2.5 * scale, 16, 5 * scale,
            ],
            "circle-color": isDark ? "#ffd54f" : "#f9a825",
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.5)" : "rgba(0,0,0,0.35)",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              8, 0, 12, 0.4, 16, 0.7,
            ],
            "circle-opacity": opacity,
            "circle-translate": [0, -z],
            "circle-translate-anchor": "viewport",
          };
        },
      },
    ],
  },

  // ── OSM Submarine Cables (通訊海纜 crowd overview) ──
  {
    id: "submarineCables",
    sourceUrl: "./geo/submarine_cables.geojson",
    sourceId: "submarine-cables",
    layers: [
      {
        suffix: "glow",
        type: "line",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (isDark) => ({
          "line-color": "#26c6da",
          "line-width": 6,
          "line-blur": 5,
          "line-opacity": isDark ? 0.15 : 0.20,
        }),
      },
      {
        suffix: "line",
        type: "line",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (isDark) => ({
          "line-color": "#26c6da",
          "line-width": [
            "interpolate", ["linear"], ["zoom"],
            4, 1, 8, 1.5, 12, 2.5,
          ],
          "line-opacity": isDark ? 0.6 : 0.5,
        }),
      },
    ],
  },

  // ── OSM Landing Stations (海纜登陸站 crowd points) ──
  {
    id: "landingStations",
    opacityParam: "landingOpacity",
    sourceUrl: "./geo/landing_stations.geojson",
    sourceId: "landing-stations",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        suffix: "glow",
        type: "circle",
        paint: (isDark, params) => {
          const scale = params?.landingScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 3 * scale, 10, 6 * scale, 14, 12 * scale,
            ],
            "circle-blur": 1,
            "circle-color": "#ffb74d",
            "circle-opacity": isDark ? 0.2 : 0.25,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, params) => {
          const scale = params?.landingScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 1.5 * scale, 10, 3 * scale, 14, 5 * scale,
            ],
            "circle-color": "#ffb74d",
            "circle-stroke-color": isDark ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.3)",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0, 10, 0.5, 14, 1,
            ],
            "circle-opacity": isDark ? 0.8 : 0.7,
          };
        },
      },
    ],
  },

  // ── Internet Exchange Points（PCH Active IXP Directory）──
  // region 分色、participants 控制點大小；資料為公開目錄座標，不代表機房精確邊界。
  {
    id: "internetExchangePoints",
    sourceUrl: "./geo/internet_exchange_points.geojson",
    sourceId: "internet-exchange-points",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        suffix: "glow",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.internetExchangePointsScale ?? 1;
          return {
          "circle-radius": [
            "interpolate", ["linear"], ["zoom"],
            0, ["interpolate", ["linear"], ["to-number", ["get", "participants"], 0], 0, 2 * scale, 100, 4 * scale, 500, 7 * scale],
            7, ["interpolate", ["linear"], ["to-number", ["get", "participants"], 0], 0, 6 * scale, 100, 12 * scale, 500, 20 * scale],
          ],
          "circle-color": IXP_REGION_COLOR_EXPR,
          "circle-blur": 1,
          "circle-opacity": (params?.internetExchangePointsOpacity ?? 0.85) * 0.22,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, params) => {
          const scale = params?.internetExchangePointsScale ?? 1;
          return {
          "circle-radius": [
            "interpolate", ["linear"], ["zoom"],
            0, ["interpolate", ["linear"], ["to-number", ["get", "participants"], 0], 0, 1.5 * scale, 100, 3 * scale, 500, 5 * scale],
            7, ["interpolate", ["linear"], ["to-number", ["get", "participants"], 0], 0, 3 * scale, 100, 6 * scale, 500, 10 * scale],
          ],
          "circle-color": IXP_REGION_COLOR_EXPR,
          "circle-stroke-color": isDark ? "rgba(255,255,255,0.55)" : "rgba(15,23,42,0.55)",
          "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 0, 0.25, 7, 1],
          "circle-opacity": params?.internetExchangePointsOpacity ?? 0.85,
          };
        },
      },
    ],
  },
  overlaySlot("FR", 1), // 法國國家包（src/countries/fr/）

  // ── OSM Communication Sites（全球區域抽樣的群眾標註候選點）──
  {
    id: "osmCommunicationSites",
    sourceUrl: "./geo/osm_communication_sites.geojson",
    sourceId: "osm-communication-sites",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      { suffix: "glow", type: "circle", paint: (_isDark, params) => ({
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 0, 3 * (params?.osmCommunicationSitesScale ?? 1), 7, 8 * (params?.osmCommunicationSitesScale ?? 1), 12, 14 * (params?.osmCommunicationSitesScale ?? 1)],
        "circle-color": OSM_COMMUNICATION_COLOR_EXPR,
        "circle-blur": 1,
        "circle-opacity": (params?.osmCommunicationSitesOpacity ?? 0.8) * 0.2,
      }) },
      { suffix: "circle", type: "circle", paint: (isDark, params) => ({
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 0, 1.5 * (params?.osmCommunicationSitesScale ?? 1), 7, 3.5 * (params?.osmCommunicationSitesScale ?? 1), 12, 6 * (params?.osmCommunicationSitesScale ?? 1)],
        "circle-color": OSM_COMMUNICATION_COLOR_EXPR,
        "circle-stroke-color": isDark ? "rgba(255,255,255,0.6)" : "rgba(15,23,42,0.55)",
        "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 0, 0.25, 7, 1],
        "circle-opacity": params?.osmCommunicationSitesOpacity ?? 0.8,
      }) },
    ],
  },

  // ── RIPE Atlas probes（座標經模糊化的量測節點）──
  {
    id: "ripeAtlasProbes",
    sourceUrl: "./geo/ripe_atlas_probes.geojson",
    sourceId: "ripe-atlas-probes",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      { suffix: "glow", type: "circle", paint: (_isDark, params) => ({
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 0, 3 * (params?.ripeAtlasProbesScale ?? 1), 7, 8 * (params?.ripeAtlasProbesScale ?? 1), 12, 14 * (params?.ripeAtlasProbesScale ?? 1)],
        "circle-color": RIPE_ATLAS_NODE_COLOR_EXPR,
        "circle-blur": 1,
        "circle-opacity": (params?.ripeAtlasProbesOpacity ?? 0.8) * 0.2,
      }) },
      { suffix: "circle", type: "circle", paint: (isDark, params) => ({
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 0, 1.5 * (params?.ripeAtlasProbesScale ?? 1), 7, 3.5 * (params?.ripeAtlasProbesScale ?? 1), 12, 6 * (params?.ripeAtlasProbesScale ?? 1)],
        "circle-color": RIPE_ATLAS_NODE_COLOR_EXPR,
        "circle-stroke-color": isDark ? "rgba(255,255,255,0.6)" : "rgba(15,23,42,0.55)",
        "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 0, 0.25, 7, 1],
        "circle-opacity": params?.ripeAtlasProbesOpacity ?? 0.8,
      }) },
    ],
  },

  // ── Ookla Speedtest performance grid（使用者量測樣本；不是 coverage）──
  // 兩個 service type 共用同一個 download 色階；fill 保持半透明，outline 讓底圖仍可讀。
  // 全球層一份資料同時裝 z6（約 500km）、z8（約 156km）與 z10（約 78km），靠 `z` 屬性 filter 手動切
  // —— 合檔是為了讓切換不必重建 source（sourceUrl 是 config 的固定字串）。
  // 2026-09-30 PF-4：整包 GeoJSON（19–23 MB）改 PMTiles（scripts/preprocess/build-static-pmtiles-pf4.py，
  // 每個 zoom 全量、不抽稀；格網對齊 mercator tile，z6 切片 overzoom 無損）。
  // 透明度另乘 OOKLA_TESTS_ALPHA_EXPR：整季只有 1 次測試的格不該和數萬次的等權。
  // 2026-11-23 瘦身：細格（z=10）只從圖磚縮放 3 起放進檔案（_t3），所以選「細」時圖磚縮放 < 3 退回中格（z=8）（-lo 層，見 OOKLA_FINE_TILE_ZOOM）。
  ...(([
    { svc: "mobile", key: "ooklaMobilePerformance", sourceUrl: "./geo/ookla_mobile_global_20260930_t3.pmtiles", pmtiles: { sourceLayer: "ookla", minzoom: 0, maxzoom: 6 } },
    { svc: "fixed", key: "ooklaFixedPerformance", sourceUrl: "./geo/ookla_fixed_global_20260930_t3.pmtiles", pmtiles: { sourceLayer: "ookla", minzoom: 0, maxzoom: 6 } },
  ] as const).map(({ svc, key, sourceUrl, pmtiles }) => ({
    id: key,
    sourceUrl,
    sourceId: `ookla-${svc}-global`,
    pmtiles,
    attribution: OOKLA_GRID_META.attribution,
    rebuildOnParamChange: ["fill", "line", "fill-lo", "line-lo"],
    layers: [
      // -lo 層只在選「細」時畫「退回後」的中格網，maxzoom＝細格進檔的圖磚縮放（有 z10 的圖磚桶位裡它不存在）；
      // 一般層不設 minzoom，永遠畫使用者選的格網（見 telecomTypes 的 OOKLA_FINE_TILE_ZOOM 說明：不用地圖縮放分界，主地圖與 MapLibre 嵌入版挑圖磚縮放的方式不同）。
      {
        suffix: "fill-lo",
        type: "fill",
        maxzoom: OOKLA_FINE_TILE_ZOOM,
        filter: (p?: Record<string, number>) => ooklaGridFilter(svc, p, true),
        paint: (_isDark: boolean, params?: Record<string, number>) => ({
          "fill-color": ooklaSpeedColorExpr(params?.[`${key}Palette`]),
          "fill-opacity": ["*", (params?.[`${key}Opacity`] ?? 0.65) * 0.88, OOKLA_TESTS_ALPHA_EXPR],
        }),
      },
      {
        suffix: "line-lo",
        type: "line",
        maxzoom: OOKLA_FINE_TILE_ZOOM,
        filter: (p?: Record<string, number>) => ooklaGridFilter(svc, p, true),
        paint: (isDark: boolean, params?: Record<string, number>) => ({
          "line-color": THEMED_PAINT_COLORS.ooklaGlobalOutline[isDark ? "dark" : "light"],
          "line-width": ["interpolate", ["linear"], ["zoom"], 0, 0.25, 7, 0.7, 11, 1.2],
          "line-opacity": params?.[`${key}Opacity`] ?? 0.65,
        }),
      },
      {
        suffix: "fill",
        type: "fill",
        filter: (p?: Record<string, number>) => ooklaGridFilter(svc, p, false),
        paint: (_isDark: boolean, params?: Record<string, number>) => ({
          "fill-color": ooklaSpeedColorExpr(params?.[`${key}Palette`]),
          "fill-opacity": ["*", (params?.[`${key}Opacity`] ?? 0.65) * 0.88, OOKLA_TESTS_ALPHA_EXPR],
        }),
      },
      {
        suffix: "line",
        type: "line",
        filter: (p?: Record<string, number>) => ooklaGridFilter(svc, p, false),
        paint: (isDark: boolean, params?: Record<string, number>) => ({
          "line-color": THEMED_PAINT_COLORS.ooklaGlobalOutline[isDark ? "dark" : "light"],
          "line-width": ["interpolate", ["linear"], ["zoom"], 0, 0.25, 7, 0.7, 11, 1.2],
          "line-opacity": params?.[`${key}Opacity`] ?? 0.65,
        }),
      },
    ],
  })) as OverlayConfig[]),

  // ── Ookla 台灣細格（z14 → z16 兩級 PMTiles）──
  // 同一個 layer key 掛兩個 config（waterReservoirs 先例）：z14 那份 tile 只做到地圖 z14，
  // 但 MapLibre 會 overzoom 續畫 —— 所以 layer 端補 maxzoom: 15 把它切掉，否則 z15 起
  // 會和 z16 格疊成雙層。z16 那份反向設 minzoom: 15，兩者剛好交棒不重疊。
  ...(([
    { svc: "mobile", key: "ooklaMobileTaiwan" },
    { svc: "fixed", key: "ooklaFixedTaiwan" },
  ] as const).flatMap(({ svc, key }) => ([14, 16] as const).map((grid) => ({
    id: key,
    sourceUrl: `./geo/ookla_tw_z${grid}.pmtiles`,
    sourceId: `ookla-tw-z${grid}-${svc}`,
    attribution: OOKLA_GRID_META.attribution,
    pmtiles: { sourceLayer: svc, minzoom: grid === 14 ? 6 : 15, maxzoom: grid === 14 ? 14 : 16 },
    rebuildOnParamChange: ["fill", "line"],
    layers: [
      {
        suffix: "fill",
        type: "fill",
        ...(grid === 14 ? { maxzoom: 15 } : { minzoom: 15 }),
        paint: (_isDark: boolean, params?: Record<string, number>) => ({
          "fill-color": ooklaSpeedColorExpr(params?.[`${key}Palette`]),
          "fill-opacity": ["*", (params?.[`${key}Opacity`] ?? 0.75) * 0.88, OOKLA_TESTS_ALPHA_EXPR],
        }),
      },
      {
        suffix: "line",
        type: "line",
        ...(grid === 14 ? { maxzoom: 15 } : { minzoom: 15 }),
        paint: (isDark: boolean, params?: Record<string, number>) => ({
          "line-color": THEMED_PAINT_COLORS.ooklaTaiwanOutline[isDark ? "dark" : "light"],
          "line-width": ["interpolate", ["linear"], ["zoom"], 8, 0.2, 12, 0.5, 16, 0.9],
          "line-opacity": (params?.[`${key}Opacity`] ?? 0.75) * 0.8,
        }),
      },
    ],
  }))) as OverlayConfig[]),

  // ── Schools 學校總覽 (🎓 教育) ──
  // 2026-08-08：自「基礎建設→公共設施」搬入教育主題，資產改指 public/education/。
  // 保留在此處而非搬到下方教育段，是為了不動 z-order（陣列順序 = deep-link 初次載入的疊放序）。
  // 5 個 eduSchool* 分級層與 eduRemoteSchools 見檔案下方「教育 Education」段，共用 EDU_SCHOOLS_SOURCE。
  {
    id: "schools",
    sourceUrl: "./education/schools.geojson",
    sourceId: EDU_SCHOOLS_SOURCE,
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        suffix: "glow",
        type: "circle",
        paint: (isDark, params) => {
          const scale = params?.schoolScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 1.5 * scale, 10, 4 * scale, 14, 8 * scale, 17, 14 * scale,
            ],
            "circle-blur": 1,
            "circle-color": THEMED_PAINT_COLORS.school[isDark ? "dark" : "light"],
            "circle-opacity": (params?.eduSchoolsOpacity ?? 0.85) * (isDark ? 0.14 : 0.18),
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, params) => {
          const scale = params?.schoolScale ?? 1;
          const useLevelColor = (params?.schoolLevelColor ?? 0) > 0;
          // 2026-08-08：舊的手寫 match 表列了「空中大學」「專科學校」兩個資料裡不存在的幽靈值，
          // 而真實存在的「空大及大專校院附設進修學校」10 校落 fallback 藍。改走 educationTypes SSOT，
          // 與 5 個 eduSchool* 分級層同色（9 種 school_level 全覆蓋，共 4,315 點）。
          const color = useLevelColor
            ? (schoolLevelColorExpr(THEMED_PAINT_COLORS.school[isDark ? "dark" : "light"]) as unknown as string)
            : (THEMED_PAINT_COLORS.school[isDark ? "dark" : "light"]);
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 0.6 * scale, 10, 1.2 * scale, 14, 3 * scale, 17, 5 * scale,
            ],
            "circle-color": color,
            "circle-stroke-color": isDark ? "#90caf9" : "#0d47a1",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0, 10, 0.3, 14, 0.5,
            ],
            "circle-opacity": params?.eduSchoolsOpacity ?? 0.85,
          };
        },
      },
    ],
  },

  // ── Convenience Stores (超商) ──
  {
    id: "convenienceStores",
    opacityParam: "convenienceStoresOpacity",
    sourceUrl: "./geo/convenience_stores.geojson",
    sourceId: "convenience-stores",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      denseHeatmapLayer({ layer: "convenienceStores", pointsFromZoom: DENSE_FROM.convenienceStores, intensity: 1 }),
      {
        suffix: "glow",
        type: "circle", minzoom: DENSE_FROM.convenienceStores,
        paint: (isDark, params) => {
          const scale = params?.convenienceScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 1.5 * scale, 10, 4 * scale, 14, 8 * scale, 17, 14 * scale,
            ],
            "circle-blur": 1,
            "circle-color": isDark ? "#26c6da" : "#00838f",
            "circle-opacity": isDark ? 0.12 : 0.15,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle", minzoom: DENSE_FROM.convenienceStores,
        paint: (isDark, params) => {
          const scale = params?.convenienceScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 0.6 * scale, 10, 1.2 * scale, 14, 3 * scale, 17, 5 * scale,
            ],
            "circle-color": isDark ? "#26c6da" : "#00838f",
            "circle-stroke-color": isDark ? "#80deea" : "#006064",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0, 10, 0.3, 14, 0.5,
            ],
            // P-3：乘數型透明度滑桿（opacityParam，預設 1）→ 點數分階套在主體 alpha
            "circle-opacity": POINT_OPACITY.over10k,
          };
        },
      },
    ],
  },

  // ── Post Offices (郵局，1278 點) ──
  {
    id: "postOffices",
    sourceUrl: "./civic_facilities/post_offices_national.geojson",
    sourceId: "post-offices",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        suffix: "glow",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.postOfficesScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 6 * scale, 12, 12 * scale,
            ],
            "circle-blur": 1,
            "circle-color": "#d32f2f",
            "circle-opacity": 0.15,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.postOfficesScale ?? 1;
          const opacity = params?.postOfficesOpacity ?? 0.8;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 3 * scale, 12, 6 * scale,
            ],
            "circle-color": "#d32f2f",
            "circle-stroke-color": "#b71c1c",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0, 10, 0.3, 14, 0.5,
            ],
            "circle-opacity": opacity,
          };
        },
      },
    ],
  },

  // ── iPost Boxes (i郵箱，2345 點) ──
  {
    id: "iPostBoxes",
    sourceUrl: "./civic_facilities/ibox_national.geojson",
    sourceId: "ipost-boxes",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        suffix: "glow",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.iPostBoxesScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 6 * scale, 12, 12 * scale,
            ],
            "circle-blur": 1,
            "circle-color": "#ef6c00",
            "circle-opacity": 0.15,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.iPostBoxesScale ?? 1;
          const opacity = params?.iPostBoxesOpacity ?? 0.8;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 3 * scale, 12, 6 * scale,
            ],
            "circle-color": "#ef6c00",
            "circle-stroke-color": "#e65100",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0, 10, 0.3, 14, 0.5,
            ],
            "circle-opacity": opacity,
          };
        },
      },
    ],
  },

  // ── Community Centers (社區活動中心，1794 點，8 縣市部分覆蓋) ──
  {
    id: "communityCenters",
    sourceUrl: "./civic_facilities/community_centers_national.geojson",
    sourceId: "community-centers",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        suffix: "glow",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.communityCentersScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 6 * scale, 12, 12 * scale,
            ],
            "circle-blur": 1,
            "circle-color": "#26a69a",
            "circle-opacity": 0.15,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.communityCentersScale ?? 1;
          const opacity = params?.communityCentersOpacity ?? 0.8;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 3 * scale, 12, 6 * scale,
            ],
            "circle-color": "#26a69a",
            "circle-stroke-color": "#00897b",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0, 10, 0.3, 14, 0.5,
            ],
            "circle-opacity": opacity,
          };
        },
      },
    ],
  },

  // ── Gov Service Offices (機關便民據點，702 點，type 3 類分色) ──
  {
    id: "govServiceOffices",
    sourceUrl: "./civic_facilities/gov_service_offices_national.geojson",
    sourceId: "gov-service-offices",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        suffix: "glow",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.govServiceOfficesScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 8 * scale, 12, 16 * scale,
            ],
            "circle-blur": 1,
            "circle-color": [
              "match", ["get", "type"],
              "district_office", GOV_SERVICE_PAINT_COLORS.district_office,
              "household_registration", GOV_SERVICE_PAINT_COLORS.household_registration,
              "land_office", GOV_SERVICE_PAINT_COLORS.land_office,
              GOV_SERVICE_PAINT_COLORS.district_office,
            ] as unknown as string,
            "circle-opacity": 0.15,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.govServiceOfficesScale ?? 1;
          const opacity = params?.govServiceOfficesOpacity ?? 0.9;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 4 * scale, 12, 8 * scale,
            ],
            "circle-color": [
              "match", ["get", "type"],
              "district_office", GOV_SERVICE_PAINT_COLORS.district_office,
              "household_registration", GOV_SERVICE_PAINT_COLORS.household_registration,
              "land_office", GOV_SERVICE_PAINT_COLORS.land_office,
              GOV_SERVICE_PAINT_COLORS.district_office,
            ] as unknown as string,
            "circle-stroke-color": "#3e2723",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0, 10, 0.3, 14, 0.6,
            ],
            "circle-opacity": opacity,
          };
        },
      },
    ],
  },

  // ── Public Libraries (公共圖書館，634 點) ──
  {
    id: "publicLibraries",
    sourceUrl: "./culture/public_libraries_national.geojson",
    sourceId: "public-libraries",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        suffix: "glow",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.publicLibrariesScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 8 * scale, 12, 16 * scale,
            ],
            "circle-blur": 1,
            "circle-color": "#5c6bc0",
            "circle-opacity": 0.15,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.publicLibrariesScale ?? 1;
          const opacity = params?.publicLibrariesOpacity ?? 0.9;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 4 * scale, 12, 8 * scale,
            ],
            "circle-color": "#5c6bc0",
            "circle-stroke-color": "#3949ab",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0, 10, 0.3, 14, 0.5,
            ],
            "circle-opacity": opacity,
          };
        },
      },
    ],
  },

  // ── Welfare Centers (社福中心，157 點，資料時點 2023-04) ──
  {
    id: "welfareCenters",
    sourceUrl: "./civic_facilities/welfare_centers_national.geojson",
    sourceId: "welfare-centers",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        suffix: "glow",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.welfareCentersScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 8 * scale, 12, 16 * scale,
            ],
            "circle-blur": 1,
            "circle-color": "#ec407a",
            "circle-opacity": 0.15,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.welfareCentersScale ?? 1;
          const opacity = params?.welfareCentersOpacity ?? 0.9;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 4 * scale, 12, 8 * scale,
            ],
            "circle-color": "#ec407a",
            "circle-stroke-color": "#c2185b",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0, 10, 0.3, 14, 0.5,
            ],
            "circle-opacity": opacity,
          };
        },
      },
    ],
  },

  // ── Public Retail Markets (公有零售市場，731 點) ──
  {
    id: "retailMarkets",
    sourceUrl: "./poi/public_retail_markets_national.geojson",
    sourceId: "retail-markets",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        suffix: "glow",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.retailMarketsScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 8 * scale, 12, 16 * scale,
            ],
            "circle-blur": 1,
            "circle-color": "#66bb6a",
            "circle-opacity": 0.15,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.retailMarketsScale ?? 1;
          const opacity = params?.retailMarketsOpacity ?? 0.9;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 4 * scale, 12, 8 * scale,
            ],
            "circle-color": "#66bb6a",
            "circle-stroke-color": "#388e3c",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0, 10, 0.3, 14, 0.5,
            ],
            "circle-opacity": opacity,
          };
        },
      },
    ],
  },

  // ── Public Toilets (公廁，13,281 點) ──
  // grade 4 級分色（特優/優等/普通/不合格，缺值 fallback 灰）；13k 點 → minzoom 11 控密度
  {
    id: "publicToilets",
    sourceUrl: "./environment/public_toilets_national.geojson",
    sourceId: "public-toilets",
    rebuildOnParamChange: ["heatmap", "glow", "circle", "label"],
    layers: [
      denseHeatmapLayer({ pointsFromZoom: DENSE_FROM.publicToilets, intensity: 3, opacity: { layer: "publicToilets", param: "publicToiletsOpacity" }, filter: (params) => publicToiletTypeFilter(params?.publicToiletsTypeMask) }),
      {
        suffix: "glow",
        type: "circle",
        minzoom: DENSE_FROM.publicToilets,
        filter: (params) => publicToiletTypeFilter(params?.publicToiletsTypeMask),
        paint: (_isDark, params) => {
          const scale = params?.publicToiletsScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              11, 5 * scale, 16, 12 * scale,
            ],
            "circle-blur": 1,
            "circle-color": [
              "match", ["get", "grade"],
              "特優級", "#7e57c2",
              "優等級", "#ab47bc",
              "普通級", "#ffb300",
              "不合格", "#e53935",
              "#9e9e9e",
            ] as unknown as string,
            "circle-opacity": 0.12,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        minzoom: DENSE_FROM.publicToilets,
        filter: (params) => publicToiletTypeFilter(params?.publicToiletsTypeMask),
        paint: (_isDark, params) => {
          const scale = params?.publicToiletsScale ?? 1;
          const opacity = params?.publicToiletsOpacity ?? 0.75;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              11, 2.5 * scale, 16, 6 * scale,
            ],
            "circle-color": [
              "match", ["get", "grade"],
              "特優級", "#7e57c2",
              "優等級", "#ab47bc",
              "普通級", "#ffb300",
              "不合格", "#e53935",
              "#9e9e9e",
            ] as unknown as string,
            "circle-stroke-color": "#311b92",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              11, 0, 13, 0.3, 16, 0.6,
            ],
            "circle-opacity": opacity,
          };
        },
      },
      {
        suffix: "label",
        type: "symbol",
        minzoom: 16,
        layout: {
          "text-field": ["get", "name"],
          ...poiLabelLayout(),
          "text-font": ["DIN Pro Medium", "Arial Unicode MS Regular"],
          "text-variable-anchor": ["top", "bottom", "left", "right"],
          "text-radial-offset": 0.8,
          "text-max-width": 14,
          "text-optional": true,
        },
        filter: (params) => ["all",
          publicToiletTypeFilter(params?.publicToiletsTypeMask),
          ["has", "name"],
          ["!=", ["get", "name"], ""],
        ],
        paint: (isDark, params) => ({
          "text-color": isDark ? "#f8fafc" : "#0f172a",
          ...labelHaloPaint(isDark),
          "text-opacity": params?.publicToiletsOpacity ?? 0.75,
        }),
      },
    ],
  },

  // ── 運動賽事：路線排在場館點之前（z-order：點在上）──
  // focus 子圖層平時空篩選（不畫），點選場館時由 useSportsEventRouteHighlight 換成該館 venue_id（P-6 例外：跨圖層關聯，無光暈）。
  // suffix 仍不可用 highlight／selected 等裝飾字（withPointSpec 會把裝飾子圖層的 line-opacity 壓成 0）。
  {
    id: "sportsEventRoutes",
    opacityParam: "sportsEventRoutesOpacity",
    sourceUrl: "./sports/sports_event_routes_20261222.geojson",
    sourceId: "sports-event-routes",
    attribution: "彙整自主辦公開路線圖與賽事簡章",
    rebuildOnParamChange: ["line", "focus"],
    layers: [
      {
        suffix: "line",
        type: "line",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (isDark, params) => ({
          "line-color": sportsRouteColor(isDark),
          "line-width": lineWidthExpr("standard", params?.sportsEventRoutesWidth ?? 1),
          "line-opacity": 0.85,
        }),
      },
      {
        suffix: "focus",
        type: "line",
        layout: { "line-cap": "round", "line-join": "round" },
        filter: sportsRouteFocusFilter(null),
        paint: (isDark, params) => ({
          "line-color": sportsRouteFocusColor(isDark),
          "line-width": lineWidthExpr("emphasis", params?.sportsEventRoutesWidth ?? 1),
          "line-opacity": 1,
        }),
      },
    ],
  },
  // 運動賽事場館：hook 依篩選逐館重算 n 後 setData（0 場不輸出）；半徑依 n 開根號（泡泡 B），大概位置（kind=approximate）空心。
  // 描邊色寫在 case 分支（approximate＝圖層色）：withPointSpec 只把 fallback 換成標準描邊。
  {
    id: "sportsEvents",
    opacityParam: "sportsEventsOpacity",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "sports-event-venues",
    attribution: "彙整自政府開放資料與公開賽事平台",
    dynamicData: true,
    layers: [
      {
        suffix: "circle",
        type: "circle",
        layout: {
          // 小的、場館級的畫在上面（大圈與大概位置不擋住小點）
          "circle-sort-key": ["+", ["case", ["==", ["get", "kind"], "approximate"], 0, 1000], ["-", 0, ["coalesce", ["get", "n"], 1]]],
        },
        paint: (isDark, params) => {
          const scale = params?.sportsEventsScale ?? 1;
          const color = sportsVenueColorExpr(params?.sportsEventsColorModeIdx, isDark);
          const approx = ["==", ["get", "kind"], "approximate"];
          const base = ["+", 2.5, ["*", 2.2, ["sqrt", ["max", 1, ["coalesce", ["get", "n"], 1]]]]];
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, ["*", base, 0.8 * scale], 12, ["*", base, 1.25 * scale]] as unknown as number,
            "circle-color": color as unknown as string,
            "circle-opacity": ["case", approx, 0.08, 0.85] as unknown as number,
            "circle-stroke-color": ["case", approx, color, "#ffffff"] as unknown as string,
            "circle-stroke-width": ["case", approx, 1.8, 1] as unknown as number,
            "circle-stroke-opacity": ["case", approx, 1, 0.9] as unknown as number,
          };
        },
      },
    ],
  },

  // 集會與活動：hook 依篩選重算 n／main 後 setData；半徑依 n 開根號並封頂（data/publicGatheringTypes.gatheringRadius 同式）。
  // main＝stopped（只剩取消／延期）畫灰色空心。
  {
    id: "publicGatherings",
    opacityParam: "publicGatheringsOpacity",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "public-gatherings",
    attribution: "彙整自政府公開清單與新聞報導標題",
    dynamicData: true,
    layers: [
      {
        suffix: "circle",
        type: "circle",
        layout: { "circle-sort-key": ["-", 0, ["coalesce", ["get", "n"], 0]] },
        paint: (isDark, params) => {
          const scale = params?.publicGatheringsScale ?? 1;
          const color = gatheringColorExpr(isDark);
          const stopped = ["==", ["get", "main"], GATHERING_STOPPED_ONLY];
          const base = ["min", GATHERING_RADIUS_MAX, ["+", 3, ["*", 1.1, ["sqrt", ["max", 1, ["coalesce", ["get", "n"], 1]]]]]];
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, ["*", base, 0.8 * scale], 12, ["*", base, 1.2 * scale]] as unknown as number,
            "circle-color": color as unknown as string,
            "circle-opacity": ["case", stopped, 0.08, 0.85] as unknown as number,
            "circle-stroke-color": ["case", stopped, color, "#ffffff"] as unknown as string,
            "circle-stroke-width": ["case", stopped, 1.8, 0.8] as unknown as number,
            "circle-stroke-opacity": ["case", stopped, 1, 0.9] as unknown as number,
          };
        },
      },
    ],
  },

  // ── Medical: Hospitals (醫院，451 點) ──
  {
    id: "medHospital",
    sourceUrl: "./geo/medical_hospitals.geojson",
    sourceId: "medical-hospitals",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        suffix: "glow",
        type: "circle",
        paint: (isDark, params) => {
          const scale = params?.medHospitalScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 1.5 * scale, 10, 4 * scale, 14, 8 * scale, 17, 14 * scale,
            ],
            "circle-blur": 1,
            "circle-color": medicalPoiColor("hospital", isDark),
            "circle-opacity": isDark ? 0.12 : 0.15,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, params) => {
          const scale = params?.medHospitalScale ?? 1;
          const opacity = params?.medHospitalOpacity ?? 0.9;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 0.6 * scale, 10, 1.2 * scale, 14, 3 * scale, 17, 5 * scale,
            ],
            "circle-color": medicalPoiColor("hospital", isDark),
            "circle-stroke-color": isDark ? "#ef9a9a" : "#b71c1c",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0, 10, 0.3, 14, 0.5,
            ],
            "circle-opacity": opacity,
          };
        },
      },
    ],
  },

  // ── 急救責任醫院分級（252 家，靜態 geojson；顏色由 properties.level_group 決定）──
  // 三級為序列色（暗／淡底圖方向相反，F-3）；未標分級灰色，不是「一般級」。色值 SSOT = emergencyHospitalTypes.ts。
  {
    id: "emergencyHospitals",
    sourceUrl: "./geo/emergency_hospitals.geojson",
    sourceId: "emergency-hospitals",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, params) => {
          const scale = params?.emergencyHospitalsScale ?? 1;
          const opacity = params?.emergencyHospitalsOpacity ?? 0.9;
          return {
            "circle-radius": 4.5 * scale,
            "circle-color": emergencyHospitalColorExpression(isDark),
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "#0a0a14" : "#ffffff",
            "circle-stroke-width": 1,
          };
        },
      },
    ],
  },

  // ── Medical: Clinics (診所，23,472 點) ──
  {
    id: "medClinic",
    sourceUrl: "./geo/medical_clinics.pmtiles",
    sourceId: "medical-clinics",
    pmtiles: { sourceLayer: "medical_clinics", minzoom: 0, maxzoom: 12 },
    rebuildOnParamChange: ["heatmap", "glow", "circle"],
    layers: [
      denseHeatmapLayer({ pointsFromZoom: DENSE_FROM.medClinic, intensity: 1, opacity: { layer: "medClinic", param: "medClinicOpacity" }, filter: medClinicKindFilter }),
      {
        suffix: "glow",
        type: "circle", minzoom: DENSE_FROM.medClinic,
        filter: medClinicKindFilter,
        paint: (isDark, params) => {
          const scale = params?.medClinicScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 1.5 * scale, 10, 4 * scale, 14, 8 * scale, 17, 14 * scale,
            ],
            "circle-blur": 1,
            "circle-color": medicalPoiColor("clinic", isDark),
            "circle-opacity": isDark ? 0.12 : 0.15,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle", minzoom: DENSE_FROM.medClinic,
        filter: medClinicKindFilter,
        paint: (isDark, params) => {
          const scale = params?.medClinicScale ?? 1;
          const opacity = params?.medClinicOpacity ?? 0.75;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 0.6 * scale, 10, 1.2 * scale, 14, 3 * scale, 17, 5 * scale,
            ],
            "circle-color": medicalPoiColor("clinic", isDark),
            "circle-stroke-color": isDark ? "#90caf9" : "#0d47a1",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0, 10, 0.3, 14, 0.5,
            ],
            "circle-opacity": opacity,
          };
        },
      },
    ],
  },

  // ── Medical: Pharmacies (藥局，7,680 點) ──
  {
    id: "medPharmacy",
    sourceUrl: "./geo/medical_pharmacies.pmtiles",
    sourceId: "medical-pharmacies",
    pmtiles: { sourceLayer: "medical_pharmacies", minzoom: 0, maxzoom: 12 },
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        suffix: "glow",
        type: "circle",
        paint: (isDark, params) => {
          const scale = params?.medPharmacyScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 1.5 * scale, 10, 4 * scale, 14, 8 * scale, 17, 14 * scale,
            ],
            "circle-blur": 1,
            "circle-color": medicalPoiColor("pharmacy", isDark),
            "circle-opacity": isDark ? 0.12 : 0.15,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, params) => {
          const scale = params?.medPharmacyScale ?? 1;
          const opacity = params?.medPharmacyOpacity ?? 0.8;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 0.6 * scale, 10, 1.2 * scale, 14, 3 * scale, 17, 5 * scale,
            ],
            "circle-color": medicalPoiColor("pharmacy", isDark),
            "circle-stroke-color": isDark ? "#a5d6a7" : "#1b5e20",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0, 10, 0.3, 14, 0.5,
            ],
            "circle-opacity": opacity,
          };
        },
      },
    ],
  },

  // ── Medical: AED (自動體外心臟去顫器，15,490 點) ──
  {
    id: "medAED",
    sourceUrl: "./geo/medical_aed_v2.pmtiles",
    sourceId: "medical-aed",
    pmtiles: { sourceLayer: "medical_aed", minzoom: 0, maxzoom: 12 },
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      denseHeatmapLayer({ pointsFromZoom: DENSE_FROM.medAED, intensity: 5, opacity: { layer: "medAED", param: "medAEDOpacity" } }),
      {
        suffix: "glow",
        type: "circle", minzoom: DENSE_FROM.medAED,
        paint: (isDark, params) => {
          const scale = params?.medAEDScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 1.5 * scale, 10, 4 * scale, 14, 8 * scale, 17, 14 * scale,
            ],
            "circle-blur": 1,
            "circle-color": medicalPoiColor("aed", isDark),
            "circle-opacity": isDark ? 0.12 : 0.15,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle", minzoom: DENSE_FROM.medAED,
        paint: (isDark, params) => {
          const scale = params?.medAEDScale ?? 1;
          const opacity = params?.medAEDOpacity ?? 0.75;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 0.6 * scale, 10, 1.2 * scale, 14, 3 * scale, 17, 5 * scale,
            ],
            "circle-color": medicalPoiColor("aed", isDark),
            "circle-stroke-color": isDark ? "#fff176" : "#f57f17",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0, 10, 0.3, 14, 0.5,
            ],
            "circle-opacity": opacity,
          };
        },
      },
    ],
  },

  // ── Medical: LTC (長照機構，30,764 點) ──
  {
    id: "medLTC",
    sourceUrl: "./geo/medical_ltc_v2.pmtiles",
    sourceId: "medical-ltc",
    pmtiles: { sourceLayer: "medical_ltc", minzoom: 0, maxzoom: 12 },
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      denseHeatmapLayer({ pointsFromZoom: DENSE_FROM.medLTC, intensity: 3, opacity: { layer: "medLTC", param: "medLTCOpacity" } }),
      {
        suffix: "glow",
        type: "circle", minzoom: DENSE_FROM.medLTC,
        paint: (isDark, params) => {
          const scale = params?.medLTCScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 1.5 * scale, 10, 4 * scale, 14, 8 * scale, 17, 14 * scale,
            ],
            "circle-blur": 1,
            "circle-color": medicalPoiColor("ltc", isDark),
            "circle-opacity": isDark ? 0.12 : 0.15,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle", minzoom: DENSE_FROM.medLTC,
        paint: (isDark, params) => {
          const scale = params?.medLTCScale ?? 1;
          const opacity = params?.medLTCOpacity ?? 0.75;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 0.6 * scale, 10, 1.2 * scale, 14, 3 * scale, 17, 5 * scale,
            ],
            "circle-color": medicalPoiColor("ltc", isDark),
            "circle-stroke-color": isDark ? "#ce93d8" : "#6a1b9a",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0, 10, 0.3, 14, 0.5,
            ],
            "circle-opacity": opacity,
          };
        },
      },
    ],
  },

  // ── 🗳 2026 選舉活動（owner-only）──
  // dynamicData：useElectionEventsLayer 從 owner-only RPC 拉一次，依時間軸時間寫入 `_past`（1＝已過）後 setData。
  // 色＝陣營、半徑＝規模、已過＝淡且小、取消／延期＝空心圈。色票 SSOT：data/electionEventsTypes.ts。
  // 位置精度（2026-11-08 設計稿 A＋B 版）：代表點（聚落／鄉鎮市區／縣市）單場畫在主點下面加一圈精度外環（precision）；
  // 同一代表點 2 場以上由 hook 合成 `_grp` 圖徵，畫成 group symbol（圖示 map/electionGroupIcon.ts）。
  {
    id: "electionEvents2026",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "election-events-2026",
    dynamicData: true,
    layers: [
      {
        // 精度外環：不是裝飾（資料編碼），pointSpec POINT_SPEC_EXEMPT 登記、不套點描邊規格
        suffix: "precision",
        type: "circle",
        minzoom: 5,
        filter: ["all", ["!=", ["coalesce", ["get", "_grp"], 0], 1], ["!=", ["coalesce", ["get", "_sp"], 0], 1], ["in", ["get", "location_precision"], ["literal", [...ELECTION_APPROX_PRECISIONS]]]],
        layout: { "circle-sort-key": ["-", 1, ["coalesce", ["get", "_past"], 0]] as unknown as number },
        paint: (_isDark, p) => {
          const { base, campColor, past } = electionPointExpr(p);
          const offset = ["match", ["get", "location_precision"], ...ELECTION_APPROX_PRECISIONS.flatMap((k) => [k, ELECTION_RING_OFFSET[k]]), 0];
          const op = (p?.electionEvents2026Opacity ?? 0.9) / 0.9;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, ["+", ["*", base, 0.75], offset], 12, ["+", ["*", base, 1.25], offset]] as unknown as number,
            "circle-color": campColor as unknown as string,
            "circle-opacity": ["case", past, ELECTION_RING_FILL_OPACITY.past * op, ELECTION_RING_FILL_OPACITY.upcoming * op] as unknown as number,
            "circle-stroke-color": campColor as unknown as string,
            "circle-stroke-width": ["match", ["get", "location_precision"], ...ELECTION_APPROX_PRECISIONS.flatMap((k) => [k, ELECTION_RING_STROKE[k]]), ELECTION_RING_STROKE.settlement] as unknown as number,
            "circle-stroke-opacity": ["case", past, Math.min(1, ELECTION_RING_STROKE_OPACITY.past * op), Math.min(1, ELECTION_RING_STROKE_OPACITY.upcoming * op)] as unknown as number,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        minzoom: 5,
        filter: ["all", ["!=", ["coalesce", ["get", "_grp"], 0], 1], ["!=", ["coalesce", ["get", "_sp"], 0], 1]],
        layout: { "circle-sort-key": ["-", 1, ["coalesce", ["get", "_past"], 0]] as unknown as number },
        paint: (isDark, p) => {
          const op = p?.electionEvents2026Opacity ?? 0.9;
          const { base, campColor, past } = electionPointExpr(p);
          const hollow = ["in", ["get", "event_status"], ["literal", [...ELECTION_HOLLOW_STATUSES]]];
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, ["*", base, 0.75], 12, ["*", base, 1.25]] as unknown as number,
            "circle-color": campColor as unknown as string,
            "circle-opacity": ["case", hollow, 0, past, op * ELECTION_PAST_OPACITY, op] as unknown as number,
            // withPointSpec 會把 case 的 fallback 換成標準描邊 → 空心圈的陣營色寫在條件分支
            "circle-stroke-color": ["case", hollow, campColor, mapSeamColor(isDark)] as unknown as string,
            "circle-stroke-width": ["case", hollow, 2, 0.8] as unknown as number,
            "circle-stroke-opacity": ["case", past, op * ELECTION_PAST_OPACITY, op] as unknown as number,
          };
        },
      },
      {
        // 同一代表點 2 場以上：圖示已含陣營比例與已舉辦淡化；陣營篩選由 hook 在分組前套用
        // 確切地點多場（_spr＝1）在 z13 附近淡出、改由 spread 子圖層畫各場（map/electionSpread.ts）
        suffix: "group",
        type: "symbol",
        minzoom: 5,
        filter: ["==", ["coalesce", ["get", "_grp"], 0], 1],
        skipCategoryFilter: true,
        layout: (_isDark, p) => {
          const scale = p?.electionEvents2026Scale ?? 1;
          return {
            "icon-image": ["get", "_img"],
            "icon-size": ["interpolate", ["linear"], ["zoom"], 6, 0.8 * ELECTION_GROUP_ICON_SCALE * scale, 12, 1.15 * ELECTION_GROUP_ICON_SCALE * scale],
            "icon-allow-overlap": true,
            "icon-ignore-placement": true,
            "symbol-sort-key": ["-", 1, ["coalesce", ["get", "_past"], 0]],
          };
        },
        paint: (_isDark, p) => {
          const op = p?.electionEvents2026Opacity ?? 0.9;
          const spr = ["==", ["coalesce", ["get", "_spr"], 0], 1];
          return {
            "icon-opacity": ["interpolate", ["linear"], ["zoom"],
              SPREAD_MINZOOM - SPREAD_FADE, op,
              SPREAD_MINZOOM + SPREAD_FADE, ["case", spr, 0, op]] as unknown as number,
          };
        },
      },
      {
        // 確切地點多場拉近展開（z≥13）：各場自己的點緊密排成一簇，固定 px 位移（icon-offset），點各點開該場
        suffix: "spread",
        type: "symbol",
        minzoom: SPREAD_MINZOOM - SPREAD_FADE,
        filter: ["==", ["coalesce", ["get", "_sp"], 0], 1],
        skipCategoryFilter: true,
        layout: (isDark, p) => ({
          "icon-image": ["concat", ["get", "_img"], isDark ? "-d" : "-l"],
          "icon-size": p?.electionEvents2026Scale ?? 1,
          "icon-offset": ["get", "_ofs"],
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
          "symbol-sort-key": ["-", 1, ["coalesce", ["get", "_past"], 0]],
        }),
        paint: (_isDark, p) => {
          const op = p?.electionEvents2026Opacity ?? 0.9;
          return {
            "icon-opacity": ["interpolate", ["linear"], ["zoom"], SPREAD_MINZOOM - SPREAD_FADE, 0, SPREAD_MINZOOM + SPREAD_FADE, op] as unknown as number,
          };
        },
      },
    ],
  },
  overlaySlot("GB", 1), // 英國國家包（src/countries/gb/）
  overlaySlot("IE", 1), // 愛爾蘭國家包（src/countries/ie/）
  // ── 🗳 2026 議員選區（公開 RPC，一次抓全臺）──
  // useCouncilDistrictsLayer 讀靜態快照 get_council_districts_2026.json 後 setData；loader 另加每區一個面內代表點（_label=1）掛選區名。
  // 目前 161 區全為區域選區（原住民選區無對應範圍，不在資料內）。
  {
    id: "councilDistricts2026",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "council-districts-2026",
    dynamicData: true,
    layers: [
      {
        suffix: "fill",
        type: "fill",
        filter: ["!=", ["geometry-type"], "Point"],
        paint: (_isDark, p) => ({
          "fill-color": COUNCIL_DISTRICT_COLOR,
          "fill-opacity": 0.12 * (p?.councilDistricts2026Opacity ?? 0.9),
        }),
      },
      {
        suffix: "line",
        type: "line",
        filter: ["!=", ["geometry-type"], "Point"],
        paint: (_isDark, p) => ({
          "line-color": COUNCIL_DISTRICT_COLOR,
          "line-width": ["interpolate", ["linear"], ["zoom"], 7, 0.8, 12, 2] as unknown as number,
          "line-opacity": p?.councilDistricts2026Opacity ?? 0.9,
        }),
      },
      {
        suffix: "label",
        type: "symbol",
        minzoom: 8,
        filter: ["==", ["get", "_label"], 1],
        layout: {
          "text-field": ["get", "district_name"],
          ...poiLabelLayout(),
          "text-font": ["DIN Pro Medium", "Arial Unicode MS Regular"],
          "text-max-width": 8,
          "text-optional": true,
        },
        paint: (dark, p) => ({
          "text-color": dark ? "#ede9fe" : "#4c1d95",
          ...labelHaloPaint(dark),
          "text-opacity": p?.councilDistricts2026Opacity ?? 0.9,
        }),
      },
    ],
  },
  // ── 🗳 2024 投開票所（公開）──
  // 低縮放熱區：usePollingStationsLayer 開圖層時由全臺靜態快照（polling_stations_2024.json）算熱區點 setData。
  // 中性／投票率模式＝單色熱區（選舉人數加權）；領先政黨模式＝三黨各一層（各黨 2024 總統票數加權，三個開關個別控制）。
  // 不用的層 opacity 歸零（不 rebuild）；z11.5→12.5 淡出、與 z12 起的點位交接。熱區不可點擊（gisClickRegistry 不登記）。
  {
    id: "pollingStations2024",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "polling-stations-2024-heat",
    dynamicData: true,
    layers: [
      { mode: "neutral" as const, suffix: "neutral", weight: "w_electors", color: POLLING_NEUTRAL_COLOR, toggle: null },
      ...POLLING_HEAT_PARTIES.map((party) => ({
        mode: "lead" as const, suffix: party, weight: `w_${party}`, color: POLLING_LEAD_COLOR[party],
        toggle: `pollingStations2024Heat${party[0]!.toUpperCase()}${party.slice(1)}`,
      })),
    ].map(({ mode, suffix, weight, color, toggle }): OverlayLayerSpec => ({
      suffix,
      type: "heatmap",
      maxzoom: POLLING_HEAT_FADE[1],
      paint: (_isDark, p) => {
        const idx = p?.pollingStations2024ColorByIdx ?? POLLING_COLOR_MODES.indexOf(POLLING_DEFAULT_COLOR_MODE);
        const current = POLLING_COLOR_MODES[idx] ?? POLLING_DEFAULT_COLOR_MODE;
        // 投票率模式的熱區也用中性（選舉人數）——投票率是比率，不能用密度表現
        const activeMode = current === "lead" ? "lead" : "neutral";
        const on = activeMode === mode && (toggle === null || (p?.[toggle] ?? 1) > 0);
        const base = on ? Math.min(1, ((p?.pollingStations2024Opacity ?? 0.9) / 0.9) * 0.8) : 0;
        if (mode === "neutral") {
          return {
            ...heatmapPaint(1, 1, ["get", weight], pollingHeatRamp(color)),
            "heatmap-opacity": ["interpolate", ["linear"], ["zoom"], POLLING_HEAT_FADE[0], base, POLLING_HEAT_FADE[1], 0],
          };
        }
        // 三黨：每所只進該所領先政黨那一層（loader 已把非領先黨權重設 0），三層空間上大致互斥，不會整片混色
        return {
          ...heatmapPaint(1, 1.6, ["get", weight], pollingHeatRamp(color)),
          "heatmap-opacity": ["interpolate", ["linear"], ["zoom"], POLLING_HEAT_FADE[0], base, POLLING_HEAT_FADE[1], 0],
        };
      },
    })),
  },
  // 點位：usePollingStationsLayer 依視窗 bbox（zoom ≥ 12）從全臺靜態快照篩選後 setData。
  // 色＝中性單色（預設）／2024 總統領先政黨（loader 衍生 `lead`）／投票率五階；precision='road'（僅路名）淡化。色票 SSOT：data/pollingStationsTypes.ts。
  {
    id: "pollingStations2024",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "polling-stations-2024",
    dynamicData: true,
    layers: [
      {
        suffix: "circle",
        type: "circle",
        minzoom: POLLING_MIN_ZOOM,
        paint: (isDark, p) => {
          const op = p?.pollingStations2024Opacity ?? 0.9;
          const mode = POLLING_COLOR_MODES[p?.pollingStations2024ColorByIdx ?? POLLING_COLOR_MODES.indexOf(POLLING_DEFAULT_COLOR_MODE)] ?? POLLING_DEFAULT_COLOR_MODE;
          const leadColor = [
            "match", ["get", "lead"],
            "dpp", POLLING_LEAD_COLOR.dpp,
            "kmt", POLLING_LEAD_COLOR.kmt,
            "tpp", POLLING_LEAD_COLOR.tpp,
            POLLING_LEAD_COLOR.tie,
          ];
          const turnoutColor = [
            "case", ["<", ["get", "pres24_turnout"], 0], POLLING_LEAD_COLOR.tie,
            [
              "step", ["get", "pres24_turnout"],
              POLLING_TURNOUT_COLORS[0],
              ...POLLING_TURNOUT_BREAKS.flatMap((b, i) => [b, POLLING_TURNOUT_COLORS[i + 1]]),
            ],
          ];
          return {
            "circle-radius": 3,
            "circle-color": (mode === "turnout" ? turnoutColor : mode === "lead" ? leadColor : POLLING_NEUTRAL_COLOR) as unknown as string,
            // z12 起出點、z12.5 淡入到滿（與熱區交接，見 POLLING_POINT_FADE）
            "circle-opacity": [
              "interpolate", ["linear"], ["zoom"],
              POLLING_POINT_FADE[0], ["case", ["==", ["get", "precision"], "road"], 0.35 * op * POLLING_ROAD_OPACITY, 0.35 * op],
              POLLING_POINT_FADE[1], ["case", ["==", ["get", "precision"], "road"], op * POLLING_ROAD_OPACITY, op],
            ] as unknown as number,
            // 中性＝白點：淺色底圖的接縫色也是白，改深灰描邊才看得到
            "circle-stroke-color": mode === "neutral" && !isDark ? "#475569" : mapSeamColor(isDark),
            "circle-stroke-width": 0.8,
            "circle-stroke-opacity": ["interpolate", ["linear"], ["zoom"], POLLING_POINT_FADE[0], 0.35, POLLING_POINT_FADE[1], 1] as unknown as number,
          };
        },
      },
    ],
  },
  // ── News Events (新聞事件) ──
  // dynamicData：資料由 useNewsEventsLayer 按日從 Supabase 餵入；
  // sourceUrl 僅作為 newsEventsLoader 的靜態 fallback（Supabase 未設定時）
  {
    id: "newsEvents",
    opacityParam: "newsEventsOpacity",
    sourceUrl: "./geo/news_events.geojson",
    sourceId: "news-events",
    dynamicData: true,
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        // 階段 B+：critical halo（gis_relevance=3 + severity>=2 才亮的白色背景光暈）
        suffix: "critical-halo",
        type: "circle",
        paint: (isDark, params) => {
          const s = params?.newsScale ?? 1;
          const isCritical = [
            "all",
            [">=", ["coalesce", ["get", "max_gis_relevance"], 0], 3],
            [">=", ["coalesce", ["get", "max_severity"], 0], 2],
          ];
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              5, 14 * s, 10, 24 * s, 14, 36 * s,
            ],
            "circle-blur": 1.2,
            "circle-color": THEMED_PAINT_COLORS.newsCriticalHalo[isDark ? "dark" : "light"],
            "circle-opacity": [
              "case",
              isCritical,
              isDark ? 0.3 : 0.35,
              0,
            ] as unknown as number,
          };
        },
      },
      {
        suffix: "glow",
        type: "circle",
        paint: (isDark, params) => {
          const s = params?.newsScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              5, 6 * s, 10, 12 * s, 14, 18 * s,
            ],
            "circle-blur": 1,
            "circle-color": THEMED_PAINT_COLORS.newsGlow[isDark ? "dark" : "light"],
            "circle-opacity": isDark ? 0.15 : 0.18,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, params) => {
          const s = params?.newsScale ?? 1;
          // 階段 B：event_count 1→1x、5→1.6x、15→2.4x、50→3.2x
          const countMult = [
            "interpolate", ["linear"], ["coalesce", ["get", "event_count"], 1],
            1, 1, 5, 1.6, 15, 2.4, 50, 3.2,
          ];
          // 階段 B+：severity 加成 — sev 3 → ×1.6、sev 2 → ×1.3、其他 ×1
          const sevMult = [
            "case",
            [">=", ["coalesce", ["get", "max_severity"], 0], 3], 1.6,
            [">=", ["coalesce", ["get", "max_severity"], 0], 2], 1.3,
            1,
          ];
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              5, ["*", 3 * s, countMult, sevMult],
              10, ["*", 5 * s, countMult, sevMult],
              14, ["*", 8 * s, countMult, sevMult],
            ] as unknown as number,
            "circle-color": NEWS_CATEGORY_COLOR_EXPR as unknown as string,
            "circle-stroke-color": isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.3)",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              5, 0, 10, 0.5, 14, 1,
            ],
            "circle-opacity": [
              "case",
              ["==", ["get", "category"], "other"],
              isDark ? 0.4 : 0.35,
              isDark ? 0.9 : 0.8,
            ] as unknown as number,
          };
        },
      },
      {
        // 階段 B：event_count ≥ 2 時在點上顯示數字
        suffix: "count",
        type: "symbol",
        layout: {
          "text-field": [
            "case",
            [">=", ["coalesce", ["get", "event_count"], 0], 2],
            ["to-string", ["get", "event_count"]],
            "",
          ] as unknown as string,
          "text-size": [
            "interpolate", ["linear"], ["zoom"],
            5, 9, 10, 11, 14, 13,
          ],
          "text-font": ["DIN Pro Bold", "Arial Unicode MS Bold"],
          "text-allow-overlap": true,
          "text-ignore-placement": true,
        },
        paint: (isDark) => ({
          "text-color": isDark ? "#fff" : "#1a1a1a",
          "text-halo-color": isDark ? "rgba(0,0,0,0.7)" : "rgba(255,255,255,0.9)",
          "text-halo-width": 1.2,
          // 讓整層 opacity multiplier 同時涵蓋事件數字與底下的 halo。
          "text-opacity": 1,
        }),
      },
    ],
  },

  // ── Active Faults (活動斷層地質敏感區) ──
  {
    id: "activeFaults",
    sourceUrl: "./geo/active_faults.geojson",
    sourceId: "active-faults",
    layers: [
      {
        suffix: "glow",
        type: "line",
        paint: (isDark) => ({
          "line-color": isDark ? "#ef5350" : "#c62828",
          "line-width": 8,
          "line-blur": 6,
          "line-opacity": isDark ? 0.08 : 0.12,
        }),
      },
      {
        suffix: "fill",
        type: "fill",
        paint: (isDark) => ({
          "fill-color": isDark ? "#ef5350" : "#e53935",
          "fill-opacity": isDark ? 0.12 : 0.15,
        }),
      },
      {
        suffix: "line",
        type: "line",
        paint: (isDark) => ({
          "line-color": isDark ? "#ef5350" : "#c62828",
          "line-width": isDark ? 1.5 : 2,
          "line-opacity": isDark ? 0.5 : 0.6,
        }),
      },
    ],
  },

  // ── 流域 Basin (polygon outline) ──
  {
    id: "waterBasins",
    sourceUrl: "./geo/water_basins.geojson",
    sourceId: "water-basins",
    layers: [
      {
        suffix: "glow",
        type: "line",
        paint: (isDark, p) => ({
          "line-color": isDark ? "#4dd0e1" : "#0891b2",
          "line-width": 8,
          "line-blur": 5,
          "line-opacity": (isDark ? 0.18 : 0.15) * (p?.waterBasinOpacity ?? 1),
        }),
      },
      {
        suffix: "line",
        type: "line",
        paint: (isDark, p) => ({
          "line-color": isDark ? "#4dd0e1" : "#0891b2",
          "line-width": isDark ? 0.8 : 1.2,
          "line-opacity": (isDark ? 0.55 : 0.65) * (p?.waterBasinOpacity ?? 1),
          "line-dasharray": [2, 2],
        }),
      },
    ],
  },

  // ── 河川 River (河道多邊形 — 河床面，補齊 river_lines 缺漏的支流) ──
  // PMTiles 向量切片（原 11MB GeoJSON 全量載入 → 按需載入）
  {
    id: "waterRivers",
    sourceUrl: "./geo/water_river_polygons.pmtiles",
    sourceId: "water-river-polygons",
    pmtiles: { sourceLayer: "river_polygons", minzoom: 4, maxzoom: 13 },
    layers: [
      {
        suffix: "glow",
        type: "line",
        paint: (isDark, p) => ({
          "line-color": isDark ? "#38bdf8" : "#0284c7",
          "line-width": 4 * (p?.waterRiverWidth ?? 1),
          "line-blur": 3,
          "line-opacity": (isDark ? 0.2 : 0.15) * (p?.waterRiverOpacity ?? 1),
        }),
      },
      {
        suffix: "fill",
        type: "fill",
        paint: (isDark, p) => ({
          "fill-color": isDark ? "#38bdf8" : "#0284c7",
          "fill-opacity": (isDark ? 0.25 : 0.22) * (p?.waterRiverOpacity ?? 1),
        }),
      },
      {
        suffix: "outline",
        type: "line",
        paint: (isDark, p) => ({
          "line-color": isDark ? "#7dd3fc" : "#0369a1",
          "line-width": 0.6 * (p?.waterRiverWidth ?? 1),
          "line-opacity": (isDark ? 0.7 : 0.6) * (p?.waterRiverOpacity ?? 1),
        }),
      },
    ],
  },

  // ── 河川 River (line, 中央管主流 transmission-like glow) ──
  // PMTiles 向量切片（原 16MB GeoJSON 全量載入 → 按需載入）
  {
    id: "waterRivers",
    sourceUrl: "./geo/water_rivers.pmtiles",
    sourceId: "water-rivers",
    pmtiles: { sourceLayer: "rivers", minzoom: 4, maxzoom: 13 },
    layers: [
      {
        suffix: "glow-2",
        type: "line",
        paint: (isDark, p) => ({
          "line-color": isDark ? "#38bdf8" : "#0284c7",
          "line-width": 10 * (p?.waterRiverWidth ?? 1),
          "line-blur": 7,
          "line-opacity": (isDark ? 0.12 : 0.1) * (p?.waterRiverOpacity ?? 1),
        }),
      },
      {
        suffix: "glow-1",
        type: "line",
        paint: (isDark, p) => ({
          "line-color": isDark ? "#38bdf8" : "#0284c7",
          "line-width": 4 * (p?.waterRiverWidth ?? 1),
          "line-blur": 2.5,
          "line-opacity": (isDark ? 0.3 : 0.28) * (p?.waterRiverOpacity ?? 1),
        }),
      },
      {
        suffix: "core",
        type: "line",
        paint: (isDark, p) => ({
          "line-color": isDark ? "#7dd3fc" : "#0369a1",
          "line-width": (isDark ? 1.2 : 1.6) * (p?.waterRiverWidth ?? 1),
          "line-opacity": (isDark ? 0.85 : 0.85) * (p?.waterRiverOpacity ?? 1),
        }),
      },
    ],
  },

  // ── 堤防 Levee (amber line — 4,222 筆防洪骨架；status=待建 用 case expression 淡化) ──
  // PMTiles 向量切片（原 1.9MB GeoJSON → 按需載入；status 屬性保留供 case expression）
  {
    id: "waterLevees",
    sourceUrl: "./geo/water_levees.pmtiles",
    sourceId: "water-levees",
    pmtiles: { sourceLayer: "levees", minzoom: 5, maxzoom: 13 },
    layers: [
      {
        suffix: "glow",
        type: "line",
        paint: (isDark, p) => ({
          "line-color": isDark ? "#f59e0b" : "#b45309",
          "line-width": 3 * (p?.waterLeveeWidth ?? 1),
          "line-blur": 2,
          "line-opacity": ["case",
            ["==", ["get", "status"], "待建"], 0.08 * (p?.waterLeveeOpacity ?? 1),
            (isDark ? 0.22 : 0.18) * (p?.waterLeveeOpacity ?? 1),
          ],
        }),
      },
      {
        suffix: "core",
        type: "line",
        paint: (isDark, p) => ({
          "line-color": ["case",
            ["==", ["get", "status"], "待建"], (isDark ? "#fcd34d" : "#b45309"),
            (isDark ? "#fbbf24" : "#92400e"),
          ],
          "line-width": (isDark ? 0.9 : 1.1) * (p?.waterLeveeWidth ?? 1),
          "line-opacity": ["case",
            ["==", ["get", "status"], "待建"], 0.45 * (p?.waterLeveeOpacity ?? 1),
            (isDark ? 0.85 : 0.8) * (p?.waterLeveeOpacity ?? 1),
          ],
        }),
      },
    ],
  },

  // ── 雨水下水道（真實管徑）Storm Drains 1:1（G29 方向 C／TWL-5；30 天地圖挑戰 Day 14）──
  // 臺北、桃園、嘉義市管線 31,434 段＋人孔（z14 起進圖磚）。上游 analytics storm_drainage_pipes/01_build.py。
  // 線寬＝max(依管徑分階的最小像素, 真實寬度像素)：wd＝管寬(m)÷cos(緯度)，乘赤道每公尺像素
  // 512·2^z／40,075,016.686 → 任何緯度、拉到最近時地圖管寬＝地底真實管徑（1:1）。
  // 每個整數縮放一個 stop（zoom 只能在頂層 interpolate），exponential 2 讓 stop 之間仍是精確 1:1。
  {
    id: "stormDrainage",
    sourceUrl: "./geo/storm_drainage_20261202.pmtiles",
    sourceId: "storm-drainage",
    pmtiles: { sourceLayer: "storm_drainage", minzoom: 6, maxzoom: 16 },
    attribution: "臺北市政府工務局水利工程處、桃園市政府水務局、嘉義市政府 雨水下水道管線／人孔（data.gov.tw 145829、25914、52453、128497、25924、52454）· 政府資料開放授權條款第1版",
    layers: [
      {
        // 管徑未提供（927 段）：細虛線，不假裝知道寬度
        suffix: "unknown",
        type: "line",
        filter: ["all", ["==", ["get", "kind_g"], "pipe"], ["!=", ["typeof", ["get", "wd"]], "number"]],
        layout: { "line-cap": "butt", "line-join": "round" },
        paint: (isDark, p) => ({
          "line-color": isDark ? STORM_DRAIN_COLORS.unknown.dark : STORM_DRAIN_COLORS.unknown.light,
          "line-width": 0.8,
          "line-dasharray": [2, 2],
          "line-opacity": 0.8 * (p?.stormDrainageOpacity ?? 0.9),
        }),
      },
      {
        suffix: "core",
        type: "line",
        filter: ["all", ["==", ["get", "kind_g"], "pipe"], ["==", ["typeof", ["get", "wd"]], "number"]],
        layout: { "line-cap": "butt", "line-join": "round" },
        paint: (isDark, p) => ({
          "line-color": isDark ? STORM_DRAIN_COLORS.pipe.dark : STORM_DRAIN_COLORS.pipe.light,
          "line-width": stormDrainTrueSize("wd", stormDrainMinPx(p?.stormDrainageMinScale ?? 1)),
          "line-opacity": 0.85 * (p?.stormDrainageOpacity ?? 0.9),
        }),
      },
      {
        // 人孔：z15 起；孔蓋直徑 dd（嘉義市來源值、其餘假設 0.6 m）同樣 1:1，平貼地面（pitch 時跟著透視）
        suffix: "manhole",
        type: "circle",
        minzoom: 15,
        filter: ["==", ["get", "kind_g"], "manhole"],
        layout: {},
        paint: (isDark, p) => ({
          "circle-radius": stormDrainTrueSize("dd", 1.5 * (p?.stormDrainageMinScale ?? 1), 0.5),
          "circle-color": isDark ? STORM_DRAIN_COLORS.manhole.dark : STORM_DRAIN_COLORS.manhole.light,
          "circle-opacity": 0.9 * (p?.stormDrainageOpacity ?? 0.9),
          "circle-stroke-color": isDark ? STORM_DRAIN_COLORS.pipe.dark : STORM_DRAIN_COLORS.pipe.light,
          "circle-stroke-width": 0.6,
          "circle-stroke-opacity": 0.9 * (p?.stormDrainageOpacity ?? 0.9),
          "circle-pitch-alignment": "map",
          "circle-pitch-scale": "map",
        }),
      },
    ],
  },

  // ── 灌排渠道 Canal (全台 17 管理處 29,469 條，依屬性 3 色) ──
  // t: 灌溉專用渠道(teal) / 下游具引灌需求(purple) / 下游不具引灌需求+宜蘭(slate)
  // PMTiles 向量切片（原 6.8MB GeoJSON、29,469 條 → 按需載入；t 屬性保留供 match expression）
  {
    id: "waterCanals",
    sourceUrl: "./geo/water_canals.pmtiles",
    sourceId: "water-canals",
    pmtiles: { sourceLayer: "canals", minzoom: 5, maxzoom: 13 },
    layers: [
      {
        suffix: "glow",
        type: "line",
        paint: (isDark, p) => ({
          "line-color": [
            "match", ["get", "t"],
            "灌溉專用渠道", THEMED_PAINT_COLORS.canalIrrigation[isDark ? "dark" : "light"],
            "下游具引灌需求", THEMED_PAINT_COLORS.canalDownstream[isDark ? "dark" : "light"],
            THEMED_PAINT_COLORS.canalOther[isDark ? "dark" : "light"],
          ] as unknown as string,
          "line-width": 3 * (p?.waterCanalWidth ?? 1),
          "line-blur": 2,
          "line-opacity": (isDark ? 0.22 : 0.18) * (p?.waterCanalOpacity ?? 1),
        }),
      },
      {
        suffix: "core",
        type: "line",
        paint: (isDark, p) => ({
          "line-color": [
            "match", ["get", "t"],
            "灌溉專用渠道", THEMED_PAINT_COLORS.canalIrrigation[isDark ? "dark" : "light"],
            "下游具引灌需求", THEMED_PAINT_COLORS.canalDownstream[isDark ? "dark" : "light"],
            THEMED_PAINT_COLORS.canalOther[isDark ? "dark" : "light"],
          ] as unknown as string,
          "line-width": (isDark ? 0.5 : 0.8) * (p?.waterCanalWidth ?? 1),
          "line-opacity": (isDark ? 0.7 : 0.75) * (p?.waterCanalOpacity ?? 1),
        }),
      },
    ],
  },

  // ── 水資源管制區 (水源保護區 + 地下水管制區，合併 128 polygon) ──
  // zone_kind 分 4 種，fill 顏色各異：
  //   protection             (107)  飲用水水源保護區  → emerald 綠
  //   groundwater_control_2  (11)   禁止超抽          → red 紅（警告）
  //   groundwater_control_1  (1)    限制超抽          → orange 橙
  //   groundwater_region     (9)    地下水分區面      → neutral 灰（僅輪廓薄化）
  {
    id: "waterProtectionZones",
    sourceUrl: "./geo/water_protection_zones.geojson",
    sourceId: "water-protection-zones",
    layers: [
      {
        suffix: "fill",
        type: "fill",
        paint: (isDark, p) => ({
          "fill-color": ["match", ["get", "zone_kind"],
            "protection",            (isDark ? "#10b981" : "#047857"),
            "groundwater_control_2", (isDark ? "#ef4444" : "#b91c1c"),
            "groundwater_control_1", (isDark ? "#f97316" : "#c2410c"),
            "groundwater_region",    (isDark ? "#94a3b8" : "#64748b"),
            /* default */            (isDark ? "#94a3b8" : "#64748b"),
          ],
          "fill-opacity": ["match", ["get", "zone_kind"],
            "protection",            0.32 * (p?.waterProtectionZoneOpacity ?? 1),
            "groundwater_control_2", 0.40 * (p?.waterProtectionZoneOpacity ?? 1),
            "groundwater_control_1", 0.35 * (p?.waterProtectionZoneOpacity ?? 1),
            "groundwater_region",    0.08 * (p?.waterProtectionZoneOpacity ?? 1),
            /* default */            0.2 * (p?.waterProtectionZoneOpacity ?? 1),
          ],
        }),
      },
      {
        suffix: "outline",
        type: "line",
        paint: (isDark, p) => ({
          "line-color": ["match", ["get", "zone_kind"],
            "protection",            (isDark ? "#34d399" : "#065f46"),
            "groundwater_control_2", (isDark ? "#fca5a5" : "#991b1b"),
            "groundwater_control_1", (isDark ? "#fdba74" : "#9a3412"),
            "groundwater_region",    (isDark ? "#cbd5e1" : "#475569"),
            /* default */            (isDark ? "#cbd5e1" : "#475569"),
          ],
          "line-width": ["match", ["get", "zone_kind"],
            "groundwater_region", 0.6,
            /* default */         1.2,
          ],
          "line-opacity": (isDark ? 0.75 : 0.7) * (p?.waterProtectionZoneOpacity ?? 1),
        }),
      },
    ],
  },

  // ── 水庫 Reservoir (polygon — 蓄水範圍) ──
  // PMTiles 向量切片（原 19MB GeoJSON → 按需載入；name/reservoir_name 等屬性保留供 popup）
  {
    id: "waterReservoirs",
    opacityParam: "waterReservoirsOpacity",
    sourceUrl: "./geo/water_reservoirs.pmtiles",
    sourceId: "water-reservoir-poly",
    pmtiles: { sourceLayer: "reservoirs", minzoom: 5, maxzoom: 13 },
    layers: [
      {
        suffix: "glow",
        type: "line",
        paint: (isDark) => ({
          "line-color": isDark ? "#22d3ee" : "#0891b2",
          "line-width": 10,
          "line-blur": 6,
          "line-opacity": isDark ? 0.25 : 0.2,
        }),
      },
      {
        suffix: "fill",
        type: "fill",
        paint: (isDark) => ({
          "fill-color": isDark ? RESERVOIR_WATER_COLOR.dark : RESERVOIR_WATER_COLOR.light,
          "fill-opacity": isDark ? 0.35 : 0.3,
        }),
      },
      {
        suffix: "outline",
        type: "line",
        paint: (isDark) => ({
          "line-color": isDark ? "#67e8f9" : "#0e7490",
          "line-width": isDark ? 1 : 1.2,
          "line-opacity": isDark ? 0.8 : 0.8,
        }),
      },
    ],
  },

  // 2026-04-22: ② 光球 bubble + ③ 靜態 pillar 已由 Three.js 水位計取代
  // （src/three/ReservoirScene.ts，外殼容量 + 內水位蓄水率）

  // ── 水庫 Reservoir (point — 壩體，白色發光節點像 Atlas power plants) ──
  {
    id: "waterReservoirs",
    opacityParam: "waterReservoirsOpacity",
    sourceUrl: "./geo/water_dams.geojson",
    sourceId: "water-reservoir-dams",
    layers: [
      {
        suffix: "glow-2",
        type: "circle",
        paint: (isDark, params) => {
          const scale = params?.waterReservoirsScale ?? 1;
          return {
          "circle-radius": [
            "interpolate", ["linear"], ["coalesce", ["get", "dam_height_m"], 20],
            0, 10 * scale, 50, 22 * scale, 200, 34 * scale,
          ],
          "circle-color": "#ffffff",
          "circle-blur": 1.8,
          "circle-opacity": isDark ? 0.35 : 0.28,
          };
        },
      },
      {
        suffix: "glow-1",
        type: "circle",
        paint: (isDark, params) => {
          const scale = params?.waterReservoirsScale ?? 1;
          return {
          "circle-radius": [
            "interpolate", ["linear"], ["coalesce", ["get", "dam_height_m"], 20],
            0, 5 * scale, 50, 10 * scale, 200, 16 * scale,
          ],
          "circle-color": "#ffffff",
          "circle-blur": 0.8,
          "circle-opacity": isDark ? 0.7 : 0.55,
          };
        },
      },
      {
        suffix: "core",
        type: "circle",
        paint: (isDark, params) => {
          const scale = params?.waterReservoirsScale ?? 1;
          return {
          "circle-radius": [
            "interpolate", ["linear"], ["coalesce", ["get", "dam_height_m"], 20],
            0, 2.5 * scale, 50, 4.5 * scale, 200, 7 * scale,
          ],
          "circle-color": isDark ? "#ffffff" : "#0e7490",
          "circle-stroke-color": isDark ? "#67e8f9" : "#0891b2",
          "circle-stroke-width": 1.2,
          "circle-opacity": 1,
          };
        },
      },
    ],
  },

  // ── 水庫即時水情 Reservoir status（R6 段 2，2026-10-06：平面版，預設）──
  // 資料由 useReservoirStatusLayer 依時間軸 setData（與 3D 水位計同一份 statuses）。
  // 色＝警示等級（同 3D 水柱色，缺值為「無資料」灰）、大小＝有效容量立方根（同 3D 外殼），蓄水率 % 文字。
  // 排在壩體之後＝疊在壩體點上；「立體效果」開時 Three.js 水位計疊在更上面，平面點保留當點選目標。
  {
    id: "waterReservoirs",
    opacityParam: "waterReservoirsOpacity",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "water-reservoir-status",
    dynamicData: true,
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => ({
          "circle-radius": reservoirCapacityRadiusExpr(params?.waterReservoirsScale ?? 1),
          "circle-color": reservoirAlertColorExpr(),
          "circle-opacity": POINT_OPACITY.base,
        }),
      },
      {
        suffix: "label",
        type: "symbol",
        minzoom: 9,
        layout: {
          "text-field": reservoirPctLabelExpr(),
          // T-2 計數徽章：11／13 Bold、可重疊、底圖色 halo
          "text-font": ["DIN Pro Bold", "Arial Unicode MS Bold"],
          ...badgeLabelLayout(),
          "text-anchor": "top",
          "text-offset": [0, 0.9],
        },
        paint: (isDark) => ({
          // text-opacity 要有基底值：applyLayerOpacity 只縮放既有的 *-opacity 鍵，透明度滑桿才會作用在文字
          "text-opacity": 1,
          "text-color": isDark ? "#e5e7eb" : "#1f2937",
          ...labelHaloPaint(isDark),
        }),
      },
    ],
  },

  // ── 滯洪池 Detention Basin（防洪儲水池，56 點：tainan 45 + taoyuan 11）──
  {
    id: "waterDetentionBasins",
    sourceUrl: "./geo/water_detention_basins.geojson",
    sourceId: "water-detention-basins",
    layers: [
      {
        suffix: "glow",
        type: "circle",
        paint: (isDark, p) => {
          const scale = p?.detentionBasinScale ?? 1;
          const opacity = p?.detentionBasinOpacity ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              8, 4 * scale,
              12, 9 * scale,
              16, 14 * scale,
            ],
            "circle-color": "#0284c7",
            "circle-blur": 1.2,
            "circle-opacity": (isDark ? 0.45 : 0.35) * opacity,
          };
        },
      },
      {
        suffix: "core",
        type: "circle",
        paint: (isDark, p) => {
          const scale = p?.detentionBasinScale ?? 1;
          const opacity = p?.detentionBasinOpacity ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              8, 2 * scale,
              12, 4 * scale,
              16, 6 * scale,
            ],
            "circle-color": "#0284c7",
            "circle-stroke-color": isDark ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.5)",
            "circle-stroke-width": 0.8,
            "circle-opacity": 0.95 * opacity,
          };
        },
      },
    ],
  },

  // ── 水利設施 Facility (抽水/淨水/水塔) ──
  {
    id: "waterFacilities",
    sourceUrl: "./geo/water_facilities.geojson",
    sourceId: "water-facilities",
    layers: [
      {
        suffix: "glow",
        type: "circle",
        paint: (isDark, p) => ({
          "circle-radius": 7 * (p?.waterFacilityScale ?? 1),
          "circle-color": [
            "match", ["get", "facility_type"],
            "pump_station", "#60a5fa",
            "pump_station_official", "#2563eb",
            "treatment_plant", "#34d399",
            "water_tower", "#fbbf24",
            "#9ca3af",
          ],
          "circle-blur": 1.2,
          "circle-opacity": (isDark ? 0.4 : 0.3) * (p?.waterFacilityOpacity ?? 1),
        }),
      },
      {
        suffix: "core",
        type: "circle",
        paint: (isDark, p) => ({
          "circle-radius": 3 * (p?.waterFacilityScale ?? 1),
          "circle-color": [
            "match", ["get", "facility_type"],
            "pump_station", "#60a5fa",
            "pump_station_official", "#2563eb",
            "treatment_plant", "#34d399",
            "water_tower", "#fbbf24",
            "#9ca3af",
          ],
          "circle-stroke-color": isDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.4)",
          "circle-stroke-width": 0.6,
          "circle-opacity": 0.95 * (p?.waterFacilityOpacity ?? 1),
        }),
      },
    ],
  },

  // ── 淹水潛勢 10 降雨情境（floodScenarioIdx 換檔，預設 650mm/24h；可調 floodMinDepth 篩選）──
  // 一個情境一支 PMTiles（scripts/export/export-flood-scenarios.sh），切情境換 source url；
  // depth_class 已在匯出時正規化（離島髒值 0.3-0.>3.0／0.>3.0-1.0 → 0.3-0.5／0.5-1.0）
  {
    id: "waterFloodExtreme",
    sourceUrl: floodScenarioUrl(FLOOD_SCENARIO_DEFAULT),
    sourceUrlByParam: { param: "floodScenarioIdx", urls: FLOOD_SCENARIOS.map((s) => floodScenarioUrl(s.value)) },
    sourceId: "water-flood-extreme",
    attribution: "經濟部水利署 淹水潛勢圖（data.gov.tw 25766）· 政府資料開放授權條款第1版 · 模式模擬，僅供防災整備",
    pmtiles: { sourceLayer: "flood_scenario", minzoom: 5, maxzoom: 13 },
    // floodMinDepth 除了把 opacity 打 0，也用 filter 排除低於門檻的面：
    // 補 popup 後，只靠 opacity 0 的面仍會被 queryRenderedFeatures 點到（看不到卻跳出說明框）。
    rebuildOnParamChange: ["fill", "glow"],
    rebuildOnParamKeys: ["floodMinDepth"],
    layers: [
      {
        suffix: "fill",
        type: "fill",
        filter: floodDepthFilter,
        paint: (isDark, params) => {
          // floodMinDepth: 0 (全部) / 0.5 / 1 / 2 / 3
          const min = params?.floodMinDepth ?? 0;
          const ALL_CLASSES = ["0.3-0.5", "0.5-1.0", "1.0-2.0", "2.0-3.0", ">3.0"];
          // 每個 class 對應的下限（m）
          const CLASS_MIN: Record<string, number> = {
            "0.3-0.5": 0.3, "0.5-1.0": 0.5, "1.0-2.0": 1.0, "2.0-3.0": 2.0, ">3.0": 3.0,
          };
          const visible = ALL_CLASSES.filter((c) => (CLASS_MIN[c] ?? 0) >= min);
          const fullOpacity = (isDark ? 0.55 : 0.5) * (params?.waterFloodOpacity ?? 1);
          return {
            "fill-color": [
              "match", ["get", "depth_class"],
              "0.3-0.5", "#fee2e2",
              "0.5-1.0", "#fca5a5",
              "1.0-2.0", "#f87171",
              "2.0-3.0", "#dc2626",
              ">3.0", "#7f1d1d",
              "#fca5a5",
            ],
            "fill-opacity": [
              "case",
              ["in", ["get", "depth_class"], ["literal", visible]],
              fullOpacity,
              0,
            ],
          };
        },
      },
      {
        suffix: "glow",
        type: "line",
        filter: floodDepthFilter,
        paint: (isDark, params) => {
          const min = params?.floodMinDepth ?? 0;
          const ALL_CLASSES = ["0.3-0.5", "0.5-1.0", "1.0-2.0", "2.0-3.0", ">3.0"];
          const CLASS_MIN: Record<string, number> = {
            "0.3-0.5": 0.3, "0.5-1.0": 0.5, "1.0-2.0": 1.0, "2.0-3.0": 2.0, ">3.0": 3.0,
          };
          const visible = ALL_CLASSES.filter((c) => (CLASS_MIN[c] ?? 0) >= min);
          const op = params?.waterFloodOpacity ?? 1;
          return {
            "line-color": "#fb7185",
            "line-width": 3,
            "line-blur": 2,
            "line-opacity": [
              "case",
              ["in", ["get", "depth_class"], ["literal", visible]],
              (isDark ? 0.3 : 0.2) * op,
              0,
            ],
          };
        },
      },
    ],
  },

  // ── 監測站 Monitor (雨量/水位/地下水) ──
  {
    id: "waterMonitorStations",
    sourceUrl: "./geo/water_monitor_stations.geojson",
    sourceId: "water-monitor-stations",
    layers: [
      {
        suffix: "glow",
        type: "circle",
        paint: (isDark, p) => ({
          "circle-radius": 5 * (p?.waterMonitorScale ?? 1),
          "circle-color": [
            "match", ["get", "station_type"],
            "rain_gauge", "#60a5fa",
            "river_level", "#22d3ee",
            "groundwater_well", "#f472b6",
            "#9ca3af",
          ],
          "circle-blur": 1,
          "circle-opacity": (isDark ? 0.35 : 0.25) * (p?.waterMonitorOpacity ?? 1),
        }),
      },
      {
        suffix: "core",
        type: "circle",
        paint: (_isDark, p) => ({
          "circle-radius": 2 * (p?.waterMonitorScale ?? 1),
          "circle-color": [
            "match", ["get", "station_type"],
            "rain_gauge", "#93c5fd",
            "river_level", "#67e8f9",
            "groundwater_well", "#f9a8d4",
            "#d1d5db",
          ],
          "circle-opacity": 0.9,
        }),
      },
    ],
  },

  // ── 湖泊 / 埤塘 / 池塘 Lakes & Ponds (OSM natural=water，52,314 面) ──
  // water 分色（pond/lake/reservoir/basin）；預設濾掉 overlaps_aquaculture=true
  // （39.1% 與魚塭圖層重疊，避免視覺打架，見上游 lakes_ponds_osm.md）。
  {
    id: "lakesPondsOsm",
    sourceUrl: "./water_resources/lakes_ponds_osm.pmtiles",
    sourceId: "lakes-ponds-osm",
    pmtiles: { sourceLayer: "lakes_ponds_osm", minzoom: 5, maxzoom: 14 },
    filter: ["!=", ["get", "overlaps_aquaculture"], true],
    rebuildOnParamChange: ["lakesPondsOsmOpacity"],
    layers: [
      {
        suffix: "fill", type: "fill",
        paint: (_isDark, p) => ({
          "fill-color": [
            "match", ["get", "water"],
            "pond", "#4fc3f7",
            "lake", "#1e88e5",
            "reservoir", "#00acc1",
            "basin", "#7e57c2",
            "#4fc3f7",
          ],
          "fill-opacity": p?.lakesPondsOsmOpacity ?? 0.5,
        }),
      },
      {
        suffix: "line", type: "line",
        paint: () => ({
          "line-color": [
            "match", ["get", "water"],
            "pond", "#4fc3f7",
            "lake", "#1e88e5",
            "reservoir", "#00acc1",
            "basin", "#7e57c2",
            "#4fc3f7",
          ],
          "line-width": 0.5, "line-opacity": 0.6,
        }),
      },
    ],
  },

  // ── Waste Stops Static (全台清運點位散點) ──
  // 2026-09-30 PF-4：22 MB 整包 GeoJSON → PMTiles（-r1 全量、Z6 對齊 layer minzoom；
  // scripts/preprocess/build-static-pmtiles-pf4.py）。屬性欄位與 WasteStopsStaticPanel 契約不變。
  {
    id: "wasteStopsStatic",
    opacityParam: "wasteStopsStaticOpacity",
    sourceUrl: "./geo/waste_stops_static_20260930.pmtiles",
    sourceId: "waste-stops-static",
    pmtiles: { sourceLayer: "waste_stops", minzoom: 6, maxzoom: 14 },
    layers: [
      denseHeatmapLayer({ layer: "wasteStopsStatic", suffix: "waste-stops-heatmap", pointsFromZoom: DENSE_FROM.wasteStopsStatic, intensity: 0.3 }),
      {
        suffix: "waste-stops-glow",
        type: "circle",
        minzoom: DENSE_FROM.wasteStopsStatic,
        paint: (isDark, p) => {
          const scale = p?.wasteStopsStaticScale ?? 1;
          const glow = p?.wasteStopsStaticGlow ?? 0.10;
          const z = p?.wasteStopsStaticZ ?? 0;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 0.3 * scale,
              9, 0.6 * scale,
              11, 1 * scale,
              14, 2 * scale,
              17, 3.5 * scale,
            ],
            "circle-blur": 0.6,
            "circle-color": isDark ? "#fbbf24" : "#d97706",
            "circle-opacity": isDark ? glow : Math.min(1, glow * 1.8),
            "circle-translate": [0, -z],
            "circle-translate-anchor": "viewport",
          };
        },
      },
      {
        suffix: "waste-stops-fill",
        type: "circle",
        minzoom: DENSE_FROM.wasteStopsStatic,
        paint: (isDark, p) => {
          const scale = p?.wasteStopsStaticScale ?? 1;
          const z = p?.wasteStopsStaticZ ?? 0;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 0.25 * scale,
              9, 0.4 * scale,
              11, 0.6 * scale,
              14, 1.2 * scale,
              17, 2.2 * scale,
            ],
            "circle-color": isDark ? "#fbbf24" : "#d97706",
            // P-3：乘數型透明度滑桿（opacityParam，預設 1）→ 點數分階套在主體 alpha
            "circle-opacity": POINT_OPACITY.over10k,
            "circle-stroke-width": 0,
            "circle-translate": [0, -z],
            "circle-translate-anchor": "viewport",
          };
        },
      },
    ],
  },

  // ── 農企業登記 (spatial.agri_business_registrations，business_type 區分 3 類) ──
  // 顏色與 src/data/agriCompanyTypes.ts 對齊；零售/批發點多 → minzoom 8 控密度
  {
    id: "agriRetail",
    sourceUrl: "./agriculture/agri_retail_companies.pmtiles",
    sourceId: "agri-retail",
    pmtiles: { sourceLayer: "agri_retail", minzoom: 0, maxzoom: 12 },
    layers: [
      denseHeatmapLayer({ pointsFromZoom: DENSE_FROM.agriRetail, intensity: 3, opacity: { layer: "agriRetail", param: "agriRetailOpacity" } }),
      {
        suffix: "circle",
        type: "circle",
        minzoom: DENSE_FROM.agriRetail,
        paint: (isDark, p) => {
          const scale = p?.agriRetailScale ?? 1;
          const opacity = p?.agriRetailOpacity ?? 0.75;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              8, 1.4 * scale, 12, 3 * scale, 16, 6 * scale,
            ],
            "circle-color": "#e91e63",
            "circle-stroke-color": isDark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.3)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 8, 0, 12, 0.4, 16, 0.8],
            "circle-opacity": opacity,
            "circle-stroke-opacity": opacity,
          };
        },
      },
    ],
  },
  {
    id: "agriProduceWholesale",
    sourceUrl: "./agriculture/produce_wholesale_companies.pmtiles",
    sourceId: "agri-produce-wholesale",
    pmtiles: { sourceLayer: "produce_wholesale", minzoom: 0, maxzoom: 12 },
    layers: [
      denseHeatmapLayer({ pointsFromZoom: DENSE_FROM.agriProduceWholesale, intensity: 2, opacity: { layer: "agriProduceWholesale", param: "agriProduceWholesaleOpacity" } }),
      {
        suffix: "circle",
        type: "circle",
        minzoom: DENSE_FROM.agriProduceWholesale,
        paint: (isDark, p) => {
          const scale = p?.agriProduceWholesaleScale ?? 1;
          const opacity = p?.agriProduceWholesaleOpacity ?? 0.75;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              8, 1.4 * scale, 12, 3 * scale, 16, 6 * scale,
            ],
            "circle-color": "#3f51b5",
            "circle-stroke-color": isDark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.3)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 8, 0, 12, 0.4, 16, 0.8],
            "circle-opacity": opacity,
            "circle-stroke-opacity": opacity,
          };
        },
      },
    ],
  },
  {
    id: "agriWholesaleMarket",
    sourceUrl: "./agriculture/agri_wholesale_market_companies.geojson",
    sourceId: "agri-wholesale-market",
    layers: [
      {
        suffix: "circle",
        type: "circle",
        minzoom: 6,
        paint: (isDark, p) => {
          const scale = p?.agriWholesaleMarketScale ?? 1;
          const opacity = p?.agriWholesaleMarketOpacity ?? 0.9;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 3 * scale, 10, 5 * scale, 14, 8 * scale,
            ],
            "circle-color": "#ffd600",
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.5)" : "rgba(0,0,0,0.45)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.6, 14, 1.4],
            "circle-opacity": opacity,
            "circle-stroke-opacity": opacity,
          };
        },
      },
    ],
  },

  // ── 🏢 工商登記 Business Registry ──
  // B1：z4–9 為 1.5km、z10–11 為 450m 格網密度；z12+ 才是可點擊個別公司。
  // B2 手動尺度選擇只由 id === companyCapitalGrid 的 engine gate 處理，不影響此處。
  ...[COMPANY_GRID_SCALES[2], COMPANY_GRID_SCALES[1]].map(companyPointsDensityGridOverlay),
  ...COMPANY_DEMOGRAPHICS_SCALES.slice().reverse().map((scale) => companyDemographicsOverlay("companyIndustryDistribution", scale)),
  ...COMPANY_DEMOGRAPHICS_SCALES.slice().reverse().map((scale) => companyDemographicsOverlay("companyAgeStructure", scale)),
  {
    id: "companyPoints",
    sourceUrl: "./business_registry/company_points_202608_r2.pmtiles",
    sourceId: "business-registry-company-points",
    pmtiles: { sourceLayer: "company_points", minzoom: 8, maxzoom: 14 },
    rebuildOnParamChange: ["all-circle"],
    layers: [
      {
        suffix: "all-circle", type: "circle", minzoom: 12,
        filter: companyPointFilter,
        paint: (isDark, p) => {
          const scale = p?.companyPointsScale ?? 1;
          const opacity = p?.companyPointsOpacity ?? 0.8;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 12, 2 * scale, 14, 3.2 * scale, 17, 6 * scale],
            "circle-color": companyCapitalQColorExpr(),
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "#0f172a" : "#ffffff",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 12, 0, 14, 0.45, 17, 0.9],
            "circle-stroke-opacity": opacity,
          };
        },
      },
    ],
  },
  {
    id: "manufacturingCompanyPoints",
    sourceUrl: "./business_registry/manufacturing_company_points_202608_allzoom_b8.pmtiles",
    sourceId: "business-registry-manufacturing-company-points",
    pmtiles: { sourceLayer: "manufacturing_company_points", minzoom: 0, maxzoom: 14 },
    layers: [
      denseHeatmapLayer({ suffix: "manufacturing-heatmap", pointsFromZoom: DENSE_FROM.manufacturingCompanyPoints, intensity: 0.07, opacity: { layer: "manufacturingCompanyPoints", param: "manufacturingCompanyPointsOpacity" } }),
      {
        suffix: "manufacturing-circle", type: "circle", minzoom: DENSE_FROM.manufacturingCompanyPoints,
        paint: (isDark, p) => {
          const scale = p?.manufacturingCompanyPointsScale ?? 1;
          const opacity = p?.manufacturingCompanyPointsOpacity ?? 0.6;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 0, 0.7 * scale, 7, 1 * scale, 12, 2.2 * scale, 14, 3.5 * scale, 17, 6.4 * scale],
            "circle-color": companyCapitalQColorExpr(),
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "#431407" : "#ffffff",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 12, 0, 14, 0.55, 17, 1],
            "circle-stroke-opacity": opacity,
          };
        },
      },
    ],
  },
  ...COMPANY_GRID_SCALES.map(companyCapitalGridOverlay),
  ...JP_ACCOMMODATION_DENSITY_SCALES.map(jpAccommodationDensityOverlay),
  ...INDUSTRIAL_DENSITY_DATASETS.flatMap(({ key }) => industrialDensitySources(key).map((source) => industrialDensityOverlay(key, source))),
  {
    id: "factoryLocations",
    sourceUrl: "./business_registry/factory_locations_202606_allzoom_b8.pmtiles",
    sourceId: "business-registry-factory-locations",
    pmtiles: { sourceLayer: "factory_locations", minzoom: 0, maxzoom: 14 },
    layers: [
      denseHeatmapLayer({ pointsFromZoom: DENSE_FROM.factoryLocations, intensity: 0.15, opacity: { layer: "factoryLocations", param: "factoryLocationsOpacity" } }),
      {
        suffix: "circle", type: "circle", minzoom: DENSE_FROM.factoryLocations,
        paint: (isDark, p) => {
          const scale = p?.factoryLocationsScale ?? 1;
          const opacity = p?.factoryLocationsOpacity ?? 0.75;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 0, 0.7 * scale, 7, 1 * scale, 11, 2 * scale, 14, 4.5 * scale, 17, 7 * scale],
            "circle-color": FACTORY_LOCATION_COLOR,
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "#042f2e" : "#ffffff",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 11, 0, 14, 0.6, 17, 1],
            "circle-stroke-opacity": opacity,
          };
        },
      },
    ],
  },
  {
    id: "regulatedFacilities",
    sourceUrl: "./business_registry/regulated_facilities_20260818_allzoom_b8.pmtiles",
    sourceId: "business-registry-regulated-facilities",
    pmtiles: { sourceLayer: "regulated_facilities", minzoom: 0, maxzoom: 14 },
    layers: [
      denseHeatmapLayer({ pointsFromZoom: DENSE_FROM.regulatedFacilities, intensity: 0.3, opacity: { layer: "regulatedFacilities", param: "regulatedFacilitiesOpacity" } }),
      {
        suffix: "circle", type: "circle", minzoom: DENSE_FROM.regulatedFacilities,
        paint: (isDark, p) => {
          const scale = p?.regulatedFacilitiesScale ?? 1;
          const opacity = p?.regulatedFacilitiesOpacity ?? 0.75;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 0, 0.7 * scale, 7, 1 * scale, 11, 2 * scale, 14, 4.5 * scale, 17, 7 * scale],
            "circle-color": REGULATED_FACILITY_COLOR,
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "#451a03" : "#ffffff",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 11, 0, 14, 0.6, 17, 1],
            "circle-stroke-opacity": opacity,
          };
        },
      },
    ],
  },
  {
    id: "industrialParkBoundaries",
    sourceUrl: "./industrial_zone/industrial_park_boundaries_20260818.pmtiles",
    sourceId: "industrial-zone-park-boundaries",
    pmtiles: { sourceLayer: "industrial_park_boundaries", minzoom: 5, maxzoom: 14 },
    layers: [
      {
        suffix: "fill", type: "fill", minzoom: 5,
        paint: (_isDark, p) => ({
          "fill-color": INDUSTRIAL_PARK_COLOR,
          "fill-opacity": p?.industrialParkBoundariesOpacity ?? 0.24,
        }),
      },
      {
        suffix: "outline", type: "line", minzoom: 5,
        paint: (isDark, p) => ({
          "line-color": THEMED_PAINT_COLORS.industrialParkOutline[isDark ? "dark" : "light"],
          "line-width": ["interpolate", ["linear"], ["zoom"], 5, 0.55, 12, 1.2, 15, 2],
          "line-opacity": Math.min(1, (p?.industrialParkBoundariesOpacity ?? 0.24) * 3),
        }),
      },
    ],
  },
  {
    id: "industrialParkComparison",
    sourceUrl: "./business_registry/industrial_park_comparison_20260818.pmtiles",
    sourceId: "business-registry-industrial-park-comparison",
    pmtiles: { sourceLayer: "industrial_park_comparison", minzoom: 5, maxzoom: 14 },
    layers: [
      {
        suffix: "fill", type: "fill", minzoom: 5,
        paint: (_isDark, p) => ({
          "fill-color": industrialParkComparisonColorExpr(p?.industrialParkComparisonModeIdx ?? 0),
          "fill-opacity": p?.industrialParkComparisonOpacity ?? 0.68,
        }),
      },
      {
        suffix: "outline", type: "line", minzoom: 5,
        paint: (isDark, p) => ({
          "line-color": THEMED_PAINT_COLORS.industrialComparisonOutline[isDark ? "dark" : "light"],
          "line-width": ["interpolate", ["linear"], ["zoom"], 5, 0.5, 12, 1.15, 15, 1.8],
          "line-opacity": Math.min(1, (p?.industrialParkComparisonOpacity ?? 0.68) * 1.25),
        }),
      },
    ],
  },

  // 共同登記地址已是建物級聚合；不再 cluster，避免破壞「一點 = 一個門牌」語意。
  {
    id: "commonRegistrationAddresses",
    sourceUrl: "./business_registry/common_registration_addresses_202608_r2.geojson",
    sourceId: "business-registry-common-registration-addresses",
    rebuildOnParamChange: ["heatmap", "circle"],
    layers: [
      denseHeatmapLayer({ pointsFromZoom: DENSE_FROM.commonRegistrationAddresses, intensity: 0.3, opacity: { layer: "commonRegistrationAddresses", param: "commonRegistrationAddressesOpacity" }, filter: commonRegistrationFilter }),
      {
        suffix: "circle",
        type: "circle",
        minzoom: DENSE_FROM.commonRegistrationAddresses,
        filter: commonRegistrationFilter,
        layout: {
          "circle-sort-key": ["to-number", ["get", "n_companies"], 0],
        },
        paint: (isDark, p) => {
          const scale = p?.commonRegistrationAddressesScale ?? 1;
          const opacity = p?.commonRegistrationAddressesOpacity ?? 0.75;
          return {
            "circle-radius": commonRegistrationRadiusExpr(scale),
            "circle-color": commonRegistrationCapitalColorExpr(),
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(255,255,255,0.72)" : "rgba(15,23,42,0.62)",
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, 0.2,
              10, 0.55,
              14, 1,
            ],
            "circle-stroke-opacity": opacity,
          };
        },
      },
    ],
  },

  // ── 🐷 畜牧 Livestock（靜態 CDN geojson，走 ./agriculture/）──
  // 飼養場 4 層共用 livestock-farms source（sourceId 相同 → 只 fetch 一次），靠 config.filter 分畜種
  livestockFarmOverlay("livestockFarmPig", "豬", ["==", ["get", "主畜種"], "豬"]),
  livestockFarmOverlay("livestockFarmChicken", "雞", ["==", ["get", "主畜種"], "雞"]),
  livestockFarmOverlay("livestockFarmCattle", "牛", ["==", ["get", "主畜種"], "牛"]),
  livestockFarmOverlay("livestockFarmDuck", "鴨", ["==", ["get", "主畜種"], "鴨"]),
  livestockFarmOverlay("livestockFarmGoose", "鵝", ["==", ["get", "主畜種"], "鵝"]),
  livestockFarmOverlay("livestockFarmSheep", "羊", ["==", ["get", "主畜種"], "羊"]),
  livestockFarmOverlay("livestockFarmOther", "其他", ["!", ["in", ["get", "主畜種"], ["literal", ["豬", "雞", "牛", "鴨", "鵝", "羊"]]]]),
  // 設施研究 M（站主限定）四層：資料由 useSiteStudyMLayer 讀站主私人檔（owner-data 家族）後 setData。
  ...(SITE_STUDY_M_LAYER_KEYS.map((id) => siteStudyMOverlay(id))),
  // 屠宰場：依「種類」首字分家畜(豬牛羊)/家禽(雞鴨鵝)
  {
    id: "livestockSlaughter",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "livestock-slaughter",
    // owner-only 動態：由 useLivestockLayers 讀站主私人檔（owner-data 家族）後 setData
    dynamicData: true,
    layers: [
      {
        suffix: "circle",
        type: "circle",
        minzoom: 6,
        paint: (isDark, p) => {
          const scale = p?.livestockSlaughterScale ?? 1;
          const opacity = p?.livestockSlaughterOpacity ?? 0.9;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 3.5 * scale, 10, 6 * scale, 14, 9 * scale],
            "circle-color": ["match", ["slice", ["get", "種類"], 0, 1], POULTRY_HEADS, SLAUGHTER_COLOR.poultry, SLAUGHTER_COLOR.livestock],
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.5, 14, 1.3],
            "circle-opacity": opacity,
            "circle-stroke-opacity": opacity,
          };
        },
      },
    ],
  },
  // 飼料廠：單色
  {
    id: "livestockFeed",
    sourceUrl: "./agriculture/feed_factories.geojson",
    sourceId: "livestock-feed",
    layers: [
      {
        suffix: "circle",
        type: "circle",
        minzoom: 6,
        paint: (isDark, p) => {
          const scale = p?.livestockFeedScale ?? 1;
          const opacity = p?.livestockFeedOpacity ?? 0.9;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 3 * scale, 10, 5 * scale, 14, 8 * scale],
            "circle-color": FEED_COLOR,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.5, 14, 1.2],
            "circle-opacity": opacity,
            "circle-stroke-opacity": opacity,
          };
        },
      },
    ],
  },
  // 拍賣/批發市場：21 家全國拍賣樞紐，醒目大點
  {
    id: "livestockMarket",
    sourceUrl: "./agriculture/livestock_markets.geojson",
    sourceId: "livestock-market",
    layers: [
      {
        suffix: "circle",
        type: "circle",
        minzoom: 5,
        paint: (_isDark, p) => {
          const scale = p?.livestockMarketScale ?? 1;
          const opacity = p?.livestockMarketOpacity ?? 0.95;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 5 * scale, 10, 9 * scale, 14, 14 * scale],
            "circle-color": MARKET_COLOR,
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 5, 1, 14, 2],
            "circle-opacity": opacity,
            "circle-stroke-opacity": opacity,
          };
        },
      },
    ],
  },

  // ── 🐟 養殖漁業 Aquaculture（靜態 overlay；ponds=PMTiles，zone/cageNet=GeoJSON polygon）──
  {
    id: "aquaculturePonds",
    sourceUrl: "./fishery/aquaculture_ponds_osm.pmtiles",
    sourceId: "aquaculture-ponds",
    pmtiles: { sourceLayer: "aquaculture_ponds_osm", minzoom: 5, maxzoom: 14 },
    rebuildOnParamChange: ["aquaculturePondsOpacity"],
    layers: [
      {
        suffix: "fill", type: "fill", minzoom: 6,
        paint: (_isDark, p) => ({
          "fill-color": "#26c6da",
          "fill-opacity": p?.aquaculturePondsOpacity ?? 0.5,
        }),
      },
      {
        suffix: "line", type: "line", minzoom: 6,
        paint: () => ({ "line-color": "#26c6da", "line-width": 0.5, "line-opacity": 0.6 }),
      },
    ],
  },
  {
    id: "aquacultureZone",
    sourceUrl: "./fishery/aquaculture_production_zone.geojson",
    sourceId: "aquaculture-zone",
    rebuildOnParamChange: ["aquacultureZoneOpacity"],
    layers: [
      {
        suffix: "fill", type: "fill", minzoom: 6,
        paint: (_isDark, p) => ({
          "fill-color": "#66bb6a",
          "fill-opacity": p?.aquacultureZoneOpacity ?? 0.35,
        }),
      },
      {
        suffix: "line", type: "line", minzoom: 6,
        paint: () => ({ "line-color": "#66bb6a", "line-width": 1, "line-opacity": 0.7 }),
      },
    ],
  },
  {
    id: "aquacultureCageNet",
    sourceUrl: "./fishery/aquaculture_cage_net.geojson",
    sourceId: "aquaculture-cage-net",
    rebuildOnParamChange: ["aquacultureCageNetOpacity"],
    layers: [
      {
        suffix: "fill", type: "fill", minzoom: 6,
        paint: (_isDark, p) => ({
          "fill-color": "#5c6bc0",
          "fill-opacity": p?.aquacultureCageNetOpacity ?? 0.4,
        }),
      },
      {
        suffix: "line", type: "line", minzoom: 6,
        paint: () => ({ "line-color": "#5c6bc0", "line-width": 1, "line-opacity": 0.7 }),
      },
    ],
  },
  // 衛星偵測養殖水體（Sentinel-2 + RandomForest，5,095 面）。信心 3 級染色（藍→灰）：
  // 確定（in_osm / nlsc_code 0102 水產養殖 / solar_symbiotic 漁電共生）青 #26c6da、
  // 蓄水池/農業設施（nlsc_code 0402/0104）灰藍 #90a4ae、其他不確定 #cfd8dc。
  // 信心層級 select（ConfidenceIdx 0=全部 1=含蓄水池 2=只確定）走 opacity 篩選（filter 靜態，只 paint 隨 param 重算）。
  {
    id: "aquacultureWaterSatellite",
    sourceUrl: "./fishery/aquaculture_water_satellite.pmtiles",
    sourceId: "aquaculture-water-satellite",
    pmtiles: { sourceLayer: "aquaculture_water_satellite", minzoom: 5, maxzoom: 14 },
    // 信心層級改走 filter（點／熱區 companion 會沿用同一個 filter，opacity 篩選點層看不到）；切換信心層級才重建
    rebuildOnParamChange: ["fill", "line"],
    rebuildOnParamKeys: ["aquacultureWaterSatelliteConfidenceIdx"],
    layers: [
      {
        suffix: "fill", type: "fill",
        filter: aquacultureWaterSatelliteConfidenceFilter,
        paint: (_isDark, p) => {
          const base = p?.aquacultureWaterSatelliteOpacity ?? 0.5;
          const isCertain: unknown[] = AQUACULTURE_WATER_CERTAIN;
          const isReservoir: unknown[] = AQUACULTURE_WATER_RESERVOIR;
          return {
            "fill-color": ["case", isCertain, "#26c6da", isReservoir, "#90a4ae", "#cfd8dc"],
            "fill-opacity": base,
          };
        },
      },
      {
        suffix: "line", type: "line",
        filter: aquacultureWaterSatelliteConfidenceFilter,
        paint: (_isDark, p) => {
          const base = p?.aquacultureWaterSatelliteOpacity ?? 0.5;
          const isCertain: unknown[] = AQUACULTURE_WATER_CERTAIN;
          const isReservoir: unknown[] = AQUACULTURE_WATER_RESERVOIR;
          return {
            "line-color": ["case", isCertain, "#26c6da", isReservoir, "#90a4ae", "#cfd8dc"],
            "line-width": 0.5,
            "line-opacity": base,
          };
        },
      },
    ],
  },
  // 養殖漁業整合（PMTiles 20,212 面：逐口魚塭 OSM 15,241 + 衛星偵測補充 4,967 + 生產區 4）。
  // 依 source 三色染色：ponds 青 #26c6da / satellite 綠 #66bb6a / production 橙 #ffa726。
  {
    id: "aquacultureIntegrated",
    sourceUrl: "./fishery/aquaculture_integrated.pmtiles",
    sourceId: "aquaculture-integrated",
    pmtiles: { sourceLayer: "aquaculture_integrated", minzoom: 5, maxzoom: 14 },
    rebuildOnParamChange: ["aquacultureIntegratedOpacity"],
    layers: [
      {
        suffix: "fill", type: "fill",
        paint: (_isDark, p) => ({
          "fill-color": ["match", ["get", "source"], "ponds", "#26c6da", "satellite", "#66bb6a", "production", "#ffa726", "#9e9e9e"],
          "fill-opacity": p?.aquacultureIntegratedOpacity ?? 0.6,
        }),
      },
      {
        suffix: "line", type: "line",
        paint: () => ({
          "line-color": ["match", ["get", "source"], "ponds", "#26c6da", "satellite", "#66bb6a", "production", "#ffa726", "#9e9e9e"],
          "line-width": 0.5,
          "line-opacity": 0.6,
        }),
      },
    ],
  },
  // 官方標籤版魚塭辨識（27,205 面，2026-07，NLSC 標籤校正版）。與舊版 aquacultureWaterSatellite
  // 並排比較用，各自獨立 toggle。display_class 3 級分色（只凸顯確認/漁電共生，其餘壓灰底）：
  // confirmed 青 #26c6da（NLSC 確認，同舊版 certain 色）/ solar_symbiotic 藍 #1e88e5（漁電共生）/
  // unverified・ambiguous・mountain_suspect 一律灰 #9e9e9e（其他，未細分）。
  // 類別篩選走「確認／漁電共生／其他」三組 checkbox（0/1 param）→ filter 函式組 in-list；
  // filter 無 setFilter 式 diff，故 rebuildOnParamChange 收兩個 layer suffix 讓變更整層重建（同 buildingsGba）。
  {
    id: "aquacultureWaterSatelliteMoa",
    sourceUrl: "./fishery/aquaculture_water_satellite_moa.pmtiles",
    sourceId: "aquaculture-water-satellite-moa",
    pmtiles: { sourceLayer: "aquaculture_water_satellite_moa", minzoom: 5, maxzoom: 14 },
    rebuildOnParamChange: ["fill", "line"],
    layers: [
      {
        suffix: "fill", type: "fill",
        filter: (p) => moaDisplayClassFilter(p),
        paint: (_isDark, p) => ({
          "fill-color": ["match", ["get", "display_class"],
            "confirmed", "#26c6da",
            "solar_symbiotic", "#1e88e5",
            "#9e9e9e",
          ],
          "fill-opacity": p?.aquacultureWaterSatelliteMoaOpacity ?? 0.55,
        }),
      },
      {
        suffix: "line", type: "line",
        filter: (p) => moaDisplayClassFilter(p),
        paint: (_isDark, p) => ({
          "line-color": ["match", ["get", "display_class"],
            "confirmed", "#26c6da",
            "solar_symbiotic", "#1e88e5",
            "#9e9e9e",
          ],
          "line-width": 0.5,
          "line-opacity": p?.aquacultureWaterSatelliteMoaOpacity ?? 0.55,
        }),
      },
    ],
  },
  // 魚塭偵測整合對照版（舊衛星 aquacultureWaterSatellite ∪ 新 aquacultureWaterSatelliteMoa，31,884 面，2026-07）。
  // union_class 3 級分色：both 青 #26c6da（兩版都命中，最高信心）/ moa_only 綠 #43a047（官方新找到）/
  // osm_only 橙 #fb8c00（舊版獨有，官方未涵蓋）。類別篩選同 moa 走三組 checkbox → filter in-list（同
  // buildingsGba pattern，filter 只能靠 rebuildOnParamChange 整層重建）。
  {
    id: "aquacultureWaterUnion",
    sourceUrl: "./fishery/aquaculture_water_sat_union.pmtiles",
    sourceId: "aquaculture-water-satellite-union",
    // sourceLayer 刻意保留舊名：內部 MVT 層名烙於 2026-07 版二進位（tippecanoe --layer
    // aquaculture_water_satellite_union），不隨外部檔名/dataset_id 改名而變。上游重產 pmtiles
    // 時層名會變成新 dataset_id aquaculture_water_sat_union，屆時此處需同步（B170）。
    pmtiles: { sourceLayer: "aquaculture_water_satellite_union", minzoom: 5, maxzoom: 14 },
    rebuildOnParamChange: ["fill", "line"],
    layers: [
      {
        suffix: "fill", type: "fill",
        filter: (p) => unionClassFilter(p),
        paint: (_isDark, p) => ({
          "fill-color": ["match", ["get", "union_class"],
            "both", "#26c6da",
            "moa_only", "#43a047",
            "osm_only", "#fb8c00",
            "#9e9e9e",
          ],
          "fill-opacity": p?.aquacultureWaterUnionOpacity ?? 0.55,
        }),
      },
      {
        suffix: "line", type: "line",
        filter: (p) => unionClassFilter(p),
        paint: (_isDark, p) => ({
          "line-color": ["match", ["get", "union_class"],
            "both", "#26c6da",
            "moa_only", "#43a047",
            "osm_only", "#fb8c00",
            "#9e9e9e",
          ],
          "line-width": 0.5,
          "line-opacity": p?.aquacultureWaterUnionOpacity ?? 0.55,
        }),
      },
    ],
  },

  // ── 🌳 都市開放空間 Urban Open Space（靜態 overlay PMTiles 點，走 ./urban/）──
  // 台北行道樹 2024/11 vs 現在 三狀態點圖層（status 分色 + renumber 疑似重編號降透明 + status 篩選）
  {
    id: "streetTreesTaipeiDiff",
    sourceUrl: "./urban/street_trees_taipei_diff.pmtiles",
    sourceId: "street-trees-taipei-diff",
    pmtiles: { sourceLayer: "street_trees_taipei_diff", minzoom: 5, maxzoom: 14 },
    rebuildOnParamChange: ["streetTreesTaipeiDiffOpacity", "streetTreesTaipeiDiffStatusIdx", "streetTreesTaipeiDiffRadius", "streetTreesTaipeiDiffColorModeIdx"],
    layers: [
      denseHeatmapLayer({ pointsFromZoom: DENSE_FROM.streetTreesTaipeiDiff, intensity: 0.01, opacity: { layer: "streetTreesTaipeiDiff", param: "streetTreesTaipeiDiffOpacity" }, weight: (p) => streetTreesDiffStatusWeight(p?.streetTreesTaipeiDiffStatusIdx ?? 0) }),
      {
        suffix: "circle", type: "circle", minzoom: DENSE_FROM.streetTreesTaipeiDiff,
        paint: (_isDark, p) => {
          const base = p?.streetTreesTaipeiDiffOpacity ?? 0.75;
          const filt = p?.streetTreesTaipeiDiffStatusIdx ?? 0; // 0=全部 1=只看消失 2=只看變動
          const radiusMult = p?.streetTreesTaipeiDiffRadius ?? 1;
          const colorMode = p?.streetTreesTaipeiDiffColorModeIdx ?? 0; // 0=status 1=species 2=diameter 3=height
          const opFor = (st: string) => {
            if (filt === 1 && st !== "disappeared") return 0;      // 只看消失
            if (filt === 2 && st === "persisted") return 0;        // 只看變動（消失+新增）
            return base;
          };
          const opExpr = (mult: number): unknown[] => [
            "match", ["get", "status"],
            "disappeared", opFor("disappeared") * mult,
            "appeared", opFor("appeared") * mult,
            opFor("persisted") * mult, // persisted / default
          ];
          // 染色模式分支（JS 端 switch，重繪時 colorMode 是純數字，不引入 zoom）。
          // status 篩選（opacity）與 renumber 降透明在四種模式下都繼續有效（共用下方 opExpr）。
          const statusColor: unknown[] = ["match", ["get", "status"],
            "disappeared", "#e53935",
            "appeared", "#9ccc65",
            "#2e7d32"]; // persisted
          let circleColor: unknown[];
          switch (colorMode) {
            case 1: circleColor = streetTreeSpeciesColorExpr(); break;
            case 2: circleColor = streetTreeDiameterColorExpr(); break;
            case 3: circleColor = streetTreeHeightColorExpr(); break;
            default: circleColor = statusColor;
          }
          return {
            "circle-color": circleColor,
            // renumber_suspect 疑似重編號（真 boolean）→ 透明度降 0.35 倍
            "circle-opacity": ["case",
              ["==", ["get", "renumber_suspect"], true], opExpr(0.35),
              opExpr(1)],
            // 隨 zoom 漸變的基準值 × 點位大小倍率，並設 1.5px 下限，避免低 zoom（拉遠）
            // 配合縮小倍率時點位小到肉眼看不見（PMTiles 沒有 minzoom 限制，z5 起即可見）。
            // 注意：MapLibre 規定 zoom 表達式只能在最外層 interpolate/step，
            // 故倍率與下限在 JS 端算進各 stop（radiusMult 是重繪時的純數字）。
            "circle-radius": ["interpolate", ["linear"], ["zoom"],
              5, Math.max(1.5, 1 * radiusMult),
              9, Math.max(1.5, 1.8 * radiusMult),
              12, Math.max(1.5, 3 * radiusMult),
              14, Math.max(1.5, 4.5 * radiusMult),
            ],
            "circle-stroke-width": 0,
          };
        },
      },
    ],
  },

  // 受保護樹木全國（GeoJSON 6,544 點，8 城市）：預設依推估樹齡 5 級冷→暖染色（null 灰），
  // 可切換依城市 categorical；城市篩選走 opacity 歸零（同 streetTreesTaipeiDiff statusIdx 做法）。
  // 半徑 = zoom 基準（z6 4px → z12 8px）× dbh_m 胸徑因子 × 用戶倍率（composite：zoom 只在最外層）。
  {
    id: "protectedTreesNational",
    sourceUrl: "./urban/protected_trees_national.geojson",
    sourceId: "protected-trees-national",
    rebuildOnParamChange: ["protectedTreesNationalOpacity", "protectedTreesNationalRadius", "protectedTreesNationalColorModeIdx", "protectedTreesNationalCityMask"],
    layers: [
      {
        suffix: "circle", type: "circle",
        paint: (isDark, p) => {
          const opacity = p?.protectedTreesNationalOpacity ?? 0.8;
          const radiusMult = p?.protectedTreesNationalRadius ?? 1;
          const colorMode = p?.protectedTreesNationalColorModeIdx ?? 0; // 0=樹齡 1=城市
          const cityValues = PROTECTED_TREE_CITIES.map((city) => city.name);
          const cityMask = p?.protectedTreesNationalCityMask ?? allMultiSelectBitmask(cityValues);
          const opExpr = (mult: number): unknown[] | number =>
            multiSelectOpacityExpression("city", cityMask, cityValues, opacity * mult);
          // 胸徑因子：dbh_m 0.3→×0.7 / 1→×1 / 2→×1.6 / 4→×2.2（null coalesce 0.5 ≈ ×0.79）
          const dbhFactor: unknown[] = [
            "interpolate", ["linear"], ["coalesce", ["get", "dbh_m"], 0.5],
            0.3, 0.7, 1, 1, 2, 1.6, 4, 2.2,
          ];
          const r = (base: number): unknown[] => ["*", base * radiusMult, dbhFactor];
          return {
            "circle-color": colorMode === 1 ? protectedTreeCityColorExpr() : protectedTreeAgeColorExpr(),
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, r(4), 12, r(8)],
            "circle-opacity": opExpr(1),
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.3, 14, 1],
            "circle-stroke-opacity": opExpr(0.7),
          };
        },
      },
    ],
  },
  // 台北河濱喬木（GeoJSON 10,917 點，30 座河濱公園）：樹種前 10 大 categorical 染色（其他灰），
  // 河濱公園篩選走 opacity 歸零。半徑 z6 3px → z12 6px × 用戶倍率（設 1px 下限防縮小到不可見）。
  {
    id: "riversideTreesTaipei",
    sourceUrl: "./urban/riverside_trees_taipei.geojson",
    sourceId: "riverside-trees-taipei",
    rebuildOnParamChange: ["riversideTreesTaipeiOpacity", "riversideTreesTaipeiRadius", "riversideTreesTaipeiParkMask"],
    layers: [
      denseHeatmapLayer({ pointsFromZoom: DENSE_FROM.riversideTreesTaipei, intensity: 0.05, opacity: { layer: "riversideTreesTaipei", param: "riversideTreesTaipeiOpacity" }, weight: (p) => multiSelectOpacityExpression("park_name", p?.riversideTreesTaipeiParkMask ?? allMultiSelectBitmask(RIVERSIDE_PARKS), RIVERSIDE_PARKS, 1) }),
      {
        suffix: "circle", type: "circle", minzoom: DENSE_FROM.riversideTreesTaipei,
        paint: (isDark, p) => {
          const opacity = p?.riversideTreesTaipeiOpacity ?? 0.75;
          const radiusMult = p?.riversideTreesTaipeiRadius ?? 1;
          const parkMask = p?.riversideTreesTaipeiParkMask ?? allMultiSelectBitmask(RIVERSIDE_PARKS);
          const opExpr = (mult: number): unknown[] | number =>
            multiSelectOpacityExpression("park_name", parkMask, RIVERSIDE_PARKS, opacity * mult);
          return {
            "circle-color": riversideTreeSpeciesColorExpr(),
            "circle-radius": ["interpolate", ["linear"], ["zoom"],
              6, Math.max(1, 3 * radiusMult),
              12, Math.max(1, 6 * radiusMult),
            ],
            "circle-opacity": opExpr(1),
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.2, 14, 0.8],
            "circle-stroke-opacity": opExpr(0.6),
          };
        },
      },
    ],
  },
  // 台北公園（GeoJSON 2,917 點）：category 7 類 categorical 染色，分類篩選走 opacity 歸零。
  // 圓點大小依 area_sqm log 尺標（z12 時小公園 3px → 大公園 10px，兩端 clamp）；
  // area_sqm null/0 → fallback 固定最小半徑（同 sportsRadius 做法）。
  {
    id: "parksTaipei",
    sourceUrl: "./urban/parks_taipei.geojson",
    sourceId: "parks-taipei",
    rebuildOnParamChange: ["parksTaipeiOpacity", "parksTaipeiRadius", "parksTaipeiCategoryMask"],
    layers: [
      {
        suffix: "circle", type: "circle",
        paint: (isDark, p) => {
          const opacity = p?.parksTaipeiOpacity ?? 0.8;
          const radiusMult = p?.parksTaipeiRadius ?? 1;
          const categoryValues = TAIPEI_PARK_CATEGORIES.map((category) => category.name);
          const categoryMask = p?.parksTaipeiCategoryMask ?? allMultiSelectBitmask(categoryValues);
          const opExpr = (mult: number): unknown[] | number =>
            multiSelectOpacityExpression("category", categoryMask, categoryValues, opacity * mult);
          const [lo, hi] = PARK_AREA_DOMAIN;
          const area: unknown[] = ["to-number", ["get", "area_sqm"], 0]; // null → 0
          const areaRadius = (rMin: number, rMax: number): unknown[] => ["case",
            [">", area, 0],
            ["interpolate", ["linear"], ["ln", ["max", area, 1]],
              Math.log(lo), rMin * radiusMult,
              Math.log(hi), rMax * radiusMult],
            rMin * radiusMult,
          ];
          return {
            "circle-color": taipeiParkCategoryColorExpr(),
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, areaRadius(1.5, 5), 12, areaRadius(3, 10)],
            "circle-opacity": opExpr(1),
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.3, 14, 1],
            "circle-stroke-opacity": opExpr(0.7),
          };
        },
      },
    ],
  },
  // 台北行道樹三時點 2022/2024/2026 軌跡（PMTiles，105,675 點）：traj 7 類 categorical 染色（預設），
  // 可切換樹種/胸徑/樹高（分級與顏色照抄 streetTreeColors，跨層視覺可比）；
  // 軌跡篩選走 opacity 歸零（同 streetTreesTaipeiDiff statusIdx 做法）。
  // 半徑基準 + 倍率照抄 streetTreesTaipeiDiff（同資料密度同城市）。
  {
    id: "streetTreesTaipei3epoch",
    sourceUrl: "./urban/street_trees_taipei_3epoch.pmtiles",
    sourceId: "street-trees-taipei-3epoch",
    pmtiles: { sourceLayer: "street_trees_taipei_3epoch", minzoom: 5, maxzoom: 14 },
    rebuildOnParamChange: ["streetTreesTaipei3epochOpacity", "streetTreesTaipei3epochRadius", "streetTreesTaipei3epochColorModeIdx", "streetTreesTaipei3epochTrajFilterIdx"],
    layers: [
      denseHeatmapLayer({ pointsFromZoom: DENSE_FROM.streetTreesTaipei3epoch, intensity: 0.01, opacity: { layer: "streetTreesTaipei3epoch", param: "streetTreesTaipei3epochOpacity" }, weight: (p) => streetTrees3epochTrajWeight(p?.streetTreesTaipei3epochTrajFilterIdx ?? 0) }),
      {
        suffix: "circle", type: "circle", minzoom: DENSE_FROM.streetTreesTaipei3epoch,
        paint: (_isDark, p) => {
          const base = p?.streetTreesTaipei3epochOpacity ?? 0.6;
          const radiusMult = p?.streetTreesTaipei3epochRadius ?? 1;
          const colorMode = p?.streetTreesTaipei3epochColorModeIdx ?? 0; // 0=traj 1=species 2=diameter 3=height
          const filtIdx = p?.streetTreesTaipei3epochTrajFilterIdx ?? 0;  // 0=全部 1..4 見 STREET_TREE_3EPOCH_TRAJ_FILTERS
          const codes = STREET_TREE_3EPOCH_TRAJ_FILTERS[filtIdx]?.codes ?? null;
          // 軌跡篩選：非目標 traj → opacity 歸零（match 的 label 可用字串陣列一臂多值）
          const opExpr: unknown[] | number = codes
            ? ["match", ["get", "traj"], codes, base, 0]
            : base;
          let circleColor: unknown[];
          switch (colorMode) {
            case 1: circleColor = streetTree3epochSpeciesColorExpr(); break;
            case 2: circleColor = streetTree3epochDiameterColorExpr(); break;
            case 3: circleColor = streetTree3epochHeightColorExpr(); break;
            default: circleColor = streetTree3epochTrajColorExpr();
          }
          return {
            "circle-color": circleColor,
            "circle-opacity": opExpr,
            // 隨 zoom 漸變基準 × 倍率 + 1.5px 下限（同 streetTreesTaipeiDiff；
            // zoom 表達式只能在最外層，倍率在 JS 端算進各 stop）。
            "circle-radius": ["interpolate", ["linear"], ["zoom"],
              5, Math.max(1.5, 1 * radiusMult),
              9, Math.max(1.5, 1.8 * radiusMult),
              12, Math.max(1.5, 3 * radiusMult),
              14, Math.max(1.5, 4.5 * radiusMult),
            ],
            "circle-stroke-width": 0,
          };
        },
      },
    ],
  },
  // 行道樹全國分佈（PMTiles，210,436 點：台北 92,033 + 台中 118,403；z5-11 均勻抽稀、z13+ 全量）：
  // 樹種前 10 大 categorical 染色（預設），可切換胸徑/樹高（欄位 dbh_cm/height_m 與 3epoch 層同
  // → 直接沿用其 expr，分級與顏色照抄 streetTreeColors 跨層可比）與城市二色（台北藍/台中橙）。
  // 城市篩選走 opacity 歸零（同 protectedTreesNational cityIdx 做法）。
  // >100k 密集層 → 半徑基準 + 倍率 + 1.5px 下限照抄 streetTreesTaipeiDiff/3epoch 同款 paint。
  {
    id: "streetTreesNational",
    sourceUrl: "./urban/street_trees_national.pmtiles",
    sourceId: "street-trees-national",
    pmtiles: { sourceLayer: "street_trees_national", minzoom: 5, maxzoom: 14 },
    rebuildOnParamChange: ["streetTreesNationalOpacity", "streetTreesNationalRadius", "streetTreesNationalColorModeIdx", "streetTreesNationalCityMask"],
    layers: [
      denseHeatmapLayer({ pointsFromZoom: DENSE_FROM.streetTreesNational, intensity: 0.03, opacity: { layer: "streetTreesNational", param: "streetTreesNationalOpacity" }, weight: (p) => multiSelectOpacityExpression("city", p?.streetTreesNationalCityMask ?? allMultiSelectBitmask(STREET_TREE_NATIONAL_CITIES.map((c) => c.value)), STREET_TREE_NATIONAL_CITIES.map((c) => c.value), 1) }),
      {
        suffix: "circle", type: "circle", minzoom: DENSE_FROM.streetTreesNational,
        paint: (_isDark, p) => {
          const base = p?.streetTreesNationalOpacity ?? 0.6;
          const radiusMult = p?.streetTreesNationalRadius ?? 1;
          const colorMode = p?.streetTreesNationalColorModeIdx ?? 0; // 0=species 1=diameter 2=height 3=city
          const cityValues = STREET_TREE_NATIONAL_CITIES.map((city) => city.value);
          const cityMask = p?.streetTreesNationalCityMask ?? allMultiSelectBitmask(cityValues);
          const opExpr = multiSelectOpacityExpression("city", cityMask, cityValues, base);
          let circleColor: unknown[];
          switch (colorMode) {
            case 1: circleColor = streetTree3epochDiameterColorExpr(); break; // 欄位同 dbh_cm
            case 2: circleColor = streetTree3epochHeightColorExpr(); break;   // 欄位同 height_m
            case 3: circleColor = streetTreeNationalCityColorExpr(); break;
            default: circleColor = streetTreeNationalSpeciesColorExpr();
          }
          return {
            "circle-color": circleColor,
            "circle-opacity": opExpr,
            // 隨 zoom 漸變基準 × 倍率 + 1.5px 下限（同 streetTreesTaipeiDiff/3epoch；
            // zoom 表達式只能在最外層，倍率在 JS 端算進各 stop）。
            "circle-radius": ["interpolate", ["linear"], ["zoom"],
              5, Math.max(1.5, 1 * radiusMult),
              9, Math.max(1.5, 1.8 * radiusMult),
              12, Math.max(1.5, 3 * radiusMult),
              14, Math.max(1.5, 4.5 * radiusMult),
            ],
            "circle-stroke-width": 0,
          };
        },
      },
    ],
  },
  // 台北人行道樹穴（PMTiles，56,720 MultiPolygon，z11 起有 tile；個別樹穴僅數 m²，z15+ 才看得清）：
  // pit_type 二色 fill（樹穴綠 / 花圃黃）+ 同色細 outline（同 aquaculturePonds fill+line 面層慣例）；
  // 類型篩選走 opacity 歸零（fill 與 line 共用 opExpr，篩掉的類型輪廓一併隱藏）。
  {
    id: "treePitsTaipei",
    sourceUrl: "./urban/tree_pits_taipei_v2.pmtiles",
    sourceId: "tree-pits-taipei",
    pmtiles: { sourceLayer: "tree_pits_taipei", minzoom: 7, maxzoom: 16 },
    rebuildOnParamChange: ["treePitsTaipeiOpacity", "treePitsTaipeiTypeMask"],
    layers: [
      {
        suffix: "fill", type: "fill",
        paint: (_isDark, p) => {
          const base = p?.treePitsTaipeiOpacity ?? 0.55;
          const pitTypeValues = TREE_PIT_TYPES.map((type) => type.name);
          const pitTypeMask = p?.treePitsTaipeiTypeMask ?? allMultiSelectBitmask(pitTypeValues);
          return {
            "fill-color": treePitTypeColorExpr(),
            "fill-opacity": multiSelectOpacityExpression("pit_type", pitTypeMask, pitTypeValues, base),
          };
        },
      },
      {
        suffix: "line", type: "line",
        paint: (_isDark, p) => {
          const base = p?.treePitsTaipeiOpacity ?? 0.55;
          const pitTypeValues = TREE_PIT_TYPES.map((type) => type.name);
          const pitTypeMask = p?.treePitsTaipeiTypeMask ?? allMultiSelectBitmask(pitTypeValues);
          // outline 比填色略實（min(1, base+0.2)），低填色透明度時仍可辨邊界
          const lineOp = Math.min(1, base + 0.2);
          return {
            "line-color": treePitTypeColorExpr(),
            "line-width": 0.5,
            "line-opacity": multiSelectOpacityExpression("pit_type", pitTypeMask, pitTypeValues, lineOp),
          };
        },
      },
    ],
  },
  // GBA 全台 3D 建物輪廓（vector PMTiles，152 萬棟本島，z8-16；z13-16 逐棟原值、
  // z8-12 為 tippecanoe tiny-polygon 合併近似（只當建成區紋理，不可逐棟分析，extrusion
  // 因此 minzoom 鎖 13）；⚠️ 2026-07-27 起整檔換成 buildings_value_taiwan.pmtiles
  // （同一批 152 萬棟、同 z8-16、同 source-layer `buildings`、同 tippecanoe 策略，
  // 屬性是舊磚的超集：高度欄 height → **h** 改名，另加 f/v/ps/nm 估值四欄），
  // src=osm 為 OSM 志願者繪製、其餘為 GBA AI 推估；CC BY-NC 4.0，署名見 LegendPanel）：
  // 五種顯示模式 modeIdx 0=高度 6 級分級（fill）1=資料來源二色（fill）2=3D 立體（fill-extrusion，
  // 沿用高度色階）3=夜景燈光（fill，深底暖橘/白發光，h 越高越亮，橘白交錯，建議搭深色底圖）
  // 4=估值（fill，v 萬元 log 7 級 YlOrRd；nm=1 非市場建物一律灰「未估值」，SSOT propertyValueTypes.ts）。
  // suffix fill/extrusion 兩層永遠都在，靠 paint 把非當前模式那層的 opacity
  // 壓成 0（純 JS 常數，非 data-driven，fill-extrusion-opacity 合法）── 不用 layout.visibility
  // 切換，因為 rebuildOnParamChange 的 wasHidden 還原邏輯是整組 suffix 共用同一顆布林值，
  // 若靠 visibility 做「模式互斥顯示」會被誤判成使用者關閉整層而遭覆寫（見 overlayManager.ts）。
  // 高度門檻篩選：兩 suffix 共用 filter [">=",["get","h"],min]（函式形式，見
  // OverlayLayerSpec.filter），不能走 opacity 歸零法，因 fill-extrusion-opacity 不支援
  // data-driven 表達式；filter 靠 rebuildOnParamChange 整層重建才能把新門檻值烤進去。
  // 該 filter 同時擋掉 h=-999 缺值 sentinel（門檻最小值 0 → -999 恆不通過）。
  {
    id: "buildingsGba",
    sourceUrl: "./urban/buildings_value_taiwan.pmtiles",
    sourceId: "buildings-gba",
    pmtiles: { sourceLayer: "buildings", minzoom: 8, maxzoom: 16 },
    rebuildOnParamChange: ["fill", "extrusion"],
    rebuildOnParamKeys: ["buildingsGbaMinHeight"],
    layers: [
      {
        suffix: "fill",
        type: "fill",
        filter: (p) => [">=", ["get", "h"], p?.buildingsGbaMinHeight ?? 0],
        paint: (_isDark, p) => {
          const modeIdx = p?.buildingsGbaModeIdx ?? 0; // 0=高度 1=來源 2=3D 3=夜景燈光 4=估值
          const op = p?.buildingsGbaOpacity ?? 0.75;
          return {
            "fill-color":
              modeIdx === 4 ? buildingValueColorExpr()
              : modeIdx === 3 ? buildingNightLightColorExpr()
              : modeIdx === 1 ? buildingSrcColorExpr()
              : buildingHeightColorExpr(),
            // 3D 模式：z<13 extrusion 不存在（minzoom 鎖 13），fill 用 zoom step 當平面後備；
            // z13+ 壓 0 交棒給 extrusion（zoom 表達式合法，非 data-driven）
            "fill-opacity": modeIdx === 2 ? ["step", ["zoom"], op, 13, 0] : op,
          };
        },
      },
      {
        suffix: "extrusion",
        type: "fill-extrusion",
        minzoom: 13,
        filter: (p) => [">=", ["get", "h"], p?.buildingsGbaMinHeight ?? 0],
        paint: (_isDark, p) => {
          const modeIdx = p?.buildingsGbaModeIdx ?? 0;
          const opacity = modeIdx === 2
            ? Math.min(1, EXTRUSION.opacity * ((p?.buildingsGbaOpacity ?? 0.75) / 0.75))
            : 0; // 非 3D 模式壓 0 隱藏
          return {
            "fill-extrusion-color": buildingHeightColorExpr(),
            "fill-extrusion-height": ["coalesce", ["get", "h"], 3],
            "fill-extrusion-base": 0,
            "fill-extrusion-opacity": opacity,
            "fill-extrusion-vertical-gradient": EXTRUSION.verticalGradient,
          };
        },
      },
    ],
  },
  // 離線摘要只統計已取得的 ROI，不能解讀成整格完整城市覆蓋。
  {
    id: "jpBuildingHeight",
    sourceUrl: "./jp-heights/building_grid.pmtiles",
    sourceId: "jp-building-height-grid",
    pmtiles: { sourceLayer: "building_grid", minzoom: 4, maxzoom: 12 },
    layers: [{
      suffix: "fill", type: "fill", minzoom: 4, maxzoom: 13,
      paint: (_isDark, p) => ({
        "fill-color": jpBuildingHeightColorExpr("height_median"),
        "fill-opacity": p?.jpBuildingHeightOpacity ?? 0.75,
      }),
    }],
  },
  // 日本 PLATEAU：height=null 仍保留為中性 2D polygon；只讓有數值的 feature 進 3D，
  // 避免以任意預設高度虛構量體。Tokyo/Shinjuku pilot，非日本全國覆蓋。
  {
    id: "jpBuildingHeight",
    sourceUrl: "./jp-heights/buildings.pmtiles",
    sourceId: "jp-building-height",
    pmtiles: { sourceLayer: "buildings", minzoom: 13, maxzoom: 16 },
    layers: [
      {
        suffix: "fill", type: "fill", minzoom: 13,
        paint: (_isDark, p) => {
          const opacity = p?.jpBuildingHeightOpacity ?? 0.75;
          return {
            "fill-color": jpBuildingHeightColorExpr(),
            // 3D mode only hands valid numeric heights to extrusion; null/missing heights
            // remain visible as neutral flat polygons at every zoom.
            "fill-opacity": (p?.jpBuildingHeightModeIdx ?? 0) === 1
              ? ["step", ["zoom"], opacity, 13, ["case", jpBuildingHasHeightExpr(), 0, opacity]]
              : opacity,
          };
        },
      },
      {
        suffix: "extrusion", type: "fill-extrusion", minzoom: 13,
        filter: jpBuildingHasHeightExpr(),
        paint: (_isDark, p) => ({
          "fill-extrusion-color": jpBuildingHeightColorExpr(),
          "fill-extrusion-height": ["get", "height"],
          "fill-extrusion-base": 0,
          "fill-extrusion-opacity": (p?.jpBuildingHeightModeIdx ?? 0) === 1
            ? Math.min(1, EXTRUSION.opacity * ((p?.jpBuildingHeightOpacity ?? 0.75) / 0.75))
            : 0,
          "fill-extrusion-vertical-gradient": EXTRUSION.verticalGradient,
        }),
      },
    ],
  },
  // 🏢 房地產總市值網格（vector PMTiles，全台 150m 格 333,847 格，z6-14；
  // v_mkt 萬元 = 市場only + per-county GFA 校正後**總市值**，全格加總 = 204.1 兆）。
  // ⚠️ 與 realEstate*Grid 是姊妹層但語意不同：房價網格是「每 m² 多貴」（單價），
  // 本層是「這 150m 內壓了多少錢」（總量）——同一格可能單價低但總值高（大量體）。
  // 三尺度（150m / 450m / 1.5km）各一個 config、各自的 PMTiles source。
  // 三個 config **共用同一個 id `propertyValueGrid`**（＝同一個 sidebar toggle / 圖例 / 參數組），
  // 由 MapView 的 isOverlayVisible() 依 propertyValueGridScaleIdx 決定哪一個真的 visible。
  //   ↳ 為什麼不是「單 config 換 sourceUrl」：OverlayConfig 的 source 在 addOverlay 時建立，
  //     paint/layout/filter 都改不了 source，換源要動 overlayManager 的架構。
  //   ↳ 為什麼不是「三組 sublayer 疊在同一 config」：sublayer 全綁 config.sourceId，做不到。
  //   ↳ 為什麼用 layout.visibility 而非 opacity 壓 0：opacity 0 的 layer 仍會下載圖磚
  //     （三尺度合計 110MB），visibility:none 才會讓 Mapbox 完全跳過該 source。
  ...PROPERTY_VALUE_SCALES.map(propertyValueGridOverlay),
  // 都市紋理網格（vector PMTiles，全台 500m 格，145,119 格，z5-12；六欄 100% 有值：
  // bld_count 棟數/avg_height 平均高度 m/total_vol 總量體 萬m³/built_pct 建蔽率%/
  // canopy_pct 樹冠覆蓋%/gg_index 灰綠指數 −100~100；CC BY-NC 4.0 雙署名見 LegendPanel）：
  // 六種顯示模式 modeIdx 0-5（單一 fill sublayer，SSOT 見 urbanFormGridTypes.ts），
  // 純靠 paint 表達式隨 modeIdx 切換 fill-color/fill-opacity ── 同 streetTreesTaipei3epoch
  // 的 paint-function 機制，不需 rebuildOnParamChange（setPaintProperty 可直接 diff 套用
  // 新的 step expression，不像 buildingsGba 高度門檻篩選要動 filter）。
  // 0 值格淡出：bld_count/avg_height/total_vol/built_pct 四個「建物衍生」欄位 =0 代表
  // 格內無建物（多數 cell，median 皆 0），用 opacity 淡出避免蓋掉底圖；canopy_pct/gg_index
  // 分佈廣泛非零，不淡出（見 urbanFormGridTypes.ts zeroFade 註解）。
  {
    id: "urbanFormGrid",
    sourceUrl: "./urban/urban_form_grid_500m.pmtiles",
    sourceId: "urban-form-grid",
    pmtiles: { sourceLayer: "urban_form", minzoom: 5, maxzoom: 12 },
    layers: [
      {
        suffix: "fill",
        type: "fill",
        paint: (_isDark, p) => {
          const modeIdx = p?.urbanFormGridModeIdx ?? 5; // 預設 5=灰綠指數
          const base = p?.urbanFormGridOpacity ?? 0.55;
          return {
            "fill-color": urbanFormGridColorExpr(modeIdx),
            "fill-opacity": urbanFormGridOpacityExpr(modeIdx, base),
          };
        },
      },
    ],
  },
  // 都市計畫土地使用分區（vector PMTiles，北市 15,518 + 新北 34,190，z6-15；WGS84 MultiPolygon，
  // tippecanoe -y 10 欄全保留，上游 handoff urban-zoning.md）：zone_category 9 類跨市統一分色
  // （SSOT 見 urbanZoningTypes.ts），fill + 細邊界 line 兩 sublayer。分類篩選走 per-layer filter
  // 函式（同 buildingsGba；idx 0=全部 1..9 單類 → 未選中的分區被濾除而非淡化），故
  // rebuildOnParamChange 收 ["fill","line"] 兩 suffix（收參數名會靜默失效，見
  // .claude/pitfalls/2026-07-16-rebuildonparamchange-suffix-not-param.md）。line-opacity 跟主 opacity
  // 連動 ×0.6；line-width z10 0.3px → z15 1px 內插（zoom 只在最外層 interpolate）。
  {
    id: "urbanZoningTaipei",
    sourceUrl: "./urban/urban_zoning_taipei_20261201.pmtiles",
    sourceId: "urban-zoning-taipei",
    pmtiles: { sourceLayer: "urban_zoning_taipei", minzoom: 6, maxzoom: 15 },
    rebuildOnParamChange: ["fill", "line"],
    layers: [
      {
        suffix: "fill",
        type: "fill",
        filter: (p) => {
          const categoryValues = URBAN_ZONING_CATEGORIES.map((category) => category.value);
          const categoryMask = p?.urbanZoningTaipeiCategoryMask ?? allMultiSelectBitmask(categoryValues);
          // zone_raw="nan" 的 4 筆是規劃範圍框（meta-polygon 非分區面），不渲染不點擊；上游 drop 前的防禦（UZ-5）
          const notMeta = ["!=", ["get", "zone_raw"], "nan"];
          return ["all", notMeta, multiSelectFilter("zone_category", categoryMask, categoryValues)];
        },
        paint: (_isDark, p) => ({
          "fill-color": urbanZoningColorExpr(),
          "fill-opacity": p?.urbanZoningTaipeiOpacity ?? 0.5,
        }),
      },
      {
        suffix: "line",
        type: "line",
        filter: (p) => {
          const categoryValues = URBAN_ZONING_CATEGORIES.map((category) => category.value);
          const categoryMask = p?.urbanZoningTaipeiCategoryMask ?? allMultiSelectBitmask(categoryValues);
          const notMeta = ["!=", ["get", "zone_raw"], "nan"];
          return ["all", notMeta, multiSelectFilter("zone_category", categoryMask, categoryValues)];
        },
        paint: (_isDark, p) => ({
          "line-color": urbanZoningColorExpr(),
          "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.3, 15, 1],
          "line-opacity": (p?.urbanZoningTaipeiOpacity ?? 0.5) * 0.6,
        }),
      },
    ],
  },
  {
    id: "urbanZoningNewTaipei",
    sourceUrl: "./urban/urban_zoning_newtaipei.pmtiles",
    sourceId: "urban-zoning-newtaipei",
    pmtiles: { sourceLayer: "urban_zoning_newtaipei", minzoom: 6, maxzoom: 15 },
    rebuildOnParamChange: ["fill", "line"],
    layers: [
      {
        suffix: "fill",
        type: "fill",
        filter: (p) => {
          const categoryValues = URBAN_ZONING_CATEGORIES.map((category) => category.value);
          return multiSelectFilter(
            "zone_category",
            p?.urbanZoningNewTaipeiCategoryMask ?? allMultiSelectBitmask(categoryValues),
            categoryValues,
          );
        },
        paint: (_isDark, p) => ({
          "fill-color": urbanZoningColorExpr(),
          "fill-opacity": p?.urbanZoningNewTaipeiOpacity ?? 0.5,
        }),
      },
      {
        suffix: "line",
        type: "line",
        filter: (p) => {
          const categoryValues = URBAN_ZONING_CATEGORIES.map((category) => category.value);
          return multiSelectFilter(
            "zone_category",
            p?.urbanZoningNewTaipeiCategoryMask ?? allMultiSelectBitmask(categoryValues),
            categoryValues,
          );
        },
        paint: (_isDark, p) => ({
          "line-color": urbanZoningColorExpr(),
          "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.3, 15, 1],
          "line-opacity": (p?.urbanZoningNewTaipeiOpacity ?? 0.5) * 0.6,
        }),
      },
    ],
  },

  // 非都市土地使用分區（68,220 面，18 縣市；臺北市・嘉義市全境都市計畫故無資料，正常）。
  // zone_code 11 碼分色（SSOT = nonUrbanZoningTypes.ts），與上面兩層都計分區同色系對齊。
  // 面積遠大於都計分區（山坡地保育區 20,246 面覆蓋全台山區）→ fill-opacity 預設壓到 0.35，
  // 免得疊在都計分區上互相糊掉。分類篩選同 urbanZoning 走 per-layer filter 函式，
  // 故 rebuildOnParamChange 收 ["fill","line"] 兩 suffix。
  {
    id: "nonUrbanZoning",
    sourceUrl: "./urban/non_urban_zoning.pmtiles",
    sourceId: "non-urban-zoning",
    pmtiles: { sourceLayer: "non_urban_zoning", minzoom: 5, maxzoom: 14 },
    rebuildOnParamChange: ["fill", "line"],
    layers: [
      {
        suffix: "fill",
        type: "fill",
        filter: (p) => nonUrbanZoningCodeFilter(p?.nonUrbanZoningCodeMask),
        paint: (_isDark, p) => ({
          "fill-color": nonUrbanZoningColorExpr(),
          "fill-opacity": p?.nonUrbanZoningOpacity ?? 0.35,
        }),
      },
      {
        suffix: "line",
        type: "line",
        filter: (p) => nonUrbanZoningCodeFilter(p?.nonUrbanZoningCodeMask),
        paint: (_isDark, p) => ({
          "line-color": nonUrbanZoningColorExpr(),
          "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.3, 15, 1],
          "line-opacity": (p?.nonUrbanZoningOpacity ?? 0.35) * 0.6,
        }),
      },
    ],
  },

  // ── 🏟️ 運動場館 Sports（靜態 CDN geojson，走 ./sports/）──
  // 5 sublayer 共用 sports-venues source（sourceId 相同 → 只 fetch 一次），靠 config.filter 分 layer 隸屬類。
  // circle：category 27 類 match 分色 + area_sqm log 點大小（NULL fallback 固定半徑）+ open_status="不對外" 淡化。
  ...SPORTS_LAYERS.map((meta) => sportsVenueOverlay(meta)),

  // ── 🎭 文化 Culture（靜態 GeoJSON 點，走 ./culture/）──
  // 文化設施（787 點）：facility_type 6 類 match 分色；分類篩選走 per-layer filter 函式
  // （同 buildingsGba；idx 0=全部 1..6 單類 → 未選中的點被濾除而非淡化）。半徑 z6 4px → z12 8px × 倍率。
  // ⚠️ 金門點（lon 118.25 起）不得被任何 lon 假設濾掉——本層 filter/paint 皆不涉經度。
  {
    id: "culturalFacilities",
    sourceUrl: "./culture/cultural_facilities_national.geojson",
    sourceId: "culture-facilities",
    // rebuildOnParamChange 收 layer suffix（同 buildingsGba），filter 變更才會整層重建
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle", type: "circle",
        filter: (p) => {
          const typeValues = CULTURAL_FACILITY_TYPES.map((type) => type.name);
          return multiSelectFilter(
            "facility_type",
            p?.culturalFacilitiesTypeMask ?? allMultiSelectBitmask(typeValues),
            typeValues,
          );
        },
        paint: (isDark, p) => {
          const opacity = p?.culturalFacilitiesOpacity ?? 0.9;
          const radiusMult = p?.culturalFacilitiesRadius ?? 1;
          return {
            "circle-color": culturalFacilityColorExpr(),
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, Math.max(1, 4 * radiusMult), 12, Math.max(1, 8 * radiusMult)],
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.3, 14, 1],
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },
  // 地方文化館（252 點）：type 5 類 match 分色；分類篩選走 per-layer filter 函式（idx 0=全部 1..5）。
  {
    id: "culturalMuseums",
    sourceUrl: "./culture/local_cultural_museums_national.geojson",
    sourceId: "culture-museums",
    // rebuildOnParamChange 收 layer suffix（同 buildingsGba），filter 變更才會整層重建
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle", type: "circle",
        filter: (p) => {
          const typeValues = CULTURAL_MUSEUM_TYPES.map((type) => type.name);
          return multiSelectFilter(
            "type",
            p?.culturalMuseumsTypeMask ?? allMultiSelectBitmask(typeValues),
            typeValues,
          );
        },
        paint: (isDark, p) => {
          const opacity = p?.culturalMuseumsOpacity ?? 0.9;
          const radiusMult = p?.culturalMuseumsRadius ?? 1;
          return {
            "circle-color": culturalMuseumColorExpr(),
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, Math.max(1, 4 * radiusMult), 12, Math.max(1, 8 * radiusMult)],
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.3, 14, 1],
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },
  // 藝文活動（6,121 點）：進行中（start_date ≤ 今日）暖橙 / 未開始（> 今日）冷藍二色 case；
  // 狀態篩選走 per-layer filter 函式（idx 0=全部 1=進行中 2=未開始，同用 cultureTodayStr 比較）。
  {
    id: "artsEvents",
    sourceUrl: "./culture/arts_events_national.geojson",
    sourceId: "culture-events",
    // rebuildOnParamChange 收 layer suffix（同 buildingsGba），filter 變更才會整層重建
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle", type: "circle",
        filter: (p) => {
          const idx = p?.artsEventsStatusIdx ?? 0; // 0=全部 1=進行中 2=未開始
          const today = cultureTodayStr();
          if (idx === 1) return ["<=", ["get", "start_date"], today];
          if (idx === 2) return [">", ["get", "start_date"], today];
          return ["has", "start_date"];
        },
        paint: (isDark, p) => {
          const opacity = p?.artsEventsOpacity ?? 0.8;
          const radiusMult = p?.artsEventsRadius ?? 1;
          const today = cultureTodayStr();
          return {
            "circle-color": ["case", ["<=", ["get", "start_date"], today], ARTS_EVENT_ONGOING_COLOR, ARTS_EVENT_UPCOMING_COLOR],
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, Math.max(1, 3 * radiusMult), 12, Math.max(1, 6 * radiusMult)],
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.2, 14, 0.8],
            "circle-stroke-opacity": opacity * 0.6,
          };
        },
      },
    ],
  },
  // 表演場館（857 點）：單色紫；半徑 ∝ √event_count（sqrt(1)=1→rMin，sqrt(101)≈10.05→rMax；
  // 純綁場次量不隨 zoom 變，同 farmRadius 慣例）。金門點同不涉經度假設。
  {
    id: "performingVenues",
    sourceUrl: "./culture/performing_venues_national.geojson",
    sourceId: "culture-venues",
    rebuildOnParamChange: ["performingVenuesOpacity", "performingVenuesRadius"],
    layers: [
      {
        suffix: "circle", type: "circle",
        paint: (isDark, p) => {
          const opacity = p?.performingVenuesOpacity ?? 0.85;
          const radiusMult = p?.performingVenuesRadius ?? 1;
          return {
            "circle-color": PERFORMING_VENUE_COLOR,
            "circle-radius": [
              "interpolate", ["linear"],
              ["sqrt", ["max", ["to-number", ["get", "event_count"], 1], 1]],
              1, 3 * radiusMult,
              10.05, 14 * radiusMult,
            ],
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.3, 14, 1],
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },

  // ── 農路圖（LineString，單色，可 popup）──
  {
    id: "farmRoads",
    sourceUrl: "./agriculture/farm_roads.pmtiles",
    sourceId: "farm-roads",
    pmtiles: { sourceLayer: "farm_roads", minzoom: 0, maxzoom: 13 },
    rebuildOnParamChange: ["glow", "line"],
    layers: [
      {
        suffix: "glow",
        type: "line",
        minzoom: 7,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (isDark, params) => {
          const w = params?.farmRoadsWidth ?? 1;
          return {
            "line-color": isDark ? "#a4b494" : "#7a8670",
            "line-width": 4 * w,
            "line-blur": 3,
            "line-opacity": isDark ? 0.06 : 0.1,
          };
        },
      },
      {
        suffix: "line",
        type: "line",
        minzoom: 7,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (isDark, params) => {
          const w = params?.farmRoadsWidth ?? 1;
          const opacity = params?.farmRoadsOpacity ?? 0.8;
          return {
            "line-color": isDark ? "#a4b494" : "#7a8670",
            "line-width": [
              "interpolate", ["linear"], ["zoom"],
              7, 0.3 * w, 11, 1 * w, 13, 1.6 * w, 16, 2.6 * w,
            ],
            "line-opacity": opacity,
          };
        },
      },
    ],
  },

  // ── 全台步道（LineString，依 source 4 色分類：A 林業署 / B OSM / C 雪霸 / C 金門）──
  {
    id: "hikingTrails",
    sourceUrl: "./forestry/hiking_trails.pmtiles",
    sourceId: "hiking-trails",
    pmtiles: { sourceLayer: "hiking_trails", minzoom: 0, maxzoom: 13 },
    rebuildOnParamChange: ["glow", "line"],
    layers: [
      {
        suffix: "glow",
        type: "line",
        minzoom: 7,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (_isDark, params) => {
          const w = params?.hikingTrailsWidth ?? 1.2;
          return {
            "line-color": [
              "match", ["get", "source"],
              "A_forest", HIKING_TRAIL_PAINT_COLORS.A_forest,
              "B_osm", HIKING_TRAIL_PAINT_COLORS.B_osm,
              "C_np_sheipa", HIKING_TRAIL_PAINT_COLORS.C_np_sheipa,
              "C_np_kinmen", HIKING_TRAIL_PAINT_COLORS.C_np_kinmen,
              "D_taipei_grand", HIKING_TRAIL_PAINT_COLORS.D_taipei_grand,
              "D_newtaipei", HIKING_TRAIL_PAINT_COLORS.D_newtaipei,
              "#888888",
            ],
            "line-width": 5 * w,
            "line-blur": 4,
            "line-opacity": 0.12,
          };
        },
      },
      {
        suffix: "line",
        type: "line",
        minzoom: 7,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (_isDark, params) => {
          const w = params?.hikingTrailsWidth ?? 1.2;
          const opacity = params?.hikingTrailsOpacity ?? 0.85;
          return {
            "line-color": [
              "match", ["get", "source"],
              "A_forest", HIKING_TRAIL_PAINT_COLORS.A_forest,
              "B_osm", HIKING_TRAIL_PAINT_COLORS.B_osm,
              "C_np_sheipa", HIKING_TRAIL_PAINT_COLORS.C_np_sheipa,
              "C_np_kinmen", HIKING_TRAIL_PAINT_COLORS.C_np_kinmen,
              "D_taipei_grand", HIKING_TRAIL_PAINT_COLORS.D_taipei_grand,
              "D_newtaipei", HIKING_TRAIL_PAINT_COLORS.D_newtaipei,
              "#888888",
            ],
            "line-width": [
              "interpolate", ["linear"], ["zoom"],
              7, 0.5 * w, 10, 1.2 * w, 13, 2.0 * w, 16, 3.0 * w,
            ],
            "line-opacity": opacity,
          };
        },
      },
    ],
  },

  // ── 國土綠網分區圖（MultiPolygon，依 Zone 12 色分類，可 popup）──
  {
    id: "ecoNetworkZones",
    sourceUrl: "./agriculture/eco_network_zones.pmtiles",
    sourceId: "eco-network-zones",
    pmtiles: { sourceLayer: "eco_network_zones", minzoom: 0, maxzoom: 13 },
    rebuildOnParamChange: ["fill"],
    layers: [
      {
        suffix: "fill",
        type: "fill",
        paint: (_isDark, params) => {
          const opacity = params?.ecoNetworkZonesOpacity ?? 0.5;
          return {
            "fill-color": ["match", ["get", "Zone"], ...ECO_NETWORK_ZONE_MATCH, "#9e9e9e"],
            "fill-opacity": opacity,
          };
        },
      },
      {
        suffix: "outline",
        type: "line",
        paint: (isDark) => ({
          "line-color": THEMED_PAINT_COLORS.ecoNetworkOutline[isDark ? "dark" : "light"],
          "line-width": 0.8,
          "line-opacity": 1,
        }),
      },
    ],
  },

  // ═══════════════════════════════════════════════════════════════
  //  FORESTRY — 林業 15 layer (12 base + 3 衍生)
  //  2026-06-10：compartments / reserve / roads 三大檔改走 PMTiles
  //  （原 219MB / 45MB / 16MB GeoJSON；compartments geojson 已 gitignore
  //   且本機不存在，geojson 路徑會 404 → 必須走 pmtiles）
  //  TODO: 3 衍生 layer 的 source URL 尚未產出（D1-D3 ETL pipeline），
  //        Mapbox 會 404 但不會 crash。
  // ═══════════════════════════════════════════════════════════════

  // ── 林班（Polygon，深綠面 + 邊框）──
  {
    id: "forestCompartments",
    sourceUrl: "./forestry/national_forest_compartments.pmtiles",
    sourceId: "forest-compartments",
    pmtiles: { sourceLayer: "national_forest_compartments", minzoom: 0, maxzoom: 13 },
    rebuildOnParamChange: ["fill", "outline"],
    layers: [
      {
        suffix: "fill",
        type: "fill",
        paint: (_isDark, params) => ({
          "fill-color": FORESTRY_PAINT_COLORS.forestCompartments,
          "fill-opacity": params?.forestCompartmentsOpacity ?? 0.45,
        }),
      },
      {
        suffix: "outline",
        type: "line",
        paint: (isDark, params) => ({
          "line-color": THEMED_PAINT_COLORS.forestCompartmentsOutline[isDark ? "dark" : "light"],
          "line-width": params?.forestCompartmentsOutlineWidth ?? 0.5,
          "line-opacity": (params?.forestCompartmentsShowOutline ?? 1) ? 0.7 : 0,
        }),
      },
    ],
  },

  // ── 保安林（Polygon，按「種類」13 類配色）──
  {
    id: "forestReserve",
    sourceUrl: FOREST_RESERVE_PMTILES_URL,
    sourceId: "forest-reserve",
    pmtiles: { sourceLayer: "forest_reserve", minzoom: 0, maxzoom: 13 },
    rebuildOnParamChange: ["fill", "outline"],
    layers: [
      {
        suffix: "fill",
        type: "fill",
        paint: (_isDark, params) => ({
          "fill-color": ["match", ["get", "種類"], ...FOREST_RESERVE_TYPE_MATCH, FORESTRY_PAINT_COLORS.forestReserve],
          "fill-opacity": params?.forestReserveOpacity ?? 0.6,
        }),
      },
      {
        suffix: "outline",
        type: "line",
        paint: (isDark, params) => ({
          "line-color": THEMED_PAINT_COLORS.forestReserveOutline[isDark ? "dark" : "light"],
          "line-width": params?.forestReserveOutlineWidth ?? 0.5,
          "line-opacity": (params?.forestReserveShowOutline ?? 1) ? 0.7 : 0,
        }),
      },
    ],
  },

  // ── 森林遊樂區（Polygon）──
  {
    id: "forestRecreation",
    sourceUrl: "./forestry/forest_recreation_areas.geojson",
    sourceId: "forest-recreation",
    rebuildOnParamChange: ["fill", "outline"],
    layers: [
      {
        suffix: "fill",
        type: "fill",
        paint: (_isDark, params) => ({
          "fill-color": FORESTRY_PAINT_COLORS.forestRecreation,
          "fill-opacity": params?.forestRecreationOpacity ?? 0.6,
        }),
      },
      {
        suffix: "outline",
        type: "line",
        paint: (isDark, params) => ({
          "line-color": THEMED_PAINT_COLORS.forestRecreationOutline[isDark ? "dark" : "light"],
          "line-width": params?.forestRecreationOutlineWidth ?? 0.5,
          "line-opacity": (params?.forestRecreationShowOutline ?? 1) ? 0.8 : 0,
        }),
      },
    ],
  },

  // ── 治理工程（Point，源資料是 6275 個工程點位）──
  {
    id: "forestTreatmentWorks",
    sourceUrl: "./forestry/forestry_treatment_works.geojson",
    sourceId: "forest-treatment-works",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.forestTreatmentWorksScale ?? 1;
          return {
            "circle-radius": BASE_RADIUS * 0.55 * scale,
            "circle-color": FORESTRY_PAINT_COLORS.forestTreatmentWorks,
            "circle-stroke-color": "#b45309",
            "circle-stroke-width": 0.4,
            "circle-opacity": params?.forestTreatmentWorksOpacity ?? 0.8,
          };
        },
      },
    ],
  },

  // ── 平地森林（Point，3 個園區點位）──
  {
    id: "forestFlatParks",
    sourceUrl: "./forestry/flat_forest_parks.geojson",
    sourceId: "forest-flat-parks",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.forestFlatParksScale ?? 1.3;
          return {
            "circle-radius": BASE_RADIUS * 1.0 * scale,
            "circle-color": FORESTRY_PAINT_COLORS.forestFlatParks,
            "circle-stroke-color": "#365314",
            "circle-stroke-width": 1,
            "circle-opacity": params?.forestFlatParksOpacity ?? 0.9,
          };
        },
      },
    ],
  },

  // ── 全台樹冠高度（高度編碼 RGBA PMTiles，Meta/WRI 2024 v2，~20m/z13 等效，512px）──
  // R=G=B=公尺高度、A=nodata mask；前端用 raster-color 動態上色（不再預烤顏色）。
  // 512px 磚 → mapbox-pmtiles「寫死 512」的假設反而正確，順帶解決舊 256px 的糊。
  // raster-color-mix 取 R 通道×(1/40)；range=[0,1] 讓正規化 no-op → raster-value=高度/40（與 spec 解讀無關）。
  // raster layer 不允許 source-layer → pmtiles 不填 sourceLayer。
  {
    id: "canopyHeight",
    sourceUrl: "./forestry/canopy_height_rgb_taiwan.pmtiles",
    sourceId: "canopy-height",
    pmtiles: { minzoom: 6, maxzoom: 12 },
    layers: [
      {
        suffix: "raster", type: "raster",
        paint: (_isDark, p) => ({
          "raster-opacity": p?.canopyHeightOpacity ?? RASTER.opacity,
          "raster-resampling": "nearest",
          // mapbox 把 channels 正規化為 0-1 再進 mix，故 R=公尺/255；6.375 = (1/40)×255 → mix 輸出=高度/40
          "raster-color-mix": [6.375, 0, 0, 0],
          "raster-color-range": [0, 1],
          "raster-color": [
            "interpolate", ["linear"], ["raster-value"],
            0.0,   "rgba(0,0,0,0)",  // 0m / nodata 透明
            0.025, "#f7fcf5",        // 1m
            0.075, "#c7e9c0",        // 3m
            0.15,  "#a1d99b",        // 6m
            0.25,  "#74c476",        // 10m
            0.375, "#41ab5d",        // 15m
            0.5,   "#238b45",        // 20m
            0.75,  "#006d2c",        // 30m
            1.0,   "#00441b",        // 40m+
          ],
        }),
      },
    ],
  },

  // Meta/WRI CHMv2 2026 release：R=高度公尺、G=B 同值、A 是 nodata mask；覆蓋僅 Tokyo/Shinjuku pilot。
  {
    id: "jpCanopyHeight",
    sourceUrl: "./jp-heights/canopy.pmtiles",
    sourceId: "jp-canopy-height",
    pmtiles: { minzoom: 9, maxzoom: 12 },
    layers: [{
      suffix: "raster", type: "raster",
      paint: (_isDark, p) => ({
        "raster-opacity": p?.jpCanopyHeightOpacity ?? RASTER.opacity,
        "raster-resampling": "nearest",
        "raster-color-mix": [6.375, 0, 0, 0],
        "raster-color-range": [0, 1],
        "raster-color": [
          "interpolate", ["linear"], ["raster-value"],
          0.0, "rgba(0,0,0,0)", 0.025, "#f7fcf5", 0.075, "#c7e9c0",
          0.15, "#a1d99b", 0.25, "#74c476", 0.375, "#41ab5d",
          0.5, "#238b45", 0.75, "#006d2c", 1.0, "#00441b",
        ],
      }),
    }],
  },

  // ── 🌲 樹冠巨木 Canopy Giants（GeoJSON 7,823 點；依 dist_access_m 離道路距離分級染色）──
  // 半徑 z6 3px → z12 7px；資料源 = Meta/WRI 樹冠高度 10m × 可及性分析（≥45m 巨木）。
  {
    id: "canopyGiants",
    sourceUrl: "./forestry/canopy_giants_taiwan.geojson",
    sourceId: "canopy-giants",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle", type: "circle",
        paint: (isDark, p) => {
          const opacity = p?.canopyGiantsOpacity ?? 0.8;
          const scale = p?.canopyGiantsScale ?? 1;
          return {
            "circle-color": canopyGiantDistColorExpr(),
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 3 * scale, 12, 7 * scale],
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.3, 14, 1],
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },

  // ── 堰塞湖（Point，32 個點位）──
  {
    id: "forestDamLakes",
    sourceUrl: "./forestry/dam_lakes_in_forest.geojson",
    sourceId: "forest-dam-lakes",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.forestDamLakesScale ?? 1.2;
          return {
            "circle-radius": BASE_RADIUS * 0.85 * scale,
            "circle-color": FORESTRY_PAINT_COLORS.forestDamLakes,
            "circle-stroke-color": "#0e7490",
            "circle-stroke-width": 0.8,
            "circle-opacity": params?.forestDamLakesOpacity ?? 0.95,
          };
        },
      },
    ],
  },

  // ── 軌道路線（靜態 GeoJSON，LineString；線色＝geojson `color` 各線官方線色）──
  // 系統 select 走 filter（rebuild 帶新值）；寬度走 paint diff。不載入任何時刻表。
  {
    id: "railRoutes",
    sourceUrl: RAIL_ROUTES_URL,
    sourceId: RAIL_ROUTES_SOURCE_ID,
    rebuildOnParamChange: ["line"],
    rebuildOnParamKeys: ["railRoutesSystemIdx"],
    attribution: "信義線東延段線形 © OpenStreetMap contributors (ODbL)",
    layers: [
      {
        suffix: "line",
        type: "line",
        layout: { "line-cap": "round", "line-join": "round" },
        filter: (p) => railRoutesSystemFilter(p?.railRoutesSystemIdx ?? 0),
        paint: (_isDark, params) => {
          const w = params?.railRoutesWidth ?? 1;
          // 共用走廊（台鐵／高鐵／捷運並行段）：offset_slot（建置腳本算的半整數）× 線寬，
          // 讓並行線像路線圖一樣緊貼平行，不再互相穿插；停駐點與線寬相同，任何 zoom 都剛好貼齊。
          const slot = ["coalesce", ["get", "offset_slot"], 0];
          return {
            "line-color": ["coalesce", ["get", "color"], RAIL_ROUTES_FALLBACK_COLOR] as unknown as string,
            "line-width": [
              "interpolate", ["linear"], ["zoom"],
              5, 0.8 * w, 9, 1.6 * w, 12, 2.6 * w, 15, 4 * w,
            ] as unknown as number,
            "line-offset": [
              "interpolate", ["linear"], ["zoom"],
              5, ["*", slot, 0.8 * w], 9, ["*", slot, 1.6 * w], 12, ["*", slot, 2.6 * w], 15, ["*", slot, 4 * w],
            ] as unknown as number,
            "line-opacity": params?.railRoutesOpacity ?? 0.9,
          };
        },
      },
    ],
  },

  // ── 林道（LineString，木褐）──
  {
    id: "forestRoads",
    sourceUrl: "./forestry/forest_roads.pmtiles",
    sourceId: "forest-roads",
    pmtiles: { sourceLayer: "forest_roads", minzoom: 0, maxzoom: 14 },
    rebuildOnParamChange: ["line"],
    layers: [
      {
        suffix: "line",
        type: "line",
        minzoom: 7,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (_isDark, params) => {
          const w = params?.forestRoadsWidth ?? 1;
          return {
            "line-color": FORESTRY_PAINT_COLORS.forestRoads,
            "line-width": [
              "interpolate", ["linear"], ["zoom"],
              7, 0.4 * w, 11, 1.2 * w, 14, 2.4 * w, 16, 3.2 * w,
            ],
            "line-opacity": params?.forestRoadsOpacity ?? 0.8,
          };
        },
      },
    ],
  },

  // ── 步道路標（Point）──
  {
    id: "forestTrailSigns",
    sourceUrl: "./forestry/mountain_trail_signs.geojson",
    sourceId: "forest-trail-signs",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.forestTrailSignsScale ?? 1;
          return {
            "circle-radius": BASE_RADIUS * 0.6 * scale,
            "circle-color": FORESTRY_PAINT_COLORS.forestTrailSigns,
            "circle-stroke-color": "#365314",
            "circle-stroke-width": 0.5,
            "circle-opacity": params?.forestTrailSignsOpacity ?? 0.8,
          };
        },
      },
    ],
  },

  // ── 通訊點（Point）──
  {
    id: "forestSignalPoints",
    sourceUrl: "./forestry/mountain_signal_points.geojson",
    sourceId: "forest-signal-points",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.forestSignalPointsScale ?? 1;
          return {
            "circle-radius": BASE_RADIUS * 0.7 * scale,
            "circle-color": FORESTRY_PAINT_COLORS.forestSignalPoints,
            "circle-stroke-color": "#14532d",
            "circle-stroke-width": 0.6,
            "circle-opacity": params?.forestSignalPointsOpacity ?? 0.8,
          };
        },
      },
    ],
  },

  // ── 🏔️ 全台山屋與高山營地（GeoJSON 136 點）──
  // facility_type 4 類分色（SSOT = mountainSafetyTypes.ts）。<1k 點 → UX baseline 半徑 4→8px、
  // opacity 0.9。⚠️ OSM 來源部分為 ODbL，圖例已標 © OpenStreetMap contributors。
  {
    id: "mountainHuts",
    sourceUrl: "./forestry/mountain_huts.geojson",
    sourceId: "mountain-huts",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, params) => {
          const scale = params?.mountainHutsScale ?? 1;
          const opacity = params?.mountainHutsOpacity ?? 0.9;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 4 * scale, 12, 8 * scale],
            "circle-color": mountainHutColorExpr(),
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.4, 14, 1.2],
            "circle-stroke-opacity": opacity * 0.8,
          };
        },
      },
    ],
  },

  // ── 自然教育中心（Point）──
  {
    id: "forestEducationCenters",
    sourceUrl: "./forestry/forest_education_centers.geojson",
    sourceId: "forest-education-centers",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.forestEducationCentersScale ?? 1.2;
          return {
            "circle-radius": BASE_RADIUS * 1.1 * scale,
            "circle-color": FORESTRY_PAINT_COLORS.forestEducationCenters,
            "circle-stroke-color": "#fff",
            "circle-stroke-width": 1.2,
            "circle-opacity": params?.forestEducationCentersOpacity ?? 0.9,
          };
        },
      },
    ],
  },

  // ── 野生動物分布（Point）──
  {
    id: "forestWildlife",
    sourceUrl: "./forestry/wildlife_distribution_3rd.geojson",
    sourceId: "forest-wildlife",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.forestWildlifeScale ?? 1;
          return {
            "circle-radius": BASE_RADIUS * 0.65 * scale,
            "circle-color": FORESTRY_PAINT_COLORS.forestWildlife,
            "circle-stroke-color": "#581c87",
            "circle-stroke-width": 0.5,
            "circle-opacity": params?.forestWildlifeOpacity ?? 0.8,
          };
        },
      },
    ],
  },

  // ══════════════════════════════════════════════════════════════════
  //  ENERGY MVP — layer 1 / 5 / 6 (POI 2D circle)
  // ══════════════════════════════════════════════════════════════════

  // ── Layer 1：電廠總圖 all_power_plants_v 10,665 ──
  // fuel_type 分色（match expression），capacity_mw 4 階半徑（quantile p50/p80/p95）。
  // 響應 powerPlantsScale (大小) + powerPlantsOpacity (透明度) slider
  {
    id: "powerPlants",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "energy-power-plants",
    dynamicData: true,
    rebuildOnParamChange: ["powerPlantsOpacity", "powerPlantsScale"],
    layers: [
      {
        suffix: "halo",
        type: "circle",
        paint: (_isDark, params) => {
          const o = params?.powerPlantsOpacity ?? 0.95;
          const s = params?.powerPlantsScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              5, ["*", 1.5 * s, ["coalesce", ["get", "radius"], 3]],
              12, ["*", 2.4 * s, ["coalesce", ["get", "radius"], 3]],
            ],
            "circle-blur": 0.8,
            "circle-color": ["coalesce", ["get", "color"], "#9ca3af"],
            "circle-opacity": o * 0.25,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, params) => {
          const o = params?.powerPlantsOpacity ?? 0.95;
          const s = params?.powerPlantsScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              5, ["*", s, ["coalesce", ["get", "radius"], 3]],
              12, ["*", 1.6 * s, ["coalesce", ["get", "radius"], 3]],
            ],
            "circle-color": ["coalesce", ["get", "color"], "#9ca3af"],
            "circle-opacity": o,
            "circle-stroke-width": 1,
            "circle-stroke-color": isDark ? "#3B82F6" : "#ffffff",
          };
        },
      },
    ],
  },

  // ── Layer 4 hit-test：機組即時出力 (3D beam) 的 2D 點擊圈 ──
  // beam 是 Three.js CustomLayer 無法被 Mapbox queryRenderedFeatures 命中，
  // 這層提供「跟 beam 一起出現」的隱形大圓 → 用戶可點 beam 周圍區域 → 觸發 PowerPlantPanel
  {
    id: "powerGenerationUnit",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "energy-power-generation-hit",
    dynamicData: true,
    rebuildOnParamChange: [],
    layers: [
      // R6 段 2（2026-10-06）：平面版（預設）。色＝燃料（同 legend powerPlants 的 FUEL_COLORS，
      // 由 hook 寫進 feature.color）、大小＝即時出力 MW（面積 ∝ 出力，不隨縮放）；描邊由 withPointSpec（B）套 P-2。
      // 「立體效果」開時 Three.js 光柱疊在上面，平面圓點保留當柱底與點選目標。
      {
        suffix: "circle",
        type: "circle",
        layout: { "circle-sort-key": ["-", 0, ["coalesce", ["get", "output_mw"], 0]] },
        paint: (_isDark, params) => ({
          "circle-radius": powerOutputRadiusExpr(params?.powerGenerationScale ?? 1),
          "circle-color": ["coalesce", ["get", "color"], "#9ca3af"], // 後備色＝FUEL_FALLBACK_COLOR（hook 已用 fuelColorOf 寫入）
          "circle-opacity": params?.powerGenerationOpacity ?? 0.7,
        }),
      },
      {
        suffix: "hit",
        type: "circle",
        paint: (_isDark, params) => {
          const scale = params?.powerGenerationScale ?? 1;
          return {
          // 完全透明（看不到）；半徑＝可見圓半徑（POWER_OUTPUT_RADIUS，最大 20*scale）＋ 6px，
          // 確保點可見圓的外圈也命中（不再用固定 zoom 半徑，大機組外圈會點不到）
          "circle-radius": ["+", powerOutputRadiusExpr(scale), 6],
          "circle-color": "#000000",
          "circle-opacity": 0,
          };
        },
      },
    ],
  },

  // ── Layer 5a：變電所（超高壓）38（EHV_SWITCH 5 + EHV 33）──
  // 含 halo 光暈強化全國級主幹節點視覺
  {
    id: "osmSubstationsEhv",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "energy-substations-ehv",
    dynamicData: true,
    rebuildOnParamChange: ["osmSubstationsEhvOpacity", "osmSubstationsEhvSize"],
    layers: [
      // halo：紅色（開閉所）/ 白色（E/S 變電所）圓形光暈
      {
        suffix: "halo",
        type: "circle",
        paint: (_isDark, params) => {
          const o = params?.osmSubstationsEhvOpacity ?? 0.85;
          return {
            // zoom 必須在 interpolate 最上層；per-class 倍率放進每個 stop 的 match 輸出
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6,  ["match", ["get", "class"], "EHV_SWITCH", 8,  "EHV", 6,  0],
              11, ["match", ["get", "class"], "EHV_SWITCH", 14, "EHV", 11, 0],
              14, ["match", ["get", "class"], "EHV_SWITCH", 20, "EHV", 16, 0],
            ],
            "circle-blur": 0.9,
            "circle-color": [
              "match", ["get", "class"],
              "EHV_SWITCH", "#ef4444",
              "EHV",        "#ffffff",
              "transparent",
            ],
            "circle-opacity": o * 0.45,
          };
        },
      },
      // core marker：菱形 SDF symbol
      {
        suffix: "circle",
        type: "symbol",
        layout: (_isDark, params) => {
          const sB = params?.osmSubstationsEhvSize ?? 1;
          return {
            "icon-image": "substation-diamond",
            "icon-rotate": 45,
            "icon-allow-overlap": true,
            "icon-ignore-placement": true,
            // P-5：固定大小（不隨縮放），最大一級＝L 直徑 13px；等級比例保留
            "icon-size": ["match", ["get", "class"],
              "EHV_SWITCH", substationIconSize(POINT_ICON_PX.L, 1) * sB,
              substationIconSize(POINT_ICON_PX.L, 0.72 / 0.9) * sB],
          };
        },
        paint: (_isDark, params) => {
          const o = params?.osmSubstationsEhvOpacity ?? 0.85;
          return {
            "icon-color": [
              "match", ["get", "class"],
              "EHV_SWITCH", "#ef4444",
              "EHV",        "#ffffff",
              "#ffffff",
            ],
            "icon-opacity": o,
            "icon-halo-color": [
              "match", ["get", "class"],
              "EHV_SWITCH", "#ffffff",
              "rgba(0,0,0,0)",
            ],
            "icon-halo-width": [
              "match", ["get", "class"],
              "EHV_SWITCH", 2,
              0,
            ],
          };
        },
      },
    ],
  },

  // ── Layer 5b：變電所（區域）747（PS 129 + DPS 90 + SS 199 + TRACTION 11 + OTHER 318）──
  // 一次／二次／配電／鐵路牽引／未分類 — 在地分布密集型
  {
    id: "osmSubstations",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "energy-substations",
    dynamicData: true,
    rebuildOnParamChange: ["osmSubstationsOpacity", "osmSubstationsSize"],
    layers: [
      {
        suffix: "circle",
        type: "symbol",
        layout: (_isDark, params) => {
          const sS = params?.osmSubstationsSize ?? 1;
          return {
            "icon-image": "substation-diamond",
            "icon-rotate": 45,
            "icon-allow-overlap": true,
            "icon-ignore-placement": true,
            // P-5：固定大小（不隨縮放），最大一級（PS）＝M 直徑 9px；等級比例保留
            "icon-size": ["match", ["get", "class"],
              "PS", substationIconSize(POINT_ICON_PX.M, 1) * sS,
              "DPS", substationIconSize(POINT_ICON_PX.M, 0.45 / 0.55) * sS,
              "SS", substationIconSize(POINT_ICON_PX.M, 0.36 / 0.55) * sS,
              "TRACTION", substationIconSize(POINT_ICON_PX.M, 0.32 / 0.55) * sS,
              substationIconSize(POINT_ICON_PX.M, 0.28 / 0.55) * sS],
          };
        },
        paint: (_isDark, params) => {
          const o = params?.osmSubstationsOpacity ?? 0.85;
          return {
            "icon-color": [
              "match", ["get", "class"],
              "PS",       "#f97316",
              "DPS",      "#14b8a6",
              "SS",       "#facc15",
              "TRACTION", "#3b82f6",
              "#6b7280",
            ],
            "icon-opacity": [
              "*", o,
              ["match", ["get", "class"], "OTHER", 0.55, 1.0],
            ],
          };
        },
      },
    ],
  },

  // ── Layer 5b：OSM 高壓輸電線 2,305（Energy v2 Phase C）──
  // hook 端把 voltage 算 tier(345/161/69/0) + 寫進 properties.tier
  {
    id: "osmPowerLines",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "energy-power-lines",
    dynamicData: true,
    rebuildOnParamChange: ["osmPowerLinesOpacity", "osmPowerLinesWidth"],
    layers: [
      // ── 方案 C：bloom 走 Three.js custom layer（osm-power-lines-three-glow）──
      // 同時保留 Mapbox simple core 作為穩定 baseline（Three.js fail 時仍可見）
      {
        suffix: "core",
        type: "line",
        filter: ["!=", ["get", "line_type"], "cable"],
        paint: (_isDark, params) => {
          const o = params?.osmPowerLinesOpacity ?? 0.4;
          const w = params?.osmPowerLinesWidth ?? 1;
          return {
            "line-color": [
              "match", ["get", "tier"],
              345, "#1AB6D9",
              161, "#62D9AD",
              69,  "#468BA6",
              "#DFE0DC",
            ],
            "line-width": [
              "*", w,
              ["match", ["get", "tier"],
                345, ["match", ["get", "line_type"], "minor_line", 1.4, "line", 3, 2],
                161, ["match", ["get", "line_type"], "minor_line", 0.9, "line", 1.8, 1.3],
                69,  ["match", ["get", "line_type"], "minor_line", 0.6, "line", 1.2, 0.9],
                ["match", ["get", "line_type"], "minor_line", 0.5, "line", 1, 0.8],
              ],
            ],
            "line-opacity": [
              "match", ["get", "tier"],
              345, ["min", 1, ["*", o, 1.4]],
              ["*", o, ["match", ["get", "line_type"], "minor_line", 0.6, 1]],
            ],
          };
        },
      },
      // 地下電纜（dashed）— Three.js bloom 不畫虛線，保留 Mapbox 端
      {
        suffix: "cable",
        type: "line",
        filter: ["==", ["get", "line_type"], "cable"],
        paint: (_isDark, params) => {
          const o = params?.osmPowerLinesOpacity ?? 0.6;
          const w = params?.osmPowerLinesWidth ?? 1;
          return {
            "line-color": [
              "match", ["get", "tier"],
              345, "#1AB6D9",
              161, "#62D9AD",
              69,  "#468BA6",
              "#DFE0DC",
            ],
            "line-width": ["*", w, 1.6],
            "line-opacity": o * 0.7,
            "line-dasharray": [2, 2],
          };
        },
      },
    ],
  },

  // ── Layer 5c：OSM 高壓鐵塔 26,589（zoom-gated size） ──
  // 注意：99.97% voltage=NULL → 不依 tier 染色，統一用 sky-300 亮色
  // minzoom 8 全島可見、size 隨 zoom 漸進避免低 zoom 過密
  {
    id: "osmPowerTowers",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "energy-power-towers",
    dynamicData: true,
    rebuildOnParamChange: ["osmPowerTowersOpacity", "osmPowerTowersSize"],
    layers: [
      denseHeatmapLayer({ pointsFromZoom: DENSE_FROM.osmPowerTowers, intensity: 1, opacity: { layer: "osmPowerTowers", param: "osmPowerTowersOpacity" } }),
      {
        suffix: "circle",
        type: "circle",
        minzoom: DENSE_FROM.osmPowerTowers,
        paint: (isDark, params) => {
          const o = params?.osmPowerTowersOpacity ?? 0.75;
          const s = params?.osmPowerTowersSize ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              8,  ["*", s, 0.8],
              11, ["*", s, 1.6],
              14, ["*", s, 2.8],
              17, ["*", s, 4.5],
            ],
            "circle-color": "#468BA6",  // 藍綠，對齊 69 kV 主色（voltage 幾乎全空，不分色）
            "circle-opacity": [
              "interpolate", ["linear"], ["zoom"],
              8,  o * 0.45,
              11, o * 0.85,
              13, o,
            ],
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              8, 0, 12, 0.4, 15, 0.8,
            ],
            "circle-stroke-color": isDark ? "#0c4a6e" : "#ffffff",
          };
        },
      },
    ],
  },

  // ── Energy v2 Phase D.1：OSM 風機 812 ──
  // is_offshore boolean 分色：offshore=cyan-300、onshore=teal-400、null=灰
  // capacity_mw 分大小（4 段 1.5~5MW vestas 主流）
  {
    id: "osmWindTurbines",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "energy-wind-turbines",
    dynamicData: true,
    rebuildOnParamChange: ["osmWindTurbinesOpacity", "osmWindTurbinesSize"],
    layers: [
      {
        suffix: "halo",
        type: "circle",
        paint: (_isDark, params) => {
          const o = params?.osmWindTurbinesOpacity ?? 0.85;
          const s = params?.osmWindTurbinesSize ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              5, ["*", s, 4], 10, ["*", s, 8], 14, ["*", s, 14],
            ],
            "circle-color": [
              "case", ["==", ["get", "is_offshore"], true], "#67e8f9", "#2dd4bf",
            ],
            "circle-opacity": o * 0.25,
            "circle-blur": 0.6,
          };
        },
      },
      {
        suffix: "core",
        type: "circle",
        paint: (isDark, params) => {
          const o = params?.osmWindTurbinesOpacity ?? 0.85;
          const s = params?.osmWindTurbinesSize ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              5, ["*", s, 2], 10, ["*", s, 3.5], 14, ["*", s, 6],
            ],
            "circle-color": [
              "case",
              ["==", ["get", "is_offshore"], true], "#67e8f9",
              ["==", ["get", "is_offshore"], false], "#2dd4bf",
              "#94a3b8",
            ],
            "circle-opacity": o,
            "circle-stroke-width": 0.8,
            "circle-stroke-color": isDark ? "#0c4a6e" : "#ffffff",
          };
        },
      },
    ],
  },

  // ── Energy v2 Phase D.1：OSM 光電廠 734（POI centroid） ──
  // capacity_mw 分大小，色：amber
  {
    id: "osmSolarFarms",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "energy-solar-farms",
    dynamicData: true,
    rebuildOnParamChange: ["osmSolarFarmsOpacity", "osmSolarFarmsSize"],
    layers: [
      {
        suffix: "halo",
        type: "circle",
        paint: (_isDark, params) => {
          const o = params?.osmSolarFarmsOpacity ?? 0.85;
          const s = params?.osmSolarFarmsSize ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              5, ["*", s, 4], 10, ["*", s, 8], 14, ["*", s, 14],
            ],
            "circle-color": "#fbbf24",
            "circle-opacity": o * 0.22,
            "circle-blur": 0.6,
          };
        },
      },
      {
        suffix: "core",
        type: "circle",
        paint: (isDark, params) => {
          const o = params?.osmSolarFarmsOpacity ?? 0.85;
          const s = params?.osmSolarFarmsSize ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              5, ["*", s, 2], 10, ["*", s, 3.5], 14, ["*", s, 6],
            ],
            "circle-color": "#fbbf24",
            "circle-opacity": o,
            "circle-stroke-width": 0.8,
            "circle-stroke-color": isDark ? "#78350f" : "#ffffff",
          };
        },
      },
    ],
  },

  // ── Energy v2 Phase D.1：OSM 電廠 POI 513（補 IPP/小型） ──
  // plant_source 分色：solar/hydro/wind/coal/gas/nuclear/waste...
  {
    id: "osmPowerPlantsStatic",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "energy-osm-power-plants-static",
    dynamicData: true,
    rebuildOnParamChange: ["osmPowerPlantsStaticOpacity", "osmPowerPlantsStaticSize"],
    layers: [
      {
        suffix: "core",
        type: "circle",
        paint: (isDark, params) => {
          const o = params?.osmPowerPlantsStaticOpacity ?? 0.85;
          const s = params?.osmPowerPlantsStaticSize ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              5, ["*", s, 2.5], 10, ["*", s, 4], 14, ["*", s, 7],
            ],
            "circle-color": [
              "match", ["get", "plant_source"],
              "solar", "#fbbf24",
              "wind", "#22d3ee",
              "hydro", "#3b82f6",
              "coal", "#374151",
              "gas", "#94a3b8",
              "diesel", "#1f2937",
              "nuclear", "#facc15",
              "waste", "#a3a300",
              "#9ca3af",
            ],
            "circle-opacity": o,
            "circle-stroke-width": 1,
            "circle-stroke-color": isDark ? "#1e293b" : "#ffffff",
          };
        },
      },
    ],
  },

  // ── Energy v2 Phase D.2：離岸風電潛力場址 36 MultiPolygon ──
  // fill 淡 cyan + line cyan-400；無 phase 分色（全部單一 zone_type）
  {
    id: "offshoreWindZones",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "energy-offshore-wind-zones",
    dynamicData: true,
    rebuildOnParamChange: ["offshoreWindZonesOpacity"],
    layers: [
      {
        suffix: "fill",
        type: "fill",
        paint: (_isDark, params) => {
          const o = params?.offshoreWindZonesOpacity ?? 0.35;
          return {
            "fill-color": "#22d3ee",
            "fill-opacity": o,
          };
        },
      },
      {
        suffix: "line",
        type: "line",
        paint: (_isDark, params) => {
          const o = params?.offshoreWindZonesOpacity ?? 0.35;
          return {
            "line-color": "#67e8f9",
            "line-width": 1.3,
            "line-opacity": Math.min(1, o * 2.5),
          };
        },
      },
    ],
  },

  // ── Energy v2 Phase D.2：離島電網 14 POI ──
  {
    id: "islandPowerGrid",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "energy-island-grid",
    dynamicData: true,
    rebuildOnParamChange: ["islandPowerGridOpacity", "islandPowerGridSize"],
    layers: [
      {
        suffix: "core",
        type: "circle",
        paint: (isDark, params) => {
          const o = params?.islandPowerGridOpacity ?? 0.9;
          const s = params?.islandPowerGridSize ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              5, ["*", s, 3.5], 10, ["*", s, 5.5], 14, ["*", s, 8],
            ],
            "circle-color": [
              "match", ["get", "fuel_type"],
              "diesel", "#f97316",
              "gas", "#94a3b8",
              "solar", "#fbbf24",
              "wind", "#22d3ee",
              "hydro", "#3b82f6",
              "#a78bfa",
            ],
            "circle-opacity": o,
            "circle-stroke-width": 1.2,
            "circle-stroke-color": isDark ? "#312e81" : "#ffffff",
          };
        },
      },
    ],
  },

  // ── Energy v2 Phase D.2：化石燃料設施 9 POI ──
  // facility_type 3 種：gas_power_plant / lng_terminal / oil_refinery
  {
    id: "fossilFuelInfra",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "energy-fossil-fuel",
    dynamicData: true,
    rebuildOnParamChange: ["fossilFuelInfraOpacity", "fossilFuelInfraSize"],
    layers: [
      {
        suffix: "core",
        type: "circle",
        paint: (isDark, params) => {
          const o = params?.fossilFuelInfraOpacity ?? 0.85;
          const s = params?.fossilFuelInfraSize ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              5, ["*", s, 3], 10, ["*", s, 5], 14, ["*", s, 8],
            ],
            "circle-color": [
              "match", ["get", "facility_type"],
              "lng_terminal", "#22d3ee",
              "oil_refinery", "#F97316",
              "gas_power_plant", "#94a3b8",
              "#9ca3af",
            ],
            "circle-opacity": o,
            "circle-stroke-width": 1.5,
            "circle-stroke-color": isDark ? "#0c4a6e" : "#ffffff",
          };
        },
      },
    ],
  },

  // ── Energy v2 Phase D.3：地熱井 36 POI ──
  {
    id: "geothermalWells",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "energy-geothermal-wells",
    dynamicData: true,
    rebuildOnParamChange: ["geothermalWellsOpacity", "geothermalWellsSize"],
    layers: [
      {
        suffix: "halo",
        type: "circle",
        paint: (_isDark, params) => {
          const o = params?.geothermalWellsOpacity ?? 0.85;
          const s = params?.geothermalWellsSize ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              5, ["*", s, 5], 10, ["*", s, 9], 14, ["*", s, 14],
            ],
            "circle-color": "#ef4444",
            "circle-opacity": o * 0.2,
            "circle-blur": 0.8,
          };
        },
      },
      {
        suffix: "core",
        type: "circle",
        paint: (isDark, params) => {
          const o = params?.geothermalWellsOpacity ?? 0.85;
          const s = params?.geothermalWellsSize ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              5, ["*", s, 2.5], 10, ["*", s, 4], 14, ["*", s, 6.5],
            ],
            "circle-color": "#ef4444",
            "circle-opacity": o,
            "circle-stroke-width": 0.9,
            "circle-stroke-color": isDark ? "#7f1d1d" : "#ffffff",
          };
        },
      },
    ],
  },

  // ── Energy v2 Phase D.3：北市再生能源設置許可 438 POI ──
  // category 6 種 match 分色
  {
    id: "renewablePermitsTaipei",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "energy-taipei-re",
    dynamicData: true,
    rebuildOnParamChange: ["renewablePermitsTaipeiOpacity", "renewablePermitsTaipeiSize"],
    layers: [
      {
        suffix: "core",
        type: "circle",
        paint: (isDark, params) => {
          const o = params?.renewablePermitsTaipeiOpacity ?? 0.85;
          const s = params?.renewablePermitsTaipeiSize ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              8, ["*", s, 1.5], 12, ["*", s, 3], 15, ["*", s, 5],
            ],
            "circle-color": [
              "match", ["get", "category"],
              "學校", "#fbbf24",
              "國有房地", "#94a3b8",
              "機關", "#a78bfa",
              "焚化發電", "#ef4444",
              "沼氣發電", "#a3a300",
              "水力發電", "#3b82f6",
              "#9ca3af",
            ],
            "circle-opacity": o,
            "circle-stroke-width": 0.6,
            "circle-stroke-color": isDark ? "#1e293b" : "#ffffff",
          };
        },
      },
    ],
  },

  // ── Layer 6：EV 充電站 3,060 ──
  {
    id: "evChargingStations",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "energy-ev-charging",
    dynamicData: true,
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, params) => {
          const o = params?.evChargingOpacity ?? 0.8;
          const scale = params?.evChargingScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              7, 2 * scale, 12, 3.5 * scale, 15, 5 * scale,
            ],
            "circle-color": "#10b981",
            "circle-opacity": o,
            "circle-stroke-width": 0.6,
            "circle-stroke-color": isDark ? "#064e3b" : "#ffffff",
          };
        },
      },
    ],
  },

  // ══════════════════════════════════════════════════════════════════
  //  HAZARD（v2 Phase B）— 落雷 + 核安
  // ══════════════════════════════════════════════════════════════════

  // ── 落雷 day-preload + 漸入漸出 ──
  // properties.alpha 由 hook 端依 age 算（0~1）；circle-opacity = slider × alpha
  {
    id: "lightning",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "hazard-lightning",
    dynamicData: true,
    rebuildOnParamChange: ["lightningOpacity"],
    layers: [
      {
        suffix: "halo",
        type: "circle",
        paint: (_isDark, params) => {
          const o = params?.lightningOpacity ?? 0.85;
          const scale = params?.lightningScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              5, 4 * scale, 9, 7 * scale, 12, 12 * scale,
            ],
            "circle-color": [
              "match", ["get", "strike_type"],
              0, "#fb923c",
              1, "#22d3ee",
              "#9ca3af",
            ],
            "circle-blur": 0.85,
            "circle-opacity": [
              "*", o * 0.45, ["coalesce", ["get", "alpha"], 1],
            ],
          };
        },
      },
      {
        suffix: "core",
        type: "circle",
        paint: (_isDark, params) => {
          const o = params?.lightningOpacity ?? 0.85;
          const scale = params?.lightningScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              5, 1.2 * scale, 10, 2.2 * scale, 14, 3.5 * scale,
            ],
            "circle-color": [
              "match", ["get", "strike_type"],
              0, "#fb923c",
              1, "#22d3ee",
              "#9ca3af",
            ],
            "circle-opacity": [
              "*", o, ["coalesce", ["get", "alpha"], 1],
            ],
          };
        },
      },
    ],
  },

  // ── 落雷（氣象署源）── 與台電源同結構、獨立 source，可同時開著互相對照。
  // 兩源不是等價替代：氣象署只到分鐘級、座標 2~3 位小數、**沒有電流強度**，
  // 但供應是滾動 1 小時視窗（台電是 1 分鐘 snapshot 整檔覆寫，錯過就永久遺失）。
  // 台電自 2026-07-10 起端點活著卻永遠回空檔 —— 本圖層同時是替代與交叉驗證。
  // 色相刻意與台電源不同（紫／綠 vs 橘／青），兩層疊著也分得出誰是誰。
  {
    id: "lightningCwa",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "hazard-lightning-cwa",
    dynamicData: true,
    rebuildOnParamChange: ["lightningCwaOpacity"],
    layers: [
      {
        suffix: "halo",
        type: "circle",
        paint: (_isDark, params) => {
          const o = params?.lightningCwaOpacity ?? 0.85;
          const scale = params?.lightningCwaScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              5, 4 * scale, 9, 7 * scale, 12, 12 * scale,
            ],
            "circle-color": [
              "match", ["get", "strike_type"],
              0, "#a78bfa",
              1, "#4ade80",
              "#9ca3af",
            ],
            "circle-blur": 0.85,
            "circle-opacity": [
              "*", o * 0.45, ["coalesce", ["get", "alpha"], 1],
            ],
          };
        },
      },
      {
        suffix: "core",
        type: "circle",
        paint: (_isDark, params) => {
          const o = params?.lightningCwaOpacity ?? 0.85;
          const scale = params?.lightningCwaScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              5, 1.2 * scale, 10, 2.2 * scale, 14, 3.5 * scale,
            ],
            "circle-color": [
              "match", ["get", "strike_type"],
              0, "#a78bfa",
              1, "#4ade80",
              "#9ca3af",
            ],
            "circle-opacity": [
              "*", o, ["coalesce", ["get", "alpha"], 1],
            ],
          };
        },
      },
    ],
  },

  // ── ⛰️ 山域意外事故救援案件（GeoJSON 2,465 點，2019-2024）──
  // cause 17 個原始值 → 9 族分色（SSOT = mountainSafetyTypes.ts）；半徑 ×「出動總人次」4 級倍率；
  // 有死亡的案件用紅描邊突出。年份篩選走 per-layer filter 函式（同 urbanZoning；idx 0=全部 1..6=單年
  // → 未選中的點被濾除而非淡化），故 rebuildOnParamChange 收 ["glow","circle"] 兩 suffix
  // （收參數名會靜默失效，見 .claude/pitfalls/2026-07-16-rebuildonparamchange-suffix-not-param.md）。
  {
    id: "mountainRescueIncidents",
    sourceUrl: "./hazards/mountain_rescue_incidents.geojson",
    sourceId: "mountain-rescue-incidents",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        suffix: "glow",
        type: "circle",
        filter: (p) => mountainRescueYearFilter(p?.mountainRescueIncidentsYearIdx ?? 0),
        paint: (_isDark, p) => {
          const scale = p?.mountainRescueIncidentsScale ?? 1;
          return {
            // ⚠️ 人次倍率必須乘在 interpolate 的 stop *內*：["*", interpolate, step] 會讓 ["zoom"]
            // 不在最外層 → Mapbox 直接拒收整個 layer（2026-08-02 驗收踩到，整層不出現）
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, ["*", 6 * scale, rescueScaleByPersonsExpr()],
              12, ["*", 12 * scale, rescueScaleByPersonsExpr()],
            ],
            "circle-blur": 1,
            "circle-color": mountainRescueColorExpr(),
            "circle-opacity": (p?.mountainRescueIncidentsOpacity ?? 0.8) * 0.16,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        filter: (p) => mountainRescueYearFilter(p?.mountainRescueIncidentsYearIdx ?? 0),
        paint: (isDark, p) => {
          const scale = p?.mountainRescueIncidentsScale ?? 1;
          const opacity = p?.mountainRescueIncidentsOpacity ?? 0.8;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, ["*", 3 * scale, rescueScaleByPersonsExpr()],
              12, ["*", 6 * scale, rescueScaleByPersonsExpr()],
            ],
            "circle-color": mountainRescueColorExpr(),
            "circle-opacity": opacity,
            // 有死亡 → 紅描邊（其餘沿用深/淺底圖對比描邊）
            "circle-stroke-color": [
              "case", [">", ["coalesce", ["get", "deaths"], 0], 0], "#ff2d2d",
              isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            ],
            // 同上：case 要放進 interpolate 的 stop 內，不能包在 interpolate 外
            "circle-stroke-width": [
              "interpolate", ["linear"], ["zoom"],
              6, ["case", [">", ["coalesce", ["get", "deaths"], 0], 0], 0.8, 0.3],
              14, ["case", [">", ["coalesce", ["get", "deaths"], 0], 0], 1.8, 1],
            ],
            "circle-stroke-opacity": opacity * 0.85,
          };
        },
      },
    ],
  },

  // ── 核安 51 站 ──
  // 顏色由 properties.level（loader 預算好的 normal/watch/warning/alarm/stale）決定。
  // is_stale (level=stale) 用虛邊框 stroke 區分「離線」與真實警戒。
  {
    id: "nuclearRadiation",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "hazard-nuclear",
    dynamicData: true,
    rebuildOnParamChange: ["nuclearOpacity", "nuclearScale"],
    layers: [
      {
        suffix: "halo",
        type: "circle",
        paint: (_isDark, params) => {
          const o = params?.nuclearOpacity ?? 0.9;
          const s = params?.nuclearScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              5, ["*", 6 * s, 1],
              12, ["*", 12 * s, 1],
            ],
            "circle-color": [
              "match", ["get", "level"],
              "normal", "#22c55e",
              "watch", "#facc15",
              "warning", "#f97316",
              "alarm", "#ef4444",
              "stale", "#6b7280",
              "#6b7280",
            ],
            "circle-blur": 0.75,
            "circle-opacity": [
              "*",
              ["match", ["get", "level"],
                "stale", o * 0.12,
                "normal", o * 0.18,
                o * 0.38,
              ],
              ["coalesce", ["get", "alpha"], 1],
            ],
          };
        },
      },
      {
        suffix: "core",
        type: "circle",
        paint: (isDark, params) => {
          const o = params?.nuclearOpacity ?? 0.9;
          const s = params?.nuclearScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              5, ["*", 3 * s, 1],
              12, ["*", 5.5 * s, 1],
            ],
            "circle-color": [
              "match", ["get", "level"],
              "normal", "#22c55e",
              "watch", "#facc15",
              "warning", "#f97316",
              "alarm", "#ef4444",
              "stale", "#6b7280",
              "#6b7280",
            ],
            "circle-opacity": [
              "*", o, ["coalesce", ["get", "alpha"], 1],
            ],
            "circle-stroke-width": [
              "match", ["get", "level"],
              "stale", 1.5,
              0.8,
            ],
            "circle-stroke-color": [
              "match", ["get", "level"],
              "stale", isDark ? "#9ca3af" : "#4b5563",
              isDark ? "#3B82F6" : "#ffffff",
            ],
          };
        },
      },
    ],
  },

  // ── 急診壅塞 er_hospital（59 家）──
  // 顏色由 properties.level（loader 依 wait_general_cnt 預算 smooth/light/congested/severe/nodata）決定。
  // 色值 = erCongestionTypes.ts 的 ER_LEVEL_COLORS（inline 對齊 nuclear 風格）。
  // wait_icu_cnt>0（has_icu=1）→ 白色 circle-stroke ring（不改 fill 主色）。
  {
    id: "erHospital",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "er-hospital",
    dynamicData: true,
    rebuildOnParamChange: ["erHospitalOpacity"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, params) => {
          const o = params?.erHospitalOpacity ?? 0.85;
          const scale = params?.erHospitalScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              5, 6 * scale, 12, 11 * scale,
            ],
            // stale=1（超過 90 分鐘沒有新觀測）→ 灰色空心，不用壅塞色，避免舊資料看起來像現況
            "circle-color": ["case", ["==", ["get", "stale"], 1], "#6b7280", [
              "match", ["get", "level"],
              "smooth", "#22c55e",
              "light", "#facc15",
              "congested", "#f97316",
              "severe", "#ef4444",
              "nodata", "#6b7280",
              "#6b7280",
            ]],
            "circle-opacity": ["case", ["==", ["get", "stale"], 1], o * 0.12, o],
            "circle-stroke-width": ["case", ["==", ["get", "stale"], 1], 1.5, [
              "match", ["get", "has_icu"], 1, 2.2, 0.8,
            ]],
            "circle-stroke-color": ["case", ["==", ["get", "stale"], 1], isDark ? "#9ca3af" : "#4b5563", [
              "match", ["get", "has_icu"],
              1, "#ffffff",
              isDark ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.3)",
            ]],
          };
        },
      },
    ],
  },

  // ── 📚 北市圖即時座位 librarySeats（6 分館聚合，當下快照）──
  // 顏色由 properties.free_ratio（空位率 0=滿→1=全空）interpolate；
  // all_closed=1（全區休館）→ 灰。資料由 useLibrarySeatsLayer 從
  // get_tpml_seat_current() branch 聚合後 setData（6 點 → 半徑固定偏大 + 白描邊）。
  {
    id: "librarySeats",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "library-seats",
    dynamicData: true,
    rebuildOnParamChange: ["librarySeatsOpacity"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const o = params?.librarySeatsOpacity ?? 0.9;
          const scale = params?.librarySeatsScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 8 * scale, 12, 14 * scale,
            ],
            "circle-color": [
              "case",
              ["==", ["get", "all_closed"], 1], "#6b7280",
              [
                "interpolate", ["linear"], ["get", "free_ratio"],
                0, "#ef4444",
                0.5, "#f59e0b",
                1, "#22c55e",
              ],
            ],
            "circle-opacity": o,
            "circle-stroke-width": 1.6,
            "circle-stroke-color": "#ffffff",
          };
        },
      },
    ],
  },

  // ── 🅿️ 停車 路邊 parkingOnstreet（hybrid v1 當下快照）──
  // 一個 source 依 geometry-type 拆兩 render 層：
  //   fill（台北 Polygon）→ availability_rate=null → 中性藍灰依 total_spaces 表容量
  //   circle（新北/台中 Point）→ availability_rate 空位率染色（綠=空位多 / 紅=滿）
  // 資料由 useParkingLayer 從 get_parking_segments_current() setData。
  {
    id: "parkingOnstreet",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "parking-onstreet",
    dynamicData: true,
    layers: [
      {
        suffix: "fill",
        type: "fill",
        filter: ["==", ["geometry-type"], "Polygon"],
        paint: (_isDark, params) => {
          const o = params?.parkingOnstreetOpacity ?? 0.8;
          return {
            "fill-color": neutralCapacityColorExpr() as unknown as string,
            "fill-opacity": o,
          };
        },
      },
      {
        // F-2：分級面外框＝1px 底圖色細縫（取代原本面圖層內建的固定 1px 外框）
        suffix: "outline",
        type: "line",
        filter: ["==", ["geometry-type"], "Polygon"],
        paint: (isDark) => ({
          "line-color": mapSeamColor(isDark),
          "line-width": GRADED_SEAM.width,
          "line-opacity": GRADED_SEAM.opacity[isDark ? "dark" : "light"],
        }),
      },
      {
        suffix: "circle",
        type: "circle",
        filter: ["==", ["geometry-type"], "Point"],
        paint: (isDark, params) => {
          const o = params?.parkingOnstreetOpacity ?? 0.8;
          const scale = params?.parkingOnstreetScale ?? 1;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, 3 * scale, 14, 7 * scale],
            "circle-color": availabilityColorExpr() as unknown as string,
            "circle-opacity": o,
            "circle-stroke-width": 0.8,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.7)",
          };
        },
      },
    ],
  },

  // ── 🅿️ 停車 場外 parkingOffstreet（hybrid v1 當下快照）──
  // circle 空位率染色（綠→紅）+ circle-radius 隨 total_spaces（大場大圓）
  // + circle-stroke-color 依 source_category（city / tourism / freeway_service_area）分類。
  // 資料由 useParkingLayer 從 get_parking_lots_current() setData。
  {
    id: "parkingOffstreet",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "parking-offstreet",
    dynamicData: true,
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const o = params?.parkingOffstreetOpacity ?? 0.8;
          const scale = params?.parkingOffstreetScale ?? 1;
          // 半徑隨 total_spaces（log 尺標，兩端 clamp）：小場小圓、大場大圓
          const radius = (zoom6: number, zoom13: number) => [
            "interpolate", ["linear"],
            ["log10", ["max", ["to-number", ["get", "total_spaces"], 1], 1]],
            Math.log10(5), zoom6,
            Math.log10(1000), zoom13,
          ];
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, radius(3 * scale, 8 * scale),
              13, radius(6 * scale, 18 * scale),
            ],
            "circle-color": availabilityColorExpr() as unknown as string,
            "circle-opacity": o,
            "circle-stroke-width": 1.4,
            "circle-stroke-color": sourceCategoryRingExpr() as unknown as string,
          };
        },
      },
    ],
  },

  // ══════════════════════════════════════════════════════════════════
  //  Phase 8 SSOT — 6-layer facilities 重構
  //  marker 大小用 log scale 連續映射（0.5MW ~ 6GW）；color 按 fuel_type
  // ══════════════════════════════════════════════════════════════════

  // ── L1 主要電廠（運轉中）209 ──
  {
    id: "facPrimary",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "energy-fac-primary",
    dynamicData: true,
    rebuildOnParamChange: ["facPrimaryOpacity", "facPrimaryScale", "facPrimaryRtScale", "facPrimaryNoRtScale"],
    layers: [
      {
        suffix: "halo",
        type: "circle",
        paint: (_isDark, params) => {
          const o = params?.facPrimaryOpacity ?? 0.95;
          const s = params?.facPrimaryScale ?? 1;
          const rtScale = params?.facPrimaryRtScale ?? 1.0;
          const noRtScale = params?.facPrimaryNoRtScale ?? 0.3;
          const haloRadius = (factor: number, zoom6: number, zoom12: number) => [
            "*", factor * s,
            ["case", ["==", ["get", "has_realtime"], true], rtScale, noRtScale],
            ["interpolate", ["linear"], ["log10", ["max", ["coalesce", ["get", "total_capacity_mw"], 0.5], 0.5]],
              Math.log10(0.5), zoom6, Math.log10(6000), zoom12],
          ];
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6,  haloRadius(1.6, 3, 18),
              12, haloRadius(2.0, 6, 40),
            ],
            "circle-blur": 0.85,
            "circle-color": "#ffffff",
            "circle-opacity": o * 0.45,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, params) => {
          const o = params?.facPrimaryOpacity ?? 0.95;
          const s = params?.facPrimaryScale ?? 1;
          const rtScale = params?.facPrimaryRtScale ?? 1.0;
          const noRtScale = params?.facPrimaryNoRtScale ?? 0.3;
          // rtScale slider 控制「有即時出力」廠（台電 14 大廠 + 廠級匯總）
          // noRtScale slider 控制「無即時出力」廠（~180 個小廠）
          const radius = (zoom6: number, zoom12: number) => [
            "*", s,
            ["case", ["==", ["get", "has_realtime"], true], rtScale, noRtScale],
            ["interpolate", ["linear"], ["log10", ["max", ["coalesce", ["get", "total_capacity_mw"], 0.5], 0.5]],
              Math.log10(0.5), zoom6, Math.log10(6000), zoom12],
          ];
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6,  radius(2, 14),
              12, radius(5, 32),
            ],
            "circle-color": ["coalesce", ["get", "color"], FACILITY_STATUS_PAINT_COLORS.fallback],
            "circle-opacity": o,
            "circle-stroke-width": [
              "case", ["==", ["get", "has_realtime"], true], 1.4, 1,
            ],
            "circle-stroke-color": [
              "case", ["==", ["get", "has_realtime"], true],
              "#ffffff",                            // 大廠（即時）一律白邊
              isDark ? "#0f172a" : "#ffffff",       // 其他廠維持原色
            ],
          };
        },
      },
    ],
  },

  // ── L2 離岸風電場址 polygon 8 ──
  {
    id: "facOffshore",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "energy-fac-offshore",
    dynamicData: true,
    rebuildOnParamChange: ["facOffshoreOpacity"],
    layers: [
      {
        suffix: "fill",
        type: "fill",
        paint: (_isDark, params) => {
          const o = params?.facOffshoreOpacity ?? 0.45;
          return {
            "fill-color": [
              "match", ["get", "status"],
              "operating", "#1F4373",
              "construction", "#2F5A99",
              "pre-construction", "#3C92A6",
              "announced", "#7AAEC0",
              "#475569",
            ],
            "fill-opacity": o * 0.35,
          };
        },
      },
      {
        suffix: "line",
        type: "line",
        paint: (_isDark, params) => {
          const o = params?.facOffshoreOpacity ?? 0.45;
          return {
            "line-color": [
              "match", ["get", "status"],
              "operating", "#3C92A6",
              "construction", "#7AAEC0",
              "pre-construction", "#7AAEC0",
              "announced", "#A8C5D0",
              "#A8C5D0",
            ],
            "line-width": 1.4,
            "line-opacity": o * 0.95,
            "line-dasharray": [
              "match", ["get", "status"],
              "operating",        ["literal", [1]],
              "construction",     ["literal", [3, 2]],
              "pre-construction", ["literal", [2, 2]],
              "announced",        ["literal", [1, 3]],
              ["literal", [2, 2]],
            ],
          };
        },
      },
    ],
  },

  // ── L3 規劃 / 未來電廠 35（半透明 + 虛線邊框）──
  {
    id: "facPlanned",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "energy-fac-planned",
    dynamicData: true,
    rebuildOnParamChange: ["facPlannedOpacity", "facPlannedScale"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const o = params?.facPlannedOpacity ?? 0.7;
          const s = params?.facPlannedScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, ["*", s, ["interpolate", ["linear"], ["log10", ["max", ["coalesce", ["get", "total_capacity_mw"], 0.5], 0.5]],
                Math.log10(0.5), 2, Math.log10(6000), 12]],
              12, ["*", s, ["interpolate", ["linear"], ["log10", ["max", ["coalesce", ["get", "total_capacity_mw"], 0.5], 0.5]],
                Math.log10(0.5), 4, Math.log10(6000), 26]],
            ],
            "circle-color": ["coalesce", ["get", "color"], FACILITY_STATUS_PAINT_COLORS.fallback],
            "circle-opacity": [
              "*", o,
              ["match", ["get", "status"],
                "construction", 0.85,
                "pre-construction", 0.55,
                "announced", 0.35,
                0.6],
            ],
            "circle-stroke-width": 1.2,
            "circle-stroke-color": [
              "match", ["get", "status"],
              "construction", FACILITY_STATUS_PAINT_COLORS.construction,        // 霓虹電光黃
              "pre-construction", FACILITY_STATUS_PAINT_COLORS.preConstruction,    // 霓虹電光藍
              "announced", FACILITY_STATUS_PAINT_COLORS.announced,           // 霓虹淡紫藍
              FACILITY_STATUS_PAINT_COLORS.announced,
            ],
            // 注意：mapbox-gl 不支援 circle stroke dasharray
          };
        },
      },
    ],
  },

  // ── L4 歷史（退役 / 擱置）15 ──
  {
    id: "facHistorical",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "energy-fac-historical",
    dynamicData: true,
    rebuildOnParamChange: ["facHistoricalOpacity", "facHistoricalScale"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const o = params?.facHistoricalOpacity ?? 0.5;
          const s = params?.facHistoricalScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, ["*", s, ["interpolate", ["linear"], ["log10", ["max", ["coalesce", ["get", "total_capacity_mw"], 0.5], 0.5]],
                Math.log10(0.5), 2, Math.log10(6000), 11]],
              12, ["*", s, ["interpolate", ["linear"], ["log10", ["max", ["coalesce", ["get", "total_capacity_mw"], 0.5], 0.5]],
                Math.log10(0.5), 4, Math.log10(6000), 22]],
            ],
            "circle-color": FACILITY_STATUS_PAINT_COLORS.historical,
            "circle-opacity": [
              "*", o,
              ["match", ["get", "status"],
                "mothballed", 0.55,
                "shelved", 0.35,
                "retired", 0.30,
                0.4],
            ],
            "circle-stroke-width": 1,
            "circle-stroke-color": FACILITY_STATUS_PAINT_COLORS.historicalStroke,
          };
        },
      },
    ],
  },

  // ── L5 次要 341（小型 / 分散）──
  {
    id: "facSecondary",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "energy-fac-secondary",
    dynamicData: true,
    rebuildOnParamChange: ["facSecondaryOpacity", "facSecondaryScale"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, params) => {
          const o = params?.facSecondaryOpacity ?? 0.85;
          const s = params?.facSecondaryScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, ["*", s, ["interpolate", ["linear"], ["log10", ["max", ["coalesce", ["get", "total_capacity_mw"], 0.5], 0.5]],
                Math.log10(0.5), 1.5, Math.log10(100), 6]],
              12, ["*", s, ["interpolate", ["linear"], ["log10", ["max", ["coalesce", ["get", "total_capacity_mw"], 0.5], 0.5]],
                Math.log10(0.5), 3, Math.log10(100), 12]],
            ],
            "circle-color": ["coalesce", ["get", "color"], FACILITY_STATUS_PAINT_COLORS.fallback],
            "circle-opacity": o * 0.9,
            "circle-stroke-width": 0.6,
            "circle-stroke-color": isDark ? "#0f172a" : "#ffffff",
          };
        },
      },
    ],
  },

  // ── L6 OSM 補充（無名單機）1,215 ──
  {
    id: "facOsmSupplement",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "energy-fac-osm-supplement",
    dynamicData: true,
    rebuildOnParamChange: ["facOsmSupplementOpacity", "facOsmSupplementScale"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, params) => {
          const o = params?.facOsmSupplementOpacity ?? 0.8;
          const s = params?.facOsmSupplementScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, ["*", s, 1.5],
              12, ["*", s, 3.5],
              15, ["*", s, 5.5],
            ],
            "circle-color": ["coalesce", ["get", "color"], FACILITY_STATUS_PAINT_COLORS.fallback],
            "circle-opacity": o * 0.75,
            "circle-stroke-width": 0.4,
            "circle-stroke-color": isDark ? "#1f2937" : "#e5e7eb",
          };
        },
      },
    ],
  },

  // ══════════════════════════════════════════════════════════════════
  //  化石燃料 14 layer（Phase B — public.get_fossil_fuel_layers()）
  //  資料源：useFossilFuelLayers + fossilFuelLoader（單次 RPC + group by layer）
  //  point: circle (5 加油站 + 2 LPG + 1 LNG + 1 煤炭)
  //  line:  line   (天然氣 / 油氣管線)
  //  fill:  fill + line outline (煉油 / 儲槽 / 火力 polygon)
  // ══════════════════════════════════════════════════════════════════

  // ── 加油站（中油 主要）──
  {
    id: "gasStationCpc",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "fossil-gas-station-cpc",
    dynamicData: true,
    rebuildOnParamChange: ["gasStationCpcOpacity", "gasStationCpcScale"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const o = params?.gasStationCpcOpacity ?? 0.8;
          const s = params?.gasStationCpcScale ?? 1.7;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              8, ["*", s, 1.4],
              12, ["*", s, 3.5],
              15, ["*", s, 6],
            ],
            "circle-color": FOSSIL_PAINT_COLORS.gasStationCpc,
            "circle-opacity": o,
            "circle-stroke-width": 0.3,
            "circle-stroke-color": "#ffffff",
          };
        },
      },
    ],
  },

  // ── 加油站（台塑系）──
  {
    id: "gasStationFpcc",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "fossil-gas-station-fpcc",
    dynamicData: true,
    rebuildOnParamChange: ["gasStationFpccOpacity", "gasStationFpccScale"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const o = params?.gasStationFpccOpacity ?? 0.85;
          const s = params?.gasStationFpccScale ?? 1.7;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              8, ["*", s, 1.4],
              12, ["*", s, 3.5],
              15, ["*", s, 6],
            ],
            "circle-color": FOSSIL_PAINT_COLORS.gasStationFpcc,
            "circle-opacity": o,
            "circle-stroke-width": 0.3,
            "circle-stroke-color": "#ffffff",
          };
        },
      },
    ],
  },

  // ── 加油站（台糖）──
  {
    id: "gasStationTaisugar",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "fossil-gas-station-taisugar",
    dynamicData: true,
    rebuildOnParamChange: ["gasStationTaisugarOpacity", "gasStationTaisugarScale"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const o = params?.gasStationTaisugarOpacity ?? 0.85;
          const s = params?.gasStationTaisugarScale ?? 1.7;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              8, ["*", s, 1.4],
              12, ["*", s, 3.5],
              15, ["*", s, 6],
            ],
            "circle-color": FOSSIL_PAINT_COLORS.gasStationTaisugar,
            "circle-opacity": o,
            "circle-stroke-width": 0.3,
            "circle-stroke-color": "#ffffff",
          };
        },
      },
    ],
  },

  // ── 加油站（其他 / 私營）──
  {
    id: "gasStationOther",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "fossil-gas-station-other",
    dynamicData: true,
    rebuildOnParamChange: ["gasStationOtherOpacity", "gasStationOtherScale"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const o = params?.gasStationOtherOpacity ?? 0.7;
          const s = params?.gasStationOtherScale ?? 2.2;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              8, ["*", s, 1.2],
              12, ["*", s, 3],
              15, ["*", s, 5],
            ],
            "circle-color": FOSSIL_PAINT_COLORS.gasStationOther,
            "circle-opacity": o,
            "circle-stroke-width": 0.3,
            "circle-stroke-color": "#ffffff",
          };
        },
      },
    ],
  },

  // ── 加油站 SSOT Canonical（全品牌合併） ──
  {
    id: "gasStationCanonical",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "fossil-gas-station-canonical",
    dynamicData: true,
    rebuildOnParamChange: ["gasStationCanonicalOpacity", "gasStationCanonicalScale"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (_isDark, params) => {
          const o = params?.gasStationCanonicalOpacity ?? 0.8;
          const s = params?.gasStationCanonicalScale ?? 1.7;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              8, ["*", s, 1.6],
              12, ["*", s, 4],
              15, ["*", s, 7],
            ],
            "circle-color": FOSSIL_PAINT_COLORS.gasStationCanonical,
            "circle-opacity": o,
            "circle-stroke-width": 0.3,
            "circle-stroke-color": "#ffffff",
          };
        },
      },
    ],
  },

  // ── LPG 分裝 / 儲存場 ──
  {
    id: "lpgSubpackaging",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "fossil-lpg-subpackaging",
    dynamicData: true,
    rebuildOnParamChange: ["lpgSubpackagingOpacity", "lpgSubpackagingScale"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, params) => {
          const o = params?.lpgSubpackagingOpacity ?? 0.85;
          const s = params?.lpgSubpackagingScale ?? 1.1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, ["*", s, 2],
              12, ["*", s, 5],
              15, ["*", s, 8],
            ],
            "circle-color": FOSSIL_PAINT_COLORS.lpgSubpackaging,
            "circle-opacity": o,
            "circle-stroke-width": 0.8,
            "circle-stroke-color": isDark ? "#0f172a" : "#ffffff",
          };
        },
      },
    ],
  },

  // ── LPG 加氣站 / 瓦斯行 ──
  {
    id: "lpgRetailers",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "fossil-lpg-retailers",
    dynamicData: true,
    rebuildOnParamChange: ["lpgRetailersOpacity", "lpgRetailersScale"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, params) => {
          const o = params?.lpgRetailersOpacity ?? 0.8;
          const s = params?.lpgRetailersScale ?? 1.3;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              8, ["*", s, 1.2],
              12, ["*", s, 3],
              15, ["*", s, 5],
            ],
            "circle-color": FOSSIL_PAINT_COLORS.lpgRetailers,
            "circle-opacity": o,
            "circle-stroke-width": 0.5,
            "circle-stroke-color": isDark ? "#1f2937" : "#ffffff",
          };
        },
      },
    ],
  },

  // ── LNG 接收站 ──
  {
    id: "lngTerminal",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "fossil-lng-terminal",
    dynamicData: true,
    rebuildOnParamChange: ["lngTerminalOpacity", "lngTerminalScale"],
    layers: [
      {
        suffix: "halo",
        type: "circle",
        paint: (_isDark, params) => {
          const o = params?.lngTerminalOpacity ?? 0.95;
          const s = params?.lngTerminalScale ?? 1.6;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, ["*", s, 6],
              12, ["*", s, 16],
            ],
            "circle-blur": 0.7,
            "circle-color": FOSSIL_PAINT_COLORS.lngTerminal,
            "circle-opacity": o * 0.35,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, params) => {
          const o = params?.lngTerminalOpacity ?? 0.95;
          const s = params?.lngTerminalScale ?? 1.6;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, ["*", s, 3],
              12, ["*", s, 8],
            ],
            "circle-color": FOSSIL_PAINT_COLORS.lngTerminal,
            "circle-opacity": o,
            "circle-stroke-width": 1.2,
            "circle-stroke-color": isDark ? "#0f172a" : "#ffffff",
          };
        },
      },
    ],
  },

  // ── 天然氣主幹線（LineString） ──
  {
    id: "pipelineGas",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "fossil-pipeline-gas",
    dynamicData: true,
    rebuildOnParamChange: ["pipelineGasOpacity", "pipelineGasWidth"],
    layers: [
      {
        suffix: "line",
        type: "line",
        paint: (_isDark, params) => {
          const o = params?.pipelineGasOpacity ?? 0.8;
          const w = params?.pipelineGasWidth ?? 2.0;
          return {
            "line-color": FOSSIL_PAINT_COLORS.pipelineGas,
            "line-width": w,
            "line-opacity": o,
          };
        },
      },
    ],
  },

  // ── 油氣管線（OSM LineString） ──
  {
    id: "pipelineOilGas",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "fossil-pipeline-oilgas",
    dynamicData: true,
    rebuildOnParamChange: ["pipelineOilGasOpacity", "pipelineOilGasWidth"],
    layers: [
      {
        suffix: "line",
        type: "line",
        paint: (_isDark, params) => {
          const o = params?.pipelineOilGasOpacity ?? 0.7;
          const w = params?.pipelineOilGasWidth ?? 1.5;
          return {
            "line-color": FOSSIL_PAINT_COLORS.pipelineOilGas,
            "line-width": w,
            "line-opacity": o,
            "line-dasharray": [2, 2],
          };
        },
      },
    ],
  },

  // ── 煉油 / 化工廠 polygon + halo ──
  {
    id: "industrialRefinery",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "fossil-industrial-refinery",
    dynamicData: true,
    rebuildOnParamChange: ["industrialRefineryOpacity", "industrialRefineryOutline"],
    layers: [
      {
        suffix: "halo",
        type: "circle",
        filter: ["==", ["geometry-type"], "Point"],
        paint: (_isDark, params) => {
          const o = params?.industrialRefineryOpacity ?? 0.55;
          const scale = params?.industrialRefineryScale ?? 1;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 6 * scale, 10, 18 * scale, 14, 36 * scale],
            "circle-blur": 0.8,
            "circle-color": FOSSIL_PAINT_COLORS.industrialRefinery,
            "circle-opacity": o * 0.5,
          };
        },
      },
      {
        suffix: "halo-core",
        type: "circle",
        filter: ["==", ["geometry-type"], "Point"],
        paint: (_isDark, params) => {
          const o = params?.industrialRefineryOpacity ?? 0.55;
          const scale = params?.industrialRefineryScale ?? 1;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 2 * scale, 10, 5 * scale, 14, 9 * scale],
            "circle-color": FOSSIL_PAINT_COLORS.industrialRefinery,
            "circle-opacity": o,
          };
        },
      },
      {
        suffix: "fill",
        type: "fill",
        filter: ["==", ["geometry-type"], "Polygon"],
        paint: (_isDark, params) => {
          const o = params?.industrialRefineryOpacity ?? 0.55;
          return {
            "fill-color": FOSSIL_PAINT_COLORS.industrialRefinery,
            "fill-opacity": o * 0.5,
          };
        },
      },
      {
        suffix: "outline",
        type: "line",
        filter: ["==", ["geometry-type"], "Polygon"],
        paint: (_isDark, params) => {
          const o = params?.industrialRefineryOpacity ?? 0.55;
          const show = (params?.industrialRefineryOutline ?? 1) > 0;
          return {
            "line-color": FOSSIL_PAINT_COLORS.industrialRefinery,
            "line-width": show ? 1 : 0,
            "line-opacity": show ? o : 0,
          };
        },
      },
    ],
  },

  // ── 油氣儲槽 polygon + halo ──
  {
    id: "industrialStorageTank",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "fossil-industrial-storage-tank",
    dynamicData: true,
    rebuildOnParamChange: ["industrialStorageTankOpacity", "industrialStorageTankOutline"],
    layers: [
      {
        suffix: "halo",
        type: "circle",
        filter: ["==", ["geometry-type"], "Point"],
        paint: (_isDark, params) => {
          const o = params?.industrialStorageTankOpacity ?? 0.55;
          const scale = params?.industrialStorageTankScale ?? 1;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 5 * scale, 10, 14 * scale, 14, 28 * scale],
            "circle-blur": 0.8,
            "circle-color": FOSSIL_PAINT_COLORS.industrialStorageTank,
            "circle-opacity": o * 0.5,
          };
        },
      },
      {
        suffix: "halo-core",
        type: "circle",
        filter: ["==", ["geometry-type"], "Point"],
        paint: (_isDark, params) => {
          const o = params?.industrialStorageTankOpacity ?? 0.55;
          const scale = params?.industrialStorageTankScale ?? 1;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 1.5 * scale, 10, 4 * scale, 14, 7 * scale],
            "circle-color": FOSSIL_PAINT_COLORS.industrialStorageTank,
            "circle-opacity": o,
          };
        },
      },
      {
        suffix: "fill",
        type: "fill",
        filter: ["==", ["geometry-type"], "Polygon"],
        paint: (_isDark, params) => {
          const o = params?.industrialStorageTankOpacity ?? 0.55;
          return {
            "fill-color": FOSSIL_PAINT_COLORS.industrialStorageTank,
            "fill-opacity": o * 0.5,
          };
        },
      },
      {
        suffix: "outline",
        type: "line",
        filter: ["==", ["geometry-type"], "Polygon"],
        paint: (_isDark, params) => {
          const o = params?.industrialStorageTankOpacity ?? 0.55;
          const show = (params?.industrialStorageTankOutline ?? 1) > 0;
          return {
            "line-color": FOSSIL_PAINT_COLORS.industrialStorageTank,
            "line-width": show ? 2 : 0,
            "line-opacity": show ? o : 0,
          };
        },
      },
    ],
  },

  // ── 火力廠 polygon + halo ──
  {
    id: "industrialPowerPlant",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "fossil-industrial-power-plant",
    dynamicData: true,
    rebuildOnParamChange: ["industrialPowerPlantOpacity", "industrialPowerPlantOutline"],
    layers: [
      {
        suffix: "halo",
        type: "circle",
        filter: ["==", ["geometry-type"], "Point"],
        paint: (_isDark, params) => {
          const o = params?.industrialPowerPlantOpacity ?? 0.5;
          const scale = params?.industrialPowerPlantScale ?? 1;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 7 * scale, 10, 20 * scale, 14, 40 * scale],
            "circle-blur": 0.8,
            "circle-color": FOSSIL_PAINT_COLORS.industrialPowerPlant,
            "circle-opacity": o * 0.55,
          };
        },
      },
      {
        suffix: "halo-core",
        type: "circle",
        filter: ["==", ["geometry-type"], "Point"],
        paint: (_isDark, params) => {
          const o = params?.industrialPowerPlantOpacity ?? 0.5;
          const scale = params?.industrialPowerPlantScale ?? 1;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 2.5 * scale, 10, 6 * scale, 14, 10 * scale],
            "circle-color": FOSSIL_PAINT_COLORS.industrialPowerPlant,
            "circle-opacity": o,
          };
        },
      },
      {
        suffix: "fill",
        type: "fill",
        filter: ["==", ["geometry-type"], "Polygon"],
        paint: (_isDark, params) => {
          const o = params?.industrialPowerPlantOpacity ?? 0.5;
          return {
            "fill-color": FOSSIL_PAINT_COLORS.industrialPowerPlant,
            "fill-opacity": o * 0.5,
          };
        },
      },
      {
        suffix: "outline",
        type: "line",
        filter: ["==", ["geometry-type"], "Polygon"],
        paint: (_isDark, params) => {
          const o = params?.industrialPowerPlantOpacity ?? 0.5;
          const show = (params?.industrialPowerPlantOutline ?? 1) > 0;
          return {
            "line-color": FOSSIL_PAINT_COLORS.industrialPowerPlant,
            "line-width": show ? 1 : 0,
            "line-opacity": show ? o : 0,
          };
        },
      },
    ],
  },

  // ── 煤炭碼頭 ──
  {
    id: "coalTerminal",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "fossil-coal-terminal",
    dynamicData: true,
    rebuildOnParamChange: ["coalTerminalOpacity", "coalTerminalScale"],
    layers: [
      {
        suffix: "halo",
        type: "circle",
        paint: (_isDark, params) => {
          const o = params?.coalTerminalOpacity ?? 0.95;
          const s = params?.coalTerminalScale ?? 1.4;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, ["*", s, 5],
              12, ["*", s, 13],
            ],
            "circle-blur": 0.7,
            "circle-color": FOSSIL_PAINT_COLORS.coalTerminal,
            "circle-opacity": o * 0.35,
          };
        },
      },
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, params) => {
          const o = params?.coalTerminalOpacity ?? 0.95;
          const s = params?.coalTerminalScale ?? 1.4;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, ["*", s, 3],
              12, ["*", s, 7],
            ],
            "circle-color": FOSSIL_PAINT_COLORS.coalTerminal,
            "circle-opacity": o,
            "circle-stroke-width": 1.2,
            "circle-stroke-color": isDark ? "#fafafa" : "#ffffff",
          };
        },
      },
    ],
  },

  // ══════════════════════════════════════════════════════════════════
  //  雲林 POC 覆蓋分析（multi-source dijkstra nearest distance）— 5 個 toggle
  //  資料源：PMTiles 在 public/coverage/taiwan_*_nearest.pmtiles
  //  視覺：每條 OSM drive edge 染「到最近加油站/EV 站」距離 5 級色階
  //  仿 fire isochrone PMTiles 模式（factory 不需要 — 走 overlayRegistry pmtiles 設定）
  // ══════════════════════════════════════════════════════════════════

  ...gasCoverageOverlay({
    id: "gasCoverageAll",
    sourceId: "coverage-gas-all",
    pmtilesUrl: "./coverage/taiwan_all_gas_nearest.pmtiles",
    sourceLayer: "coverage_all_gas",
    opacityKey: "gasCoverageAllOpacity",
    widthKey: "gasCoverageAllLineWidth",
    palette: "gas",
  }),
  ...gasCoverageOverlay({
    id: "gasCoverageCpc",
    sourceId: "coverage-gas-cpc",
    pmtilesUrl: "./coverage/taiwan_cpc_nearest.pmtiles",
    sourceLayer: "coverage_cpc",
    opacityKey: "gasCoverageCpcOpacity",
    widthKey: "gasCoverageCpcLineWidth",
    palette: "gas",
  }),
  ...gasCoverageOverlay({
    id: "gasCoverageFpcc",
    sourceId: "coverage-gas-fpcc",
    pmtilesUrl: "./coverage/taiwan_fpcc_nearest.pmtiles",
    sourceLayer: "coverage_fpcc",
    opacityKey: "gasCoverageFpccOpacity",
    widthKey: "gasCoverageFpccLineWidth",
    palette: "gas",
  }),
  ...gasCoverageOverlay({
    id: "gasCoverageTaisugar",
    sourceId: "coverage-gas-taisugar",
    pmtilesUrl: "./coverage/taiwan_taisugar_nearest.pmtiles",
    sourceLayer: "coverage_taisugar",
    opacityKey: "gasCoverageTaisugarOpacity",
    widthKey: "gasCoverageTaisugarLineWidth",
    palette: "gas",
  }),
  ...gasCoverageOverlay({
    id: "evIsland",
    sourceId: "coverage-ev-island",
    pmtilesUrl: "./coverage/taiwan_ev_nearest.pmtiles",
    sourceLayer: "coverage_ev",
    opacityKey: "evIslandOpacity",
    widthKey: "evIslandLineWidth",
    palette: "gas",
  }),

  // ── 房地產 REAL ESTATE（grid 走 PMTiles；point 改走 WebGL CustomLayer，見 useRealEstatePointsLayer） ──
  realEstateGridOverlay("realEstateRentalGrid", "rental", "rental"),
  realEstateGridOverlay("realEstateSaleGrid", "sale", "sale"),
  realEstateGridOverlay("realEstatePresaleGrid", "presale", "presale"),

  // ── BASE MAP（PMTiles 來自 taipei-gis-analytics SSOT，~406MB 走 S3/base_map → Volume）──
  //   行政邊界 3 層、海域界線 1 層、等高線 2 層（25k 精度 10m / dtm20 全臺）、OSM 可駕駛道路 1 層
  //   全部預設 OFF；attr 全保留供 popup（見 featureInfo/baseMapPanels.tsx）
  {
    id: "countyBoundary",
    sourceUrl: "./base_map/county_boundary.pmtiles",
    sourceId: "base-county-boundary",
    pmtiles: { sourceLayer: "county_boundary", minzoom: 0, maxzoom: 14 },
    rebuildOnParamChange: ["line", "fill"],
    layers: [
      {
        suffix: "fill",
        type: "fill",
        minzoom: 4,
        paint: () => ({
          "fill-color": "#4b5563",
          "fill-opacity": 0,
        }),
      },
      {
        suffix: "line",
        type: "line",
        minzoom: 4,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (isDark, params) => {
          const w = params?.countyBoundaryWidth ?? 1;
          return {
            "line-color": BOUNDARY_GRAY[isDark ? "dark" : "light"],
            "line-width": ["interpolate", ["linear"], ["zoom"], 4, 0.8 * w, 8, 1.4 * w, 12, 2.4 * w],
            "line-opacity": params?.countyBoundaryOpacity ?? 0.85,
          };
        },
      },
    ],
  },
  {
    id: "townshipBoundary",
    sourceUrl: "./base_map/township_boundary.pmtiles",
    sourceId: "base-township-boundary",
    pmtiles: { sourceLayer: "township_boundary", minzoom: 6, maxzoom: 14 },
    rebuildOnParamChange: ["line", "fill"],
    layers: [
      {
        suffix: "fill",
        type: "fill",
        minzoom: 8,
        paint: () => ({
          "fill-color": "#6b7280",
          "fill-opacity": 0,
        }),
      },
      {
        suffix: "line",
        type: "line",
        minzoom: 8,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (isDark, params) => {
          const w = params?.townshipBoundaryWidth ?? 1;
          return {
            "line-color": BOUNDARY_GRAY[isDark ? "dark" : "light"],
            "line-width": ["interpolate", ["linear"], ["zoom"], 8, 0.5 * w, 11, 1.0 * w, 14, 1.8 * w],
            "line-opacity": params?.townshipBoundaryOpacity ?? 0.75,
          };
        },
      },
    ],
  },
  {
    id: "villageBoundary",
    sourceUrl: "./base_map/village_boundary.pmtiles",
    sourceId: "base-village-boundary",
    pmtiles: { sourceLayer: "village_boundary", minzoom: 8, maxzoom: 14 },
    rebuildOnParamChange: ["line", "fill"],
    layers: [
      {
        suffix: "fill",
        type: "fill",
        minzoom: 11,
        paint: () => ({
          "fill-color": "#9ca3af",
          "fill-opacity": 0,
        }),
      },
      {
        suffix: "line",
        type: "line",
        minzoom: 11,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (isDark, params) => {
          const w = params?.villageBoundaryWidth ?? 1;
          return {
            "line-color": BOUNDARY_GRAY[isDark ? "dark" : "light"],
            "line-width": ["interpolate", ["linear"], ["zoom"], 11, 0.4 * w, 14, 0.9 * w, 17, 1.6 * w],
            "line-opacity": params?.villageBoundaryOpacity ?? 0.65,
          };
        },
      },
    ],
  },
  // ── 領海界線（內政部 98 年公告，38 feature／4 類由 properties.layer 區分）──
  //   角色是**空間參考框架**（背景不是主體）：線寬細、預設 opacity 0.65（低於一般層 0.8）。
  //   三個 sub-layer 而非一個：`line-dasharray` **不支援 data-driven**，24 浬鄰接區
  //   要虛線就只能自成一層；基點是 Point 幾何，circle 也必須分層。
  //   陣列順序 = 疊放順序：實線 → 虛線 → 基點（點在最上，才點得到）。
  {
    id: "maritimeBoundary",
    sourceUrl: "./base_map/maritime_boundary.pmtiles",
    sourceId: "base-maritime-boundary",
    pmtiles: { sourceLayer: "maritime_boundary", minzoom: 0, maxzoom: 12 },
    rebuildOnParamChange: ["line", "line-24nm", "point"],
    layers: [
      {
        // 基線（實線橘）＋ 12 浬領海（實線紅）——法定「主權」界線，實線表達
        suffix: "line",
        type: "line",
        filter: ["in", ["get", "layer"], ["literal", MARITIME_SOLID_LINE_KINDS]],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (_isDark, params) => {
          const w = params?.maritimeBoundaryWidth ?? 1;
          return {
            "line-color": maritimeBoundaryColorExpr(MARITIME_SOLID_LINE_KINDS),
            "line-width": ["interpolate", ["linear"], ["zoom"], 4, 0.8 * w, 8, 1.2 * w, 12, 1.8 * w],
            "line-opacity": params?.maritimeBoundaryOpacity ?? 0.65,
          };
        },
      },
      {
        // 24 浬鄰接區（虛線紫）——只有「管制權」非主權，線型刻意與上面兩者不同
        suffix: "line-24nm",
        type: "line",
        filter: ["==", ["get", "layer"], "contiguous_zone_24nm"],
        layout: { "line-cap": "butt", "line-join": "round" },
        paint: (_isDark, params) => {
          const w = params?.maritimeBoundaryWidth ?? 1;
          return {
            "line-color": maritimeBoundaryColorExpr(["contiguous_zone_24nm"]),
            "line-width": ["interpolate", ["linear"], ["zoom"], 4, 0.8 * w, 8, 1.2 * w, 12, 1.8 * w],
            // dasharray 單位是「線寬倍數」→ 已隨 w 自動縮放，不需要再乘
            "line-dasharray": [4, 3],
            "line-opacity": params?.maritimeBoundaryOpacity ?? 0.65,
          };
        },
      },
      {
        // 26 個領海基點：z<5 幾乎全部重疊成一團，故 minzoom 5 才顯示
        suffix: "point",
        type: "circle",
        minzoom: 5,
        filter: ["==", ["get", "layer"], "basepoint"],
        paint: (isDark, params) => {
          const w = params?.maritimeBoundaryWidth ?? 1;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 1.6 * w, 8, 3 * w, 12, 5 * w],
            "circle-color": maritimeBoundaryColorExpr(["basepoint"]),
            "circle-opacity": params?.maritimeBoundaryOpacity ?? 0.65,
            "circle-stroke-color": isDark ? "#0d1117" : "#ffffff",
            "circle-stroke-width": 0.6,
            "circle-stroke-opacity": (params?.maritimeBoundaryOpacity ?? 0.65) * 0.8,
          };
        },
      },
    ],
  },
  // ── 等高線 25k（elevation_m；精度 10m，~21% 全臺覆蓋）──
  //   主等高線 100m 倍數加粗、500m 倍數更粗。欄名 elevation_m 與 dtm20 的 elev_m 不同。
  {
    id: "contour25k",
    sourceUrl: "./base_map/contour_25k.pmtiles",
    sourceId: "base-contour-25k",
    pmtiles: { sourceLayer: "contour_25k", minzoom: 8, maxzoom: 14 },
    rebuildOnParamChange: ["line"],
    layers: [
      {
        suffix: "line",
        type: "line",
        minzoom: 8,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (_isDark, params) => {
          const w = params?.contour25kWidth ?? 1;
          return {
            "line-color": "#8B4513",
            "line-width": [
              "*",
              w,
              ["case",
                ["==", ["%", ["coalesce", ["get", "elevation_m"], 0], 500], 0], 1.4,
                ["==", ["%", ["coalesce", ["get", "elevation_m"], 0], 100], 0], 0.9,
                0.4,
              ],
            ],
            "line-opacity": params?.contour25kOpacity ?? 0.7,
          };
        },
      },
    ],
  },
  // ── 等高線 DTM20（elev_m；精度 20m，全臺完整。欄名 elev_m 是 Shapefile 10 字限制縮寫）──
  {
    id: "contourDtm20",
    sourceUrl: "./base_map/contour_dtm20.pmtiles",
    sourceId: "base-contour-dtm20",
    pmtiles: { sourceLayer: "contour_dtm20", minzoom: 7, maxzoom: 14 },
    rebuildOnParamChange: ["line"],
    layers: [
      {
        suffix: "line",
        type: "line",
        minzoom: 9,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (_isDark, params) => {
          const w = params?.contourDtm20Width ?? 1;
          return {
            "line-color": "#a16207",
            "line-width": [
              "*",
              w,
              ["case",
                ["==", ["%", ["coalesce", ["get", "elev_m"], 0], 500], 0], 1.2,
                ["==", ["%", ["coalesce", ["get", "elev_m"], 0], 100], 0], 0.7,
                0.3,
              ],
            ],
            "line-opacity": params?.contourDtm20Opacity ?? 0.55,
          };
        },
      },
    ],
  },
  // ── OSM 快速道路（PMTiles 含 motorway+trunk，但前端只渲染 trunk＝真．快速道路）──
  //   國道（motorway）已由 highways layer 從 national_highway.pmtiles 渲染，
  //   兩者來源不同會視覺重疊 → 這裡 filter 掉 motorway，只留 trunk / trunk_link。
  {
    id: "osmExpressway",
    sourceUrl: "./base_map/osm_expressway.pmtiles",
    sourceId: "base-osm-expressway",
    pmtiles: { sourceLayer: "osm_expressway", minzoom: 5, maxzoom: 14 },
    rebuildOnParamChange: ["line"],
    layers: [
      {
        suffix: "line",
        type: "line",
        minzoom: 6,
        filter: ["in", ["get", "highway"], ["literal", ["trunk", "trunk_link"]]],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (_isDark, params) => {
          const w = params?.osmExpresswayWidth ?? 1;
          return {
            "line-color": "#FF8C00",
            "line-width": [
              "interpolate", ["linear"], ["zoom"],
              6, ["*", w, 0.8],
              10, ["*", w, 2.2],
              14, ["*", w, 4.5],
            ],
            "line-opacity": params?.osmExpresswayOpacity ?? 0.9,
          };
        },
      },
    ],
  },
  // ── OSM 可駕駛道路（55 萬 edges，highway 分級分色）──
  //   motorway 橘 / trunk 紅橙 / primary 黃 / secondary 灰 / tertiary 淺灰 / 其餘細淺灰
  {
    id: "osmRoadDrive",
    sourceUrl: "./base_map/osm_road_drive.pmtiles",
    sourceId: "base-osm-road",
    pmtiles: { sourceLayer: "osm_road_drive", minzoom: 6, maxzoom: 14 },
    rebuildOnParamChange: ["line"],
    layers: [
      {
        suffix: "line",
        type: "line",
        minzoom: 5,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (_isDark, params) => {
          const w = params?.osmRoadDriveWidth ?? 1;
          // z5 顯示開關（預設 0 = z<8 不顯示）— 給用戶看全台路網密度時主動開
          const z5Reveal = params?.osmRoadDriveZ5Reveal ?? 0;
          const baseOp = params?.osmRoadDriveOpacity ?? 0.85;
          // 依 highway 分色（catalog: motorway+link 6.9k / trunk 4.2k / primary 16k / secondary 13k / tertiary 37k / others）
          const colorExpr: unknown[] = [
            "match", ["get", "highway"],
            ["motorway", "motorway_link"], ROAD_DRIVE_PAINT_COLORS.motorway,
            ["trunk", "trunk_link"], ROAD_DRIVE_PAINT_COLORS.trunk,
            ["primary", "primary_link"], ROAD_DRIVE_PAINT_COLORS.primary,
            ["secondary", "secondary_link"], ROAD_DRIVE_PAINT_COLORS.secondary,
            ["tertiary", "tertiary_link"], ROAD_DRIVE_PAINT_COLORS.tertiary,
            ROAD_DRIVE_PAINT_COLORS.other,
          ];
          const widthExpr: unknown[] = [
            "interpolate", ["linear"], ["zoom"],
            10, ["*", w, ["match", ["get", "highway"],
              ["motorway", "motorway_link"], 1.4,
              ["trunk", "trunk_link"], 1.2,
              ["primary", "primary_link"], 1.0,
              ["secondary", "secondary_link"], 0.7,
              ["tertiary", "tertiary_link"], 0.5,
              0.25,
            ]],
            14, ["*", w, ["match", ["get", "highway"],
              ["motorway", "motorway_link"], 4.0,
              ["trunk", "trunk_link"], 3.2,
              ["primary", "primary_link"], 2.6,
              ["secondary", "secondary_link"], 1.8,
              ["tertiary", "tertiary_link"], 1.2,
              0.6,
            ]],
            17, ["*", w, ["match", ["get", "highway"],
              ["motorway", "motorway_link"], 8.0,
              ["trunk", "trunk_link"], 6.5,
              ["primary", "primary_link"], 5.2,
              ["secondary", "secondary_link"], 3.6,
              ["tertiary", "tertiary_link"], 2.4,
              1.2,
            ]],
          ];
          return {
            "line-color": colorExpr as any,
            "line-width": widthExpr as any,
            // z<8 用 z5Reveal 控制（0=隱形，1=baseOp）；z≥8 永遠用 baseOp
            "line-opacity": [
              "interpolate", ["linear"], ["zoom"],
              5, baseOp * z5Reveal,
              7.9, baseOp * z5Reveal,
              8, baseOp,
            ] as any,
          };
        },
      },
    ],
  },

  // ═══════════════════════════════════════════════════════════════
  // 警政司法民防 17 layer（資料來自 /police_justice/，扁平 dataset/ 子目錄）
  // 13 靜態 GeoJSON + 3 PMTiles + 1 動態 RPC
  // ═══════════════════════════════════════════════════════════════

  // ── 警政 4 layer ──
  {
    id: "policeStation",
    sourceUrl: "./police_justice/police_stations/police_stations_20260626.geojson",
    sourceId: "police-station",
    rebuildOnParamChange: ["policeStationOpacity", "policeStationScale"],
    // 按 facility_subtype 階層分大小＋顏色（顏色見 justiceTierColors.ts，C-5 類別色盤，2026-11-10）：
    //   headquarters (5)        → 最大（警政署）
    //   police_dept (27)        → 大（縣市警察局）
    //   precinct (163)          → 中（分局）
    //   substation (1,541)      → 小、藍（派出所，量最多）
    //   specialized (298)       → 中、朱紅（專業警隊：交通/刑事/保警）
    //   security / other (62)   → 最小
    layers: [{
      suffix: "circle", type: "circle",
      paint: (isDark, p) => {
        const s = p?.policeStationScale ?? 1;
        const op = p?.policeStationOpacity ?? 0.8;
        // 半徑用 (zoom × subtype tier) 二維插值：subtype 帶 baseRadius factor
        const radiusFactor: unknown[] = [
          "match", ["get", "facility_subtype"],
          "headquarters", 1.7,
          "police_dept", 1.4,
          "precinct", 1.15,
          "specialized", 1.0,
          "security", 0.75,
          "substation", 0.7,
          "other", 0.6,
          0.7,
        ];
        return {
          "circle-radius": [
            "interpolate", ["linear"], ["zoom"],
            6, ["*", s, ["*", 2, radiusFactor]],
            10, ["*", s, ["*", 4, radiusFactor]],
            14, ["*", s, ["*", 7, radiusFactor]],
          ] as unknown as number,
          // C-5 類別色盤（2026-11-10）：原本 4 階深淺藍在暗底看不到也分不開，改色相分明；派出所（量最多）維持藍
          "circle-color": [
            "match", ["get", "facility_subtype"],
            ...POLICE_TIER_COLOR_KEYS.flatMap(([value, index]) => [value, categoricalColor(index, isDark)]),
            "other", categoricalNeutral(isDark),
            categoricalNeutral(isDark),
          ] as unknown as string,
          "circle-stroke-color": "#fff",
          "circle-stroke-width": [
            "match", ["get", "facility_subtype"],
            "headquarters", 1.2,
            "police_dept", 1,
            "precinct", 0.8,
            0.5,
          ] as unknown as number,
          "circle-opacity": op,
        };
      },
    }],
  },
  {
    id: "womenChildWarning",
    sourceUrl: "./police_justice/women_child_warning/women_child_warning_20260626.geojson",
    sourceId: "women-child-warning",
    rebuildOnParamChange: ["womenChildWarningOpacity", "womenChildWarningScale"],
    layers: [{
      suffix: "circle", type: "circle",
      paint: (_isDark, p) => {
        const s = p?.womenChildWarningScale ?? 1;
        const op = p?.womenChildWarningOpacity ?? 0.9;
        return {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, 3 * s, 14, 7 * s] as unknown as number,
          "circle-color": "#ec4899",
          "circle-stroke-color": "#fff", "circle-stroke-width": 0.8,
          "circle-opacity": op,
        };
      },
    }],
  },
  {
    id: "speedCamera",
    sourceUrl: "./police_justice/speed_cameras/speed_cameras_20260824.geojson",
    sourceId: "speed-camera",
    rebuildOnParamChange: ["speedCameraOpacity", "speedCameraScale"],
    // 顏色按 subtype（4 類）：general 紅 / freeway 暗紅 / red_light 玫紅 / railway 黃
    // 大小按 limit_kph：限速越低=越嚴=圈越大（30km/h 學校區最醒目，110 國道最小）
    layers: [{
      suffix: "circle", type: "circle",
      paint: (_isDark, p) => {
        const s = p?.speedCameraScale ?? 1;
        const op = p?.speedCameraOpacity ?? 0.8;
        // limit_kph 字串轉數字後分級 factor
        const limitFactor: unknown[] = [
          "step", ["coalesce", ["to-number", ["get", "limit_kph"]], 60],
          1.5,   // < 30：學校區/巷弄
          30, 1.4,
          40, 1.2,
          50, 1.0,
          60, 0.9,
          70, 0.85,
          90, 0.75,
          100, 0.7,
        ];
        return {
          "circle-radius": [
            "interpolate", ["linear"], ["zoom"],
            8, ["*", s, ["*", 2, limitFactor]],
            12, ["*", s, ["*", 4, limitFactor]],
            16, ["*", s, ["*", 6, limitFactor]],
          ] as unknown as number,
          "circle-color": [
            "match", ["get", "facility_subtype"],
            "speed_camera_freeway", "#7f1d1d",
            "red_light_camera", "#fb7185",
            "railway_crossing_camera", "#facc15",
            "#dc2626",  // speed_camera_general
          ] as unknown as string,
          "circle-stroke-color": "#fff", "circle-stroke-width": 0.4,
          "circle-opacity": op,
        };
      },
    }],
  },
  {
    id: "twTaoyuanReportGrid",
    sourceUrl: TAOYUAN_REPORT_URL,
    sourceId: "tw-taoyuan-report-grid",
    attribution: "桃園市政府警察局 民眾檢舉交通違規（250 m 格網，本站衍生）· 政府資料開放授權條款第1版",
    rebuildOnParamChange: ["fill", "outline"],
    // 遮蔽格（<5 件或地點過度集中）＝無資料，畫淡灰、不當 0；有值才依 5 級上色。
    layers: [
      { suffix: "fill", type: "fill", paint: (_dark, p) => ({
        "fill-color": taoyuanReportColor(p?.twTaoyuanReportGridYearIdx, p?.twTaoyuanReportGridCategoryIdx) as unknown as string,
        "fill-opacity": taoyuanReportFillOpacity(p?.twTaoyuanReportGridYearIdx, p?.twTaoyuanReportGridCategoryIdx, p?.twTaoyuanReportGridOpacity ?? 0.8) as unknown as number,
      }) },
      { suffix: "outline", type: "line", minzoom: 12, paint: (dark, p) => ({
        "line-color": dark ? "#e2e8f0" : "#475569",
        "line-width": 0.4,
        "line-opacity": taoyuanReportProperty(p?.twTaoyuanReportGridYearIdx, p?.twTaoyuanReportGridCategoryIdx) ? Math.min(1, (p?.twTaoyuanReportGridOpacity ?? 0.8) * 0.8) : 0,
      }) },
    ],
  },
  {
    id: "eduSchoolEnrollment",
    sourceUrl: SCHOOL_ENROLLMENT_URL,
    sourceId: "edu-school-enrollment",
    attribution: "教育部統計處（校別學生數、偏遠地區學校、原住民學生級距）· 座標：教育部 EduGis 113 學年學校名錄 · 政府資料開放授權條款第1版",
    rebuildOnParamChange: ["circle"],
    // 圓大小＝所選學年學生數（十年增減模式用 2025 學年）；缺值用固定小半徑、學生數模式不畫，不當 0 人。顏色依模式：學制／增減分級／原住民占比級距。
    layers: [{
      suffix: "circle", type: "circle",
      layout: { "circle-sort-key": SCHOOL_SORT_KEY as unknown as never },
      filter: (p?: Record<string, number>) => schoolEnrollmentFilter({ mode: p?.schoolEnrollmentModeIdx, year: p?.schoolEnrollmentYearIdx, scope: p?.schoolEnrollmentScopeIdx, levelMask: p?.schoolEnrollmentLevelMask }),
      paint: (dark, p) => {
        const params = { mode: p?.schoolEnrollmentModeIdx, year: p?.schoolEnrollmentYearIdx, scale: p?.schoolEnrollmentScale };
        const opacity = p?.schoolEnrollmentOpacity ?? 0.8;
        const stroke = schoolEnrollmentStroke(dark, params);
        return {
          "circle-color": schoolEnrollmentColor(dark, params) as unknown as string,
          "circle-radius": schoolEnrollmentRadius(params) as unknown as number,
          "circle-opacity": opacity,
          "circle-stroke-color": stroke.color as unknown as string, "circle-stroke-width": stroke.width as unknown as number, "circle-stroke-opacity": opacity,
        };
      },
    }],
  },
  {
    id: "learningSites",
    sourceUrl: LEARNING_SITES_URL,
    sourceId: "learning-sites",
    attribution: "教育部終身教育司（樂齡學習中心、新住民學習中心、社區大學）· 政府資料開放授權條款-第1版",
    rebuildOnParamChange: ["circle"],
    layers: [{
      suffix: "circle", type: "circle",
      filter: (p?: Record<string, number>) => learningSitesFilter(p?.learningSitesKindMask),
      paint: (dark, p) => {
        const scale = p?.learningSitesScale ?? 1;
        const opacity = p?.learningSitesOpacity ?? 0.85;
        return {
          "circle-color": learningSitesColor(dark) as unknown as string,
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 2.2 * scale, 12, 6 * scale] as unknown as number,
          "circle-opacity": opacity,
          "circle-stroke-color": dark ? "#0f172a" : "#fff", "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 5, 0.3, 12, 1] as unknown as number, "circle-stroke-opacity": opacity,
        };
      },
    }],
  },
  ...([2025, 2026] as const).map((year): OverlayConfig => ({
    id: "twAccidentHotspots",
    sourceUrl: HOTSPOT_URLS[year],
    sourceId: year === 2025 ? "tw-accident-hotspots" : "tw-accident-hotspots-2026",
    attribution: `內政部警政署 A1／A2 交通事故（${year}），40 m 群聚，本站衍生 · 政府資料開放授權條款第1版`,
    rebuildOnParamChange: ["circle"],
    layers: [{
      suffix: "circle", type: "circle",
      layout: (_dark: boolean, p?: Record<string, number>) => ({ visibility: hotspotYearInFile(p?.twAccidentHotspotsYearIdx, year) ? "visible" : "none" }),
      paint: (_dark, p) => ({
        "circle-color": HOTSPOT_COLOR,
        "circle-radius": hotspotRadius(p?.twAccidentHotspotsScale ?? 1) as unknown as number,
        "circle-opacity": p?.twAccidentHotspotsOpacity ?? 0.75,
        "circle-stroke-color": "#fff", "circle-stroke-width": 0.6,
      }),
    }],
  })),
  {
    id: "speedZoneSegment",
    sourceUrl: "./police_justice/tw_section_speed_segments/tw_section_speed_segments_20261218.geojson",
    sourceId: "speed-zone-segment",
    rebuildOnParamChange: ["speedZoneSegmentOpacity", "speedZoneSegmentWidth", "speedZoneSegmentScale"],
    // 2026-12-19：同一檔含線（推算路段）與點（來源只給設備位置）。circle 會在線的每個頂點畫圓，故兩個子圖層都用 geometry-type 限定。
    layers: [{
      suffix: "line", type: "line",
      filter: () => ["==", ["geometry-type"], "LineString"],
      paint: (_isDark, p) => {
        const w = p?.speedZoneSegmentWidth ?? 1;
        const op = p?.speedZoneSegmentOpacity ?? 0.85;
        return {
          "line-color": "#b91c1c",
          "line-width": ["interpolate", ["linear"], ["zoom"], 8, 1.5 * w, 14, 4 * w] as unknown as number,
          "line-opacity": op,
        };
      },
    }, {
      suffix: "circle", type: "circle",
      filter: () => ["==", ["geometry-type"], "Point"],
      paint: (_isDark, p) => {
        const w = p?.speedZoneSegmentScale ?? 1;
        const op = p?.speedZoneSegmentOpacity ?? 0.85;
        return {
          "circle-color": "#b91c1c",
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, 2.5 * w, 14, 6 * w] as unknown as number,
          "circle-stroke-color": "#fff", "circle-stroke-width": 1,
          "circle-opacity": op,
        };
      },
    }],
  },

  // ── 司法矯正 4 layer ──
  {
    id: "court",
    sourceUrl: "./police_justice/courts/courts_20260626.geojson",
    sourceId: "court",
    rebuildOnParamChange: ["courtOpacity", "courtScale"],
    // 按 court_type 6 階層：supreme 最大深紫 → district 小淺紫
    layers: [{
      suffix: "circle", type: "circle",
      paint: (isDark, p) => {
        const s = p?.courtScale ?? 1;
        const op = p?.courtOpacity ?? 0.9;
        const radiusFactor: unknown[] = [
          "match", ["get", "court_type"],
          "supreme", 1.7,
          "high", 1.35,
          "admin", 1.2,
          "ipc", 1.15,
          "juvenile_family", 1.15,
          "district", 0.85,
          0.85,
        ];
        return {
          "circle-radius": [
            "interpolate", ["linear"], ["zoom"],
            6, ["*", s, ["*", 3, radiusFactor]],
            10, ["*", s, ["*", 6, radiusFactor]],
            14, ["*", s, ["*", 9, radiusFactor]],
          ] as unknown as number,
          // C-5 類別色盤（2026-11-10）：原本 6 階紫在暗底撞在一起，改色相分明；地方法院（量最多）維持紫
          "circle-color": [
            "match", ["get", "court_type"],
            ...COURT_TIER_COLOR_KEYS.flatMap(([value, index]) => [value, categoricalColor(index, isDark)]),
            categoricalColor(7, isDark),
          ] as unknown as string,
          "circle-stroke-color": "#fff",
          "circle-stroke-width": ["match", ["get", "court_type"], "supreme", 1.4, "high", 1.1, 0.8] as unknown as number,
          "circle-opacity": op,
        };
      },
    }],
  },
  {
    id: "prosecutorsOffice",
    sourceUrl: "./police_justice/prosecutors_offices/prosecutors_offices_20260626.geojson",
    sourceId: "prosecutors-office",
    rebuildOnParamChange: ["prosecutorsOfficeOpacity", "prosecutorsOfficeScale"],
    // 按 pros_type 3 階：supreme 最深紫 / high 中 / district 淺
    layers: [{
      suffix: "circle", type: "circle",
      paint: (isDark, p) => {
        const s = p?.prosecutorsOfficeScale ?? 1;
        const op = p?.prosecutorsOfficeOpacity ?? 0.9;
        const radiusFactor: unknown[] = [
          "match", ["get", "pros_type"],
          "supreme", 1.7,
          "high", 1.3,
          "district", 0.9,
          0.9,
        ];
        return {
          "circle-radius": [
            "interpolate", ["linear"], ["zoom"],
            6, ["*", s, ["*", 3, radiusFactor]],
            10, ["*", s, ["*", 5, radiusFactor]],
            14, ["*", s, ["*", 8, radiusFactor]],
          ] as unknown as number,
          // C-5 類別色盤（2026-11-10）：地方檢察署（量最多）維持紫
          "circle-color": [
            "match", ["get", "pros_type"],
            ...PROSECUTOR_TIER_COLOR_KEYS.flatMap(([value, index]) => [value, categoricalColor(index, isDark)]),
            categoricalColor(7, isDark),
          ] as unknown as string,
          "circle-stroke-color": "#fff",
          "circle-stroke-width": ["match", ["get", "pros_type"], "supreme", 1.4, "high", 1.0, 0.7] as unknown as number,
          "circle-opacity": op,
        };
      },
    }],
  },
  {
    id: "correctionalFacility",
    sourceUrl: "./police_justice/correctional_facilities/correctional_facilities_20260626.geojson",
    sourceId: "correctional-facility",
    rebuildOnParamChange: ["correctionalFacilityOpacity", "correctionalFacilityScale"],
    // 按 facility_type 5 類，大小反映「收容強度」、顏色區隔機關性質
    layers: [{
      suffix: "circle", type: "circle",
      paint: (_isDark, p) => {
        const s = p?.correctionalFacilityScale ?? 1;
        const op = p?.correctionalFacilityOpacity ?? 0.9;
        const radiusFactor: unknown[] = [
          "match", ["get", "facility_type"],
          "prison", 1.5,            // 監獄（最大）
          "detention", 1.2,         // 看守所
          "drug_rehab", 0.95,       // 戒治所
          "juvenile_obs", 0.85,     // 少觀所
          "correction_school", 1.0, // 矯正學校
          0.9,
        ];
        return {
          "circle-radius": [
            "interpolate", ["linear"], ["zoom"],
            6, ["*", s, ["*", 3, radiusFactor]],
            10, ["*", s, ["*", 6, radiusFactor]],
            14, ["*", s, ["*", 10, radiusFactor]],
          ] as unknown as number,
          "circle-color": [
            "match", ["get", "facility_type"],
            "prison", "#111827",         // 監獄 — 最深鐵灰
            "detention", "#374151",      // 看守所 — 深灰
            "drug_rehab", "#7c3aed",     // 戒治所 — 紫
            "juvenile_obs", "#0ea5e9",   // 少觀所 — 藍
            "correction_school", "#0d9488", // 矯正學校 — 青綠（教育）
            "#374151",
          ] as unknown as string,
          "circle-stroke-color": "#fff",
          "circle-stroke-width": ["match", ["get", "facility_type"], "prison", 1.2, "detention", 1.0, 0.7] as unknown as number,
          "circle-opacity": op,
        };
      },
    }],
  },
  {
    id: "courtJurisdiction",
    sourceUrl: "./police_justice/court_jurisdictions/court_jurisdictions.pmtiles",
    sourceId: "court-jurisdiction",
    pmtiles: { sourceLayer: "court_jurisdictions", minzoom: 6, maxzoom: 10 },
    rebuildOnParamChange: ["courtJurisdictionOpacity"],
    layers: [
      {
        suffix: "fill", type: "fill",
        paint: (_isDark, p) => ({
          "fill-color": "#c4b5fd",
          "fill-opacity": p?.courtJurisdictionOpacity ?? 0.18,
        }),
      },
      {
        suffix: "line", type: "line",
        paint: () => ({
          "line-color": "#7c3aed",
          "line-width": 0.8,
          "line-opacity": 0.7,
        }),
      },
    ],
  },

  // ── 治安態勢 5 layer ──
  {
    id: "theftTaoyuan",
    sourceUrl: "./police_justice/theft_points_taoyuan/theft_points_taoyuan_20260626.geojson",
    sourceId: "theft-taoyuan",
    rebuildOnParamChange: ["theftTaoyuanOpacity", "theftTaoyuanScale"],
    layers: [{
      suffix: "circle", type: "circle",
      paint: (_isDark, p) => {
        const s = p?.theftTaoyuanScale ?? 1;
        const op = p?.theftTaoyuanOpacity ?? 0.8;
        return {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, 2 * s, 14, 4 * s, 17, 7 * s] as unknown as number,
          "circle-color": [
            "match", ["get", "case_type"],
            "住宅竊盜", "#f59e0b",
            "汽車竊盜", "#fb923c",
            "機車竊盜", "#fbbf24",
            "自行車竊盜", "#fde047",
            "#f59e0b",
          ] as unknown as string,
          "circle-stroke-color": "#fff", "circle-stroke-width": 0.3,
          "circle-opacity": op,
        };
      },
    }],
  },
  {
    id: "trafficAccidentYearly",
    sourceUrl: "./police_justice/traffic_accident_yearly/traffic_accident_yearly_20260626.geojson",
    sourceId: "traffic-accident-yearly",
    rebuildOnParamChange: ["trafficAccidentYearlyOpacity", "trafficAccidentYearlyScale"],
    layers: [{
      suffix: "circle", type: "circle",
      paint: (_isDark, p) => {
        const s = p?.trafficAccidentYearlyScale ?? 1;
        const op = p?.trafficAccidentYearlyOpacity ?? 0.8;
        return {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 2 * s, 12, 4 * s, 16, 7 * s] as unknown as number,
          "circle-color": "#fb7185",
          "circle-stroke-color": "#fff", "circle-stroke-width": 0.4,
          "circle-opacity": op,
        };
      },
    }],
  },
  {
    id: "accidentTaipei",
    sourceUrl: "./police_justice/accident_taipei_dots/accident_taipei_dots_20260626.geojson",
    sourceId: "accident-taipei",
    rebuildOnParamChange: ["accidentTaipeiOpacity", "accidentTaipeiScale"],
    layers: [
      denseHeatmapLayer({ pointsFromZoom: DENSE_FROM.accidentTaipei, intensity: 0.05, opacity: { layer: "accidentTaipei", param: "accidentTaipeiOpacity" } }), {
      suffix: "circle", type: "circle", minzoom: DENSE_FROM.accidentTaipei,
      paint: (_isDark, p) => {
        const s = p?.accidentTaipeiScale ?? 1;
        const op = p?.accidentTaipeiOpacity ?? 0.75;
        return {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, 1.2 * s, 14, 2.5 * s, 17, 5 * s] as unknown as number,
          "circle-color": [
            "match", ["get", "case_class"],
            "1", "#dc2626",
            "2", "#fda4af",
            "#fda4af",
          ] as unknown as string,
          "circle-opacity": op,
        };
      },
    }],
  },
  {
    id: "a1AccidentRealtime",
    sourceUrl: "./geo/_empty.geojson",
    sourceId: "a1-accident-realtime",
    dynamicData: true,
    rebuildOnParamChange: ["a1AccidentRealtimeOpacity", "a1AccidentRealtimeScale"],
    // 30 天滾動 + age 分桶：
    //   當天 (<24h)：大圈 + 雙層漣漪 halo（鮮紅 #ef4444）
    //   一週 (24~168h)：中圈 + 單層光暈（紅 #dc2626）
    //   30 天 (168~720h)：小點 + 淡（暗紅 #7f1d1d）
    // ripple_phase 0~1 週期 3s（由 hook 每 60s 重餵時計算）讓當天事故脈動
    layers: [
      // 外層漣漪：只有當天事故顯示
      {
        suffix: "ripple-outer", type: "circle",
        paint: (_isDark, p) => {
          const s = p?.a1AccidentRealtimeScale ?? 1;
          const op = p?.a1AccidentRealtimeOpacity ?? 0.95;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, ["*", s, ["case", ["<", ["get", "age_hours"], 24], 14, 0]],
              10, ["*", s, ["case", ["<", ["get", "age_hours"], 24], 24, 0]],
              14, ["*", s, ["case", ["<", ["get", "age_hours"], 24], 36, 0]],
            ] as unknown as number,
            "circle-color": "#ef4444",
            "circle-blur": 1,
            "circle-opacity": [
              "case",
              ["<", ["get", "age_hours"], 24],
              ["*", 0.3, op],
              0,
            ] as unknown as number,
          };
        },
      },
      // 內層光暈：當天 (full) / 一週 (淡)
      {
        suffix: "halo", type: "circle",
        paint: (_isDark, p) => {
          const s = p?.a1AccidentRealtimeScale ?? 1;
          const op = p?.a1AccidentRealtimeOpacity ?? 0.95;
          // age 分桶 radius factor
          const ageRadiusFactor: unknown[] = [
            "step", ["get", "age_hours"],
            1.2,        // < 24h
            24, 0.7,    // 24~168h
            168, 0.4,   // 168~720h
            720, 0,     // > 720h 不顯示
          ];
          // age 分桶 color
          const ageColor: unknown[] = [
            "step", ["get", "age_hours"],
            "#ef4444",
            24, "#dc2626",
            168, "#7f1d1d",
          ];
          // age 分桶 opacity
          const ageOpacity: unknown[] = [
            "step", ["get", "age_hours"],
            0.45,
            24, 0.25,
            168, 0.12,
            720, 0,
          ];
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, ["*", s, ["*", 6, ageRadiusFactor]],
              10, ["*", s, ["*", 12, ageRadiusFactor]],
              14, ["*", s, ["*", 20, ageRadiusFactor]],
            ] as unknown as number,
            "circle-color": ageColor as unknown as string,
            "circle-blur": 0.6,
            "circle-opacity": ["*", op, ageOpacity] as unknown as number,
          };
        },
      },
      // 主圈：所有 (< 720h) 都顯示，分桶大小 + 色
      {
        suffix: "circle", type: "circle",
        paint: (_isDark, p) => {
          const s = p?.a1AccidentRealtimeScale ?? 1;
          const op = p?.a1AccidentRealtimeOpacity ?? 0.95;
          const ageRadiusFactor: unknown[] = [
            "step", ["get", "age_hours"],
            1.4,        // 當天最大
            24, 0.85,   // 一週
            168, 0.5,   // 30 天
            720, 0,
          ];
          const ageColor: unknown[] = [
            "step", ["get", "age_hours"],
            "#ef4444",
            24, "#dc2626",
            168, "#7f1d1d",
          ];
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, ["*", s, ["*", 3, ageRadiusFactor]],
              10, ["*", s, ["*", 5, ageRadiusFactor]],
              14, ["*", s, ["*", 8, ageRadiusFactor]],
            ] as unknown as number,
            "circle-color": ageColor as unknown as string,
            "circle-stroke-color": "#fff",
            "circle-stroke-width": [
              "step", ["get", "age_hours"],
              1,
              24, 0.6,
              168, 0.3,
            ] as unknown as number,
            "circle-opacity": op,
          };
        },
      },
    ],
  },

  // ── 廉政移民海巡 4 layer ──
  {
    id: "investigationBureau",
    sourceUrl: "./police_justice/investigation_bureau/investigation_bureau_20260626.geojson",
    sourceId: "investigation-bureau",
    rebuildOnParamChange: ["investigationBureauOpacity", "investigationBureauScale"],
    // 調查局 29 筆名稱含「處」(縣市調查處 10 個) vs「站」/其他單位 (19 個)
    // 用 name 末字判：「處」=縣市調查處，較大；其他=站/室/組
    layers: [{
      suffix: "circle", type: "circle",
      paint: (_isDark, p) => {
        const s = p?.investigationBureauScale ?? 1;
        const op = p?.investigationBureauOpacity ?? 0.9;
        // mapbox 沒有 string contains，用 slice(-1) 取 name 末字
        const radiusFactor: unknown[] = [
          "case",
          ["==", ["slice", ["get", "name"], -1], "處"], 1.35,
          0.9,
        ];
        return {
          "circle-radius": [
            "interpolate", ["linear"], ["zoom"],
            6, ["*", s, ["*", 3, radiusFactor]],
            10, ["*", s, ["*", 5, radiusFactor]],
            14, ["*", s, ["*", 8, radiusFactor]],
          ] as unknown as number,
          "circle-color": [
            "case",
            ["==", ["slice", ["get", "name"], -1], "處"], "#064e3b",  // 縣市調查處 — 深綠
            "#0f766e",  // 站/其他 — 中綠
          ] as unknown as string,
          "circle-stroke-color": "#fff",
          "circle-stroke-width": ["case", ["==", ["slice", ["get", "name"], -1], "處"], 1.1, 0.7] as unknown as number,
          "circle-opacity": op,
        };
      },
    }],
  },
  {
    id: "antiCorruptionOffice",
    sourceUrl: "./police_justice/anti_corruption_offices/anti_corruption_offices_20260626.geojson",
    sourceId: "anti-corruption-office",
    rebuildOnParamChange: ["antiCorruptionOfficeOpacity", "antiCorruptionOfficeScale"],
    // central (中央 43) 比 local (地方 23) 大
    layers: [{
      suffix: "circle", type: "circle",
      paint: (_isDark, p) => {
        const s = p?.antiCorruptionOfficeScale ?? 1;
        const op = p?.antiCorruptionOfficeOpacity ?? 0.9;
        const radiusFactor: unknown[] = [
          "match", ["get", "level"],
          "central", 1.35,
          "local", 0.85,
          0.9,
        ];
        return {
          "circle-radius": [
            "interpolate", ["linear"], ["zoom"],
            6, ["*", s, ["*", 2.5, radiusFactor]],
            10, ["*", s, ["*", 5, radiusFactor]],
            14, ["*", s, ["*", 7, radiusFactor]],
          ] as unknown as number,
          "circle-color": [
            "match", ["get", "level"],
            "central", "#134e4a",   // 中央 — 深青
            "local", "#5eead4",     // 地方 — 淺青
            "#14b8a6",
          ] as unknown as string,
          "circle-stroke-color": "#fff",
          "circle-stroke-width": ["match", ["get", "level"], "central", 1.0, 0.5] as unknown as number,
          "circle-opacity": op,
        };
      },
    }],
  },
  {
    id: "immigrationOffice",
    sourceUrl: "./police_justice/immigration_offices/immigration_offices_20260626.geojson",
    sourceId: "immigration-office",
    rebuildOnParamChange: ["immigrationOfficeOpacity", "immigrationOfficeScale"],
    layers: [{
      suffix: "circle", type: "circle",
      paint: (_isDark, p) => {
        const s = p?.immigrationOfficeScale ?? 1;
        const op = p?.immigrationOfficeOpacity ?? 0.9;
        return {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 3 * s, 10, 5 * s, 14, 8 * s] as unknown as number,
          "circle-color": "#0ea5e9",
          "circle-stroke-color": "#fff", "circle-stroke-width": 0.8,
          "circle-opacity": op,
        };
      },
    }],
  },
  {
    id: "coastGuardStation",
    sourceUrl: "./police_justice/coast_guard_stations/coast_guard_stations_20260626_v2.geojson",
    sourceId: "coast-guard-station",
    rebuildOnParamChange: ["coastGuardStationOpacity", "coastGuardStationScale"],
    // 252 巡防隊（密、小、淺）/ 17 海洋分署（稀、大、深）
    layers: [{
      suffix: "circle", type: "circle",
      paint: (_isDark, p) => {
        const s = p?.coastGuardStationScale ?? 1;
        const op = p?.coastGuardStationOpacity ?? 0.85;
        const radiusFactor: unknown[] = [
          "match", ["get", "facility_subtype"],
          "ocean_pier", 1.5,
          "patrol_station", 0.85,
          0.9,
        ];
        return {
          "circle-radius": [
            "interpolate", ["linear"], ["zoom"],
            6, ["*", s, ["*", 2.5, radiusFactor]],
            10, ["*", s, ["*", 4, radiusFactor]],
            14, ["*", s, ["*", 7, radiusFactor]],
          ] as unknown as number,
          "circle-color": [
            "match", ["get", "facility_subtype"],
            "ocean_pier", "#0c4a6e",      // 海洋分署 — 深海藍
            "patrol_station", "#38bdf8",  // 巡防隊 — 淺海藍
            "#0284c7",
          ] as unknown as string,
          "circle-stroke-color": "#fff",
          "circle-stroke-width": ["match", ["get", "facility_subtype"], "ocean_pier", 1.1, 0.4] as unknown as number,
          "circle-opacity": op,
        };
      },
    }],
  },

  // ── 警察覆蓋分析 isochrone × 3 layer（4 變體合進 1 PMTiles，paint case 切 mode/minutes）──
  // 每個 combined PMTiles 含 walk/drive × 2 minutes，feature 帶 mode + minutes property
  // paint case expression 按目前 mode/minutes 顯示 / 隱藏（不符合的 fill-opacity = 0）
  // overlap_count step expression: 1 站淺紅 → 20+ 站深紫紅
  ...(["policeIsoSubstation", "policeIsoPrecinct", "policeIsoCityDept"] as const).map((id) => {
    const tier = id === "policeIsoSubstation" ? "substation"
      : id === "policeIsoPrecinct" ? "precinct" : "police_dept";
    const sourceId = id === "policeIsoSubstation" ? "police-iso-substation"
      : id === "policeIsoPrecinct" ? "police-iso-precinct" : "police-iso-city-dept";
    const sourceLayer = `police_iso_${tier}`;
    const defaultMinutesNum = id === "policeIsoSubstation" ? 5 : id === "policeIsoPrecinct" ? 15 : 30;
    return {
      id,
      sourceUrl: `./police_justice/isochrone/police_iso_${tier}_combined.pmtiles`,
      sourceId,
      pmtiles: { sourceLayer, minzoom: 4, maxzoom: 14 },
      // paint 內讀 p?.${id}Mode_drive / Minutes_num，select 改了 params → paint diff → rebuild
      rebuildOnParamChange: ["fill", "line"],
      layers: [
        {
          suffix: "fill", type: "fill" as const,
          paint: (isDark: boolean, p: Record<string, number | undefined> | undefined) => {
            const modeDrive = p?.[`${id}Mode_drive`] ?? 0;
            const minutesNum = p?.[`${id}Minutes_num`] ?? defaultMinutesNum;
            const baseOp = p?.[`${id}Opacity`] ?? 0.5;
            // 重疊越多＝越醒目：淡底越深、暗底越亮（2026-11-10；暗底原本最內圈最深＝最不顯眼）
            const colors = POLICE_ISO_OVERLAP_COLORS[isDark ? "dark" : "light"];
            return {
              "fill-color": [
                "step", ["coalesce", ["to-number", ["get", "overlap_count"]], 0],
                colors[0],
                ...POLICE_ISO_OVERLAP_BREAKS.flatMap((b, i) => [b, colors[i + 1]]),
              ] as unknown as string,
              "fill-opacity": [
                "case",
                ["all",
                  // mode == drive ? mode_drive_num==1 : mode_drive_num==0
                  ["==",
                    ["case", ["==", ["get", "mode"], "drive"], 1, 0],
                    modeDrive,
                  ],
                  ["==", ["to-number", ["get", "minutes"]], minutesNum],
                ],
                baseOp,
                0,
              ] as unknown as number,
            };
          },
        },
        {
          // line layer 改成「只畫最外緣輪廓」效果：極低 opacity + 細 — 視覺幾乎無，避免內部 ring 同心圓感
          suffix: "line", type: "line" as const,
          paint: (_isDark: boolean, p: Record<string, number | undefined> | undefined) => {
            const modeDrive = p?.[`${id}Mode_drive`] ?? 0;
            const minutesNum = p?.[`${id}Minutes_num`] ?? defaultMinutesNum;
            return {
              "line-color": "#7f1d1d",
              "line-width": 0.15,
              "line-opacity": [
                "case",
                ["all",
                  ["==", ["case", ["==", ["get", "mode"], "drive"], 1, 0], modeDrive],
                  ["==", ["to-number", ["get", "minutes"]], minutesNum],
                ],
                0.08,  // 從 baseOp*0.6 (~0.3) 降到 0.08
                0,
              ] as unknown as number,
            };
          },
        },
      ],
    };
  }),

  // ── 民防避難（PMTiles，z≥7 才顯示避免擠爆）──
  {
    id: "civilDefenseShelter",
    sourceUrl: "./police_justice/civil_defense_shelters/civil_defense_shelters_v2.pmtiles",
    sourceId: "civil-defense-shelter",
    pmtiles: { sourceLayer: "civil_defense_shelters", minzoom: 7, maxzoom: 14 },
    rebuildOnParamChange: ["civilDefenseShelterOpacity", "civilDefenseShelterScale"],
    layers: [
      denseHeatmapLayer({ pointsFromZoom: DENSE_FROM.civilDefenseShelter, intensity: 1, opacity: { layer: "civilDefenseShelter", param: "civilDefenseShelterOpacity" } }), {
      suffix: "circle", type: "circle", minzoom: DENSE_FROM.civilDefenseShelter,
      paint: (_isDark, p) => {
        const s = p?.civilDefenseShelterScale ?? 1;
        const op = p?.civilDefenseShelterOpacity ?? 0.75;
        return {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 7, 0.6 * s, 10, 1.2 * s, 14, 2.5 * s, 17, 5 * s] as unknown as number,
          "circle-color": [
            "match", ["get", "subtype"],
            "一般住宅", "#64748b",
            "公共設施", "#0ea5e9",
            "機關", "#7c3aed",
            "#64748b",
          ] as unknown as string,
          "circle-opacity": op,
        };
      },
    }],
  },

  // ══════════════════════════════════════════════════════════════════
  //  噪音／聲響 NOISE（六個獨立語意；不得合成單一噪音分數）
  //  疊放順序：法定面 → 公民格網 → 裁處 → 官方站 → 聲音照相。
  // ══════════════════════════════════════════════════════════════════

  // 一般噪音管制區 v1：只有臺中 113 年 4 個官方 polygon；類別不是實測 dB。
  {
    id: "noiseControlZones",
    sourceUrl: "./environment/noise_control_zones.pmtiles",
    sourceId: "noise-control-zones",
    pmtiles: { sourceLayer: "noise_control_zones", minzoom: 6, maxzoom: 15 },
    layers: [
      {
        suffix: "fill", type: "fill", minzoom: 6, maxzoom: 16,
        paint: (_isDark, p) => {
          const op = p?.noiseControlZonesOpacity ?? 0.65;
          return {
            "fill-color": NOISE_CONTROL_ZONE_COLOR_EXPR as unknown as string,
            "fill-opacity": op * 0.3,
          };
        },
      },
      {
        suffix: "outline", type: "line", minzoom: 6, maxzoom: 16,
        paint: (_isDark, p) => ({
          "line-color": NOISE_CONTROL_ZONE_COLOR_EXPR as unknown as string,
          "line-width": ["interpolate", ["linear"], ["zoom"], 6, 0.5, 12, 1.2, 15, 2] as unknown as number,
          "line-opacity": p?.noiseControlZonesOpacity ?? 0.65,
        }),
      },
    ],
  },

  // 公告村里 membership join NLSC 村里界；不是 DNL 實測等噪音線。
  {
    id: "aviationNoiseZones",
    sourceUrl: "./environment/aviation_noise_zones.geojson",
    sourceId: "aviation-noise-zones",
    layers: [
      {
        suffix: "fill", type: "fill", minzoom: 6, maxzoom: 16,
        paint: (_isDark, p) => {
          const op = p?.aviationNoiseZonesOpacity ?? 0.65;
          return {
            "fill-color": AVIATION_NOISE_ZONE_COLOR_EXPR as unknown as string,
            "fill-opacity": op * 0.28,
          };
        },
      },
      {
        suffix: "outline", type: "line", minzoom: 6, maxzoom: 16,
        paint: (_isDark, p) => ({
          "line-color": AVIATION_NOISE_ZONE_COLOR_EXPR as unknown as string,
          "line-width": ["interpolate", ["linear"], ["zoom"], 6, 0.45, 12, 1.1, 15, 1.8] as unknown as number,
          "line-opacity": p?.aviationNoiseZonesOpacity ?? 0.65,
        }),
      },
    ],
  },

  // NoiseCapture：同一 toggle、同一 PMTiles source，style min/maxzoom 嚴格互斥。
  // 三個 config 的 source min/max 必須相同（第一個 config 會建立 source）；archive 是 z7–15。
  {
    id: "noiseCaptureGrid",
    sourceUrl: "./environment/noise_capture_grid.pmtiles",
    sourceId: "noise-capture-grid",
    pmtiles: { sourceLayer: "noise_capture_1000m", minzoom: 7, maxzoom: 15 },
    attribution: NOISE_CAPTURE_ATTRIBUTION,
    layers: [
      {
        suffix: "1000m-fill", type: "fill", minzoom: 7, maxzoom: 11,
        paint: (_isDark, p) => ({
          "fill-color": NOISE_CAPTURE_COLOR_EXPR as unknown as string,
          "fill-opacity": [
            "case", ["==", ["get", "is_provisional"], true],
            (p?.noiseCaptureGridOpacity ?? 0.75) * 0.34,
            (p?.noiseCaptureGridOpacity ?? 0.75) * 0.5,
          ] as unknown as number,
        }),
      },
      {
        suffix: "1000m-outline", type: "line", minzoom: 7, maxzoom: 11,
        paint: (_isDark, p) => ({
          "line-color": NOISE_LAYER_COLORS.noiseCaptureGrid,
          "line-width": 1,
          "line-opacity": p?.noiseCaptureGridOpacity ?? 0.75,
          "line-dasharray": [2, 1] as unknown as number[],
        }),
      },
    ],
  },
  {
    id: "noiseCaptureGrid",
    sourceUrl: "./environment/noise_capture_grid.pmtiles",
    sourceId: "noise-capture-grid",
    pmtiles: { sourceLayer: "noise_capture_500m", minzoom: 7, maxzoom: 15 },
    attribution: NOISE_CAPTURE_ATTRIBUTION,
    layers: [
      {
        suffix: "500m-fill", type: "fill", minzoom: 11, maxzoom: 13,
        paint: (_isDark, p) => ({
          "fill-color": NOISE_CAPTURE_COLOR_EXPR as unknown as string,
          "fill-opacity": [
            "case", ["==", ["get", "is_provisional"], true],
            (p?.noiseCaptureGridOpacity ?? 0.75) * 0.34,
            (p?.noiseCaptureGridOpacity ?? 0.75) * 0.5,
          ] as unknown as number,
        }),
      },
      {
        suffix: "500m-outline", type: "line", minzoom: 11, maxzoom: 13,
        paint: (_isDark, p) => ({
          "line-color": NOISE_LAYER_COLORS.noiseCaptureGrid,
          "line-width": 1,
          "line-opacity": p?.noiseCaptureGridOpacity ?? 0.75,
          "line-dasharray": [2, 1] as unknown as number[],
        }),
      },
    ],
  },
  {
    id: "noiseCaptureGrid",
    sourceUrl: "./environment/noise_capture_grid.pmtiles",
    sourceId: "noise-capture-grid",
    pmtiles: { sourceLayer: "noise_capture_250m", minzoom: 7, maxzoom: 15 },
    attribution: NOISE_CAPTURE_ATTRIBUTION,
    layers: [
      {
        suffix: "250m-fill", type: "fill", minzoom: 13, maxzoom: 16,
        paint: (_isDark, p) => ({
          "fill-color": NOISE_CAPTURE_COLOR_EXPR as unknown as string,
          "fill-opacity": [
            "case", ["==", ["get", "is_provisional"], true],
            (p?.noiseCaptureGridOpacity ?? 0.75) * 0.34,
            (p?.noiseCaptureGridOpacity ?? 0.75) * 0.5,
          ] as unknown as number,
        }),
      },
      {
        suffix: "250m-outline", type: "line", minzoom: 13, maxzoom: 16,
        paint: (_isDark, p) => ({
          "line-color": NOISE_LAYER_COLORS.noiseCaptureGrid,
          "line-width": 1,
          "line-opacity": p?.noiseCaptureGridOpacity ?? 0.75,
          "line-dasharray": [2, 1] as unknown as number[],
        }),
      },
    ],
  },

  // 重用 pollution-penalty source；只新增固定 noise preset filter，不另載第二份 PMTiles。
  {
    id: "noiseEnforcementEvents",
    sourceUrl: "./geo/pollution_penalties.pmtiles",
    sourceId: "pollution-penalty",
    pmtiles: { sourceLayer: "pollution_penalties", minzoom: 5, maxzoom: 14 },
    filter: NOISE_ENFORCEMENT_FILTER,
    layers: [
      denseHeatmapLayer({ suffix: "noise-heatmap", pointsFromZoom: DENSE_FROM.noiseEnforcementEvents, intensity: 0.3, opacity: { layer: "noiseEnforcementEvents", param: "noiseEnforcementEventsOpacity" } }), {
      suffix: "noise-circle", type: "circle", minzoom: DENSE_FROM.noiseEnforcementEvents, maxzoom: 15,
      paint: (_isDark, p) => {
        const op = p?.noiseEnforcementEventsOpacity ?? 0.75;
        const s = p?.noiseEnforcementEventsScale ?? 1;
        const moneyRadius: unknown[] = [
          "interpolate", ["linear"],
          ["log10", ["max", 10, ["coalesce", ["to-number", ["get", "penalty_money"]], 10]]],
          3, 1.8, 4, 2.5, 5, 3.6, 6, 5, 7, 7, 9, 9,
        ];
        return {
          "circle-color": NOISE_ENFORCEMENT_COLOR_EXPR as unknown as string,
          "circle-radius": [
            "interpolate", ["linear"], ["zoom"],
            5, ["*", 0.75 * s, moneyRadius],
            10, ["*", s, moneyRadius],
            14, ["*", 1.45 * s, moneyRadius],
          ] as unknown as number,
          "circle-opacity": op * 0.72,
          "circle-stroke-color": [
            "case", ["==", ["get", "severity_event"], "critical"], "#7f1d1d", "#fed7aa",
          ] as unknown as string,
          "circle-stroke-width": [
            "case", ["==", ["get", "severity_event"], "critical"], 1.3, 0.5,
          ] as unknown as number,
        };
      },
    }],
  },

  // 官方測站：period 單選預設 day，同時保留 freshness_status=unavailable 的中空點。
  {
    id: "officialNoiseMonitoring",
    sourceUrl: "./environment/official_noise_monitoring.geojson",
    sourceId: "official-noise-monitoring",
    rebuildOnParamChange: ["circle"],
    layers: [{
      suffix: "circle", type: "circle", minzoom: 7, maxzoom: 19,
      filter: (p) => officialNoisePeriodFilter(p?.officialNoiseMonitoringPeriodIdx ?? 0),
      paint: (isDark, p) => {
        const op = p?.officialNoiseMonitoringOpacity ?? 0.9;
        const s = p?.officialNoiseMonitoringScale ?? 1;
        const unavailable: unknown[] = ["==", ["get", "freshness_status"], "unavailable"];
        const historical: unknown[] = ["==", ["get", "freshness_status"], "historical"];
        return {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 7, 3 * s, 12, 5.5 * s, 18, 9 * s] as unknown as number,
          "circle-color": ["case", unavailable, "rgba(148,163,184,0)", OFFICIAL_NOISE_COLOR_EXPR] as unknown as string,
          "circle-opacity": ["case", unavailable, 0, historical, op * 0.45, op] as unknown as number,
          "circle-stroke-color": [
            "case", unavailable, "#94a3b8", isDark ? "#0f172a" : "#ffffff",
          ] as unknown as string,
          "circle-stroke-width": ["case", unavailable, 1.8, historical, 0.7, 1] as unknown as number,
          "circle-stroke-opacity": ["case", unavailable, op, historical, op * 0.55, op] as unknown as number,
        };
      },
    }],
  },

  // 只畫 267 筆 is_renderable=true；road_segment / fuzzy 樣式刻意弱化精確點語意。
  {
    id: "soundCameraLocations",
    sourceUrl: "./environment/sound_camera_locations.geojson",
    sourceId: "sound-camera-locations",
    rebuildOnParamChange: ["circle"],
    layers: [{
      suffix: "circle", type: "circle", minzoom: 5, maxzoom: 19,
      filter: (p) => soundCameraFilter(p?.soundCameraLocationsPrecisionIdx ?? 0),
      paint: (isDark, p) => {
        const op = p?.soundCameraLocationsOpacity ?? 0.9;
        const s = p?.soundCameraLocationsScale ?? 1;
        return {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 2.2 * s, 9, 3 * s, 13, 5 * s, 18, 8 * s] as unknown as number,
          "circle-color": [
            "match", ["get", "spatial_precision"],
            "geocoded_address", SOUND_CAMERA_PRECISION_META.geocoded_address.color,
            "road_segment", SOUND_CAMERA_PRECISION_META.road_segment.color,
            "fuzzy", SOUND_CAMERA_PRECISION_META.fuzzy.color,
            "#64748b",
          ] as unknown as string,
          "circle-opacity": [
            "match", ["get", "spatial_precision"],
            "geocoded_address", op,
            "road_segment", op * 0.68,
            "fuzzy", op * 0.42,
            op * 0.3,
          ] as unknown as number,
          "circle-stroke-color": isDark ? "#0f172a" : "#ffffff",
          "circle-stroke-width": [
            "match", ["get", "spatial_precision"], "geocoded_address", 1, "road_segment", 0.7, 0.5,
          ] as unknown as number,
        };
      },
    }],
  },

  // ── 水質與污水（環境部／內政部，public/environment 靜態 GeoJSON）──
  // 水質測站：三類型分色；latest_sample_date 為 null（無讀值）→ 同色中空點。
  {
    id: "waterQualityStations",
    sourceUrl: "./environment/water_quality_stations.geojson",
    sourceId: "water-quality-stations",
    rebuildOnParamChange: ["circle"],
    rebuildOnParamKeys: ["waterQualityStationsTypeIdx"],
    layers: [{
      suffix: "circle", type: "circle", minzoom: 7, maxzoom: 19,
      filter: (p) => waterQualityStationTypeFilter(p?.waterQualityStationsTypeIdx ?? 0),
      paint: (isDark, p) => {
        const op = p?.waterQualityStationsOpacity ?? 0.85;
        const noReading: unknown[] = ["==", ["get", "latest_sample_date"], null];
        return {
          "circle-color": WATER_QUALITY_STATION_COLOR_EXPR as unknown as string,
          "circle-opacity": ["case", noReading, 0, op] as unknown as number,
          "circle-stroke-color": ["case", noReading, WATER_QUALITY_STATION_COLOR_EXPR, isDark ? "#0f172a" : "#ffffff"] as unknown as string,
          "circle-stroke-width": ["case", noReading, 1.6, 1] as unknown as number,
          "circle-stroke-opacity": op,
        };
      },
    }],
  },

  // RPI：官方四級語意色；latest_rpi 為 null（無資料）→ 中空灰點，不畫成乾淨。
  // 疊放：刻意排在 waterQualityStations 之後（registry 順序＝z 序，後者在上），兩層同開時
  // RPI 等級色不被水質測站蓋住；水質測站切類型會 remove/addLayer 跑到最上層，故 RPI 也監聽
  // waterQualityStationsTypeIdx，跟著重建回到上方。
  {
    id: "riverRpiStations",
    sourceUrl: "./environment/river_rpi_stations.geojson",
    sourceId: "river-rpi-stations",
    rebuildOnParamChange: ["circle"],
    rebuildOnParamKeys: ["riverRpiStationsClassIdx", "waterQualityStationsTypeIdx"],
    layers: [{
      suffix: "circle", type: "circle", minzoom: 6, maxzoom: 19,
      filter: (p) => riverRpiClassFilter(p?.riverRpiStationsClassIdx ?? 0),
      paint: (isDark, p) => {
        const op = p?.riverRpiStationsOpacity ?? 0.9;
        const noData: unknown[] = ["==", ["get", "latest_rpi"], null];
        return {
          "circle-color": ["case", noData, "rgba(148,163,184,0)", RIVER_RPI_COLOR_EXPR] as unknown as string,
          "circle-opacity": ["case", noData, 0, op] as unknown as number,
          "circle-stroke-color": ["case", noData, RIVER_RPI_NO_DATA_COLOR, isDark ? "#0f172a" : "#ffffff"] as unknown as string,
          "circle-stroke-width": ["case", noData, 1.8, 1] as unknown as number,
          "circle-stroke-opacity": op,
        };
      },
    }],
  },

  // 污水處理廠：Google geocode 只到幾何中心／約略位置的 14 處 → 淡色中空，popup 另標示。
  {
    id: "sewageTreatmentPlants",
    sourceUrl: "./environment/sewage_treatment_plants.geojson",
    sourceId: "sewage-treatment-plants",
    layers: [{
      suffix: "circle", type: "circle", minzoom: 6, maxzoom: 19,
      paint: (isDark, p) => {
        const op = p?.sewageTreatmentPlantsOpacity ?? 0.9;
        return {
          "circle-color": ENVIRONMENT_LAYER_COLORS.sewageTreatmentPlants,
          "circle-opacity": ["case", SEWAGE_UNCERTAIN_EXPR, op * 0.25, op] as unknown as number,
          "circle-stroke-color": ["case", SEWAGE_UNCERTAIN_EXPR, ENVIRONMENT_LAYER_COLORS.sewageTreatmentPlants, isDark ? "#0f172a" : "#ffffff"] as unknown as string,
          "circle-stroke-width": ["case", SEWAGE_UNCERTAIN_EXPR, 1.8, 1] as unknown as number,
          "circle-stroke-opacity": op,
        };
      },
    }],
  },

  // 飲用水水源水質保護區（環境部）：藍色系，刻意與 waterProtectionZones（水利署，emerald）區隔；一定距離用虛線。
  {
    id: "drinkingWaterProtectionZones",
    sourceUrl: "./environment/drinking_water_protection_zones.geojson",
    sourceId: "drinking-water-protection-zones",
    layers: [
      {
        suffix: "fill", type: "fill",
        paint: (_isDark, p) => ({
          "fill-color": DRINKING_WATER_ZONE_COLOR_EXPR as unknown as string,
          "fill-opacity": 0.3 * (p?.drinkingWaterProtectionZonesOpacity ?? 0.65) / 0.65,
        }),
      },
      {
        suffix: "outline", type: "line",
        filter: ["!=", ["get", "zone_type"], "一定距離"],
        paint: (_isDark, p) => ({
          "line-color": DRINKING_WATER_ZONE_COLOR_EXPR as unknown as string,
          "line-width": 1.2,
          "line-opacity": Math.min(1, (p?.drinkingWaterProtectionZonesOpacity ?? 0.65) / 0.65),
        }),
      },
      {
        // line-dasharray 不支援 data-driven，取水口一定距離另起一層虛線。
        suffix: "distance-outline", type: "line",
        filter: ["==", ["get", "zone_type"], "一定距離"],
        paint: (_isDark, p) => ({
          "line-color": DRINKING_WATER_ZONE_COLOR_EXPR as unknown as string,
          "line-width": 1.2,
          "line-opacity": Math.min(1, (p?.drinkingWaterProtectionZonesOpacity ?? 0.65) / 0.65),
          "line-dasharray": [2, 2],
        }),
      },
    ],
  },

  // ── 環境第二波（2026-10-02）：靜態 5 層 + 即時 4 層 ──
  // 共通語意：過期／停測／缺值＝中空灰點（envHollowPoint），保留位置但不用顏色暗示數值。
  ...[
    envPointOverlay("seaWaterQualityStations", "./environment/sea_water_quality_stations.geojson", "sea-water-quality-stations",
      SEA_WATER_CLASS_COLOR_EXPR, SEA_WATER_STALE_EXPR),
    envPointOverlay("pm25ManualStations", "./environment/pm25_manual_stations.geojson", "pm25-manual-stations",
      envInterpolate("mean_12m_ugm3", PM25_MANUAL_STOPS), PM25_MANUAL_INACTIVE_EXPR),
    envPointOverlay("dioxinStations", "./environment/dioxin_stations.geojson", "dioxin-stations",
      envInterpolate("latest_teq_pg_m3", DIOXIN_STATION_STOPS), ["==", ["get", "is_stale"], true]),
    envPointOverlay("incineratorEmissions", "./environment/incinerator_emissions.geojson", "incinerator-emissions",
      envInterpolate("nox_ppm", INCINERATOR_NOX_STOPS), ["any", ["==", ["get", "is_stale"], true], ["==", ["get", "nox_ppm"], null]]),
    // 即時 4 層：dynamicData，資料由 useEnvironmentLiveLayer setData；RPC 失敗時 source 清空。
    envPointOverlay("nuscGammaRadiation", "./geo/_empty.geojson", "nusc-gamma-radiation",
      envInterpolate("dose_usvh", NUSC_GAMMA_STOPS), ["any", ["==", ["get", "is_stale"], true], ["==", ["get", "dose_usvh"], null]],
      { dynamicData: true, alertExpr: ["==", ["get", "is_high"], true] }),
    envPointOverlay("waterEffluentLive", "./geo/_empty.geojson", "water-effluent-live",
      envStatusColorExpr("status", WATER_EFFLUENT_STATUSES), ["==", ["get", "status"], "stale"], { dynamicData: true }),
    envPointOverlay("cemsStackLive", "./geo/_empty.geojson", "cems-stack-live",
      envStatusColorExpr("status", CEMS_STATUSES), ["any", ["==", ["get", "status"], "stale"], ["==", ["get", "status"], "unknown"]], { dynamicData: true }),
    envPointOverlay("cwaUvDaily", "./geo/_empty.geojson", "cwa-uv-daily",
      envStatusColorExpr("uv_level", CWA_UV_LEVELS), ["any", ["==", ["get", "is_stale"], true], ["==", ["get", "uv_level"], null]], { dynamicData: true }),
    overlaySlot("JP", 1), // 日本國家包（src/countries/jp/）
    jmaPhenologyOverlay("jmaAutumnLeaves", "jma-autumn-leaves"),
    jmaPhenologyOverlay("jmaSakura", "jma-sakura"),
  ],

  // RPI 河段推估（全台 301 段）：與 riverRpiStations 同一組官方四級色；感潮段另一層虛線
  //（line-dasharray 不支援 data-driven）。中心線來自 OSM → source attribution 必帶 ODbL。
  {
    id: "riverRpiSegments",
    sourceUrl: "./environment/river_rpi_segments.geojson",
    sourceId: "river-rpi-segments",
    attribution: OSM_ODBL_ATTRIBUTION,
    layers: [
      {
        suffix: "line", type: "line",
        filter: ["!", ["in", ["get", "tidal"], ["literal", [...RIVER_RPI_TIDAL_VALUES]]]],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: (_isDark, p) => ({
          "line-color": riverRpiSegmentColorExpr(p?.riverRpiSegmentsModeIdx ?? 0) as unknown as string,
          "line-width": 3,
          "line-opacity": p?.riverRpiSegmentsOpacity ?? 0.85,
        }),
      },
      {
        suffix: "tidal", type: "line",
        filter: ["in", ["get", "tidal"], ["literal", [...RIVER_RPI_TIDAL_VALUES]]],
        layout: { "line-join": "round" },
        paint: (_isDark, p) => ({
          "line-color": riverRpiSegmentColorExpr(p?.riverRpiSegmentsModeIdx ?? 0) as unknown as string,
          "line-width": 3,
          "line-opacity": p?.riverRpiSegmentsOpacity ?? 0.85,
          "line-dasharray": [2, 2],
        }),
      },
    ],
  },

  // ══════════════════════════════════════════════════════════════════
  //  環境污染 POLLUTION（PMTiles，來自 taipei-gis-analytics environment/pollution_source）
  //  ⚠️ 語意紅線：EMS_S_01 列管 ≠ 污染源。標籤用「污染潛勢設施」。
  //  filter（介質 / 年份 / 模式）走專屬 hook 的 setFilter；此處不設 rebuildOnParamChange
  //  以免 rebuild 洗掉 setFilter（比照 gasCoverage / realEstate）。opacity/大小走 paint diff。
  // ══════════════════════════════════════════════════════════════════

  // 污染潛勢設施（介質 × 嚴重度）— 一點一次渲染，色 = max_sev
  {
    id: "pollutionFacility",
    sourceUrl: "./geo/pollution_facilities.pmtiles",
    sourceId: "pollution-facility",
    pmtiles: { sourceLayer: "pollution_facilities", minzoom: 0, maxzoom: 14 },
    layers: [
      denseHeatmapLayer({ pointsFromZoom: DENSE_FROM.pollutionFacility, intensity: 0.1, opacity: { layer: "pollutionFacility", param: "pollutionFacilityOpacity" } }), {
      suffix: "circle",
      type: "circle",
      minzoom: DENSE_FROM.pollutionFacility,
      paint: (_isDark, p) => {
        const s = p?.pollutionFacilityScale ?? 1;
        const op = p?.pollutionFacilityOpacity ?? 0.6;
        return {
          "circle-color": SEVERITY_COLOR_EXPR as unknown as string,
          "circle-radius": [
            "interpolate", ["linear"], ["zoom"],
            0, ["*", s, ["+", 0.7, ["*", 0.35, ["coalesce", ["to-number", ["get", "max_sev"]], 0]]]],
            5, ["*", s, ["+", 1.2, ["*", 0.7, ["coalesce", ["to-number", ["get", "max_sev"]], 0]]]],
            11, ["*", s, ["+", 2.5, ["*", 1.3, ["coalesce", ["to-number", ["get", "max_sev"]], 0]]]],
            14, ["*", s, ["+", 4, ["*", 2, ["coalesce", ["to-number", ["get", "max_sev"]], 0]]]],
          ] as unknown as number,
          "circle-opacity": op,
          "circle-stroke-width": ["case", [">=", ["coalesce", ["to-number", ["get", "max_sev"]], 0], 3], 0.8, 0] as unknown as number,
          "circle-stroke-color": "#ffffff",
          "circle-blur": 0.15,
        };
      },
    }],
  },

  // 污染裁處事件（重大亮點）— 色 = event_medium；大小 = penalty_money；filter 由 severity_event 切出
  {
    id: "pollutionPenaltyCritical",
    sourceUrl: "./geo/pollution_penalties.pmtiles",
    sourceId: "pollution-penalty",
    pmtiles: { sourceLayer: "pollution_penalties", minzoom: 5, maxzoom: 14 },
    layers: [
      denseHeatmapLayer({ suffix: "critical-heatmap", pointsFromZoom: DENSE_FROM.pollutionPenaltyCritical, intensity: 0.3, opacity: { layer: "pollutionPenaltyCritical", param: "pollutionPenaltyOpacity" }, filter: PENALTY_CRITICAL_FILTER }), {
      suffix: "critical-circle",
      type: "circle",
      minzoom: DENSE_FROM.pollutionPenaltyCritical,
      filter: PENALTY_CRITICAL_FILTER,
      paint: (_isDark, p) => {
        const s = p?.pollutionPenaltyScale ?? 1;
        const op = p?.pollutionPenaltyOpacity ?? 0.6;
        return {
          "circle-color": PENALTY_MEDIUM_COLOR_EXPR as unknown as string,
          // 大小 ∝ 罰鍰：以 log10(penalty_money) 為主軸，**全 zoom（含拉到全台 z5）都反映金額**。
          // moneyR = 依 log10 罰鍰映射基礎半徑（1萬→~2px．．．4億→~11px），再乘 zoom 微幅放大 + 使用者 scale。
          //   moneyLog: 4(1萬)→3(3萬)→…→8.65(4.4億)；clamp 於 [3,9] 對應 [2,11]px。
          "circle-radius": (() => {
            const moneyR: unknown[] = [
              "interpolate", ["linear"],
              ["log10", ["max", 10, ["coalesce", ["to-number", ["get", "penalty_money"]], 10]]],
              3, 2,   // ≤1千
              4, 3,   // 1萬
              5, 4.5, // 10萬
              6, 6.5, // 100萬
              7, 8.5, // 1千萬
              9, 11,  // ≥1億
            ];
            // Mapbox 規則：["zoom"] 必須是 paint property 的 top-level step/interpolate input；
            // 因此不要把 zoom interpolate 包進 ["*", ...]，否則整層 addLayer 會失敗。
            return [
              "interpolate", ["linear"], ["zoom"],
              5, ["*", s, 0.85, moneyR],
              10, ["*", s, 1.1, moneyR],
              14, ["*", s, 1.6, moneyR],
            ] as unknown as number;
          })(),
          "circle-opacity": op,
          "circle-stroke-width": [
            "case",
            ["any",
              ["==", ["coalesce", ["to-number", ["get", "is_continuous"]], 0], 1],
              ["==", ["coalesce", ["to-number", ["get", "is_stop_order"]], 0], 1],
            ],
            1.2,
            0.7,
          ] as unknown as number,
          "circle-stroke-color": "#fee2e2",
          "circle-blur": 0.08,
        };
      },
    }],
  },

  // 污染裁處事件（一般背景）— high + normal，淡色小點，與重大層分 toggle
  {
    id: "pollutionPenaltyGeneral",
    sourceUrl: "./geo/pollution_penalties.pmtiles",
    sourceId: "pollution-penalty",
    pmtiles: { sourceLayer: "pollution_penalties", minzoom: 5, maxzoom: 14 },
    layers: [
      denseHeatmapLayer({ suffix: "general-heatmap", pointsFromZoom: DENSE_FROM.pollutionPenaltyGeneral, intensity: 0.1, opacity: { layer: "pollutionPenaltyGeneral", param: "pollutionPenaltyOpacity" }, filter: PENALTY_GENERAL_FILTER }), {
      suffix: "general-circle",
      type: "circle",
      minzoom: DENSE_FROM.pollutionPenaltyGeneral,
      filter: PENALTY_GENERAL_FILTER,
      paint: (_isDark, p) => {
        const s = p?.pollutionPenaltyScale ?? 1;
        const op = p?.pollutionPenaltyOpacity ?? 0.6;
        return {
          "circle-color": PENALTY_MEDIUM_COLOR_EXPR as unknown as string,
          "circle-radius": [
            "interpolate", ["linear"], ["zoom"],
            5, ["*", s, ["case", ["==", ["get", "severity_event"], "high"], 1.8, 0.9]],
            10, ["*", s, ["case", ["==", ["get", "severity_event"], "high"], 2.6, 1.4]],
            14, ["*", s, ["case", ["==", ["get", "severity_event"], "high"], 4.0, 2.2]],
          ] as unknown as number,
          "circle-opacity": [
            "case",
            ["==", ["get", "severity_event"], "high"], op * 0.45,
            op * 0.28,
          ] as unknown as number,
          "circle-stroke-width": 0,
          "circle-blur": 0.25,
        };
      },
    }],
  },

  // 污染裁處事件（移動污染）— 車輛排煙 / 空品維護區等，預設關閉
  {
    id: "pollutionPenaltyMobile",
    sourceUrl: "./geo/pollution_penalties.pmtiles",
    sourceId: "pollution-penalty",
    pmtiles: { sourceLayer: "pollution_penalties", minzoom: 5, maxzoom: 14 },
    layers: [
      denseHeatmapLayer({ suffix: "mobile-heatmap", pointsFromZoom: DENSE_FROM.pollutionPenaltyMobile, intensity: 0.15, opacity: { layer: "pollutionPenaltyMobile", param: "pollutionPenaltyOpacity" }, filter: PENALTY_MOBILE_FILTER }), {
      suffix: "mobile-circle",
      type: "circle",
      minzoom: DENSE_FROM.pollutionPenaltyMobile,
      filter: PENALTY_MOBILE_FILTER,
      paint: (_isDark, p) => {
        const s = p?.pollutionPenaltyScale ?? 1;
        const op = p?.pollutionPenaltyOpacity ?? 0.6;
        return {
          "circle-color": PENALTY_SEVERITY_COLORS.mobile,
          "circle-radius": [
            "interpolate", ["linear"], ["zoom"],
            5, ["*", s, 0.9],
            10, ["*", s, 1.5],
            14, ["*", s, 2.6],
          ] as unknown as number,
          "circle-opacity": op * 0.55,
          "circle-stroke-width": 0,
          "circle-blur": 0.18,
        };
      },
    }],
  },

  // 污染場址（S4 確認污染）— 深色方形觀感（circle + stroke），可選只看列管中
  {
    id: "pollutionSite",
    sourceUrl: "./geo/pollution_sites.pmtiles",
    sourceId: "pollution-site",
    pmtiles: { sourceLayer: "pollution_sites", minzoom: 0, maxzoom: 14 },
    layers: [{
      suffix: "circle",
      type: "circle",
      minzoom: 0,
      paint: (_isDark, p) => {
        const s = p?.pollutionSiteScale ?? 1;
        const op = p?.pollutionSiteOpacity ?? 0.8;
        return {
          // 仍列管（is_active=1）用亮紅描邊突顯，已解除用灰
          "circle-color": ["case", ["==", ["coalesce", ["to-number", ["get", "is_active"]], 0], 1], "#dc2626", "#6b7280"] as unknown as string,
          "circle-radius": [
            "interpolate", ["linear"], ["zoom"],
            0, ["*", s, 1.2],
            5, ["*", s, 2],
            11, ["*", s, 4],
            14, ["*", s, 7],
          ] as unknown as number,
          "circle-opacity": op,
          "circle-stroke-width": 1.2,
          "circle-stroke-color": ["case", ["==", ["coalesce", ["to-number", ["get", "is_active"]], 0], 1], "#fecaca", "#9ca3af"] as unknown as string,
          "circle-blur": 0.1,
        };
      },
    }],
  },

  // ─── 🧳 觀光 Tourism ───────────────────────────────────────────────
  // 12 層：點層仿 postOffices（glow+circle，中性白/黑描邊）；面層仿 activeFaults（glow+fill+line）。
  // 分色 hex / 熱度色帶 / 三態日期比較 見 tourism-spec.md；WP-C 圖例硬編需與此一致。

  // 1. 觀光景點 Attractions（旗艦，~6,070 點，1k~10k 半徑 3→6）
  // circle-color 依 tourAttractionsModeIdx：0=category 五值 match / 1=annual_visitors_2024 熱度 log10。
  {
    id: "tourAttractions",
    sourceUrl: "./tourism/attractions_national_v2.geojson",
    sourceId: "tour-attractions",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        suffix: "glow", type: "circle",
        paint: (_isDark, p) => {
          const scale = p?.tourAttractionsScale ?? 1;
          const color = p?.tourAttractionsModeIdx === 1 ? TOUR_ATTRACTIONS_HEAT_COLOR : TOUR_ATTRACTIONS_CATEGORY_COLOR;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 6 * scale, 12, 12 * scale],
            "circle-blur": 1,
            "circle-color": color,
            "circle-opacity": 0.12,
          };
        },
      },
      {
        suffix: "circle", type: "circle",
        paint: (isDark, p) => {
          const scale = p?.tourAttractionsScale ?? 1;
          const opacity = p?.tourAttractionsOpacity ?? 0.8;
          const color = p?.tourAttractionsModeIdx === 1 ? TOUR_ATTRACTIONS_HEAT_COLOR : TOUR_ATTRACTIONS_CATEGORY_COLOR;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 3 * scale, 12, 6 * scale],
            "circle-color": color,
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.3, 14, 1],
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },

  // 2. 溫泉露頭 Hot Springs（150 點，單色，<1k 半徑 4→8）
  {
    id: "tourHotSprings",
    sourceUrl: "./tourism/hot_springs_national.geojson",
    sourceId: "tour-hot-springs",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        suffix: "glow", type: "circle",
        paint: (_isDark, p) => {
          const scale = p?.tourHotSpringsScale ?? 1;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 7 * scale, 12, 14 * scale],
            "circle-blur": 1,
            "circle-color": "#d81b60",
            "circle-opacity": 0.12,
          };
        },
      },
      {
        suffix: "circle", type: "circle",
        paint: (isDark, p) => {
          const scale = p?.tourHotSpringsScale ?? 1;
          const opacity = p?.tourHotSpringsOpacity ?? 0.85;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 4 * scale, 12, 8 * scale],
            "circle-color": "#d81b60",
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.3, 14, 1],
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },

  // 3. 溫泉露頭區 Hot Spring Zones（16 面，Polygon，仿 activeFaults glow+fill+line；只 opacity）
  {
    id: "tourHotSpringZones",
    sourceUrl: "./tourism/hot_spring_zones_national.geojson",
    sourceId: "tour-hot-spring-zones",
    layers: [
      {
        suffix: "glow", type: "line",
        paint: (isDark, p) => ({
          "line-color": isDark ? "#c2185b" : "#880e4f",
          "line-width": 8,
          "line-blur": 6,
          "line-opacity": 0.12 * (p?.tourHotSpringZonesOpacity ?? 0.5),
        }),
      },
      {
        suffix: "fill", type: "fill",
        paint: (isDark, p) => ({
          "fill-color": isDark ? "#c2185b" : "#880e4f",
          "fill-opacity": 0.35 * (p?.tourHotSpringZonesOpacity ?? 0.5),
        }),
      },
      {
        suffix: "line", type: "line",
        paint: (isDark, p) => ({
          "line-color": isDark ? "#c2185b" : "#880e4f",
          "line-width": 1,
          "line-opacity": 0.7 * (p?.tourHotSpringZonesOpacity ?? 0.5),
        }),
      },
    ],
  },

  // 4. 國家風景區 National Scenic Areas（12 面，Polygon，仿 activeFaults；只 opacity）
  {
    id: "tourScenicAreas",
    sourceUrl: "./tourism/national_scenic_areas_national.geojson",
    sourceId: "tour-scenic-areas",
    layers: [
      {
        suffix: "glow", type: "line",
        paint: (isDark, p) => ({
          "line-color": isDark ? "#26a69a" : "#00695c",
          "line-width": 8,
          "line-blur": 6,
          "line-opacity": 0.12 * (p?.tourScenicAreasOpacity ?? 0.5),
        }),
      },
      {
        suffix: "fill", type: "fill",
        paint: (isDark, p) => ({
          "fill-color": isDark ? "#26a69a" : "#00695c",
          "fill-opacity": 0.35 * (p?.tourScenicAreasOpacity ?? 0.5),
        }),
      },
      {
        suffix: "line", type: "line",
        paint: (isDark, p) => ({
          "line-color": isDark ? "#26a69a" : "#00695c",
          "line-width": 1,
          "line-opacity": 0.7 * (p?.tourScenicAreasOpacity ?? 0.5),
        }),
      },
    ],
  },

  // 5. 文化資產 Heritage（2,894 點，category 三類同色系分色，1k~10k 半徑 3→6）
  {
    id: "tourHeritage",
    sourceUrl: "./tourism/heritage_national_v2.geojson",
    sourceId: "tour-heritage",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        suffix: "glow", type: "circle",
        paint: (_isDark, p) => {
          const scale = p?.tourHeritageScale ?? 1;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 6 * scale, 12, 12 * scale],
            "circle-blur": 1,
            "circle-color": TOUR_HERITAGE_CATEGORY_COLOR,
            "circle-opacity": 0.12,
          };
        },
      },
      {
        suffix: "circle", type: "circle",
        paint: (isDark, p) => {
          const scale = p?.tourHeritageScale ?? 1;
          const opacity = p?.tourHeritageOpacity ?? 0.8;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 3 * scale, 12, 6 * scale],
            "circle-color": TOUR_HERITAGE_CATEGORY_COLOR,
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.3, 14, 1],
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },

  // ── 🛕 宗教 Religion（第 36 主題，2026-08-02）──
  // temples 走 PMTiles（19,201 點、4.1MB；GeoJSON 版 25MB 太重），其餘 4 層 + 百景走 GeoJSON。
  // 分色/篩選 SSOT = religionTypes.ts。三層（temples/churches/ancestralHalls）有 in_moi_registry
  // 雙態 filter；temples 另有 deity_family 9 族 filter（兩個 select 取交集）。
  // ⚠️ deity_family 是上游 pipeline 算好的欄位——Mapbox match 沒 regex，
  //    1,950 種 main_deity 不可能在前端歸併（見 taipei-gis-analytics deity_family.py）。
  {
    id: "religionTemples",
    sourceUrl: "./religion/temples.pmtiles",
    sourceId: "religion-temples",
    pmtiles: { sourceLayer: "temples", minzoom: 5, maxzoom: 14 },
    rebuildOnParamChange: ["heatmap", "circle"],
    attribution: "資料來源：內政部全國宗教資訊系統、文化部文化資產局 | © OpenStreetMap contributors (ODbL)",
    layers: [
      denseHeatmapLayer({ pointsFromZoom: DENSE_FROM.religionTemples, intensity: 2, opacity: { layer: "religionTemples", param: "religionTemplesOpacity" }, filter: (p) => templeFilter(p?.religionTemplesRegistryIdx ?? 0, p?.religionTemplesDeityMask ?? 511) }),
      {
        suffix: "circle",
        type: "circle", minzoom: DENSE_FROM.religionTemples,
        filter: (p) => templeFilter(p?.religionTemplesRegistryIdx ?? 0, p?.religionTemplesDeityMask ?? 511),
        paint: (isDark, p) => {
          const scale = p?.religionTemplesScale ?? 1;
          const opacity = p?.religionTemplesOpacity ?? 0.75;
          return {
            // 1k~10k 級距的密度 baseline（19k 點）：z6 2.5px → z12 5.5px
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 2.5 * scale, 12, 5.5 * scale],
            "circle-color": deityFamilyColorExpr(),
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.7)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.2, 14, 0.8],
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },
  {
    id: "religionChurches",
    sourceUrl: "./religion/churches.geojson",
    sourceId: "religion-churches",
    rebuildOnParamChange: ["circle"],
    attribution: "資料來源：內政部全國宗教資訊系統、文化部文化資產局 | © OpenStreetMap contributors (ODbL)",
    layers: [
      {
        suffix: "circle",
        type: "circle",
        filter: (p) => registryModeFilter(p?.religionChurchesRegistryIdx ?? 0),
        paint: (isDark, p) => {
          const scale = p?.religionChurchesScale ?? 1;
          const opacity = p?.religionChurchesOpacity ?? 0.8;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 3 * scale, 12, 6 * scale],
            "circle-color": RELIGION_LAYER_COLORS.religionChurches,
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.7)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.3, 14, 1],
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },
  {
    id: "religionAncestralHalls",
    sourceUrl: "./religion/ancestral_halls.geojson",
    sourceId: "religion-ancestral-halls",
    rebuildOnParamChange: ["circle"],
    attribution: "資料來源：內政部全國宗教資訊系統、文化部文化資產局",
    layers: [
      {
        suffix: "circle",
        type: "circle",
        // ⚠️ 本層 in_moi_registry=false 的 96 筆語意是「文資祠堂」不是 OSM（選項標籤另寫）
        filter: (p) => registryModeFilter(p?.religionAncestralHallsRegistryIdx ?? 0),
        paint: (isDark, p) => {
          const scale = p?.religionAncestralHallsScale ?? 1;
          const opacity = p?.religionAncestralHallsOpacity ?? 0.9;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 4 * scale, 12, 8 * scale],
            "circle-color": ancestralHallColorExpr(),
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.7)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.4, 14, 1.2],
            "circle-stroke-opacity": opacity * 0.75,
          };
        },
      },
    ],
  },
  {
    id: "religionFoundations",
    sourceUrl: "./religion/foundations.geojson",
    sourceId: "religion-foundations",
    rebuildOnParamChange: ["circle"],
    attribution: "資料來源：內政部全國宗教資訊系統、文化部文化資產局",
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, p) => {
          const scale = p?.religionFoundationsScale ?? 1;
          const opacity = p?.religionFoundationsOpacity ?? 0.9;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 4 * scale, 12, 8 * scale],
            "circle-color": RELIGION_LAYER_COLORS.religionFoundations,
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.7)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.4, 14, 1.2],
            "circle-stroke-opacity": opacity * 0.75,
          };
        },
      },
    ],
  },
  {
    id: "religionOtherWorship",
    sourceUrl: "./religion/other_worship.geojson",
    sourceId: "religion-other-worship",
    rebuildOnParamChange: ["circle"],
    attribution: "資料來源：內政部全國宗教資訊系統、文化部文化資產局 | © OpenStreetMap contributors (ODbL)",
    layers: [
      {
        suffix: "circle",
        type: "circle",
        paint: (isDark, p) => {
          const scale = p?.religionOtherWorshipScale ?? 1;
          const opacity = p?.religionOtherWorshipOpacity ?? 0.8;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 3 * scale, 12, 6 * scale],
            "circle-color": RELIGION_LAYER_COLORS.religionOtherWorship,
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.7)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.3, 14, 1],
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },
  // 宗教百景（100 點，單色，<1k 半徑 4→8）——2026-08-02 自觀光群搬來並更名（原 tourReligion），
  // 資料路徑同步改到 ./religion/top100.geojson（上游 religion.top100）
  {
    id: "religionTop100",
    sourceUrl: "./religion/top100.geojson",
    sourceId: "religion-top100",
    rebuildOnParamChange: ["glow", "circle"],
    attribution: "資料來源：內政部宗教及禮制司",
    layers: [
      {
        suffix: "glow", type: "circle",
        paint: (_isDark, p) => {
          const scale = p?.religionTop100Scale ?? 1;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 7 * scale, 12, 14 * scale],
            "circle-blur": 1,
            "circle-color": RELIGION_LAYER_COLORS.religionTop100,
            "circle-opacity": 0.12,
          };
        },
      },
      {
        suffix: "circle", type: "circle",
        paint: (isDark, p) => {
          const scale = p?.religionTop100Scale ?? 1;
          const opacity = p?.religionTop100Opacity ?? 0.85;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 4 * scale, 12, 8 * scale],
            "circle-color": RELIGION_LAYER_COLORS.religionTop100,
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.3, 14, 1],
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },

  // ── ⚰️ 殯葬 Funeral（第 37 主題，2026-08-05）──
  //
  // 🔴 A／B／C 三源**分開不合併**（用戶拍板）：A 官方名冊點、B OSM 墓區面（ODbL）、
  //    C 都計法定用地面。三組各自獨立 toggle，讓使用者自己看見「實際使用 vs 法定劃設」的差異。
  // 分色/篩選 SSOT = funeralTypes.ts。第 5 層 funeralOperatorDensity 無幾何
  // （join 鄉鎮界 PMTiles + feature-state），通用 registry 路徑不支援 promoteId
  // → 走專屬 hook useFuneralDensityLayer（同 useRoadCongestionLayer 慣例）。
  {
    id: "funeralFacilities",
    sourceUrl: "./funeral/funeral_facilities.geojson",
    sourceId: "funeral-facilities",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        filter: (p) => facilityFilter(
          p?.funeralFacilitiesTypeIdx ?? 0,
          p?.funeralFacilitiesPrecisionIdx ?? 0,
        ),
        paint: (isDark, p) => {
          const scale = p?.funeralFacilitiesScale ?? 1;
          const opacity = p?.funeralFacilitiesOpacity ?? 0.8;
          return {
            // 1k~10k 級距的密度 baseline（3.7k 點）：z6 3px → z12 6px
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 3 * scale, 12, 6 * scale],
            "circle-color": facilityTypeColorExpr(),
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.7)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.3, 14, 1],
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },
  {
    id: "funeralOperators",
    sourceUrl: "./funeral/funeral_operators.geojson",
    sourceId: "funeral-operators",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        // ⚠️ statusIdx 0（預設）= 仍營業 —— 不濾會多畫 1,664 個已失效業者（見 funeralTypes）
        filter: (p) => operatorFilter(
          p?.funeralOperatorsStatusIdx ?? 0,
          p?.funeralOperatorsPrecisionIdx ?? 0,
        ),
        paint: (isDark, p) => {
          const scale = p?.funeralOperatorsScale ?? 1;
          const opacity = p?.funeralOperatorsOpacity ?? 0.8;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 2.5 * scale, 12, 5.5 * scale],
            "circle-color": operatorEntityColorExpr(),
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.7)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.2, 14, 0.8],
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },
  // B 源：OSM 墓區面（3,229 面，中位數 1.10 ha）。單色 + 描邊；小面在低 zoom 幾乎看不見，
  // 故 line 給到 1.4px。🔴 ODbL → LegendPanel + popup 都標 © OpenStreetMap contributors。
  {
    id: "cemeteryOsm",
    sourceUrl: "./funeral/cemetery_osm.pmtiles",
    sourceId: "cemetery-osm",
    pmtiles: { sourceLayer: "cemetery_osm", minzoom: 6, maxzoom: 14 },
    rebuildOnParamChange: ["fill", "line"],
    layers: [
      {
        suffix: "fill",
        type: "fill",
        paint: (_isDark, p) => ({
          "fill-color": FUNERAL_LAYER_COLORS.cemeteryOsm,
          "fill-opacity": p?.cemeteryOsmOpacity ?? 0.45,
        }),
      },
      {
        suffix: "line",
        type: "line",
        paint: (_isDark, p) => ({
          "line-color": FUNERAL_LAYER_COLORS.cemeteryOsm,
          "line-width": ["interpolate", ["linear"], ["zoom"], 8, 0.4, 15, 1.4],
          "line-opacity": (p?.cemeteryOsmOpacity ?? 0.45) * 0.9,
        }),
      },
    ],
  },
  // C 源：都市計畫墓葬類法定用地（114 面 / 702.6 ha）。
  // ⚠️ 只有臺北（12）＋新北（102）—— 其他 20 縣市空白是正常的，不是資料壞掉。
  // 與 B 源刻意用**不同色系**（暖棕 vs 綠）：同時開啟時要看得出「法定劃設 ≠ 實際使用」。
  {
    id: "cemeteryZoning",
    sourceUrl: "./funeral/cemetery_zoning.geojson",
    sourceId: "cemetery-zoning",
    rebuildOnParamChange: ["fill", "line"],
    layers: [
      {
        suffix: "fill",
        type: "fill",
        paint: (_isDark, p) => ({
          "fill-color": cemeteryZoningColorExpr(),
          "fill-opacity": p?.cemeteryZoningOpacity ?? 0.55,
        }),
      },
      {
        suffix: "line",
        type: "line",
        paint: (_isDark, p) => ({
          "line-color": cemeteryZoningColorExpr(),
          "line-width": ["interpolate", ["linear"], ["zoom"], 8, 0.5, 15, 1.6],
          "line-opacity": (p?.cemeteryZoningOpacity ?? 0.55) * 0.9,
        }),
      },
    ],
  },

  // ══════════════════════════════════════════════════════════════
  // 🤝 社福長照 Welfare（第 40 主題）
  // 上游契約：taipei-gis-analytics/docs/handoff/welfare-layers.md
  // 分色/篩選/精度 SSOT = welfareTypes.ts（三個 🔴 陷阱寫在該檔檔頭）
  //
  // 9 層都是靜態 GeoJSON 點層、走通用 registry 路徑（無 loader / hook / CustomLayer）。
  // 排序 = 點數由多到少 —— 後面的畫在上面，所以小而稀的層（心衛 70／公部門 151）
  // 不會被三千點的長照機構蓋掉。
  //
  // 9 層共通的兩件事：
  //   1. `welfareFilter(precisionIdx, extra?)` —— 精度篩選 ＋ 可選的層內分類條件
  //   2. `welfarePrecisionOpacityExpr` / `welfarePrecisionStrokeWidthExpr` ——
  //      z≥15 時把 98 筆 `coord_precision === "approximate"`（路段／區中心）
  //      淡化＋加粗描邊變空心圈。**不刪點**：那些機構真的存在，只是地址解不到門牌。
  //
  // ⚠️ 床數／核定量欄位上游給的都是**字串**且**可能整個 key 不存在**
  //    （空值在匯出時被拿掉）→ 一律走 welfareTypes 的 `to-number` + `coalesce` 版本。
  // ══════════════════════════════════════════════════════════════

  // 🔴 立案體系，**不是** medLTC 的特約單位（交集僅 2,365，不可 UNION）。
  {
    id: "welfareLtcInstitutions",
    sourceUrl: "./welfare/ltc_institutions_national.geojson",
    sourceId: "welfare-ltc-institutions",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        filter: (p) => welfareFilter(
          p?.welfareLtcInstitutionsPrecisionIdx ?? 0,
          ltcServiceFilter(p?.welfareLtcInstitutionsTypeIdx ?? 0),
        ),
        paint: (isDark, p) => {
          const scale = p?.welfareLtcInstitutionsScale ?? 1;
          const opacity = p?.welfareLtcInstitutionsOpacity ?? 0.8;
          return {
            // 1k~10k 級距的 UX baseline（layer-onboarding Step 3）：z6 3px → z12 6px
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 3 * scale, 12, 6 * scale],
            "circle-color": ltcServiceColorExpr(),
            "circle-opacity": welfarePrecisionOpacityExpr(opacity),
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.7)",
            "circle-stroke-width": welfarePrecisionStrokeWidthExpr(),
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },

  // 護理機構：nh_type 三分色 ＋ 半徑隨**總床數**（一般＋產後＋嬰兒室）。
  // ⚠️ 只用 beds_nh 會讓 989/1,499 縮成同一顆最小點（居家護理所本來就沒有床）。
  {
    id: "welfareNursingHomes",
    sourceUrl: "./welfare/nursing_homes_national.geojson",
    sourceId: "welfare-nursing-homes",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        filter: (p) => welfareFilter(
          p?.welfareNursingHomesPrecisionIdx ?? 0,
          nursingTypeFilter(p?.welfareNursingHomesTypeIdx ?? 0),
        ),
        paint: (isDark, p) => {
          const scale = p?.welfareNursingHomesScale ?? 1;
          const opacity = p?.welfareNursingHomesOpacity ?? 0.8;
          const beds = nursingBedsExpr();
          // sqrt 縮放：床數最大約 450 → sqrt ≈ 21，z12 半徑 3~13.6px。
          // 無床（居家護理所 732）落在基底 3px —— 這是誠實的，不是資料缺漏。
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"],
              6, ["*", scale, ["+", 2, ["*", 0.2, ["sqrt", beds]]]],
              12, ["*", scale, ["+", 3, ["*", 0.5, ["sqrt", beds]]]],
            ],
            "circle-color": nursingTypeColorExpr(),
            "circle-opacity": welfarePrecisionOpacityExpr(opacity),
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.7)",
            "circle-stroke-width": welfarePrecisionStrokeWidthExpr(),
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },

  // 托嬰中心：單色（層內只有 T0701 一種）。⚠️ 名單約 21 個月舊 —— 圖例與 popup 都標。
  {
    id: "welfareChildcare",
    sourceUrl: "./welfare/childcare_centers_national.geojson",
    sourceId: "welfare-childcare",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        filter: (p) => welfareFilter(p?.welfareChildcarePrecisionIdx ?? 0),
        paint: (isDark, p) => {
          const scale = p?.welfareChildcareScale ?? 1;
          const opacity = p?.welfareChildcareOpacity ?? 0.8;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 3 * scale, 12, 6 * scale],
            "circle-color": WELFARE_LAYER_COLORS.welfareChildcare,
            "circle-opacity": welfarePrecisionOpacityExpr(opacity),
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.7)",
            "circle-stroke-width": welfarePrecisionStrokeWidthExpr(),
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },

  // 兒少服務：三類混裝（早療 1,084／親子館 196／兒少安置 116）用 welfare_class 分色。
  {
    id: "welfareChildServices",
    sourceUrl: "./welfare/child_services_national.geojson",
    sourceId: "welfare-child-services",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        filter: (p) => welfareFilter(
          p?.welfareChildServicesPrecisionIdx ?? 0,
          childServiceFilter(p?.welfareChildServicesClassIdx ?? 0),
        ),
        paint: (isDark, p) => {
          const scale = p?.welfareChildServicesScale ?? 1;
          const opacity = p?.welfareChildServicesOpacity ?? 0.8;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 3 * scale, 12, 6 * scale],
            "circle-color": childServiceColorExpr(),
            "circle-opacity": welfarePrecisionOpacityExpr(opacity),
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.7)",
            "circle-stroke-width": welfarePrecisionStrokeWidthExpr(),
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },

  // 老人住宿機構：attr_type 公私別分色 ＋ 半徑隨核定床數（最大 602 → sqrt ≈ 24.5）。
  {
    id: "welfareElderlyHomes",
    sourceUrl: "./welfare/elderly_care_homes_national_v2.geojson",
    sourceId: "welfare-elderly-homes",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        filter: (p) => welfareFilter(p?.welfareElderlyHomesPrecisionIdx ?? 0),
        paint: (isDark, p) => {
          const scale = p?.welfareElderlyHomesScale ?? 1;
          const opacity = p?.welfareElderlyHomesOpacity ?? 0.8;
          const beds = elderlyBedsExpr();
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"],
              6, ["*", scale, ["+", 2, ["*", 0.18, ["sqrt", beds]]]],
              12, ["*", scale, ["+", 3, ["*", 0.45, ["sqrt", beds]]]],
            ],
            "circle-color": elderlyAttrColorExpr(),
            "circle-opacity": welfarePrecisionOpacityExpr(opacity),
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.7)",
            "circle-stroke-width": welfarePrecisionStrokeWidthExpr(),
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },

  // 社福團體：⚠️ **組織**不是服務設施（地址多為辦公室）→ 灰色、較小、較淡，
  // 視覺上刻意不與服務據點爭焦點。不可拿來做可近性分析。
  {
    id: "welfareSocialWorkOrgs",
    sourceUrl: "./welfare/social_work_orgs_national.geojson",
    sourceId: "welfare-social-work-orgs",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        filter: (p) => welfareFilter(p?.welfareSocialWorkOrgsPrecisionIdx ?? 0),
        paint: (isDark, p) => {
          const scale = p?.welfareSocialWorkOrgsScale ?? 1;
          const opacity = p?.welfareSocialWorkOrgsOpacity ?? 0.7;
          return {
            // ⚠️ **刻意偏離 UX baseline**（<1k 應是 4/8px @0.9）—— 上游明確不建議把
            //    「組織」放進服務可近性地圖，故縮小＋降透明度，不與服務據點爭焦點。
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 2.6 * scale, 12, 5 * scale],
            "circle-color": WELFARE_LAYER_COLORS.welfareSocialWorkOrgs,
            "circle-opacity": welfarePrecisionOpacityExpr(opacity),
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.7)",
            "circle-stroke-width": welfarePrecisionStrokeWidthExpr(),
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },

  // 身障機構：使用率（實際安置／核定量）分色 —— 全主題最有故事的欄位。
  // 🔴 88 筆分母為 0 或整組欄位不存在 → 灰色「無核定量資料」。
  //    表達式已在 welfareTypes 先 case 擋掉分母 0（Mapbox 除以 0 得 Infinity 不報錯，
  //    不擋會讓那 88 筆全落進「超過 100%」桶，畫出「全台身障機構嚴重超收」的假象）。
  {
    id: "welfareDisability",
    sourceUrl: "./welfare/disability_facilities_national.geojson",
    sourceId: "welfare-disability",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        filter: (p) => welfareFilter(p?.welfareDisabilityPrecisionIdx ?? 0),
        paint: (isDark, p) => {
          const scale = p?.welfareDisabilityScale ?? 1;
          const opacity = p?.welfareDisabilityOpacity ?? 0.9;
          return {
            // 百點級距（334 點）：z6 4px → z12 8px
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 4 * scale, 12, 8 * scale],
            "circle-color": disabilityUsageColorExpr(),
            "circle-opacity": welfarePrecisionOpacityExpr(opacity),
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.7)",
            "circle-stroke-width": welfarePrecisionStrokeWidthExpr(),
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },

  // 公部門社福據點：⚠️ 已排除 T0103 社福服務中心（既有 welfareCenters 圖層）
  // → 兩層零重疊，可同時開；要算「全部公部門據點」記得加回 welfareCenters 的 162 筆。
  {
    id: "welfareGovOffices",
    sourceUrl: "./welfare/welfare_gov_offices_national.geojson",
    sourceId: "welfare-gov-offices",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        filter: (p) => welfareFilter(p?.welfareGovOfficesPrecisionIdx ?? 0),
        paint: (isDark, p) => {
          const scale = p?.welfareGovOfficesScale ?? 1;
          const opacity = p?.welfareGovOfficesOpacity ?? 0.9;
          return {
            // <1k 級距的 UX baseline：z6 4px → z12 8px
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 4 * scale, 12, 8 * scale],
            "circle-color": WELFARE_LAYER_COLORS.welfareGovOffices,
            "circle-opacity": welfarePrecisionOpacityExpr(opacity),
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.7)",
            "circle-stroke-width": welfarePrecisionStrokeWidthExpr(),
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },

  // 心理衛生機構：70 點，sub_code 五類分色（本主題最小層 → 排最後畫最上面）。
  {
    id: "welfareMentalHealth",
    sourceUrl: "./welfare/mental_health_facilities_national.geojson",
    sourceId: "welfare-mental-health",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle",
        type: "circle",
        filter: (p) => welfareFilter(p?.welfareMentalHealthPrecisionIdx ?? 0),
        paint: (isDark, p) => {
          const scale = p?.welfareMentalHealthScale ?? 1;
          const opacity = p?.welfareMentalHealthOpacity ?? 0.9;
          return {
            // <1k 級距的 UX baseline：z6 4px → z12 8px
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 4 * scale, 12, 8 * scale],
            "circle-color": mentalHealthColorExpr(),
            "circle-opacity": welfarePrecisionOpacityExpr(opacity),
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.7)",
            "circle-stroke-width": welfarePrecisionStrokeWidthExpr(),
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },

  // ══════════════════════════════════════════════════════════════
  // 🎓 教育 Education（第 38 主題）
  // 上游契約：taipei-gis-analytics/docs/handoff/education-layers.md
  // 總覽層 `schools` 在本檔上方（保留原 z-order）；分色/篩選 SSOT = educationTypes.ts
  // ══════════════════════════════════════════════════════════════

  // 1. 校地面 campus_polygon —— 4,336 面，config 層濾除 non_school 12 筆後渲染 4,324。
  // 🔴 切片 minzoom=8，zoom 8 以下完全不顯示；澎湖/金門 0 筆（來源 119 分帶死鏈）。兩者圖例已註明。
  {
    id: "eduCampusPolygon",
    sourceUrl: "./education/campus_polygon_v2.pmtiles",
    sourceId: "edu-campus",
    pmtiles: {
      sourceLayer: "campus_polygon",
      minzoom: CAMPUS_PMTILES_MINZOOM,
      maxzoom: CAMPUS_PMTILES_MAXZOOM,
    },
    // config 層 filter → fill / line 兩層都吃到（上游刻意保留標記，濾除是前端責任）
    filter: CAMPUS_NON_SCHOOL_FILTER,
    layers: [
      {
        suffix: "fill", type: "fill",
        paint: (_isDark, p) => ({
          "fill-color": campusLevelColorExpr("#90a4ae"),
          "fill-opacity": p?.eduCampusPolygonOpacity ?? 0.35,
        }),
      },
      {
        suffix: "line", type: "line",
        paint: (_isDark, p) => ({
          "line-color": campusLevelColorExpr("#90a4ae"),
          "line-width": ["interpolate", ["linear"], ["zoom"], 8, 0.3, 15, 1.2],
          "line-opacity": (p?.eduCampusPolygonOpacity ?? 0.35) * 0.9,
        }),
      },
    ],
  },

  // 1b. 校地**面積**面量圖 —— 與上面 eduCampusPolygon **同一份切片、同一個 sourceId**
  // （4.36 MB 只下載一次），差別只在讀法：那層按學制分色，這層按 area_ha 分 5 級。
  // 面量圖不畫描邊（UX baseline：熱區/密度圖 outline 0），避免干擾色階閱讀。
  {
    id: "eduCampusArea",
    sourceUrl: "./education/campus_polygon_v2.pmtiles",
    sourceId: "edu-campus",
    pmtiles: {
      sourceLayer: "campus_polygon",
      minzoom: CAMPUS_PMTILES_MINZOOM,
      maxzoom: CAMPUS_PMTILES_MAXZOOM,
    },
    filter: CAMPUS_NON_SCHOOL_FILTER,
    layers: [
      {
        suffix: "area-fill", type: "fill",
        paint: (_isDark, p) => ({
          "fill-color": campusAreaColorExpr(),
          "fill-opacity": p?.eduCampusAreaOpacity ?? 0.55,
        }),
      },
    ],
  },

  // 2-3. 國中小學區面 —— 860 面拆兩個 toggle（國小 621／國中 239）。
  // 兩級的面**完全疊合**（同一個里同時有國小與國中學區），合成一個 toggle 會糊成一片，
  // 故拆開讓使用者獨立開關；兩者共用 sourceId 與 opacity param，切片只下載一次。
  // 🔴 這層不是精確邊界：淡色 = village_partial（該里只有部分鄰屬本校，654 面），
  //    面與面重疊是制度事實（共同學區 292 面），**不要 dedup**。詳見 educationTypes。
  // 🔴 僅臺北／新北／臺中／新竹市 4 縣市有公告，另 11 縣市無資料 ≠ 無學區（圖例已標）。
  {
    id: "eduDistrictElementary",
    sourceUrl: "./education/school_district_k12.pmtiles",
    sourceId: "edu-district-k12",
    pmtiles: {
      sourceLayer: "school_district_k12",
      minzoom: DISTRICT_K12_PMTILES_MINZOOM,
      maxzoom: DISTRICT_K12_PMTILES_MAXZOOM,
    },
    layers: [
      {
        suffix: "elementary-fill", type: "fill",
        filter: districtLevelFilter("elementary"),
        paint: (_isDark, p) => ({
          "fill-color": districtPrecisionColorExpr("elementary"),
          "fill-opacity": p?.eduDistrictK12Opacity ?? 0.3,
        }),
      },
      {
        suffix: "elementary-line", type: "line",
        filter: districtLevelFilter("elementary"),
        paint: (_isDark, p) => ({
          "line-color": districtPrecisionColorExpr("elementary"),
          "line-width": ["interpolate", ["linear"], ["zoom"], 6, 0.3, 13, 1.0],
          "line-opacity": (p?.eduDistrictK12Opacity ?? 0.3) * 0.9,
        }),
      },
    ],
  },
  {
    id: "eduDistrictJunior",
    sourceUrl: "./education/school_district_k12.pmtiles",
    sourceId: "edu-district-k12",
    pmtiles: {
      sourceLayer: "school_district_k12",
      minzoom: DISTRICT_K12_PMTILES_MINZOOM,
      maxzoom: DISTRICT_K12_PMTILES_MAXZOOM,
    },
    layers: [
      {
        suffix: "junior-fill", type: "fill",
        filter: districtLevelFilter("junior"),
        paint: (_isDark, p) => ({
          "fill-color": districtPrecisionColorExpr("junior"),
          "fill-opacity": p?.eduDistrictK12Opacity ?? 0.3,
        }),
      },
      {
        suffix: "junior-line", type: "line",
        filter: districtLevelFilter("junior"),
        paint: (_isDark, p) => ({
          "line-color": districtPrecisionColorExpr("junior"),
          "line-width": ["interpolate", ["linear"], ["zoom"], 6, 0.3, 13, 1.0],
          "line-opacity": (p?.eduDistrictK12Opacity ?? 0.3) * 0.9,
        }),
      },
    ],
  },

  // 4. 高中就學區 15 面 —— ⚠️ **縣市級**，與上面兩層的里級完全不同粒度。
  // 15 色圖例列不完也沒語意 → 5 色循環，顏色只為區分相鄰區域。
  // 覆蓋全台的大面，opacity 預設壓到 0.18（照 UX baseline 的「行政區」級距）。
  {
    id: "eduDistrictSenior",
    sourceUrl: "./education/school_district_senior.geojson",
    sourceId: "edu-district-senior",
    layers: [
      {
        suffix: "fill", type: "fill",
        paint: (_isDark, p) => ({
          "fill-color": districtSeniorColorExpr(),
          "fill-opacity": p?.eduDistrictSeniorOpacity ?? 0.18,
        }),
      },
      {
        suffix: "line", type: "line",
        paint: (_isDark, p) => ({
          "line-color": districtSeniorColorExpr(),
          "line-width": ["interpolate", ["linear"], ["zoom"], 5, 0.6, 10, 2.0],
          "line-opacity": Math.min(1, (p?.eduDistrictSeniorOpacity ?? 0.18) * 3),
        }),
      },
    ],
  },

  // 5-9. 學校點位 5 分級 —— 同一份 schools.geojson，用 school_level fold 後 filter。
  // 2,656 + 964 + 508 + 159 + 28 = 4,315 = GeoJSON 總點數（9 種原始值全覆蓋，見 educationTypes）。
  {
    id: "eduSchoolElementary",
    sourceUrl: "./education/schools.geojson",
    sourceId: EDU_SCHOOLS_SOURCE,
    rebuildOnParamChange: ["elementary"],
    layers: [{
      suffix: "elementary", type: "circle",
      filter: schoolLevelFilter("elementary"),
      paint: eduSchoolCirclePaint(SCHOOL_LEVEL_COLORS.elementary),
    }],
  },
  {
    id: "eduSchoolJunior",
    sourceUrl: "./education/schools.geojson",
    sourceId: EDU_SCHOOLS_SOURCE,
    rebuildOnParamChange: ["junior"],
    layers: [{
      suffix: "junior", type: "circle",
      filter: schoolLevelFilter("junior"),
      paint: eduSchoolCirclePaint(SCHOOL_LEVEL_COLORS.junior),
    }],
  },
  {
    id: "eduSchoolSenior",
    sourceUrl: "./education/schools.geojson",
    sourceId: EDU_SCHOOLS_SOURCE,
    rebuildOnParamChange: ["senior"],
    layers: [{
      suffix: "senior", type: "circle",
      filter: schoolLevelFilter("senior"),
      paint: eduSchoolCirclePaint(SCHOOL_LEVEL_COLORS.senior),
    }],
  },
  {
    id: "eduSchoolUniversity",
    sourceUrl: "./education/schools.geojson",
    sourceId: EDU_SCHOOLS_SOURCE,
    rebuildOnParamChange: ["university"],
    layers: [{
      suffix: "university", type: "circle",
      filter: schoolLevelFilter("university"),
      paint: eduSchoolCirclePaint(SCHOOL_LEVEL_COLORS.university, 1.15),
    }],
  },
  {
    id: "eduSchoolSpecial",
    sourceUrl: "./education/schools.geojson",
    sourceId: EDU_SCHOOLS_SOURCE,
    rebuildOnParamChange: ["special"],
    layers: [{
      suffix: "special", type: "circle",
      filter: schoolLevelFilter("special"),
      // 只有 28 點，不放大在全台視野下找不到
      paint: eduSchoolCirclePaint(SCHOOL_LEVEL_COLORS.special, 1.35),
    }],
  },

  // 10. 偏遠地區學校 —— 1,152 點（偏遠 830／特偏 192／極偏 130），三級由淺黃到深橘。
  // ⚠️ `region_type` 這個 key 在全部 4,315 筆都存在、非偏遠的 3,163 筆值是 JSON null，
  //    所以 filter 必須用 match（REMOTE_SCHOOL_FILTER），寫 ["has","region_type"] 會全數命中。
  {
    id: "eduRemoteSchools",
    sourceUrl: "./education/schools.geojson",
    sourceId: EDU_SCHOOLS_SOURCE,
    rebuildOnParamChange: ["remote-halo", "remote-dot"],
    layers: [
      {
        suffix: "remote-halo", type: "circle",
        filter: REMOTE_SCHOOL_FILTER,
        paint: (_isDark, p) => {
          const scale = p?.schoolScale ?? 1;
          return {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              6, 4.5 * scale, 10, 8 * scale, 14, 13 * scale, 17, 20 * scale,
            ],
            "circle-blur": 0.7,
            "circle-color": regionTypeColorExpr("#ffd54f"),
            "circle-opacity": (p?.eduSchoolsOpacity ?? 0.85) * 0.35,
          };
        },
      },
      {
        suffix: "remote-dot", type: "circle",
        filter: REMOTE_SCHOOL_FILTER,
        paint: eduSchoolCirclePaint(regionTypeColorExpr("#ffd54f")),
      },
    ],
  },

  // 11-14. 幼托與補習 —— ⚠️ 這四份保留上游**原始中文欄位名**（`學校名稱`／`短期補習班名稱`…）。
  // 四者都有 geocode `precision`；`interpolated`（同路段內插的估計位置，全體 84 筆）
  // 一律用 geocodeFadeOpacity 降到 45%，別讓它看起來跟 exact 一樣可信。
  {
    id: "eduKindergarten",
    sourceUrl: "./education/kindergartens.geojson",
    sourceId: "edu-kindergarten",
    rebuildOnParamChange: ["circle"],
    layers: [{
      suffix: "circle", type: "circle",
      paint: (isDark, p) => {
        const scale = p?.eduChildcareScale ?? 1;
        return {
          "circle-radius": [
            "interpolate", ["linear"], ["zoom"],
            6, 2.2 * scale, 10, 4 * scale, 14, 6.5 * scale, 17, 10 * scale,
          ],
          "circle-color": kindergartenOwnershipColorExpr(EDUCATION_LAYER_COLORS.eduKindergarten),
          "circle-opacity": geocodeFadeOpacity(p?.eduChildcareOpacity ?? 0.85),
          "circle-stroke-color": isDark ? "#0d1117" : "#ffffff",
          "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0, 10, 0.4, 14, 0.8],
        };
      },
    }],
  },
  {
    // 🔴 每日更新的資料源；切片 minzoom=8。17,137 點屬 UX baseline 的 10k~100k 級距，
    // 半徑比其他點層小一階，避免低倍率糊成一團。
    id: "eduCramSchool",
    sourceUrl: "./education/cram_schools_v2.pmtiles",
    sourceId: "edu-cram",
    pmtiles: {
      sourceLayer: "cram_schools",
      minzoom: CRAM_PMTILES_MINZOOM,
      maxzoom: CRAM_PMTILES_MAXZOOM,
    },
    // §3.8 V-1（2026-10-31）：v2 重切檔 z7 起、低縮放不抽稀（PT_KEEP）→ 17,137 點 < z10 畫熱區，z10 起畫點。
    // （舊檔 z8 起且大量抽稀，熱區看不見，曾不套熱區。）
    rebuildOnParamChange: ["circle"],
    layers: [
      denseHeatmapLayer({ pointsFromZoom: DENSE_FROM.eduCramSchool, intensity: 1, opacity: { layer: "eduCramSchool", param: "eduCramSchoolOpacity" } }), {
      suffix: "circle", type: "circle", minzoom: DENSE_FROM.eduCramSchool,
      paint: (isDark, p) => {
        const scale = p?.eduCramSchoolScale ?? 1;
        return {
          "circle-radius": [
            "interpolate", ["linear"], ["zoom"],
            8, 1.6 * scale, 12, 3.2 * scale, 15, 6 * scale, 17, 9 * scale,
          ],
          "circle-color": cramCategoryColorExpr(),
          "circle-opacity": geocodeFadeOpacity(p?.eduCramSchoolOpacity ?? 0.75),
          "circle-stroke-color": isDark ? "#0d1117" : "#ffffff",
          "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 8, 0, 13, 0.3, 16, 0.6],
        };
      },
    }],
  },
  {
    id: "eduAfterschoolCare",
    sourceUrl: "./education/afterschool_care.geojson",
    sourceId: "edu-afterschool",
    rebuildOnParamChange: ["circle"],
    layers: [{
      suffix: "circle", type: "circle",
      paint: (isDark, p) => {
        const scale = p?.eduChildcareScale ?? 1;
        return {
          "circle-radius": [
            "interpolate", ["linear"], ["zoom"],
            6, 3 * scale, 10, 5 * scale, 14, 8 * scale, 17, 12 * scale,
          ],
          "circle-color": EDUCATION_LAYER_COLORS.eduAfterschoolCare,
          "circle-opacity": geocodeFadeOpacity(p?.eduChildcareOpacity ?? 0.85),
          "circle-stroke-color": isDark ? "#0d1117" : "#ffffff",
          "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0, 10, 0.4, 14, 0.8],
        };
      },
    }],
  },
  {
    id: "eduMutualCare",
    sourceUrl: "./education/mutual_care.geojson",
    sourceId: "edu-mutual-care",
    rebuildOnParamChange: ["circle"],
    layers: [{
      suffix: "circle", type: "circle",
      paint: (isDark, p) => {
        const scale = p?.eduChildcareScale ?? 1;
        return {
          "circle-radius": [
            "interpolate", ["linear"], ["zoom"],
            6, 3 * scale, 10, 5 * scale, 14, 8 * scale, 17, 12 * scale,
          ],
          "circle-color": EDUCATION_LAYER_COLORS.eduMutualCare,
          "circle-opacity": geocodeFadeOpacity(p?.eduChildcareOpacity ?? 0.85),
          "circle-stroke-color": isDark ? "#0d1117" : "#ffffff",
          "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0, 10, 0.4, 14, 0.8],
        };
      },
    }],
  },

  // 15. 大專校別學生數 bubble —— ⚠️ 這份是**英文欄位**（與上面四份中文欄位不同一套）。
  // 🔴 21 筆 students_total 為 null（進修學院/空大 10 歸母校、宗教研修 9 不在統計、停辦改名 2），
  //    畫成固定小灰點而非當成 0，也不從圖上抹掉。半徑走 sqrt 使**面積**正比於人數。
  {
    id: "eduUniversityStudents",
    sourceUrl: "./education/university_students.geojson",
    sourceId: "edu-university-students",
    rebuildOnParamChange: ["bubble"],
    layers: [{
      suffix: "bubble", type: "circle",
      paint: (isDark, p) => {
        const scale = p?.eduUniversityStudentsScale ?? 1;
        return {
          "circle-radius": universityBubbleRadius(scale),
          "circle-color": universityBubbleColorExpr(),
          "circle-opacity": p?.eduUniversityStudentsOpacity ?? 0.6,
          "circle-stroke-color": isDark ? "#e1bee7" : "#6a1b9a",
          "circle-stroke-width": 0.8,
        };
      },
    }],
  },

  // 7. 觀光活動・節慶 Tourism Events（~828 點，circle only，三態日期篩選 + 進行中/未開始二色）
  // start_time/end_time 是 ISO 時間戳 → slice 0..10 取 YYYY-MM-DD 對 tourTodayStr() 字串比。
  {
    id: "tourEvents",
    sourceUrl: "./tourism/activities_national_v2.geojson",
    sourceId: "tour-events",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle", type: "circle",
        filter: (p) => {
          const idx = p?.tourEventsStatusIdx ?? 0; // 0=全部 1=進行中 2=未開始
          const today = tourTodayStr();
          const startDay = ["slice", ["get", "start_time"], 0, 10];
          const endDay = ["slice", ["get", "end_time"], 0, 10];
          if (idx === 1) return ["all", ["<=", startDay, today], [">=", endDay, today]];
          if (idx === 2) return [">", startDay, today];
          return ["has", "start_time"];
        },
        paint: (isDark, p) => {
          const opacity = p?.tourEventsOpacity ?? 0.85;
          const scale = p?.tourEventsScale ?? 1;
          const today = tourTodayStr();
          return {
            "circle-color": ["case", ["<=", ["slice", ["get", "start_time"], 0, 10], today], "#f9a825", "#90a4ae"],
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 4 * scale, 12, 8 * scale],
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.3, 14, 1],
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },

  // 8. 觀光工廠 Tourism Factories（158 點，單色，<1k 半徑 4→8）
  {
    id: "tourFactories",
    sourceUrl: "./tourism/tourism_factories_national.geojson",
    sourceId: "tour-factories",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        suffix: "glow", type: "circle",
        paint: (_isDark, p) => {
          const scale = p?.tourFactoriesScale ?? 1;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 7 * scale, 12, 14 * scale],
            "circle-blur": 1,
            "circle-color": "#546e7a",
            "circle-opacity": 0.12,
          };
        },
      },
      {
        suffix: "circle", type: "circle",
        paint: (isDark, p) => {
          const scale = p?.tourFactoriesScale ?? 1;
          const opacity = p?.tourFactoriesOpacity ?? 0.85;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 4 * scale, 12, 8 * scale],
            "circle-color": "#546e7a",
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.3, 14, 1],
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },

  // 9. 民營遊樂園 Amusement Parks（26 點，單色，大點 4→8）
  {
    id: "tourAmusementParks",
    sourceUrl: "./tourism/amusement_parks_national.geojson",
    sourceId: "tour-amusement-parks",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        suffix: "glow", type: "circle",
        paint: (_isDark, p) => {
          const scale = p?.tourAmusementParksScale ?? 1;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 7 * scale, 12, 14 * scale],
            "circle-blur": 1,
            "circle-color": "#00acc1",
            "circle-opacity": 0.12,
          };
        },
      },
      {
        suffix: "circle", type: "circle",
        paint: (isDark, p) => {
          const scale = p?.tourAmusementParksScale ?? 1;
          const opacity = p?.tourAmusementParksOpacity ?? 0.85;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 4 * scale, 12, 8 * scale],
            "circle-color": "#00acc1",
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.3, 14, 1],
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },

  // 10. 露營場 Campgrounds（1,737 點，單色，1k~10k 半徑 3→6）
  {
    id: "tourCamping",
    sourceUrl: "./tourism/camping_national.geojson",
    sourceId: "tour-camping",
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      {
        suffix: "glow", type: "circle",
        paint: (_isDark, p) => {
          const scale = p?.tourCampingScale ?? 1;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 6 * scale, 12, 12 * scale],
            "circle-blur": 1,
            "circle-color": "#7cb342",
            "circle-opacity": 0.12,
          };
        },
      },
      {
        suffix: "circle", type: "circle",
        paint: (isDark, p) => {
          const scale = p?.tourCampingScale ?? 1;
          const opacity = p?.tourCampingOpacity ?? 0.8;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 3 * scale, 12, 6 * scale],
            "circle-color": "#7cb342",
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.3, 14, 1],
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },

  // 11. 旅宿 Hotels & B&Bs（~15,654 點，hotel_classes 四類分色 + 類別篩選，10k+ 半徑）
  // 全 zoom 常駐（2026-07-24 移除 minzoom 9 gate）：低 zoom 縮到 1.2px 呈密度點雲防糊，
  // glow 於 z8→9.5 淡入（15.6K 光暈低 zoom 疊加會糊成一片）。
  {
    id: "tourHotels",
    sourceUrl: "./tourism/hotels_national.geojson",
    sourceId: "tour-hotels",
    rebuildOnParamChange: ["heatmap", "glow", "circle"],
    layers: [
      denseHeatmapLayer({ pointsFromZoom: DENSE_FROM.tourHotels, intensity: 1.5, opacity: { layer: "tourHotels", param: "tourHotelsOpacity" }, filter: (p) => tourHotelsClassFilter(p) }),
      {
        suffix: "glow", type: "circle", minzoom: DENSE_FROM.tourHotels,
        filter: (p) => tourHotelsClassFilter(p),
        paint: (_isDark, p) => {
          const scale = p?.tourHotelsScale ?? 1;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 4 * scale, 12, 9 * scale],
            "circle-blur": 1,
            "circle-color": TOUR_HOTELS_CLASS_COLOR,
            "circle-opacity": ["interpolate", ["linear"], ["zoom"], 8, 0, 9.5, 0.1],
          };
        },
      },
      {
        suffix: "circle", type: "circle", minzoom: DENSE_FROM.tourHotels,
        filter: (p) => tourHotelsClassFilter(p),
        paint: (isDark, p) => {
          const scale = p?.tourHotelsScale ?? 1;
          const opacity = p?.tourHotelsOpacity ?? 0.75;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 1.2 * scale, 9, 2.5 * scale, 12, 5 * scale],
            "circle-color": TOUR_HOTELS_CLASS_COLOR,
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 9, 0, 12, 0.3, 16, 0.6],
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },

  // 12. 觀光餐飲 Restaurants（~3,688 點，circle only 省 overdraw，單色 #c62828，1k~10k 半徑 3→6）
  {
    id: "tourRestaurants",
    sourceUrl: "./tourism/restaurants_national_v2.geojson",
    sourceId: "tour-restaurants",
    rebuildOnParamChange: ["circle"],
    layers: [
      {
        suffix: "circle", type: "circle",
        paint: (isDark, p) => {
          const scale = p?.tourRestaurantsScale ?? 1;
          const opacity = p?.tourRestaurantsOpacity ?? 0.8;
          return {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 3 * scale, 12, 6 * scale],
            "circle-color": "#c62828",
            "circle-opacity": opacity,
            "circle-stroke-color": isDark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.75)",
            "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6, 0.3, 14, 1],
            "circle-stroke-opacity": opacity * 0.7,
          };
        },
      },
    ],
  },

  // 路網結構放在 registry 末端：既有全島 raster / 面層已先加入，避免覆蓋細橋線與端點。
  {
    id: "osmBridgeCarriers",
    rebuildOnParamChange: ["line"],
    sourceUrl: "./network_structures/osm_bridge_carriers_20260906.pmtiles",
    sourceId: "osm-bridge-carriers",
    pmtiles: { sourceLayer: "osm_bridge_carriers", minzoom: 5, maxzoom: 14 },
    attribution: "© OpenStreetMap contributors (ODbL)",
    layers: [{ suffix: "line", type: "line", filter: (p) => { const i = p?.osmBridgeCarriersKindIdx ?? 0; return i === 0 ? ["has", "feature_id"] : ["==", ["get", "carrier_kind"], ["at", i, ["literal", ["all", "road", "rail", "foot", "bicycle", "aqueduct", "pipeline", "other"]]]]; }, paint: (_d, p) => ({ "line-color": carrierColorExpression as unknown as string, "line-width": ["interpolate", ["linear"], ["zoom"], 5, 0.7, 11, 1.7, 16, 3], "line-opacity": p?.osmBridgeCarriersOpacity ?? 0.85 }) }],
  },
  {
    id: "osmBridgeFootprints",
    sourceUrl: "./network_structures/osm_bridge_footprints_20260906_v2.pmtiles",
    sourceId: "osm-bridge-footprints",
    pmtiles: { sourceLayer: "osm_bridge_footprints", minzoom: 7, maxzoom: 15 },
    attribution: "© OpenStreetMap contributors (ODbL)",
    layers: [{ suffix: "fill", type: "fill", paint: (_d, p) => ({ "fill-color": NETWORK_STRUCTURES_COLORS.footprint, "fill-opacity": (p?.osmBridgeFootprintsOpacity ?? 0.65) * 0.22 }) }, { suffix: "outline", type: "line", paint: (_d, p) => ({ "line-color": NETWORK_STRUCTURES_COLORS.footprint, "line-width": ["interpolate", ["linear"], ["zoom"], 8, 0.5, 14, 1.8], "line-opacity": p?.osmBridgeFootprintsOpacity ?? 0.65 }) }],
  },
  {
    id: "officialBridgesNewTaipei",
    rebuildOnParamChange: ["line", "coincident-endpoints"],
    sourceUrl: "./network_structures/official_bridges_new_taipei_20260906.pmtiles",
    sourceId: "official-bridges-new-taipei",
    pmtiles: { sourceLayer: "official_bridges", minzoom: 7, maxzoom: 15 },
    attribution: "新北市政府橋梁清冊",
    layers: [{ suffix: "line", type: "line", paint: (_d, p) => { const scale = p?.officialBridgesNewTaipeiScale ?? 1; return { "line-color": NETWORK_STRUCTURES_COLORS.official, "line-width": ["interpolate", ["linear"], ["zoom"], 7, 1 * scale, 12, 2.5 * scale, 16, 4 * scale], "line-opacity": p?.officialBridgesNewTaipeiOpacity ?? 0.8 }; } }, { suffix: "coincident-endpoints", type: "circle", filter: ["==", ["get", "geometry_role"], "coincident_endpoints"], paint: (_d, p) => { const scale = p?.officialBridgesNewTaipeiScale ?? 1; return { "circle-color": NETWORK_STRUCTURES_COLORS.official, "circle-radius": ["interpolate", ["linear"], ["zoom"], 7, 3 * scale, 14, 7 * scale], "circle-opacity": p?.officialBridgesNewTaipeiOpacity ?? 0.8, "circle-stroke-color": "#fff", "circle-stroke-width": 1 * scale }; } }],
  },
  {
    id: "bridgeComparisonNewTaipei",
    rebuildOnParamChange: ["line", "coincident-endpoints"],
    sourceUrl: "./network_structures/bridge_comparison_new_taipei_20260906.pmtiles",
    sourceId: "bridge-comparison-new-taipei",
    pmtiles: { sourceLayer: "bridge_comparison", minzoom: 7, maxzoom: 15 },
    attribution: "新北市政府橋梁清冊；© OpenStreetMap contributors (ODbL)",
    layers: [{ suffix: "line", type: "line", filter: comparisonStatusFilter, paint: (_d, p) => { const scale = p?.bridgeComparisonNewTaipeiScale ?? 1; return { "line-color": comparisonColorExpression as unknown as string, "line-width": ["interpolate", ["linear"], ["zoom"], 7, 1.4 * scale, 12, 3 * scale, 16, 4.5 * scale], "line-opacity": p?.bridgeComparisonNewTaipeiOpacity ?? 0.8 }; } }, { suffix: "coincident-endpoints", type: "circle", filter: comparisonGeometryFilter, paint: (_d, p) => { const scale = p?.bridgeComparisonNewTaipeiScale ?? 1; return { "circle-color": comparisonColorExpression as unknown as string, "circle-radius": ["interpolate", ["linear"], ["zoom"], 7, 3 * scale, 14, 7 * scale], "circle-opacity": p?.bridgeComparisonNewTaipeiOpacity ?? 0.8, "circle-stroke-color": "#fff", "circle-stroke-width": 1 * scale }; } }],
  },
  {
    id: "tainanBridgeInspections",
    sourceUrl: "./network_structures/tainan_bridge_inspections_20260924.pmtiles",
    sourceId: "tainan-bridge-inspections",
    pmtiles: { sourceLayer: "tainan_bridge_inspections", minzoom: 7, maxzoom: 15 },
    attribution: "臺南市政府工務局橋梁檢測資料（政府資料開放授權條款第 1 版）",
    layers: [{ suffix: "circle", type: "circle", paint: (_d, p) => {
      const scale = p?.tainanBridgeInspectionsScale ?? 1;
      return {
        "circle-color": "#a855f7",
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 7, 2.5 * scale, 12, 5 * scale, 16, 8 * scale],
        "circle-opacity": p?.tainanBridgeInspectionsOpacity ?? 0.8,
        "circle-stroke-color": "#fff",
        "circle-stroke-width": 1 * scale,
      };
    } }],
  },
  {
    id: "officialBridgesHsinchu",
    rebuildOnParamChange: ["line", "coincident-endpoints"],
    sourceUrl: "./network_structures/official_bridges_hsinchu_20260924.pmtiles",
    sourceId: "official-bridges-hsinchu",
    pmtiles: { sourceLayer: "official_bridges_hsinchu", minzoom: 8, maxzoom: 15 },
    attribution: "新竹市政府橋梁清冊（政府資料開放授權條款第 1 版）",
    layers: [
      { suffix: "line", type: "line", paint: (_d, p) => ({ "line-color": "#22d3ee", "line-width": ["interpolate", ["linear"], ["zoom"], 7, 1 * (p?.officialBridgesHsinchuScale ?? 1), 12, 2.5 * (p?.officialBridgesHsinchuScale ?? 1), 16, 4 * (p?.officialBridgesHsinchuScale ?? 1)], "line-opacity": p?.officialBridgesHsinchuOpacity ?? 0.85 }) },
      { suffix: "coincident-endpoints", type: "circle", filter: ["==", ["get", "geometry_role"], "coincident_endpoints"], paint: (_d, p) => ({ "circle-color": "#22d3ee", "circle-radius": ["interpolate", ["linear"], ["zoom"], 7, 3 * (p?.officialBridgesHsinchuScale ?? 1), 14, 7 * (p?.officialBridgesHsinchuScale ?? 1)], "circle-opacity": p?.officialBridgesHsinchuOpacity ?? 0.85, "circle-stroke-color": "#fff", "circle-stroke-width": 1 }) },
    ],
  },
  {
    id: "taipeiRoadTunnels", sourceUrl: "./network_structures/taipei_road_tunnels_20260924.pmtiles", sourceId: "taipei-road-tunnels",
    pmtiles: { sourceLayer: "taipei_road_tunnels", minzoom: 7, maxzoom: 15 },
    attribution: "臺北市政府隧道資訊（政府資料開放授權條款第 1 版）",
    layers: [{ suffix: "circle", type: "circle", paint: (_d, p) => ({ "circle-color": "#f59e0b", "circle-radius": ["interpolate", ["linear"], ["zoom"], 7, 3 * (p?.taipeiRoadTunnelsScale ?? 1), 12, 6 * (p?.taipeiRoadTunnelsScale ?? 1), 16, 9 * (p?.taipeiRoadTunnelsScale ?? 1)], "circle-opacity": p?.taipeiRoadTunnelsOpacity ?? 0.9, "circle-stroke-color": "#fff", "circle-stroke-width": 1 }) }],
  },
  {
    id: "tainanRoadTunnels", sourceUrl: "./network_structures/tainan_road_tunnels_20260924.pmtiles", sourceId: "tainan-road-tunnels",
    pmtiles: { sourceLayer: "tainan_road_tunnels", minzoom: 7, maxzoom: 15 },
    attribution: "臺南市隧道明細（政府資料開放授權條款第 1 版）",
    layers: [{ suffix: "circle", type: "circle", paint: (_d, p) => ({ "circle-color": "#fb923c", "circle-radius": ["interpolate", ["linear"], ["zoom"], 7, 3 * (p?.tainanRoadTunnelsScale ?? 1), 12, 6 * (p?.tainanRoadTunnelsScale ?? 1), 16, 9 * (p?.tainanRoadTunnelsScale ?? 1)], "circle-opacity": p?.tainanRoadTunnelsOpacity ?? 0.9, "circle-stroke-color": "#fff", "circle-stroke-width": 1 }) }],
  },
  {
    id: "changhuaTrafficSignals", sourceUrl: "./network_structures/changhua_traffic_signals_20260924.pmtiles", sourceId: "changhua-traffic-signals",
    pmtiles: { sourceLayer: "changhua_traffic_signals", minzoom: 7, maxzoom: 16 },
    attribution: "彰化縣政府號誌清冊（政府資料開放授權條款第 1 版）",
    layers: [{ suffix: "circle", type: "circle", paint: (_d, p) => ({ "circle-color": "#84cc16", "circle-radius": ["interpolate", ["linear"], ["zoom"], 7, 2 * (p?.changhuaTrafficSignalsScale ?? 1), 12, 4.5 * (p?.changhuaTrafficSignalsScale ?? 1), 16, 7 * (p?.changhuaTrafficSignalsScale ?? 1)], "circle-opacity": p?.changhuaTrafficSignalsOpacity ?? 0.8, "circle-stroke-color": "#fff", "circle-stroke-width": 0.8 }) }],
  },
];

OVERLAY_REGISTRY.push(...PUBLIC_LIFE_OVERLAYS);
OVERLAY_REGISTRY.push(...HARM_REDUCTION_OVERLAYS);
OVERLAY_REGISTRY.push(...G36_SAFETY_OVERLAYS);
OVERLAY_REGISTRY.push(...LANDSLIDE_OVERLAYS);

/**
 * atlas 批次 2026-10：26 層點／線／面（原民與農村、道路設施、淹水與災害照片、海洋、地名、水利設施）。
 * 全部 git 管理、dist 供檔（PMTiles 最大約 16MB，比照酒駕事故前例）；資料由
 * scripts/preprocess/build-atlas-public.py 產出，PMTiles 逐 zoom 稽核筆數（不抽稀不丟點）。
 * 點位共用公共生活點層 helper；attribution 一律明傳（helper 預設是 OSM）。
 * PMTiles 點層不畫文字標籤（vector source 的 symbol placement 有 production 崩潰紀錄，見 helper 註解）。
 */
const OGDL_ATTR = "政府資料開放授權條款第1版";
/** 衛星偵測養殖水體的信心層級（0=全部 1=含蓄水池 2=只確定）：確定恆顯示；蓄水池於「只確定」隱藏；不確定僅「全部」顯示 */
const AQUACULTURE_WATER_CERTAIN: unknown[] = ["any", ["==", ["get", "in_osm"], true], ["==", ["get", "nlsc_code"], "0102"], ["==", ["get", "solar_symbiotic"], true]];
const AQUACULTURE_WATER_RESERVOIR: unknown[] = ["in", ["get", "nlsc_code"], ["literal", ["0402", "0104"]]]; // 蓄水池 0402 + 農業生產設施 0104
function aquacultureWaterSatelliteConfidenceFilter(p?: Record<string, number>): unknown[] {
  const level = p?.aquacultureWaterSatelliteConfidenceIdx ?? 0;
  if (level === 0) return ["literal", true];
  if (level === 2) return AQUACULTURE_WATER_CERTAIN;
  return ["any", AQUACULTURE_WATER_CERTAIN, AQUACULTURE_WATER_RESERVOIR];
}

const polygonLayers = (key: string, color: unknown, def: number, minzoom?: number, filter?: (p?: Record<string, number>) => unknown[]): OverlayConfig["layers"] => [
  { suffix: "fill", type: "fill", ...(minzoom ? { minzoom } : {}), ...(filter ? { filter } : {}), paint: (_dark, p) => ({ "fill-color": color, "fill-opacity": p?.[`${key}Opacity`] ?? def }) },
  { suffix: "outline", type: "line", ...(minzoom ? { minzoom } : {}), ...(filter ? { filter } : {}), paint: (dark, p) => ({
    "line-color": dark ? "#e2e8f0" : color, "line-width": ["interpolate", ["linear"], ["zoom"], 8, 0.4, 14, 1.4],
    "line-opacity": Math.min(1, (p?.[`${key}Opacity`] ?? def) + 0.3),
  }) },
];

/** 兩層共用同一個 source（addOverlay 只在 source 不存在時設 attribution），故兩個資料集一律併列。 */
const LAND_SUBSIDENCE_CONTOUR_ATTR = `經濟部水利署 累積下陷量等值線（data.gov.tw 58361）、平均下陷速率等值線（data.gov.tw 58362）· ${OGDL_ATTR}`;

/** 地層下陷等值線：兩層共用 land-subsidence-contours PMTiles，以 contour_type＋期別 select filter 切。
 *  不掛 level_value 文字標註：PMTiles 上的 symbol 在 production 有 continuePlacement 崩潰前例（見 publicLifePointOverlay），值放 popup／圖例。 */
const landSubsidenceContourOverlay = (id: "landSubsidenceCumulative" | "landSubsidenceRate", type: ContourType, attribution: string): OverlayConfig => ({
  id, sourceUrl: "./hazards/land_subsidence_contours.pmtiles", sourceId: "land-subsidence-contours",
  pmtiles: { sourceLayer: "contours", minzoom: 5, maxzoom: 13 },
  attribution, rebuildOnParamChange: [`${type}-line`],
  layers: [{
    suffix: `${type}-line`, type: "line",
    filter: (p) => contourFilter(type, p?.[`${id}PeriodIdx`]),
    layout: { "line-join": "round", "line-cap": "round" },
    paint: (_dark, p) => ({
      "line-color": contourColorExpr(type),
      "line-width": ["interpolate", ["linear"], ["zoom"], 6, 0.8, 10, 1.6, 14, 2.6],
      "line-opacity": p?.[`${id}Opacity`] ?? 0.85,
    }),
  }],
});

/**
 * 原民會文化健康站（G20）：kind=site 為依地址定位的站址（實心點）；kind=township_group 為只定位到鄉鎮、
 * 同鄉鎮各站併成的鄉鎮中心一點（空心圈＋站數），刻意與實心點區分，避免被當成實際站址。
 */
function culturalHealthStationsOverlay(): OverlayConfig {
  const id = "culturalHealthStations";
  const color = ATLAS_LAYER_COLORS.culturalHealthStations;
  const kindFilter = (p?: Record<string, number>) => atlasMultiSelectFilter("kind", CULTURAL_HEALTH_KIND_OPTIONS, p?.culturalHealthStationsKindMask);
  const of = (kind: string) => (p?: Record<string, number>): unknown[] => ["all", ["==", ["get", "kind"], kind], kindFilter(p)];
  const count = ["coalesce", ["get", "station_count"], 1];
  return {
    id, sourceUrl: "./welfare/cultural_health_stations.geojson", sourceId: "cultural-health-stations",
    attribution: `原住民族委員會 原住民族文化健康站通訊錄（data.gov.tw 157725）· ${OGDL_ATTR}`,
    rebuildOnParamChange: ["group", "group-count", "site", "label"],
    layers: [
      { suffix: "group", type: "circle", filter: of("township_group"), paint: (dark, p) => {
        const scale = p?.culturalHealthStationsScale ?? 1;
        const opacity = p?.culturalHealthStationsOpacity ?? .9;
        return {
          "circle-color": color, "circle-opacity": opacity * .12,
          "circle-radius": ["interpolate", ["linear"], ["zoom"],
            5, ["*", scale, ["+", 3, ["*", 1.2, ["sqrt", count]]]],
            12, ["*", scale, ["+", 7, ["*", 2.6, ["sqrt", count]]]]],
          "circle-stroke-color": color, "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 5, 1.2, 12, 2.2],
          "circle-stroke-opacity": opacity * (dark ? .95 : .85),
        };
      } },
      { suffix: "group-count", type: "symbol", minzoom: 8, filter: (p) => ["all", of("township_group")(p), [">", count, 1]],
        layout: { "text-field": ["to-string", count], "text-size": 11, "text-font": ["DIN Pro Medium", "Arial Unicode MS Regular"], "text-allow-overlap": true, "text-ignore-placement": true },
        paint: (dark, p) => ({ "text-color": dark ? "#fed7aa" : "#9a3412", ...labelHaloPaint(dark), "text-opacity": p?.culturalHealthStationsOpacity ?? .9 }) },
      { suffix: "site", type: "circle", filter: of("site"), paint: (dark, p) => {
        const scale = p?.culturalHealthStationsScale ?? 1;
        const opacity = p?.culturalHealthStationsOpacity ?? .9;
        return {
          "circle-color": color, "circle-opacity": opacity,
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 2.5 * scale, 12, 6 * scale],
          "circle-stroke-color": dark ? "#0f172a" : "#fff", "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 5, .6, 12, 1.2], "circle-stroke-opacity": opacity,
        };
      } },
      { suffix: "label", type: "symbol", minzoom: Math.max(13, LABEL.minZoom), filter: of("site"),
        layout: { "text-field": ["get", "name"], ...poiLabelLayout(), "text-font": ["DIN Pro Medium", "Arial Unicode MS Regular"], "text-variable-anchor": ["top", "bottom", "left", "right"], "text-radial-offset": .8, "text-max-width": 14, "text-optional": true },
        paint: (dark, p) => ({ "text-color": dark ? "#f8fafc" : "#0f172a", ...labelHaloPaint(dark), "text-opacity": p?.culturalHealthStationsOpacity ?? .9 }) },
    ],
  };
}

/**
 * G53 批 2／3 空污排放網格 TEDS 13.0：一層三個 config（同 id）。select `tedsGridEmissionsViewIdx`
 * 0–3＝網格 source（point／line／area／bio），4＝點源工廠；未選中的 config 子圖層 visibility none（不抓圖磚）。
 * 網格：z4–9 用 5 km 合成檔、z10 起 1 km 檔，色依「公噸／km²‧年」log10 色階（5 km 格除以 25）；生物源只有 NMHC，強制換 nmhc。
 * 點源工廠：≥ 1 萬點 → 低縮放熱區（weight＝所選污染物 ln 正規化），z10 起畫點、大小依排放量平方根。
 */
function tedsView(p?: Record<string, number>): string {
  return TEDS_VIEW_OPTIONS[p?.tedsGridEmissionsViewIdx ?? 0]?.value ?? "point";
}
function tedsPollutant(p?: Record<string, number>): string {
  if (tedsView(p) === "bio") return "nmhc";
  return TEDS_POLLUTANT_OPTIONS[p?.tedsGridEmissionsPollutantIdx ?? 0]?.value ?? "pm25";
}
function tedsGridEmissionsOverlays(): OverlayConfig[] {
  const id = "tedsGridEmissions";
  const attribution = `環境部 臺灣排放量清冊 TEDS 13.0（data.gov.tw 48201、170705、152688、47244）· ${OGDL_ATTR}`;
  const opacity = (p?: Record<string, number>) => p?.tedsGridEmissionsOpacity ?? 0.6;
  const value = (p?: Record<string, number>) => ["coalesce", ["get", tedsPollutant(p)], 0];
  const gridLayout = (_dark: boolean, p?: Record<string, number>) => ({ visibility: tedsView(p) === "facilities" ? "none" : "visible" });
  const gridFilter = (p?: Record<string, number>) => ["all", ["==", ["get", "source"], tedsView(p)], [">", value(p), 0]];
  const densityColor = (area: number, p?: Record<string, number>) => ["interpolate", ["linear"], ["log10", ["max", ["/", value(p), area], 0.001]],
    ...TEDS_DENSITY_STEPS.flatMap((step) => [Math.log10(step.min), step.color])];
  const grid = (sourceId: string, file: string, sourceLayer: string, area: number, zoom: { minzoom: number; maxzoom: number }, layerZoom: { minzoom?: number; maxzoom?: number }): OverlayConfig => ({
    id, sourceUrl: `./environment/${file}`, sourceId, pmtiles: { sourceLayer, ...zoom }, attribution, rebuildOnParamChange: ["fill"],
    layers: [{ suffix: "fill", type: "fill", ...layerZoom, layout: gridLayout, filter: gridFilter, paint: (_dark, p) => ({ "fill-color": densityColor(area, p), "fill-opacity": opacity(p) }) }],
  });
  const facilityLayout = (_dark: boolean, p?: Record<string, number>) => ({ visibility: tedsView(p) === "facilities" ? "visible" : "none" });
  const heat = denseHeatmapLayer({
    pointsFromZoom: DENSE_FROM.tedsGridEmissions, intensity: 1, layer: id,
    opacity: { layer: id, param: "tedsGridEmissionsOpacity" },
    weight: (p) => ["interpolate", ["linear"], ["ln", ["+", 1, value(p)]], 0, 0, Math.log(1001), 1],
  });
  return [
    grid("teds-grid-emissions-5km", "teds_grid_emissions_teds13_5km.pmtiles", "teds_grid_emissions_5km", 25, { minzoom: 4, maxzoom: 9 }, { maxzoom: 10 }),
    grid("teds-grid-emissions", "teds_grid_emissions_teds13.pmtiles", "teds_grid_emissions", 1, { minzoom: 10, maxzoom: 12 }, { minzoom: 10 }),
    {
      id, sourceUrl: "./environment/teds_point_source_facilities_teds13.pmtiles", sourceId: "teds-point-source-facilities",
      pmtiles: { sourceLayer: "teds_point_source_facilities", minzoom: 4, maxzoom: 14 }, attribution,
      layers: [
        { ...heat, layout: facilityLayout },
        { suffix: "circle", type: "circle", minzoom: DENSE_FROM.tedsGridEmissions, layout: facilityLayout, paint: (dark, p) => {
          const scale = p?.tedsGridEmissionsScale ?? 1;
          const op = Math.min(1, opacity(p) + 0.25);
          return {
            "circle-color": ATLAS_LAYER_COLORS.tedsGridEmissions,
            "circle-radius": ["interpolate", ["linear"], ["sqrt", value(p)], 0, 2.5 * scale, 1, 3.5 * scale, 10, 8 * scale, 30, 14 * scale],
            "circle-opacity": op, "circle-stroke-color": dark ? "#0f172a" : "#fff", "circle-stroke-width": 0.8, "circle-stroke-opacity": op,
          };
        } },
      ],
    },
  ];
}

/**
 * G53 批 1 國土利用監測變異點：z4–9 畫 H3 res7 六角格（網格檔），z10 起畫範圍面＋逐點（點畫到 z13）。
 * 六角格不吃 V-4 篩選 filter（一格含多類別、多年度），改由 paint 依兩個 mask 加總計數欄：
 * 只篩年度→分年欄 y<年>；有篩類別→分類欄 c_*（兩者都篩時只照類別，網格檔沒有類別×年度交叉數，圖例 note 有寫）。
 */
function landUseChangeGridWeight(p?: Record<string, number>): unknown {
  const maskOf = (raw: number | undefined, n: number) => {
    const all = (1 << n) - 1;
    return raw === undefined || !Number.isFinite(raw) ? all : Math.trunc(raw) & all;
  };
  const sum = (fields: readonly string[]) => (fields.length === 0 ? 0 : ["+", 0, ...fields.map((f) => ["coalesce", ["get", f], 0])]);
  const classAll = (1 << LAND_CHANGE_CLASS_OPTIONS.length) - 1;
  const yearAll = (1 << LAND_CHANGE_YEARS.length) - 1;
  const cm = maskOf(p?.landUseChangeMonitoringCatMask, LAND_CHANGE_CLASS_OPTIONS.length);
  const ym = maskOf(p?.landUseChangeMonitoringYearMask, LAND_CHANGE_YEARS.length);
  if (ym === 0) return 0;
  if (cm === classAll && ym === yearAll) return ["coalesce", ["get", "total"], 0];
  if (cm === classAll) return sum(LAND_CHANGE_YEARS.filter((_, i) => ym & (1 << i)).map((y) => `y${y}`));
  return sum(LAND_CHANGE_CLASS_OPTIONS.filter((_, i) => cm & (1 << i)).flatMap((o) => o.fields));
}

function landUseChangeMonitoringOverlays(): OverlayConfig[] {
  const id = "landUseChangeMonitoring";
  const attribution = `內政部國土管理署 國土利用監測變異點（data.gov.tw 168030）· ${OGDL_ATTR}`;
  const color = ["match", ["get", "change_class"], ...LAND_CHANGE_CLASS_OPTIONS.slice(0, 4).flatMap((o) => [o.value, o.color]), LAND_CHANGE_CLASS_OPTIONS[4]!.color];
  const opacity = (p?: Record<string, number>) => p?.landUseChangeMonitoringOpacity ?? 0.7;
  return [
    {
      id, sourceUrl: "./urban/land_use_change_monitoring_107_112_grid.pmtiles", sourceId: "land-use-change-grid",
      pmtiles: { sourceLayer: "land_use_change_monitoring_grid", minzoom: 4, maxzoom: 9 }, attribution,
      layers: [{ suffix: "hex", type: "fill", maxzoom: 10, skipCategoryFilter: true, paint: (_dark, p) => {
        const w = landUseChangeGridWeight(p);
        return {
          "fill-color": ["interpolate", ["linear"], w, 1, "#fef3c7", 10, "#fbbf24", 40, "#d97706", 120, "#7c2d12"],
          "fill-opacity": ["case", [">", w, 0], opacity(p) * 0.85, 0],
        };
      } }],
    },
    {
      id, sourceUrl: "./urban/land_use_change_monitoring_107_112.pmtiles", sourceId: "land-use-change",
      pmtiles: { sourceLayer: "land_use_change_monitoring", minzoom: 10, maxzoom: 14 }, attribution,
      layers: polygonLayers(id, color, 0.7).map((l) => (l.suffix === "fill" ? { ...l, paint: (dark: boolean, p?: Record<string, number>) => ({ ...l.paint(dark, p), "fill-opacity": opacity(p) * 0.6 }) } : l)),
    },
    {
      id, sourceUrl: "./urban/land_use_change_monitoring_107_112_points.pmtiles", sourceId: "land-use-change-points",
      pmtiles: { sourceLayer: "land_use_change_monitoring_points", minzoom: 10, maxzoom: 12 }, attribution,
      // maxzoom 13.5：向量圖磚用 roundZoom，z12.5 起就載 z13（超縮放）圖磚，maxzoom 13 會在 12.5 提前消失
      layers: [{ suffix: "circle", type: "circle", maxzoom: 13.5, paint: (dark, p) => ({
        "circle-color": color, "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, 2 * (p?.landUseChangeMonitoringScale ?? 1), 13, 3.5 * (p?.landUseChangeMonitoringScale ?? 1)],
        "circle-opacity": Math.min(1, opacity(p) + 0.2), "circle-stroke-color": dark ? "#0f172a" : "#fff", "circle-stroke-width": 0.5,
        "circle-stroke-opacity": Math.min(1, opacity(p) + 0.2),
      }) }],
    },
  ];
}

/**
 * G53 批 1 土石流潛勢溪流：一層四個 config（同 id）。select `debrisFlowPotentialViewIdx`
 * 0＝溪流線、1＝影響範圍、2＝集水區，未選中的子圖層 visibility none（不抓圖磚）；
 * 溪流中點（analytics _points 檔，z4–10）三種顯示都畫到 z11，國家全覽 z7 才看得到位置（線、面在全覽太小）。
 */
function debrisFlowPotentialOverlays(): OverlayConfig[] {
  const id = "debrisFlowPotential";
  const color = matchColorExpr("risk", DEBRIS_RISK_OPTIONS);
  const attribution = `農業部農村發展及水土保持署 土石流潛勢溪流（data.gov.tw 176524）、集水區（176525）、影響範圍（176526）· ${OGDL_ATTR}`;
  const opacity = (p?: Record<string, number>) => p?.debrisFlowPotentialOpacity ?? 0.6;
  const viewLayout = (view: number) => (_dark: boolean, p?: Record<string, number>) => ({ visibility: (p?.debrisFlowPotentialViewIdx ?? 0) === view ? "visible" : "none" });
  const polygon = (sourceId: string, file: string, sourceLayer: string, view: number, dashed: boolean): OverlayConfig => ({
    id, sourceUrl: `./hazards/${file}`, sourceId, pmtiles: { sourceLayer, minzoom: 4, maxzoom: 14 }, attribution,
    layers: [
      { suffix: "fill", type: "fill", layout: viewLayout(view), paint: (_dark, p) => ({ "fill-color": color, "fill-opacity": opacity(p) * 0.6 }) },
      { suffix: "outline", type: "line", layout: viewLayout(view), paint: (dark, p) => ({
        "line-color": dark ? "#e2e8f0" : color, "line-width": ["interpolate", ["linear"], ["zoom"], 8, 0.4, 14, 1.4],
        ...(dashed ? { "line-dasharray": [4, 3] } : {}), "line-opacity": Math.min(1, opacity(p) + 0.3),
      }) },
    ],
  });
  return [
    polygon("debris-flow-catchments", "debris_flow_catchments_115.pmtiles", "debris_flow_catchments", 2, false),
    polygon("debris-flow-impact-zones", "debris_flow_impact_zones_115.pmtiles", "debris_flow_impact_zones", 1, true),
    {
      id, sourceUrl: "./hazards/debris_flow_streams_115.pmtiles", sourceId: "debris-flow-streams",
      pmtiles: { sourceLayer: "debris_flow_streams", minzoom: 4, maxzoom: 14 }, attribution,
      layers: [{ suffix: "line", type: "line", layout: (dark, p) => ({ ...viewLayout(0)(dark, p), "line-cap": "round", "line-join": "round" }), paint: (_dark, p) => ({
        "line-color": color, "line-width": ["interpolate", ["linear"], ["zoom"], 6, 1 * (p?.debrisFlowPotentialScale ?? 1), 12, 2.5 * (p?.debrisFlowPotentialScale ?? 1), 16, 4 * (p?.debrisFlowPotentialScale ?? 1)],
        "line-opacity": Math.min(1, opacity(p) + 0.3),
      }) }],
    },
    {
      id, sourceUrl: "./hazards/debris_flow_streams_115_points.pmtiles", sourceId: "debris-flow-streams-points",
      pmtiles: { sourceLayer: "debris_flow_streams_points", minzoom: 4, maxzoom: 10 }, attribution,
      // maxzoom 11.5：向量圖磚 roundZoom 在 z10.5 就換 z11 超縮放圖磚，maxzoom 11 會提前消失
      layers: [{ suffix: "circle", type: "circle", maxzoom: 11.5, paint: (dark, p) => {
        const scale = p?.debrisFlowPotentialScale ?? 1;
        const op = Math.min(1, opacity(p) + 0.3);
        return {
          "circle-color": color, "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 2.2 * scale, 10, 4.5 * scale],
          "circle-opacity": op, "circle-stroke-color": dark ? "#0f172a" : "#fff", "circle-stroke-width": 0.8, "circle-stroke-opacity": op,
        };
      } }],
    },
  ];
}

/**
 * G53 批 2／3 植群／森林林型：一層四個 config（同 id）。select `vegetationForestTypesViewIdx` 0＝天然植群、1＝林型，
 * 未選中的 visibility none（不抓圖磚）。z4–10 是 100 m 格網化融合的概覽小檔（只有 *_class_key，不開 popup），
 * z11 起換全量圖斑（可點選）。全覆蓋土地覆蓋圖，填色透明度 0.35（規範），不做點／面切換。
 */
function iOceanFishingOverlays(): OverlayConfig[] {
  const id = "iOceanFishing";
  const attribution = `海洋委員會海洋保育署 iOcean 垂釣回報（data.gov.tw 157622，公民回報）· ${OGDL_ATTR}`;
  const opacity = (p?: Record<string, number>) => p?.iOceanFishingOpacity ?? 0.8;
  return [
    {
      // z4–9 彙總點（0.01° 格網，n_reports）只畫熱區；沒有 fishing_type，不吃類型篩選
      id, sourceUrl: "./marine/iocean_fishing_reports_20260506_z4_9.pmtiles", sourceId: "iocean-fishing-reports-z4-9",
      pmtiles: { sourceLayer: "iocean_fishing_reports_z4_9", minzoom: 4, maxzoom: 9 }, attribution,
      layers: [{
        ...denseHeatmapLayer({
          pointsFromZoom: 10, intensity: 1, layer: id, opacity: { layer: id, param: "iOceanFishingOpacity" },
          weight: () => ["interpolate", ["linear"], ["ln", ["+", 1, ["coalesce", ["get", "n_reports"], 0]]], 0, 0, Math.log(1001), 1],
        }),
        skipCategoryFilter: true,
      }],
    },
    {
      id, sourceUrl: "./marine/iocean_fishing_reports_20260506.pmtiles", sourceId: "iocean-fishing-reports",
      pmtiles: { sourceLayer: "iocean_fishing_reports", minzoom: 10, maxzoom: 14 }, attribution,
      layers: [{ suffix: "circle", type: "circle", minzoom: 10, paint: (dark, p) => {
        const scale = p?.iOceanFishingScale ?? 1;
        const op = opacity(p);
        return {
          "circle-color": matchColorExpr("fishing_type", FISHING_TYPE_OPTIONS), "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, 2.5 * scale, 14, 5 * scale],
          "circle-opacity": op, "circle-stroke-color": dark ? "#0f172a" : "#fff", "circle-stroke-width": 0.6, "circle-stroke-opacity": op,
        };
      } }],
    },
  ];
}

function vegetationForestTypesOverlays(): OverlayConfig[] {
  const id = "vegetationForestTypes";
  const attribution = `農業部林業及自然保育署 天然植群圖（data.gov.tw 9930）、第四次森林資源調查林型（57873）· ${OGDL_ATTR}`;
  const opacity = (p?: Record<string, number>) => p?.vegetationForestTypesOpacity ?? 0.35;
  const datasets = [
    { view: 0, property: "veg_class_key" as const, options: VEG_CLASS_OPTIONS, mask: "vegetationForestTypesVegClassMask", base: "natural_vegetation_map", file: "natural_vegetation_map_2014", sourceId: "natural-vegetation-map" },
    { view: 1, property: "forest_type_key" as const, options: FOREST_TYPE_OPTIONS, mask: "vegetationForestTypesForestTypeMask", base: "forest_types_4th_survey", file: "forest_types_4th_survey", sourceId: "forest-types-4th-survey" },
  ];
  return datasets.flatMap((d) => {
    const layout = (_dark: boolean, p?: Record<string, number>) => ({ visibility: (p?.vegetationForestTypesViewIdx ?? 0) === d.view ? "visible" : "none" });
    const filter = (p?: Record<string, number>) => vegClassFilter(d.property, d.options, p?.[d.mask]) ?? ["has", d.property];
    const color = matchColorExpr(d.property, d.options);
    const fill = (zoom: { minzoom?: number; maxzoom?: number }): OverlayConfig["layers"][number] => ({
      suffix: "fill", type: "fill", ...zoom, layout, filter, paint: (_dark, p) => ({ "fill-color": color, "fill-opacity": opacity(p) }),
    });
    return [
      {
        id, sourceUrl: `./forestry/${d.file}_z4_10.pmtiles`, sourceId: `${d.sourceId}-z4-10`,
        pmtiles: { sourceLayer: `${d.base}_z4_10`, minzoom: 4, maxzoom: 10 }, attribution, rebuildOnParamChange: ["fill"],
        layers: [fill({ maxzoom: 11 })],
      },
      {
        id, sourceUrl: `./forestry/${d.file}.pmtiles`, sourceId: d.sourceId,
        pmtiles: { sourceLayer: d.base, minzoom: 11, maxzoom: 14 }, attribution, rebuildOnParamChange: ["fill", "outline"],
        layers: [
          fill({ minzoom: 11 }),
          { suffix: "outline", type: "line", minzoom: 11, layout, filter, paint: (dark, p) => ({
            "line-color": dark ? "#e2e8f0" : color, "line-width": ["interpolate", ["linear"], ["zoom"], 11, 0.2, 14, 0.8], "line-opacity": Math.min(1, opacity(p) + 0.2),
          }) },
        ],
      },
    ] satisfies OverlayConfig[];
  });
}

/**
 * 台灣圖層延伸 B7：縣市涵蓋表的「未涵蓋」斜線。缺值畫法沿用 F-3（透明底＋單向細斜線，map-layers §3.3），
 * 面取既有 base_map/county_boundary.pmtiles（「名稱」欄）；與點層同 id 的第二個 config，不可點、不吃類別篩選。
 * fill-pattern 的圖由 overlayManager.addOverlay 依 `map-hatch-*` 名稱自動補（兩種底圖都備好）。
 */
function countyUncoveredHatchOverlay(id: B7CoverageKey, sourceId: string, attribution: string): OverlayConfig {
  // 社福據點的斜線跟類別篩選走（只勾實物銀行＝沒有實物銀行名冊的縣市）；其餘層固定
  const byFilter = id === "countyWelfarePoints";
  const namesOf = (p?: Record<string, number>): readonly string[] => byFilter ? welfareUncoveredCounties(p?.countyWelfarePointsCatMask) : B7_COUNTY_COVERAGE[id];
  return {
    id, sourceUrl: "./base_map/county_boundary.pmtiles", sourceId,
    pmtiles: { sourceLayer: "county_boundary", minzoom: 0, maxzoom: 14 }, attribution,
    ...(byFilter ? { rebuildOnParamChange: ["hatch"] } : {}),
    layers: [{
      suffix: "hatch", type: "fill", minzoom: 4, skipCategoryFilter: true,
      filter: (p?: Record<string, number>) => ["in", ["get", "名稱"], ["literal", [...namesOf(p)]]],
      paint: (isDark, p) => ({ "fill-pattern": hatchImageId("missing", isDark), "fill-opacity": Math.min(1, p?.[`${id}Opacity`] ?? 0.9) }),
    }],
  };
}

/** B7 路燈：0.01° 網格點位數 7 階（低 → 高），非數值灰。 */
function streetlightGridColorExpr(colors: readonly string[]): unknown[] {
  const value = ["get", "n_lights"];
  const step: unknown[] = ["step", value, colors[0]];
  for (let i = 1; i < STREETLIGHT_GRID_STEPS.length; i++) step.push(STREETLIGHT_GRID_STEPS[i], colors[i]);
  return ["case", ["==", ["typeof", value], "number"], step, ATLAS_OTHER_COLOR];
}

/** B7 縣市路燈：未涵蓋縣市斜線＋z4–11 網格（點位數色階）＋z12 起逐點（LED 判讀分色、類別篩選只作用在逐點）。 */
function countyStreetlightsOverlays(): OverlayConfig[] {
  const id = "countyStreetlights";
  const attribution = `各縣市政府 路燈點位清冊（data.gov.tw；高雄、彰化、桃園為部分涵蓋）· ${OGDL_ATTR}`;
  const opacity = (p?: Record<string, number>) => p?.countyStreetlightsOpacity ?? 0.8;
  const points = publicLifePointOverlay(id, "./civic_facilities/county_streetlights_v1.pmtiles", "county-streetlights", streetlightLedColorExpr(), { sourceLayer: "county_streetlights", minzoom: 12, maxzoom: 14 }, attribution, [1.2, 2.6]);
  return [
    countyUncoveredHatchOverlay(id, "county-streetlights-uncovered", attribution),
    {
      id, sourceUrl: "./civic_facilities/county_streetlights_grid_v1.pmtiles", sourceId: "county-streetlights-grid",
      pmtiles: { sourceLayer: "county_streetlights_grid", minzoom: 4, maxzoom: 11 }, attribution,
      // 網格撐到逐點出現（z12）前；用滑桿透明度，不用熱區（逐點檔 z12 才有圖磚）
      layers: [{ suffix: "fill", type: "fill", maxzoom: 12, skipCategoryFilter: true, paint: (isDark, p) => ({
        "fill-color": streetlightGridColorExpr(gridRampFor(id, isDark, STREETLIGHT_GRID_STEPS.length)),
        "fill-opacity": opacity(p),
      }) }],
    },
    { ...points, layers: points.layers.map((l) => ({ ...l, minzoom: 12 })) },
  ];
}

/** G53 批 2／3 監理所站＋轄區：面依 select 切汽車／機車業務（不吃所站種類篩選），點用 publicLifePointOverlay＋種類篩選。 */
function vehicleInspectionOverlays(): OverlayConfig[] {
  const id = "vehicleInspectionOffices";
  const attribution = `交通部公路局 監理所站名冊（data.gov.tw 14203）· ${OGDL_ATTR}；3 處位置 © OpenStreetMap contributors（ODbL）`;
  const opacity = (p?: Record<string, number>) => p?.vehicleInspectionOfficesOpacity ?? 0.9;
  const filter = (p?: Record<string, number>) => ["==", ["get", "service"], (p?.vehicleInspectionOfficesViewIdx ?? 0) === 1 ? "motorcycle" : "car"];
  const color = matchColorExpr("office_id", VIO_ZONE_OPTIONS);
  return [
    {
      id, sourceUrl: "./geo/vehicle_inspection_jurisdictions_1150421.pmtiles", sourceId: "vehicle-inspection-jurisdictions",
      pmtiles: { sourceLayer: "vehicle_inspection_jurisdictions", minzoom: 4, maxzoom: 12 }, attribution, rebuildOnParamChange: ["fill", "outline"],
      layers: [
        { suffix: "fill", type: "fill", skipCategoryFilter: true, filter, paint: (_dark, p) => ({ "fill-color": color, "fill-opacity": 0.25 * opacity(p) }) },
        { suffix: "outline", type: "line", skipCategoryFilter: true, filter, paint: (_dark, p) => ({
          "line-color": color, "line-width": ["interpolate", ["linear"], ["zoom"], 5, 0.6, 10, 1.6], "line-opacity": Math.min(1, opacity(p) + 0.1),
        }) },
      ],
    },
    publicLifePointOverlay(id, "./geo/vehicle_inspection_offices_1150421.pmtiles", "vehicle-inspection-offices", matchColorExpr("office_kind", VIO_KIND_OPTIONS), { sourceLayer: "vehicle_inspection_offices", minzoom: 4, maxzoom: 14 }, attribution, [4, 8]),
  ];
}

/**
 * 改善山區行動通訊站點：點層＋示意涵蓋光暈。來源沒有基地台位置與涵蓋半徑，光暈半徑是示意的固定 500 m
 * （非實測訊號範圍，圖例與彈窗皆註明）；光暈不可點、跟類別篩選與透明度滑桿走。
 */
function mountainMobileOverlay(): OverlayConfig {
  const base = publicLifePointOverlay("mountainMobileImprovement", "./geo/mountain_mobile_improvement_v1.pmtiles", "mountain-mobile-improvement", mountainMobileColorExpr(), { sourceLayer: "mountain_mobile_improvement", minzoom: 4, maxzoom: 14 }, `數位發展部 改善山區行動通訊站點（data.gov.tw 160533、173234）· ${OGDL_ATTR}`, [4, 8]);
  return {
    ...base,
    rebuildOnParamChange: [...(base.rebuildOnParamChange ?? []), "coverage"],
    layers: [
      { suffix: "coverage", type: "circle", minzoom: 8, paint: (_dark, p) => ({
        "circle-color": mountainMobileColorExpr(),
        // 500 m 在 lat≈23.5° 的像素半徑：500·2^z / (78271.5·cos23.5°)；z8 約 1.8 px、z16 約 456 px
        "circle-radius": ["interpolate", ["exponential", 2], ["zoom"], 8, 1.8, 16, 456],
        "circle-opacity": 0.14 * ((p?.mountainMobileImprovementOpacity ?? 0.9) / 0.9),
        "circle-stroke-width": 0,
      }) },
      ...base.layers,
    ],
  };
}
/**
 * 戶政事務所轄下辦公據點（戶政司 7437 的 office_kind=branch，119 點）：補進 govServiceOffices（同 id、另一份 PMTiles）。
 * 主所以站上 GeoJSON 為準，這裡只畫 branch；圖磚沒有 `type` 欄，故不吃一般類別篩選，改讀「戶政辦公據點」那一位元。
 */
function govHouseholdBranchOverlay(): OverlayConfig {
  const bit = 1 << GOV_HR_BRANCH_FILTER_INDEX;
  const filter = (p?: Record<string, number>): unknown[] => {
    const mask = p?.govServiceOfficesCatMask;
    const on = mask === undefined || !Number.isFinite(mask) || (Math.trunc(mask) & bit) !== 0;
    return ["==", ["get", "office_kind"], on ? "branch" : "__multi_select_none__"];
  };
  const radius = (scale: number): unknown => ["interpolate", ["linear"], ["zoom"], 6, 4 * scale, 12, 8 * scale];
  // 用 match 表達式（與主所／公所同一寫法），暗底提亮的色彩對照才會把這一類算進去，不改變既有三類在淺色底的顯示
  const branchColor = ["match", ["get", "office_kind"], "branch", GOV_HR_BRANCH_COLOR, GOV_HR_BRANCH_COLOR];
  return {
    id: "govServiceOffices", sourceUrl: "./civic_facilities/household_registration_offices_7437_v2.pmtiles", sourceId: "gov-service-offices-hro-branch",
    pmtiles: { sourceLayer: "household_registration_offices", minzoom: 4, maxzoom: 14 },
    attribution: `內政部戶政司 戶政事務所與辦公據點（data.gov.tw 7437，地址定位）· ${OGDL_ATTR}`,
    rebuildOnParamChange: ["glow", "circle"],
    layers: [
      { suffix: "glow", type: "circle", skipCategoryFilter: true, filter, paint: (_dark, p) => ({
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 8 * (p?.govServiceOfficesScale ?? 1), 12, 16 * (p?.govServiceOfficesScale ?? 1)],
        "circle-blur": 1, "circle-color": GOV_HR_BRANCH_COLOR, "circle-opacity": 0.15,
      }) },
      { suffix: "circle", type: "circle", skipCategoryFilter: true, filter, paint: (_dark, p) => ({
        "circle-radius": radius(p?.govServiceOfficesScale ?? 1), "circle-color": branchColor,
        "circle-stroke-color": "#3e2723", "circle-stroke-width": 0.5, "circle-opacity": p?.govServiceOfficesOpacity ?? 0.9,
      }) },
    ],
  };
}
const ATLAS_OVERLAYS: OverlayConfig[] = [
  ...vegetationForestTypesOverlays(),
  ...iOceanFishingOverlays(),
  ...vehicleInspectionOverlays(),
  // ── 台灣圖層待辦池第二＋三批 G53 批 2／3（2026-11-10）──
  ...tedsGridEmissionsOverlays(),
  {
    // 衛星植被擾動（實驗）全台事件面：z8 起（代表點 companion 自動產生、預設點＋熱區）；年份／強度／開始月份／最短天數篩選放在面子圖層，companion 沿用
    id: "operaDistEvents", sourceUrl: OPERA_DIST_EVENTS_URL, sourceId: "opera-dist-events",
    pmtiles: { sourceLayer: OPERA_DIST_EVENTS_SOURCE_LAYER, minzoom: OPERA_DIST_EVENTS_MINZOOM, maxzoom: OPERA_DIST_EVENTS_MAXZOOM },
    attribution: OPERA_DIST_ATTRIBUTION, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("operaDistEvents", operaDistSeverityColorExpr(), 0.7, undefined, operaDistEventsFilter),
  },
  {
    // 花蓮 0403 地震崩塌塊（operaDistQuake 第二個 config，疊在前段的 Sentinel-2 底圖上）：依恢復級距上色
    id: "operaDistQuake", sourceUrl: OPERA_DIST_QUAKE_URL, sourceId: "opera-dist-quake",
    pmtiles: { sourceLayer: OPERA_DIST_QUAKE_SOURCE_LAYER, minzoom: OPERA_DIST_QUAKE_MINZOOM, maxzoom: OPERA_DIST_QUAKE_MAXZOOM },
    attribution: OPERA_DIST_ATTRIBUTION,
    layers: polygonLayers("operaDistQuake", operaDistRecoveryColorExpr(), 0.6),
  },
  {
    // 大型崩塌地點（2026-12-11）：範圍多邊形 z10 起（代表點 companion 由 repPointLayers 產生、依最大面積分大小；預設「面」＝縮小看點、放大看範圍）；顏色＝現在恢復程度
    id: "largeLandslideSites", sourceUrl: LARGE_LANDSLIDE_SITES_URL, sourceId: "large-landslide-sites",
    pmtiles: { sourceLayer: LARGE_LANDSLIDE_SITES_SOURCE_LAYER, minzoom: LARGE_LANDSLIDE_SITES_MINZOOM, maxzoom: LARGE_LANDSLIDE_SITES_MAXZOOM },
    attribution: LARGE_LANDSLIDE_SITES_ATTRIBUTION,
    layers: polygonLayers("largeLandslideSites", largeLandslideRecoveryColorExpr(), 0.55, LARGE_LANDSLIDE_SITES_POLYGON_FROM_ZOOM),
  },
  {
    // 事件型崩塌：面 z10 起（代表點 companion 自動產生、預設點＋熱區）；年度＋事件類型篩選放在面子圖層，companion 沿用
    id: "landslideEventCatalog", sourceUrl: "./hazards/landslide_event_catalog_093_114.pmtiles", sourceId: "landslide-event-catalog",
    pmtiles: { sourceLayer: "landslide_event_catalog", minzoom: 10, maxzoom: 14 },
    attribution: `農業部農村發展及水土保持署 事件型崩塌目錄 93–114 年（data.gov.tw 96823 等 22 筆）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("landslideEventCatalog", landslideEventColorExpr(), 0.7, undefined, (p) => landslideEventFilter(p?.landslideEventCatalogYearMask, p?.landslideEventCatalogTypeMask)),
  },
  {
    // 污染管制區：面 z8 起（代表點 companion 由 repPointLayers 自動產生、預設點）；列管狀態篩選放在面子圖層，companion 沿用
    id: "pollutionControlZones", sourceUrl: "./environment/pollution_control_zones_202611.pmtiles", sourceId: "pollution-control-zones",
    pmtiles: { sourceLayer: "pollution_control_zones", minzoom: 8, maxzoom: 14 },
    attribution: `環境部 土壤污染管制區（data.gov.tw 6384）、地下水污染管制區（35092）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("pollutionControlZones", pollutionZoneColorExpr(), 0.6, undefined, (p) => pollutionZoneStatusFilter(p?.pollutionControlZonesStatusMask)),
  },
  publicLifePointOverlay("fireworksSites", "./geo/fireworks_sites_7070_v2.pmtiles", "fireworks-sites", matchColorExpr("site_kind", FIREWORKS_KIND_OPTIONS), { sourceLayer: "fireworks_sites", minzoom: 4, maxzoom: 14 }, `內政部消防署 爆竹煙火製造及儲存場所（data.gov.tw 7070，地址定位）· ${OGDL_ATTR}`, [4, 8]),
  // 台灣圖層延伸 B2（2026-11-20）
  publicLifePointOverlay("forestAlishanRail", "./forestry/alishan_forest_railway_points_v1.pmtiles", "forest-alishan-rail", alishanRailColorExpr(), { sourceLayer: "alishan_forest_railway_points", minzoom: 4, maxzoom: 14 }, `農業部林業及自然保育署林業及文資處 阿里山林業鐵路車站（data.gov.tw 136446、38128）· ${OGDL_ATTR}`, [4, 8]),
  publicLifePointOverlay("ecoLabelHotels", "./environment/eco_label_hotels_145035.pmtiles", "eco-label-hotels", matchColorExpr("level", ECO_HOTEL_LEVEL_OPTIONS), { sourceLayer: "eco_label_hotels", minzoom: 4, maxzoom: 14 }, `環境部 環保標章旅館（data.gov.tw 145035、161312）· ${OGDL_ATTR}`, [3, 6]),
  mountainMobileOverlay(),
  // 台灣圖層延伸 B3（2026-11-20）
  govHouseholdBranchOverlay(),
  publicLifePointOverlay("namrBuoys", "./marine/namr_buoys_v1.pmtiles", "namr-buoys", matchColorExpr("buoy_kind", NAMR_BUOY_KIND_OPTIONS), { sourceLayer: "namr_buoys", minzoom: 4, maxzoom: 14 }, `國家海洋研究院 浮標站位（data.gov.tw 171309、171315）· ${OGDL_ATTR}`, [5, 9]),
  publicLifePointOverlay("towingYards", "./civic_facilities/towing_yards_v2.pmtiles", "towing-yards", ATLAS_LAYER_COLORS.towingYards, { sourceLayer: "towing_yards", minzoom: 4, maxzoom: 14 }, `內政部警政署 警察機關車輛違規拖吊保管場（data.gov.tw 7319，地址定位）· ${OGDL_ATTR}`, [4, 8]),
  publicLifePointOverlay("swcOutdoorClassrooms", "./education/swc_outdoor_classrooms_108030.pmtiles", "swc-outdoor-classrooms", ATLAS_LAYER_COLORS.swcOutdoorClassrooms, { sourceLayer: "swc_outdoor_classrooms", minzoom: 4, maxzoom: 14 }, `農業部農村發展及水土保持署 水土保持戶外教室及教學園區（data.gov.tw 108030）· ${OGDL_ATTR}`, [5, 9]),
  {
    // 一級生態檢核區：面積合計約台灣陸域六成 → 面 z8 起（代表點 companion 由 repPointLayers 產生，拉遠畫點）
    id: "swcEcoCheckZones", sourceUrl: "./hazards/swc_eco_check_zones_159097.pmtiles", sourceId: "swc-eco-check-zones",
    pmtiles: { sourceLayer: "swc_eco_check_zones", minzoom: 5, maxzoom: 14 },
    attribution: `農業部農村發展及水土保持署 109 年度水土保持工程第一級生態檢核區域（data.gov.tw 159097）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("swcEcoCheckZones", ATLAS_LAYER_COLORS.swcEcoCheckZones, 0.3, 8),
  },
  {
    // 機場限高面：7 機場 95 面、互相重疊；區劃類面（V-5 不做點／面切換）
    id: "airportHeightSurfaces", sourceUrl: "./coverage/airport_height_surfaces_35876.pmtiles", sourceId: "airport-height-surfaces",
    pmtiles: { sourceLayer: "airport_height_surfaces", minzoom: 4, maxzoom: 14 },
    attribution: `交通部民用航空局 機場周邊禁限建（限高）管制面（data.gov.tw 35876）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    // 暗底填色透明度 ×1.6（對比契約 C-3：淡色面疊暗陸要 ≥ 3；比照山坡地暗底版 ×1.5），淡底維持低透明度
    layers: polygonLayers("airportHeightSurfaces", airportSurfaceColorExpr(), 0.35).map((l) => (l.suffix === "fill" ? {
      ...l, paint: (dark: boolean, p?: Record<string, number>) => { const b = l.paint(dark, p); return dark ? { ...b, "fill-opacity": Math.min(1, Number(b["fill-opacity"]) * 1.6) } : b; },
    } : l)),
  },
  {
    // 地政事務所轄區：區劃面（V-5 不做點／面切換）
    id: "landOfficeJurisdiction", sourceUrl: "./civic_facilities/land_office_jurisdiction_13045.pmtiles", sourceId: "land-office-jurisdiction",
    pmtiles: { sourceLayer: "land_office_jurisdiction", minzoom: 4, maxzoom: 14 },
    attribution: `內政部國土測繪中心 地政事務所轄區（data.gov.tw 13045）、地政司 7620 · ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    // 淺灰白填色（暗底對比契約 C-3 要求淡色＋夠高的透明度，白灰比黃色柔和）；淡底的外框改深琥珀
    // 暗底填色透明度 ×1.6（同上，C-3）
    layers: polygonLayers("landOfficeJurisdiction", ATLAS_LAYER_COLORS.landOfficeJurisdiction, 0.25).map((l) => (l.suffix === "outline" ? {
      ...l, paint: (dark: boolean, p?: Record<string, number>) => ({ ...l.paint(dark, p), "line-color": dark ? "#e2e8f0" : "#a16207" }),
    } : { ...l, paint: (dark: boolean, p?: Record<string, number>) => { const b = l.paint(dark, p); return dark ? { ...b, "fill-opacity": Math.min(1, Number(b["fill-opacity"]) * 1.6) } : b; } })).concat([
      // 點「機關便民據點」的地政事務所點時由 useLandOfficeHighlight 把 filter 換成該所轄區（平時空篩選＝不畫）
      { suffix: "highlight-fill", type: "fill", filter: ["==", ["get", "office_title_7620"], "__none__"], paint: (dark: boolean) => ({ "fill-color": "#fde047", "fill-opacity": dark ? 0.35 : 0.3 }) },
      { suffix: "highlight-line", type: "line", filter: ["==", ["get", "office_title_7620"], "__none__"], paint: (dark: boolean) => ({ "line-color": dark ? "#fde047" : "#a16207", "line-width": 2.5, "line-opacity": 1 }) },
    ] as OverlayConfig["layers"]),
  },
  publicLifePointOverlay("npSpeciesSites", "./environment/np_species_survey_points_sites_73252_lt2.pmtiles", "np-species-sites", matchColorExpr("park", NP_PARK_OPTIONS), { sourceLayer: "np_species_survey_points", minzoom: 4, maxzoom: 14 }, `內政部國家公園署 國家公園物種調查（data.gov.tw 73252；部分座標經模糊處理）· ${OGDL_ATTR}`, [2, 5], { dense: { pointsFromZoom: DENSE_FROM.npSpeciesSites, intensity: 0.2 } }),
  publicLifePointOverlay("itaiwanHotspots", "./geo/itaiwan_hotspots_5962.pmtiles", "itaiwan-hotspots", matchColorExpr("venue_type", ITAIWAN_VENUE_OPTIONS), { sourceLayer: "itaiwan_hotspots", minzoom: 4, maxzoom: 14 }, `國家發展委員會 iTaiwan 公共區域免費無線上網熱點（data.gov.tw 5962）· ${OGDL_ATTR}`, [2, 4.5], { dense: { pointsFromZoom: DENSE_FROM.itaiwanHotspots, intensity: 0.6 } }),
  // 菸害空間、空杯回收、便民據點（2026-12-01）
  {
    id: "smokeFreePlaces", sourceUrl: "./harm_reduction/smoke_free_places_areas_20261201.pmtiles", sourceId: "smoke-free-places",
    pmtiles: { sourceLayer: "smoke_free_places_areas", minzoom: 8, maxzoom: 15 },
    attribution: `臺北市政府衛生局 禁菸場所（data.gov.tw 179014）、國健署及縣市政府名單 · ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("smokeFreePlaces", matchColorExpr("venue_category", SMOKE_FREE_VENUE_OPTIONS), 0.5),
  },
  publicLifePointOverlay("designatedSmokingAreas", "./harm_reduction/designated_smoking_areas_20261124.pmtiles", "designated-smoking-areas", matchColorExpr("kind", SMOKING_AREA_KIND_OPTIONS), { sourceLayer: "designated_smoking_areas", minzoom: 4, maxzoom: 14 }, `臺北市政府衛生局 指定吸菸區（data.gov.tw 177504）· ${OGDL_ATTR}`, [3.5, 7]),
  publicLifePointOverlay("cupRecyclePoints", "./environment/cup_recycle_points_20261126.pmtiles", "cup-recycle-points", ATLAS_LAYER_COLORS.cupRecyclePoints, { sourceLayer: "cup_recycle_points", minzoom: 4, maxzoom: 14 }, `臺北市政府環境保護局 空杯回收點（data.gov.tw 178764）· ${OGDL_ATTR}`, [3, 6]),
  publicLifePointOverlay("laborInsuranceOffices", "./civic_facilities/labor_insurance_offices_20260625.pmtiles", "labor-insurance-offices", ATLAS_LAYER_COLORS.laborInsuranceOffices, { sourceLayer: "labor_insurance_offices", minzoom: 4, maxzoom: 14 }, `勞動部勞工保險局 辦事處（data.gov.tw 6061）· ${OGDL_ATTR}`, [4, 8]),
  publicLifePointOverlay("employmentServiceSites", "./civic_facilities/employment_service_sites_20261202.pmtiles", "employment-service-sites", matchColorExpr("site_kind", EMPLOYMENT_SITE_KIND_OPTIONS), { sourceLayer: "employment_service_sites", minzoom: 4, maxzoom: 14 }, `勞動部勞動力發展署 就業服務據點（data.gov.tw 24562）· ${OGDL_ATTR}`, [3.5, 7]),
  publicLifePointOverlay("taxOffices", "./civic_facilities/tax_offices_20261201.pmtiles", "tax-offices", matchColorExpr("authority_group", TAX_GROUP_OPTIONS), { sourceLayer: "tax_offices", minzoom: 4, maxzoom: 14 }, `財政部各區國稅局、縣市地方稅務機關名冊（data.gov.tw 38110 等）· ${OGDL_ATTR}`, [4, 8]),
  // 台灣圖層補洞第一批（2026-12-23）
  {
    id: "pollutionPetitionHotspots", sourceUrl: "./environment/pollution_petition_hotspots_20261223.pmtiles", sourceId: "pollution-petition-hotspots",
    pmtiles: { sourceLayer: "pollution_petition_hotspots", minzoom: 6, maxzoom: 13 },
    attribution: `環境部 公害陳情熱區（data.gov.tw 6392）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("pollutionPetitionHotspots", petitionCountColorExpr, 0.7, undefined, (p) => petitionPeriodFilter(p?.pollutionPetitionHotspotsPeriodIdx)),
  },
  {
    id: "airQualityZones", sourceUrl: "./environment/air_quality_zones_20261223.pmtiles", sourceId: "air-quality-zones",
    pmtiles: { sourceLayer: "air_quality_zones", minzoom: 4, maxzoom: 11 },
    attribution: `環境部 空氣品質區（data.gov.tw 6380）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("airQualityZones", matchColorExpr("zone", AIR_QUALITY_ZONES_OPTIONS), 0.55),
  },
  {
    id: "airPollutionControlZones", sourceUrl: "./environment/air_pollution_control_zones_20261223.pmtiles", sourceId: "air-pollution-control-zones",
    pmtiles: { sourceLayer: "air_pollution_control_zones", minzoom: 4, maxzoom: 11 },
    attribution: `環境部 空氣污染防制區等級（data.gov.tw 6379）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("airPollutionControlZones", airControlColorExpr(), 0.6).map((l) => (l.suffix === "fill" ? { ...l, paint: (dark: boolean, p?: Record<string, number>) => ({ ...l.paint(dark, p), "fill-color": airControlColorExpr(p?.airPollutionControlZonesPollutantIdx) }) } : l)),
  },
  publicLifePointOverlay("nationalParkHazardSpots", "./hazards/national_park_hazard_spots_20261223.pmtiles", "national-park-hazard-spots", matchColorExpr("kind", NATIONAL_PARK_HAZARD_SPOTS_OPTIONS), { sourceLayer: "national_park_hazard_spots", minzoom: 6, maxzoom: 13 }, `內政部國家公園署 國家公園危險地點（data.gov.tw 169663、168070）· ${OGDL_ATTR}`, [3.5, 8]),
  publicLifePointOverlay("publicArtworks", "./culture/public_artworks_20261223.pmtiles", "public-artworks", matchColorExpr("venue", PUBLIC_ARTWORKS_OPTIONS), { sourceLayer: "public_artworks", minzoom: 5, maxzoom: 14 }, `文化部 公共藝術作品（data.gov.tw 6219）· ${OGDL_ATTR}`, [2.5, 6]),
  {
    id: "indigenousReservedLand", sourceUrl: "./indigenous_rural/indigenous_reserved_land_20261223.pmtiles", sourceId: "indigenous-reserved-land",
    pmtiles: { sourceLayer: "indigenous_reserved_land", minzoom: 5, maxzoom: 13 },
    attribution: `原住民族委員會 原住民保留地範圍（data.gov.tw 33685）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    // 山區小面多：縮小時外框會蓋過填色，z10 起才畫
    layers: polygonLayers("indigenousReservedLand", ATLAS_LAYER_COLORS.indigenousReservedLand, 0.6).map((l) => (l.suffix === "outline" ? { ...l, minzoom: 10 } : l)),
  },
  {
    id: "indigenousTraditionalTerritory", sourceUrl: "./indigenous_rural/indigenous_traditional_territory_20261223.pmtiles", sourceId: "indigenous-traditional-territory",
    pmtiles: { sourceLayer: "indigenous_traditional_territory", minzoom: 5, maxzoom: 13 },
    attribution: `原住民族委員會 傳統領域公告；調查成果（data.gov.tw 45350）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("indigenousTraditionalTerritory", matchColorExpr("status", INDIGENOUS_TRADITIONAL_TERRITORY_OPTIONS), 0.55, undefined, (p) => territoryShowFilter(p?.indigenousTraditionalTerritoryShowIdx)),
  },
  publicLifePointOverlay("coolingSpots", "./environment/cooling_spots_20261223.pmtiles", "cooling-spots", matchColorExpr("kind", COOLING_SPOTS_OPTIONS), { sourceLayer: "cooling_spots", minzoom: 5, maxzoom: 14 }, `環境部 涼適點（data.gov.tw 177893）· ${OGDL_ATTR}`, [2.5, 6], { dense: { pointsFromZoom: DENSE_FROM.coolingSpots, intensity: 1 } }),
  publicLifePointOverlay("hakkaSites", "./indigenous_rural/hakka_sites_20261223.pmtiles", "hakka-sites", ATLAS_LAYER_COLORS.hakkaSites, { sourceLayer: "hakka_sites", minzoom: 5, maxzoom: 13 }, `客家委員會 客庄景點（data.gov.tw 162963）· ${OGDL_ATTR}`, [4, 8]),
  publicLifePointOverlay("lifeJacketStations", "./marine/life_jacket_stations_20261223.pmtiles", "life-jacket-stations", ATLAS_LAYER_COLORS.lifeJacketStations, { sourceLayer: "life_jacket_stations", minzoom: 5, maxzoom: 13 }, `海洋委員會海巡署 救生衣借用站（data.gov.tw 157575）· ${OGDL_ATTR}`, [4, 9]),
  {
    id: "groundwaterRechargeZones", sourceUrl: "./geo/groundwater_recharge_zones_20261223.pmtiles", sourceId: "groundwater-recharge-zones",
    pmtiles: { sourceLayer: "groundwater_recharge_zones", minzoom: 5, maxzoom: 13 },
    attribution: `經濟部地質調查及礦業管理中心 地下水補注地質敏感區（data.gov.tw 27744）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("groundwaterRechargeZones", ATLAS_LAYER_COLORS.groundwaterRechargeZones, 0.6),
  },
  {
    id: "geologicalHeritageZones", sourceUrl: "./geo/geological_heritage_zones_20261223.pmtiles", sourceId: "geological-heritage-zones",
    pmtiles: { sourceLayer: "geological_heritage_zones", minzoom: 5, maxzoom: 13 },
    attribution: `經濟部地質調查及礦業管理中心 地質遺跡地質敏感區（data.gov.tw 27744）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("geologicalHeritageZones", ATLAS_LAYER_COLORS.geologicalHeritageZones, 0.6),
  },
  // 台灣圖層補洞第二批（2026-12-23）
  {
    id: "volcanoHazardPotential", sourceUrl: "./hazards/volcano_hazard_potential_20261223.pmtiles", sourceId: "volcano-hazard-potential",
    pmtiles: { sourceLayer: "volcano_hazard_potential", minzoom: 6, maxzoom: 14 },
    attribution: `經濟部地質調查及礦業管理中心 火山災害潛勢（data.gov.tw 162529）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("volcanoHazardPotential", matchColorExpr("volcano", VOLCANO_HAZARD_POTENTIAL_OPTIONS), 0.55, undefined, (p) => volcanoScenarioFilter(p?.volcanoHazardPotentialScenarioIdx)),
  },
  {
    id: "nationalParkZoning", sourceUrl: "./geo/national_park_zoning_20261223.pmtiles", sourceId: "national-park-zoning",
    pmtiles: { sourceLayer: "national_park_zoning", minzoom: 5, maxzoom: 14 },
    attribution: `內政部國家公園署 國家公園使用分區（data.gov.tw 174421）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("nationalParkZoning", matchColorExpr("zone", NATIONAL_PARK_ZONING_OPTIONS), 0.6),
  },
  {
    id: "feederHostingCapacity", sourceUrl: "./energy/feeder_hosting_capacity_20261223.pmtiles", sourceId: "feeder-hosting-capacity",
    pmtiles: { sourceLayer: "feeder_hosting_capacity", minzoom: 6, maxzoom: 12 },
    attribution: `台灣電力公司 饋線可併網容量（data.gov.tw 161874）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("feederHostingCapacity", matchColorExpr("capacity_class", FEEDER_HOSTING_CAPACITY_OPTIONS), 0.65).map((l) => (l.suffix === "outline" ? { ...l, minzoom: 11 } : l)),
  },
  publicLifePointOverlay("trafficSignalsMultiCity", "./road/traffic_signals_multi_20261223.pmtiles", "traffic-signals-multi", matchColorExpr("city", TRAFFIC_SIGNALS_MULTI_CITY_OPTIONS), { sourceLayer: "traffic_signals_multi", minzoom: 5, maxzoom: 14 }, `臺南市、臺北市、澎湖縣政府 交通號誌（臺南、臺北、澎湖）（data.gov.tw 137239、121890、113153）· ${OGDL_ATTR}`, [2.5, 6], { dense: { pointsFromZoom: DENSE_FROM.trafficSignalsMultiCity, intensity: 1 } }),
  {
    id: "coastOilSensitivity", sourceUrl: "./marine/coast_esi_20261223.pmtiles", sourceId: "coast-esi",
    pmtiles: { sourceLayer: "coast_esi", minzoom: 5, maxzoom: 13 },
    attribution: "海洋委員會海洋保育署 海岸油污敏感指標（授權未明示）", rebuildOnParamChange: ["line"],
    layers: [{
      suffix: "line", type: "line", layout: { "line-join": "round", "line-cap": "round" },
      paint: (_dark, p) => ({ "line-color": matchColorExpr("esi_group", COAST_OIL_SENSITIVITY_OPTIONS), "line-width": ["interpolate", ["linear"], ["zoom"], 6, 1.2, 10, 2.5, 14, 5], "line-opacity": p?.coastOilSensitivityOpacity ?? 0.95 }),
    }],
  },
  publicLifePointOverlay("irrigationWaterQuality", "./water_resources/irrigation_water_quality_20261223.pmtiles", "irrigation-water-quality", matchColorExpr("ec_class", IRRIGATION_WATER_QUALITY_OPTIONS), { sourceLayer: "irrigation_water_quality", minzoom: 5, maxzoom: 13 }, "農業部 灌溉水質監測點（授權未明示）", [3, 7]),
  publicLifePointOverlay("droughtWells", "./water_resources/drought_wells_20261223.pmtiles", "drought-wells", matchColorExpr("depth_class", DROUGHT_WELLS_OPTIONS), { sourceLayer: "drought_wells", minzoom: 5, maxzoom: 13 }, "經濟部水利署 公有抗旱井（授權未明示）", [3.5, 8]),
  {
    id: "legislativeDistricts11", sourceUrl: "./geo/legislative_districts_11_20261223.pmtiles", sourceId: "legislative-districts-11",
    pmtiles: { sourceLayer: "legislative_districts_11", minzoom: 5, maxzoom: 13 },
    attribution: `中央選舉委員會 立委選舉區（第 11 屆）（data.gov.tw 170247）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("legislativeDistricts11", ATLAS_LAYER_COLORS.legislativeDistricts11, 0.65),
  },
  publicLifePointOverlay("eastScreenlineTraffic", "./road/screenline_traffic_20261223.pmtiles", "screenline-traffic", matchColorExpr("volume_class", EAST_SCREENLINE_TRAFFIC_OPTIONS), { sourceLayer: "screenline_traffic", minzoom: 5, maxzoom: 12 }, `交通部運輸研究所 東部公路車流量調查點（data.gov.tw 167694）· ${OGDL_ATTR}`, [5, 11]),
  {
    id: "disusedRailways", sourceUrl: "./rail/disused_railways_20261223.pmtiles", sourceId: "disused-railways",
    pmtiles: { sourceLayer: "disused_railways", minzoom: 6, maxzoom: 14 },
    attribution: "© OpenStreetMap contributors（ODbL）", rebuildOnParamChange: ["line"],
    layers: [{
      suffix: "line", type: "line", layout: { "line-join": "round", "line-cap": "round" },
      paint: (_dark, p) => ({ "line-color": matchColorExpr("status", DISUSED_RAILWAYS_OPTIONS), "line-width": ["interpolate", ["linear"], ["zoom"], 6, 1.2, 10, 2.5, 14, 5], "line-opacity": p?.disusedRailwaysOpacity ?? 0.9 }),
    }],
  },
  // 港口設施（2026-12-31）
  {
    id: "fishingPortAreas", sourceUrl: "./geo/fishing_port_areas_20261231.pmtiles", sourceId: "fishing-port-areas", pmtiles: { sourceLayer: "fishing_port_areas", minzoom: 6, maxzoom: 14 },
    attribution: `農業部漁業署 漁港區域電子圖資（data.gov.tw 174140、127578、41755）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: [
      { suffix: "fill", type: "fill", filter: () => ["==", ["geometry-type"], "Polygon"], paint: (_dark, p) => ({ "fill-color": matchColorExpr("kind", FISHING_PORT_AREA_OPTIONS), "fill-opacity": (p?.fishingPortAreasOpacity ?? 0.9) * 0.75 }) },
      { suffix: "outline", type: "line", filter: () => ["==", ["geometry-type"], "Polygon"], paint: (_dark, p) => ({ "line-color": matchColorExpr("kind", FISHING_PORT_AREA_OPTIONS), "line-width": lineWidthExpr("standard", p?.fishingPortAreasScale ?? 1), "line-opacity": p?.fishingPortAreasOpacity ?? 0.9 }) },
    ],
  },
  {
    id: "portStructures", sourceUrl: "./geo/port_structures_20261231.pmtiles", sourceId: "port-structures", pmtiles: { sourceLayer: "port_structures", minzoom: 6, maxzoom: 14 },
    attribution: `© OpenStreetMap contributors（ODbL）`, rebuildOnParamChange: ["fill", "outline", "line"],
    layers: [
      { suffix: "fill", type: "fill", filter: () => ["==", ["geometry-type"], "Polygon"], paint: (_dark, p) => ({ "fill-color": matchColorExpr("kind", PORT_STRUCTURE_OPTIONS), "fill-opacity": (p?.portStructuresOpacity ?? 0.9) * 0.55 }) },
      { suffix: "outline", type: "line", filter: () => ["==", ["geometry-type"], "Polygon"], paint: (_dark, p) => ({ "line-color": matchColorExpr("kind", PORT_STRUCTURE_OPTIONS), "line-width": lineWidthExpr("standard", p?.portStructuresScale ?? 1), "line-opacity": p?.portStructuresOpacity ?? 0.9 }) },
      { suffix: "line", type: "line", filter: () => ["==", ["geometry-type"], "LineString"], layout: { "line-join": "round", "line-cap": "round" }, paint: (_dark, p) => ({ "line-color": matchColorExpr("kind", PORT_STRUCTURE_OPTIONS), "line-width": lineWidthExpr("emphasis", p?.portStructuresScale ?? 1), "line-opacity": p?.portStructuresOpacity ?? 0.9 }) },
    ],
  },
  publicLifePointOverlay("wharfPoints", "./geo/wharf_points_20261231.pmtiles", "wharf-points", matchColorExpr("kind", WHARF_OPTIONS), { sourceLayer: "wharf_points", minzoom: 5, maxzoom: 14 }, `內政部國土測繪中心（data.gov.tw 73227、73228）；交通部航港局（126692）；交通部觀光署（102465）；新北市（125214）；臺北市（143888）· ${OGDL_ATTR}；© OpenStreetMap contributors（ODbL）`, [3, 6.5]),
  publicLifePointOverlay("navAids", "./geo/nav_aids_20261231.pmtiles", "nav-aids", matchColorExpr("kind", NAV_AID_OPTIONS), { sourceLayer: "nav_aids", minzoom: 5, maxzoom: 14 }, `交通部航港局 燈塔燈質表（data.gov.tw 28142）· ${OGDL_ATTR}；© OpenStreetMap contributors（ODbL）`, [2.5, 6]),
  {
    id: "ferryRoutes", sourceUrl: "./geo/ferry_routes_20261231.pmtiles", sourceId: "ferry-routes", pmtiles: { sourceLayer: "ferry_routes", minzoom: 4, maxzoom: 14 },
    attribution: `© OpenStreetMap contributors（ODbL）`, rebuildOnParamChange: ["line"],
    layers: [
      { suffix: "line", type: "line", filter: () => ["==", ["geometry-type"], "LineString"], layout: { "line-join": "round", "line-cap": "round" }, paint: (_dark, p) => ({ "line-color": matchColorExpr("kind", FERRY_ROUTE_OPTIONS), "line-width": lineWidthExpr("emphasis", p?.ferryRoutesScale ?? 1), "line-opacity": p?.ferryRoutesOpacity ?? 0.8 }) },
    ],
  },
  // 航空設施（2026-12-31）
  {
    id: "airfieldSurfaces", sourceUrl: "./geo/airfield_surfaces_20261231.pmtiles", sourceId: "airfield-surfaces", pmtiles: { sourceLayer: "airfield_surfaces", minzoom: 7, maxzoom: 14 },
    attribution: `© OpenStreetMap contributors（ODbL）`, rebuildOnParamChange: ["fill", "outline", "line"],
    layers: [
      { suffix: "fill", type: "fill", filter: () => ["==", ["geometry-type"], "Polygon"], paint: (_dark, p) => ({ "fill-color": matchColorExpr("kind", AIRFIELD_OPTIONS), "fill-opacity": (p?.airfieldSurfacesOpacity ?? 0.9) * 0.75 }) },
      { suffix: "outline", type: "line", filter: () => ["==", ["geometry-type"], "Polygon"], paint: (_dark, p) => ({ "line-color": matchColorExpr("kind", AIRFIELD_OPTIONS), "line-width": lineWidthExpr("standard", p?.airfieldSurfacesScale ?? 1), "line-opacity": p?.airfieldSurfacesOpacity ?? 0.9 }) },
      { suffix: "line", type: "line", filter: () => ["==", ["geometry-type"], "LineString"], layout: { "line-join": "round", "line-cap": "round" }, paint: (_dark, p) => ({ "line-color": matchColorExpr("kind", AIRFIELD_OPTIONS), "line-width": lineWidthExpr("emphasis", p?.airfieldSurfacesScale ?? 1), "line-opacity": p?.airfieldSurfacesOpacity ?? 0.9 }) },
    ],
  },
  publicLifePointOverlay("helipads", "./geo/helipads_20261231b.pmtiles", "helipads", matchColorExpr("kind", HELIPAD_OPTIONS), { sourceLayer: "helipads", minzoom: 5, maxzoom: 14 }, `內政部空中勤務總隊；交通部民用航空局；臺北市政府消防局（data.gov.tw 135118）；玉山國家公園管理處（163703）· ${OGDL_ATTR}；© OpenStreetMap contributors（ODbL）`, [3, 6.5]),
  publicLifePointOverlay("airportPoints", "./geo/airport_points_20261231.pmtiles", "airport-points", matchColorExpr("kind", AIRPORT_POINT_OPTIONS), { sourceLayer: "airport_points", minzoom: 9, maxzoom: 14 }, `© OpenStreetMap contributors（ODbL）`, [2.5, 6]),
  // 行人設施（2026-12-31）
  {
    id: "sidewalks", sourceUrl: "./geo/sidewalks_20261231b.pmtiles", sourceId: "sidewalks", pmtiles: { sourceLayer: "sidewalks", minzoom: 12, maxzoom: 14 },
    attribution: `內政部國土管理署 人行道（data.gov.tw 58791）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: [
      { suffix: "fill", type: "fill", filter: () => ["==", ["geometry-type"], "Polygon"], paint: (_dark, p) => ({ "fill-color": matchColorExpr("kind", SIDEWALK_OPTIONS), "fill-opacity": (p?.sidewalksOpacity ?? 0.9) * 0.75 }) },
      { suffix: "outline", type: "line", filter: () => ["==", ["geometry-type"], "Polygon"], paint: (_dark, p) => ({ "line-color": matchColorExpr("kind", SIDEWALK_OPTIONS), "line-width": lineWidthExpr("standard", p?.sidewalksScale ?? 1), "line-opacity": p?.sidewalksOpacity ?? 0.9 }) },
    ],
  },
  publicLifePointOverlay("pedestrianCrossings", "./geo/pedestrian_crossings_20261231.pmtiles", "pedestrian-crossings", matchColorExpr("kind", CROSSING_OPTIONS), { sourceLayer: "pedestrian_crossings", minzoom: 11, maxzoom: 14 }, `© OpenStreetMap contributors（ODbL）`, [2, 5], { dense: { pointsFromZoom: 13, intensity: 0.12 } }),
  {
    id: "crosswalksTpe", sourceUrl: "./geo/crosswalks_tpe_20261231.pmtiles", sourceId: "crosswalks-tpe", pmtiles: { sourceLayer: "crosswalks_tpe", minzoom: 13, maxzoom: 14 },
    attribution: `臺北市政府 行穿線（data.gov.tw 151593）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: [
      { suffix: "fill", type: "fill", filter: () => ["==", ["geometry-type"], "Polygon"], paint: (_dark, p) => ({ "fill-color": matchColorExpr("kind", CROSSWALK_TPE_OPTIONS), "fill-opacity": (p?.crosswalksTpeOpacity ?? 0.9) * 0.85 }) },
      { suffix: "outline", type: "line", filter: () => ["==", ["geometry-type"], "Polygon"], paint: (_dark, p) => ({ "line-color": matchColorExpr("kind", CROSSWALK_TPE_OPTIONS), "line-width": lineWidthExpr("standard", p?.crosswalksTpeScale ?? 1), "line-opacity": p?.crosswalksTpeOpacity ?? 0.9 }) },
    ],
  },
  {
    id: "paintedSidewalksTpe", sourceUrl: "./geo/painted_sidewalks_tpe_20261231.pmtiles", sourceId: "painted-sidewalks-tpe", pmtiles: { sourceLayer: "painted_sidewalks_tpe", minzoom: 11, maxzoom: 14 },
    attribution: `臺北市政府 標線型人行道（data.gov.tw 145867）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: [
      { suffix: "fill", type: "fill", filter: () => ["==", ["geometry-type"], "Polygon"], paint: (_dark, p) => ({ "fill-color": ATLAS_LAYER_COLORS.paintedSidewalksTpe, "fill-opacity": (p?.paintedSidewalksTpeOpacity ?? 0.9) * 0.85 }) },
      { suffix: "outline", type: "line", filter: () => ["==", ["geometry-type"], "Polygon"], paint: (_dark, p) => ({ "line-color": ATLAS_LAYER_COLORS.paintedSidewalksTpe, "line-width": lineWidthExpr("standard", p?.paintedSidewalksTpeScale ?? 1), "line-opacity": p?.paintedSidewalksTpeOpacity ?? 0.9 }) },
    ],
  },
  {
    id: "footbridges", sourceUrl: "./geo/footbridges_20261231b.pmtiles", sourceId: "footbridges", pmtiles: { sourceLayer: "footbridges", minzoom: 9, maxzoom: 14 },
    attribution: `臺北市（data.gov.tw 128907、128939）、臺南市（130226、139103）、新竹市政府（86541）· ${OGDL_ATTR}；© OpenStreetMap contributors（ODbL）`, rebuildOnParamChange: ["line", "site"],
    layers: [
      { suffix: "line", type: "line", filter: () => ["==", ["geometry-type"], "LineString"], layout: { "line-join": "round", "line-cap": "round" }, paint: (_dark, p) => ({ "line-color": matchColorExpr("kind", FOOTBRIDGE_OPTIONS), "line-width": lineWidthExpr("emphasis", p?.footbridgesScale ?? 1), "line-opacity": p?.footbridgesOpacity ?? 0.9 }) },
      { suffix: "site", type: "circle", filter: () => ["==", ["geometry-type"], "Point"], paint: (dark, p) => ({ "circle-color": matchColorExpr("kind", FOOTBRIDGE_OPTIONS), "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 3.5 * (p?.footbridgesScale ?? 1), 12, 7 * (p?.footbridgesScale ?? 1)], "circle-opacity": p?.footbridgesOpacity ?? 0.9, "circle-stroke-color": mapSeamColor(dark), "circle-stroke-width": 1, "circle-stroke-opacity": p?.footbridgesOpacity ?? 0.9 }) },
    ],
  },
  publicLifePointOverlay("curbRamps", "./geo/curb_ramps_20261231.pmtiles", "curb-ramps", matchColorExpr("kind", CURB_RAMP_OPTIONS), { sourceLayer: "curb_ramps", minzoom: 11, maxzoom: 14 }, `臺北市政府（data.gov.tw 134909）；臺中市政府（84493）· ${OGDL_ATTR}`, [2, 5], { dense: { pointsFromZoom: 13, intensity: 0.12 } }),
  // 道路與其他交通設施（2026-12-31）
  {
    id: "highwayBridges", sourceUrl: "./geo/highway_bridges_20261231.pmtiles", sourceId: "highway-bridges", pmtiles: { sourceLayer: "highway_bridges", minzoom: 6, maxzoom: 14 },
    attribution: `內政部國土測繪中心 通用電子地圖國道省道中線（data.gov.tw 73232）· ${OGDL_ATTR}`, rebuildOnParamChange: ["line"],
    layers: [
      { suffix: "line", type: "line", filter: () => ["==", ["geometry-type"], "LineString"], layout: { "line-join": "round", "line-cap": "round" }, paint: (_dark, p) => ({ "line-color": matchColorExpr("kind", HIGHWAY_BRIDGE_OPTIONS), "line-width": lineWidthExpr("emphasis", p?.highwayBridgesScale ?? 1), "line-opacity": p?.highwayBridgesOpacity ?? 0.9 }) },
    ],
  },
  publicLifePointOverlay("cityTrafficDevices", "./geo/city_traffic_devices_20261231.pmtiles", "city-traffic-devices", matchColorExpr("kind", CITY_DEVICE_OPTIONS), { sourceLayer: "city_traffic_devices", minzoom: 6, maxzoom: 14 }, `臺北市（data.gov.tw 135704、135705）；桃園市（139407、139410）；臺中市（84656、84657）；臺南市（166138、166141）；基隆市（59456）· ${OGDL_ATTR}`, [2.5, 6]),
  publicLifePointOverlay("busTerminals", "./geo/bus_terminals_20261231.pmtiles", "bus-terminals", matchColorExpr("kind", BUS_TERMINAL_OPTIONS), { sourceLayer: "bus_terminals", minzoom: 5, maxzoom: 14 }, `臺北市（data.gov.tw 135522）；臺南市（53570）；彰化縣（173691）· ${OGDL_ATTR}；© OpenStreetMap contributors（ODbL）`, [3, 6.5]),
  {
    id: "busLanes", sourceUrl: "./geo/bus_lanes_20261231.pmtiles", sourceId: "bus-lanes", pmtiles: { sourceLayer: "bus_lanes", minzoom: 7, maxzoom: 14 },
    attribution: `臺北市政府 公車專用道（data.gov.tw 121180）· ${OGDL_ATTR}；© OpenStreetMap contributors（ODbL）`, rebuildOnParamChange: ["line"],
    layers: [
      { suffix: "line", type: "line", filter: () => ["==", ["geometry-type"], "LineString"], layout: { "line-join": "round", "line-cap": "round" }, paint: (_dark, p) => ({ "line-color": matchColorExpr("kind", BUS_LANE_OPTIONS), "line-width": lineWidthExpr("emphasis", p?.busLanesScale ?? 1), "line-opacity": p?.busLanesOpacity ?? 0.9 }) },
    ],
  },
  {
    id: "ropeways", sourceUrl: "./geo/ropeways_20261231.pmtiles", sourceId: "ropeways", pmtiles: { sourceLayer: "ropeways", minzoom: 6, maxzoom: 14 },
    attribution: `© OpenStreetMap contributors（ODbL）`, rebuildOnParamChange: ["line", "site"],
    layers: [
      { suffix: "line", type: "line", filter: () => ["==", ["geometry-type"], "LineString"], layout: { "line-join": "round", "line-cap": "round" }, paint: (_dark, p) => ({ "line-color": matchColorExpr("kind", ROPEWAY_OPTIONS), "line-width": lineWidthExpr("emphasis", p?.ropewaysScale ?? 1), "line-opacity": p?.ropewaysOpacity ?? 0.9 }) },
      { suffix: "site", type: "circle", filter: () => ["==", ["geometry-type"], "Point"], paint: (dark, p) => ({ "circle-color": matchColorExpr("kind", ROPEWAY_OPTIONS), "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 3.5 * (p?.ropewaysScale ?? 1), 12, 7 * (p?.ropewaysScale ?? 1)], "circle-opacity": p?.ropewaysOpacity ?? 0.9, "circle-stroke-color": mapSeamColor(dark), "circle-stroke-width": 1, "circle-stroke-opacity": p?.ropewaysOpacity ?? 0.9 }) },
    ],
  },
  // 行人設施補充（2026-12-31）
  {
    id: "curbRampDensity", sourceUrl: "./geo/curb_ramp_density_20261231.pmtiles", sourceId: "curb-ramp-density", pmtiles: { sourceLayer: "curb_ramp_density", minzoom: 6, maxzoom: 14 },
    attribution: `內政部國土管理署 人行道（data.gov.tw 58791）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: [
      { suffix: "fill", type: "fill", filter: () => ["==", ["geometry-type"], "Polygon"], paint: (_dark, p) => ({ "fill-color": matchColorExpr("kind", RAMP_DENSITY_OPTIONS), "fill-opacity": (p?.curbRampDensityOpacity ?? 0.9) * 0.75 }) },
      { suffix: "outline", type: "line", filter: () => ["==", ["geometry-type"], "Polygon"], paint: (_dark, p) => ({ "line-color": matchColorExpr("kind", RAMP_DENSITY_OPTIONS), "line-width": lineWidthExpr("standard", p?.curbRampDensityScale ?? 1), "line-opacity": p?.curbRampDensityOpacity ?? 0.9 }) },
    ],
  },
  publicLifePointOverlay("crosswalkJunctionsTnn", "./geo/crosswalk_junctions_tnn_20261231.pmtiles", "crosswalk-junctions-tnn", ATLAS_LAYER_COLORS.crosswalkJunctionsTnn, { sourceLayer: "crosswalk_junctions_tnn", minzoom: 8, maxzoom: 14 }, `臺南市政府 行人穿越線（data.gov.tw 176787）· ${OGDL_ATTR}；© OpenStreetMap contributors（ODbL）`, [3, 6.5]),
  // 軌道設施（2026-12-31）
  {
    id: "hsrLimitZone", sourceUrl: "./geo/hsr_limit_zone_20261231.pmtiles", sourceId: "hsr-limit-zone", pmtiles: { sourceLayer: "hsr_limit_zone", minzoom: 5, maxzoom: 14 },
    attribution: `交通部鐵道局 高速鐵路沿線毗鄰地區限建範圍圖（data.gov.tw 113916）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("hsrLimitZone", ATLAS_LAYER_COLORS.hsrLimitZone, 0.65),
  },
  {
    id: "railStructures", sourceUrl: "./geo/rail_structures_20261231.pmtiles", sourceId: "rail-structures", pmtiles: { sourceLayer: "rail_structures", minzoom: 5, maxzoom: 14 },
    attribution: `內政部國土測繪中心 通用電子地圖（data.gov.tw 73220、73221、73222、73229）；交通部鐵道局（97071）· ${OGDL_ATTR}`, rebuildOnParamChange: ["line"],
    layers: [{
      suffix: "line", type: "line", layout: { "line-join": "round", "line-cap": "round" },
      paint: (_dark, p) => ({ "line-color": matchColorExpr("structure", RAIL_STRUCTURE_OPTIONS), "line-width": lineWidthExpr("emphasis", p?.railStructuresScale ?? 1), "line-opacity": p?.railStructuresOpacity ?? 0.9 }),
    }],
  },
  {
    // 同一個圖磚層有面（廠區）、線（股道）、點（廠區代表點，z12 以下用）
    id: "railYards", sourceUrl: "./geo/rail_yards_20261231.pmtiles", sourceId: "rail-yards", pmtiles: { sourceLayer: "rail_yards", minzoom: 6, maxzoom: 14 },
    attribution: "© OpenStreetMap contributors（ODbL）", rebuildOnParamChange: ["fill", "track", "site"],
    layers: [
      { suffix: "fill", type: "fill", minzoom: 10, filter: () => ["==", ["geometry-type"], "Polygon"], paint: (_dark, p) => ({ "fill-color": matchColorExpr("kind", RAIL_YARD_OPTIONS), "fill-opacity": (p?.railYardsOpacity ?? 0.9) * 0.4 }) },
      { suffix: "track", type: "line", minzoom: 9, filter: () => ["==", ["geometry-type"], "LineString"], layout: { "line-join": "round", "line-cap": "round" }, paint: (_dark, p) => ({ "line-color": matchColorExpr("kind", RAIL_YARD_OPTIONS), "line-width": lineWidthExpr("standard", p?.railYardsScale ?? 1), "line-opacity": p?.railYardsOpacity ?? 0.9 }) },
      { suffix: "site", type: "circle", maxzoom: 12, filter: () => ["==", ["geometry-type"], "Point"], paint: (dark, p) => ({ "circle-color": matchColorExpr("kind", RAIL_YARD_OPTIONS), "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 4 * (p?.railYardsScale ?? 1), 12, 9 * (p?.railYardsScale ?? 1)], "circle-opacity": p?.railYardsOpacity ?? 0.9, "circle-stroke-color": mapSeamColor(dark), "circle-stroke-width": 1, "circle-stroke-opacity": p?.railYardsOpacity ?? 0.9 }) },
    ],
  },
  publicLifePointOverlay("railTrackPoints", "./geo/rail_track_points_20261231.pmtiles", "rail-track-points", matchColorExpr("kind", RAIL_POINT_OPTIONS), { sourceLayer: "rail_track_points", minzoom: 7, maxzoom: 14 }, `© OpenStreetMap contributors（ODbL）；高鐵里程：交通部鐵道局（data.gov.tw 96939）· ${OGDL_ATTR}`, [1.5, 4]),
  publicLifePointOverlay("stationExits", "./geo/station_exits_20261231.pmtiles", "station-exits", matchColorExpr("category", STATION_EXIT_OPTIONS), { sourceLayer: "station_exits", minzoom: 7, maxzoom: 14 }, `臺北大眾捷運公司（data.gov.tw 128428、128414）；桃園捷運公司（128437）· ${OGDL_ATTR}；© OpenStreetMap contributors（ODbL）`, [3, 6.5], { hollow: ["==", ["get", "position"], "approx"] }),
  // 隧道系統（2026-12-30）
  {
    id: "tunnelSystem", sourceUrl: "./geo/tunnel_lines_20261230.pmtiles", sourceId: "tunnel-system",
    pmtiles: { sourceLayer: "tunnel_lines", minzoom: 5, maxzoom: 14 },
    attribution: `內政部國土測繪中心 通用電子地圖（data.gov.tw 73232、73220、73221、73222、73229）；交通部高速公路局（95069）· ${OGDL_ATTR}；© OpenStreetMap contributors（ODbL）`, rebuildOnParamChange: ["line"],
    layers: [{
      suffix: "line", type: "line", layout: { "line-join": "round", "line-cap": "round" },
      paint: (_dark, p) => ({ "line-color": matchColorExpr("category", TUNNEL_KIND_OPTIONS), "line-width": lineWidthExpr("emphasis", p?.tunnelSystemScale ?? 1), "line-opacity": p?.tunnelSystemOpacity ?? 0.9 }),
    }],
  },
  publicLifePointOverlay("tunnelVents", "./geo/tunnel_vents_20261230b.pmtiles", "tunnel-vents", matchColorExpr("facility", TUNNEL_VENT_OPTIONS), { sourceLayer: "tunnel_vents", minzoom: 5, maxzoom: 14 }, "© OpenStreetMap contributors（ODbL）；公路隧道豎井另對照高速公路局論文與國土測繪中心正射影像；高雄鐵路地下化由國土測繪中心正射影像判讀", [4, 9], { hollow: ["==", ["get", "confidence"], "inferred"] }),
  // 台灣圖層延伸 B7（2026-11-21）
  publicLifePointOverlay("hakkaLivingSchools", "./indigenous_rural/hakka_living_schools_v1.pmtiles", "hakka-living-schools", matchColorExpr("school_kind", HAKKA_SCHOOL_KIND_OPTIONS), { sourceLayer: "hakka_living_schools", minzoom: 4, maxzoom: 14 }, `客家委員會 客語生活學校（data.gov.tw 162475，地址定位）· ${OGDL_ATTR}`, [4, 8]),
  publicLifePointOverlay("sandGravelPlants", "./industrial_zone/sand_gravel_plants_v1.pmtiles", "sand-gravel-plants", matchColorExpr("registration", SAND_GRAVEL_REG_OPTIONS), { sourceLayer: "sand_gravel_plants", minzoom: 4, maxzoom: 14 }, `經濟部地質調查及礦業管理中心 砂石碎解洗選場（data.gov.tw 32708，地址定位）· ${OGDL_ATTR}`, [4, 8]),
  countyUncoveredHatchOverlay("countyWelfarePoints", "county-welfare-points-uncovered", `各縣市政府 社區照顧關懷據點、實物銀行名冊（data.gov.tw）· ${OGDL_ATTR}`),
  publicLifePointOverlay("countyWelfarePoints", "./welfare/county_welfare_points_v1.pmtiles", "county-welfare-points", matchColorExpr("category", WELFARE_POINT_KIND_OPTIONS), { sourceLayer: "county_welfare_points", minzoom: 4, maxzoom: 14 }, `各縣市政府 社區照顧關懷據點、實物銀行名冊（data.gov.tw；部分依地址定位）· ${OGDL_ATTR}`, [3, 6.5]),
  countyUncoveredHatchOverlay("evMotorcycleCharging", "ev-motorcycle-charging-uncovered", `各縣市環保局 電動機車充電站、換電站名冊（data.gov.tw）· ${OGDL_ATTR}`),
  publicLifePointOverlay("evMotorcycleCharging", "./energy/ev_motorcycle_charging_v1.pmtiles", "ev-motorcycle-charging", matchColorExpr("facility_kind", EV_MOTO_KIND_OPTIONS), { sourceLayer: "ev_motorcycle_charging", minzoom: 4, maxzoom: 14 }, `各縣市環保局 電動機車充電站、換電站名冊（data.gov.tw；部分依地址定位）· ${OGDL_ATTR}`, [3, 6.5]),
  ...countyStreetlightsOverlays(),
  publicLifePointOverlay("iOceanSightings", "./marine/iocean_sightings_20260506_gen.pmtiles", "iocean-sightings", matchColorExpr("group_key", IOCEAN_GROUP_OPTIONS), { sourceLayer: "iocean_sightings", minzoom: 4, maxzoom: 14 }, `海洋委員會海洋保育署 iOcean 海洋生物目擊回報（data.gov.tw 157621，公民回報）· ${OGDL_ATTR}`, [3, 6.5]),
  publicLifePointOverlay("traLevelCrossings", "./rail/tra_level_crossings_11970.pmtiles", "tra-level-crossings", matchColorExpr("type_key", TRA_CROSSING_TYPE_OPTIONS), { sourceLayer: "tra_level_crossings", minzoom: 6, maxzoom: 14 }, `國營臺灣鐵路公司 平交道（data.gov.tw 11970）· ${OGDL_ATTR}；部分位置 © OpenStreetMap contributors（ODbL）`, [3, 6.5]),
  publicLifePointOverlay("wraDisasterCctv", "./geo/wra_disaster_cctv_20261109.pmtiles", "wra-disaster-cctv", matchColorExpr("kind", WRA_CCTV_KIND_OPTIONS), { sourceLayer: "wra_disaster_cctv", minzoom: 4, maxzoom: 14 }, `經濟部水利署 水情影像監視站（data.gov.tw 36687）、疏濬工區管制站（41567）· ${OGDL_ATTR}`, [3, 6.5]),
  publicLifePointOverlay("broadcastTransmitters", "./geo/broadcast_transmitters_1150703.pmtiles", "broadcast-transmitters", matchColorExpr("kind", BROADCAST_KIND_OPTIONS), { sourceLayer: "broadcast_transmitters", minzoom: 4, maxzoom: 14 }, `國家通訊傳播委員會 FM 廣播電臺（data.gov.tw 6445）、AM 廣播電臺（6446）、電波監測站（6825）· ${OGDL_ATTR}`, [3, 6.5]),
  // ── 台灣圖層待辦池第一批 G53 批 1（2026-11-09）──
  ...debrisFlowPotentialOverlays(),
  ...landUseChangeMonitoringOverlays(),
  {
    // 大面積覆蓋面（15 縣市各一面）：§3.8 V-5 區劃面類，不做點／面切換
    id: "slopelandSwcAct", sourceUrl: "./urban/slopeland_swc_act_115.pmtiles", sourceId: "slopeland-swc-act",
    pmtiles: { sourceLayer: "slopeland_swc_act", minzoom: 4, maxzoom: 13 },
    attribution: `農業部農村發展及水土保持署 山坡地範圍（data.gov.tw 178645）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    // 暗底（2026-11-10）：土褐色 0.3 疊暗灰陸地只剩泥色，改亮一階的沙褐、透明度 ×1.5（淡底不變）
    layers: polygonLayers("slopelandSwcAct", ATLAS_LAYER_COLORS.slopelandSwcAct, 0.3).map((l) => (l.suffix === "fill" ? {
      ...l,
      paint: (dark: boolean, p?: Record<string, number>) => {
        const base = l.paint(dark, p);
        return dark ? { ...base, "fill-color": ATLAS_SLOPELAND_DARK.color, "fill-opacity": Math.min(1, Number(base["fill-opacity"]) * ATLAS_SLOPELAND_DARK.opacityFactor) } : base;
      },
    } : l)),
  },
  {
    id: "landslideSensitiveZones", sourceUrl: "./geo/gsmma_landslide_sensitive_zones_20221226.pmtiles", sourceId: "landslide-sensitive-zones",
    pmtiles: { sourceLayer: "landslide_sensitive", minzoom: 6, maxzoom: 13 },
    attribution: `經濟部地質調查及礦業管理中心 山崩與地滑地質敏感區（data.gov.tw 27744）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    // 16.9 萬個小範圍：縮小時外框會蓋過填色，z10 起才畫
    layers: polygonLayers("landslideSensitiveZones", ATLAS_LAYER_COLORS.landslideSensitiveZones, 0.45).map((l) => (l.suffix === "outline" ? { ...l, minzoom: 10 } : {
      ...l,
      paint: (dark: boolean, p?: Record<string, number>) => {
        const base = l.paint(dark, p);
        return dark ? { ...base, "fill-color": ATLAS_LANDSLIDE_SENSITIVE_DARK.color, "fill-opacity": Math.min(1, Number(base["fill-opacity"]) * ATLAS_LANDSLIDE_SENSITIVE_DARK.opacityFactor) } : base;
      },
    })),
  },
  {
    id: "swcSpecialZones", sourceUrl: "./urban/swc_special_zones_115.pmtiles", sourceId: "swc-special-zones",
    pmtiles: { sourceLayer: "swc_special_zones", minzoom: 4, maxzoom: 14 },
    attribution: `農業部農村發展及水土保持署 特定水土保持區（data.gov.tw 176847）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("swcSpecialZones", matchColorExpr("zone_type", SWC_ZONE_TYPE_OPTIONS), 0.45),
  },
  publicLifePointOverlay("freewayHundredMeterStakes", "./geo/freeway_hundred_meter_stakes_95016.pmtiles", "freeway-hundred-meter-stakes", ATLAS_LAYER_COLORS.freewayHundredMeterStakes, { sourceLayer: "freeway_hundred_meter_stakes", minzoom: 5, maxzoom: 14 }, `交通部高速公路局 國道百公尺里程樁（data.gov.tw 95016）· ${OGDL_ATTR}`, [2, 5], { dense: { pointsFromZoom: DENSE_FROM.freewayHundredMeterStakes, intensity: 1 } }),
  // 國道靜態批（2026-11-24）：高公局特殊路段、路邊設備、路殺、生態友善設施、植物調查
  {
    id: "freewaySpecialSections", sourceUrl: "./geo/freeway_special_sections_20261124.pmtiles", sourceId: "freeway-special-sections",
    pmtiles: { sourceLayer: "freeway_special_sections", minzoom: 5, maxzoom: 14 },
    attribution: `交通部高速公路局 國道開放路肩、爬坡道、隧道（data.gov.tw 31038、31035、95069；位置由里程換算）· ${OGDL_ATTR}`, rebuildOnParamChange: ["line"],
    layers: [
      { suffix: "line", type: "line", minzoom: 5, filter: (p) => atlasMultiSelectFilter("kind", FREEWAY_SPECIAL_KIND_OPTIONS, p?.freewaySpecialSectionsKindMask), layout: { "line-cap": "round", "line-join": "round" }, paint: (_dark, p) => {
        const scale = p?.freewaySpecialSectionsScale ?? 1;
        return {
          "line-color": matchColorExpr("kind", FREEWAY_SPECIAL_KIND_OPTIONS),
          "line-width": lineWidthExpr("emphasis", scale),
          "line-opacity": p?.freewaySpecialSectionsOpacity ?? 0.9,
        };
      } },
    ],
  },
  publicLifePointOverlay("freewayRoadsideDevices", "./geo/freeway_roadside_devices_20261124.pmtiles", "freeway-roadside-devices", matchColorExpr("kind", FREEWAY_ROADSIDE_KIND_OPTIONS), { sourceLayer: "freeway_roadside_devices", minzoom: 5, maxzoom: 14 }, `交通部高速公路局 國道資訊可變標誌、車輛偵測器位置（data.gov.tw 37667、37661；資料日 2026-11-24）· ${OGDL_ATTR}`, [1.5, 5], { filter: (p) => atlasMultiSelectFilter("kind", FREEWAY_ROADSIDE_KIND_OPTIONS, p?.freewayRoadsideDevicesKindMask) }),
  publicLifePointOverlay("freewayRoadkill", "./geo/freeway_roadkill_records_20261124.pmtiles", "freeway-roadkill", matchColorExpr("species_group", FREEWAY_ROADKILL_GROUP_OPTIONS), { sourceLayer: "freeway_roadkill_records", minzoom: 5, maxzoom: 14 }, `交通部高速公路局 國道路殺動物紀錄（data.gov.tw 31291；位置由里程換算，精度約 0.1 km）· ${OGDL_ATTR}`, [1.5, 4], { dense: { pointsFromZoom: DENSE_FROM.freewayRoadkill, intensity: 0.3, weight: (p) => freewayRoadkillPeriodWeight(p?.freewayRoadkillPeriodIdx) }, filter: (p) => ["all", atlasMultiSelectFilter("species_group", FREEWAY_ROADKILL_GROUP_OPTIONS, p?.freewayRoadkillGroupMask), freewayRoadkillPeriodFilter(p?.freewayRoadkillPeriodIdx)] }),
  publicLifePointOverlay("freewayEcoFacilities", "./geo/freeway_eco_friendly_facilities_20261124.pmtiles", "freeway-eco-facilities", matchColorExpr("facility_type", FREEWAY_ECO_FACILITY_OPTIONS), { sourceLayer: "freeway_eco_friendly_facilities", minzoom: 5, maxzoom: 14 }, `交通部高速公路局 國道生態友善設施（data.gov.tw 31292；位置由里程換算）· ${OGDL_ATTR}`, [4, 8], { filter: (p) => atlasMultiSelectFilter("facility_type", FREEWAY_ECO_FACILITY_OPTIONS, p?.freewayEcoFacilitiesTypeMask) }),
  publicLifePointOverlay("freewayEcoSurveyFlora", "./geo/freeway_eco_survey_flora_20261124.pmtiles", "freeway-eco-survey-flora", ATLAS_LAYER_COLORS.freewayEcoSurveyFlora, { sourceLayer: "freeway_eco_survey_flora", minzoom: 5, maxzoom: 14 }, `交通部高速公路局 國道植物生態調查（data.gov.tw 31289）· ${OGDL_ATTR}`, [1.5, 4], { dense: { pointsFromZoom: DENSE_FROM.freewayEcoSurveyFlora, intensity: 0.3 } }),
  publicLifePointOverlay("freewayEcoSurveyFauna", "./geo/freeway_eco_survey_fauna_20261124.pmtiles", "freeway-eco-survey-fauna", matchColorExpr("taxon_group", FREEWAY_FAUNA_GROUP_OPTIONS), { sourceLayer: "freeway_eco_survey_fauna", minzoom: 5, maxzoom: 14 }, `交通部高速公路局 國道動物生態調查（data.gov.tw 31285；保育類位置已模糊至約 1 公里方格）· ${OGDL_ATTR}`, [1.5, 4], { dense: { pointsFromZoom: DENSE_FROM.freewayEcoSurveyFauna, intensity: 0.2 }, filter: (p) => atlasMultiSelectFilter("taxon_group", FREEWAY_FAUNA_GROUP_OPTIONS, p?.freewayEcoSurveyFaunaGroupMask) }),
  publicLifePointOverlay("antivenomHospitals", "./geo/antivenom_reserve_hospitals_20241230.pmtiles", "antivenom-hospitals", ATLAS_LAYER_COLORS.antivenomHospitals, { sourceLayer: "antivenom_reserve_hospitals", minzoom: 4, maxzoom: 14 }, `衛生福利部疾病管制署 抗蛇毒血清儲備醫療院所（data.gov.tw 24468）· ${OGDL_ATTR}`, [3.5, 7], { filter: (p) => antivenomSerumFilter(p?.antivenomHospitalsSerumMask) }),
  publicLifePointOverlay("postMailboxes", "./civic_facilities/post_mailboxes_1150428.pmtiles", "post-mailboxes", matchColorExpr("service", MAILBOX_SERVICE_OPTIONS), { sourceLayer: "post_mailboxes", minzoom: 4, maxzoom: 14 }, `中華郵政 郵筒（data.gov.tw 178399）、特色郵筒（52781）· ${OGDL_ATTR}`, [2.5, 6]),
  publicLifePointOverlay("motorcycleInspectionStations", "./environment/motorcycle_inspection_stations_20261109.pmtiles", "motorcycle-inspection-stations", ATLAS_LAYER_COLORS.motorcycleInspectionStations, { sourceLayer: "motorcycle_inspection_stations", minzoom: 4, maxzoom: 14 }, `環境部 機車排氣定期檢驗站（data.gov.tw 6352）· ${OGDL_ATTR}`, [2.5, 6]),
  // ── 原民與農村 ──
  publicLifePointOverlay("indigenousTribes", "./indigenous_rural/indigenous_tribes.geojson", "indigenous-tribes", tribeColorExpr(), undefined, `原住民族委員會 部落位置 GIS 點位表（data.gov.tw 156632）＋核定部落（7093）· ${OGDL_ATTR}`, undefined, { labelMinzoom: 12 }),
  publicLifePointOverlay("indigenousIsolationRisk", "./indigenous_rural/indigenous_isolation_risk_areas.geojson", "indigenous-isolation-risk", matchColorExpr("cause_combo", ISOLATION_CAUSE_OPTIONS), undefined, `原住民族委員會 原住民族地區易成孤島地區（data.gov.tw 170259，114 年度）· ${OGDL_ATTR}`, [4, 8], { labelMinzoom: 11 }),
  // 文化、觀光、原民補強 G35（2026-10-31）：鄉鎮面（內政部鄉鎮界 TOWN_MOI_1140318 簡化）
  {
    id: "indigenousRegions", sourceUrl: "./indigenous_rural/indigenous_regions_55.geojson", sourceId: "indigenous-regions",
    attribution: `原住民族委員會 原住民族地區（data.gov.tw 163124）；鄉鎮界 內政部 · ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("indigenousRegions", ATLAS_LAYER_COLORS.indigenousRegions, 0.35),
  },
  {
    id: "indigenousLanguageDialects", sourceUrl: "./indigenous_rural/indigenous_language_dialects.geojson", sourceId: "indigenous-language-dialects",
    attribution: `原住民族委員會 原住民族語言方言別分布參考表（data.gov.tw 164237）；鄉鎮界 內政部 · ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("indigenousLanguageDialects", matchColorExpr("ethnic_group", DIALECT_GROUP_OPTIONS), 0.45),
  },
  {
    id: "hakkaCulturalZones", sourceUrl: "./indigenous_rural/hakka_cultural_zones.geojson", sourceId: "hakka-cultural-zones",
    attribution: `客家委員會 客家文化重點發展區（data.gov.tw 162466）；鄉鎮界 內政部 · ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("hakkaCulturalZones", matchColorExpr("hakka_accent", HAKKA_ACCENT_OPTIONS), 0.45),
  },
  {
    id: "agriRuralCommunityVillages", sourceUrl: "./indigenous_rural/rural_community_villages.pmtiles", sourceId: "agri-rural-community-villages",
    pmtiles: { sourceLayer: "rural_community_villages", minzoom: RURAL_MIN_ZOOM, maxzoom: 12 },
    attribution: `農業部農村發展及水土保持署 農村社區分類（村里）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("agriRuralCommunityVillages", matchColorExpr("community_type", RURAL_COMMUNITY_OPTIONS), 0.45, RURAL_MIN_ZOOM, (p) => atlasMultiSelectFilter("community_type", RURAL_COMMUNITY_OPTIONS, p?.agriRuralCommunityVillagesTypeMask)),
  },
  // ── 道路設施 ──
  publicLifePointOverlay("provincialRoadSigns", "./geo/provincial_road_signs_v2.pmtiles", "provincial-road-signs", matchColorExpr("sign_series", ROAD_SIGN_SERIES_OPTIONS), { sourceLayer: "provincial_road_signs", minzoom: ROAD_SIGNS_TILE_MIN_ZOOM, maxzoom: 14 }, `交通部公路局 省道標誌清查（data.gov.tw 146233 等）· ${OGDL_ATTR}`, undefined, { filter: (p) => atlasMultiSelectFilter("sign_series", ROAD_SIGN_SERIES_OPTIONS, p?.provincialRoadSignsSeriesMask), dense: { pointsFromZoom: ROAD_SIGNS_POINT_MIN_ZOOM, intensity: 1 } }),
  publicLifePointOverlay("provincialRoadMileposts", "./geo/provincial_road_mileposts_v2.pmtiles", "provincial-road-mileposts", ATLAS_LAYER_COLORS.provincialRoadMileposts, { sourceLayer: "provincial_road_mileposts", minzoom: MILEPOSTS_MIN_ZOOM, maxzoom: 14 }, `交通部公路局 省道里程牌（data.gov.tw 7040）· ${OGDL_ATTR}`, [2, 5], { dense: { pointsFromZoom: DENSE_FROM.provincialRoadMileposts, intensity: 1 } }),
  publicLifePointOverlay("freewayTrafficSigns", "./geo/freeway_traffic_signs_v2.pmtiles", "freeway-traffic-signs", matchColorExpr("sign_group", FREEWAY_SIGN_GROUP_OPTIONS), { sourceLayer: "freeway_traffic_signs", minzoom: FREEWAY_SIGNS_MIN_ZOOM, maxzoom: 14 }, `交通部高速公路局 交通標誌（data.gov.tw 98447）· ${OGDL_ATTR}`, [2, 5], { dense: { pointsFromZoom: DENSE_FROM.freewayTrafficSigns, intensity: 1 }, filter: (p) => atlasMultiSelectFilter("sign_group", FREEWAY_SIGN_GROUP_OPTIONS, p?.freewayTrafficSignsGroupMask) }),
  publicLifePointOverlay("freewayInterchanges", "./geo/freeway_interchanges.geojson", "freeway-interchanges", matchColorExpr("facility_type", INTERCHANGE_TYPE_OPTIONS), undefined, `交通部高速公路局 國道交流道（data.gov.tw 166496）· ${OGDL_ATTR}`, [4, 7], { labelMinzoom: 10 }),
  {
    id: "freewayEcoSensitive", sourceUrl: "./geo/freeway_eco_sensitive_sections.geojson", sourceId: "freeway-eco-sensitive",
    attribution: `交通部高速公路局 國道生態敏感路段（data.gov.tw 31290）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("freewayEcoSensitive", ecoLevelColorExpr(), 0.5),
  },
  {
    id: "provincialRoadMonitored", sourceUrl: "./geo/provincial_road_monitored_sections_v2.pmtiles", sourceId: "provincial-road-monitored",
    pmtiles: { sourceLayer: "provincial_road_monitored_sections", minzoom: MONITORED_MIN_ZOOM, maxzoom: 12 },
    attribution: `交通部公路局 省道防救災監控路段（data.gov.tw 16193 等）· ${OGDL_ATTR}`, rebuildOnParamChange: ["line", "point"],
    layers: [
      { suffix: "line", type: "line", minzoom: MONITORED_MIN_ZOOM, filter: (p) => ["all", ["==", ["geometry-type"], "LineString"], atlasMultiSelectFilter("monitor_series", MONITOR_SERIES_OPTIONS, p?.provincialRoadMonitoredSeriesMask)], paint: (_dark, p) => ({
        "line-color": matchColorExpr("monitor_series", MONITOR_SERIES_OPTIONS), "line-width": ["interpolate", ["linear"], ["zoom"], 8, 2, 14, 5],
        "line-opacity": p?.provincialRoadMonitoredOpacity ?? 0.85,
      }) },
      { suffix: "point", type: "circle", minzoom: MONITORED_MIN_ZOOM, filter: (p) => ["all", ["==", ["geometry-type"], "Point"], atlasMultiSelectFilter("monitor_series", MONITOR_SERIES_OPTIONS, p?.provincialRoadMonitoredSeriesMask)], paint: (dark, p) => ({
        "circle-color": matchColorExpr("monitor_series", MONITOR_SERIES_OPTIONS), "circle-radius": 5 * (p?.provincialRoadMonitoredScale ?? 1),
        "circle-stroke-color": dark ? "#0f172a" : "#fff", "circle-stroke-width": 1, "circle-opacity": p?.provincialRoadMonitoredOpacity ?? 0.85,
      }) },
    ],
  },
  {
    id: "provincialRoadEmergencyBays", sourceUrl: "./geo/provincial_road_emergency_bays.geojson", sourceId: "provincial-road-emergency-bays",
    attribution: `交通部公路局 省道緊急避車彎（data.gov.tw 99940）· ${OGDL_ATTR}`, rebuildOnParamChange: ["line", "point"],
    layers: [
      { suffix: "line", type: "line", filter: ["==", ["geometry-type"], "LineString"], paint: (_dark, p) => ({
        "line-color": emergencyBayColorExpr(), "line-width": ["interpolate", ["linear"], ["zoom"], 8, 2, 14, 5], "line-opacity": p?.provincialRoadEmergencyBaysOpacity ?? 0.9,
      }) },
      { suffix: "point", type: "circle", filter: ["==", ["geometry-type"], "Point"], paint: (dark, p) => ({
        "circle-color": emergencyBayColorExpr(), "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 3 * (p?.provincialRoadEmergencyBaysScale ?? 1), 14, 6 * (p?.provincialRoadEmergencyBaysScale ?? 1)],
        "circle-stroke-color": dark ? "#0f172a" : "#fff", "circle-stroke-width": 1, "circle-opacity": p?.provincialRoadEmergencyBaysOpacity ?? 0.9,
      }) },
    ],
  },
  // ── 淹水與災害照片 ──
  publicLifePointOverlay("floodDisasterPointsNcdr", "./hazards/flood_disaster_points_ncdr.pmtiles", "flood-disaster-points-ncdr", matchColorExpr("info_source", FLOOD_INFO_SOURCE_OPTIONS), { sourceLayer: "flood_disaster_points_ncdr", minzoom: 5, maxzoom: 12 }, `國家災害防救科技中心 淹水災點（data.gov.tw 130016 等）· ${OGDL_ATTR}`, undefined, { filter: (p) => atlasYearFilter("event_year", FLOOD_YEARS, p?.floodDisasterPointsNcdrYearMask) }),
  {
    id: "taipeiWaterloggingHistory", sourceUrl: "./hazards/taipei_waterlogging_history.geojson", sourceId: "taipei-waterlogging-history",
    attribution: `臺北市政府工務局水利工程處 歷年積水範圍（data.gov.tw 143898）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("taipeiWaterloggingHistory", ATLAS_LAYER_COLORS.taipeiWaterloggingHistory, 0.5),
  },
  publicLifePointOverlay("swcbDisasterPhotoPoints", "./hazards/swcb_disaster_photo_points_v2_lt2.pmtiles", "swcb-disaster-photo-points", matchColorExpr("photo_category", SWCB_PHOTO_CATEGORY_OPTIONS), { sourceLayer: "swcb_disaster_photo_points", minzoom: 5, maxzoom: 12 }, `農業部農村發展及水土保持署 土砂災害照片（data.gov.tw 138000、174226）· ${OGDL_ATTR}`, undefined, { filter: (p) => atlasMultiSelectFilter("photo_category", SWCB_PHOTO_CATEGORY_OPTIONS, p?.swcbDisasterPhotoPointsCategoryMask), dense: { pointsFromZoom: DENSE_FROM.swcbDisasterPhotoPoints, intensity: 1 } }),
  // ── 海洋 ──
  publicLifePointOverlay("cetaceanStrandings", "./marine/cetacean_strandings.geojson", "cetacean-strandings", flaggedColorExpr(matchColorExpr("animal_status", ANIMAL_STATUS_OPTIONS)), undefined, `海洋委員會海洋保育署 MARN 鯨豚擱淺（data.gov.tw 157624）· ${OGDL_ATTR}`, undefined, { filter: (p) => atlasYearFilter("event_year", STRANDING_YEARS, p?.cetaceanStrandingsYearMask) }),
  publicLifePointOverlay("seaTurtleStrandings", "./marine/sea_turtle_strandings.geojson", "sea-turtle-strandings", flaggedColorExpr(matchColorExpr("species_zh", TURTLE_SPECIES_OPTIONS)), undefined, `海洋委員會海洋保育署 MARN 海龜擱淺（data.gov.tw）· ${OGDL_ATTR}`, undefined, { filter: (p) => atlasYearFilter("event_year", STRANDING_YEARS, p?.seaTurtleStrandingsYearMask) }),
  publicLifePointOverlay("beachWaterQuality", "./marine/beach_water_quality.geojson", "beach-water-quality", matchColorExpr("latest_water_level_code", BEACH_LEVEL_OPTIONS), undefined, `環境部 海水浴場水質監測 · ${OGDL_ATTR}`, [5, 9], { labelMinzoom: 9 }),
  publicLifePointOverlay("marineMicroplastics", "./marine/marine_microplastics_stations.geojson", "marine-microplastics", microplasticColorExpr(), undefined, `海洋委員會 海洋微塑膠調查（2021–2023）· ${OGDL_ATTR}`, [5, 9], { labelMinzoom: 9 }),
  publicLifePointOverlay("marinePollutionIncidents", "./marine/marine_pollution_incidents.geojson", "marine-pollution-incidents", matchColorExpr("case_level", POLLUTION_LEVEL_OPTIONS), undefined, `海洋委員會海洋保育署 海洋污染事件 · ${OGDL_ATTR}`),
  publicLifePointOverlay("namrEdnaSurveySites", "./marine/namr_edna_survey_sites.geojson", "namr-edna-survey-sites", ATLAS_LAYER_COLORS.namrEdnaSurveySites, undefined, `國家海洋研究院 環境 DNA 調查站位 · ${OGDL_ATTR}`, undefined, { labelMinzoom: 11 }),
  // ── 環境、能源、海洋與職安 G37（2026-10-31）點層 ──
  publicLifePointOverlay("toxicChemicalFacilities", "./hazards/toxic_chemical_facilities.pmtiles", "toxic-chemical-facilities", ATLAS_LAYER_COLORS.toxicChemicalFacilities, { sourceLayer: "toxic_chemical_facilities", minzoom: 5, maxzoom: 12 }, `環境部 毒性及關注化學物質運作場所（data.gov.tw 161616）· ${OGDL_ATTR}`, [2, 5]),
  publicLifePointOverlay("majorOccupationalAccidents", "./hazards/major_occupational_accidents.geojson", "major-occupational-accidents", matchColorExpr("accident_type", OCCUPATIONAL_ACCIDENT_TYPE_OPTIONS), undefined, `勞動部職業安全衛生署 重大職業災害公開網（data.gov.tw 126835）· ${OGDL_ATTR}`, [3, 6]),
  publicLifePointOverlay("renewablePermitsNational", "./energy/renewable_permits_national.pmtiles", "renewable-permits-national", matchColorExpr("symbiotic_class", RENEWABLE_PERMIT_CLASS_OPTIONS), { sourceLayer: "renewable_permits_national", minzoom: 5, maxzoom: 12 }, `經濟部能源署 太陽光電案場土地地號（data.gov.tw 176025）· ${OGDL_ATTR}`, [2, 5]),
  {
    id: "solarDetected", sourceUrl: "./energy/solar_detected_7c_20261231.pmtiles", sourceId: "solar-detected",
    pmtiles: { sourceLayer: "solar_detected", minzoom: 6, maxzoom: 13 },
    attribution: "TESSERA (CC0) · © OpenStreetMap contributors", rebuildOnParamChange: ["fill", "outline"],
    // 多數案場不到 2 公頃，低縮放只剩外框看得到：外框用類型色、加粗
    layers: polygonLayers("solarDetected", matchColorExpr("type", SOLAR_DETECTED_TYPE_OPTIONS), 0.7).map((l) => (l.suffix === "outline" ? {
      ...l, paint: (dark: boolean, p?: Record<string, number>) => ({ ...l.paint(dark, p), "line-color": matchColorExpr("type", SOLAR_DETECTED_TYPE_OPTIONS), "line-width": ["interpolate", ["linear"], ["zoom"], 7, 2, 11, 2, 14, 1.4] }),
    } : l)),
  },
  publicLifePointOverlay("batterySwapStations", "./energy/battery_swap_stations.geojson", "battery-swap-stations", matchColorExpr("operator", BATTERY_SWAP_OPERATOR_OPTIONS), undefined, `台灣中油 換電服務加油站（data.gov.tw 106247）、台灣電力公司 換電站租賃據點（165894）· ${OGDL_ATTR}`, [3, 6], { labelMinzoom: 13 }),
  publicLifePointOverlay("marineEcologicalMonitoringSites", "./marine/marine_ecological_monitoring_sites.geojson", "marine-ecological-monitoring-sites", ATLAS_LAYER_COLORS.marineEcologicalMonitoringSites, undefined, `國家海洋研究院 全海域生態系調查點位（data.gov.tw 171350）· ${OGDL_ATTR}`, undefined, { labelMinzoom: 11 }),
  // ── 地名 ──
  publicLifePointOverlay("placeNames", "./geo/place_names_moi_v2.pmtiles", "place-names-moi", matchColorExpr("category", PLACE_CATEGORY_OPTIONS), { sourceLayer: "place_names_moi", minzoom: PLACE_NAMES_MIN_ZOOM, maxzoom: 14 }, `內政部地政司 臺灣地區地名資料（data.gov.tw 40281 等）· ${OGDL_ATTR}`, [2, 5], { dense: { pointsFromZoom: DENSE_FROM.placeNames, intensity: 1 }, filter: (p) => atlasMultiSelectFilter("category", PLACE_CATEGORY_OPTIONS, p?.placeNamesCategoryMask) }),
  publicLifePointOverlay("triangulationPoints", "./geo/triangulation_points_moi.geojson", "triangulation-points-moi", triangulationColorExpr(), undefined, `內政部國土測繪中心 三角點（data.gov.tw 26485）· ${OGDL_ATTR}`, [3, 6], { labelMinzoom: 13 }),
  // ── 水利設施 ──
  publicLifePointOverlay("wraFloodgatesCentral", "./geo/wra_floodgates_central.geojson", "wra-floodgates-central", matchColorExpr("gate_kind", GATE_KIND_OPTIONS), undefined, `經濟部水利署 水門位置（data.gov.tw 32722）· ${OGDL_ATTR}`, undefined, { labelMinzoom: 15, filter: (p) => atlasMultiSelectFilter("gate_kind", GATE_KIND_OPTIONS, p?.wraFloodgatesCentralKindMask) }),
  {
    id: "wraCentralDrainage", sourceUrl: "./geo/wra_central_drainage.geojson", sourceId: "wra-central-drainage",
    attribution: `經濟部水利署 中央管區域排水設施範圍 · ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("wraCentralDrainage", ATLAS_LAYER_COLORS.wraCentralDrainage, 0.35),
  },
  publicLifePointOverlay("iowStructureMonitoring", "./geo/wra_iow_structure_monitoring.geojson", "iow-structure-monitoring", matchColorExpr("structure_category", STRUCTURE_CATEGORY_OPTIONS), undefined, `經濟部水利署 IoT 水利結構監測站（data.gov.tw 142981 等）· ${OGDL_ATTR}`, [4, 7], { labelMinzoom: 14 }),
  publicLifePointOverlay("wraDredgingPoints", "./geo/wra_dredging_points.geojson", "wra-dredging-points", matchColorExpr("status", DREDGING_STATUS_OPTIONS), undefined, `經濟部水利署 河川疏濬工程 · ${OGDL_ATTR}`, [4, 7]),
  publicLifePointOverlay("wraEcologySurveySites", "./geo/wra_ecology_survey_sites.geojson", "wra-ecology-survey-sites", ecologyColorExpr(), undefined, `經濟部水利署 河川生態調查（1995–2019）· ${OGDL_ATTR}`, undefined, { labelMinzoom: 14 }),  // ── 海域保護與漁業 G08（2026-10-17）：面層低透明、點層共用 helper；魚礁只畫中心點（不由範圍文字推畫圓／帶狀）──
  {
    id: "natureReserves", sourceUrl: "./marine/nature_reserves.geojson", sourceId: "nature-reserves",
    attribution: `農業部林業及自然保育署 自然保留區 · ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("natureReserves", ATLAS_LAYER_COLORS.natureReserves, 0.3),
  },
  {
    id: "wildlifeProtectedAreas", sourceUrl: "./marine/wildlife_protected_areas.geojson", sourceId: "wildlife-protected-areas",
    attribution: `農業部林業及自然保育署 野生動物保護區 · ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("wildlifeProtectedAreas", ATLAS_LAYER_COLORS.wildlifeProtectedAreas, 0.3),
  },
  {
    id: "exclusiveFisheryRightAreas", sourceUrl: "./marine/exclusive_fishery_right_areas.geojson", sourceId: "exclusive-fishery-right-areas",
    attribution: `農業部漁業署 專用漁業權水域（analytics 2026-02-28 轉檔）`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("exclusiveFisheryRightAreas", matchColorExpr("status", EXCLUSIVE_FISHERY_STATUS_OPTIONS), 0.3),
  },
  {
    id: "importantWetlands", sourceUrl: "./environment/important_wetlands.geojson", sourceId: "important-wetlands",
    attribution: `內政部國家公園署 國家重要濕地範圍圖（data.gov.tw 25659）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("importantWetlands", matchColorExpr("level", WETLAND_LEVEL_OPTIONS), 0.35),
  },
  {
    id: "importantWetlandZones", sourceUrl: "./environment/important_wetland_zones.geojson", sourceId: "important-wetland-zones",
    attribution: `內政部國家公園署 重要濕地保育利用計畫功能分區圖（data.gov.tw 25659）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("importantWetlandZones", matchColorExpr("zone", WETLAND_ZONE_OPTIONS), 0.45),
  },
  // 1944 水域（臺北盆地，站主限定）：面 z10 起；z10 以下由代表點接手（repPointOverlays 的 circle-polygon），全國視角看得到位置
  {
    id: "water1944Taipei", sourceUrl: "./geo/historical_water_1944_taipei.geojson", sourceId: "water-1944-taipei",
    attribution: "中央研究院人社中心 GIS 專題中心 臺灣百年歷史地圖 1944 美軍地形圖（CC BY-NC）衍生：水域面抽取", rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("water1944Taipei", matchColorExpr("status", WATER_1944_STATUS_OPTIONS), 0.35, WATER_1944_POLYGON_MIN_ZOOM),
  },
  {
    id: "waterRecreationRestrictedAreas", sourceUrl: "./tourism/water_recreation_restricted_areas.geojson", sourceId: "water-recreation-restricted-areas",
    attribution: `交通部觀光署 禁止或限制水域遊憩活動區域（data.gov.tw 38872）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("waterRecreationRestrictedAreas", matchColorExpr("kind", WATER_RECREATION_KIND_OPTIONS), 0.35),
  },
  {
    id: "marineWildlifeAreas", sourceUrl: "./marine/marine_wildlife_areas.geojson", sourceId: "marine-wildlife-areas",
    attribution: `海洋委員會海洋保育署 中華白海豚重要棲息環境之圖資（data.gov.tw 157562）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("marineWildlifeAreas", matchColorExpr("category", MARINE_WILDLIFE_AREA_OPTIONS), 0.3),
  },
  {
    id: "coastalAreaExtents", sourceUrl: "./marine/coastal_area_extents.pmtiles", sourceId: "coastal-area-extents",
    pmtiles: { sourceLayer: "coastal_area_extents", minzoom: 5, maxzoom: 12 },
    attribution: `內政部國家公園署 111 年海岸地區範圍（data.gov.tw 20821）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("coastalAreaExtents", matchColorExpr("area_type", COASTAL_AREA_TYPE_OPTIONS), 0.25, undefined, (p) => atlasMultiSelectFilter("area_type", COASTAL_AREA_TYPE_OPTIONS, p?.coastalAreaExtentsTypeMask)),
  },
  {
    id: "setNetFishingAreas", sourceUrl: "./marine/set_net_fishing_areas.geojson", sourceId: "set-net-fishing-areas",
    attribution: "農業部漁業署 定置漁業權區（114-08-05 版）· 網站著作權聲明，未見開放授權", rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("setNetFishingAreas", ATLAS_LAYER_COLORS.setNetFishingAreas, 0.4),
  },
  publicLifePointOverlay("openFishingLocations", "./marine/open_fishing_locations.geojson", "open-fishing-locations", ATLAS_LAYER_COLORS.openFishingLocations, undefined, `海洋委員會海洋保育署 開放捕魚點位 · ${OGDL_ATTR}`),
  publicLifePointOverlay("artificialReefCenters", "./marine/artificial_reef_areas.geojson", "artificial-reef-centers", ATLAS_LAYER_COLORS.artificialReefCenters, undefined, `農業部漁業署 人工魚礁禁漁區（中心位置，非範圍）· ${OGDL_ATTR}`, [4, 7], { labelMinzoom: 11 }),
  publicLifePointOverlay("protectedReefCenters", "./marine/protected_reef_areas.geojson", "protected-reef-centers", ATLAS_LAYER_COLORS.protectedReefCenters, undefined, `農業部漁業署 保護礁禁漁區（中心位置，非範圍）· ${OGDL_ATTR}`, [4, 7], { labelMinzoom: 11 }),
  // ── 地層下陷＋海堤 G19（2026-10-17）：測站點（三類分色）、累積／速率等值線共用一個 PMTiles source（suffix 區分）、海堤面 ──
  publicLifePointOverlay("landSubsidenceStations", "./hazards/land_subsidence_stations.geojson", "land-subsidence-stations", matchColorExpr("station_type", STATION_TYPE_OPTIONS), undefined, `經濟部水利署 地層下陷監測（data.gov.tw 36693／41571／58335）· ${OGDL_ATTR}`, [4, 7], { labelMinzoom: 12, filter: (p) => atlasMultiSelectFilter("station_type", STATION_TYPE_OPTIONS, p?.landSubsidenceStationsTypeMask) }),
  landSubsidenceContourOverlay("landSubsidenceCumulative", "cumulative", LAND_SUBSIDENCE_CONTOUR_ATTR),
  landSubsidenceContourOverlay("landSubsidenceRate", "rate", LAND_SUBSIDENCE_CONTOUR_ATTR),
  {
    id: "seawallZones", sourceUrl: "./hazards/seawall_zones.geojson", sourceId: "seawall-zones",
    attribution: `經濟部水利署 一般性海堤區域（data.gov.tw 129277）· ${OGDL_ATTR}`, rebuildOnParamChange: ["fill", "outline"],
    layers: polygonLayers("seawallZones", ATLAS_LAYER_COLORS.seawallZones, 0.5, SEAWALL_MIN_ZOOM),
  },
  // ── 文化幣藝文消費點 G23（2026-10-24）：依 category 著色＋類別多選（電影院可單獨篩）──
  publicLifePointOverlay("cultureCoinVenues", "./culture/culture_coin_venues.geojson", "culture-coin-venues", matchColorExpr("category", CULTURE_COIN_CATEGORY_OPTIONS), undefined, `文化部 文化幣藝文消費點（data.gov.tw 177601）· ${OGDL_ATTR}`, [3, 6], { labelMinzoom: 15, filter: (p) => atlasMultiSelectFilter("category", CULTURE_COIN_CATEGORY_OPTIONS, p?.cultureCoinVenuesCategoryMask) }),
  // 文化、觀光、原民補強 G35（2026-10-31）
  publicLifePointOverlay("tourServiceSites", "./tourism/tourism_service_sites.geojson", "tour-service-sites", matchColorExpr("site_class", TOUR_SERVICE_SITE_OPTIONS), undefined, `交通部觀光署 旅遊服務站點（data.gov.tw 44055）· ${OGDL_ATTR}`, [3, 6], { labelMinzoom: 13, filter: (p) => atlasMultiSelectFilter("site_class", TOUR_SERVICE_SITE_OPTIONS, p?.tourServiceSitesClassMask) }),
  publicLifePointOverlay("tourVisitorStats", "./tourism/visitor_spot_stats.geojson", "tour-visitor-stats", visitorColorExpr(), undefined, `交通部觀光署 主要觀光遊憩據點遊客人數（data.gov.tw 8116）· ${OGDL_ATTR}`, [4, 8], { labelMinzoom: 11 }),
  // ── 原民會文化健康站 G20（2026-10-24）：站址實心點；只到鄉鎮者同鄉鎮併成鄉鎮中心空心圈（半徑隨站數、圈內數字＝站數）──
  culturalHealthStationsOverlay(),
  // ── 國營事業與國有資產 G16（2026-10-24）：台水廠所／淨水設施依類型著色；台糖糖廠單色；國產署待標售依土地／房地兩色 ──
  publicLifePointOverlay("twcServiceOffices", "./state_assets/twc_service_offices.geojson", "twc-service-offices", matchColorExpr("unit_type", TWC_OFFICE_TYPE_OPTIONS), undefined, `台灣自來水公司 各區處廠所地址及座標（data.gov.tw 86110）· ${OGDL_ATTR}`, [3, 6], { labelMinzoom: 13, filter: (p) => atlasMultiSelectFilter("unit_type", TWC_OFFICE_TYPE_OPTIONS, p?.twcServiceOfficesTypeMask) }),
  publicLifePointOverlay("twcWaterFacilities", "./state_assets/twc_water_facilities.geojson", "twc-water-facilities", matchColorExpr("facility_type", TWC_FACILITY_TYPE_OPTIONS), undefined, `台灣自來水公司 供水轄區資訊（data.gov.tw 36602）· ${OGDL_ATTR}`, [3, 6], { labelMinzoom: 13, filter: (p) => atlasMultiSelectFilter("facility_type", TWC_FACILITY_TYPE_OPTIONS, p?.twcWaterFacilitiesTypeMask) }),
  publicLifePointOverlay("taisugarSugarMills", "./state_assets/taisugar_sugar_mills.geojson", "taisugar-sugar-mills", ATLAS_LAYER_COLORS.taisugarSugarMills, undefined, `台灣糖業公司 各糖廠據點（data.gov.tw 41592）· ${OGDL_ATTR}`, [4, 8], { labelMinzoom: 9 }),
  publicLifePointOverlay("statePropertyTenderListings", "./state_assets/state_property_tender_listings.geojson", "state-property-tender-listings", matchColorExpr("property_kind", STATE_TENDER_KIND_OPTIONS), undefined, `財政部國有財產署 國有非公用土地／房地未標脫資訊（data.gov.tw 9659、13152）· ${OGDL_ATTR}`, [2.5, 6], { filter: (p) => atlasMultiSelectFilter("property_kind", STATE_TENDER_KIND_OPTIONS, p?.statePropertyTenderListingsKindMask) }),
  // ── 金融服務據點 G10（2026-10-24）：ATM 裝設點 2.7 萬走 PMTiles＋低縮放熱區；總分支機構依機構類別著色 ──
  publicLifePointOverlay("atmSitesFisc", "./finance/atm_sites_fisc_lt2.pmtiles", "atm-sites-fisc", matchColorExpr("institution_category", ATM_INSTITUTION_OPTIONS), { sourceLayer: "atm_sites_fisc", minzoom: 5, maxzoom: 12 }, `財金資訊公司 金融機構 ATM 位置查詢一覽表（data.gov.tw 24333）· ${OGDL_ATTR}`, undefined, { filter: (p) => atmSiteFilter(p?.atmSitesFiscInstitutionMask, p?.atmSitesFiscOnlyWheelchair, p?.atmSitesFiscOnlyVoice), dense: { pointsFromZoom: DENSE_FROM.atmSitesFisc, intensity: 1 } }),
  publicLifePointOverlay("financialBranchesFisc", "./finance/financial_branches_fisc.geojson", "financial-branches-fisc", matchColorExpr("institution_category", BRANCH_CATEGORY_OPTIONS), undefined, `財金資訊公司「總分支機構位置」查詢一覽表（data.gov.tw 24323）· ${OGDL_ATTR}`, [3, 6], { labelMinzoom: 14, filter: (p) => atlasMultiSelectFilter("institution_category", BRANCH_CATEGORY_OPTIONS, p?.financialBranchesFiscCategoryMask) }),
  // ── 金融服務據點延伸 G10 延伸（2026-10-24）：證券期貨投信投顧、保險公司與保險代理人，依類型著色（同址兼營會重疊）──
  publicLifePointOverlay("securitiesFuturesInstitutions", "./finance/securities_futures_institutions.geojson", "securities-futures-institutions", matchColorExpr("institution_type", SECURITIES_TYPE_OPTIONS), undefined, `臺灣證券交易所、臺灣期貨交易所、投信投顧公會（data.gov.tw 44723、17480、17481、44656、44657）· ${OGDL_ATTR}`, [3, 6], { labelMinzoom: 14, filter: (p) => securitiesFuturesFilter(p?.securitiesFuturesInstitutionsTypeMask, p?.securitiesFuturesInstitutionsHideProprietary) }),
  publicLifePointOverlay("insuranceInstitutions", "./finance/insurance_institutions.geojson", "insurance-institutions", matchColorExpr("institution_type", INSURANCE_TYPE_OPTIONS), undefined, `保險事業發展中心、保險代理人公會（data.gov.tw 122361、14516、15326、142715）· ${OGDL_ATTR}`, [3, 6], { labelMinzoom: 14, filter: (p) => atlasMultiSelectFilter("institution_type", INSURANCE_TYPE_OPTIONS, p?.insuranceInstitutionsTypeMask) }),
  // ── 郵局外幣現鈔經辦局 G10 外幣（2026-10-25）：可買賣外幣現鈔／旅支的郵局（非外幣收兌處），單色 ──
  publicLifePointOverlay("postOfficeFxCounters", "./finance/post_office_fx_cash_counters.geojson", "post-office-fx-counters", ATLAS_LAYER_COLORS.postOfficeFxCounters, undefined, `中華郵政 外幣現鈔及旅行支票經辦局（data.gov.tw 170638、5950）· ${OGDL_ATTR}`, [3, 6], { labelMinzoom: 13 }),
];

OVERLAY_REGISTRY.push(...ATLAS_OVERLAYS);

// ── 30 天地圖挑戰 Day 4 群聚（模擬面板，公開，2026-11-04）：H3 網格面 0.7＋底圖色格縫（G-3，FILL_TIERS grid）。
// 四層各自 sourceId（同檔兩層靠瀏覽器快取），設施／熱區類別只換 paint 的欄位，篩選屬性隨設施變所以自己組 filter。
function mapchallengeGridOverlay(
  id: "mapchallengeDay04Population" | "mapchallengeDay04Facility" | "mapchallengeDay04Overlap" | "mapchallengeDay04ScaleTcCh",
  sourceUrl: string,
  sourceId: string,
  color: (isDark: boolean, p?: Record<string, number>) => unknown,
  filter?: (p?: Record<string, number>) => unknown[],
  rebuildKeys?: string[],
): OverlayConfig {
  const opacity = (p?: Record<string, number>) => p?.[`${id}Opacity`] ?? 0.7;
  return {
    id, sourceUrl, sourceId,
    attribution: MAPCHALLENGE_DAY04_ATTRIBUTION,
    ...(filter ? { rebuildOnParamChange: ["fill", "outline"], rebuildOnParamKeys: rebuildKeys } : {}),
    layers: [
      { suffix: "fill", type: "fill", ...(filter ? { filter } : {}), paint: (isDark, p) => ({ "fill-color": color(isDark, p), "fill-opacity": opacity(p) }) },
      { suffix: "outline", type: "line", ...(filter ? { filter } : {}), paint: (isDark, p) => ({ "line-color": mapSeamColor(isDark), "line-width": 0.5, "line-opacity": opacity(p) }) },
    ],
  };
}

const MAPCHALLENGE_DAY04_ATTRIBUTION = "GHSL GHS-POP R2023A 2020（CC BY 4.0）；經濟部、內政部、教育部、衛福部開放資料 · 政府資料開放授權條款；OpenStreetMap（ODbL）";

/** 熱區類別篩選：屬性＝目前設施的 `<k>_c`；全選回 null（不加篩選） */
function mapchallengeHotspotFilter(key: string, property: string, p?: Record<string, number>): unknown[] {
  const def = { property, options: MAPCHALLENGE_DAY04_HOTSPOT_CLASSES.map((c) => ({ value: String(c.value), zh: c.zh })) };
  return categoryFilterExpr(def, p?.[`${key}CategoryMask`]) ?? ["all"];
}

OVERLAY_REGISTRY.push(
  mapchallengeGridOverlay("mapchallengeDay04Population", MAPCHALLENGE_DAY04_R7_URL, "mapchallenge-day04-population", (isDark) => mapchallengePopulationColorExpr(isDark)),
  mapchallengeGridOverlay("mapchallengeDay04Facility", MAPCHALLENGE_DAY04_R7_URL, "mapchallenge-day04-facility",
    (isDark, p) => mapchallengeFacilityColorExpr(mapchallengeFacilityAt(p?.mapchallengeDay04FacilityKindIdx), isDark)),
  mapchallengeGridOverlay("mapchallengeDay04Overlap", MAPCHALLENGE_DAY04_R7_URL, "mapchallenge-day04-overlap",
    (_isDark, p) => mapchallengeHotspotColorExpr(`${mapchallengeFacilityAt(p?.mapchallengeDay04OverlapKindIdx).key}_c`),
    (p) => mapchallengeHotspotFilter("mapchallengeDay04Overlap", `${mapchallengeFacilityAt(p?.mapchallengeDay04OverlapKindIdx).key}_c`, p),
    ["mapchallengeDay04OverlapKindIdx", "mapchallengeDay04OverlapCategoryMask"]),
  mapchallengeGridOverlay("mapchallengeDay04ScaleTcCh", MAPCHALLENGE_DAY04_R8_URL, "mapchallenge-day04-scale-tc-ch",
    () => mapchallengeHotspotColorExpr("factory_c"),
    (p) => mapchallengeHotspotFilter("mapchallengeDay04ScaleTcCh", "factory_c", p),
    ["mapchallengeDay04ScaleTcChCategoryMask"]),
);

// ── 30 天地圖挑戰 Day 5 視野（模擬面板，公開，2026-11-05）：線層，運具 select ＋ 判定類別多選（V-4）／範圍 select
// 都改 filter，所以 filter 函式自己組、參數變動時重建。寬依運具／判定或名次（資料編碼，LINE_TIERS keep）。
const MAPCHALLENGE_DAY05_ATTRIBUTION = "地形：內政部 20 m 數值地形模型（2024）；建物高度：GBA／OSM 融合；樹冠高度：Meta／WRI（CC BY 4.0）；路線：OpenStreetMap（ODbL）";
const MAPCHALLENGE_DAY05_LINE_LAYOUT = { "line-cap": "round", "line-join": "round" } as const;

function mapchallengeDay05Filter(parts: (unknown[] | null)[]): unknown[] {
  const used = parts.filter((f): f is unknown[] => f !== null);
  return used.length === 0 ? ["all"] : ["all", ...used];
}

OVERLAY_REGISTRY.push(
  {
    id: "mapchallengeDay05SeaView", sourceUrl: MAPCHALLENGE_DAY05_SEGMENTS_URL, sourceId: "mapchallenge-day05-sea-view",
    attribution: MAPCHALLENGE_DAY05_ATTRIBUTION,
    rebuildOnParamChange: ["line", ...MAPCHALLENGE_DAY05_GLOW.map((g) => g.suffix)], rebuildOnParamKeys: ["mapchallengeDay05SeaViewKindIdx", "mapchallengeDay05SeaViewCategoryMask"],
    layers: [...MAPCHALLENGE_DAY05_GLOW.map((g): OverlayConfig["layers"][number] => ({
      // 光暈：只畫開闊／看得到海，畫在主體線下（P-6 例外，pointSpec POINT_SPEC_EXEMPT 登記）
      suffix: g.suffix, type: "line",
      layout: { ...MAPCHALLENGE_DAY05_LINE_LAYOUT, "line-sort-key": MAPCHALLENGE_DAY05_SORT_KEY },
      filter: (p) => mapchallengeDay05Filter([
        ["in", ["to-number", ["get", "tier"], 0], ["literal", [1, 2]]],
        mapchallengeDay05KindFilter(p?.mapchallengeDay05SeaViewKindIdx),
        categoryFilterExpr({ property: "tier", options: MAPCHALLENGE_DAY05_TIERS.map((t) => ({ value: String(t.value), zh: t.zh })) }, p?.mapchallengeDay05SeaViewCategoryMask),
      ]),
      paint: (isDark, p) => ({
        "line-color": mapchallengeDay05TierColorExpr(isDark),
        "line-width": mapchallengeDay05SegmentWidthExpr(g.width),
        "line-blur": mapchallengeDay05SegmentWidthExpr(g.blur),
        "line-opacity": g.opacity * (isDark ? 1 : MAPCHALLENGE_DAY05_GLOW_LIGHT_FACTOR) * (p?.mapchallengeDay05SeaViewOpacity ?? 0.85),
      }),
    })), {
      suffix: "line", type: "line",
      layout: { ...MAPCHALLENGE_DAY05_LINE_LAYOUT, "line-sort-key": MAPCHALLENGE_DAY05_SORT_KEY },
      filter: (p) => mapchallengeDay05Filter([
        mapchallengeDay05KindFilter(p?.mapchallengeDay05SeaViewKindIdx),
        categoryFilterExpr({ property: "tier", options: MAPCHALLENGE_DAY05_TIERS.map((t) => ({ value: String(t.value), zh: t.zh })) }, p?.mapchallengeDay05SeaViewCategoryMask),
      ]),
      paint: (isDark, p) => ({
        "line-color": mapchallengeDay05TierColorExpr(isDark),
        "line-width": mapchallengeDay05SegmentWidthExpr(),
        "line-opacity": p?.mapchallengeDay05SeaViewOpacity ?? 0.85,
      }),
    }],
  },
  {
    id: "mapchallengeDay05SeaViewRuns", sourceUrl: MAPCHALLENGE_DAY05_RUNS_URL, sourceId: "mapchallenge-day05-sea-view-runs",
    attribution: MAPCHALLENGE_DAY05_ATTRIBUTION,
    rebuildOnParamChange: ["line"], rebuildOnParamKeys: ["mapchallengeDay05SeaViewRunsScopeIdx", "mapchallengeDay05SeaViewRunsKindIdx"],
    layers: [{
      suffix: "line", type: "line",
      layout: { ...MAPCHALLENGE_DAY05_LINE_LAYOUT, "line-sort-key": MAPCHALLENGE_DAY05_RUN_SORT_KEY },
      filter: (p) => mapchallengeDay05Filter([
        ["==", ["get", "scope"], mapchallengeDay05ScopeAt(p?.mapchallengeDay05SeaViewRunsScopeIdx)],
        mapchallengeDay05KindFilter(p?.mapchallengeDay05SeaViewRunsKindIdx),
      ]),
      paint: (_isDark, p) => ({
        "line-color": mapchallengeDay05RunColorExpr(),
        "line-width": mapchallengeDay05RunWidthExpr(),
        "line-opacity": p?.mapchallengeDay05SeaViewRunsOpacity ?? 0.85,
      }),
    }],
  },
);

OVERLAY_REGISTRY.push(
  overlaySlot("JP", 2), // 日本國家包（src/countries/jp/）
);

// ── 30 天地圖挑戰 Day 6 復古（模擬面板，公開，2026-11-06）：THCTS 衍生資料（CC BY-NC-SA 3.0 臺灣版）。
// 類別多選（V-4）與 select 都改 filter，所以 filter 函式自己組、參數變動時重建（同 Day 5）。
const MAPCHALLENGE_DAY06_THCTS_ATTR = "中央研究院《臺灣歷史文化地圖系統》第一版（2003），CC BY-NC-SA 3.0 臺灣版；本層為衍生資料，同條款";
const mcDay06Filter = (parts: (unknown[] | null)[]): unknown[] => {
  const used = parts.filter((f): f is unknown[] => f !== null);
  return used.length === 0 ? ["all"] : ["all", ...used];
};
const mcDay06Cat = <T extends { value: number | string; zh: string }>(property: string, list: readonly T[], mask: number | undefined) =>
  categoryFilterExpr({ property, options: list.map((o) => ({ value: String(o.value), zh: o.zh })) }, mask);
const mcDay06Label = (minzoom: number, opacityKey: string, filter: OverlayLayerSpec["filter"], field: unknown = ["get", "name"]): OverlayLayerSpec => ({
  suffix: "label", type: "symbol", minzoom,
  layout: {
    "text-field": field, ...poiLabelLayout(), "text-font": ["DIN Pro Medium", "Arial Unicode MS Regular"],
    "text-variable-anchor": ["top", "bottom", "left", "right"], "text-radial-offset": .8, "text-max-width": 14, "text-optional": true,
  },
  filter,
  paint: (dark, p) => ({ "text-color": dark ? "#f8fafc" : "#0f172a", ...labelHaloPaint(dark), "text-opacity": p?.[opacityKey] ?? 0.85 }),
});

OVERLAY_REGISTRY.push(
  {
    // 1. 臺南海岸線三代（線，依年代分色）＋當年海岸線以西的今日地名（點，依最舊一代上色；可隱藏）
    id: "mapchallengeDay06Coast", sourceUrl: MAPCHALLENGE_DAY06_COAST_URL, sourceId: "mapchallenge-day06-coast",
    attribution: `${MAPCHALLENGE_DAY06_THCTS_ATTR}；OpenStreetMap（ODbL）；內政部地名資料`,
    rebuildOnParamChange: ["line", "circle", "label"], rebuildOnParamKeys: ["mapchallengeDay06CoastCategoryMask", "mapchallengeDay06CoastPlacesIdx"],
    layers: [{
      suffix: "line", type: "line",
      layout: { "line-cap": "round", "line-join": "round", "line-sort-key": ["-", 4, ["to-number", ["get", "era"], 3]] },
      filter: (p) => mcDay06Filter([["==", ["get", "kind"], "coast"], mcDay06Cat("era", MAPCHALLENGE_DAY06_ERAS, p?.mapchallengeDay06CoastCategoryMask)]),
      paint: (isDark, p) => ({
        "line-color": mapchallengeDay06EraColorExpr(isDark),
        "line-width": mapchallengeDay06CoastWidthExpr(p?.mapchallengeDay06CoastScale ?? 1),
        "line-opacity": p?.mapchallengeDay06CoastOpacity ?? 0.85,
      }),
    }, {
      suffix: "circle", type: "circle",
      filter: (p) => (Math.trunc(p?.mapchallengeDay06CoastPlacesIdx ?? 0) === 1
        ? ["==", ["get", "kind"], "__hidden__"]
        : ["==", ["get", "kind"], "place"]),
      paint: (isDark, p) => ({
        "circle-color": mapchallengeDay06EraColorExpr(isDark, "latest"),
        "circle-opacity": p?.mapchallengeDay06CoastOpacity ?? 0.85,
      }),
    }, mcDay06Label(MAPCHALLENGE_DAY06_LABEL_MINZOOM, "mapchallengeDay06CoastOpacity", (p) => (Math.trunc(p?.mapchallengeDay06CoastPlacesIdx ?? 0) === 1
      ? ["==", ["get", "kind"], "__hidden__"]
      : ["==", ["get", "kind"], "place"]))],
  },
  {
    // 2. 1932 臺北市町界（面＋外框＋町名）：町名仍在里名（橘）／已消失（灰）
    id: "mapchallengeDay06Taipei1932", sourceUrl: MAPCHALLENGE_DAY06_TAIPEI_URL, sourceId: "mapchallenge-day06-taipei-1932",
    attribution: `${MAPCHALLENGE_DAY06_THCTS_ATTR}；內政部村里界（2026-06-26）`,
    rebuildOnParamChange: ["fill", "outline", "label"], rebuildOnParamKeys: ["mapchallengeDay06Taipei1932CategoryMask"],
    layers: [{
      suffix: "fill", type: "fill",
      filter: (p) => mcDay06Filter([["==", ["get", "kind"], "zone"], mcDay06Cat("survives", MAPCHALLENGE_DAY06_SURVIVE, p?.mapchallengeDay06Taipei1932CategoryMask)]),
      paint: (_isDark, p) => ({
        "fill-color": MAPCHALLENGE_DAY06_SURVIVE_COLOR_EXPR,
        "fill-opacity": MAPCHALLENGE_DAY06_ZONE_FILL_OPACITY * ((p?.mapchallengeDay06Taipei1932Opacity ?? 0.85) / 0.85),
      }),
    }, {
      suffix: "outline", type: "line",
      filter: (p) => mcDay06Filter([["==", ["get", "kind"], "zone"], mcDay06Cat("survives", MAPCHALLENGE_DAY06_SURVIVE, p?.mapchallengeDay06Taipei1932CategoryMask)]),
      paint: (_isDark, p) => ({ "line-color": MAPCHALLENGE_DAY06_SURVIVE_COLOR_EXPR, "line-width": 1, "line-opacity": p?.mapchallengeDay06Taipei1932Opacity ?? 0.85 }),
    }, mcDay06Label(MAPCHALLENGE_DAY06_TAIPEI_LABEL_MINZOOM, "mapchallengeDay06Taipei1932Opacity",
      (p) => mcDay06Filter([["==", ["get", "kind"], "label"], mcDay06Cat("survives", MAPCHALLENGE_DAY06_SURVIVE, p?.mapchallengeDay06Taipei1932CategoryMask)]))],
  },
  {
    // 3. 廟不搬家：1921 祠廟（1,439 點 < 1 萬，V-1 直接畫點）；同名原址 14 處加外圈、z13 起標名稱
    id: "mapchallengeDay06Temples1921", sourceUrl: MAPCHALLENGE_DAY06_TEMPLES_URL, sourceId: "mapchallenge-day06-temples-1921",
    attribution: `${MAPCHALLENGE_DAY06_THCTS_ATTR}；內政部全國宗教資訊系統（2026-08-01 擷取）`,
    rebuildOnParamChange: ["circle", "same-mark", "label"], rebuildOnParamKeys: ["mapchallengeDay06Temples1921CategoryMask"],
    layers: [{
      suffix: "circle", type: "circle",
      layout: { "circle-sort-key": ["+", ["to-number", ["get", "cont"], 0], ["*", 2, ["to-number", ["get", "same"], 0]]] },
      filter: (p) => mcDay06Filter([mcDay06Cat("cont", MAPCHALLENGE_DAY06_TEMPLE_CLASSES, p?.mapchallengeDay06Temples1921CategoryMask)]),
      paint: (_isDark, p) => ({ "circle-color": MAPCHALLENGE_DAY06_TEMPLE_COLOR_EXPR, "circle-opacity": p?.mapchallengeDay06Temples1921Opacity ?? 0.85 }),
    }, {
      // 同名原址 14 處外圈（資料編碼，不是裝飾；POINT_SPEC_EXEMPT 登記、map-layers.md §3.1 P-6 例外）
      suffix: "same-mark", type: "circle",
      filter: (p) => mcDay06Filter([["==", ["to-number", ["get", "same"], 0], 1], mcDay06Cat("cont", MAPCHALLENGE_DAY06_TEMPLE_CLASSES, p?.mapchallengeDay06Temples1921CategoryMask)]),
      paint: (isDark, p) => {
        const scale = p?.mapchallengeDay06Temples1921Scale ?? 1;
        return {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], ...MAPCHALLENGE_DAY06_SAME_RING.radius.flatMap(([z, r]) => [z, r * scale])],
          "circle-color": "rgba(0,0,0,0)", "circle-opacity": 0,
          "circle-stroke-color": mapchallengeDay06TodayColor(isDark), "circle-stroke-width": MAPCHALLENGE_DAY06_SAME_RING.strokeWidth,
          "circle-stroke-opacity": p?.mapchallengeDay06Temples1921Opacity ?? 0.85,
        };
      },
    }, mcDay06Label(MAPCHALLENGE_DAY06_LABEL_MINZOOM, "mapchallengeDay06Temples1921Opacity",
      (p) => mcDay06Filter([["==", ["to-number", ["get", "same"], 0], 1], mcDay06Cat("cont", MAPCHALLENGE_DAY06_TEMPLE_CLASSES, p?.mapchallengeDay06Temples1921CategoryMask)]))],
  },
  {
    // 4. 燈塔與測候所今昔：歷史點（狀態色）＋今日點（中性色）＋虛線連線（遷移距離）
    id: "mapchallengeDay06Lighthouses", sourceUrl: MAPCHALLENGE_DAY06_LIGHTHOUSE_URL, sourceId: "mapchallenge-day06-lighthouses",
    attribution: `${MAPCHALLENGE_DAY06_THCTS_ATTR}；Pulse 燈塔圖層；中央氣象署測站清單`,
    rebuildOnParamChange: ["link", "today-circle", "circle"], rebuildOnParamKeys: ["mapchallengeDay06LighthousesTypeIdx", "mapchallengeDay06LighthousesCategoryMask"],
    layers: [{
      suffix: "link", type: "line",
      layout: { "line-cap": "butt", "line-join": "round" },
      filter: (p) => mcDay06Filter([["==", ["get", "role"], "link"], mapchallengeDay06TypeFilter(p?.mapchallengeDay06LighthousesTypeIdx),
        mcDay06Cat("status", MAPCHALLENGE_DAY06_STATUSES, p?.mapchallengeDay06LighthousesCategoryMask)]),
      paint: (_isDark, p) => ({
        "line-color": MAPCHALLENGE_DAY06_STATUS_COLOR_EXPR, "line-width": ["interpolate", ["linear"], ["zoom"], 10, 1, 14, 2],
        "line-dasharray": [...MAPCHALLENGE_DAY06_LINK_DASH], "line-opacity": p?.mapchallengeDay06LighthousesOpacity ?? 0.85,
      }),
    }, {
      suffix: "today-circle", type: "circle",
      filter: (p) => mcDay06Filter([["==", ["get", "role"], "today"], mapchallengeDay06TypeFilter(p?.mapchallengeDay06LighthousesTypeIdx),
        mcDay06Cat("status", MAPCHALLENGE_DAY06_STATUSES, p?.mapchallengeDay06LighthousesCategoryMask)]),
      paint: (isDark, p) => ({ "circle-color": mapchallengeDay06TodayColor(isDark), "circle-opacity": p?.mapchallengeDay06LighthousesOpacity ?? 0.85 }),
    }, {
      suffix: "circle", type: "circle",
      filter: (p) => mcDay06Filter([["==", ["get", "role"], "hist"], mapchallengeDay06TypeFilter(p?.mapchallengeDay06LighthousesTypeIdx),
        mcDay06Cat("status", MAPCHALLENGE_DAY06_STATUSES, p?.mapchallengeDay06LighthousesCategoryMask)]),
      paint: (_isDark, p) => ({ "circle-color": MAPCHALLENGE_DAY06_STATUS_COLOR_EXPR, "circle-opacity": p?.mapchallengeDay06LighthousesOpacity ?? 0.85 }),
    }],
  },
);

// ── 30 天地圖挑戰 Day 8 烏托邦（模擬面板，公開，2026-11-08）：中和＋永和走到 ≥1 ha 公園（含河濱，只走穿堤入口）的步行分鐘＋新公園選址。
// 方案 select 兩層共用（mapchallengeDay08ScenarioIdx）。步行分鐘：方案／步速只換 paint 讀的欄位（t0／t0s／t_<S>／ts_<S>）。
// 選址：方案＋類別多選（V-4）改 filter，參數變動時重建；方案＝現況時沒有用地（filter 自然 0 筆）。
// 1955 計畫原圖是 image source，由 useMapchallengeDay08PlanLayer 掛（overlay 引擎只收 geojson／pmtiles）。
// 方案 D／Dfull 的用地與步行分鐘由 1955 計畫圖數化而來，不開原圖層時也要帶出該圖來源與 CC BY-NC 授權
const MAPCHALLENGE_DAY08_ATTRIBUTION = `內政部最小統計區人口（2024）；OpenStreetMap（ODbL）；新北市都市計畫土地使用分區；內政部實價登錄；國土利用調查；${MAPCHALLENGE_DAY08_PLAN_ATTRIBUTION} · 研究推估，非法定查估`;
const mcDay08SiteFilter = (p?: Record<string, number>): unknown[] => {
  const cat = categoryFilterExpr({ property: "cls", options: MAPCHALLENGE_DAY08_SITE_CLASSES.map((c) => ({ value: c.value, zh: c.zh })) }, p?.mapchallengeDay08SitesCategoryMask);
  const scenario = ["==", ["get", "scenario"], mapchallengeDay08ScenarioAt(p?.mapchallengeDay08ScenarioIdx).value];
  return cat ? ["all", scenario, cat] : scenario;
};

const mcDay08ParkCat = (p?: Record<string, number>): unknown[] | null =>
  categoryFilterExpr({ property: "cls", options: MAPCHALLENGE_DAY08_PARK_CLASSES.map((c) => ({ value: c.value, zh: c.zh })) }, p?.mapchallengeDay08ParksCategoryMask);
const mcDay08ParkFilter = (geom: "Polygon" | "Point") => (p?: Record<string, number>): unknown[] => {
  const g = geom === "Point" ? ["==", ["geometry-type"], "Point"] : ["!=", ["geometry-type"], "Point"];
  const cat = mcDay08ParkCat(p);
  return cat ? ["all", g, cat] : g;
};

OVERLAY_REGISTRY.push(
  {
    // 1. 步行可及（統計區面，viridis 四級；G-3 色格縫外框）
    id: "mapchallengeDay08Access", sourceUrl: MAPCHALLENGE_DAY08_ACCESS_URL, sourceId: "mapchallenge-day08-access",
    attribution: MAPCHALLENGE_DAY08_ATTRIBUTION,
    layers: [{
      suffix: "fill", type: "fill",
      paint: (isDark, p) => ({
        "fill-color": mapchallengeDay08AccessColorExpr(
          mapchallengeDay08TimeProp(mapchallengeDay08ScenarioAt(p?.mapchallengeDay08ScenarioIdx).value, mapchallengeDay08SpeedAt(p?.mapchallengeDay08AccessSpeedIdx)), isDark),
        "fill-opacity": p?.mapchallengeDay08AccessOpacity ?? 0.7,
      }),
    }, {
      suffix: "outline", type: "line",
      paint: (isDark, p) => ({ "line-color": mapSeamColor(isDark), "line-width": 0.5, "line-opacity": p?.mapchallengeDay08AccessOpacity ?? 0.7 }),
    }],
  },
  {
    // 1b. 現有 ≥1 ha 公園（面：一般／河濱）＋河濱穿堤入口（點）：類別多選（V-4）改 filter
    id: "mapchallengeDay08Parks", sourceUrl: MAPCHALLENGE_DAY08_PARKS_URL, sourceId: "mapchallenge-day08-parks",
    attribution: "OpenStreetMap（ODbL）；臺北市疏散門開放資料（data.gov.tw 143891） · 入口由 OSM 推定，為偏保守的下限",
    rebuildOnParamChange: ["fill", "outline", "circle"], rebuildOnParamKeys: ["mapchallengeDay08ParksCategoryMask"],
    layers: [{
      suffix: "fill", type: "fill",
      filter: (p) => mcDay08ParkFilter("Polygon")(p),
      paint: (isDark, p) => ({
        "fill-color": mapchallengeDay08ParkColorExpr(isDark),
        "fill-opacity": MAPCHALLENGE_DAY08_PARK_FILL_OPACITY * ((p?.mapchallengeDay08ParksOpacity ?? 0.85) / 0.85),
      }),
    }, {
      suffix: "outline", type: "line",
      layout: { "line-join": "round" },
      filter: (p) => mcDay08ParkFilter("Polygon")(p),
      paint: (isDark, p) => ({ "line-color": mapchallengeDay08ParkColorExpr(isDark), "line-width": 1, "line-opacity": p?.mapchallengeDay08ParksOpacity ?? 0.85 }),
    }, {
      suffix: "circle", type: "circle",
      filter: (p) => mcDay08ParkFilter("Point")(p),
      paint: (isDark, p) => ({
        "circle-color": mapchallengeDay08ParkColor("entrance", isDark),
        "circle-opacity": p?.mapchallengeDay08ParksOpacity ?? 0.85,
      }),
    }],
  },
  {
    // 2. 選址（面＋類別色＋反差外框）：依方案過濾
    id: "mapchallengeDay08Sites", sourceUrl: MAPCHALLENGE_DAY08_SITES_URL, sourceId: "mapchallenge-day08-sites",
    attribution: MAPCHALLENGE_DAY08_ATTRIBUTION,
    rebuildOnParamChange: ["fill", "outline"], rebuildOnParamKeys: ["mapchallengeDay08ScenarioIdx", "mapchallengeDay08SitesCategoryMask"],
    layers: [{
      suffix: "fill", type: "fill",
      filter: (p) => mcDay08SiteFilter(p),
      paint: (isDark, p) => ({
        "fill-color": mapchallengeDay08SiteColorExpr(isDark),
        "fill-opacity": MAPCHALLENGE_DAY08_SITE_FILL_OPACITY * ((p?.mapchallengeDay08SitesOpacity ?? 0.85) / 0.85),
      }),
    }, {
      suffix: "outline", type: "line",
      layout: { "line-join": "round" },
      filter: (p) => mcDay08SiteFilter(p),
      paint: (isDark, p) => ({ "line-color": mapchallengeDay08SiteOutline(isDark), "line-width": 1, "line-opacity": p?.mapchallengeDay08SitesOpacity ?? 0.85 }),
    }],
  },
);

// ── 30 天地圖挑戰 Day 9 城鄉（模擬面板，公開，2026-11-09）：368 鄉鎮面，指標 select 只換 paint 讀的欄位
// （密度五等份讀 q；設施先判 c_<key>=0 畫灰，再依 r_<key> 的 log2 比值分 7 階）。G-3 色格縫外框。
OVERLAY_REGISTRY.push({
  id: "mapchallengeDay09UrbanRural", sourceUrl: MAPCHALLENGE_DAY09_URL, sourceId: "mapchallenge-day09-urban-rural",
  attribution: "內政部戶籍人口（2026-08-31）；教育部、警政署、中華郵政、健保署、財金公司開放資料 · 政府資料開放授權條款",
  layers: [{
    suffix: "fill", type: "fill",
    paint: (isDark, p) => ({
      "fill-color": mapchallengeDay09ColorExpr(mapchallengeDay09MetricAt(p?.mapchallengeDay09UrbanRuralMetricIdx), isDark),
      "fill-opacity": p?.mapchallengeDay09UrbanRuralOpacity ?? 0.7,
    }),
  }, {
    suffix: "outline", type: "line",
    paint: (isDark, p) => ({ "line-color": mapSeamColor(isDark), "line-width": 0.5, "line-opacity": p?.mapchallengeDay09UrbanRuralOpacity ?? 0.7 }),
  }],
});

// ── 30 天地圖挑戰 Day 17 光與暗「衛星看不到光的路段」（模擬面板，公開，2026-11-17）：同一 key 兩份 geojson。
// 路段（0＋低）在下，顯示等級 select 改 filter；連續暗路段（353 段，全是 0）在上，帶完整說明欄位：前 10 名加粗＋兩層靜態光暈，
// 其餘只當點擊範圍（透明）
// （P-6 例外，pointSpec POINT_SPEC_EXEMPT 登記，使用者 2026-11-17 確認）。寬依等級／名次（資料編碼，LINE_TIERS keep）。
const MAPCHALLENGE_DAY17_LINE_LAYOUT = { "line-cap": "round", "line-join": "round" } as const;
const mapchallengeDay17ZeroOnly = (idx: number | undefined) => mapchallengeDay17ScopeAt(idx) === "zero";

OVERLAY_REGISTRY.push(
  {
    id: "mapchallengeDay17DarkRoads", sourceUrl: MAPCHALLENGE_DAY17_SEGMENTS_URL, sourceId: "mapchallenge-day17-dark-road-segments",
    attribution: MAPCHALLENGE_DAY17_ROADS_ATTRIBUTION,
    rebuildOnParamChange: ["line"], rebuildOnParamKeys: ["mapchallengeDay17DarkRoadsScopeIdx"],
    layers: [{
      suffix: "line", type: "line",
      layout: { ...MAPCHALLENGE_DAY17_LINE_LAYOUT, "line-sort-key": ["case", ["==", ["get", "cls"], "0"], 1, 0] },
      filter: (p) => (mapchallengeDay17ZeroOnly(p?.mapchallengeDay17DarkRoadsScopeIdx) ? ["==", ["get", "cls"], "0"] : ["in", ["get", "cls"], ["literal", ["0", "低"]]]),
      paint: (isDark, p) => ({
        "line-color": ["case", ["==", ["get", "cls"], "0"], mapchallengeDay17ZeroColor(isDark), MAPCHALLENGE_DAY17_LOW_COLOR],
        "line-width": mapchallengeDay17SegmentWidthExpr(),
        "line-opacity": p?.mapchallengeDay17DarkRoadsOpacity ?? 0.85,
      }),
    }],
  },
  {
    id: "mapchallengeDay17DarkRoads", sourceUrl: MAPCHALLENGE_DAY17_RUNS_URL, sourceId: "mapchallenge-day17-dark-road-runs",
    attribution: MAPCHALLENGE_DAY17_ROADS_ATTRIBUTION,
    layers: [...MAPCHALLENGE_DAY17_GLOW.map((g): OverlayLayerSpec => ({
      suffix: g.suffix, type: "line",
      layout: MAPCHALLENGE_DAY17_LINE_LAYOUT,
      filter: ["<=", ["to-number", ["get", "rank"], 999], MAPCHALLENGE_DAY17_TOP_RANK],
      paint: (isDark, p) => ({
        "line-color": mapchallengeDay17GlowColor(isDark),
        "line-width": mapchallengeDay17TopWidthExpr(g.width),
        "line-blur": mapchallengeDay17TopWidthExpr(g.blur),
        "line-opacity": g.opacity * (isDark ? 1 : MAPCHALLENGE_DAY17_GLOW_LIGHT_FACTOR) * (p?.mapchallengeDay17DarkRoadsOpacity ?? 0.85),
      }),
    })), {
      suffix: "line", type: "line",
      layout: { ...MAPCHALLENGE_DAY17_LINE_LAYOUT, "line-sort-key": ["-", 0, ["to-number", ["get", "rank"], 999]] },
      paint: (isDark, p) => ({
        "line-color": mapchallengeDay17ZeroColor(isDark),
        "line-width": mapchallengeDay17RunWidthExpr(),
        // 11 名以後與路段層的「0」重疊：只當點擊範圍（透明），避免重疊處變深
        "line-opacity": ["case", ["<=", ["to-number", ["get", "rank"], 999], MAPCHALLENGE_DAY17_TOP_RANK], p?.mapchallengeDay17DarkRoadsOpacity ?? 0.85, 0],
      }),
    }],
  },
);

// ── 30 天地圖挑戰 Day 17「縣市路燈 LED 化」（模擬面板，公開，2026-11-17）：22 縣市面，年份 select 只換 paint 讀的
// led_share_<year>；5 級（20／40／60／80%）琥珀→冷白。G-3 色格縫外框（比照 Day 9）。
OVERLAY_REGISTRY.push({
  id: "mapchallengeDay17LedShare", sourceUrl: MAPCHALLENGE_DAY17_LED_URL, sourceId: "mapchallenge-day17-led-share",
  attribution: MAPCHALLENGE_DAY17_LED_ATTRIBUTION,
  layers: [{
    suffix: "fill", type: "fill",
    paint: (isDark, p) => ({
      "fill-color": mapchallengeDay17LedColorExpr(mapchallengeDay17LedYearAt(p?.mapchallengeDay17LedShareYearIdx), isDark),
      "fill-opacity": p?.mapchallengeDay17LedShareOpacity ?? 0.7,
    }),
  }, {
    suffix: "outline", type: "line",
    paint: (isDark, p) => ({ "line-color": mapSeamColor(isDark), "line-width": 0.5, "line-opacity": p?.mapchallengeDay17LedShareOpacity ?? 0.7 }),
  }],
});

// ── 30 天地圖挑戰 Day 19 氣味「異味陳情網格」（模擬面板，公開，2026-11-19）：同一 key 兩份 geojson（2025／2026），
// 期間 select 把非所選那份 filter 成空（兩期不相加）；類別 select：全部＝依 top 類別色、單一類別＝該類色＋該類 0 的格不畫。
// 透明度依密度 5 級（資料編碼，FILL_TIERS keep）；不畫外框（網格大小不一，低縮放外框會糊成一片）。
const mapchallengeDay19ComplaintsConfig = (period: (typeof MAPCHALLENGE_DAY19_PERIODS)[number]): OverlayConfig => ({
  id: "mapchallengeDay19Complaints", sourceUrl: period.url, sourceId: `mapchallenge-day19-complaints-${period.value}`,
  attribution: MAPCHALLENGE_DAY19_COMPLAINTS_ATTRIBUTION,
  rebuildOnParamChange: ["fill"], rebuildOnParamKeys: ["mapchallengeDay19ComplaintsPeriodIdx", "mapchallengeDay19ComplaintsCategoryIdx"],
  layers: [{
    suffix: "fill", type: "fill",
    filter: (p) => {
      if (mapchallengeDay19PeriodAt(p?.mapchallengeDay19ComplaintsPeriodIdx) !== period.value) return ["==", ["get", "lvl"], -1];
      const cat = mapchallengeDay19CategoryAt(p?.mapchallengeDay19ComplaintsCategoryIdx);
      return cat === "all" ? ["has", "n"] : [">", ["to-number", ["get", cat], 0], 0];
    },
    paint: (isDark, p) => {
      const cat = mapchallengeDay19CategoryAt(p?.mapchallengeDay19ComplaintsCategoryIdx);
      const factor = (p?.mapchallengeDay19ComplaintsOpacity ?? 0.85) / 0.85;
      return {
        "fill-color": cat === "all" ? mapchallengeDay19TopColorExpr(isDark) : mapchallengeDay19CategoryColor(cat, isDark),
        "fill-opacity": mapchallengeDay19DensOpacityExpr(cat, factor),
      };
    },
  }],
});
OVERLAY_REGISTRY.push(...MAPCHALLENGE_DAY19_PERIODS.map(mapchallengeDay19ComplaintsConfig));

// ── 30 天地圖挑戰 Day 19「異味裁罰設施」（模擬面板，公開，2026-11-19）：505 處設施泡泡（POINT_TIERS B）：
// 半徑依裁罰件數（√、上限）× 大小滑桿；色依最高超標倍數（null＝灰、不當 0）；顯示 select 改 filter。件數多的畫在下面。
OVERLAY_REGISTRY.push({
  id: "mapchallengeDay19Penalties", sourceUrl: MAPCHALLENGE_DAY19_PENALTIES_URL, sourceId: "mapchallenge-day19-penalties",
  attribution: MAPCHALLENGE_DAY19_PENALTIES_ATTRIBUTION,
  rebuildOnParamChange: ["circle"], rebuildOnParamKeys: ["mapchallengeDay19PenaltiesScopeIdx"],
  layers: [{
    suffix: "circle", type: "circle",
    layout: { "circle-sort-key": ["-", 0, ["to-number", ["get", "n"], 0]] },
    filter: (p) => {
      const scope = mapchallengeDay19PenaltyScopeAt(p?.mapchallengeDay19PenaltiesScopeIdx);
      if (scope === "ratio") return ["==", ["typeof", ["get", "max_ratio"]], "number"];
      if (scope === "over5") return ["all", ["==", ["typeof", ["get", "max_ratio"]], "number"], [">", ["to-number", ["get", "max_ratio"]], 5]];
      return ["has", "n"];
    },
    paint: (isDark, p) => ({
      "circle-color": mapchallengeDay19RatioColorExpr(isDark),
      "circle-radius": mapchallengeDay19PenaltyRadiusExpr(p?.mapchallengeDay19PenaltiesScale ?? 1),
      "circle-opacity": p?.mapchallengeDay19PenaltiesOpacity ?? 0.85,
    }),
  }],
});

// ── 30 天地圖挑戰 Day 15 Inside Out「誰的首都？」（模擬面板，公開，2026-12-07）：本島 H3 r8 PMTiles，三層共用一檔、各自 sourceId。
// 網格面 0.7＋底圖色格縫（G-3，FILL_TIERS grid）。未涵蓋（沒有級別／q=unknown）不畫成 0：fill 只畫有值的格，
// 另一個 hatch 子圖層用 F-3 缺值斜線（透明底＋單向細斜線），也要點得到。四象限的接觸帶是獨立的洋紅外框（含未涵蓋格），可切換。
type MapchallengeDay15Key = "mapchallengeDay15Human" | "mapchallengeDay15Eco" | "mapchallengeDay15Quadrant";
function mapchallengeDay15Base(id: MapchallengeDay15Key, sourceId: string) {
  return {
    id, sourceUrl: MAPCHALLENGE_DAY15_URL, sourceId,
    pmtiles: { sourceLayer: MAPCHALLENGE_DAY15_SOURCE_LAYER, minzoom: MAPCHALLENGE_DAY15_MINZOOM, maxzoom: MAPCHALLENGE_DAY15_MAXZOOM },
    attribution: MAPCHALLENGE_DAY15_ATTRIBUTION,
  };
}
const mapchallengeDay15Opacity = (id: MapchallengeDay15Key, p?: Record<string, number>) => p?.[`${id}Opacity`] ?? 0.7;
const mapchallengeDay15Hatch = (id: MapchallengeDay15Key, filter: unknown[]): OverlayLayerSpec => ({
  suffix: "hatch", type: "fill", skipCategoryFilter: true, filter,
  paint: (isDark, p) => ({ "fill-pattern": hatchImageId("missing", isDark), "fill-opacity": mapchallengeDay15Opacity(id, p) }),
});
function mapchallengeDay15MetricOverlay(id: "mapchallengeDay15Human" | "mapchallengeDay15Eco", metric: MapchallengeDay15Metric, sourceId: string): OverlayConfig {
  return {
    ...mapchallengeDay15Base(id, sourceId),
    layers: [
      { suffix: "fill", type: "fill", filter: mapchallengeDay15HasLevel(metric), paint: (isDark, p) => ({ "fill-color": mapchallengeDay15LevelColorExpr(metric, isDark), "fill-opacity": mapchallengeDay15Opacity(id, p) }) },
      { suffix: "outline", type: "line", filter: mapchallengeDay15HasLevel(metric), paint: (isDark, p) => ({ "line-color": mapSeamColor(isDark), "line-width": 0.5, "line-opacity": mapchallengeDay15Opacity(id, p) }) },
      // 人類活動強度每格都有值（全部範圍格排名），只有森林層需要未涵蓋斜線
      ...(metric === "eco" ? [mapchallengeDay15Hatch(id, mapchallengeDay15NoLevel(metric))] : []),
    ],
  };
}
OVERLAY_REGISTRY.push(
  mapchallengeDay15MetricOverlay("mapchallengeDay15Human", "human", "mapchallenge-day15-human"),
  mapchallengeDay15MetricOverlay("mapchallengeDay15Eco", "eco", "mapchallenge-day15-eco"),
  {
    ...mapchallengeDay15Base("mapchallengeDay15Quadrant", "mapchallenge-day15-quadrant"),
    layers: [
      { suffix: "fill", type: "fill", filter: mapchallengeDay15QuadrantKnown(), paint: (_isDark, p) => ({ "fill-color": mapchallengeDay15QuadrantColorExpr(), "fill-opacity": mapchallengeDay15Opacity("mapchallengeDay15Quadrant", p) }) },
      { suffix: "outline", type: "line", filter: mapchallengeDay15QuadrantKnown(), paint: (isDark, p) => ({ "line-color": mapSeamColor(isDark), "line-width": 0.5, "line-opacity": mapchallengeDay15Opacity("mapchallengeDay15Quadrant", p) }) },
      mapchallengeDay15Hatch("mapchallengeDay15Quadrant", mapchallengeDay15QuadrantUnknown()),
      // 接觸帶：獨立要素的線（LINE_TIERS 登記，不當面外框正規化）；開關＝透明度 0／1，不重建
      { suffix: "contact", type: "line", filter: mapchallengeDay15ContactFilter(), paint: (_isDark, p) => ({
        "line-color": MAPCHALLENGE_DAY15_CONTACT_COLOR, "line-width": 1.2,
        "line-opacity": (p?.mapchallengeDay15QuadrantContact ?? 1) !== 0 ? 0.9 * mapchallengeDay15Opacity("mapchallengeDay15Quadrant", p) : 0,
      }) },
    ],
  },
);

// ── 30 天地圖挑戰 Day 21 OSM「道路畫進 OSM 的年份」（模擬面板，公開，2026-11-21）：雙北＋基隆 PMTiles。
// 色＝year（20 色 match，定案動畫色帶）；寬依道路等級三級（資料編碼，LINE_TIERS keep）；粗線在上。
// 年份拉桿／只看當年新增改 filter（隱藏的路不能被點到）；道路等級多選由 CATEGORY_FILTERS 併入。
OVERLAY_REGISTRY.push({
  id: "mapchallengeDay21OsmRoads", sourceUrl: MAPCHALLENGE_DAY21_ROADS_URL, sourceId: "mapchallenge-day21-osm-roads",
  pmtiles: { sourceLayer: MAPCHALLENGE_DAY21_ROADS_SOURCE_LAYER, minzoom: 8, maxzoom: 14 },
  attribution: MAPCHALLENGE_DAY21_ATTRIBUTION,
  rebuildOnParamChange: ["line"], rebuildOnParamKeys: ["mapchallengeDay21OsmRoadsYear", "mapchallengeDay21OsmRoadsNewOnly"],
  layers: [{
    suffix: "line", type: "line",
    layout: { "line-cap": "round", "line-join": "round", "line-sort-key": mapchallengeDay21SortKeyExpr() },
    filter: (p) => mapchallengeDay21YearFilter(mapchallengeDay21YearAt(p?.mapchallengeDay21OsmRoadsYear), (p?.mapchallengeDay21OsmRoadsNewOnly ?? 0) !== 0),
    paint: (_isDark, p) => ({
      "line-color": mapchallengeDay21ColorExpr(),
      "line-width": mapchallengeDay21WidthExpr(),
      "line-opacity": p?.mapchallengeDay21OsmRoadsOpacity ?? 0.85,
    }),
  }],
});

// ── 30 天地圖挑戰 Day 23 味覺（模擬面板，公開，2026-11-22）：店名含某詞的登記餐飲店家數，H3 六角格彙總、點在格心（POINT_TIERS B）。
// 兩級格網同一檔：res 6 畫到 z9（不含）、res 7 從 z9 起；每級一個光暈＋一個家數圓。半徑 k×√n × 大小滑桿（面積正比於家數）。
// 選單（詞／寫法組）改 filter → rebuild。光暈是站主指定的「發光圓點」（POINT_SPEC_EXEMPT，map-layers §3.1 P-6 例外），不可點。
const mapchallengeDay23Zoom = (res: number) => (res === MAPCHALLENGE_DAY23_RES[0] ? { maxzoom: MAPCHALLENGE_DAY23_SWITCH_ZOOM } : { minzoom: MAPCHALLENGE_DAY23_SWITCH_ZOOM });
OVERLAY_REGISTRY.push({
  id: "mapchallengeDay23TasteTerms", sourceUrl: MAPCHALLENGE_DAY23_TERMS_URL, sourceId: "mapchallenge-day23-taste-terms",
  attribution: MAPCHALLENGE_DAY23_ATTRIBUTION,
  rebuildOnParamChange: MAPCHALLENGE_DAY23_RES.flatMap((res) => [`glow-r${res}`, `circle-r${res}`]), rebuildOnParamKeys: ["mapchallengeDay23TasteTermsTermIdx"],
  layers: MAPCHALLENGE_DAY23_RES.flatMap((res): OverlayLayerSpec[] => [{
    suffix: `glow-r${res}`, type: "circle", ...mapchallengeDay23Zoom(res),
    filter: (p) => mapchallengeDay23TermFilter(mapchallengeDay23TermAt(p?.mapchallengeDay23TasteTermsTermIdx), res),
    paint: (isDark, p) => ({
      "circle-color": mapchallengeDay23TermColorExpr(isDark),
      "circle-radius": mapchallengeDay23RadiusExpr(p?.mapchallengeDay23TasteTermsScale ?? 1, MAPCHALLENGE_DAY23_GLOW.radiusFactor),
      "circle-blur": MAPCHALLENGE_DAY23_GLOW.blur,
      "circle-opacity": mapchallengeDay23GlowOpacity(isDark, p?.mapchallengeDay23TasteTermsOpacity ?? 0.85),
    }),
  }, {
    suffix: `circle-r${res}`, type: "circle", ...mapchallengeDay23Zoom(res),
    layout: { "circle-sort-key": mapchallengeDay23SortKeyExpr() },
    filter: (p) => mapchallengeDay23TermFilter(mapchallengeDay23TermAt(p?.mapchallengeDay23TasteTermsTermIdx), res),
    paint: (isDark, p) => ({
      "circle-color": mapchallengeDay23TermColorExpr(isDark),
      "circle-radius": mapchallengeDay23RadiusExpr(p?.mapchallengeDay23TasteTermsScale ?? 1),
      "circle-opacity": p?.mapchallengeDay23TasteTermsOpacity ?? 0.85,
    }),
  }]),
});
OVERLAY_REGISTRY.push({
  id: "mapchallengeDay23TasteVariants", sourceUrl: MAPCHALLENGE_DAY23_VARIANTS_URL, sourceId: "mapchallenge-day23-taste-variants",
  attribution: MAPCHALLENGE_DAY23_ATTRIBUTION,
  rebuildOnParamChange: MAPCHALLENGE_DAY23_RES.flatMap((res) => [`glow-r${res}`, `circle-r${res}`]), rebuildOnParamKeys: ["mapchallengeDay23TasteVariantsGroupIdx"],
  layers: MAPCHALLENGE_DAY23_RES.flatMap((res): OverlayLayerSpec[] => [{
    suffix: `glow-r${res}`, type: "circle", ...mapchallengeDay23Zoom(res),
    filter: (p) => mapchallengeDay23VariantFilter(mapchallengeDay23GroupAt(p?.mapchallengeDay23TasteVariantsGroupIdx), res),
    paint: (isDark, p) => ({
      "circle-color": mapchallengeDay23VariantColorExpr(mapchallengeDay23GroupAt(p?.mapchallengeDay23TasteVariantsGroupIdx), isDark),
      "circle-radius": mapchallengeDay23RadiusExpr(p?.mapchallengeDay23TasteVariantsScale ?? 1, MAPCHALLENGE_DAY23_GLOW.radiusFactor),
      "circle-blur": MAPCHALLENGE_DAY23_GLOW.blur,
      "circle-opacity": mapchallengeDay23GlowOpacity(isDark, p?.mapchallengeDay23TasteVariantsOpacity ?? 0.85),
    }),
  }, {
    suffix: `circle-r${res}`, type: "circle", ...mapchallengeDay23Zoom(res),
    layout: { "circle-sort-key": mapchallengeDay23SortKeyExpr() },
    filter: (p) => mapchallengeDay23VariantFilter(mapchallengeDay23GroupAt(p?.mapchallengeDay23TasteVariantsGroupIdx), res),
    paint: (isDark, p) => ({
      "circle-color": mapchallengeDay23VariantColorExpr(mapchallengeDay23GroupAt(p?.mapchallengeDay23TasteVariantsGroupIdx), isDark),
      "circle-radius": mapchallengeDay23RadiusExpr(p?.mapchallengeDay23TasteVariantsScale ?? 1),
      "circle-opacity": p?.mapchallengeDay23TasteVariantsOpacity ?? 0.85,
    }),
  }]),
});
// 第二批（2026-11-23）「店名裡的地名」：同一檔三種 feature（kind）。弧線（原產地 → 格心，線寬依該格家數）在最下、家數圓與光暈在中、原產地空心圈在最上。
// circle 子圖層的 filter 一律帶 kind（否則會在弧線每個頂點畫圓）。弧線與空心圈不可點。空心圈是站主指定的呈現（POINT_SPEC_EXEMPT origin）。
OVERLAY_REGISTRY.push({
  id: "mapchallengeDay23TastePlaces", sourceUrl: MAPCHALLENGE_DAY23_PLACES_URL, sourceId: "mapchallenge-day23-taste-places",
  attribution: MAPCHALLENGE_DAY23_ATTRIBUTION,
  rebuildOnParamChange: [...MAPCHALLENGE_DAY23_RES.flatMap((res) => [`arc-r${res}`, `glow-r${res}`, `circle-r${res}`]), "origin"], rebuildOnParamKeys: ["mapchallengeDay23TastePlacesSignIdx"],
  layers: [
    ...MAPCHALLENGE_DAY23_RES.map((res): OverlayLayerSpec => ({
      suffix: `arc-r${res}`, type: "line", ...mapchallengeDay23Zoom(res),
      layout: { "line-cap": "round", "line-join": "round" },
      filter: (p) => mapchallengeDay23PlaceFilter(mapchallengeDay23PlaceAt(p?.mapchallengeDay23TastePlacesSignIdx), "arc", res),
      paint: (isDark, p) => ({
        "line-color": mapchallengeDay23TermColor(mapchallengeDay23PlaceAt(p?.mapchallengeDay23TastePlacesSignIdx), isDark),
        "line-width": mapchallengeDay23ArcWidthExpr(p?.mapchallengeDay23TastePlacesScale ?? 1),
        "line-opacity": mapchallengeDay23ArcOpacity(isDark, p?.mapchallengeDay23TastePlacesOpacity ?? 0.85),
      }),
    })),
    ...MAPCHALLENGE_DAY23_RES.flatMap((res): OverlayLayerSpec[] => [{
      suffix: `glow-r${res}`, type: "circle", ...mapchallengeDay23Zoom(res),
      filter: (p) => mapchallengeDay23PlaceFilter(mapchallengeDay23PlaceAt(p?.mapchallengeDay23TastePlacesSignIdx), "cell", res),
      paint: (isDark, p) => ({
        "circle-color": mapchallengeDay23TermColor(mapchallengeDay23PlaceAt(p?.mapchallengeDay23TastePlacesSignIdx), isDark),
        "circle-radius": mapchallengeDay23RadiusExpr(p?.mapchallengeDay23TastePlacesScale ?? 1, MAPCHALLENGE_DAY23_GLOW.radiusFactor),
        "circle-blur": MAPCHALLENGE_DAY23_GLOW.blur,
        "circle-opacity": mapchallengeDay23GlowOpacity(isDark, p?.mapchallengeDay23TastePlacesOpacity ?? 0.85),
      }),
    }, {
      suffix: `circle-r${res}`, type: "circle", ...mapchallengeDay23Zoom(res),
      layout: { "circle-sort-key": mapchallengeDay23SortKeyExpr() },
      filter: (p) => mapchallengeDay23PlaceFilter(mapchallengeDay23PlaceAt(p?.mapchallengeDay23TastePlacesSignIdx), "cell", res),
      paint: (isDark, p) => ({
        "circle-color": mapchallengeDay23TermColor(mapchallengeDay23PlaceAt(p?.mapchallengeDay23TastePlacesSignIdx), isDark),
        "circle-radius": mapchallengeDay23RadiusExpr(p?.mapchallengeDay23TastePlacesScale ?? 1),
        "circle-opacity": p?.mapchallengeDay23TastePlacesOpacity ?? 0.85,
      }),
    }]),
    {
      suffix: "origin", type: "circle",
      filter: (p) => mapchallengeDay23OriginFilter(mapchallengeDay23PlaceAt(p?.mapchallengeDay23TastePlacesSignIdx)),
      paint: (isDark, p) => ({
        "circle-color": "rgba(0,0,0,0)", "circle-opacity": 0,
        "circle-radius": MAPCHALLENGE_DAY23_ORIGIN.radius * (p?.mapchallengeDay23TastePlacesScale ?? 1),
        "circle-stroke-color": isDark ? MAPCHALLENGE_DAY23_ORIGIN.dark : MAPCHALLENGE_DAY23_ORIGIN.light,
        "circle-stroke-width": MAPCHALLENGE_DAY23_ORIGIN.strokeWidth,
        "circle-stroke-opacity": p?.mapchallengeDay23TastePlacesOpacity ?? 0.85,
      }),
    },
  ],
});
// 第二批「外來料理店名」：九組擇一（filter），色＝該組的色，半徑係數 k 依組（家數多的組縮小）。
OVERLAY_REGISTRY.push({
  id: "mapchallengeDay23TasteForeign", sourceUrl: MAPCHALLENGE_DAY23_FOREIGN_URL, sourceId: "mapchallenge-day23-taste-foreign",
  attribution: MAPCHALLENGE_DAY23_ATTRIBUTION,
  rebuildOnParamChange: MAPCHALLENGE_DAY23_RES.flatMap((res) => [`glow-r${res}`, `circle-r${res}`]), rebuildOnParamKeys: ["mapchallengeDay23TasteForeignGroupIdx"],
  layers: MAPCHALLENGE_DAY23_RES.flatMap((res): OverlayLayerSpec[] => [{
    suffix: `glow-r${res}`, type: "circle", ...mapchallengeDay23Zoom(res),
    filter: (p) => mapchallengeDay23ForeignFilter(mapchallengeDay23ForeignAt(p?.mapchallengeDay23TasteForeignGroupIdx), res),
    paint: (isDark, p) => {
      const g = mapchallengeDay23ForeignAt(p?.mapchallengeDay23TasteForeignGroupIdx);
      return {
        "circle-color": mapchallengeDay23TermColor(g, isDark),
        "circle-radius": mapchallengeDay23RadiusExpr(p?.mapchallengeDay23TasteForeignScale ?? 1, MAPCHALLENGE_DAY23_GLOW.radiusFactor, g.k),
        "circle-blur": MAPCHALLENGE_DAY23_GLOW.blur,
        "circle-opacity": mapchallengeDay23GlowOpacity(isDark, p?.mapchallengeDay23TasteForeignOpacity ?? 0.85),
      };
    },
  }, {
    suffix: `circle-r${res}`, type: "circle", ...mapchallengeDay23Zoom(res),
    layout: { "circle-sort-key": mapchallengeDay23SortKeyExpr() },
    filter: (p) => mapchallengeDay23ForeignFilter(mapchallengeDay23ForeignAt(p?.mapchallengeDay23TasteForeignGroupIdx), res),
    paint: (isDark, p) => {
      const g = mapchallengeDay23ForeignAt(p?.mapchallengeDay23TasteForeignGroupIdx);
      return {
        "circle-color": mapchallengeDay23TermColor(g, isDark),
        "circle-radius": mapchallengeDay23RadiusExpr(p?.mapchallengeDay23TasteForeignScale ?? 1, 1, g.k),
        "circle-opacity": p?.mapchallengeDay23TasteForeignOpacity ?? 0.85,
      };
    },
  }]),
});
// 第三批（2026-11-23）南韓／英國／日本「店名料理詞」：同圖層 1 的做法，一張國別設定表（MAPCHALLENGE_DAY23_INTL）產三個 config。
// 各國的格網級別與切換縮放不同（南韓 6／7 z9；英日 5／7 z8）；半徑係數依詞與格網級別（k＝大格、kHigh＝小格；家數多的詞縮小）。
for (const country of MAPCHALLENGE_DAY23_INTL) {
  const [low] = country.res;
  const zoomOf = (res: number) => (res === low ? { maxzoom: country.switchZoom } : { minzoom: country.switchZoom });
  const termOf = (p?: Record<string, number>) => mapchallengeDay23IntlTermAt(country, p?.[`${country.key}TermIdx`]);
  const kOf = (p: Record<string, number> | undefined, res: number) => (res === low ? termOf(p).k : termOf(p).kHigh);
  const scaleOf = (p?: Record<string, number>) => p?.[`${country.key}Scale`] ?? 1;
  const opacityOf = (p?: Record<string, number>) => p?.[`${country.key}Opacity`] ?? 0.85;
  OVERLAY_REGISTRY.push({
    id: country.key, sourceUrl: country.url, sourceId: country.sourceId,
    attribution: country.attribution,
    rebuildOnParamChange: country.res.flatMap((res) => [`glow-r${res}`, `circle-r${res}`]), rebuildOnParamKeys: [`${country.key}TermIdx`],
    layers: country.res.flatMap((res): OverlayLayerSpec[] => [{
      suffix: `glow-r${res}`, type: "circle", ...zoomOf(res),
      filter: (p) => mapchallengeDay23TermFilter(termOf(p), res),
      paint: (isDark, p) => ({
        "circle-color": mapchallengeDay23TermColor(termOf(p), isDark),
        "circle-radius": mapchallengeDay23RadiusExpr(scaleOf(p), MAPCHALLENGE_DAY23_GLOW.radiusFactor, kOf(p, res)),
        "circle-blur": MAPCHALLENGE_DAY23_GLOW.blur,
        "circle-opacity": mapchallengeDay23GlowOpacity(isDark, opacityOf(p)),
      }),
    }, {
      suffix: `circle-r${res}`, type: "circle", ...zoomOf(res),
      layout: { "circle-sort-key": mapchallengeDay23SortKeyExpr() },
      filter: (p) => mapchallengeDay23TermFilter(termOf(p), res),
      paint: (isDark, p) => ({
        "circle-color": mapchallengeDay23TermColor(termOf(p), isDark),
        "circle-radius": mapchallengeDay23RadiusExpr(scaleOf(p), 1, kOf(p, res)),
        "circle-opacity": opacityOf(p),
      }),
    }]),
  });
}

// R2（P-1 B／P-2 A）：點圖層的半徑與描邊統一由 pointTiers.ts＋pointSpec.ts 套用，
// 上面各 config 的 circle-radius／circle-stroke-* 字面值對這些圖層已不生效。
// B1 P5b：國家包的 overlay 以 overlaySlot 標記原位置，載入後經同一串包裝插回（slots.ts；陣列物件不變、順序＝z-order 不變）。
slottedList<OverlayConfig>(
  "overlays",
  [...(OVERLAY_REGISTRY as Array<OverlayConfig | CountrySlot>)].flatMap((entry): Array<OverlayConfig | CountrySlot> => (isCountrySlot(entry) ? [entry] : finalizeOverlays([entry]))),
  undefined,
  { into: OVERLAY_REGISTRY, transform: finalizeOverlays },
);

function finalizeOverlays(configs: OverlayConfig[]): OverlayConfig[] {
  return withRepPoints(configs).map(withPointSpec).map(withLineFillSpec).map(withDarkContrast).map(withCategoryFilter);
}

/**
 * V-4 類別篩選（`data/categoryFilters.ts` 規格表）：把類別多選併進該圖層每個子圖層的 filter
 * （原有的 layer／config filter 以 all 併存），並讓這些子圖層在篩選變動時重建（filter 沒有 diff API）。
 */
function withCategoryFilter(config: OverlayConfig): OverlayConfig {
  const entry = CATEGORY_FILTERS[config.id];
  if (!entry) return config;
  const defs = categoryDefs(entry);
  const layers = config.layers.map((layer): OverlayConfig["layers"][number] => {
    if (layer.type === "raster" || layer.skipCategoryFilter) return layer;
    return {
      ...layer,
      filter: (params?: Record<string, number>) => {
        const base = typeof layer.filter === "function" ? layer.filter(params) : (layer.filter ?? config.filter);
        const extra = defs.map((def) => categoryFilterExpr(def, params?.[categoryMaskKey(config.id, def)])).filter((f): f is unknown[] => f !== null);
        const parts = [...(base ? [base] : []), ...extra];
        return (parts.length === 1 ? parts[0] : ["all", ...parts]) as unknown[];
      },
    };
  });
  const rebuild = new Set([...(config.rebuildOnParamChange ?? []), ...layers.filter((l) => l.type !== "raster" && !l.skipCategoryFilter).map((l) => l.suffix)]);
  // 明列 rebuildOnParamKeys 時 overlayManager 只比對清單內的參數（不再比 filter 快照）→ 類別 mask 也要進清單
  const maskKeys = defs.map((def) => categoryMaskKey(config.id, def));
  const rebuildKeys = config.rebuildOnParamKeys?.length ? [...new Set([...config.rebuildOnParamKeys, ...maskKeys])] : config.rebuildOnParamKeys;
  return { ...config, layers, rebuildOnParamChange: [...rebuild], ...(rebuildKeys ? { rebuildOnParamKeys: rebuildKeys } : {}) };
}
