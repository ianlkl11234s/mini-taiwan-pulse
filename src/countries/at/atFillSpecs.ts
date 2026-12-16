/**
 * 奧地利第三輪補洞（2026-12-16）圖層規格：溪流與雪崩集水區、泥炭地名冊、潛在保安林指示圖、邦級博物館與圖書館、百年洪水淹水範圍。
 * 併進 `AT_DATA_SPECS`（atDataLayers.ts）一起走規格引擎；資料、處理、查重與不做的項目見 taipei-gis-analytics
 * `docs/topic-research/austria_opendata/fill_20261216/outcomes_notes.md` 與各 `_manifest.json`。
 * 不 import atDataLayers 的值（它 import 本檔）；色盤與輔助函式在此各寫一份。不 import mapStyleScale。
 */
import type { L3, PhCat, PhCatGetter, PhField, PhNote, PhPart } from "../../data/intlLayerShared";
import type { AtLayerSpec } from "./atDataLayers";

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const constGetter = (v: string): PhCatGetter => ({ expr: ["literal", v], js: () => v });
const mapGetter = (prop: string, m: Readonly<Record<string, string>>, fallback: string): PhCatGetter => ({
  expr: ["match", ["to-string", ["coalesce", ["get", prop], ""]], ...Object.entries(m).flat(), fallback],
  js: (p) => m[str(p[prop])] ?? fallback,
});
const cat = (id: string, values: readonly string[], color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat => ({ id, values, color, label: l3(zh, en, ja), ...extra });
const idc = (id: string, color: string, zh: string, en: string, ja: string, extra: Partial<PhCat> = {}): PhCat => cat(id, [id], color, zh, en, ja, extra);
const point = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "point", minzoom, cat: c, ...extra });
const fill = (id: string, sourceLayer: string, minzoom: number, c: PhCatGetter, extra: Partial<PhPart> = {}): PhPart => ({ id, sourceLayer, geom: "fill", minzoom, cat: c, ...extra });
const loading = (zh: string, en: string, ja: string) => l3(`奧地利${zh}載入中`, `Loading Austria ${en}`, `オーストリアの${ja}を読み込み中`);

const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";
const AT_FILL_FETCHED = "2026-12-16";
const CCBY4 = l3("CC BY 4.0（可商用，須標出處）", "CC BY 4.0 (commercial use allowed, attribution required)", "CC BY 4.0（商用可・出典表示必須）");
const UNSTATED = l3("授權未明示（照公開資料使用，商用未確認）", "Licence not stated (used as published; commercial use unconfirmed)", "利用許諾の明示なし（公開データとして利用、商用は未確認）");
const LFRZ_URL = "https://gis.lfrz.gv.at/";
const UBA = "Umweltbundesamt GmbH";

const GD_FIELDS: readonly PhField[] = [
  { prop: "gd_name", label: l3("市鎮（Gemeinde）", "Municipality", "市町村（ゲマインデ）") },
  { prop: "bl_name", label: l3("邦（Bundesland）", "State", "州（ブンデスラント）"), unlessSameAs: "gd_name" },
];
const NEAREST: PhNote = { text: l3("落在市鎮界外（國界、湖面），市鎮取最近者", "Lies outside municipality polygons (border or lake); nearest used", "市町村境界の外（国境・湖面）にあり、最寄りの市町村を採用"), when: (p) => str(p.gd_method) === "nearest" };
/** 小面拉遠只剩次像素時的模糊外框（z4–z8）。 */
const HALO = (maxzoom: number) => ({ maxzoom, width: [5, 2] as const, blur: [2.5, 1] as const });

// ───────── 溪流與雪崩集水區 ─────────
const WB_CHAR: Record<string, string> = {
  Hochwasser: "flood", "Fluviatiler Feststofftransport": "fluvial", "Murartiger Feststofftransport": "debris_like", Murgang: "debris",
};
const WB_CHAR_L3: Record<string, L3> = {
  Hochwasser: l3("洪水為主", "Flood", "洪水主体"), "Fluviatiler Feststofftransport": l3("河川式輸砂", "Fluvial sediment transport", "河川型の土砂輸送"),
  "Murartiger Feststofftransport": l3("類土石流輸砂", "Debris-flow-like sediment transport", "土石流様の土砂輸送"), Murgang: l3("土石流", "Debris flow", "土石流"),
};
const WLV_WORKS_L3: Record<string, L3> = {
  "Unverbaut / keine Maßnahmensetzung": l3("未施作、尚無措施", "Unregulated / no measures yet", "未整備・対策なし"),
  "Lokale Maßnahmen": l3("局部措施", "Local measures", "局所的な対策"),
  "Teilverbaut / prioritäre Maßnahmen zum Teil umgesetzt": l3("部分施作（優先措施已做一部分）", "Partly built (priority measures partly done)", "一部整備（優先対策を一部実施）"),
  "Vollverbaut / prioritäre Maßnahme zur Gänze umgesetzt": l3("完整施作（優先措施已全部做完）", "Fully built (priority measures completed)", "整備済み（優先対策を全て実施）"),
  "Vollverbaut / prioritäre Maßnahmen zur Gänze umgesetzt": l3("完整施作（優先措施已全部做完）", "Fully built (priority measures completed)", "整備済み（優先対策を全て実施）"),
};
const WLV_CATCH_CATS: readonly PhCat[] = [
  idc("flood", CYAN, "溪流集水區：洪水為主", "Torrent catchment: flood", "渓流集水域：洪水主体", { parts: ["at-wlv-wildbach-fill"] }),
  idc("fluvial", BLUE, "溪流集水區：河川式輸砂", "Torrent catchment: fluvial sediment transport", "渓流集水域：河川型の土砂輸送", { parts: ["at-wlv-wildbach-fill"] }),
  idc("debris_like", AMBER, "溪流集水區：類土石流輸砂", "Torrent catchment: debris-flow-like transport", "渓流集水域：土石流様の土砂輸送", { parts: ["at-wlv-wildbach-fill"] }),
  idc("debris", ORANGE, "溪流集水區：土石流", "Torrent catchment: debris flow", "渓流集水域：土石流", { parts: ["at-wlv-wildbach-fill"] }),
  idc("unclassified", GREY, "溪流集水區：來源未標型態", "Torrent catchment: type not given", "渓流集水域：型態の記載なし", { parts: ["at-wlv-wildbach-fill"] }),
  idc("avalanche", VIOLET, "雪崩集水區", "Avalanche catchment", "雪崩集水域", { parts: ["at-wlv-lawine-fill"] }),
];

// ───────── 泥炭地名冊 ─────────
const MOOR_TYPE: Record<string, string> = {
  Niedermoor: "fen", "Basenarmes Niedermoor": "fen", "Basenreiches Niedermoor": "fen",
  Hochmoor: "bog", Deckenmoor: "bog", "Übergangsmoor": "bog", Kondenswassermoor: "bog",
  Moorwald: "wood", Bruchwald: "wood", Quellflur: "spring", "Sonstige Moorfläche": "suspect",
};
const MOOR_TYPE_L3: Record<string, L3> = {
  Niedermoor: l3("低位泥炭地（地下水滋養）", "Fen (groundwater-fed)", "低層湿原（地下水涵養）"),
  "Basenarmes Niedermoor": l3("低位泥炭地：貧鹼性", "Fen: base-poor", "低層湿原：貧塩基性"),
  "Basenreiches Niedermoor": l3("低位泥炭地：富鹼性", "Fen: base-rich", "低層湿原：富塩基性"),
  Hochmoor: l3("高位泥炭地（雨水滋養）", "Raised bog (rain-fed)", "高層湿原（雨水涵養）"),
  Deckenmoor: l3("覆蓋型泥炭地", "Blanket bog", "ブランケットボッグ"),
  "Übergangsmoor": l3("過渡型泥炭地", "Transition mire", "中間湿原"),
  Kondenswassermoor: l3("冷凝水泥炭地（岩屑堆）", "Condensation-water mire (scree)", "凝結水湿原（岩屑斜面）"),
  Moorwald: l3("泥炭地森林", "Mire woodland", "湿原林"),
  Bruchwald: l3("沼澤林", "Swamp forest (carr)", "湿地林"),
  Quellflur: l3("泉水濕地植被", "Spring flush", "湧水湿地植生"),
  "Sonstige Moorfläche": l3("其他疑似泥炭地（需複查）", "Other possible mire (needs checking)", "その他の湿原候補（要確認）"),
};
const MOOR_ACC: Record<string, L3> = {
  "1": l3("1（最準：1:5,000 以上專題調查）", "1 (most accurate: mapped at 1:5,000 or larger)", "1（最高精度：1:5,000 以上の調査）"),
  "2": l3("2（以近期航照調查，有較大偏差）", "2 (recent aerial photos, larger deviations)", "2（最新の航空写真による調査、ずれ大）"),
  "3": l3("3（1:10,000 以下粗略調查）", "3 (coarse survey, 1:10,000 or smaller)", "3（1:10,000 以下の粗い調査）"),
  "4": l3("4（地圖推估，位置不精確）", "4 (estimated from maps, imprecise)", "4（地図上の推定、位置は不正確）"),
  "6": l3("6（遙測疑似區，未現場驗證）", "6 (remote-sensing suspect area, not field-checked)", "6（リモセンの疑い区域、現地未確認）"),
};
const MOOR_STATUS: Record<string, L3> = {
  aktuell: l3("最新且完整", "Current and complete", "最新・完全"), unvollständig: l3("最新但不完整", "Current but incomplete", "最新だが不完全"),
  veraltet: l3("過時（超過 18 年）", "Outdated (over 18 years)", "古い（18 年超）"), unsicher: l3("不確定（高機率疑似，未現場確認）", "Uncertain (probable, not field-confirmed)", "不確実（可能性が高いが現地未確認）"),
};
const MOOR_CATS: readonly PhCat[] = [
  cat("fen", ["fen"], TEAL, "低位泥炭地（含貧鹼性、富鹼性）", "Fen (incl. base-poor and base-rich)", "低層湿原（貧塩基性・富塩基性を含む）"),
  cat("bog", ["bog"], VIOLET, "高位、覆蓋、過渡與冷凝水泥炭地", "Raised, blanket, transition and condensation-water mires", "高層・ブランケット・中間・凝結水湿原"),
  cat("wood", ["wood"], GREEN, "泥炭地森林與沼澤林", "Mire woodland and swamp forest", "湿原林・湿地林"),
  cat("spring", ["spring"], CYAN, "泉水濕地植被", "Spring flush", "湧水湿地植生"),
  cat("suspect", ["suspect"], GREY, "其他疑似泥炭地（需複查）", "Other possible mire (needs checking)", "その他の湿原候補（要確認）"),
];

// ───────── 潛在保安林指示圖 ─────────
const SW_CAT_L3: Record<string, L3> = {
  object_or_site: l3("物件保護或立地保護", "Object and/or site protection", "対物保護または立地保護"), object: l3("僅物件保護", "Object protection only", "対物保護のみ"),
};
const SW_CATS: readonly PhCat[] = [
  idc("object_or_site", ORANGE, "有保護功能：物件保護或立地保護", "Protective function: object and/or site protection", "保護機能あり：対物保護または立地保護", { parts: ["at-schutzwald-hint-fill"] }),
  idc("object", MAGENTA, "有保護功能：僅物件保護", "Protective function: object protection only", "保護機能あり：対物保護のみ", { parts: ["at-schutzwald-hint-fill"] }),
];

// ───────── 邦級博物館與圖書館 ─────────
const CULT_CATS: readonly PhCat[] = [
  idc("museum", MAGENTA, "博物館", "Museum", "博物館", { parts: ["at-culture-state-sbg-circle", "at-culture-state-stmk-circle", "at-culture-state-vbg-circle"] }),
  idc("library", BLUE, "圖書館", "Library", "図書館", { parts: ["at-culture-state-sbg-circle", "at-culture-state-stmk-circle"] }),
];
const CULT_STATE_ONLY = l3("只涵蓋薩爾茲堡、施泰爾馬克、福拉爾貝格三個邦（圖書館只有前兩邦）；其他邦未涵蓋，維也納在『維也納博物館與圖書館』層",
  "Only Salzburg, Styria and Vorarlberg are covered (libraries only in the first two); other states are not covered; Vienna is in the Vienna museums and libraries layer",
  "ザルツブルク・シュタイアーマルク・フォアアールベルクの 3 州のみ（図書館は前 2 州のみ）。他州は未収録。ウィーンは「ウィーンの博物館・図書館」レイヤー");
const CULT_TYPE: Record<string, L3> = {
  "Historische und archäologische Museen": l3("歷史與考古博物館", "History and archaeology museum", "歴史・考古学博物館"),
  "Kulturgeschichtliche Spezialmuseen/Thematische Museen": l3("文化史專題博物館", "Cultural-history / thematic museum", "文化史・テーマ博物館"),
  Mehrspartenmuseum: l3("綜合博物館", "Multi-discipline museum", "総合博物館"),
  "Technisch-wissenschaftliche Museen": l3("科技博物館", "Science and technology museum", "科学技術博物館"),
  "Ethnologische und kulturanthropologische Museen": l3("民族學與文化人類學博物館", "Ethnology / cultural-anthropology museum", "民族学・文化人類学博物館"),
  Kunstmuseen: l3("美術館", "Art museum", "美術館"), Kunst: l3("美術館", "Art museum", "美術館"),
  "Naturhistorische und naturwissenschaftliche Museen": l3("自然史與自然科學博物館", "Natural-history / natural-science museum", "自然史・自然科学博物館"),
  "Öffentliche Bibliothek": l3("公共圖書館", "Public library", "公共図書館"), "Öffentl.+ Schulbibliothek": l3("公共兼學校圖書館", "Public and school library", "公共・学校図書館"),
  "Sonstige Bibliothek": l3("其他圖書館", "Other library", "その他の図書館"), Krankenhausbibliothek: l3("醫院圖書館", "Hospital library", "病院図書館"),
};


// ───────── 三角點 ─────────
const TP_ORDER = (n: string) => l3(`第 ${n} 等（Ordnung ${n}）`, `Order ${n}`, `${n} 等（Ordnung ${n}）`);
const TP_CATS: readonly PhCat[] = [
  idc("o1", ORANGE, "第 1 等三角點（694）", "Order 1 (694)", "1 等三角点（694）"),
  idc("o2", AMBER, "第 2 等（1,646）", "Order 2 (1,646)", "2 等（1,646）"),
  idc("o3", TEAL, "第 3 等（3,427）", "Order 3 (3,427)", "3 等（3,427）"),
  idc("o4", CYAN, "第 4 等（16,331）", "Order 4 (16,331)", "4 等（16,331）"),
  idc("o5", BLUE, "第 5 等（66,542）", "Order 5 (66,542)", "5 等（66,542）"),
];
const TP_ORDER_MAP: Record<string, L3> = { "1": TP_ORDER("1"), "2": TP_ORDER("2"), "3": TP_ORDER("3"), "4": TP_ORDER("4"), "5": TP_ORDER("5") };

export const AT_FILL_SPECS: readonly AtLayerSpec[] = [
  {
    key: "atWlvCatchments", file: "at_wlv_catchments.pmtiles", sourceId: "at-wlv-catchments", srcMinzoom: 4, srcMaxzoom: 13, color: ORANGE, count: 20_701,
    parts: [
      fill("at-wlv-wildbach-fill", "wildbach", 4, mapGetter("stream_character", WB_CHAR, "unclassified"), { lowZoomHalo: HALO(8) }),
      fill("at-wlv-lawine-fill", "lawine", 4, constGetter("avalanche"), { lowZoomHalo: HALO(8) }),
    ],
    cats: WLV_CATCH_CATS,
    title: { props: ["name"], fallback: l3("溪流或雪崩集水區", "Torrent or avalanche catchment", "渓流・雪崩の集水域") },
    fields: [
      { prop: "stream_character", label: l3("溪流型態", "Torrent process type", "渓流の型態"), map: WB_CHAR_L3 },
      { prop: "protection_works", label: l3("防護工程程度", "Protection works status", "防護工事の状況"), map: WLV_WORKS_L3 },
      { prop: "district", label: l3("政治區（Bezirk）", "Political district", "郡（ベツィルク）") },
      ...GD_FIELDS,
    ],
    legendNotes: [
      l3("林業技術局溪流與雪崩防治處（WLV）劃定的集水區：溪流集水區 12,468 面、雪崩集水區 8,233 面（來源另有 7 筆沒有幾何，不繪製）；是集水範圍，不是危險區。溪流型態有 4,171 面來源沒標，防護工程程度約三分之一以上沒填（溪流 4,270、雪崩 6,807 面空白）",
        "Catchments defined by the Torrent and Avalanche Control (WLV): 12,468 torrent and 8,233 avalanche catchments (7 more source rows have no geometry and are not drawn); these are catchment extents, not hazard zones. 4,171 torrent catchments have no process type and many have no protection-works status (torrent 4,270, avalanche 6,807 blank)",
        "渓流・雪崩防止局（WLV）が設定した集水域：渓流 12,468・雪崩 8,233（ほか 7 件は図形なしで未描画）。集水範囲であり危険区域ではない。渓流のうち 4,171 は型態の記載なし、防護工事の状況も多くが空欄（渓流 4,270・雪崩 6,807）"),
      l3("小面拉遠時以模糊外框標位置；資料為 2024-02 匯出版", "Small polygons get a blurred outline when zoomed out; data exported 2024-02", "小さな面は縮小時にぼかした外枠で位置を示す。データは 2024-02 のエクスポート"),
    ],
    popupNotes: [NEAREST], sourceOrg: "BMLUK — Wildbach- und Lawinenverbauung（WLV）", sourceUrl: LFRZ_URL,
    license: UNSTATED, fetchedAt: AT_FILL_FETCHED, opacity: 0.3, loading: loading("溪流與雪崩集水區", "torrent and avalanche catchments", "渓流・雪崩集水域"),
  },
  {
    key: "atMoorInventory", file: "at_moor_inventory.pmtiles", sourceId: "at-moor-inventory", srcMinzoom: 4, srcMaxzoom: 13, color: TEAL, count: 55_761,
    parts: [fill("at-moor-inventory-fill", "mires", 4, mapGetter("moor_type", MOOR_TYPE, "suspect"), { lowZoomHalo: HALO(9) })],
    cats: MOOR_CATS,
    title: { props: ["name"], fallback: l3("泥炭地", "Mire", "湿原"), fallbackBy: { prop: "moor_type", map: MOOR_TYPE_L3 } },
    fields: [
      { prop: "moor_type", label: l3("類型", "Type", "タイプ"), map: MOOR_TYPE_L3 },
      { prop: "accuracy", label: l3("空間精度等級", "Spatial accuracy class", "空間精度クラス"), map: MOOR_ACC },
      { prop: "status", label: l3("資料狀態", "Data status", "データ状態"), map: MOOR_STATUS },
      { prop: "survey_year", label: l3("調查年", "Survey year", "調査年"), kind: "year" },
      { prop: "source", label: l3("資料來源（邦／機構與年份）", "Source (state / body and year)", "出典（州・機関と年）") },
      ...GD_FIELDS,
    ],
    legendNotes: [
      l3("環境署（Umweltbundesamt）整合 100 多個來源的泥炭地名冊 55,761 面，合計約 440 平方公里；來源異質，仍有調查缺口（高山與森林），環境署自述面積約有 ±8% 的變動。每筆附空間精度與資料狀態，過時與不確定者請對照彈窗；本層不是 Ramsar 名單",
        "Mire inventory of 55,761 polygons (about 440 km²) compiled by the Umweltbundesamt from over 100 sources; heterogeneous, with survey gaps in the high Alps and forests, and the agency states an area uncertainty of about ±8%. Each polygon carries accuracy class and data status — check the popup for outdated or uncertain entries; this is not the Ramsar list",
        "環境庁（Umweltbundesamt）が 100 以上の出典を統合した湿原台帳 55,761 面（約 440 km²）。出典は不均質で、高山・森林に調査の空白があり、面積は約 ±8% の幅があるとされる。各面に空間精度とデータ状態が付く。古い・不確実なものはポップアップで確認。ラムサール登録地の一覧ではない"),
    ],
    popupNotes: [NEAREST], sourceOrg: UBA, sourceUrl: "https://www.data.gv.at/katalog/dataset/41912b39-50c5-4af7-a334-b2a31d556dbe",
    license: CCBY4, fetchedAt: AT_FILL_FETCHED, opacity: 0.5, loading: loading("泥炭地名冊", "mire inventory", "湿原台帳"),
  },
  {
    key: "atSchutzwaldHint", file: "at_schutzwald_hint.pmtiles", sourceId: "at-schutzwald-hint", srcMinzoom: 4, srcMaxzoom: 12, color: ORANGE, count: 103_973,
    parts: [fill("at-schutzwald-hint-fill", "forest", 4, mapGetter("category", { object_or_site: "object_or_site", object: "object" }, "object_or_site"))],
    cats: SW_CATS,
    title: { props: [], fallback: l3("潛在保安林", "Potential protection forest", "潜在的な保安林"), fallbackBy: { prop: "category", map: SW_CAT_L3 } },
    fields: [
      { prop: "category", label: l3("保護功能", "Protective function", "保護機能"), map: SW_CAT_L3 },
      { prop: "area_ha", label: l3("面積", "Area", "面積"), kind: "num", digits: 1, unit: "ha" },
      ...GD_FIELDS,
    ],
    legendNotes: [
      l3("森林保護功能指示圖（Hinweiskarte Schutzwald）：模型推算的潛在保護功能森林，不是法定公告（法定公告見『保安林』層）。只收有保護功能的兩類 103,973 面（約 16,400 平方公里）；來源另有 65,615 面『無優先保護功能』森林不收。授權未明示，聯邦森林研究中心（BFW）與各邦林務單位提供",
        "Protection-forest hint map (Hinweiskarte Schutzwald): modelled potential protective forest, not a legal designation (see the Protection Forests layer for legally declared ones). Only the two protective classes are shown, 103,973 polygons (about 16,400 km²); 65,615 polygons of forest 'without priority protective function' are left out. Licence not stated; provided by BFW and the state forest services",
        "保護林ヒントマップ（Hinweiskarte Schutzwald）：モデル推定の潜在的な保護機能森林で、法的指定ではない（法定は「保安林」レイヤー）。保護機能のある 2 区分 103,973 面（約 16,400 km²）のみ収録、「優先的な保護機能なし」の 65,615 面は除外。利用許諾の明示なし。BFW と各州林務部門が提供"),
      l3("5 m 簡化、z12 以內顯示（再放大沿用 z12 圖磚）；檔案版本為 2023-02，現行 OGC 服務多 57 面", "Simplified at 5 m and shown up to z12 (tiles overzoomed beyond); file version dated 2023-02, the live OGC service has 57 more polygons", "5 m で簡略化、z12 まで（以降は z12 を拡大）。ファイルは 2023-02 版で、現行 OGC サービスは 57 面多い"),
    ],
    popupNotes: [NEAREST], sourceOrg: "BMLUK／WLV（資料提供 BFW、各邦林務單位）— Hinweiskarte Schutzwald（i000505）", sourceUrl: "https://www.data.gv.at/katalog/dataset/d3505963-3cda-4aba-b107-d3cbca0b3d07",
    license: UNSTATED, fetchedAt: AT_FILL_FETCHED, opacity: 0.3, loading: loading("潛在保安林指示圖", "protection-forest hint map", "保護林ヒントマップ"),
  },
  {
    key: "atCultureState", file: "at_culture_state.pmtiles", sourceId: "at-culture-state", srcMinzoom: 4, srcMaxzoom: 15, color: MAGENTA, count: 606,
    parts: [
      point("at-culture-state-sbg-circle", "salzburg", 4, mapGetter("kind", { museum: "museum", library: "library" }, "museum"), { lowZoomPoint: { zoom: [7, 11], radius: 0.5, opacity: 0.9, stroke: 0 } }),
      point("at-culture-state-stmk-circle", "steiermark", 4, mapGetter("kind", { museum: "museum", library: "library" }, "museum"), { lowZoomPoint: { zoom: [7, 11], radius: 0.5, opacity: 0.9, stroke: 0 } }),
      point("at-culture-state-vbg-circle", "vorarlberg", 4, mapGetter("kind", { museum: "museum", library: "library" }, "museum"), { lowZoomPoint: { zoom: [7, 11], radius: 0.5, opacity: 0.9, stroke: 0 } }),
    ],
    cats: CULT_CATS,
    title: { props: ["name"], fallback: l3("博物館或圖書館", "Museum or library", "博物館・図書館") },
    fields: [
      { prop: "type", label: l3("類型", "Type", "タイプ"), map: CULT_TYPE },
      { prop: "town", label: l3("所在地（來源欄）", "Locality (source field)", "所在地（出典欄）") },
      { prop: "website", label: l3("網站", "Website", "ウェブサイト") },
      ...GD_FIELDS,
    ],
    legendNotes: [
      l3("三個邦的官方名冊：博物館 300（薩爾茲堡 124、施泰爾馬克 108、福拉爾貝格 68）、圖書館 306（薩爾茲堡 133、施泰爾馬克 173）", "Official registers of three states: 300 museums (Salzburg 124, Styria 108, Vorarlberg 68) and 306 libraries (Salzburg 133, Styria 173)", "3 州の公式名簿：博物館 300（ザルツブルク 124・シュタイアーマルク 108・フォアアールベルク 68）、図書館 306（ザルツブルク 133・シュタイアーマルク 173）"),
      CULT_STATE_ONLY,
      l3("薩爾茲堡圖書館的記錄未列授權，沿用同邦其他資料的 CC BY 4.0；不含電話、email、門牌", "The Salzburg library record lists no licence; the CC BY 4.0 of the state's other datasets is assumed; phone, email and street address are not included", "ザルツブルクの図書館記録には利用許諾の記載がなく、同州の他データと同じ CC BY 4.0 を想定。電話・メール・番地は含まない"),
    ],
    popupNotes: [NEAREST], sourceOrg: "Land Salzburg／Land Steiermark（Abt. 17）／Land Vorarlberg（VoGIS）— data.gv.at", sourceUrl: "https://www.data.gv.at/",
    license: CCBY4, fetchedAt: AT_FILL_FETCHED, loading: loading("邦級博物館與圖書館", "state museums and libraries", "州の博物館・図書館"),
  },
  {
    key: "atGeodeticPoints", file: "at_geodetic_tp.pmtiles", sourceId: "at-geodetic-tp", srcMinzoom: 4, srcMaxzoom: 12, color: TEAL, count: 88_640,
    parts: [point("at-geodetic-tp-circle", "points", 4, mapGetter("order", { "1": "o1", "2": "o2", "3": "o3", "4": "o4", "5": "o5" }, "o5"), { small: true, lowZoomPoint: { zoom: [8, 13], radius: 0.4, opacity: 0.85, stroke: 0 } })],
    cats: TP_CATS.map((c) => ({ ...c, parts: ["at-geodetic-tp-circle"] })),
    title: { props: ["name"], fallback: l3("三角點", "Triangulation point", "三角点") },
    fields: [
      { prop: "order", label: l3("控制網等級", "Network order", "基準点網の等級"), map: TP_ORDER_MAP },
      { prop: "height_m", label: l3("高程（來源值）", "Height (source value)", "標高（出典値）"), kind: "num", digits: 2, unit: "m" },
      { prop: "year", label: l3("測定年（Lage）", "Year of position survey", "位置測定年"), kind: "year" },
      ...GD_FIELDS,
    ],
    legendNotes: [
      l3("BEV 大地控制網的三角點（Festpunkte Lage MGI TP）88,640 點，2026-04-01 版；是山頂、塔頂、地面標石等測量標點，不是地標名單。等級 1–5 取自來源（1 為最高階控制網）",
        "Triangulation points of the BEV geodetic control network (Festpunkte Lage MGI TP): 88,640 points, 2026-04-01 release; survey marks on summits, towers and ground stones, not a list of landmarks. Orders 1–5 are from the source (1 is the highest tier)",
        "BEV 測地基準点網の三角点（Festpunkte Lage MGI TP）88,640 点、2026-04-01 版。山頂・塔・地上標石などの測量標で、名所一覧ではない。等級 1〜5 は出典のまま（1 が最上位）"),
      l3("座標由 MGI 高斯克呂格（三帶）轉 WGS84，誤差數公尺；z4–z12，再放大沿用 z12 圖磚。BEV 記錄為 CC BY 4.0，未逐點核授權",
        "Converted from MGI Gauss-Krüger (three zones) to WGS84, error a few metres; z4–z12, tiles overzoomed beyond. BEV record states CC BY 4.0; not checked per point",
        "MGI ガウス・クリューガー（3 帯）から WGS84 へ変換、誤差は数 m。z4〜z12、以降は z12 を拡大。BEV の記録は CC BY 4.0 で、点ごとの確認はしていない"),
    ],
    popupNotes: [NEAREST], sourceOrg: "BEV — Bundesamt für Eich- und Vermessungswesen", sourceUrl: "https://data.bev.gv.at/geonetwork/srv/eng/csw",
    license: CCBY4, fetchedAt: AT_FILL_FETCHED, loading: loading("三角點", "triangulation points", "三角点"),
  },
];
