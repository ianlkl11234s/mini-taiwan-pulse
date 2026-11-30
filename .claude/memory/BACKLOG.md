# Backlog

> **任務層正本（2026-11-08 起依主題群分段）。** 現況入口是 [`docs/PROJECTS.md`](../../docs/PROJECTS.md)（專案層：上半部只放進行中／待拍板）；本檔是任務層，每列一個可關閉的 ID；[`STATUS.md`](./STATUS.md) 只放最近一次發版 checkpoint。`.gis-agent-system` 只放 ADR 與跨 repo 計畫書。
>
> 2026-11-08 單一入口整理：依健檢結果把有 PR／版號證據的完成項移到「已關閉」並附證據、重複項併入對方 ID（原文保留）、可能已過時或只差一次驗證的列經使用者 2026-11-08 勾選處理（關閉 21 項，其餘保留），所有列加 Tier 欄。舊稽核紀錄：[`docs/archive/2026-10-05/backlog-audit.md`](../../docs/archive/2026-10-05/backlog-audit.md)。

## 規則

- **不放完成列**：完成就移到檔尾「已關閉」並寫證據（PR 編號、版號、正式站讀回或使用者確認）；State 欄不得是 `done`／`idea`／`decision`。使用者待決寫成 `blocked`，blocker 寫「owner decision」。
- **一列一個主題群**：新列加進對應主題群；找不到合適的群才新增一群，並更新下方清單。同一件事只能有一列，重複的併入既有 ID。
- **主題群**（`FB-*`＝2026-11-09 從功能 backlog 搬入的列，原 ID 寫在 Item 內）：A 正式站目視包（VIS-PACK）、B Zeabur 收尾與金鑰輪換、C 資料保留／儲存／備份、D 資安與 DB 權限、E collector 與資料健康、F 站主資料與舊 RPC／舊路徑撤除、G 開發系統／CI／告警、H1 台灣圖層、H2 多國圖層、I Agent／MCP 分析、J 前端技術債與效能、K 產品舊決策、L 內容、M 文件與 repo 衛生、N 模擬實驗。
- **Tier（每列必填一個）**：
  - `底線:<資安|授權|資料正確|期限|花費|備份>`：不做會出事，優先於北極星。
  - `北極星:<效率|兼容|視覺|好用|AI|開發系統>`：北極星＝效率高、兼容性高、視覺化好、好用的 GIS 資料＋倉儲系統，AI 分析為核心。
  - `內容:<部落格|挑戰日|研究專題>`：部落格、#30DayMapChallenge、研究專題。
  - `待討論`：還不確定要不要做。
- **〔已併入 X〕**：與 X 同一題；原文保留在 X 下方供參考，進度只記在 X。
- **Priority**：`P0` 緊急發版／事故、`P1` 本期、`P2` 已排、`P3` 有空再做；有日期或上游閘門的事不因重要就升 P0。**State** 只能是 `ready`、`in_progress`、`blocked`、`waiting_external`、`conditional`、`verifying`（併入列為 `merged`）。本檔與 PROJECTS 的一致性由 `npm run check:entry-docs` 檢查（規則見 [memory README](README.md)「入口文件自動檢查」）。
- **本檔是唯一的待辦清單**（2026-11-09 起）：feature backlog 已封存（見檔尾 Feature backlog index）；細節可連到 feature 文件，但待辦列只開在這裡。

**重新稽核方法**：for each non-closed row, check git log + merged PRs (`gh pr list -R ianlkl11234s/<repo> --state merged --search <ID or keyword>` over mini-taiwan-pulse / taipei-gis-analytics / gis-platform / gis-data-collectors / mini-pulse-gis-mcp) + current code on `origin/develop`, plus bounded read-only production SQL (LIMIT, outside 10:00–20:00) or public HTTP probes where the acceptance is runtime. Repo, branch, worktree and asset counts come from re-running `.gis-agent-system/scripts/gen_repo_hygiene.py`.

## 停滯待辦與快速安全事項（2026-11-30 盤點）

> 本節只是索引，進度仍記在各列，完成照規則移到已關閉。盤點條件：未關閉列中，最早日期在 2026-11-01 之後、最新日期不晚於 11-22（一週以上沒有新紀錄）、State 為 ready／blocked／waiting_external／conditional，共 264 列（P1 2、P2 93、P3 169；其中大半是 11-09 從功能 backlog 搬入、之後沒動的 FB-*）。下面只挑 P1／P2 中值得先看的；完整清單用同條件重跑。

**停滯：卡在等站主**

- PII-2（P1）刪 S3／R2 含個資的舊檔：要站主執行或授權。建議先授權愛爾蘭 AED 那一批。
- SEC-11（P2）`iot_wra_daily`、`iot_wra_latest` 沒開 RLS：migration 可以先寫，套用要站主。建議：主 agent 先出草稿 PR。
- EM-30（P2）撤鐵道幾何備援：要站主同意刪舊 S3 物件。建議：先查備援抓取次數再問。
- FB-121（P2）刪無引用的 `buildings_3d_taiwan.pmtiles`（約 194 MB）：要站主核准。可以和 ASSET-2 併成一次孤兒資產清單。
- SRCT-1（P2）偵測快照要設期限：站主 11-19 已給方向，卡在步驟 4 試點。建議：先量 `snapshots/` 大小。
- IECOI-1（P2）Coillte 站主目視：要等 OWD-4 搬完、站主登入。

**停滯：卡在外部**

- FB-101、FB-102（P2）畜牧場補座標：等上游 ARIS 後續批次。
- FB-159（P2）長照站縮 87%：等上游說明。
- G016（P2）舊 AWS 金鑰停用：要 AWS 管理員，可以併入 SEC-6（12-03 前）一起做。

**停滯：沒排**

- COL-REDACT-1（P2）約 12 支收集器把沒脫敏的例外原文（可能含帶金鑰的網址）存進結果並歸檔 S3，#203 只修了 8 支。建議：排在 SEC-6 輪換前修完，下一步是逐支套共用脫敏函式。
- COLGAP-1（P2）地震網格震度表 0 列但心跳成功：建議先看 collector log 與 S3 歸檔。
- COL-POP-1（P2）在監人口停在 05-15：建議先查收集器解析與上游最新檔日期。
- COLGAP-3（P2）氣象站圖層說明寫即時，實際是靜態：建議加薄 RPC 讀 `weather_current`。
- OG-4（P2）coral-private 改讀 `profiles.tier`：建議和 OWD-4 收尾排在一起。
- JP-1（P2）日本宗教 view 的寫入路徑驗證：一次有界的 REST 寫入嘗試就能關。
- TWL-6（P2）需要新收集器的即時層：阻塞已解除，還沒排。
- GBA-1（P2）建物足跡涵蓋不足：至少先在圖例標註。
- FB-* 功能 backlog 搬入列約 150 列（FB-072～078 JMA 季節性驗證、FB-143～150 船舶分類等）：建議下次整理時挑出過季或已失效的，列進待勾選讓站主勾。

**可以快速處理、讓專案更安全的事（估計 30 分鐘內）**

- SEC-15：各 repo workflows 加頂層 `permissions: contents: read`（每個 repo 約 5 分鐘，開 PR 即可）；站主看一眼公開 repo 的環境變數範本有沒有真值。
- SEC-9：三項唯讀查詢（清理 cron 成功紀錄、備份產出；照片上傳要實傳一張）就能關。
- SEC-7：兩種網路來源實測限流（不同 IP 各自計額、無效 token 不扣額），pulse-host 設定已完成。
- JP-1：有界的 anon／authenticated REST 寫入嘗試，確認被拒即可關。
- HERMES-2：collectors `operations.md` 兩處「待確認」改「已退役」（文件 5 分鐘）；drop 角色要站主決定。
- FB-139：analytics `urban_zoning/01_fetch_official.py` 仍帶 `--insecure`（2026-11-30 查 origin/master）；先測新北站憑證是否已正常，正常就拿掉。
- CI-10 第 (3) 點：唯讀確認 IAM 使用者 `pulse-r2-sync` 只能讀 `deploy-assets/`。
- CI-8：站主決定要不要 `dependabot.yml` 後，加檔約 10 分鐘。
- PII-5：站主清空垃圾桶（1 分鐘，Claude 不代清）；THL-1 的泰國原始檔抽驗要先做完。⚠️ 2026-11-30 夜間整理把 48 個 worktree 搬進 `~/.Trash/worktrees-20261130/`，獨有檔比對（`GIS/_worktree-backups/2026-11-30/trash_unique_files.tsv`）看過之前不要清空垃圾桶；只想清個資時，只刪 PII-5 列出的資料夾。
- G016、SB-1：站主在 AWS／Supabase 後台各點一次（停用舊金鑰、刪不用的 project），G016 可以併 SEC-6。
- 不到 30 分鐘但影響大、須站主拍板的：SEC-14 輪換寫死的資料庫憑證（與 SEC-6、SEC-13 同一次）。

## A. 正式站目視包 VIS-PACK

正式站目視集中在這一群，由 Claude 之後用瀏覽器一次截圖（先 All Off 再逐層開）。原 ID 保留；VP-* 是 2026-11-08 從 PROJECTS 各列「正式站待驗收」收進來的新 ID。需要站主帳號或本人操作的標 blocked。

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| VP-12 | 北極星:AI | P2 | ready | Agent 實機驗 framingCheck（#881，v2.27.0）：問一題面狀結果（例：臺北各區房價），確認回傳含 framingCheck、覆蓋率 <0.15 時會重框且最多 2 輪。 | 需 pulse-research MCP 連正式站地圖分頁。<br>**2026-11-09 封存項併入**（原檔 [agent-research-workbench](../../docs/archive/2026-11-09/features/agent-research-workbench/backlog.md)）：fresh session 驗 origin→scope→multi-result→clear／revoke | 一次實機紀錄。 |
| FB-001 | 底線:資安 | P2 | ready | 〔allen-coral-atlas〕用非站主真人帳號在瀏覽器驗證被拒（尚無測試帳號） | 原檔：[allen-coral-atlas](../../docs/archive/2026-11-09/features/allen-coral-atlas/backlog.md)。依據：檔內未勾；BACKLOG 無對應列（VP-11 是會員登入多裝置，非同題）；需另一個帳號，可能 blocked | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-072 | 底線:資料正確 | P2 | ready | 〔jma-live-layers〕JMA-2 冬季積雪模式 11 月後確認有值 | 原檔：[jma-live-layers](../../docs/archive/2026-11-09/features/jma-live-layers/backlog.md)。依據：觸發時間已到（11 月） | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-142 | 底線:資料正確 | P2 | ready | 〔water-resources〕WR-3 驗證 overlaps_aquaculture filter、分類覆蓋與稀疏 name popup | 原檔：[water-resources](../../docs/archive/2026-11-09/features/water-resources/backlog.md)。依據：未見驗收紀錄 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| VIS-PACK-1 | 北極星:視覺 | P2 | ready | 正式站目視包（worker 可跑）：42 項只差正式站目視的驗收，已收成一份清單，不再各自一列。 | First action：照 [清單](../../docs/audit/vis-pack/2026-11-30.md) 用 agent-browser 開正式站（`lang=zh-TW`、先 All Off）逐項截圖；截圖存 `~/Desktop/Pulse圖片/<日期>_目視包/`；通過的項目寫進「已關閉」，不通過的另開列。 | 清單內每項有截圖與通過／不通過結論。 |
| VIS-PACK-OWNER | 北極星:視覺 | P2 | blocked | 正式站目視包（要站主登入）：11 項要站主帳號或本人操作才能驗，已收成一份「一次坐下來看完」清單。 | Blocked：站主登入。清單見 [站主登入目視清單](../../docs/audit/vis-pack/2026-11-30.md)。 | 清單內每項有站主確認或截圖。 |

## B. Zeabur 收尾與金鑰輪換

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| ZB-1 | 底線:花費 | P1 | ready | Zeabur 搬遷收尾：停舊服務並清掉殘留依賴（Zeabur 2026-12-31 全停，以 12/1 前停完為準）。 | **2026-11-09 進度**：13 個靜態站逐一驗證新網址 200 後已刪；刪除不搬的服務（mini-tw-pulse-api、osrm、mini-tw-story 舊版、uk-trip、openAB 4 個，openAB 規格備份在 `~/.config/pulse-backups/zeabur-openab-20261109/`）與 11 個空專案也已刪。只剩 `mini-tw-pulse`（主站、gateway）與 `data-collectors-gomn`（collector、valhalla）兩個專案留作回滾，約 11-14 刪；uk-trip.itsmigu.com DNS 仍指向 Zeabur（見 ZB-7）。以下為 11-08 原文（已刪的項目不再適用）： 2026-11-08 使用者確認 collector 已搬到 pulse-host（gis-data-collectors #170／#171 11-07 合併、#175–#180 新主機調整；correctional 依 #174 移到 HiCloud VM，上游 today.xml 自 05-15 停更故 `265864d` 暫停）。剩：(1) 依序停 Zeabur 服務——11 個靜態站、主站與 gateway（目前留作回滾，定停用日）、collector 新主機穩定一週後停舊 collector、最後停專用主機續約；(2) SEC-6 換金鑰；(3) flight-arc-sharing 要不要給 itsmigu.com 網址（待使用者）；(4) 寫死的 zeabur.app 網址（2026-11-08 盤點：mini 作品連結已改 #905；plan-art 作品連結 PR flight-arc-graph #24 待合併（合併會部署 Flight Arc）；plan-art `scripts/fuse-collector-data.ts` 的 `COLLECTORS_API_BASE` 預設值待決定 collector 對外網址；OSRM 4 處——collectors `scripts/compute_waste_inferred_segments.py`、analytics `grid_accessibility.py` 預設值、`yunlin_poc.py` 2 處——待標停用或改 Valhalla；mini nginx.conf 回滾設定在停 Zeabur 時連同 Dockerfile／entrypoint.sh／deployContract 測試整批退役）；(5) `HC_PING_URL` 死人開關、備份 age 加密；(6) 1Password 重跑 `op-import.py`；(7) 主站 Worker routes 寫進 wrangler.jsonc、觀察 Worker 請求量（Free 每日 10 萬）；(8) NEWS-1 改在新主機（Linode 東京 IP）驗自由時報 RSS，CelesTrak 已擋該 IP。正本 `.gis-agent-system/projects/2026-10-zeabur-migration/README.md` §0（該檔 11-08 仍寫 collector 未搬，待同步）。Owner: 使用者（停服務、金鑰）／主 agent（清網址）. **2026-11-08 交接：約 11-14** Zeabur 26 個已暫停服務觀察滿一週，經使用者同意後刪除（變數備份在 1Password vault「Zeabur 已停服務備份」）；HiCloud VM 與 collector 的小遺留拆到 ZB-2、ZB-3。 **健檢 2026-11-08**：列內『README 仍寫 collector 未搬』『PR #24 待合併』兩句已過時；建議拆成 ZB-1a 刪服務(~11-14)/1b 寫死網址/1c 監控；證據：zeabur README 11-08 已更新 collector 已搬；flight-arc-graph #24 已 MERGED 11-08。 **2026-11-08 健檢拆分**：DNS 改 Worker custom domain 拆成 ZB-4（~11-14），停止續約拆成 ZB-5（12/1），殘留設定根治拆成 ZB-6。 **2026-11-09 晚**：剩兩個回滾專案約 **11-14** 刪，須使用者同意後才動；**12/1** 前使用者取消 Zeabur 續約見 ZB-5。<br>**2026-11-09 封存項併入**（原檔 [news](../../docs/archive/2026-11-09/features/news/backlog.md)）：NEWS-1 自由時報 RSS 是否仍被雲端 IP 403 **2026-11-13**：使用者回報已刪除最後兩個 Zeabur 專案（mini-tw-pulse、data-collectors-gomn）；主 agent 未另外查證。本列剩餘項若都完成即可關，接著 ZB-5 停約（12/1 前）。 **2026-11-23 過期查證**：`zeabur project list` 確認 Zeabur 帳號專案數 0；仍有一台專用主機 agent_test（見 ZB-5）。「repo 內無 zeabur.app 依賴」未重驗，故不關。 | Zeabur 專案無運行中服務、帳單停止；repo 內無 zeabur.app 依賴。 |
| SEC-6 | 底線:資安 | P2 | ready | 決定 data-collectors 服務的其他秘密要不要輪換（2026-10-17 資安稽核後續）。 | 〔站主 2026-11-30：先不動，期限取消〕 2026-10-17 使用者決定先不處理（也未開額外存取紀錄）。已處理：外洩的 API key 已換、相關漏洞已修。脈絡、影響範圍、甲／乙／丙選項與代價只記在私有 repo（本 repo 公開，不寫細節）：gis-platform `docs/research/2026-10-17-security-audit.md` §回家要處理 1。Trigger: 發現異常存取或資料異動、或要做其他金鑰維護時順便做（也與 Zeabur 搬遷一起評估）。2026-10-27 起另有一組 DB 直連憑證列為必換（只曾出現在本機對話紀錄，未進任何 repo），排在 Zeabur 搬遷時一起換。**2026-11-08：觸發成立**——collector 已搬完，Zeabur 搬遷收尾要一起換（範圍見 `.gis-agent-system/projects/2026-10-zeabur-migration/README.md` §0 第 4 項／§6；coral-private S3、valhalla R2 仍沿用舊值）。時機：新主機 collector 穩定後、停 Zeabur 服務前。Owner: 使用者. First action: 讀私有稽核報告該節，選甲／乙／丙。 **2026-11-08 交接：期限 12/3 前**（Zeabur 專用主機到期日）；coral-private 的 S3 金鑰與 valhalla 的 R2 金鑰仍是舊值，一併換（HANDOFF-20261108 §5）。 **健檢 2026-11-08**：有期限；與 G016 合併；證據：HANDOFF §5。 **2026-11-08 健檢擴大**：範圍改為 22 把換、9 項刪／撤銷，期限 12/3；Claude 前置 C1–C8（拿掉寫死連線字串、移除文件裡的舊金鑰、多 env 檔換值小腳本等）。計畫書：`.gis-agent-system/projects/2026-10-zeabur-migration/SEC-6-rotation-plan.md`（已放入 healthcheck-20261108/）。G016 可同批處理。 〔併入 G016：停用舊 AWS 金鑰要 AWS 管理員，可與 SEC-6 一起做〕 | 使用者選定選項並執行完畢，或明確結案。 |
| ZB-6 | 北極星:開發系統 | P3 | ready | Zeabur 殘留根治剩餘項。 | **2026-11-09 已完成**：collectors #186（`PULSE_ENV`、cross_layer_map 81 筆改 `pulse_host`、刪 zeabur.json，已部署 bf30522）、主機 compose `PRODUCTION`→`PULSE_ENV`（gis-agent-system #51）、mini #954（刪 Dockerfile、entrypoint.sh、docker-compose.yml，文件改 Worker）。**剩**：(1) `nginx.conf` 仍被 8 支測試當標頭／快取／路由規格驗（CSP 與 worker.js 逐條一致），測試改驗 worker.js 後刪 nginx.conf；(2) 根目錄 `.dockerignore`、`pull-deploy-assets.sh`、`refresh-climate.sh`、`refresh-gfw-hourly.*`、`install-jp-*-assets.py` 仍有測試或 `site_manifest.py` 引用；(3) 穩定一週後拿掉 collectors `config.py` 對 `ZEABUR`／`PRODUCTION` 的過渡相容。 | `rg -i zeabur` 只剩歷史文件與 archive。 |
| ZB-2 | 底線:備份 | P3 | ready | HiCloud VM 小遺留。 | Owner: 主 agent。(1) 刪 `/root/vm_backfill_20261108.py`（一次性補傳腳本）；(2) correctional 11/07 在 VM 與 S3 內容不同，**11/17** 會觸發滯留告警，屆時把 VM 版另存 `.vm.tar.gz`。First action：(1) 現在就可做。 **健檢 2026-11-08**：11/17 有日期。 **2026-11-09**：(1) 已完成（主 agent 回報）；只剩 (2) **11/17** `.vm.tar.gz`。 | 腳本已刪；11/17 告警處理完、S3 有 `.vm.tar.gz`。 |
| ZB-3 | 北極星:開發系統 | P3 | ready | collector 與登記檔小遺留。 | Owner: 主 agent。(1) `env_jp_wbgt` 季節判斷用月份，10/22–10/31 可能誤報——改成依上游實際發布期判斷或接受並註記；(2) analytics `cross_layer_map.yaml` 81 筆 `deployment: zeabur` 是沿用舊名，改成實際部署位置或中性名稱。First action：(2) 先查有哪些程式讀 `deployment` 欄，再決定改名範圍。 | WBGT 不再於非發布期誤報；`cross_layer_map.yaml` 無 `zeabur`（或改名有登記理由）。 |
| ZB-7 | 底線:花費 | P3 | blocked | uk-trip.itsmigu.com 的 DNS 仍指向 Zeabur（服務已刪，回 525）。 | 〔站主 2026-11-30：先不動〕 Blocked（owner decision）：刪記錄，或改指新站。 **2026-11-09**：要使用者在 Cloudflare 後台手動刪該 DNS 記錄（Owner：使用者）。 | DNS 記錄已刪或指向有效站。 |

## C. 資料保留、儲存與備份

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| ST-2 | 底線:備份 | P1 | in_progress | R2 獨有資料補回 S3，並在產生流程尾端持續上傳 S3（ADR-0026：S3 是所有資料的永久正本）。 | 只在 R2 的資料：warehouse packages 約 6 GB、pulse-staging `_detect` 約 1.09 GB、`sim/v1`（[健檢報告（2026-11-08）](../../../.gis-agent-system/projects/2026-10-zeabur-migration/healthcheck-20261108/) `architecture.md` 第 6 項）。補傳進行中。 | 各前綴 S3 有對應副本；產生腳本尾端有上傳 S3 步驟。 |
| ST-3 | 底線:花費 | P3 | ready | 日報「S3 136 GB、週增 +101%」的解讀與 `r2-mirror` 用途。 | 2026-11-16 唯讀調查：用量含舊版本；主要是 `warehouse-archive` 約 56.8 GiB、`r2-mirror` 約 8 GiB（**用途未查**）。舊版本 30 天後過期，預期約 12-10 回到約 95 GiB（PROJECTS「有期限的事」12-10 回看）。First action：查 `r2-mirror` 由誰寫入、是否和 ST-2 重複。 | `r2-mirror` 用途寫明並決定去留；12-10 用量回到預期或查明原因。 |
| R2-COST-1 | 底線:花費 | P2 | ready | R2 全帳號 70.1 GB（mini-tw-pulse 31.3 GB，以 `imagery/` 為主；pulse-warehouse 23.4 GB），超過週巡檢門檻 50 GB。來源：docs/audit/weekly/2026-W49.md（🟡4） | First action：站主看 Cloudflare R2 帳單，決定 `imagery/` 保留期限；倉庫舊版已由 warehouse-archive 清到只留目前版（TWL-18）。刪資料須站主拍板。 | imagery 保留期限有決定並套用，或站主確認維持。 |
| ASSET-2 | 北極星:效率 | P3 | ready | 扣掉國家包誤報（AUDIT-1）後約 69 個孤兒資產（1.1 GB）。來源：docs/audit/weekly/2026-W49.md（🟡10） | First action：用完整檔名逐一 grep 引用（含國家包與 lock），列刪除清單給站主；刪除須站主拍板。 〔併入 FB-121：刪無引用 buildings_3d_taiwan.pmtiles 約 194MB，與孤兒資產清單併成一次〕 | 清單經站主確認後刪除或標保留。 |
| WA-3 | 底線:期限 | P2 | ready | Give the large `live` time-series tables an explicit retention policy. | 2026-09-01 audit (mig 385/387/388) + gis-platform #113 (mig 412) registered the residual tables; as of 2026-10-05 `check_retention_coverage()` returns only `news_events` and `yt_live_history` ("archive/retention decision pending; deletion blocked"). Blocker: owner decision on archive verification + retention window for those two. `freeway_sections_current` is unregistered but not currently flagged. **2026-11-08 擴充（使用者同意「全做」，此部分不再 blocked）**：保留期限超過 6 個月或永久的表約 21 張、另有 22 張小表沒有期限；intel `global_event` 在 S3 沒有備份且有防刪 trigger。First action：先用 `export_table_to_s3.py` 全部匯出到 S3，再設期限；地震、颱風等事件史要先在 R2 留事件檔再縮短保留（否則回放消失）；重 DB 工作排 20:00 後；盤點報告已消失，需要清單時重跑唯讀盤點（摘要在 `.gis-agent-system/projects/2026-10-zeabur-migration/HANDOFF-20261108.md` §3）。Owner: 主 agent（匯出、migration 草稿）／使用者（套 migration 拍板）。 **健檢 2026-11-08**：主題群 C 的主項；證據：HANDOFF §3；mig 505–510 已套。 **2026-11-09 第 2 批完成**：gis-platform #228、#229、mig 540–543，ADR-0026 小表例外（gis-agent-system #57）。剩：`public_health_weekly` 二選一；launches 收集器要先改才能回補 5 年；intel 三表每月匯出（2027-03 前，另一 worker 進行中，見 WA-13）；shakemap 改 R2 事件檔；**11-10** 確認首次清理刪除量＋大表 vacuum；analytics `05_load_to_supabase.py`／`14_import_to_supabase.py` 仍寫入已刪的 drone／pollution 表要改；gis-platform `docs/data-safety-inventory.md` L170–173 動物 400→180 要改；`flood_hazard_zones`／`storm_drainage`／fire 兩表併入 WA-14。<br>**2026-11-09 封存項併入**（原檔 [road-congestion](../../docs/archive/2026-11-09/features/road-congestion/backlog.md)）：RC-4 每日 refresh 掃描量成長後分段 **2026-11-12 清理首跑驗證（原 ZB-V1 第 1 項、CHK-1110 第 4 項）**：mig 506／507／509 三支測試通過；13 支清理排程自 11-08 清晨起 5 晚、0 失敗。11 張表最舊資料都在期限內（多 1 天屬每日清理的正常落差）。`iot_wra_measurements` 還有約 307 萬列超過 30 天（集中在 09-01～10-13），每晚上限 200 萬列，預計 11-14 前後追平；另有約 540 列是站點回報的舊時間（2020 年起），同一個清理會刪。`check_retention_coverage()` 現在報 `intel.election_events`、`intel.election_event_updates` 未登記（選舉活動表；補登記要 migration，須使用者拍板，可與 OWD-4 選後轉檔一起做）。autovacuum 已處理 iot_wra（11-11 04:46，死列 12%），不需手動 vacuum；`analytics.marine_observation_hourly` 死列 11.5%、尚未觸發 autovacuum，先觀察。 **2026-11-30 週巡檢附註**：B2 有 57 張大表以字面比對找不到 cleanup，建議改對 `metadata.retention_policies` 複核（來源：docs/audit/weekly/2026-W49.md，🟡7）。 〔併入 WA-12：已併入 WA-3 的 climate/frames 保留政策〕 | `check_retention_coverage()` returns only intentional rows (owner-decided retention or keep-forever for news_events / yt_live_history). [proposal](../../docs/features/data-lifecycle-lean/retention-2026-09-01.md) |
| ADR-1 | 底線:備份 | P2 | ready | ADR-0026 補正。 | 補記 S3 DEEP_ARCHIVE lifecycle（`<collector>/archives/` 270 天、supabase-snapshots/realtime 180 天；取回需 12–48 小時＋費用）、R2 `pulse-staging` bucket、§5.1 owner-data 路徑（已改私有 S3＋coral-private）。在 `.gis-agent-system` 開 PR。 | ADR-0026 與實測 lifecycle 一致。 |
| CL-5 | 底線:備份 | P3 | conditional | Delete the 2026-09-29 cleanup backup folder once nothing in it is needed. | `GIS/_worktree-backups/2026-09-29/` (6.0 GB on 2026-10-05): deleted-branch SHA lists, removed-worktree data outputs, local-only branch bundles, diverged-repo and pulse-main-dirty copies, analysis-prod previous SHAs. (A newer `2026-10-04/` backup exists alongside; not covered by this row.) **健檢 2026-11-08**：_worktree-backups 現有 9 個日期資料夾，一起決定。 | Trigger: owner confirms nothing in it is needed (trigger 待定, owner: 使用者, flagged 2026-10-16). First action: list what still references it, then move the folder to ~/.Trash. |
| WA-8 | 底線:花費 | P3 | ready | Reassess the tracked files over 5MB. | 2026-10-05: 32 files / 363.5 MB; largest is `public/world/jp_religion_osm_20260930.pmtiles` (22.4 MB) — `forest_reserve.geojson` is no longer on the list. List in `REPO_HYGIENE.md` §4.3 — re-run `scripts/gen_repo_hygiene.py` to refresh. **2026-11-08 盤點**：git 裡有 385 個資料檔、1.13GB 在 S3 沒有副本；使用者同意定門檻（例：>5MB 一律走 S3 deploy-assets → R2，其餘維持）。mini `public/` 由 CI-4 不論大小全部移出；本列只剩 `public/` 以外與其他 repo 的檔。First action：重跑唯讀盤點分 repo 列出 >5MB 檔，提門檻案給使用者確認。 **健檢 2026-11-08**：mini public/ 部分已由 CI-4 完成；本列只剩 public/ 以外與其他 repo；證據：11-08 擴充。 | Each file is either moved to S3 + gitignored, or recorded as intentionally version-controlled. |
| VW-EXP-1 | 底線:期限 | P3 | conditional | vessel_watch_positions 11 月以後的資料再匯出 S3。 | Trigger：2027-05 前（180 天保留會開始刪 2026-11 的資料）。Owner: 主 agent。First action：2027-04 用 `export_table_to_s3.py` 匯出 2026-11-01 起的資料，比對列數。 | S3 有完整月檔且列數與 DB 一致。 |
| DB-1 | 底線:資料正確 | P3 | ready | 晚上 8 點後用唯讀 psql 補查各表大小與 `cron.job` 清單。 | 健檢時避開餐期沒查；補上後更新保留期限第 2 群（WA-3）與 DIO 系列的基準。SQL 一律 LIMIT／有界聚合。 | 表大小與 cron 清單存檔並連到 WA-3。 |
| WA-11 | 底線:花費 | P2 | ready | Remove the 31 duplicated objects sitting in both `deploy-assets/` root and their category sub-prefix. | The "no AWS credentials" premise is outdated: S3 `migu-gis-data-collector` was fully enumerated 2026-10-06 with the `S3_*` keys in data-collectors/.env (the local aws profiles are iCHEF company accounts — do not use). Re-run `collect_storage` with those keys to refresh the duplicate list (~365.6 MB, e.g. `ftw_fields_2025.pmtiles` in root and `agriculture/`), then confirm each is unreferenced by deploy scripts / nginx. **健檢 2026-11-08**：CI-4 已完成（v2.31.3）整理過 S3 正本；需重查 31 個重複物件是否還在。 | Every duplicate is confirmed unreferenced by any deploy script or nginx location before deletion; `collect_storage` reports 0 duplicate groups. |
| WA-13 | 底線:備份 | P2 | in_progress | intel 三表（含 `global_event`）每月匯出 S3，2027-03 前要有排程。 | 另一個 worker 2026-11-09 進行中；細節以該 PR 為準。 | 每月自動匯出到 S3、筆數核對通過。 |
| WA-14 | 北極星:效率 | P2 | ready | 靜態表搬遷乙組（約 2.4 GB）：`stat_values`、`land_subsidence`、H3 人口、`fire.incidents`、`water_quality`、`flood_hazard_zones`、`storm_drainage`、fire 兩表。 | 依 ADR-0026「不會變的不進 Supabase」：盤點讀者 → 換載體（PMTiles／R2）→ 改前端 → 匯出 S3 → 刪表。後幾張 mini-taiwan-info 也在讀，要一起改。**動前端前先給使用者看方案。** | 各表讀者改讀新載體、S3 有完整匯出、表已刪。 |
| FB-032 | 底線:花費 | P2 | ready | 〔data-lifecycle-lean〕DL-3 GFW failed spool 重複儲存與中間產物瘦身 | 原檔：[data-lifecycle-lean](../../docs/archive/2026-11-09/features/data-lifecycle-lean/backlog.md)。依據：BACKLOG 無對應列（WA-3 是 live 表）；需先確認 GFW spool 仍存在（GFW 收集器部分停用） | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| BKP-1 | 底線:備份 | P2 | blocked | Supabase「還原到新專案」演練。 | 〔站主 2026-11-30：改期延到 2027-01（PROJECTS「有期限的事」已加列）〕 11-06 決定要做、11-08 健檢「未見完成紀錄」，之前不在任何清單。**會產生費用，要使用者在 Supabase 後台操作**（Restore to new project）。Blocker：owner decision（排時間）。之後 Claude 唯讀核對表數與抽樣筆數，用完刪掉新專案。 | 演練紀錄：花多久、還原到哪個時間點、哪些東西沒還原。 |
| BKP-2 | 底線:備份 | P3 | ready | pulse-host 依文件在新機器從零重建演練。 | runbook 在 `.gis-agent-system` `projects/2026-10-zeabur-migration/host/README.md` §3，未演練。用一台臨時 Linode 照文件跑到 compose 起得來（不接正式流量），記錄缺漏後刪機。 | 照文件可重建；缺的步驟補回 runbook。 |
| BKP-3 | 底線:備份 | P2 | ready | `auth.users` 納入 S3 備份。 | 健檢：`auth.users`（會員帳號）、intel、tourism schema 不在 S3 備份範圍。First action：確認 data-collectors `backup_manifest.yaml` 與 `tasks/backup_supabase.py` 的範圍，加 `auth.users`（注意個資：只進私有 bucket）。intel／tourism 一併判斷。 | 每日備份含 `auth.users`，並有一次還原抽查。 |
| SRCT-1 | 底線:花費 | P2 | ready | 偵測快照（R2 pulse-staging `_detect/snapshots/`）不可無限期保留：改成只長期保存「變更紀錄」（新增、消失、屬性變更，ADR-0024 §3），原檔只暫留到算完差異。 | 站主 2026-11-19 決定：「理論上不能讓他沒有期限，應該要能紀錄像是新增與消失的部分的資料就好了」。現況：每週偵測到內容變動就以 sha256 存一份上游原檔（單檔 ≤50MB、每份資料 ≤8 檔），沒有期限；`_detect` 11-08 約 1.09 GB（ST-2）。11-18 修好下載後成功率約 95%，累積會變快。First action：量 `snapshots/` 目前大小與每週增量；設計保留規則（建議：每個來源只留最新一版原檔供下次比對，差異紀錄永久存 R2＋S3），並和 ST-2 對齊（快照是中間檔，不必補進 S3 正本）。依賴步驟 4 試點與 D 變更紀錄；計畫 `.gis-agent-system/projects/2026-11-18-source-tracking-phase2/PLAN.md`。 | 快照有期限或清理規則且自動執行；新增／消失／屬性變更的差異紀錄長期保存並可查；`_detect` 用量不再無限成長。 |
| SRCT-2 | 底線:資料正確 | P2 | ready | 更新某份資料後，要在 VM 登記「已同步」，清單才不會一直列「需要更新」；目前沒有程式自動登記。 | 現況：手動在 VM `/opt/pulse-detect/app` 跑 `scripts/detect_baseline.py mark-synced <key> --note "…" --execute`（要載入 VM 環境檔，secret-guard 會擋 → 給站主一行 `! ssh`），避開週一 03:00–05:00。First action：步驟 4 試點 pipeline 發布成功後自動呼叫 mark-synced（pulse-data）。 | 試點資料發布後自動登記，清單不需人工就回到「已是最新」。 |
| SRCT-3 | 底線:期限 | P3 | conditional | `metadata.collector_run_daily`（gp mig 558）保留期：站主 2026-11-19 選 A＝每年匯出 S3、DB 只留約 400 天。 | not_before 2027-05-01（約 6–8MB/年，8–10 個月後超過 5MB 小表上限）；owner Claude；First action：寫匯出 S3＋清理排程（gis-platform migration＋collectors task），登記 retention_policies。 | 每年匯出到 S3 並可讀回；DB 只留約 400 天。 |
| SRCT-4 | 底線:資料正確 | P2 | ready | 收集器「沒有新資料」要能在更新清單看出來：補上游時間欄、清單不再把沒新資料的 collector 算「已是最新」。 | 已有第一批 5 支（weather、freeway_vd、water_reservoir、npa_traffic_accident_a1、wra_drought_alert，collectors #210）。約 80 張表時間欄是收集時間，要逐支補 upstream 時間；pulse-data `scripts/update_list.py` 小改：子狀態為「N 天沒新資料」時不列「已是最新」。部署後第一輪一律 ok_unknown 是預期。 | 停更的上游在週報顯示「N 天沒新資料」，不再算已是最新。 |
| COL-LIFE-1 | 底線:備份 | P2 | blocked | S3 到期規則缺口：`fire119`、`pbs_road_events` 已有每日歸檔但沒有 archive-deep 規則、AWS_INVENTORY 也沒登記；`cwa_marine_alerts`、`cdc_dengue_cluster`、`motcmpb_nav_notices` 3 條是 270 天（11-21 站主改 365 天之後才新增，`s3-lifecycle-add` 寫死 270）。 | Blocked：owner decision（寫 S3 設定須使用者拍板；LCSYNC-1 站主 11-22 說先不要，本列不動它）。First action：同意後補 `archive-deep-270d:fire119`／`pbs_road_events` 兩條規則（直接用 365 天）、把 3 條 270 改 365，並同步 AWS_INVENTORY；同時跑 fire119 `setup_cron.sh --no-monitor`（改 VM crontab）。證據：2026-11-23 唯讀列出 104 條規則，97 條 365 天、3 條 270 天（11-23 過期查證）。 | 5 個目錄都有 365 天 archive-deep 規則並登記。 |
| SRCT-5 | 底線:資料正確 | P2 | ready | 資料來源追蹤偵測快照成功率未達 90% 目標：2026-11-23 雲端 294 個快照 54 個失敗＝81.6%（11-15 為 41.7%，已大幅改善）；VM 16／16＝100%；需要更新 138 筆（落後 0～3 週）、待確認 85 筆。 | First action：把失敗的 54 筆分類（403／連不上等）後決定是否調整偵測方式；逐筆判斷 138 筆是否重跑（落後最多 3 週）。證據：`pulse-secret-run detect-pull`（唯讀）11-23 過期查證。 | 快照成功率 > 90%，需要更新清單逐筆有處置。 |

## D. 資安與 DB 權限

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| PII-2 | 底線:資安 | P1 | blocked | 刪除 R2／S3 上含個資的舊檔（PII-1 換成 `_v2` 後的舊 key）。 | Blocked on PII-1 發版並驗證。First action：列刪除清單（key、大小、sha、lock 狀態），先經主 agent 檢查，再刪。 **2026-11-16**：愛爾蘭 AED 舊檔刪除清單已備妥並經主 agent 檢查。順序：① #1055（已合 develop `cafd0bf4`，從 lock 移除舊列；尚未進 master）隨下一版進 master → ② 刪 S3 `deploy-assets/world/ie_defibrillators.pmtiles` → ③ 刪 R2 `site/world/ie_defibrillators.pmtiles`。順序理由：每日 03:40 同步會把 lock 內的檔補回 R2，05:17 asset-lock-audit 會對 lock 逐筆 HEAD。Blocker：本機無 R2 寫入金鑰、S3 個人 profile 刪除權限未測，需站主執行或授權。其他圖層舊檔清單待 #1044／#1048 上線後再列。 **2026-11-16 第三輪**：#1055 隨 v2.37.1 進 master；發版後才可刪愛爾蘭 AED 舊檔（S3＋R2，需站主執行或授權）。其餘 10 個舊檔（台灣 7 層、英愛 3 層換下的舊 key）的刪除清單尚未做，v2.37.1 驗收後再列。 **2026-11-16 v2.37.1 已發布**：#1055 已進 master；PII-1 已關閉（台灣 7＋英愛 3 層止血並目視），可開始刪舊檔（愛爾蘭 AED 先，需站主執行或授權），其餘 10 個舊檔清單待列。 〔併入 PII-4：實價登錄封存重做，站主已同意不急；覆寫前回報 key 清單〕 〔併入 PII-5：站主清空垃圾桶前須先看獨有檔比對，只刪 PII-5 列的資料夾〕 | 公開網域對舊 key 回 404（CDN 快取最多約 1 小時）、`_v2` 仍回 206、隔日同步與 asset-lock-audit 皆綠。 |
| D3 | 底線:資安 | P1 | blocked | Reduce anonymous PostgREST surface to the intended schemas. | First confirm no other gis-platform consumer relies on direct REST access to the schemas being removed (2026-10-05 still exposed reference, spatial, metadata, opendata, fire, maritime, rail, safety, demographics, intel; merged with former AR-41 on 2026-10-16). Include mini-taiwan-info, terrain-art, weather_change and tree-report in the consumer scan. **健檢 2026-11-08**：需掃 consumer；證據：10-05 仍曝露 10 schema。 | `public`/`graphql_public` only, regression checks for shared consumers, and reversible dashboard evidence. [Launch hardening](../../docs/launch/08_POST_LAUNCH_HARDENING.md) |
| SEC-7 | 底線:資安 | P2 | verifying | research-gateway 限流改用真實來源 IP、先驗 token 再扣額度（gis-platform #170）。 | 前提 mini #614（nginx real_ip）已隨 v2.9.0 上線。剩（2026-11-08 改寫：gateway 已於 11-06 搬到 pulse-host，經 Cloudflare Tunnel）：查清新主機上 gateway 前面的轉發來源（Tunnel／nginx）→ 在 pulse-host compose 設 `PULSE_RESEARCH_TRUSTED_PROXY_IPS` → 合併 gis-platform #170 並部署。舊的 Zeabur 轉發網段已不適用。 **健檢 2026-11-08**：文件寫「合併 #170」已過時；只剩 pulse-host 設 PULSE_RESEARCH_TRUSTED_PROXY_IPS 並驗證；證據：gp #170 已 MERGED 2026-10-17（b743e83）。 **2026-11-09**：pulse-host 已設定（主 agent 回報）；剩兩種網路來源實測（不同 IP 各自計額、無效 token 不扣額）。 | 不同來源 IP 各自計算額度；無效 token 不扣額度。 |
| SEC-4 | 底線:資安 | P3 | ready | `get_rain_basin_accumulated` 本身太慢（查 1 天約 13.6 s、7 天約 29 s），473 的 30 天上限擋不住。 | 目前無前端呼叫者。二選一：pre-aggregate／加索引優化，或確認無人使用後收回 anon／authenticated 權限。 | 1 天查詢 < 1 s，或 anon 已不能執行。 |
| SEC-5 | 底線:資安 | P3 | ready | 公開 RPC 在上限內仍可重複拖慢 DB（例：`get_waste_trails` 上限 180 分一次約 8 s，前端只用 60 分約 1 s）。 | 二選一：上限再收緊（垃圾車 180→120 分）或在上層加限流（PostgREST／Cloudflare）。稽核報告見 473 檔頭與 PR gis-platform #174。 **2026-11-09**：pgss 11-09 15:27 重置；**~11-12～14** 取乾淨慢查詢清單 → 先優化 >1s 的，再把 statement timeout 收到 10–15s；公車／船舶軌跡維持 60s 例外（軌跡另見 TRAIL-1）。 **2026-11-12 慢查詢清單（pgss 自 11-09 15:27 起約 78 小時，其間未再重置；被逾時取消的呼叫不會計入，數字是下限）**：anon／authenticated 最慢超過 1 秒的 RPC 共 12 支。平均超過 1 秒：`get_ship_trails` 2.16 s（最慢 7.5 s，21 次）、`get_youbike_h3_snapshots` 2.03 s（7.5 s，15 次）、`get_bus_trails` 1.59 s（5.7 s，34 次）、`get_internet_health_timeseries` 1.21 s（2.1 s，48 次）、`get_groundwater_latest` 1.21 s（1.7 s，7 次）。平均未滿 1 秒但最慢超過：`get_road_events_day`（0.96／6.2 s）、`get_bus_intercity_trails`（0.75／4.6 s）、`get_rain_gauge_day`（0.94／1.5 s，97 次）、`typhoon_agency_forecasts` 直接查表（1.8 s）、`fire_list_incidents`（1.5 s）、`satellite_classified` 直接查表（1.4 s，105 次）、`get_flight_trails`（1.3 s）。`get_waste_trails` 這段期間沒有超過 1 秒的紀錄。現行逾時：anon 3 s、authenticated 8 s；函式自帶上限（`pg_proc.proconfig`）：`get_ship_trails`、`get_bus_trails`、`get_bus_intercity_trails`、`get_youbike_h3_snapshots` 60 s，`get_road_events_day`、`get_waste_trails` 30 s。**排程類（postgres 角色，不在 SEC-5 範圍，供 TRAIL-1／SBE-5 參考）**：每 30 分的 `refresh_ship_trails_daily_incremental` 平均 4.45 s（最慢 57.8 s）、`refresh_road_congestion_daily_incremental` 2.2 s、`refresh_waste_trails_daily` 3.4 s、`refresh_bus_trails_daily_incremental` 3.3 s、`refresh_satellite_maneuvers_incremental` 3.2 s（最慢 37.7 s）；每日全量 `refresh_bus_trails_daily` 62 s、`refresh_youbike_h3_daily` 30 s、`refresh_satellite_maneuvers_full` 21 s、`refresh_ship_trails_daily` 21 s；`health_snapshot` 每次 11.4 s（每天一次，符合 R4 的例外）。**下一步（改 migration 與逾時，須使用者拍板）**：軌跡三支併入 TRAIL-1；其餘先做 `get_youbike_h3_snapshots`、`get_internet_health_timeseries`、`get_groundwater_latest`、`get_road_events_day`；逾時收到 10–15 s 等上面優化後再做。 **2026-11-13 第一輪優化上線**（使用者 11-12 要求不改變呈現、有差異先討論；11-13 同意套用）：gis-platform #241（main `330b47c3`）mig 552 `get_groundwater_latest`（每口井沿索引取最新一筆；熱快取約 500 ms→53–88 ms）、mig 553 `get_youbike_h3_snapshots`（補最後一格改跳掃城市清單＋函式內 `enable_nestloop=off`；過去日期 r7 冷快取 737–912 ms→276 ms），07:33 套用正式 DB，兩支 `.test.psql` 通過；套用前後指紋比對：YouBike 4 組（11-09／11-11／11-12 r7、11-11 r8）列數、順序、格子內容完全相同，地下水 765 列相同。已知差異兩點（使用者已知）：YouBike 過去日期補算列的格子陣列元素順序不同、內容相同；地下水 24 小時前有兩筆等距讀數時取哪筆新舊版都未定義。回滾：gis-platform `scripts/rollback_552_*.sql`、`rollback_553_*.sql`。**沒改**：`get_internet_health_timeseries`（熱 100–160 ms，冷 1.3 s 是資料散頁）、`get_road_events_day`（熱 130 ms）。再快要新增表（網路健康窄表、路況逐日結果、地下水每站最新值），主 agent 建議先不做、等下一輪 pgss 再看；YouBike r8／r9 要改輸出形狀，不做。逾時收到 10–15 s 尚未做。 **2026-11-13 正式站複驗（v2.36.2，匿名瀏覽器）**：「YouBike 有車率」今天與 11-12 都畫得出來、拖時間軸格子會變、RPC 都回 200（瀏覽器端含下載：今天 621–761 ms、11-12 4.45 MB 956–1,292 ms）；「水井點位」765 口井、popup 正常，RPC 首次 1,335 ms、之後 361–523 ms。 **2026-11-23 過期查證**：未能查證（沒有安全的唯讀 DB 通道）。pgss 自 11-09 累計混了 mig 552／553 前後，建議放棄比對，改用 `/check-rpc` 對 `get_groundwater_latest`、`get_youbike_h3_snapshots` 各跑一次 EXPLAIN ANALYZE，判斷冷快取 < 300ms。 | 單次最大範圍查詢 < 3 s，或同 IP 頻率受限。 |
| GP-296 | 底線:授權 | P3 | blocked | mig 296 的 default privileges 讓 `reference` schema 新表自動授 SELECT 給 `cloud_agent_ro`，授權限定的物件（如 EA 污染名錄）每次都要另外收權。 | Blocked on 使用者決定是否改 default privileges。First action: 唯讀列 `reference` schema 現有表的 `cloud_agent_ro` 權限與 default ACL，列出改法與影響（會不會讓既有 MCP 查詢失效）給使用者選。 | 使用者選定：維持（每次收權寫進 onboarding 清單）或改 default（新 migration 並驗 MCP 倉庫查詢不壞）。 |
| SB-1 | 底線:花費 | P3 | ready | Supabase `migu` project 不用就移除。 | 刪除前先確認沒有 repo、collector 或排程連它（只查設定名稱）。Owner：使用者拍板刪除。 | project 已刪或記錄保留理由。 |
| OG-4 | 北極星:好用 | P2 | ready | 私人 Range API（coral-private sidecar：jpWater、土壤液化、BSS、橋梁韌性、公車擁擠、allenCoralAtlas）改讀 `profiles.tier`，不再寫死 `OWNER_ID`。 | Trigger 已成立（2026-11-06 主站搬離 Zeabur，`/api` 經 Tunnel 到 pulse-host 的 sidecar）。現況：後台把這些層改成非 owner 只會解開介面、資料仍拿不到。Owner: 主 agent。First action: 搬遷方案定案後，在新 sidecar 以 Supabase JWT 查 tier，與 `public.gated_layers.required_tier` 對照。 **健檢 2026-11-08**：與 OWD-4 同一個 sidecar，排一起。 | 後台改 tier 後，對應帳號能讀到資料；未登入仍 401。 |
| JP-1 | 底線:資安 | P2 | ready | Verify the Japan religion view hardening through the real PostgREST write path. | Migration 374 readback proves SELECT-only grants, `security_invoker=true` and anon reads; perform bounded anon/authenticated REST write attempts without modifying valid rows. **健檢 2026-11-08**：一次唯讀驗證即可關；證據：mig 374。 | Reads remain 200 and INSERT/UPDATE/DELETE attempts are rejected by PostgREST; evidence records status/error without logging secrets. |
| SEC-9 | 底線:資安 | P3 | verifying | 確認 2026-10-17 資安 migration 沒有擋到正常功能。 | (1) `log_session_events` 90 天清理 cron（mig 472）首次執行在 2026-10-18 06:50 台北，查 `cron.job_run_details` 成功、刪約 9,600 筆；(2) tree-report 照片上傳（mig 470 限 5 MB、jpeg／png／webp）實際傳一張；(3) `ship_last_seen` 改 full_table 後，03:30 台北的備份有產出。 **健檢 2026-11-08**：一次唯讀查詢可關；證據：3 項待查。 | 三項都確認正常。正本：gis-platform `docs/research/2026-10-17-security-audit.md`。 |
| SEC-11 | 底線:資安 | P2 | ready | `iot_wra_daily`、`iot_wra_latest` 兩表沒開 RLS（2026-11-09 第一批權限整理時發現）。 | First action：確認讀者（前端 RPC／MCP）後，出 gis-platform migration 開 RLS 並只留需要的讀取政策；套用須使用者拍板。 | 兩表 RLS 已開、既有讀者仍可讀。 |
| SEC-14 | 底線:資安 | P1 | blocked | 私有 repo 有一處寫死的資料庫憑證，待站主輪換；細節見站主本機掃描報告。來源：docs/audit/weekly/2026-W49.md（R3） | 〔2026-11-30 站主決定：先記著、之後再換；程式端已改成缺連線設定就報錯，不再內建預設值〕Blocked：等站主排時間輪換（可與 SEC-6／SEC-13 一起換）；要同步更新的位置見站主本機掃描報告。 | 憑證已輪換或站主決定不換；程式不再寫死憑證。 |
| HERMES-2 | 待討論 | P3 | blocked | Hermes 已退役（HERMES-1），`gis_monitor_hermes` 角色要不要 drop。 | Blocked（owner decision）：權限已於 mig 536 收回（回滾在 gis-platform `scripts/rollback_536...` 第 3 段）；角色本身保留或 drop 待使用者決定。collectors `operations.md` L26／L82「待確認」改「已退役」。 | 使用者決定後角色已 drop 或記錄保留理由。 |
| FB-139 | 底線:資安 | P2 | ready | 〔urban-zoning〕UZ-2 新北官方站 TLS 憑證，排程不再用 --insecure | 原檔：[urban-zoning](../../docs/archive/2026-11-09/features/urban-zoning/backlog.md)。依據：未見紀錄 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-170 | 底線:授權 | P2 | ready | 〔agent-research-workbench〕Google geocoder quota／成本 ledger／circuit breaker 與條款 review（P0-D、地址 fallback 共 4 項） | 原檔：[agent-research-workbench](../../docs/archive/2026-11-09/features/agent-research-workbench/backlog.md)。依據：MCP 規則仍要求逐次 externalConsent，條款 review 未見紀錄 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-181 | 底線:資安 | P2 | ready | 〔cctv-finetune-roadmap-2026-09-29〕不模糊影像訓練完成後刪除（使用者決定） | 原檔：[cctv-finetune-roadmap-2026-09-29](../../docs/research/cctv-finetune-roadmap-2026-09-29.md)。依據：訓練未完成，原始影像仍在 ~/cctv-collector 與 ~/Backups；需在封存或訓練後執行；若決定封存，也要處理這批影像 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |

## E. collector 與資料健康

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| SBE-6 | 北極星:效率 | P3 | verifying | 還有兩支寫入沒用固定形狀 SQL（R5）。 | 2026-11-12 pgss：查詢文字超過 100 KB 的只剩 8 筆，都是 `analytics.food_price_index_daily`（最大 347 KB）與 `intel.election_events`（約 165 KB）的多列 INSERT；兩者呼叫次數很少，總文字量仍只有 5 MB。First action：找出寫這兩張表的腳本（菜價指數、選舉活動每日匯入），改成 `unnest`／`json_populate_recordset`。 **2026-11-13 已改、尚未生效**：`analytics.food_price_index_daily`（與同一支程式寫的 `live.food_price_daily`）、`intel.election_*` 六張表的匯入改成固定形狀 SQL（單一 JSON 參數）；gis-platform #242（main `ab388bad`）、analytics #372（master `3485da17`）。本機臨時 PG 新舊寫法逐列相同；未連正式 DB 測。兩支都從本機主 checkout 執行，主 checkout pull 後才會用到新寫法（誰去 pull 等使用者決定）。下一步：pull 後隔天看菜價指數 06:00 排程 log 與選舉活動每日更新試跑，再回看 pgss（PROJECTS「有期限的事」）。 **2026-11-16**：gis-platform 與 analytics 兩個主 checkout 已 pull（使用者同意），等 11-17 首輪確認。 **2026-11-23 過期查證**：菜價指數 11-16～11-23 每天 06:00 排程都成功（用新寫法入庫，四個指數共 14,382 列、最新日期正確）；選舉活動每日更新試跑找不到本機排程日誌、pgss 查詢文字 >100 KB 需 postgres 身分，兩項未查。下一步：postgres 身分跑唯讀查詢（`BEGIN READ ONLY`，查 `pg_stat_statements` 中 `length(query) > 100000`，LIMIT 10），乾淨即關閉。 | pgss 沒有超過 100 KB 的查詢文字。 |
| COL-ZERO-2 | 底線:資料正確 | P3 | ready | collectors #204 沒做完的心跳與錯誤狀態。 | 2026-11-16 從 #204 留下：(1)「寫了幾筆但同時帶錯誤」的輪次仍顯示成功；(2) `vd`、`parking_ref`、`ship_tdx`、`waste_match`、`global_climate_bake` 五支沒開心跳（有吞例外的路徑，要逐支改）；(3) base 的錯誤字串仍取 500 字（脫敏後再截短的長度待定）。First action：(2) 逐支讀吞例外的路徑，分出「抓失敗」與「上游沒資料」。 | 三項各有 PR 或註明不改的理由。 |
| COL-TYPHOON-1 | 底線:資料正確 | P3 | ready | 三支颱風收集器的歸檔落後檢查：#204 改成閒置時不檢查，但颱風期間也不會檢查。 | 2026-11-16 登記。First action：reconcile 改成「有颱風（收集器有原始檔）時才檢查歸檔落後」。 | 有颱風時歸檔落後會告警，沒颱風時不誤報。 |
| COL-PLA-1 | 底線:資料正確 | P3 | ready | 對帳的 `pla_tracks_vectorize` 長期紅燈是時間差誤報。 | 2026-11-16 唯讀調查發現（對帳四個長期紅燈之一，其他三個已有 GFW-1、DIO-6、ZB-3）。First action：查向量化排程與對帳檢查的時間基準，改成依實際產出時間判斷。 | 平常日對帳不再為 `pla_tracks_vectorize` 報紅燈。 |
| COL-PWR-WRA-1 | 底線:資料正確 | P1 | in_progress | 台電 3 支（`power_taipower`、`nuclear_radiation`、`lightning_events`）與水利署 5 支（`river_water_level`、`groundwater_level`、`water_reservoir`、`water_reservoir_daily_ops`、`wra_drought_alert`）收集器自 2026-11-27 起連續失敗：台電 `service.taipower.com.tw` 讀取逾時；水利署回應不是 JSON（巡檢端打 fhy.wra.gov.tw 得 403）；對應 `live.*` 表停寫（gis-agent-system `reports/system-patrol/2026-11-29.md`；週巡檢 R1 同一件，來源：docs/audit/weekly/2026-W49.md；2026-11-30 登記）。 | 〔2026-11-30 完成搬遷：pulse-host 實測水利署回 F5「Request Rejected」、台電逾時 → 都是擋境外 IP。data-collectors #235（台電，86177e6）、#236（水利署，8f3a273）合併；HiCloud VM 裝 /opt/taipower、/opt/wra，手動各跑一次全成功、cron 已裝；pulse-host 8 個開關設 false、同版本 5590fac 重建 healthy。剩：24 小時後確認 live.* 表與 VM 健康報告無紅燈再關單〕〔先前本機（台灣 IP）實測：台電 3 個端點都 200、JSON／CSV 正常 → pulse-host 逾時應是擋境外 IP，根本解是搬 HiCloud VM。水利署 opendata.wra.gov.tw：主 agent 10:2x 第一次測拿到 F5 挑戰頁（TSPD／bobcmn），但 worker 11:00 前後兩輪 5 個端點全 200 JSON、收集器 collect() 本機實跑成功，重現不出來 → 比較像只擋特定 IP（pulse-host 機房）或時有時無。替代來源都不划算（data.gov.tw 指回同一主機；iot.wra 沒水庫與燈號、站號對不上；fhy 要金鑰）。決定性證據：在 pulse-host 上 curl 同一網址看有沒有 TSPD；若是擋 IP → 5 支程式不改、照台電搬 VM。台電 VM 版已開 data-collectors PR #235（未部署）〕Blocked：站主決定方向。First action：在 pulse-host 對兩個來源各打一次看狀態碼與回應內容，判斷是擋境外 IP、WAF 或改版；擋境外 IP 就評估搬 HiCloud VM。 | 8 支收集器恢復成功、對應 `live.*` 表不再 DEAD，或已改走 VM 並連續 24 小時成功。 |
| COL-MICRO-1 | 底線:資料正確 | P1 | in_progress | 空品微型感測器 `live.micro_sensor_readings` 觀測時間停在 2026-09-01：11-09～11-29 的 21 個日期分割每個約 28 MB（collector 每天仍在寫），但每個分割的 `max(observed_at)` 都是 2026-09-01 16:08 UTC；正式站 `aqiMicroSensors` 可能把約 3 個月前的讀值當即時顯示。來源：docs/audit/weekly/2026-W49.md（R2） | 〔2026-11-30〕根因：上游 LASS 09-01 16:08 UTC 起所有裝置無新資料（單裝置 history 亦 0 筆），原因不明、無來源可回補。已做：data-collectors #238 上游凍結守門（部署 059308f）、#239 臺中市微型感測 collector（data.gov.tw 152428，部署 1848907，約 1,155 點／10 分）；gis-platform mig 573 已套（RPC 只回 1 小時內觀測，10.9 ms；新增 get_micro_sensor_sources）；mini #1288（改名「微型感測器」、停更提示、台灣時間）已合 develop。剩：隨下次發版上線；analytics 資料目錄登記臺中來源；每週看 LASS／民生物聯網是否恢復（見 PROJECTS）。 | 原因查明；新資料 observed_at 會前進，或圖層明標資料時間、不再當即時顯示。 |
| COL-REDACT-1 | 底線:資安 | P2 | ready | 約 12 支收集器把沒脫敏的例外原文存進結果 JSON，並隨結果歸檔到 S3；requests 的例外訊息可能含帶金鑰的網址。 | 2026-11-13 collectors #203 已修 8 支：wic_sewer、wic_evacuate、wic_pumb、tpml_seat、uswg_realtime、earthquake、pla_activity_daily、precipitation_raster。**還沒修**：youbike、bus、parking、waste_positions 的 `by_city[].error`；parking_offstreet、road_congestion 的 `by_variant[].error`；iot_wra 的 `per_type[].error`；precipitation_raster 的 `errors`；vd、parking_ref、cdc_public_health_weekly、climate_bake、global_events。另外 `vm_buffer.py` 有兩行 warning（不是資料不合法的補寫失敗、連線重試）會把完整例外印進 HiCloud VM 的 collect.log。First action：上述欄位與 log 一律先過 `utils.redact.redact_secrets`；再評估要不要掃既有 S3 歸檔（既有歸檔裡是否真的有金鑰未查證）。部署要使用者同意。 | 結果 JSON 與 VM log 裡的例外文字都經過脫敏；既有 S3 歸檔查過並處理或註明不處理的理由。 |
| RET-CS-1 | 底線:期限 | P3 | ready | `metadata.collector_status` 沒登記 `metadata.retention_policies`，`check_retention_coverage()` 仍報這 1 筆（ELEC-RET-1 套 gis-platform mig 571 後只剩它，2026-11-29）。 | First action：確認 collector_status 是每支一列的狀態表還是會累積，決定 `kind=na` 或保留天數，寫 gis-platform migration；套用須使用者拍板。 | `check_retention_coverage()` 回 0 筆。 |
| DS-01 | 底線:資料正確 | P1 | blocked | Stop losing 29/30 lightning snapshots now that the upstream has recovered. | 〔站主 2026-11-30：改期到 2026-12-08 再評估（PROJECTS「有期限的事」已加列）〕 Taipower source is delivering again (2026-10-05: 18–38 distinct collection runs/day since 10/01, latest strike 10/05 12:57 UTC), but run cadence still matches the 30-minute throttle; blocked on owner approval to reset `LIGHTNING_EVENTS_INTERVAL=1`（2026-11-08：collector 已搬到 pulse-host，改的是新主機的 collector env，不再是 Zeabur 變數）. **健檢 2026-11-08**：只差改 env 拍板；證據：10-05 證據；collector 已在 pulse-host。 | Consecutive one-minute source snapshots are collected; no recovery is inferred from HTTP 200 alone. [Outage pitfall](../pitfalls/2026-08-07-silent-upstream-outage.md) |
| BL-25 | 底線:資料正確 | P1 | blocked | Repair transport feeds that appear healthy in metadata but fail in runtime data. | 2026-10-05 collector-health investigation (collectors #126): the H3 limit defect is gone (`get_h3_demographics_yearly` has no 20000 cap; but year 113 has 0 res8 cells, so no res8 coverage can be claimed). Still open: (1) YouBike `public.mv_youbike_h3_dates` stops at 2026-04-09 while `live.youbike_h3_daily` reaches 10-05 — the MV has no refresh job; (2) flight 09-26 summary still reports 52,536 records while raw trails for that day = 0 (cleanup deletes raw only); (3) waste raw trails on 10-05 New Taipei 52 / Tainan 87 / Kaohsiung 105 but matched = 0 in all three (matching worker disabled, defaults to Kaohsiung only). Fixes touch gis-platform materialization/retention or collector config — owner approval needed. **健檢 2026-11-08**：拆三小項較好推；10-05 後未重驗；證據：collectors #126 調查 10-05。 | Each affected RPC is checked with recent rows and Pulse behavior. data-collectors `docs/investigations/2026-10-05-collector-health.md` §BL-25 (+ `transport-evidence.md`) |
| G013 | 底線:資料正確 | P2 | waiting_external | Restore the corrected KHH collector on its VM runtime. | (P1→P2 2026-10-16: waiting on an external VM；與 Zeabur 搬遷無關，目標仍是 HiCloud VM，待使用者部署。) Copy the already-pushed collector (data-collectors `a2f158a` adds KHH1/KHH5) to the HiCloud VM according to its runbook. 2026-10-05: newest 20k rows of `live.border_airport_snapshot` contain TPE/TSA/RMQ only, no KHH. **健檢 2026-11-08**：VM 現由主 agent 操作中（ZB-2），不再是 external；可直接做；證據：collectors a2f158a 已 push；10-05 無 KHH 列。 | VM cron runs the corrected collector and fresh KHH rows are observed. `data-collectors/external/immigration_apis_airport_vm/README.md` |
| PR-1 | 底線:期限 | P2 | blocked | Stop the inmate card from silently shrinking to empty while upstream stays dead. | Blocked on 拍板 / migration authorization (owner). Apply the prepared RPC-window-anchor migration (`max(observed_date)` instead of `now()`); written but **not applied** — needs 拍板. File deliberately unnumbered (`prison_population_window_anchor.PENDING.sql`); take a number on the day it is applied. 2026-10-05: `live.prison_population_daily` still ends at 2026-05-15 while the collector keeps polling, so the 365-day window empties around 2027-05-15. **健檢 2026-11-08**：約 2027-05-15 卡片會變空；上游停更、collector 已停，可考慮直接退卡；證據：PENDING.sql 未套；上游 05-15 停更；collector 已暫停(265864d)。 | Card still renders its trend after the window would have passed the last data point. [SQL](../../docs/archive/2026-10-16/proposal/monitor-tweaks-2026-08-21/prison_population_window_anchor.PENDING.sql) |
| DS-04 | 底線:資料正確 | P2 | ready | Restore county-level lightning summaries. | Check whether the county polygon tables the refresh function looks for exist in production; if missing, provide them, if present, fix the refresh function's county join. Polygons per migration 201: `public.taiwan_counties_simplified`/`taiwan_counties`/`county_boundary`. Then rerun the summary path. 2026-10-05: last 10 days still only `county=NULL` rows (one per source). **健檢 2026-11-08**：mig 505–510 後要重查；證據：10-05 只有 county=NULL。 | Summary has county rows rather than only `county=NULL`. |
| DIO-6 | 底線:資料正確 | P2 | blocked | `drought_alert_current` has not been written since 2026-05-15 without alerting. | Root cause (2026-10-05): `collectors/wra_drought_alert.py:191-203` produces no records when there are zero or unchanged alerts, so `storage/supabase_writer.py:185-189` returns early and skips the heartbeat. The stale current rows (Hsinchu and Taichung, published 04-27) are never cleared. The 3x rule itself works (it should read STALE), but the DB alert `metadata.check_collector_freshness` only checks MAX(last_success_at) across all collectors, so other collectors mask it. The public page parser currently reads alerts=[] (05-26 notice). Blocker: owner decision on how to represent a legitimate empty snapshot, whether to clear the old current rows, and per-owner alerting. **2026-11-16 盤點**：前端也沒有任何圖層讀水情燈號表（見 COLGAP-5）。 | The collector records a run receipt for empty runs, stale current rows follow the decided policy, **and** a stalled owner raises its own alert. data-collectors `docs/investigations/2026-10-05-collector-health.md` §DIO-6 |
| HOST-1 | 底線:資料正確 | P2 | verifying | pulse-host 記憶體上限超賣：compose `mem_limit` 加總約 4,848 MiB，主機 4 GB＋swap。 | 先實測各容器實際用量（docker stats 數日峰值），再調整 `mem_limit` 或主機規格。 **2026-11-09 觀察中**：collector-mem 記峰值，**~11-16** 檢視後決定調整。 **2026-11-16 唯讀調查**：記錄的 peak 含檔案快取，上限 2,800 MB；扣掉快取後仍到 2.1–2.5 GB；開機以來沒有 OOM。16 支每小時收集器擠在整點後 5 分鐘內；嫌疑 `jma_raster`、`global_events`、`cems_stack_monitoring`。主機實體約 3.9 GB，各容器上限加總已超賣。建議先不調上限，等 collectors #204 的首輪錯開（COL-STAG-1）部署後再量。另：主機上的記憶體記錄腳本要加 anon／events 欄（改主機檔，需站主同意）。 **2026-11-23 過期查證**：整點記憶體每日最大值（含檔案快取）#204 前 11-12～15 為 2.0–2.5 GB，#204（11-16 10:50）後 11-17～23 為 1.8–2.2 GB，主機開機 17 天、dmesg OOM 0 次；建議維持不調 mem_limit，等站主決定是否關閉本列（Owner decision）。記憶體記錄腳本加 anon／events 欄要改主機檔，須站主同意。 | mem_limit 加總不超過實體記憶體＋合理 swap，或記錄接受理由。 |
| GFW-1 | 底線:資料正確 | P3 | ready | GFW 小時檔停更是刻意（授權），在圖例標示。 | S3 `deploy-assets/global-maritime/gfw-hourly/manifest.json` 停在 2026-08-25。比照 #918 舊版每日船舶的寫法，圖例三語寫明停更原因與日期。使用者 2026-11-08 決定不藏層。<br>**2026-11-09 封存項併入**（原檔 [global-maritime](../../docs/archive/2026-11-09/features/global-maritime/backlog.md)）：區域正式化 5 項（固定切片 queue、每日增量、去重預產、DB／RPC、GFW 授權審查）；全球規模 6 項（tile catalog、overview／detail、PMTiles、容量成本 gate、分階段）；每日 job 產 GFW current snapshot 並驗授權 | 圖例顯示停更日期與原因。 |
| with-conn-timeout | 北極星:效率 | P2 | ready | Bound custom SQL and long collector tasks. | Add transaction-local timeout coverage for `satellite_passes` and `waste_match`. | Long calls terminate predictably without affecting unrelated pooled requests. |
| TD-1 | 底線:資料正確 | P2 | verifying | **2026-11-08 使用者拍板乙：不回補**（原始資料在 S3 永久保存；4/02 已超過 180 天保留期，補了也會被清）。剩下唯一動作：唯讀確認 pulse-host 的 `RAIL_TIMETABLE_INTERVAL`（只看 key 與是否 1440）與 manifest `expected_interval`，確認後關。 Stop `rail_timetable` from silently dropping whole days of TRA schedules. | Code fix merged in collectors #126 (2026-10-05): `config.py:291` default interval 1440→240; `supabase_writer.py:885-906` fallback now keeps `system='tra_daily'` with `metadata.degraded`, and a degraded upsert does not overwrite a healthy same-day row. (2026-10-16 盤點：待確認 data-collectors config/Zeabur 是否仍 1440) Not yet verified: whether a Zeabur `RAIL_TIMETABLE_INTERVAL` override still pins 1440 (check the variable name only), and manifest `expected_interval` is still 1440. Backfill awaits approval: 2026-04-02 (919 trains, in DB as `system='tra'`) and 2026-06-26 (S3 `rail_timetable/archives/`); the other 4 missing days are unrecoverable. **健檢 2026-11-08**：前提過時：collector 已搬 pulse-host，改查新主機 env；回補仍待拍板；證據：collectors #126；文中提 Zeabur 變數。 | Seven consecutive days each have a `tra_daily` row and no new `system='tra'` orphan; after the two backfills, to-arrival delay is no longer NULL on those days. data-collectors `docs/investigations/2026-10-05-collector-health.md` §TD-1 |
| FP-1 | 底線:備份 | P2 | ready | **2026-11-08 使用者拍板乙：3 年歷史整理成一個檔放 S3，主機每天讀「歷史檔＋最新菜價」算 1095 天中位數**（燈號意義不變、不再靠 Mac；Supabase 照 180 天保留）。State 改 ready，約半天；完成後停掉 Mac 的 launchd `com.gis.foodprice_index`，AU-8 一併補文件。 Move the food-price **index** pipeline off the local Mac onto the same 24/7 footing as every other collector. | Blocked on history: the light thresholds use a rolling **1095-day median**, but `live.food_price_daily` holds only 71 days (2026-07-27~10-05, queried 2026-10-05); the 3.64M-row raw backfill was never loaded into Supabase. Either load the raw history first, or have the collector read local parquet (which defeats the decoupling). **健檢 2026-11-08**：新保留期 180 天 < 1095 天中位數需求 → 前提衝突，需重新決策；證據：10-05 只 71 天；mig 505 food_price_daily 180 天保留。 | Index lands daily without a human or a Mac being awake. **Interim (2026-08-21): option A** — launchd `com.gis.foodprice_index` runs `pipelines/food_prices/wholesale_prices/run_daily.sh` at 06:00 (index max trade_date 2026-10-03 on 2026-10-05). [food-price stale recovery](../../docs/archive/2026-10-16/proposal/monitor-tweaks-2026-08-21/food-price-stale-recovery.md) |
| FARE-1 | 待討論 | P3 | blocked | `air_tickets.fare_offers` 自 2026-09-08 停更（寫入端 Hermes 已退役），資料去留。 | Blocked（owner decision）：保留舊資料唯讀、匯出 S3 後 drop、或重啟寫入端。 | 使用者決定並執行。 |
| COL-POP-1 | 底線:資料正確 | P2 | ready | 在監人口（correctional）資料日期停在 05-15。 | 主 agent 2026-11-09 判定是收集器問題（不是上游停更）；First action：查收集器解析與上游最新檔日期。 | 資料日期追上上游最新發布。 |
| FB-029 | 底線:資料正確 | P2 | ready | 〔civic-facilities-layers〕CF-4 welfareCenters 仍是 2023-04 快照，上游更新時重跑 | 原檔：[civic-facilities-layers](../../docs/archive/2026-11-09/features/civic-facilities-layers/backlog.md)。依據：條件觸發；可交給 pulse-data 更新清單（ADR-0024）偵測 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-049 | 底線:資料正確 | P2 | ready | 〔er-hospital〕ER-2 確認 inform Y/N 旗標語意 | 原檔：[er-hospital](../../docs/archive/2026-11-09/features/er-hospital/backlog.md)。依據：未見決策紀錄 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-056 | 底線:資料正確 | P2 | ready | 〔global-climate〕TY-2 颱風 popup 強度多為「—」，需新增 JMA 強度來源 | 原檔：[global-climate](../../docs/archive/2026-11-09/features/global-climate/backlog.md)。依據：未見 collector PR | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-110 | 底線:資料正確 | P2 | ready | 〔noise-layers〕NOISE-4 上游 snapshot 更新時重建替換 | 原檔：[noise-layers](../../docs/archive/2026-11-09/features/noise-layers/backlog.md)。依據：條件觸發；可交給 pulse-data 更新清單偵測 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-113 | 底線:資料正確 | P2 | ready | 〔parking〕PK-2 補 phase-2 座標覆蓋（台北基隆場外、新北台中路邊） | 原檔：[parking](../../docs/archive/2026-11-09/features/parking/backlog.md)。依據：未見 PR | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-115 | 底線:資料正確 | P2 | ready | 〔parking〕PK-4 parking_ref 改月更排程 | 原檔：[parking](../../docs/archive/2026-11-09/features/parking/backlog.md)。依據：條件觸發 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-116 | 底線:資料正確 | P2 | ready | 〔pla-activity〕PA-1 共機航跡 588 天全量向量化（先抽驗 2025 前版型） | 原檔：[pla-activity](../../docs/archive/2026-11-09/features/pla-activity/backlog.md)。依據：BACKLOG 索引寫 PA-1 只在此；PLA-190 只補 10/01–11/08 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-117 | 底線:資料正確 | P2 | ready | 〔pla-activity〕PA-2 26 天待審形狀人工複核（不放寬門檻） | 原檔：[pla-activity](../../docs/archive/2026-11-09/features/pla-activity/backlog.md)。依據：PLA-190 另有 10 天待審，可合併成一個複核批 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-122 | 底線:資料正確 | P2 | ready | 〔property-value〕PV-3 實價新季度快照重跑並重檢色階 | 原檔：[property-value](../../docs/archive/2026-11-09/features/property-value/backlog.md)。依據：條件觸發（季度更新）；可交給 pulse-data 更新清單 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-143 | 底線:資料正確 | P2 | ready | 〔vessel-watch〕VW-2 人工審 46 艘規則認不出的船 | 原檔：[vessel-watch](../../docs/archive/2026-11-09/features/vessel-watch/backlog.md)。依據：未見紀錄；可與 VZ-8 待查 7 筆、VZ-10 合成一個人工審查批 〔併入 FB-148：vessel-watch needs_review 落地欄位與 999999999 路由邊界〕 〔併入 FB-150：無人載具 994161168 分類精修與 994161820 查證〕 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-149 | 底線:資料正確 | P2 | ready | 〔vessel-watch〕VZ-9 AIS 寫入端加 MMSI 格式閘門（A 格式＋B 測試碼黑名單） | 原檔：[vessel-watch](../../docs/archive/2026-11-09/features/vessel-watch/backlog.md)。依據：未見 migration | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-186 | 底線:資料正確 | P2 | ready | 〔waste-collection〕Phase 4.4／4.5 PBF 月更與 hwms 月更自動化 | 原檔：[waste-collection](../../docs/features/waste-collection/research/roadmap.md)。依據：handoff：靜態資料無自動排程（301 註明）；可交給 pulse-data 更新清單 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| NEWS-1 | 底線:資料正確 | P3 | ready | 自由時報 RSS 在新主機是否可抓（原 news feature backlog 的 NEWS-1，2026-11-09 封存時未搬成列，2026-11-10 補登）。 | 原題：確認自由時報 RSS 在 production 是否仍被 Zeabur cloud IP 403；collector 已搬 pulse-host（Linode 東京），改在 pulse-host 驗。原檔：[news](../../docs/archive/2026-11-09/features/news/backlog.md)。 | pulse-host 上抓得到（記錄 HTTP 狀態），或確認仍被擋並決定替代來源。 |
| COLGAP-1 | 底線:資料正確 | P2 | ready | 地震網格震度表 `live.earthquake_shakemap_grid` 是 0 列，但收集器心跳每 15 分都成功；地震重播的網格震度會是空的。 | 2026-11-16 盤點（[盤點 2026-11-16](../../docs/features/data-lifecycle-lean/collector-layer-gap-2026-11-16.md)）：max 時間 NULL、n_live_tup 0，前端 earthquakeReplay 有讀。原因未確認（保留期清掉、上游守門沒寫、或寫入例外被吞）。First action：看 collector log 與 S3 `earthquake_shakemap_grid/archives/` 最近幾包內容，對照保留期設定。 | 找到根因並修好，最近一次有感地震的網格震度在表內有資料、重播畫得出來；或確認上游真的沒有產品並在圖例標示。 |
| COLGAP-2 | 北極星:效率 | P3 | blocked | 收了但沒人讀的大表：要停收、降頻還是縮保留期。 | Blocked on owner decision。2026-11-16 盤點（[盤點 2026-11-16](../../docs/features/data-lifecycle-lean/collector-layer-gap-2026-11-16.md)）：`live.satellite_positions`／`satellite_current` 約 30 萬列／日，衛星圖層用 TLE 在前端自算、不讀；`live.freeway_vd_traffic` 約 47 萬列／日只餵監看面板壓力指數（另見雨勢／車流推估用途）；`tra_static` 每日一包只寫 S3、沒有程式讀。First action：列每項的 DB 寫入量與替代用途給使用者選。 | 每項有決定（保留並寫明用途／降頻／縮保留期／停收）並落實。 |
| METOBS-1 | 底線:資料正確 | P3 | ready | 英國 Met Office 觀測：已知站抓取的重試沒帶保留額度，單站最多用 3 次額度，可能擠掉同日其他站；上游全面 5xx 時整輪 raise、額度消耗約 3 倍。 | 來源：2026-11-22 collectors #219 審查（已合併、已部署 pulse-host `2fb26dcb`）。每日上限仍 fail-closed，不會超過 API 上限。First action：看一週 `collector_run_daily` 的 metoffice 列，有沒有站因額度被跳過；有才改 `collectors/metoffice_obs.py` 已知站路徑帶 `reserve`。 | 一週內沒有站因重試額度被擠掉，或已改成帶保留額度。 |
| CCTV-URL-1 | 底線:資料正確 | P3 | blocked | CCTV 串流網址修正的孤兒 commit `145b1d06`（未上線、未 push）保全在 mini 本機分支 `rescue/cctv-url-fix-145b1d06`。 | Blocked：owner decision（要不要補測試、開 PR 上線）。First action：先看該 commit 內容與現行 develop 是否仍適用，再決定開 PR 或丟棄。 | commit 已進 develop，或決定丟棄並刪分支。 |

## F. 站主資料、舊 RPC／舊路徑撤除

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| OWD-4 | 底線:授權 | P2 | ready | 站主資料第 3 批。 | 使用者已同意照同一套系統規則搬。Owner: 主 agent。First action：英格蘭 EA、愛爾蘭 Coillte（林道 1.7 萬條改 PMTiles）搬進 owner-data；water1944Taipei 搬進私人檔；選舉活動等 11/28 選後匯出最後一版再轉（trigger 2026-11-28）。最後更新 ADR-0026 與 analytics skill `pulse-layer-release/references/license-and-deploy.md` 的 sidecar 規則（站主限定靜態資料改走 owner-data，不再用 owner-only RPC）。 **健檢 2026-11-08**：含 11-28 選舉活動 trigger。 **2026-11-30**：選舉活動已轉私人檔：最終版 1,542 點上私人 bucket，網站改讀私人檔 mini #1277 已於 11-29 合 develop（`dbd93e8c`，未進 master）；發版後收尾步驟在 PROJECTS「有期限的事」mini #1277 列（重建 coral-private → 站主目視 → 撤 RPC → 補 S3 正本與 receipt）。EA、Coillte、water1944 尚未搬。 〔併入 HIST-5：water1944Taipei 後續，已標明併入 OWD-4〕 | 上述圖層非站主讀不到資料（401）、站主正常；ADR 與 skill 規則已更新；IECOI-1 同步驗收。 |
| WA-4 | 底線:資安 | P3 | blocked | Retire the orphan `public` RPCs. | Review done — gis-platform [#138](https://github.com/ianlkl11234s/gis-platform/pull/138) (merged 2026-10-05, `docs/audit/2026-10-05-orphan-rpc-review.md`): 87 candidates = DROP_SAFE 15 / INTERNAL 41 / KEEP_EXTERNAL 2 / UNSURE 29. **DROP_SAFE 15 awaiting owner approval** (draft `docs/audit/2026-10-05-orphan-rpc-drop-batch-1.PENDING.sql` + rollback). `pg_stat_statements` only covers ~4 days since the 10-01 reset; option: enable `track_functions='all'` for one cycle first. **健檢 2026-11-08**：可與 SR-1/SR-2 同批；證據：gp #138。 **2026-11-30 週巡檢附註**：孤兒 RPC 候選由 105 增到 136（來源：docs/audit/weekly/2026-W49.md，🟡6）。 | DROP_SAFE batch applied or deferred by owner decision; UNSURE 29 decided group by group. |
| AR-11e | 北極星:效率 | P1 | ready | Retire the CWA imagery DB fallback and legacy RPCs now that R2 CORS answers (also absorbs the stale imagery-backlog item IMG-cwa-r2-cors, closed 2026-10-16). | 2026-10-05 probe: `data.itsmigu.com` returns `access-control-allow-origin: *` on GET and OPTIONS (204). Next: production browser check (cloud/radar/timeline, zero legacy RPC calls), then redo open PR #428 on latest develop and ship migration 344 as a separately approved DB release. Keep the 14-day DB copy and collector dual-write. **健檢 2026-11-08**：與 CL-3 的 #428 重複；證據：PR #428 仍 draft（2026-10-03）。 | Production browser reads manifest/CDN imagery without CORS errors, frontend makes zero legacy RPC calls, and the RPC retirement ships as an independently verified DB release. [Imagery backlog](../../docs/archive/2026-11-09/features/imagery/backlog.md) |
| EM-30 | 北極星:效率 | P2 | ready | Remove rail-geometry fallback only after an observation window. | Gate passed (not_before 2026-11-01; 2026-11-08 the fallback in `src/embed/railReplayData.ts` is still present). Owner: 使用者 (approval to delete the old S3 object). First action: check fallback fetch counts, then remove code and old S3 object together with approval. **健檢 2026-11-08**：需刪舊 S3 物件拍板；證據：11-08 railReplayData.ts 仍有 fallback。 | Production has used the hashed asset through the window and no fallback fetch occurred. [Embeddable map backlog](../../docs/archive/2026-11-09/features/embeddable-map/backlog.md) |
| SR-1 | 北極星:效率 | P2 | blocked | 撤舊 static layer RPC（#918 改讀 CDN static-rpc 之後）。 | Trigger：發版後觀察 7 天，舊 static RPC 呼叫數不再增加。火災兩支因 AI chat 白名單保留。Owner: 使用者拍板／主 agent。First action：發版當天記下各 RPC 在 `pg_stat_statements` 的 calls 基準，7 天後比對；不再增加就取號套 gis-platform `migrations/retire_static_layer_rpcs.PENDING.sql`（有 `.PENDING.test.sql`）。 **健檢 2026-11-08**：~11-15 可判斷；證據：#918 隨 v2.29.0 11-08。 **2026-11-16**：期限 11-15 已過，這輪沒做（沒比對 calls 基準），改期 **~11-20**。 **2026-11-23 過期查證**：確認尚未做：gis-platform main 仍只有 `.PENDING.sql` 與 `.PENDING.test.sql`，沒有取號 migration；發版當天沒記 calls 基準，「不再增加」無從比對。改為現在記基準、11-30 再比對（須站主拍板後套 migration）。 | migration 已套、對應前端功能正常、火災兩支仍在。 |
| SR-2 | 北極星:效率 | P3 | ready | 撤 `public.data_catalog`。 | 已無讀者（#918 血緣改讀 metadata，需 mig 513）；唯一寫入者是 analytics 一次性匯入腳本。Owner: 主 agent（草稿）／使用者（套用拍板）。First action：全 repo 搜 `data_catalog` 讀寫點確認只剩該匯入腳本，另開 gis-platform migration（含 ROLLBACK）並把匯入腳本標停用。 | 表已撤、`rg data_catalog` 只剩歷史文件；衍生分析圖層的上游清單仍正常。 |

## G. 開發系統、CI 與告警

2026-11-08 健檢新增的開發系統與告警項目。來源：[健檢報告（2026-11-08）](../../../.gis-agent-system/projects/2026-10-zeabur-migration/healthcheck-20261108/) `dev-system.md`（自動化清單 A1–A15）、`telegram-alerts.md`。

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| ALERT-1 | 底線:資料正確 | P3 | ready | 告警分級剩餘項（主體 2026-11-09 已完成，見已關閉）。 | Claude 待做：(1) aisstream 常駐 worker 接新告警；(2) HiCloud VM 下次部署要帶 `utils/alerting.py`（VM 5 支收集器換固定形狀寫入時一起，見 SBE-1）。 **2026-11-12**：SBE-1 關閉後，(2) 仍在本列（moa VM 的 `utils/alerting.py`、`utils/redact.py` 等下次 `deploy.sh`）。 | 平常日 1–3 則；aisstream 與 VM 都走同一套「太久沒新資料」判斷。 |
| DEV-4 | 北極星:開發系統 | P2 | in_progress | 開場瘦身（自動化 A15）。 | Zeabur 刪除後停用 zeabur plugin；刪 `~/.claude-migu/skills` 的 docx／pdf／pptx／xlsx 手動副本；ctx-handoff 已有 PROJECTS／BACKLOG 正本的段落改成指標。 **2026-11-10 第一輪完成**：開場注入約 52.9K→31.3K 字（模擬值）；ctx-handoff 加注入上限、MEMORY.md 重整、GIS 根 `AGENTS.md` 與 `CLAUDE.md` 拆成兩個實體檔（之後各自維護）。進行中：GIS 專案排除公司全域 CLAUDE.md、停用 document-skills plugin。待做：Zeabur plugin 等使用者刪完 Zeabur 專案後停用。 | 開場注入量下降並記錄前後數字。 |
| AUDIT-2 | 北極星:開發系統 | P3 | ready | 週巡檢探針與 storage 收集器的三個毛病：`probe_production.sh` 樣本是舊資產且 `cf-cache-status` 讀不到；S3 listing 逾時、rclone 403；A1 逾時表的查詢沒有上界。來源：docs/audit/weekly/2026-W49.md（🟡2、3、9） | First action：樣本換現行 lock 資產、修 header 讀取；S3／R2 列舉改分頁或有界；A1 改有界查詢。 | 下次週巡檢這三項不再出現逾時或誤報。 |
| AUDIT-3 | 北極星:開發系統 | P3 | ready | 週巡檢 F2 讀本機 analytics 舊 clone（本機落後 394、髒檔 133），結果不可靠。來源：docs/audit/weekly/2026-W49.md（🟡8） | First action：F2 改讀 pulse-data 來源偵測結果或 origin 版 catalog。 | F2 不再依賴本機 clone 狀態。 |
| FLOW-1 | 北極星:開發系統 | P2 | blocked | 2026-11-30 大掃除提出的流程改進待站主看內容：P1 收集器斷更告警（站主 11-30 確認 Telegram 有收到 → 要補「通知變成行動」，並讓巡檢看觀測時間而非只看寫入時間，COL-MICRO-1 就是漏在這裡）；P2 全域規則「不允許每天要人手動跑」；P3 SessionStart 自動 ff 乾淨主 checkout；P4 wt-triage 唯讀腳本；P5 wrap-up 查證記憶裡的「待發版／#NNNN」；P7 草稿 PR 每月清單併進 repo-sweep；11-27 三組提案只做建議範圍；secret-guard 補擋「另寫設定讓程式自己讀 env」的繞法（11-30 worker 截圖時發生，未讀值）。細節：.gis-agent-system/projects/2026-11-30-overnight-cleanup/REPORT.md 第四節＋FOLLOWUP.md | Blocked on owner decision：每項先給站主看 diff 摘要再套用（改 hook、全域 CLAUDE.md、skill 屬紅線） | 站主逐項拍板，採用的已套用並驗證 hook 有載入 |
| MCP-3 | 北極星:開發系統 | P3 | ready | 文件寫明倉庫組裝固定用 `/opt/homebrew/bin/python3.14`＋duckdb 1.5.3。 | 本機 `python3` 的 duckdb 2.0 與倉庫檔格式不相容；寫進 pulse-data 組裝說明與 runbook。 | 組裝文件有版本說明。 |
| FB-167 | 北極星:開發系統 | P3 | ready | 〔welfare-layers〕WF-11 upstreamRegistry 跨 repo 檢查在 worktree／CI 下 skip | 原檔：[welfare-layers](../../docs/archive/2026-11-09/features/welfare-layers/backlog.md)。依據：upstreamRegistry.test.ts 仍用相對路徑 ../../../../taipei-gis-analytics，找不到就印 skipping | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| DEV-10 | 北極星:開發系統 | P2 | ready | 收尾寫錯上線狀態：`where-is` 腳本（健檢自動化 A9；健檢記 9 次）。 | 健檢 A9：`scripts/release/where-is.sh <sha>` 回答「在 develop／master 嗎、哪個 tag、正式站 main-*.js 版號」，wrap-up skill 引用。 （2026-11-30 待確認：`pulse-facts sha <sha>`＋`pulse-facts prod` 已能回答「在 develop／master、哪個 tag、正式站版號」，個人全域 CLAUDE.md 也規定回報前跑；但 mini `.claude/skills/wrap-up/SKILL.md` 沒提到 pulse-facts。若站主認可用 pulse-facts 取代 where-is.sh，補 wrap-up 一句後可關。） | wrap-up 寫上線狀態前一律跑這支。 |
| CI-8 | 底線:資安 | P2 | blocked | Dependabot：alerts 已開、已回讀，剩 `dependabot.yml`。 | 2026-11-10：7 個 repo alerts 已開；gis-platform portal 135→1（gp #239）；analytics 16→0（#358 升級 requirements、#359 移除未使用的 fiona；notebook 7.6.3）。回讀（2026-11-10）：taipei-gis-analytics 開放中警示 0、gis-platform 1（low）。`dependabot.yml` 自動升版 PR 要不要開：Blocker owner decision。 | 各 repo alerts 數回讀並記錄；`dependabot.yml` 去留有決定。 |
| ASSET-1 | 底線:資料正確 | P2 | ready | 被前端引用但不在 lock 的資料檔補進 lock。 | mini #999 已上 `asset-lock-audit.yml`（每日 lock 596 筆 HEAD、輪替抽 sha、反向列 lock 外被引用的檔）並手動跑過成功；lock 外被引用的 216 個列入只減不增基準 `deploy/public-assets-not-in-lock.txt`。剩：其中 R2 供應的 215 個（約 5.5 GB）用 `build-public-assets-lock.py add` 補進 lock。 | `public-assets-not-in-lock.txt` 清空。 |
| SQLL-2 | 底線:期限 | P3 | ready | ADR-0026 §6 與 mini `docs/supabase-optimization.md` §0 補寫 sql-lint L3。 | gis-platform #238 已上 L3（編號 ≥550）；兩份文件還沒提。 | 兩份文件寫明 L3 規則與豁免寫法。 |
| CI-10 | 北極星:開發系統 | P2 | verifying | 新引用的資產檔要等 master 引用後才同步到 R2，但 CI `assets` 檢查要求 R2 先有檔 → 改檔名的 PR 與發版 PR 會互卡，這次靠管理員合併繞過（#1044、v2.37.1）。 **2026-11-24 方案 A 已合**：mini #1197（站主選 A）：R2 沒有、基準 lock 也沒有的新檔，assets 檢查改從 S3 `deploy-assets/` 驗 sha256 與大小。 | 要修：同步腳本或 CI 擇一調整（例如 CI 對「S3 已有、R2 尚無」的檔放行，或同步改帶 develop 已引用的檔）。First action：讀 `deploy-workers.yml` 同步步驟與 `npm run check:assets`，列兩案取捨給主 agent。 **2026-11-16 補充根因（兩層）**：(1) R2 要等 master 引用後才同步，改檔名 PR 與發版 PR 互卡；(2) 新進 lock 且標 r2 的檔，資產測試會要求 CI 先下載，但 `deploy/asset-test-files.txt` 沒列就紅——#1044 漏列 5 個，被第 (1) 層的錯誤蓋住，發版後才露出，#1064 補上（合 develop `67a08418`，develop CI 全綠含 assets）。**master 的 CI 在 `8f0cdd39`（v2.37.1）上 assets 仍紅**：修正只在 develop，下次發版後轉綠；正式站不受影響。之後改檔名的 PR 要同步檢查 `deploy/asset-test-files.txt`。 尚未實測：(1) S3 取檔路徑要等下一個帶新資產的 PR 才會真的走到（看 assets log 的「從 S3 備援 N」）；(2) master push 路徑（用推送前的 master 當基準）要等下次有新資產的發版；(3) 待站主確認 IAM 使用者 `pulse-r2-sync` 只能讀 `deploy-assets/`（目前權限前綴範圍未確認）。另開 CI-11（#1232 已合 develop；S3 HeadObject 查檔路徑同樣只有單元測試涵蓋，與 (1) 同一次實測）。 （2026-11-30 待確認：STATUS v2.38.0 記 master assets 檢查已轉綠；v2.38.0～v2.50.0 各次發版是否都沒用管理員合併、S3 備援路徑是否真的走過，未查 CI log。） | 改檔名的 PR 在檔案已上 S3 時 CI 綠，發版不需管理員合併。 |
| BOARD-1 | 北極星:開發系統 | P3 | in_progress | 任務看板試行：私人 repo `ianlkl11234s/pulse-board`＋GitHub Project（`users/ianlkl11234s/projects/2`），領票指令 `~/.local/bin/ticket`。 **2026-11-24**：看板已有 117 張票，近期多為「國家盤點」票（南美洲 56–63 號）；試行仍在進行。 | 試行期 BACKLOG 仍是待辦正本，票上寫 BACKLOG ID；試行一段時間後再決定是否取代。 | 決定採用或放棄看板，並記進本檔。 |
| BOARD-2 | 北極星:開發系統 | P3 | ready | `ticket` 指令與看板（GitHub Project）狀態欄未同步（2026-11-23 發現）。 2026-11-24 未重新驗證。 | First action：重現不同步的情形（領票後看板欄位有沒有動），補上同步或在文件寫明手動步驟。 | `ticket` 領票或結案後，看板狀態欄與票的實際狀態一致。 |
| EXT-WATCH | 北極星:開發系統 | P3 | waiting_external | 等外部清單：28 項在等政府上游、站主本人申請、事件發生或第三方平台，已收成一份清單，不再各自一列。 | 每月掃一次 [清單](../../docs/audit/external-wait/2026-11-30.md)：上游有動靜或事件發生的項目，拉出來另開列處理；其餘維持等待。 | 清單內每項有每月檢查紀錄；有結果的移出清單。 |

## H1. 台灣圖層

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| TERR-1 | 北極星:好用 | P2 | ready | 領土格新類別第二批（候選：步道、圖書館、市場、漁港、機場、長照、火災、斷層等）。第一批（觀光文化、災害／土地安穩度、金融、教育托育、魚塭、保護區、工廠、道路事故）已隨 v2.50.0 上線（analytics #486、mini #1274）。 | 第二批候選待站主挑（盤點在 2026-11-29 scratchpad `territory_new_categories.md`，正式結論要搬進計畫書）。First action：把候選清單與資料來源整理給站主選；選定後 analytics 新版號落格、重產欄位包與 PMTiles。 | 新類別在 attributes.json 有 group／source_label／性質與英日文名，QA 通過；網站截圖給站主看過同意後發版。 |
| TERR-2 | 底線:資料正確 | P3 | ready | 小島（琉球、綠島、蘭嶼、澎金馬等 18 個鄉鎮）沒有 20 公尺 DEM 高程，人口加權高程算不出來，類型改由人口密度判斷（`unit_type_src`≠popw）。 | 2026-11-29 查明不是 GHSL 問題，是 DEM 在小島為 nodata，本機無法補。First action：找涵蓋離島的高程來源（如 NLSC 離島 DEM 或 Copernicus 30 m），評估精度後在 analytics `13_admin_cells.py` 接上。 | 18 個鄉鎮都有人口加權高程，QA 不再列出退回項，或在 QA 明列無法補的原因。 |
| TERR-5 | 北極星:開發系統 | P3 | ready | ADR-0027 與領土格計畫書補第三～五輪決定（res6／5、鄉鎮村里原始幾何、分數改版 S–D、同類型互比、強度型／組成型、特產 LQ、產業 8 組、人口加權高程、固定格子大小與欄位包 H3COL1）。 | 正本 `.gis-agent-system/projects/2026-11-27-h3-territory-grid/`、`decisions/0027-h3-territory-grid.md`；Fable 改版提案在 session scratchpad（重開機會清，要先搬）。First action：把提案與已拍板表寫進計畫書，開 gis-agent-system PR。 | ADR-0027「後果」段與計畫書含上述決定與版本號；PR 合併。 |
| TERR-6 | 北極星:視覺 | P3 | ready | Mapbox 標誌被左側 icon 欄遮住一半（全站，不只領土格；只露出「pbox」）。 | First action：查 Mapbox logo 控制項位置與 icon 欄寬度，給 logo 左側 offset；照規範截圖。 | 各頁 Mapbox 標誌完整可見（Mapbox 條款要求）。 |
| BR-6 | 底線:資料正確 | P2 | ready | Improve Business Registry geocoding without substituting company coordinates. | TGOS is the chosen source: p01/p02 backfill (analytics `690be1bd`) cut 202609 misses 2,600→2,421 with denominator 656,713 stable, ambiguous kept unresolved; LOCAL_ONLY. Next: decide whether to run further TGOS packs and publish a dated 202609 asset (ties to BR-C-202609) without overwriting 202608. | Misses decrease with denominator stable; unresolved reasons retained; published asset has new dated filename and checksum. [Company backlog](../../docs/archive/2026-11-09/features/business-registry-company-layers/backlog.md) |
| GBA-1 | 底線:資料正確 | P2 | ready | GBA 建物足跡涵蓋不足：Pulse `buildings_value_taiwan.pmtiles` 與 analytics 加工檔一致（聯集 17.88 km²），缺口在 GBA 上游本身、集中在 OSM 稀疏區。中永和 534 個統計區建築用地 >1000 m² 但足跡 <5%（約 11.7 萬人、2.6 km²）；永和市中心疊 NLSC 正射約一半街廓無建物框；抽樣板橋 15%、苓雅 13%，大安、台中西區、台南中西約 4–5%。影響 `buildingsGba`、建物估值、`urban_form_grid`。 | First action：評估改用或補疊 NLSC／內政部建物資料；短期先在相關圖層圖例標註涵蓋不足。 **健檢 2026-11-08**：至少先在圖例標註。<br>**2026-11-09 封存項併入**（原檔 [urban-form](../../docs/archive/2026-11-09/features/urban-form/backlog.md)）：UF-2 補澎湖金馬建物圖磚 | 選定補資料方案並上線（或圖例已標註涵蓋不足並記錄不補原因）；中永和抽樣街廓缺框率明顯下降。 |
| MC-5 | 底線:資料正確 | P3 | ready | Refresh static LST after the 2026 warm season. | Gate passed (not_before 2026-10-01); as of 2026-10-05 the latest product is still `urban_heat_lst_*_20260729` and production serves that build. Rerun the median pipeline for the full 2026 warm season, review color ranges, then publish a dated replacement. | Replaced asset has date/provenance and expected P2–P98 ranges. [Urban Heat backlog](../../docs/archive/2026-11-09/features/urban-heat-lst/backlog.md) |
| TWL-5 | 北極星:好用 | P2 | ready | 第二批：三個 worktree／三個 PR（使用者 2026-10-29 同意分組，「晚點再來處理」）。 | (1) 災害暴露：G32 涼適點（177893，約 7,100 點是超商，要能篩公有）＋熱傷害縣市日統計（157637，需瀏覽器 UA、cp950）；G30 鄉鎮「戶籍人口 ÷ 避難容量」衍生層（分母不可用 `ds_demographics_population`，容量總數與內政部的差異要說明）。(2) 科技執法：G34 各縣市科技執法點位（約 18 縣市有官方清單，臺東 178734 經緯度顛倒）。(3) 水：G31 河段申報排放負荷（EMS_S_03，依河川×申報期聚合，證據類型 Reported）＋G29 雨水下水道管線（`storm_drainage_pipes`，只有臺北、桃園、嘉義市，其他縣市標未涵蓋）。同時最多 3 個 worker，共用登記檔由主 agent 接線。 | 三個 PR 合進 develop、CI 綠、本機 dev 目視。[G29](../../../.gis-agent-system/roadmap/candidates/G29-flood-realtime-scenarios.md)／[G30](../../../.gis-agent-system/roadmap/candidates/G30-disaster-shelter-civil-defense.md)／[G31](../../../.gis-agent-system/roadmap/candidates/G31-drinking-water-source-pollution.md)／[G32](../../../.gis-agent-system/roadmap/candidates/G32-urban-heat-exposure.md)／[G34](../../../.gis-agent-system/roadmap/candidates/G34-police-traffic-enforcement.md) |
| FIRE119-1 | 北極星:好用 | P2 | in_progress | 即時 119 案件＋警廣路況（站主限定；roadmap G52）。2026-11-16：18 縣市端點實測、9 項決策（路段中點＋點開高亮整條路、臺北保留模糊點、只到區用面量、新北醫院「送醫中」、全部站主限定、14 天＋S3 永久）；gp #244 mig 555 已套用；collectors #207＋#208 已部署 HiCloud VM（每分鐘，VM 保護：錯開、flock、timeout、systemd 200M、MemAvailable<150MB 跳過）。 | 2026-11-16 mini #1069 合 develop（74094da0；`fire119Live`、`pbsRoadEventsLive` 站主限定，pulse-data #116 列 display-only）。下一步：**發版時上傳 `public/base_map/road_lines_20261116.pmtiles`（約 45 MB，已在 asset lock）**，上傳前點照畫但沒有整條路高亮與路長；`roadEvents` 事故脈動強化（建議，未做）；之後 A1/A2 對回。計畫與決策：analytics 分支 research/realtime-incidents `docs/topic-research/realtime_incidents/{PLAN,decision-log,sources-119,sources-traffic}.md`。  **2026-11-17**：`road_lines_20261116.pmtiles` 已上 S3 deploy-assets（大小與 sha256 回讀與 lock 一致），隨 v2.38.0 發版後由每日同步進 R2。 **2026-11-17**：`roadEvents` 事故脈動強調已合 develop（#1083，只算交通事故、救護類不凸顯；已隨 v2.40.0 發布）。 **2026-11-23 過期查證**：(1) S3 歸檔已正常（fire119、pbs_road_events 各 4 個 tar.gz，VM 11-23 03:33 成功），但 lifecycle 沒有這兩個的 archive-deep 規則、AWS_INVENTORY 也沒登記，見 COL-LIFE-1；(3) VM crontab 仍有每分鐘 vmstat 監測，`setup_cron.sh --no-monitor` 未跑（改 VM crontab 須同意）；(2) 11-17 已驗；(4) 倉庫 `20261117T065821Z` 未能查證（要站主 /mcp 重連）。健康：11-23 22:06 sources=8 ok=7、VM 可用記憶體 336 MB、無 OOM。新北市端點逾時見 NTPC119-1。 | 站主在正式站看得到 119 圖層（路段中點、行政區面量、新北醫院），非站主看不到；VM 一週內無 OOM、垃圾車耗時無變化。 |
| TWL-6 | 北極星:好用 | P2 | ready | 第三批：需要新 collector 的即時層（水利署集水區即時降雨 178988–178990、消防署災情與收容開設）。 | 原阻塞「Zeabur 搬遷完成」已解除（2026-11-08 使用者確認 collector 已搬到新主機 pulse-host）。First action: 依 G29／G30 規格在 data-collectors 新增 collector，部署到 pulse-host。 | collector 上線、前端即時圖層接上。[G29](../../../.gis-agent-system/roadmap/candidates/G29-flood-realtime-scenarios.md)／[G30](../../../.gis-agent-system/roadmap/candidates/G30-disaster-shelter-civil-defense.md) |
| TWL-15 | 北極星:AI | P2 | ready | G35–G37 合併後的接續工作（2026-10-31；G35–G37＋#791 已隨 v2.19.0 上線）。 | (1) ~~發版日上傳~~ v2.19.0 已上傳 `traffic_accidents_2025.pmtiles`（正式站 200）；但正式站 `fire_hydrants_national.pmtiles` 是 #771 舊版（sha 15341b1c…，主 checkout 為 #791 新版 6ed4d0b1…），程式已是 #791 → 台水約 14 萬點畫成「其他」灰。使用者 2026-11-02 選「換新檔名、隨下次發版」：`fire_hydrants_national_v2.pmtiles`（fix/tw-hydrant-v2，與本筆同一個 PR），**下次發版日上傳**，本機主 checkout `public/geo/`：`fire_hydrants_national_v2.pmtiles`＝#791 版（6ed4d0b1…，要上傳），`fire_hydrants_national.pmtiles`＝#771 版（與 S3 相同，上傳守門會略過；之後無引用可清）；舊版備份 `GIS/_worktree-backups/fire_hydrants_national.pr771.pmtiles`。(2) pulse-data registry 補條目：G35 6 筆、G36 5 筆＋消防栓全國（含台水 44642 來源與型式對照）、G37 7 筆＋`importantWetlandZones`（#791，25659 功能分區 578 面），並同步 analytics data-catalog `used_by_pulse_layers`。(3) 村里教育程度統計層：analytics 已有資料與 `docs/handoff/village-education-recipes.draft.json`，走 R2 發布。(4) 跳過的來源：地質敏感區 27744（RAR 需另解）、暴潮線 158145（GeoTIFF 需轉向量）。濕地功能分區已做（#791）。(5) 合併後目視 2026-10-31 已完成。(6) `statsRiceHarvest`（datasetId `rice_harvested_area_township`）section.theme 隨 #777 改了，MCP datasetLabels 要重產。First action: (1) 下次發版日上傳 v2 檔；(2) 開 pulse-data PR。 **健檢 2026-11-08**：只剩 (3) 村里教育程度統計、(4) 地質敏感區／暴潮線；(1)(2)(6) 可劃掉；證據：(1) 正式站 fire_hydrants_national_v2.pmtiles 206、manifest 已用 v2；(2)(6) pulse-data #57–#60 補登、MCP #100 重產。 | (1) 正式站 `?layers=fireHydrants` 台水點顯示地上式／地下式；(2) registry 測試綠、MCP 查得到；(3) 統計入口看得到；(4) 每項做或結案。 |
| TWL-7 | 北極星:AI | P3 | ready | 縣市×降雨情境的淹水高潛勢面積比例做成統計圖層。 | 資料已在 Supabase（G29 深挖時算出），尚未發布 R2 snapshot。First action: 依 statistics-layer-guidelines 走 pulse-layer-release。 | 統計面板可選情境、資料來源總覽同步。[G29](../../../.gis-agent-system/roadmap/candidates/G29-flood-realtime-scenarios.md) |
| TWL-17 | 北極星:好用 | P2 | ready | 台灣圖層待辦池：使用者說「做更多台灣圖層」時從這裡挑（2026-11-09 用 data.gov.tw 探索器快照全量反查各 repo 現況；快照自帶的 pulse 欄已過時）。A 級 18 組（P01–P18，例：臺鐵平交道、郵筒、土石流潛勢溪流、特定水保區、山坡地範圍、TEDS 排放網格、抗蛇毒血清）、B 級 22 組（P19–P40）、統計 10 名（S01–S10），分四個建議批次。**2026-11-09 批 1（P02、P03、P04、P05、P07、P09、P10、P11）已合 develop**（mini #967、analytics #335、pulse-data #86，待發版）；剩批 4（P19–P40 B 級、統計 S01–S10）。**2026-11-10 批 2＋3（P01、P06、P08、P12–P18）共 11 層已上線**（v2.35.0；mini #982、analytics #341／#342、pulse-data #95，倉庫 20261109T183223Z）；主 agent 代決項（P06 點源工廠模式、P01／P13／P14 部分上圖、P12 粗化、各層群組位置）使用者 2026-11-10 確認 OK；P01 平交道 801 處中 440 處上圖、P13 煙火 19 處中 10 處、P14 監理所站 37 處中 34 處（其餘查無可驗證定位）；P06 未收非道路與 NH3。待辦：(b) #104 時間欄修正後有 11 表無法自動驗證時間口徑（dioxin、飲水保護區、焚化爐、噪音、PM2.5 人工站、海水水質、RPI 河段×2、RPI 測站、污水廠、水質站），要人工抽看；(c) mapchallengeDay09UrbanRural 尚未登記 registry（另一 session 的圖層）。已處理：舊 ds_water_resources_debris_flow 撤出倉庫、Day 8 四層補登記（pulse-data #87，使用者 11-09 決定）。剩小項：郵筒 pickup_times 入倉被推斷成時間型別（7 筒雙時段只留第一個，地圖正常），要改 mini-pulse-gis-mcp build_warehouse 讀成字串再重發包，待使用者決定。 | First action：請使用者用編號挑項目或批次（批 1 計畫書可當範本：`.gis-agent-system/projects/2026-11-tw-layer-pool-batch1/`）；開工前對挑到的項目再比一次 mini `origin/develop` 的 manifest 與 pulse-data registry，並重打 data.gov.tw 資料集頁。做完在 G53 表格把狀態改成 ✅＋PR。<br>**2026-11-09 封存項併入**（原檔 [social-statistics](../../docs/archive/2026-11-09/features/social-statistics/backlog.md)、[tourism-layers](../../docs/archive/2026-11-09/features/tourism-layers/backlog.md)）：28 個延伸候選另輪規劃；TO-5 每月快照重跑接半動態提醒 〔併入 FB-166：居家托育（保母）全國來源，放台灣圖層池〕 | 挑定的項目上線（圖層＋registry＋分析倉庫）且 G53 表格狀態已更新；池子做完或剩下的全部標 ❌ 理由後關閉本列。[G53](../../../.gis-agent-system/roadmap/candidates/G53-tw-layer-pool-atlas.md) |
| TWL-18 | 北極星:好用 | P2 | blocked | 台灣圖層延伸批次（2026-11-20 起）收尾：B1–B8 已隨 v2.43.0 上線，剩 B9 TCCIP、N09 SEGIS 與倉庫舊版清理。 | Blocked: (1) B9 TCCIP 氣候推估網格要站主本人申請帳號；(2) N09 SEGIS 最小統計區要 STATCloud 加密請求碼，自動化拿不到；(3) warehouse-archive 刪舊版要等 latest 切換滿 24 小時（見 PROJECTS 有期限的事）。First action: 站主給 TCCIP 帳號後開 B9。 **2026-11-24**：(3) warehouse-archive 已 --execute（R2 只留 `20261122T050929Z`、S3 留 current＋previous，事後 dry-run 0 版待刪），剩 (1)(2)。 **2026-11-23 過期查證**：(1) warehouse-archive dry-run（未 --execute）：latest 已切換 32.5 小時；保留 current `20261122T050929Z`＋previous `20261122T033431Z`，R2 刪 4 版 39.6 GB、S3 刪 3 版 28.9 GB（共 68.5 GB）；dry-run 用的是舊 worktree 版本，--execute 前先把 `main-ro` detach 到 origin/main 再 dry-run 一次。(2) HiCloud VM tw-live-snapshots 03:27 cron 有跑，但本機保留 7 天，只有 11-22、23 兩天 → 「無到期日期」，S3 尚無歸檔，首次歸檔預計 11-30 03:27，之後才可把 pulse-data 三個 B8 S3 欄位由 unverified 改 exists；日報把 cdc_dengue_cluster 標「從未歸檔」是誤報，等 gis-data-collectors #225（`archive_lag_days: 7`）合併。 | 驗收：archive 後 R2 只留目前版；TCCIP 若做，網格層上線並入倉。正本 `../.gis-agent-system/projects/2026-11-20-tw-layer-extend/PLAN.md` |
| FB-034 | 底線:授權 | P2 | ready | 〔demographics-statistics〕到 data.gov.tw 確認授權後更新來源卡措辭 | 原檔：[demographics-statistics](../../docs/archive/2026-11-09/features/demographics-statistics/backlog.md)。依據：未見 PR | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-045 | 底線:資料正確 | P2 | ready | 〔environment-layers〕RPI 河段 87 段 review_flags 待 analytics 人工複核回寫 | 原檔：[environment-layers](../../docs/archive/2026-11-09/features/environment-layers/backlog.md)。依據：未見 PR | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-046 | 底線:資料正確 | P2 | ready | 〔environment-statistics〕CDN readback 抽查公害陳情、自來水 0 值、裁處率 >100% | 原檔：[environment-statistics](../../docs/archive/2026-11-09/features/environment-statistics/backlog.md)。依據：未見紀錄 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-047 | 底線:資料正確 | P2 | ready | 〔environment-statistics〕羅浮／義盛水資源回收中心 geocode 同座標重疊 | 原檔：[environment-statistics](../../docs/archive/2026-11-09/features/environment-statistics/backlog.md)。依據：上游 APPROXIMATE，未見修正 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-092 | 底線:資料正確 | P2 | ready | 〔landslide〕崩塌地處理面積離群值釐清 | 原檔：[landslide](../../docs/archive/2026-11-09/features/landslide/backlog.md)。依據：未見紀錄 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-093 | 底線:資料正確 | P2 | ready | 〔landslide〕影響範圍 county「苗栗／苗栗縣」與 res_class 變體未正規化 | 原檔：[landslide](../../docs/archive/2026-11-09/features/landslide/backlog.md)。依據：上游未修 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-102 | 底線:資料正確 | P2 | waiting_external | 〔livestock〕LS-4 EMS_S_01 補 geocode miss 的豬牛場 | 原檔：[livestock](../../docs/archive/2026-11-09/features/livestock/backlog.md)。依據：未見紀錄 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-114 | 底線:資料正確 | P2 | ready | 〔parking〕PK-3 car_park_type 是否需正式 codebook | 原檔：[parking](../../docs/archive/2026-11-09/features/parking/backlog.md)。依據：未見紀錄 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-123 | 底線:資料正確 | P2 | ready | 〔religion〕RL-3 補無座標尾巴（temples 2 筆等） | 原檔：[religion](../../docs/archive/2026-11-09/features/religion/backlog.md)。依據：未見 PR；小 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-133 | 底線:資料正確 | P2 | ready | 〔terrain-vector〕TV-2 坡度解析度精細化（現 100m 低估陡度） | 原檔：[terrain-vector](../../docs/archive/2026-11-09/features/terrain-vector/backlog.md)。依據：未見 PR | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-140 | 底線:資料正確 | P2 | ready | 〔urban-zoning〕UZ-5 上游移除北市 4 筆範圍框 meta-polygon | 原檔：[urban-zoning](../../docs/archive/2026-11-09/features/urban-zoning/backlog.md)。依據：前端有防禦 filter，上游未清；小 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-145 | 底線:資料正確 | P2 | ready | 〔vessel-watch〕VW-6 只有 1 個定位點的船沒有軌跡線的誤讀 | 原檔：[vessel-watch](../../docs/archive/2026-11-09/features/vessel-watch/backlog.md)。依據：未見 PR | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-164 | 底線:資料正確 | P2 | ready | 〔welfare-layers〕WF-7 上游 trust_chain 同址不同名去重 | 原檔：[welfare-layers](../../docs/archive/2026-11-09/features/welfare-layers/backlog.md)。依據：上游未做 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-177 | 底線:資料正確 | P2 | ready | 〔i18n〕少數上游公車站英文名錯誤（例：財政部印刷廠→Dalijian library） | 原檔：[i18n](../../docs/features/i18n/ROADMAP.md)。依據：未見修正紀錄；小 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-184 | 底線:資料正確 | P2 | ready | 〔waste-collection〕表定動畫改沿路網（OSRM stop-to-stop，BL-17／Phase 4.2） | 原檔：[waste-collection](../../docs/features/waste-collection/research/roadmap.md)。依據：handoff.md 寫明目前直線插值會穿越建物水域，BL-17 未做 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| ARTS-CAT | 底線:資料正確 | P3 | ready | 藝文活動 category 1–19 來源代碼補官方對照。 | 查證 2026-11-09：`src/research/artsEventsOwnerDataset.ts` coverage 仍寫「category 為未對照的來源代碼」。原文：[culture-layers](../../docs/archive/2026-11-09/features/culture-layers/backlog.md)。 | 代碼對照有官方出處，倉庫與 popup 顯示中文類別。 |
| COLGAP-3 | 底線:資料正確 | P2 | ready | 「氣象站」圖層說明寫「點擊看即時觀測」，實際是靜態點位、popup 只有站點屬性；收集器其實每小時都在收約 876 站的觀測（約 2.3 萬列／日）。 | 2026-11-16 盤點（[盤點 2026-11-16](../../docs/features/data-lifecycle-lean/collector-layer-gap-2026-11-16.md)）：`live.weather_current`／`weather_observations` 在 mini develop 無任何讀取端。First action：確認有沒有現成 RPC；沒有就在 gis-platform 加薄 RPC 讀 `weather_current`，popup 顯示最新氣溫、雨量、風、濕度與觀測時間（缺值顯示未提供，不補 0）；走 loadingRegistry。 | popup 顯示即時觀測且標觀測時間；或先把說明改成實際內容。 |
| FWY-1 | 北極星:視覺 | P2 | ready | 國道車速回放前端圖層（高公局門架每 5 分鐘車速，看板 #118）。 | 資料與程式已備妥：analytics #468 已合 master（`pipelines/transportation/freeway_gantry_replay/`，前端規格在同目錄 `frontend-contract.md`）；資料包在 analytics 主 checkout `output/freeway_gantry_replay/`（index.json＋days/，2026-10-21 起，10-18～10-20 永久缺）。站主已定：最近 4 天標「初步數字」、2021 起歷史不回補。前端尚未開始。First action：讀 frontend-contract.md，決定資料包放 R2 的路徑與每日更新方式（與 FWY-2 一起），再做時間軸圖層；要顯名「交通部高速公路局『交通資料庫』」，線形用 OSM 需另標出處。Owner：主 agent。 | 圖層在 develop：可拉時間軸回放、最近 4 天有「初步數字」標記、來源顯名正確；四鐵則齊備。 |
| FWY-2 | 底線:期限 | P2 | blocked | 國道車速每日抓取排程（放 HiCloud VM）。 | Blocked on owner decision：站主要先看部署步驟才放行，步驟草案尚未寫。站主已定：排好前每天手動跑一次（2026-11-27 當天沒跑；session 關閉後沒有人會自動跑）：analytics `pipelines/transportation/freeway_gantry_replay/` 下 `caffeinate -i python3 update.py`（抓最近 5 天，約 1 小時、約 1,100 次請求；04:20–05:00 不跑；先 `pgrep -f freeway_gantry_replay` 確認沒有另一份在跑）。上次實跑 2026-11-26（資料到 11-26）。最近幾天是初步數字，幾天後來源會換成更新版，所以要天天跑才換得到。高公局每日資料夾只留 35 天，超過就永久缺；隔超過 5 天沒跑，用 `python3 update.py --days <天數>` 把中間的日子補回來（一天約 30 分鐘）。待查：tisvcloud 是否擋境外主機（已知境外連不到，所以選 HiCloud）。First action：寫部署步驟草案（cron 時間、輸出放哪、失敗告警）給站主看。Owner：主 agent（草案）／使用者（放行）。 **2026-11-30**：上次實跑仍是 11-26（analytics 主 checkout `output/freeway_gantry_replay/days/` 最新 `20261126`，11-26 11:43 寫入），11-27～29 沒跑；`freeway-gantry-replay` worktree 已不存在。下次跑用 `--days 5`。 | 排程在 VM 連續 3 天自動產出新日檔且無缺日；手動跑的提醒從 PROJECTS 期限表移除。 |
| FWY-3 | 北極星:AI | P3 | conditional | 高公局六張靜態表進分析倉庫（AI 目前查不到）。 | 六表已發包到 R2 倉庫儲存區、pulse-data #160 已合 main（特殊路段 127、路殺 107,156、生態友善設施 22、動物調查 84,678、植物調查 30,746、路側設施 4,295 列）。站主 2026-11-26 決定先不重組。重組本身與泰國（THWH-1）、印尼（IDW-1 第 3 點）是同一次，本列只記高公局六表與重組後的尾巴。Trigger：站主同意重組分析倉庫（與泰國、印尼 101 張表一起）。Owner：主 agent。First action：`pulse-secret-run warehouse-ref-pull` 後 `warehouse assemble --check` 列出會新增的表給站主確認；重組後 MCP 要重新部署（另外取得同意），再把 mini `docs/features/general-analysis/layer-status.csv` 六列的 l2 欄更新。 | AI 能查到六張表；layer-status 六列 l2 已更新。 |
| FWY-5 | 底線:資料正確 | P3 | ready | 高公局靜態資料兩個口徑待核對。 | (1) 路殺重複列：文件寫 962，實測是 1,777 組、多 1,911 列，兩種算法沒對過（pulse-data registry semantics 已寫實測值）。(2) 保育類比對用農業部陸域名錄 2019-01-09 版（比對到 7,677 筆），未確認是否最新版。站主已定不做的：開放路肩 24 筆不補、加油站最近距離不重算。First action：查 analytics `pipelines/transportation/freeway_*` 的 notes 找 962 的算法；查農業部最新保育類名錄公告日期。 | 兩項各有結論並回寫 registry semantics 或圖層說明。 |
| FWY-6 | 北極星:開發系統 | P3 | ready | 高公局補接的本機收尾清理。 | 〔2026-11-30 夜間整理：pulse-data `freeway-static-registry`、gis-platform `gas-freeway-fields` 已搬垃圾桶（備份 `GIS/_worktree-backups/2026-11-30/`）；`freeway-gantry-replay` 一度誤搬已原樣還原；mini `freeway-static-layers`、`gas-freeway-popup`、analytics `freeway-static-batch` 含大檔未動〕 已合併、可清的 worktree：mini `freeway-static-layers`、`gas-freeway-popup`；analytics `freeway-static-batch`（六個資料檔是指向主 checkout 的連結）、`freeway-gantry-replay`（FWY-2 手動跑還在用，排程排好後再清）；pulse-data `freeway-static-registry`；gis-platform `gas-freeway-fields`。暫存：`GIS/_worktree-tmp/` 的 `freeway-*-20261125.txt` 與 `gas-snapshot-20261126/`（含舊快照備份 public-old.json，確認新快照無誤後可丟）；`~/.Trash/` 的測試資料包。看板 #118 仍開著（對應 FWY-1／FWY-2）。First action：照清理規則先分類、確認無獨有資料再搬垃圾桶。 **2026-11-30**：analytics `freeway-gantry-replay` worktree 已不存在（`git worktree list` 只剩 `freeway-static-batch`）；mini `freeway-static-layers`、`gas-freeway-popup` 仍在。 | 上列 worktree 與暫存清掉或註明保留原因。 |

## H2. 多國圖層

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| REL-NEXT | 北極星:好用 | P1 | blocked | 下一版發布：現行 master 為 v2.50.0（2026-11-29）。develop 領先 master 的功能 PR 只有 #1277（選舉活動改讀站主私人檔，`dbd93e8c`），其餘是文件 PR（#1278、#1280）。v2.37.0～v2.50.0 歷次範圍見 CHANGELOG 與 STATUS（2026-11-30 精簡本列，舊敘述在 git 歷史）。 | Blocked on owner decision：發版時機由站主決定（不要催）。發版後緊接 OWD-4 收尾（PROJECTS「有期限的事」mini #1277 列）；範本 [`docs/RELEASING.md`](../../docs/RELEASING.md)。 | 正式站 `main-*.js` 為新版號；tag／Release 已建；PII-1 驗收、PHW-0／VNW-0／JPACC-1 正式站目視。 |
| MAR-3 | 底線:資料正確 | P2 | verifying | Explain AIS points whose displayed position violates geographic intuition. | Local browser clicked MMSI `994163329` near inland Tucheng; check raw coordinates, vessel/AtoN class, timestamp and upstream semantics before changing filters or geometry. | Each sampled inland point is classified as legitimate AtoN/static report, upstream bad coordinate, or transform bug; any required filter/fix has a reproducible test and denominator impact. [Global maritime backlog](../../docs/archive/2026-11-09/features/global-maritime/backlog.md) |
| EA-1 | 底線:期限 | P2 | conditional | 英格蘭 EA Pollution Inventory 授權一年到期（2026-10-29 起算，2027-10-29 自動終止）。 | Trigger／not_before：2027-10-01（到期 2027-10-29 前）；owner：使用者決定續期或下架，Claude 執行。First action: 確認 EA 是否續期或改發新年度檔；不續就刪 `reference.world_gb_ea_pollution_inventory` 資料並下架 `gbPollutionInventoryEngland`。⚠️ 圖例數字（2,544／1,693／851／8 處郵遞區號定位）寫死在前端，重新匯入時要一起改。 **健檢 2026-11-08**：OWD-4 搬 owner-data 後下架步驟要改寫。 | 到期前已續期換資料，或已刪資料並下架。 |
| I18N-5 | 北極星:兼容 | P3 | ready | 資料來源面板 `DataSourcePanel` 多段組合說明未外文化，英日文介面顯示中文。 | 拆句逐句翻譯或改走翻譯鍵；比照 I18N-1 的做法。 | 英日文介面資料來源面板無中文外漏。 |
| I18N-7 | 北極星:兼容 | P3 | ready | 統計圖層「位置口徑」有一句原文是內部代碼 `school_location_township`（twExtB2）：已有英日譯文，但中文介面仍直接顯示該代碼（mini #1206 補譯文時發現）。 | First action：把該層的位置口徑原文改成人讀中文，再確認 en／ja 對應。 | 三語介面都不再出現內部代碼。 |
| KRH-1 | 北極星:好用 | P3 | ready | HOLD 兩層：C101 廣域淨水場、C117 생태자연도。 | 淨水場：地址名冊用 Nominatim 補座標，點位級命中只有 1/42，需另找座標來源。生態自然圖：KOGL 3（可商用、禁改作），全國 0.8–2.7GB、江原道單檔 614MB，等 Zeabur 主機搬遷後處理。First action: 搬遷完成後在 analytics 重評體積與切圖方式。 **2026-11-10 多國跨夜**：2026-11-10 重評：C101 淨水場 OSM 只對到 2/42、其他來源要金鑰（或使用者同意用 Google）→ 維持 HOLD；C117 生態自然圖要「一層多檔」新設計，且 KOGL 3 禁改作、低縮放簡化算不算改作未定 → 延後，等使用者決定。詳 analytics south_korea PLAN §3 w9。 | 兩層各有可用座標／PMTiles，或在 analytics PLAN §3 註明放棄原因。 **2026-11-10 使用者決定「做」**：C117 生態自然圖（一層多檔）與 C086 垃圾排出資訊（無座標，只能行政區表格或彈窗）都要新設計，先出設計稿給使用者看再實作；C101 淨水場維持 HOLD。 **2026-11-10 設計稿拍板**（https://claude.ai/artifact/3HbEoZF2C5Huw4xgwCKsR5，截圖 `.gis-agent-system/projects/2026-11-multi-country-night/shots/kr-design/`）：C117 選 A＝原樣幾何、依시·도分 17 檔按視窗載入、z10 以上才顯示，拉遠用既有提示卡（需新做「一層多檔」）；拉遠簡化版等 A 上線後再談（要先判斷算不算 KOGL 3 改作）。C086 選 B＝有資料的시군구標淡色、點選 popup 依排出日分組列規則（星期格子新元件要先登記 spec）；只寫到市的 15 列（例 수원시）套用到該市所有區。未查證：C117 等級 9 意義、EcoBank 全量下載是否要登入；C086 行政區要做正式代碼對照（名稱只對上 207／222）。First action: analytics 先下載 C117 全量與 C086 代碼對照，再開 mini 實作。 |
| KRW-6 | 北極星:好用 | P3 | blocked | （第 6 波 #830、第 7 波 #869 已做）南韓第 8–10 波（領海、公園、體育、文化、產業、LOCALDATA 等）；第 11 波待 data.go.kr key。 | First action: 依 analytics `south_korea_opendata/waves/PLAN.md` §3 開第 8 波（第 7 波 6 層已隨 v2.26.0 發布：學校、小學通學區、醫院藥局、消防、民防避難、派出所）。key 由使用者自行註冊。 **2026-11-10 多國跨夜**：第 8 波（mini #983、analytics #343–#346、pulse-data #96）、第 9 波（mini #987、analytics #350／#351、pulse-data #100）已隨 v2.35.0 上線，52 層已在倉庫 20261110T084641Z（2026-11-13 查證）；第 0–7 波補入倉 analytics #347、pulse-data #97。剩：第 10 波 PLAN 尚未定義候選（要先盤點再請使用者挑）；第 11 波等 data.go.kr key；C086 垃圾排出無座標（要新呈現方式）。 **2026-11-14**：第 10 波盤點（analytics #371）與資料兩批（#373、#374）已合，共 11 層；前端與 registry 尚未做（進行中）。待站主決定：保護樹整機關座標偏移、漁場 3,010 筆過期許可、首爾用途地域第三方權利、民防給水名稱欄、整機關座標錯位（羅州自行車、泗川緊急鈴、沃川）；W10-02 首爾博物館、W10-10 大型賣場、W10-14 畜牧場、CCTV／WiFi 是否做。 **2026-11-16 gh 查證**：第 10 波前端 mini #1042 OPEN 且 CONFLICTING，CI `quick` 紅＝Warehouse gate（待上傳 10 個圖磚約 96 MB、發布 10 層後重產 layer-status）；analytics #380、pulse-data #111 已合。首爾用途地域改站主限定 mini #1050（疊在 #1042 上，CONFLICTING，因此 CI 未跑）；私有圖磚在 mini `.worktrees/kr-seoul-owner/owner-data.local/kr_seoul_zoning.pmtiles`（約 7.4 MB、8,318 面，未上傳、不進 git）。站主已決定：名稱、過期許可、偏移座標照現況保留並加註。Blocked on 站主同意上傳。First action：上傳發布 → #1042 合 origin/develop 解衝突 → 合 #1042 → #1050 再合 origin/develop 解衝突、上傳私有圖磚 → CI 綠再合。 **2026-11-17**：第 10 波 10 表已入倉 `20261117T052230Z`（WHREORG-1）。 | 每波照 PLAN §3 填 PR、驗收與 HOLD。 |
| THWH-1 | 北極星:好用 | P2 | ready | 泰國 54 個資料集已發包 R2、pulse-data registry 已登記（#151），但分析倉庫還沒重新組裝，MCP 查不到 `ds_*_th_*` 54 張表；圖層已隨 v2.44.0 上線。2026-11-23 站主決定這次先不組裝（當時以為本機磁碟不足）。 | First action: 下次倉庫組裝時一併帶入（allow-add 表名在 pulse-data `registry/th_*.yaml`）；組完用 pulse_find_data 中文實查泰國資料，並重產 layer-status 泰國列的 L2 欄。 | 倉庫新版含 54 張泰國表、MCP 中文查得到。 |
| THL-1 | 北極星:好用 | P3 | ready | 泰國這輪沒做的圖層：C118 農地、C075 崩塌潛勢面、C068 消防、C110 河線與水體、GLO-30 地形；第 10 波等 GISTDA／Longdo key（站主本人申請）、第 11 波即時 collector（境內 IP 題未討論）。另：analytics `layer-mapping/outcomes.csv` 的 C068 消防原因碼（HOLD／SOURCE_QUALITY）是 worker 自選、未經確認。 | First action: 讀 analytics `docs/topic-research/thailand_opendata/waves/PLAN.md` §4 的未做清單與原因，挑要補的再開波次。 | 站主決定補哪些，或明確標不做。 |
| IDW-1 | 北極星:好用 | P3 | ready | 印尼第 0–9 波的沒做項目：(1) 保護區層（WDPA／WDPCA：非商用、禁再散布，條款待站主決定；pulse-data 未登記、mini 未接線）；(2) 需要金鑰或當地 IP 的來源；(3) 分析倉庫尚未組裝，MCP 暫查不到印尼表（與泰國同題，併入 MCPD-5）。 | Blocked 於站主：(1) 決定 WDPA 條款；(2) 申請金鑰；(3) 決定何時組裝倉庫（本機磁碟、寫 R2 須同意）。正本 analytics `docs/topic-research/indonesia_opendata/waves/PLAN.md`。 | 三項各有站主決定，或照決定上線。 |
| IDW-2 | 北極星:資料正確 | P2 | ready | 印尼資料端問題（**repo：taipei-gis-analytics**；規格在 mini #1240 說明）：(1) `id_conservation_forest` 的 `area_km2` 取自來源 `kh_shapekm`，15,792 筆中 6,501 筆是 0（另 1,111 筆 <0.0005），應改由幾何以等積投影重算；(2) `id_outer_islands` 的 `kabkota_big`／`province_big` 混了行政代碼前綴，應拆成代碼欄與名稱欄；(3) `id_parks`／`id_sports_venues` 的 `area_km2` 只留 5 位小數，各有 21／236 筆變 0，建議存 `area_m2` 或留 7 位小數。 | First action：在 analytics 開 PR 修 pipeline 並重發 PMTiles（上傳 S3／R2 須站主同意）；前端目前把 0 當缺值不顯示，不會顯示錯誤數字，但保育林 6,501 筆面積資訊是缺的。 | 三項重算後保育林面積 0 的筆數降到真正的 0；外圍小島代碼與名稱分欄；公園、運動場地小面積不再變 0。 |
| RAWARC-1 | 北極星:效率 | P3 | ready | 研究原始下載檔進 S3：2026-11-23 新增 `pulse-secret-run raw-archive`，泰國 2,656 檔已封存 `analytics-raw/<主題>/th/2026-11-23.tar.gz`（25 包，約 1.1 GB）。ADR-0026 前綴與 journal 已補（gis-agent-system #85）。未做：(1) 只核對檔數與上傳後大小，沒有下載解壓驗證；(2) 其他國家（菲、越、中等）的原始檔是否也要封存未決定。 | First action: 抽一包下載解壓比對檔數；(2) 問站主。 | 抽驗通過、站主對其他國家有決定。 |
| IEGTFSR-1 | 北極星:好用 | P3 | blocked | 愛爾蘭 GTFS-R 即時運具 C008：NTA key 已到手並驗證（832 輛／次、每 60 秒限 1 次；CC BY 4.0 對即時資料未明說）。 | Blocked on 即時運具 collector 批次排程：與英國 BODS 公車一起評估 pulse-host 負擔。First action: 評估兩者合計負擔後排 collector。 | collector 上線並確認即時資料授權口徑。 |
| VNW-1 | 底線:資料正確 | P3 | ready | 越南環境監測站 (106.446, 11.136) 有兩筆地址寫 Tây Ninh，點卻落在胡志明市境內。 | 2026-11-16 v2.37.0 正式站目視發現。First action：查 envisoft 原始資料這兩筆的座標與地址，判斷是座標錯、地址錯，還是 2025-07 改制後的行政區名對不上。 | 修正或在 popup／圖例註明來源座標與地址不一致。 |
| JPW-1 | 底線:資安 | P3 | blocked | `jp_welfare_facilities`：`name` 欄含居宅訪問型保育個人姓名與地址，未入倉。R2 上無引用的 `ds_world_jp_welfare_facilities` 資料包站主決定「留著」，等遮蔽版再處理，不要再催刪。 | Blocker：analytics 產遮蔽版（去除個人姓名與地址）。 | 遮蔽版入倉；舊資料包等遮蔽版後再處理。 |
| CALODE-1 | 北極星:好用 | P3 | ready | 加拿大 LODE 補座標（analytics #287）資料已完成，前端未接：缺座標 5,582 筆中可上圖 2,656 筆（47.6%）。 | 2026-11-13 多國盤點查證：origin/master manifest 查無 LODE 層。First action：上圖前先查 ODHF 名稱是否含執業者姓名、30 km 門檻是否誤擋合併市與 NT／NU（analytics `canada_opendata/waves/PLAN.md` §4–5），再接前端。 **2026-11-14**：上圖前查核已完成（analytics #376，`canada_opendata/waves/lode-precheck.md`）：ODHF 名稱含執業者姓名 7 筆（0.10%）；30 km 門檻在 NT／NU 誤擋 0 筆，取消門檻多配對 24 筆中正確 9、錯誤 13、不確定 2。Blocked on 站主兩題：7 筆姓名遮蔽或保留、9 筆正確點是否加白名單；決定前不改 pipeline。 **2026-11-16**：待辦＝7 筆執業者姓名改成機構類型、9 點白名單（依此做法改 pipeline 再接前端）；尚未開工。 | 上線並標示補座標比例；個人姓名問題有結論。 |
| CAC002-1 | 北極星:好用 | P3 | blocked | 加拿大 C002 海域（HOLD）。 | Blocked on owner decision：二選一——(甲) 使用者本人填 Marine Regions 下載表單；(乙) 改走 VLIZ GeoServer WFS（免填表，可取 EEZ）。等使用者決定用哪條。來源：analytics `canada_opendata/waves/PLAN.md` §4–5。 | 取得檔案並上線，或註明放棄原因。 |
| FB-058 | 北極星:視覺 | P3 | ready | 〔global-climate〕GC-9a 海溫＋波浪上圖（使用者 9-29 決定要做；需先查 CMEMS 授權、NaN 遮罩、深度） | 原檔：[global-climate](../../docs/archive/2026-11-09/features/global-climate/backlog.md)。依據：#456 只是 docs；src 無 cmems_sst；先過授權（底線:授權） 〔併入 FB-057：等壓線噴流海溫波浪上圖，與 GC-9a 同屬 global-climate 擴充〕 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-063 | 底線:資料正確 | P2 | ready | 〔historical-flight-trails〕恆春可得軌跡查證 | 原檔：[historical-flight-trails](../../docs/archive/2026-11-09/features/historical-flight-trails/backlog.md)。依據：未見紀錄 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-064 | 底線:資料正確 | P2 | ready | 〔historical-flight-trails〕來源分頁／事件日完整對帳（現全 partial） | 原檔：[historical-flight-trails](../../docs/archive/2026-11-09/features/historical-flight-trails/backlog.md)。依據：未見紀錄 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-074 | 底線:資料正確 | P2 | ready | 〔jma-live-layers〕JMA-8 海冰色票改官方圖例（12 月） | 原檔：[jma-live-layers](../../docs/archive/2026-11-09/features/jma-live-layers/backlog.md)。依據：觸發 12 月 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-084 | 待討論 | P3 | ready | 〔jp-height-layers〕樹冠高度全國擴展（overview 108、detail 5,026 待處理） | 原檔：[jp-height-layers](../../docs/archive/2026-11-09/features/jp-height-layers/backlog.md)。依據：同上 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-086 | 北極星:AI | P3 | ready | 〔jp-medical-static〕第三批：區域統計解析與地理鍵驗證 | 原檔：[jp-medical-static](../../docs/archive/2026-11-09/features/jp-medical-static/backlog.md)。依據：未見 PR | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-088 | 底線:資料正確 | P2 | blocked | 〔jp-water〕JPW-2 半田管線 CRS 確認 | 原檔：[jp-water](../../docs/archive/2026-11-09/features/jp-water/backlog.md)。依據：未見紀錄 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |

## I. Agent／MCP 分析

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| AG-2 | 北極星:AI | P2 | ready | 倉庫重建後收尾：移除 mcp 牧場標題覆寫，讓 build 階段的 ST_MakeValid 生效。 | 2026-10-05 倉庫已切到 20261005T051814Z（update_store.py 增量），但 wh_catalog 牧場標題仍是「肉品拍賣/批發市場（21 家）」。先查清楚 update_store 為何沒套用 analytics #134 的 manifest title 與 build_warehouse 修正，必要時對 livestock_ranch 全量重建，之後再刪 override。 | 重建後搜「畜牧場」第一名是點位資料且標題不是「肉品拍賣」；刪掉 `datasetLabelOverrides.json` 的牧場項後測試綠；淹水面交集不需要 MakeValid 也正確。 |
| CAT-1 | 北極星:AI | P2 | ready | Restore verified upstream lineage for the 6 Global Maritime layers still declared `catalog_missing`. | In taipei-gis-analytics, define authoritative catalog entries and dataset ids for AISStream current vessels, GFW vessel presence, hourly grid, hourly tracks, fishing effort and SAR unmatched detections (none in `docs/data-registry.yaml` as of 2026-10-05); then bridge those exact ids in the Pulse manifest. | Data Source Overview reports 0 `catalog_missing` for these layers; every bridged id exists in the analytics catalog; the cross-repo `upstreamRegistry` catalog test runs without the worktree skip and stays green. [Global maritime backlog](../../docs/archive/2026-11-09/features/global-maritime/backlog.md) |
| AG-15 | 北極星:AI | P2 | verifying | 外國入倉基礎：行政界＋人口分母，先做英國。 | **2026-11-13 多國盤點**：英國已完成（MCP #106、pulse-data #92；倉庫 20261110T084641Z 有英國 LAD 361 區界＋ONS mid-2025 人口），但還沒實跑 `pulse_region_rank` 排名驗收。剩：英國第 1 層（構成國）countries.json 未設 boundary；加拿大界線表 `ca_admin_boundaries` 尚未入倉（人口 `ca_census2021_population` 已在倉）。南韓、愛爾蘭拆到 MC-KRIE。First action：實跑英國排名與人均一題；加拿大界線表發包入倉後補 countries.json。題庫回歸測試這輪暫不跑（使用者 2026-11-08）。<br>**2026-11-09 封存項併入**（原檔 [agent-research-workbench](../../docs/archive/2026-11-09/features/agent-research-workbench/backlog.md)）：OSM 步行網路可重現 build、snap／unreachable、拓撲驗證（P0-E 與步行 pilot 共 6 項） | MCP 對英國回得出行政區排名與人均，不再回「未涵蓋」；加拿大同。 |
| MC-6 | 北極星:兼容 | P3 | verifying | 跨國行政區表補英文名（`boundaries_admin.name_en` 台灣、日本目前全空）。 **2026-11-24**：#118 已合 main：台灣縣市（5 碼）與鄉鎮市區（8 碼）英文名接內政部地名譯寫表；**村里未做、日本未做**。 | Owner: mini-pulse-gis-mcp `warehouse/admin_tables.py`。First action: 台灣接內政部羅馬拼音 CSV（analytics `place_name_romanization_moi`），日本接國土數值情報或 geoBoundaries 英文名。 尚未生效：要等下次組裝倉庫（`assemble_store.py --derive admin`，`boundaries_admin` 屬差異表需 `--allow-change 'boundaries_admin=MC-6 name_en'`），組裝與上傳 R2 須站主同意。日本英文名另案。 | 兩國 name_en 非空率 >99%，重組倉庫後台灣既有工具輸出不變。 |
| AG-11 | 北極星:AI | P3 | ready | 公車總表（`bus`）標題寫「即時位置」，實為靜態站點與路線（2026-10-05 倉庫 20261005T051814Z 仍是「公車即時位置與站點（全台 22 縣市）」）。 **2026-11-24 查證**：pulse-data `registry/bus.yaml` 第 4 行標題仍是「公車即時位置與站點（全台 22 縣市）」，源頭未修（mini-pulse-gis-mcp #118 查證後未改程式）。 | 改 analytics `docs/data-registry.yaml` transportation.bus title（或在 bus `_manifest.json` 補 title），或加 MCP datasetLabelOverrides。 **健檢 2026-11-08**：證據：10-05。 改 pulse-data `registry/bus.yaml` 的 title，發包組裝後 find_data 才變。 | find_data 顯示的標題不再含「即時」。 |
| MC-8 | 北極星:AI | P3 | verifying | 觀察多國 eval 兩個不穩點：N10 有一次沒畫日本 1,898 區分級圖；N08 有 2 次沒載入 pulse-conductor、沒移鏡頭。 | 下次跑 agent-regression 時各加跑 3 次記錄；連續出現再定位是 show_result 負載還是 skill 觸發。 | 各 3 次中上圖與載入 skill 都 ≥2 次，或開修正 PR。紀錄在 mini-pulse-gis-mcp `eval/agent-regression/README.md`。 |
| TWL-4 | 北極星:AI | P3 | verifying | MCP 圖層標籤跟上「管制區」改名。 **2026-11-24**：#118 已合 main：用最新 layer-status 重產 `datasetLabels.json`，水利署保護區現為「自來水保護區與地下水管制」。 | #737 已把 `waterProtectionZones` 改名「自來水保護區與地下水管制（水利署）」，mini-pulse-gis-mcp 的 `datasetLabels.json` 仍是舊名「管制區」。First action: 在 MCP repo 重產標籤檔。 **健檢 2026-11-08**：需查 waterProtectionZones 對應 datasetId；#100 重產過標籤，可能已解；證據：MCP datasetLabels origin/main 找不到水利署保護區那層的新舊名。 MCP 側標籤要更新 analysis-prod 並重連、倉庫側要下次組裝才生效；之後搜尋「自來水」「地下水」驗收。 | MCP 搜尋「自來水」「地下水」找得到這層。 |
| AG-MAR | 北極星:AI | P2 | in_progress | 海洋每小時表 `marine_observation_hourly` 登記進 AI 倉庫（甲案）。 | pulse-data #83 由另一個 worker 進行中，本 session 不碰。 | registry 有 warehouse 區塊並經發包上線。 |
| FB-008 | 北極星:AI | P3 | verifying | 〔atlas-layers〕中文同義詞（鯨魚／海豚、海廢）在 MCP discovery.ts **2026-11-24**：taipei-gis-analytics #445 已合 master：`search_aliases.yaml` 補「鯨豚」系列（鯨魚、海豚、海廢、擱淺等檔內本來就有）。 | 原檔：[atlas-layers](../../docs/archive/2026-11-09/features/atlas-layers/backlog.md)。依據：屬 MCP repo；BACKLOG 無同義詞列；跨 repo（mini-pulse-gis-mcp） 別名跟著倉庫發包：需 `publish_package.py --aliases` 發包＋下次組裝上傳（寫 R2 須站主同意）；之後找資料查「鯨豚」驗收。 〔併入 FB-010：客單價等同義詞已合，生效條件與 FB-008 相同〕 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-009 | 底線:資料正確 | P2 | ready | 〔atlas-layers〕layer-status.csv 中 temperatureGrid 被標 dataset_not_in_warehouse | 原檔：[atlas-layers](../../docs/archive/2026-11-09/features/atlas-layers/backlog.md)。依據：現行 layer-status.csv 第 963 列仍是 dataset_not_in_warehouse；可併 RV27-2 重產時一起查 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-106 | 北極星:AI | P3 | waiting_external | 〔mountain-safety〕MTS-2 山屋容量 vs 週邊事故密度 | 原檔：[mountain-safety](../../docs/archive/2026-11-09/features/mountain-safety/backlog.md)。依據：同上 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-107 | 北極星:AI | P3 | ready | 〔mountain-safety〕MTS-3 cause × 山區 Top 10 危險路段排行（需選呈現位置） | 原檔：[mountain-safety](../../docs/archive/2026-11-09/features/mountain-safety/backlog.md)。依據：同上 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-128 | 底線:資料正確 | P2 | ready | 〔statistics-comparability〕取得交通曝險分母（VKT）後才談事故風險 | 原檔：[statistics-comparability](../../docs/archive/2026-11-09/features/statistics-comparability/backlog.md)。依據：未見 PR | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-154 | 底線:資料正確 | P2 | ready | 〔viz-library〕3 新聞 published_ts 時區查證（影響 Q19、Q28 期望值） | 原檔：[viz-library](../../docs/archive/2026-11-09/features/viz-library/BACKLOG.md)。依據：未見紀錄 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-155 | 底線:授權 | P2 | ready | 〔viz-library〕4 食品價格指數原料授權查證後才開放分析卡 | 原檔：[viz-library](../../docs/archive/2026-11-09/features/viz-library/BACKLOG.md)。依據：使用者 09-28 決定暫不公開 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-172 | 北極星:AI | P3 | ready | 〔general-analysis〕生活品質缺口：服飾行業分類對照、超商與分區入倉、公車班次 | 原檔：[general-analysis](../../docs/archive/2026-11-09/features/general-analysis/question-bank-backlog-20260927.md)。依據：超商倉庫只有雙北（記憶 2026-11-09 用 ATM 代理） | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-173 | 北極星:AI | P3 | ready | 〔general-analysis〕運動可及性（網球／匹克球／羽球場 15 分）需場館細分類 | 原檔：[general-analysis](../../docs/archive/2026-11-09/features/general-analysis/question-bank-backlog-20260927.md)。依據：需場館細分類欄位 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-174 | 北極星:AI | P3 | ready | 〔general-analysis〕污染源 × 水源保護區 × 工商登記 | 原檔：[general-analysis](../../docs/archive/2026-11-09/features/general-analysis/question-bank-backlog-20260927.md)。依據：未見紀錄 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-175 | 北極星:AI | P3 | ready | 〔general-analysis〕地震震央周邊設施（回放資料快照入倉） | 原檔：[general-analysis](../../docs/archive/2026-11-09/features/general-analysis/question-bank-backlog-20260927.md)。依據：未見入倉紀錄 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| SAI-1 | 北極星:AI | P2 | ready | 站上 AI 接分析倉庫：設計文件已出（mini #1136，[DESIGN.md](../../docs/features/site-ai-warehouse/DESIGN.md)）。 | 站主 2026-11-23 決定（最低限度）：只接 3–4 個參數化工具（附近、範圍內計數、縣市排名）；訪客自備金鑰；先只開站主；不開自由 SQL；複雜分析交 Claude Code／MCP。實作未開始。First action：依 DESIGN.md 開第一個工具（附近）的實作分支。 〔併入 FB-023：預設模型檔位改中階，併入站上 AI 設計 Q6〕 | 站主登入後 AI 面板能呼叫 3–4 個參數化工具；無自由 SQL。 |
| RV27-4 | 北極星:AI | P3 | conditional | 倉庫 `20261121T020310Z` 上傳 R2 後，layer-status 的 L2 欄要再重產（RV27-2 已完成於倉庫 `20261119T011401Z`）。 | Trigger：該版倉庫上傳 R2。First action：照 RV27-2 作法重產並跑 `check-doc-numbers`。 | L2 數字與最新倉庫一致，CI 綠。 |
| AGQ-1 | 北極星:AI | P2 | verifying | 外國倉庫表補 registry 口徑／已知陷阱：南韓 52、愛爾蘭 67 張表目前 missing。（2026-11-13 實查：南韓 0／52、愛爾蘭 4／70 有 semantics，愛爾蘭缺 66 張） | 使用者 2026-11-10：「之後會要記得補」。做法：每國先補 10 張最常被問的表（依 MCP 使用紀錄 `npm run usage-log` 或題庫挑），寫進 pulse-data registry。2026-11-10 實例：首爾醫療院所資料集搜尋分數 0.61、口徑未登記；愛爾蘭法院等 IE 表 semantics missing——列入第一批。 **2026-11-14**：pulse-data #106 已合（南韓、愛爾蘭各 10 張表口徑 verified），待下次倉庫組裝生效。留一筆：南韓交通指標 43 個시군구無資料，要寫進 `_indicator_semantics.yaml`（未做）。 **2026-11-16**：第二批 pulse-data #112 已合（南韓 20／52、愛爾蘭 24／70；含交通指標 43 個시군구未涵蓋），兩批都待倉庫重組（WHREORG-1）生效。 **2026-11-17**：兩批口徑已隨倉庫 `20261117T052230Z` 生效（wh_semantics 724 列）。 | 兩國各 10 張表口徑 verified。 |
| WHREORG-3 | 底線:資料正確 | P3 | ready | 2026-11-17 倉庫重組時有 56 個資料包是以 DuckDB 2.0.0 寫出（被關卡擋下、改 1.5.3 重發，pulse-data #120），但 publish_package 自 11-10 已有版本斷言，原因未查明。 | `pulse-secret-run` 已固定 python3.14（DuckDB 1.5.3）只是繞開；First action：查那 56 包的發包紀錄（哪個 session／指令、是否繞過斷言或走舊腳本）。 | 找到原因並修補，或確認只可能經 pulse-secret-run 發包。 |
| MC-KRIE | 北極星:AI | P2 | verifying | 南韓、愛爾蘭的行政區分析只差 countries.json 設定：界線表與官方人口都已在倉庫，`boundaries_admin`／`population_admin` 兩國卻是 0 列，排名、人均回「未涵蓋」。 | 2026-11-13 多國盤點實查（倉庫 20261110T084641Z）：南韓 `ds_base_map_kr_admin_boundaries`（sido 16／sgg 256）對 `kr_population_mois` 代碼 100% 吻合；愛爾蘭 `ds_base_map_ie_admin_boundaries`（la 31 用 `code`、ed 3,420 用 `uid`）對 `ie_census2022_population` 100% 吻合；南韓 `ds_world_ghsl_pop_h3_kr` 已入倉但沒寫 `populationGrid`。First action：MCP countries.json 補兩國 `boundary`＋`officialPopulation.derive kind:stats`＋南韓 `populationGrid`，重組倉庫。⚠ 愛爾蘭 ED 代碼是 GUID，不能用 `parentCodeLength`，先確認 `warehouse/admin_tables.py` 能否改用 `la_code` 欄當上層代碼。countries.json 目前另有 session 在改（菲律賓），開工前先同步。 **2026-11-14**：MCP #113 已合（countries.json 補兩國 boundary／officialPopulation、南韓 populationGrid；admin_tables.py 新增 `parentCode` 選項供愛爾蘭 ED 用 `la_code`）；試組南韓 16／256、愛爾蘭 31／3,420、代碼 100% 吻合，台／日／英不變。待下次倉庫組裝生效後實跑排名與人均。 | 兩國 admin 兩層有界線與人口列；MCP 對南韓、愛爾蘭回得出排名與人均；台灣既有工具輸出不變。 |
| FR-WH | 北極星:AI | P3 | ready | 法國 ANFR 表 `ds_infrastructure_anfr_wireless_sites` 在倉庫但 `wh_catalog.country` 是 null；pulse-data `registry/anfr_wireless_sites.yaml` 標 FR 卻沒有 warehouse 區塊。 | 2026-11-13 多國盤點發現。First action：照 publish_package 流程把該表登記進 registry warehouse 區塊（country FR），重組後確認 country 帶出。 | `wh_catalog` 該表 country＝FR；check_registry 0 ERROR。 |
| MCPD-2 | 北極星:AI | P3 | verifying | `wh-N` 結果存檔跨 session 互相覆寫（MCP 重連後編號從 wh-1 重來，可能蓋掉前一輪結果；2026-11-10 再次確認）。 **2026-11-24**：mini-pulse-gis-mcp #118 已合 main（結果檔名改為 `<倉庫版本>__<啟動時間-隨機碼>__wh-N`，不會互蓋）。 | 存檔名加倉庫版本與 MCP 啟動時間（或 session id），舊檔不被新 session 的 wh-1 蓋掉。 **2026-11-24 晚**：站主已把 MCP 正式分析環境更新到 `abf50c9`（#119 的 merge，含 #118；依本 session 紀錄，未讀回正式環境）；`/mcp` 重連後兩個 session 互蓋的驗收尚未做。驗收做法不變。 | 兩個 session 各跑 wh-1，兩份結果都讀得回來。 |
| MCPD-4 | 北極星:AI | P2 | ready | MCP 本機查詢：analysis-prod/mcp 停在 `f6c8d61`（落後 origin/main 23 commits）；2026-11-23 發現長時間運行的 MCP 程序在本機倉庫快取被清後一律回 `RELAY_OPERATION_FAILED`（`server.ts` 末段把未知例外吞成通用訊息），`/mcp` 重連後恢復。另 `preferCountry=TW` 問「公車站」曾失敗一次，未重現。 **2026-11-24**：mini-pulse-gis-mcp #118 已合 main（未知例外改帶「錯誤類別＋訊息」，已遮蔽路徑、連線字串、金鑰樣式字串）。 | (1) MCP 把未知錯誤原因帶出，不再吞成通用訊息；(2) 評估更新 analysis-prod 到 main。 (1) 已做；(2) 2026-11-24 晚已更新 analysis-prod 到 `abf50c9`（依本 session 紀錄，未讀回）；main 之後又多了 #120（兩國並排 `side:"right"`），所以仍落後 1 個 merge，要不要再更新另決定。 | 倉庫快取被清後的錯誤訊息帶原因（或自動重建快取）；analysis-prod 更新與否有決定。 |
| OWNV-1 | 底線:資安 | P2 | conditional | 站主限定 18 張表放在 R2 倉庫：MCP 開放他人使用前必須先處理。 | 使用者 2026-11-10 選「維持，只要外人拿不到」。Trigger：決定讓站主以外的人使用 MCP 之前。owner：使用者決定時程、Claude 執行。相關：站上 AI 接倉庫設計 [DESIGN.md](../../docs/features/site-ai-warehouse/DESIGN.md)（mini #1136，等站主 Q1–Q7）。First action：`wh_catalog.visibility` 欄要有真值（現在 713 列全是 `owner`，沒有鑑別力），引擎端依身分擋；站主資料包移到私有儲存。 | 非站主身分查不到這 18 張表，資料包不在公開 R2。 |
| WHDB-2 | 底線:備份 | P2 | blocked | WHDB-1 重發版的 S3 歸檔與 R2 舊版清理。 | 新版 `20261110T084641Z` 已切 latest；待使用者驗收後跑 pulse-data `archive_versions.py`（S3 留 latest＋上一版、刪 R2 舊版 `20261110T001615Z`）。Blocker：使用者驗收。 〔2026-11-22 實查 S3 `warehouse-archive/`：有 3 版（`20261117T101553Z` 9.4 GB、`20261119T011401Z` 9.4 GB，皆有收據；`20261121T100341Z` 當天上傳中、尚無收據），多的一版要等新版切換滿 24 小時後下一次封存才刪。11-19 第一次封存一次搬兩版共 18.8 GB，是日報「S3 一天 +16.7 GB」的來源（CloudWatch 晚一兩天反映）；11-20 另有 `flight-arc/` 8.0 GB。**舊版本到期規則已確認存在**（同日查 data-collectors `docs/aws-lifecycle-backups/2026-11-22-b8.json` 的 101 條規則：整個 bucket `noncurrent-expire-30d`、`warehouse-archive-expire-180d`、`tiered-cold-storage` 皆 Enabled），刪掉的舊版約 30 天後真刪，11-19 那批約 12-19 釋出；system-patrol 決策表「沒有舊版本到期規則」是過期說法，已改〕 **2026-11-23 過期查證**：「舊版本到期規則是否存在」：存在（bucket 規則 `noncurrent-expire-30d` 全 bucket 舊版本 30 天真刪，另有 `warehouse-archive-expire-180d`）；S3 日報用量約 158～159 GB、月增 +160%，主因是舊版本與 11-21／22 的大量寫入，TWL-18 的 68.5 GB 刪除屬同一件事。 | S3 有兩版、R2 只剩 latest。 |

## J. 前端技術債與效能

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| VPB-5 | 北極星:視覺 | P3 | ready | 視覺細節：日本交通事故 2025 z10 東京熱區飽和成一片白黃、死亡（粉紅）與受傷（橘）兩色難分；加拿大電廠 popup 標題圓點灰色但圖例太陽能黃色、太陽能與天然氣黃色接近；日本鳥獸保護區有效期間兩個日期黏在一起（「2018年10月17日2038年10月16日」）；NPRI popup 標題用地址不是設施名；國道模擬「Jump」鈕旁說明被擠成窄欄；分享網址只帶 `c=ie` 不帶座標時停在臺北不飛到愛爾蘭（選單選同一國也不飛）。 | 2026-11-12 正式站目視（v2.36.1，暗色底圖、桌機 1440 寬）；截圖在 `.gis-agent-system/projects/2026-11-12-vis-pack-batch1/`。各項改法有取捨的先給使用者看選項。 **2026-11-13 已修三項**（mini #1034，develop `535c4d2d`，未發版，畫面未驗）：(a) 鳥獸保護區兩個日期中間補「～」；(b) 國道模擬 Jump 說明可換行；(c) 分享網址只帶非台灣 `c=` 時開在該國、選單再選同一國也會飛（**行為改變**：原設計是網址不飛，等使用者確認接受）。這三項發版後目視。**剩三項**要先做選項給使用者看：日本交通事故死亡／受傷兩色太近；加拿大電廠 popup 圓點固定灰色、太陽能與天然氣黃色接近；NPRI popup 標題用地址。 **2026-11-16 v2.37.0 正式站目視**：(c) 只在帶 `v=1` 時生效；只帶 `?c=ie` 開在台灣是刻意設計（缺版本號就整組不採用），已更正 CHANGELOG 說明（mini #1056，VPB-19 已關閉）；(a)(b) 未目視。 **2026-11-30**：#1034 已隨 v2.37.0、#1056 已隨 v2.37.1 發布；(a)(b) 正式站目視仍未記錄。 | 每項修正或註明不改。 |
| VPB-8 | 北極星:好用 | P3 | ready | 手機版：衛星 popup 的「Open satellite encyclopedia」按了沒作用；手機也沒有衛星主控台入口。 | 〔站主 2026-11-30：拿掉手機版衛星百科按鈕（小修）〕 2026-11-13 正式站目視（390×844）：重現：底部抽屜搜尋 Yaogan → 打開 → 點地圖上的衛星。抽屜展開時按鈕被蓋住；用 DOM 直接按，百科卡沒出現（按鈕只呼叫 `satelliteConsoleStore.selectNorad`，百科卡掛在 `SatelliteConsole.tsx` 內，推測手機沒掛主控台）。「More」選單與底部抽屜都沒有主控台入口（`App.tsx` 註解「手機沒有 rail」），PR #533 的「手機版對比彈窗改成底部 sheet」因此走不到。抽屜收合後用真滑鼠點沒測。First action：按鈕沒作用是 bug，先修（手機要嘛能開百科卡、要嘛不顯示按鈕）；**手機要不要有主控台入口待使用者決定**。證據 `.gis-agent-system/projects/2026-11-13-vis-pack-batch2/RESULT.md`（`VP-2-mobile-*.png`）。 **2026-11-16**：百科按鈕已修（#1036），手機主控台入口與百科卡版面待使用者決定。 **2026-11-16 v2.37.0 正式站目視**：手機百科卡可開可關（通過）；版面偏右（左 64px、右 8px）、底緣貼抽屜，併入本列的百科卡版面待決。 | 手機上按鈕有作用或不出現；入口去留有使用者決定。 |
| VPB-13 | 北極星:視覺 | P3 | ready | 正式站目視第二批的其他小問題（內部代碼、用語、配色）。 | 2026-11-13 正式站目視（v2.36.2，英文介面），證據 `.gis-agent-system/projects/2026-11-13-vis-pack-batch2/RESULT.md`。**內部代碼與用語**：山屋 popup「osm_overpass · Tier 5」；機場 popup「not covered by the border_airport_snapshot collector」；轉運站顯示模式按鈕「Mapbox points」；山域事故 popup「Source information pending」；手機底部抽屜標題「圖層與搜尋」是中文；圖層搜尋「1 result found」用襯線字體；日本醫療圈英文圖例有一大段中文（來源日期、全國來源列…），和下方英文說明重複；日本長照 popup 標題壓到關閉鈕。**配色**：山域事故兩種灰色（Weather, rockfall, animals／Other / unknown）幾乎一樣；港口三種紫色（客運、渡輪、離島交通）難分；台鐵 z≥10 小站灰色空心圈在暗底很淡；高鐵橘點接近捷運文湖線棕點，台鐵／高鐵／機場又沒有圖例（manifest `legend: null`，既有取捨）。**其他**：按 All off 後事故 popup 與選取圈殘留；INTEL 點卡片後地圖飛過去但沒有標記；「富查伊拉嚴重車禍」標成 IN（印度），是否定位錯待查；日本長照 PMTiles 冷啟動約 10 秒才出點（SwiftShader 下量到，真機待確認）。First action：內部代碼與用語直接改；配色有取捨的先做選項給使用者看。 | 每項修正或註明不改。 |
| VPB-16 | 北極星:好用 | P3 | blocked | 地下水井 popup 只畫 24 小時趨勢圖，資料裡的 24 小時變化值（例 -0.05）沒有顯示成數字。 | 2026-11-13 從 VPB-4 拆出。Blocker：owner decision（要不要顯示數字）。 | 使用者決定後照做或註明不顯示。 |
| VPB-23 | 北極星:好用 | P3 | ready | popup 來源列「Source information pending」的剩餘範圍（VPB-20 #1058 之後）。 | 2026-11-16 從 VPB-20 拆出：(1) `sourceFooterCoverage.test.ts` 的基準清單還有 433 層在屬性全空時會顯示待補（多數 feature 自帶來源欄，實際受影響層數未算）；(2) `indicators`、`socioeconomic`、`spatialEconomy` 共用面板未補（後兩層在 `InfoModal.tsx` 有來源句可引用）；(3) 4 層在測試環境無法渲染、沒掃到：`busCrowdingSim`、`busCrowdingSimVehicle`、`freewayTdcsSim`、`transitAccessGrid`。**注意**：#1058 合併後，其他開著的新圖層 PR 要先合 develop 再重跑 CI，可能被這支新測試擋下（基準清單只能刪不能加）。First action：先算 (1) 實際受影響層數。 **2026-11-16 v2.37.1 正式站目視**：觀光三層（活動、景點、餐廳）popup 底部仍顯示「Source information pending」，列入本列剩餘範圍。 | 基準清單縮到只剩確認自帶來源欄的層；三個共用面板與 4 層有出處或註明理由。 |
| VPB-29 | 底線:資料正確 | P3 | ready | 海巡據點資料品質：1 筆 `address` 欄填的是市話；1 筆 popup 標題是地址而不是單位名稱。 | 2026-11-16 v2.37.1 正式站目視發現（資料品質，非個資）。First action：查這兩筆的原始資料，決定在 pipeline 修正或在 popup 處理。 | 兩筆修正或註明不改。 |
| VPB-32 | 北極星:好用 | P3 | ready | 釘選國家沒有上限提示：釘第 4 個國家按了沒反應，畫面沒有「最多 3 個」之類訊息（2026-11-24 正式站看圖驗收，報告第 10 節）。 | First action：釘選選單在已滿 3 個時，第 4 個項目改為停用並顯示白話提示；補 en／ja 譯文。 | 釘第 4 個時有明確提示，不是無反應。 |
| VPB-33 | 北極星:好用 | P3 | ready | 手機兩國切換（A／B）切到 B 時，是該國預設視角（英國 z4.8），不是分享網址指定的倫敦 z10；是否為「各國記住自己位置」的設計未確認。 | First action：先確認設計意圖（查比較模式程式與 `features` 文件）；若非刻意，切換時套用分享網址的右圖視角。 | 設計意圖寫明；非刻意則手機切 B 時落在分享網址指定的視角。 |
| VPB-34 | 北極星:視覺 | P3 | ready | 統計分頁英文介面，主題列的中文副標在標題折兩行時被截成「人…」「政…」「住宅與…」。 | First action：統計主題列在 en／ja 介面不顯示中文副標，或改為可折行不截斷。 | en 介面統計主題列副標不再被截成一個字。 |
| VPB-35 | 北極星:兼容 | P3 | ready | 圖釘軌按鈕（`Locations`）的無障礙標籤在中文介面仍是英文。 | First action：標籤改走翻譯鍵，補 zh-TW／en／ja。 | 三語介面該按鈕標籤都是當前語言。 |
| VPB-36 | 北極星:視覺 | P3 | ready | 沉降、特區等 popup 的英文副標被右上關閉鈕壓到。 | First action：popup 標題區右側留出關閉鈕寬度（共用 popup 樣式，依 design-system spec）；沉降、特區兩層實測。 | 英文副標長度再長也不被關閉鈕遮住。 |
| VPB-37 | 北極星:好用 | P3 | ready | 印尼宗教場所 popup 的「地區」與「縣市」幾乎重複（「Jakarta Timur」對「Kota Administrasi Jakarta Timur」）。 | First action：確認兩欄資料來源，重複時只顯示一欄（印尼 popup 規格，與 #1240 同處）。 | 宗教場所 popup 不再出現幾乎相同的兩列。 |
| VPB-38 | 北極星:好用 | P3 | ready | 有熱區的點層（地名、橋梁、學校、醫療等）：單點要放大到約 z10 才出現，但圖例只寫熱區起始縮放，使用者不知道何時看得到單點。 | First action：圖例說明補一句單點出現的縮放；共用規格處理，不逐層補。 | 這類圖層圖例同時寫明熱區與單點的起始縮放。 |
| VPB-41 | 北極星:好用 | P3 | ready | 網址帶 `p.policeStationOpacity`／`p.policeStationScale` 沒生效，原因未查（v2.36.0 發版後記下、未登記，2026-11-30 補登記）。`src/data/layerParamsSpec.ts` 有這兩個參數；後續版本是否已修未查證。 | First action：正式站開帶這兩個參數的網址，看滑桿與畫面是否套用；不生效再查分享網址還原 `p.*` 的流程（對照 mini #1142）。 | 網址參數能還原兩個滑桿，或查明原因。 |
| POPSRC-1 | 底線:授權 | P2 | ready | popup 來源搬到圖層「說明・來源」後的剩餘 141 種 popup：圖層側找不到機關＋授權，popup 仍保留一行來源（清單在程式常數 `POPUP_SOURCE_PENDING`）。分兩類：(a) 約 82 種 popup 逐筆讀資料欄位、沒有授權常數（日本 47 種：水資源、自然公園、醫療、照護等；福利 9 種；Global Fishing Watch 5 種；橋梁、養殖、全國比較統計 `regionalStatistic`）；(b) 59 種 popup 本身也沒寫任何來源（法院、檢察署、停車場、測速照相、日本鐵道與學校等）。 | 2026-11-23 站主決定 popup 只放必要資料、來源與說明放圖層側，先補圖層側才可拿掉 popup 來源（mini 分支 `feat/popup-source-to-layer-info`，來源表 `src/data/layerSourceInfo.data.ts`）。First action：逐層查機關、資料名稱、授權與連結（pulse-data 登記簿、analytics data-catalog md、原始下載頁），查得到的補進來源表並從 `POPUP_SOURCE_PENDING` 移除，查不到的列出原因先給站主看。與 VPB-23（popup「來源資訊待補」剩餘範圍）有重疊，做時一併核對。 | `POPUP_SOURCE_PENDING` 只剩逐筆來源不同且整層無法歸納的層，每層註明理由；其餘 popup 不顯示來源列，圖層側有機關＋授權。 |
| AU-4 | 北極星:兼容 | P2 | ready | Make Three scenes portable to MapLibre embed. | Replace direct `MercatorCoordinate.fromLngLat` in 4 scenes (RealEstatePoints, TemperatureWave, OsmPowerLinesGlow, GfwV4Track; 2026-10-05) with `toMercator()` from `src/utils/coordinates.ts`. | Main and embed coordinate regression checks pass. [Architecture audit](../../docs/research/architecture-audit-2026-08-10.md) |
| GUI-3 | 北極星:好用 | P2 | blocked | 地址／地名搜尋：第一階段、門牌第二階段公開版已完成（見「已關閉（2026-11-23 收尾）」）；站主版門牌上傳卡住。 | Blocker：站主選方案。`upload-owner-private` 要求白名單 62 個私人檔全在本機且 sha 相符，本機只有 22 片門牌＋2 個；(a) 改上傳工具只核對指定檔（推薦）或 (b) 補齊 38 個舊檔。上傳後需站主登入主機重建 coral-private；未上傳前站主登入只會安靜查公開版。站主版產出在 `GIS/runtime/address-index/owner/`；設計正本 `GIS/.gis-agent-system/projects/2026-11-20-pulse-gap-fixes/address-stage2-DESIGN.md`。 | 站主版門牌分片上傳並重建 coral-private，站主登入查得到公開版沒有的門牌。 |
| LINESORT-2 | 北極星:好用 | P3 | ready | 嵌入頁與研究頁的線重疊點選仍是舊行為（LINESORT-1 只修了主地圖與兩國並排右圖）：`EmbedApp.tsx`、`ResearchApp.tsx`、`MainMapConnection.tsx` 各自取 `queryRenderedFeatures` 的 `[0]`，半透明線疊在一起時會選到下層。 | First action：把 `src/map/translucentLineHitOrder.ts` 的 `orderHitsByVisibleTop` 套進這三處的點選路徑（或改走 `gisHitCandidates`）；用兩條重疊的線在嵌入頁與研究頁各實測一次。 | 嵌入頁、研究頁兩條線重疊處點選取到畫面上層那條。 |
| RV27-3 | 北極星:好用 | P3 | conditional | JMA 時間軸 RPC（migration 488）在瀏覽器時鐘比伺服器快 60 秒以上時查不到資料。 | Trigger: 下次改 JMA 時間軸前端。Owner: mini。First action: 前端把 p_at 限制在伺服器回傳的 coverage_to 以內。 | 時鐘偏快的情境下仍有資料。 |
| RV-F039 | 北極星:視覺 | P3 | ready | 消防局／港口 3D 柱不跟圖例類別篩選（review F039，2026-11-06 修正輪暫緩：跨多檔）。 | First action: 讓 3D 柱的資料來源吃同一個 category filter（參考 2D 點層的 filter 寫法）。 **健檢 2026-11-08**：合併一列。 〔併入 RV-F045：發電機組光柱不跟圖例篩選，與 3D 柱同法一起做〕 | 圖例取消某類別後 3D 柱同步消失；有測試。 |
| RV-F026 | 北極星:視覺 | P2 | ready | 愛爾蘭 `ieOffshoreRenewables`、`ieSeabedSurveyCoverage` 缺點／面切換（map-layers V-5；review 2026-11-10 F026）。使用者 2026-11-10 選在 Mac 做。 | First action: analytics 產兩個 `_points.pmtiles`（每面一個面內代表點，z4–10），`build-public-assets-lock.py add` 後上傳 S3 deploy-assets，再在 `repPointLayers.ts` 登記（family `krData` 同類路徑）。 | 兩層有「樣式（點位／面）」選單，點模式可點出同一 popup；layerConsistency／golden 綠。 |
| RV-F022 | 北極星:好用 | P3 | blocked | R2 降雨 manifest 不含空圖觀測，空幀後仍顯示上一張雨量（review 2026-11-10 F022）。 | Blocker：上游 collector 要在 manifest 為空圖觀測加帶時間戳的標記（跨 repo 契約，上游先改）；之後前端選到空幀時隱藏。 | 空幀時段地圖不顯示舊雨量；有測試。 |
| RV-F079 | 底線:資料正確 | P3 | ready | gis-platform OPEN PR #235 的 mig 546 四個 DROP 缺 IF EXISTS（review 2026-11-10 F079）；該 PR 屬他 session，本輪未碰。 | First action: 在 #235 分支補 `IF EXISTS` 或於該 PR 留言交接，套用前完成。 | #235 合併前 DROP 皆可重跑。 |
| AU-8 | 北極星:開發系統 | P2 | ready | Give the shipped food-price monitor feature a proper documentation home. | Add the four feature documents and point this index to it. | README/backlog/changelog/handoff exist and match runtime scope. |
| TRAIL-1 | 北極星:效率 | P2 | ready | 候選：過去日期的軌跡改讀每日檔，只有今天走 RPC。 | 公車過去日期改讀 S3／R2 每日檔（`trails/bus/<date>.arrow` 已有，S3 缺 10-01）；查船舶、航班、觀光接駁有沒有同樣每日檔。先調查再出方案給使用者（使用者 2026-11-09：「可以優化也最好」）。 〔併入 AR-14/15：船與公車軌跡改讀 CDN 加工檔，與過去日期改讀每日檔同一題〕 | 方案經使用者同意後實作；過去日期不再打 RPC。 |
| SBE-5 | 北極星:效率 | P2 | ready | `get_alert_series_24h`（告警 24h 序列）、`get_er_wait_total_14d`（急診 14 天）改預算表；衛星分類表與 `p_entity_type` 函式慢的原因待查。 | 照 R1–R5（docs/supabase-optimization.md §0）出 gis-platform migration。 〔併入 SAT-PERF-1：衛星分類 view 讀取偏慢，與 SBE-5 同屬 RPC 預算表改造〕 | 冷快取 <300ms，pg_stat_statements 不再出現在慢查詢清單。 |
| FB-014 | 北極星:視覺 | P3 | ready | 〔bloom-experiments〕BE-2 抽通用 GlowLinesScene primitive | 原檔：[bloom-experiments](../../docs/archive/2026-11-09/features/bloom-experiments/backlog.md)。依據：src 無 GlowLinesScene | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-015 | 北極星:視覺 | P3 | ready | 〔bloom-experiments〕BE-3 面 rim glow 改 Three.js additive 版 | 原檔：[bloom-experiments](../../docs/archive/2026-11-09/features/bloom-experiments/backlog.md)。依據：未見實作 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-016 | 北極星:視覺 | P3 | ready | 〔bloom-experiments〕BE-4 Bloom palette 系統（glow/palettes.ts） | 原檔：[bloom-experiments](../../docs/archive/2026-11-09/features/bloom-experiments/backlog.md)。依據：src 無 glow/palettes | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-017 | 北極星:視覺 | P3 | ready | 〔bloom-experiments〕BE-5 光暈核心／衰減半徑開 uniform 讓 slider 控制 | 原檔：[bloom-experiments](../../docs/archive/2026-11-09/features/bloom-experiments/backlog.md)。依據：未見實作 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-018 | 待討論 | P3 | ready | 〔bloom-experiments〕BE-8 bloom 版取代原生視覺上線（發電廠、輸電線） | 原檔：[bloom-experiments](../../docs/archive/2026-11-09/features/bloom-experiments/backlog.md)。依據：需使用者決定；未見 PR | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-024 | 北極星:效率 | P3 | ready | 〔byok-chat〕BC-5 police_stations_20260626 日期戳 URL 改讀 manifest／latest | 原檔：[byok-chat](../../docs/archive/2026-11-09/features/byok-chat/backlog.md)。依據：src/research/policeIsochroneOwnerDataset.ts 等仍引用日期戳檔名 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-041 | 北極星:兼容 | P3 | ready | 〔embeddable-map〕EM-12 Protomaps 字型／sprite 自託管 | 原檔：[embeddable-map](../../docs/archive/2026-11-09/features/embeddable-map/backlog.md)。依據：basemapStyle.ts 仍指 protomaps.github.io | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-048 | 北極星:好用 | P3 | ready | 〔environment-statistics〕MedicalStatisticsGroupControls 拒絕訊息固定「請先調整年份」措辭不精確 | 原檔：[environment-statistics](../../docs/archive/2026-11-09/features/environment-statistics/backlog.md)。依據：未查到修正；小 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-067 | 底線:資料正確 | P2 | ready | 〔imagery〕IMG-rain-history-label 雨量 2026-06-05 前日期顯示「無資料」而非 0 | 原檔：[imagery](../../docs/archive/2026-11-09/features/imagery/backlog.md)。依據：未見對應 PR | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-120 | 底線:資料正確 | P2 | ready | 〔pla-activity〕PA-10 單日模式遇資料斷層整片空白，需 fallback 或明示無資料 | 原檔：[pla-activity](../../docs/archive/2026-11-09/features/pla-activity/backlog.md)。依據：未見 PR；符合「缺資料不當 0」原則 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-130 | 底線:資料正確 | P2 | ready | 〔statistics-comparability〕醫療 PARTIAL、住宅 STALE、年度錯配的可見說明 | 原檔：[statistics-comparability](../../docs/archive/2026-11-09/features/statistics-comparability/backlog.md)。依據：未見 PR | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-135 | 底線:資料正確 | P2 | ready | 〔tourist-shuttle〕TS-2 GPS 點與路線距離 gate（>500m fallback） | 原檔：[tourist-shuttle](../../docs/archive/2026-11-09/features/tourist-shuttle/backlog.md)。依據：未見 PR | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-153 | 北極星:開發系統 | P3 | ready | 〔viz-library〕2 合併三份重複 sparkline 成共用 SVG 元件 | 原檔：[viz-library](../../docs/archive/2026-11-09/features/viz-library/BACKLOG.md)。依據：與 chart-hover-tooltip「TimeseriesSparkline 收斂」同一件事，建議合一列 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| VIZ-3 | 北極星:視覺 | P2 | ready | 配色第三階段：前兩段沒涵蓋的層。 | 剩 15 個面、2 個點、約 24 支 hook 寫死暗色、手寫圖例、淡底圖 44 個共用色層與約 73 個自繪點層；第一、二段截圖只驗過 4 層。 | 上述各類有處理或登記例外，暗／淡底圖抽樣截圖。 |
| VIZ-12 | 北極星:視覺 | P3 | ready | 多年份並排：村里層開放。 | 需要簡化的村里邊界檔放 R2 後才能開放；目前村里層不提供並排。First action：產簡化村里邊界、量檔案大小與載入時間。 | 村里統計層可開多年份並排，載入時間可接受。 |
| VIZ-13 | 北極星:視覺 | P3 | ready | 多年份並排：區名補縣市。 | 目前只顯示鄉鎮名，同名鄉鎮（例如兩個「東區」）分不出來；需要鄉鎮→縣市對照。 | 並排視窗的區名帶縣市，同名鄉鎮可分辨。 |
| VIZ-14 | 北極星:視覺 | P3 | ready | 多年份並排：鍵盤逐區選取。 | 目前只能滑鼠移入或點選；補鍵盤逐區移動與選取。 | 只用鍵盤可逐區選取並看到各期數值。 |
| VIZ-15 | 北極星:視覺 | P2 | ready | 統計資料目錄過期與逾時：高負載時小圖載入逾時。 | 目錄 60 秒過期重抓＋每檔 12 秒逾時，機器負載高時並排小圖會逾時，主地圖也受影響。First action：重現並量測，檢討過期時間與逾時設定。 | 高負載下並排小圖與主地圖不再逾時，或逾時有明確提示與重試。 |
| VIZ-16 | 北極星:視覺 | P3 | ready | 多年份並排：存量型指標往年取月份規則檢討。 | 存量型指標（如人口占比）往年是否優先取與最新期同月份的資料，規則要檢討。 | 規則寫定並套用，圖上期別說明與取用月份一致。 |
| VIZ-17 | 北極星:視覺 | P3 | ready | 多年份並排：4 期時視窗下方留白。 | 勾滿 4 期時視窗下方仍有留白，版面要調。 | 4 期時版面填滿、無多餘留白（暗／淡底截圖）。 |
| VIZ-18 | 北極星:視覺 | P3 | ready | 比較模式 P2：靜態 PMTiles／GeoJSON 圖層分左右。 | 範圍與風險見 [compare-mode DESIGN](../../docs/features/compare-mode/DESIGN.md)「P2」。 | 靜態圖層可放左／右／兩側。 |
| VIZ-20 | 北極星:視覺 | P3 | ready | 比較模式：Agent（MCP）能設定側別與右側期別。 | P1 的 Agent 只作用在主地圖（左），不能設側別或右側期別。 | Agent 可把圖層放到指定側並設右側期別。 |
| VIZ-21 | 北極星:視覺 | P3 | ready | 比較模式：右圖另選底圖。 | P1 右圖沿用主地圖底圖。 | 右圖可選不同底圖。 |
| VIZ-22 | 北極星:視覺 | P3 | ready | 比較模式：古地圖左右不同年代。 | 目前古地圖只能放左／右／兩側，兩側同年代。 | 左右可各選不同年代的古地圖。 |
| VIZ-23 | 北極星:視覺 | P3 | ready | 比較模式：量測、右鍵選單、定位、Agent 結果、3D 圖層只在左側的行為。 | 這些功能在比較模式只作用在左側，要決定是否支援右側或在 UI 明示。 | 各功能在比較模式的行為有決定並落實。 |
| VIZ-24 | 北極星:視覺 | P3 | ready | 比較模式：只在一側的古地圖圖例加側別註記。 | 古地圖只放一側時，圖例沒寫是哪一側。 | 圖例標出左／右。 |
| VIZ-25 | 北極星:視覺 | P3 | ready | 比較模式：Esc 結束比較。 | 目前只有焦點在把手上時按 Esc 才能結束比較。 | 焦點在地圖或其他地方時 Esc 也能結束（不和其他 Esc 行為衝突）。 |
| VIZ-27 | 北極星:視覺 | P3 | ready | 點密度：疊在其他面量圖上的對比。 | 點密度疊在其他統計面量圖上時沒有對比處理（比例圓有空心圈），點可能和下層填色混在一起（mini #1016 已知限制）。 | 點密度疊在面量圖上暗／淡底都看得清楚（截圖）。 |
| VIZ-28 | 北極星:視覺 | P3 | ready | 點密度／比例圓：圖層順序。 | `beforeCircles()` 先找比例圓層；一層從點密度切比例圓再切回點密度後，新開的統計面可能蓋到點上。First action：改成取樣式堆疊中最底的比例圓／點層（mini #1016 已知限制）。 | 來回切換呈現方式後再開統計面，點仍在面之上（有測試）。 |
| VIZ-29 | 北極星:視覺 | P3 | ready | 點密度：「一點＝N」改用各期最大總量。 | 目前 N 只看本期（含細項）總量，換細項（例如年齡層）時 N 會變；人口類逐年不跨級距（mini #1016 與原規格不同處 1）。 | 同一層換期別與細項時 N 不變，圖例一致（有測試）。 |
| VIZ-30 | 北極星:視覺 | P3 | ready | 點密度層攔截下層點擊。 | 點密度把面量填色改成 visible＋透明度 0，可重疊模式下會攔下底下面量圖的點擊，由上層的面開 popup（mini #1016 與原規格不同處 2）。 | 開點密度時點擊下層統計面仍開下層 popup，或明訂行為並登記例外。 |
| VIZ-31 | 北極星:效率 | P3 | ready | 點密度：真機效能量測。 | 目前只在無 GPU 的 headless（SwiftShader）量過：鄉鎮戶籍人口 46,446 點、計算約 180 ms、主執行緒最長 18 ms、平移約 19 fps（非真機）；村里約 360 ms。 | 桌機與手機真機量計算時間與平移幀率，結果記錄，不足的開新列。 |
| LTT-1 | 北極星:好用 | P2 | ready | 長期時間條：1a（mini #1121，manifest `longTerm` 欄位）、1b（#1127，時鐘標記、火災事件點時間條、一次一條時間軸）已隨 v2.43.0 發布。 | 待查證：共機架次、全球事件的涵蓋期間查不到，未登記 `longTerm`。其餘圖層逐類登記見 `docs/features/longterm-time/STANDARD.md`。 | 查證涵蓋期間後登記 longTerm，或標明不適用。 |
| RCM-1 | 北極星:視覺 | P3 | ready | 樹高圖層 raster-color 寫法與 PRINCIPLES 對齊，並清掉 urban-heat-lst 的過時說法（原在未合併的 PR #762，2026-11-10 搬入）。 | 2026-10-30 查證：canopy（`overlayRegistry.ts` canopy 段）把 `raster-color-mix` 輸出正規化到 0–1（係數 6.375＝255/40、range `[0,1]`），stop 不是物理值，和 `.claude/memory/PRINCIPLES.md`「stop 一律寫物理值」不一致；地表溫度圖層用物理值（係數 51＝0.2 K×255）是對的。另外 `docs/features/urban-heat-lst/changelog.md` 還留著已被推翻的早期係數說法。First action: 決定 canopy 改成物理值寫法（mix `[255/k,0,0,min]`、range `[min,max]`、stop 寫公尺）或在 PRINCIPLES 登記例外；changelog 舊說法加註「已推翻，見 handoff.md」。 | canopy 改完後像素取樣驗收顏色與舊版一致（golden 通過）；PRINCIPLES 與實作一致；changelog 不再誤導。公式：gis-map-kit 卡 05-11。 |

## K. 產品舊決策（Monitor、情報等）

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| PH-2 | 底線:資料正確 | P2 | blocked | Decide what replaces the dengue card now that CDC removed its source. | 〔站主 2026-11-30：改成兩步——(1) 移除登革熱卡片（批次修）；(2) 查疾管署現行傳染病資料發布方式，找新來源（研究）〕 (P1→P2 2026-10-16: blocked on an owner decision.) Re-checked 2026-10-05: `Weekly_Age_County_Gender_061.csv` and the `aagstable-weekly-dengue` CKAN page both 404; CKAN search (dengue / 登革熱) returns only `dengue_ns1_clinics`. Owner decision among: scrape NIDSS ASP.NET form / ask CDC for the new location / retire the card and mount an A-grade candidate. **健檢 2026-11-08**：選：退卡／換來源；證據：10-05 複查 404。 | An owner decision plus either a working source or the card removed. Candidates: [public-health proposal](../../docs/archive/2026-10-16/proposal/monitor-tweaks-2026-08-21/public-health-proposal.md) |
| FB-070 | 底線:資料正確 | P2 | ready | 〔isr-satellite-monitor〕ISR-MON-4 twmain_12nm 是否含附屬島嶼 | 原檔：[isr-satellite-monitor](../../docs/archive/2026-11-09/features/isr-satellite-monitor/backlog.md)。依據：待使用者決定 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-103 | 北極星:開發系統 | P3 | ready | 〔monitor-split〕MS-7 沙盒 DEFAULT_LAYOUT 未同步二版座標 | 原檔：[monitor-split](../../docs/archive/2026-11-09/features/monitor-split/backlog.md)。依據：不阻塞，但重設會拿到舊版；小 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-125 | 底線:資料正確 | P2 | ready | 〔road-congestion〕RC-2 保留「最新可得快照」clamp 或改嚴格 slot | 〔站主 2026-11-30：照推薦，保留最新可得快照並標時間（小修）〕 原檔：[road-congestion](../../docs/archive/2026-11-09/features/road-congestion/backlog.md)。依據：owner decision | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-182 | 北極星:好用 | P3 | ready | 〔main-site-ai-gis-roadmap-2026-09-05〕F1 圖層收藏與已開啟管理 | 原檔：[main-site-ai-gis-roadmap-2026-09-05](../../docs/proposal/main-site-ai-gis-roadmap-2026-09-05.md)。依據：與 byok-chat backlog BC-2（收藏）同一件事；BC-2 不在正本 BACKLOG；併入 BC-2 新列 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| GNEWS-3 | 底線:資料正確 | P2 | ready | 國際新聞收集器 #230 部署後的資料庫筆數與 GDELT 游標尚未補驗（pulse-host 的 Cloudflare 登入過期，當下無法連線查）。 | 登入恢復後唯讀查：`intel` 候選表近 24 小時筆數是否恢復、被拒的單筆是否以 pending＋原因寫入、游標是否前進、約 6～7 輪是否追平。同時列在 PROJECTS「有期限的事」。 **2026-11-30**：資料庫仍未補驗（要連 pulse-host 或正式庫唯讀查）。旁證：VM 巡檢 11-26 報告寫 global_events 停寫與日報旗標「自行恢復、原因未查」，11-27～29 報告未再出現 global_events；PROJECTS 期限改 12-03。 | 筆數與游標回到每小時正常，日報不再標 global_events 疑似停止。 |
| GNEWS-5 | 北極星:效率 | P3 | ready | 國際新聞新視窗 RPC 效能：冷快取第一次呼叫偏慢（2026-11-24 量測：31 天約 1.2–1.5 秒、7 天約 0.6 秒；套 568 後首呼 415 ms），超過 R1 的 300 ms 目標（舊 `get_global_event_candidates_window` 每頁約 500 ms 是原問題）。另 568 新增的雜訊判定單獨分析時是全表掃描（約 5.7 萬列），資料量變大後要再量。 | First action：對新視窗 RPC 跑 `/check-rpc`，依 supabase-optimize 評估 pre-aggregate；並記下 5.7 萬列的基準，之後每月量一次。（每月期別檔本身已完成，見已關閉 GNEWS-5a；掛到介面見 GNEWS-6。） | 冷快取每頁 <300 ms；全表掃描的判斷在資料量 2 倍時仍 <1 秒。 |
| GNEWS-6 | 北極星:好用 | P2 | ready | 國際新聞每月回看要掛在介面哪裡：2026-09、10、11 月檔已在 S3 與公開空間，但前端還沒讀（#1225／#1238 只做產檔程式）。 | 〔站主 2026-11-30：選甲，時間範圍選單加「每月回看」；月檔產生已完成（#1225、#1238、#1242），前端 `src/data/globalEventMonths.ts` 只有檔名函式、尚未接 UI〕 First action：前端讀 `https://data.itsmigu.com/site/static-rpc/get_global_event_month_YYYYMM.json`，接長期時間條（LTT-1）。 **2026-11-30**：月檔排程有在跑：公開空間 `202610.json` 更新於台北 11-26 04:30、`202611.json` 更新於台北 11-29 04:30（`pulse-facts url`）；`202612.json` 尚 404（12 月未開始）。 | 站主選定掛法；介面可選月份並顯示該月事件。 |
| GNEWS-8 | 北極星:好用 | P3 | ready | 圖例「藏了幾件雜訊」的數字，新舊兩種查詢口徑不同（新精簡查詢的雜訊判定在 568 改為看全部可見版本；舊查詢的算法細節本次未查證），同一時段兩種模式的數字可能對不上。 | First action：對同一時段兩種查詢各數一次，確認差異來源；決定是統一口徑，還是在圖例寫明口徑。 | 同一時段切換查詢模式，圖例雜訊數一致或有明確說明。 |
| GNEWS-10 | 北極星:好用 | P2 | in_progress | 國際新聞「可能有關聯」的方法論：Fable 5.2 於 2026-11-30 評估，結論是缺少跨小時的「故事」單位、網頁只能兩兩互比字面，真正漏連率沒有人量過（58/145 是分層抽樣，不是召回率），0/15、0/32 的誤連樣本太小。建議把關聯分五種：同一件事的多則報導（合成一點）、同一故事的後續（虛線）、同一行為者（點選才亮）、同主題同區域（用篩選）、因果（不用規則判斷）。**站主 2026-11-30 決定**：(1) 先做離線實驗、不改網站；(2) AI 先標記，站主抽 50 組複核；(3) 五種分類先當方向與標記標準，合點與收集器改動等實驗數字出來再決定；(4) 語意相似版用 OpenRouter（跑之前先估費用給站主看）。 | **2026-11-30 實驗結果**（analytics 分支 research/gnews-story-linking，`docs/topic-research/gnews_story_linking/results_round2.md`；AI 盲標、雙標 κ 0.93，站主 50 組複核未回）：第二輪用凍結設定、新種子只評一次：語意版（gemini-embedding-001，cosine ≥0.87、同國或同分類 ±48h）精準 100%（100 組，95% 下緣 96.3%）、大團純度 5 團皆 100%、事件層級召回 69.5%（現行虛線 42.4%）；現行點選加亮（含共同實體）最大團 1,111 件、純度 0%；IDF 加權與組合版大團純度不過。**站主 2026-11-30 決定**：改用語意版；相似新聞合成一個圈，報導越多、越廣圈越大；現在就開始做（三個 repo，migration／部署／合併仍逐一拍板）。**畫面 2026-11-30 拍板**：用 A 版（成員收進琥珀色圈、點圈列出報導並展開成員；原型 mini 本機分支 feat/gnews-story-circles-proto，截圖 ~/Desktop/Pulse圖片/2026-11-30_國際新聞故事圈/）；全球視角只畫 3 則以上的故事，放大後全部顯示。First action：寫跨 repo 計畫（collector 算向量與語意連結 → gis-platform 存連結表＋保留期限 → mini 圈圈呈現），先做上游。 | 誤連 ≤2%（約 150 條中 0–1 錯）、召回比現行高 15 個百分點以上、最大故事 ≤50 件；兩輪調整增幅 <5 個百分點就停。 |

## L. 內容（部落格、挑戰日、歷史研究）

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| SEO-4 | 北極星:好用 | P2 | waiting_external | 社群分享預覽圖。 | 需要一張 1200×630 站圖（`public/` 目前沒有適合的），到位後補 og:image 與 `twitter:card=summary_large_image`。 | 分享連結出現預覽圖。 |
| BLOG-1 | 內容:部落格 | P2 | conditional | 持續把 Threads 開發日記改寫成 `/blog/` 長文（SEO／AEO）。 | 2026-11-08 改寫：使用者 10-24 決定 Flight Arc 不寫進 Pulse 筆記（article-plan C1 已標「不寫」），且說先觀察效應、暫停一般長文；目前只照 30 天地圖挑戰產文（使用者發完 Threads 後）。Trigger: 使用者說恢復寫一般長文。D／E／H 三篇主題 id 待定。流程照 `.claude/skills/blog-writing/SKILL.md`。 **健檢 2026-11-08**：暫停中；證據：11-08 改寫。 | 新文章在 sitemap 與 llms.txt 登記、正式站文章頁 200；進度與清單在 [`docs/features/blog/article-plan.md`](../../docs/features/blog/article-plan.md)。 |
| HIST-4 | 內容:挑戰日 | P2 | ready | Day 6 發版與發文收尾。 | Trigger 已成立：Day 6 隨 v2.26.0 發版（2026-11-07 正式站實測 v2.26.1）。First action：在正式站用拍攝模式重拍 6 張，補 Threads 草稿（`day06-vintage-threads-draft.md`）的網站連結，確認草稿〔待確認〕項（錦町／柳町／綠町部分比對）。 | 正式站可見 Day 6 四層與古地圖（非站主），貼文發出。 |
| SEO-5 | 內容:部落格 | P1 | verifying | 讓 Google／Bing 開始收錄正式站。 | 2026-10-17 已完成：#609 隨 v2.9.0 上線；Search Console 以「網域」資源驗證 `itsmigu.com`（Cloudflare 自動加 TXT，勿刪 `google-site-verification` 紀錄）、提交 sitemap（找到 3 個網址）、首頁已要求建立索引（Google 上次檢索為 2026-09-20 的空白首頁）。Next: 約 2026-10-31 查 `site:` 與 Search Console「網頁」報表；Bing 可從 Search Console 匯入（選做）。 **健檢 2026-11-08**：使用者看 Search Console；證據：10-31 檢查日已過。 | `site:mini-taiwan-pulse.itsmigu.com` 出現首頁與語言版本。報告 §3 |

## M. 文件與 repo 衛生

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| G14-1 | 北極星:開發系統 | P3 | ready | G-14 維運 vs 產品提案（`.gis-agent-system/projects/2026-11-20-pulse-gap-fixes/G14-ops-vs-product-PROPOSAL.md`）。 | 站主 2026-11-23 決定：巡檢接手可自動看的 16 條；PROJECTS 分維運／產品兩區；不固定產品日；月度量化只留巡檢能自動調查的項目；不設產品比例目標。實作未開始。First action：依決定改 PROJECTS 分區並把 16 條交給 system-patrol。 | PROJECTS 分維運／產品兩區；巡檢能自動看 16 條。 |
| DOC-AUDIT-1 | 北極星:開發系統 | P3 | ready | 8 個 feature 資料夾沒有實質 README、73 個過期資料夾要標 `historical` 或更新。來源：docs/audit/weekly/2026-W49.md（🟡11、12；報告所列「PROJECTS 4 列過期期限」已於 2026-11-30 處理，見 PROJECTS） | First action：列出 8＋73 個資料夾給站主挑，先補 8 個 README。 | 8 個 README 補齊；73 個資料夾各有標記。 |
| HYG-1 | 北極星:開發系統 | P3 | ready | 9 個超過 14 天未 push 的本地分支要分類處理（CCTV-URL-1 已另列）；5 個超過 5 MB 的追蹤檔決定是否搬 R2。來源：docs/audit/weekly/2026-W49.md（🟡13）；worktree 與暫存清理另見 CLN-1。 | First action：照清理規則分類（merge-base、cherry、獨有資料）後列給站主；大檔搬 R2 須站主決定。 | 9 個分支各有處置；5 個大檔有決定。 |
| CLN-1 | 北極星:開發系統 | P3 | conditional | 清理（皆等站主同意才動）：已合併 worktree（`i18n-loading` 停在本機分支 `preview/address-search-d2`、`addr-search-a`、`address-search-doorplate`、`fix-med-popup`、`longterm-1a`、`longterm-1b`、`i18n-stats-disclosure`）；`/private/tmp/claude-501/addr_lic`（約 705MB 縣市原始檔）；`GIS/runtime/warehouse-store-ukjp1*`。 | Trigger：站主同意。Owner：Claude。First action：照清理流程分類、備份後 mv 到 ~/.Trash。 | 上述 worktree、目錄清掉且無遺失的未合併工作。 |
| ROAD-1 | 北極星:開發系統 | P3 | ready | roadmap G28／G30／G34 狀態與 PROJECTS 未對齊（HANDOFF 項目 12 第 5 步未做）。 | 在 `.gis-agent-system` 改 candidates frontmatter 與總表（本 repo 不改）。 | 三個 candidate 狀態與 PROJECTS 一致。 |
| BK-1 | 底線:備份 | P3 | ready | `GIS/_worktree-backups/` 超過 30 天的資料夾丟垃圾桶。 | 逐資料夾確認沒有仍被引用的成果（例如 THCTS、water1944 研究在 2026-11-06 資料夾，見 HIST-3），mv 到 `~/.Trash`。與 CL-5 一起決定。 | 只留 30 天內或有引用的資料夾。 |
| Unrouted-platform-programs | 北極星:開發系統 | P2 | blocked | Keep active programs without a feature backlog discoverable. | owner decision: 2026-10-05 check found water `BL-6/8–23`, climate/terrain `MC-*` and road coverage `CV-*` have no findable canonical plan in develop — re-home or drop them. Monitor `MO-4/7/8/12/14` live in `docs/proposal/monitor-v2-plan.md`; satellite `SAT-3/7/8A` in `docs/features/satellite-console-restyle/proposal.md`. **健檢 2026-11-08**：建議直接宣告封存那批 ID；證據：10-05。 | Every listed program ID resolves to an existing canonical doc. `docs/proposal/monitor-v2-plan.md`, `docs/features/satellite-console-restyle/proposal.md` |
| CL-3 | 待討論 | P3 | conditional | Decide the fate of the parked POC draft PRs. | Still all OPEN on 2026-10-05: pulse #425 CCTV/YOLO, #426 intl media, #427 news location, #428 AR-11e legacy RPC (R2 CORS now answers, see AR-11e); collectors #116–#121; gis-platform #126–#128 (all three must renumber migrations); mcp #27. Merging to collectors deploys to production. Trigger: owner（使用者）決定有空檢視 POC 草稿時，或這些 PR 阻擋 collectors／gis-platform 的 migration 編號時（not_before：無）。First action: owner 逐個判斷 14 支 PR「完成並依 upstream-first 合併／關閉並保留分支」，先從 gis-platform #126–#128 的 migration 重編號開始。 **健檢 2026-11-08**：另有 mini #762、#829 非 draft 舊 PR 掛著；證據：mini #425 已 MERGED 10-17（文件仍列 OPEN）；#426–#428、gp #126–128、collectors #116–121、#87、MCP #27 仍 draft。 | Each PR is either finished and merged in upstream-first order or closed with its branch kept as archive. |
| G021 | 北極星:開發系統 | P3 | ready | Align gis-platform's gis-wiki submodule. | Submodule pin `ad6fa4d` is 5 commits behind gis-wiki main `6b9fbe0` (local refs, 2026-10-05); bump it in gis-platform. **健檢 2026-11-08**：證據：11-08：gp main 仍指 ad6fa4d，wiki main f221dcf。 | Superproject points to approved gis-wiki main commit. |
| CL-6 | 北極星:開發系統 | P3 | ready | Preserve the untracked GFW freshness investigation note. | Still untracked on 2026-10-05: `data-collectors/docs/investigations/2026-09-18-gfw-freshness.md` (origin/main has only `2026-09-18-gfw-safe-publish.md`; copy also in the backup folder). Commit it with the next code change to collectors, because a docs-only merge would trigger a production redeploy. **健檢 2026-11-08**：證據：collectors origin/main 仍只有 gfw-safe-publish.md。 | File is tracked in data-collectors main. |
| CL-7 | 北極星:開發系統 | P3 | ready | Resolve the analytics ADR number collision. | The collision is now committed on analytics origin/master (2026-10-05): `0005-jp-height-grid-contract.md` (835edf90, 2026-09-20) and `0005-historical-flight-trails-static-detail.md` (ed3886e0, 2026-10-04). The highest number is 0008. Renumber the later file to 0009 and fix the links that point to it. **健檢 2026-11-08**：證據：origin/master 仍兩個 0005。 | No duplicate ADR numbers in analytics `docs/adr/`. |
| FB-099 | 北極星:開發系統 | P3 | ready | 〔layer-manifest〕LM-UPSTREAM-DOC-1 analytics _pending_source_urls.md 清掉舊 fire catalog 路徑 | 原檔：[layer-manifest](../../docs/archive/2026-11-09/features/layer-manifest/backlog.md)。依據：analytics _pending_source_urls.md 仍有 fire_hydrants.md 引用；小 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-151 | 北極星:開發系統 | P3 | ready | 〔vessel-watch〕VZ-11 RPC audit 補登 get_vessel_zone_daily、analytics maritime_boundary catalog 過時 | 原檔：[vessel-watch](../../docs/archive/2026-11-09/features/vessel-watch/backlog.md)。依據：supabase-rpc-audit-2026-04-09.md 無 get_vessel_zone_daily（catalog 那半未見「尚未建表」字樣，可能已修）；小 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| FB-178 | 北極星:開發系統 | P3 | ready | 〔cctv-finetune-roadmap-2026-09-29〕收集結束後 bootout launchd plist（stopAfter 10-21） | 原檔：[cctv-finetune-roadmap-2026-09-29](../../docs/research/cctv-finetune-roadmap-2026-09-29.md)。依據：2026-11-09 launchctl list 仍見 com.migu.cctv-training-collect 已載入（未執行中）；小；收集程式在 ~/cctv-collector | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| DCAT-1 | 北極星:AI | P3 | ready | analytics `docs/data-catalog` 補登：圖書館座位（tpml_seat，librarySeats）、急診（erHospital）、環境即時 4 層；補完把 manifest upstream 升 verified。 | 查證 2026-11-09：librarySeats、erHospital 仍 `pulse_only`；incineratorEmissions、waterEffluentLive、cemsStackLive 等仍 `catalog_missing`（第 4 層未逐一對應）；行道樹 7 份已 verified（已關）。原文：[culture-layers](../../docs/archive/2026-11-09/features/culture-layers/backlog.md)、[environment-layers](../../docs/archive/2026-11-09/features/environment-layers/backlog.md)、[er-hospital](../../docs/archive/2026-11-09/features/er-hospital/backlog.md)。 | 各層 catalog .md 進 analytics、manifest upstream 改 verified。 |
| DCAT-2 | 北極星:AI | P3 | ready | 30 天地圖挑戰 Day 4–9 共 15 層仍 `catalog_missing`，資料來源面板顯示 Pending：mapchallengeDay04Population、Day04Facility、Day04Overlap、Day04ScaleTcCh、Day05SeaView、Day05SeaViewRuns、Day06Coast、Day06Taipei1932、Day06Temples1921、Day06Lighthouses、Day08Access、Day08Parks、Day08Sites、Day08Plan1955、Day09UrbanRural。 | 照 Day 17 做法（analytics #405＋mini #1092，2026-11-18）：逐層核對 pipeline 實際讀的檔，缺的 catalog md 新建、既有的補 `used_by_pulse_layers`，analytics 先合 master（自動同步 Supabase），再把 manifest upstream 改 `pulse_only`＋`derivedFromDatasets`＋`derivationType: "custom"`，processing／note 原文保留。 | 15 層在資料來源面板不再顯示 Pending，上游 dataset 卡片可展開；每個 id 都在 analytics catalog。 |
| DCAT-3 | 北極星:AI | P3 | ready | 世界圖層衛星夜光 `gibsNightLights`（NASA GIBS WMTS）仍 `catalog_missing`；pulse-data 登記在 `_no_upstream.yaml`。 | 決定要新建 GIBS VIIRS Night Lights（2012／2016）與 Black Marble 2016 的 catalog 條目並橋接，或改 `pulse_only` 並寫明「外部即時圖磚、無本地正本」。可與 2026-11-18 新建的 `black_marble_vnp46a4` 條目對照。 | 面板不再顯示 Pending，說明與 pulse-data 登記一致。 |
| DCAT-4 | 底線:授權 | P3 | ready | analytics 條目 `national_park_boundaries` 與 Day 17 實際讀的檔不一致：Day 17（真正的黑夜保護區排名）讀的是步道 pipeline 的中繼檔，不是該條目的 processed 檔，兩邊授權寫法也不同（Day 17 manifest note 寫「國家公園界授權查無聲明」）。 | 查國家公園界官方來源與授權，統一 Day 17 pipeline 讀檔路徑或在條目列明兩個檔的關係，授權文字以查證結果為準。 | 條目、pipeline、manifest note 三處授權說法一致，並附查證來源。 |
| DOCST-2 | 北極星:開發系統 | P3 | ready | DOCST-1 剩餘：巢狀 `japan_opendata/medical/_status.md` 檔頭、接進 `gen_inventory.py`。 | analytics #357 已處理 84 份。 | 巢狀檔有檔頭；INVENTORY 列出過期清單。 |
| DISK-1 | 北極星:效率 | P2 | ready | 本機磁碟長期 98%：倉庫 runtime 兩處 package-cache 共約 16 GB 整併。 | 確認兩處 package-cache 的使用者（MCP、組裝、關卡 `--package-cache`）後合成一處或改 symlink；清理一律 mv 到 ~/.Trash。 | 只剩一處 package-cache，磁碟使用率下降並記錄前後數字。 |

## N. 模擬實驗

| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| TA-6 | 北極星:AI | P3 | merged | 〔已併入 TA-2〕雙北重算 P1 未解疑點：兩個「禁止行人」樣本格反而變慢（原因未查）；Google 夜間能到土城／泰山／林口／五股、新模型判定到不了（Google 步行 1.35–1.9 km）。 | First action：併入 TA-2 報告逐格查路網與步行上限。 **健檢 2026-11-08**：與 TA-2 同一題，內容保留在此供參考，進度改記在 TA-2。 | 原因寫進 ntpe_rerun.md，或確認為模型假設差異。 |
| TA-3 | 北極星:視覺 | P2 | ready | 三市怎麼上網站：一市一個 slug 還是合成一個；高雄「只有 GPS 版、沒有時刻表版」怎麼標示。 | 〔站主 2026-11-30：三市合成一層、下拉選城市〕 Blocked on 使用者決定（TA-1 合併後）。First action：做設計稿（多版）給使用者選。 | 拍板後 publish_sim_bundle 上 R2、mini 接線 PR 進 develop。 |
| FB-179 | 內容:研究專題 | P3 | ready | 〔cctv-finetune-roadmap-2026-09-29〕階段 2–6：r2 標註批次（約 144 張）→ 切分 → 訓練 → 評估 → 主動學習 | 〔站主 2026-11-30：繼續掛在待辦〕 原檔：[cctv-finetune-roadmap-2026-09-29](../../docs/research/cctv-finetune-roadmap-2026-09-29.md)。依據：PROJECTS.md 列 ⏸️ 保留、待討論「本機訓練或封存」；BACKLOG 無 ID；需使用者決定 〔併入 FB-180：白天資料取得後重檢驗證集，屬 CCTV 微調系列〕 | 原檔所寫的驗收條件；未寫則完成後附 PR／正式站證據。 |
| SND-2 | 內容:研究專題 | P3 | ready | 城市聲景：開 `SOUND_ATLAS_LIVE_ENABLED`＋`SOUND_ATLAS_AVIATION_LIVE_ENABLED` dry-run 一天。 | SND-1 已完成。First action（2026-11-17）：核對 pulse-host 02:40 產出的 11-16 聲景每日檔與 log，沒問題才開；步驟與現況見 `.gis-agent-system/projects/2026-11-11-city-sound-atlas/PLAN.md` W7 列。看主程序 RSS、每次耗時、停更與單族告警是否會觸發。站主要在該 session 視窗確認。 **2026-11-23 過期查證**：每日 dry-run 02:40 正常（11-23 耗時 91 秒）；LIVE 與 AVIATION_LIVE 兩個開關仍關（環境只有每日開關），尚未試跑，期限改 11-30，等站主在聲景視窗確認。 〔併入 SND-5：聲景一批站主待決項（預設開關、航空門檻、顏色與名稱），不擋〕 | 一天 dry-run 內記憶體與耗時在預算內，告警行為符合設計。 |
| SND-3 | 內容:研究專題 | P3 | blocked | 城市聲景：開 `SOUND_ATLAS_UPLOAD_ENABLED`（先每日後即時）。 | Blocked on SND-2。確認 R2 物件標頭與過期清理。站主要在該 session 視窗確認。 | R2 上每日與即時物件標頭正確、過期物件會被清掉。 |
| SND-4 | 內容:研究專題 | P3 | blocked | 城市聲景前端接線：讀 R2 live／daily（經 manifest 取檔名、aviation-src 改讀 R2），再處理發布前置：pulse-data `_display_only` 登記、OSM ODbL 標示、CHANGELOG、PR 到 develop。 | Blocked on SND-3。前端在 mini 本機分支 `feat/city-sound-atlas-mvp`（未 push）；契約檔若前端再改要重跑 data-collectors `scripts/sound_atlas_build_contract.py`。站主要在該 session 視窗確認。 〔併入 SND-6：聲景即時 partial 分片顯示與重試上限，接前端時一起定〕 | 前端讀 R2 正常、發布前置齊全、PR 進 develop。 |

> CCTV 長期目標（**保留中的長期目標，非放棄**，不排時程）：目標 2 衛星圖＋道路模型、目標 3 路口還原、緊急車輛裁切分類器，正本在 [cctv-finetune-roadmap §5、§6、§10.5](../../docs/research/cctv-finetune-roadmap-2026-09-29.md)；依賴標註累積，排入時再開列。


## 已關閉（2026-11-30 國際新聞拍板：附證據）

- **GNEWS-1**：國際新聞 D1～D7 都已決定（舊列「D2–D7 待決」是過時資訊）。證據：草稿 `~/Downloads/pulse-30h-plan/news-pulse-report.md` 第二段寫明站主 2026-11-23 晚決定 D2（先用虛線串、不合併）、D4（地圖預設藏雜訊＋開關）、D5（做人物／組織）、D7（做每月期別檔），已由 mini #1186／#1190、gis-platform #255、collectors #228、GNEWS-5a 完成；D1 關聯線預設開隨 v2.45.0 上線；D6＝VPB-27 站主 11-23 接受現況；D3 站主 2026-11-30 選「維持以現在往回算＋圖例寫明落後幾小時」（現行做法，不改）。

## 已關閉（2026-11-30 BACKLOG 大清理：附證據）

> 大清理第 1 批：關閉、移候選池、併入、目視包、等外部。分類與決定紀錄在 `.gis-agent-system/projects/2026-11-30-backlog-burndown/`（`classify/all.tsv`、`DECISIONS-20261130.md`、`classify/reconcile.tsv`）。

- **LCSYNC-1**：S3 365 天文件同步，站主 11-22 說「先不要」，決定已做 —— 依據：使用者指示已知決定＋文字「站主 2026-11-22 說先不要」
- **SEC-13**：是否輪換 DB 密碼，站主決定不用換 —— 依據：站主已決定「不用換」（使用者指示已知決定；ctx-handoff 11-30）
- **VMH-1**：VM 健康快照誤報 0 次成功，已修並部署；僅剩 11-14 日報複看 —— 依據：collectors #200 MERGED 2026-11-12；11-13 部署 VM，手動跑 ship_ais 144/144 等正確（列內記載）
- **BKP-4**：備份 reconcile 每日 31 則警告已修；22 筆已刪表紀錄已清，事件型缺口併 COL-TYPHOON-1 —— 依據：collectors #200 MERGED 11-12；11-13、11-14 warn 為 0；已關閉段 ELEC-RET-1 記 mig 571 清 22 筆
- **COL-ZERO-1**：收集器 0 筆不更新成功時間，已修並部署，兩支 last_success_at 已前進 —— 依據：collectors #201 MERGED 2026-11-13，pulse-host 11-13 部署；#203 11-16 部署（列內 COL-GE-2 記載）
- **COL-GE-1**：國際事件補寫檔重試失敗，根因已修、卡住檔已刪、隔離機制上線 —— 依據：collectors #201 MERGED 11-13、#202 部署 pulse-host 4cf019d4（列內記載）
- **WHREORG-2**：正式站兩個含個資舊圖磚，站主 11-17 決定先不換、維持現狀（底線資安） —— 依據：站主 2026-11-17 與 2026-11-30 兩次決定維持（先不換）
- **SHIPTR-1**：船舶軌跡冷快取偏慢，站主 11-22 決定現在不動 —— 依據：文字記載「站主同日決定現在不動」；任務簡報亦列為已決定
- **VPB-18**：剛果伊波拉卡片國碼，站主接受現況（舊資料不回填） —— 依據：PROJECTS collector 健康列記「站主 11-23 決定接受現況」；文字記載 11-16 新卡片已顯示 CD
- **VIZ-7**：溫度網格等值帶，站主 11-11 決定先不做 —— 依據：文字記載「使用者 2026-11-11 決定先不做，含氣溫」
- **HIST-1**：中研院授權寄信，站主 11-08 決定暫不寄、不要再催 —— 依據：文字記載「使用者 2026-11-08 決定暫不寄」；底線授權，有站主決定
- **ZB-5**：12/1 前取消 Zeabur 專用主機 agent_test 續約，先確認無人用 —— 依據：站主 2026-11-30 告知已取消 Zeabur 專用主機續約
- **FB-065**：歷史航跡授權未確認卻已公開上線，需站主決定授權處置 —— 依據：站主 2026-11-30 決定歷史航跡維持公開
- **VIS-3**：問站主 landslideAnnual 要不要調亮，其餘 11-01 已驗 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **DIO-3**：公車每日 30GB 寫入是否降頻，屬產品取捨需站主決定 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **PII-6**：站主限定長照 263 分片要不要上雲，要的話定 key 與讀取設計 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **COL-GE-2**：VM 補寫隔離已部署，但從未真實觸發；要站主接受以測試為準才能關 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **FB-087**：要不要重新評估公開日本宗教 canonical 點（精度與授權） —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **JP-TOUR-2**：日本自然公園等三層是否比照規則解除非商用限制公開 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **AG-3**：地震漣漪暫停要不要循環，健檢建議維持現狀即關 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **AG-4**：生活品質綜合題沒有標準答案，要決定題庫收哪些口徑 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **FB-097**：6 個無 popup 邊界案例要站主拍板 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **DEV-5**：個人全域 CLAUDE.md 分流與模型指派段落是否刪，是站主自己的檔 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **G003**：獨立 Three showcase 是否繼續追蹤，站主一句話可決定 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **RV27-1**：review 未修 9 則，其中 3 則要站主選方向 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **MCPD-5**：印尼泰國要不要組裝進分析倉庫（要本機磁碟與寫 R2） —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）
- **GNEWS-9**：S3 月檔正本要不要設到期，站主只說公開空間留 6 個月 —— 依據：主 agent 2026-11-30 照推薦維持現狀（列在勾選頁「不用你決定」，站主未反對）

### 移到候選池（120 條）

完整原文（Item／Next action／Acceptance）依主題群存在 `.gis-agent-system/roadmap/candidates/_pool/backlog-ideas-20261130.md`（只存檔、未 commit）。要做時從那裡搬回對應主題群。

FB-108、FB-109、FB-118、FB-183、AR-12/13、CI-6、DEV-11、DEV-12、DEV-8、FB-098、FB-100、COLGAP-4、COLGAP-5、FB-004、FB-005、FB-006、FB-007、FB-011、FB-019、FB-020、FB-021、FB-037、FB-053、FB-095、FB-111、FB-126、FB-131、FB-138、FB-144、FB-146、FB-147、FB-162、WASTE-CITY、COLGAP-6、FB-054、FB-055、FB-061、FB-062、FB-073、FB-079、FB-080、FB-081、FB-083、FB-085、FB-132、HKMO-0、UKFLOOD-1、WDISP-1、AG-12、AG-16、AG-17、ALIAS-1、CL-4、FB-043、FB-052、FB-105、FB-124、FB-127、FB-129、FB-136、FB-152、FB-156、FB-157、FB-158、FB-160、FB-161、FB-163、FB-169、FB-171、FB-176、FB-185、MC-7、STAT-SYNC-1、AR-32~36、CL-8、DS-COLOR、FB-013、FB-026、FB-035、FB-040、FB-042、FB-077、FB-119、G022、G025、GUI-3B、GUI-4、LTT-2、MVT-1、R6-4、RV-1、RV-2、RV-3、RV-4、RV-5、RV-6、RV-7、RV-8、TD-3、TLD-1、VIZ-10、VIZ-11、VIZ-32、EMB-3D、FB-022、FB-031、FB-036、FB-059、FB-112、FB-141、G023、GNEWS-7、LW-1、MON-P6、SAT-Z3、HIST-2、SEO-6、G019、TA-2、TA-4

### 已併入（18 條）

- **WA-12** → WA-3
- **FB-121** → ASSET-2
- **G016** → SEC-6
- **FB-148** → FB-143
- **FB-150** → FB-143
- **FB-166** → TWL-17
- **FB-057** → FB-058
- **FB-010** → FB-008
- **SAT-PERF-1** → SBE-5
- **AR-14/15** → TRAIL-1
- **RV-F045** → RV-F039
- **FB-023** → SAI-1
- **HIST-5** → OWD-4
- **FB-180** → FB-179
- **SND-6** → SND-4
- **PII-4** → PII-2
- **PII-5** → PII-2
- **SND-5** → SND-2

### 目視包與等外部

- 目視：worker 可跑 42 項 → `VIS-PACK-1`；要站主登入 11 項 → `VIS-PACK-OWNER`；清單 `docs/audit/vis-pack/2026-11-30.md`。
- 等外部：28 項 → `EXT-WATCH`；清單 `docs/audit/external-wait/2026-11-30.md`。

## 已關閉（2026-11-30 進度文件整理：附證據）

- **DEV-9**：Bash `cd` 進 worktree 的警告 hook。證據：`~/.claude-migu/hooks/workflow-guard.py` 已上線，2026-11-30 本次整理時實際攔下 `cd …/.worktrees/overnight-docs`（訊息要求改用 `git -C`／子殼／絕對路徑），符合驗收「hook 實測會在 cd 進 worktree 時提示」。
- **FB-168**（WF-12）：`layerParamsSpec.ts` 含 NUL byte。證據：2026-11-30 在 origin/develop `dbd93e8c` 的 `src/data/layerParamsSpec.ts` 實測 NUL byte 0 個（哪個 commit 修掉的未追）。
- **ELEC-RET-1**：選舉活動兩表登記保留期限、清 22 筆已刪表備份紀錄。證據：gis-platform mig 571 已套用（兩表 kind=na、22 筆清為 0，PROJECTS 11-29 結果）、gis-platform #263 已合 main（2026-11-29 15:48Z）。覆蓋檢查剩的 `metadata.collector_status` 不在本列範圍，另開 RET-CS-1。

## 已關閉（2026-11-24 下午～晚上：附證據）

> 證據的 PR 狀態以 `gh pr view` 於 2026-11-24 晚查過；「在哪個分支」以 `git merge-base --is-ancestor <merge commit> origin/master` 查過：下列 mini PR 都在 develop、**不在 master**（v2.45.0 之後、待發版）。

- **v2.45.0 發布**：證據見上方「已關閉（2026-11-24 收尾）」與 mini #1226（發版後狀態回寫）；master `60c0bf8b1`、tag `v2.45.0`。本次不重複記錄。
- **LINESORT-1**：半透明線層重疊時點選取到下層。證據：mini #1231 已合 develop（`59ad53a7b`，待發版）。根因：mapbox-gl 3.18 對常數透明度 0<α<1 的線走 stencil 遮罩，畫面上「先畫的在上」，但 `queryRenderedFeatures` 同圖層同圖磚是「後畫的排前面」，兩者相反；只調點選結果順序，繪製順序不變（原建議的 `line-sort-key` 會讓兩者一起換位，解不了）。**殘留**：嵌入頁、研究頁各自的點選程式仍是舊行為，另列 LINESORT-2。
- **CI-11**：CI `assets` 檢查擋「圖磚沒上傳就合併」。證據：mini #1232 已合 develop（`0b8131135`）：lock 相對基準新增或變更的每筆 r2 條目，公開空間或 S3 都要有同大小的檔；對 v2.44.0（73 筆）、v2.43.0（499 筆）本機演練全部相符。**殘留**：S3 HeadObject 查檔路徑只有單元測試涵蓋，等下一個帶新資產且檔案只在 S3 的 PR 實際走到（看 assets log「只在 S3（發版時同步）N」），記在 CI-10。
- **GNEWS-5a（每月期別檔）**：國際新聞長期時間條每月期別檔產檔、排程、上傳。證據：mini #1225、#1238（月檔已發布檢查改用 `/site/static-rpc/` 並只認定版檔）、#1242（網站同步不從 S3 補回月檔）已合 develop；gis-platform #258（migration 567，合 2026-11-24 10:24Z）、#259（568，13:52Z）已合 main，依本 session 紀錄 18:26、21:53 已套正式庫（本次未讀回資料庫）；data-collectors（repo `gis-data-collectors`）#232 已合 main（13:57Z），依本 session 紀錄已部署 pulse-host `5590fac`、排程旗標已開（每天 04:30）。讀回：2026-09／10／11 月檔公開空間 `https://data.itsmigu.com/site/static-rpc/get_global_event_month_YYYYMM.json` 於 2026-11-24 晚 HTTP 200（1.68／2.52／1.36 MB，Last-Modified 14:07 GMT）；S3 正本本次未讀回。排程旗標與 pulse-host 版本本次未查證。保留期限解讀見 GNEWS-9。
- **正式站看圖驗收（印尼 53 層＋v2.45.0 新功能）**：報告 `~/Desktop/Pulse圖片/2026-11-24_正式站看圖驗收/REPORT.md`：fail 0、suspect 18、pass 53（印尼逐層 pass 38／suspect 15；其他功能 pass 15／suspect 3）；沒有圖層空白或圖磚載入失敗（53 個圖磚檔皆 206、console 無錯誤）。修正 mini #1237（Day 23 南韓／英國／日本圖例圓跟著大小滑桿）、#1239（全球事件 popup 逐筆列報導來源、不再顯示「來源資訊待補」）、#1240（印尼 popup 類別、面積、STALE、代碼前綴、固定備註）、#1241（印尼小面低縮放可見度、圖例刻度交錯）已合 develop（待發版）。輕微項七個另列 VPB-32～VPB-38，資料端問題列 IDW-2，沒看到的範圍列 VPB-39。刻意不改：英國學校 popup 底部來源列（涵蓋四個來源，逐筆不同）。
- **時間軸開頁在「現在減 1 小時」**：站主 2026-11-24 決定維持現狀、不加說明（驗收報告第 3 項）。記在這裡避免之後又被當成時鐘錯誤回報。

## 已關閉（2026-11-24 VM 巡檢待決事項接手：附證據）

- **ERH-1**：急診即時上游凍結已恢復。證據：2026-11-24 14:32 實打健保署 `/SQL0002` 回 `sysdate`＝2026-11-24 14:30；正式庫 `live.er_hospital_status` 11-18 後第一筆 2026-11-23 02:32 UTC、最新 2026-11-24 06:15 UTC（唯讀角色查）；缺資料期間 2026-11-17 15:00～11-23 約 10:30（台北），不補、不當 0。巡檢帳本已改 cleared（gis-agent-system #89）。

## 已關閉（2026-11-24 收尾：附證據）

> 2026-11-24 session 結果寫回；證據欄的 PR 狀態都用 `gh pr view` 查過。待發版者標明。

- **IDW-0**：印尼第 0–9 波 53 層落地。證據：analytics #448（資料端 53 資料集）、#450（發包紀錄）、pulse-data #156（登記 52 份＋6 個純展示圖層）、#157（47 份發包入倉）、mini #1199（53 層接線，已隨 v2.45.0 發布）、mini-pulse-gis-mcp #119（國家清單）全部已合；其中 47 份發包、5 份純展示（地形、InaRISK 三張、DIBI）；圖磚 53 檔與原始檔 26 包已上傳（依本 session 紀錄，PR 本身未載明，未重新讀回）。沒做的另列 IDW-1。
- **OPENR-1**：OpenRouter 403 使國際新聞 AI 初判停擺。證據：根因查明（非餘額或金鑰）：單筆或同批候選被模型供應商 Alibaba 內容審查拒絕（`data_inspection_failed`），收集器把它當致命錯誤、整輪中止、游標不動；data-collectors #229（審查拒絕二分重試、單筆標 pending＋原因、其餘照常）與 #230（固定白話句、輸出中途審查錯誤也二分）已合 main，部署 pulse-host 依本 session 紀錄（PR 本身未載明）。部署後資料庫筆數與游標待補驗見 GNEWS-3。
- **IN-1**：情報面板三個數字統一口徑。證據：mini #1215（三個數字同一口徑）、#1217（「全部」＝三個分頁相加）已隨 v2.45.0 發布（`git tag --contains` 對照）。
- **VPB-27**：INTEL 伊波拉剛果候選仍顯示 CG。證據：站主 2026-11-23 決定接受現況，不改判斷方式。
- **DEV-7**：CHANGELOG 已發布段落被改的自動檢查。證據：mini #1192 已合 develop。另：`npm run merge:develop`（自動處理合併 develop 的共用檔衝突）mini #1195 已合 develop（無獨立 ID，對應 ctx-handoff 記錄人工做過 16 次以上的衝突處理）。
- **VPB-4**：英文介面混中文或內部代碼。證據：修正 mini #1034（2026-11-13 合 develop）已隨 v2.37.0 發版（`git tag --contains` 對照，v2.37.0 與 v2.37.1 都含）；拆出項 VPB-15、VPB-16 另列。
- **FB-096**：29 個無 popup 圖層補接。證據：develop 上多個 `feat(popup)` 補接提交（例 `442555acf`、`2f469673a`）與 layerConsistency 守門；依 manifest 與提交紀錄判斷已補完，**未逐層實測**。
- **VPB-24**：救援等時圈說明不一致。證據：mini #1204 已隨 v2.45.0 發布。
- **VPB-25**：英文介面救援等時圈 popup「全台」。證據：mini #1205 已隨 v2.45.0 發布。
- **I18N-4**：統計「位置口徑」缺 44 句英日譯文。證據：mini #1206 已隨 v2.45.0 發布（補 44 句並加檢查）；原文是內部代碼的一句另列 I18N-7。
- **I18N-6**：手機比較模式退回單地圖提示英日文。證據：mini #1208 已隨 v2.45.0 發布。
- **VPB-31**：英日文介面三個小問題（統計圖層名、手機按鈕、時間軸刻度）。證據：mini #1210 已隨 v2.45.0 發布。
- **DOCWH-1**：mcp-warehouse 組裝指令文件過期。證據：analytics #445 已合 master（改為現行 `--allow-change '<表>=<理由>'` 寫法並補 `warehouse:gate`）。
- **Codex review 修正（海洋熱浪、圖例、道路等級、更新提示、比較還原）**：mini #1162 已合 develop（無獨立 ID）。
- **worktree 清理**：2026-11-24 清 49 個，備份在 `GIS/_worktree-backups/2026-11-24/`。


## 已關閉（2026-11-23 過期查證：附證據）

> 2026-11-23 晚逐題唯讀查證 PROJECTS「有期限的事」過期列；只關驗收條件確實滿足者，其餘只補紀錄。

- **COL-ANIMAL-1**：動物收容成果有新 run。證據：VM `animal_shelter_outcomes/` 最新檔 11-20 00:53（5.2 MB），S3 `animal_shelter_outcomes/archives/2026-11-20.tar.gz`（11-21 上傳）與 `animal_shelter_pressure` 同日歸檔；10-23 → 11-20 符合低頻設計（30／90／180／365 天）。
- **COL-STAG-1**：collectors #204 部署 pulse-host 後首輪正常。證據：Robot C 對帳 11-22 `critical=0 warn=0`；`tra_static` 近 72 小時無 error；整點記憶體每日最大值 #204 前（11-12～15）2.0–2.5 GB → 後（11-17～23）1.8–2.2 GB，dmesg OOM 0 次；映像 `90c3b101` 含 #204 之後多版、healthy。是否調 mem_limit 留在 HOST-1。

## 已關閉（2026-11-23 收尾：附證據）

> 2026-11-23 站主「先收尾」；待辦已拆成 GUI-3、GUI-3B、MCPD-4、ALIAS-1、JPW-1、LCSYNC-1、CLN-1 等列。

- **AG-10**：新版本提示。證據：站主選樣式 A（右下卡片），mini #1143 已合 develop（2026-11-22，merge `ed118373b`），隨 v2.43.0 上線。
- **GUI-3 第一階段**：地址搜尋搜尋框選 A（側欄 Locations，⌘K），本地索引縣市／鄉鎮／村里／車站。證據：mini #1149（2026-11-22 合，隨 v2.43.0）；「台北車站」維持四筆分開。
- **GUI-3 門牌第二階段公開版**：公開版 17 縣市政府門牌＋5 縣市 OSM、不混用；不放 TGOS、稅籍、公司地址。證據：mini #1161 已合 develop（2026-11-23，merge `1ddeb30b5`，develop CI 綠，已隨 v2.44.0 發布）；公開分片 366 檔已用 `deploy-asset-put` 上傳 S3 `deploy-assets/address-index/v1/`（2026-11-24 稽核：公開網域已有；Worker 新路由 `/address-index/` 已隨 v2.44.0 發布）；建置腳本 tw-address-geocoder #1、#2。站主版只放公開版沒有的門牌、不收路段內插（上傳卡住，見 GUI-3）。
- **UKJP-1 第一批**：英日第一批入倉。證據：倉庫 `20261121T100341Z`（英 31.1%→50.0%、日 22.6%→28.3%），analytics #426、pulse-data #145、mini #1146；中文標題與同義詞 analytics #431、#433、pulse-data #148，倉庫 `20261122T050929Z`；2026-11-23 實測「日本避難所」「日本公所」「英國養老院」「台灣公車站」皆命中。
- **LTT-1 附帶：S3 archives 轉 Deep Archive 270→365 天**：站主 2026-11-21 apply，97 條規則；備份 `data-collectors/docs/aws-lifecycle-backups/2026-11-21-before-365d.json`（未 commit）。文件與腳本同步見 LCSYNC-1。


## 已關閉（2026-11-21 跨夜任務：附證據）

> 2026-11-20 晚～11-21 跨夜任務；PR 皆已合 develop（已隨 v2.43.0 發布）。工作紀錄 `.gis-agent-system/projects/2026-11-20-pulse-gap-fixes/HANDOFF.md`。

- **VPB-28**：AED（`medAED`）與長照（`medLTC`）popup 補官方欄位。證據：mini #1122。
- **I18N-3**：載入狀態列任務名稱依語系翻譯。證據：mini #1124。備註：動態 id 的任務仍顯示通用名稱。
- **I18N-1、VPB-15**：台灣統計「資料限制」304 句＋人口指標說明 15 句補英日文，`DONE_FAMILIES` 涵蓋全家族。證據：mini #1126、#1128、#1132、#1133、#1134。
- **I18N-2**：菲律賓、越南圖層來源、授權、單位補英日文，新增 `phVnSourceText` 測試。證據：mini #1137（菲律賓）、#1139（越南）。
- **VPB-12**：開站時間軸停在「現在 −1 小時」並暫停，依站主 2026-11-20 決定維持現狀結案（不改程式）。
- **D8-1（併入 FE-01）、VIZ-26**：主站分享網址帶圖層參數 `p.*` 與統計期別，手機退回單地圖時保留比較參數 `cmp*`。證據：mini #1142。
- **RV27-2**：layer-status 重產為 2,069 層、L2 1,572 層（倉庫 `20261119T011401Z`），新增 `check-doc-numbers` 一致性檢查。證據：mini #1138。備註：倉庫 `20261121T020310Z` 上傳 R2 後 L2 要再重產，開 RV27-4。

## 已關閉（2026-11-17 倉庫重組：附證據）

> R2 `pulse-warehouse` latest 由 `20261110T084641Z` 切到 `20261117T052230Z`（724 表，發版關卡 PASS：固定驗算題 27／27、失敗 0、接受 4）。舊版與舊資料包未刪（WHDB-2、PII-2 不動）。PR：analytics #392、#400；MCP #115；pulse-data #119、#120。

- **WHREORG-1**：新增 113 表（菲 55、越 43、韓 10、英 5），重發 12 張個資表與 56 張 DuckDB 2.0.0 寫出的表（改用 1.5.3，列數不變），KR／IE 行政區與人口分母（+3,723 列，台日英不變）與 AGQ-1 口徑生效。上傳後 MCP 唯讀查證（storeVersion `20261117T052230Z`）：日本警察 13,197 列且無 raw_record、愛爾蘭 AED 2,463 列 operator 電話格式 0、英國主要路網 134,824、南韓緊急鈴 87,711、菲律賓學校 53,825、越南車站 989。
- **PII-3**：個資表改用清理後來源重發，逐欄比對只有預期欄變動、列數不變：愛爾蘭 AED operator 12／location 3／opening_hours 1、商業房產 address 4、活動地點 address 2／website 3；台灣長照 Address 6、Phone 2（身分證）、土砂照片 description 51、AED OpenHoursNote 50、觀光活動／景點／餐飲 description 4／12／8、景點 open_time 5（analytics #400 補洗）、海巡 address 14；南韓緊急鈴 bell_no 4。新版全表掃描：身分證 0、愛爾蘭三表電話與 email 0；台灣手機格式只剩官方電話欄（殘留 1 筆見 WHREORG-2）。舊版 `20261110T084641Z` 確實含上述髒欄位（例如長照身分證 8、AED 備註欄手機 49）。
- **PII-7**：日本警察設施 `raw_record` 不入倉（MCP #115 `EXCLUDED_SOURCE_COLUMNS`，站主 2026-11-17 同意）；同時座標 points 檔依既有規則不再重複，26,392→13,197 列（設施 13,196），pulse-data 口徑已改寫。

## 已關閉（2026-11-16 v2.37.1 正式站目視：附證據）

> 正式站 v2.37.1（發版 PR #1062，master `8f0cdd39`），匿名、唯讀；截圖 `.gis-agent-system/projects/2026-11-13-vis-pack-batch2/shots-v2371/`。A–E 全過。新問題開 VPB-28、VPB-29；觀光三層來源列併入 VPB-23；Gaza 卡片歸屬 IL 記在 VPB-27 備註。

- **PII-1**：正式站個資止血版。證據：v2.37.1 上線後 10 層都改讀 `_v2`（10 個 `_v2` 檔公開網域全 206，發版前 S3 回讀 sha256 與 lock 一致），無 4xx／console error；各層身分證格式與 email 0 筆；手機格式只出現在官方電話欄（AED `EmergencyPhone` 47、長照 `Phone` 79＋`phone` 1、觀光活動 5／景點 215／餐廳 428，皆為畫面內筆數；站主決定官方電話欄保留）；愛爾蘭兩層與英國醫療院所電話 0 筆。愛爾蘭 AED 與舊衣回收箱已於 v2.37.0 驗過。舊檔刪除在 PII-2，倉庫重發在 PII-3。
- **VPB-17**：Gaza Strip 卡片 4 張皆顯示 PS（mini #1056 隨 v2.37.1）。
- **VPB-20**：7 層 popup 出處（mini #1058 隨 v2.37.1）；抽驗三個 popup 來源列正常。剩餘範圍在 VPB-23。
- **VPB-21**：網格首次載入空白（mini #1058 隨 v2.37.1）：正式站 z9 首次載入 `h3Population` 3,993 格、`popCount` 3,970 格。

## 已關閉（2026-11-16 城市聲景：附證據）

- **SND-1**：城市聲景每日 dry-run。證據：2026-11-16 已部署（data-collectors `efd4c2d6`）並開每日 dry-run：聲景 session 回報站主在該視窗同意後，於 pulse-host 設 `SOUND_ATLAS_DAILY_ENABLED=true`（UPLOAD 仍關，只寫主機本機目錄）；手動試跑 11-15 六檔全出、88 秒、約 180 MB。後續 SND-2。

## 已關閉（2026-11-16 v2.37.0 正式站目視：附證據）

> 正式站 v2.37.0（發版 PR #1054 合 master `3629f1b5`、tag `v2.37.0`），匿名、唯讀。截圖：`.gis-agent-system/projects/2026-11-13-vis-pack-batch2/shots-v2370/`。11 項：9 通過、2 部分通過、0 失敗。部分通過的 VPB-9（Gaza 仍顯示 GZ）拆成 VPB-17（mini #1056 已修）；#1034 分享網址開成 VPB-19 後查明是刻意設計、同日關閉；其他新問題開 VPB-18、VPB-20～VPB-22 與 VNW-1。

- **VP-2**：衛星主控台改版目視。證據：Trigger（VPB-7 修好上線後重跑切底圖與手機版）已滿足：VPB-7 切底圖通過；手機衛星百科卡可開可關（#1036）。手機百科卡版面與主控台入口留在 VPB-8。
- **VPB-3**：首頁載入不再有 4xx；救援等時圈三段都在（#1052 補 lock＋S3 鏡像 key，舊的扁平 key 保留）；歷史模式高縮放退回粗網格、不報錯（#1034）。
- **VPB-7**：衛星切底圖通過：切 Light／Dark、關再開，衛星數量不變（#1036）。
- **VPB-9**：INTEL 國碼主體通過：IL、RU、CN、UA、BH 已顯示 ISO（#1036）。剩 Gaza 顯示 GZ，拆成 VPB-17。
- **VPB-10**：日本醫療圈 popup 通過：點川口一帶顯示「南部」（#1036）。
- **VPB-14**：小格網點擊通過：抽驗台灣 H3 人口數、日本 1 km 人口網格，都顯示游標正下方那一格（#1036）。其他候選格網未逐一點。
- **VPB-19**：分享網址只帶 `?c=ie`（沒有 `v=1`）開在台灣。不修：查明是刻意設計（`src/lib/urlState.ts` 缺版本號就整組不採用，有對應測試），已更正 CHANGELOG 說明為 `?v=1&c=ie`（mini #1056）。
- **VPB-26**：`h3Population` 出處措辭「內政部大數據模擬資料（日夜人流）」。證據：站主 2026-11-16 確認正確（原話「確實是這個」）；英日譯文沿用 mini #1058 的版本。

## 已關閉（2026-11-13 正式站目視包第二批：附證據）

> 正式站 v2.36.2（`main-BMoQO1i6.js`），agent-browser headless、1440×900（VP-2 另用 390×844）、匿名、英文介面；方法同第一批。截圖與完整紀錄：`.gis-agent-system/projects/2026-11-13-vis-pack-batch2/`（RESULT.md、shots/）。發現的問題開成 VPB-7～VPB-13；History 的 H3 人口 404 併入 VPB-3。VP-2 未關（見 A 群）。

- **VP-13**：靜態資產版本化讀取端。證據：用擋路徑實驗確認移民署冷啟動正常時最終讀 R2 `layers/v1`（索引載完後改抓版本化檔、丟掉部署版結果），「使用部署時版本」warning 只是過渡訊息。正常情況下的實際請求網址因 Resource Timing 緩衝已滿沒抓到。任一方失敗不改用另一方的穩健性缺口開成 VPB-11。
- **VP-14**：INTEL 全球情勢分頁通過。證據：Global 分頁 149 件（24H），PR 當時擔心的「全球分頁必為 0」已不成立；卡片格式與國內新聞一致，點卡片會飛到事件位置並展開細節（`VP-14-intel-global-*.png`）。國碼用 FIPS 開成 VPB-9；其他小問題在 VPB-13。未驗：歷史日期、1H／6H。
- **VP-15**：日本醫療院所通過。證據：`jpMedicalHospitals` 東京 z12 點位與 popup、z5 切 10 km 密度網格、北海道正常；`jpCareResidential` 大阪 z12 約 970 點、popup 正常；`jpMedicalAreasSecondary` 關東 z8 面量與 STALE 2020 說明正常。醫療圈 popup 沒名稱且顯示鄰區開成 VPB-10。未驗：牙科、助產所、藥局、其他 5 類長照、一次／三次醫療圈；淡色底圖。
- **VP-16**：山域安全通過。證據：從面板開 `mountainRescueIncidents`，9 類原因上色、圖例與 popup 完整，年份選 2024 去重 533 筆與 PR 一致；`mountainHuts` 136 筆中畫面內 135 筆、4 類色與圖例一致、有 ODbL 標示，淡色底圖正常（`VP-16-*.png`）。小問題在 VPB-13。
- **VP-17**：轉運站顯示通過。證據：`stationsTRA` z7 低縮放總覽點＋大站面心點、z11.5 切一般站點、「Actual extent」切站體面；`ports` 依港口等級上色與圖例一致；`airports` 14 點有 ICAO／IATA；`stationsMetro`＋`stationsTHSR` 依路線上色、圖例完整（`VP-17-*.png`）。小問題在 VPB-13。未驗：淡色底圖。

## 已關閉（2026-11-13 多國盤點：附證據）

> 唯讀盤點報告（倉庫 20261110T084641Z、mini origin/develop ead47324a 查證）；主 PM session 驗收。

- **AG-14**：layer-status 涵蓋全部國家（TW／JP／GB／KR／CA／IE／FR）並標入倉狀態。證據：mini #976 隨 v2.35.0 上線，`layer-status-summary.md` 列 1,817 層、七國入倉表。L2 欄仍讀舊 catalog 的問題併入 RV27-2；原併入的 P0-A capability compiler 等 4 項移到 AG-16。

## 已關閉（2026-11-13 v2.36.2 正式站複驗：附證據）

> 匿名瀏覽器、真滑鼠點擊；截圖與紀錄在 `.gis-agent-system/projects/2026-11-13-verify-v2362/`（`RESULT.md`）。

- **VPB-1**／**R5-2**：分享網址還原圖層時預設篩選沒生效。證據：mini #1025 隨 v2.36.2 上線；正式站用分享網址開汙染裁處一般／重大／移動源三層（高雄 z12.5），圖層 filter 都有 `penalty_year == 2026`，畫面 542／49／447 點全部是 2026；`newsEvents` 用分享網址開有套時間條件（當下沒有晚於現在的事件，只驗到條件存在）。
- **VPB-2**：統計面量圖拉遠時 popup 顯示鄰區。證據：mini #1025 隨 v2.36.2 上線；南韓火災財損 z6.8 點大邱中區、首爾中區、大田儒城區都顯示正確的區；加拿大 Muskoka、愛爾蘭 Roscommon 邊界內點顯示本區、界外對照點顯示鄰區；台灣戶籍人口 z8 大同區、中正區正確。未驗：比較模式右圖（只有單元測試）；南韓人口六角格 `krPopulationH3` 的同型錯位屬另一處點擊登記，尚未修（見本列原文，另開 VPB-6）。

## 已關閉（2026-11-13 隔日驗證：附證據）

- **GP-550**：gis-platform mig 550／551。證據：2026-11-13 07:27 重跑 `551_retention_batch2_catchup_hardening.test.psql`（`origin/main` 版）回「551 OK：索引、權限、列比較等價、3 支 cron 補洞、每日彙總近期無缺日」；過去 24 小時 `cron.job_run_details` 0 失敗。550 冷快取 393 ms（高於 300 ms 目標、在 1 s 內）是 533 原查詢既有，未另開列。
- **COL-199**：collectors #199 部署。證據：pulse-host collector `6e82d27e` 連續跑 21 小時 healthy；2026-11-13 08:00 日報產生並送出（log「✓ 每日日報已發送」，長版在 S3 `_daily_report/2026-11-13.md`），有「NEVER（無資料）」區段；HiCloud VM `/var/log/cdc-public-health/archive.log` 03:20 上傳 11-12 歸檔無錯；moa VM 00:53 `collect.log` 有 `[food_prices] ✓ DB 寫入 16198 筆`。日報整體標「嚴重」：18 項異常裡 17 項是持續中的舊項，新增 1 項 `live.disaster_alerts` DEAD 查證為沒有生效中示警（COL-ZERO-1），另發現國際事件補寫重試失敗（COL-GE-1）。moa VM 的 `utils/alerting.py`、`utils/redact.py` 仍在 ALERT-1。collector 已於 08:06 換到 `448b3bbf`（#200）。

## 已關閉（2026-11-12 正式站目視包第一批：附證據）

> 正式站 v2.36.1（`main-sLA1SScm.js`），agent-browser headless、1440×900、匿名、英文介面；用只帶單一圖層的分享網址開乾淨頁面。只看暗色底圖與桌機寬度。截圖與完整紀錄：`.gis-agent-system/projects/2026-11-12-vis-pack-batch1/`（RESULT.md）。發現的問題開成 VPB-1～VPB-5。

- **VP-1**：選舉第二批通過。`pollingStations2024`（z7 中性白熱區、z14.5 點與 popup 票數／投票率）、`councilDistricts2026`（外框＋填色＋標籤、popup 席次與組成鄉鎮）、`statsElectionPresidentTopPartyTownship`（點信義鄉→KMT 正確）。圖例內部代碼問題記在 VPB-4。
- **VP-3**：日本第二輪＋交通事故 2025 通過。`jpNaturalParkAreas2015`、`jpNationalParksMoe`、`jpWildlifeProtectionMoe`、`jpDid` 各有圖、圖例、popup；`jpTrafficAccidents2025` z5 熱區、z12.5 起有點且 popup 完整（BACKLOG 原寫「z10 點」不正確，z10 仍是熱區）。視覺細節記在 VPB-5。
- **VP-4**：加拿大抽樣通過：第 1 波 `caTransitStops`、`caPowerPlants`；第 2 波 `caDeprivation`、`caRents`；第 3 波 `caNpriFacilities`；即時 `caEarthquakesLive`（276 筆，四類色與圖例一致）；統計 `statsCaUnemploymentRateCd`。**第 0 波行政邊界、`caPopulationGrid`、`caEarthquakes`（歷史）沒抽。** 統計 popup 邊界錯位記在 VPB-2。
- **VP-5**：南韓抽樣通過：第 6 波 `krUrbanParks`、`krPopulationH3`；第 7 波 `krSchoolDistricts`、`krPoliceBoxes`；公共安全統計只驗了 `statsKrFireDamageSgg`（**交通事故統計沒抽**）。低縮放 popup 顯示隔壁區記在 VPB-2。
- **VP-6**：愛爾蘭抽樣通過：國家選單切換飛到 z6 全島；每波抽 1 層（W2 `ieCommercialValuations`、W3 `ieRiverWaterBodies`、W4 `ieTransitStops`、W5 `ieNationalParks`、W6 `ieWindFarms`、W7 `ieSchools`、W8 `ieHeritageSites`、W9 `ieZoning`、W10 `ieSoils`）＋統計 `statsIeAverageRentLa`（Dublin 4 區與 Cork 斜線未涵蓋符合說明）。**每波其餘層沒抽。**
- **VP-7**：歷史底圖六層通過：六層都畫得出來；boundaries 疊在 postwar 之上；戰後地形圖切 1988 1:250,000 時 tile 與圖例同步；現代地名提示卡可隱藏地名。點陣層無 popup 屬預期。
- **VP-8**：國道逐車模擬通過：今天不在資料範圍時有「Jump to 9/28 16:00」，跳過去 12,156 輛依車速著色；點車 popup 有入出口、均速、Follow。
- **VP-9**：雙北大眾運輸可及性通過：`transitAccessGrid` 三級分區＋人口比例圖例、popup 醫院 P5/P50/P95 與開車比較；`transitAccessPlayback` 起點與 0–4 小時色階。

## 已關閉（2026-11-12 過期檢查補驗：附證據）

> 2026-11-12 晚間唯讀查證（正式 DB 用 `BEGIN READ ONLY`、pulse-host 經 SSH）。後續工作已拆到 WA-3、VMH-1、BKP-4、SBE-6、ALERT-1。

- **ZB-V1**：11-09 清晨首跑五項。證據：(1) 清理排程（mig 505–509）13 支自 11-08 04:45 起 5 晚全部 succeeded，`cron.job_run_details` 近 5 天無失敗；506／507／509 測試通過；iot_wra 尚未降到 30 天，進度記在 WA-3。(2) reconcile 的 critical：11-07 52 則、11-08 51 則、11-09 0 則，之後只有 11-10 一則（颱風路徑歸檔落後 3 天）、11-11 與 11-12 為 0。(3) collector `/health` 的 `backup.last_success_date` = 2026-11-12、`last_status` ok、連續失敗 0；`auth_snapshot` 自 11-09 起每天有紀錄。(4) 日報的 HiCloud VM 區段有磁碟（28%）與告警欄位（S3 快照 11-08～11-12 都有 `checks`、`alerts`，目前無告警）；是在容器內只產生該區段文字確認的，沒有看 Telegram 訊息本身；同時發現收集器成功數誤報（VMH-1）。(5) 日本雷達 `jma/radar` 最新幀延遲 12 分鐘、近 24 小時 286 幀全部 ok。
- **CHK-1110**：11-10 四件事。證據：(1) mig 532 測試通過（見 SBE-2）。(2) moa VM 00:53 寫入：`live.food_price_daily` 在 11-10、11-11、11-12 的 00:53 各寫入 4,958／3,389／3,495 列，`animal_adoption_snapshot_runs` 最新完成 11-12 00:53；VM 的 log 檔本身沒有讀（本次沒找到 VM 的連線方式：位址在私人筆記，不在 repo 與 SSH 設定裡），以 DB 寫入為證。菜價 11-07 交易日有 2,502 列，不再缺。(3) pgss 查詢文字共 5,075 KB、2,929 筆、dealloc 0（11-09 重置前是 233 MB、4,977 筆、dealloc 99）。(4) 清理刪除量與 vacuum：排程回傳值只有 `CALL`、沒有逐晚刪除列數，改以各表最舊資料日期驗證，結果記在 WA-3。
- **SBE-2**：mig 532 刪掉的 11 個索引沒有長回。證據：2026-11-12 21:10 跑 `migrations/532_drop_unused_indexes_round4.test.psql`（gis-platform `origin/main` 版）回 `532 OK`：11 個索引不存在、該保留的 12 個都在、無 INVALID 索引、子分區沒有舊索引。
- **SBE-1**：VM 收集器固定形狀寫入。證據：collectors #194 已部署；pgss 重置 78 小時後查詢文字 5 MB（原 233 MB），moa VM 寫入正常（見 CHK-1110）；R5 已在 `docs/supabase-optimization.md` §0 由建議升為必須。剩餘：兩支低頻寫入未改（SBE-6）、moa VM 帶 `utils/alerting.py`（ALERT-1）。

## 已關閉（2026-11-11 視覺化提案拍板）

- **VIZ-4**：視覺化功能設計提案 Q-A～Q-G 使用者 2026-11-11 回答：Q-A 方案 2（控制區「呈現方式」，圖例保持單純，與圖層相關的調整都放圖層展開）、Q-B 方案 1（自動推導＋逐層覆寫）、Q-C 照表、Q-D 先記錄不做、Q-E 方案 2（通用比較模式）、Q-F 方案 1（多年份並排視窗）、Q-G 方案 2（溫度先做，其他場類另查）。已拆成 VIZ-5～VIZ-11。

## 已關閉（2026-11-11 review 第五輪接手：附證據）

- **RV-1110**：Codex review 第五輪修正 PR 審查與合併。證據：mini #1005（develop `cf31e4fe`）、#1006（合 develop、golden 重產無差異、verify 綠，develop `33b80b12`），合併前 develop vs PR 截圖驗收（#1005 F002／F044／F067 通過；#1006 接受兩筆對比下降、對比不足時保留原色，使用者 2026-11-11 授權）；gis-platform #240（main `c43270e3`）；collectors #199（補修 PLA 項次誤刪後合併，main `6e82d27e`）。剩餘套用與部署在 GP-550、COL-199。
- **RV-F065**：`cloud_agent_ro` 是否繼承 `authenticated` 寫入 RPC。證據：2026-11-11 正式 DB 唯讀查詢（BEGIN READ ONLY）：`pg_has_role` USAGE／MEMBER 皆 false，該角色不屬於任何角色；依 mig 536 判準找出的 94 支寫入型函式可執行 0 支 → NA，不需新 migration。

## 已關閉（2026-11-10 差異檢核收尾：附證據）

- **MCPD-1**：部署 mini-pulse-gis-mcp #107 到 analysis-prod。證據：2026-11-10 analysis-prod/mcp 更新到 main `f6c8d61` 並 build，冒煙通過（主 agent 回報）。
- **MCPD-3**：`pythonCompat.test.ts` 受本機 DuckDB 2.0.0 影響常紅。證據：MCP #108——測試依 `$PULSE_PYTHON` 或候選清單挑 duckdb＝1.5.3 的直譯器，找不到時 CI 失敗、本機略過並寫原因；CI 裝釘版 duckdb 真的跑這支測試。
- **AGQ-2**：新踩到的口徑陷阱寫回 pulse-data registry。證據：pulse-data #103 回寫台灣三個陷阱（捷運站含貓空纜車 4 站、臺北實價點落市界外、`health_center` 只含有健保門診的衛生所），三題也列入 MCP #108 固定驗算題（TW13、TW14、TW17）。
- **WHREL-1**：倉庫發版前固定驗算題＋逐表差異門檻＋DuckDB 版本斷言。證據：MCP #108（`warehouse:gate`：DuckDB 釘版含每個 parquet 檔尾、27 題 golden、表消失／列數 ±20%／幾何有效比例；例外 `--accept 表=理由`；`duckdb_pin.py` 各腳本斷言 1.5.3）、#109（通過才寫 `release-gate-proof.json`，`upload-store execute` 無證明拒絕切 latest）、#110（清空 writer 例外、TW16 驗台灣時間 20:00）、#111（欄位消失或型別改變算失敗）。
- **WHVER-1**：各處倉庫版本一致性檢查。證據：MCP #108 `npm run warehouse:versions`（R2 latest、cache、store、MCP 部署 commit 與 dist、manifest.assembler、layer-status 日期、runbook §1），不一致 exit 1；#109 起 R2 latest 因私有 bucket 無公開網址顯示 UNVERIFIED。
- **WHDB-1**：愛爾蘭等以 DuckDB 2.0.0 寫的資料包重發。證據：pulse-data #104 以 DuckDB 1.5.3 重發 72 表（台灣 8＋愛爾蘭 64），新版 `20261110T084641Z` 上 R2 並切 latest、冒煙通過；接受的差異：`ie_river_flood_extents` 580 列空幾何改 NULL、`ie_courts.district_number` JSON→VARCHAR；MCP #110 清空 writer 例外。剩 S3 歸檔與 R2 舊版清理見 WHDB-2。
- **CI-9**：mini develop／master 設 required status check `ci-ok`。證據：2026-11-10 已設（主 agent 回報）；`enforce_admins` 仍為 false。
- **DEV-6**：開場提示本機落後 origin 與過期期限。證據：mini #1003；主 checkout 2026-11-10 已快轉到 develop（備份分支 `backup/main-checkout-pre-ff-20261110`，17 個不在 lock 的資料檔備份在 `GIS/_worktree-backups/2026-11-10/mini-main-checkout-pre-ff/`）。
- **DEV-13**：入口文件自動檢查 `npm run check:entry-docs`。證據：mini #997 合併；develop CI 綠。
- **SQLL-1**：gis-platform sql-lint L3：新表必須登記保留期限與 S3 正本。證據：gis-platform #238（套用於編號 ≥550 的 migration）。文件補寫見 SQLL-2。
- **DOCST-1**：analytics `_status.md` 統一檔頭。證據：analytics #357（84 份加 `status`／`as_of` 與盤點腳本）。剩餘見 DOCST-2。
- **CI-7**：pulse-data 補 CI；MCP CI 跑倉庫 Python 測試。證據：pulse-data #103（CI-7a：registry 檢查、baseline 只減不增、pytest、layer-coverage 近似模式）、MCP #108（CI-7b：`warehouse-python` job 跑 `pytest warehouse/tests`）。
- **UPT-1**：正式站週期性外部檢查。證據：mini #999 `site-watch.yml`（每 30 分：首頁、main-*.js、主站 PMTiles Range、R2 資產 Range），合併後手動跑過成功。
- **SYNCR-1**：sync-rotating 實際頻率不足的偵測。證據：mini #999 `rotating-freshness.yml`（每小時檢查 R2 climate manifest `generated_at` ≤12 小時），合併後手動跑過成功。只偵測、排程本身未搬家。
- **CFW-1**：Workers 用量超過 6 成告警。證據：mini #999 `workers-usage.yml`（每 2 小時，當日 >6 萬發 Telegram），合併後手動跑過成功；實測 12,307／100,000，幾乎都來自名為 `mini-taiwan-pulse-staging` 的 Worker（名稱與實際用途不符，只記錄）。不升級、不直連的決定不變。
- **LINT-1**：前端禁讀非 public schema。證據：mini #999 ESLint 規則 `pulse/no-nonpublic-schema`，現況 0 違規。
- **AG-13**：新圖層上線即入倉的守門接 CI。證據：#975（純函式與 owner-local 檢查）＋mini #999 `check:warehouse-gate`（`layer-status.csv` 的 missing 只准比 PR base 少）。

## 已關閉（2026-11-10 入口文件差異檢核）

- **CI-5**：CI 從 R2 下載測試需要的資產（健檢 D10）。證據：mini #935（`a831c33d`，CI-4 B0）新增 `assets` job 與 `npm run check:assets`（依 lock 從 R2 下載比對 sha256），隨 v2.31.2 上線；origin/develop `ci.yml` 現有 `assets` job。只核對部分檔案的缺口另開 ASSET-1。
- **MCPK-1**：MCP 搜尋排序元件失效（OpenRouter key 回 401，`pulse_find_data` 降級為 deterministic_only）。證據（主 agent 2026-11-10 驗證）：使用者申請新的 OpenRouter key（只給 Jev 用）寫入 mini `.env`（原重複兩行合成一行；analysis-prod 的 `.env` 是指向它的 symlink）；向 OpenRouter 驗證回 200；`/mcp` 重連後 `pulse_find_data` ranking 回到 `jev`、9/9 候選完成評分；模型名 `typesafe/jev-1.13` 可正常呼叫（先前降級純粹是 key 失效，不是模型改名）。pulse-host collector 用的 OpenRouter key 是另一把、未動，仍歸 SEC-6。

## 已關閉（2026-11-10 多國跨夜：附證據）

> 計畫與流水帳：`.gis-agent-system/projects/2026-11-multi-country-night/PLAN.md`。

- **KRI18N-1**：南韓 50 層＋統計的英文、日文介面只抽查，沒有逐層驗。 104 層＋統計程式檢查，補 45 個類別篩選選項英日譯名，其餘 0 缺漏（ja 未人工逐句）。證據：mini #986。
- **RV-CA-DERIVED**：加拿大失業率／勞參率／就業率統計是否該標 derived（review F036／F073 修正時發現，未確認）。 查證後不用改：pipeline 直接取 StatCan 表 98-10-0485-01 公布值，recipes `derived:false` 正確。證據：2026-11-10 多國跨夜 PLAN 第 2 項。
- **KRSTAT-1**：南韓火災、交通事故統計補每萬人比率；火災某區某年 0 件會被標成「無資料」的程式問題。 0 件寫 0（潛在 bug，正式站未發生；回歸測試覆蓋）＋每萬人火災（2021–23）／交通事故（2025）4 層。證據：analytics #338、pulse-data #91、mini #978；R2 PUBLIC_VERIFIED。分母授權（jumin.mois.go.kr）為推定（依 data.go.kr 同系列「이용허락범위 제한 없음」），使用者 2026-11-10 接受，4 層保留。
- **JPRD-2**：決定日本主要道路的收費道路要不要在地圖上另外標示。 使用者 11-09 決定維持現狀（收費只在 popup 與篩選），不新增樣式語意。
- **JPRD-1**：日本主要道路補上市町村道（2026-10-28 使用者決定先不做）。 新圖層 jpMunicipalRoads（N13 2024，2,221 萬線段，依 6 地區切檔 64–216MB、z12 起，DISPLAY_ONLY）。證據：analytics #352、mini #988；抽 3 網格 z14 總長度比 1.0000。待發版才上 R2。
- **UKLZ-1**：規劃限制區 `gbPlanningConstraints` 縮到全英（z5.5）也看得到。 實為 2026-10-31 已做（analytics 234c70d7 retile_visibility、mini #784 隨 v2.19.0）；11-10 dev 實測全英 z5.5 熱區與 z8／z10 交接正常，補 r5 測試 mini #979。
- **UKLZ-2**：森林遊憩設施 `gbForestRecreation`（2.4 萬點）與樹木保護 TPO `gbTreeProtection` 單株（26 萬點）低縮放改熱區。 同 UKLZ-1（#784 隨 v2.19.0；mini #979 補測試）。
- **RV-F068**：加拿大 PMTiles 縮放範圍的資料端問題（review F068；前端部分已在 #845 修）。 查證後不用改：24 支 ca_*.pmtiles header min/max 與前端 source 一致，minzoom ≤3 低於全覽 z3.5。
- **IEW-11**：愛爾蘭第 11、12 波與大名冊（房價 PPR、公司 CRO）。 原第 11／12 波重評皆 HOLD（理由寫在 analytics ireland PLAN）；改做 IEADD-1 6 層。證據：analytics #348／#349、mini #985、pulse-data #99（6 包已發未組裝）。
- **UKD-1**：英國第 0–12 波累積的待拍板項（配色、授權依據、大檔縮檔、主題擺放等）。 使用者 11-09 全照建議；各項決定寫進 analytics `united_kingdom_opendata/waves/PLAN.md` §3（analytics #339）。C070 洪水區端點恢復，另開 UKFLOOD-1。
- **IEADD-1**：愛爾蘭未納入項目要不要補：AED、監獄、身障照護機構、pNHA（提議中自然遺產區約 630 處）、郡議會淹水分區 A/B（5/31 郡）、GSI 地下水洪水（NC-ND）、Bord na Móna 泥炭地界（授權不明）。 使用者 11-09 選「挑可做的」：AED、監獄、pNHA、郡議會淹水分區（4/31）、GSI 地下水淹水、泥炭開採沼地上線（mini #985）；身障機構不做（無地址）、Limerick 憑證過期待重試、PPR／CRO 暫緩。
- **IEWH-1**：愛爾蘭各波圖層都沒進 MCP 分析倉庫；NC-ND（淹水、侵蝕）是否可入倉未定。 使用者 11-09 選甲（NC-ND 原樣入倉並標授權、Coillte 不入倉）；64 層入倉，R2 倉庫 latest＝20261109T171745Z。證據：MCP #105、analytics #340、pulse-data #93／#94。剩統計 5 筆隨 AG-15 合併後 `--stats-cdn` 進倉；噪音圖缺向量檔。
- **UKLZ-3**：英國高爾夫點蓋住運動場地熱區。使用者 2026-11-10 選乙「維持現狀」，不改樣式、不登記例外。
- **MC-1**：主題識別名與顯示名拆開。查證已由 mini #733（`themeKey` 改為 country:title，摺疊狀態與測試都用此鍵）隨 v2.18.0 上線；南韓、愛爾蘭的「工商登記」「廢棄物」與台灣同名主題各自獨立。2026-11-10 查證關閉。

## Feature backlog index（2026-11-09 已封存）

各功能資料夾的 `backlog.md`（含 viz-library、agent-research-workbench、general-analysis 題庫 backlog）2026-11-09 讀過後整份封存到 [`docs/archive/2026-11-09/features/`](../../docs/archive/2026-11-09/features/)，索引見 [`docs/archive/README.md`](../../docs/archive/README.md) 2026-11-09 段。仍有效的項目已搬成各主題群的 `FB-*` 列，其餘項目 2026-11-09 經使用者確認後已關閉（見「已關閉（2026-11-09 封存清單清理）」）或併入目標列。之後待辦一律寫進本檔，不再新開 feature backlog。

設計／研究型 roadmap 未封存（只把未完成項搬進本檔）：`docs/features/i18n/ROADMAP.md`、`docs/research/cctv-finetune-roadmap-2026-09-29.md`、`docs/proposal/main-site-ai-gis-roadmap-2026-09-05.md`。gis-analysis 與垃圾車兩份路線圖 2026-11-09 已封存到 `docs/archive/2026-11-09/`（原處留指標）。

## 已關閉（2026-11-09 封存清單清理：使用者確認，附證據／理由）

> 2026-11-09 feature backlog 封存時未搬成新列的清單，使用者確認：已完成、明顯過時一律關閉；已併入者記在目標列；需決定的 9 條依使用者決定處理（保留者已開成 AG-16、AG-17、EMB-3D、NEWS-3）；可查證的 13 條查完後關閉或轉列（TLD-1、DCAT-1、ARTS-CAT、WASTE-CITY、JP-TOUR-2）。原文在各封存檔。

### 已完成（115 條）

- **agri-statistics**（[原檔](../../docs/archive/2026-11-09/features/agri-statistics/backlog.md)）
  - 9 項已完成（24 層統計上線）（依據：PR #227、檔內 production 驗收證據）
- **agriculture**（[原檔](../../docs/archive/2026-11-09/features/agriculture/backlog.md)）
  - 9 項已完成（Phase 3 六層＋農企業 3 層上線）（依據：檔內 2026-07-01 用戶確認）
- **allen-coral-atlas**（[原檔](../../docs/archive/2026-11-09/features/allen-coral-atlas/backlog.md)）
  - 8 項已完成（站主限定 Range、白名單、目視）（依據：檔內勾選）
- **animal-adoption**（[原檔](../../docs/archive/2026-11-09/features/animal-adoption/backlog.md)）
  - 6 項已完成（依據：檔內勾選（mig 353–360 套用、browser 驗收））
- **aquaculture**（[原檔](../../docs/archive/2026-11-09/features/aquaculture/backlog.md)）
  - AQ-2 3.1MB aquaculture_ponds_osm.pmtiles 部署策略（git 或 S3）（依據：CI-4：deploy/public-assets.lock.json 已含 aquaculture_ponds_osm（S3／R2 正本））
  - AQ-1 初始 3 層 PR／正式站證據確認（依據：PR #64（07-12）、#77（07-20）已合，之後多次發版）
- **atlas-layers**（[原檔](../../docs/archive/2026-11-09/features/atlas-layers/backlog.md)）
  - 4 項已完成（26 層接線、PMTiles 稽核、入倉、瀏覽器驗收）（依據：檔內勾選）
- **atlas-statistics**（[原檔](../../docs/archive/2026-11-09/features/atlas-statistics/backlog.md)）
  - 66 層統計接上 Statistics（依據：檔內勾選）
- **buildings-night-lights**（[原檔](../../docs/archive/2026-11-09/features/buildings-night-lights/backlog.md)）
  - BNL-1 README 與 changelog 狀態對齊（依據：檔內：2026-10-16 盤點關閉，#78／#80（v1.10.0））
- **bus**（[原檔](../../docs/archive/2026-11-09/features/bus/backlog.md)）
  - BUS-city-enum 擴充 BusCity 與城市清單（全台擴展）（依據：src/types/index.ts BusCity 已含 22 縣市＋8 組 BusGroup）
  - 6 項已完成（progress-based 架構等）（依據：檔內 commit b3bef73、bc4b3e9）
- **business-registry-company-layers**（[原檔](../../docs/archive/2026-11-09/features/business-registry-company-layers/backlog.md)）
  - 7 項已完成（B1–B3／A4、密度層）（依據：檔內勾選）
- **business-registry-industrial-layers**（[原檔](../../docs/archive/2026-11-09/features/business-registry-industrial-layers/backlog.md)）
  - 7 項已完成（依據：檔內勾選）
- **byok-chat**（[原檔](../../docs/archive/2026-11-09/features/byok-chat/backlog.md)）
  - 5 項已完成（BC-1、P1–P2、FX）（依據：PR #51、#52）
- **chart-hover-tooltip**（[原檔](../../docs/archive/2026-11-09/features/chart-hover-tooltip/backlog.md)）
  - 31 個圖表 tooltip 已套用（依據：commit d367a42、ca60346、057b9fd、7f2b71b、a4860c5）
- **civic-facilities-layers**（[原檔](../../docs/archive/2026-11-09/features/civic-facilities-layers/backlog.md)）
  - 2 項已完成（CF-0、CF-1）（依據：PR #74）
- **common-registration-addresses**（[原檔](../../docs/archive/2026-11-09/features/common-registration-addresses/backlog.md)）
  - 3 項已完成（依據：檔內勾選）
- **coral-reef-layers**（[原檔](../../docs/archive/2026-11-09/features/coral-reef-layers/backlog.md)）
  - 4 項已完成（本地整合與驗收）（依據：檔內勾選）
- **culture-layers**（[原檔](../../docs/archive/2026-11-09/features/culture-layers/backlog.md)）
  - CU-0 首批 5 層上線確認（依據：PR #72（v1.9.0），10-16 盤點關閉）
- **data-lifecycle-lean**（[原檔](../../docs/archive/2026-11-09/features/data-lifecycle-lean/backlog.md)）
  - DL-2 新聞、YouTube、水利署線上歷史保留期限（依據：2026-11-07 保留期限拍板：news_events、yt_live_history 180 天、iot_wra 30 天，gis-platform mig 505–510 已套用）
  - DL-1 Deep Archive 還原驗證（依據：2026-09-20 cold-archive.md）
- **demographics-statistics**（[原檔](../../docs/archive/2026-11-09/features/demographics-statistics/backlog.md)）
  - 2 項已完成（R2 發布、村里層）（依據：檔內勾選）
- **embeddable-map**（[原檔](../../docs/archive/2026-11-09/features/embeddable-map/backlog.md)）
  - 3 項已完成（EM-21、EM-13、EM-17）（依據：檔內 ✅、PR #125）
  - EM-11 嵌入底圖改放 R2（依據：src/embed/basemapStyle.ts 註明正式站 VITE_EMBED_BASEMAP_URL 指向 R2；CI-4 後資料皆走 R2）
- **environment-layers**（[原檔](../../docs/archive/2026-11-09/features/environment-layers/backlog.md)）
  - 6 項已完成（9 層接線、驗收、RPI 全台版）（依據：檔內勾選）
- **environment-statistics**（[原檔](../../docs/archive/2026-11-09/features/environment-statistics/backlog.md)）
  - 9 項已完成（37 層統計接線與驗收）（依據：檔內勾選）
- **er-hospital**（[原檔](../../docs/archive/2026-11-09/features/er-hospital/backlog.md)）
  - ERCard 已完成（依據：PR #91）
- **fire-rescue**（[原檔](../../docs/archive/2026-11-09/features/fire-rescue/backlog.md)）
  - 11 項已完成（含 G36 消防栓全國化）（依據：檔內勾選、TWL-9 已關）
- **funeral-layers**（[原檔](../../docs/archive/2026-11-09/features/funeral-layers/backlog.md)）
  - FN-1、FN-0、FN-8 已完成（依據：PR #107、#110；10-16 盤點確認正式站 200）
  - FN-4 套用 gis-platform mig 335_funeral（6 表）供跨主題分析（依據：gis-platform 有 418_funeral_enable_rls.sql（對 335 建的表開 RLS），推定 335 已套用）
- **global-climate**（[原檔](../../docs/archive/2026-11-09/features/global-climate/backlog.md)）
  - 12 項已完成（GC-1–7、TY-1 等）（依據：檔內勾選；collectors PR #24／#26／#27）
- **global-events**（[原檔](../../docs/archive/2026-11-09/features/global-events/backlog.md)）
  - 14 項已完成（七天情勢、避讓、INTEL 分頁等）（依據：PR #202／#205–#208／#215／#242）
  - INTEL 全球情勢分頁 CI／正式部署（依據：PR #215 已合（09-05），之後多次發版；只有 PR 證據 → 已加入 VIS-PACK 目視清單）
- **global-maritime**（[原檔](../../docs/archive/2026-11-09/features/global-maritime/backlog.md)）
  - v3 full-fidelity 與 GFW 航跡／格網 POC 已完成 24 項（依據：檔內勾選、mig 376／377）
- **harm-reduction**（[原檔](../../docs/archive/2026-11-09/features/harm-reduction/backlog.md)）
  - 無待辦（後續在 RV-7）（依據：檔內寫明已上線、RV-7 在 BACKLOG）
- **historical-flight-trails**（[原檔](../../docs/archive/2026-11-09/features/historical-flight-trails/backlog.md)）
  - 12 項已完成（v1／v2 發布、PR #313）（依據：檔內勾選、PR #313）
- **imagery**（[原檔](../../docs/archive/2026-11-09/features/imagery/backlog.md)）
  - 4 項已完成（依據：mig 160、d85f5be）
- **isobath**（[原檔](../../docs/archive/2026-11-09/features/isobath/backlog.md)）
  - ISO-0 前端接線（依據：PR #160、#161）
- **isr-satellite-monitor**（[原檔](../../docs/archive/2026-11-09/features/isr-satellite-monitor/backlog.md)）
  - 5 項已完成（依據：PR #185–#191）
- **jp-core-layers**（[原檔](../../docs/archive/2026-11-09/features/jp-core-layers/backlog.md)）
  - 9 項已完成（Batch 1／2、PR #199／#210、人口網格上 S3）（依據：PR #199、#210）
  - 日本全資料 S3 副本（小檔依 hash 存封存位置）（依據：CI-4 後所有資料檔以 S3 為正本（public-assets.lock.json））
- **jp-height-layers**（[原檔](../../docs/archive/2026-11-09/features/jp-height-layers/backlog.md)）
  - 7 項已完成（東京 pilot 與本地驗收）（依據：檔內勾選）
- **jp-medical-static**（[原檔](../../docs/archive/2026-11-09/features/jp-medical-static/backlog.md)）
  - 2 項已完成（第一批）（依據：檔內勾選）
  - exact payload 上傳與 CDN／production readback（依據：PR #298「record production release」；只有 PR 證據 → 已加入 VIS-PACK 目視清單）
- **jp-police-facilities**（[原檔](../../docs/archive/2026-11-09/features/jp-police-facilities/backlog.md)）
  - 3 項已完成（依據：檔內勾選）
  - 正式發布：git 提交、production 資產與瀏覽器驗收（依據：mini #224「add full-density police facilities layer」已在 master）
- **jp-religion-layers**（[原檔](../../docs/archive/2026-11-09/features/jp-religion-layers/backlog.md)）
  - JPR-2 宗教三檔走獨立 S3 deploy release（依據：CI-4 後資料檔皆走 S3／R2 lock）
  - JPR-0／1／1a 已完成（依據：檔內勾選）
- **jp-tourism-protected-heritage**（[原檔](../../docs/archive/2026-11-09/features/jp-tourism-protected-heritage/backlog.md)）
  - JP-TOUR-3 鳥獸保護與 Ramsar 授權／幾何 clearance（依據：manifest 已有 jpWildlifeProtection*、jpRamsarSites；#831 上線（VP-3 待目視））
- **labor-statistics**（[原檔](../../docs/archive/2026-11-09/features/labor-statistics/backlog.md)）
  - 9 項已完成（依據：PR #384）
- **landslide**（[原檔](../../docs/archive/2026-11-09/features/landslide/backlog.md)）
  - 4 項已完成（依據：檔內勾選）
- **layer-manifest**（[原檔](../../docs/archive/2026-11-09/features/layer-manifest/backlog.md)）
  - LM-REL-1 manifest 涵蓋的 gitignored 資產實際部署與抽樣 browser（依據：CI-4：public-assets.lock.json＋check-assets 比對 R2 sha；Release-assets 已在 11-08 勾選關閉）
- **livestock**（[原檔](../../docs/archive/2026-11-09/features/livestock/backlog.md)）
  - LS-1 7 層上線確認（依據：PR #55（v1.7.0））
- **marine-observations**（[原檔](../../docs/archive/2026-11-09/features/marine-observations/backlog.md)）
  - 5 項已完成（依據：檔內勾選）
  - push／PR／merge／deploy（等授權）（依據：develop layerManifest 已有 marineObservationCwa／marineObservationIsohe；#961 已修其 7 天曲線）
- **monitor-grid-static**（[原檔](../../docs/archive/2026-11-09/features/monitor-grid-static/backlog.md)）
  - 4 項已完成（八版、九版等）（依據：PR #121）
- **monitor-split**（[原檔](../../docs/archive/2026-11-09/features/monitor-split/backlog.md)）
  - MS-1 窄版座標定稿（依據：2026-08-16 changelog 二版）
- **mountain-safety**（[原檔](../../docs/archive/2026-11-09/features/mountain-safety/backlog.md)）
  - MS-0 兩層對齊（依據：檔內勾選）
  - MS-0-RELEASE PR 與正式站證據補齊（依據：PR #99（2026-08-02）已合，之後多次發版；只有 PR 證據 → 已加入 VIS-PACK 目視清單）
- **network-structures**（[原檔](../../docs/archive/2026-11-09/features/network-structures/backlog.md)）
  - 5 項已完成（依據：PR #222）
- **news**（[原檔](../../docs/archive/2026-11-09/features/news/backlog.md)）
  - NEWS-7 補建上游 docs/handoff/news.md（依據：analytics docs/handoff/news.md 已存在）
  - collector 與分類聚合已完成（依據：mig 162–165）
- **noise-layers**（[原檔](../../docs/archive/2026-11-09/features/noise-layers/backlog.md)）
  - NOISE-3 push／PR／發布資產與前端（依據：PR #213（2026-09-03）「撿回擱置的噪音六圖層（含 S3 資產補上傳）」）
  - NOISE-0／1／2 已完成（依據：檔內勾選）
- **owner-gated-layers**（[原檔](../../docs/archive/2026-11-09/features/owner-gated-layers/backlog.md)）
  - OG-1 anon key 濫用防護（Spend Cap）（依據：BACKLOG 已關 OG-1：Spend Cap 10-17 已開）
  - OG-5（feature 版）PowerCard 匿名者看到永久 loading 假象（依據：PR #141「UNIT OUTPUT 權限狀態修復」；chart-hover backlog 記載 isAccessDenied() 已分流為 denied 並顯示「需登入後檢視」）
  - Phase 1–3 與電廠洩漏修補已完成（依據：PR #60、#62、#63；gis-platform #28／#30）
- **parking**（[原檔](../../docs/archive/2026-11-09/features/parking/backlog.md)）
  - PK-1 Batch 3 與時間軸回放上線確認（依據：10-16 盤點：develop 含 cea20cfe、a3247e08）
  - Batch 3 與回放已完成（依據：mig 288）
- **pla-activity**（[原檔](../../docs/archive/2026-11-09/features/pla-activity/backlog.md)）
  - PA-9／PA-11 已完成（依據：mig 337、PB-33）
- **property-value**（[原檔](../../docs/archive/2026-11-09/features/property-value/backlog.md)）
  - PV-1 四份 PMTiles 與 admin json 上線（依據：PR #295／#296（v1.20.0））
- **real-estate**（[原檔](../../docs/archive/2026-11-09/features/real-estate/backlog.md)）
  - RE-CustomLayer 上線確認（依據：PR #32（v1.5.0））
  - RE-2025Q4 等 2025Q4 全國鏡像後重跑（依據：src/lib/realEstateTime.ts RE_PERIODS 已含 2025Q4、2026Q1）
  - 6 圖層上線（依據：PR #31）
- **religion**（[原檔](../../docs/archive/2026-11-09/features/religion/backlog.md)）
  - RL-1 宗教 6 層上線（依據：PR #101（v1.11.0））
  - RL-2 Supabase 表補 deity_family（已作廢，表已刪）（依據：mig 510 已刪表；檔內寫作廢）
- **road-congestion**（[原檔](../../docs/archive/2026-11-09/features/road-congestion/backlog.md)）
  - RC-1 mig、PMTiles 上線（依據：gis-platform #82 mig 386）
  - v1 省道路況已完成（依據：changelog）
- **social-statistics**（[原檔](../../docs/archive/2026-11-09/features/social-statistics/backlog.md)）
  - 10 項已完成（45 層統計上線）（依據：檔內勾選）
- **static-to-cdn**（[原檔](../../docs/archive/2026-11-09/features/static-to-cdn/backlog.md)）
  - STC-1 25 個 snapshot 上線（依據：PR #54（v1.6.0））
- **statistics-comparability**（[原檔](../../docs/archive/2026-11-09/features/statistics-comparability/backlog.md)）
  - 3 項已完成（本地測試、build、browser）（依據：檔內勾選）
  - 以 receipt 重驗 preview pointer、SHA 與 loader（依據：mini #255（statistics-comparability recovery）已合併且在 master，之後多次發版）
  - release handoff（immutable 先行、current.json 後更新）（依據：同上 #255）
  - production readback、部署與實體手機證據（依據：同上 #255）
- **street_trees_taipei_diff**（[原檔](../../docs/archive/2026-11-09/features/street_trees_taipei_diff/backlog.md)）
  - STD-0 上線確認（依據：PR #65／#67（v1.8.0））
- **telecom-world-layers**（[原檔](../../docs/archive/2026-11-09/features/telecom-world-layers/backlog.md)）
  - 8 項已完成（海纜、Ookla、RIPE Atlas 等）（依據：檔內勾選）
  - Ookla 下一季前四個資產改走 S3（依據：CI-4：public-assets.lock.json 已含 ookla_*，且有帶季度檔名 ookla_fixed_global_20260930.pmtiles）
- **terrain-vector**（[原檔](../../docs/archive/2026-11-09/features/terrain-vector/backlog.md)）
  - 坡度坡向向量分級已完成（依據：changelog）
- **tourism-layers**（[原檔](../../docs/archive/2026-11-09/features/tourism-layers/backlog.md)）
  - TO-2 D 類 3 檔上傳 S3 與正式站驗證（依據：CI-4 後 public-assets.lock.json 含 public/tourism/ 12 檔、R2 sha 比對）
  - TO-1 12 層首發（依據：PR #82）
- **tourist-shuttle**（[原檔](../../docs/archive/2026-11-09/features/tourist-shuttle/backlog.md)）
  - TS-1 route JSON、mig 284 與正式站確認（依據：路線檔走 bus-gz-cache 同步家族（site_manifest.py L69／L80、pull-deploy-assets.sh L293），不在 lock 是設計如此）
  - v1 接線與驗收（依據：changelog）
- **transport-hub-display**（[原檔](../../docs/archive/2026-11-09/features/transport-hub-display/backlog.md)）
  - 2 項已完成（依據：PR #217）
  - deploy／production browser（依據：PR #217（09-05）已合，之後多次發版；只有 PR 證據 → 已加入 VIS-PACK 目視清單）
- **tree-layers**（[原檔](../../docs/archive/2026-11-09/features/tree-layers/backlog.md)）
  - TL-1 5 個大檔上傳（依據：10-16 盤點正式站 200/206）
  - TL-4、TL-0 已完成（依據：PR #83）
- **urban-form**（[原檔](../../docs/archive/2026-11-09/features/urban-form/backlog.md)）
  - UF-1、UF-3 上線（依據：PR #71（v1.9.0））
- **urban-heat-lst**（[原檔](../../docs/archive/2026-11-09/features/urban-heat-lst/backlog.md)）
  - UH-2 上傳熱島 PMTiles（依據：10-16 正式站 206）
  - UH-0／3／4 已完成（依據：changelog）
- **urban-zoning**（[原檔](../../docs/archive/2026-11-09/features/urban-zoning/backlog.md)）
  - UZ-4、UZ-0、UZ-6 已完成（依據：PR #73、#100）
- **water-resources**（[原檔](../../docs/archive/2026-11-09/features/water-resources/backlog.md)）
  - WR-1 lakesPondsOsm 上線（依據：10-16 正式站 206）
  - WR-2 11.3MB PMTiles 走 git 或 S3（依據：CI-4：lakes_ponds_osm 已在 public-assets.lock.json）
- **vessel-watch**（[原檔](../../docs/archive/2026-11-09/features/vessel-watch/backlog.md)）
  - 已完成 9 項（VW-3、VW-7、VW-8、VW-9、VZ-1–4、VZ-8、兩批 MMSI 排除）（依據：mig 361–366、PR #146、collectors 39efbcc）
- **welfare-layers**（[原檔](../../docs/archive/2026-11-09/features/welfare-layers/backlog.md)）
  - WF-1 預設開啟三層（使用者拍板不開）（依據：2026-08-13 使用者拍板維持全關）
- **agent-research-workbench**（[原檔](../../docs/archive/2026-11-09/features/agent-research-workbench/backlog.md)）
  - 約 30 項已完成（統計 adapter、空間 kernel、result collection、geocoder consent、Valhalla POC、M2 卡、Phase A／B、Codex 配對等）（依據：檔內勾選；現行 MCP 已有 pulse_isochrone、pulse_geocode_address、pulse_show_result 等工具）
- **general-analysis**（[原檔](../../docs/archive/2026-11-09/features/general-analysis/question-bank-backlog-20260927.md)）
  - ✅ 已入倉可答的題目（基礎設施周邊、淹水×房價、畜牧分佈、新聞持續性、多縣市並排等約 10 題）（依據：檔內標 ✅；10 月 Agent 改版題庫 3/20→18/20（記憶 feedback_agent_iteration_method））
- **i18n**（[原檔](../../docs/features/i18n/ROADMAP.md)）
  - P0–P5 與收尾全部完成（工具列、側欄、說明框、圖例、監測、衛星、時間軸、會員、AI 介面、站名、底圖語言）（依據：PR #576、#603–#608 等，隨 v2.9.0 上線）
- **agent-research-workbench**（[原檔](../../docs/features/agent-research-workbench/gis-analysis-roadmap.md)）
  - M3 向量與行政區交叉分析（spatial join、buffer、nearest、cluster、版本化邊界）（依據：MCP 已上線 pulse_show_nearby、pulse_region_rank、pulse_spatial_stats、pulse_cross_analysis（ADR-0022 A 10-21））
  - M7 Production 化（auth、TLS、監控、部署）（依據：research-gateway 已正式部署（SEC-7 指 gis-platform #170；VP-12 為正式站實機驗收））
- **main-site-ai-gis-roadmap-2026-09-05**（[原檔](../../docs/proposal/main-site-ai-gis-roadmap-2026-09-05.md)）
  - G0 分析語意修正（missing≠0、樣本截斷、結果契約）（依據：MCP 規則與倉庫回答格式已強制「未涵蓋不寫 0」；ADR-0022 結果契約）
  - Q1／P1 AI 結果問答與分析規劃（依據：pulse-research MCP＋pulse-conductor 分派已上線（取代 BYOK planner））
  - A2 路網可達性（版本化路網、不可達不補假結果）（依據：pulse_isochrone 上線；交通可及性模擬 v2.20.0（#801））
- **waste-collection**（[原檔](../../docs/features/waste-collection/research/roadmap.md)）
  - Phase 1 Track A：TGOS 7 天批次與 unified callback，22 縣市 stops 進 DB（依據：handoff.md：hwms 22 縣市、3,991 路線、308K unified stops 已入 waste_collection_stops）
  - Phase 3 時刻表捷運式動畫（22 縣市）（依據：wasteSchedule 圖層與 WasteScheduleScene.ts 已上線（v1 直線插值））
  - Phase 4.3 ETL UNIQUE constraint（每天少寫 5 萬重複列）（依據：handoff.md 記載 migration 458 與 collectors #148 去重）

### 明顯過時（100 條）

- **agriculture**（[原檔](../../docs/archive/2026-11-09/features/agriculture/backlog.md)）
  - 農企業 GeoJSON 座標精度與冗欄位太大，等上游出瘦身版（依據：農企業層已改站主資料（OWD／WA-1 已關），上游瘦身前提不存在）
  - 3 個農企業 GeoJSON 約 34MB 在 style.load 一次載入，超過門檻才評估 lazy load（依據：同上，農企業層已改站主資料，不再隨首屏載入 34MB）
- **atlas-layers**（[原檔](../../docs/archive/2026-11-09/features/atlas-layers/backlog.md)）
  - 疏濬工程低精度座標改空心符號（依據：目前已用 popup 標示，效益小）
- **atlas-statistics**（[原檔](../../docs/archive/2026-11-09/features/atlas-statistics/backlog.md)）
  - 電子發票行業門檻待月份多了再調（依據：條件觸發、無期限，效益小）
- **bloom-experiments**（[原檔](../../docs/archive/2026-11-09/features/bloom-experiments/backlog.md)）
  - BE-6 bloom 改重 RPC 時補 loading task（依據：條件觸發（目前輕量不需要），規則已由 lint pulse/loader-rpc-with-loading 守）
- **buildings-night-lights**（[原檔](../../docs/archive/2026-11-09/features/buildings-night-lights/backlog.md)）
  - BNL-2 同一 GL context 同時跑兩個 Three.js bloom scene（依據：觸發條件（產品要同時顯示）未出現）
- **bus**（[原檔](../../docs/archive/2026-11-09/features/bus/backlog.md)）
  - BUS-lazy-load-routes 路線 JSON 依城市 lazy load（依據：公車全台已上線多月，沒有效能問題回報；屬無觸發條件的優化）
  - BUS-max-instances 是否升到 1–2 萬（依據：同上）
  - BUS-city-filter-progress ensureProgressPaths 加城市過濾（依據：同上）
  - BUS-preprocess-script 建 build_bus_routes.py（依據：scripts 無此檔，但全台擴展已用別的路徑完成）
- **business-registry-company-layers**（[原檔](../../docs/archive/2026-11-09/features/business-registry-company-layers/backlog.md)）
  - BR-C-202609 202609 新版資料到位時換檔名不覆寫（依據：新版資料到位改由每週更新清單（ADR-0024）偵測提醒）
- **byok-chat**（[原檔](../../docs/archive/2026-11-09/features/byok-chat/backlog.md)）
  - BC-6 Anthropic 進階檔開 extended thinking（依據：條件觸發、無需求）
  - BC-7 Phase 4：站方付費額度／pin 到 Monitor／tool 目錄改 manifest（依據：AR-43、AR-44 已在 BACKLOG 關閉（被 MCP 取代／無需求））
- **chart-hover-tooltip**（[原檔](../../docs/archive/2026-11-09/features/chart-hover-tooltip/backlog.md)）
  - 靠近上緣往下翻的 tooltip 只有單元測試、沒瀏覽器驗證（依據：檔內自評架構風險低，只是記錄）
  - TimelineDock 新聞密度柱刻意不改（依據：明確不做）
- **civic-facilities-layers**（[原檔](../../docs/archive/2026-11-09/features/civic-facilities-layers/backlog.md)）
  - CF-5 iPostBoxes payment_method 空值（產品要顯示才處理）（依據：觸發條件無人提出，效益小）
- **common-registration-addresses**（[原檔](../../docs/archive/2026-11-09/features/common-registration-addresses/backlog.md)）
  - BR-B4-NEXT 202609 新檔到位換檔名（依據：同上，由每週更新清單偵測）
- **culture-layers**（[原檔](../../docs/archive/2026-11-09/features/culture-layers/backlog.md)）
  - CU-3 arts_events 每月整檔更新 SOP（依據：arts_events 已轉站主資料＋CI-4 移出 git，「替換 public/culture」流程已不適用）
  - CU-4 venue 粒度與空白變體由上游改善（依據：P3、無進展）
- **earthquake-replay**（[原檔](../../docs/archive/2026-11-09/features/earthquake-replay/backlog.md)）
  - EQ-3 沙灘球鋸齒改 SVG path（依據：純美觀，無人反映）
  - EQ-4 town_intensity autovacuum 觀察（依據：檔內寫無需動作、僅記錄）
- **education-layers**（[原檔](../../docs/archive/2026-11-09/features/education-layers/backlog.md)）
  - EDU-14 補習班取消抽稀（使用者已拍板維持）（依據：使用者 08-09 已拍板維持抽稀）
- **embeddable-map**（[原檔](../../docs/archive/2026-11-09/features/embeddable-map/backlog.md)）
  - EM-07 facade 模式（先縮圖再載入）（依據：檔內降級為純效能優化）
  - EM-22 popup 欄位標籤擴充（依據：小、無需求）
- **environment-layers**（[原檔](../../docs/archive/2026-11-09/features/environment-layers/backlog.md)）
  - commit 時正式 git add river_rpi_segments.geojson（依據：CI-4 已把 public 資料檔移出 git，題目消失）
  - Zeabur collector 啟用後再看即時 4 層（依據：收集器已搬 pulse-host，Zeabur 前提不存在；如需目視併 VIS-PACK）
  - 輻射 ≥0.2 紅框非官方分級，要對齊需上游門檻（依據：目前已標為提示性質）
  - cmux 背景 surface 無法跑 Mapbox（驗收注意事項）（依據：不是待辦，是操作注意）
- **environment-statistics**（[原檔](../../docs/archive/2026-11-09/features/environment-statistics/backlog.md)）
  - 環境 catalog 約 211KB 在首屏共享 chunk，需要時走家族 lazy details（依據：2026-11-08 使用者決定首屏維持現狀（HOME-1／PERF-1 已關））
  - 四個 GeoJSON 正式 git add（依據：CI-4 已把資料檔移出 git）
- **er-hospital**（[原檔](../../docs/archive/2026-11-09/features/er-hospital/backlog.md)）
  - ER-3 急救責任醫院名單變動時核對命中率（依據：條件觸發、非 release gate）
- **fire-rescue**（[原檔](../../docs/archive/2026-11-09/features/fire-rescue/backlog.md)）
  - FR-adr-blaze-removal 補 ADR 記錄火焰特效移除（依據：過小，backlog 內已有記錄）
  - FR-station-csv-schema 兩份消防站 CSV 欄位順序不同（依據：消防圖層已全國化（TWL-9 已關），CSV 欄位順序屬上游小問題）
- **global-climate**（[原檔](../../docs/archive/2026-11-09/features/global-climate/backlog.md)）
  - GC-7b CAMS bbox 擴域（依據：觸發條件（使用者要全球覆蓋）未出現）
  - GC-11 海流 × 船舶軌跡疊圖分析（依據：構想、無需求）
- **global-maritime**（[原檔](../../docs/archive/2026-11-09/features/global-maritime/backlog.md)）
  - 下一次 probe metadata 加入完整 wall time（依據：GFW 收集等授權停用（GFW-1））
- **imagery**（[原檔](../../docs/archive/2026-11-09/features/imagery/backlog.md)）
  - IMG-upstream-handoff 上游 imagery handoff 補前端 loader／hook 清單（依據：文件小項；#871 影像改讀 R2 manifest 後原檔名清單已過時）
- **jma-live-layers**（[原檔](../../docs/archive/2026-11-09/features/jma-live-layers/backlog.md)）
  - JMA-9 雲圖在亮色底圖可讀（依據：「需要的話」，無人提）
  - JMA-13 分析圖點擊讀值（依據：P3 機會型）
  - JMA-11 雪覆蓋多日合成（依據：P3 需要時再做）
  - JMA-16 梅雨地方界線精修（依據：P3 需要時）
  - JMA-6 積雪深點擊讀值（依據：P3，列 NO_POPUP ledger）
- **jp-core-layers**（[原檔](../../docs/archive/2026-11-09/features/jp-core-layers/backlog.md)）
  - 上游兩支 _manifest.json 已改未提交（patch 在舊 scratchpad）（依據：舊 session scratchpad 多半已消失；上游檔需另查）
  - 上游 handoff／catalog 反向引用本 feature 資料夾（依據：過小文件連結）
  - 鐵道加線寬滑桿（依據：小 UX，無人提）
  - auto-flyTo JAPAN_CAMERA 座標微調含沖繩（依據：10-28 國家主體化後改用國家全覽視角（z5））
  - Locations 面板加「日本」跳點（依據：國家選單（v2.16.0）已取代）
  - 上游 handoff 3.1 節學校切片配方（-Z4 -z14 會產 54MB）更正（依據：只在舊 codex 分支的上游文件更正，日本學校層已上線）
- **jp-medical-static**（[原檔](../../docs/archive/2026-11-09/features/jp-medical-static/backlog.md)）
  - 延期：疫情、collector、排程（依據：檔內標延期）
- **jp-water**（[原檔](../../docs/archive/2026-11-09/features/jp-water/backlog.md)）
  - JPW-1 上游提供 release.json 與 asset SHA（依據：jpWater 已改站主限定私人資料（#458），release.json 前提不適用）
  - JPW-3 橫濱水位站接觀測序列（依據：P2 條件型，無需求）
- **layer-manifest**（[原檔](../../docs/archive/2026-11-09/features/layer-manifest/backlog.md)）
  - LM-SPEC-1 拆 layerParamsSpec.ts 上半段型別與 builder（依據：G008 已關（無具體痛點不拆大檔））
- **livestock**（[原檔](../../docs/archive/2026-11-09/features/livestock/backlog.md)）
  - LS-3 低精度 769 場視覺處理再評估（依據：P3、無人提）
- **monitor-grid-static**（[原檔](../../docs/archive/2026-11-09/features/monitor-grid-static/backlog.md)）
  - MG-1 沙盒模擬流式高度（依據：觸發條件未出現）
  - MG-2 alertBoard +5px、situationOverview +11px 微幅溢出（依據：檔內寫只在影響閱讀時才追）
  - MG-3 偶發 1 failed／440 測試（依據：之後全綠；CI 已重構（#899 等））
- **monitor-split**（[原檔](../../docs/archive/2026-11-09/features/monitor-split/backlog.md)）
  - MS-9 split 在 1440 以下退化成單欄（刻意不修）（依據：檔內寫刻意不修，使用者沙盒定稿）
  - MS-11 dock 版災害四卡比照 split 拆列（依據：dock 非主要模式，純美觀）
  - MS-10 layersWidth 目前是 no-op（依據：檔內註明不是 bug）
  - MS-8 沙盒寫入 5 個 widget 實測最小高度並警告（依據：與 MG-1 同類，觸發條件未出現）
  - MS-4 mapPaddingRight 觀察後移除（依據：小清理）
  - MS-6 兩份沙盒維護成本重估（依據：檔內判斷維持現狀）
- **news**（[原檔](../../docs/archive/2026-11-09/features/news/backlog.md)）
  - NEWS-4 sidebar「臺灣即時新聞」清單（依據：#215 INTEL 分頁已提供新聞清單）
- **owner-gated-layers**（[原檔](../../docs/archive/2026-11-09/features/owner-gated-layers/backlog.md)）
  - OG-3 第一個 ui 鎖圖層出現時驗收鎖頭→登入即開（依據：條件觸發，目前無 ui 鎖圖層）
  - OG-4（feature 版）powerPlants 總圖恢復給站主（依據：觸發條件未出現；站主改走 facPrimary 與站主資料（OWD））
- **pla-activity**（[原檔](../../docs/archive/2026-11-09/features/pla-activity/backlog.md)）
  - PA-4 794×1115 版型 3 張配準失敗（依據：檔內寫樣本變多才處理）
  - PA-6 回放速度、暫停與拖曳（依據：檔內「夠用」）
  - PA-8 日期正則寫死 0600、未偵獲時共艦未記 0（使用者決定先不改）（依據：使用者 08-03 已決定不改）
- **real-estate**（[原檔](../../docs/archive/2026-11-09/features/real-estate/backlog.md)）
  - RE-ADR-CustomLayer 補 ADR：放棄點層 hover 換效能（依據：過小文件項）
- **religion**（[原檔](../../docs/archive/2026-11-09/features/religion/backlog.md)）
  - RL-4 「其他神祇」4,276 筆是否細分（依據：等使用回饋，無人提）
- **static-to-cdn**（[原檔](../../docs/archive/2026-11-09/features/static-to-cdn/backlog.md)）
  - STC-2 /static-rpc/ 建 Cloudflare cache rule（依據：主站已改 Workers＋R2（ZB-4、#918 static-rpc 改 CDN），舊 nginx 路徑前提不存在）
- **street_trees_taipei_diff**（[原檔](../../docs/archive/2026-11-09/features/street_trees_taipei_diff/backlog.md)）
  - STD-2 多個 Wayback 基準快照（依據：條件觸發、無需求）
- **telecom-world-layers**（[原檔](../../docs/archive/2026-11-09/features/telecom-world-layers/backlog.md)）
  - 更完整海纜幾何需可合法再散布來源（依據：無來源、無需求）
  - Ookla 兩套配色預設值待實際使用後確認（依據：過小）
- **terrain-vector**（[原檔](../../docs/archive/2026-11-09/features/terrain-vector/backlog.md)）
  - TV-1 是否套用 mig 289_h3_terrain（56,376 cells）（依據：ADR-0026：不會變的資料不進 Supabase，應走 PMTiles／R2；原案前提已被取代）
  - TV-3 AOI 地形統計前端入口（依據：觸發需求未出現；GUI-4 範圍圈選涵蓋類似需求）
- **tourist-shuttle**（[原檔](../../docs/archive/2026-11-09/features/tourist-shuttle/backlog.md)）
  - TS-3 sub-route 級精準幾何（依據：需先驗 TDX 是否提供，無需求）
  - TS-4 upstreamRegistry 沿用 bus_realtime id 是否合理（依據：觸發條件未出現）
- **transport-hub-display**（[原檔](../../docs/archive/2026-11-09/features/transport-hub-display/backlog.md)）
  - 取得捷運站體範圍才開 Polygon 模式（依據：條件觸發）
- **tree-layers**（[原檔](../../docs/archive/2026-11-09/features/tree-layers/backlog.md)）
  - TL-5 全國行道樹上游瘦身（去 lat/lon 冗欄）（依據：條件觸發、效益未量化）
- **urban-heat-lst**（[原檔](../../docs/archive/2026-11-09/features/urban-heat-lst/backlog.md)）
  - UH-A 維持不做 popup ΔT（除非有需求）（依據：決策紀錄、不是待辦）
- **vessel-watch**（[原檔](../../docs/archive/2026-11-09/features/vessel-watch/backlog.md)）
  - VW-1 回補 2026-02-03～02-27 S3 逐檔版面（依據：vessel_watch_positions 2026-11-07 起保留 180 天，2 月資料回補後會被清；S3 正本已永久保存（比照 TD-1 不回補））
  - VZ-7（選）進出事件表與事件列表（依據：檔內標「選」）
  - VW-4 週掃排程化（使用者刻意手動）（依據：使用者先前已決定維持手動週掃）
- **viz-library**（[原檔](../../docs/archive/2026-11-09/features/viz-library/BACKLOG.md)）
  - 5 倉庫長期存放 Google geocode 座標是否違反條款（依據：2026-10-09 授權政策：Google 座標維持不標注，同類意見判 NA）
  - 6 allDescriptors() 無快取（依據：檔內寫目前無可感延遲）
- **welfare-layers**（[原檔](../../docs/archive/2026-11-09/features/welfare-layers/backlog.md)）
  - WF-9 社福 9 張 Supabase reference 表 migration（依據：ADR-0026：不會變的資料不進 Supabase；跨主題分析改走 MCP 倉庫）
  - WF-13 BYOK DATASET_WHITELIST 未加社福 9 層（依據：BYOK 資料問答已由 pulse-research MCP 倉庫取代（AR-43 已關））
- **agent-research-workbench**（[原檔](../../docs/archive/2026-11-09/features/agent-research-workbench/backlog.md)）
  - 正式服務拓樸 5 項（同源 /api/research/v1、Gateway sidecar、MCP stdio、state store、分項驗收）（依據：research-gateway 已部署（SEC-7 提 gis-platform #170）、MCP 已日常使用；VP-12 等正式站實機驗收另列）
  - 地址作為探索起點 4 項（共用流程、新 command 同步檢查、排查順序、未註冊資料說明）（依據：pulse_geocode_address＋pulse_show_nearby 已上線，pulse-conductor skill 已固定流程）
  - 09-14 增量 4 項（新 grid 配對 mobile、第二個 library asset、network 證據、學區與實價資料）（依據：Research Library 路線已被 MCP 倉庫（ADR-0022／0023）取代）
  - Implementation backlog 11 項（holes geometry、正式 HTTPS 部署、桌面 MCP 日常、本地快取、共用 catalog、估價、私有 artifact、S3-only 等）（依據：原 workbench 規劃；正式部署已透過 research-gateway 完成，其餘被倉庫組裝（ADR-0023）取代）
- **general-analysis**（[原檔](../../docs/archive/2026-11-09/features/general-analysis/question-bank-backlog-20260927.md)）
  - Jev 路由器 pulse_route_request 寫入題型、路由正確率 ≥80%（依據：現行 MCP 工具無 pulse_route_request，改由 pulse-conductor skill 分派）
- **i18n**（[原檔](../../docs/features/i18n/ROADMAP.md)）
  - 「其他」603 行歸類後分到各階段（依據：近似指標，非具體待辦）
  - 後台 29 行不翻、新聞警報內文不翻（依據：使用者已決定不翻）
- **agent-research-workbench**（[原檔](../../docs/features/agent-research-workbench/gis-analysis-roadmap.md)）
  - M1 三類 pilot：新聞非空樣本、統計 boundary join、醫院資產證據（依據：統計已接行政界（ARW backlog 勾選），MCP 倉庫已涵蓋新聞；09-15 後文件未更新）
- **cctv-finetune-roadmap-2026-09-29**（[原檔](../../docs/research/cctv-finetune-roadmap-2026-09-29.md)）
  - 台北監視器擋國外 IP 的收集方案（VPN 或台灣雲端）（依據：使用者已回台，10-21 收集結束）
- **main-site-ai-gis-roadmap-2026-09-05**（[原檔](../../docs/proposal/main-site-ai-gis-roadmap-2026-09-05.md)）
  - M1 手機 App 封裝（依據：未見任何進展，北極星未列 App）
- **waste-collection**（[原檔](../../docs/features/waste-collection/research/roadmap.md)）
  - Phase 1B.2／1B.3 新北台南 OSRM 收尾、高雄 5/9 落差查證（BL-9、BL-14）（依據：5 月舊項；OSRM map-matching 已上線（waste_trails_matched_daily））
  - 待拍板 Q1–Q4（callback 誰寫、視覺選項、台中 GPS、TGOS 節奏）（依據：Q1、Q2、Q4 已因實作完成而失效；Q3 併入 1B.1）

### 使用者決定關閉（6 條）

- **bloom-experiments**（[原檔](../../docs/archive/2026-11-09/features/bloom-experiments/backlog.md)）
  - BE-7 真 UnrealBloomPass（風險大、投報低）（C：使用者 2026-11-09 決定關閉（風險大、效果不確定））
- **funeral-layers**（[原檔](../../docs/archive/2026-11-09/features/funeral-layers/backlog.md)）
  - FN-7 OSM 與都計墓地差集分析（F：使用者 2026-11-09 決定關閉）
- **tourism-layers**（[原檔](../../docs/archive/2026-11-09/features/tourism-layers/backlog.md)）
  - TO-4 交互分析候選（民宿聚落×吸引核等）（G：使用者 2026-11-09 決定關閉（需要時由 Agent 分析現做））
- **cctv-finetune-roadmap-2026-09-29**（[原檔](../../docs/research/cctv-finetune-roadmap-2026-09-29.md)）
  - 目標 2 衛星圖＋道路模型、目標 3 整合還原路口（I：使用者 2026-11-09 關閉勾選項；目標 2、3 保留在 cctv roadmap（保留中的長期目標，非放棄），N 群留指標）
  - 緊急車輛每類 100 個以上後做裁切分類器（I：同上（緊急車輛裁切分類器保留在 roadmap §10.5））
- **main-site-ai-gis-roadmap-2026-09-05**（[原檔](../../docs/proposal/main-site-ai-gis-roadmap-2026-09-05.md)）
  - E1 情報事件↔周邊分析↔Monitor 卡（H：使用者 2026-11-09 決定關閉（情報牆暫停））

### 查證後關閉（4 條）

- **jma-live-layers**（[原檔](../../docs/archive/2026-11-09/features/jma-live-layers/backlog.md)）
  - JMA-4 解析積雪深以真實發布幀播放（查證 2026-11-09：manifest `jmaSnowDepth` 已改讀發布幀（RPC get_weather_imagery_manifest → R2 PNG，#871）；正式站是否有實幀播放未目視）
  - JMA-7 其餘發布幀產品以真實資料驗證（同 P-101 查證）
- **tree-layers**（[原檔](../../docs/archive/2026-11-09/features/tree-layers/backlog.md)）
  - TL-2 上游補 7 個 dataset catalog（目前 catalog_missing）（查證 2026-11-09：行道樹 7 層（streetTreesNational、streetTreesTaipei3epoch、streetTreesTaipeiDiff、protectedTreesNational、riversideTreesTaipei、treePitsTaipei 等）manifest upstream 皆已 verified）
- **main-site-ai-gis-roadmap-2026-09-05**（[原檔](../../docs/proposal/main-site-ai-gis-roadmap-2026-09-05.md)）
  - S1 共用圖層搜尋（manifest 派生索引、alias）（查證 2026-11-09：側欄 LayersPanel、站內 AI catalogTools 與 MCP 經 MainMapConnection→discovery.ts 都用 `src/lib/layerSearch` 同一索引）

### 已併入（目標列已關閉）（1 條）

- **isr-satellite-monitor**（[原檔](../../docs/archive/2026-11-09/features/isr-satellite-monitor/backlog.md)）
  - ISR-MON-5 ISR collector 在 collector_status 無專屬列（已併入 DIO-4，DIO-4 已關閉）

## 已關閉（2026-11-08 單一入口整理：已完成，附證據）

- **CI-2**：清理「讀 src 原始碼再 regex 比對」的測試（2026-11-08，PR #904）。 已完成：loading（改規則 `pulse/loader-rpc-with-loading`）、mapReadyTick（改行為測試）、dayPrefetch 原始碼那條（刪）、layerConsistency 鐵則 4（規則 `pulse/sidebar-shared-param-controls`＋行為測試）、monitorResourceCards（改行為測試）；補漏 card、privacy、seo（改 ESLint 內建規則）。保留並附理由：hookLineFill、hookPoint、r5Heatmap、mobileTimelineTheme、mapContextCountry、warehouseResultRestore、LayerSidebar。待拍板：energyLoader `_l1Cached` 的 `has_realtime` RPC 沒包 withLoading（舊測試因 ±10 行誤放行），暫列 `LOADER_RPC_EXEMPT`。 驗收：#904 合併；energyLoader 空窗有決定。[docs/ci.md](../../docs/ci.md) §6。 **健檢證據（2026-11-08）**：#904
- **CI-4**：public/ 所有資料檔移出 git（2026-11-08 完成：611 檔 1.75GB → 69 檔網站素材約 24MB） B0–B4＋收尾：#935／#936／#937／#940＋res7，隨 v2.31.2、v2.31.3 上線；R2 整檔核對 529/529、正式站 43 資料夾抽查皆 206 自 R2。新增資料檔：上傳 S3＋lock add，不 commit 驗收：[計畫](../../docs/features/public-assets-r2/PLAN.md)、[逐檔清單](../../docs/features/public-assets-r2/inventory.tsv)。 **健檢證據（2026-11-08）**：#909（v2.28.0）、#935／#936／#937／#940（v2.31.2、v2.31.3）
- **CI-1**：本機與 CI 分工（2026-11-08 使用者決定：本機 `npm run verify`，全套交給 CI）。 已隨 PR #899 改 CLAUDE.md §1、development-rules §6、git-workflow 第 4 步。 驗收：[docs/ci.md](../../docs/ci.md) §5。 **健檢證據（2026-11-08）**：#899
- **CI-3**：deploy-workers 的 build-deploy 不等 S3→R2 同步（2026-11-08 使用者同意，接受新資產晚幾分鐘到的 404 空窗）。 已隨 PR #899 移除 `needs: sync-assets`；下次發版看 build-deploy 是否與 sync 同時開始。 驗收：[docs/ci.md](../../docs/ci.md) §8。 **健檢證據（2026-11-08）**：#899
- **TWL-3**：測速照相 popup 標題依類型顯示。 闖紅燈、平交道共 16 點的 popup 標題顯示成泛稱「測速照相」（#736 前就存在的舊 bug）。First action: 查 speedCamera popup 的標題欄位對應。 驗收：這 16 點標題顯示正確類型；其他點不變。 **健檢證據（2026-11-08）**：commit 89571efc（2026-11-06）fix(speed-camera) 已在 develop＝master
- **PERF-2**：啟用 brotli（現在只有 gzip）。 nginx 加 brotli 模組，或讓 Cloudflare 邊緣壓縮；先查 CF 設定。 驗收：回應帶 `Content-Encoding: br`。 **健檢證據（2026-11-08）**：2026-11-08 curl main-*.js 回 content-encoding: br（Cloudflare）
- **WA-1**：Remove the dangling `fallbackUrl` on the owner-gated agriculture layers. 8 manifest entries still declare them (2026-10-05): 7 `livestockFarms` sub-layers → `./agriculture/livestock_farms.geojson` and `slaughterhouses` → `./agriculture/slaughterhouses.geojson` (`src/data/layerManifest.ts` ~9195-9363). Those files are deliberately excluded from the CDN by `scripts/deploy/pull-deploy-assets.sh:67-74`; prod HEAD returns 404 for both, so an RPC permission failure falls back to a 404. 驗收：All entries either drop `fallbackUrl` or point at `_empty.geojson`; `probe_layers` reports 0 unexpected 404s. **健檢證據（2026-11-08）**：11-08 layerManifest.ts 無 livestock_farms/slaughterhouses.geojson（畜牧改 owner-data #911）
- **TWL-8**：G35 文化、觀光、原民與人口補強。 2026-10-31 #772 合進 develop（748c49ca，analytics #265）：`tourServiceSites` 797、`tourVisitorStats` 270（98 筆對不到點位）、`indigenousRegions` 55、`indigenousLanguageDialects` 59、`hakkaCulturalZones` 70、`tourHeritage` 擴到 7 類 3,013、`medClinic` 加設施類型篩選（衛生所 407）。村里教育程度只做到 analytics 與 recipe 草稿 → TWL-15。未發版。 驗收：已合 develop、CI 綠；合併後目視見 TWL-15。[G35](../../../.gis-agent-system/roadmap/candidates/G35-culture-tourism-indigenous-fill.md) **健檢證據（2026-11-08）**：#772（v2.19.0）
- **TWL-9**：G36 消防、民防、災害範圍與 2025 全國 A1／A2 交通事故點位。 2026-10-31 #771 合進 develop（7111951d）：`trafficAccidents2025` 321,534 點（執法治安 › 交通事故，既有 4 層同群組）、`fireHydrants` 擴到全國 211,530 點、`disasterResourceSites` 5,379、`tsunamiSirens` 376、`nuclearEpzEvacuation`、`firingNoticeAreas`（94＋93，修正一筆經度 +10° 錯誤、刪電話）。地質敏感區 27744（RAR）、暴潮線 158145（GeoTIFF）跳過 → TWL-15。未發版；發版日 S3 見 TWL-15。 驗收：已合 develop、CI 綠；FR-hydrants-expand 已關。[G36](../../../.gis-agent-system/roadmap/candidates/G36-fire-civil-defense-traffic-accidents.md) **健檢證據（2026-11-08）**：#771 v2.19.0
- **TWL-11**：主題分配確定項（2026-10-31 盤點 routeC）。 2026-10-31 #777 合進 develop：刪死主題名「治安與交通」「行政區參考」；兩個農業統計合併（只動 `statsRiceHarvest`）；4 個 Glow 視覺實驗層改走 `localResearchGroup`（只在本機 DEV 顯示、key 保留）；海洋、農業各自在主題內新增「自然保育」群組；交通 › 道路設施、水資源 › 海象觀測／水利設施、林業 › 樹冠群組歸位；en／ja 補約 80 個主題與群組名並加 `sectionTitleCoverage` 測試；刪孤兒檔 `exclusive_fishery_rights.geojson`。中英日側欄已用瀏覽器目視。未發版；MCP datasetLabels 重產見 TWL-15。 驗收：已合 develop、CI 綠。[報告](../../../.gis-agent-system/roadmap/scout/2026-10-31-tw-gap/routeC_theme_allocation.md) **健檢證據（2026-11-08）**：#777 v2.19.0
- **KRREL-1**：南韓＋圖層可見性整修（#769／#773–#775、#779–#788）整批發版到正式站。 2026-11-01 v2.19.0 上線（#790、#792 merge `3110ba9c`，tag＋Release；範圍外 #766／#770／#771／#772／#777／#791 經使用者同意一起發）。S3 deploy-assets 256 檔已上傳。 驗收：已驗：`main-*.js` 含 2.19.0；8 支大檔 206；四國全國視角截圖；提示卡、點面切換、類別篩選、消防栓彈窗實測通過；console 無新錯誤。 **健檢證據（2026-11-08）**：v2.19.0
- **OG-6**：清掉 `urlState.parseLayers` 寫死排除 allenCoralAtlas 的那行。 2026-11-06 #842 完成；`buildUrl` 的同名排除保留（buildUrl 不套 GATED_LAYERS，刪了分享網址會帶出該層）。 驗收：urlState 測試綠、行為不變。 **健檢證據（2026-11-08）**：#842
- **EA-2**：EA 座標錯誤修正。 2026-11-06 完成（analytics #299、gis-platform #203 mig 501 已套用、mini #839）：實際 8 筆（原 4 筆＋4 筆落海被舊 pipeline 靜默丟掉），錯在來源 xlsx，改放 ONSPD 郵遞區號中心並以 `coord_source` 標記；DB 2,544 筆全在英格蘭。pipeline 不再把含 EA 的 PMTiles 複製到 mini `public/world/`。 驗收：DB 2,544、圖例同步。 **健檢證據（2026-11-08）**：analytics #299 等
- **LIC-1**：自己托管的 CC BY-NC（非商用）檔案規則。 2026-11-06 使用者拍板：公開上線＋圖例／popup 標示「CC BY-NC・非商業使用」與署名（網站不營利）；外部圖磚照個案，古地圖維持站主限定。規則寫進 analytics skill `pulse-layer-release/references/license-and-deploy.md`。 驗收：規則已寫入 skill。 **健檢證據（2026-11-08）**：skill 已寫
- **N3-1**：夜間批次資料限制。 2026-11-06（#842、analytics #300）：日本 DID z5 已改清楚（填色不透明度隨縮放）。加拿大「398 格在美國」複核為 Natural Earth 1:10M 國界誤差，實際只有 16 格（約 380 人）在原始省界外、多在界河湖岸；2026-11-06 使用者決定加拿大網格不裁切（16 格約 380 人在省界外），維持現檔。南韓墓地：data.go.kr 查無有座標的全國墓地官方資料（추모공원 15114135 只收追悼公園），維持 OSM。 驗收：全部已結。
- **N3-2**：日本 C083 交通事故。 2026-11-06 上 develop（mini #843、analytics #301、pulse-data #61）：`jpTrafficAccidents2025` 警察庁 2025 本票 287,020 點（死亡 2,495），`jp_traffic_accidents_2025.pmtiles` 28.9MB 已上 S3。未做：warehouse 入倉、2019–2024 年度。 驗收：隨 v2.25.0 發布（`git tag --contains` 181c3cb6，2026-11-07 查）。 **健檢證據（2026-11-08）**：v2.25.0
- **N3-3**：加拿大即時地震 FDSN。 2026-11-06 使用者選照 NRCan 站條款（非商業、需署名）上線：`caEarthquakesLive` 瀏覽器直連 FDSN 近 30 天、每 5 分鐘更新（mini #847、pulse-data #62 `ca_earthquakes_fdsn`），圖例／popup／右下來源三處署名與非背書聲明。 驗收：隨 v2.25.0 發布（71007555）；四類分色 #864 在 develop 未發版（2026-11-07 查）。 **健檢證據（2026-11-08）**：v2.25.0；#864 已在 v2.26.0
- **GP-502**：套用 gis-platform mig 502（#202／#204）：收回 `cloud_agent_ro` 對英國 EA 污染名錄表與 `get_gb_ea_pollution_inventory()` 的讀取與執行權。 2026-11-07 已套用正式 DB：套用前唯讀查證 cloud_agent_ro 可讀表（2,544 筆）、可執行函式；套用後 `502_…test.psql` 回 `502 OK`。回滾指令在 migration 檔頭。 驗收：`cloud_agent_ro` 讀表、執行函式皆被拒；service_role 仍可讀；anon／authenticated 仍無表權限。 **健檢證據（2026-11-08）**：11-07
- **OWD-1**：發版後步驟：coral-private 改回 `:latest`（2026-11-08）。 已完成：主 agent 於 v2.29.0（含 #917）發布後把主機 `CORAL_PRIVATE_TAG` 改回 `latest` 並重啟 coral-private。 驗收：容器跑的是 GHCR `:latest`；未登入 `/api/private-research/owner-data/*` 仍 401（2026-11-08 複驗 401）。 **健檢證據（2026-11-08）**：HANDOFF ✅
- **OWD-2**：站主資料第 2 批正式站驗收（2026-11-08）。 已完成：使用者 2026-11-08 於正式站 v2.29.0 用站主帳號驗收第 1、2 批（畜牧、能源與石化）沒問題。 驗收：使用者確認。 **健檢證據（2026-11-08）**：使用者確認
- **OWD-3**：撤除畜牧 2 支、能源 12 支 owner-only RPC（2026-11-08）。 已完成：gis-platform #215（mig 514 畜牧、515 能源與石化，各附 test.psql）＋#216（515 test 字串修正），已套用正式庫；14 支函式已不存在，`gated_layers` 61 列保留、對應 32 列 `rpc_name` 清空，底層表保留，`get_gas_station_layers` 等保留 RPC 仍在。套用前後證據：五個 repo 無程式呼叫；正式站 v2.29.0 bundle 約 450 支 JS 只剩說明文字提及（manifest note、資料集語意），無 `rpc(` 呼叫；DB 無依賴、`access_audit_log` 最後呼叫 2026-11-06。回滾：gis-platform `scripts/rollback_515_owner_data_energy_drop_rpc.sql`（畜牧依 mig 275／276／317 重建）。worktree 已清。 驗收：14 支 RPC 已撤；owner-data 未登入仍 401。 **健檢證據（2026-11-08）**：gp #215 MERGED 11-08
- **CI-SYNC-1**：sync-rotating（氣候、GFW 輪替每小時同步）11-06 起失敗的修復。證據：mini #945、#946 合併，2026-11-08 補同步成功。
- **MCP-SEC-1**：mini-pulse-gis-mcp 套件漏洞修補。證據：mini-pulse-gis-mcp #101 合併，本機正式版已切 `012ab13`；剩餘 dev 依賴轉 MCP-1。

## 已關閉（2026-11-09 白天：已完成，附證據）

- **ALERT-1（主體）**：告警重整。證據：collectors #185（分級）、#187（日報誤報修正、中文 label、排除停用／事件型／非當季）、#188（太久沒新資料才發 🔴、恢復 ✅）、#189（停更檢查零 DB 讀取、資料庫連不上告警）；healthchecks.io 死人開關 3 個皆設好（主機 `HC_PING_URL`、`HC_BACKUP_PING_URL`、collector `HC_DAILY_REPORT_PING_URL`）；GitHub 排程失敗通知 mini #950、gis-platform #218，secrets 已設、測試訊息成功；gis-agent-system #48、#53；gis-platform refresh-dataflow 排程依使用者決定停用。
- **SBE-0（Supabase 效率大掃除）**：盤點報告 [db-waste-20261109](../../../.gis-agent-system/projects/2026-10-zeabur-migration/healthcheck-20261108/db-waste-20261109.md)。證據：gis-platform #220（mig 518–520）、#221（mig 526–531）、#223（mig 532 刪 11 個索引約 3.8 GB）、#222（sql-lint L1／L2）、#224（匯出腳本改交易層級唯讀）；mini #958（R1–R5 鐵則）；collectors #191（每週一 DB 體檢）、#192＋#193（收集器固定形狀 SQL，已部署 pulse-host）。實測：機場旅客 RPC 1.46 s→約 70 ms、YouBike H3 12 s→0.4–1.6 s、警訊 2.3 s→98 ms、颱風 2.6–9.4 s→0.15–0.3 s。VM 5 支未換見 SBE-1。
- **MAR-HR**：海洋固定站 popup 長範圍改讀每小時表。證據：gis-platform #225（mig 533 已套用並測試通過）、mini #961（7 天曲線，隨 v2.33.0）。登記 AI 倉庫見 AG-MAR。
- **INC-20261109**：唯讀檢查腳本的 session 唯讀設定經 6543 pooler 殘留，收集器寫入失敗。證據：13:03–13:23 共 20 分鐘，buffer 全數補寫、無資料遺失；根因修在 gis-platform #224，教訓寫入個人記憶。
- **PLA-190**：共軍航跡支援國防部 10/01 起新尺寸 1125×1625。證據：collectors #190；補算 10/01–11/08 共 29 天（19 通過、10 待審，10-14 原圖 404 無法補）。
- **HERMES-1**：Hermes（機票雷達寫入端）退役。證據：2026-11-09 使用者決定；ALERT-1 原待決項 (3) 一併結案；資料去留見 FARE-1。
- **REL-v2.33.0**：發版。證據：mini #963，tag 已打，正式站 main-*.js 為 2.33.0；內容含 Day 8 文章（#957）、10 篇補資料來源（#959）、移除 Zeabur 部署檔（#954）、海洋 7 天曲線（#961）。
- **LOCAL-1**：本機負載規則與磁碟。證據：`~/.claude-migu/CLAUDE.md` 已加本機負載規則；約 38 GB 移到 `~/.Trash/gis-cleanup-20261109/`（待使用者清空垃圾桶才實際釋放）。

## 已關閉（2026-11-09 夜間執行：已完成，附證據）

- **ZB-4**：刪 Zeabur 前把 `mini-taiwan-pulse.itsmigu.com` DNS 改成 Worker custom domain 或佔位記錄（期限約 11-14）。 正式網域改 Worker custom domain。證據：2026-11-09 00:20 使用者刪 Zeabur A 紀錄（172.105.197.215）、`wrangler triggers deploy` 綁定，mini #952 寫進 `wrangler.jsonc`；v2.32.0 部署後正式站 200、main-*.js 為 2.32.0（斷線約數分鐘：後台 Connect domain 回 No zones match，改用 wrangler）。
- **MCP-1**：mini-pulse-gis-mcp 的 vitest 3→5。 證據：mini-pulse-gis-mcp #102（9d37274），vitest 5.1、`npm audit` 0 漏洞、729 測試通過；只動 dev 依賴，正式 MCP 不需重部署。
- **MCP-2**：MCP README 部署步驟補 `npm ci`。 證據：mini-pulse-gis-mcp #102 README 部署段改 `npm ci && npm run build`。
- **DEV-1**：GitHub branch protection（required `ci-ok`、strict up-to-date）＋關 squash／rebase merge（健檢自動化 A1）。 證據：2026-11-09 七個 repo 皆 `allow_squash_merge=false`、`allow_rebase_merge=false`；mini（develop、master）與 gis-data-collectors（main）禁 force push／刪除；其餘 5 個 private repo 需 GitHub Pro，無法設；required `ci-ok` 未開（避免擋住現行流程）。
- **DEV-2**：journal `[auto]` hook 改寫到不進版控的位置（自動化 A4）。 證據：gis-agent-system #50 改寫到 gitignored `journal/_auto/`；settings 改指 `~/.claude-migu/hooks/session_end_journal.sh`，實測寫入 `_auto/2026-11.md`。
- **DEV-3**：修 2 支失效 hook（自動化 A2、A3）。 證據：2026-11-09 cbm gate 路徑改 `~/.claude-migu/hooks/cbm-code-discovery-gate`（實測 exit 0）；pre-push-check 從未生效（讀已失效的 `$CLAUDE_TOOL_INPUT`），依「本機 verify＋CI 把關」移除註冊、檔案保留；settings 備份 `settings.json.bak-20261109`。
- **G027**：Clear the remaining workspace residue left untouched on 2026-08-22. 證據：2026-11-09 清理 87 個已合併且乾淨的 worktree、333 條已合併本機分支（bundle 備份 `GIS/_worktree-backups/2026-11-08/`），實驗與有資料的 worktree 保留。

## 已關閉（2026-11-09 晚間：主 agent 第一、二批執行回報）

> ZB-2 第 1 部分、WA-3 第 2 批、SBE-1 VM 部分也完成，但原列仍有剩餘工作，進度寫在原列。

- **DIO-5**：`aisstream_archive_manifests` 監測欄位改用 `uploaded_at` 已修。證據：主 agent 2026-11-09 回報（PR 編號待補）。
- **SEC-10**：analytics 帶 iCHEF 客戶編號的 geojson 已移出 GIS 工作區。證據：主 agent 2026-11-09 回報（細節不寫入公開 repo）。
- **HIST-3**：THCTS 今昔對比與 1944 水域研究已搬進 analytics `docs/topic-research/historical_thcts/`。證據：analytics #334（MERGED）；原始檔 619 個（428 MB）在 S3 `research-source/historical_thcts/20261106/`。
- **SBE-3**：`get_iot_wra_timeseries` 改為修正後保留（非退役）。證據：主 agent 2026-11-09 回報。
- **SBE-4**：`youbike_h3_daily`、`parking_availability_daily` RLS。證據：主 agent 2026-11-09 回報完成（PR／mig 編號待補）。
- **TD-4**：台鐵誤點軌跡欄無限增長。證據：gis-platform mig 507（保留期限 180 天）。
- **COL-F010**：`weather_raster_frames` 舊 partial 蓋掉新 ok。證據：collectors #195。
- **SEC-3**：公開 RPC 收回多餘 PUBLIC EXECUTE。證據：gis-platform #227（mig 536）。
- **SEC-8**：`cloud_agent_ro` 對會刪資料的 SECURITY DEFINER 函式收回 EXECUTE。證據：gis-platform #227（mig 536）。
- **G026**：正式庫備份表與改寫備份分支。證據：gis-platform #227（mig 539）。
- **ST-1**：回收 retention／aqi 刪除後的磁碟。證據：主 agent 2026-11-09 回報已回收約 2.35 GB。
- **DIO-4**：`metadata.collector_status` 涵蓋缺口。證據：主 agent 2026-11-09 回報完成（PR 編號待補）。
- **FP-2**：菜價指數停更改為數天內偵測。證據：主 agent 2026-11-09 回報完成（PR 編號待補）。

## 已關閉（2026-11-08 使用者勾選：過時／效益小／被取代）

使用者 2026-11-08 回「照建議」關閉；原文需要時見 git 歷史（PR #947 前一版）。TWL-4 原建議關，查證 MCP origin/main `datasetLabels.json` 仍是舊名「管制區」，改為保留。

- **Release-assets**：Resolve asset/deploy gaps without duplicating per-feature implementation. 理由：內容已拆進 VIS-PACK（VP-*、BR-3、MAR-2）逐項截圖，傘狀列重複。
- **G017**：Provide safe, scoped Cloudflare cache purge for deploy recovery. 理由：檔名帶 hash＋R2，部署後不需要清快取工具；真遇到再開。
- **G004**：Remove the remaining unreachable files baked into the Docker image. 理由：主站已改 Cloudflare Worker，Dockerfile 只剩回滾用，隨 Zeabur 收尾（ZB-6）退役。
- **DIO-1**：Confirm the incident is actually closed. 理由：超過 30 天未再發生 Disk IO 事故。
- **DIO-11**：Disk IO round 3: cut reads from ~215 GB/day (round-2 re-measure) toward an estimated 140-160 GB/day. 理由：mig 505–510 刪 20 張表後舊基準失效；要複量照新基準另開。
- **WA-5**：Decide what to do with orphan assets on disk that the manifest does not reference. 理由：主站已不用 Docker /data，CI-4 已重整資產；S3 孤兒要盤另開。
- **DIO-8**：Decide whether `animal_adoption_current`'s `last_seen_at` index earns its cost. 理由：animal_adoption 單一索引，影響極小。
- **WA-10**：Produce the first trustworthy weekly slow-query ranking. 理由：weekly-audit 9 月後停跑；要恢復是重新排程稽核，不是留本列。
- **OG-1**：Bound anon-key abuse cost. 理由：Supabase Spend Cap 10-17 已開。
- **TWL-2**：決定 `public/fishery` 舊檔去留。 理由：CI-4 已把 public/ 資料檔移出 git，題目自然消失。
- **TWL-14**：2026-10-31 盤點的次優先候選。 理由：與 roadmap candidates 重複，留 roadmap。
- **BR-5**：Add science-park analysis only from authoritative geometry. 理由：無進展、無需求。
- **PERF-1**：首屏 JS 由 gzip 2.11 MB 降到 1 MB 內（2026-10-16 本機 Lighthouse 行動版效能 0.26、LCP 15.9 s，機器負載偏高）。 理由：與健檢 D11「首屏維持現狀」（HOME-1）衝突。
- **PF-3**：Optional RDP simplification of bus route geometry (~3 m). 理由：效益小（約 3 m 簡化），無人提起。
- **PF-5**：Cap Mapbox render resolution on Retina. 理由：效益不明且可能變糊，無人提起。
- **MO-6**：Add a central-bank exchange-rate signal; TWSE work is no longer part of this item. 理由：Monitor 小功能，無程式、無需求。
- **AR-42**：Serialize layer preferences as manifest keys. 理由：無程式、無需求。
- **AR-44**：Pin chat results to Monitor. 理由：無程式、無需求。
- **G018**：Feed rail turnback geometry artifacts to upstream data owner. 理由：無進展，上游無回報管道。
- **G015**：Decide whether to revive draggable Monitor layout work. 理由：10-18 使用者「2甲」已刪分支並 bundle 備份，實驗保留在備份。
- **TA-5**：S3 `migu-private-research-ap-southeast-2/cloud_run/cloud_run_smoke/`（幾 KB 測試檔）要不要刪。 理由：S3 smoke 測試檔僅幾 KB，不必追蹤。

## 已關閉（2026-11-08 單一入口整理：決定不做／維持現狀）

- **OG-5**：分享網址要不要讓站主還原站主限定圖層。 決定：11-06 決定 原列記載：2026-11-06 使用者決定維持現狀：分享網址一律不還原站主限定圖層（含站主）。`urlState.parseLayers` 現行行為與測試不變。
- **N3-4**：日本舊研究層 jpWildlifeProtection 與新層 jpWildlifeProtectionMoe 同源；舊 jpNaturalParks（2010，有公園名）與新 2015 版。 決定：使用者 11-06 決定並存（First action 寫「無」，可關） 原列記載：使用者 2026-11-06 決定兩組都並存。First action: 無；若之後要合併，先讓新層帶公園名。
- **HOME-1**：首屏 JS 再瘦身（健檢 D11：`statisticsText`、`propertyValueAdminTypes`、`simPlaybackClock` 移出首屏 modulepreload，約少 1 MB br）。決定：使用者 2026-11-08 拍板首屏維持現狀、不做，原因未記錄。健檢量測：首屏傳輸量約 2.9 MB（br），PERF-1 目標 1 MB（健檢 northstar.md E1）。PERF-1 已於 2026-11-08 使用者勾選時一併關閉。

## 已關閉（2026-10-16 盤點，非完成而是不做／被取代）

- **G008**：無具體維護痛點（layerManifest.ts 12.1k 行等大檔無新問題），原條件「除非點名痛點否則 no-action」成立；日後有痛點再開窄範圍項。
- **TD-2**：owner 2026-08-22 已明確拒絕回補 2026-03 前的 TRA delay（舊格式 64 天缺 scheduled_trains／coverage_pct／to-arrival delay）；S3 原檔仍保留，要重啟請新增 trigger 與 owner。
- **AR-43**：自述已被 pulse-research MCP／倉庫（AG-*）取代，無程式；拆自原 AR-41~44。

## 已關閉（2026-11-06）

- **GUI-1**：#808 修正已隨 v2.22.0（2026-11-04）發布；正式站因 Zeabur 不再自動部署仍是 v2.21.0，部署驗收併入搬家後的正式站驗收（GUI-2）。
- **PRIV-1**：隱私說明頁已隨 v2.12.0 上線（CHANGELOG v2.12.0 / 2026-10-23 紀錄）。

## 已關閉（2026-11-08 現況盤點）

- **MC-4**：多國化議題 3（主站遷移）已於 2026-11-06 隨 Zeabur 搬家完成（R2＋Workers＋pulse-host），收尾併入 ZB-1。
- **UKREL-1**：#766 已隨 v2.19.0 上線。
- **VIS-1／VIS-2／VIS-4／VIS-5／VIS-6**：#795（`7aaafe66`）已隨 v2.20.0 上線；VIS-1、VIS-6 為使用者決定維持現狀。
- **TWL-10**：#770 已隨 v2.19.0 上線。
- **TWL-16**：使用者決定題已全部拍板並落實。
- **IEREL-1**：v2.27.0 於 2026-11-08 發布（master `f3ffd118`、tag／Release 已建，正式網域 `main-D47-9O-X.js`＝2.27.0）；愛爾蘭全覽與南韓公共安全統計的瀏覽器目視仍待做。
- **REG-2**：pulse-data #80 合併（Day 6 四層、water1944 兩筆新條目；WMTS 五層加進 `_no_upstream.yaml`），`check_layer_coverage.py --from-checkout` 0 缺口。
- **TA-1**：analytics #323 合併（三市可及性＋cloud_run，已合入 master、未 rebase），分支與 worktree 已清。
- **TWL-12**：6 題全部拍板並完成——第 2–5 題（自然保育主題、基礎建設拆組、發光測試層站主限定、農村再生社區）mini #910 隨 v2.28.0 上線；第 1 題甲案統一統計分類 mini #912（develop，待下次發版）、MCP #100（已部署 analysis-prod/mcp `025a69f`）、analytics #328；第 6 題統計比較維持不開。稽核 parser 後續見 STAT-SYNC-1。

## 已關閉（2026-11-30 大掃除後續）

- **SEC-15**：環境變數範本為誤報（11-30 站主跑檢查確認）；workflows 最小權限 pulse-data #163、gis-platform #265、data-collectors #237、mcp #121 已合併（mini 本來就有）；gitleaks 掃 6 個核心 repo＋63 個應用 repo，公開 repo 無有效祕密（結果只在站主本機）；公開 repo 已開 secret scanning＋push protection，私有 repo 個人帳號不提供。
- **AUDIT-1**：mini #1287 合併，週巡檢載入國家包（圖層 1,599→2,219，`world/` 孤兒 2.80→0.13 GB）；剩餘真孤兒見 ASSET-2。

## 舊段落來源索引（2026-11-08 前依稽核日期分段時的段落說明）

改依主題群分段後，原段落開頭的來源與事故摘要集中保留在這裡，供追溯各列證據。

### Disk IO incident follow-ups (2026-09-04)

> Incident: Supabase Disk IO budget exhaustion, three forced restarts in 6 days (08-30, 09-02, 09-04).
> Fixed via gis-platform PR #92-#95 (mig 400-404) and data-collectors PR #82-#84. 330 → ~178 GB/day measured.
> Full record: [pitfall](../../../data-collectors/.claude/pitfalls/2026-09-04-disk-io-bloat-spiral.md)

### Repo cleanup follow-ups (2026-09-29)

> Cross-repo worktree/branch cleanup + reviewer-finding sweep (pulse #412–#459, collectors #106–#115, gis-platform #122–#125/#129, analytics #109–#119, mcp #28/#29). Backups of deleted branches, removed worktree data and local-only branch bundles: `GIS/_worktree-backups/2026-09-29/`. Cloudflare purge credentials stay under **G017**.

### Performance audit follow-ups (2026-09-30)

> Full write-up (causes, changes, measurements): [`docs/audit/perf-audit-2026-09-30.md`](../../docs/audit/perf-audit-2026-09-30.md). Audit trigger: opening 工商登記 layers spun up the fans. Shipped: #464 (render lifecycle — stuck paint transitions, All Off, repaint only on change, dense point overrides, lazy 3D/h3 chunks, deploy exclusions), analytics #124 + #467 (allzoom `--buffer=8`, bus route JSON without `cumDist`, 4 GeoJSON → PMTiles), #471 (no App re-render per timeline tick, lazy statistics recipe details, superseded assets off the deploy lists), and the follow-up PR for PF-8–PF-12 (per-key LayerHost visibility, explicit 3D repaint signal, per-family recipe details, ripple only inside the quake window, flight count reset, cancelled loads not flagged as failures, superseded GeoJSON out of the image). PF-1/2/4/6–14 closed (PF-13 ship count reset and PF-14 chat waste-stop columnar file in the PF-13/14 PR); history is in those PRs. Remaining items below.

### Map design-system follow-ups (2026-10-03)

> Found while shipping R5 dense-point heatmaps (#498); both pre-date R5 and were left unchanged. Write-up: [`docs/design-system/CHANGELOG.md`](../../docs/design-system/CHANGELOG.md) 2026-10-03.

### Code review follow-ups (2026-10-09)

> Source: Codex code review 2026-10-09 (`.gis-agent-system/reports/code-review/2026-10-09/`); Fid = finding id in that report. Items below were confirmed still valid but need product/contract decisions or cross-repo work, so they were not fixed in the review PRs. Trigger = when to pick it up; owner = repo that does the work.

### Code review follow-ups (2026-10-27)

> Source: Codex review 第二輪（`.gis-agent-system/reports/code-review/2026-10-27/`）；278 則中已修 245、NA 24，以下為未修或修了程式但資料未重產的項目。

### Site health follow-ups (2026-10-16)

> 全站健檢（效能、無障礙、安全、SEO、AEO、i18n、隱私、可靠性 8 面向，實測）：[`docs/audit/site-health-2026-10-16.md`](../../docs/audit/site-health-2026-10-16.md)。SEO-1～3、AEO-1～2（robots／sitemap／llms.txt、首頁靜態說明與結構化資料、soft-404）已在 #609 完成，隨下一版上線。下表只列需要跨週追蹤的；其餘 ID（SEC-*、AEO-3～5、OPS-2／3、PRIV-2、SEO-7／8、A11Y-2／3、PERF-3／4）見報告 §5。

### Weekly audit findings

> Appended by the `weekly-audit` skill. One `WA-*` ID per finding that needs cross-week tracking;
> transient or already-fixed findings stay in the weekly report only.
> Report: [2026-W34](../../docs/audit/weekly/2026-W34.md)

### 地圖基礎 GIS 元件（2026-11-03，#803／#804 隨 v2.21.0 上線，#808 已合 develop）

規格：spec §5.43（導航控制 N-1）、§5.44（游標座標、右鍵選單、量測）。設計稿：使用者 artifact（導航 2YijJqCfxZrWpRdebiTwe9、座標選單量測 PNjE95bytVvi2Qinms5Jxp）。

### 夜間三國圖層、站主限定統一（2026-11-06，#830–#836 隨 v2.24.0 發版）

南韓第 6 波、加拿大第 3 波、日本第二輪 16 層；pulse-data registry 全面補登（#57–#60，check_layer_coverage.py 0 缺口）；英格蘭 EA 站主限定（gis-platform mig 499 已套用、2,540 筆）；站主限定名單與呈現統一（mig 500 已套用，DB gated_layers 59 列）。

### 大眾運輸可及性 transit_access：三市與雲端運算（2026-11-06）

雙北版 #810 隨 v2.22.0 發布，2026-11-07 實測正式站已是 v2.25.1（`main-BdTubvoM.js`），雙北網站版已上線（正式站畫面驗收見 PROJECTS.md 該列）。臺中／臺南／高雄（含國道客運上下車限制）與雲端工具 `tools/cloud_run/`、skill `cloud-run` 都只在 analytics 本機分支 `feat/transit-access-cities`（worktree `.worktrees/transit-access-cities`，未 push）。各市結果與方法：analytics `docs/topic-research/transit_access/`（taichung／tainan／kaohsiung.md、methodology.md §6、_status.md）。

### 歷史圖層（2026-11-06 #30DayMapChallenge Day 6 Vintage 起頭）

已合 develop、未發版：mini #856（Day 6 四層：臺南海岸線三代、1932 臺北町界、1921 祠廟、燈塔與測候所；古地圖 historicalMapSinica 改公開並加 1944 美軍地形圖年代）、#860（站主限定 water1944Taipei）。gis-platform mig 503（古地圖解鎖）、504（gated_layers 補 water1944Taipei）已套用。資料與探索成果：`GIS/_worktree-backups/2026-11-06/`（thcts/ 盤點 CSV、授權摘要、raw 62 圖層、explore/1..10 FINDINGS.md；water1944/ 抽取腳本）。

### 愛爾蘭全波次、南韓第 7 波與統計（2026-11-07～08）

愛爾蘭第 0–10 波＋統計＋Coillte（mini #868 #870 #877 #884–#895；analytics #305–#322；pulse-data #63–#79；gis-platform #209 mig 511、#210 mig 512 已套用）；南韓第 7 波（#869）與火災／交通事故統計（#874，DB＋R2 已發布）；MCP countries.json 補 IE／KR／CA（#98，本機正式版已 build）。第 0、1 波與南韓第 7 波隨 v2.26.0 上線，#874 起未發版。正本：analytics `ireland_opendata/waves/PLAN.md` §5–6。

### 站主資料改存法、撤舊 RPC 與 Zeabur 交接（2026-11-08 HANDOFF）

來源：`.gis-agent-system/projects/2026-10-zeabur-migration/HANDOFF-20261108.md`（origin/master）。站主資料第 1 批 #911 隨 v2.28.0、第 2 批 #917 與圖層調整 #918 隨下一版發布；設計正本 `.gis-agent-system/projects/2026-10-zeabur-migration/owner-only-storage-plan.md`、ADR-0026。保留期限、git 資料檔、Zeabur 刪除、金鑰分別併入 WA-3、WA-8、ZB-1、SEC-6。

### GBA 建物足跡缺口（2026-11-08，#30DayMapChallenge Day 8 發現）

Day 8 烏托邦分析中永和時發現 GBA 建物足跡在部分市區大量缺漏。
