import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { COLLAPSE_SIDE_PANEL_EVENT, collapseSidePanelForAgent } from "../explorationNavigation";
import { ResearchActivity } from "../ResearchActivityCard";

describe("collapseSidePanelForAgent", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("dispatches the collapse event, then waits until the flyout has left the DOM", async () => {
    const events: string[] = [];
    let present = true;
    vi.stubGlobal("window", { dispatchEvent: (event: Event) => { events.push(event.type); return true; } });
    vi.stubGlobal("document", { querySelector: () => (present ? {} : null) });
    let frames = 0;
    const waitFrame = async () => { frames++; if (frames === 2) present = false; return true; };
    await collapseSidePanelForAgent(waitFrame);
    expect(events).toEqual([COLLAPSE_SIDE_PANEL_EVENT]);
    expect(frames).toBe(2);
  });

  it("is bounded when the flyout never leaves, and stops when frames are unavailable", async () => {
    vi.stubGlobal("window", { dispatchEvent: () => true });
    vi.stubGlobal("document", { querySelector: () => ({}) });
    let frames = 0;
    await collapseSidePanelForAgent(async () => { frames++; return true; });
    expect(frames).toBe(4);
    frames = 0;
    await collapseSidePanelForAgent(async () => { frames++; return false; });
    expect(frames).toBe(1);
  });
});

describe("ResearchActivity compact chip", () => {
  const ready = { phase: "ready" as const, title: "已呈現分析結果" };
  it("renders the full card without results", () => {
    const html = renderToStaticMarkup(createElement(ResearchActivity, { activity: ready }));
    expect(html).toContain("<aside");
    expect(html).not.toContain("research-activity--chip");
  });
  it("shrinks to a clickable chip while results are on the map", () => {
    const html = renderToStaticMarkup(createElement(ResearchActivity, { activity: ready, compactWhenIdle: true }));
    expect(html).toContain("research-activity--chip");
    expect(html).toContain("已呈現分析結果");
    expect(html).not.toContain("<aside");
  });
  it("keeps errors fully visible", () => {
    const html = renderToStaticMarkup(createElement(ResearchActivity, { activity: { phase: "error", title: "失敗" }, compactWhenIdle: true }));
    expect(html).toContain("<aside");
  });
});
