// 唯讀。沿用入口檢查的 ID、封存界線、期限與台北日期規則。
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { BACKLOG_PATH, PROJECTS_PATH, STATE_WHITELIST, checkEntryDocs, extractIds, parseBacklog, taipeiToday } from "./check-entry-docs.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const git = (cwd, ...args) => execFileSync("git", ["-C", cwd, ...args], {
  encoding: "utf8", maxBuffer: 16 << 20, stdio: ["ignore", "pipe", "pipe"],
}).trimEnd();
const clip = (s, limit = 120) => s.length > limit ? s.slice(0, limit) + "…" : s;
const field = (row, key) => row.cells[row.header.indexOf(key)] ?? "";
const location = (row) => BACKLOG_PATH + ":" + row.line;

export function resume(projects, backlog, query, today = taipeiToday()) {
  const { open, closed, rows } = parseBacklog(backlog);
  const lines = projects.split("\n");
  const problems = checkEntryDocs({ projects, backlog, today });
  const invalid = problems.find(p => p.rule === "handoff");
  if (invalid) throw Error("BACKLOG L" + invalid.line + " " + invalid.message);
  const due = problems.filter(p => p.rule === "deadline");
  const state = r => field(r, "State").replaceAll("`", "");
  const brief = r => [r.id, field(r, "Pri"), state(r), clip(field(r, "Item"), 66), location(r)].join(" ");
  if (!query) return [
    "未關閉 " + rows.length + " 列（含 merged），過期未註結果 " + due.length + " 列，台北 " + today,
    STATE_WHITELIST.map(s => s + " " + rows.filter(r => state(r) === s).length).join(" / "),
    "npm run resume -- <ID、關鍵字、State、--due 或 --workspace>；完整清單用 npm run portfolio -- --full。",
  ];
  if (query === "--due") return ["過期未註結果 " + due.length + " 列", ...due.map(p => {
    const [, date, task, owner, id] = lines[p.line - 1].split("|").map(s => s.trim());
    return [date, id, owner, clip(task, 65), PROJECTS_PATH + ":" + p.line].join(" ");
  })];
  const upper = query.toUpperCase();
  const id = [open, closed].map(index => index.has(query) ? query :
    [...index.keys()].find(key => key.toUpperCase() === upper)).find(Boolean) ?? upper;
  const row = rows.find(r => r.line === open.get(id));
  if (!row && closed.has(id)) return ["已關閉，先查 " + BACKLOG_PATH + ":" + closed.get(id)];
  const result = [];
  if (row) {
    result.push(brief(row), ...["Item", "Next action / blocker", "Acceptance"].map(k =>
      k + " → " + (clip(field(row, k), 420) || "缺欄，查正本")));
  } else {
    const byState = STATE_WHITELIST.includes(query);
    const hits = rows.filter(r => byState ? state(r) === query : r.raw.toUpperCase().includes(upper));
    result.push("任務 " + hits.length + " 列（最多顯示 10 列）", ...hits.slice(0, 10).map(brief));
    if (byState) return result;
  }
  const related = [];
  for (const [i, line] of lines.entries()) {
    if (/^## 已結案/.test(line)) break;
    if (!line.startsWith("|")) continue;
    if (row ? !extractIds(line).includes(id) && !line.split(/[^a-zA-Z0-9-]+/).includes(id) : !line.toUpperCase().includes(upper)) continue;
    const cells = line.split("|").map(s => s.trim());
    const results = line.match(/〔結果 [^〕]+〕/g);
    const summary = results ? "已記結果 " + results.at(-1)
      : due.some(p => p.line === i + 1) ? "逾期 " + cells[2] : cells[5] || cells[2];
    related.push(PROJECTS_PATH + ":" + (i + 1) + " " + clip(cells[1], 45) + " → " + clip(summary, results ? 320 : 170));
  }
  return [...result, "相關專案／期限 " + related.length + " 列（最多顯示 6 列，衝突先查正本）", ...related.slice(0, 6)];
}

const repos = {
  "mini-taiwan-pulse": ["develop", ".claude/skills/layer-onboarding/SKILL.md"],
  "taipei-gis-analytics": ["master", ...["catalog-search", "country-opendata-scout", "pulse-layer-release", "gis-data-onboard"].map(s => ".claude/skills/" + s + "/SKILL.md")],
  "pulse-data": ["main", "CLAUDE.md"],
  "gis-platform": ["main", "AGENTS.md", ".claude/CLAUDE.md"],
  "data-collectors": ["main", "AGENTS.md", ".claude/CLAUDE.md"],
  ".gis-agent-system": ["master", "decisions/0026-pulse-architecture-and-data-placement.md"],
};

export function workspace(cwd) {
  const gis = dirname(dirname(git(cwd, "rev-parse", "--path-format=absolute", "--git-common-dir")));
  const report = ["本機追蹤分支快照，未 fetch。落後時按列出的路徑與 ref 用 git -C <路徑> show <ref>:<檔案>。"];
  for (const [name, [branch, ...paths]] of Object.entries(repos)) {
    let dir = name === "mini-taiwan-pulse" ? resolve(cwd) : join(gis, name);
    const sibling = resolve(cwd, "..", name);
    // 同一組 worktree 優先，但不能誤用剛好同名的其他 repo。
    if (dir !== sibling && existsSync(join(sibling, ".git"))) {
      const common = path => git(path, "rev-parse", "--path-format=absolute", "--git-common-dir");
      try {
        if (common(dir) === common(sibling)) dir = sibling;
      } catch { /* 回到既有主目錄，仍由下方檢查版本。 */ }
    }
    const ref = "origin/" + branch;
    try {
      if (git(dir, "rev-parse", "--show-prefix")) throw Error();
      const sha = git(dir, "rev-parse", "--verify", ref + "^{commit}");
      const [ahead, behind] = git(dir, "rev-list", "--left-right", "--count", "HEAD..." + sha).split(/\s+/);
      report.push(dir + " " + ref + "@" + sha.slice(0, 9) + " 領先 " + ahead + " 落後 " + behind);
      for (const path of paths) {
        try { git(dir, "cat-file", "-e", sha + ":" + path); }
        catch { report.push("缺少入口 " + path); }
      }
    } catch { report.push(dir + " " + ref + " 無法核對"); }
  }
  return report;
}

function main() {
  const query = process.argv.slice(2).join(" ").trim();
  if (query === "--workspace") return workspace(root);
  let ref;
  if (query === "--base" || query.startsWith("--base ")) {
    ref = git(root, "rev-parse", "--verify", "origin/develop^{commit}");
  }
  const read = path => ref ? git(root, "show", ref + ":" + path) : readFileSync(join(root, path), "utf8");
  return [ref ? "origin/develop@" + ref.slice(0, 9) : "工作目錄 " + root,
    ...resume(read(PROJECTS_PATH), read(BACKLOG_PATH), ref ? query.slice(6).trim() : query)];
}
if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) console.log(main().join("\n"));
