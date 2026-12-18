"""Run synthetic cases only. No project directory, tools, or credentials in prompts."""
import argparse
import datetime as dt
import json
from pathlib import Path
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent


def replay(model, group, assisted):
    cases = HERE / f"set{group}.json"
    prompt = (HERE / "rules.md").read_text() + "\n" + cases.read_text()
    if assisted:
        result = subprocess.check_output(["node", HERE.parent / "delivery.mjs", cases, "--summary"], text=True)
        prompt += "\nHarness 判讀結果（按題序）\n" + result
    prompt += "\n不使用任何工具，只回 JSON 字串陣列，依題序共 12 筆，無 Markdown。"
    with tempfile.TemporaryDirectory() as work:
        output = Path(work) / "answer.json"
        proc = subprocess.run(["codex", "exec", "--ephemeral", "--ignore-user-config",
                               "--skip-git-repo-check", "-s", "read-only", "-m", model,
                               "-c", 'model_reasoning_effort="low"', "-o", output, "-"],
                              cwd=work, input=prompt, text=True, timeout=180,
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        if proc.returncode:
            raise RuntimeError(f"{model} set{group} CLI exit {proc.returncode}")
        return json.loads(output.read_text())


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    parser.add_argument("--model", choices=["gpt-5.6-luna", "gpt-6-luna"], required=True)
    args = parser.parse_args()
    args.output.mkdir(mode=0o700, parents=True, exist_ok=False)
    rows = []
    for group in (1, 2):
        row = dict(set=group, model=args.model, protocol="inline-summary-v1", effort="low",
                   timestamp=dt.datetime.now(dt.timezone.utc).isoformat())
        for mode in ("plain", "assisted"):
            row[mode] = replay(args.model, group, mode == "assisted")
            print(args.model, group, mode, len(row[mode]), flush=True)
        rows.append(row)
        (args.output / "answers.json").write_text(json.dumps(rows))
    proc = subprocess.run(["node", HERE / "score.mjs", args.output / "answers.json", "--json"],
                          stdout=subprocess.PIPE, text=True)
    report = json.loads(proc.stdout)
    (args.output / "report.json").write_text(proc.stdout)
    print(report["summary"])
    raise SystemExit(proc.returncode)
