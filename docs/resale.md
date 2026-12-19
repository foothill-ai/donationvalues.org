# What did buyers pay for used goods?

[Search by brand](https://donationvalues.org/resale.html) · [CSV](../public/data/resale-2026-11/items.csv) · [JSON](../public/data/resale-2026-11/items.json) · [Checksums](../public/data/resale-2026-11/manifest.json)

**November 2026 · 286 branded product summaries · 11 categories**

Suppose you donated a pair of Levi’s jeans. Mustgo’s November 27 check reports 39 used eBay sales, a $16 median and a middle half from $11 to $26. That tells you where to start looking. It doesn’t tell you whether the jeans were 501s, in comparable condition or sold near you. Don’t apply the figure to generic jeans or use the quartiles as condition grades.

Check the brand, model, age, wear, size, market and timing. Compare actual sales of similar items, check how shipping was handled and keep your evidence. You choose and support the value on the donation date. A summary cannot be entered as individual transactions in the [worksheet](https://donationvalues.org/worksheet.html). There is no automatic transfer.

## Where the numbers come from

[Mustgo, “Mustgo open data: used resale prices”](https://getmustgo.com/data), checked 2026-12-18. The publisher’s data page and JSON export identify the statistics as [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Dated permission record](../data/resale-2026-11/permission.json). The license only extends to rights the publisher can grant. The grant covers reuse of these summaries with credit. We distribute no underlying listings. Retain the credit, source link and license link, identify your changes and preserve the distinction between reported market prices and donation values. No endorsement is implied.

Mustgo reports used eBay sold prices in USD over the 90 days preceding each check. We cannot audit the source transactions, accepted offers, returns, lots, shipping treatment, geography, seller diversity or distribution of wear. The number of distinct sellers is unknown. Two exports from the same publisher provide a transcription check, not independent confirmation. Different summaries may overlap. Never sum the counts as unique sales.

## Selection and calculation

1. Compare Mustgo’s CSV and JSON. At retrieval all 584 records agreed after converting counts and booleans. We omitted 290 provisional December rows. We sorted the 294 final November records by item ID and saved a [licensed snapshot](../data/resale-2026-11/final.csv). Raw download hashes are in the manifest. Current publisher files may differ.
2. Require unique IDs, nonempty labels, dated checks within the report month, positive ordered quartiles and a check less than 90 days old at compilation. Exclude eight checks reporting fewer than 15 sales, even though the publisher describes 15 as its minimum. These eight rows remain in the audit snapshot only.
3. Preserve the remaining 286 medians and 25th and 75th percentiles exactly. Multiply reported dollar amounts by 100 for integer cents. Add attribution and scope to every row. No prediction, adjustment, averaging across brands or training on earlier guides enters the calculation.
4. If a donor supplies a date, display only checks made 0–89 days before or on that date. This is a freshness screen, not an IRS rule. Checks on November 27 and 29 can only match gifts from November 27, 2026 through February 26, 2027, with partial coverage at the edges. Underlying sales may be up to 90 days older than the check, or 179 days before a gift. Online prices may exceed thrift store prices, especially when they include shipping. The filter runs in the browser. Shared links and downloads do not retain it. Historical availability on the gift date cannot be established from this snapshot.

This edition covers selected apparel, footwear and bags. An absent item has no supported comparison here. No generic catalog prices were created. For the separate study of item-level valuations, see [the research method](donation-date-fmv.md).

## Reproduce or challenge the release

Run with Python 3.10 or later from the repository root.

```sh
python3 scripts/build_resale.py --check
python3 -m unittest discover -s tests
```

Omit `--check` to rebuild from the licensed snapshot. Optionally add `--verify-source path/to/source.csv path/to/source.json` to check the normalized final month in both publisher downloads against the snapshot. The original full-file digests are historical. The comparison ignores changes outside the final November edition.

[Report a correction](https://github.com/foothill-ai/donationvalues.org/issues/new) with the edition, item ID and public evidence. Please leave out personal records. Publish corrections as new editions. Foothill AI maintains the project and makes DeductIt, which receives no special access.
