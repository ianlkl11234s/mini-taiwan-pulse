import { describe, expect, it } from "vitest";
import { isDebugMode } from "../debugFlag";

describe("isDebugMode", () => {
  it("開發模式永遠為 true", () => {
    expect(isDebugMode("", true)).toBe(true);
    expect(isDebugMode("?c=tw", true)).toBe(true);
  });

  it("正式站只有明確帶 debug 參數鍵時為 true", () => {
    expect(isDebugMode("?debug", false)).toBe(true);
    expect(isDebugMode("?debug=1", false)).toBe(true);
    expect(isDebugMode("?v=1&c=tw&debug", false)).toBe(true);
    expect(isDebugMode("?v=1&debug=0&c=tw", false)).toBe(true);
  });

  it("正式站不應被參數值或其他參數名中的 debug 子字串誤觸發", () => {
    expect(isDebugMode("", false)).toBe(false);
    expect(isDebugMode("?q=debug", false)).toBe(false);
    expect(isDebugMode("?mydebug=1", false)).toBe(false);
    expect(isDebugMode("?debug_mode=1", false)).toBe(false);
    expect(isDebugMode("?v=1&layers=flights", false)).toBe(false);
  });
});
