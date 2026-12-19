import csv
import io
import json
import unittest
from decimal import Decimal
from scripts import build_resale as b


class ResaleTests(unittest.TestCase):
    def test_every_public_figure(self):
        files = b.exports()
        for name, data in files.items():
            self.assertEqual(data, (b.OUTPUT / name).read_bytes())
        manifest = json.loads(files["manifest.json"])
        for name, sha in manifest["files"].items():
            self.assertEqual(b.digest(files[name]), sha)
        rows = json.loads(files["items.json"])
        csv_rows = list(csv.DictReader(io.StringIO(files["items.csv"].decode())))
        self.assertEqual(csv_rows, [{k: str(v) for k, v in r.items()} for r in rows])
        with b.SNAPSHOT.open(encoding="utf-8", newline="") as f:
            source = {r["item_id"]: r for r in csv.DictReader(f) if int(r["sales_count"]) >= 15}
        self.assertEqual(set(source), {r["item_id"] for r in rows})
        self.assertEqual(len({(r["brand"], r["item"]) for r in rows}), 286)
        self.assertEqual(len({r["type"] for r in rows}), 11)
        for row in rows:
            original = source[row["item_id"]]
            for field in ("brand", "item", "type", "date_checked"):
                self.assertEqual(row[field], original[field])
            for price in ("low", "median", "high"):
                self.assertEqual(row[price + "_cents"], Decimal(original[price + "_usd"]) * 100)
            self.assertEqual(row["sales_count"], int(original["sales_count"]))
            self.assertEqual(row["license"], b.LICENSE)
            self.assertEqual(row["source"], b.SOURCE)
            self.assertNotIn("unit_fmv_cents", row)

    def test_source_exports(self):
        raw = b.SNAPSHOT.read_bytes()
        rows = list(csv.DictReader(io.StringIO(raw.decode())))
        for row in rows:
            row["month_final"] = True
            row["median_usd"] = float(row["median_usd"])
        payload = dict(license=b.LICENSE, documentation=b.SOURCE, rows=rows)
        b.check_source(raw, json.dumps(payload))
        rows[0]["median_usd"] = 1
        with self.assertRaises(ValueError):
            b.check_source(raw, json.dumps(payload))
        payload["license"] = "unknown"
        with self.assertRaisesRegex(ValueError, "permission"):
            b.check_source(raw, json.dumps(payload))

    def test_reject_bad_snapshot(self):
        raw = b.SNAPSHOT.read_bytes()
        for bad in (raw + raw.splitlines(keepends=True)[1], raw.replace(b"23.39", b"23.391", 1),
                    raw.replace(b"7 For All Mankind", b"=formula", 1), raw.replace(b"true", b"false", 1)):
            with self.assertRaises(ValueError):
                b.normalize(bad)
