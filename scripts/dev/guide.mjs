import {execFileSync} from "node:child_process";
import {readFileSync, existsSync} from "node:fs";
import {dirname, join, resolve} from "node:path";
import {fileURLToPath} from "node:url";

const root = resolve(fileURLToPath(new URL("../../",import.meta.url)));
const text = readFileSync(join(root,"docs/WORKFLOWS.md"),"utf8");
const sections = text.split(/^## /m).slice(1);
const arg = process.argv[2];
const git = (cwd,...args) => execFileSync("git",["-C",cwd,...args],{encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trim();
if (arg === "--check" || arg === "--local") {
  const base = dirname(dirname(git(root,"rev-parse","--path-format=absolute","--git-common-dir")));
  const repos = {analytics:"taipei-gis-analytics",ops:".gis-agent-system"};
  let checked = 0;
  for (const [,repo,path] of text.matchAll(/^- (\w+) `([^`]+)`/gm)) {
    if (arg === "--local" && repo !== "mini") continue;
    if (repo === "mini") {
      if (!existsSync(join(root,path))) throw Error("mini 找不到 "+path);
    } else {
      if (!repos[repo]) throw Error("無此 repo "+repo);
      try { git(join(base,repos[repo]),"cat-file","-e","origin/master:"+path); }
      catch { throw Error("無法核對 "+repo+" origin/master:"+path); }
    }
    checked++;
  }
  if (!checked) throw Error("未找到索引");
  console.log("已核對 "+checked+" 個入口（僅路徑）");
} else if (!arg) {
  console.log("npm run guide -- <代號>　｜　完整指南 docs/WORKFLOWS.md");
  for (const section of sections) console.log(section.split("\n")[0]);
} else {
  const selected = sections.find(s => s.startsWith(arg+" "));
  if (!selected) throw Error("無此代號，請先執行 npm run guide");
  console.log(selected.trim());
}
