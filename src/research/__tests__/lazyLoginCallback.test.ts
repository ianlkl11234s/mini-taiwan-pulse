import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loaded = vi.hoisted(() => ({ authClient: 0 }));
vi.mock("../authClient", () => { loaded.authClient += 1; return { researchAuth: null, researchAuthConfigured: false }; });

async function openSite(search: string) {
  vi.stubGlobal("window", { location: { search }, sessionStorage: { getItem: () => null } });
  await import("../LazyMainMapConnection");
  await new Promise((resolve) => setTimeout(resolve, 20));
}

describe("Agent 面板登入回到主站", () => {
  beforeEach(() => { vi.resetModules(); loaded.authClient = 0; });
  afterEach(() => { vi.unstubAllGlobals(); });

  it("網址帶登入碼時，不必打開面板就載入登入程式", async () => {
    await openSite("?code=abc");
    expect(loaded.authClient).toBe(1);
  });

  it("一般開站不載入", async () => {
    await openSite("?lng=121.5&lat=25");
    expect(loaded.authClient).toBe(0);
  });
});
