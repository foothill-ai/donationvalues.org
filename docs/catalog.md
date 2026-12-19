# U.S. donation item catalog

Edition 2026.2 · December 17, 2026 · [CSV](../public/data/2026.2/catalog.csv) · [JSON](../public/data/2026.2/catalog.json) · [Manifest](../public/data/catalog.json)

**2,011 item types, 100 groups, 20 categories and no valuations.** This edition helps donors describe ordinary goods, identify wear and find comparable sales. It covers the U.S. and uses the 2026 tax year to identify the catalog edition. It contains no transaction dates, market samples or estimates for any donation date.

The site displays [guide values from edition 2026.1](reference-estimates.md) alongside selected entries in catalog 2026.2. An AI model supplied the figures without observed sales. The two datasets have separate edition numbers. The [catalog preview](../public/data/2026.1/catalog.json) also numbered 2026.1 is an earlier item list.

For example, search for “couch” to find **Sofa**. Record its measurements, upholstery and frame material. Check the cushions for stains and the joints for movement. A sofa and a sleeper sofa have different entries. A label alone cannot establish that two sofas are comparable.

## Changes from the preview

Edition 2026.2 retains the 2,000 IDs from the [2026.1 preview](../public/data/2026.1/catalog.json) and adds 11 entries, including a suit, a piano and a wristwatch. It separates search terms that describe different goods, such as a pepper mill and a pepper shaker. It also clarifies tool names and moves the bocce set to recreational sports. The [preview manifest](https://donationvalues.org/preview/2026-1/data/catalog.json) retains the earlier file checksums. Some alternate search terms include familiar brands. Confirm the actual make and model before comparing sales.

## Where the entries came from

We used AI to draft original item names, alternate search terms and prompts by group. We reviewed overlaps and common omissions, corrected misleading aliases and checked identifiers and normalized names in software. We used no Intuit price table, imported category list, third-party listings, donor records or fictional test cases as source data for these entries. The coverage is editorial. Category sizes do not reflect donation frequency, and some terms can fit several items. Charities decide which goods they accept.

The site builds an optional external search from the public item name alone. Listings can change. A search result does not establish a final price, condition, completed sale or freedom from returns. Check the details and compare the relevant market. Read the [valuation method](donation-date-fmv.md) before relying on sales.

Original catalog data is available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit DonationValues.org, U.S. item catalog 2026.2, link the source and license and describe changes. That license does not cover trademarks or external search results.

## For app developers

1. Start with `data/catalog.json` relative to the site root. Check `kind` (`item_catalog`), `schema_version` (1), `tax_year`, `market` and `edition`. The `files` keys are paths relative to the manifest. Check each file's SHA-256 against its value before importing.
2. Choose JSON for the structured catalog or CSV for a flat view. Both use UTF-8. In JSON, join each item's `group_id` to `groups` for its category, group name and prompts. The CSV repeats those fields and joins alternate names with a vertical bar. JSON also includes optional prompts for describing wear. They are descriptive language, independent of tax eligibility or any pricing tier.
3. Keep the stable `id` and edition with a selection. The ID is independent of its position, wording or group. Link to `catalog.html#DV-01520` for the winter coat. The worksheet accepts the same fragment and looks up only known item names. Keep donor details out of URLs.
4. Every item has `status: "unpriced"`. The `unit_fmv_cents` field is JSON null or a blank CSV cell. Keep those fields unchanged. Never convert missing values to zero, transfer a previous year's prices or infer condition tiers from a range. Donor decisions stay private. [Application integration](consumer-integration.md)

To show a guide value, match the catalog `id` to the same `id` in the [estimate file](../public/data/estimates-2026.1/estimates.json). Preserve both editions. Show the date, unit and assumptions beside the amount and explain that an AI model supplied the figures without observed sales. A missing match means no guide value. Keep the worksheet’s chosen value blank for the donor.

## Maintaining the files

Edit [items](../catalog/items.csv) and [groups](../catalog/groups.csv). Keep existing IDs with the same item. Assign a fresh unused ID to each addition and retain old editions. After publication, change the edition before producing corrected files. Update the page download links, loader and worksheet module path together.

```sh
python3 scripts/build_catalog.py
python3 scripts/build_catalog.py --check
python3 -m unittest discover -s tests -v
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

Open [the local catalog](http://127.0.0.1:8000/catalog.html). Verify an alternate name, filter, no-match result, page change, direct item link and worksheet handoff. The generated worksheet module lets the private form load item names and prompts with browser connections disabled. It contains no user input. Changes to price publication require the [separate release process](../GOVERNANCE.md).
