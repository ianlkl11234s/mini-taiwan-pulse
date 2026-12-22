import { afterEach, describe, expect, it, vi } from "vitest";

// Codex review #1478/#1481 comments 4911645507／4913912226：面板與地圖共用載入狀態，任一邊重試兩邊同步
vi.mock("../../lib/loadingRegistry", () => ({ withLoading: (_id: string, _l: string, p: Promise<unknown>) => p }));

import { getTownProfilesState, resetTownProfilesForTest, retryTownProfiles, subscribeTownProfiles } from "../townProfileModel";

const GOOD = { _schema: { indicators: {}, scores_order: [], n_towns: 0, industry_div: {} }, towns: {} };
const flush = () => new Promise((r) => setTimeout(r, 0));

describe("town_profiles 共用載入狀態", () => {
  afterEach(() => { resetTownProfilesForTest(); vi.unstubAllGlobals(); });

  it("失敗後從其中一個消費者重試，兩個訂閱者都收到 ready", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 500 })
      .mockResolvedValueOnce({ ok: true, json: async () => GOOD });
    vi.stubGlobal("fetch", fetchMock);
    const panel = vi.fn(), map = vi.fn();
    subscribeTownProfiles(panel);
    subscribeTownProfiles(map);

    retryTownProfiles("x");
    await flush();
    expect(getTownProfilesState().status).toBe("error");

    retryTownProfiles("x"); // 面板按重試
    expect(getTownProfilesState().status).toBe("loading");
    await flush();
    expect(getTownProfilesState().status).toBe("ready");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    // 地圖那個訂閱者也被通知了（共用同一份狀態）
    expect(map.mock.calls.length).toBe(panel.mock.calls.length);
    expect(map.mock.calls.length).toBeGreaterThanOrEqual(3);
  });
});
