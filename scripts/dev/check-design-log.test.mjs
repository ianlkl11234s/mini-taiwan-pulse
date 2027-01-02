import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { LOG_FILE, SPEC_FILES, unlogged } from "./check-design-log.mjs";

const SCRIPT = resolve("scripts/dev/check-design-log.mjs");

test("規格有改就要有紀錄；只改紀錄或其他檔不受影響", () => {
  for (const f of SPEC_FILES) {
    assert.deepEqual(unlogged([f]), [f]);
    assert.deepEqual(unlogged([f, LOG_FILE]), []);
  }
  assert.deepEqual(unlogged([LOG_FILE]), []);
  assert.deepEqual(unlogged(["docs/design-system/README.md"]), []);
  assert.deepEqual(unlogged([]), []);
});

test("實際 repo：漏記會失敗、補上就過、基準讀不到會失敗", () => {
  const dir = mkdtempSync(join(tmpdir(), "design-log-"));
  try {
    const git = (...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...a], { cwd: dir, encoding: "utf8" }).trim();
    const write = (f, text) => writeFileSync(join(dir, f), text);
    const run = (base) => spawnSync("node", [SCRIPT], { cwd: dir, encoding: "utf8", env: { ...process.env, BASE_SHA: base } }).status;
    mkdirSync(join(dir, "docs/design-system"), { recursive: true });
    git("init", "-q");
    for (const f of [...SPEC_FILES, LOG_FILE]) write(f, "a\n");
    git("add", "."); git("commit", "-qm", "base");
    const base = git("rev-parse", "HEAD");
    assert.equal(run(base), 0);
    write(SPEC_FILES[0], "b\n");
    assert.equal(run(base), 1);
    git("commit", "-qam", "spec");
    assert.equal(run(base), 1);
    write(LOG_FILE, "b\n");
    assert.equal(run(base), 0);
    assert.equal(run("0123456789012345678901234567890123456789"), 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
