/**
 * 靜態資料契約 ratchet —— 驗 `public/` 下被 OVERLAY_REGISTRY 引用的 GeoJSON。
 *
 * 守的是「檔案還在、但內容悄悄不對」這類**不會報錯的失敗**：
 *   - 座標系沒轉（TWD97 TM2 當成經緯度）→ 點跑到地圖外，圖層看起來是空的
 *   - 檔案變成空的 / 結構壞掉 → 圖層靜默消失
 *   - 前端硬依賴的欄位改名或改型別 → popup 空白、分色全落灰
 *
 * 最後一項是 2026-08-02 山屋實例：`ele` 上游給的是**字串** `"2588"`，前端寫
 * `typeof props.ele === "number"` → 41 筆海拔全部靜默不顯示，tsc 與所有測試全綠。
 *
 * PMTiles 不在本測試範圍（需解切片；那層的點數/欄位守門該做在上游 pipeline）。
 */
import { describe, it, expect } from "vitest";
import { assetAvailable } from "../../test/publicAssets";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { OVERLAY_REGISTRY } from "../../map/overlayRegistry";
import { COMPANY_INDUSTRY_MID_OPTIONS } from "../businessRegistryTypes";
import { loadAllPacks } from "../../countries/packs";

// 全部圖層（含延後載入的國家包，B1 P5）一起驗
await loadAllPacks();

// ── 已知壞掉、待上游修（ratchet：修好後要從這裡移除，否則測試會提醒）──
//
// 2026-08-02 首掃抓到兩個上游產製 bug，同日皆已修復並清空本名單：
//   - forestry_treatment_works：夜跑通用 pipeline 的 parse_lat_lon_fields() 用單字母 'Y'
//     模糊比對欄名，`'y' in 'planyear'` 成立 → 把民國年當緯度。6,275 點全錯。
//     修法：pipelines/forestry/forestry_treatment_works/01_rebuild_geometry.py 由 x1/y1 重建
//   - geo/active_faults：02_fetch_active_faults.py 寫 `if gdf.crs and ...`，
//     shapefile 沒有 .prj 時 crs is None → 整段轉換被跳過（22 個來源有 8 個沒 .prj）。
//     修法：crs is None 時依座標量級推定 EPSG:3826 再轉
//
// 兩者的共同特徵：**壞掉不會叫**。要新增條目請一併寫清楚成因與修法。
const KNOWN_BROKEN_CRS: Record<string, string> = {};

/** dynamicData 圖層的 sourceUrl 只是 placeholder（資料由 loader setData 餵入） */
function staticGeojsonUrls(): string[] {
  const urls = new Set<string>();
  for (const config of OVERLAY_REGISTRY) {
    if (config.dynamicData) continue;
    if (!config.sourceUrl.endsWith(".geojson")) continue;
    urls.add(config.sourceUrl.replace(/^\.\//, ""));
  }
  return [...urls];
}

function loadFeatures(rel: string): GeoJSON.Feature[] {
  const data = JSON.parse(readFileSync(`public/${rel}`, "utf8")) as GeoJSON.FeatureCollection;
  return data.features ?? [];
}

interface OoklaGlobalAssetContract {
  path: string;
  service: "fixed" | "mobile";
  bytes: number;
  sha256: string;
  resolutions: Record<number, number>;
}

// 這兩份是「上游產物」契約（PMTiles 的輸入），前端實際讀的是 PMTiles（由 pmtilesContract 守 sourceLayer）。
// GeoJSON 保留在 repo 但已列入 .dockerignore（PF-12），不進 image；本測試只讀本機檔。
// 這兩份檔案各約 19–23 MB；本測試只逐 feature 驗 geometry/properties 與 digest，
// 不把整份 JSON 複製成 snapshot，避免 fixture 膨脹及重複存放發佈資產。
const OOKLA_GLOBAL_ASSETS: OoklaGlobalAssetContract[] = [
  {
    path: "geo/ookla_fixed_global.geojson",
    service: "fixed",
    bytes: 23_024_097,
    sha256: "46e8d5811438bb36cd5a1fb5e9954786b9f83ef8ca4736b939c8c495684b10bf",
    resolutions: { 6: 893, 8: 7_565, 10: 62_208 },
  },
  {
    path: "geo/ookla_mobile_global.geojson",
    service: "mobile",
    bytes: 18_972_022,
    sha256: "b5009e14cb28f913435d58a5652a402f0567ec6a7433a97a185b704d5475bd0c",
    resolutions: { 6: 751, 8: 6_483, 10: 51_356 },
  },
];

/** 取任意巢狀深度的第一組座標 */
function firstCoord(geometry: GeoJSON.Geometry | null): number[] | null {
  if (!geometry || !("coordinates" in geometry)) return null;
  let c: unknown = geometry.coordinates;
  while (Array.isArray(c) && Array.isArray(c[0])) c = c[0];
  return Array.isArray(c) && typeof c[0] === "number" ? (c as number[]) : null;
}

describe("靜態 GeoJSON 契約", () => {
  const urls = staticGeojsonUrls().filter((u) => assetAvailable(`public/${u}`));

  it("registry 引用的靜態 GeoJSON 本機都存在（缺檔 = dev 上該層直接空白）", () => {
    const missing = staticGeojsonUrls().filter((u) => !assetAvailable(`public/${u}`));
    // 走 S3 的大檔本機可能沒有 → deployContract 測試負責確認它們屬已接線的 S3 目錄，
    // 這裡只在「本機有 public/ 完整副本」時提供額外一層提醒，故不硬性失敗。
    if (missing.length) console.log(`⚠ 本機缺 ${missing.length} 個 geojson（應由 S3 管理）：${missing.join(", ")}`);
    expect(urls.length).toBeGreaterThan(50); // 掃描範圍沒有整批消失
  });

  // ⚠️ 這兩條要逐一讀完 public/ 底下所有靜態 geojson（>50 檔、數百 MB）。單獨跑約 5s，
  // 但 vitest 平行跑其他檔案時 I/O 競爭會拉到 12s+，撞上預設 5s timeout 隨機紅。
  // 不是資料壞掉 —— 給足時間即可，別把它當成真的契約失敗去追。
  it("每個檔案都是非空的 FeatureCollection", { timeout: 60_000 }, () => {
    const bad: string[] = [];
    for (const url of urls) {
      try {
        if (loadFeatures(url).length === 0) bad.push(`${url}: features 是空的`);
      } catch (err) {
        bad.push(`${url}: 解析失敗 — ${(err as Error).message}`);
      }
    }
    expect(bad, `這些靜態資料壞了（圖層會靜默空白）：\n  ${bad.join("\n  ")}`).toEqual([]);
  });

  it("座標都在合法經緯度範圍內（抓沒轉 WGS84 的 TWD97 TM2）", { timeout: 60_000 }, () => {
    const bad: string[] = [];
    for (const url of urls) {
      if (url in KNOWN_BROKEN_CRS) continue;
      let offRange = 0;
      let sample: number[] | null = null;
      for (const f of loadFeatures(url)) {
        const c = firstCoord(f.geometry);
        if (!c) continue;
        const [lon, lat] = c;
        if (!(lon! >= -180 && lon! <= 180 && lat! >= -90 && lat! <= 90)) {
          offRange++;
          sample ??= [Math.round(lon!), Math.round(lat!)];
        }
      }
      if (offRange > 0) bad.push(`${url}: ${offRange} 筆座標超出經緯度範圍（樣本 ${JSON.stringify(sample)}）`);
    }
    expect(
      bad,
      `座標系可能沒轉（TWD97 TM2 的數值約 x≈200000 / y≈2600000）—— ` +
      `這些 feature 會落在地圖外，圖層看起來是空的：\n  ${bad.join("\n  ")}`,
    ).toEqual([]);
  });

  it("KNOWN_BROKEN_CRS 名單只進不退（上游修好就要從名單移除）", () => {
    const fixed: string[] = [];
    for (const [url, note] of Object.entries(KNOWN_BROKEN_CRS)) {
      if (!assetAvailable(`public/${url}`)) continue;
      const off = loadFeatures(url).filter((f) => {
        const c = firstCoord(f.geometry);
        return c ? !(c[0]! >= -180 && c[0]! <= 180 && c[1]! >= -90 && c[1]! <= 90) : false;
      }).length;
      if (off === 0) fixed.push(`${url}（原因：${note.slice(0, 40)}…）`);
    }
    expect(
      fixed,
      `這些檔案的座標已經修好了 → 請從 KNOWN_BROKEN_CRS 移除：\n  ${fixed.join("\n  ")}`,
    ).toEqual([]);
  });
});

describe("Ookla 全球格網發佈資產契約", () => {
  it("兩份固定版 GeoJSON 都存在，且大小／SHA-256 未漂移", () => {
    for (const asset of OOKLA_GLOBAL_ASSETS) {
      const path = `public/${asset.path}`;
      if (!assetAvailable(path)) continue; // delivery=s3：不在 R2，CI 沒有實體檔時明確印出略過
      expect(statSync(path).size, `${asset.path} bytes 已漂移；請確認是否需更新 contract`).toBe(asset.bytes);
      expect(createHash("sha256").update(readFileSync(path)).digest("hex"), `${asset.path} SHA-256 已漂移`).toBe(asset.sha256);
    }
  });

  it("保留 Polygon geometry、前端欄位與 z6/z8/z10 三段解析度", () => {
    const requiredNumeric = ["z", "avg_d_kbps", "avg_u_kbps", "avg_lat_ms", "tests", "devices"];
    for (const asset of OOKLA_GLOBAL_ASSETS) {
      const data = JSON.parse(readFileSync(`public/${asset.path}`, "utf8")) as {
        type?: string;
        metadata?: Record<string, unknown>;
        features?: GeoJSON.Feature[];
      };
      expect(data.type, `${asset.path} 不再是 FeatureCollection`).toBe("FeatureCollection");
      expect(data.metadata?.service_type, `${asset.path} service metadata 漂移`).toBe(asset.service);
      expect(data.metadata?.coarse_zoom, `${asset.path} metadata 缺 z6/z8/z10`).toEqual([6, 8, 10]);
      expect(String(data.metadata?.attribution ?? ""), `${asset.path} attribution 不可移除`).toContain("Ookla");

      const counts: Record<number, number> = {};
      const problems: string[] = [];
      for (const feature of data.features ?? []) {
        if (feature.geometry?.type !== "Polygon") {
          problems.push(`geometry=${feature.geometry?.type ?? "null"}`);
          continue;
        }
        const props = feature.properties ?? {};
        if (typeof props.coarse_quadkey !== "string") problems.push("coarse_quadkey");
        for (const field of requiredNumeric) {
          if (typeof props[field] !== "number") problems.push(field);
        }
        if (typeof props.z === "number") counts[props.z] = (counts[props.z] ?? 0) + 1;
      }
      expect(problems, `${asset.path} geometry/必填欄位不符`).toEqual([]);
      expect(counts, `${asset.path} resolution cells 漂移`).toEqual(asset.resolutions);
    }
  });
});

// ── 前端硬依賴欄位契約 ────────────────────────────────────────────
//
// 只列「改了前端一定壞」的欄位（分色 / 篩選 / popup 主要資訊），不求覆蓋全欄位。
// type 寫**上游實際給的型別**，不是「應該是什麼」—— 例如 OSM 來的數值欄多半是 string，
// 前端要照著寫 parse，寫 typeof === "number" 就會靜默失效（2026-08-02 山屋 ele 實例）。
type FieldType = "string" | "number" | "boolean";
interface FieldContract {
  field: string;
  type: FieldType;
  /** 允許 null（上游誠實保留的缺值，前端必須有 fallback） */
  nullable?: boolean;
  /** 至少要有幾成的 feature 帶這個欄位（預設 1 = 全部） */
  minCoverage?: number;
}

const FIELD_CONTRACTS: Record<string, FieldContract[]> = {
  "geo/internet_exchange_points.geojson": [
    { field: "ixp_id", type: "string" },
    { field: "name", type: "string" },
    { field: "region", type: "string" },           // 五洲區分色
    { field: "participants", type: "string" },     // Mapbox to-number 後控制點大小
    { field: "coord_qc_status", type: "string" },  // ok / swapped
    { field: "source_org", type: "string" },
    { field: "license", type: "string" },
  ],
  "geo/anfr_wireless_sites.geojson": [
    { field: "sup_id", type: "string" },
    { field: "record_count", type: "number" },
    { field: "source", type: "string" },
    { field: "license", type: "string" },
    { field: "coord_qc_status", type: "string" },
  ],
  "geo/osm_communication_sites.geojson": [
    { field: "source_id", type: "string" },
    { field: "osm_type", type: "string" },
    { field: "osm_id", type: "string" },
    { field: "site_kind", type: "string" },
    { field: "relevance", type: "string" },
    { field: "source", type: "string" },
    { field: "license", type: "string" },
    { field: "attribution", type: "string" },
  ],
  "business_registry/common_registration_addresses_202608_r2.geojson": [
    { field: "address", type: "string" },
    { field: "n_companies", type: "number" },
    { field: "capital_sum", type: "number" },
    { field: "capital_median", type: "number" },
  ],
  // 2026-08-01 批次（本次上線）
  "hazards/mountain_rescue_incidents.geojson": [
    { field: "case_id", type: "string" },
    { field: "year", type: "number" },                       // ⚠️ number 不是 string，年份 filter 靠它
    { field: "cause", type: "string", nullable: true },      // 9 族分色；null 落「其他・不明」
    { field: "deaths", type: "number", nullable: true },     // >0 → 紅描邊
    { field: "fire_local_persons", type: "number", nullable: true }, // 6 欄加總 → 點大小
    { field: "city", type: "string", nullable: true },
  ],
  "forestry/mountain_huts.geojson": [
    { field: "facility_type", type: "string" },              // 4 類分色
    { field: "name", type: "string", nullable: true },       // 12 筆無名工寮
    { field: "ele", type: "string", nullable: true, minCoverage: 0.2 },      // ⚠️ 字串！OSM tag 原樣
    { field: "capacity", type: "string", nullable: true, minCoverage: 0 },   // ⚠️ 同上，覆蓋率極低
  ],
  "forestry/forestry_treatment_works.geojson": [
    // 2026-08-02 重建後新增：標記該筆座標是用哪條規則救回來的
    { field: "coord_rule", type: "string" },
    { field: "x1", type: "string" },   // ⚠️ 字串！重建 geometry 的來源欄，勿刪
    { field: "y1", type: "string" },
    { field: "eng_name", type: "string" },
  ],
  "religion/churches.geojson": [
    { field: "in_moi_registry", type: "boolean" },           // 雙態 filter
    { field: "name", type: "string", nullable: true },
    { field: "source", type: "string" },                     // === "osm_overpass" 才顯示 ODbL
  ],
  "religion/ancestral_halls.geojson": [
    { field: "facility_type", type: "string" },              // 3 類分色
    { field: "in_moi_registry", type: "boolean" },
  ],
  "religion/other_worship.geojson": [
    { field: "name", type: "string", nullable: true },       // 859/1319 是 null
    { field: "source", type: "string" },
  ],
  "religion/foundations.geojson": [
    { field: "name", type: "string" },
    { field: "county", type: "string" },
  ],
  "religion/top100.geojson": [
    { field: "name", type: "string" },
    { field: "county", type: "string" },
  ],
  "funeral/funeral_facilities.geojson": [
    { field: "facility_uid", type: "string" },            // 前端 key（跨批次穩定）
    { field: "facility_type", type: "string" },           // 6 類分色 + 篩選的唯一依據
    { field: "precision", type: "string" },               // 概略座標警示 + 精度篩選
    { field: "operator_type", type: "string" },
  ],
  "funeral/funeral_operators.geojson": [
    { field: "operator_id", type: "string" },
    { field: "entity_type", type: "string" },             // 2 類分色
    // ⚠️ boolean！預設 filter 只畫 true —— 型別若漂成字串，`== true` 全不成立 → 整層空白
    { field: "is_active", type: "boolean" },
    { field: "precision", type: "string" },
  ],
  "funeral/cemetery_zoning.geojson": [
    { field: "zoning_id", type: "string" },
    { field: "zone_label", type: "string" },              // 3 群分色（raw 9 值）
    { field: "county", type: "string" },
    { field: "area_ha", type: "number" },
  ],
  // ── 🤝 社福長照（第 40 主題，2026-08-13）9 檔 ──────────────────────────
  //
  // 🔴 本主題最容易靜默壞掉的是**型別**：床數／核定量欄位上游給的是**字串**
  //    （`"56"` 不是 `56`）。前端 paint 已一律用 `to-number` + `coalesce`，
  //    但若上游哪天改成 number 而前端沒跟，`to-number` 仍能吃 —— 反過來
  //    （前端改成直接 `["get"]` 算術）就會整層泡泡消失。契約在此把型別焊死。
  //
  // ⚠️ minCoverage 都是 2026-08-12 實測值往下取整：專屬欄位只有「帶專表欄位」
  //    的那批有（骨幹 165355 只補得到基本欄），不是資料壞了。掉到門檻以下才是異常。
  "welfare/nursing_homes_national.geojson": [
    { field: "uid", type: "string" },                      // 主題內唯一鍵
    { field: "name", type: "string" },
    { field: "coord_precision", type: "string" },          // 高 zoom 降階顯示 + 精度篩選的唯一依據
    { field: "nh_type", type: "string", minCoverage: 0.9 },// 三分色（1,499/1,611 = 93.0%）
    // ⚠️ **字串**！三欄相加才是總床數（只看 beds_nh 會讓 989/1,499 縮成最小點）
    { field: "beds_nh", type: "string", minCoverage: 0.9 },
    { field: "beds_postpartum", type: "string", minCoverage: 0.9 },
    { field: "beds_infant", type: "string", minCoverage: 0.9 },
  ],
  "welfare/elderly_care_homes_national_v2.geojson": [
    { field: "uid", type: "string" },
    { field: "name", type: "string" },
    { field: "coord_precision", type: "string" },
    { field: "attr_type", type: "string", minCoverage: 0.9 },     // 公私別分色（1,090/1,160 = 94.0%）
    { field: "beds_approved", type: "string", minCoverage: 0.9 }, // ⚠️ 字串；半徑來源
  ],
  "welfare/disability_facilities_national.geojson": [
    { field: "uid", type: "string" },
    { field: "name", type: "string" },
    { field: "coord_precision", type: "string" },
    // ⚠️ 字串；使用率的分子分母（266/334 = 79.6%，其餘 68 筆整組 key 不存在 → 灰）
    { field: "quota_resident", type: "string", minCoverage: 0.75 },
    { field: "actual_resident", type: "string", minCoverage: 0.75 },
  ],
  "welfare/ltc_institutions_national.geojson": [
    { field: "uid", type: "string" },
    { field: "name", type: "string" },
    { field: "coord_precision", type: "string" },
    { field: "sub_code", type: "string" },                 // T0601-T0604 四分色，100%
  ],
  "welfare/childcare_centers_national.geojson": [
    { field: "uid", type: "string" },
    { field: "name", type: "string" },
    { field: "coord_precision", type: "string" },
  ],
  "welfare/child_services_national.geojson": [
    { field: "uid", type: "string" },
    { field: "name", type: "string" },
    { field: "coord_precision", type: "string" },
    { field: "welfare_class", type: "string" },            // 三類混裝分色，100%
    // ⚠️ 唯一非 100% 的基本欄（1,391/1,396）—— 5 筆地址解不出縣市，不是漏抓
    { field: "city", type: "string", minCoverage: 0.99 },
  ],
  "welfare/welfare_gov_offices_national.geojson": [
    { field: "uid", type: "string" },
    { field: "name", type: "string" },
    { field: "coord_precision", type: "string" },
    { field: "sub_code", type: "string" },                 // popup 類別名；⚠️ T0103 已在上游排除
  ],
  "welfare/mental_health_facilities_national.geojson": [
    { field: "uid", type: "string" },
    { field: "name", type: "string" },
    { field: "coord_precision", type: "string" },
    { field: "sub_code", type: "string" },                 // 五分色，100%
  ],
  "welfare/social_work_orgs_national.geojson": [
    { field: "uid", type: "string" },
    { field: "name", type: "string" },
    { field: "coord_precision", type: "string" },
    { field: "sub_code", type: "string" },
  ],
  // 🎓 教育（第 38 主題）：6 個點層共用此檔，全靠 school_level / region_type 做 filter
  "education/schools.geojson": [
    { field: "school_level", type: "string" },            // 9 種原始值 → fold 成 5 級（educationTypes）；null 會讓該點從 5 個學制層全數消失
    { field: "school_name", type: "string" },
    // ⚠️ nullable！4,315 筆中 3,163 筆是 JSON null（非偏遠）→ 前端不能用 ["has"] 判斷
    { field: "region_type", type: "string", nullable: true },
    { field: "city", type: "string" },
    { field: "district", type: "string" },
  ],
  // 🎓 教育 學區面（W2）：高中就學區 15 面（縣市級）
  // ⚠️ 國中小學區 school_district_k12 是 PMTiles，本測試只吃 GeoJSON → 不在此列。
  //    那層的欄位守門（lin_specs 空字串比例、is_shared、level 分布）該做在上游 pipeline。
  "education/school_district_senior.geojson": [
    { field: "district", type: "string" },               // popup 標題（如「基北區」）
    { field: "counties", type: "string" },               // 涵蓋縣市字串
    { field: "cross_district_rules", type: "string" },   // 跨區就讀規則，最長 685 字
    // ⚠️ 字串！15 筆實測全是 str（上游 06_enrich.py 排序時還要 .astype(int)）。
    //    分色 districtSeniorColorExpr 因此必須 to-number 再取模，前端也不能用 typeof === "number"。
    { field: "district_no", type: "string" },
  ],
  // 🎓 教育 幼托補習（W3）：⚠️ 這幾份保留上游**原始中文欄位名**，popup 直接取中文 key
  //    → 上游一改欄名，popup 不會報錯只會整片空白，這裡是唯一守門。
  // ⚠️ cram_schools 是 PMTiles（17,137 點），本測試只吃 GeoJSON → 不在此列。
  //    那層的欄位守門（`短期補習班類別` 14 值、`各地短期補習班數量` 禁用欄）該做在上游 pipeline。
  "education/kindergartens.geojson": [
    { field: "學校名稱", type: "string" },
    { field: "公/私立", type: "string" },              // 公立/私立 二色分色的唯一依據
    { field: "地址", type: "string" },
    { field: "precision", type: "string" },            // interpolated → opacity 降 45% + popup 標示
  ],
  "education/afterschool_care.geojson": [
    // ⚠️ 名稱欄是 `名稱` 不是「學校名稱」、縣市欄是 `縣市` 不是「縣市名稱」 —— 與幼兒園不同套
    { field: "名稱", type: "string" },
    { field: "地址", type: "string" },
    { field: "precision", type: "string" },
  ],
  "education/mutual_care.geojson": [
    { field: "學校名稱", type: "string" },             // 與幼兒園同名（故 popup 共用 panel）
    { field: "地址", type: "string" },
    { field: "precision", type: "string" },
  ],
  // 🎓 大專校別學生數：⚠️ 這份是**英文欄位**（與上面三份中文欄位不同套）
  "education/university_students.geojson": [
    { field: "school_name", type: "string" },
    // ⚠️ nullable！159 筆中 21 筆是 null（進修學院/空大 10 歸母校、宗教研修 9 不在統計、
    //    停辦改名 2）→ bubble 半徑走 case 分支給固定小灰點，popup 顯示「無學生數統計」。
    //    契約若漏寫 nullable，minCoverage 預設 1 會直接紅燈提醒（也提醒別把 null 當 0）。
    { field: "students_total", type: "number", nullable: true },
  ],
  // 💉 減害服務 5 檔（2026-10-06）：清潔針具的服務類型篩選全靠 3 個 boolean flag，
  //    型別若漂成字串，`== true` 全不成立 → 篩選後整層空白；`*_is_24h` 上游誠實保留 null。
  "harm_reduction/needle_points.geojson": [
    { field: "name", type: "string" },
    { field: "has_education_station", type: "boolean" },
    { field: "has_vending_machine", type: "boolean" },
    { field: "has_return_bin", type: "boolean" },
    { field: "education_is_24h", type: "boolean", nullable: true },
    { field: "vending_is_24h", type: "boolean", nullable: true },
    { field: "return_bin_is_24h", type: "boolean", nullable: true },
    { field: "geocode_precision", type: "string" },
  ],
  "harm_reduction/drug_treatment_facilities.geojson": [
    { field: "name", type: "string" },
    { field: "category", type: "string" },
    { field: "has_methadone", type: "boolean" },
    { field: "has_buprenorphine", type: "boolean" },
    // 第二批：月報服藥人數（130/226 有值）；無月報＝null，不可當 0
    { field: "maintenance_month", type: "string", nullable: true },
    { field: "methadone_patients", type: "number", nullable: true },
    { field: "buprenorphine_patients", type: "number", nullable: true },
  ],
  "harm_reduction/hiv_selftest_outlets.geojson": [
    { field: "name", type: "string" },
    { field: "channel", type: "string" },
  ],
  "harm_reduction/hiv_testing_sites.geojson": [
    { field: "name", type: "string" },
    { field: "category", type: "string" },
  ],
  "harm_reduction/drug_prevention_centers.geojson": [
    { field: "name", type: "string" },
    { field: "address", type: "string" },
  ],
  // 💉 減害服務第二批（2026-10-06）：flag 篩選欄位型別漂成字串 → `== true` 全不成立 → 整層空白
  "harm_reduction/alcohol_treatment_facilities.geojson": [
    { field: "name", type: "string" },
    { field: "is_alcohol_designated", type: "boolean" },
    { field: "in_subsidy_program", type: "boolean" },
    { field: "is_dui_assessment", type: "boolean" },
    { field: "also_drug_treatment", type: "boolean" },
  ],
  "harm_reduction/prep_service_sites.geojson": [
    { field: "name", type: "string" },
    { field: "public_funded", type: "boolean" },
    { field: "self_paid", type: "boolean" },
  ],
  "harm_reduction/internet_addiction_services.geojson": [
    { field: "name", type: "string" },
    { field: "service_type", type: "string" },
    { field: "special_clinic", type: "boolean" },
  ],
  "harm_reduction/offender_aftercare_offices.geojson": [
    { field: "name", type: "string" },
    { field: "office_type", type: "string" },
  ],
  "harm_reduction/smoking_cessation_providers.geojson": [
    { field: "name", type: "string" },
    { field: "facility_type", type: "string" },
    { field: "service_clinic", type: "boolean" },
    { field: "service_counseling", type: "boolean" },
  ],
  "harm_reduction/anti_drug_pharmacies.geojson": [
    { field: "name", type: "string" },
    { field: "program", type: "string" },
  ],
  "harm_reduction/condom_outlets.geojson": [
    { field: "name", type: "string" },
    { field: "outlet_type", type: "string" },
    { field: "item_confirmed", type: "boolean" },
  ],
  "harm_reduction/therapeutic_communities.geojson": [
    { field: "name", type: "string" },
    { field: "service_modes", type: "string" },
    { field: "is_therapeutic_community", type: "boolean" },
  ],
  // ⛰️ 崩塌（2026-10-06）：年度版本篩選 `["==", ["get","year_roc"], 115]` 靠數字型別，漂成字串整層空白。
  "hazards/landslide_dod_areas.geojson": [
    { field: "year_roc", type: "number" },
    { field: "risk", type: "string" },
    { field: "dwelling_count", type: "number", nullable: true },
  ],
  "hazards/landslide_dod_impact_20261201.geojson": [
    { field: "year_roc", type: "number" },
    { field: "risk", type: "string" },
    { field: "total_res", type: "number", nullable: true },
  ],
  // 🗺️ atlas 批次 2026-10：分色／篩選依賴欄（year 篩選用 to-string 比對，但仍釘數字型別免得上游漂移）。
  "indigenous_rural/indigenous_tribes.geojson": [
    { field: "ethnic_group", type: "string", nullable: true },
    { field: "in_current_approved_list", type: "boolean" },
  ],
  "indigenous_rural/indigenous_isolation_risk_areas.geojson": [{ field: "cause_combo", type: "string" }],
  // 文化、觀光、原民補強 G35（2026-10-31）：面著色依 ethnic_group／hakka_accent；popup 依 county／town／dialects／hakka_ratio。
  "indigenous_rural/indigenous_regions_55.geojson": [{ field: "county", type: "string" }, { field: "town", type: "string" }, { field: "office_website", type: "string", nullable: true }],
  "indigenous_rural/indigenous_language_dialects.geojson": [{ field: "ethnic_group", type: "string" }, { field: "ethnic_groups", type: "string" }, { field: "dialects", type: "string" }, { field: "county", type: "string" }, { field: "town", type: "string" }],
  "indigenous_rural/hakka_cultural_zones.geojson": [{ field: "hakka_accent", type: "string" }, { field: "hakka_ratio", type: "number" }, { field: "county", type: "string" }, { field: "town", type: "string" }],
  "marine/cetacean_strandings.geojson": [
    { field: "event_year", type: "number" },
    { field: "animal_status", type: "string" },
    { field: "coord_status", type: "string" },
  ],
  "marine/sea_turtle_strandings.geojson": [
    { field: "event_year", type: "number" },
    { field: "species_zh", type: "string" },
    { field: "coord_status", type: "string" },
  ],
  "marine/beach_water_quality.geojson": [{ field: "latest_water_level_code", type: "string" }],
  "marine/marine_pollution_incidents.geojson": [{ field: "case_level", type: "string" }],
  "marine/marine_microplastics_stations.geojson": [{ field: "surface_mean_total_per_m3", type: "number", nullable: true }],
  "geo/freeway_interchanges.geojson": [{ field: "facility_type", type: "string" }],
  "geo/freeway_eco_sensitive_sections.geojson": [{ field: "sensi_level", type: "number" }],
  "geo/provincial_road_emergency_bays.geojson": [{ field: "in_latest_list", type: "boolean" }],
  "geo/triangulation_points_moi.geojson": [{ field: "grade", type: "number" }],
  "geo/wra_floodgates_central.geojson": [{ field: "gate_kind", type: "string" }],
  "geo/wra_iow_structure_monitoring.geojson": [{ field: "structure_category", type: "string" }],
  "geo/wra_dredging_points.geojson": [{ field: "status", type: "string" }],
  "geo/wra_ecology_survey_sites.geojson": [{ field: "species_count", type: "number" }],
  // 🌊 海域保護與漁業 G08（2026-10-17）：popup 依賴欄（魚礁 point_basis 決定「非官方中心」說明）。
  "marine/nature_reserves.geojson": [{ field: "name", type: "string" }, { field: "source_area_ha", type: "number", nullable: true }],
  "marine/wildlife_protected_areas.geojson": [{ field: "name", type: "string" }, { field: "source_area_ha", type: "number", nullable: true }],
  // 🌊 海洋保育補接 G33（2026-10-29）：著色依 category；popup 依 counties／law／data_provider；站位 popup 依 region／ecosystem_type。
  "marine/marine_wildlife_areas.geojson": [{ field: "name", type: "string" }, { field: "category", type: "string" }, { field: "counties", type: "string" }, { field: "law", type: "string" }, { field: "data_provider", type: "string" }],
  "marine/marine_ecological_monitoring_sites.geojson": [{ field: "name", type: "string" }, { field: "region", type: "string" }, { field: "ecosystem_type", type: "string" }, { field: "description", type: "string" }],
  "marine/open_fishing_locations.geojson": [{ field: "county", type: "string" }],
  "marine/artificial_reef_areas.geojson": [{ field: "point_basis", type: "string" }, { field: "geometry_kind", type: "string" }],
  "marine/protected_reef_areas.geojson": [{ field: "point_basis", type: "string" }, { field: "geometry_kind", type: "string" }],
  "marine/set_net_fishing_areas.geojson": [{ field: "county", type: "string" }, { field: "license_no", type: "string", nullable: true }],
  // 🕳️ 地層下陷＋海堤 G19（2026-10-17）：popup／RPC 依賴欄（id＝RPC p_station_id；obs_count 0 不打 RPC）。
  "hazards/land_subsidence_stations.geojson": [{ field: "id", type: "string" }, { field: "station_type", type: "string" }, { field: "obs_count", type: "number" }, { field: "trend_per_year", type: "number", nullable: true }],
  "hazards/seawall_zones.geojson": [{ field: "name", type: "string" }, { field: "org_label", type: "string" }],
  // 🎟️ 文化幣藝文消費點 G23（2026-10-24）：著色／篩選依 category；popup 依 coord_status／county_check 顯示座標說明。
  // 🏡 原民會文化健康站 G20（2026-10-24）：著色／篩選依 kind；鄉鎮中心圈依 station_count 定半徑、popup 列 station_names。
  // 🏛️ 國營事業與國有資產 G16（2026-10-24）：著色／篩選依類型代碼；popup 顯示定位精度與旗標。
  "state_assets/twc_service_offices.geojson": [{ field: "unit_type", type: "string" }, { field: "shared_site_count", type: "number" }],
  "state_assets/twc_water_facilities.geojson": [{ field: "facility_type", type: "string" }, { field: "existing_large_plant_name", type: "string", nullable: true }, { field: "design_capacity_cmd", type: "number", nullable: true }, { field: "name_encoding_issue", type: "boolean" }, { field: "coord_status", type: "string" }],
  "state_assets/taisugar_sugar_mills.geojson": [{ field: "geocode_precision", type: "string" }, { field: "coord_status", type: "string" }],
  "state_assets/state_property_tender_listings.geojson": [{ field: "property_kind", type: "string" }, { field: "geocode_precision", type: "string" }, { field: "spatial_check", type: "string" }, { field: "town_name_basis", type: "string" }, { field: "land_area_sqm", type: "number", nullable: true }, { field: "announced_land_value_per_sqm", type: "number", nullable: true }],
  // 💳 金融服務據點 G10（2026-10-24）：著色／篩選依 institution_category；popup 依 geocode_precision／spatial_check 顯示定位說明。（ATM 是 PMTiles，由 pmtilesContract 守 sourceLayer）
  "finance/financial_branches_fisc.geojson": [{ field: "institution_category", type: "string" }, { field: "geocode_precision", type: "string" }, { field: "coord_source", type: "string" }, { field: "spatial_check", type: "string", nullable: true }],
  // 💳 金融服務據點延伸 G10 延伸（2026-10-24）：著色／篩選依 institution_type；popup 依 geocode_precision／spatial_check／source_date_kind 顯示定位與名冊日期。
  "finance/securities_futures_institutions.geojson": [{ field: "institution_type", type: "string" }, { field: "geocode_precision", type: "string" }, { field: "coord_source", type: "string" }, { field: "spatial_check", type: "string", nullable: true }, { field: "proprietary_desk", type: "number" }, { field: "source_date_kind", type: "string" }],
  "finance/insurance_institutions.geojson": [{ field: "institution_type", type: "string" }, { field: "office_level", type: "string" }, { field: "geocode_precision", type: "string" }, { field: "coord_source", type: "string" }, { field: "spatial_check", type: "string", nullable: true }, { field: "source_date_kind", type: "string" }],
  // 💱 郵局外幣現鈔經辦局 G10 外幣（2026-10-25）：單色點；popup 依 geocode_precision／spatial_check 顯示定位，zip6 顯示郵遞區號。
  "finance/post_office_fx_cash_counters.geojson": [{ field: "name", type: "string" }, { field: "zip6", type: "string" }, { field: "geocode_precision", type: "string" }, { field: "coord_source", type: "string" }, { field: "spatial_check", type: "string", nullable: true }, { field: "source_date_kind", type: "string" }],
  "welfare/cultural_health_stations.geojson": [{ field: "kind", type: "string" }, { field: "precision", type: "string" }, { field: "station_count", type: "number", nullable: true }, { field: "station_names", type: "string", nullable: true }],
  "tourism/tourism_service_sites.geojson": [{ field: "name", type: "string" }, { field: "site_class", type: "string" }, { field: "address", type: "string" }, { field: "source_updated", type: "string" }],
  "tourism/visitor_spot_stats.geojson": [{ field: "name", type: "string" }, { field: "latest_annual", type: "number", nullable: true }, { field: "annual_visitors", type: "string" }, { field: "match_method", type: "string" }, { field: "coord_basis", type: "string" }],
  "culture/culture_coin_venues.geojson": [{ field: "category", type: "string" }, { field: "sub_category", type: "string" }, { field: "coord_status", type: "string" }, { field: "county_check", type: "string" }],
};

/**
 * Immutable static artifacts that the frontend contract pins to an exact payload.
 * Only versioned files belong here; mutable aliases would make every legitimate
 * refresh look like an unexplained production drift.
 */
const STATIC_ARTIFACT_SHA256: Record<string, string> = {
  "business_registry/common_registration_addresses_202608_r2.geojson":
    "bf78dc3cdd7524a038c2b73ea0c72b4511314e552397c65a763821d0e876d6c1",
  "business_registry/company_filters_202608_r2.json":
    "eac748b712faf4dd39dc414d4c3f3dfa2c778a2bab38a8031d37ae1e8ee0599f",
};

describe("immutable 靜態資料 checksum contract", () => {
  for (const [url, expected] of Object.entries(STATIC_ARTIFACT_SHA256)) {
    it(`${url} SHA-256 未漂移`, () => {
      const path = `public/${url}`;
      if (!assetAvailable(path)) {
        console.log(`⚠ ${url} 本機不存在（S3 管理），跳過`);
        return;
      }
      const actual = createHash("sha256").update(readFileSync(path)).digest("hex");
      expect(actual, `${url} 內容已漂移；請確認是否應產新版本檔名`).toBe(expected);
    });
  }
});

describe("前端硬依賴欄位契約", () => {
  for (const [url, contracts] of Object.entries(FIELD_CONTRACTS)) {
    it(`${url} 的關鍵欄位型別/覆蓋率未漂移`, () => {
      if (!assetAvailable(`public/${url}`)) {
        console.log(`⚠ ${url} 本機不存在（S3 管理），跳過`);
        return;
      }
      const features = loadFeatures(url);
      const problems: string[] = [];
      for (const c of contracts) {
        let present = 0;
        const wrongTypes = new Set<string>();
        for (const f of features) {
          const v = (f.properties ?? {})[c.field];
          if (v === null || v === undefined) continue;
          present++;
          if (typeof v !== c.type) wrongTypes.add(typeof v);
        }
        const coverage = present / features.length;
        const minCoverage = c.minCoverage ?? (c.nullable ? 0 : 1);
        if (wrongTypes.size > 0) {
          problems.push(
            `${c.field}: 契約寫 ${c.type}，實際出現 ${[...wrongTypes].join("/")} ` +
            `→ 前端若用 typeof 判型會靜默失效`,
          );
        }
        if (coverage < minCoverage) {
          problems.push(`${c.field}: 覆蓋率 ${(coverage * 100).toFixed(1)}% < 契約要求 ${(minCoverage * 100).toFixed(0)}%`);
        }
      }
      expect(
        problems,
        `${url} 欄位契約不符（上游改了欄位，下游要跟改）：\n  ${problems.join("\n  ")}`,
      ).toEqual([]);
    });
  }
});

describe("工商登記 B3 filter contract", () => {
  it("202608 r2 contract 與共用 B1 r2 PMTiles 契約一致且不發布 PII", () => {
    const path = "public/business_registry/company_filters_202608_r2.json";
    expect(existsSync(path), "B3 r2 dated contract 未 staged").toBe(true);
    const data = JSON.parse(readFileSync(path, "utf8")) as Record<string, any>;
    expect(data.snapshot).toBe("202608");
    expect(data.semantics).toContain("不代表即時或目前營業狀態");
    expect(data.pmtiles?.source_layer).toBe("company_points");
    expect(data.pmtiles?.feature_count).toBe(654165);
    expect(data.pmtiles?.fields).toEqual([
      "company_name", "capital_total", "capital_q", "is_manufacturing", "categories", "industry_mid",
      "setup_year", "county", "addr_mismatch", "is_listed", "has_trademark",
    ]);
    expect(data.filters?.industry_mid?.options).toHaveLength(89);
    expect(data.filters?.industry_mid?.options?.[0]?.value).toBe("01");
    expect(COMPANY_INDUSTRY_MID_OPTIONS).toEqual(
      data.filters.industry_mid.options.map((o: { value: string; label: string }) => ({
        value: o.value, label: `${o.value} ${o.label}`,
      })),
    );
    expect(data.privacy?.pii_fields_published).toEqual([]);
  });
});
