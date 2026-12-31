/**
 * 美國屬地第 2–3 波（2026-12-24）分級面：一層多指標用面板切換，缺值畫灰「無資料」（0 是 0，不是缺值）。
 * 引擎：hook `useUstMetricLayers.ts`、圖例 `ustLegends.tsx`、popup 重用 `makePhPanel`。
 */
import type { L3, PhField, PhLayerSpec, PhNote } from "../../data/intlLayerShared";
import type { UstMetricKey } from "./keys";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";

export const UST_METRIC_FETCHED_AT = "2026-12-24";

export type UstPalette = "YlGnBu" | "YlOrBr" | "BuPu" | "viridis";
export interface UstMetric {
  value: string;
  prop: string;
  /** 有值＝分母欄位，畫「prop ÷ ratioOf × 100」；分母缺值或 0 視為無資料 */
  ratioOf?: string;
  sourceLayer: string;
  label: L3;
  /** 圖例上的單位、分母與年度 */
  caption: L3;
  breaks?: readonly number[];
  bandLabels?: readonly (string | L3)[];
  palette?: UstPalette;
  categories?: readonly { value: string; color: string; label: L3 }[];
}
export interface UstMetricLayerIds { sourceLayer: string; fill: string; line: string }
export interface UstMetricSpec {
  key: UstMetricKey;
  cc: "pr" | "gu";
  file: string;
  sourceId: string;
  srcMinzoom: number;
  color: string;
  count: number;
  layers: readonly UstMetricLayerIds[];
  metrics: readonly UstMetric[];
  /** popup 標題 */
  titleFallback: L3;
  fields: readonly PhField[];
  legendNotes: readonly L3[];
  popupNotes: readonly PhNote[];
  sourceOrg: string | L3;
  sourceUrl: string;
  license: string | L3;
  loading: L3;
}

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const PD = l3("公有領域（美國聯邦政府著作）", "Public domain (U.S. federal government work)", "パブリックドメイン（米国連邦政府著作物）");
const UNSTATED = l3("授權未明示", "License not stated", "ライセンスは明示されていない");
const money = (prop: string, label: L3, showMissing = true): PhField => ({ prop, label, kind: "num", unit: "USD", showMissing });
const num = (prop: string, label: L3, extra: Partial<PhField> = {}): PhField => ({ prop, label, kind: "num", showMissing: true, ...extra });
const MUNI: PhField = { prop: "municipio", label: l3("市（Municipio）", "Municipio", "ムニシピオ") };
const VILLAGE: PhField = { prop: "village", label: l3("村", "Village", "ビレッジ") };

const RUCC_PR: NonNullable<UstMetric["categories"]> = [
  { value: "1", color: "#f59e0b", label: l3("百萬人以上都會區", "Metro, 1 million+", "都市圏（100 万人以上）") },
  { value: "2", color: "#fbbf24", label: l3("25 萬–100 萬人都會區", "Metro, 250k–1 million", "都市圏（25 万–100 万人）") },
  { value: "3", color: "#fde68a", label: l3("25 萬人以下都會區", "Metro, under 250k", "都市圏（25 万人未満）") },
  { value: "4", color: "#38bdf8", label: l3("非都會，都市人口 2 萬以上、鄰近都會", "Non-metro, urban 20k+, adjacent", "非都市圏・都市人口 2 万以上・隣接") },
  { value: "6", color: "#0ea5e9", label: l3("非都會，都市人口 5 千–2 萬、鄰近都會", "Non-metro, urban 5k–20k, adjacent", "非都市圏・都市人口 5 千–2 万・隣接") },
  { value: "8", color: "#4ade80", label: l3("非都會，都市人口 5 千以下、鄰近都會", "Non-metro, urban under 5k, adjacent", "非都市圏・都市人口 5 千未満・隣接") },
  { value: "9", color: "#16a34a", label: l3("非都會，都市人口 5 千以下、不鄰近都會", "Non-metro, urban under 5k, not adjacent", "非都市圏・都市人口 5 千未満・非隣接") },
];
const RUCC_MAP = Object.fromEntries(RUCC_PR.map((c) => [c.value, c.label]));

const PARTY = [
  ["pnp", "新進步黨（PNP）", "New Progressive Party (PNP)", "新進歩党（PNP）"],
  ["ppd", "人民民主黨（PPD）", "Popular Democratic Party (PPD)", "人民民主党（PPD）"],
  ["pip", "獨立黨（PIP）", "Independence Party (PIP)", "独立党（PIP）"],
  ["mvc", "公民勝利運動（MVC）", "Citizens' Victory Movement (MVC)", "市民勝利運動（MVC）"],
  ["pd", "尊嚴計畫（PD）", "Project Dignity (PD)", "尊厳プロジェクト（PD）"],
] as const;
const share = (p: (typeof PARTY)[number], breaks: readonly number[], bandLabels: readonly string[]): UstMetric => ({
  value: p[0], prop: `votes_${p[0]}`, ratioOf: "total_votes", sourceLayer: "municipio",
  label: l3(`${p[1]}得票率`, `${p[2]} vote share`, `${p[3]}の得票率`),
  caption: l3("占該市州長選舉總票數的百分比（2024）", "Percent of all governor votes in the municipio (2024)", "知事選の総票数に占める割合（2024）"),
  palette: "BuPu", breaks, bandLabels,
});

const CRIMES = [
  ["homicide", "兇殺", "Homicide", "殺人", [1, 3, 5, 10, 20]],
  ["rape", "性侵", "Rape", "性的暴行", [1, 3, 5, 10, 20]],
  ["robbery", "強盜", "Robbery", "強盗", [1, 5, 10, 20, 50]],
  ["aggravated_assault", "加重傷害", "Aggravated assault", "加重暴行", [10, 20, 40, 80, 160]],
  ["burglary", "入室竊盜", "Burglary", "侵入窃盗", [5, 10, 20, 35, 70]],
  ["larceny", "一般竊盜", "Larceny", "窃盗", [10, 20, 40, 80, 160]],
  ["vehicle_theft", "汽車失竊", "Vehicle theft", "自動車盗", [1, 5, 10, 20, 50]],
  ["human_trafficking", "人口販運", "Human trafficking", "人身取引", [1]],
] as const;
const intBands = (b: readonly number[]) => [
  b[0] === 1 ? "0" : `<${b[0]}`,
  ...b.slice(0, -1).map((x, i) => (b[i + 1]! - x === 1 ? `${x}` : `${x}–${b[i + 1]! - 1}`)),
  `≥${b[b.length - 1]}`,
];
const crimeMetric = (prop: string, zh: string, en: string, ja: string, breaks: readonly number[]): UstMetric => ({
  value: prop, prop, sourceLayer: "municipio", label: l3(zh, en, ja),
  caption: l3("件數，2026 年 1–9 月初步通報，未除以人口", "Counts, preliminary reports Jan–Sep 2026, not per capita", "件数、2026 年 1–9 月の速報値、人口比ではない"),
  palette: "YlOrBr", breaks, bandLabels: intBands(breaks),
});

const EAL_NOTE = l3("分級用預期年損失（模型估計，2025 年 12 月版）；FEMA 對當地的綜合風險評級是「資料不足」，因此不顯示評級", "Classes use expected annual loss (model estimate, December 2025). FEMA's composite rating here is 'insufficient data', so no rating is shown", "区分は年間期待損失（モデル推計、2025 年 12 月版）。FEMA の総合リスク評価は「データ不足」のため表示しない");
const eal = (sourceLayer: string, breaks: readonly number[], bandLabels: readonly L3[]): UstMetric => ({
  value: "eal", prop: "expected_annual_loss_usd", sourceLayer, label: l3("預期年損失", "Expected annual loss", "年間期待損失"),
  caption: l3("美元／年，各類天災的模型估計加總", "USD per year, modelled across natural hazards", "米ドル／年、各種自然災害のモデル推計"), palette: "YlOrBr", breaks, bandLabels,
});
const usdBand = (zh: string, en: string): L3 => l3(zh, en, zh);

export const UST_METRIC_SPECS: readonly UstMetricSpec[] = [
  {
    key: "prSocioeconomic", cc: "pr", file: "pr_socioeconomic.pmtiles", sourceId: "pr-socioeconomic", srcMinzoom: 6, color: "#38bdf8", count: 1017,
    layers: [
      { sourceLayer: "municipio", fill: "pr-socioeconomic-municipio-fill", line: "pr-socioeconomic-municipio-line" },
      { sourceLayer: "tract", fill: "pr-socioeconomic-tract-fill", line: "pr-socioeconomic-tract-line" },
    ],
    metrics: [
      { value: "income", prop: "median_household_income", sourceLayer: "municipio", label: l3("家戶所得中位數（市）", "Median household income (municipio)", "世帯所得の中央値（市）"), caption: l3("美元／年（2020–2024 抽樣估計）", "USD per year (ACS 2020–2024)", "米ドル／年（2020–2024 推計）"), palette: "YlGnBu", breaks: [20000, 22000, 24000, 26500, 31000], bandLabels: ["<20k", "20–22k", "22–24k", "24–26.5k", "26.5–31k", "≥31k"] },
      { value: "income_tract", prop: "median_household_income", sourceLayer: "tract", label: l3("家戶所得中位數（普查區）", "Median household income (tract)", "世帯所得の中央値（国勢調査区）"), caption: l3("美元／年（2020–2024 抽樣估計；灰色＝未公布）", "USD per year (ACS 2020–2024; grey = not published)", "米ドル／年（2020–2024 推計。灰色は未公表）"), palette: "YlGnBu", breaks: [16000, 20000, 25000, 32000, 44000], bandLabels: ["<16k", "16–20k", "20–25k", "25–32k", "32–44k", "≥44k"] },
      { value: "value", prop: "median_home_value", sourceLayer: "municipio", label: l3("自有住宅價值中位數（市）", "Median home value (municipio)", "持ち家価値の中央値（市）"), caption: l3("美元，屋主自評（2020–2024 抽樣估計）", "USD, owner-estimated (ACS 2020–2024)", "米ドル、所有者の自己評価（2020–2024 推計）"), palette: "YlOrBr", breaks: [94000, 105000, 116000, 132000, 154000], bandLabels: ["<94k", "94–105k", "105–116k", "116–132k", "132–154k", "≥154k"] },
      { value: "value_tract", prop: "median_home_value", sourceLayer: "tract", label: l3("自有住宅價值中位數（普查區）", "Median home value (tract)", "持ち家価値の中央値（国勢調査区）"), caption: l3("美元，屋主自評（2020–2024 抽樣估計；灰色＝未公布）", "USD, owner-estimated (ACS 2020–2024; grey = not published)", "米ドル、自己評価（2020–2024 推計。灰色は未公表）"), palette: "YlOrBr", breaks: [90000, 105000, 125000, 155000, 192000], bandLabels: ["<90k", "90–105k", "105–125k", "125–155k", "155–192k", "≥192k"] },
      { value: "rent", prop: "median_gross_rent", sourceLayer: "municipio", label: l3("租金中位數", "Median gross rent", "家賃の中央値"), caption: l3("美元／月，含水電（2020–2024 抽樣估計）", "USD per month incl. utilities (ACS 2020–2024)", "米ドル／月、光熱費込み（2020–2024 推計）"), palette: "BuPu", breaks: [455, 490, 530, 580, 680], bandLabels: ["<455", "455–490", "490–530", "530–580", "580–680", "≥680"] },
      { value: "aggregate", prop: "aggregate_home_value", sourceLayer: "municipio", label: l3("自有住宅價值總和", "Aggregate home value", "持ち家価値の総額"), caption: l3("美元，全市屋主住宅價值加總（抽樣估計，不是成交金額）", "USD, sum of owner-occupied home values (survey estimate, not sales)", "米ドル、持ち家価値の合計（推計で取引額ではない）"), palette: "viridis", breaks: [450e6, 730e6, 1100e6, 1700e6, 3500e6], bandLabels: ["<4.5 億", "4.5–7.3 億", "7.3–11 億", "11–17 億", "17–35 億", "≥35 億"].map((z, i) => l3(z, ["<450M", "450–730M", "0.73–1.1B", "1.1–1.7B", "1.7–3.5B", "≥3.5B"][i]!, z)) },
      { value: "fmr", prop: "fmr_2br_usd", sourceLayer: "municipio", label: l3("兩房公平市場租金", "Fair market rent (2-bedroom)", "公正市場家賃（2 寝室）"), caption: l3("美元／月，住房部 2027 年度政策基準，不是實際成交租金", "USD per month, HUD FY2027 policy standard, not actual rents", "米ドル／月、HUD 2027 年度の政策基準で実勢家賃ではない"), palette: "BuPu", breaks: [530, 570, 610, 650, 700], bandLabels: ["<530", "530–570", "570–610", "610–650", "650–700", "≥700"] },
      { value: "rural", prop: "rural_urban_code", sourceLayer: "municipio", label: l3("城鄉分類", "Urban–rural class", "都市・農村区分"), caption: l3("農業部城鄉連續分類（2023）", "USDA Rural-Urban Continuum Codes (2023)", "農務省の都市・農村区分（2023）"), categories: RUCC_PR },
    ],
    titleFallback: l3("社經指標", "Socioeconomic indicators", "社会経済指標"),
    fields: [
      money("median_household_income", l3("家戶所得中位數", "Median household income", "世帯所得の中央値")), money("median_home_value", l3("住宅價值中位數", "Median home value", "住宅価値の中央値")),
      money("median_gross_rent", l3("租金中位數", "Median gross rent", "家賃の中央値"), false), money("aggregate_home_value", l3("住宅價值總和", "Aggregate home value", "住宅価値の総額"), false),
      money("fmr_1br_usd", l3("公平市場租金（一房）", "FMR 1-bedroom", "公正市場家賃（1 寝室）"), false), money("fmr_2br_usd", l3("公平市場租金（兩房）", "FMR 2-bedroom", "公正市場家賃（2 寝室）"), false), money("fmr_3br_usd", l3("公平市場租金（三房）", "FMR 3-bedroom", "公正市場家賃（3 寝室）"), false),
      { prop: "rural_urban_code", label: l3("城鄉分類", "Urban–rural", "都市・農村"), map: RUCC_MAP }, MUNI,
    ],
    legendNotes: [l3("全部是抽樣或政策估計值，不是成交資料；灰色＝未公布，不是 0。租金、公平市場租金與城鄉分類只有市級", "All survey or policy estimates, not transactions; grey = not published, not zero. Rent, FMR and class exist at municipio level only", "すべて推計・政策値で取引データではない。灰色は未公表で 0 ではない。家賃・公正市場家賃・区分は市単位のみ")],
    popupNotes: [], sourceOrg: "U.S. Census Bureau ACS 2020–2024（PRCS）；USDA ERS；HUD", sourceUrl: "https://www.census.gov/programs-surveys/acs", license: PD,
    loading: l3("波多黎各社經指標載入中", "Loading Puerto Rico socioeconomic indicators", "プエルトリコの社会経済指標を読み込み中"),
  },
  {
    key: "guSocioeconomic", cc: "gu", file: "gu_socioeconomic.pmtiles", sourceId: "gu-socioeconomic", srcMinzoom: 7, color: "#38bdf8", count: 19,
    layers: [{ sourceLayer: "village", fill: "gu-socioeconomic-village-fill", line: "gu-socioeconomic-village-line" }],
    metrics: [
      { value: "population", prop: "population", sourceLayer: "village", label: l3("人口", "Population", "人口"), caption: l3("人（2020 普查）", "Persons (2020 Census)", "人（2020 年国勢調査）"), palette: "YlOrBr", breaks: [1000, 2500, 5000, 10000, 20000], bandLabels: ["<1,000", "1,000–2,500", "2,500–5,000", "5,000–10,000", "10,000–20,000", "≥20,000"] },
      { value: "age", prop: "median_age", sourceLayer: "village", label: l3("年齡中位數", "Median age", "年齢の中央値"), caption: l3("歲（2020 普查）", "Years (2020 Census)", "歳（2020 年国勢調査）"), palette: "BuPu", breaks: [30, 32, 34, 36], bandLabels: ["<30", "30–32", "32–34", "34–36", "≥36"] },
      { value: "households", prop: "households", sourceLayer: "village", label: l3("家戶數", "Households", "世帯数"), caption: l3("戶（2020 普查）", "Households (2020 Census)", "世帯（2020 年国勢調査）"), palette: "YlGnBu", breaks: [500, 1000, 2000, 5000], bandLabels: ["<500", "500–1,000", "1,000–2,000", "2,000–5,000", "≥5,000"] },
    ],
    titleFallback: l3("村社經指標", "Village indicators", "ビレッジの指標"),
    fields: [
      num("population", l3("人口", "Population", "人口")), num("median_age", l3("年齡中位數", "Median age", "年齢の中央値"), { digits: 1 }), num("households", l3("家戶數", "Households", "世帯数")),
      num("island_fmr_2br_usd", l3("兩房公平市場租金（全島單一值）", "FMR 2-bedroom (island-wide)", "公正市場家賃 2 寝室（全島一律）"), { unit: "USD" }),
      { prop: "island_rural_urban_code", label: l3("城鄉分類（全島單一值）", "Urban–rural code (island-wide)", "都市・農村区分（全島一律）"), map: { "5": l3("非都會，都市人口 2 萬以上、不鄰近都會", "Non-metro, urban 20k+, not adjacent", "非都市圏・都市人口 2 万以上・非隣接") } },
      VILLAGE,
    ],
    legendNotes: [l3("2020 年普查，之後不逐年更新；村級所得、房價、租金未收。公平市場租金與城鄉分類全島只有一個值，只在點開的資訊卡列出", "2020 Census, not updated annually; village income, home value and rent not collected. FMR and urban–rural code are island-wide and shown only in the popup", "2020 年国勢調査で毎年更新はない。村の所得・住宅価値・家賃は未収録。公正市場家賃と区分は全島一律のためポップアップのみ")],
    popupNotes: [], sourceOrg: "U.S. Census Bureau 2020 Island Areas Demographic Profile；USDA ERS；HUD", sourceUrl: "https://www.census.gov/programs-surveys/decennial-census.html", license: PD,
    loading: l3("關島社經指標載入中", "Loading Guam socioeconomic indicators", "グアムの社会経済指標を読み込み中"),
  },
  {
    key: "prGovernor2024", cc: "pr", file: "pr_governor_2024.pmtiles", sourceId: "pr-governor-2024", srcMinzoom: 6, color: "#60a5fa", count: 78,
    layers: [{ sourceLayer: "municipio", fill: "pr-governor-2024-fill", line: "pr-governor-2024-line" }],
    metrics: [
      { value: "leading", prop: "leading_party", sourceLayer: "municipio", label: l3("得票最多的政黨", "Leading party", "最多得票の政党"), caption: l3("各市州長選舉得票最多者所屬政黨（2024）", "Party of the top governor candidate in each municipio (2024)", "各市の知事選で最多得票した党（2024）"),
        categories: [{ value: "PNP", color: "#3b82f6", label: l3("新進步黨（PNP）", "New Progressive Party (PNP)", "新進歩党（PNP）") }, { value: "PPD", color: "#ef4444", label: l3("人民民主黨（PPD）", "Popular Democratic Party (PPD)", "人民民主党（PPD）") }, { value: "PIP", color: "#22c55e", label: l3("獨立黨（PIP）", "Independence Party (PIP)", "独立党（PIP）") }] },
      share(PARTY[0], [30, 35, 40, 45, 50], ["<30%", "30–35%", "35–40%", "40–45%", "45–50%", "≥50%"]),
      share(PARTY[1], [15, 20, 25, 30, 35], ["<15%", "15–20%", "20–25%", "25–30%", "30–35%", "≥35%"]),
      share(PARTY[2], [15, 20, 30, 40], ["<15%", "15–20%", "20–30%", "30–40%", "≥40%"]),
      share(PARTY[3], [0.05, 0.1, 0.2, 0.3], ["<0.05%", "0.05–0.1%", "0.1–0.2%", "0.2–0.3%", "≥0.3%"]),
      share(PARTY[4], [3, 4, 6, 8, 10], ["<3%", "3–4%", "4–6%", "6–8%", "8–10%", "≥10%"]),
    ],
    titleFallback: l3("州長選舉 2024", "Governor election 2024", "知事選 2024"),
    fields: [
      { prop: "leading_party", label: l3("得票最多政黨", "Leading party", "最多得票の党"), map: { PNP: l3("新進步黨（PNP）", "New Progressive Party (PNP)", "新進歩党（PNP）"), PPD: l3("人民民主黨（PPD）", "Popular Democratic Party (PPD)", "人民民主党（PPD）"), PIP: l3("獨立黨（PIP）", "Independence Party (PIP)", "独立党（PIP）") } }, num("leading_share_pct", l3("最高得票率", "Leading share", "最多得票率"), { digits: 1, unit: "%" }),
      ...PARTY.map((p) => num(`votes_${p[0]}`, l3(`${p[1]}票數`, `${p[2]} votes`, `${p[3]}の票数`))),
      num("votes_otr", l3("其他票數", "Other votes", "その他の票数")), num("total_votes", l3("總票數", "Total votes", "総票数")), num("registered", l3("登記選民", "Registered voters", "登録有権者")), MUNI,
    ],
    legendNotes: [l3("第三方彙整的非官方結果（授權未明示），不是選舉委員會的正式檔；缺席、提前投票等無法歸到市的票沒有計入", "Unofficial third-party compilation (license not stated), not the election commission's file; absentee and early votes that cannot be assigned to a municipio are excluded", "第三者集計の非公式結果（ライセンス未明示）。不在者・期日前など市に割り振れない票は含まない")],
    popupNotes: [{ text: l3("非官方彙整", "Unofficial compilation", "非公式の集計") }],
    sourceOrg: "Comisión Estatal de Elecciones（經 electionspuertorico.org 彙整）；U.S. Census Bureau", sourceUrl: "https://www.electionspuertorico.org/datos/2024/escrutinio/estatal.csv", license: UNSTATED,
    loading: l3("波多黎各州長選舉載入中", "Loading Puerto Rico governor election", "プエルトリコ知事選を読み込み中"),
  },
  {
    key: "prCrimeStats", cc: "pr", file: "pr_crime_stats.pmtiles", sourceId: "pr-crime-stats", srcMinzoom: 6, color: "#f97316", count: 78,
    layers: [{ sourceLayer: "municipio", fill: "pr-crime-stats-fill", line: "pr-crime-stats-line" }],
    metrics: [crimeMetric("total", "第一類犯罪合計", "All Part I offences", "第 1 類犯罪の合計", [50, 80, 120, 200, 400]), ...CRIMES.map((c) => crimeMetric(c[0], c[1], c[2], c[3], c[4]))],
    titleFallback: l3("犯罪通報", "Reported offences", "犯罪の届出"),
    fields: [num("total", l3("合計", "Total", "合計")), ...CRIMES.map((c) => num(c[0], l3(c[1], c[2], c[3]))), MUNI],
    legendNotes: [l3("2026 年 1–9 月警方初步通報件數，可能修訂；未除以人口，人多的地方件數自然較高；不含第二類犯罪", "Preliminary police reports Jan–Sep 2026, subject to revision; not per capita, so populous places show more; Part II offences excluded", "2026 年 1–9 月の警察の速報値（修正の可能性）。人口比ではないため人口が多いほど多い。第 2 類犯罪は含まない")],
    popupNotes: [{ text: l3("2026 年 1–9 月初步件數", "Preliminary, Jan–Sep 2026", "2026 年 1–9 月の速報値") }],
    sourceOrg: "Policía de Puerto Rico（經 Instituto de Estadísticas de Puerto Rico），授權未明示", sourceUrl: "https://estadisticas.pr/", license: UNSTATED,
    loading: l3("波多黎各犯罪通報載入中", "Loading Puerto Rico offence reports", "プエルトリコの犯罪届出を読み込み中"),
  },
  {
    key: "prLandslideSusceptibility", cc: "pr", file: "pr_landslide_susceptibility.pmtiles", sourceId: "pr-landslide-susceptibility", srcMinzoom: 6, color: "#f59e0b", count: 78,
    layers: [{ sourceLayer: "municipio", fill: "pr-landslide-susceptibility-fill", line: "pr-landslide-susceptibility-line" }],
    metrics: [
      { value: "share", prop: "susceptible_km2", ratioOf: "area_km2", sourceLayer: "municipio", label: l3("易崩塌地形占比", "Share of landslide-prone terrain", "崩壊しやすい地形の割合"), caption: l3("占全市面積的百分比（地形模型估計，2024）", "Percent of municipio area (terrain model, 2024)", "市の面積に占める割合（地形モデル、2024）"), palette: "YlOrBr", breaks: [50, 65, 80, 90, 97], bandLabels: ["<50%", "50–65%", "65–80%", "80–90%", "90–97%", "≥97%"] },
      { value: "inventory", prop: "inventory_landslides", sourceLayer: "municipio", label: l3("清冊登錄崩塌數", "Landslides in inventory", "台帳の崩壊数"), caption: l3("處（USGS 崩塌清冊筆數；0 代表清冊沒有登錄）", "Count in the USGS inventory; 0 = none recorded", "USGS 台帳の件数。0 は登録なし"), palette: "BuPu", breaks: [1, 25, 200, 700, 2500], bandLabels: ["0", "1–24", "25–199", "200–699", "700–2,499", "≥2,500"] },
    ],
    titleFallback: l3("崩塌易感性", "Landslide susceptibility", "斜面崩壊のしやすさ"),
    fields: [
      num("susceptible_share", l3("易崩塌地形占比", "Susceptible share", "崩壊しやすい割合"), { format: (v) => `${(Number(v) * 100).toFixed(1)}%` }),
      { prop: "susceptible_km2", label: l3("易崩塌面積", "Susceptible area", "崩壊しやすい面積"), kind: "area" }, { prop: "area_km2", label: l3("全市面積", "Municipio area", "市の面積"), kind: "area" },
      num("inventory_landslides", l3("清冊登錄崩塌數", "Inventory landslides", "台帳の崩壊数")), MUNI,
    ],
    legendNotes: [l3("由坡度與起伏推估的易感地形，不是實際崩塌紀錄，也不是即時警戒", "Terrain-model susceptibility from slope and relief; not landslide records or live warnings", "傾斜と起伏から推定した地形モデルで、実際の崩壊記録や警報ではない")],
    popupNotes: [], sourceOrg: "USGS（slope–relief threshold landslide susceptibility，2024）", sourceUrl: "https://www.sciencebase.gov/", license: "CC0 1.0",
    loading: l3("波多黎各崩塌易感性載入中", "Loading Puerto Rico landslide susceptibility", "プエルトリコの崩壊しやすさを読み込み中"),
  },
  {
    key: "prRiskIndex", cc: "pr", file: "pr_risk_index.pmtiles", sourceId: "pr-risk-index", srcMinzoom: 6, color: "#ef4444", count: 78,
    layers: [{ sourceLayer: "municipio", fill: "pr-risk-index-fill", line: "pr-risk-index-line" }],
    metrics: [eal("municipio", [12e6, 17e6, 27e6, 38e6, 83e6], [usdBand("<1,200 萬", "<12M"), usdBand("1,200–1,700 萬", "12–17M"), usdBand("1,700–2,700 萬", "17–27M"), usdBand("2,700–3,800 萬", "27–38M"), usdBand("3,800–8,300 萬", "38–83M"), usdBand("≥8,300 萬", "≥83M")])],
    titleFallback: l3("天災風險", "Natural hazard risk", "自然災害リスク"),
    fields: [money("expected_annual_loss_usd", l3("預期年損失", "Expected annual loss", "年間期待損失")), num("eal_score", l3("年損失百分位分數", "Annual loss percentile score", "年間損失の百分位点"), { digits: 1 }), num("population", l3("模型使用人口", "Population in model", "モデルの人口")), { prop: "version", label: l3("版本", "Version", "版"), kind: "code" }, MUNI],
    legendNotes: [EAL_NOTE], popupNotes: [], sourceOrg: "FEMA National Risk Index", sourceUrl: "https://hazards.fema.gov/nri/", license: PD,
    loading: l3("波多黎各天災風險載入中", "Loading Puerto Rico hazard risk", "プエルトリコの災害リスクを読み込み中"),
  },
  {
    key: "guRiskIndex", cc: "gu", file: "gu_risk_index.pmtiles", sourceId: "gu-risk-index", srcMinzoom: 7, color: "#ef4444", count: 56,
    layers: [{ sourceLayer: "tract", fill: "gu-risk-index-fill", line: "gu-risk-index-line" }],
    metrics: [eal("tract", [1e6, 2e6, 3e6, 5e6], [usdBand("<100 萬", "<1M"), usdBand("100–200 萬", "1–2M"), usdBand("200–300 萬", "2–3M"), usdBand("300–500 萬", "3–5M"), usdBand("≥500 萬", "≥5M")])],
    titleFallback: l3("天災風險", "Natural hazard risk", "自然災害リスク"),
    fields: [{ prop: "name", label: l3("普查區", "Census tract", "国勢調査区") }, money("expected_annual_loss_usd", l3("預期年損失", "Expected annual loss", "年間期待損失")), num("eal_score", l3("年損失百分位分數", "Annual loss percentile score", "年間損失の百分位点"), { digits: 1 }), num("population", l3("模型使用人口", "Population in model", "モデルの人口")), { prop: "version", label: l3("版本", "Version", "版"), kind: "code" }, VILLAGE],
    legendNotes: [EAL_NOTE], popupNotes: [], sourceOrg: "FEMA National Risk Index", sourceUrl: "https://hazards.fema.gov/nri/", license: PD,
    loading: l3("關島天災風險載入中", "Loading Guam hazard risk", "グアムの災害リスクを読み込み中"),
  },
  {
    key: "prFemaHistory", cc: "pr", file: "pr_fema_history.pmtiles", sourceId: "pr-fema-history", srcMinzoom: 6, color: "#a78bfa", count: 78,
    layers: [{ sourceLayer: "municipio", fill: "pr-fema-history-fill", line: "pr-fema-history-line" }],
    metrics: [
      { value: "amount", prop: "pa_federal_obligated_usd", sourceLayer: "municipio", label: l3("公共設施復原聯邦承諾金額", "Federal public-assistance obligations", "公共施設復旧の連邦負担約束額"), caption: l3("美元，歷年累積承諾數，不是實支", "USD, cumulative obligations (not actual spending)", "米ドル、累計の約束額で支出額ではない"), palette: "BuPu", breaks: [25e6, 40e6, 65e6, 135e6, 270e6], bandLabels: [usdBand("<2,500 萬", "<25M"), usdBand("2,500–4,000 萬", "25–40M"), usdBand("4,000–6,500 萬", "40–65M"), usdBand("6,500 萬–1.35 億", "65–135M"), usdBand("1.35–2.7 億", "135–270M"), usdBand("≥2.7 億", "≥270M")] },
      { value: "projects", prop: "pa_projects", sourceLayer: "municipio", label: l3("公共設施復原工程件數", "Public-assistance projects", "公共施設復旧の事業数"), caption: l3("件，歷年累積；全島性工程不分配到各市", "Count, cumulative; island-wide projects not allocated", "件数（累計）。全島事業は市に配分しない"), palette: "YlGnBu", breaks: [80, 120, 170, 240, 400], bandLabels: ["<80", "80–119", "120–169", "170–239", "240–399", "≥400"] },
      { value: "declarations", prop: "declarations_municipio", sourceLayer: "municipio", label: l3("災害宣告次數", "Disaster declarations", "災害宣言の回数"), caption: l3("次，指定到該市的聯邦宣告（歷年）", "Federal declarations naming the municipio (all years)", "市を指定した連邦宣言（全期間）"), palette: "YlOrBr", breaks: [22, 25, 28, 30, 33], bandLabels: ["<22", "22–24", "25–27", "28–29", "30–32", "≥33"] },
    ],
    titleFallback: l3("聯邦災害紀錄", "Federal disaster history", "連邦災害の履歴"),
    fields: [
      num("declarations_municipio", l3("指定到本市的宣告", "Declarations for this municipio", "この市の宣言")), num("declarations_islandwide", l3("全島性宣告", "Island-wide declarations", "全島の宣言")),
      num("pa_projects", l3("復原工程件數", "Public-assistance projects", "復旧事業数")), money("pa_federal_obligated_usd", l3("聯邦承諾金額", "Federal obligations", "連邦の約束額")), num("pa_projects_no_amount", l3("未列金額件數", "Projects without amount", "金額未記載の事業")), MUNI,
    ],
    legendNotes: [l3("歷年累積；金額是聯邦承諾數，不是實際支出。全島性工程沒有分配到任何市", "Cumulative over all years; amounts are obligations, not spending. Island-wide projects are not allocated to any municipio", "全期間の累計。金額は約束額で支出ではない。全島事業は市に配分していない")],
    popupNotes: [], sourceOrg: "FEMA OpenFEMA", sourceUrl: "https://www.fema.gov/openfema", license: PD,
    loading: l3("波多黎各災害紀錄載入中", "Loading Puerto Rico disaster history", "プエルトリコの災害履歴を読み込み中"),
  },
  {
    key: "prCountyBusiness", cc: "pr", file: "pr_county_business.pmtiles", sourceId: "pr-county-business", srcMinzoom: 6, color: "#38bdf8", count: 78,
    layers: [{ sourceLayer: "municipio", fill: "pr-county-business-fill", line: "pr-county-business-line" }],
    metrics: [
      { value: "establishments", prop: "all_establishments", sourceLayer: "municipio", label: l3("事業單位數", "Establishments", "事業所数"), caption: l3("家，2023 年，有員工者", "Count, 2023, with employees", "事業所数（2023、従業員あり）"), palette: "YlGnBu", breaks: [150, 250, 350, 500, 800], bandLabels: ["<150", "150–250", "250–350", "350–500", "500–800", "≥800"] },
      { value: "employees", prop: "all_employees", sourceLayer: "municipio", label: l3("受僱人數", "Employees", "従業者数"), caption: l3("人，2023 年（加雜訊估計）", "People, 2023 (noise-infused)", "人、2023 年（ノイズ付加推計）"), palette: "YlGnBu", breaks: [1000, 2000, 4000, 8000, 20000], bandLabels: ["<1,000", "1,000–2,000", "2,000–4,000", "4,000–8,000", "8,000–20,000", "≥20,000"] },
      { value: "payroll", prop: "all_annual_payroll_usd", sourceLayer: "municipio", label: l3("全年薪資總額", "Annual payroll", "年間給与総額"), caption: l3("美元，2023 年（加雜訊估計）", "USD, 2023 (noise-infused)", "米ドル、2023 年（ノイズ付加推計）"), palette: "BuPu", breaks: [30000000, 60000000, 120000000, 250000000, 600000000], bandLabels: [{ zh: "<3,000 萬", en: "<30M", ja: "<3,000 萬" }, { zh: "3,000 萬–6,000 萬", en: "30M–60M", ja: "3,000 萬–6,000 萬" }, { zh: "6,000 萬–1.2 億", en: "60M–120M", ja: "6,000 萬–1.2 億" }, { zh: "1.2 億–2.5 億", en: "120M–250M", ja: "1.2 億–2.5 億" }, { zh: "2.5 億–6 億", en: "250M–600M", ja: "2.5 億–6 億" }, { zh: "≥6 億", en: "≥600M", ja: "≥6 億" }] },
      { value: "mfg_establishments", prop: "mfg_establishments", sourceLayer: "municipio", label: l3("製造業單位數", "Manufacturing establishments", "製造業の事業所数"), caption: l3("家，2023 年；無資料的市畫灰", "Count, 2023; municipios without data are grey", "事業所数（2023）。データなしは灰色"), palette: "YlOrBr", breaks: [6, 11, 16, 25, 40], bandLabels: ["<6", "6–11", "11–16", "16–25", "25–40", "≥40"] },
      { value: "mfg_employees", prop: "mfg_employees", sourceLayer: "municipio", label: l3("製造業受僱人數", "Manufacturing employees", "製造業の従業者数"), caption: l3("人，2023 年（加雜訊估計）；無資料的市畫灰", "People, 2023 (noise-infused); grey = no data", "人、2023 年（ノイズ付加推計）。灰色はデータなし"), palette: "YlOrBr", breaks: [150, 400, 800, 1500, 2500], bandLabels: ["<150", "150–400", "400–800", "800–1,500", "1,500–2,500", "≥2,500"] },
      { value: "mfg_payroll", prop: "mfg_annual_payroll_usd", sourceLayer: "municipio", label: l3("製造業薪資總額", "Manufacturing payroll", "製造業の給与総額"), caption: l3("美元，2023 年（加雜訊估計）；無資料的市畫灰", "USD, 2023 (noise-infused); grey = no data", "米ドル、2023 年（ノイズ付加推計）。灰色はデータなし"), palette: "YlOrBr", breaks: [5000000, 15000000, 30000000, 60000000, 120000000], bandLabels: [{ zh: "<500 萬", en: "<5M", ja: "<500 萬" }, { zh: "500 萬–1,500 萬", en: "5M–15M", ja: "500 萬–1,500 萬" }, { zh: "1,500 萬–3,000 萬", en: "15M–30M", ja: "1,500 萬–3,000 萬" }, { zh: "3,000 萬–6,000 萬", en: "30M–60M", ja: "3,000 萬–6,000 萬" }, { zh: "6,000 萬–1.2 億", en: "60M–120M", ja: "6,000 萬–1.2 億" }, { zh: "≥1.2 億", en: "≥120M", ja: "≥1.2 億" }] },
    ],
    titleFallback: l3("商業型態統計", "Business patterns", "事業所統計"),
    fields: [
      num("all_establishments", l3("事業單位數", "Establishments", "事業所数")), num("all_employees", l3("受僱人數", "Employees", "従業者数")), money("all_annual_payroll_usd", l3("全年薪資總額", "Annual payroll", "年間給与総額")),
      num("mfg_establishments", l3("製造業單位數", "Manufacturing establishments", "製造業の事業所数")), num("mfg_employees", l3("製造業受僱人數", "Manufacturing employees", "製造業の従業者数")), money("mfg_annual_payroll_usd", l3("製造業薪資總額", "Manufacturing payroll", "製造業の給与総額")), MUNI,
    ],
    legendNotes: [l3("只含有員工的事業單位；就業與薪資是加雜訊的估計值；無資料留空，不是 0", "Only businesses with employees; employment and payroll are noise-infused estimates; missing is not zero", "従業員のある事業所のみ。従業者数と給与はノイズ付加推計。欠損は 0 ではない")],
    popupNotes: [], sourceOrg: "U.S. Census Bureau County Business Patterns 2023", sourceUrl: "https://www.census.gov/programs-surveys/cbp.html", license: PD,
    loading: l3("波多黎各商業型態統計載入中", "Loading Puerto Rico business patterns", "プエルトリコの事業所統計を読み込み中"),
  },
  {
    key: "guAssessedValue", cc: "gu", file: "gu_assessed_value.pmtiles", sourceId: "gu-assessed-value", srcMinzoom: 7, color: "#4ade80", count: 19,
    layers: [{ sourceLayer: "village", fill: "gu-assessed-value-fill", line: "gu-assessed-value-line" }],
    metrics: [
      { value: "land", prop: "land_value_usd", sourceLayer: "village", label: l3("土地評定值總和", "Total assessed land value", "土地評価額の合計"), caption: l3("美元，2024 年稅務評定值加總，不是市價", "USD, sum of 2024 tax assessments, not market value", "米ドル、2024 年の課税評価額の合計で時価ではない"), palette: "YlGnBu", breaks: [100e6, 150e6, 250e6, 450e6, 700e6], bandLabels: [usdBand("<1 億", "<100M"), usdBand("1–1.5 億", "100–150M"), usdBand("1.5–2.5 億", "150–250M"), usdBand("2.5–4.5 億", "250–450M"), usdBand("4.5–7 億", "450–700M"), usdBand("≥7 億", "≥700M")] },
      { value: "parcels", prop: "parcels", sourceLayer: "village", label: l3("地塊數", "Parcels", "筆数"), caption: l3("筆（2024 地籍圖層）", "Parcels (2024 parcel layer)", "筆（2024 年地籍レイヤ）"), palette: "BuPu", breaks: [1000, 2000, 3000, 5000], bandLabels: ["<1,000", "1,000–2,000", "2,000–3,000", "3,000–5,000", "≥5,000"] },
    ],
    titleFallback: l3("土地評定值", "Assessed land value", "土地評価額"),
    fields: [money("land_value_usd", l3("土地評定值總和", "Total land value", "土地評価額の合計")), num("parcels", l3("地塊數", "Parcels", "筆数")), num("parcels_missing_land_value", l3("缺評定值地塊", "Parcels without value", "評価額のない筆数")), VILLAGE],
    legendNotes: [l3("稅務評定值加總，不是市價；缺值與 0 的地塊沒有計入。不含任何擁有者資料。授權未明示", "Sum of tax assessments, not market value; parcels with missing or zero value excluded. No owner data. License not stated", "課税評価額の合計で時価ではない。欠損と 0 の筆は除外。所有者情報なし。ライセンス未明示")],
    popupNotes: [], sourceOrg: "GovGuamGIS 2024 Parcel Layer，授權未明示", sourceUrl: "https://services2.arcgis.com/FPJlJZYRsD8OhCWA/ArcGIS/rest/services", license: UNSTATED,
    loading: l3("關島土地評定值載入中", "Loading Guam assessed values", "グアムの土地評価額を読み込み中"),
  },
];

export const UST_METRIC_BY_KEY = Object.fromEntries(UST_METRIC_SPECS.map((s) => [s.key, s])) as Readonly<Record<UstMetricKey, UstMetricSpec>>;

export const ustMetricOptions = (spec: UstMetricSpec) =>
  spec.metrics.map((m) => ({ value: m.value, label: m.label.zh, localize: (i18n: { active: string }) => (i18n.active === "ja" ? m.label.ja : i18n.active === "en" ? m.label.en : m.label.zh) }));

/** popup 重用規格引擎（`makePhPanel` 只用到這些欄位）。 */
export const ustMetricPanelSpec = (s: UstMetricSpec): PhLayerSpec<string> => ({
  key: s.key, file: s.file, sourceId: s.sourceId, srcMinzoom: s.srcMinzoom, srcMaxzoom: 14, color: s.color, count: s.count, parts: [], cats: [],
  title: { props: s.key === "guRiskIndex" ? ["village"] : ["name"], fallback: s.titleFallback },
  fields: s.fields, legendNotes: s.legendNotes, popupNotes: s.popupNotes, sourceOrg: s.sourceOrg, sourceUrl: s.sourceUrl, license: s.license, fetchedAt: UST_METRIC_FETCHED_AT, loading: s.loading,
});

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
export const UST_METRIC_SOURCE_INFO: Record<string, LayerSourceInfo> = Object.fromEntries(UST_METRIC_SPECS.map((s) => [s.key, {
  org: st(s.sourceOrg), license: st(s.license), url: s.sourceUrl, asOf: UST_METRIC_FETCHED_AT, notes: s.legendNotes.map((n) => st(n) as never), from: "popup" as const,
}]));
