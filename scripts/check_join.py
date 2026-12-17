"""Compare two local, single-location CSVs. Report counts only, never item text or keys."""
import argparse
from collections import Counter
import csv
import json
from pathlib import Path

MISSING = {"", "-", "n/a", "none", "null", "unknown", "unspecified"}


def read_pairs(stream, label):
    reader = csv.DictReader(stream, strict=True)
    if sorted(reader.fieldnames or []) != sorted(["SKU", label]):
        raise ValueError("Expected two named columns")
    for row in reader:
        if None in row or None in row.values():
            raise ValueError("Expected two values")
        sku, name = row["SKU"], " ".join(row[label].casefold().split())
        # Never silently combine codes with differing case or padding.
        yield ("" if sku.strip().casefold() in MISSING else sku,
               "" if name in MISSING else name, 0 if name in MISSING else len(row[label]))


def compare(checkouts, inventory):
    stock = {}
    for sku, name, _ in read_pairs(inventory, "Item Name"):
        if sku:
            stock[sku] = None if sku in stock else name
    counts = Counter(dict.fromkeys(("missing_sku", "unmatched", "ambiguous", "missing_text",
                                    "same", "shorter_prefix", "other_difference"), 0))
    lengths = Counter()
    for sku, checkout, size in read_pairs(checkouts, "Item Name (At Checkout)"):
        if size:
            lengths[size] += 1
        if not sku:
            counts["missing_sku"] += 1
        elif sku not in stock:
            counts["unmatched"] += 1
        elif stock[sku] is None:
            counts["ambiguous"] += 1
        elif not checkout or not stock[sku]:
            counts["missing_text"] += 1
        elif checkout == stock[sku]:
            counts["same"] += 1
        elif stock[sku].startswith(checkout):
            counts["shorter_prefix"] += 1
        else:
            counts["other_difference"] += 1
    maximum = max(lengths, default=None)
    return {"checkout_lines": sum(counts.values()), "outcomes": dict(counts),
            "checkout_characters": dict(sorted(lengths.items())),
            "longest": maximum, "rows_at_longest": lengths[maximum]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("checkouts", type=Path)
    parser.add_argument("inventory", type=Path)
    args = parser.parse_args()
    try:
        with (args.checkouts.open(encoding="utf-8-sig", newline="") as checkouts,
              args.inventory.open(encoding="utf-8-sig", newline="") as inventory):
            report = compare(checkouts, inventory)
    except (csv.Error, OSError, ValueError):
        parser.error("Cannot read local CSVs. Check UTF-8 encoding, headers and row lengths.")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
