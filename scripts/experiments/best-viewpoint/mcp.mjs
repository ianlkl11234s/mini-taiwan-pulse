import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
// 放在 mini-pulse-gis-mcp/runtime/<dir>/ 底下執行；A2_SCRATCH＝含 local-agent/agent-token 的目錄，A2_WAREHOUSE＝本機倉庫快取
const SP = process.env.A2_SCRATCH ?? process.cwd();
export async function connect(tab = process.env.A2_TAB) {
  const transport = new StdioClientTransport({ command: "node", args: [decodeURIComponent(new URL("../../dist/research/index.js", import.meta.url).pathname)], env: { ...process.env, PULSE_TOOLSET: "full", PULSE_RESEARCH_ORIGIN: "http://127.0.0.1:8790", PULSE_RESEARCH_ALLOW_LOOPBACK: "1", PULSE_RESEARCH_AGENT_TOKEN_FILE: SP + "/local-agent/agent-token", PULSE_WAREHOUSE_SOURCE: "dir:" + (process.env.A2_WAREHOUSE ?? ""), PULSE_WAREHOUSE_CACHE_DIR: SP + "/a2-wh-cache" }, stderr: "ignore" });
  const c = new Client({ name: "a2-viewpoint", version: "0" }); await c.connect(transport);
  const call = async (name, args = {}) => { const r = await c.callTool({ name, arguments: args }); const v = r.structuredContent ?? r.content; if (r.isError) { const e = new Error(name + " failed: " + JSON.stringify(v).slice(0, 600)); e.payload = v; throw e; } return v; };
  const pair = await call("pulse_pair_session", { tab });
  if (pair.state !== "active") throw new Error("pair: " + JSON.stringify(pair).slice(0, 400));
  return { c, call };
}
