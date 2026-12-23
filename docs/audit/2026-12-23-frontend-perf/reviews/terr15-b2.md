# R1 第二輪審查：TERR-15 B2（terr15-b2.patch，base 3dd4a61ec）

## 結論：可採用，但有一個合併條件
程式可以採用。M1、M2（桌機）、L1、L2、L3 都已修好，顯示仍和 base 逐字相同，沒有發現無限重抓。
**合併條件：索引＋22 片的 lock 登記，要和 m3-lock-test.patch 放在同一個 PR。** 現在一個檔都沒登記，CI 的離線資產稽核照樣通過；這樣合併發版，所有鄉鎮檔案都會載入失敗。

## 發現

### 合併條件（中）
**N1　改用樣板字串後，資產稽核連索引都看不到了**
- 位置：src/territory/townProfileModel.ts 的 `TOWN_PROFILES_URL`、`townSliceUrl`。
- 實跑 `audit_asset_lock.py --offline`：B 是 exit 1（點名索引）；B2 是 exit 0、新增 0，但 lock 裡一個新檔都沒有。
- 原因：這支稽核只列舉字面網址。這是採納我上輪 L3（單一常數）帶來的副作用，我當時沒提醒。
- 處理：用 out/m3-lock-test.patch 補上，不必改回字面網址。

### 低（不擋合併）
**N2　手機面板在切片未到時，仍先顯示人口圖例**（TownProfile.tsx，`!desktop && brief` 那段）
此時地圖已清空，圖例卻還在；切片到了才多出看法按鈕，圖例可能跟著換。M2 只修到桌機的切換列。
一行修正在 out/fix-mobile-legend.patch：等待時圖例為 0，切片到了正常出現。只用手機情境驗過，沒有另跑 tsc 與 lint。

**N3　換到沒載過的縣市時，地圖會先清空**
舊縣市的格子、遮罩、圖例會立刻移除，不會殘留；鏡頭停在原地，切片到了才畫新縣市並起飛。B 是立刻飛、但顏色可能換第二次。這是取捨，網路慢時地圖會像沒反應，請在瀏覽器用慢速網路看能不能接受。

**N4　失敗後按重試，地圖會移除再重建一次**
失敗時已照畫人口；按重試又清空，再失敗就再畫一次。會閃，但狀態正確。

**N5　上輪 L4、L5 還在**
`_schema_ref.json` 仍寫在 public/ 底下；流程文件、CHANGELOG、BACKLOG 沒有更新。

## Lead 新改的部分，逐項結果
做法：寫極簡假 DOM 跑真的 react-dom，base、B、B2 用同一套腳本，記錄圖層、上色、起飛與抓檔次數。程式 out/tests/r1Dom.test.ts，紀錄 out/b2-dom-sequence.txt。

| 情境 | B2 實際行為 | 判定 |
|---|---|---|
| 桌機換縣市，切片未到 | 移除圖層，切換列消失，沒有上色也沒有起飛 | 無殘留 |
| 切片到了 | 建圖層、上色、起飛連續完成，之後不再動 | M2 已修 |
| 回到載過的縣市 | 和 base 同一順序，不清空、不抓檔 | 正常 |
| 切片失敗 | 照畫人口並起飛，面板顯示失敗；放 600 ms 沒有再抓 | 正常 |
| 切片缺這個代碼 | 只抓 1 次，放 600 ms 不再抓；每按一次重試多抓 1 次 | 沒有無限重抓 |
| 代碼 null、代碼不存在 | 不畫、不抓、不報失敗 | 正常 |
| 手機，面板展開 | 地圖同上；圖例見 N2 | N2 |
| 手機，面板收起 | 等切片到了才畫；切片由地圖端自己抓 | 正常 |

- 補正上輪 M2：base 在資料到了之後，自己也會連續呼叫 2–3 次起飛。B2 現在是同樣的樣子，B 多出來的是「等網路之後才發生」的那一次。
- PlaceCompare 沒走這條是一致的（讀程式）：並排的看法是自己的狀態，預設人口，不受切片的重點影響，只靠索引就能畫。並排開著時 TownProfileMap 會卸載，不會互搶圖層。
- useEffect 只跟代碼變動，切片狀態改變不會觸發重抓；面板和地圖都呼叫時，第二個會被「載入中」擋掉。
- townSliceUrl：索引與切片都命中一年快取規則（F1 轉綠）。稽核工具列舉不到，見 N1。

## M3 測試草案：out/m3-lock-test.patch
- 內容：新增 src/territory/__tests__/townProfileAssetsLock.test.ts，用前端自己的網址函式產生 23 個路徑，逐一查 lock。不需要資料檔，換 tag 會自動跟著檢查。
- 實測三種狀態：未登記＝紅；登記 23 檔＝綠；拿掉高雄一片＝紅並點名該檔，同一時間稽核工具仍是綠的。
- **進場順序**：先上傳 23 檔到 S3，再把 lock 登記、本測試、B2 放進同一個 PR。單獨先合這個測試，CI 會紅。沒有做成「未登記就略過」，因為那樣又會漏掉 N1。
- 登記指令：`python3 scripts/deploy/build-public-assets-lock.py add public/geo/h3_territory/town_profiles_20261222_index.json public/geo/h3_territory/town_profiles_?????_20261222.json`（不會帶到 schema_ref）。
- 我在自己的副本試過登記，已還原。

## 跑過的檢查（工作樹 repo-b2，從 base 重新套用）
| 檢查 | 結果 | 紀錄 |
|---|---|---|
| git apply、切檔、--check | 成功，exit 0、0，合回與原檔相同 | b2-split.txt |
| npx tsc -b | 第一次被我設的 175 秒上限中斷；同指令重跑約 7 分鐘，exit 0 | b2-tsc.txt |
| npm run lint（全 src） | exit 0 | b2-lint.txt |
| vitest src/territory（2 workers、60 秒上限，同上輪） | 22 檔，254 過、6 略過、0 失敗 | b2-vitest-territory.txt |
| r1Equality | 手機面板整頁 HTML 362 鄉鎮 × 三語、並排每語 724 對，和 base 全部相同 | b2-numbers.txt |
| r1Repro F1–F3 | 三條都轉綠（與上項合計 10 過） | b2-r1-tests.txt |
| r1Dom | 6 過；第一輪我的腳本有 base 載入逾時，改成先載模組後重跑 | b2-dom.txt |
| audit_asset_lock.py --offline | exit 0，但什麼都沒登記（N1） | b2-audit-offline.txt |

## 沒驗
- 瀏覽器：N3 的觀感、實際閃爍、鏡頭動畫。假 DOM 只驗順序與次數，版面高度是模擬的。
- 線上快取標頭、S3／R2 上傳、完整測試套件、build。
- 兩個附加 patch 沒有合在一起跑完整檢查。
