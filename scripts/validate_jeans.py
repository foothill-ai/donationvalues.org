"""Score a frozen jeans pilot against one unseen operator’s sales on the test date, offline."""
import argparse
from collections import Counter
from datetime import date
import json
from pathlib import Path
from statistics import median

if __package__:
    from . import research
    from .research import require
else:
    import research
    from research import require


def example():
    """Invented cents exercise the scoring code only."""
    items, sales, targets = [], [], []
    for brand, prices, later in [
        ("Alpha", [500, 600, 700, 800, 900], [650, 810]),
        ("Beta", [800, 900, 1000, 1100, 1200], [820, 1100]),
        ("Gamma", [600, 750], [680]),
    ]:
        fields = dict(kind="jeans", unit="pair", condition="good", market="Example Metro",
                      channel="local thrift", attributes=dict(brand=brand, style="modern straight", size="34x32"))
        items.append(dict(fields, id=brand))
        for i, amount in enumerate(prices + later):
            held = i >= len(prices)
            key = f"{brand}-{i}"
            row = dict(fields, id=key, source="demo", seller="Z" if held else "ABCDE"[i],
                       checkout=key, evidence="fictional/" + key, status="sold", currency="USD",
                       quantity=1, verified=True, paid_cents=amount, notes="Light wear. No damage.",
                       sold_on="2026-06-30" if held else f"2026-06-{15 + i}")
            if held:
                row["blind_match_item_id"] = brand
                targets.append(row)
            else:
                row["available_on"] = row["sold_on"]
                sales.append(row)
    return (dict(mode="synthetic", as_of="2026-06-30", items=items, sales=sales),
            {"demo": {"title": "Invented jeans"}}, targets)


def metrics(errors):
    return {
        "count": len(errors),
        "median_absolute_error_cents": median(map(abs, errors)) if errors else None,
        "median_signed_error_cents": median(errors) if errors else None,
        "share_above_paid": sum(e > 0 for e in errors) / len(errors) if errors else None,
    }


def score(batch, sources, targets, report, *, demo=False):
    # Recalculate predictions from frozen decisions before examining the answers.
    replay = research.research(batch, sources, demo=demo, replay=report)
    prior, items = batch["sales"], batch["items"]
    cutoff = date.fromisoformat(batch["as_of"])
    require(all(date.fromisoformat(s["sold_on"]) < cutoff for s in prior), "Earlier sales only")
    require(all(date.fromisoformat(s["sold_on"]) <= date.fromisoformat(s["available_on"]) < cutoff
                for s in prior), "Training evidence unavailable before cutoff")
    specs = {}
    for item in items:
        require(item["kind"] == "jeans" and item["unit"] == "pair" and "extend_reason" not in item,
                "Use 90-day jeans specs only")
        attrs = item["attributes"]
        require({"brand", "style", "size"} <= attrs.keys(), "Specify brand, style and size")
        common = [item[k] for k in ("market", "channel", "condition")]
        common.append({k: v for k, v in attrs.items() if k != "brand"})
        if specs:
            require(common == first, "Only brand may vary")
        else:
            first = common
        specs[attrs["brand"]] = item
    require(len(specs) == len(items) >= 2, "Need distinct brands")

    research.validate(dict(batch, sales=targets), sources, demo)
    require(targets and len({t["seller"] for t in targets}) == 1, "Hold out one operator")
    require(targets[0]["seller"] not in {s["seller"] for s in prior}, "Operator seen in training")
    for key in ("id", "checkout", "evidence"):
        held = {t[key] for t in targets}
        require(len(held) == len(targets) and held.isdisjoint(s[key] for s in prior),
                "Repeated or overlapping " + key)
    require(len({s["evidence"] for s in prior}) == len(prior), "Repeated training evidence")

    # Reuse the same adjudicated matches, even from thin groups. Pool only at pricing.
    predictions = {r["item_id"]: r for r in replay["results"]}
    matched = {key for r in predictions.values() for key in r["attempts"][0]["matched"]}
    pool = [s for s in prior if s["id"] in matched]
    pooled = None
    if all(r["status"] != "review" for r in predictions.values()):
        _, _, pooled, _ = research.summarize(pool)

    checkouts = Counter(s["checkout"] for s in targets)
    exact, broad, paired_exact, paired_broad = [], [], [], []
    for sale in targets:
        item = specs.get(sale["attributes"].get("brand"))
        require(item and sale.get("blind_match_item_id") == item["id"]
                and sale["kind"] == "jeans" and date.fromisoformat(sale["sold_on"]) == cutoff
                and research.exclusion(item, sale, 0, checkouts) is None, "Invalid held-out sale")
        estimate = predictions[item["id"]]["unit_fmv_cents"]
        paid = sale["paid_cents"]
        if estimate is not None:
            exact.append(estimate - paid)
        if pooled is not None:
            broad.append(pooled - paid)
        if estimate is not None and pooled is not None:
            paired_exact.append(estimate - paid)
            paired_broad.append(pooled - paid)
    return dict(publication_allowed=False, mode=batch["mode"], method=research.VERSION,
                scope="one_operator_one_day", as_of=batch["as_of"],
                targets_by_spec=[sum(t["blind_match_item_id"] == i["id"] for t in targets)
                                 for i in items],
                training_sha256=replay["input_sha256"], report_sha256=research.digest(report),
                targets_sha256=research.digest(targets),
                held_out=len(targets), by_brand=metrics(exact), pooled=metrics(broad),
                paired=dict(by_brand=metrics(paired_exact), pooled=metrics(paired_broad)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--demo", action="store_true")
    parser.add_argument("--ai", action="store_true", help="Paid reviews of fictional examples only")
    for key in ("input", "sources", "targets", "replay"):
        parser.add_argument("--" + key, type=Path)
    args = parser.parse_args()
    paths = (args.input, args.sources, args.targets, args.replay)
    if args.demo and not any(paths):
        batch, sources, targets = example()
        report = research.research(batch, sources, demo=True, ai=args.ai)
    elif all(paths) and not args.demo and not args.ai:
        batch, sources, targets, report = map(research.load, paths)
    else:
        parser.error("Use --demo [--ai] or all four files for offline scoring")
    result = score(batch, sources, targets, report, demo=args.demo)
    if args.demo:
        result["reviews"] = {
            key: dict(cost_usd=v.get("cost_usd"), labels=dict(Counter(v["decisions"].values())))
            for key, v in report["reviews"].items()
        }
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
