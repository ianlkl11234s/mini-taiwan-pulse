import {execFileSync} from "node:child_process";
import {mkdirSync, readFileSync, renameSync, writeFileSync} from "node:fs";
import {homedir} from "node:os";
import {join, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {workspace} from "./resume.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = name => readFileSync(join(root,"scripts/dev",name),"utf8");
export function render(template, data) {
  return template.replace("/*SNAPSHOT*/", () => JSON.stringify(data).replaceAll("<","\\u003c"));
}

export function scores(run) {
  const summary = {};
  for (const mode of ["plain","assisted"]) {
    const rows = run.rows.filter(r => r.mode === mode);
    if (rows.length !== 2 || ![1,2].every(s => rows.some(r => r.set === s)) ||
        rows.some(r => !Number.isInteger(r.correct) || r.total !== 12 || r.correct < 0 || r.correct > r.total)) return null;
    summary[mode] = rows.reduce((n,r) => n + r.correct,0);
  }
  return summary;
}

function snapshot(remote) {
  const data = JSON.parse(execFileSync(process.execPath, ["scripts/dev/portfolio.mjs","--json"],
    {cwd:root,encoding:"utf8",maxBuffer:16<<20}));
  data.workspace = workspace(root).slice(1).map(line => line.replace(/^.*\/([^/]+) (origin\/.*)$/, "$1 $2"));
  data.time = new Date().toISOString();
  if (remote) {
    try {
      const code = read("dashboard-vm.py").replaceAll("'", "'\\''");
      const result = execFileSync(join(homedir(),".local/bin/delegate"),["ssh","python3 -c '" + code + "'"],
        {timeout:30000,stdio:["ignore","pipe","pipe"],encoding:"utf8"});
      data.vm = JSON.parse(result.trim().split("\n").at(-1));
      for (const run of data.vm.runs) run.summary = scores(run);
    } catch {
      data.vm = null;
      console.error("VM 資料讀取失敗，保留本機盤點並標示未驗。");
      process.exitCode = 1;
    }
  }
  return data;
}

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args[0] === "--help") { console.log("npm run dashboard [-- --vm]"); process.exit(0); }
  if (args.length && (args.length !== 1 || args[0] !== "--vm")) throw Error("npm run dashboard [-- --vm]");
  const dir = join(root,".claude/.cache");
  const path = join(dir,"pulse-dashboard.html");
  const page = render(read("dashboard.html"), snapshot(args.includes("--vm")));
  mkdirSync(dir,{recursive:true});
  const tmp = path+"."+process.pid;
  writeFileSync(tmp,page,{mode:0o600,flag:"wx"});
  renameSync(tmp,path);
  console.log(path);
}
