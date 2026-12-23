// 重產 src/data/layerCommercialUse.generated.json（圖層 key → 可否商用；來源沒寫的不列）。
// 正本是 pulse-data 登記簿的 source.commercial_use，要改標記請改登記簿再跑：npm run gen:layer-commercial-use
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { lineageTool } from "../dev/lineage.mjs";

const tool = lineageTool();
if (tool.reason) { console.error(tool.reason); process.exit(1); }
if (tool.behind) console.warn(`pulse-data 落後 origin/main ${tool.behind} 個 commit，產物可能過時`);
const out = fileURLToPath(new URL("../../src/data/layerCommercialUse.generated.json", import.meta.url));
process.exit(spawnSync("python3", [tool.script, "commercial", "--out", out], { stdio: "inherit" }).status ?? 1);
