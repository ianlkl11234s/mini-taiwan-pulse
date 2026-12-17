# verify-batch2（唯讀查證，2026-12-17 01:50 台北）
工具：DB 用 roq.sh（cloud_agent_ro，讀得到 live／public，讀不到 intel／analytics）；S3／R2 用 pulse-secret-run 唯讀清單；公開 index 用 curl。沒開瀏覽器，所以所有「正式站目視」一律未驗。沒有改任何檔、沒有寫任何東西（暫時腳本只放 scratchpad）。

- **FB-047**｜原因已查明，可結案（改成「已知限制」）｜DB `public.sewage_treatment_plants` 的 `moi:17` 羅浮、`moi:18` 義盛，經緯度完全相同（121.3770336, 24.709089），地址都只是「桃園市復興區…地號」（拉號段／義盛段），Google 只回到「336 桃園市復興區」區級，geocode_quality 兩筆都是 APPROXIMATE。這是地號地址無法精確定位，不是重複或 geocode 程式錯。pulse-data `registry/sewage_treatment_plants.yaml:31,35` 已把這兩座列為 APPROXIMATE 並註明「有 1 組兩廠座標完全相同」。｜若要修：用地號查 NLSC／TGOS 地籍取得兩座真實位置（或在圖例／popup 標「位置不精確」）；不修就把 backlog 改成已知限制。｜要：修座標還是接受「已知限制」。

- **FB-074**｜仍未做｜`src/data/jmaTypes.ts:487` `paletteVersion: "pulse-sea_ice-2026-10-15-provisional"` 仍是暫定；`docs/features/jma-live-layers/README.md:28` 仍標「色票暫定（JMA-8）」。12 月海冰季已開始：`live.weather_raster_frames` 的 `sea_ice` 近 30 天有 16 幀、最新 valid_time 2026-12-15 15:00Z，所以現在能取官方凡例。我沒有去抓氣象廳頁面比對色票。｜開 PR：取氣象廳海氷情報頁密接度凡例色，更新 `jmaTypes.ts` 色票並去掉 provisional 字樣。｜不用。

- **FB-149**｜仍未做｜`live.is_watch_candidate()`（gis-platform `migrations/339_vessel_watch.sql:194-213`）只看船名詞根、自報類型、船旗，沒有 MMSI 格式檢查；之後沒有別的 migration 動過它。data-collectors 只有 `gfw_vessel_presence.py:200`（長度 9 且為數字）和離線腳本 `scan_vessel_registry.py:154`（`^[2-7][0-9]{8}$`）有格式判斷，aisstream 寫入端沒有。原 VZ-9 設計寫「在寫入層擋」，有分級（A 格式、B 測試碼黑名單）。｜先做離線案例：用 `scan_vessel_registry.py` 的規則在 aisstream 近期資料算誤擋率，再決定放 SQL 函式或寫入前驗證。｜要：B 級（測試碼黑名單）怕誤擋，要不要做由你定。

- **FB-154**｜大致不成立，建議結案｜`live.news_events.published_ts` 型別是 timestamptz（絕對時間，不是「存了 UTC 字串」）。抽樣 `ltn` 最新一筆 published 12-16 17:12Z、created 17:19Z，差 7 分鐘，沒有 8 小時偏移。分週要看查詢的 session 時區：mini-pulse-gis-mcp `src/warehouse/engine.test.ts:1620` 有測試「SQL session pinned to Asia/Taipei，TIMESTAMPTZ 週界是台灣週」。Q19／Q28 在 `questionBank.ts:880、161`，我沒有逐題重算期望值。｜在 backlog 寫結論：欄位是 timestamptz，倉庫引擎固定台北時區，不需改；若要保險，抽 Q19／Q28 各跑一次對比有無週一 0–8 點的跨週項。｜不用。

- **FB-177**｜仍未做｜i18n ROADMAP 第 116 行已記錄「財政部印刷廠→Dalijian library」是上游錯。`scripts/preprocess/merge-bus-station-name-en.py` 沒有任何例外表／覆寫（grep override／exception／例外 零命中）。｜在該腳本加一份小型人工更正表（站名→英文），重跑並重傳 `bus_stations_city.pmtiles`；範圍不明，先用「英文名與中文名拼音差距大」或「同一站不同路線英文名不同」抽核全量。｜不用（但要重傳 R2 資產時需你同意）。

- **FP-1**｜仍未做｜(1) 沒找到「3 年歷史整理成一個檔放 S3」：S3 `food_prices/` 只有 135 個日歸檔（2026-08-03 起，共 84.7 MB），沒有歷史總檔。(2) 指數仍靠 Mac：analytics `run_daily.sh`、`06_build_index.py:57 BASELINE_WINDOW=1095`、`08_supabase.py` 寫 `analytics.food_price_index_daily`（這張表我讀不到）。(3) `live.food_price_daily` 目前 343,897 列、2026-07-27～12-16。近日列數：12-14 只有 406、12-15 3,520、12-16 3,259（正常約 3,000～3,700）。S3 `archives/2026-12-15.tar.gz` 只有 365 bytes（空檔）。這和既有記憶「上游偶爾連不上」一致，也說明歷史檔與近 180 天的銜接目前缺 12-14。｜先決定歷史檔來源：本機 3.64M 列 backfill parquet 上 S3 一份，再寫「歷史檔＋最新菜價」的計算腳本放主機；12-14 缺口等補抓。｜要：是否同意把本機歷史 parquet 上傳 S3（寫 S3）、以及動 VM／停 Mac launchd 的時間。

- **FWY-1**｜資料面通過，目視未驗｜R2 `freeway-gantry/v1/index.json`（`updated_at` 2026-12-16 06:11 +08）涵蓋 2026-10-21～12-16 共 57 天，`missing_dates` 空；最近 3 天（12-14、12-15、12-16）`provisional: true`、`edition: realtime`（符合「最近幾天初步數字」），12-09～13 為 `revised`；`final_through` 12-13。已隨 v2.54.0 上線（CHANGELOG:22）。未驗：正式站拉時間軸、「初步數字」標記、來源顯名（需瀏覽器）。｜你或有瀏覽器的 session 在正式站點一次並截圖。｜不用。

- **FWY-2**｜已完成，可結案（唯一提醒：原始檔上傳有延遲）｜(1) R2 `freeway-gantry/v1/days/` 12-10～12-16 每天都有新版日檔（每天 00:38～00:41Z，即台北 08:40 前後），index `missing_dates: []`，連續遠超 3 天。(2) S3 `freeway_motc20/archives/` 到 2026-12-15，每天 22～23 MB，12-10～15 逐日都在。(3) S3 `freeway_tdcs/archives/` 到 2026-12-10，但上傳時間落後約 5 天（例如 12-10 檔在 12-15T19:41Z 才上傳），這是設計上等官方打包檔，不是缺日；12-01～12-10 逐日都在。｜在 PROJECTS 期限表移除「手動跑」提醒，backlog 關單。｜不用。

- **FWY-5**｜資料面通過，目視未驗｜R2 `freeway-cms/v1/index.json` `generated_at` 2026-12-17 01:17 +08（符合 cron 01:17），198 天（2026-06-02 起），最新日 12-16 `slots_present 144`、`slots_missing 0`、`provisional False`；12-11～12-16 每天都滿 144 格。S3 沒有 `freeway_cms` 前綴（原始快照不歸檔在那，路徑未查到）。已隨 v2.55.0 上線。未驗：正式站目視、VM 上 cron log（沒有 VM 通道）。｜正式站看 LED 文字與沿線看板面板各一次。｜不用。

- **GLOBE-1**｜仍未做（無任何實測紀錄）｜#1341 已隨 v2.53.0（12-02）發布，所以 backlog 寫的「未發版」已過時。`e4b6e8d72` 已修「開著風場／海流等全畫面讀值圖層時，點有資料國家仍開國家卡」，對應第 4 項，但沒有瀏覽器紀錄。`~/Desktop/Pulse圖片/` 只有 12-17 的 GLOBE-6 截圖，與這四項無關。｜需要有瀏覽器的 session 逐項操作並截圖（海流點台灣、地震＋風場點地震、私人畫面與 AI 移動鏡頭時總覽不出現、風場下點國碼）。｜不用；backlog 描述建議改成「已發版 v2.53.0，補實測」。

- **GNEWS-10**｜部分完成（程式已上線，驗收數字未全）｜網站面：#1321「相似報導收成同一故事圈」已合 develop 並隨 v2.52.0（12-01）發布；gis-platform #276（migration 580 語意連結表與 RPC）已合；`intel` 資料表我讀不到。S3 `global_events/archives/semantic_links/` 每小時一檔，12-10～12-15 每天 23～25 檔、12-16 到 17:08Z 已 18 檔，連結計算在持續跑。實驗面：analytics 分支 `research/gnews-story-linking` 有 `results_round2.md`，站主 50 組複核結果沒有找到回收紀錄（master 版 `results_round1.md:113,121` 仍寫「待站主複核」）。我沒有檢查正式站「只看同一故事」開關、最大故事是否 ≤50 件（需讀 RPC，roq 帳號無權）。｜等你回 50 組複核，再算人機一致度；另需有權限的 session 量正式資料的最大故事件數與誤連率。｜要：50 組複核何時回。

- **GNEWS-3**｜部分完成，大概可結案｜「近 24 小時筆數恢復／游標前進」：語意連結 S3 歸檔連續 7 天每小時都有（見上），表示收集器每輪都在跑；巡檢日報也沒有再列 global_events 停寫。但 `intel.global_event_candidate_observations` 與游標本身讀不到（permission denied for schema intel），所以「被拒單筆以 pending＋原因寫入」「約 6～7 輪追平」未驗。｜請有 pulse-host／正式庫權限的 session 查 `intel.global_event_collector_run_receipts` 最近 24 小時每小時一列、cursor 前進。｜不用。

- **IEGTFSR-1**｜仍卡住（沒有進展證據）｜data-collectors origin/main 的 `config`、`collectors` 找不到任何愛爾蘭 GTFS-R 或英國 BODS collector；backlog 上也沒有 BODS 排程列。沒有 pulse-host 負擔量測（沒有 host 通道）。｜量 pulse-host 目前 CPU／記憶體／出網，再排愛爾蘭 832 輛／60 秒＋英國 BODS 的批次與限流；即時資料授權口徑（CC BY 4.0 沒明說即時）要單獨向 NTA 確認。｜要：這兩個即時層要不要做（P3，卡批次排程）。

- **JPSNOW-2**｜已查明：是來源本身，不是轉檔錯誤｜(1) 原始 G02-22 shp（analytics `data/raw/climate/jp_snow_history/g02/shp/5538`）在長野市東北約 138.24～138.29E、36.70～36.75N 有 24 格（以 5538 圖幅 120 格樣本，57 格年最深積雪為 0）月別（1、2、3、12 月）與年值全是 0；處理後 parquet 同樣 24 格為 0，說明轉檔忠實，且 `05_build_c1.py` 已把 999999 當 null、預設不畫 0。(2) 長野市周邊（138.15～138.25E、36.60～36.70N）64 格年最深積雪範圍 12～49 cm，沒有 0；最近的一格（138.194E, 36.646N）年值 20 cm。(3) 對照氣象廳長野站（48156）1991～2020 逐冬最深積雪平均 32.8 cm，格網值明顯偏低約三到四成，0 值格（疑似須坂、小布施一帶）更低。所以 0 是氣象廳 1 km 平年值本身的推估結果，不是「無資料」；popup 與文章不要把 0 寫成「不下雪」，要註明「平年值網格推估，與測站有差」。｜把結論寫進 Day 1 計畫書；popup 補一句限制。不需重發 PMTiles。｜不用。

- **LS-GEN-1**｜程式已修，差異比對未做｜`scripts/research/build-layer-status.mjs:28,36` 已 import 並 `await loadAllPacks()`（commit 841cea8f7，2026-12-16，已在 origin/develop）。現行 `layer-status.csv` 約 2,910 列。我沒有跑產生器（它會覆寫 csv，唯讀不可行；全域記憶也提醒它沒有 --help）。｜在臨時 worktree 或輸出到暫存目錄跑一次，與 develop 的 csv 做 diff，只剩預期差異就結案。｜不用。

- **MAR-3**｜部分完成：分類有初步結論，缺統計｜MMSI 994163329 在 `live.aisstream_vessel_current`：MMSI 以 99 開頭、416 是台灣 MID，屬 AtoN（助航設施）格式；最新一筆 2026-12-16 17:25Z，經緯 121.4276、24.9829（土城內陸），速度 0.1 節、true_heading 511（不可用）、船名／類型／目的地皆空、position_quality=accepted、quality_flags 為空。判斷方向：AtoN 靜態報告，座標是上游原樣，不像轉換錯誤；但「為何 AtoN 在內陸」和其他採樣點沒有逐一查。｜抽樣 5～10 個內陸點，統計 99 開頭 MMSI 與其他類別的比例，決定是否在圖層預設隱藏／另色 AtoN；需要時加 filter 並附分母影響測試。｜要：AtoN 在海事圖層要不要預設顯示。

- **NEWS-1**｜已完成可結案（間接證據）｜`live.news_events` 近 8 天 `source='ltn'` 每天 570～925 筆（12-09 920、12-10 921、12-11 793、12-12 625、12-13 570、12-14 839、12-15 865、12-16 925），最新 12-16 17:19Z，與 ettoday／cna／gnews 同步。所以自由時報在新主機可抓。沒有記錄 HTTP 狀態碼（資料表看不到）。｜backlog 關單，寫「新主機抓得到，近 8 天每天 570+ 筆」。｜不用。

- **OG-4**｜仍未做｜`server/coral-private/coral-private-server.mjs:14` 仍寫死 `OWNER_ID`，`:421` `if (data.user.id !== OWNER_ID) return { status: 403 }`；沒有讀 `profiles.tier` 或 `gated_layers.required_tier`（gated_layers 是公開 RPC 與 `enforce_layer_access` 使用，sidecar 沒用）。最近改這支的 commit 都是功能擴充（Range 讀 S3、owner-data、公車擁擠），不是授權邏輯。｜實作：sidecar 用 Supabase JWT 取 `profiles.tier`，對照 `public.gated_layers.required_tier`（每個 layer 家族對應一列）；與 OWD-4（私人資料搬家）同一個 sidecar，排在一起做。｜要：是否現在做（與 OWD-4 的決定相連）。

## 需要站主決定的事
1. **FB-047**：羅浮／義盛兩座污水廠位置要不要用地籍查真實位置修正，還是接受「已知限制」（圖例標示位置不精確）。推薦接受，因為只有 2 座、地址只有地號。
2. **FB-149**：AIS 寫入端 MMSI 閘門做到哪一級。推薦先只做 A（格式 9 位數字）離線算影響，B 測試碼黑名單等案例出來再說。
3. **FP-1**：同意把本機菜價歷史（3.64M 列）上傳 S3 當 3 年歷史檔，再改成主機計算並停掉 Mac launchd；12-14 那天（只有 406 列）要不要補抓。
4. **GNEWS-10**：50 組複核何時回；回了才能算一致度並決定是否繼續第三輪。
5. **IEGTFSR-1**：愛爾蘭與英國即時公車層要不要排進 pulse-host（P3）。
6. **MAR-3**：海事圖層的 AtoN（99 開頭 MMSI）預設要不要隱藏或另色。
7. **OG-4**：sidecar 改讀 tier 要不要與 OWD-4 一起現在做。
無須決定、可直接結案或排工的：FWY-2、NEWS-1（可結案）；FB-154、JPSNOW-2（寫結論後結案）；FB-074、FB-177、LS-GEN-1（照步驟做即可）。
