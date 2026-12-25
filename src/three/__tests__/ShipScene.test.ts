import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { ShipScene, type ShipSceneOptions } from "../ShipScene";
import { setMercatorEngine } from "../../utils/coordinates";
import type { Ship } from "../../types";

// 位置只比經緯度，投影用線性假件即可
setMercatorEngine({ fromLngLat: ([lng, lat]: [number, number]) => ({ x: lng / 360, y: lat / 180, z: 0 }) } as never);

const T0 = 1_766_500_000;
/** 沒有 WebGL：直接塞 update() 需要的 mesh／geometry，只驗位置計算 */
function scene(opts?: ShipSceneOptions) {
  const s = new ShipScene(opts);
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(200_000 * 3), colors = new Float32Array(200_000 * 3);
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  Object.assign(s as unknown as Record<string, unknown>, {
    instancedMesh: new THREE.InstancedMesh(new THREE.CircleGeometry(1, 3), new THREE.MeshBasicMaterial(), 100),
    trailGeo: geo, trailPositions: positions, trailColors: colors,
  });
  const at = () => [...(s as unknown as { shipPositions: Map<number, { lat: number; timestamp: number }> }).shipPositions.values()];
  return { s, at, trailVertices: () => geo.drawRange.count };
}
const ship = (extra: Partial<Ship> = {}): Ship =>
  ({ mmsi: "799999001", vessel_type: 70, path: [[35, 139, 0, T0], [35.1, 139, 0, T0 + 600]], ...extra });

describe("ShipScene 時間行為", () => {
  it("台灣船舶（沒有 holdUntil）：兩點之間插值，過了最後一點就消失", () => {
    const { s, at, trailVertices } = scene();
    const ships = [ship()];
    s.update(ships, T0 + 300);
    expect(at()[0]!.lat).toBeCloseTo(35.05, 6);
    expect(trailVertices()).toBe(60); // 300 秒 ÷ 10 秒取樣 × 2 頂點
    s.update(ships, T0 + 601);
    expect(at()).toHaveLength(0);
  });

  it("holdUntil：停在最後船位不外推，到期消失", () => {
    const { s, at } = scene();
    const ships = [ship({ holdUntil: T0 + 4200 })];
    s.update(ships, T0 + 4200);
    expect(at()[0]!.lat).toBe(35.1);
    s.update(ships, T0 + 4201);
    expect(at()).toHaveLength(0);
  });

  it("接續：新船位到達時從原位置沿航跡走過去，不跳也不倒退", () => {
    const { s, at } = scene({ trailStepSec: 45 });
    const now = T0 + 900;
    s.update([ship({ holdUntil: T0 + 4200 })], now);
    expect(at()[0]!.lat).toBe(35.1);
    const next = [ship({ path: [...ship().path, [35.2, 139, 0, T0 + 840]], holdUntil: T0 + 4440 })];
    const from = new Map([["799999001", T0 + 600]]);
    const lats = [0, 0.25, 0.5, 0.75, 1].map((progress) => {
      s.setCatchUp({ from, progress });
      s.update(next, now);
      return at()[0]!.lat;
    });
    expect(lats[0]).toBeCloseTo(35.1, 6);
    expect(lats[4]).toBeCloseTo(35.2, 6);
    expect([...lats].sort((a, b) => a - b)).toEqual(lats);
    expect(new Set(lats).size).toBeGreaterThan(3);
  });
});

describe("ShipScene.clearData", () => {
  it("清掉船位與拖尾；之後 pickShip 不再命中，同一份資料再 update 會重建", () => {
    const { s, at, trailVertices } = scene();
    const ships = [ship({ holdUntil: T0 + 4200 })];
    s.update(ships, T0 + 300);
    expect(at()).toHaveLength(1);
    expect(trailVertices()).toBeGreaterThan(0);
    s.clearData();
    expect(at()).toHaveLength(0);
    expect(trailVertices()).toBe(0);
    expect(s.getVisibleCount()).toBe(0);
    (s as unknown as { lastMatrix: THREE.Matrix4 }).lastMatrix = new THREE.Matrix4();
    expect(s.pickShip(0, 0, 100, 100)).toBeNull();
    s.update(ships, T0 + 300); // lastShipsRef 已清，不會被快取跳過
    expect(at()).toHaveLength(1);
  });
});
