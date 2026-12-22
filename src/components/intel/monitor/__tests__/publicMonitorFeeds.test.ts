import { thresholdSummary } from "../publicMonitorFeeds";
import { it, expect } from "vitest";
import { airportRows, flightSummary, waterCases, stationThresholds } from "../publicMonitorFeeds";
import type { Basin } from "../waterEvidence";
const now = Date.parse("2026-12-20T23:00:00+08:00");
it("桃機按日期跨午夜算預計差，不把共掛當實際航機，剔除已到與時間未定", () => {
  const header = "方向,航空公司代碼,班次,表訂日期,表訂時間,預計日期,預計時間,備註,航班動態中文";
  const arrival = 'A,AA,1,2026-12-20,23:50:00,2026-12-21,00:15:00,"預計時間變更,更新",';
  const rows = airportRows(
    [
      header,
      arrival,
      arrival,
      arrival.replace(",1,", ",2,").replace("預計時間變更", "已到"),
      arrival.replace(",1,", ",3,").replace("預計時間變更", "時間未定"),
    ].join("\n"),
  );
  expect(flightSummary({ at: now, rows }, now).value).toBe("1 筆");
  // 台灣 VM 每 5 分鐘抓一次：漏幾輪仍可用，超過 20 分鐘才算過期
  expect(flightSummary({ at: now - 19 * 60000, rows }, now).value).toBe("1 筆");
  expect(flightSummary({ at: now - 21 * 60000, rows }, now).value).toBe("—");
  expect(() => airportRows("invalid")).toThrow();
});
it("台水案件去重，未開始、時間缺漏、已過預計結束均不計", () => {
  const c = {
    案件編號: "abc",
    案件日期時間: "2026-12-20 22:00:00",
    恢復日期時間: "2026-12-21 00:00:00",
    影響戶數: "0",
  };
  const list = waterCases(
    [
      c,
      c,
      { ...c, 案件編號: "def", 恢復日期時間: "" },
      { ...c, 案件編號: "x", 案件日期時間: "2026-12-20 23:50:00" },
    ],
    now,
  );
  expect(list).toHaveLength(1);
  expect(list[0]?.count).toBe("0 戶");
  expect(waterCases([c], now + 3600000)).toHaveLength(0);
});
it("警戒值限定流域和唯一站名，略過空欄、不推算等級", () => {
  const b = { name: "淡水河", rivers: [{ station_name: "甲站(即時)", water_level_m: 3 }] } as Basin;
  const row = {
    流域名稱: "淡水河",
    水位站名: "甲站",
    一級警戒水位: "5",
    二級警戒水位: "4",
    三級警戒水位: "",
  };
  expect(stationThresholds(b, [row])[0]?.delta).toBe(-100);
  expect(stationThresholds(b, [row, row])).toEqual([]);
  expect(stationThresholds(b, [{ ...row, 流域名稱: "其他" }])).toEqual([]);
});

it("警戒值來源沒讀到不寫成 0 站，讀到但配不上才是 0 站", () => {
  expect(thresholdSummary("error", 0)).toEqual({ count: "—", empty: "警戒值未取得，無法比對。" });
  expect(thresholdSummary("unknown", 0).count).toBe("—");
  expect(thresholdSummary("ready", 0).count).toBe("0 站配對");
});
