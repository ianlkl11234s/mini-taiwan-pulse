# Data Scope

**最後更新**：2026-09-10（新增 Statistics R2 production runtime contract；既有資料範圍保留於對應章節）

盤點專案持有的資料範圍：Supabase DB、前端靜態 GeoJSON、S3 deploy-assets。

> ⚠️ 2026-10-16 閱讀須知：
> - 本檔的 `realtime.*` 一律讀作 `live.*`（舊 `realtime` schema 已於 2026-08-17 併入 `live`，ADR-0010／migration 312）。只改了標題與現況描述，表格內的歷史表名保留原文。
> - 各段的筆數、時間深度多是寫段當時的快照，**不是現況**；現況以 DB 實查（帶 LIMIT）或分析倉庫為準。
> - 「動態 Collector 基礎設施」一段的 7 個 collector 是 2026-04 的清單，現役 collector 以 `data-collectors/collectors/registry.py` 的 `COLLECTOR_REGISTRY` 為準。
更新時機：新 collector 上線 / 新 seed 跑完 / 新前端圖層接入後。

## 水資源 — 時序（Supabase live schema，原 realtime）

| 表 | 粒度 | 筆數 / 覆蓋 | 時間深度 |
|---|---|---|---|
| `realtime.reservoir_status` | 每小時 | 40 座水庫（37 有即時） | 2026-04-17+（~5 天）|
| `realtime.reservoir_daily_ops` | 每日 09:30 | 40 座 | 2026-04-18+（~4 天）|
| `realtime.rain_gauge_readings` | 10 分鐘 | 1,310 站 | 2026-04-19+（~3 天，525k 筆）|
| `realtime.river_water_level` | 10 分鐘 | 373 站 | **2025-12-14+（~4 個月！）** |
| `realtime.groundwater_level_readings` | 每小時 | 786 站 | 2026-04-20+（~2 天）|
| `realtime.iot_wra_measurements` | 10 min（每 60min collector 取 6 筆）| **2,800 站 / 7 類型** | 2021-04+（5 年；7 天 retention by migration 062）|
| `realtime.iot_wra_latest` (063 預聚合) | refresh 10 min | ~4k rows = 站 × 測項 | 跟 measurement 同步 |
| `realtime.iot_wra_daily` (063 預聚合) | refresh 20 min today+yesterday | ~4k rows × 7 天，timeline 字串編碼 | 7 天保留 |

> 最長歷史是河川水位（~4 個月）+ iot_wra（5 年但只保 7 天）。其他 collectors 今年 4 月才開跑。
> **iot_wra collector 已停 groundwater 子端點**（2026-04-26，跟 old 95% 重複；iot_wra.py L42 已 comment）。

## 水資源 — 靜態（Supabase public + reference）

| 表 | 筆數 | 幾何 | 前端用 |
|---|---|---|---|
| `public.water_reservoirs` | 40 | lat/lng | ✅ water_reservoirs.geojson |
| `public.reservoir_storage` | 129 | MultiPolygon | ✅ water_reservoirs.geojson（蓄水範圍） |
| `public.dam_weirs_wra` | 98 | Point | ✅ water_dams.geojson |
| `public.water_facilities` | 待盤點 | Point | ✅ water_facilities.geojson |
| `public.water_monitoring_stations` | 待盤點 | Point | ✅ water_monitor_stations.geojson |
| `public.irrigation_canals` | 宜蘭完整+OSM | LineString | ✅ water_canals.geojson |
| `public.river_lines` | 2,015 | LineString（含 2,445km outlier）| ✅ water_rivers.geojson |
| `public.river_polygons` | 待盤點 | MultiPolygon | ✅ water_river_polygons.geojson |
| `public.river_basins` | 116 | MultiPolygon | ✅ water_basins.geojson |
| `public.flood_hazard_zones` | **17,303** | MultiPolygon | ⚠ 前端只用單情境 650mm（BL-4 待升級多情境） |
| `public.river_levees` | **4,223** | MultiLineString | ❌ **DB 有前端無**（BL-1）|
| `public.water_protection_zones` | **107** | MultiPolygon | ❌ **DB 有前端無**（BL-2）|
| `public.groundwater_zones` | **21** | MultiPolygon | ❌ **DB 有前端無**（BL-3）|
| `public.water_resource_zones` | 4 | MultiPolygon | ❌ 邊際效益低（僅 4 分區）|
| `public.water_structures` | OSM 稀疏 | Geometry | ❌ 資料不夠好 |
| `public.river_stations` | **0** | — | ❌ **空表**（警戒水位 seed 缺）|
| `reference.reservoir_geometry` | 98（49 有 compare_id，15 有淤積）| Point+淤積欄位 | RPC 驅動 |
| `reference.reservoir_watershed` | 80（53 有 compare_id） | MultiPolygon | RPC 驅動 |

## 水資源 — RPC（public schema，前端入口）

| RPC | Migration | 用途 | 效能 |
|---|---|---|---|
| `get_reservoir_status_latest()` | 047 | 全庫最新水位/蓄水率 | |
| `get_reservoir_status_day(date)` | 047/056 | 當日每小時時序 | |
| `get_reservoir_timeseries(id, from, to)` | 047/056 | 單庫歷史 | |
| `get_reservoir_context(compare_id)` | 052 | 一站式 JSON：水庫+狀態+集水區+河網 | ~219ms |
| `get_reservoir_watershed_rivers(compare_id)` | 053 | 集水區內完整河網（ST_Intersection） | 1.5~2s |
| `get_rain_gauge_latest()` | 054 | 雨量站最新 | 160ms |
| `get_rain_gauge_timeseries(id, from, to)` | 054 | 雨量站歷史 | |
| `get_rain_gauge_day(date)` | 057 | 當日每小時 | 398ms / 19k 筆 |
| `get_river_water_level_latest()` | 055 | 河川水位最新 | 64ms |
| `get_river_water_level_timeseries(id, from, to)` | 055 | 河川水位歷史 | |
| `get_river_water_level_day(date)` | 057 / **060b** | 當日每站每小時 1 筆（降頻避 20K cap）| ~200ms / **~8k 筆** |
| `get_groundwater_latest()` | 058 / **060** | 地下水井最新 + delta_24h | ~500ms / ~762 筆 |
| `get_groundwater_day(date)` | 058 / **060** | 當日每站每小時 1 筆（降頻避 20K cap）| ~300ms / **~16.5k 筆** |
| `get_groundwater_timeseries(id, from, to)` | 058 | 單井歷史區間（panel 預留）| |
| `get_iot_wra_latest(station_type)` | 061 / **063** | iot_wra 每站每測項最新 + delta_since_day_start | ~50ms / 直讀 latest 表 |
| `get_iot_wra_day(date, station_type)` | **063** | iot_wra 當日 timeline（字串編碼，每小時 1 timepoint）| ~100ms / ~4k rows |
| `get_iot_wra_timeseries(uuid, from, to)` | 061 | iot_wra 單站歷史區間 | |
| `reservoir_situation_v` (view) | 022/056 | 蓄水率 + alert_level（分母用 current_capacity） | |

> **PostgREST db-max-rows=20000 cap** — 2026-04-25 兩次踩到（groundwater 78K、river 44K 原始）。
> 新 RPC 預估 rows > 15K 一律套 DISTINCT ON hourly 降頻（PRINCIPLES / PB-08）。

## 廢棄物 — 時序（Supabase live schema，原 realtime）

| 表 | 粒度 | 筆數 / 覆蓋 | 時間深度 |
|---|---|---|---|
| `spatial.waste_positions_realtime` | 每 2 分鐘（高雄、台南）/ 每日整批（新北凍結式）| 高雄 ~330 車/天 / 台南 ~183 車/天 / 新北 ~12 車 | 7 天 retention（migration 070）|
| `realtime.waste_trails_matched_daily` | 每 5 分鐘 collector 跑 OSRM 寫入 | 高雄 5/4-5/9 共 ~2,000 rows / ~1,100 vehicle-days / avg confidence 0.74 | 7 天 retention（migration 074 cron 04:18）|
| `realtime.waste_match_attempts` | 每 trip 嘗試後寫一筆 | ~3,280 attempts（5/4-5/9）/ 46% success / 54% fail (NoMatch / low confidence) | 7 天 retention（migration 075 cron 04:20）|

## 廢棄物 — 靜態（Supabase spatial schema）

| 表 | 筆數 | 幾何 | 用途 |
|---|---|---|---|
| `spatial.waste_collection_stops` | **77,125（5/10 更新）** | Point | 停運點（高雄 32K / 新北 27K / 宜蘭 12K / 臺北 4K / 基隆 2K）|
| `spatial.waste_collection_routes` | **2,048**（高雄 1399 / 新北 649） | LineString | 路線（北/基/宜 0% 待 OSRM 補 — BL-17）|
| `spatial.waste_facilities` | 16 / 463 待 geocode | Point | 焚化爐/掩埋場/轉運站 |
| `spatial.waste_disposal_points` | 待盤點 | Point | 大型廢棄物清除點（migration 068）|

### Schedule routes 5 城分布（dow=4 週四）

| 城 | schedule routes | route LineString 覆蓋 |
|---|---|---|
| 高雄市 | 360 | 99.6%（752/755 全城）|
| 新北市 | 579 | 100%（649 條）|
| 臺北市 | 187 | **0%**（待 OSRM 補）|
| 基隆市 | 63 | **0%**（待 OSRM 補）|
| 宜蘭縣 | 75 | **0%**（待 OSRM 補）|
| **合計 dow=4** | **1,281** | 1401 / 1283 = **109%** 過半 |

## 廢棄物 — RPC（public schema）

| RPC | Migration | 用途 | 效能 |
|---|---|---|---|
| `get_waste_current(cities)` | 069 | 每車最新 30 分內 GPS | < 1s |
| `get_waste_routes(city)` | 069 | 路線 LineString | < 1s |
| `get_waste_stops(city)` | 069 | 停運點 | < 1s |
| `get_waste_facilities()` | 069 | 焚化爐/掩埋場 | < 1s |
| `get_waste_trails(cities, since_min)` | 071 | 近 N 分鐘 trail（含去噪 + stop snapping） | 105ms |
| `get_waste_trails_day(date, cities)` | 072 | 整日 trail（timeline 字串編碼） | < 1s |
| **`get_waste_trails_matched_day(date, cities)`** | **074** | OSRM matched 整日 polyline + progress timeline | < 1s |
| **`get_waste_schedule_day(cities, dow)`** | **079** | 表定時刻表（grouped per-route，stops JSONB array）| < 2s |

> ⚠ migration 079 用 grouped JSONB 結構（per-route 一筆 row，stops JSONB array），
> 避 PostgREST 20K row cap。flat row 設計 39K rows 會被切到 20K，林口/臺北/高雄
> 整片資料丟失。詳見 PRINCIPLES「Supabase PostgREST 20K cap」+ PB-13。

## 廢棄物 — 跨 repo 部署

| 元件 | Repo / 位置 | 用途 |
|---|---|---|
| `waste_positions` collector | data-collectors/collectors/waste_positions.py | 抓政府 GPS API 寫 spatial 表 |
| `waste_match` collector | data-collectors/collectors/waste_match.py | 跑 OSRM /match 寫 realtime 表 |
| osrm-taiwan service | [github.com/ianlkl11234s/osrm-taiwan](https://github.com/ianlkl11234s/osrm-taiwan) | OSRM HTTP server (Zeabur, agent_test) |
| osrm-proxy service | [github.com/ianlkl11234s/osrm-proxy](https://github.com/ianlkl11234s/osrm-proxy) | nginx Bearer token gateway (Zeabur public) |
| 前端 layer | mini-taiwan-pulse/src/hooks/useWasteLayer.ts | replay 優先讀 matched，fallback v1 GPS trail |

## 農業（public/agriculture/，2026-05-23 上線）

PMTiles + GeoJSON，由 S3 deploy-assets 管理（**.gitignore 排除**，~215MB）。
資料源：`taipei-gis-analytics/data/processed/agriculture/`。

| 檔案 | 大小 | layer name | 來源 dataset | rows | minzoom | keep_attrs（PMTiles）|
|---|---:|---|---:|---:|---:|---|
| `ftw_fields_2025.pmtiles` | 102 MB | `fields` | FTW | 386,829 | 5-14 | `confidence_mean` |
| `soil_map_national.pmtiles` | 27 MB | `soil` | 25539 | 57,646 | 6-13 | 圖幅名稱/地區/調查區/土類/土系/土型/表土質地/坡度相 |
| `soil_fertility_grid_250m.pmtiles` | 31 MB | `soil_fertility` | 112848 | 134,998 | 8-14 | pH_H2O/OM_OMU/CEC/M3_P/M3_K |
| `crop_suitability_132.pmtiles` | 74 MB | `crop_suitability` | 7294 | 833,086 | 6-13 | crop_layer_id/crop_name_zh/crop_name_en/kind/kind_label |
| `leisure_farm_zones_2025.pmtiles` | 0.4 MB | `leisure_farm_zones` | 9809 | 109 | 6-13 | 休區名/LANAME/KeyCode/AA45/AA46 |
| `rural_regen_communities_2025.pmtiles` | 2.4 MB | `rural_regen_communities` | 176846 | 1,109 | 7-13 | 社區名/計畫名/縣市/鄉鎮/村里/分署/核定時/計畫年/NOTE |
| `agriculture_pois.geojson` | 0.3 MB | (GeoJSON 直 fetch) | 177247+245+246 | 840 | — | row_id/poi_type/poi_name/source_dataset_id/TOWNID/AA45/AA46/lon/lat |
| `agri_retail_companies.geojson` | 21 MB | (overlayRegistry geojson) | 45618 | 37,430 | 8 | business_type/公司名稱/負責人/公司地址/資本總額/公司狀態/統一編號/lon/lat |
| `produce_wholesale_companies.geojson` | 13 MB | (overlayRegistry geojson) | 蔬果批發 | 22,843 | 8 | 同上 |
| `agri_wholesale_market_companies.geojson` | 31 KB | (overlayRegistry geojson) | 批發市場 | 53 | 6 | 同上 |

### Layer key 對應（LayerVisibility）
- `agriculture` = FTW 田區（既有，不接 click，僅 confidence）
- `agriSoil` = 全台土壤分類
- `agriSoilFertility` = 土壤肥力 250m 網格（6 metric 著色切換）
- `agriLeisureFarmZones` = 休閒農業區
- `agriRuralRegen` = 農村再生社區
- `agriCropSuitability` = 132 種作物適栽
- `agriPOI` = 三合一 POI（休農場 / 田媽媽 / 特色農旅）
- `agriRetail` / `agriProduceWholesale` / `agriWholesaleMarket` = 農企業登記 3 類（2026-05-25 加，
  business_type 區分：retail / produce_wholesale / wholesale_market；共 60,326 點 / ~34MB
  eager 載入）。Supabase 目標表 `spatial.agri_business_registrations`（overwrite）。
  **走 overlayRegistry 非 agricultureLayerFactory**（大型 geojson 散點比照 fireHydrants）。
  失敗清單 `taipei-gis-analytics/data/intermediate/tgos/agri_companies/_geocode_failed.csv`（562 筆查無座標）

### 重要踩坑

- **PMTiles `keep_attrs` 漏欄位 = 前端 panel 空白**：tippecanoe 預設只保留 `-y` 指定欄位
  （所有其他屬性丟掉）。要前端 click popup 顯示什麼，
  `taipei-gis-analytics/pipelines/agriculture/_batch_download/06_export_frontend.py` 的
  `keep_attrs` 必須先有，重出後手動 `cp` 到 `public/agriculture/`
- **soil_fertility 多數 grid CEC/M3_P/M3_K = 0 不是真零**：134K 網格中許多只測 pH + OM，
  CEC/M3 系列是「未測」。前端統一視 0 為灰色「無資料」，避免誤導
- **作物適栽 132 種 zh 名 8 筆 "(unmatched)"**：aspara/bigatem/macada/marush/malabar/passion/snapbea/vegetsoy，
  dropdown 退化用 en 名兜底

## 前端靜態 GeoJSON（public/geo/）

```
water_basins.geojson           流域 polygon（已顯示）
water_rivers.geojson           河川 line（已顯示）
water_river_polygons.geojson   寬河道 polygon（已顯示）
water_canals.geojson           灌溉渠道（已顯示）
water_dams.geojson             壩體點位（已顯示，帶 compare_id）
water_reservoirs.geojson       水庫蓄水範圍 polygon（已顯示，帶 compare_id）
water_facilities.geojson       水利設施（已顯示）
water_monitor_stations.geojson 監測站（已顯示）
water_flood_<情境>.pmtiles     淹水潛勢 10 降雨情境各一支（2026-10-29 起；舊 water_flood_extreme 退役）
```

其他專案靜態 GeoJSON（非水資源）：`airports.geojson`、`port-polygons.geojson`、
`station-points-*.geojson`、`bike-stations-*.geojson`、`weather-stations.geojson`、
`submarine-cables.geojson` 等。

## 3D 視覺元件（Three.js scenes）

| Scene | 物件類型 | 資料源 | Active 事件 |
|---|---|---|---|
| `FlightScene` | 3,000+ 飛機 InstancedMesh | OpenSky 空域快照 | timeline 切日 |
| `RailScene` | 多組列車 Mesh | `reference.daily_schedules` | 時刻表 cycle |
| `BusScene` | 公車 InstancedMesh | TDX + trails matview | timeline 驅動 |
| `ReservoirScene` | 40 水位計（shell + water）+ 點選後雙排日柱 | `get_reservoir_status_day` + `get_reservoir_timeseries` | click reservoir |
| `StationPillarScene` | 車站 / 機場 / 港口光柱 | `station_pillars.json` 靜態 | 永遠亮 |

## WRA OpenData 盤點（27 筆類別）

已接入：7 筆（25776 / 32726 / 45501 / 129474 / 32727 / 41568 / 13795）
Phase 3 候選：4 筆（129475/6 敏感區、36695 枯旱、58343 洩洪）
非空間候選：36696 水權統計（補「用水」缺口）

詳見 `docs/features/water-resources/water-opendata-catalog.md`。

## S3 對應路徑

- Bucket：`migu-gis-data-collector`（ap-southeast-2）
- 前端靜態 GeoJSON 走 `deploy-assets` prefix
- 扁平檔名契約，不要改路徑
- 上傳腳本：`scripts/deploy/upload-deploy-assets.sh`

## 環境變數

| 變數 | 用途 |
|---|---|
| `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` | 前端 |
| `VITE_DATA_SOURCE=supabase` | 啟用 Supabase（否則用 Pulse API）|
| `SUPABASE_SERVICE_ROLE_KEY` | 腳本用（禁止進 bundle）|
| `SUPABASE_DB_URL` / `DATABASE_URL` | psql 直連 |
| `S3_ACCESS_KEY` / `S3_SECRET_KEY` | 非預設 AWS credentials |

## 資料新鮮度警示（2026-04 快照）

> ⚠️ 過時（2026-10-16）：以下是 2026-04 的狀態，未逐條複查；現況看 BACKLOG 與 `docs/features/water-resources/`。

- 水庫 collector 4 月才開跑 → 想做「過去一年水位變化」類分析需要補年報（WRA 32728）或等累積
- `river_stations` 空表 → 警戒水位視覺化阻塞中（W001）
- 淤積資料只有北區 15 筆 → 需 WRA 公告全台後重跑 `seed_reservoir_sediment.py`
- `water_structures` OSM 稀疏 → 缺 WRA 官方權威清單

## 農業 — 靜態（2026-06-02 +農路圖 + 國土綠網分區圖）

| 檔（public/agriculture/） | 筆數 | 幾何 | 前端層 | 備註 |
|---|---|---|---|---|
| farm_roads.geojson (33MB) | 8,678 | LineString | `farmRoads` | 農路；NAME/County/Town/Lenth；minzoom 8；單色線 |
| eco_network_zones.geojson (8.8MB) | 12 | MultiPolygon | `ecoNetworkZones` | 國土綠網 12 地理分區（北/南及恆春/東北/東/澎湖/綠島/蘭嶼/西北/西南/西/金門/馬祖）；Zone 12 色 + 圖例；Area_ha |

> 來源 `taipei-gis-analytics/data/raw/agriculture/`（WGS84，免轉）。走既有 agriculture 部署鏈：
> gitignore → upload-deploy-assets.sh AGRI_FILES → S3 `deploy-assets/agriculture/` → R2 `site/agriculture/` → Cloudflare Worker。

## 衛星 SPACE（2026-06-13 上線，PR #10）

走 `gis-platform` Supabase 同步管線。**無新 migration、無新 collector**——重用
satellite-art 既有 4 個物件：

| Supabase 物件 | 內容 | 用途 |
|---|---|---|
| `satellite_classified` view | 67k 衛星基本資料 + TLE + UCS country/category | 載入清單 + 即時 SGP4 |
| `satellite_catalog` (reference) | UCS 詳細：發射場/火箭/COSPAR/承包商/質量/壽命 | Phase B 百科卡 |
| `satellite_maneuvers` MV | 每 2h refresh，prev/curr TLE delta，分 4 型（ALT/PLANE/SHAPE/NOMINAL）| Phase A 變軌警報 |
| `satellite_tle_history` | 每顆 ~289 條歷史 TLE（Yaogan 12 自 2011 起累積）| Phase C 變軌前後對比 |

**前端篩選結果**（cache 6h on localStorage key `v3-grouped`）：
- 中國 351 顆（country=China + category in (military, earth_obs)）名稱 regex 拆 4 群：
  - Yaogan 遙感 101 · Jilin 吉林 36 · Gaofen 高分 30 · 中國其他 ~184（TJS/北斗/Shiyan/餘）
- 台灣 15 顆（country=Taiwan + 名稱保底 `FORMOSAT*` / `TRITON*` 補 UCS country=null 漏網之魚）：
  FORMOSAT 3×5 / FS-5 / FS-7×6 / **FS-8A NORAD 66666**（2025-10）/ **TRITON 58017** / IRIS-C

**TLE 更新鏈**：data-collectors 每 2h 從 Space-Track（非 CelesTrak — 後者對瀏覽器 403）。
30 天 epoch 過濾自動剔除 decay / 失追衛星。

**前端 layer key**：satellitesYaogan / satellitesJilin / satellitesGaofen /
satellitesChinaOther / satellitesTaiwan（全預設關，視效能與用戶習慣決定）。

## 新聞事件 — 時序（Supabase live schema，原 realtime，2026-06-13/14）

- `realtime.news_events`（主表，每篇新聞 1 列）
  - 欄位：source / url / url_norm UNIQUE / title / summary / category / location_name / county / admin_code / published_ts / confidence / title_simhash bigint / geom Point4326（由 BEFORE INSERT trigger 補）
  - v2 新增：gis_relevance smallint / severity smallint / is_event boolean（皆 NULLable 向後相容）
  - 索引：published_ts / url_norm unique / created_at / (published_ts, gis_relevance, severity)

- `realtime.news_events_daily`（per-day pre-aggregate，前端 RPC 讀這裡）
  - 同主表欄位 + lon / lat double precision + refreshed_at
  - 索引：(day, id) PK / (day, gis_relevance, severity)
  - refresh function：`public.refresh_news_events_daily(date)` 含 advisory lock + work_mem '64MB'
  - pg_cron job 56：`1,11,21,31,41,51 * * * *`（10min 一輪 today+yesterday 循序）

**RPC 簽名（4 個薄 RPC）**：
- `public.get_news_events_day(date)` — v1 flat list（保留向後相容）
- `public.get_news_events_day_clustered(date)` — v1 cluster 版
- `public.get_news_events_day_clustered_v2(date, min_gr int=2, require_event bool=true, min_sev int=0)`
  - 回 lon/lat/county/location_name/event_count/latest_category/latest_published_ts/**max_severity**/**max_gis_relevance**/events jsonb
- `public.get_news_event_dates()` — 日期清單 + event_count

**Collector 資料源**（data-collectors `collectors/news_events.py`）：
- 29 feeds：CNA ×3（feedburner）/ 自由 ×3 / ETtoday / Google News geo ×22 縣市
- 每 10 分鐘一輪（NEWS_EVENTS_INTERVAL=10）
- LLM：Gemini Flash-Lite，BATCH_SIZE=15
- 月成本實測 ~$3-4（穩態，cache 命中後）

**累積量**（2026-06-13 實測 24h）：
- 入庫量約 1,500-1,800/天（v2 + 10min 提速後待觀察）
- 有座標 ~55%、鄉鎮級 ~30%、縣市級 ~25%
- gis_relevance 分布（v2 抽樣 36 則）：0=14 / 1=10 / 2=8 / 3=4
- critical 級（gr=3 + sev≥2）約 4-8 則/天

---

## 能源 ENERGY（2026-06-19 加 — v1.0~v1.3.5 上線 PR #23 + #10）

### 來源
- 上游 collector：`../taipei-gis-analytics/pipelines/energy/`
- HANDOFF doc：`../taipei-gis-analytics/docs/topic-research/energy/MINI_TAIWAN_PULSE_HANDOFF.md`
- Supabase project：`utcmcikhvxnohbxchbrs`（gis-platform）
- 上線分組：sidebar `ENERGY · 能源`（4 layer）

### 22 表（全在 public + realtime + analytics 三 schema）

| 性質 | 表 | 筆數 | 已接 layer? |
|---|---|---:|---|
| **主圖 VIEW** | `public.all_power_plants_v` | **10,665** | ✅ 電廠 layer 1 |
| 台電大廠 | `public.power_plants` | 22 | 在 VIEW 內 |
| 核電廠 | `public.nuclear_plants` | 4 | 在 VIEW 內（標 retired）|
| 民營 IPP | `public.ipp_thermal_plants` | 9 | 在 VIEW 內 |
| 離島電網 | `public.island_power_grid` | 14 | 在 VIEW 內，海纜 LineString 沒接（E-D）|
| 化石燃料設施 | `public.fossil_fuel_infrastructure` | 9 | 在 VIEW 內 |
| 離岸風 polygon | `public.offshore_wind_zones` | 36 | 在 VIEW（centroid）但 polygon 沒接（E-D）|
| OSM 風機 | `public.osm_wind_turbines` | 812 | 在 VIEW 內，獨立 toggle 沒接（E-D）|
| OSM 光電 | `public.osm_solar_farms` | 734 | 在 VIEW 內，獨立 toggle 沒接（E-D）|
| OSM 綜合電廠 | `public.osm_power_plants` | 513 | 在 VIEW 內，獨立 toggle 沒接（E-D）|
| 再生案場（全國）| `public.renewable_permits` | 8,195 | 在 VIEW 內（TGOS 98.1% geocoded）|
| 再生案場（北市）| `public.renewable_permits_taipei` | 438 | 在 VIEW，分色沒接（E-D）|
| 地熱潛能 | `public.geothermal_potential` | 27 | 無座標，KPI 卡（E-F）|
| 地熱井 | `public.geothermal_wells` | 36 | 在 VIEW，3D cone 沒接（E-D）|
| **變電所** | `public.osm_substations` | **785** | ✅ layer 5 |
| 高壓電塔 | `public.osm_power_towers` | **26,589** | 沒接（E-C 用戶 priority）|
| 高壓線路 | `public.osm_power_lines` | **2,305** | 沒接（E-C 用戶 priority）|
| 配電變壓器 | `public.osm_transformers` | 102 | 沒接（OSM 稀疏，台電 506k 量大）|
| OSM 充電 | `public.osm_charging_stations` | 306 | 沒接（E-E 補社區型）|
| OSM 加油站 | `public.osm_gas_stations` | 2,212 | 沒接（E-E 主用）|
| 政府加油站 | `public.gas_stations` | 573 | 沒接（E-E 對照，不可 UNION OSM）|
| **充電站** | `public.ev_charging_stations` | **3,060** | ✅ layer 6 |
| 電桿（低壓）| ~~`public.power_poles`~~（2026-11-07 gis-platform mig 510 已刪表，冷存 S3 `supabase-export/public.power_poles/full-20261107.csv.gz`）| 2,959,326 | 站主圖層走 PMTiles，不讀 DB |
| 縣市風力統計 | `public.county_wind_stats` | 211 | 沒接（E-F KPI）|
| 縣市生質統計 | `public.county_biomass_stats` | 188 | 沒接（E-F KPI）|
| 縣市小水力 | `public.county_small_hydro_stats` | 188 | 沒接（E-F KPI）|
| 光電月發電（站時序）| `analytics.solar_daily_generation` | 3,992 | 沒接（E-F 月趨勢）|
| 落雷即時 | `live.lightning_events` | **雙源**（mig 338 加 `source`）| **已接 2 個圖層**：`lightning`（台電，橘/青）+ `lightningCwa`（氣象署，紫/綠）。⚠️ **台電源自 2026-07-10 起端點 200 但永遠回空檔**，氣象署源 2026-08-07 上線接手 |
| 落雷日聚合 | `analytics.lightning_daily_summary` | 動態 | 沒接（E-F KPI）。mig 338 加 `source` 分組 —— 兩源混算會把同一場雷雨計兩次 |
| **三本柱燈號** | `live.power_system_status` | 10,368（10min × 2026-06-05 起全量）| ✅ HUD + PowerCard + 30 天趨勢（RPC 351）|
| **區域用電** | `live.power_region_demand` | 41,444（同上，全量）| ✅ region bars（v1.1 留 hooks 給 monitor E-A）|
| **機組即時** | `live.power_generation_unit` | 2,119,163（同上，全量）| ✅ 3D beam layer 4 |

> ⚠️ 三張 power 表 2026-08-17 實測：schema 已由 `realtime.*` 搬到 `live.*`（migration 312），
> 且**全部自 2026-06-05 起全量留存、無任何 retention**（`cron.job` 中 `%power%` 查無 job）。
> migration 217 註解與本檔舊版寫的「`power_generation_unit` 7 天 retention」**從未實作**，勿再引用。
> RPC 351（30 天趨勢）直接讀 live 表、依賴此現況；日後若要加 retention，須先建 analytics 日彙總表。
| 核安站當下 | `realtime.nuclear_radiation_stations` | 51 | **已接** v2 Phase B（feat/energy-v2-A b7d6154，5 階分級含 stale）|
| 核安站歷史 | `realtime.nuclear_radiation_measurements` | 動態 | 沒接（E-B per-station sparkline）|
| 核安日聚合 | `analytics.nuclear_radiation_daily` | 動態 | 沒接（E-F）|

### 8 個 RPC（gis-platform migrations 212~219，全 merged 進 main）

| Migration | RPC | 用途 |
|---|---|---|
| 212 | `get_power_dashboard()` | 燈號 + 4 區 一次拉（HUD + region bars）|
| 213 | `get_power_plants_with_output()` | 10,665 POI 含 retired flag |
| 214 | `get_lightning_recent(min)` | 落雷時窗（**已接** v2 Phase B）|
| 215 | `get_nuclear_radiation_status()` | 51 核安站當下（**已接** v2 Phase B）|
| 216 | `get_osm_substations()` + `get_ev_charging_stations()` | 兩 slim POI |
| 217 | `get_power_plants_at(ts)` + `get_power_plant_output_24h(name)` | timeline + popup sparkline |
| 218 | `get_power_generation_at(ts)` | beam slim 14 廠 ~3 KB |
| 219 | `get_power_generation_24h()` | 24h 全部 14 廠 × ~144 ts ~45 KB。⚠️ **PowerCard 實際呼叫的不是這支**，而是 `get_ssot_facility_output_24h()`（~23 廠 = 14 台電 + 6 離岸風場 + 3 離島，**owner-gated**，匿名使用者看不到 UNIT OUTPUT）|
| **351** | `get_power_daily_trend(p_days)` | **30 天每日趨勢**：尖峰負載 / 最高供電能力 / 台電定稿備轉率。anon 可讀、10.6ms。備轉率取「隔日最後一筆的 `yday_peak_resv_rate`」——不可用同表 `fore_peak_resv_rate`（盤中預測，日內可從 36% 跳到 11%），也不可用 `MAX(yday_...)`（每日 03:00 才更新，凌晨殘留前天值）|

### 核電廠現況（2026-06）

**全國無核反應爐發電**：核一 2019-07 退役、核二 2023-03 退役、核三 2025-05 退役、核四從未商轉（2014 封存 / 2022 解體燃料外送）。213 RPC `status='retired'` + `status_note` 標示。

當下 fuel mix（2026-06-18 11:30 實測）：燃氣 12,169 / 燃煤 6,193 / 民營燃氣 5,943 / 太陽能 2,407 / 民營燃煤 2,156 / 汽電共生 1,959 / 風力 1,903 / 水力 1,083 / 儲能 742 / 燃料油 193 / 其他再生 41 MW。

### 14 廠對應「機組」（unit_prefix LIKE plant_core 規則）

大潭、台中、通霄、興達、林口、大林、南部、明潭、協和、卓蘭、和平、谷關（22 廠裡 14 個有對應機組）。其餘 8 廠（大甲溪 / 大觀 / 萬大 / 萬大 / 等水力分廠 + 外部購電聚合）沒對到 — 視覺上「廠在地、無柱」。

## 化石燃料 14 layer（2026-06-21 加 — 本 session）

走 `public.get_fossil_fuel_layers()` RPC（gis-platform migration 242），UNION 6 個 `energy.*` 表 → 14 layer 分類，總 ~5,420 features：

| Layer | Bucket | 站數 | Geometry |
|---|---|---|---|
| 加油站 中油 | `gas_station_cpc` | 2,023 | Point |
| 加油站 台塑 | `gas_station_fpcc` | 350 | Point |
| 加油站 台糖 | `gas_station_taisugar` | 86 | Point |
| 加油站 其他/私營 | `gas_station_other` | 698 | Point |
| 加油站 SSOT canonical | `gas_station_canonical` | 3,053 | Point |
| LPG 分裝/儲存場 | `lpg_subpackaging` | 107 | Point |
| LPG 加氣站/瓦斯行 | `lpg_retailers` | 1,185 | Point |
| LNG 接收站 | `lng_terminal` | 7 | Point |
| 天然氣主幹線 | `pipeline_gas` | 11 | LineString |
| 油氣管線 OSM | `pipeline_oilgas` | 10 | LineString |
| 煉油 / 化工廠 | `industrial_refinery` | 98 | Polygon + halo |
| 油氣儲槽 | `industrial_storage_tank` | 72 | Polygon + halo |
| 火力廠 polygon | `industrial_power_plant` | 26 | Polygon + halo |
| 煤炭碼頭 | `coal_terminal` | 4 | Point |

EXPLAIN ANALYZE 86ms，無需 pre-aggregate。

## 加油站 / EV 30km 路網可達 5 PMTiles（2026-06-22 加）

走本機 osmnx + multi_source_dijkstra（避開 Overpass mirror 卡），全台主要路網 motorway-tertiary（**34,396 nodes / 75,622 edges**）：

| PMTiles | Bucket | Sources（站數）| Reach |
|---|---|---|---|
| `taiwan_cpc_nearest.pmtiles` | CPC 中油 | 1,988 | 99% |
| `taiwan_fpcc_nearest.pmtiles` | 台塑 | 350（+31 雙品牌）| 98% |
| `taiwan_taisugar_nearest.pmtiles` | 台糖 | 86（+73 雙品牌 → 6.5×）| 59% |
| `taiwan_other_nearest.pmtiles` | 私營 whitelist | 292（過 374 false positive）| 97% |
| `taiwan_all_gas_nearest.pmtiles` | 全加油站 | 2,612（過 false positive）| 99% |
| `taiwan_ev_nearest.pmtiles` | EV 充電 | 3,028 | 99% |

5 個 ~5 MB（總 ~25 MB），存 `public/coverage/`。資料模型「每 OSM edge 染最近 source 的路網距離 5 級色階」（0-5/5-10/10-20/20-30/>30 km）。半年更新一次。

Pipeline：`taipei-gis-analytics/pipelines/energy/road_isochrone_taiwan_nearest/taiwan_nearest_distance.py`（2026-10-16 校正路徑；原寫 `scripts/road_isochrone/`）（osmnx + Overpass + tippecanoe）。Multi-bucket + whitelist 兩鐵則套用案例。

Bonus: `taiwan_other_nearest.pmtiles` 已備但前端尚未接第 6 個 layer（暫存）。

## 加油站品牌分布（DB 盤點）

| 分類 | 數量 | 備註 |
|---|---|---|
| 三大品牌 | 2,355 | 中油 + 台塑/Formosa + 台糖 |
| 已知私營（whitelist 命中）| 291 | 山隆/速邁樂/台亞/西歐/統一精工/Smile/7-Eleven/含「加油站」字樣 |
| 其他 41455 商業司登記（false positive）| 374 | 「XX 股份有限公司」型，多半非加油站 |
| 無名 | 33 | brand 也是 unknown |
| **雙品牌站** | **104** | 中油+台糖 72 + 中油+台塑 31 + 台塑+台糖 1 |

## 警政司法民防體系（2026-06-29~07-01 上線；`taipei-gis-analytics/data/processed/police_justice/`）

### 22 dataset 分佈

| 類 | 數 | 前端 |
|---|---|---|
| 機構 POI（含 airports 早存在） | 11 | 10 layer 上線（cctv_poi 桃園 skip — 已有 mini-cctv-tw 獨立站）|
| 事件 點/線 | 4 | 全上線 |
| Polygon / 大量 POI | 4 | civil_defense_shelters / crime_area_monthly / court_jurisdictions 3 PMTiles 上線；police_districts 自製 KNN v1 tier=3 暫緩 |
| Realtime Supabase | 3 | prison_population_daily → Monitor PrisonCard；border_airport_snapshot → Monitor AirportPaxCard + AirportPanel 24h 折線（**2026-07-26 補 KHH 端點**，TPE/TSA/RMQ/KHH 四機場全；⚠ KHH 持續收集待 VM SCP，見 BACKLOG G013）；traffic_accidents_a1 → a1AccidentRealtime 30 天滾動漣漪 |

### 前端 17 GIS layer 上線

- 警政 4：policeStation(2065 分 6 階層) / womenChildWarning(185) / speedCamera(2056 分 4 subtype + limit_kph 分大小) / speedZoneSegment(25 LineString)
- 司法矯正 4：court(35 分 6 階) / prosecutorsOffice(29 分 3 階) / correctionalFacility(51 分 5 類) / courtJurisdiction(22 MultiPolygon PMTiles)
- 治安態勢 5：crimeAreaMonthly(368 Polygon PMTiles) / theftTaoyuan(1423) / trafficAccidentYearly(1600) / accidentTaipei(22918) / a1AccidentRealtime(rpc_a1_by_bbox 30 天滾動)
- 廉政移民海巡 4：investigationBureau(29 name 末字分級) / antiCorruptionOffice(66 central/local) / immigrationOffice(25) / coastGuardStation(269 patrol/pier)
- 民防避難 1：civilDefenseShelter(62,695 PMTiles z≥7)

### 3 Supabase RPC（`gis-platform/migrations/262-264`）

- `get_airport_hourly_pax(airport, hours)` — border_airport_snapshot 按小時 in/out/transit pax
- `get_a1_accidents_by_bbox(bbox, days=30)` — realtime.traffic_accidents_a1 DISTINCT ON 每事故一筆
- `get_prison_population_window(days=30)` — 全國每日總計時序（薄 SELECT wrapper）
  - **2026-08-21 回補**：`live.prison_population_daily` 從 **1 筆 → 2,501 筆**
    （2019-04-18 ~ 2026-05-15，來源 `prisonmuseum.moj.gov.tw/jqw_pub/mjac.zip` 歷史打包檔）。
    `p_days: 365` 視窗現回 214 筆，Monitor PrisonCard 的趨勢圖才有東西可畫。
  - ⚠️ **上游已死**：`today.xml` 仍回 HTTP 200，但內容停在 `115/05/15`，
    HTTP `Last-Modified` 顯示 2026-05-16 之後沒被重寫過一個 byte。collector 每天照跑、
    只是一直 upsert 同一天。**沒有日更的替代源**（rjsd 矯正統計是月粒度且口徑不同）。
    此源 2026-02-02~03-26 曾斷 53 天後自己復活，故不判死刑。
  - ⚠️ RPC 視窗仍錨在 `now()`，上游不復活的話卡片會逐日縮水、約 2027-05 整張變空 →
    待拍板的 migration 改錨 `max(observed_date)`（見 BACKLOG `PR-1`；檔名不帶編號，apply 當天才取號）。

### 3 個 police_justice PMTiles（S3 `deploy-assets/police_justice/`）

civil_defense_shelters(3.4M) / crime_area_monthly(2.3M) / court_jurisdictions(295K)

## 警察 isochrone × overlap_count（2026-07-01 上線）

- 3 層級 × 2 mode × 2 分鐘 = 12 變體 → 3 個 combined PMTiles
- `police_iso_substation_combined.pmtiles` 11M（walk 5/10 + drive 5/10 全台 1504 站）
- `police_iso_precinct_combined.pmtiles` 3.0M（walk 15/30 + drive 15/30 全台 163 站）
- `police_iso_police_dept_combined.pmtiles` 278K（walk 30/60 + drive 30/60 全台 32 站）
- feature 數 dissolve 後：substation 334 / precinct 168 / police_dept 72
- 走本機 PBF（`taipei-gis-analytics/data/raw/osm/taiwan-latest.osm.pbf` 309MB）+ osmium tags-filter（drive 16MB / walk 58MB）
- **分 5 區跑**（bbox 邊界未 overlap → PI-1 邊界斷裂待修）

## 動態 Collector 基礎設施（data-collectors repo）

**2026-04 時的 7 個 collector**（`../data-collectors/collectors/`；現已 30+，以 `collectors/registry.py` 為準）：

| Collector | 資料來源 | 間隔 | S3 前綴 |
|---|---|---|---|
| ship_ais.py | 航港局 AIS | 10 min | `ship_ais/` |
| flight_opensky.py | OpenSky Network | 5 min | `flight_opensky/` |
| tra_train.py | TDX 台鐵即時 | 2 min | `tra_train/` |
| youbike.py | TDX YouBike | 15 min | `youbike/` |
| weather.py | CWA 氣象站 | 60 min | `weather/` |
| temperature.py | CWA 溫度網格 | 60 min | `temperature/` |
| freeway.py | TDX 國道壅塞 | 10 min | `freeway/` |

**正常量參考**：ship ~800K records/day、flight ~34K records/day → 若前端顯示 0 且對應 collector S3 前綴無新檔 = collector 當機（非前端 bug）

## S3 Bucket 結構（`s3://migu-gis-data-collector/`）

```
├── deploy-assets/       # 部署用（upload-deploy-assets.sh，含 base_map/coverage/ 等子目錄）
├── flight-arc/          # FR24 匯出（前端 fallback，legacy）
├── ship-data/           # 船舶匯出（前端 fallback，legacy）
├── rail-data/           # 軌道 bundle（前端 fallback）
├── ship_ais/            # 原始 AIS 快照（collector 直寫）
├── flight_opensky/      # OpenSky 空域快照 + archives/
├── tra_train/           # 台鐵即時位置
├── youbike/             # YouBike 車位
├── weather/             # 氣象觀測
├── temperature/         # 溫度網格
├── freeway/             # 國道壅塞
└── trails/              # 🆕 保存層（nightly 匯出，2026-08-08 起）—— ⚠️ 不供前端直讀
```

**S3 base URL**：`https://migu-gis-data-collector.s3.ap-southeast-2.amazonaws.com`

## 前端載入策略層級

1. **動態時序**（ship / airspace / trails 類）→ Supabase RPC（`get_xxx_trails`）
2. **靜態運具參考**（rail 時刻表）→ Supabase PostgREST（`reference.daily_schedules`）
3. **H3 / 溫度 / 靜態 GeoJSON** → 本地 JSON → S3 fallback
4. **大型 line/polygon** → PMTiles（S3 `deploy-assets/coverage/*.pmtiles`）

## 飛機資料雙軌（歷史脈絡）

- **方式 A（legacy）**：FR24 官方 API → `fetch-flights.ts` → `public/aviation_data.json` → S3 `flight-arc/`（完整軌跡）
- **方式 B（現役，2026-03 起）**：`data-collectors flight_opensky.py` → S3 → pulse-api sync → DuckDB → Arrow IPC API → 前端 `airspaceLoader.ts`

方式 B 是空域快照（非完整軌跡）取代 FR24，用於降低成本 + 提高涵蓋。

**Long-form** collector pipeline 與 legacy 指令：`~/.claude/projects/.../memory/_archive/data-pipeline.md`

## 全球氣候 GLOBAL CLIMATE（2026-07-02 上線）

**data-collectors `collectors/global_climate/` 7 collector**（plan-misty-fog）：
- 向量（純 Supabase）：`usgs_earthquake`（全球地震 hourly → `realtime.earthquakes_global`）/ `jma_typhoon`（3h）+ `jtwc`（6h）→ `realtime.typhoon_positions`（source 區分）
- 模式場（S3 原檔 + Supabase digest `realtime.global_climate_grids`）：`noaa_gfs`（全球 0.25° 風場/氣壓/噴流）/ `cmems`（西太→廣域 90-180E×-15-55N 海流/SST/波浪）/ `cams`（東亞沙塵/PM）— 每日
- `climate_bake`（第 7，每 6h）：讀 Supabase 最新 f000 → 烤 RGBA PNG/raster → `deploy-assets/climate/{wind10m,currents,dust}_latest.{png,json}`

**雲端注意**：CMEMS/CAMS 需 env 憑證 + requirements 需 xarray/cfgrib/cdsapi/copernicusmarine + Dockerfile libeccodes0（見 INCIDENTS 2026-07-02）。CMEMS subset 必帶時間範圍。

**前端遞送**：`/climate/*.png` 由 Cloudflare Worker 從 R2 供應；`.github/workflows/sync-rotating.yml` 定時把 S3 `deploy-assets/climate/` 同步到 R2；PNG 帶 `?v=valid_at` 破快取。

**前端 5 layer**（`docs/features/global-climate/`）：windField / oceanCurrents（WebGL instanced 粒子線，全 zoom）/ dustForecast（raster）/ earthquakesGlobal（circle）/ typhoonTracks（線+點+現在位置圈，JMA/JTWC 資料源選擇器）。

## 會員 + BYOK 對話（2026-07-03 上線）

**新增資料表**：`public.profiles`（gis-platform migration 270）— auth.users 1:1 延伸（display_name/avatar_url/tier），signup trigger 自動建列，RLS 本人讀/改自己（tier 不可自改）。會員屬 D 類（唯一合理直打 DB、量小）。

**BYOK 對話零新增資料源**：消費既有 13 個靜態 geojson dataset（DATASET_WHITELIST）+ 10 支既有 anon RPC（RPC_WHITELIST）+ h3 人口 res7。LLM key 使用者自帶、瀏覽器直連三家 API，不經我方伺服器、不落任何表。

**資安 RLS 補正**（migration 271/272）：public 22 張裸奔表（核電/乾旱/疏散/水利…）+ reference 6 張（airports/ports/…）補 RLS 唯讀 policy。Exposed schemas 收窄為 public+graphql_public+reference（realtime/spatial 移除）。spatial_ref_sys（PostGIS 系統表）刻意保留。

## 靜態層讀取去 DB 化 static-to-cdn（2026-07-04 上線）

**新增供檔**：`public/static-rpc/*.json` = 25 個「靜態 RPC 輸出的預匯出快照」，走 S3 `deploy-assets/static-rpc/` → nginx `/static-rpc/` → Cloudflare。前端 `staticRpc()` 讀取（404 fallback 回 RPC）。**零新增資料源**——只是把既有靜態 RPC 的讀取路徑從 DB 改成 CDN（脫離併發排隊，O(N)→O(1)）。
- 涵蓋：電網 OSM 3（substations/power_lines/power_towers）+ 能源 15（OSM 風機/光電/電廠、離岸/離島/化石/地熱、再生/EV、SSOT 分桶 5、fossil_fuel_layers 9.5MB）+ 廢棄物 6（2 counts + routes/facilities/disposal_points/squads 全量+前端 filter）+ 主要電廠座標。
- 排除：`get_waste_stops`（193k/56MB 太大，保留 per-city RPC）；data_catalog/h3_yearly/reservoir/satellite（低衝擊延後）。
- 匯出：`scripts/export/export-static-rpc-snapshots.sh`（psql）。**刷新**：資料月更後重跑 export→upload→purge Cloudflare（同 `water_*.geojson` 慣例，手動）。詳 `docs/features/static-to-cdn/` + PLAYBOOKS PB-27。

## 觀光 Tourism（2026-07-24 上線，PR #82）

**靜態 GeoJSON 快照** `public/tourism/*_national.geojson` × 12 = 31,333 features / 16.4MB（上游 taipei-gis-analytics `pipelines/tourism/08_pulse_export.py`；Supabase `tourism.*` 15 表為 store-of-record，前端不讀 DB）。
- C 類 9 檔進 git；D 類 3 檔（attractions 6,070 / hotels 15,654 / restaurants 3,688）走 S3 `deploy-assets/tourism/` → `/data/tourism/`（G012 已上傳上線 2026-07-24）
- 亮點欄位：attractions `annual_visitors_2024`（263/6,070 有值，null=非統計據點非 0）；hotels `hotel_classes` 單碼 1~4；activities `start_time/end_time` ISO 時間戳
- 更新機制：觀光署家族 4 源上游每日更 → 本站 monthly 手動重跑快照（C 類重 copy 進 git + D 類重傳 S3）

## 環境 — 衛星地表溫度 LST（靜態 raster PMTiles，2026-07-31 上線）

| 資產 | 內容 | 位置 |
|---|---|---|
| `urban_heat_lst_taiwan.pmtiles` | 30MB、z6–11@512；R=ΔT（0.2K 精度）/ G=絕對°C（0.25°C）/ B=保留 / A=mask；Landsat 8/9 C2L2、5 path/row 193 景 2019–2025 暖季 median、60m、陸地覆蓋 82.9%；**不含澎湖**（上游 ST 產品對小島不出值） | S3 `deploy-assets/environment/` + pulse `public/environment/`（gitignored）|
| 上游 pipeline | Planetary Computer STAC/data API 取 ST_B10+QA；**年更**（每年 10 月納入當年暖季重跑） | `taipei-gis-analytics/pipelines/environment/urban_heat_lst/` |
| 郊區背景遮罩 | WorldCover cropland ∧ 純度≥80% ∧ DEM≤500m，790,854 px（建一次年更不重建） | analytics `data/intermediate/environment/urban_heat_lst/mask/` |
| 契約 | 量化參數 / raster-color-mix 係數 | analytics `docs/handoff/urban_heat_lst.md` + `output/urban_heat_lst_encoding.json` |

另：`get_micro_sensors_latest()` 自 2026-07-31（migration 322）起多回 `site_name`；LASS AirBox 實測 ~480 台在線（loader 註解寫 ~500，實際 476-482 浮動）。

## 地震回放 SEISMIC（Supabase live.* → public view，2026-07-31 前端上線 PR #98）

來源：CWA（顯著有感/小區域 + E-A0015-005 鄉鎮震度）+ NCDR EQ1（shakemap）+ 中研院 tecdc
（moment tensor）；data-collectors 15min cycle（PR #40，2026-07-29 上線）。
**官方源只留最新一次快照 → 本庫為唯一歷史**；上線前事件的 town/grid 永久缺（不可回補）。

| public view | 量級（2026-07-31 實查） |
|---|---|
| `earthquake_events` | 1,083 起（2026-01 起，含 catalog 無感） |
| `earthquake_station_obs` | 1,172 列 / 34 起（event_id 等值 join） |
| `earthquake_town_intensity` | 736 列（368 鄉鎮 × 2 起） |
| `earthquake_shakemap_grid` | 4,377 格/起 × 2 起（有感 partial index `intensity > 0` ~3,300） |
| `earthquake_moment_tensor` | 5 列（全 R 快解；A 修訂解尚未見過） |
| `tsunami_alerts` | 80 則（2023 起，**未接前端** → EQ-1） |

RPC：`earthquake_replay_events()`（mig 324）＝ station_count>0 事件清單 + 素材旗標 +
resolved key（詳 PRINCIPLES §Resolved key 模式）。明細全等值查詢，
契約見 `docs/features/earthquake-replay/README.md` §資料契約。

## 共機動態（live + spatial schema + S3，2026-08-03 前端全上）

| 資產 | 內容 |
|---|---|
| `live.pla_activity_daily` | **731 天零缺日**（2024-08-02 起，每日累加）。**架次 0 缺**；逾越中線缺 1、共艦缺 7、統計窗缺 1（成因見 `docs/archive/2026-11-09/features/pla-activity/backlog.md` PA-8）。`raw_text` 全數為乾淨內文（可重解析） |
| `spatial.pla_tracks` | 活動區多邊形 **348 個 / 164 天**（僅 2026）。`shape_kind` rect 走廊／poly 不規則活動區；43 個 `needs_review=true`（守門未過）。migration 330 |
| `live.pla_activity_items` | 航跡圖表格逐項 **399 項次 / 178 天**（僅 2026）。機型／架次／時段／氣球顆數，OCR 抽取。migration 333 |
| `spatial.pla_tracks_runs` | **ledger**（migration 337，2026-08-07 加）。1 row/通報日，記守門結果／配準偏差／版型／S3 key／error。**這是向量化 pipeline 唯一可靠的心跳** —— 「0 架次」那天 `pla_tracks` 本來就沒有 row，分不出「沒共機」與「沒跑」。已進 `realtime_tables.yaml`；`pla_tracks` / `pla_activity_items` 則列入測試的 EXEMPT（由本表代監控） |
| S3 `pla/track_charts/YYYY/MM/{date}.jpg` | 航跡示意圖 **588 天**（向量化原料）。⚠️ 這 588 張是**一次性回填腳本**傳的；每日 collector 原本只寫 URL 不存圖，2026-08-07 起才由 `pla_tracks_vectorize` 每日下載備份 |
| S3 `pla/activity_charts/YYYY/MM/{date}.jpg` | 數字表格圖 **185 天**（僅圖片版時代；該時代數值唯一來源） |
| RPC（8 支） | `get_pla_activity_latest()`（⚠️ 無差別 COALESCE 0）／`_range(p_days)`（趨勢，保留 NULL，mig 326）／`get_pla_tracks_day` `_dates`（mig 330）／`get_pla_tracks_range`（疊加＋回放，回 `days_ago`，mig 331）／`get_pla_severity_daily` `get_pla_situation_summary`（嚴重度，mig 332）／`get_pla_kind_summary`（機型，mig 333） |
| 欄位語意 | `report_date` = 統計窗**起算日**（非發布日）；`crossed_median_line_cnt` = 官方合併語意「逾越中線**及**進入我空域」架次 |

近 120 天統計（戰情板基準窗）：架次中位 **5**、p75 10、p90 22、最高 32；
逾越中線中位 **0**（62 天完全沒越線、18 天真的零架次）。
空域進入天數：西南 78 / 北 53 / 東 34 / 中 19 —— 西南是常態、中部一動即異常。
機型出動天數：戰機 73 / 輔戰機 60 / 無人機 57 / 直升機 53 / **轟炸機僅 10**。

**兩個資料本質限制（不可繞過）**：
1. **通報原文完全不含機型** —— 只在航跡圖表格裡，須 OCR。且**多機型項次是合併計數拆不開**
   （`(3 sorties of fighter / UAV)` 是合計 3 架次），399 項次中單一機型僅 205（51%）
   → 機型的可信主指標是「出現天數」，架次只有單一機型項次可信
2. **活動區是依示意圖描繪、非精確航跡** —— 官方來源本身即為示意圖，精度以其為上限。
   圖層說明／popup／圖例三處都標明，改動時不得移除

**已接維度**：空飄氣球（`pla_activity_items.balloon_count`；2026 年 27 天 52 顆，
全落在 1~2 月，3 月後為 0）。但 `pla_activity_daily` 仍無氣球欄位。

**覆蓋缺口**：`pla_tracks` / `pla_activity_items` 都只有 2026 年 —— 2024-08~2025 需先跑
588 天全量向量化（feature backlog PA-1）。歷史模式因此只有民國 115 年有東西。

✅ 線上 collector 已於 2026-08-02 部署新版（data-collectors PR #41），資料自行修復、不需回填。

## 特殊船舶接近帶 Vessel Zone（live + spatial schema，2026-08-20 資料層上線）

VW-9 的展開。設計 SSOT：`docs/features/vessel-watch/zone-watch-design.md`。gis-platform migration 361~366。

| 表 / 欄位 | 現況（2026-08-20 第一手 query）|
|---|---|
| `spatial.maritime_zones` | **12 筆**（3 層 × 4 region）。內政部 98 年公告第一批領海基線／12 浬領海／24 浬鄰接區。`line_geom` 原始線、`area_geom` 封閉面（4 組線實測全閉合，可直接 `ST_MakePolygon`）、`line_geom_simplified` 供距離計算。⚠️ **不含金門／馬祖／烏坵／東引**（未公告基線），該海域不可判定 |
| `live.vessel_watch_positions` 新增三欄 | `dist_24nm_nm real`（帶符號，負＝24 浬線內）／`zone text`（5 值）／`zone_region text`（4 值）。**627,686 筆 100% 回補完成**（零剩餘）。BEFORE INSERT trigger 自動維護新資料 —— 用 trigger 不改 sweep，因為寫入有 pg_cron sweep 與 `backfill_vessel_watch.py` 兩條路徑 |
| `live.vessel_zone_daily` | **1,259 列**（175 天 × 10 分類）。per-day refresh function + pg_cron `refresh-vessel-zone-daily`（`20 * * * *`，實測 succeeded 0.13/0.08 秒）|
| `public.get_vessel_zone_daily` | 薄 RPC。**即時聚合 4,551 ms → 1.16 ms**。⚠️ `p_regions` 預設只有「臺灣本島」 |

### 分帶定義（以 24 浬線為基準的帶符號距離）

`territorial`（12 浬內）／`contiguous`（12–24）／`approach_6`（線外 0–6）／`approach_12`（線外 6–12）／`outer`（>12，佔約 99%，不進聚合表）

### 三類監看船實測（全期 174 天，四 region）

| 分類 | contiguous | approach_6 | approach_12 |
|---|---|---|---|
| 中國海警 | 1 筆 / 1 艘 | 971 / 20 艘 | 3,018 / 26 艘 / 79 天 |
| 中國海事局 | 39 / 3 艘 | 109 / 3 | 139 / 3 |
| 中國科研船 | 63 / 6 艘 | 390 / 7 | 1,042 / 9 |

`territorial` 全部為 0。按 region：臺灣本島海警 3,212 筆／24 艘；**釣魚台 1,632 筆**（海警 778/17 艘、科研船 848 筆但只有 1 艘＝長時間駐留）約當本島四成 —— 統計預設只算臺灣本島就是為了不讓它淹掉台灣訊號。

### ⚠️ 兩個資料契約

1. **`ships` 不可跨日 SUM**：每日 distinct 艘數，跨日加總會重複計數。實證：本島海警 approach_6 逐日加總 45、實際不重複 13（虛胖 3.5 倍）。只能逐日用或取 MAX
2. **AIS 是觀測下限不是全量**：與共機的國防部官方通報性質不同。同一時刻岸基只看得到 20~33 艘

### registry 清理（2026-08-20）

排除 11 筆 AIS spoofing／測試碼 MMSI。`412000000` 有 43 個互異船名、最高隱含速度 1,947 節、12 筆定位落在陸地，Global Fishing Watch 專文點名。**`413555220`（海監 66）與 `994161168`（台灣自主無人載具 MATANGI）查證為真船，保留** —— 後者 82 個「船名」全是 `CT4-2073-XXXX%` 電量回報，單看船名數會誤殺。

## 殯葬 Funeral（純靜態檔，2026-08-05 上線 PR #107；08-06 資料修正 PR #110）

**5 檔全進 git，合計 5.77 MB**（走 dist 供檔；`/data/funeral/` 保留同構以備日後大檔）。
**不走 Supabase** —— `gis-platform/migrations/335_funeral.sql`（6 表）已 merge 但
**前端零依賴**，335 是 SSOT／跨主題 SQL 分析用。

| 檔案 | 量 | 源 | 授權 |
|---|---|:---:|---|
| `funeral_facilities.geojson` | 3,707 點（母體 4,145，438 筆無座標） | A 內政部 | OGDL |
| `funeral_operators.geojson` | 6,233 筆・**仍營業 4,569** | A 經濟部商工登記 | OGDL |
| `funeral_operators_density.json` | 325 區・max 218・total 4,977 | A `moi_7053` | OGDL |
| `cemetery_osm.pmtiles` | 3,229 面（z6-14，layer `cemetery_osm`） | B OpenStreetMap | **ODbL（必須標示）** |
| `cemetery_zoning.geojson` | 114 面 / 702.6 ha | C 都計分區 | OGDL |

**三個要記住的**：

1. **密度層無幾何**：原始附鄉鎮面是 48.9 MB，改成純數值表只有 **5.1 KB**，
   前端 join 既有的 `base_map/township_boundary.pmtiles`（key `TOWNCODE`，325/325 全對）。
   走 `promoteId` + feature-state，通用 overlayRegistry 路徑不支援 → 專屬 hook
   `useFuneralDensityLayer`。⚠️ 語意是業者**登記地**家數，**不是服務涵蓋率**
2. **`cemeteryZoning` 只有臺北（12）＋新北（102）**，其他 20 縣市空白**是正常的** ——
   都計分區只做了這兩市且只含都市土地；山區大型公墓在非都市土地的「墳墓用地」編定，未取得
3. **`cemetery_osm` 僅 34.5% 有 name** → 不做以名稱為主的 popup／搜尋。
   另外 `landuse` 不是只有 cemetery（另有 farmland/forest/orchard 等 17 筆複合案例），
   **不可用 `landuse == 'cemetery'` 當過濾條件**

**上游重跑**：`taipei-gis-analytics` → `./venv/bin/python3 pipelines/funeral/_shared/build_web_assets.py --deploy`
（只 `shutil.copy2` 到 pulse public/，不碰 S3）。檔名固定、內容會變；`facility_uid` 穩定可當前端 key。

## 社福長照 Welfare（純靜態檔，2026-08-13 接線；第 40 主題）

**9 檔全進 git，合計 5.4 MB / 10,004 點**（走 dist 供檔；`/data/welfare/` 保留同構）。
**不走 Supabase** —— 規劃的 `reference.*` ×9 migration **未寫**，前端零依賴。
上游 SSOT：`taipei-gis-analytics/docs/handoff/welfare-layers.md`；
分色/篩選 SSOT：`src/data/welfareTypes.ts`；下游脈絡：`docs/features/welfare-layers/`。

| 檔案（`public/welfare/`） | 量 | layer key | 授權 |
|---|---|---|---|
| `ltc_institutions_national.geojson` | 3,117 點 | `welfareLtcInstitutions` | OGDL |
| `nursing_homes_national.geojson` | 1,611 點 | `welfareNursingHomes` | OGDL |
| `childcare_centers_national.geojson` | 1,578 點 | `welfareChildcare` | OGDL |
| `child_services_national.geojson` | 1,396 點（母體 1,425，**29 筆結構性無地址**） | `welfareChildServices` | OGDL |
| `elderly_care_homes_national.geojson` | 1,160 點 | `welfareElderlyHomes` | OGDL |
| `social_work_orgs_national.geojson` | 587 點 | `welfareSocialWorkOrgs` | OGDL |
| `disability_facilities_national.geojson` | 334 點 | `welfareDisability` | OGDL |
| `welfare_gov_offices_national.geojson` | 151 點（母體 307，**156 筆排他過濾**） | `welfareGovOffices` | OGDL |
| `mental_health_facilities_national.geojson` | 70 點 | `welfareMentalHealth` | OGDL |

**五個要記住的**：

1. 🔴 **「長照」有兩套互不相容的登記體系，不可 UNION**：`welfareLtcInstitutions`
   （長照服務法**立案機構** 3,117）vs 既有 `medLTC`（長照 2.0 **特約單位** 23,894），
   **名稱交集只有 2,365**。併起來會同時重複計算與漏算。要做覆蓋分析請明確選一邊。
   ⚠️ 另有版本落差：線上 `medical.ltc` 仍是舊版 30,764；上游實測已縮量 −20.7%
   （C 級巷弄長照站 −86.8%），2026-08-11 拍板先不同步待查。
2. 🔴 **既有 `welfareCenters`（掛基礎建設）不是本批成員**：走不同 pipeline、不同主題。
   `welfare_gov_offices` 在**上游**就排掉 `T0103 社福服務中心`（307→151）正是為了不重複
   → **兩層零重疊可同時開**；算「全部公部門社福據點」要把 welfareCenters 的 162 筆加回來。
3. 🔴 **`permit_status` 不是有效/失效**：上游沒發代碼表，已用兩份現行名冊回推證偽
   （T0501 護理之家不論在不在現行名冊全是 C04、T0705-08 全是 C01）→ **前端完全不用**，
   連 popup 都不顯示。類別中文名的 SSOT 是上游 `topic-research/welfare/code-table.md`
   （**本專案歸納的高信心推論，不是官方定義**），不要自己猜。
4. ⚠️ **數值欄位是字串、空值 key 整個被拿掉**：`beds_nh`/`beds_approved`/`quota_*`/
   `actual_*` 上游給的是 `"56"` 這種字串，且空值 property 在匯出時**整個移除**（不是留空）
   → paint 一律 `["to-number", ["coalesce", ["get", f], 0]]`，JS 側用 `"key" in props`。
5. ⚠️ **座標 99.7%（8/9 層 100%）但 98 筆是 `coord_precision=approximate`**
   （路段/區中心非門牌）→ z≥15 降透明度＋加粗描邊變空心圈，popup 明講，**不刪點**。
   `child_services` 少的 29 筆是**結構性無地址**（行動據點、到宅療育、依法保密的安置機構），
   TGOS/Google 都解不出來，不是等 geocode。

**上游重跑**：`taipei-gis-analytics` → `./venv/bin/python3 pipelines/welfare/08_pulse_export.py`
（**先看 `01_download.py` 印的 `Last-Modified`，沒變就不用往下跑**；名義每月、實測 21 個月未換檔）。
copy 到 `public/welfare/` 是 deploy 動作，上游不代做。

## 保存層 `trails/`（S3 nightly 匯出，2026-08-08 上線；data-collectors PR #47）

⚠️ **這是保存層不是供檔層** —— 不在 `deploy-assets/` 下、不經 nginx／Cloudflare、
**前端一律不直讀**（egress $0.114/GB，36MB 的 bus 日檔讀 1,000 次 ≈ $4/月，
超過它一整年的儲存費）。要畫圖必須先加工成成品包。詳 PRINCIPLES §保存層 vs 成品包。

**存在理由**：DB retention 正在吃資料，每天不匯出就永久流失一天。

| dataset | 來源表 | 格式 | DB retention | 備註 |
|---|---|---|---|---|
| `ships` | `live.ship_trails_daily` | Arrow（不壓縮） | **7 天** | mmsi / ship_type / trail |
| `flights` | `live.flight_trails_daily` | json.gz | **7 天** | flight_id / callsign / aircraft_type / origin / destination / trail |
| `bus` | `live.bus_trails_daily` | Arrow | **3 天** | 直連底層表一次撈完，保留 `city` 欄讓下游仍能按縣市切 |
| `bus_intercity` | `live.bus_intercity_trails_daily` | Arrow | **3 天** | 此處 `city` 是 SubAuthorityID（業者代號） |

- **路徑**：`s3://migu-gis-data-collector/trails/<dataset>/<YYYY-MM-DD>.<arrow|json.gz>`
  ＋ 同層 `manifest.json`
- **排程**：每日 **02:00 Asia/Taipei**（依 summary 表 `refreshed_at` 實測，資料 D+1 01:00–01:20 才定版）
- **開關**：`TRAILS_EXPORT_ENABLED` **預設 false**（manifest 是 get→merge→put 非原子，多實例互蓋）
- **腳本**：`data-collectors/scripts/export_daily_trails.py` —— 直連 `live.*` 表（不走 RPC）、
  keyset 分頁、**`rows=0` 硬性 exit 1**、today-guard、上傳後 HEAD 驗證。SOP 見 PLAYBOOKS PB-35
- **量體**：日總量 ≈ **76MB** → 月增 2.3GB；滿一年 ~US$0.69/月、首年合計 ~US$4.5

**回補結果（2026-08-08 一次性）**：ships / flights 各 **8 天**（07-31~08-07）、
bus 系 **3 天**（08-05~08-07）。
🔴 **已永久救不回**：`bus` / `bus_intercity` 的 **08-04**、`ships` / `flights` 的 **07-30**。
⚠️ 漏跑的一晚**不會自動補**（`backfill=1`）→ 偵測靠 Telegram 🧊/🚨、恢復靠手動 `--backfill N`。

## 歷史航班軌跡靜態成品包（2026-09-19 v2 production）

這是供 Mini Taiwan Pulse 展示的 processed delivery product，來源為 `plan-art/dist/tracks/airports`
既有歷史成果；**不是**上方 nightly `trails/flights` 保存層，也不讓 browser 直讀原始 archive。

| 項目 | `20260919-v2` current truth |
|---|---|
| 發布路徑 | S3 `deploy-assets/flight-trails/releases/20260919-v2/` + `flight-trails/manifest.json`；前端同源 `/flight-trails` |
| 物件 | 124 個 immutable GeoJSON + 1 manifest，共 125 objects／137,272,025 bytes |
| 點位 | 來源 4,862,370 點；保留 4,862,163 點；207 個分段後孤立點無法成線 |
| 台灣日期 | 02/20：16/17 場、561,190 點；02/24：16/17 場、543,778 點；02/18：14/17 場、669,560 點 |
| 日本日期 | 02/18：`airport-points` 來源清單 78/78 場有可繪資產；不等於日本所有登記飛行場 |
| selector | 129；124 `partial`、5 `unavailable`；不可把 availableCount 當來源查詢或逐航班完整度 |
| runtime | manifest session snapshot + immutable asset；沒有 Supabase DB 或 FR24 runtime fallback |

顯示端保留原始高度與可連線點，不 round／抽稀／平滑；同航班觀測缺口依使用者指定直接連線，
球面細分僅是 render-only geometry。Production S3、deploy、HTTP 與 desktop browser 均已驗收；
真機效能未驗，來源 `license_status=unverified`。Canonical：
[`docs/features/historical-flight-trails/`](../../docs/features/historical-flight-trails/)。

## Embed 回放快照（成品包，2026-08-06 凍結日；**已上生產並驗證**）

供 `/embed` 在**零 Supabase 請求**下播完整天。檔名含日期 → `/embed-snapshots/` 走 1y immutable。

| 層 | 路徑 | 大小 | 型別 | 來源 |
|---|---|---|---|---|
| flights | `public/embed-snapshots/flights/2026-08-06.json.gz` | **522 KB** | 軌跡插值型 | `live.flight_trails_daily` |
| ships | `public/embed-snapshots/ships/2026-08-06.json.gz` | **4.78 MiB**（12,305 列） | 軌跡插值型 | `live.ship_trails_daily` |
| rail | `public/embed-snapshots/rail/2026-08-06.json.gz` | **229 KB** | **時刻表推算型** | Supabase `reference.daily_schedules`（tra_daily 907 班 + thsr_daily 160 班，**永久累積不過期**）；捷運四家吃 `*_fixed` |
| plaActivity | `public/embed-snapshots/plaActivity/2026-07-30.geojson` | 2 KB | 靜態快照（EM 既有） | `spatial.pla_tracks` |

**日期無關共用資產**（不隨日期變 → 抽出來只下載一次）：

| 資產 | 大小 | 說明 |
|---|---|---|
| `public/embed-rail/rail_slim.<hash>.json.gz` | **366,819 B**（現行 hash `4e0dc14093`） | 鐵道幾何，原始 **68MB → 縮 190x**。量化 5 位 + RDP(1e-4°) + `--max-arc-loss 5m` 弧長保護 + 併單檔 gzip。**檔名帶內容雜湊**（canonical bytes 的 sha256 前 10 碼）→ nginx 可 `1y immutable`、更新不需清快取；實際檔名寫在同夾 `rail-manifest.json`（`max-age=60`），前端先讀它 |

- 座標量化 5 位**實測無損**（量化前後 `filterGpsAnomalies` 保留／丟棄數完全相同）
- rail 幾何管線 `scripts/preprocess/build-rail-slim-bundle.py`；
  驗證 `verify-rail-slim.ts`（雙幾何跑同引擎逐車比對 2,975 次：p50 1.66m / p95 7.31m / max 20.80m，
  驗收線 p95<30 / max<100，可當 gate）
- `Content-Encoding` **刻意不設**，前端讀 magic byte（`0x1f 0x8b`）判斷解壓
- ✅ `public/embed-rail/` 已由 `.gitignore:141` 涵蓋（隨 #118 進 master）→ 純本機產物，不進 git
- 舊固定檔 `rail_slim.json.gz`（366,717 B）：前端 fallback 已於 EM-30 移除（正式站 `/embed-rail/rail_slim.json.gz` 早已 404）；
  S3／R2 的 `embed-rail/rail_slim.json.gz` 待發版上線後再刪

## Business Registry 202608 / Factory 202606（2026-08-19 production staging）

**Release state**：下列 12 個 immutable assets 已完成 build、contract/wire、stage、upload 與 object readback；production pull、deploy、HTTP probe、browser QA 仍 blocked（等待 follow-up PR 與授權）。A3 僅是 assertion contract，不是第 13 個公開 asset。

| group | asset | features / contract | purpose |
|---|---|---:|---|
| Company B1/A4 | `company_points_202608_r2.pmtiles` | 654,165 | z12+ detail；公開公司名稱與核准 whitelist 欄位 |
| Company B1/A4 | `company_points_overview_1500m_202608_r2.pmtiles` | 5,745 | z4–11 resolved-company count overview |
| Company B2 | `company_capital_grid_150m_202608_r2.pmtiles` | 89,754 | 150m capital grid |
| Company B2 | `company_capital_grid_450m_202608_r2.pmtiles` | 26,834 | 450m capital grid |
| Company B2 | `company_capital_grid_1500m_202608_r2.pmtiles` | 5,745 | 1500m capital grid |
| Company B3 | `company_filters_202608_r2.json` | 89 industry categories | county / capital / setup-year / manufacturing / listed / trademark / mismatch filter contract |
| Common address B4 | `common_registration_addresses_202608_r2.geojson` | 11,121 | common-address threshold 5–800＋capital aggregates |
| Factory A1 | `factory_locations_202606.pmtiles` | 90,652 | z11+ resolved-factory detail |
| Factory A1 | `factory_locations_overview_1500m_202606.pmtiles` | 3,673 | z4–10 resolved-factory count overview |
| Industrial A2 | `industrial_park_boundaries_20260818.pmtiles` | 215 | industrial-park polygons；不含 science parks |
| Regulated A5 | `regulated_facilities_20260818.pmtiles` | 80,732 | resolved regulated-facility detail |
| Comparison A6 | `industrial_park_comparison_20260818.pmtiles` | 215 | per-park factory/company comparison |

### Coverage denominators

| dataset | source denominator | located / published | unresolved | interpretation boundary |
|---|---:|---:|---:|---|
| Company B1/A4 | — | 654,165 | — | 公開 asset 的 feature count；不從缺漏推論不存在 |
| Factory A1 | 100,624 active | 90,652 | 9,972 | overview/detail 只納入 resolved factories；不可用 company coordinates 補位 |
| Industrial A2 | 215 polygons | 215 | 0 | 明確不含科學園區；A3 membership 不得反推 geometry |
| Regulated A5 | 127,795 active | 80,732 | 47,063 | 「列管」不等於事故、裁罰或風險；未定位仍留在 coverage 分母 |
| Comparison A6 — factory | 100,624 active | 90,652 | 9,972 | 零值只表示 located observations 為零，不證明園區內不存在工廠 |
| Comparison A6 — company | 186,054 manufacturing | 184,944 | 1,110 | `company_capital_nonnull_count` 與 `company_capital_total_sum` 分開解讀 |

### Publication / privacy boundary

- B1/A4 detail 採明確 whitelist：`company_name`、`capital_total`、`capital_q`、`is_manufacturing`、`categories`、`industry_mid`、`setup_year`、`county`、`addr_mismatch`、`is_listed`、`has_trademark`。不公開統編、代表人、完整登記地址。
- B4 只公開 `address`、`n_companies`、`capital_sum`、`capital_median`；不公開 immutable building key、公司名稱/統編/代表人或 member list。
- A1/A5 unresolved records 必須留在 QA/coverage；低 zoom overview 是「全部 resolved records 的聚合」，不是 raw denominator。
- A3 只保存可稽核的獨立 membership assertions，不發布籠統 `is_in_park`，也不由 flag 生成 polygon。
- Exact size/checksum/object metadata 不在本檔重複，唯一證據見：
  - `docs/features/business-registry-company-layers/handoff.md`
  - `docs/features/business-registry-common-addresses/handoff.md`
  - `docs/features/business-registry-industrial-layers/handoff.md`

## Statistics R2 runtime（2026-09-10 production）

### Snapshot 與 publication contract

| 項目 | production truth |
|---|---|
| runtime base | `https://data.itsmigu.com/statistics/v1/`；Statistics 前端不再呼叫 Supabase `get_stat_values` |
| mutable pointer | `current.json`，365 bytes；`Cache-Control: public, max-age=60`，Cloudflare `DYNAMIC` |
| current manifest | `manifests/83e3c0635218f3d4c2a5b3dc4d8c9cb16f6e69831c47da64205e40b418aa6278.json`，1,845,792 bytes |
| manifest coverage | 66 indicators／476 releases／3,174 exact selectors／4 boundary geometries |
| immutable upload | publisher 上傳並 readback 3,177 個 immutable objects，最後才發布 `current.json` |
| immutable cache | `manifests/`、`artifacts/`、`geometries/` 三個前綴：`max-age=31536000, immutable`；公開讀回可達 `CF-Cache-Status: HIT` |

代表性 readback：

- artifact `artifacts/67bcc304c05c064f9240ba2dfc0d39f20d7214d64ece313c4f59abf421bce8c8.json`：一年 immutable、Cloudflare HIT。
- township geometry `geometries/80749dc856df19c1fe7f776e2b1d1f899e484c60ae97911657ae997178bfafd.geojson`：45,242,401 bytes，MISS 後轉 HIT、一年 immutable。

### 語意與邊界

- Supabase 仍是 upstream release contract／publisher 的來源；「不打 Supabase」只指 Statistics 的 browser runtime，不代表整個應用不使用 Supabase（auth 與其他圖層仍可能使用）。
- 前端依 manifest 的 exact selector tuple 取 artifact，不生成 filter Cartesian product；publisher 遇到 contract 不完整時 fail closed。
- `null`、missing、suppressed、`not_reported`、source status、health 與 geometry boundary version 必須原樣保留，禁止轉成 0 或推論成權威值。
- `current.json` 是可變指標，必須短 TTL；只有 content-hashed manifest／artifact／geometry 能使用 immutable 長 TTL。
- 後續新增 Statistics 圖層固定走：upstream contract → publisher build/validate → immutable upload/readback → pointer last → public headers → production browser acceptance；不新增 browser-to-Supabase fallback。
