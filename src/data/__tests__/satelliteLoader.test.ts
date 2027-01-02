import { afterEach, describe, expect, it, vi } from "vitest";
import { SATELLITE_CORRECTIONS } from "../satelliteCatalogCorrections";
import { latestTleEpochMs, loadSatellitesResult, lostTrackingIds } from "../satelliteLoader";
import { parseTleEpoch } from "../satelliteSGP4";
import type { SatelliteRecord } from "../satelliteTypes";

const L1 = (epoch: string) => `1 25544U 98067A   ${epoch}  .00016717  00000-0  10270-3 0  9054`;
const rec = (epoch: string) => ({ noradId: 1, name: "X", category: "tw", tleLine1: L1(epoch), tleLine2: "" }) as unknown as SatelliteRecord;

describe("latestTleEpochMs", () => {
  it("取最新的 TLE epoch，不是瀏覽器現在時間", () => {
    const t = latestTleEpochMs([rec("24001.50000000"), rec("24010.25000000"), rec("24005.00000000")]);
    expect(t).toBe(parseTleEpoch(L1("24010.25000000")));
    expect(t).toBeLessThan(Date.now());
  });
  it("沒有有效 epoch 回 null", () => {
    expect(latestTleEpochMs([])).toBeNull();
  });
});

describe("lostTrackingIds（已墜毀＝收集器不再更新位置）", () => {
  const row = (norad_id: number, collected_at: string) => ({ norad_id, collected_at });
  it("比同一批最新時間舊 3 天以上才算", () => {
    expect([...lostTrackingIds([
      row(1, "2027-01-02T06:00:00Z"), row(2, "2026-12-31T06:00:00Z"), row(37849, "2026-12-12T06:00:00Z"),
    ])]).toEqual([37849]);
  });
  it("收集器整個停擺時大家一樣舊，不當成全部墜毀", () => {
    expect(lostTrackingIds([row(1, "2026-11-01T00:00:00Z"), row(2, "2026-11-01T00:00:00Z")]).size).toBe(0);
    expect(lostTrackingIds([]).size).toBe(0);
  });
});

describe("loadSatellitesResult：移出國別不符與已墜毀的衛星", () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  const doy = (daysAgo: number) => {
    const d = new Date(Date.now() - daysAgo * 86400_000);
    const day = (d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400_000 + 1;
    return `${String(d.getUTCFullYear()).slice(2)}${day.toFixed(8).padStart(12, "0")}`;
  };
  const sat = (norad_id: number, name: string, country_operator: string | null, daysAgo = 0.5) =>
    ({ norad_id, name, category: "earth_obs", country_operator, tle_line1: L1(doy(daysAgo)), tle_line2: "2" });
  const SATS = [
    sat(58017, "FORMOSAT-7R/TRITON", null), sat(39427, "TRITON 1", "United Kingdom"), sat(43678, "DIWATA 2B", "Japan"),
    sat(39084, "LANDSAT 8", "USA"), sat(37849, "NPP", "USA", 19), sat(38354, "YAOGAN 15", "China", 25),
  ];
  const now = new Date().toISOString();
  const old = new Date(Date.now() - 20 * 86400_000).toISOString();
  const stub = (current: () => { ok: boolean; status: number; json: () => Promise<unknown> }) => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } });
    vi.stubGlobal("fetch", vi.fn(async (url: string) => url.includes("/satellite_current?")
      ? current()
      : { ok: true, status: 200, json: async () => SATS }));
    return store;
  };

  it("更正表與已墜毀的不顯示；在軌但 TLE 較舊的保留", async () => {
    const store = stub(() => ({ ok: true, status: 200, json: async () => SATS.map((s) => ({ norad_id: s.norad_id, collected_at: s.norad_id === 37849 ? old : now })) }));
    const r = await loadSatellitesResult();
    expect(r.ok && r.records.map((x) => `${x.noradId}:${x.category}`)).toEqual(["58017:taiwan", "39084:usa", "38354:china_yaogan"]);
    expect(store.size).toBe(1);
  });
  it("讀不到追蹤狀態：清單照常顯示、更正表仍有效，且不寫快取", async () => {
    const store = stub(() => ({ ok: false, status: 500, json: async () => null }));
    const r = await loadSatellitesResult();
    expect(r.ok && r.records.map((x) => x.noradId)).toEqual([58017, 39084, 37849, 38354]);
    expect(store.size).toBe(0);
  });
  it("更正表每筆都有目錄名稱、登記國與理由", () => {
    for (const [id, c] of Object.entries(SATELLITE_CORRECTIONS)) for (const v of [c.catalogName, c.owner, c.reason]) expect(v, id).toBeTruthy();
  });
});
