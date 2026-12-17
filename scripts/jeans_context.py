"""Test a single jeans benchmark against individual brand summaries. Never emit a price."""
import argparse
from collections import Counter
from datetime import date
from decimal import Decimal
import hashlib
import json
from pathlib import Path
from statistics import median
from urllib.request import urlopen

if __package__:
    from . import market_context
else:
    import market_context


def compare(raw, as_of):
    catalog, screening = market_context.catalog(raw, as_of)
    jeans = [r for r in catalog.values() if r["type"].casefold() == "jeans" and r["item"].casefold() == "jeans"]
    # Equal weight per brand. Do not pool variants, months, or apparent sale counts.
    months = {r["month"] for r in jeans}
    brands = Counter(r["brand"].strip().casefold() for r in jeans)
    if len(months) != 1 or len(brands) < 3 or max(brands.values()) != 1:
        raise ValueError("Need at least three distinct brands from one final month, one row per brand")
    medians = [Decimal(r["median_usd"]) for r in jeans]
    above = below = 0
    for i, row in enumerate(jeans):
        # Each comparison excludes its own brand from the reference.
        reference = median(medians[:i] + medians[i + 1:])
        above += reference > Decimal(row["high_usd"])
        below += reference < Decimal(row["low_usd"])
    return {
        "kind": "brand_summary_diagnostic", "publication_allowed": False,
        "source": market_context.SOURCE, "license": "https://creativecommons.org/licenses/by/4.0/",
        "attribution": "Mustgo, Open data: used resale prices. Filtered and compared brand summaries.",
        "sha256": hashlib.sha256(raw).hexdigest(), "screening": screening,
        "as_of": as_of.isoformat(), "month": next(iter(months)), "brand_count": len(brands),
        "highest_to_lowest_brand_median_ratio": float(round(max(medians) / min(medians), 2)),
        "other_brands_reference_above_middle_half": above,
        "other_brands_reference_below_middle_half": below,
        "other_brands_reference_inside_or_at_boundary": len(brands) - above - below,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--as-of", type=date.fromisoformat, required=True)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--fetch", action="store_true")
    source.add_argument("--csv", type=Path)
    args = parser.parse_args()
    if args.fetch:
        with urlopen(market_context.CSV_URL, timeout=20) as response:
            raw = response.read()
    else:
        raw = args.csv.read_bytes()
    print(json.dumps(compare(raw, args.as_of), indent=2))


if __name__ == "__main__":
    main()
