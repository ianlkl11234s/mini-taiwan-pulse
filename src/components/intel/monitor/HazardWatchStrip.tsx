/**
 * 災防觀測 HAZARD WATCH —— 與 LiveWall 風格一致但獨立的並排區塊
 *
 * 放兩個與災防直接相關的 24h 直播：
 *   - 台灣地震監視 KyT4qSK8lJo（地震速報 / 強震即時警報）
 *   - 台灣颱風論壇 ADZTiqEGT8g（天氣即時監測 + 颱風；氣溫/雨量/風力/雷達多面板 dashboard）
 *
 * 不走 collector — 直接寫死 video_id（這兩個都是長年穩定、官方公開 embed）。
 * 樣式 1:1 對齊 LiveWall 的 16:9 容器 + LIVE badge + 邊框。
 *
 * 2026-07-26：用戶指定更新颱風論壇格 video_id（上一支 LzOTY4mZG00 已下播，畫面顯示
 * 「無法播放這部直播影片的錄影存檔」）。新 ID 已用 oembed + embed 實測確認可嵌入播放，
 * 頻道仍是同一個「台灣颱風論壇」(@twtybbs2009)，內容為多面板天氣監測 dashboard（無特定
 * 颱風命名/事件字樣）研判屬 24hr 常設直播，非單場會下播的直播 —— 暫不需接 resolver。
 */

import { memo, useRef } from "react";
import { COLORS, FONT_CJK, FONT_DATA } from "../intelTokens";
import { RADIUS, FONT_SIZE } from "../../../styles/designTokens";
import { useInView } from "../../../hooks/useInView";
import { useMonitorV2 } from "./monitorStyle";
import { fs } from "./monitorFont";
import { useLocale } from "../../../state/localeStore";
import type { MessageKey } from "../../../i18n/keys";

interface HazardCh {
  videoId: string;
  nameKey: MessageKey;
  en: string;
  hintKey: MessageKey;
}

const HAZARD_CHANNELS: HazardCh[] = [
  {
    videoId: "KyT4qSK8lJo",
    nameKey: "monitor.hazard.stripEqName",
    en: "EQ MONITOR",
    hintKey: "monitor.hazard.stripEqHint",
  },
  {
    videoId: "ADZTiqEGT8g",
    nameKey: "monitor.hazard.stripWxName",
    en: "WEATHER LIVE",
    hintKey: "monitor.hazard.stripWxHint",
  },
];

function embedSrc(videoId: string): string {
  return `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&playsinline=1`;
}

function HazardSlot({ ch }: { ch: HazardCh }) {
  // IntersectionObserver gate：iframe 只在首次進入視窗才掛
  const slotRef = useRef<HTMLDivElement>(null);
  const visible = useInView(slotRef);
  const v2 = useMonitorV2();
  const { t } = useLocale();
  return (
    <div
      ref={slotRef}
      style={{
        position: "relative", borderRadius: RADIUS.xl, overflow: "visible",
        aspectRatio: "16 / 9", background: "#000",
        border: "1px solid rgba(255,152,0,0.45)",
      }}
    >
      <div style={{ position: "absolute", inset: 0, borderRadius: RADIUS.xl, overflow: "hidden" }}>
        {visible ? (
        <iframe
          title={t(ch.nameKey)}
          src={embedSrc(ch.videoId)}
          style={{
            position: "absolute", inset: 0, width: "100%", height: "100%",
            border: "none", display: "block",
          }}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          loading="lazy"
        />
        ) : (
          <div
            style={{
              position: "absolute", inset: 0, display: "flex",
              alignItems: "center", justifyContent: "center",
              fontFamily: FONT_DATA, fontSize: fs(v2, FONT_SIZE.xs), letterSpacing: "1.5px",
              color: COLORS.textFaint, background: "#000",
            }}
          >
            {v2 ? t("monitor.hazard.standby") : "STANDBY"}
          </div>
        )}

        <div className="monitor-video-label"
          style={{
            position: "absolute", top: 0, left: 0, right: 0,
            display: "flex", alignItems: "center", gap: 6,
            padding: "7px 8px", pointerEvents: "none",
            background: "linear-gradient(180deg, rgba(0,0,0,0.7), transparent)",
          }}
        >
          <span
            style={{
              display: "inline-flex", alignItems: "center", gap: 4,
              padding: "1px 6px", borderRadius: RADIUS.md,
              background: "rgba(255,152,0,0.95)",
            }}
          >
            <span
              style={{
                width: 5, height: 5, borderRadius: RADIUS.full, background: "#fff",
                animation: "intelRing 1.6s ease-in-out infinite",
              }}
            />
            <span
              style={{
                fontFamily: FONT_DATA, fontSize: fs(v2, 8.5), fontWeight: 700,
                color: "#04121f", letterSpacing: "0.5px",
              }}
            >
              {v2 ? t("monitor.hazard.live") : "LIVE"}
            </span>
          </span>
          <span
            style={{
              fontFamily: FONT_CJK, fontSize: fs(v2, FONT_SIZE.base), fontWeight: 700, color: "#fff",
              textShadow: "0 1px 4px rgba(0,0,0,0.8)",
            }}
          >
            {t(ch.nameKey)}
          </span>
          {!v2 && (
            <span
              style={{
                fontFamily: FONT_DATA, fontSize: fs(v2, 8.5), color: COLORS.textDefault,
                letterSpacing: "0.5px",
                textShadow: "0 1px 3px rgba(0,0,0,0.9)",
              }}
            >
              {ch.en}
            </span>
          )}
        </div>
      </div>

      <div className="monitor-video-tools"
        style={{
          position: "absolute", bottom: 7, left: 8, right: 8,
          display: "flex", alignItems: "center", gap: 8, zIndex: 20,
          pointerEvents: "none",
        }}
      >
        <span
          style={{
            display: "inline-flex", alignItems: "center", gap: 5,
            padding: "3px 9px", borderRadius: RADIUS.lg,
            background: "rgba(0,0,0,0.72)",
            border: `1px solid ${COLORS.borderMid}`,
            fontFamily: FONT_CJK, fontSize: fs(v2, FONT_SIZE.sm),
            color: COLORS.textDefault,
            backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)",
          }}
        >
          {t(ch.hintKey)}
        </span>
        <span style={{ flex: 1 }} />
        <span
          style={{
            fontFamily: FONT_DATA, fontSize: fs(v2, FONT_SIZE.xs), color: COLORS.textMuted,
            textShadow: "0 1px 3px rgba(0,0,0,0.9)",
          }}
        >
          {t("monitor.hazard.unmute")}
        </span>
      </div>
    </div>
  );
}

export const HazardWatchStrip = memo(function HazardWatchStrip() {
  const v2 = useMonitorV2();
  const { t } = useLocale();
  return (
    <div
      style={{
        gridColumn: "1 / -1",
        ...(v2 ? {} : {
          borderRadius: RADIUS.xl,
          border: `1px solid ${COLORS.panelBorder}`,
          background: "rgba(255,152,0,0.04)",
          padding: 13,
        }),
        display: "flex", flexDirection: "column",
      }}
    >
      {!v2 && <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 11 }}>
        <span style={{ width: 3, height: 12, borderRadius: RADIUS.sm, background: COLORS.statusWarn }} />
        <span
          style={{
            fontFamily: FONT_DATA, fontSize: fs(v2, FONT_SIZE.sm), letterSpacing: "1.5px",
            color: COLORS.textDefault,
          }}
        >
          {t("monitor.hazard.stripTitle")}
        </span>
        <div style={{ flex: 1 }} />
        <span style={{ fontFamily: FONT_CJK, fontSize: fs(v2, FONT_SIZE.xs), color: COLORS.textFaint }}>
          {t("monitor.hazard.stripSub")}
        </span>
      </div>}

      <div className="monitor-streams"
        style={{
          display: "grid", gridTemplateColumns: v2 ? "repeat(2, minmax(0, 1fr))" : "1fr 1fr", gap: 10,
        }}
      >
        {HAZARD_CHANNELS.map((ch) => (
          <HazardSlot key={ch.videoId} ch={ch} />
        ))}
      </div>
    </div>
  );
});
