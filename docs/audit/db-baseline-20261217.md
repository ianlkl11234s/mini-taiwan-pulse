# DB 尺寸基準 2026-12-17（DB-1）

- 取樣：2026-12-17 01:33（台北），巡檢 VM 的 cloud_agent_ro，BEGIN READ ONLY，statement_timeout 20 s；大小用 pg_total_relation_size（含索引與 TOAST），列數是 reltuples 估計值。
- cron 清單：沒取到。cloud_agent_ro 讀 cron schema 被拒，這是 gis-platform mig 560 的既定決定。要取得 cron 清單，需要照 560 另寫一支只回彙總的 SECURITY DEFINER 函式（migration，要站主同意）；或由站主用有權限的帳號跑一次 `select jobname, schedule from cron.job`。cron schema 本身 61 MB。
- 用途：WA-3、DIO 比較用的起點。

```
db_size | taken_at
39 GB | 2026-12-17 01:33:08.957128
rel | relkind | total | bytes | est_rows
live.iot_wra_measurements | r | 3796 MB | 3980820480 | 12292514
spatial.stat_values | r | 2419 MB | 2536480768 | 2889515
live.satellite_tle_history | r | 1303 MB | 1366441984 | 2386863
live.rain_gauge_readings | r | 1276 MB | 1337950208 | 5479313
live.uswg_measurements | r | 1248 MB | 1308221440 | 4527047
live.power_generation_unit | r | 1243 MB | 1303019520 | 4723839
live.marine_observation_readings | r | 1151 MB | 1207246848 | 2069568
live.animal_shelter_outcomes | r | 753 MB | 789299200 | 738524
live.animal_welfare_point_snapshots | r | 732 MB | 767524864 | 942912
analytics.marine_observation_hourly | r | 667 MB | 699179008 | 1726857
live.groundwater_level_readings | r | 613 MB | 643178496 | 2504619
live.border_airport_snapshot | r | 522 MB | 547504128 | 1755713
live.internet_health_observations | r | 487 MB | 511033344 | 469545
live.water_effluent_readings | r | 478 MB | 500744192 | 898821
public.land_subsidence_readings | r | 434 MB | 454901760 | 819382
live.bus_positions_20261215 | r | 433 MB | 453828608 | 2805591
live.bus_positions_20261214 | r | 429 MB | 449486848 | 2603037
live.cwa_imagery_frames | r | 405 MB | 424534016 | 3573
live.bus_positions_20261216 | r | 371 MB | 389218304 | 2284023
live.vessel_watch_positions | r | 364 MB | 381665280 | 838757
spatial.waste_positions_realtime | r | 345 MB | 362274816 | 590872
live.cems_stack_readings | r | 284 MB | 298278912 | 452769
live.yt_live_history | r | 271 MB | 284033024 | 561457
live.road_sections_live_20261212 | r | 265 MB | 277479424 | 841743
live.ship_trails_daily | r | 263 MB | 276176896 | 152773
live.road_sections_live_20261213 | r | 262 MB | 274317312 | 823128
live.road_sections_live_20261215 | r | 260 MB | 272465920 | 802253
live.news_events | r | 254 MB | 266297344 | 266878
live.road_sections_live_20261214 | r | 249 MB | 261611520 | 806434
live.ship_positions_20261126 | r | 248 MB | 260038656 | 1225811
live.road_sections_live_20261211 | r | 248 MB | 260005888 | 834003
live.jma_amedas_observations | r | 235 MB | 246743040 | 945210
live.ship_positions_20261130 | r | 235 MB | 245956608 | 1242963
live.ship_positions_20261201 | r | 230 MB | 240984064 | 1180741
live.ship_positions_20261202 | r | 228 MB | 238804992 | 1190769
live.ship_positions_20261127 | r | 226 MB | 236527616 | 1110439
live.ship_positions_20261205 | r | 218 MB | 228900864 | 1133034
live.road_sections_live_20261210 | r | 215 MB | 225345536 | 716812
live.ship_positions_20261203 | r | 210 MB | 220119040 | 1110650
live.ship_positions_20261207 | r | 206 MB | 215998464 | 1049227
nspname | pg_size_pretty
live | 33 GB
spatial | 3201 MB

nspname | pg_size_pretty
live | 33 GB
spatial | 3201 MB
analytics | 934 MB
reference | 739 MB
public | 707 MB
intel | 249 MB
fire | 109 MB
urban_open_space | 104 MB
metadata | 85 MB
cron | 61 MB
admin | 36 MB
tourism | 26 MB
energy | 14 MB
opendata | 13 MB
medical | 8728 kB
(15 rows)
```
