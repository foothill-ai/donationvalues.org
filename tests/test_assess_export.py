from datetime import date
from io import StringIO
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

from scripts.assess_export import assess, inspect_header, DEMO, HEADER


def sale(index, seller="a", **changes):
    row = dict(line_id=str(index), checkout=f"ticket{index}", seller=seller,
               sold_on="2026-06-30", status="sold", quantity="1", market="local",
               channel="store", spec="lamp01", condition="good", amount_known="yes")
    row.update(changes)
    return ",".join(row[field] for field in HEADER.split(","))


def screen(rows):
    return assess(StringIO("\n".join([HEADER, *rows])), date(2026, 6, 30))


class TestAssessment(unittest.TestCase):
    def test_header_only_no_contents_or_unknown_names(self):
        stream = StringIO("SKU,Item Name (At Checkout),Sold Price,Quantity Sold,Invoice #,Sold Date,private\n"
                          "this line must stay unread\n")
        result = inspect_header(stream)
        self.assertEqual(stream.readline(), "this line must stay unread\n")
        self.assertNotIn("private", json.dumps(result))
        self.assertEqual(result["possible_fields"], ["checkout", "sold_on", "quantity"])
        self.assertIn("amount_known", result["unrecognized_or_missing"])
        self.assertIn("condition", result["unrecognized_or_missing"])
        self.assertTrue(result["inventory_join_candidate"] and result["price_to_reconcile"])

    def test_header_only_rejects_ambiguous_names(self):
        for header in ("", "SKU,sku", "sold_on,Sold On", "SKU,"):
            with self.assertRaises(ValueError):
                inspect_header(StringIO(header))

    def test_one_operator_field_census(self):
        result = assess(StringIO(DEMO), date(2026, 6, 30))
        self.assertEqual(result["both"], {"rows": 5, "percent": 83.3})
        self.assertEqual(result["groups_with_five_sales"], 1)
        self.assertEqual(result["groups_also_passing_seller_screen"], 0)

    def test_window_returns_bundles_and_duplicate_lines(self):
        rows = [sale(1, sold_on="2026-04-02"), sale(2, sold_on="2026-04-01"),
                sale(3, sold_on="2026-07-01"), sale(4, status="refunded"), sale(5),
                sale(5, status="refunded"), sale(6, quantity="2"), sale(7, sold_on="bad")]
        result = screen(rows)
        self.assertEqual(result["completed_single_unit_rows"], 1)
        self.assertEqual(result["excluded_rows"], {"outside_window": 2, "not_completed": 1,
                         "repeated_line": 2, "not_single_unit": 1, "invalid_date": 1})
        self.assertIsNone(screen([])["both"]["percent"])

    def test_distinct_comparable_checkouts_only(self):
        rows = [sale(i, seller) for i, seller in enumerate("aabb")]
        for field, value in [("spec", "lamp02"), ("channel", "online"), ("market", "other"),
                             ("condition", "excellent"), ("condition", "unknown"), ("spec", ""),
                             ("checkout", "ticket1"), ("amount_known", "no")]:
            with self.subTest(field=field):
                result = screen(rows + [sale(5, "c", **{field: value})])
                self.assertEqual(result["groups_with_five_sales"], 0)

    def test_seller_diversity(self):
        for sellers, expected in [("aabbc", 1), ("aaabc", 0), ("aaabbb", 0), ("aabbc-", 0)]:
            with self.subTest(sellers=sellers):
                report = screen([sale(i, seller) for i, seller in enumerate(sellers)])
                self.assertEqual(report["groups_with_five_sales"], 1)
                self.assertEqual(report["groups_also_passing_seller_screen"], expected)

    def test_cli_never_echoes_csv_fields(self):
        script = Path(__file__).resolve().parents[1] / "scripts" / "assess_export.py"
        with TemporaryDirectory() as folder:
            path = Path(folder) / "fixture.csv"
            for suffix in ("", ",unexpected"):
                path.write_text(HEADER + "\n" + sale(1, spec="PRIVATE_MARKER") + suffix)
                run = subprocess.run([sys.executable, script, path, "--as-of", "2026-06-30"],
                                     capture_output=True, text=True)
                self.assertNotIn("PRIVATE_MARKER", run.stdout + run.stderr)
                if suffix:
                    self.assertNotEqual(run.returncode, 0)
                else:
                    self.assertEqual(json.loads(run.stdout)["input_rows"], 1)
