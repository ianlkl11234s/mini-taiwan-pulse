import { describe, expect, it } from "vitest";
import { OVERLAY_REGISTRY } from "../overlayRegistry";

// Codex review #1417：接觸帶外框的 line-opacity 要乘上圖層透明度滑桿，開關 0 分支維持隱藏
const contact = OVERLAY_REGISTRY.find((c) => c.id === "mapchallengeDay15Quadrant")!.layers.find((l) => l.suffix === "contact")!;
const op = (p: Record<string, number>) => Number(contact.paint(false, p)["line-opacity"]);

describe("Day 15 四象限接觸帶外框透明度", () => {
  it("透明度滑桿調低時外框跟著變淡", () => {
    expect(op({ mapchallengeDay15QuadrantOpacity: 0.3 })).toBeLessThan(op({ mapchallengeDay15QuadrantOpacity: 0.7 }));
    expect(op({ mapchallengeDay15QuadrantOpacity: 0.7 })).toBeLessThan(op({ mapchallengeDay15QuadrantOpacity: 1 }));
  });
  it("開關關閉時維持 0，不受滑桿影響", () => {
    expect(op({ mapchallengeDay15QuadrantContact: 0, mapchallengeDay15QuadrantOpacity: 1 })).toBe(0);
  });
});
