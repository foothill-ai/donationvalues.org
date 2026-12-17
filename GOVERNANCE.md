# How DonationValues.org works

DonationValues.org aims to help U.S. donors estimate the fair market value of everyday gifts and explain how they arrived at a figure. [Foothill AI](https://foothill.ai) started the project, maintains the repository and website, and makes DeductIt. Foothill AI is responsible for the final decisions on changes, data sources, releases and corrections.

## Equal access

Everyone gets the same guide files, supporting public evidence and corrections at the same time, on the same terms. DeductIt gets no early access, exclusive prices or private feed from the project. Other developers can use the same releases in commercial products. Donors can use the guide without a DeductIt account.

Maintainers may need to inspect unpublished data to evaluate a source. That access is for project research and quality checks only. Private records and permission agreements stay out of Git and out of product feeds.

## Decisions and corrections

Anyone can [open an issue](https://github.com/foothill-ai/donationvalues.org/issues/new) or submit a pull request. Include the relevant item, date, market and release when possible. Use a fictional example if the real one would disclose private information.

- **Method changes.** Propose changes to matching rules, thresholds, licenses or governance in a public pull request before adopting them. Explain the reason, alternatives, affected items and any test results. Invite comments and record the decision and rationale in the pull request.
- **Conflicts of interest.** Contributors and maintainers disclose relevant commercial interests in the discussion. A commercial relationship gives a source or application no special influence over an estimate. The same evidence rules apply to every source.
- **Corrections.** A maintainer investigates reports, explains the outcome and links any correction to the affected release. Publish changed values under a new version. If a privacy or rights issue requires immediate withdrawal, remove access first and publish a notice that protects confidential details.

## How AI fits into a release

Our goal is to automate routine valuation research. AI can classify item descriptions and compare possible matches with prices hidden. Software checks the dates and evidence, calculates the result and records how to reproduce it. If the evidence falls short, the system withholds the estimate. The current [research pilot](docs/research-pilot.md) tests only part of this process and cannot publish prices.

Maintainers verify source permissions, approve and test the method, audit samples and investigate errors. The design requires no individual sign-off on each routine estimate. Before releasing values, publish the validation criteria and results, including the share of items we can price, typical errors and whether estimates tend to run high or low. Report gaps by market, period and item type, including any limits on what we know about unsold items.

Each release must identify the tax year, covered dates and markets, method version, sources, permissions, attribution, limitations and changes since the prior release. Publish enough evidence for others to check the calculation. A donor decides whether the comparison fits their property and keeps their own supporting records.

## Reuse

- The [MIT License](LICENSE) covers original software and its accompanying documentation. Retain the copyright and permission notices when distributing copies or substantial portions.
- [CC BY 4.0](LICENSE-DATA) covers original dataset contributions and designated data releases. Credit the project and required sources, link to the license and identify changes. No license here authorizes you to imply endorsement or use private records.

See [how to contribute](CONTRIBUTING.md) and the [valuation methodology](docs/donation-date-fmv.md).
