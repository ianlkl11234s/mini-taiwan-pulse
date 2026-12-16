"""離線測試，只在暫存 repo 產生偽收集結果。"""
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest


class Audit(unittest.TestCase):
    def test_fresh_results_only(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            weekly = root / 'scripts/audit/weekly'
            weekly.mkdir(parents=True)
            cache = root / '.claude/.cache/weekly-audit'
            cache.mkdir(parents=True)
            script = weekly / 'run_all.sh'
            shutil.copyfile(Path(__file__).with_name('run_all.sh'), script)
            result = cache / 'hygiene.json'
            for content, expected in [('{"ok":true,"findings":[]}', 0), (None, 1),
                                      ('{"ok":false,"findings":[]}', 1), ('', 1), ('{}', 1)]:
                with self.subTest(content=content):
                    cmd = "exit 0" if content is None else f"echo '{content}' > '{result}'"
                    (weekly / "check_hygiene.sh").write_text(cmd + "\n")
                    run = subprocess.run(["bash", str(script), "--only", "hygiene"], capture_output=True,
                                         env={"HOME":d,"PATH":os.environ["PATH"]})
                    self.assertEqual(run.returncode, expected, run.stderr)
                    summary = json.loads((cache / "_all.json").read_text())
                    self.assertEqual(summary["failed" if expected else "ok"], ["hygiene"])


if __name__ == "__main__":
    unittest.main()
