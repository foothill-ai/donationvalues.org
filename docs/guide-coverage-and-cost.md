# What would it cost to replace the 2025 guide?

December 16, 2026 · Planning estimate for [issue #3](https://github.com/foothill-ai/donationvalues.org/issues/3) · [Valuation and taxpayer records](donation-date-fmv.md)

**About $2,356 per year in AI charges** would cover the proposed monthly update schedule for one market, assuming one million incoming sales records, a second model checking every matching attempt and about 10% of groups changing each month. The budget assumes automated publication checks. It excludes data acquisition, engineering, source permissions, pilot validation and occasional quality audits.

This is a workload estimate. We have yet to validate the number of usable sales, the cost per real comparison or the share of the catalog we could cover. [Current source assessment](source-assessment.md)

The quickest way to narrow the estimate is to inspect a sample export. If it lacks condition and identifying details, more model calls cannot recover those facts. Seek a linked inventory file, narrower documented coverage or a different source.

**December 17 measurement.** In a separate [fictional inventory test](inventory-test/README.md), two models together cost about $2.63 per 1,000 descriptions at the observed batch size with 30 targets. This was one batch using cached context. We have no measured production rate for the full catalog. This tests a different workflow from the budget below. Before adopting either figure, measure how many records require AI and how many potential matches each prompt must include.

## Count the work

The 2025 guide bundled with DeductIt contains 22 categories and 1,757 distinct combinations of category and description. Each has two prices, one for each quality level, for a total of 3,514 valuations. The file contains 1,753 distinct descriptions, so using just the description as an identifier would merge some entries. These counts come from the compressed guide at DeductIt commit `473fe650`. The asset contains no sale records to replay.

The five largest groups by row count are clothing and accessories (389), sporting goods (242), toys and hobbies (209), kitchen (150) and furniture and decor (128). Together they represent 1,118 rows, or 64% of the table. This measures catalog breadth. Actual donor demand still needs measurement.

Use the totals to size an independent catalog. Develop names, attributes and condition definitions from cleared sources. Keep legacy prices, editorial descriptions and inferred price ratios out of training, matching and validation. Count unsupported and specialist items openly. A single defensible estimate can be useful even where a second condition grade lacks evidence.

| Target in one market | Comparison groups | Minimum eligible sale matches at five each | Candidates at 12 per group |
| --- | ---: | ---: | ---: |
| Eight pilot items, two conditions, one date | 16 | 80 | 192 |
| One condition per catalog item, one date | 1,757 | 8,785 | 21,084 |
| Two conditions per item, one date | 3,514 | 17,570 | 42,168 |
| Two conditions, four quarter-end dates | 14,056 | 70,280 | 168,672 |
| Two conditions, twelve month-end dates | 42,168 | 210,840 | 506,016 |

These are matching workloads for the comparable-sales method. A dated observation can serve multiple overlapping windows. Count it once inside each estimate. Quarter-end and month-end counts illustrate scale. An individual gift still needs evidence near its own date. Further splits by brand, model, market or channel increase demand. Ten independent regions at monthly frequency would mean 421,680 groups if recomputed in full.

## Two synthetic tests

**Single item.** An initial matching test ran in Claude Code 2.1.332 with `claude-fable-5-2`, low effort and tools disabled. Twelve short register lines for a pair of jeans included a duplicate, a refund, a bundle, condition and style mismatches, missing details and a date boundary. The model found the five intended matches. It flagged April 1 for review even though the 90-day window ending June 30 starts April 2. Apply date, duplicate, return, seller-count and arithmetic rules in code.

The call reported 4,415 input tokens including Claude Code context (2 ordinary, 3,764 one-hour cache writes and 649 cache reads), 1,043 output tokens including 771 thinking tokens, no searches and **$0.10209 list-equivalent cost**. Repeating that exact billing mix 3,514 times gives 15.51 million input tokens, 3.67 million output tokens and about $359. This is one measurement on prepared text. It excludes retrieval, price verification, photos and production performance testing.

**Eight items in one batch.** The [research pilot](research-pilot.md) submitted 41 comparisons from 49 fictional sale records in two Claude Code requests, one per model. Both models saw the candidate descriptions with prices hidden. The run produced five test estimates and three results with insufficient evidence. Replaying the stored decisions reproduced the results. Reported list-equivalent costs were $0.03012 for Sonnet 5.5 and $0.10565 for Fable 5.2, about $0.136 combined. That works out to 1.7 cents per attempted group in this batch.

The batch included about five candidates per group, used short descriptions and shared the prompt across eight groups. The budget below allows for 12 candidates per group and a separate request to each model for each attempt. Test batching with real records to see how much of the saving carries over.

## Recalculate the budget

For one pass allow 25% extra attempts for reruns, wider windows and failures. Round 3,514 × 1.25 up to **4,393 attempts**. Assume one consolidated research job per attempt, including all billed tool context and reasoning across turns. The structured estimate rounds up the measured token counts and switches to ordinary input rates. With the original cache mix, 4,393 Fable calls would cost about $448. The two search workloads are assumptions to measure in the pilot. The table prices each model separately. The full budget below combines both models.

| Workflow | Input / output tokens per attempt | Total input / output, millions | Searches | Sonnet 5.5 | Fable 5.2 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Prepared register lines | 4,500 / 1,100 | 19.77 / 4.83 | 0 | $88 | $351 |
| Four searches per attempt | 20,000 / 2,000 | 87.86 / 8.79 | 17,572 | $439 | $1,230 |
| Eight searches, longer records | 60,000 / 4,000 | 263.58 / 17.57 | 35,144 | $1,054 | $3,163 |

Multiply input and output millions by their respective rates, then add $0.01 per search. Standard direct API rates used here are $2/$10 per million for Sonnet 5.5 and $8/$40 for Fable 5.2. Fetched content counts toward input. These estimates assume equal token loads across models, ordinary uncached billing, no batch discounts, and no subscription credits. Check actual usage including repeated context. [Anthropic pricing, including server tools](https://platform.claude.com/docs/en/about-claude/pricing)

### From raw data to a reviewed guide

The catalog size and the two test runs are measured. Feed sizes and production workloads are estimates. The proposed workflow uses Sonnet 5.5 for initial classification and matching. Fable 5.2 checks every matching attempt independently, with prices and the first model’s decision hidden. Both models must agree before the software calculates an estimate. Give the models access only to cleared content.

| Work for one market and date | Volume | Input / output allowance per unit | Model cost |
| --- | ---: | ---: | ---: |
| Define independent item specifications | 1,757 | 2,000 / 500 | $15.81 |
| Classify each incoming sale once in batches, including rejected lines | 100,000 or 1,000,000 | 300 / 75 per line | $135 or $1,350 |
| Match candidate sets after indexed retrieval | 4,393 attempts | 4,500 / 1,100 | $87.86 |
| Independent verification on 100% of attempts | 4,393 | 4,500 / 1,100 | $351.44 |
| Draft evidence explanations for all groups | 3,514 | 2,000 / 500 | $31.63 |
| **Total AI** | **100,000 lines** | **80.08M input / 19.80M output total** | **$621.74** |
| **Total AI** | **1,000,000 lines** | **350.08M input / 87.30M output total** | **$1,836.74** |

Classify a sale's attributes once. Index eligible records by specification, date, market and seller. Use code to assemble complete candidate sets, recompute statistics and detect changes. Both models assess comparability using the underlying item descriptions. Check retrieval quality separately because the models can miss the same omitted candidates. Budget another $135 per 100,000 new or changed lines at the assumed rate. Track excluded lines too. A sparse feed with a million records can still have no observations for a particular model.

### A year of releases for DeductIt

Assume one market and one million distinct sales lines processed once across the year, including any prior-year history required. Prepare the item specifications once. For every changed group, repeat both model passes, the calculation and the explanation. Allow 25% extra attempts each month, rounding up. Software can withhold a result when evidence runs out or the models disagree.

| Release scenario | Groups processed | Attempts per model | Input / output, millions | Annual AI cost |
| --- | ---: | ---: | ---: | ---: |
| One snapshot | 3,514 | 4,393 | 350.08 / 87.30 | $1,837 |
| Initial pass plus 352 changed groups each of 11 months | 7,386 | 9,233 | 401.38 / 99.88 | $2,356 |
| Recheck every group every month | 42,168 | 52,716 | 862.29 / 212.94 | $7,017 |

For the incremental scenario, the first month takes 4,393 matching attempts and each later month takes 440. Each attempt across both models costs $0.10. Add $15.81 for the catalog, $1,350 for classifying sales and $66.47 for explanations to the $923.30 matching budget. Totals use unrounded figures.

The middle scenario assumes roughly 10% monthly turnover. Measure how many groups change as new sales arrive and old ones age out. Each affected 90-day window can change even with no new transactions. These scenarios cover monthly guide production. Additional research for individual requests, geographic expansion and the operating costs below are separate. For multiple markets, count each distinct classified sale and specification once, then add the market-specific group reviews.

**Price the gaps.** Twelve candidates do not guarantee five matches. At an illustrative independent 40% qualification rate, the binomial probability of at least five matches is 56% before seller diversity and evidence checks. Eighteen candidates raise that theoretical chance to 91% and the candidate workload to 63,252. Remeasure tokens at that size. Real supply is uneven. If half of 3,514 groups pass review, the $439 matching and verification step costs roughly $0.25 per supported group and leaves 1,757 gaps. Report coverage alongside spend. A four-search job on Sonnet ($0.10) followed by one structured verification on Fable ($0.08) would cost about $0.18 before retries. At that rate, 10,000 uncached requests add $1,800. If the verifier must repeat all four searches too, the combined cost rises to $0.38 per request.

**Work outside the model budget.** Routine publication would require no per-group human approval. People establish the source rights, label examples for validation, investigate systematic disagreements and audit a sample after material changes. Two models can make the same mistake. Track the time spent on these tasks in the pilot and obtain separate estimates for licensing, onboarding operators, collection, engineering, privacy and tax review, and storage. No feed quote is available.

## How to tell whether it will work

1. Seek five independent operators for a sample, including the item-level attributes behind checkout descriptions. Establish whether signed terms permit AI processing, retention, donor evidence and CC BY 4.0 publication. Check condition evidence before pricing two grades. A single documented good-used group may be feasible. Without reliable condition evidence, leave it unpriced.
2. Run the [eight-item pilot](donation-date-fmv.md#2026-pilot-and-annual-releases) with two precisely described conditions where meaningful. Use the same approved candidates for independent human review and both model runs. Include missing, duplicate and borderline cases. At 20 structured attempts per model, the combined inference allowance is $2. This tests matching feasibility, with too few observations to certify nationwide accuracy.
3. Log billable usage, source fees, reviewer time, match failures, approved groups and held-out error by category. Test if separate quality groups actually predict prices. Combine grades only when evidence supports one common specification and disclose it. Then measure at least 50 real groups through the production API using the full evidence schema, including rejections and citations. Sample across all 22 categories, including sparse ones, before extrapolating. This is a proposed calibration target, with further sampling needed where failures cluster. Report the share of requested items covered as well as catalog coverage.
4. Publish only 2026 estimates that pass both model and software checks with dates, regions, provenance and limitations. Keep the 2025 historical record intact. For uncovered requests, offer evidence-assisted manual entry and research new groups in order of demand. Rebuild changed observations as new dated releases, preserving the version used for every saved gift.
