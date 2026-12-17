import json
from pathlib import Path
import subprocess
import sys
import unittest
from unittest.mock import patch

from scripts import research
from scripts.pilot_demo import example


SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "research.py"


def fake_review(model, prompt):
    rows = json.loads(prompt.removeprefix(research.PROMPT))
    return {"decisions": {r["key"]: "match" for r in rows}}


class TestResearch(unittest.TestCase):
    def setUp(self):
        # Exercise the external input gate with mock approvals and mock model calls only.
        fixtures = example()
        self.sources = {"fixture": dict(fixtures["sources"]["demo"],
                                        approved_uses=sorted(research.REQUIRED_USES))}
        self.batch = fixtures["input"]
        self.batch["mode"] = "approved_public"
        self.batch["items"] = self.batch["items"][:1]
        self.sales = self.batch["sales"] = self.batch["sales"][:6]
        for sale in self.sales:
            sale["source"] = "fixture"
        model = patch.object(research, "model_review", side_effect=fake_review)
        self.review = model.start()
        self.addCleanup(model.stop)

    def result(self):
        return research.research(self.batch, self.sources, ai=True)["results"][0]

    def test_offline_workflow(self):
        report = json.loads(subprocess.check_output([sys.executable, SCRIPT, "--demo"]))
        results = {r["item_id"]: r for r in report["results"]}
        self.assertEqual(report["mode"], "synthetic")
        self.assertFalse(report["publication_allowed"])
        self.assertEqual(len(results), 8)
        self.assertEqual({k for k, v in results.items() if v["status"] == "estimate"},
                         {"shirt", "jeans", "shoes", "lamp", "toaster"})
        self.assertEqual(results["shoes"]["attempts"][-1]["days"], 180)
        self.assertEqual(results["shirt"]["attempts"][0]["excluded"]["shirt-5"],
                         "repeated_checkout")
        self.assertEqual(results["cooker"]["attempts"][0]["excluded"],
                         {"cooker-4": "mismatch", "cooker-5": "attribute:model"})

    def test_unapproved_evidence_never_sent(self):
        for usage in research.REQUIRED_USES:
            with self.subTest(usage=usage):
                self.sources["fixture"]["approved_uses"] = list(research.REQUIRED_USES - {usage})
                with self.assertRaises(ValueError):
                    self.result()
        self.review.assert_not_called()

    def test_false_permission_flags_do_not_grant_access(self):
        self.sources["fixture"]["approved_uses"] = dict.fromkeys(research.REQUIRED_USES, False)
        with self.assertRaisesRegex(ValueError, "Unapproved source use"):
            self.result()
        self.review.assert_not_called()

    def test_prompt_excludes_transaction_and_amounts(self):
        self.sales[0]["paid_cents"] = 493971
        self.result()
        self.assertEqual([c.args[0] for c in self.review.call_args_list], list(research.MODELS))
        first, second = self.review.call_args_list
        self.assertEqual(first.args[1], second.args[1])
        for value in ("493971", "paid_cents", "shirt-0", "checkout", "seller", "fixture"):
            self.assertNotIn(value, first.args[1])

    def test_reject_embedded_price(self):
        self.sales[0]["notes"] = "Sticker $34"
        with self.assertRaises(ValueError):
            self.result()
        self.review.assert_not_called()

    def test_window_boundaries_and_rounding(self):
        self.sales[-1]["sold_on"] = "2026-04-02"
        result = self.result()
        self.assertEqual(result["unit_fmv_cents"], 103)
        self.assertEqual(result["observed_middle_half_cents"], [101, 104])
        self.sales[-1]["sold_on"] = "2026-04-01"
        self.assertEqual(self.result()["unit_fmv_cents"], 102)
        self.sales[-2]["sold_on"] = "2026-07-01"
        self.assertIsNone(self.result()["unit_fmv_cents"])
        self.batch["items"][0]["extend_reason"] = "Equivalent market"
        self.sales[-1]["sold_on"] = "2026-01-02"
        self.assertEqual(self.result()["unit_fmv_cents"], 102)
        self.sales[-1]["sold_on"] = "2026-01-01"
        self.assertIsNone(self.result()["unit_fmv_cents"])

    def test_later_checkout_row_does_not_remove_earlier_sale(self):
        self.sales[-1].update(checkout=self.sales[0]["checkout"], sold_on="2026-07-01")
        result = self.result()
        self.assertEqual(result["unit_fmv_cents"], 102)
        self.assertEqual(result["attempts"][0]["excluded"], {"shirt-5": "outside_window"})

    def test_known_duplicate_disqualifies_even_when_one_row_is_stale(self):
        self.sales.append(dict(self.sales[0], id="older-duplicate", sold_on="2026-04-01"))
        result = self.result()
        self.assertEqual(result["unit_fmv_cents"], 103)
        self.assertEqual(len(result["attempts"]), 1)
        self.assertEqual(result["attempts"][0]["excluded"], {
            "older-duplicate": "outside_window", "shirt-0": "repeated_checkout",
        })

    def test_extended_attempt_excludes_both_duplicate_rows(self):
        self.batch["items"][0]["extend_reason"] = "Equivalent market"
        self.sales[-2]["sold_on"] = self.sales[-1]["sold_on"] = "2026-04-01"
        self.sales.append(dict(self.sales[0], id="older-duplicate", sold_on="2026-04-01"))
        report = research.research(self.batch, self.sources, ai=True)
        result = report["results"][0]
        self.assertEqual(result["unit_fmv_cents"], 103)
        first, extended = result["attempts"]
        self.assertEqual(first["excluded"]["shirt-0"], "repeated_checkout")
        self.assertEqual(extended["excluded"], {
            "older-duplicate": "repeated_checkout", "shirt-0": "repeated_checkout",
        })
        reviewed_sales = {row["sale_id"] for row in report["comparisons"].values()}
        self.assertNotIn("older-duplicate", reviewed_sales)

    def test_minimum_sellers_and_concentration(self):
        for distribution in ("AAABBB", "AAAABC"):
            with self.subTest(distribution=distribution):
                for sale, seller in zip(self.sales, distribution):
                    sale["seller"] = seller
                self.assertEqual(self.result()["reason"], "seller_concentration")

    def test_weak_evidence_cannot_support_estimate(self):
        self.sales.pop()
        for field, invalid in (("verified", 1), ("quantity", True), ("paid_cents", 1.5),
                               ("currency", "CAD"), ("status", "refunded"), ("unit", "set"),
                               ("condition", "excellent"), ("channel", "online")):
            with self.subTest(field=field):
                with patch.dict(self.sales[0], {field: invalid}):
                    self.assertEqual(self.result()["status"], "insufficient_evidence")

    def test_disagreement_or_uncertainty_blocks_entire_result(self):
        for decision in ("mismatch", "uncertain"):
            def disagree(model, prompt):
                response = fake_review(model, prompt)
                if model == research.MODELS[1]:
                    response["decisions"]["1"] = decision
                return response
            self.review.side_effect = disagree
            result = self.result()
            self.assertEqual(result["status"], "review")
            self.assertIsNone(result["unit_fmv_cents"])

    def test_replay_checks_evidence_and_both_complete_decisions(self):
        report = research.research(self.batch, self.sources, ai=True)
        replay = research.research(self.batch, self.sources, replay=report)
        self.assertEqual(report["results"], replay["results"])
        self.assertEqual(self.review.call_count, 2)
        with patch.dict(self.sales[0], paid_cents=99999):
            with self.assertRaisesRegex(ValueError, "input differs"):
                research.research(self.batch, self.sources, replay=report)
        report["reviews"][research.MODELS[1]]["decisions"].pop("1")
        with self.assertRaisesRegex(ValueError, "every expected comparison"):
            research.research(self.batch, self.sources, replay=report)
        report["reviews"].pop(research.MODELS[1])
        with self.assertRaisesRegex(ValueError, "independent reviews"):
            research.research(self.batch, self.sources, replay=report)


if __name__ == "__main__":
    unittest.main()
