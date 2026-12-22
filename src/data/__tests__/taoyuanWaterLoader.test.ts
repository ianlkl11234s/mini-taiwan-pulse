import { describe, expect, it } from "vitest";
import { taoyuanWaterFC, taoyuanWaterStatus, type TaoyuanWaterStation } from "../taoyuanWaterLoader";

const T0 = 1_797_919_200;
const station = (over: Partial<TaoyuanWaterStation> = {}): TaoyuanWaterStation => ({
  station_id: "A", name: "甲橋", town: "中壢區", lat: 24.9, lng: 121.2, yellow_alert_m: 10, red_alert_m: 12, readings: [{ t: T0, v: 9 }, { t: T0 + 600, v: 11 }], ...over,
});

describe("桃園水位站", () => {
  it("警戒判斷：等於門檻就算達到；只設一種也能判；都沒設＝未設定", () => {
    expect(taoyuanWaterStatus(12, 10, 12, 0)).toBe("red");
    expect(taoyuanWaterStatus(10, 10, 12, 0)).toBe("yellow");
    expect(taoyuanWaterStatus(9.99, 10, 12, 0)).toBe("normal");
    expect(taoyuanWaterStatus(12, null, 12, 0)).toBe("red");
    expect(taoyuanWaterStatus(99, null, null, 0)).toBe("unset");
  });
  it("超過 2 小時沒有新讀值：不判斷警戒，也不當成正常", () => {
    expect(taoyuanWaterStatus(99, 10, 12, 7200)).toBe("red");
    expect(taoyuanWaterStatus(99, 10, 12, 7201)).toBe("stale");
  });
  it("跟時間軸切片，標自己的觀測時間；還沒有讀值的站不畫", () => {
    const at = (t: number) => taoyuanWaterFC([station()], t).features.map((f) => f.properties);
    expect(at(T0 - 1)).toEqual([]);
    expect(at(T0 + 599)[0]).toMatchObject({ value: 9, status: "normal", observed_at: new Date(T0 * 1000).toISOString() });
    expect(at(T0 + 600)[0]).toMatchObject({ value: 11, status: "yellow" });
    expect(at(T0 + 600 + 7201)[0]).toMatchObject({ value: 11, status: "stale" });
  });
});
