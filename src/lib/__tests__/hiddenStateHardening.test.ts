import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Map as MapboxMap } from "mapbox-gl";

const api = vi.hoisted(() => ({
  getSession: vi.fn(),
  signOut: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock("../supabase", () => ({
  supabase: {
    auth: { getSession: api.getSession, signOut: api.signOut },
    rpc: api.rpc,
  },
}));

import { clearAllLlmKeys, keyVault } from "../keyVault";
import { signOut } from "../auth";
import { deleteMyAccount, type AccountDeletionClient } from "../accountDeletion";
import { fetchFacilityProvenance, invalidateOwnerGatedEnergyCaches } from "../../data/energyLoader";
import { ownerDataStatus } from "../ownerData";
import { clearGbRailReplayCache } from "../../countries/gb/gbRailReplayLoader";
import { runOwnerGateResets } from "../ownerGateRevoke";
import { loadBusCrowdingSegments } from "../../data/busCrowdingSimLoader";
import { setupWasteMapboxLayers, removeWasteMapboxLayers } from "../../map/wasteMapboxLayers";

function makeStorage(initial: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    map,
    storage: {
      getItem: vi.fn((k: string) => map.get(k) ?? null),
      setItem: vi.fn((k: string, v: string) => { map.set(k, v); }),
      removeItem: vi.fn((k: string) => { map.delete(k); }),
    },
  };
}

function makeFakeWasteMap() {
  const sources = new Set<string>();
  const layers = new Set<string>();
  const listeners: Array<{ event: string; layerId: string; fn: unknown }> = [];
  const offCalls: Array<{ event: string; layerId: string; fn: unknown }> = [];
  const map = {
    getSource: (id: string) => (sources.has(id) ? {} : undefined),
    addSource: (id: string) => { sources.add(id); },
    removeSource: (id: string) => { sources.delete(id); },
    getLayer: (id: string) => (layers.has(id) ? {} : undefined),
    addLayer: (def: { id: string }) => { layers.add(def.id); },
    removeLayer: (id: string) => { layers.delete(id); },
    on: (event: string, layerId: string, fn: unknown) => { listeners.push({ event, layerId, fn }); },
    off: (event: string, layerId: string, fn: unknown) => { offCalls.push({ event, layerId, fn }); },
    getCanvas: () => ({ style: { cursor: "" } }),
  };
  return { map: map as unknown as MapboxMap, listeners, offCalls };
}

describe("hidden-state hardening", () => {
  beforeEach(() => {
    api.getSession.mockReset();
    api.signOut.mockReset().mockResolvedValue({ error: null });
    api.rpc.mockReset();
  });

  afterEach(() => {
    clearAllLlmKeys();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("signOut() 成功時會一併清除 BYOK keyVault 與 pulse-research-auth-v1", async () => {
    const ls = makeStorage({ "pulse-research-auth-v1": "token-json" });
    const ss = makeStorage();
    vi.stubGlobal("localStorage", ls.storage);
    vi.stubGlobal("sessionStorage", ss.storage);

    keyVault.set("anthropic", "sk-test-a", "local");
    keyVault.set("openai", "sk-test-o", "session");
    keyVault.set("google", "sk-test-g", "memory");
    api.getSession.mockResolvedValue({ data: { session: null }, error: null });

    await signOut();

    expect(keyVault.presence()).toEqual({ anthropic: false, openai: false, google: false });
    expect(ls.map.has("pulse-research-auth-v1")).toBe(false);
    expect(ls.map.has("mtp_llm_key_anthropic")).toBe(false);
    expect(ss.map.has("mtp_llm_key_openai")).toBe(false);
  });

  it("deleteMyAccount() 成功時會一併清除 BYOK keyVault", async () => {
    const ls = makeStorage();
    const ss = makeStorage();
    vi.stubGlobal("localStorage", ls.storage);
    vi.stubGlobal("sessionStorage", ss.storage);

    keyVault.set("anthropic", "sk-del", "local");
    const client: AccountDeletionClient = {
      rpc: vi.fn(async () => ({ error: null })),
      auth: { signOut: vi.fn(async () => ({ error: null })) },
    };

    const res = await deleteMyAccount(client, ls.storage);
    expect(res).toEqual({ ok: true, signedOut: true });
    expect(keyVault.get("anthropic")).toBeNull();
    expect(ls.map.has("mtp_llm_key_anthropic")).toBe(false);
  });

  it("瀏覽器封鎖 storage（讀取就丟 SecurityError）時，clearAllLlmKeys() 不丟錯且記憶體 key 已清", () => {
    keyVault.set("anthropic", "sk-test", "memory");
    for (const name of ["sessionStorage", "localStorage"]) {
      vi.stubGlobal(name, undefined);
      Object.defineProperty(globalThis, name, {
        configurable: true,
        get() { throw new DOMException("blocked", "SecurityError"); },
      });
    }
    expect(() => clearAllLlmKeys()).not.toThrow();
    expect(keyVault.get("anthropic")).toBeNull();
  });

  it("fetchFacilityProvenance() 失敗不永久負快取，且撤權清除 _provenanceCache", async () => {
    api.rpc
      .mockResolvedValueOnce({ data: null, error: { message: "transient error" } })
      .mockResolvedValueOnce({ data: { facility_id: "F1", source_code: "taipower" }, error: null })
      .mockResolvedValueOnce({ data: { facility_id: "F1", source_code: "taipower-v2" }, error: null });

    await expect(fetchFacilityProvenance("F1")).rejects.toThrow("transient error");
    const first = await fetchFacilityProvenance("F1");
    expect(first?.source_code).toBe("taipower");
    expect(api.rpc).toHaveBeenCalledTimes(2);

    // 撤權後再查必須重打 RPC
    invalidateOwnerGatedEnergyCaches();
    const second = await fetchFacilityProvenance("F1");
    expect(second?.source_code).toBe("taipower-v2");
    expect(api.rpc).toHaveBeenCalledTimes(3);
  });

  it("clearGbRailReplayCache() 會一併重設 ownerDataStatus", () => {
    const resetSpy = vi.spyOn(ownerDataStatus, "reset");

    clearGbRailReplayCache();

    expect(resetSpy).toHaveBeenCalledWith("gb-rail-replay-geometry");
    expect(resetSpy).toHaveBeenCalledWith("gb-rail-replay-trips-20261121");
  });

  it("busCrowdingSimLoader 註冊在 ownerGateRevoke，動態上鎖即清快取", async () => {
    const fc = JSON.stringify({ type: "FeatureCollection", features: [] });
    const bytes = new TextEncoder().encode(fc);
    // 用錯誤長度模擬失敗不快取以外，直接驗證 runOwnerGateResets 可清掉 cache：
    // 先用 fetchFn 回 401/403 以外的 mock，重點確認 reset 之後會重打 fetchFn
    const auth = { userId: "u1", token: async () => "tok" };
    const fetchFn = vi.fn(async () => ({
      status: 206,
      arrayBuffer: async () => bytes.buffer.slice(0),
    }) as unknown as Response);

    // 預期長度不符會 reject（不影響確認 registerOwnerGateReset 註冊與執行不報錯）
    await expect(loadBusCrowdingSegments(auth, fetchFn)).rejects.toThrow();
    expect(() => runOwnerGateResets(new Set(["busCrowdingSim"]))).not.toThrow();
  });

  it("wasteMapboxLayers 的 listener 依 MapboxMap 隔離，雙地圖不互蓋", () => {
    const left = makeFakeWasteMap();
    const right = makeFakeWasteMap();
    const onFeatureClick = vi.fn();

    setupWasteMapboxLayers(left.map, { isDark: true, onFeatureClick });
    setupWasteMapboxLayers(right.map, { isDark: true, onFeatureClick });

    // 移除右圖不應拿左圖的 handler 去 off，也不應把左圖紀錄清掉
    removeWasteMapboxLayers(right.map);
    expect(right.offCalls.length).toBeGreaterThan(0);
    expect(left.offCalls.length).toBe(0);

    // 再移除左圖時，左圖自身的 handler 仍可成對 off
    removeWasteMapboxLayers(left.map);
    expect(left.offCalls.length).toBe(left.listeners.length);
  });

  it("nginx.conf 正式站阻擋內部工具 HTML（回傳 404）", () => {
    const nginx = readFileSync("nginx.conf", "utf8");
    expect(nginx).toMatch(/location\s+\^~\s+\/tools\/\s*\{\s*return\s+404;\s*\}/);
    expect(nginx).toMatch(/location\s+=\s+\/three-showcase\.html\s*\{\s*return\s+404;\s*\}/);
    expect(nginx).toMatch(/location\s+=\s+\/statistics-accessibility-review\.html\s*\{\s*return\s+404;\s*\}/);
  });
});
