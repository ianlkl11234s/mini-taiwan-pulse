import { describe, expect, it } from "vitest";
import { parseGearName, positionAt, rowsToSignals, signalsAt, type AisSignalRow } from "../aisSignals";

describe("parseGearName", () => {
  it.each([
    ["MINPUYU16888-40-62%", "MINPUYU16888", "40", 62, null],
    ["MINLIANYU61508-2799%", "MINLIANYU61508", "27", 99, null], // 20 字欄位把序號和電量黏在一起
    ["CT2-6509-G91%", "CT2-6509", "G", 91, null],
    ["MINHUIYU04589-13 90%", "MINHUIYU04589", "13", 90, null],
    ["BUOY35634-12    13V2", "BUOY35634", "12", null, 13.2],
    ["998000340     12.50V", "998000340", null, null, 12.5],
    ["SUQIYU04202-03_7.6V", "SUQIYU04202", "03", null, 7.6],
    ["MINHUIYU04088-03_8.1", "MINHUIYU04088", "03", null, 8.1],
    ["MINHUIYU00281-17", "MINHUIYU00281", "17", null, null],
    ["AIS NET MARK_53%", null, null, 53, null],
    ["HSD-NET-05415-14-", "HSD-NET-05415", "14", null, null],
  ])("%s", (raw, parent, serial, battery, voltage) => {
    expect(parseGearName(raw)).toEqual({ parent, serial, battery, voltage });
  });
});

const row = (over: Partial<AisSignalRow>): AisSignalRow => ({
  mmsi: "1", ship_name: "A1234-1", ship_type: null, reason: "serial", trail: "24,120,1000;24.01,120.02,4600", ...over,
});

describe("位置", () => {
  it("兩筆之間直線內插；首末筆之外不畫", () => {
    const [s] = rowsToSignals([row({})]);
    const mid = positionAt(s!.path, 2800)!;
    expect(mid[0]).toBeCloseTo(120.01);
    expect(mid[1]).toBeCloseTo(24.005);
    expect(positionAt(s!.path, 999)).toBeNull();
    expect(positionAt(s!.path, 4601)).toBeNull();
  });
  it("推定的漁網標標記 inferred，直接寫明的不標", () => {
    const fc = signalsAt(rowsToSignals([row({}), row({ mmsi: "2", reason: "battery" })]), "gear", 2000);
    expect(fc.features.map((f) => f.properties!.inferred)).toEqual([1, 0]);
  });
});
