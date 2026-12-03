/**
 * 國道看板文字回放（FWY-5）：擬真 LED 看板（popup 大、沿線走廊小）。
 * 深色底＋點陣感，依類別上色；文字原樣、保留空白，每行 16 個半形寬（8 個中文字），超過就多一行。
 * 等寬靠「一個半形一格」的固定寬格子排出來（FONT_CJK，不用等寬字型包中文）。
 * 看板是實物示意，淡色底圖也維持深色（資料／特效色，design-system §3.16）。
 */
import { CMS_KIND_COLORS, CMS_LED, CMS_LED_COLUMNS, cmsCharWidth, cmsLedLines, type CmsCell } from "../../data/freewayCmsReplayTypes";
import { COLORS, FONT_CJK, FONT_SIZE, FONT_WEIGHT, RADIUS } from "../../styles/designTokens";

const SIZES = {
  lg: { font: FONT_SIZE.xl, cell: 9, pad: 8, frame: 4, glow: 5, mask: true },
  // 小看板字只有 14px，點陣遮罩會把筆畫切碎，只留微光
  sm: { font: FONT_SIZE.md, cell: 6, pad: 4, frame: 2, glow: 2, mask: false },
} as const;

/** 沒有文字時板面上的說明（空白、故障、沒有快照） */
export function CmsLedBoard({ cell, size, emptyLabel }: { cell: CmsCell; size: "lg" | "sm"; emptyLabel: string }) {
  const z = SIZES[size];
  const lines = cell.text != null ? cmsLedLines(cell.text) : [];
  const color = CMS_KIND_COLORS[cell.kind];
  return (
    <div style={{
      position: "relative", boxSizing: "border-box", width: "100%",
      background: CMS_LED.bg, border: `${z.frame}px solid ${CMS_LED.frame}`, borderRadius: RADIUS.md,
      padding: `${z.pad}px ${z.pad}px`, display: "flex", flexDirection: "column", alignItems: "center", gap: 1,
      minHeight: z.font * 1.25 + z.pad * 2,
    }}>
      {lines.length === 0
        ? <div style={{ fontFamily: FONT_CJK, fontSize: size === "lg" ? FONT_SIZE.base : FONT_SIZE.sm, color: COLORS.textDim, alignSelf: "stretch", textAlign: "center", lineHeight: 1.3 }}>{emptyLabel}</div>
        : lines.map((line, i) => (
          <div key={i} aria-hidden style={{ display: "flex", width: CMS_LED_COLUMNS * z.cell, height: Math.round(z.font * 1.2) }}>
            {Array.from(line).map((ch, j) => (
              <span key={j} style={{
                width: cmsCharWidth(ch) * z.cell, flexShrink: 0, textAlign: "center", whiteSpace: "pre",
                fontFamily: FONT_CJK, fontSize: z.font, fontWeight: FONT_WEIGHT.bold, lineHeight: 1.2,
                color, textShadow: `0 0 ${z.glow}px ${color}`,
              }}>{ch}</span>
            ))}
          </div>
        ))}
      {lines.length > 0 && <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{cell.text}</span>}
      {z.mask && <div aria-hidden style={{ position: "absolute", inset: 0, background: CMS_LED.dotMask, backgroundSize: "3px 3px", pointerEvents: "none", borderRadius: RADIUS.sm }} />}
    </div>
  );
}
