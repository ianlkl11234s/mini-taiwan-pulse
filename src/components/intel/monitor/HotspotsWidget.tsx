import { useMemo } from "react";
import { IntelIcon } from "../IntelIcon";
import { FONT_CJK, FONT_DATA, MICON } from "../intelTokens";
import { RADIUS, FONT_SIZE } from "../../../styles/designTokens";
import { getNewsCategoryDef, type NewsCategory } from "../../../data/newsEventTypes";
import type { ClusterEvent } from "../../../data/newsEventsLoader";
import type { TrendingRow } from "../../../data/intelLoaders";
import { SectionLabel, Widget } from "./PressureRing";
import { useMonitorV2 } from "./monitorStyle";
import { fs, MF } from "./monitorFont";
import { useMonitorTheme } from "./monitorTheme";
import { useChartTooltip, fmtChartValue } from "../../ChartHoverTooltip";
import { useLocale } from "../../../state/localeStore";
import { enumLabel } from "../../../i18n/dataText";

interface Hotspot {
  county: string;
  n: number;
  topCat: NewsCategory;
  /** 近 1 小時升溫倍數；基準為 0／缺值＝null（不除出 Infinity） */
  surge: number | null;
  /** 近 1 小時有則數、但過去 7 天同時段基準為 0（顯示「新」） */
  surgeIsNew: boolean;
  cats: Record<string, number>;
}

export interface CountySurge {
  /** Σcnt ÷ Σbaseline_avg；基準為 0／缺值或不是有限數時為 null */
  ratio: number | null;
  /** 近 1 小時有則數但基準為 0 → 「新」 */
  isNew: boolean;
}

/**
 * 近 1 小時升溫：把 `get_news_trending`（縣市×類別，近 1 小時 cnt 對過去 7 天每小時平均 baseline_avg）
 * 按縣市加總，倍數 ＝ Σcnt ÷ Σbaseline_avg。基準為 0 或 null 時倍數為 null，不除出 Infinity。
 */
export function aggregateCountySurge(rows: readonly TrendingRow[] | null | undefined): Map<string, CountySurge> {
  const sums = new Map<string, { cnt: number; base: number; baseMissing: boolean }>();
  for (const r of rows ?? []) {
    if (!r.county) continue;
    const cnt = Number(r.cnt);
    const slot = sums.get(r.county) ?? { cnt: 0, base: 0, baseMissing: false };
    if (Number.isFinite(cnt)) slot.cnt += cnt;
    const base = r.baseline_avg == null ? NaN : Number(r.baseline_avg);
    if (Number.isFinite(base)) slot.base += base;
    else slot.baseMissing = true;
    sums.set(r.county, slot);
  }
  const out = new Map<string, CountySurge>();
  for (const [county, v] of sums) {
    const ratio = !v.baseMissing && v.base > 0 && Number.isFinite(v.cnt / v.base) ? +(v.cnt / v.base).toFixed(1) : null;
    out.set(county, { ratio, isNew: ratio == null && !v.baseMissing && v.base === 0 && v.cnt > 0 });
  }
  return out;
}

export function rankHotspots(
  events: ClusterEvent[],
  countyById: Map<number, string>,
  surgeByCounty: Map<string, CountySurge> = new Map(),
): Hotspot[] {
  const byCounty: Record<string, { n: number; cats: Record<string, number> }> = {};
  for (const e of events) {
    const county = countyById.get(e.id);
    if (!county || county === "全國" || county === "全部") continue;
    if (!byCounty[county]) byCounty[county] = { n: 0, cats: {} };
    const slot = byCounty[county]!;
    slot.n += 1;
    const cat = (e.category ?? "other") as string;
    slot.cats[cat] = (slot.cats[cat] ?? 0) + 1;
  }
  const out: Hotspot[] = [];
  for (const [county, v] of Object.entries(byCounty)) {
    const top = Object.entries(v.cats).sort((a, b) => b[1] - a[1])[0];
    const topCat = (top?.[0] ?? "other") as NewsCategory;
    out.push({
      county, n: v.n, topCat,
      surge: surgeByCounty.get(county)?.ratio ?? null,
      surgeIsNew: surgeByCounty.get(county)?.isNew ?? false,
      cats: v.cats,
    });
  }
  out.sort((a, b) => b.n - a.n);
  return out;
}

interface Props {
  events: ClusterEvent[];
  countyByEventId: Map<number, string>;
  onPickHotspot: (county: string) => void;
  /** `get_news_trending` 的列（近 1 小時、縣市×類別）；來源 `dashboard.trending.data`。沒給時倍數顯示「—」 */
  trending?: readonly TrendingRow[];
}

export function HotspotsWidget({ events, countyByEventId, onPickHotspot, trending }: Props) {
  const i18n = useLocale();
  const SURGE_TIP = i18n.t("monitor.hotspots.surgeTip");
  const surgeByCounty = useMemo(() => aggregateCountySurge(trending), [trending]);
  const ranked = useMemo(() => rankHotspots(events, countyByEventId, surgeByCounty), [events, countyByEventId, surgeByCounty]);
  const maxHot = ranked.length ? ranked[0]!.n : 1;
  const tip = useChartTooltip();
  const v2 = useMonitorV2();
  const theme = useMonitorTheme();

  return (
    <Widget>
      {!v2 && <SectionLabel>{i18n.t("monitor.hotspots.title")}</SectionLabel>}
      <div style={{ display: "flex", flexDirection: "column", gap: v2 ? 5 : 7 }}>
        {ranked.slice(0, 5).map((r, i) => {
          const cat = getNewsCategoryDef(r.topCat);
          const tipHandlers = tip.bind(() => ({
            title: r.county,
            rows: [{ dot: theme.fill(cat.color), label: enumLabel("eventNewsCategory", cat.key, cat.label, i18n), value: fmtChartValue(r.n, i18n.t("monitor.unit.news")) }],
            note: r.surge != null ? i18n.t("monitor.hotspots.noteSurge", { value: r.surge }) : r.surgeIsNew ? i18n.t("monitor.hotspots.noteNew") : i18n.t("monitor.hotspots.noteNone"),
          }));
          return (
            <button
              key={r.county}
              onClick={() => onPickHotspot(r.county)}
              onMouseMove={tipHandlers.onMouseMove}
              style={{
                display: "flex", alignItems: "center", gap: 9,
                padding: "6px 8px", borderRadius: RADIUS.lg, cursor: "pointer",
                background: theme.neutral(0.02),
                border: `1px solid ${theme.p.borderSoft}`,
                textAlign: "left", transition: "background .12s",
              }}
              onMouseEnter={(ev) =>
                (ev.currentTarget.style.background = theme.neutral(0.06))
              }
              onMouseLeave={(ev) => {
                ev.currentTarget.style.background = theme.neutral(0.02);
                tipHandlers.onMouseLeave();
              }}
            >
              <span
                style={{
                  fontFamily: FONT_DATA, fontSize: fs(v2, FONT_SIZE.base), fontWeight: 700,
                  color: theme.p.textDim, ...(v2 ? { minWidth: 18 } : { width: 14 }),
                }}
              >
                {i + 1}
              </span>
              <span
                style={{
                  width: 8, height: 8, borderRadius: RADIUS.full,
                  background: theme.fill(cat.color), flexShrink: 0,
                }}
              />
              <span
                style={{
                  fontFamily: FONT_CJK, fontSize: fs(v2, FONT_SIZE.md),
                  color: theme.p.textStrong, whiteSpace: "nowrap",
                }}
              >
                {r.county}
              </span>
              <span
                style={{
                  fontFamily: FONT_CJK, fontSize: fs(v2, 9.5), color: theme.text(cat.color),
                  padding: "1px 6px", borderRadius: RADIUS.md,
                  background: `${theme.fill(cat.color)}1f`, whiteSpace: "nowrap",
                }}
              >
                {cat.label}
              </span>
              <div
                style={{
                  flex: 1, height: 5, borderRadius: RADIUS.md,
                  background: theme.neutral(0.05),
                  overflow: "hidden", minWidth: 20,
                }}
              >
                <span
                  style={{
                    display: "block", height: "100%",
                    width: `${(r.n / maxHot) * 100}%`,
                    background: theme.fill(cat.color), opacity: 0.7,
                  }}
                />
              </div>
              <span
                style={{
                  fontFamily: FONT_DATA, fontSize: v2 ? MF.body : FONT_SIZE.lg, fontWeight: 700,
                  color: theme.isDark ? "#fff" : theme.p.textStrong, ...(v2 ? { minWidth: 26 } : { width: 18 }), textAlign: "right",
                }}
              >
                {r.n}
              </span>
              <span
                title={SURGE_TIP}
                style={{
                  display: "inline-flex", alignItems: "center", gap: 2,
                  fontFamily: FONT_DATA, fontSize: v2 ? MF.body : 9.5,
                  color: r.surge != null && r.surge >= 2 ? theme.p.statusWarn : theme.p.textDim,
                  ...(v2 ? { minWidth: 42 } : { width: 40 }),
                }}
              >
                {r.surge != null && r.surge >= 2 && (
                  <IntelIcon d={MICON.flame!} size={10} color={theme.p.statusWarn} />
                )}
                {r.surge != null ? `×${r.surge}` : r.surgeIsNew ? i18n.t("monitor.hotspots.new") : "—"}
              </span>
            </button>
          );
        })}
        {ranked.length === 0 && (
          <div
            style={{
              fontFamily: FONT_CJK, fontSize: fs(v2, FONT_SIZE.base), color: theme.p.textFaint,
              padding: "10px 2px",
            }}
          >
            ⚠ {i18n.t("monitor.fresh.noData")}
          </div>
        )}
        {v2 && ranked.length > 0 && (
          <div title={SURGE_TIP} style={{ fontFamily: FONT_CJK, fontSize: MF.label, color: theme.p.textDim }}>
            {i18n.t("monitor.hotspots.footnote")}
          </div>
        )}
      </div>
      {tip.node}
    </Widget>
  );
}
