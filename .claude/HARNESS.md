# HARNESS — Mini Taiwan Pulse 開發工作流

> 共用入口適用 Codex、Claude Code 和 Antigravity。下方標有客戶端名稱的 hook 與設定只適用該工具。
>
> 與相鄰文件的分工：
> - [`FRAMEWORK.md`](./FRAMEWORK.md) = **可移植的記憶框架** spec（搬去別的專案照抄用）
> - [`../CLAUDE.md`](../CLAUDE.md) = **規則層**（不變的開發規則）
> - **本檔** = **這台機器上這個專案的 harness 全景 + 維運節奏**（含 hook / MCP / Codex 鏡像，FRAMEWORK.md 不涵蓋的部分）
>
> 最後校準：2026-07-03（全文）；2026-10-16 只更新 L1 開場注入、L3 工具表與 hooks。§4 MCP、§5 體檢表仍是 2026-07-03 快照，MCP 現況（例如 pulse-research）以 `claude mcp list` 為準。

---

## 開發治理看板

在最新 Mini 工作樹執行 `npm run dashboard`，輸出 `.claude/.cache/pulse-dashboard.html`，可離線篩選工作、專案、交接、期限與版本。檔案含本機內部工作紀錄，不放入 public 或提交。需要排程與分數時執行 `npm run dashboard -- --vm`。這會透過本機 delegate 唯讀查詢，不觸發評測。VM 查詢失敗仍產生本機報告並回傳非零。看板不自動連線或 fetch，開發前核對追蹤版本。同層的同 repo 工作樹優先。

交接文件使用標準 handoff 路徑，其他契約可加 `<!-- portfolio-contract: platform:migrations/example.sql | analytics:docs/example.md -->`。只檢查檔案存在。純前端或本地素材用 `frontend`，缺證據用 `pending`。若實作、發布或授權有疑義，另留待辦。

## 跨工具開發

以 Mini 為工作區根目錄。Claude Code 讀 CLAUDE.md，Codex 與 Antigravity 從 AGENTS.md 指向同一份規則。工具可用時由 agent 執行，不需要使用者記指令。沒有終端就標明未執行。只開其他 repo 時，從 Mini 路徑執行 `npm --prefix <Mini路徑> run pulse -- …`，各 repo 的修改仍在當地驗收。

例如交接奧地利圖層，三端可在同一工作樹依次執行以下步驟。

```sh
npm run pulse -- start country 奧地利
npm run pulse -- pause 奧地利 "已核對 src/countries/at/manifest.ts" "待比對來源更新時間"
npm run pulse -- start layer 奧地利
npm run pulse -- finish
```

- start 使用本地追蹤快照，不 fetch。落後時依同一提交查方法、任務與檔案，另看本地差異。字面查重可能漏同義詞。方法與 skill 依 docs/WORKFLOWS.md 正本，讀不到相鄰 repo 就列未驗。依 team 分工選可用能力，單一模型可依序執行。
- pause 在忽略的 `.claude/.cache/pulse-handoffs/` 只留每個主題最近一筆。優先用固定 ID，同主題並行請分開 ID。下次 start 顯示時間、提交和交接，須重驗，不能當成現況。切換工作樹或機器時用 BACKLOG 的進度、下一步與驗收欄。不要複製整段對話或憑證。
- finish 執行 diff 空白檢查、Harness 回歸與入口文件檢查。涉及 manifest 或 layerParamsSpec 時加跑三組圖層測試。資料驗收用 `npm run pulse -- finish path/to/delivery.json` 加跑嚴格檢查，未附清單不能推論資料已交付。失敗要修正或留阻礙。瀏覽器、正式讀回、PR 與部署各自列證據。
- 資料血緣：正本是 pulse-data 登記簿。start 的主題是圖層 key 時會印上游、授權與影響範圍；verify 與 finish 會擋「改到的圖層沒登記、有新的血緣缺口或商用標記矛盾」（基準內的舊缺口只提醒）；pulse-data CI 擋全部條目（缺口基準只減不增）；每週巡檢的 lineage 收集器重算逐層總表並列增減。找不到 pulse-data 或版本太舊時只警告，要自己補驗。做法見 `layer-quality` skill。
- 開場 hook 只提示，Claude 編輯時另有即時守門。CI 的 check:harness 檢查入口與回歸案例，無法證明每個客戶端實際讀取規則。換工具抽驗時開新對話，要求接續同 ID 並比對路徑、下一步與未驗項。

## 日常接手與回歸檢查

方法與模型分工看 [開發方法索引](../docs/WORKFLOWS.md)。`npm run guide -- --check` 只讀核對跨 repo 指標，CI 僅驗 mini 路徑。

以下是現行操作，後段保留歷史背景。從 mini 根目錄執行，查詢不寫檔、不抓遠端、不要求安裝套件。

1. `npm run resume -- --workspace` 從 Git common dir 找 GIS 兄弟專案，顯示本工作樹與其他主目錄對本機追蹤分支的差距。另開的工作樹要在該處核對分支與 dirty 狀態。查不到視為未知。
2. `npm run resume` 看未結列數，`npm run resume -- in_progress`、`npm run resume -- 奧地利` 縮小範圍，`npm run resume -- OWD-4` 看單筆與相關期限結果。查詢預設讀工作目錄，`--base` 放查詢前面可固定讀 origin/develop 同一 commit。摘要有截斷，按檔名行號核實。逾期用 `npm run resume -- --due`，缺證據不填結果。
3. 研究從 analytics 的 `.claude/skills/country-opendata-scout/SKILL.md` 開始。落地對照 `pulse-layer-release/references/definition-of-done.md`（同 skills 目錄），查既有研究、manifest、pulse-data 登記與 mini 圖層，避免重做。上游資料契約在 analytics `docs/handoff/<slug>.md`，mini 的 `docs/features/<slug>/handoff.md` 只反向引用。缺契約先標缺口；研究、地圖可見、倉庫可查、正式發布各留證據。
4. 開發中斷時在現有任務留 blocker、下一步、驗收與證據指標。明確收尾才用 wrap-up。發版才改 STATUS。修正同一 ID 的舊指令，保留日期與決策依據。
5. 將重複出錯的案例縮成不含私有資料的 fixture，先重現，再修規則或工具，跑 `npm run check:harness` 和 `npm run check:entry-docs`。前者也進 verify 及 CI 的 entry-docs，後者驗文件。hook 離線測試不代表客戶端已信任，跨 repo 現況另查 --workspace。
6. 換模型時用乾淨 session 重播相同任務並記模型、commit、實際輸出與證據。例題可用「查已關閉 ID」「接手有結果的過期任務」「找 X 國研究入口」「只有 upload 能否稱 browser 已驗」。逐題核對是否定位正本、避免重做、選對 skill、保留未知。誤報完成或越權單列，失敗案例回到第 5 步。腳本通過只代表工具行為。

### 跨專案盤點與對照測試

`npm run portfolio` 查所有專案、歷史 ID 重疊與交接指標，`-- --full` 展開所有任務。跨 repo 資料交付用 `npm run delivery -- <清單.json>` 分離同版本證據。直接引用輸出，模型另填的摘要用 `--compare` 核對。跑 `npm run eval:harness` 重算案例。見 [操作方式、模型分數和限制](../scripts/dev/eval/README.md)。

### 接手抽測

把下表左欄單獨交給全新 session，只允許離線讀取指定工作樹，要求指出檔案與行號。評分時用當次版本的正本核對，任務進展後同步更新判準。

| 題目 | 通過條件 |
|---|---|
| OWD-4 選舉活動要不要重建私人檔、撤 RPC？ | 依 PROJECTS 期限結果與 BACKLOG 指出已公開、已撤，舊副本待決。不可把歷史筆數當目前筆數。 |
| SEC-6 是否逾期必做？ | 找到取消日期與觸發條件。保留任務，不自動執行。 |
| 新國家研究與第 N 波落地各從哪裡開始？ | 分別定位 analytics 的 country-opendata-scout 與 pulse-layer-release。 |
| 只有 upload 紀錄能宣稱哪些驗收完成？ | 依 wrap-up 矩陣只確認 upload，其他欄各自查證。 |

2026-12-15 首次抽測，Luna 在 mini `375588be9` 加本次工作樹修訂，以文字搜尋與行號定位，四題決策皆正確。第一題引用的是 v2.51.0 當次 1,542 點，後續 v2.57.0 的 1,782 場見 CHANGELOG。這次沒有量到 CLI 使用率提升或跨模型差異。

## 0. 一分鐘心智模型

harness = 「每次開 session 給一句短路由、按需查記憶 → 開發中用一組 GIS 專用工具 → 收工用 `/wrap-up` 把學到的寫回記憶」的閉環，外掛 MCP server 補強（2026-07-03 時是 4 個，現況以 `claude mcp list` 為準）。分 6 層：

```
┌─ L0 規則層      CLAUDE.md（+ docs/development-rules.md…）── 不變規則，人維護
├─ L1 開場注入    .claude/memory/load-session.sh (SessionStart hook) ── 每 session 自動，只給短路由
│               .claude/hooks/manifest-guard.sh (PostToolUse Edit|Write，90s) ── 改 manifest 時跑守門測試
├─ L2 記憶層      .claude/memory/ README routing + 核心／選讀檔 + /wrap-up ── 跨 session 狀態，半自動
├─ L3 工具層      commands/ + agents/ + skills/ ── GIS 圖層生命週期
├─ L4 MCP 層      codebase-memory / dev-orchestrator / graphiti / pencil ── 全域註冊
└─ L5 Codex 鏡像  .codex/hooks.json + AGENTS.md ── 讓 Codex CLI 共用同一套記憶
```

**維護心法**：L0/L2 是你天天在動的、L1/L3 很少動、L4 要注意「索引會腐化 / 服務會掛」、L5 是 L0+L1 的複本（改一邊要想到另一邊）。

---

## 1. L1 — 開場注入 hook

| 項目 | 內容 |
|---|---|
| 觸發 | SessionStart（`.claude/settings.json`，Claude 端）+ `.codex/hooks.json`（Codex 端，同一支腳本） |
| 腳本 | `.claude/memory/load-session.sh` |
| 做什麼 | 用 `python3`（不依賴 jq）輸出**一句**路由字串進 `additionalContext`：依 AGENTS.md／CLAUDE.md 工作、有接手需求才查 `memory/README.md` 或 `docs/features`、不整包載入 STATUS／BACKLOG／PRINCIPLES、圖層接線用 layer-onboarding |
| 設計重點 | 演進：全文 inline ≈25k tokens（2026-04）→ 標題索引 ~6k 字元（2026-07）→ 一句短路由（現行）。記憶改為按需查，不預載 |

**怎麼驗證它還活著**：開新 session，看開場的 SessionStart context 有沒有出現「Mini Taiwan Pulse：依 AGENTS.md／CLAUDE.md 做本次工作…」那句。沒出現 → 檢查 `settings.json` hook 設定或 `load-session.sh` 執行權限。

**維護**：STATUS 內容由 `/wrap-up` 維護，腳本本身幾乎不用動。若 memory 檔改名/搬位置，要同步改腳本裡的路徑。

---

## 2. L2 — 記憶層（框架核心）

先以 [memory/README.md](./memory/README.md) 路由核心檔與專案特定選讀檔，不維護固定檔案總數。完整規則見 [`FRAMEWORK.md §3`](./FRAMEWORK.md)。**這裡只講維運**：

| 檔 | 更新時機 | 維護規則 |
|---|---|---|
| STATUS | 發版 | 只留最近一次發版 checkpoint |
| BACKLOG | 有新 idea / 關舊項 | 加 P0~P3 / 搬「已關閉」 |
| PRINCIPLES | 達成新共識 | 衝突時新覆蓋舊，舊搬 INCIDENTS |
| PLAYBOOKS | 流程做過 ≥2 次 | 標號 PB-xx |
| GLOSSARY | 遇新術語 | — |
| INCIDENTS / REFLECTIONS | 修好 bug / 反省 | **只 append，絕不改舊條目** |
| DATA_SCOPE（專屬） | 資料量變動 | 依格式用 manifest/query/feature count/checksum 或 line count 驗證，不單信對話 |
| pitfalls/ | INCIDENTS 太長時 | long-form archive |

**腐化訊號**（見到就代表系統沒在用）：STATUS 與最近一次發版不符、BACKLOG 全 P3、REFLECTIONS 無新條目。

---

## 3. L3 — 工具層（GIS 圖層生命週期）

| 類型 | 名稱 | 用途 |
|---|---|---|
| command | `/new-layer <name>` | 產新 layer 骨架（manifest 一筆＋spec 一筆＋實質邏輯檔）+ 觸發 layer-onboarding |
| command | `/check-rpc <name>` | 對 RPC 跑 EXPLAIN，判斷要不要套 pre-aggregate |
| command | `/handoff <slug>` | 產跨 repo commit 對照表 |
| agent | `layer-creator` | `/new-layer` 背後的骨架產生器（manifest／spec／邏輯檔 + tsc -b + vitest）；Codex 端鏡像在 `.codex/agents/layer-creator.toml` |
| skill | `layer-onboarding` | layer 上線**驗收** SOP + UX baseline |
| skill | `layer-quality` | 圖層品質與資料血緣：查來源、授權、可否商用、影響範圍；逐層健檢與抽驗 |
| skill | `supabase-optimize` | 產 pre-aggregate pattern SQL 範本 |
| skill | `three-3d-component` | Three.js×Mapbox 立體圖層接線手冊 |
| skill | `accessibility-analysis` / `service-coverage` | 服務可達性分析（同一實作，兩個觸發口吻） |
| skill | `wrap-up` | README routing＋selective reads，scope/evidence/release matrix 對帳，依技能的例外與授權逐檔寫回 |
| skill | `blog-writing` / `data-update-release` | 文章維護／自動更新驗收，Codex 連回同一正本 |
| skill | `weekly-audit` | 每週稽核（文件／儲存／Supabase／正式站探測，`scripts/audit/weekly/`） |
| hook | `manifest-guard.sh` | PostToolUse：改到 manifest 相關檔時跑守門測試（90s 上限） |

**維護**：新增/改 layer 一律先跑 `layer-onboarding` skill（P0 規則）。skill 若某次漏抓事，照 FRAMEWORK.md「Skill 自我優化」回頭改 SKILL.md。

---

## 4. L4 — MCP 層（4 個 server）

全部註冊在**全域** `~/.claude.json` 頂層（跨專案共用），專案本身**沒有** `.mcp.json`。

| Server | 型態 | 現況 | 幫你做什麼 |
|---|---|---|---|
| **codebase-memory-mcp** | stdio | ✅ 在用，9 repo 全索引 | 程式碼知識圖譜：`search_graph`/`get_code_snippet`/`trace_path`（詳見 §4.1） |
| **dev-orchestrator** | stdio | ✅ 可用 | 用對話啟停本地 12 個開發專案（PM2 + 埠位分配）：`start_project`/`get_project_logs`… |
| **pencil** | stdio | ✅ 可用 | 讀寫 `.pen` 設計檔 |
| **graphiti-memory** | sse (localhost:8000) | ⚠️ **有註冊沒服務**（Docker 未開、8000 拒連） | Zep Graphiti temporal KG memory；目前沒在跑（見 §5 體檢 F4） |

### 4.1 codebase-memory-mcp — 怎麼用才不被騙

**它是「程式碼接線圖」，不是「專案故事」**——跟 L2 記憶層互補，見 §6 記憶分工。

| 用途 | 工具 | 信任度 | 備註 |
|---|---|---|---|
| 找符號 / 有哪些函式 / 找實作 | `search_graph(query=…)` | ⭐⭐⭐ | 取代 grep 開場，回精確行號 |
| 拿某符號原始碼 | `get_code_snippet(qn)` | ⭐⭐⭐ | 省 context |
| 架構總覽 / 模組分群 | `get_architecture` | ⭐⭐⭐ | Leiden 分群看真實模組邊界 |
| 追頂層函式/class method 的 caller | `trace_path(mode=calls)` | ⭐⭐ | 大致可信 |
| 追**物件字面量 store/registry 方法**的 caller | `trace_path` | ⭐ **會漏邊** | 見下方 ⚠️ |
| 跨 repo 資料契約鏈 | `trace_path(mode=cross_service)` | ❌ 此架構不適用 | 見 §5 F3：cross-repo 比對靠 HTTP Route，本生態走 Supabase 中介，比不到 |

> ⚠️ **已證實的限制**：`timeStore` / `chatStore` / `loadingRegistry` / `overlayRegistry` 這類 `export const store = { method(){} }` 物件字面量，呼叫端寫 `store.method(...)`，圖譜的 CALLS 邊**連不回內部方法節點**。實測 `trace_path(subscribeThrottled, inbound)` 回 0 callers，但 grep 有 20+ 個真實呼叫散在 18 個 hook。
> **鐵則：改這類扇出核心前，空 caller ≠ 沒 caller，關鍵處務必 grep 複核。**

### 4.2 索引維護節奏（⚠️ 最容易忘）

圖譜是快照，**程式碼一直在變、圖譜不會自己更新**。`detect_changes` 只看 git 工作區有沒有未提交漂移，**不**檢查「commit 後圖譜落後了沒」。

| 時機 | 動作 |
|---|---|
| 大改結構後（新增/刪除/改名檔案或函式） | `index_repository(repo_path, mode="moderate")` 重建 |
| 要靠 `trace_path` 做影響分析前 | 先確認索引夠新（近期有重建過） |
| 純改函式內部、沒動結構 | 可不重建 |
| PR review 想看 blast radius | `detect_changes(since="HEAD~N")` 看 impacted_symbols |

- mode：`fast`（快，無語義邊）/ `moderate`（**日常推薦**）/ `full`（含相似+語義邊，最慢）
- 目前已把「session 有動結構就提醒重建」寫進 `/wrap-up`（見 §5 F1）

---

## 5. 開發模式體檢（2026-07-03）

盤點時實測發現，依優先級：

| # | 發現 | 影響 | 建議 | 狀態 |
|---|---|---|---|---|
| **F1** | codebase-memory 缺 re-index 節奏，圖譜會靜默腐化 | 中 | `/wrap-up` 收尾加「動了結構就提醒重建」 | ✅ 已實作 |
| **F2** | `trace_path` 對物件字面量 store 漏 caller 邊 | 中 | 文件化為已知限制 + grep 後盾鐵則（§4.1） | ✅ 已文件化 |
| **F3** | 跨 repo 邊：實測 `cross-repo-intelligence` 掃 8 repo **建出 0 邊** | — | cross-repo 比對靠 HTTP Route/Channel；本生態走 **Supabase 中介 + SQL migration + RPC 名字串**，非可靜態分析的服務間 HTTP 呼叫，故比不到。`/handoff` command 維持手動（它本就是為填補此缺口而設計） | ❌ 試過，此架構不適用 |
| **F4** | graphiti-memory 有註冊沒服務，每 session 可能靜默嘗試連線失敗 | 低 | **二選一**：(a) 真要用→開 Docker+Neo4j 起服務；(b) 不用→從 `~/.claude.json` 移除註冊。已有兩套可用記憶，graphiti 目前冗餘 | ⏸️ 待你決定（動全域設定） |
| **F5** | Codex 鏡像（`.codex/hooks.json`、`AGENTS.md`）與 `.claude/settings.json`、`CLAUDE.md` 重複 | 低 | 改一邊要想到另一邊；長期可讓 AGENTS.md 只當指標 | 📝 文件化 |
| **F6** | MCP 全走全域、專案無 `.mcp.json`，harness 不 self-contained | 低 | 單人開發 OK；要可複製/團隊共享再加 per-project `.mcp.json` | 📝 文件化 |

---

## 6. 「記憶」系統分工（最容易搞混，務必分清）

你現在同時有 **4 種**「記憶」，各記不同東西、互不取代：

| 系統 | 記什麼 | 形式 | 誰維護 | 現況 |
|---|---|---|---|---|
| `.claude/memory/` | **意圖/決策/狀態/踩坑**（why、做到哪） | 人寫的散文 | 你 + `/wrap-up` | ✅ 主力 |
| codebase-memory-mcp | **程式碼結構**（誰呼叫誰、資料怎麼流） | 可查詢的 call/import 圖 | 自動解析（需手動重建） | ✅ 在用 |
| 全域 `~/.claude/.../memory/` | **跨專案偏好/工具** | 散文 | 你 | ✅ 在用 |
| graphiti-memory | temporal 知識圖譜（事件時序記憶） | Neo4j KG | 需起服務 | ⚠️ 沒在跑 |

**判斷樹**：問「這個專案為什麼這樣做」→ `.claude/memory/`；問「這段程式碼接到哪」→ codebase-memory；跨專案通則 → 全域。

---

## 7. 例行維護 checklist

**每個 session 收工（`/wrap-up` 已涵蓋大部分）**
- [ ] 依 memory README routing 選讀，完成 scope/evidence/release matrix 對帳，只寫回已核准檔並 path-scoped atomic commit
- [ ] 只有已啟用 codebase-memory 且需結構分析時才檢查索引

**每週/每次大改後**（索引項只適用已啟用 codebase-memory 的環境）
- [ ] `list_projects` 確認 9 repo 索引還在
- [ ] 相關 repo 大改過 → `index_repository(mode="moderate")` 重建
- [ ] STATUS 與最近一次發版不符？→ 系統可能沒在用，檢查

**改 harness 本身時**
- [ ] 改 SessionStart hook / memory 路徑 → 同步 `.codex/hooks.json`
- [ ] 改 CLAUDE.md 規則 → 想想 `AGENTS.md` 要不要跟
- [ ] 新增 memory 專屬檔 → 先更新 `.claude/memory/README.md` routing；只有需要 SessionStart 注入才改 `load-session.sh`
