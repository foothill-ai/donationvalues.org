# Can a store’s sales records support the pilot?

Start with the field list. Can a shop connect a sale to an inventory record showing the item’s features and condition at checkout? Can it identify refunds and separate the amount paid after discounts from taxes, fees and shipping? Which locations set their own prices?

A store can run this check on its own computer with permission for local analysis. Keep the file outside Git. No AI account, connection or upload is needed. Leave out dollar amounts, receipt images, free text and information about customers, donors, staff or consignors. Agree on any sharing of aggregate counts separately, especially for small samples. [How to propose a source](../CONTRIBUTING.md#retailers-and-data-providers)

## Check the column names first

Even before preparing the sample, a store can check a UTF-8 CSV containing just the header. This command reads one header record locally. It prints only known field roles and flags. It never sends anything to the project or to an AI provider.

```sh
python3 scripts/assess_export.py --check-header /path/to/header.csv
```

On December 17, 2026 we tried the nine column names from the [SimpleConsign Store Split Sold Inventory example](https://help.simpleconsign.com/hc/en-us/articles/32836826034317-Sold-Inventory-Custom-Reports). The tool identified possible checkout, sale date and quantity fields. It also found a potential inventory join key, description and price to reconcile. We tested the published example only. A custom export may differ.

Ask whether the SKU links to the exact inventory unit and its condition at checkout, whether the unit price reflects all discounts, and how to link a later return to the original sale line. Ask which locations share pricing control. A description alone cannot establish a normalized item or its condition. An unrecognized name may simply need mapping. Never upload a raw export to an issue.

For SimpleConsign, [compare checkout and inventory names locally](store-join.md#check-for-shortened-descriptions-locally) and trace a coupon and a return through the three reports.

## Try a fictional shop

From the repository root with Python 3.10 or later, run

```sh
python3 scripts/assess_export.py --demo
```

Of eight rows, one sale was refunded and one happened after the cutoff. Five of the remaining six have usable item detail and condition (83.3%). They form one group with five checkouts. Zero groups pass the seller test because one shop set all the prices. This is useful evidence about record quality.

## Check the first 90 days

For a June 30, 2026 test, include the full April 2 through June 30 period. Work from final transaction status, including subsequent returns. Start with one category if that makes the inventory join easier. Save a UTF-8 CSV with exactly these headers and one line per sale item.

```csv
line_id,checkout,seller,sold_on,status,quantity,market,channel,spec,condition,amount_known
1,t1,a,2026-04-02,sold,1,metro,shop,lamp01,good,yes
```

- Use opaque codes. Give each sale line a unique `line_id` and each transaction a unique `checkout` shared by its lines. Keep IDs distinct across feeds. Reconcile cross-posts and reversals before export. The check excludes every copy of a repeated line ID.
- Use the same `seller` code for stores under common pricing control. Leave uncertain sellers blank. Keep each geographic `market` and sales `channel` distinct.
- Enter the original `sold_on` date as YYYY-MM-DD. Only final `sold` lines with `quantity` of `1` count. Use `refunded` or `canceled` for reversals. Set `amount_known` to `yes` only if the single item’s net USD price can be isolated.
- Assign the same `spec` code only to equivalent items, including unit, style, model, completeness and working status where relevant. For example, `lamp01` might mean a working ceramic table lamp with shade. Leave the code blank for a generic department or an uncertain match. Agree on codes across shops before combining samples.
- Use documented `condition` at sale. The pilot counts `good`, `very good` and `excellent` separately. Leave missing details blank.

```sh
python3 scripts/assess_export.py /path/to/sample.csv --as-of 2026-06-30
```

Coverage percentages use completed single-unit lines with usable identifiers in the window. Empty samples return null percentages. The script trusts the supplied codes. It groups lines with both fields, known price availability, market and channel, counting each checkout once per group. It counts groups with at least five checkouts, then the subset with at least three known independent pricing groups and no seller above half. Missing or conflicting seller codes fail that second screen.

This check outputs aggregate counts and rates only. It cannot verify the records, establish reuse rights or estimate FMV. The [research pilot](research-pilot.md) requires separately approved evidence.
