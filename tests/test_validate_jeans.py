from copy import deepcopy
import unittest
from unittest.mock import patch

from scripts import validate_jeans as v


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
        changes.extend([dict(status="refunded"), dict(verified=False), dict(paid_cents=0),
                        dict(sold_on="2026-06-29"), dict(quantity=2), dict(kind="coat"),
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
