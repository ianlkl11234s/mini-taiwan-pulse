import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, copyFileSync, mkdtempSync, rmSync, writeFileSync, readFileSync, realpathSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { main, needsManifest, snapshot, ticketGate } from "./pulse.mjs";
import { resolve } from "node:path";
import { changedLayers, lineageTool } from "./lineage.mjs";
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
    env: { ...process.env, CLAUDE_PROJECT_DIR: process.cwd(), PULSE_HOOK_NO_FETCH: "1", PULSE_HOOK_NO_AGS_SYNC: "1" },
  })).hookSpecificOutput;
  assert.equal(out.hookEventName, "SessionStart");
  assert.match(out.additionalContext, /npm run resume/);
  assert.match(out.additionalContext, /npm run pulse -- start/);
  assert.match(out.additionalContext, /layer-onboarding/);
  assert.ok(out.additionalContext.length < 1800);
});

test("load-session 自動快轉：journal 有 staged 改動時不動，只有未暫存時照常快轉並保留內容", () => {
  const dir = mkdtempSync(resolve(tmpdir(), "ags-ff-"));
  const sh = (cmd) => execFileSync("bash", ["-c", cmd], { cwd: dir, encoding: "utf8" });
  const fn = read(".claude/memory/load-session.sh").match(/^ags_ff\(\) \{[\s\S]*?^\}/m)[0];
  writeFileSync(resolve(dir, "ff.sh"), `${fn}\nags_ff "$PWD" origin/main; echo "rc=$? $AGS_BLOCK"\n`);
  const id = "-c user.email=t@t -c user.name=t";
  try {
    sh([`git init -q -b main up && cd up && mkdir journal && echo "journal/*.md merge=union" > .gitattributes`,
      `echo a > journal/j.md && git add -A && git ${id} commit -qm init && cd .. && git clone -q up local`,
      `cd up && echo b >> journal/j.md && git ${id} commit -qam up && cd ../local && git fetch -q`,
      `echo c >> journal/j.md && git add journal/j.md && echo d >> journal/j.md`].join(" && "));
    assert.match(sh("cd local && bash ../ff.sh"), /rc=1 .*staged/);
    assert.equal(sh("cd local && git status --short"), "MM journal/j.md\n");
    sh("cd local && git reset -q journal/j.md");
    assert.match(sh("cd local && bash ../ff.sh"), /rc=0/);
    assert.equal(sh("cd local && git status --short && cat journal/j.md"), " M journal/j.md\na\nb\nc\nd\n");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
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

test("Codex、Antigravity 和 Claude Code 共用開工與交付指令", () => {
  assert.match(read("AGENTS.md"), /CLAUDE\.md/);
  for (const path of ["AGENTS.md", "CLAUDE.md"]) {
    for (const command of ["start", "finish"]) assert.ok(read(path).includes("npm run pulse -- " + command), path);
  }
  const scripts = JSON.parse(read("package.json")).scripts;
  assert.equal(scripts.pulse, "node scripts/dev/pulse.mjs");
  assert.match(read(".claude/hooks/manifest-guard.sh"), /npm run --silent test:manifest/);
  for (const file of scripts["test:manifest"].split(" ").slice(2)) assert.ok(read(file).length);
  assert.throws(() => main(["start", "--check", "AT"]), /npm run pulse/);
  assert.throws(() => main(["pause", "A-1", "只有進度"]), /npm run pulse/);
  assert.throws(() => main(["finish", "--skip"]), /npm run pulse/);
});

test("追蹤分支落後時查同一提交，無追蹤版本時明示未驗", () => {
  assert.equal(snapshot("local", "base", 3).ref, "base");
  assert.equal(snapshot("local", "base", 0).ref, undefined);
  assert.match(snapshot("local").label, /未驗/);
  assert.doesNotMatch(snapshot("local", "base", 0, false).label, /含本地修改/);
  assert.match(snapshot("local", "base", 0, true).label, /含本地修改/);
});

test("不同程序接手同一主題，舊交接不覆蓋任務正本，無相鄰 repo 仍可用", t => {
  const dir = mkdtempSync(resolve(tmpdir(), "pulse-handoff-"));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const run = (cmd, ...args) => execFileSync(cmd, args, {cwd:dir, encoding:"utf8"});
  const pulse = (...args) => run(process.execPath, "scripts/dev/pulse.mjs", ...args);
  for (const path of ["scripts/dev", "docs", ".claude/memory"]) mkdirSync(resolve(dir, path), {recursive:true});
  for (const file of ["pulse", "resume", "check-entry-docs", "check-doc-numbers", "lineage"]) {
    const path = "scripts/dev/" + file + ".mjs";
    copyFileSync(path, resolve(dir,path));
  }
  for (const path of ["scripts/research", "src/data"]) mkdirSync(resolve(dir, path), {recursive:true});
  copyFileSync("scripts/research/find-pulse-data.mjs", resolve(dir, "scripts/research/find-pulse-data.mjs"));
  writeFileSync(resolve(dir, "src/data/layerRegistryKeys.generated.json"), "[]");
  writeFileSync(resolve(dir,"docs/WORKFLOWS.md"), "## layer 圖層驗收\n");
  writeFileSync(resolve(dir,"docs/PROJECTS.md"), projects);
  writeFileSync(resolve(dir,".claude/memory/BACKLOG.md"), tasks);
  run("git", "init", "-q");
  run("git", "add", ".");
  run("git", "-c", "user.name=Fixture", "-c", "user.email=test@example.invalid",
    "-c", "commit.gpgSign=false", "commit", "-qm", "fixture");
  pulse("pause", "a-1", "初查", "舊交接");
  pulse("pause", "A-1", "已比對", "等待讀回");
  pulse("pause", "../A-1", "另一工作", "不可混入");
  const out = pulse("start", "layer", "A-1");
  assert.match(out, /圖層驗收/);
  assert.match(out, /等待讀回/);
  assert.match(out, /Acceptance → 點數一致/);
  assert.match(out, /無 origin\/develop/);
  assert.doesNotMatch(out, /舊交接|不可混入/);
  assert.equal(readdirSync(resolve(dir, ".claude/.cache/pulse-handoffs")).length, 2);
});

test("GIS ticket gate 阻擋缺票並傳遞環境與主題", t => {
  const dir = mkdtempSync(resolve(tmpdir(), "pulse-gate-"));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const repo = resolve(dir, "mini-taiwan-pulse"), board = resolve(dir, "pulse-board/bin");
  mkdirSync(repo, {recursive: true}); mkdirSync(board, {recursive: true});
  mkdirSync(resolve(dir, ".gis-agent-system"));
  execFileSync("git", ["init", "-q", repo]);
  writeFileSync(resolve(board, "ticket"), `import os, sys
if not os.environ.get("PULSE_TICKET") or not os.environ.get("PULSE_SESSION"):
    sys.exit(9)
open(os.path.join(os.path.dirname(__file__), "called"), "w").write("|".join(sys.argv[1:]) + "|" + os.environ["PULSE_TICKET"] + "|" + os.environ["PULSE_SESSION"])
`);
  const old = [process.env.PULSE_TICKET, process.env.PULSE_SESSION, process.env.CI];
  delete process.env.PULSE_TICKET; delete process.env.PULSE_SESSION; delete process.env.CI;
  t.after(() => ["PULSE_TICKET", "PULSE_SESSION", "CI"].forEach((key, i) => {
    if (old[i] === undefined) delete process.env[key]; else process.env[key] = old[i];
  }));
  assert.throws(() => ticketGate(repo, "start", "測試主題"), e => e.status === 9);
  const broken = resolve(dir, "broken");
  mkdirSync(broken);
  writeFileSync(resolve(broken, ".git"), "gitdir: missing\n");
  assert.throws(() => ticketGate(broken, "start", "測試主題"), /Git/);
  process.env.PULSE_TICKET = "ticket-stub"; process.env.PULSE_SESSION = "session-stub";
  execFileSync("git", ["-C", repo, "-c", "user.name=Fixture", "-c", "user.email=test@example.invalid", "-c", "commit.gpgSign=false", "commit", "--allow-empty", "-qm", "fixture"]);
  const worktree = resolve(dir, "worktree");
  execFileSync("git", ["-C", repo, "worktree", "add", "-q", "--detach", worktree]);
  ticketGate(worktree, "start", "測試主題");
  assert.equal(readFileSync(resolve(board, "called"), "utf8"), "gate|start|--topic|測試主題|ticket-stub|session-stub");
  ticketGate(repo, "finish");
  assert.match(readFileSync(resolve(board, "called"), "utf8"), /^gate\|finish\|/);
  rmSync(resolve(dir, ".gis-agent-system"), {recursive: true});
  delete process.env.PULSE_TICKET;
  assert.doesNotThrow(() => ticketGate(repo, "pause", "測試"));
});

test("圖層共用守門涵蓋國家 manifest，文件變更不觸發", () => {
  for (const file of ["data/layerManifest", "data/layerParamsSpec", "countries/at/manifest"])
    assert.ok(needsManifest(["README.md", "src/" + file + ".ts"]));
  assert.equal(needsManifest(["docs/manifest.ts"]), false);
});

test("交付缺證據時嚴格檢查結束碼非零", t => {
  const dir = mkdtempSync(resolve(tmpdir(), "pulse-delivery-"));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const file = resolve(dir, "incomplete.json");
  writeFileSync(file, JSON.stringify({id:"AT", version:"1", kind:"static", goal:"display", evidence:[]}));
  assert.throws(() => execFileSync(process.execPath, ["scripts/dev/delivery.mjs", file, "--strict"]),
    err => err.status === 1 && JSON.parse(err.stdout)[0].first === "S");
});

test("血緣：只取本次改到或新增的圖層，未改的鄰居與刪除的圖層不列", () => {
  const known = new Set(["aLayer", "bLayer", "cLayer", "dLayer"]);
  const diff = `diff --git a/x b/x
--- a/x
+++ b/x
@@ -1,9 +1,9 @@ const M = {
   aLayer: { zh: "甲",
     icon: X,
   },
   bLayer: {
-    icon: X,
+    icon: Y,
   },
+  cLayer: { zh: "丙" },
-  gone: { zh: "刪" },
   dLayer: { zh: "丁" },`;
  assert.deepEqual(changedLayers(diff, known), ["bLayer", "cLayer"]);
});
test("一行一個圖層的來源表：只改後面那層，不連前一個沒動的鄰居一起算", () => {
  const known = new Set(["aLayer", "bLayer"]);
  const diff = `diff --git a/x b/x
--- a/x
+++ b/x
@@ -1,4 +1,4 @@ export const INFO = {
   aLayer: { zh: "甲", source: "S" },
-  bLayer: { zh: "乙", source: "old" },
+  bLayer: { zh: "乙", source: "new" },
 };`;
  assert.deepEqual(changedLayers(diff, known), ["bLayer"]);
});
test("血緣工具不存在時要講明未驗，不可當成通過", () => {
  const dir = mkdtempSync(resolve(tmpdir(), "lineage-"));
  assert.match(lineageTool(dir).reason, /還沒有/);
  assert.match(lineageTool(null).reason, /找不到/);
  rmSync(dir, { recursive: true });
});
