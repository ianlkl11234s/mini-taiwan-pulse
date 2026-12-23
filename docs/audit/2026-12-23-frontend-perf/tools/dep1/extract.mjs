// 從已下載的 mapbox-gl-dev.js 抽出指定函式／方法原文（只讀 pkgs/）。
// 用法：node extract.mjs <版本,版本> <名稱,名稱> [最多行數]
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "pkgs");
const [versions, names, max = "60"] = process.argv.slice(2);
for (const v of versions.split(",")) {
  const lines = readFileSync(join(root, `mapbox-gl-${v}`, "dist", "mapbox-gl-dev.js"), "utf8").split("\n");
  for (const n of names.split(",")) {
    const re = new RegExp(`^(\\s*)(static |async |function |async function |const |class )*${n.replace("$", "\\$")}( = |\\(| extends | \\{).*$`);
    lines.forEach((l, i) => {
      const m = re.exec(l);
      if (!m || !/[{(]\s*$|=>|\{.*\}$/.test(l)) return;
      let j = i;
      while (j < lines.length - 1 && j - i < Number(max) && !(j > i && lines[j].startsWith(`${m[1]}}`))) j++;
      console.log(`\n### ${v} ${n} @${i + 1}\n` + lines.slice(i, j + 1).map((x) => x.slice(0, 220)).join("\n"));
    });
  }
}
