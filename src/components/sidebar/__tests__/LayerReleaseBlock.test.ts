import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LayerReleaseBlock } from "../LayerReleaseBlock";
import {
  DEFAULT_LAYER_ASSET_BASE, LAYER_ASSET_SCHEMA, loadLayerAssetIndex, reportLayerAssetStatus, resetLayerAssetIndex,
} from "../../../data/layerAssetIndex";

const BASE = DEFAULT_LAYER_ASSET_BASE;
const render = (layerKey: string) => renderToStaticMarkup(createElement(LayerReleaseBlock, { layerKey }));
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

const SHARD = JSON.stringify({
  schema_version: LAYER_ASSET_SCHEMA, shard: "tw", generated_at: "x",
  entries: {
    marine_pollution_incidents: {
      dataset_id: "marine_pollution_incidents", kind: "geojson",
      path: `assets/marine_pollution_incidents/${"a".repeat(64)}.geojson`, sha256: "a".repeat(64), bytes: 10, rows: 1871,
      layers: ["marinePollutionIncidents"], legacy_url: "./marine/m.geojson",
      release: { seq: 2, released_at: "2026-12-12T03:00:00Z", data_as_of: "2026-12-06", change: { rows_before: 1821, rows_after: 1871, added: 52, removed: 2, modified: 7 }, rolled_back_from: null },
      source: { label: "海洋委員會海洋保育署 海洋污染事件", url: "https://data.gov.tw/dataset/157580" },
    },
  },
});
const ROOT = JSON.stringify({
  schema_version: LAYER_ASSET_SCHEMA, generated_at: "x",
  shards: { tw: { path: "shards/tw/s.json", sha256: sha(SHARD), bytes: new TextEncoder().encode(SHARD).byteLength, entries: 1 } },
});

beforeEach(() => {
  resetLayerAssetIndex();
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  resetLayerAssetIndex();
});

describe("LayerReleaseBlock（資料版本區塊）", () => {
  it("沒有索引資料的圖層：整區不出現", () => {
    expect(render("marinePollutionIncidents")).toBe("");
  });

  it("有索引資料：版本、日期、筆數與新增／刪除／實質修改；來源預設收合", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === `${BASE}current.json`) return new Response(ROOT);
      if (url === `${BASE}shards/tw/s.json`) return new Response(SHARD);
      return new Response("", { status: 404 });
    }));
    await loadLayerAssetIndex();
    const html = render("marinePollutionIncidents");
    expect(html).toContain("第 2 版 · 2026-12-12 更新（資料至 2026-12-06）");
    expect(html).toContain("1,871 筆　新增 52　刪除 2　修改 7");
    expect(html).not.toContain("海洋委員會海洋保育署");
    expect(render("otherLayer")).toBe("");
  });

  it("用部署時版本：只顯示說明，不顯示版本與變動", () => {
    reportLayerAssetStatus("immigrationOffice", { kind: "fallback", message: "x" });
    const html = render("immigrationOffice");
    expect(html).toContain("部署時版本（資料索引未載入）");
    expect(html).not.toContain("第");
  });

  it("只靠索引的圖層讀取失敗：顯示原因、沒有筆數", () => {
    reportLayerAssetStatus("newLayer", { kind: "error", code: "index", message: "資料索引載入失敗，請重新整理" });
    const html = render("newLayer");
    expect(html).toContain("資料索引載入失敗，請重新整理");
    expect(html).not.toContain("筆");
  });
});
