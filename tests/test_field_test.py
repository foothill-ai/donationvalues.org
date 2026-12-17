"""Check the frozen field-test report against the underlying logs."""
from pathlib import Path
import subprocess
import sys
import unittest


class FieldTest(unittest.TestCase):
    def test_report_totals(self):
        script = Path(__file__).resolve().parents[1] / "docs/field-test/summarize.py"
        lines = subprocess.check_output([sys.executable, script], text=True).splitlines()
        self.assertIn("Cases: 30", lines)
        self.assertIn("Unique queries: 60", lines)
        self.assertIn("Sold amount leads 2 ['06', '28']", lines)
        for log, cases, leads in [("clothing", 8, 1), ("coats-shoes", 8, 0),
                                  ("local", 8, 0), ("appliances", 6, 1)]:
            self.assertIn(f"{log} cases {cases} leads {leads} verified 0 passed 0", lines)
        self.assertIn("strict same label 2 ['12', '14'] different decisions 5 "
                      "['03', '06', '07', '10', '11']", lines)
        self.assertIn("family same label 7 ['03', '06', '07', '10', '11', '12', '14'] "
                      "different decisions 0 []", lines)
