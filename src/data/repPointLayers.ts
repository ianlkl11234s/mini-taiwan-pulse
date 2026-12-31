import { LARGE_LANDSLIDE_SITES_COUNT, LARGE_LANDSLIDE_SITES_POINTS_FILE, LARGE_LANDSLIDE_SITES_POINTS_SOURCE_LAYER, largeLandslideRadiusExpr } from "./largeLandslideSitesTypes";

/**
 * map-layers.md §3.8 V-5（2026-10-31）台灣＋日本面層的「點／面」切換：代表點檔登記表。
 *
 * analytics #271 的 `<原檔名>_points.pmtiles`（每個面一個落在面內的代表點，z4–10，高縮放 overzoom）。
 * 這張表是唯一的真值，下面這些地方都從它派生：
 *   - `layerParamsSpec`：每層加「樣式（點位／面）」選單、≥ 1 萬點加「熱區顏色」、加「大小」滑桿；
 *   - `map/repPointOverlays`：registry 圖層（`family: "registry"`）自動產生第二個 config（同 id、代表點 source）；
 *   - `gisClickRegistry`：代表點 circle 的點擊彈窗沿用面層的 FeatureInfo 類型；
 *   - 日本／農業的 hook 與 factory（`family: "jpHook" | "jpTourism" | "agri"`）、南韓 `useKrDataLayers`（`krData`）讀這張表取檔案與預設。
 *
 * 切換語意（與 `jpAirports`、英國 `gbDisplayModeFromIdx` 一致）：select 的 encode 順序 `[point, polygon]`，
 * 0＝點、1＝面。預設：小而零散的面（墓區、湖泊埤塘、樹穴、保護區類、產業園區…）點，大範圍面（分區、淹水、土壤、作物…）面。
 */
export type RepPointDisplayMode = "point" | "polygon";
export type RepPointFamily = "registry" | "agri" | "jpHook" | "jpTourism" | "jpGeojson" | "krData";

export interface RepPointLayer {
  /** 圖層 key（LayerVisibility） */
  key: string;
  family: RepPointFamily;
  /**
   * GeoJSON 面層（沒有代表點檔）：前端用 `map/interiorPoint.ts` 算保證落在面內的代表點；`file`／`sourceLayer` 留空。
   * registry 家族自動產生 `geojsonTransform: "interior"` 的第二個 config；日本 GeoJSON hook 自己用同一支工具。
   */
  geojson?: boolean;
  /** 代表點檔，相對 `public/`（例 `funeral/cemetery_osm_points.pmtiles`） */
  file: string;
  /** 代表點檔的 tile layer 名（原名 + `_points`；淹水統一 `flood_scenario_points`） */
  sourceLayer: string;
  /** 代表點數（tilestats；≥ 1 萬畫熱區，P-4） */
  count: number;
  /** 預設樣式 */
  def: RepPointDisplayMode;
  /** 沒有點／面切換（只補熱區）：代表點檔不夠高縮放接手時用（土砂警戒） */
  modeless?: boolean;
  /** 代表點檔實際 maxzoom（landslide 只到 z7，其餘 z10） */
  maxzoom?: number;
  /** 熱區強度（z12 值，每拉遠一級減半；每層目視校正）。省略＝依點數估 */
  heatIntensity?: number;
  /**
   * 代表點檔低縮放有抽稀（每降一級約剩 1/N）時，用隨縮放放大的 heatmap-weight 補回密度。
   * 值＝每級倍數 N（例 2.5）；省略＝不補。
   */
  thinned?: number;
  /** registry 家族：面層 config 的 `sourceId`（同 key 有多個 config 時用來指定是哪一個） */
  sourceId?: string;
  /** 透明度滑桿參數名（省略＝`${key}Opacity`） */
  opacityParam?: string;
  /** 代表點 circle 色；省略＝取面層 fill-color（registry）。 */
  color?: unknown;
  /** 代表點 circle 半徑運算式（吃大小滑桿比例）；省略＝固定半徑。依屬性分大小時用（例：最大面積）。 */
  radius?: (scale: number) => unknown;
}

const R = (l: Omit<RepPointLayer, "family">): RepPointLayer => ({ family: "registry", ...l });
const G = (l: { key: string; sourceId: string; count: number; def: RepPointDisplayMode }): RepPointLayer =>
  ({ family: "registry", geojson: true, file: "", sourceLayer: "", ...l });

export const REP_POINT_LAYERS: readonly RepPointLayer[] = [
  // ── 台灣：registry 圖層 ──
  R({ key: "cemeteryOsm", sourceId: "cemetery-osm", file: "funeral/cemetery_osm_points.pmtiles", sourceLayer: "cemetery_osm_points", count: 3229, def: "point" }),
  R({ key: "lakesPondsOsm", sourceId: "lakes-ponds-osm", file: "water_resources/lakes_ponds_osm_points.pmtiles", sourceLayer: "lakes_ponds_osm_points", count: 52314, def: "point" }),
  R({ key: "aquacultureWaterSatellite", sourceId: "aquaculture-water-satellite", file: "fishery/aquaculture_water_satellite_points.pmtiles", sourceLayer: "aquaculture_water_satellite_points", count: 10450, def: "point", heatIntensity: 0.3 }),
  R({ key: "aquacultureWaterSatelliteMoa", sourceId: "aquaculture-water-satellite-moa", file: "fishery/aquaculture_water_satellite_moa_points.pmtiles", sourceLayer: "aquaculture_water_satellite_moa_points", count: 27205, def: "point", heatIntensity: 0.3 }),
  R({ key: "aquacultureWaterUnion", sourceId: "aquaculture-water-satellite-union", file: "fishery/aquaculture_water_sat_union_points.pmtiles", sourceLayer: "aquaculture_water_satellite_union_points", count: 6870, def: "point" }),
  R({ key: "aquacultureIntegrated", sourceId: "aquaculture-integrated", file: "fishery/aquaculture_integrated_points.pmtiles", sourceLayer: "aquaculture_integrated_points", count: 20212, def: "point", heatIntensity: 0.3 }),
  R({ key: "treePitsTaipei", sourceId: "tree-pits-taipei", file: "urban/tree_pits_taipei_points.pmtiles", sourceLayer: "tree_pits_taipei_points", count: 56720, def: "point", heatIntensity: 0.03 }),
  R({ key: "urbanZoningTaipei", sourceId: "urban-zoning-taipei", file: "urban/urban_zoning_taipei_points_20261201.pmtiles", sourceLayer: "urban_zoning_taipei_points", count: 15514, def: "polygon", heatIntensity: 0.12 }),
  R({ key: "urbanZoningNewTaipei", sourceId: "urban-zoning-newtaipei", file: "urban/urban_zoning_newtaipei_points.pmtiles", sourceLayer: "urban_zoning_newtaipei_points", count: 34190, def: "polygon", heatIntensity: 0.06 }),
  R({ key: "nonUrbanZoning", sourceId: "non-urban-zoning", file: "urban/non_urban_zoning_points.pmtiles", sourceLayer: "non_urban_zoning_points", count: 68220, def: "polygon" }),
  R({ key: "ecoNetworkZones", sourceId: "eco-network-zones", file: "agriculture/eco_network_zones_points.pmtiles", sourceLayer: "eco_network_zones_points", count: 12, def: "polygon" }),
  R({ key: "forestCompartments", sourceId: "forest-compartments", file: "forestry/national_forest_compartments_points.pmtiles", sourceLayer: "national_forest_compartments_points", count: 3700, def: "polygon" }),
  R({ key: "forestReserve", sourceId: "forest-reserve", file: "forestry/forest_reserve_points.pmtiles", sourceLayer: "forest_reserve_points", count: 522, def: "point" }),
  R({ key: "eduCampusPolygon", sourceId: "edu-campus", file: "education/campus_polygon_points.pmtiles", sourceLayer: "campus_polygon_points", count: 4336, def: "point" }),
  R({ key: "nationalParks", sourceId: "national-parks", file: "public_life/national_parks_points.pmtiles", sourceLayer: "national_parks_points", count: 10, def: "polygon" }),
  R({ key: "agriRuralCommunityVillages", sourceId: "agri-rural-community-villages", file: "indigenous_rural/rural_community_villages_points.pmtiles", sourceLayer: "rural_community_villages_points", count: 4208, def: "point" }),
  R({ key: "coastalAreaExtents", sourceId: "coastal-area-extents", file: "marine/coastal_area_extents_points.pmtiles", sourceLayer: "coastal_area_extents_points", count: 343, def: "polygon" }),
  R({ key: "industrialParkBoundaries", sourceId: "industrial-zone-park-boundaries", file: "industrial_zone/industrial_park_boundaries_20260818_points.pmtiles", sourceLayer: "industrial_park_boundaries_points", count: 215, def: "point" }),
  R({ key: "industrialParkComparison", sourceId: "business-registry-industrial-park-comparison", file: "business_registry/industrial_park_comparison_20260818_points.pmtiles", sourceLayer: "industrial_park_comparison_points", count: 215, def: "point" }),
  // 第三輪（I 軌）：崩塌地、魚塭小而零散預設點；河川面、橋梁輪廓預設面（拉遠時代表點／熱區補位）
  R({ key: "landslideAnnual", sourceId: "landslide-annual", file: "hazards/landslide_annual_swcb_20261006_points.pmtiles", sourceLayer: "landslide_annual_points", count: 143_511, def: "point", thinned: 2, heatIntensity: 0.2 }),
  // 2025（114 年）獨立單年檔的代表點（同 key 第二筆：單年 42,322 點，各縮放都逐點完整、沒有抽稀，所以不設 thinned；年份 select 切換可見）
  R({ key: "landslideAnnual", sourceId: "landslide-annual-2025", file: "hazards/landslide_annual_swcb_2025_20261120_points.pmtiles", sourceLayer: "landslide_annual_points", count: 42_322, def: "point", heatIntensity: 0.4 }),
  R({ key: "aquaculturePonds", sourceId: "aquaculture-ponds", file: "fishery/aquaculture_ponds_osm_points.pmtiles", sourceLayer: "aquaculture_ponds_osm_points", count: 15_241, def: "point", heatIntensity: 0.3 }),
  R({ key: "waterRivers", sourceId: "water-river-polygons", file: "geo/water_river_polygons_points.pmtiles", sourceLayer: "river_polygons_points", count: 13_262, def: "polygon", heatIntensity: 0.3, opacityParam: "waterRiverOpacity" }),
  R({ key: "osmBridgeFootprints", sourceId: "osm-bridge-footprints", file: "network_structures/osm_bridge_footprints_20260906_v2_points.pmtiles", sourceLayer: "osm_bridge_footprints_points", count: 1_505, def: "polygon" }),
  // 淹水：10 情境一個情境一支（切情境換 source，同 `sourceUrlByParam`），tile layer 統一 flood_scenario_points
  R({ key: "waterFloodExtreme", sourceId: "water-flood-extreme", file: "geo/water_flood_650mm_24hr_points.pmtiles", sourceLayer: "flood_scenario_points", count: 2356, def: "polygon", opacityParam: "waterFloodOpacity" }),
  // G53 批 1（2026-11-09）：特定水土保持區 66 區，小而零散 → 預設點
  R({ key: "swcSpecialZones", sourceId: "swc-special-zones", file: "urban/swc_special_zones_115_points.pmtiles", sourceLayer: "swc_special_zones_points", count: 66, def: "point" }),
  // 台灣圖層補洞第一批（2026-12-23）：500 公尺網格與地質遺跡範圍都很小 → 預設點；陳情熱區檔內 14 期共 11,586 格，一次只顯示一期（最多 1,455 格），不畫熱區
  R({ key: "solarDetected", sourceId: "solar-detected", file: "energy/solar_detected_3c_20261231b_points.pmtiles", sourceLayer: "solar_detected_points", count: 1239, def: "polygon", maxzoom: 12 }),
  R({ key: "pollutionPetitionHotspots", sourceId: "pollution-petition-hotspots", file: "environment/pollution_petition_hotspots_20261223_points.pmtiles", sourceLayer: "pollution_petition_hotspots_points", count: 1455, def: "point", maxzoom: 12 }),
  R({ key: "geologicalHeritageZones", sourceId: "geological-heritage-zones", file: "geo/geological_heritage_zones_20261223_points.pmtiles", sourceLayer: "geological_heritage_zones_points", count: 21, def: "point", maxzoom: 12 }),
  // G53 批 2／3（2026-11-10）：污染管制區多為單筆地號小面 → 預設點；代表點檔 z4–12
  R({ key: "pollutionControlZones", sourceId: "pollution-control-zones", file: "environment/pollution_control_zones_202611_points.pmtiles", sourceLayer: "pollution_control_zones_points", count: 7803, def: "point", maxzoom: 12 }),
  // 大型崩塌地點（2026-12-11）：919 處，預設「面」＝縮小看代表點（依最大面積分四級大小）、z10 起換範圍多邊形
  R({ key: "largeLandslideSites", sourceId: "large-landslide-sites", file: LARGE_LANDSLIDE_SITES_POINTS_FILE, sourceLayer: LARGE_LANDSLIDE_SITES_POINTS_SOURCE_LAYER, count: LARGE_LANDSLIDE_SITES_COUNT, def: "polygon", maxzoom: 12, radius: largeLandslideRadiusExpr }),
  // G53 批 2／3（2026-11-10）：事件型崩塌 4.4 萬小面 → 預設點、拉遠熱區；代表點檔 z4–12 未抽稀
  // 衛星植被擾動（實驗，2026-12-09）：48 萬事件面多為小塊 → 預設點、拉遠熱區；代表點檔 z4–12；年份等篩選沿用面子圖層 filter
  R({ key: "operaDistEvents", sourceId: "opera-dist-events", file: "hazards/opera_dist_veg_events_tw_2023_2025_points.pmtiles", sourceLayer: "opera_dist_events_points", count: 483_137, def: "point", maxzoom: 12, heatIntensity: 0.3 }),
  R({ key: "landslideEventCatalog", sourceId: "landslide-event-catalog", file: "hazards/landslide_event_catalog_093_114_points.pmtiles", sourceLayer: "landslide_event_catalog_points", count: 43_779, def: "point", maxzoom: 12, heatIntensity: 1.5 }),
  // 台灣圖層延伸 B3（2026-11-20）：一級生態檢核區面積合計約台灣陸域六成 → 拉遠代表點、面 z8 起；預設面
  R({ key: "swcEcoCheckZones", sourceId: "swc-eco-check-zones", file: "hazards/swc_eco_check_zones_159097_points.pmtiles", sourceLayer: "swc_eco_check_zones_points", count: 2_173, def: "polygon" }),
  // 菸害空間（2026-12-01）：點檔 7,093 點（北市面取代表點、線取中點＋縣市候選），預設點；面檔只有臺北市
  R({ key: "smokeFreePlaces", sourceId: "smoke-free-places", file: "harm_reduction/smoke_free_places_points_20261204.pmtiles", sourceLayer: "smoke_free_places", count: 7_093, def: "point", maxzoom: 14 }),
  // ── 台灣：GeoJSON registry 圖層（前端算代表點；小而零散／保護區類預設點，大範圍面預設面） ──
  G({ key: "importantWetlands", sourceId: "important-wetlands", count: 89, def: "point" }),
  G({ key: "importantWetlandZones", sourceId: "important-wetland-zones", count: 578, def: "polygon" }),
  G({ key: "water1944Taipei", sourceId: "water-1944-taipei", count: 830, def: "polygon" }),
  G({ key: "cemeteryZoning", sourceId: "cemetery-zoning", count: 114, def: "point" }),
  G({ key: "waterRecreationRestrictedAreas", sourceId: "water-recreation-restricted-areas", count: 33, def: "point" }),
  G({ key: "tourHotSpringZones", sourceId: "tour-hot-spring-zones", count: 16, def: "point" }),
  G({ key: "forestRecreation", sourceId: "forest-recreation", count: 23, def: "point" }),
  G({ key: "landslideDodAreas", sourceId: "landslide-dod-areas", count: 322, def: "point" }),
  G({ key: "landslideDodImpact", sourceId: "landslide-dod-impact", count: 322, def: "point" }),
  G({ key: "freewayEcoSensitive", sourceId: "freeway-eco-sensitive", count: 200, def: "point" }),
  G({ key: "taipeiWaterloggingHistory", sourceId: "taipei-waterlogging-history", count: 739, def: "point" }),
  G({ key: "natureReserves", sourceId: "nature-reserves", count: 24, def: "point" }),
  G({ key: "wildlifeProtectedAreas", sourceId: "wildlife-protected-areas", count: 32, def: "point" }),
  G({ key: "marineWildlifeAreas", sourceId: "marine-wildlife-areas", count: 6, def: "point" }),
  G({ key: "setNetFishingAreas", sourceId: "set-net-fishing-areas", count: 65, def: "point" }),
  G({ key: "exclusiveFisheryRightAreas", sourceId: "exclusive-fishery-right-areas", count: 19, def: "point" }),
  G({ key: "seawallZones", sourceId: "seawall-zones", count: 239, def: "point" }),
  G({ key: "aquacultureCageNet", sourceId: "aquaculture-cage-net", count: 42, def: "point" }),
  G({ key: "serviceAreaPolygon", sourceId: "service-area-polygon", count: 19, def: "point" }),
  G({ key: "firingNoticeAreas", sourceId: "firing-notice-areas", count: 187, def: "polygon" }),
  G({ key: "tourScenicAreas", sourceId: "tour-scenic-areas", count: 12, def: "polygon" }),
  G({ key: "indigenousRegions", sourceId: "indigenous-regions", count: 55, def: "polygon" }),
  G({ key: "indigenousLanguageDialects", sourceId: "indigenous-language-dialects", count: 59, def: "polygon" }),
  G({ key: "hakkaCulturalZones", sourceId: "hakka-cultural-zones", count: 70, def: "polygon" }),
  G({ key: "wraCentralDrainage", sourceId: "wra-central-drainage", count: 33, def: "polygon" }),
  G({ key: "drinkingWaterProtectionZones", sourceId: "drinking-water-protection-zones", count: 134, def: "polygon" }),
  G({ key: "waterProtectionZones", sourceId: "water-protection-zones", count: 128, def: "polygon" }),
  G({ key: "aquacultureZone", sourceId: "aquaculture-zone", count: 62, def: "polygon" }),
  // ── 台灣：農業（agricultureLayerFactory 自建 source，由 factory 讀本表） ──
  { key: "agriCropSuitability", family: "agri", file: "agriculture/crop_suitability_132_points.pmtiles", sourceLayer: "crop_suitability_points", count: 833_086, def: "polygon", heatIntensity: 0.06 },
  { key: "agriculture", family: "agri", file: "agriculture/ftw_fields_2025_points.pmtiles", sourceLayer: "fields_points", count: 386_829, def: "polygon" },
  { key: "agriLeisureFarmZones", family: "agri", file: "agriculture/leisure_farm_zones_2025_points.pmtiles", sourceLayer: "leisure_farm_zones_points", count: 109, def: "point" },
  { key: "agriRuralRegen", family: "agri", file: "agriculture/rural_regen_communities_2025_points.pmtiles", sourceLayer: "rural_regen_communities_points", count: 1109, def: "point" },
  { key: "agriSoil", family: "agri", file: "agriculture/soil_map_national_points.pmtiles", sourceLayer: "soil_points", count: 57_646, def: "polygon", heatIntensity: 0.04 },
  // ── 日本：自建 hook ──
  { key: "jpInlandFloodAreas", family: "jpHook", file: "jp_inland_flood_areas_points.pmtiles", sourceLayer: "jp_inland_flood_areas_points", count: 202_357, def: "polygon", heatIntensity: 0.012 },
  // 土砂警戒：代表點檔只有 z4–7（z8 起由面接手），點模式在 z8 起仍畫面
  { key: "jpLandslideWarningAreas", family: "jpHook", file: "jp_landslide_warning_areas_points.pmtiles", sourceLayer: "jp_landslide_warning_areas_points", count: 1_793_171, def: "polygon", maxzoom: 7, modeless: true },
  { key: "jpNationalForests", family: "jpHook", file: "jp_national_forests_points.pmtiles", sourceLayer: "jp_national_forests_points", count: 116_747, def: "polygon", heatIntensity: 0.25 },
  { key: "jpZoningUseDistricts", family: "jpHook", file: "jp_zoning_use_districts_points.pmtiles", sourceLayer: "jp_zoning_use_districts_points", count: 102_244, def: "polygon" },
  // ── 日本：GeoJSON 面（觀光 loader／水 loader 自建，前端算代表點） ──
  { key: "jpWaterLakes", family: "jpGeojson", geojson: true, file: "", sourceLayer: "", count: 556, def: "point" },
  { key: "jpWorldNaturalHeritageHistorical", family: "jpGeojson", geojson: true, file: "", sourceLayer: "", count: 5, def: "polygon" },
  // ── 日本：觀光 loader（三組 × 3 個 key 共用一支檔，以 filter_layer_id 分層；EBSA 單層） ──
  { key: "jpNaturalParksNational", family: "jpTourism", file: "jp_natural_parks_ksj_2010_points.pmtiles", sourceLayer: "jp_natural_parks_ksj_2010_points", count: 1920, def: "polygon" },
  { key: "jpNaturalParksQuasiNational", family: "jpTourism", file: "jp_natural_parks_ksj_2010_points.pmtiles", sourceLayer: "jp_natural_parks_ksj_2010_points", count: 1920, def: "polygon" },
  { key: "jpNaturalParksPrefectural", family: "jpTourism", file: "jp_natural_parks_ksj_2010_points.pmtiles", sourceLayer: "jp_natural_parks_ksj_2010_points", count: 1920, def: "polygon" },
  { key: "jpNatureConservationArea", family: "jpTourism", file: "jp_nature_conservation_ksj_2015_points.pmtiles", sourceLayer: "jp_nature_conservation_ksj_2015_points", count: 1054, def: "point" },
  { key: "jpNatureConservationSpecialDistrict", family: "jpTourism", file: "jp_nature_conservation_ksj_2015_points.pmtiles", sourceLayer: "jp_nature_conservation_ksj_2015_points", count: 1054, def: "point" },
  { key: "jpPrimitiveNatureEnvironmentArea", family: "jpTourism", file: "jp_nature_conservation_ksj_2015_points.pmtiles", sourceLayer: "jp_nature_conservation_ksj_2015_points", count: 1054, def: "point" },
  { key: "jpWildlifeProtectionNational", family: "jpTourism", file: "jp_wildlife_protection_moe_202504_points.pmtiles", sourceLayer: "jp_wildlife_protection_moe_202504_points", count: 347, def: "point" },
  { key: "jpWildlifeSpecialProtectionDesignatedArea", family: "jpTourism", file: "jp_wildlife_protection_moe_202504_points.pmtiles", sourceLayer: "jp_wildlife_protection_moe_202504_points", count: 347, def: "point" },
  { key: "jpWildlifeSpecialProtectionDistrict", family: "jpTourism", file: "jp_wildlife_protection_moe_202504_points.pmtiles", sourceLayer: "jp_wildlife_protection_moe_202504_points", count: 347, def: "point" },
  // 日本第二輪（2026-11-06）registry 面層：自然公園／国立公園預設面（大範圍），鳥獣保護区小而零散預設點
  R({ key: "jpNaturalParkAreas2015", sourceId: "jp-natural-park-areas-2015", file: "world/jp_natural_park_areas_ksj_2015_points.pmtiles", sourceLayer: "jp_natural_park_areas_ksj_2015_points", count: 19_193, def: "polygon", heatIntensity: 0.3 }),
  R({ key: "jpNationalParksMoe", sourceId: "jp-national-parks-moe", file: "world/jp_national_parks_moe_r7_points.pmtiles", sourceLayer: "jp_national_parks_moe_r7_points", count: 15_293, def: "polygon", heatIntensity: 0.3 }),
  R({ key: "jpWildlifeProtectionMoe", sourceId: "jp-wildlife-protection-moe", file: "world/jp_wildlife_protection_areas_moe_r7_points.pmtiles", sourceLayer: "jp_wildlife_protection_areas_moe_r7_points", count: 347, def: "point" }),
  { key: "jpMarineEbsaCoastal", family: "jpTourism", file: "jp_marine_ebsa_moe_coastal_20150101_points.pmtiles", sourceLayer: "jp_marine_ebsa_coastal_points", count: 270, def: "point" },
  // ── 南韓：useKrDataLayers 規格驅動層（circle id＝`${kebab(key)}-point-circle`，面＝規格 layerId） ──
  { key: "krCemeteriesOsm", family: "krData", file: "kr_cemeteries_osm_points.pmtiles", sourceLayer: "kr_cemeteries_osm_points", count: 16_842, def: "point", maxzoom: 14, heatIntensity: 0.05 },
  // 第 7 波：小學通學區鋪滿國土（大範圍面）→ 預設面
  // 第 9 波：產業園區小而零散 → 預設點
  { key: "krIndustrialComplexes", family: "krData", file: "kr_industrial_complexes_points.pmtiles", sourceLayer: "kr_industrial_complexes_points", count: 1_372, def: "point", maxzoom: 14 },
  { key: "krSchoolDistricts", family: "krData", file: "kr_school_districts_points.pmtiles", sourceLayer: "kr_school_districts_points", count: 7_132, def: "polygon", maxzoom: 14 },
  // 愛爾蘭第 1 波：公園（同一支 useKrDataLayer；Dublin City／South Dublin 官方＋其餘 OSM）
  { key: "ieParks", family: "krData", file: "ie_parks_points.pmtiles", sourceLayer: "ie_parks_points", count: 3221, def: "point", maxzoom: 14 },
  // 愛爾蘭第 2 波：國有登記土地 folio（小而零散，預設點；7.5 萬點 → 拉遠熱區；代表點檔 z4–9 未抽稀、只帶 owner_group）
  // 愛爾蘭第 3b 波：受保護海域（保護區類，預設點；點檔另含自然保留區、避難所、拉姆薩這些原本就只有點的站點）
  { key: "ieProtectedMarineSites", family: "krData", file: "ie_protected_marine_sites_points.pmtiles", sourceLayer: "ie_protected_marine_sites_points", count: 290, def: "point", maxzoom: 14 },
  { key: "ieStateAssets", family: "krData", file: "ie_state_assets_points.pmtiles", sourceLayer: "ie_state_assets_points", count: 75443, def: "point", maxzoom: 14, thinned: 1, heatIntensity: 1.5 },
  // 愛爾蘭第 5 波：國家公園（大範圍，預設面）、指定保護區與崩塌範圍（小而零散，預設點）
  { key: "ieNationalParks", family: "krData", file: "ie_national_parks_points.pmtiles", sourceLayer: "ie_national_parks_points", count: 6, def: "polygon", maxzoom: 14 },
  { key: "ieProtectedSites", family: "krData", file: "ie_protected_sites_points.pmtiles", sourceLayer: "ie_protected_sites_points", count: 806, def: "point", maxzoom: 14 },
  { key: "ieLandslideExtents", family: "krData", file: "ie_landslide_extents_points.pmtiles", sourceLayer: "ie_landslide_extents_points", count: 2274, def: "point", maxzoom: 14 },
  // 愛爾蘭第 10 波：持照養殖場（多為數公頃的小面，預設點）
  { key: "ieAquaculture", family: "krData", file: "ie_aquaculture_points.pmtiles", sourceLayer: "ie_aquaculture_points", count: 1067, def: "point", maxzoom: 14 },
  // 愛爾蘭第 9 波：土地使用分區鋪滿城鎮（預設面；8.7 萬點 → 拉遠熱區，代表點檔 z4–9 未抽稀、只帶 category）、廢棄物許可設施（小而零散，預設點）
  { key: "ieZoning", family: "krData", file: "ie_zoning_points.pmtiles", sourceLayer: "ie_zoning_points", count: 86678, def: "polygon", maxzoom: 14, thinned: 1, heatIntensity: 1 },
  { key: "ieWasteFacilities", family: "krData", file: "ie_waste_facilities_points.pmtiles", sourceLayer: "ie_waste_facilities_points", count: 292, def: "point", maxzoom: 14 },
  // 愛爾蘭第 11 波：pNHA、郡議會淹水分區、泥炭開採沼地（多為小面，預設點）
  { key: "ieProposedNha", family: "krData", file: "ie_proposed_nha_points.pmtiles", sourceLayer: "ie_proposed_nha_points", count: 1180, def: "point", maxzoom: 14 },
  { key: "ieFloodZones", family: "krData", file: "ie_flood_zones_points.pmtiles", sourceLayer: "ie_flood_zones_points", count: 4287, def: "point", maxzoom: 14 },
  { key: "iePeatExtractionBogs", family: "krData", file: "ie_peat_extraction_bogs_points.pmtiles", sourceLayer: "ie_peat_extraction_bogs_points", count: 162, def: "point", maxzoom: 14 },
];

const BY_KEY = new Map(REP_POINT_LAYERS.map((l) => [l.key, l]));

export const repPointLayer = (key: string): RepPointLayer | undefined => BY_KEY.get(key);

/** 熱區（P-4）：≥ 1 萬點的代表點才畫熱區 */
export const repPointDense = (l: Pick<RepPointLayer, "count">) => l.count >= 10_000;

/** select 的 encode 順序是 [point, polygon]：0＝點、1＝面 */
export function repPointModeFromIdx(idx: number | undefined, fallback: RepPointDisplayMode): RepPointDisplayMode {
  return idx === 0 ? "point" : idx === 1 ? "polygon" : fallback;
}

/** 代表點檔 public 路徑（`./` 起頭，registry sourceUrl 用） */
export const repPointUrl = (l: Pick<RepPointLayer, "file">) => `./${l.file}`;

/**
 * 熱區預設強度：z12 值、每拉遠一級減半，估法＝點數愈多愈小。真值逐層目視校正後寫在 `heatIntensity`。
 */
export function repPointHeatIntensity(l: RepPointLayer): number {
  if (l.heatIntensity != null) return l.heatIntensity;
  return Math.max(0.02, Math.min(5, 12_000 / l.count));
}

/** 低縮放抽稀補償（與英國 `GB_THINNED_POINTS_WEIGHT` 同形）。注意 exponential interpolate 實際是 (n^6+1)−n^(z−4)，z9–10 之間才驟降到 1，不是每級 ÷n。 */
export function repPointThinnedWeight(n: number): unknown[] {
  return ["interpolate", ["exponential", n], ["zoom"], 4, n ** 6, 10, 1];
}
