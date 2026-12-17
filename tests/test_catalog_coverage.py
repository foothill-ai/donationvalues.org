import json
import unittest
from datetime import date

from scripts.catalog_coverage import compare, report


class NameOverlap(unittest.TestCase):
    def test_separate_search_leads_and_age_conflicts(self):
        data = {"items": [
            {"id": "1", "name": "Pullover sweater", "aliases": ["sweater"]},
            {"id": "2", "name": "Jeans", "aliases": []},
            {"id": "3", "name": "T-shirt", "aliases": []},
        ]}
        rows = [{"item": s, "type": "Adult"} for s in ("sweater", "jeans", "Jeans", "T shirt", "jacket")]
        rows.append({"item": "Jeans", "type": "Kids’ clothes and shoes"})
        result = compare(data, rows)
        self.assertEqual(result["source_rows_by_outcome"], {
            "unmatched": 1, "alias_only": 1, "primary_name": 3, "child_section_deferred": 1})
        self.assertEqual(result["items_with_unique_name_or_alias_hit"], 3)
        self.assertEqual(result["items_with_primary_hit_outside_child_section"], 2)
        self.assertEqual([row["id"] for row in result["next_checks"]], ["2", "3"])

    def test_ambiguous_alias(self):
        data = {"items": [{"id": i, "name": i, "aliases": ["tee"]} for i in ("one", "two")]}
        result = compare(data, [{"item": "TEE", "type": "Shirts"}])
        self.assertEqual(result["source_rows_by_outcome"], {"ambiguous": 1})
        self.assertFalse(result["next_checks"])

    def test_no_amount_or_vendor_row_in_output(self):
        raw = (b"month,month_final,item_id,brand,item,type,median_usd,low_usd,high_usd,sales_count,date_checked\n"
               b"2026-11,true,internal-id,Example-brand,jeans,Jeans,31.97,14.01,42.09,15,2026-11-27\n")
        result = report(raw, date(2026, 12, 15))
        self.assertEqual(result["next_checks"], [{"id": "DV-01421", "name": "Jeans", "summaries": 1}])
        self.assertFalse(result["publication_allowed"])
        for hidden in ("internal-id", "Example-brand", "31.97", "14.01", "42.09"):
            self.assertNotIn(hidden, json.dumps(result))
