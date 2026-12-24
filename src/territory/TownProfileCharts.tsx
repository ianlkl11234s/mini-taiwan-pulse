/**
 * 鄉鎮檔案的小圖：人口金字塔、組成橫條（婚姻、教育、農工服務）、年序列折線（出生率、死亡率、所得中位數、國小與國中學生數）。
 * 圖表資料（town_details，約 690 KB）只在這一塊捲進畫面或展開時才載入（DetailSlot）；載入中有提示、失敗寫錯誤並可重試，不畫成 0。
 * 顏色：類別色取 MAP_CATEGORICAL（設計規範的類別無語意色盤，色弱安全），折線用 accent；組成只給占比、不給等級。
 */
import { useLocale } from "../state/localeStore";
import { childRankText } from "./townProfileModel";
import { NoteBody, NoteButton, useNoteToggle } from "./TownProfileNotes";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { FeaturePalette } from "../components/featureInfo/featureTheme";
import { COLORS, FONT_CJK, FONT_DATA, FONT_SIZE, FONT_WEIGHT, LIGHT, SPACING } from "../styles/designTokens";
import { categoricalColor } from "../map/mapStyleScale";
import type { TerritoryLang } from "./territoryAttributes";
import { useTerritoryText } from "./territoryText";
import {
  STACK_ORDER, detailOf, incomeYear, loadTownDetails, pyramidModel, sparkModel, stackModel,
  type StackId, type TownDetail, type TownDetailsFile,
} from "./townProfileDetails";
import type { BlockModel } from "./townProfileModel";

// ── 載入：進到畫面才抓，模組層快取（失敗可重試）─────────────────────
export type DetailsState = { status: "idle" | "loading" } | { status: "ready"; data: TownDetailsFile } | { status: "error" };

function useTownDetails(active: boolean, label: string): { state: DetailsState; retry: () => void } {
  const [state, setState] = useState<DetailsState>({ status: "idle" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    setState({ status: "loading" });
    loadTownDetails(label).then(
      (data) => { if (!cancelled) setState({ status: "ready", data }); },
      () => { if (!cancelled) setState({ status: "error" }); },
    );
    return () => { cancelled = true; };
    // 標籤只用在載入提示：換語系不必重抓
  }, [active, attempt]);
  return { state, retry: useCallback(() => setAttempt((n) => n + 1), []) };
}

/** 第一次捲進畫面（沒有 IntersectionObserver 的環境視為已在畫面內） */
function useSeen(): [React.RefObject<HTMLDivElement | null>, boolean] {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === "undefined");
  useEffect(() => {
    const el = ref.current;
    if (seen || !el) return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setSeen(true); io.disconnect(); } }, { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  return [ref, seen];
}

/** 載入狀態 → 畫面：載入中有提示、失敗寫錯誤並可重試（絕不畫成 0）、完成才畫圖 */
export function DetailView({ state, retry, code, theme, isDark, children }: { state: DetailsState; retry: () => void; code: string; theme: FeaturePalette; isDark: boolean; children: (d: TownDetail | null, file: TownDetailsFile) => ReactNode }) {
  const T = useTerritoryText();
  const err = isDark ? COLORS.statusErr : LIGHT.statusErr;
  return state.status === "error" ? (
    <div role="alert" className="tp-detail-msg" style={{ color: err }}>
      {T.profileDetailFailed}
      <button type="button" className="territory-btn tp-layer" onClick={retry}>{T.profileRetry}</button>
    </div>
  ) : state.status === "ready" ? <>{children(detailOf(state.data, code), state.data)}</>
    : <div role="status" className="tp-detail-msg" style={{ color: theme.textDim }}>{T.profileDetailLoading}</div>;
}

/** 圖表位置：進到畫面才載入圖表資料 */
export function DetailSlot({ code, theme, isDark, className, children }: { className?: string; code: string; theme: FeaturePalette; isDark: boolean; children: (d: TownDetail | null, file: TownDetailsFile) => ReactNode }) {
  const T = useTerritoryText();
  const [ref, seen] = useSeen();
  const { state, retry } = useTownDetails(seen, T.profileDetailLoadingLabel);
  return <div ref={ref} className={className ? `tp-detail ${className}` : "tp-detail"}><DetailView state={state} retry={retry} code={code} theme={theme} isDark={isDark}>{children}</DetailView></div>;
}

// ── 圖 ────────────────────────────────────────────────────────────
const NONE = (theme: FeaturePalette, text: string) => <div className="tp-detail-msg" style={{ color: theme.textDim }}>{text}</div>;

export function PyramidChart({ detail, name, theme, isDark, fmt }: { detail: TownDetail | null; name: string; theme: FeaturePalette; isDark: boolean; fmt: (n: number) => string }) {
  const T = useTerritoryText();
  const m = pyramidModel(detail?.pyramid ?? null);
  if (!m) return NONE(theme, T.profileDetailNone);
  const W = 340, mid = 26, side = (W - mid) / 2, bh = 10, pitch = 11, H = m.bands.length * pitch + 2;
  const cm = categoricalColor(0, isDark), cf = categoricalColor(1, isDark);
  return (
    <figure className="tp-chart">
      <div className="tp-legend-inline" style={{ color: theme.textMuted }}>
        <span><i style={{ background: cm }} />{T.profileMale}</span><span><i style={{ background: cf }} />{T.profileFemale}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={T.profilePyramidAria(name, fmt(m.male), fmt(m.female))} className="tp-svg">
        {/* 年齡由下（0 歲）到上（95+）；男在左、女在右，兩側同一把尺 */}
        {m.bands.map((b, i) => {
          const y = (m.bands.length - 1 - i) * pitch + 1;
          const wm = (b.m / m.max) * side, wf = (b.f / m.max) * side;
          return (
            <g key={b.label}>
              <title>{`${b.label}: ${T.profileMale} ${fmt(b.m)} / ${T.profileFemale} ${fmt(b.f)}`}</title>
              <rect x={side - wm} y={y} width={wm} height={bh} fill={cm} />
              <rect x={side + mid} y={y} width={wf} height={bh} fill={cf} />
              <text x={side + mid / 2} y={y + bh - 1.5} textAnchor="middle" fontSize={FONT_SIZE.xs} fill={theme.textDim} fontFamily={FONT_DATA}>{b.label}</text>
            </g>
          );
        })}
      </svg>
      <figcaption style={{ color: theme.textDim }}>{T.profilePyramidNote}</figcaption>
    </figure>
  );
}

export function StackChart({ id, detail, file, lang, theme, isDark, fmt }: { id: StackId; detail: TownDetail | null; file: TownDetailsFile; lang: TerritoryLang; theme: FeaturePalette; isDark: boolean; fmt: (n: number) => string }) {
  const T = useTerritoryText();
  const segs = stackModel(id, detail, file._schema.labels, lang);
  if (!segs) return NONE(theme, T.profileDetailNone);
  // 顏色依固定順序取，換鄉鎮同一組同一色
  const color = (key: string) => categoricalColor(STACK_ORDER[id].indexOf(key), isDark);
  return (
    <figure className="tp-chart">
      <div className="tp-stack" role="img" aria-label={segs.map((s) => `${s.label} ${fmt(s.pct)}%`).join("、")} style={{ background: theme.bgStrong }}>
        {segs.map((s) => <i key={s.key} title={`${s.label} ${fmt(s.pct)}%`} style={{ flexGrow: s.pct, background: color(s.key) }} />)}
      </div>
      <ul className="tp-stack-legend" style={{ color: theme.textMuted }}>
        {segs.map((s) => (
          <li key={s.key}><i style={{ background: color(s.key) }} />{s.label}<b style={{ color: theme.textStrong, fontFamily: FONT_DATA, fontWeight: FONT_WEIGHT.semibold }}>{fmt(s.pct)}%</b></li>
        ))}
      </ul>
    </figure>
  );
}

export function SparkChart({ years, values, name, lang, theme, isDark, fmtValue, calendarYears, partial }: {
  years: number[] | undefined; values: (number | null)[] | undefined; name: string; lang: TerritoryLang; theme: FeaturePalette; isDark: boolean;
  fmtValue: (v: number) => string; /** 年份是民國年時，英日文換成西元 */ calendarYears?: boolean;
  /** 這一年還沒滿（例：2026 只到 9 月）：空心點，末端年份後加說明 */ partial?: { year: number; label: string };
}) {
  const T = useTerritoryText();
  const m = sparkModel(years, values);
  if (!m) return NONE(theme, T.profileDetailNone);
  const W = 150, H = 36, padX = 4, top = 4, base = H - 4;
  const n = m.points.length;
  const x = (i: number) => padX + (n === 1 ? (W - 2 * padX) / 2 : (i / (n - 1)) * (W - 2 * padX));
  const y = (v: number) => base - (m.max > 0 ? (v / m.max) * (base - top) : 0); // 底線＝0，不放大小鄉鎮的跳動
  const stroke = isDark ? COLORS.accent : LIGHT.accent;
  const runs: { i: number; v: number }[][] = [];
  m.points.forEach((p, i) => {
    if (p.v === null) { runs.push([]); return; }
    if (!runs.length) runs.push([]);
    runs[runs.length - 1]!.push({ i, v: p.v });
  });
  const yr = (v: number) => (calendarYears ? incomeYear(v, lang) : v);
  const f = m.first!, l = m.last!;
  return (
    <figure className="tp-chart tp-spark">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={T.profileSparkAria(name, yr(f.year), fmtValue(f.v!), yr(l.year), fmtValue(l.v!))} className="tp-svg-spark">
        <line x1={padX} x2={W - padX} y1={base} y2={base} stroke={theme.border} strokeWidth={1} />
        {runs.filter((r) => r.length > 1).map((r) => <polyline key={r[0]!.i} points={r.map((p) => `${x(p.i)},${y(p.v)}`).join(" ")} fill="none" stroke={stroke} strokeWidth={1.5} />)}
        {m.points.map((p, i) => p.v === null ? null : <circle key={p.year} cx={x(i)} cy={y(p.v)} r={2} fill={partial?.year === p.year ? "none" : stroke} stroke={stroke} strokeWidth={partial?.year === p.year ? 1 : 0}><title>{`${yr(p.year)}: ${fmtValue(p.v)}`}</title></circle>)}
      </svg>
      <figcaption className="tp-spark-ends" style={{ color: theme.textDim, fontFamily: FONT_CJK }}>
        <span>{yr(f.year)}　<b style={{ color: theme.textStrong, fontFamily: FONT_DATA, fontWeight: FONT_WEIGHT.semibold }}>{fmtValue(f.v!)}</b></span>
        <span>{yr(l.year)}{partial?.year === l.year ? `（${partial.label}）` : ""}　<b style={{ color: theme.textStrong, fontFamily: FONT_DATA, fontWeight: FONT_WEIGHT.semibold }}>{fmtValue(l.v!)}</b></span>
      </figcaption>
    </figure>
  );
}

// ── 逐月氣溫（折線、左軸）與雨量（長條、右軸）─────────────────────
export function ClimateChart({ detail, name, theme, isDark, fmt }: { detail: TownDetail | null; name: string; theme: FeaturePalette; isDark: boolean; fmt: (n: number) => string }) {
  const T = useTerritoryText();
  const temps = detail?.climate?.t ?? [], rains = detail?.climate?.p ?? [];
  const tv = temps.filter((v): v is number => v !== null), pv = rains.filter((v): v is number => v !== null);
  if (!tv.length && !pv.length) return NONE(theme, T.profileDetailNone);
  const W = 340, H = 132, left = 26, right = 34, top = 14, base = H - 14;
  const tLo = Math.min(0, Math.floor(Math.min(...tv) / 10) * 10), tHi = Math.max(10, Math.ceil(Math.max(...tv) / 10) * 10);
  const pHi = Math.max(100, Math.ceil(Math.max(...pv) / 100) * 100);
  const slot = (W - left - right) / 12;
  const cx = (i: number) => left + slot * (i + 0.5);
  const yT = (v: number) => base - ((v - tLo) / (tHi - tLo)) * (base - top);
  const yP = (v: number) => base - (v / pHi) * (base - top);
  const rainColor = categoricalColor(0, isDark), tempColor = categoricalColor(1, isDark);
  const text = { fontSize: FONT_SIZE.xs, fill: theme.textDim, fontFamily: FONT_DATA };
  return (
    <figure className="tp-chart">
      <div className="tp-legend-inline" style={{ color: theme.textMuted }}>
        <span><i style={{ background: tempColor }} />{T.profileTempAxis}</span><span><i style={{ background: rainColor }} />{T.profileRainAxis}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${name}：${temps.map((v, i) => `${i + 1}: ${v ?? "—"} ℃ / ${rains[i] ?? "—"} mm`).join("；")}`} className="tp-svg">
        {[0, 0.5, 1].map((k) => {
          const y = base - k * (base - top);
          return (
            <g key={k}>
              <line x1={left} x2={W - right} y1={y} y2={y} stroke={theme.border} strokeWidth={1} />
              <text {...text} x={left - 3} y={y + 3} textAnchor="end">{fmt(tLo + k * (tHi - tLo))}</text>
              <text {...text} x={W - right + 3} y={y + 3}>{fmt(pHi * k)}</text>
            </g>
          );
        })}
        <text {...text} x={left - 3} y={8} textAnchor="end">℃</text>
        <text {...text} x={W - right + 3} y={8}>mm</text>
        {rains.map((v, i) => v === null ? null : <rect key={i} x={cx(i) - slot * 0.3} y={yP(v)} width={slot * 0.6} height={base - yP(v)} fill={rainColor}><title>{`${i + 1}: ${fmt(v)} mm`}</title></rect>)}
        {tv.length === 12 && <polyline points={temps.map((v, i) => `${cx(i)},${yT(v!)}`).join(" ")} fill="none" stroke={tempColor} strokeWidth={2} />}
        {temps.map((v, i) => v === null ? null : <circle key={i} cx={cx(i)} cy={yT(v)} r={2.5} fill={tempColor}><title>{`${i + 1}: ${fmt(v)} ℃`}</title></circle>)}
        {temps.map((_, i) => <text {...text} key={i} x={cx(i)} y={H - 3} textAnchor="middle">{i + 1}</text>)}
      </svg>
      <figcaption style={{ color: theme.textDim }}>{T.profileClimateNote}</figcaption>
    </figure>
  );
}

// ── 逐年停班（長條）與停課（數字另列）─────────────────────────────
function ClosureChart({ detail, theme, isDark }: { detail: TownDetail | null; theme: FeaturePalette; isDark: boolean }) {
  const T = useTerritoryText();
  const c = detail?.closure;
  if (!c || !c.years.length) return NONE(theme, T.profileDetailNone);
  const W = 340, H = 92, left = 34, top = 12, base = 62;
  const max = Math.max(1, ...c.work.map((v) => v ?? 0));
  const slot = (W - left) / c.years.length;
  const cx = (i: number) => left + slot * (i + 0.5);
  const bar = isDark ? COLORS.accent : LIGHT.accent;
  const text = { fontSize: FONT_SIZE.xs, fill: theme.textDim, fontFamily: FONT_DATA, textAnchor: "middle" as const };
  const num = (v: number | null | undefined) => v ?? "—";
  return (
    <figure className="tp-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={c.years.map((y, i) => `${y} ${T.profileWorkOff} ${num(c.work[i])} ${T.profileSchoolOff} ${num(c.school[i])}`).join("；")} className="tp-svg">
        <line x1={left} x2={W} y1={base} y2={base} stroke={theme.border} strokeWidth={1} />
        <text {...text} textAnchor="start" x={0} y={base - 6}>{T.profileWorkOff}</text>
        <text {...text} textAnchor="start" x={0} y={H - 2}>{T.profileSchoolOff}</text>
        {c.years.map((year, i) => {
          const v = c.work[i] ?? null, h = v === null ? 0 : (v / max) * (base - top);
          return (
            <g key={year}>
              <rect x={cx(i) - slot * 0.3} y={base - h} width={slot * 0.6} height={h} fill={bar} />
              <text {...text} x={cx(i)} y={base - h - 3} fill={theme.textStrong}>{num(v)}</text>
              <text {...text} x={cx(i)} y={base + 12}>{year}</text>
              <text {...text} x={cx(i)} y={H - 2} fill={theme.textDefault}>{num(c.school[i])}</text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

/** 停班天數列下的逐年小圖 */
export function ClosureSpark({ code, theme, isDark }: { code: string; theme: FeaturePalette; isDark: boolean }) {
  return <DetailSlot code={code} theme={theme} isDark={isDark} className="tp-slot-closure">{(d) => <ClosureChart detail={d} theme={theme} isDark={isDark} />}</DetailSlot>;
}

// ── 公司設立與解散逐年折線（兩條同一把尺，底線＝0）───────────────
function CompanyChart({ detail, theme, isDark, fmt }: { detail: TownDetail | null; theme: FeaturePalette; isDark: boolean; fmt: (n: number) => string }) {
  const T = useTerritoryText();
  const c = detail?.company;
  if (!c || !c.years.length) return NONE(theme, T.profileDetailNone);
  const W = 340, H = 100, left = 34, right = 8, top = 8, base = H - 14;
  const max = Math.max(1, ...[...c.setup, ...c.exit].map((v) => v ?? 0));
  const n = c.years.length;
  const x = (i: number) => left + (n === 1 ? 0 : (i / (n - 1)) * (W - left - right));
  const y = (v: number) => base - (v / max) * (base - top);
  const series = [{ k: "setup", label: T.profileCompanySetup, v: c.setup, color: categoricalColor(0, isDark) }, { k: "exit", label: T.profileCompanyExit, v: c.exit, color: categoricalColor(1, isDark) }];
  const text = { fontSize: FONT_SIZE.xs, fill: theme.textDim, fontFamily: FONT_DATA };
  const end = (v: (number | null)[], i: number) => (v[i] === null || v[i] === undefined ? "—" : fmt(v[i]!));
  return (
    <figure className="tp-chart">
      <div className="tp-legend-inline" style={{ color: theme.textMuted }}>
        {series.map((s) => <span key={s.k}><i style={{ background: s.color }} />{s.label}　{c.years[0]} {end(s.v, 0)} → {c.years[n - 1]} {end(s.v, n - 1)}</span>)}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={c.years.map((yr, i) => `${yr} ${T.profileCompanySetup} ${end(c.setup, i)} ${T.profileCompanyExit} ${end(c.exit, i)}`).join("；")} className="tp-svg">
        {[0, 1].map((k) => <g key={k}><line x1={left} x2={W - right} y1={y(max * k)} y2={y(max * k)} stroke={theme.border} strokeWidth={1} /><text {...text} x={left - 3} y={y(max * k) + 3} textAnchor="end">{fmt(max * k)}</text></g>)}
        {series.map((s) => (
          <g key={s.k}>
            {s.v.every((v) => v !== null) && <polyline points={s.v.map((v, i) => `${x(i)},${y(v!)}`).join(" ")} fill="none" stroke={s.color} strokeWidth={1.5} />}
            {s.v.map((v, i) => v === null ? null : <circle key={i} cx={x(i)} cy={y(v)} r={2} fill={s.color}><title>{`${c.years[i]} ${s.label}: ${fmt(v)}`}</title></circle>)}
          </g>
        ))}
        {[0, Math.floor((n - 1) / 2), n - 1].map((i) => <text {...text} key={i} x={x(i)} y={H - 2} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}>{c.years[i]}</text>)}
      </svg>
    </figure>
  );
}

/** 不排名的育兒條件題：全台位置（圖表資料的 child_pos）。值是 0 或沒有資料時不寫名次 */
export function ChildPosition({ code, id, theme, isDark }: { code: string; id: string; theme: FeaturePalette; isDark: boolean }) {
  const T = useTerritoryText();
  const { active, t } = useLocale();
  return (
    <DetailSlot code={code} theme={theme} isDark={isDark} className="tp-slot-pos">
      {(d, file) => {
        const p = d?.child_pos?.[id];
        const rank = childRankText({ t, lang: active === "en" ? "en" : active === "ja" ? "ja" : "zh-TW" }, file.towns, code, id);
        if (!p || !rank) return null;
        return (
          <div className="tp-meter" data-pos={id}>
            <span className="tp-track" aria-hidden style={{ background: theme.bgStrong }}><i className="tp-tick" style={{ background: theme.textMuted }} /><i className="tp-dot" style={{ left: `${p[0] * 100}%` }} /></span>
            <div className="tp-rownote" style={{ color: theme.textMuted }}>{T.profileChildPos(id === "nanny_ratio_cty", rank, p[2])}</div>
          </div>
        );
      }}
    </DetailSlot>
  );
}

// ── 總統選舉三屆折線（只畫黨名與得票率；顏色是中性類別色，避開藍綠，不代表立場）──
const PRES_PARTIES = ["dpp", "kmt", "tpp"] as const;
const PRES_COLOR_IDX: Record<(typeof PRES_PARTIES)[number], number> = { dpp: 3, kmt: 4, tpp: 7 };
export function PresChart({ detail, file, name, lang, theme, isDark, fmt }: { detail: TownDetail | null; file: TownDetailsFile; name: string; lang: TerritoryLang; theme: FeaturePalette; isDark: boolean; fmt: (n: number) => string }) {
  const T = useTerritoryText();
  const p = detail?.pres;
  if (!p || !p.years.length) return NONE(theme, T.profileDetailNone);
  const W = 150, H = 64, padX = 8, top = 6, base = H - 6;
  const all = PRES_PARTIES.flatMap((k) => p[k]).filter((v): v is number => typeof v === "number");
  if (!all.length) return NONE(theme, T.profileDetailNone);
  const max = Math.max(...all);
  const n = p.years.length;
  const x = (i: number) => padX + (n === 1 ? (W - 2 * padX) / 2 : (i / (n - 1)) * (W - 2 * padX));
  const y = (v: number) => base - (max > 0 ? (v / max) * (base - top) : 0); // 底線＝0
  const labelOf = (k: string) => { const l = file._schema.pres_labels?.[k]; return l ? (lang === "en" ? l.en : lang === "ja" ? l.ja : l.zh) : k; };
  const f1 = (v: number) => `${fmt(Math.round(v * 10) / 10)}%`;
  return (
    <figure className="tp-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${name}：${PRES_PARTIES.map((k) => `${labelOf(k)} ${p[k].map((v) => (v === null ? "—" : f1(v))).join(" → ")}`).join("；")}`} className="tp-svg-pres">
        <line x1={padX} x2={W - padX} y1={base} y2={base} stroke={theme.border} strokeWidth={1} />
        {p.years.map((yr, i) => <text key={yr} x={x(i)} y={H - 0.5} fontSize={5} textAnchor="middle" fill={theme.textDim}>{yr}</text>)}
        {PRES_PARTIES.map((k) => {
          const c = categoricalColor(PRES_COLOR_IDX[k], isDark);
          const pts = p[k].map((v, i) => (v === null ? null : { i, v }));
          const runs: { i: number; v: number }[][] = [];
          pts.forEach((q) => { if (q === null) { runs.push([]); return; } if (!runs.length) runs.push([]); runs[runs.length - 1]!.push(q); });
          return (
            <g key={k}>
              {runs.filter((r) => r.length > 1).map((r) => <polyline key={r[0]!.i} points={r.map((q) => `${x(q.i)},${y(q.v)}`).join(" ")} fill="none" stroke={c} strokeWidth={1.5} />)}
              {pts.map((q) => q === null ? null : <circle key={q.i} cx={x(q.i)} cy={y(q.v)} r={2} fill={c}><title>{`${labelOf(k)} ${p.years[q.i]}: ${f1(q.v)}`}</title></circle>)}
            </g>
          );
        })}
      </svg>
      <ul className="tp-stack-legend" style={{ color: theme.textMuted }}>
        {PRES_PARTIES.map((k) => (
          <li key={k}><i style={{ background: categoricalColor(PRES_COLOR_IDX[k], isDark) }} />{labelOf(k)}　
            <b style={{ color: theme.textStrong, fontFamily: FONT_DATA, fontWeight: FONT_WEIGHT.semibold }}>{p[k].map((v) => (v === null ? "—" : f1(v))).join(" / ")}</b>
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** 資料只到 2026-09、最後幾個月登錄不完整：折線圖最後一點標未滿年（契約 §15） */
const HP_PARTIAL_YEAR = 2026;

// ── 區塊（標題、年份、一句話、圖）────────────────────────────────────
export function BlockView({ block, code, theme, isDark, lang, fmt, fmtCount, fmtMoney, fmtPing }: {
  block: BlockModel; code: string; theme: FeaturePalette; isDark: boolean; lang: TerritoryLang; fmt: (n: number) => string; fmtCount: (n: number) => string; fmtMoney: (v: number) => string; fmtPing: (v: number) => string;
}) {
  const T = useTerritoryText();
  const note = useNoteToggle();
  return (
    <div className="tp-block" data-tp={`block-${block.id}`} style={{ borderTop: `1px dashed ${theme.border}`, paddingTop: SPACING.sm }}>
      <div className="tp-block-head" title={block.hint ?? undefined} style={{ color: theme.textMuted }}>
        {block.title}{block.year && <small className="tp-year" style={{ color: theme.textDim }}>{block.year}</small>}
        {block.footnotes && block.footnotes.length > 0 && <NoteButton open={note.open} id={note.id} onToggle={note.toggle} name={block.title} color={theme.textDim} />}
      </div>
      {block.caption && <div className="tp-rownote tp-sub" style={{ color: theme.textDefault }}>{block.caption}</div>}
      <DetailSlot code={code} theme={theme} isDark={isDark} className={block.id === "climate" ? "tp-slot-climate" : block.id === "company" ? "tp-slot-company" : undefined}>
        {(d, file) => block.id === "climate" ? <ClimateChart detail={d} name={block.title} theme={theme} isDark={isDark} fmt={fmtCount} />
          : block.id === "poptrend" ? ([["pop", T.profileTrendPop, fmtCount], ["old_pct", T.profileTrendOld, (v: number) => `${fmt(v)}%`]] as const).map(([k, label, f]) => (
              <div key={k} data-trend={k}>
                <div className="tp-rownote" style={{ color: theme.textMuted }}>{label}</div>
                <SparkChart years={d?.trend?.pop_years} values={d?.trend?.[k]} name={label} lang={lang} theme={theme} isDark={isDark} fmtValue={f} />
              </div>
            ))
          : block.id === "company" ? <CompanyChart detail={d} theme={theme} isDark={isDark} fmt={fmtCount} />
          : block.id === "kwhtrend" ? <SparkChart years={d?.trend?.kwh_years} values={d?.trend?.kwh} name={block.title} lang={lang} theme={theme} isDark={isDark} fmtValue={fmt} />
          : block.id === "students" ? (["elem", "junior"] as const).map((k) => {
            const label = k === "elem" ? T.profileStudentsElem : T.profileStudentsJunior;
            return (
              <div key={k} data-students={k}>
                <div className="tp-rownote" style={{ color: theme.textMuted }}>{label}</div>
                <SparkChart years={d?.stu?.years} values={d?.stu?.[k]} name={label} lang={lang} theme={theme} isDark={isDark} fmtValue={fmtCount} />
              </div>
            );
          })
          : block.id === "pyramid" ? <PyramidChart detail={d} name={block.title} theme={theme} isDark={isDark} fmt={fmt} />
          : block.id === "income" ? <SparkChart years={d?.income?.years} values={d?.income?.median_wan} name={block.title} lang={lang} theme={theme} isDark={isDark} fmtValue={fmtMoney} calendarYears />
          : block.id === "hp" ? <>
            <SparkChart years={d?.hp?.years} values={d?.hp?.med} name={block.title} lang={lang} theme={theme} isDark={isDark} fmtValue={fmtPing} partial={{ year: HP_PARTIAL_YEAR, label: T.profilePartialYear }} />
            {note.open && d?.hp?.n.some((n) => n !== null && n > 0) && (
              <div className="tp-rownote" style={{ color: theme.textMuted }}>
                <div>{T.profileHpCounts}</div>
                <div className="tp-samples">
                  {d.hp.years.map((year, i) => {
                    const n = d.hp?.n[i];
                    return (
                      <span key={year}>
                        <span>{year}{year === HP_PARTIAL_YEAR ? ` (${T.profilePartialYear})` : ""}</span>
                        <b>{n == null ? T.uncovered : fmt(n)}</b>
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
          </>
          : block.id === "pres" ? <PresChart detail={d} file={file} name={block.title} lang={lang} theme={theme} isDark={isDark} fmt={fmt} />
          : <StackChart id={block.id} detail={d} file={file} lang={lang} theme={theme} isDark={isDark} fmt={fmt} />}
      </DetailSlot>
      {block.footnotes && block.footnotes.length > 0 && <NoteBody open={note.open} id={note.id}>{block.footnotes.map((f) => <div key={f} className="tp-rownote" style={{ color: theme.textDim }}>{f}</div>)}</NoteBody>}
    </div>
  );
}

/** 最後一年改用列上的主值（同一年同一個數字）；差超過 0.06 就不動，免得蓋掉真正的差異 */
const withLast = (v: (number | null)[] | undefined, last: number | undefined): (number | null)[] | undefined => {
  if (!v || last === undefined || v.length === 0) return v;
  const e = v[v.length - 1];
  return e !== null && e !== undefined && Math.abs(e - last) <= 0.06 ? [...v.slice(0, -1), last] : v;
};

/** 出生率、死亡率列下的年序列 */
export function VitalSpark({ kind, last, name, code, theme, isDark, lang, fmtValue }: { kind: "birth_rate" | "death_rate"; last?: number; name: string; code: string; theme: FeaturePalette; isDark: boolean; lang: TerritoryLang; fmtValue: (v: number) => string }) {
  return (
    <DetailSlot code={code} theme={theme} isDark={isDark}>
      {(d) => <SparkChart years={d?.vital?.years} values={withLast(d?.vital?.[kind], last)} name={name} lang={lang} theme={theme} isDark={isDark} fmtValue={fmtValue} />}
    </DetailSlot>
  );
}
