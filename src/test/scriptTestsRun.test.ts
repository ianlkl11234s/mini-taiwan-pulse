import { execFileSync } from "node:child_process";
import { globSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { TEST_INCLUDE } from "../../vitest.shared";

// src 以外的測試檔（腳本、部署、後端）也要有指令在跑：曾有 34 個檔沒有任何指令或 CI 執行，壞了沒人知道（pulse-board #410）。
// src 底下由 testFilesIncluded.test.ts 檢查。

const TEST_FILE = /\.(?:test|spec)\.[cm]?[jt]sx?$|(?:^|\/)test[-_][^/]*\.(?:py|sh|[cm]?js|ts)$|_test\.py$/;

/** 刻意不跑的測試檔與原因；修好或移除後要從這裡刪掉 */
const NOT_RUN: Record<string, string> = {
  "scripts/statistics/test_a2_statistics.py": "程式寫死的本機來源資料夾已不存在，跑不起來",
  "scripts/statistics/test_area_comparisons.py": "程式寫死的本機來源資料夾已不存在，跑不起來",
  "scripts/statistics/test_bundle_validation.py": "一次性驗收；要核對的本機產物已不存在，永遠略過",
  "scripts/poc/test_setup_gfw_v4_browser_aliases.py": "GFW v4 試作的本機連結工具，正式站不使用",
};

/** 指令裡提到的檔案（含萬用字元） */
function filesInCommands(commands: string, cwd = "."): string[] {
  return [...commands.matchAll(/[\w.@/*[\]-]+\.(?:[cm]?[jt]sx?|py|sh)\b/g)]
    .flatMap(([token]) => globSync(token, { cwd }))
    .map((file) => path.posix.join(cwd, file.split(path.sep).join("/")));
}

function uncovered(files: string[], covered: Iterable<string>): string[] {
  const run = new Set(covered);
  return files.filter((file) => TEST_FILE.test(file) && !file.startsWith("src/") && !run.has(file)).sort();
}

const scriptsOf = (file: string) => (JSON.parse(readFileSync(file, "utf8")) as { scripts: Record<string, string> }).scripts;
const checks = Object.entries(scriptsOf("package.json")).filter(([name]) => name.startsWith("check:")).map(([, command]) => command).join("\n");
// workflow 只看 run 的內容，註解提到檔名不算
const workflows = globSync(".github/workflows/*.yml").map((file) => readFileSync(file, "utf8").replace(/^\s*#.*$/gm, "")).join("\n");
const covered = [
  ...filesInCommands(checks),
  ...filesInCommands(workflows),
  ...filesInCommands(scriptsOf("server/coral-private/package.json").test!, "server/coral-private"),
  ...globSync(TEST_INCLUDE).map((file) => file.split(path.sep).join("/")),
];
const repoFiles = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).split("\n");

describe("src 以外的測試檔都有指令在跑", () => {
  it("沒有人跑的測試檔要接進檢查，或寫明不跑的原因", () => {
    expect(
      uncovered(repoFiles, [...covered, ...Object.keys(NOT_RUN)]),
      "這些測試檔沒有任何指令會執行：接進 package.json 的 check:scripts（或其他 check:*），真的不能跑才寫進 NOT_RUN 並附原因",
    ).toEqual([]);
  });

  it("NOT_RUN 只放還在、而且真的沒在跑的檔", () => {
    expect(uncovered(repoFiles, covered)).toEqual(Object.keys(NOT_RUN).sort());
  });

  it("pytest 檔至少有一個 test_ 函式，不會收到 0 個測試還算通過", () => {
    const empty = filesInCommands(scriptsOf("package.json")["check:scripts"]!).filter((file) => file.endsWith(".py") && !/^\s*(?:async )?def test/m.test(readFileSync(file, "utf8")));
    expect(empty).toEqual([]);
  });

  it("沒接上的各種檔名抓得到，一般程式不誤報", () => {
    const files = ["scripts/a/test_x.py", "scripts/a/test-x.py", "scripts/a/x_test.py", "deploy/x.test.mjs", "server/x.spec.ts", "scripts/a/x.py", "scripts/a/latest.py", "src/a.test.ts"];
    expect(uncovered(files, ["deploy/x.test.mjs"])).toEqual(["scripts/a/test-x.py", "scripts/a/test_x.py", "scripts/a/x_test.py", "server/x.spec.ts"]);
  });
});
