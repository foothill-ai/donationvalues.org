# Where could donation values come from?

Source review for the U.S. 2026 guide · December 16, 2026

**No source has qualified for the public guide yet.** The strongest lead for everyday clothing and household goods is a resale shop that can link each sale to an inventory record describing the item at checkout. For branded items that commonly sell online, CompsAPI is a candidate for a separate study.

We checked the two public CSV files below in memory for coverage and available fields. The commercial services and store exports are assessments of provider documentation. We have yet to test those records against actual receipts.

## What the open files cover

| Publisher | What the download contained | Where the evidence falls short |
| --- | --- | --- |
| [Mustgo](https://getmustgo.com/data) · [CSV](https://getmustgo.com/data/mustgo-resale-prices.csv) | 584 monthly summaries for 303 distinct item IDs. November had 294 final rows and December had 290 provisional rows. The publisher tracks 307 branded items and uses at least 15 used eBay sales per 90-day sample. | The check date can tell us when a figure was calculated. It cannot identify the individual sale dates, sellers, locations or degree of wear. Adjacent months can include the same sales. |
| [SoldSignal](https://www.aiplannermail.com/data/) · [CSV](https://www.aiplannermail.com/data/latest/items.csv) | 69 products for week 2026-W51. The headline figures used 37 all-condition sales summaries, 23 new or new-in-box sales summaries and 9 asking-price summaries. | None of those figures isolates used items in a specified condition. A “sold” label alone cannot establish comparability. |

Both publishers offer their statistics under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Mustgo requests credit and a link to its data page. SoldSignal permits automated access and requires attribution, license information and disclosure of changes. These permissions concern the published statistics. Reuse of the underlying marketplace listings needs its own assessment. Preserve publisher, check date, covered period and limitations in any future comparison. Count each summary only as a summary. [Mustgo license and methodology](https://getmustgo.com/data) · [SoldSignal terms, sections 5–7](https://www.aiplannermail.com/terms/)

## Where to look for individual sales

**Local thrift and consignment stores.** SimpleConsign documents a sold-inventory CSV with SKU, checkout name, quantity, sale date and sold price, plus a separate inventory export. The first test is whether a store can join those records reliably and supply condition at the time of sale. A reused SKU or a department label such as “housewares” can make a match ambiguous. ThriftCart documents daily sales downloads, discount reports and returns. Ask a participating operator for the field list to establish whether it can link those records to each item. Each operator must authorize the intended use. [SimpleConsign reports](https://help.simpleconsign.com/hc/en-us/articles/49678825748365-Working-With-Your-Accountant-or-Accounting-Firm) · [Sold inventory fields](https://help.simpleconsign.com/hc/en-us/articles/32836826034317-Sold-Inventory-Custom-Reports) · [ThriftCart reports](https://thriftcart.com/tutorials/list-of-available-thriftcart-reports)

**CompsAPI.** Its terms allow automated queries within plan limits, retention and derived valuations. They prohibit bulk redistribution of raw listings and leave third-party rights to the user. Before a trial, confirm rights for AI processing, donor evidence and downstream commercial reuse of derived figures under CC BY 4.0. The vendor advertises 100 free requests per month. A checked search page can consume two requests. [Terms](https://compsapi.com/terms) · [Pricing](https://compsapi.com/pricing)

For an authorized test, query `/v1/sold` for recent U.S. sales with `condition=used`, `completed=only` and `item_price=1`. Check `us_sale` and restrict the sample to `units_sold=1`. Multi-unit rows report an average and the last sale date. The vendor's shipping and tax correction covers roughly the latest 90 days, even though its search history extends up to three years. A December search for a June gift falls outside that correction window. Exclude unchecked amounts unless another authorized record establishes the item price. Verify condition, independent seller identity, market fit, cancellations and duplicates before relying on any result. A U.S. marketplace flag alone cannot establish a local sale. [CompsAPI reference](https://compsapi.com/docs)

**Other marketplace options.** eBay Product Research provides up to three years of results with accepted offers. Its API agreement requires prior written permission for certain derived measures, including category averages. A seller's research access alone does not establish public redistribution rights. Another provider, trawl, warns that a Best Offer search result can show the list price. Its separate accepted-price field has limited coverage. Exclude sales with an unconfirmed amount. [eBay Product Research](https://www.ebay.com/help/selling/selling-tools/product-research?id=4853) · [eBay API agreement](https://developer.ebay.com/develop/api-license-agreement) · [trawl reference](https://trawl.dev/docs/ebay/sold) · [trawl terms](https://trawl.dev/terms)

## How to propose a store sample

Start with a [source proposal](../CONTRIBUTING.md) that describes the available fields, geography, period and reuse terms. Keep private correspondence, receipts and personal details out of public issues. A field list is enough for the first discussion.

1. **Confirm permission.** Document who can authorize access, AI processing, retention, donor reports, publication and reuse of each output. Record a public permission reference and attribution requirements before accepting data.
2. **Check the records.** Seek five independent operators in one metro area for April–June 2026. Request anonymous store and pricing-group codes, stable transaction and line references, sale date, item attributes, condition, quantity, currency, amount paid after discounts, separate charges and subsequent reversals. Exclude customer and payment details.
3. **Test a June 30 gift.** Use April 2 through June 30 for the initial 90 days. Check that each item can be matched with prices hidden, that returns can be removed and that a reviewer can reconstruct each calculation from retained evidence. Record coverage gaps by item and condition. Apply the [pilot methodology](donation-date-fmv.md) before publishing any estimate.
