# Can a commercial API supply comparable sales?

December 17, 2026 · U.S. online resale · Separate follow-up to the [30-item field test](field-test/protocol.md)

**None of the 18 listings in the API preview qualified as a verified comparison.** Eight had sale dates within our donation window. The preview showed at most four per item in that window, below our five-sale minimum. The response also lacked evidence of independent sellers, completed checkouts and subsequent refunds. More rows alone cannot fill those gaps.

## What we tested

We ran three distinct searches against the public, no-account [SoldComps.io MCP service](https://www.soldcomps.io/mcp-server). We used the December 15 gift date and September 17–December 15 inclusive window from the [field test](field-test/items.csv). These searches were exploratory and do not change that study's counts.

| Case and exact query | Matches reported | Counted by provider | Dates in counted rows | In window | After gift |
| --- | ---: | ---: | --- | ---: | ---: |
| 06 · `Levis 505 34x32 blue` | 15 | 11 | Dec 15–17 | 3 | 8 |
| 26 · `Cuisinart CPT-122` | 1 | 1 | Sep 21 | 1 | 0 |
| 28 · `Instant Pot Duo 6 quart` | 6 | 6 | Dec 14–16 | 4 | 2 |
| **Total** | **22** | **18** | | **8** | **10** |

[Sold data by SoldComps.io](https://www.soldcomps.io). These counts describe the limited preview on December 17. They cannot tell us how many sales the provider covers over the full donation window. We processed responses in memory and saved no snapshots. Readers can run a new search but cannot independently replay the original count from the published record.

The project’s MIT and CC BY 4.0 licenses exclude third-party results reported here. Keep the credit above and follow the [provider’s terms](https://www.soldcomps.io/terms).

**Why ten sales fell outside the window.** The provider searched back 90 days from December 17. The gift was December 15. The first ten characters of each `sold_at` field were compared as calendar dates against the inclusive cutoff dates. No row fell before September 17. All ten excluded by date fell after December 15. The search could also miss sales at the start of our window.

We repeated the jeans query and strictly parsed all 11 ISO dates. Three sales were dated December 15, four December 16 and four December 17. All parsed successfully. The other seven rows had dates, but the original comparison did not check for malformed dates separately. We repeated the toaster query to check its date. Each query contributes only once to the table.

To run a new search, call `get_sold_comps` at `https://www.soldcomps.io/mcp` with each `query`, `site=us` and `condition=used`. Record `count`, `counted` and `excluded`. Parse each `recent_sales[].sold_at`, flag invalid dates separately and compare the rest to the gift window. The free service permits five lookups per day and twenty per month per IP. It shows up to 20 recent counted listings per query. [Access and limits](https://www.soldcomps.io/mcp-server)

## Where the evidence stops

- The preview provided a title, price, currency, date, broad condition, buying format and link. All 18 rows carried a pre-owned condition and fixed-price format. Two jeans titles mentioned vintage styling. Two cooker titles contained terms suggesting parts, replacements or partial items. A used label cannot establish whether the toaster works or the cooker includes its inner pot and lid.
- The provider says it excludes hidden accepted offers from its statistics and reports item prices excluding shipping. The preview omitted the offer flags and shipping fields documented for the separate REST API. Neither the preview nor the documented REST item fields established quantity, an independent pricing group, a checkout ID, a verified settlement or reversal status. [Method](https://www.soldcomps.io/methodology) · [REST fields](https://www.soldcomps.io/docs)
- SoldComps.io permits scripts, AI agents and product use with attribution. It prohibits identifying or tracking sellers. Its license is non-transferable and reserves rights in statistics and third-party content. We found no explicit grant to redistribute derived data under CC BY 4.0. Seek written clarification before any public data release. [Terms, sections 3, 8 and 9](https://www.soldcomps.io/terms)

## What to test next

CompsAPI's [public source directory](https://api.compsapi.com/v1/sources) returned 14 marketplaces, including eBay. This checked availability of metadata only. Its terms allow storage and distinguish derived valuations from bulk resale of raw listings. The provider leaves third-party rights with the user to resolve. [Marketplace documentation](https://compsapi.com/docs/marketplaces) · [Terms](https://compsapi.com/terms)

Before integrating, confirm whether the vendor can deliver **anonymous independent pricing-group and checkout codes**. Then repeat the three searches with the same cutoff, limiting results to U.S. used, single-unit sales. Require `completed=only`, `item_price=1` and confirmed charge separation. Check again after the return period for reversals. The documented charge correction covers roughly 90 recent days. Multiple units can be averaged into one listing record. [CompsAPI reference](https://compsapi.com/docs) · [Source assessment](source-assessment.md)

### Draft inquiry for a data provider

> We're testing a free U.S. guide for donated household goods and clothing. Can you provide a field list for single-item transactions with anonymous checkout and independent pricing-group codes, sale date, market, condition, quantity, final amount after discounts, separate charges and refund updates? May we retain evidence, send de-identified descriptions to AI services and publish our own statistics under CC BY 4.0 for commercial and noncommercial reuse? Please identify any upstream restrictions or attribution requirements. A field list and terms are enough for this first check.
