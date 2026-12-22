import { describe, expect, it } from "vitest";

import { buildMicroSensorsGeoJSON } from "../microSensorsLoader";
import { microSensorModeFilter, MICRO_SENSOR_NO_DATA_COLOR } from "../microSensorTypes";
import type { MicroSensor } from "../../types";

const sensor = (source: string, deviceId: string, values: Partial<MicroSensor> = {}): MicroSensor => ({
  deviceId, source, siteName: null, area: null, app: null, lon: 121, lat: 25,
  observedAt: "2026-12-22T06:00:00+00:00", pm25: 10, pm10: null, pm1: null, temperature: null, humidity: null,
  ...values,
});

const FEATURES = buildMicroSensorsGeoJSON([
  sensor("colife_epa", "E1"),
  sensor("taichung", "T1", { temperature: 22, humidity: 70 }),
  sensor("taichung", "T-missing"),
]).features;

/** 只解讀本圖層用到的兩種形狀：null（不濾）與 ["!", ["in", ["get","source"], ["literal", [...]]]] */
function visibleIds(modeIdx: number): string[] {
  const filter = microSensorModeFilter(modeIdx) as [string, [string, unknown, [string, string[]]]] | null;
  if (filter) expect([filter[0], filter[1][0]]).toEqual(["!", "in"]);
  const hidden = filter ? filter[1][2][1] : [];
  return FEATURES.filter((f) => !hidden.includes(f.properties!.source as string)).map((f) => f.properties!.deviceId as string);
}

describe("微型感測三模式顯示哪些來源", () => {
  it("PM2.5 模式全部都畫", () => {
    expect(visibleIds(0)).toEqual(["E1", "T1", "T-missing"]);
  });

  it.each([[1, "colorTemp"], [2, "colorHum"]] as const)("模式 %i 只畫臺中市；臺中缺值的點保留灰色", (mode, colorKey) => {
    expect(visibleIds(mode)).toEqual(["T1", "T-missing"]);
    expect(FEATURES[2]!.properties![colorKey]).toBe(MICRO_SENSOR_NO_DATA_COLOR);
  });
});
