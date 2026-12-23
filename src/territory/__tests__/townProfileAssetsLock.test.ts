/**
 * 鄉鎮檔案的索引＋22 縣市切片，都要登記在 deploy/public-assets.lock.json（不需要資料檔，CI 也跑）。
 * 網址是樣板字串，audit_asset_lock.py --offline 列舉不到；漏登記的話 CI 其他檢查都不會紅，上線後檔案頁會載入失敗。
 */
import { describe, expect, it } from "vitest";
import { lockedAsset } from "../../test/publicAssets";
import { TOWN_PROFILES_URL, townSliceUrl } from "../townProfileModel";

/** 內政部縣市代碼（鄉鎮代碼前 5 碼）：6 直轄市、3 市、13 縣（含金門、連江） */
const COUNTIES = [
  "63000", "64000", "65000", "66000", "67000", "68000",
  "10002", "10004", "10005", "10007", "10008", "10009", "10010", "10013", "10014", "10015", "10016", "10017", "10018", "10020",
  "09007", "09020",
];
const pathOf = (url: string) => url.replace(/^\.\//, "public/");

describe("鄉鎮檔案的資產登記", () => {
  it("索引與 22 縣市切片都在 lock，而且由 R2 供應", () => {
    expect(new Set(COUNTIES).size).toBe(22);
    const paths = [TOWN_PROFILES_URL, ...COUNTIES.map((c) => townSliceUrl(`${c}010`))].map(pathOf);
    expect(new Set(paths).size).toBe(23);
    const missing = paths.filter((p) => { const e = lockedAsset(p); return e?.delivery !== "r2" || !(e.bytes > 0); });
    expect(missing, "漏登記：python3 scripts/deploy/build-public-assets-lock.py add <路徑>，並先上傳 S3").toEqual([]);
  });
});
