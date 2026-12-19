"""Build a frozen market comparison release offline, never a per-gift price."""
import argparse
import csv
from datetime import date
from decimal import Decimal
import hashlib
import io
import json
from pathlib import Path
import re

if __package__:
    from .market_context import catalog, SOURCE, CSV_URL
else:
    from market_context import catalog, SOURCE, CSV_URL

ROOT = Path(__file__).resolve().parents[1]
EDITION = "resale-2026-11"
SNAPSHOT = ROOT / "data" / EDITION / "final.csv"
OUTPUT = ROOT / "public/data" / EDITION
LICENSE = "https://creativecommons.org/licenses/by/4.0/"
CREDIT = 'Mustgo, "Mustgo open data: used resale prices", checked 2026-12-18'
NOTICE = "Used eBay sales summary, 90 days before check. No item-specific condition, location or shipping verification. Not donation FMV."
CHANGES = "Final November 2026 only, screened, reordered and converted to USD cents by DonationValues.org."
FIELDS = "month month_final item_id brand item type median_usd low_usd high_usd sales_count date_checked".split()
SNAPSHOT_HASH = "26c6e1191ccfe365d54bb09c3a4f793253b86615a39c827cd4369c43d21e7d06"
SOURCE_HASH = "9680f15d030b3db62516835f71cced1117f41d997cb57d73505adf5aeed60500"
JSON_HASH = "56af55ef4135cde0b1c97a852de4fbf3f0b38ba38206e3cd87b50519f82b3969"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def table(rows):
    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=list(rows[0]), lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    return buf.getvalue().encode()


def normalize(raw):
    reader = csv.DictReader(io.StringIO(raw.decode("utf-8-sig")))
    if reader.fieldnames != FIELDS:
        raise ValueError("Unexpected source fields")
    rows = [r for r in reader if r["month"] == "2026-11" and r["month_final"] == "true"]
    if len(rows) != 294 or len({r["item_id"] for r in rows}) != len(rows):
        raise ValueError("Incomplete or duplicate source rows")
    for r in rows:
        if not re.fullmatch(r"[a-z0-9-]+", r["item_id"]):
            raise ValueError("Invalid source ID")
        for s in r.values():
            if not s or s.lstrip().startswith(("=", "+", "-", "@")) or not s.isprintable():
                raise ValueError("Unsafe source field")
        for k in ("low_usd", "median_usd", "high_usd"):
            if not re.fullmatch(r"[0-9]+[.][0-9]{2}", r[k]):
                raise ValueError("Expected exact dollars and cents")
    return table(sorted(rows, key=lambda r: r["item_id"]))


def check_source(raw, companion):
    payload = json.loads(companion)
    if payload["license"] != LICENSE or payload["documentation"] != SOURCE:
        raise ValueError("Check source permission")
    for r in payload["rows"]:
        r["month_final"] = str(r["month_final"]).lower()
        for field in ("low_usd", "median_usd", "high_usd"):
            value = Decimal(str(r[field]))
            if value != value.quantize(Decimal("0.01")):
                raise ValueError("Unexpected precision")
            r[field] = format(value, ".2f")
    alt = table(payload["rows"])
    if normalize(raw) != normalize(alt) or normalize(raw) != SNAPSHOT.read_bytes():
        raise ValueError("Source mismatch")


def exports():
    raw = SNAPSHOT.read_bytes()
    if normalize(raw) != raw or digest(raw) != SNAPSHOT_HASH:
        raise ValueError("Snapshot changed. Create a new release.")
    eligible, stats = catalog(raw, date(2026, 12, 18))
    if len(eligible) != 286 or stats["rejected"] != {"below_source_minimum": 8}:
        raise ValueError("Unexpected selection")
    rows = []
    for r in eligible.values():
        entry = {k: r[k] for k in ("item_id", "brand", "item", "type", "date_checked")}
        for k in ("median", "low", "high"):
            entry[k + "_cents"] = int(Decimal(r[k + "_usd"]) * 100)
        rows.append(dict(entry, sales_count=int(r["sales_count"]), edition=EDITION,
                         source=SOURCE, credit=CREDIT, license=LICENSE, changes=CHANGES, notice=NOTICE))
    files = {"items.csv": table(rows), "items.json": (json.dumps(rows, ensure_ascii=False, indent=2) + "\n").encode()}
    manifest = dict(edition=EDITION, source=CSV_URL, source_sha256=SOURCE_HASH,
                    companion=CSV_URL.replace(".csv", ".json"), companion_sha256=JSON_HASH,
                    snapshot_sha256=digest(raw), credit=CREDIT, documentation=SOURCE,
                    license=LICENSE, changes=CHANGES, notice=NOTICE, screening=stats,
                    download_rows=584, provisional_rows_omitted=290,
                    prices="USD cents. low = P25, median = P50, high = P75. No per-gift valuation.",
                    files={name: digest(data) for name, data in files.items()})
    files["manifest.json"] = (json.dumps(manifest, indent=2) + "\n").encode()
    return files


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--verify-source", nargs=2, type=Path, metavar=("CSV", "JSON"))
    args = parser.parse_args()
    if args.verify_source:
        check_source(*(p.read_bytes() for p in args.verify_source))
    for name, data in exports().items():
        path = OUTPUT / name
        if args.check:
            if path.read_bytes() != data:
                raise SystemExit("Stale file: " + name)
        else:
            OUTPUT.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
    print(EDITION, "286 published summaries, 8 excluded, 0 donation values")
