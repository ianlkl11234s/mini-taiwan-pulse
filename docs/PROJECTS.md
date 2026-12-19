# 專案追蹤總表

> **現況入口（單一入口）**：開場用 `npm run resume -- <ID 或主題>` 定位，需要細節再查 BACKLOG 對應主題群。一列一專案，只放指標，不重抄細節。
> 最後盤點：2026-12-20 v2.69.0 發版（台灣用電與教育 #1585、交通執法與事故 #1588、學校與終身學習 #1589、其他能源 #1590、統計狀態白話 #1591、事故圖例件數 #1592，介面補譯 #1574～#1576）。前次：2026-12-18 v2.68.0 發版（東南亞五國 #1565～#1568、#1570、#1573，運動賽事 #1532、#1550，丹法奧補洞 #1517、#1518、#1524，國際新聞每月回看 #1544，og:image #1548）。前次：2026-12-18 opus-r8 收尾：聲景開上傳 R2（SND-3，每日段改 04:10）、ISR 衛星過境邊界少算已修並回補 11-18～12-17（collectors #293 部署 afb6fa4）、#281 換上 VM。前次：2026-12-17 運動賽事正式圖層 #1532 合進 develop（場館點＋路線 8 條、已上傳 R2、已發包入倉；未發版）；運動賽事每日收集部署 HiCloud VM 進行中。前次：2026-12-16 第三輪補洞丹麥 #1517、法國 #1518、奧地利 #1524 合進 develop（未發版）。前次：2026-12-16 收尾（VM 部署 collectors #279／#280、聲景即時 dry-run、倉庫舊版清理、PROJECTS 過期列整理 #1513）。前次：2026-12-16 v2.67.0 發版（地方輪廓 #1510、#1512、#1516，盧森堡 #1509，紀錄 #1508、#1511）。前次：2026-12-15 v2.66.0 發版（鄉鎮檔案第 7 批 #1505、印尼補層 #1493）。前次：2026-12-15 v2.65.0 發版（鄉鎮檔案第 2–6 批 #1501）。前次：2026-12-15 v2.64.0 發版（鄉鎮檔案十一段與人口校正 #1497、九國補層）。前次：2026-12-14 v2.63.0 發版（地方輪廓兩題與鄉鎮檔案 #1478）。前次：2026-12-14 v2.62.0 發版（馬爾他 53 層、挪威／芬蘭／瑞士／日本補層、大型崩塌地點、筆記標籤頁、#1463 登出與撤權清除）。前次：2026-12-11 v2.61.0 發版（圖層資料版本、統一發布線索引 #1450）。前次：2026-12-10 v2.60.2 發版（TypeScript 6 #1444／#1447、mapbox-gl 固定 3.18.x #1445、部署版號檢查 #1443）。前次：2026-12-10 v2.60.1 發版（Codex 巡檢修正 #1376／#1392／#1406／#1418、套件升級 #1437）。前次：2026-12-10 v2.60.0 發版（衛星植被擾動（實驗）主題、Day 28 公害陳情與 Day 15 Inside Out 筆記）。前次：2026-12-09 收尾（delegate-box 五條排程全啟用、收集器日報降噪 data-collectors #270、週巡檢 VM 接線 #1428／#1430）。前次：2026-12-08 v2.59.0 發版（Day 15 Inside Out 三圖層、Day 26 颱風薔琵筆記、選舉同票筆記）。前次：2026-12-06 v2.58.0（芬蘭 48 層、丹麥 47 層、Day 14 臺北市地下管線爆炸圖筆記）。
> 自動檢查：`npm run check:entry-docs`（規則與標記寫法見 [memory README](../.claude/memory/README.md)「入口文件自動檢查」）；期限過了要寫〔結果 YYYY-MM-DD：…〕或刪列（過期只警告、不讓 CI 紅；開場 hook 會提醒）。

與其他文件的分工（mini-taiwan-pulse 是整個 Pulse 生態系的總 PM）：

- **本檔**＝專案層總覽，回答「有哪些專案做到一半、卡在哪」。
- **BACKLOG**（[`.claude/memory/BACKLOG.md`](../.claude/memory/BACKLOG.md)）＝任務層，一列一個可關閉的 ID，依主題群分段（A 正式站目視包 VIS-PACK … N 模擬實驗）。
- **STATUS**（[`.claude/memory/STATUS.md`](../.claude/memory/STATUS.md)）＝只留最近一次發版 checkpoint。
- **`.gis-agent-system`**＝只放 ADR（`decisions/`）與跨 repo 計畫書（`projects/<slug>/`）；roadmap `candidates/` 放資料／圖層候選。SESSION_BOARD、OPEN_QUESTIONS、roadmap `status/` 的 release-queue／backlog／ai-mcp 已停更，見 [memory README](../.claude/memory/README.md)。

狀態圖例：🟢 已上線待收尾｜🟡 進行中｜⏸️ 暫停（含保留中的實驗）｜🔵 待拍板｜⚪ 構想／研究完成未動工

Tier（與 BACKLOG 相同）：`底線:<資安|授權|資料正確|期限|花費|備份>`、`北極星:<效率|兼容|視覺|好用|AI|開發系統>`、`內容:<部落格|挑戰日|研究專題>`、`待討論`。北極星＝效率高、兼容性高、視覺化好、好用的 GIS 資料＋倉儲系統，AI 分析為核心。

## 現在最該注意

發版依據見最近一次 STATUS 與 CHANGELOG。接手過期項目先查 `npm run resume -- --due`，並核對該 ID 的最新結果。

**收集器待複驗**：COL-PWR-WRA-1 已移 VM，12-16 巡檢仍有水利署日報旗標；同日 food_prices 與降雨雷達需分開核對來源和下游（見 gis-agent-system reports/system-patrol/2026-12-16.md）。

**空品微型感測器觀測時間停在 09-01**（週巡檢 `docs/audit/weekly/2026-W49.md` R2）：`live.micro_sensor_readings` 每天仍寫約 28 MB，但 observed_at 都是 2026-09-01，正式站可能把舊讀值當即時顯示；見 BACKLOG COL-MICRO-1。

**國道車速改由 HiCloud VM 每日自動抓取**（2026-12-02 部署，FWY-2 驗收中）：見下表。

**個資**：正式站止血已完成（PII-1 已關閉，v2.37.1 正式站目視通過）；剩 PII-2 刪舊檔（需站主執行或授權；PII-4、PII-5 已併入 PII-2，BACKLOG D 群）。

**有期限的事（日期排序）**

> 跨時間才能確認的事（隔天重跑 migration 測試、等 cron 首輪、部署後看日報、N 天後查 pg_stat_statements）一律在這裡加一列，**不要只寫在對話、PR 或 BACKLOG 的 blocker 裡**。過期未處理時，開場 hook 會提醒；處理完寫〔結果 YYYY-MM-DD：…〕或刪列。

| 期限 | 事項 | 誰 | BACKLOG |
|---|---|---|---|
| 2026-12-21（週一）09:00 後（等候人數過週末） | 五組台灣即時資料收集器（HiCloud VM `/opt/tw-live-archive`，collectors #297，12-18 15:11 啟用；航班、桃捷列車、集水區雨量、戶政／護照等候、玉山路線，只存原始檔）：(1) 03:43 `/var/log/tw-live-archive/archive.log` 五個來源 12-18 都上傳 S3 `{name}/archives/2026-12-18.tar.gz`，大小核對後才刪本機；(2) 桃捷 00:00–05:30 回空物件時沒被當失敗洗版，收班若回凍結的舊資料要記下；(3) 07:00 健康報告五個來源無黃／紅燈、可用記憶體 ≥250 MB、沒有程序被砍；(4) 12-21 等候人數過完週末沒有誤報。〔結果 2026-12-19：(1) 五個來源都已上傳 S3 並刪本機；(2) 桃捷 12-19 整夜到晚上 0 次失敗，前一天傍晚 58 次失敗是對方擋頁或斷線；(3) 健康報告對五個來源無警示、記憶體可用 316 MB、沒有程序被砍；剩 (4)〕都過 → collectors 分支 `docs/tw-live-archive-deployed-20261218` 補 `config/cross_layer_map.yaml` 五筆 `enabled: true` 並合併。停用：刪 root crontab 的 `tw_live_archive cron` 區塊（備份 `/root/crontab.bak.20261218`） | Claude | TWL-5 |
| 2027-01-02 04:15 後 | 聲景 R2 過期清理第一次真的有東西可刪：即時物件留 14 天，`sound-atlas/v1/live/2026-12-18/` 應被每日段刪掉（容器 log 的 prune 結果；`curl -sI https://data.itsmigu.com/sound-atlas/v1/live/2026-12-18/slot-079.json` 回 404）；每日檔留 180 天不受影響 | Claude | SND-4 |
| 每季一次，下次 2027-03-17（避開週一 03:00–05:30 偵測時段） | 偵測快照保留：`pulse-secret-run detect-snapshot-archive --worktree <pulse-data origin/main 的 worktree>` 先 dry-run 再 `--execute`（每來源 R2 留 2 版，舊版搬 S3 detect-archive/ DEEP_ARCHIVE 驗過才刪）。站主 12-17 選 A：只在 Mac 手動跑，VM 不給 S3 金鑰與 R2 刪除權限 | 主 agent | SRCT-1 |
| 2026-12-21（週一）09:00 後 | 運動賽事收集 HiCloud VM（`/opt/activity-sports`，analytics `0552367c`＋collectors `1dad428`，12-17 換版）：12-18 05:13 首次新時段已確認 ok（377 秒、可用記憶體 368 MB、可疑座標 0、routes ok、diff 新增 2／變更 5；健康報告 6 次全成功）。待確認：12-21 週一 09:00 weekly——Slack `pulse-活動收集`（`C0CU2R52JBS`）收到待查通知、`weekly.log` 無錯、S3 `activity-sports/gazetteer/places_latest.sqlite` 更新；10:30 Mac launchd `com.gis.activity_gazetteer_pull` 拉回成功（`~/Library/Logs` 對應 log）。失敗或被跳過：crontab 備份 `/root/crontab.bak_20261217b_activity`、健康報告備份 `/opt/external-health/health_report.py.bak_20261217` | 主 agent | TWL-25 |
| 2026-12-19 04:15 後 | SND-3 上傳後第一次排程每日段（04:10，12-18 的檔）：R2 `sound-atlas/v1/daily/2026-12-18/manifest.json` 的 held 是空的、natural 有發、容器 log 沒有 `每日 … 未完整`；同時看即時分片 R2 上 slot 連續（`live/2026-12-19/`） | Claude | SND-4 |
| 2026-12-19 17:50 後 | collectors afb6fa4（COL-ISR-BBOX-1）部署後第一次排程 satellite_passes_daily（17:45）：collector_status 成功、0 錯誤；`live.satellite_passes` 12-17、12-18 筆數＝不重複數；ISR 12-18 `confirmed_plus_dual_use` 有值（腳本 GIS/_handoff/check-isr-after-bbox.sh 改日期） | Claude | — |
| 2026-12-19 15:30 後 | 氣象署模式格點存檔 cwa_model_grids（collectors 067b06d，12-18 部署 pulse-host；首輪已存 WRF 1 檔、OCM 97 檔）滿一天：S3 `cwa_model_grids/wrf3km/` 12-18 12Z 起每 6 小時一輪都有 `_i{init}_v{init}` 檔（4 輪／日；06Z、12Z 兩輪是推定，要確認真的有）、`ocm/2026/12/19/` 有 97 檔、容器 log 無錯誤；容器重啟次數沒有再增加（12-18 15:10 首輪 exit 139 重啟過一次，修正 collectors #298 已於 15:32 部署 0ff8c5a，子行程執行；修正後還沒真正寫過新檔，要看第一次寫入有沒有成功） | Claude | — |
| 2026-12-19 | v2.68.0 上線後確認社群預覽圖（SEO-4，#1548）：用 Facebook 分享偵錯工具或 opengraph 檢查 `https://itsmigu.com/` 抓得到 `og:image`（1200×630）；PR 註明發布後才能驗 | Claude | SEO-4 |
| 2026-12-17～19 每天 03:45 後 | 〔進度 2026-12-18：第 1 晚（12-17 03:29）上傳 3／跳過 6／失敗 0；第 2 晚（12-18 03:29）上傳 3／跳過 6／失敗 0，log 無逾時、無 Traceback。#281 已於 12-18 11:54 換上 VM `/opt/taipower/taipower_run.py`（f2b11ac 版 b6c9de9，備份 `.bak_20261218`，REVISION 補一行；11:56 收集正常）。第 3 晚起是新版：歸檔上限 600 秒〕 台電歸檔三晚觀察：HiCloud VM `/var/log/taipower/archive.log` 03:29 那輪有沒有逾時（以前上限 120 秒，每晚實際花 60～110 秒）。只要有一晚逾時，就啟用已同意的臨時作法：先備份 crontab，再只在 03:29 那行加 `TAIPOWER_CHILD_TIMEOUT_SEC=840`。collectors #281 合併並換檔後改看新版 | 主 agent | COL-PWR-ARCH-1 |
| 2026-12-18（collectors f2b11ac 12-17 17:42 已部署 pulse-host，含 #281～#285、#287；#288 未合、#286 不在此版） | 〔結果 2026-12-18：satellite_passes_daily 12-17 17:45 成功、0 錯誤（沒有 statement timeout）；global_climate_bake 有心跳（12-18 05:56）；parking_ref、waste_match 在主機上本來就沒開（容器只有 GLOBAL_CLIMATE_BAKE_ENABLED=true），不會有心跳，不是問題；precipitation_raster 連續錯誤 0（累計 22）。可結束此項〕 看 collector_status：satellite_passes_daily 沒有 statement timeout；parking_ref、waste_match、global_climate_bake 有心跳；precip 的錯誤數不會暴增（#288 合併前要先確認上游平常回不回非 2xx） | 主 agent | with-conn-timeout、COL-ZERO-2、COL-PRECIP-1 |
| pulse-data #238 合併後下一次週一偵測 | 更新清單出現「上游沒新資料」區，確認列進去的 dataset 是真的停更，事件型、季節外沒有被誤列 | 主 agent | SRCT-4 |
| 下次發版前（日期未定） | 地球總覽補實測四項（開海流點台灣、地震＋風場點地震點、私人畫面與 AI 移鏡頭時不出現、真機開風場點國碼標籤）；mini #1341 已合 develop | 主 agent／站主 | GLOBE-1 |
| 2026-12-28（S3 舊版本約 2027-01-01 永久消失） | 救回 12-02 誤刪的 13 個圖磚（淹水情境 9、日本 DID 4），正式站目前 404；〔結果 2026-12-14：13 個都已救回，S3／R2 已上傳，正式站整檔 sha256 與原登記相符；清單與防呆測試 mini #1474 已合 develop，結案〕 | 主 agent（上傳與合併要站主同意） | 已關閉 |
| 2026-11-23 | 巡檢放行後第一次排程（台北 07:45）：(1) 全程在當天 worktree 跑、用 `patrol-merge-report` 自己合併報告，VM 主 checkout 停在 master 且乾淨；(2) 有待站主決定時 Telegram 有發；(3) 帳本的 pr_open 有重查（#211、#221 不再寫等審）；(4) HiCloud VM 03:21 歸檔把 `correctional_daily_snapshot/2026/11/07` 另存並清掉；(5) S3 指紋那則照預期再「新」一次。11-22 已完成：pulse-host 更新到 collectors `2fb26dcb`（#209／#219／#221／#222，不含 #220）、gp mig 559 已套正式庫且測試通過、3 個慢查詢已對出（船舶軌跡，站主決定不動）；(6) 日報與巡檢的 fire119 歸檔誤報消失。站主決定先不實測 18 個換底圖沒把握的圖層（清查表 gis-agent-system `reports/code-review/2026-11-22/AUDIT-style-reload.md`）。待站主：WHDB-2 舊版本到期規則是否存在；急診即時上游停更見 ERH-1 〔結果 2026-11-23：(3)(4)(5) 確認、(6) 巡檢側確認，日報側待 pulse-host 更新後隔日消失；(1)(2) 需看 delegate-box 的 cron.log，待站主或 VM session 回報〕 〔結果 2026-11-24：(1) delegate-box cron.log 11-21～11-24 每天 07:45 送出（session 皆 idle），11-23、11-24 報告 PR #84／#87 由 `patrol-merge-report` 自行合併；(2) Telegram 是否有發未查〕 | Claude＋使用者 | system-patrol |
| 2026-11-25 早上 | 確認 04:30 的全球事件月檔排程第一次自動執行成功（collectors #232，旗標 2026-11-24 已開）：pulse-host 日報出現「全球事件月檔」列、保留範圍 2026-06～2026-11、`curl -sI https://data.itsmigu.com/site/static-rpc/get_global_event_month_202611.json` 的 Last-Modified 比 11-24 14:07 GMT 更新。排程旗標與 pulse-host 版本（`5590fac`）本次未讀回，也一併看 〔結果 2026-11-30：公開網址部分達成——`pulse-facts url` 查得 `get_global_event_month_202610.json` 更新於 2026-11-25 20:30 GMT（台北 11-26 04:30）、`202611.json` 更新於 2026-11-28 20:30 GMT（台北 11-29 04:30），都晚於 11-24 14:07 GMT，表示 04:30 排程有自動重寫；`202609.json` 停在 11-24 15:13 GMT。11-25 那一次是否成功沒有單獨證據。未查：日報「全球事件月檔」列、保留範圍 2026-06～11、排程旗標與 pulse-host 版本讀回（要 pulse-host）；11 月定版與 12 月檔見 12-04 列〕 | Claude | GNEWS-6 |
| 2026-11-30（原 11-23，本機保留 7 天，首次歸檔要等到 11-30） | HiCloud VM `/opt/tw-live-snapshots` 03:27 首次歸檔：`/var/log/tw-live-snapshots/archive.log` 有成功、S3 有 `cdc_dengue_cluster/archives/`、`motcmpb_nav_notices/archives/`；之後把 pulse-data 三個 B8 登記的 S3 欄位由 unverified 改 exists 〔2026-11-23：03:27 cron 有跑，但本機保留 7 天，兩個目錄只有 11-22、23 → 「無到期日期」，S3 尚無歸檔；第一個歸檔預計 11-30 03:27（11-22 的資料）。日報 cdc_dengue_cluster「從未歸檔」為誤報，等 gis-data-collectors #225 合併〕 〔2026-11-24 補：#225 已合併並部署 pulse-host `c85c788`，日報側不再報從未歸檔〕 〔結果 2026-12-16：已達成。HiCloud VM `/var/log/tw-live-snapshots/archive.log` 從 11-29 03:27 起每日都有「上傳 → cdc_dengue_cluster/archives/、motcmpb_nav_notices/archives/」成功（最新 12-15 上傳 12-08 檔），`pulse-secret-run s3-list` 查得 S3 `cdc_dengue_cluster/archives/` 17 檔、`motcmpb_nav_notices/archives/` 16 檔、`cwa_marine_alerts/archives/` 23 檔（最新 12-14）。未做：pulse-data 三個 B8 登記（`dengue_cluster_daily`、`motcmpb_nav_notices`、`cwa_tide_swell_alerts`）的 S3 欄位在 origin/main 仍是 `exists: unverified`，要另開 pulse-data PR 改 exists＋confirmed_on〕 | Claude | TWL-18 |
| 2026-12-05 | 確認日本雪況收集器首次排程（JST 07:00＝容器 06:00）有產出：`https://data.itsmigu.com/ski-snow/jp/v1/latest.json` 存在且 `generated_at` 為 12-05；沒有就查收集器 log 與排程。計畫書 `.gis-agent-system/projects/2026-12-04-day01-jp-ski-snow/PLAN.md` 〔結果 2026-12-14：`latest.json` 存在、`status=ok`，`generated_at` 12-14 07:00 JST，排程有持續產出；12-05 當天那次沒有單獨證據〕 | Claude | — |
| 2026-12-05 | 道路挖掘施工高雄來源複查：12-03 22:53～12-04 03:53 連續 4 次抓到 0 筆（判可疑沿用），07:53 恢復時 27 → 3 筆、關閉 24 筆。看 VM `/var/log/road-excavation/collect.log` 的 `khh: rows=` 是否穩定、對照高雄來源原檔筆數，判斷是來源真的只剩 3 件還是來源缺資料（後者要改可疑判斷門檻）。〔12-04 驗收結果：一天 47 輪、fail 5 輪（高雄 4、新北非 CSV 1，皆自動恢復）、rss 最高 69 MB、MemAvailable 最低 178 MB（未低於 150）、全量輪 elapsed 約 100 秒（超 60 秒目標、低於 180 警戒）；RPC 冷快取 530–640 ms 不合格 → mig 586 輕量模式（點 308 ms、畫面 bbox 約 100 ms，站主選暫不再瘦身）；vmstat 監測已關（--no-monitor）；gp #285、collectors #260、analytics #522、pulse-data #185、mini #1381 已合；cross_layer_map 已 enabled、S3 lifecycle archive-deep-270d:road_excavation 已加（備份 collectors #265）〕 〔結果 2026-12-16：結論偏向「來源缺資料」，收集器的可疑判斷門檻要改，已記 TWL-19。VM `/var/log/road-excavation/collect.log` 12-03～12-15 每天高雄 `khh: rows=` 白天約 20～86 筆（例 12-14 13:53 78、12-15 09:53 62、15:53 52），夜間與週日掉到 0～4（12-07 00:23／06:23 為 0、12-13 18:53～12-14 07:53 為 0），規律重複；12-15～12-16 各輪 ok=全部、fail=0，rss 約 60～65 MB、全量輪約 66～119 秒。12-16 01:05 直接 GET 高雄 openapi（`openapi.kcg.gov.tw/Api/Service/Get/d636aa85-…`）回 200、`data` 為 0 筆，確認夜間來源本身清空。問題在收集器：可疑門檻只擋「剛好 0 筆」，12-15 22:23 來源回 1 筆就通過，一次把 52 件關閉（`gone: 52, closed: 52`），隔天 09:53 再全部當新案寫入（`new: 62`），等於每天高雄案件整批關閉再重開、開工時間變成早上。來源日內為什麼清空未查〕 | Claude | TWL-19 |
| 2026-12-05 | 確認 delegate-box 換上的新排程腳本（`agent-cron.sh`，gis-agent-system #119）正常：12-05 台北 07:45 巡檢與 09:07 review 各在 VM `~/.local/state/pulse-patrol/cron.log`、`review-cron.log` 多一行 sent，當天有巡檢報告；失敗就用 `crontab ~/.local/state/pulse-patrol/crontab.bak.20261204T064437Z` 回復 〔結果 2026-12-09：正常。`pulse-status` 顯示 12-05～12-09 每天 07:45 巡檢、09:07 review 都有送出，巡檢報告每天自動合併（12-05 #124、12-09 #134）〕 | Claude | FLOW-1 |
| 2026-12-06～12-08（同上，VM motc20 六個月回補跑完後） | 國道看板文字回放 VM 每日產包部署（collectors #263 已合 main、未上 VM）：(1) `pgrep -fa freeway_tisv_run.py` 確認回補已結束；(2) deploy.sh 換 cms_replay.py／freeway_tisv_run.py／tisv_common.py／health_report.py，crontab 不變；(3) 先用本機 analytics build.py 補 12-03 起到部署前一天的日檔、`pulse-secret-run cms-seed-r2 --execute --replace-index`（R2 目前 06-02～12-02）；(4) VM 跑 `cms --dry-run` 確認 R2 寫得進 `freeway-cms/v1/`，隔天看 `freeway_cms_replay: ok` 與 index 日期前進、記憶體峰值 〔結果 2026-12-11：(1)(2)(3) 完成——回補已結束；VM 換 cms_replay.py 等四檔到 6647f85（collectors #263＋#273，舊檔 .bak_20261211）；本機補 12-03～12-10 後 cms-seed-r2 --replace-index，R2 index 192 天 06-02～12-10、公開網址 sha256 193 檔全符；(4) VM cms --dry-run 與正式跑 ok built=0（本機已無看板檔），VM 自動寫 R2 要等 12-12 01:17 後驗，見 12-12 列〕 | Claude | FWY-5 |
| 2026-12-03 22:30 後 | 倉庫舊版刪除（雨水下水道入倉後的封存第二段）：跑 `pulse-secret-run warehouse-archive --worktree <pulse-data checkout> --execute`，預期 R2 刪 `20261202T040907Z`、`20261201T102133Z`、`20261201T080321Z`、`20261122T050929Z`（約 43.8 GB），S3 刪 `20261122T050929Z`、`20261122T033431Z`（約 20.2 GB，版本化約 30 天後真刪）；12-02 已完成複製到 S3 `warehouse-archive/` 並逐檔核對，live 版 `20261202T142051Z` 不動。腳本 R2 讀取逾時不會自動重試，中斷就重跑 〔結果 2026-12-16：已經不需要做，也沒有執行任何刪除。唯讀列表：R2 `pulse-warehouse/warehouse/` 只剩 `20261204T085809Z`、`20261206T051743Z`、`20261206T123030Z` 三版（約 35.8 GB），預期要刪的四版（`20261202T040907Z`、`20261201T102133Z`、`20261201T080321Z`、`20261122T050929Z`）已不在；S3 `warehouse-archive/` 只剩 `20261202T142051Z`、`20261204T085809Z` 兩版（22.5 GB），`20261122T050929Z`、`20261122T033431Z` 已不在。誰何時刪的沒查，推測是後續 warehouse-archive 跑過；注意 R2 目前留 3 版（約 35.8 GB），較舊兩版（`20261204T085809Z`、`20261206T051743Z`，約 23.5 GB）是否還要留，等站主決定，沒動；結案〕 | Claude | TWL-5 |
| 2026-12-01 | 確認台電 3 支、水利署 5 支搬 HiCloud VM 後正常（11-30 11:4x 切換）：07:00 VM 健康報告與 07:45 系統巡檢沒有這 8 支紅燈；對應 live.* 表（power_system_status、river_water_level 等）最新時間在 1 小時內；pulse-host 沒有再報這 8 支失敗 〔結果 2026-12-09：VM 上正常。HiCloud VM `/var/log/taipower/collect.log`、`/var/log/wra/collect.log` 12-09 11:2x 仍在收集並寫入 Supabase（台電近 2000 行 0 筆失敗、水利署 2 筆），當天凌晨歸檔失敗 0；live 表最新時間未直接查 DB，依據是 VM 日誌的寫入成功訊息。pulse-host 日報 12-09 仍列這幾支「壞 11 天」，原因是搬走後本機的舊失敗紀錄沒人清，不是真的壞；修正 data-collectors #270（12-09 合併，另含已知上游停更改列「已知、不用處理」），部署 pulse-host 後隔天日報應不再列〕 | Claude | COL-PWR-WRA-1 |
| 2026-12-14 10:00 後 | 第一次每週資料自動更新（ADR-0029，只發 dev；Mac launchd `com.gis.release_auto`，週一 10:00）：照 `data-update-release` skill 走——(1) `~/Library/Logs/pulse-release-auto/` 最新 log 結尾 rc=0、Mac 有跳通知；(2) 通知（pulse-data `.worktrees/release-auto/.release-work/_inbox/`）裡海污有發 dev，計畫以正式第 1 版為基準（import 版→首版模式，另附對照）；(3) dev 預覽截圖＋差異列給站主，站主 12-11 說「海污等週一那份再放行」→ 放行後 promote、驗 sha、截正式資訊卡；(4) 中油若也發 dev 一併列。Mac 睡著會在醒來後補跑；rc≠0 看 log 尾段〔結果 2026-12-14：排程 rc=0，海污、中油發 dev，公路災害照設定沒跑。海污第 2 版經站主放行上正式（1,821 → 1,872 筆），公開索引 sha 相符、已打標；分析倉庫走登記簿包，未同步。中油 33 筆是空值寫法造成的假修改，analytics #579 已修，重跑後只剩 2 筆營業時間變動，第 2 版經站主放行上正式〕 | Claude＋站主放行 | — |
| 2026-12-15 早上 | 國道收集器新版（data-collectors `e8782e3`，12-14 18:32 換檔到 HiCloud VM，4 個檔）第一次正式排程：01:17 `motc20`、03:41 `archive`、06:11 `tdcs`。看 VM `/var/log/freeway-tisv/collect.log`、`archive.log` 沒有 traceback、三支都有成功收尾；失敗就用同目錄 `*.bak_20261214` 換回 〔結果 2026-12-16：新版第一次正式排程成功。VM `/var/log/freeway-tisv/collect.log.1`：12-15 01:32 `freeway_motc20: ok`＋`freeway_cms_replay: ok built=1`、06:11～08:38 `tdcs: ok days=6`＋`replay: ok built=6 uploaded=6 final_through=2026-12-12`；`archive.log.1`：03:41 `archive: ok tdcs=2 blocked=8`、`archive_motc20: ok motc20=1`；兩檔 traceback／error 皆 0 筆，`*.bak_20261214` 備份仍在。S3 `freeway_motc20/archives/2026-12-14.tar.gz` 12-15 03:41 寫入。BACKLOG COL-VM-1 仍開著（剩五個 VM 目錄的共用檔要下次換版帶上）〕 | Claude | COL-VM-1 |
| 2026-12-23（第 3 週；原 12-16） | LASS 微型感測是否恢復（COL-MICRO-1）：pulse-host log 的 air_quality_microsensors 是否仍印「上游凍結」；`get_micro_sensor_sources()` 的 lass_airbox 最新時間是否前進；順便試民生公共物聯網 colife STA 是否不再回 500。恢復 → 把停更提示自動消失這件事在正式站確認；仍停 → 再排一週，連續 4 週沒恢復就問站主是否下架 LASS 來源 〔2026-12-09：仍停。pulse-host log 仍印「上游凍結：最新觀測 2026-09-01，已 2363 小時沒前進」；lass_airbox 最新時間與 colife STA 兩項沒查。日報已改列「已知、不用處理」（data-collectors #270，cross_layer_map `known_issue`）。第 2 週〕 〔2026-12-16：仍停（直接證據）。pulse-host 未連上，沒讀 log。(a) LASS 公開檔 `https://pm25.lass-net.org/data/last-all-airbox.json` 12-16 抓取：462 筆、`version` 2026-09-01T16:11:03Z、最新一筆 2026-09-01T16:08:24Z，上游仍凍結；(b) 唯讀正式庫（`cloud_agent_ro`，`BEGIN READ ONLY`）`live.micro_sensor_readings_20261215` 分割只有 `taichung`（119,826 筆、最新 12-15 16:54Z），沒有 LASS 來源；`get_micro_sensor_sources()` 該角色無執行權限，沒呼叫；(c) 民生公共物聯網 `sta.colife.org.tw/STA_AirQuality_v2/v1.0/Things` 仍回 HTTP 500。系統巡檢 12-15 報告 raw 仍有 `collectors:always_zero:air_quality_microsensors`「連續 3 天每輪都跑、0 筆新資料」，COL-MICRO-1 in_progress、上游停在 09-01 的說法 12-10～12-15 都沒變。第 3 週；連續 4 週沒恢復（12-30）就問站主是否下架 LASS 來源〕 | Claude | BACKLOG COL-MICRO-1 |
| 2026-12-17 | 〔結果 2026-12-18：HiCloud VM waste-positions、freeway-tisv（archive 03:43、collect 08:40）、external-health（07:00）log 自 12-16 起 0 個 Traceback，最新寫入都是 12-18，VM 這段部署確認無誤、不需換回 .bak（COL-REDACT-1 仍有其他收集器未修，不關）〕 collectors #279（例外文字脫敏）＋#280（道路挖掘筆數驟降判可疑）12-16 01:4x 部署到 HiCloud VM（8 項，舊檔 `.bak_20261216`）：還沒輪到首輪的要補看——waste-positions 06:00 後、freeway-tisv 03:41 archive／06:11 tdcs、external-health 07:00 健康報告，log 無 traceback、成功收尾；異常就換回 .bak | Claude | COL-REDACT-1 |
| 2026-12-18 11:30 後（週四） | cdc 週報 VM 版（/opt/cdc-public-health）12-16 換新檔後第一次跑（週四 11:00）：成功收尾、沒有 traceback；若站主已跑 `cdc-disable-dengue.sh` 加 `CDC_PUBLIC_HEALTH_WEEKLY_DISABLED=dengue`，log 不再抓登革熱 | Claude | PH-2 |
| 2026-12-21 10:00 後 | 每週資料自動更新第二輪（配方從 3 份增到 28 份，每輪最多 10 份、只發 dev）：照 `data-update-release` skill 看通知，逐份列差異給站主放行。要注意：(1) 23 份現行檔 12-14 已存成第 1 版，可退版；(2) 水保特定區（兩個成品檔，`import` 一次只收一個）與日本世界遺產（網站沒有載入日本的索引分片 `loadLayerAssetShard`）**先不要上正式**；(3) 海灘水質要等 mini #1480 發到 master，之前會列重建失敗；(4) `src/research/`、`src/chat/tools/datasets.ts` 有幾份直接讀舊檔（觀光活動、文化設施、郵局、i 郵箱），地圖換新版後站內 AI 查詢仍是舊快照，放行時要告訴站主。試跑結果正本：pulse-data `docs/release-line/RECIPES-20261214.md`（ADR-0029）。(5) 回報時順便請站主決定擴大節奏（AUTOUPD-1：先等再擴，或同時試下一批 50 份） | Claude＋站主 | AUTOUPD-1 |
| 2026-12-21 | 五國新表（馬爾他、挪威、芬蘭、瑞士、日本含巴士路線）與第二輪十國補洞 76 層（英韓荷愛、愛沙尼亞、加泰美越、印尼；12-15 發包，pulse-data #219～#229；加拿大機場與港口首次入倉），以及第三輪四國補洞（盧森堡 25、丹麥 8、法國 11、奧地利 5；12-16 發包，pulse-data #230～#233）、東南亞五國（12-18 發包，含 pulse-data #242、#247；v2.68.0 上線）、台灣交通執法／學校與終身學習／其他能源三批（12-19 發包，pulse-data #249：7 個點位與格網表＋統計包 4,674,029 列；站主 12-19 決定先不組裝）何時重組進分析倉庫：表已發布到 pulse-data，站主 12-14 決定 v2.62.0 先不重組，AI 還查不到；下次有人重組時順帶納入，或問站主要不要單獨跑 | Claude＋站主 | REL-NEXT |
| 2026-12-01 前 | 使用者取消 Zeabur 專用主機續約 〔2026-11-23：Zeabur 帳號專案數 0（CLI 確認，ZB-1）；仍有一台專用主機 agent_test（Akamai 東京，運行中），不是 pulse-host；取消前先確認沒有別的東西在用它〕 〔結果 2026-11-30：站主已取消〕 | 使用者 | — |
| 2026-12-23（待 pulse-host 登入；原 12-02） | GNEWS-10 語意連結上線第一天：pulse-host 日報有「全球事件語意連結」列且不是 STALE；`docker logs` 每輪有 `semantic links +N`、沒有 traceback；S3 `global_events/archives/semantic_links/` 每輪一檔。11-30 16:32Z 第一輪已確認：DB +49 條、S3 1 檔、狀態檔 640 KB（collectors #250 `f29f617`）。12-01 03:07Z 已回補最近 7 天 28,985 條（表內共 33,458；S3 8 檔；collectors #254 腳本未合併）。**12-02 15:45Z（台北 23:45）後**用 `scripts/backfill_global_event_links.py` 再補跑一次，補上新候選連到 11-30 15:45Z 以前候選的缺口（冪等；容器 /tmp 向量若已消失需重算約 $0.05） 〔2026-12-16：部分查到。S3 `global_events/archives/semantic_links/` 現有 367 檔、259 MB，12-15 16:13Z 仍每小時一檔，表示語意連結流程持續在跑。沒查到：pulse-host 日報列與 STALE 狀態、`docker logs`、12-02 後補跑 `backfill_global_event_links.py` 是否做過（pulse-host 未連上；`cloud_agent_ro` 查不到相關資料表，巡檢 raw JSON 也沒有這些欄位）〕 | Claude | GNEWS-10 |
| 2027-01（等領 TERR-7；原 2026-12-02） | 空品測站年均重跑：環境部 API 每日額度重置後，跑 analytics worktree `gapfill-points-20261201` 的 `pipelines/environment/air_station_annual/01_download.py`（28202 月值）；仍被限流就再排一天，不換 key 繞限流 〔2026-12-16：沒做。analytics worktree `gapfill-points-20261201` 已在 12-05 移除（只剩本機分支 `feat/gapfill-points-20261201`），不符「worktree 存在」前提；要重跑得先依 BACKLOG TERR-7 開新 worktree，且測站基本資料 6075 要重抓。等有人領 TERR-7 時再做，環境部額度是否重置未試〕 | Claude | TERR-7 |
| 取消（站主 11-30 先不動） | SEC-6 金鑰輪換（22 把換、9 項刪；Claude 前置 C1–C8） 〔2026-11-30 站主：先不動，期限取消〕 〔2026-12-16：照 11-30 站主決定取消期限，不執行〕 | 使用者＋Claude | SEC-6 |
| 2026-12-23（待 pulse-host 登入；原 12-03） | 補驗國際新聞收集器 collectors #230（2026-11-24 部署）的效果：pulse-host 的 Cloudflare 登入過期，當下沒查到。登入恢復後唯讀查候選表近 24 小時筆數、被拒單筆是否以 pending＋原因寫入、GDELT 游標是否前進（約 6～7 輪追平）、日報是否不再標 global_events 疑似停止 〔2026-11-30：仍未補驗資料庫（候選表筆數、pending＋原因、GDELT 游標都要連 pulse-host 或正式庫唯讀查）。旁證：VM 巡檢 11-26 報告寫 global_events 停寫與日報旗標「自行恢復、原因未查」，11-27～29 報告未再出現 global_events〕 〔2026-12-16：DB 筆數與 GDELT 游標仍未補驗（pulse-host 未連上；`cloud_agent_ro` 唯讀角色查 `information_schema` 找不到候選表／GDELT 相關資料表，推測 `intel` 表沒有開放給它）。旁證：系統巡檢 12-09～12-15 報告都沒有再列 global_events 停寫，只能說沒出現告警，不等於筆數正常〕 | Claude＋使用者（先登入 Cloudflare） | GNEWS-3 |
| 2026-12-23（原 12-03） | Day 2、11、19–23 文章（#1222）上正式站後：開 7 篇文章頁與總覽頁目視；Day 23 國外三層發版後補正式站截圖（文中已寫「上線後補上」）；Day 11 聲景圖層上線後補正式站截圖與位置 〔2026-12-16：HTTP 部分查到，目視沒做。正式站 `/blog/` 回 200，Day 2、11、19、20、21、22、23 七篇文章頁都回 200（24～35 KB）。沒開瀏覽器看版面、截圖補圖〕 | Claude | — |
| 2026-12-23（原 12-03） | 正式站目視：(1) 國際新聞 7 天完整載入（GNEWS-4（見 VIS-PACK-1）：筆數與畫面標示一致、圖例進度走完）；(2) 線重疊點選（雅加達 TransJakarta 同一點，LINESORT-1 #1231）；(3) 看圖驗收修正 #1237（Day 23 南韓／英國／日本圖例跟大小滑桿）、#1239（全球事件 popup 來源列）、#1240（印尼 popup）、#1241（印尼小面低縮放、圖例刻度）的畫面；(4) 補看 VPB-39（見 VIS-PACK-1） 沒看到的範圍 〔2026-12-16：沒做，要開瀏覽器逐項目視（國際新聞 7 天載入、雅加達線重疊點選、#1237／#1239／#1240／#1241 畫面），本輪不硬做〕 | Claude | VIS-PACK-1 |
| 2026-12-04 前後 | 確認 11 月檔在月底滿 3 天後被定版（不再標未完結；標記欄位名稱看 collectors #232 說明，本次未查證）、12 月檔開始產出（公開空間 `get_global_event_month_202612.json` 回 200） 〔結果 2026-12-14：12 月檔回 200、12-14 04:30 有更新；11 月檔停在 12-04 04:30 台北後不再重寫，符合定版；標記欄位未查〕 | Claude | GNEWS-6 |
| 2027-01（等中選會 votedata.zip 收錄 2026；原 2026-12-04 後） | 2026 選舉開票結果複驗：中選會正式公告後下載 votedata.zip，與已上線的計票資訊（村里／鄉鎮／縣市 30 個 release）比對，有差異就重產；步驟在 analytics `docs/topic-research/election_events_2026/results-2026.md`「12-04 之後要做的複驗」，順序 01→05→02；圖例「非正式公告」字樣複驗後再拿掉 〔2026-12-16：當選人層已複驗（12-05，見 analytics `results-2026-official-check.md`：縣市長 22 人、議員 919 人，僅臺北市長差 353 票）；鄉鎮與村里層仍等 votedata.zip。`https://data.cec.gov.tw/選舉資料庫/votedata.zip` 12-16 HEAD：110,316,470 bytes、Last-Modified 2026-01-26，與 12-05 相同，尚未收錄 2026〕 | Claude | — |
| 待站主決定是否改文（無期限） | 花蓮地院縣長驗票結果公告後：核對同票文章（blog election-2026-tie-votes）、互動說明頁、analytics deep-dive 2026-12-election-tie-votes README 的花蓮數字（6 所同票、游張 5 所、差 5 票以內 39 所）是否要更正；沒變就在此列寫〔結果〕結案 〔2026-12-16：驗票結果已公布，數字有變，原結案條件「沒變」不成立，所以不結案。花蓮地院 12-14 公布縣長驗票：游淑貞 62,786 票、張峻 62,548 票，差距由開票夜 357 票縮為 238 票（游少 227、張少 108；已讀台視 https://news.ttv.com.tw/news/11512140003000W，另有聯合新聞網報導），張峻陣營表態提選舉無效之訴。逐所驗票數字沒取得，6 所同票、39 所差 5 票以內不動。出現「357」的地方：blog `content/blog/election-2026-tie-votes.md` 第 125 行、analytics deep-dive `docs/deep-dives/2026-12-election-tie-votes/README.md` 第 9、11、72 行；文章第 24 行已寫明資料是開票當晚、非驗票結果。等站主決定：要不要在文章與 README 補「驗票後 238 票」（內容 PR）〕 | Claude | — |
| 待站主拍板（無期限） | 落雷快照流失（DS-01）：站主 2026-11-30 決定改期到這天再評估；要不要批准把落雷收集間隔改成每分鐘（`LIGHTNING_EVENTS_INTERVAL=1`，收集器已在 pulse-host） 〔2026-12-16：沒執行。更正：落雷收集器 11-30 起在 HiCloud VM（不在 pulse-host），VM cron 是每 5 分，真要每分鐘要改 crontab；建議先修台電歸檔、縮落雷本機保留、加記憶體保護再開，等站主回覆。仍要站主決定是否批准把 `LIGHTNING_EVENTS_INTERVAL` 改成 1（每分鐘）；收集器在 pulse-host，改了會增加寫入量〕 〔結果 2026-12-16：站主決定移到 BACKLOG 等拍板（DS-01 落雷每分鐘、COL-PWR-ARCH-1 台電歸檔），本列結案〕 | 使用者拍板 | DS-01 |
| 2026-12-16 | 新版分析倉庫 20261201T080321Z 用滿一週無問題 → 問站主舊版 20261122T050929Z（R2 約 10 GB）要不要用 warehouse-archive 搬 S3、本機 runtime/warehouse-store-20261201（約 11 GB）要不要清 〔2026-12-16：舊版 `20261122T050929Z` 已不在 R2 `warehouse/` 也不在 S3 `warehouse-archive/`（唯讀列表，詳見 TWL-5 列結果），搬 S3 這一步已不適用；剩本機 `mini-pulse-gis-mcp/runtime/warehouse-store-20261201`（約 10 GB）要不要清，等站主決定，沒動〕 〔結果 2026-12-16：站主同意清舊版。`warehouse-archive --execute`（pulse-data origin/main a282a59）：S3 `warehouse-archive/` 現有 20261206T123030Z、20261206T051743Z 各 1,326 物件（24.5 GB）；R2 `warehouse/` 只剩現行 20261206T123030Z（1,325 物件＋latest.json）；刪 R2 20261206T051743Z、20261204T085809Z 與 S3 20261204T085809Z、20261202T142051Z，共約 46 GB。本機 mini-pulse-gis-mcp runtime 舊 store 5 個目錄移到 `~/.Trash/mcp-old-warehouse-stores-20261216`（實際約 1.6 GB，原記 10 GB 是 package-cache 的硬連結計算誤差；MCP 預設 `warehouse-store` 與 `package-cache` 保留）〕 | Claude＋使用者 | 已關閉 |
| 2026-12-09 | delegate-box 的 claude 登入會在 12-10～12-13 之間到期（12-04 執行時的警告）；到期前在 VM 跑 `claude auth login`（或 `claude setup-token`），否則每日巡檢與 review 會停 〔結果 2026-12-14：登入仍有效：12-14 07:45 巡檢與 09:07 review 都有跑完並產出報告〕 | 使用者 | FLOW-1 |
| 2026-12-09 | 巡檢紅燈修正首日：12-09 07:45 巡檢與 08:00 日報不再有 road_excavation／freeway_tdcs／metoffice_warnings 的 `upload_failed`（collectors #269 `da0b3d2` 12-08 已部署 pulse-host），也不再有 `metadata.backup_audit_log` retention 黃燈（gis-agent-system #132）；仍出現就看 reconcile log 是否讀到 cross_layer_map 〔結果 2026-12-16：查 gis-agent-system `reports/system-patrol/` 12-09～12-15。12-09 報告仍列 `upload_failed` ×3（road_excavation、metoffice_warnings、freeway_tdcs），所以首日（12-09）沒過；`metadata.backup_audit_log` retention 黃燈 12-09 已沒再出現；12-10 起 `upload_failed`／歸檔落後組消失；12-11 因臺中斷線又出現，12-12 恢復，12-13 列入「今天恢復」，12-14、12-15 未再列。結案〕 | Claude | — |
| 2026-12-23（待 pulse-host 日報；原 12-10） | 〔進度 2026-12-08：`warehouse-archive/` 舊版本保留 30→1 天（lifecycle 備份 collectors `docs/aws-lifecycle-backups/2026-12-08-before-warehouse-noncurrent-1d.json`），121.3 GB 舊版本已手動永久刪除、現行 2 版 22.5 GB 保留；日報 12-08 為 228 GB，預期 12-10 前後降到約 110 GB〕 S3 用量回看：日報 136 GB、週增 +101% 是含舊版本（`warehouse-archive` 約 56.8 GiB、`r2-mirror` 約 8 GiB）；舊版本 30 天過期後應回到約 95 GiB；`r2-mirror` 用途未查 〔2026-12-16：部分查到。`pulse-secret-run s3-list`：`warehouse-archive/` 現行 2 版共 22.5 GB（與 12-08 記的 22.5 GB 一致）、lifecycle 規則 noncurrent 1 天；`r2-mirror/` 前 5,000 物件約 349 MB，超過上限沒列完。沒查到：日報 S3 總量是否回到約 95 GiB（pulse-host 未連上）、`r2-mirror` 用途（仍未查）〕 | Claude | ST-3 |
| 2026-12-01（v2.51.0 已發） | OWD-4 改公開收尾（站主 11-30 決定改公開）：同一版發布 #1277＋#1284（圖層改讀公開檔 geo/election_events_2026_20261128.geojson，11-30 已上 S3／R2 並核對大小）＋#1285（Day 12 文章，文中寫「已公開」）；gis-platform mig 572 已於 11-30 12:1x 套用（gated_layers 該列 1→0，#264 已合 main）；發版後在正式站以非站主開圖層確認可見、點數 1,542；再套 gis-platform #264 的 election_events_drop_rpc.PENDING.sql 撤 RPC。三者同版發布就不需重建 coral-private、也不用補 owner-data S3 正本；舊分支 chore/owner-data-election-rpc-drop 已被 #264 取代。私人 bucket 那份 933c38fc… 要不要刪由站主決定 〔結果 2026-12-01：v2.51.0 已含 #1277／#1284／#1285；正式站未登入開圖層可見，公開檔 1,542 點（截圖 `~/Desktop/Pulse圖片/2026-12-01_v2.51.0發布/`）；依 BACKLOG OWD-4，同日已撤 RPC，保留底表〕 | Claude＋使用者 | OWD-4 |
| 下一次發版（站主拍板時機） | 〔結果 2026-12-01：v2.51.0 已發布（master 4f0501b、tag v2.51.0；`pulse-facts prod` 確認）〕〔結果 2026-12-01：v2.52.0 已發布（master dff3584、tag v2.52.0；`pulse-facts prod` 確認）〕荷蘭 38、瑞士 39、盧森堡 46 層、國家選單搜尋、同一故事圈 | Claude＋使用者 | REL-NEXT |
| 抽驗前不要清空垃圾桶 | 泰國原始檔（analytics worktree `th-wave0-1` 的 `data/raw` 約 1.4 GB）要先抽驗 S3 `analytics-raw/` 有完整副本，確認後才可清空垃圾桶 | 使用者 | RAWARC-1 |
| 2026-12-12 | 自動化排程收尾（gis-agent-system projects/2026-12-04-auto-ops-growth/PLAN.md）。〔結果 2026-12-16：五條 cron 已核對。雷達 12-12 開 PR、資料推播 12-14 Slack 確認。#119 觀測時間查詢見 reports/system-patrol/raw/2026-12-05.json 與 12-16，分別 6342 與 6266 ms，均 8 項、無跳過。12-13 週報跳過另追 AUDIT-6，FLOW-1 其他決策仍開放〕 | Claude | FLOW-1 |
| 2026-12-19（原 12-10） | 看 08:00 pulse-host 的 Pulse 日報（data-collectors #270 部署後第一份）：台電 3 支、水利署收集器不在「現在還壞的」、在「昨天壞過、已恢復」出現一次；空品微型感測器改列「已知、不用處理」；臺中市微型感測器若上游仍不通維持紅燈。符合就關 COL-PWR-WRA-1。另看 07:45 系統巡檢是否還列「歸檔落後」（collectors #269 12-08 已部署，12-09 仍列） 〔2026-12-16：不關 COL-PWR-WRA-1。pulse-host 日報沒讀到（未連上）；唯讀正式庫：`live.power_system_status` 最新 12-15 17:00Z、`live.river_water_level` 最新 16:40Z（查詢時 17:06Z），寫入正常；系統巡檢 12-10～12-15 報告都沒再列台電、水利署收集器失敗，空品微感測器與臺中微感測已照預期改列已知／恢復。另發現真問題：VM 台電歸檔 `/var/log/taipower/archive.log` 12-12～12-15 連續 4 晚 `--_child-archive 超過 120s，已中止`；S3 `power_taipower/archives/` 最後只到 2026-12-12（12-14 03:30 寫入），本機 `/var/lib/taipower/data/` 三類資料 12-09～12-15 目錄都沒清，VM 健康報告 12-15 已列「power_taipower／nuclear_radiation／lightning_events 有日期目錄超過保留天數未清：2026-12-09」。資料還在本機、沒有遺失；`nuclear_radiation`、`lightning_events` 上傳到 12-14。水利署 12-15 歸檔 上傳 5、失敗 0。12-16 早巡檢（採 12-15 日報）仍列 wra_drought_alert S3 有動但 DB 停寫，另追。修法（調高 `TAIPOWER_CHILD_TIMEOUT_SEC` 或查為什麼變慢）要動 VM 環境，沒動〕 | Claude | COL-PWR-WRA-1 |
| 2026-12-12 | 新知雷達 W50 第一次在修正後由排程觸發（台北週六 05:00）：`pulse-status` 的「每週新知雷達」有新一筆、Nami 開出 `radar/2026-W50` PR；沒開就看 VM `~/.local/state/pulse-patrol/radar-weekly.log` 〔結果 2026-12-14：12-12 05:07 排程觸發，Nami #6 已開（38 筆），待站主看〕 | Claude | FLOW-1 |
| 2026-12-12 | 急診 `er_hospital_realtime`、台中 `taichung_microsensors` 搬到 HiCloud VM 後首日（collectors #272 合併 b21ebd6；12-11 11:15 起 VM 寫入，pulse-host 兩支已停用並以同 SHA `3efb6a8` 重新部署；兩來源擋境外 IP）：(1) `live.er_hospital_status` 觀測時間每小時前進、台中 `micro_sensor_readings` source='taichung' 每 10 分鐘有新列；(2) 12-12 03:35／03:39 VM 歸檔成功、S3 `er_hospital_realtime/archives/`、`taichung_microsensors/archives/` 有 12-11 檔；(3) 12-12 07:00 VM 健康報告兩支 ok、記憶體指標有值（12-11 基線 MemAvailable 302–410 MB，<250 MB 要回報站主）；(4) 巡檢 12-12 不再列兩支斷線、fire119 新北告警消失（12-11 起 `FIRE119_DISABLED=new_taipei`，新北擋 HiCloud IP 約 23 天）。(5) 國道看板回放：12-12 01:17 motc20 後 VM `collect.log` 有 `freeway_cms_replay: ok built=1`、`https://data.itsmigu.com/freeway-cms/v1/index.json` 前進到 12-11；(6) 健康報告 `freeway_tdcs` 未清告警消失（collectors #273 修回放範圍外日期被擋，10-29～31 已歸檔 S3）。道路挖掘屏東逾時是對方網站掛（本機也連不上），只觀察 〔結果 2026-12-16：搬遷後穩定。(1) VM `er-hospital/collect.log` 12-16 00:47「DB 寫入 59 筆」、臺中 00:55 取到 1,171 點（日誌只看到儲存成功，沒直接查 DB 觀測時間）；臺中近兩日只有 12-15 03:25 單次 FAILED rc=1，其餘 ok；(2) S3 `er_hospital_realtime/archives/` 12-14 檔、`taichung_microsensors/archives/` 12-14 檔都在，VM 歸檔 12-15 上傳 1、失敗 0；(3) VM 健康報告 12-15 MemAvailable 336 MB（> 250 MB 警戒）、swap 160 MB；12-16 00:56 `free` 可用 373 MB、load 0.27；(4) 巡檢 12-13 起不再列兩支，12-15 報告「今天恢復」列 fire119 臺北／屏東（新北仍按 12-11 決定停用）。(5) 國道看板回放 12-15 01:32 `freeway_cms_replay: ok built=1`、R2 index 196 天；(6) 健康報告 12-15 alerts 已無 `freeway_tdcs`；唯讀正式庫 `live.er_hospital_status` 最新觀測 12-15 17:00Z（查詢時 17:06Z）。健康報告另列 fire119 臺東 SSL 失敗 295 小時以上、屏東逾時、道路挖掘屏東逾時，屬各自已知上游問題〕 | Claude | — |
| 2026-12-13 | 週巡檢第一次由排程觸發（台北週日 10:30，gis-agent-system #135）：mini 有週報 PR、Slack daily 有摘要、VM `weekly-audit.log` 有 `fallback exit 0`、A1 資料斷更有結果（不是空檔）；跑完 VM 的 mini checkout 是否切回 develop 〔結果 2026-12-14：排程有觸發、`exit 0`，但 19 秒就結束：W50 報告 12-09 已存在而跳過，沒有新報告與 A1 結果；修法見 AUDIT-6，下次 12-20〕 | Claude | AUDIT-6 |
| 2026-12-14 | 資料更新推播第一次由排程觸發（台北週一 06:30）：VM `detect-digest.log` 多一行 `sent digest`、`notify.log` 有 `channel=data slack=ok` 〔結果 2026-12-14：12-14 06:30 `sent digest (14 lines)`、`channel=data slack=ok`〕 | Claude | FLOW-1 |
| 2027-01 | Supabase 還原到新專案演練（BKP-1）：會產生費用，要使用者在 Supabase 後台操作；站主 2026-11-30 決定延到 2027-01 | 使用者 | BKP-1 |
| 2027-03 初 | 確認 2026-09 月檔從公開空間移除（公開網址回 404）、S3 正本仍在、沒有被 mini 每日同步補回（#1242 已排除月檔）；GNEWS-9 站主 11-30 決定 S3 月檔永久保存，S3 不設到期 | Claude | — |
| 2027-03 前 | intel 三表每月匯出 S3 排程（另一 worker 進行中） | Claude | WA-13 |
| 約 2027-05 | vessel_watch_positions 11 月後資料再匯出 S3（180 天保留開始刪） | Claude | VW-EXP-1 |
| 2027-10-29 | 英格蘭 EA 污染名錄授權到期 | 使用者 | EA-1 |
| 約 2027-11 | GHCR classic PAT 到期（pulse-host 拉不到映像），未設提醒 | 使用者 | — |
| 持續留意 | OpenRouter 預付餘額（用完 news_events 停寫；collector 用的那把歸 SEC-6，MCP 搜尋 11-10 已換專用新 key）；Cloudflare Workers 免費額度每日 10 萬請求（決定不升級；6 成告警 11-10 已上線，當日實測 12,307，幾乎都來自名為 `mini-taiwan-pulse-staging` 的 Worker）；Access service token 與 CI 的 Cloudflare API token 效期❓未實測 〔2026-11-23：已出現 403，見 11-25 列〕 | 使用者 | SEC-6 |

**本週進行中**（2026-11-24～11-30）

- 發版：v2.45.0（11-24）、v2.46.0（11-25）、v2.47.0（11-27）、v2.48.0／v2.49.0／v2.50.0（11-29）都已發布，範圍見 CHANGELOG 與 STATUS。
- 地方輪廓（原名「領土格」）：鄉鎮檔案改十一段、七批共約 70 題與人口依戶籍校正，隨 v2.64.0～v2.66.0 上線（#1497、#1501、#1505；analytics #598、#604、#609）；英文介面修正、說明預設收合、房價五年變化（#1510，analytics #612）、鄉鎮簡介與分組比較（#1512）、地方特色六角格與收合說明（#1516）納入 v2.67.0。待辦：TERR-13 政治分類、TERR-14 2025 房價筆數、TERR-15 拆檔。
- 2026 選舉：活動地圖已公開；開票結果另查「有期限的事」12-04 複驗項。
- 2026 選舉同票查核（12-05～07）：analytics deep-dive `2026-12-election-tie-votes`（#545、#548 已合；#549 散布圖、互動說明頁、跨屆腳本待合）；部落格 #1415 待合；海報與動畫在 map-atelier（本機 commit）；寫文素材在站主桌面。花蓮地院驗票 12-11 完成後，文章與說明頁若需更正再改。
- 高公局補接：六個靜態圖層與加油站國道欄位隨 v2.47.0 上線（正式站目視 FWY-4（見 VIS-PACK-1） 未做）；車速回放 FWY-1 隨 v2.54.0 發布（#1354）、排程 FWY-2 已部署驗收中。
- 國際新聞：7 天完整載入與月檔隨 v2.46.0 上線；每月回看掛時間範圍選單（GNEWS-6 甲，待做）；語意版「同一故事」圈隨 v2.52.0 發布，收集器每小時寫連結（GNEWS-10）。
- 收集器：台電與水利署 11-30 搬 HiCloud VM，仍須核對水利署日報旗標（COL-PWR-WRA-1）；微型感測器觀測時間停在 09-01（COL-MICRO-1）；臺中市微型感測器 12-08 14:06 起上游連線逾時（從 pulse-host 實測 15 秒連不上）。

## 進行中與待拍板

### 站主待決（2026-11-24 晚更新，2026-11-30 站主已決定印尼泰國組裝、資料庫密碼輪換、S3 月檔到期三題，已移出；每項到對應 BACKLOG ID 回覆）

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| 待決：D1 站上 AI 的技術路線 | 🔵 | 北極星:AI | **要決定什麼**：站主 11-23 定了範圍（3–4 個參數化工具、自備金鑰、先只開站主），但沒寫明走哪條技術路線、服務放哪台。**不決定會怎樣**：SAI-1 無法開工，做了也不能上正式站 | 甲（D1-a，推薦）確認走伺服器查詢服務，先在本機量記憶體與磁碟再選主機（只動本機與文件，worker 寫新 ADR 草稿）／乙 直接放 pulse-host（不多花錢，但跟收集器、Valhalla 搶 4GB 記憶體）／丙 另開一台（較穩，每月多主機費，價錢未查證）／丁 改走 MCP App 或瀏覽器 DuckDB-WASM（工作量較大）。**可以回**：「D1-a」。細節 `~/Downloads/pulse-30h-plan/ai-vision-features.md` §4 | BACKLOG SAI-1；[`features/site-ai-warehouse/DESIGN.md`](./features/site-ai-warehouse/DESIGN.md) | 2026-11-24 |
| 發版 | 🔵 | 北極星:好用 | 最近盤點 v2.69.0（12-20，見 CHANGELOG／STATUS） | 下一版先核對 origin/master..origin/develop 與實際站版號，時機由站主拍板；保留道路挖掘與 Skimap 撤權目視待核 | BACKLOG REL-NEXT | 2026-12-16 |
| 地方輪廓（原名全台 H3 領土格） | 🟡 | 北極星:好用 | v2.50.0 10 大類＋6 軸雷達（#1274、analytics #486）；v2.47.0 首版；v2.48.0 改版（res6／5 大格、格子／鄉鎮／村里、全台／縣市內／同類型、四標籤 S–D＋雷達卡、繁榮度、特產）；v2.49.0 格子大小可固定（全台 200 公尺，欄位包 H3COL1）、產業 8 組配色（mini #1259、#1265、#1268、#1269；analytics #472、#477、#481） ；**「狀態」大類五題已隨 v2.53.0 上線**（人口增減、30 坪房子要幾年所得、在地工作量、室內避難收容量、本地發電÷本地用電；算在鄉鎮、格子與村里顯示鄉鎮值；資料 20261201 已在 R2；mini #1337、analytics #516；拉遠到大格 res6／5 刻意沒有值，站主 12-02 選只改提示「請放大，或切到鄉鎮檢視」#1343）；12-14 老人照顧床位、公共運輸服務與鄉鎮檔案隨 v2.63.0 發版（#1478，資料 20261214，analytics #582）；v2.67.0 鄉鎮簡介、特色六角格與房價五年變化（#1510、#1512、#1516） | TERR-1 其餘題目（健康、糧食、空屋率、族群組成）；TERR-11 狀態卡畫面待修；TERR-2 小島 DEM；缺口資料線 TERR-7～9 | BACKLOG TERR-1、TERR-2、TERR-7～TERR-9、TERR-11；`../.gis-agent-system/projects/2026-11-27-h3-territory-grid/`（state-questions、gap-sources 20261201） | 2026-12-16 |
| 長期時間條 | 🟡 | 北極星:好用 | 1a #1121、1b #1127 已隨 v2.43.0 發布（站主 11-20 拍板，標準見 `features/longterm-time/STANDARD.md`） | LTT-1 查證共機架次、全球事件涵蓋期間 | BACKLOG LTT-1；[`features/longterm-time/STANDARD.md`](./features/longterm-time/STANDARD.md) | 2026-11-21 |
| 缺口修補（gap-fixes） | 🟡 | 北極星:好用 | 2026-11-20 晚～11-21 跨夜任務已回寫（PR 皆已隨 v2.43.0 發布） | 見 `../.gis-agent-system/projects/2026-11-20-pulse-gap-fixes/HANDOFF.md` | 同左 | 2026-11-21 |

### 情報、選舉與會員

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| 2026 地方選舉活動地圖（electionEvents2026） | 🔵 | 北極星:好用 | v2.51.0 改公開，12-01 已撤活動 RPC（見 BACKLOG OWD-4）；v2.57.0 更新到 1,782 場（CHANGELOG） | 私人舊副本是否刪除待站主決定；開票結果複驗另見期限表 | `../taipei-gis-analytics/docs/topic-research/election_events_2026/`；BACKLOG OWD-4 | 2026-12-05 |
| Live wall 影片失效自動切換 | 🔵 | 北極星:好用 | YouTube「無法播放」格子會卡住 | 先審 onError 切換設計 | — | 2026-10-16 |
| Google OAuth 品牌驗證 | 🔵 | 底線:資安 | 10-23～24 以「發現的問題有誤」送人工審查 | 等 Google 回覆；被退再考慮 Supabase 自訂網域（付費） | 個人記憶 ctx-handoff（OAuth 段） | 2026-10-24 |
| 國際新聞（全球情勢圖層） | 🟡 | 北極星:好用 | mini #1186 已合 develop（merge `ea47edc3`）：全球情勢圖層新增「可能同一件事」虛線、點選高亮、圖例顯示資料落後時數、關聯線預設開，已隨 v2.45.0 發布；站主 2026-11-23 決定重點是地圖事件點＋把可能相關的連起來，**不做每日簡報**。2026-11-24：AI 初判停擺根因是供應商內容審查拒絕單筆候選（非餘額或金鑰），collectors #228／#229／#230 已合並部署；人物／組織欄位（gis-platform mig 565 已套、mini #1216 AI 未判讀狀態）完成。**11-24 下午～晚**：7 天完整載入 #1224、月檔產檔 #1225／#1238、網站同步排除月檔 #1242 已隨 v2.46.0 發布；gis-platform #258（567）、#259（568）已合並並依紀錄套正式庫；collectors #232 已合並部署，月檔排程每天 04:30，2026-09／10／11 月檔已在公開空間 | 語意連結已上線（gp mig 580、collectors #250 部署、回補 7 天）；故事圈 mini #1321 隨 v2.52.0 發布，待核實目視與回補（GNEWS-10）；補驗 #230 部署後資料庫筆數與游標（GNEWS-3，卡在 pulse-host Cloudflare 登入過期）；GNEWS-2（見 EXT-WATCH）（566）合併已確認、套用與旗標未查證；7 天完整載入目視 GNEWS-4（見 VIS-PACK-1）；新視窗 RPC 冷快取與全表掃描 GNEWS-5；每月回看接到時間範圍選單 GNEWS-6（11-30 拍板甲）；連線計算與圖例雜訊口徑 GNEWS-8；S3 月檔到期站主 11-30 決定永久保存（已關閉） | BACKLOG EXT-WATCH／GNEWS-3／VIS-PACK-1／GNEWS-5／GNEWS-6／GNEWS-8 | 2026-12-01 |
| 主站 CSP 改 enforcing | 🔵 | 底線:資安 | 主站仍 Report-Only（11-08 實測，server=cloudflare），/privacy 已 enforcing | BC-4b（見 EXT-WATCH）：搬 Cloudflare 後實作位置改在 Worker／`_headers`；allowlist 補 gsi.go.jp、jma.go.jp、gis.sinica.edu.tw、NRCan 等，收集違規後再切 | BACKLOG EXT-WATCH | 2026-11-08 |

### AI 與分析

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| Agent 分析能力（ADR-0022 A→B→C） | 🟡 | 北極星:AI | A（空間統計）10-21、B 10-23 上線；多國議題 2 P0–P5 10-29 上線；framingCheck（#881）隨 v2.27.0 上線；11-10：MCP #107 部署、發版關卡（#108～#111）、入倉守門接 CI（#999）、DuckDB 1.5.3 重發（pulse-data #104）；**12-01 AI 跨夜**：新核心工具讀即時資料（`pulse_live_read`）、比較操作（`pulse_set_compare`）、最佳設點與設施停擺（`pulse_location_allocation`，ADR-0022 C 第一期），取景預設 auto、畫不出時回報原因、指定分頁不改接；核心 27 支；正式 MCP 已更新到 2826be0；站主限定 119／警廣經站主分頁代取（ADR-0028，gateway 已部署） | 倉庫重組已完成：倉庫 `20261117T052230Z`（11-17） 上線（新增菲 55／越 43／韓 10／英 5 表、個資表重發、南韓與愛爾蘭口徑已生效；殘留題站主 11-30 決定維持（已關閉））；MCPD-2 wh-N 重連後覆寫（analysis-prod 已於 12-01 更新到含 #118 的 main，待正式分頁實測，見 AI-1201）；AG-15 外國入倉基礎（英國已完成，剩英國第 1 層與加拿大）；南韓、愛爾蘭排名人均 12-01 實跑通過； 口徑兩批（pulse-data #106、#112；KR 20／52、IE 24／70）已合，已隨倉庫 `20261117T052230Z` 生效（11-17）；FR-WH ANFR 表國別；OWNV-1 開放他人使用前的條件；Agent 截圖自檢排 gateway 部署（已移候選池）；C（p-median）未動工。（倉庫 20261110T084641Z 已含愛爾蘭 70、南韓 52、英國 1 張表與四國統計；圖層總表涵蓋全部國家已隨 v2.35.0 上線（#976）；搜尋排序 key 11-10 換新已恢復）；AI 跨夜後續見 BACKLOG AI-1201、WH-NEXT | ADR-0022；`../.gis-agent-system/roadmap/status/agent-analysis-runbook.md`；BACKLOG I 群；`../.gis-agent-system` 分支 journal/ai-overnight-20261201 `projects/2026-12-01-ai-overnight/PLAN.md` | 2026-12-01 |
| 站上 AI 接分析倉庫 | 🟡 | 北極星:AI | 設計文件 mini #1136；站主 2026-11-23 決定最低限度（3–4 個參數化工具、訪客自備金鑰、先只開站主、不開自由 SQL） | 實作未開始；先等 D1 技術路線決定（見「站主待決」），再依 DESIGN.md 開第一個工具 | BACKLOG SAI-1；[`features/site-ai-warehouse/DESIGN.md`](./features/site-ai-warehouse/DESIGN.md) | 2026-11-23 |
| BYOK 對話預設模型 | 🔵 | 北極星:AI | — | 決定預設是否改中階檔（原 BC-3） | BACKLOG SAI-1；[`features/byok-chat/`](./features/byok-chat/) | 2026-10-16 |

### 視覺

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| 圖層配色與可見性 | 🟡 | 北極星:視覺 | 11-10 根因分析後，第一段（#998）、第二段（#1002）隨 v2.36.0 上線；截圖只驗過 4 層 | VIS-PACK-1 發版後正式站目視；VIZ-3 第三階段（15 面、2 點、約 24 支 hook 寫死暗色、手寫圖例、淡底圖 44 共用色層、約 73 自繪點層）；點層分類圖例也顯示熱度 Low–High 色條（共用元件、約 62 處），全站設計題待決定 | BACKLOG VIS-PACK-1／VIZ-3 | 2026-11-14 |
| 視覺化功能設計提案 | 🟡 | 北極星:視覺 | 提案 https://claude.ai/artifact/G7qsxVy7Cy3qA1BfZqNs6y ；11-11 Q-A～Q-G 已拍板（VIZ-4 關閉）；統計比例圓 #1008、多年份並排 #1011、左右比較 P1 #1012、點密度 #1016（42 層；敏感指標 8 層不提供；點大小隨縮放列為設計規範例外，使用者 11-12 決定）隨 v2.36.0 上線（比較模式 P0 試驗 draft #1010 不合併、留作紀錄）；等值帶（含氣溫）使用者 11-11 決定先不做 | VIS-PACK-1 發版後正式站目視；多年份並排後續 VIZ-8、比較模式後續 VIZ-9（手機分享網址保留比較參數已隨 #1142 完成）、點密度後續 VIZ-6；等值帶暫緩（使用者決定）；可信度紋理只登記；構想待使用者表態（已移候選池） | BACKLOG VIS-PACK-1／VIZ-8／VIZ-9／VIZ-6 | 2026-11-12 |

### 資料新鮮度、collector 與平台維運

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| Zeabur 停止營運搬遷收尾 | 🟡 | 底線:花費 | **搬遷全部完成**（11-09 已刪 13 個靜態站、不搬服務與 11 個空專案，只剩 mini-tw-pulse、data-collectors-gomn 兩專案留作回滾）：靜態站 10-29；主站、research-gateway、Valhalla 11-06（Cloudflare Worker＋Linode pulse-host）；collector 已搬 pulse-host（collectors #170／#171／#175–#180），correctional 移 HiCloud VM；Zeabur 26 服務已 suspend、變數已刪；zeabur README 11-08 已更新、flight-arc-graph #24 已合併 | ZB-1 專案數 0 已由 CLI 確認（11-23），剩專用主機 agent_test → 站主已取消專用主機續約（11-30）→ SEC-6（期限已取消）；ZB-6 Zeabur 殘留根治剩餘項；ZB-7 uk-trip DNS（主站網域改 Worker 已於 11-09 完成） | BACKLOG B 群；`../.gis-agent-system/projects/2026-10-zeabur-migration/`；ADR-0026 | 2026-11-09 |
| collector 健康修正（data-collectors #203／#204） | 🟡 | 底線:資料正確 | #203（`3e801d63`）11-16 部署 pulse-host，HiCloud VM 四個 app 換新版 `vm_buffer.py`；#204 合 main `e4135c40`（首輪錯開 15 分、颱風閒置不檢查歸檔、補心跳、0 筆帶錯誤改記失敗、S3 用量改比 7／30 天前），站主同意後 11-16 10:50（台北）部署 pulse-host，容器 healthy、版本回讀一致；同日再部署 `efd4c2d6`（#206 剛果誤定位修正、#205 城市聲景即時管線開關全關），容器 healthy | #204 首輪驗證 11-23 通過（對帳 critical 0、`tra_static` 舊 error 已清、整點記憶體尖峰下降、無 OOM）；驗收新進伊波拉候選顯示 CD（站主 11-30 接受現況）（剩 CF「Congo」單獨候選，站主 11-23 決定接受現況）；COL-ZERO-2、COL-TYPHOON-1 剩餘項；HOST-1 #204 部署後重量記憶體 | BACKLOG E 群 HOST-1 | 2026-11-16 |
| 資安稽核後續 | 🟡 | 底線:資安 | 10-17 稽核、多項 migration 已套（含 mig 502）；gp #170 已於 10-17 合併；11-09 第一批權限（gp #227 mig 536）與 iCHEF 客戶編號檔移出完成 | SEC-6 擴大版（站主 11-30 取消期限，計畫書 `.gis-agent-system/projects/2026-10-zeabur-migration/healthcheck-20261108/SEC-6-rotation-plan.md`）；SEC-7 只剩在 pulse-host 設 `PULSE_RESEARCH_TRUSTED_PROXY_IPS` 並驗證；SEC-5、SEC-9；EXT-WATCH | `../gis-platform/docs/research/2026-10-17-security-audit.md`；BACKLOG D 群 | 2026-11-08 |
| 正式站個資清理 | 🟡 | 底線:資安 | 11-14 掃描發現公開檔含個資；清理 pipeline 已合（analytics #381、#384、#385、#386、#388；mini #1045）；前端改讀 `_v2`：#1043、#1046 隨 v2.37.0 上線（11-16 正式站目視：AED 與舊衣回收箱手機格式 0 筆）；#1044、#1048 隨 v2.37.1 上線，11-16 正式站目視通過（PII-1 關閉） | 愛爾蘭 AED 舊檔已於 11-30 刪除（S3／R2）；其餘 10 個舊檔清單未做（需要時另開）；倉庫個資重發與日本警察 raw_record 移除已隨倉庫 `20261117T052230Z`（11-17）完成；實價登錄封存重做與本機垃圾桶清理未排 | analytics `output/tw_pii_scrub_20261114/REPORT-round5.md` | 2026-11-16 |
| 資料保留期限（Supabase／R2／collector 最長 6 個月） | 🟡 | 底線:期限 | 使用者 2026-11-07 拍板；gp #208／#212 mig 505–510 已於 **11-07 晚套用**（510 drop 20 張冷存表，約少 3.77 GiB；冷存檔在 S3 `supabase-export/`） | 清理首跑 11-12 已驗（5 晚無失敗），iot_wra 約 11-14 追平；第 2 群約 21＋22 張表（WA-3）；DB-1 晚間補表大小 | BACKLOG WA-3；ADR-0026 | 2026-11-08 |
| R2 獨有資料補回 S3 | 🟡 | 底線:備份 | warehouse packages 約 6 GB、pulse-staging `_detect` 約 1.09 GB、`sim/v1` 只在 R2；補傳進行中 | ST-2：補完後在產生流程尾端加上傳 S3；ADR-1 補正 ADR-0026；還原演練 BKP-1（Supabase 還原到新專案，需使用者操作）、BKP-2（pulse-host 從零重建）、BKP-3（`auth.users` 進 S3 備份） | BACKLOG ST-2／ADR-1／BKP-1～3 | 2026-11-10 |
| 站主資料改存法（owner-data） | 🟡 | 底線:授權 | 第 1 批畜牧（v2.28.0）、第 2 批能源與石化（v2.29.0）上線並經使用者驗收；mig 514／515 撤 14 支 RPC | OWD-4 第 3 批（EA、Coillte、water1944；選舉活動改公開，排除）；舊 static RPC 已撤（mig 584，2026-12-02）；`public.data_catalog` 已於 11-30 撤除 | `../.gis-agent-system/projects/2026-10-zeabur-migration/owner-only-storage-plan.md`；BACKLOG F 群 | 2026-11-08 |
| 開發系統與告警整併 | 🔵 | 北極星:開發系統 | 健檢完成（自動化清單 A1–A15）；11-09 branch protection、hook 修復；11-10：入口文件檢查（#997）、開場落後提示（#1003）、required `ci-ok`、7 repo Dependabot alerts、四個守門排程（#999）、pulse-data／MCP 補 CI、sql-lint L3（gp #238）、開場瘦身第一輪（52.9K→31.3K 字，模擬值） | `dependabot.yml` 已於 11-30 加入 5 個有 CI 的 repo；DEV-4 瘦身剩項；個人全域 CLAUDE.md（站主 11-30 決定維持現狀）；DEV-10～12（cwd 警告 hook 已於 11-30 關閉；CHANGELOG 凍結檢查 mini #1192 與 merge:develop 工具 #1195 已於 11-24 合 develop）；ASSET-1 215 檔補進 lock；SQLL-2 文件補寫 L3 | BACKLOG G 群 | 2026-11-10 |
| 任務看板試行 | 🔵 | 北極星:開發系統 | 私人 repo `pulse-board`＋GitHub Project 已建，領票指令 `~/.local/bin/ticket`；試行期 BACKLOG 仍是待辦正本，票上寫 BACKLOG ID | 試行一段時間再決定是否取代（2026-11-24 看板已有 117 張票，多為國家盤點票）；`ticket` 與看板狀態欄未同步見 BOARD-2 | BACKLOG BOARD-1／BOARD-2 | 2026-11-24 |
| 資料來源追蹤一條龍（ADR-0018／0024） | 🟡 | 底線:資料正確 | 2026-11-19 步驟 1／2／3／5 上線：誤報修正與快照修復（pulse-data #126）、清單改比對我方基準 `_detect/baseline/`（#127；重發 11-18 清單：需要更新 0、待確認 200）、87 份補 runner（#128）、collector 執行收據（gp mig 558 已套正式 DB、collectors #210 已部署 pulse-host、pulse-data #129）；R2 舊紀錄金鑰已清。偵測維持雲端 routine＋HiCloud VM（不搬 Oracle） | 11-23 首輪確認（見有期限的事）→ 步驟 4 試點候選清單給站主挑（5–10 份可退版資料）→ 4b 靜態檔／Supabase 退版設計稿；後續 SRCT-1～4 | `../.gis-agent-system/projects/2026-11-18-source-tracking-phase2/PLAN.md`、`../.gis-agent-system/decisions/0024-source-tracking-and-change-log.md` | 2026-11-20 |

### 多國圖層

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| 南韓後續 | 🟡 | 北極星:好用 | 第 0–7 波＋統計已上線；第 8 波 8 層（#983）、第 9 波 3 層（#987）、每萬人火災／交通事故（#978）隨 v2.35.0 上線；第 0–9 波 52 層已在倉庫 20261110T084641Z；第 10 波 11 層資料與 registry 已合（analytics #371、#373、#374、#380；pulse-data #111），前端 mini #1042、首爾用途地域站主限定 #1050（10 個圖磚已上 S3、10 包已發 R2 pulse-data #114、私有圖磚已在私有 bucket）已隨 v2.38.0 發布（11-17）；站主已決定名稱、過期許可、偏移座標照現況保留並加註 | KRW-6：v2.38.0 發版後正式站目視、第 10 波已入倉（11-17）；第 11 波等 data.go.kr key；KRH-1、C086 尚無實作 PR | BACKLOG KRW-6／KRH-1；`../.gis-agent-system/projects/2026-11-multi-country-night/PLAN.md` | 2026-11-16 |
| 日本後續 | 🔵 | 北極星:好用 | P1 第 1–4 波隨 v2.15.0；第二輪隨 v2.24.0；交通事故 2025、DID z5 隨 v2.25.0；市町村道 jpMunicipalRoads（#988，6 地區分檔）、事故期間口徑改字（#986）隨 v2.35.0 上線；11-14 JPACC-1（見 VIS-PACK-1） 查證：本票＝當年計入統計口徑（與警察庁年度件數一致），圖例改字 mini #1040 隨 v2.37.0 發版（待正式站驗證） | JPACC-1（見 VIS-PACK-1） v2.37.0 上線後正式站目視再結案；JPW4-1（見 EXT-WATCH） 等填 WAM NET 表單；第二輪重掃待選落地波次 | BACKLOG VIS-PACK-1／EXT-WATCH；`../taipei-gis-analytics/docs/topic-research/japan_opendata/_status.md` | 2026-11-16 |
| 英國後續 | 🔵 | 北極星:好用 | 第 0–12 波隨 v2.18.0；UKLZ-1／2 熱區實為 #784 隨 v2.19.0；11-10 夜 UKD-1 各項結案（analytics #339）、補測試 #979；高爾夫點蓋熱區使用者 11-10 決定維持現狀；11-13～14 UKOSM-1（見 VIS-PACK-1） 資料（analytics #378、#379，PBF 快照 2026-11-13）已合 | UKOSM-1（見 VIS-PACK-1）：mini #1039、pulse-data #109 已合（5 個圖磚已上 S3、5 包已發 R2），已隨 v2.38.0 發布（11-17），正式站目視未做；B 級線寬站主選 C（z10 1.5px／z14 2.5px）； 擴英國時做；UKW13-1（見 EXT-WATCH） 第 13 波四把 key（使用者申請）；AG-15 國家面板 64 層尚未入倉；EA-1 授權 2027-10-29 到期 | BACKLOG VIS-PACK-1／EA-1 | 2026-11-16 |
| 中國 | 🟡 | 北極星:好用 | 11-10 跨夜盤點：系統盤點排進第 0–7 波 33 層、暫緩 90；第 0–1 波資料端已合（analytics #370、#377；pulse-data #107、#108）；gis-platform #243 mig 554 已套用正式站（`gated_layers` 10 列＝9 個 cn key＋krSeoulZoning）；9 個私有圖磚上傳狀態未查證（兩份紀錄矛盾，下次接手先唯讀確認） | CNW-0（見 VIS-PACK-OWNER）：mini #1037 已隨 v2.39.0 發布（STATUS 記 11-18 coral-private 已重建、mem_limit 改 512m）；剩站主登入開 9 層＋珊瑚／日本水／BSS 確認（2026-11-30 待確認：9 個私有圖磚上傳狀態仍未查證）；不含台港澳、爭議區不畫、不入倉 | BACKLOG VIS-PACK-OWNER；`../taipei-gis-analytics/docs/topic-research/china_opendata/waves/PLAN.md` | 2026-11-16 |
| 菲律賓 | 🟡 | 北極星:好用 | 11-10 跨夜盤點＋系統盤點 → P1 22、排進第 0–11 波 70 層；第 0–1 波 10 層（mini #1033、analytics #369、pulse-data #105、MCP #112）與第 2 波（analytics #387／#390／#391／#393、pulse-data #113、mini #1047、#1049）已合 develop，隨 v2.37.0 上線，11-16 正式站冒煙 4 層通過；5 個圖磚與 3 個資料包已上 R2；phStations 476 站（未通車 37 站已排除） | 已入倉（11-17）；analytics `layer-mapping/outcomes.csv` 補第 2 波；C117、C123 等使用者填表（PHGEO-1（見 EXT-WATCH）） | BACKLOG VIS-PACK-1／EXT-WATCH；`../taipei-gis-analytics/docs/topic-research/philippines_opendata/waves/PLAN.md` | 2026-11-16 |
| 越南 | 🟡 | 北極星:好用 | 11-10 跨夜盤點＋系統盤點：分母新制 34 省／3,321 社；排進第 0–8 波 50 層、暫緩 76；第 0–1 波 12 層隨 v2.37.0 上線，11-16 正式站冒煙通過（analytics #375、#382／#383／#389；pulse-data #110；MCP #114；mini #1038）；12 個資料包＋圖磚已上 R2（6 個為 `_v2`） | VPB-22（見 VIS-PACK-1） 清單外兩項（切回台灣不殘留、375 寬）未驗；VNW-1 兩筆監測站地址與位置不符；已入倉（11-17）；主權爭議改做全球版  | BACKLOG VIS-PACK-1／VNW-1；`../taipei-gis-analytics/docs/topic-research/vietnam_opendata/waves/PLAN.md` | 2026-11-16 |
| 泰國 | 🟡 | 北極星:好用 | 11-22～23 落地：第 0–9 波 58 層隨 v2.44.0 上線（mini #1163；analytics #436／#437／#438；pulse-data #151：54 入倉登記、4 影像層 DISPLAY_ONLY）；58 個圖磚已上 S3 與 R2 site、54 個資料包已發 R2；原始下載檔 2,656 檔封存 S3 `analytics-raw/<主題>/th/`（pulse-secret-run raw-archive）；正式站只確認版號並抽查 2 個圖磚 | 分析倉庫先不組裝（站主 11-30 維持現狀，MCP 查不到泰國表）；THQA-1（見 VIS-PACK-1） 正式站逐層目視＋英日譯文校對；沒做的層與第 10／11 波已移候選池；RAWARC-1 封存抽驗與 ADR／journal 補記 | BACKLOG VIS-PACK-1／RAWARC-1；analytics `docs/topic-research/thailand_opendata/waves/PLAN.md` §4 | 2026-11-23 |
| 印尼 | 🟢 | 北極星:好用 | 2026-11-24 第 0–9 波 53 層落地：analytics #448／#450、pulse-data #156／#157（47 份發包入倉、5 份純展示）、mini #1199（已隨 v2.45.0 發布）、MCP #119 全部已合；圖磚 53 檔與原始檔 26 包已上傳 | 保護區（WDPA 條款）、需金鑰或當地 IP 的來源已移候選池；分析倉庫未組裝（站主 11-30 決定先不組裝）；資料端問題（保育林面積 0、外圍小島代碼）見 IDW-2；看圖驗收修正 #1237／#1239／#1240／#1241 已隨 v2.46.0 發布（正式站目視見 VPB-39（見 VIS-PACK-1）） | BACKLOG IDW-2 | 2026-11-24 |
| 東南亞五國（新加坡、馬來西亞、汶萊、柬埔寨、東帝汶） | 🟢 | 北極星:好用 | 2026-12-18 落地：新加坡 96 層 #1565、柬埔寨 77 層 #1566、東帝汶 48 層 #1567、汶萊 54 層 #1568、馬來西亞 85 層 #1570（判國順序 SG、BN 移到 MY 前）、WDPCA 改入倉 #1573；已合併 develop，隨 v2.68.0 上線；圖磚已上 S3／R2（發版前逐檔核對大小） | 分析倉庫未重組（12-21 REL-NEXT，重組後驗 SEA5-WH-1）；網格圖層下一輪 SEA5-RASTER-1；雜項 SEA5-CLEAN-1；正式站逐層目視未做；寮國不領（來源最少） | pulse-board #140–#144；analytics 各國 `_handback.md` | 2026-12-18 |
| 歐洲四國（法、奧、芬、丹） | 🟡 | 北極星:好用 | 法國 34、奧地利 50 層隨 v2.57.0 上線；12-05 芬蘭 48 層（analytics #536、pulse-data #197、mini #1396）、丹麥 47 層（analytics #543、pulse-data #198、mini #1403）合 develop，圖磚已上 S3／R2、原始檔封存；12-06 倉庫 `20261206T051743Z` 組裝上 R2（新增四國 175 表、wh_catalog 1425 列、撤法國基地台空表）；落地 skill 檢討 analytics #535、#539、#544 已合 | 芬蘭、丹麥已隨 v2.58.0 發布；MCP #138／#139 已合、倉庫 `20261206T123030Z` 含三國行政區與人口、正式 MCP 已重建，待 /mcp 重連實測（COUNTRY-MCP-1）；法國第 7 波起、奧地利 25 個 HOLD 未做 | `../.gis-agent-system` 分支 plan/fr-at-landing-20261205 `projects/2026-12-05-fr-at-landing/PLAN.md`；analytics `pulse-layer-release/references/country-landing.md` | 2026-12-06 |

### 台灣圖層

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| 台灣用電教育、交通執法與事故、學校與終身學習、其他能源（12-18～19 擴充） | 🟡 | 北極星:好用 | 用電與教育 #1585；交通執法與事故 #1588、學校與終身學習 #1589、其他能源 #1590、統計狀態改白話 #1591、事故圖例件數 #1592，隨 v2.69.0 發布；統計 1,053 份已匯入並上 R2（1,119 個公開檔逐檔核對），靜態檔 9 個已上 S3／R2；登記與發包 pulse-data #249 | 分析倉庫先不組裝（站主 12-19）；小觀察未修：淺色底圖最低色階偏淡、桶裝瓦斯部分舊月份接近單色；#1587（涵蓋不完整的提示）要先和 #1591 對過再合；待確認：學校座標名錄與雲林、宜蘭平台授權、天然氣標 2025 年 | `../taipei-gis-analytics/docs/handoff/tw-{energy,schools,lifelong-learning,traffic-enforcement}-frontend.md` | 2026-12-20 |
| 路跑／馬拉松／單車活動與路線＋通用活動收集系統 | 🟡 | 北極星:好用 | 圖層 sportsEvents／sportsEventRoutes 已隨 v2.68.0 發版，資料為 12-17 版（642 場館、978 場）。HiCloud VM 每日 05:13 收集、週一 09:00 待查通知（Slack `pulse-活動收集`）。12-17 複核座標（analytics #638、VM 已換上）：改 4 個錯點、解除 7 個可疑、合併 5 組同場館，離線重跑 642→637 館 | 下次換圖層資料時一起做：帶入座標修正、附 `latest_unlocated.csv`（圖例「無法定位 N 場」）、`asOf` 改從資料檔讀（現寫死 2026-12-17）；位置查不到待站主看：東海湖東側草坪、苗栗鳳龍山觀音寺、「臺南市」單車嘉年華、日月潭；倉庫等其他國家一起組裝 | `.gis-agent-system/projects/2026-12-16-activity-sourcing/PLAN.md`；analytics `docs/topic-research/{sports_events,activity_sourcing}/`；BACKLOG TWL-23／24／25 | 2026-12-18 |
| 高公局開放資料補接 | 🟡 | 北極星:好用 | 六個靜態圖層 #1244、加油站國道欄位 #1256 已隨 v2.47.0 發布（正式站目視 FWY-4（見 VIS-PACK-1） 未做）；車速回放資料包與更新程式已備妥（analytics #468，2026-10-21 起） | 車速回放前端圖層；每日抓取排程（步驟草案給站主看）；排好前手動跑更新（停在 11-26，見有期限的事）；倉庫重組等站主 | BACKLOG FWY-1；`../taipei-gis-analytics/pipelines/transportation/freeway_gantry_replay/README.md` | 2026-11-30 |
| 高公局開放資料補接 | 🟡 | 北極星:好用 | 六個靜態圖層 #1244、加油站國道欄位 #1256 已隨 v2.47.0 發布（正式站目視 FWY-4（見 VIS-PACK-1） 未做）；車速 v2.54.0、看板 v2.55.0 已發布；車速 VM 12-02、看板 VM 12-11 已部署（見期限表） | 核對連三日產檔、R2 index、正式站目視；國道新版排程另見 COL-VM-1，倉庫重組等站主 | BACKLOG FWY-1、FWY-5；`../taipei-gis-analytics/pipelines/transportation/freeway_gantry_replay/README.md` | 2026-12-14 |
| 古地圖（臺灣百年歷史地圖） | 🟡 | 底線:授權 | 11-06 改公開（v2.26.0）；#882 拆成歷史底圖 6 層隨 v2.27.0 上線（85 張，CC BY-NC）；11-12 正式站目視通過（v2.36.1） | 主站 CSP enforcing 時補 gis.sinica.edu.tw；授權信：**使用者 2026-11-08 決定暫不寄，不要再催**（研究成果搬進 git 已於 11-09 完成） | `src/data/historicalMapSinica.ts` | 2026-11-10 |
| 30 天地圖挑戰（#30DayMapChallenge） | 🟡 | 內容:挑戰日 | Day 4–6、Day 8 圖層已公開；Day 7、Day 8 獨立站（mapchallenge-mrt／mapchallenge-utopia.itsmigu.com）；部落格總覽頁與 Day 3–7 文章已上線；Day 8 圖層隨 v2.32.0（河濱口徑）、Day 8 文章 #957、Day 9 城鄉圖層 #972（下拉切 10 指標，素材 analytics docs/topic-research/mapchallenge_2026_day09_urban_rural/）已分別隨 v2.33.0／v2.34.0 發布；所有文章文末有資料來源（#959）；analytics #330 已合；Day 21 OSM（雙北＋基隆道路畫進 OSM 的年份）圖層 #1147 已隨 v2.43.0 發布（上游 analytics #429、pulse-data #146；PMTiles 已上傳 S3 並同步 R2），動畫在 map-atelier `osm-growth-v1`；Day 24（交通可及性）、25（公共運輸時間地形圖）、27（渲染流程＋精華影片）文章 #1366（隨 v2.54.0 發布）；Day 1（日本雪場×積雪：雪場現在雪況每天更新、AMeDAS 測站逐冬、1 km 平年值網格）mini #1384 隨 v2.56.0 發布（12-04），收集器 collectors #264 已部署 pulse-host、pulse-data #194 入倉；素材包 analytics `docs/topic-research/mapchallenge_2026_day01_jp_ski_snow/`（分支 research/jp-ski-snow，最後 commit 未 push）＋正式站截圖 `~/Desktop/Pulse圖片/2026-12-04_day01-ski-snow/正式站/` ；Day 15 Inside Out 三圖層隨 v2.59.0 上線、Day 15 文章 #1424 已合 develop 未發版（成品與方法 analytics docs/topic-research/day15_inside_out/、桌面 Pulse圖片/2026-12-07_Day15_InsideOut/）| 發版後正式站驗收 Day 15 文章（影片、海報、截圖）；Day 1 Threads 待擬（站主說「擬 Threads」才做）；Day 1 穩定度見 BACKLOG JPSNOW-1（長野盆地 0 值 12-17 查證是原始資料本來就 0）；發版後正式站驗收 Day 24／25／27 三篇；Day 25 的 321 km²、Day 27 防災資訊網 API 條款仍〔待確認〕；發版後正式站目視 Day 8 文章與 Day 9 圖層（圖例、popup、指標切換）、Day 21 OSM 圖層（年份拉桿、只看當年新增、popup）；HIST-4 Day 6 正式站重拍；主站分享網址記方案與步速（#1142 已隨 v2.43.0 發布） | CHANGELOG v2.23.0～v2.32.0；`src/blog/mapChallenge.ts`；`docs/features/blog/article-plan.md` | 2026-12-08 |
| G27 臺北市局處公務統計 | 🟡 | 北極星:好用 | 部分隨 v2.13.0 上線 | BLOG-V（見 VIS-PACK-1） 目視；PDF 獨有表 | candidates/G27；BACKLOG VIS-PACK-1 | 2026-10-24 |
| G32 熱島與高溫曝露 | 🟡 | 北極星:好用 | queued；涼適點、熱傷害排進 TWL-5 第二批 | TWL-5 災害暴露組（使用者說晚點再處理） | candidates/G32；BACKLOG TWL-5 | 2026-10-29 |

設施研究 M（站主限定圖層，四層）：分支 feat/site-study-m；細節見私人編排倉庫 projects/2026-11-25-site-study-m。

### 模擬實驗

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| City Sound Atlas 城市聲景（實驗） | 🟡 | 內容:研究專題 | 前端在本機分支 `feat/city-sound-atlas-mvp`（未 push）；即時管線 data-collectors #205 已合併；12-18 開上傳 R2（即時＋每日，每日段 04:10），12-17 每日檔已在 R2 | SND-4 前端接線（先決定即時河川族來源） | `../.gis-agent-system/projects/2026-11-11-city-sound-atlas/PLAN.md`；設計 data-collectors `docs/sound-atlas-live/DESIGN.md`；BACKLOG SND-4 | 2026-12-18 |
| 雙北大眾運輸可及性（含臺中、臺南、高雄） | 🟡 | 北極星:AI | 雙北 #810 上正式站；三市 11-04 算完、analytics #323 已合；雙北重算 P1 完成、P2／P3 未跑；11-12 正式站目視通過（v2.36.1） | TA-3 三市單層、下拉切換（已定，待細部設計）； TA-2 雙北雲端重算（已移候選池；TA-6 已併入，待使用者說跑） | `../taipei-gis-analytics/docs/topic-research/transit_access/_status.md`；BACKLOG N 群 | 2026-11-06 |

## 已上線待收尾、暫停、構想

<details>
<summary>🟢 已上線待收尾（多數只剩正式站目視，集中在 BACKLOG A 群）</summary>

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| 國內新聞圖層維運 | 🟢 | 底線:資料正確 | 2026-06 已上線 | —（12-17 查證：自由時報每天 570～925 筆，可抓） | [`features/news/`](./features/news/) | 2026-11-10 |
| 衛星主控台改版收尾（#533） | 🟢 | 北極星:視覺 | 最早含在 v2.5.0；正式站目視 11-13 暗／淡主題通過、11-16 v2.37.0 切底圖與手機百科卡通過（VP-2 關閉） | 手機百科按鈕已移除（mini #1352，待發版目視） | [`features/satellite-console-restyle/README.md`](./features/satellite-console-restyle/README.md) | 2026-11-16 |
| 選舉圖層第二批（投開票所、2026 議員選區、歷屆統計） | 🟢 | 北極星:好用 | mini #807／#811／#816 隨 v2.22.0；gp #197 mig 496／498 已套用；11-12 正式站目視通過（v2.36.1） | — | CHANGELOG v2.22.0 | 2026-11-04 |
| 會員區 v1（Google 登入、配額） | 🟢 | 北極星:好用 | 前端 #220、gp #98（mig 408）；v2.12.0 可自行刪帳號 | VP-11（見 VIS-PACK-OWNER） 真實 Google 登入／多裝置；BC-2 收藏＋chat_logs 未動工 | [`features/member-area/`](./features/member-area/) | 2026-10-23 |
| 愛爾蘭 | 🟢 | 北極星:AI | 第 0–10 波＋統計＋Coillte 隨 v2.26.0／v2.27.0；70 表入倉（倉庫 20261110T084641Z）、IEADD 6 層（#985）隨 v2.35.0 上線、統計 5 筆已進倉 | 愛爾蘭排名與人均 12-01 實跑通過；口徑兩批已隨倉庫 `20261117T052230Z`（11-17）生效；IECOI-1（見 VIS-PACK-OWNER） 站主目視；Limerick 淹水分區憑證修好後重試 | analytics `ireland_opendata/waves/PLAN.md`；BACKLOG H2 群 | 2026-11-13 |
| 加拿大第 0–3 波＋統計 | 🟢 | 北極星:好用 | 第 0–3 波＋統計＋即時地震隨 v2.22.0～v2.26.0；review 兩項（縮放範圍、衍生標示）11-10 查證後不用改；11-12 正式站目視通過（v2.36.1）（抽樣，第 0 波未抽）；11-13 CALODE-1 上圖前查核完成（analytics #376） | 第 2 波建物 HOLD；行政界未入倉（AG-15） | analytics `canada_opendata/waves/PLAN.md` §4–5 | 2026-11-16 |
| 多國化議題 1 收尾 | 🟢 | 北極星:兼容 | 國家主體化隨 v2.16.0；主題識別名拆分查證已由 #733 完成（11-10 關閉） | MC-3（見 VIS-PACK-1） 目視 | BACKLOG VIS-PACK-1 | 2026-11-10 |
| 多國化議題 2 收尾（MCP 跨國） | 🟢 | 北極星:AI | P0–P5 10-29 上線；countries.json 11-07 補 KR／CA／IE（MCP #98） | MC-6 補 name_en；拆 airspace／coral 表（MC-7 已移候選池）；eval 不穩點已於 12-01 修 | `../.gis-agent-system/projects/2026-10-multi-country/PLAN-topic2-mcp.md` §5 | 2026-11-07 |
| 主題分類統一（TWL-12） | 🟢 | 北極星:好用 | 6 題全部完成：#910（v2.28.0）、#912（v2.29.0）、MCP #100 | 稽核 parser 待選來源（STAT-SYNC-1 已移候選池） | — | 2026-11-08 |
| G10／G16／G20／G23（金融、國營事業、健康行為、文化幣） | 🟢 | 北極星:開發系統 | #688–#690 merge commit 均在 v2.14.0（健檢 git tag --contains）；roadmap frontmatter 仍寫 in_progress | 改 frontmatter 為 live 或寫剩餘項 | roadmap `candidates/G10`、`G16`、`G20`、`G23` | 2026-11-08 |
| G33 海洋保育補接 | 🟢 | 北極星:好用 | #735 已於 10-29 合併並隨 v2.18.0 上線（舊表誤寫「沒有圖層接」） | roadmap frontmatter 改 live | candidates/G33 | 2026-11-08 |
| G29 淹水即時與情境（含多情境） | 🟢 | 北極星:好用 | 方向 A：10 情境切換（#737）已上線 | TWL-5 的雨水下水道已入倉，後續核對封存；TWL-7 縣市×情境統計層；TWL-6 即時降雨 collector（可排） | candidates/G29；BACKLOG TWL-5／6／7 | 2026-10-29 |
| G34 治安與交通執法 | 🟢 | 北極星:好用 | 測速照相換新版（#736）；TWL-3 popup 標題已修（89571efc） | TWL-5 各縣市科技執法 | candidates/G34；BACKLOG TWL-5 | 2026-11-08 |
| G35–G37 第二輪補強 | 🟢 | 北極星:好用 | TWL-8／9／10 隨 v2.19.0 上線 | TWL-15 只剩 (3) 村里教育程度統計、(4) 地質敏感區／暴潮線；frontmatter 改 live | BACKLOG TWL-15 | 2026-11-01 |
| 土壤液化（站主限定） | 🟢 | 底線:授權 | #407、#408 上線（09-29） | VP-10（見 VIS-PACK-OWNER） 站主目視；MCP 題庫 PR #27 保留（draft） | [`features/soil-liquefaction/handoff.md`](./features/soil-liquefaction/handoff.md) | 2026-09-29 |
| 靜態資產版本化（R2 layers/v1） | 🟢 | 北極星:效率 | 讀取端 #700 隨 v2.14.0；試點 immigration_offices、dui_crash_points v1 | VPB-11（見 VIS-PACK-1） 讀取端備援；批 2 起遷移（DESIGN §4）；與 public 資料檔移出 git（已完成）的 R2 正本是否合流待決定 | `../.gis-agent-system/projects/2026-10-static-asset-versioning/` | 2026-10-25 |
| 國道逐車模擬（G39） | 🟢 | 北極星:視覺 | #814 隨 v2.22.0；MCP #95 已部署；11-12 正式站目視通過（v2.36.1） | 跟車減速 wip 暫停中（決定續或封存） | `../taipei-gis-analytics/docs/topic-research/freeway_tdcs/_status.md` | 2026-11-04 |
| 全台交通可及性 | 🟢 | 北極星:視覺 | v2.20.0 上線（#801），使用者確認效果 OK | 兩層同開時點擊只跳網格 popup（已知問題）；色階細分、雙北尺度方向未選 | `../taipei-gis-analytics/docs/topic-research/transit_reach/_status.md` | 2026-11-02 |
| 公車擁擠模擬 | 🟢 | 北極星:AI | #701 隨 v2.14.0 上線（站主限定） | VP-10（見 VIS-PACK-OWNER） 站主目視 | `../taipei-gis-analytics/docs/topic-research/bus_crowding/` | 2026-10-25 |
| AWS 雲端運算工具 cloud_run | 🟢 | 北極星:開發系統 | analytics `tools/cloud_run/`＋skill `cloud-run`；11-06 smoke 兩項通過；隨 analytics #323 合併 | 測 Spot 中斷接續（TA-4 已移候選池）（S3 測試檔去留已決定不追蹤） | analytics `tools/cloud_run/README.md` | 2026-11-10 |
| 地圖圖層改版 R6 | 🟢 | 北極星:視覺 | 段 1–3 隨 v2.8.0 上線 | R6-V（見 VIS-PACK-1） 目視；段 4 暫不碰（R6-4 已移候選池） | [`features/map-layer-restyle/R6-PROPOSAL.md`](./features/map-layer-restyle/R6-PROPOSAL.md) | 2026-10-15 |
| 地圖基礎 GIS 元件（指北針、量測、右鍵） | 🟢 | 北極星:好用 | #803／#804 隨 v2.21.0；#808 隨 v2.22.0 | GUI-2（見 VIS-PACK-OWNER）：手機實機觸控、真實定位、實體雙擊；GUI-4 待決（站主版門牌已於 12-02 完成） | BACKLOG VIS-PACK-OWNER | 2026-11-04 |
| 地圖可見性整修 | 🟢 | 北極星:視覺 | v2.19.0；#795 隨 v2.20.0 | 剩餘目視（站主 11-30 決定維持現狀，不再追） | [`design-system/map-layers.md`](./design-system/map-layers.md) §3.8 | 2026-11-01 |
| 多語系 i18n | 🟢 | 北極星:兼容 | P0–P5 隨 v2.9.0 | P4-C（Agent 依網頁語言回答）；11-21 統計資料限制、菲越來源、載入狀態列英日文已完成（#1124～#1139，已隨 v2.43.0 發布）；位置口徑（#1206）、手機比較提示（#1208）、英日文三個小問題（#1210）已隨 v2.45.0 發布；剩資料來源面板與內部代碼一句（I18N-7） | [`features/i18n/ROADMAP.md`](./features/i18n/ROADMAP.md) | 2026-11-21 |

</details>

<details>
<summary>⏸️ 暫停（含保留中的實驗：POC 草稿 PR、未合併 worktree 一律留存不關）</summary>

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| 新聞地點證據 shadow 面板（POC） | ⏸️ 保留 | 待討論 | draft：mini #427、gp #128（migration 須重編號）、collectors #117；mini #425 已於 10-17 合併 | 站主 2026-12-01 改決定：mini PR 已關、想法移候選池（gp／collectors draft 仍開） | 候選池 `../.gis-agent-system/roadmap/candidates/_pool/backlog-ideas-20261130.md` | 2026-10-03 |
| 國際媒體台灣情資 feed（GDELT，POC） | ⏸️ 保留 | 待討論 | draft：mini #426、gp #127、collectors #116 | 同上 | 候選池（同上） | 2026-10-03 |
| Monitor 可拖曳版面 | ⏸️ 保留 | 待討論 | 本機分支 feat/monitor-grid-layout、feat/monitor-widgets-batch1 已於 10-18 依使用者「2甲」刪除，bundle 備份在 `GIS/_worktree-backups/2026-10-18/` | 要重啟時從 bundle 還原 | BACKLOG 已關閉 G015（實驗留在 bundle）<!-- entry-docs-ignore closed-id: 刻意註明已關閉、實驗留在備份 --> | 2026-10-18 |
| gis-platform portal（Next.js 個人管理介面） | ⏸️ 停用 | 待討論 | 9 月後未更新；main 上 build／lint 失敗、CI 不建置、原部署在 Zeabur；Dependabot 漏洞已清到剩 1 個 low（gp #239） | 使用者 11-10 決定標記停用、不要移除；不修建置、不封存 | `../gis-platform/` portal 目錄 | 2026-11-10 |
| 情報牆（mini-taiwan-intel） | ⏸️ | 待討論 | 資安稽核 C1 完成（mig 477、站主登入才可寫） | W30 計畫 §3、§6 待拍板項；W2：「否決關聯」改標 rejected | `../.gis-agent-system/projects/2026-W30-intel-wall/` | 2026-10-17 |
| Monitor 四域子指數／壓力指數重建 | ⏸️ | 待討論 | 規格 §5.35 I2 已有，無觸發 | 決定重啟後先寫公開權重與基期提案 | — | 2026-10-16 |
| 衛星主控台歷史模式機動清單 | ⏸️ 保留 | 待討論 | 2026-10-04 擱置；gp 分支 `feat/satellite-maneuvers-anchor` 本機 commit 未 push | 解除擱置後先過三項核准 | — | 2026-10-16 |
| 站主限定圖層機制（owner-gated） | ⏸️ | 北極星:好用 | 機制已上；UI 鎖類型尚無實際圖層 | 目前無待辦：原「有第一個 ui 鎖圖層時驗完整鏈」在 11-09 封存清單判定過時關閉；真的出現 ui 鎖圖層時另開列 | [`features/owner-gated-layers/`](./features/owner-gated-layers/) | 2026-11-10 |
| 移民署金門／連江座標錯 | ⏸️ | 底線:資料正確 | 上游資料兩點座標是台北 | 等上游修正後發 v2 | 個人記憶 ctx-handoff | 2026-10-25 |
| 閃電快照遺失／縣市彙總 | ⏸️ | 底線:資料正確 | DS-01 等拍板（collector 在 HiCloud VM，先修台電歸檔 COL-PWR-ARCH-1）、DS-04 ready | DS-04：mig 505–510 後重查縣市面表 | BACKLOG DS-01／DS-04 | 2026-10-05 |
| A1 事故 feed | ⏸️ | 底線:資料正確 | 上游凍結在 2026-06 | 另找資源或標示非即時 | BACKLOG EXT-WATCH | 2026-10-05 |
| 交通 feed 假健康 | ⏸️ | 底線:資料正確 | 10-05 調查後未重驗 | BL-25：搬 pulse-host 後重跑一次健康調查再拆小項 | BACKLOG BL-25 | 2026-10-05 |
| G38 全國都市計畫區邊界 | ⏸️ | 底線:授權 | 授權不明 | TWL-13（見 EXT-WATCH）：寄信問國土署／國土測繪中心 | BACKLOG EXT-WATCH | 2026-10-31 |
| 情境推演／數位雙生（G28） | ⏸️ | 北極星:AI | P1 靜態鏈已合 analytics #225，主站沒接 | P2 八仙回測或封存（待拍板） | candidates/G28；`../taipei-gis-analytics/docs/topic-research/digital_twin/REPORT.md` | 2026-10-26 |
| 橋梁韌性 | ⏸️ | 內容:研究專題 | 全臺 v5 上線；雙北 73 座，其中 47 座待複核 | 複核 47 座或封存 | `../taipei-gis-analytics/pipelines/analysis/bridge_resilience/README.md` §0 | 2026-10-24 |
| GIS 圖台 plugin（gis-map-kit） | ⏸️ | 待討論 | 課程版、公開版皆已發布 | 處理 inventory/_OPEN_QUESTIONS.md 未決項 | `../gis-map-kit/` | 2026-10-31 |
| CCTV×YOLO 機車微調 | ⏸️ 保留 | 待討論 | 10-02 資料全失、10-07 重建 worktree；10-21 收集結束；r2 標註批次已備好 | 決定本機訓練或封存（worktree 留存） | 個人記憶 cctv-finetune-status-ref | 2026-10-21 |
| CCTV 鏡頭朝向 | ⏸️ 保留 | 待討論 | 判完 537／4,697 支；兩個分支未 push | 先 push 分支保全成果；等 Codex 額度接續（Claude 模型驗證不過，不可投票） | analytics worktree `cctv-url-fix-20261002` 的 `cctv_heading/STATUS.md` | 2026-10-17 |
| Pulse 筆記 /blog | ⏸️ | 內容:部落格 | v2.13.0 上線；一般長文暫停，只照 30 天地圖挑戰產文 | BLOG-1 conditional；BLOG-V（見 VIS-PACK-1） 目視；SEO-5 看 Search Console | [`features/blog/article-plan.md`](./features/blog/article-plan.md) | 2026-11-07 |
| mini-taiwan-stories | ⏸️ | 內容:研究專題 | 08-23 開 repo，第一篇台鐵 | 內容重心已轉到 /blog；是否封存待確認 | 個人記憶 mini-taiwan-stories-status-ref | 2026-08-23 |

</details>

<details>
<summary>⚪ 構想／研究完成未動工</summary>

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| SEO／AEO 實質內容頁 | ⚪ | 內容:部落格 | 11-08 實測 GPTBot 取首頁回 200（舊表寫 403 已不成立；搬 Cloudflare 後需再看 AI Crawl 設定） | 等收錄結果（已併入 VIS-PACK-1；SEO-6 已移候選池）；SEO-4 og:image 已隨 v2.68.0 上線（#1548），發布後分享偵錯待驗（見有期限的事） | BACKLOG SEO-4 | 2026-11-08 |
| Monitor 小項（警報序列增量、TRA 格座標、匯率卡、聊天釘選） | ⚪ | 待討論 | 只有定位，未動工（OG-5 已決定維持現狀） | （匯率卡、聊天釘選已於 11-08 決定不做、關閉；其餘已移候選池） | BACKLOG 同 ID | 2026-11-10 |
| 分析倉庫收尾小項 | ⚪ | 北極星:AI | — | AG-2、RV27-4（等新倉庫上傳後再重產 L2，已併入 EXT-WATCH）、JMA 入倉延後；MCP #27 土壤液化題庫 draft 保留 | BACKLOG I 群 | 2026-10-29 |
| 靜態 LST 更新 | ⚪ | 底線:資料正確 | 已過 10-01 門檻，可做 | 重跑 LST pipeline | BACKLOG MC-5 | 2026-10-05 |
| G30 災情、避難與民防 | ⚪ | 北極星:好用 | 研究完成；避難容量衍生層排在 TWL-5 | B 部分需 collector（TWL-6，可排） | candidates/G30 | 2026-11-08 |
| G31 飲用水源與污染 | ⚪ | 北極星:好用 | queued | 照 G31「下一步」 | candidates/G31 | 未查證 |
| 次優先候選（TWL-14）＋ researched 群 | ⚪ | 北極星:好用 | researched：G01／03／05／06／07／09／11–15／18／21／22／24–26；TWL-14 是多縣市拼接清單（與 roadmap 重複，BACKLOG 列已於 11-08 關閉，留 roadmap） | 有空時挑一群排批次 | candidates/_index.md | 2026-10-31 |
| OSINT 研究體系擴充 | ⚪ | 待討論 | 研究結論只在記憶裡 | 等決定是否做；建議先做以統一編號為核心的法人實體表（FtM 格式） | 個人記憶 ctx-handoff（2026-10-30） | 2026-10-30 |

</details>

## 其他／衍生專案

| 專案 | 狀態 | Tier | 做到哪 | 下一步 | 正本 | 最後進展 |
|---|---|---|---|---|---|---|
| Flight Arc（plan-art） | ⏸️ | 內容:研究專題 | FR24 Top-1000 抓到 28.6%；作品連結 flight-arc-graph #24 已於 11-08 合併 | 見 plan-art memory 的 11 步流程 | 個人記憶 flight-arc-campaign-pointer；`../plan-art/` | 2026-11-08 |
| Codex special-event-scenarios（F1 cargo Gantt） | ⏸️ 保留 | 待討論 | `~/.codex/worktrees/special-event-scenarios`，分支未 push | 使用者決定留存；有遺失風險，要不要先 push 待問 | — | 2026-10-05 |
| pulse-api（FastAPI＋DuckDB 備援） | 停用 | 待討論 | 使用者 2026-11-08 列為停用專案（ship、airspace Arrow IPC 備援；主站資料走 Supabase／R2） | 不封存，只記錄於此 | `../pulse-api` | — |

## 發現的不一致（待清理）

2026-11-10 差異檢核後重寫（舊 5 條：停更檔封存標記、HANDOFF 註記、個人記憶 status-ref、FP-1 前提衝突已處理或已拍板，不再列）。

- roadmap candidates frontmatter 仍寫 `in_progress`、與本表狀態不符的剩 3 個：G28（本表 ⏸️）、G30（⚪）、G34（🟢）；在 `.gis-agent-system` 改，本 repo 不改。
- 跨 repo 版本差距用 `npm run resume -- --workspace` 重查，不沿用歷史 commit 數。
- 本表與 BACKLOG 的引用一致性改由 `npm run check:entry-docs` 自動檢查，不再手動列在這裡。

## 怎麼維護

- 專案完成或狀態改變時，改該列的狀態與「最後進展」；新專案加一列，並填 Tier。
- 🟡／🔵 放上半部「進行中與待拍板」；🟢／⏸️／⚪ 放下方摺疊區。狀態改變就搬區。
- 「現在最該注意」只放有期限的事（日期排序）與本週進行中；過期或完成就刪。
- 收尾（wrap-up）與發版後順手更新本檔與「最後盤點」日期（`docsFreshness` 測試會檢查）。
- 改完跑 `npm run check:entry-docs`：下一步／正本／BACKLOG 欄不可引用已關閉或不存在的 ID、「正本」不可指向 `docs/archive/`（CI 也會跑，違規會紅）；期限過了要寫〔結果 YYYY-MM-DD：…〕或刪列（只警告）。
- 結案的列從表中移到檔尾「已結案」，一行帶過。
- 每列「正本」要能找到：repo 內用相對連結，跨 repo 用 `../<repo>/…` 文字路徑；BACKLOG 項寫 ID 或主題群。
- 只放指標與一兩句現況，細節留在正本。

## 已結案

- Supabase Disk IO 複量：2026-11-08 使用者同意結案（DIO-1／DIO-11 關閉；基準被 mig 505–510 打亂，要量另開）。
- 舊檔去留（public/fishery）：2026-11-08 結案（TWL-2 關閉；CI-4 已把資料檔移出 git）。

回顧影片 v5.4（2026-10-05 發布封存）、隱私說明頁（v2.12.0）、多國議題 2 主體（2026-10-29）；roadmap G02、G08、G17、G19 已上線；TWL-8~12、TWL-16、KRREL-1、UKREL-1、IEREL-1、VIS-1／2／4／5／6 已結案；多國化議題 3 主站遷移（MC-4，2026-11-06 隨 Zeabur 搬家完成）；2026-11-06 review 修正輪（mini #844／#845／#850、gp #202／#204 mig 502 已套用、collectors #172）；G04 parked；**public/ 資料檔移出 git（CI-4，v2.31.2／v2.31.3）**；CI 加速（CI-1～3，#899／#904）；站主資料第 1、2 批與撤 RPC（OWD-1～3）；sync-rotating 修復（#945／#946）。

## 不確定項

- 國道逐車 wip 的細節以 analytics `freeway_tdcs/_status.md` 為準，本表未再核對。
- G27／31 的實際進度只看了 roadmap frontmatter status，沒讀內文。
- 情報牆 W30 計畫的待拍板項是否已在別處處理：未查證（目錄最後 commit 07-29）。
- 新鮮度 VM 11/2 首次自動執行結果：未查證。
- Supabase 表大小與 `cron.job` 清單：健檢避開餐期未查（DB-1）。
- Cloudflare Access service token 與 CI 用 Cloudflare API token 的效期：未實測。
- 「最後進展」多半取記憶或 BACKLOG 日期，沒逐一對照 git log。
