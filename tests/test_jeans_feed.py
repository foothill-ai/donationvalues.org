import csv
from io import StringIO
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from scripts.check_jeans_feed import assess, DEMO, DEMO_CUTOFF, HEADER


SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "check_jeans_feed.py"
SALE = ("m321654", "4/2/2026", "2026-04-02", "", "Fictional Blue Jeans", "Completed", "24.31")


def sale(**overrides):
    fields = dict(zip(HEADER, SALE))
    fields.update(overrides)
    return tuple(fields[heading] for heading in HEADER)


def export(rows, headings=HEADER):
    stream = StringIO()
    writer = csv.writer(stream)
    writer.writerow(headings)
    writer.writerows(rows)
    stream.seek(0)
    return stream


class JeansFeedTest(unittest.TestCase):
    def check(self, **fields):
        report = assess(export([sale(**fields)]), DEMO_CUTOFF)
        self.assertEqual(report["rows"], 1)
        return next(key for key, count in report["outcomes"].items() if count)

    def test_demo_counts(self):
        report = assess(StringIO(DEMO), DEMO_CUTOFF)
        self.assertEqual(report["rows"], 16)
        self.assertEqual(report["outcomes"], {
            "jeans_leads": 2,
            "flagged_lot_or_bundle": 1,
            "flagged_accessory": 1,
            "ambiguous_title": 1,
            "other_title": 1,
            "invalid_item_id": 1,
            "repeated_item_id": 2,
            "invalid_date": 1,
            "outside_sale_window": 2,
            "completed_after_cutoff": 1,
            "not_completed_or_canceled": 2,
            "invalid_item_price": 1,
        })

    def test_title_screen(self):
        for title, outcome in {
            "Chelsea Jeanswear Tee": "other_title",
            "Jeans, straight leg": "jeans_leads",
            "Jeans button fly": "jeans_leads",
            "Jeans / shorts": "ambiguous_title",
            "Denim": "ambiguous_title",
            "": "ambiguous_title",
            "Bundle of Jeans": "flagged_lot_or_bundle",
            "Two pairs of jeans": "flagged_lot_or_bundle",
            "Jeans 34×32": "jeans_leads",
            "Jeans 34 x 32": "jeans_leads",
            "Jeans 34 x 32 x2": "flagged_lot_or_bundle",
            "Size 32 Jeans": "jeans_leads",
            "Jeans 30 short": "jeans_leads",
            "Jeans ×2": "flagged_lot_or_bundle",
            "Size 8 Jeans": "jeans_leads",
            "Sz. 4 Jeans": "jeans_leads",
            "#7 Jeans": "jeans_leads",
            "Womens 4 Jeans": "ambiguous_title",
            "Girls 7 Jeans": "ambiguous_title",
            "2 Jeans": "ambiguous_title",
            "2x Jeans": "flagged_lot_or_bundle",
            "3 pr Jeans": "flagged_lot_or_bundle",
            "Jeans x2": "flagged_lot_or_bundle",
            "Doll jeans": "flagged_accessory",
            "Jeans belt": "flagged_accessory",
        }.items():
            with self.subTest(title=title):
                self.assertEqual(self.check(**{"Item Title": title}), outcome)

    def test_window_and_completion_are_inclusive(self):
        for sold, completed, outcome in [
            ("4/1/2026", "4/2/2026", "outside_sale_window"),
            ("04/02/2026", "2026-06-30", "jeans_leads"),
            ("2026-06-30", "6/30/2026", "jeans_leads"),
            ("2026-06-30", "7/1/2026", "completed_after_cutoff"),
            ("2026-07-01", "7/1/2026", "outside_sale_window"),
            ("2026-06-30", "2026-06-29", "invalid_date"),
            ("20260630", "2026-06-30", "invalid_date"),
            ("30/6/2026", "2026-06-30", "invalid_date"),
            ("2026-06-29", "", "invalid_date"),
        ]:
            with self.subTest(sold=sold, completed=completed):
                self.assertEqual(self.check(**{"Sold Date": sold, "Completed Date": completed}),
                                 outcome)

    def test_status_and_canceled_date(self):
        for status in ("In Progress", "Canceled", "Unknown", ""):
            self.assertEqual(self.check(**{"Order Status": status}), "not_completed_or_canceled")
        self.assertEqual(self.check(**{"Canceled Date": "2026-07-05"}), "not_completed_or_canceled")

    def test_price_parses_without_using_seller_proceeds(self):
        for price in ("$1,000.01", "1", "0.01", "4.5"):
            self.assertEqual(self.check(**{"Item Price": price}), "jeans_leads")
        for price in ("", "$0", "-1", "+1", "1e2", "NaN", "inf", "1,00", "1.001"):
            self.assertEqual(self.check(**{"Item Price": price}), "invalid_item_price")
        report = assess(export([sale(**{"Item Price": ""}) + ("25.00",)],
                               HEADER + ("Net Seller Proceeds",)), DEMO_CUTOFF)
        self.assertEqual(report["outcomes"]["invalid_item_price"], 1)

    def test_duplicate_quarantines_both_even_with_different_titles_or_statuses(self):
        other = sale(**{"Item ID": " M321654 ", "Item Title": "Fictional top",
                        "Sold Date": "2026-01-01", "Order Status": "Canceled"})
        report = assess(export([SALE, other, sale(**{"Item ID": "b999"})]), DEMO_CUTOFF)
        self.assertEqual(report["outcomes"]["repeated_item_id"], 2)
        self.assertEqual(report["outcomes"]["jeans_leads"], 1)

    def test_header_conditions(self):
        for headings, row in [
            (HEADER[:-1] + ("Net Seller Proceeds",), SALE),
            (HEADER + ("Item ID",), SALE + ("m2",)),
            (HEADER + ("",), SALE + ("m2",)),
            (HEADER, SALE + ("unexpected",)),
            (HEADER, SALE[:-1]),
        ]:
            with self.assertRaises(ValueError):
                assess(export([row], headings), DEMO_CUTOFF)

    def test_cli_keeps_rows_headers_and_paths_private(self):
        input_heading = "Private Owner Name"
        input_value = "Fictional Owner"
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "private-seller-file.csv"
            path.write_text(export([SALE + (input_value,)], HEADER + (input_heading,)).getvalue(),
                            encoding="utf-8-sig")

            def run(*args):
                return subprocess.run([sys.executable, str(SCRIPT), str(path), *args],
                                      capture_output=True, text=True, check=False)

            result = run("--as-of", "2026-06-30")
            self.assertEqual(result.returncode, 0)
            self.assertEqual(json.loads(result.stdout)["outcomes"]["jeans_leads"], 1)
            for private in (*SALE[:3], SALE[4], SALE[6], input_heading, input_value, str(path)):
                self.assertNotIn(private, result.stdout + result.stderr)

            cutoff = "private-invalid-date"
            result = run("--as-of", cutoff)
            self.assertEqual(result.returncode, 2)
            self.assertNotIn(cutoff, result.stderr)
            result = run("--as-of", "2026-06-30", "private-positional-value")
            self.assertEqual(result.returncode, 2)
            self.assertNotIn("private-positional-value", result.stderr)
            path.write_text(input_value, encoding="utf-8")
            result = run("--as-of", "2026-06-30")
            self.assertEqual(result.returncode, 2)
            self.assertEqual(result.stdout, "")
            self.assertNotIn(input_value, result.stderr)
            path.unlink()
            result = run("--as-of", "2026-06-30")
            self.assertEqual(result.returncode, 2)
            self.assertNotIn(str(path), result.stderr)
