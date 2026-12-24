/**
 * 東南亞網格批（2026-12-24）：東帝汶／汶萊地表溫度、柬埔寨易淹區／行動網路涵蓋／紅樹林、馬來西亞 2021 淹水判讀，
 * 以及東帝汶、新加坡、汶萊地形 raster 的規格。向量層併入各國 `XX_DATA_SPECS`，走菲律賓規格引擎（`PhLayerSpec`）。
 * 資料與授權見 taipei-gis-analytics `data/processed/<主題>/<國>/<資料集>/_manifest.json`。
 * 本檔不得 import 任何國家模組（由各國規格檔 import 本檔）。
 */
import type { LayerSourceInfo } from "./layerSourceInfo";
import { l3Option, type L3, type PhCat, type PhCatGetter, type PhLayerSpec } from "./intlLayerShared";

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const prop = (name: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", name], ""]], js: (p) => String(p[name] ?? "") });
const cat = (id: string, values: readonly string[], color: string, label: L3, parts?: readonly string[]): PhCat =>
  ({ id, values, color, label, ...(parts ? { parts } : {}) });
const FETCHED = "2026-12-24";
const CCBY4 = l3("CC BY 4.0（須署名）", "CC BY 4.0 (attribution required)", "CC BY 4.0（出典表示必須）");
const CCBYSA4 = l3("CC BY-SA 4.0（須署名、相同方式分享）", "CC BY-SA 4.0 (attribution, share-alike)", "CC BY-SA 4.0（出典表示・継承）");

/** 單選下拉：值 → 圖磚 filter（null＝不篩）與圖例要列哪些類別（省略＝全部）。 */
export interface SeaGridSelect {
  name: string;
  label: string;
  def: string;
  options: readonly { value: string; label: L3; filter: unknown[] | null; cats?: readonly string[] }[];
}

export type SeaGridSpec<K extends string> = PhLayerSpec<K> & { select?: SeaGridSelect };

// ───────── 地表溫度（MODIS 8 日合成 2024 年平均） ─────────
const LST_COLORS = {
  day: ["#2c7bb6", "#74add1", "#abd9e9", "#fee090", "#fdae61", "#f46d43", "#d73027"],
  night: ["#313695", "#4575b4", "#74add1", "#fee090", "#f46d43", "#a50026"],
} as const;
const LST_BINS = { day: [24, 26, 28, 30, 32, 34], night: [18, 20, 22, 24, 26] } as const;
const LST_NODATA = "#bdbdbd";
const NOT_COVERED = l3("未涵蓋（有效期數少於 8，不是 0 度）", "Not covered (fewer than 8 valid composites; not 0 °C)", "対象外（有効期間が 8 未満、0 °C ではない）");

function lstSpec<K extends string>(key: K, cc: "tl" | "bn", zh: string, en: string, ja: string, count: number): SeaGridSpec<K> {
  const id = (p: "day" | "night") => `${cc}-lst-${p}-fill`;
  const cats = (["day", "night"] as const).flatMap((p) => {
    const b = LST_BINS[p];
    const labels = [`<${b[0]}°C`, ...b.slice(0, -1).map((x, i) => `${x}–${b[i + 1]}°C`), `≥${b[b.length - 1]}°C`];
    return [
      ...LST_COLORS[p].map((color, i) => cat(`${p}${i + 1}`, [String(i + 1)], color, l3(labels[i]!, labels[i]!, labels[i]!), [id(p)])),
      cat(`${p}99`, ["99"], LST_NODATA, NOT_COVERED, [id(p)]),
    ];
  });
  return {
    key, file: `${cc}_lst_modis_2024.pmtiles`, sourceId: `${cc}-lst-modis-2024`, srcMinzoom: 3, srcMaxzoom: 10, color: "#f46d43", count, opacity: 0.7,
    parts: [
      { id: id("day"), sourceLayer: "day", geom: "fill", minzoom: 3, cat: prop("bin_code") },
      { id: id("night"), sourceLayer: "night", geom: "fill", minzoom: 3, cat: prop("bin_code") },
    ],
    cats,
    select: {
      name: "Period", label: "時段", def: "day",
      options: [
        { value: "day", label: l3("白天", "Daytime", "昼間"), filter: ["==", ["get", "period"], "day"], cats: cats.slice(0, 8).map((c) => c.id) },
        { value: "night", label: l3("夜間", "Night-time", "夜間"), filter: ["==", ["get", "period"], "night"], cats: cats.slice(8).map((c) => c.id) },
      ],
    },
    title: { props: [], fallback: l3("地表溫度（2024 年平均）", "Land surface temperature (2024 mean)", "地表面温度（2024 年平均）") },
    fields: [
      { prop: "period", label: l3("時段", "Period", "時間帯"), map: { day: l3("白天", "Daytime", "昼間"), night: l3("夜間", "Night-time", "夜間") } },
      { prop: "label", label: l3("地表溫度", "Surface temperature", "地表面温度"), map: { "資料不足（有效期數少於 8）": NOT_COVERED } },
    ],
    legendNotes: [
      l3(`${zh}地表溫度（地面、屋頂、樹冠表面），不是氣溫；2024 年平均，網格約 1 公里`, `${en} land surface temperature (ground, roofs, canopy), not air temperature; 2024 mean, about 1 km grid`, `${ja}の地表面温度（地面・屋根・樹冠の表面）で気温ではない。2024 年平均、約 1 km 格子`),
      l3("只有無雲時有值，偏向晴天；衛星過境時間與早年不同，不宜和舊年份直接比。非即時", "Values exist only for cloud-free views, so they lean to clear days; the satellite overpass time has drifted, so do not compare directly with older years. Not real-time", "雲のない観測のみで晴天寄り。衛星の通過時刻がずれているため過去の年と直接比較できない。リアルタイムではない"),
    ],
    popupNotes: [],
    sourceOrg: "NASA LP DAAC MODIS/Aqua MYD11A2 v061（Microsoft Planetary Computer）",
    sourceUrl: "https://planetarycomputer.microsoft.com/dataset/modis-11A2-061",
    license: l3("授權未明示（NASA 政策頁未能取得原文，照公開資料使用）", "Licence not stated (NASA policy page could not be read; used as published)", "利用許諾の明示なし（NASA の方針ページを取得できず、公開データとして利用）"),
    fetchedAt: FETCHED, loading: l3(`${zh}地表溫度載入中`, `Loading ${en} surface temperature`, `${ja}の地表面温度を読み込み中`),
  };
}

export const TL_GRID_SPECS = [lstSpec("tlLstModis2024", "tl", "東帝汶", "Timor-Leste", "東ティモール", 1412)] as const;
export const BN_GRID_SPECS = [lstSpec("bnLstModis2024", "bn", "汶萊", "Brunei", "ブルネイ", 612)] as const;

// ───────── 柬埔寨 ─────────
const SEASONAL = "#6baed6", PERMANENT = "#08519c";
const khFlood: SeaGridSpec<"khFloodProne2013"> = {
  key: "khFloodProne2013", file: "kh_flood_prone_2013.pmtiles", sourceId: "kh-flood-prone-2013", srcMinzoom: 4, srcMaxzoom: 12, color: SEASONAL, count: 42639, opacity: 0.75,
  parts: [{ id: "kh-flood-prone-2013-fill", sourceLayer: "flood", geom: "fill", minzoom: 4, cat: prop("class_code") }],
  cats: [
    cat("seasonal", ["1"], SEASONAL, l3("季節性淹水（暫時性水面）", "Seasonal flooding (temporary water)", "季節的な浸水（一時的な水面）")),
    cat("permanent", ["2"], PERMANENT, l3("常年水域", "Permanent water", "恒常的な水域")),
  ],
  title: { props: [], fallback: l3("易淹區（2013 年衛星水體判讀）", "Flood-prone area (2013 satellite water)", "浸水しやすい区域（2013 年衛星判読）") },
  fields: [
    { prop: "class_code", label: l3("類別", "Class", "区分"), map: { "1": l3("季節性淹水（暫時性水面）", "Seasonal flooding (temporary water)", "季節的な浸水（一時的な水面）"), "2": l3("常年水域", "Permanent water", "恒常的な水域") } },
    { prop: "year", label: l3("觀測年份", "Observation year", "観測年"), kind: "year" },
  ],
  legendNotes: [
    l3("2013 年 3–11 月衛星偵測到的水面（SERVIR-Mekong），單一年份且為大水年，不是即時淹水，也不代表長期淹水機率", "Water detected by satellite in March–November 2013 (SERVIR-Mekong); a single, unusually wet year. Not real-time flooding and not a long-term flood probability", "2013 年 3〜11 月に衛星が検出した水面（SERVIR-Mekong）。多雨の単年で、リアルタイムの浸水でも長期の浸水確率でもない"),
    l3("約 90 m 網格、濾掉小於約 5 公頃的碎塊；未上色處是該年未偵測到，雲遮與植被下可能漏判", "About 90 m grid, patches under about 5 ha removed; uncoloured means not detected that year (cloud and vegetation can hide water)", "約 90 m 格子、約 5 ha 未満は除外。無着色はその年に未検出（雲や植生下は見落としあり）"),
  ],
  popupNotes: [],
  sourceOrg: "Open Development Cambodia；SERVIR-Mekong Surface Water Tool", sourceUrl: "https://data.opendevelopmentcambodia.net/km/dataset/bc71f338-ba5e-44b8-bfb2-b338e973cd6a",
  license: CCBYSA4, fetchedAt: FETCHED, loading: l3("柬埔寨易淹區載入中", "Loading Cambodia flood-prone areas", "カンボジアの浸水しやすい区域を読み込み中"),
};

const OPERATORS = [["Cellcard", "#e6550d", ["2G", "3G", "4G"]], ["Metfone", "#de2d26", ["3G", "4G"]], ["Smart", "#31a354", ["2G", "3G", "4G"]]] as const;
const NETWORKS = OPERATORS.flatMap(([op, color, gens]) => gens.map((gen) => ({ op, color, gen, id: `${op}-${gen}`.toLowerCase() })));
const khMobile: SeaGridSpec<"khMobileCoverage"> = {
  key: "khMobileCoverage", file: "kh_mobile_coverage.pmtiles", sourceId: "kh-mobile-coverage", srcMinzoom: 4, srcMaxzoom: 11, color: "#31a354", count: 8, opacity: 0.45,
  parts: [{ id: "kh-mobile-coverage-fill", sourceLayer: "coverage", geom: "fill", minzoom: 4, cat: { expr: ["concat", ["get", "operator"], "|", ["get", "generation"]], js: (p) => `${p.operator}|${p.generation}` } }],
  cats: NETWORKS.map((n) => cat(n.id, [`${n.op}|${n.gen}`], n.color, l3(`${n.op} ${n.gen} 有訊號範圍`, `${n.op} ${n.gen} coverage`, `${n.op} ${n.gen} のサービスエリア`))),
  select: {
    name: "Network", label: "業者與世代", def: "cellcard-4g",
    options: NETWORKS.map((n) => ({ value: n.id, label: l3(`${n.op} ${n.gen}`, `${n.op} ${n.gen}`, `${n.op} ${n.gen}`), filter: ["all", ["==", ["get", "operator"], n.op], ["==", ["get", "generation"], n.gen]], cats: [n.id] })),
  },
  title: { props: ["operator"], fallback: l3("行動網路涵蓋", "Mobile coverage", "携帯通信エリア") },
  fields: [
    { prop: "generation", label: l3("世代", "Generation", "世代") },
    { prop: "technology", label: l3("技術", "Technology", "方式") },
    { prop: "area_km2", label: l3("全國宣稱涵蓋面積", "Claimed coverage area (nationwide)", "全国の公称エリア面積"), kind: "num", unit: "km²" },
  ],
  legendNotes: [
    l3("業者涵蓋圖的宣稱範圍，不代表實際收訊；來源未標資料年份", "Coverage as claimed in operator maps, not measured reception; the source gives no data year", "事業者の公称エリアで実際の受信状況ではない。データの年は出典に記載なし"),
    l3("由涵蓋圖影像判讀成約 500 m 網格，「有訊號」的判定未能用官方圖例驗證；一次看一家業者的一個世代", "Digitised from map images to about 500 m cells; the signal threshold could not be checked against an official legend. One operator and generation at a time", "地図画像から約 500 m 格子に判読。受信ありの判定は公式凡例で未確認。事業者・世代を 1 つずつ表示"),
  ],
  popupNotes: [],
  sourceOrg: "Open Development Cambodia（Cellcard、Metfone、Smart 網路涵蓋圖）", sourceUrl: "https://data.opendevelopmentcambodia.net/km/dataset/29ed4d72-7cdc-4339-bfbf-986729bd4eac",
  license: CCBYSA4, fetchedAt: FETCHED, loading: l3("柬埔寨行動網路涵蓋載入中", "Loading Cambodia mobile coverage", "カンボジアの携帯通信エリアを読み込み中"),
};

const MANGROVE = "#1b7837";
const khMangroves: SeaGridSpec<"khMangrovesGmw"> = {
  key: "khMangrovesGmw", file: "kh_mangroves_gmw.pmtiles", sourceId: "kh-mangroves-gmw", srcMinzoom: 4, srcMaxzoom: 14, color: MANGROVE, count: 8480, opacity: 0.9,
  parts: [{ id: "kh-mangroves-gmw-fill", sourceLayer: "mangroves", geom: "fill", minzoom: 4, cat: { expr: ["literal", "all"], js: () => "all" }, lowZoomHalo: { maxzoom: 10 } }],
  cats: [cat("all", ["all"], MANGROVE, l3("紅樹林（2025）", "Mangroves (2025)", "マングローブ（2025）"))],
  title: { props: [], fallback: l3("紅樹林（2025）", "Mangroves (2025)", "マングローブ（2025）") },
  fields: [
    { prop: "year", label: l3("資料年份", "Data year", "データ年"), kind: "year" },
    { prop: "area_ha", label: l3("這一塊的面積", "Area of this patch", "この区画の面積"), kind: "num", unit: l3("公頃", "ha", "ha"), digits: 2 },
  ],
  legendNotes: [
    l3("2025 年紅樹林範圍，衛星分類、解析度約 25 m，零星小片可能未收", "Mangrove extent in 2025, satellite classification at about 25 m; small patches may be missing", "2025 年のマングローブ範囲。約 25 m の衛星分類で、小さな区画は未収録の場合あり"),
    l3("與 ODC 2011 紅樹林、OSM 濕地是不同來源與方法，不能相加或相減當作增減", "A different source and method from the ODC 2011 mangroves and OSM wetlands; do not add them or read the difference as change", "ODC 2011 版や OSM 湿地とは出典・手法が異なり、合算や差分による増減の判断はできない"),
  ],
  popupNotes: [],
  sourceOrg: "Global Mangrove Watch v4.1.12", sourceUrl: "https://zenodo.org/records/21346457",
  license: CCBY4, fetchedAt: FETCHED, loading: l3("柬埔寨紅樹林載入中", "Loading Cambodia mangroves", "カンボジアのマングローブを読み込み中"),
};
export const KH_GRID_SPECS = [khFlood, khMobile, khMangroves] as const;

// ───────── 馬來西亞 ─────────
const FLOOD = "#1f78ff", FOOTPRINT = "#f4d58d";
const kind = prop("kind");
const myFloods: SeaGridSpec<"myFloods2021Eos"> = {
  key: "myFloods2021Eos", file: "my_floods_2021_eos.pmtiles", sourceId: "my-floods-2021-eos", srcMinzoom: 4, srcMaxzoom: 14, color: FLOOD, count: 27611, opacity: 0.85,
  // 畫序：判讀範圍（淡底＋外框）在下，淹水面在上
  parts: [
    { id: "my-floods-footprint-fill", sourceLayer: "footprint", geom: "fill", minzoom: 4, cat: kind, fillOpacity: 0.22 },
    { id: "my-floods-footprint-line", sourceLayer: "footprint", geom: "line", minzoom: 4, cat: kind },
    { id: "my-floods-flood-fill", sourceLayer: "flood", geom: "fill", minzoom: 4, cat: kind },
  ],
  cats: [
    cat("flood", ["flood_proxy"], FLOOD, l3("雷達判讀可能淹水", "Possible flooding (radar)", "レーダー判読の浸水可能性"), ["my-floods-flood-fill"]),
    cat("footprint", ["radar_footprint"], FOOTPRINT, l3("雷達判讀範圍（範圍外＝未判讀）", "Radar analysis footprint (outside = not analysed)", "レーダー解析範囲（範囲外は未解析）"), ["my-floods-footprint-fill", "my-floods-footprint-line"]),
  ],
  select: {
    name: "Period", label: "期別", def: "all",
    options: [
      { value: "all", label: l3("兩期一起", "Both events", "両方の時期"), filter: null },
      { value: "2021-01", label: l3("2021 年 1 月（彭亨州一帶）", "January 2021 (around Pahang)", "2021 年 1 月（パハン州周辺）"), filter: ["==", ["get", "period"], "2021-01"] },
      { value: "2021-12", label: l3("2021 年 12 月（半島北部與中部）", "December 2021 (north and central peninsula)", "2021 年 12 月（半島北部・中部）"), filter: ["==", ["get", "period"], "2021-12"] },
    ],
  },
  title: {
    props: [], fallback: l3("2021 淹水判讀", "2021 flood analysis", "2021 年浸水判読"),
    fallbackBy: { prop: "kind", map: { flood_proxy: l3("雷達判讀可能淹水", "Possible flooding (radar)", "レーダー判読の浸水可能性"), radar_footprint: l3("雷達判讀範圍（不是淹水面）", "Radar analysis footprint (not flood extent)", "レーダー解析範囲（浸水域ではない）") } },
  },
  fields: [
    { prop: "period", label: l3("期別", "Event", "時期"), kind: "code" },
    { prop: "image_date", label: l3("事後影像日期", "Post-event image date", "事後画像の日付"), kind: "code" },
    { prop: "area_ha", label: l3("這一塊的面積", "Area of this polygon", "この区画の面積"), kind: "num", unit: l3("公頃", "ha", "ha"), digits: 2 },
  ],
  legendNotes: [
    l3("衛星雷達（Sentinel-1）對兩次事件的判讀，是單一影像日的「可能淹水」，不是完整淹水範圍，未經現地驗證；都市與植被區較不可靠", "Satellite radar (Sentinel-1) reading of two events: possible flooding on one image date, not the full flood extent and not field-verified; less reliable in towns and vegetation", "衛星レーダー（Sentinel-1）による 2 回の事象の判読。特定の撮影日の浸水可能性で、浸水の全範囲ではなく現地未検証。市街地・植生域は信頼性が低い"),
    l3("判讀範圍以外是未判讀，不是沒有淹水；東馬未涵蓋。兩期範圍不同，面積不可直接比較或相加", "Outside the footprint means not analysed, not dry; East Malaysia is not covered. The two footprints differ, so areas cannot be compared or added", "解析範囲外は未解析で、浸水なしではない。東マレーシアは対象外。2 回の範囲は異なり面積の比較・合算は不可"),
  ],
  popupNotes: [],
  sourceOrg: "EOS-RS／ARIA-SG（HDX）；含修改後的 Copernicus Sentinel 資料（2020–2021）", sourceUrl: "https://data.humdata.org/dataset/57eb74a5-0ce0-476c-9e11-0a1769ddcb8c",
  license: CCBY4, fetchedAt: FETCHED, loading: l3("馬來西亞 2021 淹水判讀載入中", "Loading Malaysia 2021 flood analysis", "マレーシア 2021 年浸水判読を読み込み中"),
};
export const MY_GRID_SPECS = [myFloods] as const;

export const SEA_GRID_SPECS: readonly SeaGridSpec<string>[] = [...TL_GRID_SPECS, ...BN_GRID_SPECS, ...KH_GRID_SPECS, ...MY_GRID_SPECS];
export const SEA_GRID_BY_KEY: Readonly<Record<string, SeaGridSpec<string>>> = Object.fromEntries(SEA_GRID_SPECS.map((s) => [s.key, s]));

/** 下拉的 overlay 參數名（值是選項索引）。 */
export const seaGridIdxName = (key: string) => `${key}${SEA_GRID_BY_KEY[key]!.select!.name}Idx`;
export function seaGridOption(spec: SeaGridSpec<string>, idx: number | undefined) {
  const s = spec.select!;
  return s.options[idx ?? s.options.findIndex((o) => o.value === s.def)] ?? s.options[0]!;
}
export const seaGridSelectOptions = (select: SeaGridSelect) => select.options.map((o) => l3Option(o.value, o.label));

// ───────── 地形 raster（Copernicus DEM GLO-30） ─────────
const ELEV = ["#4c8c54", "#78aa60", "#b0c470", "#dece84", "#caa062", "#a4764a", "#88685c", "#f0f0f0"];
export interface SeaRasterSpec {
  key: string; cc: "tl" | "sg" | "bn"; kind: "hillshade" | "relief";
  file: string; sourceId: string; layerId: string; minzoom: number; maxzoom: number; opacity: number;
  steps?: readonly { color: string; label: string }[];
  notes: readonly L3[]; sourceShort: string; loading: L3;
}
const COPERNICUS_SHORT = "© DLR／Airbus, Copernicus DEM GLO-30 (ESA／EU, AWS Open Data)";
function terrain(cc: "tl" | "sg" | "bn", zh: string, en: string, ja: string, minzoom: number, stops: readonly number[], max: string): SeaRasterSpec[] {
  const colors = stops.length < ELEV.length ? [...ELEV.slice(0, stops.length - 1), ELEV[ELEV.length - 1]!] : ELEV;
  const base = { cc, minzoom, maxzoom: 12, sourceShort: COPERNICUS_SHORT };
  const P = `${cc}Terrain`;
  const dsm = l3("Copernicus DEM GLO-30（約 30 m，數值地表模型：含樹冠與建物，不是裸地高程）；2021 版，約 2011–2015 年取像，填海與近年工程可能未反映", "Copernicus DEM GLO-30 (about 30 m, digital surface model: includes canopy and buildings, not bare earth); 2021 release, imagery about 2011–2015; reclamation and recent works may be missing", "Copernicus DEM GLO-30（約 30 m、数値表層モデル：樹冠・建物を含み裸地標高ではない）。2021 年版、2011–2015 年頃の取得で、埋立や近年の工事は未反映の場合あり");
  return [
    { ...base, key: `${P}Hillshade`, kind: "hillshade", file: `${cc}_terrain_hillshade.pmtiles`, sourceId: `${cc}-terrain-hillshade`, layerId: `${cc}-terrain-hillshade-raster`, opacity: 0.5, notes: [dsm], loading: l3(`${zh}山體陰影載入中`, `Loading ${en} hillshade`, `${ja}の陰影起伏を読み込み中`) },
    { ...base, key: `${P}Relief`, kind: "relief", file: `${cc}_terrain_relief.pmtiles`, sourceId: `${cc}-terrain-relief`, layerId: `${cc}-terrain-relief-raster`, opacity: 0.6,
      steps: colors.map((color, i) => ({ color, label: `${stops[i]!.toLocaleString("en-US")}${i === colors.length - 1 ? "+" : ""}` })),
      notes: [l3(`色別標高（m），最高約 ${max} m；海域與國界外透明。2021 版 DSM，含植被與建物高度`, `Elevation tint (m), up to about ${max} m; sea and areas outside the border are transparent. 2021 release DSM, includes vegetation and building heights`, `段彩標高（m）、最高約 ${max} m。海域と国境外は透明。2021 年版 DSM で植生・建物の高さを含む`)], loading: l3(`${zh}色別標高載入中`, `Loading ${en} elevation tint`, `${ja}の段彩標高を読み込み中`) },
  ];
}
export const TL_RASTER_SPECS = terrain("tl", "東帝汶", "Timor-Leste", "東ティモール", 6, [0, 100, 300, 600, 1000, 1500, 2000, 2500], "2,952");
export const SG_RASTER_SPECS = terrain("sg", "新加坡", "Singapore", "シンガポール", 9, [0, 5, 15, 30, 60, 100], "189");
export const BN_RASTER_SPECS = terrain("bn", "汶萊", "Brunei", "ブルネイ", 8, [0, 25, 100, 250, 500, 1000, 1500], "1,802");
export const SEA_RASTER_SPECS: readonly SeaRasterSpec[] = [...TL_RASTER_SPECS, ...SG_RASTER_SPECS, ...BN_RASTER_SPECS];
export const SEA_RASTER_BY_KEY: Readonly<Record<string, SeaRasterSpec>> = Object.fromEntries(SEA_RASTER_SPECS.map((s) => [s.key, s]));
export const SEA_TERRAIN_SOURCE_INFO = { org: "DLR／Airbus (Copernicus DEM GLO-30, ESA／EU)", license: { "zh-TW": "Copernicus DEM 授權（免費開放，須署名）", en: "Copernicus DEM licence (free, attribution required)", ja: "Copernicus DEM ライセンス（無償、出典表示必須）" }, attribution: [COPERNICUS_SHORT], from: "legend" } satisfies LayerSourceInfo;
