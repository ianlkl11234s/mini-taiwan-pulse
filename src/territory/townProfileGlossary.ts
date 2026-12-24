/**
 * 鄉鎮檔案新欄位的文字對照（zh → en／ja）：資料檔的缺值原因（m）、註記（n）、作物名稱、陳情類型是中文原文，
 * 英日文介面要翻成該語言，不能顯示中文。zh-TW 介面原樣顯示。
 * 窮舉來源：20261215 town_profiles 實際出現的全部 m、n（數字換成占位）、作物（116）、陳情類型（6）；
 * townProfileDisplay.test.ts 會逐鄉鎮檢查每個字串都有翻譯（資料換版出現新字串時測試會紅，要補這張表）。
 */
import type { TerritoryLang } from "./territoryAttributes";

type Pair = readonly [en: string, ja: string];
const pick = (p: Pair, lang: TerritoryLang): string => (lang === "en" ? p[0] : p[1]);

/** 缺值原因 m（整句比對） */
export const MISSING_REASONS: Readonly<Record<string, Pair>> = {
  來源無資料: ["No data in the source", "出典にデータなし"],
  不適用: ["Not applicable", "該当なし"],
  "連江縣 2025-01～2026-09 全期只有 1 件，視為未涵蓋": ["Lienchiang County had only 1 case from Jan 2025 to Sep 2026; treated as not covered", "連江県は2025年1月〜2026年9月に1件のみのため、対象外として扱います"],
  "件數太少（<30）": ["Too few cases (<30)", "件数が少なすぎます（30件未満）"],
  人數太少: ["Too few people", "人数が少なすぎます"],
  宅數太少: ["Too few dwellings", "住宅数が少なすぎます"],
  用戶數被遮蔽: ["Customer count withheld", "契約数が非公開"],
  電信沒有資料: ["No mobile-network data", "携帯電話データなし"],
  沒有案件: ["No cases", "案件なし"],
  "村里資料不全（總戶數涵蓋 <97%）": ["Village data incomplete (under 97% of households covered)", "村里データが不完全（総世帯の97%未満）"],
  面積太小: ["Crop area too small", "作付面積が小さすぎます"],
  "郵遞區涵蓋多個鄉鎮，用電量拆不開": ["Postal code spans several townships; electricity cannot be split", "郵便番号が複数の郷鎮にまたがり、電力量を分けられません"],
};

/** 註記 n：整句比對；含數字的句子用下面的樣板 */
export const NOTES: Readonly<Record<string, Pair>> = {
  "金門縣：投票率偏低（僅註記，不解釋）": ["Kinmen County: turnout is low (noted only, not explained)", "金門県：投票率が低い（注記のみで、理由は説明しません）"],
};

interface NoteRule { re: RegExp; en: (m: RegExpExecArray) => string; ja: (m: RegExpExecArray) => string }
const NOTE_RULES: readonly NoteRule[] = [
  {
    re: /^人數少（(\d+) 年死亡 (\d+) <(\d+)），比值波動大$/,
    en: (m) => `Few people (${m[2]} deaths in ${m[1]} years, under ${m[3]}); the ratio fluctuates widely`,
    ja: (m) => `人数が少ない（${m[1]}年間の死亡${m[2]}人、${m[3]}人未満）ため、比の変動が大きい`,
  },
  {
    re: /^兩份官方日間檔相差 ([+-]?[\d.]+) 個百分點（主值 day_a ([\d.]+)、day_b ([\d.]+)）$/,
    en: (m) => `The two official daytime files differ by ${m[1]} points (primary ${m[2]}, other file ${m[3]})`,
    ja: (m) => `公的な日中人口の2つのデータは ${m[1]} ポイントの差（主値 ${m[2]}、もう一方 ${m[3]}）`,
  },
  {
    re: /^原鄉（山地原住民占戶籍人口 (\d+)%）：山區訊號涵蓋可能影響夜間停留人數，比值僅供參考$/,
    en: (m) => `Indigenous mountain township (${m[1]}% of registered residents): patchy mountain signal coverage may affect the night-time count; treat the ratio as a rough guide`,
    ja: (m) => `山地原住民の郷（戸籍人口の${m[1]}%）：山間部の電波状況が夜間滞在人口に影響する可能性があり、比は参考値です`,
  },
];

/** 作物名稱（農業部作物別；英文用通用名，日文用日本常用名） */
export const CROPS: Readonly<Record<string, Pair>> = {
  稻: ["Rice", "稲"], 竹筍: ["Bamboo shoots", "タケノコ"], 其他葉菜: ["Other leafy vegetables", "その他の葉菜類"], 其他長期切花: ["Other perennial cut flowers", "その他の長期切り花"],
  大豆: ["Soybean", "ダイズ"], 桶柑: ["Tungkan tangerine", "桶柑（トンカン）"], 金柑: ["Kumquat", "キンカン"], 番石榴: ["Guava", "グアバ"], 落花生: ["Peanut", "ラッカセイ"],
  南瓜: ["Pumpkin", "カボチャ"], 彌猴桃: ["Kiwifruit", "キウイフルーツ"], 西瓜: ["Watermelon", "スイカ"], 蔥: ["Green onion", "ネギ"], 甘藍: ["Cabbage", "キャベツ"],
  檳榔: ["Betel nut", "ビンロウ"], 山蘇: ["Bird's-nest fern", "シマオオタニワタリ"], 油茶: ["Oil-seed camellia", "アブラツバキ"], 苗圃類: ["Nursery stock", "苗木"],
  食用玉米: ["Sweet corn", "スイートコーン"], 梨: ["Pear", "ナシ"], 茶: ["Tea", "茶"], 青皮豆: ["Green-skin soybean", "青大豆"], 海梨柑: ["Haili mandarin", "海梨柑（ハイリカン）"],
  茂谷柑: ["Murcott mandarin", "マーコット"], 柿: ["Persimmon", "カキ"], 桃: ["Peach", "モモ"], 其他混播: ["Other mixed-seed cover crops", "その他の混播作物"],
  文旦柚: ["Wendan pomelo", "文旦（ブンタン）"], 甘藷: ["Sweet potato", "サツマイモ"], 芝麻: ["Sesame", "ゴマ"], 紅豆: ["Red bean", "アズキ"], 山藥: ["Yam", "ヤマノイモ"],
  薏苡: ["Job's tears", "ハトムギ"], 草莓: ["Strawberry", "イチゴ"], 芋: ["Taro", "サトイモ"], 龍眼: ["Longan", "リュウガン"], 李: ["Plum", "スモモ"], 荔枝: ["Lychee", "ライチ"],
  花椰菜: ["Cauliflower", "カリフラワー"], 洋蔥: ["Onion", "タマネギ"], 埃及三葉草: ["Egyptian clover", "エジプトクローバー"], 其他單播: ["Other single-seed cover crops", "その他の単播作物"],
  鳳梨: ["Pineapple", "パイナップル"], 巨峰葡萄: ["Kyoho grape", "巨峰ブドウ"], 菊花: ["Chrysanthemum", "キク"], 盆花類: ["Potted flowers", "鉢花類"], 葡萄柚: ["Grapefruit", "グレープフルーツ"],
  茭白筍: ["Water bamboo", "マコモタケ"], 百香果: ["Passion fruit", "パッションフルーツ"], 蕗蕎: ["Rakkyo", "ラッキョウ"], 大芥菜: ["Mustard greens", "タカナ（大芥菜）"], 香蕉: ["Banana", "バナナ"],
  絲瓜: ["Luffa", "ヘチマ"], 梅: ["Ume plum", "ウメ"], 食用番茄: ["Tomato", "トマト"], 菱角: ["Water caltrop", "ヒシ"], 漁池: ["Fish pond", "養殖池"], 馬鈴薯: ["Potato", "ジャガイモ"],
  不結球白菜: ["Non-heading Chinese cabbage", "不結球ハクサイ"], 萵苣: ["Lettuce", "レタス"], 其他短期牧草: ["Other short-term forage", "その他の短期牧草"], 柳橙: ["Sweet orange", "オレンジ"],
  硬質玉米: ["Field corn", "硬質トウモロコシ"], 蒜頭: ["Garlic", "ニンニク"], 採種用蔬菜: ["Seed vegetables", "採種用野菜"], 蘋果: ["Apple", "リンゴ"], 椪柑: ["Ponkan mandarin", "ポンカン"],
  改良種芒果: ["Improved-variety mango", "改良種マンゴー"], 愛玉子: ["Aiyu jelly fig", "オーギョーチ（愛玉子）"], 蓮霧: ["Wax apple", "レンブ"], 毛豆: ["Edamame", "エダマメ"],
  可可椰子: ["Coconut", "ココヤシ"], 休閒面積: ["Fallow area", "休耕地"], 檸檬: ["Lemon", "レモン"], 茄子: ["Eggplant", "ナス"], 黃秋葵: ["Okra", "オクラ"],
  "鵲豆(肉豆)": ["Hyacinth bean", "フジマメ"], 皇帝豆: ["Lima bean", "ライマメ"], 紅龍果: ["Red dragon fruit", "赤ドラゴンフルーツ"], 本地種芒果: ["Native-variety mango", "在来種マンゴー"],
  咖啡: ["Coffee", "コーヒー"], 粟: ["Foxtail millet", "アワ"], "番荔枝(大目種)": ["Sugar apple (large-eye variety)", "バンレイシ（大目種）"], 荖葉: ["Betel leaf", "キンマの葉"],
  蘿蔔: ["Radish", "ダイコン"], 酪梨: ["Avocado", "アボカド"], 冬瓜: ["Winter melon", "トウガン"], "番荔枝(鳳梨釋迦)": ["Atemoya (pineapple sugar apple)", "アテモヤ"],
  其他長期牧草: ["Other perennial forage", "その他の長期牧草"], 金針菜: ["Daylily buds", "ホンカンゾウ（金針菜）"], 其他豆類: ["Other beans", "その他の豆類"], 洛神葵: ["Roselle", "ローゼル"],
  蕎麥: ["Buckwheat", "ソバ"], 狼尾草: ["Napier grass", "ナピアグラス"], 洋香瓜: ["Cantaloupe", "メロン"], 越瓜: ["Oriental pickling melon", "シロウリ"],
  其他短期切花: ["Other short-term cut flowers", "その他の短期切り花"], 其他莖菜: ["Other stem vegetables", "その他の茎菜類"], 香瓜: ["Oriental melon", "マクワウリ"],
  加工番茄: ["Processing tomato", "加工用トマト"], 苦瓜: ["Bitter melon", "ニガウリ"], 棗: ["Jujube", "ナツメ"], 青花菜: ["Broccoli", "ブロッコリー"], 菠菜: ["Spinach", "ホウレンソウ"],
  番荔枝: ["Sugar apple", "バンレイシ"], 向日葵: ["Sunflower", "ヒマワリ"], 蕹菜: ["Water spinach", "ヨウサイ（空心菜）"], 芥藍: ["Chinese kale", "カイラン"], 青蒜: ["Green garlic", "葉ニンニク"],
  其他柑桔: ["Other citrus", "その他の柑橘類"], 小麥: ["Wheat", "コムギ"], 枇杷: ["Loquat", "ビワ"], 麥門冬: ["Dwarf lilyturf", "ジャノヒゲ（麦門冬）"], 除蟲菊: ["Pyrethrum", "除虫菊"],
  木瓜: ["Papaya", "パパイヤ"], 蔥頭: ["Shallot", "分葱（エシャロット）"],
};

/** 公害陳情類型（環境部「感覺群」六類） */
export const COMPLAINT_TYPES: Readonly<Record<string, Pair>> = {
  髒: ["Dirt and litter", "汚れ・ごみ"], 臭: ["Odor", "悪臭"], 吵: ["Noise", "騒音"], 煙霧空氣: ["Smoke and air", "煙・大気"], 水: ["Water", "水質"], 其他: ["Other", "その他"],
};

/** 居民做哪一行：最大行業名稱（鄉鎮檔案主表只有中文名；圖表資料的 labels.industry 另有同一份，測試比對一致） */
export const INDUSTRY_NAMES: Readonly<Record<string, Pair>> = {
  "農林漁牧業": ["Agriculture, forestry, fishing", "農林水産業"],
  "製造業": ["Manufacturing", "製造業"],
  "營建工程業": ["Construction", "建設業"],
  "批發及零售業": ["Wholesale and retail", "卸売・小売業"],
  "運輸及倉儲業": ["Transport and storage", "運輸・倉庫業"],
  "住宿及餐飲業": ["Accommodation and food service", "宿泊・飲食サービス業"],
  "金融及保險業": ["Finance and insurance", "金融・保険業"],
  "公共行政及國防": ["Public administration and defence", "公務・国防"],
  "教育業": ["Education", "教育"],
  "醫療保健及社會工作": ["Health care and social work", "医療・社会福祉"],
  "工業其他（礦業、水電等）": ["Other industry (mining, utilities, etc.)", "その他工業（鉱業・電気水道等）"],
  "其他服務業（含資訊、不動產、專業等）": ["Other services (information, real estate, professional, etc.)", "その他サービス業（情報・不動産・専門等）"],
};

type Table = Readonly<Record<string, Pair>>;
const lookup = (t: Table, zh: string, lang: TerritoryLang | "zh-TW"): string => (lang === "zh-TW" || !t[zh] ? zh : pick(t[zh]!, lang));

/** 第 2 批起，缺值原因 m 與註記 n 的三語由資料端提供（_schema.aspects2_text）；先查它，沒有再用前端表 */
type DataText = Record<string, { en: string; ja: string } | readonly [string, string]>;
export interface Aspects2Text { m?: DataText; n?: DataText }
/** 第 8 批甲新增的條目寫成 [en, ja]，之前的是 {en, ja}：兩種都收 */
const fromData = (tbl: Record<string, { en: string; ja: string } | readonly [string, string]> | undefined, zh: string, lang: TerritoryLang | "zh-TW"): string | null => {
  const e = tbl?.[zh];
  if (!e || lang === "zh-TW") return null;
  const [en, ja] = "en" in e ? [e.en, e.ja] : e;
  return lang === "en" ? en : ja;
};
export const trMissing = (zh: string, lang: TerritoryLang | "zh-TW", extra?: Aspects2Text): string => fromData(extra?.m, zh, lang) ?? lookup(MISSING_REASONS, zh, lang);
export const trCrop = (zh: string, lang: TerritoryLang | "zh-TW"): string => lookup(CROPS, zh, lang);
export const trComplaint = (zh: string, lang: TerritoryLang | "zh-TW"): string => lookup(COMPLAINT_TYPES, zh, lang);
export function trNote(zh: string, lang: TerritoryLang | "zh-TW", extra?: Aspects2Text): string {
  if (lang === "zh-TW") return zh;
  const d = fromData(extra?.n, zh, lang);
  if (d) return d;
  if (NOTES[zh]) return pick(NOTES[zh]!, lang);
  for (const r of NOTE_RULES) {
    const m = r.re.exec(zh);
    if (m) return lang === "en" ? r.en(m) : r.ja(m);
  }
  return zh;
}
export const trIndustry = (zh: string, lang: TerritoryLang | "zh-TW"): string => lookup(INDUSTRY_NAMES, zh, lang);
