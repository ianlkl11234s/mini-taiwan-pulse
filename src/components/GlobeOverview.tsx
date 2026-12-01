import type { Map as MapboxMap } from "mapbox-gl";
import { useGlobeOverview } from "../hooks/useGlobeOverview";
import { GLOBE_TIER_FILL_OPACITY, GLOBE_TIER_MIN } from "../map/globeOverviewModel";
import { useLocale } from "../state/localeStore";
import { COLORS, LIGHT } from "../styles/designTokens";
import "./globeOverview.css";

/** 圖例四級的文字：1–19／20–59／60–199／200+ */
const TIER_LABELS = GLOBE_TIER_MIN.map((min, i) => {
  const next = GLOBE_TIER_MIN[i + 1];
  return next === undefined ? `${min}+` : `${min}–${next - 1}`;
});

/**
 * 地球總覽（design-system §5.47，第一階段）：縮放 < 3 時國土依圖層數上色＋國碼標籤，上方中央一條「N 國有資料」說明列。
 * 狀態都在 `useGlobeOverview`（縮放不讓 App 重繪）；App 只決定 `enabled`（拍攝模式、並排比較時 false）。
 * `showBar=false`（手機）只畫地圖上的上色與標籤。
 */
export function GlobeOverview({
  map,
  enabled,
  isPrivateView,
  isDarkTheme,
  showBar,
}: {
  map: MapboxMap | null;
  enabled: boolean;
  isPrivateView: () => boolean;
  isDarkTheme: boolean;
  showBar: boolean;
}) {
  const { t } = useLocale();
  const { shown, countries } = useGlobeOverview({ map, enabled, isPrivateView, isDark: isDarkTheme });
  if (!map || !showBar || countries.length === 0) return null;
  const accent = isDarkTheme ? COLORS.accent : LIGHT.accent;
  return (
    <div
      className={`globe-ov-bar${shown ? " is-visible" : ""}${isDarkTheme ? "" : " globe-ov-bar--light"}`}
      style={{ top: "calc(60px + var(--top-bar-shift, 0px))" }}
      role="status"
      aria-hidden={!shown}
    >
      <span className="globe-ov-bar__title">{t("globe.withData", { count: countries.length })}</span>
      {TIER_LABELS.map((label, tier) => (
        <span key={label} className="globe-ov-bar__tier">
          <span className="globe-ov-bar__swatch" style={{ background: accent, opacity: GLOBE_TIER_FILL_OPACITY[tier] }} />
          {label}
        </span>
      ))}
      <span className="globe-ov-bar__unit">{t("globe.layersUnit")}</span>
    </div>
  );
}
