# DonationValues.org

[Visit the site preview](https://foothill-ai.github.io/donationvalues.org/) · [Print a donor checklist](https://foothill-ai.github.io/donationvalues.org/#checklist)

We're building a free, community-maintained guide to the fair market value of donated clothing and household goods in the United States.

What was a pair of jeans worth when you donated it? A useful answer should tell you what buyers paid for similar jeans, where and when they sold, and how their condition compared with yours. Our goal is to make that evidence easy for donors and tax preparers to check.

**The 2026 guide is in development.** We're testing the method and looking for resale partners. The demo uses fictional sales. The first public estimates will follow once we have permission to use the data and have tested the method against real sales.

- **Donating goods?** See [what to record at the handoff and keep for your return](docs/donation-date-fmv.md#checklist-for-a-donor).
- **Run a thrift or consignment store?** [Tell us what your sales records cover](CONTRIBUTING.md#retailers-and-data-providers). Start with a description. Keep transaction files and receipts private.
- **Building a tool?** [Try the research pilot](docs/research-pilot.md) or [read the source assessment](docs/source-assessment.md).

## How we plan to estimate value

1. **Describe the item.** Record the donation date, market, quantity, condition and features that affect resale value. A working appliance and a replacement part can share a model number.
2. **Find comparable sales.** Use authorized records of completed sales near the date of the gift. Two AI models independently check the matches with prices hidden.
3. **Calculate and explain.** Software checks the dates, removes duplicates and refunds, and measures how much evidence comes from each seller. For a supported group, it calculates the median and shows the range covering the middle half of sale prices. If the evidence falls short, the entry stays unpriced.

The proposed guide would show which sales support each estimate and how to reproduce the calculation. Donors decide how well the comparison fits their property and remain responsible for the value they claim. A qualified appraisal is still required in some cases. [Read the method and IRS references](docs/donation-date-fmv.md) · [IRS Publication 561](https://www.irs.gov/publications/p561)

## How to contribute

Our first pilot covers T-shirts, jeans, winter coats, shoes, table lamps, dining chairs, toasters and pressure cookers. We're looking for dated sales with enough detail to identify the item and its condition. Suggestions for data sources, corrections and tests are welcome. [Contribution guide](CONTRIBUTING.md) · [Open an issue](https://github.com/foothill-ai/donationvalues.org/issues/new)

## For developers

From the repository root, run the offline demo and tests with Python 3.10 or later.

```sh
python3 scripts/research.py --demo
python3 -m unittest discover -s tests -v
```

We plan to publish versioned JSON and CSV files by tax year for the website, DeductIt and other tools. Each release should preserve the evidence available for a particular donation date. A correction would get a new version so a donor can still explain an earlier estimate. [Pilot instructions](docs/research-pilot.md) · [Coverage and cost estimates](docs/guide-coverage-and-cost.md)

## Data and attribution

We intend to release the dataset under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). Reusers may share and adapt covered data, including commercially, with attribution, a license link and a description of changes. The [license notice](LICENSE) covers original dataset contributions. Software, trademarks and third-party materials have separate rights.

We verify permission for extraction, normalization, adaptation and public redistribution before accepting third-party data. Each estimate should link to its source, edition or export date, date accessed and permission record. We plan to preserve original item labels, prices, currency, units, condition and geographic assumptions alongside a record of any changes. We credit sources without implying endorsement.

We can correct or remove entries in future releases. Copies already distributed under CC BY 4.0 remain available to recipients who follow its terms.
