import { expect, it } from "vitest";
import {
  basinIndex,
  groupWater,
  riverChanges,
  storageChange,
  weekHistoryDates,
  currentNotices,
  type BasinGeo,
  type River,
} from "../waterEvidence";
import type { ReservoirStatus, ReservoirDayRow } from "../../../../data/reservoirStatusLoader";
import type { RainGaugeLatestRow } from "../../../../data/rainGaugeLoader";
import type { FloodSensorRow } from "../../../../data/floodSensorLoader";
import type { RoadEvent } from "../../../../data/roadEventsLoader";

const now = Date.parse("2026-12-20T09:00:00Z"),
  hour = 3600000;
const iso = (h: number) => new Date(now - h * hour).toISOString();
const box = (x: number, y: number, d: number) => [
  [x, y],
  [x + d, y],
  [x + d, y + d],
  [x, y + d],
  [x, y],
];
const fc: BasinGeo = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { basin_no: "a", basin_name: "A" },
      geometry: {
        type: "MultiPolygon",
        coordinates: [[box(120, 23, 1), box(120.2, 23.2, 0.1)], [box(122, 24, 0.1)]],
      },
    },
    {
      type: "Feature",
      properties: { basin_no: "b", basin_name: "B" },
      geometry: { type: "Polygon", coordinates: [box(121, 23, 1)] },
    },
  ],
};
const find = basinIndex(fc);
const p = { lng: 120.999, lat: 23.5 };
it("流域界處理多面、洞、界外與無效座標", () => {
  expect(find(p)?.id).toBe("a");
  expect(find({ lng: 122.05, lat: 24.05 })?.id).toBe("a");
  expect(find({ lng: 120.25, lat: 23.25 })).toBeNull();
  expect(find({ lng: 120, lat: 22 })).toBeNull();
  expect(find({ lng: NaN, lat: 23 })).toBeNull();
});
const river = {
  ...p,
  station_id: "r",
  station_name: "站",
  observed_at: iso(0),
  check_result: null,
  water_level_m: 2,
} as River;
const past = { ...river, bucket_at: iso(3), observed_at: iso(3), water_level_m: 1.56 };
const dam = { ...p, reservoir_id: "d", snapshot_at: iso(1), storage_ratio_pct: 60 } as ReservoirStatus;
const week = { ...dam, snapshot_at: iso(169), storage_ratio_pct: 67 } as ReservoirDayRow;
it("同站三小時升幅與檢核、過時、跨站不混用", () => {
  const values = riverChanges(
    [river, { ...river, check_result: 0 }, { ...river, observed_at: iso(2) }],
    [past],
    now,
  );
  expect(values.map((r) => r.delta)).toEqual([44]);
  expect(
    riverChanges(
      [river],
      [
        { ...past, station_id: "x" },
        { ...past, observed_at: iso(2) },
      ],
      now,
    )[0]?.delta,
  ).toBeNull();
});
it("同庫同時可呈現超過 100% 或真零，不借用錯日及其他水庫", () => {
  const rows = storageChange(
    [
      dam,
      { ...dam, reservoir_id: "z", storage_ratio_pct: 0 },
      { ...dam, storage_ratio_pct: null },
      { ...dam, reservoir_id: "y", storage_ratio_pct: 101 },
    ],
    [week, { ...week, reservoir_id: "z", snapshot_at: iso(160) }],
    now,
  );
  expect(rows.map((d) => [d.ratio, d.delta])).toEqual([
    [0, null],
    [60, -7],
    [101, null],
  ]);
});
it("五來源同區才同列，隔岸不同流域與過期通報不配對", () => {
  const gauge = { ...p, observed_at: iso(0), precipitation_1hr: 5 } as RainGaugeLatestRow;
  const water = { ...p, value: 0.03, si_unit: "m", observed_at: iso(0) } as FloodSensorRow;
  const road = {
    event_id: "1",
    source: "live_city",
    start_ts: now / 1000 - 300,
    last_updated_ts: now / 1000 - 100,
    end_ts: now / 1000 + 60,
    title: "道路封閉",
    geometry: { type: "Point", coordinates: [p.lng, p.lat] },
  } as RoadEvent;
  const check = (lng: number, active: RoadEvent) =>
    groupWater(
      find,
      [{ ...gauge, lng }],
      [water],
      [active],
      riverChanges([river], [past], now),
      storageChange([dam], [week], now),
      now,
    );
  const a = check(p.lng, road).list[0]!;
  expect(a.count).toBe(5);
  expect(a.pair?.road?.event.event_id).toBe("1");
  expect(a.waterTop?.cm).toBe(3);
  expect(check(121.001, road).list[0]?.pair).toBeUndefined();
  expect(check(p.lng, { ...road, end_ts: now / 1000 }).list[0]?.closures).toHaveLength(0);
});

it("weekHistoryDates 抓取已接受快照所需的七日前臺灣日（含昨日快照與跨午夜容差）", () => {
  // now = 12-20 17:00 臺灣；12-19 18:00 臺灣的快照 -168h = 12-12 18:00，需要 12-12 而非 12-13
  const y = "2026-12-19T10:00:00Z";
  const rows = [{ reservoir_id: "1", snapshot_at: y, storage_ratio_pct: 50 }] as ReservoirStatus[];
  expect(weekHistoryDates(rows, now)).toEqual(["2026-12-12"]);
  // 臺灣 12-20 00:30 的快照 -168h 為 12-13 00:30，容差 -1h 跨到 12-12
  const edge = "2026-12-19T16:30:00Z";
  const r2 = [{ reservoir_id: "2", snapshot_at: edge, storage_ratio_pct: 40 }] as ReservoirStatus[];
  expect(weekHistoryDates(r2, now)).toEqual(["2026-12-12", "2026-12-13"]);
  const bad = [
    { reservoir_id: "3", snapshot_at: iso(30), storage_ratio_pct: 40 },
    { reservoir_id: "4", snapshot_at: iso(1), storage_ratio_pct: null },
  ] as ReservoirStatus[];
  expect(weekHistoryDates(bad, now)).toEqual([]);
});

it("currentNotices 保留久未變動的公告，只排除無效或未來時間", () => {
  const old = {
    region_name: "北",
    alert_label: "水情提醒",
    published_date: "2026-05-01",
    fetched_at: "2026-05-15T00:00:00Z",
  };
  const bad = { ...old, region_name: "壞", fetched_at: "nope" };
  const future = { ...old, region_name: "未來", fetched_at: iso(-1) };
  const r = currentNotices([old, bad, future], now);
  expect(r.shown.map((x) => x.region_name)).toEqual(["北"]);
  expect(r.aged).toBe(true);
  expect(currentNotices([{ ...old, fetched_at: iso(1) }], now).aged).toBe(false);
  expect(currentNotices([], now)).toEqual({ shown: [], newest: null, aged: false });
});
