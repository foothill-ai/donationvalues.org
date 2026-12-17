import json
import unittest
from datetime import date
from unittest.mock import patch

from scripts import market_context as m


HEADER = "month,month_final,item_id,brand,item,type,median_usd,low_usd,high_usd,sales_count,date_checked\n"
ROW = "2026-11,true,example,Example,raincoat,Outerwear,28.10,14.00,32.00,15,2026-11-27\n"
AS_OF = date(2026, 12, 15)


def sample(*rows):
    return (HEADER + "".join(rows)).encode()


class MarketContext(unittest.TestCase):
    def test_uses_one_final_month_and_never_estimates(self):
        future = ROW.replace("2026-11", "2026-12")
        old = ROW.replace("2026-11", "2026-09")
        draft = ROW.replace("true", "false").replace("example", "draft")
        report = m.lookup(sample(ROW, future, old, draft), AS_OF, ["example", "draft"], False)
        self.assertFalse(report["publication_allowed"])
        self.assertEqual(report["findings"][0]["summary"]["month"], "2026-11")
        self.assertIsNone(report["findings"][0]["unit_fmv_cents"])
        self.assertEqual(report["findings"][1]["status"], "no_match")
        self.assertEqual(m.catalog(sample(ROW), date(2026, 11, 30))[0], {})
        self.assertEqual(m.catalog(sample(ROW), date(2027, 3, 1))[0], {})

    def test_quarantine_inconsistent_summary(self):
        for raw in [sample(ROW, ROW), sample(ROW.replace(",15,", ",14,")),
                    sample(ROW.replace("28.10", "50.00"))]:
            self.assertEqual(m.catalog(raw, AS_OF)[0], {})

    @patch.object(m, "model_review")
    def test_price_blind_match_and_disagreement(self, model):
        def review(name, prompt):
            self.assertNotIn("28.10", prompt)
            self.assertNotIn("2026-11", prompt)
            self.assertIn("raincoat", json.loads(prompt.removeprefix(m.PROMPT))["catalog"]["1"])
            return {"decisions": {"1": "1", "2": "1" if name == m.MODELS[0] else None}}
        model.side_effect = review
        report = m.lookup(sample(ROW), AS_OF, ["raincoat", "jacket"], True)
        self.assertEqual(model.call_count, 2)
        self.assertEqual([r["status"] for r in report["findings"]], ["market_context_only", "no_match"])
        self.assertEqual(report["reviews"][m.MODELS[0]]["decisions"]["1"], "example")

    @patch.object(m, "model_review")
    def test_no_unneeded_requests_or_invented_refs(self, model):
        m.lookup(sample(ROW), date(2026, 9, 1), ["raincoat"], True)
        with self.assertRaises(ValueError):
            m.lookup(sample(ROW), AS_OF, ["raincoat $99"], True)
        model.assert_not_called()
        model.return_value = {"decisions": {"1": "999"}}
        with self.assertRaises(ValueError):
            m.lookup(sample(ROW), AS_OF, ["raincoat"], True)
