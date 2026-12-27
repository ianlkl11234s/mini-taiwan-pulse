/**
 * 香港向量圖層規格 SSOT：hook paint、圖例、popup、參數規格共用。重用菲律賓規格引擎（`PhLayerSpec`＋`usePhDataLayer`）。
 * **全部站主限定**：圖磚是私人 PMTiles（owner-data，檔名見 `hkAsset`），不進 public/ 與公開 CDN。
 * 分母 18 區（2021 普查版區議會分區）。官方圖資原生 HK1980，上游已轉 WGS 84。
 * 資料、處理、授權見 taipei-gis-analytics `docs/topic-research/hongkong_opendata` 與各 `_manifest.json`；筆數照 2026-12-28 的成品。
 * 缺值整列不顯示，不寫成 0；沒有資料＝未涵蓋。
 * 不 import mapStyleScale：本檔經 layerManifest 進 vite.config 的載入鏈。
 */
import { l3Option, PH_CAT_OTHER_ID } from "../../data/intlLayerShared";
import type { L3, PhCat, PhCatGetter, PhField, PhLayerSpec, PhPart } from "../../data/intlLayerShared";
import type { LayerSourceInfo } from "../../data/layerSourceInfo";
import { HK_SOURCES, type HkLicenseKind } from "./hkSources";
import { HK_GEOLOGY_CODES } from "./hkGeologyCodes";
import type { HkDataKey } from "./keys";

export type HkLayerSpec = PhLayerSpec<HkDataKey>;

const l3 = (zh: string, en: string, ja: string): L3 => ({ zh, en, ja });
const str = (v: unknown) => (v == null ? "" : String(v));
const constGetter = (v: string): PhCatGetter => ({ expr: ["literal", v], js: () => v });
const raw = (prop: string): PhCatGetter => ({ expr: ["to-string", ["coalesce", ["get", prop], ""]], js: (p) => str(p[prop]) });
/** 數值分級（`breaks` 遞增）：非數值或 ≤0 視為缺值（nodata），不當 0。id＝`<prefix><序號>`。 */
const bandGetter = (prop: string, breaks: readonly number[], prefix: string): PhCatGetter => {
  const v = ["to-number", ["get", prop], -1];
  const expr: unknown[] = ["case", ["<=", v, 0], "nodata"];
  breaks.forEach((b, i) => expr.push(["<", v, b], `${prefix}${i}`));
  expr.push(`${prefix}${breaks.length}`);
  return {
    expr: expr as PhCatGetter["expr"],
    js: (p) => {
      const x = Number(p[prop] ?? -1);
      if (!Number.isFinite(x) || x <= 0) return "nodata";
      const i = breaks.findIndex((b) => x < b);
      return `${prefix}${i < 0 ? breaks.length : i}`;
    },
  };
};

const [BLUE, ORANGE, CYAN, AMBER, MAGENTA, TEAL, GREEN, VIOLET] = ["#2d82ff", "#ef4614", "#00daff", "#ffa41b", "#d749c7", "#00b6a6", "#0c9743", "#978fff"] as const;
const GREY = "#94a3b8";
/** 序列色（暗底越亮越多）。 */
const SEQ5 = ["#3b0f70", "#8c2981", "#de4968", "#fe9f6d", "#fcfdbf"] as const;

export const HK_FETCHED_AT = "2026-12-28";

// ═════════════════════════ 來源與授權 ═════════════════════════

const LICENSES: Readonly<Record<HkLicenseKind, L3>> = {
  gov: l3("DATA.GOV.HK 使用條款（須註明來源與政府知識產權）", "DATA.GOV.HK Terms of Use (credit the source and Government ownership)", "DATA.GOV.HK 利用規約（出典と政府の知的財産権を明記）"),
  odbl: l3("© OpenStreetMap contributors，ODbL 1.0（相同方式分享）", "© OpenStreetMap contributors, ODbL 1.0 (share-alike)", "© OpenStreetMap contributors、ODbL 1.0（継承）"),
  mixed: l3("官方部分 DATA.GOV.HK 使用條款；OpenStreetMap 部分 ODbL 1.0", "Official parts: DATA.GOV.HK Terms of Use; OpenStreetMap parts: ODbL 1.0", "公式データは DATA.GOV.HK 利用規約、OpenStreetMap 由来は ODbL 1.0"),
  wri: l3("CC BY 4.0（WRI）；OpenStreetMap 位置 ODbL 1.0", "CC BY 4.0 (WRI); OpenStreetMap positions ODbL 1.0", "CC BY 4.0（WRI）。OpenStreetMap の位置は ODbL 1.0"),
  pd: l3("公有領域", "Public domain", "パブリックドメイン"),
};
const GOV_EN = "Hong Kong SAR Government open data (CSDI / DATA.GOV.HK)";
const GOV_JA = "香港特別行政区政府のオープンデータ（CSDI／DATA.GOV.HK）";
const ORG_OTHER: Readonly<Record<Exclude<HkLicenseKind, "gov">, readonly [en: string, ja: string]>> = {
  odbl: ["© OpenStreetMap contributors", "© OpenStreetMap contributors"],
  mixed: [`${GOV_EN}; © OpenStreetMap contributors`, `${GOV_JA}、© OpenStreetMap contributors`],
  wri: ["WRI Global Power Plant Database; © OpenStreetMap contributors", "WRI Global Power Plant Database、© OpenStreetMap contributors"],
  pd: ["OurAirports (public domain)", "OurAirports（パブリックドメイン）"],
};
const sourceOf = (slug: string) => {
  const [org, url, kind] = HK_SOURCES[slug]!;
  const [en, ja] = kind === "gov" ? [GOV_EN, GOV_JA] : ORG_OTHER[kind];
  return { sourceOrg: l3(org, en, ja), sourceUrl: url, license: LICENSES[kind] };
};

// ═════════════════════════ 欄位 ═════════════════════════

/** 上游的「沒有值」字樣：整列不顯示。 */
const BLANK = /^(-+|無資料|N\/?A|Not available|nil|\?+)$/i;
const TXT = (prop: string, zh: string, en: string, ja: string, o: Partial<PhField> = {}): PhField =>
  ({ prop, label: l3(zh, en, ja), format: (v) => (BLANK.test(v.trim()) ? "" : v.replace(/<br\s*\/?>/gi, "；")), ...o });
const NUM = (prop: string, zh: string, en: string, ja: string, o: Partial<PhField> = {}): PhField => ({ prop, label: l3(zh, en, ja), kind: "num", ...o });
/** 0 可能代表未量測或未填（樹胸徑、建物樓層）：只顯示正值。 */
const POS = (prop: string, zh: string, en: string, ja: string, unit?: L3 | string): PhField => ({
  prop, label: l3(zh, en, ja),
  format: (v, locale) => {
    const n = Number(v.replace(/,/g, ""));
    if (!Number.isFinite(n) || n <= 0) return "";
    const u = typeof unit === "string" || unit === undefined ? unit : locale === "en" ? unit.en : locale === "ja" ? unit.ja : unit.zh;
    return `${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}${u ? ` ${u}` : ""}`;
  },
});
/** 年份：不加千分位；0 或空值不顯示。 */
const YEAR = (prop: string, zh: string, en: string, ja: string): PhField => ({
  prop, label: l3(zh, en, ja), format: (v) => (Number(v) > 0 ? String(Number(v)) : ""),
});
/** 遠足徑以公尺記（最短 112）、越野單車徑以公里記（最長 16.9）：依量級分辨。 */
const LENGTH: PhField = {
  prop: "length", label: { zh: "長度", en: "Length", ja: "延長" },
  format: (v, locale) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 0) return "";
    const unit = n >= 100 ? (locale === "en" ? "m" : locale === "ja" ? "m" : "公尺") : locale === "en" || locale === "ja" ? "km" : "公里";
    return `${n.toLocaleString()} ${unit}`;
  },
};
const pick = (t: L3, locale: string) => (locale === "en" ? t.en : locale === "ja" ? t.ja : t.zh);
/** 值對照三語；沒列到的值照原文顯示。 */
const MAPPED = (prop: string, zh: string, en: string, ja: string, m: Readonly<Record<string, L3>>): PhField => ({
  prop, label: l3(zh, en, ja), format: (v, locale) => (m[v] ? pick(m[v]!, locale) : BLANK.test(v) ? "" : v),
});
/** 固定值清單 `[來源中文值, 英文, 日文]`：英、日介面不露中文。清單外的值照原文。 */
const VALUES = (prop: string, zh: string, en: string, ja: string, rows: readonly (readonly [string, string, string])[]): PhField =>
  MAPPED(prop, zh, en, ja, Object.fromEntries(rows.map(([v, e, j]) => [v, l3(v, e, j)])));
/** 翻不出意思的原始代碼：照原樣顯示並標「代碼」。 */
const CODE = (prop: string, zh: string, en: string, ja: string): PhField => ({
  prop, label: l3(`${zh}（代碼）`, `${en} (code)`, `${ja}（コード）`), kind: "code",
});

/** 殮葬商牌照資料的 `name_en` 只是地區名，不是商號。 */
const LICENCE_AREAS = new Set(["Central/Western", "Eastern", "Islands", "Kowloon City", "Kwai Tsing", "Kwun Tong", "Mong Kok", "North", "Sai Kung", "Sha Tin", "Sham Shui Po", "Southern", "Tai Po", "Tsuen Wan", "Tuen Mun", "Wan Chai", "Wong Tai Sin", "Yau Tsim", "Yuen Long"]);
const DISTRICT_EN: Readonly<Record<string, string>> = {
  中西區: "Central and Western", 灣仔區: "Wan Chai", 東區: "Eastern", 南區: "Southern", 油尖旺區: "Yau Tsim Mong", 深水埗區: "Sham Shui Po",
  九龍城區: "Kowloon City", 黃大仙區: "Wong Tai Sin", 觀塘區: "Kwun Tong", 葵青區: "Kwai Tsing", 荃灣區: "Tsuen Wan", 屯門區: "Tuen Mun",
  元朗區: "Yuen Long", 北區: "North", 大埔區: "Tai Po", 沙田區: "Sha Tin", 西貢區: "Sai Kung", 離島區: "Islands",
};
/** 英文介面用 `dc_name_en` 的寫法；日文沿用中文區名。 */
const DISTRICT = TXT("dc_name", "區", "District", "区", { format: (v, locale) => (locale === "en" ? DISTRICT_EN[v] ?? v : v) });
const NAME_EN = TXT("name_en", "英文名", "English name", "英語名", { unlessSameAs: "name" });
const ADDRESS = TXT("address", "地址", "Address", "住所");
const ADDRESS_EN = TXT("address_en", "地址（英文原文）", "Address", "住所（英語表記）");
/** 上游的 `zone` 欄（分區內／界外）不進資訊卡。 */
const PLACE: readonly PhField[] = [DISTRICT];
const NAMED: readonly PhField[] = [NAME_EN, ADDRESS, ...PLACE];

const V_FINANCE_TYPE = VALUES("finance_type", "資助類型", "Finance type", "運営区分", [
  ["私立", "Private", "私立"],
  ["資助", "Aided", "政府助成"],
  ["直接資助計劃", "Direct Subsidy Scheme", "直接助成制度"],
  ["私立獨立學校計劃", "Private Independent School Scheme", "私立独立学校制度"],
  ["按位津貼", "Caput grant", "生徒数に応じた助成"],
  ["英基學校協會", "English Schools Foundation", "英基学校協会（ESF）"],
]);
const V_SESSION = VALUES("session", "授課時段", "Session", "授業区分", [
  ["上午", "AM", "午前"],
  ["下午", "PM", "午後"],
  ["全日", "Whole day", "全日"],
  ["夜校", "Evening", "夜間"],
]);
const V_REGISTRATION_STATUS = VALUES("registration_status", "註冊狀態", "Registration", "登録状況", [
  ["註冊", "Registered", "登録済み"],
  ["臨時註冊", "Provisionally registered", "仮登録"],
]);
const V_COMPANY_TC = VALUES("company_tc", "公司", "Company", "事業者", [
  ["蜆殼", "Shell", "シェル"],
  ["中國石化", "Sinopec", "シノペック"],
  ["埃克森美孚", "ExxonMobil", "エクソンモービル"],
  ["東方石油", "Feoso", "東方石油（Feoso）"],
  ["中國石油", "PetroChina", "ペトロチャイナ"],
  ["加德士", "Caltex", "カルテックス"],
]);
const V_VENUE_TYPE = VALUES("venue_type", "位置類型", "Setting", "設置場所", [
  ["室內", "Indoor", "屋内"],
  ["室外", "Outdoor", "屋外"],
  ["室內及室外", "Indoor and outdoor", "屋内と屋外"],
]);
const V_HOUSING_TYPE = VALUES("housing_type", "房屋類型", "Housing type", "住宅種別", [
  ["公共租住房屋", "Public rental housing", "公営賃貸住宅"],
  ["綠表置居計劃", "Green Form Subsidised Home Ownership", "グリーン票向け分譲住宅"],
  ["其他資助出售房屋", "Other subsidised sale flats", "その他の補助分譲住宅"],
  ["公共租住房屋/綠表置居計劃", "Public rental / Green Form ownership", "公営賃貸・グリーン票向け分譲"],
  ["資助出售房屋", "Subsidised sale flats", "補助分譲住宅"],
  ["公共租住房屋及資助出售房屋", "Public rental and subsidised sale flats", "公営賃貸と補助分譲"],
]);
const V_STAGE = VALUES("stage", "階段", "Stage", "段階", [
  ["處於技術研究及規劃階段", "Technical study and planning", "技術調査・計画中"],
  ["工地平整╱其他地盤整理工程即將展開╱進行中", "Site formation about to start or under way", "用地造成の着手前または施工中"],
  ["私人興建資助出售房屋先導計劃用地", "Private subsidised sale flats pilot site", "民間建設の補助分譲住宅の試行用地"],
]);
const V_STATUS = VALUES("status", "狀況", "Status", "状況", [
  ["工程可行性研究階段", "Engineering feasibility study", "工事の実現可能性調査"],
  ["改劃階段", "Rezoning", "用途地域の変更中"],
  ["收地╱詳細設計階段", "Land resumption or detailed design", "用地収用・詳細設計"],
  ["撥款已獲批准及工地平整╱其他工程即將展開╱進行中", "Funding approved; works about to start or under way", "予算承認済み・工事の着手前または施工中"],
  ["私人興建資助出售房屋先導計劃用地", "Private subsidised sale flats pilot site", "民間建設の補助分譲住宅の試行用地"],
  ["其他", "Other", "その他"],
]);
const V_TRAIL_TYPE = VALUES("type", "步道類型", "Trail type", "道の種類", [
  ["郊遊徑", "Country trail", "郊外散策路"],
  ["健身徑", "Fitness trail", "健康づくりコース"],
  ["長途遠足徑", "Long-distance trail", "長距離自然歩道"],
  ["緩跑徑", "Jogging trail", "ジョギングコース"],
  ["自然教育徑 地質路線", "Nature trail (geological route)", "自然観察路（地質ルート）"],
  ["自然教育徑", "Nature trail", "自然観察路"],
  ["其他路線", "Other route", "その他のルート"],
  ["林徑", "Tree walk", "森の小道"],
  ["特色路線", "Themed route", "テーマルート"],
  ["地質路線", "Geological route", "地質ルート"],
  ["無障礙路線", "Accessible route", "バリアフリールート"],
  ["家樂徑", "Family walk", "ファミリーコース"],
  ["樹木研習徑", "Tree study walk", "樹木観察路"],
]);
const V_PITS = VALUES("pits", "燒烤爐數", "Pits", "炉の数", [
  ["少於10", "Fewer than 10", "10 未満"],
  ["10-30", "10–30", "10〜30"],
  ["多於30", "More than 30", "30 超"],
]);
const V_TENT_SPACE = VALUES("tent_space", "可容帳篷數", "Tent spaces", "テント数", [
  ["少於 20", "Fewer than 20", "20 未満"],
  ["20-50", "20–50", "20〜50"],
  ["多於 50", "More than 50", "50 超"],
]);
const V_KIND = VALUES("kind", "類型", "Type", "種別", [
  ["公共浴室", "Public bathhouse", "公衆浴場"],
  ["公廁", "Public toilet", "公衆トイレ"],
  ["公眾垃圾收集站", "Refuse collection point", "ごみ収集所"],
  ["公眾墳場", "Public cemetery", "公営墓地"],
  ["分區環境衞生辦事處", "District environmental hygiene office", "地区環境衛生事務所"],
  ["分區聯合辦公室", "District joint office", "地区合同事務所"],
  ["墳場及火葬場辦事處", "Cemeteries and crematoria office", "墓地・火葬場事務所"],
  ["小販市場", "Hawker bazaar", "露店市場"],
  ["暢通易達洗手間", "Accessible toilet", "バリアフリートイレ"],
  ["火葬場", "Crematorium", "火葬場"],
  ["牌照簽發辦事處", "Licensing office", "許可証発行事務所"],
  ["紀念花園", "Garden of remembrance", "追悼庭園"],
  ["街市/熟食市場", "Market or cooked food market", "市場・屋台街"],
  ["通用洗手間", "Universal toilet", "多目的トイレ"],
  ["靈灰安置所", "Columbarium", "納骨堂"],
  ["飲水機", "Water dispenser", "給水機"],
  ["骨灰暫存設施", "Temporary ash storage", "遺灰の一時保管施設"],
  ["修復齒科診所", "Prosthetic dentistry clinic", "歯科補綴診療所"],
  ["兒童體能智力測驗中心", "Child assessment centre", "小児発達評価センター"],
  ["公務員診所", "Civil service clinic", "公務員診療所"],
  ["學生健康服務", "Student health service", "学生保健サービス"],
  ["小型執業診所", "Small practice clinic", "小規模診療所"],
  ["愛滋病教育資源中心", "AIDS education centre", "エイズ教育センター"],
  ["放射衛生", "Radiation health", "放射線衛生"],
  ["旅遊健康中心", "Travel health centre", "渡航医療センター"],
  ["日間醫療中心", "Day procedure centre", "日帰り医療センター"],
  ["母嬰健康院", "Maternal and child health centre", "母子保健センター"],
  ["牙科診所", "Dental clinic", "歯科診療所"],
  ["牙齒矯正科診所", "Orthodontic clinic", "矯正歯科診療所"],
  ["皮膚科服務", "Dermatology service", "皮膚科"],
  ["社會衞生科服務(女性)", "Social hygiene service (women)", "性感染症外来（女性）"],
  ["社會衞生科服務(男性)", "Social hygiene service (men)", "性感染症外来（男性）"],
  ["美沙酮診所", "Methadone clinic", "メサドン診療所"],
  ["胸肺科服務", "Chest service", "呼吸器科"],
  ["胸肺科服務 (X光中心)", "Chest service (X-ray centre)", "呼吸器科（X 線センター）"],
  ["診所", "Clinic", "診療所"],
  ["醫院", "Hospital", "病院"],
  ["醫院管理局醫院／機構", "Hospital Authority hospital or institution", "医院管理局の病院・機関"],
  ["長者健康中心", "Elderly health centre", "高齢者健康センター"],
  ["附表護養院", "Scheduled nursing home", "指定ナーシングホーム"],
  ["化學廢物處理中心", "Chemical waste treatment centre", "化学廃棄物処理センター"],
  ["園林廢物回收中心", "Yard waste recycling centre", "剪定枝などのリサイクル施設"],
  ["廢物轉運站", "Refuse transfer station", "廃棄物中継施設"],
  ["廢電器電子產品處理及回收設施", "E-waste treatment facility", "廃電気電子機器の処理施設"],
  ["建築廢物處置設施", "Construction waste disposal facility", "建設廃棄物の処分施設"],
  ["有機資源回收中心", "Organic resources recovery centre", "有機資源回収センター"],
  ["污泥處理設施", "Sludge treatment facility", "汚泥処理施設"],
  ["環保園", "EcoPark", "エコパーク"],
  ["策略性堆填區", "Strategic landfill", "基幹埋立処分場"],
  ["綜合廢物管理設施", "Integrated waste management facility", "総合廃棄物管理施設"],
  ["戒毒輔導中心", "Drug counselling centre", "薬物相談センター"],
  ["濫用精神藥物者輔導中心", "Counselling centre for psychotropic substance abusers", "向精神薬乱用者の相談センター"],
  ["物質濫用診所", "Substance abuse clinic", "物質乱用外来"],
  ["藥物濫用者輔導中心（DATC）", "Drug abuser counselling centre (DATC)", "薬物乱用者相談センター（DATC）"],
  ["殮葬商", "Undertaker", "葬儀業者"],
  ["殯儀館", "Funeral parlour", "葬儀場"],
  ["抽水站", "Pumping station", "ポンプ場"],
  ["濾水廠", "Water treatment works", "浄水場"],
  ["配水庫", "Service reservoir", "配水池"],
  ["水浸黑點", "Flooding black spot", "浸水常襲地点"],
  ["沿岸低窪或當風住宅地區", "Low-lying or exposed coastal area", "沿岸の低地・風当たりの強い住宅地"],
]);
const V_CLUSTER = VALUES("cluster", "醫院聯網", "Hospital cluster", "病院群", [
  ["香港島醫院聯網", "Hong Kong East/West cluster", "香港島の病院群"],
  ["九龍中醫院聯網", "Kowloon Central cluster", "九龍中央の病院群"],
  ["九龍東醫院聯網", "Kowloon East cluster", "九龍東の病院群"],
  ["九龍西醫院聯網", "Kowloon West cluster", "九龍西の病院群"],
  ["新界東醫院聯網", "New Territories East cluster", "新界東の病院群"],
  ["新界西醫院聯網", "New Territories West cluster", "新界西の病院群"],
]);
const V_LICENCE_TYPE = VALUES("licence_type", "牌照", "Licence", "許可区分", [
  ["小型執業診所豁免書", "Small practice exemption", "小規模診療所の免除書"],
  ["日間醫療中心牌照", "Day procedure centre licence", "日帰り医療センターの許可"],
  ["診所牌照", "Clinic licence", "診療所の許可"],
  ["診所牌照(暫准)", "Clinic licence (provisional)", "診療所の許可（仮）"],
  ["醫院牌照", "Hospital licence", "病院の許可"],
  ["附表護養院豁免書", "Scheduled nursing home exemption", "指定ナーシングホームの免除書"],
]);
const V_PRACTICE = VALUES("practice", "執業類別", "Practice", "診療区分", [
  ["醫科", "Medical", "医科"],
  ["牙科", "Dental", "歯科"],
  ["醫科及牙科", "Medical and dental", "医科・歯科"],
]);
/** 指定子圖層的外框延後到較高縮放才畫（海域表層沉積按圖幅分割，拉遠時方框很搶眼）。 */
const lateOutline = (id: string, minzoom: number, spec: HkLayerSpec): HkLayerSpec =>
  ({ ...spec, parts: spec.parts.map((p) => (p.id === id ? { ...p, minzoom } : p)) });

/** 拉遠只畫勉強／收不到的點（全畫等於地址密度圖，會被當成訊號強弱）；`DTT_ALL_ZOOM` 起畫全部。 */
const DTT_ALL_ZOOM = 13;
const dttWeakFirst = (spec: HkLayerSpec): HkLayerSpec => {
  const all = spec.parts[0]!;
  return { ...spec, parts: [
    { ...all, minzoom: DTT_ALL_ZOOM, lowZoomPoint: undefined },
    // 弱訊號點常疊在同一棟樓：拉遠不畫白描邊，否則疊起來發白、和圖例顏色對不上
    { ...all, id: "hk-dtt-coverage-weak-circle", lowZoomPoint: { zoom: [12, 13], radius: 0.7, opacity: 0.95, stroke: 0 }, maxzoom: DTT_ALL_ZOOM, filter: ["in", ["get", "kind"], ["literal", ["M", "X"]]] },
  ] };
};

const RAIL_AND_STOP_KINDS: Readonly<Record<string, L3>> = {
  巴士站: l3("巴士站", "Bus stop", "バス停"),
  專線小巴站: l3("專線小巴站", "Green minibus stop", "ミニバス停"),
  公眾碼頭: l3("公眾碼頭", "Public pier", "公共桟橋"),
  subway: l3("港鐵車站", "MTR station", "MTR の駅"),
  train: l3("港鐵車站", "MTR station", "MTR の駅"),
  light_rail: l3("輕鐵車站", "Light Rail stop", "軽鉄の停留所"),
  rail: l3("其他鐵路車站", "Other rail station", "その他の鉄道駅"),
  funicular: l3("山頂纜車車站", "Peak Tram station", "ピークトラム駅"),
  people_mover: l3("機場客運列車車站", "Airport people mover station", "空港の旅客輸送列車の駅"),
  platform_other: l3("緊急月台", "Emergency platform", "緊急用ホーム"),
};
const railKinds = (...kinds: string[]) => ["in", ["get", "kind"], ["literal", kinds]];
// ═════════════════════════ 子圖層 ═════════════════════════

type Geom = "point" | "osm" | "small" | "line" | "area" | "outline";
type PartExtra = Partial<PhPart>;
/** `[子圖層 id, source-layer, 形狀, 顏色, zh, en, ja, 覆寫]`：一個子圖層一個類別。`id` 一律寫字面值（click 登記測試靠字面比對）。 */
type Sub = readonly [id: string, sourceLayer: string, geom: Geom, color: string, zh: string, en: string, ja: string, extra?: PartExtra];

/** 香港市區點位很密：拉遠時點縮小、去描邊。 */
const DOTS: PartExtra = { small: true, lowZoomPoint: { zoom: [10, 13], radius: 0.6, opacity: 0.95, stroke: 0.4 } };
const OSM_HOLLOW = l3("空心＝OpenStreetMap 補缺（不完整）", "Hollow = OpenStreetMap gap fill (incomplete)", "中抜き＝OpenStreetMap による補完（不完全）");

/** 子圖層 id → 幾何子圖層（面多加一條同色外框 `<id>-line`）。 */
function partsOf(id: string, sourceLayer: string, geom: Geom, cat: PhCatGetter, extra: PartExtra = {}): PhPart[] {
  if (geom === "point") return [{ id, sourceLayer, geom: "point", minzoom: 8, cat, ...DOTS, ...extra }];
  if (geom === "small") return [{ id, sourceLayer, geom: "point", minzoom: 12, cat, small: true, ...extra }];
  if (geom === "osm") return [{ id, sourceLayer, geom: "point", minzoom: 8, cat, ...DOTS, lowZoomPoint: undefined, hollow: { label: OSM_HOLLOW }, ...extra }];
  if (geom === "line") return [{ id, sourceLayer, geom: "line", minzoom: 8, cat, ...extra }];
  const outline: PhPart = { id: `${id}-line`, sourceLayer, geom: "line", minzoom: extra.minzoom ?? 8, cat };
  if (geom === "outline") return [{ id, sourceLayer, geom: "fill", minzoom: 8, cat, fillOpacity: 0, ...extra }, outline];
  return [{ id, sourceLayer, geom: "fill", minzoom: 8, cat, fillOpacity: 0.28, ...extra }, outline];
}

interface Opts {
  fields?: readonly PhField[];
  notes?: readonly L3[];
  title?: readonly string[];
  heat?: boolean;
  minzoom?: number;
  srcMinzoom?: number;
  srcMaxzoom?: number;
  opacity?: number;
  extra?: PartExtra;
}

const dataSlug = (key: HkDataKey) => key.slice(2).replace(/([a-z0-9])([A-Z])/g, "$1_$2").replace(/([a-z])([0-9])/g, "$1_$2").toLowerCase();
const SLUG_OVERRIDE: Partial<Record<HkDataKey, string>> = { hkPopulation: "population_2021", hkContours: "terrain" };
export const hkSlug = (key: HkDataKey): string => SLUG_OVERRIDE[key] ?? dataSlug(key);
const fileOf = (key: HkDataKey) => (key === "hkContours" ? "hk_terrain_contour.pmtiles" : `hk_${hkSlug(key)}.pmtiles`);
/** owner-data 資產名（`/api/private-research/owner-data/<asset>`）。 */
export const hkAsset = (file: string): string => file.replace(/\.pmtiles$/, "").replace(/_/g, "-");

function D(key: HkDataKey, count: number, label: L3, o: Opts, body: Pick<HkLayerSpec, "color" | "parts" | "cats"> & Partial<HkLayerSpec>): HkLayerSpec {
  const file = fileOf(key);
  return {
    key, file, sourceId: hkAsset(file), count,
    srcMinzoom: o.srcMinzoom ?? 4, srcMaxzoom: o.srcMaxzoom ?? 15,
    fetchedAt: HK_FETCHED_AT,
    ...sourceOf(hkSlug(key)),
    title: { props: o.title ?? ["name", "name_en"], fallback: label },
    fields: o.fields ?? NAMED,
    legendNotes: o.notes ?? [],
    popupNotes: [],
    opacity: o.opacity,
    heat: o.heat ? { intensity: 0.8 } : undefined,
    loading: l3(`香港${label.zh}載入中`, `Loading Hong Kong ${label.en}`, `香港の${label.ja}を読み込み中`),
    ...body,
  };
}

/** 依子圖層分類（每個子圖層一色）。 */
function multi(key: HkDataKey, count: number, label: L3, subs: readonly Sub[], o: Opts = {}): HkLayerSpec {
  const parts: PhPart[] = [];
  const cats: PhCat[] = [];
  for (const [id, sourceLayer, geom, color, zh, en, ja, extra] of subs) {
    const catId = id.replace(/^hk-/, "").replace(/-(circle|line|fill)$/, "");
    const made = partsOf(id, sourceLayer, geom, constGetter(catId), { ...o.extra, ...(o.minzoom !== undefined ? { minzoom: o.minzoom } : {}), ...extra });
    parts.push(...made);
    cats.push({ id: catId, values: [catId], color, label: l3(zh, en, ja), parts: made.map((p) => p.id) });
  }
  return D(key, count, label, o, { color: subs[0]![3], parts, cats });
}

/** `[類別 id, 來源值, 顏色, zh, en, ja]` */
type CatRow = readonly [id: string, values: readonly string[], color: string, zh: string, en: string, ja: string];
const rowCats = (rows: readonly CatRow[]): PhCat[] => rows.map(([id, values, color, zh, en, ja]) => ({ id, values, color, label: l3(zh, en, ja) }));
const kindMap = (rows: readonly CatRow[]) => Object.fromEntries(rows.flatMap(([, values, , zh, en, ja]) => values.map((v) => [v, l3(zh, en, ja)])));
const KIND = (rows: readonly CatRow[], prop = "kind") => MAPPED(prop, "類型", "Type", "種別", kindMap(rows));

/** 單一子圖層、依屬性值分類。 */
function kinds(
  key: HkDataKey, count: number, label: L3, id: string, sourceLayer: string, geom: Geom, rows: readonly CatRow[],
  o: Opts & { prop?: string; other?: L3 } = {},
): HkLayerSpec {
  return D(key, count, label, o, {
    color: rows[0]![2], cats: rowCats(rows),
    parts: partsOf(id, sourceLayer, geom, raw(o.prop ?? "kind"), { ...(o.minzoom !== undefined ? { minzoom: o.minzoom } : {}), ...o.extra }),
    ...(o.other ? { otherLabel: o.other, otherColor: GREY } : {}),
  });
}

/** 單一類別。 */
const one = (key: HkDataKey, count: number, label: L3, id: string, sourceLayer: string, geom: Geom, color: string, o: Opts = {}): HkLayerSpec =>
  multi(key, count, label, [[id, sourceLayer, geom, color, label.zh, label.en, label.ja]], o);

const bandCats = (prefix: string, labels: readonly L3[], parts?: readonly string[], colors: readonly string[] = SEQ5): PhCat[] =>
  labels.map((label, i) => ({ id: `${prefix}${i}`, values: [`${prefix}${i}`], color: colors[i]!, label, ...(parts ? { parts } : {}) }));
const rng = (zh: string, en = zh, ja = zh) => l3(zh, en, ja);

// ═════════════════════════ 類別與說明 ═════════════════════════

const OTHER = l3("其他", "Other", "その他");
const OSM_NOTE = l3("OSM 補缺：取自 OpenStreetMap，沒有畫出來不代表沒有設施，不可和官方筆數相加", "OSM gap fill: from OpenStreetMap. Not drawn does not mean absent; do not add to official counts", "OSM 補完：OpenStreetMap 由来。描かれていなくても存在しないとは限らず、公式の件数と合算しない");
const COVER_NOTE = l3("缺資料＝未涵蓋，不是 0", "Missing data means not covered, not zero", "データがないのは対象外であり、0 ではない");
const NO_ADD = (zh: string, en: string, ja: string) => l3(zh, en, ja);
const ZOOM_NOTE = (near: "street" | "block") => (near === "block"
  ? l3("放大到看得清楚單一街區才顯示", "Zoom in to a single block to see this layer", "街区が分かるまで拡大すると表示")
  : l3("放大到街道清楚可辨才顯示", "Zoom in to street level to see this layer", "街路が分かるまで拡大すると表示"));
const HABITAT_NOTE = l3("生境判讀結果，不是法定清冊或法定範圍", "Habitat interpretation, not a statutory register or boundary", "生息環境の判読結果であり、法定の台帳や区域ではない");

const BUILDING_ROWS: readonly CatRow[] = [
  ["tower", ["Tower"], BLUE, "大樓", "Tower", "高層部"],
  ["podium", ["Podium"], VIOLET, "平台（基座）", "Podium", "基壇部"],
  ["open", ["Open-sided Structure"], TEAL, "開放式構築物", "Open-sided structure", "開放型構造物"],
  ["temporary", ["Temporary Structure"], AMBER, "臨時構築物", "Temporary structure", "仮設構造物"],
];
const ROAD_ROWS: readonly CatRow[] = [
  ["highway", ["Highway"], ORANGE, "快速公路", "Highway", "高速道路"],
  ["main", ["Main Road"], AMBER, "主要道路", "Main road", "主要道路"],
  ["secondary", ["Secondary Road"], GREY, "次要道路", "Secondary road", "一般道路"],
  ["tunnel", ["Tunnel"], VIOLET, "隧道", "Tunnel", "トンネル"],
  ["restricted", ["Restricted Road"], MAGENTA, "限制使用道路", "Restricted road", "通行制限道路"],
  ["track", ["Track"], GREEN, "農路／小徑", "Track", "農道・小道"],
];
const GAZ_ROWS: readonly CatRow[] = [
  ["village", ["Village", "Estate", "Town"], AMBER, "村落、屋邨、市鎮", "Village, estate or town", "村・団地・町"],
  ["area", ["Area", "District"], GREY, "地區", "Area", "地区"],
  ["hill", ["Hill", "Mountain", "Ridge", "Peak", "Pass", "Valley"], GREEN, "山、山脊、坳、谷", "Hill, ridge, pass or valley", "山・尾根・峠・谷"],
  ["coast", ["Bay", "Cape", "Beach", "Island", "Reef", "Rock", "Channel", "Harbour"], CYAN, "海灣、岬角、島嶼、水道", "Bay, cape, island or channel", "湾・岬・島・水路"],
];
const TEMPLE_NOTE = l3("兩層可能重複，不可相加；宗教類別取自 OpenStreetMap 標記", "The two parts may overlap; do not add them. Religion comes from OpenStreetMap tags", "2 つは重複する可能性があり合算しない。宗教区分は OpenStreetMap のタグ");
const HERITAGE_NOTE = l3("法定古蹟與評級建築有重疊（同一建物可兩者兼有），不可相加", "Declared monuments and graded buildings overlap; do not add them", "法定古蹟と評価建築は重複するため合算しない");
const GRADE_ROWS: Readonly<Record<string, L3>> = { "Grade 1": l3("一級歷史建築", "Grade 1", "1 級歴史建築"), "Grade 2": l3("二級歷史建築", "Grade 2", "2 級歴史建築"), "Grade 3": l3("三級歷史建築", "Grade 3", "3 級歴史建築"), 法定古蹟: l3("法定古蹟", "Declared monument", "法定古蹟") };
const AGE_ROWS: readonly CatRow[] = [
  ["res", ["住宅/綜合用途"], AMBER, "住宅／綜合用途", "Residential or mixed", "住宅・複合"],
  ["com", ["寫字樓/商業"], BLUE, "寫字樓／商業", "Office or commercial", "オフィス・商業"],
  ["ind", ["工業"], VIOLET, "工業", "Industrial", "工業"],
  ["oth", ["其他"], GREY, "其他", "Other", "その他"],
];
const LAND_ROWS: readonly CatRow[] = [
  ["tender", ["招標"], BLUE, "招標", "Tender", "入札"],
  ["auction", ["拍賣"], AMBER, "拍賣", "Auction", "競売"],
  ["exchange", ["甲類/乙類換地權益書"], VIOLET, "換地權益書", "Exchange entitlements", "換地権利書"],
];
const AED_ROWS: readonly CatRow[] = [
  ["anyone", ["Anyone"], GREEN, "任何人可用", "Open to anyone", "誰でも使用可"],
  ["trained", ["Trained Personnel Only"], AMBER, "限受訓人員", "Trained personnel only", "有資格者のみ"],
  ["staff", ["Staff only"], VIOLET, "限內部職員", "Staff only", "職員のみ"],
];
const SCHOOL_ROWS: readonly CatRow[] = [
  ["primary", ["小學"], BLUE, "小學", "Primary", "小学校"],
  ["secondary", ["中學"], AMBER, "中學", "Secondary", "中学校（中等）"],
  ["post", ["專上"], MAGENTA, "專上院校", "Post-secondary", "高等教育"],
];
const PREMISES_ROWS: readonly CatRow[] = [["kg", ["幼稚園"], TEAL, "幼稚園", "Kindergarten", "幼稚園"], ...SCHOOL_ROWS];
const SOCIAL_ROWS: readonly CatRow[] = [
  ["elder", ["長者鄰舍中心"], AMBER, "長者鄰舍中心", "Neighbourhood elderly centre", "高齢者地域センター"],
  ["family", ["綜合家庭服務中心"], TEAL, "綜合家庭服務中心", "Integrated family service centre", "家庭総合支援センター"],
  ["office", ["地區社會福利辦事處"], VIOLET, "地區社會福利辦事處", "District social welfare office", "地区社会福祉事務所"],
];
const CULTURE_ROWS: readonly CatRow[] = [
  ["library", ["圖書館"], BLUE, "圖書館", "Library", "図書館"],
  ["museum", ["博物館"], AMBER, "博物館", "Museum", "博物館"],
  ["venue", ["表演場地"], MAGENTA, "表演場地", "Performance venue", "公演施設"],
];
const SPORT_ROWS: readonly CatRow[] = [
  ["hall", ["體育館", "多用途室內體育館"], GREEN, "體育館", "Sports centre", "体育館"],
  ["pool", ["游泳池"], CYAN, "游泳池", "Swimming pool", "プール"],
  ["ground", ["運動場"], AMBER, "運動場", "Sports ground", "運動場"],
];
const FEHD_ROWS: readonly CatRow[] = [
  ["toilet", ["公廁", "暢通易達洗手間", "通用洗手間", "公共浴室"], TEAL, "公廁、洗手間、浴室", "Toilets and bathhouses", "公衆トイレ・浴場"],
  ["refuse", ["公眾垃圾收集站"], AMBER, "公眾垃圾收集站", "Refuse collection point", "ごみ集積所"],
  ["market", ["街市/熟食市場", "小販市場"], ORANGE, "街市、熟食市場、小販市場", "Markets", "市場"],
  ["funeral", ["墳場及火葬場辦事處", "公眾墳場", "靈灰安置所", "紀念花園", "火葬場", "骨灰暫存設施"], VIOLET, "墳場、火葬、骨灰設施", "Cemetery and cremation services", "墓地・火葬関連"],
  ["office", ["分區聯合辦公室", "分區環境衞生辦事處", "牌照簽發辦事處"], BLUE, "辦事處", "Offices", "事務所"],
];
const TRAFFIC_ROWS: readonly CatRow[] = [
  ["detector", ["交通探測器"], GREY, "交通探測器", "Traffic detector", "交通検知器"],
  ["taxi", ["的士站"], AMBER, "的士站", "Taxi stand", "タクシー乗り場"],
  ["redlight", ["衝紅燈攝影機路口"], ORANGE, "衝紅燈攝影機路口", "Red-light camera junction", "信号無視取締りカメラ交差点"],
  ["speed", ["偵速攝影機箱"], MAGENTA, "偵速攝影機箱", "Speed camera housing", "速度取締りカメラ箱"],
];
const SHELTER_ROWS: readonly CatRow[] = [
  ["heat", ["臨時避暑中心"], ORANGE, "臨時避暑中心", "Heat shelter", "避暑施設"],
  ["cold", ["臨時避寒中心"], CYAN, "臨時避寒中心", "Cold shelter", "避寒施設"],
];
const RED_TIDE_ROWS: readonly CatRow[] = [
  ["dino", ["甲藻"], ORANGE, "甲藻", "Dinoflagellates", "渦鞭毛藻"],
  ["diatom", ["硅藻"], CYAN, "硅藻", "Diatoms", "珪藻"],
  ["other", ["其他藻類"], VIOLET, "其他藻類", "Other algae", "その他の藻類"],
];
const LANDSLIDE_ROWS: readonly CatRow[] = [
  ["cut", ["Soil Cut", "Soil cut", "Rock Cut", "Rock cut", "Soil/Rock Cut", "Soil/rock cut", "Soil/Rock cut"], ORANGE, "削土、削石坡", "Cut slope", "切土・切岩斜面"],
  ["natural", ["Natural Hillside", "Natural hillside"], GREEN, "天然山坡", "Natural hillside", "自然斜面"],
  ["fill", ["Fill Slope", "Fill slope"], AMBER, "填土坡", "Fill slope", "盛土斜面"],
  ["wall", ["Retaining Wall", "Retaining wall", "Retaining Wall (Masonry)", "Retaining Wall (Brick)", "Retaining Wall (Concrete)"], VIOLET, "擋土牆", "Retaining wall", "擁壁"],
  ["mixed", ["Disturbed Terrain", "Disturbed terrain", "Others", "Soil Cut, Retaining Wall", "Natural Hillside, Soil Cut", "Soil Cut, Natural Hillside", "Retaining Wall (Masonry), Soil Cut", "Fill, Retaining Wall (Masonry)", "Fill Slope, Natural Hillside", "Natural Hillside, Retaining Wall", "Fill Slope, Soil Cut", "Fill Slope, Natural Hillside, Soil Cut", "Soil Cut, Fill Slope"], GREY, "擾動地形、複合或其他", "Disturbed terrain, mixed or other", "改変地形・複合・その他"],
];
const TYPHOON_ROWS: readonly CatRow[] = [
  ["super", ["TD/TS/STS/T/ST/SuperT"], MAGENTA, "最強達超強颱風", "Peaked as super typhoon", "最盛期がスーパー台風"],
  ["severe", ["TD/TS/STS/T/ST"], ORANGE, "最強達強颱風", "Peaked as severe typhoon", "最盛期が強い台風"],
  ["typhoon", ["TD/TS/STS/T"], AMBER, "最強達颱風", "Peaked as typhoon", "最盛期が台風"],
  ["storm", ["TD/TS/STS", "TD/TS"], CYAN, "最強達熱帶風暴級", "Peaked as tropical storm", "最盛期が熱帯暴風雨級"],
  ["depression", ["TD", "TD/TS/LOW"], GREY, "熱帶低氣壓等", "Tropical depression or weaker", "熱帯低気圧など"],
];
const SEWAGE_ROWS: readonly CatRow[] = [
  ["stw", ["STW"], TEAL, "污水處理廠（推定）", "Sewage treatment works (assumed)", "下水処理場（推定）"],
  ["stp", ["STP"], GREEN, "小型污水處理廠（推定）", "Small sewage treatment plant (assumed)", "小規模下水処理施設（推定）"],
  ["ptw", ["PTW"], AMBER, "初級處理廠（推定）", "Preliminary treatment works (assumed)", "一次処理場（推定）"],
  ["sps", ["SPS"], BLUE, "污水泵房（推定）", "Sewage pumping station (assumed)", "汚水ポンプ場（推定）"],
];

const DTT_ROWS: readonly CatRow[] = [
  ["y", ["Y"], GREEN, "天台可接收", "Receivable on the rooftop", "屋上で受信可"],
  ["m", ["M"], AMBER, "僅勉強可接收", "Marginal reception", "受信はかろうじて可能"],
  ["x", ["X"], ORANGE, "不在預期覆蓋範圍", "Outside expected coverage", "想定受信範囲外"],
];
const PARKING_ROWS: readonly CatRow[] = [
  ["general", ["A", "a"], GREY, "咪錶車位：一般車輛", "Metered space: general vehicles", "メーター区画：一般車両"],
  ["coach", ["C"], VIOLET, "咪錶車位：旅遊巴", "Metered space: coaches", "メーター区画：観光バス"],
  ["goods", ["G"], AMBER, "咪錶車位：貨車", "Metered space: goods vehicles", "メーター区画：貨物車"],
];
const GEO_NOTE = l3("資訊卡的地質說明取自土力工程處代碼表（原文英文），中文只加大類提示", "Unit descriptions come from the Geotechnical Engineering Office code list", "地質の説明は土力工程処のコード表（英語）による");
/** 代碼 → 說明；查不到的代碼照原樣顯示並標明。 */
const GEO_UNIT: PhField = {
  prop: "kind", label: l3("地質", "Geological unit", "地質"),
  format: (v, locale) => {
    const hit = HK_GEOLOGY_CODES[v];
    if (!hit) return locale === "en" ? `Code ${v}` : locale === "ja" ? `コード ${v}` : `代碼 ${v}`;
    const [zh, ja, en] = hit;
    return locale === "en" ? `${en} (${v})` : locale === "ja" ? `${ja}：${en}（${v}）` : `${zh}：${en}（${v}）`;
  },
};
const slopeKind: Readonly<Record<string, L3>> = {
  "1": l3("類別 1（失效時人命後果最嚴重）", "Category 1 (most serious consequence to life if it fails)", "区分 1（崩壊時の人命への影響が最も大きい）"),
  "2": l3("類別 2", "Category 2", "区分 2"),
  "3": l3("類別 3（人命後果最輕）", "Category 3 (least serious consequence to life)", "区分 3（人命への影響が最も小さい）"),
};
const PLANT_STATUS: Readonly<Record<string, L3>> = {
  verified_by_osm: l3("已用 OSM 同名電廠核對位置", "Position checked against the OSM plant", "OSM の同名発電所で位置を確認"),
  inferred_from_osm: l3("原座標偏差大，改用 OSM 位置", "Moved to the OSM position (original was far off)", "元座標のずれが大きく OSM の位置を採用"),
};
const FUEL_ROWS: readonly CatRow[] = [
  ["gas", ["Gas"], CYAN, "天然氣", "Gas", "天然ガス"],
  ["coal", ["Coal"], GREY, "煤", "Coal", "石炭"],
  ["oil", ["Oil"], ORANGE, "燃油", "Oil", "石油"],
];
const PLANT_SIZE = { prop: "capacity_mw", title: l3("裝置容量（MW）", "Capacity (MW)", "設備容量（MW）"), bands: [{ min: 0, radius: 6, label: "<500" }, { min: 500, radius: 9, label: "500–2,000" }, { min: 2000, radius: 13, label: "≥2,000" }] } as const;

const KM = "km";
const M_UNIT = l3("公尺", "m", "m");
const PERSON = l3("人", "people", "人");
const HKD = l3("港元", "HKD", "香港ドル");

const PEOPLE_FIELDS: readonly PhField[] = [
  NAME_EN, NUM("population", "人口（2021）", "Population (2021)", "人口（2021）"), NUM("households", "住戶數", "Households", "世帯数"),
  NUM("median_age", "年齡中位數", "Median age", "年齢の中央値", { digits: 1 }),
  POS("median_household_income", "住戶每月收入中位數", "Median monthly household income", "世帯月収の中央値", HKD),
  NUM("working_population", "工作人口", "Working population", "就業人口"),
  POS("median_employment_earnings", "每月就業收入中位數", "Median monthly employment earnings", "月間就業収入の中央値", HKD),
  CODE("stpug", "小型規劃單位組別", "Small planning unit group", "小規模計画単位群"), DISTRICT,
];

// ═════════════════════════ 圖層 ═════════════════════════

export const HK_DATA_SPECS: readonly HkLayerSpec[] = [
  // ───────── 底圖 ─────────
  one("hkAdminBoundaries", 18, l3("18 區界線", "District boundaries", "18 区の境界"), "hk-admin-boundaries-fill", "district", "outline", "#cbd5e1",
    { title: ["dc_name"], fields: [NUM("population_2021", "人口（2021）", "Population (2021)", "人口（2021）"), DISTRICT], notes: [l3("分母是 18 區（2021 普查版區議會分區）；地方選區、規劃單位、地段都不是分母", "The denominator is the 18 districts (2021 census); constituencies, planning units and lots are not", "分母は 18 区（2021 年国勢調査版）。選挙区・計画単位・地番は分母ではない")] }),
  kinds("hkBuildings", 341_716, l3("建物輪廓", "Buildings", "建物の外形"), "hk-buildings-fill", "building", "area", BUILDING_ROWS, {
    minzoom: 12, srcMinzoom: 9, extra: { fillOpacity: 0.45 },
    fields: [KIND(BUILDING_ROWS), NAME_EN, POS("storeys", "樓層數", "Storeys", "階数"), POS("basement_storeys", "地庫層數", "Basement storeys", "地下階数"), POS("top_height_m", "頂部高程", "Top elevation", "頂部の標高", M_UNIT), POS("base_height_m", "基底高程", "Base elevation", "基部の標高", M_UNIT), ...PLACE],
    notes: [ZOOM_NOTE("street"), l3("低縮放級的圖磚已抽稀，不可用畫面數量統計；樓層多數未填", "Low-zoom tiles are thinned, so do not count from the map; storeys are mostly blank", "低ズームのタイルは間引き済みで画面から数えない。階数は大半が未記入")],
  }),
  one("hkLots", 375_261, l3("地段", "Land lots", "地番区画"), "hk-lots-fill", "lot", "outline", "#c4b5fd",
    { minzoom: 13, srcMinzoom: 9, title: ["lot_id"], fields: [CODE("lot_id", "地段編號", "Lot ID", "地番"), ...PLACE], notes: [ZOOM_NOTE("block"), l3("只有地段編號，沒有地目、面積或權屬；政府土地不一定有地段面", "Lot numbers only: no land use, area or ownership. Government land may have no lot polygon", "地番のみで地目・面積・権利情報はない。政府用地は区画がない場合がある")] }),
  kinds("hkGazetteer", 2_706, l3("地名", "Place names", "地名"), "hk-gazetteer-circle", "point", "point", GAZ_ROWS,
    { other: OTHER, fields: [MAPPED("kind", "類型", "Type", "種別", kindMap(GAZ_ROWS)), NAME_EN, TXT("other_names", "別名", "Other names", "別名"), ...PLACE] }),
  multi("hkVillages", 1_215, l3("鄉村範圍", "Village boundaries", "村落の範囲"), [
    ["hk-villages-environ-fill", "village_environ", "area", AMBER, "認可鄉村範圍", "Village environs", "認定村落の範囲"],
    ["hk-villages-rural-fill", "rural_village", "area", TEAL, "鄉郊代表選舉村界", "Rural election village", "郷村代表選挙の村界"],
  ], { fields: [NAME_EN, TXT("rural_committee", "鄉事委員會", "Rural committee", "郷事委員会"), ...PLACE], notes: [NO_ADD("兩者定義不同（地政總署認可鄉村範圍、鄉郊代表選舉村界），不可相加", "Two different definitions (Lands Department village environs, rural election villages); do not add", "地政総署の村落範囲と郷村代表選挙の村界は定義が異なり合算しない")] }),
  one("hkOzpPlanningAreas", 151, l3("法定圖則計劃區範圍", "Statutory plan areas", "法定図則の計画区域"), "hk-ozp-planning-areas-fill", "area", "outline", "#f472b6",
    { title: ["name", "plan_no"], fields: [CODE("plan_no", "圖則編號", "Plan number", "図則番号"), TXT("published", "刊憲日期", "Published", "公示日"), ...PLACE], notes: [l3("是規劃圖則的計劃區範圍，不是用途分區；看不出住宅／商業等土地用途", "Boundaries of statutory plans, not land-use zoning; they do not show residential or commercial use", "計画図則の対象区域で用途地域ではない。住宅・商業などの用途は分からない")] }),
  one("hkDcConstituencies", 44, l3("區議會地方選區", "District Council constituencies", "区議会の地方選挙区"), "hk-dc-constituencies-fill", "constituency", "outline", VIOLET,
    { fields: [NAME_EN, TXT("code", "選區編號", "Constituency code", "選挙区番号", { kind: "code" }), ...PLACE], notes: [l3("2023 改制版 44 個地方選區，不是 18 區分母", "44 constituencies (2023 reform); not the 18-district denominator", "2023 年改制の 44 選挙区。18 区の分母ではない")] }),
  multi("hkHarbourLimit", 4, l3("海事處港界線", "Harbour limits", "港湾区域の境界線"), [["hk-harbour-limit-line", "line", "line", CYAN, "港界線", "Harbour limit", "港界線", { dashed: true }]],
    { title: ["object_name"], fields: [TXT("info", "說明（原文）", "Description (as published)", "説明（原文）"), DISTRICT], notes: [l3("只記香港管轄水域的港界線，不代表任何主張線", "Harbour limits within Hong Kong waters only; not a claim line", "香港の管轄水域内の港界線のみで、主張線ではない")] }),
  multi("hkContours", 2_398, l3("等高線", "Contour lines", "等高線"), [
    ["hk-contours-line", "contour", "line", "#a8957a", "等高線（每 50 公尺）", "Contour (every 50 m)", "等高線（50 m 間隔）", { minzoom: 9 }],
  ], { srcMinzoom: 8, srcMaxzoom: 13, title: ["elev"], fields: [NUM("elev", "高程（公尺，HKPD）", "Elevation (m, HKPD)", "標高（m、HKPD）")], opacity: 0.7, notes: [l3("高程基準為香港主水平基準（HKPD）", "Heights are above Hong Kong Principal Datum (HKPD)", "標高は香港主水準基面（HKPD）基準")] }),
  one("hkPublicOpenSpace", 336, l3("私人發展公眾空間", "Public open space in private developments", "民間開発内の公開空地"), "hk-public-open-space-circle", "point", "point", GREEN,
    { title: ["address"], fields: [ADDRESS_EN, TXT("area", "面積（原文）", "Area (as published)", "面積（原文）"), TXT("level", "樓層（原文）", "Level (as published)", "階（原文）"), TXT("opening_hours", "開放時間", "Opening hours", "開放時間"), ...PLACE], notes: [l3("只涵蓋私人物業內撥出供公眾使用的地方；沒有點的區不代表沒有公眾空間", "Only public space provided within private developments; no dot does not mean no public space", "民間物件内の公開空地のみ。点がない区に公共空間がないわけではない")] }),

  // ───────── 人口社經、房地產、經濟 ─────────
  D("hkPopulation", 229, l3("人口（2021 普查）", "Population (2021 census)", "人口（2021 年国勢調査）"), { title: ["dc_name", "name"], fields: PEOPLE_FIELDS, opacity: 0.7, notes: [
    l3("拉遠是 18 區、放大後是 211 組小型規劃單位組別；兩者是同一普查的兩種彙總，不可相加", "Zoomed out: 18 districts; zoomed in: 211 small planning unit groups. Same census, do not add", "縮小時は 18 区、拡大すると 211 の小規模計画単位群。同じ調査の別集計で合算しない"), l3("各人口欄位的意思是依欄名與數值大小推定", "Field meanings are inferred from column names and value ranges", "各項目の意味は列名と数値の大きさからの推定"), COVER_NOTE] }, {
    color: SEQ5[2],
    parts: [
      { id: "hk-population-district-fill", sourceLayer: "district", geom: "fill", minzoom: 4, maxzoom: 11.5, cat: bandGetter("population", [150_000, 250_000, 350_000, 450_000], "d"), fillOpacity: 0.55 },
      { id: "hk-population-stpug-fill", sourceLayer: "stpug", geom: "fill", minzoom: 11.5, cat: bandGetter("population", [15_000, 30_000, 45_000, 60_000], "s"), fillOpacity: 0.55 },
      { id: "hk-population-district-line", sourceLayer: "district", geom: "line", minzoom: 4, maxzoom: 11.5, cat: constGetter("outline") },
      { id: "hk-population-stpug-line", sourceLayer: "stpug", geom: "line", minzoom: 11.5, cat: constGetter("outline") },
    ],
    cats: [
      ...bandCats("d", [rng("18 區：15 萬以下", "District: under 150k", "区：15 万未満"), rng("18 區：15–25 萬", "District: 150–250k", "区：15–25 万"), rng("18 區：25–35 萬", "District: 250–350k", "区：25–35 万"), rng("18 區：35–45 萬", "District: 350–450k", "区：35–45 万"), rng("18 區：45 萬以上", "District: 450k+", "区：45 万以上")], ["hk-population-district-fill"]),
      ...bandCats("s", [rng("小區：1.5 萬以下", "Unit group: under 15k", "小区：1.5 万未満"), rng("小區：1.5–3 萬", "Unit group: 15–30k", "小区：1.5–3 万"), rng("小區：3–4.5 萬", "Unit group: 30–45k", "小区：3–4.5 万"), rng("小區：4.5–6 萬", "Unit group: 45–60k", "小区：4.5–6 万"), rng("小區：6 萬以上", "Unit group: 60k+", "小区：6 万以上")], ["hk-population-stpug-fill"]),
    ],
  }),
  D("hkEstablishments", 18, l3("機構單位數（按 18 區）", "Establishments by district", "事業所数（18 区別）"), { opacity: 0.7, fields: [
    NAME_EN, NUM("year", "年份", "Year", "年", { kind: "year" }), NUM("establishments", "機構單位數", "Establishments", "事業所数"), NUM("manufacturing", "其中製造業", "of which manufacturing", "うち製造業"), POS("sections_suppressed", "被遮蔽的行業大類數", "Suppressed industry sections", "秘匿された産業大分類数")],
    notes: [l3("各行業大類加總，不含建築地盤；來源遮蔽過小的值，總數是下限", "Sum of industry sections, excluding construction sites; small values are suppressed, so totals are lower bounds", "産業大分類の合計（建設現場を除く）。小さい値は秘匿され、合計は下限値"), COVER_NOTE] }, {
    color: SEQ5[2],
    parts: partsOf("hk-establishments-fill", "district", "area", bandGetter("establishments", [10_000, 15_000, 25_000, 35_000], "e"), { fillOpacity: 0.55, minzoom: 4 }),
    cats: bandCats("e", [rng("1 萬以下", "under 10k", "1 万未満"), rng("1–1.5 萬", "10–15k", "1–1.5 万"), rng("1.5–2.5 萬", "15–25k", "1.5–2.5 万"), rng("2.5–3.5 萬", "25–35k", "2.5–3.5 万"), rng("3.5 萬以上", "35k+", "3.5 万以上")]),
  }),
  kinds("hkBuildingAge", 51_354, l3("樓宇落成年份", "Building completion records", "建物の竣工記録"), "hk-building-age-circle", "point", "point", AGE_ROWS, {
    heat: true, title: ["address", "address_en"],
    fields: [KIND(AGE_ROWS), YEAR("op_year", "入伙紙年份", "Occupation permit year", "使用許可の年"), TXT("op_date", "入伙紙日期", "Permit date", "使用許可日"), TXT("op_no", "入伙紙編號", "Permit number", "使用許可番号", { kind: "code" }), ADDRESS_EN, ...PLACE],
    notes: [l3("年份＝入伙紙簽發年份；座標是樓宇點，不是地段", "Year = occupation permit year; points are buildings, not lots", "年は使用許可の発行年。点は建物で地番ではない")],
  }),
  one("hkHosTransactions2024", 176, l3("居屋 2024 出售成交", "HOS 2024 sales", "居屋 2024 分譲の成約"), "hk-hos-transactions-2024-circle", "court", "point", MAGENTA, {
    fields: [NAME_EN, NUM("transactions", "成交宗數", "Sales", "成約件数"), POS("price_median_hkd", "成交價中位數", "Median price", "価格の中央値", HKD), POS("price_min_hkd", "最低成交價", "Lowest price", "最低価格", HKD), POS("price_max_hkd", "最高成交價", "Highest price", "最高価格", HKD), POS("price_per_sqm_median_hkd", "實用面積每平方公尺中位價", "Median price per m² (saleable)", "専有面積 1 m² 当たり中央値", HKD), ...PLACE],
    notes: [l3("只含房委會居屋出售計劃，不是全港樓市", "Only Housing Authority Home Ownership Scheme sales, not the whole property market", "房屋委員会の分譲制度のみで、香港全体の不動産市場ではない"), l3("多數點只有 1–2 筆成交，中位數代表性低，請看資訊卡的成交宗數", "Most points have only 1–2 sales, so medians are weakly representative; check the number of sales", "多くの点は成約 1〜2 件で中央値の代表性は低い。件数を確認"), l3("同一屋苑可能分成多個點（按座）", "One estate may appear as several points (by block)", "同じ団地が複数の点（棟別）になる場合がある")],
  }),
  multi("hkHousingProgramme", 170, l3("公營房屋建設計劃", "Public housing programme", "公営住宅の建設計画"), [
    ["hk-housing-programme-ha-circle", "ha_project", "point", BLUE, "房委會建設計劃", "Housing Authority project", "房屋委員会の計画"],
    ["hk-housing-programme-hs-circle", "hs_project", "point", AMBER, "房協建設計劃", "Housing Society project", "房屋協会の計画"],
    ["hk-housing-programme-site-circle", "future_site", "point", VIOLET, "第 6 至 10 年用地", "Sites for years 6–10", "6〜10 年目の用地"],
  ], { fields: [NAME_EN, V_HOUSING_TYPE, POS("flats", "預計單位數", "Planned flats", "計画戸数"), TXT("completion_year", "預計落成年度", "Expected completion", "完成予定年度"), V_STAGE, V_STATUS, ...PLACE], notes: [l3("屬規劃與推算，不是已落成單位", "Plans and projections, not completed flats", "計画・推計であり完成済みの住戸ではない")] }),
  kinds("hkLandSales", 1_014, l3("賣地紀錄", "Government land sales", "公有地の売却記録"), "hk-land-sales-circle", "point", "point", LAND_ROWS, {
    fields: [KIND(LAND_ROWS), TXT("fiscal_year", "財政年度", "Fiscal year", "会計年度"), TXT("sale_date", "成交日期（原文）", "Sale date (as published)", "成約日（原文）"), TXT("land_use", "土地用途（原文）", "Land use (as published)", "土地用途（原文）"), TXT("area_sqm", "面積（平方公尺）", "Area (m²)", "面積（m²）"), TXT("premium_hkd_million", "地價（百萬港元）", "Premium (HK$ million)", "地価（百万香港ドル）"), TXT("winner", "得標者", "Successful bidder", "落札者"), TXT("tender_bids", "投標份數", "Tenders received", "入札数"), ...NAMED],
    notes: [l3("多地段合併出售時，地價是整包金額", "When several lots are sold together the premium is for the whole package", "複数区画の一括売却では地価は全体の額")],
  }),
  one("hkPresaleConsents", 794, l3("預售樓花同意書", "Pre-sale consents", "分譲前売りの同意"), "hk-presale-consents-circle", "point", "point", ORANGE, {
    fields: [TXT("development", "發展項目", "Development", "開発名"), YEAR("issue_year", "批出年份", "Issue year", "発行年"), POS("issue_month", "批出月份", "Issue month", "発行月"), POS("residential_units", "住宅單位數", "Residential units", "住戸数"), TXT("estimated_completion", "預計落成（原文）", "Estimated completion", "完成予定（原文）"), TXT("vendor", "賣方", "Vendor", "売主"), TXT("holding_company", "控股公司", "Holding company", "持株会社"), ADDRESS, ...PLACE],
  }),
  multi("hkPublicHousing", 491, l3("公屋與居屋屋苑", "Public rental and HOS estates", "公営住宅・分譲公営住宅"), [
    ["hk-public-housing-rental-circle", "rental_estate", "point", ORANGE, "公共屋邨", "Public rental estate", "公営賃貸団地"],
    ["hk-public-housing-hos-circle", "hos_court", "point", CYAN, "居屋屋苑", "Home Ownership Scheme court", "分譲公営住宅"],
  ], { fields: [NAME_EN, YEAR("intake_year", "入伙年份", "Intake year", "入居開始年"), YEAR("completion_year", "落成年份", "Completion year", "完成年"), POS("blocks", "座數", "Blocks", "棟数"), TXT("rental_flats", "出租單位數（原文）", "Rental flats (as published)", "賃貸戸数（原文）"), ...PLACE] }),
  D("hkRvdValuation", 18, l3("差餉估價（按地區）", "Rateable values by district", "課税評価額（地区別）"), { opacity: 0.7, fields: [
    NAME_EN, NUM("all_properties_number", "物業數目", "Properties", "物件数"), NUM("all_properties_rv_hkd_thousand", "應課差餉租值合計（千港元／年）", "Total rateable value (HK$'000/yr)", "課税評価額の合計（千HKD/年）"),
    NUM("domestic_class_a_b_number", "住宅 A、B 類單位數", "Domestic class A–B units", "住宅 A・B 類の戸数"), NUM("domestic_class_c_number", "住宅 C 類單位數", "Domestic class C units", "住宅 C 類の戸数"), NUM("domestic_class_d_e_number", "住宅 D、E 類單位數", "Domestic class D–E units", "住宅 D・E 類の戸数"), TXT("data_updated", "資料月份", "Data month", "データの年月")],
    notes: [l3("差餉物業估價署按 18 個地區彙總", "Rating and Valuation Department totals for the 18 districts", "差餉物業估価署の 18 地区集計"), l3("應課差餉租值是估計年租，不是市值", "Rateable value is an estimated annual rent, not market value", "課税評価額は推定年間賃料で市場価格ではない")] }, {
    color: SEQ5[2],
    parts: partsOf("hk-rvd-valuation-fill", "area", "area", bandGetter("all_properties_rv_hkd_thousand", [20_000_000, 35_000_000, 50_000_000, 70_000_000], "r"), { fillOpacity: 0.55, minzoom: 4 }),
    cats: bandCats("r", [rng("200 億以下", "under HK$20bn", "200 億未満"), rng("200–350 億", "HK$20–35bn", "200–350 億"), rng("350–500 億", "HK$35–50bn", "350–500 億"), rng("500–700 億", "HK$50–70bn", "500–700 億"), rng("700 億以上", "HK$70bn+", "700 億以上")]),
    legendTitleNote: l3("港元／年", "HK$ per year", "HKD/年"),
  }),
  one("hkIndustrialLand", 66, l3("工業用地分區", "Industrial land zones", "工業用地の区分"), "hk-industrial-land-fill", "area", "area", VIOLET,
    { title: ["name_en", "area_code"], fields: [CODE("area_code", "分區編號", "Zone", "区分"), ...PLACE], notes: [l3("研究用分區，作園區代理；不是工業邨或科學園邊界", "Study zones used as a proxy; not industrial estate or science park boundaries", "調査用の区分を代用。工業団地やサイエンスパークの境界ではない")] }),

  // ───────── 交通 ─────────
  D("hkRoads", 48_254, l3("道路與路網", "Roads and networks", "道路網"), { title: ["name", "name_en"], fields: [NAME_EN, MAPPED("kind", "類型", "Type", "種別", { ...kindMap(ROAD_ROWS),
    subway: l3("地下鐵路", "Subway", "地下鉄"), rail: l3("鐵路", "Railway", "鉄道"), light_rail: l3("輕鐵", "Light rail", "軽鉄"), tram: l3("電車", "Tramway", "路面電車"), funicular: l3("纜索鐵路", "Funicular", "ケーブルカー"),
    單車徑: l3("單車徑", "Cycle track", "自転車道") }), TXT("speed_limit", "車速限制", "Speed limit", "制限速度"), ...PLACE], notes: [
    l3("道路中心線、單車徑、車速限制是同一路網的不同屬性，不可加總長度", "Centrelines, cycle tracks and speed limits describe the same network; do not add lengths", "中心線・自転車道・速度規制は同じ道路網の属性で延長を合算しない"),
    l3("鐵路線形官方沒有，取 OpenStreetMap；預設不顯示車速限制", "No official rail alignment; OpenStreetMap used. Speed limits are off by default", "鉄道線形は公式がなく OpenStreetMap を使用。速度規制は初期状態で非表示")] }, {
    color: AMBER,
    parts: [
      { id: "hk-roads-centreline-line", sourceLayer: "road_centreline", geom: "line", minzoom: 9, cat: raw("kind"), lineWidth: { Highway: [1.6, 3], "Main Road": [1.2, 2.4], "Secondary Road": [0.4, 1.4], Track: [0.3, 1], Tunnel: [1, 2], "Restricted Road": [0.4, 1.2] } },
      { id: "hk-roads-cycle-line", sourceLayer: "cycle_track", geom: "line", minzoom: 10, cat: constGetter("cycle") },
      { id: "hk-roads-speed-line", sourceLayer: "speed_limit", geom: "line", minzoom: 10, cat: constGetter("speed") },
      { id: "hk-roads-rail-line", sourceLayer: "rail_osm", geom: "line", minzoom: 8, cat: constGetter("rail") },
    ],
    cats: [
      ...rowCats(ROAD_ROWS).map((c) => ({ ...c, parts: ["hk-roads-centreline-line"] })),
      { id: "cycle", values: ["cycle"], color: CYAN, label: l3("單車徑", "Cycle track", "自転車道"), parts: ["hk-roads-cycle-line"] },
      { id: "rail", values: ["rail"], color: "#f472b6", label: l3("鐵路、電車（OSM）", "Rail and tram (OSM)", "鉄道・路面電車（OSM）"), parts: ["hk-roads-rail-line"] },
      { id: "speed", values: ["speed"], color: BLUE, label: l3("有車速限制紀錄的路段", "Sections with a posted speed limit", "速度規制の記録がある区間"), parts: ["hk-roads-speed-line"] },
    ],
  }),
  multi("hkTransitStops", 9_661, l3("公共交通站點", "Transit stops", "公共交通の停留所"), [
    ["hk-transit-stops-bus-circle", "bus_stop", "point", BLUE, "巴士站", "Bus stop", "バス停", { minzoom: 11 }],
    ["hk-transit-stops-gmb-circle", "gmb_stop", "point", GREEN, "專線小巴站", "Green minibus stop", "ミニバス停", { minzoom: 11 }],
    ["hk-transit-stops-pier-circle", "public_pier", "point", CYAN, "公眾碼頭", "Public pier", "公共桟橋"],
    ["hk-transit-stops-rail-circle", "rail_station_osm", "osm", MAGENTA, "重鐵車站（港鐵）", "MTR heavy rail station", "MTR 重鉄の駅", { filter: railKinds("subway", "train") }],
    ["hk-transit-stops-lightrail-circle", "rail_station_osm", "osm", AMBER, "輕鐵車站", "Light Rail stop", "軽鉄の停留所", { filter: railKinds("light_rail") }],
    ["hk-transit-stops-otherrail-circle", "rail_station_osm", "osm", VIOLET, "其他軌道車站", "Other rail station", "その他の軌道駅", { filter: railKinds("rail", "funicular", "people_mover", "platform_other") }],
  ], { fields: [MAPPED("kind", "類型", "Type", "種別", RAIL_AND_STOP_KINDS), NAME_EN, TXT("stop_id", "站編號", "Stop ID", "停留所番号", { kind: "code" }), TXT("structure", "碼頭編號", "Pier number", "桟橋番号", { kind: "code" }), ...PLACE], notes: [l3("巴士與小巴站放大後才顯示", "Bus and minibus stops appear when zoomed in", "バス停・ミニバス停は拡大すると表示"), l3("港鐵、輕鐵與其他軌道車站（OSM）：官方沒有車站座標檔，站名採港鐵官方寫法，不與官方數字加總", "MTR, Light Rail and other rail stations come from OSM (no official coordinate file); names follow MTR spelling; do not add to official counts", "MTR・軽鉄などの駅は OSM 由来（公式の座標データなし）。駅名は MTR の表記。公式の数と合算しない"), l3("其他軌道＝高鐵西九龍站、山頂纜車、機場客運列車、樂園列車等", "Other rail: high speed rail West Kowloon, Peak Tram, airport people mover, park trains and similar", "その他は高速鉄道の西九龍駅、ピークトラム、空港の旅客輸送列車、パーク内の列車など")] }),
  multi("hkTramFerry", 1_359, l3("電車、渡輪與山頂纜車", "Trams, ferries and Peak Tram", "路面電車・フェリー・ピークトラム"), [
    ["hk-tram-ferry-tram-circle", "tram_stop", "point", GREEN, "電車站", "Tram stop", "路面電車の停留所"],
    ["hk-tram-ferry-pier-circle", "ferry_pier", "point", CYAN, "渡輪碼頭", "Ferry pier", "フェリー桟橋"],
    ["hk-tram-ferry-peak-circle", "peak_tram_station", "point", ORANGE, "山頂纜車站", "Peak Tram station", "ピークトラム駅"],
    ["hk-tram-ferry-gmb-line", "gmb_route", "line", VIOLET, "專線小巴路線", "Green minibus route", "ミニバス路線", { minzoom: 10 }],
  ], { title: ["name", "route", "name_en"], fields: [MAPPED("kind", "類型", "Type", "種別", { 電車站: l3("電車站", "Tram stop", "路面電車の停留所"), 渡輪碼頭: l3("渡輪碼頭", "Ferry pier", "フェリー桟橋"), 山頂纜車站: l3("山頂纜車站", "Peak Tram station", "ピークトラム駅") }), NAME_EN, TXT("route", "路線", "Route", "系統"), TXT("from", "起點", "From", "起点"), TXT("to", "終點", "To", "終点"), ...PLACE], notes: [l3("小巴路線很密，預設關閉，可在類別開啟", "Minibus routes are dense and off by default", "ミニバス路線は密なため初期状態で非表示")] }),
  multi("hkPedestrianFacilities", 2_172, l3("行人設施", "Pedestrian facilities", "歩行者施設"), [
    ["hk-pedestrian-facilities-footbridge-fill", "footbridge", "area", BLUE, "行人天橋", "Footbridge", "歩道橋"],
    ["hk-pedestrian-facilities-subway-fill", "subway", "area", VIOLET, "行人隧道", "Pedestrian subway", "地下歩道"],
    ["hk-pedestrian-facilities-covered-fill", "covered_walkway", "area", TEAL, "有蓋行人通道", "Covered walkway", "屋根付き通路"],
    ["hk-pedestrian-facilities-street-fill", "pedestrian_street", "area", AMBER, "行人專用街道", "Pedestrian street", "歩行者天国"],
  ], { extra: { fillOpacity: 0.55, minzoom: 11 }, title: ["name", "structure_no"], fields: [CODE("structure_no", "結構編號", "Structure number", "構造物番号"), TXT("start_time", "行人專用開始", "Pedestrian hours from", "歩行者専用の開始"), TXT("end_time", "行人專用結束", "Pedestrian hours to", "歩行者専用の終了"), ...PLACE], notes: [l3("放大後才顯示；行人專用街沒有街名欄", "Shown when zoomed in; pedestrian streets carry no street name", "拡大すると表示。歩行者天国に街路名はない")] }),
  multi("hkRoadStructures", 3_902, l3("橋樑與隧道", "Bridges and tunnels", "橋梁とトンネル"), [
    ["hk-road-structures-bridge-fill", "bridge", "area", AMBER, "橋樑（官方結構面）", "Bridge (official footprint)", "橋梁（公式の構造面）", { fillOpacity: 0.55 }],
    ["hk-road-structures-tunnel-line", "tunnel_osm", "line", VIOLET, "隧道（OSM 補缺）", "Tunnel (OSM)", "トンネル（OSM）", { dashed: true }],
  ], { title: ["name", "structure_no", "name_en"], fields: [NAME_EN, CODE("structure_no", "結構編號", "Structure number", "構造物番号"), ...PLACE], notes: [l3("官方橋樑面只有結構編號、沒有名稱；隧道官方缺，以 OSM 補", "Official bridges have numbers but no names; tunnels come from OSM", "公式の橋は番号のみで名称なし。トンネルは OSM で補完")] }),
  multi("hkBorderControl", 29, l3("口岸與執法基地", "Control points and enforcement bases", "出入境管制站と拠点"), [
    ["hk-border-control-point-circle", "control_point", "point", ORANGE, "出入境管制站", "Control point", "出入境管制站", { small: false }],
    ["hk-border-control-icac-circle", "icac_office", "point", VIOLET, "廉政公署辦事處", "ICAC office", "汚職対策委員会", { small: false }],
    ["hk-border-control-marine-circle", "marine_police", "point", BLUE, "水警基地", "Marine police base", "水上警察基地", { small: false }],
  ], { notes: [l3("只有設施位置，不含客貨流量", "Locations only; no passenger or cargo volumes", "施設の位置のみで通行量は含まない")] }),
  kinds("hkAirports", 144, l3("機場與直升機坪", "Airports and helipads", "空港とヘリポート"), "hk-airports-circle", "point", "point", [
    ["airport", ["large_airport", "medium_airport"], ORANGE, "機場", "Airport", "空港"],
    ["heli", ["heliport"], CYAN, "直升機坪", "Helipad", "ヘリポート"],
  ], { title: ["name_en"], fields: [KIND([["airport", ["large_airport", "medium_airport"], ORANGE, "機場", "Airport", "空港"], ["heli", ["heliport"], CYAN, "直升機坪", "Helipad", "ヘリポート"]]), CODE("icao", "ICAO", "ICAO", "ICAO"), CODE("iata", "IATA", "IATA", "IATA"), ...PLACE], notes: [l3("社群整理資料（OurAirports，公有領域），非官方；多數直升機坪只有英文名", "Community data (OurAirports, public domain), not official; most helipads have English names only", "コミュニティ整備のデータ（OurAirports）で公式ではない。多くは英語名のみ")] }),
  one("hkCargoWorkingAreas", 6, l3("公眾貨物裝卸區", "Public cargo working areas", "公共荷役区"), "hk-cargo-working-areas-circle", "point", "point", AMBER,
    { extra: { small: false }, fields: [NAME_EN, ADDRESS, TXT("opening", "開放時間", "Opens", "開始", { kind: "code" }), TXT("closing", "關閉時間", "Closes", "終了", { kind: "code" }), ...PLACE], notes: [l3("貨櫃碼頭本體範圍官方沒有圖層", "No official layer for container terminal areas", "コンテナターミナル本体の公式レイヤーはない")] }),
  D("hkMeteredParking", 21_226, l3("停車場與咪錶車位", "Car parks and metered spaces", "駐車場とパーキングメーター"), {
    heat: true,
    fields: [NAME_EN, ADDRESS, POS("height", "高度限制", "Height limit", "高さ制限", M_UNIT), MAPPED("kind", "類型", "Type", "種別", { 停車場: l3("停車場", "Car park", "駐車場"), ...kindMap(PARKING_ROWS) }), CODE("operating_period", "收費時段", "Operating period", "課金時間帯"), ...PLACE],
    notes: [l3("一般車輛咪錶位不含中型及重型貨車、巴士、電單車與單車", "General metered spaces exclude medium and heavy goods vehicles, buses, motorcycles and bicycles", "一般車両の区画は中大型貨物車・バス・二輪車・自転車を除く"), l3("即時空置不在本層；停車場沒填高度限制的不顯示", "Live vacancy is not included; blank height limits are hidden", "空き状況は含まない。高さ制限の未記入は非表示")] }, {
    color: BLUE,
    parts: [...partsOf("hk-metered-parking-space-circle", "metered_space", "point", raw("kind")), ...partsOf("hk-metered-parking-carpark-circle", "carpark", "point", constGetter("carpark"), { small: false })],
    cats: [
      { id: "carpark", values: ["carpark"], color: BLUE, label: l3("停車場", "Car park", "駐車場"), parts: ["hk-metered-parking-carpark-circle"] },
      ...rowCats(PARKING_ROWS).map((c) => ({ ...c, parts: ["hk-metered-parking-space-circle"] })),
    ],
  }),
  kinds("hkTrafficFacilities", 1_719, l3("交通設施", "Traffic facilities", "交通設備"), "hk-traffic-facilities-circle", "point", "point", TRAFFIC_ROWS,
    { fields: [KIND(TRAFFIC_ROWS), NAME_EN, ...PLACE], notes: [l3("里程牌、電子收費門架官方沒有", "No official milestone or toll gantry layer", "里程標・料金ゲートの公式データはない")] }),
  kinds("hkJunctionBlacksites", 62, l3("交通黑點路口", "Accident black-spot junctions", "事故多発交差点"), "hk-junction-blacksites-circle", "point", "point", [
    ["a", ["A"], ORANGE, "代碼 A", "Code A", "コード A"], ["b", ["B"], AMBER, "代碼 B", "Code B", "コード B"], ["c", ["C"], VIOLET, "代碼 C", "Code C", "コード C"],
  ], { extra: { small: false }, fields: [CODE("kind", "類別", "Class", "区分"), ...PLACE], notes: [l3("黑點路口名單，作交通事故代理；沒有逐宗事故座標", "List of black-spot junctions as a proxy; no per-accident coordinates", "事故多発交差点の一覧で代用。事故ごとの座標はない")] }),

  // ───────── 能源 ─────────
  kinds("hkPowerPlants", 7, l3("發電廠", "Power plants", "発電所"), "hk-power-plants-circle", "point", "point", FUEL_ROWS, {
    prop: "fuel", extra: { small: false, lowZoomPoint: undefined, size: PLANT_SIZE },
    fields: [NAME_EN, MAPPED("fuel", "燃料", "Fuel", "燃料", kindMap(FUEL_ROWS)), POS("capacity_mw", "裝置容量", "Capacity", "設備容量", "MW"), MAPPED("location_status", "位置狀態", "Position status", "位置の確認状況", PLANT_STATUS), ...PLACE],
    notes: [l3("WRI 全球電廠資料庫 v1.3（2021 停更），容量可能過時", "WRI Global Power Plant Database v1.3 (frozen in 2021); capacity may be outdated", "WRI の発電所データベース v1.3（2021 年で更新停止）。容量は古い可能性"), l3("電廠位置已用 OSM 同名電廠核對", "Plant positions were checked against OSM plants of the same name", "発電所の位置は OSM の同名施設で確認済み")],
  }),
  D("hkPowerGridOsm", 1_496, l3("電網設施（OSM 稀疏）", "Power grid (sparse OSM)", "送電網（OSM・まばら）"), { title: ["name", "name_en"], fields: [NAME_EN, MAPPED("kind", "類型", "Type", "種別", { substation: l3("變電站", "Substation", "変電所"), tower: l3("電塔", "Tower", "鉄塔"), pole: l3("電桿", "Pole", "電柱"), transformer: l3("變壓器", "Transformer", "変圧器"), line: l3("架空線路", "Overhead line", "送電線"), minor_line: l3("配電線路", "Minor line", "配電線"), cable: l3("電纜", "Cable", "ケーブル") }), ...PLACE], notes: [l3("OSM 稀疏：官方電網層未找到，這裡很不完整", "Sparse OSM: no official grid layer was found; far from complete", "OSM はまばら。公式の送電網データはなく不完全"), OSM_NOTE] }, {
    color: AMBER,
    parts: [
      ...partsOf("hk-power-grid-osm-point-circle", "point", "osm", raw("kind"), { minzoom: 10 }),
      { id: "hk-power-grid-osm-line", sourceLayer: "line", geom: "line", minzoom: 9, cat: raw("kind") },
    ],
    cats: [
      { id: "substation", values: ["substation"], color: ORANGE, label: l3("變電站", "Substation", "変電所"), parts: ["hk-power-grid-osm-point-circle"] },
      { id: "tower", values: ["tower", "pole", "transformer"], color: GREY, label: l3("電塔、電桿、變壓器", "Tower, pole or transformer", "鉄塔・電柱・変圧器"), parts: ["hk-power-grid-osm-point-circle"] },
      { id: "line", values: ["line", "minor_line", "cable"], color: AMBER, label: l3("線路、電纜", "Line or cable", "送電線・ケーブル"), parts: ["hk-power-grid-osm-line"] },
    ],
  }),
  multi("hkFuelStations", 248, l3("加油站與加氣站", "Fuel and LPG stations", "給油所・LPG スタンド"), [
    ["hk-fuel-stations-lpg-circle", "lpg_official", "point", GREEN, "石油氣加氣站（官方）", "LPG station (official)", "LPG スタンド（公式）"],
    ["hk-fuel-stations-osm-circle", "fuel_osm", "osm", ORANGE, "加油站（OSM 補缺）", "Fuel station (OSM)", "給油所（OSM）"],
  ], { fields: [NAME_EN, V_COMPANY_TC, ...PLACE], notes: [l3("官方只有 LPG 加氣站，一般加油站來源不同（OSM）；兩層可能重疊，不可相加", "Official data covers LPG only; petrol stations come from OSM. The two may overlap; do not add", "公式は LPG のみで一般給油所は OSM。重複の可能性があり合算しない")] }),
  one("hkOilStorage", 23, l3("持牌貯油裝置", "Licensed oil storage", "許可済み貯油施設"), "hk-oil-storage-circle", "point", "point", AMBER,
    { extra: { small: false }, title: ["address"], fields: [ADDRESS_EN, TXT("licence_no", "牌照編號", "Licence number", "許可番号", { kind: "code" }), ...PLACE], notes: [l3("只有 23 筆牌照，不能代表油庫分布", "Only 23 licences; not a picture of where fuel depots are", "許可は 23 件のみで油槽所の分布を表さない"), l3("作油庫代理；不含油管", "A proxy for fuel depots; pipelines are not included", "油槽所の代用。パイプラインは含まない")] }),

  // ───────── 基礎建設 ─────────
  multi("hkBankBranches", 2_973, l3("銀行分行與提款機", "Bank branches and ATMs", "銀行支店と ATM"), [
    ["hk-bank-branches-branch-circle", "branch", "point", BLUE, "分行", "Branch", "支店"],
    ["hk-bank-branches-atm-circle", "atm", "point", CYAN, "自動櫃員機", "ATM", "ATM"],
  ], { fields: [TXT("branch", "分行", "Branch", "支店"), ...NAMED], notes: [l3("證券與保險據點未盤", "Securities and insurance outlets not included", "証券・保険の拠点は未調査")] }),
  multi("hkPostOffices", 1_276, l3("郵政局與郵筒", "Post offices and posting boxes", "郵便局と郵便ポスト"), [
    ["hk-post-offices-office-circle", "post_office", "point", ORANGE, "郵政局", "Post office", "郵便局", { small: false }],
    ["hk-post-offices-box-circle", "posting_box", "point", GREEN, "街邊郵箱", "Posting box", "郵便ポスト"],
  ], { fields: [TXT("last_collection", "最後收件時間", "Last collection", "最終取集時刻"), ...NAMED] }),
  kinds("hkFehdFacilities", 1_972, l3("食環署公共設施", "FEHD public facilities", "食環署の公共施設"), "hk-fehd-facilities-circle", "fehd", "point", FEHD_ROWS,
    { other: l3("飲水機", "Water dispenser", "給水機"), fields: [V_KIND, V_VENUE_TYPE, ...NAMED], notes: [l3("公共垃圾桶官方沒有；街市另見「公眾街市」層，不可相加", "No official litter bin data; markets also appear in the public markets layer, do not add", "公共ごみ箱の公式データはない。市場は別レイヤーにもあり合算しない")] }),
  one("hkMarkets", 102, l3("公眾街市", "Public markets", "公設市場"), "hk-markets-circle", "point", "point", ORANGE,
    { extra: { small: false }, notes: [l3("不含小販牌照", "Hawker licences are not included", "露店の許可は含まない")] }),
  multi("hkBurialGrounds", 1_205, l3("殯葬用地與墳場", "Burial grounds and cemeteries", "埋葬地と墓地"), [
    ["hk-burial-grounds-permitted-fill", "permitted_burial_ground", "area", TEAL, "認可殯葬區（原居民土葬）", "Permitted burial ground (indigenous villagers)", "認可埋葬区域（原居民）"],
    ["hk-burial-grounds-cemetery-fill", "cemetery_osm", "area", VIOLET, "墳場（OSM 補缺）", "Cemetery (OSM)", "墓地（OSM）"],
  ], { fields: [NAME_EN, CODE("site_code", "地點編號", "Site code", "区域番号"), ...PLACE], notes: [l3("認可殯葬區是新界原居村民可土葬的範圍，不是公眾墳場；兩者不可相加", "Permitted burial grounds are for New Territories indigenous villagers, not public cemeteries; do not add", "認可埋葬区域は新界の原居民向けで公営墓地ではない。合算しない")] }),
  multi("hkFuneralFacilities", 186, l3("殯葬服務", "Funeral services", "葬祭サービス"), [
    ["hk-funeral-facilities-licence-circle", "funeral_licence", "point", VIOLET, "殮葬商、殯儀館牌照", "Undertaker or funeral parlour licence", "葬儀業者・斎場の許可"],
    ["hk-funeral-facilities-columbarium-circle", "columbarium_private", "point", AMBER, "私營骨灰安置所登記", "Registered private columbarium", "登録民間納骨堂"],
  ], { title: ["address", "name"], fields: [V_KIND,
    { ...NAME_EN, format: (v: string) => (LICENCE_AREAS.has(v) ? "" : v) }, ADDRESS, ...PLACE], notes: [l3("牌照層只有牌照種類與地址、沒有商號名稱；公眾火葬場見食環署設施", "Licence records carry type and address but no business name; public crematoria are under FEHD facilities", "許可データは種別と住所のみで屋号はない。公営火葬場は食環署施設を参照")] }),
  kinds("hkTemples", 1_445, l3("廟宇與宗教場所", "Temples and places of worship", "寺廟・宗教施設"), "hk-temples-osm-circle", "worship_osm", "osm", [
    ["christian", ["christian"], BLUE, "基督宗教", "Christian", "キリスト教"],
    ["buddhist", ["buddhist"], AMBER, "佛教", "Buddhist", "仏教"],
    ["folk", ["taoist", "chinese_folk"], ORANGE, "道教、民間信仰", "Taoist or folk religion", "道教・民間信仰"],
    ["muslim", ["muslim"], GREEN, "伊斯蘭", "Muslim", "イスラム教"],
  ], { other: l3("其他或未標宗教", "Other or unspecified", "その他・不明"), fields: [MAPPED("kind", "宗教（OSM 標記）", "Religion (OSM tag)", "宗教（OSM タグ）", {
      christian: l3("基督宗教", "Christian", "キリスト教"), buddhist: l3("佛教", "Buddhist", "仏教"), taoist: l3("道教", "Taoist", "道教"), chinese_folk: l3("民間信仰", "Chinese folk religion", "民間信仰"), muslim: l3("伊斯蘭", "Muslim", "イスラム教"), unknown: l3("", "", ""), multifaith: l3("多宗教", "Multifaith", "複数宗教"), jewish: l3("猶太教", "Jewish", "ユダヤ教"),
    }), ...NAMED], notes: [TEMPLE_NOTE] }),

  // ───────── 水資源 ─────────
  multi("hkDrainage", 30_288, l3("排水與河溪", "Drainage and streams", "排水路と河川"), [
    ["hk-drainage-river-line", "river_osm", "line", BLUE, "天然河溪（OSM 補缺）", "Natural stream (OSM)", "自然河川（OSM）"],
    ["hk-drainage-channel-line", "channel", "line", CYAN, "人工排水明渠", "Drainage channel", "排水用開水路", { minzoom: 12 }],
    ["hk-drainage-culvert-line", "box_culvert", "line", VIOLET, "暗渠、排水隧道", "Box culvert or tunnel", "暗渠・排水トンネル", { minzoom: 11, dashed: true }],
    ["hk-drainage-pump-circle", "storm_pumping_station", "point", ORANGE, "雨水抽水站", "Stormwater pumping station", "雨水ポンプ場", { small: false }],
  ], { title: ["name", "name_en"], fields: [NAME_EN, TXT("type", "結構型式", "Structure type", "構造形式"), POS("width", "寬（公釐）", "Width (mm)", "幅（mm）"), POS("height", "高（公釐）", "Height (mm)", "高さ（mm）"), ...PLACE], notes: [l3("明渠是人工排水設施，不是天然河川；明渠與暗渠放大後才顯示", "Channels are man-made, not natural rivers. Channels and culverts appear when zoomed in", "開水路は人工施設で自然河川ではない。拡大すると表示"), OSM_NOTE] }),
  multi("hkWaterSupply", 401, l3("供水設施", "Water supply facilities", "水道施設"), [
    ["hk-water-supply-reservoir-fill", "service_reservoir", "area", BLUE, "配水庫", "Service reservoir", "配水池", { fillOpacity: 0.55 }],
    ["hk-water-supply-treatment-circle", "treatment_works", "point", TEAL, "濾水廠", "Water treatment works", "浄水場", { small: false }],
    ["hk-water-supply-pumping-circle", "pumping_station", "point", CYAN, "抽水站", "Pumping station", "ポンプ場"],
  ], { fields: [NAME_EN, V_KIND, POS("capacity", "容量（來源值，單位未載）", "Capacity (unit not stated)", "容量（単位の記載なし）"), ...PLACE], notes: [l3("單一供水機關（水務署）", "Single water authority (Water Supplies Department)", "水道事業者は水務署のみ")] }),

  multi("hkSeawallsOsm", 414, l3("海堤與防波堤（OSM 補缺）", "Seawalls and breakwaters (OSM)", "護岸と防波堤（OSM）"), [
    ["hk-seawalls-osm-line", "line", "line", "#7dd3fc", "堤壩、防波堤", "Embankment or breakwater", "堤防・防波堤"],
  ], { fields: [NAME_EN, MAPPED("kind", "類型", "Type", "種別", { embankment: l3("堤壩", "Embankment", "堤防"), breakwater: l3("防波堤", "Breakwater", "防波堤") }), ...PLACE], notes: [OSM_NOTE] }),

  // ───────── 災害 ─────────
  D("hkFloodProneAreas", 30, l3("水浸與低窪名單", "Flooding blackspots and low-lying areas", "浸水多発・低地の一覧"), { fields: [NAME_EN, V_KIND, TXT("cause", "成因", "Cause", "原因"), TXT("improvement", "改善工程", "Improvement works", "改善工事"), ...PLACE], notes: [l3("水浸黑點名單只有 4 處，其餘是沿岸低窪或當風住宅地區", "The blackspot list has only 4 entries; the rest are low-lying or exposed coastal residential areas", "浸水多発地点は 4 件のみで、他は沿岸の低地・風当たりの強い住宅地"), l3("只是名單點位，不是淹水範圍", "Listed points only, not flood extents", "一覧の地点のみで浸水範囲ではない")] }, {
    color: BLUE,
    parts: [...partsOf("hk-flood-prone-coastal-circle", "coastal_lowlying", "point", constGetter("coastal"), { small: false }), ...partsOf("hk-flood-prone-black-circle", "flooding_blackspot", "point", constGetter("black"), { small: false })],
    cats: [
      { id: "coastal", values: ["coastal"], color: BLUE, label: l3("沿岸低窪或當風住宅地區", "Low-lying or exposed coastal area", "沿岸の低地・風当たりの強い住宅地"), parts: ["hk-flood-prone-coastal-circle"] },
      { id: "black", values: ["black"], color: ORANGE, label: l3("水浸黑點", "Flooding blackspot", "浸水多発地点"), parts: ["hk-flood-prone-black-circle"] },
    ],
  }),
  kinds("hkTyphoonTracks", 70, l3("熱帶氣旋路徑", "Tropical cyclone tracks", "熱帯低気圧の経路"), "hk-typhoon-tracks-line", "track", "line", TYPHOON_ROWS, {
    minzoom: 4, srcMaxzoom: 9, title: ["name_en", "code"], opacity: 0.6,
    fields: [YEAR("year", "年份", "Year", "年"), TXT("code", "編號", "Code", "番号", { kind: "code" }), TXT("start", "開始", "Start", "開始"), TXT("end", "結束", "End", "終了"), POS("min_distance_km", "距香港最近", "Closest to Hong Kong", "香港への最接近", KM)],
    notes: [l3("只含曾進入距香港 500 公里內的熱帶氣旋，整條路徑保留", "Only cyclones that came within 500 km of Hong Kong; full tracks are kept", "香港から 500 km 以内に入ったもののみ。経路は全体を表示"), l3("縮小地圖可看完整路徑", "Zoom out to see the full tracks", "地図を縮小すると経路全体が見える")],
  }),
  kinds("hkLandslides", 10_854, l3("山泥傾瀉事故紀錄", "Landslide incidents", "土砂崩れの記録"), "hk-landslides-circle", "incident", "point", LANDSLIDE_ROWS, {
    heat: true, title: ["incident_id"],
    fields: [TXT("kind", "斜坡類型（原文）", "Slope type", "斜面の種類"), TXT("fail_date", "發生日期", "Date", "発生日"), POS("scale", "崩塌量（來源值）", "Failure volume (source value)", "崩壊量（出典値）"), POS("injuries", "受傷人數", "Injuries", "負傷者数", PERSON), POS("deaths", "死亡人數", "Deaths", "死者数", PERSON), ...PLACE],
    notes: [l3("事故紀錄點，不是潛勢區；天然山坡歷史目錄未納入", "Incident points, not susceptibility zones; the natural terrain inventory is not included", "事故の記録点で危険区域ではない。自然斜面の履歴目録は未収録")],
  }),
  D("hkSlopes", 61_423, l3("登記斜坡", "Registered slopes", "登録斜面"), { title: ["slope_no"], fields: [MAPPED("kind", "後果類別", "Consequence-to-life category", "人命影響区分", slopeKind), TXT("location", "位置", "Location", "場所"), POS("height", "高度", "Height", "高さ", M_UNIT), POS("angle", "坡度（度）", "Angle (degrees)", "勾配（度）"), ...PLACE], minzoom: 11, notes: [ZOOM_NOTE("street"), l3("顏色是「後果類別」（失效時對人命的影響，1 最嚴重、3 最輕），不是危險程度；登記不代表斜坡危險", "Colour shows the consequence-to-life category if a slope fails (1 most serious, 3 least), not how likely it is to fail", "色は崩壊した場合の人命への影響区分（1 が最大、3 が最小）で、危険度ではない")] }, {
    color: AMBER,
    parts: partsOf("hk-slopes-fill", "slope", "area", raw("kind"), { minzoom: 11, fillOpacity: 0.5 }),
    cats: rowCats([["c1", ["1"], ORANGE, "後果類別 1（最嚴重）", "Consequence 1 (most serious)", "影響区分 1（最大）"], ["c2", ["2"], AMBER, "後果類別 2", "Consequence 2", "影響区分 2"], ["c3", ["3"], TEAL, "後果類別 3（最輕）", "Consequence 3 (least)", "影響区分 3（最小）"]]),
    otherLabel: l3("未分類", "Not classified", "未分類"), otherColor: GREY,
  }),
  D("hkFireCalls", 18, l3("消防召喚（按 18 區）", "Fire service calls by district", "消防出動（18 区別）"), { opacity: 0.7, fields: [
    NAME_EN, NUM("data_year", "統計年度", "Year", "集計年", { kind: "year" }), NUM("fire_calls", "火警召喚", "Fire calls", "火災出動"), NUM("special_service_calls", "特別服務召喚", "Special service calls", "特別業務出動"), NUM("total_calls", "合計", "Total", "合計"), NUM("total_2022", "2022 年合計", "Total 2022", "2022 年合計"), NUM("total_2023", "2023 年合計", "Total 2023", "2023 年合計"), NUM("total_2024", "2024 年合計", "Total 2024", "2024 年合計")],
    notes: [l3("消防處臨時數字，顏色是 2024 年合計；來源 2025 年 1 月起逐月數字完全相同，視為無效，未採用", "Provisional Fire Services figures, coloured by the 2024 total. From January 2025 the source repeats identical monthly numbers, so those are not used", "消防処の暫定値で色は 2024 年の合計。2025 年 1 月以降は出典の月別値が同一で無効とみなし不採用"), COVER_NOTE] }, {
    color: SEQ5[2],
    parts: partsOf("hk-fire-calls-fill", "district", "area", bandGetter("total_calls", [2_000, 3_000, 4_000, 5_000], "f"), { fillOpacity: 0.55, minzoom: 4 }),
    cats: bandCats("f", [rng("2,000 次以下", "under 2,000", "2,000 件未満"), rng("2,000–3,000", "2,000–3,000"), rng("3,000–4,000", "3,000–4,000"), rng("4,000–5,000", "4,000–5,000"), rng("5,000 次以上", "5,000+", "5,000 件以上")]),
  }),
  multi("hkFireStations", 140, l3("消防局與救護站", "Fire and ambulance stations", "消防署と救急署"), [
    ["hk-fire-stations-fire-circle", "fire_station", "point", ORANGE, "消防局", "Fire station", "消防署", { small: false }],
    ["hk-fire-stations-ambulance-circle", "ambulance_depot", "point", CYAN, "救護站", "Ambulance depot", "救急署", { small: false }],
  ]),
  lateOutline("hk-geology-superficial-fill-line", 13, multi("hkGeology", 11_671, l3("地質與填方", "Geology and fill", "地質と埋立土"), [
    ["hk-geology-solid-fill", "solid", "area", VIOLET, "基岩地質", "Solid geology", "基盤地質"],
    ["hk-geology-superficial-fill", "superficial", "area", AMBER, "表層沉積（兼作土壤代理）", "Superficial deposits (soil proxy)", "表層堆積物（土壌の代用）"],
    ["hk-geology-fill-fill", "fill", "area", MAGENTA, "填方／填海（僅液化潛勢代理）", "Fill and reclamation (liquefaction proxy only)", "盛土・埋立（液状化の代用のみ）"],
  ], { extra: { fillOpacity: 0.14, minzoom: 9 }, title: [], fields: [GEO_UNIT, ...PLACE], notes: [l3("填方只是液化潛勢代理，不是液化潛勢圖", "Fill areas are only a proxy, not a liquefaction hazard map", "盛土は代用にすぎず液状化危険度図ではない"), l3("海域的表層沉積按圖幅分割，所以看得到方形邊界", "Offshore deposits are split by map sheet, hence the rectangular edges", "海域の堆積物は図郭ごとに分かれ、四角い境界が見える"), GEO_NOTE] })),
  multi("hkHillsideWorks", 545, l3("山坡防治工程", "Hillside stabilisation works", "斜面対策工事"), [
    ["hk-hillside-works-lpm-fill", "lpm_works", "area", ORANGE, "人造斜坡加固", "Man-made slope works", "人工斜面の補強", { fillOpacity: 0.55 }],
    ["hk-hillside-works-natural-fill", "natural_catchment", "area", GREEN, "天然山坡防治", "Natural terrain mitigation", "自然斜面の対策", { fillOpacity: 0.55 }],
  ], { title: ["name", "slope_no", "feature"], fields: [NAME_EN, CODE("slope_no", "斜坡編號", "Slope number", "斜面番号"), CODE("feature", "工程編號", "Feature number", "工事番号"), TXT("location", "位置", "Location", "場所"), TXT("start", "開工", "Start", "着工"), TXT("completion", "預計完工", "Completion", "完成予定"), ...PLACE] }),
  kinds("hkTemporaryShelters", 37, l3("臨時避暑避寒中心", "Temporary heat and cold shelters", "臨時の避暑・避寒施設"), "hk-temporary-shelters-circle", "point", "point", SHELTER_ROWS,
    { extra: { small: false }, fields: [KIND(SHELTER_ROWS), ...NAMED], notes: [l3("酷熱／寒冷天氣開放的中心，只作颱風庇護的代理，不是正式避難所", "Opened in very hot or cold weather; only a proxy for typhoon shelter, not formal evacuation sites", "酷暑・寒冷時に開く施設。台風避難の代用で正式な避難所ではない")] }),

  // ───────── 執法治安、醫療 ─────────
  multi("hkPolice", 56, l3("警署與警崗", "Police stations and posts", "警察署と交番"), [
    ["hk-police-station-circle", "police_station", "point", BLUE, "警署", "Police station", "警察署", { small: false }],
    ["hk-police-post-circle", "police_post", "point", CYAN, "警崗／管制站／報案中心", "Police post or report centre", "交番・届出所", { small: false }],
  ]),
  multi("hkCorrectional", 29, l3("懲教與羈留設施", "Correctional and detention facilities", "矯正・収容施設"), [
    ["hk-correctional-point-circle", "point", "point", VIOLET, "懲教院所", "Correctional institution", "矯正施設", { small: false }],
    ["hk-correctional-detention-circle", "immigration_detention", "point", AMBER, "入境事務處拘留中心", "Immigration detention centre", "入管収容施設", { small: false }],
  ], { fields: [TXT("custody_type", "收押類別（原文）", "Custody type (as published)", "収容区分（原文）"), TXT("security", "設防程度", "Security level", "警備区分"), POS("capacity", "容額", "Capacity", "定員"), ADDRESS_EN, ...NAMED] }),
  kinds("hkAed", 4_661, l3("自動體外心臟去顫器（AED）", "Defibrillators (AED)", "AED"), "hk-aed-circle", "point", "point", AED_ROWS, {
    title: ["name_en"], fields: [KIND(AED_ROWS), TXT("location_note", "放置位置（英文原文）", "Location in building", "設置場所（英語）"), MAPPED("ground_level", "樓層", "Level", "階", { "Street level": l3("地面", "Street level", "地上階"), "Non-street level": l3("非地面", "Not street level", "地上階以外") }), TXT("service_hours", "可用時間（原文）", "Service hours", "利用時間（原文）"), ADDRESS_EN, ...PLACE],
    notes: [l3("自願登記，非全部 AED", "Voluntary registration; not every AED", "任意登録で全ての AED ではない")],
  }),
  one("hkDrugTreatment", 47, l3("戒毒治療服務", "Drug treatment services", "薬物依存の治療施設"), "hk-drug-treatment-circle", "point", "point", MAGENTA,
    { extra: { small: false }, fields: [V_KIND, ...NAMED], notes: [l3("類別名依來源圖層代號推定；不含電話與電郵", "Category names inferred from source layer codes; phone and e-mail omitted", "区分名は出典レイヤー記号からの推定。電話・メールは除外")] }),
  multi("hkHealthFacilities", 4_451, l3("醫療院所與藥房", "Hospitals, clinics and pharmacies", "病院・診療所・薬局"), [
    ["hk-health-facilities-ha-circle", "ha_hospital", "point", ORANGE, "醫管局醫院／機構", "Hospital Authority hospital", "医院管理局の病院", { small: false }],
    ["hk-health-facilities-dh-circle", "dh_clinic", "point", TEAL, "衞生署診所", "Department of Health clinic", "衛生署の診療所"],
    ["hk-health-facilities-private-circle", "private_facility", "point", BLUE, "持牌或豁免私營醫療機構", "Licensed or exempted private facility", "許可・免除の民間医療機関", { minzoom: 11 }],
    ["hk-health-facilities-pharmacy-circle", "pharmacy_osm", "osm", GREEN, "藥房（OSM 補缺）", "Pharmacy (OSM)", "薬局（OSM）", { minzoom: 11 }],
  ], { fields: [V_KIND, V_CLUSTER, V_LICENCE_TYPE, V_PRACTICE, ...NAMED], notes: [l3("私營機構含小型執業診所豁免書；私營與藥房放大後才顯示", "Private facilities include small practice exemptions; they and pharmacies appear when zoomed in", "民間には小規模診療所の免除を含む。民間と薬局は拡大すると表示"), OSM_NOTE] }),

  // ───────── 社福、教育 ─────────
  multi("hkCareServices", 360, l3("日間照顧與幼兒中心", "Day care for elderly and children", "高齢者デイケアと保育"), [
    ["hk-care-services-elderly-circle", "elderly_daycare", "point", AMBER, "長者日間護理中心", "Elderly day care centre", "高齢者デイケア"],
    ["hk-care-services-child-circle", "childcare", "point", TEAL, "資助幼兒中心", "Aided child care centre", "公費助成の保育所"],
  ], { notes: [l3("幼兒中心兩個來源可能重複，不可直接相加；名冊完整性未驗", "The two child care lists may overlap; do not add. Completeness not verified", "保育の 2 名簿は重複の可能性があり合算しない。網羅性は未検証")] }),
  multi("hkElderlyResidential", 1_183, l3("安老與殘疾人士院舍", "Residential care homes", "高齢者・障害者の入所施設"), [
    ["hk-elderly-residential-elderly-circle", "elderly_home", "point", AMBER, "安老院舍", "Elderly care home", "高齢者入所施設"],
    ["hk-elderly-residential-disability-circle", "disability_home", "point", VIOLET, "殘疾人士院舍", "Care home for persons with disabilities", "障害者入所施設"],
  ], { fields: [TXT("licence_no", "牌照編號", "Licence number", "許可番号", { kind: "code" }), ...NAMED] }),
  kinds("hkSocialServiceCentres", 294, l3("社會服務中心", "Social service centres", "社会福祉センター"), "hk-social-service-centres-circle", "point", "point", SOCIAL_ROWS,
    { fields: [KIND(SOCIAL_ROWS), ...NAMED], notes: [l3("只收社署三類中心，不是全部服務單位", "Three Social Welfare Department centre types only", "社会福祉署の 3 種類のセンターのみ")] }),
  kinds("hkSchools", 1_289, l3("中小學與專上院校", "Primary, secondary and post-secondary schools", "小中高・高等教育機関"), "hk-schools-circle", "point", "point", SCHOOL_ROWS,
    { fields: [KIND(SCHOOL_ROWS), V_FINANCE_TYPE, V_SESSION, V_REGISTRATION_STATUS, ...NAMED], notes: [l3("幼稚園另見幼稚園層；同一學校多個校舍會有多點", "Kindergartens are a separate layer; a school with several premises has several points", "幼稚園は別レイヤー。複数校舎の学校は点が複数")] }),
  one("hkKindergartens", 1_200, l3("幼稚園", "Kindergartens", "幼稚園"), "hk-kindergartens-circle", "point", "point", TEAL,
    { fields: [V_FINANCE_TYPE, ...NAMED], notes: [l3("補習社名冊未找到", "No register of tutorial schools was found", "学習塾の名簿は未確認")] }),
  D("hkSchoolPremises", 3_583, l3("校舍與推定校地", "School premises and inferred campuses", "校舎と推定校地"), { fields: [KIND(PREMISES_ROWS), NAME_EN, ...PLACE], notes: [l3("校地是「校舍點落在其上的地段」推定，地段可能遠大於校舍（屋邨、政府大地段）；不是法定校地，不可量面積", "Campus = the lot containing the school point (inferred). Lots can be far larger than the school; not a legal campus, do not measure area", "校地は校舎の点を含む区画の推定。区画が学校より大幅に大きい場合があり、法定校地ではなく面積を測らない")] }, {
    color: BLUE,
    parts: [
      { id: "hk-school-premises-campus-fill", sourceLayer: "campus_lot", geom: "fill", minzoom: 11, cat: constGetter("campus"), fillOpacity: 0.18 },
      { id: "hk-school-premises-campus-fill-line", sourceLayer: "campus_lot", geom: "line", minzoom: 11, cat: constGetter("campus"), dashed: true },
      ...partsOf("hk-school-premises-point-circle", "premises", "point", raw("kind")),
    ],
    cats: [
      ...rowCats(PREMISES_ROWS).map((c) => ({ ...c, parts: ["hk-school-premises-point-circle"] })),
      { id: "campus", values: ["campus"], color: GREY, label: l3("推定校地（地段）", "Inferred campus (lot)", "推定校地（区画）"), parts: ["hk-school-premises-campus-fill", "hk-school-premises-campus-fill-line"] },
    ],
    dashLabel: null,
  }),
  one("hkSchoolNets", 36, l3("小一入學學校網", "Primary One school nets", "小学校の学区（校ネット）"), "hk-school-nets-fill", "primary_net", "outline", MAGENTA,
    { title: ["name"], fields: [NAME_EN, CODE("net_no", "校網編號", "Net number", "学区番号"), ...PLACE], notes: [l3("校網不是行政區；中學學位分配清單未納入", "School nets are not administrative areas; secondary allocation lists not included", "校ネットは行政区ではない。中学の割当一覧は未収録")] }),

  // ───────── 環境、海洋 ─────────
  D("hkAircraftNoise", 22, l3("飛機噪音監測站", "Aircraft noise monitors", "航空機騒音の測定局"), { fields: [NAME_EN, TXT("period", "統計期間", "Period", "集計期間"), TXT("lt65", "低於 65 分貝事件占比", "Events below 65 dB", "65 dB 未満の割合"), TXT("db65_70", "65–70 分貝", "65–70 dB", "65–70 dB"), TXT("db70_75", "70–75 分貝", "70–75 dB", "70–75 dB"), TXT("ge75", "75 分貝以上", "75 dB or more", "75 dB 以上"), ...PLACE], notes: [l3("各分貝級距的噪音事件占比（12 個月滾動）", "Share of noise events by level band (rolling 12 months)", "騒音イベントの音量帯別割合（直近 12 か月）")] }, {
    color: VIOLET, parts: partsOf("hk-aircraft-noise-circle", "point", "point", constGetter("noise"), { small: false }),
    cats: [{ id: "noise", values: ["noise"], color: VIOLET, label: l3("噪音監測站", "Noise monitor", "騒音測定局") }],
  }),
  multi("hkRaingauges", 112, l3("雨量站與水塘", "Rain gauges and reservoirs", "雨量観測所と貯水池"), [
    ["hk-raingauges-reservoir-fill", "reservoir", "area", BLUE, "水塘", "Reservoir", "貯水池", { fillOpacity: 0.5 }],
    ["hk-raingauges-gauge-circle", "raingauge", "point", CYAN, "雨量站", "Rain gauge", "雨量観測所"],
  ], { title: ["name", "name_en", "station_no"], fields: [NAME_EN, CODE("station_no", "站號", "Station number", "観測所番号"), POS("capacity", "水塘容量（來源值，單位未載）", "Reservoir capacity (unit not stated)", "貯水容量（単位の記載なし）"), ...PLACE], notes: [l3("雨量站只有位置，沒有雨量數值", "Gauge locations only, no rainfall values", "雨量計は位置のみで雨量値はない")] }),
  multi("hkRecyclingPoints", 9_045, l3("回收點", "Recycling points", "資源回収拠点"), [
    ["hk-recycling-points-recycling-circle", "recycling", "point", GREEN, "回收點", "Recycling point", "回収拠点"],
    ["hk-recycling-points-clothes-circle", "clothes_bin", "point", MAGENTA, "舊衣回收箱", "Used clothes bin", "古着回収箱"],
  ], { fields: [TXT("kind", "類型（原文）", "Type", "種別"), TXT("waste_types", "回收物料（原文）", "Materials", "回収品目"), ...NAMED] }),
  kinds("hkSewageFacilities", 342, l3("污水處理設施", "Sewage facilities", "下水処理施設"), "hk-sewage-facilities-circle", "treatment_works", "point", SEWAGE_ROWS,
    { title: ["name_en"], fields: [KIND(SEWAGE_ROWS), ADDRESS_EN, ...PLACE], notes: [l3("類別中文義依渠務署代號慣例推定", "Type names inferred from drainage department abbreviations", "区分名は渠務署の略号からの推定")] }),
  D("hkShorelineCleanliness", 33, l3("海岸清潔度監察點", "Shoreline cleanliness sites", "海岸の清潔度調査地点"), {
    fields: [NAME_EN, NUM("grade", "清潔評級（1 清潔～5 差）", "Cleanliness grade (1 clean – 5 poor)", "清潔度等級（1 良～5 悪）", { digits: 2 }), TXT("months", "統計月份", "Months", "対象月"), TXT("historical_grading", "官方說明", "Official page", "公式ページ", { kind: "link", format: undefined }), ...PLACE],
    notes: [l3("環保署 1–5 分制：1＝清潔、5＝差，數字越小越清潔；本期只出現 1.00–2.22，色階照實際範圍", "EPD scale 1–5: 1 = clean, 5 = poor (lower is cleaner). This period only has 1.00–2.22, so colours cover that range", "環境保護署の 1〜5 段階（1 が清潔、5 が悪い）。今期は 1.00〜2.22 のみで色はこの範囲")] }, {
    color: TEAL,
    parts: partsOf("hk-shoreline-cleanliness-circle", "point", "point", bandGetter("grade", [1.25, 1.75, 2.25], "g"), { small: false }),
    cats: bandCats("g", [rng("1.00–1.24（較清潔）", "1.00–1.24 (cleaner)", "1.00–1.24（より清潔）"), rng("1.25–1.74"), rng("1.75–2.24"), rng("2.25 以上", "2.25+", "2.25 以上")], undefined, [TEAL, "#a3e635", AMBER, ORANGE]),
  }),
  one("hkWasteFacilities", 30, l3("廢物處理與建築廢料設施", "Waste and construction waste facilities", "廃棄物・建設残土の施設"), "hk-waste-facilities-circle", "waste_facility", "point", AMBER,
    { extra: { small: false }, fields: [V_KIND, TXT("throughput", "處理量（原文）", "Throughput", "処理量（原文）"), TXT("capacity", "容量（原文）", "Capacity", "容量（原文）"), ...NAMED] }),
  multi("hkBeachWater", 43, l3("泳灘水質", "Beach water quality", "海水浴場の水質"), [["hk-beach-water-circle", "beach", "point", CYAN, "泳灘", "Beach", "海水浴場", { small: false }]], { fields: [NAME_EN,
    POS("geomean_365d", "近一年大腸桿菌幾何平均（個／100 mL）", "1-year geometric mean E. coli (/100 mL)", "1 年間の大腸菌幾何平均（/100 mL）"), POS("latest_ecoli_per_100ml", "最近一次（個／100 mL）", "Latest sample (/100 mL)", "直近（/100 mL）"), TXT("latest_date", "最近採樣日", "Latest sample date", "直近の採水日"), NUM("samples_365d", "近一年採樣數", "Samples in past year", "1 年間の検体数"), TXT("first_date", "最早紀錄", "First record", "最初の記録"), ...PLACE],
    notes: [l3("點是採樣紀錄座標，不是泳灘範圍", "Points are sampling coordinates, not beach extents", "点は採水座標で海水浴場の範囲ではない")] }),
  multi("hkArtificialReefs", 87, l3("人工魚礁", "Artificial reefs", "人工魚礁"), [
    ["hk-artificial-reefs-limit-fill", "limit", "outline", CYAN, "投放範圍", "Deployment area", "投入区域"],
    ["hk-artificial-reefs-reef-fill", "reef", "area", ORANGE, "魚礁", "Reef", "魚礁", { fillOpacity: 0.6 }],
  ], { title: ["name_en", "limit_name"], fields: [TXT("limit_name", "投放區", "Deployment area", "投入区域"), TXT("kind", "材料（原文）", "Material", "材料"), ...PLACE] }),
  multi("hkFishCultureZones", 56, l3("魚類養殖區與海岸公園", "Fish culture zones and marine parks", "養殖区域と海洋公園"), [
    ["hk-fish-culture-zones-zone-fill", "fish_culture_zone", "area", CYAN, "魚類養殖區", "Fish culture zone", "養殖区域"],
    ["hk-fish-culture-zones-raft-fill", "fish_enjoy_raft", "area", AMBER, "漁＋樂魚排", "Recreational fishing raft", "体験型の養殖いかだ"],
    ["hk-fish-culture-zones-park-circle", "marine_park", "point", GREEN, "海岸公園（只有點位）", "Marine park (point only)", "海洋公園（点のみ）", { small: false }],
  ], { notes: [l3("海岸公園官方只有點位，沒有邊界面", "Marine parks are published as points only, without boundaries", "海洋公園は点のみで境界はない")] }),
  multi("hkNavigation", 33, l3("航道與避風塘", "Fairways and typhoon shelters", "航路と避難泊地"), [
    ["hk-navigation-fairway-fill", "fairway", "area", VIOLET, "分道航行／主要航道", "Fairway or traffic separation", "航路・分離通航帯", { fillOpacity: 0.18 }],
    ["hk-navigation-shelter-fill", "typhoon_shelter", "area", TEAL, "避風塘", "Typhoon shelter", "避難泊地"],
  ], { title: ["name_en", "kind"], fields: [TXT("info", "規定（原文）", "Rules (as published)", "規則（原文）"), ...PLACE], notes: [l3("官方沒有航行通告資料；本層只是航道與避風塘範圍", "No official navigation notices; only fairway and shelter extents", "公式の航行警報はなく、航路と泊地の範囲のみ")] }),
  one("hkTideStations", 7, l3("潮位站", "Tide stations", "潮位観測所"), "hk-tide-stations-circle", "point", "point", BLUE,
    { extra: { small: false }, fields: [NAME_EN, TXT("data_url", "潮汐資料", "Tide data", "潮位データ", { kind: "link", format: undefined }), ...PLACE], notes: [l3("只有站位；沒有潮位數值", "Station locations only, no readings", "観測所の位置のみで観測値はない")] }),
  kinds("hkRedTide", 1_934, l3("紅潮紀錄", "Red tide records", "赤潮の記録"), "hk-red-tide-circle", "point", "point", RED_TIDE_ROWS, {
    fields: [KIND(RED_TIDE_ROWS), TXT("species_tc", "藻種", "Species", "藻類の種", { format: (v, locale) => (locale === "en" || locale === "ja" ? "" : v) }), TXT("species", "學名", "Scientific name", "学名"), TXT("start", "開始（日/月/年）", "Start (d/m/y)", "開始（日/月/年）"), TXT("end", "結束（日/月/年）", "End (d/m/y)", "終了（日/月/年）"), TXT("incident_no", "個案編號", "Incident number", "事例番号", { kind: "code" }), ...PLACE],
    notes: [l3("1975 年起的個案；點為代表位置，不是紅潮範圍", "Incidents since 1975; points are representative, not extents", "1975 年以降の事例。点は代表位置で範囲ではない")],
  }),

  // ───────── 自然保育、林業、農業、動物 ─────────
  multi("hkCountryParks", 74, l3("郊野公園與保護區", "Country parks and protected areas", "郊野公園と保護区"), [
    ["hk-country-parks-osm-fill", "protected_area_osm", "area", GREEN, "邊界面（OSM 補缺）", "Boundary (OSM)", "境界（OSM）", { fillOpacity: 0.2 }],
    ["hk-country-parks-point-circle", "country_park_point", "point", ORANGE, "郊野公園（官方點位）", "Country park (official point)", "郊野公園（公式の点）", { small: false }],
  ], { notes: [l3("漁護署只提供點位；邊界面用 OSM 補，非法定邊界", "Only points are official; boundaries come from OSM and are not statutory", "公式は点のみ。境界は OSM 由来で法定境界ではない"), l3("OSM 邊界另含地質公園等，不全是郊野公園", "The OSM boundaries also include the geopark and others; not all are country parks", "OSM の境界にはジオパークなども含まれ、すべてが郊野公園ではない")] }),
  multi("hkPriorityConservation", 45, l3("優先保育地點與河溪", "Priority conservation sites and streams", "優先保全地点と河川"), [
    ["hk-priority-conservation-site-fill", "priority_site", "area", GREEN, "須優先加強保育地點", "Priority site", "優先保全地点", { fillOpacity: 0.35 }],
    ["hk-priority-conservation-stream-line", "eco_stream", "line", CYAN, "具重要生態價值河溪", "Ecologically important stream", "生態上重要な河川"],
  ]),
  kinds("hkWetlands", 3_604, l3("濕地（生境判讀）", "Wetlands (habitat mapping)", "湿地（生息環境判読）"), "hk-wetlands-fill", "wetland", "area", [
    ["marsh", ["沼澤／蘆葦床"], TEAL, "沼澤／蘆葦床", "Marsh or reed bed", "沼地・ヨシ原"], ["mangrove", ["紅樹林"], GREEN, "紅樹林", "Mangrove", "マングローブ"],
  ], { extra: { fillOpacity: 0.55 }, title: ["kind"], fields: [MAPPED("kind", "類型", "Type", "種別", { "沼澤／蘆葦床": l3("沼澤／蘆葦床", "Marsh or reed bed", "沼地・ヨシ原"), 紅樹林: l3("紅樹林", "Mangrove", "マングローブ") }), ...PLACE], notes: [HABITAT_NOTE] }),
  one("hkWoodland", 71_835, l3("林地（生境判讀）", "Woodland (habitat mapping)", "林地（生息環境判読）"), "hk-woodland-fill", "woodland", "area", GREEN,
    { minzoom: 9, extra: { fillOpacity: 0.24 }, fields: [...PLACE], notes: [HABITAT_NOTE, l3("一層代理林業用地與林班地兩個概念，不是法定林區", "One proxy for forestry land and compartments; not a statutory forest", "林業用地と林班の代用で法定の森林区域ではない")] }),
  D("hkTrees", 302_009, l3("路旁樹木（路政署）", "Roadside trees (Highways Department)", "街路樹（路政署）"), { heat: true, title: ["tree_id"], fields: [TXT("road", "路段（原文）", "Road", "道路"), CODE("species_code", "樹種", "Species", "樹種"), POS("dbh", "胸徑（來源值，單位未載）", "Trunk diameter (unit not stated)", "胸高直径（単位の記載なし）"), POS("height", "樹高（公尺）", "Height (m)", "樹高（m）"), POS("spread", "樹冠幅（公尺）", "Crown spread (m)", "樹冠幅（m）"), ...PLACE], notes: [l3("只涵蓋路政署護養的路旁樹木，不是全港樹木；沒有點的地方不代表沒有樹", "Only roadside trees maintained by the Highways Department; blank areas are not treeless", "路政署が管理する街路樹のみ。点がない場所に木がないわけではない"), l3("值為 0 代表可能未量測，不顯示", "Zero values may mean not measured and are hidden", "値 0 は未測定の可能性があり非表示")] }, {
    color: "#22c55e",
    parts: partsOf("hk-trees-circle", "tree", "point", constGetter("tree"), { minzoom: 9 }),
    cats: [{ id: "tree", values: ["tree"], color: "#22c55e", label: l3("路旁樹木", "Roadside tree", "街路樹") }],
  }),
  multi("hkFarmland", 4_552, l3("農地（生境判讀）", "Farmland (habitat mapping)", "農地（生息環境判読）"), [["hk-farmland-fill", "farmland", "area", "#a3e635", "農地", "Farmland", "農地", { fillOpacity: 0.45 }]],
    { fields: [...PLACE], notes: [l3("生境判讀的農地，不等於正在耕作", "Habitat-mapped farmland, not necessarily being farmed", "判読上の農地で耕作中とは限らない")] }),
  multi("hkFarms", 365, l3("登記農場", "Registered farms", "登録農場"), [
    ["hk-farms-crop-circle", "registered_crop_farm", "point", GREEN, "登記作物農場", "Registered crop farm", "登録作物農場"],
    ["hk-farms-leisure-circle", "leisure_farm", "point", AMBER, "休閒農場", "Leisure farm", "観光農園"],
  ], { title: ["farm_no", "accredit_no"], fields: [CODE("farm_no", "農場編號", "Farm number", "農場番号"), CODE("accredit_no", "登記編號", "Registration number", "登録番号"), POS("area_sqft", "面積（平方呎）", "Area (sq ft)", "面積（平方フィート）"), ...PLACE], notes: [l3("兩類可能重複；登記作物農場沒有名稱", "The two lists may overlap; crop farms have no names", "2 つは重複の可能性あり。登録作物農場に名称はない")] }),
  multi("hkLivestockFarms", 718, l3("持牌禽畜農場與屠房", "Licensed livestock farms and slaughterhouses", "許可畜産農場とと畜場"), [
    ["hk-livestock-farms-farm-circle", "livestock_farm", "point", AMBER, "禽畜農場", "Livestock farm", "畜産農場"],
    ["hk-livestock-farms-slaughter-circle", "slaughterhouse", "point", ORANGE, "屠房牌照", "Slaughterhouse licence", "と畜場の許可", { small: false }],
  ], { fields: [NAME_EN, ADDRESS, ...PLACE], notes: [l3("農場沒有場名，名稱欄是飼養禽畜種類；屠房僅行業牌照子集，屬下限", "Farms are unnamed (the label is the animal kept); slaughterhouses are a licence subset, a lower bound", "農場名はなく飼養種が表示名。と畜場は許可の一部で下限値")] }),
  multi("hkAnimalServices", 169, l3("動物服務設施", "Animal services", "動物関連施設"), [
    ["hk-animal-services-boarding-circle", "boarding", "point", VIOLET, "持牌動物寄養所", "Licensed boarding establishment", "許可ペットホテル"],
    ["hk-animal-services-centre-circle", "management_centre", "point", ORANGE, "動物管理中心／狂犬病注射站", "Animal management or rabies centre", "動物管理・狂犬病接種所", { small: false }],
    ["hk-animal-services-garden-circle", "pet_garden", "point", GREEN, "寵物公園", "Pet garden", "ペット公園"],
  ], { title: ["name", "name_en", "address"], fields: [TXT("hours", "服務時間", "Hours", "受付時間"), ...NAMED], notes: [l3("收容成果統計沒有開放資料", "No open data on shelter outcomes", "収容実績の公開データはない")] }),

  // ───────── 運動休閒、文化、觀光、通訊 ─────────
  one("hkParks", 124, l3("公園", "Parks", "公園"), "hk-parks-circle", "point", "point", GREEN,
    { fields: [TXT("kind", "設施（原文）", "Features (as published)", "設備（原文）"), ...NAMED], notes: [l3("只有點位，沒有公園邊界", "Points only, no park boundaries", "点のみで公園の境界はない")] }),
  kinds("hkSportsVenues", 179, l3("康文署運動場地", "LCSD sports venues", "康文署のスポーツ施設"), "hk-sports-venues-circle", "point", "point", SPORT_ROWS,
    { extra: { small: false }, fields: [KIND(SPORT_ROWS), ...NAMED], notes: [l3("只含康文署場地；學校與民營場館官方名冊未找到", "LCSD venues only; no official list of school or private venues", "康文署の施設のみ。学校・民営施設の名簿は未確認")] }),
  multi("hkHikingTrails", 1_425, l3("遠足徑、單車徑與燒烤場", "Hiking trails, MTB trails and BBQ sites", "ハイキング路・MTB コース・BBQ 場"), [
    ["hk-hiking-trails-hiking-line", "hiking_trail", "line", ORANGE, "遠足徑", "Hiking trail", "ハイキング路"],
    ["hk-hiking-trails-mtb-line", "mtb_trail", "line", VIOLET, "越野單車徑", "Mountain bike trail", "MTB コース"],
    ["hk-hiking-trails-bbq-circle", "barbecue_site", "point", AMBER, "燒烤場地", "Barbecue site", "BBQ 場"],
    ["hk-hiking-trails-post-circle", "distance_post", "small", GREY, "標距柱", "Distance post", "距離標"],
  ], { fields: [NAME_EN, V_TRAIL_TYPE, MAPPED("kind", "難度／類型", "Difficulty or type", "難易度・種別", { 易行: l3("易行", "Easy", "易しい"), 普通: l3("普通", "Moderate", "普通"), 費力: l3("費力", "Strenuous", "きつい"), 難行: l3("難行", "Difficult", "難しい"), 非常難行: l3("非常難行", "Very difficult", "非常に難しい"), 越野單車徑: l3("越野單車徑", "Mountain bike trail", "MTB コース"), 燒烤場地: l3("燒烤場地", "Barbecue site", "BBQ 場"), 標距柱: l3("標距柱", "Distance post", "距離標") }), POS("section", "分段", "Section", "区間"), TXT("from", "起點", "From", "起点"), TXT("to", "終點", "To", "終点"), LENGTH, V_PITS, CODE("post_id", "標距柱編號", "Post ID", "標柱番号"), ...PLACE], notes: [l3("來源的長度單位不同：遠足徑是公尺、越野單車徑是公里", "Source units differ: hiking trails in metres, bike trails in kilometres", "出典の単位が異なる（ハイキング路は m、MTB は km）"), l3("遠足徑按分段計，不是按條；標距柱放大後才顯示", "Trails are stored by section; distance posts appear when zoomed in", "道は区間単位。距離標は拡大すると表示")] }),
  multi("hkTrailFacilities", 381, l3("郊野涼亭、觀景台與遊客中心", "Country park shelters, viewpoints and visitor centres", "郊野公園のあずまや・展望台・案内所"), [
    ["hk-trail-facilities-shelter-circle", "shelter", "point", TEAL, "涼亭", "Pavilion", "あずまや"],
    ["hk-trail-facilities-view-circle", "viewing_point", "point", ORANGE, "觀景台", "Viewing point", "展望台"],
    ["hk-trail-facilities-visitor-circle", "visitor_centre", "point", BLUE, "遊客中心", "Visitor centre", "ビジターセンター", { small: false }],
  ], { title: ["name", "facility_id"], fields: [NAME_EN, TXT("country_park", "郊野公園", "Country park", "郊野公園"), CODE("facility_id", "設施編號", "Facility ID", "施設番号"), ...PLACE] }),
  kinds("hkCultureFacilities", 220, l3("圖書館、博物館與表演場地", "Libraries, museums and venues", "図書館・博物館・公演施設"), "hk-culture-facilities-circle", "point", "point", CULTURE_ROWS,
    { fields: [KIND(CULTURE_ROWS), ...NAMED] }),
  D("hkHeritage", 1_588, l3("古蹟、歷史建築與文物徑", "Monuments, graded buildings and heritage trails", "古蹟・歴史建築・文物の道"), { fields: [MAPPED("kind", "評級", "Status", "指定区分", GRADE_ROWS), NAME_EN, ADDRESS, YEAR("declared_year", "宣布年份", "Declared", "指定年"), YEAR("grade_year", "評級年份", "Graded", "評価年"), TXT("trail", "所屬文物徑", "Heritage trail", "文物の道"), TXT("image_url", "官方圖片", "Official image", "公式画像", { kind: "link", format: undefined }), ...PLACE], notes: [HERITAGE_NOTE] }, {
    color: ORANGE,
    parts: [
      ...partsOf("hk-heritage-graded-fill", "graded_building", "area", constGetter("graded"), { fillOpacity: 0.55 }),
      ...partsOf("hk-heritage-monument-fill", "declared_monument", "area", constGetter("monument"), { fillOpacity: 0.55 }),
      { id: "hk-heritage-trail-line", sourceLayer: "heritage_trail", geom: "line", minzoom: 10, cat: constGetter("trail") },
      ...partsOf("hk-heritage-point-circle", "trail_point", "point", constGetter("point"), { minzoom: 12 }),
    ],
    cats: [
      { id: "monument", values: ["monument"], color: ORANGE, label: l3("法定古蹟", "Declared monument", "法定古蹟"), parts: ["hk-heritage-monument-fill", "hk-heritage-monument-fill-line"] },
      { id: "graded", values: ["graded"], color: AMBER, label: l3("評級歷史建築", "Graded historic building", "評価歴史建築"), parts: ["hk-heritage-graded-fill", "hk-heritage-graded-fill-line"] },
      { id: "trail", values: ["trail"], color: VIOLET, label: l3("文物徑", "Heritage trail", "文物の道"), parts: ["hk-heritage-trail-line"] },
      { id: "point", values: ["point"], color: CYAN, label: l3("文物徑景點", "Trail stop", "文物の道の見どころ"), parts: ["hk-heritage-point-circle"] },
    ],
  }),
  one("hkCampsites", 41, l3("露營地點", "Campsites", "キャンプ場"), "hk-campsites-circle", "campsite", "point", GREEN,
    { extra: { small: false }, fields: [NAME_EN, TXT("country_park", "郊野公園", "Country park", "郊野公園"), V_TENT_SPACE, ...PLACE], notes: [l3("遊樂園與觀光工廠官方無名冊", "No official register of theme parks or factory tours", "遊園地・工場見学の公式名簿はない")] }),
  multi("hkCountryParkAttractions", 61, l3("郊野景點與觀景點", "Country park attractions and viewpoints", "郊野の名所と展望地点"), [
    ["hk-country-park-attractions-attraction-circle", "attraction", "point", ORANGE, "郊野公園景點", "Country park attraction", "郊野公園の名所", { small: false }],
    ["hk-country-park-attractions-view-circle", "viewing_point", "point", CYAN, "策略性觀景點", "Strategic viewing point", "主要な眺望地点", { small: false }],
  ], { fields: [NAME_EN, TXT("website", "官方介紹", "Official page", "公式紹介", { kind: "link", format: undefined }), ...PLACE], notes: [l3("沒有遊客人數", "No visitor numbers", "来訪者数はない")] }),
  one("hkHotels", 1_803, l3("持牌酒店及賓館", "Licensed hotels and guesthouses", "許可ホテル・ゲストハウス"), "hk-hotels-circle", "point", "point", VIOLET, { notes: [l3("食肆牌照未納入", "Restaurant licences are not included", "飲食店の許可は未収録")] }),
  dttWeakFirst(kinds("hkDttCoverage", 140_410, l3("數碼電視覆蓋估算", "Digital TV coverage estimate", "地上デジタル放送の受信推計"), "hk-dtt-coverage-circle", "point", "point", [
    ...DTT_ROWS,
  ], { title: ["address"], fields: [KIND(DTT_ROWS), ...PLACE], notes: [l3("覆蓋估算的地址點，不是發射站", "Address points with estimated coverage, not transmitters", "受信推計の住所点で送信所ではない"), l3("拉遠時只畫「僅勉強可接收」與「不在預期覆蓋範圍」的點（各縮放都完整）；放大後才顯示全部地址點", "Zoomed out, only marginal and not-covered points are drawn (all of them); zoom in to see every address", "縮小時は受信がかろうじて可能・範囲外の点のみ（すべて表示）。拡大すると全住所を表示"), l3("天台可接收的估算，不代表室內收訊", "Rooftop reception estimate; says nothing about indoor reception", "屋上での受信推計であり屋内の受信は示さない")] })),
];

export const HK_OWNER_FILES: readonly string[] = [...HK_DATA_SPECS.map((s) => s.file), "hk_terrain_relief.pmtiles", "hk_terrain_hillshade.pmtiles"];

/** 預設只開部分類別的圖層（其餘在面板切換）。 */
export const HK_DEFAULT_CATS: Partial<Record<HkDataKey, readonly string[]>> = {
  hkRoads: [...ROAD_ROWS.map((r) => r[0]), "cycle", "rail"],
  hkTramFerry: ["tram-ferry-tram", "tram-ferry-pier", "tram-ferry-peak"],
};

export const hkCatOptions = (spec: PhLayerSpec<string>): { value: string; label: string }[] =>
  [...spec.cats.map((c) => l3Option(c.id, c.label)), ...(spec.otherLabel ? [l3Option(PH_CAT_OTHER_ID, spec.otherLabel)] : [])];
export const HK_SPEC_BY_KEY: Readonly<Record<HkDataKey, HkLayerSpec>> = Object.fromEntries(HK_DATA_SPECS.map((s) => [s.key, s])) as Record<HkDataKey, HkLayerSpec>;

// ═════════════════════════ 圖層來源表（「說明・來源」） ═════════════════════════

const st = (t: string | L3) => (typeof t === "string" ? t : { "zh-TW": t.zh, en: t.en, ja: t.ja });
export const HK_SOURCE_INFO: Record<string, LayerSourceInfo> = Object.fromEntries(HK_DATA_SPECS.map((sp) => [sp.key, {
  org: st(sp.sourceOrg), license: st(sp.license), url: sp.sourceUrl, asOf: sp.fetchedAt, from: "popup",
}]));
