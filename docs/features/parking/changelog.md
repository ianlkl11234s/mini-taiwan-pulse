# Changelog — 停車 parking

> 逐 PR 變更紀錄。最新在上。

---

## 2027-01-02 — 台北路邊說明改成現況（pulse-board #419）

- 台北路邊早已有即時空位，資訊卡與圖例卻還寫「僅提供容量」。缺值改說「來源在這個時間沒有提供空位資料」，三市共用；圖例說明台北的深淺是車格數。
- 缺值規律與未查明的部分見 [`handoff.md`](./handoff.md)「已知不對稱」。

---

## 2027-01-02 — 來源填充值與錯誤值（pulse-board #415）

- `normalizeParkingCounts`：總車位 0→未提供、剩餘 -1→無即時資料、其他負數→來源異常、剩餘大於總車位→不算空位率。live 與回放的載入函式都先過這一步。
- 名稱由來源註明「(非停車場)」的充電站不畫（當日 5 筆，都在臺中）。
- 空位率空值原本因 `to-number(null)=0` 畫成滿位紅，改成中性灰。
- 限制：回放只有空位率等級，沒有剩餘數；來源超過 100% 的場在上游已夾成最高級，回放時分辨不出來。

---

## 2026-07-11 — 停車 timeline 回放（PK5/PK6，接 v1 後）

- 用戶驗收要求補「timeline 回放」（v1 刻意砍的功能）。
- **上游 migration 288**：`realtime.parking_availability_daily`（per entity 96 字元 15min 槽，空位率 `'0'-'9'` 分級 + `'-'` 無資料）+ refresh（segments+lots）+ cron `:05/:20/:35/:50` + cleanup 03:20 + `get_parking_segments_day` / `get_parking_lots_day` / `get_parking_dates`（DEFINER join ref 座標）。apply + backfill 4 天。
- **前端**（surgical 3 檔）：`parkingLoader` 加 day RPC + 96 解碼；`useParkingLayer` 雙模式（Live 走 `_current` / Replay 走 `_day` timeline，clamp lastPopulatedSlot 深夜不全灰）；`App` 1 行。色軸/圖例/popup/opacity 皆不變。
- 驗收 tsc 0 / test 190 / browser 親驗（`window.__map` 直查：商校街停車場 00:00 rate=0.889 綠→中午 slot48 rate=0 紅，與 raw RPC 字元吻合；花蓮某場深夜空綠）。

---

## 2026-07-10 — Batch 3 hybrid v1（branch `feat/parking`，stack 於 road-congestion，未 PR / 未 push）

- 新增 `parkingOnstreet`（路邊）+ `parkingOffstreet`（場外）兩層（交通 §停車 Parking）。
- **關鍵前置**：即時可用性表**無座標** → 新建靜態座標 collector（data-collectors `parking_ref.py`）灌 `spatial.parking_segments_ref` / `parking_lots_ref`（migration 286）；前端走 **SECURITY DEFINER** join RPC（287：`get_parking_segments_current` / `get_parking_lots_current`）。
- **hybrid v1 範疇**（PK1 驗證覆蓋率後用戶拍板）：
  - 路邊：**台北 2347 POLYGON 沿街填色**（availability_rate=null 因即時 available 全 -1 → **中性色僅顯容量**）+ 新北 553/台中 184 點（空位率染色）
  - 場外：高覆蓋城市 2083 點（city 2011 / tourism 57 / freeway 15，空位率綠→紅 + 大小隨 total_spaces）
  - **phase-2 缺口**：台北場外(10%)/基隆場外(0%)/新北台中路邊(半覆蓋、無幾何)
- 統一「服務可得性」色軸（綠=空位多/紅=滿，比照 youbike 有車率）。availability_rate guard 台北 -1。當下快照（v1 不做 timeline 回放）。
- **驗收**：tsc 0 / test 190 / browser 主 agent 親驗（雙北+全台空位率點染色截圖 + 台北 polygon 中性 fiber 實證：onstreet 3084=Polygon 2347+Point 737）。
- Breaking：無（純新增）。需 migration 286/287 + collector 灌參考表。

### 待辦
- phase-2 覆蓋補洞（新北/台中/台北/基隆各府自家停車開放資料補座標）
- timeline 回放（H3 快照 pre-aggregate，比照 youbike）
- collector 月更排程（現 `parking_ref` enabled=false 手動；要排程移 zeabur）
- car_park_type 目前存 source_category（非 TDX raw enum，缺 codebook）
