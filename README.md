# DonationValues.org

**2026 pre-release 12 · December 25, 2026** · [Open the comparison guide](https://donationvalues.org/guide.html) · [How we evaluate prices](https://donationvalues.org/methodology.html)

[Browse 22 categories](https://donationvalues.org/guide.html#browse) across 2,404 item types. The [index and supplement](public/data/browse-2026-p12.json) add 393 original, unpriced descriptions to the 2,011-item catalog. Build with `python3 scripts/build_browse.py` and verify with `python3 scripts/build_browse.py --check`. Category counts measure navigation coverage. A link to a sold search or store price list supplies no valuation.

The [searchable guide](https://donationvalues.org/guide.html) shows licensed price ranges first. The [detailed comparison form](https://donationvalues.org/comparison.html) remains available. Donors can record condition, compare evidence, enter their own estimates for multiple items and print their reasoning. Entries stay in the tab and disappear on reload. Taxpayers are responsible for choosing and supporting their fair market values. We publish no recommended dollar amounts in this edition. The guide shows online summaries only for eligible 2026 gifts from November 27 or 29 onward. Local shopping links help donors find evidence. We do not publish local prices.

The [current method](public/methodology.html) separates two experiments. One tests whether independent local asking prices can help donors decide. The other checks evidence of payments. Both need validation. A store schedule and an online median cannot substitute for individual transactions. The sales thresholds below are research choices. Neither experiment sets taxpayer requirements.


[Resale prices](https://donationvalues.org/resale.html) · [Item catalog](https://donationvalues.org/catalog.html) · [Donor checklist](https://donationvalues.org/#checklist) · [Private worksheet](https://donationvalues.org/worksheet.html) · [Completed-sale pilot](docs/donation-date-fmv.md) · [Run the pilot](docs/research-pilot.md) · [Governance](GOVERNANCE.md)

**What was your winter coat worth the day you donated it?** Your receipt might say “one bag of clothing.” A price list might give you a wide range for coats. How do you choose a figure you can explain on your tax return?

U.S. taxpayers need a simple, trustworthy way to value donated clothing, furniture, appliances and other household goods. [DonationValues.org](https://donationvalues.org/) is an open-source project building a free fair market value guide. We want you to be able to check what buyers paid for comparable items, when and where they sold, and why those sales fit your donation.

**[Search resale prices](https://donationvalues.org/resale.html)** for 286 brand and product combinations across 11 groups of clothing, shoes and bags. We selected final November 2026 summaries from [Mustgo](https://getmustgo.com/data) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Each shows the median and quartiles for at least 15 reported eBay sales of used items in the 90 days before Mustgo’s check. We can’t verify individual condition, location or shipping charges. These summaries don’t establish fair market value on your donation date. [Selection and attribution](docs/resale.md)

**The separate [2026 item catalog](https://donationvalues.org/catalog.html) covers 2,011 kinds of donations in 20 categories.** Find a name for your item, see which details affect a comparison and check for wear. The catalog can start a worksheet with the item name filled in. You decide what value to record.

[Download CSV](https://donationvalues.org/data/2026.2/catalog.csv) · [Download JSON](https://donationvalues.org/data/2026.2/catalog.json) · [Edition notes and data format](docs/catalog.md)

Use the [private worksheet](https://donationvalues.org/worksheet.html) to keep a purchase record, compare sales you found and explain your chosen value. You can print the record even if you have only one receipt. The site doesn’t save your entries or send them to an AI service.

Our goal is to have AI do the routine research for each donation. We've tested [AI product matching against a real resale catalog](docs/market-context.md) and tested our price calculation on fictional individual sales. We still need individual sale records with confirmed permissions to test valuation accuracy. We have no release date for donation-date fair market value estimates.

In our [field test](docs/field-test/README.md), AI agents ran two public searches for each of 30 hypothetical donations. They found two promising sold listings but could verify neither as a comparable sale. We kept search logs without page snapshots. No one independently checked the agents’ findings. We're now looking for a resale partner who can link checkout records to item condition and returns.

## Our methodology

The following pilot rules apply to individual sales. The resale search displays Mustgo’s published summaries separately.

Fair market value is what an informed buyer and seller would agree to on the date of the gift, with neither under pressure to act. A recent independent sale of the very item you donated can be strong evidence if its condition and market have stayed the same. Our pilot tackles the common case where you need sales of similar items.

1. **Describe the donation.** Record the date, location, quantity, condition and features that affect resale value. For a coat, include the material, style, size and visible wear.
2. **Find completed sales.** Use records we have permission to analyze and share. Match the market and sales channel. Start with the 90 days ending on the gift date. If sales are scarce, extend to 180 days only when the season and market still fit. Exclude later sales, asking prices, duplicates, returns and bundles.
3. **Check the matches before seeing prices.** Software filters the records by date and item details. Two AI models from the same provider then assess the remaining descriptions separately. They see neither the prices nor each other's decisions. If they disagree or a material detail remains uncertain, withhold the estimate.
4. **Check the sample.** Require at least five sales from at least three independent sellers. No seller can account for more than half the sales. If the evidence falls short, leave the item unpriced.
5. **Show the calculation.** Use the amount paid after discounts, excluding separately stated taxes, shipping and fees. Report the median and the range covering the middle half of prices, along with the sale and seller counts, market, dates, sources and limitations.

**Why a coat might go unpriced.** In the [fictional demo](scripts/pilot_demo.py), six coat sales look promising for a June 30 gift. One buyer got a refund and another coat sold on July 1. Only four qualify. For jeans, five sales from three sellers qualify after excluding a vintage pair. Sort those five prices from lowest to highest. The third is the estimate, and the second and fourth mark the range.

**How we'll test accuracy.** Both models can make the same mistake. We'll check how well they identify items and condition against examples independently labeled by people. We'll also set aside real sales, estimate each item's value using only earlier sales, then compare our estimates with the prices buyers actually paid. We'll report coverage, typical errors and whether estimates tend to run high or low. Sold items alone tell us little about goods that never found a buyer.

These thresholds are our pilot rules. The IRS has neither approved this guide nor set these cutoffs. Donors remain responsible for the value they claim and the records they keep. A guide cannot replace a required qualified appraisal. [IRS Publication 561](https://www.irs.gov/publications/p561) · [Research rules, validation plan and IRS references](docs/donation-date-fmv.md#instructions-for-a-research-agent)

## Who maintains the guide?

[Foothill AI](https://foothill.ai), the team behind DeductIt, started and maintains DonationValues.org. DeductIt will get the same guide files and corrections at the same time and on the same terms as everyone else. Anyone can [question a comparison or propose a change](CONTRIBUTING.md). We discuss changes to the method in public and document our decisions. [Read the governance policy](GOVERNANCE.md).

## How to contribute

- **Donating goods?** See [what to record at the handoff and keep for your return](docs/donation-date-fmv.md#checklist-for-a-donor).
- **Run a thrift or consignment store?** [Check a sample locally](docs/partner-sample.md) without sharing transactions or prices. [Tell us which fields you have](CONTRIBUTING.md#retailers-and-data-providers).
- **Building a tool?** [Try the research pilot](docs/research-pilot.md), [read the source assessment](docs/source-assessment.md) or [explore a sample integration](docs/consumer-integration.md).

Our first pilot covers T-shirts, jeans, winter coats, shoes, table lamps, dining chairs, toasters and pressure cookers. We're looking for dated sales with enough detail to identify the item and its condition. Suggestions for data sources, corrections and tests are welcome. [Contribution guide](CONTRIBUTING.md) · [Open an issue](https://github.com/foothill-ai/donationvalues.org/issues/new)

## For developers

The guide loads a same-origin static bundle and disables network connections from scripts. Rebuild it with `python3 scripts/build_guide.py` after checking the licensed catalog, November resale summaries and 30 descriptive search examples. The examples are project-authored under CC BY 4.0 and carry no prices. See [their manifest](public/data/evidence-2026.1-rc1/manifest.json). Run `python3 scripts/build_guide.py --check` to verify the bundle. With the local site running on port 8000 and Playwright available, run `node scripts/check_guide.cjs` for browser checks.


From the repository root, run the offline demo and tests with Python 3.10 or later.

```sh
python3 scripts/build_catalog.py --check
python3 scripts/research.py --demo
python3 -m unittest discover -s tests -v
```

The [catalog manifest](https://donationvalues.org/data/catalog.json) identifies the current edition and its file checksums. The website, DeductIt and other tools can use the same data. Amounts in this edition are empty. Each release should preserve the evidence available for a particular donation date. A correction would get a new version so a donor can still explain an earlier estimate. [Pilot instructions](docs/research-pilot.md) · [Coverage and cost estimates](docs/guide-coverage-and-cost.md)

## Licensing and attribution

- **Software and accompanying documentation** use the [MIT License](LICENSE). Keep the copyright and permission notices when redistributing copies or substantial portions.
- **Original dataset contributions and designated releases** use [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). You can share and adapt covered data, including commercially, with attribution, a license link and a description of changes. Follow the release's source credits and [dataset notice](LICENSE-DATA).

We verify permission for extraction, normalization, adaptation and public redistribution before accepting third-party data. Each estimate should link to its source, edition or export date, date accessed and public permission summary. We plan to preserve original item labels, prices, currency, units, condition and geographic assumptions alongside a record of any changes. We credit sources without implying endorsement.

We can correct or remove entries in future releases. Copies already distributed under CC BY 4.0 remain available to recipients who follow its terms.
