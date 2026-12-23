# R1 獨立審查：TERR-15 B 案（terr15-b.patch，base 3dd4a61ec）

## 結論：修後可採用
顯示數字沒有錯：我用自己寫的比對，base 與 B 完全相同。載入狀態機的主要路徑正確。
合併前要修 M1、M2，並照 M3 登記檔案；L1–L5 可一起修，不擋。M2 是讀程式推得，需要瀏覽器確認。

## 發現

### 中
**M1　22 個縣市切片拿不到長期快取**
- 位置：src/territory/townProfileModel.ts 的 `townSliceUrl`、scripts/preprocess/split-town-profiles.mjs 的輸出檔名；規則在 deploy/cloudflare/src/worker.js 的 `CC_RULES`。
- 觸發：規則只認「檔名」裡的日期。切片的日期在資料夾名（`town_profiles_20261222/10002.json`），比對不到，落到預設的 1 天；原檔與索引是 1 年 immutable。
- 影響：隔天再來的使用者要重新向伺服器確認或下載切片，抵銷一部分省下的量。同一版的索引和切片保存期限也不同；日後若用同一個 tag 重切，會出現舊索引配新切片。
- 建議：檔名改成 `town_profiles_<縣市5碼>_<TAG>.json`（已用現行規則試過，會命中 immutable）。不必改 worker。
- 重現：out/tests/r1Repro.test.ts 的 F1，紅。

**M2　換到沒載過的縣市時，地圖會先畫一次、切片到了再換一次，鏡頭可能飛兩次**
- 位置：src/territory/TownProfile.tsx 的 `TownProfileMap`（只等索引就掛 `HexEffects` 與切換列）、`TownProfilePanel` 的 `setProfilePins`（要等切片）；src/territory/townProfileHexLayer.ts 的鏡頭 effect 依 `padKey` 重飛。
- 觸發：索引已到、切片未到。`openProfile` 已把看法重設成人口、重點清空，地圖先上人口色並起飛；切片到了才寫入重點，看法換成第一個重點，切換列變高，留白改變，再叫一次 `flyToTown`。
- 影響：base 是同一次更新內完成，看不到中間狀態。實算 368 鄉鎮有 288 個（78%）的第一個重點不是人口，會閃一次顏色與圖例。格子磚級都相同，不會重抓格子。
- 建議：`TownProfileMap` 也用 `useTownRecord(profileCode)`，切片還在 loading 時先不掛 HexEffects 與切換列；失敗時照畫人口。切片和索引是同時抓的，首次開啟幾乎不會變慢。
- 證據等級：288 是實算（out/r1-numbers.txt，未套用 attributes 清單過濾）；閃色與二次飛行是讀程式推得，repo 沒有 DOM 測試環境。請在瀏覽器用慢速網路看「臺北中山→高雄鹽埕」。

**M3　部署登記未做，而且 CI 只抓得到漏索引，抓不到漏切片**
- 位置：deploy/public-assets.lock.json。
- 實跑 `audit_asset_lock.py --offline`：exit 1，只點名 `_index.json`。切片網址是樣板字串，稽核列舉不到；只補索引的話 CI 會綠，但上線後每個鄉鎮都載入失敗。
- 建議：索引＋22 片共 23 檔全部 `add` 進 lock，先上 S3／R2 再合併與發版。另加一個不需要資料檔的測試：lock 裡同一 tag 要有索引和 22 個縣市代碼。

### 低
**L1　一個不存在的代碼會讓整個縣市被記成失敗**（townProfileModel.ts `loadTownSlice` 的 `!data?.towns?.[code]`）
索引未到時，左邊代碼不存在、右邊是同縣市的正常鄉鎮，右邊會跟著顯示載入失敗；按重試會好。目前只有手改網址 `cmpa=63000999&cmpb=63000010` 進得來。重現：F2，紅。

**L2　切片少一個鄉鎮時，面板空白且沒有提示**（TownProfile.tsx `useTownRecord` 回 ready 但 town 是 null）
契約檢查只看第一個要求的代碼。同縣市第二個鄉鎮若缺，檔案頁只剩標題；並排會寫「先在上面選好左右兩個鄉鎮」，是錯的說明。只有檔案版本混用時會發生。重現：F3，紅。
L1、L2 的小修正附在 out/fix-F2-F3.patch（疊在 B 之上）。套用後 F2、F3 與 W1 原有的切片測試全過。副作用：缺代碼時右上載入條不再顯示失敗，改由面板顯示。

**L3　版本標籤散在四處**：`TOWN_PROFILES_URL`、`townSliceUrl`、切檔腳本 `TAG`、測試路徑。換版只改一處時，CI 沒有資料檔，不會紅。建議前端用單一常數。

**L4　`_schema_ref.json` 寫在 public/ 底下**：網站不讀，但用萬用字元 `lock add` 時容易一起上線。建議輸出到別處，或在流程文件寫明排除。

**L5　文件沒跟上**：docs/features/territory-grid/handoff-place-profiles.md 的「新增鄉鎮題的流程」要加切檔步驟與檔案清單；CHANGELOG、BACKLOG TERR-15、TownProfile.tsx 檔頭註解也要更新。

## 逐項審查，沒有問題的部分
- 重試：只重抓失敗的那份；換鄉鎮或重新掛載時，失敗的切片會自動再試。
- 索引失敗但切片成功：顯示失敗，重試只抓索引，已到的切片保留。切片先到：等索引到才顯示，不會報錯。
- 不存在的代碼（索引已到）：不發請求，寫「找不到這個鄉鎮的檔案」。
- 並排：同縣市共用一次請求；不同縣市各一次，任一失敗就顯示失敗，兩邊都到才算對照。
- A→B→A：狀態依縣市分開存，晚到的回應不會蓋到別的鄉鎮。
- 快照：回傳的都是 Map 內或模組層的固定物件，不會無限重繪。
- 重算：對照與內文模型只在完整紀錄或語系變動時重算；中位數與一般範圍的快取仍以索引物件為鍵，有效。
- 記憶體：切片不釋放，上限約等於原整包加一份索引，不會無限增加。
- 載入登記：索引與切片都有登記，失敗也有記。
- 無障礙與三語：沿用既有的 status／alert 與三語字串，沒有新增未翻譯文字。換到新縣市會多一次「載入中」。
- 其他讀整包的消費者：網站程式與 server 沒有漏。scripts/qa/tp_layout_check.py 和既有測試仍讀本機原檔，可繼續用，所以原檔要留。scripts/i18n 只有註解提到。沒有找到 service worker。
- 舊頁面開著時換版：舊程式抓的 `town_profiles_20261222.json` 仍在 lock，只要不刪就沒問題；回滾也可行。
- asset-test-files.txt：不用加，讀資料的測試不在資產測試清單。
- CI Node 是 22，切檔腳本需要的 JSON.rawJSON 可用（依版本判斷，未在 Node 22 實跑；CI 也不跑這支）。

## 我自己的比對（沒用 W1 的程式）
程式 out/tests/r1Equality.test.ts，結果 out/r1-numbers.txt。base 原始碼取自 git archive，兩邊各走自己的載入流程。
- W1 沒比到的輸出：手機版面板整頁 HTML。362 鄉鎮 × 中英日，逐字相同。
- 兩地並排（逐項對照＋差最多＋選單）：每語 724 對，含隨機配對與相鄰代碼，全部相同。
- 我的邊界條件偏寬（縣市頭尾、有未涵蓋、有不排名、-0、相似不足三個），選出 362／368 個，隨機抽樣沒有再增加。
- 限制：伺服器端渲染不跑 effect，attributes 清單是空的，所以沒涵蓋地圖看法鈕與行業英日文名；桌機版沒有比 HTML。

## 跑過的檢查
| 檢查 | 結果 | 紀錄 |
|---|---|---|
| git apply | 成功 | — |
| 切檔、--check | exit 0、0，合回與原檔相同 | split.txt |
| npx tsc -b | 第一次 9 分鐘逾時（load 130–235，exit 124）；重跑 exit 0 | tsc-attempt1-timeout.txt、tsc.txt |
| npm run lint | exit 0 | lint.txt |
| vitest src/territory（2 workers、60 秒上限） | 22 檔，252 過、6 略過、0 失敗 | vitest-territory.txt |
| 沒有資料檔時的切片測試（模擬 CI） | 8 過、1 略過、exit 0 | vitest-nodata.txt |
| 資產稽核 --offline | exit 1，缺索引（預期，見 M3） | audit-offline.txt |
| R1 比對 | 全部相同；第一輪因測試缺 window 失敗，第二輪 175 秒逾時在日文前，日文另跑通過 | r1-tests.txt、r1-tests-run2-timeout.txt |
| R1 重現 F1–F3 | 三條都紅（發現成立） | r1-tests.txt |
| 套 fix-F2-F3.patch 後 | F2、F3 與相關測試 12 過，只剩 F1 紅；修正版只跑這三個測試檔，沒跑 tsc 與 lint | fix-tests.txt |

## 對照 W1 的 RESULT.md
- 它漏了：M1 快取規則、M2 地圖二次更新、M3 的 CI 盲點、L1、L2。它把「R2 的實際壓縮與快取」列為未驗，但快取規則在 repo 內就查得到。
- 它的 lock 要加 23 檔、舊檔要留、跨縣市要再等一次，我查證後同意。
- 它的 gzip 節省數字我只核對了切檔輸出的各檔大小，沒有重算情境表。

## 沒驗
- 瀏覽器：實際時間、版面位移、地圖閃色與鏡頭、焦點與讀屏。
- 線上 R2／Cloudflare 的實際標頭與壓縮、完整測試套件、build。
