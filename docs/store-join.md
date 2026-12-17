# Can a shop trace one sale back to the item?

December 17, 2026 · Public documentation and fictional test only

**Try one SimpleConsign location and one clothing category first.** Pick three historical checkouts the store already knows well. Include a normal sale, a multi-item purchase with a coupon and a purchase with a later return of one item. Can the store identify the exact unit, its condition at checkout, what the buyer paid for it and what happened later?

Keep this check on the store’s computer with permission. No records, receipt images or prices need to leave the store. The [30-item search](field-test/README.md) explains why we need these details. [ThriftCart describes barcodes and reporting](https://thriftcart.com/production-management), but that page gives no sale-line export schema. SimpleConsign publishes fields we can test.

## Build three local reports

In [SimpleConsign Back Office](https://help.simpleconsign.com/hc/en-us/articles/21911277699981-Custom-Reports-Overview), open **Reports → Reports dropdown → Custom Reports**. Select one location, choose each base below and use **Add Field**. These are proposed column subsets. Check the actual headings locally and keep identifiers as text, including leading zeros.

| Report base and documented fields | What to check |
| --- | --- |
| [Sold Inventory](https://help.simpleconsign.com/hc/en-us/articles/32836826034317-Sold-Inventory-Custom-Reports) · `Invoice #`, `SKU`, `Sold Date`, `Quantity Sold`, `Item Name (At Checkout)`, `Sold Price`, `Total Sold Price` | Start here. Compare with the full receipt, including discounts and items outside the chosen category, even if they are absent from this report. |
| [Inventory](https://help.simpleconsign.com/hc/en-us/articles/32807630403085-Inventory-Custom-Reports) · `SKU`, `Item Name`, `Brand`, `Color`, `Size`, `On Hand QTY` | Omit the example’s positive stock filter. A sold one-off may have zero stock. Check whether the store retains sold items and dated condition records. |
| [Custom Transaction](https://help.simpleconsign.com/hc/en-us/articles/37890170181261-Fields-Filters-for-the-Transaction-Custom-Report) · `Invoice #`, `Sold Date`, `Is Sell`, `Is Return`, `Discount Total`, `Sub Total`, `Tax`, `Total` | Include later activity through the review date, even after the sale window closes. Reconcile the checkout totals locally. |

### Four questions before a larger export

1. **Which physical unit sold?** Join sales to inventory on location and SKU, and to the original checkout on location and invoice. Keep the sale even if no inventory row matches. Count missing and ambiguous matches separately. Does one SKU ever represent several units? Require a stable sale-line ID or confirm that location, invoice and SKU uniquely identify one line with one unit. Resolve repeated SKUs, resales and transfers before counting.
2. **How was wear recorded?** [Inventory attributes](https://help.simpleconsign.com/hc/en-us/articles/22792387877517-Inventory-Attributes) include condition, but a store may only record new or used. Can a dated tag, grading record or historical snapshot establish the grade and features at checkout? Leave the grade blank for “used” alone or a later edit with no history. If the shop cannot reconstruct grades, try recording them prospectively on individually tagged items.
3. **Can the store isolate the net item amount?** [Coupon discounts](https://help.simpleconsign.com/hc/en-us/articles/20772433708429-Discount-Types) can leave the consignor seeing full price. Check the receipt against all line and basket discounts. Require a documented allocation to the item, excluding taxes, shipping and fees. Set `amount_known=no` if the allocation is unclear. Never subtract a discount twice.
4. **Which original line was reversed?** [Returns start with the original invoice and selected items](https://help.simpleconsign.com/hc/en-us/articles/22137854134669-Complete-a-Return). The transaction fields above do not establish a link back to that line. Check the original receipt history, the return and [void records](https://help.simpleconsign.com/hc/en-us/articles/21911118725517-Prebuilt-Reports-Overview). Can the store reproduce the link in bulk? Exclude reversed lines. If a partial return cannot be attributed, withhold all affected lines. Record when the store last checked for reversals and recheck before use.

## Check for shortened descriptions locally

In a [fictional register test](inventory-test/README.md), a short field hid a broken zipper. Both models treated the jeans as a match. To check for this problem, make two temporary UTF-8 CSVs on the shop's computer, using one location and the same time period. Use a historical inventory snapshot if available. Keep only these columns and preserve leading zeros.

| File | Exact headings |
| --- | --- |
| Checkout lines | `SKU,Item Name (At Checkout)` |
| Inventory | `SKU,Item Name` |

Exclude personal information and keep both files outside the repository. From the project root, run

```sh
python3 scripts/check_join.py /path/to/checkouts.csv /path/to/inventory.csv
```

This offline check prints counts only. Each checkout line contributes once. It compares SKUs exactly, flags missing and repeated inventory keys, and ignores case and extra spaces when comparing descriptions. `shorter_prefix` means the checkout text matches the beginning of a longer inventory name. A later edit could explain the difference. `checkout_characters` counts nonmissing names by their original character length, including spaces. Compare `rows_at_longest` with total rows and ask the shop about its actual field limit. A spike at one length suggests possible clipping. Identical names can still be incomplete in both files.

For a shop test, set aside names at the confirmed limit or ending in a stray separator until a full historical description can be checked. Include short complete examples and put defects at both ends of the text. Check each grade separately. This diagnostic cannot confirm that a SKU represents a unique physical item or that a sale qualifies.

## Try the join without store data

Run from the repository root with Python 3.10 or later. This fictional example assumes one location, unique sale lines, single units and an already reconciled status and price flag per line. It tests the inventory join and the handoff to the [local field check](partner-sample.md). It cannot infer those flags from the reports.

```sh
python3 - <<'PY'
from collections import defaultdict
import csv
from datetime import date
from io import StringIO
from scripts.assess_export import HEADER, assess

stock = defaultdict(list)
for sku, grade in [("01", "good"), ("02", "good"), ("03", "good"),
                   ("04", "used"), ("05", "good"), ("05", "excellent")]:
    stock[sku].append(("jeans01", grade))

# Invoice, SKU, final status, net amount known
lines = [("a", "01", "sold", "yes"), ("b", "02", "sold", "no"),
         ("c", "03", "refunded", "yes"), ("c", "04", "sold", "yes"),
         ("b", "05", "sold", "no"), ("b", "06", "sold", "no")]
sample = StringIO()
sample.write(HEADER + "\n")
writer = csv.writer(sample)
for line, (invoice, sku, status, known) in enumerate(lines, 1):
    matches = stock.get(sku, [])
    spec, grade = matches[0] if len(matches) == 1 else ("", "")
    writer.writerow([line, invoice, "shop1", "2026-06-03", status, 1, "metro",
                     "store", spec, grade if grade != "used" else "", known])
sample.seek(0)
report = assess(sample, date(2026, 6, 30))
assert report["completed_single_unit_rows"] == 5
assert report["usable_detail"]["rows"] == 3
assert report["both"]["rows"] == 2
assert report["plausible_groups"] == 1
assert report["groups_with_five_sales"] == 0
print(report)
PY
```

Six lines leave five completed sales. One missing SKU match, one ambiguous match and one generic grade leave two with enough detail. Only one also has a known net amount. A single shop can measure these gaps but cannot establish independent seller coverage. If the checks work, repeat on [90 days of de-identified records](partner-sample.md#check-the-first-90-days) and agree on permissions separately before any sharing, AI analysis or publication.
