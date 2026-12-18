#!/bin/bash
# 上傳大型資料檔到 S3 deploy-assets/
# 從 .env 讀取 S3 credentials
if [ -f .env ]; then
  export AWS_ACCESS_KEY_ID=$(grep '^S3_ACCESS_KEY=' .env | cut -d'=' -f2)
  export AWS_SECRET_ACCESS_KEY=$(grep '^S3_SECRET_KEY=' .env | cut -d'=' -f2)
  export AWS_DEFAULT_REGION=$(grep '^S3_REGION=' .env | cut -d'=' -f2)
fi

BUCKET=$(grep '^S3_BUCKET=' .env | cut -d'=' -f2 || echo "migu-gis-data-collector")
PREFIX="deploy-assets"

# 靜態資料 Cache-Control 政策（與 worker.js 的 ccMap（原 nginx.conf `map $uri $static_cache_control`）同一套規則）：
#   可變指標（*manifest*.json、*_current.*）   → 300s + must-revalidate
#   檔名含 _YYYYMMDD 或 .<hex8+>.<ext> 雜湊     → 一年 immutable
#   其他未版本化資料                            → 1 天
# 注意：正式站 nginx 讀的是 pull 到 /data 的檔案，S3 metadata 不會被轉發；
# 這裡設定是為了讓直讀 S3/CDN 的路徑與 nginx 行為一致。
cache_control_for() {
  local name="$1"
  if [[ "$name" =~ manifest[^/]*\.json$ ]] || [[ "$name" =~ _current\.[^/]+$ ]]; then
    echo "public,max-age=300,must-revalidate"
  elif [[ "$name" =~ _(19|20)[0-9]{2}(0[1-9]|1[0-2])(0[1-9]|[12][0-9]|3[01])([^0-9/][^/]*)?$ ]] \
    || [[ "$name" =~ \.[0-9a-f]{8,}\.[a-z0-9.]+$ ]]; then
    echo "public,max-age=31536000,immutable"
  else
    echo "public,max-age=86400"
  fi
}

# public/ 結構 2026-04 後已分子目錄（geo/、h3/），但 S3 維持扁平檔名
# 上傳時 basename 會自動剝掉 geo/、h3/ 前綴
FILES=(
  "public/aviation_data.json"
  "public/ship_data.json"
  # 2026-09-30 停止部署 provincial_road.geojson：前端已改走 geo/provincial_road.pmtiles，src 零引用
  # 2026-09-30 停止部署 national_highway.geojson：前端已改走 geo/national_highway.pmtiles，src 零引用
  # 2026-09-30 停止部署 bus_stations_city.geojson：前端已改走 geo/bus_stations_city.pmtiles，src 零引用
  "public/geo/bus_stations_intercity.geojson"
  "public/geo/bike_stations.geojson"
  "public/geo/cycling_routes.geojson"
  "public/geo/freeway_congestion.geojson"
  "public/geo/weather_stations.geojson"
  "public/temperature_grid.json"
  "public/h3/h3_demographics_res8.json"
  "public/h3/h3_population_res8.json"
  # geo/schools.geojson 已於 2026-08-09 退役 —— schools 圖層搬進教育主題後
  # sourceUrl 改指 ./education/schools.geojson，走 deploy-assets/education/ 鏡像子前綴
  "public/geo/convenience_stores.geojson"
  "public/geo/active_faults.geojson"
)

for f in "${FILES[@]}"; do
  name=$(basename "$f")
  if [ ! -f "$f" ]; then
    echo "Skipping $name (file not found: $f)"
    continue
  fi
  echo "Uploading $name..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/$name" --region ap-southeast-2
done

# Japan medical: use publish-jp-medical-assets.py with its exact publication plan.
# Deliberately excluded from this broad uploader; current must be published last.

# Network Structures files have versioned names; the scoped publisher verifies hashes
# and refuses to replace a different object at the same key.
# For this release use publish-network-structures.py instead of uploading unrelated data.
NETWORK_STRUCTURE_FILES=(
  "public/network_structures/osm_bridge_carriers_20260906.pmtiles"
  "public/network_structures/osm_bridge_footprints_20260906.pmtiles"
  # §3.8 V-1：z7 起重切檔（舊檔不刪）
  "public/network_structures/osm_bridge_footprints_20260906_v2.pmtiles"
  # §3.8 V-5：橋梁輪廓代表點檔
  "public/network_structures/osm_bridge_footprints_20260906_v2_points.pmtiles"
  "public/network_structures/official_bridges_new_taipei_20260906.pmtiles"
  "public/network_structures/bridge_comparison_new_taipei_20260906.pmtiles"
  "public/network_structures/tainan_bridge_inspections_20260924.pmtiles"
  "public/network_structures/official_bridges_hsinchu_20260924.pmtiles"
  "public/network_structures/taipei_road_tunnels_20260924.pmtiles"
  "public/network_structures/tainan_road_tunnels_20260924.pmtiles"
  "public/network_structures/changhua_traffic_signals_20260924.pmtiles"
)
for f in "${NETWORK_STRUCTURE_FILES[@]}"; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  # Existing releases remain immutable; publish-network-structures.py handles readback.
  if aws s3api head-object --bucket "$BUCKET" --key "$PREFIX/network_structures/$name" >/dev/null 2>&1; then
    echo "Skipping existing network_structures/$name (verify with scoped publisher)"
    continue
  fi
  aws s3api put-object --bucket "$BUCKET" --key "$PREFIX/network_structures/$name" \
    --body "$f" --if-none-match '*' --content-type application/vnd.pmtiles \
    --cache-control "$(cache_control_for "$name")" --region ap-southeast-2 || exit 1
done

# 2026-09-30：前端已改走 PMTiles、src 零引用的 geo/ 扁平 GeoJSON（glob 會誤傳，故明列跳過；本機檔與 S3 既有物件不動）
UNUSED_GEO_GEOJSON=" water_flood_extreme.geojson water_reservoirs.geojson water_rivers.geojson water_river_polygons.geojson water_canals.geojson fire_hydrants.geojson medical_clinics.geojson medical_pharmacies.geojson medical_aed.geojson medical_ltc.geojson "
is_unused_geo_geojson() { case "$UNUSED_GEO_GEOJSON" in *" $1 "*) return 0 ;; *) return 1 ;; esac; }

# 水資源圖層：glob 動態上傳 public/geo/water_*.geojson
# 新增 water 圖層時不用改本腳本，export 完直接跑 upload 即可
shopt -s nullglob 2>/dev/null || true
for f in public/geo/water_*.geojson; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  is_unused_geo_geojson "$name" && { echo "Skipping $name (unused legacy geojson)"; continue; }
  echo "Uploading $name (water glob)..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/$name" --region ap-southeast-2
done

# 水利 PMTiles 向量切片：glob 動態上傳 public/geo/water_*.pmtiles（扁平，同 water geojson 慣例）
# S3 物件預設支援 byte-range，nginx /geo/ 直送即可
for f in public/geo/water_*.pmtiles; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  echo "Uploading $name (water pmtiles glob)..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/$name" --region ap-southeast-2
done

# PT-1 批次 PMTiles（geo 子目錄）：上傳到 deploy-assets/geo/ 鏡像子前綴。
# ⚠️ 為何不上扁平根（2026-07-04 修 13 層 404 教訓）：
#   pull 端 /data/geo/ 用 include-filter 只挑既有扁平 geojson 檔名，扁平根的新 pmtiles
#   挑不進 /data/geo/，反被 fire 的 *.pmtiles glob 誤抓進 /data/fire/ → 前端 /geo/*.pmtiles 404。
#   改走 deploy-assets/geo/ 鏡像後，pull 端 `aws s3 sync $S3/geo/ → /data/geo/` 整夾同步，nginx /geo/ 直送。
# 涵蓋 national_highway / provincial_road / bus_stations_city / fire_hydrants / medical_{clinics,pharmacies,aed,ltc} + water_*。
for f in public/geo/*.pmtiles; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  echo "Uploading geo/$name (pmtiles mirror)..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/geo/$name" --region ap-southeast-2
done

# 公共生活與韌性系統：鏡像子前綴。GeoJSON 與 PMTiles 同一契約，
# 小檔仍可在 dist fallback；上傳後生產環境優先讀 /data/public_life/。
for f in public/public_life/*.geojson public/public_life/*.pmtiles; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  echo "Uploading public_life/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/public_life/$name" --region ap-southeast-2 \
    --cache-control "$(cache_control_for "$name")"
done
# agriculture / forestry 的 PMTiles 改由下方 AGRI_FILES / FOREST_FILES 明確清單上傳到各自鏡像子前綴

# 消防圖層：glob 動態上傳 public/geo/fire_*.geojson（同 water 慣例）
# 新增 fire_xxx.geojson 不用改本腳本，export 完直接跑 upload 即可
for f in public/geo/fire_*.geojson; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  is_unused_geo_geojson "$name" && { echo "Skipping $name (unused legacy geojson)"; continue; }
  echo "Uploading $name (fire glob)..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/$name" --region ap-southeast-2
done

# 醫療 GeoJSON：glob 動態上傳 public/geo/medical_*.geojson
for f in public/geo/medical_*.geojson; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  is_unused_geo_geojson "$name" && { echo "Skipping $name (unused legacy geojson)"; continue; }
  echo "Uploading $name (medical glob)..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/$name" --region ap-southeast-2
done

# 消防等時圈 PMTiles 向量切片（public/fire/*.pmtiles）
# Mapbox 用 HTTP Range Request 載瓦片 → S3 物件預設支援 byte-range，nginx 配 /fire/ 直送即可
for f in public/fire/*.pmtiles; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  echo "Uploading $name (pmtiles)..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/$name" --region ap-southeast-2
done

# 淹水感測 isochrone PMTiles（floodSensorIsochrone layer 使用，雙北試做版）
# 走 deploy-assets/flood/ 子前綴 — 對應 mini-taiwan-pulse public/flood/
for f in public/flood/*.pmtiles; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  echo "Uploading flood/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/flood/$name" --region ap-southeast-2
done

# 醫療圖層：上傳到 deploy-assets/medical/ 子前綴（鏡像結構，pull 端整夾 sync）
for f in public/medical/*.pmtiles; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  echo "Uploading medical/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/medical/$name" --region ap-southeast-2
done

# 農業圖層：上傳到 deploy-assets/agriculture/ 子前綴（鏡像結構，pull 端整夾 sync）
# 與 fire 的扁平 *.pmtiles 分流，避免 pull 的 fire pmtiles glob 誤抓。
# 範圍由本清單控制：要排除某層就把它移出 AGRI_FILES 即可（不上傳 = 該層不上線）。
AGRI_FILES=(
  "public/agriculture/ftw_fields_2025.pmtiles"
  "public/agriculture/crop_suitability_132.pmtiles"
  "public/agriculture/soil_map_national.pmtiles"
  "public/agriculture/soil_fertility_grid_250m.pmtiles"
  # §3.8 V-1：z7 小檔（原檔 z8 起）
  "public/agriculture/soil_fertility_grid_250m_z7.pmtiles"
  "public/agriculture/leisure_farm_zones_2025.pmtiles"
  "public/agriculture/rural_regen_communities_2025.pmtiles"
  # §3.8 V-5 代表點檔（點／面切換；nginx /agriculture/ 是純 volume，不上傳就 404）
  "public/agriculture/ftw_fields_2025_points.pmtiles"
  "public/agriculture/crop_suitability_132_points.pmtiles"
  "public/agriculture/soil_map_national_points.pmtiles"
  "public/agriculture/leisure_farm_zones_2025_points.pmtiles"
  "public/agriculture/rural_regen_communities_2025_points.pmtiles"
  "public/agriculture/eco_network_zones_points.pmtiles"
  "public/agriculture/agriculture_pois.geojson"
  "public/agriculture/agri_wholesale_market_companies.geojson"
  # 2026-09-30 停止部署 agriculture/agri_retail_companies.geojson（前端走 .pmtiles，src 零引用）
  # 2026-09-30 停止部署 agriculture/produce_wholesale_companies.geojson（前端走 .pmtiles，src 零引用）
  # 2026-09-30 停止部署 agriculture/farm_roads.geojson（前端走 .pmtiles，src 零引用）
  # 2026-09-30 停止部署 agriculture/eco_network_zones.geojson（前端走 .pmtiles，src 零引用）
  # 🐷 畜牧 Livestock（靜態點層，去日期穩定檔名）
  # ⚠️ owner-gated：livestock_farms.geojson / slaughterhouses.geojson 已改走 owner-only RPC，
  #    刻意不上傳（斷 prod 供應）；本地 public/ 檔案保留不刪。見 docs/features/owner-gated-layers。
  "public/agriculture/feed_factories.geojson"
  "public/agriculture/livestock_markets.geojson"
  # PT-1 PMTiles（前端 sourceUrl 已切 .pmtiles；geojson 保留但未使用）
  "public/agriculture/agri_retail_companies.pmtiles"
  "public/agriculture/produce_wholesale_companies.pmtiles"
  "public/agriculture/farm_roads.pmtiles"
  "public/agriculture/eco_network_zones.pmtiles"
)
for f in "${AGRI_FILES[@]}"; do
  name=$(basename "$f")
  if [ ! -f "$f" ]; then
    echo "Skipping agriculture/$name (file not found: $f)"
    continue
  fi
  echo "Uploading agriculture/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/agriculture/$name" --region ap-southeast-2
done

# 🏢 工商登記 Business Registry：dated filename 視為 immutable release asset。
# 同名 S3 object 若內容相同就跳過（讓整支部署腳本可安全重跑）；內容不同才拒絕覆寫。
# 新月份應產生新檔名並另開前端 PR 切換 URL。
# 2026-09-30：舊版資產（前端已切 _r2／_allzoom，src 零引用）不再部署；本機檔與 S3 既有物件不動。
# 2026-09-30（#467 後）：buffer-64 的 *_allzoom.pmtiles 已被 *_allzoom_b8.pmtiles 取代，同樣不再部署。
BUSINESS_REGISTRY_LEGACY=" company_points_202608.pmtiles company_capital_grid_202608.pmtiles regulated_facilities_20260818.pmtiles factory_locations_202606.pmtiles common_registration_addresses_202608.geojson factory_locations_202606_allzoom.pmtiles manufacturing_company_points_202608_allzoom.pmtiles regulated_facilities_20260818_allzoom.pmtiles "
for f in public/business_registry/*.geojson public/business_registry/*.pmtiles public/business_registry/*.json; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  case "$BUSINESS_REGISTRY_LEGACY" in *" $name "*) echo "Skipping legacy business_registry/$name"; continue ;; esac
  key="$PREFIX/business_registry/$name"
  local_sha256=$(openssl dgst -sha256 "$f" | awk '{print $NF}')
  if aws s3api head-object --bucket "$BUCKET" --key "$key" --region ap-southeast-2 >/dev/null 2>&1; then
    remote_sha256=$(aws s3api head-object --bucket "$BUCKET" --key "$key" --region ap-southeast-2 \
      --query 'Metadata.sha256' --output text)
    if [ "$remote_sha256" = "$local_sha256" ]; then
      echo "Skipping immutable business_registry/$name (same SHA-256)"
      continue
    fi

    # 相容舊版腳本已上傳、但尚未帶 sha256 metadata 的單段物件。
    remote_etag=$(aws s3api head-object --bucket "$BUCKET" --key "$key" --region ap-southeast-2 \
      --query 'ETag' --output text | tr -d '"')
    local_md5=$(openssl dgst -md5 "$f" | awk '{print $NF}')
    if [ "$remote_etag" = "$local_md5" ]; then
      echo "Skipping immutable business_registry/$name (same legacy ETag)"
      continue
    fi

    echo "Refusing to overwrite immutable business_registry/$name (checksum differs)" >&2
    exit 1
  fi
  echo "Uploading business_registry/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$key" --region ap-southeast-2 \
    --cache-control "public,max-age=31536000,immutable" \
    --metadata "sha256=$local_sha256"
done

# 🏭 產業園區 Industrial Zone：dated filename 視為 immutable release asset。
for f in public/industrial_zone/*.pmtiles; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  key="$PREFIX/industrial_zone/$name"
  local_sha256=$(openssl dgst -sha256 "$f" | awk '{print $NF}')
  if aws s3api head-object --bucket "$BUCKET" --key "$key" --region ap-southeast-2 >/dev/null 2>&1; then
    remote_sha256=$(aws s3api head-object --bucket "$BUCKET" --key "$key" --region ap-southeast-2 \
      --query 'Metadata.sha256' --output text)
    if [ "$remote_sha256" = "$local_sha256" ]; then
      echo "Skipping immutable industrial_zone/$name (same SHA-256)"
      continue
    fi
    remote_etag=$(aws s3api head-object --bucket "$BUCKET" --key "$key" --region ap-southeast-2 \
      --query 'ETag' --output text | tr -d '"')
    local_md5=$(openssl dgst -md5 "$f" | awk '{print $NF}')
    if [ "$remote_etag" = "$local_md5" ]; then
      echo "Skipping immutable industrial_zone/$name (same legacy ETag)"
      continue
    fi
    echo "Refusing to overwrite immutable industrial_zone/$name (checksum differs)" >&2
    exit 1
  fi
  echo "Uploading industrial_zone/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$key" --region ap-southeast-2 \
    --cache-control "public,max-age=31536000,immutable" \
    --metadata "sha256=$local_sha256"
done

# ⛰️ 災害 Hazards 大檔：年度全島崩塌地 PMTiles（107MB，gitignored）。dated filename 視為 immutable
# release asset：同 SHA-256 略過、不同則拒絕覆寫（不動既有物件）。小檔（山域事故、大規模崩塌潛勢區／
# 影響範圍 GeoJSON、省道歷史災情 PMTiles）全 git 管理走 dist fallback，不在此上傳。
for f in public/hazards/landslide_annual_swcb_*.pmtiles; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  key="$PREFIX/hazards/$name"
  local_sha256=$(openssl dgst -sha256 "$f" | awk '{print $NF}')
  if aws s3api head-object --bucket "$BUCKET" --key "$key" --region ap-southeast-2 >/dev/null 2>&1; then
    remote_sha256=$(aws s3api head-object --bucket "$BUCKET" --key "$key" --region ap-southeast-2 \
      --query 'Metadata.sha256' --output text)
    if [ "$remote_sha256" = "$local_sha256" ]; then
      echo "Skipping immutable hazards/$name (same SHA-256)"
      continue
    fi
    echo "Refusing to overwrite immutable hazards/$name (checksum differs)" >&2
    exit 1
  fi
  echo "Uploading hazards/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$key" --region ap-southeast-2 \
    --cache-control "public,max-age=31536000,immutable" \
    --metadata "sha256=$local_sha256"
done

# 🛕 宗教 Religion：上傳到 deploy-assets/religion/ 子前綴（鏡像結構，pull 端整夾 sync）
# 目前 6 個檔都在 git（<5MB）走 dist，此處上傳是為了與其他主題同構 + 日後改走 S3 時零改動
for f in public/religion/*.geojson public/religion/*.pmtiles; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  echo "Uploading religion/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/religion/$name" --region ap-southeast-2
done

# ⚰️ 殯葬 Funeral：上傳到 deploy-assets/funeral/ 子前綴（鏡像結構，pull 端整夾 sync）
# 5 個檔共 5.77MB 都在 git 走 dist，此處上傳是為了與其他主題同構 + 日後改走 S3 時零改動
for f in public/funeral/*.geojson public/funeral/*.json public/funeral/*.pmtiles; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  echo "Uploading funeral/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/funeral/$name" --region ap-southeast-2
done

# 🤝 社福長照 Welfare：上傳到 deploy-assets/welfare/ 子前綴（鏡像結構，pull 端整夾 sync）
# 9 個 GeoJSON 共 5.4MB 都在 git 走 dist，此處上傳是為了與其他主題同構 + 日後改走 S3 時零改動
for f in public/welfare/*.geojson; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  echo "Uploading welfare/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/welfare/$name" --region ap-southeast-2
done

# 🏟️ 運動場館 Sports：上傳到 deploy-assets/sports/ 子前綴（8.4MB 靜態 GeoJSON，去日期穩定檔名）
# 5 sublayer 前端共用此檔 + layer filter。加新檔（如統計 JSON）免改本腳本。
for f in public/sports/*.geojson public/sports/*.json; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  echo "Uploading sports/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/sports/$name" --region ap-southeast-2
done

# 🎓 教育 Education（第 38 主題）：上傳到 deploy-assets/education/ 子前綴（鏡像結構，pull 端整夾 sync）
# schools.geojson 2.5MB（6 個點層共用 + layer filter）＋ campus_polygon.pmtiles 4.4MB，
# 兩者皆 gitignore 純走 S3。⚠️ 不沿用舊的 geo/schools.geojson 扁平根寫法（新主題一律鏡像子前綴）。
for f in public/education/*.geojson public/education/*.pmtiles; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  echo "Uploading education/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/education/$name" --region ap-southeast-2
done

# 防空避難 §3.8 V-1：z7 起重切檔 civil_defense_shelters_v2（舊檔不刪；pull 端 police_justice/ 整夾 sync）
for f in public/police_justice/civil_defense_shelters/civil_defense_shelters_v2.pmtiles; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  echo "Uploading police_justice/civil_defense_shelters/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/police_justice/civil_defense_shelters/$name" --region ap-southeast-2
done

# 林業圖層：上傳到 deploy-assets/forestry/ 子前綴（鏡像結構，pull 端整夾 sync）
# 包含 12 個原始 GeoJSON / PMTiles + 3 個衍生分析 GeoJSON（D1-D3 ETL 產出）
FOREST_FILES=(
  "public/forestry/national_forest_compartments.geojson"
  "public/forestry/national_forest_compartments.pmtiles"
  "public/forestry/forest_reserve.pmtiles"
  # 2026-09-30 停止部署 forestry/forest_roads.geojson（前端走 .pmtiles，src 零引用；本機檔保留）
  "public/forestry/forest_roads.pmtiles"
  "public/forestry/forest_recreation_areas.geojson"
  "public/forestry/forestry_treatment_works.geojson"
  "public/forestry/mountain_trail_signs.geojson"
  "public/forestry/mountain_signal_points.geojson"
  "public/forestry/forest_education_centers.geojson"
  "public/forestry/mountain_huts.geojson"
  "public/forestry/wildlife_distribution_3rd.geojson"
  "public/forestry/dam_lakes_in_forest.geojson"
  "public/forestry/wildlife_distribution_3rd_alt.geojson"
  "public/forestry/flat_forest_parks.geojson"
  # 衍生 3 個（ETL D1-D3，初期可能不存在 → skip）
  "public/forestry/wildlife_density_h3.geojson"
  "public/forestry/signal_gap.geojson"
  "public/forestry/trail_coverage_per_compartment.geojson"
  # 全台步道整合（A 林業署 + B OSM 寬版 + C 雪霸/金門 NP + D 北市大縱走 + D 新北 GPX）
  # 2026-09-30 停止部署 forestry/hiking_trails.geojson（前端走 .pmtiles，src 零引用；本機檔保留）
  # PT-1 PMTiles（前端 sourceUrl 已切 .pmtiles；geojson 保留但未使用）
  "public/forestry/hiking_trails.pmtiles"
  # 全台樹冠高度 raster PMTiles（80MB，高度編碼 RGBA z13/512px，PR #83；舊預烤版 canopy_height_taiwan.pmtiles 已退役）
  "public/forestry/canopy_height_rgb_taiwan.pmtiles"
)
for f in "${FOREST_FILES[@]}"; do
  name=$(basename "$f")
  if [ ! -f "$f" ]; then
    echo "Skipping forestry/$name (file not found: $f)"
    continue
  fi
  echo "Uploading forestry/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/forestry/$name" --region ap-southeast-2
done

# 養殖漁業圖層：上傳到 deploy-assets/fishery/ 子前綴（鏡像結構，pull 端整夾 sync）
# ponds 逐口魚塭 PMTiles 大檔（3.1MB）+ 生產區/箱網 GeoJSON 小檔（後兩者亦在 git dist fallback）
# + 衛星偵測養殖水體 PMTiles（2.5MB）
FISHERY_FILES=(
  "public/fishery/aquaculture_ponds_osm.pmtiles"
  "public/fishery/aquaculture_production_zone.geojson"
  "public/fishery/aquaculture_cage_net.geojson"
  "public/fishery/aquaculture_water_satellite.pmtiles"
  # 2026-08-12 補漏（觸點 #20）：以下 3 檔前端有引用但從未進本清單。
  # ⚠️ aquaculture_integrated 是 gitignore 的純 S3 檔 → 不上傳 = prod 與 dist 兩條路都沒有。
  "public/fishery/aquaculture_integrated.pmtiles"
  # 後兩者目前 git 管理（靠 /fishery/ 的 dist fallback 才沒爆），補進來是為了與同夾其他檔同構、
  # 日後大小超標改走純 S3 時零改動。⚠️ sat_union 是**改名後的新檔名**（不是 satellite_union）。
  "public/fishery/aquaculture_water_satellite_moa.pmtiles"
  "public/fishery/aquaculture_water_sat_union.pmtiles"
)
for f in "${FISHERY_FILES[@]}"; do
  name=$(basename "$f")
  if [ ! -f "$f" ]; then
    echo "Skipping fishery/$name (file not found: $f)"
    continue
  fi
  echo "Uploading fishery/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/fishery/$name" --region ap-southeast-2
done

# 水資源圖層：上傳到 deploy-assets/water_resources/ 子前綴（鏡像結構，pull 端整夾 sync）
# 湖泊/埤塘 PMTiles（11.3MB，純 S3，無 git 小檔）
for f in public/water_resources/*.pmtiles; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  echo "Uploading water_resources/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/water_resources/$name" --region ap-southeast-2
done

# 都市開放空間圖層：上傳到 deploy-assets/urban/ 子前綴（鏡像結構，pull 端整夾 sync）
# 行道樹 diff/3epoch/全國 + 樹穴 PMTiles + 受保護樹木/河濱喬木/公園 GeoJSON（純 S3，無 git 小檔；glob 動態上傳加新檔免改腳本）
for f in public/urban/*.pmtiles public/urban/*.geojson; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  echo "Uploading urban/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/urban/$name" --region ap-southeast-2
done

# EM-15/EM-16 嵌入用歷史快照：整夾鏡像 deploy-assets/embed-snapshots/<layer>/<date>.{geojson,json.gz}
#   plaActivity → `.geojson`（純文字）；flights/ships/rail → `.json.gz`（已 gzip 的 JSON）
#
# ⚠️ `.json.gz` **刻意不帶 `--content-encoding gzip`**（EM-16 決定，兩條路二選一的理由）：
#   1. S3 的 metadata 到不了瀏覽器 —— 正式站是 nginx 從 volume 上的**本地檔**服務的
#      （pull-deploy-assets.sh 用 `aws s3 sync` 把物件落地），S3 header 不會被轉發。
#      設 Content-Encoding 對線上行為零幫助，只會在下載環節多一個「可能被中途解壓」的變數，
#      造出「宣告 gzip 但 body 已解壓」的矛盾狀態（實測 sync 下來 md5 與來源一致，
#      正是因為沒有這個 metadata）。
#   2. 前端 `src/embed/replayLayers.ts` 的 `fetchMaybeGzipJson()` 用 magic byte(0x1f 0x8b)
#      判斷、兩種都吃得下 → 不設才能讓 dev（vite 直接送檔）與 prod 行為**完全一致**。
#   3. nginx 端 `.gz` 的 MIME 不在 `gzip_types` 內 → 不會被二次壓縮（歷史：原 nginx.conf 同段註解）。
#   結論：當成不透明二進位原樣上傳，解壓責任單一地留在前端。
# 附記：AWS CLI 會依副檔名猜 metadata，把 `.gz` 當成 encoding suffix 剝掉後給
#   `Content-Type: application/json`（但**不會**設 Content-Encoding，已 head-object 確認）。
#   線上不受影響——nginx 是從本地檔重新判 MIME 的，S3 的 Content-Type 只在有人直接打
#   S3/CDN 時才看得到。`aws s3 sync` 的 `--content-type` 是整批套用，會誤傷同夾的
#   plaActivity `.geojson`，故不加。
# 整夾 sync ⇒ 之後加新日期/新圖層零改腳本；重跑對未變更物件是 no-op（冪等）。
if [ -d public/embed-snapshots ]; then
  echo "Uploading embed-snapshots/..."
  aws s3 sync public/embed-snapshots/ "s3://$BUCKET/$PREFIX/embed-snapshots/" --region ap-southeast-2 --no-progress
fi

# EM-16 嵌入用鐵路幾何 bundle：整夾鏡像 deploy-assets/embed-rail/
# 夾內兩種檔（Worker 的 embed-rail 路由；原 nginx.conf `location /embed-rail/`）：
#   rail_slim.<hash>.json.gz  幾何本體 367KB，**檔名帶內容雜湊** → nginx 給 1y immutable
#   rail-manifest.json        指標檔，前端先讀它才知道 bundle 檔名 → nginx 給 max-age=60
# 整夾 sync 對雜湊檔名**零改動即可運作**：新 hash = 新 key，直接新增上去。
#
# ⚠ 刻意**不加 `--delete`**：本機產生器 `--keep 3` 會清掉舊 bundle，但遠端要留著 ——
#   1. manifest 短快取期間仍有讀者拿著舊 manifest，舊檔還在才不會 404；
#   2. 回滾只要把 manifest 的 `bundle` 指回上一份，不必重跑管線；
#   3. 一份 367KB，成本可忽略。真要清 → 人工 `aws s3 rm` 指名刪。
# Content-Encoding 處理同上：不設（`.json` 的 manifest 本來就沒這問題）。
if [ -d public/embed-rail ]; then
  echo "Uploading embed-rail/..."
  aws s3 sync public/embed-rail/ "s3://$BUCKET/$PREFIX/embed-rail/" --region ap-southeast-2 --no-progress
fi

# Base map PMTiles：上傳到 deploy-assets/base_map/ 子前綴（鏡像結構，pull 端整夾 sync）。
# 9 檔（行政邊界 3 + 海域界線 1 + 等高線 2 + OSM 路網 1 + slope_vector / aspect_vector 各 16MB）。
# 下方 glob `public/base_map/*.pmtiles` 已自動涵蓋新增的切片，加檔不必改本段。
# SSOT 在 taipei-gis-analytics。
#
# ＋ hillshade.png（8.7MB，git 管理的預烤 colormap 山影，App.tsx useStaticRasterLayer 直呼）：
#   nginx `location /base_map/` 是**純 volume 無 dist fallback** → 不上傳 = prod 404。
#   （prod 目前 200 是**手動 S3 副本**在服務，管線本身漏了這步；見
#     docs/features/layer-manifest/overnight-log.md 11:47 的翻案。）
#   ⚠️ 刻意寫**檔名字面**而不是 `*.png`：同夾的 slope.png / aspect.png 已被
#   slope_vector / aspect_vector PMTiles 取代、全 repo 零引用，glob 會把死檔一起推上去。
for f in public/base_map/*.pmtiles public/base_map/hillshade.png; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  echo "Uploading base_map/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/base_map/$name" --region ap-southeast-2
done

# 路況省道幾何 PMTiles：上傳到 deploy-assets/road/ 子前綴（鏡像結構，pull 端整夾 sync）。
# road_congestion_highway.pmtiles（省道 6818 段幾何，前端 setFeatureState 染色）。
# SSOT 在 taipei-gis-analytics（pipelines/transportation/road/06_export_highway_congestion_pmtiles.sh）。
for f in public/road/*.pmtiles; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  echo "Uploading road/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/road/$name" --region ap-southeast-2
done

# 全球氣候 PMTiles：上傳到 deploy-assets/climate/ 子前綴（沙塵/海流/風場 PMTiles 切片）。
# 來源是 data-collectors 跑 CMEMS / CAMS / NOAA GFS 後產出的 .pmtiles。
# Collector PMTiles 生成管線尚未上線（plan-misty-fog P5.5），此 glob 先就位。
for f in public/climate/*.pmtiles; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  echo "Uploading climate/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/climate/$name" --region ap-southeast-2
done

# 環境 raster PMTiles：上傳到 deploy-assets/environment/ 子前綴（鏡像結構，pull 端整夾 sync）。
# 目前是 urban_heat_lst_taiwan.pmtiles（都市熱島 LST 雙通道值編碼 RGBA，z6–11/512px）。
# SSOT 在 taipei-gis-analytics（pipelines/environment/urban_heat_lst/tile_lst_pmtiles.sh），
# 契約與量化參數見 taipei-gis-analytics/docs/handoff/urban_heat_lst.md。
for f in public/environment/*.pmtiles; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  echo "Uploading environment/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/environment/$name" --region ap-southeast-2
done

# 房地產 + 電桿 PMTiles：上傳到 deploy-assets/coverage/ 子前綴（鏡像結構，pull 端整夾 sync）。
# 上傳 real_estate_*（26+43MB）與 power_poles（26MB）—— 三者都是 gitignore 的純 S3 大檔。
# gas coverage 小檔 taiwan_*_nearest.pmtiles（5MB）仍進 git/dist，刻意不上傳（原語意保留）。
# ⚠️ 2026-08-12 修正：本段原註解寫「只上傳 real_estate_*」，與 .gitignore 對 power_poles 的
#    「走 S3 deploy-assets/coverage/」自相矛盾 —— 矛盾的那一半（漏上傳）才是真相，故補齊。
#    另補 real_estate_points_buffer.bin（7.3MB interleaved Float32×5，Three.js
#    RealEstatePointsScene 讀）：docs/features/real-estate/handoff.md 明列它是
#    deploy-assets/coverage/ 的產物，但本迴圈的 glob 是 `real_estate_*.pmtiles`，
#    `.bin` 副檔名從不匹配 —— 它同樣 gitignore，等於兩條路都沒有。
# 2026-09-30：real_estate_points.pmtiles（30MB）前端零引用（點位改走 real_estate_points_buffer.bin），改為明列 grid，不再用 real_estate_*.pmtiles glob
for f in public/coverage/real_estate_grid.pmtiles public/coverage/real_estate_points_buffer.bin public/coverage/power_poles.pmtiles; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  echo "Uploading coverage/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/coverage/$name" --region ap-southeast-2
done

# 🌍 世界 World S3 資產：逐檔 allowlist，禁止 wildcard 意外發布 HOLD / non-commercial research 檔。
# pull 端整夾 sync 已存在；nginx `/world/` 先讀 /data，再 fallback 到 git/dist 小檔。
for f in \
  public/world/jp_population_mesh_1km.pmtiles \
  public/world/jp_evacuation_sites.pmtiles \
  public/world/jp_public_offices.pmtiles \
  public/world/jp_landslide_warning_areas.pmtiles \
  public/world/jp_zoning_use_districts.pmtiles \
  public/world/jp_national_forests.pmtiles \
  public/world/jp_welfare_facilities.pmtiles \
  public/world/jp_major_roads.pmtiles \
  public/world/jp_natural_park_areas_ksj_2015.pmtiles \
  public/world/jp_traffic_accidents_2025.pmtiles \
  public/world/gb_admin_small_areas.pmtiles \
  public/world/gb_built_up_areas.pmtiles \
  public/world/gb_built_up_areas_v2.pmtiles \
  public/world/gb_greenspace.pmtiles \
  public/world/kr_bridges.pmtiles \
  public/world/kr_speed_cameras.pmtiles \
  public/world/kr_street_trees.pmtiles \
  public/world/kr_animal_hospitals.pmtiles \
  public/world/kr_local_culture_centers.pmtiles \
  public/world/kr_traditional_temples.pmtiles \
  public/world/kr_protected_trees.pmtiles \
  public/world/kr_fishing_grounds.pmtiles \
  public/world/kr_bicycle_parking.pmtiles \
  public/world/kr_civil_defense_water.pmtiles \
  public/world/kr_emergency_bells_lt2.pmtiles \
  public/world/kr_rural_experience_villages.pmtiles \
  public/world/kr_slaughterhouses.pmtiles \
  public/world/kr_eco_nature_11.pmtiles \
  public/world/kr_eco_nature_26.pmtiles \
  public/world/kr_eco_nature_27.pmtiles \
  public/world/kr_eco_nature_28.pmtiles \
  public/world/kr_eco_nature_29.pmtiles \
  public/world/kr_eco_nature_30.pmtiles \
  public/world/kr_eco_nature_31.pmtiles \
  public/world/kr_eco_nature_36.pmtiles \
  public/world/kr_eco_nature_41.pmtiles \
  public/world/kr_eco_nature_43.pmtiles \
  public/world/kr_eco_nature_44.pmtiles \
  public/world/kr_eco_nature_46.pmtiles \
  public/world/kr_eco_nature_47.pmtiles \
  public/world/kr_eco_nature_48.pmtiles \
  public/world/kr_eco_nature_50.pmtiles \
  public/world/kr_eco_nature_51.pmtiles \
  public/world/kr_eco_nature_52.pmtiles \
  public/world/kr_eco_nature_index.json \
  public/world/kr_waste_disposal_rules.json \
  public/world/gb_rivers.pmtiles \
  public/world/gb_flood_defences.pmtiles \
  public/world/gb_protected_areas.pmtiles \
  public/world/gb_woodland_nfi.pmtiles \
  public/world/gb_open_access_land.pmtiles \
  public/world/gb_tree_protection.pmtiles \
  public/world/gb_power_grid.pmtiles \
  public/world/gb_terrain_hillshade.pmtiles \
  public/world/gb_terrain_relief.pmtiles \
  public/world/gb_planning_constraints.pmtiles \
  public/world/gb_noise.pmtiles \
  public/world/ca_admin_boundaries.pmtiles \
  public/world/ca_major_roads.pmtiles \
  public/world/ca_railways.pmtiles \
  public/world/ca_oil_gas.pmtiles \
  public/world/ca_transit_stops.pmtiles \
  public/world/ca_federal_districts.pmtiles \
  public/world/ca_postal_fsa.pmtiles \
  public/world/ca_indigenous_lands.pmtiles \
  public/world/ca_deprivation.pmtiles \
  public/world/ca_place_names.pmtiles \
  public/world/ca_terrain_hillshade.pmtiles \
  public/world/ca_earthquakes.pmtiles \
  public/world/ca_population_grid.pmtiles \
  public/world/ca_maritime_zones.pmtiles \
  public/world/ca_permafrost.pmtiles \
  public/world/ca_dams.pmtiles \
  public/world/ca_recycling_depots.pmtiles \
  public/world/ca_flood_map_inventory.pmtiles \
  public/world/ca_ab_flood_hazard.pmtiles \
  public/world/ca_glaciers.pmtiles \
  public/world/ca_rivers_lakes.pmtiles \
  public/world/ca_protected_areas.pmtiles \
  public/world/ca_critical_habitat.pmtiles \
  public/world/ca_marine_conservation.pmtiles \
  public/world/ca_tide_stations.pmtiles \
  public/world/ca_ecozones.pmtiles \
  public/world/ca_forest_management.pmtiles \
  public/world/ca_bridges_tunnels.pmtiles \
  public/world/ca_ferry_routes.pmtiles \
  public/world/ca_toronto_ksi_collisions.pmtiles \
  public/world/ca_lode_health.pmtiles \
  public/world/ca_lode_schools.pmtiles \
  public/world/ca_lode_sports.pmtiles \
  public/world/ca_bc_childcare.pmtiles \
  public/world/ca_lode_culture.pmtiles \
  public/world/ca_cbsa_offices.pmtiles \
  public/world/ca_parks_canada_accommodation.pmtiles \
  public/world/ca_courts_corrections.pmtiles \
  public/world/ca_toronto_theft_from_vehicle.pmtiles \
  public/world/ca_wildfire_points.pmtiles \
  public/world/ca_broadband_hex.pmtiles \
  public/world/ca_mines.pmtiles \
  public/world/ca_grain_elevators.pmtiles \
  public/world/ca_drought_monitor.pmtiles \
  public/world/ca_soil_landscapes.pmtiles \
  public/world/ca_ns_aquaculture.pmtiles \
  public/world/ca_abattoirs.pmtiles \
  public/world/ca_odbus.pmtiles \
  public/world/ca_toronto_dev_applications.pmtiles \
  public/world/ie_admin_boundaries.pmtiles \
  public/world/ie_bathymetry.pmtiles \
  public/world/ie_commercial_valuations_v2.pmtiles \
  public/world/ie_state_assets.pmtiles \
  public/world/ie_river_flood_extents_c_0020.pmtiles \
  public/world/ie_river_flood_extents_c_0100.pmtiles \
  public/world/ie_river_flood_extents_c_1000.pmtiles \
  public/world/ie_river_flood_extents_m_0020.pmtiles \
  public/world/ie_river_flood_extents_m_0100.pmtiles \
  public/world/ie_river_flood_extents_m_1000.pmtiles \
  public/world/ie_river_flood_extents_h_0020.pmtiles \
  public/world/ie_river_flood_extents_h_0100.pmtiles \
  public/world/ie_river_flood_extents_h_1000.pmtiles \
  public/world/ie_heritage_sites.pmtiles \
  public/world/ie_soils.pmtiles \
  public/world/ie_zoning.pmtiles \
  public/world/ie_planning_applications.pmtiles \
  public/world/ie_noise_maps_lden.pmtiles \
  public/world/ie_noise_maps_lnight.pmtiles \
  public/world/gb_major_roads_v2.pmtiles \
  public/world/gb_bridges_tunnels.pmtiles \
  public/world/gb_road_facilities.pmtiles \
  public/world/gb_public_facilities.pmtiles \
  public/world/gb_places_of_worship.pmtiles \
  public/world/ph_admin_boundaries.pmtiles \
  public/world/ph_population.pmtiles \
  public/world/ph_transport_hubs_v2.pmtiles \
  public/world/ph_stations_v2.pmtiles \
  public/world/ph_major_roads.pmtiles \
  public/world/ph_power_plants.pmtiles \
  public/world/ph_power_grid.pmtiles \
  public/world/ph_renewables.pmtiles \
  public/world/ph_fuel_stations.pmtiles \
  public/world/ph_pipelines.pmtiles \
  public/world/vn_admin_boundaries.pmtiles \
  public/world/vn_population.pmtiles \
  public/world/vn_stations_v2.pmtiles \
  public/world/th_admin_boundaries.pmtiles \
  public/world/th_population.pmtiles \
  public/world/th_transport_hubs.pmtiles \
  public/world/th_stations.pmtiles \
  public/world/th_major_roads.pmtiles \
  public/world/th_power_plants.pmtiles \
  public/world/th_power_grid.pmtiles \
  public/world/th_renewables.pmtiles \
  public/world/th_fuel_stations.pmtiles \
  public/world/th_pipelines.pmtiles \
  public/world/th_terrain_hillshade.pmtiles \
  public/world/th_terrain_relief.pmtiles \
  public/world/th_place_names.pmtiles \
  public/world/th_election_constituencies.pmtiles \
  public/world/th_highland_villages.pmtiles \
  public/world/th_province_socioeconomic.pmtiles \
  public/world/th_footbridges.pmtiles \
  public/world/th_rail_crossings.pmtiles \
  public/world/th_road_accidents.pmtiles \
  public/world/th_eec.pmtiles \
  public/world/th_flood_history.pmtiles \
  public/world/th_basins.pmtiles \
  public/world/th_irrigation_projects.pmtiles \
  public/world/th_landslide_safe_points.pmtiles \
  public/world/th_landfills.pmtiles \
  public/world/th_schools.pmtiles \
  public/world/th_kindergartens.pmtiles \
  public/world/th_elderly_housing.pmtiles \
  public/world/th_health_facilities.pmtiles \
  public/world/th_police_stations.pmtiles \
  public/world/th_jails_courts.pmtiles \
  public/world/th_nature_spots.pmtiles \
  public/world/th_national_reserved_forests.pmtiles \
  public/world/th_national_parks.pmtiles \
  public/world/th_ramsar_sites.pmtiles \
  public/world/th_forest_parks.pmtiles \
  public/world/th_museums_libraries.pmtiles \
  public/world/th_arts_events.pmtiles \
  public/world/th_historic_sites.pmtiles \
  public/world/th_experiences.pmtiles \
  public/world/th_accommodation.pmtiles \
  public/world/th_banks.pmtiles \
  public/world/th_places_of_worship.pmtiles \
  public/world/th_post_offices.pmtiles \
  public/world/th_air_quality_stations.pmtiles \
  public/world/th_weather_stations.pmtiles \
  public/world/th_marine_habitats.pmtiles \
  public/world/th_marine_protected_areas.pmtiles \
  public/world/th_sea_level_stations.pmtiles \
  public/world/th_coastal_change.pmtiles \
  public/world/th_sports_venues.pmtiles \
  public/world/th_parks.pmtiles \
  public/world/th_factories.pmtiles \
  public/world/th_farm_markets.pmtiles \
  public/world/th_soils_ph.pmtiles \
  public/world/th_soils_soc.pmtiles \
  public/world/th_crops.pmtiles \
  public/world/th_veterinary.pmtiles \
  public/world/id_admin_boundaries.pmtiles \
  public/world/id_bridges.pmtiles \
  public/world/id_camps.pmtiles \
  public/world/id_conservation_forest.pmtiles \
  public/world/id_dibi_hydromet.pmtiles \
  public/world/id_faults.pmtiles \
  public/world/id_fuel_stations.pmtiles \
  public/world/id_inarisk_flood.pmtiles \
  public/world/id_inarisk_landslide.pmtiles \
  public/world/id_inarisk_multi.pmtiles \
  public/world/id_mountain_rescue.pmtiles \
  public/world/id_nature_spots.pmtiles \
  public/world/id_outer_islands.pmtiles \
  public/world/id_place_names.pmtiles \
  public/world/id_population.pmtiles \
  public/world/id_power_grid.pmtiles \
  public/world/id_power_plants.pmtiles \
  public/world/id_rail_lines.pmtiles \
  public/world/id_renewables.pmtiles \
  public/world/id_rural_development.pmtiles \
  public/world/id_stations.pmtiles \
  public/world/id_subsidence.pmtiles \
  public/world/id_terrain_hillshade.pmtiles \
  public/world/id_terrain_relief.pmtiles \
  public/world/id_transport_hubs.pmtiles \
  public/world/id_water_facilities.pmtiles \
  public/world/id_accommodation.pmtiles \
  public/world/id_aquaculture.pmtiles \
  public/world/id_banks.pmtiles \
  public/world/id_cemeteries.pmtiles \
  public/world/id_comm_towers.pmtiles \
  public/world/id_cultural_facilities.pmtiles \
  public/world/id_experiences.pmtiles \
  public/world/id_factories.pmtiles \
  public/world/id_farmland.pmtiles \
  public/world/id_fire_stations.pmtiles \
  public/world/id_health_facilities.pmtiles \
  public/world/id_heritage_sites.pmtiles \
  public/world/id_ikn.pmtiles \
  public/world/id_immigration_offices.pmtiles \
  public/world/id_markets.pmtiles \
  public/world/id_parks.pmtiles \
  public/world/id_places_of_worship.pmtiles \
  public/world/id_police_stations.pmtiles \
  public/world/id_post_offices.pmtiles \
  public/world/id_prisons_courts.pmtiles \
  public/world/id_schools.pmtiles \
  public/world/id_special_economic_zones.pmtiles \
  public/world/id_sports_venues.pmtiles \
  public/world/id_transjakarta.pmtiles \
  public/world/id_veterinary.pmtiles \
  public/world/id_weather_stations.pmtiles \
  public/world/id_watersheds.pmtiles \
  public/world/vn_transport_hubs_odm.pmtiles \
  public/world/vn_transport_hubs_osm.pmtiles \
  public/world/vn_major_roads_v2.pmtiles \
  public/world/vn_power_plants.pmtiles \
  public/world/vn_renewables_gem_v2.pmtiles \
  public/world/vn_renewables_osm.pmtiles \
  public/world/vn_power_grid.pmtiles \
  public/world/vn_fuel_stations_v2.pmtiles \
  public/world/vn_oil_gas_gem_v2.pmtiles \
  public/world/vn_oil_gas_osm.pmtiles \
  public/world/vn_envisoft_stations_v3.pmtiles \
  public/world/vn_angiang_demo_v2.pmtiles \
  public/world/vn_angiang_aquaculture_v3.pmtiles \
  public/world/vn_landslide_susceptibility.pmtiles \
  public/world/vn_bicycle_rental.pmtiles \
  public/world/vn_bridges.pmtiles \
  public/world/vn_coal_mines.pmtiles \
  public/world/vn_courts_prisons.pmtiles \
  public/world/vn_dams.pmtiles \
  public/world/vn_farm_tracks.pmtiles \
  public/world/vn_field_boundaries.pmtiles \
  public/world/vn_financial_services.pmtiles \
  public/world/vn_glide_events.pmtiles \
  public/world/vn_health_facilities.pmtiles \
  public/world/vn_kindergartens.pmtiles \
  public/world/vn_national_tourist_areas.pmtiles \
  public/world/vn_nature_spots.pmtiles \
  public/world/vn_parking.pmtiles \
  public/world/vn_parks.pmtiles \
  public/world/vn_place_names.pmtiles \
  public/world/vn_places_of_worship.pmtiles \
  public/world/vn_police.pmtiles \
  public/world/vn_postal_services.pmtiles \
  public/world/vn_protected_areas_odm.pmtiles \
  public/world/vn_public_amenities.pmtiles \
  public/world/vn_riverbank_erosion.pmtiles \
  public/world/vn_rivers.pmtiles \
  public/world/vn_school_campuses.pmtiles \
  public/world/vn_schools.pmtiles \
  public/world/vn_soil.pmtiles \
  public/world/vn_terrain_hillshade.pmtiles \
  public/world/vn_terrain_relief.pmtiles \
  public/world/vn_tourism_services.pmtiles \
  public/world/vn_tourist_attractions.pmtiles \
  public/world/vn_water_structures.pmtiles \
  public/world/vn_water_supply.pmtiles \
  public/world/ph_bus_stops.pmtiles \
  public/world/ph_urban_rail.pmtiles \
  public/world/ph_expressways.pmtiles \
  public/world/ph_aquaculture.pmtiles \
  public/world/ph_arts_venues.pmtiles \
  public/world/ph_bridges.pmtiles \
  public/world/ph_built_surface.pmtiles \
  public/world/ph_cemeteries.pmtiles \
  public/world/ph_coast_islands.pmtiles \
  public/world/ph_coastal_resources.pmtiles \
  public/world/ph_dams.pmtiles \
  public/world/ph_earthquakes.pmtiles \
  public/world/ph_ecozones.pmtiles \
  public/world/ph_financial_services.pmtiles \
  public/world/ph_fire_stations.pmtiles \
  public/world/ph_fish_ports.pmtiles \
  public/world/ph_forest_loss.pmtiles \
  public/world/ph_forestry_programs.pmtiles \
  public/world/ph_health_facilities.pmtiles \
  public/world/ph_jails.pmtiles \
  public/world/ph_kba.pmtiles \
  public/world/ph_km_posts.pmtiles \
  public/world/ph_lakes.pmtiles \
  public/world/ph_marine_stations.pmtiles \
  public/world/ph_nature_spots.pmtiles \
  public/world/ph_ncr_safe_open_spaces.pmtiles \
  public/world/ph_noah_flood_100yr_central.pmtiles \
  public/world/ph_noah_flood_100yr_north.pmtiles \
  public/world/ph_noah_flood_100yr_south.pmtiles \
  public/world/ph_noah_landslide_central.pmtiles \
  public/world/ph_noah_landslide_north.pmtiles \
  public/world/ph_noah_landslide_south.pmtiles \
  public/world/ph_parking.pmtiles \
  public/world/ph_parks.pmtiles \
  public/world/ph_place_names.pmtiles \
  public/world/ph_places_of_worship.pmtiles \
  public/world/ph_police_stations.pmtiles \
  public/world/ph_pollution_sources.pmtiles \
  public/world/ph_post_offices.pmtiles \
  public/world/ph_poverty.pmtiles \
  public/world/ph_public_facilities.pmtiles \
  public/world/ph_reclamation.pmtiles \
  public/world/ph_school_campuses.pmtiles \
  public/world/ph_schools.pmtiles \
  public/world/ph_sports_venues.pmtiles \
  public/world/ph_terrain_hillshade.pmtiles \
  public/world/ph_terrain_relief.pmtiles \
  public/world/ph_tourism_development_areas.pmtiles \
  public/world/ph_tourism_services.pmtiles \
  public/world/ph_tourist_attractions.pmtiles \
  public/world/ph_trails.pmtiles \
  public/world/ph_trees.pmtiles \
  public/world/ph_waste_facilities.pmtiles \
  public/world/ph_water_permits.pmtiles \
  public/world/ph_wdpca.pmtiles \
  public/world/ph_wetlands.pmtiles \
  public/world/jp_accommodation_canonical_allzoom_20260910.pmtiles \
  public/world/jp_accommodation_density_450m_20260910.pmtiles \
  public/world/jp_accommodation_density_1500m_20260910.pmtiles \
  public/world/jp_accommodation_jta_20260331.geojson \
  public/world/jp_accommodation_local_20260910.geojson \
  public/world/jp_accommodation_osm_allzoom_20260910.pmtiles \
  public/world/jp_world_heritage_unesco_current.geojson \
  public/world/jp_marine_ebsa_moe_coastal_20150101.pmtiles \
  public/world/jp_religion_osm_20260930.pmtiles; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  key="$PREFIX/world/$name"
  local_sha256=$(openssl dgst -sha256 "$f" | awk '{print $2}')
  remote_sha256=$(aws s3api head-object --bucket "$BUCKET" --key "$key" \
    --query 'Metadata.sha256' --output text --region ap-southeast-2 2>/dev/null || true)
  if [ "$remote_sha256" = "$local_sha256" ]; then
    echo "Skipping immutable world/$name (same SHA-256)"
    continue
  fi
  if aws s3api head-object --bucket "$BUCKET" --key "$key" --region ap-southeast-2 >/dev/null 2>&1; then
    echo "ERROR: refusing to replace world/$name with a different or unverifiable SHA-256" >&2
    exit 1
  fi
  echo "Uploading immutable world/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$key" --region ap-southeast-2 \
    --metadata "sha256=$local_sha256" --cache-control "$(cache_control_for "$name")"
done

# 靜態化 RPC 快照：上傳到 deploy-assets/static-rpc/ 子前綴（鏡像結構，pull 端整夾 sync）
# 見 docs/features/static-to-cdn。新增靜態層跑 export 後直接 upload，免改本腳本。
# ⚠️ owner-gated：以下 12 支快照刻意不上傳（改走 owner-only 直連 RPC，斷 prod CDN 供應）。
#    見 docs/features/owner-gated-layers。get_gas_station_layers 仍為公開，照常上傳。
STATIC_RPC_GATED_EXCLUDE=(
  "get_fossil_fuel_layers.json"
  "get_fossil_fuel_infrastructure.json"
  "get_osm_substations.json"
  "get_osm_power_lines.json"
  "get_osm_power_towers.json"
  "get_ssot_facilities_primary_operating.json"
  "get_ssot_facilities_planned.json"
  "get_ssot_facilities_historical.json"
  "get_ssot_facilities_secondary_small.json"
  "get_ssot_facilities_osm_supplement.json"
  "get_osm_power_plants_static.json"
  "get_ssot_facilities_offshore_zones.json"
)
for f in public/static-rpc/*.json; do
  [ -f "$f" ] || continue
  name=$(basename "$f")
  skip=""
  for ex in "${STATIC_RPC_GATED_EXCLUDE[@]}"; do
    [ "$name" = "$ex" ] && { skip=1; break; }
  done
  [ -n "$skip" ] && { echo "Skipping owner-gated static-rpc/$name (不上傳)"; continue; }
  echo "Uploading static-rpc/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/static-rpc/$name" --region ap-southeast-2
done

# Rail 個別檔案（打包成 tar.gz 上傳）
# 軌道路線靜態圖層（railRoutes）必備檔：由 scripts/preprocess/build-rail-routes.py 產生（進 git）。
# 缺檔就中止，免得 rail.tar.gz 少了它、正式站該層 404。
# 另要求 railLoader 依賴、被 gitignore 的核心 bundle 代表檔：乾淨 checkout 只有 git 追蹤的檔，
# 若直接打包會覆蓋正式 rail.tar.gz、拿掉所有軌跡／時刻表／進度資產（F282）。
RAIL_REQUIRED_FILES=(
  "public/rail/routes_static.geojson"
  "public/rail/trtc/station_progress.json"
  "public/rail/tra/master_schedule.json"
  "public/rail/tra/station_progress.json"
  "public/rail/thsr/station_progress.json"
)
for f in "${RAIL_REQUIRED_FILES[@]}"; do
  [ -f "$f" ] || { echo "ERROR: $f 不存在（先跑 python3 scripts/preprocess/build-rail-routes.py）"; exit 1; }
done
if [ -d "public/rail" ]; then
  echo "Packing public/rail/ → rail.tar.gz..."
  tar -czf /tmp/rail.tar.gz -C public rail
  echo "Uploading rail.tar.gz..."
  aws s3 cp /tmp/rail.tar.gz "s3://$BUCKET/$PREFIX/rail.tar.gz" --region ap-southeast-2
  rm /tmp/rail.tar.gz
fi

# 公車大檔路線 JSON（gitignore 的四份）。2026-09-30 起為 _v2（去掉可推導的 cumDist，前端載入時重算）：
# taipei 13.7MB、intercity 64.3MB、pingtungcounty 11.7MB、tourist_shuttle 5.0MB
# 小檔（newtaipei / taoyuan / taichung / tainan / kaohsiung / 其餘縣市）仍進 git，不透過 S3
BUS_BIG_FILES=(
  "public/bus/taipei_bus_routes_v2.json"
  "public/bus/intercity_bus_routes_v2.json"
  "public/bus/pingtungcounty_bus_routes_v2.json"
  "public/bus/tourist_shuttle_routes_v2.json"
)
for f in "${BUS_BIG_FILES[@]}"; do
  name=$(basename "$f")
  if [ ! -f "$f" ]; then
    echo "Skipping $name (file not found: $f)"
    continue
  fi
  echo "Uploading $name (gzip)..."
  gzip -c "$f" > "/tmp/$name.gz"
  aws s3 cp "/tmp/$name.gz" "s3://$BUCKET/$PREFIX/$name.gz" --region ap-southeast-2
  rm "/tmp/$name.gz"
done

# 觀光圖層：上傳到 deploy-assets/tourism/ 子前綴（鏡像結構，pull 端整夾 sync）
# 只上傳 D 類 3 大檔（景點 4.4MB + 旅宿 6.7MB + 餐飲 2.1MB）；其餘 9 檔 C 類進 git/dist，不上傳。
TOURISM_FILES=(
  "public/tourism/attractions_national_v2.geojson"
  "public/tourism/hotels_national.geojson"
  "public/tourism/restaurants_national_v2.geojson"
)
for f in "${TOURISM_FILES[@]}"; do
  name=$(basename "$f")
  if [ ! -f "$f" ]; then
    echo "Skipping tourism/$name (file not found: $f)"
    continue
  fi
  echo "Uploading tourism/$name..."
  aws s3 cp "$f" "s3://$BUCKET/$PREFIX/tourism/$name" --region ap-southeast-2
done

# CI-4（2026-11-08）：git 追蹤的 >1MB public 檔，依 deploy/public-assets.lock.json（delivery=r2）上傳到 s3_key。
# 只建新物件（--if-none-match）：S3 已有同 key 時比對鎖定的 sha256（metadata；舊物件沒有 metadata 時，
# 本機檔符合 lock 且單段 ETag＝本機 md5 即視為相同，否則讀回算雜湊），
# 相同才跳過，大小或雜湊不同就報錯停下，不覆寫（review F035／F037）。本機檔與鎖定雜湊不符也拒絕上傳。
# 新增或更新大檔：先重跑 python3 scripts/deploy/build-public-assets-lock.py，再跑本段。
python3 - "$BUCKET" <<'PY' | while IFS="$(printf '\t')" read -r f key size sha; do
import json, sys
for e in json.load(open("deploy/public-assets.lock.json"))["entries"]:
    if e["delivery"] == "r2" and e["s3_key"].startswith("deploy-assets/") and not e["s3_key"].endswith(".tar.gz"):
        print(f'{e["path"]}\t{e["s3_key"]}\t{e["bytes"]}\t{e["sha256"]}')
PY
  [ -f "$f" ] || { echo "Skipping $key (file not found: $f)"; continue; }
  existing=$(aws s3api head-object --bucket "$BUCKET" --key "$key" --region ap-southeast-2 \
    --query '[ContentLength, Metadata.sha256, ETag]' --output text 2>/dev/null || true)
  if [ -n "$existing" ]; then
    existing_size=$(printf '%s' "$existing" | awk '{print $1}')
    existing_sha=$(printf '%s' "$existing" | awk '{print $2}')
    existing_etag=$(printf '%s' "$existing" | awk '{print $3}' | tr -d '"')
    [ "$existing_size" = "$size" ] || { echo "Refusing: $key 已存在且大小不同（S3 $existing_size vs lock $size）" >&2; exit 1; }
    if [ "$existing_sha" != "$sha" ] \
      && ! { [ "$(openssl dgst -sha256 "$f" | awk '{print $NF}')" = "$sha" ] && [ "$existing_etag" = "$(openssl dgst -md5 "$f" | awk '{print $NF}')" ]; }; then
      # 舊物件沒帶 sha256 metadata（或不符）：讀回內容算雜湊，失敗也當不符（fail closed）
      remote_sha=$(aws s3 cp "s3://$BUCKET/$key" - --region ap-southeast-2 | openssl dgst -sha256 | awk '{print $NF}') || remote_sha=""
      [ "$remote_sha" = "$sha" ] || { echo "Refusing: $key 已存在但 sha256 與 lock 不同（S3 ${remote_sha:-讀取失敗} vs lock $sha）" >&2; exit 1; }
    fi
    continue
  fi
  local_sha=$(openssl dgst -sha256 "$f" | awk '{print $NF}')
  [ "$local_sha" = "$sha" ] || { echo "Refusing: $f 與 lock sha256 不同（本機 $local_sha vs lock $sha），先重跑 build-public-assets-lock.py" >&2; exit 1; }
  name=$(basename "$key")
  echo "Uploading $key (lock)..."
  aws s3api put-object --bucket "$BUCKET" --key "$key" --body "$f" --if-none-match '*' \
    --metadata "sha256=$sha" \
    --cache-control "$(cache_control_for "$name")" --region ap-southeast-2 >/dev/null || exit 1
done || exit 1

echo "Done!"

# Japan height is deliberately excluded from this broad uploader. Use
# publish-jp-height-assets.py so only catalog-referenced immutable files are
# uploaded/read back and catalog.json is switched last.
