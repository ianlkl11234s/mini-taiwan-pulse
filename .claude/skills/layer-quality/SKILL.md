---
name: layer-quality
description: 圖層品質與資料血緣管理：查一層的資料從哪來、誰產生、能不能商用、改了會影響誰；對全部或本次動到的圖層做逐層健檢（登記、血緣、商用標記、來源顯示、圖例、資訊卡、控制項、文案、靜態檔、實際畫面）並補完。觸發：「這層資料哪來的」「能不能商用」「改這份資料會影響什麼」「圖層健檢」「圖層品質」「資料血緣」「孤立資料」「新圖層上線前後檢查來源與授權」。不做：新圖層接線與 UX 決策（layer-onboarding）、每週整體巡檢（weekly-audit）、資料更新發布（data-update-release）。
---

# 圖層品質與資料血緣

**正本只有一份**：來源、授權、可否商用、產生程式、上游、給哪些圖層用，都在 pulse-data `registry/<id>.yaml`（欄位說明見該目錄 README「資料血緣與可否商用」）。這裡的工具只讀它；要改就改登記簿，不另建清冊。

## 查一層

```bash
npm run lineage -- <圖層 key｜資料 id｜倉庫表>   # 上游、程式、授權、可否商用、改了會影響哪些圖層
```

改一份資料之前先查，列出的下游圖層都要驗。

## 新圖層或改圖層

1. 在 pulse-data 建或改登記條目，填到 `npm run lineage -- --changed` 通過。它也會在 `npm run verify` 與 `npm run pulse -- finish` 自動跑；pulse-data CI 擋全部條目。
2. 來源：可自動偵測的網址放 `source.urls`；只供追溯的放 `source.page`；自己收集、人工整理或模型推算的寫 `source.collection`（怎麼收集、誰、何時）；由其他登記資料算出來的寫 `processing.derived_from`。
3. 商用標記 `source.commercial_use`：只依授權原文判定。**來源沒寫就不加，不推測**；標記只供查詢，**不可當成隱藏、下架或擋更新的理由**（站主 2026-12-22）。
4. 前端跟上：`npm run gen:layer-commercial-use`（「說明・來源」卡的「可否商用」列）；來源表 `layerSourceInfo.data.ts` 或國家包 `sourceInfo.ts` 寫機關與授權，不出現內部代碼。

## 健檢全部圖層

```bash
npx vite-node scripts/audit/layers/dump-layer-facts.ts <暫存>/facts.json          # 約 1 分鐘
python3 scripts/audit/layers/build_layer_audit.py --facts <暫存>/facts.json --pulse-data <pulse-data> --out docs/audit/<日期>-layer-ux
node scripts/audit/layers/browser-check.mjs --facts <暫存>/facts.json --out docs/audit/<日期>-layer-ux --shots <截圖目錄> --layers a,b,c
```

產出 `layers.csv`（一層一列）、`issues.csv`（不通過的）、`summary.json`、`browser.csv`（實際開過的）。瀏覽器抽完再跑一次第二行，畫面結果會併進總表。

- 四種結果：通過、不通過、不適用（附理由）、未測。看不出來就是未測。
- 瀏覽器「通過」只代表有圖形；要看過截圖才可以說已目視。
- 抽驗挑層：每國至少 1 層，加上本次改到的、即時的、上次不通過的。

修的順序：錯誤或誤導的內容 → 打不開或沒反應 → 內部字樣外露 → 缺來源授權 → 樣式。要動資料、資料庫、R2 的只列清單；明顯改外觀的附前後圖等站主決定。

## 踩過的坑

- **開關清單不可寫兩份**：資源回收廠單獨打開是空的，因為 App 另外手寫了一份「哪些開關要建圖層」而漏列。條件要從圖層模組匯出的清單算。
- **「非商用」要看是誰說的**：授權欄寫「本地非商用研究使用」是我們的用途，不是來源條款，不能標成不可商用。
- **衍生資料繼承限制**：用到不可商用的上游（例如 Global Building Atlas 建物高度），成品要標 `mixed` 或寫明為什麼不受影響；`lineage.py check` 會抓。
- **關掉某個顯示選項時，圖例要一起換**：等深線關掉分帶填色後，圖例要改列線色。
- **「載入失敗」先看是不是整站訊息**，再歸到單一圖層；本機很忙時逾時也會出現。

規則漏抓時：先在 `pulse-data/tests/test_lineage.py` 或本 repo 測試補一個會失敗的例子，再改規則。
