import { describe, expect, it } from "vitest";
import { decodeFreewayGantryDay, freewayGantryFileUrl, freewayGantryRoot } from "../freewayGantryReplayLoader";
import {
  DEFAULT_FREEWAY_GANTRY_ROOT, FREEWAY_GANTRY_DAY_SCHEMA, estimatedMinutes, freewayGantryDateStates,
  readGantryVolume, readPairVolume, readSpeed, speedColor, FREEWAY_GANTRY_NODATA_COLOR, FREEWAY_GANTRY_SPEED_COLORS,
  type FreewayGantryDayMeta,
} from "../freewayGantryReplayTypes";

/** 2 門架對 × 2 車種 × 3 時段；1 門架 × 2 × 3 */
function fixture(): { meta: FreewayGantryDayMeta; buf: ArrayBuffer } {
  const P = 2, V = 2, T = 3, G = 1;
  const speedLen = P * V * T, volLen = P * V * T, gLen = G * V * T;
  const volOff = speedLen + (speedLen % 2); // 2 位元組對齊
  const gOff = volOff + volLen * 2;
  const buf = new ArrayBuffer(gOff + gLen * 2);
  const speed = new Uint8Array(buf, 0, speedLen);
  speed.set([80, 255, 255, /* p0 v1 */ 90, 91, 255, /* p1 v0 */ 30, 255, 255, /* p1 v1 */ 255, 255, 255]);
  new Uint16Array(buf, volOff, volLen).set([12, 0, 65535, 3, 4, 65535, 7, 0, 65535, 0, 0, 65535]);
  new Uint16Array(buf, gOff, gLen).set([100, 0, 65535, 5, 6, 65535]);
  const meta: FreewayGantryDayMeta = {
    schema: FREEWAY_GANTRY_DAY_SCHEMA, date: "2026-11-27", slots: T, slot_minutes: 5, provisional: false,
    vehicles: [{ code: "31" }, { code: "all" }], pairs: ["A-B", "B-C"], gantries: ["A"],
    bin: { path: "days/x.bin.gz", bytes_raw: buf.byteLength },
    arrays: {
      m05a_speed: { dtype: "uint8", offset: 0, length: speedLen, shape: [P, V, T], missing: 255 },
      m05a_volume: { dtype: "uint16", offset: volOff, length: volLen, shape: [P, V, T], missing: 65535 },
      m03a_volume: { dtype: "uint16", offset: gOff, length: gLen, shape: [G, V, T], missing: 65535 },
    },
  };
  return { meta, buf };
}

describe("freewayGantryReplay decode", () => {
  it("讀格子：255／65535 是缺值（null），0 車是 0", () => {
    const { meta, buf } = fixture();
    const day = decodeFreewayGantryDay(meta, buf);
    expect(readSpeed(day, 0, 0, 0)).toBe(80);
    expect(readSpeed(day, 0, 0, 1)).toBeNull();
    expect(readSpeed(day, 1, 0, 0)).toBe(30);
    expect(readPairVolume(day, 0, 0, 1)).toBe(0);
    expect(readPairVolume(day, 0, 0, 2)).toBeNull();
    expect(readGantryVolume(day, 0, 1, 1)).toBe(6);
    expect(day.pairIndex.get("B-C")).toBe(1);
    // p0 v1 時段 1 有車速 → 最後有資料的時段＝1
    expect(day.lastSlotWithData).toBe(1);
  });

  it("長度不符或形狀不符就拒收", () => {
    const { meta, buf } = fixture();
    expect(() => decodeFreewayGantryDay({ ...meta, bin: { ...meta.bin, bytes_raw: 1 } }, buf)).toThrow();
    expect(() => decodeFreewayGantryDay({ ...meta, pairs: ["A-B"] }, buf)).toThrow();
  });
});

describe("freewayGantryReplay 日期選單", () => {
  it("範圍內沒有檔的日期反灰、初步數字另標、missing_dates 擴大範圍", () => {
    const states = freewayGantryDateStates({
      days: [
        { date: "2026-10-21", provisional: false, meta: "", bin: "" },
        { date: "2026-10-23", provisional: false, meta: "", bin: "" },
        { date: "2026-10-24", provisional: true, meta: "", bin: "" },
      ],
      missing_dates: ["2026-10-19"],
    });
    expect(states.map((s) => `${s.date.slice(8)}:${s.state}`)).toEqual([
      "19:missing", "20:missing", "21:data", "22:missing", "23:data", "24:provisional",
    ]);
  });
});

describe("freewayGantryReplay 數值", () => {
  it("推算通過時間：車速缺值不算", () => {
    expect(estimatedMinutes(1500, 90)).toBeCloseTo(1);
    expect(estimatedMinutes(1500, null)).toBeNull();
    expect(estimatedMinutes(null, 90)).toBeNull();
  });
  it("車速分級色與缺值色", () => {
    expect(speedColor(null)).toBe(FREEWAY_GANTRY_NODATA_COLOR);
    expect(speedColor(10)).toBe(FREEWAY_GANTRY_SPEED_COLORS[0]);
    expect(speedColor(60)).toBe(FREEWAY_GANTRY_SPEED_COLORS[3]);
    expect(speedColor(110)).toBe(FREEWAY_GANTRY_SPEED_COLORS[4]);
  });
  it("網址：正式站固定預設；DEV 才吃覆寫；路徑不可離開根目錄", () => {
    expect(freewayGantryRoot({ DEV: false, VITE_FREEWAY_GANTRY_BASE: "http://x/" })).toBe(DEFAULT_FREEWAY_GANTRY_ROOT);
    expect(freewayGantryRoot({ DEV: true, VITE_FREEWAY_GANTRY_BASE: "http://localhost:1/fg" })).toBe("http://localhost:1/fg/");
    expect(freewayGantryFileUrl(DEFAULT_FREEWAY_GANTRY_ROOT, "days/a.json")).toBe(`${DEFAULT_FREEWAY_GANTRY_ROOT}days/a.json`);
    expect(() => freewayGantryFileUrl(DEFAULT_FREEWAY_GANTRY_ROOT, "../x")).toThrow();
    expect(() => freewayGantryFileUrl(DEFAULT_FREEWAY_GANTRY_ROOT, "/x")).toThrow();
  });
});
