import csv
import hashlib
import io
import json
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
import unittest

from scripts import build_catalog as build


class CatalogTests(unittest.TestCase):
    def test_previous_ids_and_distinct_products(self):
        preview = json.loads((build.OUTPUT / "2026.1/catalog.json").read_bytes())
        current = {row["id"]: row for row in build.catalog()["items"]}
        for item in preview["items"]:
            self.assertIn(item["id"], current)
        by_name = {row["name"]: row for row in current.values()}
        for a, b in [("Pepper shaker", "Pepper mill"), ("Salt shaker", "Salt cellar"),
                     ("Telephoto lens", "Zoom lens"), ("Printer", "Inkjet printer")]:
            self.assertNotEqual(by_name[a]["id"], by_name[b]["id"])
            self.assertNotIn(b.lower(), by_name[a]["aliases"])
        self.assertEqual(current["DV-00440"]["group_id"], "SPE")

    def test_release_files_match_sources(self):
        data = build.catalog()
        self.assertEqual(data["item_count"], 2011)
        self.assertEqual(len(data["groups"]), 100)
        self.assertEqual(len({g["category"] for g in data["groups"].values()}), 20)
        files = build.exports(data)
        for name, content in files.items():
            self.assertEqual((build.OUTPUT / name).read_bytes(), content, name)
        manifest = json.loads(files["catalog.json"])
        self.assertEqual(manifest["valuation_count"], 0)
        self.assertEqual(manifest["kind"], "item_catalog")
        self.assertEqual(manifest["license"], build.LICENSE)
        self.assertEqual(len(manifest["files"]), 2)
        for name, digest in manifest["files"].items():
            self.assertEqual(hashlib.sha256(files[name]).hexdigest(), digest)

    def test_flat_and_structured_records_agree(self):
        data = json.loads((build.OUTPUT / build.EDITION / "catalog.json").read_bytes())
        rows = list(csv.DictReader(io.StringIO((build.OUTPUT / build.EDITION / "catalog.csv").read_text())))
        self.assertEqual(len(rows), len(data["items"]))
        for row, item in zip(rows, data["items"]):
            for k in ("id", "group_id", "name", "status"):
                self.assertEqual(row[k], item[k])
            self.assertEqual(row["aliases"], "|".join(item["aliases"]))
            self.assertEqual(item["status"], "unpriced")
            self.assertIsNone(item["unit_fmv_cents"])
            self.assertEqual(row["unit_fmv_cents"], "")
            self.assertEqual(row["edition"], data["edition"])
            for k, v in data["groups"][item["group_id"]].items():
                self.assertEqual(row[k], v)

    def test_pilot_types_have_stable_ids(self):
        names = {r["name"]: r["id"] for r in build.catalog()["items"]}
        self.assertEqual({name: names[name] for name in
                          ["T-shirt", "Jeans", "Winter coat", "Sneakers", "Table lamp",
                           "Dining chair", "Toaster", "Pressure cooker"]},
                         {"T-shirt": "DV-01401", "Jeans": "DV-01421", "Winter coat": "DV-01520",
                          "Sneakers": "DV-01620", "Table lamp": "DV-01101", "Dining chair": "DV-01083",
                          "Toaster": "DV-00901", "Pressure cooker": "DV-00921"})

    def test_bad_input_fails_before_export(self):
        with TemporaryDirectory() as temp:
            root = Path(temp)
            shutil.copy(build.SOURCE / "groups.csv", root)
            source = (build.SOURCE / "items.csv").read_text()
            for bad in ("DV-00002,ELA,Extra item,", "DV-09999,ZZZ,Extra item,",
                        "DV-09999,ELA,Lap-top,", "DV-09999,ELA,Extra item,tee",
                        "DV-09999,ELA,=1+1,", "DV-09999,ELA,Extra item,,$5"):
                with self.subTest(bad=bad), self.assertRaises(ValueError):
                    (root / "items.csv").write_text(source + bad + "\n")
                    build.catalog(root)
