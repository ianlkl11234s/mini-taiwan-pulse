import { describe, expect, it } from "vitest";
import { resolvePendingFocus } from "../pendingFocus";

const pending = { resultId: "s2026", index: 3 };

describe("resolvePendingFocus", () => {
  it("waits while the target slice is not presented yet", () => {
    expect(resolvePendingFocus(pending, ["s2025"], "s2026")).toBe("wait");
  });
  it("applies once the target slice is presented", () => {
    expect(resolvePendingFocus(pending, ["s2026"], "s2026")).toBe("apply");
  });
  it("drops when the user switched to another slice first", () => {
    expect(resolvePendingFocus(pending, ["s2025"], "s2024")).toBe("drop");
  });
  it("does nothing without a pending focus", () => {
    expect(resolvePendingFocus(null, ["s2026"], null)).toBe("none");
  });
});
