"""Publish the December reference edition from frozen opinions. Offline only."""
import argparse
import csv
import hashlib
import io
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EDITION = "2026.1"
BASE = ROOT / "estimates" / EDITION
OUTPUT = ROOT / "public" / "data" / ("estimates-" + EDITION)
CATALOG = OUTPUT.parent / "2026.2/catalog.json"
DATE = "2026-12-18"
LICENSE = "https://creativecommons.org/licenses/by/4.0/"
METHOD = "https://github.com/foothill-ai/donationvalues.org/blob/17bf89fe87df35ac8b11387b02b9eb062c551342/docs/reference-estimates.md"
NOTICE = ("AI opinion only. No sales used. Check comparable local sales, condition and "
          "donation date. You choose and document the value. No IRS approval or appraisal.")
CONDITION = "Good used, ordinary wear, clean, working and complete"
CREDIT = f"DonationValues.org, U.S. reference estimates {EDITION}"


def select(values):
    if len(values) != 3 or any(type(x) is not int or not 0 <= x < 100000 for x in values):
        raise ValueError("Expected three nonnegative amounts in cents")
    low, mid, high = sorted(values)
    if not low:
        return None, "abstained"
    if high * 4 > low * 7:
        return None, "spread"
    if mid > 5000:
        return None, "limit"
    return mid, "included"


def records(base, name, fields):
    with (base / name).open(encoding="utf-8", newline="") as stream:
        reader = csv.DictReader(stream)
        if reader.fieldnames != fields.split():
            raise ValueError(f"Unexpected columns in {name}")
        result = {}
        for row in reader:
            if None in row or any(not v or v != v.strip() or v[0] in '=+-@' or
                                  not v.isprintable() for v in row.values()):
                raise ValueError(f"Invalid field in {name} line {reader.line_num}")
            if row["id"] in result:
                raise ValueError(f"Duplicate ID in {name}")
            result[row["id"]] = row
        return result


def build(base=BASE):
    catalog = json.loads(CATALOG.read_bytes())
    index = {item["id"]: item for item in catalog["items"]}
    targets = records(base, "targets.csv", "id name unit assumption")
    opinions = records(base, "opinions.csv", "id a b c")
    if len(targets) != 494 or targets.keys() != opinions.keys():
        raise ValueError("Missing or unexpected target or opinion")
    items, counts = [], Counter()
    for key in sorted(targets):
        target = targets[key]
        if key not in index or target["name"] != index[key]["name"]:
            raise ValueError(f"Catalog mismatch for {key}")
        raw = [opinions[key][run] for run in "abc"]
        if not all(x.isascii() and x.isdecimal() and str(int(x)) == x for x in raw):
            raise ValueError(f"Invalid cents for {key}")
        values = list(map(int, raw))
        amount, status = select(values)
        counts[status] += 1
        if amount is not None:
            group = catalog["groups"][index[key]["group_id"]]
            items.append(dict(**target, category=group["category"], estimate_cents=amount,
                              inputs_cents=values))
    if len(items) < 200:
        raise ValueError("Below minimum release coverage")
    return items, dict(counts)


def encode(data):
    return (json.dumps(data, indent=2, ensure_ascii=False) + "\n").encode("utf-8")


def exports(base=BASE):
    items, counts = build(base)
    meta = dict(schema_version=1, kind="ai_reference_estimates", edition=EDITION,
                catalog_edition="2026.2", as_of=DATE, tax_year=2026,
                market="US thrift store", currency="USD", condition=CONDITION,
                model="claude-haiku-5-5", method="median_of_three_model_opinions",
                methodology=METHOD, sales_count=0, notice=NOTICE, license=LICENSE,
                attribution=CREDIT, source="https://donationvalues.org/", item_count=len(items))
    text = io.StringIO()
    out = csv.writer(text, lineterminator="\n")
    columns = "id name category unit assumption estimate_cents".split()
    attrs = "edition catalog_edition as_of market condition currency kind model method sales_count notice methodology license attribution".split()
    out.writerow(columns + ["a_cents", "b_cents", "c_cents"] + attrs)
    for row in items:
        out.writerow([row[c] for c in columns] + row["inputs_cents"] + [meta[k] for k in attrs])
    files = {"estimates.json": encode(dict(**meta, items=items)),
             "estimates.csv": text.getvalue().encode("utf-8")}
    inputs = {name: hashlib.sha256((base/name).read_bytes()).hexdigest()
              for name in ("targets.csv", "prompt.txt", "rules.md", "opinions.csv", "batches.json")}
    files["manifest.json"] = encode(dict(**meta, screening=counts, inputs=inputs,
        files={k: hashlib.sha256(v).hexdigest() for k, v in files.items()}))
    return files


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    files = exports()
    if not args.check:
        OUTPUT.mkdir(parents=True, exist_ok=True)
    for name, content in files.items():
        path = OUTPUT / name
        if args.check:
            if not path.exists() or path.read_bytes() != content:
                raise SystemExit(f"Missing or stale export: {name}")
        else:
            path.write_bytes(content)
    print(EDITION, json.loads(files["manifest.json"])["screening"])
