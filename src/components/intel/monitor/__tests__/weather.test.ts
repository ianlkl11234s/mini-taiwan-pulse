import { expect, it } from "vitest";
import { plainHeadline, sortItems, type PlainItem } from "../livelihoodItems";
import { parseForecast, parseObservation, weatherItem } from "../weather";

const now = Date.parse("2026-12-22T12:30:00+08:00");
const forecast = (first: string, second: string) => {
  const time = (values: string[]) => values.map((v, i) => ({
    startTime: ["2026-12-22T12:00:00+08:00", "2026-12-22T18:00:00+08:00"][i], endTime: ["2026-12-22T18:00:00+08:00", "2026-12-23T06:00:00+08:00"][i],
    parameter: { parameterName: v },
  }));
  return parseForecast(JSON.stringify({ cwaopendata: { dataset: { location: [{ locationName: "宜蘭縣", weatherElement: [
    { elementName: "Wx", time: time(["陰短暫雨", "多雲"]) }, { elementName: "PoP", time: time([first, second]) }] }] } } }));
};
const seen = (temp: string, minutes = 10, altitude = "7") => parseObservation(JSON.stringify({ cwaopendata: { dataset: { Station: [{
  ObsTime: { DateTime: new Date(now - minutes * 60000).toISOString() }, GeoInfo: { CountyName: "宜蘭縣", StationAltitude: altitude },
  WeatherElement: { AirTemperature: temp, RelativeHumidity: "82" } }] } } }));
const yilan = (i: PlainItem) => i.table!.rows.find((r) => r[0] === "宜蘭")!;

it("缺測值不當成零下 99 度；高山與過期測站不列入", () => {
  expect(yilan(weatherItem(forecast("10", "10"), seen("19.6"), now)).slice(1, 3)).toEqual(["20°", "82%"]);
  expect(yilan(weatherItem(forecast("10", "10"), seen("-99"), now))[1]).toBe("—");
  expect(yilan(weatherItem(forecast("10", "10"), seen("3", 10, "3850"), now))[1]).toBe("—");
  expect(yilan(weatherItem(forecast("10", "10"), seen("19", 180), now))[1]).toBe("—");
});
it("降雨機率五成以上才說可能下雨，並分清楚是現在還是之後", () => {
  expect(weatherItem(forecast("60", "10"), seen("20"), now).title).toBe("現在約 20 度，今天 18 點前，宜蘭可能下雨");
  expect(weatherItem(forecast("10", "60"), seen("20"), now).title).toContain("今天 18 點後，宜蘭可能下雨");
  expect(weatherItem(forecast("10", "20"), seen("20"), now).title).toContain("明天 6 點前多半不會下雨");
});
it("只有一邊讀得到時照實寫，兩邊都沒有才無法判斷", () => {
  expect(weatherItem(null, seen("20"), now).title).toContain("降雨預報讀不到");
  expect(weatherItem(forecast("10", "10"), null, now).title).toContain("氣溫讀不到");
  expect(weatherItem(null, null, now).state).toBe("unknown");
  expect(() => parseForecast("{}")).toThrow();
});
it("天氣固定排最前，但不影響「有沒有異常」的結論", () => {
  const alert: PlainItem = { id: "alert", name: "警報", state: "affected", tag: "有影響", title: "強風", brief: "強風警報", rows: [] };
  const weather = weatherItem(null, null, now);
  expect(sortItems([alert, weather]).map((i) => i.id)).toEqual(["weather", "alert"]);
  expect(plainHeadline([weather, alert])).toEqual({ title: "強風警報", note: "" });
});
