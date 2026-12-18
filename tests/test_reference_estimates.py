import csv
import hashlib
import io
import json
import shutil
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from scripts import build_estimates as builder


class ReferenceEstimates(unittest.TestCase):
    def test_batch_provenance(self):
        def read(name):
            return (builder.BASE / name).read_text(encoding="utf-8")

        targets = list(csv.DictReader(io.StringIO(read("targets.csv"))))
        opinions = list(csv.DictReader(io.StringIO(read("opinions.csv"))))
        self.assertEqual([r["id"] for r in targets], [r["id"] for r in opinions])
        batches = json.loads(read("batches.json"))
        expected = {}
        for run in "abc":
            def order(row):
                return hashlib.sha256(f"DV-2026.1|{run}|{row['id']}".encode()).digest()

            rows = sorted(targets, key=order)
            for i in range(0, len(rows), 40):
                expected[f"{run}{i // 40:02}"] = rows[i:i + 40]

        accepted = {}
        rejected = []
        for batch in batches:
            self.assertEqual(set(batch), {"attempt", "prompt_sha256", "accepted", "response"})
            key, attempt = batch["attempt"].split("-")
            rows = expected[key]
            payload = io.StringIO()
            csv.writer(payload, lineterminator="\n").writerows(row.values() for row in rows)
            prompt = read("prompt.txt") + "\n" + payload.getvalue()
            self.assertEqual(hashlib.sha256(prompt.encode()).hexdigest(), batch["prompt_sha256"])
            if not batch["accepted"]:
                rejected.append(batch["attempt"])
                continue
            self.assertEqual(attempt, "1" if key == "a05" else "0")
            self.assertNotIn(key, accepted)
            prices = {r["id"]: r[key[0]] for r in opinions}
            self.assertEqual(list(csv.reader(io.StringIO(batch["response"]))),
                             [[r["id"], prices[r["id"]]] for r in rows])
            accepted[key] = True
        self.assertEqual(rejected, ["a05-0"])
        self.assertEqual(set(accepted), set(expected))

    def test_limits_and_median(self):
        self.assertEqual(builder.select([175, 100, 143]), (143, "included"))
        self.assertEqual(builder.select([176, 100, 143]), (None, "spread"))
        self.assertEqual(builder.select([0, 1, 1]), (None, "abstained"))
        self.assertEqual(builder.select([5000] * 3), (5000, "included"))
        self.assertEqual(builder.select([5001] * 3), (None, "limit"))
        for invalid in ([3, 3], [-1, 3, 4], [True, 1, 1], [1, 1.2, 2]):
            with self.assertRaises(ValueError):
                builder.select(invalid)

    def test_checksums_and_outputs(self):
        files = builder.exports()
        for name, data in files.items():
            self.assertEqual((builder.OUTPUT / name).read_bytes(), data, name)
        manifest = json.loads(files["manifest.json"])
        self.assertEqual(manifest["screening"], {"included": 339, "spread": 155})
        for name, digest in manifest["files"].items():
            self.assertEqual(hashlib.sha256(files[name]).hexdigest(), digest)
        for name, digest in manifest["inputs"].items():
            self.assertEqual(hashlib.sha256((builder.BASE / name).read_bytes()).hexdigest(), digest)

    def test_disclosure_consistency(self):
        files = builder.exports()
        data = json.loads(files["estimates.json"])
        flat = list(csv.DictReader(io.StringIO(files["estimates.csv"].decode())))
        self.assertEqual(len(flat), data["item_count"])
        self.assertEqual(len({r["id"] for r in flat}), 339)
        self.assertEqual(len({r["category"] for r in flat}), 16)
        self.assertEqual(data["sales_count"], 0)
        self.assertEqual(data["kind"], "ai_reference_estimates")
        for row, item in zip(flat, data["items"], strict=True):
            for field in ("id", "name", "category", "unit", "assumption", "estimate_cents"):
                self.assertEqual(row[field], str(item[field]))
            for field in ("notice", "condition", "market", "model", "license", "as_of"):
                self.assertEqual(row[field], data[field])
            values = [int(row[k + "_cents"]) for k in "abc"]
            self.assertEqual(values, item["inputs_cents"])
            self.assertEqual(sorted(values)[1], item["estimate_cents"])
            self.assertLessEqual(4 * max(values), 7 * min(values))
        by_id = {i["id"]: i for i in data["items"]}
        self.assertEqual(by_id["DV-01421"]["inputs_cents"], [500, 800, 700])
        self.assertEqual(by_id["DV-01620"]["unit"], "one pair")
        self.assertEqual(by_id["DV-01956"]["unit"], "one set")
        self.assertNotIn("DV-00001", by_id)

    def test_rejects_unknown_missing_duplicate_and_malformed(self):
        for name, old, new in [
            ("opinions.csv", "DV-00101", "DV-00102"),
            ("opinions.csv", "DV-00101", "DV-09999"),
            ("opinions.csv", "DV-00101,", "DV-00101,=2+3,"),
            ("targets.csv", "Hardcover novel", "Hardback"),
            ("targets.csv", "one book", "=danger"),
        ]:
            with self.subTest(name=name, new=new), TemporaryDirectory() as directory:
                base = Path(directory) / "input"
                shutil.copytree(builder.BASE, base)
                path = base / name
                path.write_text(path.read_text().replace(old, new, 1))
                with self.assertRaises(ValueError):
                    builder.build(base)
