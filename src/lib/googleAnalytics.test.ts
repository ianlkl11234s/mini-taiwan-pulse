import { afterEach, expect, it, vi } from "vitest";
import { initGoogleAnalytics, stopGoogleAnalytics, trackMapEvent } from "./googleAnalytics";

const origin = "https://mini-taiwan-pulse.itsmigu.com";

function setup(url: string) {
  const scripts: HTMLScriptElement[] = [];
  const page = { dataLayer: [] as IArguments[], top: {} };
  page.top = page;
  vi.stubEnv("PROD", true);
  vi.stubGlobal("location", new URL(url));
  vi.stubGlobal("window", page);
  vi.stubGlobal("localStorage", { getItem: () => "granted" });
  vi.stubGlobal("document", {
    referrer: "https://example.org/path?q=secret",
    getElementById: (id: string) => scripts.find(s => s.id === id),
    createElement: () => ({}),
    head: { appendChild: (s: HTMLScriptElement) => scripts.push(s) },
  });
  return { scripts, page };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("只初始化一次，僅允許分析儲存，再傳固定網址與來源網域", () => {
  const { scripts, page } = setup(origin + "/?q=secret#access_token=secret");
  initGoogleAnalytics();
  initGoogleAnalytics();
  expect(scripts.map(s => s.src)).toEqual(["https://www.googletagmanager.com/gtag/js?id=G-4T1DWQ5X1R"]);
  const commands = page.dataLayer.map(args => Array.from(args));
  expect(commands).toHaveLength(3);
  expect(commands[0]).toEqual(["consent", "default", expect.objectContaining({
    analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
  })]);
  expect(commands[2]).toEqual(["config", "G-4T1DWQ5X1R", expect.objectContaining({
    page_location: origin + "/", page_referrer: "https://example.org",
  })]);
  expect(JSON.stringify(commands)).not.toContain("secret");
});

it.each(["http://localhost:3721", origin + "/embed", origin + "/privacy"])("略過 %s", url => {
  const { scripts } = setup(url);
  initGoogleAnalytics();
  expect(scripts).toHaveLength(0);
});

it("略過開發模式與 iframe", () => {
  const { scripts, page } = setup(origin);
  vi.stubEnv("PROD", false);
  initGoogleAnalytics();
  vi.stubEnv("PROD", true);
  page.top = {};
  initGoogleAnalytics();
  expect(scripts).toHaveLength(0);
});

it("只傳七種操作與指定代碼，不回補初始化之前的事件", () => {
  const { page } = setup(origin);
  trackMapEvent("share_map");
  expect(page.dataLayer).toHaveLength(0);
  initGoogleAnalytics();
  trackMapEvent("layer_open", "flights");
  trackMapEvent("feature_click", "waterDam");
  trackMapEvent("country_change", "JP");
  trackMapEvent("language_change", "zh-TW");
  trackMapEvent("timeline_play");
  trackMapEvent("search_use");
  trackMapEvent("share_map");
  trackMapEvent("language_change", "secret");
  trackMapEvent("country_change", "taipei");
  trackMapEvent("layer_open", "https://example.org/?q=secret");
  trackMapEvent("feature_click", "25.1,121.2");
  const target = { send_to: "G-4T1DWQ5X1R" };
  expect(page.dataLayer.slice(3).map(args => Array.from(args))).toEqual([
    ["event", "layer_open", { ...target, map_layer: "flights" }],
    ["event", "feature_click", { ...target, feature_type: "waterDam" }],
    ["event", "country_change", { ...target, map_country: "JP" }],
    ["event", "language_change", { ...target, ui_language: "zh-TW" }],
    ["event", "timeline_play", target],
    ["event", "search_use", target],
    ["event", "share_map", target],
  ]);
});

it.each([null, "denied", "invalid"])("未明確同意時不載入也不送事件（%s）", value => {
  const { page, scripts } = setup(origin);
  vi.stubGlobal("localStorage", { getItem: () => value });
  initGoogleAnalytics();
  trackMapEvent("timeline_play");
  expect(scripts).toHaveLength(0);
  expect(page.dataLayer).toHaveLength(0);
});

it("撤回後停止，重新允許不會重複載入", () => {
  const { page, scripts } = setup(origin);
  initGoogleAnalytics();
  vi.stubGlobal("localStorage", { getItem: () => "denied" });
  stopGoogleAnalytics();
  trackMapEvent("share_map");
  expect(page.dataLayer).toHaveLength(4);
  expect(Reflect.get(page, "ga-disable-G-4T1DWQ5X1R")).toBe(true);
  vi.stubGlobal("localStorage", { getItem: () => "granted" });
  initGoogleAnalytics();
  trackMapEvent("timeline_play");
  expect(scripts).toHaveLength(1);
  expect(page.dataLayer[5]?.[1]).toBe("timeline_play");
});
