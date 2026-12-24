import { describe, expect, it } from "vitest";
import {
  PELYR_GAP_SEC, PELYR_HOLD_SEC, buildPelyrSegments, countReportedShips, createPelyrDay, mergePelyrTrails, pelyrVesselInfo,
} from "../pelyrVesselTrails";
import { filterGpsAnomalies } from "../shipTrails";
import type { TrailPoint } from "../../types";

// 全部為合成資料；799999xxx 不是任何國家的識別碼
const T0 = 1_766_500_000;
const round = (t: number, rows: [number, number, number, number, number | null, number | null][]) =>
  [t, rows.map((r) => r[0]), rows.map((r) => r[1]), rows.map((r) => r[2]), rows.map((r) => r[3]), rows.map((r) => r[4]), rows.map((r) => r[5])];

describe("日本周邊船舶航跡", () => {
  it("每輪陣列轉成每船航跡；重複與倒退的船位不收；缺值 null、停船 0", () => {
    const day = createPelyrDay("2026-12-24");
    const prev = mergePelyrTrails(day, {
      meta: { latest_collected_at: "2026-12-24T05:10:00Z", truncated: false },
      rounds: [
        round(T0, [[799999001, 3510000, 13970000, 60, 0, null], [799999002, 3400000, 13500000, 30, null, 90]]),
        round(T0 + 600, [[799999001, 3511000, 13970000, 60, 123, 5], [799999002, 3400000, 13500000, 630, null, 90]]),
      ],
      vessels: [[799999001, "SYNTH", 70, null, null, null, null, "1"]],
    });
    expect(day.cursor).toBe("2026-12-24T05:10:00Z");
    expect(day.latestTs).toBe(T0 + 540);
    const a = day.ships.find((s) => s.mmsi === "799999001")!;
    expect(a.vessel_type).toBe(70);
    expect(a.path).toEqual([[35.1, 139.7, 0, T0 - 60], [35.11, 139.7, 0, T0 + 540]]);
    expect(day.ships.find((s) => s.mmsi === "799999002")!.path).toHaveLength(1);
    expect(prev.get("799999001")).toBe(T0 - 60);
    expect(prev.has("799999002")).toBe(false);
    expect(pelyrVesselInfo(day, "799999001", T0 + 100)).toMatchObject({ ship_name: "SYNTH", speed_knots: 0, course_deg: null });
    expect(pelyrVesselInfo(day, "799999001", T0 + 700)).toMatchObject({ speed_knots: 12.3, course_deg: 5 });
    expect(pelyrVesselInfo(day, "799999001", T0 - 999)).toBeNull();
    expect(pelyrVesselInfo(day, "799999009", T0)).toBeNull();
  });

  it("增量接在尾巴：沒變的船沿用同一份物件，回傳有變的船原本的最後時間", () => {
    const day = createPelyrDay("2026-12-24");
    mergePelyrTrails(day, { rounds: [round(T0, [[799999001, 3510000, 13970000, 0, 50, 0], [799999002, 3400000, 13500000, 0, 0, 0]])] });
    const [a, b] = day.ships;
    const before = day.ships;
    const prev = mergePelyrTrails(day, { rounds: [round(T0 + 600, [[799999001, 3511000, 13970000, 0, 50, 0]])] });
    expect([...prev]).toEqual([["799999001", T0]]);
    expect(day.ships).not.toBe(before);
    expect(day.ships[0]).not.toBe(a);
    expect(day.ships[1]).toBe(b);
    const same = day.ships;
    mergePelyrTrails(day, { rounds: [], vessels: [] });
    expect(day.ships).toBe(same);
  });

  it("訊號中斷超過門檻就拆段；停留不超過 60 分鐘，也不會和下一段重疊", () => {
    const p = (dt: number, lat: number): TrailPoint => [lat, 139.7, 0, T0 + dt];
    expect(buildPelyrSegments("799999001", 70, [p(0, 35), p(PELYR_GAP_SEC, 35.05)])).toHaveLength(1);
    const segs = buildPelyrSegments("799999001", 70, [p(0, 35), p(PELYR_GAP_SEC + 1, 35.05), p(PELYR_GAP_SEC + 20_000, 35.1)]);
    expect(segs.map((s) => s.path.length)).toEqual([1, 1, 1]);
    expect(segs[0]!.holdUntil).toBeLessThan(segs[1]!.path[0]![3]);
    expect(segs[1]!.holdUntil).toBe(T0 + PELYR_GAP_SEC + 1 + PELYR_HOLD_SEC);
  });

  it("圖例船數只算 60 分鐘內有回報的", () => {
    const day = createPelyrDay("2026-12-24");
    mergePelyrTrails(day, { rounds: [round(T0, [[799999001, 3510000, 13970000, 0, 0, 0], [799999002, 3400000, 13500000, 3000, 0, 0]])] });
    expect(countReportedShips(day, T0 + 600)).toBe(2);
    expect(countReportedShips(day, T0 + 601)).toBe(1);
  });

  it("空回應或壞格式不出錯", () => {
    const day = createPelyrDay("2026-12-24");
    for (const raw of [null, {}, { rounds: "x", vessels: 1 }, { rounds: [[T0, null]] }]) mergePelyrTrails(day, raw);
    expect(day.ships).toEqual([]);
  });
});

describe("GPS 異常過濾的緯度換算", () => {
  // 北緯 45 度往正東，600 秒走 kn 節
  const east = (lat: number, kn: number): TrailPoint[] => {
    const deg = (kn * 1.852) / 6 / (111.32 * Math.cos((lat * Math.PI) / 180));
    return [0, 1, 2].map((i): TrailPoint => [lat, 140 + deg * i, 0, T0 + i * 600]);
  };
  it("固定 25°N 換算會誤刪北緯 45 度 35 節的正常船；依緯度換算不會", () => {
    expect(filterGpsAnomalies(east(45, 35)).length).toBeLessThan(3);
    expect(filterGpsAnomalies(east(45, 35), { lngScaleByLatitude: true })).toHaveLength(3);
  });
  it("日本圖層保留 45 節水翼船，仍濾掉座標亂跳", () => {
    expect(buildPelyrSegments("799999001", 40, east(38, 45))[0]!.path).toHaveLength(3);
    const jump = east(35, 10);
    jump.splice(1, 0, [36, 141, 0, T0 + 300]);
    expect(buildPelyrSegments("799999001", 70, jump)[0]!.path).toHaveLength(3);
  });
  it("台灣船舶不帶選項：門檻與換算維持原公式", () => {
    const old = (path: TrailPoint[]) => path.reduce<TrailPoint[]>((out, cur) => {
      const prev = out[out.length - 1];
      if (prev && cur[3] > prev[3]) {
        const km = Math.hypot((cur[0] - prev[0]) * 111, (cur[1] - prev[1]) * 101);
        if (km / ((cur[3] - prev[3]) / 3600) / 1.852 > 40) return out;
      }
      return [...out, cur];
    }, []);
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let n = 0; n < 200; n++) {
      let [la, ln, t] = [22 + rnd() * 4, 119 + rnd() * 4, T0];
      const path = Array.from({ length: 30 }, (): TrailPoint => {
        const j = rnd() < 0.1 ? 0.6 : 0.09;
        la += (rnd() - 0.5) * j; ln += (rnd() - 0.5) * j; t += Math.floor(rnd() * 900);
        return [la, ln, 0, t];
      });
      expect(filterGpsAnomalies(path)).toEqual(old(path));
    }
  });
});
