# Mini Taiwan Pulse — 開發規則

> React 19 + TypeScript + Vite (port 3721) · Mapbox GL + Three.js · Supabase (gis-platform)
>
> 詳細版規則見 [`docs/development-rules.md`](./docs/development-rules.md)
>
> **與全域準則的優先級**：全域 `~/.claude/CLAUDE.md` 已含通用開發準則（Think Before Coding / Simplicity / Surgical / Goal-Driven）；本檔為專案具體化規則，衝突時以下方為準（特別是 Simplicity 對「新增 Layer 7 步驟 + UX 四鐵則」、Surgical 對「跨檔 register 多處」的例外）。不確定算不算違反專案鐵則時，先問用戶。

## 日常開發入口

在 Mini 根目錄，Claude Code、Codex、Antigravity 共用以下流程。使用者只需描述需求，由 agent 選方法和查詢詞，直接執行。純問答免跑開發流程。

1. 開發或接手先跑 `npm run pulse -- start <方法> "<ID 或主題>"`。一般修改用 dev，其他方法見下方。核實命中、關單和差異，先重用再動手。全盤盤點改用 `npm run pulse -- portfolio`，追期限用 `npm run pulse -- due`。
2. 中斷或換工具前用 `npm run pulse -- pause "<同一 ID 或主題>" "<進度與證據位置>" "<阻礙與下一步>"`，不放秘密。跨機交接仍更新任務正本。
3. 跑任務專項驗收，交付前跑 `npm run pulse -- finish`，有資料交付清單時在最後加檔名。回報證據和未驗項目。重複出錯先補失敗測試，再改工具。明確收尾、提交與發布仍依下文。

GIS 工作區的 `start`（`search`、`lineage` 查詢除外）、`pause`、`finish` 會先呼叫 pulse-board gate；先依看板流程設定 `PULSE_TICKET` 和 `PULSE_SESSION`。gate 失敗即停止，不會自動寫入遠端。CI 與 GIS 外的 clone 維持原行為。

沒有 hook 或特定模型時照常用終端與檔案。詳見 [共用流程](.claude/HARNESS.md#跨工具開發)。查方法用 `npm run guide` 或讀 [開發方法索引](docs/WORKFLOWS.md)。找資料用 search、新來源用 data、國家盤點用 country、接線與調整用 layer、訓練與回測用 ml、VM 巡檢用 ops、模型分工用 team。每次只取相關節。

## Session 記憶迴圈

**主題經驗總集（踩坑、best practice、網站哲學、小實驗）先看 [`docs/LESSONS.md`](./docs/LESSONS.md)**，新教訓寫進正本後在那裡加一行。SessionStart hook 只提供短路由，不預載 STATUS／BACKLOG／PRINCIPLES。有接手需求才依 [`.claude/memory/README.md`](./.claude/memory/README.md) 查相關段落；似曾相識的 bug 搜 [`.claude/pitfalls/`](./.claude/pitfalls/)。明確收尾時依 wrap-up 的 scope/evidence/release matrix 留本次紀錄，提交／發布沿用各自授權。框架機制按需查 [`.claude/FRAMEWORK.md`](./.claude/FRAMEWORK.md)。**新規則或教訓先問「怎麼保證會發生」**：能用 hook／腳本擋就不寫文字，任務步驟進 skill，分流表在 [`.claude/memory/README.md`](./.claude/memory/README.md)「先問怎麼保證會發生」。**現況入口是 [`docs/PROJECTS.md`](./docs/PROJECTS.md)**（先用 `npm run resume -- <ID 或主題>` 定位，落後時用 `npm run resume -- --base <ID>`；按行號核對原文）。

跨 repo 接手先用 `npm run resume -- --workspace` 查各 repo 路徑、版本差與入口缺漏。研究新國家用 analytics 的 `country-opendata-scout`，既有資料查 `catalog-search`，一整波落地從 `pulse-layer-release` 開始，只接前端用 `layer-onboarding`。記憶與技能維護見 [HARNESS](.claude/HARNESS.md#日常接手與回歸檢查)。

治理看板用 `npm run dashboard`，需要 VM 時用 `npm run dashboard -- --vm`。只在本機產生 HTML 快照，含內部待辦，不發布。整體盤點用 `npm run portfolio`（跨 repo，本地追蹤版本）。資料交接用 [交付清單與模型評測](scripts/dev/eval/README.md)，先核對來源證據，再用 `npm run delivery -- <清單.json> --strict` 找出缺項。清單齊備不會授權部署或自動關單。

## 常用指令

| 指令 | 用途 |
|---|---|
| `npm run dev` | 啟動 dev server (port 3721) |
| `npm run verify` | commit／PR 前必跑：型別、lint、樣式盤點，加上和 `origin/develop` 相比有改動的測試（約 1 分內）；全套交給 CI |
| `npm run check` | 依序跑 CI 的全部檢查（lint、樣式盤點、coral、worker、build、test）；CI 紅燈要在本機重現時才用 |
| `npm run lint` | 只跑 ESLint 守門規則（自訂規則見 development-rules §6）；修掉既有違規後跑 `npm run lint:prune` |
| `npx tsc -b` | TypeScript 驗證（禁用 `--noEmit`） |
| `npm test` | 跑測試（含 `layerConsistency` 擋漏接圖例；owner-local 測試用 `npm run test:owner`） |
| `/new-layer <name>` | 新增 layer 骨架（強烈建議走，免漏 manifest/spec/邏輯檔三步 + 四鐵則） |
| `/check-rpc <name>` | 自動 EXPLAIN 判斷 RPC 效能 |

## 必守規則

### 1. TypeScript 驗證

commit 前必跑 `npm run verify`（`tsc -b`、lint、樣式盤點、相關測試；project references，禁用 `--noEmit`）。完整套件由 CI 跑，**合併前等 CI 綠**；不要在本機重跑一次全套（2026-11-08 使用者決定，原則見 [`docs/ci.md`](./docs/ci.md) §5）。

### 2. 資料來源管理
資料來源契約（動態走 `public.*` RPC / Statistics 一律走 R2 snapshot / 靜態走 CDN 資產 / 禁前端直打 `live.*`（舊 `realtime` schema 已併入 `live`））→ [`docs/development-rules.md`](./docs/development-rules.md) §1

**資料不會變或只會整批替換 → PMTiles／R2，不進 Supabase；新 Supabase 表必登記保留期限＋S3 正本。** 網站結構與各儲存職責正本：GIS `.gis-agent-system/decisions/0026-pulse-architecture-and-data-placement.md`（ADR-0026）。

統計新增／整合／UI 調整另見 [統計圖層規則](./docs/statistics-layer-guidelines.md)：配色與 icon 使用共用規則，保留來源語意，**同步補齊資料來源總覽**，包含原始與衍生選項。

### 3. 資料載入必須有 Loading UI ⚠️
所有非同步載入必註冊 loadingRegistry，禁靜默 `.rpc().then()` → development-rules §2

### 4. 資料庫優化（Pre-aggregate Pattern）
RPC >1s 或 >10k rows 必套 pre-aggregate → [`docs/supabase-optimization.md`](./docs/supabase-optimization.md) + `/supabase-optimize` skill + `/check-rpc`。**DB 效能鐵則 R1–R4**（前端 RPC 冷快取 <300ms／上限 1s、預算表要登記讀者、排程只算增量、監控不掃表）正本在該檔 §0，gis-platform CI 與每週體檢會擋

### 5. 新增 Layer 強制順序 ⚠️
新增 Layer → `/new-layer` 產骨架 + `layer-onboarding` skill 驗收；接線順序見 development-rules §4。
**AR-22 Phase 4 起登記簿不再手寫**：一筆 `layerManifest.ts` entry ＋ 一筆 `layerParamsSpec.ts` 規格派生 6 張表，你只寫實質邏輯（loader / hook / overlay）。`layerConsistency` 測試驗 manifest 完整性（沒 entry / 欄位空殼 / 用 `null` 靜默豁免鐵則 → 紅）。

### 5a. 圖層 UX 四鐵則（⚠️ 缺一不可）
圖層 UX 四鐵則（opacity / 圖例 / popup / select）→ development-rules §4a + layer-onboarding Step 3-4

### 5b. 新資料層 Agent 查詢關卡
新圖層必須在 pulse-data 登記簿建條目，並寫更新契約（`processing.runner`、`freshness.detect`／`cadence`；`detect: none` 要寫 `static_reason` 與 `recheck`），台灣與國外圖層都適用；`src/data/layerRegistryKeys.generated.json`（`npm run gen:layer-registry-keys`）是 pulse-data CI 比對用的精確圖層清單，增刪圖層要重產。

新圖層：在 pulse-data registry 有 warehouse 區塊、並經發包與組裝上線（ADR-0023，流程見 layer-onboarding）即為 L2 可分析，詳見 [PLAN-warehouse-20260926](./docs/features/general-analysis/PLAN-warehouse-20260926.md)。系統驗收以已接受來源版本為基準，確認查詢與計算忠實使用原座標；來源定位的真實世界限制要標示，但不因一般不確定性反覆重審既有資料。地圖可見不等於分析可用；純展示、權利或幾何受限者明標 `DISPLAY_ONLY`／HOLD 與解鎖條件。

### 6. 動態圖層時間訂閱（⚠️ 強制）
動態圖層**禁止**把 `currentTime` 放進 deps，一律走 timeStore 訂閱 → development-rules §8（正本）+ [`docs/TIMELINE_ARCHITECTURE.md`](./docs/TIMELINE_ARCHITECTURE.md)

### 7. UI 規範（Design System）⚠️
任何 UI 改動（面板、popup、控制項、樣式表）必須遵守 [`docs/design-system/spec.md`](./docs/design-system/spec.md)（PR 前照 §8 checklist）。`npm run lint` 的 `pulse/design-*`（TS／TSX 與 CSS）紅燈要修程式碼，**不可用改基準繞過**；只有違規確實減少時才跑 `npm run lint:prune` 降低基準。規格有改就在 [`docs/design-system/CHANGELOG.md`](./docs/design-system/CHANGELOG.md) 記一筆（`npm run check:design-log` 會擋）；名稱、圖示、對外圖片看 [`brand.md`](./docs/design-system/brand.md)。

## Git Workflow（develop → master，2026-10-04 起）

- **`develop` 是所有 PR 的 base**（`gh pr create --base develop`）；`master` = 正式站，只收 develop 的發布合併與 `hotfix/*`。GitHub 預設分支已是 develop（2026-10-04 起）。
- **`develop → master` 會觸發 Cloudflare Worker 正式部署（`.github/workflows/deploy-workers.yml`），須使用者拍板**；發布步驟、版號（SemVer）、tag 與 GitHub Release → [`docs/RELEASING.md`](./docs/RELEASING.md)
- 每個 user-facing PR 在根目錄 [`CHANGELOG.md`](./CHANGELOG.md) 的 `## [Unreleased]` 加一行
- **保留完整 commit 歷史**：使用一般 merge commit（`gh pr merge --merge`）；禁止 squash merge 或 rebase merge（使用者 2026-09-15 指示）。未經明確要求，不壓縮、合併或改寫既有 commit。
- branch 命名 / PR 流程 / hotfix 判準 → [`docs/git-workflow.md`](./docs/git-workflow.md)
- PR 描述用 `.github/pull_request_template.md`（`gh pr create` 自動帶入）
- commit 遵循 Conventional Commits；本專案特例 `memory:` 用於 `.claude/memory` 更新

### 跨 repo 同步順序（有資料契約變動時）

**上游先動、下游後動**：
1. taipei-gis-analytics：pipeline 改 + `docs/handoff/<slug>.md` 更新 + push
2. gis-platform：migration 補 + push
3. data-collectors：若涉 collector 改 + push
4. pulse-data：生產資料更新契約、registry 與倉庫交付按 §5b 核對，保留來源、時間、授權、缺值和幾何精度。
5. mini-taiwan-pulse：前端接線 + `docs/features/<slug>/handoff.md` 反向引用 + PR 到 `develop`（上游部署完才發布到 master）

反向亂序會造成「上線時前端硬依賴的欄位不存在」。

## 目錄規則

| 用途 | 位置 |
|---|---|
| Supabase fetcher | `src/data/*Loader.ts` |
| Layer hook | `src/hooks/use*Layer.ts` |
| Three.js scene | `src/three/*Scene.ts` |
| Custom WebGL layer | `src/map/*CustomLayer.ts` |
| 靜態 GeoJSON / PMTiles | `public/<domain>/`；URL 與 manifest `source` 是契約，既有資產不可任意搬路徑 |
| 預處理腳本 | `scripts/preprocess/` |
| S3 部署腳本 | `scripts/deploy/` |
| 外部 API fetch | `scripts/fetch/` |
| DB 匯出 | `scripts/export/` |

## 環境變數

| 變數 | 用途 |
|---|---|
| `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` | 前端 |
| `SUPABASE_SERVICE_ROLE_KEY` | 腳本（禁止進 bundle） |
| `SUPABASE_DB_URL` | psql 直連 |
| `VITE_DATA_SOURCE=supabase` | 啟用 Supabase（否則用 Pulse API） |

## 相關資源

| 類型 | 路徑 | 用途 |
|---|---|---|
| 經驗 | [`docs/LESSONS.md`](./docs/LESSONS.md) | 主題經驗總集（主入口） |
| 進度 | [`docs/PROJECTS.md`](./docs/PROJECTS.md) | 專案追蹤總表（做到一半的專案） |
| 規則 | [`docs/development-rules.md`](./docs/development-rules.md) | 詳細版 + 範例（含 §4a 四鐵則完整） |
| 規則 | [`docs/supabase-optimization.md`](./docs/supabase-optimization.md) | Pre-aggregate pattern 完整指南 + OOM 5 條 |
| 規則 | [`docs/ci.md`](./docs/ci.md) | CI 原則：job 結構、何時跳過、加速取捨、本機與 CI 分工 |
| 規則 | [`docs/TIMELINE_ARCHITECTURE.md`](./docs/TIMELINE_ARCHITECTURE.md) | 時間軸 / timeStore 架構 |
| 參考 | [`docs/audit/supabase-rpc-audit-2026-04-09.md`](./docs/audit/supabase-rpc-audit-2026-04-09.md) | RPC 效能盤點 |
| 參考 | [`docs/features/bus/design.md`](./docs/features/bus/design.md) | 公車 progress-based 全台擴展 |
| 參考 | [`.claude/memory/INCIDENTS.md`](./.claude/memory/INCIDENTS.md) | 歷史 bug + 診斷指令（舊 known-issues 已併入，2026-10-16） |
| 參考 | [`docs/research/`](./docs/research/) | 決策軌跡 / 跨系統比對 / 故事 cookbook |
| 關聯 repo | `../gis-platform` | Supabase migrations |
| 關聯 repo | `../data-collectors` | 資料收集 + SQL 範本 |
| 關聯 repo | `../pulse-api` | FastAPI 備援（已停用，2026-04 起無 commit） |
| 關聯 repo | `../mini-taipei-v3` | 鐵道資料來源 |
