// 美國圖層 popup（2026-11-25 第 0–1 波）。規格 SSOT 在 data/usDataLayers.ts；規格驅動層重用菲律賓 makePhPanel。
// 來源與授權由 panel 自掛 SourceFooter（FOOTER_SELF_MANAGED）。空值列由 Row 自動隱藏，不寫 0；沒有值的區寫「未涵蓋」。
import type { FC } from "react";
import { Row, SourceFooter, Title } from "../../components/featureInfo/shared";
import { useLocale } from "../../state/localeStore";
import { caText } from "../../data/intlLayerShared";
import { makePhPanel } from "../../components/featureInfo/intlSpecPanel";
import { US_ADMIN_COLOR, US_ADMIN_LEVEL_LABELS, US_DATA_SPECS, US_FETCHED_AT, US_NOT_COVERED_COLOR, US_HOUSING_METRICS, US_NIBRS_METRICS, US_NIBRS_WARNING, US_PRESIDENT_METRICS, US_PRESIDENT_NODATA, US_PRESIDENT_PARTIAL, US_LEGIS_LEVELS, US_SOCIO_METRICS, US_WAVE2_FETCHED_AT, US_HAZARD_NAME_MAP, US_RISK_RATING_MAP, US_RISK_METRICS, US_WAVE34_FETCHED_AT, pickL3, type L3, type UsCountyMetric } from "./usDataLayers";
import type { UsDataKey } from "./keys";

type P = { props: Record<string, unknown> };

function fmtNum(v: unknown, digits = 0): string {
  const s = caText(v);
  const n = Number(s);
  return s !== "" && Number.isFinite(n) ? n.toLocaleString(undefined, { maximumFractionDigits: digits }) : "";
}

const CB = { org: "U.S. Census Bureau, Cartographic Boundary Files 2025", url: "https://www.census.gov/geographies/mapping-files/time-series/geo/cartographic-boundary.html" };
const ACS = { org: "U.S. Census Bureau, ACS 2020–2024 5-year (B01003)", url: "https://www.census.gov/programs-surveys/acs/data/summary-file.html" };
const PD: L3 = { zh: "美國聯邦政府作品（公有領域）", en: "U.S. Government Work (public domain)", ja: "米国連邦政府著作物（パブリックドメイン）" };

/** 層級：州（有 n_counties 或 geoid 2 碼）、郡（county_geoid 或 geoid 5 碼）、普查區（geoid 11 碼）。 */
function levelOf(props: Record<string, unknown>): "state" | "county" | "tract" {
  const g = caText(props.geoid);
  if (g.length === 11) return "tract";
  if (g.length === 5 || caText(props.county_geoid) !== "") return "county";
  return "state";
}
function nameOf(props: Record<string, unknown>, level: string): string {
  if (level === "tract") return `Census Tract ${caText(props.geoid)}`;
  if (level === "county") return caText(props.county_namelsad) || caText(props.county_name);
  return caText(props.state_name);
}

/** 行政邊界：名稱、層級、所屬州、郡數。 */
export function UsAdminBoundariesPanel({ props }: P) {
  const { locale } = useLocale();
  const pick = (t: L3) => pickL3(t, locale);
  const level = levelOf(props);
  return <>
    <Title color={US_ADMIN_COLOR}>{nameOf(props, level) || pick({ zh: "行政區", en: "Administrative area", ja: "行政区域" })}</Title>
    <Row label={pick({ zh: "層級", en: "Level", ja: "階層" })} value={pick(US_ADMIN_LEVEL_LABELS[level]!)} />
    {level === "county" ? <Row label={pick({ zh: "所屬州", en: "State", ja: "所属州" })} value={caText(props.state_name)} /> : null}
    {level === "county" ? <Row label="GEOID" value={caText(props.county_geoid)} /> : null}
    {level === "state" ? <Row label={pick({ zh: "郡數", en: "Counties", ja: "郡数" })} value={fmtNum(props.n_counties)} /> : null}
    <Row label={pick({ zh: "面積", en: "Area", ja: "面積" })} value={fmtNum(props.area_km2) ? `${fmtNum(props.area_km2)} km²` : ""} />
    <SourceFooter props={{ source_org: CB.org, source_url: CB.url, license: pick(PD), fetched_at: US_FETCHED_AT }} />
  </>;
}

/** 人口：ACS 5 年估計總人口、誤差界、密度。 */
export function UsPopulationPanel({ props }: P) {
  const { locale } = useLocale();
  const pick = (t: L3) => pickL3(t, locale);
  const level = levelOf(props);
  const noData = pick({ zh: "未涵蓋", en: "Not covered", ja: "未収録" });
  const has = caText(props.pop) !== "";
  const unit = pick({ zh: "人／km²", en: "people/km²", ja: "人／km²" });
  const density = fmtNum(props.density_per_km2, 1);
  const moe = fmtNum(props.moe);
  return <>
    <Title color={has ? "#f59e0b" : US_NOT_COVERED_COLOR}>{nameOf(props, level) || pick({ zh: "行政區", en: "Administrative area", ja: "行政区域" })}</Title>
    <Row label={pick({ zh: "層級", en: "Level", ja: "階層" })} value={pick(US_ADMIN_LEVEL_LABELS[level]!)} />
    {level !== "state" ? <Row label={pick({ zh: "所屬州", en: "State", ja: "所属州" })} value={caText(props.state_name)} /> : null}
    {level === "tract" ? <Row label={pick({ zh: "所屬郡", en: "County", ja: "所属郡" })} value={caText(props.county_name)} /> : null}
    <Row label={pick({ zh: "人口（ACS 5 年估計）", en: "Population (ACS 5-year)", ja: "人口（ACS 5 年推計）" })} value={fmtNum(props.pop) || noData} />
    <Row label={pick({ zh: "誤差界（90%）", en: "Margin of error (90%)", ja: "誤差（90%）" })} value={moe ? `±${moe}` : ""} />
    <Row label={pick({ zh: "人口密度", en: "Density", ja: "人口密度" })} value={density ? `${density} ${unit}` : noData} />
    <Row label={pick({ zh: "陸地面積", en: "Land area", ja: "陸地面積" })} value={fmtNum(props.land_km2, 1) ? `${fmtNum(props.land_km2, 1)} km²` : ""} />
    <SourceFooter props={{ source_org: ACS.org, source_url: ACS.url, license: pick(PD), fetched_at: US_FETCHED_AT }} />
  </>;
}

export const US_DATA_PANELS = Object.fromEntries(US_DATA_SPECS.map((s) => [s.key, makePhPanel(s)])) as Record<UsDataKey, FC<P>>;

const noDataText = { zh: "無資料", en: "No data", ja: "データなし" } as const;

function countyFooter(org: string, url: string, license: string) {
  return <SourceFooter props={{ source_org: org, source_url: url, license, fetched_at: US_WAVE2_FETCHED_AT }} />;
}

/** 郡指標：同一張卡列出全部指標（數字優先）；缺值寫「無資料」，不寫 0。 */
function CountyPanel({ props, metrics, rows, color }: P & { metrics: readonly UsCountyMetric[]; rows: readonly (readonly [string, L3, (v: number) => string])[]; color: string }) {
  const { locale } = useLocale();
  const pick = (t: L3) => pickL3(t, locale);
  const show = (prop: string, f: (v: number) => string) => {
    const s = caText(props[prop]);
    return s !== "" && Number.isFinite(Number(s)) ? f(Number(s)) : pick(noDataText);
  };
  const rural = metrics.find((m) => m.categories);
  const cls = rural?.categories?.find((c) => c.value === props[rural.prop]);
  return <>
    <Title color={cls?.color ?? color}>{`${caText(props.county_name)}, ${caText(props.state_abbr)}`}</Title>
    {rural ? <Row label={pick(rural.label)} value={cls ? pick(cls.label).replace(/[（(][\d,]+[）)]$/, "").trim() : pick(noDataText)} /> : null}
    {rows.map(([prop, label, f]) => <Row key={prop} label={pick(label)} value={show(prop, f)} />)}
  </>;
}

const n0 = (v: number) => v.toLocaleString(undefined, { maximumFractionDigits: 0 });
const usd = (v: number) => `US$${n0(v)}`;
const pct = (v: number) => `${v.toLocaleString(undefined, { maximumFractionDigits: 1 })}%`;

export function UsCountySocioeconomicPanel({ props }: P) {
  const { locale } = useLocale();
  return <>
    <CountyPanel props={props} metrics={US_SOCIO_METRICS} color="#f59e0b" rows={[
      ["median_household_income", { zh: "家戶所得中位數", en: "Median household income", ja: "世帯所得の中央値" }, usd],
      ["poverty_rate_pct", { zh: "貧窮率", en: "Poverty rate", ja: "貧困率" }, pct],
      ["svi_overall", { zh: "社會脆弱度（0–1）", en: "Social vulnerability (0–1)", ja: "社会的脆弱性（0–1）" }, (v) => v.toFixed(2)],
      ["population", { zh: "人口", en: "Population", ja: "人口" }, n0],
    ]} />
    {countyFooter("U.S. Census Bureau; USDA ERS; CDC/ATSDR", "https://www.ers.usda.gov/data-products/rural-urban-continuum-codes", pickL3(PD, locale))}
  </>;
}

export function UsCountyHousingPanel({ props }: P) {
  const { locale } = useLocale();
  return <>
    <CountyPanel props={props} metrics={US_HOUSING_METRICS} color="#38bdf8" rows={[
      ["median_gross_rent", { zh: "租金中位數（月）", en: "Median gross rent (monthly)", ja: "家賃の中央値（月）" }, usd],
      ["fmr_2br", { zh: "兩房公平市場租金（月）", en: "Fair market rent, 2BR (monthly)", ja: "公正市場家賃 2 寝室（月）" }, usd],
      ["median_home_value", { zh: "住宅價值中位數", en: "Median home value", ja: "持ち家価値の中央値" }, usd],
      ["hpi_annual_change_pct", { zh: "房價指數年增率（2025）", en: "House price index change (2025)", ja: "住宅価格指数の前年比（2025）" }, pct],
      ["owner_home_value_total", { zh: "自有住宅自評總值", en: "Total owner-estimated value", ja: "持ち家の自己評価総額" }, usd],
      ["permit_units_total", { zh: "建照戶數（2025）", en: "Permitted units (2025)", ja: "建築許可戸数（2025）" }, n0],
    ]} />
    {countyFooter("U.S. Census Bureau; HUD; FHFA", "https://www.huduser.gov/portal/datasets/fmr.html", pickL3(PD, locale))}
  </>;
}

/** 郡合計數字：缺值寫「無資料／未公布」，0 照實寫 0。 */
function CountyCountRows({ props, color, rows, note }: P & { color: string; rows: readonly (readonly [string, L3, (v: number) => string])[]; note: L3 }) {
  const { locale } = useLocale();
  const pick = (t: L3) => pickL3(t, locale);
  return <>
    <Title color={color}>{`${caText(props.county_name)}, ${caText(props.state_abbr)}`}</Title>
    {rows.map(([prop, label, format]) => {
      const s = caText(props[prop]);
      return <Row key={prop} label={pick(label)} value={s !== "" && Number.isFinite(Number(s)) ? format(Number(s)) : pick(note)} />;
    })}
  </>;
}

export function UsCountyBusinessPanel({ props }: P) {
  const { locale } = useLocale();
  const pick = (t: L3) => pickL3(t, locale);
  const kusd = (v: number) => usd(v * 1000);
  return <>
    <CountyCountRows props={props} color="#38bdf8" note={noDataText} rows={[
      ["establishments", { zh: "事業單位（處）", en: "Establishments", ja: "事業所数" }, n0],
      ["employment", { zh: "受僱人數（估計）", en: "Employees (estimate)", ja: "従業者数（推計）" }, n0],
      ["payroll_kusd", { zh: "全年薪資總額", en: "Annual payroll", ja: "年間給与総額" }, kusd],
      ["mfg_establishments", { zh: "製造業事業單位", en: "Manufacturing establishments", ja: "製造業の事業所数" }, n0],
      ["mfg_employment", { zh: "製造業受僱人數", en: "Manufacturing employees", ja: "製造業の従業者数" }, n0],
      ["mfg_payroll_kusd", { zh: "製造業薪資總額", en: "Manufacturing payroll", ja: "製造業の給与総額" }, kusd],
    ]} />
    {countyFooter("U.S. Census Bureau, County Business Patterns 2023", "https://www.census.gov/programs-surveys/cbp.html", pick(PD))}
  </>;
}

export function UsCountyLivestockPanel({ props }: P) {
  const { locale } = useLocale();
  const pick = (t: L3) => pickL3(t, locale);
  const withheld = caText(props.withheld_count);
  return <>
    <CountyCountRows props={props} color="#f59e0b" note={{ zh: "未公布或無資料", en: "Withheld or no data", ja: "非公表またはデータなし" }} rows={[
      ["cattle", { zh: "牛（頭）", en: "Cattle", ja: "牛（頭）" }, n0],
      ["cattle_farms", { zh: "養牛場數", en: "Farms with cattle", ja: "牛を飼う農場数" }, n0],
      ["hogs", { zh: "豬（頭）", en: "Hogs", ja: "豚（頭）" }, n0],
      ["hog_farms", { zh: "養豬場數", en: "Farms with hogs", ja: "豚を飼う農場数" }, n0],
      ["layers", { zh: "蛋雞（隻）", en: "Laying hens", ja: "採卵鶏（羽）" }, n0],
      ["broilers_sold", { zh: "肉雞全年出售（隻）", en: "Broilers sold in 2022", ja: "ブロイラー年間出荷（羽）" }, n0],
      ["turkeys", { zh: "火雞（隻）", en: "Turkeys", ja: "七面鳥（羽）" }, n0],
      ["sheep", { zh: "綿羊（頭）", en: "Sheep", ja: "羊（頭）" }, n0],
      ["goats", { zh: "山羊（頭）", en: "Goats", ja: "山羊（頭）" }, n0],
    ]} />
    {Number(withheld) > 0 ? <Row label={pick({ zh: "保密未公布的項目", en: "Items withheld for confidentiality", ja: "秘匿された項目数" })} value={withheld} /> : null}
    {countyFooter("USDA NASS, 2022 Census of Agriculture", "https://www.nass.usda.gov/datasets/qs.census2022.txt.gz", pick(PD))}
  </>;
}

/** 郡災害風險：數字先、模型值標明；宣告欄缺值寫「無資料」，0 件照實寫 0。 */
export function UsCountyRiskPanel({ props }: P) {
  const { locale } = useLocale();
  const pick = (t: L3) => pickL3(t, locale);
  const show = (prop: string, f: (v: number) => string) => {
    const s = caText(props[prop]);
    return s !== "" && Number.isFinite(Number(s)) ? f(Number(s)) : pick(noDataText);
  };
  const rating = caText(props.risk_rating);
  const color = US_RISK_METRICS[0]!.categories!.find((c) => c.value === rating)?.color ?? US_NOT_COVERED_COLOR;
  const named = (map: Record<string, L3>, v: string) => (v ? (map[v] ? pick(map[v]!) : v) : pick(noDataText));
  return <>
    <Title color={color}>{`${caText(props.county_name)}, ${caText(props.state_abbr)}`}</Title>
    <Row label={pick({ zh: "風險指數（模型值，0–100）", en: "Risk index (modelled, 0–100)", ja: "リスク指数（モデル値 0–100）" })} value={show("risk_score", (v) => v.toFixed(1))} />
    <Row label={pick({ zh: "風險等級", en: "Risk rating", ja: "リスク区分" })} value={named(US_RISK_RATING_MAP, rating)} />
    <Row label={pick({ zh: "推估年均損失", en: "Expected annual loss", ja: "年間期待損失" })} value={show("expected_annual_loss_usd", usd)} />
    <Row label={pick({ zh: "損失最高災種", en: "Largest loss hazard", ja: "損失が最大の災害" })} value={named(US_HAZARD_NAME_MAP, caText(props.top_loss_hazard))} />
    <Row label={pick({ zh: "郡級宣告（1953 起）", en: "Declarations (since 1953)", ja: "郡指定の宣言（1953～）" })} value={show("decl_total", n0)} />
    <Row label={pick({ zh: "其中重大災害", en: "Major disasters", ja: "うち大規模災害" })} value={show("decl_major", n0)} />
    <Row label={pick({ zh: "最近一次宣告年", en: "Latest declaration", ja: "直近の宣言年" })} value={show("decl_latest_year", String)} />
    <SourceFooter props={{ source_org: "FEMA National Risk Index; OpenFEMA Disaster Declarations", source_url: "https://hazards.fema.gov/nri/", license: pick({ zh: "FEMA 公開資料", en: "FEMA public data", ja: "FEMA 公開データ" }), fetched_at: US_WAVE34_FETCHED_AT }} />
  </>;
}

export function UsNibrsCountyPanel({ props }: P) {
  const { locale } = useLocale();
  const pick = (t: L3) => pickL3(t, locale);
  const cls = US_NIBRS_METRICS[0]!.categories!.find((c) => c.value === props.report_status);
  const full = props.report_status === "有全年通報機關";
  const insufficient = pick({ zh: "無資料／涵蓋不足", en: "No data / insufficient coverage", ja: "データなし／カバー不足" });
  const show = (prop: string, f: (v: number) => string) => {
    const s = caText(props[prop]);
    return full && s !== "" && Number.isFinite(Number(s)) ? f(Number(s)) : insufficient;
  };
  const per = (v: number) => v.toLocaleString(undefined, { maximumFractionDigits: 2 });
  const agencies = caText(props.agencies);
  return <>
    <Title color={cls?.color ?? US_NOT_COVERED_COLOR}>{`${caText(props.name)}, ${caText(props.state_abbr)}`}</Title>
    <Row label={pick(US_NIBRS_METRICS[0]!.label)} value={cls ? pick(cls.label).replace(/[（(][^（()）]*[）)]$/, "").trim() : pick(noDataText)} />
    <Row label={pick({ zh: "全年通報／有通報的機關", en: "Full-year / reporting agencies", ja: "通年報告／報告機関数" })} value={agencies === "" ? pick(noDataText) : `${n0(Number(props.agencies_full_year))} / ${n0(Number(agencies))}`} />
    <Row label={pick({ zh: "全年通報機關轄區人口", en: "Population served (full-year)", ja: "通年報告機関の管轄人口" })} value={show("covered_population", n0)} />
    <Row label={pick({ zh: "侵害人身（件）", en: "Against persons", ja: "対人犯罪（件）" })} value={show("person", n0)} />
    <Row label={pick({ zh: "財產犯罪（件）", en: "Against property", ja: "財産犯罪（件）" })} value={show("property", n0)} />
    <Row label={pick({ zh: "妨害社會（件）", en: "Against society", ja: "社会に対する犯罪（件）" })} value={show("society", n0)} />
    <Row label={pick({ zh: "侵害人身／千人", en: "Persons per 1,000", ja: "対人／千人" })} value={show("person_per_1000", per)} />
    <Row label={pick({ zh: "財產／千人", en: "Property per 1,000", ja: "財産／千人" })} value={show("property_per_1000", per)} />
    <Row label={pick({ zh: "妨害社會／千人", en: "Society per 1,000", ja: "社会／千人" })} value={show("society_per_1000", per)} />
    <Row label={pick({ zh: "注意", en: "Caution", ja: "注意" })} value={pick(US_NIBRS_WARNING)} />
    {countyFooter("FBI Crime Data Explorer (NIBRS 2024)", "https://cde.ucr.cjis.gov/", pick(PD))}
  </>;
}

export function UsPresident2024Panel({ props }: P) {
  const { locale } = useLocale();
  const pick = (t: L3) => pickL3(t, locale);
  const status = caText(props.status);
  const margin = caText(props.margin_pct_rep_minus_dem);
  const has = margin !== "" && Number.isFinite(Number(margin));
  const metric = US_PRESIDENT_METRICS[0]!;
  const color = has ? metric.colors![metric.breaks!.filter((b) => Number(margin) >= b).length]! : US_NOT_COVERED_COLOR;
  const show = (prop: string, f: (v: number) => string) => {
    const s = caText(props[prop]);
    return s !== "" && Number.isFinite(Number(s)) ? f(Number(s)) : pick(noDataText);
  };
  const reason = status === "有資料" ? null
    : status === "部分票所未公開" ? US_PRESIDENT_PARTIAL
      : US_PRESIDENT_NODATA[status.startsWith("與官方") ? 0 : status.startsWith("無郡級") ? 1 : status.startsWith("堪薩斯") ? 2 : 3]!;
  const lead = has ? pick(Number(margin) >= 0
    ? { zh: "Trump 領先", en: "Trump ahead by", ja: "Trump リード" }
    : { zh: "Harris 領先", en: "Harris ahead by", ja: "Harris リード" }) : "";
  return <>
    <Title color={color}>{`${caText(props.county_name)}, ${caText(props.state_abbr)}`}</Title>
    <Row label={pick(metric.label)} value={has ? `${lead} ${Math.abs(Number(margin)).toFixed(1)}` : pick(noDataText)} />
    <Row label={pick({ zh: "Trump（共和黨）", en: "Trump (Republican)", ja: "Trump（共和党）" })} value={show("trump_pct", pct)} />
    <Row label={pick({ zh: "Harris（民主黨）", en: "Harris (Democrat)", ja: "Harris（民主党）" })} value={show("harris_pct", pct)} />
    <Row label={pick({ zh: "總票數", en: "Total votes", ja: "総投票数" })} value={show("total_votes", n0)} />
    {reason ? <Row label={pick({ zh: "資料狀態", en: "Data status", ja: "データの状態" })} value={pick(reason)} /> : null}
    {countyFooter("MIT Election Data and Science Lab; FEC", "https://github.com/MEDSL/2024-elections-official", pick({ zh: "授權未明示", en: "Licence not stated", ja: "ライセンス未明示" }))}
  </>;
}

export function UsLegislativePanel({ props }: P) {
  const { locale } = useLocale();
  const pick = (t: L3) => pickL3(t, locale);
  const chamber = caText(props.chamber);
  const level = US_LEGIS_LEVELS[chamber.startsWith("聯邦") ? 0 : chamber.includes("上院") ? 1 : 2];
  const code = caText(props.district_code);
  return <>
    <Title color={level.color}>{`${caText(props.state_abbr)} ${caText(props.name)}`}</Title>
    <Row label={pick({ zh: "議會", en: "Chamber", ja: "議会" })} value={pick(level.title).replace(/[（(].*$/, "").trim()} />
    <Row label={pick({ zh: "選區代碼", en: "District code", ja: "選挙区コード" })} value={code} mono />
    <Row label={pick({ zh: "界線版本", en: "Boundary version", ja: "境界の版" })} value={level.value === "congress" ? pick({ zh: "第 120 屆（2027-01 起）", en: "120th Congress (from 2027-01)", ja: "第 120 議会（2027-01～）" }) : caText(props.plan_year)} />
    {countyFooter("U.S. Census Bureau, TIGER/Line 2026", "https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.html", pick(PD))}
  </>;
}
