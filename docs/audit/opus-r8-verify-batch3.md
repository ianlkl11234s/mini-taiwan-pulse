# verify-batch3（唯讀查證，2026-12-17 02:10 台北）
工具與限制同前兩批：DB 用 roq.sh（讀得到 live／public／reference／safety，讀不到 intel／analytics／cron，也沒有 pg_stat_statements）；S3／R2 只用清單；`detect-pull` 只把 R2 的偵測快照下載到 scratchpad；沒開瀏覽器，所有目視、截圖、負載重現一律未驗。沒有改任何 repo、沒有寫 S3／R2／DB。提醒：data-collectors 的 GitHub repo 名是 `ianlkl11234s/gis-data-collectors`（`data-collectors` 查不到 PR）。

- **PH-2**｜部分完成（第一步已合，尚未發版）｜mini #1514（merge 0a29428b6）已合 develop，CHANGELOG 第 141 行「移除登革熱週報卡」目前在 `## [Unreleased]`，`git tag --contains` 無任何版本含它，所以還沒上正式站。VM 的 `cdc_public_health_weekly` 仍在收：S3 `archives/` 12-03、12-10 各一檔（約 7.9 KB／週，共 31 檔），表示 VM 沒停抓。第二步（找疾管署新發布來源）沒查到新進展；`live.public_health_weekly` 讀取欄位名與我猜的不同，沒取到最新列。｜發版後核對畫面只剩類流感、腸病毒兩張卡；站主同意後停 VM 上該收集器；再去疾管署網站查現行發布方式。｜要：何時停 VM 的 cdc 收集器。

- **RV-F079**｜已確認問題屬實、未套用｜gis-platform #235（標題是 547 刪 `storm_drainage_manholes`，不是 546）仍 OPEN，最後更新 11-09；它的分支 `chore/drop-storm-drainage-manholes-547` 疊著 546（另有 #232 開著同一支 546）。分支上 `migrations/546_drop_frozen_static_tables_info.sql:28-36` 共 8 個 DROP（2 函式、2 view、4 表）全沒有 IF EXISTS。DB 唯讀查證：這 8 個物件與 `storm_drainage_manholes` 全都還在（`get_water_quality_*` 兩函式、`fire_disaster_incidents`／`fire_forest_fire_risk_snapshot` 兩 view、`storm_drainage_pipes`、`fire.disaster_incidents`、`fire.forest_fire_risk_snapshot`、`water_quality_readings`），所以 546／547 都尚未套用，可以直接改檔。｜在 #232（546）與 #235（547）的 DROP 都加 IF EXISTS 再合；順序先 546 後 547。｜要：546／547 仍要合嗎（兩個 PR 掛了 5 週，刪表要你拍板）。

- **SBE-5**｜仍未做（已量到一支超標）｜兩支 RPC 都還是即時計算，沒有預算表：`get_er_wait_total_14d` 的函式本體直接掃 `live.er_hospital_status` 14 天。我用同一段 SQL 唯讀跑 EXPLAIN ANALYZE：讀 70,587 列、Execution Time 約 838 ms（Planning 7 ms），高於 300 ms 目標。`get_alert_series_24h` 是多段 CTE（groups／hours／disaster_active…），我沒量到實際時間；`pg_stat_statements` 不存在，所以「慢查詢清單」無法對。衛星分類表與 `p_entity_type` 函式未查。｜先改 `get_er_wait_total_14d`（每小時預算表、只算增量），再量 alert 序列；照 `docs/supabase-optimization.md` §0 出 gis-platform migration。｜不用。

- **SEC-7**｜部分完成（單元測試有，實網測試沒有）｜gis-platform `services/research-gateway/server.mjs:339` 讀 `PULSE_RESEARCH_TRUSTED_PROXY_IPS`；`server.test.mjs:117,126,142,175,212` 有測「失敗驗證各自扣 per-IP 額度」「壞 token 不會鎖死已驗證的 owner（先驗再扣）」「信任 proxy 只認明列 IP／CIDR」「不信任的 X-Forwarded 不能取代 socket IP」。README:32 說明該變數。pulse-host 的實際設定值我讀不到（沒有主機通道），也沒有拿正式站打無效 token（會消耗額度，不該亂打）。｜在隔離環境用兩個不同來源 IP 各打一次，再打一次無效 token，確認第一個不扣額度；完成後把 PROJECTS 該列結案。｜不用。

- **SRCT-5**｜已達標，可結案（成功率口徑要寫清楚）｜`pulse-secret-run detect-pull` 下載 R2 偵測紀錄，最新雲端完整輪 2026-12-13T19:02Z：1,017 個來源、unreachable 35（96.6% 可達）、updated 103、format_changed 4、new 2、unchanged 873；VM 同日輪 116 個來源、unreachable 4（96.6%）。對照 11-22 雲端輪 unreachable 23／954。35 筆失敗分類：HTTP 403 九、連線被關（RemoteDisconnected）八、連線重置七、HTTP 404 六、data.gov.tw 資料集不存在／下架兩、逾時一、HTTP 400／422 各一；主機以 `opendata.wra.gov.tw` 七、`newdatacenter.taichung.gov.tw` 四、`data.gov.tw` 與 `segis.moi.gov.tw` 各三最多。「138 筆需要更新」的逐筆處置紀錄沒找到（`_detect/updates` 有 20 檔，內容未逐筆讀）。｜把這輪的失敗清單（35 筆）列給站主：403／連線關多半要台灣 IP（改走 VM）、404 與下架要改來源；更新清單由 data-update-release 流程逐筆處置。｜不用。

- **TD-1**｜資料面已通過，可結案（主機 env 沒讀）｜`reference.daily_schedules` 近 10 天（12-07～12-16）每天都有 `tra_daily`（905～928 列車）與 `thsr_daily`，沒有舊式 `system='tra'` 孤列；每天都在 UTC 12:09～15:01 建立（約每 4 小時一輪的結果）。data-collectors `tests/test_supabase_writer.py:403` 斷言預設值 240；manifest `config/realtime_tables.yaml:82` 的 `expected_interval_min: 240`。`.env.example:281` 只有註解掉的 `RAIL_TIMETABLE_INTERVAL=1440`。pulse-host 的實際 env 沒有主機通道，未讀。｜backlog 寫「連續 10 天有 tra_daily、無孤列，覆寫值由資料推定不是 1440」後關單；若要百分之百，請有權限的人只看 key 是否為 1440。｜不用。

- **TERR-1**｜進行中，已超前（backlog 描述落後）｜analytics `pipelines/analysis/tw_h3_state/` 已有 q1～q20 批次試算與核對腳本（q10 外出上班／未使用住宅／生育率／主要作物／土石流警戒／住宅用電／單人戶，q15 農漁牧與土壤，q16 污染與災害，q17 族群與政治，q19、q20 房價）、`inventory_20261214/`、`aspect_master_20261215/`（含 `00b_download_medical.py`）；CHANGELOG v2.64.0～v2.67.0（12-14～12-16）已陸續上線鄉鎮檔案多批題目。BACKLOG 說「剩健康、糧食、空屋率」未反映這些。我沒有逐題核對哪幾題算完成。｜用 aspect_master 的清單對照 `state-questions-20261201.md`，改寫 TERR-1「剩下哪些題」，站主挑下一批。｜要：下一批要做哪些面向。

- **TERR-8**｜部分完成（登記簿只寫了一半、沒有 S3 正本）｜pulse-data `registry/shelters.yaml:29,38-43`：已寫「27 處座標落在台灣範圍外或缺漏」「capacity=0 共 58，上游未說明」。但原檔列的 (1) QA 發現 133 筆座標錯（苗栗、桃園新屋落在臺北等）沒有寫進 pitfalls，只有 27 筆；(2) 連江南竿、東引預計收容人數全 0 沒有寫（只寫總共 58 筆為 0）。(3) S3 沒有正本：`analytics-raw/emergency_response` 前綴 0 筆，processed 仍只在本機備份。DB 的 `safety.emergency_shelters` 是別份舊資料（欄位不同），不能用來核 73242 的 5,973 列，所以異常座標與零值的實際筆數我沒重算。｜把 (1)(2) 兩條寫進 `shelters.yaml` pitfalls；把 20260922 processed 上 S3（`analytics-raw/emergency_response/shelters/20260922/`）；座標錯的 133 筆是否用地址重新 geocode 由你決定。｜要：133 筆座標錯要不要重新 geocode；processed 上 S3 同意（寫 S3）。

- **TWL-19**｜部分完成｜(1) 道路挖掘圖層已隨 v2.56.0（12-04）上線，v2.60.1 又補修（#1392）。(2) 高雄誤關案的收集器修正：gis-data-collectors #280「筆數驟降也判可疑」12-15T17:30Z 已合 main（30c19ab）；新門檻實測（多輪高雄結果）我沒查到，因為道路挖掘的資料表我在 live／public 找不到（可能在我讀不到的 schema）。正式站目視未驗。(3) 57023／57024 與臺中月檔的自動收集設計稿沒找到。｜用新門檻觀察高雄連 3 夜（01:05 前後來源清空時是否沿用上一份）；正式站目視一次；設計稿另寫。｜要：設計稿的拍板（目前還沒寫）。

- **TWL-6**｜仍未做｜data-collectors origin/main 的 `config`、`collectors` 找不到水利署集水區降雨（178988–178990）或消防署災情／收容開設的 collector；只有 `collectors/water_reservoir.py:171` 存水庫 `basin_rainfall_mm`（G29 已寫「與 178988 部分重複、未逐筆比對」）。G29 規格 `status: live`、`last_verified: 2026-10-29`，建議方向 B 只做流域＋水庫兩組。｜先比對 178988 與水庫既有 `basin_rainfall_mm` 的重複度，再決定要不要新 collector；消防署收容開設（EMIC 77133）另列，TERR-8 的登記簿已說明它沒有可靠座標。｜要：集水區降雨要不要做（可能與水庫欄位大半重複）。

- **VIZ-15**｜仍未做（描述屬實，未重現）｜`src/data/regionalStatisticsLoader.ts:65` `STATISTICS_CDN_FETCH_TIMEOUT_MS = 12_000`、邊界檔 `:66` 40 秒；同檔 `:205` 的快取參數 `60_000, 2`；逾時只丟 `Error('Statistics CDN 載入逾時')`（約 `:171`），沒看到自動重試或提示。目前這台機器負載 9～10（uptime 3 組平均 9.28／10.58／12.02），我不再加壓重現。｜在可控負載下量測並排小圖與主地圖的請求排隊；把逾時改成「可重試的明確提示」，並把並排小圖的並行數與主地圖分開。｜不用。

- **VNW-1**｜已查明：來源座標重複（不是改制問題）｜analytics `data/raw/environment/vn/envisoft_stations/get_stations.json`（2,183 站）中，在 (106.446222, 11.136137) 有兩個 Tây Ninh 站座標完全相同：「Tây Ninh: Công ty TNHH Tapioca Việt Nam (NT)」（地址 43 ấp Cầu, X. Tân Phong, H. Tân Biên）與「Tây Ninh: Bến Vinh Thuận (NM)」（606 Đường 30/4, phường 3, TP Tây Ninh）。兩個地址相距數十公里，卻是同一點，且該點同時是原 Bình Dương 的 Bắc Tân Uyên 站（106.4656, 11.1256）附近，2025-07 改制後落在胡志明市。判定：上游 envisoft 把兩個站套同一組座標（疑似預設或重複貼上），是「來源座標錯」，不是座標對、地址舊名。全國 20 個地址含 Tây Ninh 的站中，只有這兩個落在 Tây Ninh 範圍以外。｜在圖層 popup 對這兩站標「來源座標與地址不一致」，或從圖層排除這兩筆（站數 2,183→2,181）；不要自己改座標。｜要：標註還是排除。

- **WA-13**｜部分完成（更常的備份已存在，月匯出名義可能不需另做）｜data-collectors `config/backup_manifest.yaml:278` 已把整個 `intel` schema 列入靜態備份（#176 已合，說明「人工策展／LLM 產出，不可重算」）。S3 `supabase-snapshots/static/intel.*.csv.gz` 共 28 檔，`global_event_candidate_observations`（約 43 MB）、`candidate_links`、`collector_batches`、`run_receipts` 最近一次 2026-12-15T19:31Z（約每日，依指紋變動才重傳），election_* 12-05 或 11-29，其餘小表 11-08。這些是「覆蓋式最新快照」，我沒有確認是否保留歷史版本，也沒做列數核對。｜決定月匯出是否還需要：若只要保底，現有每日覆蓋快照已足；若要可回溯月份版本，另加月份命名的複本與列數核對（寫 S3）。｜要：只要最新快照，還是要留每月版本。

- **WA-3**｜部分完成（尺寸基準有，歸檔完整性未驗）｜基準檔 `db-baseline-20261217.md`：DB 39 GB，`live.yt_live_history` 271 MB（約 56 萬列）、`live.news_events` 254 MB（約 26.7 萬列）。DB 唯讀：兩表最早都是 2026-06-18（已滿 6 個月）、最新 12-16；news_events 現有 310,645 列、yt_live_history 671,580 列。`metadata.check_retention_coverage()` 存在但我沒有執行權限，所以無法確認回傳是否只剩這兩張。歸檔面：news_events 的 S3 日歸檔 `news_events/archives/YYYY-MM-DD.tar.gz` 從 2026-06-12 到 12-15 連續（逐日列數對 DB 未做）；`yt_live_history` 沒找到對應 S3 歸檔（只有 `yt_live_video_resolver/archives/` 日檔約 47 KB，內容不同）。｜先證明 news_events 歸檔涵蓋 DB 全部列，再決定保留窗；yt_live_history 先匯出到 S3（寫 S3）才能設保留期，不刪資料。｜要：兩表的保留窗（例如 news 6 個月、yt 3 個月）與 yt 歷史匯出是否同意。

- **WORLD-SKI-1**｜解除阻塞，尚未做｜全球滑雪三層已隨 v2.54.0（12-03）上線（CHANGELOG:22,354），所以 blocker「全球層上線」已成立。日韓公開三層仍在：`src/countries/jp/keys.ts:136` `JP_SKI_KEYS = [jpSkiAreas, jpSkiLifts, jpSkiRuns]`，kr 同理；Skimap 站主層保留。倉庫去重未動。｜開 PR：移除 jp／kr 公開三層及 manifest／legend／golden，再處理 pulse-data `jp_／kr_ski_*` 條目下架（先評估倉庫表）。｜要：PR 順序（先前端移除、後倉庫下架）是否同意。

- **WORLD-SKI-2**｜未驗（需截圖）｜初級雪道色 `RUN_GREEN = "#22c55e"`（`src/data/skiLayerShared.ts:38`，`worldSkiSpecs.ts:94` 使用）；`jpForestOsm` 的色票在 `jpForestOsmSpecs.ts` 沒找到明確色碼（grep 十六進位色碼零命中），不能純看程式判斷撞色。｜請有瀏覽器的 session 在長野 137.8E／36.7N、z9 與 z11 同開 `jpForestOsm`＋`worldSkiRuns` 截圖。｜不用。

- **ZB-1**｜部分完成（帳單、帳號面沒有證據）｜2026-11-23 紀錄：Zeabur 專案數 0（`zeabur project list`），只剩一台專用主機 `agent_test`（ZB-5）。我無法讀 Zeabur 帳單或收據，所以「帳單停止」未驗。程式碼面：mini／data-collectors／gis-platform／pulse-data／plan-art 的非文件檔搜尋 `zeabur.app` 為 0；analytics 只剩 `_archive/deploy_bike_availability_collector/zeabur.json` 的 schema 網址（不是依賴）。但 mini 的 `nginx.conf:98,120` 與 `src/map/__tests__/deployContract.test.ts:332` 仍寫死 `research-gateway.zeabur.internal:8080` 當研究閘道上游；Zeabur 已停，若正式站仍用這份 nginx.conf 就會連不到，需確認它是否仍是部署用檔。｜(a) 確認 `nginx.conf` 是否還在用；是的話改成 pulse-host 的內網位址並更新該測試。(b) 站主提供 Zeabur 末期帳單／收據確認 0 元。｜要：請提供 Zeabur 帳單或確認已取消續約並無扣款。

- **ARTS-CAT**｜仍未做，且我也沒查到官方對照表｜`src/research/artsEventsOwnerDataset.ts:26` coverage 仍寫「category 為未對照的來源代碼」；analytics `docs/handoff/culture-layers.md:80` 與 `docs/systems/culture_tic.md:154` 也寫「對照表持續查」。我試過 data.gov.tw 6478 的 API 與文化部 `cloud.culture.tw` 的類別端點，都沒取回內容（空回應），所以「官方出處」未查到，不能憑記憶寫中文類別。｜請查文化部藝文活動 Open API 說明書（資料集 6478 的開發者文件）找 1–19 的官方名稱，再補倉庫與 popup。｜不用。

## 需要站主決定的事
1. **PH-2**：何時停 VM 的疾管署週報收集器（#1514 發版後）。推薦發版後一起停。
2. **RV-F079**：gis-platform #232（546）與 #235（547）兩個刪表 PR 掛了 5 週，還要不要合？推薦先加 IF EXISTS 再合；不想刪就關掉。
3. **TERR-1**：地方輪廓下一批要做哪些面向（backlog 寫剩健康、糧食、空屋，但實際已做很多，需要我整理新清單再請你挑）。
4. **TERR-8**：133 筆座標錯的避難所要不要用地址重新 geocode；處理後 processed 檔同意上傳 S3 當正本。
5. **TWL-19**：115 年事故（57023／57024）與臺中 A3 每月自動收集的設計稿，要不要開始寫。
6. **TWL-6**：集水區降雨 collector 要不要做（可能與水庫 `basin_rainfall_mm` 大半重複）。
7. **VNW-1**：兩個座標重複的越南站，在 popup 標「來源座標與地址不一致」，還是排除。推薦標註。
8. **WA-13／WA-3**：intel 要不要留每月版本；news_events／yt_live_history 的保留窗與 yt 歷史匯出到 S3 是否同意。
9. **WORLD-SKI-1**：同意開 PR 移除日韓公開滑雪三層，再下架倉庫條目。
10. **ZB-1**：請提供 Zeabur 末期帳單或確認不再扣款；`nginx.conf` 若仍在用，要改研究閘道上游位址。
無須決定、可直接結案或排工：SRCT-5、TD-1（可結案）；SBE-5、VIZ-15、SEC-7、WORLD-SKI-2、ARTS-CAT（照步驟做，WORLD-SKI-2 需要瀏覽器）。
