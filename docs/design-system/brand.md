# 品牌識別

> Mini Taiwan Pulse 對外長什麼樣子、怎麼稱呼自己。**這是品牌識別的唯一入口**；數值與規格只寫正本位置，不在這裡重抄。
> 最後核對：2027-01-02（逐項對過程式現值）。
> 做畫面時先看 [`spec.md`](./spec.md)；做對外的東西（分享圖、文章、貼文、海報、影片）先看這一份。

## 1. 名稱與說法

| 項目 | 現行寫法 | 正本 |
|---|---|---|
| 產品名 | **Mini Taiwan Pulse**。三個字首大寫，不翻譯，三語都用英文 | `src/App.tsx` 字標、`index.html` `og:site_name` |
| 開站畫面 | `MINI TAIWAN PULSE`，全大寫、PULSE 用強調色。只有這裡用 | `spec.md` §5.33 |
| 手機標頭 | `MTP`。只用在放不下全名的地方，不用在對外文字 | `src/App.tsx` 手機標頭 |
| 部落格 | **Pulse 筆記** | `src/blog/generator.ts` `BLOG_NAME` |
| 一句話說明 | 台灣即時脈動地圖 | `index.html` `<title>` |
| 標語 | 用開放資料，把台灣畫成一張會呼吸的地圖。／Taiwan as a living map, drawn from open data。說明文字較長時，後面接「也能看其他國家的開放資料。」 | `index.html`、`public/llms.txt` |
| 作者署名 | Migu | `src/blog/generator.ts` `BLOG_AUTHOR` |

## 2. 圖示與字標

| 項目 | 現況 | 正本 |
|---|---|---|
| 圖示 | 深色圓底、三道往上拱的弧線（藍、青、橘）、頂端一個黃點 | `public/favicon.svg`（所有頁面共用）；手機主畫面 `public/apple-touch-icon.png`（180×180，由同一份 SVG 輸出） |
| 字標 | 等寬粗體文字，不是圖檔 | `spec.md` §4.2、§5.18 |
| 開站主視覺 | 台灣與離島輪廓、九個城市點由北往南亮起 | `spec.md` §5.33、`src/components/boot/` |

圖示四色（只用在圖示，不是介面色）：`#64aaff`、`#1ad9e5`、`#ee6c00`、`#ffd54f`，圓底 `#0a0a14`。

## 3. 顏色與字型

| 項目 | 規則 | 正本 |
|---|---|---|
| 品牌主色 | 就是介面強調色：暗底 `COLORS.accent`、淡底 `LIGHT.accent`。不另設第二個品牌色 | `spec.md` §3.4、§3.9；`src/styles/designTokens.ts` |
| 底色 | 深色是預設，淡色是對等的第二套；新東西兩套都要做 | `spec.md` §1、§3.1、§3.9 |
| 資料色 | 圖層、圖例的顏色代表資料，不拿來當品牌色，品牌色也不代表好壞 | `spec.md` §3.16、`map-layers.md` |
| 字型 | 系統字，不載入網路字型。中文用正文字族，數字、時間、座標用等寬字族 | `spec.md` §4 |

## 4. 語氣

| 用在 | 原則 | 正本 |
|---|---|---|
| 網站介面 | 寫給沒看過本站的人；先講最重要的事，限制要留著 | `spec.md` §6，白話規則 §6.7 |
| 部落格長文 | 依寫作流程，數字先查證，不出現內部名稱 | `.claude/skills/blog-writing/SKILL.md` |
| Threads 貼文 | 個人語氣，和網站介面不同 | GIS 工作區 `knowledge-radar/threads/STYLE.md` |

三者共通：缺資料不寫成 0，推估和實測分開講，標明資料時間與來源。

## 5. 對外圖片

| 項目 | 現況 | 正本 |
|---|---|---|
| 網站分享預覽圖 | 1200×630，深色地圖、左下字標 | `public/screenshots/og-image.jpg`；版型 `scripts/design/brand/og-image.html`。用瀏覽器開 `?bg=<底圖網址>`，1200×630 截圖後存成 JPG |
| 文章封面 | 深色、淺色各一張，只用正式站截圖 | `.claude/skills/blog-writing/SKILL.md` §6 |
| 網站截圖 | 用拍攝模式 | `spec.md` §5.20 |
| 地圖來源標示 | 對外圖片要看得到 Mapbox 與 OpenStreetMap 的標示 | `spec.md` §5.38 |
| 海報與動畫 | 另一套視覺，標題用宋體、內文用黑體，不套用介面字型 | GIS 工作區 `map-atelier/STYLES.md`、`shared/lib/poster.py` |

## 6. 已決定與待完成

站主 2027-01-02 決定：

| 題目 | 決定 | 狀態 |
|---|---|---|
| 一句話說明 | 全部用「台灣即時脈動地圖」 | 已改分享預覽圖 |
| 標語 | 全部用「把台灣畫成一張會呼吸的地圖」 | 已改分享預覽圖 |
| 圖示檔 | 用現有圖案輸出成檔案，不重新設計 | 已補 `favicon.svg` 與手機主畫面圖示 |
| 多國資料 | 名稱不變，說明補一句「也能看其他國家的開放資料。」 | 已改網站說明與 `llms.txt` |
| 海報與影片署名 | 固定在角落放小字「Mini Taiwan Pulse」與資料來源 | 位置與大小等樣張定案 |

## 7. 怎麼保持最新

1. 改名稱、標語、圖示、主色、字型或對外圖片時，同一個 PR 更新這一份。
2. 改 `spec.md` 或 `map-layers.md` 時，同一個 PR 在 [`CHANGELOG.md`](./CHANGELOG.md) 記一筆。`npm run check:design-log` 會擋。
3. 第 6 節有新決定或完成時，把結果移到對應章節，並在 `CHANGELOG.md` 記下日期。
