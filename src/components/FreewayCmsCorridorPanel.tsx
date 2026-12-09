/**
 * 國道看板沿線走廊（FWY-5 丙案，站主 2026-12-03 試做）：左側停靠面板（design-system §5.1）。
 * 選一條路線＋方向，依行車順序列出沿線每塊看板當下的文字（每列一塊小 LED＋里程）。
 * - 點清單項目：飛到並選取那塊看板（App 接 freewayCmsCorridorStore.pick）。
 * - 地圖點選看板：清單切到那塊看板的路線方向並捲到那一塊（selectedId 由 App 依目前 popup 傳入）。
 * - 時間跟著長期時間條（或同開時帶頭的圖層）；參與左側面板互斥（§5.26）。
 */
import { useEffect, useMemo, useRef } from "react";
import { BORDER, COLORS, CONTROL, ELEVATION, FONT_CJK, FONT_DATA, FONT_SIZE, LAYOUT, LIGHT, RADIUS, SPACING, SURFACE, Z_INDEX } from "../styles/designTokens";
import { bottomAboveLongTermBar } from "./longTermBar/longTermBarLayout";
import { PanelHeader } from "./sidebar/PanelHeader";
import { useLocale } from "../state/localeStore";
import { freewayCmsCorridorStore, readyFreewayCmsDay, useFreewayCmsCorridor, useFreewayCmsSnapshot } from "../data/freewayCmsReplayStore";
import { useFreewayCmsSlot } from "../data/freewayCmsLongTerm";
import { cmsCell, cmsCorridorGroups } from "../data/freewayCmsReplayTypes";
import { CmsLedBoard } from "./featureInfo/freewayCmsLed";
import { cmsDirText, cmsEmptyLabel, cmsHm } from "./featureInfo/freewayCmsReplayPanels";

const PANEL_WIDTH = 322;

export function FreewayCmsCorridorPanel({ visible, selectedId, isDarkTheme }: { visible: boolean; selectedId: string | null; isDarkTheme: boolean }) {
  const { t } = useLocale();
  const corridor = useFreewayCmsCorridor();
  const snap = useFreewayCmsSnapshot();
  const day = readyFreewayCmsDay(snap);
  const slot = useFreewayCmsSlot(day);
  const groups = useMemo(() => (day ? cmsCorridorGroups(day.file.boards) : []), [day]);
  const group = groups.find((g) => g.id === corridor.group) ?? groups[0] ?? null;
  const listRef = useRef<HTMLDivElement | null>(null);
  const open = visible && corridor.open;

  // 地圖點選別條路的看板：切到那條路線方向。每塊被選的看板只同步一次，
  // 使用者之後改下拉選單不能被「還選著原看板」的同步蓋回去。
  const syncedIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!open || !selectedId) { syncedIdRef.current = null; return; }
    if (!day || syncedIdRef.current === selectedId) return;
    const b = day.boardIndex.get(selectedId);
    if (b === undefined) return;
    syncedIdRef.current = selectedId;
    const g = groups.find((x) => x.boards.includes(b));
    if (g && g.id !== group?.id) freewayCmsCorridorStore.setGroup(g.id);
  }, [open, day, selectedId, groups, group?.id]);
  // 捲到選取的那一塊
  useEffect(() => {
    if (!open || !selectedId) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-board="${CSS.escape(selectedId)}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [open, selectedId, group?.id]);

  if (!open) return null;

  const strong = isDarkTheme ? COLORS.textStrong : LIGHT.textStrong;
  const text = isDarkTheme ? COLORS.textDefault : LIGHT.textDefault;
  const muted = isDarkTheme ? COLORS.textMuted : LIGHT.textMuted;
  const dim = isDarkTheme ? COLORS.textDim : LIGHT.textDim;
  const border = isDarkTheme ? BORDER.panel : LIGHT.border;
  const groupLabel = (g: { road: string; dir: string; boards: number[] }) => t("popup.freewayCms.corridorPanel.groupOption", { road: g.road, dir: cmsDirText(g.dir, t), n: g.boards.length });

  return (
    <div role="region" aria-label={t("popup.freewayCms.corridorPanel.title")} style={{
      position: "fixed", left: 64, top: LAYOUT.leftDockTop, bottom: bottomAboveLongTermBar(130), width: PANEL_WIDTH, maxWidth: "calc(100vw - 72px)",
      background: isDarkTheme ? SURFACE.strong : LIGHT.surfacePanel, border: `1px solid ${border}`, borderRadius: RADIUS.xl,
      boxShadow: isDarkTheme ? ELEVATION.lg : LIGHT.elevationLg, zIndex: Z_INDEX.floatingPanel,
      display: "flex", flexDirection: "column", overflow: "hidden", fontFamily: FONT_CJK, color: text,
      backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)",
    }}>
      <PanelHeader eyebrow={t("popup.freewayCms.corridorPanel.eyebrow")} title={t("popup.freewayCms.corridorPanel.title")} onClose={() => freewayCmsCorridorStore.close()}
        borderColor={border} mutedColor={muted} textColor={strong} />
      <div style={{ padding: `${SPACING.md}px 14px`, borderBottom: `1px solid ${border}`, display: "flex", flexDirection: "column", gap: SPACING.xs, flexShrink: 0 }}>
        <label style={{ display: "flex", alignItems: "center", gap: SPACING.sm, fontSize: FONT_SIZE.sm, color: muted }}>
          {t("popup.freewayCms.corridorPanel.route")}
          <select value={group?.id ?? ""} disabled={!group} onChange={(e) => freewayCmsCorridorStore.setGroup(e.target.value)} style={{
            flex: 1, minWidth: 0, font: "inherit", fontFamily: FONT_CJK, fontSize: FONT_SIZE.base, color: text, padding: "3px 6px",
            background: isDarkTheme ? CONTROL.bg : LIGHT.controlBg, border: `1px solid ${isDarkTheme ? CONTROL.border : LIGHT.controlBorder}`, borderRadius: RADIUS.md,
          }}>
            {groups.map((g) => <option key={g.id} value={g.id} style={{ background: isDarkTheme ? CONTROL.optionBg : LIGHT.surfaceSolid }}>{groupLabel(g)}</option>)}
          </select>
        </label>
        {day && <div style={{ fontSize: FONT_SIZE.sm, color: dim }}>
          <span style={{ fontFamily: FONT_DATA, fontVariantNumeric: "tabular-nums", color: strong }}>{`${day.date.slice(5).replace("-", "/")} ${cmsHm(slot)}`}</span>
          {"　"}{group?.dirUnknown ? t("popup.freewayCms.corridorPanel.dirUnknownOrder") : t("popup.freewayCms.corridorPanel.order")}
        </div>}
      </div>
      <div ref={listRef} className="layer-sidebar-scroll" style={{ flex: 1, overflowY: "auto", padding: `${SPACING.sm}px ${SPACING.sm}px ${SPACING.md}px` }}>
        {!day && <div style={{ fontSize: FONT_SIZE.base, color: dim, padding: "10px 6px" }}>
          {snap.status.state === "error" ? t("popup.freewayCms.corridorPanel.loadFailed") : snap.status.state === "noData" ? t("popup.freewayCms.corridorPanel.noData") : t("popup.freewayCms.corridorPanel.loading")}
        </div>}
        {day && group?.boards.map((b) => {
          const board = day.file.boards[b]!;
          const cell = cmsCell(day, b, slot);
          const active = board.id === selectedId;
          return (
            <button key={board.id} type="button" data-board={board.id} onClick={() => freewayCmsCorridorStore.pick(board.id)}
              title={[board.sec_start, board.sec_end].filter(Boolean).join(" → ")}
              style={{
                width: "100%", display: "grid", gridTemplateColumns: "64px minmax(0, 1fr)", gap: SPACING.sm, alignItems: "center",
                padding: "5px 6px", marginBottom: 2, textAlign: "left", cursor: "pointer", font: "inherit", fontFamily: FONT_CJK,
                borderRadius: RADIUS.lg, color: text,
                border: `1px solid ${active ? (isDarkTheme ? BORDER.accent : LIGHT.accent) : "transparent"}`,
                background: active ? (isDarkTheme ? COLORS.accentFaint : LIGHT.accentFaint) : "transparent",
              }}>
              <span style={{ display: "flex", flexDirection: "column", gap: 1, minWidth: 0 }}>
                <span style={{ fontFamily: FONT_DATA, fontVariantNumeric: "tabular-nums", fontSize: FONT_SIZE.base, color: active ? strong : text }}>{board.mile}</span>
                <span style={{ fontSize: FONT_SIZE.xs, color: dim, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{board.sec_end ?? ""}</span>
              </span>
              <CmsLedBoard cell={cell} size="sm" emptyLabel={cmsEmptyLabel(cell, t)} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
