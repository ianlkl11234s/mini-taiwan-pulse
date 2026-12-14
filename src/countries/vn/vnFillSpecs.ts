/**
 * 越南補洞（2026-12-15）3 層規格：燈塔與航標、渡輪航線、安江省種植分區。
 * 併進 `VN_DATA_SPECS`（vnDataLayers.ts）一起走越南規格引擎；資料、處理、查重與不做的項目見 taipei-gis-analytics
 * `docs/topic-research/vietnam_opendata/fill_20261215/PLAN.md` 與各 `_manifest.json`。
 * 不 import vnDataLayers（它 import 本檔）；輔助函式在此各寫一份。
 * 南海：海事兩層「照來源資料顯示設施點」，圖例與說明不寫哪國擁有、不加主權主張；落在 34 省面外的點省欄為空。
 * 配色：避開越南既有同主題色（交通：車站琥珀／紫／天藍、機場港口天藍與青、道路紅／橘／黃、鐵道紫；農業：養殖粉紅、農田邊界萊姆、農路琥珀褐、土壤褐）。
 */
import type { L3, PhCat, PhCatGetter, PhField, PhNote } from "../../data/intlLayerShared";
import type { VnDataKey } from "./keys";
import type { PhLayerSpec } from "../../data/intlLayerShared";

type Spec = PhLayerSpec<VnDataKey>;
const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const propGetter = (prop: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", prop], ""]], js: (p) => str(p[prop]) });
const constGetter = (v: string): PhCatGetter => ({ expr: ["literal", v], js: () => v });
const cat = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat => ({ id, values: [id], color, label: l3(zh, en, ja), ...extra });
const catMap = (cats: readonly PhCat[]): Record<string, L3> => Object.fromEntries(cats.flatMap((c) => c.values.map((v) => [v, c.label])));
const loading = (zh: string, en: string, ja: string): L3 => l3(`越南${zh}載入中`, `Loading Vietnam ${en}`, `ベトナムの${ja}を読み込み中`);
const AT = "2026-12-15";
const OSM_URL = "https://www.openstreetmap.org/copyright";
const OSM_ORG = l3("© OpenStreetMap contributors（ODbL），via Geofabrik vietnam-latest（快照 2026-12-13）", "© OpenStreetMap contributors (ODbL), via Geofabrik vietnam-latest (snapshot 2026-12-13)", "© OpenStreetMap contributors（ODbL）、Geofabrik vietnam-latest 経由（2026-12-13 のスナップショット）");
const PROV: PhField = { prop: "province_name", label: l3("省（34 省新制）", "Province (2025)", "省（2025 新制）") };
const NEAREST: PhNote = { text: l3("點落在省界外（岸邊、河道），省份取最近的省", "Point lies outside province polygons (shore, river); nearest province used", "点が省界の外（海岸・河道）にあり、最寄りの省を採用"), when: (p) => str(p.province_method) === "nearest" };
const OFF_PROVINCE: PhNote = { text: l3("位置在 34 省面之外（海上或離岸島礁），不歸屬任何省", "Located outside the 34 province polygons (at sea or on offshore islets); not assigned to any province", "34 省の面の外（海上・沖合の島礁）にあり、どの省にも属さない"), when: (p) => str(p.province_method) === "outside" };
const YES_NO: Record<string, L3> = { yes: l3("是", "Yes", "はい"), no: l3("否", "No", "いいえ") };

// ───── 燈塔與航標 ─────
const AID_CATS: readonly PhCat[] = [
  cat("lighthouse", "#d946ef", "燈塔", "Lighthouse", "灯台", { radius: 6 }),
  cat("light", "#22d3ee", "其他航標燈", "Other navigation light", "その他の航路標識灯", { radius: 4.5 }),
  cat("beacon", "#fb923c", "燈樁（燈標）", "Beacon", "灯標", { radius: 4 }),
  cat("buoy", "#3b82f6", "浮標", "Buoy", "ブイ", { radius: 3.5 }),
];

// ───── 安江種植分區 ─────
const CROP_CATS: readonly PhCat[] = [
  cat("perennial", "#22a559", "多年生作物（果樹等）", "Perennial crops (orchards etc.)", "多年生作物（果樹など）"),
  cat("rice3", "#e6b800", "三季稻", "Triple rice", "三期作の稲"),
  cat("rice2", "#fb923c", "二季稻", "Double rice", "二期作の稲"),
  cat("rice1", "#b45309", "一季稻", "Single rice", "一期作の稲"),
  cat("rice_upland", "#14b8a6", "二季稻加旱作", "Double rice + upland crop", "二期作の稲＋畑作"),
  cat("cashew", "#8b5cf6", "腰果", "Cashew", "カシューナッツ"),
  cat("pepper", "#ef4444", "胡椒", "Pepper", "コショウ"),
  cat("pineapple", "#0ea5e9", "鳳梨", "Pineapple", "パイナップル"),
  cat("other", "#94a3b8", "其他（椰子加鳳梨、旱作）", "Other (coconut + pineapple, upland crop)", "その他（ココナッツ＋パイナップル、畑作）"),
];

export const VN_FILL_SPECS: readonly Spec[] = [
  {
    key: "vnNavAids", file: "vn_nav_aids_osm.pmtiles", sourceId: "vn-nav-aids", srcMinzoom: 4, srcMaxzoom: 14, color: "#d946ef", count: 149, opacity: 0.95,
    parts: [{ id: "vn-nav-aids-circle", sourceLayer: "aids", geom: "point", minzoom: 4, cat: propGetter("kind") }],
    cats: AID_CATS,
    title: { props: ["name", "name_en"], fallback: l3("航標", "Navigation aid", "航路標識"), fallbackBy: { prop: "kind", map: catMap(AID_CATS) } },
    fields: [
      { prop: "kind", label: l3("類型", "Kind", "種類"), map: catMap(AID_CATS) },
      { prop: "name_en", label: l3("英文名", "English name", "英語名"), unlessSameAs: "name" },
      { prop: "height_m", label: l3("高度", "Height", "高さ"), kind: "num", unit: "m", digits: 1 },
      { prop: "range_nm", label: l3("光達距離", "Light range", "光達距離"), kind: "num", unit: "nm", digits: 1 },
      { prop: "character", label: l3("燈質（來源原文）", "Light character (as in source)", "灯質（原文）"), kind: "code" },
      { prop: "colour", label: l3("燈色（來源原文）", "Light colour (as in source)", "灯色（原文）") },
      { prop: "wikidata", label: l3("Wikidata 編號", "Wikidata ID", "Wikidata ID"), kind: "code" },
      { prop: "osm_id", label: l3("OSM 編號", "OSM id", "OSM ID"), kind: "code" },
      PROV,
    ],
    legendNotes: [
      l3("OpenStreetMap 志工標註的燈塔 103、燈樁 16、浮標 26、其他航標燈 4（共 149 處）；燈塔與其他燈 150 公尺內重複標註已合併 4 處；非官方，不可用於航行", "149 aids tagged by OpenStreetMap volunteers: 103 lighthouses, 16 beacons, 26 buoys and 4 other navigation lights; duplicates within 150 m merged (4); unofficial, not for navigation", "OpenStreetMap のボランティアが付けた 149 か所：灯台 103・灯標 16・ブイ 26・その他の航路標識灯 4。150 m 以内の重複 4 件を統合。非公式で航海には使えない"),
      l3("未找到可下載的官方名冊（查過 HDX、Open Development Mekong 與網路搜尋）；有點不代表完整，沒有點也不代表沒有", "No downloadable official register was found (HDX, Open Development Mekong and web search checked); present points are not a complete list, and absence does not mean none", "ダウンロードできる公式名簿は見つからなかった（HDX・Open Development Mekong・Web 検索を確認）。点があっても網羅とは限らず、ないからといって存在しないとは限らない"),
      l3("南海 Hoàng Sa／Trường Sa 不輸出（剔除 38 處：燈塔 7、浮標 31）；另剔除北部灣離岸浮標 1 處；近岸點若在省面外 25 公里內，省欄填最近省；營運者欄因部分標註寫單位所屬而不輸出", "South China Sea (Hoàng Sa / Trường Sa) is not output (38 removed: 7 lighthouses, 31 buoys); 1 offshore buoy in the Gulf of Tonkin also removed; nearshore points outside province polygons (within 25 km) carry the nearest province; the operator field is not output because some tags name the unit's affiliation", "南シナ海 Hoàng Sa／Trường Sa は出力しない（38 か所を除外：灯台 7・ブイ 31）。トンキン湾の沖合ブイ 1 か所も除外。省の面の外 25 km 以内の沿岸の点は最寄りの省を記載。一部の記載に所属が含まれるため運営者欄は出力しない"),
    ],
    popupNotes: [NEAREST],
    sourceOrg: OSM_ORG, sourceUrl: OSM_URL, license: "ODbL 1.0", fetchedAt: AT,
    loading: loading("燈塔與航標", "lighthouses and navigation aids", "灯台と航路標識"),
  },
  {
    key: "vnFerryRoutes", file: "vn_ferries_osm.pmtiles", sourceId: "vn-ferry-routes", srcMinzoom: 4, srcMaxzoom: 12, color: "#10b981", count: 522, opacity: 0.9,
    parts: [{ id: "vn-ferry-routes-line", sourceLayer: "routes", geom: "line", minzoom: 4, cat: constGetter("route"), lineWidth: { route: [2.6, 4] } }],
    cats: [cat("route", "#10b981", "渡輪航線（示意）", "Ferry route (schematic)", "フェリー航路（概略）")],
    dashLabel: null,
    title: { props: ["name", "name_en"], fallback: l3("渡輪航線", "Ferry route", "フェリー航路") },
    fields: [
      { prop: "name_en", label: l3("英文名", "English name", "英語名"), unlessSameAs: "name" },
      { prop: "operator", label: l3("營運者", "Operator", "運営者") },
      { prop: "from", label: l3("起點", "From", "起点") },
      { prop: "to", label: l3("終點", "To", "終点") },
      { prop: "duration", label: l3("航行時間（來源原文）", "Duration (as in source)", "所要時間（原文）") },
      { prop: "vehicles", label: l3("載運車輛", "Carries vehicles", "車両の搭載"), map: YES_NO },
      { prop: "cross_border", label: l3("碰到鄰國陸地", "Touches a neighbouring country", "隣国の陸地に接する"), map: YES_NO },
      { prop: "n_directions", label: l3("合併的方向數", "Directions merged", "統合した方向数"), kind: "num" },
      { prop: "osm_id", label: l3("OSM 編號", "OSM id", "OSM ID"), kind: "code" },
      PROV,
    ],
    legendNotes: [
      l3("OpenStreetMap 的渡輪航線 522 條（關聯 3 條、獨立線 519 條；往返相同路徑合併 2 條），其中 317 條有名稱；示意線，不是時刻表或航道", "522 OpenStreetMap ferry routes (3 relations and 519 standalone lines; 2 identical two-way paths merged), 317 of them named; schematic lines, not timetables or fairways", "OpenStreetMap のフェリー航路 522 本（リレーション 3・単独の線 519。往復で同じ経路 2 本を統合）で、名称があるのは 317 本。概略線で、時刻表や航路ではない"),
      l3("南海 Hoàng Sa／Trường Sa 不輸出（剔除 3 條）；碰到鄰國陸地的航線整條保留（1 條）；Geofabrik 越南切檔外的段可能被截斷；停航的渡輪可能仍留在 OSM", "South China Sea (Hoàng Sa / Trường Sa) is not output (3 removed); routes touching a neighbouring country's land are kept whole (1); segments outside the Geofabrik Vietnam extract may be cut; suspended ferries may remain in OSM", "南シナ海 Hoàng Sa／Trường Sa は出力しない（3 本を除外）。隣国の陸地に接する航路は全線を残す（1 本）。Geofabrik のベトナム抽出範囲外の区間は切れていることがある。運休中のフェリーが OSM に残っていることもある"),
      l3("OSM 沒有畫成航線的渡輪不會出現；覆蓋依 OSM 社群", "Ferries not mapped as routes in OSM do not appear; coverage depends on the OSM community", "OSM に航路として描かれていないフェリーは表示されない。網羅度は OSM コミュニティ次第"),
    ],
    popupNotes: [OFF_PROVINCE, NEAREST],
    sourceOrg: OSM_ORG, sourceUrl: OSM_URL, license: "ODbL 1.0", fetchedAt: AT,
    loading: loading("渡輪航線", "ferry routes", "フェリー航路"),
  },
  {
    key: "vnAngiangCrops", file: "vn_angiang_crops.pmtiles", sourceId: "vn-angiang-crops", srcMinzoom: 5, srcMaxzoom: 13, color: "#22a559", count: 18636, opacity: 0.7,
    parts: [{ id: "vn-angiang-crops-fill", sourceLayer: "crops", geom: "fill", minzoom: 5, cat: propGetter("type_code"), lowZoomHalo: { maxzoom: 10, width: [4, 1.5], blur: [2, 1] } }],
    cats: CROP_CATS,
    title: { props: [], fallback: l3("種植分區", "Cropping zone", "作付区分"), fallbackBy: { prop: "type_code", map: catMap(CROP_CATS) } },
    fields: [
      { prop: "type_code", label: l3("分區類別", "Zone type", "区分"), map: catMap(CROP_CATS) },
      { prop: "land_use", label: l3("分區類別（越南文原文）", "Zone type (Vietnamese)", "区分（ベトナム語原文）") },
      { prop: "old_commune", label: l3("舊社（改制前）", "Former commune", "旧社（再編前）") },
      { prop: "old_district", label: l3("舊縣（改制前）", "Former district", "旧県（再編前）") },
      PROV,
    ],
    legendNotes: [
      l3("只涵蓋安江省（原堅江範圍），其他 33 省未涵蓋；來源是規劃的種植分區，不是實際種植面積", "Covers An Giang only (former Kiên Giang area); the other 33 provinces are not covered. The source is planned cropping zones, not the area actually planted", "An Giang 省（旧 Kiên Giang の範囲）のみ。他の 33 省は未収録。出典は計画上の作付区分で、実際の作付面積ではない"),
      l3("18,636 面；來源表共 27,461 面，其中稻蝦 5,312、稻魚 3,513 與「安江養殖用地」是同一批面（8,825 面），不重複收", "18,636 zones; the source table has 27,461, of which 5,312 rice–shrimp and 3,513 rice–fish zones (8,825) are the same polygons as the An Giang Aquaculture Land layer and are not repeated", "18,636 面。出典表は 27,461 面で、うち稲エビ 5,312・稲魚 3,513（計 8,825 面）は「An Giang 養殖用地」層と同じ面のため重複して収録しない"),
      l3("只標位置與分區類別；面積、戶數、產量不顯示。授權未明示（資料集頁無授權欄）", "Location and zone type only; area, households and output are not shown. License not stated (the dataset page has no license field)", "位置と区分のみ。面積・世帯数・生産量は表示しない。ライセンスは明示されていない（データセットのページにライセンス欄なし）"),
    ],
    popupNotes: [NEAREST],
    sourceOrg: "Sở Nông nghiệp và Môi trường tỉnh An Giang（opendata.angiang.gov.vn）", sourceUrl: "https://opendata.angiang.gov.vn/dataset/du-lieu-nong-nghiep-vung-trong-trot",
    license: l3("授權未明示", "License not stated", "ライセンスは明示されていない"), fetchedAt: AT,
    loading: loading("安江種植分區", "An Giang cropping zones", "An Giang 作付区分"),
  },
];
