# Run the comparable-sales pilot

This command compares one or more item descriptions with a small, normalized sales extract as of a single donation date. It checks source permissions, filters sales, records two independent model decisions per eligible comparison and calculates a median when the evidence passes. Every report sets `publication_allowed` to `false`. The pilot runs separately from the public site and DeductIt.

## Try the eight fictional items

Use Python 3.10 or later from the repository root. The offline commands use the standard library and fixed comparison labels.

```sh
python3 scripts/research.py --example
python3 scripts/research.py --demo
python3 -m unittest discover -s tests -v
```

The example includes 49 invented sales across eight item types. The calculator should return five synthetic estimates. The coat lacks enough sales after a refund and a later sale are removed. The chair depends too heavily on one seller. The pressure cooker has a different model in one record and a missing inner pot in another. All three should have a null estimate.

For a **paid model run**, use an authenticated Claude Code installation with access to Sonnet 5.5 and Fable 5.2. The following commands save a report outside the repository and then reproduce the calculation offline. Use a fresh report path for each run.

```sh
python3 scripts/research.py --demo --ai > /tmp/donationvalues-demo.json
python3 scripts/research.py --demo --replay /tmp/donationvalues-demo.json
```

Each model gets the same descriptions in a separate request with tools and session persistence disabled. Each request sets a $2 Claude Code budget. A successful report includes model usage and reported costs. The model checks comparability, including conflicts in the notes. Code handles prices, dates, quantities, returns and the [evidence rules](donation-date-fmv.md#instructions-for-a-research-agent).

## Prepare an authorized extract

Start with the [source assessment](source-assessment.md) and [contribution process](../CONTRIBUTING.md). The pilot takes two separate JSON files, shaped like the `input` and `sources` objects printed by `--example`. Keep the register under maintainer control. The input checks rely on truthful declarations. They cannot verify licenses, payment records, seller independence or redaction on their own.

- **Source register.** Key each source by a stable ID. Supply the publisher, title, URL, edition, access date, public permission reference and approved uses. Check every use in [REQUIRED_USES](../scripts/research.py) against the actual grant, including external AI processing and CC BY 4.0 redistribution. Only the synthetic example uses the reserved ID `demo`.
- **Batch.** Use `mode` equal to `approved_public`, an ISO calendar date in `as_of`, and arrays for `items` and `sales`. Assign unique IDs within each array. Use approved, de-identified, public descriptions only. Remove personal details, links and amounts from every descriptive field before running the tool. It sends kind, unit, condition, attributes and sale notes to both models. A pattern check catches some obvious mistakes.
- **Items.** Supply kind, unit, condition, market, channel and the relevant attributes listed in [DESCRIPTORS](../scripts/research.py). Use matching normalized strings for the target and the sales, including attribute values. Supported target conditions are `good`, `very good` and `excellent`. The default 90-day period includes the gift date. Supply `extend_reason` only when the market and season justify a second attempt over 180 days.
- **Sales.** Include the same descriptive fields, source ID, a unique line ID, a stable checkout ID, an independent pricing-group code in `seller`, date sold, evidence locator, item notes and verified sale status. Reconcile cross-posts and reversals first. Use globally unique checkout IDs across feeds. Version 2 excludes every repeated checkout for the same kind among records dated on or before the gift, including older conflicts outside the pricing window. Later sales cannot remove an otherwise eligible comparison. Use the original revision to replay version 1 reports. Supply a single item’s paid amount after discounts in integer USD cents, excluding separately stated taxes, shipping and fees. Withhold any record with unresolved charges or uncertain payment.
- **Scope.** Prepare the full candidate set for each target. Each model sees one batch. If necessary, divide work by target, keeping all relevant sales for a target together. The pilot has no marketplace crawler, data subscription or automatic pricing fallback.

Run on the approved files, replacing the example paths with private working paths outside Git.

```sh
python3 scripts/research.py input.json --sources sources.json --ai > report.json
python3 scripts/research.py input.json --sources sources.json --replay report.json
```

Keep both original input files, the report, the script revision and any permitted evidence together. Review `attempts` for matched IDs, exclusions and unresolved comparisons. Disagreement or uncertainty returns `review` with no amount. Too few sales or excessive concentration returns `insufficient_evidence`. Replay checks the input fingerprint and recomputes the result using saved decisions. The evidence hashes cover the supplied rows. Neither a hash nor a replay authenticates the underlying sale.

See the [jeans experiment](jeans-pilot.md) for a local seller check and a comparison of frozen predictions with later sales by an unseen operator.
