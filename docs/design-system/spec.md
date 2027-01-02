最後更新：2026-12-01（§5.41 國家選單新增搜尋、依洲分組、圖層數與限高可捲）；2026-11-24（§5.41 國家選單新增釘選 chip 列與各國記住鏡頭）；2026-11-23（§5.44 量測條改浮在品牌列下方；右上浮動元件依品牌列換行高度 `--top-bar-shift` 往下讓）；2026-11-03（新增 §5.43 地圖導航控制 N-1；§5.17 T2 例外）；2026-10-31（§5.42.1 視野提示卡新增「圖層看不到」段）；2026-10-28（新增 §5.41 國家選單、§5.42 視野提示卡；rail 改為四個入口，日本併入圖層入口）

# Mini Taiwan Pulse — Design System

> **UI 規範 SSOT**。新增或修改任何 UI（面板、popup、控制項、工具列、樣式表）前必讀；PR 前照 §8 checklist 逐項勾。資料夾入口：[`README.md`](./README.md)（檔案地圖、維護流程）；每輪決定：[`CHANGELOG.md`](./CHANGELOG.md)。
> 自動檢查：`npm run lint`（ESLint；TS／TSX 為 `pulse/design-*`，CSS 為 `pulse/design-css-*`，§9）。視覺參考：**活的元件頁** `tools/design-system.html`（原始碼 `src/design-system/`；`npm run dev` 後開 `/tools/design-system.html`，直接 import 真正的元件與 token，暗／淡並排，數值與程式同步）；靜態快照 [`reference.html`](./reference.html)（`npm run design:snapshot` 產生，會落後程式，以活頁為準）。
> 決策來源：`docs/features/ui-consistency-audit-20260927/`（`handoff.md` §4a 五輪拍板、`proposal.md`、三份設計稿）。本檔寫的是**拍板後的最終規格與實際實作值**；兩者不一致時以本檔 §10「遷移狀態」誠實標示。

## 目錄

0. [怎麼用這份文件](#0-怎麼用這份文件)
1. [原則](#1-原則)
2. [SSOT 檔案](#2-ssot-檔案)
3. [Token 表](#3-token-表)
4. [字型](#4-字型)
5. [元件規格](#5-元件規格)
6. [文案規則](#6-文案規則)
7. [禁止事項總表](#7-禁止事項總表)
8. [新增 UI checklist](#8-新增-ui-checklist)
9. [自動檢查（guard）](#9-自動檢查guard)
10. [遷移狀態](#10-遷移狀態)
11. [未納入 token 的範圍與 KEEP OUT](#11-未納入-token-的範圍與-keep-out)
12. [相關文件](#12-相關文件)
13. [地圖圖層視覺規格](#13-地圖圖層視覺規格)

---

## 0. 怎麼用這份文件

| 你要做的事 | 先看 |
|---|---|
| 新面板／新 popup 內容 | §5.1、§5.2、§5.3、§6 |
| 新控制項（按鈕、滑桿、選單、開關） | §5.7–§5.16；圖層控制一律走 `layerParamsSpec.ts` 規格自動產生，不手寫 |
| 要一個顏色 | §3；找不到才考慮新增 token（TS 與 CSS 兩邊同時加，並補 §3 表格） |
| 淡色底圖要支援 | §3.9 `LIGHT`；**不得**另開一套淡色色票 |
| guard 測試紅燈 | §9；修程式碼，不要改基準 |
| 要決定元素疊在誰上面（z-index） | §5.25；不寫死數字 |
| 新的左側浮動面板 | §5.26 互斥清單 |
| 新的置中視窗／提示訊息 | §5.27、§5.25 |
| 刪除、撤銷等無法復原的操作 | §5.39 |
| 調整地圖上的點／線／面數值、圖例樣式 | §13 → [`map-layers.md`](./map-layers.md) |
| 模擬面板（播放、可信度、前後切換、差異圖） | §5.40 |
| 圖層／統計面板的國家切換 | §5.41 |
| 地圖視野在他國時的提示 | §5.42 |
| 開著的圖層在目前畫面看不到（放大／前往資料範圍） | §5.42.1 |
| popup 裡「一週哪幾天」的規則（清運日、開放日） | §5.46 |
| 拉遠看整個地球時的國家上色與國碼標籤 | §5.47 |
| 第一次進站、還沒開圖層時的起點 | §5.48 |

## 1. 原則

| 原則 | 說明 |
|---|---|
| **目前語系優先** | 使用者看得到的標籤、標題、按鈕、狀態一律用目前介面語系（預設中文；英文、日文見 §6.6）。中文介面下英文代碼只在必要時以小字附註（§6.1）；外文介面可在主名後以小字附中文原名對照。 |
| **系統字，不載 web font** | 只用各平台內建字：中文與一般文字 `--font-cjk`，數字／時間／座標／代碼 `--font-data`。不引用沒載入的字族名（Inter、JetBrains Mono、Georgia、宋體）——寫了等於白寫，還會讓 fallback 在不同機器解析成不同字（§4）。 |
| **Token 優先** | 顏色／字級／圓角／間距／陰影一律取 token：TS 從 `src/styles/designTokens.ts` import，CSS 用 `src/styles/tokens.css` 的 `var(--…)`。禁止在元件裡寫死 hex／rgba（例外見 §3.16、§4.2）。 |
| **不顯示內部識別碼** | `datasetId`、`warehouse:wh-8`、layer key 這類代號不直接給使用者看，先過人類可讀映射（§6.3）。 |
| **null 不當 0** | 缺值、過期、錯誤不轉成 0、「正常」或空字串冒充有值；`Row` 遇到 null／空值直接不渲染，統計缺值顯示「—」並保留原因（§6.5）。 |
| **暗／淡並行** | 每個元件都有暗色（預設）與淡色（淡色底圖 `light`／`streets`）兩套值；設計稿與參考頁一律並排驗證。淡色值只來自 `LIGHT`／`--light-*`。 |
| **不引入 CSS 框架、不抽通用元件庫** | 維持 inline style + token + 少量元件級 CSS。業務元件深耦合 Mapbox／timeStore，抽通用 `Button`/`Card` 反而 over-abstract；共用的是**規格**（本檔）與少數已存在的共用元件（`PanelHeader`、`Row`、`Title`、`SourceFooter`、`ToolbarButton`、`LayerParamControls`、`controls/Slider`）。 |
| **不放沒有功能的按鈕** | 不做「規劃中」「敬請期待」的占位按鈕（例：第二輪移除的 rail 設定鈕，按了只跳「設定功能規劃中」）。真的有功能時再加入口。 |
| **每階段獨立 PR** | 大改分 Phase，一個 Phase 一個 PR，可獨立 review／回退。 |

## 2. SSOT 檔案

| 檔案 | 角色 |
|---|---|
| `src/styles/designTokens.ts` | **TS token SSOT**：`SURFACE` `COLORS` `WHITE_ALPHA` `BORDER` `RADIUS` `FONT_SIZE` `FONT_WEIGHT` `ELEVATION` `SPACING` `CONTROL` `SLIDER` `LIGHT` `SELECTION_RING` `Z_INDEX` `LAYOUT` ＋ re-export `FONT_CJK` `FONT_DATA`（`LAYOUT` 只有 TS，無 CSS 變數） |
| `src/styles/tokens.css` | **CSS token SSOT**：與 TS 1:1 同值的 CSS 變數（`main.tsx`、`research/main.tsx`、`jev-layer-screening/main.tsx`、`card/main.tsx`（分析卡片頁 §5.34）、`design-system/main.tsx`（活的元件頁）全域載入） |
| `src/components/intel/intelTokens.ts` | 歷史 token（`COLORS` 原始定義、`FONT_CJK`/`FONT_DATA`、分級色、`chipTint`/`chipOutline`），被 designTokens **單向 re-export** |
| `src/components/sidebar/layerCatalog.ts` | `LAYER_COLORS`／主題與群組 SSOT（圖層資料色，§3.16） |
| `src/data/layerParamsSpec.ts` | 圖層控制項規格（標籤文字、滑桿範圍）→ 自動產生控制項 |
| `src/components/LegendPanel.tsx` `LEGEND_REGISTRY` | layer → 圖例 |
| `src/components/featureInfo/registry.tsx` `PANEL_REGISTRY` | layer → popup 內容 |
| `eslint-rules/rules/design.js`、`eslint-rules/rules/css.js`、`eslint-suppressions.json` | TS／TSX 與 CSS 自動檢查規則與基準（§9） |
| `src/styles/__tests__/designSystemGuard.test.ts` | TS↔CSS token 同值測試（§9） |
| `src/map/mapStyleScale.ts` | 地圖圖層拍板數值 SSOT（點半徑、描邊、線寬、面透明度、缺值斜線、熱區、標籤、地圖中文字型；§13） |
| `src/map/pointTiers.ts`／`src/map/pointSpec.ts` | 點圖層分階（registry `POINT_TIERS`、hook `HOOK_POINT_TIERS`）與 registry 集中套用 `withPointSpec()`（§13） |
| `src/components/legend/legendKit.tsx` | 圖例共用元件與色票尺寸（§5.32） |
| `src/lib/loadingStatusController.ts` | 載入狀態條節奏 `LOADING_STATUS_TIMING`（§5.30） |
| `src/components/boot/bootSequence.ts` | 開站畫面規格與時間 `BOOT_TIMING`／`BOOT_LAYOUT`（§5.33） |
| `card.html`＋`src/card/main.tsx` | 分析卡片頁 `/card/<slug>` 入口（§5.34） |
| `tools/design-system.html`＋`src/design-system/` | 活的元件頁：直接畫真正的元件與 token（只展示，不是數值來源） |

**TS ↔ CSS 對應規則**：`SURFACE.x ↔ --surface-x`；`COLORS.textX ↔ --text-x`；`BORDER.x ↔ --border-x`；`CONTROL.camel ↔ --control-kebab`；`SLIDER.x ↔ --slider-x`；`LIGHT.camelCase ↔ --light-kebab-case`；`COLORS.link ↔ --link`；`COLORS.statusDerived ↔ --status-derived`；`Z_INDEX.camelCase ↔ --z-kebab-case`（`zIndex.test.ts` 強制同值與順序）。`LAYOUT` 只有 TS；CSS 端需要時寫同值並註明來源（目前 `research/mainMapConnection.css` 的 Agent 面板 `top: 80px; left: 64px`，改 `LAYOUT.leftDockTop` 要一起改）。`LIGHT`／`SLIDER`／`CONTROL`／`link`／`statusDerived`／`accent` 的兩邊同值由 guard 測試強制。

⚠️ `intelTokens.ts` **不可**改成 re-export from `designTokens`（designTokens 已 import 它，會 circular）。退役順序：(a) 常數搬進 designTokens → (b) intelTokens 改 re-export from designTokens → (c) import 全改完才刪。

## 3. Token 表

> 欄位：TS 名稱 ↔ CSS 變數 ↔ 暗色值 ↔ 用途。淡色值見 §3.9。

### 3.1 SURFACE — 面板背景

| TS | CSS | 值 | 用途 |
|---|---|---|---|
| `SURFACE.app` | `--surface-app` | `#0a0a14` | App 底（地圖底色、LoadingScreen） |
| `SURFACE.subtle` | `--surface-subtle` | `rgba(0,0,0,0.40)` | 窄 sidebar／浮動 overlay |
| `SURFACE.panel` | `--surface-panel` | `rgba(0,0,0,0.52)` | 次要浮層（AI 對話桌機底、研究頁地圖說明）；新面板不要用。Intel／衛星／圖例已改 `SURFACE.strong` |
| `SURFACE.strong` | `--surface-strong` | `rgba(10,10,20,0.88)` | 需高可讀性：停靠 popup、工具列底板、**所有左側停靠面板**（rail 面板、即時情報、衛星、地震回放）、圖例、時間軸、載入狀態條 |
| `SURFACE.solid` | `--surface-solid` | `rgba(10,10,20,0.94)` | 全屏／模態／LiveWall |

`SURFACE.*` **只給面板容器底**；按鈕、選單、分段等互動底色走 `CONTROL.*`（§3.6）。`COLORS.panelBg*` 是 legacy alias，不再新增使用。

### 3.2 TEXT — 文字階

| TS | CSS | 值 | 用途 |
|---|---|---|---|
| `COLORS.textStrong` | `--text-strong` | `#f3f4f6` | 標題、popup 數值、重點數據 |
| `COLORS.textDefault` | `--text-default` | `#d8dce3` | 預設正文 |
| `COLORS.textMuted` | `--text-muted` | `#9ca3af` | 標籤（Row label、控制項名稱）、次要資訊 |
| `COLORS.textDim` | `--text-dim` | `#6b7280` | eyebrow、footer、placeholder |
| `COLORS.textFaint` | `--text-faint` | `#4b5560` | 提示性說明 |
| `COLORS.textGhost` | `--text-ghost` | `#363b44` | 接近不可見的裝飾 |

### 3.3 BORDER／WHITE_ALPHA

| TS | CSS | 值 | 用途 |
|---|---|---|---|
| `BORDER.soft` | `--border-soft` | `rgba(255,255,255,0.06)` | popup Row 細線、footer 上緣 |
| `BORDER.panel` | `--border-panel` | `rgba(255,255,255,0.10)` | 面板外框、標頭底線 |
| `BORDER.mid` | `--border-mid` | `rgba(255,255,255,0.14)` | 時間軸左線、控制區左線、L2 群組細線 |
| `BORDER.strong` | `--border-strong` | `rgba(255,255,255,0.22)` | 強分隔 |
| `BORDER.accent` | `--border-accent` | `rgba(100,170,255,0.55)` | 強調框 |
| `WHITE_ALPHA[4…60]` | `--white-a4…a60` | `rgba(255,255,255,.04/.08/.12/.20/.40/.60)` | 裝飾（glow、軟分隔）；**文字色不用這組** |

### 3.4 ACCENT／LINK

| TS | CSS | 值 | 用途 |
|---|---|---|---|
| `COLORS.accent` | `--accent` | `#64aaff` | 互動、選中、focus、主要按鈕字與框 |
| `COLORS.accentSoft` | `--accent-soft` | `rgba(100,170,255,0.55)` | 強調邊框 |
| `COLORS.accentFaint` | `--accent-faint` | `rgba(100,170,255,0.16)` | 主要按鈕底、分段選中底 |
| `COLORS.link` | `--link` | `#7fb2ff` | 文字連結（資料來源面板、多選「全選／清除」） |

### 3.5 STATUS

| TS | CSS | 值 | 用途 |
|---|---|---|---|
| `COLORS.statusLive` | `--status-live` | `#22c55e` | 即時、正常、「已接上」 |
| `COLORS.statusWarn` | `--status-warn` | `#ff9800` | 警示、「待補」、「來源資訊待補」 |
| `COLORS.statusWarnSoft` | `--status-warn-soft` | `rgba(255,152,0,0.16)` | 警示淡底 |
| `COLORS.statusErr` | `--status-err` | `#ef4444` | 錯誤、失敗 |
| `COLORS.statusDerived` | `--status-derived` | `#a78bfa` | 「派生」（pulse_only）；暗／淡共用 |

### 3.6 CONTROL — 互動態背景（C2）

| TS | CSS | 值 | 用途 |
|---|---|---|---|
| `CONTROL.bg` | `--control-bg` | `rgba(255,255,255,0.06)` | 一般按鈕、分段、選單底 |
| `CONTROL.bgHover` | `--control-bg-hover` | `rgba(255,255,255,0.10)` | hover |
| `CONTROL.border` | `--control-border` | `rgba(255,255,255,0.12)` | 控制項框；開關關閉時的軌道 |
| `CONTROL.disabledOpacity` | `--control-disabled-opacity` | `0.55` | 停用 |
| `CONTROL.optionBg` | `--control-option-bg` | `#10101b` | 原生 `<select>` 展開選項底（不透明） |

### 3.7 SLIDER — S1 細滑桿

| TS | CSS | 值 | 用途 |
|---|---|---|---|
| `SLIDER.track` | `--slider-track` | `rgba(255,255,255,0.14)` | 2px 軌道（未拖段） |
| `SLIDER.fill` | `--slider-fill` | `rgba(255,255,255,0.55)` | 已拖段 |
| `SLIDER.thumb` | `--slider-thumb` | `#f3f4f6` | 10px 圓點 |

### 3.8 SELECTION_RING — R2 選取圈

| TS | CSS | 值 | 用途 |
|---|---|---|---|
| `SELECTION_RING.dark` | `--selection-ring-accent`（執行時由 `selectionRing.ts` 寫到地圖容器） | `#64aaff`（= `COLORS.accent`） | 暗色底圖 |
| `SELECTION_RING.light` | 同上 | `#0b6fd6`（= `LIGHT.accent`） | 淡色底圖 |

### 3.9 LIGHT — 淡色 chrome

全站**唯一**淡色色票。TS 依 `isDarkTheme` 選 palette；CSS 在子系統的淡色觸發 class 內把語意別名指到 `--light-*`（`.main-map-agent--light`、`.member-panel-light`、`.research-activity-position--light`、`.lpc-theme--light`）。

| TS | CSS | 值 | 對應暗色 |
|---|---|---|---|
| `LIGHT.surfacePanel` | `--light-surface-panel` | `rgba(255,255,255,0.95)` | `SURFACE.strong`（popup、工具列、面板） |
| `LIGHT.surfaceStrong` | `--light-surface-strong` | `rgba(255,255,255,0.97)` | 更高可讀性底 |
| `LIGHT.surfaceSolid` | `--light-surface-solid` | `#ffffff` | 選單彈出層、`<select>` 選項底 |
| `LIGHT.textStrong` | `--light-text-strong` | `#111827` | `textStrong` |
| `LIGHT.textDefault` | `--light-text-default` | `#1f2937` | `textDefault` |
| `LIGHT.textMuted` | `--light-text-muted` | `#4b5563` | `textMuted` |
| `LIGHT.textDim` | `--light-text-dim` | `#6b7280` | `textDim` |
| `LIGHT.fillSubtle` | `--light-fill-subtle` | `rgba(0,0,0,0.04)` | popup 中性淺底 |
| `LIGHT.fillStrong` | `--light-fill-strong` | `rgba(0,0,0,0.06)` | popup 中性較實底／badge off |
| `LIGHT.borderSoft` | `--light-border-soft` | `rgba(0,0,0,0.06)` | `BORDER.soft` |
| `LIGHT.border` | `--light-border` | `rgba(0,0,0,0.10)` | `BORDER.panel` |
| `LIGHT.borderMid` | `--light-border-mid` | `rgba(0,0,0,0.16)` | `BORDER.mid` |
| `LIGHT.borderStrong` | `--light-border-strong` | `rgba(0,0,0,0.22)` | `BORDER.strong`（Phase L 新增，即時情報選中 chip 強分隔框） |
| `LIGHT.controlBg` | `--light-control-bg` | `rgba(0,0,0,0.035)` | `CONTROL.bg` |
| `LIGHT.controlBgHover` | `--light-control-bg-hover` | `rgba(0,0,0,0.08)` | `CONTROL.bgHover` |
| `LIGHT.controlBorder` | `--light-control-border` | `rgba(0,0,0,0.14)` | `CONTROL.border` |
| `LIGHT.accent` | `--light-accent` | `#0b6fd6` | `COLORS.accent` |
| `LIGHT.accentFaint` | `--light-accent-faint` | `rgba(11,111,214,0.10)` | `COLORS.accentFaint` |
| `LIGHT.link` | `--light-link` | `#0284c7` | `COLORS.link` |
| `LIGHT.statusLive` | `--light-status-live` | `#15803d` | `statusLive` |
| `LIGHT.statusWarn` | `--light-status-warn` | `#c2410c` | `statusWarn` |
| `LIGHT.statusErr` | `--light-status-err` | `#b42318` | `statusErr` |
| `LIGHT.sliderTrack` | `--light-slider-track` | `rgba(0,0,0,0.12)` | `SLIDER.track` |
| `LIGHT.sliderFill` | `--light-slider-fill` | `rgba(0,0,0,0.45)` | `SLIDER.fill` |
| `LIGHT.sliderThumb` | `--light-slider-thumb` | `#111827` | `SLIDER.thumb` |
| `LIGHT.elevationLg` | `--light-elevation-lg` | `0 12px 40px rgba(0,0,0,0.18)` | `ELEVATION.lg` |

目前取用 `LIGHT` 的消費端：`toolbar/toolbarTheme.ts`、`sidebar/DataSourcePanel.tsx`（`LIGHT_DS`）、`featureInfo/featureTheme.tsx`（`LIGHT_FEATURE`）、`FeatureInfoPanel.tsx`、`sidebar/layerParamControls.css`（`--lpc-*`）、`map/selectionRing.ts`、`intel/intelTheme.tsx`（`LIGHT_INTEL`，Phase L）、`legend/legendKit.tsx`（`LIGHT_LEGEND`）、`loadingStatus.css`、`boot/bootScreen.css`、`timeline/timeline.css`（`.tl3--light`）以及各子系統 CSS 的 `--light-*`。尚未收斂者列在 §10.3。

### 3.10 RADIUS

| TS | CSS | 值 | 用途 |
|---|---|---|---|
| `RADIUS.sm` | `--radius-sm` | `2` | tag、checkbox |
| `RADIUS.md` | `--radius-md` | `4` | **按鈕、選單、分段預設**、badge |
| `RADIUS.lg` | `--radius-lg` | `6` | 面板內卡片 |
| `RADIUS.xl` | `--radius-xl` | `8` | 面板／popup 外框、下拉彈出層 |
| `RADIUS.pill` | `--radius-pill` | `9999` | pill、開關軌道 |
| `RADIUS.full` | `--radius-full` | `"50%"` | 圓點、圓鈕 |

收斂：`3 → md`、`5/7 → lg`、`9/10 → xl`。例外：工具列底板實作為 `7`（T2 拍板值）、分段內按鈕 `3`（在 4px 外框內留 1px）。12／16／24px 罕用值保留 inline。

### 3.11 SPACING

| TS | CSS | 值 |
|---|---|---|
| `SPACING.xxs/xs/sm/md/lg/xl/xxl` | `--space-xxs…xxl` | `2 / 4 / 6 / 8 / 12 / 16 / 24` |

面板 padding 慣例：標頭 `10px 14px`、popup `12px 14px`、控制區左線內縮 `10px`。`"1px 6px"` 這類 pill padding 保留 inline。

### 3.12 ELEVATION

| TS | CSS | 值 | 用途 |
|---|---|---|---|
| `ELEVATION.sm` | `--elevation-sm` | `0 6px 20px rgba(0,0,0,0.50)` | 貼地控件（TimelineDock） |
| `ELEVATION.md` | `--elevation-md` | `0 8px 32px rgba(0,0,0,0.55)` | overlay、LiveWall |
| `ELEVATION.lg` | `--elevation-lg` | `0 12px 40px rgba(0,0,0,0.45)` | 主面板、工具列、下拉彈出層 |
| `ELEVATION.dock` | `--elevation-dock` | `0 -16px 50px rgba(0,0,0,0.50)` | 由下往上（MonitorPanel） |

### 3.13 FONT_SIZE — 字級 7 階

| TS | CSS | px | 用途 |
|---|---|---|---|
| `FONT_SIZE.xs` | `--font-xs` | 9 | eyebrow、footer、pill |
| `FONT_SIZE.sm` | `--font-sm` | 10 | Row 標籤、控制項標籤／數值、L2 群組標題 |
| `FONT_SIZE.base` | `--font-base` | 11 | **預設正文**、popup Row 值、按鈕字 |
| `FONT_SIZE.md` | `--font-md` | 12 | 強調副資訊 |
| `FONT_SIZE.lg` | `--font-lg` | 13 | 面板標題（H2）、popup Title |
| `FONT_SIZE.xl` | `--font-xl` | 18 | 卡片大標 |
| `FONT_SIZE.xxl` | `--font-xxl` | 22 | 大型面板標頭 |

設計稿中的半級（9.5／10.5／11.5／12.5px）只出現在參考稿，實作就近 round 到上表。品牌字標 20／28px、研究頁大數字 29px 等一次性大字保留 inline（§4.2）。

**字級刻意例外**（拍板值，不 round）：

| 位置 | 值 | 理由 |
|---|---|---|
| Layers 大分類標題（§5.5） | 9.5px | 第二輪 LT1：刻意小於 L2 群組標題（10px），大分類只當分段提示，不搶主題列 |
| 說明視窗 `kbd`（§5.27） | 9.5px `FONT_DATA` 600 | 按鍵標籤嵌在 11px 正文裡，需略小 |
| 分享欄位值（§5.27） | 10.5px `FONT_DATA` | 網址／HTML 長字串，10px 太擠、11px 換行過多 |
| 左下時間軸刻度／時間（§5.24） | 9.5px／15px | TC1／TC3 設計稿值 |

### 3.13a PROSE — 長文閱讀字級（只給 /blog）

地圖 UI 的 7 階是面板密度用的，讀長文太小。`/blog/<slug>/` 文章頁另用一組 `PROSE` token（2026-10-23 使用者拍板）；**地圖、面板、popup 不可使用**。

| TS | CSS | 值 | 用途 |
|---|---|---|---|
| `PROSE.small` | `--prose-small` | 14px | 署名、圖說、標籤、頁尾 |
| `PROSE.body` | `--prose-body` | 17px | 文章正文 |
| `PROSE.h3` | `--prose-h3` | 19px | 小節標題、FAQ 問題 |
| `PROSE.h2` | `--prose-h2` | 23px | 段落標題 |
| `PROSE.h1` | `--prose-h1` | 32px | 文章標題 |
| `PROSE.h1Compact` | `--prose-h1-compact` | 26px | 窄螢幕（≤ 640px）文章標題 |
| `PROSE.lineHeight` | `--prose-line-height` | 1.85 | 正文行高 |
| `PROSE.measureEm` | `--prose-measure` | 36em | 正文欄寬（約 36 個中文字） |

文章頁其餘一律沿用既有 token：顏色用 §3 語意色，淺色用 `--light-*`（`.blog-theme--light` 容器 remap，同 §1 淡色並行）；字型仍是系統字 `--font-cjk`，不載 web font；按鈕照 §5.7 C2 焦點樣式。

### 3.14 FONT_WEIGHT

`regular 400`／`semibold 600`／`bold 700`（CSS `--font-weight-*`）。按鈕字 500 為 C2 規格值（inline）。

### 3.15 災害／警示語意色

以 `LAYER_COLORS`（地圖色）為基準，`ALERT_GROUPS_DEF`（警示卡）對齊：同一語意在地圖、警示列、popup 同色。

| 語意 | 色 |
|---|---|
| earthquake | `#ff3b30` |
| flood／water | `#ef4444` |
| fire | `#ff5722` |
| weather／transit／lifeline | `#38bdf8`／`#fb923c`／`#a3e635`（無 layer 對應，沿用） |

### 3.16 例外：資料色不進 token

下列是**資料語意色**，刻意不收進 chrome token（改色會改變資料意義）：

- `LAYER_COLORS[layerKey]`（`layerCatalog.ts`，`layerConsistency` 測試保護）與 overlay paint 色。
- 分級色 `GIS_LEVELS`／`SEV_LEVELS`／`PRESSURE_LEVELS`（`intelTokens.ts`）。
- 分析結果色階：`research/analysisResultOverlay.ts` 的 `COUNT_COLORS`／`NUMERIC_COLORS`，以及 `mainMapConnection.css` `.agent-analysis-swatch--count` 的同組漸層（guard `hex-literal-in-ui-css` 基準內的 3 筆即此處）。
- 底圖縮圖漸層（`toolbar/BasemapMenu.tsx` `GRADIENT`）、使用者頭像漸層。
- aurora／極光等特效色、Three.js scene 內的材質色。

新增資料色時放在該圖層或資料檔的常數，不要塞進 `designTokens.ts`；UI chrome（面板、按鈕、文字、邊框）則一律用 token。

## 4. 字型

### 4.1 字型角色

| 角色 | TS | CSS | Stack | 用在 |
|---|---|---|---|---|
| 正文 | `FONT_CJK` | `--font-cjk` | `"PingFang TC", "Microsoft JhengHei", "Noto Sans CJK TC", system-ui, sans-serif` | **所有中文**與一般文字：標籤、標題、按鈕、面板與 popup 容器、eyebrow |
| 數據 | `FONT_DATA` | `--font-data` | `ui-monospace, "SF Mono", Menlo, Consolas, monospace` | **只給**數字、時間、座標、代碼、數量；配 `font-variant-numeric: tabular-nums` |

規則：

1. 容器（面板、popup、卡片）設 `FONT_CJK`；`FONT_DATA` 只包在**只含數字／代碼**的最小節點上。混排寫法：`更新 <span style={{ fontFamily: FONT_DATA }}>{time}</span>`。
2. `FONT_DATA` 節點的直接文字不得含中文（guard `font-data-on-cjk`）。
3. `FONT_CJK` 的值是 `var(--font-cjk, <中文 stack>)`，日文介面由 `tokens.css` 的 `:root:lang(ja)` 換成系統日文字型（Hiragino Sans、Yu Gothic、Meiryo、Noto Sans CJK JP），繁中字形不會混進日文。canvas、Mapbox 等吃不到 CSS 變數的地方改用解析後的實際字型字串，不直接塞 `FONT_CJK`。
4. 所有文字節點都要能繼承到字型：新的根容器（portal、`document.createElement` 的 DOM、獨立頁）必須明確設 `fontFamily: FONT_CJK`／`font-family: var(--font-cjk)`，否則瀏覽器預設會落到襯線字。
5. 不載入 web font；stack 裡只能出現系統內建字（guard `web-font`）。
6. 越南文字串：PingFang TC 沒有越南文帶聲調字母（U+1EA0–1EF9）的預組字形，會拆成「o＋組合點」自己畫、點跑到字後（Thọ 變成 Tho,），排在它後面的字族不會被用到。Popup 共用 `Title`／`Row` 經 `popupText()`：含組合附加符號的字串先轉 NFC，含越南文字母的節點加 `lang="vi"`，`tokens.css` 的 `[lang="vi"]` 把 `--font-cjk` 換成系統拉丁字在前的字族（system-ui、Segoe UI、Noto Sans、Helvetica Neue，後接中文 stack）。不加 `@font-face`；只影響標了 lang 的節點。

### 4.2 刻意例外

| 例外 | 值 | 位置 | 理由 |
|---|---|---|---|
| 品牌字標「Mini Taiwan Pulse」 | `FONT_DATA`、700、20px、letterSpacing 2；拍攝模式大標 28px（手機 20px）、letterSpacing 4 | `App.tsx` 左上 `<h1>`、拍攝模式標題區 | 第四輪拍板：品牌識別維持等寬粗體；英文字標非中文，不違反 §4.1 精神。與右側工具列（高 26）垂直置中。 |
| 來源 footer 第二行（授權＋「抓取於 …」） | `FONT_DATA` 整行 | `featureInfo/shared.tsx` `SourceFooter` | 第三輪拍板 F2 字面指定「第二行授權＋抓取時間（等寬）」，比 §4.1 一般規則更晚、更具體；guard 啟發式因跨行不會命中。 |
| 座標 HUD | `FONT_DATA` 整行（含「仰角」「方位」中文） | `App.tsx` `CameraHud` | 第四輪拍板字面：「25.0464, 121.5318 · z12.5 · 仰角 0° · 方位 0°」整行等寬對齊；中文只佔兩個短詞。新 HUD 不比照。 |
| 資料分級色、分析色階、aurora 等特效色 | hex 字面 | 見 §3.16 | 資料語意色，不是 UI chrome。 |
| 研究頁一次性大數字 | 29px 等 | `research/research.css` | 單次使用，不進 7 階。 |

## 5. 元件規格

> 每個元件：**用途 → 結構 → 尺寸 → 暗／淡 → 狀態 → 禁止 → 實作檔**。視覺見參考頁同名區塊。

### 5.1 面板外殼＋H2 標頭

- **用途**：左側 rail 浮動面板（Layers、資料來源…）、與 Agent 協作面板、即時情報、會員專區。
- **結構**：外殼 → H2 標頭（eyebrow ＋ 標題 ＋ 關閉鈕）→ 內容（捲動區）。
- **外殼**：底 `SURFACE.strong`、`1px BORDER.panel`、`RADIUS.xl`、`ELEVATION.lg`、`font-family: --font-cjk`。
- **位置**：左側停靠面板（rail 面板、即時情報、衛星、地震回放、Agent）一律 `left: 64`、上緣 `LAYOUT.leftDockTop`（80）：左上座標 HUD 含第二行游標座標（§5.18，桌機實測底約 66）之下留 12px 空白、取 4 的倍數（2026-11-03 由 60 改 80，v2.21.0 游標行會壓到面板）。rail 本體底色 `SURFACE.app`，與時間軸、面板同一個藍黑色系；不再用中性黑 `#0D0E10`／`rgba(0,0,0,0.45)`（2026-09-29 修正：Layers 面板原本比時間軸淡）。rail 寬 56＋間距 8＝64。CSS 端（Agent 面板 `research/mainMapConnection.css`）暫以字面 `top: 80px; left: 64px` 對齊，改 `LAYOUT.leftDockTop` 要一起改。
- **H2 標頭**：padding `10px 14px`；eyebrow 9px `--text-dim`、letterSpacing 1.4px、中文（例「資料」「研究」）；標題 13px bold `--text-strong`、上距 1px；底線 `1px --border-panel`；關閉鈕 24×24、`<X size={14}/>`、透明底、`--text-muted`，`aria-label="關閉{標題}"`。
- **淡色**：底 `LIGHT.surfacePanel`、框 `LIGHT.border`、字 `LIGHT.textStrong`／`textDim`。
- **禁止**：自己手刻標頭；英文大寫 eyebrow；純文字「×」關閉鈕；標頭用等寬字。
- **實作**：`src/components/sidebar/PanelHeader.tsx`（傳 `eyebrow` 即走 H2；不傳 eyebrow 的舊分支第二輪已改 `FONT_CJK`，視覺仍是舊版標頭）。
- **圖層面板（2026-10-03 面板統一 A 段；2026-10-28 國家主體化改為四個入口）**：桌機 rail 四個入口（圖層 Layers／統計 Statistics／世界 World／模擬 Simulation；模擬入口人人可見（2026-11-01），站主限定實驗對非站主顯示鎖頭列（2026-11-06）；原「日本」入口併入圖層入口，用國家選單切換，§5.41）與手機底部面板是**同一個元件** `sidebar/LayersPanel.tsx`，入口定義只有一份 `sidebar/layerPanels.ts` `LAYER_PANELS`（主題清單、大分類、「全部關閉」範圍、統計單一／可重疊）。面板頂部：（圖層、統計）國家選單＋「全部關閉」同一列 → 搜尋 →（統計）單一／可重疊。圖層入口的「全部關閉」只關目前國家的圖層（2026-10-28 使用者決定乙）；統計入口只關統計；世界、模擬入口維持全站關閉。桌機有 PanelHeader；手機改用分頁（順序同 rail：圖層／統計／世界／模擬），分頁下是「我的」。色票 `sidebar/railTheme.ts`（`railPalette(isDarkTheme)`＋`RailThemeContext`），面板外的清單要用共用列也從這裡包 Provider。手機面板與外殼 `MobileBottomSheet` 跟隨底圖主題（2026-10-03 收尾修正；暗色底 `rgba(0,0,0,0.7)` 維持，淡色 `LIGHT.surfaceStrong`＋上緣 `LIGHT.border`），抽屜內的底圖選單、地名開關、地點跳轉同樣吃 `isDarkTheme`，不得寫死 `isDarkTheme={true}`。
- **rail 底部站內連結（2026-10-23）**：rail 只放開面板的按鈕，唯一例外是最下方、以分隔線隔開的「Pulse 筆記」連結（`RailLink`，lucide `BookOpen`，真的 `<a href="/blog/?theme=…">`，依目前底圖帶 `dark`／`light`）。手機版同一入口放在標頭「⋯」選單（§5.29），不外露。新增其他離開地圖的連結前先問站主，不要在 rail 疊加。
- **搜尋（P9）**：各入口只搜自己的主題（圖層入口只搜目前國家）；結果列就是一般圖層列（可直接開關、收藏星號、可展開；上鎖圖層照常列出、帶鎖頭，點了走權限提示，§5.5 鎖定），名稱下一行小字「主題・群組」；結果末尾列出其他入口與其他國家的相符筆數（例「世界還有 2 筆相符」「日本還有 3 筆相符」），點了切到該入口（或切國家，不飛鏡頭）並帶入關鍵字。

### 5.2 停靠 popup（B 版「細線緊湊」）

- **用途**：點地圖圖徵／Agent 分析結果後的資訊面板。**全部停靠右下**，不用 `mapboxgl.Popup` 錨定、無尖角；點擊處另畫選取圈（§5.4）。
- **結構**：eyebrow「主題 · 圖層」→ Title（色點＋名稱）→ Row 列表 →（必要時）一行來源（§5.3）。
- **只放這一筆的資料**（2026-11-23 站主決定）：資料來源、授權、每筆都一樣的備註／方法說明／資料時點放在圖層「說明・來源」（§5.22，`src/data/layerSourceInfo.ts`），popup 不重複。逐筆不同的時間（觀測時間、發生時間）、隨 feature 變的警語、只對部分 feature 成立的條件備註留在 popup。
- **容器**：寬 280px（CCTV 460px）、`maxWidth 92vw`、`maxHeight 80vh`；底 `SURFACE.strong`、`backdrop-filter: blur(14px)`、框 `rgba(100,170,255,0.25)`（淡 `LIGHT.border`）、`RADIUS.xl`、padding `12px 14px`、`FONT_CJK`；右上關閉鈕 `<X size={14}/>`。
- **Eyebrow**：9px `textDim`、letterSpacing 1.2、下距 6；文字「主題中文名 · 圖層名」（例「宗教 · 寺廟」），對不到主題時只顯示圖層名；中文、不轉大寫。
- **Title**：13px bold `textStrong`；前置 9px 分類色點（`RADIUS.full`、`flexShrink 0`）、gap 6；底線 `1px palette.border`、paddingBottom 5、marginBottom 4。
- **Row**：11px、line-height 1.3、padding `3px 0`、gap 8；標籤 10px `textMuted`、minWidth 56；值 `textStrong`，純數字加 `mono`（`FONT_DATA`＋tabular-nums）；相鄰兩列之間 `1px --fi-border-soft` 細線（最後一列不畫，由 `.fi-row + .fi-row` 實現）。列高約 21px。
- **暗／淡**：`DARK_FEATURE`／`LIGHT_FEATURE`（`featureTheme.tsx`），子面板用 `useFeatureTheme()` 讀，不自行判斷主題。
- **Row 的資料色文字**（2027-01-02）：面板把地圖圓點的資料色直接傳給 `Row` 的 `color`，不要自己加深。暗色原樣；淡色由 `dataTextColor()` → `lightPanelTextColor()`（`src/map/colorContrast.ts`）自動加深：色相不變，明度整段壓縮到對比 ≥ 4.5（以 95% 白面板疊黑底的最差情況量），同一欄位不同狀態仍分得出來。已是淡色文字 token 的（`textDim`、`statusWarn`…）不動。Title 圓點、圖例色塊、地圖點維持原色。各國資料包用同一個 `Row`，一併適用。不沿用情報牆的 `chipText()`（§5.21）：它固定混 55% 深色，很淺的顏色到不了 4.5。
- **Row 以外的文字**（面板自己畫的標題、大數字、註解、連結；2027-01-02）：標題與內文用主題文字色；資料色或固定提示色一律包 `dataTextColor(色, 主題)`，放在半透明底塊上時第三個參數傳底塊的 `background`，對比改以疊上底塊後的底色量。實色底標籤上的白字不在此限。ESLint `pulse/design-popup-text-color` 會擋寫死色碼與直接用資料色。
- **狀態**：值為 null／空字串／"null" → Row 不渲染（不顯示 0 或「—」冒充）。
- **禁止**：整個 popup 容器套 `FONT_DATA`；各 domain 檔自己複製 Title；印內部 id（§6.3）；在 popup 內另開圖例色塊（圖例走 `LEGEND_REGISTRY`）。
- **實作**：`src/components/FeatureInfoPanel.tsx`、`src/components/featureInfo/{shared.tsx,featureTheme.tsx,featureInfo.css}`。

### 5.2.1 攝影機影像框（CCTV／道路攝影機，2026-11-01）

- **用途**：攝影機類圖層（台灣 CCTV、倫敦 TfL JamCams，之後新國家的道路攝影機同樣適用）在 popup 內直接顯示畫面，不要只放外連。
- **元件**：一律用 `CctvStreamView`，不另做影像框；popup 寬照 §5.2 的 CCTV 460px。
- **載入順序**：來源有短片（mp4）→ `<video>` 靜音、自動播放、循環、`playsInline`、不顯示控制列；短片失敗或沒有 → 即時快照（JPEG）；都失敗才顯示「無法載入」。台灣 CCTV 串流失敗退 iframe 的既有行為不變。
- **流量**：只在 popup 開啟時由瀏覽器直接載入，不輪詢、不經後端代理；換點以 `key` 重置。來源有呼叫上限時（例 TfL 500 次／分）在元件註解寫明。
- **外連**：影像框下方只留一條「開原始串流」外連（有短片時指向短片），不另列「影片」連結列。
- **授權**：只接授權允許網頁直接引用影像的來源；禁止 hotlink 或需轉存授權的來源（例 Traffic Scotland、TrafficWatchNI）不接，先查條款。
- **實作**：`src/components/CctvStreamView.tsx`（cleanup 只在元素真的離開畫面才清 src，`releaseMediaIfDetached`，避免 StrictMode 雙掛載清掉影像）、`src/components/featureInfo/ukPanels.tsx` `GbLondonJamCamsPanel`。

### 5.3 popup 來源列（2026-11-23 改版，取代 F2 兩行 footer）

- **原則**：來源與授權在圖層「說明・來源」（§5.22）。popup 依 `popupSourceMode(layerType)`（`src/data/layerSourceInfo.ts`）決定：
  - `none`：用到這個 popup 的圖層在圖層側都已有機關＋授權（來源表 `LAYER_SOURCE_INFO` 或資料目錄）→ popup 不放來源。
  - `compact`：逐筆來源不同（`POPUP_PER_FEATURE_SOURCE`：依來源欄切換機關、多源 provenance、逐案資料集、郵遞區號定位等）→ 一行「機關 · 資料來源 ↗」。
  - `full`：圖層側還補不到（測試 `POPUP_SOURCE_PENDING` 明列）→ 一行「機關 · 授權 · 資料來源 ↗」；無機關也無連結時顯示「資料來源 · 來源資訊待補」，`warn` 色。
- **結構**：上緣 `1px borderSoft`、marginTop 10、paddingTop 8、9px `textDim`，單行；不顯示 Tier、不顯示抓取時間。`_provenance`／`provenance` 超過 1 筆時 `<details>` 收合「溯源 N 筆」（不帶 Tier）。
- **掛載**：`FeatureInfoPanel` 統一掛一次，以 `SourceFooterModeProvider` 傳模式；panel 自掛的 `SourceFooter` 也讀同一模式。popup 以外（衛星詳細卡、元件頁）維持舊兩行版（`legacy`）。
- **授權署名**：政府資料必標機關、資料名稱、授權條款（與連結）；OSM 標 ODbL 署名。popup 拿掉來源前，圖層側必須已能顯示機關＋授權（＋原本有的連結），`src/data/__tests__/layerSourceInfo.test.ts` 檢查。來源未標授權時圖層側寫「授權未明示」。
- **禁止**：panel 內另畫「來源機關」「原始資料 ↗」列；把每筆都一樣的備註、資料時點留在 popup。
- **例外（輪廓卡，原名領土卡）**：輪廓卡（H3 格子屬性卡）一次列多個不同來源的數值，每組底下保留一行來源與資料日期；其餘 popup 照原規則。來源超過三個的組（如「狀態」）改成一行機關名摘要，點開才列年度細節；屬性的算法說明預設收合，卡片先給數字。只留一行的短提示（鄉鎮值、未涵蓋、推估、位置未確認）可常駐。
- **地方輪廓（原名領土格）固定級距**：屬性帶 `breaks` 時地圖用固定門檻上色，不用分位數；雙向色階以中心值拆成兩半各自取色，圖例標實際門檻與「未涵蓋」。格子或村里顯示所在鄉鎮的值時，數值旁標「鄉鎮值」（全市合計標「全市的值」）。
- **實作**：`src/components/featureInfo/shared.tsx` `SourceFooter`、`FeatureInfoPanel.tsx`、`src/data/layerSourceInfo.ts`。

### 5.4 選取圈（R2 呼吸脈衝）

- **用途**：popup 停靠右下後，標示「點的是哪裡」。全站圖層共用，同時只有一個。
- **結構**：`mapboxgl.Marker` 0×0 錨點 ＋ 實線圈 ＋ 脈衝圈。
- **尺寸**：實線圈 24px、`2px solid accent`；脈衝圈由 24px 擴散到 58px、opacity .8 → 0、1.8s ease-out 無限循環。
- **暗／淡**：accent `SELECTION_RING.dark`（`#64aaff`）／`.light`（`#0b6fd6`），寫入地圖容器 `--selection-ring-accent`。
- **狀態**：`prefers-reduced-motion` → 無動畫，靜態 36px、opacity .35 淡圈；popup 關閉即移除；位置優先 `featureInfo.coords`，否則用 10 秒內最後一次地圖點擊。
- **禁止**：各圖層自己畫高亮圈；不跟 popup 生命週期走。
- **實作**：`src/map/selectionRing.{ts,css}`（位置、色、掛載 hook `useSelectionRing`）、`App.tsx`（記錄點擊）。

### 5.5 Layers 主題列、大分類與 L2 群組標題

三層由大到小：**大分類**（例「移動與城市」）→ **主題列**（例「交通 Move」，可收合、有總開關）→ **L2 群組**（例「點位」）。

**主題列（LT1，第二輪拍板）**

- **資料**（2026-10-03 B 段）：`theme.title` 是識別字串（manifest `section.theme`、大分類、各入口清單都拿它當 key），**不拆字**。主題身分是 **(country, title)**（`ThemeDef.country`；2026-10-29 起 title 只需在同一國家內唯一，不同國家可同名）。顯示名稱查 `layerCatalog.ts` 的 `themeName(theme)` → `{ zh, sub? }`（`THEME_NAMES` 依國家分組；新增主題要在所屬國家補一列，`layerConsistency` 測試擋漏列）。舊的 `splitThemeTitle()` 已移除。
- **副標**：台灣、統計、世界用英文；**日本主題用日文**（P3 B），與中文同字也照樣顯示（例「宗教 宗教」「社福長照 社会福祉・介護」），不去重；法國主題用法文（例「通訊 Télécommunications」）。沒有 `sub` 時只顯示中文。他國主題 title 用中文短名（例日本「交通」；與台灣「交通 Move」是不同字串，不同國家之間可同名）。
- **結構**：chevron（`ChevronRight`／`ChevronDown` 14px，`--text-dim`）→ 中文 → 副標小字 → 右側計數 `開啟數/總數` → 總開關（迷你開關，§5.10）。
- **字**：中文 13px（`FONT_SIZE.lg`）semibold `--text-strong`、`FONT_CJK`；英文 10px（`FONT_SIZE.sm`）`--text-dim`、`FONT_CJK`、letterSpacing 0.3、**不轉大寫**；中英 baseline 對齊、gap 6。
- **空間不足**（2026-10-03 收尾修正）：中文主名與計數 `white-space: nowrap`、不縮；**只省略副標**（`text-overflow: ellipsis`），同圖層列 `LayerNameLine`。中文字可在任意字間斷行，不設 nowrap 會先被擠成兩行（例「人口與教 / 育」）。
- **外文介面的圖層主名**（2026-10-12 i18n）：英文、日文名稱通常比中文長，主名**最多換兩行**，超過以 `…` 收尾、`title` 顯示全名；中文原名小字放在主名後、單行省略。中文介面維持上一條不變。
- **計數**：固定 `FONT_DATA` 10px `--text-dim`，**不再依開啟狀態變色**（舊版有開啟時變亮已拿掉）。
- **容器**：sticky 置頂（滾動時黏住直到下一個主題列推走）、上下 `1px` 分隔線、`backdrop-filter: blur(8px)`；padding `8px 4px 8px 12px`。
- **禁止**：整列 `FONT_DATA`；`uppercase`；英文與中文同字級；渲染時自己拆 `theme.title`。

**大分類（P4，2026-10-03 B 段）**

- **資料驅動**：每個入口一份定義 `LayerPanelDef.macroGroups`（`sidebar/layerPanels.ts`，`{ zh, en?, themes }[]`）；面板依陣列順序顯示，主題在清單裡必須按組相鄰（測試鎖住）。沒給就不分。
- **現況**：台灣、日本、法國（圖層入口依國家切換）都沿用全站 6 類（`LAYER_MACRO_GROUPS`＋`THEME_MACRO_GROUPS`，後者同時決定 `THEMES` 排序）；主題屬於哪國由 `layerCatalog.ts` `THEME_SCOPE` 決定。日本 2026-10-26 以前的舊紀錄5 類：行政與人口（行政區、人口）、交通與旅宿（交通、旅宿）、醫療與照護（醫療設施、長照服務、醫療圈）、社會（治安、教育、宗教）、自然與環境（自然保護、世界遺產、水資源、高度與地表）。
- **統計 5 類**（2026-10-03 使用者決定 S-B，依政府統計領域；`STATISTICS_MACRO_GROUPS`）：人口與社會（人口與教育、醫療與長照、犯罪與治安）、經濟與住宅（工作與所得、住宅與不動產）、交通（公共運輸、道路與車輛、交通用地）、土地與環境（農林漁牧、環境與資源）、基準（地圖參考）。原「人口與社會」「交通與運輸」兩個大主題拆成 7 個主題，只動主題／小分組歸屬，圖層 key、資料、manifest 名稱不變；預設收合沿用拆分前（從人口與社會拆出的展開、從交通與運輸拆出的收合）。
- **世界 3 類**（W-A）：沿用台灣大分類名與同一張對照 `THEME_MACRO_GROUPS`（`WORLD_MACRO_GROUPS` 由它派生，不另立一份）：公共生活（全球通訊）、環境與資源（全球氣候、全球環境）、情報（全球情勢、全球海事）；主題不改名，`WORLD_THEMES` 依大分類排序，`WORLD_TAB_THEME_TITLES` 只管 membership 與同類內先後。
- **預設收合**：各國圖層主題與世界主題一律預設收合（日本 2026-10-03 起，原本展開）；切國家時面板重新掛載，收合狀態回到預設；統計見上。

**大分類標題（LT1）**

- 只顯示中文（`macroGroups[].zh`），**9.5px**（刻意小於 L2 的 10px，見 §3.13 例外表）、letterSpacing 1.2、`--text-dim`、`FONT_CJK`；右側 1px 細線拉到底，線色同 L2 群組線（暗 `rgba(255,255,255,0.14)`／淡 `rgba(0,0,0,0.12)`）；padding `10px 12px 4px`、gap 8。

**L2 群組標題**

- **用途**：主題下的子群組（例「點位」「交通用地」）。
- **結構**：中文標題 ＋ 右側 1px 細線拉到底；子項縮排 14px。
- **尺寸**：10px（`FONT_SIZE.sm`）semibold、letterSpacing 0.6、padding `10px 12px 3px`、gap 8。
- **暗／淡**：字 `#9ca3af`／`#4b5563`（= textMuted）；線 `rgba(255,255,255,0.14)`／`rgba(0,0,0,0.12)`。拍板稿為 `--border-soft`，實作取 `BORDER.mid` 較明顯，以實作為準。
- **禁止**：「└」字元縮排；整段 `FONT_DATA`。

**圖層列（2026-10-03 面板統一 A 段，P1／P8）**

- **結構**：icon（14px，開啟時圖層色、關閉時 `--text-dim`，統計列也一樣）→ 名稱（`LayerNameLine`）→ 計數格 → chevron（§5.16）→ 列開關（§5.10）。開啟時列左緣 2px 圖層色。
- **名稱（P2 A，2026-10-03 B 段）**：manifest `name: { zh, alt?, qualifier? }`（`...layerName({ … })` 寫入，`label` 由 `composeLayerLabel` 組成 `中文 外文（限定詞）`，給搜尋、Agent、無障礙名稱用，不手寫）。同一行：中文 12px `--text-strong` → 外文 10px `--text-dim`（空間不夠時**只省略外文**，中文保持完整、必要時換行）→ 限定詞小標籤（9px、1px 邊框、radius 4，例「国土地理院」「2014」「5/10 min」，不縮）。中文口徑（「（每萬人口）」「（縣市）」）屬中文主名，不放限定詞。只拿到 key 的清單（搜尋結果、資料來源、我的）用 `layerDisplayName(key)` 查。
- **計數格兼載入狀態**：有數字就顯示（`FONT_DATA` tabular-nums、`toLocaleString("zh-TW")`，單位另用中文 span）；圖層開著且 `loadingRegistry` 有對應任務時改顯示 10px 小轉圈（`.lr-spin`，`role="status"`、`aria-label="載入中"`，減少動態時不轉）。任務與圖層的對應是盡力比對（`src/lib/layerLoading.ts`：key、kebab key、manifest `sourceId` 開頭），只帶資料集或日期的任務接不到，這類仍只有右上載入條（§5.30）。
- **展開區**：每一列都可展開；展開區最後一行固定是「說明・來源」（收合入口，點開顯示 manifest 說明＋資料來源面板同一張上游資料卡，不另開資料）。統計列的來源說明暫留在統計詳情內（C 段再併入）。
- **鎖定**：半透明、鎖頭取代 chevron、不顯示開關；點列走 App 端權限提示。**站主限定圖層一律此呈現**（2026-11-06 使用者拍板），適用圖層面板、主題、模擬面板、搜尋結果（圖層、資料來源）；不可整個隱藏主題、從模擬面板濾掉或從搜尋結果拿掉。名單只有一份：manifest `topics` 的 `OWNER_ONLY`（`GATED_LAYERS` 由此派生）。
- **同一個列元件的其他用法**（`ListRow`）：資料來源（沒有開關，狀態圖示 ✓／⚙／? 放在開關那格）、Agent 分析結果（群組與結果都是列開關；結果本體預設展開）、衛星群組（等級徽章在名稱後、顆數在計數格、黑白開關在 chevron 後）、我的・收藏／已開啟（列開關直接開關圖層＋收藏星號）、醫療統計群組列（「指標」選單仍在列外，屬 C 段）。
- **禁止**：在清單裡另做一種列；用原生 checkbox 或色點當圖層開關；另設手機名稱或在名稱裡寫筆數（`labelMobile` 已移除，筆數走計數格）；名稱裡放 emoji、全形空白或「└」假裝子項；自己拆 `label` 字串。

- **實作**：`src/components/sidebar/LayerRow.tsx`（`ListRow`、`LayerRow`、`RailToggle`）＋`layerRow.css`、`sidebar/ThemeBanner.tsx`（`ThemeBanner`、`MacroGroupLabel`、`SubGroupLabel`）、`sidebar/ExpandedControls.tsx`、`sidebar/LayerInfoLine.tsx`、`sidebar/LayersPanel.tsx`、`sidebar/layerPanels.ts`、`sidebar/railTheme.ts`（`BG_RAIL`／`BG_PANEL`／`PANEL_BORDER` 已走 token，其餘 rail palette 仍 inline hex，§10.3）；`IconRailSidebar.tsx`（桌機 rail）與 `LayerSidebar.tsx`（手機）只負責外殼與入口切換；`sidebar/layerCatalog.ts`（`themeName()`、`layerDisplayName()`）、`data/layerManifest.ts`（`LayerName`、`layerName()`、`composeLayerLabel()`）。

### 5.6 時間軸（border-left）

- **用途**：與 Agent 協作的活動歷程、即時情報事件列表等「依時間排列的一串」。
- **結構**：清單左側 `1px solid --border-mid` 直線；每筆可有 7px 圓點落在線上；時間戳在右或行首。
- **尺寸**：清單 padding-left 12px；時間戳 `--font-data` 10px `--text-dim` tabular-nums；外框同 popup（8px 圓角、`--surface-strong`）。
- **禁止**：白色實心分隔線；「└」字元；時間戳用中文字型。
- **實作**：`src/research/researchActivity.css`（`.research-activity__history`／`__time`）、即時情報列表（`src/components/intel/`）。

### 5.7 按鈕（C2）

| 種類 | 規格 |
|---|---|
| 一般 | 高 26、padding `0 10px`、`RADIUS.md`、`1px --control-border`、底 `--control-bg`、字 11px／500 `--text-strong` `FONT_CJK`、gap 5、icon 13px |
| hover | 底 `--control-bg-hover` |
| 主要 | 底 `--accent-faint`、框與字 `--accent`、600 |
| 圖示 | 26×26 正方、padding 0、置中；**必有 `title`／`aria-label`** |
| 工具列內 | 框與底透明，hover 才出底（`ToolbarButton`） |
| 小尺寸（控制區） | 高 22、padding `0 8px`、字 10px（`.lpc-btn`）；選中＝主要樣式 |
| focus | `:focus-visible` → `2px solid accent`、offset 2（控制區 offset 1） |
| 停用 | `opacity: var(--control-disabled-opacity)`（0.55）、`cursor: not-allowed` |

- **淡色**：`LIGHT.control*`／`LIGHT.accent*`。
- **禁止**：用 `SURFACE.*` 當按鈕底；自訂一次性按鈕色（例 `#204f43`）；純文字符號當圖示（×、▶）。
- **實作**：`src/components/toolbar/ToolbarButton.tsx`、`layerParamControls.css` `.lpc-btn`、`memberPanel.css`、`mainMapConnection.css`（`button` 規則）。pressed 態未定義。

### 5.8 分段控制

- **用途**：2–3 個互斥選項（即時／歷史、篩選分頁、圖層控制 ≤3 選項）。
- **尺寸**：工具列版高 26、外框 padding 2、gap 2、`RADIUS.md`+1（5px）；控制區版 padding 1、按鈕 padding `4px 7px`、10px、內圓角 3。
- **狀態**：選中 `aria-pressed="true"` → 底 `--accent-faint`、字 `--accent` 600；未選 `--text-muted`；hover 未選 `--control-bg-hover`；停用 opacity .4。
- **禁止**：>3 選項用分段（改選單）；用顏色以外沒有 `aria-pressed` 的選中態。
- **實作**：`src/components/ModeToggle.tsx`（工具列）、`LayerParamControls.tsx` `ControlSegmented`＋`.lpc-seg`、即時情報篩選。

### 5.9 選單（原生 select）

- **用途**：>3 選項（圖層 UX 鐵則 4）。保留原生 `<select>`（無障礙、手機原生選擇器）。
- **尺寸**：高 20、padding `0 20px 0 7px`、`RADIUS.md`、10px `FONT_CJK`、自繪 8×5 箭頭（`--lpc-arrow`）。
- **暗／淡**：底 `--control-bg`、框 `--control-border`；展開選項底 `--control-option-bg`（暗 `#10101b`）／`--light-surface-solid`（淡 `#ffffff`）；`color-scheme` 跟主題。
- **狀態**：hover `--control-bg-hover`；停用 `--control-disabled-opacity`；focus 2px accent。
- **實作**：`layerParamControls.css` `select.lpc-select`（控制項由 `layerParamsSpec.ts` 產生）。
- **例外**：色盤（要畫色條）用 §5.36 色盤選單，不用原生 select。

### 5.10 開關（兩階）

開關只有兩種，依「開的是什麼」選，不另做第三種尺寸（2026-09-29 拍板 S2，圖解 `docs/features/ui-consistency-audit-20260927/toggle-sheet.html`）。

| 階 | 用在哪 | 尺寸 | 開 | 關 | 實作 |
|---|---|---|---|---|---|
| **列開關** | 整層開／關：Layers 主題列與圖層列、統計列、醫療統計群組、Agent 分析結果清單與群組、衛星群組、我的・收藏／已開啟 | 28×16 軌道、12px 圓點（左 2 → 14） | **黑白，依主題**：暗 白軌 `#ffffff`＋圓點 `#111827`；淡 深軌 `#1f2937`＋白圓點 | 暗 `#4b5563`／淡 `#d1d5db` 軌道＋白圓點 | `sidebar/LayerToggleSwitch.tsx`（`LAYER_TOGGLE_PALETTE`） |
| **細項開關** | 一層裡的選項：圖層控制區（顯示站名、光柱…）、底圖選單「顯示地名」 | 20×11 軌道、7px 圓點（左 2 → 11） | 軌道 `--accent`、圓點 `#fff` | 軌道 `--control-border`、圓點 `--text-strong` | `LayerParamControls.tsx` `ToggleControl`＋`.lpc-sw`、`toolbar/BasemapMenu.tsx` `MiniSwitch` |

- **為什麼兩種顏色**：列開關是「整層開關」，用中性黑白比較穩，開很多層時不會一整排彩色；細項用強調藍，標出「這層裡哪些選項有開」。
- **主題**：列開關傳 `isDarkTheme` 即可，預設顏色自己跟著主題；個別顏色 prop 只給特例覆寫，不要各處重抄色碼。
- **動畫與標籤**：transition .15s。細項開關標籤 10px `--text-muted`，開啟時 `--text-default`；≥3 個細項開關排兩欄。
- **無障礙**：`role="switch"`＋`aria-checked`＋`aria-label`。
- **禁止**：用 checkbox 或文字「ON/OFF」；新增第三種尺寸（原規格的 24×14 從未使用，已刪除）；在列開關用強調色或在細項開關用黑白。

### 5.11 圖層控制區（V2 版面）

- **結構**：圖層列展開後，名稱下方一塊控制區，左側 `1px --lpc-line` 直線、padding-left 10、gap 6；每個控制項一列：**標籤＋數值同一行、控件全寬在下一行**（grid `"k v" "c c"`）。
- **尺寸**：標籤 10px `--text-muted` `FONT_CJK`、超長省略；數值 10px `FONT_DATA` `--text-default` tabular-nums 靠右。
- **暗／淡**：`.lpc-theme`／`.lpc-theme--light`（`layerControlThemeClass(isDarkTheme)`）。淡色左線 `rgba(0,0,0,.12)` 不在 token 階上，刻意保留。
- **順序（P5，2026-10-03 B 段）**：**資料篩選 → 顏色 → 透明度 → 大小 → 其他外觀 → 說明・來源**。
  - 類別判斷（`layerParamsSpec.ts` `paramControlCategory`）：控制項寫了 `category` 就照寫的；否則 `palette`＝顏色（熱區／網格顏色）、`multiSelect`＝資料篩選、滑桿標籤含「透明度」＝透明度；其餘查 `CATEGORY_BY_LABEL` 詞彙表（例 年份／類別／定位精度／模式＝資料篩選，配色／著色模式／立體效果＝顏色，大小／寬度／線寬／光點＝大小，高度／3D／光暈／網格大小＝其他外觀）。同一個詞在不同層意思不同時在 spec 寫 `category`（例 `urbanHeat`「顯示」選指標＝資料篩選、`buildingsGba`「顯示模式」＝其他外觀）。
  - 排序在 `buildParamControls` 做（`orderedVisibleParamsSpec`，同類保持宣告順序）；Agent 端 `research/layerControls.ts` 用同一支對位置。spec 陣列、store、overlay 編碼、manifest `params.kinds` 都照宣告順序，不受影響。
  - 寫死在 `ExpandedControls` 的區塊不參與排序：航班模式鈕、`PropertyValueStatisticsDetails`、歷史航跡在控制項之前；「說明・來源」固定最後。統計的期別、指標、細項（C 段）已改成連動選單（§5.37），照類別排在資料篩選；統計的來源與處理紀錄放在「說明・來源」裡。
  - `linkedSelect` 一律歸資料篩選（不必進詞彙表）。
  - 「立體效果」toggle（R6，2026-10-05）歸顏色組：排在資料篩選之後、透明度之前，每個有 Three.js 效果的非移動物件圖層一個，預設關。
  - 統計「呈現方式」（面量圖／比例圓／點密度，2026-11-11；點密度 2026-11-12）`category: 'color'`：同樣排在資料篩選之後、透明度之前；由 `statisticsPresentation.ts` 依 recipe 推導產生，≥2 個選項才出現。被「比例圓與點密度同時只能有一層」改回的層，在新的那一層這一列下方顯示一行說明（`SelectConfig.note`，`.lpc-note`，`role="status"`）。圖例不放這個切換。
  - **比較類**（2026-11-11，比較模式 P1，§5.45）：只在比較模式出現，排在**最前**：「顯示在」左／右／兩側分段控制（§5.8）；不支援的圖層三個選項都停用、下方 `.lpc-note`「比較模式暫不支援，只顯示在左側」。統計層兩側時，原本的期別／細項列標籤改「左側 …」，緊接著是派生的「右側 …」連動選單（同 §5.37 元件，不含指標列）。這些列由 `src/state/compareControls.ts` 從規格派生、只給面板用，**不進 `LAYER_PARAMS_SPEC`／`buildParamControls`**，所以不參與上面的類別排序、詞彙表與 Agent 控制（Agent 照單地圖行為作用在左側）。
  - 護欄：`src/state/__tests__/layerParamsOrder.test.ts`——分不出類（新標籤）就紅：在詞彙表補一列或寫 `category`；輸出名次必須單調不減。
- **禁止**：手寫圖層控制 JSX（一律 `layerParamsSpec.ts` 規格 → `ParamControlList`）；標籤與數值擠在同一字串；為了順序去搬 spec 陣列（排序由類別決定）。
- **實作**：`src/components/sidebar/{LayerParamControls.tsx,layerParamControls.css}`、`src/state/layerParamsControls.ts`。

### 5.12 多選清單

- **結構**：`<details>` summary（chevron＋名稱＋已選數 `FONT_DATA`＋右側「全選／清除」連結 `--link`）→ 兩欄 checkbox。
- **尺寸**：10px；checkbox 10×10、`RADIUS.sm`、框 `--lpc-line`，選中填該類別色 `--cc`（無則 accent）。停用項 opacity .45。
- **實作**：`LayerParamControls.tsx`（multiSelect 分支）＋`.lpc-ms`／`.lpc-chk`。

### 5.13 滑桿 V2＋S1

- **尺寸**：input 高 14、2px 軌道、10px 圓點（`margin-top: -4px`）、圓點外 3px 12% 光暈；已拖段較亮（`--p` 由元件 inline 更新）。
- **色**：`--slider-track`／`--slider-fill`／`--slider-thumb`（淡色 `--light-slider-*`）。
- **狀態**：focus-visible → 圓點 `0 0 0 2px accent`。
- **數值**：`valueText` 由 `splitSliderLabel()` 產生（§6.2）。透明度滑桿顯示的就是實際套用的透明度，不在背後換算（2026-11-10 使用者決定）。預設值依底圖不同時（統計 choropleth 淡 0.55／暗 0.75），使用者沒動過滑桿則換底圖跟著換預設值，動過就保留（`map-layers.md` §3.6 K-4 統計例外）。
- **禁止**：在共用元件以外寫原生 `type="range"`（guard `native-range`）；粗軌道、系統預設藍色滑桿。
- **實作**：全站唯一元件 `src/components/controls/Slider.tsx`＋`slider.css`（`.ctl-range`），見 §5.28；圖層控制 `LayerParamControls.tsx` `SliderControl` 也用它（Phase Q 收斂，舊 `.lpc-range` 已刪）。

### 5.14（已移除）獨立隱藏鈕

- 2026-09-28 使用者拍板移除：原「Hide」／眼睛圖示的功能是「關掉展開中的圖層並收合」，與圖層列的開關＋展開箭頭重複，還多占一列。
- **不要再加回**獨立的隱藏按鈕；關閉圖層用開關、收合用 chevron。

### 5.15 小型圖示按鈕

同 §5.14 規格（20×20、`RADIUS.md`、hover 出底）。任何只有圖示的按鈕都要有 `title` 與 `aria-label`。

### 5.16 Chevron

- **規格**：lucide `<ChevronRight size={12}/>`，展開時 `transform: rotate(90deg)`、transition .15s；或 `ChevronRight`／`ChevronDown` 切換（圖例收合鈕）。色 `--text-muted`。
- **禁止**：`▶`／`▼` 字元（guard `triangle-chevron`）。播放鍵請用 lucide `Play`／`Pause`；升降趨勢的 `▲▼` 成對符號屬資料語意，不算 chevron。
- **實作**：`.lpc-chev`、`LegendPanel.tsx`、`sidebar/LayerRow.tsx`、`sidebar/ThemeBanner.tsx`。

### 5.17 工具列（T2）

- **位置**：右上，單一底板；左上為品牌字標＋座標 HUD（§5.18）。
- **底板**：`SURFACE.strong`（淡 `LIGHT.surfacePanel`）、`1px BORDER.panel`、`borderRadius 7`、padding 3、gap 4、`ELEVATION.lg`；窄寬度整條換行並維持靠右（`marginLeft: auto`）。
- **組成順序**（固定）：即時／歷史分段 ｜ 底圖 ｜ 左右比較（圖示，桌機才有）、分享（圖示）、說明（圖示）、AI（一般，開啟時主要）、**拍攝模式**（主要按鈕）｜ 語言（圖示）、帳號。
- **左右比較**（2026-11-11，§5.45；2026-11-24 改成選單）：lucide `Columns2` 13px 一般圖示按鈕，開啟時 accentFaint 底（`ToolbarButton` `pressed`、`aria-pressed`）；title「左右比較」／「結束左右比較」。點了打開模式選單（§5.45.1「入口」），不直接開關。窄螢幕（手機）不放這顆按鈕，改由標頭「⋯」選單的「兩國切換」進入（§5.45.1）。
- **語言**（2026-10-12）：lucide `Languages` 13px 圖示按鈕，點開 popover 列出「中文／EN／日本語」，目前語系用 accentFaint 底、accent 字標示；popover 樣式同底圖選單（§5.19）。手機不放工具列，收在 ⋯ 選單（§5.29）。實作 `src/components/toolbar/LanguageMenu.tsx`。`｜` 為 1px×16 直線，色 `palette.controlBorder`（暗 `CONTROL.border`／淡 `LIGHT.controlBorder`）。
- **項目**：高 26、圓角 4、icon 13px（§5.7）。
- **拿掉的東西**：Monitor BETA 按鈕（左側 rail「監看模式」保留）、第二排、計數列「flights · ships · 台灣好行」；操作提示移進「說明」。
- **禁止**：在工具列加新的一排或浮動按鈕；把新功能塞成第二個主要按鈕。
- **例外**：§5.43 地圖導航控制（指北針、縮放、定位、比例尺）是工具列外的正式地圖控制項，不受上一條限制（使用者 2026-11-03 拍板）；其他浮動按鈕仍禁止。
- **實作**：`src/App.tsx`（組成）、`src/components/toolbar/{ToolbarButton.tsx,toolbarTheme.ts,LanguageMenu.tsx}`、`src/components/ModeToggle.tsx`、`src/components/auth/UserAvatar.tsx`。

### 5.18 品牌字標與座標 HUD

- 字標：見 §4.2（`FONT_DATA` 700 20px、暗 `#fff`／淡 `#333`、與工具列同列垂直置中，行高 26）。
- HUD：字標正下方；`25.0464, 121.5318 · z12.5 · 仰角 0° · 方位 0°`；10px `FONT_DATA` tabular-nums letterSpacing 0.5、暗 `textDim`／淡 `rgba(0,0,0,0.45)`。
- **第二行游標座標**（2026-11-03，A2，§5.44）：只在桌機、滑鼠在地圖上時出現「游標 25.0418, 121.5654」（WGS84 小數 4 位、緯度在前），字樣同第一行、色 accent（淡色 `LIGHT.accent`）；`mouseout` 消失；量測中也顯示。`position: absolute` 疊在第一行下方，**不撐高**品牌列（否則右上工具列會跟著上下跳）。mousemove 以 rAF 節流，只重繪 HUD（`createCameraHudStore` 的游標訂閱），不重繪 App。手機與拍攝模式不顯示。
- **實作**：`App.tsx`、`CameraHud`。

### 5.19 底圖選單（B3 純圖示）

- **按鈕**：工具列圖示按鈕，地圖 glyph 13px ＋ 右下 7px 色點（當前底圖漸層，`RADIUS.sm`、1px 底板色描邊）；`title="底圖：{中文名}"`。
- **彈出層**：靠右、top `100% + 6px`、底 `palette.popupBg`（暗 `SURFACE.strong`／淡 `LIGHT.surfaceSolid`）、`RADIUS.xl`、`ELEVATION.lg`、padding 4；7 個底圖（純黑、暗色、淡色、衛星、衛星街道、夜間導航、街道）以 4 欄 × 52px 縮圖排列（1:1、圓角 5、選中 2px accent outline＋accent 600 字）、中文名 9.5px；分隔線後「顯示地名」＋迷你開關。底圖地名語言跟著介面語系（中文→繁中 `zh-Hant`、英文→`en`、日文→`ja`；底圖缺譯名時退回當地名稱），主站由 `map/basemapLanguage.ts` 以 `map.setLanguage` 切換（只重抓 tile、不重載 style），嵌入頁／分析卡由 `embed/basemapStyle.ts` 依語系產生 Protomaps 樣式；不得再寫死地名語言。
- **互動**：點外部或 Esc 關閉；`role="menu"`／`menuitemradio`。
- **實作**：`src/components/toolbar/BasemapMenu.tsx`。

### 5.20 拍攝模式（P2）

- **進入**：工具列主要按鈕「拍攝模式」；隱藏所有介面，只留地圖、vignette 與大標。
- **離開提示**：底部置中膠囊「離開拍攝模式 Esc」，平常 opacity 0；滑鼠移動淡入（.3s），靜止 2 秒淡出；`prefers-reduced-motion` 無 transition；點擊也可離開。膠囊 10px `FONT_CJK`、`RADIUS.pill`、半透黑底＋blur 6。
- **大標**：`FONT_DATA` 700 28px（手機 20）、副標 `FONT_CJK` 18px 600。
- **實作**：`src/components/toolbar/CaptureExitHint.tsx`、`App.tsx`（拍攝模式區塊）。

### 5.21 即時情報（H2＋徽章兩公式）

- **外殼**：同 §5.1（H2：eyebrow＋13px 標題＋即時 pill）；中文一律 `FONT_CJK`，時間與數字包 `FONT_DATA` span。
- **徽章兩公式**（`intelTokens.ts`）：
  - **分類** `chipTint(color)`：底＝該色 14% alpha、字＝該色、無框。
  - **程度／狀態** `chipOutline(color)`：透明底、`1px` 該色 50% alpha 框、字＝該色。
  - 共通：10px、padding `3px 5px`（外框版 `2px 5px`）、圓角 3。
- **篩選**：分段控制（§5.8）；事件列表用左線時間軸（§5.6）。
- **禁止**：自訂第三種徽章公式；分類與程度用同一種外觀。
- **暗／淡**：`intel/intelTheme.tsx` 的 `IntelPalette`（`DARK_INTEL`／`LIGHT_INTEL`，淡色一律取自本檔 `LIGHT`）＋ `IntelThemeProvider`／`useIntelTheme()` 分發，由 `IntelPanel` 依 `isDarkTheme` 建 palette；未被 Provider 包住時 fallback 深色。監看模式新版也由 `MonitorPanel` 依底圖主題包同一個 Provider（§5.35 H2，P5 已實作；舊版一律暗）。
- **淡色徽章對比規則**：`chipTint`／`chipOutline` 的底色／框線沿用資料 hue 不變（§3.16 資料色不進 token）；但淡色主題若直接拿該 hue 當「字」色，淺色相（黃、淺綠、青…）對近白面板對比不足。呼叫端改用 `intelTheme.ts` 的 `chipText(color, palette)`：暗色原樣回傳，淡色把 hue 與 `LIGHT.textStrong` 依 45%／55% 混色（`CHIP_TEXT_MIX = 0.55`）。已對 7 個新聞分類、6 個警示分類、4 個嚴重度色、`COLORS.cluster` 共 18 色驗證 WCAG 對比：`chipOutline`（字疊在不透明面板底，對純白量測即精確值）全數 ≥5.32:1；`chipTint`（字疊在「白＋該色 14% alpha」的真實淡底，對比略低於純白版本）全數 ≥5.01:1；兩者最低都是 lifeline `#a3e635`（見 `intel/__tests__/intelTheme.contrast.test.ts`，兩種底各自量測，未達標顏色目前為零）。`GIS_LEVELS`／`SEV_LEVELS` 的分級色另用 `levelColor()` 轉換（白色半透明佔位→中性文字階；與 accent／statusWarn／statusErr 同值→換成對應 palette 欄位；其餘資料 hue→`chipText`）。
- **實作**：`src/components/intel/{IntelHeader.tsx,IntelCard.tsx,IntelFilters.tsx,intelTokens.ts,intelTheme.tsx}`、`intel/alerts/{AlertCard.tsx,AlertSummaryBar.tsx,FeedTabs.tsx}`。

### 5.22 資料來源面板（D1 列內展開）

- **位置**：左側 rail「資料來源」（資料庫圖示，Locations 之後）；取代舊右下浮動 ⓘ 與置中詳細視窗。
- **外殼**：同 Layers：H2（eyebrow「資料」）、搜尋框「搜尋圖層名稱」、狀態篩選分段（「全部 N」＋ ✓／⚙／? 三個狀態圖示與數量，`title` 為中文狀態名）、主題 → L2 群組。
- **列**：共用圖層列（§5.5 圖層列，2026-10-03 起）：圖層 icon＋中文名，英文名小字 `textDim`；沒有開關，狀態圖示（✓ 已接上 `statusLive`／⚙ 派生 `statusDerived`／? 待補 `statusWarn`）放在開關那格；鎖頭圖示表示受限。L2 群組標題用共用 `SubGroupLabel`。
- **展開**：點列在列下方展開上游資料卡，同時只展開一筆（`aria-expanded`）；卡內 Fact 列標籤 10px `muted` 寬 44、值 `textStrong`，代碼類值 `FONT_DATA`；連結 `link` 色。
- **暗／淡**：`DARK_DS`／`LIGHT_DS`（皆取 token）。
- **來源表補位**（2026-11-23）：資料目錄沒有機關＋授權時，卡內加「圖層來源」區塊（機關、授權或「授權未明示」、資料時點、連結），資料取 `src/data/layerSourceInfo.ts`；從 popup 搬來的固定說明（`LAYER_NOTES_DATA`、外國規格層 `popupNotes`）一律顯示在卡內。資料集代號、md 路徑不顯示，只放在標題 `title` 提示。
- **禁止**：顯示 `datasetId` 當標題（§6.3）。2026-10-03 B 段已修掉 2 處 fallback：沒有 catalog 標題時卡片標題改「上游資料集」／「已比對的上游資料集」，代號移到「資料集」事實列（`FONT_DATA`），比對信心印「高／中／低」。
- **實作**：`src/components/sidebar/DataSourcePanel.tsx`、`IconRailSidebar.tsx`（rail 入口）。

### 5.23 圖例收合鈕

- **結構**：圖例面板頂端整列按鈕：chevron（展開 `ChevronDown`／收合 `ChevronRight`，12px）＋「圖例」。
- **尺寸**：padding `6px 10px`、gap 6、10px `FONT_CJK`、透明底。
- **高度上限**：右下停靠區（popup＋圖例）上緣封頂在 `LAYOUT.rightDockTop ＋ --top-bar-shift`（60；手機 52；不跟左側面板的 leftDockTop 一起往下，避免短視窗圖例更擠），不得往上頂出工具列。popup 優先保留自身高度（最多到停靠區高度減 36px，留給圖例標題列）；圖例吃剩下的空間，標題列固定、內容在面板內捲動。
- **禁止**：英文「LEGEND」、大寫。
- **品牌列換行讓位（右上浮動元件，2026-11-23）**：桌機品牌列（品牌＋右上工具列）是 flex-wrap 的一列，窄寬度或長語系時右上工具列會掉到第二行。`App.tsx` 用 ResizeObserver 量右上工具列底邊超出品牌欄底邊多少，寫進 `<html>` 的 `--top-bar-shift`（單行時 0），整列底邊寫 `--top-bar-bottom`；以下右上元件的 `top` 一律寫 `calc(原值 ＋ var(--top-bar-shift, 0px))`：右下停靠區上緣（60）、載入狀態條（60，§5.30）、視野提示卡（88，§5.42）、AI 對話框（88）、Agent 面板鈕（68）、Agent 活動卡（100）、Monitor split dock（56）。單行時位置與原本完全相同；手機與拍攝模式不渲染品牌列，變數移除。新增掛在右上、`top` 依工具列決定的浮動元件也要加這個變數，不得寫死數字。
- **版權列讓位**：右下停靠區 `bottom` ＝ `max(LAYOUT.mapBottomInset, 手機 sheet 高度 ＋ 版權列實際高度 ＋ SPACING.sm)`；英日文窄螢幕版權列折成兩行時圖例自動上移，一行時位置不變（`AttributionBar` 用 ResizeObserver 把高度寫進 `--attrib-bar-h`）。
- **實作**：`src/components/LegendPanel.tsx`、`App.tsx` 右下停靠區。

### 5.24 左下時間軸（TC3 收合＋展開；展開＝TC1 單列）

- **用途**：地圖左下的即時／回放時間軸（`TimelineControls`）與歷史模式時間軸（`HistoricalTimeline`），共用外殼 `TimelineShell`。設計稿：`docs/features/ui-consistency-audit-20260927/timeline-compact-sheet.html` 的 TC1、TC3（Phase R 取代 Phase M 的 TL3 兩列卡片）。
- **底邊位置（共用常數）**：`LAYOUT.mapBottomInset = 64`（`designTokens.ts`）。時間軸（收合與展開）與右下停靠區（popup＋圖例，`App.tsx`）的 `bottom` **都用這個常數**，兩者底邊對齊；改值會同時移動兩邊，不得在任一處寫死數字。64 讓出 Mapbox 右下版權列。實測（1440×900）：時間軸底 836、右下停靠區／圖例面板底 836。
- **收合（預設）**：膠囊寬 270px、高 36、`RADIUS.pill`；底 `--surface-strong`＋`1px --border-panel`＋`ELEVATION.lg`。內容：圓形播放鍵 26px（C2 主要色）→ 目前時間 `FONT_DATA` 15px／600 → 細進度軸（`TimeAxis compact`：只畫基線、已播放段、指針、缺漏斜線；**不畫刻度與標籤**）。
- **展開＝TC1 單列卡片**：寬 590px、高約 44、`RADIUS.xl`。一列排：播放鍵 → 時間（多天時帶日期「9/27 14:00」）→「即時」綠點（僅 live）→ 帶刻度標籤的 `TimeAxis`（撐滿剩餘寬度）→ 倍速 select → 膠囊按鈕：
  - 即時：「9/28 · 1 天」（多天「9/27–9/29 · 3 天」）。點開**向上彈出**面板：前／後一天、原生日期輸入＋星期、「現在」（`aria-pressed`＝即時中）、範圍 select「1 天…7 天」。
  - 歷史：「民國 115 年 9 月」（依粒度到年／月／日）。面板內：民國年／月／日 select（粒度未涵蓋者停用）＋粒度分段「年／月／日」＋資料範圍警示（例「火災資料：111~113」）。房地產開啟時膠囊為「房地產 · 季」，面板內是分段「季／月／週」。
  - 尚無資料（回放游標在「現在」之後）：時間變橘色，另有「尚無資料」小標籤**浮在卡片上方，標籤中線（「無」「資」之間）對齊時間的冒號**（掛在冒號上絕對定位，不佔列內寬度）。不可放進列內：會擠窄 `TimeAxis`，拖曳時刻度對應的時間跟著變，提示在「現在」前後反覆出現／消失。外觀：10px／500 `FONT_CJK`、警示色字、1px 警示色 45% 框、**圓角 3（刻意不在 `RADIUS` 階上）**、padding `1px 5px`、面板底＋陰影（`--tl-surface`／`--tl-shadow`）；卡片上緣再往上 6px（`bottom: calc(100% + 18.5px)`，實測）。只在展開時顯示；只有 `TimelineControls`（即時／回放）有，歷史時間軸不適用（`timeline.css` `.tl3-warnchip`，#397）。
  - GFW 資料缺漏：斜線在兩態的軸上都畫；說明標籤與「跳至可用時段」只在展開時以第二列出現。
- **播放規則**（2026-09-30）：回放播到「視窗結尾」與「現在」取較早者就停，不播進還沒發生的未來；游標已被拖到現在之後時按播放，原地停、不跳回（`useTimeline.ts` `replayPlaybackEnd`、`advanceReplayFrame`）。資料載入完成時的自動播放走 `autoPlay()`：使用者（或套用場景）按過暫停就不自動重啟，要自己按播放；按播放會清掉這個狀態。
- **寬度**：兩態都套 `maxWidth: calc(100vw - 左側偏移 - 312px)`（右側留給右下停靠 popup 280px＋間距）；展開時往右、往上長，底邊不動。
- **展開／收合時機**（純函式 `timelineExpand.ts` `expandReducer`，有單元測試）：
  - 展開理由（hold）：滑鼠在卡片上、鍵盤 focus 在卡片內、正在拖曳刻度軸、日期面板開著。任一成立即展開。
  - 全部解除後進入倒數，**2 秒**（`COLLAPSE_DELAY_MS`）後收合；倒數中任一 hold 回來就取消。
  - 拖曳中（pointer capture，滑出卡片也算）不收；面板開著不收（點卡片外或 Esc 關面板）。
  - 觸控：點膠囊展開，之後同樣走 2 秒倒數。鍵盤：膠囊 `tabIndex=0`、Enter／Space 展開；Tab 進入卡片即展開。
  - 滑鼠點按鈕或拖軸留下的 focus **不算** hold（否則點過一次就永不收）；只有鍵盤帶來的 focus 與 select／input 的 focus 算。
  - 計時器 effect 只依賴狀態機 phase，不依賴 `currentTime`（CLAUDE.md §6）。
  - `prefers-reduced-motion: reduce` 時寬度／圓角無過場。
- **刻度軸**（`TimeAxis`，`role="slider"`＋`aria-valuemin/max/now/valuetext`，兩態共用同一個元素，展開時 focus 不會掉）：高 30；基線 `1px --border-mid`；已播放段 3px `--slider-fill`；主刻度 9px、次刻度 5px；標籤 `FONT_DATA` 9.5px `--text-dim`（兩端貼齊邊緣）；指針 2px `--accent`，不再掛時間標籤（時間已在左側大字，值在 `aria-valuetext`）。
  - 即時標籤規則：1 天主刻度每 4 小時「00 04 … 24」、次刻度每小時；2 天主刻度每 6 小時（日界「M/D」、其餘「HH」）、次刻度每 2 小時；3–7 天主刻度每天「M/D」、次刻度每 6 小時。台北時間固定 +8h 對齊。
  - 歷史標籤：年粒度＝可用民國年；月粒度＝「1月…12月」；日粒度＝該月日數（超過 13 格隔格標，最後一格必標）。房地產＝各季起點「2024Q3…」。
- **操作**：點擊或拖曳（pointer capture，對齊整分鐘）跳轉；鍵盤 ←→ 5 分鐘、Shift＋←→／PageUp／PageDown 1 小時、Home／End 到兩端（歷史軸 ←→ 一格、PageUp／Down 三格）。回放走 `onSeekByProgress`；即時模式拖曳／鍵盤改走 `onJumpToTime`（切到回放並停在該時刻）；即時的播放鍵顯示暫停圖示，按下＝切換為回放。
- **層級**：時間軸根節點 `Z_INDEX.mapOverlay`（10）；日期面板在它的 stacking context 內，因此也在浮動面板（20）之下——刻意接受，不為此寫死數字。
- **手機**：固定展開、不做膠囊（沒有 hover）；維持在頂部時間軸條內，第一列播放／時間／倍速／膠囊，刻度軸換到第二列全寬；面板改往下彈。
- **遮擋判斷**：根節點保留 `data-viewport-occluder="timeline"`（即時）／`data-testid="historical-timeline"`（歷史），`viewportFit` 以此避開時間軸。
- **暗／淡**：觸發 class `.tl3--light` 把 `--tl-*` 別名與 `--accent*`／`--control-*` 指到 `--light-*`。
- **禁止**：原生 `type="range"`；`▶` 字元；英文「Now／LIVE／1d／60x」；等寬字包中文；時間軸或右下停靠區寫死 `bottom` 數字。
- **實作**：`src/components/timeline/{TimelineShell.tsx,timelineExpand.ts,TimeAxis.tsx,timelineAxis.ts,timeline.css}`、`TimelineControls.tsx`、`HistoricalTimeline.tsx`；常數 `designTokens.ts` `LAYOUT`。

### 5.25 層級（z-index）

- **SSOT**：`designTokens.ts` `Z_INDEX` ↔ `tokens.css` `--z-*`，兩邊同值（`src/styles/__tests__/zIndex.test.ts` 強制同值與由低到高的順序）。TS 用 `zIndex: Z_INDEX.modal`，CSS 用 `z-index: var(--z-modal)`。

| 層 | TS／CSS | 值 | 放什麼 |
|---|---|---|---|
| 地圖覆蓋 | `mapOverlay`／`--z-map-overlay` | 10 | 地圖上的標記、選取圈；**左下時間軸（桌機卡片與手機時間軸條）**；右下導航控制柱與手機比例尺（§5.43） |
| 浮動面板 | `floatingPanel`／`--z-floating-panel` | 20 | 左側 rail 面板（Layers、資料來源…）、地震回放、Agent 面板與活動卡、右下停靠 popup＋圖例、桌機會員專區 |
| 工具列 | `toolbar`／`--z-toolbar` | 25 | 右上工具列（T2）、手機標頭（M1）、拍攝模式離開提示、載入狀態條（§5.30） |
| 彈出層 | `popover`／`--z-popover` | 30 | 下拉選單（底圖、帳號、手機「⋯」）、hover tooltip、日本水資源／醫療載入失敗提示（`JpWaterAlert`／`JpMedicalAlert`，在 `LayerHosts` 最後渲染，蓋過選單但在置中視窗之下） |
| 置中視窗 | `modal`／`--z-modal` | 40 | 說明、分享視窗；同層另有 AI 對話浮層（`ChatPanel`）與手機會員專區（見下方 DOM 順序） |
| 提示訊息 | `toast`／`--z-toast` | 50 | 不需要蓋過「資料更新中」遮罩的提示：「網站有新版本」提示（`NewVersionNotice`，AG-10）；需要蓋過遮罩的見特例 |

- **時間軸為什麼是 10**：時間軸屬於地圖控制列，不是面板；左側面板或右下 popup 展開時應蓋在時間軸上面，所以刻意比浮動面板低一層。`TimelineControls`／`HistoricalTimeline`／App 手機時間軸條都寫 `Z_INDEX.mapOverlay` 並附註解。
- **同層靠 DOM 順序，不得寫死數字**：同一層要誰在上面，就調整渲染順序（後渲染者在上），不要改成 21、41 之類的數字壓過鄰居。目前的 modal 層順序（`App.tsx` 最後段）：`ChatPanel` → `MemberPanel` → `InfoModal` → `ShareModal`，維持「說明／分享永遠在對話浮層與會員面板之上、手機會員面板在對話浮層之上」。**不要把這幾個元件往前搬。**
- **特例（維持寫死，已登記）**：

| 元件 | 值 | 理由 |
|---|---|---|
| `LoadingScreen` | 9999 | 啟動畫面，蓋住一切 |
| 資料更新中遮罩（App day-loading overlay） | 1000 | 全畫面半透明遮罩＋進度，需在所有介面之上 |
| `TransientNotice`、私人圖層提示（App `gatedNotice`） | 3000 | 提示訊息必須高於 1000 的資料更新中遮罩（否則被壓暗、模糊）；時間切換時兩者常同時出現 |
| `AdminPanel` | 10001 | 管理者視窗，最高 |
| 圖層 host 錯誤提示（`allenCoralHost`、`coralReefHost`） | 10000 | 私人資料存取錯誤必須可見 |
| `ChartHoverTooltip` | 10050（常數 `TOOLTIP_Z`） | 圖表 hover tooltip 要蓋過所有面板 |

- **尚未歸層（記錄於 guard `raw-z-index` 基準，只能減少）**：`MobileBottomSheet` 40（`layerConsistency` 測試直接比對字面值）、`MonitorPanel` 40、即時情報／衛星面板 30、衛星詳細卡 35、`ManeuverCompareModal` 100、`AirportSelector` 下拉 100、Monitor 看板內部 20／30。之後動到這些元件時順手歸層。
- **元件內部小值**：0–9 的 `zIndex`（sticky 標頭 2、指針 3…）只排兄弟順序，不算全站層級，guard 不計。
- **禁止**：新增 ≥10 的寫死數字（guard `raw-z-index`）；為了壓過某元件改數字而不先確認它屬哪一層。
- **實作**：`src/styles/designTokens.ts` `Z_INDEX`、`src/styles/tokens.css`、`src/App.tsx`（modal 層 DOM 順序）。

### 5.26 左側面板互斥（Z1）

- **規則**：左側浮動面板**同時只開一個**。打開其中一個時，其他已開的自動關閉；只關不開時不做事。
- **適用面板**：本地 Agent、地震回放、即時情報、衛星情報、會員專區（`LEFT_PANEL_KEYS`）。Layers／資料來源等 rail 面板本來就是同一個抽屜，不在此清單。
- **地震回放特例**：地震回放是圖層旗標（`layerVisibility.earthquakeReplay`），可從圖層清單、批次開關、URL 還原、Agent bridge 打開；因此「關掉地震回放面板」＝**關掉該圖層**，App 觀察「剛由關變開」的面板再呼叫既有的關閉 setter。
- **Agent（A1）**：「與 Agent 協作」左側面板只放**配對與連線**（登入、配對碼、連線狀態、本次分析圖層），參與互斥——打開地震回放等其他左側面板時它會收起，Agent 仍保持連線。**執行步驟活動卡**（「最新動作」，`ResearchActivityCard`）掛在地圖容器右上（portal，`top: 100px`＝工具列列底 58＋42 間距，常數 `--research-activity-top`），**不受互斥影響**：只要已配對且有活動就顯示（`activityCardVisible()`，只看活動與拍攝模式），層級 `floatingPanel`，工具列選單（popover 30）蓋在它上面。
- **新增左側面板時**：把 key 加進 `LEFT_PANEL_KEYS` 並在 App 接上開關 state，層級用 `Z_INDEX.floatingPanel`。
- **實作**：`src/state/leftPanelMutex.ts`（純函式 `leftPanelsToClose()`＋測試）、`src/App.tsx`。

### 5.27 置中視窗（modal）與分享欄位

**置中視窗**（說明 `InfoModal`、分享 `ShareModal`）

- **層級**：`Z_INDEX.modal`；遮罩 `inset: 0`、半透明黑底，點遮罩關閉。
- **標頭**：H2（§5.1）——padding `10px 14px`、eyebrow（「說明」「分享」）＋13px bold 標題、下方 `1px --border-panel`；關閉鈕 lucide `<X size={14}/>`、24×24、`RADIUS.md`。
- **語言切換**（說明視窗）：分段控制「中文／EN／日本語」（§5.8，選項讀 `LOCALES`），高 24、padding 2、gap 2、`1px` 框；選中底 `COLORS.accentFaint`（淡 `LIGHT.accentFaint`）。不用「ZH／EN」英文縮寫。
- **卡片**：底 `CONTROL.bg`、框 `BORDER.soft`、`RADIUS.lg`、padding `12px 14px`；需要強調時左側 3px 色條。
- **按鍵標籤 `kbd`**：`FONT_DATA` 9.5px 600、透明底、1px 框、圓角 3、padding `1px 4px`。
- **內文**：`FONT_CJK`；容器不得設 monospace；不用 `uppercase` 與 `▶` 說明文字。
- **尺寸**：說明視窗桌機 `min(920px, 92vw) × min(680px, 88vh)`，手機 `100vw × 92vh` 由下緣出現。

**分享欄位對齊**

- **版面**：每個欄位（連結、嵌入 HTML）用 `grid-template-columns: 1fr auto`：左值欄、右複製鈕。
- **值欄**：`FONT_DATA` 10.5px（§3.13 例外）、`--control-bg` 底、`--control-border` 框、圓角 4。
- **複製鈕**：C2 一般樣式＋`Copy` 圖示，**固定寬 74px**，讓「複製」↔「已複製」切換時版面不跳動；成功 2 秒內改主要樣式（accentFaint 底、accent 框字、600）；失敗時自動選取文字方便手動複製。
- **規則**：任何「文字會在兩種長度間切換」的按鈕（複製／已複製、開始／停止）都給固定寬度或最小寬度。
- **實作**：`src/components/InfoModal.tsx`、`src/components/ShareModal.tsx`。

**統計多年份並排**（`StatisticsSmallMultiples`，2026-11-11；2026-11-12 改版面 b：年份勾選列＋最多 4 張大圖）

- **尺寸與標頭**：桌機 `96vw × 92vh`、手機（≤640px）`100vw × 92vh` 由下緣出現；eyebrow「多年份並排」＋圖層標題。
- **年份勾選列**：標頭下一列年份 chip（C2 底、`--font-data`；選中＝accent 框＋`accentFaint` 底＋勾號），右側「已選 n／4」＋「清除」。最多 4 期，滿了其餘 chip `aria-disabled`、點了出現 `--status-warn` 提示（`role="status"`，3 秒消失）。預設＝最早、最新與平均分布的中間兩年（不足 4 年全選）。年份多（最多 45 年）時 chip 換行、超過約三列在列內捲動；手機改單列橫向捲動。chip 文字只寫年份，完整期別放 `title`／`aria-label`。
- **說明與圖例**：勾選列下一句由實際期別產生的說明（例「最新一期為 8 月底，其餘為各年年底。」；各期一致就不顯示），不在個別圖上標「期別不同」；之後一列橫排共用圖例（色階、門檻、透明度與主地圖相同；手機在大圖上方）。主地圖圖例不增加任何項目。
- **大圖**：canvas（邊界簡化基準寬 1000），**不另開 Mapbox 地圖**；依可用空間比較排列取圖最大者（4 期比 4×1 與 2×2、3 期比 3×1 與 2×2）。1440×900 時 4 期為 4×1、每張約 329×441。手機 1 欄全寬、整窗捲動。金門、馬祖以同比例尺細框移到左上角海面。
- **圖標頭**：只寫年份（完整期別放 `title`）；目前期別標「目前」；邊界版本不同用 `--status-warn` 小字；非目前期別右側「切到主地圖」小鈕（lucide `MapPinned`），點圖本身不切換。
- **同步描邊與數值**：滑鼠移到任一張圖，所有圖同一區以 accent 描邊（外圈 `--sm-halo` 暈）；點一下固定、再點同一區取消。每張圖下方顯示區名、數值＋單位、與最早一期的差（最早一期寫「比較基準」）；缺值、未發布、不適用一律寫明，不寫 0、不留空，任一端無值時寫「無法與 {年} 年比較（原因）」。區名只用邊界的區名（現有資料沒有鄉鎮→縣市對照，不顯示縣市）。
- **狀態**：每張圖各自顯示「載入中…」「載入失敗：原因」＋「重試」，不擋其他年份；只載勾選的期別、同時最多 2 份，走 loadingRegistry。
- **鍵盤**：開窗聚焦關閉鈕、Tab 鎖在視窗內、Esc 關閉（不連帶關 popup）、關窗（含「切到主地圖」）焦點還給開啟鈕；開啟鈕重繪或開窗時沒拿到焦點（Safari）則依 `data-small-multiples-open` 找回。地圖區目前只支援滑鼠／觸控選區。

### 5.28 共用滑桿（controls/Slider）

- **唯一的原生 range 元件**：`src/components/controls/Slider.tsx`，樣式 `slider.css` `.ctl-range`（規格同 §5.13 S1）。其他檔案不得寫 `type="range"`（guard `native-range` 白名單只剩本元件）。
- **使用者**：圖層控制（`LayerParamControls` `SliderControl`）、地震回放、情報回放、bbox 工具、研究頁、Jev 篩選頁、Agent 面板分析結果透明度。
- **API**：`value`／`min`／`max`／`step`／`onChange(number)`／`ariaLabel`／`ariaValueText`；已拖段比例 `--p` 由元件計算。
- **主題**：預設吃 `--slider-track`／`--slider-fill`／`--slider-thumb`（暗色）。有自己主題系統的呼叫端傳 `trackColor`／`fillColor`／`thumbColor`／`accentColor` 覆寫（圖層控制傳 `var(--lpc-*)`、情報回放傳 intel palette）；或像 Agent 面板一樣在淡色容器上重設 `--slider-*` 為 `--light-slider-*`。
- **容器通用 input 樣式**：`.ctl-range` 自帶 `padding: 0; border: 0`，不會被 `.xxx input { padding; border }` 之類的容器規則撐開；呼叫端不要再為 range 另寫覆寫規則。
- **實作**：`src/components/controls/{Slider.tsx,slider.css}`。

### 5.29 手機標頭（M1）

- **位置**：手機版頂端全寬，高 44（加 `safe-area-inset-top`），`Z_INDEX.toolbar`；底 `SURFACE.strong`（淡 `LIGHT.surfaceStrong`）＋`backdrop-filter: blur(12px)`、下緣 `1px palette.borderPanel`；padding `0 8px`、gap 4。
- **左側**：品牌縮寫「MTP」（`FONT_DATA` 13px 700、letterSpacing 1.5，§4.2 品牌例外）＋座標 HUD（9px `FONT_DATA` tabular-nums、`textDim`、單行省略）。
- **右側外露**（固定順序）：AI（開啟時主要樣式）→ 拍攝模式（C2 主要）→ `⋯` 更多 → 帳號。按鈕 30×30、圓角 6（`RADIUS.lg`）、icon 16px。
- **`⋯` 選單**：向下靠右、寬 190px、padding 4、`RADIUS.xl`、`Z_INDEX.popover`；列 padding `7px 8px`、icon 15px、12px `FONT_CJK`；開關類項目 accent 字＋600＋`aria-pressed`。內容：說明、分享、3D／2D 切換（右側附目前值）、本地 Agent（僅 DEV）、會員專區。點外面或 Esc 關閉。
- **禁止**：在手機標頭再加外露按鈕（新入口一律收進 `⋯`）；第二排。
- **實作**：`src/App.tsx`（手機分支、`mobileIconButtonStyle`）、`src/components/toolbar/MobileMoreMenu.tsx`、`src/components/auth/UserAvatar.tsx`（`compact`）。

### 5.30 載入狀態條

2026-09-28 拍板（比較頁 `docs/features/ui-consistency-audit-20260927/loading-status-sheet.html` 的 S1）。取代舊的 `LoadingIndicator`（英文大寫「LOADING」卡片、`top 110px`、z-index 1000，和 Agent 活動卡重疊、一閃即逝）。

- **位置**：工具列正下方、貼齊工具列右緣：桌機 `top 60px`、`right 16px`（工具列底約 52、Agent 活動卡頂 100，放在兩者之間）；手機 `top 52px`、`right 10px`；Monitor split 時讓到 dock 左邊。層級 `Z_INDEX.toolbar`。拍攝模式不顯示。
- **外觀**：單行，高 22、padding `0 9px`、`RADIUS.lg`；底 `SURFACE.strong`＋1px `BORDER.panel`＋`ELEVATION.lg`＋`blur(12px)`（淡色用 `--light-*`）。10px `FONT_CJK`；項數 `+N` 用 `FONT_DATA` tabular-nums、`textDim`。圖示 10px：載入中＝accent 細圈轉動、完成＝`statusLive` 勾、失敗＝`statusErr` 三角。
- **文案**：「載入中 · 名稱」＋`+N`（同時進行的其他項數）；「已載入 · 名稱」或「已載入 N 項」；「載入失敗 · 名稱」（名稱也用錯誤色）。不用英文、不用大寫、不逐項列出。
- **節奏**（`src/lib/loadingStatusController.ts` 的 `LOADING_STATUS_TIMING`）：

| 規則 | 值 |
|---|---|
| 出現前延遲（這段內就完成的任務不顯示） | 150ms |
| 「載入中」最短停留 | 600ms |
| 全部結束後合併等待（這段內有新任務就算同一批） | 300ms |
| 「已載入」停留，之後淡出 | 2 秒；淡出 0.5 秒（出現 0.22 秒） |
| 失敗停留 | 4 秒 |
| 時間軸、地震回放、歷史軌跡播放中 | 只顯示「載入中」，停下後才顯示「已載入」 |
| 換任務 | 只換文字（0.16 秒淡入），框不重跑出現動畫 |

- **失敗怎麼判定**：`withLoading` 的 Promise reject，或 Supabase 回傳 `{ error }`，都算失敗（`loadingRegistry.end(id, true)`）。`keepLoadingUntilMapIdle` 的逾時保底不算失敗。
- **減少動態**：`prefers-reduced-motion` 時不位移、不轉圈，只淡入淡出。
- **實作**：`src/components/LoadingStatus.tsx`＋`loadingStatus.css`；事件來源 `loadingRegistry.subscribeEvents()`。
- **禁止**：另做一個右上載入提示；用 z-index 1000 壓過面板；載入一結束就立刻讓提示消失。

### 5.31 Agent 處理中光暈

2026-09-28 拍板（同一比較頁的 A1）。Agent 執行步驟（`working`／`presenting`）時，地圖四周加一圈很淡的強調色內光暈，告訴使用者系統正在處理。

- **顏色**：`--accent`（淡色底圖由 `.research-activity-position--light` 換成 `--light-accent`）；內陰影 `inset 0 0 40px` 22%＋`inset 0 0 110px` 10%。不用白色（舊版在淡色底圖上是一圈白邊）。
- **動態**：節點常駐，只切換 class：淡入 0.6 秒、淡出 0.9 秒；**不忙碌 1.5 秒後才熄**（`GLOW_LINGER_MS`），步驟之間短暫不忙碌時不會熄滅再亮起。不做無限循環的明暗閃動。`prefers-reduced-motion` 時不做過渡。
- **實作**：`src/research/ResearchActivityCard.tsx`（`useLingeringFlag`）、`researchActivity.css`。
- **Agent 自動鏡頭縮放上限**（2026-10-09 使用者決定維持）：Agent 自動 fit 範圍時縮放上限固定 16（`src/research/viewportFit.ts` 的 `CAMERA_MAX_ZOOM_CEILING`）；只限制自動 fit，不限制使用者手動縮放。

### 5.32 地圖圖例（legendKit）

2026-09-28 拍板（`map-layers.md` §4.2，LG-1–LG-12）。新圖例一律用 `src/components/legend/legendKit.tsx`，不再手寫色票尺寸。

- **結構**：`LegendTitle`（標題）→ `LegendRow`（色票＋標籤）→ `LegendNote`（註記、方法）。機關、授權、data.gov.tw 代號、資料日期放圖層「說明・來源」（§5.22），圖例只留色階、符號、單位、縮放提示與涵蓋限制（2026-11-23）。組間距 10、列間距 2–4、色票與文字間 6。
- **標題**（LG-11）：`<LegendTitle zh="醫療據點" en="Medical" />`：中文 10px 600 `textStrong`，英文 9px `textDim`、不轉大寫，中文在前。不要再寫「MEDICAL 醫療據點」或「污染嚴重度 SEVERITY」。
- **色票**：`SwatchDot` 10px 圓＋1px 底圖色描邊（LG-1）、`SwatchSquare` 12×10 圓角 2（LG-2，`outline` 為框線面）、`SwatchLine` 20px 線段含虛線（LG-4）、`SwatchSteps` 分級列＋分界數字（LG-3）、`SwatchGradient` 漸層條（LG-8）、`SwatchHatch` 缺值單向細斜線／遮蔽交叉斜線（LG-7）、`SwatchArrow` 14px 方向箭頭（LG-6，與地圖 SDF 箭頭同形狀，R6 段 3 移動物件平面模式）。
- **色票參數**（R4 補）：`SwatchDot` 可帶 `stroke`／`strokeWidth`（地圖描邊是資料編碼時照畫，例：設施狀態框）與 `glow`（即時光暈）；`SwatchSquare`、`SwatchGradient` 可帶 `stroke`（面外框，分級面／網格用 `mapSeamColor(isDark)`，與 R3a 地圖細縫同源）；`SwatchLine` 可帶 `opacity`。
- **色票同源**（R4）：色票顏色一律 import 與地圖 paint **同一個常數**（`src/map/layerPaintColors.ts`、各 `src/data/*Types.ts`），不在 `LegendPanel.tsx` 重抄色號；地圖暗淡不同色時，圖例依 `isDark` 取同一邊。
- **主題**（LG-12）：文字色只用 `useLegendTheme()`（`DARK_LEGEND`／`LIGHT_LEGEND`），不直接用 `COLORS.*`。文字色取 `COLORS`／`LIGHT`；暗色 `bgSubtle`、`border` 目前是 inline rgba（§10.3）。
- **尺寸常數**：`LEGEND_SWATCH`（點、方塊、線、分級、漸層、斜線、icon 14、間距 6）。`SwatchDot`／`SwatchSquare` 預設不透明度 0.9。
- **合成色（LG-14，2026-11-10）**：面圖層的 `SwatchSquare`（實心、呼叫端未傳 `opacity`）與 `SwatchSteps` 在 `LegendFillOpacityCtx` 內時，畫「色 × 圖層目前填色透明度 × 底圖陸地色」的不透明合成色，加 1px `border`，跟透明度滑桿與底圖即時變；`LegendPanel` 依 overlayRegistry 自動提供透明度，統計圖例自己提供。查不到透明度（表達式、hook 自建、3D）維持原色票。規格 `map-layers.md` §4.2 LG-14、§3.9。
- **暗底提亮同步（C-4，2026-11-10）**：registry 點／線在暗底被 `darkContrast` 提亮過的顏色，`LegendPanel` 以 `LegendLiftCtx` 提供「原色 → 地圖色」對照，`SwatchDot`／`SwatchLine` 自動換色；手寫色票改用 `useLegendColorMapper()`。點色票外環用 `LegendPalette.pointRing`（同地圖點描邊 P-2：暗 `#e5e7eb` 0.45、淡白）。類別無語意的新配色取 `MAP_CATEGORICAL`（map-layers §3.9 C-5）。
- **大小（LG-5）**：`LegendSizeRow`（點大小三圓並排＋標籤）、`LegendNestedCircles`（三圓底邊對齊套疊、圓頂細線拉到右側數值；`fill` 實心／`ring` 空心圈，直徑＝地圖實際直徑；統計比例圓用，`map-layers.md` §3.10）。統計點密度的圖例不畫大小：一列 `SwatchDot`（該指標色階最深一級）＋「一點＝N 單位」，下面兩行說明「點的位置為區內隨機，不代表實際地點」「不足一點的餘數依區代碼固定機率進位…；觀測值 0 不撒點」，固定門檻說明換成「一點代表的數量依本期全圖總量取 1／2／5×10ⁿ」。點密度的點不是資料點位，地圖上的點半徑隨縮放變化屬 R2 例外（使用者 2026-11-12 決定；`map-layers.md` §3.10），圖例的點樣本維持 `SwatchDot` 固定尺寸。數值用 `LegendNum`，量級與單位用 CJK 字型。
- **尚無元件**：LG-6 icon（除方向箭頭）還沒有共用元件，逐層做時補。
- **字型**（LG-10）：面板容器 `FONT_CJK`；數字、分界、單位用 `LegendNum`（`FONT_DATA`＋tabular-nums）。
- **精簡版**（LG-9）：`LegendPanel` 的 `compact`（停靠 popup 開著時）會讓 `LegendNote` 不顯示；色階、分界、單位不可收。
- **比較模式**（2026-11-11，§5.45）：圖例仍只有一個面板。統計層兩側且右側另選了期別／細項 → **合成一份圖例**（2026-11-12 使用者選定）：指標名＋單位＋色階說明一次；「左：期別・細項」「右：期別・細項」各一行（側別小標 10px 600 `textStrong`）；色階門檻與配色相同只畫一組色票，不同就「左側」「右側」兩排色票並列（兩欄等寬，各帶同款小標）；狀態列、出典與註記只出現一次，預設收合成「說明 ›」——`<button aria-expanded>`，11px `textMuted`，lucide `ChevronRight` 10px 展開時轉 90°（同 §5.5 圖層展開區「說明・來源」那顆）。只畫一側的**統計層**在圖例末加 `LegendNote`「只顯示在左側／右側」（古地圖等其他圖例不加，側別看圖層列標籤）。比例圓左右期別不同時，兩張地圖與圖例共用較大的參考值；點密度同理共用較大的「一點＝N」。其他圖層圖例照舊。實作 `src/components/compare/CompareStatisticsLegend.tsx`（`StatisticsLegend` 包著用；`MergedCompareLegend` 用 `StatisticsLegendView` 的 `part` 拼成）。
- **禁止**：手寫 `width／height` 色票（ratchet 只准減少）；英文大寫標題；在圖例裡用 `FONT_DATA` 包中文。
- **實作**：`src/components/legend/legendKit.tsx`；地圖側缺值斜線 `src/map/mapStyleScale.ts` `hatchImageData()`，圖例與地圖同一組顏色。

### 5.33 開站畫面（W2 城市脈動＋M2 機關展開）

- **用途**：第一次打開網站、地圖還沒畫好之前的全螢幕畫面；只出現一次，之後的載入都走 §5.30 載入狀態條。
- **開頭**：台灣輪廓淡入 0.7s，品牌字與狀態列 0.3s 後淡入 0.5s；城市脈動等淡入完成才開始（試過由小彈出，不自然，改淡入）。
- **等待（W2）**：底色 `SURFACE.app`（淡色 `--light-surface-solid`，依開站 URL 的 `style` 決定）。中間是台灣本島＋離島輪廓（澎湖、金門、馬祖、綠島、蘭嶼、小琉球、龜山島；不含東沙、太平島、釣魚台），填 5% 強調色（淡色 6%）、0.5px 強調色描邊，輪廓整體不透明度 0.75。九個城市點由北往南依序亮起並擴出波紋：馬祖、台北、新竹、金門、台中、花蓮、澎湖、台南、高雄。
- **版面（2026-09-29 以調整工具定案）**：本島高 `19vh`；**本島外框中心**對齊視窗中心再往上 `4.5vh`（X 0）；城市點直徑 5.8px（以 900px 高視窗為準，隨高度等比）；波紋放大 ×6；一輪 2.2s；不顯示城市名稱。本島下緣再往下 `3.5vh` 放品牌字「MINI TAIWAN PULSE」（`FONT_DATA` 700、`clamp(11px, 2.08vh, 20px)`、字距 0.3em、不透明度 0.85、PULSE 用強調色）與狀態列。
- **狀態列**：與 §5.30 同款（高 22、`--font-sm`、`SURFACE.strong`、`BORDER.panel`、`RADIUS.lg`）；文字「載入地圖」→「✓ 完成」。**文字中心對齊中線**（「入」「地」之間），圖示掛在左側，不計入置中。
- **收尾（M2）**：地圖就緒 → 「✓ 完成」停 0.4s → 遮罩淡出 0.45s（內容同時放大 1.04）→ 主畫面元件從邊界彈入：側欄從左、工具列從上、時間軸從下、左上標題最後落下，`cubic-bezier(0.34,1.56,0.64,1)` 0.85s，依序延遲 0／0.12／0.24／0.36s；側欄圖示 0.4s 逐一放大彈出（延遲 0.4–0.7s）；開站時已開著的圖層面板等側欄圖示彈完，延遲 1s 再從側欄旁淡入滑出（0.4s，2026-10-20 使用者要求）；整段約 1.6s（2026-09-29 依使用者要求比初版慢約 0.5s）；工具列與時間軸到位時閃一下強調色光暈（像機關卡住）。
- **做法**：`<html data-boot="wait|enter">` 控制（`src/main.tsx` 在 render 前先設 `data-boot="wait"`），要參與進場的元件只標 `data-boot-part="rail|toolbar|timeline|title|panel"`，不必接 props；進場結束後移除 `data-boot`。30 秒還沒就緒直接跳到淡出。
- **減少動態**：不跑波紋與彈入，只淡出。
- **開站加速（同一輪）**：地形（DEM）只在傾斜視角時才載入（`src/map/MapView.tsx` `ensureTerrainIfTilted`，傾斜後不再移除），正俯視開站不再等 DEM 圖磚。
- **禁止**：假進度條、log 終端框、漸層光暈進度（舊版已移除）；在開站畫面加入即時數字（開站時還沒有資料，會變成假數據）。
- **實作**：`src/components/LoadingScreen.tsx`、`src/components/boot/`（`bootSequence.ts` 規格與時間、`taiwanOutline.ts` 輪廓資料、`bootScreen.css`）、`src/App.tsx`（`bootPhase`）、`src/main.tsx`。設計稿：`docs/features/ui-consistency-audit-20260927/boot-*-sheet.html`、`boot-w2-tuner.html`。

### 5.34 分析卡片頁（`/card/<slug>`）

#394 上線、#399 修數值格式。本節只記現況，視覺細節尚未逐項稽核。

- **用途**：Agent 分析結果的分享卡片；獨立頁面，也在與 Agent 協作面板裡當草稿預覽。卡片版式依 `docs/features/viz-library/DECISIONS.md` §6 E1（直式 4:5）。
- **入口**：`card.html`＋`src/card/main.tsx`；`/card/<slug>` 由 vite 開發外掛與 nginx `location ^~ /card/` 導到 `card.html`。地圖用 **MapLibre**（不載 mapbox-gl）。
- **版面**：卡片最寬 480px、`aspect-ratio: 4 / 5`（寬 ≤ 420px 時取消比例）；上方地圖 5:3，下方標題、期間、數字、長條、但書、來源、頁尾。草稿預覽以 `--card-scale: 0.72` 等比縮小。
- **token**：`card.css` 顏色、字級、間距、圓角、陰影全部用 `tokens.css` 變數（卡片底 `--surface-solid`、`1px --border-panel`、`--radius-xl`、`--elevation-md`；圖例底 `--surface-strong`；但書 `--status-warn`；品牌字 `--accent`）。
- **地圖**：配色取 `vizSpec` 暗色組（與主站分析結果同一套取色規則）；圖例色票 12×8；地圖標籤 11px（點）／12px（面）、halo 1.2／1.4（字型 `LABEL_FONT`，與 map-layers T-1／T-2 不同，待確認是否要對齊）。
- **暗／淡**：**只有暗色**（`CARD_THEME = "dark"`），與 §1「暗／淡並行」不一致，列在 §10.3。
- **實作**：`src/card/`（`CardApp.tsx`、`AnalysisCard.tsx`、`CardMap.tsx`、`cardStyle.ts`、`card.css`）。

### 5.35 監看模式卡片

2026-10-01 拍板（比較頁 `docs/features/monitor-restyle/picks.html`，代號 A1／B1／C3／D3／E3／F3＋雙主圖／G2／H2／I2／K1）；實作分階段見 `docs/features/monitor-restyle/README.md`「實作順序」。盤點與證據同目錄（2026-09-30）。

**實作狀態**：P1 完成（卡片殼、標題列、面板標頭中文化、窄格不溢出、新舊版切換）；P2a 完成（監看字級 S13）；P2b 完成（共用數值列與走勢，上半部、災害四卡、食品、加權指數、公衛、在監）；P3 完成（8 張多指標卡）；P4 完成（來源新鮮度、缺值修正，見下「新鮮度實作」）；P5 完成（淡色版，見下「主題（H2）」）；P6 未開始。活的元件頁 §13。

- **監看字級 S13**（2026-10-01 使用者在 `docs/features/monitor-restyle/fonts.html` 選定；只用在新版監看模式）：最小 13px。新版取消內容整體放大 1.15（舊版保留）。

  | 角色 | px | 變數 |
  |---|---|---|
  | 軸上日期、英文小字、來源列、角標 | 13 | `--mon-f-cap` |
  | 小節標、KPI 標籤、資料時間、pill | 13 | `--mon-f-label` |
  | 正文、清單、單位 | 14 | `--mon-f-body` |
  | 卡片標題 | 16 | `--mon-f-title` |
  | KPI 數值 | 19 | `--mon-f-kpi` |
  | 主數字 | 24 | `--mon-f-main` |

  行高：卡內預設 1.45（`.mtp-mcard`），卡內區塊間距 10px；主數字等自訂行高的不受影響。

  實作：`monitorFont.ts`（`MON_FONT_PX`、`MF`、`fs(v2, legacyPx)`：≤9.5→cap、≤10.5→label、≤12.5→body、≤15→title、≤21→kpi、≥22→main；≥36 的一次性大字原樣）、`monitorCard.css` 變數。全站 7 階（§3.13）不變；監看以外（即時情報面板等）不受影響。

- **新舊版切換**：面板標頭「新版／舊版」，預設新版，存 localStorage `mtp-monitor-style`；舊版是改版前畫面原樣，供對照或退回。各卡以 `useMonitorV2()` 分支，**舊版樣式值不改**。
- **資料時間來源**：卡片用 `useMonitorCardHeader({ time, timeText, state })` 送到標題列；由 MonitorPanel 組裝的格子用 `<MonitorCardTime>`。一律送**資料本身的時間**（觀測、發布、報表日），**不送瀏覽器收到回應的時間**。新聞四格＝新聞管線彙整時間（RPC `aggregated_at`＝`live.news_events_daily.refreshed_at`，每 30 分彙整、凌晨也會前進；migration 425），最新一則發布時間已超過 12 小時則改用發布時間判斷並在卡底寫「收集可能停了」；環境輻射＝有回報站的最新觀測時間（停報站不算）。拿不到資料時間的格子不顯示時間：警訊整合（警報 RPC 只回計數）、災防觀測（寫死的 YouTube 影片，無資料時間）。
- **固定高格補償**：多了標題列與 S13 字級後，上半部固定高格子依 1920／1496 實測加高、其下格子順移，左右兩欄仍同止（`MonitorPanel.tsx` `V2_ADJUST_*`）：split 警訊 8、熱區 6、信號分級 6 列（新聞事件讓出 1 列，清單本來就捲動）；dock 新聞 15、警訊 9、熱區 6、時間軸 10、信號分級 5 列。

- **用途**：監看模式（Monitor）split／dock／wall 裡的每一格看板。改版前 `MonitorPanel` 只排位置不畫框，24 格各自手刻（3 種框、5 種標題、9 種主數字字級、5 套時間序列、約 20 處缺值畫成 0）。
- **不新造通用 Card**（§11 KEEP OUT）：把既有 `HazardShell`（＋`Metric`／`MetricRow`／`Note`／`MetaRow`）升格成監看卡標準殼，`Widget`／`SectionLabel` 收斂進去。
- **卡片殼（A1）**：`MonitorPanel` 統一畫框，各卡不再自畫；`1px BORDER.panel`、`RADIUS.lg`、padding `10px 12px`；標題列是卡的第一列。不再有框外段落標、無框卡、卡內第二層英文標題、個別卡片額外 `zoom`。
- **尺寸階（B1，僅適用 split 佈局）**：格寬 小 1/3（w4）／中 1/2（w6）／全寬（w12）；圖高 迷你 24（列內）／標準 48（卡內主圖）／大 96（全寬主角圖）。圖一律寬 100% 隨格子伸縮，不寫死 px。dock／wall 的現有卡寬（`MONITOR_LAYOUT` 的 w2／w3／w5／w7 等）**尚未定義尺寸階**：先沿用各自現行寬度，圖高三階與其他規則照常，待另案分級；因此下方「窄格規則」的逐格驗收也只涵蓋 split 的 w4／w6。
- **標題列（C3）**：13px bold 中文標題＋9px `textDim` 英文名（§6.1 小字附註）；右側資料時間 10px `FONT_DATA`（當日 `HH:MM`、跨日 `MM/DD`）；只有異常才在時間前加 `chipOutline` pill。窄格放不下時**先隱藏英文名**，中文標題、時間、pill 必留。不用英文大寫；面板標頭照 §5.1（`MONITOR`／`BETA`／`SITUATIONAL AWARENESS` 一併中文化）。
- **數值列（D3）**：一格一個主數字＋其餘指標 KPI 列（標籤在上）＋副資訊。字級依 S13：主數字 24、KPI 19、標籤與副資訊 13（原提案 22／18／10 已由 S13 取代）。單位照 §6.2；漲跌色依領域（股市紅漲綠跌，其他依好壞）。
- **走勢圖（E3）**：連續量（指數、比率、人數、MW）用折線＋淡面積＋最新點＋首尾日期；計數（次數、件數、架次）用柱。缺值：折線斷開並在缺段畫斜線帶（與地圖缺值斜線同語彙）／柱為灰色短樁；0＝底線。由擴充 `TimeseriesSparkline`＋`HazardTrendBars` 的同一個走勢元件出，不再手刻 SVG／CSS 柱。
  - **時間軸（日曆軸）**：加權指數等交易資料的走勢用**日曆時間軸**，休市日不補點、休市超過 10 天才在線上斷開（`PressureRing` 的 `gapSec = 10 * 86400`，只有春節等超長假會斷；一般 3–9 天連假仍連線），符合「不捏造日期」；不改成只排交易日的序列。
- **共用數值列與走勢（P2b 實作）**：`MonitorMetric.tsx`（`MonitorMetric` 主數字／`MonitorKpis`／`MonitorSub`／`MonitorNote`，由 `HazardCards` 私有元件升格）；`monitorChart.ts` `MON_CHART_H`；`TimeseriesSparkline`、`HazardTrendBars` 的 `heightTier`（圖區高度，只在新版生效）。新版折線：缺口斜線帶、最新值圓點、上留白 10（有單位 18，單位字放留白裡）、Y 軸字最多底中頂三個（圖區 < 60 只留底頂）。資料是時段桶或只有序列、沒有時間戳時（警訊 24 小時、公衛週次）保留原圖，只對齊圖高、字級與首尾標籤，不捏造日期；類別堆疊（時間軸）與異常日區帶（食品）也保留原圖。
- **多指標卡（F3＋雙主圖）**：
  - 主圖＋其餘小倍數列（名稱｜走勢｜最新值，同寬同高、共用時間軸、各自比例尺，不另放圖例）。
  - **全寬卡最多 2 個主圖並排**，各配一個 22px 主數字（例：供電＝備轉容量率＋供電能力 vs 尖峰負載）；半寬以下的卡只放 1 個主圖。這是 D3「一格一個 22px」的唯一例外。
  - 同單位最多 3 條可疊在同一張主圖，名稱標在線尾；不同單位一定分圖。
- **多指標卡逐卡排法（P3，2026-10-02 使用者在 `docs/features/monitor-restyle/p3-picks.html` 選定）**：
  | 卡 | 選 | 排法 |
  |---|---|---|
  | 供電 | P-A | 兩個主圖並排：備轉容量率（大圖）｜供電能力 vs 尖峰負載（同單位疊線）；四區用電收成副資訊；電廠小倍數（登入後） |
  | 急診壅塞 | E-A | 主數字＋分級堆疊條＋14 天主圖（缺口斜線）＋依區分組的 60 院小格（迷你線改用時間軸） |
  | 共機擾台 | L-A | 主數字（架次）＋嚴重度 pill＋120 天大柱（柱高＝架次、色＝分級，**越中線架次疊在柱底**——使用者補充）＋空域方位、侵擾方式兩組橫條並排 |
  | 特殊船舶 | V-A | 合併大柱（色＝最深分帶）＋四分帶小倍數（同一把尺）＋三類船天數副資訊 |
  | 中國 ISR 衛星 | I-A | 主數字＋相對位置 pill＋標準柱＋一行色塊圖例＋一行說明 |
  | 台鐵誤點 | T-B | 三個 KPI 並列（不分主次）＋三線疊圖大圖＋最誤點車次收合 |
  | 網路觀察 | N-A | 即時指標數＋Atlas 四指標小倍數（IPv4／IPv6 雙線、**近 7 天正常範圍色帶**）＋RIS 一行狀態＋「怎麼看」說明（使用者補充：看不出是否正常） |
  | 機場入出境 | A-A | 入境、出境疊成同一張圖＋主數字（入境）＋KPI（出境） |
- **多指標卡共用元件（P3 實作）**：`MonitorRows`（小倍數列：名稱｜圖｜最新值）；`TimeseriesSparkline` 的 `bare`（v2 不畫軸，小倍數用）、`band`（正常範圍色帶）、`moreSeries`（第三條以後的同單位線）；`HazardTrendBars` 的 `bare`、`part`／`partColor`／`partLabel`（柱底疊子量，共機越中線用藍色——第 5 級柱本身是紅，紅疊紅看不出）、`maxValue`（小倍數同一把尺）。折線與柱的 `bare mini` 總高都是 28。
- **網路觀察殘缺量測**：RIPE Atlas collector 每 5 分鐘覆寫上一桶，桶內只剩約 100 秒的探針（`internet-health-reading.md`）。新版只畫探針數 ≥ 預期 80% 的完整桶，24 小時線每小時取完整桶加權平均成一點，整小時沒有完整桶畫斜線；即時值取最近一個完整 5 分鐘桶。collector 修好前大段斜線＝量測殘缺，不是網路異常（卡底「怎麼看」說明）。正常色帶（IPv4／IPv6）：Ping 97–100／83–92%、RTT 4–5.5／4–12 ms、Probe 回報 90–100%、可達 ASN 85–100／70–85%（30 天完整桶，建議值）。
- **狀態提示（G2）**：狀態字見下表（擴充 §6.4）。過期／停更時主數字改 `textMuted`、走勢在最後一筆之後到現在畫斜線、卡底一行原因（10px）。收盤／休市只出中性 pill、不降灰。受影響（資料本身的警訊，如供電吃緊、急診壅塞）用數值與圖的顏色表示，不改卡底、不加色條。
- **主題（H2）**：監看模式跟底圖主題切換暗／淡（取代 §5.21 原本「刻意維持全暗」）。淡色值只取 `LIGHT`；資料色文字走 `chipText()` 並逐格驗對比；影片牆（YouTube iframe）本身維持暗。
  - **P5 實作（2026-10-03 使用者在 `docs/features/monitor-restyle/p5-picks.html` 選 S1／W1／D2／P2／X1／R2）**：S1 白卡（`--light-surface-solid`）疊淡灰面板 `rgba(243,244,246,0.95)`；W1 分割／停靠 95%、全屏不透明 `#f3f4f6`；D2 資料色當填色／線經 `monitorTheme.fill()` 加深到對白至少 3:1（文字走 `text()`＝`chipText`）；P2 標題列 pill 淡底實心（`color-mix` 12%）；X1 斜線黑 12%、灰樁黑 6%；R2 壓力環淡色保留等級色光暈、中間數字用等級色。卡片與共用圖表一律 `useMonitorTheme()`（`monitorTheme.ts`），暗色值與改版前字面值相同，所以一般彈窗（沒有 Provider）裡的共用折線不變。舊版一律暗。
- **指數化（I2）**：分領域子指數 **災害**（颱風、地震、落雷、輻射、警訊）、**民生**（供電、急診、食品價格、公衛）、**國防**（共機、特殊船舶、ISR 衛星）、**網路與交通**（網路觀察、台鐵誤點、機場入出境）。戰情壓力總指數先修好（K1），子指數上線後改由子指數加權合成，權重公開、可展開到原始值。子指數需 gis-platform 預先彙整表與排程（migration 由使用者拍板），排在前端改版之後。停更來源不得默默拉低指數：要在指數旁標出缺了哪些來源。
- **缺值修正（K1）**：這輪一起把 loader／元件的 `?? 0`、`|| 0`、補 0 改成保留 null；壓力指數 loader 改讀 `updated_at`、`per_signal` 改讀物件；熱區「熱度倍數」合成值改成真實比較或拿掉。RPC 端缺值補 0 已於 migration 425 改回 NULL（公衛 yoy、加權指數 change_pct、壓力指數 vs_baseline／vs_1h_ago）；熱區 `get_news_trending.baseline_avg` 的 `COALESCE(…,0)` 刻意保留（前端以 0 判斷「新」）。上游停更另開資料工單。
- **窄格規則**（2026-10-01 使用者在比較頁抓到示意卡數字互壓、標籤被截、漲跌斷行）：
  - 卡片 `overflow: hidden`＋`min-width: 0`，內容不得畫出格子（改版前 `fit:"content"` 格是 `overflow: visible`）。
  - 主數字、KPI 數值、漲跌、時間 `white-space: nowrap`；放不下時整組換行，不在數字中間斷行、不縮字。
  - KPI 列自動折行（每格最小 110px；S13 字級下 96px 放不下，2026-10-02 調整）。副資訊每一項是不可拆的一組。
  - 標題列：標題與時間同一行優先，pill 放不下才換第二行；標題不截成「…」。
  - 走勢軸字卡寬低於 240px 時只留首尾日期。
  - 驗收：1496px（split 不退化單欄的最窄寬度）與 1920px 螢幕，w4／w6 格逐格截圖，暗淡各一。

**狀態字**（擴充 §6.4；「週期」＝該格來源的預期更新間隔，每格實作時登記）。區間互斥且涵蓋所有年齡；同時符合多列時**以最高級別為準**（停更 > 過期 > 延遲 > 即時）。傳輸狀態與「無資料」「收盤／休市」不在此年齡序列內：


| 狀態 | 條件 | 顯示 |
|---|---|---|
| 即時 | 資料年齡 ≤ 2 個週期（含 0–1、1–2 個週期） | 只顯示時間 |
| 延遲 | 2 個週期 < 年齡 ≤ 6 個週期 | 時間改 `statusWarn` |
| 過期 | 年齡 > 6 個週期（或已跨日；日更資料 > 2 天），且尚未達停更 | pill「過期」`statusWarn`＋G2 畫法 |
| 停更 | 年齡 > 7 天，或來源已下架 | pill「停更 N 天」／「來源已下架」`statusErr`＋一行原因 |
| 無資料 | 從未取得 | 「—」＋原因（§6.5） |
| 收盤／休市 | 來源依時段正常暫停 | 中性 pill，不降灰 |
| 讀取中／更新中斷／無權限 | 傳輸狀態（現有 `MonitorDataStatus`） | 維持現行 |

- **新鮮度實作（P4）**：週期登記在 `monitorCardMeta.ts` 的 `fresh`，判斷在 `monitorFreshness.ts`（`judgeFreshness` 純函式＋`useMonitorFreshness(widgetId, { time, timeText, dataMs, paused, retired, reason })`，取代卡片直接呼叫 `useMonitorCardHeader`）。週期類型：
  - `stream`（每 N 分）：> 2 週期延遲、> 6 週期過期、> 7 天停更。新聞四格 30、警訊 15、輻射 15、網路觀察 5、供電 10、急診 15、機場 60、戰情概覽 60。
  - `days`（日／週批次，以台灣日期差）：> `staleDays`（預設 2）過期、> `stoppedDays`（預設 7）停更。食品、台鐵 3 天（T+1＋週末）；公衛週報 14／35 天；在監、共機、ISR 預設。
  - `market`：加權指數盤中 1 分；收盤傳 `paused` 只出中性 pill，資料超過 4 天仍轉過期（避免收集器死在收盤後永遠掛「收盤」）。
  - `event`：地震、落雷、颱風、特殊船舶——最新事件時間不代表來源活著（沒船、沒落雷的日子本來就沒有列），不判過期。
  - 不登記：新聞直播、災防觀測（沒有資料本身的時間）。
  - 走勢尾段：折線 `TimeseriesSparkline staleUntil`；計數柱由 loader 把日序列補到今天、最後一筆之後補 null（灰樁），只在過期／停更時才補，平常不補（日彙整本來就落後一天）。
- **禁止**：寫死圖寬 px；缺值補 0 或合成值當資料；未就緒時用預設值決定顏色（改版前戰情概覽用 50）；印內部欄位名（`latest_valid_day`、`border_airport_snapshot`）；個別卡片額外 `zoom`；英文大寫標題；各卡自畫外框。
- **實作**（改版前位置）：`src/components/intel/monitor/`（`MonitorPanel.tsx`、`monitorSplitLayout.ts`、各卡元件）、`PressureRing.tsx`（`Widget`／`SectionLabel`／`Sparkline`）、`HazardCards.tsx`（`HazardShell`）、`HazardTrendBars.tsx`、`MonitorDataStatus.tsx`。

### 5.36 色盤選單（R7 熱區／網格配色）

- **用途**：熱區與網格圖層換色（只有這兩類；點、面、類別、語意分級圖層不提供）。規格 `layerParamsSpec.ts` 的 `kind: "palette"`（`heatmapPalette(key)`／`gridPalette(name, 預設)`），值是色盤 id 字串、不進 overlayParams；地圖、圖例、popup 一律讀 `state/layerPalette.ts` 解析器。色盤庫 `src/map/palettes.ts`（17 組，暗／淡各 7 階，數值見 map-layers §3.4 G-2）。熱區的預設色依圖層主題（`src/map/heatmapPaletteDefaults.ts`，map-layers §3.4 G-2／§3.8 V-6），網格預設沿用各層現行色系。
- **位置**：圖層控制區裡「資料篩選之後、透明度之前」（AUDIT P5）；標籤「熱區顏色」（點圖層的熱區，拉近後的點顏色不變）或「網格顏色」。
- **收合**：一列按鈕，高 20、`RADIUS.md`、框 `--control-border`、底 `--control-bg`（hover `--control-bg-hover`），左側 72×10 色條（依主題畫暗版或淡版）＋中文色盤名 10px `FONT_CJK`＋右側 lucide `ChevronDown` 12px（展開時轉 180°）。`aria-haspopup="listbox"`、`aria-expanded`、`aria-label`＝「標籤：色盤名」。
- **清單**：portal 浮在 body 上（`--z-popover`；按鈕在比彈出層高的容器裡，例如手機底部抽屜，改用 `--z-modal`，靠 DOM 順序蓋在上面），**不在面板內展開**（面板有高度上限會裁切）。寬＝按鈕寬（至少 220）、最高 360，下方空間不足就往上開；底 `--surface-solid`／`--light-surface-solid`、框 `--control-border`、`RADIUS.lg`、陰影 `--elevation-md`／`--light-elevation-lg`。長清單每列一條色帶＋中文名（11px `FONT_CJK`；預設那組加 10px「預設」小字），列高 26、hover `--control-bg-hover`、選中 `--accent-faint` 底＋右側 lucide `Check` 12px（`--accent`）。底部「還原預設」用控制區小按鈕 `.lpc-btn`（§5.7，含 lucide `RotateCcw`），已是預設時停用。
- **鍵盤**：開啟時焦點落在目前選取那列；↑↓／Home／End 移動、Enter 選取、Esc 關閉並把焦點還給按鈕；點外面關閉。每列與按鈕 focus-visible 2px `--accent` 外框。
- **禁止**：自由取色器（只能從驗證過的色盤庫挑）；用文字「✓」當選取標記；用等寬字型顯示中文色盤名；在面板內行內展開清單。
- **實作**：`src/components/sidebar/{PaletteControl.tsx,paletteControl.css}`（由 `LayerParamControls.tsx` `renderControl` 的 `palette` 分支使用）、`src/state/layerParamsControls.ts` `PaletteConfig`。

### 5.37 連動選單（C 段：統計期別／指標／細項）

- **用途**：選項要非同步載入、而且彼此連動的資料篩選（目前只有統計：指標 → 資料期別或各維度；統計群組的「指標／口徑」）。規格 `layerParamsSpec.ts` 的 `kind: "linkedSelect"`（`provider`、`field`、`dependsOn`、`primary`、`persist`），統計的規格由 `data/statisticsParamsSpec.ts` 從 recipe 目錄派生，不逐層手寫。**值不在 layerParamsStore**：provider（`state/linkedSelect.ts` 註冊表；統計＝`state/statisticsLinkedSelect.ts`，值在 `regionalStatisticsStore`）負責選項、目前值與寫入。
- **連動規則（全部 provider 共用）**：本列選項＝與上游各列目前值相符的合法組合裡本欄的相異值。改一列時，宣告在前的列不動、它設成新值，之後各列依序「目前值仍合法就保留，否則改成第一個合法值」，一定落在真實存在的組合。例外：教育固定入口的「指標」不隨換學年——目前學年沒有的指標停用並標「（此學年未提供）」（統計規則 §3）。同理，部分期間下沒有對應期別的口徑選項一律停用並標示原因（例「（目前期別未提供）」），不可靜默切換或讓切換失敗。
- **外觀**：與一般選單同一列（§5.11 V2：標籤一行、原生 `.lpc-select` 全寬一行），一律用選單不轉分段（期別字串長、選項數會隨上游變）。
- **可見**：選項 ≥2 才顯示（只有一個值的維度不佔列，目前選擇寫在「說明・來源」的「目前選擇」）；provider 尚未就緒（載入中、錯誤）且同一 provider 沒有任何一列可見時，`primary` 那一列保底顯示。
- **狀態**：狀態文字只放在同一 provider 第一個可見的那一列的數值欄（中文用 `FONT_CJK`、`--lpc-muted`）：「載入中…」「載入失敗：原因」＋選單下「重試」（`.lpc-link`）；改值後資料載入期間顯示「切換中…」、選單暫停操作（`aria-busy`）。選項還沒有時選單停用、只有一個「載入中…」選項。載入本身走 loadingRegistry（配方明細、統計數值）。
- **Agent**：`research/layerControls.ts` 列出連動選單時帶當下選項、`linked.status`、`linked.dependsOn`；設定時值必須在當下選項內（停用的也不行），選項未載入回 `LAYER_CONTROL_OPTIONS_NOT_READY`，非同步改值等資料載入後才讀回。
- **場景存檔**：存 provider 的目前值（群組「指標」`persist: false` 不存，由可見圖層表達）；還原時等圖層開啟、選項就緒後逐列驗證套用，不合法或逾時的列列進「略過項目」。
- **選單旁動作鈕**（`LinkedSelectConfig.action`，2026-11-11；2026-11-12 改成選單右側小圖示鈕）：連動選單可在右側帶一顆 C2 小圖示鈕（`.lpc-select-with-action` 包住選單與 `.lpc-btn.lpc-icon-action`，22×20px、lucide `LayoutGrid` 13px），開啟與該選單相關的視窗；鈕上必有 `aria-label`、`title`（同文字）與 `aria-haspopup="dialog"`，可帶額外 `attributes`（例 `data-small-multiples-open`，供關窗找回焦點）。目前只有統計「多年份並排」：掛在同一圖層的資料期別（`field: 'release'`）選單旁，沒有就掛最後一個可見的統計連動選單；文字「多年份並排（N 年）」；可並排年份 ≥2 才出現；只在面板（有 i18n）掛上，Agent 控制清單與 golden 快照不含此鈕。
- **禁止**：在 `ExpandedControls` 或統計元件裡另寫期別／指標 select；把值複製進 layerParamsStore（兩個寫入者會互相蓋）；載入中把整列藏起來造成版面跳動（用保底列）。
- **實作**：`src/state/{linkedSelect.ts,statisticsLinkedSelect.ts}`、`src/data/statisticsParamsSpec.ts`、`LayerParamControls.tsx` `LinkedSelectControl`、`layerParamsControls.ts` `LinkedSelectConfig`／`visibleControlSpecs`。

### 5.38 右下資料來源列（attribution-compact）

2026-10-15 使用者拍板「單行＋展開清單」，取代 Mapbox 內建控制項把每個圖層來源串成一長串（開 5 層就折兩行、壓到 logo）。

- **收合**：右下一行不換行：「資料來源 N ⌃ · 隱私 · © Mapbox © OpenStreetMap Improve this map」。N＝目前可見圖層的去重來源數（一串含「 | 」或「；©」的多來源字串算多筆）；N=0 時只剩「隱私」連結（`/privacy`，新分頁，2026-10-23）與底圖版權；「隱私」連結常駐，不隨圖層數量消失。字 `--font-base`、行高 20px，底 `--surface-subtle`（淡色 `--light-surface-panel`）。chevron 用 lucide `ChevronUp`／`ChevronDown`（§5.16），計數 `FONT_DATA` semibold。
- **展開卡**：向上彈出，`Z_INDEX.popover`；寬 380px、最高 `min(55vh, 440px)`，內部捲動；標頭「資料來源 N」＋✕（`aria-label`「關閉」）。依授權分組（政府資料開放授權條款第1版 → ODbL → 其他具名授權 → 其他），組名 `--font-sm` dim；每筆「機關 資料名（data.gov.tw nid）」，有網址就是連結（新分頁、`rel="noopener noreferrer"`，`ExternalLink` 10px）。底部一行「地圖：© Mapbox © OpenStreetMap」。Esc／點卡片外／✕ 關閉，Esc 會 `preventDefault`，不連帶關掉 popup。
- **手機（<640px）**：同樣單行；展開卡左右各 16px。手機底部 sheet 以 `--mobile-sheet-inset` 告知高度，Mapbox 底部兩角（logo、版權列）讓到 sheet 上方；窄螢幕 logo 再墊高 20px 放到版權列上方，避免重疊。
- **法遵**：Mapbox wordmark 與「© Mapbox © OpenStreetMap、Improve this map」**永遠在收合列上**，不可收進卡片；內建控制項固定 `compact: false`（窄螢幕不收成 ⓘ）。
- **來源收集**：讀地圖上所有可見 layer 用到的 source 的 `attribution`（＝內建控制項原本讀的欄位，overlayRegistry、hook 事後補值、PMTiles 都涵蓋）；`mapbox://` source 歸底圖，其餘歸本列。字串不改，解析規則：最後一個「·」後段像授權就當授權，否則全文找已知授權，都沒有放「其他」原文顯示；`<a href>` 只取文字與 http(s) 網址，不輸出 HTML。
- **暗／淡**：觸發 class `.pulse-attrib--dark/--light`（卡片、列）與地圖容器 `.pulse-map--dark/--light`（內建版權列）把 `--pa-*` 別名指到 token。
- **禁止**：把圖層來源再塞回內建控制項；`dangerouslySetInnerHTML` 渲染來源字串；把底圖版權收進卡片。
- **實作**：`src/components/AttributionBar.tsx`、`attributionBar.css`、`src/map/attribution/{mapAttribution.ts,attributionParse.ts}`、`MapView.tsx`（加控制項）、`MobileBottomSheet.tsx`（`--mobile-sheet-inset`）。

### 5.39 危險操作（destructive action）

2026-10-23 隨「刪除帳號」新增。適用於刪除帳號這類**無法復原、影響範圍大**的操作；單筆收藏、場景的「刪除」與分析卡「撤銷」屬一般操作，維持 C2 一般按鈕，不套本節。

- **入口**：C2 一般尺寸，底透明，框與字 `--status-err`（淡色 `--light-status-err`）、600。放在面板最下方、與日常操作分開（上方 `1px` 分隔線），不放在工具列或標頭。
- **兩段式確認**：第一下只展開確認區塊，不直接執行。確認區塊：`1px --status-err` 框、`RADIUS.xl`、底 `--control-bg`；標題用 `--status-err` 600。
- **文案寫清後果**：列出會刪除的內容、「無法復原」，以及有例外時的處理（例：tree-report 通報保留但解除連結）。不用「確定嗎？」這類沒有資訊的問句。
- **二次確認**：輸入目前語系的確認字（中文「刪除」、EN「DELETE」、日本語「削除」；比對忽略前後空白與大小寫）才啟用紅色按鈕。旁邊一定有「取消」。
- **處理中**：按鈕停用並改「正在刪除…」，輸入框與取消一併停用。這是寫入不是資料載入，不註冊 loadingRegistry。
- **失敗**：錯誤留在確認區塊內（`role="alert"`，字 `--status-err`），寫明「帳號與資料都還在」；技術細節只放 `title`，不印錯誤代碼（§6.3）。不可靜默失敗。
- **成功**：在面板狀態列（`role="status"`）說明已完成；若元件會因登出重掛，提示放在模組層 store，關閉面板時清除。
- **不新增 token**：紅色只用 `--status-err`／`--light-status-err`；不做紅底按鈕，不用 `window.confirm`（`MyAnalysisCards` 的撤銷是既有例外）。
- **權限**：做不到的帳號（例：站主）直接不顯示入口，不放停用的占位按鈕（§1）。
- **實作**：`src/components/member/DeleteAccountSection.tsx`、`memberPanel.css`（`.member-danger*`）、`src/lib/accountDeletion.ts`。

### 5.40 模擬面板（S-1～S-4，規格先行，2026-10-24）

> 狀態：**規格先行、尚未實作**。規劃見 [`../features/simulation/PLAN.md`](../features/simulation/PLAN.md)。模擬面板是 rail 第四個入口（2026-10-28 日本入口併入圖層入口後），沿用 `LayersPanel`（§5.1、§5.5）：每個實驗＝一個主題，控制項一律走 `layerParamsSpec.ts`（§5.11）。本節只補一般圖層沒有的四件事。

**共通**

- **用途**：「如果發生某件事會怎樣」的推估結果（what-if），與「現在是什麼」的圖層分開入口；結果畫在同一張地圖上，可和任何既有圖層疊看。
- **圖層名**：限定詞小標籤（§5.5 圖層列）固定帶「推估」；還在複核的另加「研究中」。不在名稱裡寫參數版本。
- **一個實驗的控制順序**（照 §5.11 類別排序，不另立規則）：情境（資料篩選）→ 檢視（S-3）→ 參數版本（資料篩選）→ 顏色／透明度 → 播放（S-1，放最後一個資料控制之後、說明・來源之前）。
- **選取**：選橋、選路線只在地圖上點（§5.4 選取圈＋popup），面板不另做清單。popup 只顯示結果與可信度，不放控制項（控制只在面板一處）。

**S-1 播放列（模擬時鐘）**

- **用途**：播放模擬時段內的變化（例：公車 07:00–09:00）。模擬時間不是真實時間，**不接全站時間軸 `timeStore`**，用圖層自己的時鐘（範本 `src/state/earthquakeReplayClock.ts`）。
- **位置**：圖層控制區內的一列（§5.11 格線，標籤「模擬時間」＋數值欄顯示目前模擬時刻），不另開浮動面板，不動左下時間軸。
- **結構**（控件列，由左到右）：圓形播放鍵 22px（C2 主要色，lucide `Play`／`Pause` 12px）→ 細進度軸（同 §5.24 收合態 `TimeAxis compact`：基線、已播放段、指針，不畫刻度）→ 倍速原生 select（§5.9，選項「1 分鐘／秒」這類中文）→ 重來圖示鈕（lucide `RotateCcw`，§5.15，`aria-label="從頭播放"`）。
- **數值**：`FONT_DATA` tabular-nums，例「07:42」；模擬日另寫在圖例註記（例「模擬日 2026-10-14（三）」）。
- **規則**：播到結尾就停，不循環；按播放從目前位置繼續；拖曳或鍵盤（←→ 1 分鐘、Shift 5 分鐘、Home／End）跳轉；`prefers-reduced-motion` 時不自動播放。關掉圖層即暫停並歸零。
- **實作預定**：`layerParamsSpec` 新增控件 kind `playback`（目前 6 種 kind 不夠用）；`ParamControlList` 新分支。
- **禁止**：照抄 `EarthquakeReplayPanel`、embed 播放列（兩者都不合規：手寫標頭、英文 eyebrow、字級不在階上、`▶` 字元）；原生 `type="range"`；把模擬時刻寫進 `timeStore`。

**S-2 可信度標記**

- **公式**：沿用 §5.21 的 `chipOutline(color)`（程度／狀態），**不新增第三種公式**。共通尺寸照 §5.21（10px、padding `2px 5px`、圓角 3）；淡色字走 `chipText()`。
- **色**：三級一律中性色 `textMuted`（淡色 `LIGHT.textMuted`），**只靠用字區分，不做顏色編碼**（2026-10-24 使用者選乙）。理由：§3.5 STATUS 色已有固定意思（綠＝即時／已接上、紫＝派生、橘＝待補），借來表示可信度會一色兩義。
- **三級用字**：

| 用字 | 意思 |
|---|---|
| 較可信 | 方向與排名有實測或官方資料可對照 |
| 只看排名 | 相對高低站得住，絕對數字不可引用 |
| 只看範圍 | 數字只能以「A～B」範圍呈現 |

- **位置**：控制區第一列（標籤「可信度」、數值欄放徽章）、popup 標題下一行。一張圖層只有一個等級；同層不同指標可信度不同時，徽章跟著目前選的指標換。
- **「待複核」**：人工尚未複核的項目（例：橋梁 `validated=false`）在 popup 用同一公式、同一中性色、用字「待複核」；不再用 inline 虛線 pill。
- **對齊**：控制區裡徽章放數值欄、靠右，與其他數值同一條右緣（§5.11）。
- **禁止**：替可信度配 STATUS 色或其他顏色；用 emoji、星等、百分比表示可信度；把可信度寫進圖層名稱。

**S-3 檢視切換與圖例**

- **控件**：分段（§5.8）「基準｜情境｜差異」，標籤「檢視」；只有前後兩態的實驗用「中斷前｜中斷後」。
- **色階固定**：基準與情境**共用同一組門檻**（兩態合併後訂、寫在 spec，不隨目前檢視重算，同 map-layers F-3），切換時顏色可直接比較。差異檢視用 S-4。
- **圖例**：目前檢視寫進圖例標題，例 `<LegendTitle zh="繞路增加時間（中斷後）" />`；**不可只寫在 `LegendNote`**（精簡圖例 LG-9 會把註記收掉，使用者會看不出是哪一態）。情境名稱過長時，標題寫檢視、情境放第二行 `LegendRow` 純文字。
- **地圖**：切換時直接換 paint／filter，不做淡入淡出（避免使用者把過場誤讀為資料變化）。
- **禁止**：基準、情境各自依當次資料重算分級；用兩張地圖並排或拖拉分割。

**S-4 差異圖（情境－基準）**

- **單向差異**（只會變差或只會變好，例：拿掉橋只會變慢）：序列色階，照 map-layers F-3 該主題的 ColorBrewer 序列色；0 不是一級。
- **雙向差異**（可增可減，例：調整班次後有些路段變擠、有些變鬆）：雙向 PuOr，方向沿用統計規則（`statistics-layer-guidelines.md`：棕＝負、紫＝非負），**門檻對稱於 0**；圖例兩端寫文字「減少」「增加」，不靠顏色猜方向。
- **無變化**：差值為 0（或小於該實驗寫明的門檻，例「< 1 分鐘」）的單位**不上色**，畫成背景參考面（map-layers F-1 0.15、F-2 0.5px 中性灰）；圖例另列一格「無明顯變化」。
- **缺值／未涵蓋**：照 F-3 缺值畫法（透明底＋單向細斜線），與「無變化」分開，不可畫成 0。
- **線（路段）**：差異以線色表示，線寬照 L-1 不隨差值變；推估路段一律 `[2,2]` 虛線（L-2）。
- **數字**：popup 寫「基準 → 情境（差 +N）」三個值，單位照 §6.2；只能看範圍的指標寫「+A～+B」。

### 5.41 國家選單（2026-10-28 國家主體化）

- **用途**：圖層、統計兩個入口共用同一個國家主體（`state/countryStore.ts`），桌機與手機共用；任一面板改國家，另一個跟著變。國家清單只有一份：正本在 pulse-data `countries/countries.json`（與 MCP 共用），網站由 `scripts/countries/gen-countries.ts` 產生 `constants/countries.generated.ts`，`constants/countries.ts` 只包裝取用。
- **位置**：面板標頭（§5.1）下，與「全部關閉」同一列（2026-10-28 使用者要求併成一行省高度）：選單 `flex: 1` 在左、「全部關閉」靠右（padding `5px 10px`、不換行），列 padding `4px 12px 4px`、間距 6；世界、模擬入口沒有國家選單，「全部關閉」維持整列寬。手機分頁下同樣位置。
- **觸發列**：外觀同「全部關閉」按鈕（`ALLOFF_BG` 底、`1px ALLOFF_BORDER`、`RADIUS.lg`、padding `5px 8px`）；內容＝國碼 chip → 國名（12px 600 `TEXT_STRONG`、單行省略）→ `ChevronDown` 12px `DIM`。`aria-haspopup="menu"`，`aria-label`／`title`「切換國家（目前：{國名}）」。
- **國碼 chip**：兩字國碼（不用國旗 emoji），沿用 §5.21 `chipOutline(color)`（10px `FONT_DATA` 600、padding `2px 5px`、圓角 3），不新增徽章公式；未選中用 `INACTIVE_TEXT`，選單中選中項用 `TEXT_STRONG`。
- **彈出層**：沿用 §5.19 popover（top `100% + 6px`、左右對齊整列（含「全部關閉」）、底**不透明**（暗 `SURFACE.app`／淡 `LIGHT.surfaceSolid`；彈出層疊在半透明面板上，半透明底會讓下方按鈕與搜尋框的字透出）、`1px PANEL_BORDER`、`RADIUS.xl`、`ELEVATION.lg`、padding 4、`Z_INDEX.popover`）；選項 `role="menuitemradio"`，chip＋國名，選中 `ROW_ACTIVE` 底＋600 字、hover `ROW_HOVER`；點外部或 Esc 關閉。
- **搜尋、分洲、圖層數、限高（2026-12-01）**：彈出層由上而下＝搜尋框（固定在頂部、不跟著捲；外觀沿用圖層面板搜尋框：`SEARCH_BG` 底、`RADIUS.lg`、padding `6px 8px`、`Search` 13px `DIM`、輸入 `FONT_SIZE.md`；開選單自動 focus、placeholder「搜尋國家」，每次開啟清空）＋可捲清單。彈出層 `maxHeight = min(520px, 視窗底部以上的可用高度)`（下限 160），清單 `overflow-y: auto`。**搜尋**比對目前語系國名、英文名、當地名、兩字國碼，不分大小寫；搜尋中不分組、直接列結果（原順序）；無結果顯示一行「找不到符合的國家」（`DIM`）。**分組**（沒搜尋時）：組順序（12 個洲別）`east_asia → southeast_asia → south_asia → oceania → western_europe → northern_europe → southern_europe → eastern_europe → north_america → latin_america_caribbean → middle_east → africa`（東亞、東南亞、南亞、大洋洲、西歐、北歐、南歐、東歐、北美、拉丁美洲與加勒比海、中東、非洲），空組不畫，組內維持 `COUNTRIES` 原順序；組頭一列小字（`FONT_SIZE.sm` 600 `DIM`，左組名、右「N 國」`FONT_DATA`，`aria-hidden`，組容器 `role="group"` 帶組名 `aria-label`）。`region` 欄位來自正本 `countries.json`（必填），產生檔一併帶出 `name`（中英當地名，只供搜尋）。**圖層數**：每國列最右（圖釘左邊）一個數字（`FONT_DATA`、`FONT_SIZE.sm`、`DIM`，`title`「N 個圖層」）；口徑＝該國圖層入口主題樹的圖層 key 去重，不含統計、世界、模擬，非站主不計站主限定（`GATED_LAYERS`）圖層；只讀靜態主題樹，不載入國家包（`countryMenuModel.countVisibleLayers`，經 `countryLayerCounts.ts` 與地球總覽 §5.47 共用）。**鍵盤**：焦點留在搜尋框，↑↓ 在可見項目間循環（以 `aria-activedescendant` 指向目前項，`ROW_HOVER` 底，自動捲入視野），Enter 選取、Esc 關閉；搜尋有結果時預設第一筆為目前項。搜尋框是 `role="searchbox"`（放在 `role="menu"` 清單**外面**，避免 menu 內含文字輸入）；清單維持 `menu`／`menuitemradio`／`menuitemcheckbox`，項目 `tabIndex=-1`（走訪靠搜尋框，不增加 Tab 停靠點）。**彈出層位置與不被裁切（2026-12-01 修正）**：彈出層用 `createPortal` 掛在 `document.body`、`position: fixed`，位置與高度由 `placeCountryPopover` 依「選單列的視窗座標」算（左右內縮 12 對齊整列、top＝列底＋6、`maxHeight = min(520, 視窗底部以上的可用高度)`、下限 160；視窗 resize 與祖先捲動時重算）。**禁止**把它放回面板內用 `position: absolute`：圖層面板外殼是 `overflow: hidden` 且高度跟內容走（站主選美國時面板很短），absolute 的彈出層下半部會被面板下緣裁掉、清單捲到底也看不到最後幾列。手機底部面板：下方空間不足 300px 且上方更寬裕時改往上長（只給 `bottom`），並用 `Z_INDEX.modal`（面板 `MobileBottomSheet` 是 z 40，popover 層會被它蓋住；portal 在 body 末端，DOM 順序排在面板之上）。點外部關閉要同時排除觸發列與彈出層（兩者已不是父子）。回歸：`countryMenuModel.test.ts` 的 `placeCountryPopover` 測試擋位置算法；「不被裁切」靠上述規則與瀏覽器檢查（短面板國家，如美國）。
純邏輯 `sidebar/countryMenuModel.ts`。
- **地球總覽入口（2026-12-01）**：搜尋框**正下方**固定一列「在地球上看全部國家」（`Globe2` 14px `DIM`＋`FONT_SIZE.md`，下緣 1px `PANEL_BORDER`、與清單間距 4，hover `ROW_HOVER`；不跟著捲、搜尋中也在）。點了關選單、拉遠到地球總覽（§5.47），不換國家。放頂部不放底部：短面板時底部那列容易被擠出視野（站主 12-01 回饋）。這列高度（`COUNTRY_POPOVER_FIXED_ROWS`＝36px）算進 `placeCountryPopover` 的 `fixedRows`：下限、上限與往上翻的門檻都加上這段，清單本身仍保有 160／520／300 的高度。
- **鏡頭**：只有在選單選國家（或統計未涵蓋時按「切回台灣」）才 flyTo 該國預設鏡頭（點釘選 chip 例外，飛記住的鏡頭）（台灣＝全台總覽，同 `cameraPresets` 的 overview；開站預設鏡頭仍是台北）；網址 `c=`、Agent 開他國圖層、搜尋提示切國家都**不飛**。
- **網址**：非台灣時帶 `c=<小寫國碼>`；開站初始國家＝`c=` → 網址相機中心所屬國 →（網址沒有相機時）第一個國家圖層所屬國 → 台灣，不存 localStorage。
- **釘選 chip 列（G1-a，2026-11-24）**：觸發列**上方**一排釘選 chip（沒有釘選時整列不出現）；最多 3 國，依釘選順序（gap 4）；目前國家那顆＝`CountryChip`＋國名（`FONT_SIZE.base`、單行省略、吃剩餘寬度），其餘只顯示 `CountryChip`（國名放 `title`／`aria-label`，避免窄面板把「United Kingdom」截成「Unite…」），padding `4px 6px`、`1px ALLOFF_BORDER`、`RADIUS.lg`；目前國家 `ROW_ACTIVE` 底＋`TEXT_STRONG` 邊與 600 字，`aria-pressed`。列 `role="group"`。手機分頁下同一個元件、同位置。點 chip＝`countryStore.set` ＋ 飛到**該國上次的鏡頭**（沒記錄才用國家預設鏡頭）。站主限定國家對非站主不列（釘過也不列）。
- **釘選切換**：彈出層每國右側一顆圖釘按鈕（28×28、`Pin` 已釘填滿／`PinOff` 未釘，14px，`role="menuitemcheckbox"`、`aria-checked`）；已釘 `TEXT_STRONG`、未釘 `DIM`；已滿 3 國時未釘的灰掉（opacity 0.4、`aria-disabled`、tooltip「最多釘選 3 國，先取消一國」），不彈錯誤。取消釘選只在選單內，chip 上不放關閉鈕。
- **各國記住鏡頭**：網站記住每一國最後的鏡頭（中心、縮放、旋轉、傾斜）：地圖 `moveend` 時，若鏡頭中心落在**目前面板國家**的範圍內才記（拖到別國不污染原國）。點 chip 飛記住的鏡頭；選單選國家仍飛國家預設鏡頭（明確「回到該國」）。釘選清單（`pulse.pinnedCountries.v1`）與鏡頭（`pulse.countryCameras.v1`）存 localStorage，讀取時驗證，壞資料丟棄；「目前國家」本身仍不存。釘選清單 `pinnedCountries` 是並排地圖（G2-1）的候選清單。
- **其他釘選國家已開的圖層（G1-b，2026-11-24）**：圖層入口面板**底部**（主題樹捲動區之外、`flexShrink: 0`）一個摺疊區，只列「釘選、不是目前國家、目前開著」的圖層；沒有時整區不畫，搜尋中不畫，站主限定國家對非站主不列，WORLD／SIM 不列。外觀＝`BANNER_BG` 底、上緣 1px `BORDER`；標題列 chevron＋標題 `FONT_SIZE.md` 600＋圖層總數（`FONT_DATA` `FONT_SIZE.sm` `DIM`）；置底（`position: sticky; bottom: 0`，手機整頁捲動時也貼在面板底），底有 `blur(8px)`；展開內容最高 `min(200px, 22vh)` 內捲。依釘選順序分組：組頭＝`CountryChip`＋國名（`FONT_SIZE.base` 600，點了切國家並飛記住的鏡頭，同釘選 chip）＋右側「全部關閉」小按鈕（`1px ALLOFF_BORDER`、`RADIUS.lg`、`FONT_SIZE.sm`）；列＝共用 `LayerRow`（不可展開，點整列或開關都是關掉該層）。展開狀態存 localStorage `pulse.pinnedOpenExpanded.v1`，預設收合。面板「全部關閉」語意不變（只關目前國家）。實作：`sidebar/PinnedOpenLayers.tsx`、分組邏輯 `sidebar/pinnedOpenGroups.ts`。
- **未涵蓋**：統計只有台灣。他國時統計入口不畫主題樹，改顯示「{國名}目前沒有統計資料」（12px `DIM`）＋「切回台灣」按鈕（外觀同「全部關閉」）；國家選單、全部關閉、單一／可重疊仍保留。
- **禁止**：自動依視野切國家（只提示，見 §5.42）；在 rail 為單一國家另開入口。
- **實作**：`src/components/sidebar/CountryMenu.tsx`、`sidebar/countryMenuModel.ts`、`sidebar/layerPanels.ts` `resolveLayerPanel`、`state/countryStore.ts`（`pinnedCountries`、`countryCameraMemory`）。

### 5.42 視野提示卡（2026-10-28 國家主體化）

- **用途**：地圖視野停在「目前國家主體以外」的國家時，在右上提示可以切換國家；**只提示，不自動切換**。
- **位置**：桌機 `top 88px ＋ --top-bar-shift`、`right 16px`（載入狀態條 §5.30 之下；品牌列換行時跟著往下讓，單行時就是 88px，見 §5.23「品牌列換行讓位」）；Monitor split 時沿用載入狀態條的 `right`（讓到 dock 左邊）。層級 `Z_INDEX.toolbar`（`--z-toolbar`）。**手機不顯示**（第一版不做）。
- **外觀**：寬依內容、最寬 300px（2026-10-31 由 280 放寬，容納圖層列）；底 `SURFACE.strong`＋1px `BORDER.panel`＋`RADIUS.xl`＋`ELEVATION.lg`＋`blur(12px)`，padding `8px 12px`（淡色用 `--light-*`）。第一行＝國碼 chip（§5.41 `CountryChip`，`chipOutline(textMuted)`）＋標題 12px 600；第二行說明 11px `textMuted`；按鈕列＝C2 主要按鈕「切換到〇〇」＋C2 一般按鈕「保持〇〇」（§5.7）。`role="status"`、`aria-live="polite"`。
- **文案**：標題「目前視野在{他國}」；說明「圖層面板仍是{目前國家}的圖層」；按鈕「切換到{他國}」「保持{目前國家}」。
- **節奏**（`src/hooks/useViewportCountry.ts`）：

| 規則 | 值 |
|---|---|
| 判斷時機 | `moveend` 後停穩 600ms（中途又移動就重算）；啟用當下地圖若停著立刻判斷一次 |
| zoom 門檻 | zoom < 4.5 不判斷（看東亞、全歐時不跳），卡片收起；地球總覽（§5.47）只在 zoom < 3.0 出現，兩者的縮放區間不重疊 |
| 出現條件 | 視野中心在他國矩形（`constants/countries.ts` 的 `bboxes`，來自 pulse-data 國家清單正本）、該國≠目前國家、該國可用圖層數 > 0（扣上鎖與 release-hold） |
| 不判斷 | 拍攝模式、私人畫面、Agent 移動鏡頭的那一段 |
| 隱藏 | AI 對話框（fixed top 88、right 14）或 Agent 活動卡（top 100、right 18）出現時整個停用，避免重疊 |

- **關閉規則**：按「保持〇〇」→ 本次瀏覽（`sessionStorage`）不再為該國提示；視野回到目前國家、或國家主體改變（國家選單、按提示切換、Agent 開他國圖層）後重新啟用。沒有 × 關閉鈕（「保持」就是關閉）。
- **切換**：按「切換到〇〇」只改 `countryStore`，**不飛鏡頭**（使用者已經在那裡）。
- **禁止**：依視野**自動**切換國家主體；在手機顯示；與 AI 對話框或 Agent 活動卡同時出現；另做一個右上提示元件。
- **實作**：`src/components/CountryViewportHint.tsx`＋`countryViewportHint.css`、`src/hooks/useViewportCountry.ts`；掛在 `App.tsx` 載入狀態條旁。

#### 5.42.3 「左右比較」段（2026-11-11，§5.45）

同一張視野提示卡的另一段（放在「現代地名可以關」之上）：比較模式剛開時說明「拖中間的把手比較左右；在圖層展開區設定每層『顯示在』左、右或兩側」，開著的圖層有比較模式不支援的就加一行「N 個圖層在比較模式只顯示在左側」。lucide `Columns2` 13px＋標題「左右比較」12px 600；按鈕只有 C2 一般「知道了」。按了本次比較不再顯示，關掉比較再開會重新出現。條件同 §5.42（手機、拍攝模式、AI 對話框或 Agent 活動卡開著時不顯示）。文案 `compare.hint*`。不另做元件。

#### 5.42.2 「現代地名可以關」段（2026-11-05，古地圖）

同一張視野提示卡的第三段（置於「圖層看不到」之上）：**古地圖系列五個不透明圖層（`historicalMapSinica`／`historicalMapPostwar`／`historicalImagery`／`historicalLandUse`／`historicalThematic`，界線路網疊加層不算）任一開著、底圖地名還開著時**提示現代地名會疊在古地圖上、可以關。外觀沿用本卡（lucide `Type` 13px＋標題 12px 600＋說明 11px `textMuted`）；按鈕＝C2 主要「關閉地名」（與工具列底圖選單「顯示地名」同一個 `showBasemapLabels`）＋C2 一般「知道了」。按鈕或「知道了」後本次不再顯示，古地圖關掉再開才重新提示。條件同 §5.42（手機、拍攝模式、AI 對話框或 Agent 活動卡開著時不顯示）。不另做元件。文案 `layerHint.labels*`。

#### 5.42.1 「圖層看不到」段（2026-10-31，map-layers V-3）

同一張視野提示卡的第二段：**開著的圖層在目前畫面看不到時說明原因並給一鍵處理**。和「視野在他國」同時成立時上下兩段放同一張卡（國家段在上，中間 1px `BORDER.panel` 分隔），**不疊兩張、不另做元件**。

- **範圍**：目前開著、屬於目前國家主體（或全球 WORLD、模擬面板 SIM）、沒上鎖的圖層。模擬面板的圖層在各國主體下都開得到，30 天地圖挑戰的局部／外國資料層（例：Day 23 南韓、英國、日本）靠這段給「前往」按鈕（2026-11-23）。
- **兩種原因**（只做這兩條；不用 `queryRenderedFeatures` 判「畫面沒東西」，圖磚載入中會誤報）：

| 原因 | 條件 | 說明文案 | 按鈕 |
|---|---|---|---|
| 縮放 | 目前縮放 < 該層可見起點，且沒有任何子圖層在目前縮放畫 | 「放大到 zN 才顯示」 | 「放大」：中心不動、`easeTo` 到 zN |
| 資料範圍 | 局部資料層（`src/data/layerCoverage.ts`）：視野與資料範圍不相交，或縮放不到 | 「資料只有〇〇」／「資料只有〇〇・放大到 zN」 | 「前往〇〇」：一段 `flyTo` 到資料範圍（`cameraForBounds`），縮放不低於 zN |

- **可見起點**：地圖上該層「開著的」各子圖層 `max(layer.minzoom, source.minzoom)` 取最小值——**有熱區、拉遠看得到的層不算看不到**。子圖層由 runtime 內省找（overlay registry、南韓資料層、manifest `popup` 反查點擊登記簿、manifest `sourceId`、同字首與同 source 熱區）；找不到（還在載入、Three.js 自繪）就不判斷縮放，寧可漏報不誤報。判斷在 `src/map/layerVisibilityHint.ts`。
- **合併與上限**：同一目的地（同一資料範圍，或同一個 zN）合併一列、一個按鈕，圖層名以頓號（英文逗號）串接；最多列 4 層，其餘「還有 N 個圖層」。
- **外觀**：標題列＝lucide `EyeOff` 13px `textMuted`＋「N 個圖層在目前畫面看不到」12px 600；每列上緣 1px `BORDER.soft`，左邊圖層名 11px `textStrong`、原因 10px `textMuted`（zN 用 `FONT_DATA`），右邊 C2 小尺寸按鈕（22px、10px，同 `.lpc-btn`）；底部 C2 一般按鈕「知道了」；「還有 N 個圖層」10px `textDim`。淡色底圖用 `--light-*`。`role="status"`、`aria-live="polite"`；文案三語（`layerHint.*`）。
- **節奏與關閉**：同 §5.42 停穩 600ms；開關圖層、圖層載入完成（styledata／sourcedata 停穩 600ms）也重判。「知道了」收起，直到開關任何圖層，或某層從看得到變看不到。拍攝模式、私人畫面、AI 對話框或 Agent 活動卡開著、手機不顯示；Agent 移動鏡頭的那一段不判斷。
- **局部資料層登記**：`LAYER_COVERAGE`（圖層 → 區域）＋`COVERAGE_AREAS`（區域名三語、外框、必要時中心點）。不寫進 manifest（多軌共用檔，且區域是合併按鈕的分組鍵）。`src/data/__tests__/layerCoverage.test.ts` 掃名稱含城市的圖層，沒登記也沒列例外就紅。
- **禁止**：另做一個右上提示元件；自動放大或自動飛過去（只提示）；把全國都有資料的層登記成局部；用「畫面上沒有圖徵」當看不到的依據。
- **實作**：`src/hooks/useLayerVisibilityHint.ts`、`src/map/layerVisibilityHint.ts`、`src/data/layerCoverage.ts`；元件同 §5.42（`layers` prop）。

### 5.43 地圖導航控制（N-1，2026-11-03）

使用者 2026-11-03 拍板設計稿「甲 右下控制柱」：指北針、縮放 +／−、定位、比例尺。§5.17 T2「工具列外不加浮動按鈕」的例外。同日加第四顆「尺規」鈕（量測，§5.44）。

- **桌機控制柱**：右下 `right 16`、`bottom LAYOUT.mapBottomInset`（64，與左下時間軸同基線）；由上而下 指北針 → 間距 8 → 縮放組（+／− 兩格一組、中間 1px `BORDER.panel` 分隔）→ 間距 8 → 定位。每格 30×30，底 `SURFACE.strong`、1px `BORDER.panel`、`RADIUS.xl`、`ELEVATION.sm`、`blur(12px)`；icon lucide 13px（`Plus`／`Minus`／`LocateFixed`）。hover 疊 `--control-bg-hover`、focus-visible 2px accent、停用 `--control-disabled-opacity`（§5.7）。每顆都有 `title`＋`aria-label`。層級 `Z_INDEX.mapOverlay`。Monitor split 時與停靠欄一起讓到 dock 左邊（`right` 同 split 公式）。
- **右側停靠欄（§5.2 popup／AQI／圖例）**：控制柱顯示時整欄 `right` 再加 42（控制柱 30＋間距 12；一般 58、split 為 split 公式＋42）。拍攝模式、手機不加。
- **比例尺**：停靠欄最底一列，`alignSelf: stretch`、最小寬 224（欄裡沒別的東西時），寬度跟欄寬；高 30、與上方內容間距 12；欄底與控制柱底同在 bottom 64。外觀 `SURFACE.panel`＋1px `BORDER.soft`＋`RADIUS.md`、`blur(8px)`；左邊 4 段交錯長條（奇數段與外框 `--slider-fill`，淡色 `--light-slider-fill`），上方刻度數字 0／中點／終點（各自對齊刻度：0 靠左貼起點、中點與終點數字置中於刻度；單位 m／km 放在長條右側、間距 14，不放進終點標籤），長條短於 80px 時隱藏中點標籤；aria-label 仍讀完整距離（如「200 m」）；右端數字比例「1:46K」（`textDim`）；字 `FONT_DATA` 10px tabular-nums，刻度 `textMuted`。
  - **計算**（`src/map/scaleBarMath.ts`）：畫面中心緯度 m/px＝40075016.686·cos(lat)/(512·2^z)；長條最長 200px（再受欄寬限制），距離取 1／2／5×10ⁿ，≥1000 m 用 km（三語都是 m／km）；數字比例＝m/px÷0.0002646（96 dpi），2 位有效數字、K／M 縮寫。訂閱 map `move`（與時間軸無關，不走 timeStore）。
  - **z < 5 不渲染**（地球儀投影下不準），不保留空位。不可點（`pointer-events: none`）。
- **指北針**：自畫 SVG 指針（北半 accent、南半 `textMuted`，不加 N 字），`rotateX(pitch) rotateZ(-bearing)`（同 Mapbox visualizePitch；不加 transition，避免跨 ±180° 整圈轉）。點擊：bearing≠0 → `easeTo({bearing:0})`（保留傾斜）；已朝北且有傾斜 → `easeTo({pitch:0})`，此時 title 改「回正北並取消傾斜」。永遠顯示。
- **縮放**：±1 級 `easeTo`；到 `maxZoom`／`minZoom` 時該鍵停用。手機不顯示。
- **尺規**（§5.44）：定位下方間距 8（手機 14），同 30×30 單鈕樣式，lucide `Ruler` 13px。量測中（含已完成、結果還在）為選中態：字 accent＋`inset 0 0 0 1px accent`，`aria-pressed="true"`、title「結束量測」；再按一次＝結束並清除。
- **定位**：按下才讀一次 `navigator.geolocation`（不追蹤、不存、不上傳）→ `flyTo` z15，畫 accent 藍點＋精度圈（DOM Marker，切底圖不會消失；精度圈半徑依縮放換算）。定位中 icon 轉 accent 並呼吸（`prefers-reduced-motion` 不動）；拒絕權限、失敗、瀏覽器不支援用 `showTransientNotice` 提示（文案 `camera.locate*`）。
- **淡色底圖**（light／streets）：`--light-*`；陰影只有 `LIGHT.elevationLg` 一階，控制柱改用它。
- **拍攝模式**：控制柱與比例尺都隱藏（停靠欄 `right` 回到 16）。
- **手機**：時間軸列下方 12px、靠右 12：只有指北針＋定位，視覺 30、觸控熱區 44×44（`::after` 外擴 7px，兩顆間距 14 讓熱區不重疊）；不顯示縮放。比例尺在左下、bottom sheet 上方，再讓過版權列與 Mapbox logo（`bottom: var(--mobile-sheet-inset) + 57px`＝logo 上方 8px；設計稿原訂 sheet 上方 8px 會壓到 logo 與版權列），精簡版（長條最長 100px、無數字比例）；sheet 展開時隱藏；不在右側欄裡。
- **版權列**：右下版權列單行 20px（§5.38 不換行），bottom 64 已讓出空間，不需另外依版權列高度推移。
- **文案**：`camera.resetNorth`／`resetPitch`／`zoomIn`／`zoomOut`／`locate`／`locating`／`locateDenied`／`locateFailed`／`locateUnsupported`／`scaleBar`／`navigation`（三語）。
- **禁止**：用 Mapbox 內建 `NavigationControl`／`ScaleControl` 的預設外觀；把比例尺做成可點；在手機加縮放鍵。
- **實作**：`src/components/MapNavControls.tsx`、`MapScaleBar.tsx`、`mapNavControls.css`、`src/hooks/useMapCamera.ts`、`src/map/scaleBarMath.ts`（測試 `src/map/__tests__/scaleBarMath.test.ts`）；掛在 `App.tsx` 停靠欄旁與手機時間軸列內。

### 5.44 游標座標、右鍵選單與量測（2026-11-03）

使用者 2026-11-03 拍板設計稿 A2（HUD 第二行，見 §5.18）、B1（清單式右鍵選單）、C1（上方工具列＋地圖標籤），入口＝右鍵選單＋控制柱尺規鈕。

#### 右鍵選單（B1）

- **開啟**：桌機地圖右鍵；mapbox 的 `contextmenu` 延到 mouseup 才發，按下到放開移動 >4px 視為右鍵拖曳旋轉，不開。手機長按 500 ms（`touchstart` 計時；移動 >8px、多指、放開都取消；長按開了就擋掉放開後補發的 click）。量測繪製中、拍攝模式不開。
- **藍點**：點的位置放 DOM Marker：accent 10px 圓＋1.5px 白內框＋3px accent 光暈（暗 `--border-accent`、淡 `--light-accent-faint`）；選單關閉即移除。
- **位置**：點的右下 8px，超出視窗翻到左／上（`position: fixed`）。
- **外觀**：沿用 §5.41 popover——底不透明（暗 `SURFACE.app`／淡 `LIGHT.surfaceSolid`）、1px `BORDER.panel`、`RADIUS.xl`、`ELEVATION.lg`（淡 `LIGHT.elevationLg`）、padding 4、寬 264（英文最長項「Copy coordinates (TWD97)＋EPSG:3826」單行放得下；選項不換行）、`Z_INDEX.popover`。
- **內容**：標題列（「這個位置」10px `textDim`＋座標 11px `FONT_DATA` `textStrong`）→ 分隔線（1px `BORDER.soft`）→「複製座標（WGS84）」→「複製座標（TWD97）」＋右側 `EPSG:3826`（10px `FONT_DATA` `textDim`）→ 分隔線 →「從這裡量測距離」→「從這裡量測面積」→ 分隔線 →「分享這個位置」。每列高 28、`RADIUS.md`、gap 8、12px；icon 13px `textMuted`（`Copy`、自畫線段、`Pentagon`、`Share2`）；hover／focus 底 `--white-a4`（淡 `--light-fill-subtle`，ROW_HOVER 的 CSS 對應值）。
- **鍵盤**：`role="menu"`／`menuitem`；開啟時焦點在第一項，上下鍵（Home／End）移動、Enter 執行、Esc 關閉。點外部、移動地圖、視窗縮放或失焦都關閉。
- **複製**：WGS84 複製 `緯度, 經度` 小數 6 位（顯示 4 位）；TWD97 二度分帶（EPSG:3826，GRS80、中央經線 121°、k0 0.9999、假東距 250000）複製 `X, Y` 整數公尺（`src/map/coordinates.ts`，以 pyproj 控制點測試誤差 <1 m）。成功用 `showTransientNotice`「已複製座標」，剪貼簿被拒提示失敗。
- **分享這個位置**：開既有分享視窗（`ShareModal` 的 `search` 覆寫），網址的 `lng`／`lat` 換成該點（小數 5 位），縮放、圖層、底圖等沿用目前網址；不改瀏覽器網址列。

#### 量測（C1）

- **入口**：右鍵選單兩項（第一點＝右鍵位置）、控制柱尺規鈕（開始距離量測，§5.43）。
- **工具列**：桌機浮在地圖上方、品牌列（§5.18）正下方 8px（`top: --top-bar-bottom ＋ SPACING.sm`），**不參與品牌列排版**（2026-11-23 根治：原本放品牌列中間，英日文會把右上工具列擠到第二行蓋住右側卡片）。容器 `.measure-float` ＝地圖可用區（左＝側欄寬＋16、右＝右上元件共用的 `right`，Monitor split 時已扣掉 dock），量測條位置由 `src/components/measureFloatPlacement.ts` 依要避開的卡片實際外框計算（`.country-hint`、`.loading-status`、`.research-activity` 與標 `data-measure-avoid` 的 popup〔含 CCTV 460 寬〕、AI 對話框、珊瑚警示）：(1) 品牌列下方那一列避開卡片後放得下單行 → 盡量置中（擠時往左讓，與卡片留 12px）；(2) 放不下 → 往下排到擋住它的卡片下方，仍單行、文字完整；(3) 連地圖可用區全寬都放不下單行才折行。文字一律完整顯示，不收成 icon。新增會疊在地圖上方的卡片要加 `data-measure-avoid`；容器 `pointer-events: none`。手機在時間軸列下方 12px、左 12、右 54（讓過導航鈕），距離／面積只顯示 icon。高 36、`SURFACE.strong`、1px `BORDER.panel`、`RADIUS.xl`、`ELEVATION.lg`、`blur(12px)`。內容：`Ruler` 13px accent → 距離／面積分段（§5.8，選中 accent-faint 底＋accent 600 字，`aria-pressed`）→ 分隔線 → 總數（`FONT_DATA` 12px 600 `textStrong`、min-width 76 靠右）→ 分隔線 → 刪上一點（`Undo2`）、清除（`Trash2`）、完成（C2 主要按鈕、`Check`）。按鈕高 26（§5.7）。`role="toolbar"`。拍攝模式隱藏工具列，量測線保留。
- **互動**：單擊加點；雙擊或 Enter 完成；Backspace 刪上一點；繪製中按 Esc 取消（清除並離開；完成後的結果不受 Esc 影響，避免關視窗的 Esc 一併清掉）；距離至少 2 點、面積 3 點才算完成，不足時完成＝取消。繪製中在地圖容器的 capture 階段攔截 click／dblclick（先於 mapbox），所以圖層 popup 點擊不觸發；同時停用雙擊縮放，離開時還原（原本開著才開回）。拖曳、滾輪縮放照常；拖曳後放開不算點。游標改十字。完成後保留線、標籤與工具列（總數），直到按清除、按尺規鈕或開新量測；完成後地圖點擊恢復正常。切換距離／面積清除已畫的點並重新繪製。「清除」＝清除並離開。手機：點地圖加點、按「完成」結束。拍攝模式暫停加點與快捷鍵。
- **繪製**：GeoJSON source `measure-tool`＋4 支 layer（面 accent 12%、線 accent 2px、預覽段 1.5px 虛線 5／4、頂點半徑 5 白底 accent 2px 框）；暗 `COLORS.accent`、淡 `LIGHT.accent`。切底圖在 `style.load` 重掛；每次加點 `moveLayer` 到最上層。
- **標籤**（DOM Marker，`pointer-events: none`）：距離模式每段中點上方 14px 標該段長度（`SURFACE.strong` 底、1px `BORDER.panel`、`RADIUS.md`、`FONT_DATA` 10px）；總長在最後一點上方 24px（11px 600 `textStrong`、accent 框）；面積模式在頂點平均位置標面積（同總長樣式），下方一行「周長 x km」。繪製中游標右下 hint「雙擊完成 · Backspace 刪點」（10px `textMuted`，手機不顯示）。
- **計算**（`src/map/measureMath.ts`，turf 大地線）：距離 <1000 m 用 m（整數），否則 km（2 位）；面積 <10,000 m² 用 m²（整數），<1 km² 用公頃（1 位，英日文 ha），否則 km²（2 位）。單位前半形空白、千分位 `formatNumber`（§6.2）。
- **不保存**：量測不進分享網址、不存 localStorage。
- **文案**：`camera.cursor`、`contextMenu.*`、`measure.*`（三語）。
- **禁止**：用 Mapbox 預設 popup 或第三方 draw 套件外觀；量測中讓圖層 popup 跳出；把量測寫進網址。
- **實作**：`src/components/MapContextMenu.tsx`、`MeasureToolbar.tsx`、`mapMeasure.css`、`src/map/measureController.ts`、`measureMath.ts`、`coordinates.ts`（測試 `src/map/__tests__/measureMath.test.ts`、`coordinates.test.ts`）；`CameraHud.tsx`（游標行）；掛在 `App.tsx`。

### 5.45 比較把手（2026-11-11，比較模式 P1）

使用者 2026-11-11 拍板（`docs/features/compare-mode/DESIGN.md` 文首 Q1–Q5）：同一個網址左右兩張地圖，中間把手拖曳比較。

- **地圖**：主地圖＝左側；開比較才另建右圖（同底圖、語系、地名開關、地形），疊在主地圖上、`clip-path: inset(0 0 0 X%)` 只露出把手右邊；鏡頭雙向同步。關比較就 `map.remove()`。
- **把手**：2px 直線（暗 `#fff` 0.8／淡 `#111827` 0.6，token 沒有這一階，刻意保留）貫穿地圖高度；中間 28px 圓鈕（暗 `SURFACE.strong`／淡 `--light-surface-strong`、1px `BORDER.strong`、`ELEVATION.sm`／淡 `--light-elevation-lg`），內含 lucide `ChevronsLeftRight` 13px。線兩側各 5px 拖曳熱區（`ew-resize`）。層級 `Z_INDEX.mapOverlay`（與時間軸同層）。
- **操作**：拖曳（pointer capture）；圓鈕 `role="slider"`、`aria-valuenow` 5–95（%）、←→ 一次 5%、Esc 結束比較（焦點在圓鈕時）。位置限 5%–95%。focus-visible 2px accent 外框。
- **拍攝模式**：保留分割線、隱藏圓鈕與熱區（§5.20）。
- **哪些圖層能分左右（P1）**：古地圖六層（`historicalMapSinica.ts`）與統計圖層（面量圖、比例圓、點密度）。其他圖層照畫在左側，圖層列標「只在左側」（滑過看「比較模式暫不支援，只顯示在左側」，§5.11 比較類）。支援的層設成只在一側時列尾標「左」或「右」。
- **點擊**：右半的點擊由右圖處理；統計面、比例圓或點密度的區域（點本身不可點，點到的是透明的面） → 同一個停靠 popup，第一列「比較：右側」（左半為「左側」）。
- **分享網址**：`cmp=1`、`cmpx`（把手，預設 0.5 不寫）、`cmpl`／`cmpr`（只在左／右的層）、`cmpdl`／`cmpdr`（比較中統計層的左／右期別與細項，右側只在與左側不同時寫）；不升 `v`（`src/lib/urlState.ts`）。
- **手機**：沒有入口；帶比較參數的網址在窄螢幕用單一地圖開，並提示「左右比較目前只支援桌機，已改用單一地圖顯示。」
- **文案**：`compare.*`（三語）。
- **禁止**：在右圖另做一套圖層控制或圖例面板；把比較狀態寫進 localStorage；讓不支援的層靜默消失（一律畫在左側並標示）。
- **實作**：`src/components/compare/{CompareDivider.tsx,compareDivider.css,CompareStatisticsLegend.tsx}`、`src/map/{CompareMapView.tsx,compareSync.ts,compareRightMap.ts}`、`src/state/{compareStore.ts,compareStatistics.ts,compareControls.ts}`；掛在 `App.tsx`。

#### 5.45.1 兩國並排（2026-11-24，G2-1）

站主 2026-11-24 拍板（`.gis-agent-system/projects/2026-11-23-multi-country-restructure/G2-EVAL.md`）：同一個「比較」入口，選「兩國並排」時左右各放一個國家，同比例尺、同一刻（G2-4 起可切「當地同時刻」）。

- **入口**：工具列比較鈕打開選單（`role="menu"`，寬 232、`popupBg`、`RADIUS.xl`）：每個模式一列 `menuitemradio`（名稱 sm 600＋一行說明 xs `textMuted`；目前模式 accentFaint 底），比較開著時下面分隔線＋「結束比較」。模式清單來自 `COMPARE_MODES`，之後加模式只多一列。
- **版面**：右圖是右半幅容器（不用 clip-path），主地圖全寬、右 padding＝半寬，所以主地圖中心落在左半。中間分隔線固定 50%、不可拖（同拉桿的線，不畫圓鈕與熱區）。
- **頂端列**（工具列下方，`pointer-events` 只在按鈕上）：左側國家 chip（下拉，任何國家＝圖層面板目前國家，換國家會飛到該國上次的鏡頭）｜比例尺同步開關（lucide `Ruler`，開著 accentFaint 底、`aria-pressed`）｜右側國家 chip 列（只列釘選的外國；目前右國永遠在列；「其他國家…」下拉可選任何外國，台灣不能放右邊）。下面左右各一條比例尺（各量各的地圖）；底部 dock 的比例尺在並排時不畫。
- **比例尺同步**：預設開。`zoomB = zoomA + log2(cos φB / cos φA)`，雙向、每次移動重算、防重入；方位與傾角各自獨立。關掉後兩邊各自縮放，再打開時以左圖為準重新對齊。
- **哪些圖層畫在右邊**：看 manifest `country`。右國圖層畫在右圖（右圖另掛一份 `<LayerHosts role="right">`，主圖同一批 Host 讀到的開關是 false）；其他國家、WORLD、SIM 都在左圖。走 overlay registry 的右國圖層由右圖自己掛一份 overlay（hydrate 紀錄以地圖實例分開；2026-11-24 G2-1b），主地圖把它們讀成關閉。例外：立體層（`jpHistoricalFlightTrails`）仍只畫在左圖，圖層列標「只在左側」（滑過看原因）；其他右國圖層列尾標「右」。拉桿專用的「顯示在」控制與統計左右合成圖例在並排時不出現。
- **點擊**：右圖的點擊由右圖處理（命中順序同主地圖，`src/map/gisClickQuery.ts`），結果進同一個停靠 popup；選取圈只畫在被點的那一側。
- **圖例**：仍只有一個面板，分「左・國家」「右・國家」兩段（小標 xs 600 `headerText`、下底線）。
- **時間**（2026-11-24 G2-4 補）：頂端列中間、比例尺同步旁一組分段鈕（`role="group"`，前面 lucide `Clock` 13px `textMuted`；兩段 `aria-pressed`，目前那段 accentFaint 底＋accent 字），「同一刻／當地同時刻」，預設同一刻。
  - **同一刻**：兩圖同一個瞬間；時間軸展開時列出兩國當地時間（和台北同位移的不另列）。
  - **當地同時刻**：右圖看右國的同一個當地鐘點（例 左台灣 08:00 ↔ 右英國 08:00）。時間軸仍顯示台北時間（＝左圖）；小字左國照舊「國家 時間（UTC±n）」，右國用短寫「英國 08:00・台北 16:00」（跨日在台北時間後加 `+1`／`-1`；跨多時區的國家寫「加拿大 UTC 08:00・台北 …」，和右圖實際用的鐘點一致）。完整句「英國 08:00（當地同時刻，台北 16:00 隔天）」＋說明放 hover 提示（title）。和台北同位移的右國只要時刻不同也照列。**小字不得擠壓刻度列**：展開時刻度列保留最小寬度 170px（00–24 七個標籤讀得開），小字空間不夠時先省略號截斷（英日文的長國名在 1280／1600 寬會截斷，完整內容看提示）。
  - 右圖的時間來源是 `src/state/sideClock.ts` 的右側時鐘（規範見 `docs/TIMELINE_ARCHITECTURE.md`「本側時鐘」）。手機 A／B 一次只有一張地圖，不換算時間（網址仍保留 `cmpt`）。
- **分享網址**：`cmp=2`、`cmpc`（右國，小寫）、`cmpv`（右圖 `lng,lat,zoom[,bearing,pitch]`）、`cmpsl=0`（比例尺同步關）、`cmpt=local`（當地同時刻；同一刻不寫）；`cmp=1` 照舊是拉桿。
- **AI（MCP）**：只操作左圖；畫面摘要只算主地圖露出的左半，且不列右國圖層。
- **手機**：不並排兩張地圖，改「兩國 A／B 切換」（G2-2，站主 2026-11-24 決定；`src/state/countryAbStore.ts`、`src/components/compare/CountryAbSwitch.tsx`）：
  - **入口**：手機標頭「⋯」選單的「兩國切換」（開著時 accent 字色、文字改「結束兩國切換」）。開啟時 A＝目前國家、B＝下一個釘選外國（同桌機右側規則，B 一律是外國）。
  - **切換鈕**：時間軸列下方 12px、靠左（跟著時間軸列實際高度；量測工具列出現時往下讓一列），分段鈕 `role="group"`＋兩段 `aria-pressed`：每段 ≥44px 高、最小寬 72，內容是國碼 chip（`CountryChip`）；目前顯示的國家 accentFaint 底＋1px accent 內框。底色用 `surfaceBg`＋模糊，深淺色都讀得到；不碰右側導航鈕與底部面板。點另一段才動作，點目前那段不做事。
  - **切換行為**：先記下離開那一國的鏡頭（飛行途中不記），換 `countryStore`，再 `flyTo` 到目標國上次的鏡頭（沒記錄＝國家預設；G1-a 的 `countryCameraMemory`）。時間軸當地時間小字跟著地圖中心所在國更新。
  - **合法性**：從國家選單換國家＝新國家變 A；B 與 A 撞到或看不到就換成下一個釘選外國。
  - **網址**：仍寫成桌機的 `cmp=2`（顯示國家＝左，另一國＝右 `cmpc`；另一國是台灣時不寫 `cmpc`，桌機再挑預設）。帶 `cmp=2` 的網址在手機開＝進入 A／B（A＝`c=`／鏡頭所在國，B＝`cmpc`）；回到桌機寬度時還原成兩國並排。拉桿（`cmp=1`）在手機仍退回單一地圖並提示。
- **說明卡**：開並排時同一張提示卡（§5.42）說明左右分工；按「知道了」後記在這個瀏覽器（`pulse.compareCountriesTipSeen.v1`），之後不再出現。拉桿的說明照舊每次開比較出現一次。
- **載入**：右圖建立登記 loadingRegistry（「右側地圖」），右圖 overlay 的載入任務加 `-right` 後綴；換右國時整張右圖重建，舊國圖層不殘留。
- **實作**：`src/map/{CountryCompareMapView.tsx,compareCountrySides.ts,gisClickQuery.ts,compareSync.ts}`、`src/components/compare/CountryCompareChrome.tsx`、`src/components/toolbar/CompareMenu.tsx`、`src/state/{compareStore.ts,sideClock.ts}`、`src/layers/LayerHost.tsx`（`role`）、`src/research/visibleSummary.ts`（左半範圍）。

#### 5.45.2 兩地並排（2026-12-22，站主核可草稿）

同一個「比較」入口的第三種模式 `places`：左右各一個鄉鎮，左邊面板逐項對照，右邊兩張地圖。

- **入口**：比較選單「兩地並排」；鄉鎮檔案標題列「和另一個地方比」（只在桌機）。鄉鎮檔案開著時以它為左邊。
- **面板**：左側停靠，寬 `clamp(420, 44vw, 630)`，底、邊框、模糊同鄉鎮檔案。標題列＝返回（回鄉鎮檔案或結束比較）、「左右對調」、左右鄉鎮名（點了可搜尋更換，先列對面的相似鄉鎮）。三欄：題目｜左｜右，數值 `FONT_SIZE.lg` 600 靠右對齊，下面名次。
- **代表色**：左＝accent、右＝statusWarn，用在鄉鎮名、名次、地圖外框與地名牌；不代表好壞。
- **差最多的項目**：依全台名次差距挑，每一類最多一項、最多 5 項。族群與政治不挑；0、未涵蓋、並列超過 12 個、數值差距小於全台第 10–90 百分位範圍 25% 的不列；借用全縣房價、公車站牌登錄偏少的不列。
- **數字**：沿用鄉鎮檔案的 `buildRow`／`buildTable`，不另算；兩邊都沒有值的題目不列，只有一邊有的另一邊寫原因。
- **地圖**：各畫一個鄉鎮的六角格（人住在哪／公車與鐵路／災害潛勢），共用一份圖例；分隔線在面板右緣到視窗右緣的正中間。比例尺同步預設開，關掉後各自放到全境，底部比例尺不畫。
- **其他圖層**：期間兩張圖都不畫（含立體與移動圖層），開關不動、結束恢復，圖例下寫明。
- **結束**：返回鈕、Esc（選單開著時先關選單）、比較選單、開其他側欄面板。
- **分享網址**：`cmp=3`、`cmpa`／`cmpb`（鄉鎮代碼 8 碼）、`cmpsl=0`。**手機**：沒有入口，同拉桿退回單一地圖並提示。**AI（MCP）**：不能開關或設定這個模式。
- **實作**：`src/territory/{PlaceCompare.tsx,placeCompareModel.ts}`、`src/map/PlaceCompareMapView.tsx`、`src/state/compareStore.ts`。

### 5.46 星期格子（popup 內的每週排程，2026-11-17，南韓 KRH-1）

- **用途**：停靠 popup（§5.2）裡「一週哪幾天」的規則，例如垃圾排出日、開放日。一列七格，一眼看出哪幾天有。第一個使用者是南韓生活垃圾排出規則（`krWasteDisposalRules`），之後其他國家的清運日、開放日沿用，不另做。
- **結構**：一組規則＝一列：七格（日一二三四五六，週日在前，照來源 `sun`…`sat` 順序）→ 右側時段 `HH:MM–HH:MM`（`FONT_DATA`＋tabular-nums，跨夜照原文，不換算）。下面一行是適用分區（10px `textMuted`，最多列 3 組，其餘「還有 N 組」）。地點清單一律收進 `PopupDetails`（§5.2「收合區塊」）「排出地點 N 處」，展開最多列 20 筆，其餘「還有 N 處」。
- **格子**：每格 16×14、gap 2、`RADIUS.sm`、字 `FONT_SIZE.xs`（9px）、置中。有＝底色用該分類的資料色（§3.16，資料色不進 token），字 `SURFACE.app`；沒有＝底 `bgSubtle`、字 `textDim`。只用顏色以外再加 `aria-label`（「週一、週三、週五」），不靠顏色單獨表意。
- **分類**：同一個 popup 多類（例：一般垃圾、廚餘、資源回收、大型廢棄物）時，每類一個小標（色點 9px＋類名 11px 600＋組數 10px `textMuted`），底下列該類各組。超過 3 類**不用分段控制**（§5.8 上限 3），改成依序列出、整段放 `PopupScroll`（超過 320px 捲動）。
- **狀態**（§6.5 null 不當 0）：
  - 來源沒有星期（`null`、欄位不存在、空陣列且沒寫其他）：七格不畫，改一行「來源未填星期」（`textMuted`），**不可畫成七格全空或寫「不收」**。
  - 來源寫「其他」（`days_other`）：照畫有值的格，後面加「＋其他（來源寫「기타」）」；沒有任何格時只寫這一句。
  - 該類整組沒有星期欄（例：大型廢棄物採申請制）：不畫格子，只列時段與方法。
  - 時段缺一端：寫「時段來源未填」，不補 00:00。
- **淡色底圖**：沒有格用 `LIGHT.fillSubtle`、字 `LIGHT.textDim`（`useFeatureTheme()` 讀，不自行判斷）。
- **禁止**：用 7 個 Badge 拼；把星期換算成「每週 N 次」取代格子；popup 內畫圖例色塊（§5.2）。
- **實作**：`src/components/featureInfo/WeekdayGrid.tsx`；使用處 `src/components/featureInfo/krEcoWastePanels.tsx`（`KrWasteDisposalRulesPanel`）。

### 5.47 地球總覽（2026-12-01，第一～三階段＋關閉方式定案）

站主 2026-12-01 看過設計稿（樣式 3「上色＋小國圓點」）同意。拉遠到看見整個地球時，一眼看出「哪些國家有資料、多寡」。

- **出現條件**：地圖停穩 600ms（同 §5.42 的 `createViewportSettleWatcher`）後縮放 < **3.0**（`GLOBE_OVERVIEW_MAX_ZOOM`）才出現；縮放一到 ≥ 3.0 立刻收起。門檻必須小於所有國家預設鏡頭的縮放（最小：美國、中國 3.4，加拿大 3.5），從國家選單選國家不會掉進總覽（`globeOverviewModel.test` 釘住）；用「停穩」是因為 `flyTo` 飛遠方國家途中會拉遠，不可閃一下。和 §5.42 視野提示卡（zoom ≥ 4.5 才判斷）的縮放區間不重疊。
- **不出現**：拍攝模式、私人畫面（判斷當下讀 ref）、左右比較與兩國並排（`cmp=1`／`cmp=2`，含手機兩國切換）、Agent 移動鏡頭途中（開始移動就收起；飛完停在 z<3 時，停穩 600ms 後照常出現，不用等使用者手動移動，GLOBE-4 2026-12-17；`hooks/globeOverviewVisibility.ts`）。開站預設鏡頭不變。
- **國土上色**：單一強調色（暗 `COLORS.accent`／淡 `LIGHT.accent`），依圖層數分四級不透明度（`GLOBE_TIER_MIN` 1／20／60／200 → `GLOBE_TIER_FILL_OPACITY` 0.18／0.38／0.62／0.9；第二階段由 0.22／0.38／0.55／0.72 拉開，深淺底圖都要一眼分出四級），同色 0.8px 細外框（不透明度 0.85）。圖層數用國家選單同一支 `sidebar/countryLayerCounts`（口徑見 §5.41），圖層數 0 的國家不上色、不標；站主限定國家對非站主不上色、不標。國界照 Natural Earth 現行畫法：台灣、中國大陸、波多黎各、關島各自一個面，不畫爭議海域。**海外領地依自己的資料涵蓋上色（GLOBE-6，2026-12-17）**：Natural Earth 畫在母國面裡的海外領地（阿拉斯加、夏威夷、法國五個海外省、荷屬加勒比、斯瓦巴、揚馬延；表在 `constants/globeTerritories.ts`）產生形狀時切成獨立 feature（`territory` 屬性），分三種狀態：①**有資料**（母國圖層在領地內有圖徵）跟母國同一級上色、可點開母國卡；②**確定無資料**（母國全部圖層查過、領地內沒有）不上色、不畫外框、不可點；③**未確認**（沒查過或有爭議）不上色、只畫同色 0.8px 虛線外框（`[2,2]`、不透明度 0.7）、不可點，桌機說明列多一個虛線圖例「領地未確認」。結論會過期就降級不推測：「有資料」的證據圖層都不在母國清單了、或「確定無資料」查證時的母國圖層清單簽章對不上，自動降為未確認。2026-12-17 查證（讀 PMTiles 目錄、數最大縮放層級落在領地框內的切片數）：阿拉斯加、夏威夷、法國海外省有資料；荷屬加勒比（46 層 0 片）、揚馬延確定無資料；斯瓦巴只有海域界線到其海域，列未確認。荷屬加勒比三島在 z<3 不到 1px，畫面上看不出差別，靠濾鏡與點擊結果驗。新增或移除母國圖層後要重查並更新表。
- **圖層順序**：插在「第一個資料圖層」與「第一個底圖地名」中較前者之前（`globeBeforeId`；底圖＝source `composite`／`mapbox`／`mapbox-dem`），只蓋底圖的面與線，不擋資料圖層也不攔點擊；之後加進來的資料圖層若插到下面，`styledata` 後把總覽搬回去。換底圖後在 `style.load`／`idle` 重掛。
- **小國圓點**：國土範圍（`bboxes` 面積和）< 4 平方度的國家（目前關島、波多黎各）在 `camera.center` 另加 5px 圓點（同色 0.72、1px 描邊：暗 `textStrong`／淡白）。
- **國碼標籤**：每國一個 Mapbox Marker，錨點 `camera.center`；內容＝國碼（600）＋圖層數（`textMuted`），`FONT_DATA` `FONT_SIZE.sm`、padding `1px 5px`、`SURFACE.strong` 底、1px `BORDER.strong`、`RADIUS.md`（淡色用 `--light-*`）。國土範圍 < 10 平方度的國家（台灣、關島、波多黎各）標籤放錨點右側 8px，不把整個國家或圓點蓋住；其他置中（南韓、愛爾蘭等右移會壓到日本、英國的標籤）。地球投影時，和畫面中心角距 > **60°**（`GLOBE_EDGE_MAX_ANGLE`，含背面）的國家不標國碼（國土照樣上色），改列在下方邊緣列；平面投影（衛星底圖）不判斷、全標。Marker 根元素 `pointer-events: none !important`（Mapbox 會寫 inline `auto`），只有標籤本體可點（藏起來的是 `visibility: hidden`，不攔點擊）。手機標籤只標國碼、不標圖層數。
- **說明列**：畫面上方中央膠囊（top `60px ＋ --top-bar-shift`、`RADIUS.pill`、`SURFACE.strong`＋1px `BORDER.panel`＋`blur(12px)`、padding `4px 4px 4px 12px`、`FONT_SIZE.sm`）：「N 國有資料」（600；N＝這位使用者看得到、圖層數 > 0 的國家數）＋四級圖例（12×8 色塊＋`FONT_DATA` 區間）＋「個圖層」＋右側文字按鈕「收起」（見下方「關閉與重新打開」）。列本身不吃點擊（`pointer-events: none`），只有「收起」在列顯示時可點；層級 `Z_INDEX.mapOverlay`。1280×720 不與右上工具列、品牌列重疊。**無障礙**：`role="status"` 放在「N 國有資料」標題文字上，不放整列（列裡有按鈕，status 區不該含互動元件）；列隱藏時 `aria-hidden`、「收起」`tabIndex=-1`。文案 `globe.withData`、`globe.layersUnit`（三語）。
- **淡入淡出**：上色、外框、圓點走 paint transition 250ms；標籤與說明列 CSS opacity 200ms；`prefers-reduced-motion` 時 0ms。
- **國界資料**：devDependency `world-atlas` 的 `countries-50m.json`（Natural Earth，公有領域），`scripts/countries/gen-globe-shapes.ts` 只取國家清單裡的國家，產生 `src/map/globeCountryShapes.generated.json`（座標 2 位小數；1 位會讓環自我相交、半透明上色出現疊色斜線；約 467KB、gzip 約 137KB）。總覽第一次出現時才 `import()`，登記 loadingRegistry。國碼對照 `NATURAL_EARTH_IDS`（`src/map/__tests__/globeShapesCodegen.ts`）：新國家沒填 tsc 紅，id 錯或產生檔過期測試紅。
- **點國家（第二階段）**：總覽顯示中點有資料的國家（國土、小國圓點、標籤）開國家卡；點空白或卡片關閉鈕關卡。**資料圖層命中優先**：`useMapInteraction` 的 click 只有在立體物件、`GIS_LAYERS`（`gisClickQuery` 順序）、raster／氣候讀值都沒接手時才呼叫 `unclaimedClickRef`，總覽在那裡用 `globeCountryAt(map, point)`（只查總覽自己的圖層，小國圓點優先）認國家。標籤在 `pointerdown` 記下國碼（1 秒內有效），因為地圖 click 的 `originalEvent.target` 是畫布容器、認不出標籤。資料 popup 打開、總覽收起時國家卡關閉。**標籤避讓（第三輪）**：地圖停穩（`moveend`）後量一次標籤的螢幕矩形，貪婪法依圖層數由多到少放（開著國家卡的國家最先），和已放的重疊（含 2px 間距）就不畫（國土照畫），桌機列進邊緣列；純函式 `resolveLabelCollisions`。手機同規則（被擠掉的靠卡片底部 chip 排找）。被點的國家外框改 `textStrong`（淡色 `LIGHT.textStrong`）2px（小國圓點描邊 2.5px）。不自動切國家。
- **點擊優先順序（2026-12-01 定案）**：①立體物件、`GIS_LAYERS` 有具體圖徵的資料圖層（地震點等）、國道模擬車 → ②**地球總覽顯示中且點在有資料的國家（國土、小國圓點、國碼標籤）→ 開國家卡** → ③「全畫面讀值」圖層（`globeOverviewModel.FIELD_SAMPLE_LAYERS`：風場、海流、熱島、樹冠高度（台日）、海洋熱浪與珊瑚白化熱壓力、兩個可及性 h3 播放層；沒有具體圖徵、點哪裡都回格點／像素值）→ ④都沒有接手時 `unclaimedClickRef`（點空白關卡）。②只在③有圖層開著時需要搶（`globeClaimsFieldClick`，由 `useMapInteraction` 透過 `globeCountryPeekRef` 問總覽點到哪國，不消耗標籤按下記錄）；點在海上或沒資料的國家、總覽關掉或縮放 ≥ 3 時③照舊讀值。卡片與讀值 popup 不同時出現（開卡時清掉 featureInfo）。新增同類讀值圖層要加進 `FIELD_SAMPLE_LAYERS`。
- **國家卡（桌機）**：位置與外殼同 §5.42 提示卡（`.country-hint`：top `88px ＋ --top-bar-shift`、`right` 跟著 Monitor split 讓位、`Z_INDEX.toolbar`），寬 290px；§5.42 提示卡（例：開著卻看不到的圖層）同時出現時，國家卡排到它下面 8px（監看兄弟元素與提示卡尺寸）。由上而下：①`CountryChip`＋國名＋關閉鈕（24×24 `X`）；②「N 個圖層 · M 個主題」（N 同 §5.41 圖層數；M＝主題樹裡這位使用者至少看得到 1 層的主題數）；③前 6 個主題 chip（依層數多到少，同數維持主題樹順序；主題名＋`FONT_DATA` 層數，`RADIUS.pill`、1px `border-soft`）；④「代表圖層」最多 3 列：圖層名＋「打開」（C2 一般按鈕）＝切到該國（`countryStore.set`＋飛國家預設鏡頭，同選單選國家）＋確保國家包＋開該層＋圖層面板跳到該國（`pulse:explore-layers`）；⑤C2 主要按鈕「切換到{國名}」（同選單選國家；已是目前國家時文字改「看{國名}的圖層」，只飛預設鏡頭）＋一般按鈕「釘選／取消釘選」（`pinnedCountries`，已滿 3 國時灰掉，tooltip 沿用 `country.pinFull`）。代表圖層清單 `src/constants/countryHighlights.ts`（站主指定；沒列的國家自動取最大主題在主題樹順序的前 3 層）。國家預設鏡頭看不到的代表圖層（只有某城市、或縮放門檻較高）項目帶選填 `camera`，「打開」改飛到那裡：zoom＝該層最小顯示縮放＋0.5，center＝局部資料取 `layerCoverage` 範圍框中心、全國資料取資料密集處（PMTiles 檔頭 center，實測太稀就換）；測試擋 zoom 必須大於國家預設、center 必須在該國 `bboxes` 內；測試擋 key 存在、屬於該國、非站主限定、非暫緩上線，非站主略過看不到的層。內容組裝純函式 `map/globeCountryCardModel.ts`。
- **邊緣列（桌機）**：下方中央膠囊（bottom 24px、`RADIUS.pill`、`SURFACE.strong`＋`BORDER.panel`＋`blur(12px)`、`Z_INDEX.mapOverlay`），前綴「這一面看不清楚的國家」＋角距 > 60° 或在背面的有資料國家 chip（`CountryChip`＋國名）；最寬 `min(560px, 100vw − 720px)`，放不下橫向捲動；全部看得清楚時整列不畫。點 chip＝`flyTo` 該國 `camera.center`、縮放維持目前（最多 2.8，不越過門檻收起總覽）＋開國家卡。1280×720 不與左下時間軸列、右下導覽欄重疊（實測：列 x 360–920，時間軸到 x 327、導覽欄從 x 1234）。
- **手機（第二階段）**：上色、圓點照常；標籤只標國碼；沒有邊緣列。說明列精簡成「N 國有資料」＋「收起」（不放圖例），放在時間列下方（top `124px ＋ --top-bar-shift`，不壓時間刻度）。點國家→國家卡從底部升起（`position: fixed`、左右 10px、bottom `--mobile-sheet-inset ＋ 57px`，讓出版權列與墊高的 Mapbox logo，同手機比例尺；最高 60vh 內捲），內容同桌機；卡片底部多一排全部有資料國家 chip（橫向捲動、目前那顆 `textStrong` 外框、自動捲入視野），點 chip 轉過去並換卡，轉的時候鏡頭中心往上偏卡片高度的一半（`flyTo` offset，`mobileCardFlyOffset`），國家落在卡片上方不被蓋住。底部「圖層與搜尋」面板展開時國家卡暫時藏起來，收回面板後同一張卡回來（GLOBE-5，2026-12-17；原本是直接關卡）。
- **選單入口**：國家選單搜尋框下固定一列「在地球上看全部國家」（見 §5.41）送出 `pulse:globe-overview`，總覽收到後**把「各國資料總覽」開關打開**，再 `flyTo` 縮放 1.6、緯度 20、經度沿用目前、傾斜與旋轉歸零；不換國家。
- **關閉與重新打開（2026-12-01 站主從四個試用案選定）**：
  - **開關列**：「圖層」面板（各國圖層那個入口，不是世界面板）國家選單列正下方、搜尋框之上一列「各國資料總覽」開關，外觀同一般圖層列（`ListRow`：`Globe2` 14px，開時 `TEXT_STRONG`、關時 `DIM`＋§5.10 列開關），預設開。每個國家的面板都有，不屬於任何國家；**不受「全部關閉」影響**（全部關閉只關該國資料圖層）。
  - **說明列「收起」**：有文字的按鈕（不是只有 ×，站主找不到小 ×）：`RADIUS.pill`、1px `BORDER.panel`、透明底、padding `2px 10px`、hover `control-bg-hover`；按了＝把同一個開關關掉。`aria-label`／`title`「收起各國資料總覽（可在圖層面板重新打開）」。
  - **狀態**：記在 localStorage（`pulse.globeOverview.toggleOff`＝"1" 表示關），重新整理後維持；關掉後拉遠不出現，從開關或選單入口打開就恢復。
  - **縮放 ≥ 3 的提示**：開關開著但目前縮放 ≥ 3（總覽本來就不顯示）時，開關列名稱下方小字「拉遠到地球尺度時顯示」（`FONT_SIZE.sm` `DIM`）；不自動移動鏡頭。
  - **世界圖層**：開著世界面板的全球圖層（地震、風場、海流…）時**照樣出現**，由使用者自己收起；不做自動隱藏（站主比較過「世界圖層開著就不出現」的甲案，不採用）。
  - **手機**：底部面板半開只有約 180px（`MobileBottomSheet` half），國家選單列下方放不下；開關改放在面板上方「我的」那一行右側（`GlobeOverviewToggleInline`：`Globe2`＋「各國資料總覽」＋列開關，同一個狀態），半開不捲動就看得到；小字提示改放 `title`。
  - 文案 `globe.toggleRow`、`toggleAria`、`toggleHint`、`collapse`、`collapseAria`（三語）；狀態 `src/map/globeOverviewToggle.ts`。
- **文案**（三語，`globe.*`）：`cardSummary`、`highlights`、`open`、`switchTo`、`viewLayers`、`pin`／`unpin`、`closeCard`、`edgeRow`、`edgeAria`、`allCountries`、`seeAll`、`toggleRow`、`toggleAria`、`toggleHint`、`collapse`、`collapseAria`。
- **實作**：`src/components/GlobeOverview.tsx`＋`globeOverview.css`、`src/hooks/useGlobeOverview.ts`、`src/map/{globeOverviewModel.ts,globeOverviewLayers.ts,globeCountryCardModel.ts,globeOverviewToggle.ts}`、`src/constants/countryHighlights.ts`、`src/components/sidebar/countryLayerCounts.ts`、`useMapInteraction` 的 `unclaimedClickRef`；掛在 `App.tsx` 視野提示卡旁。

### 5.48 首頁起點卡（2026-12-31）

- **用途**：第一次來的人看到的是空地圖；給三個可以直接點的問題，一次點擊就看到資料。
- **出現條件**：開場畫面結束、國家是台灣、沒有開任何圖層、網址沒指定圖層。拍攝模式、私人畫面、AI 對話框、Agent 活動卡、說明頁、手機圖層面板展開時不顯示。
- **關閉**：按 ×、選了問題、或自己開過任何圖層，都記在這個瀏覽器（`pulse.startCard.dismissed.v1`），之後不再出現。
- **點問題**：飛到台灣全景、打開對應圖層；桌機同時打開圖層面板。
- **題目**（`src/lib/startCard.ts`）：下雨＝`rainGauge`、飛機＝`flights`、地震＝`earthquakes`。只放持續更新的公開圖層；換題前先確認有當天資料。
- **位置**：桌機上方置中（`88px ＋ --top-bar-shift`）、手機 `top 32%`；寬 300px；層級 `--z-floating-panel`；外觀沿用 §5.42 提示卡，問題按鈕高至少 36px。
- **連帶規則**：
  - 圖層入口的提示是 7px 中性小圓點，不用紅色「!」（紅色留給警告與錯誤）。
  - Cookie 詢問在畫面下方置中，層級 `--z-toolbar`，低於視窗層，不擋說明頁；「拒絕」與「允許」樣式相同。
- **實作**：`src/components/StartCard.tsx`＋`startCard.css`。

## 6. 文案規則

### 6.1 標籤用目前語系

- 標題、按鈕、eyebrow、控制項標籤、狀態、空狀態：用目前介面語系（預設中文，§6.6）。以下規則以中文介面為準。
- 英文代碼（資料集代號、機關英文縮寫、單位代碼）**只在必要時**以小字附註：`textDim`、比主文字小一階，放在中文之後（例 資料來源列的英文名、`RIPE` 這類專有名詞）。
- 不用 `text-transform: uppercase`（guard `uppercase-eyebrow`）；eyebrow 用中文分類（「交通 · 公車」）。
- 圖層控制項 `labelPrefix` 以中文開頭（guard `english-control-label`）。這是**原始碼**的規則：英日文介面在顯示時才換成 `params.json` 的譯文（`src/i18n/paramText.ts`），規格檔不寫外文。

### 6.2 數值與單位

依 `src/state/layerParamsControls.ts` `splitSliderLabel()`：

- 名稱與數值分欄：`labelPrefix` 結尾的運算符號（`×` `+` `≥` `≤` `±` `-`）移到數值欄：「高度 ×」→ 名稱「高度」、數值「×1.0」。
- **字母或中文開頭的單位前補一個半形空白**：`12 m`、`30 分鐘`、`5 公里`。
- **符號單位緊貼**：`80%`、`×1.5`、`≥3`。
- 數值用 `FONT_DATA`＋`tabular-nums`；千分位用 `src/i18n/format.ts` 的 `formatNumber(locale, n)`（中文介面輸出等同 `toLocaleString("zh-TW")`）。
- **例外（站主 2026-12-17）**：賽事距離組別沿用賽事慣用寫法「42.195K／21K」，K 緊貼數字、不補空白、不改成「21 km」（運動賽事場館 popup）。

### 6.3 不印內部識別碼

- `datasetId`、倉庫代號（`warehouse:wh-8`）、layer key、indicator id 不直接顯示。
- 顯示前先過映射：資料集 → `describeDataset(datasetId).label`（`research/MainMapConnection.tsx`）；圖層 → `HEADER_LABELS`／`layerCatalog` 中文名；統計 → `statisticsDataSources` 定義；統計參考邊界代碼（`COUNTY_MOI_1140318` 等）→ `data/statisticsLabels.ts` `boundaryVersionLabel()`／說明文字裡夾帶的用 `humanizeStatisticsText()`（代碼仍留在資料集欄位）。
- 映射查不到時顯示中性文字（例「未命名資料集」），不 fallback 成代號。
- 除錯需要看代號時放在 `title` tooltip 或開發者面板，不放在主要文字。
- guard `internal-id-display` 為**只記錄不擋**的啟發式（§9.2）。

### 6.4 狀態用字

| 情境 | 用字 | 色 |
|---|---|---|
| 上游資料已對上目錄 | 已接上 | `statusLive` |
| Pulse 自行計算／衍生 | 派生 | `statusDerived` |
| 目錄尚缺 | 待補 | `statusWarn` |
| popup 無來源（圖層側也補不到，§5.3 `full`） | 資料來源 · 來源資訊待補 | `warn` |
| 來源未標授權 | 授權未明示 | `textMuted` |
| 載入中 | 載入中…（走 loadingRegistry） | `textMuted` |
| 缺值 | —（不寫 0） | `textDim` |
| 模擬結果的資料性質 | 推估（圖層名限定詞）；可信度三級見 §5.40 S-2 | — |
| 只能看範圍的數字 | 「A～B」＋單位，例「1.4～4 萬人次」；兩值都要寫，不只寫一個 | — |

### 6.5 null 不當 0

- 缺值／過期／錯誤各自有文字，不合成為 0、「正常」或預設座標。
- `Row` 值為空時不渲染；統計、圖表的缺值要能和 0 區分。
- **來源的填充值與錯誤值**（停車，#415）：先在 loader 整理，地圖顏色與資訊卡吃同一份結果（`normalizeParkingCounts`）。總車位 0＝「來源未提供」；剩餘 -1＝無即時資料；其他負數＝「來源數值異常」，不顯示原數字；剩餘比總數多＝兩個數字照列並加說明。這四種都不算空位率，地圖畫中性灰，圖例有一列「沒有空位率」。
- Mapbox 的 `["to-number", 值, 預設]` 遇到 null 會得到 0，不會用預設值；判斷缺值要先看 `typeof`。

### 6.6 多語系（2026-10-12；自動切換 2026-10-16）

- **語系**：中文（預設）、EN、日本語，登記在 `src/i18n/locales.ts`。決定順序：網址 `?lang=` ＞ 使用者手動選過的語系 ＞ 瀏覽器語言（`navigator.languages` 逐一比對；`zh-*` 一律中文，不支援的語言落到中文）＞ 中文。分享連結（`buildUrl`）在非中文時帶 `lang=`，地圖移動後網址仍保留。
- **字串**：介面文字寫在 `src/i18n/locales/<語系>/common.json`，程式用 `t("key")`；中文原文是 `zh-TW/common.json`，不在元件裡寫死。
- **只在顯示層翻譯**：`section.theme`、manifest `label` 等識別字不翻（§5.5）。
- **切換器**：桌機在工具列帳號左側（§5.17），手機在 ⋯ 選單（§5.29）；選項文字用各自語言寫法「中文／EN／日本語」。
- **缺字**：回退到下一個語系（日文 → 英文 → 中文），不顯示空白。

### 6.7 白話（2026-12-31）

使用者看得到的文字，寫給沒看過本站的人。原則參考 [digital.gov 白話指南](https://digital.gov/guides/plain-language)。

- **先講最重要的事**：一句講一件事；數字帶單位與年份。
- **同一件事只用一個詞**：例「監看模式」，不另寫「監測模式」。
- **限制要留著，換成白話**：涵蓋範圍、缺值、推估都要寫，不因改短而刪掉數字。
- **術語第一次出現就解釋**：例「金鑰（API key）」。

| 不寫 | 改寫成 |
|---|---|
| zoom ≥ 13 | 放大地圖後才會顯示 |
| polygon／geometry | 區域、範圍／位置、座標 |
| v1 僅／coverage | 目前只有／涵蓋範圍 |
| null 不補 0 | 沒有資料的日子會留白，不當成 0 |
| 見 popup | 點開可看 |
| 上游未提供 | 來源沒有提供（河川的「上游」照用） |
| 快照 | 資料日期、每天更新 |
| 幾何／粒度 | 圖形、位置／單位（日、月、縣市…） |

- **錯誤訊息＝哪個沒載入＋可以怎麼做**：例「近 24 小時的趨勢沒有載入，請關閉後再點一次」。寫的做法要真的有效；有重試按鈕就寫「請按重試」。程式錯誤原文放 `title`，不放進句子。
- **自動檢查**：`src/i18n/__tests__/plainLanguage.test.ts` 掃 `zh-TW/*.json`；正當例外列在 `plainLanguage.allow.json`。英日文不自動擋，改中文時一起改。

## 7. 禁止事項總表

| ❌ 不要 | ✅ 改成 | guard |
|---|---|---|
| 中文用等寬字（`FONT_DATA` 包中文） | 容器 `FONT_CJK`，只把數字包 `FONT_DATA` | `font-data-on-cjk` |
| 寫死 hex／rgba（元件、CSS） | token／`var(--…)`；資料色見 §3.16 | `hex-literal-in-ui-css`（CSS） |
| 原生 `type="range"` | `controls/Slider`（圖層控制走 `ParamControlList`，內部同一元件） | `native-range` |
| 寫死 ≥10 的 `zIndex`／`z-index` 數字 | `Z_INDEX.*`／`var(--z-*)`，同層靠 DOM 順序（§5.25） | `raw-z-index` |
| 沒有功能的占位按鈕（「規劃中」設定鈕等） | 有功能時再加入口 | — |
| 會切換文字的按鈕寬度跟著文字跳 | 固定寬或最小寬（§5.27） | — |
| `▶` `▼` 字元當 chevron／播放 | lucide `ChevronRight`／`Play` | `triangle-chevron` |
| 英文大寫 eyebrow、`uppercase` | 中文 eyebrow，不轉大寫 | `uppercase-eyebrow` |
| 控制項英文標籤 | 中文 `labelPrefix` | `english-control-label` |
| 另開一套淡色色票 | `LIGHT`／`--light-*` | TS↔CSS 同值測試 |
| 載入 web font、引用 Inter／JetBrains Mono／Georgia／宋體 | `--font-cjk`／`--font-data` | `web-font` |
| 新根容器沒設 `fontFamily`（落到襯線字） | 根節點設 `FONT_CJK` | — |
| 印 `datasetId` 等內部代號 | 人類可讀映射 | `internal-id-display`（記錄） |
| `SURFACE.*` 當按鈕底 | `CONTROL.*` | — |
| 純文字「×」關閉鈕 | `<X size={14}/>` | — |
| 缺值顯示 0 | 「—」或不渲染 | — |
| 手寫圖層控制 JSX | `layerParamsSpec.ts` 規格 | `layerConsistency` |
| 自訂新 radius／font size | §3.10／§3.13 階 | — |

## 8. 新增 UI checklist

PR 前逐項勾（貼進 PR 描述）：

- [ ] 顏色全部來自 `designTokens.ts`／`tokens.css`；資料色（§3.16）有註明來源
- [ ] 淡色底圖（`light`／`streets`）下看過，淡色值取自 `LIGHT`／`--light-*`
- [ ] 容器 `FONT_CJK`；只有數字／時間／座標／代碼用 `FONT_DATA`＋tabular-nums
- [ ] 字級、圓角、間距、陰影在 token 階上
- [ ] 所有使用者可見文字是中文；英文代碼只以小字附註；沒有 `uppercase`
- [ ] 沒有顯示內部識別碼；缺值不顯示為 0
- [ ] 面板用 `PanelHeader`（H2，傳 `eyebrow`）；popup 內容用 `Title`／`Row`／中央 `SourceFooter`
- [ ] 控制項符合 §5.7–§5.16（C2 按鈕、分段、原生 select、迷你開關、S1 滑桿、lucide chevron）
- [ ] 圖示按鈕有 `title`＋`aria-label`；開關有 `role="switch"`；focus-visible 有 2px accent 外框
- [ ] 層級用 `Z_INDEX`／`--z-*`，沒有新的寫死數字；新左側面板已加入互斥清單（§5.25、§5.26）
- [ ] 沒有「規劃中」之類沒有功能的按鈕
- [ ] 窄螢幕（手機寬度）不橫向溢出
- [ ] `npx tsc -b` 綠；`npm run lint` 綠；`npx vitest run src/styles/__tests__/designSystemGuard.test.ts`（token 同值）綠
- [ ] 若 guard 顯示違規減少：已執行 `npm run lint:prune` 並 commit 基準
- [ ] 若新增 token：TS 與 CSS 同時加，並補本檔 §3 表格

## 9. 自動檢查（guard）

### 9.1 做法（ratchet）

- 全部在 ESLint（2026-10-18 起）：`npm run lint`（CI step「Lint」）。基準是根目錄 `eslint-suppressions.json`（每檔每規則的筆數）。錯誤訊息直接指出檔名、行號、怎麼改與本檔章節。
  - **TS／TSX**：規則 `eslint-rules/rules/design.js`，id 為 `pulse/design-<規則>`。
  - **CSS**：`@eslint/css`（只用它的解析器，不開它的 recommended）＋本地規則 `eslint-rules/rules/css.js`，id 為 `pulse/design-css-<規則>`。註解不算違規。
  - RuleTester 樣本在 `eslint-rules/__tests__/`（`rules.test.js`、`cssRules.test.js`），套用範圍釘在 `config.test.js`。
  - `src/styles/__tests__/designSystemGuard.test.ts` 只剩 TS↔CSS token 同值測試（行為性一致檢查，不是禁用寫法）。
- 範圍：`src/**/*.{ts,tsx,css}`，排除 `__tests__`、`__fixtures__`／fixture、`*.test.*`。
- **任何檔案計數增加、或新檔案出現違規 → 失敗**。
- 計數減少：ESLint 會報「有沒用到的 suppression」而失敗，執行 `npm run lint:prune` 把基準降下來。
- 基準**只會往下降**：**不要**跑 `eslint --suppress-all`／`--suppress-rule`（等於放寬基準）。新規則的初始基準要在 PR 說明筆數來源。
- `// eslint-disable` 註解無效（`npm run lint` 帶 `--no-inline-config`），不能用來繞過。
- ⚠️ **guard 紅燈不可用改基準繞過**。唯一例外是本檔 §4.2／§3.16 已登記、或經拍板新增的刻意例外——先改本檔登記，再在 PR 說明為何調整基準。

### 9.2 規則與目前基準（2026-10-18）

TS／TSX 欄的規則 id 是 `pulse/design-<規則>`，CSS 欄是 `pulse/design-css-<規則>`（`hex-literal-in-ui-css` 為 `pulse/design-css-hex-literal`）；基準都在 `eslint-suppressions.json`。

| 規則 | 擋什麼 | 擋／記錄 | 基準筆數（檔案數）TS／TSX | CSS |
|---|---|---|---|---|
| `web-font` | `fonts.googleapis`、`@font-face`、`"JetBrains Mono"`、`Inter,`、`Georgia`、`Songti`（TS 只看字串） | 擋 | 0（0） | 0（0） |
| `hex-literal-in-ui-css` | `src/research/*.css`、`src/components/**/*.css` 的 `#rgb`／`#rrggbb`（`src/styles/**` 除外） | 擋 | — | 4（2） |
| `native-range` | `type="range"`／`type: "range"`（只有 `controls/Slider.tsx` 除外） | 擋 | 0（0） | — |
| `triangle-chevron` | `▶` `▼` 與 escape（註解與 `▲▼` 趨勢成對不算） | 擋 | 5（4） | 0（0） |
| `english-control-label` | `layerParamsSpec.ts` `labelPrefix` 英文開頭 | 擋 | 1（1） | — |
| `uppercase-eyebrow` | `textTransform: "uppercase"`／`text-transform: uppercase` | 擋 | 1（1） | 2（1） |
| `font-data-on-cjk` | 啟發式：style 含 `FONT_DATA` 的 JSX 元素，直接文字含中文 | 擋 | 0（0） | — |
| `raw-z-index` | `zIndex: <n>`／`z-index: <n>` 且 n ≥ 10（`src/styles/**` 定義檔除外；0–9 元件內部小值不算） | 擋 | 15（14） | 0（0） |
| `internal-id-display` | 啟發式：`datasetId` 放進 JSX 子節點或 `title`／`label`／`desc`／`text` 欄位 | **只記錄**（ESLint warning） | 0 | — |

`raw-z-index` 於 Phase Q 新增，基準由當下程式碼建立（其他規則的值同時只降不升）。CSS 規則 2026-10-18 由 vitest 搬進 ESLint，筆數逐檔沿用舊基準。已登記的特例（§5.25 特例表）也計在基準內——它們不會再增加，但也不會自動歸零。

**誤判與漏判**：
- `font-data-on-cjk` 改成 ESLint（AST）後跨行的 JSX 也會命中（2026-10-18 因此修掉 `App.tsx` 地名開關按鈕 1 處）；只看元素的直接文字，子元素裡的中文不算。正確混排寫法（中文在外、數字 span 在內）不會誤判。
- `internal-id-display` 會命中「先顯示標題、查不到才 fallback 代號」的寫法（`DataSourcePanel.tsx` 原有 2 處屬此類，2026-10-03 已修）；但也可能把合法的 tooltip 或除錯欄位算進去，因此只記錄不擋。
- `web-font` 的 `Georgia` 也會命中資料中的國名（目前 0 筆）；遇到時把字串移到資料檔（`src/data/**` 同樣受掃描，需在 PR 說明）。
- `raw-z-index` 只看 `zIndex:`／`z-index:` 後直接接數字的寫法；`zIndex: cond ? 50 : 10`、字串拼接或變數不會命中（漏判）。註解行不算。
- `triangle-chevron` 同時擋播放鍵 `▶`（應改 lucide `Play`）；`▲▼` 成對的升降趨勢不擋。

## 10. 遷移狀態

### 10.1 歷史

| Phase | 範圍 | 狀態 | Commit／PR |
|---|---|---|---|
| 0 | 建 `designTokens.ts` + 本文件 | ✅ | `d9aaf28` |
| 1 | 面板背景＋陰影 → `SURFACE`／`ELEVATION` | ✅ | `1cb6f9b` |
| 2 | `"monospace"` → `FONT_DATA` | ✅ | `86391f4` |
| 3 | 散落 rgba 白 → `COLORS.text*` | ✅ | `cc744e1` |
| 4 | borderRadius／fontSize 收斂 | ✅ | `7ee817b` |
| 5 | 災害語意色對齊 `LAYER_COLORS` | ✅ | `c6a4e7e` |
| 6 | CloseButton／Loading 統一 | ✅ | `22c8d64` |
| A | `tokens.css` 全站 CSS 變數、系統字 stack（不載 web font） | ✅ | UI 統一第一輪 |
| B | popup 容器改 `FONT_CJK`、`Row mono` | ✅（mono 只套 4 處） | |
| C | 共用 `Title`（13 檔收斂） | ✅ | |
| D | F2 `SourceFooter` 中央掛載＋排除清單 | ✅ | |
| E | popup 全部停靠右下、R2 選取圈、L2 群組、時間軸 `border-left` | ✅ | |
| F | `CONTROL.*`、research／member CSS 接 token、research 頁暗色化 | ✅ | |
| G | 工具列 T2、B3 底圖、P2 拍攝模式 | ✅ | |
| H | 即時情報 H2、分段、徽章兩公式 | ✅（無淡色） | `cb7ba0c4` |
| I | 圖層控制 V2＋S1、標籤中文化 | ✅ | `79a23cf8`、`6b0ffa34` |
| K | 資料來源面板 D1 | ✅ | `75c4c669` |
| J | 淡色／控制 token 收斂、本文件改寫、參考頁、guard | ✅ | #368 |
| L | 即時情報 Intel 面板淡色主題（`intelTheme.tsx` palette／徽章對比公式） | ✅ | `220a7685`、`5ebb3fb4` |
| M | 左下時間軸 TL3 刻度軸（即時＋歷史） | ✅ | `20d1fd94`、`cc8c2827` 起 |
| N | 第二輪：Layers 主題列 LT1、Inter 殘留改 `FONT_CJK`、移除 rail 設定鈕（S1） | ✅ | `efff01d4`、`099cf4c6`、`4a643ac6` |
| O | 第二輪：`Z_INDEX` 層級（Z1）＋左側面板互斥、手機標頭 M1 | ✅ | `8b4a6f43`、`a22daf14` |
| P | 第二輪：說明／分享視窗 H2、分享欄位 `1fr auto`、共用滑桿 `controls/Slider` | ✅ | `1370a736`、`3f8b9741`、`8c7f9fd5` |
| Q | 第二輪收尾：置中視窗／對話浮層／會員面板歸層、Agent 透明度滑桿與圖層滑桿收斂到 `controls/Slider`、guard `raw-z-index`、本文件與參考頁 | ✅ | `54728865`、`6c43deb2`＋本文件 commit |
| R | 第二輪：時間軸 TC3（收合膠囊＋展開單列 TC1、底邊與右下停靠區共用 `LAYOUT.mapBottomInset`）、Agent 活動卡固定右上不受左側互斥影響（A1） | ✅ | `965deb17`、`8d52327c`＋本文件 commit |
| S | 載入狀態條（§5.30，取代 `LoadingIndicator`）、Agent 處理中光暈平滑化（§5.31） | ✅ | #390 |
| R1 | 地圖圖層規格 R1：`mapStyleScale.ts`、統計細縫與缺值斜線、`legendKit`（§5.32）、圖例標題中文化、地圖中文字型 | ✅ | #391 |
| R2a | 地圖點圖層 registry 192 層：固定分階、底圖色描邊、即時光暈上限（`pointTiers.ts`、`pointSpec.ts`） | ✅ | #392 |
| ST | 車站：高鐵／台鐵光柱預設關、捷運「Mapbox 點位／實際範圍（光暈示意）」顯示模式 | ✅ | #393 |
| CARD | 分析卡片頁 `/card/<slug>`（§5.34）；數值依 `value_kind` 格式化 | ✅ | #394、#399 |
| T | 開站畫面 W2＋M2（§5.33）、左側停靠面板統一底色與上緣（§5.1）、地形只在傾斜時載入 | ✅ | #395 |
| R2b | hook／factory 點圖層 122 層套分階與描邊、11 層改泡泡 B、資料編碼描邊保留、日本宗教 z ≤ 8 不畫描邊 | ✅ | #396 |
| TC3 修正 | 時間軸「尚無資料」小標浮在冒號上方、不佔列寬（§5.24） | ✅ | #397 |
| R2c | 火災傷亡外框暗淡對比、特殊船舶可信度淡化乘透明度、火災圖例註記改 `LegendNote` | ✅ | #398 |

### 10.2 區塊狀態

| 區塊 | 狀態 | 備註 |
|---|---|---|
| 停靠 popup（B 版、Title、Row、F2） | ✅ 符合 | `Row mono` 只套在少數純數值列，41 個 `*Panels.tsx` 尚未逐一過 |
| 選取圈 R2 | ✅ 符合 | |
| 工具列 T2／底圖 B3／拍攝模式 P2 | ✅ 符合 | |
| 圖層控制 V2＋S1 | ✅ 符合 | 1 個英文標籤（「Bloom 高樓門檻」）在 guard 基準 |
| 資料來源面板 D1 | ⚠️ 部分 | 2 處 `datasetId` fallback 當標題 |
| 與 Agent 協作面板、研究頁、活動時間軸 | ✅ 符合 | 分析色階漸層屬資料色例外 |
| 會員專區 | ✅ 符合 | |
| Layers 面板主題列／大分類／L2 群組 | ✅ 符合（LT1） | 群組標題與大分類細線顏色仍 inline hex |
| 即時情報 | ✅ 符合 | Phase L：暗／淡皆吃 `intelTheme.ts` palette；監看模式新版 P5 起跟底圖主題（§5.35 H2），舊版維持全暗 |
| 面板標頭（非 H2 分支） | ⚠️ 部分 | `PanelHeader` 未傳 `eyebrow` 的分支字型已改 `FONT_CJK`，版面仍是舊標頭 |
| 說明／分享視窗 | ✅ 符合 | H2、語言分段、`kbd`、分享欄位 `1fr auto`（§5.27） |
| 手機標頭 | ✅ 符合（M1） | 手機時間軸條淡色時仍是暗色底（§10.3） |
| 層級（z-index） | ⚠️ 部分 | 表內元件已歸層；仍有 17 處寫死數字（15 檔，含已登記特例），見 §5.25 與 guard 基準 |
| 圖例 | ⚠️ 部分 | `legendKit` 已上線（§5.32）；R4 已對齊 28 個不一致圖例（[`map-layers.md`](./map-layers.md) §4.3）；`LegendPanel.tsx` 手寫色票剩 6 處（ratchet 只准減少） |
| 載入狀態條（§5.30） | ✅ 符合 | #390 |
| Agent 處理中光暈（§5.31） | ✅ 符合 | #390 |
| 開站畫面（§5.33） | ✅ 符合 | #395 |
| 左側停靠面板（底色／上緣，§5.1） | ✅ 符合 | #395；Agent 面板 CSS 以字面值對齊 `LAYOUT.leftDockTop` |
| 分析卡片頁（§5.34） | ⚠️ 部分 | 只有暗色；視覺值未逐項稽核 |
| 地圖圖層數值（點／線／面／圖例） | ⚠️ 部分 | R1–R5、R7 已套用（R1 統計細縫、缺值／遮蔽斜線、地圖中文字型、圖例標題；R2 點；R3a／R3b 線面與網格影像文字；R4 圖例色；R5 密集點熱區＋密度透明度；R7 熱區／網格色盤可選）；只剩 R6 Three.js／Mapbox 切換未做。盤點 `docs/design-system/layer-style-inventory.json`；拍板結果 [`map-layers.md`](./map-layers.md) §7 |
| 左下時間軸（TC3） | ✅ 符合 | 即時／歷史共用 `TimelineShell`＋`TimeAxis`；刻度標籤 9.5px、時間 15px 依設計稿，不在 7 階字級上 |

### 10.3 未處理（已知，誠實列出）

| 項目 | 現況 | 位置 |
|---|---|---|
| 手機時間軸條 | 淡色底圖時仍是暗色半透明底 `rgba(0,0,0,0.4)`，未跟淡色主題 | `App.tsx` 手機分支（Timeline 條） |
| 未歸層的 z-index | `MobileBottomSheet` 40、`MonitorPanel` 40、即時情報／衛星面板 30（屬 Z1 互斥面板，但層級仍比 `floatingPanel` 高）、衛星詳細卡 35、`ManeuverCompareModal` 100、`AirportSelector` 100、Monitor 看板內部 20／30 | guard `raw-z-index` 基準 |
| `Z_INDEX.toast` 無使用者 | 提示訊息必須高於 1000 的資料更新中遮罩，目前以特例 3000 保留；若要讓提示訊息進表，需先決定把遮罩歸層或把 toast 值提高到 1000 以上 | `TransientNotice.tsx`、`App.tsx` `gatedNotice` |
| modal 層混入對話浮層 | `ChatPanel` 與手機會員面板暫放 modal 層、靠 DOM 順序在視窗之下；表上缺一個「彈出層之上、置中視窗之下」的側欄／底部面板槽位 | `App.tsx`、`ChatPanel.tsx`、`memberPanel.css` |
| 設定（Settings） | 第二輪已移除 rail 上沒有功能的設定鈕（S1）；目前沒有設定入口，真的有設定需求再加（§1「不放沒有功能的按鈕」） | — |
| 等寬中文 | 3 處 | `FoodPriceBoard.tsx`、`TelecomStatusCard.tsx`、`ManeuverCompareModal.tsx` |
| popup 暗色連結色 | `DARK_FEATURE.link = #7DD3FC`，與 `COLORS.link #7fb2ff` 不同；本輪只做等值替換未改 | `featureTheme.tsx` |
| 其他手刻淡色物件 | `UserAvatar`（陰影、分隔線、hover 值不在 token 階）、`InfoModal` palette、`ChatPanel`（`LayerSidebar` 開關色已於 2026-10-03 面板統一 A 段改用共用列開關）（`LIGHT_LEGEND` 已移到 `legendKit.tsx` 並取 `LIGHT` 值） | 各檔 |
| 圖例暗色底與框 | `DARK_LEGEND.bgSubtle`／`border` 是 inline rgba，不是 token | `legend/legendKit.tsx` |
| Layers rail palette | `BORDER`、`BANNER_BG`、`SEARCH_BG`、`TOGGLE_*`、`ROW_*` 等仍 inline hex（暗淡兩套） | `sidebar/railTheme.ts` `DARK_PALETTE`／`LIGHT_PALETTE` |
| `LAYOUT` 無 CSS 變數 | Agent 面板寫死 `top: 80px; left: 64px`，與 `LAYOUT.leftDockTop` 需人工同步 | `research/mainMapConnection.css` |
| 地圖常數未接線 | `mapStyleScale.ts` 的 `LINE_WIDTH`／`lineWidthExpr`、`LINE_DASH`、`LINE_OPACITY`、`FILL_OPACITY`、`LABEL` 已定義，還沒有圖層引用（R3）；`HEATMAP`、`POINT_OPACITY` 已由 R5 接線 | `src/map/mapStyleScale.ts` |
| embed／卡片地圖字型 | embed 與分析卡片頁（皆 MapLibre）未設 `localIdeographFontFamily`，是否需要未驗證 | `src/embed/EmbedApp.tsx`、`src/card/CardMap.tsx` |
| 分析卡片頁只有暗色 | `CARD_THEME = "dark"`，沒有淡色版（§5.34） | `src/card/cardStyle.ts` |
| 捷運顯示模式標籤 | 「Mapbox 點位」含英文品牌名，與 §6.1 中文優先不一致，待決 | `src/data/transportHubTypes.ts` |
| popup 暗色外框 | `rgba(100,170,255,0.25)` inline 字面，不在 `BORDER` 階上（`BORDER.accent` 為 0.55） | `FeatureInfoPanel.tsx` |
| 淡色錯誤色 | tokens `--light-status-err #b42318` vs 設計稿 `#b91c1c` | 以 token 為準，設計稿未同步 |
| 按鈕 pressed 態 | 未定義 | §5.7 |
| 點圖層字面值（R2） | `overlayRegistry.ts` 裡 192 個點圖層的 `circle-radius`／`circle-stroke-*` 字面值已被 `pointSpec.ts` 覆寫、不生效；改大小請改 `pointTiers.ts`，字面值逐層調整時清除 | `src/map/pointSpec.ts` |
| 泡泡圖層（P-1 B 後續） | registry 38＋hook 16＝54 個依資料放大的點圖層仍用各自的半徑範圍，部分還隨縮放；待逐層改成 M3（面積∝值、rMin 4／rMax 28）。泡泡即時層（`newsEvents`、`a1AccidentRealtime`）的光暈半徑未設上限 | `pointTiers.ts` 的 `B`、`pointSpec.ts` |
| 圖例手寫色票 | `LegendPanel.tsx` 剩 6 處手寫 `width／height` 色票（表演場館大小對照、航空空域虛線框、電網 1.5px 線、離岸風電複合圖樣），kit 尚無對應元件；ratchet 只准減少 | `legendKit.test.ts` |
| 圖例精簡版（LG-9） | 只有 `LegendNote` 會在停靠 popup 開著時收起；手寫註記 div 不會 | `LegendPanel.tsx` |
| 點圖層資料編碼描邊（registry） | #392 曾把 34 層依資料變化的描邊蓋成細縫，#401 還原（`withPointSpec` 以 `isDataDriven()` 判斷）。#401 合併前以本列為準 | `src/map/pointSpec.ts` |

## 11. 未納入 token 的範圍與 KEEP OUT

**未來題目**（有需求再開，開時更新本節）：

- transition／duration／easing（現行慣例：hover .15s、淡入淡出 .3s、脈衝 1.8s）。
- Breakpoint tokens（目前 JS `isMobile`）。
- Control sizing 通用 scale（目前規格寫在 §5.7–§5.14）。
- 全站主題切換（目前各子系統依 `isDarkTheme` 選 palette／觸發 class）。

**KEEP OUT**：

- ❌ 不引入 Tailwind／CSS Modules／styled-components。
- ❌ 不抽 `Button`／`Card` 通用元件庫。
- ❌ 不改 `LAYER_COLORS` 結構。
- ❌ 不一次大爆炸改全部元件——每 Phase 獨立 PR。
- ❌ 不反向把 `intelTokens` 改成 re-export from `designTokens`。
- ❌ `SURFACE.*` 不當互動底色（即使數值相同）。

**決策紀錄**：`CONTROL.*` 於 2026-09-27 開啟（handoff §4a 拍板 #4、第三輪 C2），原 Phase 0–6 列為「未來題目」；`LIGHT`／`SLIDER`／`SELECTION_RING`／`COLORS.link`／`statusDerived`／`CONTROL.optionBg` 於 2026-09-28 Phase J 由各元件的候選值收斂而來（值不變）；`Z_INDEX` 於 2026-09-28 第二輪 Phase O 開啟（原列「未來題目」），Phase Q 補齊置中視窗與特例登記。

## 12. 相關文件

- 資料夾入口：[`README.md`](./README.md)（檔案地圖、程式裡的唯一來源、維護流程）；每輪決定：[`CHANGELOG.md`](./CHANGELOG.md)
- 活的元件頁：`tools/design-system.html`（原始碼 `src/design-system/`；`npm run dev` 後開 `/tools/design-system.html`）；靜態快照 [`reference.html`](./reference.html)（`npm run design:snapshot`）
- 地圖圖層視覺規格：[`map-layers.md`](./map-layers.md)（盤點資料 [`layer-style-inventory.json`](./layer-style-inventory.json)，`npm run design:audit-layers` 重產；拍板比較頁 [`map-layer-picks.html`](./map-layer-picks.html)）
- 拍板與設計稿：`docs/features/ui-consistency-audit-20260927/`（`handoff.md` §4a、`proposal.md`、`ui-unification-sheet.html`、`popup-density-variants.html`、`ui-controls-sheet.html`、`timeline-sheet.html`、第二輪 `round2-sheet.html`、時間軸 `timeline-compact-sheet.html`、載入提示 `loading-status-sheet.html`、開站 `boot-screen-sheet.html`→`boot-motion-sheet.html`→`boot-wait-sheet.html`→`boot-w2-tuner.html`）
- 地圖圖層套用計畫：`docs/features/map-layer-restyle/`（`PLAN.md`、`handoff-r2-hooks.md`、`handoff-r2-hooks-fix.md`、分階比較頁 `r2-tiers.html`）
- `CLAUDE.md` §5／§5a／§7、`docs/development-rules.md` §4a（圖層 UX 四鐵則）
- `.claude/memory/INCIDENTS.md`（舊 `docs/known-issues.md` 已併入）

## 13. 地圖圖層視覺規格

地圖上的資料圖形（點、線、面、3D、熱區、網格、影像、地圖文字標籤）與圖例樣式另有專檔：[`map-layers.md`](./map-layers.md)。本檔 §3 的 token 規則管 UI chrome；地圖圖形的顏色屬 §3.16「資料色」，數值階（點半徑、線寬、面透明度、描邊、圖例色票尺寸）在專檔定義。

- **進度（2026-10-04）**：R1（#391）、R2 點（#392／#396／#398）、R3a 線面 registry（#461）、R3b 線面 hook＋網格／影像／文字／擠出（#475）、R4 圖例對齊（#465／#468）、R5 密集點熱區＋密度透明度（#498）、R7 熱區／網格色盤可選（#510）已上線；只剩 R6 Three.js／Mapbox 切換（待使用者決定範圍）。主體點半徑中位 z10／z14 皆 4.5；線寬、面透明度的盤點中位值仍是 2026-09-28 數字。
- **拍板（2026-09-28）**：點 S 3／M 4.5／L 6.5 固定半徑（不隨縮放）、描邊暗 `#0a0a14`／淡 `#ffffff` 1px；線 細／標準／強調 三階（隨縮放）、不加外框；面 分級 0.55／覆蓋 0.35／背景 0.15／網格 0.7；密集點低縮放用熱區；暗淡只換色不換尺寸；缺值統一透明底＋細斜線；Three.js 圖層加「基本點線面」模式、預設 Mapbox；圖例 8 型規格、標題中文在前英文小字在後；2026-09-28／29 追加：hook 依資料半徑的 11 層改泡泡、依屬性變化的描邊保留、車站光柱預設關。完整清單見專檔 §7。
- **數值來源**：`src/map/mapStyleScale.ts`（拍板數值）；點分階 `src/map/pointTiers.ts`（改點大小只改這裡，不改 `overlayRegistry.ts` 字面值）；registry 點圖層集中套用 `src/map/pointSpec.ts`。
- **資料與工具**：`docs/design-system/layer-style-inventory.json`（逐層數值、檔案、四鐵則、圖例問題）；`npm run design:audit-layers` 重產；逐層調整照專檔 §6 工作流。
- **參考頁**：活的元件頁 `tools/design-system.html` 地圖圖層區塊；靜態快照 [`reference.html#map-layers`](./reference.html#map-layers)；拍板比較頁 [`map-layer-picks.html`](./map-layer-picks.html)（真實底圖 1:1）。
- 分析結果圖層的規格已定案於 `docs/features/viz-library/DECISIONS.md`，專檔引用不重寫。
