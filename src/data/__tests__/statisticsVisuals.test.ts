import { describe, expect, it } from 'vitest';
import {
  Baby, BedDouble, Beef, Bike, Bus, Car, ChartNoAxesCombined, Droplets, Fish,
  Briefcase, GraduationCap, HeartHandshake, Hospital, House, Plane, Presentation,
  Recycle, Route, School, Shield, Ship, Stethoscope, Trash2, Trees, TriangleAlert,
  Volume2, Wheat, Zap, Users, HousePlus, CalendarClock,
  Ribbon, Pill, Wine, Gavel, Cigarette, Leaf, Syringe, TestTube, Smartphone, Mountain, Construction,
  Microscope, Brain, Landmark, CreditCard, PiggyBank, Feather, Sprout, Dumbbell, CloudRain, ShieldAlert, Turtle, Anchor,
} from 'lucide-react';
import { LAYER_MANIFEST } from '../layerManifest';
import { STATISTICS_KEYS, STATISTICS_RECIPES, STATISTICS_RENDER_KEYS, statisticsRenderRecipe } from '../regionalStatisticsRecipes';
import { getStatisticsVisual, statisticsVisualColors } from '../statisticsVisuals';

const luminance = (hex: string) => {
  const channels = [1, 3, 5].map(index => Number.parseInt(hex.slice(index, index + 2), 16) / 255);
  const linear = channels.map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
};

describe('getStatisticsVisual', () => {
  it.each([
    ['教育學校', 'statsEducationCountyInstitutionCount', undefined, undefined, School],
    ['教育教師', 'statsEducationCountyTeacherCount', undefined, undefined, Presentation],
    ['教育學生', 'statsEducationCountyStudentCount', undefined, undefined, GraduationCap],
    ['醫療機構', 'statsHealthHospitalCount', undefined, undefined, Hospital],
    ['醫療病床', 'statsHealthHospitalBedTotal', undefined, undefined, BedDouble],
    ['醫療人員', 'statsHealthWesternPhysicianCount', undefined, undefined, Stethoscope],
    ['長照', 'statsHealthCareWorkerRegistration', undefined, undefined, HeartHandshake],
    ['住宅', 'statsHousingOccupiedCounty', undefined, undefined, House],
    ['工作與所得', 'statsLaborCountyEmployment', undefined, undefined, Briefcase],
    ['公車', 'statsBusOperatingTripCount', undefined, undefined, Bus],
    ['自行車', 'statsTaipeiUrbanRentalTrips', undefined, undefined, Bike],
    ['汽車', 'statsAutomobileRegisteredCount', undefined, undefined, Car],
    ['機場', 'statsAirportCargoTonnes', undefined, undefined, Plane],
    ['航港', 'statsMaritimeSubsidyCounty', undefined, undefined, Ship],
    ['事故', 'statsA1AccidentCount', undefined, undefined, TriangleAlert],
    ['農業', 'statsCropProductionTownship', undefined, undefined, Wheat],
    ['畜牧', 'statsLivestockHeadCountTownship', undefined, undefined, Beef],
    ['漁業', 'statsFisheryProductionCounty', undefined, undefined, Fish],
    ['林業', 'statsBambooForestAreaTownship', undefined, undefined, Trees],
    ['回收', 'statsRecyclingCounty', undefined, undefined, Recycle],
    ['廢棄物', 'statsWasteCounty', undefined, undefined, Trash2],
    ['電力', 'statsResidentialElectricity', undefined, undefined, Zap],
    ['供水', 'statsWaterSupplyHistorical', undefined, undefined, Droplets],
    ['出生', 'statsBirthsTownship', undefined, undefined, Baby],
    ['道路', 'statsRoadLandAreaTownship', undefined, undefined, Route],
    ['噪音', 'statsTaichungRoadNoiseMonitoringStations', undefined, undefined, Volume2],
    ['治安', 'unknown', '犯罪率', '治安', Shield],
    ['HIV', 'statsHivNewCasesCounty', undefined, undefined, Ribbon],
    ['毒品嫌疑犯', 'statsDrugSuspectsPer100kCounty', undefined, undefined, Pill],
    ['酒駕', 'statsDuiEnforcementCounty', undefined, undefined, Wine],
    ['地檢署', 'statsProsecutorDrugNewCasesCounty', undefined, undefined, Gavel],
    ['吸菸率', 'statsAdultSmokingRateCounty', undefined, undefined, Cigarette],
    ['嚼檳榔率', 'statsAdultBetelRateCounty', undefined, undefined, Leaf],
    ['清潔針具據點', 'statsNeedleEducationStationsTownship', undefined, undefined, Syringe],
    ['HIV 篩檢點', 'statsHivTestingSitesPer100kCounty', undefined, undefined, TestTube],
    ['網路成癮服務', 'statsInternetAddictionServicesCounty', undefined, undefined, Smartphone],
    ['崩塌', 'statsLandslideAreaCounty', undefined, undefined, Mountain],
    ['治山防災工程', 'statsSlopeWorksCostCounty', undefined, undefined, Construction],
    ['水土保持災害損失', 'statsSwcDisasterLossCounty', undefined, undefined, TriangleAlert],
    ['結核病', 'statsHealthTbIncidencePer100kTownship', undefined, undefined, Microscope],
    ['癌症發生', 'statsHealthCancerIncidenceAsr', undefined, undefined, Ribbon],
    ['精神疾病門診', 'statsHealthMentalOutpatientPer1000', undefined, undefined, Brain],
    ['縣市政府歲入', 'statsFiscalLocalRevenue', undefined, undefined, Landmark],
    ['信用卡消費', 'statsCreditCardResidentAmount', undefined, undefined, CreditCard],
    ['存放款', 'statsBankDeposits', undefined, undefined, PiggyBank],
    ['原住民保留地', 'statsIndigenousReservedLandArea', undefined, undefined, Feather],
    ['農村再生', 'statsRuralRegenTraining', undefined, undefined, Sprout],
    ['體育經費', 'statsSportsBudgetTotal', undefined, undefined, Dumbbell],
    ['土石流警戒', 'statsDebrisFlowAlertStreamsCounty', undefined, undefined, CloudRain],
    ['社會脆弱度', 'statsSocialVulnerabilityCompositeCounty', undefined, undefined, ShieldAlert],
    ['海龜擱淺', 'statsSeaTurtleStrandedCounty', undefined, undefined, Turtle],
    ['廢漁具', 'statsMarineDebrisFishingGearTonnesCounty', undefined, undefined, Anchor],
    ['fallback', 'unknown', undefined, undefined, ChartNoAxesCombined],
  ])('%s uses a semantic icon', (_name, key, label, group, icon) => {
    expect(getStatisticsVisual(key, label, group).icon).toBe(icon);
  });

  it('keeps raw and derived metrics in the same semantic theme', () => {
    expect(getStatisticsVisual('statsEducationCountyStudentCount').theme).toBe(getStatisticsVisual('statsComparisonEducationStudentCountPerKm2').theme);
    expect(getStatisticsVisual('statsHealthHospitalBedTotal').theme).toBe(getStatisticsVisual('statsComparisonHospitalBedTotalPerKm2Township').theme);
    expect(getStatisticsVisual('statsHousingUnoccupiedCounty').theme).toBe(getStatisticsVisual('statsComparisonHousingUnoccupiedSharePctCounty').theme);
    expect(getStatisticsVisual('statsBusOperatingTripCount').theme).toBe(getStatisticsVisual('statsComparisonBusOperatingTripCountPerKm2').theme);
  });

  it('uses sequential palettes with at least five ordered classes', () => {
    for (const key of STATISTICS_KEYS) {
      const recipe = STATISTICS_RECIPES[key]!;
      const colors = getStatisticsVisual(key, recipe.label).colors;
      expect(colors.length).toBeGreaterThanOrEqual(5);
      for (let index = 1; index < colors.length; index += 1) {
        expect(luminance(colors[index - 1]!)).toBeGreaterThan(luminance(colors[index]!));
      }
    }
  });

  it('routes environment statistics to BuPu and water utilities to GnBu, never transport or fallback', () => {
    expect(getStatisticsVisual('statsMotorArrivalRateCounty', '機車定檢到檢率').theme).toBe('環境');
    expect(getStatisticsVisual('statsComplaintsCounty', '公害陳情案件數').theme).toBe('環境');
    expect(getStatisticsVisual('statsBodDischargedPerKm2County', '廢（污）水 BOD 排放量每平方公里').theme).toBe(getStatisticsVisual('statsBodDischargedCounty').theme);
    expect(getStatisticsVisual('statsTapWaterFailuresCounty', '自來水不合格件數').theme).toBe('公用事業');
    expect(getStatisticsVisual('statsSewerConnectionCounty', '公共污水下水道用戶接管普及率').theme).toBe('公用事業');
    // 既有層不因新增 key 映射而改道
    expect(getStatisticsVisual('statsWaterSupplyHistorical').icon).toBe(Droplets);
    expect(getStatisticsVisual('statsWasteCounty').icon).toBe(Trash2);
  });

  it('routes demographics to the RdPu population theme by key prefix, never births/utilities or red–green', () => {
    expect(getStatisticsVisual('statsDemographicsCountyPopulationTotal', '戶籍人口數').theme).toBe('人口');
    expect(getStatisticsVisual('statsDemographicsTownshipShareAge65Plus', '65 歲以上人口占比').theme).toBe('人口');
    expect(getStatisticsVisual('statsDemographicsCountyPopulationTotal').icon).toBe(Users);
    expect(getStatisticsVisual('statsDemographicsCountyHouseholdSize').icon).toBe(HousePlus);
    expect(getStatisticsVisual('statsDemographicsCountyMedianAge').icon).toBe(CalendarClock);
    // 未來出生／死亡等指標仍走人口主題，不落入出生登記（公用事業）分支
    expect(getStatisticsVisual('statsDemographicsCountyBirths', '出生數').theme).toBe('人口');
    expect(getStatisticsVisual('statsDemographicsCountyAgingIndex').colors).toEqual(['#feebe2', '#fbb4b9', '#f768a1', '#c51b8a', '#7a0177']);
    expect(getStatisticsVisual('statsBirthsTownship').icon).toBe(Baby);
    expect(getStatisticsVisual('statsDemographicsCountyBirths').icon).toBe(Baby);
  });

  // 前面較寬的前綴不可吃掉後面較窄的規則（atlasVisual 取第一個命中）
  it('keeps telecom fraud on security, elections on politics and education attainment on education', () => {
    expect(getStatisticsVisual('statsTelecomTownshipPopulation').theme).toBe('人口');
    expect(getStatisticsVisual('statsTelecomFraudCasesTownship').theme).toBe('治安');
    expect(getStatisticsVisual('statsTelecomFraudPer100kCounty').theme).toBe('治安');
    expect(getStatisticsVisual('statsElecIndustryKwhCounty').theme).toBe('公用事業');
    expect(getStatisticsVisual('statsElectionPresidentTurnoutVillage').theme).toBe('選舉');
    expect(getStatisticsVisual('statsDemographicsCountyTertiaryShare').theme).toBe('教育');
    expect(getStatisticsVisual('statsDemographicsVillageIlliteracyRate').theme).toBe('教育');
    expect(getStatisticsVisual('statsDemographicsCountyMedianAge').theme).toBe('人口');
  });

  it('uses PuOr centred on 0 for signed demographics (natural increase, net migration and their rates)', () => {
    for (const [key, breaks] of [
      ['statsDemographicsCountyNaturalIncrease', [-5000, -2000, 0, 2000, 5000]],
      ['statsDemographicsTownshipNetMigrationRate', [-10, -5, 0, 5, 10]],
      ['statsDemographicsCountyNetMigrationYtd', [-2000, -1000, 0, 1000, 2000]],
    ] as const) {
      expect(STATISTICS_RECIPES[key].breaks).toEqual(breaks);
      expect(statisticsRenderRecipe(key).colors).toEqual(['#b35806', '#f1a340', '#fee0b6', '#d8daeb', '#998ec3', '#542788']);
    }
    // 非負指標仍為 RdPu 序列色
    expect(statisticsRenderRecipe('statsDemographicsCountyBirths').colors[0]).toBe('#feebe2');
  });

  it('uses the eight-class colorblind-friendly income palette for village income', () => {
    expect(getStatisticsVisual('statsLaborVillageIncomeMedian', '綜合所得中位數').colors).toEqual([
      '#fee838', '#d8c55c', '#b2a56c', '#8d8778', '#6c6b7c', '#4c526e', '#2b3f5d', '#00224e',
    ]);
  });

  it('resamples sequential colors to the number of Mapbox step intervals', () => {
    const colors = statisticsVisualColors('statsBusOperatingTripCount', '營業行車次數', [1, 2, 3, 4, 5, 6]);
    expect(colors).toHaveLength(7);
    for (let index = 1; index < colors.length; index += 1) {
      expect(luminance(colors[index - 1]!)).toBeGreaterThan(luminance(colors[index]!));
    }
  });

  it('uses PuOr on both sides of a negative-to-positive break sequence without inventing a zero class', () => {
    expect(statisticsVisualColors('statsEducationCountyStudentYearChange', '學生年增減數', [-1000, -100, 0, 100, 1000])).toEqual([
      '#b35806', '#f1a340', '#fee0b6', '#d8daeb', '#998ec3', '#542788',
    ]);
    expect(statisticsVisualColors('statsEducationCountyStudentYearChangePct', '學生年增減率', [-10, -3, 0, 3, 10])).toHaveLength(6);
  });

  it('covers every registered statistics key without the generic fallback', () => {
    const uncovered = STATISTICS_KEYS.filter(key => {
      const recipe = STATISTICS_RECIPES[key]!;
      return getStatisticsVisual(key, recipe.label).icon === ChartNoAxesCombined;
    });
    expect(uncovered).toEqual([]);
  });

  it('covers all source keys, presentation views, and their manifest entries', () => {
    // 2026-10-02: +37 環境統計（環境部／國土管理署 18 dataset）。
    // 2026-10-04: +32 人口統計（戶籍人口 8＋年齡結構 24；村里 HOLD 不收）。
    // 2026-10-04: +65 人口統計 P3–P6（人口動態 30＋遷徙 14＋原住民 8＋外來人口 13）。
    // 2026-10-04: +20 人口統計村里（戶籍人口 4＋年齡結構 12＋原住民 4；只有 11508 一期）。
    // 2026-10-06: +61 成癮與減害（HIV 4＋執法 15＋行為調查 2＋服務據點 40）。
    // 2026-10-06: +13 成癮與減害第三輪（地檢署轄區 5＋清潔針具三類任一 4＋替代治療執行機構 4）。
    // 2026-10-06: +4 崩塌與水土保持（崩塌筆數／面積、治山防災工程總經費、水土保持災害總損失）。
    // 2026-10-12: +66 atlas 批次（疾病與健康 19＋財稅與消費 22＋原民與農村 3＋體育 4＋災害風險 8＋海洋 10）。
    // 2026-10-17: +36 治安統計 G17（8 案類＋電信詐欺 × 鄉鎮／縣市 × 件數／每十萬人）。
    // 2026-10-23: +11 臺北市局處統計。
    // 2026-10-24: +6 死因統計 G20（鄉鎮 5 年率／5 年人數／逐年率／逐年人數＋縣市率／人數）。
    // 2026-10-24: +2 街頭藝人登記人數 G23（鄉鎮／縣市）。
    // 2026-10-24: +23 國有資產 G16（國有地／房地／出租／住宅用地、台糖、行政執行署拍定）。
    // 2026-10-24: +11 金融據點 G10（ATM 台數／每萬人、金融欠缺鄉鎮旗標／機構數、金融機構家數、分支機構與 ATM 裝設點縣市／鄉鎮）。
    // 2026-10-24: +10 金融延伸 G10 延伸（工商普查金融業場所單位、金融卡類交易縣市分佈、壽險分支機構、金融卡特約商店鄉鎮）。
    // 2026-10-29: +18 英國統計（ONS LAD：人口 6、四地剝奪 8、房價租金 4）。
    // 2026-10-31: +33 南韓統計（道級／市郡區：住民登錄人口 14、SGIS 2024 社經 15、首爾生活人口 4）。
    // 2026-11-04: +24 加拿大統計（省／地區、普查區：2021 普查人口 6、年齡 8、所得 4、勞動力 6）。
    // 2026-11-04: +66 選舉統計（總統、立委政黨票、縣市長、議員政黨合計、公投 × 村里／鄉鎮／縣市）。
    // 2026-11-07: +16 南韓公共安全（火災 2021–2023、交通事故 2025 × 道級／市郡區）。
    // 2026-11-07: +29 愛爾蘭統計（地方政府、選舉分區：2022 普查人口 6、年齡 6、家戶與住宅 8、教育與勞動 8；RTB 租金 1）。
    // 2026-11-09: +4 南韓每萬人比率（火災 2021–2023、交通事故 2025 × 道級／市郡區，KRSTAT-1）。
    // 2026-11-18: +5 縣市開放資料完整度（30 天地圖挑戰 Day 18 NULL）。
    // 2026-11-20: +9 台灣圖層延伸 B2（新住民子女就學 5、鄉鎮前二十大姓 3、現存坑洞數 1）。
    // 2026-11-20: +4 台灣圖層延伸 B1（法定傳染病鄉鎮／縣市 × 病例數／每十萬人）。
    // 2026-11-20: +23 台灣圖層延伸 B4（普查常住人口 6、原住民族別 4、住宅用電 4、公司登記動態 4、未參加健保 2、工商普查鄉鎮 3）。
    // 2026-11-21: +4 台灣圖層延伸 B5（縣市間遷徙：淨遷入人數／率、遷入、遷出）。
    // 2026-11-27: +10 村里／鄉鎮公司登記與實價登錄彙總（公司家數、每千人家數、地方特色產業、買賣單價中位數、成交筆數 × 村里／鄉鎮）。
    // 2026-12-01: +6 領土格缺口補資料（國土利用公園綠地廣場面積／每人面積／一級用地、健保第五六類身障人數／每千人、行動通信基地臺執照數，皆鄉鎮）。
    // 2026-12-18: +22 用電（部門月、機關、營業／電力／契約容量／電動車、村里）14＋教育程度（戶籍）8。
    // 2026-12-19: +30 交通違規舉發（縣市；項目×指標一個側欄入口）。
    // 2026-12-19: +9 學校與升學（國小學生數、高中職畢業生升學率／未升學未就業比率）3＋終身學習（社區大學 4、補習班 2）6。
    // 2026-12-19: +27 其他能源（台電購入再生能源 4、風力／其他再生能源同意備案 5、太陽光電新核准 2、天然氣 4、加油站 4、桶裝瓦斯 1、路燈 7）。
    // 2026-12-30: +14 電信信令人口（鄉鎮／縣市 × 4 個人數＋3 個比率）。
    expect(STATISTICS_KEYS).toHaveLength(1062);
    expect(STATISTICS_RENDER_KEYS).toHaveLength(1074);
    const uncoveredRenderKeys = STATISTICS_RENDER_KEYS.filter(key => {
      const recipe = statisticsRenderRecipe(key);
      return getStatisticsVisual(key, recipe.label).icon === ChartNoAxesCombined;
    });
    expect(uncoveredRenderKeys).toEqual([]);
    for (const key of STATISTICS_KEYS) {
      const entry = LAYER_MANIFEST[key];
      expect(entry?.icon).not.toBe(ChartNoAxesCombined);
      expect(entry?.color).toBe(getStatisticsVisual(key, STATISTICS_RECIPES[key].label, entry?.section?.group).accent);
    }
  });
});
