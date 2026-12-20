import { episodes, reference, visibleSignals, type Signal } from "./observation";

export const days = ["2026-12-19", "2026-12-18"];
export const times = ["13:00", "13:10", "13:20", "13:30", "13:40", "13:50", "14:00", "14:10"];
export function replay(day: string, step: number) {
  const base = Date.parse(day + "T13:00:00+08:00");
  const at = (i: number) => base + i * 600000;
  const wet = day === days[0];
  const values = (wet ? [4, 9, 22, 37, 48, 54, 18, 6] : [4, 6, 7, 5, 8, 4, 6, 7]).slice(0, step + 1);
  const sample = {
    time: at(step),
    place: "新店溪上游",
    holiday: false,
    value: values[step]!,
    valid: true,
    received: at(step),
  };
  const ref = reference(
    sample,
    [3, 6, 4, 7, 5, 6, 8, 9].map((value, i) => ({
      ...sample,
      time: at(step) - (i + 1) * 604800000,
      received: at(step) - (i + 1) * 604800000,
      value,
    })),
  )!;
  // Synthetic slots share one distribution. Require two readings above P90 + 10 mm.
  const threshold = ref.high + 10;
  const state = episodes(values, threshold, 2)[step]!;
  const rows: Signal[] = [
    {
      id: "R01",
      source: "雨量站",
      title: "時雨量偏高",
      place: "烏來",
      start: at(3),
      end: at(6),
      received: at(3),
      area: "新店溪",
      kind: "水情",
      revision: 1,
      value: values[step],
      unit: "mm/h",
      point: [121.55, 24.865],
    },
    {
      id: "H03",
      source: "水位站",
      title: "河川水位上升",
      place: "屈尺",
      start: at(4),
      end: at(7),
      received: at(4),
      area: "新店溪",
      kind: "水情",
      revision: 1,
      value: step === 7 ? 1.2 : 3.8,
      unit: "m",
      point: [121.54, 24.92],
    },
    {
      id: "T09",
      source: "道路通報",
      title: "山區道路封閉",
      place: "新烏路",
      start: at(4),
      end: at(7),
      received: at(5),
      area: "新店溪",
      kind: "水情",
      revision: 1,
      point: [121.544, 24.9],
    },
    {
      id: "W02",
      source: "氣象警報",
      title: "沿海強風警報",
      place: "淡水",
      start: at(1),
      end: at(4),
      received: at(1),
      area: "北海岸",
      kind: "風力",
      revision: 1,
      point: [121.44, 25.17],
    },
  ];
  return { rows: visibleSignals(wet ? rows : [], at(step)), values, ref, state, threshold, now: at(step) };
}

// The fixture explicitly covers these three streams. Absence outside it is never scored.
export function basinScore(rows: Signal[], now: number) {
  const active = new Set(
    rows
      .filter(
        (r) =>
          r.area === "新店溪" &&
          r.kind === "水情" &&
          r.received <= now &&
          r.start !== null &&
          r.start <= now &&
          r.end !== null &&
          now < r.end,
      )
      .map((r) => r.source),
  );
  const parts = [
    ["雨量站", 40],
    ["水位站", 30],
    ["道路通報", 30],
  ] as const;
  const factors = parts.map(([label, weight]) => ({ label, points: active.has(label) ? weight : 0 }));
  return { factors, total: factors.reduce((n, f) => n + f.points, 0) };
}
