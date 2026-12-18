---
name: wrap-up
description: 只在使用者明確要求 session 收尾、整理專案記憶、或 commit memory 時使用。不因一般任務完成、狀態報告或程式碼 commit 自動觸發。
---

# Wrap-up v2

把本 session 收成可審查、可接手、不誤報 release 狀態的 checkpoint，**並且讓這個 session 的事情真的結束**。

## 0. 收尾＝做完，不是交代（站主 2026-12-18）

站主說「收尾」，除非同時說「現在立刻停止」「只記錄就好」，意思都是：**把本 session 該做、現在做得到的事全部做完**，讓 session 完整結束，不留「下次記得做」的尾巴。

- 先列出本 session 的後續清單（PROJECTS「有期限的事」中期限已到或今天就能驗的列、本 session 自己留下的 next step、已同意但還沒執行的部署／換檔、用完的 worktree），**能做的當場做**，結果寫回 PROJECTS／BACKLOG。
- 寫好的記憶分支要做到底：push、開 PR、等 CI、用 `pr-land --merge` 合併（只改記憶與文件的 memory PR，收尾本身即授權）。
- 其他動作沿用本 session 已得到的授權：站主這個 session 同意過的部署、套用、合併，收尾時把沒做完的部分做完；**沒被同意過的**程式 PR 合併、部署、migration、刪資料、花錢、權限變更，不做，列為待決。
- next-session entry 只留真的無法現在做的：時間還沒到、要站主決定、要站主本人登入或輸入密碼。每一項寫清楚為什麼現在不能做。
- 要站主決定的事在最後一次列完（照全域 CLAUDE.md 待決題格式），不分好幾輪問。

## 1. Gather：先定義 scope

先用對話與工具記錄建立 **scope ledger**：

- touched repos，每個 repo 的 current branch、upstream、intended base、`git status`。
- 本 session 的 commit range；比較 intended base，不假設 base 名為 `master`。
- external systems 與真實 side effects：object storage、DB/migration、deploy platform、CDN、PR。
- 非本 session 的 dirty files 或 commits；標示後保留，不代為整理。

然後讀 `.claude/memory/README.md` 的 routing。依本 session 事件**選讀**可能要更新的 memory；
大型清單用 `npm run resume -- <ID>` 定位，讀完整命中列與相關段落。核對 PROJECTS 的期限結果、目前下一步與 BACKLOG 驗收，清掉已被新決定取代的指令。不要整包讀取。

證據只來自本 session 對話、repo 現況、實際命令與已維護文件。不跨 session 臆測，不把 commit message 當 runtime 證明。

## 2. Release truth matrix

只要本 session 碰到 artifact 或 release，固定用下列順序記錄每個 release unit：

| build | contract/wire | stage | upload | readback | pull | deploy | HTTP | browser |
|---|---|---|---|---|---|---|---|---|

每格只能是 `done` / `failed` / `blocked` / `unknown` / `not run` / `N/A`，並附最小可核對證據。
`unknown` 只用於證據不足、無法判定真實狀態；已知卡點用 `blocked`，尚未執行用 `not run`。

- 上游完成不等於下游完成；`upload ≠ deploy ≠ browser verified`。
- upload 後要分開記 readback（checksum / size / metadata）。
- 自動測試記指令、範圍與結果；不把 tsc/unit tests 寫成視覺驗收。
- browser 或 network 工具不可用時寫 `blocked`，不改用代碼推斷補勾。
- 跨 repo 資料交付若有機讀清單，依 `scripts/dev/eval/README.md` 核對版本、首次缺口與證據。引用工具原始輸出；模型重述的摘要先用 `--compare` 核對。不能由清單推定 HTTP、stage、pull 或權限。
- 非 release 任務可省略此矩陣。

### Contradiction gate

若對話、git、feature docs、memory 或 external state 相互衝突：

1. 先列出衝突與影響，用當下可得的第一手證據核對。
2. 無法解決就保留 `blocked` / `unknown`，不為收尾而選好看的答案。
3. 在矛盾澄清前，不將相關項目寫成 done，不進入 Apply。

## 3. Analyze 與 routing

依 `memory/README.md` 的當前定義分流，不為了「全更」而碰無關檔案。

- `docs/PROJECTS.md`：更新相關專案列與「最後盤點」日期（發版時 `docsFreshness` 測試會檢查）。
- `STATUS.md`：僅發版時重寫最近一次發版 checkpoint。未發版工作留在 PROJECTS／BACKLOG 或 feature handoff。
- `DATA_SCOPE.md`：數字必須直接從 canonical data、DB query、artifact metadata、`wc`/parser 或同等第一手來源驗證；不單信對話摘要或舊文件。
- `BACKLOG.md`：每個未完成項都要有 blocker、next step 與 acceptance criteria；不以「待處理」結案。
- `INCIDENTS.md` / `REFLECTIONS.md`：append-only；沒有新證據不回寫舊條目。
- `PRINCIPLES.md`：新舊原則衝突時，明確取代舊原則並留演進原因。
- `PLAYBOOKS.md`：只記已重複實證的流程。單次做法放 feature docs 或 reflection。

改入口後跑 `npm run check:entry-docs`，再以受影響 ID 重查。期限取消只記原決策與日期，保留未結案任務。

收尾必須留下 **next-session entry**：目標 repo/branch、當前 blocker、第一個可執行步驟、驗收條件。只放第 0 節說的「現在做不到」的事；做得到的先做完再寫結果。

## 4. 直接套用（2026-12-05 起預設，不先問）

使用者收尾約 45 次幾乎都回「全採用」，所以預設**直接套用、事後列清單**；使用者事後說「撤掉某檔」再用 `git revert <該檔 commit>` 撤回（合併後同樣可用 revert PR 還原）。

**例外：下列情況先停下來問，不套用**：
- 第 5 節第 2 點：目標檔已含非本 session 的改動。
- Contradiction gate 有未解矛盾（第 2 節）。
- 要刪除或大段改寫既有段落（不是新增／更新一行）。

## 5. Apply 與 atomic commits

1. 編輯前重讀目標檔；保留 unrelated dirty changes。
2. 若同一 target memory file 已含非本 session 或平行 session hunks，path-scoped commit 無法隔離；立即停止並請使用者協調，不得代為 commit 整檔。
3. Commit 前先記錄並列出 `git diff --cached --name-only` 的 cached path set，辨識並保留 unrelated pre-staged paths；不要求整個 staging area clean。
4. 每個 memory 檔做 path-scoped diff-check 與 `git add <exact-path>`，再用 `git commit --only -m "..." -- <exact-path>` 建立一檔一個 atomic commit。禁用 `git add -A`。
5. commit 訊息用 `memory: <action> <file> (<summary>)`，不加假 co-author 或模型身分。
6. pre-commit hook 失敗時，commit 尚未產生：修正後重跑**同一個 commit**，不新開 fix commit，不 amend 不存在的 commit。
7. `STATUS.md` 最後提交。
8. 結束時只確認 target memory paths 已 clean，並列出仍保留的 unrelated staged 與 dirty state。

## 6. 事後清單（回報格式）

套用後才回報，不 dump diff：
1. 收尾時代做完的後續：每項一行（做了什麼、證據）。
2. memory 變更總表：每檔一行、一句摘要（≤20 字）＋ commit 短 SHA；memory PR 編號與合併結果。
3. 衝突、不應碰的檔案。
4. 現在做不到的事（next-session entry，第 3 節）與要站主決定的事（一次列完）；沒有就寫「無」。
5. **最後一行固定**：「可以安全關閉。下次接手說：『<一句可直接貼的話>』」。

## Push 與合併邊界

- 記憶寫在獨立的 memory 分支（從最新 base 開 worktree，不動有別人髒檔的主 checkout）。
- 收尾即授權：push 該 memory 分支（明確 refspec，例如 `git push -u origin HEAD:<memory-branch>`，不寫死 `master`/`main`）、`gh pr create --base <intended base>`、等 CI、`pr-land <PR> --merge`。merge 前 base 有動到同檔就先 `npm run merge:develop` 再推。
- 這個授權只涵蓋本 session 的 memory PR。程式 PR、部署、migration、刪資料照第 0 節：本 session 已同意過的才做，否則列待決。
- 使用者說「現在立刻停止」「先不要推」時，回到舊做法：只做本機 commit，最後顯示 branch、upstream、ahead/behind 並詢問。
