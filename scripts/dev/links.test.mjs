import assert from "node:assert/strict";
import test from "node:test";
import { auditLinks } from "./portfolio.mjs";

test("non-standard contracts are verified by repository path, never by prose", () => {
  const sources = { analytics:["docs/catalog/a.md"], platform:["migrations/1.sql"] };
  const links = auditLinks([], [
    {slug:"ok", text:"<!-- portfolio-contract: analytics:docs/catalog/a.md | platform:migrations/1.sql -->"},
    {slug:"bad", text:"<!-- portfolio-contract: analytics:docs/catalog/missing.md -->"},
    {slug:"ui", text:"<!-- portfolio-contract: frontend -->"},
    {slug:"wait", text:"<!-- portfolio-contract: pending -->"},
  ], [], sources);
  assert.deepEqual(links.map(x => x.status), ["非標準引用路徑存在", "非標準契約待確認", "純前端或本地資產", "非標準契約待確認"]);
  assert.deepEqual(links[1].invalidContracts, ["analytics:docs/catalog/missing.md"]);
});
