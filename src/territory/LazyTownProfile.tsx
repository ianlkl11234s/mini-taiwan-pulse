/**
 * 鄉鎮檔案的外殼：程式檔下載完之前先畫同位置、同大小的面板（載入中／連線慢／失敗可重試），不留空白。
 * 本檔在首屏，只能引用輕量模組，不可引用 TownProfile 的值。
 */
import { useEffect, useSyncExternalStore, type ComponentProps } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft } from "lucide-react";
import { DARK_FEATURE, LIGHT_FEATURE } from "../components/featureInfo/featureTheme";
import { BORDER, COLORS, ELEVATION, FONT_CJK, FONT_SIZE, FONT_WEIGHT, LIGHT, RADIUS, SPACING, SURFACE } from "../styles/designTokens";
import type { default as TownProfileMapType, TownProfilePanel as TownProfilePanelType } from "./TownProfile";
import { townProfileChunk } from "./townProfileChunk";
import { LEFT_DOCK_X, PROFILE_WIDTH, dockTop, leftHeight } from "./townProfileDock";
import { territoryStore, useTerritory } from "./territoryStore";
import { useTerritoryText } from "./territoryText";
import "./territory.css";

const useChunk = () => useSyncExternalStore(townProfileChunk.subscribe, townProfileChunk.getState, townProfileChunk.getState);

/** 地方輪廓打開就先下載鄉鎮檔案的程式檔（不擋畫面；失敗時按「看完整介紹」會再試） */
export function useTownProfilePreload(): void {
  const { open, profileCode } = useTerritory();
  const label = useTerritoryText().profileLoadingLabel;
  useEffect(() => { if (open || profileCode) townProfileChunk.load(label); }, [open, profileCode, label]);
}

export function TownProfilePanel(props: ComponentProps<typeof TownProfilePanelType>) {
  const chunk = useChunk();
  if (chunk.status === "ready") return <chunk.mod.TownProfilePanel {...props} />;
  return <PanelPending {...props} status={chunk.status === "error" ? "error" : chunk.status === "loading" && chunk.slow ? "slow" : "loading"} />;
}

export function TownProfileMap(props: ComponentProps<typeof TownProfileMapType>) {
  const chunk = useChunk();
  return chunk.status === "ready" ? <chunk.mod.default {...props} /> : null;
}

function PanelPending({ isDark, variant, status }: ComponentProps<typeof TownProfilePanelType> & { status: "loading" | "slow" | "error" }) {
  const T = useTerritoryText();
  const palette = isDark ? DARK_FEATURE : LIGHT_FEATURE;
  const accent = isDark ? COLORS.accent : LIGHT.accent;
  const desktop = variant === "desktop";
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented) { e.preventDefault(); territoryStore.closeProfile(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const reload = <button type="button" data-tp="chunk-reload" className="territory-btn tp-layer" onClick={() => window.location.reload()}>{T.profileReload}</button>;
  const content = (
    <section
      className={`territory-profile tp-${variant}${isDark ? "" : " tp-light"}`} aria-label={T.profileAria} aria-busy={status !== "error"} data-tp="chunk-pending"
      style={{
        ...(desktop
          ? { position: "fixed", left: LEFT_DOCK_X, top: dockTop(window.innerWidth), width: PROFILE_WIDTH, height: leftHeight(dockTop(window.innerWidth)), zIndex: "var(--z-floating-panel)" as unknown as number, pointerEvents: "auto" }
          : { position: "relative", width: "100%", minHeight: 0 }),
        display: "flex", flexDirection: "column", fontFamily: FONT_CJK, color: palette.textDefault,
        background: isDark ? SURFACE.strong : LIGHT.surfacePanel, border: `1px solid ${isDark ? BORDER.panel : LIGHT.border}`, borderRadius: RADIUS.xl,
        boxShadow: desktop ? (isDark ? ELEVATION.lg : LIGHT.elevationLg) : undefined,
        backdropFilter: desktop ? "blur(12px)" : undefined,
      }}
    >
      <header style={{ padding: "10px 16px 10px", borderBottom: `1px solid ${palette.border}`, flexShrink: 0 }}>
        <div className="tp-headrow">
          <button type="button" data-tp="back" className="territory-btn tp-back" aria-label={T.profileClose} title={`${T.profileClose}（Esc）`} onClick={() => territoryStore.closeProfile()} style={{ color: accent }}>
            <ArrowLeft size={14} aria-hidden />{T.profileClose}
          </button>
          <span style={{ fontSize: FONT_SIZE.sm, letterSpacing: 1, color: palette.textDim }}>{T.profileEyebrow}</span>
        </div>
        <h2 className="tp-title" style={{ margin: "4px 0 0", fontSize: FONT_SIZE.xl, fontWeight: FONT_WEIGHT.bold, color: accent }}>{status === "error" ? T.profileAria : T.profileLoading}</h2>
      </header>
      <div className="layer-sidebar-scroll tp-body">
        {status === "error" ? (
          <div role="alert" style={{ fontSize: FONT_SIZE.md, color: isDark ? COLORS.statusErr : LIGHT.statusErr, display: "flex", flexWrap: "wrap", gap: SPACING.md, alignItems: "center" }}>
            {T.profileLoadFailed}
            <button type="button" data-tp="chunk-retry" className="territory-btn tp-layer" onClick={() => townProfileChunk.load(T.profileLoadingLabel)}>{T.profileRetry}</button>
            {reload}
          </div>
        ) : (
          <div role="status" style={{ fontSize: FONT_SIZE.md, color: palette.textDim, display: "flex", flexWrap: "wrap", gap: SPACING.md, alignItems: "center" }}>
            {status === "slow" ? <>{T.profileSlow}{reload}</> : T.profileLoading}
          </div>
        )}
      </div>
    </section>
  );
  return desktop ? createPortal(content, document.body) : content;
}
