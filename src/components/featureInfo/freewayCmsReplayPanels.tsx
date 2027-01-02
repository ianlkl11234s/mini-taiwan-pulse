/**
 * 國道看板文字回放（FWY-5）說明框（站主 2026-12-03「一＋三」）：
 * 上面擬真 LED 看板（當下那一則），下面「前後一小時換過的文字」（目前那則高亮、限高可捲），
 * 再下面路線、方向、路段、里程、類別（附原始代碼）；抽樣說明只留一行；「沿線看板」按鈕開走廊面板。
 * 時間跟著長期時間條（或同開時帶頭的圖層）；缺值四種各自說明，不當成某一類。
 */
import { useEffect, useRef } from "react";
import { useLocale, type LocaleSnapshot } from "../../state/localeStore";
import { useIsMobile } from "../../hooks/useIsMobile";
import { readyFreewayCmsDay, freewayCmsCorridorStore, useFreewayCmsSnapshot } from "../../data/freewayCmsReplayStore";
import { useFreewayCmsSlot } from "../../data/freewayCmsLongTerm";
import {
  CMS_KIND_COLORS, FREEWAY_CMS_SLOT_MINUTES, cmsCell, cmsCorridorId, cmsHistory,
  type CmsCell, type CmsKindName,
} from "../../data/freewayCmsReplayTypes";
import { Row, Title } from "./shared";
import { useFeatureTheme } from "./featureTheme";
import { CmsLedBoard } from "./freewayCmsLed";
import { COLORS, CONTROL, FONT_CJK, FONT_DATA, FONT_SIZE, LIGHT, RADIUS, SPACING } from "../../styles/designTokens";

/** i18n key 寫成字面值（localeParity 靠字面值判斷 key 有沒有人用） */
export const CMS_KIND_KEYS = {
  event: "legend.freewayCms.kind.event", travelTime: "legend.freewayCms.kind.travelTime", notice: "legend.freewayCms.kind.notice",
  other: "legend.freewayCms.kind.other", blank: "legend.freewayCms.kind.blank", abnormal: "legend.freewayCms.kind.abnormal",
  absent: "legend.freewayCms.kind.absent", noSnapshot: "legend.freewayCms.kind.noSnapshot",
} as const satisfies Record<CmsKindName, string>;
const DIR_KEYS = {
  N: "popup.freewayCms.dir.N", S: "popup.freewayCms.dir.S", E: "popup.freewayCms.dir.E", W: "popup.freewayCms.dir.W",
} as const;

export function cmsDirText(dir: string, t: LocaleSnapshot["t"]): string {
  return dir in DIR_KEYS ? t(DIR_KEYS[dir as keyof typeof DIR_KEYS]) : t("popup.freewayCms.dir.unknown");
}
export const cmsHm = (slot: number) => {
  const m = slot * FREEWAY_CMS_SLOT_MINUTES;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
/** 板面上沒有文字時的說明 */
export function cmsEmptyLabel(cell: CmsCell, t: LocaleSnapshot["t"]): string {
  if (cell.kind === "abnormal") return cell.status ? t("popup.freewayCms.led.abnormalCode", { code: cell.status }) : t("popup.freewayCms.led.abnormal");
  if (cell.kind === "absent") return t("popup.freewayCms.led.absent");
  if (cell.kind === "noSnapshot") return t("popup.freewayCms.led.noSnapshot");
  return t("popup.freewayCms.led.blank");
}
/** 清單用的一行文字：連續空白收成一個；沒有文字寫狀態 */
function compactText(cell: CmsCell, t: LocaleSnapshot["t"]): string {
  const s = cell.text?.replace(/\s+/g, " ").trim();
  return s ? s : t(CMS_KIND_KEYS[cell.kind]);
}

export function FreewayCmsReplayPanel({ props }: { props: Record<string, unknown> }) {
  const theme = useFeatureTheme();
  const { t } = useLocale();
  const { isMobile } = useIsMobile();
  const snap = useFreewayCmsSnapshot();
  const day = readyFreewayCmsDay(snap);
  const slot = useFreewayCmsSlot(day);
  const id = typeof props.id === "string" ? props.id : "";
  const b = day?.boardIndex.get(id);
  const board = day && b !== undefined ? day.file.boards[b]! : null;
  const cell = day && b !== undefined ? cmsCell(day, b, slot) : null;
  const history = day && b !== undefined ? cmsHistory(day, b, slot) : [];
  const listRef = useRef<HTMLDivElement | null>(null);
  const curRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const list = listRef.current, cur = curRef.current;
    if (list && cur) list.scrollTop = cur.offsetTop - list.clientHeight / 2 + cur.clientHeight / 2;
  }, [id, slot]);

  const road = board?.road ?? (typeof props.road === "string" ? props.road : "");
  const dir = board?.dir ?? (typeof props.dir === "string" ? props.dir : "");
  const mile = board?.mile ?? (typeof props.mile === "string" ? props.mile : "");
  const src = day?.file.slot_src[slot];
  const isDark = theme.textStrong === COLORS.textStrong;
  const accent = isDark ? COLORS.accent : LIGHT.accent;
  const typeText = cell
    ? cell.type != null ? t("popup.freewayCms.typeWithCode", { name: t(CMS_KIND_KEYS[cell.kind]), code: cell.type })
      : t(CMS_KIND_KEYS[cell.kind])
    : "";

  return <div style={{ fontFamily: FONT_CJK }}>
    <Title color={cell ? CMS_KIND_COLORS[cell.kind] : CMS_KIND_COLORS.noSnapshot}>{`${road} ${cmsDirText(dir, t)} ${mile}`.trim()}</Title>
    {!day && <Row label={t("popup.freewayCms.time")} value={snap.status.state === "loading" ? t("popup.freewayCms.loading") : t("popup.freewayCms.noDay")} />}
    {day && !cell && <Row label={t("popup.freewayCms.time")} value={t("popup.freewayCms.notInDay")} />}
    {day && cell && <>
      <div style={{ margin: `${SPACING.xs}px 0 ${SPACING.sm}px` }}>
        <CmsLedBoard cell={cell} size="lg" emptyLabel={cmsEmptyLabel(cell, t)} />
      </div>
      <div style={{ fontSize: FONT_SIZE.sm, color: theme.textMuted, marginBottom: 2 }}>{t("popup.freewayCms.historyTitle")}</div>
      <div ref={listRef} style={{ maxHeight: 112, overflowY: "auto", position: "relative", marginBottom: SPACING.sm }}>
        {history.map((h) => (
          <div key={h.slot} ref={h.current ? curRef : undefined} style={{
            display: "flex", gap: SPACING.sm, padding: "2px 4px", borderRadius: RADIUS.sm, fontSize: FONT_SIZE.base, lineHeight: 1.35,
            background: h.current ? (isDark ? COLORS.accentFaint : LIGHT.accentFaint) : "transparent",
            borderLeft: `2px solid ${h.current ? accent : "transparent"}`,
          }}>
            <span style={{ fontFamily: FONT_DATA, fontVariantNumeric: "tabular-nums", color: theme.textMuted, flexShrink: 0 }}>{cmsHm(h.slot)}</span>
            <span style={{ color: h.cell.text?.trim() ? (h.current ? theme.textStrong : theme.textDefault) : theme.textDim, minWidth: 0 }}>
              <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: RADIUS.full, marginRight: 4, verticalAlign: "middle", background: CMS_KIND_COLORS[h.cell.kind] }} />
              {compactText(h.cell, t)}
            </span>
          </div>
        ))}
      </div>
      <Row label={t("popup.freewayCms.time")} value={`${day.date.slice(5).replace("-", "/")} ${cmsHm(slot)}${src ? t("popup.freewayCms.snapshotAt", { hm: `${src.slice(0, 2)}:${src.slice(2)}` }) : ""}`} mono />
    </>}
    <Row label={t("popup.freewayCms.road")} value={road} />
    <Row label={t("popup.freewayCms.direction")} value={dir ? cmsDirText(dir, t) : ""} />
    {board && <Row label={t("popup.freewayCms.section")} value={[board.sec_start, board.sec_end].filter(Boolean).join(" → ")} />}
    <Row label={t("popup.freewayCms.mile")} value={mile} mono />
    {cell && <Row label={t("popup.freewayCms.type")} value={typeText} color={CMS_KIND_COLORS[cell.kind]} />}
    <div style={{ fontSize: FONT_SIZE.sm, color: theme.textDim, marginTop: SPACING.xs, lineHeight: 1.4 }}>{t("popup.freewayCms.sampleNote")}</div>
    {/* 走廊面板只掛在桌機版面 */}
    {board && !isMobile && (
      <button type="button" onClick={() => freewayCmsCorridorStore.open(cmsCorridorId(board.road, board.dir))} style={{
        marginTop: SPACING.sm, font: "inherit", fontFamily: FONT_CJK, fontSize: FONT_SIZE.base, cursor: "pointer",
        color: accent, background: isDark ? CONTROL.bg : LIGHT.controlBg,
        border: `1px solid ${isDark ? CONTROL.border : LIGHT.controlBorder}`, borderRadius: RADIUS.md, padding: "3px 10px",
      }}>{t("popup.freewayCms.corridor")}</button>
    )}
  </div>;
}
