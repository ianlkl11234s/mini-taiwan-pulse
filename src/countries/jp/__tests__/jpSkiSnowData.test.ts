import { afterEach, describe, expect, it, vi } from "vitest";
import sample from "./__fixtures__/jp_ski_snow_v1.sample.json";
import {
  ensureJpSkiSnow, getJpSkiSnowState, jpSkiSnowUrl, JP_SKI_SNOW_URL, parseJpSkiSnow, resetJpSkiSnow, skiSnowOverride, snowLevel, snowRatio,
  type JpSkiSnowFile,
} from "../jpSkiSnowData";

afterEach(() => { vi.unstubAllGlobals(); resetJpSkiSnow(); });

describe("parseJpSkiSnow", () => {
  it("接受 jp_ski_snow_v1（ok／off_season），其餘一律視為不可用", () => {
    expect(parseJpSkiSnow(sample).kind).toBe("ok");
    expect(parseJpSkiSnow({ ...sample, status: "off_season" }).kind).toBe("ok");
    expect(parseJpSkiSnow({ ...sample, schema: "v2" }).kind).toBe("unavailable");
    expect(parseJpSkiSnow({ ...sample, status: "broken" }).kind).toBe("unavailable");
    expect(parseJpSkiSnow(null).kind).toBe("unavailable");
    expect(parseJpSkiSnow("x").kind).toBe("unavailable");
  });
});

describe("snowLevel：0 是真值，缺值不是 0", () => {
  it("0–7 保留，255、null、缺欄位、越界＝null", () => {
    expect(snowLevel({ lv: 0 })).toBe(0);
    expect(snowLevel({ lv: 7 })).toBe(7);
    for (const lv of [255, null, undefined, 8, -1, 2.5]) expect(snowLevel({ lv: lv as number | null })).toBeNull();
    expect(snowLevel(undefined)).toBeNull();
  });
});

describe("skiSnowOverride", () => {
  it("沒有資料（idle／不可用）＝全部無資料", () => {
    expect(skiSnowOverride({ kind: "unavailable" }).missing).toBe(true);
    expect(skiSnowOverride({ kind: "idle" }).missing).toBe(true);
  });
  it("level 0 與缺值分開：0 進色階表，沒有 lv 的雪場列入 missing 以外", () => {
    const data = { ...sample, resorts: { "way/1": { lv: 0 }, "way/2": { lv: 3 }, "way/3": { lv: null }, "way/4": {} } } as unknown as JpSkiSnowFile;
    const o = skiSnowOverride({ kind: "ok", data });
    const color = JSON.stringify(o.color);
    expect(color).toContain("way/1");
    expect(color).toContain("way/2");
    expect(color).not.toContain("way/3");
    expect(color).not.toContain("way/4");
    // missing：match(osm_id, 有資料者) → false，其餘 true
    expect(JSON.stringify(o.missing)).toBe(JSON.stringify(["match", ["get", "osm_id"], ["way/1", "way/2"], false, true]));
  });
  it("季外（resorts 空）＝全部無資料", () => {
    expect(skiSnowOverride({ kind: "ok", data: { ...sample, status: "off_season", resorts: {} } as unknown as JpSkiSnowFile }).missing).toBe(true);
  });
});

describe("snowRatio：平年值 ≥10 cm 才給比值（D9）", () => {
  it("切點 <70% 偏少、70–130% 接近、>130% 偏多", () => {
    expect(snowRatio(6, 10).kind).toBe("low");
    expect(snowRatio(7, 10).kind).toBe("normal");
    expect(snowRatio(13, 10).kind).toBe("normal");
    expect(snowRatio(14, 10).kind).toBe("high");
    expect(snowRatio(9, 10, 90)).toEqual({ kind: "normal", pct: 90 }); // 優先採官方平年比
  });
  it("平年值 <10 cm＝季初，不給比值；平年或現在缺值＝none（不當 0）", () => {
    expect(snowRatio(5, 9)).toEqual({ kind: "early", pct: null });
    expect(snowRatio(0, 0)).toEqual({ kind: "early", pct: null });
    expect(snowRatio(5, null)).toEqual({ kind: "none", pct: null });
    expect(snowRatio(null, 20)).toEqual({ kind: "none", pct: null });
  });
});

describe("ensureJpSkiSnow：404 不丟例外、不重複抓", () => {
  it("404 → unavailable，30 分鐘內不重試；之後可重試", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 404, json: async () => ({}) });
    vi.stubGlobal("fetch", fetchMock);
    ensureJpSkiSnow(1_000);
    await vi.waitFor(() => expect(getJpSkiSnowState().kind).toBe("unavailable"));
    ensureJpSkiSnow(2_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    ensureJpSkiSnow(1_000 + 31 * 60_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
  it("斷線（fetch reject）也是 unavailable；成功則 ok", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("net")));
    ensureJpSkiSnow(1_000);
    await vi.waitFor(() => expect(getJpSkiSnowState().kind).toBe("unavailable"));
    resetJpSkiSnow();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => sample }));
    ensureJpSkiSnow(1_000);
    await vi.waitFor(() => expect(getJpSkiSnowState().kind).toBe("ok"));
  });
  it("預設網址是 R2 正式路徑；沒覆蓋時不用 DEV 變數", () => {
    expect(JP_SKI_SNOW_URL).toBe("https://data.itsmigu.com/ski-snow/jp/v1/latest.json");
    vi.stubEnv("VITE_JP_SKI_SNOW_URL", "");
    expect(jpSkiSnowUrl()).toBe(JP_SKI_SNOW_URL);
  });
});
