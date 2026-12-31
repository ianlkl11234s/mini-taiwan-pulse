# Mini Taiwan Pulse

**把台灣的公開資料，放進同一張會動的 3D 地圖。**

看飛機、船和列車移動，查一個鄉鎮的人口、房價和災害風險，也能和其他國家比較。
打開瀏覽器就能用，免費，不用登入。

### [▶ 打開地圖](https://mini-taiwan-pulse.itsmigu.com)

[English](README.md) · **繁體中文** · [日本語サイト](https://mini-taiwan-pulse.itsmigu.com/?lang=ja) · [讀文章](https://mini-taiwan-pulse.itsmigu.com/blog/) · [最近更新](https://github.com/ianlkl11234s/mini-taiwan-pulse/releases) · [回報問題](https://github.com/ianlkl11234s/mini-taiwan-pulse/issues)

[![最新版本](https://img.shields.io/github/v/release/ianlkl11234s/mini-taiwan-pulse?label=%E6%9C%80%E6%96%B0%E7%89%88%E6%9C%AC)](https://github.com/ianlkl11234s/mini-taiwan-pulse/releases) [![發布日期](https://img.shields.io/github/release-date/ianlkl11234s/mini-taiwan-pulse?label=%E7%99%BC%E5%B8%83%E6%97%A5%E6%9C%9F)](https://github.com/ianlkl11234s/mini-taiwan-pulse/releases) [![程式碼授權：MIT](https://img.shields.io/badge/%E7%A8%8B%E5%BC%8F%E7%A2%BC-MIT-blue)](LICENSE)

[![台灣上空的飛機、周邊海域的船和鐵路上的列車正在移動，畫面經過加速](docs/images/live-traffic.gif)](https://mini-taiwan-pulse.itsmigu.com/?v=1&layers=flights,ships,rail&lng=121&lat=23.75&z=7.5&pitch=45&bearing=-10&style=dark)

## 從一條捷運線開始

2025 年 12 月 29 日，Migu 受到 [Mini Tokyo 3D](https://minitokyo3d.com) 啟發，把台北的淡水信義線放上地圖，看列車在上面跑。後來加入更多路線，再加入飛機和船。一年後，這張地圖有：

| 內容 | 數量 |
|---|---|
| 可以打開的圖層 | 三千多個 |
| 國家與地區 | 30 個，包含台灣 |
| 台灣的圖層主題 | 30 多個，從交通、醫療到農業、選舉 |
| 鄉鎮市區檔案 | 368 份，涵蓋全台 |
| 介面語言 | 中文、英文、日文 |
| 用這些資料寫成的文章 | 30 多篇 |

## 從一個問題開始

點下面的連結，地圖會直接打開對應的畫面。

| 你想知道 | 打開地圖 |
|---|---|
| 天上有哪些飛機？ | [看航班](https://mini-taiwan-pulse.itsmigu.com/?v=1&layers=flights&lng=121&lat=23.75&z=7&style=dark) |
| 台北的捷運和火車開到哪了？ | [看列車](https://mini-taiwan-pulse.itsmigu.com/?v=1&layers=rail,railRoutes&lng=121.52&lat=25.05&z=11.6&pitch=55&bearing=20&style=dark) |
| 現在哪裡在下雨？ | [看雷達回波](https://mini-taiwan-pulse.itsmigu.com/?v=1&layers=cwaRadarImagery&lng=120.9&lat=23.8&z=6.8&style=dark) |
| 最近哪裡有地震？ | [看地震](https://mini-taiwan-pulse.itsmigu.com/?v=1&layers=earthquakes&lng=121&lat=23.7&z=6.8&style=dark) |
| 哪些鄉鎮人口最多？ | [看人口](https://mini-taiwan-pulse.itsmigu.com/?v=1&layers=statsDemographicsTownshipPopulationTotal&lng=120.95&lat=23.7&z=7.2&style=dark) |
| 從各地出發，兩小時能到多少人住的地方？ | [看交通可及性](https://mini-taiwan-pulse.itsmigu.com/?v=1&layers=transitReachGrid&lng=121&lat=23.8&z=7.1&style=dark)（模擬） |
| 哪些國家有資料？ | [看地球總覽](https://mini-taiwan-pulse.itsmigu.com/?v=1&lng=95&lat=28&z=1.9&style=dark) |
| 日本有哪些資料？ | [看日本](https://mini-taiwan-pulse.itsmigu.com/?v=1&c=jp&lng=138&lat=37&z=4.6&style=dark) |

想看別的主題，請打開「圖層」，再搜尋關鍵字，例如「醫院」。

## 你可以用它做什麼

| | |
|---|---|
| ![台北的捷運與鐵路路線，圓點是行駛中的列車](docs/images/taipei-rail.jpg)<br>**看東西怎麼移動**：拉動時間軸，看不同時間的位置 | ![臺中市太平區的鄉鎮檔案，左側是排名，右側是工廠分布](docs/images/town-profile.jpg)<br>**認識一個鄉鎮**：看特色、全台排名和內部分布 |
| ![全台各地兩小時內可以到達的人口，西部較多、東部較少](docs/images/transit-reach.jpg)<br>**看情境推演**：例如搭車多久能到、國道怎麼塞 | ![監看模式列出目前影響生活的事](docs/images/monitor.jpg)<br>**掌握今天的狀況**：哪些事和平常不同 |

### 看資料

- **圖層**：依主題打開地圖資料，也可以切換國家。
- **統計**：用顏色比較各縣市或鄉鎮的人口、所得、醫療、治安等數字。
- **地方輪廓**：點一個鄉鎮，查人口、交通、產業、災害，以及在全台的排名。
- **世界**：看全球的氣候、海上交通、通訊和重大事件。
- **衛星**：看衛星的位置、經過台灣的時間與軌道變化。
- **即時情報與監看模式**：看新聞和災害警報，以及停水、交通、天氣有沒有異常。

### 比較和分析

- **左右比較**：把畫面分成兩邊，比較不同圖層、兩個國家或兩個鄉鎮。
- **歷史**：看跨年度的變化，也可以把多個年份並排。
- **模擬**：看假設情境的推估結果。
- **AI 助手**：用一般的話問問題，它會幫你打開圖層或查數字。你要自備 AI 服務的金鑰（API key），費用由該服務向你收取。
- **量測**：在地圖上量距離或面積。

### 保存和分享

- **分享**：按分享鈕複製連結，對方打開就會看到同樣的位置和圖層。
- **會員專區**：收藏常用圖層。登入後可以儲存地點與畫面。
- **嵌入網頁**：把分享連結裡的 `itsmigu.com/?` 改成 `itsmigu.com/embed?`，就能放進文章。有些圖層不支援嵌入。

```html
<iframe
  src="https://mini-taiwan-pulse.itsmigu.com/embed?v=1&layers=railRoutes&lng=121.52&lat=25.05&z=11"
  width="100%" height="480" style="border:0" title="台北軌道路線圖"></iframe>
```

## 用地圖找到的事

我們也用這些資料回答一些有趣的問題。

- [台灣哪些公路、鐵路看得到海？](https://mini-taiwan-pulse.itsmigu.com/blog/mapchallenge-2026-day05-sea-view/)
- [台灣人有多愛 8？用 150 萬筆房屋成交價看數字偏好](https://mini-taiwan-pulse.itsmigu.com/blog/taiwan-lucky-number-eight/)
- [國道看板都在講什麼？205 天的標語，北中南講法不一樣](https://mini-taiwan-pulse.itsmigu.com/blog/taiwan-freeway-signs/)
- [看全部文章](https://mini-taiwan-pulse.itsmigu.com/blog/)

## 有哪些資料，從哪裡來

台灣的資料主要來自政府公開資料，也使用國際機構和開放社群的資料。下表只列主要來源，每個圖層的完整來源請看網站的「資料來源」面板。

| 主題 | 可以看到 | 主要來源 |
|---|---|---|
| 交通 | 飛機、船、鐵路、公車、公共自行車、國道 | OpenSky Network、交通部 TDX、航港局、高速公路局 |
| 天氣與災害 | 雷達、颱風、地震、淹水、崩塌、斷層 | 中央氣象署、國家災害防救科技中心、水利署、地質調查及礦業管理中心 |
| 人口與社會 | 人口、所得、教育、長照、選舉 | 內政部、財政部、教育部、衛生福利部、中央選舉委員會 |
| 住宅與產業 | 房價、公司與工廠登記、農林漁牧 | 內政部、經濟部、農業部 |
| 醫療與安全 | 醫院、消防、治安、交通事故 | 衛生福利部、消防署、警政署 |
| 環境與能源 | 空氣、水質、海洋、廢棄物、電力 | 環境部、海洋保育署、台灣電力公司、能源署 |
| 文化與自然 | 藝文、宗教、觀光、森林、保護區 | 文化部、觀光署、林業及自然保育署、國家公園署 |
| 太空與全球 | 衛星、全球地震、漁船、網路速度 | Space-Track、USGS、Global Fishing Watch、Ookla |
| 其他國家與地區 | 日本、南韓、東南亞、歐洲、北美等 | 各國政府公開資料、OpenStreetMap、Overture Maps |

底圖來自 Mapbox 和 OpenStreetMap。感謝每一位維護開放資料的人，沒有你們就沒有這張地圖。

## 使用資料前，請先知道

每個圖層的更新時間和涵蓋範圍都不一樣。引用數字前，請展開圖層，按「說明・來源」查看。

- **不是每份資料都是即時的。** 有的幾分鐘更新一次，有的一年一次。
- **空白不代表 0。** 多半是沒有資料。例如都市計畫的墓葬用地，目前只有台北和新北。
- **列車位置是推算的。** 網站依時刻表計算位置，不是列車回傳的，所以看不出誤點。
- **模擬是推估。** 結果來自假設情境，不是實際發生的事。
- **各國的資料多寡不同。** 不同國家的定義和年份也可能不同，請不要直接比較數字。
- **有些圖層上了鎖。** 這些圖層只有站主能開，例如內容敏感，或授權不允許公開的資料。

請不要用這張地圖做避難、航行或其他攸關安全的決定。遇到災害，請以政府機關的公告為準。

## 開發狀態

這個專案持續更新。每一版改了什麼，請看 [Releases](https://github.com/ianlkl11234s/mini-taiwan-pulse/releases) 或[更新紀錄](CHANGELOG.md)。

| 狀態 | 功能 |
|---|---|
| 可以使用 | 圖層、統計、世界、地方輪廓、左右比較、時間軸、分享、嵌入 |
| 測試中 | 監看模式、衛星植被擾動 |
| 持續擴充 | 其他國家的圖層、鄉鎮檔案的項目 |
| 沒有對外開放 | 上鎖的圖層、用 Claude Code 或 Codex 操作地圖做分析 |

## 在自己的電腦上執行

這個 repo 放的是網站的程式。在開發模式下，圖資和統計會自動從我們的公開空間讀取，你不用另外下載資料。但**飛機、船等即時圖層會是空的**，因為它們要連到沒有對外開放的資料庫。如果你只是想看地圖，請直接用[線上版](https://mini-taiwan-pulse.itsmigu.com)。

你需要 [Node.js](https://nodejs.org) 22 以上，以及一組 [Mapbox 金鑰](https://account.mapbox.com/access-tokens/)。

1. 下載程式並安裝套件。

   ```bash
   git clone --depth 1 https://github.com/ianlkl11234s/mini-taiwan-pulse.git
   cd mini-taiwan-pulse
   npm ci
   cp .env.example .env
   ```

2. 打開 `.env`，把 Mapbox 金鑰填進 `VITE_MAPBOX_TOKEN`。
3. 啟動網站，再用瀏覽器打開 <http://localhost:3721>。

   ```bash
   npm run dev
   ```

沒有 Mapbox 金鑰，主地圖打不開。想先看一眼，可以打開不需要金鑰的[嵌入版](http://localhost:3721/embed?v=1&layers=railRoutes&lng=121.52&lat=25.05&z=11)。

### 用了哪些技術

| 用途 | 工具 |
|---|---|
| 網站介面 | React、TypeScript、Vite |
| 地圖與 3D | Mapbox GL JS、Three.js；嵌入版用 MapLibre |
| 即時資料 | Supabase（PostGIS） |
| 大型圖資與統計 | PMTiles、Cloudflare R2 |
| 網站主機 | Cloudflare Workers |

程式結構、開發規則和部署方式，請看[維護文件](docs/MAINTAINING.md)。

## 一起改進

- **發現錯誤或資料不對**：請[開一個 issue](https://github.com/ianlkl11234s/mini-taiwan-pulse/issues/new/choose)，附上分享連結和你看到的問題。
- **想要新的圖層**：也請開 issue，附上資料來源的網址。
- **想改程式**：請先看[貢獻指南](CONTRIBUTING.md)（英文）。你可以用中文發問和送 PR。

想做自己的地圖，可以參考 [tw-gis-map-kit](https://github.com/ianlkl11234s/tw-gis-map-kit)。它把這個網站的做法整理成 Claude Code 的外掛。

## 授權

程式碼採用 [MIT 授權](LICENSE)，你可以自由使用和修改。

**資料不在 MIT 授權範圍內。** 每份資料的授權由原始來源決定，有些不可商用。使用前請到來源確認。

---

這是 Migu 的個人專案。歡迎到 [Threads](https://www.threads.com/@ianlkl1314) 打招呼。
