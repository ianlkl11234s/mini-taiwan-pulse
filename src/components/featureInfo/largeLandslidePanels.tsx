/**
 * 大型崩塌地點（2004–2025，公開）說明框。數字放前面，說明與來源收合（feedback：資訊卡先放數字）。
 * 缺值：tippecanoe 會丟掉 null 欄位，所以「欄位不存在」＝缺值，一律不顯示或寫「無資料」，不可當 0。
 * 日期是判釋影像區間，不是事件發生日；「之後又被記錄」不等於再次崩塌。文字先寫中文（featureInfo 區塊 i18n 是 report gate）。
 */
import {
  LARGE_LANDSLIDE_SITES_ATTRIBUTION, LARGE_LANDSLIDE_RECOVERY_CLASSES, largeLandslideRecoveryClass,
} from "../../data/largeLandslideSitesTypes";
import { PopupDetails, Row, SourceFooter, Title } from "./shared";
import { useFeatureTheme } from "./featureTheme";
import { useLocale } from "../../state/localeStore";
import { placeName, placeTown } from "../../i18n/placeText";
import { FONT_SIZE } from "../../styles/designTokens";

type Props = { props: Record<string, unknown> };

const str = (v: unknown) => (typeof v === "string" && v && v !== "null" ? v : "");
/** 欄位不存在／null／空字串 → null（缺值），不可變成 0 */
const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "" || v === "null") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};
const bool = (v: unknown) => v === true || v === 1 || v === "true" || v === "1";
const fmt = (n: number | null, digits = 0) => (n === null ? "" : n.toLocaleString("zh-TW", { maximumFractionDigits: digits, minimumFractionDigits: digits }));

function Note({ children }: { children: string }) {
  const t = useFeatureTheme();
  return <div style={{ fontSize: FONT_SIZE.sm, color: t.textMuted, lineHeight: 1.45, padding: "2px 0" }}>{children}</div>;
}

const SOURCE = {
  source_org: `農業部農村發展及水土保持署事件型崩塌目錄；${LARGE_LANDSLIDE_SITES_ATTRIBUTION.split("；").pop()}`,
  source_url: "https://data.gov.tw/dataset/177455",
  license: "政府資料開放授權條款第 1 版",
};

export function LargeLandslideSitesPanel({ props }: Props) {
  const i18n = useLocale();
  const cls = LARGE_LANDSLIDE_RECOVERY_CLASSES.find((c) => c.value === largeLandslideRecoveryClass(props.ri_class))!;
  const county = str(props.county) ? placeName(str(props.county), i18n) : "";
  const town = str(props.town) ? placeTown(str(props.county), str(props.town), i18n) : "";
  const place = county && town ? (i18n.active === "en" ? `${town}, ${county}` : `${county}${town}`) : county || town;
  const ri = num(props.ri);
  const areaFirst = num(props.area_first_ha);
  const areaMax = num(props.area_max_ha);
  const elev = num(props.elev_m);
  const slope = num(props.slope_deg);
  const score = num(props.rec_score);
  const nLater = num(props.n_later) ?? 0;
  const later = str(props.later_events).split(" ; ").map((s) => s.trim()).filter(Boolean);
  const firstYear = num(props.first_year);
  const before = str(props.before_date);
  const after = str(props.after_date);
  const recovery = ri === null
    ? "無資料"
    : `${cls.label}（現在綠度約為周邊森林的 ${fmt(Math.max(0, ri * 100))}%${bool(props.ri_weak) ? "；有效像元不到一半，僅供參考" : ""}）`;
  return <div>
    <Title color={cls.color}>{`${place} 大型崩塌地點`}</Title>
    <Row label="現在恢復程度" value={recovery} color={cls.color} />
    <Row label="首次記錄面積" value={areaFirst === null ? "" : `${fmt(areaFirst, 1)} 公頃`} mono />
    <Row label="最大記錄面積" value={areaMax === null ? "" : `${fmt(areaMax, 1)} 公頃`} mono />
    {str(props.area_note) && <Note>{str(props.area_note)}</Note>}
    <Row label="首次記錄事件" value={`${firstYear === null ? "" : `${firstYear} 年度目錄：`}${str(props.first_event)}`.trim()} />
    <Row label="影像日期（非發生日）" value={before && after ? `${before} 至 ${after}` : ""} mono />
    <Row label="之後又被記錄的事件" value={`${fmt(nLater)} 次`} mono />
    <Row label="高程（中位數）" value={elev === null ? "" : `${fmt(elev)} 公尺`} mono />
    <Row label="坡度（中位數）" value={slope === null ? "" : `${fmt(slope, 1)}°`} mono />
    {score !== null && <Row label="事件後回補（2015 後事件）" value={`${fmt(score * 100)}%`} mono />}
    {bool(props.low_slope) && <Row label="提醒" value="坡度低，可能是河道或堆積區" />}
    {later.length > 0 && <PopupDetails summary={`之後被記錄的事件（${later.length}）`}>
      {later.map((e) => <Note key={e}>{e}</Note>)}
      <Note>這是目錄再次出現覆蓋同地的多邊形，不等於再次崩塌；也可能是後期影像對既有裸露地的再判釋。</Note>
    </PopupDetails>}
    <PopupDetails summary="怎麼讀這筆與資料來源">
      <Note>「大型」＝記錄到連續面積 10 公頃以上；重疊的紀錄合併成一處，範圍是該處全部紀錄的聯集。</Note>
      <Note>現在恢復程度＝2025 年 10 月至 2026 年 3 月衛星影像中崩塌地的綠度，除以周邊 60–300 公尺森林的綠度；是單一時點，不是時間序列。</Note>
      <Note>事件後回補（只有 2015 年後、有事件前後影像的處）＝從事件後到現在，補回了事件前損失的多少；100% 是回到事件前。</Note>
      <Note>2009 年與更早的處沒有事件前的衛星影像，只能比較「現在和周邊森林」，無法說恢復了多少。</Note>
      <SourceFooter props={SOURCE} />
    </PopupDetails>
  </div>;
}
