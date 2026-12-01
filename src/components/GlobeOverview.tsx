import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject, type RefObject } from "react";
import type { Map as MapboxMap, MapMouseEvent } from "mapbox-gl";
import { X } from "lucide-react";
import { useGlobeOverview } from "../hooks/useGlobeOverview";
import {
  GLOBE_OVERVIEW_LAT,
  GLOBE_OVERVIEW_MAX_ZOOM,
  GLOBE_OVERVIEW_REQUEST_EVENT,
  GLOBE_OVERVIEW_ZOOM,
  GLOBE_TIER_FILL_OPACITY,
  GLOBE_TIER_MIN,
  edgeFlyZoom,
  type GlobeCountry,
} from "../map/globeOverviewModel";
import { globeCountryAt } from "../map/globeOverviewLayers";
import {
  GLOBE_DISMISS_MODE,
  GLOBE_FORCE_END_ZOOM,
  dismissGlobeOverview,
  endGlobeOverviewForce,
  globeOverviewAllowed,
  onGlobeOverviewRequested,
  setGlobeOverviewToggle,
  setGlobeScale,
  useGlobeDismissState,
} from "../map/globeOverviewDismiss";
import { globeCardModel } from "../map/globeCountryCardModel";
import type { HighlightCamera } from "../constants/countryHighlights";
import { countryDef, type CountryCode } from "../constants/countries";
import { MAX_PINNED, pinnedCountries, usePinnedCountries, useViewerIsOwner } from "../state/countryStore";
import { useLocale } from "../state/localeStore";
import { localizeLayerName } from "../i18n/layerText";
import { localizeThemeTitle } from "./sidebar/sectionText";
import { CountryChip } from "./sidebar/CountryMenu";
import type { LayerVisibility } from "../types";
import { COLORS, LIGHT } from "../styles/designTokens";
import "./countryViewportHint.css";
import "./globeOverview.css";

/** 圖例四級的文字：1–19／20–59／60–199／200+ */
const TIER_LABELS = GLOBE_TIER_MIN.map((min, i) => {
  const next = GLOBE_TIER_MIN[i + 1];
  return next === undefined ? `${min}+` : `${min}–${next - 1}`;
});

/** 標籤按下到地圖 click 之間的最長間隔（ms），超過就不當成點標籤 */
const LABEL_PRESS_MS = 1000;

/**
 * 右上同位置的 §5.42 提示卡（例：「開著卻看不到的圖層」）也在時，國家卡排到它下面 8px，不疊在一起。
 * 提示卡是同一層的兄弟元素：監看父層子元素增減＋提示卡尺寸變化，回傳 top（px）；沒有提示卡回 null。
 */
function useHintClearance(cardRef: RefObject<HTMLElement | null>, active: boolean): number | null {
  const [top, setTop] = useState<number | null>(null);
  useLayoutEffect(() => {
    const card = cardRef.current;
    const parent = card?.parentElement;
    if (!active || !card || !parent) return;
    const resize = new ResizeObserver(() => measure());
    let watched: Element[] = [];
    function measure() {
      const hints = [...parent!.children].filter((el) => el !== card && el.classList.contains("country-hint"));
      if (hints.some((h) => !watched.includes(h)) || watched.some((h) => !hints.includes(h))) {
        resize.disconnect();
        hints.forEach((h) => resize.observe(h));
        watched = hints;
      }
      const parentTop = parent!.getBoundingClientRect().top;
      const bottom = Math.max(...hints.map((h) => h.getBoundingClientRect().bottom - parentTop), -Infinity);
      setTop(Number.isFinite(bottom) ? Math.round(bottom + HINT_GAP) : null);
    }
    const mutation = new MutationObserver(measure);
    mutation.observe(parent, { childList: true });
    measure();
    return () => {
      mutation.disconnect();
      resize.disconnect();
    };
  }, [cardRef, active]);
  return top;
}
const HINT_GAP = 8;

/** 國家卡：桌機右上（§5.42 提示卡的位置與外觀），手機從底部升起（圖層與搜尋把手之上），底部多一排有資料國家 chip。 */
function GlobeCountryCard({
  code,
  current,
  countries,
  isDark,
  isMobile,
  rightOffset,
  onClose,
  onPick,
  onSwitch,
  onOpenLayer,
}: {
  code: CountryCode;
  current: CountryCode;
  countries: readonly GlobeCountry[];
  isDark: boolean;
  isMobile: boolean;
  rightOffset: string;
  onClose: () => void;
  onPick: (code: CountryCode) => void;
  onSwitch: (code: CountryCode) => void;
  onOpenLayer: (code: CountryCode, key: keyof LayerVisibility, camera?: HighlightCamera) => void;
}) {
  const i18n = useLocale();
  const { t } = i18n;
  const isOwner = useViewerIsOwner();
  const pinnedAll = usePinnedCountries();
  const accessible = useMemo(() => countries.map((c) => c.code), [countries]);
  const pinned = pinnedAll.filter((c) => accessible.includes(c));
  const model = useMemo(() => globeCardModel(code, isOwner), [code, isOwner]);
  const name = t(countryDef(code).labelKey);
  const isPinned = pinned.includes(code);
  const pinDisabled = !isPinned && pinned.length >= MAX_PINNED;
  const chipColor = isDark ? COLORS.textStrong : LIGHT.textStrong;
  const chipsRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const belowHint = useHintClearance(cardRef, !isMobile);
  // 手機：換國家時把目前那顆 chip 捲進畫面
  useEffect(() => {
    chipsRef.current?.querySelector<HTMLElement>("[aria-current='true']")?.scrollIntoView?.({ block: "nearest", inline: "center" });
  }, [code]);

  return (
    <section
      ref={cardRef}
      className={`country-hint globe-ov-card${isDark ? "" : " country-hint--light"}${isMobile ? " globe-ov-card--mobile" : ""}`}
      style={isMobile ? undefined : { top: belowHint ?? "calc(88px + var(--top-bar-shift, 0px))", right: rightOffset }}
      aria-label={t("globe.cardAria", { country: name })}
      data-testid="globe-country-card"
    >
      <div className="country-hint__head">
        <CountryChip code={code} color={chipColor} />
        <h2 className="country-hint__title globe-ov-card__name">{name}</h2>
        <button type="button" className="globe-ov-card__close" onClick={onClose} aria-label={t("globe.closeCard")} title={t("globe.closeCard")}>
          <X size={14} aria-hidden />
        </button>
      </div>
      <p className="country-hint__detail">{t("globe.cardSummary", { layers: model.layerCount, themes: model.themeCount })}</p>
      {model.topThemes.length > 0 && (
        <ul className="globe-ov-card__themes">
          {model.topThemes.map(({ theme, count }) => (
            <li key={theme.title} className="globe-ov-card__theme">
              {localizeThemeTitle(theme, i18n).primary}
              <span className="globe-ov-card__count">{count}</span>
            </li>
          ))}
        </ul>
      )}
      {model.highlights.length > 0 && (
        <div className="country-hint__section">
          <p className="globe-ov-card__label">{t("globe.highlights")}</p>
          <ul className="country-hint__rows">
            {model.highlights.map(({ layer, camera }) => {
              const layerName = localizeLayerName(layer.key, layer.name, i18n).primary;
              return (
                <li key={layer.key} className="country-hint__row">
                  <span className="country-hint__row-text country-hint__name">{layerName}</span>
                  <button type="button" className="country-hint__btn" onClick={() => onOpenLayer(code, layer.key, camera)} aria-label={t("globe.openAria", { country: name, layer: layerName })}>
                    {t("globe.open")}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <div className="country-hint__actions">
        <button type="button" className="country-hint__btn country-hint__btn--primary" onClick={() => onSwitch(code)}>
          {code === current ? t("globe.viewLayers", { country: name }) : t("globe.switchTo", { country: name })}
        </button>
        <button
          type="button"
          className="country-hint__btn"
          disabled={pinDisabled}
          aria-pressed={isPinned}
          title={pinDisabled ? t("country.pinFull", { max: MAX_PINNED }) : isPinned ? t("country.unpin", { country: name }) : t("country.pin", { country: name })}
          onClick={() => pinnedCountries.toggle(code, accessible)}
        >
          {isPinned ? t("globe.unpin") : t("globe.pin")}
        </button>
      </div>
      {isMobile && (
        <div ref={chipsRef} className="globe-ov-card__chips" role="group" aria-label={t("globe.allCountries")}>
          {countries.map((c) => (
            <button
              key={c.code}
              type="button"
              className={`globe-ov-chip${c.code === code ? " is-current" : ""}`}
              aria-current={c.code === code}
              aria-label={t("globe.edgeAria", { country: t(countryDef(c.code).labelKey) })}
              onClick={() => onPick(c.code)}
            >
              <CountryChip code={c.code} color={chipColor} />
              <span>{t(countryDef(c.code).labelKey)}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

/**
 * 地球總覽（design-system §5.47）：縮放 < 3 時國土依圖層數上色＋國碼標籤，上方中央一條「N 國有資料」說明列（桌機）。
 * 第二階段：點國家（國土、小國圓點、標籤）開國家卡；資料圖層命中優先（`unclaimedClickRef` 只在沒有圖層接手時呼叫）。
 * 邊緣（> 60°）與背面的國家列在下方「這一面看不清楚的國家」（桌機）；點了轉過去並開卡。
 * 狀態都在 `useGlobeOverview` 與本元件（縮放不讓 App 重繪）；App 只給開關與切國家／開圖層的動作。
 */
export function GlobeOverview({
  map,
  enabled,
  worldLayerOn,
  isPrivateView,
  isDarkTheme,
  isMobile,
  current,
  featureInfoOpen,
  hideCard,
  unclaimedClickRef,
  rightOffset,
  onSwitchCountry,
  onOpenLayer,
}: {
  map: MapboxMap | null;
  enabled: boolean;
  /** 世界面板有圖層開著（關閉方式試用版甲：開著時不自動出現） */
  worldLayerOn: boolean;
  isPrivateView: () => boolean;
  isDarkTheme: boolean;
  isMobile: boolean;
  /** 目前的國家主體 */
  current: CountryCode;
  /** 資料圖層 popup 開著：國家卡讓位關閉 */
  featureInfoOpen: boolean;
  /** 手機 bottom sheet 展開：國家卡收起 */
  hideCard: boolean;
  unclaimedClickRef: MutableRefObject<((e: MapMouseEvent) => void) | null>;
  rightOffset: string;
  onSwitchCountry: (code: CountryCode) => void;
  onOpenLayer: (code: CountryCode, key: keyof LayerVisibility, camera?: HighlightCamera) => void;
}) {
  const { t } = useLocale();
  const [selected, setSelected] = useState<CountryCode | null>(null);
  // 標籤按下時記下國碼與時間：地圖 click 的 target 是畫布容器，認不出標籤，只能靠這個（過 1 秒就不算）
  const labelPressRef = useRef<{ code: CountryCode; at: number } | null>(null);
  // 關閉方式三案試用版（網址 go=a|b|c，見 globeOverviewDismiss.ts）；沒帶 go 時恆為 true
  const dismissState = useGlobeDismissState();
  const allowed = globeOverviewAllowed(GLOBE_DISMISS_MODE, dismissState, worldLayerOn);
  const { shown, countries, edge } = useGlobeOverview({
    map, enabled: enabled && allowed, isPrivateView, isDark: isDarkTheme, selected, compactLabels: isMobile,
    onLabelPress: (code) => { labelPressRef.current = { code, at: Date.now() }; },
  });
  const selectedValid = selected && shown && countries.some((c) => c.code === selected) ? selected : null;

  // 總覽收起或資料 popup 打開：國家卡關閉
  useEffect(() => { if (!shown) setSelected(null); }, [shown]);
  useEffect(() => { if (featureInfoOpen) setSelected(null); }, [featureInfoOpen]);
  useEffect(() => { if (hideCard) setSelected(null); }, [hideCard]);

  // 地圖點擊（沒有資料圖層接手時）：點到國家開卡，點空白關卡
  useEffect(() => {
    if (!map || !shown) return;
    const codes = new Set(countries.map((c) => c.code));
    const handler = (e: MapMouseEvent) => {
      const press = labelPressRef.current;
      labelPressRef.current = null;
      let code = press && Date.now() - press.at < LABEL_PRESS_MS ? press.code : null;
      if (!code) {
        try { code = globeCountryAt(map, e.point); } catch { code = null; }
      }
      setSelected(code && codes.has(code) ? code : null);
    };
    unclaimedClickRef.current = handler;
    return () => {
      if (unclaimedClickRef.current === handler) unclaimedClickRef.current = null;
    };
  }, [map, shown, countries, unclaimedClickRef]);

  // 國家選單底部「在地球上看全部國家」：拉遠到總覽（經度沿用、緯度 20），不換國家
  useEffect(() => {
    if (!map) return;
    const onRequest = () => {
      onGlobeOverviewRequested();
      forceArmedRef.current = false;
      map.flyTo({ center: [map.getCenter().lng, GLOBE_OVERVIEW_LAT], zoom: GLOBE_OVERVIEW_ZOOM, pitch: 0, bearing: 0, speed: 1.2 });
    };
    window.addEventListener(GLOBE_OVERVIEW_REQUEST_EVENT, onRequest);
    return () => window.removeEventListener(GLOBE_OVERVIEW_REQUEST_EVENT, onRequest);
  }, [map]);

  // 甲：選單叫出的強制出現，等真的拉遠（< 3）之後再拉近到 ≥ 3.2 才結束（飛過去的途中縮放還很大，不能一開始就結束）
  const forceArmedRef = useRef(false);
  useEffect(() => {
    if (!map || GLOBE_DISMISS_MODE !== "a" || !dismissState.forced) return;
    const onZoom = () => {
      const z = map.getZoom();
      if (z < GLOBE_FORCE_END_ZOOM - 0.2) forceArmedRef.current = true;
      else if (forceArmedRef.current && z >= GLOBE_FORCE_END_ZOOM) endGlobeOverviewForce();
    };
    map.on("zoom", onZoom);
    return () => { map.off("zoom", onZoom); };
  }, [map, dismissState.forced]);

  // 丁：圖層面板開關列要知道現在是不是地球尺度（≥ 3 時提示「拉遠到地球尺度時顯示」）
  useEffect(() => {
    if (!map || GLOBE_DISMISS_MODE !== "d") return;
    const onZoom = () => setGlobeScale(map.getZoom() < GLOBE_OVERVIEW_MAX_ZOOM);
    onZoom();
    map.on("zoom", onZoom);
    return () => { map.off("zoom", onZoom); };
  }, [map]);

  const rotateTo = (code: CountryCode) => {
    if (!map) return;
    map.flyTo({ center: countryDef(code).camera.center, zoom: edgeFlyZoom(map.getZoom()), speed: 1.2 });
    setSelected(code);
  };

  if (!map || countries.length === 0) return null;
  const accent = isDarkTheme ? COLORS.accent : LIGHT.accent;
  const chipColor = isDarkTheme ? COLORS.textStrong : LIGHT.textStrong;
  const canDismiss = GLOBE_DISMISS_MODE === "a" || GLOBE_DISMISS_MODE === "b";
  const hasBarButton = canDismiss || GLOBE_DISMISS_MODE === "d";
  const edgeCountries = edge.filter((code) => countries.some((c) => c.code === code));
  return (
    <>
      {(!isMobile || hasBarButton) && (
        <div
          className={`globe-ov-bar${shown ? " is-visible" : ""}${isDarkTheme ? "" : " globe-ov-bar--light"}${isMobile ? " globe-ov-bar--mobile" : ""}${hasBarButton ? " globe-ov-bar--dismissable" : ""}`}
          style={{ top: isMobile ? "calc(124px + var(--top-bar-shift, 0px))" : "calc(60px + var(--top-bar-shift, 0px))" }}
          aria-hidden={!shown}
        >
          <span className="globe-ov-bar__title" role="status">{t("globe.withData", { count: countries.length })}</span>
          {!isMobile && TIER_LABELS.map((label, tier) => (
            <span key={label} className="globe-ov-bar__tier">
              <span className="globe-ov-bar__swatch" style={{ background: accent, opacity: GLOBE_TIER_FILL_OPACITY[tier] }} />
              {label}
            </span>
          ))}
          {!isMobile && <span className="globe-ov-bar__unit">{t("globe.layersUnit")}</span>}
          {GLOBE_DISMISS_MODE === "d" && (
            <button
              type="button"
              className="globe-ov-bar__collapse"
              onClick={() => setGlobeOverviewToggle(false)}
              tabIndex={shown ? 0 : -1}
              aria-label={t("globe.collapseAria")}
              title={t("globe.collapseAria")}
            >
              {t("globe.collapse")}
            </button>
          )}
          {canDismiss && (
            <button
              type="button"
              className="globe-ov-bar__close"
              onClick={dismissGlobeOverview}
              tabIndex={shown ? 0 : -1}
              aria-label={t(GLOBE_DISMISS_MODE === "b" ? "globe.dismissRemember" : "globe.dismiss")}
              title={t(GLOBE_DISMISS_MODE === "b" ? "globe.dismissRemember" : "globe.dismiss")}
            >
              <X size={14} aria-hidden />
            </button>
          )}
        </div>
      )}
      {!isMobile && shown && edgeCountries.length > 0 && (
        <nav className={`globe-ov-edge${isDarkTheme ? "" : " globe-ov-edge--light"}`} aria-label={t("globe.edgeRow")} data-testid="globe-edge-row">
          <span className="globe-ov-edge__title">{t("globe.edgeRow")}</span>
          <div className="globe-ov-edge__list">
            {edgeCountries.map((code) => (
              <button key={code} type="button" className="globe-ov-chip" onClick={() => rotateTo(code)} aria-label={t("globe.edgeAria", { country: t(countryDef(code).labelKey) })}>
                <CountryChip code={code} color={chipColor} />
                <span>{t(countryDef(code).labelKey)}</span>
              </button>
            ))}
          </div>
        </nav>
      )}
      {selectedValid && !hideCard && (
        <GlobeCountryCard
          code={selectedValid}
          current={current}
          countries={countries}
          isDark={isDarkTheme}
          isMobile={isMobile}
          rightOffset={rightOffset}
          onClose={() => setSelected(null)}
          onPick={rotateTo}
          onSwitch={onSwitchCountry}
          onOpenLayer={onOpenLayer}
        />
      )}
    </>
  );
}
