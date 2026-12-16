import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { checkEntryDocs } from "./check-entry-docs.mjs";
import { inventory, auditLinks } from "./portfolio.mjs";
import { inspectDelivery, verifyClaim } from "./delivery.mjs";
import { resume } from "./resume.mjs";

const tasks = `| ID | Tier | Pri | State | Item | Next action / blocker | Acceptance |
|---|---|---|---|---|---|---|
| A-1 | 測試 | P1 | blocked | 國家研究 | 查來源 | 點數一致 |
| A-10 | 測試 | P2 | ready | 其他 | 重查 | 已讀回 |
| B-2/3 | 測試 | P3 | conditional | 接線 | 等契約 | 已確認 |
| FB-001 | 測試 | P3 | ready | 〔原案〕C-1 地圖 | 等測試 | 可見 |

## 已關閉
- **OLD-1**：已驗
`;
const projects = `**有期限的事**
| 期限 | 事項 | 誰 | BACKLOG |
|---|---|---|---|
| 2026-01-01 | 舊指令 〔結果 2026-01-03：取消〕 | 人 | A-1 |
| 2026-01-01 | 核對 | 人 | A-10 |
| 2026-01-04 | 今天 | 人 | B-2 |

## 已結案
| 歷史 | A-1 |`;
const ask = q => resume(projects, tasks, q, "2026-01-04").join("\n");

test("單筆列出下一步和驗收，優先顯示結果，不混入相似 ID 和已結案專案", () => {
  const s = ask("a-1");
  for (const part of ["查來源", "點數一致", "取消", "PROJECTS.md:4"]) assert.ok(s.includes(part));
  assert.doesNotMatch(s, /舊指令|核對|歷史/);
});
test("期限不包含今天或取消列", () => {
  assert.match(ask("--due"), /過期未註結果 1 列\n.*A-10/);
});
test("ID 縮寫、改編號、封存與篩選", () => {
  assert.match(ask("B-3"), /等契約/);
  assert.match(ask("C-1"), /FB-001/);
  assert.match(ask("OLD-1"), /^已關閉/);
  assert.match(ask("blocked"), /任務 1 列/);
  assert.match(ask("國家"), /A-1 /);
  assert.match(ask("未命中"), /任務 0 列/);
});
test("交接欄缺失、欄數錯位與重複 ID 都要擋，封存列不影響", () => {
  const errors = backlog => checkEntryDocs({ projects, backlog, today: "2026-01-04" })
    .filter(p => p.rule === "handoff" && p.level === "error");
  assert.equal(errors(tasks).length, 0);
  for (const changed of [tasks.replace("查來源", ""), tasks.replace("點數一致", ""),
    tasks.replace("國家研究", "跨|欄"), tasks.replace("A-10", "A-1")])
    assert.equal(errors(changed).length, 1);
});
test("英文字尾 ID 不可被大寫轉換吃掉", () => {
  assert.match(resume(projects, tasks.replace("A-1 ", "A-1e "), "A-1e").join(" "), /Acceptance → 點數一致/);
});
test("大清單只輸出有界摘要", () => {
  const many = tasks.replace("| A-10", "| A-2 | 測試 | P1 | ready | " + "字".repeat(5000) + " | 查 | 驗 |\n| A-10");
  assert.ok(resume(projects, many, "ready").join("").length < 500);
});
const read = path => readFileSync(path, "utf8");
test("Codex skill 指向同名正本或明確 adapter，必要入口不可整組消失", () => {
  const skills = readdirSync(".agents/skills", { withFileTypes: true })
    .filter(d => d.isDirectory() || d.isSymbolicLink()).map(d => d.name);
  for (const name of ["wrap-up", "layer-onboarding", "weekly-audit", "blog-writing", "data-update-release"])
    assert.ok(skills.includes(name), name);
  for (const name of skills) {
    const dir = ".agents/skills/" + name;
    const adapter = dir + "/SKILL.md";
    const canonical = resolve(".claude/skills", name, "SKILL.md");
    for (const path of [adapter, canonical]) {
      const header = read(path).split(/^---\s*$/m)[1];
      assert.equal(header?.match(/^name: (.+)$/m)?.[1], name);
    }
    if (realpathSync(adapter) !== canonical) {
      const target = read(adapter).match(/Canonical instructions: `([^`]+)`/)?.[1];
      assert.ok(target, adapter);
      assert.equal(realpathSync(resolve(dir, target)), canonical);
    }
  }
});
test("兩端 SessionStart 共用可執行腳本，離線只回短路由", () => {
  const script = ".claude/memory/load-session.sh";
  for (const path of [".codex/hooks.json", ".claude/settings.json"]) {
    const hooks = JSON.parse(read(path)).hooks.SessionStart.flatMap(group => group.hooks);
    assert.ok(hooks.some(h => h.type === "command" && h.command === script), path);
  }
  const out = JSON.parse(execFileSync(resolve(script), [], { encoding: "utf8", timeout: 8000,
    env: { ...process.env, CLAUDE_PROJECT_DIR: process.cwd(), PULSE_HOOK_NO_FETCH: "1" },
  })).hookSpecificOutput;
  assert.equal(out.hookEventName, "SessionStart");
  assert.match(out.additionalContext, /npm run resume/);
  assert.match(out.additionalContext, /layer-onboarding/);
  assert.ok(out.additionalContext.length < 1800);
});

test("盤點保留停用專案、同 ID 歷史和過期無 ID 列，不把封存當現況", () => {
  const text = projects.replace("A-10 |", "— |").replace("## 已結案", [
    "| 專案 | 狀態 | 下一步 | 正本 | 最後進展 |",
    "|---|---|---|---|---|",
    "| 測試 | 停用 | B-2/3 | 文件 | 2025-12-05 |", "## 已結案",
  ].join("\n"));
  const result = inventory(text, tasks + "\n- **A-1**：舊範圍", "2026-01-04");
  assert.equal(result.projects.length, 1);
  assert.equal(result.projects[0].days, 30);
  assert.deepEqual(result.projects[0].ids, ["B-2", "B-3"]);
  assert.equal(result.deadlines[0].id, "—");
  assert.equal(result.overlaps[0].id, "A-1");
  assert.equal(result.tasks.length, 4);
});

test("平台引用、前端例外、上游不存在與同名候選分開判讀", () => {
  const links = auditLinks(["a-frontend.md"], [
    {slug:"a",text:"待補"},
    {slug:"b",text:"gis-platform/docs/handoff/b.md"},
    {slug:"c",text:"docs/handoff/c.md"},
    {slug:"d",text:"N/A：純前端元件"},
  ], ["b.md"]);
  assert.deepEqual(links.map(r => r.status), ["同名候選待確認","平台引用存在","引用不存在","沿用既有或純前端"]);
});

test("兩次實際輔助回覆誤判均被擋下，對照組正確回答可通過", () => {
  for (const run of JSON.parse(read("scripts/dev/eval/runs.json"))) {
    const reports = JSON.parse(read("scripts/dev/eval/set"+run.set+".json")).map(inspectDelivery);
    assert.deepEqual(verifyClaim(reports, run.assisted),
      run.model === "gpt-5.6-luna" ? [run.set === 1 ? 2 : 7] : []);
    assert.throws(() => verifyClaim(reports, []));
  }
});

test("缺來源、版本錯誤與未知資料線均不得自行通過", () => {
  const row = JSON.parse(read("scripts/dev/eval/set1.json"))[0];
  assert.equal(inspectDelivery({...row, source:""}).first, "S");
  assert.equal(inspectDelivery({...row, version:"r8"}).first, "R");
  assert.throws(() => inspectDelivery({...row, kind:"other"}));
  assert.throws(() => inspectDelivery({...row, evidence:[["unknown"]]}));
});

test("空白任務、錯表頭與複合 ID 重複不能靜默接手", () => {
  for (const invalid of [tasks.replace("A-10", ""), tasks.replace("A-10", "B-3"),
    tasks.replace("| ID |", "| 編號 |")]) {
    assert.throws(() => resume(projects, invalid, "B-3"), /BACKLOG/);
  }
});

test("沒有 ID、未填契約與標示禁止公開不放行", () => {
  const row = JSON.parse(read("scripts/dev/eval/set1.json"))[0];
  assert.throws(() => inspectDelivery({...row, id: ""}));
  assert.equal(inspectDelivery({...row, handoff: "?", backlink: "?"}).first, "H");
  assert.equal(inspectDelivery({...row, rights: "restricted"}).first, "S");
  assert.equal(inspectDelivery({...row, license: "禁止公開"}).first, "S");
});
