"""Recount frozen observations without contacting sellers, websites or models."""

import csv
from pathlib import Path

ROOT = Path(__file__).parent


def read(*names):
    rows = {}
    for name in names:
        with (ROOT / (name + ".csv")).open(encoding="utf-8", newline="") as stream:
            for row in csv.DictReader(stream, strict=True):
                key = row["id"]
                if key in rows or None in row or None in row.values():
                    raise ValueError(f"Invalid or duplicate case {key}")
                row["log"] = name
                rows[key] = row
    return rows


def main():
    items = read("items")
    web = read("clothing", "coats-shoes", "local", "appliances")
    ai = read("lookups")
    if not items.keys() == web.keys() == ai.keys() == {f"{i:02}" for i in range(1, 31)}:
        raise ValueError("Every scenario must occur once in each arm")
    for case, row in web.items():
        if (not row["query1"] or not row["query2"] or row["query1"] == row["query2"]
                or not row["finding"] or row["sold_amount_lead"] not in {"yes", "no"}
                or row["seller_screen"] not in {"yes", "no"} or int(row["verified_sales"]) < 0
                or (row["seller_screen"] == "yes" and int(row["verified_sales"]) < 5)):
            raise ValueError(f"Check evidence for case {case}")
    print("Cases:", len(web))
    print("Unique queries:", len({r[q] for r in web.values() for q in ("query1", "query2")}))
    for name in ("clothing", "coats-shoes", "local", "appliances"):
        group = [r for r in web.values() if r["log"] == name]
        print(name, "cases", len(group),
              "leads", sum(r["sold_amount_lead"] == "yes" for r in group),
              "verified", sum(int(r["verified_sales"]) > 0 for r in group),
              "passed", sum(r["seller_screen"] == "yes" for r in group))
    for label, test in (
        ("Sold amount leads", lambda r: r["sold_amount_lead"] == "yes"),
        ("One or more verified sales", lambda r: int(r["verified_sales"]) >= 1),
        ("Count and seller checks", lambda r: r["seller_screen"] == "yes"),
    ):
        ids = sorted(k for k, row in web.items() if test(row))
        print(label, len(ids), ids)
    for mode in ("strict", "family"):
        agreed, disputed = [], []
        for case, row in ai.items():
            a, b = row[mode + "_sonnet"], row[mode + "_fable"]
            if a != b:
                disputed.append(case)
            elif a:
                agreed.append(case)
        print(mode, "same label", len(agreed), agreed, "different decisions", len(disputed), disputed)


if __name__ == "__main__":
    main()
