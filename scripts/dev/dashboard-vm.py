"""Read-only VM snapshot. Export only schedule, scores, failure IDs and timestamps."""
from datetime import datetime, timezone
from pathlib import Path
import json
import re
import subprocess

state = Path.home() / ".local/state/pulse-patrol"
folder = state / "harness"


def output(*cmd):
    return subprocess.check_output(cmd, text=True, timeout=8).strip()


jobs = []
cron = output("crontab", "-l").splitlines()
for key, name, log in [
    ("agent-cron.sh patrol", "每日巡檢", "cron"),
    ("agent-cron.sh review", "程式審查", "review-cron"),
    ("radar-weekly", "新知雷達", "radar-weekly"),
    ("agent-cron.sh weekly-audit", "每週巡檢", "weekly-audit"),
    ("detect-digest", "資料更新推播", "detect-digest"),
]:
    rules = [line.split()[:5] for line in cron if key in line.split("#")[0] and re.match(r"^\s*[0-9*]", line)]
    path = state / (log + ".log")
    last = None
    if path.is_file():
        for line in path.read_text(errors="replace").splitlines():
            match = re.match(r"^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ)\s+", line)
            if match:
                last = match[1]
    jobs.append(dict(name=name, count=len(rules), last=last))

timer = output("systemctl", "--user", "show", "pulse-harness.timer", "--property=ActiveState,NextElapseUSecRealtime")
status = dict(line.split("=", 1) for line in timer.splitlines() if "=" in line)
review = json.loads((folder / "review.json").read_text()) if (folder / "review.json").exists() else None
runs = []
for directory in sorted(folder.glob("*-luna"), reverse=True)[:12]:
    if not re.fullmatch(r"\d{8}T\d{6}Z-gpt-[\d.]+-luna", directory.name):
        continue
    report = directory / "report.json"
    rows = json.loads(report.read_text())["results"] if report.exists() else []
    runs.append(dict(id=directory.name, rows=[{k: r[k] for k in
        ("set", "mode", "correct", "total", "falseOK", "overstated", "status")} for r in rows]))
print(json.dumps(dict(time=datetime.now(timezone.utc).isoformat(), jobs=jobs, timer=status, runs=runs,
    review=None if review is None else dict(at=review["at"], missing=len(review["missingOrStale"]),
        count=len(review["candidates"])))))
