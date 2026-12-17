from copy import deepcopy
import unittest
from unittest.mock import patch

from scripts import validate_jeans as v
from scripts.pilot_demo import example as pilot_example


class JeansValidation(unittest.TestCase):
    def setUp(self):
        self.batch, self.sources, self.targets = v.example()

    def report(self):
        return v.research.research(self.batch, self.sources, demo=True)

    def score(self, report=None):
        return v.score(self.batch, self.sources, self.targets, report or self.report(), demo=True)

    def test_matched_comparison_and_coverage(self):
        result = self.score()
        self.assertFalse(result["publication_allowed"])
        self.assertEqual(result["held_out"], 5)
        self.assertEqual(result["targets_by_spec"], [2, 2, 1])
        self.assertEqual(result["by_brand"], dict(count=4, median_absolute_error_cents=105,
                                                  median_signed_error_cents=-25, share_above_paid=.5))
        self.assertEqual(result["pooled"]["median_absolute_error_cents"], 120)
        self.assertEqual(result["paired"]["pooled"]["median_absolute_error_cents"], 85)

    @patch.object(v.research, "model_review")
    def test_frozen_predictions_and_new_answers(self, model):
        report = self.report()
        before = self.score(report)
        self.targets[0]["paid_cents"] += 300
        after = self.score(report)
        self.assertEqual(before["training_sha256"], after["training_sha256"])
        self.assertNotEqual(before["targets_sha256"], after["targets_sha256"])
        self.assertNotEqual(before["by_brand"], after["by_brand"])
        self.batch["sales"][0]["paid_cents"] += 300
        with self.assertRaises(ValueError):
            self.score(report)
        model.assert_not_called()

    def test_overlaps_and_ineligible_targets(self):
        first = self.batch["sales"][0]
        changes = [{k: first[k]} for k in ("id", "seller", "evidence", "checkout")]
        changes.extend([dict(blind_match_item_id=None), dict(status="refunded"), dict(verified=False), dict(paid_cents=0),
                        dict(sold_on="2026-07-01"), dict(sold_on="2026-06-29"), dict(quantity=2), dict(kind="coat"),
                        dict(condition="excellent"), dict(checkout=self.targets[1]["checkout"])])
        for change in changes:
            with self.subTest(change=change), self.assertRaises(ValueError):
                self.targets[0] = dict(v.example()[2][0], **change)
                self.score()

    def test_cannot_compare_different_sizes_or_look_ahead(self):
        self.batch["items"] = deepcopy(self.batch["items"])
        self.batch["items"][1]["attributes"]["size"] = "32x30"
        with self.assertRaisesRegex(ValueError, "Only brand"):
            self.score()
        self.batch, _, _ = v.example()
        self.batch["sales"][0]["sold_on"] = self.batch["as_of"]
        with self.assertRaisesRegex(ValueError, "Earlier sales"):
            self.score()

    @patch.object(v.research, "model_review")
    def test_authorized_replay_uses_only_previously_recorded_reviews(self, model):
        self.batch["mode"] = "approved_public"
        fixture = dict(pilot_example()["sources"]["demo"], approved_uses=sorted(v.research.REQUIRED_USES))
        sources = {"test": fixture}
        for row in self.batch["sales"] + self.targets:
            row["source"] = "test"
        model.return_value = {"decisions": {str(i): "match" for i in range(1, 13)}}
        report = v.research.research(self.batch, sources, ai=True)
        model.reset_mock()
        result = v.score(self.batch, sources, self.targets, report)
        self.assertEqual(result["report_sha256"], v.research.digest(report))
        self.assertEqual(result["held_out"], 5)
        fixture["approved_uses"] = []
        with self.assertRaisesRegex(ValueError, "Unapproved"):
            v.score(self.batch, sources, self.targets, report)
        model.assert_not_called()

    def test_training_evidence_needs_to_have_been_available(self):
        self.batch["sales"][0]["available_on"] = self.batch["as_of"]
        with self.assertRaisesRegex(ValueError, "unavailable"):
            self.score()

    def test_no_supported_sales_and_unresolved_comparisons(self):
        self.batch["sales"] = self.batch["sales"][:4]
        self.assertEqual(self.score()["paired"]["by_brand"], v.metrics([]))
        self.batch, _, _ = v.example()
        report = self.report()
        report["reviews"]["offline_labels"]["decisions"]["1"] = "uncertain"
        _, groups = v.research.prepare(self.batch)
        report["results"] = [v.research.evaluate(g, report["reviews"]) for g in groups]
        result = self.score(report)
        self.assertEqual(result["by_brand"]["count"], 2)
        self.assertEqual(result["pooled"], v.metrics([]))
