import { beforeEach, describe, expect, it, vi } from "vitest";
import { OWNER_LIVE_SNAPSHOT_TTL_MS, clearOwnerLiveSnapshots, projectOwnerLiveFeatures, readOwnerLiveRows, type OwnerLiveRpc } from "../ownerLiveRows";
import { MAX_QUERY_RESULT_BYTES, validQueryResultData } from "../QueryResponder";
import { EXPLORATION_OPERATIONS } from "../MainMapConnection";
import { runOwnerGateResets } from "../../lib/ownerGateRevoke";

const fire = (i: number, overrides: Record<string, unknown> = {}) => ({
  type: "Feature",
  geometry: overrides.geometry === undefined ? { type: "Point", coordinates: [121.5 + i * 1e-4, 25.0123456] } : overrides.geometry,
  properties: {
    incident_key: `taipei:${i}`, source: "taipei", county: "臺北市", category: "ems", category_raw: "救護", status: "dispatched", status_raw: "出動",
    status_history: [["2026-12-01T03:00:00+08:00", "受理"]], received_at: "2026-12-01T03:00:00+08:00", location_text: "某某路 1 號",
    geom_precision: "fuzzy", road_key: null, town_code: "63000010", units: ["救護 91"], hospital: "某醫院", dest_lon: 121.1, dest_lat: 25.1,
    first_seen_at: "2026-12-01T03:00:30+08:00", last_seen_at: "2026-12-01T03:30:00+08:00", updated_at: "2026-12-01T03:05:00+08:00",
    ...overrides,
  },
});
const fc = (features: unknown[], truncated = false) => ({ type: "FeatureCollection", meta: { truncated, generated_at: "2026-12-01T04:00:00+08:00" }, features });
const okRpc = (data: unknown) => vi.fn<OwnerLiveRpc>().mockResolvedValue({ data, error: null, status: 200 });
const owner = () => new Set<string>();
const args = (o: Record<string, unknown> = {}) => ({ layer: "fire119Live", sinceMinutes: 360, fields: ["incident_key", "category", "geom_precision", "lon", "lat"], offset: 0, ...o });

describe("read_owner_live (ADR-0028 B 軌)", () => {
  beforeEach(() => clearOwnerLiveSnapshots());

  it("is an exploration operation the tab answers", () => {
    expect(EXPLORATION_OPERATIONS.has("read_owner_live")).toBe(true);
  });

  it("projects only allowlisted fields; no location text, units, hospital or destination leaves the tab", () => {
    const { records } = projectOwnerLiveFeatures("fire119Live", fc([fire(1)]));
    expect(Object.keys(records[0]!).sort()).toEqual(["category", "county", "geom_precision", "incident_key", "last_seen_at", "lat", "lon", "received_at", "road_key", "status", "town_code", "updated_at"]);
    expect(JSON.stringify(records)).not.toMatch(/某某路|救護 91|某醫院|121\.1,/);
    expect(records[0]).toMatchObject({ lon: 121.5001, lat: 25.012346 });
  });

  it("keeps rows without a location (district / none) with null coordinates, never 0", () => {
    const { records } = projectOwnerLiveFeatures("fire119Live", fc([
      fire(1, { geometry: null, geom_precision: "district" }),
      fire(2, { geometry: null, geom_precision: "none" }),
      fire(3, { geometry: { type: "Point", coordinates: [0, 0] }, geom_precision: "exact" }),
    ]));
    expect(records.map(r => [r.geom_precision, r.lon, r.lat])).toEqual([["district", null, null], ["none", null, null], ["none", null, null]]);
  });

  it("refuses a non-owner tab before calling the RPC, and maps backend 42501 to OWNER_ONLY", async () => {
    const rpc = okRpc(fc([fire(1)]));
    await expect(readOwnerLiveRows(args(), { locked: () => new Set(["fire119Live"]), rpc })).rejects.toThrow("OWNER_ONLY");
    expect(rpc).not.toHaveBeenCalled();
    const denied = vi.fn<OwnerLiveRpc>().mockResolvedValue({ data: null, error: { code: "42501", message: "permission denied" }, status: 403 });
    await expect(readOwnerLiveRows(args(), { locked: owner, rpc: denied })).rejects.toThrow("OWNER_ONLY");
    const missing = vi.fn<OwnerLiveRpc>().mockResolvedValue({ data: null, error: { code: "PGRST202", message: "Could not find the function" }, status: 404 });
    await expect(readOwnerLiveRows(args(), { locked: owner, rpc: missing })).rejects.toThrow("OWNER_LIVE_RPC_MISSING");
    const broken = vi.fn<OwnerLiveRpc>().mockResolvedValue({ data: null, error: { code: "57014", message: "timeout" }, status: 500 });
    await expect(readOwnerLiveRows(args(), { locked: owner, rpc: broken })).rejects.toThrow("OWNER_LIVE_UPSTREAM");
  });

  it("drops the read when the owner signs out while the RPC is in flight", async () => {
    let locked = new Set<string>();
    const rpc = vi.fn<OwnerLiveRpc>().mockImplementation(async () => { locked = new Set(["fire119Live"]); return { data: fc([fire(1)]), error: null }; });
    await expect(readOwnerLiveRows(args(), { locked: () => locked, rpc })).rejects.toThrow("OWNER_ONLY");
  });

  it("does not repopulate the cache when snapshots are cleared while the RPC is in flight, even if locked() is stale", async () => {
    // 元件卸載後 locked() 讀到的是舊 props（仍是站主），只靠鎖定檢查擋不住
    const rpc = vi.fn<OwnerLiveRpc>().mockImplementation(async () => { runOwnerGateResets(new Set(["fire119Live"])); return { data: fc([fire(1)]), error: null }; });
    await expect(readOwnerLiveRows(args(), { locked: owner, rpc })).rejects.toThrow("OWNER_ONLY");
    const healthy = await readOwnerLiveRows(args(), { locked: owner, rpc: okRpc(fc([fire(1)])) });
    expect(healthy.total).toBe(1);
  });

  it("rejects fields, windows and layers outside the allowlist", async () => {
    const rpc = okRpc(fc([]));
    for (const bad of [args({ fields: ["location_text"] }), args({ fields: ["units"] }), args({ sinceMinutes: 30 }), args({ sinceMinutes: 361 }), args({ layer: "roadEvents" }), args({ offset: 10 }), args({ snapshotId: "x" })]) {
      await expect(readOwnerLiveRows(bad, { locked: owner, rpc })).rejects.toThrow("OWNER_LIVE_INPUT");
    }
    expect(rpc).not.toHaveBeenCalled();
  });

  it("calls the RPC once per read and pages the snapshot within the relay bounds", async () => {
    const rpc = okRpc(fc(Array.from({ length: 2600 }, (_, i) => fire(i)), true));
    const fields = ["incident_key", "county", "category", "status", "received_at", "updated_at", "last_seen_at", "geom_precision", "town_code", "road_key", "lon", "lat"];
    const first = await readOwnerLiveRows(args({ fields }), { locked: owner, rpc });
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc.mock.calls[0]!.slice(0, 2)).toEqual(["get_fire119_live", 360]);
    const pages = [first];
    while (pages[pages.length - 1]!.nextOffset !== null) {
      const prev = pages[pages.length - 1]!;
      pages.push(await readOwnerLiveRows(args({ fields, offset: prev.nextOffset, snapshotId: prev.snapshotId }), { locked: owner, rpc }));
    }
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(pages.length).toBeGreaterThan(1);
    const rows = pages.flatMap(page => (page.blocks as unknown[][][]).flat());
    expect(rows).toHaveLength(2600);
    expect(rows[2599]![0]).toBe("taipei:2599");
    for (const page of pages) {
      expect(page).toMatchObject({ total: 2600, truncated: true, snapshotId: first.snapshotId });
      const result = { ok: true, data: page };
      expect(validQueryResultData(page)).toBe(true);
      expect(new TextEncoder().encode(JSON.stringify(result)).byteLength).toBeLessThanOrEqual(MAX_QUERY_RESULT_BYTES);
    }
  });

  it("an empty window is a complete zero-row page, not an error", async () => {
    const page = await readOwnerLiveRows(args(), { locked: owner, rpc: okRpc(fc([])) });
    expect(page).toMatchObject({ total: 0, nextOffset: null, blocks: [] });
  });

  it("snapshots expire, do not cross layers, and are cleared when the owner gate locks", async () => {
    let now = 1_000_000;
    const rpc = okRpc(fc(Array.from({ length: 3 }, (_, i) => fire(i))));
    const page = await readOwnerLiveRows(args(), { locked: owner, rpc, now: () => now });
    const next = args({ offset: 1, snapshotId: page.snapshotId });
    await expect(readOwnerLiveRows({ ...next, sinceMinutes: 180 }, { locked: owner, rpc, now: () => now })).rejects.toThrow("OWNER_LIVE_SNAPSHOT_EXPIRED");
    await expect(readOwnerLiveRows(next, { locked: owner, rpc, now: () => now })).resolves.toMatchObject({ offset: 1 });
    runOwnerGateResets(new Set(["fire119Live"]));
    await expect(readOwnerLiveRows(next, { locked: owner, rpc, now: () => now })).rejects.toThrow("OWNER_LIVE_SNAPSHOT_EXPIRED");
    const again = await readOwnerLiveRows(args(), { locked: owner, rpc, now: () => now });
    now += OWNER_LIVE_SNAPSHOT_TTL_MS;
    await expect(readOwnerLiveRows(args({ offset: 1, snapshotId: again.snapshotId }), { locked: owner, rpc, now: () => now })).rejects.toThrow("OWNER_LIVE_SNAPSHOT_EXPIRED");
  });

  it("police radio rows keep their point, truncated comment and null coordinates when unplaced", async () => {
    const rpc = okRpc(fc([
      { type: "Feature", geometry: { type: "Point", coordinates: [121.3, 24.9] }, properties: { uid: "u1", category: "traffic_incident", status: "reported", comment: "事故".repeat(400), happened_at: "2026-12-01T03:00:00+08:00" } },
      { type: "Feature", geometry: null, properties: { uid: "u2", category: "other", status: "cleared" } },
    ]));
    const page = await readOwnerLiveRows({ layer: "pbsRoadEventsLive", sinceMinutes: 60, fields: ["uid", "comment", "lon", "lat"], offset: 0 }, { locked: owner, rpc });
    const rows = (page.blocks as unknown[][][]).flat();
    expect((rows[0]![1] as string).length).toBe(300);
    expect(rows[0]!.slice(2)).toEqual([121.3, 24.9]);
    expect(rows[1]).toEqual(["u2", null, null, null]);
  });
});
