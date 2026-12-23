// 圖層血緣入口：查上下游、檢查本次動到的圖層。規則正本在 pulse-data scripts/lineage.py（登記簿是唯一總表），這裡只負責呼叫。
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { findPulseDataRoot } from "../research/find-pulse-data.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const git = (cwd, ...args) => execFileSync("git", ["-C", cwd, ...args], { encoding: "utf8", maxBuffer: 64 << 20, stdio: ["ignore", "pipe", "pipe"] }).trim();
const KEYS = "src/data/layerRegistryKeys.generated.json";
const WATCHED = ["src/data/layerManifest.ts", "src/data/layerSourceInfo.data.ts", "src/countries/*/manifest.ts", "src/countries/*/sourceInfo.ts"];

/** 從 manifest 的 diff 取出本次新增或改到的圖層 key（刪掉的圖層不列）。 */
export function changedLayers(diff, known) {
  const keys = new Set();
  let current;
  for (const line of diff.split("\n")) {
    if (line.startsWith("+++") || line.startsWith("---")) continue;
    if (line.startsWith("@@") || line.startsWith("diff ")) { current = line.match(/@@.*@@\s+(\w+):\s*\{/)?.[1]; }
    const key = line.match(/^[ +-]\s+(\w+):\s*\{/)?.[1];
    if (key && known.has(key)) current = key;
    if (/^[+-]/.test(line) && current && known.has(current)) keys.add(current);
  }
  return [...keys].sort();
}

/** 血緣工具所在：找不到或版本太舊時回傳原因，不可當成通過。 */
export function lineageTool(dir = findPulseDataRoot(root)) {
  if (!dir) return { reason: "找不到 pulse-data（隔壁或 PULSE_DATA_ROOT）" };
  const script = join(dir, "scripts/lineage.py");
  if (!existsSync(script)) return { reason: `${dir} 的版本還沒有 scripts/lineage.py，請更新或設 PULSE_DATA_ROOT` };
  let behind = 0;
  try { behind = Number(git(dir, "rev-list", "--count", "HEAD..origin/main")); } catch { behind = NaN; }
  return { script, behind };
}

const call = (tool, ...args) => spawnSync("python3", [tool.script, ...args], { stdio: "inherit" }).status ?? 1;

/** 開工用：主題剛好是圖層 key 時，印上游、程式、授權與會影響的圖層。 */
export function showLineage(topic, known) {
  if (!known.has(topic)) return;
  const tool = lineageTool();
  if (tool.reason) return console.log("血緣未查：" + tool.reason);
  call(tool, "show", topic);
}

/** 交付用：動到的圖層要查得到來源、程式與授權。登記簿落後 origin/main 時只警告，避免舊資料誤擋。 */
export function checkLineage(layers) {
  if (!layers.length) return console.log("血緣：本次沒有動到圖層登記。");
  const tool = lineageTool();
  if (tool.reason) return console.warn(`血緣未驗（${layers.length} 層）：${tool.reason}`);
  if (call(tool, "check", "--layers", layers.join(",")) === 0) return;
  if (tool.behind !== 0) return console.warn("血緣有缺口，但本機 pulse-data 落後或無法比對 origin/main：更新後再跑一次才算數。");
  throw Error("血緣有缺口：到 pulse-data registry 補來源、程式或授權（見 registry/README.md「資料血緣與可否商用」）");
}

const keysOf = text => new Set(JSON.parse(text).map(row => row.key));
export const knownLayers = () => keysOf(readFileSync(join(root, KEYS), "utf8"));

/** 本次動到的圖層：新增的看精確圖層清單，改到的看 manifest／來源表的 diff。 */
export function changedNow() {
  const base = git(root, "branch", "-r", "--list", "origin/develop") ? git(root, "merge-base", "origin/develop", "HEAD") : "HEAD";
  const known = knownLayers();
  const before = keysOf(git(root, "show", `${base}:${KEYS}`));
  const edited = changedLayers(git(root, "diff", "-U40", base, "--", ...WATCHED), known);
  return [...new Set([...edited, ...[...known].filter(k => !before.has(k))])].sort();
}

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  try {
    const [action, key] = process.argv.slice(2);
    if (action === "--changed") checkLineage(changedNow());
    else if (action && !key) {
      const tool = lineageTool();
      if (tool.reason) throw Error(tool.reason);
      process.exitCode = call(tool, "show", action);
    } else throw Error("npm run lineage -- <圖層 key｜資料 id｜倉庫表>　或　npm run lineage -- --changed");
  } catch (err) { console.error(err.message); process.exitCode = 1; }
}
