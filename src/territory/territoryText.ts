/**
 * 「地方輪廓」（2026-12-14 前叫「領土格」，程式與資料路徑沿用 territory）的介面字：正本在 `src/i18n/locales/<語系>/territory.json`（中文是正本），這裡只把 t() 包成好用的物件。
 * 屬性名稱與單位來自 attributes.json（中文 label／unit，英日文 name_en／unit_en…，見 attrName、displayUnit）；來源、說明維持資料原文。
 */
import { useMemo } from "react";
import type { IndustryGroupId, RankScope, ScoreKey, StateFamilyId, TerritoryMode } from "./territoryAttributes";
import { useLocale, type LocaleSnapshot } from "../state/localeStore";
import type { StaticMessageKey } from "../i18n/keys";

export function territoryText(t: LocaleSnapshot["t"]) {
  return {
    rail: t("territory.rail"),
    /** 面板眉標隨模式換字（鄉鎮／村里模式不寫「格子」） */
    panelEyebrow: (mode: TerritoryMode) => t(mode === "town" ? "territory.panelEyebrow.town" : mode === "village" ? "territory.panelEyebrow.village" : "territory.panelEyebrow.grid"),
    panelTitle: t("territory.panelTitle"),
    unitLabel: t("territory.unitLabel"),
    rankLabel: t("territory.rankLabel"),
    groupLabel: t("territory.groupLabel"),
    groupHint: t("territory.groupHint"),
    /** 大類名稱：資料的中文大類名 → 介面語系；對不到（新大類）就顯示資料原名 */
    groupName: (group: string) => (GROUP_KEYS[group] ? t(GROUP_KEYS[group].name) : group),
    groupDesc: (group: string) => (GROUP_KEYS[group] ? t(GROUP_KEYS[group].desc) : ""),
    opacity: t("territory.opacity"),
    uncovered: t("territory.uncovered"),
    gradeNone: t("territory.grade.none"),
    gradeAria: (label: string, state: string) => t("territory.gradeAria", { label, state }),
    legendOther: t("territory.legendOther"),
    legendLowHigh: t("territory.legendLowHigh"),
    legendLowHighDistance: t("territory.legendLowHighDistance"),
    legendGradeRule: (th: { S: number; A: number; B: number; C: number }) =>
      t("territory.legendGradeRule", { s: th.S, a: th.A, b: th.B, c: th.C, s1: th.S - 1, a1: th.A - 1, b1: th.B - 1 }),
    legendNone: t("territory.legendNone"),
    legendNoneIndustry: t("territory.legendNoneIndustry"),
    legendNoneResource: t("territory.legendNoneResource"),
    legendTopClass: t("territory.legendTopClass"),
    legendNoBreaks: t("territory.legendNoBreaks"),
    legendNoStatsAtRes: t("territory.legendNoStatsAtRes"),
    legendNoStatsZoomIn: t("territory.legendNoStatsZoomIn"),
    legendNoStatsZoomInOrTown: t("territory.legendNoStatsZoomInOrTown"),
    legendNotAtLevel: t("territory.legendNotAtLevel"),
    legendZeroSplit: t("territory.legendZeroSplit"),
    legendMeters: t("territory.legendMeters"),
    compIndustry: t("territory.comp.industry"),
    industryView: (v: "spec" | "top") => (v === "spec" ? t("territory.industryView.spec") : t("territory.industryView.top")),
    industryViewLabel: t("territory.industryViewLabel"),
    legendNoneSpec: t("territory.legendNoneSpec"),
    legendSpecClass: t("territory.legendSpecClass"),
    specLabel: t("territory.specLabel"),
    specLine: (name: string, lq: string, n: string) => t("territory.specLine", { name, lq, n }),
    specNote: t("territory.specNote"),
    /** 產業 8 組的組名（19 大類併組上色） */
    industryGroup: (id: IndustryGroupId) => t(INDUSTRY_GROUP_KEYS[id]),
    /** 「出版影音及資通訊業（知識服務）」 */
    industryWithGroup: (name: string, group: string) => t("territory.industryWithGroup", { name, group }),
    legendIndustryGroups: t("territory.legendIndustryGroups"),
    specNone: t("territory.specNone"),
    unitTypeArea: t("territory.unitTypeArea"),
    compResource: t("territory.comp.resource"),
    compUnitType: t("territory.comp.unitType"),
    compForest: t("territory.comp.forest"),
    compFarm: t("territory.comp.farm"),
    compLake: t("territory.comp.lake"),
    compParts: (n: number) => t("territory.compParts", { n }),
    compBadge: t("territory.compBadge"),
    resourceOverlap: t("territory.resourceOverlap"),
    unitType: (v: unknown): string | null =>
      v === "urban" ? t("territory.unitType.urban") : v === "town" ? t("territory.unitType.town")
        : v === "rural" ? t("territory.unitType.rural") : v === "mountain" ? t("territory.unitType.mountain") : null,
    unitTypeNote: t("territory.unitTypeNote"),
    radarLabel: t("territory.radarLabel"),
    flagYes: t("territory.flag.yes"),
    flagNo: t("territory.flag.no"),
    /** 土地安穩度只看哪些災害（面板說明、卡片、圖例都要寫） */
    stabilityScope: t("territory.score.stability.scope"),
    bizShare: (count: string, pct: string) => t("territory.bizShare", { count, pct }),
    loading: t("territory.loading"),
    loadFailed: t("territory.loadFailed"),
    resNote: (label: string) => t("territory.resNote", { label }),
    coverageOnly: (areas: string) => t("territory.coverageOnly", { areas }),
    allExcept: (list: string) => t("territory.allExcept", { list }),
    zoomOut: t("territory.zoomOut"),
    zoomIn: t("territory.zoomIn"),
    zoomInOrTown: t("territory.zoomInOrTown"),
    notAtLevel: t("territory.notAtLevel"),
    modeLabel: t("territory.modeLabel"),
    modeGrid: t("territory.mode.grid"),
    modeTown: t("territory.mode.town"),
    modeVillage: t("territory.mode.village"),
    modeVillageZoomIn: t("territory.mode.villageZoomIn"),
    gridSizeLabel: t("territory.gridSize.label"),
    /** 格子大小選項：自動或 res5–9 對應的邊長 */
    gridSizeOption: (v: "auto" | number) => t(GRID_SIZE_KEYS[String(v)] ?? "territory.gridSize.auto"),
    gridSizeFixedHint: t("territory.gridSize.fixedHint"),
    gridSizeMobileHint: t("territory.gridSize.mobileHint"),
    gridSizeFixedLegend: t("territory.gridSize.fixedLegend"),
    gridSizeNotProvided: t("territory.gridSize.notProvided"),
    gridSizeNotAtSize: t("territory.gridSize.notAtSize"),
    gridSizeNotAtSizeOrTown: t("territory.gridSize.notAtSizeOrTown"),
    gridSizeNotProvidedOrTown: t("territory.gridSize.notProvidedOrTown"),
    fixedLoadingHeader: t("territory.gridSize.loadingHeader"),
    fixedLoadingIds: t("territory.gridSize.loadingIds"),
    fixedLoadingGeom: t("territory.gridSize.loadingGeom"),
    fixedLoadingColumn: t("territory.gridSize.loadingColumn"),
    fixedLoadingCell: t("territory.gridSize.loadingCell"),
    bizOther: (n: number) => t("territory.bizOther", { n }),
    bizNone: t("territory.bizNone"),
    villageValue: t("territory.villageValue"),
    villageValueNote: t("territory.villageValueNote"),
    /** 鄉鎮值（狀態大類）：格子、村里卡的小標；電力在新竹市、嘉義市各區改「全市的值」 */
    townValue: t("territory.townValue"),
    cityValue: t("territory.cityValue"),
    townValueNote: t("territory.townValueNote"),
    cityValueNote: t("territory.cityValueNote"),
    stateParts: (n: number) => t("territory.stateParts", { n }),
    legendDivergingZero: t("territory.legendDivergingZero"),
    legendDivergingCenter: (c: string) => t("territory.legendDivergingCenter", { c }),
    legendNeutral: t("territory.legendNeutral"),
    legendFewerBetter: t("territory.legendFewerBetter"),
    legendFixedBreaks: t("territory.legendFixedBreaks"),
    statePriceFromCounty: t("territory.statePriceFromCounty"),
    stateRentFromCounty: t("territory.stateRentFromCounty"),
    statePowerLocUncertain: t("territory.statePowerLocUncertain"),
    stateTransitLowRegistry: t("territory.stateTransitLowRegistry"),
    stateCareNone: t("territory.stateCareNone"),
    /** 公共運輸班次等級（格心類別）的白話；其他值回 null */
    transitLevel: (v: unknown): string | null =>
      v === "hi" ? t("territory.transitLevel.hi") : v === "lo" ? t("territory.transitLevel.lo")
        : v === "none" ? t("territory.transitLevel.none") : v === "unk" ? t("territory.transitLevel.unk") : null,
    legendTransitNote: t("territory.legendTransitNote"),
    profileEyebrow: t("territory.profile.eyebrow"),
    profileAria: t("territory.profile.aria"),
    profileClose: t("territory.profile.close"),
    profileLoading: t("territory.profile.loading"),
    profileLoadFailed: t("territory.profile.loadFailed"),
    profileRetry: t("territory.profile.retry"),
    profileSlow: t("territory.profile.slow"),
    profileReload: t("territory.profile.reload"),
    profileNotFound: t("territory.profile.notFound"),
    profileLoadingLabel: t("territory.profile.loadingLabel"),
    profileOpen: t("territory.profile.open"),
    profileHiHeading: t("territory.profile.hi.heading"),
    profileLoHeading: t("territory.profile.lo.heading"),
    profileHiLoNone: t("territory.profile.hilo.none"),
    profileSimHeading: t("territory.profile.sim.heading"),
    profileSimNote: t("territory.profile.sim.note"),
    profileSimFew: t("territory.profile.sim.few"),
    profileSimNone: t("territory.profile.sim.none"),
    profileSrcSummary: t("territory.profile.src.summary"),
    profileSrcPopulation: t("territory.profile.src.population"),
    profileSrcList: t("territory.profile.src.list"),
    profileFocus: t("territory.profile.detailView.focus"),
    profileKey: t("territory.profile.detailView.key"),
    profileLow: t("territory.profile.detailView.low"),
    profileHigh: t("territory.profile.detailView.high"),
    profileMiddle: t("territory.profile.detailView.middle"),
    profilePlain: t("territory.profile.detailView.plain"),
    profileRank: t("territory.profile.detailView.rank"),
    profileMethod: t("territory.profile.detailView.method"),
    profilePosTitle: t("territory.profile.pos.title"),
    profileMapGuide: t("territory.profile.layers.guide"),
    profileRelated: t("territory.profile.layers.related"),
    profileMapAction: (name: string) => t("territory.profile.layers.action", { name }),
    profileLayersLabel: t("territory.profile.layers.label"),
    profileLayersAria: t("territory.profile.layers.aria"),
    profileLayerPop: t("territory.profile.layers.pop"),
    profileLayerTransit: t("territory.profile.layers.transit"),
    profileLayerHazard: t("territory.profile.layers.hazard"),
    profileLegendPopTitle: t("territory.profile.legend.popTitle"),
    profileLegendTransitTitle: t("territory.profile.legend.transitTitle"),
    profileLegendHazardTitle: t("territory.profile.legend.hazardTitle"),
    profileLegendHazardSlide: t("territory.profile.legend.hazardSlide"),
    profileLegendHazardFlood: t("territory.profile.legend.hazardFlood"),
    profileLegendSub: (layer: "pop" | "transit" | "hazard", m: number) => t(layer === "pop" ? "territory.profile.legend.popNote" : layer === "transit" ? "territory.profile.legend.transitNote" : "territory.profile.legend.hazardNone", { m }),
    profileTableAria: t("territory.profile.table.aria"),
    profileTableSelf: t("territory.profile.table.self"),
    profileOpenAria: (name: string) => t("territory.profile.openAria", { name }),
    profileNavAria: t("territory.profile.nav.aria"),
    profileDetailLoading: t("territory.profile.detail.loading"),
    profileDetailFailed: t("territory.profile.detail.failed"),
    profileDetailLoadingLabel: t("territory.profile.detail.loadingLabel"),
    profileDetailNone: t("territory.profile.detail.none"),
    profileHpCounts: t("territory.profile.block.hpCounts"),
    profileStudentsElem: t("territory.profile.block.studentsElem"),
    profileCompanySetup: t("territory.profile.cl.companySetup"),
    profileCompanyExit: t("territory.profile.cl.companyExit"),
    profileChildJump: (name: string) => t("territory.profile.cl.childJump", { name }),
    profileChildPos: (county: boolean, r: string, n: number) => t(county ? "territory.profile.cl.childPosCounty" : "territory.profile.cl.childPos", { r, n }),
    profileTempAxis: t("territory.profile.cl.tempAxis"),
    profileRainAxis: t("territory.profile.cl.rainAxis"),
    profileClimateNote: t("territory.profile.cl.monthAxis"),
    profileWorkOff: t("territory.profile.cl.workOff"),
    profileSchoolOff: t("territory.profile.cl.schoolOff"),
    profileTrendPop: t("territory.profile.cl.trendPop"),
    profileTrendOld: t("territory.profile.cl.trendOld"),
    profileStudentsJunior: t("territory.profile.block.studentsJunior"),
    profileListMore: (n: number) => t("territory.profile.w8.listMore", { n }),
    profileListLess: t("territory.profile.w8.listLess"),
    profilePartialYear: t("territory.profile.block.hpPartial"),
    profileNoteLabel: t("territory.profile.note.label"),
    profileNoteAria: (name: string) => t("territory.profile.note.aria", { name }),
    profileMale: t("territory.profile.block.male"),
    profileFemale: t("territory.profile.block.female"),
    profilePyramidNote: t("territory.profile.block.pyramidNote"),
    profilePyramidAria: (name: string, m: string, f: string) => t("territory.profile.block.pyramidAria", { name, m, f }),
    profileSparkAria: (name: string, y1: number, v1: string, y2: number, v2: string) => t("territory.profile.block.sparkAria", { name, y1, v1, y2, v2 }),
    profilePresNote: t("territory.profile.block.presNote"),
    profileMore: (n: number) => t("territory.profile.more", { n }),
    profileSimGo: (name: string) => t("territory.profile.sim.go", { name }),
    profileSrcRank: (n: number) => t("territory.profile.src.rank", { n }),
    stateGradeLabel: t("territory.stateGradeLabel"),
    stateGradeLine: (grade: string, score: string, beat: string) => t("territory.stateGradeLine", { grade, score, beat }),
    /** 狀態大類各家族的來源行（英日文用；中文用資料的 source_label） */
    stateSource: (id: StateFamilyId) => t(STATE_SOURCE_KEYS[id]),
    /** 狀態組收合鈕：說明（formula）與來源行摘要 */
    hazardBrief: (key: string) => {
      switch (key) {
        case "landslide_hist_ratio": return t("territory.brief.slideHistory");
        case "landslide_114_ratio": return t("territory.brief.slide2025");
        case "landslide_growing": return t("territory.brief.slideGrowth");
        default: return null;
      }
    },
    stateExplain: t("territory.stateExplain"),
    stateExplainAria: (name: string) => t("territory.stateExplainAria", { name }),
    stateSourceSummary: t("territory.stateSourceSummary"),
    cardEyebrow: t("territory.cardEyebrow"),
    cardEyebrowTown: t("territory.cardEyebrowTown"),
    cardEyebrowVillage: t("territory.cardEyebrowVillage"),
    cardClose: t("territory.cardClose"),
    beatAll: (n: number) => t("territory.beatAll", { n }),
    beatArea: (n: number, area: string) => t("territory.beatArea", { n, area }),
    beatAllTown: (n: number) => t("territory.beatAllTown", { n }),
    beatAreaTown: (n: number, area: string) => t("territory.beatAreaTown", { n, area }),
    beatAllVillage: (n: number) => t("territory.beatAllVillage", { n }),
    beatAreaVillage: (n: number, area: string) => t("territory.beatAreaVillage", { n, area }),
    rankNation: t("territory.rankNation"),
    rankCounty: t("territory.rankCounty"),
    rankType: t("territory.rankType"),
    rankTypeHint: t("territory.rankTypeHint"),
    rankScopeLabel: t("territory.rankScopeLabel"),
    scopeName: (scope: RankScope) => t(scope === "county" ? "territory.rankCounty" : scope === "type" ? "territory.rankType" : "territory.rankNation"),
    /** 分數標題後綴：全台不加、縣市內「（縣市內）」、同類型「（同類型）」 */
    scopeSuffix: (scope: RankScope) => (scope === "county" ? t("territory.scopeSuffix.county") : scope === "type" ? t("territory.scopeSuffix.type") : ""),
    /** 財力／房價本格成交不足、取自周邊較大的格子（label＝那一級的格子大小） */
    fromNeighbourAt: (label: string) => t("territory.fromNeighbourAt", { label }),
    /** 解析度白話（H3 平均邊長：res5 約 10 km、res6 約 3.5 km、res7 約 1.2 km、res8 約 460 m、res9 約 170 m，站主拍板 res9 叫「約 200 公尺格」） */
    resLabel: (res: number): string | null =>
      res === 5 ? t("territory.res.5") : res === 6 ? t("territory.res.6") : res === 7 ? t("territory.res.7")
        : res === 8 ? t("territory.res.8") : res === 9 ? t("territory.res.9") : null,
    /** 級別白話：格子 res 同 resLabel；鄉鎮、村里是行政區單位 */
    levelLabel: (level: number | string): string =>
      level === "town" ? t("territory.mode.town") : level === "village" ? t("territory.mode.village") : levelResLabel(t, Number(level)),
    scoreLabel: (key: ScoreKey) => t(SCORE_TEXT_KEYS[key].label),
    scoreBlurb: (key: ScoreKey, county: boolean) =>
      t(county && key === "score_wealth" ? "territory.score.wealth.blurbCounty" : SCORE_TEXT_KEYS[key].blurb),
    /** 分數標籤的介面名（全台那欄的 key 或 _cty／_typ 變體都可） */
    scoreLabelOf: (key: string) => (SCORE_TEXT_KEYS as Record<string, { label: string }>)[key.replace(/_(cty|typ)$/, "")]
      ? t((SCORE_TEXT_KEYS as Record<string, { label: string }>)[key.replace(/_(cty|typ)$/, "")]!.label as never) : null,
  };
}
function levelResLabel(t: LocaleSnapshot["t"], res: number): string {
  const key = ({ 5: "territory.res.5", 6: "territory.res.6", 7: "territory.res.7", 8: "territory.res.8", 9: "territory.res.9" } as const)[res as 5 | 6 | 7 | 8 | 9];
  return key ? t(key) : "";
}
export type TerritoryText = ReturnType<typeof territoryText>;

/** 卡片眉標：格子卡帶格子大小白話；鄉鎮卡、村里卡不帶 */
export function eyebrowText(T: TerritoryText, mode: TerritoryMode, res: number): string {
  if (mode === "town") return T.cardEyebrowTown;
  if (mode === "village") return T.cardEyebrowVillage;
  return `${T.cardEyebrow}${T.resLabel(res) ? ` · ${T.resLabel(res)}` : ""}`;
}

/** 能力條說明：贏過 全台／縣市 X% 的 格子／鄉鎮／村里 */
export function beatCaption(T: TerritoryText, mode: TerritoryMode, n: number, area: string | null): string {
  if (mode === "town") return area ? T.beatAreaTown(n, area) : T.beatAllTown(n);
  if (mode === "village") return area ? T.beatAreaVillage(n, area) : T.beatAllVillage(n);
  return area ? T.beatArea(n, area) : T.beatAll(n);
}

/** 元件用：語系切換時跟著換字 */
export function useTerritoryText(): TerritoryText {
  const { t } = useLocale();
  return useMemo(() => territoryText(t), [t]);
}

const SCORE_TEXT_KEYS = {
  score_response: { label: "territory.score.response.label", blurb: "territory.score.response.blurb" },
  score_wealth: { label: "territory.score.wealth.label", blurb: "territory.score.wealth.blurb" },
  score_convenience: { label: "territory.score.convenience.label", blurb: "territory.score.convenience.blurb" },
  score_prosperity: { label: "territory.score.prosperity.label", blurb: "territory.score.prosperity.blurb" },
  score_tourism: { label: "territory.score.tourism.label", blurb: "territory.score.tourism.blurb" },
  score_stability: { label: "territory.score.stability.label", blurb: "territory.score.stability.blurb" },
} as const satisfies Record<ScoreKey, { label: StaticMessageKey; blurb: StaticMessageKey }>;

/** 資料的中文大類名 → 介面字 key（寫全名，localeParity 才找得到有人用） */
const GROUP_KEYS: Record<string, { name: StaticMessageKey; desc: StaticMessageKey }> = {
  地形: { name: "territory.group.terrain", desc: "territory.groupDesc.terrain" },
  資源: { name: "territory.group.resource", desc: "territory.groupDesc.resource" },
  人口: { name: "territory.group.population", desc: "territory.groupDesc.population" },
  產業: { name: "territory.group.industry", desc: "territory.groupDesc.industry" },
  地價: { name: "territory.group.land", desc: "territory.groupDesc.land" },
  生活機能: { name: "territory.group.life", desc: "territory.groupDesc.life" },
  交通: { name: "territory.group.transport", desc: "territory.groupDesc.transport" },
  應變: { name: "territory.group.response", desc: "territory.groupDesc.response" },
  災害: { name: "territory.group.hazard", desc: "territory.groupDesc.hazard" },
  觀光文化: { name: "territory.group.tourism", desc: "territory.groupDesc.tourism" },
  狀態: { name: "territory.group.state", desc: "territory.groupDesc.state" },
};

/** 狀態家族 → 來源行 key（寫全名，localeParity 才找得到有人用） */
const STATE_SOURCE_KEYS: Record<StateFamilyId, StaticMessageKey> = {
  population: "territory.stateSource.population",
  housing: "territory.stateSource.housing",
  jobs: "territory.stateSource.jobs",
  shelter: "territory.stateSource.shelter",
  power: "territory.stateSource.power",
  care: "territory.stateSource.care",
  transit: "territory.stateSource.transit",
};

/** 格子大小選項 → 介面字 key（寫全名，localeParity 才找得到有人用） */
const GRID_SIZE_KEYS: Record<string, StaticMessageKey> = {
  auto: "territory.gridSize.auto",
  "5": "territory.gridSize.r5",
  "6": "territory.gridSize.r6",
  "7": "territory.gridSize.r7",
  "8": "territory.gridSize.r8",
  "9": "territory.gridSize.r9",
};

/** 產業組 id → 介面字 key（寫全名，localeParity 才找得到有人用） */
const INDUSTRY_GROUP_KEYS: Record<IndustryGroupId, StaticMessageKey> = {
  primary: "territory.industryGroup.primary",
  manufacturing: "territory.industryGroup.manufacturing",
  utilities: "territory.industryGroup.utilities",
  construction: "territory.industryGroup.construction",
  commerce: "territory.industryGroup.commerce",
  leisure: "territory.industryGroup.leisure",
  knowledge: "territory.industryGroup.knowledge",
  public: "territory.industryGroup.public",
};

/** 地方輪廓屬性載入的 loadingRegistry 標籤（同其他 loader 用中文） */
export const TERRITORY_LOADING_LABEL = "地方輪廓屬性";
