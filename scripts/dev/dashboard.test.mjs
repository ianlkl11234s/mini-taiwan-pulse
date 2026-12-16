import test from "node:test";
import assert from "node:assert/strict";
import {render, scores} from "./dashboard.mjs";

test("dashboard safely embeds task text without running markup or replacement tokens", () => {
  const task = {name:"</script><script>$&"};
  const value = render("/*SNAPSHOT*/",task);
  assert.ok(!value.includes("<"));
  assert.deepEqual(JSON.parse(value),task);
});

test("dashboard never treats missing, duplicate or invalid eval sets as a full score", () => {
  const rows = ["plain","assisted"].flatMap(mode => [1,2].map(set =>
    ({mode,set,total:12,correct:mode==="plain"?4:12})));
  assert.deepEqual(scores({rows}), {plain:8,assisted:24});
  for (const bad of [[],rows.slice(0,3),[...rows,rows[0]],[rows[1],...rows.slice(1)],
    [{...rows[0],correct:13},...rows.slice(1)]]) assert.equal(scores({rows:bad}),null);
});
