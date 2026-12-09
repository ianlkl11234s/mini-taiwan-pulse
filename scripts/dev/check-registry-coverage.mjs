// verify 用：本機找得到 pulse-data 登記簿時，順便跑「圖層 ↔ 登記簿」對照測試（CI 讀不到私有 repo，由 pulse-data CI 守門）。
// 找不到就印一行提示後略過；在 CI（CI=true）不跑。預設只警告不擋（見下）。
import { spawnSync } from "node:child_process";
import { findPulseDataRoot } from "../research/find-pulse-data.mjs";

if (process.env.CI) process.exit(0);
const root = findPulseDataRoot();
if (!root) {
  console.log("[registry] 找不到 pulse-data（隔壁或 PULSE_DATA_ROOT），略過圖層登記對照；有新圖層請在 pulse-data 補登記");
  process.exit(0);
}
const r = spawnSync("npx", ["vitest", "run", "src/data/__tests__/layerRegistryCoverage.test.ts", "--maxWorkers=2"], {
  stdio: "inherit",
  env: { ...process.env, PULSE_OWNER_TESTS: "1", PULSE_DATA_ROOT: root },
});
if (r.status) {
  // 本機 pulse-data checkout 常落後 origin（會誤報），所以預設只警告；REGISTRY_GATE=strict 才讓 verify 失敗。
  console.log("[registry] 圖層與 pulse-data 登記簿對不上（見上方）。確認 pulse-data 是最新後，到 registry 補條目＋更新契約；REGISTRY_GATE=strict 可改成擋 verify");
  process.exit(process.env.REGISTRY_GATE === "strict" ? 1 : 0);
}
