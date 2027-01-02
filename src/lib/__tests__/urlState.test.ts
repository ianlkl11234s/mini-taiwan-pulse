/**
 * urlState 守門測試（EM 系列）
 *
 * 重點不是 happy path，而是**壞輸入不能白屏**：嵌入碼散落在別人的文章裡，
 * 圖層改名/下架/上鎖之後，舊網址必須安靜降級而不是炸掉整個 iframe。
 */
import { afterEach, describe, it, expect, vi } from "vitest";
import { parseUrlState, buildUrl, cleanUrl, URL_STATE_VERSION } from "../urlState";
import { RAIL_CODES, resolveRailCodes } from "../../constants/railLines";
import { LAYER_COLORS, GATED_LAYERS, RELEASE_HOLD_LAYERS } from "../../components/sidebar/layerCatalog";
import type { LayerVisibility } from "../../types";
import { countryForLayerKeys } from "../../research/explorationNavigation";

const V = `v=${URL_STATE_VERSION}`;

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function loadUrlStateForEnv() {
  vi.resetModules();
  return import("../urlState");
}

describe("parseUrlState — 版本閘門", () => {
  it("缺版本號回空物件", () => {
    expect(parseUrlState("?lng=120&lat=23&z=10")).toEqual({});
  });

  it("版本不符回空物件（未來改 schema 時舊網址不被誤讀）", () => {
    expect(parseUrlState("?v=999&lng=120&lat=23&z=10")).toEqual({});
  });

  it("空字串不 throw", () => {
    expect(parseUrlState("")).toEqual({});
  });

  it("接受有無前導 ? 兩種寫法", () => {
    const a = parseUrlState(`?${V}&lng=120&lat=23&z=10`);
    const b = parseUrlState(`${V}&lng=120&lat=23&z=10`);
    expect(a).toEqual(b);
    expect(a.camera?.center).toEqual([120, 23]);
  });
});

describe("parseUrlState — 相機", () => {
  it("解析完整相機", () => {
    const s = parseUrlState(`?${V}&lng=120.13&lat=23.09&z=11.2&pitch=45&bearing=-20`);
    expect(s.camera).toEqual({ center: [120.13, 23.09], zoom: 11.2, pitch: 45, bearing: -20 });
  });

  it("pitch / bearing 可省略，預設 0", () => {
    const s = parseUrlState(`?${V}&lng=120&lat=23&z=10`);
    expect(s.camera).toEqual({ center: [120, 23], zoom: 10, pitch: 0, bearing: 0 });
  });

  it.each([
    ["經度越界", "lng=999&lat=23&z=10"],
    ["緯度越界", "lng=120&lat=99&z=10"],
    ["zoom 越界", "lng=120&lat=23&z=50"],
    ["zoom 負數", "lng=120&lat=23&z=-1"],
    ["非數字", "lng=abc&lat=23&z=10"],
    ["缺 zoom", "lng=120&lat=23"],
    ["缺經度", "lat=23&z=10"],
  ])("%s → 整組相機 drop（半套相機比沒有更糟）", (_label, qs) => {
    expect(parseUrlState(`?${V}&${qs}`).camera).toBeUndefined();
  });

  it("pitch 越界只 drop pitch，相機其餘保留", () => {
    const s = parseUrlState(`?${V}&lng=120&lat=23&z=10&pitch=200`);
    expect(s.camera?.pitch).toBe(0);
    expect(s.camera?.center).toEqual([120, 23]);
  });

  it("bearing 正規化到 -180~180", () => {
    expect(parseUrlState(`?${V}&lng=120&lat=23&z=10&bearing=370`).camera?.bearing).toBe(10);
    expect(parseUrlState(`?${V}&lng=120&lat=23&z=10&bearing=-370`).camera?.bearing).toBe(-10);
    expect(parseUrlState(`?${V}&lng=120&lat=23&z=10&bearing=360`).camera?.bearing).toBe(0);
  });
});

describe("parseUrlState — 圖層安全過濾", () => {
  it("保留合法圖層", () => {
    const s = parseUrlState(`?${V}&layers=aquaculturePonds,aquacultureZone`);
    expect(s.layers).toEqual(["aquaculturePonds", "aquacultureZone"]);
  });

  it("保留日本水資源已發布圖層，供 share/deeplink 還原", () => {
    const keys = ["jpWaterLakes", "jpWaterLocalFacilities", "jpWaterQualityStations", "jpWaterLevelStations"];
    const state = parseUrlState(`?${V}&layers=${keys.join(",")}`);
    expect(state.layers).toEqual(keys);
    expect(buildUrl({ layers: keys as (keyof LayerVisibility)[] }, "https://example.com")).toContain(`layers=${keys.join("%2C")}`);
  });

  it("未知 key 靜默 drop、不影響其他層", () => {
    const s = parseUrlState(`?${V}&layers=aquaculturePonds,notARealLayerKey`);
    expect(s.layers).toEqual(["aquaculturePonds"]);
  });

  it("已下架的圖層：舊分享網址照常開，其他層與其參數不受影響", () => {
    const s = parseUrlState(`?${V}&layers=aisstreamVessels,gfwVesselPresence,gfwHourlyGrid&p.gfwHourlyGridOpacity=0.5&p.aisstreamVesselsOpacity=0.3&p.gfwVesselPresenceOpacity=0.3`);
    expect(s.layers).toEqual(["gfwHourlyGrid"]);
    expect(s.params?.gfwHourlyGridOpacity).toBe(0.5);
    expect(() => parseUrlState(`?${V}&layers=aisstreamVessels&cmp=1&cmpl=aisstreamVessels&pm=aisstreamVessels:x`)).not.toThrow();
  });

  it("🔒 gated 圖層一律 drop（owner-only 資料不得經由網址洩漏）", () => {
    const gated = [...GATED_LAYERS][0]!;
    const s = parseUrlState(`?${V}&layers=${gated},aquaculturePonds`);
    expect(s.layers).toEqual(["aquaculturePonds"]);
  });

  it("🔒 每一個 gated key 逐一驗證都被擋（數量隨 GATED_LAYERS 自動增減）", () => {
    for (const key of GATED_LAYERS) {
      const s = parseUrlState(`?${V}&layers=${key}`);
      expect(s.layers, `${key} 不該通過`).toBeUndefined();
    }
  });

  it("授權 HOLD 圖層不可從 URL 還原", () => {
    for (const key of RELEASE_HOLD_LAYERS) {
      expect(parseUrlState(`?${V}&layers=${key}`).layers, `${key} 不該通過`).toBeUndefined();
    }
  });

  it("allowedLayers 白名單再收一層（/embed 用）", () => {
    const s = parseUrlState(`?${V}&layers=aquaculturePonds,aquacultureZone`, {
      allowedLayers: new Set(["aquaculturePonds"]),
    });
    expect(s.layers).toEqual(["aquaculturePonds"]);
  });

  it("重複 key 去重", () => {
    const s = parseUrlState(`?${V}&layers=aquaculturePonds,aquaculturePonds`);
    expect(s.layers).toEqual(["aquaculturePonds"]);
  });

  it("全部被濾掉時回 undefined 而非空陣列", () => {
    expect(parseUrlState(`?${V}&layers=nope,alsoNope`).layers).toBeUndefined();
  });

  it("production deep link 不得恢復未發布的統計比較圖層", async () => {
    vi.stubEnv("DEV", false);
    vi.stubEnv("VITE_STATISTICS_COMPARISONS_ENABLED", "false");
    const { parseUrlState: parseProductionUrlState } = await loadUrlStateForEnv();

    expect(parseProductionUrlState(`?${V}&layers=statsComparisonEducationInstitutionCountPer10000Residents,statsWasteCounty`).layers)
      .toEqual(["statsWasteCounty"]);
    expect(parseProductionUrlState(`?${V}&layers=statsComparisonEducationInstitutionCountPer10000Residents`).layers)
      .toBeUndefined();
  });

  it("development 與明確 production release opt-in 保留統計比較 deep link", async () => {
    vi.stubEnv("DEV", true);
    vi.stubEnv("VITE_STATISTICS_COMPARISONS_ENABLED", "false");
    const { parseUrlState: parseDevelopmentUrlState } = await loadUrlStateForEnv();
    expect(parseDevelopmentUrlState(`?${V}&layers=statsComparisonEducationInstitutionCountPer10000Residents`).layers)
      .toEqual(["statsComparisonEducationInstitutionCountPer10000Residents"]);

    vi.stubEnv("DEV", false);
    vi.stubEnv("VITE_STATISTICS_COMPARISONS_ENABLED", "true");
    const { parseUrlState: parseReleasedUrlState } = await loadUrlStateForEnv();
    expect(parseReleasedUrlState(`?${V}&layers=statsComparisonEducationInstitutionCountPer10000Residents`).layers)
      .toEqual(["statsComparisonEducationInstitutionCountPer10000Residents"]);
  });

  it("測試用的 key 確實存在於 catalog（避免測試自身腐爛）", () => {
    expect(Object.keys(LAYER_COLORS)).toContain("aquaculturePonds");
    expect(Object.keys(LAYER_COLORS)).toContain("aquacultureZone");
  });
});

describe("parseUrlState — Statistics mode", () => {
  it("sm 只接受 single / overlap，供 URL 覆寫本機偏好", () => {
    expect(parseUrlState(`?${V}&sm=overlap`).statisticsMode).toBe("overlap");
    expect(parseUrlState(`?${V}&sm=single`).statisticsMode).toBe("single");
    expect(parseUrlState(`?${V}&sm=invalid`).statisticsMode).toBeUndefined();
  });

  it("舊網址沒有 sm 時保留 undefined，消費端可依統計 layers 採 documented safe fallback", () => {
    expect(parseUrlState(`?${V}&layers=statsWasteCounty,statsCrimeDrugCasesTownship`).statisticsMode).toBeUndefined();
  });
});

describe("parseUrlState — overlayParams", () => {
  it("解析 p.* 為數字", () => {
    const s = parseUrlState(`?${V}&p.aquaculturePondsOpacity=0.85&p.someIdx=2`);
    expect(s.params).toEqual({ aquaculturePondsOpacity: 0.85, someIdx: 2 });
  });

  it("非數字的 p.* 被 drop（overlayParams 契約只收數字）", () => {
    const s = parseUrlState(`?${V}&p.good=1&p.bad=abc`);
    expect(s.params).toEqual({ good: 1 });
  });

  it("沒有 p.* 時回 undefined", () => {
    expect(parseUrlState(`?${V}&lng=120&lat=23&z=10`).params).toBeUndefined();
  });

  it("空 key（單一個 'p.'）不收", () => {
    expect(parseUrlState(`?${V}&p.=5`).params).toBeUndefined();
  });
});

describe("parseUrlState — 其他欄位", () => {
  it("date 僅接受 YYYY-MM-DD", () => {
    expect(parseUrlState(`?${V}&date=2026-07-15`).date).toBe("2026-07-15");
    expect(parseUrlState(`?${V}&date=2026/07/15`).date).toBeUndefined();
    expect(parseUrlState(`?${V}&date=notadate`).date).toBeUndefined();
    expect(parseUrlState(`?${V}&date=2026-13-45`).date).toBeUndefined();
  });

  it("theme 僅接受 dark / light", () => {
    expect(parseUrlState(`?${V}&theme=light`).theme).toBe("light");
    expect(parseUrlState(`?${V}&theme=neon`).theme).toBeUndefined();
  });

  it("ui 解析為陣列", () => {
    expect(parseUrlState(`?${V}&ui=legend,attribution`).ui).toEqual(["legend", "attribution"]);
  });
});

describe("parseUrlState — style / hour（分享主站畫面用）", () => {
  it("style 接受合法 id", () => {
    expect(parseUrlState(`?${V}&style=satellite`).style).toBe("satellite");
    expect(parseUrlState(`?${V}&style=satellite-streets`).style).toBe("satellite-streets");
    expect(parseUrlState(`?${V}&style=nav-night`).style).toBe("nav-night");
  });

  it("style 格式不合被 drop（消費端 getStyleUrl 另有 fallback）", () => {
    expect(parseUrlState(`?${V}&style=../../etc/passwd`).style).toBeUndefined();
    expect(parseUrlState(`?${V}&style=<script>`).style).toBeUndefined();
    expect(parseUrlState(`?${V}&style=` + "x".repeat(40)).style).toBeUndefined();
  });

  it("h 只收 0–23 整數", () => {
    expect(parseUrlState(`?${V}&h=14`).hour).toBe(14);
    expect(parseUrlState(`?${V}&h=0`).hour).toBe(0);
    expect(parseUrlState(`?${V}&h=23`).hour).toBe(23);
    expect(parseUrlState(`?${V}&h=24`).hour).toBeUndefined();
    expect(parseUrlState(`?${V}&h=-1`).hour).toBeUndefined();
    expect(parseUrlState(`?${V}&h=abc`).hour).toBeUndefined();
  });

  it("h 小數無條件捨去（12.9 → 12）", () => {
    expect(parseUrlState(`?${V}&h=12.9`).hour).toBe(12);
  });
});

describe("parseUrlState — rsys（鐵路營運者／線路過濾）", () => {
  it("單一營運者", () => {
    expect(parseUrlState(`?${V}&rsys=trtc`).railSystems).toEqual(["trtc"]);
  });

  it("多代碼以逗號分隔，保留書寫順序", () => {
    expect(parseUrlState(`?${V}&rsys=trtc,tmrt`).railSystems).toEqual(["trtc", "tmrt"]);
    expect(parseUrlState(`?${V}&rsys=tmrt,trtc`).railSystems).toEqual(["tmrt", "trtc"]);
  });

  it("代碼表裡每個代碼都收得下（營運者級 + 線路級）", () => {
    for (const id of RAIL_CODES) {
      expect(parseUrlState(`?${V}&rsys=${id}`).railSystems).toEqual([id]);
    }
  });

  it("線路級代碼（帶營運者前綴）", () => {
    expect(parseUrlState(`?${V}&rsys=trtc-bl`).railSystems).toEqual(["trtc-bl"]);
    expect(parseUrlState(`?${V}&rsys=trtc-bl,tymc`).railSystems).toEqual(["trtc-bl", "tymc"]);
  });

  it("空白與重複值不影響結果", () => {
    expect(parseUrlState(`?${V}&rsys= trtc , trtc ,tmrt`).railSystems).toEqual(["trtc", "tmrt"]);
  });

  it("未知代碼只 drop 該項，合法的留著（不是整包作廢）", () => {
    expect(parseUrlState(`?${V}&rsys=trtc,nonsense`).railSystems).toEqual(["trtc"]);
    // 未知**線路**同理（trtc-zz 不存在，但 trtc-bl 要活下來）
    expect(parseUrlState(`?${V}&rsys=trtc-zz,trtc-bl`).railSystems).toEqual(["trtc-bl"]);
  });

  it.each([
    ["全部未知", "rsys=nonsense"],
    ["多個未知", "rsys=foo,bar"],
    ["未知線路", "rsys=trtc-zz"],
    ["裸線路碼（沒帶營運者前綴，會撞名故不收）", "rsys=bl"],
    ["貓空纜車（刻意不給代碼）", "rsys=trtc-mk"],
    ["大寫（網址契約一律小寫）", "rsys=TRTC"],
    ["線路碼大寫", "rsys=trtc-BL"],
    ["只有分隔符", "rsys=,,,"],
    ["空值", "rsys="],
  ])("%s → undefined（＝未指定＝顯示全部，不是空白畫面）", (_label, qs) => {
    expect(parseUrlState(`?${V}&${qs}`).railSystems).toBeUndefined();
  });

  it("不帶 rsys 時欄位不存在", () => {
    expect(parseUrlState(`?${V}&layers=rail&date=2026-08-06`).railSystems).toBeUndefined();
  });

  it("向後相容：加了 rsys 之後，舊網址的解析結果不變", () => {
    const legacy = `?${V}&layers=rail&date=2026-08-06&h=8&lng=120.9&lat=23.7&z=7`;
    expect(parseUrlState(legacy)).toEqual({
      camera: { center: [120.9, 23.7], zoom: 7, pitch: 0, bearing: 0 },
      layers: ["rail"],
      date: "2026-08-06",
      hour: 8,
    });
  });

  it("向後相容：升級成營運者／線路代碼後，`rsys=trtc` 的**解析結果**仍是 ['trtc']", () => {
    // 語意（涵蓋範圍）縮小了，但 parse 層沒變 —— 所以不升 URL_STATE_VERSION，
    // 舊嵌入碼不會整組作廢。範圍差異由 resolveRailCodes 表達，見下方 describe。
    expect(parseUrlState(`?${V}&rsys=trtc`)).toEqual({ railSystems: ["trtc"] });
    expect(URL_STATE_VERSION).toBe(1);
  });
});

/** 代碼的**語意**（parse 只管合不合法，收斂成「哪個系統收哪些線」是這裡） */
describe("resolveRailCodes — rsys 代碼語意", () => {
  const lines = (codes: string[], system: string) => {
    const sel = resolveRailCodes(codes)?.get(system as never);
    return sel ? { all: sel.all, lines: [...sel.lineIds].sort() } : null;
  };

  it("未指定 / 空陣列 → null（＝全部，消費端不得當空集合）", () => {
    expect(resolveRailCodes(undefined)).toBeNull();
    expect(resolveRailCodes([])).toBeNull();
  });

  it("撞名：krtc-r（高雄紅線）與 trtc-r（淡水信義線）是不同東西", () => {
    const kr = resolveRailCodes(["krtc-r"])!;
    const tr = resolveRailCodes(["trtc-r"])!;
    expect([...kr.keys()]).toEqual(["krtc"]);
    expect([...tr.keys()]).toEqual(["trtc"]);
    // 兩者的 line_id 都叫 "R"，靠系統前綴才分得開 —— 前綴不是裝飾
    expect(kr.get("krtc")!.lineIds.has("R")).toBe(true);
    expect(tr.get("trtc")!.lineIds.has("R")).toBe(true);
    expect(kr.has("trtc")).toBe(false);
    expect(tr.has("krtc")).toBe(false);
  });

  it("trtc 只剩北捷本體五線（breaking change：不再含機捷與新北四線）", () => {
    expect(lines(["trtc"], "trtc")).toEqual({ all: false, lines: ["BL", "BR", "G", "O", "R"] });
  });

  it("tymc = 機場捷運 A、ntm = 新北四線（都住在 trtc 系統裡）", () => {
    expect(lines(["tymc"], "trtc")).toEqual({ all: false, lines: ["A"] });
    expect(lines(["ntm"], "trtc")).toEqual({ all: false, lines: ["K", "LB", "V", "Y"] });
  });

  it("trtc,tymc,ntm 的聯集 ＝ 舊版 rsys=trtc 的涵蓋範圍（貓空纜車除外）", () => {
    expect(lines(["trtc", "tymc", "ntm"], "trtc")).toEqual({
      all: false,
      lines: ["A", "BL", "BR", "G", "K", "LB", "O", "R", "V", "Y"],
    });
  });

  it("營運者與其線路混用取聯集（trtc,trtc-bl ＝ trtc）", () => {
    expect(lines(["trtc", "trtc-bl"], "trtc")).toEqual(lines(["trtc"], "trtc"));
    expect(lines(["trtc-bl", "tymc"], "trtc")).toEqual({ all: false, lines: ["A", "BL"] });
  });

  it("系統即最細粒度者（tra / thsr / klrt / krtc / tmrt）是 all，不做線路過濾", () => {
    for (const id of ["tra", "thsr", "klrt", "krtc", "tmrt"]) {
      expect(lines([id], id)).toEqual({ all: true, lines: [] });
    }
    // 系統級與其線路混用時，系統級勝出（all 不會被線路收斂回去）
    expect(lines(["krtc-r", "krtc"], "krtc")!.all).toBe(true);
  });
});

describe("lang", () => {
  it("非中文才寫入網址，並可 round-trip", () => {
    for (const lang of ["en", "ja"] as const) {
      const url = buildUrl({ lang }, "https://example.com");
      expect(url).toBe(`https://example.com?${V}&lang=${lang}`);
      expect(parseUrlState(url.split("?")[1]!).lang).toBe(lang);
    }
  });
  it("zh-TW 是預設，不寫入", () => {
    expect(buildUrl({ lang: "zh-TW" }, "https://example.com")).toBe(`https://example.com?${V}`);
  });
  it("壞值丟棄，不影響其他欄位", () => {
    expect(parseUrlState(`${V}&lang=xx`).lang).toBeUndefined();
  });
  it("cleanUrl：中文回乾淨路徑，外文保留語系", () => {
    expect(cleanUrl("/", "zh-TW")).toBe("/");
    expect(cleanUrl("/", "en")).toBe(`/?${V}&lang=en`);
  });
});

describe("buildUrl", () => {
  it("空 state 產出乾淨的版本化網址", () => {
    expect(buildUrl({}, "https://example.com/embed")).toBe(`https://example.com/embed?${V}`);
  });

  it("base 已有 query 時用 & 串接", () => {
    expect(buildUrl({}, "https://example.com/e?x=1")).toBe(`https://example.com/e?x=1&${V}`);
  });

  it("序列化 Statistics mode，分享網址可決定性重現單一或重疊", () => {
    expect(buildUrl({ statisticsMode: "overlap" }, "https://example.com/embed")).toContain("sm=overlap");
    expect(buildUrl({ statisticsMode: "single" }, "https://example.com/embed")).toContain("sm=single");
  });

  it("pitch / bearing 為 0 時不寫入（保持網址精簡）", () => {
    const url = buildUrl(
      { camera: { center: [120.13, 23.09], zoom: 11.2, pitch: 0, bearing: 0 } },
      "https://e.com",
    );
    expect(url).not.toContain("pitch");
    expect(url).not.toContain("bearing");
  });

  it("round-trip：parse(build(x)) === x", () => {
    const original = {
      camera: { center: [120.13, 23.09] as [number, number], zoom: 11.2, pitch: 45, bearing: -20 },
      layers: ["aquaculturePonds", "aquacultureZone"] as (keyof LayerVisibility)[],
      params: { aquaculturePondsOpacity: 0.85 },
      date: "2026-07-15",
      hour: 14,
      style: "satellite",
      theme: "dark" as const,
      ui: ["legend"],
      railSystems: ["trtc", "tmrt"],
    };
    const url = buildUrl(original, "https://example.com/embed");
    const parsed = parseUrlState(new URL(url).search);
    expect(parsed).toEqual(original);
  });

  it("GFW v4 不再以 URL query gate 控制", () => {
    expect(buildUrl({}, "https://e.com")).not.toContain("gfwV4Shadow");
    expect(parseUrlState("?gfwV4Shadow=1")).not.toHaveProperty("gfwV4Shadow");
  });

  it("railSystems 對稱輸出成 rsys=（空陣列不寫入）", () => {
    expect(buildUrl({ railSystems: ["trtc"] }, "https://e.com")).toContain("rsys=trtc");
    expect(buildUrl({ railSystems: [] }, "https://e.com")).not.toContain("rsys");
  });

  it("線路級代碼 round-trip（連字號不被編碼成 %2D）", () => {
    const url = buildUrl({ railSystems: ["trtc-bl", "krtc-r"] }, "https://e.com");
    expect(url).toContain("rsys=trtc-bl%2Ckrtc-r");
    expect(parseUrlState(new URL(url).search).railSystems).toEqual(["trtc-bl", "krtc-r"]);
  });

  it("round-trip 座標精度：4 位小數（~11m）足夠且不放大浮點雜訊", () => {
    const url = buildUrl(
      { camera: { center: [120.123456789, 23.987654321], zoom: 11.23456, pitch: 0, bearing: 0 } },
      "https://e.com",
    );
    const c = parseUrlState(new URL(url).search).camera!;
    expect(c.center).toEqual([120.1235, 23.9877]);
    expect(c.zoom).toBe(11.23);
  });
});

describe("網址長度（十幾個圖層會不會太長）", () => {
  it("20 個最長 layer key 仍遠低於 2000 字元的實務安全線", () => {
    const longest = Object.keys(LAYER_COLORS)
      .sort((a, b) => b.length - a.length)
      .slice(0, 20) as (keyof LayerVisibility)[];
    const url = buildUrl(
      {
        camera: { center: [120.13, 23.09], zoom: 11.2, pitch: 0, bearing: 0 },
        layers: longest,
        date: "2026-07-30",
        hour: 14,
        style: "satellite",
      },
      "https://mini-taiwan-pulse.itsmigu.com/",
    );
    // Derived metric keys remain below the documented 2000-character interoperability budget.
    expect(url.length).toBeLessThan(2000);
  });
});

describe("country（c=，國家主體）", () => {
  it("只收小寫已知國碼，轉成大寫 CountryCode", () => {
    expect(parseUrlState("?v=1&c=jp").country).toBe("JP");
    expect(parseUrlState("?v=1&c=fr").country).toBe("FR");
    expect(parseUrlState("?v=1&c=gb").country).toBe("GB");
    expect(parseUrlState("?v=1&c=uk").country).toBeUndefined();
    expect(parseUrlState("?v=1&c=tw").country).toBe("TW");
    expect(parseUrlState("?v=1&c=JP").country).toBeUndefined();
    expect(parseUrlState("?v=1&c=kr").country).toBe("KR");
    expect(parseUrlState("?v=1&c=KR").country).toBeUndefined();
    expect(parseUrlState("?v=1&c=ca").country).toBe("CA");
    expect(parseUrlState("?v=1&c=CA").country).toBeUndefined();
    expect(parseUrlState("?v=1&c=kp").country).toBeUndefined();
    expect(parseUrlState("?v=1&c=").country).toBeUndefined();
  });

  it("buildUrl 寫小寫、台灣不寫，且可 round-trip", () => {
    expect(buildUrl({ country: "TW" }, "/")).toBe("/?v=1");
    // 相機在台灣時 TW 可省略；相機在日本卻選台灣時 c=tw 必須保留（review F013/F015/F017）
    expect(buildUrl({ country: "TW", camera: { center: [121.5, 25.0], zoom: 8, pitch: 0, bearing: 0 } }, "/")).not.toContain("c=");
    const jpCam = buildUrl({ country: "TW", camera: { center: [139.7, 35.7], zoom: 8, pitch: 0, bearing: 0 } }, "/");
    expect(jpCam).toContain("c=tw");
    expect(parseUrlState(jpCam.slice(1)).country).toBe("TW");
    const url = buildUrl({ country: "JP" }, "/");
    expect(url).toBe("/?v=1&c=jp");
    expect(parseUrlState(url.slice(1)).country).toBe("JP");
  });

  it("c=th（泰國，第 0 波尚無圖層）round-trip", () => {
    const url = buildUrl({ country: "TH" }, "/");
    expect(url).toBe("/?v=1&c=th");
    expect(parseUrlState(url.slice(1)).country).toBe("TH");
  });

  it("c= 與 layers= 一起 round-trip（日本、法國、台灣；主題身分改為 (country, title) 後不變）", () => {
    for (const [country, layers, expected] of [
      ["JP", ["jpStations", "jpGsiRelief"], "/?v=1&layers=jpStations%2CjpGsiRelief&c=jp"],
      ["FR", ["anfrWirelessSites"], "/?v=1&layers=anfrWirelessSites&c=fr"],
      ["GB", ["gbAdminBoundaries", "gbSmallAreaBoundaries"], "/?v=1&layers=gbAdminBoundaries%2CgbSmallAreaBoundaries&c=gb"],
      ["KR", ["krAdminBoundaries"], "/?v=1&layers=krAdminBoundaries&c=kr"],
      ["CA", ["caAdminBoundaries"], "/?v=1&layers=caAdminBoundaries&c=ca"],
      ["IE", ["ieAdminBoundaries"], "/?v=1&layers=ieAdminBoundaries&c=ie"],
      ["PH", ["phAdminBoundaries"], "/?v=1&layers=phAdminBoundaries&c=ph"],
      ["VN", ["vnAdminBoundaries"], "/?v=1&layers=vnAdminBoundaries&c=vn"],
      ["TW", ["ooklaMobileTaiwan"], "/?v=1&layers=ooklaMobileTaiwan"],
    ] as const) {
      const url = buildUrl({ country, layers: [...layers] }, "/");
      expect(url).toBe(expected);
      const parsed = parseUrlState(url.slice(2));
      expect(parsed.layers).toEqual(layers);
      expect(parsed.country ?? "TW").toBe(country);
    }
  });

  it("沒有 c= 的舊分享網址：國家由圖層的 manifest country 推斷（不經主題 title）", () => {
    expect(parseUrlState("?v=1&layers=jpStations").country).toBeUndefined();
    expect(countryForLayerKeys(parseUrlState("?v=1&layers=jpStations").layers ?? [])).toBe("JP");
    expect(countryForLayerKeys(parseUrlState("?v=1&layers=anfrWirelessSites").layers ?? [])).toBe("FR");
    expect(countryForLayerKeys(parseUrlState("?v=1&layers=gbAdminBoundaries").layers ?? [])).toBe("GB");
    expect(countryForLayerKeys(parseUrlState("?v=1&layers=krAdminBoundaries").layers ?? [])).toBe("KR");
    expect(countryForLayerKeys(parseUrlState("?v=1&layers=caOilGas").layers ?? [])).toBe("CA");
    expect(countryForLayerKeys(parseUrlState("?v=1&layers=ooklaMobileTaiwan").layers ?? [])).toBe("TW");
  });
});

describe("pm= 統計呈現方式", () => {
  it("parses well-formed entries and drops malformed ones", () => {
    expect(parseUrlState(`?${V}&pm=statsA:circle,bad,statsB:Circle,:circle,statsC:dots`).presentation).toEqual({ statsA: "circle", statsC: "dots" });
    expect(parseUrlState(`?${V}&pm=,,`).presentation).toBeUndefined();
    expect(parseUrlState(`?${V}`).presentation).toBeUndefined();
  });

  it("round-trips through buildUrl (sorted, only when present)", () => {
    const url = buildUrl({ presentation: { statsB: "circle", statsA: "circle" } }, "/");
    expect(parseUrlState(url.slice(url.indexOf("?"))).presentation).toEqual({ statsA: "circle", statsB: "circle" });
    expect(decodeURIComponent(url)).toContain("pm=statsA:circle,statsB:circle");
    expect(buildUrl({}, "/")).not.toContain("pm=");
  });
});

describe("比較模式 cmp*（選填欄位、不升版）", () => {
  const camera = { center: [121.5, 25.03] as [number, number], zoom: 10, pitch: 0, bearing: 0 };

  it("沒有比較狀態時 buildUrl 輸出與加欄位前逐字相同", () => {
    expect(buildUrl({ camera, layers: ["flights"] as (keyof LayerVisibility)[] }, "/")).toBe("/?v=1&lng=121.5&lat=25.03&z=10&layers=flights");
  });

  it("舊網址（沒有 cmp）解析結果不含 compare", () => {
    expect(parseUrlState(`?${V}&lng=121.5&lat=25&z=10`).compare).toBeUndefined();
  });

  it("沒有 cmp=1 時其他 cmp 參數一律不採用", () => {
    expect(parseUrlState(`?${V}&cmpx=0.3&cmpr=historicalMapSinica`).compare).toBeUndefined();
  });

  it("往返：把手、側別、左右期別與細項", () => {
    const compare = {
      split: 0.35,
      left: ["statsA"],
      right: ["historicalMapSinica"],
      leftSelection: { statsB: { Period: "2018-12-abc", DimSex: "female" } },
      rightSelection: { statsB: { Period: "2026-08-def", DimSex: "male" } },
    };
    const url = buildUrl({ camera, compare }, "/");
    expect(url).toContain("cmp=1");
    expect(url).toContain("cmpx=0.35");
    const parsed = parseUrlState(url.slice(1));
    expect(parsed.compare).toEqual(compare);
  });

  it("只記非預設：把手在中間、全部兩側時只有 cmp=1", () => {
    const url = buildUrl({ camera, compare: { split: 0.5 } }, "/");
    expect(url).toBe("/?v=1&lng=121.5&lat=25.03&z=10&cmp=1");
    expect(parseUrlState(url.slice(1)).compare).toEqual({});
  });

  it("壞值逐一略過：越界把手、非法 key、含分隔字元的值", () => {
    const parsed = parseUrlState(`?${V}&cmp=1&cmpx=2&cmpl=ok,bad-key,ok&cmpr=ok,also&cmpdl=statsB:Period=x;Bad-Suffix=y;DimSex=,9bad:Period=1`);
    expect(parsed.compare).toEqual({ left: ["ok"], right: ["also"], leftSelection: { statsB: { Period: "x" } } });
  });

  it("中文細項值經 URL 編碼往返", () => {
    const compare = { rightSelection: { statsC: { DimCancer: "肺癌" } } };
    expect(parseUrlState(buildUrl({ compare }, "/").slice(1)).compare).toEqual(compare);
  });
});

describe("兩國並排 cmp=2（G2-1，選填欄位、不升版）", () => {
  const camera = { center: [121.5, 25.03] as [number, number], zoom: 10, pitch: 0, bearing: 0 };

  it("往返：右側國家、右圖鏡頭（含旋轉傾斜）、關掉比例尺同步", () => {
    const compare = {
      mode: "countries" as const,
      rightCountry: "GB" as const,
      rightCamera: { center: [-0.1276, 51.5072] as [number, number], zoom: 9.36, bearing: 15, pitch: 30 },
      scaleLocked: false as const,
    };
    const url = buildUrl({ camera, compare }, "/");
    expect(url).toContain("cmp=2");
    expect(url).toContain("cmpc=gb");
    expect(decodeURIComponent(url)).toContain("cmpv=-0.1276,51.5072,9.36,15,30");
    expect(url).toContain("cmpsl=0");
    expect(parseUrlState(url.slice(url.indexOf("?"))).compare).toEqual(compare);
  });

  it("只記非預設：比例尺同步開著不寫 cmpsl；沒有旋轉傾斜時 cmpv 只有三段；不寫拉桿參數", () => {
    const url = buildUrl({ camera, compare: { mode: "countries", rightCountry: "JP", rightCamera: { center: [139.7, 35.68], zoom: 10, bearing: 0, pitch: 0 }, split: 0.3, left: ["statsA"] } }, "/");
    expect(decodeURIComponent(url)).toBe("/?v=1&lng=121.5&lat=25.03&z=10&cmp=2&cmpc=jp&cmpv=139.7,35.68,10");
    expect(parseUrlState(url.slice(url.indexOf("?"))).compare).toEqual({ mode: "countries", rightCountry: "JP", rightCamera: { center: [139.7, 35.68], zoom: 10, bearing: 0, pitch: 0 } });
  });

  it("當地同時刻（G2-4）：cmpt=local 往返；同一刻不寫；拉桿與未知值不收", () => {
    const compare = { mode: "countries" as const, rightCountry: "GB" as const, timeAlign: "local" as const };
    const url = buildUrl({ camera, compare }, "/");
    expect(url).toContain("cmpt=local");
    expect(parseUrlState(url.slice(url.indexOf("?"))).compare).toEqual(compare);
    expect(buildUrl({ camera, compare: { mode: "countries", rightCountry: "GB" } }, "/")).not.toContain("cmpt");
    expect(parseUrlState(`?${V}&cmp=2&cmpc=gb&cmpt=utc`).compare).toEqual({ mode: "countries", rightCountry: "GB" });
    expect(parseUrlState(`?${V}&cmp=1&cmpt=local`).compare).toEqual({});
  });

  it("右側不收台灣與未知國碼；鏡頭壞掉整個不收；cmp=1 舊網址不受影響", () => {
    expect(parseUrlState(`?${V}&cmp=2&cmpc=tw&cmpv=121,25,10`).compare).toEqual({ mode: "countries" });
    expect(parseUrlState(`?${V}&cmp=2&cmpc=zz`).compare).toEqual({ mode: "countries" });
    expect(parseUrlState(`?${V}&cmp=2&cmpc=gb&cmpv=-0.1,95,10`).compare).toEqual({ mode: "countries", rightCountry: "GB" });
    expect(parseUrlState(`?${V}&cmp=2&cmpc=gb&cmpv=-0.1,51.5`).compare).toEqual({ mode: "countries", rightCountry: "GB" });
    expect(parseUrlState(`?${V}&cmp=1&cmpc=gb&cmpsl=0`).compare).toEqual({});
    expect(parseUrlState(`?${V}&cmp=4&cmpc=gb`).compare).toBeUndefined();
  });
});

describe("統計選取走哪條網址欄位（PR #1212 r4676209967、PR #1221 r4677347309）", () => {
  it("兩國並排與無比較用單地圖 sel；拉桿比較用 cmpdl／cmpdr", async () => {
    const { usesSingleMapSelection } = await import("../urlState");
    expect(usesSingleMapSelection(undefined)).toBe(true);
    expect(usesSingleMapSelection({ mode: "countries" })).toBe(true);
    expect(usesSingleMapSelection({})).toBe(false);
  });
});

describe("兩地並排網址（cmp=3）", () => {
  it("來回一致；不合法或左右相同的鄉鎮代碼不收", () => {
    const compare = { mode: "places" as const, leftPlace: "10013040", rightPlace: "10002050", scaleLocked: false as const };
    const url = new URL(buildUrl({ compare }, "https://x.test/"));
    expect(url.searchParams.get("cmp")).toBe("3");
    expect(parseUrlState(url.search)?.compare).toEqual(compare);
    expect(parseUrlState("?v=1&cmp=3&cmpa=abc&cmpb=10002050")?.compare).toEqual({ mode: "places", rightPlace: "10002050" });
    expect(parseUrlState("?v=1&cmp=3&cmpa=10002050&cmpb=10002050")?.compare).toEqual({ mode: "places", leftPlace: "10002050" });
  });
});
