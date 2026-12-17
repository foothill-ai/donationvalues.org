import csv
from io import StringIO
import unittest

from scripts.check_join import compare
from scripts.inventory_test import fixtures, eligible


def pairs(label, rows):
    stream = StringIO()
    writer = csv.writer(stream)
    writer.writerow(["SKU", label])
    writer.writerows(rows)
    stream.seek(0)
    return stream


def check(lines, stock):
    return compare(pairs("Item Name (At Checkout)", lines), pairs("Item Name", stock))


class JoinTest(unittest.TestCase):
    def test_all_outcomes_count_lines_without_revealing_them(self):
        stock = [("01", "Private note"), ("A", "X"), ("A", "X"), ("B", "unknown")]
        lines = [("01", "PRIVATE  note"), ("1", "X"), ("A", "X"), ("B", "X"),
                 ("-", "X"), ("01", "private"), ("01", "changed item")]
        report = check(lines, stock)
        self.assertEqual(report["checkout_lines"], 7)
        self.assertEqual(list(report["outcomes"].values()), [1] * 7)
        self.assertNotIn("private", str(report).lower())

    def test_fictional_register(self):
        _, rows = fixtures()
        report = check(eligible(rows, True).items(), eligible(rows).items())
        self.assertEqual(report["checkout_lines"], 52)
        self.assertEqual(report["outcomes"]["shorter_prefix"], 49)
        self.assertEqual(report["outcomes"]["same"], 3)
        self.assertEqual(report["longest"], 32)
        self.assertEqual(report["rows_at_longest"], 49)

    def test_no_description(self):
        report = check([("1", "unknown")], [("1", "some name")])
        self.assertEqual(report["outcomes"]["missing_text"], 1)
        self.assertEqual(report["rows_at_longest"], 0)
        self.assertIsNone(report["longest"])

    def test_bad_or_extra_fields(self):
        for invalid in ["SKU,Item Name,Notes\n", "SKU,Item Name\nx\n",
                        "SKU,Item Name\nx,y,z\n", "SKU,SKU\n"]:
            with self.assertRaises(ValueError):
                compare(pairs("Item Name (At Checkout)", []), StringIO(invalid))
