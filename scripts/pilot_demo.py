"""Entirely invented test records. Never use these amounts as donation guidance."""

from datetime import date, timedelta


def example():
    # Rows with the same declared attributes can still disagree in the inventory notes.
    specs = [
        ("shirt", "shirt", {"style": "adult plain cotton T-shirt"}),
        ("jeans", "pair", {"style": "modern straight jeans 34x32"}),
        ("coat", "coat", {"style": "adult insulated winter coat"}),
        ("shoes", "pair", {"style": "adult running shoes size 10"}),
        ("lamp", "lamp", {"style": "ceramic table lamp with shade", "working": "yes"}),
        ("chair", "chair", {"style": "solid wood dining chair"}),
        ("toaster", "appliance", {"style": "two-slice toaster", "working": "yes"}),
        ("cooker", "appliance", {"model": "Example Duo 6 qt", "working": "yes",
                                 "includes": "lid and inner pot"}),
    ]
    gift_date = date(2026, 6, 30)
    items = []
    sales = []
    for index, (kind, unit, attributes) in enumerate(specs):
        spec = dict(kind=kind, unit=unit, condition="good", attributes=attributes,
                    market="Example Metro", channel="local thrift")
        item = dict(spec, id=kind)
        if kind == "shoes":
            item["extend_reason"] = "Stable fictional market across both periods"
        items.append(item)
        for position, seller in enumerate("AABBCC"):
            line = f"{kind}-{position}"
            sold = gift_date - timedelta(days=position * 10)
            sale = dict(spec, id=line, source="demo", seller=seller, checkout=line,
                        evidence=f"synthetic/{line}", sold_on=sold.isoformat(),
                        status="sold", currency="USD", quantity=1, verified=True,
                        paid_cents=100 * (index + 1) + position, notes="Complete, light wear.")
            sales.append(sale)
        if kind == "shirt":
            sales.append(dict(sales[-1], id="shirt-6"))
        elif kind == "jeans":
            sales[-1]["notes"] = "Actually a vintage collector pair from 1960."
        elif kind == "coat":
            sales[-1]["status"] = "refunded"
            sales[-2]["sold_on"] = "2026-07-01"
        elif kind == "shoes":
            sales[-1]["quantity"] = 2
            sales[-2]["sold_on"] = "2026-02-15"
        elif kind == "lamp":
            sales[-1]["market"] = "Other Metro"
        elif kind == "chair":
            sales[-1]["seller"] = sales[-2]["seller"] = "A"
        elif kind == "toaster":
            sales[-1]["attributes"] = {**attributes, "working": "no"}
        elif kind == "cooker":
            sales[-1]["attributes"] = {**attributes, "model": "Example Mini 3 qt"}
            sales[-2]["notes"] = "Missing inner pot."

    return {
        "input": {"mode": "synthetic", "as_of": gift_date.isoformat(),
                  "items": items, "sales": sales},
        "sources": {"demo": {
            "publisher": "Synthetic fixtures", "title": "Fictional pilot",
            "url": "https://example.invalid", "edition": "demo",
            "accessed": "2026-07-01", "permission_ref": "synthetic-only",
            "approved_uses": [],
        }},
    }


def demo_decisions(candidates):
    """Known labels for the offline calculator demonstration only."""
    return {row["key"]: "mismatch" if row["sale_id"] in {"jeans-5", "cooker-4"} else "match"
            for row in candidates}
