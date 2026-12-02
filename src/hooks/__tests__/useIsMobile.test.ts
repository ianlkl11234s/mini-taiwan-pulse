import { describe, expect, it } from "vitest";
import { isMobileViewport } from "../useIsMobile";

describe("isMobileViewport（AI 並排拉桿在手機要被拒絕的判斷）", () => {
  it("uses the same 768px breakpoint as useIsMobile", () => {
    expect(isMobileViewport(767)).toBe(true);
    expect(isMobileViewport(768)).toBe(false);
    expect(isMobileViewport(1440)).toBe(false);
  });

  it("without a window (SSR / node) is not mobile", () => {
    expect(isMobileViewport()).toBe(false);
  });
});
