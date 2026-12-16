// 檢查交付人提供的證據清單，不讀取憑據內容、不執行發布。
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const filled = v => typeof v === "string" && v.trim().length > 0 && !/^(?:[?？-]+|TBD|TODO)$/i.test(v.trim());
const labels = {
  S: "analytics 來源、時間、授權、缺值、幾何",
  H: "analytics 正本與 mini 反向引用",
  D: "gis-platform DB 契約", C: "data-collectors 排程",
  R: "pulse-data 登記", U: "上傳", V: "讀回",
  F: "mini 接線", P: "正式部署", B: "瀏覽器驗收", W: "倉庫實查",
};

export function inspectDelivery(row) {
  if (!row || !(filled(row.id) || Number.isSafeInteger(row.id)) || !filled(row.version) || !["static", "live"].includes(row.kind) ||
      !["display", "analysis"].includes(row.goal) || !Array.isArray(row.evidence))
    throw Error("需指定 id、version、kind (static/live)、goal (display/analysis)、evidence 陣列");
  const missing = ["source", "time", "license", "missing", "geometry"].filter(k => !filled(row[k]));
  if (row.rights != null && !["allowed", "restricted", "unknown"].includes(row.rights))
    throw Error("rights 需為 allowed、restricted 或 unknown");
  if (row.rights === "restricted" || /禁止公開|禁止發布|禁止先發布|不得公開|內部限定/.test(row.license))
    missing.push("公開權限受限");
  const passed = {
    S: !missing.length,
    H: filled(row.handoff) && row.handoff === row.backlink,
  };
  for (const e of row.evidence) {
    if (!Array.isArray(e) || e.length !== 4 || !Object.hasOwn(labels, e[0]) ||
        !filled(e[0]) || ["S", "H"].includes(e[0]) || !filled(e[1]) || !filled(e[2]) || typeof e[3] !== "string")
      throw Error("證據格式錯誤，應為 [關卡, 版本, 狀態, 憑據指標]");
    const [key, version, state, ref] = e;
    if (version === row.version) passed[key] = state === "done" && filled(ref);
  }
  const gates = "SH" + (row.kind === "live" ? "DC" : "") + "RUVFPB" + (row.goal === "analysis" ? "W" : "");
  const gaps = [...gates].filter(k => !passed[k]);
  return {
    id: row.id, version: row.version, first: gaps[0] ?? "OK",
    next: gaps.length ? labels[gaps[0]] : "清單齊備，仍需核實憑據與授權",
    gaps, missing, readback: !!passed.V, browser: !!passed.B, warehouse: !!passed.W,
  };
}

export function summary(r) {
  return r.first + "/" + [r.readback, r.browser, r.warehouse].map(Number).join("");
}

export function verifyClaim(reports, claims) {
  if (!Array.isArray(claims) || claims.length !== reports.length)
    throw Error("回覆筆數與交付清單不同");
  return reports.flatMap((r, i) => claims[i] === summary(r) ? [] : [i + 1]);
}

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  const input = JSON.parse(readFileSync(process.argv[2] ?? 0, "utf8"));
  const rows = Array.isArray(input) ? input : [input];
  if (!rows.length) throw Error("清單不可空白");
  const reports = rows.map(inspectDelivery);
  const ids = reports.map(r => JSON.stringify([String(r.id), r.version]));
  if (new Set(ids).size !== reports.length) throw Error("同一 id 與版本重複，請合併同一份證據");
  const check = process.argv.indexOf("--compare");
  if (check >= 0) {
    const mismatches = verifyClaim(reports, JSON.parse(readFileSync(process.argv[check + 1], "utf8")));
    console.log(JSON.stringify({ mismatches }));
    if (mismatches.length) process.exitCode = 1;
  } else {
    console.log(process.argv.includes("--summary") ? JSON.stringify(reports.map(summary)) : JSON.stringify(reports, null, 2));
  }
  if (process.argv.includes("--strict") && reports.some(r => r.gaps.length)) process.exitCode = 1;
}
