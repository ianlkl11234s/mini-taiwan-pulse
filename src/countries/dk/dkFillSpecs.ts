/**
 * 丹麥補洞（2026-12-16）8 層規格：燈塔、風場名冊、配電變電站、公共供水取水井、流域區、造林補助計畫、OSM 發電設施、OSM 水廠與水塔。
 * 併進 `DK_DATA_SPECS`（dkDataLayers.ts）一起走規格引擎；資料、處理、查重與不做的項目見 taipei-gis-analytics
 * `docs/topic-research/denmark_opendata/fill_20261216/PLAN.md` 與各 `_manifest.json`。
 * 不 import dkDataLayers 的值（它 import 本檔）；色盤與輔助函式在此各寫一份。不 import mapStyleScale。
 */
import type { L3, PhCat, PhCatGetter, PhField, PhNote, PhPart } from "../../data/intlLayerShared";
import type { DkLayerSpec } from "./dkDataLayers";

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const propGetter = (prop: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", prop], ""]], js: (p) => str(p[prop]) });
const mapGetter = (prop: string, m: Readonly<Record<string, string>>, fallback: string): PhCatGetter => ({
  expr: ["match", ["to-string", ["coalesce", ["get", prop], ""]], ...Object.entries(m).flat(), fallback],
  js: (p) => m[str(p[prop])] ?? fallback,
});
const bandGetter = (prop: string, breaks: readonly number[], ids: readonly string[]): PhCatGetter => {
  const v = ["to-number", ["get", prop]];
  const expr: unknown[] = ["case", ["!=", ["typeof", ["get", prop]], "number"], "nodata"];
  breaks.forEach((b, i) => expr.push(["<", v, b], ids[i]!));
  expr.push(ids[breaks.length]!);
  return {
    expr: expr as PhCatGetter["expr"],
    js: (p) => {
      const x = p[prop];
      if (typeof x !== "number" || !Number.isFinite(x)) return "nodata";
      const i = breaks.findIndex((b) => x < b);
      return ids[i < 0 ? breaks.length : i]!;
    },
  };
};
const cat = (id: string, values: readonly string[], color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat => ({ id, values, color, label: l3(zh, en, ja), ...extra });
const idc = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat => cat(id, [id], color, zh, en, ja, extra);
const point = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`丹麥${zh}載入中`, `Loading Denmark ${en}`, `デンマークの${ja}を読み込み中`);

const [BLUE, ORANGE, , AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";
const NOT_COVERED = "#6b7280";
const AT = "2026-12-16";
const CCBY4 = l3("CC BY 4.0（可商用，須標出處）", "CC BY 4.0 (commercial use allowed, attribution required)", "CC BY 4.0（商用可・出典表示必須）");
const CC0 = l3("CC0（公眾領域，可商用）", "CC0 (public domain, commercial use allowed)", "CC0（パブリックドメイン、商用可）");
const ODBL = l3("© OpenStreetMap contributors，ODbL 1.0（相同方式分享）", "© OpenStreetMap contributors, ODbL 1.0 (share-alike)", "© OpenStreetMap contributors、ODbL 1.0（継承）");
const UNSTATED = l3("授權未明示（照公開資料使用，商用未確認）", "Licence not stated (used as published; commercial use unconfirmed)", "利用許諾の明示なし（公開データとして利用、商用は未確認）");
const EMOD_NOTE = l3("EMODnet Human Activities 的服務頁面沒有載明本資料集的授權，授權未明示", "The EMODnet Human Activities service page does not state a licence for this dataset, so the licence is not stated", "EMODnet Human Activities のサービスページにこのデータセットのライセンス記載がなく、ライセンスは明示されていない");
const OSM_ORG = "OpenStreetMap contributors（Geofabrik denmark-261204，2026-12-04）";
const OSM_URL = "https://download.geofabrik.de/europe/denmark.html";
const OSM_NOTE = l3("OSM 快照（2026-12-04）：覆蓋依社群志工，不是官方名冊，沒有點不代表沒有設施；營運者、電話、網址不輸出", "OSM snapshot (2026-12-04): coverage depends on volunteer mapping and this is not an official register, so a missing point does not mean no facility; operator, phone and website are not published", "OSM スナップショット（2026-12-04）：網羅性はボランティア次第で公式名簿ではなく、点がなくても施設がないとは限らない。運営者・電話・URL は出力しない");
const EMOD = "EMODnet Human Activities";
const EMOD_URL = "https://emodnet.ec.europa.eu/en/human-activities";

const KO_FIELDS: readonly PhField[] = [
  { prop: "ko_name", label: l3("市鎮（kommune）", "Municipality (kommune)", "自治体（kommune）") },
  { prop: "rg_name", label: l3("區（region）", "Region", "地域（region）"), unlessSameAs: "ko_name" },
];
const NEAREST: PhNote = { text: l3("位置落在市鎮界外（海岸、港區），市鎮取最近者", "Feature lies outside municipality polygons (coast or harbour); nearest used", "自治体境界の外（海岸・港湾）にあり、最寄りの自治体を採用"), when: (p) => str(p.ko_method) === "nearest" };
const OFFSHORE: PhNote = { text: l3("海上設施，不歸屬任何市鎮", "Offshore feature, not assigned to a municipality", "海上の施設で、自治体には属さない"), when: (p) => str(p.ko_method) === "outside" };
function missing(prop: string, zh: string, en: string, ja: string): PhNote {
  return { text: l3(`${zh}：來源無資料`, `${en}: no data in the source`, `${ja}：出典にデータなし`), when: (p) => p[prop] == null };
}
const HALO = (maxzoom: number) => ({ maxzoom, width: [5, 2] as const, blur: [2.5, 1] as const });

const LH_POS: Record<string, L3> = { sea: l3("海上或離岸", "At sea / offshore", "海上・沖合"), land: l3("海岸線內", "Within the coastline", "海岸線の内側") };
const WF_STATUS: Record<string, L3> = { production: l3("運轉中", "In production", "稼働中"), planned: l3("規劃中", "Planned", "計画中"), dismantled: l3("已拆除", "Dismantled", "撤去済み") };
const WELL_KIND: Record<string, L3> = { supply: l3("取水井", "Supply well", "取水井"), monitoring: l3("監測、水位觀測井", "Monitoring / water-level well", "モニタリング・水位観測井"), other: l3("其他或用途未填", "Other or use not recorded", "その他・用途未記入") };
const MARS_STATUS: Record<string, L3> = {
  applied: l3("申請中", "Application", "申請中"), committed: l3("設置承諾已發", "Establishment grant committed", "設置承諾済み"),
  established: l3("已設置", "Established", "設置済み"), consultation: l3("公聽中", "In consultation", "意見聴取中"),
};
const POWER_SRC: Record<string, L3> = {
  solar: l3("光電", "Solar", "太陽光"), fossil: l3("燃氣、燃油、燃煤", "Gas, oil, coal", "ガス・石油・石炭"), bio: l3("生質、沼氣、廢棄物", "Biomass, biogas, waste", "バイオマス・バイオガス・廃棄物"),
  hydro: l3("水力", "Hydro", "水力"), storage: l3("電池儲能", "Battery storage", "蓄電池"), other: l3("其他來源", "Other source", "その他"),
};

export const DK_FILL_SPECS: readonly DkLayerSpec[] = [
  {
    key: "dkLighthouses", file: "dk_lighthouses.pmtiles", sourceId: "dk-lighthouses", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 231,
    parts: [point("dk-lighthouses-circle", "lighthouses", 4, mapGetter("position", { land: "land", sea: "sea" }, "land"))],
    cats: [
      idc("land", AMBER, "海岸線內（112）", "Within the coastline (112)", "海岸線の内側（112）", { radius: 5 }),
      idc("sea", MAGENTA, "海上或離岸（119）", "At sea / offshore (119)", "海上・沖合（119）", { radius: 5 }),
    ],
    title: { props: ["name"], fallback: l3("燈塔", "Lighthouse", "灯台") },
    fields: [
      { prop: "arlhs_number", label: l3("ARLHS 編號", "ARLHS no.", "ARLHS 番号"), kind: "code" },
      { prop: "position", label: l3("位置", "Position", "位置"), map: LH_POS },
      ...KO_FIELDS,
    ],
    legendNotes: [
      l3("EMODnet 收錄的 ARLHS 燈塔名單，丹麥本土 231 座（海岸線內 112、海上或離岸 119）；已剔除拆除、遷移或毀損的 4 座，另 1 座座標落在瑞典側海域不輸出；名單含小型燈標與前後導標；座標取自度分，精度約百公尺", "ARLHS lighthouse list held by EMODnet, metropolitan Denmark: 231 (112 within the coastline, 119 at sea); 4 removed, relocated or destroyed lights are excluded and 1 whose coordinates fall in Swedish waters is not published; the list includes small beacons and leading lights; coordinates come from degrees and minutes, accurate to roughly 100 m", "EMODnet が保持する ARLHS 灯台リスト、デンマーク本土 231（海岸線の内側 112・海上 119）。撤去・移設・損壊 4 件は除外、座標がスウェーデン側海域の 1 件は出力しない。小型灯標・導灯を含む。座標は度分で精度は約 100 m"),
    ],
    popupNotes: [NEAREST, OFFSHORE], sourceOrg: `${EMOD} — lighthouses（ARLHS）`, sourceUrl: EMOD_URL,
    license: UNSTATED, fetchedAt: AT, opacity: 0.9, loading: loading("燈塔", "lighthouses", "灯台"), sourceNotes: [EMOD_NOTE],
  },
  {
    key: "dkWindFarms", file: "dk_wind_farms.pmtiles", sourceId: "dk-wind-farms", srcMinzoom: 4, srcMaxzoom: 14, color: VIOLET, count: 41,
    parts: [point("dk-wind-farms-circle", "farms", 4, mapGetter("status", { production: "production", planned: "planned", dismantled: "dismantled" }, "planned"), {
      size: { prop: "power_mw", title: l3("裝置容量", "Capacity", "設備容量"), bands: [{ min: 0, radius: 4, label: "<300 MW" }, { min: 300, radius: 6, label: "300–999 MW" }, { min: 1000, radius: 9, label: "≥1,000 MW" }] },
    })],
    cats: [
      idc("production", GREEN, "運轉中（2）", "In production (2)", "稼働中（2）"),
      idc("planned", VIOLET, "規劃中（38）", "Planned (38)", "計画中（38）"),
      idc("dismantled", GREY, "已拆除（1）", "Dismantled (1)", "撤去済み（1）"),
    ],
    title: { props: ["name"], fallback: l3("風場", "Wind farm", "ウィンドファーム") },
    fields: [
      { prop: "status", label: l3("狀態", "Status", "状況"), map: WF_STATUS },
      { prop: "power_mw", label: l3("裝置容量", "Capacity", "設備容量"), kind: "num", digits: 1, unit: "MW" },
      { prop: "n_turbines", label: l3("風機數", "Turbines", "風車数"), kind: "num", digits: 0 },
      { prop: "year", label: l3("啟用年（規劃中為預計年）", "Year (expected year if planned)", "運転開始年（計画中は予定年）"), kind: "year" },
      { prop: "dist_coast_km", label: l3("離岸距離", "Distance to coast", "海岸からの距離"), kind: "num", digits: 1, unit: "km" },
      { prop: "update_year", label: l3("名冊更新年", "Register updated", "名簿更新年"), kind: "year" },
      ...KO_FIELDS,
    ],
    legendNotes: [
      l3("EMODnet 風場層級名冊 41 筆（一場一點）：規劃中 38、運轉中 2、已拆除 1；現役離岸風場並未完整收錄，不能用來數現役風場，個別風機看『風機與充電站（OSM）』；圓點大小＝裝置容量", "EMODnet wind-farm register, one point per farm: 41 (38 planned, 2 in production, 1 dismantled); operating offshore farms are not completely listed, so this cannot be used to count operating farms — see the OSM wind turbine layer for individual turbines; dot size = capacity", "EMODnet のウィンドファーム名簿（1 件 1 点）41（計画中 38・稼働中 2・撤去済み 1）。稼働中の洋上ウィンドファームは網羅されておらず稼働数の集計には使えない。個別の風車は OSM 風車レイヤ参照。点の大きさ＝設備容量"),
      l3("Thybo、Odin、Bornholm Bassin Syd、Femern Bugt 四處規劃場址落在 INSPIRE 2020 海域單位面之外（近境界或專屬經濟區海面），仍保留", "Four planned sites (Thybo, Odin, Bornholm Bassin Syd, Femern Bugt) fall outside the INSPIRE 2020 maritime-unit polygons (near boundaries or in the EEZ) and are kept", "計画中の Thybo・Odin・Bornholm Bassin Syd・Femern Bugt の 4 か所は INSPIRE 2020 海域単位の外（境界付近や EEZ 海面）にあるが保持"),
    ],
    popupNotes: [OFFSHORE, missing("power_mw", "裝置容量", "Capacity", "設備容量")], sourceOrg: `${EMOD} — windfarms`, sourceUrl: EMOD_URL,
    license: UNSTATED, fetchedAt: AT, opacity: 0.9, loading: loading("風場", "wind farms", "ウィンドファーム"), sourceNotes: [EMOD_NOTE],
  },
  {
    key: "dkDsoSubstations", file: "dk_dso_substations.pmtiles", sourceId: "dk-dso-substations", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 933,
    parts: [point("dk-dso-substations-circle", "stations", 4, bandGetter("top_kv", [50, 100], ["kv_low", "kv_mid", "kv_high"]))],
    cats: [
      idc("kv_high", ORANGE, "最高電壓 ≥132 kV（87）", "Top voltage ≥132 kV (87)", "最高電圧 132 kV 以上（87）", { radius: 6 }),
      idc("kv_mid", AMBER, "最高電壓 50–60 kV（842）", "Top voltage 50–60 kV (842)", "最高電圧 50–60 kV（842）"),
      idc("kv_low", GREY, "最高電壓 ≤30 kV（4）", "Top voltage ≤30 kV (4)", "最高電圧 30 kV 以下（4）"),
      idc("nodata", NOT_COVERED, "電壓未填", "Voltage not recorded", "電圧未記入"),
    ],
    title: { props: ["name"], fallback: l3("配電變電站", "Distribution substation", "配電変電所") },
    fields: [
      { prop: "code", label: l3("站碼", "Station code", "局コード"), kind: "code" },
      { prop: "voltage_kv", label: l3("電壓等級（kV）", "Voltage levels (kV)", "電圧階級（kV）"), kind: "code" },
      { prop: "net_company", label: l3("電網公司", "Grid company", "系統事業者") },
      { prop: "cap_production_mw", label: l3("發電可併網容量（含輸電網）", "Production capacity available (incl. TSO grid)", "発電接続可能容量（送電網含む）"), kind: "num", digits: 0, unit: "MW" },
      { prop: "cap_consumption_mw", label: l3("用電可併網容量（含輸電網）", "Consumption capacity available (incl. TSO grid)", "需要接続可能容量（送電網含む）"), kind: "num", digits: 0, unit: "MW" },
      { prop: "cap_solar_mw_max", label: l3("光電可併網上限", "Solar capacity, upper bound", "太陽光接続可能容量の上限"), kind: "num", digits: 0, unit: "MW" },
      { prop: "cap_wind_mw_max", label: l3("風電可併網上限", "Wind capacity, upper bound", "風力接続可能容量の上限"), kind: "num", digits: 0, unit: "MW" },
      { prop: "connected_solar_mw", label: l3("已併網光電", "Solar connected", "接続済み太陽光"), kind: "num", digits: 0, unit: "MW" },
      { prop: "connected_wind_mw", label: l3("已併網風電", "Wind connected", "接続済み風力"), kind: "num", digits: 0, unit: "MW" },
      ...KO_FIELDS,
    ],
    legendNotes: [
      l3("Energinet 配電網（DSO）可併網容量圖 933 站（2026-01-01 發布版）：最高電壓 ≥132 kV 87、50–60 kV 842、≤30 kV 4；是配電網的 60／10 kV 等變電站，不是『輸電變電站與可併網容量』層的輸電站；容量為各站的可併網估計，缺值留空", "Energinet distribution-grid (DSO) capacity map, 933 stations (edition of 2026-01-01): top voltage ≥132 kV 87, 50–60 kV 842, ≤30 kV 4; these are 60/10 kV-type distribution substations, not the transmission stations in the 'Substations & Grid Capacity' layer; capacities are estimated connectable capacity per station, blanks mean no data", "Energinet 配電網（DSO）接続可能容量マップ 933 局（2026-01-01 版）：最高電圧 132 kV 以上 87・50–60 kV 842・30 kV 以下 4。60/10 kV 級の配電用変電所で、『送電変電所と接続可能容量』レイヤの送電局ではない。容量は局ごとの推定接続可能量で、空欄はデータなし"),
      l3("電網公司取自 ConnectionPointsInGrid（753／933 站以站碼對得上，其餘空白）；ConnectionPointsInGrid 的 1,002 個連接點約七成五與本層同址，不另開層", "Grid company taken from ConnectionPointsInGrid (753 of 933 stations match by code, the rest are blank); about 75% of its 1,002 connection points sit at the same sites as this layer, so it is not a separate layer", "系統事業者は ConnectionPointsInGrid から取得（933 局中 753 局が局コードで一致、残りは空欄）。同データの接続点 1,002 のうち約 75% が本レイヤと同一地点のため別レイヤにしない"),
    ],
    popupNotes: [missing("net_company", "電網公司", "Grid company", "系統事業者")], sourceOrg: "Energinet — Energi Data Service（GridCapacityMapDSOProductionandConsumption）", sourceUrl: "https://www.energidataservice.dk/tso-electricity/GridCapacityMapDSOProductionandConsumption",
    license: CCBY4, fetchedAt: AT, opacity: 0.85, loading: loading("配電變電站", "distribution substations", "配電変電所"),
  },
  {
    key: "dkWaterWells", file: "dk_water_wells.pmtiles", sourceId: "dk-water-wells", srcMinzoom: 4, srcMaxzoom: 14, color: TEAL, count: 5_852,
    parts: [point("dk-water-wells-circle", "wells", 4, mapGetter("kind", { supply: "supply", monitoring: "monitoring", other: "other" }, "other"), { small: true })],
    cats: [
      idc("supply", TEAL, "取水井（5,284）", "Supply wells (5,284)", "取水井（5,284）"),
      idc("monitoring", AMBER, "監測、水位觀測井（140）", "Monitoring / water-level wells (140)", "モニタリング・水位観測井（140）"),
      idc("other", GREY, "其他或用途未填（428）", "Other or use not recorded (428)", "その他・用途未記入（428）"),
    ],
    title: { props: ["plant"], fallback: l3("公共供水取水井", "Public water-supply well", "公共給水の取水井") },
    fields: [
      { prop: "kind", label: l3("現用途", "Current use", "現在の用途"), map: WELL_KIND },
      { prop: "use", label: l3("現用途（原文）", "Current use (original)", "現在の用途（原文）") },
      { prop: "purpose", label: l3("鑽孔目的（原文）", "Drilling purpose (original)", "掘削目的（原文）") },
      { prop: "depth_m", label: l3("鑽孔深度", "Depth", "掘削深度"), kind: "num", digits: 0, unit: "m" },
      { prop: "year_drilled", label: l3("鑽成年", "Year drilled", "掘削年"), kind: "year" },
      { prop: "plant_permit_m3_year", label: l3("所屬水廠許可取水量", "Plant abstraction permit", "所属施設の取水許可量"), kind: "num", digits: 0, unit: l3("m³／年", "m³/yr", "m³/年") },
      { prop: "pos_method", label: l3("座標取得方式（原文）", "Position method (original)", "位置取得方法（原文）") },
      { prop: "pos_uncertainty_m", label: l3("位置誤差", "Position uncertainty", "位置誤差"), kind: "num", digits: 0, unit: "m" },
      ...KO_FIELDS,
    ],
    legendNotes: [
      l3("GEUS Jupiter 公共供水（水廠、取水場）名下的井 5,852 口（取水井 5,284、監測與水位觀測井 140、其他或用途未填 428）；同一口井掛在多個水廠只留一筆（22 列），私人住宅用途的 6 口不輸出；Jupiter 全庫 45.7 萬個鑽孔含大量私人住宅井與地質調查孔，不在本層", "GEUS Jupiter wells under public water supply (waterworks, well fields): 5,852 (5,284 supply, 140 monitoring or water-level, 428 other or use not recorded); a well listed under several waterworks is kept once (22 rows) and 6 private-household wells are not published; the 457 thousand boreholes in the full Jupiter database include many private-house wells and geological boreholes and are not in this layer", "GEUS Jupiter の公共給水（水道事業・取水場）に属する井戸 5,852（取水井 5,284・モニタリング・水位観測井 140・その他・用途未記入 428）。複数の施設に属する井戸は 1 件のみ（22 行）、私的住宅用の 6 件は出力しない。Jupiter 全体の 45.7 万孔には私有住宅の井戸や地質調査孔が多く含まれ本レイヤには入れない"),
      l3("位置誤差多為 1–5 m（GPS）；用 Ortofoto、Luftfoto 取得者較粗；水廠名稱取自水廠登記名", "Position uncertainty is mostly 1–5 m (GPS); positions taken from ortho or aerial photos are coarser; plant names are the registered waterworks names", "位置誤差は多くが 1–5 m（GPS）。オルソ・航空写真から取得したものは粗い。施設名は登録された水道事業名"),
    ],
    popupNotes: [missing("plant", "水廠名稱", "Plant name", "施設名"), missing("depth_m", "鑽孔深度", "Depth", "掘削深度")], sourceOrg: `${"GEUS（De Nationale Geologiske Undersøgelser for Danmark og Grønland）"} — Jupiter`, sourceUrl: "https://data.geus.dk/",
    license: CCBY4, fetchedAt: AT, opacity: 0.85, loading: loading("公共供水取水井", "public supply wells", "公共給水の取水井"),
  },
  {
    key: "dkRiverBasins", file: "dk_river_basins.pmtiles", sourceId: "dk-river-basins", srcMinzoom: 4, srcMaxzoom: 12, color: BLUE, count: 4,
    parts: [fill("dk-river-basins-fill", "districts", 4, propGetter("code"), { lowZoomHalo: HALO(7) })],
    cats: [
      idc("DK1", BLUE, "DK1 日德蘭與菲英", "DK1 Jylland og Fyn (Jutland and Funen)", "DK1 ユトランド・フュン"),
      idc("DK2", TEAL, "DK2 西蘭", "DK2 Sjælland (Zealand)", "DK2 シェラン"),
      idc("DK3", AMBER, "DK3 博恩霍爾姆", "DK3 Bornholm", "DK3 ボーンホルム"),
      idc("DK4", VIOLET, "DK4 國際流域區", "DK4 International river basin district", "DK4 国際流域区"),
    ],
    title: { props: ["name"], fallback: l3("流域區", "River basin district", "流域区") },
    fields: [
      { prop: "code", label: l3("流域區代碼", "RBD code", "流域区コード"), kind: "code" },
      { prop: "version_year", label: l3("版本年", "Version year", "版の年"), kind: "year" },
    ],
    legendNotes: [
      l3("EU 水框架指令劃定的丹麥 4 個流域區（DK1 日德蘭與菲英、DK2 西蘭、DK3 博恩霍爾姆、DK4 國際）；來源版本 2019-12-22（第二期管理計畫），外框含近岸海域，來源即 4 面不裁切；是水管理的行政區劃，不是水文集水區", "The four Water Framework Directive river basin districts of Denmark (DK1 Jutland and Funen, DK2 Zealand, DK3 Bornholm, DK4 international); source version 2019-12-22 (second planning cycle); outlines include coastal waters and are published as the source's 4 polygons without clipping; they are water-management districts, not hydrological catchments", "EU 水枠組み指令に基づくデンマークの 4 流域区（DK1 ユトランド・フュン、DK2 シェラン、DK3 ボーンホルム、DK4 国際）。出典の版は 2019-12-22（第 2 期計画）。外縁は沿岸海域を含み、出典の 4 面をそのまま掲載（切り取りなし）。水管理の行政区画で、水文学的な集水域ではない"),
    ],
    popupNotes: [], sourceOrg: "Miljøstyrelsen — INSPIRE Area Management（River Basin Districts，haleconnect）", sourceUrl: "https://mst.dk/natur-vand/vandmiljoe/vandomraadeplaner",
    license: CCBY4, fetchedAt: AT, opacity: 0.4, dashLabel: null, loading: loading("流域區", "river basin districts", "流域区"),
  },
  {
    key: "dkAfforestationSubsidy", file: "dk_afforestation_subsidy.pmtiles", sourceId: "dk-afforestation-subsidy", srcMinzoom: 4, srcMaxzoom: 13, color: GREEN, count: 574,
    parts: [fill("dk-afforestation-subsidy-fill", "projects", 4, mapGetter("status", { committed: "committed", applied: "applied", established: "established", consultation: "consultation" }, "applied"), { lowZoomHalo: HALO(9) })],
    cats: [
      idc("established", GREEN, "已設置（43）", "Established (43)", "設置済み（43）"),
      idc("committed", BLUE, "設置承諾已發（307）", "Establishment grant committed (307)", "設置承諾済み（307）"),
      idc("applied", AMBER, "申請中（216）", "Application (216)", "申請中（216）"),
      idc("consultation", VIOLET, "公聽中（8）", "In consultation (8)", "意見聴取中（8）"),
    ],
    title: { props: [], fallback: l3("造林補助計畫", "Afforestation grant project", "植林補助プロジェクト"), fallbackBy: { prop: "status", map: MARS_STATUS } },
    fields: [
      { prop: "status", label: l3("進度", "Status", "状況"), map: MARS_STATUS },
      { prop: "area_ha", label: l3("專案範圍面積", "Project area", "プロジェクト面積"), kind: "num", digits: 1, unit: "ha" },
      { prop: "forest_effect_ha", label: l3("預計造林面積", "Planned afforestation", "予定植林面積"), kind: "num", digits: 1, unit: "ha" },
      { prop: "round_year", label: l3("申請輪次（年）", "Application round (year)", "申請ラウンド（年）"), kind: "year" },
      { prop: "commitment_date", label: l3("設置承諾日", "Grant commitment date", "設置承諾日"), kind: "code" },
      { prop: "established_date", label: l3("設置日", "Establishment date", "設置日"), kind: "code" },
      { prop: "updated", label: l3("資料更新日", "Data updated", "データ更新日"), kind: "code" },
      ...KO_FIELDS,
    ],
    legendNotes: [
      l3("Landbrugsstyrelsen MARS 造林補助計畫 574 案（2025、2026 兩輪申請；專案範圍合計 3,600 ha）：已設置 43、設置承諾已發 307、申請中 216、公聽中 8；是補助進度，申請中與承諾已發的土地尚未成林，和『造林區』（市鎮計畫的規劃意向）是不同資料", "Landbrugsstyrelsen MARS afforestation grant projects: 574 (application rounds 2025 and 2026; 3,600 ha of project area in total): 43 established, 307 grant committed, 216 applications, 8 in consultation; this is grant progress, and land that is only applied for or committed is not yet forest — different from the 'Afforestation Areas' layer (planning intent in municipal plans)", "Landbrugsstyrelsen MARS 植林補助プロジェクト 574 件（2025・2026 の 2 ラウンド、範囲合計 3,600 ha）：設置済み 43・設置承諾済み 307・申請中 216・意見聴取中 8。補助の進捗で、申請中・承諾済みの土地はまだ森林ではない。『植林区域』（自治体計画の意向）とは別データ"),
      l3("每案一個專案範圍多邊形；可補助面積等子區塊（683 面）與專案範圍重疊不輸出；申請人、案名（多為門牌地址）、案號不輸出", "One project-outline polygon per project; overlapping sub-areas such as eligible area (683 polygons) are not published; applicant, project title (mostly street addresses) and case number are omitted", "1 件 1 つのプロジェクト範囲ポリゴン。対象面積などの重なる小区画（683 面）は出力しない。申請者・案名（多くは番地）・案件番号は出力しない"),
    ],
    popupNotes: [], sourceOrg: "Landbrugsstyrelsen — MARS（Skovrejsning）", sourceUrl: "https://mars.sgav.dk/",
    license: CC0, fetchedAt: AT, opacity: 0.6, dashLabel: null, loading: loading("造林補助計畫", "afforestation grant projects", "植林補助プロジェクト"),
  },
  {
    key: "dkOsmPower", file: "dk_osm_power.pmtiles", sourceId: "dk-osm-power", srcMinzoom: 4, srcMaxzoom: 14, color: AMBER, count: 765,
    parts: [point("dk-osm-power-circle", "units", 4, mapGetter("source", { solar: "solar", fossil: "fossil", bio: "bio", hydro: "hydro", storage: "storage", other: "other" }, "nodata"))],
    cats: [
      idc("solar", AMBER, "光電（305）", "Solar (305)", "太陽光（305）"),
      idc("fossil", ORANGE, "燃氣、燃油、燃煤（212）", "Gas, oil, coal (212)", "ガス・石油・石炭（212）", { radius: 5 }),
      idc("bio", GREEN, "生質、沼氣、廢棄物（111）", "Biomass, biogas, waste (111)", "バイオマス・バイオガス・廃棄物（111）"),
      idc("hydro", BLUE, "水力（22）", "Hydro (22)", "水力（22）", { radius: 5 }),
      idc("storage", VIOLET, "電池儲能（18）", "Battery storage (18)", "蓄電池（18）"),
      idc("other", MAGENTA, "其他來源（39）", "Other source (39)", "その他（39）"),
      idc("nodata", NOT_COVERED, "未標註能源（58）", "Source not tagged (58)", "エネルギー源タグなし（58）"),
    ],
    title: { props: ["name"], fallback: l3("發電設施（OSM）", "Generation unit (OSM)", "発電設備（OSM）"), fallbackBy: { prop: "source", map: POWER_SRC } },
    fields: [
      { prop: "kind", label: l3("類型", "Kind", "種別"), map: { generator: l3("發電機組", "Generator", "発電機"), plant: l3("電廠", "Power plant", "発電所") } },
      { prop: "source", label: l3("能源", "Source", "エネルギー源"), map: POWER_SRC },
      { prop: "source_raw", label: l3("能源標註（原文）", "Source tag (original)", "エネルギー源タグ（原文）"), kind: "code" },
      { prop: "method", label: l3("發電方式（原文）", "Method (original)", "発電方式（原文）"), kind: "code" },
      { prop: "output", label: l3("標註出力", "Tagged output", "タグ出力"), kind: "code" },
      ...KO_FIELDS,
    ],
    legendNotes: [
      l3("OSM 標註的發電機組與電廠 765 處（光電 305、燃氣燃油燃煤 212、生質沼氣廢棄物 111、水力 22、電池儲能 18、其他 39、未標能源 58）；不含風力（已在『風機與充電站（OSM）』層）；面取代表點；官方名冊只有 JRC 大型火力機組 16 部，兩者不同，OSM 不完整也不一定即時", "OSM-tagged generators and power plants: 765 (305 solar, 212 gas/oil/coal, 111 biomass/biogas/waste, 22 hydro, 18 battery storage, 39 other, 58 without a source tag); wind is excluded (see the OSM wind turbines layer); polygons shown at a representative point; the official register only lists 16 large JRC thermal units, and OSM is incomplete and may be out of date", "OSM でタグ付けされた発電機・発電所 765（太陽光 305・ガス石油石炭 212・バイオマス等 111・水力 22・蓄電池 18・その他 39・エネルギー源タグなし 58）。風力は『風車と充電器（OSM）』レイヤにあるため含まない。面は代表点で表示。公式名簿は JRC の大型火力 16 ユニットのみで両者は異なり、OSM は不完全で最新とは限らない"),
      OSM_NOTE,
    ],
    popupNotes: [missing("name", "名稱", "Name", "名称")], sourceOrg: OSM_ORG, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: AT, opacity: 0.9, loading: loading("發電設施", "generation units", "発電設備"), sourceNotes: [OSM_NOTE],
  },
  {
    key: "dkOsmWaterWorks", file: "dk_osm_water_works.pmtiles", sourceId: "dk-osm-water-works", srcMinzoom: 4, srcMaxzoom: 14, color: BLUE, count: 324,
    parts: [point("dk-osm-water-works-circle", "sites", 4, mapGetter("kind", { water_works: "water_works", water_tower: "water_tower" }, "water_works"))],
    cats: [
      idc("water_works", BLUE, "水廠（182）", "Waterworks (182)", "浄水場・水道施設（182）", { radius: 5 }),
      idc("water_tower", AMBER, "水塔（142）", "Water towers (142)", "給水塔（142）", { radius: 5 }),
    ],
    title: { props: ["name"], fallback: l3("水廠、水塔（OSM）", "Waterworks / water tower (OSM)", "水道施設・給水塔（OSM）"), fallbackBy: { prop: "kind", map: { water_works: l3("水廠", "Waterworks", "水道施設"), water_tower: l3("水塔", "Water tower", "給水塔") } } },
    fields: [
      { prop: "kind", label: l3("類型", "Kind", "種別"), map: { water_works: l3("水廠", "Waterworks", "水道施設"), water_tower: l3("水塔", "Water tower", "給水塔") } },
      { prop: "height_m", label: l3("標註高度", "Tagged height", "タグ高さ"), kind: "num", digits: 0, unit: "m" },
      ...KO_FIELDS,
    ],
    legendNotes: [
      l3("OSM man_made=water_works／water_tower 324 處（水廠 182、水塔 142）；面取代表點；公共供水區面與取水井看『公共供水區』『公共供水取水井』層，三者不同", "OSM man_made=water_works / water_tower: 324 (182 waterworks, 142 water towers); polygons shown at a representative point; see the 'Water Supply Areas' and 'Public Supply Wells' layers for supply areas and wells — they are different data", "OSM man_made=water_works／water_tower 324（水道施設 182・給水塔 142）。面は代表点で表示。給水区域と取水井は『公共給水区域』『公共給水の取水井』レイヤ参照（別データ）"),
      OSM_NOTE,
    ],
    popupNotes: [missing("name", "名稱", "Name", "名称")], sourceOrg: OSM_ORG, sourceUrl: OSM_URL,
    license: ODBL, fetchedAt: AT, opacity: 0.9, loading: loading("水廠與水塔", "waterworks and water towers", "水道施設・給水塔"), sourceNotes: [OSM_NOTE],
  },
];
