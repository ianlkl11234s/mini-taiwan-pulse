import { expect, it } from "vitest";
import type { PlainItem } from "../livelihoodItems";
import { bloodItem, fraudItem, plannedOutageItem, transitItem, withCables, type PublicSignals } from "../publicSignals";

const now = Date.parse("2026-12-22T12:00:00+08:00"); // 週二
const at = "2026-12-22T11:55:00+08:00", old = "2026-12-18T11:55:00+08:00";
/** 往前連續 n 天，每天同一個值 */
const past = (last: string, n: number) => Array.from({ length: n }, (_, i) => new Date(Date.parse(last) - (i + 1) * 86400000).toISOString().slice(0, 10)).reverse();

it("沒讀到或太舊一律無法判斷，不寫成平常", () => {
  for (const f of [transitItem, bloodItem, plannedOutageItem, fraudItem]) expect(f(null, now)).toMatchObject({ state: "unknown", tag: "無法判斷" });
  expect(transitItem({ transit: { retrieved_at: old, systems: { a: { label: "台鐵", alerts: [] } } } }, now).state).toBe("unknown");
  expect(transitItem({ transit: { retrieved_at: at, systems: { a: { label: "台鐵", alerts: null } } } }, now).state).toBe("unknown");
});
it("通阻：正常只列讀到的系統，異常照原文", () => {
  const systems = { a: { label: "台鐵", alerts: [] }, b: { label: "臺北捷運", alerts: null } };
  const ok = transitItem({ transit: { retrieved_at: at, systems } }, now);
  expect(ok).toMatchObject({ state: "normal", title: "台鐵都公告正常營運", rows: [{ label: "沒讀到", text: "臺北捷運" }] });
  const bad = transitItem({ transit: { retrieved_at: at, systems: { ...systems, b: { label: "臺北捷運", alerts: [{ title: "板南線異常", text: "號誌故障", start: null }] } } } }, now);
  expect(bad).toMatchObject({ state: "affected", title: "臺北捷運：板南線異常" });
  expect(bad.rows[0]!.text).toBe("臺北捷運：號誌故障");
});
const blood = (a: "normal" | "low" | "urgent", b: "normal" | "low" | "urgent"): PublicSignals => ({
  blood: { retrieved_at: at, source_at: at, centers: [["台北捐血中心", a], ["高雄捐血中心", b]].map(([name, v]) => ({ name: name!, stock: { A: v as "low", B: "normal", O: "normal", AB: "normal" } })) },
});
it("血液：全台偏低或任何急缺才算不同", () => {
  expect(bloodItem(blood("low", "normal"), now)).toMatchObject({ state: "normal", title: "部分地區 A 型血偏低" });
  expect(bloodItem(blood("low", "low"), now)).toMatchObject({ state: "unusual", tag: "偏低" });
  const u = bloodItem(blood("urgent", "low"), now);
  expect(u).toMatchObject({ state: "unusual", title: "A 型血急缺" });
  expect(u.rows[0]!.text).toBe("A 型（台北）");
});
it("計畫停電：只跟同類日子比，天數不夠寫還不能比", () => {
  const s = (jobs: number, n: number): PublicSignals => ({ outage: { retrieved_at: at, days: [{ day: "2026-12-22", jobs, counties: { 未列: 9, 臺南市: 3 }, top: [] }], history: past("2026-12-22", n).map((day) => ({ day, jobs: 200 })) } });
  expect(plannedOutageItem(s(215, 3), now).tag).toBe("還不能比");
  expect(plannedOutageItem(s(215, 10), now)).toMatchObject({ state: "normal", title: "今天有 215 件施工停電，平常約 200" });
  expect(plannedOutageItem(s(400, 10), now).state).toBe("unusual");
  expect(plannedOutageItem(s(400, 10), now).rows[0]!.text).toBe("臺南市 3 件");
  // 檔案沒有今天＝過期，不拿昨天的數字充當
  expect(plannedOutageItem(s(215, 10), now + 86400000).state).toBe("unknown");
});
const net: PlainItem = { id: "network", name: "網路", state: "normal", tag: "平常", title: "連線成功率和平常差不多", rows: [] };
const cable = (since: string, backup: string): PublicSignals => ({ cable: { retrieved_at: at, faults: [{ name: "甲海纜", since, what: "外海斷纜", backup, repair: null, repair_text: "" }] } });
it("海纜：舊障礙且有替代路線維持平常；新斷或沒有替代路線要留意", () => {
  expect(withCables(net, cable("2026-10-01", "乙海纜"), now)).toMatchObject({ state: "normal", rows: [{ label: "海纜", text: "1 條待修，其中 1 條斷纜：甲海纜" }] });
  expect(withCables(net, cable("2026-12-20", "乙海纜"), now)).toMatchObject({ state: "unusual", title: "一週內有新的海纜障礙，連線目前正常" });
  expect(withCables(net, cable("2026-10-01", "無"), now).state).toBe("unusual");
  expect(withCables(net, null, now)).toMatchObject({ state: "normal", rows: [{ text: "障礙公告讀不到" }] });
  expect(withCables({ ...net, state: "unknown", title: "無法判斷" }, cable("2026-10-01", "乙"), now).state).toBe("unknown");
});
it("詐騙：寫明是哪天受理，多三成以上才算多", () => {
  const s = (cases: number, n: number): PublicSignals => ({ fraud: { retrieved_at: at, day: "2026-12-21", cases, loss_wan: 27650, methods: [{ name: "假網拍", cases: 114, loss_wan: 1085 }, { name: "假投資", cases: 64, loss_wan: 12541 }], cities: [], history: past("2026-12-21", n).map((day) => ({ day, cases: 400, loss_wan: 1 })) } });
  expect(fraudItem(s(487, 0), now)).toMatchObject({ tag: "還不能比", title: "12/21 受理 487 件，損失 2.8 億元" });
  expect(fraudItem(s(487, 10), now).state).toBe("normal");
  expect(fraudItem(s(600, 10), now).state).toBe("unusual");
  expect(fraudItem(s(487, 0), now).rows[1]!.text).toBe("假投資 1.3 億元");
});
