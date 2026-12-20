import { createPortal } from "react-dom";
import { isImeComposing } from "../../utils/imeComposition";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { ChevronDown, Globe2, Pin, PinOff, Search } from "lucide-react";
import { ELEVATION, FONT_CJK, FONT_DATA, FONT_SIZE, LIGHT, RADIUS, SURFACE, Z_INDEX } from "../../styles/designTokens";
import { chipOutline } from "../intel/intelTokens";
import { countryDef, type CountryCode } from "../../constants/countries";
import { MAX_PINNED, pinnedCountries, useVisibleCountries, usePinnedCountries, useViewerIsOwner, type CountryFlyMode } from "../../state/countryStore";
import { useLocale } from "../../state/localeStore";
import { useRailTheme } from "./railTheme";
import { COUNTRY_POPOVER_FIXED_ROWS, REGION_LABEL_KEYS, filterCountries, groupByRegion, placeCountryPopover, type PopoverPlacement } from "./countryMenuModel";
import { countryLayerCounts } from "./countryLayerCounts";
import { requestGlobeOverview } from "../../map/globeOverviewModel";
import { trackMapEvent } from "../../lib/googleAnalytics";

/** 兩字國碼 chip（spec §5.41：沿用 §5.21 `chipOutline`，不另立公式）。 */
export function CountryChip({ code, color }: { code: CountryCode; color: string }) {
  return (
    <span
      aria-hidden
      style={{
        ...chipOutline(color),
        fontSize: FONT_SIZE.sm,
        fontFamily: FONT_DATA,
        fontWeight: 600,
        lineHeight: 1.2,
        padding: "2px 5px",
        borderRadius: 3,
        flexShrink: 0,
      }}
    >
      {countryDef(code).chip}
    </span>
  );
}

/**
 * 圖層／統計面板頂部的國家選單（spec §5.41，2026-10-28 國家主體化）。
 * 觸發列＝chip＋國名＋chevron；彈出層沿用 §5.19 popover 的外殼與互動（點外部或 Esc 關閉、menuitemradio）。
 * 選國家才 flyTo（`onSelect` 由呼叫端決定）；國家狀態本身在 `countryStore`。
 * `trailing`：同一列右側的按鈕（面板的「全部關閉」），省一列高度。
 * 搜尋／分洲／圖層數（2026-12-01，spec §5.41）：彈出層頂部固定搜尋框，沒搜尋時依洲分組（組頭＋國數），每國右側顯示圖層數，限高可捲。
 * 釘選（G1-a）：選單每國右側有圖釘切換（最多 3 國）；觸發列上方一排釘選 chip，點了切換國家並飛到該國上次的鏡頭。
 */
export function CountryMenu({ country, onSelect, trailing }: { country: CountryCode; onSelect: (code: CountryCode, mode?: CountryFlyMode) => void; trailing?: ReactNode }) {
  const { COLOR_SCHEME, PANEL_BORDER, ALLOFF_BG, ALLOFF_BORDER, TEXT_STRONG, DIM, INACTIVE_TEXT, ROW_HOVER, ROW_ACTIVE, SEARCH_BG } = useRailTheme();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState<CountryCode | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const countryName = t(countryDef(country).labelKey);
  // 站主限定國家（中國）只對站主列出
  const countries = useVisibleCountries();
  const pinnedAll = usePinnedCountries();
  // 站主限定國家對非站主不列（釘過的站主降級後也不顯示）
  const pinned = pinnedAll.filter((code) => countries.some((c) => c.code === code));
  const pinFull = pinned.length >= MAX_PINNED;
  const isOwner = useViewerIsOwner();
  const [query, setQuery] = useState("");
  const [activeCode, setActiveCode] = useState<CountryCode | null>(null);
  const [place, setPlace] = useState<PopoverPlacement | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const idBase = useId();
  const itemId = (code: CountryCode) => `${idBase}-${code}`;
  // 圖層數：圖層入口主題樹的 key（不含統計／世界／模擬），非站主不計站主限定；只讀靜態主題樹，不載入國家包（與地球總覽 §5.47 共用 countryLayerCounts）
  const layerCounts = useMemo(
    () => countryLayerCounts(countries.map(({ code }) => code), isOwner) as Record<CountryCode, number>,
    [countries, isOwner],
  );
  const searching = query.trim() !== "";
  const results = useMemo(() => filterCountries(countries, query, (c) => t(c.labelKey)), [countries, query, t]);
  const groups = useMemo(() => groupByRegion(countries), [countries]);
  // 鍵盤走訪順序＝畫面由上到下
  const visibleOrder: CountryCode[] = useMemo(
    () => (searching ? results.map((c) => c.code) : groups.flatMap((g) => g.countries.map((c) => c.code))),
    [searching, results, groups],
  );
  const effectiveActive = activeCode && visibleOrder.includes(activeCode) ? activeCode : searching ? (visibleOrder[0] ?? null) : null;

  // 彈出層用 portal＋fixed 掛在 body：面板（overflow: hidden）很短時才不會把它下半部裁掉（spec §5.41）。位置依選單列的視窗座標算，視窗縮放或祖先捲動時重算。
  useLayoutEffect(() => {
    if (!open) {
      setPlace(null);
      return;
    }
    const update = (e?: Event) => {
      if (e && popoverRef.current?.contains(e.target as Node)) return; // 清單自己的捲動不用重算
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const next = placeCountryPopover(rect, window.innerHeight, { fixedRows: COUNTRY_POPOVER_FIXED_ROWS });
      setPlace((prev) => (prev && prev.left === next.left && prev.width === next.width && prev.top === next.top && prev.bottom === next.bottom && prev.maxHeight === next.maxHeight ? prev : next));
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!containerRef.current?.contains(target) && !popoverRef.current?.contains(target)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    // 開啟：清掉上次的搜尋（搜尋框的 focus 在位置算好、彈出層掛上之後，見下一個 effect）
    setQuery("");
    setActiveCode(null);
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const placed = place !== null;
  useEffect(() => {
    if (placed) inputRef.current?.focus({ preventScroll: true });
  }, [placed]);

  useEffect(() => {
    if (open && effectiveActive) document.getElementById(itemId(effectiveActive))?.scrollIntoView({ block: "nearest" });
  }, [open, effectiveActive]);

  const choose = (code: CountryCode) => {
    setOpen(false);
    // 選同一國也交給呼叫端（重新飛回該國，VPB-5）；countryStore.set 同值不會通知
    if (code !== country) trackMapEvent("country_change", code);
    onSelect(code);
  };

  const onMenuKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && !(e.key === "Enter" && e.target === inputRef.current)) return;
    // 中日文輸入法選字時的方向鍵／Enter 是在操作候選字：不導覽、不選國家，也不 preventDefault
    if (isImeComposing(e)) return;
    e.preventDefault();
    if (e.key === "Enter") {
      if (effectiveActive) choose(effectiveActive);
      return;
    }
    if (visibleOrder.length === 0) return;
    const index = effectiveActive ? visibleOrder.indexOf(effectiveActive) : -1;
    const next = e.key === "ArrowDown" ? (index + 1) % visibleOrder.length : (index <= 0 ? visibleOrder.length - 1 : index - 1);
    setActiveCode(visibleOrder[next] ?? null);
    inputRef.current?.focus({ preventScroll: true });
  };

  const renderRow = ({ code, labelKey }: (typeof countries)[number]) => {
    const selected = code === country;
    const active = code === effectiveActive;
    const isPinned = pinned.includes(code);
    const pinDisabled = !isPinned && pinFull;
    const pinLabel = isPinned ? t("country.unpin", { country: t(labelKey) }) : pinDisabled ? t("country.pinFull", { max: MAX_PINNED }) : t("country.pin", { country: t(labelKey) });
    return (
      <div key={code} style={{ display: "flex", alignItems: "center", gap: 2 }}>
        <button
          id={itemId(code)}
          type="button"
          role="menuitemradio"
          aria-checked={selected}
          tabIndex={-1}
          onClick={() => choose(code)}
          onMouseEnter={() => setHover(code)}
          onMouseLeave={() => setHover((current) => (current === code ? null : current))}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            flex: 1,
            minWidth: 0,
            padding: "6px 8px",
            border: "none",
            borderRadius: RADIUS.md,
            background: selected ? ROW_ACTIVE : active || hover === code ? ROW_HOVER : "transparent",
            color: TEXT_STRONG,
            fontFamily: FONT_CJK,
            fontSize: FONT_SIZE.md,
            fontWeight: selected ? 600 : 400,
            textAlign: "left",
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          <CountryChip code={code} color={selected ? TEXT_STRONG : INACTIVE_TEXT} />
          <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>{t(labelKey)}</span>
          <span title={t("country.layerCount", { count: layerCounts[code] })} style={{ flexShrink: 0, fontFamily: FONT_DATA, fontSize: FONT_SIZE.sm, fontWeight: 400, color: DIM }}>
            {layerCounts[code]}
          </span>
        </button>
        <button
          type="button"
          role="menuitemcheckbox"
          aria-checked={isPinned}
          aria-disabled={pinDisabled}
          aria-label={pinLabel}
          title={pinLabel}
          tabIndex={-1}
          onClick={() => { if (!pinDisabled) pinnedCountries.toggle(code, countries.map((c) => c.code)); }}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            width: 28,
            height: 28,
            border: "none",
            borderRadius: RADIUS.md,
            background: "transparent",
            color: isPinned ? TEXT_STRONG : DIM,
            opacity: pinDisabled ? 0.4 : 1,
            cursor: pinDisabled ? "not-allowed" : "pointer",
          }}
        >
          {isPinned ? <Pin size={14} fill="currentColor" aria-hidden /> : <PinOff size={14} aria-hidden />}
        </button>
      </div>
    );
  };

  return (
    <div ref={containerRef} style={{ position: "relative", padding: "4px 12px 4px", display: "flex", flexDirection: "column", gap: 4 }}>
      {pinned.length > 0 && (
        <div role="group" aria-label={t("country.pinnedAria")} style={{ display: "flex", gap: 4, minWidth: 0 }}>
          {pinned.map((code) => {
            const active = code === country;
            const name = t(countryDef(code).labelKey);
            return (
              <button
                key={code}
                type="button"
                aria-pressed={active}
                aria-label={t("country.pinnedChipAria", { country: name })}
                title={t("country.pinnedChipAria", { country: name })}
                onClick={() => {
                  if (code !== country) trackMapEvent("country_change", code);
                  onSelect(code, "remembered");
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  // 目前國家顯示國名（吃剩餘寬度），其餘只留國碼 chip，免得「United Kingdom」被截成「Unite…」
                  flex: active ? "1 1 0" : "0 0 auto",
                  minWidth: 0,
                  padding: "4px 6px",
                  background: active ? ROW_ACTIVE : "transparent",
                  border: `1px solid ${active ? TEXT_STRONG : ALLOFF_BORDER}`,
                  borderRadius: RADIUS.lg,
                  color: active ? TEXT_STRONG : INACTIVE_TEXT,
                  fontSize: FONT_SIZE.base,
                  fontWeight: active ? 600 : 400,
                  fontFamily: FONT_CJK,
                  cursor: "pointer",
                }}
              >
                <CountryChip code={code} color={active ? TEXT_STRONG : INACTIVE_TEXT} />
                {active && <span style={{ minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name}</span>}
              </button>
            );
          })}
        </div>
      )}
      <div style={{ display: "flex", gap: 6 }}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t("country.menuAria", { country: countryName })}
        title={t("country.menuAria", { country: countryName })}
        onClick={() => setOpen((v) => !v)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          flex: 1,
          minWidth: 0,
          padding: "5px 8px",
          background: ALLOFF_BG,
          border: `1px solid ${ALLOFF_BORDER}`,
          borderRadius: RADIUS.lg,
          color: TEXT_STRONG,
          fontSize: FONT_SIZE.md,
          fontWeight: 600,
          fontFamily: FONT_CJK,
          cursor: "pointer",
          textAlign: "left",
        }}
      >
        <CountryChip code={country} color={INACTIVE_TEXT} />
        <span style={{ flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{countryName}</span>
        <ChevronDown size={12} color={DIM} aria-hidden />
      </button>
      {trailing}
      </div>
      {open && place && createPortal(
        <div
          ref={popoverRef}
          onKeyDown={onMenuKeyDown}
          style={{
            position: "fixed",
            top: place.top,
            bottom: place.bottom,
            left: place.left,
            width: place.width,
            // 手機底部面板（MobileBottomSheet，z 40）會蓋住 popover 層，往上長時彈出層下緣在面板範圍內；用 modal 層並靠 portal 掛在 body 的 DOM 順序排在面板之上
            zIndex: Z_INDEX.modal,
            display: "flex",
            flexDirection: "column",
            maxHeight: place.maxHeight,
            // 不透明底：面板本身半透明，彈出層再疊半透明會讓下方「全部關閉」、搜尋框的字透出來
            background: COLOR_SCHEME === "dark" ? SURFACE.app : LIGHT.surfaceSolid,
            border: `1px solid ${PANEL_BORDER}`,
            borderRadius: RADIUS.xl,
            boxShadow: ELEVATION.lg,
            padding: 4,
            fontFamily: FONT_CJK,
          }}
        >
          {/* 搜尋框固定在頂部、不跟著捲（樣式沿用圖層面板搜尋框）；焦點留在這裡，上下鍵以 aria-activedescendant 走訪選項 */}
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0, background: SEARCH_BG, borderRadius: RADIUS.lg, padding: "6px 8px", marginBottom: 4 }}>
            <Search size={13} color={DIM} style={{ flexShrink: 0 }} aria-hidden />
            <input
              ref={inputRef}
              type="text"
              role="searchbox"
              autoComplete="off"
              aria-label={t("country.searchAria")}
              aria-controls={`${idBase}-menu`}
              aria-activedescendant={effectiveActive ? itemId(effectiveActive) : undefined}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("country.searchPlaceholder")}
              style={{ flex: 1, minWidth: 0, background: "transparent", border: "none", outline: "none", color: TEXT_STRONG, fontSize: FONT_SIZE.md, fontFamily: FONT_CJK }}
            />
          </div>
          {/* 搜尋框正下方固定一列（不跟著捲、搜尋中也在）：拉遠到地球總覽（spec §5.41／§5.47），不換國家。
              放頂部而非底部：短面板時底部那列常被擠到看不到（2026-12-01 站主回饋）。高度算進 placeCountryPopover 的 fixedRows */}
          <button
            type="button"
            onClick={() => { setOpen(false); requestGlobeOverview(); }}
            onMouseEnter={(e) => { e.currentTarget.style.background = ROW_HOVER; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              flexShrink: 0,
              marginBottom: 4,
              padding: "7px 8px",
              border: "none",
              borderBottom: `1px solid ${PANEL_BORDER}`,
              borderRadius: 0,
              background: "transparent",
              color: TEXT_STRONG,
              fontSize: FONT_SIZE.md,
              fontFamily: FONT_CJK,
              cursor: "pointer",
              textAlign: "left",
            }}
          >
            <Globe2 size={14} color={DIM} aria-hidden />
            <span>{t("globe.seeAll")}</span>
          </button>
          <div id={`${idBase}-menu`} role="menu" aria-label={t("country.menuAria", { country: countryName })} style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
            {searching ? (
              results.length === 0 ? (
                <div role="status" style={{ padding: "8px", color: DIM, fontSize: FONT_SIZE.md }}>{t("country.noResults")}</div>
              ) : (
                results.map(renderRow)
              )
            ) : (
              groups.map(({ region, countries: members }) => (
                <div key={region} role="group" aria-label={t(REGION_LABEL_KEYS[region])}>
                  <div aria-hidden style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "8px 8px 2px", color: DIM, fontSize: FONT_SIZE.sm, fontWeight: 600 }}>
                    <span>{t(REGION_LABEL_KEYS[region])}</span>
                    <span style={{ fontFamily: FONT_DATA, fontWeight: 400 }}>{t("country.regionCount", { count: members.length })}</span>
                  </div>
                  {members.map(renderRow)}
                </div>
              ))
            )}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
