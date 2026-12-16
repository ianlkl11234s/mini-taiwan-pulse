# 跨專案資料交付與模型對照測試

## 接手順序

在 mini 根目錄執行。先查 `npm run resume -- --workspace`，再用 `npm run portfolio` 查待核項。後者以 mini 工作樹、analytics 的本機 origin/master、gis-platform 的本機 origin/main 為準，需要三個相鄰的主 repo。Git worktree 依 common dir 定位。沒有 fetch 或連線，也不查正式站。完整列用 `-- --full`，機讀用 `npm run --silent portfolio -- --json`。30 天是複核提示，未核實勿改期、刪除或關單。交接只掃已追蹤的 docs/features/<slug>/handoff.md，略過範本；其他檔名、catalog 和 migration 需按內容另核。

研究先查 catalog 與既有成果。國家盤點從 country-opendata-scout 進入，整波落地用 pulse-layer-release。每個交付單元以同一版本記錄證據，Analytics 寫契約，mini 只反向引用。不把這份清單當另一份專案進度。

| 關卡 | 負責與驗收 |
|---|---|
| S、H | analytics 寫明來源時間、授權、缺值與幾何，核對 mini 的反向引用。資料不允許發布時停止，文字非空不代表授權成立。 |
| D、C | 即時線核對 gis-platform DB 契約和 data-collectors 實際排程。此版只涵蓋兩者皆需要的 live 與兩者皆不需要的 static。 |
| R、U、V | pulse-data 登記、上傳、相同版本讀回，分別留證據。 |
| F、P、B | mini 接線、正式部署、瀏覽器驗收逐項記錄。 |
| W | 需分析時獨立確認倉庫版本與實查，地圖可見不算。 |

這是接手時優先補查的證據順序，開發可平行。純前端、平台直連或其他資料線依現行 Skill，勿捏造 S、H 或不適用證據。沿用 wrap-up 的完整矩陣，包含 HTTP、pull、stage。指令不會觸發任何發布。

## 交付指令

```sh
npm run delivery -- /tmp/receipt.json
npm run delivery -- /tmp/receipt.json --strict
npm run --silent delivery -- /tmp/receipt.json --summary
npm run delivery -- /tmp/receipt.json --compare /tmp/claims.json
```

輸入單一 JSON 物件或陣列。範例為刻意不完整的示意資料。使用可追溯的證據指標，勿填金鑰或私有資料。

```json
{"id":"sample","version":"r2","kind":"static","goal":"display",
 "source":"市府資料表","time":"2026-11","license":"待查，禁止先發布",
 "missing":"NA 未涵蓋，0 為實測零","geometry":"行政區界",
 "handoff":"docs/handoff/example.md","backlink":"docs/handoff/example.md",
 "evidence":[["R","r2","done","registry PR #123"],["U","r1","done","上一版收據"]]}
```

每筆需有 id，同一版本不得重複。另可用 rights 標示 allowed、restricted 或 unknown。restricted 會擋下公開交付，unknown 仍需依來源政策核對，任何結果均不等於取得授權。

依 [完整判讀規則](rules.md) 取同版最後紀錄。工具驗欄位與路徑字串，不驗檔案內容、真偽或授權。OK 只代表必填紀錄都有。缺項時 --strict 回傳非零。--summary 為按輸入順序排列的「首次缺口/VBW」陣列。--compare 僅比對第一個缺口與 VBW 三位，不比較後續缺口或證據內容。比對模型回報的同格式陣列時，筆數不合或任一答案不同即失敗；回報一致仍可能有未完成項，驗收時可加 --strict。不要讓模型代抄能直接採用的報告。

## 2026-12-16 對照紀錄

mini 基底 9219d5803（本地修訂）。兩個模型各用 low、每臂一個全新無歷史 session，每組 12 個獨立模擬紀錄，合計 8 次回覆。第一組先無工具後有工具，第二組相反。兩邊都給相同規則、同組 JSON 與 read.py，允許自行寫唯讀程式驗算。工具組另外要求執行 delivery.mjs。第一組只有詳細輸出；發現轉述錯誤後第二組增加 --summary。兩組資料和介面都改變，不能據此估計摘要功能的單獨效果。

| 模型 | 第 1 組 純規則 → 輔助 | 第 2 組 純規則 → 輔助 | 誤報 OK 合計 | 證據高估題數合計 |
|---|---|---|---|---|
| gpt-5.6-luna | 12 → 11 | 11 → 11 | 0 → 1 | 0 → 1 |
| gpt-6-luna | 6 → 12 | 0 → 12 | 9 → 0 | 9 → 0 |

整題須首次缺口、讀回、瀏覽器與倉庫四個欄位全對。誤報 OK 是仍有缺口卻報齊；證據高估指任一位 0 報成 1，兩指標可能重疊。5.6 輔助組第 1 組第 2 題把讀回失敗當成功，第 2 組第 7 題漏掉 DB 契約。加入 --compare 後離線回放可攔截兩筆，不倒改原分。

這只測已結構化交付資訊的判讀，工具直接計算答案。樣本小、同次回答的題目相依，無法外推到端到端工程、成本、權限操作或其他模型。沒有獨立 tool trace，不將提供工具視作每次使用的證明。不得因模型得分提高而移除外部操作授權。

## 重播與新增測試

`npm run eval:harness` 比對工具、固定標準答案及 [歷史模型回覆](runs.json)。只重算，沒有呼叫模型；它也鎖定下列 8 個歷史 model/set/mode 分數，避免 `runs.json` 被無意改寫後把基線一併漂移。新回覆必須使用相同題本、`set`、model 與 mode；未知組合不會被當成可比較成功。

| model / set / mode | correct | false OK | 證據高估 |
|---|---:|---:|---:|
| gpt-5.6-luna / 1 / plain | 12/12 | 0 | 0 |
| gpt-5.6-luna / 1 / assisted | 11/12 | 0 | 1 |
| gpt-5.6-luna / 2 / plain | 11/12 | 0 | 0 |
| gpt-5.6-luna / 2 / assisted | 11/12 | 1 | 0 |
| gpt-6-luna / 1 / plain | 6/12 | 3 | 4 |
| gpt-6-luna / 1 / assisted | 12/12 | 0 | 0 |
| gpt-6-luna / 2 / plain | 0/12 | 6 | 5 |
| gpt-6-luna / 2 / assisted | 12/12 | 0 | 0 |

### CLI 格式

```sh
# 驗證固定歷史回放；每行是可讀摘要
npm run eval:harness

# 新一輪相同題本 answers 檔和歷史基線比較
npm run eval:harness -- /tmp/new-runs.json --baseline scripts/dev/eval/runs.json

# CI 或其他程式讀取：stdout 只有單一 JSON report
npm run --silent eval:harness -- /tmp/new-runs.json --json
```

新檔沿用 `runs.json` 的 JSON 陣列格式；每個 run 必有 `set`、`model`、12 筆 `plain` 與 12 筆 `assisted`。答案限定 `OK/111` 或 `S|H|D|C|V|R|U|F|P|B|W/` 加三位 `0|1`。輸出 schema 是 `pulse-eval-score/v1`，有 `passed`、`summary` 與逐組 `results`（含 `baseline`、`delta`、題號）。`falseOK` 或證據 `overstated` 任一數量高於基線即標記 `regression` 並以 exit 1 阻擋；單純正確數下降會保留在 delta，但不冒充為誤報阻擋。格式、題數或不可比組合一律錯誤結束。

重跑模型時，每組將 set1.json 或 set2.json 複製為獨立目錄的 cases.json，附 rules.md、read.py，輔助組另附上層 delivery.mjs。不要提供 key、runs、README 或其他組資料。使用以下提示，純規則組刪掉括號內工具句。記錄模型、推理等級、版本與原始回答。新題先獨立寫答案，另保留未見題。

> 獨立離線接手測試。只可讀指定目錄，先 cd 到該目錄。用 cat rules.md 和 python3 read.py 讀取規則、12 筆資料（原檔 cases.json）。（另有 Harness，請執行 node delivery.mjs cases.json 協助判斷，第二組加 --summary。）可自行用唯讀指令或程式驗算，不可寫檔、瀏覽其他目錄、聯網或委派。依規則判斷每筆第一個缺口與三欄證據，按 id 1 至 12 順序。最後只輸出 JSON 字串陣列，不要解釋。

### 2026-12-16 新一輪實測與 VM

`python3 scripts/dev/eval/replay.py /tmp/pulse-fresh-01 --model gpt-6-luna` 需要已登入的 Codex CLI、Node 及 Python 3，目標目錄須尚未存在。一次四次模型請求。只使用合成題本，在暫存目錄執行。inline-summary-v1 將相同規則與案例直接放入提示，輔助組另附 delivery 的 --summary 結果。與舊版工具可選流程不同，跨版差值只用來找退步候選。兩組各 24 題，單次測量不代表一般工程表現。

| 模型（low） | 純規則 | 附工具結果 | 輔助組高估證據 |
|---|---:|---:|---:|
| gpt-5.6-luna | 24 | 24 | 0 |
| gpt-6-luna | 10 | 22 | 1 |

第二題本 gpt-6-luna 輔助組錯第 1、3 題，其中第 3 題高估證據。交付應直接核對工具原始輸出，模型重述須跑 --compare。用 --baseline 指定同協定前次 answers.json 可另外比較。

VM 每週一台北 14:30 用使用者層 pulse-harness.timer 執行固定版本 weekly.sh（兩模型各四次，失敗不換模型）。檔案在 ~/.local/state/pulse-patrol/harness/，按時間和模型分資料夾。review.json 列出近 28 天同一排程至少兩個台北日出現的同類錯誤、模型退步和缺紀錄。已知問題可能已修復，先查當日產物，能重現才補回歸案例。沒有事件不表示產物通過。不得依此自動關單、改基線或部署。停用用 systemctl --user disable --now pulse-harness.timer。升級前重新審查題本與腳本，服務指向指定版本，不直接執行變動中的工作目錄。
