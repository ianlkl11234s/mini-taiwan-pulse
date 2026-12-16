# Handoff — 日本水資源

> 上游 `taipei-gis-analytics/docs/handoff/jp-water.md`（第一批交付歷史，私人圖層依下方 2026-09-19 修訂與現行權限規則，舊授權不延用）。

## Immutable artifact contract

Root pointer：`public/world/jp_water/release.json`，前端 URL 為 `/world/jp_water/release.json`。
每個 release 的 asset 只能置於 `public/world/jp_water/releases/<release>/<layer>.geojson` 或 `.pmtiles`；不可 wildcard 掃描目錄。`release.json` 必須是：

```json
{
  "contract_version": 1,
  "release": "YYYYMMDD-or-immutable-id",
  "assets": [{
    "key": "jpWaterLakes", "format": "geojson", "path": "releases/<release>/jpWaterLakes.geojson",
    "bytes": 1, "sha256": "64 lower-case hex", "year": "2005",
    "source_url": "https://…", "license": "source-specific license", "coverage": "Japan",
    "geometry_role": "polygon", "status": "published"
  }]
}
```

PMTiles asset 另必填 `source_layer`。每個 asset 的 `geometry_role` 必須與 `src/data/jpWaterTypes.ts` 固定契約相同；缺 `year/source_url/license/coverage`、`bytes/SHA-256`、release 路徑，或 `HOLD/local_only`，loader 一律拒絕，不得當作空圖層成功。

`status: "published"` 僅表示該 immutable artifact 被目前 release allowlist 選中；單獨存在時不是 S3 upload、checksum readback、container pull、HTTP Range、deployment 或 browser production 證據，這些須各自記錄。

### License gate

國土數値情報舊利用約款（[agreement_02 §1](https://nlftp.mlit.go.jp/ksj/other/agreement_02.html)）排除非商業的複製物再配布。因此 W01、W05、P21、P22 的衍生 vector 不得進 `/world/jp_water/release.json` 或 public allowlist，即使本次產品預期非商用也不能推定可公開再散布。型別保留其契約，loader 也會拒絕它們；若要本機研究預覽，須走明確的 `local_only` 路徑，不能把它標為 `published`。W09、經核實條款的高松、橫濱與環境省水質站才是 public candidate，仍須逐 release 驗證 license。

## Properties required for popup / provenance

每個 feature 至少保留 `name`、`source_year`、`source_url`、`license`、`entity_role`；asset metadata另含`coverage`、`geometry_role`。有值才帶：`operator`、`facility_category`、`capacity`、`capacity_unit`、`water_system`、`station_id`、`observation_kind`。未知使用 `null`，不可填 `0` 或推測。P21 的泵場與管理中心不可標成淨水場；P22 必須保留處理廠/泵場分類。quality station 是 2024 站表（12,274 raw、9,831 distinct、2,443 source duplicates），不能顯示成濃度；其 public candidate 條款需引用環境省 PDL1.0。橫濱站表未註 data time，URL 2024-07-05 不是觀測月份；2026-03 必須只寫在獨立觀測 artifact metadata。

## Current gates

- 半田CRS已由官方XML及同包WKT確認EPSG:6675；24104為管渠記號背景21,223點（不是24,104筆），排除。9個實體層已本地整理，雨/污重複幾何用途標unknown/shared；尚未接線。
- 横浜 55 水位站與 2026-03 472,507 筆觀測為不同 grain；站點與觀測序列不可互相替代。
- 所有 KSJ 歷史範圍需在 release 中明示年份、coverage、license 與 historical 狀態。

## 2026-09-18 本地瀏覽器證據

Chrome + Vite 3742：四層實際渲染及點擊popup通過，樣本為琵琶湖2005、水質站Ｎｏ．１９（2024，台帳非測值）、橫濱トーヨー橋（台帳年份未註）、高松旧御殿水源地（水道資料館）。湖泊分享網址重載保留layer並渲染；79 tests含URL round-trip。非production證據。

## 2026-09-18 production evidence

- Zeabur deployment `6aace0570f50de6ff52c3469` completed at `2026-09-18T07:01:08.039Z`, status `RUNNING`, from master commit `5fdde19d0af1e73492f9acdb6b52c867ac4a3a96`: [receipt](./evidence/production-deployment.json).
- Production root and all four assets returned HTTP 200 with expected SHA-256, byte size, and feature count: [readback](./evidence/production-readback.json). This verifies the published payload rather than only the release allowlist.
- Native Chrome via CUA verified the Japan entry point「水資源 1/4」、four toggles, and「水資源靜態資料」catalog group; it also rendered actual geometries and verified click popup, source attribution, license, and URL selection for 琵琶湖、上野、トーヨー橋、旧御殿水源地. The removed processing field remains absent: [browser receipt](./evidence/production-browser.json). Physical mobile-device evidence remains absent.

## 2026-09-18 national extension handoff

The nationwide extension is local-only against analytics commit `1e90db6c`; it must not be mistaken for the four released layers above. DEV defaults to `http://127.0.0.1:3744/` (override `VITE_JP_WATER_LOCAL_BASE_URL`) and preflights Range `bytes=0-126` for status 206 and 127 returned bytes. When CORS exposes `Content-Range`, its total must match the contract; some local servers omit `Access-Control-Expose-Headers`, so an unreadable header is not treated as a corrupt archive. In every case the browser then reads the complete archive and verifies exact bytes plus SHA-256. `water.pmtiles` is 85,597,875 bytes / `dd82b5f53b95e544182c11400dc6dac17a8455bab150b0509df909c1848737da`; `extra-water.pmtiles` is 31,656,052 bytes / `e41775f0ae3d33c04866896b0002002d20338937d11f124c51461017409a5bf9`. Production rejects this local path rather than silently using localhost.

Facility detail is explicit rather than inferred in the UI. Supply points carry a conservative category derived from Japanese P21 facility names (`classification_basis=name_pattern`); 544 unmatched points remain `unclassified_supply_facility`. Sewer points use the original P22a/P22b source subtype (`classification_basis=source_subtype`) to distinguish 3,539 pump stations from 2,185 treatment facilities. Legend and popup show the category and its basis so this classification is not mistaken for a uniform source field.

Historical release gate (superseded on 2026-09-19): the eight PMTiles-backed national research layers were omitted from the production catalog and masked by the host. The owner-only private publication contract below replaces that UI mask: the catalog now shows locked entries to every visitor, while only the fixed owner account can obtain archive bytes through the authenticated Range API. The four previously released GeoJSON layers and the external official flood background remain public.

The vector source-layers are `dams`, `rivers`, `supply`, `supply_areas`, `sewer`, `groundwater`, `nilim`, and `agri`; common properties are `name`, `source_id`, `source`, `year`, `role`, optional core `operator`, and extra `caveat`. Supply/sewer points additionally carry `facility_category`, `facility_category_label`, `classification_basis`, `classification_match`, and `water_system`. `source_id` is source/version scoped, not an entity ID. Flood raster is `https://disaportaldata.gsi.go.jp/raster/01_flood_l2_shinsuishin_data/{z}/{x}/{y}.png` (z2–17); source and terms are GSI Disaster Portal, with the official legend at `https://disaportaldata.gsi.go.jp/hazardmap/copyright/img/shinsui_legend3.png`.

Local browser acceptance at `2026-09-18`: the Japan sidebar showed `8 / 13` with all eight new vectors enabled, both archives cleared loading without console warning/error, and the map rendered the combined nationwide view. A dam popup showed the 2014/source-scoped identity; an agricultural pond popup showed datum uncertainty and the preserved 4,284 same-coordinate rows. The optional flood background rendered over Tokyo with the official legend, source, terms, and the non-realtime/coverage warning. A 390×844 emulated viewport exposed the full water list and kept the flood legend accessible. This is local browser evidence only, not physical-device, deployment, CDN, or production evidence.

Local browser acceptance at `2026-09-19`: `water.pmtiles` passed exact Range 206 / 127 bytes and full asset SHA preflight. The sewer view visibly used separate blue/purple categories and popup selection verified `池添ポンプ場` as P22a pump plus `峡東浄化センター` as P22b treatment. The supply view showed all seven legend categories and popup selection verified `北ポンプ場`, its `ポンプ場` name match, water system, 2010 year, source-scoped ID, and new asset SHA. Browser console warning/error remained empty. This is local Vite evidence only.

## 2026-09-19 owner-only private publication contract

The eight national vector layers no longer depend on a public CDN or a DEV localhost URL. They use two exact same-origin endpoints only:

- `/api/private-research/jp-water/water`
- `/api/private-research/jp-water/extra-water`

The production objects live in the dedicated `migu-private-research-ap-southeast-2` bucket with all four S3 Public Access Block controls enabled, BucketOwnerEnforced ownership, AES256 server-side encryption, and versioning. Keys are immutable and private: `private-research/jp-water/<sha256>/<filename>`. They are not included in `public/`, `/data`, the public deploy-assets sync, URL share state, embed, snapshot, or replay allowlists. Nginx proxies only the two exact archive names to the loopback sidecar and has no static/SPA fallback.

Every access probe, HEAD, and Range request carries the current Supabase bearer token. The sidecar calls Supabase `getUser`, accepts only the fixed owner account, requires a JWT `session_id`, checks the persistent revocation denylist, caps one Range at 8 MiB, and returns only HTTP 206 after exact SHA-256/bytes/ETag verification. Responses use `Cache-Control: private, no-store`; unauthorized/unknown paths fail closed. Logout revokes the shared private-research session before clearing local auth. A 401/403 removes the Mapbox source, all eight private layers, and any selected private feature.

The UI tier/lock is only a usability boundary; the sidecar is the security boundary. A fixed owner account does not make credential sharing technically impossible, so the operating rule remains: do not share the owner Google account or bearer token. This design substantially limits third-party access but does not itself resolve source-licence interpretation.

Release evidence stays separated: code/tests, private bucket upload, authenticated Range readback, anonymous/other-account denial, deployment, and production browser acceptance are distinct gates. Do not claim the private data is live until all gates have receipts.

Local owner acceptance at `2026-09-19`: the authenticated owner unlocked the eight private catalog entries and rendered nationwide supply and sewer points through the same-origin Range API. The supply legend showed seven conservative categories, and a popup identified `野尻浄水場` as a name-pattern-derived treatment plant with its 2010/P21/source-scoped identity. The sewer legend separated P22a/P22b; a popup identified `鴨川中ポンプ場` as a P22a pump station with its 2012/P22/source-scoped identity. Browser warning/error logs were empty. Logging out removed the private layer, URL selection, popup, and data immediately. This is local browser evidence, not production acceptance.

Private object acceptance at `2026-09-19`: both immutable objects were uploaded to the dedicated bucket. S3 HEAD returned the exact contract bytes, SHA-256 checksums, AES256 encryption, and matching `sha256` metadata. Independent full downloads reproduced both contract hashes; a credentialed `bytes=0-126` request returned exactly 127 bytes and the correct total, while both unsigned object URLs returned HTTP 403. Production sidecar readback remains a separate post-deployment gate.

## 2026-09-29 owner-only reinstated

- The eight national keys were removed from `RELEASE_HOLD_LAYERS` (added 2026-09-22 in `26344de7`, which locked them for the owner too). They now follow the soil-liquefaction / BSS-bridge owner-only pattern documented on `RELEASE_HOLD_LAYERS` in `src/components/sidebar/layerCatalog.ts`: KSJ reuse terms still forbid public redistribution, but owner-gated research use is allowed by the owner's decision.
- Unchanged boundaries: keys stay in `GATED_LAYERS` (lock UI, no URL restore, no embed), manifest topics keep `OWNER_ONLY`, the sidecar verifies the fixed owner on every Range request, and nginx exposes only the two exact archive names. `src/data/__tests__/jpWaterOwnerGate.test.ts` pins these memberships.
- Production evidence at merge time: unauthenticated `/api/private-research/jp-water/{water,extra-water}` return 401 (the family is warm; a failed warmup would return 503), other paths under the prefix return 404. Owner browser acceptance on production is a separate pending gate.
