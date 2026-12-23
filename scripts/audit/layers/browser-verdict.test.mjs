import assert from "node:assert/strict";
import { test } from "node:test";
import { judgeLayer } from "./browser-verdict.mjs";

const base = { ids: ["l1"], n: 0, raster: false, manual: false, failed: [], bad: [], zoom: 7 };

test("有載入失敗就不通過，即使有圖形或影像", () => {
  for (const extra of [{ n: 12 }, { raster: true }]) {
    const v = judgeLayer({ ...base, ...extra, failed: ["載入失敗 · 來源 A"] });
    assert.equal(v.result, "未測");
    assert.match(v.why, /載入失敗/);
  }
});
test("只建立了熱度圖／自訂圖層、沒有可驗證的圖形：不算通過，標成要人看", () => {
  const v = judgeLayer({ ...base, manual: true });
  assert.equal(v.result, "未測");
  assert.match(v.why, /人看截圖/);
});
test("有圖形或已載入且在範圍內的影像才通過；錯誤字樣不通過", () => {
  assert.equal(judgeLayer({ ...base, n: 3 }).result, "通過");
  assert.equal(judgeLayer({ ...base, raster: true }).result, "通過");
  assert.equal(judgeLayer({ ...base, n: 3, bad: ["NaN"] }).result, "不通過");
  assert.equal(judgeLayer(null).result, "未測");
  assert.equal(judgeLayer(base).result, "未測");
});
