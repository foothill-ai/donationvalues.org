# Contributing to DonationValues.org

[Open a GitHub issue](https://github.com/foothill-ai/donationvalues.org/issues/new) to suggest a source, describe an error or propose a change. Issues and pull requests are public. Keep receipts, private correspondence, personal information, credentials and transaction files out of the repository.

## Retailers and data providers

A register line labeled “housewares” tells us little about a sale. An inventory record that identifies a working six-quart pressure cooker with its lid and inner pot can help us find a fair comparison.

For our first study, we're looking for U.S. thrift and consignment sales from April through June 2026. If you can help, describe the following in an issue.

- Which region, dates and product categories do your records cover?
- Can you match sale dates and amounts paid after discounts to item descriptions, quantities, condition and included parts?
- Can you distinguish completed sales from returns, cancellations and bundles?
- Who can authorize use of the data, and what public terms apply?

A list of available fields is enough to start. You can also [check the coverage of your records locally](docs/partner-sample.md) without uploading anything or including prices. Wait for a maintainer to confirm permissions and arrange a suitable transfer before sharing records. Remove identifying details about buyers, donors, staff and consignors.

## Suggest a public source

Include the publisher, public URL, title, edition or publication date if known, and a link to any licensing terms. Tell us whether the source reports completed sales, asking prices or estimates. Describe any limits on geography, condition, units or dates. [Sources under consideration](docs/source-assessment.md)

Please wait for maintainers to confirm reuse rights before submitting any third-party values or copies of a guide. An accessible page or a downloadable file alone establishes no permission to redistribute its contents.

## Report an error or improve the method

Identify the affected item, source and release or pilot version. Explain what went wrong, what you expected and how someone else could check it. Link to public evidence or use a small fictional example. Preserve the original source values and assumptions so any correction can be traced.

For an [AI reference estimate](docs/reference-estimates.md), include the item ID, estimate edition, unit and assumption you checked. Explain whether the example is ambiguous, the calculation looks wrong or the amount seems implausible. A link to public evidence helps. Keep proposed changes to the selection rules separate from corrections to a published calculation.

For software changes, include the relevant example and run the [offline checks](README.md#for-developers). Particularly helpful examples include accessories mistaken for whole items, refunded sales and items sold after the gift date.

## Rights and attribution

You keep your rights to your contributions. By submitting original work for inclusion, you agree to license software and its associated documentation under the [MIT License](LICENSE) and original dataset contributions under [CC BY 4.0](LICENSE-DATA). Identify third-party material separately. Submit only material you have the right to share on those terms.

Disclose any relevant commercial interest when proposing a source or rule. See [project governance](GOVERNANCE.md) for how maintainers handle decisions, equal access and corrections.

Maintainers check the terms for collection, automated analysis, retention, attribution and downstream reuse, including extraction, adaptation and commercial redistribution. Keep private permission evidence outside Git. A public permission summary should cover the source, edition, authorized uses, attribution and any limits. [Dataset license notice](LICENSE-DATA)

## Suggest a catalog item

Search for the common name and alternate spellings first. For a missing item, suggest the name, useful search terms and details that distinguish it from similar goods. For a correction, include the catalog ID and edition. Keep donor information and third-party price tables out of issues. [Catalog files and validation](docs/catalog.md)
