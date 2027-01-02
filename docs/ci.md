# CI 原則

> 範圍：`.github/workflows/ci.yml`（PR 與 push 到 develop／master 的檢查）。部署流程看 `deploy-workers.yml` 與 [`RELEASING.md`](./RELEASING.md)；各檢查的內容看 [`development-rules.md`](./development-rules.md) §6。
> 2026-11-08 建立。改 CI 前先讀本檔；改完把實測耗時補進 §6。

## 1. CI 是為了什麼

CI 只回答一個問題：**這次合併會不會讓 develop 壞掉**。由此推出：

1. **每項檢查都要能說出它擋的是哪一種真實錯誤**。說不出來的檢查，不加。
2. **等待時間是成本**。repo 是公開的，Actions 不收費，所以優化目標是牆鐘時間，不是分鐘數。
3. **CI 不能靜默變弱**。加速時不能讓原本會紅的檢查變成「略過也算過」。
4. **CI 是全套檢查的最後一道**。本機跑快速、和改動相關的檢查；完整套件以 CI 為準（見 §5）。

## 2. 結構

```
entry-docs（Harness 回歸＋PROJECTS ↔ BACKLOG 一致性＋已發布 CHANGELOG 段落凍結；不看 changes，永遠跑）
changes ──┬─ quick（lint → 樣式盤點 → coral → worker → 監測腳本測試 → 其他腳本測試 → 入倉守門 → lock 外引用；sparse-checkout 跳過 public/）
          ├─ build（tsc -b ＋ vite build）
          ├─ test ×4 片（vitest --shard；sparse-checkout 只取 public/ 的網站素材）
          └─ assets（先依 lock 從 R2 下載（還沒發版的新檔改從 S3）、比對 sha256；再到斷網的容器裡跑資產測試）
                └─ ci-ok（彙總 entry-docs 與上面全部；永遠會出現）
```

- **四個 job 平行跑**，牆鐘時間等於最慢的那一個。每個 job 自己付 checkout 與 `npm ci` 的成本，`npm ci` 有 setup-node 的 npm 快取，約 5 秒。
- **檢查的順序以 package.json 的 `check` 為準**：harness → entry-docs → changelog → lint → inventory → coral → worker → monitor → scripts → warehouse-gate → asset-refs → build → test → assets，快的放前面，本機可以早點失敗。ci.yml 由上而下出現的 `npm run check:*` 必須是同一順序，`src/test/ciCheckParity.test.ts` 會檢查。
- **`ci-ok`** 用 `if: always()` 接住所有 job，只要有任何一個不是 success 或 skipped 就紅。之後如果要設 required status check，只設這一個。
- **每個 job 都有 `timeout-minutes`**。沒設的話，卡住會跑滿 6 小時。

## 3. 什麼時候跳過

- **只有 PR 會跳過**：push 到 develop／master 一律完整跑。原因是兩個各自綠燈的 PR 交會後仍可能紅，例如 layer-golden 快照。
- PR 只動到 `.claude/**`（memory、pitfalls、skills、hooks）時，quick、build、test、assets 會顯示 skipped，`ci-ok` 仍是綠的。但 `pr-land` 把 skipped 當成沒通過而拒絕合併（2026-12-23 #1659 實測）；同一 PR 若有本來就該更新的 `docs/` 檔（例如 `docs/PROJECTS.md`），一起提交會觸發完整 CI。不要為此直接用 `gh pr merge` 繞過。
- **`entry-docs` job 永遠跑**（2026-11-10）：先以 `npm run check:harness` 驗證接手案例、技能指標與離線 SessionStart，再檢查 `docs/PROJECTS.md` 與 `.claude/memory/BACKLOG.md` 互不矛盾，最常改這兩檔的正是只動 `.claude/**` 的 `memory:` PR，放進 quick 會被跳過。腳本零相依、不跑 `npm ci`。規則見 `.claude/memory/README.md`「入口文件自動檢查」。其中「有期限的事」過期規則和日期有關，所以**只輸出 `::warning::`、不讓 CI 紅**（2026-11-10 主 agent 決定）；過期提醒靠開場 hook（BACKLOG DEV-6）。
- **跳過名單只放「確定沒有任何檢查會讀」的路徑**。`docs/` 與 `CHANGELOG.md` 不能加：`CHANGELOG.md` 會被 `src/data/changelog.ts` 打包進網站；`docsFreshness.test.ts`、`deployContract.test.ts`、樣式盤點、ESLint 規則都會讀 docs。要新增路徑前，先在 `src/`、`eslint-rules/`、`scripts/design/` 搜尋有沒有程式讀它。
- **不用 workflow 層級的 `paths-ignore`**：被過濾掉的 workflow 不會產生任何 check。這會讓 required check 一直停在 pending，也會讓「等 CI 出現再合併」的流程永遠等不到。改用 `dorny/paths-filter` 在 job 層判斷，job 用 `if:` 跳過時會顯示 skipped，check 照樣存在。
- **同一個 PR 連推多次時，舊的那輪會被取消**（`concurrency` 搭配 `cancel-in-progress`，只對 pull_request 生效）。

## 4. 加速手段與它們的代價

| 手段 | 狀態 | 代價／風險 |
|---|---|---|
| job 平行化 | 採用 | 多 2 台 runner；公開 repo 不收費 |
| tsc 增量快取（tsconfig.app `incremental: true`＋actions/cache 存 tsbuildinfo） | 採用（2026-11-08） | 原本 noEmit＋`tsc -b` 的 tsbuildinfo 只記檔案清單、每次全量約 25–33s；開 incremental 後沒改的檔不重查。快取以 commit SHA 存、取最近一份，不符時 tsc 自己重算 |
| vitest `--shard` 分 4 片（2026-11-08 由 2 片改 4 片） | 採用（`check:test` 必須直接呼叫 `vitest run`，若再包一層 `npm test`，`--shard` 會被 npm 吃掉、每片都跑全部） | 每片各付一次 checkout（約 65s）。分片依測試檔數切，不看耗時，兩片可能不平均。用 matrix，`npm run check:test` 在 ci.yml 只出現一次（parity 測試要求）。不合併報告：任一片紅即紅，看該片 log 即可 |
| quick job 跳過 `public/` | 採用 | 只用在不讀 public/ 的檢查（lint、盤點、coral、worker 已確認） |
| test／build 跳過 public 大檔 | **原本不採用；CI-4 後已改為跳過**（見 §6a） | 當時的理由：有 11 個契約測試會讀 public 大檔，例如 PMTiles sha256、staticDataContract；另外不少測試缺檔時會靜默略過，等於 CI 偷偷變弱 |
| vitest `pool: "threads"` | 不採用 | 2026-11-08 PR #899 第一輪實測：CI 上 vitest 145s，和 forks 的 135–156s 沒有差別（runner 4 核，瓶頸在 CPU）。本機 161s→82s 是在高負載下量的，不可靠。沒有收益就不承擔 threads 的相容性風險 |
| `isolate: false` | 不採用 | 測試檔之間會共用模組狀態，結果可能互相污染 |

**結構性的慢（2026-11 資料檔移出 git 前的紀錄，已由 CI-4 解決）**：當時三個 job 都約 2.5–3 分，其中約 65 秒是 checkout。git 追蹤了約 1.75GB 的 `public/`（pmtiles 約 1.39GB），完整 checkout 每次要 40–60 秒。根本解法是把大檔移出 git，改用 LFS 或 R2，但這會牽動部署契約，另案處理。

## 5. 本機與 CI 的分工

**2026-11-08 使用者決定**：本機只跑快速、和改動相關的檢查，全套交給 CI，不再兩邊各跑一次。

- **commit 前**：`npm run verify`，依序跑 `check:harness`、`tsc -b`、lint、樣式盤點、已發布 CHANGELOG 段落檢查（要有 `origin/master`）、文件數字與 registry 涵蓋檢查，再用 `vitest run --changed origin/develop` 只跑和改動相關的測試。
- **改到 manifest 時**：PostToolUse hook（`.claude/hooks/manifest-guard.sh`）會立刻跑三道 manifest 守門測試。
- **合併前**：等 PR 的 CI 綠。
- **CI 紅燈時**：在本機單跑紅燈的檔，或用 `npm run check` 重現，不要盲目重推。
- **限制**：
  - `--changed` 只追得到靜態 import。動態 import、讀檔型的契約測試（例如 public/ 資產、docs）不會被選到，要靠 CI 補上。
  - 本機分支要先 `git fetch`，否則比對的是舊的 `origin/develop`。
- **出處**：Vitest CLI 文件的 lint-staged 範例用 `vitest related --run`，`--changed` 也是 CLI 選項。「全套交給 CI」是常見做法，不是官方規範。

## 6. 測試要測行為，不要掃原始碼

- **本專案的決定**（development-rules §6「自訂 ESLint 規則」）：「讀原始碼再用 regex 比對」的禁用型檢查，一律寫成 ESLint 規則，不再新增這類測試。這是專案自己的取捨，不是業界共識；可參考 Google Testing Blog 對 change-detector test 的批評。
- 2026-11-08 盤點到約 19 個測試檔還有讀 `src/` 原始碼的斷言，分類與後續處理記在 BACKLOG（CI-2）。其中讀 JSON、worker.js、tokens.css、產出物的屬於資料契約，不在此列。

## 6a. public/ 資料檔與測試（CI-4）

- public/ 的資料檔（GeoJSON、PMTiles、資料用 JSON／PNG）正本在 S3、由 R2 供應，清單是 `deploy/public-assets.lock.json`（路徑、bytes、sha256、供應方式）；git 只留網站素材。計畫與進度：[`docs/features/public-assets-r2/PLAN.md`](features/public-assets-r2/PLAN.md)。
- **主套件不讀資料檔**：只檢查存在／大小／sha256 的測試查 lock（`src/test/publicAssets.ts`）。
- **`src` 底下的測試檔**一律命名 `*.test.ts` 或 `*.test.tsx`（收集範圍是 `vitest.shared.ts` 的 `TEST_INCLUDE`）。設定收不到的測試檔會讓 `src/test/testFilesIncluded.test.ts` 失敗。
- **讀資料內容的測試**列在 `vitest.shared.ts` 的 `ASSET_TESTS`，由 `npm run check:assets` 跑：先依 `deploy/asset-test-files.txt` 準備檔案（本機有且 sha256 相符就沿用，否則從 R2 下載到 `.asset-cache/`），再跑 `vitest.assets.config.ts`。新測試要讀資料內容 → 加進 `ASSET_TESTS` 與 `deploy/asset-test-files.txt`。
- **不可靜默略過**：資產測試用 `assetAvailable()` 守門，lock 的 r2 檔缺了直接失敗。
- **防回流**：新資料檔不准 commit 到 public/（deployContract 的 ratchet，基準 `deploy/public-git-baseline.txt` 只減不增）；改用 `python3 scripts/deploy/build-public-assets-lock.py add <路徑>`，再由 `upload-deploy-assets.sh` 上傳 S3。
- **R2 整檔核對**：`npm run check:assets -- --verify-only [--paths <清單>]`，移檔前的關卡（只看 R2，不走下面的 S3 備援）。
- **還沒發版的新檔改從 S3 驗（CI-10，2026-11-24 站主選方案 A）**：R2 只在發版後由 sync-assets 補檔，以前新資產的 PR 和發版 PR 都會卡在 assets 404。現在 R2 回 404 時：
  - 路徑**不在基準 lock**（PR、develop push：`origin/master`；master push：推送前的 master）→ 用 lock 的 `s3_key` 從 S3 `deploy-assets/` 下載，**一樣比對 sha256 與 bytes**，照跑全部資產測試。檔案只在 runner 上（放 `$RUNNER_TEMP`，不進 `.asset-cache`，因為公開 repo 的 actions 快取可被 fork PR 還原），不寫回 R2、不提早公開。
  - 路徑**已在基準 lock** → 紅：正式站應該已經有，R2 缺檔是真的壞了（用 deploy-workers 的 `sync_only` 補）。
  - S3 也沒有、S3 內容與 lock 不符、讀不到基準 lock → 紅。只有 R2 的 404 會改走 S3；403、5xx、R2 內容不符照舊紅。
  - 金鑰是既有的唯讀 `PULSE_SYNC_S3_*`（IAM `pulse-r2-sync`），只給 assets job 的「Fetch assets」那一步，那一步只準備檔案。資產測試會載入 PR 的 `src/`，所以另外一步放進 `node:22-slim` 容器跑：斷網、看不到 runner 的程序和環境變數（2026-12-24；拆成兩步還不夠，同一台 runner 有 sudo，讀得到 runner 程序的記憶體）。守門在 `src/test/ciCheckParity.test.ts`。fork PR 拿不到 secret，新檔會紅並印出「沒有 S3 唯讀金鑰」。log 第一行會印金鑰有沒有、基準是哪個 ref。
  - 所以新增資產的流程是：`build-public-assets-lock.py add` → `upload-deploy-assets.sh` 上傳 S3 → 開 PR；**不必再為了 CI 先同步 R2**。決策邏輯在 `scripts/deploy/asset-source.mjs`（測試 `src/test/checkAssetsSource.test.ts`）。
- **lock 新增的檔都要真的上傳了（CI-11，2026-11-24）**：上面只管 `asset-test-files.txt` 列的測試用檔；`check:assets` 另外在準備檔案前，把 lock 相對基準 lock（同上：PR 與 develop push 用 `origin/master`，master push 用推送前的 master）**新增或改了內容**的每一筆 r2 條目做 HEAD 核對，不下載：
  - 公開空間（`r2_base`）HEAD 200 且 `Content-Length` 等於 lock 的 bytes → 綠。
  - 否則查 S3 `deploy-assets/<s3_key>`（HeadObject，同一組唯讀金鑰）：大小相符、有 `sha256` metadata 時也相符 → 綠（還沒發版、發版時 sync-assets 才同步到公開空間，CI-10 的流程照舊可行）。
  - 兩邊都沒有、大小不符、沒有 S3 金鑰（fork PR）、讀不到基準 lock → 紅，log 逐檔寫原因與補法。逾時與 5xx 重試 3 次，6 路並行。
  - 本機只跑這段：`node scripts/deploy/check-assets.mjs --presence-only [--base <ref>]`（本機沒有 S3 金鑰，只在 S3 的檔會顯示紅）；`--lock <檔>` 可拿一份改過的 lock 演練紅燈。
  - 和排程 `asset-lock-audit`（`scripts/monitor/audit_asset_lock.py`）的分工：排程每天核對 master 的**整份** lock 與公開空間是否一致（發版後的狀態）；CI-11 在合併**前**只看這次新增的條目。

## 7. 實測耗時

| 日期 | 版本 | PR 牆鐘 | 細項 |
|---|---|---|---|
| 2026-11-07 | 單一 job（舊） | 4–7 分 | checkout 40–63s、build 80s、vitest 135–156s、lint 15s、盤點 21s |
| 2026-11-08 | 三 job 平行＋threads（PR #899 第一輪） | 3 分 57 秒 | quick 55s（checkout 7s）、build 159s（checkout 63s）、test 224s（checkout 67s、vitest 145s）|
| 2026-11-08 | 三 job 平行＋test 分 2 片、forks（PR #899 第三輪） | 3 分 06 秒 | quick 52s、build 159s、test 166s／173s（各片 checkout 約 65s、vitest 85s／94s，288＋285 檔，合計與單片相同）|
| 2026-11-08 | CI-4 資料檔移出 git 後（PR #943） | 2 分 06 秒 | build 103s、test 102s／114s、quick 69s、assets 49s |
| 2026-11-08 | test 分 4 片＋tsc 增量快取（PR #944 第 4 輪，快取命中） | 1 分 25 秒 | test 66–72s、quick 65s、build 59s（tsc 9s，未命中時 33s）、assets 40s |
| 2026-12-24 | 資產測試放進容器（PR #1680） | 不變（最慢的仍是 test 137s） | assets 79s：準備檔案 16s、容器裡測試 26s（含下載映像檔）；拆開前同一步 32s；測試同為 274 項 |

## 8. 部署（deploy-workers.yml）

- master 有新 commit 時，`sync-assets`（S3 deploy-assets → R2 site/，約 4.5–5.5 分）和 `build-deploy`（build＋wrangler，約 2 分）**平行跑**。2026-11-08 使用者同意（BACKLOG CI-3）。
- 代價：
  - 本次發版新增的 S3 資產，在同步完成前的幾分鐘內會 404。
  - sync 失敗不會擋住部署。看到 sync-assets 紅燈時，用 workflow_dispatch 選 `sync_only` 補跑。
- 要讓新圖層一上線就有資料：先手動觸發 `sync_only`，等它跑完再發版。
- 發版合進 master 後，master push 的 CI 若比 sync-assets 先跑，本次新增的檔會走 S3 備援（基準是推送前的 master），一樣綠；之後才發現 R2 還缺的舊檔仍然紅（§6a）。

## 9. 守門與排程監測（2026-11-10）

**PR 時（entry-docs job）**
- `check:changelog`（DEV-7）：`origin/master` 已有的 CHANGELOG 版本段落（`## vX.Y.Z — …` 到下一個 `## `）在本分支必須逐字相同；`## [Unreleased]`、版本總覽表、master 還沒有的新版本段落不受限，所以發版與 hotfix PR（base=master）不會被擋。master 有、本分支沒有的段落（hotfix 還沒合回 develop）只出 warning。job 先 `git fetch --depth=1` master；fetch 失敗或讀不到 master 直接紅，不略過。違規時把多出的條目搬回 Unreleased。

**PR 時（quick job）**
- `check:warehouse-gate`（AG-13）：`docs/features/general-analysis/layer-status.csv` 的 `warehouse_status=missing`（沒入倉也沒標 DISPLAY_ONLY）只准比 PR base 少。pulse-data 是私有 repo，CI 讀不到登記簿，所以比 mini 內由登記簿產生、且 `layerStatusCoverage.test.ts` 強制與 manifest 同步的 CSV。只動文件的 PR 不會改到 CSV。
- `check:asset-refs`（ASSET-1）：前端字面引用的資料檔都要在 `deploy/public-assets.lock.json`；既有例外在 `deploy/public-assets-not-in-lock.txt`（只減不增）。不連網。

**排程（都只在 develop 上的檔生效；失敗 exit 1，由 `schedule-watch.yml` 去抖後發 Telegram，有 `SLACK_BOT_TOKEN` secret 時同時發 Slack `#pulse-紅燈`〔repo variable `SLACK_CHANNEL_ALERT` 可覆寫〕，Slack 失敗不影響 Telegram）**

| workflow | 頻率 | 檢查 | 通知門檻 |
|---|---|---|---|
| `site-watch` | 每 30 分 | 首頁 200＋標記、main-*.js、主站 PMTiles Range 206、R2 lock 資產 Range 206（`scripts/monitor/site-health.mjs`） | 連續 2 次 |
| `rotating-freshness` | 每小時 | R2 climate manifest `generated_at` ≤ 12 小時（烤圖每 6 小時，門檻＝漏兩版）。GFW 刻意停更不查 | 1 次 |
| `asset-lock-audit` | 每日 05:17 | lock 全部 HEAD 比 bytes、每日輪替 6 筆比 sha256、lock 外被引用且 R2 供應中（`scripts/monitor/audit_asset_lock.py`；lock 與引用以 master 為準） | 1 次 |
| `workers-usage` | 每 2 小時 | Cloudflare Workers 當日（UTC）請求 > 33 萬（付費版含量的每日平均） → 自己發 Telegram（另有 Slack 步驟雙發）、每 UTC 日一次；查詢失敗才走 schedule-watch（`scripts/monitor/workers-usage.mjs`，需 `CF_ANALYTICS_API_TOKEN`） | 連續 2 次 |

- 監測腳本的單元測試在 `npm run check:monitor`（含 `notify-schedule-failure/test-decide.sh`）。
- 發布、前處理、統計與研究腳本的測試在 `npm run check:scripts`（pulse-board #410；本機要有 pytest、boto3、pyarrow）。src 以外的測試檔沒有接進任何 `check:*` 或 workflow 時，`src/test/scriptTestsRun.test.ts` 會失敗；真的不能跑的寫進該檔的 `NOT_RUN` 並附原因。
- **限制**：GitHub 排程常延遲或略過（sync-rotating 實測 99 小時只跑 17 次），「多久內收到通知」沒有保證；要準時就把同一支腳本搬到 pulse-host cron。

## 10. 開站下載量上限（B1 P0，2026-11-24；2026-12-22 起會擋）

- `scripts/perf/measure-first-load.mjs`：讀 `dist/index.html`，量「入口 script＋全部 modulepreload＋stylesheet」逐檔的原始／gzip(level 9)／brotli(q11) 大小。**不能只量 `main-*.js`**：manifest 在 `statisticsText-*.js`，由 modulepreload 一起抓。
- CI：build job 在 `check:build` 後跑 `npm run size:entry`，表格寫進 job summary，與 `scripts/perf/first-load-baseline.json` 比較。**gzip 合計超過基準 10% 就紅燈**（2026-12-22 站主決定）；先把新程式改成用到才載入，確定要接受才更新基準。增加約 15 秒。
- 本機：`npm run build && npm run size:entry`；要各來源模組占比，改用 `npx vite build --sourcemap` 後加 `--modules`（CI 不開 sourcemap，所以不含這段；翻譯 JSON 沒有 sourcemap 對照，量不到）。可加 `--json out.json` 存檔。
- 基準 2026-12-22 重量（十進位 MB）：93 檔、原始 13.83MB、gzip 3.02MB、brotli 2.33MB；前一版（2026-11-24）為 30 檔、gzip 3.47MB。刻意優化後用 `node scripts/perf/measure-first-load.mjs --json scripts/perf/first-load-baseline.json` 更新基準。設計見 GIS `.gis-agent-system` 的 B1-DESIGN。

## 出處

- GitHub Actions：workflow 被 paths 跳過時 required check 會停在 pending — https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/collaborating-on-repositories-with-code-quality-features/troubleshooting-required-status-checks
- concurrency 與 cancel-in-progress — https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency
- job 層級路徑判斷 — https://github.com/dorny/paths-filter
- Vitest 效能（pool、isolate、shard）— https://vitest.dev/guide/improving-performance
- Vitest CLI（`related`、`--changed`）— https://vitest.dev/guide/cli.html
- setup-node 快取只存 npm cache，不存 node_modules — https://github.com/actions/setup-node/blob/main/docs/advanced-usage.md
- 大 repo 的 checkout（第三方實測）— https://depot.dev/blog/why-organizations-have-slow-actions-checkout
- change-detector test — https://testing.googleblog.com/2015/01/testing-on-toilet-change-detector-tests.html
