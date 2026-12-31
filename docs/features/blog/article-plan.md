# Pulse 筆記：文章計劃列表

> 寫作流程看 [`.claude/skills/blog-writing/SKILL.md`](../../../.claude/skills/blog-writing/SKILL.md)。
> 每寫完、改完一篇就更新本表的狀態與 PR 欄；新點子直接加在「候選」最下面。
> 素材來源：Threads 貼文同步檔 `../knowledge-radar/threads/data/posts/*.jsonl`（2026-08-28 最後同步，之後的貼文要先重新同步）。

## 狀態說明

| 狀態 | 意思 |
|---|---|
| 已發布 | 已合併，且正式站看得到 |
| 已合併 | 已合進 develop，等發布 |
| 撰寫中 | 有分支或草稿 |
| 候選 | 素材已盤點，還沒開始 |
| 待定 | 需要使用者先決定（例如主題歸屬） |

## 主題

主題登記在 `src/blog/topics.ts`，依「文章在做什麼」分（2026-10-24 由六類收斂成三類）。文章網址不含主題，換主題不會斷連結。

| id | 中文名 | 放什麼 | 目前篇數 |
|---|---|---|---|
| `layers` | 圖層 | 把資料畫成地圖：軌道、船舶、公車、衛星、宗教、地形、行道樹、氣象與災害 | 2 |
| `analysis` | 分析與模擬 | 用資料問問題：公車擁擠、橋梁斷裂、戰爭繞航、颱風疏散、不動產總市值、AI 分析 Agent | 0 |
| `making` | 製作筆記 | 怎麼做出來的：個人 GIS 資料庫、Monitor 介面與 prompt、設計系統、Claude Code 工作流 | 0 |

## 文章

素材欄的日期是 Threads 貼文日期；「字數」是那幾則原文加總，不是長文字數（每則上限 500 字）。

| # | 暫定標題 | 主題 | 狀態 | 素材（Threads） | 搜尋關鍵字 | 缺口／待查 | 嵌入地圖想法 | PR |
|---|---|---|---|---|---|---|---|---|
| A | 台灣軌道即時地圖：高鐵、台鐵、捷運列車一張圖看 | layers | 已發布（v2.13.0；網址 2026-10-24 改為 /blog/taiwan-rail-realtime-map/） | 2025-12-29～2026-02-06 共 12 則，加 03-01、03-03、07-02（約 7,800 字） | 台灣高鐵即時地圖、台鐵列車即時位置、捷運列車動態 | 封面全台 z7 列車點太小，可換台北構圖或重拍 z8 以上 | 台北捷運 `rsys=trtc`、全台台鐵＋高鐵（2026-08-06、30 倍速） | #670 |
| C1 | Flight Arc：把一天的航班畫成光弧（製作過程） | — | 不寫（Flight Arc 是另一個獨立應用，2026-10-24 使用者決定） | 2026-02-15～07-28 約 21 則中的製作類（三維高度、FR24 額度、OpenSky） | 台灣航班即時地圖、飛機航跡視覺化 | 要從 `../plan-art`、`../flight-arc-graph` 補資料量與做法數字 | flights 回放需快照；目前沒有可用日期，要先匯出 | |
| C2 | 從航跡看見世界：機場進場規律、繞航與颱風疏散 | analysis | 候選（使用者 2026-10-24 確認可寫） | 同上的資料故事類（各機場進場規律、伊朗戰爭繞航、颱風疏散） | 航班繞航、颱風航班、機場進場航線 | 每個事件的日期與航班數要查證，不可憑貼文印象 | 同上 | |
| B | 台灣船舶即時地圖：從 AIS 看海峽貨輪、漁船與海警航跡 | layers | 已合併（#683，等發布） | 2026-02-13、02-14、08-12、08-13（約 2,200 字） | 台灣船舶即時位置、AIS 地圖、海巡 | 素材偏少，技術過程要從 `../ship-gis`、data-collectors 補；船數要查證口徑 | ships 回放需快照 | #683 |
| E | 個人 GIS 資料庫怎麼蓋：從散落資料到 Mini Taiwan Pulse | making | 候選 | 03-28、04-08、04-15、05-01、05-30、06-17、06-24、08-22（約 4,700 字） | 個人 GIS、Supabase PostGIS、開放資料整合 | 架構細節與踩坑要從 gis-platform、`.gis-agent-system` 補 | 不一定要嵌圖 | |
| F1 | 台灣宗教地圖：宮廟、教會與宗祠分布 | layers | 候選 | 2026-08-20 | 台灣宗教地圖、宮廟分布 | 21,490 座等數字要對資料檔 | 靜態圖層可直接嵌 | |
| F2 | 實價登錄地圖：用成交案件看房價與租金 | layers | 候選 | 2025-12-09、2026-06-23 | 實價登錄地圖、房價地圖 | 不動產總市值（07-29）歸 analysis，不放這篇 | 靜態圖層可直接嵌 | |
| F3 | 台灣污染地圖：取水區與污染源 | layers | 候選 | 2026-08-11 | 台灣污染地圖、取水區 | 素材只有 1 則，過程要從 repo 補 | 靜態圖層可直接嵌 | |
| F4 | 農田、灌排、畜牧場與魚塭 | layers | 候選 | 2026-06-02、06-03、07-07、08-03 | 台灣農地地圖、魚塭衛星辨識 | 魚塭辨識的數字與方法要對 repo | 靜態圖層可直接嵌 | |
| F5 | 台灣人口地圖 | layers | 候選 | 2026-03-04 | 台灣人口分布地圖 | 素材只有 1 則；日夜人口是模擬值不可當人均分母 | 靜態圖層可直接嵌 | |
| G1 | 台灣地形地圖（Pulse 站內地形、等高線、海底等深線） | layers | 撰寫中（分支 docs/blog-g-series；2026-10-24 使用者改為要寫，從 Pulse 地形圖層角度，不寫地形版獨立應用） | 2026-07-09、07-15、07-18、07-20 | 台灣 3D 地形、海底地形 | 地形版 Mini-Taiwan 是否獨立應用要先確認 | 靜態圖層可直接嵌 | |
| G2 | 建物高度與建物輪廓 | layers | 撰寫中（分支 docs/blog-g-series） | 2026-07-22、08-24（兩則，含 prompt 那則） | 建物高度地圖、全球建物輪廓 | 資料來源（慕尼黑工大等）與覆蓋範圍要查證 | 靜態圖層可直接嵌 | |
| G3 | 行道樹與樹冠高度 | layers | 撰寫中（分支 docs/blog-g-series） | 2026-07-12、07-13（兩則）、07-16、07-23、07-30 | 台北行道樹地圖、行道樹離冊 | 離冊數（694／30／664、月均 165／440）要對清冊 | 靜態圖層可直接嵌 | |
| D | Pulse 的衛星圖層：哪些衛星正經過台灣 | layers | 候選（從 Pulse 衛星圖層的角度寫，不寫 Satellite Arc 網站本身） | 03-29、04-01、06-14、06-16（約 2,300 字） | 衛星即時位置、台灣衛星 | 素材多為發布公告，缺過程 | — | |
| H | TDX 公車與 YouBike 即時資料 | layers | 候選 | 2025-11～2026-07 約 8 則（約 4,600 字） | 公車即時動態地圖、YouBike 即時地圖 | 需要新主題 id | 需確認公車是否在嵌入白名單 | |
| I | 公車擁擠模擬 | analysis | 候選 | 2026-08-28 之後的貼文，要先同步 Threads | 公車擁擠、公車模擬 | 研究原型在 analytics；人數一律寫範圍 | 〔待定〕 | |
| J | 橋梁斷裂模擬 | analysis | 候選 | 2026-08-28 之後的貼文，要先同步 Threads | 橋梁韌性、斷橋模擬 | 數字對 analytics bridge_resilience README | 〔待定〕 | |
| K | Monitor 介面與 prompt 寫法 | making | 候選 | 2026-06-17、08-18、08-24 與之後的貼文 | 即時監控儀表板、AI 繪圖 prompt | — | 不一定要嵌圖 | |
| L | 台灣人有多愛 8？用 150 萬筆房屋成交價看數字偏好（taiwan-lucky-number-eight） | analysis | 已合併 develop（#1668，未發版） | 2026-12-23 主文＋三則續文 | 數字偏好、房價尾數、888 萬 | 無；數字出自寫文素材包 BRIEF 與 geo-findings 深挖 2026-12-number-eight | 不嵌地圖，全為靜態圖 | #1668 |
| M | 國道看板都在講什麼？205 天的標語，北中南講法不一樣（taiwan-freeway-signs） | analysis | 站主已確認，等合併 develop（未發版） | 2026-12-24 主文＋一則續文 | 國道標語、電子看板、保持車距 | 無；數字出自 geo-findings GF240（已換人重算） | 不嵌地圖，全為靜態圖 | |
| N | 把冷空氣畫出來：台灣與日本的 2026 年底寒流（cold-air-taiwan-japan-2026） | making | 已合併 develop（#1727，未發版） | 2026-12-29 主文 | 寒流、冷空氣、日本大雪、鳥取大山 | 無；數字出自 map-atelier 2026-12-cold-surge 與寫文素材包 | 不嵌地圖；影片 1 支、動畫畫面 3 張 | |

建議順序：A（完成）→ B（已合併）→ G1、G2、G3（撰寫中）→ F1～F5 → C2 → I／J（分析）→ E／K（製作）→ H → D。

## 30 天地圖挑戰（2026）

總覽頁 `/blog/30daymapchallenge/`；流程看 blog-writing skill §10。題目表在 `src/blog/mapChallenge.ts`。

| Day | 題目 | 文章 slug | 主題 | 狀態 | Threads | 備註 |
|---|---|---|---|---|---|---|
| 1 | Points | mapchallenge-2026-day01-election-timelapse | analysis | 已合併 develop（未發版） | 2026-12-05 | 12-05 補發；選舉活動 1,742 場時間推移動畫（B 版，北南各一支），母體 1,782 扣延期取消與開票之夜；與 Day 12（1,748 舊版）口徑不同已在文內說明；圖層更新版發版時間〔待確認〕；日本雪場×積雪不再當 Day 1（站主 12-05：可能發一般貼文） |
| 2 | Lines | mapchallenge-2026-day02-ship-trails | making | 已合併（#1222） | 2026-11-19 | 11-19 補做；圖用 map-atelier 定案海報（網站沒有這張圖）；AIS 授權〔待確認〕；實際做法是 Python 疊光跡，Blender 只用在未採用的 3D 版 |
| 3 | Polygons | mapchallenge-2026-day03-power-plants | layers | 已合併（#873） | 2026-11-03 | 貼文是三國電廠點位，沒點題 Polygons |
| 4 | Clusters | mapchallenge-2026-day04-clusters | analysis | 已合併（#873） | 2026-11-04 | 圖層已隨 v2.23.0 上線 |
| 5 | Senses: Sight | mapchallenge-2026-day05-sea-view | analysis | 已合併（#873） | 2026-11-05 | 網站群組名寫「視野 Perspectives」與官方題目不一致 |
| 6 | Vintage | mapchallenge-2026-day06-vintage | layers | 已合併（#883） | 2026-11-06 | 圖層隨 v2.26.0 上線；研究成果在 GIS/_worktree-backups/2026-11-06/thcts/ |
| 7 | 10 minute map | mapchallenge-2026-day07-ten-minute-map | making | 已合併（#883） | 2026-11-07 | 文內附 95 秒計時剪輯影片；成果網頁 mapchallenge-mrt.itsmigu.com；以錄影 11 分 39 秒為準 |
| 8 | Utopia | mapchallenge-2026-day08-utopia | analysis | 已合併（#957） | 2026-11-08 | 圖層隨 v2.32.0 上線（B 口徑）；成果小站 mapchallenge-utopia.itsmigu.com；方法分小節詳寫、約 3,900 字 |
| 9 | Urban-rural | mapchallenge-2026-day09-urban-rural | analysis | 已合併（#1101） | 2026-11-09 | 圖層隨 v2.34.0 上線 |
| 10 | Prompting only | mapchallenge-2026-day10-prompting-only | making | 已合併（#1101） | 2026-11-10 | 成果是 tw-gis-map-kit Plugin；示範地圖無公開網址，圖用 GitHub 頁 |
| 11 | Senses: Sound | mapchallenge-2026-day11-city-soundscape | analysis | 已合併（#1222） | 2026-11-11 | 站主 11-24 決定先發實驗紀錄版：圖用研究階段截圖、文中寫明尚未上線；聲景圖層上線後補正式站截圖與位置 |
| 12 | Power | mapchallenge-2026-day12-election-events | analysis | PR 待合（#1285） | 2026-11-12 | 2026-11-30 圖層改公開（#1284）；數字用最終版（截至 11-28，1,748 場）重算；截圖用本機 dev 公開版畫面 |
| 13 | Interactions | mapchallenge-2026-day13-interactions | making | 已合併（#1101） | 2026-11-13 | 左右比較、多年份並排隨 v2.36.0 上線 |
| 14 | Borgesian map | mapchallenge-2026-day14-underground | layers | 已發布 v2.58.0（#1408） | 2026-12-06 | 臺北地下管線爆炸圖無聲版（map-atelier 2026-12-taipei-storm-drains，壓成 720px）＋正式站雨水下水道截圖（圖層隨 v2.54.0 上線）；數字出自寫文素材包 BRIEF（桌面 2026-12-06_day14-下水道寫文素材）；污水與共同管道網站上沒有 |
| 15 | Inside out | mapchallenge-2026-day15-inside-out | analysis | 草稿（待站主確認） | 2026-12-08 | 「誰的首都？」52 秒無聲動畫（r8 正式版，壓成 720px）＋海報 4 張（人類、森林、巨木、步道）＋正式站三圖層截圖（隨 v2.59.0 上線）；數字出自寫文素材包 BRIEF 與 analytics day15_inside_out METHODS／EXTENSIONS_GIANTS_TRAILS／RESOLUTION_R7_R9 |
| 16 | Collaborative map | mapchallenge-2026-day16-collaborative-map | making | 已合併（#1101） | 2026-11-16 | 英國旅行協作網站；截圖用去識別化示範版（假名），不放網址 |
| 17 | Light & dark | mapchallenge-2026-day17-light-dark | analysis | 已合併（#1101） | 2026-11-17 | 圖層隨 v2.40.0 上線；漁火沒有截圖（需要 AIS 回放） |
| 18 | NULL | mapchallenge-2026-day18-null | analysis | 已合併（#1103） | 2026-11-18 | 縣市開放資料完整度（目錄 2026-10-30 版）；站主決定圖用研究圖表；文內連到統計圖層「政府與開放資料」（#1104） |
| 19 | Senses: Smell | mapchallenge-2026-day19-smell | analysis | 已合併（#1222） | 2026-11-19 | 圖層隨 v2.42.0 上線；嵌入潛勢層（v2.43.0 起支援） |
| 20 | Hexagons | mapchallenge-2026-day20-h3 | making | 已合併（#1222） | 2026-11-21 | map-atelier 動畫作品，圖用影片畫面；信令資料時間〔待確認〕 |
| 21 | OpenStreetMap | mapchallenge-2026-day21-osm-road-history | analysis | 已合併（#1222） | 2026-11-21 | 圖層隨 v2.43.0 上線；文內附 map-atelier 有聲動畫 |
| 22 | Projections | mapchallenge-2026-day22-projections | making | 已合併（#1222） | 2026-11-22 | Flight Arc 投影切換（v3.9.0 上線，正式站截圖）；FR24 授權〔待確認〕；站主 11-24 決定收進挑戰系列 |
| 23 | Senses: Taste | mapchallenge-2026-day23-taste | analysis | 已合併（#1222） | 2026-11-23 | 已上線兩層有截圖；國外三層在 develop，發版後補截圖 |
| 24 | Network | mapchallenge-2026-day24-network | analysis | 已合併（#1366） | 2026-11-24 | 已上線圖層的正式站截圖；文長約 5,000 字（方法詳寫，站主 12-03 決定不縮） |
| 25 | Is this a map? | mapchallenge-2026-day25-transit-terrain | making | 已合併（#1366） | 2026-11-25 | 研究原型未上線，圖用本機原型截圖（站主 12-03 同意）；45 分鐘水位面積 321 km² 為畫面讀數〔待確認〕 |
| 26 | Water | mapchallenge-2026-day26-water | analysis | 已發布 v2.59.0（#1413） | 2026-12-07 | 颱風薔琵流域連動儀表板（typhoon-cascade.pages.dev）；圖為該示意網站截圖（YouBike 最低值 12-07 更正為 92% 後重拍）；數字已回 analytics typhoon_cascade 資料重核；警戒站寫「有分三級的站只有台北橋達到」（屈尺單一警戒值，級別不明） |
| 27 | New Tool | mapchallenge-2026-day27-new-tool | making | 已合併（#1366） | 2026-11-27 | map-atelier 六段精華剪輯，文內附 90 秒有聲影片；防災資訊網水情 API 使用條款查無公開條款〔待確認〕 |
| 28 | Senses: Feeling | mapchallenge-2026-day28-feeling | analysis | 草稿（待站主確認） | 2026-12-09 | 公害陳情六類組成；圖為 analytics 分析靜態圖（兩類一組六角網格、地區組成表），沒有網站圖層（站主 12-09 看過預覽後決定開 PR）；數字出自寫文素材包 BRIEF 與 analytics day28_feeling round2；交通噪音一節站主決定不放 |
| 29 | Raster | mapchallenge-2026-day29-jp-snow | layers | 已合併 develop（未發版） | 2026-12-03 | 日本積雪 A／F 兩支無聲動畫＋正式站解析積雪深截圖（圖層隨 v2.10.0 上線）；氣溫格網為推估；北方四島是否涵蓋、地形／國土數值情報授權〔待確認〕；雪場不是本篇主題（Day 1） |

## 新文章要決定的事

- 主題只有 layers／analysis／making 三類；三類都放不下時才問使用者，不要為單一資料種類開新主題。
- 獨立應用（Flight Arc 等）不寫進 Pulse 筆記。
- 要用新的回放日期：產生並上傳嵌入快照屬於正式部署資產，要使用者同意。

## 更新紀錄

- 2026-10-23：建立本表；A 篇隨 #670 合併進 develop，入口隨 #673。
- 2026-10-24：主題由六類收斂成 layers／analysis／making，文章網址拿掉主題（舊 /blog/rail/… 由 nginx 301）；C1 不寫；B 開寫；新增候選 I、J、K；G 拆成地形、建物、行道樹三篇，F 拆成每個主題一篇（F1～F5）；G1 不寫；C2 可寫；D 改從 Pulse 衛星圖層角度寫。
- 2026-10-24：B 隨 #683 合併進 develop；G1 改為要寫（從 Pulse 地形圖層角度），G1～G3 開寫。
- 2026-11-07：Day 6、Day 7 開寫；部落格支援在文章資料夾放 .mp4 影片。
- 2026-11-07：新增 30 天地圖挑戰總覽頁與「30 天地圖挑戰」表；Day 3、4、5 開寫，Day 6 等發版。
- 2026-11-09：Day 8 隨 #957 合併；所有文章文末加「資料來源」節（新規則寫進 blog-writing skill，10 篇舊文隨 #959 補齊）。
- 2026-11-17：Day 9、10、13、16 開寫；Day 11、12、17 先寫草稿放 `docs/features/blog/drafts/`（圖層未公開，等發版或選後再發）。
- 2026-11-18：Day 17 隨 v2.40.0 發版，補拍正式站截圖並從草稿搬進 content/blog。
- 2026-11-18：Day 9、10、13、16、17 五篇合併到 develop（#1101），等下次發版上正式站；〔待確認〕項目要在發版前補完。
- 2026-11-18：Day 18 開寫；圖層未上線，先用研究圖表。
- 2026-11-19：Day 18 隨 #1103 合併，統計圖層 #1104 同批合併。
- 2026-11-24：Day 2、11、19、20、21、22、23 開寫（Day 11 從草稿搬出、Day 12 仍等選後）；授權類〔待確認〕依站主規則「沒有明確說不能用就當可以」移除；挑戰文章標題統一以「Day N - 」開頭（站主要求）。
- 2026-11-24：Day 2、11、19–23 隨 #1222 合併到 develop，等下次發版；標題統一「Day N - 」同批。
- 2026-11-30：Day 12 選舉活動從草稿搬出（圖層改公開 #1284）；比例用最終資料（1,748 場、比較主體 1,739 場）照同一套定義重算，北北桃民進黨占比 76%→73%、11 月掃街 45%→56%、兩黨共用地點 40→47 處；限制段補 11 月中空窗與集會申請停更。
- 2026-12-02：Day 24、25、27 補寫（三天都已發 Threads）；Day 27 附精華剪輯影片。
- 2026-12-03：Day 24、25、27 隨 #1366 合併進 develop，等下次發版上正式站。
- 2026-12-05：Day 1 選舉競選活動動畫寫完，站主確認合併 develop；發版另行拍板。
- 2026-12-05：Day 29 開寫（草稿，待站主確認；分支 docs/blog-day29-jp-snow，未開 PR）。
- 2026-12-06：Day 14 開寫（Threads 12-06 發文後補；分支 docs/blog-day14-borgesian）。
- 2026-12-06：Day 14 站主確認，#1408 合併並隨 v2.58.0 發布；寫文素材改走 post-brief 素材包（給網頁版 ChatGPT）。
- 2026-12-07：Day 26（Water）颱風薔琵流域連動隨 #1413 合併進 develop。
- 2026-12-07：新增 analysis 文章「2026 地方選舉投開票所同票：69 所與機率預期」（election-2026-tie-votes，Threads DgpS9D3jfSO 主文＋三則續文），PR #1415 待合併；數字出處 analytics deep-dive 2026-12-election-tie-votes（#549）。
- 2026-12-08：Day 26（#1413）與選舉同票（#1415）隨 v2.59.0 發布。
- 2026-12-08：Day 15 開寫（草稿，待站主確認；分支 docs/blog-day15-inside-out，未開 PR；Threads Dgr2LFKgA9c 主文＋兩則續文）。
- 2026-12-09：Day 28 開寫（草稿，待站主確認；分支 docs/blog-day28-feeling，未開 PR；Threads Dguh4ifgM5F 主文＋續文）。
- 2026-12-23：新增 analysis 文章「台灣人有多愛 8」（taiwan-lucky-number-eight，Threads DhSlBDaj0v1 主文＋三則續文），站主確認後隨 #1668 合併進 develop，等下次發版。
- 2026-12-24：新增 analysis 文章「國道看板都在講什麼」（taiwan-freeway-signs，Threads DhU4rFaE1Ci 主文＋續文），站主確認後合併進 develop，等下次發版。
- 2026-12-29：新增 making 文章「把冷空氣畫出來」（cold-air-taiwan-japan-2026，Threads DhiBx0JExTB 主文），站主確認後合併進 develop（#1727），等下次發版；發版後到正式站開文章頁驗收。
