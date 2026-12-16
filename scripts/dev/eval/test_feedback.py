import json
from datetime import datetime
from pathlib import Path
import tempfile
import unittest
from feedback import scan, TPE


class Feedback(unittest.TestCase):
    def test_repeat_requires_distinct_local_days_and_redacts_details(self):
        with tempfile.TemporaryDirectory() as tmp:
            state = Path(tmp)
            log = state / "cron.log"
            log.write_text("2026-12-11T16:00:00Z failed PRIVATE\n2026-12-12T00:00:00Z failed PRIVATE\n"
                           "2026-09-01T00:00:00Z failed\n2026-12-13T00:00:00Z fallback exit 0\n")
            now = datetime(2026, 12, 16, tzinfo=TPE)
            self.assertEqual(scan(state, now)["candidates"], [])
            with log.open("a") as out:
                out.write("2026-12-13T16:00:00Z failed PRIVATE\n")
            report = scan(state, now)
            self.assertEqual(report["candidates"][0]["dates"], ["2026-12-12", "2026-12-14"])
            self.assertNotIn("PRIVATE", json.dumps(report))
            self.assertIn("weekly-audit", report["missingOrStale"])


if __name__ == "__main__":
    unittest.main()
