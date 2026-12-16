# Status

**最後更新**：2026-12-16 v2.67.0 發版（前一版 v2.66.0 於 2026-12-15）。

> 本檔只留**最近一次發版**的 checkpoint；發下一版時整段換掉，舊段移到 `docs/archive/<日期>/STATUS-history.md`。最近的歷史：[`docs/archive/2026-11-30/STATUS-history.md`](../../docs/archive/2026-11-30/STATUS-history.md)（11-17～11-29，v2.38.0～v2.49.0）、[`docs/archive/2026-11-08/STATUS-history.md`](../../docs/archive/2026-11-08/STATUS-history.md)（10-28～11-16，含 v2.37.1）、[`docs/archive/2026-10-27/STATUS-history.md`](../../docs/archive/2026-10-27/STATUS-history.md)。
> 現況入口是 [`docs/PROJECTS.md`](../../docs/PROJECTS.md)；單一任務看 [`BACKLOG.md`](./BACKLOG.md) 對應主題群。

## 2026-12-16：v2.67.0

- #1512 鄉鎮簡介、動態特色及分組比較，#1516 依特色切換六角格、明細分布與面板調整。
- #1509 盧森堡新增 24 層、無人機分區清理，#1508、#1511 為收尾紀錄。

- #1510：英文介面輪廓卡與鄉鎮檔案英譯、各列說明預設收合（TownProfileNotes）、房價五年變化＋逐年折線（資料 20261222，analytics #612；兩檔已上 S3＋R2，大小核對）。帶上。
- analytics intermediate 的 tw_h3_grid_* 已全部刪除（站主同意）；只加鄉鎮題時 16／19 不讀 INTER。
- 下一步：TERR-14（2025 房價筆數）、TERR-15（town_profiles 拆檔）、TERR-13（政治分類，等站主）。

## 2026-12-15：v2.66.0

- 範圍：#1505 鄉鎮檔案第 7 批（資料 20261221，analytics #609；兩檔已上 S3＋R2）、#1493 印尼補層（他 session，站主同意一起發）、#1498／#1504 文件。
- 下一步：analytics intermediate tw_h3_grid_20261220／20261221 可刪（需要時重跑約 8 分鐘）；109–112 年房價回補待站主；TERR-13 政治分類待站主；town_profiles 3 MB，再加題先拆檔。

## 2026-12-15：v2.65.0

- 範圍：#1501 鄉鎮檔案第 2–6 批（資料 20261220，analytics #604；兩檔已上 S3＋R2，大小核對一致）。
- 下一步：第 7 批（先定口徑的題、房價季檔、河川），逐題給站主看兩種算法；TERR-13 政治分類待站主。

## 2026-12-15：v2.64.0

- 範圍：develop 領先 master 的全部（#1497 地方輪廓十一段＋12 題＋人口校正；#1480 atlas 建置；#1482 英國、#1485 南韓、#1486 荷蘭、#1487 愛爾蘭、#1488 愛沙尼亞、#1489 加拿大、#1490 泰國、#1491 美國、#1492 越南補層；記憶 PR）。
- 地方輪廓資料 20261215 九檔已上 S3＋R2（data.itsmigu.com/site 大小核對一致）；analytics #598 已合。
- 下一步：鄉鎮檔案第 2–6 批（資料 20261216–20261220 在 analytics 分支 feat/place-profile-b2～b6 未 push；前端 feat/place-profiles-b2 製作中），完成後給站主看截圖再上傳。

## 2026-12-14：v2.63.0

- 範圍：develop 領先 master 的全部（#1478 地方輪廓；#1472 週巡檢文件）。

| build | contract/wire | stage | upload | readback | pull | deploy | HTTP | browser |
|---|---|---|---|---|---|---|---|---|
| done：CI 全綠 | done：lock 9 筆、verify 4,475 過 | N/A | done：S3 9 檔、R2 9 檔 | done：公開網址大小 9/9，sha256 抽 3 檔相符 | N/A | done：deploy-workers 49300497548 | done：version 2.63.0、資料檔 206 | done：中山、埔里 × 1440／390 寬，真滑鼠 4/4 |

- 資料 20261214；舊版 20261201 保留，可退回 v2.62.0。
- 未驗：實體手機。既有登記缺口見 BACKLOG TERR-12，與本版無關。
- 下一步：BACKLOG TERR-1（盤點其餘面向並試算）。

## 2026-12-14：v2.62.0（已發布）

- 範圍：develop 領先 master 的全部（圖層 #1462／#1464／#1466～#1469／#1471；筆記 #1456／#1458；修正 #1436／#1455／#1463／#1474；記憶與文件）；站主 2026-12-14 回覆「A A B」「B 做完」（發版，含 #1463）。
- 發版前驗收：正式版 build 搭實際 Worker 程式在本機開瀏覽器，五國各抽看一到三張、工具頁 404、比較模式、歷史模式來回、國道模擬皆正常。登出清除金鑰、撤權重設沒有實際登入測，靠單元測試。
- 正式站走 Cloudflare Worker，`nginx.conf` 的封鎖規則在正式站無效；要擋路徑改 `deploy/cloudflare/src/worker.js`。
- 未做：五國新表已發布到 pulse-data，但站主決定這次不重組分析倉庫，AI 還查不到。

## 2026-12-11：v2.61.0（已發布）

- 範圍：develop 領先 master 的全部（#1450 統一發布線讀取端；#1451、#1452 記憶）；站主 2026-12-11 回覆「發版，幫我繼續推進進度」。
- 發版前 12-10 已把五份試點寫進 data.itsmigu.com/datasets/v1（移民署、酒駕、海污、省道災情 import；中油 v1 經對話放行 publish），逐檔下載比對 sha 一致；酒駕改搬網站實際用的 `dui_crash_points_lt2.pmtiles`（舊 layers/v1 記的是 12.9 MB 舊檔）。
- 下一步：海污 v2 演練（發布→網站自動換新→退版），見 ADR-0029 計畫書。

## 2026-12-10：v2.60.2（已發布）

- 範圍：develop 領先 master 的全部（#1443 部署版號檢查認反引號；#1444 TypeScript 6.0.3＋@types/node 26；#1447 explorationBoundary 測試上限 20 秒；#1445 mapbox-gl 固定 3.18.x）；站主 2026-12-10 回覆「發 v2.60.2（含 #1443 #1444 #1445 #1447）」。
- mapbox-gl 實測（本機 dev，基礎建設 24 層 PMTiles 畫出的要素數）：3.18.1／3.22／3.25 皆 376,730；3.26、3.27 為 0 且無錯誤訊息；3.25 交通面圖層畫面已不同。dependabot 略過 >=3.19；要升級需換掉 mapbox-pmtiles 或逐圖層比對。Dependabot #1440 已關。
- #1444 合併後 develop CI 因 explorationBoundary 測試逾時（CI 5.0～5.3 秒）變紅，#1447 修復。

## 2026-12-10：v2.60.1（已發布）

- 範圍：develop 領先 master 的全部（Codex 巡檢 #1418／#1376／#1392／#1406；記憶 #1421；Actions v7 #1295；套件升級 #1437（取代 #1297）；dependabot ignore #1439）；站主 2026-12-10 回覆「照推薦處理 #1438，然後幫我發版」。
- 套件：TypeScript 留 5.7（typescript-eslint 只支援 <6.1）、mapbox-gl 留 3.18.1（3.28 起拿掉 Style.getSourceType，mapbox-pmtiles 會壞）、satellite.js 留 5.x（7.x 打包失敗）、pbf 4／vector-tile 2 明列；dependabot 已 ignore。#1438 關閉，mapbox-gl 3.27、TypeScript 6.0、@types/node 26 待各自開 PR 測。
- 升級前瀏覽器驗收（本機 Vite 8 dev）：底圖、基礎建設 24 層 PMTiles、交通 61 層含火車、嵌入地圖（maplibre）正常；衛星主控台未看。

## 2026-12-10：v2.60.0（已發布）

- 範圍：develop 領先 master 的全部（#1427 衛星植被擾動（實驗）四層＋密集小面點擊修正；#1432 Day 28 公害陳情筆記；#1424 Day 15 Inside Out 筆記；#1433 圖層清單產生檔與登記契約；週巡檢 #1428／#1429／#1430；記憶 #1425／#1426／#1431）；站主 2026-12-10 回覆「幫我發版，包含最近的東西一起發」。
- 發版前 site-sync dry-run 3,102 檔待上傳 0、S3 缺檔 0、錯誤 0；植被擾動上游 analytics #556、pulse-data #201 已合，6 個 PMTiles 已在 R2。
- 發版後：到正式站看 Day 28、Day 15 文章與植被擾動公開兩層。Day 28 研究分支 analytics research/day28-feeling 已 push（ec86e7ee6）。

## 2026-12-08：v2.59.0（已發布）

- 範圍：develop 領先 master 的全部（#1417 Day 15 Inside Out 人類活動強度／森林棲地完整性／四象限與接觸帶三層；#1419 Day 15 格面積 0.66 km² 更正；#1413 Day 26 Water 颱風薔琵流域連動筆記；#1415 2026 地方選舉投開票所同票筆記；記憶／文件 #1407／#1411／#1412／#1414／#1416／#1420）；站主 2026-12-08 回覆「幫我發一版」。
- 發版前 site-sync dry-run 3,096 檔待上傳 0、S3 缺檔 0、錯誤 0；發版後 pulse-facts 正式站 2.59.0、Day 26 與選舉同票文章 200、Day 15 資產路徑在正式站 layerCatalog chunk；Day 15 圖層未在瀏覽器目視（畫面驗收是合併前本機截圖）。
- 發版後：Day 15 文章 #1424 已合 develop，未發版（下一版帶上，發版後到正式站看文章影片與圖）。analytics #555（格子解析度 r5–r9 評估）未合。
- Day 15 圖層資產 mapchallenge/day15_inside_out_r8_v2.pmtiles 已在 R2；研究正本 analytics docs/topic-research/day15_inside_out/（METHODS.md、EXTENSIONS_GIANTS_TRAILS.md）。

## 2026-12-06：v2.58.0（已發布）

- 範圍：develop 領先 master 的全部（#1396 芬蘭 48 層；#1403 丹麥 47 層；#1408 Day 14 臺北市地下管線爆炸圖筆記；記憶／文件 #1397／#1404／#1405）；站主 2026-12-06 回覆「幫我發版」，並確認芬蘭、丹麥一起發。
- 發版前：R2 抽查 dk_accommodation_osm、fi_worship_osm 皆 200；site-sync dry-run 檢查 3,095 檔：待上傳 0、S3 缺檔 0、錯誤 0。
- 發版後：正式站目視 Day 14 文章（影片可播放）、芬蘭與丹麥各抽一層。寫文素材流程定為 user skill post-brief（`~/.claude-migu/skills/post-brief/`），Day 14 素材包在桌面 Pulse圖片/2026-12-06_day14-下水道寫文素材/。
- 同日（另一條線）：分析倉庫 `20261206T051743Z`（1324 表，前一版 20261204T085809Z，新增法奧芬丹 175 表）已上 R2；registry 變更 pulse-data #199、MCP #138（國家清單 23 國＋AT／FI／DK 擴充欄位）已合；三國行政區排名待再組裝（`--derive admin`），人口分母進行中（COUNTRY-MCP-1）。

## 2026-12-05：v2.57.0（已發布）

- 範圍：develop 領先 master 的全部（#1390 法國 34 層；#1391 奧地利 50 層；#1398 選舉活動 1,782 場與 Day 12 附註；#1399 Day 1 選舉競選活動動畫筆記；#1400 Day 29 日本積雪動畫筆記；記憶／文件 #1389／#1393／#1394／#1395）；站主 2026-12-05 回覆「幫我發版」。
- 發版後：正式站目視法國、奧地利國家包與選舉活動圖層點數（1,561 點）、Day 1／29 文章影片可播放。

## 2026-12-04：v2.56.0（已發布）

- 範圍：develop 領先 master 的全部（#1384 Day 1 日本雪況與測站逐冬／1 km 平年值兩層；#1359／#1381 道路挖掘施工；Codex 巡檢 #1364（含 Skimap 撤權）／#1344／#1313／#1281／#1255／#1250；#1377／#1379 嵌入；#1378 Day 11 封面；#1385 CI、#1386 與記憶／文件 PR）；站主 2026-12-04 回覆「發布」。
- 發版後：確認 12-05 日本雪況首次排程產出（PROJECTS「有期限的事」）；正式站目視日本雪場雪況與道路挖掘；道路挖掘 mig 586 與收集器已上線。

## 2026-12-03：v2.54.0（已發布）

- 範圍：develop 領先 master 的全部（#1354 國道車速回放；#1361 雨水下水道真實管徑；#1365 全球滑雪三層；#1360 禁菸場所補定位 69 點；#1366 30 天地圖挑戰 Day 24／25／27 筆記；記憶 #1353／#1357／#1358／#1362／#1363／#1367／#1368／#1369）；站主 2026-12-03「連同上面的其他部分一起發」。
- 發版前 site-sync：dry-run 待上傳 1 檔（禁菸 `smoke_free_places_points_20261204.pmtiles`），execute 後 R2 讀回 200、3,331,735 bytes 與 S3 一致；S3 缺檔 0、錯誤 0。
- 發版後：正式站目視全球滑雪三層、國道車速回放（FWY-1）、雨水下水道、禁菸場所與三篇筆記；之後 BACKLOG WORLD-SKI-1（併掉日韓公開三層）、WORLD-SKI-2。筆記待確認：Day 25 的 321 km²、Day 27 防災資訊網 API 使用條款。

## 2026-12-02：v2.53.0（已發布）

- 範圍：develop 領先 master 的全部（#1341 地球總覽；#1302 2026 A1／A2 事故與 2025 重做、#1348 臺中 A3；#1347 日韓滑雪與森林；#1339 菸害空間等六層；#1334 Wi-Fi 熱點與老人收容；#1336 鄉鎮統計 6 層；#1337／#1343 領土格狀態大類；#1352 小修；#1349／#1350／#1351 記帳、孤兒資產移出 lock、快照匯出改讀表）；站主 2026-12-02「連最近上 dev 的一起」發布。
- 發版前 site-sync dry-run：待上傳 0、S3 缺檔 0；三個事故 PMTiles 在 R2 皆 200。
- 發版後：coral-private 已於 12-02 14:12 重建（GUI-3 站主版門牌、日韓 Skimap 站主限定雪場；healthy、0 重啟，容器內 owner-data-assets 含 2 筆 skimap）；gis-platform #283（mig 583，Skimap 兩列 gated_layers）已合 main（`4d8ad878`，CI 綠），正式庫兩列已在（12-02 套用時 INSERT 0 0）；ASSET-2 刪 42 個孤兒檔（另取同意）；VIS-PACK-1 目視。

## 2026-12-01：v2.52.0（已發布）

- 範圍：develop 領先 master 的全部（#1318 荷蘭 38 層、#1327 瑞士 39 層、#1330 盧森堡 46 層、#1329 國家選單搜尋與依洲分組、#1321 同一故事圈、#1320 北市都計／崩塌小修、#1331 layer-status 329 層可分析）；站主 2026-12-01 同意整包發布。
- 分析倉庫 12-01 已組裝 20261201T080321Z（1129 表）並上 R2；MCP #136 已合並重建 analysis-prod（11 國各一題實測通過）；舊版 20261122 留一週（WH-ARCH-1，12-08）。整國落地檢討 skill 已合 analytics #512（`pulse-layer-release/references/country-landing.md`）。後續：CW-1、LS-GEN-1、MC-7、EU-VIS-1、LU-FLOOD-1。master dff3584a、tag v2.52.0、GitHub Release 已建；`pulse-facts prod` 確認正式站 2.52.0（main-DRLdAMhn.js）。

## 2026-12-01：v2.51.0（已發布）

- 範圍：develop 領先 master 的全部（#1245、#1246、#1309／#1310、#1312 新國家；#1277／#1284／#1285 選舉活動公開與 Day 12；#1288 微型感測器；AI：#1303、#1307、#1308、#1311、#1314、#1316；路況事故判斷 #1315、#1319；小修 #1304、#1305、#1299）。
- master 4f0501b、tag v2.51.0、GitHub Release；`pulse-facts prod` 確認正式站 2.51.0。不含之後合進 develop 的 #1318 荷蘭。
- 同日部署：research gateway f7134e8（#279 比較設定、#281 站主限定即時層分段代取）、collector cdb2391（#253 地震時區）；正式 MCP 更新到 2826be0（核心 27 支）。
- 發版後：選舉活動未登入可見（公開檔 1,542 點）；剩套 gis-platform #264 撤 RPC（站主確認）。

## 2026-11-29：v2.50.0（已發布）

| 項目 | 現況 |
|---|---|
| 正式版號 | v2.50.0 發版（站主 11-29「安穩度 乙，做完就發」）：develop → master。MINOR：領土格新類別。 |
| 範圍 | 領土格 10 大類與 6 軸雷達 #1274（上游 analytics #486；資產 `geo/h3_territory/*_20261130` 8 檔已上 S3／R2 並核對大小）；選舉統計 2026 開票結果 #1273（另一 session，計票資訊非正式公告，站主 11-29「發版 甲」一起發）；收尾記錄 #1272。 |
| 待續 | TERR-1 第二批新類別；TERR-2 小島（琉球、綠島、澎金馬）缺 DEM；TERR-5 ADR／計畫書補記；TERR-6 Mapbox 標誌；英文介面來源行與地名仍中文。 |

## 發版後動態（2026-11-30 查證）

| 項目 | 現況 |
|---|---|
| 正式站 | `pulse-facts prod`（2026-11-30 00:16）：正式站 `main-*.js` 為 2.50.0，與 origin/master 一致。 |
| develop 領先 master | #1277＋#1284（選舉活動改公開；mig 572 已套、公開檔已上 S3／R2，不需重建 coral-private）＋#1285（Day 12 文章）＋#1286／#1287（README 數字檢查、週巡檢讀國家包）＋#1288（「微型感測器」改名、停更提示、台灣時間）＋文件 PR。發版後：非站主身分驗選舉 1,542 點再撤舊 RPC（OWD-4）；目視微型感測器停更提示。 |
| 收集器 | 台電 3 支、水利署 5 支因 pulse-host IP 被擋，11-30 搬到 HiCloud VM（data-collectors #235／#236；pulse-host 8 個開關關閉），12-01 驗證（COL-PWR-WRA-1）。微型感測器：上游 LASS 09-01 起停更、無法回補；#238 守門部署 059308f、#239 臺中收集器部署 1848907（約 1,155 點）、mig 573 已套（RPC 只回 1 小時內觀測，10.9 ms）、S3 規則已加；12-07 起每週確認 LASS（COL-MICRO-1）。 |
| 其他 | 國道車速手動抓取停在 11-26（FWY-2）；全球事件月檔排程有在跑（11 月檔更新於台北 11-29 04:30）。 |

- 大掃除後續追蹤表：`.gis-agent-system/projects/2026-11-30-overnight-cleanup/FOLLOWUP.md`；未做的流程提案併在 BACKLOG FLOW-1。
- 接手：從 origin/develop 開分支；進度文件用 `git show origin/develop:<path>` 讀。
