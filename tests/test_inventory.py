import json
from pathlib import Path
import tempfile
import unittest

from scripts import inventory_test as bench
from scripts.research import MODELS, parse_decisions


class InventoryTest(unittest.TestCase):
    def setUp(self):
        self.targets, self.rows = bench.fixtures()
        self.inputs = bench.eligible(self.rows)
        self.reviews = {m: dict.fromkeys(self.inputs) for m in MODELS}

    def test_only_frozen_text_and_refs(self):
        self.assertEqual(len(self.rows), 60)
        self.assertEqual(len(self.inputs), 52)
        self.assertCountEqual([r["expected"] for r in self.rows if r["expected"]], self.targets)
        prompt = bench.prompt_for(self.targets, self.inputs)
        self.assertEqual(json.loads(prompt.removeprefix(bench.PROMPT)), {
            "targets": self.targets,
            "inventory": {r["ref"]: r["text"] for r in self.rows if r["grade"] == "good"},
        })
        self.assertEqual(bench.eligible(self.rows, True),
                         {k: v[:32] for k, v in self.inputs.items()})
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "cases.csv"
            path.write_text("ref,text,grade,expected,reason\n")
            with self.assertRaises(ValueError):
                bench.frozen(path, bench.CASES)

    def test_reject_bad_output(self):
        for invalid in [{"extra": None}, {"r01": "99"}, {"r01": 1}, {"r01": []}]:
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                bad = dict(self.reviews)
                bad[MODELS[0]] = dict(self.reviews[MODELS[0]], **invalid)
                bench.evaluate(self.targets, self.rows, bad)
        del self.reviews[MODELS[0]]["r01"]
        with self.assertRaises(ValueError):
            bench.evaluate(self.targets, self.rows, self.reviews)
        del self.reviews[MODELS[0]]
        with self.assertRaises(ValueError):
            bench.evaluate(self.targets, self.rows, self.reviews)

    def test_disagreement_and_shared_mistakes(self):
        a, b = (self.reviews[m] for m in MODELS)
        a["r04"] = "16"
        a["r05"] = b["r05"] = "01"
        a["r01"] = b["r01"] = "29"
        result = bench.evaluate(self.targets, self.rows, self.reviews)
        self.assertEqual(result["disagreements"], ["r04"])
        self.assertEqual(result["agreement"]["false_matches"], ["r01", "r05"])
        self.assertEqual(len(result["agreement"]["missed_targets"]), 30)
        self.assertEqual(result[MODELS[0]]["correct_matches"], 1)

    def test_parse_wrapped_json_only(self):
        self.assertEqual(parse_decisions('```json\n{"x":null}\n```'), {"x": None})
        for bad in ['```json\n{"x":1,"x":2}\n```', 'Here: {"x":2}', '{} {}']:
            with self.assertRaises(ValueError):
                parse_decisions(bad)

    def test_offline_results(self):
        for file, correct, false in [("predictions", 30, []), ("short", 0, ["r09"]),
                                     ("position", 6, [])]:
            targets, rows = bench.fixtures(file == "position")
            path = bench.DOCS / "inventory-test" / (file + ".json")
            reviews = json.loads(path.read_text(), object_pairs_hook=bench.unique_keys)
            report = bench.evaluate(targets, rows, reviews, file != "predictions")
            self.assertEqual(report["agreement"]["correct_matches"], correct)
            self.assertEqual(report["agreement"]["false_matches"], false)
            if file != "predictions":
                self.assertEqual(report["agreement_below_limit"]["false_matches"], [])
        short = bench.eligible(rows, True)
        self.assertEqual(sum(len(v) == 32 for v in short.values()), 18)
        self.assertEqual(sum(len(v.rstrip()) == 32 for v in short.values()), 11)
