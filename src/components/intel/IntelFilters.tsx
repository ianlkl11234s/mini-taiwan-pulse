import type { CSSProperties } from "react";
import { FONT_CJK, FONT_DATA, COUNTY_OPTIONS } from "./intelTokens";
import { useLocale } from "../../state/localeStore";
import { enumLabel } from "../../i18n/dataText";
import { placeName } from "../../i18n/placeText";
import { neutralFill, useIntelTheme, type IntelPalette } from "./intelTheme";
import { RADIUS, FONT_SIZE, LIGHT } from "../../styles/designTokens";
import { NEWS_CATEGORIES, type NewsCategory } from "../../data/newsEventTypes";
import { useMonitorV2 } from "./monitor/monitorStyle";
import { fs } from "./monitor/monitorFont";

export type TimeRange = "1h" | "6h" | "24h";

interface Props {
  cats: NewsCategory[];
  onToggleCat: (k: NewsCategory) => void;
  onResetCats: () => void;
  timeRange: TimeRange;
  onTimeRange: (r: TimeRange) => void;
  county: string;
  onCounty: (c: string) => void;
  minRelevance: 0 | 2 | 3;
  onMinRelevance: (v: 0 | 2 | 3) => void;
  eventsOnly: boolean;
  onEventsOnly: (v: boolean) => void;
  minSeverity: 0 | 1 | 2;
  onMinSeverity: (v: 0 | 1 | 2) => void;
}

const TIME_OPTS: { k: TimeRange; label: string }[] = [
  { k: "1h", label: "1h" },
  { k: "6h", label: "6h" },
  { k: "24h", label: "24h" },
];

function chip(active: boolean, palette: IntelPalette, v2: boolean): CSSProperties {
  return {
    display: "inline-flex",
    alignItems: "center",
    padding: "3px 9px",
    borderRadius: RADIUS.md,
    cursor: "pointer",
    fontFamily: FONT_CJK,
    fontSize: fs(v2, FONT_SIZE.base),
    whiteSpace: "nowrap",
    background: active ? neutralFill(0.12, palette.isDark) : neutralFill(0.03, palette.isDark),
    border: `1px solid ${active ? palette.borderStrong : palette.borderSoft}`,
    color: active ? palette.textStrong : palette.textMuted,
    transition: "all .12s",
  };
}

function segBtn(active: boolean, palette: IntelPalette, v2: boolean): CSSProperties {
  return {
    padding: "3px 10px",
    borderRadius: RADIUS.md,
    border: "none",
    cursor: "pointer",
    whiteSpace: "nowrap",
    fontFamily: FONT_CJK,
    fontSize: fs(v2, 10.5),
    background: active ? neutralFill(0.12, palette.isDark) : "transparent",
    color: active ? palette.textStrong : palette.textDim,
    transition: "all .12s",
  };
}

export function IntelFilters({
  cats, onToggleCat, onResetCats,
  timeRange, onTimeRange,
  county, onCounty,
  minRelevance, onMinRelevance,
  eventsOnly, onEventsOnly,
}: Props) {
  const palette = useIntelTheme();
  const i18n = useLocale();
  const { t } = i18n;
  const v2 = useMonitorV2();
  // 分段軌道／select trigger：暗＝原字面（不變），淡＝§5.8/§5.9 規格值 LIGHT.controlBg。
  const trackBg = palette.isDark ? "rgba(0,0,0,0.4)" : LIGHT.controlBg;
  const selectBg = palette.isDark ? "rgba(0,0,0,0.45)" : LIGHT.controlBg;

  return (
    <div className="monitor-filters"
      style={{
        flexShrink: 0,
        padding: "10px 14px",
        borderBottom: `1px solid ${palette.borderSoft}`,
        display: "flex",
        flexDirection: "column",
        gap: 9,
      }}
    >
      {/* category chips */}
      <div className="monitor-categories" style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
        <button onClick={onResetCats} style={chip(cats.length === 0, palette, v2)}>
          {t("intel.filters.all")}
        </button>
        {NEWS_CATEGORIES.map((c) => {
          const on = cats.includes(c.key);
          return (
            <button
              key={c.key}
              onClick={() => onToggleCat(c.key)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                padding: "3px 9px",
                borderRadius: RADIUS.md,
                cursor: "pointer",
                fontFamily: FONT_CJK,
                fontSize: fs(v2, FONT_SIZE.base),
                whiteSpace: "nowrap",
                background: on ? `${c.color}26` : neutralFill(0.03, palette.isDark),
                border: `1px solid ${on ? c.color : palette.borderSoft}`,
                color: on ? palette.textStrong : palette.textMuted,
                transition: "all .12s",
              }}
            >
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: RADIUS.full,
                  background: c.color,
                  opacity: on ? 1 : 0.5,
                }}
              />
              {enumLabel("eventNewsCategory", c.key, c.label, i18n)}
            </button>
          );
        })}
      </div>

      {/* time range + 相關度（同一橫排） */}
      <div className="monitor-ranges" style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
        <span style={{ fontFamily: FONT_CJK, fontSize: fs(v2, FONT_SIZE.sm), color: palette.textFaint }}>{t("intel.filters.recent")}</span>
        <div
          style={{
            display: "flex",
            background: trackBg,
            border: `1px solid ${palette.borderSoft}`,
            borderRadius: RADIUS.lg,
            padding: 2,
            gap: 2,
          }}
        >
          {TIME_OPTS.map((o) => (
            <button key={o.k} aria-pressed={timeRange === o.k} onClick={() => onTimeRange(o.k)} style={segBtn(timeRange === o.k, palette, v2)}>
              {o.label}
            </button>
          ))}
        </div>
        <span style={{ fontFamily: FONT_CJK, fontSize: fs(v2, FONT_SIZE.sm), color: palette.textFaint, marginLeft: 6 }}>
          {t("intel.filters.relevance")}
        </span>
        <div
          style={{
            display: "flex",
            background: trackBg,
            border: `1px solid ${palette.borderSoft}`,
            borderRadius: RADIUS.lg,
            padding: 2,
            gap: 2,
          }}
        >
          {(
            [
              [0, t("intel.filters.all")], [2, t("intel.filters.relLocalPlus")], [3, enumLabel("intel.gis", 3, "重大", i18n)],
            ] as const
          ).map(([v, label]) => (
            <button key={v} aria-pressed={minRelevance === v} onClick={() => onMinRelevance(v)} style={segBtn(minRelevance === v, palette, v2)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 縣市 + 只看事件（同一橫排，縣市左、只看事件右） */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <select
          value={county}
          onChange={(ev) => onCounty(ev.target.value)}
          style={{
            fontFamily: FONT_CJK,
            fontSize: fs(v2, 10.5),
            padding: "4px 10px",
            borderRadius: RADIUS.lg,
            background: selectBg,
            color: county === "全部" ? palette.textMuted : palette.textStrong,
            border: `1px solid ${palette.borderMid}`,
            cursor: "pointer",
            maxWidth: 140,
            colorScheme: palette.isDark ? "dark" : "light",
          }}
        >
          {COUNTY_OPTIONS.map((c) => (
            <option key={c} value={c} style={{ background: palette.optionBg }}>
              {c === "全部" ? t("intel.filters.allCounties") : enumLabel("intel.county", c, placeName(c, i18n), i18n)}
            </option>
          ))}
        </select>
        <div style={{ flex: 1 }} />
        <button
          onClick={() => onEventsOnly(!eventsOnly)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            padding: "3px 9px",
            borderRadius: RADIUS.lg,
            cursor: "pointer",
            fontFamily: FONT_CJK,
            fontSize: fs(v2, 10.5),
            whiteSpace: "nowrap",
            background: eventsOnly ? palette.accentFaint : neutralFill(0.03, palette.isDark),
            border: `1px solid ${eventsOnly ? palette.accentSoft : palette.borderSoft}`,
            color: eventsOnly ? palette.accent : palette.textMuted,
            transition: "all .12s",
          }}
        >
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: RADIUS.md,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: eventsOnly ? "none" : `1px solid ${palette.borderStrong}`,
              background: eventsOnly ? palette.accent : "transparent",
              color: palette.isDark ? "#04121f" : "#ffffff",
              fontSize: fs(v2, FONT_SIZE.xs),
              fontWeight: 700,
              fontFamily: FONT_DATA,
            }}
          >
            {eventsOnly ? "✓" : ""}
          </span>
          {t("intel.filters.eventsOnly")}
        </button>
      </div>
      {/* 嚴重度 UI 暫收（Phase 1 預設 minSeverity=1，可由 sidebar 副 control 調） */}
    </div>
  );
}
