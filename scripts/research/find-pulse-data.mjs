// 找本機 pulse-data checkout（私有 repo；登記簿 registry/ 在裡面）。
// 順序：env PULSE_DATA_ROOT → 主 checkout 隔壁的 ../pulse-data（在 .worktrees/<x> 內用 git common dir 找回主 checkout）。
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";

export function findPulseDataRoot(cwd = process.cwd()) {
  const envRoot = process.env.PULSE_DATA_ROOT;
  if (envRoot) return resolve(envRoot);
  const candidates = [resolve(cwd, "../pulse-data")];
  try {
    const common = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    candidates.unshift(resolve(dirname(common), "../pulse-data"));
  } catch {
    // 不在 git 內：只用 cwd 隔壁
  }
  return candidates.find((dir) => existsSync(resolve(dir, "registry"))) ?? null;
}
