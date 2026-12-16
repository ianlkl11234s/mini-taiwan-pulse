"""VM-local triage. Only store job IDs, failure classes, dates and synthetic eval IDs."""
from collections import defaultdict
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import re

TPE = timezone(timedelta(hours=8))
JOBS = ["cron", "review-cron", "weekly-audit", "radar-weekly", "detect-digest"]
EVENT = re.compile(r"^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ)\s+(.+)")
FAILURE = re.compile(r"\b(fallback exit [1-9]\d*|notify failed|prompt failed|failed|skipped)\b")


def scan(state, now):
    days = defaultdict(set)
    missing = []
    cutoff = now - timedelta(days=28)
    for job in JOBS:
        path = state / (job + ".log")
        if not path.is_file():
            missing.append(job)
            continue
        recent = False
        with path.open(errors="replace") as log:
            for line in log:
                event = EVENT.match(line)
                if not event:
                    continue
                try:
                    at = datetime.strptime(event[1], "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
                except ValueError:
                    continue
                if not cutoff <= at <= now:
                    continue
                recent = True
                match = FAILURE.search(event[2])
                if match:
                    days[job + "/" + match[1]].add(at.astimezone(TPE).date().isoformat())
        if not recent:
            missing.append(job)
    candidates = [{"id": key, "dates": sorted(values), "next": "核對當日產物，確認原因後補失敗案例"}
                  for key, values in sorted(days.items()) if len(values) >= 2]
    for path in sorted((state / "harness").glob("*/incomplete")):
        if cutoff.timestamp() <= path.stat().st_mtime <= now.timestamp():
            missing.append(path.parent.name)
    for path in sorted((state / "harness").glob("*/report.json")):
        if not cutoff.timestamp() <= path.stat().st_mtime <= now.timestamp():
            continue
        for row in json.loads(path.read_text())["results"]:
            if row["status"] == "regression" or row["delta"]["correct"] < 0:
                candidates.append({"id": row["id"], "run": path.parent.name, "misses": row["misses"],
                                   "next": "重播錯題，核對版本與誤報，保留原基線"})
    return {"at": now.isoformat(), "missingOrStale": missing, "candidates": candidates}


if __name__ == "__main__":
    state = Path.home() / ".local/state/pulse-patrol"
    result = scan(state, datetime.now(TPE))
    folder = state / "harness"
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    temp = folder / "review.tmp"
    temp.write_text(json.dumps(result, ensure_ascii=False, indent=2))
    temp.replace(folder / "review.json")
    print("review candidates", len(result["candidates"]), "missing or stale", len(result["missingOrStale"]))
