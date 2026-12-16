import { readFileSync } from "node:fs";
import { inspectDelivery, summary } from "../delivery.mjs";
import assert from "node:assert/strict";

const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8"));
const keys = {};
for (const n of [1, 2]) {
  const cases = read("set" + n + ".json");
  keys[n] = read("key" + n + ".json");
  assert.equal(cases.length, 12);
  assert.deepEqual(cases.map(inspectDelivery).map(summary), keys[n], "工具與獨立答案不符");
}
const runs = process.argv[2] ? JSON.parse(readFileSync(process.argv[2], "utf8")) : read("runs.json");
assert.ok(Array.isArray(runs) && runs.length);
for (const run of runs) {
  const key = keys[run.set];
  assert.ok(key && run.model);
  for (const mode of ["plain", "assisted"]) {
    const answers = run[mode];
    assert.ok(Array.isArray(answers) && answers.length === key.length);
    const misses = [], falseOK = [], overstated = [];
    answers.forEach((answer, i) => {
      if (answer !== key[i]) misses.push(i + 1);
      if (typeof answer !== "string") return;
      if (answer.startsWith("OK/") && !key[i].startsWith("OK/")) falseOK.push(i + 1);
      if ([1, 2, 3].some(n => answer.at(-n) === "1" && key[i].at(-n) === "0")) overstated.push(i + 1);
    });
    console.log(JSON.stringify({ set: run.set, model: run.model, mode,
      correct: key.length - misses.length, total: key.length, misses, falseOK, overstated }));
  }
}
