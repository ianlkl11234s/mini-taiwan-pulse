import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { inspectDelivery, summary } from "../delivery.mjs";
import assert from "node:assert/strict";

const ROOT = new URL(".", import.meta.url);
const MODES = ["plain", "assisted"];
const HISTORICAL_SCORES = {
  "1/gpt-5.6-luna/plain": [12, 0, 0], "1/gpt-5.6-luna/assisted": [11, 0, 1],
  "1/gpt-6-luna/plain": [6, 3, 4], "1/gpt-6-luna/assisted": [12, 0, 0],
  "2/gpt-5.6-luna/plain": [11, 0, 0], "2/gpt-5.6-luna/assisted": [11, 1, 0],
  "2/gpt-6-luna/plain": [0, 6, 5], "2/gpt-6-luna/assisted": [12, 0, 0],
};
const fail = message => { throw new Error(message); };
const readJson = path => {
  try { return JSON.parse(readFileSync(path, "utf8")); }
  catch (error) { fail(`無法讀取 JSON ${path}: ${error.message}`); }
};
const local = name => new URL(name, ROOT);
const idFor = (run, mode) => `${run.set}/${run.model}/${mode}`;

function parseArgs(args) {
  let candidate, baseline, json = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--json") json = true;
    else if (arg === "--baseline") {
      baseline = args[++i];
      if (!baseline) fail("--baseline 需要 JSON 檔案路徑");
    } else if (arg.startsWith("-")) fail(`未知參數：${arg}`);
    else if (!candidate) candidate = arg;
    else fail(`只能提供一個新一輪 answers 檔案：${arg}`);
  }
  return { candidate: candidate ? resolve(candidate) : local("runs.json"), baseline: baseline ? resolve(baseline) : local("runs.json"), json };
}

function loadKeys() {
  const keys = {};
  for (const set of [1, 2]) {
    const cases = readJson(local(`set${set}.json`));
    const key = readJson(local(`key${set}.json`));
    assert.equal(cases.length, 12, `set${set} 題數錯誤`);
    assert.deepEqual(cases.map(inspectDelivery).map(summary), key, `set${set} 工具與獨立答案不符`);
    keys[set] = key;
  }
  return keys;
}

function scoreRuns(runs, keys, label) {
  if (!Array.isArray(runs) || !runs.length) fail(`${label} 必須是非空陣列`);
  const seen = new Set(), results = [];
  for (const run of runs) {
    if (!run || !Number.isInteger(run.set) || !keys[run.set] || typeof run.model !== "string" || !run.model) fail(`${label} 每筆必須有有效 set 與 model`);
    for (const mode of MODES) {
      const id = idFor(run, mode), answers = run[mode], key = keys[run.set];
      if (seen.has(id)) fail(`${label} 不可重複組合：${id}`);
      seen.add(id);
      if (!Array.isArray(answers) || answers.length !== key.length) fail(`${label} ${id} 必須有 ${key.length} 筆 ${mode} 答案`);
      const misses = [], falseOK = [], overstated = [];
      answers.forEach((answer, index) => {
        if (typeof answer !== "string" || !/^(?:OK|[SHDCVRUFPBW])\/[01]{3}$/.test(answer)) fail(`${label} ${id} 第 ${index + 1} 題格式錯誤`);
        const expected = key[index];
        if (answer !== expected) misses.push(index + 1);
        if (answer.startsWith("OK/") && !expected.startsWith("OK/")) falseOK.push(index + 1);
        const answerBits = answer.split("/")[1], expectedBits = expected.split("/")[1];
        if ([0, 1, 2].some(index => answerBits[index] === "1" && expectedBits[index] === "0")) overstated.push(index + 1);
      });
      results.push({ id, set: run.set, model: run.model, mode, correct: key.length - misses.length, total: key.length, misses, falseOK, overstated });
    }
  }
  return results;
}

function fixedHistoricalCheck(results) {
  const actual = Object.fromEntries(results.map(row => [row.id, [row.correct, row.falseOK.length, row.overstated.length]]));
  assert.deepEqual(actual, HISTORICAL_SCORES, "內建歷史模型分數已變更；請明確更新基線與 README");
}
function compare(candidate, baseline) {
  const baseById = new Map(baseline.map(row => [row.id, row]));
  return candidate.map(row => {
    const base = baseById.get(row.id);
    if (!base) fail(`新一輪缺少可比較歷史基線：${row.id}`);
    const delta = { correct: row.correct - base.correct, falseOK: row.falseOK.length - base.falseOK.length, overstated: row.overstated.length - base.overstated.length };
    const regressions = [];
    if (delta.falseOK > 0) regressions.push("falseOK");
    if (delta.overstated > 0) regressions.push("overstated");
    return { ...row, baseline: { correct: base.correct, falseOK: base.falseOK.length, overstated: base.overstated.length }, delta, status: regressions.length ? "regression" : "pass", regressions };
  });
}

export function main(args = process.argv.slice(2)) {
  const options = parseArgs(args), keys = loadKeys();
  const baseline = scoreRuns(readJson(options.baseline), keys, "baseline");
  if (options.baseline.href === local("runs.json").href) fixedHistoricalCheck(baseline);
  const results = compare(scoreRuns(readJson(options.candidate), keys, "answers"), baseline);
  const regressions = results.filter(row => row.status === "regression");
  const report = { schema: "pulse-eval-score/v1", candidate: String(options.candidate), baseline: String(options.baseline), passed: regressions.length === 0, summary: { comparisons: results.length, regressions: regressions.length }, results };
  if (options.json) console.log(JSON.stringify(report));
  else for (const row of results) console.log(`${row.status.toUpperCase()} ${row.id} correct=${row.correct}/${row.total} falseOK=${row.falseOK.length} overstated=${row.overstated.length} Δcorrect=${row.delta.correct} ΔfalseOK=${row.delta.falseOK} Δoverstated=${row.delta.overstated}`);
  if (regressions.length) process.exitCode = 1;
  return report;
}

if (import.meta.url === new URL(process.argv[1], "file:").href) main();
