# 2026（115 年）A1／A2 交通事故（tw-accidents-2026）

> **Slug**：`tw-accidents-2026`（analytics `docs/topic-research/tw_accidents_2026/`）
> **狀態**：dev（分支 `feat/tw-accidents-2026`，PR 到 develop，未合併）
> **上線日期**：待 deploy-assets 上傳與發版

## 一句話說明

新增 `trafficAccidents2026`（執法治安 › 交通事故），與 `trafficAccidents2025` 同樣式、同篩選；同時把 2025 層改用 177136 全年檔重做（新檔名，舊物件不覆寫）。

## 圖層

| Key | 檔案 | 點數 | 來源 |
|---|---|---|---|
| `trafficAccidents2026` | `public/geo/traffic_accidents_2026_v1.pmtiles`（22.5 MB，gitignored，走 S3 deploy-assets） | 320,091（A1 1,293、A2 318,798） | 警政署 57023（A1 JSON）＋57024（A2 月檔 ZIP） |
| `trafficAccidents2025` | `public/geo/traffic_accidents_2025_v2.pmtiles`（24.9 MB） | 403,046（A1 1,600、A2 401,446） | 警政署 177136（114 年傷亡道路交通事故資料） |

產生：analytics `pipelines/transportation/npa_accident_incidents/01_build_incidents.py --year 2026|2025` → 本 repo `scripts/preprocess/build-g36-safety-public.py accidents2026|accidents2025`。

## 口徑與限制（照實，不補不截）

- **2026 資料期間**：A1 2026-01-01～11-23；A2 2026-01-01～11-02。A2 來源月檔 11 月只有 11/01–11/02（14 個警察機關）；10 月只有 26 個警察機關、26,125 件，比其他月（27–28 個機關、約 3 萬件以上）少約 2 成。來源檔標示資料提供日期 115 年 11 月 16 日（A2）／11 月 30 日（A1）。
- 來源是滾動檔：明年同一個 nid 會被覆蓋成 116 年，所以原始檔已存 analytics `data/raw/transportation/tw/npa_accident_2026/`（S3 `analytics-raw/` 封存待站主同意上傳）。重做時 PMTiles 用 `_v2`、`_v3` 新檔名，不覆寫。
- **2025 重做原因**：舊版（12197 月檔）只到 2025-11-17，且 10 月只有 26,025 件（全年檔 34,442）。新版是同一個警政署的 177136 全年檔，12 個月完整。1–9 月件數與舊版差在 ±1% 內（來源檔版本不同）。
- 一事故一點（當事者列依「月份＋日期＋時間＋經緯度」合併）；A3（僅財損）沒有座標，未納入；不輸出當事者性別、年齡。
- 座標：緯度上限放寬到 26.5 以保留連江縣（舊 pipeline 上限 26.0 會誤砍馬祖）；台灣外框外的點剔除（2026 共 12 筆、2025 共 4 筆，多為新北局的占位／錯誤座標，不補座標）。
- 整數座標（如 121,23）2026 有 101 列、2025 有 299 列保留，可能是占位值。

## 待辦（上傳後）

- deploy-assets 上傳兩個新 PMTiles、`site-sync`；pulse-data 兩個 dataset 的 warehouse 發包（`publish-package`，R2 寫入須站主同意）後補 registry `warehouse:` 區塊，layer-status.csv 的 `missing` 改回 `warehouse`。
- pulse-data `registry/traffic_accident.yaml` 的語意（321,536 列、到 2025-11-17）已不再對應任何圖層，待倉庫改接新表後撤舊表。
