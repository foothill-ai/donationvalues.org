"""Screen an authorized local Mercari seller CSV for jeans leads."""

import argparse
from collections import Counter
import csv
from datetime import date
from io import StringIO
import json
from pathlib import Path
import re
import sys


HEADER = ("Item ID", "Sold Date", "Completed Date", "Canceled Date",
          "Item Title", "Order Status", "Item Price")
DEMO = ",".join(HEADER) + """
m01,4/2/2026,4/5/2026,,Straight Leg Jeans,Completed,$12.00
b02,2026-06-30,2026-06-30,,Bootcut Jeans,Completed,15
m03,2026-04-01,2026-04-03,,Jeans,Completed,12
m04,2026-07-01,2026-07-02,,Jeans,Completed,12
m05,2026-06-30,2026-07-01,,Jeans,Completed,12
m06,2026-06-29,,,Jeans,In Progress,12
m07,2026-06-29,,2026-07-01,Jeans,Canceled,12
m08,2026-06-28,2026-06-29,,Jeans,Completed,0
m09,2026-06-28,2026-06-29,,Jeans,Completed,12
m09,2026-06-28,,2026-07-01,Jeans,Canceled,12
m10,2026-06-28,2026-06-29,,Lot of 2 Jeans,Completed,12
m11,2026-06-28,2026-06-29,,Belt for Jeans,Completed,12
m12,2026-06-28,2026-06-29,,Denim,Completed,12
m13,2026-06-28,2026-06-29,,Cotton T-shirt,Completed,12
x14,2026-06-28,2026-06-29,,Jeans,Completed,12
m15,6/31/2026,2026-06-30,,Jeans,Completed,12
"""
DEMO_CUTOFF = date(2026, 6, 30)
OUTCOMES = (
    "jeans_leads",
    "flagged_lot_or_bundle",
    "flagged_accessory",
    "ambiguous_title",
    "other_title",
    "invalid_item_id",
    "repeated_item_id",
    "invalid_date",
    "outside_sale_window",
    "completed_after_cutoff",
    "not_completed_or_canceled",
    "invalid_item_price",
)
CHECKS_STILL_NEEDED = (
    "receipt and item amount after coupons with separate charges",
    "single-item quantity",
    "condition at checkout",
    "checkout identity and independent sellers",
    "subsequent reversals",
    "rights for analysis, retention and publication",
)
ISO_DATE = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}")
US_DATE = re.compile(r"([0-9]{1,2})/([0-9]{1,2})/([0-9]{4})")
ITEM_ID = re.compile(r"[mb]\S+")
ITEM_PRICE = re.compile(r"\$?(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)(?:\.[0-9]{1,2})?")
JEANS = re.compile(r"\bjeans\b")
RELATED = re.compile(r"\b(?:jean|denim|jeggings|jorts|dungarees)\b")
WAIST_INSEAM = re.compile(r"\b\d{2}\s*[x×]\s*\d{2}\b")
MARKED_SIZE = re.compile(r"(?:\b(?:size|sz)\.?\s*[:#-]?|#)\s*\d{1,2}\b")
UNCLEAR_COUNT = re.compile(r"\b[2-9]\s+jeans\b")
LOT = re.compile(
    r"\b(?:lots?|bundles?|packs?|multipacks?|sets?|combos?|pairs)\b"
    r"|\b(?:two|three|four|five)\s+(?:pairs?\s+of\s+)?jeans\b"
    r"|\b(?:[2-9]|[1-9][0-9]+)\s+pair\b"
    r"|(?<!\w)[x×]\s*(?:[2-9]|[1-9][0-9]+)\b"
    r"|\b(?:[2-9]|[1-9][0-9]+)\s*(?:[x×]|pr)\s+jeans\b"
)
ACCESSORY = re.compile(
    r"\b(?:belts?|buckles?|patch(?:es)?|extenders?|chains?|charms?|buttons?)\s+"
    r"(?:for\s+)?(?:denim\s+)?jeans\b"
    r"|\bjeans\s+(?:belts?|buckles?|patch(?:es)?|extenders?|chains?|charms?|buttons?)\b"
    r"(?!\s+(?:fly|loops?)\b)"
    r"|\b(?:doll|dolls|barbie|costume)\b"
)
OTHER_GARMENT = re.compile(r"\b(?:jackets?|skirts?|shorts|shirts?|vests?|bags?|"
                           r"overalls?|dresses?|jorts|jeggings)\b")


def parse_date(value, *, iso_only=False):
    if ISO_DATE.fullmatch(value):
        return date.fromisoformat(value)
    if not iso_only and (match := US_DATE.fullmatch(value)):
        month, day, year = map(int, match.groups())
        return date(year, month, day)
    raise ValueError("Unsupported date")


def screen_row(row, cutoff):
    title = row["Item Title"].casefold()
    if not JEANS.search(title):
        if not title or RELATED.search(title):
            return "ambiguous_title"
        return "other_title"
    without_sizes = WAIST_INSEAM.sub(" ", title)
    if LOT.search(without_sizes):
        return "flagged_lot_or_bundle"
    if ACCESSORY.search(title):
        return "flagged_accessory"
    if OTHER_GARMENT.search(title) or UNCLEAR_COUNT.search(MARKED_SIZE.sub(" ", without_sizes)):
        return "ambiguous_title"

    if row["Order Status"].casefold() != "completed" or row["Canceled Date"]:
        return "not_completed_or_canceled"
    try:
        sold = parse_date(row["Sold Date"])
        completed = parse_date(row["Completed Date"])
    except ValueError:
        return "invalid_date"
    if completed < sold:
        return "invalid_date"
    if not 0 <= (cutoff - sold).days < 90:
        return "outside_sale_window"
    if completed > cutoff:
        return "completed_after_cutoff"
    amount = row["Item Price"]
    if not ITEM_PRICE.fullmatch(amount) or not re.search(r"[1-9]", amount):
        return "invalid_item_price"
    return "jeans_leads"


def assess(stream, cutoff):
    reader = csv.DictReader(stream, strict=True)
    headings = reader.fieldnames or []
    if not set(HEADER).issubset(headings) or "" in headings or len(set(headings)) != len(headings):
        raise ValueError("Missing or ambiguous headers")

    # Keep only the ID and provisional outcome so every copy of a repeated ID
    # can be quarantined, including copies that disagree on title or status.
    rows = []
    ids = Counter()
    for record in reader:
        if None in record or None in record.values():
            raise ValueError("Row length differs from header")
        row = {field: record[field].strip() for field in HEADER}
        item_id = row["Item ID"].casefold()
        if ITEM_ID.fullmatch(item_id):
            ids[item_id] += 1
            rows.append((item_id, screen_row(row, cutoff)))
        else:
            rows.append(("", "invalid_item_id"))

    counts = dict.fromkeys(OUTCOMES, 0)
    for item_id, outcome in rows:
        counts["repeated_item_id" if ids[item_id] > 1 else outcome] += 1
    return {"rows": len(rows), "outcomes": counts, "checks_still_needed": CHECKS_STILL_NEEDED}


class PrivateArgumentParser(argparse.ArgumentParser):
    def error(self, message):
        # argparse's default errors can repeat input paths and arguments.
        super().error("Use --demo or supply one CSV path and --as-of YYYY-MM-DD.")


def main():
    parser = PrivateArgumentParser(description=__doc__)
    parser.add_argument("csv_path", metavar="CSV", nargs="?", type=Path)
    parser.add_argument("--as-of", metavar="YYYY-MM-DD")
    parser.add_argument("--demo", action="store_true", help="use fictional records and a fixed cutoff")
    args = parser.parse_args()
    if args.demo:
        if args.csv_path is not None or args.as_of is not None:
            parser.error("")
        report = assess(StringIO(DEMO), DEMO_CUTOFF)
    else:
        if args.csv_path is None or args.as_of is None:
            parser.error("")
        try:
            cutoff = parse_date(args.as_of, iso_only=True)
        except ValueError:
            parser.error("")
        try:
            with args.csv_path.open(encoding="utf-8-sig", newline="") as stream:
                report = assess(stream, cutoff)
        except (csv.Error, OSError, ValueError):
            print("Cannot read the local CSV. Check UTF-8 encoding, required headings and row lengths.",
                  file=sys.stderr)
            return 2
    print(json.dumps(report, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
