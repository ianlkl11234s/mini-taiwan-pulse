// 唯讀盤點，從 PROJECTS、BACKLOG 與兩端 handoff 重建，無第二份待辦。
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { BACKLOG_PATH, PROJECTS_PATH, parseBacklog, checkEntryDocs, taipeiToday, extractIds } from "./check-entry-docs.mjs";

const root = resolve(fileURLToPath(new URL("../../", import.meta.url)));
const git = (cwd, ...args) => execFileSync("git", ["-C", cwd, ...args], { encoding: "utf8" }).trim();
const split = line => line.trim().slice(1, -1).split("|").map(x => x.trim());
const count = (rows, key) => {
  const result = new Map();
  for (const row of rows) result.set(row[key], (result.get(row[key]) ?? 0) + 1);
  return Object.fromEntries(result);
};

export function inventory(projects, backlog, today = taipeiToday()) {
  const { open, closed, rows } = parseBacklog(backlog);
  const tasks = rows.map(r => {
    const get = key => r.cells[r.header.indexOf(key)];
    return { line:r.line, id:r.id, state:get("State").replaceAll("`",""), priority:get("Pri"),
      item:get("Item"), next:get("Next action / blocker"), acceptance:get("Acceptance") };
  });
  const lines = projects.split("\n");
  const problems = checkEntryDocs({projects, backlog, today});
  const invalid = problems.find(p => p.rule === "handoff");
  if (invalid) throw Error("BACKLOG L" + invalid.line + " " + invalid.message);
  const deadlines = problems.filter(p => p.rule === "deadline").map(p => {
    const [date, task, owner, id] = split(lines[p.line-1]);
    return {line:p.line, date, task, owner, id};
  });
  const list = [];
  let header;
  for (const [i, line] of lines.entries()) {
    if (line.startsWith("## 已結案")) break;
    if (!line.startsWith("|")) { header = undefined; continue; }
    const cells = split(line);
    if (!header) { header = cells; continue; }
    if (header[0] !== "專案" || /^[-:]+$/.test(cells[0])) continue;
    if (cells.length !== header.length) throw Error("PROJECTS 欄位錯位 L" + (i+1));
    const get = key => cells[header.indexOf(key)];
    const date = get("最後進展");
    const days = /^\d{4}-\d{2}-\d{2}$/.test(date) ? (Date.parse(today)-Date.parse(date))/86400000 : null;
    const ids = [...new Set(extractIds(get("下一步")+" "+get("正本")).filter(id => open.has(id)))];
    list.push({line:i+1,name:cells[0],state:get("狀態"),date,days,next:get("下一步"),ids});
  }
  if (!list.length || !tasks.length) throw Error("找不到專案或任務表，請確認表頭");
  const overlaps = [...open.keys()].filter(id => closed.has(id)).map(id => ({id,open:open.get(id),closed:closed.get(id)}));
  return {today,projectCounts:count(list,"state"),taskCounts:count(tasks,"state"),projects:list,tasks,deadlines,overlaps};
}

// 非標準交接要明寫 machine-readable contract；不可只因提到 repo 名稱就視為有效。
// 格式：<!-- portfolio-contract: frontend | analytics:docs/path | platform:migrations/path -->
export function auditLinks(upstream, files, platform = [], sources = {}) {
  const names = new Set(upstream);
  return files.map(({slug,text}) => {
    const marker = text.match(/<!--\s*portfolio-contract:\s*([^>]+?)\s*-->/)?.[1]
      ?.split("|").map(s => s.trim()).filter(Boolean) ?? [];
    const contracts = marker.filter(s => s !== "frontend" && s !== "pending").map(s => {
      const i = s.indexOf(":"); return i > 0 ? {repo:s.slice(0,i),path:s.slice(i+1)} : {repo:"",path:s};
    });
    const invalidContracts = contracts.filter(({repo,path}) => !Object.hasOwn(sources,repo) || !sources[repo].includes(path))
      .map(({repo,path}) => (repo ? repo+":" : "")+path);
    const platformRefs = [...text.matchAll(/gis-platform\/docs\/handoff\/([\w.-]+\.md)\b/g)].map(m => m[1]);
    text = text.replace(/gis-platform\/docs\/handoff\/[\w.-]+\.md/g, "");
    const refs = [...new Set([...text.matchAll(/docs\/handoff\/([\w.-]+\.md)\b/g)].map(m => m[1]))];
    const missing = refs.filter(path => !names.has(path));
    missing.push(...platformRefs.filter(path => !platform.includes(path)).map(p => "gis-platform/" + p));
    const candidates = [slug+".md",slug+"-frontend.md"].filter(p => names.has(p));
    const status = missing.length ? "引用不存在" : invalidContracts.length || marker.includes("pending") ? "非標準契約待確認" : refs.length ? "已找到引用" :
      platformRefs.length ? "平台引用存在" :
      marker.includes("frontend") ? "純前端或本地資產" :
      contracts.length ? "非標準引用路徑存在" :
      /N\/A：純前端|N\/A：既有|無上游新契約|純前端內部重構|純視覺實驗|無上游 handoff/.test(text) ? "沿用既有或純前端" :
      candidates.length ? "同名候選待確認" : "未找到標準引用";
    return {slug,status,refs,platformRefs,missing,candidates,contracts,invalidContracts};
  });
}

function handoffs() {
  const gis = dirname(dirname(git(root,"rev-parse","--path-format=absolute","--git-common-dir")));
  const analytics = join(gis,"taipei-gis-analytics");
  const sha = git(analytics,"rev-parse","--verify","origin/master^{commit}");
  const upstream = git(analytics,"ls-tree","--name-only",sha+":docs/handoff").split("\n");
  const files = git(root,"ls-files","--","docs/features/*/handoff.md").split("\n")
    .filter(p => /^docs\/features\/[^/]+\/handoff.md$/.test(p) && !p.includes("/_TEMPLATE/"))
    .map(p => ({slug:p.split("/")[2],text:readFileSync(join(root,p),"utf8")}));
  const platform = join(gis, "gis-platform");
  const platformSha = git(platform, "rev-parse", "--verify", "origin/main^{commit}");
  // Do not enumerate an entire analytics checkout: its tree exceeds execSync's default buffer.
  const platformFiles = git(platform, "ls-tree", "--name-only", platformSha+":docs/handoff").split("\n");
  const contracts = auditLinks(upstream, files, platformFiles).flatMap(l => l.contracts);
  const tracked = (name, dir, ref) => {
    const paths = contracts.filter(c => c.repo === name).map(c => c.path)
      .filter(p => /^[a-zA-Z0-9_./-]+$/.test(p) && !p.startsWith("/") && !p.split("/").includes(".."));
    if (!paths.length) return [];
    return git(dir, "--literal-pathspecs", "ls-tree", "--name-only", "-r", ref, "--", ...paths).split("\n");
  };
  const links = auditLinks(upstream, files, platformFiles, {
    analytics:tracked("analytics",analytics,sha), platform:tracked("platform",platform,platformSha),
  });
  return {analytics:sha,platform:platformSha,linkCounts:count(links,"status"),links};
}

const short = s => s.length > 90 ? s.slice(0,90)+"…" : s;
export function report(data, full) {
  const {today,projects,tasks,deadlines,overlaps,links} = data;
  const stale = projects.filter(p => /^[🟡🔵]/u.test(p.state) && p.days >= 30);
  const lines = ["# Pulse 專案盤點 · "+today, "",
    "依文件記錄，日期久只代表需複核。專案與任務分開計數。來源為 mini 工作目錄 "+data.mini+" 加本地修改，analytics "+data.analytics+"，gis-platform "+data.platform+"。", "",
    "專案 "+projects.length+" 列 "+JSON.stringify(data.projectCounts), "",
    "未關閉任務 "+tasks.length+" 列 "+JSON.stringify(data.taskCounts), "",
    "交接 "+links.length+" 份 "+JSON.stringify(data.linkCounts)+"。只查引用檔名，不代表內容或部署已驗證。", "",
    "## 進行或待決且至少 30 天未更新（"+stale.length+"）", "",
    ...stale.map(p => "- L"+p.line+" "+p.name+" · "+p.date),
    "", "## 過期未註結果（"+deadlines.length+"）", "",
    ...deadlines.map(d => "- PROJECTS L"+d.line+" "+d.date+" "+d.id+" "+d.owner+" · "+short(d.task)),
    "", "## 開放與歷史同 ID（需核對範圍）", "",
    ...overlaps.map(r => "- "+r.id+" BACKLOG L"+r.open+" / L"+r.closed),
    "", "## 交接需確認（部分採 catalog、migration 或研究文件）", "",
    ...links.filter(r => ["未找到標準引用","引用不存在","同名候選待確認","非標準契約待確認"].includes(r.status)).map(r => "- "+r.slug+" · "+r.status+" "+[...r.missing,...r.invalidContracts,...r.candidates].join(", "))];
  if (full) lines.push("", "## 全部交接", "",
    ...links.map(l => "- "+l.slug+" · "+l.status+" "+[...l.refs,...l.platformRefs,...l.contracts.map(c=>c.repo+":"+c.path)].join(", ")),
    "", "## 全部專案", "",
    ...projects.map(p => "- L"+p.line+" "+p.state+" "+p.name+" · "+p.date+" · "+short(p.next)),
    "", "## 全部任務（按狀態）", "",
    ...Object.keys(data.taskCounts).flatMap(state => ["", "### "+state, "",
      ...tasks.filter(r => r.state===state).map(r => "- L"+r.line+" "+r.id+" "+r.priority+" · "+short(r.item)+" → "+short(r.next))]));
  return lines.join("\n");
}
if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  const read = p => readFileSync(join(root,p),"utf8");
  const data = {mini:git(root,"rev-parse","HEAD"),...inventory(read(PROJECTS_PATH),read(BACKLOG_PATH)),...handoffs()};
  console.log(process.argv.includes("--json") ? JSON.stringify(data) : report(data,process.argv.includes("--full")));
}
