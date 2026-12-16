/**
 * 「領土格」左側面板（rail 六角形入口，版型 A）：
 *   上段：單位（格子／鄉鎮／村里）＋排名（全台／縣市內／同類型）兩組分段控制（spec §5.8；同類型只在鄉鎮、村里出現）
 *   中段：大類圖示格（只放現在真的有資料的大類，spec §1 不放沒有功能的按鈕）
 *   下段：選中大類的細項清單，點細項就換地圖上色；底部釘透明度。
 * 圖例在右下圖例 dock（TerritoryLegend），面板裡不畫。外殼由 IconRailSidebar 提供。
 */
import { useMemo, useState, type ReactNode } from "react";
import {
  Mountain, Trees, Users, Factory, Coins, Store, TrainFront, Siren, TriangleAlert, Landmark, Gauge, Hexagon, Info, ChevronRight, type LucideIcon,
} from "lucide-react";
import { PanelHeader } from "../components/sidebar/PanelHeader";
import { ControlSegmented } from "../components/sidebar/LayerParamControls";
import "../components/sidebar/layerParamControls.css";
import { useRailTheme } from "../components/sidebar/railTheme";
import { Slider } from "../components/controls/Slider";
import { COLORS, FONT_CJK, FONT_SIZE, FONT_WEIGHT, LIGHT, SPACING } from "../styles/designTokens";
import { useTerritoryText } from "./territoryText";
import { useLocale } from "../state/localeStore";
import {
  attrHint, attrShortName, availableAtRes, coverageText, displayUnit, territoryLang, groupItems, groupsWithData, INDUSTRY_SPEC_KEY, INDUSTRY_TOP_KEY, INDUSTRY_VIEWS, isScoreKey, isStateMain, isTownValue, levelOf, natureOf,
  RANK_SCOPES, scopeAvailable, TERRITORY_MODES, TERRITORY_RESOLUTIONS, zoomHint,
  type IndustryView, type RankScope, type ScoreKey, type TerritoryAttribute, type TerritoryLevel,
} from "./territoryAttributes";
import { territoryStore, useTerritory, type GridSize } from "./territoryStore";
import { useIsMobile } from "../hooks/useIsMobile";
import { compositionLabel, useTerritoryModel } from "./useTerritoryAttributes";
import { NoteBody, useNoteToggle } from "./TownProfileNotes";
import "./territory.css";

/** 手機版最細只到 res8（500 公尺）：res9 全台 39 萬格對手機記憶體與 GPU 太重 */
const MOBILE_MAX_RES = 8;

/** 大類圖示（lucide）：資料的中文大類名 → 圖示；新大類沒有對應時用六角形 */
const GROUP_ICONS: Record<string, LucideIcon> = {
  地形: Mountain, 資源: Trees, 人口: Users, 產業: Factory, 地價: Coins, 生活機能: Store, 交通: TrainFront, 應變: Siren,
  災害: TriangleAlert, 觀光文化: Landmark, 狀態: Gauge,
};

export function TerritoryPanel({ isDark, onClose }: { isDark: boolean; onClose: () => void }) {
  const rail = useRailTheme();
  const { activeKey, opacity, res: gridRes, rankScope, mode, villageTooFar, group, industryView, gridSize } = useTerritory();
  const { isMobile } = useIsMobile();
  const level: TerritoryLevel = levelOf(mode, gridRes);
  const { attrs, list, groups: fileGroups } = useTerritoryModel(true);
  const T = useTerritoryText();
  const lang = territoryLang(useLocale().active);
  const muted = isDark ? COLORS.textMuted : LIGHT.textMuted;
  const dim = isDark ? COLORS.textDim : LIGHT.textDim;

  const groups = useMemo(() => groupsWithData(list, fileGroups), [list, fileGroups]);
  const current = groups.includes(group) ? group : groups[0] ?? group;
  const items = useMemo(() => groupItems(list, current), [list, current]);
  const pickGroup = (g: string) => {
    const first = groupItems(list, g).main[0];
    territoryStore.setGroup(g, first ? first.key : null);
  };

  const label = (a: TerritoryAttribute) => compositionLabel(T, a.key) ?? (isScoreKey(a.key) ? T.scoreLabel(a.key as ScoreKey) : attrShortName(a, lang));

  return (
    <div className={`territory-panel lpc-theme${isDark ? "" : " lpc-theme--light"}`} style={{ display: "flex", flexDirection: "column", minHeight: 0, flex: 1, fontFamily: FONT_CJK }}>
      <PanelHeader title={T.panelTitle} eyebrow={T.panelEyebrow(mode)} onClose={onClose} borderColor={rail.PANEL_BORDER} mutedColor={rail.DIM} textColor={rail.TEXT_STRONG} />
      <div className="layer-sidebar-scroll" style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "10px 14px 12px", display: "flex", flexDirection: "column", gap: SPACING.md }}>
        {/* ── 上段：單位、排名 ── */}
        <ControlRow label={T.unitLabel} color={muted}>
          <ControlSegmented label={T.modeLabel} value={mode} onChange={(v) => territoryStore.setMode(v as typeof mode)}
            options={TERRITORY_MODES.map((m) => ({ value: m, label: m === "grid" ? T.modeGrid : m === "town" ? T.modeTown : T.modeVillage }))} />
        </ControlRow>
        {mode === "grid" && (
          <>
            <ControlRow label={T.gridSizeLabel} color={muted}>
              <select className="lpc-select" aria-label={T.gridSizeLabel} value={String(gridSize)} style={{ width: "100%" }}
                onChange={(e) => territoryStore.setGridSize((e.target.value === "auto" ? "auto" : Number(e.target.value)) as GridSize)}>
                <option value="auto">{T.gridSizeOption("auto")}</option>
                {[...TERRITORY_RESOLUTIONS].map((r) => (
                  <option key={r} value={r} disabled={isMobile && r > MOBILE_MAX_RES}>{T.gridSizeOption(r)}</option>
                ))}
              </select>
            </ControlRow>
            {(gridSize !== "auto" || isMobile) && (
              <div className="lpc-note" style={{ fontSize: FONT_SIZE.xs, color: dim, marginTop: -4, paddingLeft: 40 }}>
                {[gridSize !== "auto" ? T.gridSizeFixedHint : null, isMobile ? T.gridSizeMobileHint : null].filter(Boolean).join("；")}
              </div>
            )}
          </>
        )}
        {mode === "village" && villageTooFar && (
          <div role="status" style={{ fontSize: FONT_SIZE.sm, color: muted, marginTop: -4 }}>{T.modeVillageZoomIn}</div>
        )}
        <ControlRow label={T.rankLabel} color={muted}>
          <ControlSegmented label={T.rankScopeLabel} value={rankScope} onChange={(v) => territoryStore.setRankScope(v as RankScope)}
            options={RANK_SCOPES.filter((s) => scopeAvailable(s, mode)).map((s) => ({ value: s, label: T.scopeName(s) }))} />
        </ControlRow>
        {rankScope === "type" && <div style={{ fontSize: FONT_SIZE.xs, color: dim, marginTop: -4, paddingLeft: 40 }}>{T.rankTypeHint}</div>}

        {attrs.status === "loading" && <div role="status" style={{ fontSize: FONT_SIZE.sm, color: dim }}>{T.loading}</div>}
        {attrs.status === "error" && <div role="alert" style={{ fontSize: FONT_SIZE.sm, color: isDark ? COLORS.statusErr : LIGHT.statusErr }}>{T.loadFailed}</div>}

        {groups.length > 0 && (
          <>
            <Divider color={rail.PANEL_BORDER} />
            {/* ── 中段：大類圖示格 ── */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: SPACING.sm }}>
              <span style={{ fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold, color: muted }}>{T.groupLabel}</span>
              <span style={{ fontSize: FONT_SIZE.xs, color: dim }}>{T.groupHint}</span>
            </div>
            <div className="territory-igrid" data-wide={lang !== "zh-TW"} role="group" aria-label={T.groupLabel}>
              {groups.map((g) => {
                const Icon = GROUP_ICONS[g] ?? Hexagon;
                return (
                  <button key={g} type="button" className="territory-ic" aria-pressed={g === current} onClick={() => pickGroup(g)} title={T.groupDesc(g) || undefined}>
                    <Icon size={18} aria-hidden />
                    <span>{T.groupName(g)}</span>
                  </button>
                );
              })}
            </div>

            {/* ── 下段：選中大類的細項 ── */}
            <div>
              <div style={{ display: "flex", alignItems: "baseline", flexWrap: "wrap", columnGap: SPACING.sm, marginBottom: 4 }}>
                <span style={{ fontSize: FONT_SIZE.base, fontWeight: FONT_WEIGHT.bold, whiteSpace: "nowrap", color: isDark ? COLORS.textStrong : LIGHT.textStrong }}>{T.groupName(current)}</span>
                <span style={{ fontSize: FONT_SIZE.xs, color: dim }}>{T.groupDesc(current)}</span>
              </div>
              <div role="group" aria-label={T.groupName(current)} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                {items.main.map((a) => (
                  <div key={a.key}>
                    <ItemRow attr={a} label={label(a)} on={activeKey === a.key} level={level} rankScope={rankScope} />
                    {/* 產業組成選中時：地圖看「特產／最多的一類」（spec §5.8 分段控制；沒有特產欄的舊資料不出現） */}
                    {a.key === INDUSTRY_TOP_KEY && activeKey === a.key && list.some((x) => x.key === INDUSTRY_SPEC_KEY) && (
                      <div className="territory-seg" style={{ display: "flex", alignItems: "center", gap: SPACING.sm, padding: "4px 0 2px 22px" }}>
                        <span style={{ flexShrink: 0, fontSize: FONT_SIZE.sm, color: muted }}>{T.industryViewLabel}</span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <ControlSegmented label={T.industryViewLabel} value={industryView} onChange={(v) => territoryStore.setIndustryView(v as IndustryView)}
                            options={INDUSTRY_VIEWS.map((v) => ({ value: v, label: T.industryView(v) }))} />
                        </div>
                      </div>
                    )}
                    {items.parts.get(a.key) && (
                      <PartsList parentKey={a.key} parts={items.parts.get(a.key)!} activeKey={activeKey} level={level} rankScope={rankScope} />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
      {/* ── 透明度：釘在面板底部 ── */}
      {activeKey && (
        <div style={{ flexShrink: 0, borderTop: `1px solid ${rail.PANEL_BORDER}`, padding: "8px 14px 10px", display: "flex", alignItems: "center", gap: SPACING.md }}>
          <span style={{ fontSize: FONT_SIZE.sm, color: muted, flexShrink: 0 }}>{T.opacity}</span>
          <Slider value={opacity} min={0.2} max={1} step={0.05} onChange={(v) => territoryStore.setOpacity(v)} ariaLabel={T.opacity} ariaValueText={`${Math.round(opacity * 100)}%`} style={{ flex: 1 }}
            {...(isDark ? {} : { trackColor: LIGHT.sliderTrack, fillColor: LIGHT.sliderFill, thumbColor: LIGHT.sliderThumb, accentColor: LIGHT.accent })} />
          <span style={{ fontSize: FONT_SIZE.sm, color: muted, minWidth: 28, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{Math.round(opacity * 100)}%</span>
        </div>
      )}
    </div>
  );
}

function ControlRow({ label, color, children }: { label: string; color: string; children: ReactNode }) {
  return (
    <div className="territory-seg" style={{ display: "flex", alignItems: "center", gap: SPACING.sm }}>
      <span style={{ width: 34, flexShrink: 0, fontSize: FONT_SIZE.sm, color }}>{label}</span>
      <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
    </div>
  );
}

function Divider({ color }: { color: string }) {
  return <div aria-hidden style={{ height: 1, background: color }} />;
}

/** 細項一列：圓點＋名稱（強度型帶一行說明）＋性質小標＋單位；這一級沒有資料時虛線圓點、灰字，說明由獨立按鈕展開 */
function ItemRow({ attr: a, label, on, level, rankScope, indent = false }: {
  attr: TerritoryAttribute; label: string; on: boolean; level: TerritoryLevel; rankScope: RankScope; indent?: boolean;
}) {
  const T = useTerritoryText();
  const lang = territoryLang(useLocale().active);
  const { mode, gridSize } = useTerritory();
  const nature = natureOf(a);
  const here = availableAtRes(a, level);
  const cov = coverageText(a, T.allExcept, lang);
  // 固定格子大小時，「請放大／縮小」不成立：改說這個大小沒有；有鄉鎮級的屬性再帶「或切到鄉鎮檢視」
  const hint = here ? null : zoomHint(a, level, mode === "grid" && gridSize !== "auto");
  const reasonText = !hint ? null : ({
    zoomIn: T.zoomIn, zoomInOrTown: T.zoomInOrTown, zoomOut: T.zoomOut,
    fixed: T.gridSizeNotAtSize, fixedOrTown: T.gridSizeNotAtSizeOrTown, notAtLevel: T.notAtLevel,
  })[hint];
  const note = useNoteToggle();
  const detail = attrHint(a, level, lang);
  const brief = T.hazardBrief(a.key);
  const extra = <>{cov && <div>{T.coverageOnly(cov)}</div>}{detail && <div>{detail}</div>}</>;
  const unit = nature === "raw" ? displayUnit(a, lang) : "";
  return (
    <div className="territory-item">
      <div className="territory-item-line">
        <button type="button" aria-pressed={on} className="territory-it" data-off={!here}
          onClick={() => territoryStore.setActiveKey(on ? null : a.key)} style={indent ? { paddingLeft: 22 } : undefined}>
          <span className="territory-rd" aria-hidden />
          <span style={{ flex: 1, minWidth: 0 }}>
            {label}
            {nature === "strength" && isScoreKey(a.key) && <span className="territory-sub">{T.scoreBlurb(a.key as ScoreKey, rankScope === "county")}</span>}
            {reasonText && <span className="territory-sub">{reasonText}</span>}
          </span>
          {nature === "composition" && !indent && <span className="territory-tag">{T.compBadge}</span>}
          {a.kind === "village_value" && typeof level === "number" && <span className="territory-tag">{T.villageValue}</span>}
          {isTownValue(a) && level !== "town" && here && <span className="territory-tag">{T.townValue}</span>}
          {unit && <span className="territory-unit">{unit}</span>}
        </button>
        {(brief || detail || cov) && (
          <button type="button" className="territory-btn territory-explain" aria-expanded={note.open}
            aria-label={T.stateExplainAria(label)} aria-controls={note.id} onClick={note.toggle}>
            <Info size={14} aria-hidden />
          </button>
        )}
      </div>
      <NoteBody id={note.id} open={note.open}>
        <div className="territory-item-note">
          {brief && <div>{brief}</div>}
          {brief && (cov || detail) ? <details><summary>{T.stateExplain}</summary>{extra}</details> : extra}
        </div>
      </NoteBody>
    </div>
  );
}

/** 組成細項（產業 19 大類家數、森林／農地／水域面積比）：預設收合，選到其中一項時展開 */
function PartsList({ parentKey, parts, activeKey, level, rankScope }: { parentKey: string; parts: TerritoryAttribute[]; activeKey: string | null; level: TerritoryLevel; rankScope: RankScope }) {
  const T = useTerritoryText();
  const lang = territoryLang(useLocale().active);
  const hasActive = parts.some((a) => a.key === activeKey);
  const [open, setOpen] = useState(hasActive);
  const shown = open || hasActive;
  return (
    <div>
      <button type="button" className="territory-btn" aria-expanded={shown} onClick={() => setOpen((v) => !v)}
        style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 0 3px 22px", border: "none", background: "transparent", color: "var(--lpc-muted)", cursor: "pointer", fontFamily: FONT_CJK, fontSize: FONT_SIZE.sm }}>
        <ChevronRight size={10} style={{ transform: shown ? "rotate(90deg)" : undefined, transition: "transform 0.15s" }} aria-hidden />
        {isStateMain(parentKey) ? T.stateParts(parts.length) : T.compParts(parts.length)}
      </button>
      {shown && parts.map((a) => (
        <ItemRow key={a.key} attr={a} label={attrShortName(a, lang)} on={activeKey === a.key} level={level} rankScope={rankScope} indent />
      ))}
    </div>
  );
}
