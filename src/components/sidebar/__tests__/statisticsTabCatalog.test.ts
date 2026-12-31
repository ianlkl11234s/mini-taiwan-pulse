import { COMPARISON_STATISTICS_KEYS } from '../../../data/comparisonStatisticsKeys';
import { describe, expect, it } from "vitest";
import { LAYER_MANIFEST } from "../../../data/layerManifest";
import { GB_STATISTICS_TAB_THEMES, KR_STATISTICS_TAB_THEMES, CA_STATISTICS_TAB_THEMES, IE_STATISTICS_TAB_THEMES, STATISTICS_TAB_CHOROPLETH_LAYER_KEYS, STATISTICS_TAB_THEMES, withoutStatisticsLayers } from "../layerCatalog";
import { MAIN_THEMES, getThemeLayerKeys } from "../../IconRailSidebar";
import { MOBILE_LAYER_PANELS, MOBILE_STATISTICS_ALL_OFF_KEYS } from "../../LayerSidebar";
import { FRANCE_THEMES, JAPAN_THEMES, LAYER_PANELS, SIMULATION_THEMES, UK_THEMES, KOREA_THEMES, CANADA_THEMES, IRELAND_THEMES, PHILIPPINES_THEMES, VIETNAM_THEMES, THAILAND_THEMES, INDONESIA_THEMES, UNITED_STATES_THEMES, NORWAY_THEMES, ESTONIA_THEMES, NETHERLANDS_THEMES, SWITZERLAND_THEMES, LUXEMBOURG_THEMES, AUSTRIA_THEMES, FINLAND_THEMES, DENMARK_THEMES, MALTA_THEMES, SINGAPORE_THEMES, CAMBODIA_THEMES, TIMOR_LESTE_THEMES, BRUNEI_THEMES, MALAYSIA_THEMES, INDIA_THEMES, LAOS_THEMES, MACAU_THEMES, HONGKONG_THEMES, PUERTO_RICO_THEMES, GUAM_THEMES, CHINA_THEMES, WORLD_THEMES, resolveLayerPanel, STATISTICS_MACRO_GROUPS, GB_STATISTICS_MACRO_GROUPS, KR_STATISTICS_MACRO_GROUPS, CA_STATISTICS_MACRO_GROUPS, IE_STATISTICS_MACRO_GROUPS } from "../layerPanels";
import { THEMES, TW_STATISTICS_CATALOG_THEMES } from "../layerCatalog";
import { EDUCATION_METRIC_KEYS, MARINE_STATISTICS_THEME_TITLE, TW_STATISTICS_PLACEMENT, TW_STATISTICS_THEME_TITLES } from "../../../data/statisticsTabThemes";
import { STATISTICS_RENDER_KEYS } from "../../../data/regionalStatisticsRecipes";
import { EDUCATION_PRESENTATION_VIEW_KEYS } from "../../../data/statisticsPresentationViews";
import { ENVIRONMENT_ENABLED_STATISTICS_KEYS } from "../../../data/environmentStatisticsRecipes";
import { DEMOGRAPHICS_ENABLED_STATISTICS_KEYS } from "../../../data/demographicsStatisticsRecipes";
import { ADDICTION_ENABLED_STATISTICS_KEYS } from "../../../data/addictionStatisticsRecipes";
import { LANDSLIDE_ENABLED_STATISTICS_KEYS } from "../../../data/landslideStatisticsRecipes";
import { ATLAS_ENABLED_STATISTICS_KEYS } from "../../../data/atlasStatisticsRecipes";
import { GB_ENABLED_STATISTICS_KEYS } from "../../../data/gbStatisticsRecipes";
import { KR_ENABLED_STATISTICS_KEYS } from "../../../data/krStatisticsRecipes";
import { CA_ENABLED_STATISTICS_KEYS } from "../../../data/caStatisticsRecipes";
import { IE_ENABLED_STATISTICS_KEYS } from "../../../data/ieStatisticsRecipes";
import { ELECTION_ENABLED_STATISTICS_KEYS } from "../../../data/electionStatisticsRecipes";

const GB_KEYS: ReadonlySet<string> = new Set(GB_ENABLED_STATISTICS_KEYS);
const KR_KEYS: ReadonlySet<string> = new Set(KR_ENABLED_STATISTICS_KEYS);
const CA_KEYS: ReadonlySet<string> = new Set(CA_ENABLED_STATISTICS_KEYS);
const IE_KEYS: ReadonlySet<string> = new Set(IE_ENABLED_STATISTICS_KEYS);
// 選舉統計放在 GIS「政治 Politics → 選舉」（與投開票所、議員選區同列），不進統計分頁。
const ELECTION_KEYS: ReadonlySet<string> = new Set(ELECTION_ENABLED_STATISTICS_KEYS);

const EXPECTED_THEME_STRUCTURE = [
  { title: "人口與教育 Population & Education", groups: ["戶籍人口", "電信人口", "年齡結構", "人口動態", "遷徙", "原住民", "外來人口", "教育與少子化", "原住民保留地", "新住民子女就學", "姓氏（戶籍）", "109 年普查常住人口", "原住民族別", "教育程度（戶籍）", "學校與升學（學年）", "終身學習與補習班"] },
  { title: "醫療與長照 Health & Care", groups: ["醫療與長照", "傳染病", "癌症", "癌症篩檢", "出生健康", "疫苗", "醫療利用", "死因統計", "健保參加", "身心障礙（健保第五、六類）"] },
  { title: "成癮與減害 Addiction & Harm Reduction", groups: ["疾病（HIV）", "執法（毒品、酒駕、地檢署）", "行為調查（吸菸、檳榔）", "服務據點"] },
  { title: "犯罪與治安 Crime & Safety", groups: ["刑案發生", "詐欺", "交通違規舉發（縣市）"] },
  { title: "體育運動 Sports", groups: ["體育經費", "運動參與"] },
  { title: "文化與藝文 Culture & Arts", groups: ["街頭藝人"] },
  { title: "政府與開放資料 Government & Open Data", groups: ["開放資料完整度（Day 18 NULL）"] },
  { title: "工作與所得 Work & Income", groups: ["戶籍村里／申報戶", "實際工作所在地", "居住地人力資源調查", "臺北市 12 區（月）"] },
  { title: "住宅與不動產 Housing & Property", groups: ["住宅存量與使用", "不動產總市值", "臺北市 12 區（月）", "實價登錄（買賣）", "國有資產", "國營事業資產", "行政執行拍賣"] },
  { title: "財稅與消費 Fiscal & Consumption", groups: ["地方財政", "所得", "營業與消費", "普查", "金融", "公司登記動態", "普查（鄉鎮）", "公司登記與產業", "金融服務可及性"] },
  { title: "公共運輸 Public Transport", groups: ["建置量", "使用與營運", "自行車（臺北市，民國 110 年）", "航空運輸", "運輸補助"] },
  { title: "道路與車輛 Roads & Vehicles", groups: ["車輛登記存量", "道路安全與監測", "駕照與停車"] },
  { title: "交通用地 Transport Land", groups: ["交通用地"] },
  { title: "農林漁牧 Agriculture, Forestry & Fisheries", groups: ["農地與設施", "作物生產", "畜牧用地", "畜牧飼養", "漁業生產", "水產養殖", "森林用地", "農村再生"] },
  { title: "環境與資源 Environment & Resources", groups: ["用水與供水", "住宅用電", "廢棄物與回收", "水質與污水", "空氣品質", "污染與公害", "環境治理", "用電：部門與機關", "用電：契約別（年）", "能源：再生能源", "能源：天然氣、油品與瓦斯價格", "能源：路燈用電", "國土利用現況", "行動通信基地臺"] },
  { title: "崩塌與水土保持 Landslides & Soil Conservation", groups: ["崩塌", "治山防災工程", "水土保持災害"] },
  { title: "災害風險 Disaster Risk", groups: ["土石流警戒", "社會脆弱度", "遺留坑洞"] },
  { title: MARINE_STATISTICS_THEME_TITLE, groups: ["海洋動物擱淺", "海洋廢棄物"] },
  { title: "地圖參考 Map Reference", groups: ["行政邊界"] },
];
const NON_EDUCATION_COMPARISON_KEYS = COMPARISON_STATISTICS_KEYS.filter(key => !key.startsWith('statsComparisonEducation'));
const layers = STATISTICS_TAB_THEMES.flatMap((theme) => theme.groups.flatMap((group) => group.layers));

const EXPECTED_LAYER_KEYS = [
  "statsLaborVillageIncomeMedian", "statsLaborCountyAnnualSalaryMedian", "statsLaborCountyLaborForce", "statsLaborCountyEmployment", "statsLaborCountyUnemployment", "statsLaborCountyNonLaborForce", "statsLaborCountyParticipationRate", "statsLaborCountyUnemploymentRate", "statsLaborCountyEmploymentByIndustry",
  ...DEMOGRAPHICS_ENABLED_STATISTICS_KEYS,
  "statsBirthsTownship",
  ...EDUCATION_PRESENTATION_VIEW_KEYS,
  "statsHealthHospitalCount", "statsHealthHospitalBedTotal", "statsHealthAcuteBedTotal", "statsHealthIcuBedTotal", "statsHealthHospiceBedTotal", "statsHealthHealthProfessionalTotal", "statsHealthWesternPhysicianCount", "statsHealthRegisteredNurseCount", "statsHealthNursingStaffListedAgeSexSum", "statsHealthCareWorkerListedSexSum", "statsHealthGeneralNursingHomeOpenBeds", "statsHealthPostpartumNursingHomeOpenBeds", "statsHealthPostpartumNursingHomeOpenInfantBeds", "statsHealthCareWorkerRegistration", "statsHealthMedicalInstitutionBedsPer10000Population", "statsHealthPracticingMedicalPersonnelPer10000Population",
  "statsHousingTotalCounty", "statsHousingOccupiedCounty", "statsHousingUnoccupiedCounty", "statsHousingOccasionalCounty", "statsHousingOtherUseCounty", "statsHousingUnusedCounty", "statsHousingResidenceOnlyCounty", "statsHousingMixedUseCounty", "statsHousingOccupiedPctCounty", "statsHousingUnusedPctCounty", "statsHousingTotalTownship", "statsHousingOccupiedTownship", "statsHousingUnoccupiedTownship", "statsHousingOccasionalTownship", "statsHousingOtherUseTownship", "statsHousingUnusedTownship", "statsHousingOccupiedPctTownship", "statsHousingUnusedPctTownship",
  "propertyValueAdmin",
  ...ADDICTION_ENABLED_STATISTICS_KEYS,
  "statsBusOperatingRouteLengthKm", "statsBusApprovedRouteCount", "statsUrbanBusOperatorCount", "statsBusOperatingVehicleCount", "statsBusAccessibleVehicleCount", "statsBusElectricVehicleCount", "statsBusOperatingTripCount", "statsBusOperatingVehicleKm", "statsTmrtStationOutboundCounty",
  "statsTaipeiUrbanRentalStations", "statsTaipeiUrbanRentalTrips", "statsTaipeiRiversideRentalStations", "statsTaipeiRiversideBicycles", "statsTaipeiRiversideRentalTrips",
  "statsA1AccidentCount", "statsA1DeathCount", "statsA1InjuryCount", "statsTaipeiTrafficViolationCitations", "statsTaichungRoadNoiseMonitoringStations",
  "statsOffstreetSmallCarParkingSpacesCount", "statsOnstreetSmallCarParkingSpacesCount", "statsMotorcycleRegisteredCount", "statsAutomobileRegisteredCount", "statsAutomobileLicenseHoldersCount", "statsMotorcycleLicenseHoldersCount",
  "statsAirportTakeoffsLandings", "statsAirportPassengerMovements", "statsAirportCargoTonnes", "statsTaoyuanAirportArrivals", "statsTaoyuanAirportDepartures", "statsTaoyuanAirportTransit", "statsTaoyuanAirportPassengerMovements",
  "statsMaritimeSubsidyCounty", "statsCivilAeronauticsSubsidyCounty",
  "statsRoadLandAreaTownship", "statsRailLandAreaTownship", "statsAirportLandAreaTownship", "statsPortLandAreaTownship",
  "statsPaddyLandAreaTownship", "statsDryFieldAreaTownship", "statsOrchardAreaTownship", "statsAgriculturalFacilityAreaTownship",
  "statsRiceHarvest", "statsCropPlantedAreaTownship", "statsCropHarvestedAreaTownship", "statsCropProductionTownship", "statsCropYieldTownship",
  "statsLivestockBuildingAreaTownship", "statsPastureAreaTownship", "statsLivestockFarmCountTownship", "statsLivestockHeadCountTownship",
  "statsFisheryProductionCounty", "statsFisheryProductionValueCounty", "statsAquacultureLandAreaTownship", "statsAquacultureAreaCounty",
  "statsConiferForestAreaTownship", "statsBroadleafForestAreaTownship", "statsBambooForestAreaTownship", "statsMixedForestAreaTownship",
  "statsPigWaterCounty", "statsWaterSupplyHistorical", "statsResidentialElectricity",
  "statsWasteCounty", "statsRecyclingCounty", "statsWasteRecyclingRate",
  ...ENVIRONMENT_ENABLED_STATISTICS_KEYS,
  ...LANDSLIDE_ENABLED_STATISTICS_KEYS,
  // 英國、南韓、加拿大統計（gb／kr／ca 家族）在各自國家的統計分頁，不在台灣的。
  // 選舉統計（election 家族）在 GIS「政治 Politics → 選舉」，不在統計分頁。
  ...ATLAS_ENABLED_STATISTICS_KEYS.filter((key) => !GB_KEYS.has(key) && !KR_KEYS.has(key) && !CA_KEYS.has(key) && !IE_KEYS.has(key) && !ELECTION_KEYS.has(key)),
  "countyBoundary", "townshipBoundary",
];

describe("STATISTICS_TAB_THEMES", () => {
  it("以十九個使用者主題（依 5 個大分類排序）與一致的小群組呈現", () => {
    expect(STATISTICS_TAB_THEMES.map((theme) => ({
      title: theme.title,
      groups: theme.groups.map((group) => group.title),
    }))).toEqual(EXPECTED_THEME_STRUCTURE);
  });

  it("只聚合目前已接線的行政區統計與邊界圖層，且沒有重複", () => {
    const keys = layers.map((layer) => layer.key);
    expect([...keys].sort()).toEqual([...EXPECTED_LAYER_KEYS, ...NON_EDUCATION_COMPARISON_KEYS].sort());
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("顯示文字仍由既有 manifest 派生", () => {
    for (const layer of layers) {
      const manifest = LAYER_MANIFEST[layer.key];
      expect(manifest.section).not.toBeNull();
      if (manifest.section !== null) expect(layer.label).toBe(manifest.label);
    }
  });

  it("All Off scope 只包含統計入口的圖層", () => {
    expect(getThemeLayerKeys(STATISTICS_TAB_THEMES).sort()).toEqual([...EXPECTED_LAYER_KEYS, ...NON_EDUCATION_COMPARISON_KEYS].sort());
  });

  it("將衍生比較留在各原始主題與子群，而非另開比較清單", () => {
    const group = (themeTitle: string, groupTitle: string) => STATISTICS_TAB_THEMES
      .find(theme => theme.title === themeTitle)?.groups.find(candidate => candidate.title === groupTitle)?.layers.map(layer => layer.key) ?? [];
    expect(group("道路與車輛 Roads & Vehicles", "道路安全與監測")).toEqual(expect.arrayContaining([
      "statsComparisonA1DeathCountPer10000Residents", "statsComparisonA2AccidentCountPerKm2",
    ]));
    expect(group("道路與車輛 Roads & Vehicles", "車輛登記存量")).toContain("statsComparisonAutomobileRegisteredCountPer10000Residents");
    expect(group("道路與車輛 Roads & Vehicles", "駕照與停車")).toContain("statsComparisonOffstreetSmallCarParkingSpacesCountPer10000Residents");
    expect(group("公共運輸 Public Transport", "建置量").some(key => key.startsWith("statsComparison"))).toBe(true);
    expect(group("交通用地 Transport Land", "交通用地").some(key => key.startsWith("statsComparison"))).toBe(true);
    expect(group("醫療與長照 Health & Care", "醫療與長照").some(key => key.startsWith("statsComparison"))).toBe(true);
    expect(group("住宅與不動產 Housing & Property", "住宅存量與使用").some(key => key.startsWith("statsComparison"))).toBe(true);
    // 成癮與減害：同群組成員相鄰、原始數與縣市在前（群組列只在第一個成員渲染）；第二級毒品／毒防中心不接。
    const services = group("成癮與減害 Addiction & Harm Reduction", "服務據點");
    expect(services.slice(0, 4)).toEqual(["statsNeedleEducationStationsCounty", "statsNeedleEducationStationsPer100kCounty", "statsNeedleEducationStationsTownship", "statsNeedleEducationStationsPer100kTownship"]);
    expect(services).toHaveLength(48);
    // 地檢署：轄區層（primary）是群組列 lead，排在縣市退化版前面。
    const enforcement = group("成癮與減害 Addiction & Harm Reduction", "執法（毒品、酒駕、地檢署）");
    expect(enforcement.indexOf("statsProsecutorDrugNewCasesDistrict")).toBeLessThan(enforcement.indexOf("statsProsecutorDrugNewCasesCounty"));
    expect(group("成癮與減害 Addiction & Harm Reduction", "疾病（HIV）")).toEqual(["statsHivNewCasesCounty", "statsHivPer100kCounty", "statsHivCasesTownship", "statsHivPer100kYearTownship"]);
    expect(group("成癮與減害 Addiction & Harm Reduction", "執法（毒品、酒駕、地檢署）")).not.toContain("statsDrugGrade2SuspectsCounty");
    expect(services).not.toContain("statsDrugPreventionCentersCounty");
    // 崩塌與水土保持：筆數在面積前（群組列只在第一個成員渲染）；崩塌地處理面積（疑混單位離群值）不接。
    expect(group("崩塌與水土保持 Landslides & Soil Conservation", "崩塌")).toEqual(["statsLandslideCountCounty", "statsLandslideAreaCounty"]);
    expect(group("崩塌與水土保持 Landslides & Soil Conservation", "治山防災工程")).toEqual(["statsSlopeWorksCostCounty"]);
    // atlas 批次：同群組成員相鄰、原始數／縣市在前（群組列只在第一個成員渲染）。
    expect(group("醫療與長照 Health & Care", "傳染病")).toEqual(["statsHealthTbNewCases", "statsHealthTbNewCasesPer100kHrp", "statsHealthTbNewCasesTownship", "statsHealthTbIncidencePer100kTownship", "statsHealthTbDeaths", "statsHealthTbDeathRate", "statsHealthNotifiableCasesTownship", "statsHealthNotifiableRatePer100kTownship", "statsHealthNotifiableCasesCounty", "statsHealthNotifiableRatePer100kCounty"]);
    expect(group("醫療與長照 Health & Care", "癌症篩檢")).toEqual(["statsHealthBreastScreening2yr", "statsHealthCervicalScreening3yr", "statsHealthColorectalScreening2yr"]);
    expect(group("財稅與消費 Fiscal & Consumption", "地方財政")).toEqual(["statsFiscalLocalRevenue", "statsFiscalLocalExpenditure"]);
    expect(group("人口與教育 Population & Education", "原住民保留地")).toEqual(["statsIndigenousReservedLandParcels", "statsIndigenousReservedLandArea"]);
    expect(group("農林漁牧 Agriculture, Forestry & Fisheries", "農村再生")).toEqual(["statsRuralRegenTraining"]);
    expect(group("災害風險 Disaster Risk", "社會脆弱度")[0]).toBe("statsSocialVulnerabilityCompositeCounty");
    expect(group(MARINE_STATISTICS_THEME_TITLE, "海洋動物擱淺")).toEqual(["statsCetaceanStrandedCounty", "statsCetaceanStrandedAliveCounty", "statsCetaceanStrandedDeadCounty", "statsSeaTurtleStrandedCounty", "statsSeaTurtleStrandedAliveCounty", "statsSeaTurtleStrandedDeadCounty"]);
    // 環境統計：raw 必在 ratio 之前（toggle 只在第一個成員渲染）。
    const pollution = group("環境與資源 Environment & Resources", "污染與公害");
    expect(pollution.indexOf("statsComplaintsCounty")).toBeLessThan(pollution.indexOf("statsComplaintsPer10kDerivedCounty"));
    // 人口統計：縣市→鄉鎮→村里，群組列（第一個成員）預設縣市層級（村里 80MB 界線不會因展開群組而預載）。
    const ageStructure = group("人口與教育 Population & Education", "年齡結構");
    expect(ageStructure[0]).toBe("statsDemographicsCountyPopAge0To14");
    expect(ageStructure.indexOf("statsDemographicsCountyShareAge65Plus")).toBeLessThan(ageStructure.indexOf("statsDemographicsTownshipShareAge65Plus"));
    expect(ageStructure.indexOf("statsDemographicsTownshipShareAge65Plus")).toBeLessThan(ageStructure.indexOf("statsDemographicsVillageShareAge65Plus"));
    expect(group("人口與教育 Population & Education", "戶籍人口")).toHaveLength(12);
    expect(group("人口與教育 Population & Education", "原住民")).toContain("statsDemographicsVillageIndigenousShare");
    // 既有每月出生數併入同名「人口動態」小群組末尾
    expect(group("人口與教育 Population & Education", "人口動態").slice(-1)).toEqual(["statsBirthsTownship"]);
    expect(group("人口與教育 Population & Education", "外來人口")).toContain("statsDemographicsCountyNaturalizationCount");
    expect(group("環境與資源 Environment & Resources", "環境治理")).toEqual(expect.arrayContaining(["statsEnvInspectionsCounty", "statsEnvFineRateCounty"]));
    expect(group("環境與資源 Environment & Resources", "廢棄物與回收")).toEqual(expect.arrayContaining(["statsWasteGeneratedCounty", "statsRecyclingPer10kCounty", "statsResponsibleEnterprisesCounty"]));
    expect(group("環境與資源 Environment & Resources", "廢棄物與回收")).toEqual(expect.arrayContaining([
      "statsComparisonWasteTotalVehiclesPerKm2", "statsComparisonWasteRecyclingVehiclesPer10000Residents",
    ]));
  });
});

describe("Layers 與 Statistics 分頁", () => {
  it("mobile 與桌機同一份四入口（圖層／統計／世界／模擬）；各國圖層主題樹＋世界＋模擬合起來涵蓋全部非統計主題，統計頁仍使用專屬索引", () => {
    const statisticsDataTitles = new Set(TW_STATISTICS_THEME_TITLES);
    // 英國統計的完整目錄主題（人口統計／社經統計／住宅統計）只有統計面，從英國圖層頁濾掉。
    const gbStatisticsDataTitles = new Set(THEMES.filter(theme => theme.country === "GB" && theme.groups.every(group => group.layers.every(layer => GB_KEYS.has(layer.key)))).map(theme => theme.title));
    expect(MOBILE_LAYER_PANELS).toBe(LAYER_PANELS);
    expect(LAYER_PANELS.map(panel => panel.shortTitle)).toEqual(["圖層", "統計", "世界", "模擬"]);
    expect(LAYER_PANELS.find(panel => panel.id === "statistics")!.themes).toBe(STATISTICS_TAB_THEMES);
    // 南韓統計的完整目錄主題（人口統計／社經統計）同樣只有統計面。
    const krStatisticsDataTitles = new Set(THEMES.filter(theme => theme.country === "KR" && theme.groups.every(group => group.layers.every(layer => KR_KEYS.has(layer.key)))).map(theme => theme.title));
    // 加拿大統計的完整目錄主題（人口統計／社經統計）同樣只有統計面。
    const caStatisticsDataTitles = new Set(THEMES.filter(theme => theme.country === "CA" && theme.groups.every(group => group.layers.every(layer => CA_KEYS.has(layer.key)))).map(theme => theme.title));
    // 愛爾蘭統計的完整目錄主題（人口統計／社經統計）同樣只有統計面。
    const ieStatisticsDataTitles = new Set(THEMES.filter(theme => theme.country === "IE" && theme.groups.every(group => group.layers.every(layer => IE_KEYS.has(layer.key)))).map(theme => theme.title));
    const nonStatisticsTitles = THEMES.filter(theme => !(theme.country === "TW" ? statisticsDataTitles : theme.country === "KR" ? krStatisticsDataTitles : theme.country === "CA" ? caStatisticsDataTitles : theme.country === "IE" ? ieStatisticsDataTitles : gbStatisticsDataTitles).has(theme.title)).map(theme => theme.title).sort();
    expect([...MAIN_THEMES, ...WORLD_THEMES, ...JAPAN_THEMES, ...FRANCE_THEMES, ...UK_THEMES, ...KOREA_THEMES, ...CANADA_THEMES, ...IRELAND_THEMES, ...PHILIPPINES_THEMES, ...VIETNAM_THEMES, ...THAILAND_THEMES, ...INDONESIA_THEMES, ...UNITED_STATES_THEMES, ...NORWAY_THEMES, ...ESTONIA_THEMES, ...NETHERLANDS_THEMES, ...SWITZERLAND_THEMES, ...LUXEMBOURG_THEMES, ...AUSTRIA_THEMES, ...FINLAND_THEMES, ...DENMARK_THEMES, ...MALTA_THEMES, ...SINGAPORE_THEMES, ...CAMBODIA_THEMES, ...TIMOR_LESTE_THEMES, ...BRUNEI_THEMES, ...MALAYSIA_THEMES, ...INDIA_THEMES, ...LAOS_THEMES, ...MACAU_THEMES, ...HONGKONG_THEMES, ...PUERTO_RICO_THEMES, ...GUAM_THEMES, ...CHINA_THEMES, ...SIMULATION_THEMES].map(theme => theme.title).sort()).toEqual(nonStatisticsTitles);
    expect(new Set(MOBILE_STATISTICS_ALL_OFF_KEYS)).toEqual(new Set([...STATISTICS_RENDER_KEYS, ...getThemeLayerKeys(STATISTICS_TAB_THEMES), ...getThemeLayerKeys(GB_STATISTICS_TAB_THEMES), ...getThemeLayerKeys(KR_STATISTICS_TAB_THEMES), ...getThemeLayerKeys(CA_STATISTICS_TAB_THEMES), ...getThemeLayerKeys(IE_STATISTICS_TAB_THEMES)]));
  });

  it("統計入口依國家：台灣與 develop 相同、英國人口／社經／住宅／農業、南韓、加拿大與愛爾蘭人口／社經、日本法國未涵蓋", () => {
    const tw = resolveLayerPanel("statistics", "TW");
    expect(tw.covered).toBe(true);
    expect(tw.themes).toBe(STATISTICS_TAB_THEMES);
    expect(tw.macroGroups).toBe(STATISTICS_MACRO_GROUPS);
    const gb = resolveLayerPanel("statistics", "GB");
    expect(gb.covered).toBe(true);
    expect(gb.macroGroups).toBe(GB_STATISTICS_MACRO_GROUPS);
    expect(gb.themes.map((theme) => ({ country: theme.country, title: theme.title, groups: theme.groups.map((group) => group.title) }))).toEqual([
      { country: "GB", title: "人口", groups: ["年中人口推估", "城鄉"] },
      { country: "GB", title: "社經", groups: ["英格蘭（IoD2025）", "威爾斯（WIMD 2025）", "蘇格蘭（SIMD 2020v2）", "北愛爾蘭（NIMDM 2017）"] },
      { country: "GB", title: "住宅", groups: ["房價（UK HPI）", "租金（PIPR）"] },
      { country: "GB", title: "農業", groups: ["作物面積"] },
    ]);
    expect(getThemeLayerKeys(gb.themes).sort()).toEqual([...GB_ENABLED_STATISTICS_KEYS].sort());
    for (const country of ["JP", "FR"] as const) {
      const panel = resolveLayerPanel("statistics", country);
      expect(panel.covered).toBe(false);
      expect(panel.themes).toEqual([]);
    }
    // 英國統計面不出現在英國圖層頁
    for (const key of GB_ENABLED_STATISTICS_KEYS) expect(getThemeLayerKeys(UK_THEMES)).not.toContain(key);
    const kr = resolveLayerPanel("statistics", "KR");
    expect(kr.covered).toBe(true);
    expect(kr.macroGroups).toBe(KR_STATISTICS_MACRO_GROUPS);
    expect(kr.themes.map((theme) => ({ country: theme.country, title: theme.title, groups: theme.groups.map((group) => group.title) }))).toEqual([
      { country: "KR", title: "人口", groups: ["住民登錄人口（2026-09）", "人口密度與高齡化（2024）", "首爾生活人口（2026-07）"] },
      { country: "KR", title: "社經", groups: ["家戶與住宅（2024）", "事業體（2024）"] },
      { country: "KR", title: "公共安全", groups: ["火災（2021–2023）", "交通事故（2025）"] },
    ]);
    expect(getThemeLayerKeys(kr.themes).sort()).toEqual([...KR_ENABLED_STATISTICS_KEYS].sort());
    // 南韓統計面不出現在南韓圖層頁
    for (const key of KR_ENABLED_STATISTICS_KEYS) expect(getThemeLayerKeys(KOREA_THEMES)).not.toContain(key);
    const ca = resolveLayerPanel("statistics", "CA");
    expect(ca.covered).toBe(true);
    expect(ca.macroGroups).toBe(CA_STATISTICS_MACRO_GROUPS);
    expect(ca.themes.map((theme) => ({ country: theme.country, title: theme.title, groups: theme.groups.map((group) => group.title) }))).toEqual([
      { country: "CA", title: "人口", groups: ["人口（2021 普查）", "年齡結構（2021 普查）"] },
      { country: "CA", title: "社經", groups: ["家戶與所得（2021 普查）", "勞動力（2021 普查）"] },
    ]);
    expect(getThemeLayerKeys(ca.themes).sort()).toEqual([...CA_ENABLED_STATISTICS_KEYS].sort());
    // 加拿大統計面不出現在加拿大圖層頁
    for (const key of CA_ENABLED_STATISTICS_KEYS) expect(getThemeLayerKeys(CANADA_THEMES)).not.toContain(key);
    // 菲律賓第 0–1 波沒有統計：統計入口不涵蓋
    expect(resolveLayerPanel("statistics", "PH").covered).toBe(false);
    // 越南第 0–1 波同樣沒有統計
    expect(resolveLayerPanel("statistics", "VN").covered).toBe(false);
    // 泰國第 0 波同樣沒有統計
    expect(resolveLayerPanel("statistics", "TH").covered).toBe(false);
    // 印尼第 0–4 波同樣沒有統計
    expect(resolveLayerPanel("statistics", "ID").covered).toBe(false);
    // 中國第 0–1 波（站主限定）同樣沒有統計
    expect(resolveLayerPanel("statistics", "CN").covered).toBe(false);
    const ie = resolveLayerPanel("statistics", "IE");
    expect(ie.covered).toBe(true);
    expect(ie.macroGroups).toBe(IE_STATISTICS_MACRO_GROUPS);
    expect(ie.themes.map((theme) => ({ country: theme.country, title: theme.title, groups: theme.groups.map((group) => group.title) }))).toEqual([
      { country: "IE", title: "人口", groups: ["人口（2022 普查）", "年齡結構（2022 普查）"] },
      { country: "IE", title: "社經", groups: ["家戶與住宅（2022 普查）", "租金（RTB）", "教育與勞動（2022 普查）"] },
    ]);
    expect(getThemeLayerKeys(ie.themes).sort()).toEqual([...IE_ENABLED_STATISTICS_KEYS].sort());
    // 愛爾蘭統計面不出現在愛爾蘭圖層頁
    for (const key of IE_ENABLED_STATISTICS_KEYS) expect(getThemeLayerKeys(IRELAND_THEMES)).not.toContain(key);
  });

  it("中文統計主題只出現在 Statistics，原有一般圖層仍保留", () => {
    const mainKeys = getThemeLayerKeys(MAIN_THEMES);
    const statisticsKeys = getThemeLayerKeys(STATISTICS_TAB_THEMES);
    for (const key of EDUCATION_PRESENTATION_VIEW_KEYS) {
      expect(mainKeys).not.toContain(key);
      expect(statisticsKeys).toContain(key);
    }
    for (const key of COMPARISON_STATISTICS_KEYS.filter(key => key.startsWith('statsComparisonEducation'))) {
      expect(mainKeys).not.toContain(key);
      expect(statisticsKeys).not.toContain(key);
    }
    for (const key of COMPARISON_STATISTICS_KEYS) expect(mainKeys).not.toContain(key);
    expect(mainKeys).toContain("countyBoundary");
    expect(mainKeys).toContain("townshipBoundary");
    expect(mainKeys).not.toContain("statsCrimeDrugCasesTownship");
    expect(mainKeys).not.toContain("propertyValueAdmin");
  });

  it("以共享 membership 從一般 Layers 排除統計面，保留行政邊界參考", () => {
    // 統計比較（測試環境＝DEV，已列進統計入口）也是統計面
    expect(STATISTICS_TAB_CHOROPLETH_LAYER_KEYS).toEqual(new Set([...EXPECTED_LAYER_KEYS.filter((key) => key !== "countyBoundary" && key !== "townshipBoundary"), ...NON_EDUCATION_COMPARISON_KEYS, ...GB_ENABLED_STATISTICS_KEYS, ...KR_ENABLED_STATISTICS_KEYS, ...CA_ENABLED_STATISTICS_KEYS, ...IE_ENABLED_STATISTICS_KEYS]));
    const filtered = withoutStatisticsLayers([
      { title: "混合主題", country: "TW", groups: [{ title: "資料", layers: layers.filter((layer) => ["statsBirthsTownship", "countyBoundary"].includes(layer.key)) }] },
    ]);
    expect(filtered).toEqual([
      { title: "混合主題", country: "TW", groups: [{ title: "資料", layers: [layers.find((layer) => layer.key === "countyBoundary")] }] },
    ]);
  });
});

describe("統計入口與完整目錄同一套分類（TWL-12 甲案）", () => {
  const keysOf = (theme: { groups: { layers: { key: string }[] }[] }) => theme.groups.flatMap((group) => group.layers.map((layer) => layer.key));
  const educationMetricKeys = new Set<string>([...EDUCATION_METRIC_KEYS, ...COMPARISON_STATISTICS_KEYS.filter((key) => key.startsWith("statsComparisonEducation"))]);

  it("完整目錄的台灣統計主題＝統計入口主題（不含地圖參考），順序與群組相同", () => {
    expect(TW_STATISTICS_CATALOG_THEMES.map((theme) => theme.title)).toEqual([...TW_STATISTICS_THEME_TITLES]);
    expect(STATISTICS_TAB_THEMES.map((theme) => theme.title)).toEqual([...TW_STATISTICS_THEME_TITLES, "地圖參考 Map Reference"]);
    for (const [index, catalog] of TW_STATISTICS_CATALOG_THEMES.entries()) {
      const tab = STATISTICS_TAB_THEMES[index]!;
      expect(catalog.groups.map((group) => group.title), catalog.title).toEqual(tab.groups.map((group) => group.title));
      // 完整目錄只比統計入口多列教育 view 背後的指標
      expect(keysOf(catalog).filter((key) => !educationMetricKeys.has(key)), catalog.title).toEqual(keysOf(tab));
    }
  });

  it("教育 view 背後的指標只在完整目錄「人口與教育 › 教育與少子化」", () => {
    const tabKeys = new Set(STATISTICS_TAB_THEMES.flatMap(keysOf));
    for (const key of educationMetricKeys) {
      expect(tabKeys.has(key), key).toBe(false);
      expect(TW_STATISTICS_PLACEMENT[key], key).toEqual({ theme: "人口與教育 Population & Education", group: "教育與少子化" });
    }
  });

  it("每個台灣統計層的 manifest section＝統計入口位置", () => {
    for (const key of TW_STATISTICS_CATALOG_THEMES.flatMap(keysOf)) {
      expect(LAYER_MANIFEST[key as keyof typeof LAYER_MANIFEST]?.section, key).toEqual(TW_STATISTICS_PLACEMENT[key]);
    }
  });

  it("統計「海洋」與台灣圖層「海洋 Marine」是不同主題，圖層頁的海洋不會被當成統計濾掉", () => {
    expect(MARINE_STATISTICS_THEME_TITLE).not.toBe("海洋 Marine");
    expect(MAIN_THEMES.some((theme) => theme.title === "海洋 Marine")).toBe(true);
  });
});

describe("選舉統計放在政治主題", () => {
  it("併進 GIS「政治 Politics → 選舉」群組（點位圖層之後），一般 Layers 保留、統計目錄不另開同名主題", () => {
    const politics = MAIN_THEMES.filter((theme) => theme.title === "政治 Politics");
    expect(politics).toHaveLength(1);
    const election = politics[0]!.groups.find((group) => group.title === "選舉")!;
    const keys = election.layers.map((layer) => layer.key);
    expect(keys.slice(0, 2)).toEqual(["electionEvents2026", "pollingStations2024"]);
    expect(keys.filter((key) => ELECTION_KEYS.has(key)).sort()).toEqual([...ELECTION_ENABLED_STATISTICS_KEYS].sort());
    expect(THEMES.filter((theme) => theme.title === "政治 Politics")).toHaveLength(1);
    expect(TW_STATISTICS_CATALOG_THEMES.some((theme) => theme.title === "政治 Politics")).toBe(false);
    // 一屆選舉一列：五個群組各有一個 lead，預設＝最高黨・縣市（公投＝同意票比率・縣市）
    const leads = election.layers.filter((layer) => layer.variant?.lead).map((layer) => layer.key);
    expect(leads).toEqual(["statsElectionPresidentTopPartyCounty", "statsElectionLegislatorPartyTopPartyCounty", "statsElectionMayorTopPartyCounty", "statsElectionCouncilorPartyTopPartyCounty", "statsElectionReferendumAgreeRateCounty"]);
  });
});
