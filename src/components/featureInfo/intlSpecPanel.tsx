// 規格驅動 popup 引擎（B1 P2，2026-11-24）：菲律賓第 0–1 波寫的 `makePhPanel`，中國、泰國、越南重用，
// 從 phPanels 搬到中性檔，國家 panel 不再互相 import。本檔不得 import 任何國家模組。
import type { FC } from "react";
import { Row, SourceFooter, Title } from "./shared";
import { useLocale } from "../../state/localeStore";
import { useFeatureTheme } from "./featureTheme";
import { FONT_SIZE } from "../../styles/designTokens";
import { caText, phCatOf, phText, pickL3, type PhField, type PhLayerSpec } from "../../data/intlLayerShared";

type P = { props: Record<string, unknown> };

export function fmtNum(v: unknown, digits = 0): string {
  const s = caText(v);
  const n = Number(s);
  if (s === "" || !Number.isFinite(n)) return "";
  // 有值但小到會被四捨五入成 0（例：3 kW 太陽能＝0.003 MW）→ 寫「<0.01」
  const min = 10 ** -digits;
  if (n > 0 && n < min / 2) return `<${min.toLocaleString(undefined, { maximumFractionDigits: digits })}`;
  return n.toLocaleString(undefined, { maximumFractionDigits: digits });
}

const HECTARE = { zh: "公頃", en: "ha", ja: "ha" } as const;
/**
 * 面積（輸入 km²）：≥1 km² 用 km²；0.01–1 km² 換公頃；更小換 m²——小面積不會被四捨五入成「0 km²」。
 * 0、負值、非數字視為缺值回空字串（不顯示該列，不把缺值寫成 0）。
 */
export function fmtArea(v: unknown, locale: string): string {
  const s = caText(v);
  const km2 = Number(s);
  if (s === "" || !Number.isFinite(km2) || km2 <= 0) return "";
  const n = (x: number, digits: number) => x.toLocaleString(undefined, { maximumFractionDigits: digits });
  if (km2 >= 1) return `${n(km2, km2 >= 100 ? 0 : km2 >= 10 ? 1 : 2)} km²`;
  if (km2 >= 0.01) return `${n(km2 * 100, km2 >= 0.1 ? 0 : 1)} ${locale === "en" ? HECTARE.en : locale === "ja" ? HECTARE.ja : HECTARE.zh}`;
  return `${n(Math.max(1, km2 * 1_000_000), 0)} m²`;
}

/** 來源值開頭的行政代碼前綴（「.01  Cilacap」「33 Jawa Tengah」「0736 Banten」）。 */
export function stripCodePrefix(s: string): string {
  return s.replace(/^\.?\d+\s+/, "");
}

/** 上游的空值字樣（GFI 的 'nan'、'None'、NAMRIA 的 '..'）一律當空值，不顯示。 */
const EMPTY_TOKENS = new Set(["nan", "NaN", "None", "null", "..", "…", "ไม่มีข้อมูล"]);

/** 資料端把含個人稱謂／聯絡方式的欄位清空並標 `<欄>_redacted`（owner_th 標 owner_redacted）：顯示遮蔽字樣，不留空白。 */
const REDACTED_TEXT = { zh: "（個人名義，已遮蔽）", en: "(personal name, redacted)", ja: "（個人名義、秘匿）" } as const;
function isRedactedField(f: PhField, props: Record<string, unknown>): boolean {
  const flag = f.prop === "owner_th" ? props.owner_redacted : props[`${f.prop}_redacted`];
  return (flag === true || flag === "true") && !caText(props[f.prop]);
}

const ZERO_MISSING = { zh: "無資料（來源填 0）", en: "No data (source value is 0)", ja: "データなし（出典の値は 0）" } as const;
const NO_DATA = { zh: "無資料", en: "No data", ja: "データなし" } as const;
const LINK_TEXT = { zh: "開啟官方檔案 ↗", en: "Open official file ↗", ja: "公式ファイルを開く ↗" } as const;
function mergedText(raw: unknown, locale: string): string {
  const n = Number(caText(raw));
  if (!(n > 1)) return "";
  return locale === "en" ? `${n} source records merged` : locale === "ja" ? `出典レコード ${n} 件を統合` : `合併 ${n} 筆來源紀錄`;
}

function formatField(f: PhField, props: Record<string, unknown>, locale: string): string {
  return formatValue(f, props, locale) || (f.showMissing ? pickL3(NO_DATA, locale) : "");
}

function formatValue(f: PhField, props: Record<string, unknown>, locale: string): string {
  if (isRedactedField(f, props)) return locale === "en" ? REDACTED_TEXT.en : locale === "ja" ? REDACTED_TEXT.ja : REDACTED_TEXT.zh;
  const raw = EMPTY_TOKENS.has(caText(props[f.prop])) ? "" : props[f.prop];
  if (f.unlessSameAs && caText(raw) === caText(props[f.unlessSameAs])) return "";
  if (f.zeroMissing && caText(raw) !== "" && Number(caText(raw)) === 0) return pickL3(ZERO_MISSING, locale);
  if (f.format) return caText(raw) ? f.format(caText(raw), locale) : "";
  if (f.kind === "year") {
    // GFI 數值欄是字串（'2004.0'）：轉數字後取整，不加千分位
    const n = Number(caText(raw));
    return caText(raw) !== "" && Number.isFinite(n) && n > 0 ? String(Math.round(n)) : "";
  }
  if (f.kind === "area") return fmtArea(raw, locale);
  if (f.kind === "merged") return mergedText(raw, locale);
  if (f.kind === "num") {
    const s = fmtNum(raw, f.digits ?? 0);
    return s ? `${s}${f.unit ? ` ${phText(f.unit, locale)}` : ""}` : "";
  }
  const s = f.stripCodePrefix ? stripCodePrefix(caText(raw)) : caText(raw);
  if (!s) return "";
  if (f.map?.[s]) return pickL3(f.map[s]!, locale);
  if (f.list && locale === "en") return s.split("、").join(", ");
  return s;
}

/** 只放行 https 連結（資料值來自圖磚，不可信任其他 scheme）。 */
function LinkRow({ label, url, text }: { label: string; url: string; text: string }) {
  const t = useFeatureTheme();
  if (!url.startsWith("https://")) return null;
  return <div className="fi-row" style={{ display: "flex", gap: 8, padding: "3px 0", fontSize: FONT_SIZE.base, lineHeight: 1.3 }}>
    <span style={{ color: t.textMuted, flex: "0 0 auto", minWidth: 56, fontSize: FONT_SIZE.sm }}>{label}</span>
    <a href={url} target="_blank" rel="noreferrer" style={{ color: t.textStrong, textDecoration: "underline" }}>{text}</a>
  </div>;
}

/** `extra`：接在欄位之後、來源列之前的圖層專屬區塊（例：日本雪場「現在雪況」）。 */
export function makePhPanel(spec: PhLayerSpec<string>, extra?: FC<P>): FC<P> {
  const Extra = extra;
  return function PhDataPanel({ props }) {
    const { locale } = useLocale();
    const cat = phCatOf(spec, props);
    let title = spec.title.props.map((p) => caText(props[p])).find(Boolean);
    if (!title && spec.title.fallbackBy) {
      const t = spec.title.fallbackBy.map[caText(props[spec.title.fallbackBy.prop])];
      if (t) title = pickL3(t, locale);
    }
    return <>
      <Title color={cat?.color ?? spec.otherColor ?? spec.color}>{title || pickL3(spec.title.fallback, locale)}</Title>
      {spec.fields.map((f) => f.kind === "link" ? <LinkRow key={f.prop} label={pickL3(f.label, locale)} url={caText(props[f.prop])} text={pickL3(LINK_TEXT, locale)} />
        : <Row key={f.prop} label={pickL3(f.label, locale)} value={formatField(f, props, locale)} mono={f.kind === "code"} />)}
      {/* 每筆都一樣的備註在圖層「說明・來源」（layerSourceInfo）；popup 只留對這筆成立的條件備註 */}
      {spec.popupNotes.filter((n) => n.when?.(props)).map((n, i) => <Row key={i} label={locale === "en" ? "Note" : locale === "ja" ? "備考" : "備註"} value={pickL3(n.text, locale)} />)}
      {Extra ? <Extra props={props} /> : null}
      <SourceFooter props={{ source_org: phText(spec.sourceOrg, locale), source_url: spec.sourceUrl, license: phText(spec.license, locale), fetched_at: spec.fetchedAt }} />
    </>;
  };
}
