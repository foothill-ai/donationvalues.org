# Does brand help us value a pair of jeans?

For [jeans in the catalog](https://donationvalues.org/catalog.html#DV-01421), record the brand, model or cut, size, condition and any damage. A broad label can hide large differences in the resale market. We still need individual sales to learn how much those details improve the estimate.

## What we learned from public data

We compared 19 jeans brands from [Mustgo, “Open data: used resale prices”](https://getmustgo.com/data), retrieved December 17, 2026 under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We used the [screened December 15 example and file hash](market-context.md#what-the-test-used). The file had one final month for jeans, November. Each summary covers a rolling period of used eBay sales.

The highest brand median was five times the lowest. For each brand, we set its figures aside and took the median of the other 18 brand medians, giving each brand equal weight. That comparison landed inside or on the boundaries of the omitted brand’s middle 50% of sales in 11 cases. It fell below that band five times and above it three times.

This comparison describes differences among published summaries. Age, style, condition and the mix of sellers could explain those differences. We cannot isolate the effect of brand, count independent sellers or infer the value of a specific donation from these rows.

```sh
python3 scripts/jeans_context.py --as-of 2026-12-15 --fetch
```

The publisher updates the file. Use `--csv /path/to/snapshot.csv` instead of `--fetch` to check an archived copy. The script reports counts and a ratio. It requires at least three brands from a single final month, with one eligible row per brand.

## Can a seller find useful records?

A US Mercari seller can screen a [Gross Sales Report](https://www.mercari.com/us/help_center/article/541/) locally if authorized. The script has no network or AI calls. Keep the report outside Git on the seller’s machine. Agree separately on any sharing of counts. Small samples can reveal details about a seller.

```sh
python3 scripts/check_jeans_feed.py --demo
python3 scripts/check_jeans_feed.py /path/to/seller.csv --as-of 2026-06-30
```

Use a UTF-8 CSV with the following headings in any order. Additional unique columns are ignored. The script accepts YYYY-MM-DD or US month/day/year with a four-digit year. We tested fictional rows against the documented fields. We have yet to verify an actual export’s formatting.

```csv
Item ID,Sold Date,Completed Date,Canceled Date,Item Title,Order Status,Item Price
```

The demo finds two leads in 16 rows. The check flags repeated item IDs across the whole file, including conflicting cancellation records. It screens titles for jeans, likely bundles and accessories. A lead must have a positive item price, a sale within the 90 days ending on the cutoff, completion between sale and cutoff, completed status and no recorded cancellation. Counts show the first reason each row failed. Titles can mislead in either direction.

For each lead, check the [condition](https://www.mercari.com/us/help_center/article/317/) and full inventory description at checkout. Verify a single pair against the [bundle details](https://www.mercari.com/us/help_center/topics/listing/guides/how-to-bundle-on-mercari/). Reconcile the buyer’s paid amount after coupons, separate taxes, fees and shipping, and check for [later reversals](https://www.mercari.com/us/help_center/article/6002/). Seller proceeds reflect different costs. An item ID alone cannot establish an independent checkout. One seller alone cannot meet the pilot’s diversity rule. Keep online sales separate from local store sales.

There is no direct import from this CSV to the valuation pilot. Check [marketplace restrictions](https://www.mercari.com/us/help_center/topics/listing/policies/prohibited-conduct/) and obtain [documented rights](source-assessment.md) before sharing, processing with external models, retaining evidence or publishing derivatives.

## How to test predictions on unseen sales

The test asks whether separating brands improves on one median for the same kind of jeans. Pick one market, sales channel, date, condition, size and style. Define at least two brands in advance. Use a separate run for each independent pricing operator held out. Record eligible and excluded counts and reasons before seeing prices. Keep ambiguous examples in the audit log.

1. Prepare the [approved inputs](research-pilot.md#prepare-an-authorized-extract). Use `kind` of `jeans`, `unit` of `pair` and attributes including `brand`, `style` and `size`. Only brand may differ across specs. Use consistent codes across files and one unique evidence locator per sale line. Reconcile shared ownership, relistings, checkout duplicates and reversals first.
2. Exclude the test operator entirely from the earlier sales. Supply only earlier records with an ISO `available_on` date showing when the evidence was available. Both sale and availability must precede the test day. The normal 90-day window includes the test day, leaving up to 89 earlier dates here. Disable extensions. Freeze the inputs, code revision and model report before opening the test prices. Record their hashes and time independently.
3. For the test day, independently match each pair to a spec using the full notes and condition with prices hidden. Record the agreed spec ID as `blind_match_item_id`. Require this check even if the structured fields agree. Keep the labels with the evidence. A flag alone cannot establish that the check happened. After matching, join verified outcomes into a JSON array of normalized sale records from that operator, one per checkout. Keep all eligible outcomes including brands with few earlier sales.
4. Replay locally. The scoring command with files makes no model calls. It rejects overlaps by line ID, checkout, evidence locator or operator. Use the complete preselected sample. Hashes can detect a change to a saved file when compared with an independent record. They cannot prove the time of a prediction or the completeness of the sample.

```sh
python3 scripts/validate_jeans.py --demo
python3 scripts/validate_jeans.py --input input.json --sources sources.json --replay report.json --targets targets.json
```

The baseline pools the same accepted comparisons across the selected brands, including the target brand and matches from thin groups. Each sale gets one vote. The public summary comparison above gives each other brand one vote. The output lists target counts in input spec order. Both methods require five sales, three independent operators and no operator above half. An unresolved comparison blocks its brand and the pooled result. Report how many test sales each method covers. Compare median absolute error, median signed error (estimate minus paid) and the share above the paid amount on the **same sales** under `paired`. If there are no common predictions, leave errors blank. Rotate operators and dates before drawing conclusions. This measures prediction of sale prices, only one part of validating a donation guide.

### Why coverage matters

On December 17, 2026 we ran `python3 scripts/validate_jeans.py --demo --ai` at revision `88115cb`. Sonnet 5.5 and Fable 5.2 each accepted all 12 deliberately straightforward invented examples. Claude Code reported $0.0605 combined for that batch. This measures description review alone. Finding and verifying real evidence would add cost.

| Fictional method | Test sales covered | Median absolute error on covered sales | Median absolute error on the same four sales |
| --- | ---: | ---: | ---: |
| Separate brands | 4 of 5 | 105 cents | 105 cents |
| Pooled brands | 5 of 5 | 120 cents | 85 cents |

Comparing different sets of sales would reverse the ranking. These invented numbers test the calculation. Neither method has demonstrated accuracy on actual donations. All outputs remain research only.
