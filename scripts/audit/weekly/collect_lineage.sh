#!/usr/bin/env bash
# Weekly Audit — 圖層品質與血緣：全量重算逐層總表，和上一輪比增減。唯讀，結果寫 cache/lineage.json。
# 方法與四種結果的意思見 .claude/skills/layer-quality/SKILL.md。
set -uo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
CACHE="$ROOT/.claude/.cache/weekly-audit"
WORK="$CACHE/layer-quality"
mkdir -p "$WORK"
cd "$ROOT" || exit 1
PD="$(node --input-type=module -e 'import {findPulseDataRoot as f} from "./scripts/research/find-pulse-data.mjs"; console.log(f() ?? "")')"
err=""
if [ -z "$PD" ] || [ ! -f "$PD/scripts/lineage.py" ]; then
  err="找不到 pulse-data，或版本還沒有 scripts/lineage.py"
elif ! npx vite-node scripts/audit/layers/dump-layer-facts.ts "$WORK/facts.json" >/dev/null 2>"$WORK/err.txt"; then
  err="匯出前端事實失敗"
elif ! python3 scripts/audit/layers/build_layer_audit.py --facts "$WORK/facts.json" --pulse-data "$PD" --out "$WORK" >/dev/null 2>"$WORK/err.txt"; then
  err="逐層總表產生失敗"
fi
python3 - "$CACHE/lineage.json" "$WORK/summary.json" "$err" <<'PY'
import datetime, json, os, sys
out, summary, err = sys.argv[1:]
prev = {}
if os.path.exists(out):
    try:
        prev = json.load(open(out, encoding="utf-8")).get("metrics", {}).get("failed", {})
    except (OSError, ValueError):
        pass
findings, metrics = [], {"failed": prev}
if not err:
    s = json.load(open(summary, encoding="utf-8"))
    now = {k: v.get("不通過", 0) for k, v in s["checks"].items()}
    metrics = {"layers": s["layers"], "failed": now, "checks": s["checks"]}
    for k, n in now.items():
        old = prev.get(k)
        if n and (old is None or n != old):
            trend = "首次記錄" if old is None else f"上次 {old}"
            findings.append({"id": "Q1", "level": "yellow" if old is None or n > old else "green",
                             "title": f"圖層健檢「{k}」不通過 {n} 層（{trend}）", "detail": "清單在 layer-quality/issues.csv", "evidence": summary})
json.dump({"collector": "lineage", "collected_at": datetime.datetime.now().astimezone().isoformat(timespec="seconds"),
           "ok": not err, "metrics": metrics, "findings": findings, "errors": [err] if err else []},
          open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
PY
