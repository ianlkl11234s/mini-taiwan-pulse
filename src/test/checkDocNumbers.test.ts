/** 文件數字 ↔ 產生檔檢查（scripts/dev/check-doc-numbers.mjs、count-mcp-tools.mjs）的 fixture 測試。 */
import { describe, expect, it } from "vitest";
import { checkDocNumbers, csvRowCount, TOOL_COUNT_REQUIRED_IN } from "../../scripts/dev/check-doc-numbers.mjs";
import { countTools } from "../../scripts/research/count-mcp-tools.mjs";

const ARCH = "docs/features/agent-research-workbench/ARCHITECTURE.md";
const REQUIRED = TOOL_COUNT_REQUIRED_IN;
const toolCount = { core: 24, full: 65 };

describe("csvRowCount", () => {
  it("counts data rows, ignoring header, quoted newlines and a trailing newline", () => {
    expect(csvRowCount('a,b\n1,"x\ny"\n2,"he said ""hi"""\n')).toBe(2);
    expect(csvRowCount("a,b\n")).toBe(0);
  });
});

describe("checkDocNumbers: layer-status", () => {
  const csv = "k,v\na,1\nb,2\n";
  it("passes when summary total equals csv rows", () => {
    expect(checkDocNumbers({ layerStatusSummary: "- 圖層總數：**2**；", layerStatusCsv: csv, docs: {} })).toEqual([]);
  });
  it("fails when they differ (2,008 vs 2,018 case)", () => {
    const problems = checkDocNumbers({ layerStatusSummary: "- 圖層總數：**3**；", layerStatusCsv: csv, docs: {} });
    expect(problems.map(p => p.rule)).toEqual(["layer-count"]);
  });
  it("fails when the summary has no total", () => {
    expect(checkDocNumbers({ layerStatusSummary: "nothing", layerStatusCsv: csv, docs: {} })[0]?.rule).toBe("layer-count");
  });
});

describe("checkDocNumbers: MCP tool count markers", () => {
  const docs = (text: string) => ({ [ARCH]: text });
  it("passes when markers and adjacent numbers match the generated file", () => {
    expect(checkDocNumbers({ toolCount, docs: docs("core 24<!-- gen:mcp-core=24 --> 個；full 65 <!-- gen:mcp-full=65 -->") })).toEqual([]);
  });
  it("fails when a marker disagrees with the generated file", () => {
    const problems = checkDocNumbers({ toolCount, docs: docs("core 23<!-- gen:mcp-core=23 -->") });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatchObject({ rule: "tool-count", line: 1 });
  });
  it("fails when the visible number was edited but the marker was not", () => {
    expect(checkDocNumbers({ toolCount, docs: docs("core 50<!-- gen:mcp-core=24 -->") })[0]?.rule).toBe("tool-count");
  });
  it("checks numbers inside Markdown emphasis (Codex N4)", () => {
    expect(checkDocNumbers({ toolCount, docs: docs("**core 24**<!-- gen:mcp-core=24 -->；**full 65**<!-- gen:mcp-full=65 -->") })).toEqual([]);
    const problems = checkDocNumbers({ toolCount, docs: docs("**core 999**<!-- gen:mcp-core=24 -->") });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatchObject({ rule: "tool-count", line: 1 });
  });
  it("requires ARCHITECTURE to keep a core marker", () => {
    expect(REQUIRED).toContain(ARCH);
    expect(checkDocNumbers({ toolCount, docs: docs("core 24 個工具（手寫）") })[0]?.rule).toBe("tool-marker");
  });
});

describe("countTools", () => {
  it("counts CORE_TOOLS and expectedToolNames from source text", () => {
    const toolsets = 'export const CORE_TOOLS = [\n  "pulse_a", "pulse_b",\n  "pulse_c",\n] as const;';
    const test = 'const expectedToolNames = [\n  "pulse_a", "pulse_b",\n  "pulse_c", "pulse_d",\n];\n';
    expect(countTools(toolsets, test)).toEqual({ core: 3, full: 4 });
  });
  it("stops at the first array terminator so later arrays do not leak in (Codex N3)", () => {
    const toolsets = 'export const CORE_TOOLS = ["pulse_a"] as const; const other = ["pulse_b"];';
    expect(countTools(toolsets, 'const expectedToolNames = ["pulse_a"];\n')).toEqual({ core: 1, full: 1 });
    const overlapping = 'export const CORE_TOOLS = ["pulse_a"] as const; const other = ["pulse_a"];';
    expect(countTools(overlapping, 'const expectedToolNames = ["pulse_a"];\n').core).toBe(1);
  });
  it("rejects duplicate names", () => {
    expect(() => countTools('export const CORE_TOOLS = ["pulse_a", "pulse_a"] as const;', 'const expectedToolNames = ["pulse_a"];\n')).toThrow();
  });
});

describe("README 手寫數字", () => {
  const csv = "k\na\nb\nc\n";
  const summary = "- 圖層總數：**3**；L1 可操作：**3/3**\n- L2 倉庫可分析（spatial）：**2/3**（66.7%）\n";
  const readme = (total: number, l2: string, tools: number) =>
    `| manifest 登記的 layer key | ${total}（路徑 A） | x |\n| Agent 倉庫可分析（L2） | ${l2}（倉庫） | y |\n預設 \`PULSE_TOOLSET=core\` 共 ${tools} 個，分五類\n`;
  const run = (r: string) => checkDocNumbers({ layerStatusSummary: summary, layerStatusCsv: csv, toolCount, docs: {}, readme: r });
  it("passes when README matches generated files", () => {
    expect(run(readme(3, "2／3", 24))).toEqual([]);
  });
  it("reports file, line and both numbers for each drifted value", () => {
    const problems = run(readme(4, "1／3", 22));
    expect(problems.map((p) => [p.line, p.rule])).toEqual([[1, "readme-number"], [2, "readme-number"], [3, "readme-number"]]);
    expect(problems[2]?.message).toContain("文件寫 22");
    expect(problems[2]?.message).toContain("24");
  });
  it("errors when the README row disappears instead of silently passing", () => {
    expect(run("沒有數字\n")).toHaveLength(3);
  });
});
