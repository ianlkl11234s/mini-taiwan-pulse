# Changelog

## 2027-01-02 — 下架 GFW 舊版每日船舶圖層

- 資料表自始 0 列；收集器用的 `VESSEL_ID`＋`spatial-aggregation=false` 查詢 GFW 2026-11-03 起不接受。前端移除 `gfwVesselPresence` 與它專用的 hook、loader；其他 GFW 圖層不變。
- 資料表、RPC 與收集器程式保留（pulse-board #385）。

## 2027-01-02 — 下架 AISStream 船舶圖層

- 來源 2026-12-31（UTC）停止服務，站主 2026-12-24 決定下架。前端移除 `aisstreamVessels`；GFW、日本周邊船舶與航港局船舶不變。
- 資料表、RPC 與 S3 原始檔保留，是否刪除另問站主（pulse-board #218）。

## 2026-09-18 — Safe GFW serving repair (local, not deployed)

- Fixed-candidate asset download and SHA/bytes verification before atomic root replacement.
- Shared startup/hourly mirror with OS locking; no whole-history S3 sync.
- Eight-day grace for precise local serving-cache retirement; upstream S3 history remains retained.
- Details: [repair evidence and release gates](./gfw-safe-refresh-2026-09-18.md).

## 2026-08-29 — East Asia v4 formal local root and main-map acceptance

- Removed the DEV shadow selector from the consumer path. The main map now resolves the formal
  schema-4 root at `/global-maritime/gfw-hourly/v4/manifest.json` without query flags or special
  environment variables; v2/v3 remain fail-closed fallback inputs.
- Promoted and installed immutable local candidate v8: 542 artifacts, release manifest 513,811 B,
  SHA `f4f8b650be86fdeaea4d9e355a1d23330496b6b508f26d9c58fe54c16c3cfe19`.
- Browser-accepted the 0.1-degree Grid toggle, opacity, six stable colour bands, time crossfade,
  Dark/Light style reload and a 59/59-member popup. Tracks and Fishing render independently;
  Grid-off removes the URL layer state and changes the group count from 1/6 to 0/6; turning it
  back on restores both. Grid-off leaves Tracks on. Grid and Tracks also render at 390x844.
- Formal Tracks now use fixed-z6 spatial PMTiles and six buckets: Fishing, Cargo, Passenger,
  Carrier, Other and Unknown. The first three default on; Tanker is not a formal v4 bucket and
  Gear/FAD are excluded as non-vessel observations. Fractional ticks interpolate locally and
  clip trails at now without future geometry; formal popup shards are vessel-type/hash namespaced.
  Browser readback returned a complete 2/2 Passenger group and 24-point trail. Formal detail
  context ownership is isolated from the mounted v2/v3 fallback cleanup.
- Grid PMTiles use a bounded 192-tile archive cache with pending-request dedupe. Same-hour ticks
  read 0 additional bytes; hour crossing only loads the new prefetch slot. Fishing uses a safe
  continuous log1p scale and exposes UTC date, unit, version, facets, latest/finalization/revision,
  attribution and model-derived/non-realtime caveats in both legend and popup.
- Final local verification: Mini Taiwan Pulse `83` test files / `819` passed / `1` skipped;
  collector v4 release/daily/monitoring/driver targeted tests `58` passed; TypeScript,
  production build and diff check passed.
- Local HTTP readback passed for root/release JSON, raw gzip SHA/bytes and PMTiles 206 Range.
  Upload, external pull and deploy were not run; migration 379 and the external collector schedule
  are not active, so automatic daily refresh must not yet be claimed.

## 2026-08-28 — East Asia v4 local shadow POC wired into main map

- Added DEV-only `?gfwV4Shadow=1` main-site wiring for independent 0.1-degree hourly Grid,
  selected-day/type-aware Three.js Tracks, and daily Fishing Effort; existing SAR unmatched
  remains the fourth independent layer.
- Preserved production v2/v3 loaders and stripped local shadow assets from production `dist`.
- Browser-verified Grid, Tracks and Fishing popups, including complete 14-field vessel members,
  plus desktop and 390x844 visuals. Upload, pull and deploy were not run.
- Corrected the benchmark after independent review showed the earlier DEFAULT run covered only
  18.7% of points. The bench now exports explicit point/segment coverage, full-scrub peak frame,
  frame-work cost, and null heap unless precise-memory launch evidence is externally attested.
- All-five cold runs fail the day-pack target: JSON RAF/frame-work p95 80.5/72.6ms with 4,022
  peak head overflow; typed-binary 74.4/66.9ms with 4,019 overflow. This opens a local Phase 2
  spatial-shard POC, not production migration.
- Added a DEV-shadow-specific five-bucket legend that discloses the current CARRIER and
  GEAR/OTHER grouping; no production v2/v3 taxonomy was changed.
- Added a v4-only six-step `vessel_count` density scale for the 0.1-degree Grid
  (`1`, `2–3`, `4–7`, `8–15`, `16–49`, `50+`) plus continuous density-based fill/outline
  opacity; production v2/v3 keeps the existing fixed orange fill and 0.24 opacity.
- Replaced v4 hourly PMTiles source churn with a three-slot H/H+1/H+2 ring. Retained hours
  keep their source/tile cache across rollover, H+1 must be first-ready before crossfade, and
  the popup hit layer reuses the dominant ring source instead of downloading a duplicate archive.
- The localhost-only shadow used an intermediate DEV tile bridge during the POC. The 2026-08-29
  formal local root supersedes that runtime path with canonical immutable PMTiles Range reads.

## 2026-08-26 — localhost production release proxy

- Vite dev 預設以同源 `/global-maritime/gfw-hourly` proxy 讀公開 production release；只有
  `VITE_GFW_HOURLY_USE_LOCAL_POC=true` 才改讀 local POC fixture。
- DEV 刻意忽略 `VITE_GLOBAL_MARITIME_CDN_BASE`，避免 localhost 繞過 proxy 後遭 CORS
  阻擋；proxy 不轉送 cookie／authorization，並保留 PMTiles Range request。
- `gis-up` 的 Mini Taiwan Pulse 啟動分支明確設定 v3 shadow flag，讓 6002 與目前
  production full-fidelity path 對齊；其他 GIS 專案不受影響。

## 2026-08-26 — GFW full-fidelity v3 shadow (not deployed)

- 完成 v3 full-fidelity collector/frontend contract、strict count/detail/frame validation、PMTiles
  grid cross-fade、truthful short frame trail、lazy full-member popup、date notices、legend/semantic caveats。
- migration 376 與 audit migration 377 已套用 production。
- 已生成 2026-08-15..21 UTC shadow assets：1,426,359 points、226,830 features、
  64,051 vessels、168,936 segments、57,894 singleton nodes、1,105,448 grid cells、SAR 0，約 995 MB。
- production S3/Supabase full audit 已完成：schema3/full_fidelity shadow root release
  2026-08-21 root bytes/hash 一致；run e00 succeeded/is_current schema3 shadow，3,311 assets/counters
  一致；S3 HEAD 3,311/3,311，missing/head_errors/bytes/SHA mismatches 全 0、timed_out=false。
- push、deploy 與 browser 驗收仍未完成。Canonical S3 v2
  release 2026-08-20 未切換，仍是 rollback path。
- 不將 grid footprint、hourly center、或 segment 內插位置描述為原始 AIS 精確位置、
  官方格界或實際航道。

## 2026-08-24

- 新增 AISStream 船舶 layer：viewport bounds + 30 分鐘 current RPC、cyan circle、popup/legend。
- 新增 GFW vessel presence layer：每日／延遲 current RPC、amber circle、獨立 popup/legend。
- 新增 `全球海事 Global Maritime` 世界 tab 主題；兩層預設關閉。
- 明確記錄 GFW token 尚未取得，且目前不宣稱暗船或 SAR unmatched。

## 2026-08-25

- 新增 local-only `gfwHourlyGrid` 主站圖層：跟隨全域時間軸，以 UTC 小時載入固定 GFW HIGH 格網。
- 圓大小與 count label 表示同格船數；popup 顯示該格完整船舶清單，明示格網中心不是原始 AIS 精確座標。
- 完整 7 日 exporter 輸出 168 hour partitions；artifact gitignored 並由 production build 移除。
- GFW SAR unmatched live schema probe 已通過；新增獨立 `gfwDarkVessels` toggle，依 exact UTC hour 載入，明示 HIGH grid center 與「非違法／非確認關 AIS」，不與 presence 混合。
- 新增 local-only `gfwHourlyTracks` 主站圖層：schema v2 `observed_times` 守門、全域時間軸、0.5/1/2/3h 短拖尾、Ships 六類分色、line/endpoint popup、最新完整 UTC 日通知與近似語意圖例。
- GFW 航跡前端改讀 release manifest 與單 UTC 日 partition；支援 daily cache、失敗重試、跨日 stale-response 防護與超出範圍清空，移除七日單檔 runtime 依賴。
- 航跡維持純 Mapbox GeoJSON POC，不跨 exporter segment、不與 AISStream current 跨延遲 gap 連線；PMTiles 延至效能階段。
- 航跡改為 100ms timeline tick 更新，同 segment 相鄰 hourly observations 以時間比例線性內插船頭與拖尾邊界；不使用 Catmull-Rom、不跨 gap/speed split、不在 segment 外外插。
- runtime popup properties 新增 `selected_time` 與 `interpolated`，內插位置仍明示為動畫估計，不當作 GFW 觀測。
- Production 改用同域 `/global-maritime/gfw-hourly/manifest.json` unified v2；env 僅作可選 CDN override。Tracks 每次只載一 UTC day，grid/dark 只載 exact UTC hour。
- 部署管線補 GFW prefix S3 pull 與 6h refresh，release assets 先落地再原子切 root manifest；nginx root 60s/SWR300，release 7d immutable。
