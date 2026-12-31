// Delegate the GIS ticket check to the shared CLI. No implicit release.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { resume, workspace } from "./resume.mjs";
import { changedNow, checkLineage, knownLayers, showLineage } from "./lineage.mjs";
import { BACKLOG_PATH, PROJECTS_PATH } from "./check-entry-docs.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const git = (...args) => execFileSync("git", args, {
  cwd: root, encoding: "utf8", maxBuffer: 16 << 20, stdio: ["ignore","pipe","pipe"],
}).trimEnd();
const run = (cmd, ...args) => execFileSync(cmd, args, { cwd: root, stdio: "inherit" });
const node = (script, ...args) => run(process.execPath, "scripts/dev/" + script + ".mjs", ...args);
const read = path => readFileSync(join(root, path), "utf8");
const usage = `npm run pulse -- start <方法> "<ID 或主題>"
npm run pulse -- pause "<同一 ID 或主題>" "<進度及證據位置>" "<阻礙及下一步>"
npm run pulse -- due | portfolio | finish [交付清單.json]
方法見 npm run guide，一般開發用 dev。只在 pause 寫入本地交接。`;

export function snapshot(head, base, behind, dirty) {
  if (!base) return { label: "工作目錄（無 origin/develop，遠端狀態未驗）" };
  if (behind) return { ref: base, label: "origin/develop@" + base.slice(0,9) + "（另核對本地差異）" };
  return { label: "工作目錄@" + head.slice(0,9) + (dirty ? " 含本地修改" : "") };
}

function current(dirty) {
  const head = git("rev-parse", "HEAD");
  let base;
  try { base = git("rev-parse", "--verify", "origin/develop^{commit}"); }
  catch { return snapshot(head); }
  return snapshot(head, base, Number(git("rev-list", "--count", head + ".." + base)), dirty);
}

// The common Git directory points to the primary clone even from a worktree.
export function ticketGate(repo, action, topic) {
  if (process.env.CI === "true") return;
  let common;
  try {
    common = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"],
      { cwd: repo, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  } catch {
    if (existsSync(join(repo, ".git")) || existsSync(join(repo, "..", ".gis-agent-system"))) {
      throw Error("無法確認 Git 工作樹，暫停開發。請檢查 Git 與工作樹登記。");
    }
    return;
  }
  const gis = dirname(dirname(common));
  if (!existsSync(join(gis, ".gis-agent-system"))) return;
  const ticket = join(gis, "pulse-board", "bin", "ticket");
  const args = [ticket, "gate", action];
  if (topic) args.push("--topic", topic);
  execFileSync("python3", args, { cwd: repo, stdio: "inherit" });
}

// Local handoff only. Never use user input as a path or load a whole conversation.
function checkpoint(dir, topic, entry) {
  const key = createHash("sha256").update(topic.trim().normalize().toLowerCase()).digest("hex");
  const path = join(dir, key + ".json");
  if (entry) {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const tmp = path + "." + process.pid;
    writeFileSync(tmp, JSON.stringify(entry), { flag: "wx", mode: 0o600 });
    renameSync(tmp, path);
    return;
  }
  try { return JSON.parse(readFileSync(path, "utf8")); }
  catch (err) { if (err.code !== "ENOENT") throw err; }
}

function matches(topic, ref) {
  const args = ["grep", "-ilF", "-e", topic, ...(ref ? [ref] : []), "--",
    "docs/features", "docs/LESSONS.md", ".claude/pitfalls", ".claude/memory/README.md", "src/countries"];
  try { return git(...args).split("\n").slice(0,8).map(p => p.replace(/^\w{40}:/, "")); }
  catch (err) { if (err.status === 1) return []; throw err; }
}

export function needsManifest(paths) {
  return paths.some(p => /^src\/(data\/(layerManifest|layerParamsSpec)|countries\/[^/]+\/manifest)\.ts$/.test(p));
}

function finish(file) {
  const paths = git("diff", "--name-only", "--no-renames", "-z", "HEAD", "--").split("\0")
    .concat(git("ls-files", "--others", "--exclude-standard", "-z").split("\0"));
  if (git("branch", "-r", "--list", "origin/develop")) {
    paths.push(...git("diff", "--name-only", "--no-renames", "-z", "origin/develop...HEAD").split("\0"));
  } else console.warn("無 origin/develop，僅檢查工作目錄變更。");
  console.log("本地驗收", git("rev-parse", "--short", "HEAD"), git("status", "--short", "--branch").split("\n")[0]);
  run("git", "diff", "--check", "HEAD");
  run("npm", "run", "check:harness");
  run("npm", "run", "check:entry-docs");
  if (needsManifest(paths)) run("npm", "run", "test:manifest");
  checkLineage(changedNow());
  if (file) node("delivery", file, "--strict");
  console.log("本地檢查通過。另列任務專項測試、未驗項目、證據與下一步。提交前跑 npm run verify。未查 CI、瀏覽器或部署，未關單。");
}

export function main([action, ...args]) {
  if (!action || action === "--help") return console.log(usage);
  if (args.some(s => !s.trim() || /[\x00-\x1f]/.test(s) || s.length > 500)) throw Error(usage);
  if (action === "finish" && args.length <= 1 && !args[0]?.startsWith("-")) {
    ticketGate(root, "finish");
    return finish(args[0]);
  }
  if (action === "portfolio" && !args.length) return node("portfolio");
  const due = action === "due" && !args.length;
  const pause = action === "pause" && args.length === 3;
  if (!due && !pause && !(action === "start" && args.length === 2)) throw Error(usage);
  const topic = due ? "--due" : args[pause ? 0 : 1].trim();
  if (!due && (topic.startsWith("--") || (!pause && args[0].startsWith("--")))) throw Error(usage);
  if (pause || (action === "start" && !["search", "lineage"].includes(args[0]))) {
    ticketGate(root, action, topic);
  }
  const dir = join(root, ".claude/.cache/pulse-handoffs");
  if (pause) {
    checkpoint(dir, topic, { time: new Date().toISOString(), head: git("rev-parse","HEAD"), evidence: args[1], next: args[2] });
    return console.log("已記錄此工作樹的最近交接，未修改任務正本。");
  }
  const status = due ? [] : git("status", "--short", "--branch").split("\n");
  const {ref, label} = current(status.length > 1);
  const source = path => ref ? git("show", ref + ":" + path) : read(path);
  if (!due) {
    const method = args[0];
    const guide = source("docs/WORKFLOWS.md").split(/^## /m).slice(1).find(s => s.startsWith(method + " "));
    if (!guide && method !== "dev") throw Error(usage);
    console.log(workspace(root).join("\n"));
    console.log(status.slice(0,10).join("\n"));
    console.log(guide ?? "一般開發依 CLAUDE.md，先找現有實作及對應測試。");
    showLineage(topic, knownLayers());
    const last = checkpoint(dir, topic);
    if (last) console.log("上次本機交接（歷史線索，須核實）", JSON.stringify(last));
    const hits = matches(topic, ref);
    console.log(label, "相關檔案（最多八筆）", hits.join("、") || "無字面命中，換同義詞查核");
  }
  console.log([label, ...resume(source(PROJECTS_PATH), source(BACKLOG_PATH), topic)].join("\n"));
  if (!due) console.log("先核實是否已完成、可重用及驗收條件。中斷用 pause，交付前用 npm run pulse -- finish。");
}

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  try { main(process.argv.slice(2)); }
  catch (err) { console.error(err.message); process.exitCode = 1; }
}
