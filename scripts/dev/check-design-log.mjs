#!/usr/bin/env node
// 設計規格有改，docs/design-system/CHANGELOG.md 就要跟著改（2026-11-24～12-31 曾漏記 25 次）。
// 和 base 比：CI 用 BASE_SHA，本機用 origin/develop。讀不到 base → 失敗，不靜默通過。
// 零相依。用法：node scripts/dev/check-design-log.mjs
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = "docs/design-system/";
export const SPEC_FILES = [`${DIR}spec.md`, `${DIR}map-layers.md`, `${DIR}brand.md`];
export const LOG_FILE = `${DIR}CHANGELOG.md`;

/** 回傳有改、但沒有記變更紀錄的規格檔。 */
export function unlogged(changed) {
  return changed.includes(LOG_FILE) ? [] : SPEC_FILES.filter((f) => changed.includes(f));
}

/** 和 base 相比有改動的檔案，含還沒提交的。淺層 clone 沒有共同祖先時直接和 base 比。 */
export function changedFiles(cwd, base) {
  const git = (...args) => execFileSync("git", ["-c", "core.quotepath=off", ...args], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  git("rev-parse", "--verify", `${base}^{commit}`);
  let from = base;
  try { from = git("merge-base", base, "HEAD") || base; } catch { /* 淺層 clone */ }
  return git("diff", "--name-only", from, "--", DIR).split("\n").filter(Boolean);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const base = process.env.BASE_SHA || "origin/develop";
  let changed;
  try {
    changed = changedFiles(process.cwd(), base);
  } catch {
    console.error(`讀不到比較基準 ${base}，無法檢查設計變更紀錄。先 git fetch origin develop。`);
    process.exit(1);
  }
  const missing = unlogged(changed);
  if (missing.length > 0) {
    console.error(`設計規格有改，但 ${LOG_FILE} 沒有記：\n${missing.map((f) => `  - ${f}`).join("\n")}\n請在同一個 PR 補一筆（日期、改了什麼、規格章節、PR）。`);
    process.exit(1);
  }
  console.log("設計變更紀錄：通過");
}
