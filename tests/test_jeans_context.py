from datetime import date
import unittest

from scripts.jeans_context import compare


HEADER = "month,month_final,item_id,brand,item,type,median_usd,low_usd,high_usd,sales_count,date_checked\n"
ROWS = [
    "2026-11,true,a,A,Jeans,Jeans,10,8,20,15,2026-11-18\n",
    "2026-11,true,b,B,jeans,Jeans,20,20,20,100,2026-11-18\n",
    "2026-11,true,c,C,Jeans,Jeans,30,20,40,15,2026-11-18\n",
]


def run(rows):
    return compare((HEADER + "".join(rows)).encode(), date(2026, 12, 15))


class JeansContext(unittest.TestCase):
    def test_excludes_own_brand_and_counts_boundaries(self):
        extra = ROWS[0].replace(",a,", ",d,")
        report = run(ROWS + [extra.replace("true", "false"), extra.replace(",Jeans,", ",Boots,", 1).replace(",d,", ",e,")])
        self.assertEqual(report["brand_count"], 3)
        self.assertEqual(report["highest_to_lowest_brand_median_ratio"], 3)
        self.assertEqual(report["other_brands_reference_above_middle_half"], 1)
        self.assertEqual(report["other_brands_reference_below_middle_half"], 1)
        self.assertEqual(report["other_brands_reference_inside_or_at_boundary"], 1)
        self.assertFalse(report["publication_allowed"])

    def test_incomparable_groups(self):
        for rows in [ROWS[:2], ROWS + [ROWS[1].replace(",b,B,", ",d,b,")],
                     ROWS[:2] + [ROWS[2].replace("2026-11", "2026-10")]]:
            with self.assertRaisesRegex(ValueError, "distinct brands from one final month"):
                run(rows)
