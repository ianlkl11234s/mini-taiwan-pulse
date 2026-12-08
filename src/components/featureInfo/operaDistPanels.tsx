/**
 * 衛星植被擾動（實驗，站主限定）說明框：全台植被擾動事件、花蓮 0403 地震崩塌與恢復。
 * 數字放前面，說明與限制收合（feedback：資訊卡先放數字）。
 * 缺值：tippecanoe 會丟掉 null 欄位，所以「欄位不存在」＝缺值；植被覆蓋缺值一律寫「雲遮未知」，不可當 0。
 * 站主限定實驗，文字先寫中文（featureInfo 區塊 i18n 是 report gate）。
 */
import {
  OPERA_DIST_ATTRIBUTION, OPERA_DIST_PRODUCT_URL, OPERA_DIST_RECOVERY_CLASSES, OPERA_DIST_S2_ATTRIBUTION, OPERA_DIST_SEVERITY_COLORS,
} from "../../data/operaDistTypes";
import { PopupDetails, Row, SourceFooter, Title } from "./shared";
import { useFeatureTheme } from "./featureTheme";
import { useLocale } from "../../state/localeStore";
import { placeName } from "../../i18n/placeText";
import { FONT_SIZE } from "../../styles/designTokens";

type Props = { props: Record<string, unknown> };

const str = (v: unknown) => (typeof v === "string" && v && v !== "null" ? v : "");
/** 欄位不存在／null／空字串 → null（缺值），不可變成 0 */
export const operaDistNum = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "" || v === "null") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};
const bool = (v: unknown) => v === true || v === 1 || v === "true" || v === "1";
const fmt = (n: number | null, digits = 0) => (n === null ? "" : n.toLocaleString("zh-TW", { maximumFractionDigits: digits, minimumFractionDigits: digits }));

/** 植被覆蓋率：缺值顯示「雲遮未知」 */
export function operaDistVegText(v: unknown): string {
  const n = operaDistNum(v);
  return n === null ? "雲遮未知" : `${fmt(n)}%`;
}

function Note({ children }: { children: string }) {
  const t = useFeatureTheme();
  return <div style={{ fontSize: FONT_SIZE.sm, color: t.textMuted, lineHeight: 1.45, padding: "2px 0" }}>{children}</div>;
}

const DIST_SOURCE = { source_org: OPERA_DIST_ATTRIBUTION, source_url: OPERA_DIST_PRODUCT_URL, license: "NASA 地球科學資料，公開免費使用" };

export function OperaDistEventsPanel({ props }: Props) {
  const i18n = useLocale();
  const county = str(props.county) ? placeName(str(props.county), i18n) : "";
  const high = str(props.severity) === "high";
  const area = operaDistNum(props.area_ha);
  const pixels = operaDistNum(props.pixel_count);
  const days = operaDistNum(props.duration_days);
  const maxLoss = operaDistNum(props.max_loss_pct);
  const meanLoss = operaDistNum(props.mean_loss_pct);
  const ongoing = str(props.status) === "ongoing";
  return <div>
    <Title color={high ? OPERA_DIST_SEVERITY_COLORS.high : OPERA_DIST_SEVERITY_COLORS.low}>{`${county || "未標縣市"} 植被擾動事件`}</Title>
    <Row label="最大損失" value={maxLoss === null ? "" : `${fmt(maxLoss)}%（${high ? "≥50%，強" : "<50%，弱"}）`} mono />
    <Row label="平均損失" value={meanLoss === null ? "" : `${fmt(meanLoss)}%`} mono />
    <Row label="面積" value={area === null ? "" : `${fmt(area, 2)} 公頃${pixels === null ? "" : `（${fmt(pixels)} 個 30 m 格）`}`} mono />
    <Row label="開始" value={str(props.start_date)} mono />
    <Row label="持續" value={days === null ? "" : `${fmt(days)} 天`} mono />
    <Row label="狀態" value={ongoing ? "仍在擾動（塊內過半格子還沒結束）" : "已結束"} />
    {bool(props.from_prev_year) && <Row label="跨年" value="前一年就開始" />}
    <Row label="水保署崩塌" value={bool(props.swcb_overlap) ? "有重疊（水保署判釋的崩塌地）" : "沒有重疊"} />
    <PopupDetails summary="怎麼讀這筆">
      <Note>損失＝衛星看到的植被覆蓋下降比例；一筆事件是同一年、相連且開始日期相近的 30 m 格子。</Note>
      <Note>不分原因：平地大多是農作收割、翻耕或魚塭，山區才多是崩塌、伐木或火災。</Note>
      <Note>雲多的地方偵測會延遲，開始日期可能晚於實際；0.1 公頃以下的小崩塌常抓不到。</Note>
    </PopupDetails>
    <SourceFooter props={DIST_SOURCE} />
  </div>;
}

export function OperaDistQuakePanel({ props }: Props) {
  const t = useFeatureTheme();
  const cls = OPERA_DIST_RECOVERY_CLASSES.find((c) => c.value === str(props.recovery_class)) ?? OPERA_DIST_RECOVERY_CLASSES[OPERA_DIST_RECOVERY_CLASSES.length - 1]!;
  const area = operaDistNum(props.area_ha);
  const maxLoss = operaDistNum(props.max_loss_pct);
  const dated = (label: string, d: unknown) => (str(d) ? `${label}（${str(d)}）` : label);
  return <div>
    <Title color={cls.color}>{`地震崩塌：${cls.label}`}</Title>
    <div style={{ fontSize: FONT_SIZE.sm, color: t.textMuted, padding: "2px 0" }}>植被覆蓋（塊內中位數）</div>
    <Row label={dated("地震前", props.before_date)} value={operaDistVegText(props.veg_before_pct)} mono />
    <Row label={dated("地震後", props.after_date)} value={operaDistVegText(props.veg_after_pct)} mono />
    <Row label={dated("現在", props.now_date)} value={operaDistVegText(props.veg_now_pct)} mono />
    <Row label="最大損失" value={maxLoss === null ? "" : `${fmt(maxLoss)}%`} mono />
    <Row label="面積" value={area === null ? "" : `${fmt(area, 2)} 公頃`} mono />
    <Row label="開始" value={str(props.start_date)} mono />
    <Row label="水保署崩塌" value={bool(props.swcb_overlap) ? "有重疊（水保署 0403 判釋）" : "沒有重疊"} />
    <PopupDetails summary="恢復怎麼算">
      <Note>現在減地震前的植被覆蓋：差不到 10 個百分點＝已恢復；10–25＝接近恢復；25–50＝部分恢復；50 以上＝仍裸露。</Note>
      <Note>任一期被雲遮住塊內一半以上就寫「雲遮未知」，不是沒有植被。</Note>
      <Note>範圍：2024 年度總表確認、開始日期 2024-04-03～06-02 的花蓮塊；不分原因，也可能含同期其他擾動。</Note>
    </PopupDetails>
    <SourceFooter props={{ ...DIST_SOURCE, source_org: `${OPERA_DIST_ATTRIBUTION}；${OPERA_DIST_S2_ATTRIBUTION}` }} />
  </div>;
}
