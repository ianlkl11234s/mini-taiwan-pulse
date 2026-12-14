import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadAllPacks } from "../../countries/packs";
import { OVERLAY_REGISTRY } from "../overlayRegistry";
import { lockedAsset, publicPath } from "../../test/publicAssets";

/**
 * 依選項換檔（sourceUrlByParam）的網址多半由程式組字串產生，全文搜尋檔名找不到引用。
 * 2026-12-02 因此把 13 個仍在用的圖磚當孤兒刪掉，正式站 404（ASSET-3）。
 */
const notInLock = new Set(
  readFileSync("deploy/public-assets-not-in-lock.txt", "utf8").split("\n").filter((l) => l && !l.startsWith("#")),
);
await loadAllPacks();
const configs = OVERLAY_REGISTRY.filter((c) => c.sourceUrlByParam);

describe("sourceUrlByParam 的每個選項都有登記的資產", () => {
  it("掃得到台灣與國家包的換檔圖層", () => {
    const ids = configs.map((c) => c.id);
    expect(ids).toContain("waterFloodExtreme");
    expect(ids).toContain("jpDid");
  });

  it.each(configs.map((c) => [c.sourceId, c] as const))("%s", (_id, c) => {
    const missing = c.sourceUrlByParam!.urls
      .filter((u) => !/^https?:/.test(u))
      .filter((u) => !lockedAsset(u) && !notInLock.has(publicPath(u)));
    expect(missing, "這些檔不在 deploy/public-assets.lock.json，會被當孤兒刪掉或根本沒上傳").toEqual([]);
  });
});
