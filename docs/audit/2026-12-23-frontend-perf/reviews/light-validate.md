# R2 第二輪審查：light-validate.patch（基準 3dd4a61ec，mapbox-gl 3.18.1）

## 結論：可採用
找不到會改變結果的反例。壞規格與全登記簿的結果都和原版逐字相同，第一輪的 F1、F2 都解決了，新測試守得住核心改動。
有一處註解建議改（L1），不擋採用。

| 編號 | 等級 | 內容 |
|---|---|---|
| L1 | 低，建議改註解 | 註解寫「期間不可呼叫 `map.getStyle()`」，但批次期間確實會同步觸發 `styledata` 4 次，監聽者這時讀到的圖層數是 0（原版是 868）。現有監聽者都不受影響，見第 3 節 |
| L2 | 極低，可不改 | 結束時用 `delete`，如果有人事先把 `serialize` 包在 style 實例上，會一起被拿掉（實測）。全 src 沒有人這樣做 |

## 1. 壞規格矩陣（實測，`light-matrix.log`）
直接呼叫正式的 `addAllOverlays`，和基準版的同一支函式比。我沒有自己覆寫 serialize。
- 原本 17 種，加上 6 種會讀到樣式其他欄位的（text-field 要 glyphs、id 重複、line-gradient、斜線圖、空 filter、PMTiles 放 raster），再乘上有無 glyphs、顯示／隱藏，共 92 組：**不同 0 組**。
- 比對項目：圖層順序、最終樣式、錯誤內容、完整事件序列、`_update` 次數、待更新圖層、是否丟例外、是否還原。
- 限制：「PMTiles 放 raster」那組，source 型別沒註冊，兩版都在建 source 時就丟例外。所以它只證明丟例外後有還原，沒測到該條驗證規則。

## 2. 全登記簿（實測，`light-full.log`）
582 source／1,210 layer，含全部國家包，用真的 Map 原型＋真的 Style（假 worker、無 WebGL）：

| 情境 | 錯誤事件（原版／新版） | 不同的項目 |
|---|---|---|
| 深色、真實預設參數、1/7 可見 | 0／0 | 無 |
| 淺色、空參數、全部可見 | 0／0 | 無 |

比對了樣式、順序、合併順序、待更新圖層與 source、錯誤、678 筆事件的完整序列、`_update` 次數、送往 worker 的訊息摘要。
耗時只供參考（負載 100 以上、各 1 次）：原版 24–30 秒，新版約 5.5 秒。

## 3. 找反例
**期間誰會讀到輕量版**
- 讀碼：mapbox-gl 內會呼叫根樣式 `serialize()` 的只有 `_validate`、`getStyle`、`setState`（換樣式比對）、匯入樣式的序列化與地形驗證。批次期間會走到的是 `_validate`，以及監聽者呼叫的 `getStyle`。
- 讀碼：`applyPmtilesAttribution` 只掛監聽，`setOverlayVisible(false)` 不走 `updateOverlayTheme`，setStyle 不會在迴圈中發生。
- 實測：`ensureHatchImages` 的 `map.addImage` 會同步發 `styledata`，共 4 次。這是唯一找到的入口。
- 逐一讀過會被同步叫到的監聽者：

| 監聽者 | 結果 |
|---|---|
| `useCountyMigrationFlowsLayer` | 唯一直接讀 `getStyle().layers` 的。換底圖當下它自己的圖層還沒重建，會直接返回；之後它的 style.load 處理會再排一次順序 |
| `useHistoricalFlightTrailsLayer` | 只用 `getStyle()` 判斷有沒有樣式，輕量版也成立 |
| `usePollutionLayers` | 會同步 `setFilter`，驗證走輕量版；filter 驗證不讀其他圖層 |
| `useGlobeOverview`、`useLayerVisibilityHint`、`AttributionBar` | 都延後執行，跑的時候已還原 |
| `dynamicSourceFeed`、`flatMovingController`、`useFreewayCmsReplayLayer` | 不讀整份樣式 |
| 珊瑚兩支（`sourcedataloading`／`error`） | 只判斷有沒有樣式 |

- 其餘 `error` 監聽者沒有逐支讀完。上述結論限於現有程式：之後若有人在 `styledata` 裡同步讀 `getStyle().layers`，會拿到空陣列而且沒有任何錯誤。建議註解改成：「期間 `getStyle().layers` 是空的；`addImage` 會同步觸發 `styledata`，監聽者不可在當下讀圖層清單」。

**其他問題**
- stylesheet 中途被改：light 是淺拷貝，中途換掉 glyphs／sprite 等頂層欄位不會反映。讀碼沒找到批次期間會改的程式；`setTransition` 在批次之前。
- 驗證器會不會改到 stylesheet：不會。實測把 stylesheet 深層凍結後跑完全登記簿，沒有丟例外，內容不變。
- 重入與兩張地圖：安全（實測）。甲圖跑到一半同步跑乙圖、再重入甲圖，順序正確、0 錯誤、兩張都還原。重入後外層剩下的部分會退回完整序列化，只是變慢，結果正確。
- 匯入式樣式：正確（實測）。用仿 Standard 的樣式（底圖在 import、根樣式沒有 glyphs、底圖內有同名 source），120 筆登記的結果和原版全同。真的 Standard 沒驗，主站選單也沒有它。
- 讀 source：`getOwnSource` 只看根樣式自己的 source，和完整序列化的範圍相同。
- 正式版 bundle：`dist/mapbox-gl.js` 保留 `getOwnSource`、`_validate`、`serialize`、`stylesheet` 名稱，沒有被改名（讀碼）。
- MapLibre：沒有 `getOwnSource`，會直接執行原流程，`/embed` 不受影響（讀碼）。
- 唯一的理論差異：用 `ref` 引用其他圖層的規格會驗不過。我們送出的圖層沒有 `ref` 欄位。

## 4. 新測試守不守得住（實測，`light-mutation.log`）
7 種改壞**全部變紅**：沒包輕量驗證（還原核心改動）、丟例外不還原、完全不還原、sources 給空物件、不帶 glyphs 等頂層欄位、拿掉引擎檢查、來源不存在也當存在。
相關 6 個測試檔 734 過；`eslint --no-inline-config` 對 overlayManager 0 錯。

## 沒驗的
瀏覽器畫面、真 worker、真底圖、正式效能、tsc、全套測試。

## 更正：我寫到了共用快取
- 第一輪報告說「之後改用自己的設定檔」，那是錯的：該設定沒擋住 vitest 的模組快取。第一輪與本輪前半（03:40–03:44）都寫進了 `src/pulse/node_modules/.vitest-cache`，本輪約 1,068 個檔，違反了「不要再碰」的指示。
- 03:45 起改用 `fsModuleCache: false`。修正後，矩陣執行前後共用快取的檔名、大小、時間雜湊相同；全登記簿執行前後檔數都是 5,682。第 1、2 節的數字是修正後重跑的。
- 快取檔沒刪，因為無法排除混有其他人的檔案。是否清掉由 Lead 決定。

---

# 第三輪：還原方式由 delete 改為指回原方法（補丁 SHA-1 503624e6）

## 結論：可採用，改法正確
結果仍和原版逐字相同，留下的自身屬性沒有找到副作用，V8 的說法獨立重現。第二輪我只把 `delete` 列為極低的 L2，漏了效能這一面；L2 已由這次修改解決，L1 的註解也已改好。

## 1. 重跑（實測，乾淨 base 3dd4a61ec 套最終補丁）
- 矩陣 92 組，不同 0 組（`light3-matrix.log`）。「有沒有還原」的判斷改成「等於原型上的方法」。
- 全登記簿深色、淺色，加上仿 Standard 的匯入樣式：樣式、順序、678 筆事件的序列等全部相同，錯誤事件 0／0（`light3-full.log`）。
- 新測試檔 5 過，overlayManager lint 0 錯。改壞 3 種都變紅：改回 delete、丟例外不還原、拿掉核心改動（`light3-mutation.log`）。

## 2. 留下自身屬性 `serialize` 的副作用
- 讀碼：mapbox-gl 沒有列舉、展開或複製 Style 物件，沒有把 Style 登記給 worker 傳輸，也沒有別處覆寫或比較 Style 的 `serialize`。hasOwnProperty 都用在樣式 JSON、圖層或 source 上。我們的 src 也沒有列舉 `map.style`。
- 讀碼：匯入式樣式的每個 fragment 是各自的 Style 物件，不會帶到這個屬性。
- 實測：留下屬性後，再加圖層、用 `setState` 比對換樣式、`getStyle` 都正常。整份重載會建新的 Style，新物件沒有這個屬性。
- 實測（真的 Style）：兩層巢狀時，內層丟例外會回到外層的輕量版；例外穿過兩層後，最後等於原型方法。
- 比 delete 好的地方：重入後外層仍是輕量版，不再退回完整序列化；事先包在實例上的 `serialize` 也會保留。

## 3. V8 模式（實測，`light-v8.log`，Node 26.12.1／V8 14.6）
自己寫的腳本，用真的 Style 物件，dev 版與正式版 bundle 結果相同：

| 做法 | `%HasFastProperties` |
|---|---|
| 不動（對照） | true → true |
| 覆寫後立刻 delete | true → **false** |
| 覆寫、加圖層、delete（舊補丁） | true → **false** |
| 覆寫、加圖層、指回原方法（新補丁） | true → true |
| 新補丁，中途丟例外 | true → true |

讀寫粗測（讀 2 個、寫 1 個屬性，取 25 輪最快）：慢速模式約 32–37 ns，快速模式約 2.4 ns。這是只讀寫屬性的極端情況，不代表畫面會慢同樣倍數。

## 沒驗的
Chrome 內的 V8 模式、對實際影格時間的影響、瀏覽器畫面、tsc、全套測試。

## 共用快取
- 本輪執行期間共用快取有新增檔案，但新檔內沒有任何一個提到我本輪的目錄（`repo-light3`），提到的都是 `src/pulse`。我單獨再跑一次測試，檔數維持 9,441。
- 前兩輪留下的檔可以用內容辨認：快取內有 246 個檔提到 `R2-review`。這是下限，不是全部。沒有刪。
