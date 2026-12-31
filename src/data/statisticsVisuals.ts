import {
  Accessibility,
  RadioTower,
  Activity,
  Vote,
  Wallet,
  Music,
  Database,
  Building2,
  Anchor,
  Brain,
  CloudRain,
  CreditCard,
  Dumbbell,
  Landmark,
  Microscope,
  Bug,
  PiggyBank,
  Receipt,
  ShieldAlert,
  Sprout,
  Turtle,
  Baby,
  Construction,
  Mountain,
  Cigarette,
  HandHeart,
  Leaf,
  MapPin,
  Pill,
  Ribbon,
  Smartphone,
  Syringe,
  TestTube,
  Wine,
  Briefcase,
  CalendarClock,
  BedDouble,
  Beef,
  Bike,
  Bus,
  Car,
  ChartNoAxesCombined,
  ClipboardCheck,
  Droplets,
  Factory,
  Feather,
  Flower2,
  Gem,
  Globe,
  IdCard,
  ArrowLeftRight,
  TrendingUpDown,
  Flame,
  FlaskConical,
  Gauge,
  Gavel,
  Megaphone,
  Shovel,
  Utensils,
  Waves,
  Wind,
  Fish,
  BookOpen,
  Fuel,
  Lightbulb,
  Sun,
  GraduationCap,
  HeartHandshake,
  Hospital,
  Hourglass,
  House,
  HousePlus,
  PersonStanding,
  Scale,
  Users,
  UsersRound,
  Plane,
  Presentation,
  Recycle,
  Route,
  School,
  Shield,
  Ship,
  Stethoscope,
  Trash2,
  TrainFront,
  Trees,
  TriangleAlert,
  Wheat,
  Volume2,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { DIVERGING_PU_OR_6 } from '../map/categoricalPalette';

export interface StatisticsVisual {
  icon: LucideIcon;
  accent: string;
  /** 淡色底圖（light／streets）用：低 → 高＝淺 → 深（ColorBrewer）。 */
  colors: readonly string[];
  /**
   * 暗色底圖（dark／pure black／衛星等其餘底圖）用：方向與 `colors` 相同，低 → 高＝淺 → 深（2026-11-10 使用者決定）。
   * 只調明度下限與彩度：以 STATISTICS_FILL_OPACITY.dark 疊在暗陸 #292828 後，OKLab 明度約 0.80 → 0.50 單調遞減、
   * 彩度遞增；最淺一級對比 6–9、最深一級對比 ≥ 2.2 且 OKLCH 彩度 ≥ 0.10，靠彩度與明度兩者和中性灰底圖分開
   * （statisticsDarkRamp.test.ts）。design-system map-layers §3.6 K-4、statistics-layer-guidelines §4。
   */
  darkColors: readonly string[];
  theme: string;
}

type StatisticsTheme = Omit<StatisticsVisual, 'icon'>;

// ColorBrewer sequential five-class schemes, ordered from low to high values（淡底）；darkColors＝暗底版（同方向：淺→深，只調明度下限與彩度）。
const THEMES = {
  education: { theme: '教育', accent: '#9e9ac8', colors: ['#f2f0f7', '#cbc9e2', '#9e9ac8', '#756bb1', '#54278f'], darkColors: ['#eeedfe', '#cec9ff', '#aea4fc', '#9280f2', '#8953de'] },
  health: { theme: '醫療', accent: '#66c2a4', colors: ['#edf8fb', '#b2e2e2', '#66c2a4', '#2ca25f', '#006d2c'], darkColors: ['#cefaf9', '#8be2e2', '#51cba6', '#28b062', '#059237'] },
  housing: { theme: '住宅', accent: '#fd8d3c', colors: ['#feedde', '#fdbe85', '#fd8d3c', '#e6550d', '#a63603'], darkColors: ['#feecdc', '#f8c597', '#f09b64', '#e66c3e', '#d23f01'] },
  transport: { theme: '交通', accent: '#6baed6', colors: ['#eff3ff', '#bdd7e7', '#6baed6', '#3182bd', '#08519c'], darkColors: ['#e0f3fe', '#9bdaff', '#5abef6', '#1f9cf1', '#0175eb'] },
  agriculture: { theme: '農業', accent: '#78c679', colors: ['#ffffcc', '#c2e699', '#78c679', '#31a354', '#006837'], darkColors: ['#f2f2d0', '#bfdca0', '#7ec77f', '#39af5a', '#04914a'] },
  livestock: { theme: '畜牧', accent: '#fe9929', colors: ['#ffffd4', '#fed98e', '#fe9929', '#d95f0e', '#993404'], darkColors: ['#f2f2d0', '#eacc90', '#ea9f5a', '#e46e31', '#d04203'] },
  fishery: { theme: '漁業', accent: '#74a9cf', colors: ['#f1eef6', '#bdc9e1', '#74a9cf', '#2b8cbe', '#045a8d'], darkColors: ['#e8f0ff', '#b9d0ff', '#61bcf9', '#05a0e6', '#057ec9'] },
  forestry: { theme: '林業', accent: '#74c476', colors: ['#edf8e9', '#bae4b3', '#74c476', '#31a354', '#006d2c'], darkColors: ['#e0f8dc', '#b2dfab', '#7ec77f', '#39af5a', '#059237'] },
  environment: { theme: '環境', accent: '#8c96c6', colors: ['#edf8fb', '#b3cde3', '#8c96c6', '#8856a7', '#810f7c'], darkColors: ['#e3f2fd', '#a7d7fe', '#9babfe', '#b473dd', '#b63eaf'] },
  utilities: { theme: '公用事業', accent: '#7bccc4', colors: ['#f0f9e8', '#bae4bc', '#7bccc4', '#43a2ca', '#0868ac'], darkColors: ['#ddf8de', '#ade0b0', '#3acbc0', '#05a3d9', '#027bd4'] },
  income: { theme: '所得', accent: '#8d8778', colors: ['#fee838', '#d8c55c', '#b2a56c', '#8d8778', '#6c6b7c', '#4c526e', '#2b3f5d', '#00224e'], darkColors: ['#fffacf', '#f6e691', '#e0d49a', '#cac29d', '#a2acd3', '#8a98dd', '#4a88e4', '#046de6'] },
  labor: { theme: '工作與所得', accent: '#2a9d8f', colors: ['#edf8fb', '#b2e2e2', '#66c2a4', '#2ca25f', '#006d2c'], darkColors: ['#cefaf9', '#8be2e2', '#51cba6', '#28b062', '#059237'] },
  // 人口統計：ColorBrewer RdPu（淺粉→深紫）。序列色只表數量高低；老化、性比例都不是好壞，不用紅綠。
  population: { theme: '人口', accent: '#c51b8a', colors: ['#feebe2', '#fbb4b9', '#f768a1', '#c51b8a', '#7a0177'], darkColors: ['#feeaeb', '#febcc1', '#f18fb1', '#da65a6', '#b63eb0'] },
  security: { theme: '治安', accent: '#ef4444', colors: ['#fee5d9', '#fcae91', '#fb6a4a', '#de2d26', '#a50f15'], darkColors: ['#feebe2', '#fec0a8', '#f6947c', '#e86758', '#d7342d'] },
  // 選舉統計（投票率、有效票、公投同意率）：中性紫（ColorBrewer Purples），不用政黨色以免讀成某黨；
  // 依政黨的得票率改走 partyColor、藍綠差走 partisan、最高黨走類別色（statisticsVisualColors options）。
  politics: { theme: '選舉', accent: '#8b5cf6', colors: ['#f2f0f7', '#cbc9e2', '#9e9ac8', '#756bb1', '#54278f'], darkColors: ['#eeedfe', '#cec9ff', '#aea4fc', '#9280f2', '#8953de'] },
  fallback: { theme: '統計', accent: '#6baed6', colors: ['#eff3ff', '#bdd7e7', '#6baed6', '#3182bd', '#08519c'], darkColors: ['#e0f3fe', '#9bdaff', '#5abef6', '#1f9cf1', '#0175eb'] },
} as const satisfies Record<string, StatisticsTheme>;

/** 五階序列色（低 → 高）供點圖層漸層共用；與 Statistics 同一組 ColorBrewer 色，不另造色號。 */
export const STATISTICS_SEQUENTIAL_SCHEMES = THEMES;

const textFor = (key: string, label?: string, group?: string) => `${key} ${label ?? ''} ${group ?? ''}`.toLocaleLowerCase();
const has = (text: string, terms: readonly string[]) => terms.some(term => text.includes(term.toLocaleLowerCase()));

const PU_OR_6 = DIVERGING_PU_OR_6.light;
/**
 * PuOr 暗底版：方向同淡底版（兩端離 0 最遠＝最深、最飽和，靠近 0 最淺），棕橘負、紫正。
 * α 0.75 疊暗陸對比約 2.55／4.62／7.86｜7.85／4.59／2.50，兩端 OKLCH 彩度 0.13／0.15。色值在 map/categoricalPalette（點圖層共用）。
 */
const PU_OR_6_DARK = DIVERGING_PU_OR_6.dark;

/**
 * 統計面填色透明度預設（K-4 統計例外，2026-11-10）：淡底 0.55（F-1 graded）；暗底 0.75。
 * 滑桿值就是實際透明度（2026-11-10 使用者決定，不再換算）。使用者沒動過滑桿時，換底圖跟著換預設值；
 * 動過就保留（regionalStatisticsMap 的 syncStatisticsOpacityDefaults）。
 */
export const STATISTICS_FILL_OPACITY = { light: 0.55, dark: 0.75 } as const;
export const statisticsDefaultOpacity = (isDark: boolean): number => (isDark ? STATISTICS_FILL_OPACITY.dark : STATISTICS_FILL_OPACITY.light);
/** 實際填色透明度：滑桿值；沒有值時用底圖預設。 */
export function statisticsFillOpacity(sliderValue: number | undefined, isDark: boolean): number {
  return sliderValue ?? statisticsDefaultOpacity(isDark);
}
/**
 * 藍綠雙向（選舉 kmt_minus_dpp_pp）：綠（負＝民進黨領先）→ 中性灰（0）→ 藍（正＝國民黨領先）。
 * 兩端取 Pulse 政黨色（ELECTION_CAMPS）的深一階，中段淺色；奇數類別時正中一類為中性灰。
 */
const PARTISAN_7 = ['#0f6b39', '#1f9d55', '#9fd4b0', '#e5e7eb', '#a9c0f2', '#3b6fe0', '#1d3f99'] as const;

/**
 * 統計圖層用的政黨色（categorical 圖例 key 缺 color 時、vote_share 依政黨 sequential 時）。
 * dpp／kmt／tpp／npp 同 ELECTION_CAMP_COLOR；無黨籍橘、其他棕（與 missing 的斜線、灰底區隔）。
 */
export const STATISTICS_PARTY_COLOR: Readonly<Record<string, string>> = {
  dpp: '#1f9d55',
  kmt: '#3b6fe0',
  tpp: '#22b8c7',
  npp: '#f2c230',
  ind: '#f08c2e',
  other: '#b08968',
};

function linearChannel(value: number): number {
  const normalized = value / 255;
  return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
}

function displayChannel(value: number): number {
  const normalized = value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;
  return Math.round(Math.min(1, Math.max(0, normalized)) * 255);
}

function rgb(hex: string): [number, number, number] {
  return [1, 3, 5].map(index => linearChannel(Number.parseInt(hex.slice(index, index + 2), 16))) as [number, number, number];
}

function hex(channels: readonly number[]): string {
  return `#${channels.map(displayChannel).map(value => value.toString(16).padStart(2, '0')).join('')}`;
}

/** Resamples a ColorBrewer palette in linear RGB, retaining both endpoints. */
function resample(colors: readonly string[], size: number): string[] {
  if (size <= 0) return [];
  if (size === 1) return [colors[0]!];
  if (size === colors.length) return [...colors];
  return Array.from({ length: size }, (_, index) => {
    const position = index * (colors.length - 1) / (size - 1);
    const left = Math.floor(position);
    const right = Math.ceil(position);
    const mix = position - left;
    const from = rgb(colors[left]!);
    const to = rgb(colors[right]!);
    return hex(from.map((channel, channelIndex) => channel + (to[channelIndex]! - channel) * mix));
  });
}

function visual(theme: StatisticsTheme, icon: LucideIcon): StatisticsVisual {
  return { ...theme, icon };
}

type ThemeName = keyof typeof THEMES;
/**
 * 環境統計 37 層（environmentStatisticsRecipes）以 key 明確指定，避免「機車」「水」等
 * 字詞落入交通或供水分支。環境＝BuPu；自來水／污水下水道屬公用事業＝GnBu。
 * 刻意不 import recipe，維持本檔無循環依賴。
 */
const ENVIRONMENT_KEY_VISUALS: Record<string, readonly [ThemeName, LucideIcon]> = {
  statsComplaintsCounty: ['environment', Megaphone], statsComplaintsPer10kDerivedCounty: ['environment', Megaphone],
  statsComplaintTargetCounty: ['environment', Megaphone], statsComplaintCasesPndCounty: ['environment', Megaphone],
  statsComplaintPopulationCounty: ['environment', Megaphone], statsComplaintsPer10kCounty: ['environment', Megaphone],
  statsBurningComplaintsCounty: ['environment', Flame], statsBurningComplaintsPer10kCounty: ['environment', Flame],
  statsSoilControlAreaCounty: ['environment', Shovel], statsSoilRemediationAreaCounty: ['environment', Shovel],
  statsEnvInspectionsCounty: ['environment', ClipboardCheck], statsEnvInspectionsPerFacilityCounty: ['environment', ClipboardCheck],
  statsEnvFineCasesCounty: ['environment', Gavel], statsEnvFineRateCounty: ['environment', Gavel],
  statsEnvFineAmountCounty: ['environment', Gavel], statsEnvFineCollectedCounty: ['environment', Gavel],
  statsAqiPoorRatioCounty: ['environment', Wind],
  statsMotorArrivalRateCounty: ['environment', Gauge], statsMotorNotifiedCounty: ['environment', Gauge], statsMotorTestedCounty: ['environment', Gauge],
  statsBodGeneratedCounty: ['environment', FlaskConical], statsBodDischargedCounty: ['environment', FlaskConical], statsBodDischargedPerKm2County: ['environment', FlaskConical],
  statsWasteGeneratedCounty: ['environment', Trash2], statsWasteGeneratedPer10kCounty: ['environment', Trash2], statsWastePerCapitaCounty: ['environment', Trash2],
  statsGeneralGarbageCounty: ['environment', Trash2], statsGeneralGarbagePer10kCounty: ['environment', Trash2],
  statsFoodWasteCounty: ['environment', Utensils],
  statsRecyclingAmountCounty: ['environment', Recycle], statsRecyclingPer10kCounty: ['environment', Recycle],
  statsResponsibleEnterprisesCounty: ['environment', Factory],
  statsTapWaterTestsCounty: ['utilities', Droplets], statsTapWaterFailuresCounty: ['utilities', Droplets], statsTapWaterFailureRateCounty: ['utilities', Droplets],
  statsSewerConnectionCounty: ['utilities', Waves], statsSewageTreatmentCounty: ['utilities', Waves],
};

/**
 * 成癮與減害統計（addictionStatisticsRecipes）以 key 明確指定，避免「酒駕」「HIV」「據點」落入
 * 交通或 fallback 分支。疾病／行為調查／服務據點＝醫療 BuGn；執法（警政、地檢署）＝既有治安 Reds
 * （同犯罪統計，色相只是主題提示，不表示好壞）。不新增色票；刻意不 import recipe。
 */
const ADDICTION_KEY_ICONS: ReadonlyArray<readonly [RegExp, ThemeName, LucideIcon]> = [
  [/^statsHiv(?:NewCases|Per100k|Cases|Per100kYear)(?:County|Township)$/, 'health', Ribbon],
  [/^statsDrug(?:Use|Grade1|Grade2)?SuspectsCounty$|^statsDrug(?:Use|Grade1|Grade2)?SuspectsPer100kCounty$/, 'security', Pill],
  [/^statsDui(?:Cases|Rate|Enforcement|EnforcementPer100k)County$/, 'security', Wine],
  [/^statsProsecutor/, 'security', Gavel],
  [/^statsAdultSmokingRateCounty$/, 'health', Cigarette],
  [/^statsAdultBetelRateCounty$/, 'health', Leaf],
  [/^statsNeedle(?:EducationStations|VendingMachines|ReturnBins|SitesTotal)/, 'health', Syringe],
  [/^statsDrugTreatmentFacilities|^statsSubstitutionTreatmentSites/, 'health', Pill],
  [/^statsAlcoholTreatmentFacilities/, 'health', Wine],
  [/^statsHivTestingSites/, 'health', TestTube],
  [/^statsHivSelftestOutlets/, 'health', TestTube],
  [/^statsPrepServiceSites/, 'health', HandHeart],
  [/^statsSmokingCessationProviders/, 'health', Cigarette],
  [/^statsInternetAddictionServices/, 'health', Smartphone],
  [/^statsDrugPreventionCenters/, 'health', MapPin],
];

function addictionVisual(key: string): StatisticsVisual | undefined {
  const match = ADDICTION_KEY_ICONS.find(([pattern]) => pattern.test(key));
  return match ? visual(THEMES[match[1]], match[2]) : undefined;
}

/**
 * 崩塌與水土保持統計（landslideStatisticsRecipes）以 key 明確指定：地表與水土保持屬環境主題＝既有 BuPu，
 * 不新增色票（色相只是主題提示，不表示好壞）；icon 區分崩塌／治山工程／災害損失。刻意不 import recipe。
 */
const LANDSLIDE_KEY_VISUALS: Record<string, readonly [ThemeName, LucideIcon]> = {
  statsLandslideCountCounty: ['environment', Mountain], statsLandslideAreaCounty: ['environment', Mountain],
  statsSlopeWorksCostCounty: ['environment', Construction], statsSlopeWorksCollapsedLandCounty: ['environment', Construction],
  statsSwcDisasterLossCounty: ['environment', TriangleAlert],
};

/**
 * atlas 批次六家族（atlasStatisticsRecipes）以 key 明確指定，避免「出生」「所得」「水」等字詞落入其他分支。
 * 不新增色票：疾病與健康＝醫療 BuGn；財稅與消費＝工作與所得；原住民保留地＝人口 RdPu；農村再生＝農業 YlGn；
 * 體育＝教育 Purples（公共生活）；土石流與社會脆弱度＝環境 BuPu（同崩塌）；海洋＝漁業 PuBu；治安＝治安 Reds；臺北市局處見下方註解。刻意不 import recipe。
 */
const ATLAS_KEY_ICONS: ReadonlyArray<readonly [RegExp, ThemeName, LucideIcon]> = [
  [/^statsHealthTb/, 'health', Microscope],
  // 台灣圖層延伸 B1（2026-11-20）：法定傳染病沿用醫療 BuGn，不新增色票。
  [/^statsHealthNotifiable/, 'health', Bug],
  [/^statsHealthCancer/, 'health', Ribbon],
  [/^statsHealth(?:Breast|Cervical|Colorectal)Screening/, 'health', ClipboardCheck],
  [/^statsHealth(?:LiveBirths|LowBirthWeight|BirthSexRatio)/, 'health', Baby],
  [/^statsHealthImmunization/, 'health', Syringe],
  [/^statsHealthMentalOutpatient/, 'health', Brain],
  [/^statsHealthOutpatientVisit/, 'health', Stethoscope],
  [/^statsHealthHospitalAlos$/, 'health', BedDouble],
  // 死因統計 G20（2026-10-24）：同疾病與健康＝醫療色票，不新增色票。
  [/^statsMortality/, 'health', Activity],
  // 街頭藝人登記人數 G23（2026-10-24）：同體育＝教育 Purples（公共生活），不新增色票。
  [/^statsCultureStreetPerformers/, 'education', Music],
  // 縣市開放資料完整度（Day 18 NULL，2026-11-18）：沿用公用事業 GnBu 色票，不新增色票。
  [/^statsOpenData/, 'utilities', Database],
  // 台灣圖層延伸 B2（2026-11-20）：新住民子女就學＝教育 Purples、姓氏＝人口 RdPu、遺留坑洞＝環境 BuPu，不新增色票。
  [/^statsNrc/, 'education', Baby],
  [/^statsSurname/, 'population', Users],
  // 電信信令人口（2026-12-30）：人口色系，不以紅綠暗示好壞。
  [/^statsTelecom(?:Township|County)/, 'population', Smartphone], // 不可吃到下方 statsTelecomFraud（治安）
  // 台灣圖層延伸 B5（2026-11-21）：縣市間遷徙（由 OD 加總）＝人口色票，同既有遷徙 icon，不新增色票。
  [/^statsCountyOd/, 'population', ArrowLeftRight],
  [/^statsAbandonedPits/, 'environment', Mountain],
  // 台灣圖層延伸 B4（2026-11-20）：普查常住人口與原住民族別＝人口 RdPu、住宅用電＝公用事業 GnBu、公司登記與工商普查＝工作與所得、
  // 未參加健保＝醫療 BuGn，不新增色票；要排在下方通用的 /^statsCensus/（縣市工商普查，Factory）之前。
  [/^statsCensusResident(?:VsRegistered|Minus)/, 'population', ArrowLeftRight],
  [/^statsCensusResidentPopulation/, 'population', UsersRound],
  [/^statsCensusElderly/, 'population', PersonStanding],
  [/^statsCensusCollege/, 'population', GraduationCap],
  [/^statsCensusMovedFrom/, 'population', ArrowLeftRight],
  [/^statsIndigenousTribe/, 'population', Feather],
  [/^statsResidentialKwh/, 'utilities', Zap],
  // 用電（2026-12-18）：部門、機關、營業、電力、契約容量、電動車、村里非營業用電＝公用事業 GnBu；教育程度（戶籍）＝教育 Purples，不新增色票。
  [/^statsElec(?!tion)|^statsCommercialKwh|^statsPowerUseKwh|^statsContractCapacity|^statsEvTariffKwh/, 'utilities', Zap],
  [/^statsDemographics(?:County|Township|Village)(?:Tertiary|IlliteracyRate)/, 'education', GraduationCap],
  // 學校與升學、終身學習（2026-12-19）：沿用教育 Purples，不新增色票。
  [/^statsEducation(?:TownshipElementaryStudents|CountySenior)/, 'education', School],
  [/^statsCommunityCollege/, 'education', GraduationCap],
  [/^statsCramSchool/, 'education', BookOpen],
  // 其他能源（2026-12-19）：沿用公用事業 GnBu，不新增色票；風力＝Wind、太陽光電＝Sun、其他再生能源＝Zap、天然氣＝Flame、油品／瓦斯價＝Fuel、路燈＝Lightbulb。
  [/^statsTpRenewableWind|^statsWindApproved/, 'utilities', Wind],
  [/^statsTpRenewableSolar|^statsSolarApproved/, 'utilities', Sun],
  [/^statsRenewableApprovedCum/, 'utilities', Zap],
  [/^statsGas(?:Township|County)/, 'utilities', Flame],
  [/^statsFuelStation|^statsLpg20kgPrice/, 'utilities', Fuel],
  [/^statsStreetlight/, 'utilities', Lightbulb],
  [/^statsCompany/, 'labor', Building2],
  // 村里／鄉鎮公司登記與實價登錄彙總（2026-11-27）：公司＝財稅與消費 labor 色票、買賣＝住宅 Oranges，不新增色票。
  [/^stats(?:Village|Township)Company/, 'labor', Building2],
  [/^stats(?:Village|Township)Sale/, 'housing', Landmark],
  [/^statsNhiUninsured/, 'health', Hospital],
  // 領土格缺口補資料（2026-12-01）：公園綠地廣場與一級用地＝林業 Greens、健保身障＝醫療 BuGn、行動通信基地臺＝公用事業 GnBu，不新增色票。
  [/^statsParkGreenspace/, 'forestry', Trees],
  [/^statsLandUseClass/, 'forestry', Mountain],
  [/^statsNhiDisabled/, 'health', Accessibility],
  [/^statsMobileBaseStation/, 'utilities', RadioTower],
  [/^statsIndustry(?:Establishments|PersonsEngaged|ProductionValue)/, 'labor', Factory],
  // 國有資產 G16（2026-10-24）：同住宅 Oranges，不新增色票；國有地／房地、台糖標的、行政執行拍定分三種 icon。
  [/^statsStateProperty|^statsStateResidential/, 'housing', Building2],
  [/^statsStateLand/, 'housing', Landmark],
  [/^statsTaisugar/, 'housing', Sprout],
  [/^statsMojAuction/, 'housing', Gavel],
  // 金融服務可及性 G10（2026-10-24）：同財稅與消費＝工作與所得色票；ATM／欠缺鄉鎮／機構分支三種 icon。
  [/^statsAtm/, 'labor', CreditCard],
  [/^statsFinanceUnderserved/, 'labor', ShieldAlert],
  [/^statsFinancial(?:Institutions|Branches)/, 'labor', Landmark],
  // 金融服務可及性延伸 G10 延伸（2026-10-24）：同色票；場所單位／金融卡交易／壽險據點／特約商店四種 icon。
  [/^statsFinanceEstablishments/, 'labor', Landmark],
  [/^statsDebitCardTxn/, 'labor', CreditCard],
  [/^statsLifeInsurer/, 'labor', HandHeart],
  [/^statsDebitMerchant/, 'labor', Receipt],
  [/^statsFiscalLocal/, 'labor', Landmark],
  [/^statsIncomeTax/, 'labor', Briefcase],
  [/^statsVat/, 'labor', Receipt],
  [/^statsCreditCard/, 'labor', CreditCard],
  [/^statsEinvoice/, 'labor', Receipt],
  [/^statsCensus/, 'labor', Factory],
  [/^statsBank(?:Deposits|Loans)$/, 'labor', PiggyBank],
  [/^statsIndigenousReservedLand/, 'population', Feather],
  [/^statsRuralRegenTraining$/, 'agriculture', Sprout],
  [/^statsSportsBudget/, 'education', Dumbbell],
  [/^statsExerciseParticipationRate$|^statsRegularExerciseRate$/, 'education', Activity],
  [/^statsDebrisFlow/, 'environment', CloudRain],
  [/^statsSocialVulnerability/, 'environment', ShieldAlert],
  [/^statsCetaceanStranded/, 'fishery', Fish],
  [/^statsSeaTurtleStranded/, 'fishery', Turtle],
  [/^statsMarineDebrisFishingGear/, 'fishery', Anchor],
  [/^statsMarineDebris/, 'fishery', Waves],
  // 治安（G17，取代 crimeAreaMonthly）：沿用治安 Reds 色票（同成癮統計的查緝類），icon 依案類。
  // 交通違規舉發（2026-12-19）：沿用治安 security 色票，不新增色票。
  [/^statsTraffic/, 'security', Car],
  [/^statsCrimeDrug/, 'security', Pill],
  [/^statsCrimeResidentialBurglary/, 'security', House],
  [/^statsCrimeMotorcycleTheft/, 'security', Bike],
  [/^statsCrimeCarTheft/, 'security', Car],
  [/^statsCrime(?:Robbery|Snatching)/, 'security', ShieldAlert],
  [/^statsCrimeSexualAssault/, 'security', TriangleAlert],
  [/^statsCrimeOrganizedCrime/, 'security', Gavel],
  [/^statsTelecomFraud/, 'security', Smartphone],
  // 臺北市局處統計（12 區×月）：垃圾／回收＝環境（同縣市版廢棄物、資源回收）；污水接管＝公用事業（同縣市版 statsSewerConnectionCounty）；
  // 工廠登記＝工作與所得；使用執照＝住宅。不新增色票。
  [/^statsTaipeiResourceRecycling/, 'environment', Recycle],
  [/^statsTaipeiGarbageCollected/, 'environment', Trash2],
  [/^statsTaipeiSewerRate/, 'utilities', Waves],
  [/^statsTaipeiFactoryCount/, 'labor', Factory],
  [/^statsTaipeiUsagePermit/, 'housing', HousePlus],
  // 英國統計（2026-10-29，LAD）：不新增色票。人口、年齡、城鄉＝人口 RdPu；房價、租金＝住宅 Oranges（年變動率走 recipe 宣告的雙向 PuOr）；
  // 四地剝奪指數比照台灣社會脆弱度＝環境 BuPu（設計規範沒有「剝奪」語意，沿用最接近的既有先例，待拍板）。
  [/^statsGbPopulation(?:Density)?$/, 'population', Users],
  [/^statsGbMedianAge$/, 'population', Hourglass],
  [/^statsGb(?:RuralShare|FarFromTownShare)/, 'population', Sprout],
  [/^statsGb(?:Imd|Wimd|Simd|Nimdm)/, 'environment', ShieldAlert],
  [/^statsGbHousePrice$/, 'housing', House],
  [/^statsGbPrivateRent$/, 'housing', Receipt],
  [/^statsGb(?:HousePrice|PrivateRent)Change$/, 'housing', TrendingUpDown],
  // 第 12 波作物面積：農業 YlGn（麥穗；草地用幼苗）
  [/^statsGbCrop(?:CerealsShare|ArableShare|FruitVegArea)$/, 'agriculture', Wheat],
  [/^statsGbCropGrasslandShare$/, 'agriculture', Sprout],
  // 南韓統計（2026-10-31，道級／市郡區）：不新增色票。人口、性別、年齡、首爾生活人口＝人口 RdPu；
  // 家戶與住宅＝住宅 Oranges；事業體與從業人員＝工作與所得。
  [/^statsKrPopulation(?:Male|Female|Density)?(?:Sido|Sgg)$/, 'population', Users],
  [/^statsKrSexRatio/, 'population', Scale],
  [/^statsKrAgeYoungShare/, 'population', Baby],
  [/^statsKrAgeWorkingShare/, 'population', PersonStanding],
  [/^statsKr(?:AgeOldShare|MeanAge|AgingIndex)/, 'population', Hourglass],
  [/^statsKrSeoul/, 'population', Smartphone],
  [/^statsKrHousehold/, 'housing', UsersRound],
  [/^statsKrDwellings/, 'housing', House],
  [/^statsKrEstablishments/, 'labor', Building2],
  [/^statsKrEmployees/, 'labor', Briefcase],
  // 南韓公共安全（2026-11-07，火災 2021–2023、交通事故 2025）：件數與人數，沿用治安 Reds（同台灣治安統計），不新增色票。
  [/^statsKrFireIncidents/, 'security', Flame],
  [/^statsKrFireDamage/, 'security', Receipt],
  [/^statsKrTrafficAccidents/, 'security', Car],
  [/^statsKr(?:Fire|Traffic)Deaths/, 'security', TriangleAlert],
  [/^statsKr(?:FireInjuries|TrafficSeriousInjuries|TrafficInjuries)/, 'security', Hospital],
  // 加拿大統計（2026-11-04，省／地區、普查區）：不新增色票。人口、密度、年齡＝人口 RdPu；私人家戶＝住宅 Oranges；
  // 家戶所得與勞動力＝工作與所得（同台灣綜合所得稅 statsIncomeTax）。
  [/^statsCaPopulation(?:Density)?(?:Pr|Cd)$/, 'population', Users],
  [/^statsCaAgeYoungShare/, 'population', Baby],
  [/^statsCaAgeWorkingShare/, 'population', PersonStanding],
  [/^statsCa(?:AgeOldShare|MedianAge)/, 'population', Hourglass],
  [/^statsCaHouseholds/, 'housing', UsersRound],
  [/^statsCaHouseholdIncome/, 'labor', Wallet],
  [/^statsCa(?:UnemploymentRate|ParticipationRate|EmploymentRate)/, 'labor', Briefcase],
  // 愛爾蘭統計（2026-11-07，地方政府、選舉分區）：不新增色票。人口、密度、都市人口比、年齡＝人口 RdPu；
  // 家戶、住宅權屬、RTB 租金＝住宅 Oranges；學歷＝教育；勞動力＝工作與所得（同加拿大）。
  [/^statsIePopulation(?:Density)?(?:La|Ed)$/, 'population', Users],
  [/^statsIeUrbanShare/, 'population', Building2],
  [/^statsIeAgeYoungShare/, 'population', Baby],
  [/^statsIeAgeWorkingShare/, 'population', PersonStanding],
  [/^statsIeAgeOldShare/, 'population', Hourglass],
  [/^statsIeHouseholds/, 'housing', UsersRound],
  [/^statsIe(?:OwnerOccupied|PrivateRented|SocialRented)/, 'housing', House],
  [/^statsIeAverageRent/, 'housing', Receipt],
  [/^statsIeDegreeShare/, 'education', GraduationCap],
  [/^statsIe(?:UnemploymentRate|ParticipationRate|EmploymentRate)/, 'labor', Briefcase],
  // 選舉統計（2026-11-04，村里／鄉鎮／縣市）：政治主題「選舉」群組。
  [/^statsElection/, 'politics', Vote],
];

function atlasVisual(key: string): StatisticsVisual | undefined {
  const match = ATLAS_KEY_ICONS.find(([pattern]) => pattern.test(key));
  return match ? visual(THEMES[match[1]], match[2]) : undefined;
}

/**
 * 人口統計（demographicsStatisticsRecipes）以 key 前綴 `statsDemographics` 明確指定，避免未來
 * 「出生」「死亡」等標籤落入出生登記（公用事業）分支；icon 依 key 的指標段。
 * 可正可負的指標（自然增加、淨遷徙及其率；recipe 門檻對稱於 0）由 statisticsVisualColors 走 PuOr 雙向色階。
 */
const DEMOGRAPHICS_KEY = /^statsDemographics(?:County|Township|Village)(.+)$/;
const DEMOGRAPHICS_ICONS: ReadonlyArray<readonly [RegExp, LucideIcon]> = [
  [/^Household/, HousePlus],
  [/^PopulationDensity$/, UsersRound],
  [/^(?:PopAge|ShareAge)/, PersonStanding],
  [/^(?:AgingIndex|DependencyRatio|ChildDependencyRatio|OldDependencyRatio)$/, Hourglass],
  [/^SexRatio$/, Scale],
  [/^MedianAge$/, CalendarClock],
  [/^(?:Births|CrudeBirthRate)/, Baby],
  [/^(?:Deaths|CrudeDeathRate)/, Flower2],
  [/^NaturalIncrease/, TrendingUpDown],
  [/^(?:Marriages|Divorces|CrudeMarriageRate|CrudeDivorceRate)/, Gem],
  [/^(?:In|Out|Net)Migration/, ArrowLeftRight],
  [/^Indigenous/, Feather],
  [/^ForeignOrigin/, Globe],
  [/^Naturalization/, IdCard],
];

function demographicsVisual(key: string): StatisticsVisual | undefined {
  const metric = DEMOGRAPHICS_KEY.exec(key)?.[1];
  // 教育程度（Tertiary／IlliteracyRate）歸教育，交給 ATLAS_KEY_ICONS
  if (!metric || /^(?:Tertiary|IlliteracyRate)/.test(metric)) return undefined;
  return visual(THEMES.population, DEMOGRAPHICS_ICONS.find(([pattern]) => pattern.test(metric))?.[1] ?? Users);
}

/**
 * Presentation semantics only. This deliberately does not import recipe or manifest
 * modules, so the statistics registry can consume it without a dependency cycle.
 */
export function getStatisticsVisual(key: string, label?: string, group?: string): StatisticsVisual {
  const environment = ENVIRONMENT_KEY_VISUALS[key];
  if (environment) return visual(THEMES[environment[0]], environment[1]);
  const demographics = demographicsVisual(key);
  if (demographics) return demographics;
  const addiction = addictionVisual(key);
  if (addiction) return addiction;
  const landslide = LANDSLIDE_KEY_VISUALS[key];
  if (landslide) return visual(THEMES[landslide[0]], landslide[1]);
  const atlas = atlasVisual(key);
  if (atlas) return atlas;
  const text = textFor(key, label, group);

  if (has(text, ['教育', 'education', '學校', '學院', '幼兒園', '國小', '國中', '高中'])) {
    if (has(text, ['teacher', '教師', '師資', 'staff', '職員'])) return visual(THEMES.education, Presentation);
    if (has(text, ['student', '學生', '幼生', '班級', 'class'])) return visual(THEMES.education, GraduationCap);
    return visual(THEMES.education, School);
  }

  if (has(text, ['醫療', 'health', 'hospital', '醫院', '病床', 'bed', 'icu', '安寧', '護理之家', '產後護理'])) {
    if (has(text, ['bed', '病床', 'icu', '安寧', 'openbeds'])) return visual(THEMES.health, BedDouble);
    if (has(text, ['長照', 'careworker', '照護', '護理之家', '產後護理'])) return visual(THEMES.health, HeartHandshake);
    if (has(text, ['physician', 'doctor', 'nurse', 'professional', '醫師', '護理師', '醫事人員', '醫療人員'])) return visual(THEMES.health, Stethoscope);
    return visual(THEMES.health, Hospital);
  }

  if (has(text, ['出生', 'birth', '新生兒'])) return visual(THEMES.utilities, Baby);
  if (has(text, ['用電', 'electricity', '售電', '電力', '供電'])) return visual(THEMES.utilities, Zap);
  if (has(text, ['供水', 'water', '用水', '水量'])) return visual(THEMES.utilities, Droplets);
  if (has(text, ['回收', 'recycl'])) return visual(THEMES.environment, Recycle);
  if (has(text, ['噪音', 'noise'])) return visual(THEMES.environment, Volume2);
  if (has(text, ['垃圾', '廢棄物', 'waste', '污染', 'pollution'])) return visual(THEMES.environment, Trash2);

  if (has(text, ['事故', 'accident', '違規', 'violation'])) return visual(THEMES.transport, TriangleAlert);
  if (has(text, ['治安', 'crime', '警政', '犯罪'])) return visual(THEMES.security, Shield);
  if (has(text, ['公車', 'bus', '客運'])) return visual(THEMES.transport, Bus);
  if (has(text, ['自行車', 'bicycle', 'bike', 'youbike'])) return visual(THEMES.transport, Bike);
  if (has(text, ['tmrt', '捷運', '鐵路', 'rail'])) return visual(THEMES.transport, TrainFront);
  if (has(text, ['機場', 'airport', '航空', 'aeronautics'])) return visual(THEMES.transport, Plane);
  if (has(text, ['港', 'maritime', '船', '航運', 'portland'])) return visual(THEMES.transport, Ship);
  if (has(text, ['道路', 'road'])) return visual(THEMES.transport, Route);
  if (has(text, ['汽車', 'automobile', 'car', '停車', 'parking', '機車', 'motorcycle'])) return visual(THEMES.transport, Car);

  if (has(text, ['住宅', 'housing', '住戶', '空屋', '居住', '建物'])) {
    return visual(THEMES.housing, House);
  }

  if (has(text, ['statslaborvillageincomemedian', '綜合所得'])) return visual(THEMES.income, Briefcase);
  if (has(text, ['勞動', '所得', '薪資', '就業', '失業', 'labor', 'employment', 'salary', 'income'])) {
    return visual(THEMES.labor, Briefcase);
  }

  if (has(text, ['漁業', 'fishery', 'aquaculture', '水產', '養殖'])) return visual(THEMES.fishery, Fish);
  if (has(text, ['畜牧', 'livestock', '養豬', '豬', '牧場', 'pasture'])) return visual(THEMES.livestock, Beef);
  if (has(text, ['林業', 'forest', '森林', '竹林', '林地', '林產'])) return visual(THEMES.forestry, Trees);
  if (has(text, ['農業', 'agricultur', '農地', '水田', '旱地', 'dryfield', '果園', '作物', '稻', 'crop'])) return visual(THEMES.agriculture, Wheat);
  if (has(text, ['urbanrental', 'riverside', 'rentaltrip'])) return visual(THEMES.transport, Bike);

  return visual(THEMES.fallback, ChartNoAxesCombined);
}

/**
 * Returns one colour per Mapbox step interval. Negative-valued metrics use the
 * six-class ColorBrewer PuOr diverging scheme; zero remains the break between
 * adjacent classes, rather than an invented neutral class.
 *
 * `direction`（只有 recipe 明確宣告方向時才傳，例如社會脆弱度 Z 分數）：不論正負都用主題序列色；
 * `descending` 反轉（值越低越深＝能力構面越弱越深）。圖例必須同時寫出反轉，不可只靠顏色。
 */
export function statisticsVisualColors(
  key: string,
  label: string,
  breaks: readonly number[],
  direction?: 'ascending' | 'descending' | 'diverging',
  options?: { palette?: 'partisan'; partyColor?: string; isDark?: boolean },
): string[] {
  // 暗底（isDark）：序列色換 darkColors、雙向換 PU_OR_6_DARK（方向同淡底，只調明度下限與彩度）；政黨色（partisan／partyColor）不分底圖。
  const dark = options?.isDark === true;
  const sequentialOf = (visualTheme: StatisticsVisual) => dark ? visualTheme.darkColors : visualTheme.colors;
  const divergingPalette = dark ? PU_OR_6_DARK : PU_OR_6;
  // partisan（選舉藍綠差）：明確宣告才用，0 為中心；不論 direction 一律綠負藍正。
  if (options?.palette === 'partisan') return resample(PARTISAN_7, breaks.length + 1);
  // 依政黨 sequential（vote_share 選了某黨）：近白 → 該黨色 → 該黨色加深。
  if (options?.partyColor) return resample(partySequentialAnchors(options.partyColor), breaks.length + 1);
  // diverging（英國房價／租金年變動率）：明確宣告的雙向 PuOr，breaks 以 0 為中間門檻（棕負紫正）。
  if (direction === 'diverging') return resample(divergingPalette, breaks.length + 1);
  if (direction) {
    const sequential = resample(sequentialOf(getStatisticsVisual(key, label)), breaks.length + 1);
    return direction === 'descending' ? sequential.reverse() : sequential;
  }
  const palette = breaks.some(value => value < 0) ? divergingPalette : sequentialOf(getStatisticsVisual(key, label));
  return resample(palette, breaks.length + 1);
}

/**
 * 單一政黨的 sequential 錨點：沿「白 → 政黨原色 → 黑」路徑取 9 個點，CIE L* 由 95 等距降到 30。
 * 等距 L* 讓 resample 後每級亮度差都夠大（含色覺模擬，見 statisticsColorAccessibility.test）；
 * rgb() 為 0–1 線性通道。
 */
function partySequentialAnchors(color: string): string[] {
  const base = rgb(color);
  const along = (u: number) => (u <= 0 ? base.map((channel) => channel + (1 - channel) * -u) : base.map((channel) => channel * (1 - u)));
  const lightnessOf = (channels: readonly number[]) => {
    const y = channels[0]! * 0.2126 + channels[1]! * 0.7152 + channels[2]! * 0.0722;
    return y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : y * (24389 / 27);
  };
  return Array.from({ length: 9 }, (_, index) => {
    const target = 95 + (30 - 95) * index / 8;
    let lo = -1;
    let hi = 0.95;
    for (let step = 0; step < 40; step++) {
      const mid = (lo + hi) / 2;
      if (lightnessOf(along(mid)) > target) lo = mid;
      else hi = mid;
    }
    return hex(along(lo));
  });
}
