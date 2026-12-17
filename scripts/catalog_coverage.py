"""Count name overlap with Mustgo. Output contains no amounts or third-party rows."""
import argparse
from collections import Counter, defaultdict
from datetime import date
import hashlib
import json
from pathlib import Path
import urllib.request

if __package__:
    from . import build_catalog, market_context
else:
    import build_catalog, market_context


def compare(data, summaries):
    # An alias can be broader than the catalog entry. Never silently upgrade it.
    terms = defaultdict(set)
    labels = {}
    for item in data["items"]:
        labels[item["id"]] = item["name"]
        for word in [item["name"], *item["aliases"]]:
            terms[build_catalog.key(word)].add(item["id"])
    counts = Counter()
    direct = Counter()
    overlaps = set()
    for row in summaries:
        key = build_catalog.key(row["item"])
        ids = terms.get(key)
        if not ids:
            counts["unmatched"] += 1
            continue
        if len(ids) != 1:
            counts["ambiguous"] += 1
            continue
        item_id, = ids
        overlaps.add(item_id)
        # Defer the source's children's section entirely, even for matching names.
        if build_catalog.key(row["type"]) == "kidsclothesandshoes":
            counts["child_section_deferred"] += 1
        elif build_catalog.key(labels[item_id]) != key:
            counts["alias_only"] += 1
        else:
            counts["primary_name"] += 1
            direct[item_id] += 1
    return {
        "catalog_items": len(labels), "items_with_unique_name_or_alias_hit": len(overlaps),
        "source_rows_by_outcome": dict(sorted(counts.items())),
        "items_with_primary_hit_outside_child_section": len(direct),
        "next_checks": [{"id": item_id, "name": labels[item_id], "summaries": direct[item_id]}
                        for item_id in sorted(direct, key=lambda x: (-direct[x], x))],
    }


def report(raw, as_of):
    rows, screening = market_context.catalog(raw, as_of)
    data = build_catalog.catalog()
    return {
        "publication_allowed": False, "kind": "label_overlap_only",
        "as_of": as_of.isoformat(), "catalog_edition": data["edition"],
        "credit": "Mustgo, Open data: used resale prices. Filtered and counted by item name.",
        "source": market_context.SOURCE, "license": "https://creativecommons.org/licenses/by/4.0/",
        "sha256": hashlib.sha256(raw).hexdigest(), "screening": screening,
        "limitations": "No brand, variant, age, condition or market verification. No verified sales or values.",
        **compare(data, rows.values()),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--fetch", action="store_true", help="Read the current Mustgo CSV in memory")
    source.add_argument("--csv", type=Path, help="Use a saved copy of the Mustgo CSV")
    parser.add_argument("--as-of", type=date.fromisoformat, required=True)
    args = parser.parse_args()
    if args.fetch:
        with urllib.request.urlopen(market_context.CSV_URL, timeout=20) as response:
            raw = response.read()
    else:
        raw = args.csv.read_bytes()
    print(json.dumps(report(raw, args.as_of), indent=2))


if __name__ == "__main__":
    main()
