---
name: data-update-release
description: 每週資料自動更新的「看結果 → dev 預覽 → 站主放行 → 上正式 → 驗證」固定流程（ADR-0029 發布線）。觸發：Mac 跳出「Pulse 自動更新」通知、「看這週自動更新」「自動更新跑了什麼」「dev 上有什麼」「放行 <資料> <計畫編號>」「把 X 上正式」「退回上一版」。本 skill 不做：寫配方或改發布程式（pulse-data PR）、新圖層上線（layer-onboarding／pulse-layer-release）、網站發版（docs/RELEASING.md）。
---

# 資料更新放行（每週固定流程）

站主 2026-12-11：「合併 208；海污等週一那份再放行」「這一個流程，也要幫我做成固定的流程」。

規格正本：pulse-data `docs/release-line/SPEC.md` §5.10（dev／promote）、§5.11（自動更新）。排程與坑：記憶 `release-auto-mac-schedule-ref`。

```
週一 03:00／04:30 偵測 → 10:00 Mac 排程 release-auto（只發 dev）→ 通知
  → ① 看結果  → ② dev 預覽截圖＋對照  → ③ 列待決（一次列完）
  → 站主回「放行 <id> <plan>」 → ④ promote 上正式 → ⑤ 驗證＋紀錄
```

## 鐵則

- **上正式只憑站主這次的原話**：「放行 <id> <plan 前 12 碼>」或同義句，且要對得上這份計畫。整批同意（「都放行」）只適用於這次列出的那幾份。授權不延續到下週。
- `approve --note` 填站主**原話**（空白會被拒）；`--channel-target prod`。
- 全部走 `pulse-secret-run release --worktree <pulse-data>/.worktrees/release-run …`（先把該 worktree 切到 origin/main）。不自己帶金鑰，也不用 `--allow-block` 繞守門。被 block 的計畫只列給站主看，不放行。
- promote 一律先試跑（不加 `--execute`），看寫入清單只碰 `datasets/v1/`、`pulse-warehouse` 無前綴、`migu-gis-data-collector` 無前綴之後再加 `--execute`。

## ① 看結果

```bash
PD=<GIS>/pulse-data
ls -t ~/Library/Logs/pulse-release-auto/*.log | head -1        # 最新一輪 log，看最後一行 rc
ls -t $PD/.worktrees/release-auto/.release-work/_inbox/*.md | head -1   # 白話通知
```

- rc≠0：看 log 尾段找原因。常見的有：fetch 失敗、worktree 不是 origin/main、偵測清單讀不到。修好可以手動補跑 `~/.local/bin/pulse-release-auto-weekly`（會發 dev，算在原本授權內）；想先確認就加 `--dry`。
- 通知裡每份資料的狀態：
  - 「已發 dev」：進 ②。
  - 「被守門擋下」：只列給站主看。
  - 「沒有跑」或「重建失敗」：列原因，不硬修。
  - 「已在 dev 等放行」：上週的還沒處理，照樣列出。

## ② dev 預覽與對照（每份「已發 dev」）

1. **資訊卡截圖**：在 mini 開 detached `origin/master` worktree，跑 `pulse-secret-run worktree-env <wt>`、`npm ci`。用 `VITE_LAYER_ASSET_BASE=https://data.itsmigu.com/datasets-dev/v1/ npx vite --port <空 port> --strictPort` 啟動，PID 記下來，之後只殺自己的。
   - agent-browser 加 WebGL 參數，網址帶 `?layers=<layerId>`。
   - 側欄搜圖層 → 展開 → 點「說明・來源」 → 截圖。卡片應該顯示 dev 版的筆數與資料日期。
   - 截圖存 `~/Desktop/Pulse圖片/<YYYY-MM-DD>_資料更新_<資料>/`，回報時附路徑並 `open`。
2. **差異**：讀 plan 目錄的 `REPORT.md`、`added.csv`／`removed.csv`／`modified.csv`。plan 不在本機就先跑：

   ```bash
   pulse-secret-run release --worktree $PD/.worktrees/release-run plan-fetch <id> <plan_sha> --channel dev
   ```

3. **首版模式**（`status: first_version`）：正式版是從舊網站 import 進來的，沒有正本表，所以這份計畫看不到逐筆差異。要另外產一份對照：
   - 用舊正本當 `--base-table`，跑 `plan --base-table <舊正本> --base-seq 1 --out <scratch>`，不帶 `--save`／`--execute`，只看 REPORT。
   - 舊正本找法：analytics `output/detect-diff-*/` 的 before，或該資料的舊 `data/processed` 檔。真的找不到就用正式成品，並註明是近似。
   - 2026-12-11 海污的對照：`analytics output/release-line-p0/marine-v2-drill/`。
4. 守門提醒（G3 測試名稱、G5 刪除、G4 遠距移動）逐條寫成白話，例如「新增 3215 實兵演練…(測試)」。

## ③ 列待決（同一則回覆一次列完）

每份一題，照全域「要我決定的事」格式寫：
- 資料名、筆數變化（加多少、刪多少、改多少）、資料日期。
- 守門提醒，以及首版模式下的對照結果。
- 截圖路徑。
- 推薦：沒有 block、差異合理就推薦放行；有測試資料或大量刪除，就寫出要注意哪幾筆。
- 可以回的句子：`放行 <id> <plan 前 12 碼>`。

全部照推薦時，另外給一句可以直接回的話。

## ④ 放行後上正式（每份）

```bash
R="pulse-secret-run release --worktree $PD/.worktrees/release-run"
$R plan-fetch <id> <plan_sha> --channel dev            # 已在本機可略；位置 .release-work/<id>/<sha12>/
$R approve $PD/.worktrees/release-run/.release-work/<id>/<sha12> \
   --by owner --via chat --note "<站主原話>" --channel-target prod
$R promote <id> --release-config docs/release-line/pilot/release-blocks.yaml            # 試跑，看寫入清單
$R promote <id> --release-config docs/release-line/pilot/release-blocks.yaml --execute
```

- 配方還放在試點檔時，帶 `--release-config docs/release-line/pilot/release-blocks.yaml`。已經搬進登記簿的資料就不用帶。
- promote 會打標 mark-synced，用的是 plan 記的 detect-run。結果寫 `skipped` 時，要在回報說明原因。

## ⑤ 驗證與紀錄

- 從公開網址往下走 `https://data.itsmigu.com/datasets/v1/current.json` → 分片 → 成品，重算 sha，要等於 plan 記的成品 sha。`event` 應該是 publish 這份資料、seq 加 1。
- 網站執行時就讀索引，不用發版。用本機 vite（不設 `VITE_LAYER_ASSET_BASE`，等於讀正式索引）截資訊卡圖，和 ② 放同一個資料夾。正式站的瀏覽器驗收曾經卡住；卡住就停，改用前一個方法，並在回報寫明沒有實看正式站。
- 回報前跑 `pulse-facts`。
- 在 analytics `output/release-line-p0/` 或對應資料夾留 README，寫站主原話、plan、驗證結果。
- PROJECTS「有期限的事」如果有對應列，寫〔結果 YYYY-MM-DD：…〕。

## 退回上一版

站主說要退回時：

```bash
$R rollback <id> --reason "<站主原話>"          # 試跑
$R rollback <id> --reason "<站主原話>" --execute
```

之後照 ⑤ 驗證，`event` 要是 rollback，資訊卡要回到上一版的筆數。

## 已知限制（2026-12-11）

- 公路災害還不會自動跑：要台灣 IP、整批下載、網站建置沒有 `--only`。
- dev 預覽只有本機能看，沒有發過 dev 的圖層在預覽裡的行為沒有逐一驗過。
- 自動流程目前在站主的 Mac 上跑；Mac 睡著會在醒來後補跑。之後搬雲端主機時，要開獨立的 dev bucket／token（SPEC §5.10 `RELEASE_DEV_*`）。
