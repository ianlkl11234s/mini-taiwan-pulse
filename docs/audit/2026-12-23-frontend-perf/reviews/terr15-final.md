# TERR-15 第三輪審查（final2 相對 B2，另含 hex-mount-gate）

## 結論

- **terr15-final2：可採用。** 條件不變：23 個檔的 lock 登記和 lock 測試要在同一個 PR。
- **hex-mount-gate：可單獨採用。**
- 沒找到能推翻第 (3) 項的反例：真的 mapbox-gl 3.18.1 在圖磚載入中可以安全加圖層，沒有出現半套或停不下來的輪詢。
- 有一個低度問題（L1）：村里／鄉鎮模式的界線可能疊到六角格上面。附修正 `fix-line-order.patch`，可以之後再收。
- `tsc -b` 我這輪**沒跑完**，全套測試有 3 個逾時，都發生在機器負載約 150–240 時，見「測試結果」。

## 三處改動

| 改動 | 結果 |
|---|---|
| (1) 索引網址改回字面 | `audit_asset_lock.py --offline` 結束碼 1，指名 `town_profiles_20261222_index.json`，上輪的 N1 解決。它仍列不出 22 個切片（樣板字串），所以 lock 測試還是必要。 |
| (2) 手機圖例 | 與我上輪的 `fix-mobile-legend.patch` 相同。這輪沒有重跑手機情境。 |
| (3) `ensure()` 不看 `isStyleLoaded` | 見下節。兩份 patch 的 hook 與新測試逐字相同。 |

新測試 `townProfileHexMount.test.ts`：final2、gate 各 2 過；把 `ensure()` 還原成 base 後 2 個都紅。

## 第 (3) 項怎麼驗

### 讀原始碼（mapbox-gl-unminified.js，3.18.1）

- `addSource`／`addLayer`／`setPaintProperty`／`setFilter`／`setLayoutProperty` 只檢查 `_loaded`（樣式 JSON 解析完沒），不看圖磚。`isStyleLoaded()` 會連每個 source、圖示都要載完。
- `addImage`／`hasImage` 不檢查 `_loaded`。每格重畫的 `Style.update` 也只看 `_loaded`，所以提早加的圖層會照常更新。
- `ensure()` 整段同步執行，中間樣式不會被換掉。第一個 `addSource` 過了，後面就不會因「樣式沒好」丟錯。

### 用真的 `Map.prototype` 和 `Style` 跑（`tests/r1RealStyle.test.ts`）

只替掉 WebGL、worker、網路。只看圖層狀態與例外，不看畫面。

| 情境 | base | final2 |
|---|---|---|
| S1 圖磚一直在載 | 0 層 | 立刻 5 層，順序與上色正確，無 error 事件；卸載後清乾淨 |
| S2 樣式 JSON 未到就掛 | 0 層 | 當下 0 層、不丟錯，500 ms 內補到 5 層 |
| S3 換底圖（`diff: false`） | 0 層 | 換的當下 0 層，之後補回 5 層 |
| S4a 預設 diff、sprite 不同 | 0 層 | 重建樣式並發 `style.load`，補回 5 層 |
| S4b 預設 diff、sprite 相同 | 0 層 | 圖層被 diff 移除、不發 `style.load`，**不會補回** |
| S5 同一輪拆掉再掛 | 0 層 | 5 層；暫停中的來源下一格就恢復 |
| S6a 地圖銷毀後才掛 | 丟 TypeError | 丟同一個 TypeError（既有） |
| S6b 輪詢中地圖被銷毀 | 不丟錯 | 不丟錯，也不會又長出空樣式；卸載才停輪詢 |

base 欄的 0 層是因為這個環境的圖磚永遠載不完。

S4b 要兩個底圖的 sprite 相同才會發生。程式裡切換 Pure Black 與 Dark（同一網址）走的是 `diff: false`，不會踩到。其他底圖的 sprite 是否都不同，要連網才能看，**沒驗**。

### 掛圖層的時機（`tests/r1Mount.test.ts`，假地圖＋真 react-dom）

- `isStyleLoaded` 固定 false：base、B2 整段都沒掛上；final2 三個縣市都在檔案到後掛上，第一次跑是 56–95 ms，第二次是 99–936 ms（只留第二次的紀錄 `r3-mount-events.log`）。
- 加 source 後忙 1.5 秒、每次間隔 3 秒再切換：三版都掛得上，看不出差別。
- 毫秒數是高負載下量的，只能看先後，不能當效能數字。

### 兩地並排

`PlaceCompare` 的左右兩張圖都用這支 hook，所以都會提早掛。右圖換底圖一律 `diff: false`，等於 S3。右圖卸載時地圖延後到 microtask 才銷毀，hook 會先清完。這段是讀程式推論，**沒有實跑雙地圖**。

## L1（低）：界線疊到六角格上面

- **何時發生**：面板在「鄉鎮」或「村里」模式，地圖還忙的時候開鄉鎮檔案。格子 hook 仍等 `isStyleLoaded`，比六角格晚掛，界線就插到六角格與外框上面，直到換模式或重開。預設的格子模式不受影響，因為整組會藏起來。
- **重現**：S7。base 由下往上是「界線、遮罩、六角格」，final2 是「遮罩、六角格、外框、界線」。
- **不是全新狀態**：base 換底圖後也會變成這個順序（S8）。final2 只是讓它在慢速網路更容易出現。
- **修正**：`fix-line-order.patch`，只改 `useTerritoryGridLayer.ts`，有遮罩時插在遮罩底下。套用後 S7、S8 順序都正確。這份修正的 lint 過了，`tsc -b` 沒跑完。

## 測試結果

| 項目 | 結果 |
|---|---|
| 套用 | 兩份 patch 都能從乾淨 base 套上 |
| 新測試 | final2 2 過、gate 2 過、還原修正後 2 紅 |
| `vitest src/territory`（final2） | 253 過、6 略過、**3 個逾時** |
| lint | 只跑改動的檔案（含 `fix-line-order.patch`）：0 錯誤，2 個警告是檔案被忽略規則略過 |
| `tsc -b` | **沒跑完**：220 秒上限到了被我停掉，當時沒有輸出錯誤 |

3 個逾時的測試都自訂 30 秒上限，沒有改上限來過關：

- `townProfileBatch7`（白天÷夜間）：重跑通過。
- `placeCompare`（全部 368 鄉鎮）：單獨重跑仍逾時，跑了 120 秒。
- `townProfileBatch2`（英日文新區塊）：和另外兩個一起重跑仍逾時，跑了 61 秒；單獨重跑沒跑完。

後兩個報的是逾時，不是斷言失敗。它們是同步測試，vitest 要等本體跑完才判逾時，斷言失敗會直接報 AssertionError（`run.zBhXlcZQ.js` 3333 行起）。所以判斷是太慢，不是結果錯。要當成綠燈，請在量測窗口後低負載時再跑一次。

Lead 的 `logs/vitest-final2.txt`（01:38）是 288 過、6 略過。那次比我多 1 個檔、32 個測試，我沒查出差在哪。

## 沒驗

- 瀏覽器畫面、真實網路下的上色時間。
- 各底圖 sprite 是否不同（S4b）。
- 雙地圖實跑、手機情境重跑。
- gate 只跑了新測試，沒跑 `src/territory` 全套。

## 更正前兩輪

第二輪的假地圖把 `isStyleLoaded` 固定為 true，所以沒看到 B2 上色變慢。這次兩種情況都跑了。
