"""Count field coverage and sale groups in a local, de-identified 90-day CSV."""

import argparse
from collections import Counter, defaultdict
import csv
from datetime import date
from io import StringIO
import json
from pathlib import Path


HEADER = "line_id,checkout,seller,sold_on,status,quantity,market,channel,spec,condition,amount_known"
DEMO = HEADER + """
1,t1,a,2026-04-02,sold,1,metro,shop,lamp01,good,yes
2,t2,a,2026-04-28,sold,1,metro,shop,lamp01,good,yes
3,t3,a,2026-05-18,sold,1,metro,shop,lamp01,good,yes
4,t4,a,2026-06-23,sold,1,metro,shop,lamp01,good,yes
5,t5,a,2026-06-30,sold,1,metro,shop,lamp01,good,yes
6,t6,a,2026-06-30,sold,1,metro,shop,,,no
7,t7,a,2026-06-30,refunded,1,metro,shop,lamp01,good,yes
8,t8,a,2026-07-01,sold,1,metro,shop,lamp01,good,yes
"""
MISSING = {"", "unknown", "n/a", "unspecified", "null", "none", "-"}

# Known column names, including the documented SimpleConsign sold-inventory report.
# A header can establish that a field exists, never that its values are reliable.
HEADER_HINTS = {
    "line_id": ("line id", "sale line id"),
    "checkout": ("checkout", "invoice #", "transaction id"),
    "seller": ("seller", "pricing group"),
    "sold_on": ("sold on", "sold date", "sale date"),
    "status": ("status", "final sale status"),
    "quantity": ("quantity", "quantity sold"),
    "market": ("market",),
    "channel": ("channel",),
    "spec": ("spec", "item specification"),
    "condition": ("condition", "item condition"),
    "amount_known": ("amount known",),
}


def inspect_header(stream):
    """Read one header record. Never echo unrecognized fields or any cell values."""
    headings = next(csv.reader(stream, strict=True), [])
    names = {" ".join(field.casefold().replace("_", " ").split()) for field in headings}
    if not names or "" in names or len(names) != len(headings):
        raise ValueError("Missing or ambiguous headers")
    possible = [key for key, labels in HEADER_HINTS.items() if names.intersection(labels)]
    return {
        "header_only": True,
        "possible_fields": possible,
        "unrecognized_or_missing": [key for key in HEADER_HINTS if key not in possible],
        "inventory_join_candidate": "sku" in names,
        "description_candidate": "item name (at checkout)" in names,
        "price_to_reconcile": "sold price" in names,
    }


def assess(stream, as_of):
    reader = csv.DictReader(stream, strict=True)
    if sorted(reader.fieldnames or []) != sorted(HEADER.split(",")):
        raise ValueError("Use exactly the documented columns")

    # An extra line with the same ID may be a reversal. Quarantine every copy.
    rows = []
    ids = Counter()
    for row in reader:
        if None in row or None in row.values():
            raise ValueError("Row length differs from header")
        for field, value in row.items():
            clean = value.strip()
            row[field] = "" if clean.lower() in MISSING else clean
        rows.append(row)
        ids[row["line_id"]] += 1

    exclusions = Counter()
    groups = defaultdict(dict)
    eligible = detail = condition = both = 0
    for row in rows:
        if not row["line_id"] or not row["checkout"]:
            exclusions["missing_id"] += 1
            continue
        if ids[row["line_id"]] > 1:
            exclusions["repeated_line"] += 1
            continue
        try:
            age = (as_of - date.fromisoformat(row["sold_on"])).days
        except ValueError:
            exclusions["invalid_date"] += 1
            continue
        if not 0 <= age < 90:
            exclusions["outside_window"] += 1
            continue
        if row["status"] != "sold":
            exclusions["not_completed"] += 1
            continue
        if row["quantity"] != "1":
            exclusions["not_single_unit"] += 1
            continue

        eligible += 1
        has_detail = bool(row["spec"])
        has_condition = row["condition"] in {"good", "very good", "excellent"}
        detail += has_detail
        condition += has_condition
        both += has_detail and has_condition
        if not (has_detail and has_condition and row["market"] and row["channel"]
                and row["amount_known"] == "yes"):
            continue
        key = (row["market"], row["channel"], row["spec"], row["condition"])
        checkouts = groups[key]
        checkout = row["checkout"]
        # One checkout contributes at most once. Conflicting seller codes fail closed.
        if checkout in checkouts and checkouts[checkout] != row["seller"]:
            checkouts[checkout] = ""
        else:
            checkouts[checkout] = row["seller"]

    five_sales = diverse = 0
    for checkouts in groups.values():
        if len(checkouts) < 5:
            continue
        five_sales += 1
        sellers = Counter(checkouts.values())
        if "" not in sellers and len(sellers) >= 3 and 2 * max(sellers.values()) <= len(checkouts):
            diverse += 1

    def coverage(count):
        return {"rows": count, "percent": round(100 * count / eligible, 1) if eligible else None}

    return {
        "input_rows": len(rows),
        "excluded_rows": dict(exclusions),
        "completed_single_unit_rows": eligible,
        "usable_detail": coverage(detail),
        "usable_condition": coverage(condition),
        "both": coverage(both),
        "plausible_groups": len(groups),
        "groups_with_five_sales": five_sales,
        "groups_also_passing_seller_screen": diverse,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", nargs="?", type=Path)
    parser.add_argument("--as-of", type=date.fromisoformat, help="Last day of sample, YYYY-MM-DD")
    parser.add_argument("--demo", action="store_true", help="Check the fictional single-shop sample")
    parser.add_argument("--check-header", action="store_true",
                        help="Inspect only column names in a local CSV, without reading data rows")
    args = parser.parse_args()
    if args.demo:
        if args.input or args.as_of or args.check_header:
            parser.error("Run --demo alone")
        result = assess(StringIO(DEMO), date(2026, 6, 30))
    else:
        if not args.input or bool(args.as_of) == args.check_header:
            parser.error("Supply a local CSV with either --check-header or --as-of YYYY-MM-DD")
        try:
            with args.input.open(encoding="utf-8-sig", newline="") as stream:
                result = inspect_header(stream) if args.check_header else assess(stream, args.as_of)
        except (csv.Error, OSError, ValueError):
            parser.error("Cannot read sample. Check the file, UTF-8 encoding, header and row lengths.")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
