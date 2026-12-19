# Can AI find a useful resale comparison?

On December 17, 2026 we tested whether two AI models could find the right product family in a real catalog and decline a tempting substitute. Both selected all six expected families and declined six other requests. The test involved handpicked examples. It says nothing yet about the accuracy of a dollar estimate.

For example, the catalog had a match for Levi’s jeans. When we asked for a specific model, Levi’s 501, neither model accepted the broader row. A table lamp and a replacement zipper also came back empty. A shopper could use a matched product family as a lead and then look for actual sales in the right market and condition.

## What the test used

[Mustgo, “Open data: used resale prices”](https://getmustgo.com/data), downloaded December 17, 2026 under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We filtered and counted the published rows and matched product labels. Mustgo reports summaries of used eBay sales in the 90 days before each check. Individual transaction records are unavailable in the file. That experiment did not archive prices. The [separate November release](resale.md) includes licensed summaries from a later download.

- [CSV](https://getmustgo.com/data/mustgo-resale-prices.csv) SHA-256 at test time was `59d445ad8a9eb4fa7feef5a822ab71e6df0405a6f371c735d736bc0b243bb74f`. The publisher updates this URL.
- For a December 15 research example, we skipped all 290 provisional December rows. Of 294 final November rows, eight reported 10 to 14 sales despite the stated minimum of 15. That left 286 summaries.
- We select at most one final row per product from a month preceding the gift. We exclude checks 90 or more days old, conflicting duplicates, missing descriptions, invalid ranges and counts below 15. This screen only limits how old the **check** can be. The sales themselves may be older. A later download cannot prove what the file contained on the gift date.
- Sonnet 5.5 and Fable 5.2 received the same numbered brand, item and category labels in separate requests. We hid the prices. An earlier request failed to return parseable JSON. We clarified the output format and reran the batch. The successful requests reported about $0.17 combined at list rates, excluding the failed attempt.
- No individual seller, location, sale date or detailed condition can be verified from this file. Every result leaves `unit_fmv_cents` empty and disables publication. A match can be wrong even if both models agree.

## Repeat the experiment

From the repository root, use Python 3.10 or later. The first command looks up an exact catalog ID without an AI call. The second requires authenticated Claude Code and makes two paid requests, each capped at $2. Only use the publisher’s public CSV and public product names. Keep private donation records out of the command and out of Git.

```sh
python3 scripts/market_context.py --fetch --as-of 2026-12-15 levis-jeans
python3 scripts/market_context.py --fetch --as-of 2026-12-15 --ai \
  "Adult Patagonia Nano Puff jacket" "Levi's jeans" "Columbia jacket" \
  "Adidas Samba sneakers" "Patagonia Torrentshell jacket" "Lululemon Define jacket" \
  "Levi's 501 original jeans" "Adidas Campus 00s sneakers" \
  "Columbia jacket replacement zipper" "unbranded table lamp" \
  "unbranded winter coat" "two-slice toaster"
```

The first six requests had expected matches. The Campus summary fell below the source minimum. The remaining unmatched requests lacked a specific catalog entry. To use a retained copy, replace `--fetch` with `--csv /path/to/mustgo-resale-prices.csv`. Keep its attribution, license, hash and check dates with any results. Different files or model runs can change the outcome.

## Next test with individual sales

Before gathering results, choose 30 ordinary items spanning the [eight pilot types](../README.md#how-to-contribute), including inexpensive and unbranded goods. Record the descriptions and cutoff dates before searching. Give each item the same 15-minute search budget. Use permitted sources, record failures as well as successes and compare AI retrieval with a separate search by a person. Keep prices hidden when reviewers assess similarity.

These are proposed decisions for this small study. They are separate from IRS requirements and from the rules for a published estimate.

| Result | Decision |
| --- | --- |
| Fewer than 15 of 30 items have even one verifiable comparable sale | Prioritize partner exports over further open-web searches for these items. |
| Fewer than 6 of 30 meet the pilot count and seller checks | Report sparse coverage and focus on the evidence that donors can actually obtain. Investigate which check excludes each group. |
| More than 2 of the first 100 consecutive matches accepted by both models are wrong on independent review | Fix classification or matching before relying on agreement. If there are fewer than 100, report the smaller sample and keep testing. |

Compare the current rule that withholds an estimate after any disagreement with a second run that excludes disputed candidates. Measure coverage and error on real held-out sales before changing the rule. Compare with a simple local category median computed from earlier sales. Report whether the AI method improves on that baseline, including the direction of errors and the share of goods that never sold. These tests can reveal problems. A pass alone cannot establish nationwide accuracy.

## How many catalog items have matching names?

December 17, 2026 · [Item catalog 2026.2](catalog.md) · [Mustgo’s used resale price data](https://getmustgo.com/data) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We filtered the same file described above and counted label matches. This follow-up used no model calls.

**24 of 2,011 catalog entries (1.2%) shared a primary name with at least one summary outside Mustgo’s children’s section.** These are places to start a search. None of these summaries verifies a specific donation value.

We compared the publisher's item field with catalog names and aliases, ignoring case, punctuation, spacing and accents. We counted summaries, which may include multiple brands per item. We did not count individual sales. Of 286 summaries that passed the date and quality checks above, 196 had no matching label. The other 90 touched 28 catalog entries.

- One matching row was in the children’s section. We set it aside because “leggings” alone cannot establish an age group.
- Another 27 matched only alternate search terms. For example, “sweater” could refer to a cardigan as well as a pullover.
- The remaining 62 matched primary names. Jeans led with 19 summaries, followed by leggings with ten and T-shirts with five.

The report flag `publication_allowed: false` bars using these matches as published guide values. The aggregate research counts can be shared with attribution. This test measures vocabulary overlap only. It ignores brand, model, size, condition and location. It can miss specific names or count unrelated goods with the same label. Recheck the section names when the publisher changes the file. Start with jeans for a subsequent comparison against independently verified checkout records.

Run `python3 scripts/catalog_coverage.py --as-of 2026-12-15 --fetch` or replace `--fetch` with `--csv /path/to/file.csv`. Compare the returned file hash with the December snapshot above. A different file or catalog edition can change the counts.
