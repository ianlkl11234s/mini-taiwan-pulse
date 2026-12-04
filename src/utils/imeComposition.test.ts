import { describe, expect, it } from "vitest";
import { isImeComposing } from "./imeComposition";

describe("isImeComposing", () => {
  it("is true while the IME is composing (React synthetic event, native event, Safari keyCode 229)", () => {
    expect(isImeComposing({ nativeEvent: { isComposing: true }, keyCode: 13 })).toBe(true);
    expect(isImeComposing({ isComposing: true })).toBe(true);
    expect(isImeComposing({ nativeEvent: { isComposing: false }, keyCode: 229 })).toBe(true);
  });

  it("is false for an ordinary key press", () => {
    expect(isImeComposing({ nativeEvent: { isComposing: false }, keyCode: 13 })).toBe(false);
    expect(isImeComposing({})).toBe(false);
  });
});
