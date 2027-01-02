import { describe, expect, it } from "vitest";
import { TAIWAN_SAT_LOCALE } from "../satelliteTaiwanLocale";

/** 2027-01-02 對過 CelesTrak SATCAT 與正式站清單：編號 → 登錄名 */
const CATALOG: Record<number, string> = {
  29047: "FORMOSAT-3", 29048: "FORMOSAT-3", 29050: "FORMOSAT-3", 29051: "FORMOSAT-3", 29052: "FORMOSAT-3",
  42920: "FORMOSAT-5", 44349: "FORMOSAT 7-1", 44351: "FORMOSAT 7-2", 44343: "FORMOSAT 7-3",
  44350: "FORMOSAT 7-4", 44358: "FORMOSAT 7-5", 44353: "FORMOSAT 7-6", 58017: "FORMOSAT-7R (TRITON)", 66666: "FORMOSAT-8A",
};

describe("台灣衛星中文名對照", () => {
  it("只列目錄上確實是台灣衛星的編號", () => {
    expect(Object.keys(TAIWAN_SAT_LOCALE).sort()).toEqual(Object.keys(CATALOG).sort());
  });

  it("福衛 7 號的序號與登錄名一致", () => {
    for (const [id, name] of Object.entries(CATALOG)) {
      const n = /^FORMOSAT 7-(\d)$/.exec(name)?.[1];
      if (n) expect(TAIWAN_SAT_LOCALE[Number(id)]?.zh).toBe(`福衛 7 號 ${n}`);
    }
  });
});
