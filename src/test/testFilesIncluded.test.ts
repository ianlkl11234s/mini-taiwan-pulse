import { globSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { TEST_INCLUDE } from "../../vitest.shared";

// src 底下的測試檔都要被 vitest 設定收進去，否則會像 layerSourcePauses.test.tsx 一樣，
// 檔案在、CI 是綠的，卻從來沒有執行過（pulse-board #404）。

const CODE = /\.[cm]?[jt]sx?$/;
const TEST_NAME = /\.(test|spec)\.[cm]?[jt]sx?$/;
/** 檔名不像測試、但從 vitest 匯入 it／test 的也算（例如 foo.tests.ts） */
const IMPORTS_TEST = /import\s*\{[^}]*\b(?:it|test)\b[^}]*\}\s*from\s*["']vitest["']/;

const posix = (file: string) => file.split(path.sep).join("/");

function uncollectedTests(root: string): string[] {
  const collected = new Set(globSync(TEST_INCLUDE, { cwd: root }).map(posix));
  return readdirSync(path.join(root, "src"), { recursive: true, encoding: "utf8" })
    .map((file) => `src/${posix(file)}`)
    .filter((file) => CODE.test(file) && !collected.has(file))
    .filter((file) => TEST_NAME.test(file) || IMPORTS_TEST.test(readFileSync(path.join(root, file), "utf8")))
    .sort();
}

describe("src 的測試檔都有被執行", () => {
  const tmp = mkdtempSync(path.join(tmpdir(), "uncollected-tests-"));
  afterAll(() => rmSync(tmp, { recursive: true, force: true }));

  it("沒有設定收不到的測試檔", () => {
    expect(
      uncollectedTests(process.cwd()),
      "這些測試檔不會被執行：改名成 *.test.ts／*.test.tsx，或調整 vitest.shared.ts 的 TEST_INCLUDE",
    ).toEqual([]);
  });

  it("收不到的檔名抓得出來，收得到的與一般程式不誤報", () => {
    const body = 'import { describe, it } from "vitest";\n';
    mkdirSync(path.join(tmp, "src/a"), { recursive: true });
    const files: Record<string, string> = {
      "ok.test.ts": body, "a/ok.test.tsx": body, "a/harness.ts": 'import { vi } from "vitest";\n', "a/plain.ts": "export {};\n",
      "a/x.spec.ts": body, "a/x.test.mts": "", "a/x.test.jsx": "", "a/x.tests.ts": body,
    };
    for (const [file, text] of Object.entries(files)) writeFileSync(path.join(tmp, "src", file), text);
    expect(uncollectedTests(tmp)).toEqual(["src/a/x.spec.ts", "src/a/x.test.jsx", "src/a/x.test.mts", "src/a/x.tests.ts"]);
  });
});
