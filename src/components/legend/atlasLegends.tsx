// atlas 批次 2026-10 的 26 層圖例（legendKit；色票與地圖 paint 同源，皆 import atlasLayerTypes）。
import { layerSourceCovered } from "../../data/layerSourceInfo";
import type { ReactNode } from "react";
import { LegendNote, LegendRow, LegendTitle, SwatchDot, SwatchHatch, SwatchLine, SwatchSquare, useLegendTheme } from "./legendKit";
import { DenseHeatmapLegendRow } from "./legendShared";
import {
  ANIMAL_STATUS_OPTIONS, ATLAS_FLAG_COLOR, ATLAS_LAYER_COLORS, ATLAS_LANDSLIDE_SENSITIVE_DARK, ATLAS_SLOPELAND_DARK, ATLAS_NOTES, ATLAS_OTHER_COLOR, BEACH_LEVEL_OPTIONS, DREDGING_STATUS_OPTIONS,
  ECOLOGY_SPECIES_STEPS, ECO_SENSITIVE_LEVEL_OPTIONS, EMERGENCY_BAY_OPTIONS, FLOOD_INFO_SOURCE_OPTIONS, FREEWAY_SIGN_GROUP_OPTIONS,
  GATE_KIND_OPTIONS, INTERCHANGE_TYPE_OPTIONS, ISOLATION_CAUSE_OPTIONS, MICROPLASTIC_STEPS, MONITOR_SERIES_OPTIONS, PLACE_CATEGORY_OPTIONS,
  POLLUTION_LEVEL_OPTIONS, ROAD_SIGN_SERIES_OPTIONS, RURAL_COMMUNITY_OPTIONS, STRUCTURE_CATEGORY_OPTIONS, SWCB_PHOTO_CATEGORY_OPTIONS,
  TRIANGULATION_GRADE_OPTIONS, TRIBE_LEGEND_OPTIONS, COASTAL_AREA_TYPE_OPTIONS, MARINE_WILDLIFE_AREA_OPTIONS, MARINE_PROTECTION_ORGS,
  EXCLUSIVE_FISHERY_STATUS_OPTIONS, SOLAR_DETECTED_TYPE_OPTIONS, RENEWABLE_PERMIT_CLASS_OPTIONS, OCCUPATIONAL_ACCIDENT_TYPE_OPTIONS, WETLAND_LEVEL_OPTIONS, WETLAND_ZONE_OPTIONS, WATER_1944_STATUS_OPTIONS, HISTORY_ORGS,
  WATER_RECREATION_KIND_OPTIONS, BATTERY_SWAP_OPERATOR_OPTIONS, G37_ORGS, TRIBE_NOT_APPROVED_COLOR, TURTLE_SPECIES_OPTIONS,
  CULTURE_COIN_CATEGORY_OPTIONS, CULTURE_COIN_ORGS, CULTURAL_HEALTH_KIND_OPTIONS,
  TWC_OFFICE_TYPE_OPTIONS, TWC_FACILITY_TYPE_OPTIONS, STATE_TENDER_KIND_OPTIONS, STATE_ASSET_ORGS,
  ATM_INSTITUTION_OPTIONS, BRANCH_CATEGORY_OPTIONS, FINANCE_ACCESS_ORGS, SECURITIES_TYPE_OPTIONS, INSURANCE_TYPE_OPTIONS,
  DIALECT_LEGEND_OPTIONS, HAKKA_ACCENT_OPTIONS, TOUR_SERVICE_SITE_OPTIONS, VISITOR_STEPS, G35_ORGS,
  FREEWAY_SPECIAL_KIND_OPTIONS, FREEWAY_ROADSIDE_KIND_OPTIONS, FREEWAY_ROADKILL_GROUP_OPTIONS, FREEWAY_ECO_FACILITY_OPTIONS, FREEWAY_FAUNA_GROUP_OPTIONS, FREEWAY_ROADKILL_PERIOD_OPTIONS,
  AIR_QUALITY_ZONES_OPTIONS, NATIONAL_PARK_HAZARD_SPOTS_OPTIONS, PUBLIC_ARTWORKS_OPTIONS, COOLING_SPOTS_OPTIONS, PETITION_COUNT_STEPS, PETITION_PERIOD_OPTIONS, AIR_CONTROL_CLASS_OPTIONS, AIR_CONTROL_POLLUTANT_OPTIONS,
  VOLCANO_HAZARD_POTENTIAL_OPTIONS, NATIONAL_PARK_ZONING_OPTIONS, FEEDER_HOSTING_CAPACITY_OPTIONS, TRAFFIC_SIGNALS_MULTI_CITY_OPTIONS, COAST_OIL_SENSITIVITY_OPTIONS, IRRIGATION_WATER_QUALITY_OPTIONS, DROUGHT_WELLS_OPTIONS, EAST_SCREENLINE_TRAFFIC_OPTIONS, DISUSED_RAILWAYS_OPTIONS, RAIL_STRUCTURE_OPTIONS, STATION_EXIT_OPTIONS, RAIL_YARD_OPTIONS, RAIL_POINT_OPTIONS, PORT_STRUCTURE_OPTIONS, FISHING_PORT_AREA_OPTIONS, WHARF_OPTIONS, NAV_AID_OPTIONS, FERRY_ROUTE_OPTIONS, AIRFIELD_OPTIONS, HELIPAD_OPTIONS, AIRPORT_POINT_OPTIONS, SIDEWALK_OPTIONS, CROSSING_OPTIONS, CROSSWALK_TPE_OPTIONS, FOOTBRIDGE_OPTIONS, CURB_RAMP_OPTIONS, HIGHWAY_BRIDGE_OPTIONS, CITY_DEVICE_OPTIONS, BUS_TERMINAL_OPTIONS, BUS_LANE_OPTIONS, ROPEWAY_OPTIONS, RAMP_DENSITY_OPTIONS, TUNNEL_KIND_OPTIONS, TUNNEL_VENT_OPTIONS, INDIGENOUS_TRADITIONAL_TERRITORY_OPTIONS, TERRITORY_SHOW_OPTIONS, TERRITORY_STATUS, VOLCANO_SCENARIO_OPTIONS,
  MAILBOX_SERVICE_OPTIONS, BROADCAST_KIND_OPTIONS, WRA_CCTV_KIND_OPTIONS, TRA_CROSSING_TYPE_OPTIONS, IOCEAN_GROUP_OPTIONS, FISHING_TYPE_OPTIONS, FIREWORKS_KIND_OPTIONS, ALISHAN_RAIL_KIND_OPTIONS, MOUNTAIN_MOBILE_GROUP_OPTIONS, ECO_HOTEL_LEVEL_OPTIONS, NAMR_BUOY_KIND_OPTIONS, AIRPORT_SURFACE_OPTIONS, NP_PARK_OPTIONS, ITAIWAN_VENUE_OPTIONS, SMOKE_FREE_VENUE_OPTIONS, SMOKING_AREA_KIND_OPTIONS, EMPLOYMENT_SITE_KIND_OPTIONS, TAX_GROUP_OPTIONS, HAKKA_SCHOOL_KIND_OPTIONS, SAND_GRAVEL_REG_OPTIONS, WELFARE_POINT_KIND_OPTIONS, EV_MOTO_KIND_OPTIONS, STREETLIGHT_LED_OPTIONS, STREETLIGHT_LED_UNKNOWN_COLOR, STREETLIGHT_GRID_STEPS, VIO_KIND_OPTIONS, VIO_ZONE_PALETTE, VEG_DATASET_OPTIONS, VEG_CLASS_OPTIONS, FOREST_TYPE_OPTIONS, TEDS_VIEW_OPTIONS, TEDS_POLLUTANT_OPTIONS, TEDS_DENSITY_STEPS,
  POLLUTION_ZONE_GROUP_OPTIONS, POLLUTION_ZONE_RELEASED_COLOR, LANDSLIDE_EVENT_TYPE_OPTIONS,
  G53_ORGS,
  DEBRIS_RISK_OPTIONS,
  LAND_CHANGE_CLASS_OPTIONS,
  SWC_ZONE_TYPE_OPTIONS,
  type AtlasLayerKey,
} from "../../data/atlasLayerTypes";
import { LAYER_MANIFEST, type LayerName } from "../../data/layerManifest";
import { CUMULATIVE_STEPS, RATE_STEPS, STATION_TYPE_OPTIONS } from "../../data/landSubsidenceTypes";
import { useLocale } from "../../state/localeStore";
import { gridRampFor, useGridPaletteSignature } from "../../state/layerPalette";
import { enumLabel } from "../../i18n/dataText";
import { localizeLayerName } from "../../i18n/layerText";
import { oneOfParam, paramStr, useLayerParams } from "../../layers/layerParamsAccess";
import type { StaticMessageKey } from "../../i18n/keys";

type Swatch = "dot" | "square" | "line";
/** 色塊列：`label` 是中文正本（有 `domain` 時以 `value` 查 enums.atlas.json 翻譯）；`labelKey` 是不屬於類別表的專用字。 */
type Row = { color: string; label?: string; /** 這一列自己的色票形狀（預設跟 AtlasLegend 的 kind） */ swatch?: Swatch; /** 缺值斜線（未涵蓋縣市） */ hatch?: boolean; value?: string; labelKey?: StaticMessageKey; /** 空心圈（文化健康站：只到鄉鎮中心） */ ring?: boolean; /** 空心圓，外框不透明（推定位置） */ hollow?: boolean };

function swatchOf(kind: Swatch, color: string): ReactNode {
  if (kind === "square") return <SwatchSquare color={color} />;
  if (kind === "line") return <SwatchLine color={color} width={3} />;
  return <SwatchDot color={color} />;
}

/** 來源機關（中文正本；英日文在 enums.atlas.json 的 enum.atlasOrg.*） */
export const ATLAS_ORGS = {
  cip: "原住民族委員會", swcb: "農業部農村發展及水土保持署", thb: "交通部公路局", freeway: "交通部高速公路局",
  ncdr: "國家災害防救科技中心", taipeiHydraulic: "臺北市政府工務局水利工程處", marn: "海洋委員會海洋保育署 MARN",
  oca: "海洋委員會海洋保育署", moenv: "環境部", oac: "海洋委員會", namr: "國家海洋研究院",
  landAdmin: "內政部地政司", nlsc: "內政部國土測繪中心", trtc: "臺北大眾捷運公司", tymc: "桃園捷運公司", railwayBureau: "交通部鐵道局", nasc: "內政部空中勤務總隊", footbridgeSources: "臺北市、臺南市、新竹市政府、OpenStreetMap 貢獻者", helipadSources: "內政部空中勤務總隊、交通部民用航空局、臺北市政府消防局、玉山國家公園管理處、OpenStreetMap 貢獻者", deviceCities: "臺北市、桃園市、臺中市、臺南市、基隆市政府", taipeiMarkings: "臺北市政府", rampCities: "臺北市政府、臺中市政府", mpb: "交通部航港局", wra: "經濟部水利署",
  ...HISTORY_ORGS,
  ...MARINE_PROTECTION_ORGS,
  ...G37_ORGS,
  ...CULTURE_COIN_ORGS,
  ...STATE_ASSET_ORGS,
  ...FINANCE_ACCESS_ORGS,
  ...G35_ORGS,
  ...G53_ORGS,
} as const;
type Source = { org: keyof typeof ATLAS_ORGS; ids?: readonly string[]; etc?: boolean };
const src = (org: Source["org"], ids?: readonly string[], etc = false): Source => ({ org, ids, etc });

/** 一張 atlas 圖例：標題＋色塊列＋說明（ATLAS_NOTES）＋來源。標題預設借圖層名，標題與圖層名不同的才傳 `title`。 */
function AtlasLegend({ layer, en, rows, kind = "dot", source, domain, title, license, dense = false, subtitle }: {
  layer: AtlasLayerKey; en: string; rows: readonly Row[]; kind?: Swatch; source: Source; domain?: string; title?: StaticMessageKey;
  /** 標題下的一行說明（例：目前選的顯示模式與單位） */
  subtitle?: string;
  /** 非 OGDL 的授權說明（例：定置漁業權區＝漁業署網站著作權聲明）；未給時沿用 OGDL 模板。 */
  license?: StaticMessageKey;
  /** ≥ 1 萬點：低縮放畫密度熱區（P-4），圖例補色階列 */
  dense?: boolean;
}) {
  const i18n = useLocale();
  const name = (LAYER_MANIFEST as Record<string, { name?: LayerName }>)[layer]?.name;
  const heading = title ? i18n.t(title) : name ? localizeLayerName(layer, name, i18n).primary : layer;
  const org = enumLabel("atlasOrg", source.org, ATLAS_ORGS[source.org], i18n);
  const sourceText = source.ids
    ? i18n.t(source.etc ? "legend.atlas.sourceIdsEtc" : "legend.atlas.sourceIds", { org, ids: source.ids.join(i18n.t("legend.atlas.idSeparator")) })
    : org;
  const note = enumLabel("atlasNote", layer, ATLAS_NOTES[layer], i18n);
  const labelOf = (row: Row) => row.labelKey ? i18n.t(row.labelKey) : domain && row.value != null ? enumLabel(domain, row.value, row.label ?? "", i18n) : row.label;
  return <div>
    <LegendTitle zh={heading} en={en} />
    {subtitle ? <LegendNote>{subtitle}</LegendNote> : null}
    {rows.map((row, index) => <LegendRow key={`${index}-${row.value ?? row.label ?? row.labelKey}`} swatch={row.hatch ? <SwatchHatch kind="missing" /> : row.ring ? <SwatchDot color={row.color} opacity={0.15} stroke={row.color} strokeWidth={2} /> : row.hollow ? <SwatchDot color="transparent" opacity={1} stroke={row.color} strokeWidth={2} /> : swatchOf(row.swatch ?? kind, row.color)}>{labelOf(row)}</LegendRow>)}
    {dense && <DenseHeatmapLegendRow layers={[layer]} />}
    {/* 來源與授權（含特殊授權）已在圖層「說明・來源」（layerSourceInfo）的，圖例只留說明 */}
    {layerSourceCovered(layer)
      ? (note ? <LegendNote>{note}</LegendNote> : null)
      : <LegendNote>{license
        ? i18n.t("legend.atlas.noteSourceLicense", { note, source: sourceText, license: i18n.t(license) })
        : i18n.t("legend.atlas.noteSource", { note, source: sourceText })}</LegendNote>}
  </div>;
}

function SlopelandLegend() {
  const { isDark } = useLegendTheme();
  const rows: Row[] = [{ labelKey: "legend.atlas.slopelandArea", color: isDark ? ATLAS_SLOPELAND_DARK.color : ATLAS_LAYER_COLORS.slopelandSwcAct }];
  return <AtlasLegend layer="slopelandSwcAct" en="Slopeland (Soil and Water Conservation Act)" kind="square" source={src("swcb", ["178645"])} rows={rows} />;
}

function LandslideSensitiveLegend() {
  const { isDark } = useLegendTheme();
  const rows: Row[] = [{ labelKey: "legend.atlas.landslideSensitive", color: isDark ? ATLAS_LANDSLIDE_SENSITIVE_DARK.color : ATLAS_LAYER_COLORS.landslideSensitiveZones }];
  return <AtlasLegend layer="landslideSensitiveZones" en="Landslide-Sensitive Geological Zones" kind="square" source={src("gsmb", ["27744"])} rows={rows} />;
}

const single = (layer: AtlasLayerKey, labelKey: StaticMessageKey): Row[] => [{ labelKey, color: ATLAS_LAYER_COLORS[layer] }];
const flagRow: Row = { labelKey: "legend.atlas.flag", color: ATLAS_FLAG_COLOR };
const stepRows = (steps: readonly { min: number; label: string; color: string }[]): Row[] => steps.map((step) => ({ label: step.label, value: String(step.min), color: step.color }));

/** G53 批 2／3 監理所站＋轄區：所站種類＋轄區（輪替色只為區分相鄰所站）＋來源未載明灰色；副標列出 3 處無座標所站。 */
function VehicleInspectionLegend() {
  const { t } = useLocale();
  const rows: Row[] = [
    ...VIO_KIND_OPTIONS,
    { labelKey: "legend.atlas.vioZone", color: VIO_ZONE_PALETTE[0] },
    { labelKey: "legend.atlas.vioUnstated", color: ATLAS_OTHER_COLOR },
  ];
  return <AtlasLegend layer="vehicleInspectionOffices" en="Motor Vehicle Offices & Jurisdictions" subtitle={t("legend.atlas.vioSubtitle")} source={src("thb", ["14203"])} license="legend.atlas.licenseOgdlOsm3" domain="atlasVioKind" rows={rows} />;
}

/** 台灣圖層延伸 B2：阿里山林鐵點位；副標提醒支線里程不可與本線比較。 */
function AlishanRailLegend() {
  const { t } = useLocale();
  return <AtlasLegend layer="forestAlishanRail" en="Alishan Forest Railway" subtitle={t("legend.atlas.arSubtitle")} source={src("forestry", ["136446", "38128"])} domain="atlasAlishanKind" rows={ALISHAN_RAIL_KIND_OPTIONS} />;
}

/** 台灣圖層延伸 B2：山區行動通訊改善站點；最後一列說明光暈只是示意。 */
function MountainMobileLegend() {
  const { t } = useLocale();
  const rows: Row[] = [
    ...MOUNTAIN_MOBILE_GROUP_OPTIONS,
    { labelKey: "legend.atlas.mmHalo", color: ATLAS_LAYER_COLORS.mountainMobileImprovement, ring: true },
  ];
  return <AtlasLegend layer="mountainMobileImprovement" en="Mountain Mobile Coverage Improvement Sites" subtitle={t("legend.atlas.mmSubtitle")} source={src("moda", ["160533", "173234"])} domain="atlasMountainMobileGroup" rows={rows} />;
}

/** 台灣圖層延伸 B2：環保標章旅館；等級用同色相深淺。 */
function EcoLabelHotelsLegend() {
  const { t } = useLocale();
  return <AtlasLegend layer="ecoLabelHotels" en="Eco-label Hotels" subtitle={t("legend.atlas.ehSubtitle")} source={src("moenv", ["145035", "161312"])} domain="atlasEcoLevel" rows={ECO_HOTEL_LEVEL_OPTIONS} />;
}

/** 台灣圖層延伸 B3：國海院浮標站位（僅站位，5 座與氣象署資料浮標同址）。 */
function NamrBuoysLegend() {
  const { t } = useLocale();
  return <AtlasLegend layer="namrBuoys" en="NAMR Buoy Stations" subtitle={t("legend.atlas.nbSubtitle")} source={src("namr", ["171309", "171315"])} domain="atlasNamrBuoyKind" rows={NAMR_BUOY_KIND_OPTIONS} />;
}

/** 台灣圖層延伸 B3：違規拖吊保管場；副標註明另有 16 筆無法定位、未上圖。 */
function TowingYardsLegend() {
  const { t } = useLocale();
  return <AtlasLegend layer="towingYards" en="Vehicle Towing Yards" subtitle={t("legend.atlas.tySubtitle")} source={src("npa", ["7319"])} rows={single("towingYards", "legend.atlas.tyPoint")} />;
}

/** 台灣圖層延伸 B3：機場限高面；副標註明涵蓋 7 個機場、高雄未涵蓋。 */
function AirportHeightSurfacesLegend() {
  const { t } = useLocale();
  return <AtlasLegend layer="airportHeightSurfaces" en="Airport Height Restriction Surfaces" kind="square" subtitle={t("legend.atlas.ahSubtitle")} source={src("caa", ["35876"])} domain="atlasAirportSurface" rows={AIRPORT_SURFACE_OPTIONS} />;
}

/** 台灣圖層延伸 B3：地政事務所轄區；副標說明點「機關便民據點」的地政事務所點可高亮轄區。 */
function LandOfficeJurisdictionLegend() {
  const { t } = useLocale();
  return <AtlasLegend layer="landOfficeJurisdiction" en="Land Office Jurisdictions" kind="square" subtitle={t("legend.atlas.ljSubtitle")} source={src("nlsc", ["13045"])} rows={single("landOfficeJurisdiction", "legend.atlas.ljZone")} />;
}

/** 台灣圖層延伸 B3：國家公園物種調查點位；熱區＋園區色；副標註明座標模糊處理。 */
function NpSpeciesSitesLegend() {
  const { t } = useLocale();
  return <AtlasLegend layer="npSpeciesSites" en="National Park Species Survey Sites" subtitle={t("legend.atlas.npSubtitle")} source={src("nps", ["73252"])} domain="atlasNpPark" rows={NP_PARK_OPTIONS} dense />;
}

/** 通訊缺口補資料：iTaiwan 公共 Wi-Fi 熱點；熱區＋場所別色；副標註明一點是一筆登記。 */
function ItaiwanHotspotsLegend() {
  const { t } = useLocale();
  return <AtlasLegend layer="itaiwanHotspots" en="iTaiwan Public Wi-Fi Hotspots" subtitle={t("legend.atlas.itSubtitle")} source={src("ndc", ["5962"])} domain="atlasItaiwanVenue" rows={ITAIWAN_VENUE_OPTIONS} dense />;
}

/** 菸害空間、空杯回收、便民據點（2026-12-01）。副標照實寫涵蓋缺口（北市完整、縣市端不齊；其餘各層的縣市範圍）。 */
function SmokeFreePlacesLegend() {
  const { t } = useLocale();
  return <AtlasLegend layer="smokeFreePlaces" en="Smoke-Free Places" subtitle={t("legend.atlas.sfSubtitle")} source={src("taipeiHealth", ["179014"], true)} domain="atlasSmokeVenue" rows={SMOKE_FREE_VENUE_OPTIONS} />;
}

function DesignatedSmokingAreasLegend() {
  const { t } = useLocale();
  return <AtlasLegend layer="designatedSmokingAreas" en="Designated Smoking Areas" subtitle={t("legend.atlas.dsSubtitle")} source={src("taipeiHealth", ["177504"])} domain="atlasSmokingAreaKind" rows={SMOKING_AREA_KIND_OPTIONS} />;
}

function CupRecyclePointsLegend() {
  const { t } = useLocale();
  return <AtlasLegend layer="cupRecyclePoints" en="Beverage Cup Recycling Points" subtitle={t("legend.atlas.cpSubtitle")} source={src("taipeiEpa", ["178764"])} rows={single("cupRecyclePoints", "legend.atlas.cpRow")} />;
}

function LaborInsuranceOfficesLegend() {
  return <AtlasLegend layer="laborInsuranceOffices" en="Bureau of Labor Insurance Offices" source={src("bli", ["6061"])} rows={single("laborInsuranceOffices", "legend.atlas.liRow")} />;
}

function EmploymentServiceSitesLegend() {
  const { t } = useLocale();
  return <AtlasLegend layer="employmentServiceSites" en="Employment Service Sites" subtitle={t("legend.atlas.esSubtitle")} source={src("wda", ["24562"])} domain="atlasEmploymentSiteKind" rows={EMPLOYMENT_SITE_KIND_OPTIONS} />;
}

function TaxOfficesLegend() {
  const { t } = useLocale();
  return <AtlasLegend layer="taxOffices" en="Tax Offices" subtitle={t("legend.atlas.txSubtitle")} source={src("nta", ["38110"], true)} domain="atlasTaxGroup" rows={TAX_GROUP_OPTIONS} />;
}

/** 台灣圖層延伸 B7：未涵蓋縣市斜線列（缺值畫法同統計圖層，F-3）。 */
const UNCOVERED_ROW: Row = { labelKey: "legend.atlas.b7Uncovered", color: ATLAS_OTHER_COLOR, hatch: true, swatch: "square" };

/** 台灣圖層補洞第一批（2026-12-23）：公害陳情熱區依件數分級，副標顯示目前期別 */
function PollutionPetitionLegend() {
  const { t } = useLocale();
  const values = useLayerParams("pollutionPetitionHotspots");
  const period = oneOfParam(paramStr(values, "pollutionPetitionHotspots", "pollutionPetitionHotspotsPeriod"), PETITION_PERIOD_OPTIONS.map((o) => o.value), PETITION_PERIOD_OPTIONS[0].value);
  return <AtlasLegend layer="pollutionPetitionHotspots" en="Pollution Complaint Hotspots" kind="square" subtitle={t("legend.atlas.petitionPeriod", { period })} source={src("moenv", ["6392"])} domain="atlasPetitionStep" rows={PETITION_COUNT_STEPS.map((s) => ({ value: String(s.min), label: s.label, color: s.color }))} />;
}

/** 台灣圖層補洞第一批（2026-12-23）：空氣污染防制區等級，副標顯示目前污染物 */
function AirPollutionControlLegend() {
  const { t } = useLocale();
  const values = useLayerParams("airPollutionControlZones");
  const p = oneOfParam(paramStr(values, "airPollutionControlZones", "airPollutionControlZonesPollutant"), AIR_CONTROL_POLLUTANT_OPTIONS.map((o) => o.value), "pm25");
  return <AtlasLegend layer="airPollutionControlZones" en="Air Pollution Control Zone Classes" kind="square" subtitle={t("legend.atlas.airControlPollutant", { pollutant: { pm25: "PM2.5", pm10: "PM10", o3: "O₃" }[p] })} source={src("moenv", ["6379"])} domain="atlasAirControlClass" rows={AIR_CONTROL_CLASS_OPTIONS} />;
}

/** 原住民族傳統領域：公告與早年調查一次只畫一組，圖例只列畫面上有的狀態 */
function TerritoryLegend() {
  const values = useLayerParams("indigenousTraditionalTerritory");
  const survey = oneOfParam(paramStr(values, "indigenousTraditionalTerritory", "indigenousTraditionalTerritoryShow"), TERRITORY_SHOW_OPTIONS.map((o) => o.value), TERRITORY_SHOW_OPTIONS[0].value) === "survey";
  return <AtlasLegend layer="indigenousTraditionalTerritory" en="Indigenous Traditional Territories" kind="square" source={src("cip", ["45350"])} domain="atlasTerrStatus" rows={INDIGENOUS_TRADITIONAL_TERRITORY_OPTIONS.filter((o) => (o.value === TERRITORY_STATUS.survey) === survey)} />;
}

/** 台灣圖層補洞第二批（2026-12-23）：火山災害潛勢依火山上色，副標顯示目前的災害種類 */
function VolcanoHazardLegend() {
  const i18n = useLocale();
  const values = useLayerParams("volcanoHazardPotential");
  const scenario = oneOfParam(paramStr(values, "volcanoHazardPotential", "volcanoHazardPotentialScenario"), VOLCANO_SCENARIO_OPTIONS.map((o) => o.value), VOLCANO_SCENARIO_OPTIONS[0].value);
  const label = enumLabel("atlasVolcanoScenario", scenario, VOLCANO_SCENARIO_OPTIONS.find((o) => o.value === scenario)?.label ?? scenario, i18n);
  return <AtlasLegend layer="volcanoHazardPotential" en="Volcanic Hazard Potential" kind="square" subtitle={i18n.t("legend.atlas.volcanoScenario", { scenario: label })} source={src("gsmb", ["162529"])} domain="atlasVolcano" rows={VOLCANO_HAZARD_POTENTIAL_OPTIONS} />;
}

/** 台灣圖層延伸 B7：客語生活學校；副標註明另有 107 筆（校）未定位。 */
function HakkaLivingSchoolsLegend() {
  const { t } = useLocale();
  return <AtlasLegend layer="hakkaLivingSchools" en="Hakka Living Schools" subtitle={t("legend.atlas.hsSubtitle")} source={src("hakka", ["162475"])} domain="atlasHakkaSchoolKind" rows={HAKKA_SCHOOL_KIND_OPTIONS} />;
}

/** 台灣圖層延伸 B7：砂石碎解洗選場；副標註明另有 85 筆未定位。 */
function SandGravelPlantsLegend() {
  const { t } = useLocale();
  return <AtlasLegend layer="sandGravelPlants" en="Sand & Gravel Processing Plants" subtitle={t("legend.atlas.sgSubtitle")} source={src("gsmb", ["32708"])} domain="atlasSandGravelReg" rows={SAND_GRAVEL_REG_OPTIONS} />;
}

/** 台灣圖層延伸 B7：縣市社福據點；斜線＝未涵蓋縣市，副標註明另有 373 筆未定位、實物銀行只有 3 縣市。 */
function CountyWelfarePointsLegend() {
  const { t } = useLocale();
  return <AtlasLegend layer="countyWelfarePoints" en="County Welfare Points" subtitle={`${t("legend.atlas.wpSubtitle")}${t("legend.atlas.wpHatchNote")}`} source={src("countyGov")} domain="atlasWelfarePointKind" rows={[...WELFARE_POINT_KIND_OPTIONS, UNCOVERED_ROW]} />;
}

/** 台灣圖層延伸 B7：電動機車充換電站（縣市環保局名冊）；副標註明機車專用、另有 205 筆未定位。 */
function EvMotorcycleChargingLegend() {
  const { t } = useLocale();
  return <AtlasLegend layer="evMotorcycleCharging" en="E-scooter Charging & Swap Stations" subtitle={t("legend.atlas.evSubtitle")} source={src("countyEpa")} domain="atlasEvMotoKind" rows={[...EV_MOTO_KIND_OPTIONS, UNCOVERED_ROW]} />;
}

/** 台灣圖層延伸 B7：縣市路燈；拉遠網格點位數色階（色盤選單）＋逐點 LED 判讀＋斜線；副標寫部分涵蓋範圍。 */
function CountyStreetlightsLegend() {
  const { t, formatNumber } = useLocale();
  const { isDark } = useLegendTheme();
  useGridPaletteSignature("countyStreetlights");
  const ramp = gridRampFor("countyStreetlights", isDark, STREETLIGHT_GRID_STEPS.length);
  const last = STREETLIGHT_GRID_STEPS.length - 1;
  const gridRows: Row[] = STREETLIGHT_GRID_STEPS.map((min, i) => ({
    color: ramp[i]!, swatch: "square",
    label: i === last ? `≥ ${formatNumber(min)}` : `${formatNumber(min)}–${formatNumber(STREETLIGHT_GRID_STEPS[i + 1]! - 1)}`,
  }));
  const rows: Row[] = [
    ...gridRows,
    ...STREETLIGHT_LED_OPTIONS.map((o): Row => ({ value: o.value, label: o.label, color: o.color })),
    { labelKey: "legend.atlas.slLedUnknown", color: STREETLIGHT_LED_UNKNOWN_COLOR },
    UNCOVERED_ROW,
  ];
  return <AtlasLegend layer="countyStreetlights" en="County Streetlight Points" subtitle={t("legend.atlas.slSubtitle")} source={src("countyGov")} domain="atlasStreetlightLed" rows={rows} />;
}

/** 國道靜態批：動物調查，副標說明保育類位置已模糊。 */
function FreewayFaunaLegend() {
  const { t } = useLocale();
  return <AtlasLegend layer="freewayEcoSurveyFauna" en="Freeway Fauna Survey" subtitle={t("legend.atlas.fwyFaunaSubtitle")} source={src("freeway", ["31285"])} domain="atlasFreewayFaunaGroup" rows={FREEWAY_FAUNA_GROUP_OPTIONS} dense />;
}

/** 國道靜態批：路殺，副標寫目前顯示的期間與資料涵蓋年份。 */
function FreewayRoadkillLegend() {
  const { t } = useLocale();
  const values = useLayerParams("freewayRoadkill");
  const period = oneOfParam(paramStr(values, "freewayRoadkill", "freewayRoadkillPeriod"), FREEWAY_ROADKILL_PERIOD_OPTIONS.map((o) => o.value), "recent5");
  const labels = { recent1: t("legend.atlas.fwyRkRecent1"), recent5: t("legend.atlas.fwyRkRecent5"), y2016: t("legend.atlas.fwyRkY2016"), y2009: t("legend.atlas.fwyRkY2009"), all: t("legend.atlas.fwyRkAll") };
  return <AtlasLegend layer="freewayRoadkill" en="Freeway Roadkill" subtitle={t("legend.atlas.fwyRoadkillPeriod", { period: labels[period] })} source={src("freeway", ["31291"])} domain="atlasFreewayRoadkillGroup" rows={FREEWAY_ROADKILL_GROUP_OPTIONS} dense />;
}

/** 國道靜態批：路邊設備預設只開資訊可變標誌，副標說明。 */
function FreewayRoadsideDevicesLegend() {
  const { t } = useLocale();
  return <AtlasLegend layer="freewayRoadsideDevices" en="Freeway Roadside Devices" subtitle={t("legend.atlas.fwyRoadsideSubtitle")} source={src("freeway", ["37667", "37661"])} domain="atlasFreewayRoadsideKind" rows={FREEWAY_ROADSIDE_KIND_OPTIONS} />;
}

/** G53 批 2／3 爆竹煙火場所：副標「名冊 19 處，地圖上 10 處」。 */
function FireworksSitesLegend() {
  const { t } = useLocale();
  return <AtlasLegend layer="fireworksSites" en="Fireworks Manufacturing & Storage Sites" subtitle={t("legend.atlas.fwSubtitle")} source={src("nfa", ["7070"])} domain="atlasFireworksKind" rows={FIREWORKS_KIND_OPTIONS} />;
}

/** G53 批 2／3 iOcean 目擊：副標註明「推定類群」與公民回報。 */
function IOceanSightingsLegend() {
  const { t } = useLocale();
  return <AtlasLegend layer="iOceanSightings" en="iOcean Marine Wildlife Sightings" subtitle={t("legend.atlas.iosSubtitle")} source={src("oca", ["157621"])} domain="atlasIOceanGroup" rows={IOCEAN_GROUP_OPTIONS} />;
}

/** G53 批 2／3 植群／森林林型：圖例色塊跟著資料集切換。 */
function VegetationForestTypesLegend() {
  const values = useLayerParams("vegetationForestTypes");
  const dataset = oneOfParam(paramStr(values, "vegetationForestTypes", "vegetationForestTypesDataset"), VEG_DATASET_OPTIONS.map((o) => o.value), "vegetation");
  return dataset === "forestType"
    ? <AtlasLegend layer="vegetationForestTypes" en="Vegetation & Forest Types" kind="square" source={src("forestry", ["57873"])} domain="atlasForestType" rows={FOREST_TYPE_OPTIONS} />
    : <AtlasLegend layer="vegetationForestTypes" en="Vegetation & Forest Types" kind="square" source={src("forestry", ["9930"])} domain="atlasVegClass" rows={VEG_CLASS_OPTIONS} />;
}

/** G53 批 2／3 臺鐵平交道：標題下註明清單年份與上圖數（801／440／361），授權另標 OSM 補位。 */
function TraLevelCrossingsLegend() {
  const { t } = useLocale();
  return <AtlasLegend layer="traLevelCrossings" en="TRA Level Crossings" subtitle={t("legend.atlas.traLcSubtitle")} source={src("tra", ["11970"])} license="legend.atlas.licenseOgdlOsmPatch" domain="atlasTraCrossingType" rows={TRA_CROSSING_TYPE_OPTIONS} />;
}

/** G53 批 2／3 TEDS：圖例跟著顯示模式與污染物（網格＝密度色階，點源工廠＝點大小＋熱區）。 */
function TedsGridEmissionsLegend() {
  const i18n = useLocale();
  const values = useLayerParams("tedsGridEmissions");
  const view = oneOfParam(paramStr(values, "tedsGridEmissions", "tedsGridEmissionsView"), TEDS_VIEW_OPTIONS.map((o) => o.value), "point");
  const pollutantRaw = oneOfParam(paramStr(values, "tedsGridEmissions", "tedsGridEmissionsPollutant"), TEDS_POLLUTANT_OPTIONS.map((o) => o.value), "pm25");
  const pollutant = TEDS_POLLUTANT_OPTIONS.find((o) => o.value === (view === "bio" ? "nmhc" : pollutantRaw))!.label;
  const viewLabel = enumLabel("atlasTedsView", view, TEDS_VIEW_OPTIONS.find((o) => o.value === view)!.label, i18n);
  const facilities = view === "facilities";
  const subtitle = i18n.t(facilities ? "legend.atlas.tedsFacilitySubtitle" : "legend.atlas.tedsGridSubtitle", { view: viewLabel, pollutant });
  const rows: Row[] = facilities ? single("tedsGridEmissions", "legend.atlas.tedsFacility") : stepRows(TEDS_DENSITY_STEPS);
  return <AtlasLegend layer="tedsGridEmissions" en="Air Pollutant Emission Grid (TEDS 13.0)" kind={facilities ? "dot" : "square"} subtitle={subtitle}
    source={src("moenv", ["48201", "170705", "152688", "47244"])} rows={rows} dense={facilities} />;
}

export const ATLAS_LEGENDS: Record<AtlasLayerKey, () => ReactNode> = {
  landslideEventCatalog: () => <AtlasLegend layer="landslideEventCatalog" en="Event-based Landslide Inventory" source={src("swcb", ["96823", "177455"], true)} domain="atlasLandslideEventType" rows={LANDSLIDE_EVENT_TYPE_OPTIONS} dense />,
  pollutionControlZones: () => <AtlasLegend layer="pollutionControlZones" en="Soil & Groundwater Pollution Control Zones" kind="square" source={src("moenv", ["6384", "35092"])} domain="atlasPollutionZoneGroup"
    rows={[...POLLUTION_ZONE_GROUP_OPTIONS, { labelKey: "legend.atlas.pczReleased", color: POLLUTION_ZONE_RELEASED_COLOR }]} />,
  tedsGridEmissions: () => <TedsGridEmissionsLegend />,
  traLevelCrossings: () => <TraLevelCrossingsLegend />,
  vegetationForestTypes: () => <VegetationForestTypesLegend />,
  iOceanSightings: () => <IOceanSightingsLegend />,
  fireworksSites: () => <FireworksSitesLegend />,
  forestAlishanRail: () => <AlishanRailLegend />,
  mountainMobileImprovement: () => <MountainMobileLegend />,
  ecoLabelHotels: () => <EcoLabelHotelsLegend />,
  namrBuoys: () => <NamrBuoysLegend />,
  towingYards: () => <TowingYardsLegend />,
  swcOutdoorClassrooms: () => <AtlasLegend layer="swcOutdoorClassrooms" en="SWC Outdoor Classrooms" source={src("swcb", ["108030"])} rows={single("swcOutdoorClassrooms", "legend.atlas.ocPoint")} />,
  swcEcoCheckZones: () => <AtlasLegend layer="swcEcoCheckZones" en="SWC Tier-1 Ecological Check Zones" kind="square" source={src("swcb", ["159097"])} rows={single("swcEcoCheckZones", "legend.atlas.ezZone")} />,
  airportHeightSurfaces: () => <AirportHeightSurfacesLegend />,
  landOfficeJurisdiction: () => <LandOfficeJurisdictionLegend />,
  npSpeciesSites: () => <NpSpeciesSitesLegend />,
  itaiwanHotspots: () => <ItaiwanHotspotsLegend />,
  smokeFreePlaces: () => <SmokeFreePlacesLegend />,
  designatedSmokingAreas: () => <DesignatedSmokingAreasLegend />,
  cupRecyclePoints: () => <CupRecyclePointsLegend />,
  laborInsuranceOffices: () => <LaborInsuranceOfficesLegend />,
  employmentServiceSites: () => <EmploymentServiceSitesLegend />,
  taxOffices: () => <TaxOfficesLegend />,
  hakkaLivingSchools: () => <HakkaLivingSchoolsLegend />,
  // 台灣圖層補洞第二批（2026-12-23）
  volcanoHazardPotential: () => <VolcanoHazardLegend />,
  nationalParkZoning: () => <AtlasLegend layer="nationalParkZoning" en="National Park Zoning" kind="square" source={src("nps", ["174421"])} domain="atlasNpZone" rows={NATIONAL_PARK_ZONING_OPTIONS} />,
  feederHostingCapacity: () => <AtlasLegend layer="feederHostingCapacity" en="Feeder Hosting Capacity" kind="square" source={src("taipower", ["161874"])} domain="atlasFeederCap" rows={FEEDER_HOSTING_CAPACITY_OPTIONS} />,
  trafficSignalsMultiCity: () => <AtlasLegend layer="trafficSignalsMultiCity" en="Traffic Signals (Tainan, Taipei, Penghu)" source={src("signalCities", ["137239", "121890", "113153"])} domain="atlasSignalCity" rows={TRAFFIC_SIGNALS_MULTI_CITY_OPTIONS} dense />,
  coastOilSensitivity: () => <AtlasLegend layer="coastOilSensitivity" en="Coastal Oil Spill Sensitivity (ESI)" kind="line" source={src("oca")} license="popup.environmentLayer.licenseUnstated" domain="atlasEsi" rows={COAST_OIL_SENSITIVITY_OPTIONS} />,
  irrigationWaterQuality: () => <AtlasLegend layer="irrigationWaterQuality" en="Irrigation Water Quality" source={src("moa")} license="popup.environmentLayer.licenseUnstated" domain="atlasIrrigationEc" rows={IRRIGATION_WATER_QUALITY_OPTIONS} />,
  droughtWells: () => <AtlasLegend layer="droughtWells" en="Public Drought Wells" source={src("wra")} license="popup.environmentLayer.licenseUnstated" domain="atlasWellDepth" rows={DROUGHT_WELLS_OPTIONS} />,
  legislativeDistricts11: () => <AtlasLegend layer="legislativeDistricts11" en="Legislative Districts (11th)" kind="square" source={src("cec", ["170247"])} rows={single("legislativeDistricts11", "legend.atlas.legislativeDistricts11")} />,
  eastScreenlineTraffic: () => <AtlasLegend layer="eastScreenlineTraffic" en="Eastern Highway Traffic Counts" source={src("iotMotc", ["167694"])} domain="atlasScreenline" rows={EAST_SCREENLINE_TRAFFIC_OPTIONS} />,
  portStructures: () => <AtlasLegend layer="portStructures" en="Breakwaters, Piers & Quays" kind="line" source={src("osm")} license="popup.environmentLayer.licenseOsm" domain="atlasPortStructure" rows={PORT_STRUCTURE_OPTIONS} />,
  fishingPortAreas: () => <AtlasLegend layer="fishingPortAreas" en="Fishing Port Areas & Angling Zones" kind="square" source={src("fa", ["174140", "127578"])} domain="atlasFishingPortArea" rows={FISHING_PORT_AREA_OPTIONS} />,
  wharfPoints: () => <AtlasLegend layer="wharfPoints" en="Wharves, Marinas & Ferry Terminals" source={src("nlsc", ["73227", "73228"])} license="popup.atlas.tunLicenseMixed" domain="atlasWharf" rows={WHARF_OPTIONS} />,
  navAids: () => <AtlasLegend layer="navAids" en="Lights, Beacons & Buoys" source={src("mpb", ["28142"])} license="popup.atlas.tunLicenseMixed" domain="atlasNavAid" rows={NAV_AID_OPTIONS} />,
  ferryRoutes: () => <AtlasLegend layer="ferryRoutes" en="Ferry Routes" kind="line" source={src("osm")} license="popup.environmentLayer.licenseOsm" domain="atlasFerryRoute" rows={FERRY_ROUTE_OPTIONS} />,
  airfieldSurfaces: () => <AtlasLegend layer="airfieldSurfaces" en="Airport Runways, Taxiways & Terminals" kind="line" source={src("osm")} license="popup.environmentLayer.licenseOsm" domain="atlasAirfield" rows={AIRFIELD_OPTIONS} />,
  helipads: () => <AtlasLegend layer="helipads" en="Helipads" source={src("helipadSources")} license="popup.atlas.tunLicenseMixed" domain="atlasHelipad" rows={HELIPAD_OPTIONS} />,
  airportPoints: () => <AtlasLegend layer="airportPoints" en="Airport Gates & Approach Lights" source={src("osm")} license="popup.environmentLayer.licenseOsm" domain="atlasAirportPoint" rows={AIRPORT_POINT_OPTIONS} />,
  sidewalks: () => <AtlasLegend layer="sidewalks" en="Sidewalks by Clear Width" kind="square" source={src("nlma", ["58791"])} domain="atlasSidewalk" rows={SIDEWALK_OPTIONS} />,
  pedestrianCrossings: () => <AtlasLegend layer="pedestrianCrossings" en="Pedestrian Crossings" source={src("osm")} license="popup.environmentLayer.licenseOsm" domain="atlasCrossing" dense rows={CROSSING_OPTIONS} />,
  crosswalksTpe: () => <AtlasLegend layer="crosswalksTpe" en="Taipei Crosswalk Markings" kind="square" source={src("taipeiMarkings", ["151593"])} domain="atlasCrosswalkTpe" rows={CROSSWALK_TPE_OPTIONS} />,
  paintedSidewalksTpe: () => <AtlasLegend layer="paintedSidewalksTpe" en="Taipei Painted Sidewalks" kind="square" source={src("taipeiMarkings", ["145867"])} rows={single("paintedSidewalksTpe", "legend.atlas.pdPainted")} />,
  footbridges: () => <AtlasLegend layer="footbridges" en="Footbridges & Underpasses" kind="line" source={src("footbridgeSources")} license="popup.atlas.tunLicenseMixed" domain="atlasFootbridge" rows={FOOTBRIDGE_OPTIONS} />,
  curbRamps: () => <AtlasLegend layer="curbRamps" en="Curb Ramps (Taipei & Taichung)" source={src("rampCities", ["134909", "84493"])} domain="atlasCurbRamp" dense rows={CURB_RAMP_OPTIONS} />,
  highwayBridges: () => <AtlasLegend layer="highwayBridges" en="Freeway & Provincial Highway Bridges" kind="line" source={src("nlsc", ["73232"])} domain="atlasHighwayBridge" rows={HIGHWAY_BRIDGE_OPTIONS} />,
  cityTrafficDevices: () => <AtlasLegend layer="cityTrafficDevices" en="City Traffic Detectors & Message Signs" source={src("deviceCities", ["135705", "139410"])} domain="atlasCityDevice" rows={CITY_DEVICE_OPTIONS} />,
  busTerminals: () => <AtlasLegend layer="busTerminals" en="Bus Terminals & Shelters" source={src("osm")} license="popup.atlas.tunLicenseMixed" domain="atlasBusTerminal" rows={BUS_TERMINAL_OPTIONS} />,
  busLanes: () => <AtlasLegend layer="busLanes" en="Bus Lanes" kind="line" source={src("osm")} license="popup.atlas.tunLicenseMixed" domain="atlasBusLane" rows={BUS_LANE_OPTIONS} />,
  ropeways: () => <AtlasLegend layer="ropeways" en="Ropeways & Cable Cars" kind="line" source={src("osm")} license="popup.environmentLayer.licenseOsm" domain="atlasRopeway" rows={ROPEWAY_OPTIONS.map((o) => ({ ...o, swatch: ["passenger", "goods"].includes(o.value) ? "line" as const : "dot" as const }))} />,
  curbRampDensity: () => <AtlasLegend layer="curbRampDensity" en="Curb Ramp Density" kind="square" source={src("nlma", ["58791"])} domain="atlasRampDensity" rows={RAMP_DENSITY_OPTIONS} />,
  crosswalkJunctionsTnn: () => <AtlasLegend layer="crosswalkJunctionsTnn" en="Tainan Crosswalk Junctions" source={src("countyGov", ["176787"])} license="popup.atlas.tunLicenseMixed" rows={single("crosswalkJunctionsTnn", "legend.atlas.pdJunction")} />,
  railStructures: () => <AtlasLegend layer="railStructures" en="Rail by Structure (Elevated, Surface, Underground)" kind="line" source={src("nlsc", ["73220", "73221", "73222", "73229"])} domain="atlasRailStructure" rows={RAIL_STRUCTURE_OPTIONS} />,
  stationExits: () => <AtlasLegend layer="stationExits" en="Station Exits & Elevators" source={src("trtc", ["128428", "128414"])} license="popup.atlas.tunLicenseMixed" domain="atlasStationExit" rows={[...STATION_EXIT_OPTIONS, { labelKey: "legend.atlas.exitApprox", color: ATLAS_LAYER_COLORS.stationExits, hollow: true }]} />,
  railYards: () => <AtlasLegend layer="railYards" en="Rail Depots & Yard Tracks" source={src("osm")} license="popup.environmentLayer.licenseOsm" domain="atlasRailYard" rows={RAIL_YARD_OPTIONS.map((o) => ({ ...o, swatch: o.value.startsWith("track_") ? "line" as const : "square" as const }))} />,
  railTrackPoints: () => <AtlasLegend layer="railTrackPoints" en="Switches, Buffer Stops & Kilometre Posts" source={src("osm")} license="popup.atlas.tunLicenseMixed" domain="atlasRailPoint" rows={RAIL_POINT_OPTIONS} />,
  hsrLimitZone: () => <AtlasLegend layer="hsrLimitZone" en="High-Speed Rail Building Limit Zone" kind="square" source={src("railwayBureau", ["113916"])} rows={single("hsrLimitZone", "legend.atlas.hsrLimit")} />,
  tunnelSystem: () => <AtlasLegend layer="tunnelSystem" en="Tunnels & Underground Sections" kind="line" source={src("nlsc", ["73232", "73220", "73221", "73222", "73229"])} license="popup.atlas.tunLicenseMixed" domain="atlasTunnelKind" rows={TUNNEL_KIND_OPTIONS} />,
  tunnelVents: () => <AtlasLegend layer="tunnelVents" en="Tunnel & Underground Vents" source={src("osm")} license="popup.environmentLayer.licenseOsm" domain="atlasVentFacility" rows={[...TUNNEL_VENT_OPTIONS, { labelKey: "legend.atlas.ventInferred", color: ATLAS_LAYER_COLORS.tunnelVents, hollow: true }]} />,
  disusedRailways: () => <AtlasLegend layer="disusedRailways" en="Disused & Abandoned Railways" kind="line" source={src("osm")} license="popup.environmentLayer.licenseOsm" domain="atlasRailDisused" rows={DISUSED_RAILWAYS_OPTIONS} />,
  // 台灣圖層補洞第一批（2026-12-23）
  pollutionPetitionHotspots: () => <PollutionPetitionLegend />,
  airPollutionControlZones: () => <AirPollutionControlLegend />,
  airQualityZones: () => <AtlasLegend layer="airQualityZones" en="Air Quality Zones" kind="square" source={src("moenv", ["6380"])} domain="atlasAirZone" rows={AIR_QUALITY_ZONES_OPTIONS} />,
  nationalParkHazardSpots: () => <AtlasLegend layer="nationalParkHazardSpots" en="National Park Hazard Spots" source={src("nps", ["169663", "168070"])} domain="atlasNpHazard" rows={NATIONAL_PARK_HAZARD_SPOTS_OPTIONS} />,
  publicArtworks: () => <AtlasLegend layer="publicArtworks" en="Public Artworks" source={src("moc", ["6219"])} domain="atlasArtVenue" rows={PUBLIC_ARTWORKS_OPTIONS} />,
  indigenousReservedLand: () => <AtlasLegend layer="indigenousReservedLand" en="Indigenous Reserved Land" kind="square" source={src("cip", ["33685"])} rows={single("indigenousReservedLand", "legend.atlas.indigenousReservedLand")} />,
  indigenousTraditionalTerritory: () => <TerritoryLegend />,
  coolingSpots: () => <AtlasLegend layer="coolingSpots" en="Cooling Spots" source={src("moenv", ["177893"])} domain="atlasCoolKind" rows={COOLING_SPOTS_OPTIONS} dense />,
  hakkaSites: () => <AtlasLegend layer="hakkaSites" en="Hakka Village Attractions" source={src("hakka", ["162963"])} rows={single("hakkaSites", "legend.atlas.hakkaSites")} />,
  lifeJacketStations: () => <AtlasLegend layer="lifeJacketStations" en="Life Jacket Loan Stations" source={src("cga", ["157575"])} rows={single("lifeJacketStations", "legend.atlas.lifeJacketStations")} />,
  groundwaterRechargeZones: () => <AtlasLegend layer="groundwaterRechargeZones" en="Groundwater Recharge Sensitive Zones" kind="square" source={src("gsmb", ["27744"])} rows={single("groundwaterRechargeZones", "legend.atlas.groundwaterRechargeZones")} />,
  geologicalHeritageZones: () => <AtlasLegend layer="geologicalHeritageZones" en="Geological Heritage Zones" kind="square" source={src("gsmb", ["27744"])} rows={single("geologicalHeritageZones", "legend.atlas.geologicalHeritageZones")} />,
  sandGravelPlants: () => <SandGravelPlantsLegend />,
  countyWelfarePoints: () => <CountyWelfarePointsLegend />,
  evMotorcycleCharging: () => <EvMotorcycleChargingLegend />,
  countyStreetlights: () => <CountyStreetlightsLegend />,
  vehicleInspectionOffices: () => <VehicleInspectionLegend />,
  iOceanFishing: () => <AtlasLegend layer="iOceanFishing" en="iOcean Recreational Fishing Reports" source={src("oca", ["157622"])} domain="atlasFishingType" rows={[...FISHING_TYPE_OPTIONS, { labelKey: "legend.atlas.iofOther", color: ATLAS_OTHER_COLOR }]} dense />,
  wraDisasterCctv: () => <AtlasLegend layer="wraDisasterCctv" en="WRA Disaster Monitoring Cameras" source={src("wra", ["36687", "41567"])} domain="atlasWraCctvKind" rows={WRA_CCTV_KIND_OPTIONS} />,
  broadcastTransmitters: () => <AtlasLegend layer="broadcastTransmitters" en="Broadcast Transmitters & Radio Monitoring Stations" source={src("ncc", ["6445", "6446", "6825"])} domain="atlasBroadcastKind" rows={BROADCAST_KIND_OPTIONS} />,
  landUseChangeMonitoring: () => <AtlasLegend layer="landUseChangeMonitoring" en="Land Use Change Monitoring" kind="square" source={src("nlma", ["168030"])} domain="atlasLandChange" rows={LAND_CHANGE_CLASS_OPTIONS} />,
  debrisFlowPotential: () => <AtlasLegend layer="debrisFlowPotential" en="Debris Flow Potential Streams" kind="square" source={src("swcb", ["176524", "176525", "176526"])} domain="atlasDebrisRisk" rows={DEBRIS_RISK_OPTIONS} />,
  slopelandSwcAct: () => <SlopelandLegend />,
  landslideSensitiveZones: () => <LandslideSensitiveLegend />,
  swcSpecialZones: () => <AtlasLegend layer="swcSpecialZones" en="Special Soil and Water Conservation Zones" kind="square" source={src("swcb", ["176847"])} domain="atlasSwcZoneType" rows={SWC_ZONE_TYPE_OPTIONS} />,
  freewayHundredMeterStakes: () => <AtlasLegend layer="freewayHundredMeterStakes" en="Freeway 100 m Stakes" source={src("freeway", ["95016"])} rows={single("freewayHundredMeterStakes", "legend.atlas.hundredMeterStake")} dense />,
  antivenomHospitals: () => <AtlasLegend layer="antivenomHospitals" en="Antivenom Reserve Hospitals" source={src("cdc", ["24468"])} rows={single("antivenomHospitals", "legend.atlas.antivenomHospital")} />,
  postMailboxes: () => <AtlasLegend layer="postMailboxes" en="Mailboxes" source={src("chunghwaPost", ["178399", "52781"])} domain="atlasMailboxService" rows={MAILBOX_SERVICE_OPTIONS} />,
  motorcycleInspectionStations: () => <AtlasLegend layer="motorcycleInspectionStations" en="Motorcycle Emission Inspection Stations" source={src("moenv", ["6352"])} rows={single("motorcycleInspectionStations", "legend.atlas.motorcycleInspectionStation")} />,
  indigenousTribes: () => <AtlasLegend layer="indigenousTribes" en="Indigenous Tribes" source={src("cip", ["156632", "7093"])} domain="atlasEthnic"
    rows={[...TRIBE_LEGEND_OPTIONS, { labelKey: "legend.atlas.otherMultiEthnic", color: ATLAS_OTHER_COLOR }, { labelKey: "legend.atlas.notApprovedList", color: TRIBE_NOT_APPROVED_COLOR }]} />,
  indigenousIsolationRisk: () => <AtlasLegend layer="indigenousIsolationRisk" en="Isolation-risk Areas" source={src("cip", ["170259"])} domain="atlasIsolation" rows={ISOLATION_CAUSE_OPTIONS} />,
  // 文化、觀光、原民補強 G35（2026-10-31）
  indigenousRegions: () => <AtlasLegend layer="indigenousRegions" en="Indigenous Regions (55 townships)" kind="square" source={src("cip", ["163124"])} rows={single("indigenousRegions", "legend.atlas.indigenousRegion")} />,
  indigenousLanguageDialects: () => <AtlasLegend layer="indigenousLanguageDialects" en="Indigenous Language Dialects" kind="square" source={src("cip", ["164237"])} domain="atlasEthnic" rows={DIALECT_LEGEND_OPTIONS} />,
  hakkaCulturalZones: () => <AtlasLegend layer="hakkaCulturalZones" en="Hakka Cultural Development Zones" kind="square" source={src("hakka", ["162466"])} domain="atlasHakkaAccent" rows={HAKKA_ACCENT_OPTIONS} />,
  agriRuralCommunityVillages: () => <AtlasLegend layer="agriRuralCommunityVillages" title="legend.atlas.titleRuralCommunity" en="Rural Community Villages" kind="square" source={src("swcb")} domain="atlasRural" rows={RURAL_COMMUNITY_OPTIONS} />,
  provincialRoadSigns: () => <AtlasLegend layer="provincialRoadSigns" en="Provincial Road Signs" source={src("thb", ["146233"], true)} domain="atlasSignSeries" rows={ROAD_SIGN_SERIES_OPTIONS} dense />,
  provincialRoadMileposts: () => <AtlasLegend layer="provincialRoadMileposts" en="Provincial Road Mileposts" source={src("thb", ["7040"])} rows={single("provincialRoadMileposts", "legend.atlas.milepost")} dense />,
  freewayTrafficSigns: () => <AtlasLegend layer="freewayTrafficSigns" en="Freeway Traffic Signs" source={src("freeway", ["98447"])} domain="atlasFreewaySign" rows={FREEWAY_SIGN_GROUP_OPTIONS} dense />,
  // 國道靜態批（2026-11-24）
  freewaySpecialSections: () => <AtlasLegend layer="freewaySpecialSections" en="Freeway Special Sections" kind="line" source={src("freeway", ["31038", "31035", "95069"])} domain="atlasFreewaySpecialKind"
    rows={FREEWAY_SPECIAL_KIND_OPTIONS.map((o): Row => o.value === "open_shoulder" ? { labelKey: "legend.atlas.fwyOpenShoulder", color: o.color } : { value: o.value, label: o.label, color: o.color })} />,
  freewayRoadsideDevices: () => <FreewayRoadsideDevicesLegend />,
  freewayRoadkill: () => <FreewayRoadkillLegend />,
  freewayEcoFacilities: () => <AtlasLegend layer="freewayEcoFacilities" en="Freeway Wildlife Crossings" source={src("freeway", ["31292"])} domain="atlasFreewayEcoFacilityType" rows={FREEWAY_ECO_FACILITY_OPTIONS} />,
  freewayEcoSurveyFlora: () => <AtlasLegend layer="freewayEcoSurveyFlora" en="Freeway Flora Survey" source={src("freeway", ["31289"])} rows={single("freewayEcoSurveyFlora", "legend.atlas.fwyFloraRow")} dense />,
  freewayEcoSurveyFauna: () => <FreewayFaunaLegend />,
  freewayInterchanges: () => <AtlasLegend layer="freewayInterchanges" en="Freeway Interchanges" source={src("freeway", ["166496"])} domain="atlasInterchange" rows={INTERCHANGE_TYPE_OPTIONS} />,
  freewayEcoSensitive: () => <AtlasLegend layer="freewayEcoSensitive" en="Freeway Eco-sensitive Sections" kind="square" source={src("freeway", ["31290"])} domain="atlasEcoLevel" rows={ECO_SENSITIVE_LEVEL_OPTIONS} />,
  provincialRoadMonitored: () => <AtlasLegend layer="provincialRoadMonitored" en="Monitored Road Sections" kind="line" source={src("thb", ["16193"], true)} domain="atlasMonitor" rows={MONITOR_SERIES_OPTIONS} />,
  provincialRoadEmergencyBays: () => <AtlasLegend layer="provincialRoadEmergencyBays" en="Emergency Bays" source={src("thb", ["99940"])} domain="atlasBay" rows={EMERGENCY_BAY_OPTIONS} />,
  floodDisasterPointsNcdr: () => <AtlasLegend layer="floodDisasterPointsNcdr" title="legend.atlas.titleFloodPoints" en="Flood Disaster Points" source={src("ncdr", ["130016"], true)} domain="atlasFloodSource"
    rows={[...FLOOD_INFO_SOURCE_OPTIONS, { labelKey: "legend.atlas.otherSource", color: ATLAS_OTHER_COLOR }]} />,
  taipeiWaterloggingHistory: () => <AtlasLegend layer="taipeiWaterloggingHistory" en="Taipei Waterlogging History" kind="square" source={src("taipeiHydraulic", ["143898"])} rows={single("taipeiWaterloggingHistory", "legend.atlas.waterloggedArea")} />,
  swcbDisasterPhotoPoints: () => <AtlasLegend layer="swcbDisasterPhotoPoints" en="Sediment Disaster Photos" source={src("swcb", ["138000", "174226"])} domain="atlasPhotoCategory" rows={SWCB_PHOTO_CATEGORY_OPTIONS} />,
  cetaceanStrandings: () => <AtlasLegend layer="cetaceanStrandings" en="Cetacean Strandings" source={src("marn", ["157624"])} domain="atlasAnimalStatus" rows={[...ANIMAL_STATUS_OPTIONS, flagRow]} />,
  seaTurtleStrandings: () => <AtlasLegend layer="seaTurtleStrandings" en="Sea Turtle Strandings" source={src("marn")} domain="atlasTurtle"
    rows={[...TURTLE_SPECIES_OPTIONS, { labelKey: "legend.atlas.unidentified", color: ATLAS_OTHER_COLOR }, flagRow]} />,
  beachWaterQuality: () => <AtlasLegend layer="beachWaterQuality" en="Beach Water Quality" source={src("moenv")} domain="atlasBeach" rows={BEACH_LEVEL_OPTIONS} />,
  marineMicroplastics: () => <AtlasLegend layer="marineMicroplastics" title="legend.atlas.titleMicroplastics" en="Marine Microplastics" source={src("oac")} rows={stepRows(MICROPLASTIC_STEPS)} />,
  marinePollutionIncidents: () => <AtlasLegend layer="marinePollutionIncidents" en="Marine Pollution Incidents" source={src("oca")} domain="atlasPollution" rows={POLLUTION_LEVEL_OPTIONS} />,
  namrEdnaSurveySites: () => <AtlasLegend layer="namrEdnaSurveySites" en="eDNA Survey Sites" source={src("namr")} rows={single("namrEdnaSurveySites", "legend.atlas.surveySite")} />,
  placeNames: () => <AtlasLegend layer="placeNames" en="Taiwan Place Names" source={src("landAdmin", ["40281"], true)} domain="atlasPlaceLegend" rows={PLACE_CATEGORY_OPTIONS} dense />,
  triangulationPoints: () => <AtlasLegend layer="triangulationPoints" en="Triangulation Points" source={src("nlsc", ["26485"])} domain="atlasTriangulation" rows={TRIANGULATION_GRADE_OPTIONS} />,
  wraFloodgatesCentral: () => <AtlasLegend layer="wraFloodgatesCentral" en="Central Floodgates" source={src("wra", ["32722"])} domain="atlasGate" rows={GATE_KIND_OPTIONS} />,
  wraCentralDrainage: () => <AtlasLegend layer="wraCentralDrainage" en="Central Regional Drainage" kind="square" source={src("wra")} rows={single("wraCentralDrainage", "legend.atlas.drainageExtent")} />,
  iowStructureMonitoring: () => <AtlasLegend layer="iowStructureMonitoring" en="IoW Structure Monitoring" source={src("wra", ["142981"], true)} domain="atlasStructure" rows={STRUCTURE_CATEGORY_OPTIONS} />,
  wraDredgingPoints: () => <AtlasLegend layer="wraDredgingPoints" en="River Dredging" source={src("wra")} domain="atlasDredging" rows={DREDGING_STATUS_OPTIONS} />,
  wraEcologySurveySites: () => <AtlasLegend layer="wraEcologySurveySites" title="legend.atlas.titleEcology" en="River Ecology Survey Sites" source={src("wra")} domain="atlasSpecies" rows={stepRows(ECOLOGY_SPECIES_STEPS)} />,
  // 海域保護與漁業 G08（2026-10-17）
  natureReserves: () => <AtlasLegend layer="natureReserves" en="Nature Reserves" kind="square" source={src("forestry")} rows={single("natureReserves", "legend.atlas.protectedAreaWithLand")} />,
  wildlifeProtectedAreas: () => <AtlasLegend layer="wildlifeProtectedAreas" en="Wildlife Protected Areas" kind="square" source={src("forestry")} rows={single("wildlifeProtectedAreas", "legend.atlas.protectedAreaWithLand")} />,
  marineWildlifeAreas: () => <AtlasLegend layer="marineWildlifeAreas" en="Marine Wildlife Habitat & Protected Areas" kind="square" source={src("oca", ["157562"])} domain="atlasMarineWildlife" rows={MARINE_WILDLIFE_AREA_OPTIONS} />,
  // 環境、能源、海洋與職安 G37（2026-10-31）
  exclusiveFisheryRightAreas: () => <AtlasLegend layer="exclusiveFisheryRightAreas" en="Exclusive Fishery Right Areas" kind="square" source={src("fa")} domain="atlasEfrStatus" rows={EXCLUSIVE_FISHERY_STATUS_OPTIONS} />,
  toxicChemicalFacilities: () => <AtlasLegend layer="toxicChemicalFacilities" en="Toxic Chemical Operating Sites" source={src("moenv", ["161616"])} rows={single("toxicChemicalFacilities", "legend.atlas.toxicSite")} />,
  majorOccupationalAccidents: () => <AtlasLegend layer="majorOccupationalAccidents" en="Major Occupational Accidents" source={src("osha", ["126835"])} domain="atlasOccAccident"
    rows={[...OCCUPATIONAL_ACCIDENT_TYPE_OPTIONS, { labelKey: "legend.atlas.otherAccidentType", color: ATLAS_OTHER_COLOR }]} />,
  renewablePermitsNational: () => <AtlasLegend layer="renewablePermitsNational" en="Solar Permits (land parcels)" source={src("moeaea", ["176025"])} domain="atlasRenewableClass" rows={RENEWABLE_PERMIT_CLASS_OPTIONS} />,
  solarDetected: () => <AtlasLegend layer="solarDetected" en="Large Solar Sites (Satellite-Detected)" kind="square" source={{ org: "tessera" }} domain="atlasSolarType" rows={SOLAR_DETECTED_TYPE_OPTIONS} />,
  importantWetlands: () => <AtlasLegend layer="importantWetlands" en="Wetlands of Importance" kind="square" source={src("nps", ["25659"])} domain="atlasWetlandLevel" rows={WETLAND_LEVEL_OPTIONS} />,
  water1944Taipei: () => <AtlasLegend layer="water1944Taipei" en="1944 Waterbodies" kind="square" source={src("sinicaGis")} license="legend.atlas.licenseSinicaCcByNc" domain="atlasWater1944Status" rows={WATER_1944_STATUS_OPTIONS} />,
  importantWetlandZones: () => <AtlasLegend layer="importantWetlandZones" en="Wetland Conservation Zoning" kind="square" source={src("nps", ["25659"])} domain="atlasWetlandZone" rows={WETLAND_ZONE_OPTIONS} />,
  waterRecreationRestrictedAreas: () => <AtlasLegend layer="waterRecreationRestrictedAreas" en="Water Recreation Restricted Areas" kind="square" source={src("tourismAdmin", ["38872"])} domain="atlasWaterRec" rows={WATER_RECREATION_KIND_OPTIONS} />,
  batterySwapStations: () => <AtlasLegend layer="batterySwapStations" en="E-scooter Battery Swap Sites" source={src("cpcTaipower", ["106247", "165894"])} domain="atlasSwapOperator" rows={BATTERY_SWAP_OPERATOR_OPTIONS} />,
  marineEcologicalMonitoringSites: () => <AtlasLegend layer="marineEcologicalMonitoringSites" en="Marine Ecosystem Survey Sites" source={src("namr", ["171350"])} rows={single("marineEcologicalMonitoringSites", "legend.atlas.surveySite")} />,
  openFishingLocations: () => <AtlasLegend layer="openFishingLocations" en="Open Fishing Locations" source={src("oca")} rows={single("openFishingLocations", "legend.atlas.fishingPoint")} />,
  coastalAreaExtents: () => <AtlasLegend layer="coastalAreaExtents" en="Coastal Area Extents (2022 edition)" kind="square" source={src("nps", ["20821"])} domain="atlasCoastal" rows={COASTAL_AREA_TYPE_OPTIONS} />,
  artificialReefCenters: () => <AtlasLegend layer="artificialReefCenters" en="Artificial Reef Areas (centers)" source={src("fa")} rows={single("artificialReefCenters", "legend.atlas.reefCenter")} />,
  protectedReefCenters: () => <AtlasLegend layer="protectedReefCenters" en="Protected Reef Areas (centers)" source={src("fa")} rows={single("protectedReefCenters", "legend.atlas.reefCenter")} />,
  setNetFishingAreas: () => <AtlasLegend layer="setNetFishingAreas" en="Set-net Fishery Right Areas" kind="square" source={src("fa")} license="legend.atlas.licenseFaCopyright" rows={single("setNetFishingAreas", "legend.atlas.setNetArea")} />,
  // 地層下陷＋海堤 G19（2026-10-17）
  landSubsidenceStations: () => <AtlasLegend layer="landSubsidenceStations" en="Land Subsidence Monitoring Stations" source={src("wra", ["36693", "41571", "58335"])} domain="landSubsidenceStationType" rows={STATION_TYPE_OPTIONS} />,
  landSubsidenceCumulative: () => <AtlasLegend layer="landSubsidenceCumulative" en="Cumulative Subsidence (mm)" kind="line" source={src("wra", ["58361"])} rows={CUMULATIVE_STEPS.map((step) => ({ label: step.label, color: step.color }))} />,
  landSubsidenceRate: () => <AtlasLegend layer="landSubsidenceRate" en="Subsidence Rate (cm/yr)" kind="line" source={src("wra", ["58362"])} rows={RATE_STEPS.map((step) => ({ label: step.label, color: step.color }))} />,
  seawallZones: () => <AtlasLegend layer="seawallZones" en="Seawall Zones" kind="square" source={src("wra", ["129277"])} rows={single("seawallZones", "legend.atlas.seawallZone")} />,
  // 文化幣藝文消費點 G23（2026-10-24）
  // 原民會文化健康站 G20（2026-10-24）：實心＝站址、空心圈＝只到鄉鎮中心
  culturalHealthStations: () => <AtlasLegend layer="culturalHealthStations" en="Indigenous Cultural Health Stations" source={src("cip", ["157725"])} domain="atlasChsKind"
    rows={CULTURAL_HEALTH_KIND_OPTIONS.map((option) => ({ ...option, ring: option.value === "township_group" }))} />,
  tourServiceSites: () => <AtlasLegend layer="tourServiceSites" en="Tourist Service Sites" source={src("tourism", ["44055"])} domain="atlasServiceSiteClass" rows={TOUR_SERVICE_SITE_OPTIONS} />,
  tourVisitorStats: () => <AtlasLegend layer="tourVisitorStats" title="legend.atlas.titleVisitorStats" en="Visitors at Major Tourist Spots" source={src("tourism", ["8116"])} domain="atlasVisitorStep"
    rows={[...stepRows(VISITOR_STEPS), { labelKey: "legend.atlas.visitorIncomplete", color: ATLAS_OTHER_COLOR }]} />,
  cultureCoinVenues: () => <AtlasLegend layer="cultureCoinVenues" en="Culture Coin Venues" source={src("moc", ["177601"])} domain="atlasCultureCoin" rows={CULTURE_COIN_CATEGORY_OPTIONS} />,
  // 國營事業與國有資產 G16（2026-10-24）
  twcServiceOffices: () => <AtlasLegend layer="twcServiceOffices" en="TWC Offices" source={src("twc", ["86110"])} domain="atlasTwcOfficeType" rows={TWC_OFFICE_TYPE_OPTIONS} />,
  twcWaterFacilities: () => <AtlasLegend layer="twcWaterFacilities" en="TWC Water Facilities" source={src("twc", ["36602"])} domain="atlasTwcFacilityType" rows={TWC_FACILITY_TYPE_OPTIONS} />,
  taisugarSugarMills: () => <AtlasLegend layer="taisugarSugarMills" en="Taisugar Sugar Mills" source={src("taisugar", ["41592"])} rows={single("taisugarSugarMills", "legend.atlas.sugarMill")} />,
  statePropertyTenderListings: () => <AtlasLegend layer="statePropertyTenderListings" en="State Property for Tender" source={src("fnp", ["9659", "13152"])} domain="atlasTenderKind" rows={STATE_TENDER_KIND_OPTIONS} />,
  // 金融服務據點 G10（2026-10-24）
  atmSitesFisc: () => <AtlasLegend layer="atmSitesFisc" en="ATM Sites (FISC Roster)" source={src("fisc", ["24333"])} domain="atlasAtmInstitution" rows={ATM_INSTITUTION_OPTIONS} />,
  financialBranchesFisc: () => <AtlasLegend layer="financialBranchesFisc" en="Financial Institution Branches" source={src("fisc", ["24323"])} domain="atlasBranchCategory" rows={BRANCH_CATEGORY_OPTIONS} />,
  // 金融服務據點延伸 G10 延伸（2026-10-24）
  securitiesFuturesInstitutions: () => <AtlasLegend layer="securitiesFuturesInstitutions" en="Securities & Futures Offices" source={src("securitiesBodies", ["44723", "17480", "17481", "44656", "44657"])} domain="atlasSecuritiesType" rows={SECURITIES_TYPE_OPTIONS} />,
  postOfficeFxCounters: () => <AtlasLegend layer="postOfficeFxCounters" en="Post Offices Exchanging Foreign Cash" source={src("chunghwaPost", ["170638", "5950"])} rows={single("postOfficeFxCounters", "legend.atlas.postFxCounter")} />,
  insuranceInstitutions: () => <AtlasLegend layer="insuranceInstitutions" en="Insurers & Insurance Agencies" source={src("insuranceBodies", ["122361", "14516", "15326", "142715"])} domain="atlasInsuranceType" rows={INSURANCE_TYPE_OPTIONS} />,
};
