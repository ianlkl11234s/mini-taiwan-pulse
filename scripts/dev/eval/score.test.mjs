import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";

const script = resolve("scripts/dev/eval/score.mjs");
const historical = JSON.parse(readFileSync("scripts/dev/eval/runs.json", "utf8"));
const fixture = t => {
  const dir = mkdtempSync(resolve(tmpdir(), "pulse-eval-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return resolve(dir, "answers.json");
};
const run = args => execFileSync(process.execPath, [script, ...args], { encoding: "utf8" });

test("歷史固定分數輸出機讀摘要且可回放", () => {
  const report = JSON.parse(run(["--json"]));
  assert.equal(report.schema, "pulse-eval-score/v1");
  assert.equal(report.passed, true);
  assert.equal(report.summary.comparisons, 8);
  assert.equal(report.results.find(row => row.id === "1/gpt-6-luna/plain").falseOK.length, 3);
});
test("新一輪同題本增加誤報或證據高估即回歸失敗", t => {
  const file = fixture(t), candidate = structuredClone(historical);
  candidate[0].plain[1] = "OK/111";
  writeFileSync(file, JSON.stringify(candidate));
  assert.throws(() => run([file, "--json"]), error => {
    const report = JSON.parse(error.stdout);
    return error.status === 1 && !report.passed && report.results.find(row => row.id === "1/gpt-5.6-luna/plain").regressions.includes("falseOK");
  });
});
test("格式錯誤與無可比基線的輸入拒絕", t => {
  const file = fixture(t), invalid = structuredClone(historical);
  invalid[0].plain[0] = "bad";
  writeFileSync(file, JSON.stringify(invalid));
  assert.throws(() => run([file]), /格式錯誤/);
  invalid[0].plain[0] = "OK/111";
  invalid[0].model = "new-model";
  writeFileSync(file, JSON.stringify(invalid));
  assert.throws(() => run([file]), /缺少可比較歷史基線/);
});
