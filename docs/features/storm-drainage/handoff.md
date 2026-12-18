# Handoff — 雨水下水道（真實管徑）stormDrainage（下游視角）
<!-- portfolio-contract: analytics:docs/data-catalog/water_resources/storm_drainage_pipes.md -->

> **上游 SSOT**：`../../../../taipei-gis-analytics/docs/data-catalog/water_resources/storm_drainage_pipes.md`、`storm_drainage_manholes.md`（欄位語意、各市規則、已知陷阱）。
> 本檔只放前端接線簡表。來源：roadmap G29 方向 C／BACKLOG TWL-5；30 天地圖挑戰 Day 14（Borgesian 1:1 地圖）。

## 上游產物

- PMTiles：analytics `data/processed/water_resources/storm_drainage_pipes/storm_drainage_20261202.pmtiles`（11.8 MB；source-layer `storm_drainage`；z6–16；人孔 z14 起、不含北市虛人孔）→ 本站 `public/geo/storm_drainage_20261202.pmtiles`（lock 登記，S3 deploy-assets → R2）
- 乾淨 GeoJSON（動畫等再利用）：同目錄 `storm_drainage_pipes_20261202.geojson`、`../storm_drainage_manholes/storm_drainage_manholes_20261202.geojson`
- pipeline：analytics `pipelines/water_resources/storm_drainage_pipes/01_build.py`

## 前端接線位置

- Overlay：`src/map/overlayRegistry.ts`（id `stormDrainage`，子層 `unknown`／`core`／`manhole`）
- 樣式與 1:1 換算：`src/map/stormDrainageStyle.ts`（圖例共用）
- 圖例：`src/components/legend/waterLegends.tsx` `StormDrainageLegend`
- popup：`src/components/featureInfo/waterPanels.tsx` `StormDrainagePanel`（管線／人孔同一面板，看 `kind_g`）

## 1:1 寬度怎麼算

每公尺像素（Web Mercator、512 px 圖磚）＝512·2^z ÷ (40,075,016.686·cos φ)。上游已把 `w_m` 除以 cos φ 存成 `wd`（人孔 `d_m`→`dd`），前端乘赤道值即可：

`line-width = interpolate(exponential 2, zoom, z6…z22 每級：max(依管徑最小像素, wd × 512·2^z／40,075,016.686))`

北市（25.05°N）實際值：z16 約 0.92 px/m、z18 約 3.7、z20 約 14.8、z22 約 59。最小像素依 `w_m`：<0.6 m 0.5、0.6–1 m 0.7、1–2 m 1.0、2–3 m 1.5、≥3 m 2.2 px，所以 1.2 m 管約 z17 起是真實寬度、3 m 箱涵約 z16 起。人孔半徑同理（直徑 dd×0.5），最小 1.5 px，z15 起出現，0.6 m 孔蓋約 z19 後是真實大小；圓圈 `pitch-alignment: map` 平貼地面。地圖傾斜時線寬隨透視，只有俯視時精確。

## 硬依賴欄位

- `kind_g`（pipe／manhole）— 子層篩選
- `wd`、`w_m` — 線寬與最小寬度分階；`wd` 不是數字＝管徑未提供（虛線）
- `dd`、`d_m`、`d_src` — 人孔大小與「假設值」標示
- popup：`id`、`shape`、`shape_src`、`form`、`h_m`、`material`、`cls`、`len_m`、`dep_min`、`dep_max`、`date`、`date_kind`、`catch`、`city`、`src`；人孔另有 `cover`、`kind`、`depth_m`、`body_l`、`body_w`、`status`、`survey`、`road`

## 已知不對稱

- 桃園 2021 版有約 1,944 段不在 2024 版，本版沒聯集（未涵蓋）。
- 北市 `date` 是建檔日，不是鋪設日；popup 標「建檔日期」。
- 多孔管涵／箱涵（約 1,000 段）照來源寬度欄畫、不乘孔數；來源寬度可能是單孔寬（例：三孔 寬 1.33 × 高 2.7）。popup 顯示孔數，圖例註明。
