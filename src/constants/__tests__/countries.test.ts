import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ALL_PRESETS } from "../../map/cameraPresets";
import { COUNTRIES, countryDef, countryForPoint, countryForViewer, isCountryCode, visibleCountries } from "../countries";
import { GENERATED_PATH, readGenerated } from "./countriesCodegen";

const ROOT = join(__dirname, "..", "..", "..");

describe("countries.generated.ts（正本：pulse-data countries/countries.json）", () => {
  const text = readFileSync(join(ROOT, GENERATED_PATH), "utf8");

  it("產生檔沒被手改：標記間 JSON 的雜湊等於檔頭 payload-sha256", () => {
    const { payload, payloadSha, computedSha } = readGenerated(text);
    expect(payloadSha, "檔頭缺 payload-sha256").toBeDefined();
    expect(computedSha, "countries.generated.ts 被手改了：改 pulse-data 正本後重跑 scripts/countries/gen-countries.ts").toBe(payloadSha);
    expect(Array.isArray(JSON.parse(payload))).toBe(true);
  });


  it("TW 鏡頭等於 cameraPresets 的「全台總覽」", () => {
    const overview = ALL_PRESETS.find((preset) => preset.id === "overview")!;
    expect(countryDef("TW").camera).toEqual({ center: overview.center, zoom: overview.zoom, pitch: overview.pitch, bearing: overview.bearing });
  });
});

describe("countries", () => {
  it("國碼與 chip 一致、bbox 都是合法矩形", () => {
    for (const country of COUNTRIES) {
      expect(country.chip).toBe(country.code);
      expect(country.labelKey).toBe(`country.${country.code}`);
      for (const [west, south, east, north] of country.bboxes) {
        expect(west).toBeLessThan(east);
        expect(south).toBeLessThan(north);
      }
    }
    expect(isCountryCode("JP")).toBe(true);
    expect(isCountryCode("jp")).toBe(false);
  });

  it("每國 timeZone 都是合法 IANA 名稱，CA 列出多時區", () => {
    const supported = typeof Intl.supportedValuesOf === "function" ? new Set(Intl.supportedValuesOf("timeZone")) : null;
    const valid = (tz: string) => {
      if (supported?.has(tz)) return true;
      try { new Intl.DateTimeFormat("en", { timeZone: tz }); return true; } catch { return false; }
    };
    for (const country of COUNTRIES) {
      expect(valid(country.timeZone), `${country.code} ${country.timeZone}`).toBe(true);
      for (const tz of country.timeZones ?? []) expect(valid(tz), `${country.code} ${tz}`).toBe(true);
      if (country.timeZones) expect(country.timeZones).toContain(country.timeZone);
    }
    const byCode = Object.fromEntries(COUNTRIES.map((c) => [c.code, c.timeZone]));
    expect(byCode).toMatchObject({ TW: "Asia/Taipei", JP: "Asia/Tokyo", KR: "Asia/Seoul", GB: "Europe/London", IE: "Europe/Dublin", FR: "Europe/Paris", PH: "Asia/Manila", VN: "Asia/Ho_Chi_Minh", TH: "Asia/Bangkok", CN: "Asia/Shanghai", CA: "America/Toronto" });
    expect(COUNTRIES.find((c) => c.code === "CA")!.timeZones).toHaveLength(6);
  });

  it.each([
    ["台北", 121.53, 25.05, "TW"],
    ["金門", 118.3, 24.45, "TW"],
    ["馬祖", 119.95, 26.15, "TW"],
    ["澎湖", 119.57, 23.57, "TW"],
    ["蘭嶼", 121.55, 22.05, "TW"],
    ["小金門", 118.25, 24.43, "TW"],
    ["東引", 120.49, 26.37, "TW"],
    ["東京", 139.77, 35.68, "JP"],
    ["大阪", 135.5, 34.69, "JP"],
    ["札幌", 141.35, 43.06, "JP"],
    ["福岡", 130.4, 33.59, "JP"],
    ["那霸", 127.68, 26.21, "JP"],
    ["與那國", 123.0, 24.47, "JP"],
    ["石垣", 124.16, 24.34, "JP"],
    ["巴黎", 2.35, 48.86, "FR"],
    ["馬賽", 5.37, 43.3, "FR"],
    ["阿雅克肖", 8.74, 41.93, "FR"],
    ["史特拉斯堡", 7.75, 48.58, "FR"],
    ["里爾", 3.06, 50.63, "FR"],
    ["敦克爾克", 2.37, 51.03, "FR"],
    ["梅斯", 6.18, 49.12, "FR"],
    ["牟羅茲", 7.34, 47.75, "FR"],
    ["貝爾福", 6.86, 47.64, "FR"],
    ["安錫", 6.13, 45.9, "FR"],
    ["尼斯", 7.26, 43.7, "FR"],
    ["佩皮尼昂", 2.9, 42.7, "FR"],
    ["波爾多", -0.58, 44.84, "FR"],
    ["布雷斯特", -4.49, 48.39, "FR"],
    ["巴斯蒂亞", 9.45, 42.7, "FR"],
    ["倫敦", -0.13, 51.51, "GB"],
    ["多佛", 1.31, 51.13, "GB"],
    ["愛丁堡", -3.19, 55.95, "GB"],
    ["格拉斯哥", -4.25, 55.86, "GB"],
    ["卡地夫", -3.18, 51.48, "GB"],
    ["聖戴維斯", -5.27, 51.88, "GB"],
    ["貝爾法斯特", -5.93, 54.6, "GB"],
    ["Derry／Londonderry", -7.32, 55.0, "GB"],
    ["Strabane", -7.46, 54.83, "GB"],
    ["Enniskillen", -7.64, 54.34, "GB"],
    ["Armagh", -6.654, 54.349, "GB"],
    ["Newry", -6.34, 54.18, "GB"],
    ["Lerwick（Shetland）", -1.15, 60.15, "GB"],
    ["Kirkwall（Orkney）", -2.96, 58.98, "GB"],
    ["Stornoway（外赫布里底）", -6.39, 58.21, "GB"],
    ["Penzance", -5.54, 50.12, "GB"],
    ["St Mary's（Scilly）", -6.3, 49.92, "GB"],
    ["Carlisle", -2.93, 54.89, "GB"],
    ["加萊（英法海峽對岸仍判法國）", 1.86, 50.95, "FR"],
    ["布洛涅", 1.61, 50.73, "FR"],
    ["首爾", 126.98, 37.57, "KR"],
    ["釜山", 129.07, 35.18, "KR"],
    ["濟州", 126.53, 33.5, "KR"],
    ["西歸浦", 126.56, 33.25, "KR"],
    ["江陵", 128.88, 37.75, "KR"],
    ["木浦", 126.39, 34.81, "KR"],
    ["仁川", 126.7, 37.46, "KR"],
    ["大邱", 128.6, 35.87, "KR"],
    ["光州", 126.85, 35.16, "KR"],
    ["巨濟", 128.62, 34.88, "KR"],
    ["束草", 128.59, 38.2, "KR"],
    ["坡州汶山", 126.78, 37.86, "KR"],
    ["鐵原", 127.31, 38.15, "KR"],
    ["白翎島", 124.68, 37.95, "KR"],
    ["鬱陵島", 130.9, 37.5, "KR"],
    ["獨島", 131.87, 37.24, "KR"],
    ["對馬（嚴原）", 129.29, 34.2, "JP"],
    ["對馬（比田勝）", 129.48, 34.65, "JP"],
    ["溫哥華", -123.12, 49.28, "CA"],
    ["維多利亞", -123.37, 48.43, "CA"],
    ["Prince Rupert", -130.32, 54.31, "CA"],
    ["白馬市", -135.05, 60.72, "CA"],
    ["卡加利", -114.07, 51.05, "CA"],
    ["艾德蒙頓", -113.49, 53.55, "CA"],
    ["溫尼伯", -97.14, 49.9, "CA"],
    ["雷灣", -89.25, 48.38, "CA"],
    ["薩德伯里", -80.99, 46.49, "CA"],
    ["多倫多", -79.38, 43.65, "CA"],
    ["倫敦（安大略）", -81.25, 42.98, "CA"],
    ["尼加拉瀑布（加）", -79.08, 43.09, "CA"],
    ["京士頓", -76.48, 44.23, "CA"],
    ["渥太華", -75.7, 45.42, "CA"],
    ["蒙特婁", -73.57, 45.5, "CA"],
    ["魁北克市", -71.21, 46.81, "CA"],
    ["弗雷德里克頓", -66.64, 45.96, "CA"],
    ["哈利法克斯", -63.57, 44.65, "CA"],
    ["夏洛特敦", -63.13, 46.24, "CA"],
    ["聖約翰斯（紐芬蘭）", -52.71, 47.56, "CA"],
    ["伊魁特", -68.52, 63.75, "CA"],
    ["耶洛奈夫", -114.37, 62.45, "CA"],
    ["都柏林", -6.26, 53.35, "IE"],
    ["Cork", -8.47, 51.9, "IE"],
    ["Galway", -9.05, 53.27, "IE"],
    ["Limerick", -8.63, 52.66, "IE"],
    ["Waterford", -7.11, 52.26, "IE"],
    ["Sligo", -8.47, 54.27, "IE"],
    ["Dundalk", -6.4, 54.0, "IE"],
    ["Carlingford", -6.19, 54.04, "IE"],
    ["Castleblayney", -6.74, 54.12, "IE"],
    ["Monaghan", -6.97, 54.25, "IE"],
    ["Clones", -7.23, 54.18, "IE"],
    ["Ballyshannon", -8.19, 54.5, "IE"],
    ["Donegal", -8.11, 54.65, "IE"],
    ["Letterkenny", -7.73, 54.95, "IE"],
    ["Lifford", -7.48, 54.83, "IE"],
    ["Buncrana", -7.45, 55.13, "IE"],
    ["Moville", -7.04, 55.19, "IE"],
    ["Malin Head", -7.37, 55.38, "IE"],
    ["Tory 島", -8.23, 55.26, "IE"],
    ["Achill 島", -10.0, 53.96, "IE"],
    ["Inis Mór（Aran）", -9.71, 53.12, "IE"],
    ["Mizen Head", -9.82, 51.45, "IE"],
    // 菲律賓（2026-11-13 第 0–1 波；FRONTEND_SPEC 城市樣本）
    ["Manila", 120.9842, 14.5995, "PH"],
    ["Cebu City", 123.8854, 10.3157, "PH"],
    ["Davao City", 125.6128, 7.0731, "PH"],
    ["Basco（Batanes）", 121.9702, 20.4487, "PH"],
    ["Itbayat", 121.8418, 20.7867, "PH"],
    ["Jolo（Sulu）", 121.0019, 6.0535, "PH"],
    ["Bongao（Tawi-Tawi）", 119.7731, 5.0292, "PH"],
    ["Puerto Princesa", 118.7384, 9.7392, "PH"],
    ["Balabac", 117.05, 7.98, "PH"],
    ["Taganak（Turtle Islands）", 118.31, 6.08, "PH"],
    ["Mapun", 118.52, 6.98, "PH"],
    ["Sibutu", 119.45, 4.76, "PH"],
    ["Balut 島", 125.38, 5.4, "PH"],
    ["Laoag", 120.59, 18.2, "PH"],
    ["Catarman", 124.64, 12.5, "PH"],
    // 越南（2026-11-13 第 0–1 波；FRONTEND_SPEC §1 城市樣本＋邊境）
    ["Hà Nội", 105.8342, 21.0278, "VN"],
    ["TP Hồ Chí Minh", 106.7009, 10.7769, "VN"],
    ["Đà Nẵng", 108.2022, 16.0544, "VN"],
    ["Hải Phòng", 106.6881, 20.8449, "VN"],
    ["Huế", 107.5909, 16.4637, "VN"],
    ["Cần Thơ", 105.7469, 10.0452, "VN"],
    ["Lào Cai", 103.9707, 22.4856, "VN"],
    ["Phú Quốc（島）", 103.984, 10.227, "VN"],
    ["Côn Đảo（島）", 106.606, 8.683, "VN"],
    ["Cà Mau", 105.1524, 9.1769, "VN"],
    ["Móng Cái", 107.96, 21.52, "VN"],
    ["Lũng Cú（最北端）", 105.32, 23.36, "VN"],
  ] as const)("%s → %s", (_name, lng, lat, code) => {
    expect(countryForPoint(lng, lat)).toBe(code);
  });

  it.each([
    ["蘭嶼", 121.548, 22.045],
    ["高雄", 120.3014, 22.6273],
    ["Sandakan", 118.073, 5.8402],
    ["Kota Kinabalu", 116.0735, 5.9804],
    ["Manado", 124.8421, 1.4748],
  ] as const)("%s 不判為菲律賓", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("PH");
  });

  it("菲律賓矩形北緣不超過 21.2、不與台灣矩形重疊", () => {
    const ph = COUNTRIES.find((c) => c.code === "PH")!.bboxes;
    const tw = COUNTRIES.find((c) => c.code === "TW")!.bboxes;
    for (const [w1, s1, e1, n1] of ph) {
      expect(n1).toBeLessThanOrEqual(21.2);
      for (const [w2, s2, e2, n2] of tw) {
        expect(w1 < e2 && w2 < e1 && s1 < n2 && s2 < n1, `PH ${[w1, s1, e1, n1]} × TW ${[w2, s2, e2, n2]}`).toBe(false);
      }
    }
  });

  // 中國（2026-11-13 第 0–1 波，站主限定；analytics FRONTEND_SPEC §1 的 37 個城市樣本，qa_08.json）
  it.each([
    ["北京", 116.397, 39.907], ["上海", 121.473, 31.23], ["廈門", 118.089, 24.479], ["福州", 119.296, 26.074],
    ["烏魯木齊", 87.617, 43.826], ["拉薩", 91.117, 29.647], ["三亞", 109.512, 18.252], ["哈爾濱", 126.535, 45.803],
    ["深圳福田", 114.055, 22.541], ["深圳蛇口", 113.915, 22.485], ["珠海拱北", 113.553, 22.222], ["丹東", 124.383, 40.125], ["喀什", 75.99, 39.47],
  ] as const)("%s → CN", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("CN");
  });

  it("珠海橫琴（貼澳門 1 km 內）框判不到：已知限制，要判到需改用省面點在多邊形", () => {
    expect(countryForPoint(113.52, 22.12)).toBeUndefined();
  });

  it.each([
    ["台北", 121.565, 25.033], ["金門金城", 118.317, 24.432], ["馬祖南竿", 119.944, 26.159], ["澎湖馬公", 119.566, 23.567],
    ["東沙", 116.725, 20.7], ["太平島", 114.366, 10.377], ["烏坵", 119.453, 24.985], ["東引", 120.493, 26.366], ["大膽", 118.145, 24.38],
  ] as const)("%s 依實際管轄判台灣", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("TW");
  });

  it.each([
    ["香港", 114.17, 22.3], ["澳門", 113.544, 22.199], ["首爾", 126.978, 37.567], ["烏蘭巴托", 106.917, 47.919], ["河內", 105.834, 21.028],
    ["平壤", 125.754, 39.039], ["海參崴", 131.886, 43.116], ["新義州", 124.4, 40.1], ["加德滿都", 85.324, 27.717], ["廷布", 89.639, 27.472],
    ["阿拉木圖", 76.946, 43.238], ["比斯凱克", 74.59, 42.875], ["永珍", 102.633, 17.975], ["諒山", 106.761, 21.853], ["芒街", 107.966, 21.524],
  ] as const)("%s 不判為中國", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("CN");
  });

  it("中國站主限定：非站主的國家選單不列、網址帶 CN 退回台灣", () => {
    expect(visibleCountries(false).map((c) => c.code)).not.toContain("CN");
    expect(visibleCountries(true).map((c) => c.code)).toContain("CN");
    expect(countryForViewer("CN", false)).toBe("TW");
    expect(countryForViewer("CN", true)).toBe("CN");
    expect(countryForViewer("PH", false)).toBe("PH");
  });

  it("愛爾蘭矩形與英國（北愛）矩形互不重疊（只可共用邊）", () => {
    const ie = COUNTRIES.find((c) => c.code === "IE")!.bboxes;
    const gb = COUNTRIES.find((c) => c.code === "GB")!.bboxes;
    for (const [w1, s1, e1, n1] of ie) {
      for (const [w2, s2, e2, n2] of gb) {
        const overlap = w1 < e2 && w2 < e1 && s1 < n2 && s2 < n1;
        expect(overlap, `IE ${[w1, s1, e1, n1]} × GB ${[w2, s2, e2, n2]}`).toBe(false);
      }
    }
  });

  it.each([
    ["釣魚台一帶", 123.5, 25.75],
    ["平壤", 125.75, 39.02],
    ["開城", 126.55, 37.97],
    ["海州", 125.72, 38.04],
    ["努克（格陵蘭）", -51.72, 64.18],
    ["Thule（格陵蘭）", -68.7, 76.53],
    ["聖皮耶（法屬）", -56.18, 46.78],
    ["黃岐半島", 119.9, 26.33],
    ["杜林", 7.68, 45.07],
    ["安道爾", 1.52, 42.51],
    ["巴塞隆納", 2.17, 41.39],
    ["聖塞巴斯提安", -1.98, 43.32],
    ["布魯塞爾", 4.35, 50.85],
    ["蒙斯", 3.95, 50.45],
    ["圖爾奈", 3.39, 50.6],
    ["伊珀爾", 2.88, 50.85],
    ["薩爾布呂肯", 7.0, 49.23],
    ["弗萊堡", 7.85, 47.99],
    ["卡爾斯魯厄", 8.4, 49.0],
    ["薩丁尼亞北端", 9.4, 41.2],
    ["Douglas（曼島）", -4.48, 54.15],
    ["St Helier（澤西）", -2.1, 49.19],
    ["St Peter Port（根西）", -2.54, 49.46],
    ["Alderney", -2.2, 49.71],
    ["Tórshavn（法羅群島）", -6.77, 62.01],
    ["黃岩島", 117.76, 15.15],
    // 越南外框內的鄰國城市（FRONTEND_SPEC §1；國界面判定為非越南）與南海島礁
    ["東興 Dongxing（距國界約 0.7 km）", 107.972, 21.547],
    ["河口 Hekou（距國界約 0.4 km）", 103.9393, 22.5296],
    ["西沙 Hoàng Sa（永興島一帶）", 112.33, 16.83],
    ["南沙 Trường Sa 西南礁群", 111.92, 8.64],
    ["Pag-asa（卡拉延群島）", 114.28, 11.05],
    ["太平洋", 150, 20],
  ] as const)("%s 不屬於任何國家（鄰國或爭議海域）", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBeUndefined();
  });

  // 美國第 0 波（2026-11-25）：50 州＋DC 歸美國（本土、阿拉斯加含阿留申西段、夏威夷含西北群島分框）；屬地不在 US
  it.each([
    ["西雅圖", -122.33, 47.61],
    ["貝靈漢", -122.48, 48.75],
    ["朱諾（阿拉斯加）", -134.42, 58.3],
    ["安克拉治", -149.9, 61.22],
    ["Ketchikan", -131.65, 55.34],
    ["底特律", -83.05, 42.33],
    ["水牛城", -78.88, 42.89],
    ["羅徹斯特（紐約州）", -77.61, 43.16],
    ["Watertown（紐約州）", -75.91, 43.97],
    ["Plattsburgh", -73.45, 44.7],
    ["Houlton（緬因）", -67.84, 46.13],
    ["Marquette（密西根）", -87.4, 46.55],
    ["明尼亞波利斯", -93.27, 44.98],
    ["Honolulu（夏威夷）", -157.86, 21.31],
    ["Hilo（夏威夷大島）", -155.09, 19.72],
    ["Utqiagvik（阿拉斯加北端）", -156.79, 71.29],
    ["Adak（阿留申）", -176.66, 51.88],
    ["Key West（佛州）", -81.78, 24.56],
    ["Brownsville（德州）", -97.5, 25.9],
    ["El Paso（德州）", -106.49, 31.76],
    ["Big Bend（德州）", -103.25, 29.25],
    ["San Diego", -117.16, 32.72],
    ["Washington, DC", -77.04, 38.9],
  ] as const)("%s 屬於美國", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("US");
  });

  // 愛沙尼亞第 0 波（2026-12-01）：本土與島嶼歸愛沙尼亞；Narva 對岸 Ivangorod、Valga 對面 Valka、Pechory、Helsinki 不在 EE
  it.each([
    ["Tallinn", 24.75, 59.44], ["Tartu", 26.72, 58.38], ["Pärnu", 24.5, 58.39], ["Narva", 28.19, 59.38], ["Kohtla-Järve", 27.27, 59.4],
    ["Viljandi", 25.59, 58.36], ["Valga", 26.05, 57.78], ["Võru", 27.0, 57.83], ["Kuressaare", 22.48, 58.25], ["Kärdla", 22.75, 59.0],
    ["Haapsalu", 23.54, 58.94], ["Ruhnu", 23.26, 57.8], ["Prangli", 24.98, 59.62], ["Narva-Jõesuu", 28.04, 59.46],
  ] as const)("%s 屬於愛沙尼亞", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("EE");
  });
  it.each([
    ["Ivangorod（俄羅斯）", 28.22, 59.37], ["Valka（拉脫維亞）", 26.02, 57.77], ["Pechory（俄羅斯）", 27.61, 57.81], ["Helsinki（芬蘭）", 24.94, 60.17],
    ["Riga（拉脫維亞）", 24.11, 56.95], ["Ainaži（拉脫維亞）", 24.36, 57.86], ["Pskov（俄羅斯）", 28.33, 57.82],
  ] as const)("%s 不屬於愛沙尼亞", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("EE");
  });

  // 瑞士第 0 波（2026-12-01）：本土各州歸瑞士；判國框面積涵蓋 96.8%，法國邊境 12 個市鎮（Chancy 等）因法國先比對而判成 FR，是已知限制不測
  it.each([
    ["Zürich", 8.54, 47.37], ["Genève", 6.14, 46.2], ["Basel", 7.59, 47.56], ["Bern", 7.45, 46.95], ["Lausanne", 6.63, 46.52],
    ["Lugano", 8.95, 46.0], ["St. Gallen", 9.37, 47.42], ["Chur", 9.53, 46.85], ["Sion", 7.36, 46.23], ["Zermatt", 7.75, 46.02],
    ["Schaffhausen", 8.63, 47.7], ["Kreuzlingen", 9.17, 47.65], ["Chiasso", 9.03, 45.84], ["Scuol", 10.3, 46.8],
  ] as const)("%s 屬於瑞士", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("CH");
  });
  it.each([
    ["Annemasse（法國）", 6.24, 46.19], ["Konstanz（德國）", 9.17, 47.67], ["Como（義大利）", 9.08, 45.81], ["Vaduz（列支敦斯登）", 9.52, 47.14],
    ["Lörrach（德國）", 7.66, 47.61], ["Büsingen（德國飛地）", 8.69, 47.697], ["Campione d'Italia（義大利飛地）", 8.97, 45.97],
  ] as const)("%s 不屬於瑞士", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("CH");
  });

  // 法國第 0 波（2026-12-05）：判國框改為 374 個（IGN ADMIN EXPRESS 市鎮格網），本土邊境城鎮與 5 個海外省都判 FR；
  // 日內瓦、巴塞爾一帶的瑞士市鎮、盧森堡、摩納哥、安道爾、西班牙對岸不判 FR（舊框誤含 12 個瑞士市鎮、漏 Hendaye 與 Annemasse）
  it.each([
    ["Hendaye", -1.77, 43.36], ["Annemasse", 6.24, 46.19], ["Saint-Louis（巴塞爾旁）", 7.56, 47.59], ["Menton", 7.5, 43.775],
    ["Thionville", 6.17, 49.36], ["Wissembourg", 7.945, 49.037], ["Bonifacio", 9.16, 41.39], ["Ferney-Voltaire", 6.11, 46.255],
    ["Pointe-à-Pitre（瓜地洛普）", -61.53, 16.24], ["Fort-de-France（馬丁尼克）", -61.07, 14.61], ["Cayenne（法屬圭亞那）", -52.33, 4.94],
    ["Saint-Denis（留尼旺）", 55.45, -20.88], ["Mamoudzou（馬約特）", 45.23, -12.78],
  ] as const)("%s 屬於法國", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("FR");
  });
  it.each([
    ["Chancy（瑞士）", 5.97, 46.15], ["Avully（瑞士）", 6.0, 46.17], ["Genève（瑞士）", 6.14, 46.2], ["Basel（瑞士）", 7.59, 47.56],
    ["Le Noirmont（瑞士）", 6.96, 47.22], ["Luxembourg", 6.13, 49.61], ["Monaco", 7.42, 43.735], ["Andorra la Vella", 1.52, 42.51],
    ["Irún（西班牙）", -1.79, 43.34], ["Kehl（德國）", 7.82, 48.57],
  ] as const)("%s 不屬於法國", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("FR");
  });

  // 盧森堡第 0 波（2026-12-01）：判國框 74 個、格網涵蓋 99.41%；邊境城鎮也要判成 LU，對岸德、法、比城鎮不判成 LU
  it.each([
    ["Luxembourg", 6.13, 49.61], ["Esch-sur-Alzette", 5.98, 49.495], ["Schengen", 6.365, 49.47], ["Wasserbillig", 6.5, 49.715],
    ["Echternach", 6.42, 49.81], ["Clervaux", 6.03, 50.055], ["Vianden", 6.205, 49.935], ["Huldange", 6.015, 50.163],
    ["Differdange", 5.89, 49.525], ["Remich", 6.367, 49.545], ["Ettelbruck", 6.1, 49.85],
  ] as const)("%s 屬於盧森堡", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("LU");
  });
  it.each([
    ["Perl（德國）", 6.383, 49.473], ["Trier（德國）", 6.64, 49.75], ["Thionville（法國）", 6.17, 49.36], ["Arlon（比利時）", 5.815, 49.683], ["Ouren（比利時）", 6.135, 50.14],
  ] as const)("%s 不屬於盧森堡", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("LU");
  });

  // 奧地利第 1 波（2026-12-05）：判國框 163 個、格網涵蓋 98.97%；邊境城鎮與 Jungholz、Kleinwalsertal 判成 AT，對岸德、瑞、列、斯、匈、捷、義城鎮不判成 AT
  it.each([
    ["Wien", 16.3738, 48.2082], ["Graz", 15.4395, 47.0707], ["Innsbruck", 11.4041, 47.2692], ["Bregenz", 9.7471, 47.5031],
    ["Salzburg", 13.055, 47.8095], ["Kufstein", 12.17, 47.5833], ["Braunau am Inn", 13.0383, 48.2586], ["Jungholz", 10.4486, 47.5759],
    ["Mittelberg（Kleinwalsertal）", 10.15, 47.325], ["Lustenau", 9.6585, 47.4269], ["Hainburg", 16.942, 48.147], ["Nauders", 10.5, 46.893],
  ] as const)("%s 屬於奧地利", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("AT");
  });
  it.each([
    ["Passau（德國）", 13.4319, 48.5667], ["Simbach am Inn（德國）", 13.023, 48.265], ["Freilassing（德國）", 12.977, 47.84], ["Lindau（德國）", 9.6844, 47.546],
    ["Kiefersfelden（德國）", 12.188, 47.615], ["Vaduz（列支敦斯登）", 9.5209, 47.141], ["St. Margrethen（瑞士）", 9.637, 47.452], ["Samnaun（瑞士）", 10.361, 46.943],
    ["Bratislava（斯洛伐克）", 17.1077, 48.1486], ["Sopron（匈牙利）", 16.5853, 47.6817], ["České Velenice（捷克）", 14.963, 48.768], ["Tarvisio（義大利）", 13.579, 46.505],
  ] as const)("%s 不屬於奧地利", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("AT");
  });

  // 芬蘭第 0 波（2026-12-05）：判國框 86 個、0.02° 格網涵蓋 98.96%；本土邊境城鎮與群島判成 FI；奧蘭（另案）與瑞典、挪威、俄羅斯、愛沙尼亞城鎮不判成 FI
  it.each([
    ["Helsinki", 24.9384, 60.1699], ["Tampere", 23.761, 61.4978], ["Turku", 22.2666, 60.4518], ["Oulu", 25.4651, 65.0121],
    ["Rovaniemi", 25.7294, 66.5039], ["Utsjoki", 27.027, 69.908], ["Nuorgam", 27.95, 70.079], ["Hanko", 22.95, 59.823],
    ["Tornio", 24.147, 65.848], ["Imatra", 28.78, 61.171], ["Kilpisjärvi", 20.792, 69.047], ["Nauvo（群島）", 21.911, 60.193],
  ] as const)("%s 屬於芬蘭", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("FI");
  });
  it.each([
    ["Haparanda（瑞典）", 24.137, 65.835], ["Luleå（瑞典）", 22.1567, 65.5848], ["Övertorneå（瑞典）", 23.653, 66.388], ["Kirkenes（挪威）", 30.045, 69.727],
    ["Karasjok（挪威）", 25.51, 69.47], ["Tallinn（愛沙尼亞）", 24.7536, 59.437], ["Mariehamn（奧蘭，另案）", 19.9348, 60.0973],
    ["Svetogorsk（俄羅斯）", 28.88, 61.11], ["Vyborg（俄羅斯）", 28.75, 60.71], ["Stockholm（瑞典）", 18.0686, 59.3293],
  ] as const)("%s 不屬於芬蘭", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("FI");
  });

  // 荷蘭第 0 波（2026-12-01）：歐洲本土與 Wadden 群島歸荷蘭；比利時、德國邊境城鎮不在 NL（Baarle-Hertog 比利時飛地是已知限制，不測）
  it.each([
    ["Amsterdam", 4.9, 52.37], ["Rotterdam", 4.48, 51.92], ["Den Haag", 4.31, 52.08], ["Groningen", 6.57, 53.22], ["Maastricht", 5.69, 50.85],
    ["Vaals", 6.02, 50.77], ["Kerkrade", 6.06, 50.87], ["Cadzand", 3.41, 51.37], ["Nieuweschans", 7.209, 53.182], ["Texel", 4.8, 53.05],
    ["Schiermonnikoog", 6.2, 53.48], ["Baarle-Nassau", 4.93, 51.44], ["Eijsden", 5.72, 50.78], ["Hulst", 4.05, 51.28],
  ] as const)("%s 屬於荷蘭", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("NL");
  });
  it.each([
    ["Antwerpen（比利時）", 4.4, 51.22], ["Aachen（德國）", 6.08, 50.78], ["Emden（德國）", 7.21, 53.37], ["Knokke（比利時）", 3.29, 51.35],
    ["Liège（比利時）", 5.57, 50.63], ["Gronau（德國）", 7.04, 52.21], ["Borkum（德國）", 6.68, 53.59],
  ] as const)("%s 不屬於荷蘭", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("NL");
  });

  // 丹麥第 0 波（2026-12-05）：判國框 20 個、0.01° 格網涵蓋 99.91%；本土、Bornholm、Christiansø 判成 DK；德國、瑞典對岸城鎮不判成 DK（格陵蘭、法羅不在範圍）
  it.each([
    ["København", 12.5683, 55.6761], ["Aarhus", 10.2039, 56.1629], ["Odense", 10.3883, 55.4038], ["Aalborg", 9.9217, 57.0488],
    ["Esbjerg", 8.4521, 55.4765], ["Rønne（Bornholm）", 14.7016, 55.1037], ["Skagen", 10.5833, 57.7209], ["Tønder", 8.8633, 54.9332],
    ["Sønderborg", 9.7925, 54.9094], ["Christiansø", 15.189, 55.32],
  ] as const)("%s 屬於丹麥", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("DK");
  });
  it.each([
    ["Flensburg（德國）", 9.4369, 54.7836], ["Kiel（德國）", 10.1228, 54.3233], ["Malmö（瑞典）", 13.0038, 55.605],
    ["Helsingborg（瑞典）", 12.6945, 56.0465], ["Göteborg（瑞典）", 11.9746, 57.7089], ["Trelleborg（瑞典）", 13.157, 55.3751],
  ] as const)("%s 不屬於丹麥", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("DK");
  });
  // 馬爾他第 0 波（2026-12-12）：判國框 1 個（14.15–14.61°E、35.78–36.11°N）；Malta、Gozo、Comino 判成 MT；西西里南岸與 Lampedusa 不判成 MT
  it.each([
    ["Valletta", 14.5146, 35.8989], ["Mdina", 14.4036, 35.8859], ["Marsaxlokk", 14.5447, 35.8419], ["Victoria（Gozo）", 14.2394, 36.0444],
    ["Comino", 14.3367, 36.0122], ["Mellieħa", 14.3622, 35.9564],
  ] as const)("%s 屬於馬爾他", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("MT");
  });
  it.each([
    ["Pozzallo（義大利）", 14.8497, 36.7303], ["Lampedusa（義大利）", 12.6056, 35.5097], ["Linosa（義大利）", 12.8667, 35.8667],
  ] as const)("%s 不屬於馬爾他", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("MT");
  });
  // 新加坡第 0 波（2026-12-18）：判國框 27 個（南北約 1.19–1.47°N、西 103.6°E 到東 104.1°E）；首都、四個端點、離島判成 SG，柔佛與巴淡島不判成 SG
  // 已知限制：Pedra Branca（104.40°E）在框外、西北岸 Sarimbun 一帶未涵蓋（紀錄在 analytics admin_boundaries manifest notes）
  it.each([
    ["Marina Bay（首都）", 103.8545, 1.2834], ["Changi 機場（東）", 103.9915, 1.3644], ["Tuas（西）", 103.64, 1.3], ["Admiralty（北）", 103.8, 1.44], ["Raffles Lighthouse（南）", 103.7439, 1.1597],
    ["Pulau Ubin", 103.96, 1.405], ["Pulau Tekong", 104.05, 1.41], ["Sentosa", 103.8303, 1.2494], ["Jurong Island", 103.7, 1.265], ["Pulau Semakau", 103.758, 1.211], ["Woodlands（邊境）", 103.787, 1.437], ["Kranji（邊境）", 103.762, 1.4254],
  ] as const)("%s 屬於新加坡", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("SG");
  });
  it.each([
    ["Johor Bahru（馬來西亞）", 103.7414, 1.4927], ["Danga Bay（柔佛）", 103.727, 1.4785], ["Pasir Gudang（柔佛）", 103.9, 1.47], ["Batam Centre（印尼）", 104.0305, 1.1262], ["Bintan（印尼）", 104.5, 1.1],
  ] as const)("%s 不屬於新加坡", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("SG");
  });
  // 柬埔寨第 0 波（2026-12-18）：判國框 132 個、插在 VN 之前（框由 0.01° 格網貪婪矩形產生，覆蓋 99.58%）；首都、四端、離島、邊境城鎮判成 KH，鄰國邊境城鎮不判成 KH
  it.each([
    ["金邊", 104.9282, 11.5564], ["暹粒", 103.8567, 13.3633], ["馬德望", 103.1986, 13.0957], ["西哈努克市", 103.5273, 10.6275],
    ["白馬", 104.325, 10.4829], ["貢布", 104.181, 10.6104], ["上丁", 105.969, 13.5259], ["班隆（臘塔納基里）", 106.9873, 13.7394],
    ["波貝（泰國邊境）", 102.5617, 13.6575], ["巴韋（越南邊境）", 106.133, 11.07], ["奧斯瑪（泰國邊境）", 103.705, 14.313],
    ["占耶姆（泰國邊境）", 102.93, 11.68], ["戈公", 102.983, 11.6153], ["戈龍島", 103.284, 10.722], ["戈當島（外海）", 103.139, 10.299],
    ["Poulo Wai（最南離島）", 102.8883, 9.9235], ["安隆文（北端）", 104.064, 14.257],
  ] as const)("%s 屬於柬埔寨", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("KH");
  });
  it.each([
    ["Aranyaprathet（泰國）", 102.503, 13.689], ["Trat（泰國）", 102.513, 12.243], ["Chanthaburi（泰國）", 102.103, 12.611],
    ["Mộc Bài（越南）", 106.23, 11.08], ["Hà Tiên（越南）", 104.488, 10.383], ["Châu Đốc（越南）", 105.119, 10.705],
    ["Phú Quốc（越南）", 103.984, 10.227], ["Tây Ninh（越南）", 106.1, 11.31], ["Pakse（寮國）", 105.78, 15.12],
  ] as const)("%s 不屬於柬埔寨", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("KH");
  });
  // 東帝汶第 0 波（2026-12-18）：判國框 32 個（99.84%）；首都、四極、離島、飛地判成 TL；印尼西帝汶與 Alor 島的邊境城鎮不判成 TL。TL 排在 ID 之前（判國依順序，第一個命中就算）
  it.each([
    ["Dili（首都）", 125.5736, -8.5569], ["Baucau", 126.4583, -8.4667], ["Suai（南岸）", 125.2569, -9.3167], ["Same", 125.6, -9.0],
    ["Pante Macassar（Oecusse 飛地）", 124.3786, -9.2], ["Atauro 島北端", 125.57, -8.15], ["Tutuala（東端）", 127.24, -8.41], ["Jaco 島", 127.31, -8.46],
    ["Batugade（西北邊界）", 125.0, -8.93], ["Maliana", 125.2, -8.99],
  ] as const)("%s 屬於東帝汶", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("TL");
  });
  it.each([
    ["Atambua（印尼，邊界西側）", 124.8928, -9.1061], ["Kefamenanu（印尼）", 124.4781, -9.4467], ["Kupang（印尼）", 123.6, -10.17], ["Kalabahi（印尼 Alor 島）", 124.5167, -8.2167],
    ["Betun（印尼）", 124.8833, -9.6], ["Darwin（澳洲）", 130.8456, -12.4634],
  ] as const)("%s 不屬於東帝汶", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("TL");
  });

  // 汶萊第 0 波（2026-12-18）：判國框 135 個（覆蓋汶萊 mukim 面 99.66%）；首都、四個極端點、離岸島與邊境城鎮判成 BN；砂拉越的 Limbang、Miri 一帶不判成 BN
  it.each([
    ["Bandar Seri Begawan", 114.9398, 4.8903], ["Kuala Belait", 114.1932, 4.5845], ["Muara", 115.0702, 5.0263], ["Bangar（Temburong）", 115.0724, 4.7076],
    ["Kuala Lurah（邊境）", 114.8172, 4.7508], ["Pulau Selirong", 115.1222, 4.888],
  ] as const)("%s 屬於汶萊", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("BN");
  });
  it.each([
    ["Limbang（砂拉越）", 115.0093, 4.7534], ["Miri（砂拉越）", 113.9856, 4.3995], ["Lawas（砂拉越）", 115.4, 4.85], ["Lutong（砂拉越）", 114.0, 4.47],
  ] as const)("%s 不屬於汶萊", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("BN");
  });
  // 馬來西亞（2026-12-18）：判國框 173 個，插在 TH、ID 之前；首都、四端點、離島、邊境城鎮判成 MY；新加坡、汶萊、泰南、印尼邊境城鎮不判成 MY
  it.each([
    ["Kuala Lumpur", 101.6869, 3.139], ["Putrajaya", 101.6953, 2.9264], ["Labuan", 115.2308, 5.2831], ["Kota Kinabalu", 116.0735, 5.9804], ["Kuching", 110.3593, 1.5535],
    ["Johor Bahru", 103.7414, 1.4927], ["Tanjung Piai（南端）", 103.5136, 1.264], ["Kangar（Perlis）", 100.1944, 6.4414], ["Kota Bharu", 102.2386, 6.1254],
    ["Sandakan", 118.073, 5.8402], ["Kudat", 116.84, 6.88], ["Banggi 島北端", 117.1, 7.3], ["Semporna", 118.61, 4.48], ["Mataking 島", 118.95, 4.58], ["Lahad Datu", 118.33, 5.03], ["Selingan 島", 118.06, 6.18],
    ["Layang-Layang（Swallow Reef，南沙，馬來西亞實際管轄）", 113.8456, 7.3667],
    ["Langkawi", 99.8, 6.35], ["Tioman", 104.17, 2.8], ["Tawau", 117.8871, 4.2447], ["Miri", 113.9855, 4.3995], ["Limbang", 115.0108, 4.7548], ["Padang Besar", 100.3167, 6.6586],
  ] as const)("%s 屬於馬來西亞", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("MY");
  });
  it.each([
    ["Pagasa 島（菲律賓，南沙）", 114.2833, 11.0553], ["Spratly 島（越南，南沙）", 111.9167, 8.6333], ["Itu Aba／太平島（臺灣，南沙）", 114.3667, 10.3733],
    ["Singapore", 103.8198, 1.3521], ["Bandar Seri Begawan（汶萊）", 114.9398, 4.9031], ["Hat Yai（泰國）", 100.4747, 7.0086], ["Medan（印尼）", 98.6722, 3.5952],
    ["Pontianak（印尼）", 109.3425, -0.0263], ["Betong（泰國）", 101.0711, 5.7736],
  ] as const)("%s 不屬於馬來西亞", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("MY");
  });

  // 挪威第 0 波（2026-12-01）：本土歸挪威；瑞典、芬蘭、俄羅斯邊境與 Svalbard、Jan Mayen 不在 NO
  it.each([
    ["Oslo", 10.75, 59.91], ["Bergen", 5.32, 60.39], ["Stavanger", 5.73, 58.97], ["Kristiansand", 7.99, 58.15], ["Mandal", 7.46, 58.03], ["Lindesnes", 7.047, 57.983],
    ["Trondheim", 10.4, 63.43], ["Bodø", 14.4, 67.28], ["Narvik", 17.43, 68.44], ["Tromsø", 18.96, 69.65],
    ["Hammerfest", 23.68, 70.66], ["Karasjok", 25.5, 69.47], ["Kirkenes", 30.05, 69.73], ["Vardø", 31.11, 70.37], ["Halden", 11.39, 59.12],
  ] as const)("%s 屬於挪威", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("NO");
  });
  it.each([
    ["Stockholm", 18.07, 59.33], ["Karlstad", 13.5, 59.38], ["Strömstad", 11.17, 58.94], ["Östersund", 14.64, 63.18], ["Kiruna", 20.22, 67.86],
    ["Kilpisjärvi（芬蘭）", 20.8, 69.05], ["Utsjoki（芬蘭）", 27.03, 69.9], ["Nikel（俄羅斯）", 30.22, 69.41], ["Longyearbyen（Svalbard）", 15.63, 78.22], ["Hirtshals（丹麥）", 9.96, 57.59], ["Skagen（丹麥）", 10.59, 57.72],
  ] as const)("%s 不屬於挪威", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("NO");
  });

  // 越南外框內、但中國第 0–1 波後有歸屬的點：海南判中國、太平島依實際管轄判台灣（都不可判成越南）
  it.each([
    ["海口 Haikou", 110.3312, 20.0311, "CN"],
    ["三亞 Sanya（海南西半在越南外框內）", 109.5119, 18.2528, "CN"],
    ["南沙 Trường Sa（太平島一帶）", 114.36, 10.38, "TW"],
  ] as const)("%s 不判為越南", (_name, lng, lat, expected) => {
    expect(countryForPoint(lng, lat)).toBe(expected);
  });

  // 泰國（2026-11-22 第 0 波）：外框內有寮國、柬埔寨、馬來西亞、緬甸陸地，靠多矩形排除
  it.each([
    ["曼谷", 100.5018, 13.7563],
    ["清邁", 98.9853, 18.7883],
    ["合艾", 100.4747, 7.0086],
    ["普吉", 98.3923, 7.8804],
    ["烏汶", 104.86, 15.24],
    ["湄賽（對岸大其力）", 99.8776, 20.4279],
    ["湄索（對岸妙瓦底）", 98.57, 16.72],
    ["廊開", 102.74, 17.88],
    ["孫谷洛（對岸哥打巴魯一帶）", 101.97, 6.03],
    ["勿洞", 101.07, 5.77],
    ["達叻", 102.52, 12.24],
    ["龜島", 99.84, 10.1],
  ] as const)("%s 判泰國", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("TH");
  });

  it.each([
    ["永珍（寮國）", 102.6, 17.97],
    ["沙灣拿吉（寮國）", 104.75, 16.56],
    ["金邊（柬埔寨）", 104.9282, 11.5564],
    ["暹粒（柬埔寨）", 103.86, 13.36],
    ["波貝（柬埔寨）", 102.56, 13.66],
    ["哥打巴魯（馬來西亞）", 102.24, 6.13],
    ["亞羅士打（馬來西亞）", 100.37, 6.12],
    ["大其力（緬甸）", 99.89, 20.448],
    ["妙瓦底（緬甸）", 98.5, 16.69],
    ["土瓦（緬甸）", 98.2, 14.08],
    ["龍坡邦（寮國）", 102.1347, 19.8856],
  ] as const)("%s 不判為泰國", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("TH");
  });

  // FRONTEND_SPEC §1 城市樣本：5 個貼界城市（距界 0.4–1.7 km）＋亞羅士打（43 km，6–7°N 帶內）原本誤判，靠多矩形切邊
  it.each([
    ["Vientiane（寮，距界 0.83 km）", 102.6, 17.9667],
    ["Savannakhet（寮，距界 1.65 km）", 104.75, 16.55],
    ["Poipet（柬，距界 0.49 km）", 102.56, 13.656],
    ["Tachileik（緬，距界 0.38 km）", 99.8756, 20.4478],
    ["Myawaddy（緬，距界 0.59 km）", 98.51, 16.69],
    ["Alor Setar（馬，距界 43 km）", 100.369, 6.121],
    ["Siem Reap（柬）", 103.8591, 13.3671],
    ["Phnom Penh（柬）", 104.9282, 11.5564],
    ["Kota Bharu（馬）", 102.2386, 6.1254],
    ["Dawei（緬）", 98.2, 14.08],
  ] as const)("%s 不判為泰國（FRONTEND_SPEC 樣本）", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("TH");
  });

  it.each([
    ["Bangkok", 100.5018, 13.7563], ["Chiang Mai", 98.9853, 18.7883], ["Hat Yai", 100.4747, 7.0086], ["Phuket", 98.3923, 7.8804],
    ["Nong Khai", 102.7421, 17.8782], ["Mae Sai", 99.8761, 20.4272], ["Mukdahan", 104.723, 16.5419], ["Betong", 101.0728, 5.7737],
    ["Ko Samui", 100.016, 9.512], ["Aranyaprathet", 102.5, 13.69],
  ] as const)("%s 判泰國（FRONTEND_SPEC 樣本）", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("TH");
  });

  it("泰國矩形不與其他國家矩形重疊（只可共用邊）", () => {
    const th = COUNTRIES.find((c) => c.code === "TH")!.bboxes;
    // 馬來西亞（判國順序在前，重疊處先判 MY）與泰國框在邊界沿線有極小重疊（約 1–10 km 的海峽與邊界帶），不列入此檢查
    for (const other of COUNTRIES.filter((c) => c.code !== "TH" && c.code !== "MY")) {
      for (const [w1, s1, e1, n1] of th) {
        for (const [w2, s2, e2, n2] of other.bboxes) {
          expect(w1 < e2 && w2 < e1 && s1 < n2 && s2 < n1, `TH ${[w1, s1, e1, n1]} × ${other.code} ${[w2, s2, e2, n2]}`).toBe(false);
        }
      }
    }
  });
  // 印尼（2026-11-23 第 0–4 波）：bbox 內含新加坡、馬來西亞、汶萊、東帝汶，靠多矩形排除（FRONTEND_SPEC §1 城市樣本）
  it.each([
    ["雅加達", 106.8456, -6.2088], ["泗水", 112.7521, -7.2575], ["棉蘭", 98.6722, 3.5952], ["望加錫", 119.4327, -5.1477], ["登巴薩", 115.2167, -8.65],
    ["萬鴉老", 124.8413, 1.4748], ["Miangas", 126.59, 5.56], ["Marore", 125.47, 4.73], ["亞齊", 95.3222, 5.5483], ["馬老奇", 140.4, -8.4932], ["查亞普拉", 140.7, -2.5337], ["古邦", 123.6, -10.1772],
    ["坤甸", 109.3333, -0.0263], ["打拉根", 117.5778, 3.3], ["沙璜", 95.3222, 5.8872], ["IKN", 116.7, -0.9], ["索龍", 131.2555, -0.8762],
    ["巴淡（近新加坡）", 104.03, 1.13], ["安汶", 128.1814, -3.6954], ["德那第", 127.3667, 0.7833],
  ] as const)("%s 判印尼", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("ID");
  });

  it.each([
    ["新加坡", 103.8198, 1.3521], ["新山（馬）", 103.7414, 1.4927], ["吉隆坡（馬）", 101.6869, 3.139], ["古晉（馬）", 110.3593, 1.5535], ["亞庇（馬）", 116.0735, 5.9804],
    ["斗湖（馬）", 117.8978, 4.2447], ["汶萊", 114.9398, 4.9031], ["帝力（東帝汶）", 125.5736, -8.5586], ["Vanimo（巴新）", 141.3, -2.68], ["達沃（菲）", 125.6, 7.07], ["巴拉望（菲）", 118.7384, 9.7392],
  ] as const)("%s 不判為印尼", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("ID");
  });

  it("印尼矩形不與其他國家矩形重疊（只可共用邊）", () => {
    const id = COUNTRIES.find((c) => c.code === "ID")!.bboxes;
    // 新加坡（2026-12-18）南緣框到 1.115°N，與印尼框（北界 1.15°N）有 0.035° 帶狀重疊；SG 排在 ID 之前（2026-12-18 判國重排），這條帶判新加坡（帶內是新加坡海峽水面，Batam、Bintan 仍判印尼，見「不屬於新加坡」測試），故新加坡不在此檢查
    // 東帝汶（TL）例外：印尼西帝汶的矩形整片罩住 Oecusse 飛地與東帝汶西部，兩國矩形必然重疊；判國依順序第一個命中就算，所以 TL 排在 ID 之前（下一個測試守住順序）
    // 馬來西亞（判國順序在前，重疊處先判 MY）與印尼框在邊界沿線有極小重疊（約 1–10 km 的海峽與邊界帶），不列入此檢查
    for (const other of COUNTRIES.filter((c) => c.code !== "ID" && c.code !== "SG" && c.code !== "TL" && c.code !== "MY")) {
      for (const [w1, s1, e1, n1] of id) {
        for (const [w2, s2, e2, n2] of other.bboxes) {
          expect(w1 < e2 && w2 < e1 && s1 < n2 && s2 < n1, `ID ${[w1, s1, e1, n1]} × ${other.code} ${[w2, s2, e2, n2]}`).toBe(false);
        }
      }
    }
  });

  it("東帝汶排在印尼之前（兩國矩形重疊，判國先中 TL）", () => {
    const codes = COUNTRIES.map((c) => c.code);
    expect(codes.indexOf("TL")).toBeGreaterThanOrEqual(0);
    expect(codes.indexOf("TL")).toBeLessThan(codes.indexOf("ID"));
  });

  it("新加坡、汶萊排在馬來西亞之前（MY 框蓋到新加坡東北角與汶萊邊緣，判國先中 SG／BN）", () => {
    const codes = COUNTRIES.map((c) => c.code);
    expect(codes.indexOf("SG")).toBeGreaterThanOrEqual(0);
    expect(codes.indexOf("BN")).toBeGreaterThanOrEqual(0);
    expect(codes.indexOf("SG")).toBeLessThan(codes.indexOf("MY"));
    expect(codes.indexOf("BN")).toBeLessThan(codes.indexOf("MY"));
  });

  // 寮國第 0 波（2026-12-26）：判國框由 COD-AB 2019 國界面產生；沿湄公河的城市判成 LA，對岸與鄰國城市不判成 LA。LA 排在 KH／VN／TH／CN 之前
  it.each([
    ["預設鏡頭中心", 103.4, 18.6], ["永珍", 102.6, 17.975], ["龍坡邦", 102.135, 19.886], ["沙灣拿吉", 104.752, 16.556], ["他曲", 104.83, 17.395], ["巴色", 105.799, 15.12],
    ["會曬（機場側）", 100.43, 20.265], ["豐沙里", 102.11, 21.68], ["桑怒", 104.048, 20.415], ["阿速坡", 106.83, 14.807], ["磨丁", 101.68, 21.19],
  ] as const)("%s 屬於寮國", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("LA");
  });
  it.each([
    ["廊開", 102.741, 17.878], ["烏隆", 102.816, 17.414], ["那空拍儂", 104.778, 17.408], ["穆達漢", 104.724, 16.545], ["清孔", 100.405, 20.262], ["難府", 100.773, 18.783], ["烏汶", 104.857, 15.244],
    ["奠邊府", 103.016, 21.386], ["榮市", 105.69, 18.68], ["峴港", 108.22, 16.05], ["上丁", 105.97, 13.53], ["景洪", 100.8, 22.0], ["勐臘", 101.56, 21.48], ["大其力", 99.88, 20.45],
  ] as const)("%s 不屬於寮國", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("LA");
  });
  // 印度第 0 波（2026-12-26）：判國框依實際管轄的國界面產生；首都、大城、列城、布萊爾港判成 IN，鄰國城市與穆扎法拉巴德不判成 IN。IN 排在 CN 之前
  it.each([
    ["新德里", 77.209, 28.6139], ["孟買", 72.8777, 19.076], ["加爾各答", 88.3639, 22.5726], ["清奈", 80.2707, 13.0827],
    ["列城 Leh", 77.5771, 34.1526], ["布萊爾港", 92.7265, 11.6234], ["斯利那加", 74.7973, 34.0837], ["伊塔那噶", 93.6053, 27.0844],
  ] as const)("%s 屬於印度", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("IN");
  });
  it.each([
    ["加德滿都", 85.324, 27.7172], ["達卡", 90.4125, 23.8103], ["拉合爾", 74.3587, 31.5204], ["伊斯蘭馬巴德", 73.0479, 33.6844],
    ["科倫坡", 79.8612, 6.9271], ["廷布", 89.639, 27.4728], ["穆扎法拉巴德", 73.47, 34.37],
  ] as const)("%s 不屬於印度", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("IN");
  });

  it("印尼有三個時區", () => {
    expect(COUNTRIES.find((c) => c.code === "ID")!.timeZones).toEqual(["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"]);
  });
});

// 澳門第 0–11 波（2026-12-27，站主限定）：矩形框不得把橫琴、珠海、香港判成澳門。MO 排在 CN 之前。
describe("澳門判國框", () => {
  it.each([
    ["澳門半島（議事亭前地）", 113.5397, 22.1936],
    ["氹仔舊城", 113.5575, 22.1535],
    ["路環市區", 113.5510, 22.1165],
  ] as const)("%s → MO", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("MO");
  });
  it.each([
    ["橫琴", 113.5300, 22.1250],
    ["珠海拱北", 113.5495, 22.2230],
    ["珠海灣仔", 113.5265, 22.1900],
    ["香港", 114.17, 22.30],
  ] as const)("%s 不判成 MO", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("MO");
  });
  it("澳門站主限定：非站主的國家選單不列、網址帶 MO 退回台灣", () => {
    expect(visibleCountries(false).map((c) => c.code)).not.toContain("MO");
    expect(visibleCountries(true).map((c) => c.code)).toContain("MO");
    expect(countryForViewer("MO", false)).toBe("TW");
    expect(countryForViewer("MO", true)).toBe("MO");
  });
});

// 香港（2026-12-28，站主限定）：分段矩形框不得把深圳、珠海、澳門判成香港。HK 排在 CN 之前。
describe("香港判國框", () => {
  it.each([
    ["中環", 114.158, 22.282],
    ["尖沙咀", 114.172, 22.297],
    ["元朗", 114.035, 22.445],
    ["上水", 114.128, 22.502],
    ["赤鱲角機場", 113.915, 22.308],
    ["大澳", 113.862, 22.253],
    ["長洲", 114.029, 22.209],
    ["西貢市", 114.272, 22.382],
  ] as const)("%s → HK", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).toBe("HK");
  });
  it.each([
    ["深圳福田", 114.055, 22.541],
    ["深圳羅湖", 114.12, 22.548],
    ["深圳蛇口", 113.92, 22.485],
    ["深圳鹽田", 114.27, 22.59],
    ["深圳南澳", 114.48, 22.54],
    ["內伶仃島", 113.80, 22.41],
    ["珠海市區", 113.57, 22.27],
    ["澳門", 113.54, 22.19],
  ] as const)("%s 不判成 HK", (_name, lng, lat) => {
    expect(countryForPoint(lng, lat)).not.toBe("HK");
  });
  it("香港站主限定：非站主的國家選單不列、網址帶 HK 退回台灣", () => {
    expect(visibleCountries(false).map((c) => c.code)).not.toContain("HK");
    expect(visibleCountries(true).map((c) => c.code)).toContain("HK");
    expect(countryForViewer("HK", false)).toBe("TW");
    expect(countryForViewer("HK", true)).toBe("HK");
  });
});
