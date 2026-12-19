# How we estimated prices for 339 everyday items

**U.S. reference edition 2026.1 · December 18, 2026**
[Browse the guide](https://donationvalues.org/catalog.html#estimates) · [CSV](../public/data/estimates-2026.1/estimates.csv) · [JSON](../public/data/estimates-2026.1/estimates.json) · [Checksums](../public/data/estimates-2026.1/manifest.json)

A donor with a box of clothes needs a place to start. For each example, we asked an AI model three times what a shopper might pay at an ordinary U.S. thrift store. We use the middle answer as the guide value for items that pass our checks. **No sales, price lists, donor records or third-party guide values were supplied to the model.** We have no measured error against actual transactions. The model can be confidently wrong.

## Check your item first

Take [jeans](https://donationvalues.org/catalog.html#DV-01421). For everyday adult jeans with ordinary wear, the model returned $5, $8 and $7. The middle price after sorting is **$7**. A pair with a torn seam, designer label or unusual vintage value may need a different comparison. Check the unit too. The price for a teaspoon covers one spoon. The price for sneakers covers a pair.

Look for similar goods sold in comparable condition in your market near the date of your gift. Prefer applicable sale evidence to our figure. The guide is a December snapshot. It has no adjustment for an earlier donation, brand, location or grade. Neither model agreement nor this guide establishes a deductible amount. The IRS has not approved our prices.

You decide what value fits, keep the supporting records and obtain any required appraisal. Keep your item description, condition, date, charity, photos, comparisons, explanation and required acknowledgments. Use the [private worksheet](https://donationvalues.org/worksheet.html) and [record checklist](https://donationvalues.org/#records). See [IRS Publication 561](https://www.irs.gov/publications/p561), [Publication 526](https://www.irs.gov/publications/p526) and [Form 8283 instructions](https://www.irs.gov/instructions/i8283).

## Reproduce the calculation

1. We chose [494 product examples](../estimates/2026.1/targets.csv) from the [2,011-item catalog](catalog.md). We focused on common, lower-priced goods we could describe by unit. This is an editorial selection. It does not measure how often people donate each item.
2. We used the [instructions](../estimates/2026.1/prompt.txt) and [selection rules](../estimates/2026.1/rules.md). Every example assumes a clean, complete, working item in good used condition with ordinary wear. Exclude premium and collectible items, tax, shipping and special promotions.
3. Three separate runs of Claude Haiku 5.5 (`claude-haiku-5-5`) estimated the same examples in different orders. Each target appeared once per run in a batch of at most 40, with external tools disabled. No run saw another's answer. We required matching IDs and order, retried a malformed batch and retained the [three inputs per item](../estimates/2026.1/opinions.csv). These intermediate numbers include rejected items. Use only the published files above for display.
4. Sort the three integer-cent inputs. Withhold the item if any answer is zero, the largest is more than 1.75 times the smallest, or the middle exceeds $50. Otherwise take the middle number unchanged. We apply no condition multiplier or inflation factor. Never interpret an absent item as $0.
5. Run the [offline builder](../scripts/build_estimates.py) from the repository root using Python 3.10 or newer.

```sh
python3 scripts/build_estimates.py --check
python3 -m unittest discover -s tests
```

Run the builder without `--check` to regenerate the files. The calculation is reproducible from frozen answers. New model calls can differ. The same model generated all three answers and may repeat a shared bias or recall information from training. Three answers are not three sellers or a confidence interval.

### Reconstructing the runs

On December 18, 2026 we ran Claude Code in fresh temporary directories with `claude -p --model claude-haiku-5-5 --tools "" --no-session-persistence --output-format json`. We used CLI defaults for sampling and system instructions, with no system prompt or seed supplied on the command line. Local CLI configuration may also affect results. We cannot reproduce the provider’s internal settings. For each batch we sent the UTF-8 prompt file, one extra LF, then the four target columns in file order as headerless CSV with minimal quoting and LF line endings. The [batch log](../estimates/2026.1/batches.json) records input hashes and response text. In each run batches are numbered 00 through 12. Batch a05 returned extra text on attempt 0. We retried it once and accepted attempt 1. The input hashes help verify reconstruction. They do not independently timestamp the design.

## Coverage and limitations

339 of 494 attempted examples passed. The spread rule excluded 155. None were lost to abstention or the $50 ceiling. No manual price edits or overrides were applied. All three opinions agreed on 50 included items. On 204, two agreed. On 85, each differed. Other items in the same batch may influence each answer. The ratio rule is particularly sensitive to dollar rounding at the low end. A $1 to $2 spread fails while $5 to $6 passes. The thresholds limit disagreement and keep the project focused on lower-priced examples. They have no tax significance.

| Category | Catalog | Attempted | Included |
|---|---:|---:|---:|
| Baby & kids | 100 | 34 | 25 |
| Bags & accessories | 102 | 44 | 31 |
| Books & media | 100 | 14 | 8 |
| Cooking & baking | 100 | 54 | 40 |
| Crafts & music | 101 | 0 | 0 |
| Dining & serving | 102 | 56 | 21 |
| Electronics | 102 | 0 | 0 |
| Everyday clothing | 100 | 72 | 65 |
| Furniture | 101 | 8 | 4 |
| Home appliances | 100 | 19 | 11 |
| Lighting & decor | 100 | 21 | 16 |
| Linens & textiles | 101 | 37 | 23 |
| Office & school | 100 | 0 | 0 |
| Outdoor recreation | 100 | 0 | 0 |
| Outerwear & activewear | 102 | 28 | 19 |
| Shoes & boots | 100 | 31 | 22 |
| Sports & fitness | 100 | 10 | 8 |
| Storage & housekeeping | 100 | 13 | 9 |
| Tools & garden | 100 | 24 | 12 |
| Toys & games | 100 | 29 | 25 |
| **Total** | **2,011** | **494** | **339** |

After freezing the estimates we selected 18 examples with recognizable store categories and compared them with the [Southern Piedmont standard store menu](https://goodwillsp.org/shop/price-list/). Fourteen estimates were higher and four lower. Fourteen differed by at most $1. This small, selected check compares broad posted categories at one operator. Actual prices paid, condition, markdowns, exceptions and unsold inventory are unknown. It cannot establish accuracy or national bias. No menu amounts entered the release.

For that check we used catalog IDs ending in 101, 102, 181, 859, 830, 1205, 1222, 1231, 1281, 1402, 1421, 1441, 1490, 1520, 1620, 1806, 1828 and 2002. We used the men's knit category for a polo, adult shoes for sneakers, children's bottoms for kids' jeans and the utensil category for a teaspoon. The menu can change. We welcome independent checks in other markets. The [completed-sale research](donation-date-fmv.md) is a separate project and supplied no prices.

## Reuse, source and corrections

The source is this project's original AI estimation exercise using our own catalog, with the prompt, responses and calculation published here. We used no external numerical dataset. See Anthropic's [consumer terms](https://www.anthropic.com/legal/consumer-terms) and [commercial terms](https://www.anthropic.com/legal/commercial-terms) on output rights. AI outputs may be nonunique. We license our original data contributions and compilation under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) to the extent rights apply. Credit “DonationValues.org, U.S. reference estimates 2026.1”, link the source and license, and note changes. [Dataset notice](../LICENSE-DATA) · [MIT software license](../LICENSE)

Applications should join by catalog ID, keep both editions and the date, show the unit, condition, AI origin and notice beside the amount, and never silently enter it as a donor's choice. Use integer USD cents. The CSV repeats the notice for every row. The JSON carries it at the top level. Check the manifest before importing. Catalog 2026.2 retains its original price-free schema.

This is the first reference edition. To [report an error](https://github.com/foothill-ai/donationvalues.org/issues/new), give the ID, edition, issue and any public evidence. Leave out donor information. Corrections get new editions under our [governance rules](../GOVERNANCE.md). Foothill AI maintains this project and makes DeductIt. All users get equal access.
