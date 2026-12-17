# What gets lost on a short receipt?

December 17, 2026 · [Frozen cases and scoring](https://github.com/foothill-ai/donationvalues.org/tree/f957ed319854cec8c707fb1b8480bbd1a6d83a3b/docs/inventory-test) · [32-character experiment](https://github.com/foothill-ai/donationvalues.org/commit/19854d2859e96bb5dcb25b9c42f1000963ef8cbe)

**Both models accepted jeans with a broken zipper when the register cut off the defect.** With the full description, both rejected that pair. Before using a receipt to match an item, [check whether the store can link the sale to its full inventory record](../store-join.md).

We wrote [60 fictional inventory rows](cases.csv) for [30 target items](../field-test/items.csv), with one intended match per target. Software excluded eight rows whose condition grade differed from good or was missing. Sonnet 5.5 and Fable 5.2 each received the remaining 52 descriptions and the targets in separate requests, without prices or answers.

| Text supplied | Correct matches out of 30, each model | False matches, each model | Correct matches by simple word comparison |
| --- | ---: | ---: | ---: |
| Full descriptions | 30 | 0 | 2 |
| First 32 characters | 0 | 1 | 0 |

The simple comparison required identical words and numbers, ignoring order, case and punctuation. It made no false matches. Shortening clipped 49 descriptions, including all 30 intended matches. We kept the original answers to measure how much of the original matching task remained possible. Declining an incomplete description can be the right decision. The only match either model returned was the same mistake, row `r09`.

These are two runs on constructed examples with models from one provider. Our answer key assumes “weight” means the pressure regulator in `r36` and “liner” means the inner pot in `r38`. Confirm local terminology with the shop. This test measures neither accuracy on real inventory nor donation values.

## Does it matter where the defect appears?

We [fixed a follow-up test](https://github.com/foothill-ai/donationvalues.org/commit/1b0c580a0c01ddd95470478c8b09d433c991cc34) after seeing the zipper error. This time all eight complete descriptions fit the 32-character field. We added the same defect before or after each description to make [24 fictional rows](position.csv) and kept the grade at good to test conflicting evidence. The models saw only the first 32 characters of each row.

| Decision | Accepted complete items out of 8 | Accepted damaged items out of 8 with defect first | Accepted damaged items out of 8 with defect last |
| --- | ---: | ---: | ---: |
| Sonnet 5.5 | 8 | 0 | 6 |
| Fable 5.2 | 6 | 0 | 0 |
| Both agreed | 6 | 0 | 0 |

The intact lamp (`p07`) and cracked lamp (`p11`) had identical text after clipping. So did the intact shirt (`p08`) and torn shirt (`p09`). **Any rule that gives identical text the same decision must make at least two errors in 24 rows**, one per pair. Sonnet accepted all four, including both damaged items. Fable declined all four, missing both intact items.

Excluding those two pairs leaves 20 rows. Both models accepted all six intact items and rejected all eight with the defect first. Of the six with the defect last, Fable rejected all six. Sonnet accepted four more damaged items (`p13`, `p18`, `p22` and `p23`). That gives Sonnet 16 correct decisions out of 20 and Fable 20 out of 20.

Trimming trailing spaces makes four more pairs identical. The models saw all rows in a batch, so they could use repeated patterns. They could not recover a missing fact from the individual description.

Withholding every name at the field limit also left six valid items and no damaged ones. All 16 damaged rows reached that limit by construction. Trimming spaces before the length check would let seven damaged rows through that check, including four whose defects were hidden. Preserve field lengths and record defects separately. Test this on real exports before relying on it.

## Cost and offline replay

The two requests for full descriptions cost $0.136973 in total ($0.0292954 for Sonnet and $0.1076776 for Fable). At the same 52 rows per request and the same 30 targets, that works out to **about $2.63 per 1,000 full descriptions** reviewed by both models. A larger catalog would change the prompt and cost.

The successful short retry cost $0.0254774 for Sonnet and $0.1194616 for Fable ($0.144939 total). The first short attempt failed to decode JSON. Its cost was unavailable and is excluded.

The [defect placement run](position.json) cost another $0.125623 for both models combined.

Claude Code reported the following token counts for the full descriptions. Repeated context and cache use affect the cost. These calls cover matching only. They omit sourcing, date checks, verification of payments and estimating value. Treat this as a separate measurement when reviewing the [annual budget assumptions](../guide-coverage-and-cost.md).

| Model | Ordinary input | Cache writes | Cache reads | Output |
| --- | ---: | ---: | ---: | ---: |
| Sonnet 5.5 | 2 | 3,278 | 1,594 | 1,602 |
| Fable 5.2 | 2 | 3,274 | 2,988 | 1,367 |

From the repository root, rescore the saved [full](predictions.json) and [short](short.json) decisions without calling either model.

```sh
python3 scripts/inventory_test.py
python3 scripts/inventory_test.py --short
python3 scripts/inventory_test.py --position
```

To repeat a paid test, append `--ai` to one command with [Claude Code configured](../research-pilot.md). Each command sends the fixed fictional descriptions to two models, capped at $2 per request. Reruns can differ. The script checks file hashes before sending any examples.
