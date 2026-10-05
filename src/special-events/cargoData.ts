/**
 * Local research model for the cargo Gantt view.  Places are manually chosen
 * regional representatives (0.1-degree precision), never ports or live cargo
 * positions.  Dates are source/calendar context, not observed trajectories.
 */
export interface CargoPlace { id: string; label: string; coordinates: [number, number]; precisionNote: string; }
export interface CargoSegment {
  id: string; label: string; kind: "sea" | "road" | "storage" | "service" | "race" | "unknown";
  timing: "calendar" | "window" | "approximate" | "report" | "undated";
  start: string | null; end: string | null; displayStart: string | null; displayEnd: string | null;
  status: "planned" | "reported" | "unknown"; from: string | null; to: string | null;
  note: string; sourceUrl: string; sourcePublishedAt: string; calendarSourceUrl?: string;
}
export interface CargoRow { id: string; label: string; identity: "official-number" | "context-alias" | "unidentified"; summary: string; segments: CargoSegment[]; }
export interface CargoView { id: string; title: string; start: string; end: string; initialDate: string; description: string; rows: CargoRow[]; sourceUrl: string; sourcePublishedAt: string; }

const source2025 = "https://www.astonmartinf1.com/en-GB/news/feature/setting-sail-the-sea-freight-operation-supporting-our-2025-season";
const source2026 = "https://www.astonmartinf1.com/en-GB/news/feature/shipping-to-sepang";
const calendar2025 = "https://www.formula1.com/en/racing/2025";
const calendar2026 = "https://www.formula1.com/en/racing/2026";
const planned = "planned" as const;
const reported = "reported" as const;
const region = "手動地區代表點，約 0.1 度；不是港口、裝卸站、賽道或貨物實測位置。";

const placeSeeds: Array<[string, string, [number, number]]> = [
  ["mexico", "墨西哥地區", [-99.1, 19.4]], ["china", "中國・上海地區", [121.5, 31.2]], ["miami", "美國・邁阿密地區", [-80.2, 25.8]], ["montreal", "加拿大・蒙特婁地區", [-73.6, 45.5]],
  ["uk", "英國・Silverstone 地區", [-1.0, 52.1]], ["qatar", "卡達地區", [51.5, 25.3]], ["australia", "澳洲・墨爾本地區", [144.9, -37.8]], ["abudhabi", "阿拉伯聯合大公國・阿布達比地區", [54.4, 24.5]],
  ["bahrain", "巴林地區", [50.5, 26.0]], ["azerbaijan", "亞塞拜然・巴庫地區", [49.9, 40.4]], ["japan", "日本・鈴鹿地區", [136.5, 34.8]], ["brazil", "巴西・聖保羅地區", [-46.6, -23.6]],
  ["saudi", "沙烏地阿拉伯・吉達地區", [39.2, 21.5]], ["monaco", "摩納哥地區", [7.4, 43.7]], ["austria", "奧地利・Spielberg 地區", [14.8, 47.2]], ["hungary", "匈牙利・布達佩斯地區", [19.0, 47.5]],
  ["italy", "義大利・Monza 地區", [9.3, 45.6]], ["vegas", "美國・拉斯維加斯地區", [-115.2, 36.2]], ["imola", "義大利・Imola 地區", [11.7, 44.4]], ["spain", "西班牙・巴塞隆納地區", [2.2, 41.4]],
  ["britain", "英國・Silverstone 賽事地區", [-1.0, 52.1]], ["belgium", "比利時・Spa 地區", [5.9, 50.4]], ["netherlands", "荷蘭・Zandvoort 地區", [4.5, 52.4]], ["malaysia", "馬來西亞・雪邦地區", [101.7, 2.8]],
  ["singapore", "新加坡地區", [103.8, 1.4]], ["madrid", "西班牙・馬德里地區", [-3.7, 40.4]],
];

export const cargoPlaces: CargoPlace[] = placeSeeds.map(([id, label, coordinates]) => ({ id, label, coordinates, precisionNote: region }));

function segment(id: string, label: string, kind: CargoSegment["kind"], timing: CargoSegment["timing"], start: string | null, end: string | null, displayStart: string | null, displayEnd: string | null, status: CargoSegment["status"], from: string | null, to: string | null, note: string, sourceUrl: string, sourcePublishedAt: string): CargoSegment {
  const calendarSourceUrl = kind === "race" ? (start?.startsWith("2025") ? calendar2025 : calendar2026) : undefined;
  return { id, label, kind, timing, start, end, displayStart, displayEnd, status, from, to, note, sourceUrl, sourcePublishedAt, calendarSourceUrl };
}
function race(row: string, id: string, label: string, start: string, end: string, place: string): CargoSegment {
  return segment(`${row}-${id}`, label, "race", "calendar", start, end, start, end, planned, place, place, "官方 2025 賽程日期；此列是設備支援計畫，不是設備已到場的實績。", source2025, "2025-01-06");
}
function window(row: string, id: string, label: string, from: string | null, to: string | null, displayStart: string, displayEnd: string): CargoSegment {
  return segment(`${row}-${id}`, label, "unknown", "window", null, null, displayStart, displayEnd, planned, from, to, "此為已知賽事／公告之間推定的展示窗口，不是實際運輸工期或已知啟訖界限；運具與日期未公開。", source2025, "2025-01-06");
}

export const cargoViews: CargoView[] = [
  {
    id: "amr-2025-planned-sets", title: "2025 官方六套設備規劃", start: "2025-01-01", end: "2025-09-15", initialDate: "2025-06-01",
    description: "Aston Martin 於 2025-01-06 說明的原始規劃；不是實際軌跡或完工紀錄。未公布運輸日者只標示展示用的可能範圍或順序。", sourceUrl: source2025, sourcePublishedAt: "2025-01-06",
    rows: [
      { id: "set-1", label: "Set 1 設備組", identity: "official-number", summary: "墨西哥 2024 → 中國 → 邁阿密 → 蒙特婁 → 英國保養。", segments: [
        segment("set-1-mexico-china", "墨西哥 2024 → 中國", "sea", "undated", null, null, null, null, planned, "mexico", "china", "官方稱正前往中國且為慢船；未公布啟運或抵達日期。", source2025, "2025-01-06"),
        segment("set-1-china-storage", "中國儲存", "storage", "undated", null, null, null, null, planned, "china", "china", "官方稱會短暫儲存，但未公布日期或設施。", source2025, "2025-01-06"), race("set-1", "china", "中國大獎賽", "2025-03-21", "2025-03-23", "china"),
        window("set-1", "china-miami", "中國 → 邁阿密", "china", "miami", "2025-03-24", "2025-05-02"), race("set-1", "miami", "邁阿密大獎賽", "2025-05-02", "2025-05-04", "miami"),
        window("set-1", "miami-montreal", "邁阿密 → 蒙特婁", "miami", "montreal", "2025-05-05", "2025-06-13"), race("set-1", "montreal", "加拿大大獎賽", "2025-06-13", "2025-06-15", "montreal"),
        segment("set-1-montreal-uk", "蒙特婁 → 英國", "unknown", "undated", null, null, null, null, planned, "montreal", "uk", "官方稱賽後帶回英國保養；運具與日期未公開。", source2025, "2025-01-06"), segment("set-1-uk-service", "英國保養", "service", "undated", null, null, null, null, planned, "uk", "uk", "官方說之後帶回英國保養；日期未公開。", source2025, "2025-01-06"),
      ] },
      { id: "set-2", label: "Set 2 設備組", identity: "official-number", summary: "卡達 2024 → 澳洲 → 英國保養。", segments: [
        segment("set-2-qatar-australia", "卡達 2024 → 澳洲", "sea", "undated", null, null, null, null, planned, "qatar", "australia", "官方稱在海上且航程合理長；未公布運輸日期。", source2025, "2025-01-06"), race("set-2", "australia", "澳洲大獎賽", "2025-03-14", "2025-03-16", "australia"), segment("set-2-australia-uk", "澳洲 → 英國", "unknown", "undated", null, null, null, null, planned, "australia", "uk", "官方規劃賽後回英國保養；運具與日期未公開。", source2025, "2025-01-06"), segment("set-2-uk-service", "英國保養", "service", "undated", null, null, null, null, planned, "uk", "uk", "官方規劃賽後回英國保養；日期未公開。", source2025, "2025-01-06"),
      ] },
      { id: "set-3", label: "Set 3 設備組", identity: "official-number", summary: "阿布達比 2024 → 巴林儲存／測試／賽事 → 英國保養。", segments: [
        segment("set-3-abudhabi-bahrain", "阿布達比 2024 → 巴林", "unknown", "undated", null, null, null, null, planned, "abudhabi", "bahrain", "官方稱移動距離不遠；運具與日期未公開。", source2025, "2025-01-06"), segment("set-3-bahrain-storage", "巴林儲存", "storage", "undated", null, null, null, null, planned, "bahrain", "bahrain", "官方稱會在巴林儲存；日期未公開。", source2025, "2025-01-06"), race("set-3", "bahrain-test", "巴林季前測試", "2025-02-26", "2025-02-28", "bahrain"), race("set-3", "bahrain", "巴林大獎賽", "2025-04-11", "2025-04-13", "bahrain"), segment("set-3-bahrain-uk", "巴林 → 英國", "unknown", "undated", null, null, null, null, planned, "bahrain", "uk", "官方規劃賽後回英國保養；運具與日期未公開。", source2025, "2025-01-06"), segment("set-3-uk-service", "英國保養", "service", "undated", null, null, null, null, planned, "uk", "uk", "官方規劃賽後英國保養；後段外站細節尚未公布。", source2025, "2025-01-06"),
      ] },
      { id: "set-4", label: "Set 4 設備組", identity: "official-number", summary: "亞塞拜然 2024 → 英國保養 → 日本 → 英國。", segments: [
        segment("set-4-azerbaijan-uk", "亞塞拜然 2024 → 英國", "unknown", "undated", null, null, null, null, planned, "azerbaijan", "uk", "官方稱很快自亞塞拜然回到英國；運具與日期未公開。", source2025, "2025-01-06"), segment("set-4-uk-service", "英國保養與裝載", "service", "undated", null, null, null, null, planned, "uk", "uk", "官方稱已完成保養與裝載，於冬休前再度啟程；未公布日期。", source2025, "2025-01-06"), segment("set-4-uk-japan", "英國 → 日本", "unknown", "undated", null, null, null, null, planned, "uk", "japan", "官方只說已前往日本；運具與日期未公開。", source2025, "2025-01-06"), race("set-4", "japan", "日本大獎賽", "2025-04-04", "2025-04-06", "japan"), segment("set-4-japan-uk", "日本 → 英國", "unknown", "undated", null, null, null, null, planned, "japan", "uk", "官方稱日本站後回英國；運具與日期未公開。", source2025, "2025-01-06"),
      ] },
      { id: "set-5", label: "Set 5 設備組", identity: "official-number", summary: "巴西 2024 → 英國保養 → 沙烏地 → 英國 → 摩納哥／奧地利／匈牙利／義大利。", segments: [
        segment("set-5-brazil-uk", "巴西 2024 → 英國", "unknown", "undated", null, null, null, null, planned, "brazil", "uk", "官方稱正在回英國，未指明運具或日期。", source2025, "2025-01-06"), segment("set-5-uk-service", "英國整備／保養", "service", "undated", null, null, null, null, planned, "uk", "uk", "官方稱抵達即準備沙烏地；日期未公開。", source2025, "2025-01-06"), window("set-5", "uk-saudi", "英國 → 沙烏地", "uk", "saudi", "2025-01-06", "2025-04-18"), race("set-5", "saudi", "沙烏地大獎賽", "2025-04-18", "2025-04-20", "saudi"), window("set-5", "saudi-uk", "沙烏地 → 英國", "saudi", "uk", "2025-04-21", "2025-05-23"), race("set-5", "monaco", "摩納哥大獎賽", "2025-05-23", "2025-05-25", "monaco"), race("set-5", "austria", "奧地利大獎賽", "2025-06-27", "2025-06-29", "austria"), race("set-5", "hungary", "匈牙利大獎賽", "2025-08-01", "2025-08-03", "hungary"), race("set-5", "italy", "義大利大獎賽", "2025-09-05", "2025-09-07", "italy"),
      ] },
      { id: "set-6", label: "Set 6 設備組", identity: "official-number", summary: "拉斯維加斯 2024 → 英國 → Imola／西班牙／英國／比利時／荷蘭。", segments: [
        segment("set-6-vegas-uk", "拉斯維加斯 2024 → 英國", "unknown", "undated", null, null, null, null, planned, "vegas", "uk", "官方稱正回英國、稍晚於一月抵達；運具及實際日期未公開。", source2025, "2025-01-06"), segment("set-6-uk-prepare", "英國整備", "service", "undated", null, null, null, null, planned, "uk", "uk", "官方說將為首場歐洲賽 Imola 準備；日期未公開。", source2025, "2025-01-06"), window("set-6", "uk-imola", "英國 → Imola", "uk", "imola", "2025-01-06", "2025-05-16"), race("set-6", "imola", "Imola 大獎賽", "2025-05-16", "2025-05-18", "imola"), race("set-6", "spain", "西班牙大獎賽", "2025-05-30", "2025-06-01", "spain"), race("set-6", "britain", "英國大獎賽", "2025-07-04", "2025-07-06", "britain"), race("set-6", "belgium", "比利時大獎賽", "2025-07-25", "2025-07-27", "belgium"), race("set-6", "netherlands", "荷蘭大獎賽", "2025-08-29", "2025-08-31", "netherlands"),
      ] },
    ],
  },
  {
    id: "amr-2026-reported-context", title: "2026 已報導的來源地脈絡", start: "2026-07-01", end: "2026-12-10", initialDate: "2026-09-28",
    description: "2026-09-28 的回顧報導只以來源地描述部分設備；不能對應到 2025 的 Set 編號。第六套的調度細節尚未公開。", sourceUrl: source2026, sourcePublishedAt: "2026-09-28",
    rows: [
      { id: "bahrain-context", label: "巴林設備組", identity: "context-alias", summary: "巴林待命後由未知港口轉運，8/24 海運約兩週至馬來西亞，再支援雪邦。", segments: [
        segment("bahrain-context-standby", "巴林待命／持有", "storage", "undated", null, null, null, null, reported, "bahrain", "bahrain", "報導稱設備自季前測試後在巴林閒置數月；未公開可供甘特標示的起訖日。", source2026, "2026-09-28"),
        segment("bahrain-context-road-port", "巴林 → 未知核准港口", "road", "undated", null, null, null, null, reported, "bahrain", null, "報導確認由巴林卡車運往靠近伊朗的核准港口；港名與陸運日期未公開。", source2026, "2026-09-28"),
        segment("bahrain-context-sea", "海運至馬來西亞", "sea", "approximate", "2026-08-24", null, "2026-08-24", "2026-09-07", reported, null, "malaysia", "官方稱 8/24 離港並耗時約兩週；displayEnd 是約 14 天的視覺推算，不是觀測到的抵達日期。", source2026, "2026-09-28"),
        segment("bahrain-context-sepang", "雪邦／巴林大獎賽", "race", "calendar", "2026-10-02", "2026-10-04", "2026-10-02", "2026-10-04", planned, "malaysia", "malaysia", "官方 2026 賽程日期；這不表示設備在整個賽前期間駐留於雪邦。", source2026, "2026-09-28"),
      ] },
      { id: "singapore-context", label: "新加坡設備組", identity: "context-alias", summary: "英國已發運的新加坡設備組；之後規劃由新加坡支援卡達。", segments: [
        segment("singapore-context-uk-shipped", "英國 → 新加坡", "unknown", "undated", null, null, null, null, reported, "uk", "singapore", "報導稱該組已自英國裝載並發運；未公開運具與日期。", source2026, "2026-09-28"),
        segment("singapore-context-race", "新加坡大獎賽", "race", "calendar", "2026-10-09", "2026-10-11", "2026-10-09", "2026-10-11", planned, "singapore", "singapore", "官方 2026 賽程日期；非駐留主張。", source2026, "2026-09-28"),
        segment("singapore-context-qatar", "新加坡 → 卡達（計畫）", "unknown", "window", null, null, "2026-10-12", "2026-11-27", planned, "singapore", "qatar", "賽後至卡達賽前的可發生窗口，不是實際運輸工期；官方明說當時的計畫是移往卡達。", source2026, "2026-09-28"),
        segment("singapore-context-qatar-race", "卡達大獎賽", "race", "calendar", "2026-11-27", "2026-11-29", "2026-11-27", "2026-11-29", planned, "qatar", "qatar", "官方 2026 賽程日期；設備支援為計畫。", source2026, "2026-09-28"),
      ] },
      { id: "madrid-context", label: "馬德里設備組", identity: "context-alias", summary: "馬德里後直接寄往巴西；9/28 已報導發運，在途日期未公開。", segments: [
        segment("madrid-context-race", "馬德里大獎賽", "race", "calendar", "2026-09-11", "2026-09-13", "2026-09-11", "2026-09-13", reported, "madrid", "madrid", "官方 2026 賽程日期。", source2026, "2026-09-28"),
        segment("madrid-context-brazil", "馬德里 → 巴西", "unknown", "window", null, null, "2026-09-14", "2026-11-06", reported, "madrid", "brazil", "9/28 報導已直接寄往巴西；此為展示用的賽後至賽前可能範圍，不是已知實際上下界或運輸工期。", source2026, "2026-09-28"),
        segment("madrid-context-brazil-race", "聖保羅大獎賽", "race", "calendar", "2026-11-06", "2026-11-08", "2026-11-06", "2026-11-08", planned, "brazil", "brazil", "官方 2026 賽程日期；設備支援仍屬計畫。", source2026, "2026-09-28"),
      ] },
      { id: "monza-context", label: "蒙扎設備組", identity: "context-alias", summary: "蒙扎後赴墨西哥；9/28 報導仍在途中，實際日期未公開。", segments: [
        segment("monza-context-race", "義大利大獎賽", "race", "calendar", "2026-09-04", "2026-09-06", "2026-09-04", "2026-09-06", reported, "italy", "italy", "官方 2026 賽程日期。", source2026, "2026-09-28"),
        segment("monza-context-mexico", "義大利 → 墨西哥", "unknown", "window", null, null, "2026-09-07", "2026-10-30", reported, "italy", "mexico", "9/28 報導稱義大利站設備正在前往墨西哥；此為展示用的賽事間可能範圍，不是已知實際上下界或運輸工期。", source2026, "2026-09-28"),
        segment("monza-context-mexico-race", "墨西哥大獎賽", "race", "calendar", "2026-10-30", "2026-11-01", "2026-10-30", "2026-11-01", planned, "mexico", "mexico", "官方 2026 賽程日期；設備支援仍屬計畫。", source2026, "2026-09-28"),
      ] },
      { id: "azerbaijan-context", label: "亞塞拜然設備組", identity: "context-alias", summary: "亞塞拜然持有至最後時機，規劃支援阿布達比。", segments: [
        segment("azerbaijan-context-hold", "亞塞拜然持有", "storage", "undated", null, null, null, null, reported, "azerbaijan", "azerbaijan", "官方說盡可能留在亞塞拜然；未公開持有起訖日期。", source2026, "2026-09-28"),
        segment("azerbaijan-context-abudhabi", "亞塞拜然 → 阿布達比（計畫）", "unknown", "window", null, null, "2026-09-27", "2026-12-04", planned, "azerbaijan", "abudhabi", "報導時的規劃是移往阿布達比；此為展示用的賽後至賽前可能範圍，不是已知實際上下界或運輸工期。", source2026, "2026-09-28"),
        segment("azerbaijan-context-abudhabi-race", "阿布達比大獎賽", "race", "calendar", "2026-12-04", "2026-12-06", "2026-12-04", "2026-12-06", planned, "abudhabi", "abudhabi", "官方 2026 賽程日期；設備支援為計畫。", source2026, "2026-09-28"),
      ] },
      { id: "unidentified-sixth", label: "第六套：未公開", identity: "unidentified", summary: "官方確認共六套，但本報導不足以辨識第六套的來源地或行程。", segments: [
        segment("unidentified-sixth-report", "確認共有六套", "unknown", "report", "2026-09-28", "2026-09-28", "2026-09-28", "2026-09-28", reported, null, null, "報導確認共有六套相同設備；此列不推定位置、運具或對應到任何 2025 Set。", source2026, "2026-09-28"),
      ] },
    ],
  },
];
